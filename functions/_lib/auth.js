/* Accounts, sessions and the sign-in history.
   No passwords exist. People sign in with Google or with a one-time code sent by email.
   The session token lives only in the visitor's cookie; the database keeps a SHA-256 hash of it.

   Every limit and every counter here is one single database statement ("write this row only if there are fewer than
   ten"). Reading a number first and writing afterwards would let a hundred requests that arrive together all read
   the same number. */
import { HttpError, cookies } from "./http.js";
import { hmacHex, randomDigits, randomToken, sha256Hex } from "./crypto.js";

export const LANGS = ["en", "de", "fr", "ja", "es", "ru", "ar", "zh", "ko"];

export const SESSION_COOKIE = "__Host-tas_session"; // HttpOnly: scripts can never read it
export const HINT_COOKIE = "tas_in";                // "1" while signed in, so pages can label the header button without a request
export const OAUTH_COOKIE = "__Host-tas_oauth";     // short-lived, used only during the trip to Google and back

const COOKIE_TAIL = "; Path=/; Secure; SameSite=Lax";
const HOUR = 3600, DAY = 86400;

/* How long a browser stays signed in. The owner sees every customer's data, so the owner's sessions are short. */
export const SESSION_SECONDS = 30 * DAY;
export const OWNER_SECONDS = 7 * DAY;        // the owner signs in again after a week in any case
export const OWNER_IDLE_SECONDS = 12 * HOUR; // and after twelve hours without use

export const CODE_SECONDS = 10 * 60;
export const CODE_MAX_TRIES = 5;

/* Rate limits: [how many, in how many seconds], per inbox and per connection. */
export const LIMITS = {
  resendWait: 60,                         // seconds between two codes for the same inbox
  codesPerEmail: [3, 15 * 60],            // 3 codes per 15 minutes
  codesPerEmailDay: [8, DAY],             // 8 codes per day
  codesPerIp: [10, HOUR],                 // 10 codes per hour from one connection
  codesPerIpDay: [30, DAY],               // 30 codes per day from one connection
  failsPerIp: [30, 15 * 60],              // 30 wrong tries per 15 minutes from one connection
};

export const now = () => Math.floor(Date.now() / 1000);

/* Which parts of sign-in have their settings in Cloudflare. Only true/false ever leaves the server. */
export function config(env) {
  const secret = typeof env.SESSION_SECRET === "string" && env.SESSION_SECRET.length >= 16;
  const turnstile = !!env.TURNSTILE_SITE_KEY && !!env.TURNSTILE_SECRET_KEY;
  const mail = !!env.EMAIL_API_KEY && !!env.MAIL_FROM;
  return {
    db: !!env.DB,
    secret,
    turnstile,
    mail,
    google: !!env.DB && secret && !!env.GOOGLE_CLIENT_ID && !!env.GOOGLE_CLIENT_SECRET,
    email: !!env.DB && secret && turnstile && mail,
  };
}

export function requireReady(env, part) {
  const c = config(env);
  if (!c.db || !c.secret || (part && !c[part])) throw new HttpError(503, "not_configured", "Sign-in is not set up yet.");
  return c;
}

/* A plain address: ASCII only, one @, nothing that could end a mail header or start a second address. */
export function cleanEmail(v) {
  if (typeof v !== "string" || v.length > 320) return null;
  const e = v.trim().toLowerCase();
  if (e.length < 6 || e.length > 254) return null;
  return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(e) ? e : null;
}

export const cleanLang = (v) => (LANGS.includes(v) ? v : "en");

/* Only pages on this site, so a sign-in link can never bounce someone to another website or into the API.
   A short query is allowed (letters, digits, ? = &) so a visitor can come back to the service they picked.
   The address must already be in its final form: "/./x" and "/a/../x" are turned away. */
const HOME = "/account.html";
export function cleanNext(v) {
  if (typeof v !== "string" || !/^\/[A-Za-z0-9_\-./?=&]{0,160}$/.test(v) || v.includes("//")) return HOME;
  const u = new URL(v, "https://site.invalid");
  return u.host === "site.invalid" && u.pathname + u.search === v && !/^\/api(\/|$)/i.test(u.pathname) ? v : HOME;
}

/* The part of an address that stands for one connection. With IPv6 every home gets a whole /64 network, more
   addresses than anyone can count, so the network is what counts: a new address in it is not a new visitor. */
export function networkOf(ip) {
  const s = String(ip || "").trim().toLowerCase().split("%")[0];
  if (!s.includes(":")) return s;
  const v4 = /^::(?:ffff:)?(\d+\.\d+\.\d+\.\d+)$/.exec(s);     // an IPv4 address written the IPv6 way
  if (v4) return v4[1];
  const [head, tail = ""] = s.split("::");
  const left = head ? head.split(":") : [], right = tail ? tail.split(":") : [];
  while (s.includes("::") && left.length + right.length < 8) left.push("0");
  return [...left, ...right].slice(0, 4).map((g) => (parseInt(g, 16) || 0).toString(16)).join(":") + "::/64";
}

/* What we note about a request: a keyed hash of the connection (never the IP address itself), the country and the browser name. */
export async function requestMeta(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "";
  return {
    ip,
    ipHash: ip && config(env).secret ? (await hmacHex(env.SESSION_SECRET, "ip:" + networkOf(ip))).slice(0, 32) : null,
    country: (request.cf && request.cf.country) || request.headers.get("CF-IPCountry") || null,
    ua: (request.headers.get("User-Agent") || "").slice(0, 200) || null,
  };
}

/* ---------------------------------------------------------------- the sign-in history */
const EVENT_COLUMNS = "user_id, email, method, event, reason, ip_hash, country, user_agent, created_at";
const eventValues = (meta, { userId = null, email = null, method, event, reason = null }, t) =>
  [userId, email, method, event, reason, meta.ipHash, meta.country, meta.ua, t];

/* A line about an account, while it is active: a sign-in that is a moment late must not bring a deleted address back. */
export function eventStatement(env, meta, e, t = now()) {
  return env.DB.prepare(`INSERT INTO login_events (${EVENT_COLUMNS}) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM users WHERE id = ? AND status = 'active')`)
    .bind(...eventValues(meta, e, t), e.userId);
}

/* Writes a failed try down, but never more than the limit: past it, a flood of junk costs no more writes. */
export async function logFailure(env, meta, e) {
  const [max, seconds] = LIMITS.failsPerIp, t = now();
  await env.DB.prepare(
    `INSERT INTO login_events (${EVENT_COLUMNS}) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM login_events WHERE ip_hash = ? AND event = 'failed' AND created_at > ?) < ?`
  ).bind(...eventValues(meta, { ...e, event: "failed" }, t), meta.ipHash, t - seconds, max).run();
}

/* Turns a connection away once it has failed too often. Asked before anything that costs something. */
export async function refuseTooManyFailures(env, meta) {
  if (!meta.ipHash) return;
  const [max, seconds] = LIMITS.failsPerIp;
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_events WHERE ip_hash = ? AND event = 'failed' AND created_at > ?")
    .bind(meta.ipHash, now() - seconds).first("n");
  if (n >= max) throw new HttpError(429, "rate_limited", "Too many tries.", { retry_after: seconds });
}

/* ---------------------------------------------------------------- codes by email */
const CODE_RULES = [
  ["inbox", [1, LIMITS.resendWait]], ["inbox", LIMITS.codesPerEmail], ["inbox", LIMITS.codesPerEmailDay],
  ["ip_hash", LIMITS.codesPerIp], ["ip_hash", LIMITS.codesPerIpDay],
];

/* The inbox an address leads to. What stands after a + never matters, and Gmail does not look at dots, so all spellings of an
   address share its limits: nobody can fill a stranger's inbox by writing it a little differently each time. */
export function inboxOf(email) {
  const at = email.indexOf("@"), name = email.slice(0, at).split("+")[0], host = email.slice(at);
  return host === "@gmail.com" || host === "@googlemail.com" ? name.replaceAll(".", "") + "@gmail.com" : name + host;
}
/* The same, worked out by the database for the addresses of the codes it holds. */
const NAME = "substr(email, 1, instr(replace(email, '+', '@'), '@') - 1)", HOST = "substr(email, instr(email, '@'))";
const INBOX = `CASE WHEN ${HOST} IN ('@gmail.com', '@googlemail.com') THEN replace(${NAME}, '.', '') || '@gmail.com' ELSE ${NAME} || ${HOST} END`;

/* The codes that count for a rule. Both take the key and the moment since when. A code's row is there for a day after it expired. */
const SENT = {
  inbox: `FROM login_codes WHERE ${INBOX} = ? AND expires_at > ? + ${CODE_SECONDS}`,
  ip_hash: "FROM login_events WHERE ip_hash = ? AND event = 'code_sent' AND created_at > ?",
};

/* Makes a new code, if every limit allows one at this very moment, and retires the older codes of that address.
   Answers { id, eventId, code }, or null when a limit is reached. `perDay` is the most codes the whole site may mail in a day. */
export async function newCode(env, meta, { email, userId, silent, perDay }) {
  const t = now(), id = crypto.randomUUID(), code = randomDigits(6);
  const key = { inbox: inboxOf(email), ip_hash: meta.ipHash }, args = [], rules = [];
  for (const [by, [max, seconds]] of CODE_RULES) {
    rules.push(`(SELECT COUNT(*) ${SENT[by]}) < ?`);
    args.push(key[by], t - seconds, max);
  }
  rules.push("(SELECT COUNT(*) FROM login_codes WHERE expires_at > ?) < ?");
  args.push(t + CODE_SECONDS - DAY, perDay);
  const made = "EXISTS (SELECT 1 FROM login_codes WHERE id = ?)";
  const out = await env.DB.batch([
    env.DB.prepare(`INSERT INTO login_codes (id, email, code_hash, ip_hash, created_at, expires_at) SELECT ?, ?, ?, ?, ?, ? WHERE ${rules.join(" AND ")} RETURNING id`)
      .bind(id, email, await codeHash(env, email, code), meta.ipHash, t, t + CODE_SECONDS, ...args),
    env.DB.prepare(`UPDATE login_codes SET used_at = ? WHERE email = ? AND used_at IS NULL AND id <> ? AND ${made}`).bind(t, email, id, id),
    env.DB.prepare(`INSERT INTO login_events (${EVENT_COLUMNS}) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${made} RETURNING id`)
      .bind(...eventValues(meta, { userId, email, method: "email", event: "code_sent", reason: silent ? "blocked" : null }, t), id),
  ]);
  return out[0].results.length ? { id, eventId: out[2].results[0].id, code } : null;
}

export const codeHash = (env, email, code) => hmacHex(env.SESSION_SECRET, "code:" + email + ":" + code);

/* The mail did not go out: the code is taken back, and the try no longer counts against the address. */
export async function dropCode(env, made) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM login_codes WHERE id = ?").bind(made.id),
    env.DB.prepare("UPDATE login_events SET event = 'failed', reason = 'email_failed' WHERE id = ?").bind(made.eventId),
  ]);
}

/* Seconds until the next code may be asked for: when the oldest one that still counts falls out of its window.
   An hour when none of these limits is the reason (the site has sent all the codes it may send today). */
export async function codeWait(env, meta, email) {
  const t = now(), key = { inbox: inboxOf(email), ip_hash: meta.ipHash };
  const rows = await env.DB.batch(CODE_RULES.map(([by, [max, seconds]]) =>
    env.DB.prepare(`SELECT created_at + ? - ? AS wait ${SENT[by]} ORDER BY created_at DESC LIMIT 1 OFFSET ?`)
      .bind(seconds, t, key[by], t - seconds, max - 1)));
  return Math.max(0, ...rows.map((r) => (r.results[0] ? r.results[0].wait : 0))) || HOUR;
}

/* Tries a code. The try is counted and the code is used up in the same statement, so a hundred guesses sent at the same
   instant are still five tries, and a right code opens one session. Answers "ok", "none", "wrong" or "worn", and the tries left. */
export async function tryCode(env, email, code) {
  const t = now(), hash = await codeHash(env, email, code);
  const newest = "SELECT id FROM login_codes WHERE email = ? AND used_at IS NULL AND expires_at > ? ORDER BY created_at DESC LIMIT 1";
  const row = await env.DB.prepare(
    `UPDATE login_codes SET attempts = attempts + 1, used_at = CASE WHEN code_hash = ? THEN ? END
      WHERE id = (${newest}) AND attempts < ? RETURNING attempts, used_at`
  ).bind(hash, t, email, t, CODE_MAX_TRIES).first();
  if (row) return row.used_at ? { state: "ok" } : { state: "wrong", left: Math.max(CODE_MAX_TRIES - row.attempts, 0) };
  const worn = await env.DB.prepare(newest).bind(email, t).first("id");
  return { state: worn ? "worn" : "none", left: 0 };
}

/* ---------------------------------------------------------------- accounts */
/* Finds the account for a verified sign-in, or makes one.
   Google: matched by Google's own account id first, then by the (Google-verified) email address. */
export async function findOrCreateUser(env, { email, name = null, googleSub = null, method, lang = "en" }) {
  const t = now();
  let user = null;
  if (googleSub) user = await env.DB.prepare("SELECT * FROM users WHERE google_sub = ?").bind(googleSub).first();
  if (!user) user = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();

  let created = false;
  if (!user) {
    const id = crypto.randomUUID();
    try {
      await env.DB.prepare(
        "INSERT INTO users (id, email, email_verified, name, google_sub, signup_method, lang, created_at, updated_at, last_login_at) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(id, email, name, googleSub, method, lang, t, t, t).run();
      created = true;
    } catch (err) {
      if (!/UNIQUE/i.test(String(err && err.message))) throw err; // two sign-ins at the same instant: the other one made the row
    }
    user = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
    if (!user) throw new Error("user row missing after insert");
  }
  if (!created) {                          // only while the account is active: nothing may be written into one that was just deleted
    user = await env.DB.prepare(
      "UPDATE users SET email_verified = 1, google_sub = COALESCE(google_sub, ?), name = COALESCE(name, ?), lang = ?, last_login_at = ?, updated_at = ? WHERE id = ? AND status = 'active' RETURNING *"
    ).bind(googleSub, name, lang, t, t, user.id).first();
  }
  if (!user) throw new HttpError(403, "account_blocked", "This account cannot sign in.");
  return { user, created };
}

/* ---------------------------------------------------------------- sessions */
/* Starts a session and writes the sign-in down. The session this browser had before (this person's or another's) is
   closed for good: a copy of the old cookie is worth nothing. Answers the cookies to set. */
export async function openSession(request, env, { user, method, event, meta, client = "web" }) {
  const token = randomToken(32), t = now(), life = isAdmin(user, env) ? OWNER_SECONDS : SESSION_SECONDS;
  const before = cookies(request)[SESSION_COOKIE], steps = [];
  if (before && before.length <= 200) {
    steps.push(env.DB.prepare("UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL").bind(t, await sha256Hex(before)));
  }
  steps.push(
    env.DB.prepare("INSERT INTO sessions (id, user_id, token_hash, client, method, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), user.id, await sha256Hex(token), client, method, t, t, t + life),
    eventStatement(env, meta, { userId: user.id, email: user.email, method, event }, t));
  await env.DB.batch(steps);
  return [`${SESSION_COOKIE}=${token}; Max-Age=${life}; HttpOnly${COOKIE_TAIL}`, `${HINT_COOKIE}=1; Max-Age=${life}${COOKIE_TAIL}`];
}

export function clearSessionCookies() {
  return [`${SESSION_COOKIE}=; Max-Age=0; HttpOnly${COOKIE_TAIL}`, `${HINT_COOKIE}=; Max-Age=0${COOKIE_TAIL}`];
}

export const tempCookie = (name, value, seconds) => `${name}=${value}; Max-Age=${seconds}; HttpOnly${COOKIE_TAIL}`;

/* The signed-in user for this request, or null. */
export async function getSession(request, env) {
  const token = cookies(request)[SESSION_COOKIE];
  if (!token || token.length > 200) return null;
  const t = now();
  const row = await env.DB.prepare(
    `SELECT s.id AS session_id, s.method AS session_method, s.created_at AS session_start, s.last_seen_at AS seen, u.*
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ? AND u.status = 'active'`
  ).bind(await sha256Hex(token), t).first();
  if (!row) return null;
  const owner = isAdmin(row, env);
  if (owner && (t - row.session_start >= OWNER_SECONDS || t - row.seen >= OWNER_IDLE_SECONDS)) {
    await endSession(env, row.session_id);
    return null;
  }
  if (t - row.seen > (owner ? 300 : HOUR)) await env.DB.prepare("UPDATE sessions SET last_seen_at = ? WHERE id = ?").bind(t, row.session_id).run();
  return { user: row, sessionId: row.session_id, method: row.session_method };
}

export async function endSession(env, sessionId) {
  await env.DB.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL").bind(now(), sessionId).run();
}

/* Every browser this person is signed in with, this one too. */
export async function endEverySession(env, userId) {
  await env.DB.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").bind(now(), userId).run();
}

/* The session of someone who must be signed in for this route. */
export async function requireUser(request, env) {
  requireReady(env);
  const session = await getSession(request, env);
  if (!session) throw new HttpError(401, "signed_out", "Sign in first.");
  return session;
}

/* The site owner. Decided by the ADMIN_EMAIL setting in Cloudflare, never by anything in the database,
   so no row can be edited into an admin. The address must also have been verified by a real sign-in. */
export function isAdmin(user, env) {
  const owner = typeof env.ADMIN_EMAIL === "string" ? env.ADMIN_EMAIL.trim().toLowerCase() : "";
  return !!owner && !!user && user.email_verified === 1 && String(user.email).toLowerCase() === owner;
}

/* Only the owner, and only from the site itself or typed into the address bar. A link on another website must not be able
   to make the owner's browser download the customer lists. */
export async function requireAdmin(request, env) {
  const from = request.headers.get("Sec-Fetch-Site");
  if (from && from !== "same-origin" && from !== "none") throw new HttpError(403, "bad_origin", "This request did not come from the site.");
  const session = await requireUser(request, env);
  if (!isAdmin(session.user, env)) throw new HttpError(403, "forbidden", "This page is only for the site owner.");
  return session;
}

/* The only user details a page ever receives. */
export const publicUser = (u) => ({ email: u.email, name: u.name || null, method: u.signup_method, since: u.created_at });

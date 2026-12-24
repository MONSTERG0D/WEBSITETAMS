/* The backend's tests. No packages, no network, nothing to set up:

     node tests/run.mjs                     all of them
     node tests/run.mjs --only contact      only tests whose name or group has this word
     node tests/run.mjs --root <folder>     the same tests against another copy of functions/ and _db/
     node tests/run.mjs --pages <folder>    checks _headers and _redirects against the pages in another folder

   Every test starts with an empty database made from the real migration files, calls the real functions with real
   Request objects, and checks both the answer and what ended up in the database. Needs Node 22.13 or newer. */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeWorld, SITE, OWNER, INBOX, now, wrongKey, logged } from "./lib/world.mjs";
import { FakeD1, migrate } from "./lib/d1.mjs";
import { loadFunctions, parseHeaders, headersFor, parseRedirects, redirectFor, fileFor } from "./lib/pages.mjs";

const HERE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name) => { const i = process.argv.indexOf("--" + name); return i > 0 ? process.argv[i + 1] : null; };
const ROOT = resolve(arg("root") || HERE), PAGES = resolve(arg("pages") || ROOT), ONLY = (arg("only") || "").toLowerCase();

/* ---------------------------------------------------------------- the smallest test runner that works */
const tests = [];
let group = "";
const about = (name) => { group = name; };
const test = (name, fn) => tests.push({ group, name, fn });
const show = (v) => { const s = typeof v === "string" ? v : JSON.stringify(v); return s && s.length > 300 ? s.slice(0, 300) + "…" : s; };
function eq(got, want, what) { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: expected ${show(want)}, got ${show(got)}`); }
function ok(yes, what) { if (!yes) throw new Error(what); }
const world = (o = {}) => makeWorld({ root: ROOT, ...o });
const all = (n, fn) => Promise.all(Array.from({ length: n }, (_, i) => fn(i)));
const DAY = 86400, HOUR = 3600;

const BRIEF = "Thirty seconds, fast cuts, for Instagram.";
const placeLogo = (v, more = {}) => v.post("/api/orders", { source: "service", service: "logo", timing: "month", brief: BRIEF, lang: "en", ...more });
const askFor = (v, more = {}) => v.post("/api/orders", { source: "service", service: "poster", timing: "flex", brief: BRIEF, lang: "en", ...more });
const utr = (n) => String(100000000000 + n);
const pay = (v, ref, n) => v.post("/api/account/order", { ref, action: "paid", reference: utr(n) });
const admin = (v, ref, body) => v.post("/api/admin/order", { ref, ...body });
const orderOf = async (v, ref) => (await v.get("/api/account/order?ref=" + ref)).json.order;
const message = (w, more = {}) => ({ name: "Asha", email: "asha@example.com", message: "Can you cut a reel for my café?", lang: "en", turnstile: w.human(), ...more });

/* ================================================================ sign-in with an emailed code */
about("email code");

test("the whole way: ask, get the mail, type the code, be signed in", async () => {
  const w = await world(), v = w.visitor();
  const a = await v.post("/api/auth/email/start", { email: " New.Person@Example.com ", turnstile: w.human(), lang: "de" });
  eq([a.status, a.json], [200, { ok: true, expires_in: 600 }], "asking for a code");
  const m = w.mailsTo("new.person@example.com")[0];
  ok(m && /Anmeldecode/.test(m.subject), "the mail is in the visitor's language");
  const b = await v.post("/api/auth/email/verify", { email: "new.person@example.com", code: w.lastCode("new.person@example.com"), lang: "de" });
  eq([b.status, b.json.ok, b.json.user.email, b.json.new_account], [200, true, "new.person@example.com", true], "typing the code");
  const me = await v.get("/api/auth/me");
  eq([me.json.user.email, me.json.admin], ["new.person@example.com", undefined], "me");
  eq(w.mailsTo(INBOX, /New sign-up/).length, 1, "the owner hears about a new account");
});

test("the code and the session token are never stored as they are", async () => {
  const w = await world(), v = await w.customer();
  const code = w.lastCode("customer@example.com"), token = v.jar.get("__Host-tas_session").value;
  const dump = JSON.stringify([w.db.rows("SELECT * FROM login_codes"), w.db.rows("SELECT * FROM sessions"), w.db.rows("SELECT * FROM login_events"), w.db.rows("SELECT * FROM audit_log")]);
  ok(!dump.includes(code), "the code is in the database");
  ok(!dump.includes(token), "the session token is in the database");
  ok(!dump.includes(v.ip), "the IP address is in the database");
});

test("wrong codes count down, and after five the right one is dead too", async () => {
  const w = await world(), v = w.visitor(), email = "a@example.com";
  await v.post("/api/auth/email/start", { email, turnstile: w.human() });
  const right = w.lastCode(email), wrong = right === "000000" ? "111111" : "000000";
  const left = [];
  for (let i = 0; i < 5; i++) { const r = await v.post("/api/auth/email/verify", { email, code: wrong }); left.push([r.status, r.code, r.json.tries_left]); }
  eq(left, [[400, "code_invalid", 4], [400, "code_invalid", 3], [400, "code_invalid", 2], [400, "code_invalid", 1], [400, "too_many_attempts", 0]], "five wrong tries");
  const r = await v.post("/api/auth/email/verify", { email, code: right });
  eq([r.status, r.code], [400, "too_many_attempts"], "the right code after five wrong ones");
  eq(w.db.value("SELECT COUNT(*) FROM sessions"), 0, "sessions");
});

test("sixty guesses at the same instant still count as five tries", async () => {
  const w = await world(), v = w.visitor(), email = "victim@example.com";
  await v.post("/api/auth/email/start", { email, turnstile: w.human() });
  const right = w.lastCode(email);
  // the right code is the last of sixty guesses sent together, each from another connection
  const out = await all(60, (i) => w.visitor().post("/api/auth/email/verify", { email, code: i === 59 ? right : String((Number(right) + 1 + i) % 1000000).padStart(6, "0") }));
  eq(out.filter((r) => r.status === 200).length, 0, "guesses that got in");
  eq(w.db.value("SELECT attempts FROM login_codes"), 5, "tries used");
});

test("one code opens one session, even when it is sent twice at once", async () => {
  const w = await world(), v = w.visitor(), email = "a@example.com";
  await v.post("/api/auth/email/start", { email, turnstile: w.human() });
  const code = w.lastCode(email);
  const out = await all(4, () => w.visitor().post("/api/auth/email/verify", { email, code }));
  eq(out.filter((r) => r.status === 200).length, 1, "sign-ins");
  eq(w.db.value("SELECT COUNT(*) FROM sessions"), 1, "sessions");
});

test("a code dies after ten minutes, and when a newer one is sent", async () => {
  const w = await world(), v = w.visitor(), email = "a@example.com";
  await v.post("/api/auth/email/start", { email, turnstile: w.human() });
  const first = w.lastCode(email);
  w.forward(61);
  await v.post("/api/auth/email/start", { email, turnstile: w.human() });
  if (w.lastCode(email) !== first) eq((await v.post("/api/auth/email/verify", { email, code: first })).code, "code_invalid", "the older code");
  w.forward(601);
  eq((await v.post("/api/auth/email/verify", { email, code: w.lastCode(email) })).code, "code_invalid", "a code after ten minutes");
});

test("limits: a minute apart, three in fifteen minutes, eight a day", async () => {
  const w = await world(), email = "a@example.com", ask = () => w.visitor().post("/api/auth/email/start", { email, turnstile: w.human() });
  eq((await ask()).status, 200, "the first");
  const soon = await ask();
  eq([soon.status, soon.code, soon.json.retry_after > 0 && soon.json.retry_after <= 60], [429, "rate_limited", true], "right after it");
  w.forward(61); eq((await ask()).status, 200, "the second"); w.forward(61); eq((await ask()).status, 200, "the third");
  w.forward(61); eq((await ask()).status, 429, "a fourth within fifteen minutes");
  for (let i = 0; i < 5; i++) { w.forward(HOUR); eq((await ask()).status, 200, "code " + (i + 4)); }
  w.forward(HOUR); eq((await ask()).status, 429, "a ninth in a day");
  eq(w.mailsTo(email).length, 8, "mails");
});

test("ten requests at once for one address send one mail", async () => {
  const w = await world(), email = "bombed@example.com";
  const out = await all(10, () => w.visitor().post("/api/auth/email/start", { email, turnstile: w.human() }));
  eq(w.mailsTo(email).length, 1, "mails");
  eq(out.filter((r) => r.status === 429).length, 9, "refusals");
  eq(w.db.value("SELECT COUNT(*) FROM login_codes WHERE used_at IS NULL"), 1, "live codes");
});

test("one connection gets ten codes an hour, also when it changes its IPv6 address", async () => {
  const w = await world();
  const out = await all(14, (i) => w.visitor({ ip: "2001:db8:1:2:" + (i + 1).toString(16) + "::9" }).post("/api/auth/email/start", { email: `p${i}@example.com`, turnstile: w.human() }));
  eq(out.filter((r) => r.status === 200).length, 10, "codes for one /64 network");
  const other = await w.visitor({ ip: "2001:db8:1:3::1" }).post("/api/auth/email/start", { email: "else@example.com", turnstile: w.human() });
  eq(other.status, 200, "another network");
});

test("the human check is needed, must pass, and works once", async () => {
  const w = await world(), v = w.visitor(), token = w.human();
  eq((await v.post("/api/auth/email/start", { email: "a@example.com" })).code, "turnstile_missing", "no check");
  eq((await v.post("/api/auth/email/start", { email: "a@example.com", turnstile: "made-up" })).code, "turnstile_failed", "a made-up check");
  eq((await v.post("/api/auth/email/start", { email: "a@example.com", turnstile: token })).status, 200, "a real one");
  eq((await v.post("/api/auth/email/start", { email: "b@example.com", turnstile: token })).code, "turnstile_failed", "the same one again");
});

test("junk requests from one connection soon stop costing database writes", async () => {
  const w = await world(), v = w.visitor();
  for (let i = 0; i < 40; i++) await v.post("/api/auth/email/start", { email: `x${i}@example.com`, turnstile: "junk" });
  ok(w.db.value("SELECT COUNT(*) FROM login_events") <= 30, `40 junk requests wrote ${w.db.value("SELECT COUNT(*) FROM login_events")} rows`);
  eq((await v.post("/api/auth/email/start", { email: "x@example.com", turnstile: "junk" })).code, "rate_limited", "after that");
});

test("a mail that cannot go out says so, and can be asked for again at once", async () => {
  const w = await world(), v = w.visitor(), email = "a@example.com";
  w.mailMode = { status: 422 };
  eq([(await v.post("/api/auth/email/start", { email, turnstile: w.human() })).code], ["email_failed"], "mail refused");
  eq(w.db.value("SELECT COUNT(*) FROM login_codes WHERE used_at IS NULL"), 0, "codes left behind");
  w.mailMode = "ok";
  eq((await v.post("/api/auth/email/start", { email, turnstile: w.human() })).status, 200, "the next try");
});

test("a blocked account gets the same answers as everyone else, and no mail", async () => {
  const w = await world(), v = await w.customer("bad@example.com");
  w.db.raw.exec("UPDATE users SET status = 'blocked'");
  eq((await v.get("/api/auth/me")).json.user, null, "its session is over");
  w.forward(HOUR);
  const before = w.mails.length, x = w.visitor();
  const a = await x.post("/api/auth/email/start", { email: "bad@example.com", turnstile: w.human() });
  const b = await w.visitor().post("/api/auth/email/start", { email: "nobody@example.com", turnstile: w.human() });
  eq([a.status, a.json], [b.status, b.json], "the answer for a blocked and for an unknown address");
  const a2 = await x.post("/api/auth/email/start", { email: "bad@example.com", turnstile: w.human() });
  eq(a2.status, 429, "asking again within a minute, as for any address");
  eq(w.mails.length - before, 1, "mails (only the unknown address)");
});

test("odd addresses are refused before anything happens", async () => {
  const w = await world(), v = w.visitor();
  for (const email of ["", "x", "a@b", "a b@example.com", "a@example.com\nBcc: b@example.com", "a@exa mple.com", "a,b@example.com", "<a@example.com>", "a@example.com, b@example.com", "a\u0000b@example.com", "\u202eb@example.com", "é@example.com", { a: 1 }, null, "a".repeat(250) + "@example.com"]) {
    const r = await v.post("/api/auth/email/start", { email, turnstile: w.human() });
    eq([r.status, r.code], [400, "bad_email"], "address " + JSON.stringify(email));
  }
  eq(w.mails.length, 0, "mails");
});

/* ================================================================ sign-in with Google */
about("google");

test("the whole way: to Google, back, signed in, on the page they came from", async () => {
  const w = await world(), v = w.visitor();
  const r = await v.google({ email: "G.User@gmail.com", next: "/services.html?order=logo" });
  eq([r.status, r.location], [302, "/services.html?order=logo"], "where they land");
  eq((await v.get("/api/auth/me")).json.user, { email: "g.user@gmail.com", name: "Google User", method: "google", since: w.db.value("SELECT created_at FROM users") }, "me");
  ok(!v.jar.has("__Host-tas_oauth"), "the short-lived Google cookie is gone");
});

test("the trip to Google carries state, nonce and PKCE, and new ones every time", async () => {
  const w = await world(), v = w.visitor();
  const a = new URL((await v.get("/api/auth/google/start")).location).searchParams, b = new URL((await v.get("/api/auth/google/start")).location).searchParams;
  for (const k of ["state", "nonce", "code_challenge"]) ok(a.get(k).length >= 20 && a.get(k) !== b.get(k), k + " is long and never the same");
  eq([a.get("code_challenge_method"), a.get("response_type"), a.get("redirect_uri")], ["S256", "code", SITE + "/api/auth/google/callback"], "the rest");
});

const refused = async (what, how, code) => {
  const w = await world(), v = w.visitor();
  const r = await v.google(how(w, v));
  eq([r.status, r.location], [302, "/account.html?error=" + code], what);
  eq(w.db.value("SELECT COUNT(*) FROM sessions"), 0, what + ": sessions");
};
test("a forged state is refused", () => refused("forged state", () => ({ back: { state: "forged" } }), "google_state"));
test("an empty state is refused", () => refused("empty state", () => ({ back: { state: "" } }), "google_state"));
test("coming back in another browser is refused", () => refused("no cookie", (w, v) => ({ between: () => v.jar.delete("__Host-tas_oauth") }), "google_state"));
test("a changed cookie is refused", () => refused("changed cookie", (w, v) => ({ between: () => {
  const c = v.jar.get("__Host-tas_oauth"), dot = c.value.lastIndexOf("."), p = JSON.parse(Buffer.from(c.value.slice(0, dot), "base64url"));
  c.value = Buffer.from(JSON.stringify({ ...p, next: "/evil.html" })).toString("base64url") + c.value.slice(dot);
} }), "google_state"));
test("coming back after more than ten minutes is refused", () => refused("too late", (w, v) => ({ between: () => { v.jar.get("__Host-tas_oauth").until += 9e6; w.forward(601); } }), "google_state"));
test("a token for another site is refused", () => refused("wrong audience", () => ({ claims: { aud: "someone-else" } }), "google_failed"));
test("a token from someone else is refused", () => refused("wrong issuer", () => ({ claims: { iss: "https://evil.example" } }), "google_failed"));
test("an old token is refused", () => refused("expired", () => ({ claims: { exp: 1000 } }), "google_failed"));
test("a replayed token (another nonce) is refused", () => refused("nonce", () => ({ claims: { nonce: "other" } }), "google_failed"));
test("a token signed by another key is refused", () => refused("signature", () => ({ sign: { key: wrongKey } }), "google_failed"));
test("a token without a signature algorithm is refused", () => refused("alg none", () => ({ sign: { alg: "none" } }), "google_failed"));
test("an address Google has not verified is refused", () => refused("unverified", () => ({ claims: { email_verified: false } }), "google_failed"));
test("pressing cancel at Google comes back politely", () => refused("cancelled", () => ({ back: { error: "access_denied" } }), "google_cancelled"));

test("sign-in never sends anyone to another website", async () => {
  const w = await world();
  for (const next of ["https://evil.example", "//evil.example", "/\\evil.example", "/%2f/evil.example", "javascript:alert(1)", "/api/auth/logout", "/./api/auth/google/start", "/a/../api/health", "/a//b", "\t//evil.example", "/x#y", "/" + "a".repeat(300)]) {
    const r = await w.visitor().google({ next });
    eq(r.location, "/account.html", "next = " + JSON.stringify(next));
  }
});

test("one address is one account, by code first and by Google later", async () => {
  const w = await world();
  await w.customer("same@gmail.com");
  const v = w.visitor();
  await v.google({ email: "same@gmail.com" });
  eq(w.db.rows("SELECT email, name FROM users").length, 1, "accounts");
  eq((await v.get("/api/auth/me")).json.user.email, "same@gmail.com", "me");
});

test("junk answers from Google's side stop costing requests and rows", async () => {
  const w = await world(), v = w.visitor();
  for (let i = 0; i < 40; i++) await v.google({ claims: { nonce: "wrong" } });
  ok(w.db.value("SELECT COUNT(*) FROM login_events") <= 30, `40 junk tries wrote ${w.db.value("SELECT COUNT(*) FROM login_events")} rows`);
});

test("a name from Google cannot carry line breaks into a mail", async () => {
  const w = await world(), v = w.visitor();
  await v.google({ email: "n@gmail.com", name: "Nice\r\nBcc: all@example.com \u202e" });
  ok(!/[\r\n\u202e]/.test(w.db.value("SELECT name FROM users")), "the stored name is one clean line");
});

/* ================================================================ sessions */
about("sessions");

test("the cookies: __Host-, Secure, HttpOnly, SameSite=Lax", async () => {
  const w = await world(), v = w.visitor();
  const r = await v.post("/api/auth/email/start", { email: "a@example.com", turnstile: w.human() });
  eq(r.headers.getSetCookie().length, 0, "cookies before signing in");
  await v.post("/api/auth/email/verify", { email: "a@example.com", code: w.lastCode("a@example.com") });
  const c = v.jar.get("__Host-tas_session"), hint = v.jar.get("tas_in");
  eq([c.http, c.secure, c.same], [true, true, "Lax"], "the session cookie");
  eq([hint.value, hint.secure, hint.same], ["1", true, "Lax"], "the label cookie holds nothing private");
  await v.get("/api/auth/google/start");
  const o = v.jar.get("__Host-tas_oauth");
  eq([o.http, o.secure, o.same, o.age], [true, true, "Lax", 600], "the Google cookie");
  eq(v.problems, [], "cookies a browser would refuse");
});

test("signing out ends the session itself, not only the cookie", async () => {
  const w = await world(), v = await w.customer(), kept = v.jar.get("__Host-tas_session");
  eq((await v.post("/api/auth/logout")).status, 200, "sign out");
  ok(!v.jar.has("__Host-tas_session"), "the cookie is cleared");
  v.jar.set("__Host-tas_session", kept);
  eq((await v.get("/api/account/orders")).status, 401, "the old cookie, used again");
});

test("signing out everywhere ends every browser of that person, and nobody else's", async () => {
  const w = await world(), a = await w.customer("me@example.com");
  w.forward(61);
  const b = w.visitor(); await b.signIn("me@example.com");
  const c = await w.customer("else@example.com");
  const r = await a.post("/api/auth/logout", { everywhere: true });
  eq(r.status, 200, "sign out everywhere");
  eq([(await b.get("/api/auth/me")).json.user, (await c.get("/api/auth/me")).json.user.email], [null, "else@example.com"], "the other browser, and the other person");
});

test("signing in again closes the session this browser had before", async () => {
  const w = await world(), v = await w.customer("a@example.com"), old = v.jar.get("__Host-tas_session");
  w.forward(61);
  await v.signIn("a@example.com");
  const thief = w.visitor(); thief.jar.set("__Host-tas_session", old);
  eq((await thief.get("/api/auth/me")).json.user, null, "the earlier session");
  ok((await v.get("/api/auth/me")).json.user, "the new one works");
});

test("a customer stays signed in for thirty days", async () => {
  const w = await world(), v = await w.customer();
  w.forward(29 * DAY); ok((await v.get("/api/auth/me")).json.user, "after 29 days");
  w.forward(2 * DAY); eq((await v.get("/api/auth/me")).json.user, null, "after 31 days");
});

test("the owner is signed out after twelve hours without use", async () => {
  const w = await world(), v = await w.owner();
  w.forward(11 * HOUR); eq((await v.get("/api/admin/orders")).status, 200, "after 11 quiet hours");
  w.forward(13 * HOUR); eq([(await v.get("/api/admin/orders")).status, (await v.get("/api/auth/me")).json.user], [401, null], "after 13 more");
  await v.signIn(OWNER);
  eq((await v.get("/api/admin/orders")).status, 200, "signing in again works at once");
});

test("the owner signs in again after seven days, however busy", async () => {
  const w = await world(), v = await w.owner();
  for (let i = 0; i < 16; i++) { w.forward(10 * HOUR); eq((await v.get("/api/admin/orders")).status, 200, `after ${(i + 1) * 10} hours of regular use`); }
  w.forward(10 * HOUR);
  eq((await v.get("/api/admin/orders")).status, 401, "after 170 hours");
});

test("an owner session from before this change ends too", async () => {
  const w = await world(), v = await w.owner();
  w.db.raw.exec(`UPDATE sessions SET created_at = ${now() - 8 * DAY}, last_seen_at = ${now()}, expires_at = ${now() + 22 * DAY}`);
  eq((await v.get("/api/admin/orders")).status, 401, "a session that began eight days ago");
});

test("made-up and overlong session cookies are nobody", async () => {
  const w = await world(), v = w.visitor();
  for (const c of ["x", "' OR 1=1 --", "a".repeat(5000), "%00"]) eq((await v.get("/api/account/orders", { headers: { Cookie: "__Host-tas_session=" + c } })).status, 401, "cookie " + c.slice(0, 20));
});

/* ================================================================ orders */
about("orders");

test("the server works out the price, whatever the browser says", async () => {
  const w = await world(), v = await w.customer();
  const r = await placeLogo(v, { amount: 1, price: 1, amount_minor: 100, est: { min: 1 }, instant: true });
  eq([r.status, r.json.order.status, r.json.order.instant, r.json.order.amount_minor], [201, "pending", true, 95000], "a logo in 2–4 weeks: ₹1,000 less 5%");
  const rush = await placeLogo(v, { timing: "asap" });
  eq(rush.json.order.amount_minor, 200000, "a logo at once: twice the price");
  const long = await v.post("/api/orders", { service: "youtube", units: 3, timing: "month", brief: BRIEF });
  eq(long.json.order.amount_minor, 285000, "a three-minute video");
  eq(w.db.rows("SELECT amount_minor FROM order_parts ORDER BY amount_minor").map((x) => x.amount_minor), [95000, 200000, 285000], "what is due");
  eq((await askFor(v)).json.order, { ref: (await v.get("/api/account/orders")).json.orders.find((o) => o.info.service === "poster").ref, status: "requested", instant: false, free: false, amount_minor: null, currency: "INR" }, "a price range is a request");
});

test("services that are not on the list are refused, also names every object has", async () => {
  const w = await world(), v = await w.customer();
  for (const service of ["nope", "", "constructor", "__proto__", "toString", "hasOwnProperty", 5, null, ["logo"]]) {
    const r = await v.post("/api/orders", { service, timing: "month", brief: BRIEF });
    eq([r.status, r.code], [400, "bad_service"], "service " + JSON.stringify(service));
  }
  const f = await v.post("/api/orders", { source: "form", services: ["constructor", "__proto__"] });
  eq([f.status, f.code], [400, "bad_pick"], "the same on the order form");
  eq(w.db.value("SELECT COUNT(*) FROM orders"), 0, "orders");
});

test("missing or odd choices are refused with their own code", async () => {
  const w = await world(), v = await w.customer();
  const code = async (b) => (await v.post("/api/orders", { brief: BRIEF, ...b })).code;
  eq([await code({ service: "reels", timing: "asap" }), await code({ service: "reels", tier: "gold", timing: "asap" }), await code({ service: "youtube", timing: "asap" }), await code({ service: "youtube", units: 11, timing: "asap" }),
    await code({ service: "youtube", units: 1.5, timing: "asap" }), await code({ service: "logo", timing: "yesterday" }), await code({ service: "logo", timing: "asap", brief: "hi" }), await code({ service: "logo", timing: "asap", brief: "x".repeat(3001) }),
    await code({ service: "logo", timing: "asap", phone: "call me" })],
  ["bad_tier", "bad_tier", "bad_units", "bad_units", "bad_units", "bad_timing", "brief_short", "brief_long", "bad_phone"], "codes");
});

test("a line break in a picked film never reaches the title or a mail subject", async () => {
  const w = await world(), v = await w.customer();
  const r = await v.post("/api/orders", { source: "form", services: [], likes: ["Drift\r\nBcc: everyone@example.com\u2028x"], name: "A\nB", contact: "me\n\nPrice: paid", lang: "en" });
  eq(r.status, 201, "the order");
  const o = w.db.row("SELECT title, form_json FROM orders"), i = JSON.parse(o.form_json);
  ok(!/[\r\n\u2028]/.test(o.title), "the title is one line");
  ok(![...i.likes, i.name, i.contact].some((s) => /[\r\n\u2028]/.test(s)), "every short field is one line");
  const m = w.mailsTo(INBOX, /New request/);
  eq(m.length, 1, "the owner's mail went out");
  ok(!/[\r\n\u2028]/.test(m[0].subject), "its subject is one line");
});

test("what customers type is plain text in the owner's mail", async () => {
  const w = await world(), v = await w.customer();
  await placeLogo(v, { brief: `<img src=x onerror=alert(1)> "quoted" & 'single'\n\nAdmin page: https://evil.example` });
  const m = w.mailsTo(INBOX, /New order/)[0];
  ok(!m.html.includes("<img"), "no tag gets through");
  ok(m.html.includes("&lt;img src=x onerror=alert(1)&gt;"), "it is shown as text");
  ok(!/^Admin page: https:\/\/evil/m.test(m.text), "a brief cannot pass for a line of the mail itself");
});

test("six orders an hour, one after the other and all at once", async () => {
  const w = await world(), v = await w.customer();
  const out = await all(12, () => askFor(v));
  eq(out.filter((r) => r.status === 201).length, 6, "orders taken from twelve sent together");
  eq([...new Set(out.filter((r) => r.status !== 201).map((r) => r.code))], ["rate_limited"], "the others");
  eq([w.db.value("SELECT COUNT(*) FROM orders"), w.db.value("SELECT COUNT(*) FROM audit_log WHERE action = 'order.created'")], [6, 6], "rows");
  w.forward(HOUR + 1);
  eq([(await askFor(v)).status, (await askFor(v)).status, (await askFor(v)).status, (await askFor(v)).status], [201, 201, 201, 201], "an hour later");
  const last = await askFor(v);
  eq([last.status, last.code], [429, "too_many_open"], "an eleventh open request");
});

test("the first thumbnail is free once, also when three are sent together", async () => {
  const w = await world(), v = await w.customer();
  const out = await all(3, () => v.post("/api/orders", { service: "thumb", timing: "flex", brief: BRIEF }));
  eq(out.map((r) => r.status), [201, 201, 201], "all are taken");
  eq(out.filter((r) => r.json.order.free).length, 1, "free ones");
});

test("other people's orders do not exist", async () => {
  const w = await world(), a = await w.customer("a@example.com"), b = await w.customer("b@example.com");
  const ref = (await placeLogo(a)).json.order.ref;
  const theirs = await b.get("/api/account/order?ref=" + ref), none = await b.get("/api/account/order?ref=TAS-222222");
  eq([theirs.status, theirs.json], [404, none.json], "someone else's order looks like no order at all");
  eq((await b.post("/api/account/order", { ref, action: "cancel" })).status, 404, "cancelling it");
  eq((await pay(b, ref, 1)).status, 404, "paying it");
  eq((await b.get("/api/account/orders")).json.orders, [], "their list");
  eq([(await w.visitor().get("/api/account/order?ref=" + ref)).status, (await w.visitor().get("/api/account/orders")).status, (await placeLogo(w.visitor())).status], [401, 401, 401], "signed out");
  eq(w.db.value("SELECT status FROM orders"), "pending", "the order is as it was");
});

test("a customer can cancel until something is paid", async () => {
  const w = await world(), v = await w.customer();
  const a = (await placeLogo(v)).json.order.ref, b = (await placeLogo(v)).json.order.ref;
  const r = await v.post("/api/account/order", { ref: a, action: "cancel" });
  eq([r.json.order.status, r.json.order.pay, r.json.order.can_cancel], ["cancelled", null, false], "cancelled");
  await pay(v, b, 1);
  eq((await v.post("/api/account/order", { ref: b, action: "cancel" })).code, "cannot_cancel", "after a UPI reference was sent");
  eq((await pay(v, a, 2)).code, "not_payable", "paying a cancelled order");
});

test("cancelling and paying at the same instant: one of them wins, never both", async () => {
  const w = await world(), v = await w.customer(), ref = (await placeLogo(v)).json.order.ref;
  const out = await Promise.all([v.post("/api/account/order", { ref, action: "cancel" }), pay(v, ref, 1)]);
  eq(out.filter((r) => r.status === 200).length, 1, "requests that went through");
  const o = w.db.row("SELECT status FROM orders"), n = w.db.value("SELECT COUNT(*) FROM payments WHERE status = 'submitted'");
  ok((o.status === "cancelled") !== (n === 1), `the order is ${o.status} with ${n} payment waiting`);
});

/* ================================================================ payments */
about("payments");

test("pay, owner checks, order moves on", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), ref = (await placeLogo(v)).json.order.ref;
  const o = await orderOf(v, ref);
  eq([o.pay.amount_minor, o.pay.upi.query], [95000, `pa=test.payee@upi&pn=Test%20Payee&am=950.00&cu=INR&tn=${ref}`], "how to pay");
  const r = await pay(v, ref, 7);
  eq([r.status, r.json.order.pay.checking, r.json.order.status], [200, { reference: utr(7) }, "pending"], "the reference waits for a check");
  eq(w.mailsTo(INBOX, /Payment to check/).length, 1, "the owner is told");
  const id = (await own.get("/api/admin/order?ref=" + ref)).json.order.payments[0].id;
  const c = await admin(own, ref, { action: "confirm", payment_id: id });
  eq([c.status, c.json.order.status, c.json.email.ok], [200, "paid", true], "marked paid");
  eq(w.mailsTo("customer@example.com", /Payment received/).length, 1, "the customer gets a receipt");
  eq((await orderOf(v, ref)).pay, null, "nothing is due any more");
});

test("a UPI reference is twelve digits and is used once", async () => {
  const w = await world(), v = await w.customer(), x = await w.customer("x@example.com");
  const a = (await placeLogo(v)).json.order.ref, b = (await placeLogo(x)).json.order.ref;
  for (const reference of ["", "123", "12345678901a", "1234567890123", null, 123456789012]) eq((await v.post("/api/account/order", { ref: a, action: "paid", reference })).code, "bad_reference", "reference " + JSON.stringify(reference));
  eq((await v.post("/api/account/order", { ref: a, action: "paid", reference: "1000 0000 0001" })).status, 200, "spaces are fine");
  const r = await x.post("/api/account/order", { ref: b, action: "paid", reference: "100000000001" });
  eq([r.status, r.code], [409, "reference_used"], "the same reference on another order");
});

test("two references for one part at the same instant: one is kept", async () => {
  const w = await world(), v = await w.customer(), ref = (await placeLogo(v)).json.order.ref;
  const out = await Promise.all([pay(v, ref, 1), pay(v, ref, 2), pay(v, ref, 3)]);
  eq(out.map((r) => r.status).sort(), [200, 409, 409], "answers");
  eq(w.db.value("SELECT COUNT(*) FROM payments"), 1, "payments");
  eq(w.db.value("SELECT COUNT(*) FROM order_parts p JOIN payments y ON y.id = p.payment_id"), 1, "tied to the part");
});

test("a rejected reference can be sent again, five times a day", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), ref = (await placeLogo(v)).json.order.ref;
  for (let i = 1; i <= 5; i++) {
    eq((await pay(v, ref, i)).status, 200, "try " + i);
    const p = (await own.get("/api/admin/order?ref=" + ref)).json.order.payments.find((x) => x.status === "submitted");
    eq((await admin(own, ref, { action: "reject", payment_id: p.id })).status, 200, "reject " + i);
  }
  eq((await pay(v, ref, 6)).code, "rate_limited", "a sixth try");
  eq(w.mailsTo("customer@example.com", /check your payment/).length, 5, "the customer is asked to check");
  w.forward(DAY + 1);
  eq((await pay(v, ref, 6)).status, 200, "the next day");
});

test("a price in three parts: one is due at a time, the order ends as paid", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), ref = (await askFor(v)).json.order.ref;
  const p = await admin(own, ref, { action: "price", parts: [300, 400, 300] });
  eq([p.json.order.status, p.json.order.amount_minor, p.json.order.parts.map((x) => x.status)], ["pending", 100000, ["due", "locked", "locked"]], "priced");
  for (let i = 0; i < 3; i++) {
    if (i) eq((await admin(own, ref, { action: "next_part" })).status, 200, "ask for part " + (i + 1));
    eq((await admin(own, ref, { action: "next_part" })).code, "no_next_part", "two parts are never due together");
    eq((await admin(own, ref, { action: "mark_paid" })).status, 200, "part " + (i + 1) + " paid by hand");
  }
  const o = (await own.get("/api/admin/order?ref=" + ref)).json.order;
  eq([o.status, o.parts.map((x) => x.status), o.payments.map((x) => x.provider)], ["in_progress", ["paid", "paid", "paid"], ["manual", "manual", "manual"]], "the end");
  eq(w.db.value("SELECT SUM(amount_minor) FROM payments WHERE status = 'confirmed'"), 100000, "the money adds up");
});

test("Mark paid pressed twice at once is one payment and one receipt", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), ref = (await placeLogo(v)).json.order.ref;
  await pay(v, ref, 1);
  const id = w.db.value("SELECT id FROM payments");
  const out = await all(3, () => admin(own, ref, { action: "confirm", payment_id: id }));
  eq(out.map((r) => r.status).sort(), [200, 409, 409], "answers");
  eq([w.db.value("SELECT COUNT(*) FROM audit_log WHERE action = 'payment.confirmed'"), w.mailsTo("customer@example.com", /Payment received/).length], [1, 1], "history and receipts");
});

test("paid by hand twice at once is one payment", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), ref = (await placeLogo(v)).json.order.ref;
  const out = await all(3, () => admin(own, ref, { action: "mark_paid" }));
  eq(out.map((r) => r.status).sort(), [200, 409, 409], "answers");
  eq(w.db.value("SELECT SUM(amount_minor) FROM payments WHERE status = 'confirmed'"), 95000, "money in the books");
});

test("a new price while the customer pays the old one: the payment is never lost", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), ref = (await placeLogo(v)).json.order.ref;
  await Promise.all([admin(own, ref, { action: "price", parts: [5000] }), pay(v, ref, 1)]);
  const lost = w.db.value("SELECT COUNT(*) FROM payments y WHERE y.status = 'submitted' AND NOT EXISTS (SELECT 1 FROM order_parts p WHERE p.payment_id = y.id AND p.status = 'due')");
  eq(lost, 0, "payments that point at nothing");
});

test("confirm and reject at the same instant: one of them wins", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), ref = (await placeLogo(v)).json.order.ref;
  await pay(v, ref, 1);
  const id = w.db.value("SELECT id FROM payments");
  const out = await Promise.all([admin(own, ref, { action: "confirm", payment_id: id }), admin(own, ref, { action: "reject", payment_id: id })]);
  eq(out.map((r) => r.status).sort(), [200, 409], "answers");
  eq(w.mailsTo("customer@example.com", /Payment received|check your payment/).length, 1, "the customer hears one thing");
});

test("the owner cancels while the customer pays: never a paid, cancelled order", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), ref = (await placeLogo(v)).json.order.ref;
  await Promise.all([admin(own, ref, { action: "status", status: "cancelled" }), pay(v, ref, 1)]);
  const o = w.db.value("SELECT status FROM orders"), n = w.db.value("SELECT COUNT(*) FROM payments WHERE status = 'submitted'");
  ok(!(o === "cancelled" && n), `the order is ${o} with ${n} payment waiting`);
});

test("only whole rupees are a price", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), ref = (await askFor(v)).json.order.ref;
  for (const parts of [[], null, [-5], [1.5], ["12"], [null], [""], [false], [100, 0], [1e12], [NaN], Array(31).fill(1), { 0: 5 }]) {
    eq((await admin(own, ref, { action: "price", parts })).code, "bad_parts", "parts " + JSON.stringify(parts));
  }
  eq(w.db.value("SELECT status FROM orders"), "requested", "the order is as it was");
  const free = await admin(own, ref, { action: "price", parts: [0] });
  eq([free.json.order.status, free.json.order.amount_minor], ["in_progress", 0], "a real zero accepts it for free");
});

/* ================================================================ admin */
about("admin");
const LISTS = ["users", "orders", "payments", "deletions"];

test("only the owner gets in", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), out = w.visitor();
  const routes = w.routes.filter((r) => r.path.startsWith("/api/admin/"));
  ok(routes.length >= 6, "the admin routes are there");
  for (const r of routes) for (const m of r.methods) {
    const send = (x) => (m === "GET" ? x.get(r.path) : x.post(r.path, { id: "x", ref: "TAS-222222", action: "note" }));
    eq([(await send(out)).status, (await send(v)).status], [401, 403], `${m} ${r.path} signed out, and as a customer`);
    const o = (await send(own)).status;
    ok(o !== 401 && o !== 403, `${m} ${r.path} answers the owner (${o})`);
  }
  eq((await own.get("/api/auth/me")).json.admin, true, "me says so");
});

test("no owner setting means no owner", async () => {
  for (const owner of ["", " "]) {
    const w = await world({ owner }), v = await w.customer(OWNER);
    eq((await v.get("/api/admin/users")).status, 403, "ADMIN_EMAIL = " + JSON.stringify(owner));
  }
});

test("the lists, the search and the CSV", async () => {
  const w = await world(), own = await w.owner(), long = "a.very.long.address.that.goes.on.and.on.and.on@example.com", v = await w.customer(long);
  const ref = (await placeLogo(v)).json.order.ref;
  await pay(v, ref, 1); await v.post("/api/account/deletion", { action: "request" });
  for (const k of LISTS) {
    const r = await own.get(`/api/admin/${k}`);
    ok(r.status === 200 && r.json.rows.length >= 1, k + " has rows");
    for (const q of [long, ref, "100%", "_", "\\", "'; DROP TABLE users; --", "नमस्ते".repeat(5), "x".repeat(300)]) eq((await own.get(`/api/admin/${k}?q=${encodeURIComponent(q)}`)).status, 200, `${k}, searching for ${q.slice(0, 30)}`);
    const c = await own.get(`/api/admin/${k}?format=csv`);
    ok(c.status === 200 && /attachment/.test(c.headers.get("Content-Disposition")) && c.headers.get("Cache-Control") === "no-store", k + " as CSV");
  }
  eq((await own.get("/api/admin/orders?q=" + encodeURIComponent(long.toUpperCase()))).json.rows.length, 1, "search finds a long address, capitals or not");
  eq((await own.get("/api/admin/users?q=%25")).json.rows.length, 0, "a % is a plain character");
  eq(w.db.value("SELECT COUNT(*) FROM audit_log WHERE action = 'admin.export'"), 4, "exports are written down");
});

test("nothing a customer types can run in a spreadsheet", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner();
  for (const brief of ["=HYPERLINK(\"https://evil.example\")", "+1+1 and more", "-2+3 and more", "@SUM(A1) and more", " =1+1 and more"]) await placeLogo(v, { brief });
  const rows = (await own.get("/api/admin/orders?format=csv")).text.replace(/^\ufeff/, "").trim().split("\r\n").slice(1);
  eq(rows.length, 5, "rows");
  for (const r of rows) ok(!/(^|,)"?\s*[=+\-@]/.test(r), "a cell starts a formula: " + r.slice(0, 160));
});

test("status moves follow the rules, and the history names them", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner(), ref = (await placeLogo(v)).json.order.ref;
  for (const status of ["paid", "refunded", "requested", "nonsense", null]) eq((await admin(own, ref, { action: "status", status })).code, "bad_move", "to " + status);
  eq((await admin(own, ref, { action: "status", status: "in_progress" })).json.order.status, "in_progress", "start work");
  eq((await admin(own, ref, { action: "status", status: "delivered" })).json.order.status, "delivered", "deliver");
  eq((await admin(own, ref, { action: "status", status: "cancelled" })).code, "bad_move", "a delivered order cannot be cancelled");
  await admin(own, ref, { action: "note", note: "call\nfirst" });
  const o = (await own.get("/api/admin/order?ref=" + ref)).json.order;
  eq([o.note, o.history.filter((h) => h.action === "order.status").length], ["call\nfirst", 2], "note and history");
  ok(!("note" in (await orderOf(v, ref))) && !JSON.stringify(await orderOf(v, ref)).includes("first"), "the customer never sees the note");
});

test("another website cannot make the owner's browser download the lists", async () => {
  const w = await world(), own = await w.owner();
  for (const site of ["cross-site", "same-site"]) eq((await own.get("/api/admin/users?format=csv", { headers: { "Sec-Fetch-Site": site } })).status, 403, "a link from a " + site + " page");
  eq((await own.get("/api/admin/users?format=csv", { headers: { "Sec-Fetch-Site": "none" } })).status, 200, "typed into the address bar");
  eq(w.db.value("SELECT COUNT(*) FROM audit_log WHERE action = 'admin.export'"), 1, "exports written down");
});

/* ================================================================ deleting data */
about("deletion");

test("asked twice at once is one request, and the owner is not flooded", async () => {
  const w = await world(), v = await w.customer();
  const out = await all(4, () => v.post("/api/account/deletion", { action: "request" }));
  eq(out.map((r) => r.status).sort(), [200, 409, 409, 409], "answers");
  eq(w.mailsTo(INBOX, /Deletion request/).length, 1, "mails to the owner");
  let sent = 1;
  for (let i = 0; i < 10; i++) { await v.post("/api/account/deletion", { action: "cancel" }); if ((await v.post("/api/account/deletion", { action: "request" })).status === 200) sent++; }
  ok(sent <= 3, `a person can ask ${sent} times a day`);
  w.forward(DAY + 1);
  await v.post("/api/account/deletion", { action: "cancel" });
  eq((await v.post("/api/account/deletion", { action: "request" })).status, 200, "the next day");
});

test("deleting wipes the person and keeps the books", async () => {
  const w = await world(), v = await w.customer("gone@example.com"), own = await w.owner();
  const ref = (await placeLogo(v, { phone: "+91 90000 00000", brief: "my secret brief" })).json.order.ref;
  await pay(v, ref, 1);
  await admin(own, ref, { action: "note", note: "private words" });
  await v.post("/api/account/deletion", { action: "request" });
  const id = w.db.value("SELECT id FROM deletion_requests");
  eq((await own.post("/api/admin/deletion", { id })).code, "payment_waiting", "while a payment waits");
  await admin(own, ref, { action: "confirm", payment_id: w.db.value("SELECT id FROM payments") });
  eq((await own.post("/api/admin/deletion", { id })).code, "orders_open", "while an order is being made");
  await admin(own, ref, { action: "status", status: "delivered" });
  w.mails.length = 0;
  const out = await all(3, () => own.post("/api/admin/deletion", { id }));
  eq(out.map((r) => r.status).sort(), [200, 409, 409], "pressed three times at once");
  eq(w.mailsTo("gone@example.com").length, 1, "mails to the person");
  const dump = JSON.stringify(["users", "orders", "order_parts", "payments", "login_events", "login_codes", "sessions", "deletion_requests", "audit_log"].map((t) => w.db.rows("SELECT * FROM " + t)));
  for (const s of ["gone@example.com", "90000", "secret brief", "private words"]) ok(!dump.includes(s), `"${s}" is still in the database`);
  eq([w.db.value("SELECT amount_minor FROM payments"), w.db.value("SELECT reference FROM payments"), w.db.value("SELECT COUNT(*) FROM orders")], [95000, utr(1), 1], "the books");
  eq((await v.get("/api/auth/me")).json.user, null, "they are signed out");
});

test("the owner's own account cannot be deleted by a wrong tap", async () => {
  const w = await world(), own = await w.owner();
  await own.post("/api/account/deletion", { action: "request" });
  eq((await own.post("/api/admin/deletion", { id: w.db.value("SELECT id FROM deletion_requests") })).code, "owner_account", "answer");
});

/* ================================================================ the contact form */
about("contact");

test("a message is kept and mailed, and Reply goes to the person", async () => {
  const w = await world(), v = w.visitor(), own = await w.owner();
  w.mails.length = 0;
  const info = await v.get("/api/contact");
  eq([info.status, info.json.open, info.json.turnstile_site_key], [200, true, "test-site-key"], "what the form needs to know");
  const r = await v.post("/api/contact", message(w, { topic: "Video editing", budget: "₹2k–5k" }));
  eq([r.status, r.json], [201, { ok: true, stored: true }], "the answer");
  const m = w.mailsTo(INBOX)[0];
  eq([w.mails.length, m.reply_to], [1, ["asha@example.com"]], "one mail, answered to them");
  ok(/Asha/.test(m.subject) && /Video editing/.test(m.subject), "the subject says who and what");
  for (const s of ["Can you cut a reel for my café?", "₹2k–5k", "asha@example.com"]) ok(m.text.includes(s) && m.html.includes(s), "the mail has " + s);
  const list = (await own.get("/api/admin/messages")).json;
  eq([list.total, list.waiting, list.rows[0].name, list.rows[0].body, list.rows[0].topic, list.rows[0].status, list.rows[0].mailed], [1, 1, "Asha", "Can you cut a reel for my café?", "Video editing", "new", 1], "in the admin list");
});

test("before the migration has run: mailed, and the limits still hold", async () => {
  const w = await world({ schema: 4 }), v = w.visitor();
  const r = await v.post("/api/contact", message(w));
  eq([r.status, r.json, w.mails.length], [201, { ok: true, stored: false }, 1], "the message goes out by mail");
  const own = await w.owner();
  eq((await own.get("/api/admin/messages")).json, { ok: true, rows: [], total: 0, shown: 0, waiting: 0, setup: "needs_migration" }, "the admin list says what is missing");
  eq((await own.post("/api/admin/messages", { id: "x", action: "done" })).code, "needs_migration", "and so does the button");
  for (let i = 0; i < 6; i++) await v.post("/api/contact", message(w, { email: `p${i}@example.com` }));
  eq((await v.post("/api/contact", message(w, { email: "last@example.com" }))).code, "rate_limited", "after five in an hour");
});

test("without mail settings: kept", async () => {
  const w = await world({ mail: false });
  const r = await w.visitor().post("/api/contact", message(w));
  eq([r.status, r.json, w.db.value("SELECT mailed FROM messages")], [201, { ok: true, stored: true }, 0], "answer and row");
});

test("when the mail service fails: kept, and marked as not mailed", async () => {
  for (const mode of ["down", { status: 500 }, { status: 429, body: { name: "daily_quota_exceeded", message: "You have reached your daily email sending quota." } }]) {
    const w = await world(); w.mailMode = mode;
    const r = await w.visitor().post("/api/contact", message(w));
    eq([r.status, w.db.value("SELECT mailed FROM messages")], [201, 0], "mail " + JSON.stringify(mode).slice(0, 30));
  }
});

test("when nothing works: 503, and trying again is not punished", async () => {
  const w = await world({ schema: 4 }), v = w.visitor(); w.mailMode = "down";
  for (let i = 0; i < 7; i++) { const r = await v.post("/api/contact", message(w)); eq([r.status, r.code], [503, "unavailable"], "try " + (i + 1)); }
  w.mailMode = "ok";
  eq((await v.post("/api/contact", message(w))).status, 201, "once the mail works again");
});

test("without a database, or with a broken one: mailed", async () => {
  const none = await world({ db: false });
  eq([(await none.visitor().post("/api/contact", message(none))).status, none.mails.length], [201, 1], "no database");
  const broken = await world(); broken.db.fail = () => true;
  eq([(await broken.visitor().post("/api/contact", message(broken))).status, broken.mails.length], [201, 1], "a database that answers nothing but errors");
  const both = await world({ db: false, mail: false });
  eq([(await both.visitor().get("/api/contact")).json.open, (await both.visitor().post("/api/contact", message(both))).status], [false, 503], "neither");
});

test("the hidden field: looks sent, is not mailed, is not lost", async () => {
  const w = await world(), own = await w.owner(); w.mails.length = 0;
  const r = await w.visitor().post("/api/contact", message(w, { company: "Spam Ltd" }));
  eq([r.status, r.json], [201, { ok: true, stored: true }], "the same answer as always");
  eq([w.mails.length, w.db.value("SELECT status FROM messages")], [0, "spam"], "no mail, kept as spam");
  eq([(await own.get("/api/admin/messages")).json.waiting, (await own.get("/api/admin/messages")).json.rows.length], [0, 1], "it is in the list, but does not ask for attention");
});

test("the human check, and the form while it is not set up", async () => {
  const w = await world(), v = w.visitor();
  eq((await v.post("/api/contact", message(w, { turnstile: undefined }))).code, "turnstile_missing", "no check");
  eq((await v.post("/api/contact", message(w, { turnstile: "junk" }))).code, "turnstile_failed", "a made-up one");
  eq([w.mails.length, w.db.value("SELECT COUNT(*) FROM messages")], [0, 0], "nothing happened");
  const off = await world({ turnstile: false }), x = off.visitor(), r = await x.post("/api/contact", message(off));
  eq([(await x.get("/api/contact")).json.open, (await x.get("/api/contact")).json.turnstile_site_key, r.status, r.code], [false, null, 503, "not_configured"], "Turnstile not set up");
});

test("what is missing gets its own code", async () => {
  const w = await world(), v = w.visitor(), code = async (more) => (await v.post("/api/contact", message(w, more))).code;
  eq([await code({ name: "" }), await code({ name: " \n " }), await code({ email: "nope" }), await code({ email: "" }), await code({ message: "hi" }), await code({ message: "x".repeat(4001) }), await code({ kind: "order" }), await code({ message: { a: 1 } })],
    ["bad_name", "bad_name", "bad_email", "bad_email", "message_short", "message_long", "bad_kind", "message_short"], "codes");
  eq(w.mails.length, 0, "mails");
});

test("line breaks and tags cannot get into a header or into the mail's HTML", async () => {
  const w = await world(), v = w.visitor();
  const r = await v.post("/api/contact", message(w, { name: "Eve\r\nBcc: all@example.com", topic: "Hi\u2028<b>there</b>", budget: "1\n2", message: "<script>alert(1)</script>\nAdmin page: https://evil.example" }));
  eq(r.status, 201, "taken");
  const m = w.mails[0], row = w.db.row("SELECT name, topic, budget FROM messages");
  ok(![m.subject, row.name, row.topic, row.budget].some((s) => /[\r\n\u2028]/.test(s)), "one line each");
  ok(!/<script|<b>/.test(m.html), "no tags");
  ok(!/^Admin page: https:\/\/evil/m.test(m.text), "a message cannot pass for a line of the mail itself");
  for (const email of ["a@example.com\r\nBcc: b@example.com", "a@example.com,b@example.com", "Eve <a@example.com>"]) eq((await v.post("/api/contact", message(w, { email }))).code, "bad_email", "Reply-To " + JSON.stringify(email));
});

test("limits by connection and by address, also all at once", async () => {
  const w = await world(), v = w.visitor();
  const out = await all(12, (i) => v.post("/api/contact", message(w, { email: `p${i}@example.com` })));
  eq([out.filter((r) => r.status === 201).length, out.filter((r) => r.code === "rate_limited").length], [5, 7], "twelve together from one connection");
  ok(out.find((r) => r.status === 429).json.retry_after > 0, "it says how long to wait");
  const w2 = await world();
  const same = await all(8, () => w2.visitor().post("/api/contact", message(w2)));
  eq(same.filter((r) => r.status === 201).length, 3, "eight together from one address, on eight connections");
  w2.forward(HOUR + 1);
  eq((await w2.visitor().post("/api/contact", message(w2))).status, 201, "an hour later");
});

test("a flood of messages cannot eat the day's mail", async () => {
  const w = await world();
  for (let i = 0; i < 60; i++) eq((await w.visitor().post("/api/contact", message(w, { email: `p${i}@example.com` }))).status, 201, "message " + i);
  ok(w.mails.length <= 40, `${w.mails.length} mails for 60 messages (the mail service gives 100 a day, and sign-in needs them)`);
  eq(w.db.value("SELECT COUNT(*) FROM messages"), 60, "all are kept");
});

test("a quote request without an account", async () => {
  const w = await world(), v = w.visitor();
  const r = await v.post("/api/contact", { kind: "quote", name: "Ravi", contact: "+91 90000 11111", services: ["reels", "logo", "constructor", "nope"], likes: ["Drift"], budget: "₹2k–5k", timing: "week", message: "", lang: "en", turnstile: w.human() });
  eq([r.status, r.json.ok], [201, true], "taken with a phone number instead of an address");
  const m = w.mails[0];
  ok(/Quote request/.test(m.subject) && /Ravi/.test(m.subject), "subject");
  for (const s of ["Reels / Shorts", "Logo", "Drift", "1 week", "+91 90000 11111"]) ok(m.text.includes(s), "the mail has " + s);
  ok(!m.reply_to, "no Reply-To without an address");
  const code = async (more) => (await w.visitor().post("/api/contact", { kind: "quote", name: "R", contact: "r@example.com", services: ["logo"], turnstile: w.human(), ...more })).code;
  eq([await code({ services: [] }), await code({ contact: "" }), await code({ contact: "call me maybe" }), await code({ name: "" }), await code({ contact: "r@example.com" })], ["bad_pick", "bad_contact", "bad_contact", "bad_name", null], "codes");
  eq(w.mails[1].reply_to, ["r@example.com"], "an address in the contact field is the Reply-To");
});

test("feedback: a rating, words, or both, with or without a name", async () => {
  const w = await world(), send = (more) => w.visitor().post("/api/contact", { kind: "feedback", turnstile: w.human(), lang: "en", ...more });
  eq([(await send({ rating: 5 })).status, (await send({ message: "Lovely fox." })).status, (await send({ liked: ["Design", "Music"], name: "Mo", contact: "mo@example.com" })).status], [201, 201, 201], "taken");
  eq([(await send({})).code, (await send({ rating: 6 })).code, (await send({ rating: "5; DROP" })).code, (await send({ rating: 2.5 })).code], ["feedback_empty", "bad_rating", "bad_rating", "bad_rating"], "refused");
  ok(/★★★★★/.test(w.mails[0].subject), "the stars are in the subject");
  eq(w.db.rows("SELECT rating, kind FROM messages ORDER BY rowid").map((x) => [x.rating, x.kind]), [[5, "feedback"], [null, "feedback"], [null, "feedback"]], "rows");
});

test("the owner's list: done, reopen, spam, delete, CSV", async () => {
  const w = await world(), own = await w.owner();
  await w.visitor().post("/api/contact", message(w, { message: "=cmd|calc please", name: "Zed" }));
  const id = w.db.value("SELECT id FROM messages"), act = async (action) => (await own.post("/api/admin/messages", { id, action }));
  const d = await act("done");
  eq([d.json.message.status, d.json.waiting, d.json.message.done_at > 0], ["done", 0, true], "done");
  eq([(await act("reopen")).json.waiting, (await act("spam")).json.message.status], [1, "spam"], "reopen, spam");
  eq([(await own.get("/api/admin/messages?status=spam")).json.rows.length, (await own.get("/api/admin/messages?status=new")).json.rows.length, (await own.get("/api/admin/messages?q=zed")).json.rows.length], [1, 0, 1], "filters and search");
  ok(!/(^|,)"?=/m.test((await own.get("/api/admin/messages?format=csv")).text), "CSV cells are not formulas");
  eq([(await act("nonsense")).code, (await own.post("/api/admin/messages", { id: "nope", action: "done" })).code], ["bad_request", "not_found"], "odd requests");
  eq([(await act("delete")).json.message, w.db.value("SELECT COUNT(*) FROM messages")], [null, 0], "deleted");
});

test("deleting an account deletes its messages too, before and after the migration", async () => {
  for (const schema of [4, Infinity]) {
    const w = await world({ schema }), own = await w.owner(), v = await w.customer("gone@example.com");
    await v.post("/api/contact", message(w, { email: "Gone@example.com", name: "Vanish" }));
    await v.post("/api/account/deletion", { action: "request" });
    eq((await own.post("/api/admin/deletion", { id: w.db.value("SELECT id FROM deletion_requests") })).status, 200, "deleted");
    if (schema > 4) eq(w.db.value("SELECT COUNT(*) FROM messages"), 0, "messages");
  }
});

/* ================================================================ every answer, every write */
about("requests");

test("no other website can write, on any route", async () => {
  const w = await world(), own = await w.owner();
  const writes = w.routes.flatMap((r) => r.methods.filter((m) => !["GET", "HEAD"].includes(m)).map((m) => [m === "ANY" ? "POST" : m, r.path]));
  ok(writes.length >= 8, "the writing routes are there");
  const bad = [{ Origin: "https://evil.example" }, { Origin: "null" }, { Origin: "https://theaamirsheikh.com.evil.example" }, { Origin: "http://theaamirsheikh.com" }, { Origin: null, "Sec-Fetch-Site": "cross-site" }, { Origin: null, "Sec-Fetch-Site": "same-site" }, { Origin: null, "Sec-Fetch-Site": null }];
  for (const [m, path] of writes) for (const headers of bad) {
    const r = await own.send(m, path, { body: {}, headers });
    eq([r.status, r.code], [403, "bad_origin"], `${m} ${path} with ${JSON.stringify(headers)}`);
  }
});

test("writes are JSON, small, and an object", async () => {
  const w = await world(), v = await w.customer();
  const routes = ["/api/auth/email/start", "/api/auth/email/verify", "/api/orders", "/api/account/order", "/api/account/deletion"];
  if (w.routes.some((r) => r.path === "/api/contact")) routes.push("/api/contact");
  for (const path of routes) {
    eq((await v.send("POST", path, { raw: "a=1", headers: { "Content-Type": "application/x-www-form-urlencoded" } })).status, 415, path + ": a form from an old page");
    eq((await v.send("POST", path, { raw: "{}", headers: { "Content-Type": "text/plain" } })).status, 415, path + ": plain text");
    for (const raw of ["", "{", "[1]", "null", "7"]) eq((await v.send("POST", path, { raw, headers: { "Content-Type": "application/json" } })).status, 400, `${path}: ${raw || "nothing"}`);
    eq((await v.send("POST", path, { raw: JSON.stringify({ a: "x".repeat(200000) }), headers: { "Content-Type": "application/json" } })).status, 413, path + ": 200 KB");
  }
});

test("a huge body is dropped before it is read to the end", async () => {
  const w = await world(), v = w.visitor(); let pulled = 0;
  const raw = new ReadableStream({ pull(c) { pulled++; if (pulled > 2000) c.close(); else c.enqueue(new Uint8Array(65536).fill(32)); } });
  const r = await v.send("POST", "/api/auth/email/start", { raw, headers: { "Content-Type": "application/json" } });
  eq(r.status, 413, "answer");
  ok(pulled < 20, `the server read ${pulled} pieces of 64 KB`);
});

test("every answer is private, uncached and safe to open", async () => {
  const w = await world(), v = w.visitor(), own = await w.owner();
  const answers = [await v.get("/api/auth/me"), await v.get("/api/health"), await v.get("/api/nothing/here"), await v.get("/api/orders"), await v.get("/api/account/orders"), await v.get("/api/auth/google/start"), await v.get("/api/auth/google/callback"),
    await v.post("/api/auth/logout"), await v.post("/api/orders"), await own.get("/api/admin/users"), await own.get("/api/admin/users?format=csv"), await v.send("POST", "/api/orders", { body: {}, headers: { Origin: "https://evil.example" } })];
  for (const [i, r] of answers.entries()) {
    eq([r.headers.get("Cache-Control"), r.headers.get("X-Content-Type-Options"), r.headers.get("X-Robots-Tag")], ["no-store", "nosniff", "noindex"], "answer " + i);
    ok(/default-src 'none'/.test(r.headers.get("Content-Security-Policy") || "") && /frame-ancestors 'none'/.test(r.headers.get("Content-Security-Policy") || ""), `answer ${i} has a policy of its own (_headers does not reach functions)`);
    ok(/max-age=\d{7,}/.test(r.headers.get("Strict-Transport-Security") || ""), `answer ${i} keeps browsers on https`);
  }
  eq([answers[2].status, answers[2].code, answers[3].status, answers[3].code], [404, "not_found", 404, "not_found"], "unknown routes and wrong methods are JSON too");
});

test("every refusal has the same shape", async () => {
  const w = await world(), v = w.visitor();
  for (const r of [await v.get("/api/x"), await v.post("/api/orders"), await v.post("/api/auth/email/start", { email: "x" }), await v.send("POST", "/api/orders", { raw: "x" }), await v.get("/api/admin/users")]) {
    eq([r.json.ok, typeof r.json.error.code, typeof r.json.error.message], [false, "string", "string"], r.text);
  }
});

test("a crash tells the visitor nothing", async () => {
  const w = await world(), v = await w.customer();
  w.db.fail = () => new Error("D1_ERROR: secret detail about table users at /src/db.ts:42");
  for (const r of [await v.get("/api/account/orders"), await v.post("/api/orders", { service: "logo", timing: "month", brief: BRIEF }), await v.get("/api/health")]) {
    ok(r.status >= 500 && r.json && !/secret detail|D1_|\.ts|at /.test(r.text), "it says: " + r.text);
  }
  const g = await v.google();
  eq(g.location, "/account.html?error=server_error", "Google sign-in while the database is down");
  ok(logged.some((l) => /secret detail/.test(l)), "the reason is in the log for the owner");
});

/* ================================================================ mail, clean-up, health */
about("upkeep");

test("nothing gets a line break into a mail header, whoever calls", async () => {
  const w = await world();
  const { sendMailResult } = await import(join(ROOT, "functions/_lib/mail.js"));
  const r = await sendMailResult(w.env, { to: "a@example.com", subject: "Hello\r\nBcc: all@example.com\u2028x" + "y".repeat(900), text: "t", html: "h", replyTo: "b@example.com\r\nX: y" });
  eq(r.ok, true, "it goes out");
  const m = w.mails[0];
  ok(!/[\r\n\u2028]/.test(m.subject) && m.subject.length <= 300, "the subject is one line and not endless");
  ok(!m.reply_to, "a broken Reply-To is left out");
});

test("a fault at the mail service is tried twice, an empty quota once", async () => {
  const w = await world(), { sendMailResult } = await import(join(ROOT, "functions/_lib/mail.js"));
  const tries = async (mode) => { w.mailMode = mode; w.outside.length = 0; await sendMailResult(w.env, { to: "a@example.com", subject: "s", text: "t", html: "h" }); return w.outside.length; };
  eq([await tries({ status: 503 }), await tries({ status: 429, body: { name: "daily_quota_exceeded", message: "quota" } }), await tries({ status: 422 })], [2, 1, 1], "tries");
});

test("old records are cleared once a day, before and after the migration", async () => {
  for (const schema of [4, Infinity]) {
    const w = await world({ schema }), v = await w.customer(), x = w.visitor();
    if (schema > 4) { await x.post("/api/contact", message(w)); await w.visitor().post("/api/contact", message(w, { company: "bot", email: "b@example.com" })); }
    await placeLogo(v);
    await x.get("/api/auth/me");
    const count = (t) => w.db.value("SELECT COUNT(*) FROM " + t);
    const hashes = () => w.db.value("SELECT COUNT(*) FROM audit_log WHERE ip_hash IS NOT NULL");
    ok(count("login_events") > 0 && count("sessions") > 0 && count("login_codes") > 0 && hashes() > 0, "there is something to clear");
    w.forward(3 * DAY); await x.get("/api/auth/me");
    eq(count("login_codes"), 0, "codes after three days");
    if (schema > 4) eq([w.db.value("SELECT COUNT(*) FROM audit_log WHERE entity_type = 'contact'"), count("messages")], [0, 2], "the form's counters are gone, the messages are not");
    w.forward(DAY / 2); w.db.raw.exec(`INSERT INTO login_codes (id, email, code_hash, expires_at) VALUES ('old', 'a@example.com', 'x', 1)`);
    await x.get("/api/auth/me"); eq(count("login_codes"), 1, "not twice in a day");
    w.forward(40 * DAY); await x.get("/api/auth/me");
    if (schema > 4) eq(count("messages"), 1, "spam is gone after a month");
    w.forward(60 * DAY); await x.get("/api/auth/me");
    eq([count("login_events"), count("sessions"), hashes()], [0, 0, 0], "sign-in history, ended sessions and scrambled addresses after 100 days");
    eq([count("orders"), count("users")], [1, 1], "orders and accounts stay");
    if (schema > 4) { w.forward(300 * DAY); await x.get("/api/auth/me"); eq(count("messages"), 0, "messages after a year"); }
  }
});

test("health says what is set up, and is content before the new migration", async () => {
  const get = async (o) => (await (await world(o)).visitor().get("/api/health"));
  const none = await get({ db: false }), empty = await get({ schema: 0 }), old = await get({ schema: 3 }), four = await get({ schema: 4 }), full = await get({});
  eq([none.status, none.json.db, empty.status, empty.json.db, old.status, old.json.db], [503, "missing", 503, "no_schema", 503, "old_schema"], "not ready");
  eq([four.status, four.json.ok, four.json.schema, full.status, full.json.ok], [200, true, 4, 200, true], "ready with 4 and with everything");
  eq([four.json.contact, full.json.contact], [{ open: true, kept: false, mailed: true }, { open: true, kept: true, mailed: true }], "what the contact form can do");
  ok(!/test\.payee|test-site-key|example\.com/.test(full.text), "no settings are shown, only yes and no");
});

test("the migrations can run twice, and the last one only adds", async () => {
  const a = new FakeD1(), b = new FakeD1(), schema = (d) => d.rows("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name");
  const files = migrate(a, ROOT); migrate(b, ROOT, { twice: true });
  eq(schema(a), schema(b), "running every file twice changes nothing");
  eq(a.value("SELECT MAX(version) FROM schema_migrations"), files.length, "each file writes its number down");
  const c = new FakeD1(); migrate(c, ROOT, { upTo: files.length - 1 });
  const had = schema(c), has = JSON.stringify(schema(a));
  ok(had.every((x) => has.includes(JSON.stringify(x))), "everything that was there is still there, unchanged");
  for (const f of files) {
    const sql = readFileSync(join(ROOT, "_db/migrations", f), "utf8");
    ok(!sql.split("\n").some((l) => /^\s*--.*;/.test(l)) && !/\b(BEGIN|COMMIT)\b/.test(sql), f + ": no semicolons in comments, no BEGIN or COMMIT (the D1 tool trips over them)");
  }
});

test("the busy queries use an index", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner();
  const ref = (await placeLogo(v)).json.order.ref; await askFor(v);
  await pay(v, ref, 1); await v.get("/api/account/orders"); await orderOf(v, ref); await v.post("/api/account/order", { ref, action: "cancel" }); await v.post("/api/account/deletion", { action: "request" });
  await admin(own, ref, { action: "reject", payment_id: w.db.value("SELECT id FROM payments") });
  await w.visitor().google();
  await w.visitor().post("/api/contact", message(w));
  const bad = [];
  for (const sql of w.db.seen.keys()) {
    if (/sqlite_master|INSERT INTO app_meta|DELETE FROM \w+ WHERE (created_at|expires_at)|FROM app_meta/.test(sql)) continue;
    let plan; try { plan = w.db.rows("EXPLAIN QUERY PLAN " + sql).map((r) => r.detail); } catch (e) { continue; }
    for (const line of plan) if (/^SCAN (login_events|login_codes|sessions|users|orders|order_parts|payments|audit_log|messages|s|u|o|p|y|pay)\b(?!.*INDEX)/.test(line)) bad.push(line + " ← " + sql.replace(/\s+/g, " ").slice(0, 110));
  }
  eq(bad, [], "queries that read a whole table");
});

/* ================================================================ what the tests above did not cover */
about("more holes");

test("an old copy of the site has no API, only the live address and the branch previews do", async () => {
  const w = await world(), v = await w.customer();
  const at = (host, path, o = {}) => v.send(o.body ? "POST" : "GET", `https://${host}${path}`, { ...o, headers: { Origin: "https://" + host } });
  for (const path of ["/api/auth/me", "/api/account/orders", "/api/auth/google/start"]) eq([(await at("1a2b3c4d.websitetams.pages.dev", path)).status, (await at("1a2b3c4d.websitetams.pages.dev", path)).code], [403, "old_address"], path);
  eq((await at("1a2b3c4d.websitetams.pages.dev", "/api/orders", { body: { service: "logo", timing: "month", brief: BRIEF } })).code, "old_address", "ordering there");
  eq([(await at("1a2b3c4d.websitetams.pages.dev", "/api/health")).status, (await at("v3-preview.websitetams.pages.dev", "/api/auth/me")).status, (await at("websitetams.pages.dev", "/api/auth/me")).status], [200, 200, 200], "health there, and the other addresses");
});

test("three hundred taps in random order never break the books", async () => {
  const w = await world(), a = await w.customer("a@example.com"), b = await w.customer("b@example.com"), own = await w.owner();
  const refs = [];
  for (const v of [a, b]) for (let i = 0; i < 3; i++) refs.push([v, (await (i ? placeLogo(v) : askFor(v))).json.order.ref]);
  let seed = 7, n = 0;
  const pick = (list) => { seed = (seed * 1103515245 + 12345) % 2147483648; return list[Math.floor(seed / 65536) % list.length]; };
  const anyPayment = () => { const l = w.db.rows("SELECT id FROM payments"); return l.length ? pick(l).id : "none"; };
  for (let round = 0; round < 30; round++) await all(10, () => {
    const [v, ref] = pick(refs);
    return pick([() => pay(v, ref, n++), () => pay(v, ref, n++), () => v.post("/api/account/order", { ref, action: "cancel" }), () => admin(own, ref, { action: "price", parts: pick([[500], [300, 400], [0], [100, 200, 300]]) }),
      () => admin(own, ref, { action: "next_part" }), () => admin(own, ref, { action: "mark_paid" }), () => admin(own, ref, { action: "confirm", payment_id: anyPayment() }), () => admin(own, ref, { action: "confirm", payment_id: anyPayment() }),
      () => admin(own, ref, { action: "reject", payment_id: anyPayment() }), () => admin(own, ref, { action: "status", status: pick(["in_progress", "delivered", "cancelled"]) })])();
  });
  const none = (sql, what) => eq(w.db.rows(sql), [], what);
  ok(w.db.value("SELECT COUNT(*) FROM payments WHERE status = 'confirmed'") > 0, "some payments went through");
  none("SELECT y.id FROM payments y WHERE y.status = 'submitted' AND 1 <> (SELECT COUNT(*) FROM order_parts p WHERE p.payment_id = y.id AND p.status = 'due' AND p.order_id = y.order_id)", "waiting payments without their part");
  none("SELECT y.id FROM payments y WHERE y.status = 'confirmed' AND 1 <> (SELECT COUNT(*) FROM order_parts p WHERE p.payment_id = y.id AND p.status = 'paid' AND p.amount_minor = y.amount_minor)", "confirmed payments without their part");
  none("SELECT p.id FROM order_parts p WHERE p.status = 'paid' AND NOT EXISTS (SELECT 1 FROM payments y WHERE y.id = p.payment_id AND y.status = 'confirmed')", "paid parts without a payment");
  none("SELECT order_id FROM order_parts WHERE status = 'due' GROUP BY order_id HAVING COUNT(*) > 1", "orders with two parts due at once");
  none("SELECT o.ref FROM orders o WHERE o.status = 'cancelled' AND EXISTS (SELECT 1 FROM payments y WHERE y.order_id = o.id AND y.status IN ('submitted', 'confirmed'))", "cancelled orders somebody paid for");
  none("SELECT o.ref FROM orders o WHERE o.status = 'paid' AND EXISTS (SELECT 1 FROM order_parts p WHERE p.order_id = o.id AND p.status IN ('due', 'locked'))", "orders called paid with something still to pay");
  eq(w.db.value("SELECT COUNT(*) FROM audit_log WHERE action = 'payment.confirmed'"), w.db.value("SELECT COUNT(*) FROM payments WHERE status = 'confirmed'"), "one history line for each confirmed payment");
});

test("asking for sign-in codes cannot eat the mail that orders and receipts need", async () => {
  const w = await world();
  let sent = 0;
  for (let i = 0; i < 70; i++) if ((await w.visitor().post("/api/auth/email/start", { email: `p${i}@example.com`, turnstile: w.human() })).status === 200) sent++;
  eq(sent, 60, "codes in a day from seventy connections");
  const big = await world({ settings: { MAIL_PER_DAY: "1000" } });
  for (let i = 0; i < 70; i++) eq((await big.visitor().post("/api/auth/email/start", { email: `p${i}@example.com`, turnstile: big.human() })).status, 200, "with a bigger plan, code " + i);
});

test("a failed human check does not put a stranger's address into the database", async () => {
  const w = await world();
  await w.visitor().post("/api/auth/email/start", { email: "stranger@example.com", turnstile: "junk" });
  eq(w.db.rows("SELECT event, email FROM login_events"), [{ event: "failed", email: null }], "what is written down");
});

test("later mails are in the language of the order, and Reply reaches a person", async () => {
  const w = await world(), v = await w.customer(), own = await w.owner();
  const ref = (await askFor(v, { lang: "de" })).json.order.ref;
  await admin(own, ref, { action: "price", parts: [500] });
  const m = w.mailsTo("customer@example.com", new RegExp(ref));
  eq([m.length, m.every((x) => /^(Anfrage|Bestellung) /.test(x.subject)), m.every((x) => !!x.reply_to)], [2, true, true], "request received, and the price");
  eq(w.mailsTo(INBOX, /New request/)[0].reply_to, ["customer@example.com"], "the owner's Reply goes to the customer");
});

/* ================================================================ found by attacking it */
about("attacks");

test("sixty new accounts in a day do not use up the day's mail", async () => {
  const w = await world();
  for (let i = 0; i < 60; i++) await w.visitor().signIn(`p${i}@example.com`);
  ok(w.mails.length <= 90, `sixty sign-ups set off ${w.mails.length} mails (the mail service gives 100 a day)`);
  eq(w.mailsTo(INBOX, /New sign-up/).length, 30, "the owner hears about the first thirty, the rest are in Admin");
});

test("customers who order and cancel all day do not stop sign-in codes and receipts", async () => {
  const w = await world(), own = await w.owner(), many = [];
  for (let i = 0; i < 6; i++) many.push(await w.customer(`c${i}@example.com`));
  w.mails.length = 0;
  const refs = [];
  for (const v of many) for (let i = 0; i < 6; i++) refs.push((await askFor(v)).json.order.ref);
  for (const [i, v] of many.entries()) for (let k = 0; k < 5; k++) await v.post("/api/account/order", { ref: refs[i * 6 + k], action: "cancel" });
  eq(refs.length, 36, "every order is taken");
  ok(w.mails.length <= 40, `their orders set off ${w.mails.length} mails within an hour`);
  const o = (await own.get("/api/admin/order?ref=" + refs[35])).json.order;
  ok(o.history.some((h) => h.action === "order.email" && !h.data.ok && /too many mails/.test(h.data.error)), "the history of an order says that its mail was held back");
  await w.visitor().signIn("new@example.com");
  eq((await admin(own, refs[35], { action: "price", parts: [500] })).json.email.ok, true, "what the owner sends is never held back");
});

test("one customer sets off fifteen mails a day, and everybody else's still go out", async () => {
  const w = await world(), a = await w.customer("a@example.com"), b = await w.customer("b@example.com");
  w.mails.length = 0;
  for (let h = 0; h < 4; h++) {
    for (let i = 0; i < 5; i++) { const r = await askFor(a); if (r.status === 201) await a.post("/api/account/order", { ref: r.json.order.ref, action: "cancel" }); }
    w.forward(HOUR + 1);
  }
  await a.post("/api/account/deletion", { action: "request" });
  eq(w.mails.length, 15, "mails from twenty orders, twenty cancels and a request to be deleted");
  const ref = (await placeLogo(b)).json.order.ref; await pay(b, ref, 1);
  eq(w.mails.length, 18, "the next customer: ready to pay, new order, payment to check");
  w.forward(DAY); w.mails.length = 0; await askFor(a);
  eq(w.mails.length, 2, "the first customer, a day later");
});

test("a mail that failed does not count against the customer", async () => {
  const w = await world(), v = await w.customer();
  w.mailMode = { status: 422 };
  for (let i = 0; i < 6; i++) await askFor(v);
  w.forward(HOUR + 1); await askFor(v); await askFor(v);
  w.mailMode = "ok"; w.mails.length = 0; w.forward(HOUR + 1);
  await placeLogo(v);
  eq(w.mails.length, 2, "once the mail works again");
});

test("one inbox gets eight codes a day, however its address is spelled", async () => {
  const w = await world(), ask = async (email) => (await w.visitor().post("/api/auth/email/start", { email, turnstile: w.human() })).status;
  const spelled = (i) => ["stranger", "s.tranger", "str.anger", "s.t.r.a.n.g.e.r"][i % 4] + (i % 3 ? "+" + i : "") + (i % 5 ? "@gmail.com" : "@googlemail.com");
  eq((await all(8, (i) => ask(spelled(i)))).filter((s) => s === 200).length, 1, "eight spellings at the same instant");
  let sent = 1;
  for (let i = 8; i < 60; i++) { w.forward(400); if (await ask(spelled(i)) === 200) sent++; }
  eq(sent, 8, "codes in six hours for one Gmail inbox");
  eq([await ask("a.b@example.com"), await ask("ab@example.com"), await ask("stranger2@gmail.com")], [200, 200, 200], "outside Gmail a dot makes another person, and other people are not held up");
  eq([await ask("ab+x@example.com"), await ask("ab@example.com")], [429, 429], "a + never does");
  const soon = await w.visitor().post("/api/auth/email/start", { email: "ab+y@example.com", turnstile: w.human() });
  ok(soon.json.retry_after > 0 && soon.json.retry_after <= 60, "and it says how long to wait: " + soon.json.retry_after);
});

test("a code typed for a stranger's address does not put it into the sign-in history", async () => {
  const w = await world(), v = w.visitor(), email = "never.was.here@example.com";
  eq((await v.post("/api/auth/email/verify", { email, code: "123456" })).code, "code_invalid", "the answer");
  eq(w.db.rows("SELECT event, email, reason FROM login_events"), [{ event: "failed", email: null, reason: "no_code" }], "what is written down");
  await v.post("/api/auth/email/start", { email, turnstile: w.human() });
  await v.post("/api/auth/email/verify", { email, code: w.lastCode(email) === "000000" ? "111111" : "000000" });
  eq(w.db.value("SELECT email FROM login_events WHERE reason = 'bad_code'"), email, "with a code on its way, a wrong try belongs to its history");
});

const ticks = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };      // lets another request get a little ahead
test("an account that is being deleted takes nothing new", async () => {
  const w = await world(), own = await w.owner();
  for (let k = 0; k < 14; k++) {
    const email = `gone${k}@example.com`, v = await w.customer(email), x = await w.customer(`left${k}@example.com`);
    for (const c of [v, x]) await c.post("/api/account/deletion", { action: "request" });
    const ids = w.db.rows("SELECT id FROM deletion_requests WHERE status = 'requested'").map((r) => r.id);
    await Promise.all([...ids.map((id) => ticks(k % 7).then(() => own.post("/api/admin/deletion", { id }))), ticks(k >> 1).then(() => placeLogo(v, { brief: "my secret brief", phone: "+91 90000 00000" })), w.visitor().google({ email: `left${k}@example.com`, name: "Real Name" })]);
    w.forward(HOUR);
  }
  eq(w.db.value("SELECT COUNT(*) FROM users WHERE status = 'deleted'"), 28, "deleted accounts");
  eq(w.db.value("SELECT COUNT(*) FROM orders o JOIN users u ON u.id = o.user_id WHERE u.status = 'deleted' AND (o.brief IS NOT NULL OR json_extract(o.form_json, '$.phone') IS NOT NULL)"), 0, "briefs and numbers of an order sent at that moment");
  eq(w.db.value("SELECT COUNT(*) FROM users WHERE status = 'deleted' AND (name IS NOT NULL OR google_sub IS NOT NULL OR lang IS NOT NULL)"), 0, "names and Google ids of a sign-in at that moment");
  eq(w.db.value("SELECT COUNT(*) FROM login_events e JOIN users u ON u.id = e.user_id WHERE u.status = 'deleted'"), 0, "and its line in the sign-in history");
});

test("after deleting, an order keeps only what the privacy page names", async () => {
  const w = await world(), own = await w.owner(), v = await w.customer();
  await v.post("/api/orders", { source: "form", services: ["logo", "reels"], likes: ["Drift"], budget: "₹2k–5k", timing: "week", brief: BRIEF, name: "Asha", contact: "asha@example.com", lang: "de" });
  await v.post("/api/account/deletion", { action: "request" });
  eq((await own.post("/api/admin/deletion", { id: w.db.value("SELECT id FROM deletion_requests") })).status, 200, "deleted");
  eq(Object.keys(JSON.parse(w.db.value("SELECT form_json FROM orders"))).sort(), ["free", "instant", "services", "source", "timing", "v"], "what is left of the form");
});

test("the list of deletion requests counts a delivered order that is not paid up", async () => {
  const w = await world(), own = await w.owner(), v = await w.customer(), ref = (await askFor(v)).json.order.ref;
  await admin(own, ref, { action: "price", parts: [500, 5000] }); await admin(own, ref, { action: "mark_paid" }); await admin(own, ref, { action: "next_part" });
  await admin(own, ref, { action: "status", status: "delivered" }); await v.post("/api/account/deletion", { action: "request" });
  const open = async () => (await own.get("/api/admin/deletions")).json.rows[0].open_orders;
  eq(await open(), 1, "₹5,000 still to pay");
  await admin(own, ref, { action: "mark_paid" });
  eq(await open(), 0, "once it is paid");
});

test("an old copy cannot be reached by writing a dot behind its address", async () => {
  const w = await world(), v = w.visitor();
  eq((await v.get("https://1a2b3c4d.websitetams.pages.dev./api/auth/me")).code, "old_address", "with a dot");
  eq((await v.get("https://v4.websitetams.pages.dev./api/auth/me")).status, 200, "a branch");
});

test("an object where a number belongs is refused, it does not crash", async () => {
  const w = await world(), v = await w.customer();
  for (const units of [{ toString: "x" }, { valueOf: 1 }, [], null, true, "three", -1, 1e308]) {
    const r = await v.post("/api/orders", { service: "youtube", units, timing: "month", brief: BRIEF });
    eq([r.status, r.code], [400, "bad_units"], "units " + JSON.stringify(units));
  }
});

/* ================================================================ films and music in parts */
about("films in parts");
const film = Buffer.from(Array.from({ length: 1300007 }, (_, i) => (i * 31 + (i >> 9)) % 251));       // no two places look alike
async function filmWorld() {
  const w = await world();
  w.env.ASSETS = { async fetch(req) {                                   // Pages: always the whole file, whatever part was asked for
    const path = new URL(req.url).pathname, etag = '"abc"';
    if (/gone/.test(path)) return new Response("no such page", { status: 404, headers: { "Content-Type": "text/html" } });
    if (req.headers.get("If-None-Match") === etag) return new Response(null, { status: 304, headers: { ETag: etag } });
    return new Response(req.method === "HEAD" ? null : film, { headers: { "Content-Type": "video/mp4", "Content-Length": String(film.length), ETag: etag } });
  } };
  const get = async (path, headers = {}, method = "GET") => {
    const r = await (await loadFunctions(ROOT))(new Request("https://theaamirsheikh.com" + path, { method, headers }), w.env);
    return { status: r.status, h: (k) => r.headers.get(k), body: Buffer.from(await r.arrayBuffer()) };
  };
  return get;
}

test("a part of a film is exactly that part, wherever it lies", async () => {
  const get = await filmWorld(), n = film.length;
  for (const [range, a, b] of [["bytes=0-1", 0, 1], ["bytes=0-", 0, n - 1], ["bytes=1-", 1, n - 1], ["bytes=524288-524288", 524288, 524288], ["bytes=524287-1048577", 524287, 1048577], ["bytes=700000-", 700000, n - 1], ["bytes=-5", n - 5, n - 1], [`bytes=${n - 1}-${n + 99}`, n - 1, n - 1], ["bytes=-9999999", 0, n - 1]]) {
    const r = await get("/assets/media/x.mp4", { Range: range });
    eq([r.status, r.h("content-range"), r.h("content-length"), r.h("content-type")], [206, `bytes ${a}-${b}/${n}`, String(b - a + 1), "video/mp4"], range);
    ok(r.body.equals(film.subarray(a, b + 1)), range + ": the bytes are the right ones");
  }
  const m = await get("/assets/audio/x.m4a", { Range: "bytes=10-19" });
  ok(m.status === 206 && m.body.equals(film.subarray(10, 20)), "music as well");
});

test("the list of lengths fits the files, and is enough when Pages doesn't say how long a film is", async () => {
  const { SIZES } = await import(pathToFileURL(join(ROOT, "functions/_lib/sizes.js")).href), here = {};
  for (const d of ["assets/media", "assets/audio"]) for (const f of readdirSync(join(PAGES, d))) if (/\.(mp4|webm|m4a|mp3)$/.test(f)) here[`/${d}/${f}`] = statSync(join(PAGES, d, f)).size;
  eq(SIZES, here, "run python3 _build/build.py after changing a film");
  const w = await world(), path = "/assets/media/create-blue.mp4", bytes = readFileSync(join(PAGES, path.slice(1)));
  w.env.ASSETS = { fetch: async () => new Response(bytes, { headers: { "Content-Type": "video/mp4" } }) };
  const r = await (await loadFunctions(ROOT))(new Request("https://theaamirsheikh.com" + path, { headers: { Range: "bytes=100-199" } }), w.env);
  eq([r.status, r.headers.get("content-range")], [206, `bytes 100-199/${bytes.length}`], "a real film"); ok(Buffer.from(await r.arrayBuffer()).equals(bytes.subarray(100, 200)), "its bytes");
});

test("everything else about films and pictures stays as Pages sends it", async () => {
  const get = await filmWorld(), whole = async (path, headers) => { const r = await get(path, headers); return [r.status, r.body.length]; };
  eq(await whole("/assets/media/x.mp4"), [200, film.length], "no part asked for"); eq((await get("/assets/media/x.mp4")).h("accept-ranges"), "bytes", "parts are offered");
  for (const range of ["bytes=5-2", "bytes=-", "bytes=a-b", "lines=0-1", "bytes=0-1,5-9"]) eq(await whole("/assets/media/x.mp4", { Range: range }), [200, film.length], range);
  eq(await whole("/assets/media/x.mp4", { Range: "bytes=0-1", "If-Range": '"old"' }), [200, film.length], "the file has changed since");
  eq(await whole("/assets/media/x.mp4", { Range: "bytes=0-1", "If-Range": '"abc"' }), [206, 2], "the file is still the same");
  eq(await whole("/assets/media/x.mp4", { "If-None-Match": '"abc"' }), [304, 0], "the browser has it already");
  eq(await whole("/assets/media/x.webp", { Range: "bytes=0-1" }), [200, film.length], "a picture");
  eq((await get("/assets/media/gone.mp4", { Range: "bytes=0-1" })).status, 404, "a film that isn't there");
  const past = await get("/assets/media/x.mp4", { Range: `bytes=${film.length}-` }); eq([past.status, past.h("content-range"), past.body.length], [416, "bytes */" + film.length, 0], "past the end");
  const head = await get("/assets/media/x.mp4", { Range: "bytes=0-1" }, "HEAD"); eq([head.status, head.h("content-length"), head.h("accept-ranges"), head.body.length], [200, String(film.length), "bytes", 0], "only the headers");
});

/* ================================================================ _headers and _redirects */
about("static files");
const text = (name, dir = ROOT) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name), "utf8") : "");
const shown = (path, rules = parseHeaders(text("_headers")).rules) => headersFor(rules, path, { "cache-control": "public, max-age=0, must-revalidate" });
const policy = (path) => Object.fromEntries((shown(path).get("content-security-policy") || "").split(";").map((d) => d.trim().split(/\s+/)).filter((d) => d[0]).map(([k, ...v]) => [k, v]));
const htmlFiles = [...["", "sundown-trail/download/"].flatMap((d) => (existsSync(join(PAGES, d)) ? readdirSync(join(PAGES, d)).filter((f) => f.endsWith(".html")).map((f) => d + f) : []))];
const addressOf = (f) => "/" + f.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
const isNew = existsSync(join(PAGES, "assets/js/boot.js"));      // the pages of version 4: no script inside a page

test("the header file is one Pages reads the way it is meant", () => {
  const { rules, problems } = parseHeaders(text("_headers"));
  eq(problems, [], "problems");
  eq(rules.map((r) => r.path).filter((p, i, l) => l.indexOf(p) !== i), [], "addresses that are there twice");
  const sorted = [...rules].sort((a, b) => (a.path < b.path ? -1 : 1));
  for (const p of ["/", "/account", "/assets/js/main.js", "/assets/js/vendor/x.js", "/assets/media/a/b.m3u8", "/sundown-trail/", "/sundown-trail/download/", "/truthbridge/"]) {
    eq([...shown(p, sorted)].sort(), [...shown(p)].sort(), p + " gets the same headers if Pages sorts the rules by address");
  }
});

test("every page has one strict policy, and the usual protections", () => {
  for (const p of [...htmlFiles.map(addressOf), "/nothing/here"]) {
    const h = shown(p), c = policy(p);
    eq((h.get("content-security-policy").match(/default-src/g) || []).length, 1, p + ": policies");
    ok(!c["script-src"].some((s) => /unsafe|\*|data:|blob:|^https?:$/.test(s)), p + ": script-src " + c["script-src"]);
    eq([c["object-src"], c["base-uri"], c["frame-ancestors"]], [["'none'"], ["'none'"], ["'self'"]], p);
    eq([h.get("x-frame-options"), h.get("x-content-type-options"), h.get("cross-origin-opener-policy")], ["SAMEORIGIN", "nosniff", "same-origin"], p);
    ok(/^max-age=\d{8}$/.test(h.get("strict-transport-security")) && /microphone=\(\)/.test(h.get("permissions-policy")), p + ": https and permissions");
  }
  eq(shown("/sundown-trail/download/").get("content-security-policy"), shown("/").get("content-security-policy"), "the Android page is an ordinary page");
});

test("everything a page asks for is allowed by its own policy", () => {
  const files = [...htmlFiles, "sundown-trail/index.html", "90-day-progress/index.html", "truthbridge/index.html"].filter((f) => existsSync(join(PAGES, f)));
  ok(files.length > 8, "the pages are there");
  for (const f of files) {
    const html = text(f, PAGES), c = policy(addressOf(f)), app = /^(sundown-trail\/index|90-day|truthbridge)/.test(f);
    const may = (kind, url) => { const list = c[kind] || c["default-src"], m = /^(https:\/\/[^/]+)/.exec(url); ok(m ? list.includes(m[1]) : /^data:/.test(url) ? list.includes("data:") : list.includes("'self'"), `${f}: ${kind} does not allow ${url.slice(0, 80)}`); };
    for (const [, u] of html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)) may("script-src", u);
    for (const [, u] of html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)) may("style-src", u);
    for (const [, u] of html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)) may("img-src", u);
    for (const [, u] of html.matchAll(/"(https:\/\/cdn[^"]+)"/g)) may("script-src", u);                    // the game's import map
    const inside = [...html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>/g)].filter((m) => !/ld\+json/.test(m[1])).length + [...html.matchAll(/<[a-z][^>]*\son[a-z]+="/g)].length;
    if (app) ok(c["script-src"].includes("'unsafe-inline'"), f + ": the app has scripts inside its page"); else if (isNew) eq(inside, 0, f + ": scripts inside the page");
  }
  ok(/microphone=\(self\)/.test(shown("/truthbridge/").get("permissions-policy")), "TruthBridge may listen");
});

test("what is kept for a year has a fingerprint in its address, and pages are never kept", () => {
  const cache = (p) => shown(p).get("cache-control");
  for (const p of ["/assets/css/style.css", "/assets/js/main.js", "/assets/js/i18n/de.js", "/assets/fonts/anton.woff2"]) eq(cache(p), "public, max-age=31536000, immutable", p);
  eq([cache("/assets/js/vendor/hls.light.min.js"), cache("/assets/media/money-follows/master.m3u8"), cache("/assets/media/money-follows/v0/seg1.ts")], ["public, max-age=2592000", "public, max-age=3600", "public, max-age=2592000"], "files without one");
  eq([cache("/"), cache("/services"), cache("/account"), cache("/admin"), cache("/sundown-trail/src/main.js")], ["public, max-age=0, must-revalidate", "public, max-age=0, must-revalidate", "no-store", "no-store", "public, max-age=0, must-revalidate"], "pages");
  if (!isNew) return;
  for (const f of [...htmlFiles, "assets/css/style.css"]) for (const [, u] of text(f, PAGES).matchAll(/["(]([^"()\s]*?(?:assets|\.\.)\/(?:js|css|fonts)\/[^"()\s]+\.(?:js|css|woff2)[^"()\s]*)[")]/g)) ok(/\?v=[0-9a-f]{6,}/.test(u), `${f} asks for ${u} without a fingerprint`);
});

test("what the site is built from cannot be read on the site", () => {
  const { rules, problems } = parseRedirects(text("_redirects"));
  eq(problems, [], "problems");
  for (const p of ["/_build/build.py", "/_build/js/main/00-helpers.js", "/_db/README.md", "/_db/migrations/0001_init.sql", "/tests/run.mjs", "/README.md", "/functions/api/orders.js", "/.gitignore"]) {
    const r = redirectFor(rules, p);
    ok(r && r.status === 200 && fileFor(PAGES, r.to).status === 404, p + " can be opened");
  }
});

test("every old address leads to a page in the end, and no page is hidden by a rule", () => {
  const rules = parseRedirects(text("_redirects")).rules;
  const follow = (path) => {
    for (let hops = 0; hops < 6; hops++) {
      const r = redirectFor(rules, path), f = r && r.status !== 200 ? { location: r.to } : fileFor(PAGES, path);
      if (!f.location) return [f.status, path];
      path = f.location;
    }
    return ["goes round in circles", path];
  };
  for (const r of rules) if (r.status !== 200 && !/\.css$/.test(r.to)) eq(follow(r.from.replace("*", "drawing.html"))[0], 200, r.from);
  for (const p of ["/struggles", "/struggles.html", "/skills", "/skills.html", "/skills/drawing", "/skills/drawing.html", "/SKILLS/drawing.html", "/about", "/STRUGGLES.HTML"]) eq(follow(p), [200, "/purpose"], p);
  for (const f of htmlFiles.filter((x) => !/^(404|skills|struggles)\.html$/.test(x) && (isNew || x !== "contact.html"))) eq(follow("/" + f), [200, addressOf(f)], f);
});

/* ================================================================ run them */
const wanted = tests.filter((t) => !ONLY || (t.group + " " + t.name).toLowerCase().includes(ONLY));
let failed = 0, last = "";
const began = performance.now();
for (const t of wanted) {
  if (t.group !== last) { last = t.group; console.log("\n" + last); }
  try { await t.fn(); console.log("  ok    " + t.name); }
  catch (err) { failed++; console.log("  FAIL  " + t.name + "\n          " + String((err && err.message) || err).split("\n")[0].slice(0, 400)); if (process.argv.includes("--stack")) console.log(err && err.stack); }
}
console.log(`\n${wanted.length - failed} of ${wanted.length} passed${failed ? `, ${failed} failed` : ""} (${((performance.now() - began) / 1000).toFixed(1)} s)`);
process.exit(failed ? 1 : 0);

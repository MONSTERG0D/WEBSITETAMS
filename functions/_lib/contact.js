/* The message form: a message, a price request or feedback, from anyone, without an account.

   A message goes two ways: into the database (table messages, the Messages tab of the admin page) and to the owner by email.
   One of the two is enough. So the form keeps working before migration 0005 has run, while the mail service is down, and when the
   database does not answer. Only when both fail is the visitor told so, and what they typed stays on their screen.

   The form is protected by Turnstile, by a hidden field that only bots fill in, and by limits per connection and per address.
   The counters are rows in audit_log (entity_type 'contact') that hold scrambled keys, no address. They are deleted after two days.
   The same counters hold down the mails that customers set off (fromCustomer below). */
import { HttpError } from "./http.js";
import { hmacHex } from "./crypto.js";
import { CATALOG } from "./catalog.js";
import { cleanEmail, cleanLang, config, networkOf, now } from "./auth.js";
import { catalogItem, itemName, timingName } from "./orders.js";
import { mailsPerDay, notifyOwnerResult, FORM_SHARE, OUTSIDE_SHARE } from "./mail.js";
import { cleanLine, cleanList, cleanText, phoneNumber } from "./text.js";

export const MESSAGE_MIN = 8, MESSAGE_MAX = 4000;
const HOUR = 3600, DAY = 86400;
const LIMITS = {
  connection: [[5, HOUR], [20, DAY]],       // messages from one connection
  address: [[3, HOUR], [8, DAY]],           // messages from one email address or phone number
  keptPerDay: 400,                          // messages the database takes in a day, whoever sends them
  withoutDatabase: 20,                      // mails an hour while there is nothing to count in
  mailsPerCustomer: 15,                     // mails about orders that one customer can set off in a day
};

/* ---------------------------------------------------------------- what may be sent */
const bad = (code, message) => new HttpError(400, code, message);

export function readMessage(body) {
  const kind = body.kind === undefined ? "message" : body.kind;
  if (!["message", "quote", "feedback"].includes(kind)) throw bad("bad_kind", "Unknown kind of message.");
  const m = {
    kind, name: cleanLine(body.name, 80), email: null, contact: null,
    topic: kind === "message" ? cleanLine(body.topic, 80) : "", budget: kind === "feedback" ? "" : cleanLine(body.budget, 40),
    body: cleanText(body.message, MESSAGE_MAX + 1), rating: null, services: [], likes: [], timing: null, liked: [],
    lang: cleanLang(body.lang), spam: cleanLine(body.company, 100) !== "",
  };
  if (kind !== "feedback" && !m.name) throw bad("bad_name", "A name is needed.");

  if (kind === "message") {
    m.email = cleanEmail(body.email);
    if (!m.email) throw bad("bad_email", "That email address does not look right.");
    if (m.body.length < MESSAGE_MIN) throw bad("message_short", "Write a little more.");
  } else {
    m.email = cleanEmail(body.contact);
    if (!m.email) m.contact = (kind === "quote" ? phoneNumber(body.contact) : cleanLine(body.contact, 120)) || null;
  }
  if (kind === "quote") {
    if (!m.email && !m.contact) throw bad("bad_contact", "An email address or a phone number is needed.");
    m.services = [...new Set((Array.isArray(body.services) ? body.services : []).filter(catalogItem))].slice(0, 30);
    m.likes = cleanList(body.likes, 12, 80);
    m.timing = CATALOG.timing.some((t) => t.id === body.timing) ? body.timing : null;
    if (!m.services.length && !m.likes.length) throw bad("bad_pick", "Pick at least one thing.");
  }
  if (kind === "feedback") {
    const r = typeof body.rating === "string" && /^[1-5]$/.test(body.rating) ? Number(body.rating) : body.rating;
    if (r !== undefined && r !== null && !(Number.isInteger(r) && r >= 1 && r <= 5)) throw bad("bad_rating", "A rating is 1 to 5.");
    m.rating = r || null;
    m.liked = cleanList(body.liked, 12, 40);
    if (!m.rating && !m.body && !m.liked.length) throw bad("feedback_empty", "A rating or a few words are needed.");
  }
  if (m.body.length > MESSAGE_MAX) throw bad("message_long", "That message is too long.");
  return m;
}

/* ---------------------------------------------------------------- is there somewhere to put it? */
/* Has migration 0005 run? A yes is remembered, so it costs one question per server copy. */
const ready = new WeakSet();
export async function messagesReady(env) {
  if (!env.DB) return false;
  if (ready.has(env.DB)) return true;
  try {
    if (!(await env.DB.prepare("SELECT 1 AS yes FROM sqlite_master WHERE type = 'table' AND name = 'messages'").first("yes"))) return false;
    ready.add(env.DB);
    return true;
  } catch (err) {
    console.error("could not look for the messages table", err && err.message);
    return false;
  }
}

/* What the form can do right now: { open, kept, mailed }. It needs the human check and at least one of the two ways. */
export async function formState(env) {
  const c = config(env), kept = await messagesReady(env);
  return { open: c.turnstile && (c.mail || kept), kept, mailed: c.mail };
}

/* ---------------------------------------------------------------- limits */
const COUNT = "(SELECT COUNT(*) FROM audit_log WHERE entity_type = 'contact' AND entity_id = ? AND created_at > ?)";

/* Writes one counter row for each key, all or none, while every limit still allows it at that very moment. Answers the ids of the rows, or null. */
async function countIf(env, keys, t) {
  const rules = [], args = [];
  for (const [key, limits] of keys) for (const [max, seconds] of limits) { rules.push(`${COUNT} < ?`); args.push(key, t - seconds, max); }
  const rows = keys.map(() => "SELECT ? AS k").join(" UNION ALL ");
  const out = await env.DB.prepare(
    `INSERT INTO audit_log (actor_type, action, entity_type, entity_id, created_at) SELECT 'system', 'contact.count', 'contact', k, ? FROM (${rows}) WHERE ${rules.join(" AND ")} RETURNING id`
  ).bind(t, ...keys.map(([key]) => key), ...args).all();
  return out.results.length ? out.results.map((r) => r.id) : null;
}

const forget = async (env, ids) => { if (ids.length) await env.DB.prepare(`DELETE FROM audit_log WHERE id IN (${ids.map(() => "?").join(", ")})`).bind(...ids).run(); };

/* How long until the next message fits: when the oldest one that still counts falls out of its window. */
async function waitFor(env, keys, t) {
  const asks = keys.flatMap(([key, limits]) => limits.map(([max, seconds]) => env.DB.prepare(
    "SELECT created_at + ? - ? AS wait FROM audit_log WHERE entity_type = 'contact' AND entity_id = ? AND created_at > ? ORDER BY created_at DESC LIMIT 1 OFFSET ?"
  ).bind(seconds, t, key, t - seconds, max - 1)));
  return Math.max(1, ...(await env.DB.batch(asks)).map((r) => (r.results[0] ? r.results[0].wait : 0)));
}

/* Counts this message, or turns it away. Answers a function that takes the count back (for a message that went nowhere).
   While the database can't count, every server copy lets a few an hour through by itself. */
let loose = { since: 0, n: 0 };
export async function admit(env, request, m) {
  const t = now(), secret = env.SESSION_SECRET || env.TURNSTILE_SECRET_KEY;
  const scramble = async (kind, v) => kind + ":" + (await hmacHex(secret, "contact:" + v)).slice(0, 32);
  const ip = request.headers.get("CF-Connecting-IP"), who = m.email || (m.contact || "").replace(/\D/g, "");
  const keys = [];
  if (ip) keys.push([await scramble("net", networkOf(ip)), LIMITS.connection]);
  if (who) keys.push([await scramble("who", who), LIMITS.address]);
  try {
    if (!env.DB) throw new Error("no database");
    const ids = keys.length ? await countIf(env, keys, t) : [];
    if (ids) return () => forget(env, ids).catch((err) => console.error("could not take a count back", err && err.message));
  } catch (err) {
    console.error("the message form could not count", err && err.message);
    if (t < loose.since || t - loose.since >= HOUR) loose = { since: t, n: 0 };
    if (++loose.n > LIMITS.withoutDatabase) throw new HttpError(429, "rate_limited", "Too many messages.", { retry_after: loose.since + HOUR - t });
    return () => { loose.n--; };
  }
  throw new HttpError(429, "rate_limited", "Too many messages.", { retry_after: await waitFor(env, keys, t) });
}

/* ---------------------------------------------------------------- keeping it */
/* Answers the new row's id, or null when it could not be kept. */
export async function keep(env, m, country) {
  if (!(await messagesReady(env))) return null;
  const id = crypto.randomUUID(), t = now(), picks = {};
  for (const k of ["services", "likes", "timing", "liked"]) if (m[k] && m[k].length) picks[k] = m[k];
  try {
    const row = await env.DB.prepare(
      `INSERT INTO messages (id, kind, status, name, email, contact, topic, budget, body, rating, data_json, lang, country, created_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM messages WHERE created_at > ?) < ? RETURNING id`
    ).bind(id, m.kind, m.spam ? "spam" : "new", m.name || null, m.email, m.contact, m.topic || null, m.budget || null, m.body || null, m.rating,
      Object.keys(picks).length ? JSON.stringify(picks) : null, m.lang, country, t, t - DAY, LIMITS.keptPerDay).first();
    return row ? row.id : null;
  } catch (err) {
    console.error("a message could not be kept", err && err.message);
    return null;
  }
}

/* A message as the admin page gets it. Only named fields, so nothing unexpected from the stored JSON reaches the page. */
export function showMessage(r) {
  let d = {};
  try { d = JSON.parse(r.data_json || "{}") || {}; } catch (e) {}
  return {
    id: r.id, kind: r.kind, status: r.status, name: r.name, email: r.email, contact: r.contact, topic: r.topic, budget: r.budget, body: r.body, rating: r.rating,
    services: d.services || [], likes: d.likes || [], timing: d.timing || null, liked: d.liked || [],
    lang: r.lang, country: r.country, mailed: r.mailed, created_at: r.created_at, done_at: r.done_at,
  };
}

/* ---------------------------------------------------------------- the mail to the owner */
const LANGUAGE = { en: "English", de: "German", fr: "French", ja: "Japanese", es: "Spanish", ru: "Russian", ar: "Arabic", zh: "Chinese", ko: "Korean" };
const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(n);

function ownerMail(m, country) {
  const wants = m.services.map((id) => itemName(id)).join(", "), who = m.name || m.email || m.contact || "someone";
  const subject = m.kind === "quote" ? `Quote request from ${who}: ${wants || "like " + m.likes.slice(0, 2).join(", ")}`
    : m.kind === "feedback" ? `Feedback${m.rating ? " " + stars(m.rating) : ""} from ${who}`
    : `Message from ${who}${m.topic ? ": " + m.topic : ""}`;
  const facts = [
    ["Name", m.name], ["Email", m.email], [m.kind === "quote" ? "Phone" : "Contact", m.contact], ["Rating", m.rating ? `${stars(m.rating)} (${m.rating} of 5)` : ""],
    ["Services", wants], ["Likes", m.likes.join(", ")], ["Liked", m.liked.join(", ")], ["When", m.timing ? timingName(m.timing) : ""],
    ["Topic", m.topic], ["Budget", m.budget], ["Language", LANGUAGE[m.lang]], ["Country", country],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  const lead = { message: "Someone wrote to you on the site.", quote: "Someone asked for a price on the site.", feedback: "Someone left feedback on the site." }[m.kind];
  return {
    subject: (m.spam ? "[Spam?] " : "") + subject,
    lines: [lead, "", ...facts, ...(m.body ? ["", "They wrote:", { typed: m.body }] : []), "", m.email ? "Press Reply to answer them." : "They left no email address, so Reply does not reach them."],
  };
}

/* Mails a message to the owner. When the day's share is used up, messages are only kept. */
export async function mailOwner(env, m, { country, origin }) {
  if (!config(env).mail) return false;
  const { subject, lines } = ownerMail(m, country);
  return (await fromAnyone(env, () => notifyOwnerResult(env, subject, lines, origin + "/admin.html?tab=messages", { replyTo: m.email }))).ok;
}

/* ---------------------------------------------------------------- the day's mail
   Sends a mail that somebody outside set off, if their share of the day still has room for it (mail.js says why there are shares).
   Answers { ok, status, error } like the mail helpers. A mail that failed is not counted. */
async function withinShare(env, own, send) {
  let ids = [];
  try {
    if (env.DB) ids = await countIf(env, [own, ["outside", [[mailsPerDay(env, OUTSIDE_SHARE), DAY]]]], now());
  } catch (err) { ids = []; }               // no counting without a database: admit() has already held the number down
  if (!ids) return { ok: false, status: 0, error: "not sent: too many mails today" };
  const r = await send();
  if (!r.ok) await forget(env, ids).catch(() => {});
  return r;
}

/* Needs no account: a message, a new sign-up. */
export const fromAnyone = (env, send) => withinShare(env, ["mail", [[mailsPerDay(env, FORM_SHARE), DAY]]], send);

/* Set off by a customer: a new order, a cancel, a UPI reference, a request to be deleted. All of it is in the admin page as well. */
export const fromCustomer = (env, userId, send) => withinShare(env, ["customer:" + userId, [[LIMITS.mailsPerCustomer, DAY]]], send);

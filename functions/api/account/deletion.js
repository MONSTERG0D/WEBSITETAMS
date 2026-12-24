/* Asking for your data to be deleted (step 6). Signed-in only.
   GET  /api/account/deletion                       { request: { created_at } | null }
   POST /api/account/deletion  { action: "request" } ask the owner to delete my data (emails the owner)
   POST /api/account/deletion  { action: "cancel" }  changed my mind: keep my account
   The owner deletes from the admin page (the privacy page promises within 30 days). */
import { HttpError, json, readJson } from "../../_lib/http.js";
import { requireUser, requestMeta, now } from "../../_lib/auth.js";
import { siteOrigin } from "../../_lib/orders.js";
import { notifyOwnerResult } from "../../_lib/mail.js";
import { fromCustomer } from "../../_lib/contact.js";

const ASKS_PER_DAY = 3;      // asking, taking it back and asking again: each time the owner gets a mail

const AUDIT = "INSERT INTO audit_log (actor_type, actor_user_id, action, entity_type, entity_id, ip_hash, created_at) SELECT 'user', ?, ?, 'user', ?, ?, ? WHERE";
const OPEN = "EXISTS (SELECT 1 FROM deletion_requests WHERE user_id = ? AND status = 'requested')";
const TODAY = "(SELECT COUNT(*) FROM audit_log WHERE actor_user_id = ? AND action = 'account.deletion_requested' AND created_at > ?)";

const openRequest = (env, userId) =>
  env.DB.prepare("SELECT id, created_at FROM deletion_requests WHERE user_id = ? AND status = 'requested'").bind(userId).first();

export async function onRequestGet({ request, env }) {
  const session = await requireUser(request, env);
  const r = await openRequest(env, session.user.id);
  return json({ ok: true, request: r ? { created_at: r.created_at } : null });
}

export async function onRequestPost({ request, env, waitUntil }) {
  const session = await requireUser(request, env);
  const body = await readJson(request);
  const user = session.user, t = now(), meta = await requestMeta(request, env);

  if (body.action === "request") {
    const id = crypto.randomUUID();
    const [made] = await env.DB.batch([
      env.DB.prepare(`INSERT INTO deletion_requests (id, user_id, status, created_at) SELECT ?, ?, 'requested', ? WHERE NOT ${OPEN} AND ${TODAY} < ? RETURNING id`)
        .bind(id, user.id, t, user.id, user.id, t - 86400, ASKS_PER_DAY),
      env.DB.prepare(`${AUDIT} EXISTS (SELECT 1 FROM deletion_requests WHERE id = ?)`).bind(user.id, "account.deletion_requested", user.id, meta.ipHash, t, id),
    ]);
    if (!made.results.length) {
      if (await openRequest(env, user.id)) throw new HttpError(409, "already_requested", "You already asked.");
      throw new HttpError(429, "rate_limited", "Too many requests today.", { retry_after: 86400 });
    }
    const notice = fromCustomer(env, user.id, () => notifyOwnerResult(env, `Deletion request: ${user.email}`, [
      `${user.name || user.email} asked you to delete their data.`, "",
      "Email: " + user.email,
      "The privacy page promises it within 30 days. Open the Deletions tab in the admin page and press Delete data.",
    ], `${siteOrigin(request)}/admin.html?tab=deletions`, { replyTo: user.email })).catch(() => {});
    if (waitUntil) waitUntil(notice); else await notice;
    return json({ ok: true, request: { created_at: t } });
  }

  if (body.action === "cancel") {
    const [done] = await env.DB.batch([
      env.DB.prepare(`${AUDIT} ${OPEN} RETURNING id`).bind(user.id, "account.deletion_cancelled", user.id, meta.ipHash, t, user.id),
      env.DB.prepare("UPDATE deletion_requests SET status = 'cancelled', closed_at = ? WHERE user_id = ? AND status = 'requested'").bind(t, user.id),
    ]);
    if (!done.results.length) throw new HttpError(409, "no_request", "There is no request to cancel.");
    return json({ ok: true, request: null });
  }

  throw new HttpError(400, "bad_request", "Unknown action.");
}

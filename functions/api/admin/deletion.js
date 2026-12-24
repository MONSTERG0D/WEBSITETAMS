/* POST /api/admin/deletion  { id } — delete a person's data, as they asked. Owner only.

   What goes: name, email (replaced by a meaningless placeholder), Google account id, language, every
   session, the sign-in history, email codes, and from their orders the brief, WhatsApp number, what they
   filled in on the order form, and the owner's private note. Unpaid orders are cancelled.
   What stays, for the owner's accounts: the users row (status 'deleted'), order numbers, services,
   amounts, dates and UPI references, so past payments still add up.

   It waits while a payment from this person is being checked, or while one of their orders is paid or
   being made: those need finishing first. The person gets a confirmation email right after the wipe. */
import { HttpError, json, readJson } from "../../_lib/http.js";
import { requireAdmin, requestMeta, now, isAdmin } from "../../_lib/auth.js";
import { siteOrigin } from "../../_lib/orders.js";
import { deletedMail, mailCustomer, safeMail } from "../../_lib/ordermail.js";
import { messagesReady } from "../../_lib/contact.js";

/* The condition for the whole wipe: the request is still open and nothing is in the way. The last statement ends it, so
   when the button is pressed three times at once, two of them change nothing. */
const READY = `EXISTS (SELECT 1 FROM deletion_requests d WHERE d.id = ? AND d.status = 'requested'
   AND NOT EXISTS (SELECT 1 FROM payments y WHERE y.user_id = d.user_id AND y.status = 'submitted')
   AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = d.user_id AND o.status IN ('paid', 'in_progress')))`;

export async function onRequestPost({ request, env }) {
  const session = await requireAdmin(request, env);
  const body = await readJson(request);
  const id = String(body.id || "");
  const req = await env.DB.prepare("SELECT * FROM deletion_requests WHERE id = ?").bind(id).first();
  if (!req) throw new HttpError(404, "not_found", "No such request.");
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(req.user_id).first();
  if (!user) throw new HttpError(404, "not_found", "No such account.");
  if (isAdmin(user, env)) throw new HttpError(409, "owner_account", "The owner's own account cannot be deleted here.");

  const t = now(), meta = await requestMeta(request, env), gone = `deleted-${user.id}@deleted.invalid`;
  const step = (sql, ...args) => env.DB.prepare(`${sql} AND ${READY}`).bind(...args, id);
  const done = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO audit_log (actor_type, actor_user_id, action, entity_type, entity_id, data_json, ip_hash, created_at)
       SELECT 'admin', ?, 'account.deleted', 'user', ?, json_object('orders_kept', (SELECT COUNT(*) FROM orders WHERE user_id = ?)), ?, ? WHERE ${READY} RETURNING data_json`
    ).bind(session.user.id, user.id, user.id, meta.ipHash, t, id),
    step("UPDATE order_parts SET status = 'void', updated_at = ? WHERE status IN ('locked', 'due') AND order_id IN (SELECT id FROM orders WHERE user_id = ?)", t, user.id),
    step("UPDATE orders SET status = 'cancelled', closed_at = ?, updated_at = ? WHERE user_id = ? AND status IN ('requested', 'pending')", t, t, user.id),
    step("UPDATE orders SET brief = NULL, admin_note = NULL, form_json = json_remove(COALESCE(form_json, '{}'), '$.phone', '$.name', '$.contact', '$.likes', '$.budget', '$.lang'), updated_at = ? WHERE user_id = ?", t, user.id),
    step("UPDATE payments SET note = NULL, updated_at = ? WHERE user_id = ?", t, user.id),
    step("DELETE FROM sessions WHERE user_id = ?", user.id),
    step("DELETE FROM login_events WHERE (user_id = ? OR email = ?)", user.id, user.email),
    step("DELETE FROM login_codes WHERE email = ?", user.email),
    step("UPDATE audit_log SET ip_hash = NULL WHERE actor_user_id = ?", user.id),
    ...(await messagesReady(env) ? [step("DELETE FROM messages WHERE email = ?", user.email)] : []),
    step("UPDATE users SET email = ?, email_verified = 0, name = NULL, google_sub = NULL, lang = NULL, status = 'deleted', deleted_at = ?, updated_at = ? WHERE id = ?", gone, t, t, user.id),
    env.DB.prepare(`UPDATE deletion_requests SET status = 'done', closed_at = ?, closed_by = ? WHERE id = ? AND ${READY}`).bind(t, session.user.id, id, id),
  ]);
  const won = done[0].results[0];
  if (!won) throw await whyNot(env, id, user.id);

  // the address is only in this request's memory now: one last email to it, in the person's language
  const hadOrders = JSON.parse(won.data_json).orders_kept > 0;
  const email = await mailCustomer(env, user.email, safeMail(() => deletedMail(user.lang || "en", { origin: siteOrigin(request), hadOrders })));
  return json({ ok: true, email: { ok: !!email.ok, error: email.ok ? null : email.error || null } });
}

async function whyNot(env, id, userId) {
  const count = (sql) => env.DB.prepare(sql).bind(userId).first("n");
  const open = await env.DB.prepare("SELECT status FROM deletion_requests WHERE id = ?").bind(id).first("status");
  if (open !== "requested") return new HttpError(409, "not_open", "This request is already closed.");
  if (await count("SELECT COUNT(*) AS n FROM payments WHERE user_id = ? AND status = 'submitted'")) return new HttpError(409, "payment_waiting", "A payment from this person is waiting for a check.");
  return new HttpError(409, "orders_open", "This person has orders that are paid or being made.");
}

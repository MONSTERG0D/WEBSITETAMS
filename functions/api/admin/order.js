/* One order, for the owner. Owner only: the server checks ADMIN_EMAIL on every call.
   GET  /api/admin/order?ref=TAS-XXXXXX   everything about it: customer, choices, brief, parts, payments, history
   POST /api/admin/order  { ref, action, ... }
     price      { parts: [rupees, ...] }  set the price, as one part or several (advance, milestones, final).
                One part of 0 accepts the order for free. Emails the customer the pay link.
     next_part  {}                        ask for the next part of a split price. Emails the pay link.
     status     { status }                "in_progress", "delivered" or "cancelled"
     note       { note }                  the owner's private note (the customer never sees it)
     resend     {}                        email the pay link for the part that is due, again
     confirm    { payment_id }            "Mark paid": the money for a submitted UPI reference arrived. Emails a receipt.
     reject     { payment_id }            the reference does not match a payment. Emails the customer to check it.
     mark_paid  { reference }             the part that is due was paid some other way (reference optional).
   Every change is written to audit_log, and so is every email (sent or not, with the reason).
   Emails here are sent before answering, so the admin page can say at once whether one failed.
   Two taps, or a tap and a customer who pays at that moment, can't both get through: every change is one batch with its
   condition inside ("changes that happen once" in _lib/orders.js). */
import { HttpError, json, readJson } from "../../_lib/http.js";
import { requireAdmin, requestMeta, now, cleanLang } from "../../_lib/auth.js";
import {
  cleanRef, readInfo, pageInfo, liveParts, orderIs, partStatements, voidParts, auditStatement, changed, siteOrigin, logEmail, MAX_PARTS, MAX_PRICE, UPI_DAY_LIMIT,
} from "../../_lib/orders.js";
import { payMail, acceptedMail, paidMail, rejectedMail, mailCustomer, safeMail } from "../../_lib/ordermail.js";
import { confirmStatements, rejectStatements, paidByHandStatements, cleanUtr } from "../../_lib/payments.js";
import { cleanText } from "../../_lib/text.js";

/* Which status the owner can move an order to, from where. "paid" comes from confirming payments, never by hand. */
const MOVES = {
  in_progress: ["pending", "paid"],
  delivered: ["pending", "paid", "in_progress"],
  cancelled: ["requested", "pending", "in_progress"],
};

async function load(env, ref) {
  const r = cleanRef(ref);
  const order = r ? await env.DB.prepare("SELECT * FROM orders WHERE ref = ?").bind(r).first() : null;
  if (!order) throw new HttpError(404, "not_found", "No such order.");
  return order;
}

async function view(env, order) {
  const user = await env.DB.prepare("SELECT name, email, status, lang, created_at FROM users WHERE id = ?").bind(order.user_id).first();
  const parts = await liveParts(env, order.id);
  const payments = (await env.DB.prepare(
    "SELECT id, provider, amount_minor, currency, status, reference, provider_json, created_at, confirmed_at FROM payments WHERE order_id = ? ORDER BY created_at DESC"
  ).bind(order.id).all()).results.map((p) => { let j = null; try { j = p.provider_json ? JSON.parse(p.provider_json) : null; } catch (e) {} delete p.provider_json; return { ...p, part: j && j.part ? j.part : null }; });
  const history = (await env.DB.prepare(
    "SELECT actor_type, action, data_json, created_at FROM audit_log WHERE entity_type = 'order' AND entity_id = ? ORDER BY created_at DESC, id DESC LIMIT 30"
  ).bind(order.id).all()).results.map((h) => { let d = null; try { d = h.data_json ? JSON.parse(h.data_json) : null; } catch (e) {} return { by: h.actor_type, action: h.action, data: d, at: h.created_at }; });
  const live = payments.filter((p) => p.status === "submitted" || p.status === "confirmed").length;
  const paidPart = parts.some((p) => p.status === "paid");
  return {
    ref: order.ref, kind: order.kind, title: order.title, status: order.status, brief: order.brief || "", note: order.admin_note || "",
    amount_minor: order.amount_minor, currency: order.currency, service_id: order.service_id,
    created_at: order.created_at, priced_at: order.priced_at, paid_at: order.paid_at, closed_at: order.closed_at,
    info: pageInfo(order),
    customer: user ? { name: user.name, email: user.email, status: user.status, lang: user.lang, since: user.created_at } : null,
    parts: parts.map((p) => ({ seq: p.seq, amount_minor: p.amount_minor, status: p.status, due_at: p.due_at, paid_at: p.paid_at, checking: p.status === "due" && p.pay_status === "submitted" })),
    payments, history,
    can: {
      price: ["requested", "pending"].includes(order.status) && !live && !paidPart,
      next_part: !["cancelled", "refunded", "delivered"].includes(order.status) && !parts.some((p) => p.status === "due") && parts.some((p) => p.status === "locked"),
      resend: !["cancelled", "refunded"].includes(order.status) && parts.some((p) => p.status === "due" && p.pay_status !== "submitted"),
      mark_paid: !["cancelled", "refunded"].includes(order.status) && parts.some((p) => p.status === "due" && p.pay_status !== "submitted"),
      status: Object.keys(MOVES).filter((s) => MOVES[s].includes(order.status) && !(s === "cancelled" && (live || paidPart))),
    },
    upi_day_limit: UPI_DAY_LIMIT,
  };
}

export async function onRequestGet({ request, env }) {
  await requireAdmin(request, env);
  const order = await load(env, new URL(request.url).searchParams.get("ref"));
  return json({ ok: true, order: await view(env, order) });
}

/* Whole rupees, as numbers. Number("") and Number(null) are 0, and a 0 here accepts an order for free, so nothing is converted. */
function readParts(v) {
  const parts = Array.isArray(v) ? v : [], free = parts.length === 1 && parts[0] === 0;
  const good = parts.length && parts.length <= MAX_PARTS && (free || parts.every((r) => Number.isInteger(r) && r >= 1 && r <= MAX_PRICE));
  if (!good) throw new HttpError(400, "bad_parts", "Each part must be a whole number of rupees.");
  if (parts.reduce((a, b) => a + b, 0) > MAX_PRICE) throw new HttpError(400, "bad_parts", "That price is too high.");
  return parts;
}

const refuse = (code, message) => { throw new HttpError(409, code, message); };

/* What email goes out after a change. It is written afterwards, from the order as it is then. */
const askForPayment = (amountMinor, n, total) => ({ kind: "pay", write: (lang, m) => payMail(lang, { ...m, amountMinor, n, total }) });
const aboutPayment = (kind, id, write) => ({ kind, write: (lang, m, order) => {
  const p = order.payments.find((x) => x.id === id);
  return write(lang, { ...m, utr: p.reference, amountMinor: p.amount_minor, currency: p.currency, allPaid: order.parts.every((x) => x.status === "paid") });
} });

/* The actions. Each one changes the order, or throws, and answers the email to send (null: none). */
const ACTIONS = {
  async price({ env, order, body, t, audit }) {
    const parts = readParts(body.parts), total = parts.reduce((a, b) => a + b, 0), free = total === 0, open = orderIs(["requested", "pending"], true);
    const won = await changed(env, [
      audit("order.priced", { total, parts: parts.length, was: order.amount_minor === null ? null : order.amount_minor / 100 }, open, order.id),
      ...partStatements(env, order, free ? [] : parts, t, open, order.id),
      env.DB.prepare(`UPDATE orders SET amount_minor = ?, status = ?, priced_at = ?, updated_at = ? WHERE id = ? AND ${open}`)
        .bind(total * 100, free ? "in_progress" : "pending", t, t, order.id, order.id),
    ]);
    if (!won) refuse("cannot_price", "This order cannot be priced now.");
    return free ? { kind: "accepted", write: acceptedMail } : askForPayment(parts[0] * 100, 1, parts.length);
  },

  async next_part({ env, order, t, audit }) {
    const seen = await view(env, order), next = seen.can.next_part && seen.parts.find((p) => p.status === "locked");
    if (!next) refuse("no_next_part", "There is no part to ask for.");
    const ready = `${orderIs(["requested", "pending", "paid", "in_progress"])}
      AND EXISTS (SELECT 1 FROM order_parts q WHERE q.order_id = ? AND q.seq = ? AND q.status = 'locked') AND NOT EXISTS (SELECT 1 FROM order_parts q WHERE q.order_id = ? AND q.status = 'due')`;
    const args = [order.id, order.id, next.seq, order.id];
    const won = await changed(env, [
      audit("order.part_opened", { seq: next.seq, amount: next.amount_minor / 100 }, ready, ...args),
      env.DB.prepare(`UPDATE orders SET updated_at = ? WHERE id = ? AND ${ready}`).bind(t, order.id, ...args),
      env.DB.prepare(`UPDATE order_parts SET status = 'due', due_at = ?, updated_at = ? WHERE order_id = ? AND seq = ? AND status = 'locked' AND ${ready}`).bind(t, t, order.id, next.seq, ...args),
    ]);
    if (!won) refuse("no_next_part", "There is no part to ask for.");
    return askForPayment(next.amount_minor, next.seq, seen.parts.length);
  },

  async resend({ env, order }) {
    const seen = await view(env, order), due = seen.can.resend && seen.parts.find((p) => p.status === "due");
    if (!due) refuse("no_due_part", "Nothing is due on this order.");
    return askForPayment(due.amount_minor, due.seq, seen.parts.length);
  },

  async confirm({ env, order, body, who, t }) {
    const paymentId = String(body.payment_id || "");
    if (!(await changed(env, confirmStatements(env, { paymentId, orderId: order.id, ...who, t })))) refuse("payment_not_waiting", "That payment is not waiting for a check.");
    return aboutPayment("paid", paymentId, paidMail);
  },

  async reject({ env, order, body, who, t }) {
    const paymentId = String(body.payment_id || "");
    if (!(await changed(env, rejectStatements(env, { paymentId, orderId: order.id, ...who, t })))) refuse("payment_not_waiting", "That payment is not waiting for a check.");
    return aboutPayment("rejected", paymentId, rejectedMail);
  },

  async mark_paid({ env, order, body, who, t }) {
    const typed = typeof body.reference === "string" ? body.reference.trim() : "", reference = typed ? cleanUtr(typed) : null, id = crypto.randomUUID();
    if (typed && !reference) throw new HttpError(400, "bad_reference", "A UPI reference is 12 digits.");
    let won = false;
    try { won = await changed(env, paidByHandStatements(env, { id, orderId: order.id, reference, ...who, t })); } catch (err) {
      if (!/UNIQUE/i.test(String(err && err.message))) throw err;
      refuse("reference_used", "That UPI reference was already used.");
    }
    if (!won) refuse("no_due_part", "Nothing is due on this order.");
    return aboutPayment("paid", id, paidMail);
  },

  async status({ env, order, body, t, audit }) {
    const to = String(body.status);
    if (!Object.hasOwn(MOVES, to)) refuse("bad_move", "That status change is not possible now.");
    const ready = orderIs(MOVES[to], to === "cancelled");      // an order somebody has paid for cannot be cancelled
    const won = await changed(env, [
      audit("order.status", { from: order.status, to }, ready, order.id),
      ...(to === "cancelled" ? [voidParts(env, order.id, t, ready, order.id)] : []),
      env.DB.prepare(`UPDATE orders SET status = ?, updated_at = ?, closed_at = ? WHERE id = ? AND ${ready}`).bind(to, t, to === "in_progress" ? null : t, order.id, order.id),
    ]);
    if (!won) refuse("bad_move", "That status change is not possible now.");
    return null;
  },

  async note({ env, order, body, t, audit }) {
    const note = cleanText(body.note, 2000);
    await env.DB.batch([
      audit("order.note", { length: note.length }),
      env.DB.prepare("UPDATE orders SET admin_note = ?, updated_at = ? WHERE id = ?").bind(note || null, t, order.id),
    ]);
    return null;
  },
};

export async function onRequestPost({ request, env }) {
  const session = await requireAdmin(request, env);
  const body = await readJson(request, 64 * 1024);
  if (!Object.hasOwn(ACTIONS, String(body.action))) throw new HttpError(400, "bad_request", "Unknown action.");
  const order = await load(env, body.ref);
  const t = now(), { ipHash } = await requestMeta(request, env), who = { actorId: session.user.id, ipHash };
  const audit = (action, data, when, ...args) => auditStatement(env, { actor: "admin", userId: who.actorId, action, orderId: order.id, ipHash, t, data }, when, ...args);

  const mail = await ACTIONS[body.action]({ env, order, body, who, t, audit });

  const read = async () => view(env, await load(env, order.ref));
  let after = await read(), email = null;
  if (mail) {
    const to = after.customer, lang = cleanLang(readInfo(order).lang || (to && to.lang));      // the language the order was placed in
    const about = { ref: order.ref, title: order.title, currency: order.currency, origin: siteOrigin(request) };
    const r = to && to.status === "active"
      ? await mailCustomer(env, to.email, safeMail(() => mail.write(lang, about, after)))
      : { ok: false, status: 0, error: "the account is not active" };
    await logEmail(env, order.id, "customer", mail.kind, r);
    email = { ok: r.ok, error: r.ok ? null : r.error };
    after = await read();                                                                     // now with the email in its history
  }
  return json({ ok: true, email, order: after });
}

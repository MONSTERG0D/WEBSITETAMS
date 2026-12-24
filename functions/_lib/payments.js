/* Payments: one row in `payments` per attempt, tied to the order part it pays.

   UPI (now): the customer pays in their own UPI app (button, QR code or the UPI ID typed by hand), then types
   the 12-digit UPI reference (UTR) from their receipt. The payment waits as 'submitted' until the owner finds the
   money in the bank and presses "Mark paid" (or "Reject"). Nothing here can see the bank: the owner's check is the proof.

   A gateway such as Razorpay fits later without changing any table: it would create its own payment row
   (provider 'razorpay', provider_order_id from Razorpay), and its signed webhook would run confirmStatements()
   below, exactly as the owner's "Mark paid" does today.

   The UPI details come from Cloudflare settings, never from this repo:
     UPI_ID          the main UPI ID (used by the pay button and the QR code)
     UPI_ID_BACKUP   other UPI IDs for the same account, comma-separated, shown "if the payment fails"
     UPI_PAYEE_NAME  the name the UPI app shows */
import { cleanLine } from "./text.js";

export const UTR = /^\d{12}$/;                 // a UPI reference (UTR) is 12 digits
export const MAX_SUBMITS_PER_DAY = 5;          // UPI references one order can receive in 24 hours

export const cleanVpa = (v) => {
  const s = typeof v === "string" ? v.trim() : "";
  return /^[A-Za-z0-9.\-_]{2,128}@[A-Za-z][A-Za-z0-9]{1,63}$/.test(s) ? s : null;
};

export function cleanUtr(v) {
  const s = typeof v === "string" ? v.replace(/[\s-]/g, "") : "";
  return UTR.test(s) ? s : null;
}

/* The UPI settings, or null while they are missing (the pay box then says payment is not switched on yet). */
export function upiConfig(env) {
  const id = cleanVpa(env.UPI_ID);
  const payee = cleanLine(env.UPI_PAYEE_NAME, 60);
  if (!id || !payee) return null;
  const backups = String(env.UPI_ID_BACKUP || "").split(",").map(cleanVpa).filter((x) => x && x !== id).slice(0, 4);
  return { id, backups, payee };
}

/* The note on the payment: the order number, plus the part for split prices ("TAS-7K2Q9M 2/3"). */
export const payNote = (ref, seq, count) => (count > 1 ? `${ref} ${seq}/${count}` : ref);

/* The standard UPI payment address (NPCI "upi://pay" format). The UPI ID stays readable: some apps fail on %40. */
export function upiQuery({ id, payee, amountMinor, note }) {
  return `pa=${id}&pn=${encodeURIComponent(payee)}&am=${(amountMinor / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
}

/* ---------------------------------------------------------------- what can happen to a payment
   Each is a list of statements for one batch (see "changes that happen once" in orders.js). The first statement answers a
   row when it happened, and nothing when another request was faster. */
const history = (env, action, actor, { actorId, ipHash, t, extra = "" }, paymentId, when, ...args) => env.DB.prepare(
  `INSERT INTO audit_log (actor_type, actor_user_id, action, entity_type, entity_id, data_json, ip_hash, created_at)
   SELECT ?, ?, ?, 'order', y.order_id, json_object('reference', y.reference, 'amount', y.amount_minor / 100.0, 'part', json_extract(y.provider_json, '$.part')${extra}), ?, ?
     FROM payments y WHERE y.id = ? AND ${when} RETURNING id`
).bind(actor, actorId, action, ipHash, t, paymentId, ...args);

/* The part a payment row of its own goes with: the one that is due, unless a reference for it is already waiting. */
const DUE_PART = `FROM orders o JOIN order_parts p ON p.order_id = o.id AND p.status = 'due'
   WHERE o.id = ? AND o.status NOT IN ('cancelled', 'refunded')
     AND NOT EXISTS (SELECT 1 FROM payments w WHERE w.id = p.payment_id AND w.status = 'submitted')`;
const PART_OF = "json_object('part', p.seq, 'of', (SELECT COUNT(*) FROM order_parts c WHERE c.order_id = o.id AND c.status <> 'void'))";
const ITS_PART = "seq = (SELECT json_extract(provider_json, '$.part') FROM payments WHERE id = ?)";   // no payment row: no part

/* "I've paid": the customer sent a UPI reference for the part that is due. The first statement answers the amount and the part. */
export function submitStatements(env, { id, orderId, reference, actorId, ipHash, t }) {
  return [
    env.DB.prepare(
      `INSERT INTO payments (id, order_id, user_id, provider, amount_minor, currency, status, reference, provider_json, created_at, updated_at)
       SELECT ?, o.id, o.user_id, 'upi', p.amount_minor, p.currency, 'submitted', ?, ${PART_OF}, ?, ? ${DUE_PART}
          AND (SELECT COUNT(*) FROM payments r WHERE r.order_id = o.id AND r.created_at > ?) < ${MAX_SUBMITS_PER_DAY}
        ORDER BY p.seq LIMIT 1 RETURNING amount_minor, provider_json`
    ).bind(id, reference, t, t, orderId, t - 86400),
    env.DB.prepare(`UPDATE order_parts SET payment_id = ?, updated_at = ? WHERE order_id = ? AND status = 'due' AND ${ITS_PART}`).bind(id, t, orderId, id),
    env.DB.prepare("UPDATE orders SET updated_at = ? WHERE id = ? AND EXISTS (SELECT 1 FROM payments WHERE id = ?)").bind(t, orderId, id),
    history(env, "payment.submitted", "user", { actorId, ipHash, t }, id, "1"),
  ];
}

/* Moves the order on once a part is paid: all parts paid → 'paid' (unless work already started or finished),
   an advance paid → 'in_progress'. Running it twice changes nothing more. */
const moveOn = (env, orderId, paymentId, t) => env.DB.prepare(
  `UPDATE orders SET updated_at = ?,
          status = CASE WHEN status <> 'pending' THEN status WHEN EXISTS (SELECT 1 FROM order_parts q WHERE q.order_id = orders.id AND q.status IN ('locked', 'due')) THEN 'in_progress' ELSE 'paid' END,
          paid_at = CASE WHEN EXISTS (SELECT 1 FROM order_parts q WHERE q.order_id = orders.id AND q.status IN ('locked', 'due')) THEN paid_at ELSE COALESCE(paid_at, ?) END
    WHERE id = ? AND EXISTS (SELECT 1 FROM order_parts p JOIN payments y ON y.id = p.payment_id WHERE p.order_id = orders.id AND p.status = 'paid' AND y.id = ? AND y.confirmed_at = ?)`
).bind(t, t, orderId, paymentId, t);

/* The money for a waiting payment has arrived. */
export function confirmStatements(env, { paymentId, orderId, actor = "admin", actorId, ipHash = null, t }) {
  const waiting = "y.status = 'submitted' AND y.order_id = ? AND EXISTS (SELECT 1 FROM order_parts p WHERE p.payment_id = y.id AND p.order_id = y.order_id AND p.status = 'due')";
  return [
    history(env, "payment.confirmed", actor, { actorId, ipHash, t }, paymentId, waiting, orderId),
    env.DB.prepare(`UPDATE payments AS y SET status = 'confirmed', confirmed_by = ?, confirmed_at = ?, updated_at = ? WHERE y.id = ? AND ${waiting}`).bind(actorId, t, t, paymentId, orderId),
    env.DB.prepare(
      `UPDATE order_parts SET status = 'paid', paid_at = ?, updated_at = ? WHERE order_id = ? AND payment_id = ? AND status = 'due'
          AND EXISTS (SELECT 1 FROM payments y WHERE y.id = order_parts.payment_id AND y.status = 'confirmed')`
    ).bind(t, t, orderId, paymentId),
    moveOn(env, orderId, paymentId, t),
  ];
}

/* No such money in the bank: the part can be paid again. */
export function rejectStatements(env, { paymentId, orderId, actorId, ipHash, t }) {
  return [
    history(env, "payment.rejected", "admin", { actorId, ipHash, t }, paymentId, "y.status = 'submitted' AND y.order_id = ?", orderId),
    env.DB.prepare("UPDATE order_parts SET payment_id = NULL, updated_at = ? WHERE order_id = ? AND payment_id = ? AND status = 'due' AND EXISTS (SELECT 1 FROM payments y WHERE y.id = order_parts.payment_id AND y.status = 'submitted')").bind(t, orderId, paymentId),
    env.DB.prepare("UPDATE payments SET status = 'rejected', updated_at = ? WHERE id = ? AND order_id = ? AND status = 'submitted'").bind(t, paymentId, orderId),
    env.DB.prepare("UPDATE orders SET updated_at = ? WHERE id = ? AND EXISTS (SELECT 1 FROM payments WHERE id = ? AND status = 'rejected' AND updated_at = ?)").bind(t, orderId, paymentId, t),
  ];
}

/* The part that is due was paid some other way (cash, a bank transfer, a reference sent on WhatsApp). */
export function paidByHandStatements(env, { id, orderId, reference, actorId, ipHash, t }) {
  return [
    env.DB.prepare(
      `INSERT INTO payments (id, order_id, user_id, provider, amount_minor, currency, status, reference, provider_json, note, confirmed_by, confirmed_at, created_at, updated_at)
       SELECT ?, o.id, o.user_id, ?, p.amount_minor, p.currency, 'confirmed', ?, ${PART_OF}, 'marked paid by the owner', ?, ?, ?, ? ${DUE_PART}
        ORDER BY p.seq LIMIT 1 RETURNING amount_minor, provider_json`
    ).bind(id, reference ? "upi" : "manual", reference, actorId, t, t, t, orderId),
    env.DB.prepare(`UPDATE order_parts SET status = 'paid', paid_at = ?, payment_id = ?, updated_at = ? WHERE order_id = ? AND status = 'due' AND ${ITS_PART}`).bind(t, id, t, orderId, id),
    moveOn(env, orderId, id, t),
    history(env, "payment.confirmed", "admin", { actorId, ipHash, t, extra: ", 'by_hand', json('true')" }, id, "1"),
  ];
}

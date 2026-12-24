/* POST /api/orders — place an order. Signed-in customers only.

   From the Services page, one service:
     { source: "service", service, tier, units, timing, brief, phone, lang }
   From the order form (order.html), the services picked there:
     { source: "form", services: [...], likes: [...], budget, timing, brief, name, contact, lang }

   A single-price service with ASAP or 2–4 weeks is priced here, from the catalog, and can be paid
   straight away. Everything else arrives as a request: the owner sets the price in the admin page.
   The first order of a "free" service (the first thumbnail) arrives priced at 0 for the owner to accept. */
import { HttpError, json, readJson } from "../_lib/http.js";
import { requireUser, cleanLang, requestMeta, now } from "../_lib/auth.js";
import { CATALOG, quote } from "../_lib/catalog.js";
import {
  newRef, cleanBrief, cleanPhone, checkOrderLimits, limitsAllow, limitArgs, catalogItem, itemName, timingName, serviceTitle, serviceUpsert,
  auditStatement, estimateText, rupees, siteOrigin, logEmail, FORM_BUDGETS,
} from "../_lib/orders.js";
import { notifyOwnerResult } from "../_lib/mail.js";
import { receivedMail, payMail, mailCustomer, safeMail } from "../_lib/ordermail.js";
import { cleanLine, cleanList } from "../_lib/text.js";
import { fromCustomer } from "../_lib/contact.js";

const bad = (code, msg) => new HttpError(400, code, msg);

/* One service from the Services page. */
function serviceOrder(body) {
  const id = body.service, it = catalogItem(id);
  if (!it) throw bad("bad_service", "That service is not on the list.");
  const choice = { tier: typeof body.tier === "string" ? body.tier : null, units: !it.unit ? null : typeof body.units === "number" ? body.units : NaN, timing: body.timing };
  const q = quote(id, choice);
  if (q.error) throw bad("bad_" + q.error, "Pick a " + q.error + ".");
  const order = {
    service: id,
    kind: q.instant ? "fixed" : "custom",
    status: q.instant ? "pending" : "requested",
    amount: q.instant ? q.amount : null,
    instant: q.instant,
    title: serviceTitle(id, choice.tier, choice.units),
    brief: cleanBrief(body.brief, true),
    info: { v: 1, source: "service", service: id, tier: it.tiers ? choice.tier : null, units: it.unit ? choice.units : null, timing: choice.timing, instant: q.instant, free: false, est: q.est },
  };
  if (!it.free) return { order };
  // the first one on an account is free. Which one is the first is decided by the database, when the order is written
  const f = quote(id, { ...choice, firstFree: true });
  return { order, free: { ...order, amount: f.amount, info: { ...order.info, free: true, est: f.est } } };
}

/* The services picked on the order form, sent to the account as one request. */
function formOrder(body) {
  const list = Array.isArray(body.services) ? body.services : [];
  const services = [...new Set(list.filter(catalogItem))].slice(0, 30);
  const likes = cleanList(body.likes, 12, 80);
  if (!services.length && !likes.length) throw bad("bad_pick", "Pick at least one thing.");
  const timing = CATALOG.timing.some((t) => t.id === body.timing) ? body.timing : null;
  const budget = FORM_BUDGETS.includes(body.budget) ? body.budget : null;
  const names = services.map((s) => itemName(s));
  const title = "Order form: " + (names.length ? names.slice(0, 3).join(", ") + (names.length > 3 ? ` +${names.length - 3}` : "") : "like " + likes.slice(0, 2).join(", "));
  return { order: {
    service: services.length === 1 ? services[0] : null,
    kind: "custom",
    status: "requested",
    amount: null,
    instant: false,
    title: cleanLine(title, 160),
    brief: cleanBrief(body.brief, false),
    info: { v: 1, source: "form", services, likes, timing, budget, name: cleanLine(body.name, 80) || null, contact: cleanLine(body.contact, 120) || null, free: false, instant: false },
  } };
}

/* The statements that write one order: the order, the part to pay (when the price is known) and the first line of its history.
   The order is only written while the limits allow it and `when` holds, and the other two only when the order was. */
function writeOrder(env, o, { id, ref, userId, ipHash, t }, when, ...args) {
  const written = "EXISTS (SELECT 1 FROM orders WHERE id = ?)", currency = CATALOG.currency, minor = o.amount === null ? null : o.amount * 100;
  const out = [env.DB.prepare(
    `INSERT INTO orders (id, ref, user_id, kind, service_id, title, brief, form_json, amount_minor, currency, status, created_at, updated_at, priced_at)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${limitsAllow} AND ${when} RETURNING id`
  ).bind(id, ref, userId, o.kind, o.service, o.title, o.brief || null, JSON.stringify(o.info), minor, currency, o.status, t, t, o.instant ? t : null, ...limitArgs(userId, t), ...args)];
  if (o.instant) {
    out.push(env.DB.prepare(
      `INSERT INTO order_parts (id, order_id, seq, amount_minor, currency, status, created_at, updated_at, due_at) SELECT ?, ?, 1, ?, ?, 'due', ?, ?, ? WHERE ${written}`
    ).bind(crypto.randomUUID(), id, minor, currency, t, t, t, id));
  }
  out.push(auditStatement(env, { actor: "user", userId, action: "order.created", orderId: id, ipHash, t,
    data: { source: o.info.source, service: o.service, timing: o.info.timing || null, amount: o.amount, free: o.info.free } }, written, id));
  return out;
}

export async function onRequestPost({ request, env, waitUntil }) {
  const { user } = await requireUser(request, env);
  const body = await readJson(request, 64 * 1024);     // room for a long brief in any alphabet, so a brief that is too long gets its own answer
  const lang = cleanLang(body.lang);
  const { order, free } = body.source === "form" ? formOrder(body) : serviceOrder(body);
  const phone = cleanPhone(body.phone);
  for (const o of [order, free]) if (o) { o.info.phone = phone; o.info.lang = lang; }
  await checkOrderLimits(env, user.id);

  const meta = await requestMeta(request, env);
  const t = now(), currency = CATALOG.currency;
  let placed = null;
  for (let attempt = 0; attempt < 5 && !placed; attempt++) {
    const stmts = order.service ? [serviceUpsert(env, order.service, t)] : [], versions = [];
    const add = (o, when, ...args) => {
      const keys = { id: crypto.randomUUID(), ref: newRef(), userId: user.id, ipHash: meta.ipHash, t };
      versions.push({ o, ...keys, at: stmts.length });
      stmts.push(...writeOrder(env, o, keys, when, ...args));
    };
    // where the first one is free there are two versions: the free one, if there is no earlier order, and otherwise the normal one
    if (free) add(free, "NOT EXISTS (SELECT 1 FROM orders WHERE user_id = ? AND service_id = ? AND status <> 'cancelled')", user.id, free.service);
    add(order, "NOT EXISTS (SELECT 1 FROM orders WHERE id = ?)", free ? versions[0].id : "");
    let done;
    try { done = await env.DB.batch(stmts); } catch (err) {
      if (!/UNIQUE[^]*\bref\b/i.test(String(err && err.message))) throw err;   // only a clash of references is tried again
      continue;
    }
    placed = versions.find((v) => done[v.at].results.length);
    if (!placed) {                                        // another order of this person was faster and used up the limit
      await checkOrderLimits(env, user.id);
      throw new HttpError(429, "rate_limited", "Too many orders.");
    }
  }
  if (!placed) throw new Error("could not find a free order reference");
  const { o, ref, id: orderId } = placed;

  // emails: the customer in their language, the owner in English, one after the other (the email
  // service allows about 2 a second). Neither may delay or break the order, and each result is
  // written to the order's history so a failed email shows up in the admin page.
  const origin = siteOrigin(request);
  const notices = (async () => {
    const toCustomer = safeMail(() => o.instant
      ? payMail(lang, { ref, title: o.title, amountMinor: o.amount * 100, currency, n: 1, total: 1, origin })
      : receivedMail(lang, { ref, title: o.title, free: o.info.free, origin }));
    await logEmail(env, orderId, "customer", o.instant ? "pay" : "received", await fromCustomer(env, user.id, () => mailCustomer(env, user.email, toCustomer)));
    const lines = safeMail(() => {
      const i = o.info;
      return [
        `${o.instant ? "New order" : "New request"} ${ref}`, "",
        "What: " + o.title,
        ...(i.source === "form" ? ["From: the order form", ...(i.likes && i.likes.length ? ["Likes: " + i.likes.join(", ")] : []), ...(i.budget ? ["Budget: " + i.budget] : [])] : []),
        "When: " + (timingName(i.timing) || "—"),
        "Price: " + (o.instant ? rupees(o.amount * 100) + " (fixed, waiting for payment)" : i.free ? "free (first one) — accept it in the admin page" : estimateText(i.est) + " — set the price in the admin page"),
        "", "Customer: " + (user.name || "—") + " · " + user.email,
        ...(i.phone ? ["WhatsApp: " + i.phone] : []),
        ...(i.name || i.contact ? ["On the form: " + [i.name, i.contact].filter(Boolean).join(" · ")] : []),
        "", "Brief:", { typed: o.brief },
      ];
    }) || [`New order ${ref}`, "Open it in the admin page."];
    await logEmail(env, orderId, "owner", "new_order", await fromCustomer(env, user.id, () => notifyOwnerResult(env, `${o.instant ? "New order" : "New request"} ${ref}: ${o.title}`, lines, `${origin}/admin.html?order=${ref}`, { replyTo: user.email })));
  })().catch((e) => console.error("order emails failed", e && e.stack));
  if (waitUntil) waitUntil(notices); else await notices;

  return json({ ok: true, order: { ref, status: o.status, instant: o.instant, free: o.info.free, amount_minor: o.amount === null ? null : o.amount * 100, currency } }, 201);
}

/* Prices, names and the API, for the pages that sell or show orders: Services, Contact, Account, Admin. Read it as TAS.shop.
   Prices and names come from assets/js/catalog.js, made by the build from _build/catalog.py.
   The live price here is only a preview: the server works the price out again from its own copy. */
TAS.ready(function () {
  var doc = TAS.doc, root = TAS.root, $ = TAS.$, S = TAS.S, T = TAS.T, sfx = TAS.sfx, trap = TAS.trap, closePause = TAS.closePause;

  var CAT = window.TAS_CAT || null;
  var NUMLOC = S.lang === "en" ? "en-IN" : S.lang;   // English pages show Indian grouping: ₹1,00,000
  // Arabic: an amount and "low–high" stay in reading order inside right-to-left text (the marks Intl adds would flip them)
  function ltr(s) { return S.lang === "ar" ? "\u2066" + s.replace(/[\u200e\u200f\u2066\u2069]/g, "") + "\u2069" : s; }
  function inr(r) {
    try { return ltr(new Intl.NumberFormat(NUMLOC, { style: "currency", currency: "INR", maximumFractionDigits: r % 1 ? 2 : 0 }).format(r)); } catch (e) { return "₹" + r; }
  }
  function inrRange(a, b) {
    var s = null;
    try { var f = new Intl.NumberFormat(NUMLOC, { style: "currency", currency: "INR", maximumFractionDigits: 0 }); if (f.formatRange) s = f.formatRange(a, b); } catch (e) {}
    if (!s) s = inr(a) + "–" + inr(b);
    return ltr(s);
  }
  function inrMinor(m) { return m === null || m === undefined ? "" : inr(m / 100); }
  function estText(est) {
    if (!est) return T("Price after talking");
    if (est.from) return T("From {p}").replace("{p}", inr(est.min));
    return est.max !== null && est.max !== undefined && est.max !== est.min ? inrRange(est.min, est.max) : inr(est.min);
  }
  function basePrice(it) {
    if (it.kind === "quote") return T("Price after talking");
    if (it.kind === "from") return T("From {p}").replace("{p}", inr(it.min));
    if (it.kind === "fixed") return inr(it.min);
    return inrRange(it.min, it.max);
  }
  function catItem(id) { return CAT && CAT.data.items[id] || null; }
  function itemName(id, tier) {
    var it = catItem(id); if (!it) return id;
    var n = T(it.name);
    if (tier && it.tiers) it.tiers.forEach(function (t) { if (t.id === tier) n += " — " + T(t.name); });
    return n;
  }
  function timingName(id) { var t = CAT && CAT.timingOf(id); return t ? T(t.name) : ""; }
  function groupName(id) { var g = CAT && CAT.data.groups.filter(function (x) { return x.id === id; })[0]; return g ? T(g.name) : ""; }
  function lengthText(id, units) { return units === 0 ? T("Longer") : CAT ? CAT.lengthOf(id, units) || "" : ""; }
  /* What an order is, in the visitor's language: "YouTube video · 3:00", or the services picked on the order form. */
  function orderName(o) {
    var i = o.info || {};
    if (i.source === "service" && catItem(i.service)) { var len = lengthText(i.service, i.units); return itemName(i.service, i.tier) + (len ? " · " + len : ""); }
    if (i.source === "form") { var n = (i.services || []).map(function (s) { return itemName(s); }); return n.length ? n.join(", ") : T("Order form"); }
    return o.title || o.ref;
  }
  function partName(seq, count) { return count < 2 ? T("Full payment") : seq === 1 ? T("Advance") : seq === count ? T("Final") : T("Milestone {n}").replace("{n}", seq - 1); }
  var ORDER_ST = { requested: "Requested", pending: "Waiting for payment", paid: "Paid", in_progress: "Being made", delivered: "Delivered", cancelled: "Cancelled", refunded: "Refunded" };
  var PART_ST = { due: "Due now", locked: "Later", paid: "Paid" };
  var SHOP_ERR = {
    bad_tier: "Pick a style first.", bad_units: "Pick a length first.", bad_timing: "Pick when you need it.", bad_service: "Something went wrong. Please try again.",
    bad_pick: "Pick at least one thing you want (step 1).", brief_short: "Tell me a little more about what you need.", brief_long: "That brief is too long. Please shorten it.",
    bad_phone: "That WhatsApp number doesn’t look right.", rate_limited: "Too many orders in a short time. Please try again later.",
    too_many_open: "You have many open requests. Please wait for my reply first.", not_configured: "Ordering is not switched on yet. Please come back soon.",
    cannot_cancel: "This order can no longer be cancelled here.", not_found: "Couldn’t find that order.", network: "You seem to be offline. Please try again.",
    cannot_price: "This order can’t be priced now. Reload it.", no_due_part: "Nothing is due on this order.",
    bad_reference: "A UPI reference is 12 digits. Please check it.", already_submitted: "A reference is already waiting for my check.",
    reference_used: "That UPI reference was already used. Please check it.", not_payable: "This order can’t be paid now.",
    payment_not_waiting: "That payment isn’t waiting for a check. Reload it.",
    already_requested: "You already asked. I’ll email you when it’s done.", no_request: "There is no request to cancel.",
    payment_waiting: "A payment from this person is waiting for a check. Mark it paid or reject it first.",
    orders_open: "This person has orders that are paid or being made. Deliver them first.", not_open: "This request is already closed.",
    owner_account: "Your own account can’t be deleted here.", bad_parts: "Each part must be a whole number of rupees.", no_next_part: "There is no part to ask for.", bad_move: "That status change isn’t possible now. Reload it."
  };
  function shopError(j) { var c = j && j.error && j.error.code; return T(SHOP_ERR[c] || "Something went wrong. Please try again."); }
  function apiCall(path, body) {
    var o = { credentials: "same-origin", headers: { "Accept": "application/json" } };
    if (body) { o.method = "POST"; o.headers["Content-Type"] = "application/json"; o.body = JSON.stringify(body); }
    return fetch("/api/" + path, o).then(function (r) {
      return r.json().then(function (j) { return j && typeof j === "object" ? j : { ok: false }; }, function () { return { ok: false, error: { code: "server_error" } }; });
    }, function () { return { ok: false, error: { code: "network" } }; });
  }
  /* A slide-in panel (the same one as Settings) with focus kept inside, closed by Esc, the x or a tap outside. */
  function sheet(el) {
    var last = null, letGo = null;
    function open() {
      closePause(true); if (!el.classList.contains("open")) { last = doc.activeElement; letGo = TAS.backCloses(close); }
      el.classList.add("open"); el.setAttribute("aria-hidden", "false"); root.style.overflow = "hidden"; sfx("open");
      setTimeout(function () { var c = $(".panel-top .icon-pill", el); if (c) c.focus(); }, 60);
    }
    function close() {
      if (!el.classList.contains("open")) return; letGo();
      el.classList.remove("open"); el.setAttribute("aria-hidden", "true"); root.style.overflow = ""; sfx("close");
      if (last && last.focus && doc.contains(last)) last.focus();
    }
    el.addEventListener("click", function (e) { if (e.target === el && e.detail < 2 || e.target.closest("[data-os-close], [data-ad-close]")) close(); });
    el.addEventListener("keydown", function (e) { trap($(".panel-card", el), e); });
    el.addEventListener("tas:close", close);
    return { open: open, close: close, isOpen: function () { return el.classList.contains("open"); } };
  }
  /* A button that asks "tap again" before doing something that can't be undone. */
  function twoStep(btn, label, again, act) {
    var armed = false, timer = null, txt = $("span", btn) || btn;
    btn.addEventListener("click", function () {
      if (!armed) { armed = true; txt.textContent = T(again); btn.classList.add("armed"); timer = setTimeout(function () { armed = false; txt.textContent = T(label); btn.classList.remove("armed"); }, 4000); return; }
      clearTimeout(timer); armed = false; txt.textContent = T(label); btn.classList.remove("armed"); act();
    });
  }

  TAS.shop = {
    CAT: CAT,                                            // the price list: CAT.data, CAT.quote(id, choice), CAT.lengthOf(id, units), CAT.timingOf(id); null when catalog.js is not on the page
    apiCall: apiCall, shopError: shopError, SHOP_ERR: SHOP_ERR,   // apiCall("orders", body?) always answers { ok, error: { code } }; shopError(answer) is a line for the visitor
    inr: inr, inrRange: inrRange, inrMinor: inrMinor,    // money in the visitor's language: rupees, "low–high", paise
    estText: estText, basePrice: basePrice,              // an estimate, a list price
    catItem: catItem, itemName: itemName, timingName: timingName, groupName: groupName, lengthText: lengthText,
    orderName: orderName, partName: partName, ORDER_ST: ORDER_ST, PART_ST: PART_ST,   // what an order is; "Advance", "Final"; words for each status
    sheet: sheet, twoStep: twoStep                       // sheet(element): a slide-in panel { open, close, isOpen }; twoStep(button, label, "tap again", action)
  };
});

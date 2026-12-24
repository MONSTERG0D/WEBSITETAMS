/* Account: sign in (Google, or a code by email), the list of orders, one order, paying by UPI, asking to delete your data. */
TAS.ready(function () {
  var doc = TAS.doc, $ = TAS.$, $$ = TAS.$$, S = TAS.S, T = TAS.T, sfx = TAS.sfx, reduced = TAS.reduced, paintAccount = TAS.paintAccount,
    inrMinor = TAS.shop.inrMinor, estText = TAS.shop.estText, orderName = TAS.shop.orderName, timingName = TAS.shop.timingName,
    partName = TAS.shop.partName, PART_ST = TAS.shop.PART_ST, SHOP_ERR = TAS.shop.SHOP_ERR, shopError = TAS.shop.shopError,
    apiCall = TAS.shop.apiCall, twoStep = TAS.shop.twoStep;

  var box = $("[data-acct]"); if (!box) return;
  var status = $("[data-acct-status]", box), views = $$("[data-view]", box);
  var fEmail = $("[data-email-form]", box), fCode = $("[data-code-form]", box), gBtn = $("[data-google]", box), orEl = $("[data-or]", box);
  var q = new URLSearchParams(location.search), next = q.get("next") || "";
  if (!/^\/[A-Za-z0-9_\-.\/?=&]{0,160}$/.test(next) || next.indexOf("//") >= 0 || /^\/api(\/|$)/i.test(next)) next = "";   // only pages on this site, never a file or a list from the backend
  var orderRef = (q.get("order") || "").toUpperCase();
  if (!/^TAS-[2-9A-HJ-NP-Z]{6}$/.test(orderRef)) orderRef = "";
  var cfg = { google: false, email: false }, email = "", tsToken = "", tsId = null, busy = false;
  var GEN = "Something went wrong. Please try again.";
  var MSG = {
    bad_email: "Please enter a valid email address.",
    turnstile_missing: "Please complete the check above first.",
    turnstile_failed: "The check failed. Please try again.",
    rate_limited: "Too many requests. Please wait a few minutes and try again.",
    email_failed: "Couldn’t send the email. Please try again in a minute.",
    code_invalid: "That code is wrong or has expired.",
    too_many_attempts: "Too many tries. Please ask for a new code.",
    account_blocked: "This account is blocked. Write to me if you think that is a mistake.",
    google_cancelled: "Google sign-in didn’t finish. Please try again.",
    google_failed: "Google sign-in didn’t finish. Please try again.",
    google_state: "Google sign-in didn’t finish. Please try again.",
    not_configured: "Sign-in is not switched on yet. Please come back soon.",
    network: "You seem to be offline. Please try again."
  };
  var ST = { requested: "Requested", pending: "Waiting for payment", paid: "Paid", in_progress: "Being made", delivered: "Delivered", cancelled: "Cancelled", refunded: "Refunded" };

  function note(text, cls) {
    status.className = "form-status acct-status" + (cls ? " " + cls : ""); status.textContent = text || "";
    if (text && status.scrollIntoView) { try { status.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" }); } catch (e) {} }   // keep the message in view on small screens
  }
  function fail(j) {
    var c = j && j.error && j.error.code;
    if (c === "rate_limited" && j.retry_after > 0 && j.retry_after <= 60) return note(T("Please wait {n} seconds before asking for another code.").replace("{n}", j.retry_after), "err");
    note(T(MSG[c] || GEN), "err");
  }
  function show(name) { views.forEach(function (v) { v.hidden = v.getAttribute("data-view") !== name; }); }
  function lock(form, on) { busy = on; form.setAttribute("aria-busy", on ? "true" : "false"); $$("button", form).forEach(function (b) { b.disabled = on; }); }
  var call = apiCall;

  /* Cloudflare Turnstile: the "are you human" check in front of the email form */
  function loadTs(key) {
    var host = $("[data-ts]", box); if (!host || !key) return;
    var draw = function () {
      if (!window.turnstile || tsId !== null) return;
      tsId = window.turnstile.render(host, {
        sitekey: key, theme: S.ui === "village" ? "light" : "dark", language: S.lang === "zh" ? "zh-cn" : S.lang, size: window.innerWidth < 350 ? "compact" : "flexible",
        callback: function (t) { tsToken = t; }, "expired-callback": function () { tsToken = ""; }, "error-callback": function () { tsToken = ""; }
      });
    };
    if (window.turnstile) return draw();
    window.tasTs = draw;
    var sc = doc.createElement("script"); sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=tasTs"; sc.async = true; doc.head.appendChild(sc);
  }
  function resetTs() { tsToken = ""; if (window.turnstile && tsId !== null) { try { window.turnstile.reset(tsId); } catch (e) {} } }

  function money(minor, cur) {
    try { return new Intl.NumberFormat(S.lang, { style: "currency", currency: cur || "INR", maximumFractionDigits: minor % 100 ? 2 : 0 }).format(minor / 100); }
    catch (e) { return (cur || "INR") + " " + (minor / 100); }
  }
  function day(ts) { try { return new Date(ts * 1000).toLocaleDateString(S.lang === "en" ? "en-GB" : S.lang, { year: "numeric", month: "short", day: "numeric" }); } catch (e) { return ""; } }
  /* v3.8: every order is a link to its own view (account.html?order=TAS-XXXXXX) */
  function listPrice(o) {
    if (o.due_minor) return inrMinor(o.due_minor);
    if (o.amount_minor === 0) return T("Free");
    return o.amount_minor === null || o.amount_minor === undefined ? "" : money(o.amount_minor, o.currency);
  }
  function loadOrders() {
    var ul = $("[data-orders]", box), none = $("[data-orders-none]", box);
    call("account/orders").then(function (j) {
      ul.textContent = "";
      if (!j.ok || !j.orders) { none.textContent = T("Couldn’t load your orders."); none.hidden = false; return; }
      none.textContent = T("No orders yet."); none.hidden = j.orders.length > 0;
      j.orders.forEach(function (o) {
        var li = doc.createElement("li"), a = doc.createElement("a");
        li.className = "has-link"; a.className = "o-link"; a.href = "account.html?order=" + encodeURIComponent(o.ref);
        [["o-ref", o.ref], ["o-t", orderName(o)], ["o-s", T(ST[o.status] || o.status)], ["o-d", day(o.created_at)], ["o-a", listPrice(o)]].forEach(function (c) {
          var s = doc.createElement("span"); s.className = c[0]; s.textContent = c[1]; if (c[0] === "o-s") s.setAttribute("data-s", o.due_minor ? "pending" : o.status); a.appendChild(s);
        });
        if (o.due_minor) $(".o-s", a).textContent = T(o.checking ? "Waiting for check" : "Payment due");
        li.appendChild(a); ul.appendChild(li);
      });
    });
  }

  /* one order: what it is, the price or estimate, the payment plan, the brief, and cancel while nothing is paid */
  var ov = $('[data-view="order"]', box);
  function fact(dl, k, v) { if (!v) return; var dt = doc.createElement("dt"), dd = doc.createElement("dd"); dt.textContent = T(k); dd.textContent = v; dd.dir = "auto"; dl.appendChild(dt); dl.appendChild(dd); }
  function drawOrder(o) {
    var i = o.info || {}, parts = o.parts || [], due = parts.filter(function (p) { return p.status === "due"; })[0];
    $("[data-o-ref]", ov).textContent = o.ref;
    var st = $("[data-o-status]", ov); st.textContent = T(due ? (due.checking ? "Waiting for check" : "Payment due") : ST[o.status] || o.status); st.setAttribute("data-s", due ? "pending" : o.status);
    $("[data-o-name]", ov).textContent = orderName(o);
    var dl = $("[data-o-facts]", ov); dl.textContent = "";
    fact(dl, "When", timingName(i.timing));
    fact(dl, "Placed", day(o.created_at));
    fact(dl, o.amount_minor === null || o.amount_minor === undefined ? (i.est ? "Estimate" : "Price") : "Price",
      o.amount_minor === 0 ? T("Free") : o.amount_minor !== null && o.amount_minor !== undefined ? money(o.amount_minor, o.currency) : estText(i.est));
    if (i.source === "form") { fact(dl, "Budget", i.budget ? T(i.budget) : ""); fact(dl, "Liked", (i.likes || []).join(", ")); }
    fact(dl, "WhatsApp number", i.phone);
    drawPay(o);
    var planBox = $("[data-o-plan-box]", ov), plan = $("[data-o-plan]", ov); plan.textContent = ""; planBox.hidden = parts.length < 2;
    parts.forEach(function (p) {
      var li = doc.createElement("li");
      [["o-t", partName(p.seq, parts.length)], ["o-s", T(p.checking ? "Waiting for check" : PART_ST[p.status] || p.status)], ["o-a", money(p.amount_minor, o.currency)]].forEach(function (c) {
        var s = doc.createElement("span"); s.className = c[0]; s.textContent = c[1]; if (c[0] === "o-s") s.setAttribute("data-s", p.status === "due" ? "pending" : p.status); li.appendChild(s);
      });
      plan.appendChild(li);
    });
    var STATE = { requested: i.free ? "Your first thumbnail is free. I’ll check your brief and confirm by email." : "I’m reading your brief. You’ll get the price by email.",
      pending: due ? "" : "Waiting for payment", paid: "Paid in full. Thank you!", in_progress: "I’m working on it.", delivered: "Delivered. Thank you!", cancelled: "This order was cancelled.", refunded: "This order was refunded." };
    var stateEl = $("[data-o-state]", ov); stateEl.textContent = STATE[o.status] ? T(STATE[o.status]) : ""; stateEl.hidden = !stateEl.textContent;
    $("[data-o-brief-box]", ov).hidden = !o.brief; $("[data-o-brief]", ov).textContent = o.brief || "";
    $("[data-o-cancel]", ov).hidden = !o.can_cancel;
  }
  function showOrder(ref) {
    show("order"); $("[data-o-name]", ov).textContent = T("Checking…");
    call("account/order?ref=" + encodeURIComponent(ref)).then(function (j) {
      if (!j.ok) { note(shopError(j), "err"); show("in"); loadOrders(); return; }
      drawOrder(j.order);
    });
  }
  /* ---------- paying (v3.9): the UPI button on phones, the QR code on computers, then the UPI reference */
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var APPS = { gpay: IOS ? "gpay://upi/pay?" : "tez://upi/pay?", phonepe: "phonepe://pay?", paytm: "paytmmp://pay?" };
  var payNow = null;
  function drawPay(o) {
    var p = o.pay, box = $("[data-o-pay]", ov);
    payNow = p; box.hidden = !p; if (!p) return;
    $("[data-o-due]", ov).textContent = money(p.amount_minor, p.currency);
    var pt = $("[data-o-part]", ov); pt.hidden = p.count < 2;
    pt.textContent = partName(p.seq, p.count) + " · " + T("Part {n} of {t}").replace("{n}", p.seq).replace("{t}", p.count);
    var ck = $("[data-o-checking]", ov), up = $("[data-o-upi]", ov), off = $("[data-o-upi-off]", ov);
    ck.hidden = !p.checking;
    if (p.checking) ck.textContent = T("Thanks! I’m checking the payment with UPI reference {r}. You’ll get an email when it’s confirmed.").replace("{r}", p.checking.reference);
    up.hidden = !!p.checking || !p.upi; off.hidden = !!p.checking || !!p.upi;
    if (!p.upi || p.checking) return;
    var q = p.upi.query;
    $("[data-o-paylink]", ov).href = "upi://pay?" + q;
    $$("[data-o-app]", ov).forEach(function (a) { a.href = APPS[a.getAttribute("data-o-app")] + q; });
    $("[data-o-qr]", ov).innerHTML = window.TAS_QR ? window.TAS_QR.svg("upi://pay?" + q, T("UPI QR code")) : "";
    $("[data-o-vpa]", ov).textContent = p.upi.id; $("[data-o-payee]", ov).textContent = p.upi.payee; $("[data-o-note]", ov).textContent = p.upi.note;
    var bl = $("[data-o-backups]", ov); bl.textContent = "";
    [p.upi.id].concat(p.upi.backups || []).forEach(function (id) { var li = doc.createElement("li"); li.dir = "ltr"; li.textContent = id; bl.appendChild(li); });
  }
  $("[data-o-copy]", ov).addEventListener("click", function () {
    if (!payNow || !payNow.upi) return;
    var id = payNow.upi.id, t = $("[data-o-copy-t]", ov);
    var done = function () { t.textContent = T("Copied"); sfx("switch"); setTimeout(function () { t.textContent = T("Copy"); }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(id).then(done, function () {});
    else { var r = doc.createRange(); r.selectNodeContents($("[data-o-vpa]", ov)); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); }
  });
  $("[data-o-copy-t]", ov).textContent = T("Copy");
  $("[data-o-ref-form]", ov).addEventListener("submit", function (e) {
    e.preventDefault(); if (busy) return;
    var f = this, inp = f.elements.utr, v = inp.value.replace(/[\s-]/g, "");
    if (!/^\d{12}$/.test(v)) { inp.setAttribute("aria-invalid", "true"); inp.focus(); return note(T(SHOP_ERR.bad_reference), "err"); }
    inp.setAttribute("aria-invalid", "false"); lock(f, true); note(T("Sending…"));
    call("account/order", { ref: orderRef, action: "paid", reference: v }).then(function (j) {
      lock(f, false);
      if (!j.ok) return note(shopError(j), "err");
      inp.value = ""; drawOrder(j.order); note(T("Reference sent. I’ll confirm by email once I see the payment. ✅"), "ok"); sfx("switch");
    });
  });
  twoStep($("[data-o-cancel]", ov), "Cancel this order", "Tap again to cancel", function () {
    var b = $("[data-o-cancel]", ov); b.disabled = true;
    call("account/order", { ref: orderRef, action: "cancel" }).then(function (j) {
      b.disabled = false;
      if (!j.ok) return note(shopError(j), "err");
      note(T("Order cancelled."), "ok"); drawOrder(j.order);
    });
  });

  function emailStep() {
    fCode.hidden = true; fEmail.hidden = !cfg.email; gBtn.hidden = !cfg.google; orEl.hidden = !(cfg.google && cfg.email);
  }
  function signedOut() {
    paintAccount(false);
    if (!cfg.google && !cfg.email) return show("off");
    var back = next || (orderRef ? "/account.html?order=" + orderRef : "");   // Google brings them back to the order they opened
    gBtn.href = "/api/auth/google/start?lang=" + S.lang + (back ? "&next=" + encodeURIComponent(back) : "");
    emailStep();
    if (cfg.email) loadTs(cfg.turnstile_site_key);
    show("out");
  }
  function signedIn(user, admin) {
    paintAccount(true);
    var al = $("[data-admin-link]", box); if (al) al.hidden = !admin;
    if (next) { location.replace(next); return; }   // they came here from another page: send them back
    $("[data-user-name]", box).textContent = user.name || user.email;
    var m = $("[data-user-email]", box); m.textContent = user.email; m.hidden = !user.name;
    if (orderRef) return showOrder(orderRef);
    show("in"); loadOrders(); loadDel();
  }
  /* ---------- "Ask to delete my data" (step 6): the owner deletes it within 30 days */
  var delBox = $("[data-del-box]", box);
  function drawDel(r) {
    var st = $("[data-del-state]", delBox);
    st.hidden = !r; $("[data-del-ask]", delBox).hidden = !!r; $("[data-del-keep]", delBox).hidden = !r;
    if (r) st.textContent = T("You asked me to delete your data on {d}. I’ll do it within 30 days and email you when it’s done.").replace("{d}", day(r.created_at));
  }
  function loadDel() { if (delBox) call("account/deletion").then(function (j) { if (j.ok) drawDel(j.request); }); }
  if (delBox) {
    $("[data-del-ask-t]", delBox).textContent = T("Ask to delete my data");
    twoStep($("[data-del-ask]", delBox), "Ask to delete my data", "Tap again to ask", function () {
      call("account/deletion", { action: "request" }).then(function (j) {
        if (!j.ok) return note(shopError(j), "err");
        drawDel(j.request); note(T("Request sent. I’ll delete your data within 30 days and email you. ✅"), "ok");
      });
    });
    $("[data-del-keep]", delBox).addEventListener("click", function () {
      call("account/deletion", { action: "cancel" }).then(function (j) {
        if (!j.ok) return note(shopError(j), "err");
        drawDel(null); note(T("Request cancelled. Your account stays. ✅"), "ok");
      });
    });
  }
  function boot() {
    call("auth/me").then(function (j) {
      if (!j.ok || !j.signin) { show("off"); if (j.error && j.error.code === "network") note(T(MSG.network), "err"); return; }
      cfg = j.signin;
      if (j.user) signedIn(j.user, j.admin); else signedOut();
    });
  }

  fEmail.addEventListener("submit", function (e) {
    e.preventDefault(); if (busy) return;
    var inp = $('[name="email"]', fEmail), v = inp.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { inp.setAttribute("aria-invalid", "true"); inp.focus(); return note(T(MSG.bad_email), "err"); }
    inp.setAttribute("aria-invalid", "false");
    if (!tsToken) return note(T(MSG.turnstile_missing), "err");
    lock(fEmail, true); note(T("Sending your code…"));
    call("auth/email/start", { email: v, turnstile: tsToken, lang: S.lang }).then(function (j) {
      lock(fEmail, false); resetTs();
      if (!j.ok) return fail(j);
      email = v; fEmail.hidden = true; gBtn.hidden = true; orEl.hidden = true; fCode.hidden = false;
      note(T("Code sent to {email}. Check your inbox, and the spam folder too.").replace("{email}", v), "ok");
      var c = $('[name="code"]', fCode); c.value = ""; c.focus(); sfx("switch");
    });
  });
  fCode.addEventListener("submit", function (e) {
    e.preventDefault(); if (busy) return;
    var c = $('[name="code"]', fCode), v = c.value.replace(/\D/g, "");
    if (v.length !== 6) { c.setAttribute("aria-invalid", "true"); c.focus(); return note(T(MSG.code_invalid), "err"); }
    c.setAttribute("aria-invalid", "false");
    lock(fCode, true); note(T("Signing you in…"));
    call("auth/email/verify", { email: email, code: v, lang: S.lang }).then(function (j) {
      lock(fCode, false);
      if (!j.ok) { fail(j); if (j.error && j.error.code === "too_many_attempts") emailStep(); else c.select(); return; }
      note(T("You are signed in. ✅"), "ok"); sfx("switch"); boot();
    });
  });
  $("[data-code-back]", box).addEventListener("click", function () { note(""); emailStep(); var i = $('[name="email"]', fEmail); if (i) i.focus(); });
  $("[data-signout]", box).addEventListener("click", function () {
    var b = this; b.disabled = true;
    call("auth/logout", {}).then(function () { b.disabled = false; note(T("You are signed out."), "ok"); boot(); });
  });

  var allB = $("[data-signout-all]", box);
  if (allB) {
    $("[data-signout-all-t]", box).textContent = T("Sign out on all devices");
    twoStep(allB, "Sign out on all devices", "Tap again to confirm", function () {
      allB.disabled = true;
      call("auth/logout", { everywhere: true }).then(function (j) { allB.disabled = false; note(T(j.ok ? "You are signed out on all devices." : GEN), j.ok ? "ok" : "err"); boot(); });
    });
  }

  var err = q.get("error");
  if (err) {
    note(T(MSG[err] || GEN), "err");
    try { history.replaceState(null, "", location.pathname + (next ? "?next=" + encodeURIComponent(next) : "")); } catch (e) {}
  }
  boot();
});

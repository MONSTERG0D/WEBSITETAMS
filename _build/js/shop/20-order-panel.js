/* Services: the order panel. One panel, filled for the service that was pressed.
   Signed in: it orders. Signed out: "Next" takes everything to the last step of the order form (name and number, no account),
   or they sign in and come back to the open panel. */
TAS.ready(function () {
  var doc = TAS.doc, $ = TAS.$, $$ = TAS.$$, S = TAS.S, T = TAS.T, ROOT = TAS.ROOT, ss = TAS.ss, sfx = TAS.sfx,
    signedInHint = TAS.signedInHint, CAT = TAS.shop.CAT, inr = TAS.shop.inr, inrRange = TAS.shop.inrRange, estText = TAS.shop.estText,
    basePrice = TAS.shop.basePrice, SHOP_ERR = TAS.shop.SHOP_ERR, shopError = TAS.shop.shopError,
    apiCall = TAS.shop.apiCall, sheet = TAS.shop.sheet;

  var el = $("[data-osheet]"); if (!el || !CAT) return;
  var items = CAT.data.items, sh = sheet(el);
  var form = $("[data-os-form]", el), done = $("[data-os-done]", el), status = $("[data-os-status]", el);
  var tierBox = $("[data-os-tiers]", el), tierList = $("[data-os-tier-list]", el), lenBox = $("[data-os-len]", el), units = $("[data-os-units]", el);
  var total = $("[data-os-total]", el), totalK = $("[data-os-total-k]", el), how = $("[data-os-how]", el), go = $("[data-os-submit]", el), goT = $("[data-os-submit-t]", el), outNote = $("[data-os-out]", el);
  var cur = null, busy = false;

  function val(name) { var i = $('input[name="' + name + '"]:checked', form); return i ? i.value : null; }
  function choice() { return { tier: val("tier"), units: lenBox.hidden ? null : +units.value, timing: val("timing") }; }
  function note(t, cls) { status.className = "form-status" + (cls ? " " + cls : ""); status.textContent = t || ""; }
  function refresh() {
    var it = items[cur], c = choice(), q = CAT.quote(cur, c), tier = null;
    if (it.tiers && c.tier) it.tiers.forEach(function (t) { if (t.id === c.tier) tier = t; });
    var lines = [];
    totalK.textContent = T("Price");
    goT.textContent = T(signedInHint() ? "Send request" : "Next");
    if (q.error) {
      total.textContent = tier ? inrRange(tier.min, tier.max) : basePrice(it);
      lines.push(T(q.error === "tier" ? "Pick a style to see the price." : "Pick when you need it to see the price."));
    } else if (q.instant) {
      total.textContent = inr(q.amount);
      lines.push(T("Fixed price. You can pay as soon as you order."));
      if (signedInHint()) goT.textContent = T("Order — {p}").replace("{p}", inr(q.amount));
    } else if (q.kind === "quote") {
      total.textContent = T("Price after talking");
      lines.push(T("I’ll read your brief and reply with a price."));
    } else {
      totalK.textContent = T("Estimate");
      total.textContent = estText(q.est);
      lines.push(T(c.timing === "week" ? "For 1 week I confirm the price: the base price or up to ×1.5." : c.timing === "flex" ? "We agree on the price and timing together." : "I confirm the final price after reading your brief. You pay only after that."));
    }
    if (it.free) lines.push(T("Your first thumbnail is free (one per account)."));
    how.textContent = lines.join(" ");
    outNote.hidden = signedInHint();
  }
  function fill(id, draft) {
    var it = items[id]; cur = id; draft = draft || {};
    $("[data-os-name]", el).textContent = T(it.name);
    var unitWord = it.unit ? " " + T(CAT.data.unitWords[String(it.unit)]) : "";
    $("[data-os-base]", el).textContent = basePrice(it) + unitWord;
    tierList.textContent = "";
    tierBox.hidden = !it.tiers;
    (it.tiers || []).forEach(function (t) {
      var l = doc.createElement("label"), i = doc.createElement("input"), s = doc.createElement("span");
      l.className = "chip"; i.type = "radio"; i.name = "tier"; i.value = t.id; i.checked = draft.tier === t.id;
      s.textContent = T(t.name) + " · " + inrRange(t.min, t.max); l.appendChild(i); l.appendChild(s); tierList.appendChild(l);
    });
    lenBox.hidden = !it.unit; units.textContent = "";
    if (it.unit) {
      for (var n = 1; n <= CAT.data.unitMax; n++) { var o = doc.createElement("option"); o.value = n; o.textContent = CAT.lengthOf(id, n); units.appendChild(o); }
      var lo = doc.createElement("option"); lo.value = 0; lo.textContent = T("Longer — I’ll explain in the brief"); units.appendChild(lo);
      units.value = draft.units !== undefined && draft.units !== null ? String(draft.units) : "1";
    }
    $$('input[name="timing"]', form).forEach(function (i) { i.checked = draft.timing === i.value; });
    form.elements.brief.value = draft.brief || ""; form.elements.phone.value = draft.phone || "";
    form.elements.brief.removeAttribute("aria-invalid");
    form.hidden = false; done.hidden = true; note(""); busy = false; go.disabled = false;
    refresh();
  }
  function openFor(id, draft) { if (!items[id]) return; fill(id, draft); sh.open(); }
  $$("[data-order]").forEach(function (a) {
    a.setAttribute("aria-haspopup", "dialog");
    a.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); openFor(a.getAttribute("data-order")); });
  });
  $("[data-os-signin]", el).addEventListener("click", function () { toSignIn(); });
  form.addEventListener("change", refresh); form.addEventListener("input", function (e) { if (e.target.name === "brief" || e.target.name === "phone") e.target.removeAttribute("aria-invalid"); });

  function keep() { var c = choice(); ss("tas_os", JSON.stringify({ id: cur, tier: c.tier, units: c.units, timing: c.timing, brief: form.elements.brief.value, phone: form.elements.phone.value })); }
  function toSignIn() { keep(); location.href = ROOT + "account.html?next=" + encodeURIComponent("/services.html?order=" + cur); }
  function toForm() {      // no account: the order form asks for a name and a number, and sends it (js/order/ reads this)
    var c = choice();
    ss("tas_of", JSON.stringify({ v: 4, svc: [cur], when: c.timing, contact: form.elements.phone.value.trim(), details: form.elements.brief.value.trim(), extra: { id: cur, tier: c.tier, units: c.units }, step: 3 }));
    location.href = ROOT + "order.html";
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); if (busy) return;
    var it = items[cur], c = choice(), brief = form.elements.brief.value.trim();
    if (it.tiers && !c.tier) { note(T(SHOP_ERR.bad_tier), "err"); var t = $('input[name="tier"]', form); if (t) t.focus(); return; }
    if (!c.timing) { note(T(SHOP_ERR.bad_timing), "err"); $('input[name="timing"]', form).focus(); return; }
    if (brief.length < 8) { note(T(SHOP_ERR.brief_short), "err"); form.elements.brief.setAttribute("aria-invalid", "true"); form.elements.brief.focus(); return; }
    if (!signedInHint()) return toForm();
    var ph = form.elements.phone, num = TAS.shop.message.plainDigits(ph.value.trim());
    if (num && !TAS.shop.message.isPhone(num)) { note(T(SHOP_ERR.bad_phone), "err"); ph.setAttribute("aria-invalid", "true"); ph.focus(); return; }
    busy = true; go.disabled = true; note(T("Sending…"));
    apiCall("orders", { source: "service", service: cur, tier: c.tier, units: c.units, timing: c.timing, brief: brief, phone: num, lang: S.lang }).then(function (j) {
      busy = false; go.disabled = false;
      if (!j.ok) {
        if (j.error && j.error.code === "signed_out") return toSignIn();
        note(shopError(j), "err");
        if (j.error && j.error.code === "bad_phone") { form.elements.phone.setAttribute("aria-invalid", "true"); form.elements.phone.focus(); }
        return;
      }
      var o = j.order;
      $("[data-os-done-h]", el).textContent = T(o.instant ? "Order {ref} is in." : "Request {ref} is in.").replace("{ref}", o.ref);
      $("[data-os-done-p]", el).textContent = T(o.instant ? "You can pay for it on your account page." : o.free ? "Your first thumbnail is free. I’ll check your brief and confirm by email." : "I’ll email you the price after reading your brief. It’s on your account page too.");
      $("[data-os-see]", el).href = ROOT + "account.html?order=" + encodeURIComponent(o.ref);
      form.hidden = true; done.hidden = false; sfx("switch");
      setTimeout(function () { $("[data-os-see]", el).focus(); }, 30);
    });
  });

  // back from signing in: open the same service with what they had typed
  var want = new URLSearchParams(location.search).get("order");
  if (want && items[want]) {
    var draft = null; try { draft = JSON.parse(ss("tas_os") || "null"); } catch (e) {}
    ss("tas_os", "");
    setTimeout(function () { openFor(want, draft && draft.id === want ? draft : null); }, 250);
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
  }
});

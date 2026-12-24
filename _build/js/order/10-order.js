/* Start a project: three short steps (what, details, you). It goes out through the site's own form (TAS.shop.message),
   on WhatsApp, or into the visitor's account.
   order.html?want=reels          a package, a service or a price group: picks it
   order.html?like=money-follows  a film or model: ticks it and the service beside it
   order.html#feedback            the feedback form lives on Contact now */
TAS.ready(function () {
  var doc = TAS.doc, $ = TAS.$, $$ = TAS.$$, S = TAS.S, T = TAS.T, ROOT = TAS.ROOT, ss = TAS.ss, sfx = TAS.sfx, reduced = TAS.reduced,
    signedInHint = TAS.signedInHint, shop = TAS.shop, M = shop.message, CAT = shop.CAT;
  if (location.hash === "#feedback") { location.replace(ROOT + "contact.html#feedback"); return; }
  var form = $("[data-order]"); if (!form || !CAT) return;
  var items = CAT.data.items, KEEP = "tas_of", f = form.elements;
  var steps = $$("[data-step]", form), tabs = $$("[data-to]", form), at = 1;
  var next = $("[data-next]", form), back = $("[data-back]", form), send = $("[data-m-send]", form), picksEl = $("[data-picks]", form), hint = $("[data-packs-hint]", form);
  var likesBox = $("[data-likes]", form), toAccount = $("[data-send-account]", form), orLine = $("[data-or]", form), done = $("[data-done]");
  var auto = {};          // services ticked by the page, not by hand: they go away again when another package is picked
  var extra = null;       // style and length, chosen in the order panel on Services: { id, tier, units }
  var shut = "";          // why the site's own form can't send, once that is known

  function checked(name) { return $$('input[name="' + name + '"]:checked', form); }
  function one(name) { var i = checked(name)[0]; return i ? i.value : ""; }
  function svcs() { return checked("svc").map(function (i) { return i.value; }); }
  function likes() { return checked("like").map(function (i) { return i.value; }); }
  function words() { return f.details.value.trim(); }
  function box(name, value) { return $$('input[name="' + name + '"]', form).filter(function (i) { return i.value === value; })[0]; }
  function packOf(svc) { var b = box("svc", svc), p = b && b.closest("[data-pk]"); return p ? p.getAttribute("data-pk") : ""; }

  /* ---------- step 1: a package opens, and its first service is ticked for you */
  function openPack(id, tick) {
    $$("[data-pk]", form).forEach(function (p) {
      var on = p.getAttribute("data-pk") === id, body = $("[data-pk-body]", p);
      p.classList.toggle("on", on); body.hidden = !on; if (on) $('input[name="pkg"]', p).checked = true;
      $$('input[name="svc"]', body).forEach(function (i) { if (!on && auto[i.value]) { i.checked = false; delete auto[i.value]; } });
      if (on && tick && id !== "other" && !$('input[name="svc"]:checked', body)) { var first = $('input[name="svc"]', body); first.checked = true; auto[first.value] = 1; }
    });
    hint.hidden = !!id;
  }

  /* ---------- what is picked, in the bar at the bottom and in the summary */
  function svcName(id) {
    if (!extra || extra.id !== id) return shop.itemName(id);
    var len = shop.lengthText(id, extra.units); return shop.itemName(id, extra.tier) + (len ? " · " + len : "");
  }
  function row(dl, k, v) { if (!v) return; var dt = doc.createElement("dt"), dd = doc.createElement("dd"); dt.textContent = T(k); dd.textContent = v; dd.dir = "auto"; dl.appendChild(dt); dl.appendChild(dd); }
  function draw() {
    var ids = svcs(), li = likes(), dl = $("[data-sum]", form), one_ = ids.length ? shop.itemName(ids[0]) : li[0] || "";
    picksEl.textContent = !ids.length && !li.length ? T("Nothing picked yet") : one_ + (ids.length > 1 ? " +" + (ids.length - 1) : "");
    $$("[data-pk]", form).forEach(function (p) { p.classList.toggle("has", !!$('input[name="svc"]:checked', p)); });
    var packs = ids.map(packOf); if (!packs.length) packs = [one("pkg")];
    var show = 0;
    $$(".lk", likesBox).forEach(function (l) {
      var on = $("input", l).checked || l.getAttribute("data-for").split(" ").some(function (p) { return p && packs.indexOf(p) >= 0; });
      l.hidden = !on; if (on) show++;
    });
    likesBox.hidden = !show;
    dl.textContent = "";
    row(dl, "What", ids.map(svcName).join(", ")); row(dl, "Like", li.join(", "));
    row(dl, "When", shop.timingName(one("when"))); row(dl, "Budget", one("budget") ? T(one("budget")) : ""); row(dl, "In your words", words());
  }

  /* ---------- the steps */
  function go(n, quiet) {
    var moved = n !== at; at = n;
    steps.forEach(function (s) { s.hidden = +s.getAttribute("data-step") !== n; });
    tabs.forEach(function (b) { var k = +b.getAttribute("data-to"); if (k === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); b.classList.toggle("done", k < n); });
    back.hidden = n === 1; next.hidden = n === 3; send.hidden = n !== 3 || !!shut; orLine.hidden = !!shut && !signedInHint();
    toAccount.hidden = !signedInHint();
    wire.say(n === 3 ? shut : ""); wire.elsewhere(n === 3 && !!shut);
    if (n === 3) wire.draw();
    if (quiet) return;
    if (moved) { try { history.pushState({ step: n }, ""); } catch (e) {} }
    toTop(n);
  }
  function toTop(n) {
    if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" });
    var h = $('[data-step="' + n + '"] h2', form); if (h) h.focus({ preventScroll: true });
  }
  function hasPick() { return svcs().length || likes().length; }
  function forward(n) {      // may they go on to step n?
    if (n > 1 && !hasPick()) { if (at !== 1) go(1); M.wrong($('input[name="pkg"]', form), M.words("bad_pick")); return; }
    go(n);
  }
  next.addEventListener("click", function () { forward(at + 1); });
  back.addEventListener("click", function () { go(at - 1); });
  tabs.forEach(function (b) { b.addEventListener("click", function () { var n = +b.getAttribute("data-to"); if (n < at) go(n); else if (n > at) forward(n); }); });
  window.addEventListener("popstate", function (e) { if (!form.hidden) { go((e.state && e.state.step) || 1, true); toTop(at); } });

  /* ---------- the same request as plain text, in English, for WhatsApp and email */
  function plainName(id) { var it = items[id], out = it.name; if (extra && extra.id === id) { (it.tiers || []).forEach(function (t) { if (t.id === extra.tier) out += ", " + t.name.toLowerCase(); }); var l = CAT.lengthOf(id, extra.units); if (l) out += ", " + l; else if (extra.units === 0) out += ", longer"; } return out; }
  function extraLine() { return extra && svcs().indexOf(extra.id) >= 0 ? plainName(extra.id) + "\n\n" : ""; }
  function text() {
    var L = ["Hi, I’d like to start a project.", ""], t = CAT.timingOf(one("when"));
    if (svcs().length) L.push("What: " + svcs().map(plainName).join("; "));
    if (likes().length) L.push("Like: " + likes().join(", "));
    if (t) L.push("When: " + t.name);
    if (one("budget")) L.push("Budget: " + one("budget"));
    if (words()) L.push("", words());
    if (f.name.value.trim()) L.push("", f.name.value.trim());
    if (f.contact.value.trim()) L.push(f.contact.value.trim());
    if (S.lang !== "en") L.push("", "(I read the site in " + { de: "German", fr: "French", ja: "Japanese", es: "Spanish", ru: "Russian", ar: "Arabic", zh: "Chinese", ko: "Korean" }[S.lang] + ")");
    return { subject: "New project", text: L.join("\n") };
  }
  function contact() { return M.plainDigits(f.contact.value.trim()); }
  function thanks(line, ref) {
    ss(KEEP, ""); form.hidden = true; done.hidden = false;
    var name = f.name.value.trim();
    $("[data-done-h]", done).textContent = name ? T("Thank you, {name}.").replace("{name}", name) : T("Thank you.");
    $("[data-done-p]", done).textContent = line;
    var see = $("[data-done-order]", done); see.hidden = !ref; if (ref) see.href = ROOT + "account.html?order=" + encodeURIComponent(ref);
    done.scrollIntoView({ block: "center", behavior: "auto" }); $("[data-done-h]", done).focus({ preventScroll: true });
  }

  var wire = M.form(form, {
    kind: "quote",
    check: function () {
      if (!hasPick()) { go(1); return { code: "bad_pick", at: $('input[name="pkg"]', form) }; }
      if (words().length > M.RULES.brief) { go(2); return { code: "message_long", at: f.details, n: M.RULES.brief }; }
      if (at !== 3) { go(at + 1); return { code: "", at: null }; }        // Enter in a field: on to the next step
      if (!f.name.value.trim()) return { code: "bad_name", at: f.name };
      if (!M.isEmail(contact()) && !M.isPhone(contact())) return { code: "bad_contact", at: f.contact };
      return null;
    },
    body: function () {
      return { name: f.name.value.trim(), contact: contact(), services: svcs(), likes: likes().slice(0, 12), budget: one("budget") || undefined, timing: one("when") || undefined, message: extraLine() + words() };
    },
    text: text,
    at: function (code) {
      if (code === "bad_pick") { go(1); return $('input[name="pkg"]', form); }
      if (code === "message_long") { go(2); return f.details; }
      return { bad_name: f.name, bad_contact: f.contact }[code];
    },
    closed: function (why) { shut = why; go(at, true); },
    sent: function () { thanks(T("Safed, the fox from my next game, is bringing it to me. I’ll answer with a price: {contact}. You pay nothing before that.").replace("{contact}", f.contact.value.trim())); }
  });

  /* ---------- into the account (signed-in people): it gets an order number there, and the price and the pay link later */
  toAccount.addEventListener("click", function () {
    if (wire.isBusy() || toAccount.getAttribute("aria-disabled")) return;
    if (!hasPick()) { go(1); return M.wrong($('input[name="pkg"]', form), M.words("bad_pick")); }
    if (words().length > M.RULES.brief) { go(2); return M.wrong(f.details, M.words("message_long", M.RULES.brief)); }
    toAccount.setAttribute("aria-disabled", "true"); wire.say(T("Saving to your account…"));
    shop.apiCall("orders", { source: "form", lang: S.lang, services: svcs(), likes: likes().slice(0, 12), budget: one("budget") || null, timing: one("when") || null, brief: (extraLine() + words()).slice(0, 3000), name: f.name.value.trim(), contact: contact() }).then(function (j) {
      toAccount.removeAttribute("aria-disabled");
      if (j.ok) { sfx("switch"); return thanks(T("Saved to your account as {ref}. I’ll email you the price.").replace("{ref}", j.order.ref), j.order.ref); }
      if (j.error && j.error.code === "signed_out") { location.href = ROOT + "account.html?next=" + encodeURIComponent("/order.html"); return; }     // what was typed is kept in this tab
      wire.say(shop.shopError(j), "err");
    });
  });

  /* ---------- everything stays in this tab: a reload, another language or a look at the prices loses nothing */
  function save() {
    ss(KEEP, JSON.stringify({ v: 4, pkg: one("pkg"), svc: svcs(), auto: Object.keys(auto), like: checked("like").map(function (i) { return i.getAttribute("data-slug"); }), budget: one("budget"), when: one("when"), name: f.name.value, contact: f.contact.value, details: f.details.value, extra: extra, step: at }));
  }
  function load() {
    var d = null; try { d = JSON.parse(ss(KEEP) || "null"); } catch (e) {}
    if (!d || d.v !== 4) return 1;
    (d.svc || []).forEach(function (s) { var b = box("svc", s); if (b) b.checked = true; });
    (d.auto || []).forEach(function (s) { auto[s] = 1; });
    (d.like || []).forEach(function (s) { var b = $('input[data-slug="' + s + '"]', form); if (b) b.checked = true; });
    ["budget", "when"].forEach(function (n) { var b = d[n] && box(n, d[n]); if (b) b.checked = true; });
    ["name", "contact", "details"].forEach(function (n) { if (d[n]) f[n].value = d[n]; });
    extra = d.extra || null;
    if (d.pkg || (d.svc || [])[0]) openPack(d.pkg || packOf(d.svc[0]), false);
    return hasPick() ? Math.min(3, Math.max(1, +d.step || 1)) : 1;
  }

  form.addEventListener("change", function (e) {
    var t = e.target;
    if (t.name === "pkg") { M.right(form); openPack(t.value, true); }
    if (t.name === "svc") { M.right(form); $$('input[name="svc"]', t.closest("[data-pk]")).forEach(function (i) { delete auto[i.value]; }); if (extra && extra.id === t.value) extra = null; }
    draw(); save();
  });
  form.addEventListener("input", function () { draw(); save(); });
  $$("[data-to], [data-next], [data-back]", form).forEach(function (b) { b.addEventListener("click", save); });

  /* ---------- where they come from */
  var start = load(), q = new URLSearchParams(location.search), want = q.get("want"), liked = q.get("like");
  var GROUPS = { video: "reels", "3d": "three-d", web: "websites", design: "other", sim: "other" };
  function pick(svc) { openPack(packOf(svc), false); var b = box("svc", svc); if (b) { b.checked = true; auto[svc] = 1; } start = 1; }
  if (want) { if (items[want]) pick(want); else if ($('[data-pk="' + (GROUPS[want] || want).replace(/[^a-z0-9-]/g, "") + '"]', form)) { openPack(GROUPS[want] || want, true); start = 1; } }
  if (liked) { var li = $('input[data-slug="' + liked.replace(/[^a-z0-9-]/g, "") + '"]', form); if (li) { li.checked = true; pick(li.getAttribute("data-svc")); } }
  if (want || liked) { try { history.replaceState(null, "", location.pathname); } catch (e) {} }
  draw(); go(start, true); save();
});

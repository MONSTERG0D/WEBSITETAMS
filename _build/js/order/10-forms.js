/* Contact: the order form in three steps, and feedback. They go to WhatsApp, Gmail, or the visitor's account. */
TAS.ready(function () {
  var doc = TAS.doc, $ = TAS.$, $$ = TAS.$$, S = TAS.S, T = TAS.T, UI = TAS.UI, ROOT = TAS.ROOT, WA = TAS.WA, MAIL = TAS.MAIL, ss = TAS.ss,
    sfx = TAS.sfx, reduced = TAS.reduced, signedInHint = TAS.signedInHint, apiCall = TAS.shop.apiCall, shopError = TAS.shop.shopError;

  var tabs = $$('.tabs [role="tab"]');
  function selTab(t) {
    tabs.forEach(function (x) { var on = x === t; x.setAttribute("aria-selected", on ? "true" : "false"); x.tabIndex = on ? 0 : -1; var p = doc.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on; });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selTab(t); });
    t.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); var n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]; selTab(n); n.focus(); } });
  });
  if (tabs.length && location.hash === "#feedback") selTab(tabs[1]);

  function vals(form, name) { return $$('input[name="' + name + '"]:checked', form).map(function (i) { return i.value; }); }
  function field(form, name) { var f = $('[name="' + name + '"]', form); return f ? f.value.trim() : ""; }
  function compose(form) {
    var kind = form.getAttribute("data-form"), L = [];
    if (kind === "order") {
      L.push("🧾 NEW ORDER — THE AAMIR SHEIKH", "");
      var svc = vals(form, "svc");
      L.push("📦 Services:"); if (svc.length) svc.forEach(function (s) { L.push("  • " + s); }); else L.push("  • (not picked yet)");
      var like = vals(form, "like"); if (like.length) { L.push("🎬 Like these:"); like.forEach(function (s) { L.push("  • " + s); }); }
      L.push("💰 Budget: " + (vals(form, "budget")[0] || "—"), "⏱️ When: " + (vals(form, "when")[0] || "—"));
    } else {
      var r = +(vals(form, "rating")[0] || 0);
      L.push("⭐ NEW FEEDBACK — THE AAMIR SHEIKH", "", "Rating: " + (r ? "★★★★★".slice(0, r) + "☆☆☆☆☆".slice(0, 5 - r) + " (" + r + "/5)" : "—"));
      var liked = vals(form, "liked"); L.push("👍 Liked: " + (liked.length ? liked.join(", ") : "—"));
    }
    L.push("👤 Name: " + (field(form, "name") || "—"), "📱 Contact: " + (field(form, "contact") || "—"));
    var d = field(form, "details"); if (d) L.push("📝 " + (kind === "order" ? "Details" : "Improve") + ": " + d);
    L.push("", "— sent from theaamirsheikh.com (" + UI[S.ui].name + " interface · " + S.lang.toUpperCase() + ")");
    return L.join("\n");
  }
  $$("form[data-form]").forEach(function (form) {
    var sum = $("[data-summary]", form), status = $(".form-status", form), sendKind = "whatsapp";
    var refresh = function () {
      sum.textContent = compose(form);
      $$(".og[data-group-box]", form).forEach(function (g) { g.classList.toggle("has", !!$("input:checked", g)); });
      var r = +(vals(form, "rating")[0] || 0); $$(".star", form).forEach(function (s, i) { s.classList.toggle("on", i < r); });
    };
    form.addEventListener("change", refresh); form.addEventListener("input", refresh);
    // preselect from ?like=slug or ?want=group
    var q = new URLSearchParams(location.search);
    if (form.getAttribute("data-form") === "order") {
      if (q.get("like")) { var li = $('input[name="like"][data-slug="' + q.get("like") + '"]', form); if (li) li.checked = true; var vi = $('input[data-group="video"]', form); if (vi && /follows|death|drift|chalamet|coca/.test(q.get("like"))) vi.checked = true; }
      if (q.get("want")) {
        var map = { "video-editing": "video", "modeling-3d": "3d", "graphic-design": "design", "frontend": "web", "drawing": "design", "animation": "video", "game-dev": "games", "programming-robotics": "sim", "motion-graphics": "video", "robotics-code": "sim" };
        var g = map[q.get("want")] || q.get("want"), box = $('[data-group-box="' + g + '"]', form);
        if (box) { box.classList.add("has"); setTimeout(function () { box.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); var f = $("input", box); if (f) f.focus({ preventScroll: true }); }, 400); }
      }
    }
    refresh();
    $$("[data-send]", form).forEach(function (b) { b.addEventListener("click", function () { sendKind = b.getAttribute("data-send"); }); });
    /* v3.8: save the order to the visitor's account as a request. Signed out: the picks are kept in this tab
       while they sign in, and come back afterwards. */
    function keepDraft() {
      ss("tas_of", JSON.stringify({ c: $$("input:checked", form).map(function (i) { return [i.name, i.value]; }), f: ["name", "contact", "details"].map(function (n) { return [n, field(form, n)]; }) }));
    }
    function signInFirst() {
      keepDraft();
      status.className = "form-status err"; status.textContent = T("Sign in first. Your picks are kept.") + " ";
      var a = doc.createElement("a"); a.className = "link"; a.href = ROOT + "account.html?next=" + encodeURIComponent("/order.html"); a.textContent = T("Sign in");
      status.appendChild(a); a.focus();
    }
    function toAccount() {
      if (!signedInHint()) return signInFirst();
      var WHEN = { "ASAP": "asap", "1 week": "week", "2–4 weeks": "month", "Flexible": "flex" };
      lock(true); status.textContent = T("Saving to your account…");
      apiCall("orders", {
        source: "form", lang: S.lang,
        services: $$('input[name="svc"]:checked', form).map(function (i) { return i.getAttribute("data-id"); }),
        likes: vals(form, "like"), budget: vals(form, "budget")[0] || null, timing: WHEN[vals(form, "when")[0]] || null,
        brief: field(form, "details"), name: field(form, "name"), contact: field(form, "contact")
      }).then(function (j) {
        if (j.ok) {
          sentLock = true; status.className = "form-status ok";
          status.textContent = T("Saved to your account as {ref}. I’ll email you the price. ✅").replace("{ref}", j.order.ref) + " ";
          var a = doc.createElement("a"); a.className = "link"; a.href = ROOT + "account.html?order=" + encodeURIComponent(j.order.ref); a.textContent = T("See your order");
          status.appendChild(a); sfx("switch"); return;
        }
        lock(false);
        if (j.error && j.error.code === "signed_out") return signInFirst();
        status.className = "form-status err"; status.textContent = shopError(j);
      });
    }
    if (form.getAttribute("data-form") === "order" && ss("tas_of")) {
      try {
        var dr = JSON.parse(ss("tas_of"));
        (dr.c || []).forEach(function (p) { $$('input[name="' + p[0] + '"]', form).forEach(function (i) { if (i.value === p[1]) i.checked = true; }); });
        (dr.f || []).forEach(function (p) { var f = $('[name="' + p[0] + '"]', form); if (f && p[1]) f.value = p[1]; });
        refresh();
        if (signedInHint()) { ss("tas_of_step", "3"); status.className = "form-status ok"; status.textContent = T("Your picks are back. Press “Send to my account” again."); }
      } catch (e) {}
      ss("tas_of", "");
    }
    /* v3.11: the order form in three steps — service, details, review and send. Without JavaScript all three show at once. */
    var wiz = $$("[data-wiz]", form), wizAt = 1, wizBtns = $$("[data-wiz-to]", form);
    function go(n, focus) {
      if (!wiz.length) return;
      wizAt = n;
      wiz.forEach(function (p) { p.hidden = +p.getAttribute("data-wiz") !== n; });
      wizBtns.forEach(function (b) { var k = +b.getAttribute("data-wiz-to"); if (k === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); b.classList.toggle("done", k < n); });
      if (focus) {
        var top = form.getBoundingClientRect().top;
        if (top < 0 || top > window.innerHeight * .5) form.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" });
        var h = $('[data-wiz="' + n + '"] h2', form); if (h) h.focus({ preventScroll: true });
      }
    }
    function wizCheck(n) {   // may the visitor move on to step n?
      if (n >= 2 && !vals(form, "svc").length && !vals(form, "like").length) {
        go(1, true); status.className = "form-status err"; status.textContent = T("Pick at least one thing you want (step 1)."); return false;
      }
      return true;
    }
    if (wiz.length) {
      form.classList.add("wiz-on");
      $$("[data-wiz-next]", form).forEach(function (b) { b.addEventListener("click", function () { if (wizCheck(wizAt + 1)) { status.className = "form-status"; status.textContent = ""; go(wizAt + 1, true); } }); });
      $$("[data-wiz-back]", form).forEach(function (b) { b.addEventListener("click", function () { go(wizAt - 1, true); }); });
      wizBtns.forEach(function (b) { b.addEventListener("click", function () { var n = +b.getAttribute("data-wiz-to"); if (n <= wizAt || wizCheck(n)) go(n, true); }); });
      go(ss("tas_of_step") ? 3 : 1, false); ss("tas_of_step", "");
    }
    /* v3.4: one message per press — the send buttons lock while sending, and after a successful
       send they stay locked until the visitor changes something (so a double tap can't send twice) */
    var busy = false, sentLock = false;
    var lock = function (on) {
      busy = on; form.setAttribute("aria-busy", on ? "true" : "false");
      $$("[data-send]", form).forEach(function (b) { b.disabled = on; });
    };
    form.addEventListener("input", function () { if (sentLock) { sentLock = false; lock(false); } });
    form.addEventListener("change", function () { if (sentLock) { sentLock = false; lock(false); } });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      status.className = "form-status"; status.textContent = "";
      var isOrder = form.getAttribute("data-form") === "order";
      if (isOrder) {
        var bad = null;
        ["name", "contact"].forEach(function (n) { var f = $('[name="' + n + '"]', form); var empty = !f.value.trim(); f.setAttribute("aria-invalid", empty ? "true" : "false"); if (empty && !bad) bad = f; });
        if (!vals(form, "svc").length && !vals(form, "like").length) { go(1, true); status.textContent = T("Pick at least one thing you want (step 1)."); status.classList.add("err"); var c = $('input[name="svc"]', form); if (c) c.focus(); return; }
        if (sendKind === "account") { ["name", "contact"].forEach(function (n) { $('[name="' + n + '"]', form).setAttribute("aria-invalid", "false"); }); return toAccount(); }
        if (bad) { go(2, true); status.textContent = T("Please add your name and a way to reach you."); status.classList.add("err"); bad.focus(); return; }
      } else if (!vals(form, "rating").length && !field(form, "details") && !vals(form, "liked").length) {
        status.textContent = T("Give a rating or write a line first."); status.classList.add("err"); return;
      }
      var msg = compose(form);
      if (sendKind === "whatsapp") {
        lock(true); setTimeout(function () { if (!sentLock) lock(false); }, 2500);
        window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
        status.textContent = T("WhatsApp opened with your message — press send there. ✅"); status.classList.add("ok"); sfx("switch");
        return;
      }
      lock(true); status.textContent = T("Sending to Gmail…");
      fetch("https://formsubmit.co/ajax/" + MAIL, {
        method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ _subject: (isOrder ? "🧾 New order" : "⭐ New feedback") + " — THE AAMIR SHEIKH", _template: "box", _captcha: "false", name: field(form, "name") || "Website visitor", contact: field(form, "contact") || "—", message: msg })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && (j.success === "true" || j.success === true)) { sentLock = true; status.textContent = T("Sent! I’ll get back to you soon. ✅"); status.classList.add("ok"); sfx("switch"); }
        else throw new Error("fail");
      }).catch(function () {
        lock(false); status.innerHTML = "";
        var a = doc.createElement("a"); a.className = "link"; a.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent(isOrder ? "New order — THE AAMIR SHEIKH" : "Feedback — THE AAMIR SHEIKH") + "&body=" + encodeURIComponent(msg);
        a.textContent = T("open your email app instead"); status.append(T("Couldn’t send from the page — "), a, T(" (message is ready)."));
        status.classList.add("err");
      });
    });
  });
});

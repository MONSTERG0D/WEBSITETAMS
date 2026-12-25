/* Writing to me without an account. The order form, the message form and the feedback form share this part;
   each of them only says what it sends (js/order/, js/contact/). Read it as TAS.shop.message.

   The way of a message: GET /api/contact says if the form is open. Cloudflare Turnstile checks that a person is writing
   (it stays out of sight unless it needs a click). POST /api/contact sends it. When one of these is not there, WhatsApp and
   email take over, with the text already typed: nobody ever stands in front of a dead button. */
TAS.ready(function () {
  var doc = TAS.doc, $ = TAS.$, $$ = TAS.$$, S = TAS.S, T = TAS.T, WA = TAS.WA, MAIL = TAS.MAIL, ss = TAS.ss, sfx = TAS.sfx, apiCall = TAS.shop.apiCall;

  /* ---------- what the server insists on (functions/api/contact.js). The page checks the same things first. */
  var RULES = { name: 80, message: [8, 4000], brief: 3000 };
  function isEmail(v) { return v.length >= 6 && v.length <= 254 && /^[^\s@<>"',;:\\()\[\]]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(v); }
  function isPhone(v) { var n = v.replace(/\D/g, "").length; return /^\+?[0-9 ()\-.]+$/.test(v) && n >= 7 && n <= 15; }
  // Arabic and Persian keyboards type ٠١٢ and ۰۱۲: the server and WhatsApp want 012
  function plainDigits(v) { return v.replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/[\u06f0-\u06f9]/g, function (c) { return c.charCodeAt(0) - 0x6f0; }); }

  /* ---------- every refusal, in words that say what to do */
  var WORDS = {
    bad_name: "Please write your name.",
    bad_email: "Please check your email address, so I can answer you.",
    bad_contact: "Please write a phone number or an email address, so I can answer you.",
    bad_pick: "Pick at least one thing you need.",
    bad_rating: "Pick one to five stars.",
    feedback_empty: "Pick some stars or write a line first.",
    message_short: "A little more, please. One full sentence is enough.",
    message_long: "That is too long for this form. Please keep it under {n} characters.",
    turnstile_missing: "Please tick the box below, then press the button again.",
    turnstile_failed: "The “are you human” check didn’t go through. Please press the button once more.",
    rate_limited: "That’s many messages in a short time. Try again in {n} min, or write to me here:",
    unavailable: "Your message didn’t go out, but it isn’t lost. Send it here instead, the text comes along:",
    closed: "The form is taking a break. WhatsApp and email are open, and your text comes along:",
    no_check: "The “are you human” check doesn’t load here. WhatsApp and email work, and your text comes along:",
    network: "You seem to be offline. Your text stays here, so just try again.",
    other: "Something went wrong. Please try again, or write to me here:"
  };
  var AT_FIELD = ["bad_name", "bad_email", "bad_contact", "bad_pick", "bad_rating", "feedback_empty", "message_short", "message_long"];
  function words(code, n) { return T(WORDS[code] || WORDS.other).replace("{n}", n === undefined ? "" : num(n)); }
  function num(n) { try { return n.toLocaleString(S.lang === "en" ? "en-IN" : S.lang); } catch (e) { return String(n); } }

  /* ---------- a line under the field it is about */
  var made = 0;
  function wrong(el, text) {
    var box = el.closest(".fld, .fset") || el.parentNode, p = $(".fld-e", box);
    if (!p) { p = doc.createElement("p"); p.className = "fld-e"; p.id = "fld-e" + (++made); box.appendChild(p); }
    p.textContent = text; p.hidden = false; p.tasFor = el;
    el.setAttribute("aria-describedby", p.id);
    if (!/^(radio|checkbox)$/.test(el.type)) el.setAttribute("aria-invalid", "true");
    el.focus();
  }
  function right(box) {
    $$(".fld-e", box).forEach(function (p) {
      p.hidden = true; if (!p.tasFor) return;
      p.tasFor.removeAttribute("aria-describedby"); p.tasFor.removeAttribute("aria-invalid"); p.tasFor = null;
    });
  }

  /* ---------- is the form open? Asked once per page: { open, key } */
  var asked = null;
  function status() {
    if (!asked) asked = new Promise(function (done) {
      var slow = setTimeout(function () { done({ open: false }); }, 9000);
      apiCall("contact").then(function (j) { clearTimeout(slow); done(j.ok && j.open && j.turnstile_site_key ? { open: true, key: j.turnstile_site_key } : { open: false }); });
    });
    return asked;
  }

  /* ---------- Turnstile, loaded the way the account page does it, but only once someone starts to write */
  var script = null;
  function loadScript() {
    if (window.turnstile) return Promise.resolve();
    if (!script) script = new Promise(function (ok, no) {
      window.tasTs = ok;
      var s = doc.createElement("script"); s.async = true; s.onerror = no; s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=tasTs";
      doc.head.appendChild(s); setTimeout(no, 15000);
    });
    return script;
  }
  function human(host, onAsk) {
    var id = null, token = "", drawn = null, wait = null, errors = 0, broken = false;
    function got(t) { token = t; errors = 0; broken = false; if (wait) { var w = wait; wait = null; clearTimeout(w.timer); w.ok(t); } }
    function lost(why) { token = ""; if (wait) { var w = wait; wait = null; clearTimeout(w.timer); w.no(why); } }
    function draw() {
      if (!drawn) drawn = status().then(function (s) {
        if (!s.open) return Promise.reject();
        return loadScript().then(function () {
          id = window.turnstile.render(host, {
            sitekey: s.key, theme: S.ui === "village" && S.cvd !== "contrast" ? "light" : "dark", language: S.lang === "zh" ? "zh-cn" : S.lang,
            size: window.innerWidth < 350 ? "compact" : "flexible", appearance: "interaction-only", callback: got,
            "before-interactive-callback": function () { host.classList.add("ask"); if (wait) onAsk(); },
            "after-interactive-callback": function () { host.classList.remove("ask"); },
            "expired-callback": function () { token = ""; }, "error-callback": function () { token = ""; if (++errors > 2) { broken = true; lost("failed"); } return true; }
          });
        });
      });
      return drawn;
    }
    return {
      draw: function () { draw().catch(function () {}); },
      token: function () {     // the token, now or as soon as the check is through
        return draw().then(function () {
          if (token) return token;
          if (broken) {         // it failed before: every press is a new try, the form never closes for that
            broken = false; errors = 0;
            if (!host.classList.contains("ask")) { try { window.turnstile.reset(id); } catch (e) {} }
          }
          return new Promise(function (ok, no) { wait = { ok: ok, no: no, timer: setTimeout(function () { lost("late"); }, 60000) }; if (host.classList.contains("ask")) onAsk(); });
        });
      },
      reset: function () { token = ""; if (id !== null) { try { window.turnstile.reset(id); } catch (e) {} } }
    };
  }

  /* ---------- one form
     Its parts:  [data-m-send] the button · [data-m-note] the line that says what happens · [data-m-check] the place for Turnstile
                 [data-m-else] WhatsApp and email, hidden until they are needed
     o.kind      "message", "quote" or "feedback"
     o.check()   the first thing that is missing, as { code, at: element, n }, or null
     o.body()    the fields for the server
     o.text()    the same as { subject, text }, for WhatsApp and email
     o.at(code)  the field a refusal of the server belongs to ("bad_name" and so on)
     o.sent(b)   it is sent: show the thank-you
     o.closed(t) the form can't send now, t says why (optional; without it the line and the two links show at once) */
  function form(el, o) {
    var send = $("[data-m-send]", el), note = $("[data-m-note]", el), other = $("[data-m-else]", el), busy = false, shut = false;
    var check = human($("[data-m-check]", el), function () { say(T("One click left: tick the box below.")); });
    function say(text, cls) { note.className = "form-status" + (cls ? " " + cls : ""); note.textContent = text || ""; }
    function lock(on) { busy = on; el.setAttribute("aria-busy", on ? "true" : "false"); if (on) send.setAttribute("aria-disabled", "true"); else send.removeAttribute("aria-disabled"); }
    function elsewhere(on) { if (other) other.hidden = !on; }
    function refuse(code, at, n) {
      say("");
      if (at) wrong(at, words(code, n)); else say(words(code, n), "err");
    }
    function close(code) {
      shut = true; lock(false); send.hidden = true; say("");
      if (o.closed) o.closed(words(code)); else { say(words(code)); elsewhere(true); }
    }
    // the links take the text along at the moment they are pressed
    $$("[data-m-wa], [data-m-mail]", el).forEach(function (a) {
      a.addEventListener("click", function () { var t = o.text(); a.href = a.hasAttribute("data-m-wa") ? waLink(t.text) : mailLink(t.subject, t.text); });
    });
    el.addEventListener("focusin", function () { check.draw(); });
    el.addEventListener("input", function (e) { var box = e.target.closest(".fld, .fset"); if (box) right(box); });
    el.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy || shut) return;
      right(el); elsewhere(false);
      var bad = o.check(); if (bad) return bad.code ? refuse(bad.code, bad.at, bad.n) : undefined;
      lock(true); say(T("Sending…"));
      status().then(function (s) {
        if (!s.open) return close("closed");
        return check.token().then(function (token) {
          say(T("Sending…"));
          var b = o.body(); b.kind = o.kind; b.turnstile = token; b.lang = S.lang; b.company = trap(el);
          return apiCall("contact", b).then(function (j) {
            if (j.ok) { sfx("switch"); o.sent(b); lock(false); say(""); check.reset(); return; }
            var code = (j.error && j.error.code) || "other";
            lock(false);
            if (AT_FIELD.indexOf(code) >= 0) return refuse(code, o.at(code), code === "message_long" ? RULES.message[1] : undefined);   // the check is still good
            check.reset();
            if (code === "not_configured") return close("closed");
            refuse(code, null, Math.max(1, Math.ceil((j.retry_after || 60) / 60)));
            elsewhere(["turnstile_missing", "turnstile_failed", "network"].indexOf(code) < 0);
          });
        }, function (why) {
          if (why === "late") { lock(false); refuse("turnstile_missing"); }
          else if (why === "failed") { lock(false); refuse("turnstile_failed"); elsewhere(true); }   // the button stays, WhatsApp and email stand beside it
          else close("no_check");
        });
      });
    });
    status().then(function (s) { if (!s.open && !busy) close("closed"); });
    return { say: say, elsewhere: elsewhere, draw: check.draw, isShut: function () { return shut; }, isBusy: function () { return busy; } };
  }

  /* The field for bots. People never see it. A browser that fills in "company" by itself is not a bot. */
  function trap(el) {
    var i = el.elements.company, auto = false; if (!i) return "";
    [":autofill", ":-webkit-autofill"].forEach(function (s) { try { auto = auto || i.matches(s); } catch (e) {} });
    return auto ? "" : i.value;
  }

  /* ---------- WhatsApp and email with the text filled in (very long texts are cut: links have a limit) */
  function cut(t, n) { return t.length > n ? t.slice(0, n) + "…" : t; }
  function waLink(text) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(cut(text, 3000)); }
  function mailLink(subject, text) { return "mailto:" + MAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(cut(text, 1800).replace(/\n/g, "\r\n")); }

  /* ---------- what was typed stays in this tab, for a reload, a change of language or a look at another page */
  function keep(el, key, names) {
    var old = null; try { old = JSON.parse(ss(key) || "null"); } catch (e) {}
    if (old) names.forEach(function (n) { if (old[n] && !el.elements[n].value) el.elements[n].value = old[n]; });
    el.addEventListener("input", function () { var d = {}; names.forEach(function (n) { d[n] = el.elements[n].value; }); ss(key, JSON.stringify(d)); });
  }

  TAS.shop.message = { form: form, wrong: wrong, right: right, words: words, isEmail: isEmail, isPhone: isPhone, plainDigits: plainDigits, RULES: RULES, waLink: waLink, mailLink: mailLink, keep: keep };
});

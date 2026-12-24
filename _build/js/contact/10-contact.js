/* Contact: the message form, and the feedback form under it. Sending, the "are you human" check and every refusal are in TAS.shop.message. */
TAS.ready(function () {
  var $ = TAS.$, $$ = TAS.$$, T = TAS.T, ss = TAS.ss, M = TAS.shop.message;
  function thank(form, done) { form.hidden = true; done.hidden = false; var h = $("[data-done-h]", done); done.scrollIntoView({ block: "center", behavior: "auto" }); h.focus({ preventScroll: true }); }

  /* ---------- a message */
  var form = $("[data-message]");
  if (form) (function () {
    var f = form.elements, done = $("[data-done]", $("[data-message-box]")), v = function (n) { return f[n].value.trim(); };
    M.keep(form, "tas_msg", ["name", "email", "message"]);
    M.form(form, {
      kind: "message",
      check: function () {
        if (!v("name")) return { code: "bad_name", at: f.name };
        if (!M.isEmail(v("email"))) return { code: "bad_email", at: f.email };
        if (v("message").length < M.RULES.message[0]) return { code: "message_short", at: f.message };
        if (v("message").length > M.RULES.message[1]) return { code: "message_long", at: f.message, n: M.RULES.message[1] };
        return null;
      },
      body: function () { return { name: v("name"), email: v("email"), message: v("message") }; },
      text: function () { return { subject: "Hello from your website", text: [v("message"), "", v("name"), v("email")].join("\n").trim() }; },
      at: function (code) { return { bad_name: f.name, bad_email: f.email, message_short: f.message, message_long: f.message }[code]; },
      sent: function (b) {
        ss("tas_msg", "");
        $("[data-done-h]", done).textContent = T("Thank you, {name}.").replace("{name}", b.name);
        $("[data-done-p]", done).textContent = T("Safed, the fox from my next game, is bringing it to me. I’ll answer at {email}.").replace("{email}", b.email);
        thank(form, done);
      }
    });
    $("[data-again]", done).addEventListener("click", function () { f.message.value = ""; done.hidden = true; form.hidden = false; f.message.focus(); });
  })();

  /* ---------- feedback */
  var fb = $("[data-feedback]"), box = $("[data-feedback-box]");
  if (fb) (function () {
    var f = fb.elements, stars = $$('input[name="rating"]', fb), rating = function () { return stars.reduce(function (r, i) { return i.checked ? +i.value : r; }, 0); };
    var liked = function () { return $$('input[name="liked"]:checked', fb).map(function (i) { return i.value; }); };
    fb.addEventListener("change", function () { var r = rating(); $$(".star", fb).forEach(function (s, i) { s.classList.toggle("on", i < r); }); });
    M.form(fb, {
      kind: "feedback",
      check: function () {
        var m = f.message.value.trim();
        if (!rating() && !m && !liked().length) return { code: "feedback_empty", at: stars[0] };
        return m.length > M.RULES.message[1] ? { code: "message_long", at: f.message, n: M.RULES.message[1] } : null;
      },
      body: function () { return { rating: rating() || undefined, liked: liked(), message: f.message.value.trim() }; },
      text: function () { return { subject: "Feedback", text: ["Feedback", rating() ? rating() + " of 5 stars" : "", liked().length ? "Liked: " + liked().join(", ") : "", f.message.value.trim()].filter(Boolean).join("\n") }; },
      at: function (code) { return { bad_rating: stars[0], feedback_empty: stars[0], message_long: f.message }[code]; },
      sent: function () { thank(fb, $("[data-done]", box)); }
    });
    var land = function () { if (location.hash === "#feedback") { box.open = true; box.scrollIntoView({ block: "start", behavior: "auto" }); } };
    land(); window.addEventListener("hashchange", land);
  })();
});

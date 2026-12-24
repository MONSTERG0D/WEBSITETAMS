/* The settings panel (S), and reading the page aloud. */
var panel = $("#panel"), panelLast = null;
function syncPanel() {
  if (!panel) return;
  $$('input[name="ui"]', panel).forEach(function (i) { i.checked = i.value === S.ui; });
  $$('input[name="track"]', panel).forEach(function (i) { i.checked = i.value === (S.link ? S.ui : S.track); i.disabled = !!S.link; });
  var tk = $("[data-tracks]", panel); if (tk) tk.style.opacity = S.link ? .5 : 1;
  var f = function (n) { return $('input[name="' + n + '"]', panel); };
  f("link").checked = !!S.link; f("sfx").checked = !!S.sfx; f("amb").checked = !!S.amb; f("vol").value = S.vol;
  f("motion").checked = S.motion === "reduce"; f("links").checked = !!S.links; if (f("idle")) f("idle").checked = S.idle !== false; if (f("intro")) f("intro").checked = S.intro !== false; if (f("auto")) f("auto").checked = !S.uiPicked;
  f("bright").value = S.bright; $("#bright-v").textContent = S.bright + "%";
  f("text").value = S.text; $("#text-v").textContent = S.text + "%";
  $$('input[name="cvd"]', panel).forEach(function (i) { i.checked = i.value === (S.cvd || "none"); });
  $$('input[name="lang"]', panel).forEach(function (i) { i.checked = i.value === S.lang; });
}
function trap(box, e) {
  if (e.key !== "Tab") return;
  var f = $$("a[href], button:not([disabled]), input:not([disabled]), textarea, select", box).filter(function (x) { return x.offsetParent !== null || x.type === "radio" || x.type === "checkbox" || x.type === "range"; });
  if (!f.length) return; var a = f[0], z = f[f.length - 1];
  if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); }
}
function openPanel() {
  if (!panel) return; closePause(true);
  panelLast = doc.activeElement; panel.classList.add("open"); panel.setAttribute("aria-hidden", "false");
  $$("[data-panel-open]").forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
  root.style.overflow = "hidden"; syncPanel(); sfx("open");
  setTimeout(function () { var c = $("[data-panel-close]", panel); if (c) c.focus(); }, 60);
}
function panelOpen() { return !!panel && panel.classList.contains("open"); }
function closePanel() {
  if (!panelOpen()) return;
  panel.classList.remove("open"); panel.setAttribute("aria-hidden", "true");
  $$("[data-panel-open]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  root.style.overflow = ""; sfx("close"); if (panelLast && panelLast.focus) panelLast.focus();
}
$$("[data-panel-open]").forEach(function (b) { b.addEventListener("click", openPanel); });
if (panel) {
  panel.addEventListener("click", function (e) { if (e.target === panel || e.target.closest("[data-panel-close]")) closePanel(); });
  panel.addEventListener("keydown", function (e) { trap($(".panel-card", panel), e); });
  panel.addEventListener("change", function (e) {
    var t = e.target, n = t.name;
    if (n === "lang") setLang(t.value);
    else if (n === "ui") setUI(t.value);
    else if (n === "track") setTrack(t.value);
    else if (n === "auto") { S.uiPicked = !t.checked; save(); if (t.checked) setUI(timeUI(), false, true); syncPanel(); }
    else if (n === "link") { S.link = t.checked; if (S.link) S.track = S.ui; save(); syncPanel(); if (playing) playMusic(); announce(S.link ? T("Music now follows the interface") : T("Music and interface are now separate")); }
    else if (n === "sfx") { S.sfx = t.checked; save(); if (S.sfx) sfx("click"); }
    else if (n === "amb") { S.amb = t.checked; save(); if (S.amb) { unlock(); startAmb(); } else stopAmb(); }
    else if (n === "cvd") { S.cvd = t.value; save(); applyVisual(); announce(t.parentNode.textContent.trim()); }
    else if (n === "motion") { S.motion = t.checked ? "reduce" : ""; save(); applyVisual(); }
    else if (n === "links") { S.links = t.checked; save(); applyVisual(); }
    else if (n === "idle") { S.idle = t.checked; save(); }
    else if (n === "intro") { S.intro = t.checked; save(); }
  });
  panel.addEventListener("input", function (e) {
    var t = e.target, n = t.name;
    if (n === "vol") { S.vol = +t.value; save(); duck(1, .1); }
    else if (n === "bright") { S.bright = +t.value; save(); applyVisual(); }
    else if (n === "text") { S.text = +t.value; save(); applyVisual(); }
  });
  var reset = $("[data-reset]", panel);
  if (reset) reset.addEventListener("click", function () { var keep = { music: S.music }; Object.keys(S).forEach(function (k) { delete S[k]; }); Object.keys(DEF).forEach(function (k) { S[k] = DEF[k]; }); S.music = keep.music; save(); applyVisual(); if (playing) playMusic(); announce(T("Settings reset")); });
}
$$("[data-music-toggle]").forEach(function (b) { b.addEventListener("click", function () { unlock(); toggleMusic(); }); });

/* read aloud (Web Speech API) */
var reading = false;
$$("[data-read]").forEach(function (b) {
  if (!("speechSynthesis" in window)) { b.hidden = true; return; }
  b.addEventListener("click", function () {
    var lbl = $("[data-read-label]", b);
    if (reading) { speechSynthesis.cancel(); reading = false; if (lbl) lbl.textContent = T("Read this page aloud"); return; }
    var main = $("main"), clone = main.cloneNode(true);
    $$('[aria-hidden="true"], script, style, video, .sr', clone).forEach(function (n) { n.remove(); });
    var text = clone.innerText || clone.textContent;
    text = text.replace(/\s+/g, " ").trim().slice(0, 12000);
    var chunks = text.match(/[^.!?]+[.!?]*/g) || [text];
    reading = true; if (lbl) lbl.textContent = T("Stop reading");
    duck(.25, .4);
    chunks.forEach(function (c, i) {
      var u = new SpeechSynthesisUtterance(c); u.lang = { en: "en-IN", de: "de-DE", fr: "fr-FR", ja: "ja-JP", es: "es-ES", ru: "ru-RU", ar: "ar-SA", zh: "zh-CN", ko: "ko-KR" }[S.lang]; u.rate = 1;
      if (i === chunks.length - 1) u.onend = function () { reading = false; if (lbl) lbl.textContent = T("Read this page aloud"); duck(1, .6); };
      speechSynthesis.speak(u);
    });
  });
});

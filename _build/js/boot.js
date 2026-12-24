/* Runs before the page is drawn: the visitor's look, language and reading settings, so nothing flashes.
   It is its own file (not written into the page) so that the site can refuse every script inside a page.
   The build puts the language file versions in place of I18V. */
(function () {
  var d = document.documentElement, me = document.currentScript, s = {};
  try { s = JSON.parse(localStorage.getItem("tas") || "{}") || {}; } catch (e) {}
  window.TAS_ROOT = (me && me.getAttribute("data-root")) || "";
  window.TAS_I18V = {}/*I18V*/;
  var ui = s.uiPicked && /^(riot|noir|village)$/.test(s.ui) ? s.ui : "noir";
  d.setAttribute("data-ui", ui);
  if (/^(protan|deutan|tritan|mono|contrast)$/.test(s.cvd)) d.setAttribute("data-cvd", s.cvd);
  if (s.motion === "reduce") d.setAttribute("data-motion", "reduce");
  if (s.links) d.setAttribute("data-links", "1");
  var lang = window.TAS_I18V[s.lang] ? s.lang : "en";
  d.setAttribute("lang", lang); d.setAttribute("data-lang", lang);
  if (lang === "ar") d.setAttribute("dir", "rtl");
  if (+s.text >= 85 && +s.text <= 150 && +s.text !== 100) d.style.fontSize = +s.text + "%";
  if (+s.text >= 115) d.setAttribute("data-big", "");
  if (+s.bright >= 50 && +s.bright <= 130 && +s.bright !== 100) d.style.setProperty("--bright", s.bright / 100);
  if (lang !== "en") {   // fetch the words while the page is still being read
    var k = document.createElement("link"); k.rel = "preload"; k.as = "script";
    k.href = window.TAS_ROOT + "assets/js/i18n/" + lang + ".js?v=" + window.TAS_I18V[lang];
    document.head.appendChild(k);
  }
})();

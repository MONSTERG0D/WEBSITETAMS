/* THE AAMIR SHEIKH: the script every page loads. Vanilla JS, no framework.
   Interfaces (Riot, Noir, Village), music and sounds, settings, menu, player, reveals. Each page's own script is a separate
   small file that waits for this one: TAS.ready(function () { ... }). */
(function () {
  "use strict";
  var waiting = [], booted = false;
  function runPart(fn) { try { fn(); } catch (e) { setTimeout(function () { throw e; }, 0); } }   // one page part failing never stops the others
  var TAS = window.TAS = { ready: function (fn) { if (booted) runPart(fn); else waiting.push(fn); } };

  function run() {
/* PARTS */
    booted = true; waiting.splice(0).forEach(runPart);
  }

  /* Every language has its own small file (assets/js/i18n/xx.js). The page head starts fetching the visitor's one early;
     the site starts once it is in, so the page is translated in one go. */
  (function (then) {
    var l = document.documentElement.getAttribute("data-lang"), v = window.TAS_I18V || {};
    if (l && l !== "en" && v[l] && !(window.TAS_I18N && window.TAS_I18N[l])) {
      var s = document.createElement("script"), done = false, go = function () { if (!done) { done = true; then(); } };
      s.src = (window.TAS_ROOT || "") + "assets/js/i18n/" + l + ".js?v=" + v[l];
      s.onload = s.onerror = go; setTimeout(go, 8000);           // never leave the site dead if the file is slow
      document.head.appendChild(s);
    } else then();
  })(run);
})();

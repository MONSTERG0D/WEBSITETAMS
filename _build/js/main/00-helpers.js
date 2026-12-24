/* Short names and small helpers. */
var doc = document, root = doc.documentElement, ROOT = window.TAS_ROOT || "";
root.classList.remove("no-js"); root.classList.add("js");
var sysReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
function $(s, c) { return (c || doc).querySelector(s); }
function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
function announce(t) { var a = $("#announce"); if (a) { a.textContent = ""; setTimeout(function () { a.textContent = t; }, 40); } }
/* Android's Back closes what lies on top (film, picture, menu, settings, order panel) instead of leaving the page, where the browser
   can do that. Call var letGo = backCloses(close) when something opens, and letGo() when it is closed in any other way. */
function backCloses(close) {
  var w = null; try { w = new window.CloseWatcher(); } catch (e) { return function () {}; }
  w.onclose = function () { w = null; close(); };
  return function () { if (w) { w.onclose = null; w.destroy(); w = null; } };
}
var WA = "918082285886", MAIL = "ak4418561@gmail.com";

/* Messages between the parts and the page files: TAS.on("interface", fn).
   "interface"   the visitor changed the interface (Riot, Noir, Village)
   "start"       the page is on show: the intro is over, or there was none (home page only)
   "skip-intro"  Esc was pressed while the intro is open
   "film"        a film the browser first refused is there now, fetched whole (60-previews.js) */
var heard = {};
function on(name, fn) { (heard[name] = heard[name] || []).push(fn); }
function emit(name) { (heard[name] || []).forEach(function (fn) { fn(); }); }

/* The nine languages: T("English text") gives the visitor's language. The text of the page itself is swapped once, here. */
var LANG = { en: "English", de: "Deutsch", fr: "Français", ja: "日本語", es: "Español", ru: "Русский", ar: "العربية", zh: "中文", ko: "한국어" };
if (!LANG[S.lang]) S.lang = "en";
var DICT = S.lang !== "en" ? (window.TAS_I18N || {})[S.lang] || null : null;
function T(s) { return DICT && DICT[s] !== undefined ? DICT[s] : s; }
function translatePage() {
  if (!DICT) return;
  $$("h1, h2, p.pull").forEach(function (el) { var k = "html:" + el.innerHTML.replace(/\s+/g, " ").trim(); if (DICT[k] !== undefined) el.innerHTML = DICT[k]; });
  var w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var pa = n.parentNode; if (!pa || /^(SCRIPT|STYLE|TEXTAREA)$/.test(pa.nodeName) || (pa.closest && pa.closest("svg, [data-no-i18n], [lang]:not(html)"))) return 2; return n.nodeValue.trim() ? 1 : 2; } });
  var nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach(function (n) { var raw = n.nodeValue, k = raw.replace(/\s+/g, " ").trim(); if (DICT[k] !== undefined) n.nodeValue = raw.match(/^\s*/)[0] + DICT[k] + raw.match(/\s*$/)[0]; });
  if (S.lang === "ar") {      // "90 Day Progress" would read "Day Progress 90", and "This Is My…" "…This Is My". An invisible mark keeps them left to right
    w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { var n = w.currentNode, v = n.nodeValue; if (/^\s*\d+ [A-Za-z]/.test(v)) n.nodeValue = "\u200e" + v; else if (/^[A-Z][^\u0600-\u06ff]*[…*]$/.test(v)) n.nodeValue = v + "\u200e"; }
  }
  ["aria-label", "placeholder", "alt"].forEach(function (a) { $$("[" + a + "]").forEach(function (el) { if (el.closest("[lang]:not(html)")) return; var v = el.getAttribute(a); if (DICT[v] !== undefined) el.setAttribute(a, DICT[v]); }); });
  var parts = doc.title.split(" — "); if (DICT[parts[0]] !== undefined) { parts[0] = DICT[parts[0]]; doc.title = parts.join(" — "); }
}
var XF = { ja: "Dela+Gothic+One&family=Noto+Sans+JP:wght@400;700&family=Shippori+Mincho:wght@500;700", ru: "Oswald:wght@500;700&family=Manrope:wght@400;600;700&family=Playfair+Display:ital@0;1&family=Caveat:wght@600", ar: "Cairo:wght@400;600;800&family=Amiri:ital@0;1&family=Reem+Kufi:wght@600", zh: "Noto+Sans+SC:wght@400;700&family=Noto+Serif+SC:wght@500;700&family=ZCOOL+QingKe+HuangYou", ko: "Noto+Sans+KR:wght@400;700&family=Nanum+Myeongjo:wght@700&family=Black+Han+Sans" };
if (XF[S.lang]) { var jf = doc.createElement("link"); jf.rel = "stylesheet"; jf.href = "https://fonts.googleapis.com/css2?family=" + XF[S.lang] + "&display=swap"; doc.head.appendChild(jf); }
try { translatePage(); } catch (e) {}
root.classList.add("i18n-done");
function setLang(l) { if (!LANG[l] || l === S.lang) return; S.lang = l; save(); location.reload(); }
(function langMenu() {
  var btn = $(".lang-btn"), menu = $("#lang-menu"); if (!btn || !menu) return;
  var code = $("[data-lang-code]", btn); if (code) code.textContent = S.lang.toUpperCase();
  btn.setAttribute("aria-label", T("Language: ").replace(/:\s*$/, "") + ": " + LANG[S.lang]);
  var items = $$("[data-set-lang]", menu);
  items.forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-set-lang") === S.lang ? "true" : "false"); });
  var open = function (focusFirst) { menu.hidden = false; btn.setAttribute("aria-expanded", "true"); var cur = $('[aria-checked="true"]', menu) || items[0]; if (focusFirst) cur.focus(); };
  var close = function (refocus) { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); if (refocus) btn.focus(); };
  btn.addEventListener("click", function () { menu.hidden ? open(true) : close(); });
  btn.addEventListener("keydown", function (e) { if (e.key === "ArrowDown") { e.preventDefault(); open(true); } });
  menu.addEventListener("keydown", function (e) {
    var i = items.indexOf(doc.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === "Tab") close();
  });
  items.forEach(function (b) { b.addEventListener("click", function () { setLang(b.getAttribute("data-set-lang")); close(true); }); });
  doc.addEventListener("click", function (e) { if (!menu.hidden && !e.target.closest(".lang")) close(); });
})();

/* The menu (Esc, or the button in the header). */
var pause = $("#pause"), lastFocus = null, menuBack = null;
function openPause() {
  if (!pause || menuOpen()) return; lastFocus = doc.activeElement; menuBack = backCloses(closePause);
  pause.classList.add("open"); pause.setAttribute("aria-hidden", "false");
  $$(".menu-btn").forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
  root.style.overflow = "hidden"; sfx("open");
  var first = $(".pause-list a, .pause-list button", pause); if (first) setTimeout(function () { first.focus(); }, 60);
}
function menuOpen() { return !!pause && pause.classList.contains("open"); }
function closePause(silent) {
  if (!menuOpen()) return; menuBack();
  pause.classList.remove("open"); pause.setAttribute("aria-hidden", "true");
  $$(".menu-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  root.style.overflow = ""; if (!silent) { sfx("close"); if (lastFocus) lastFocus.focus(); }
}
$$(".menu-btn").forEach(function (b) { b.addEventListener("click", openPause); });
if (pause) {
  pause.addEventListener("click", function (e) { if (e.target === pause && e.detail < 2 || e.target.closest("[data-resume]")) closePause(); });
  pause.addEventListener("keydown", function (e) {
    var items = $$(".pause-list a, .pause-list button", pause);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); var i = items.indexOf(doc.activeElement);
      items[e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length].focus(); sfx("hover");
    } else trap($(".pause-card", pause), e);
  });
}

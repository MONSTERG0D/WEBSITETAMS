/* Esc closes the top layer or opens the menu; S settings, M music, 1 2 3 interfaces. */
var introBox = $("#intro");   // home only; its script is in home/
function introOpen() { return !!introBox && !introBox.hidden; }
doc.addEventListener("keydown", function (e) {
  var tag = (doc.activeElement && doc.activeElement.tagName) || "";
  if (e.key === "Escape") {
    if (introOpen()) return emit("skip-intro");
    if (playerOpen()) return closePlayer();
    var sheetOpen = $(".osheet.open, .adm-drawer.open");
    if (sheetOpen) { sheetOpen.dispatchEvent(new Event("tas:close")); return; }
    if (panelOpen()) return closePanel();
    if (menuOpen()) return closePause();
    return openPause();
  }
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.metaKey || e.ctrlKey || e.altKey) return;
  if ($(".osheet.open, .adm-drawer.open")) return;
  if (e.key === "s" || e.key === "S") { e.preventDefault(); panelOpen() ? closePanel() : openPanel(); }
  else if (e.key === "m" || e.key === "M") { unlock(); toggleMusic(); }
  else if (e.key === "1" || e.key === "2" || e.key === "3") { if (!e.target.closest("form")) setUI(["riot", "noir", "village"][+e.key - 1]); }
});

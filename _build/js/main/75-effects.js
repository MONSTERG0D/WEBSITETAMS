/* Small effects on every page: the soft light behind the pointer (Noir), a cut or a leaf where you click (Riot, Village),
   and the ink on a pressed button. Nothing here carries information; all of it stops with "Reduce motion". */
/* Riot (v3.11): reaching S or above on a style meter flashes the screen edges crimson, once per new letter */
function devilTrigger() {
  if (reduced() || root.getAttribute("data-ui") !== "riot" || root.getAttribute("data-cvd") === "contrast") return;
  var f = $(".dt-fx");
  if (!f) { f = doc.createElement("div"); f.className = "dt-fx"; f.setAttribute("aria-hidden", "true"); doc.body.appendChild(f); }
  f.classList.remove("on"); void f.offsetWidth; f.classList.add("on");
}

(function cursorFx() {
  if (!canHover) return;
  var spot = doc.createElement("div"); spot.className = "fx-spot"; spot.setAttribute("aria-hidden", "true"); doc.body.appendChild(spot);
  var sx = 0, sy = 0, tx = 0, ty = 0, raf = null;
  function loop() { sx += (tx - sx) * .14; sy += (ty - sy) * .14; spot.style.transform = "translate(" + sx + "px," + sy + "px)"; raf = (Math.abs(tx - sx) + Math.abs(ty - sy) > .5) ? requestAnimationFrame(loop) : null; }
  window.addEventListener("mousemove", function (e) { if (S.ui !== "noir" || reduced()) return; tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); }, { passive: true });
  doc.addEventListener("pointerdown", function (e) {
    if (S.ui === "noir" || reduced() || e.pointerType !== "mouse" || S.cvd === "contrast") return;
    var el = doc.createElement("i"); el.setAttribute("aria-hidden", "true"); el.style.left = e.clientX + "px"; el.style.top = e.clientY + "px";
    if (S.ui === "riot") { el.className = "fx-slash"; el.style.setProperty("--r", (-35 + Math.random() * 20) + "deg"); }
    else { el.className = "fx-leaf"; el.style.setProperty("--dx", (Math.random() * 80 - 40) + "px"); }
    doc.body.appendChild(el); setTimeout(function () { el.remove(); }, 1200);
  }, { passive: true });
})();

doc.addEventListener("pointerdown", function (e) {
  var b = e.target.closest && e.target.closest(".btn"); if (!b || reduced()) return;
  var r = b.getBoundingClientRect(), k = doc.createElement("span"); k.className = "fx-ink"; k.setAttribute("aria-hidden", "true");
  k.style.left = (e.clientX - r.left) + "px"; k.style.top = (e.clientY - r.top) + "px"; b.appendChild(k); setTimeout(function () { k.remove(); }, 650);
}, { passive: true });

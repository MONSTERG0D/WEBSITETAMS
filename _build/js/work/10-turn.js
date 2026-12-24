/* Models you can turn by hand, and Safed, who runs along as you scroll. */
TAS.ready(function () {
  var $ = TAS.$, $$ = TAS.$$, reduced = TAS.reduced;

  /* A film of one full turn. Drag it, or use the slider below it (arrow keys work). Left alone, it goes on turning by itself.
     It is fetched whole (TAS.wholeFilm says why), a little before it comes into view, or when somebody takes hold of it. */
  $$("[data-turn]").forEach(function (fig) {
    var m = $(".tile-media", fig), v = $("video", m), bar = $("input", fig), file = v.dataset.src, FPS = 24, N = 120, at = 0, want = null, from = null, idle = null;
    bar.parentNode.hidden = false; fig.classList.add("can-turn"); v.removeAttribute("data-src");
    function fetchFilm() { if (!file) return; var f = file; file = ""; v.preload = "auto"; TAS.wholeFilm(v, f).catch(function () { file = f; }); }
    if ("IntersectionObserver" in window) { var near = new IntersectionObserver(function (es) { if (!es[0].isIntersecting || TAS.calm()) return; near.disconnect(); fetchFilm(); }, { rootMargin: "150px 0px" }); near.observe(m); }
    function seek() { if (want === null || v.seeking || v.readyState < 1) return; var t = want; want = null; v.currentTime = t; }
    function show(f) { at = ((f % N) + N) % N; want = (at + .5) / FPS; fetchFilm(); m.classList.add("playing"); bar.value = Math.round(at); seek(); }
    function hold() { clearTimeout(idle); if (!m.hasAttribute("data-held")) at = v.currentTime * FPS; m.setAttribute("data-held", ""); v.pause(); }
    function letGo() { clearTimeout(idle); idle = setTimeout(function () { m.removeAttribute("data-held"); if (!TAS.calm()) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }, 1800); }
    ["seeked", "loadedmetadata"].forEach(function (e) { v.addEventListener(e, seek); });
    v.addEventListener("timeupdate", function () { if (!m.hasAttribute("data-held")) bar.value = Math.round(v.currentTime * FPS) % N; });
    bar.addEventListener("input", function () { hold(); show(+bar.value); letGo(); });
    m.addEventListener("dragstart", function (e) { e.preventDefault(); });
    m.addEventListener("pointerdown", function (e) { if (e.button) return; hold(); from = [e.clientX, at]; try { m.setPointerCapture(e.pointerId); } catch (x) {} fig.classList.add("turning"); });
    m.addEventListener("pointermove", function (e) { if (from) show(from[1] + (e.clientX - from[0]) / m.clientWidth * N * .8); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { m.addEventListener(n, function () { if (!from) return; from = null; fig.classList.remove("turning"); letGo(); }); });
  });

  /* Safed crosses the page while it passes the window: his legs move as far as he does, and he turns round when you scroll back. */
  $$("[data-runner]").forEach(function (box) {
    if (reduced() || !("IntersectionObserver" in window)) return;
    var fox = $("i", box), x = null, raf = null, near = false, STEP = 1.55;     // one full stride covers one and a half of his lengths
    function goal() { var r = box.getBoundingClientRect(), p = (window.innerHeight - r.top) / (window.innerHeight + r.height); return Math.max(0, Math.min(1, p)); }
    function draw() {
      raf = null; if (!near || reduced()) return;
      var W = box.clientWidth, w = fox.offsetWidth, rtl = document.documentElement.dir === "rtl", way = W + w, to = goal() * way, d;
      if (x === null) x = to;
      d = (to - x) * .16; x += d;
      if (Math.abs(d) > .15) fox.style.setProperty("--flip", (d > 0) === !rtl ? 1 : -1);
      var f = Math.floor((x / (w * STEP)) * 13) % 13; if (f < 0) f += 13; if (d < 0) f = 12 - f;
      fox.style.backgroundPosition = (f / 12 * 100) + "% 0";
      fox.style.left = "0"; fox.style.setProperty("--x", (rtl ? x - w : W - x) + "px");
      if (Math.abs(to - x) > .4) raf = requestAnimationFrame(draw);
    }
    function wake() { if (!raf) raf = requestAnimationFrame(draw); }
    new IntersectionObserver(function (es) { near = es[0].isIntersecting; if (near) { x = null; wake(); } }, { rootMargin: "80px" }).observe(box);
    window.addEventListener("scroll", wake, { passive: true }); window.addEventListener("resize", wake);
  });
});

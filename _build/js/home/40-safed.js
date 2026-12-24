/* Safed runs along the edge of the closing band: once each time the band comes into view, never with reduced motion. */
TAS.ready(function () {
  var run = TAS.$("[data-run]"), band = TAS.$(".closing"); if (!run || !band || !("IntersectionObserver" in window)) return;
  var fox = run.firstElementChild, strip = null, here = false;
  function fetchStrip() { if (strip || TAS.calm()) return; strip = new Image(); strip.src = TAS.ROOT + "assets/img/flood/safed-run.webp"; }
  function go() {
    if (!here || !strip || TAS.calm()) return;
    if (!strip.complete) { strip.onload = go; return; }
    run.classList.add("go");                                                                          // first show him: hidden he has no width
    fox.style.setProperty("--t", (run.clientWidth / fox.offsetWidth * .3 + .6).toFixed(2) + "s");     // the same pace on every screen: about three lengths a second
  }
  fox.addEventListener("animationend", function (e) { if (e.animationName === "safedPass") run.classList.remove("go"); });
  new IntersectionObserver(function (es) { if (es[0].isIntersecting) fetchStrip(); }, { rootMargin: "900px 0px" }).observe(band);
  new IntersectionObserver(function (es) {
    var now = es[0].isIntersecting; if (now === here) return;
    here = now; if (now) go(); else run.classList.remove("go");
  }, { threshold: .3 }).observe(band);
});

/* The index: a picture follows the pointer over the list. And the filter buttons above the missions. */
TAS.ready(function () {
  var $ = TAS.$, $$ = TAS.$$, T = TAS.T, canHover = TAS.canHover, announce = TAS.announce;

  /* project index peek */
  var peek = $(".peek");
  if (peek && canHover) {
    var pimg = $("img", peek), x = 0, y = 0, tx = 0, ty = 0, raf = null;
    var loop = function () { x += (tx - x) * .18; y += (ty - y) * .18; peek.style.left = x + "px"; peek.style.top = y + "px"; raf = Math.abs(tx - x) + Math.abs(ty - y) > .5 ? requestAnimationFrame(loop) : null; };
    $$(".ptable a[data-peek]").forEach(function (a) {
      a.addEventListener("mouseenter", function (e) { pimg.src = a.dataset.peek; x = tx = e.clientX + 180; y = ty = e.clientY; peek.classList.add("show"); });
      a.addEventListener("mousemove", function (e) { tx = e.clientX + 180; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
      a.addEventListener("mouseleave", function () { peek.classList.remove("show"); });
    });
  }
  /* work filters */
  var filters = $$(".filters button");
  filters.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.dataset.filter;
      filters.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      var n = 0; $$(".mission").forEach(function (m) { var on = f === "all" || (m.dataset.tags || "").split(" ").indexOf(f) > -1; m.hidden = !on; if (on) n++; });
      announce(n + T(" missions shown"));
    });
  });
});

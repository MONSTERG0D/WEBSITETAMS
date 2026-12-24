/* Films in the page (selected work and the row of films). A film is a still picture until it is its turn.
   Under the pointer or with the keyboard on it, it plays for as long as you stay. By itself it plays once, when it is well in view,
   and only one film at a time; it is ready to play again after it has left the screen. The row waits for the pointer where there is one. */
TAS.ready(function () {
  var doc = TAS.doc, $ = TAS.$, $$ = TAS.$$;
  var films = $$("[data-film]").map(function (box) {
    var row = box.closest(".film");
    return { box: box, v: $("video", box), host: row || box.closest(".sel-i"), alone: !row || !TAS.canHover, seen: false, done: false, stay: false };
  });
  var turn = null, wait = null;       // the film that plays by itself now

  function roll(f) {
    if (TAS.calm()) return;
    TAS.loadVid(f.v);
    if (f.v.readyState && f.v.paused) f.v.currentTime = 0;
    f.v.loop = f.stay;
    var p = f.v.play(), ok = function () { f.box.classList.add("rolling"); };
    if (p && p.then) p.then(ok).catch(function () { rest(f); }); else ok();
  }
  function rest(f) { f.v.pause(); f.box.classList.remove("rolling"); if (turn === f) { turn = null; soon(); } }

  /* the film nearest to the middle of the screen is next */
  function soon() { clearTimeout(wait); wait = setTimeout(pick, 350); }
  function pick() {
    if (turn || TAS.calm() || doc.hidden || TAS.playerOpen()) return;
    var best = null, d = 1e9;
    films.forEach(function (f) {
      if (!f.alone || !f.seen || f.done || f.stay) return;
      var r = f.box.getBoundingClientRect(), k = Math.abs(r.top + r.height / 2 - window.innerHeight / 2) + Math.abs(r.left + r.width / 2 - window.innerWidth / 2);
      if (k < d) { d = k; best = f; }
    });
    if (best) { turn = best; best.done = true; roll(best); }
  }

  films.forEach(function (f) {
    f.v.addEventListener("ended", function () { rest(f); });
    if (TAS.canHover) {
      f.host.addEventListener("mouseenter", function () { f.stay = true; roll(f); });
      f.host.addEventListener("mouseleave", function () { f.stay = false; f.done = true; rest(f); });
    }
    f.host.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) { f.stay = true; roll(f); } });
    f.host.addEventListener("focusout", function () { f.stay = false; rest(f); });
  });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        var f = films.filter(function (x) { return x.box === en.target; })[0];
        f.seen = en.intersectionRatio >= .6;
        if (en.intersectionRatio < .2) { f.done = false; if (!f.stay && !f.v.paused) rest(f); }
      });
      soon();
    }, { threshold: [0, .2, .6] });
    films.forEach(function (f) { io.observe(f.box); });
    TAS.on("film", function () { films.forEach(function (f) { f.done = false; }); soon(); });
  }

  /* the row: arrow buttons, and the arrow keys while a film in it has the keyboard */
  var row = $("[data-films]"); if (!row) return;
  var tiles = $$(".film", row), buttons = $$("[data-films-go]"), rtl = TAS.root.dir === "rtl" ? -1 : 1;
  function at() { return Math.abs(row.scrollLeft); }
  function start(i) { var a = tiles[0].getBoundingClientRect(), b = tiles[i].getBoundingClientRect(); return rtl > 0 ? b.left - a.left : a.right - b.right; }
  function end() { return row.scrollWidth - row.clientWidth; }
  function to(x) { row.scrollTo({ left: rtl * x, behavior: TAS.reduced() ? "auto" : "smooth" }); }
  function go(way) {
    var i = 0, view = row.clientWidth * .8, j;
    tiles.forEach(function (t, k) { if (start(k) <= at() + 4) i = k; });
    if (way > 0) { for (j = i + 1; j < tiles.length - 1 && start(j + 1) <= at() + view; j++); }
    else { for (j = Math.max(0, i - 1); j > 0 && start(j - 1) >= at() - view; j--); }
    to(start(Math.min(j, tiles.length - 1)));
  }
  function paint() {
    buttons.forEach(function (b) { b.setAttribute("aria-disabled", String(+b.getAttribute("data-films-go") < 0 ? at() < 4 : at() > end() - 4)); b.hidden = end() < 4; });
  }
  buttons.forEach(function (b) { b.addEventListener("click", function () { if (b.getAttribute("aria-disabled") !== "true") go(+b.getAttribute("data-films-go")); }); });
  row.addEventListener("keydown", function (e) {
    var way = { ArrowRight: rtl, ArrowLeft: -rtl }[e.key]; if (!way) return;
    var i = tiles.indexOf(doc.activeElement.closest(".film")) + way; if (i < 0 || i >= tiles.length) return;
    e.preventDefault(); $("a", tiles[i]).focus({ preventScroll: true }); to(Math.min(start(i), end()));
  });
  row.addEventListener("scroll", paint, { passive: true }); window.addEventListener("resize", paint); paint();
});

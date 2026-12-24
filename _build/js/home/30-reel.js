/* The showreel: films follow each other while it is in view; the button opens the player. */
TAS.ready(function () {
  var $ = TAS.$, $$ = TAS.$$, T = TAS.T, reduced = TAS.reduced, loadVid = TAS.loadVid;

  var reel = $(".reel");
  if (reel) {
    var vids = $$(".reel-stage video", reel), ticks = $$(".reel-ticks button", reel);
    var rt = $(".reel-ui .title", reel), rl = $(".reel-ui .lbl", reel), rp = $(".reel-play", reel);
    var idx = -1, timer = null, visible = false;
    var show = function (i) {
      clearTimeout(timer); idx = (i + vids.length) % vids.length;
      vids.forEach(function (v, j) {
        if (j === idx) { loadVid(v); try { v.currentTime = 0; } catch (e) {} if (!reduced()) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } v.classList.add("on"); }
        else { v.classList.remove("on"); (function (vv) { setTimeout(function () { vv.pause(); }, 800); })(v); }
      });
      ticks.forEach(function (t, j) { t.classList.remove("on"); void t.offsetWidth; if (j === idx) t.classList.add("on"); t.setAttribute("aria-current", j === idx ? "true" : "false"); });
      var v = vids[idx];
      rt.textContent = v.dataset.title; rl.textContent = T(v.dataset.kind);
      ["data-play", "data-hls", "data-poster", "data-ori", "data-ptitle"].forEach(function (a) { if (v.hasAttribute(a)) rp.setAttribute(a, v.getAttribute(a)); else rp.removeAttribute(a); });
      rp.setAttribute("aria-label", "Play " + v.dataset.title + " with sound");
      if (!reduced()) timer = setTimeout(function () { if (visible) show(idx + 1); }, 6000);
    };
    ticks.forEach(function (t, j) { t.addEventListener("click", function (e) { e.stopPropagation(); show(j); }); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) show(idx === -1 ? 0 : idx); else if (idx > -1) { vids[idx].pause(); clearTimeout(timer); }
      }, { threshold: .25 }).observe(reel);
    } else { visible = true; show(0); }
  }
});

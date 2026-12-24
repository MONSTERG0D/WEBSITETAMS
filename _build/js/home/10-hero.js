/* The hero: the film behind the name, the style meter, and the word that changes. */
TAS.ready(function () {
  var doc = TAS.doc, $ = TAS.$, $$ = TAS.$$, T = TAS.T, reduced = TAS.reduced, devilTrigger = TAS.devilTrigger;

  function heroVideo() {
    var v = $(".hero-vid"); if (!v) return;
    if (reduced()) { v.pause(); return; }
    if (!v.getAttribute("src") && v.dataset.src) v.src = v.dataset.src;
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  TAS.on("start", heroVideo); TAS.on("interface", heroVideo);

  /* the style meter: clicks and scrolling raise it, waiting lowers it */
  var heroRank = $("[data-hero-rank]");
  if (heroRank) {
    var RL = ["D", "C", "B", "A", "S", "SS", "SSS"], RW = ["Dull", "Cool", "Bravo", "Absolute", "Stylish", "Sensational", "Smokin' Sexy Style"];
    var pts = 0, rcur = 0, rw = $("[data-hero-rank-w]"), bar = $(".rank-bar");
    var bump = function (n) { pts = Math.min(100, pts + n); upd(); };
    var upd = function () {
      var i = Math.min(RL.length - 1, Math.floor(pts / 15));
      if (bar) bar.style.setProperty("--rk", pts + "%");
      if (i !== rcur) { if (i > rcur && i >= 4) devilTrigger(); rcur = i; heroRank.textContent = RL[i]; rw.textContent = T(RW[i]); heroRank.classList.add("pop"); setTimeout(function () { heroRank.classList.remove("pop"); }, 220); }
    };
    doc.addEventListener("click", function () { bump(7); });
    var lastY = 0; window.addEventListener("scroll", function () { var y = window.scrollY; if (Math.abs(y - lastY) > 120) { bump(3); lastY = y; } }, { passive: true });
    setInterval(function () { if (pts > 0) { pts = Math.max(0, pts - 2); upd(); } }, 700);
  }

  /* rotating hero word */
  $$(".rot").forEach(function (r) {
    var words = $$("span", r), i = 0;
    if (words.length < 2) return;
    var fit = function (el) { var em = parseFloat(getComputedStyle(r).fontSize) || 16; r.style.width = Math.ceil(el.getBoundingClientRect().width + em * .3) + "px"; };
    setTimeout(function () { fit(words[i]); }, 300);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { fit(words[i]); });
    window.addEventListener("resize", function () { fit(words[i]); });
    setInterval(function () {
      if (doc.hidden || reduced()) return;
      var cur = words[i]; i = (i + 1) % words.length; var nx = words[i];
      cur.classList.remove("on"); cur.classList.add("out"); nx.classList.remove("out"); nx.classList.add("on"); fit(nx);
      r.setAttribute("aria-label", nx.textContent);
      setTimeout(function () { cur.classList.remove("out"); }, 700);
    }, 2600);
  });
});

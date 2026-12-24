/* The hero: three films take turns in the arch, and one word in the sentence changes.
   The first picture is part of the page. The first film loads when the page is done, the next one halfway through the film before it.
   The pause button stops everything that moves here. With TAS.calm() there are only pictures, and the dots change them. */
TAS.ready(function () {
  var doc = TAS.doc, root = TAS.root, $ = TAS.$, $$ = TAS.$$, T = TAS.T;
  var hero = $(".hero"), show = $("[data-show]"); if (!show) return;
  var slides = $$(".show-s", show), films = slides.map(function (s) { return $("video", s); }),
    links = $$(".show-a", show), dots = $$(".show-dot", show), lights = $$(".show-light i", show), button = $(".show-pause", show);
  var FADE = 900, now = 0, begun = false, paused = false, inView = true, held = false, changing = false;

  function moving() { return begun && !paused && inView && !doc.hidden && !TAS.calm(); }

  function mark(i) {
    [links, lights].forEach(function (list) { list.forEach(function (x, k) { x.classList.toggle("on", k === i); }); });
    dots.forEach(function (d, k) { if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); d.style.setProperty("--p", TAS.calm() ? 1 : 0); });
    slides.forEach(function (s, k) { if (k === i) s.removeAttribute("aria-hidden"); else s.setAttribute("aria-hidden", "true"); });
  }

  /* put slide i on top; the one before stays underneath until the change is over */
  function change(i) {
    if (i === now) return;
    var from = now; now = i; changing = true;
    slides.forEach(function (s) { s.classList.remove("was"); });
    slides[from].classList.remove("on"); slides[from].classList.add("was"); slides[i].classList.add("on");
    mark(i);
    setTimeout(function () {
      changing = false; slides[from].classList.remove("was");
      if (from !== now) { films[from].pause(); slides[from].classList.remove("live"); }
    }, FADE);
  }

  /* fetch a film before it is needed (in the page they are all marked preload="none") */
  function fetchFilm(v) { if (!v.getAttribute("src")) { v.preload = "auto"; TAS.loadVid(v); } }

  /* play film i from its start; "then" runs once it really moves */
  function start(i, then) {
    var v = films[i]; fetchFilm(v);
    if (v.readyState) v.currentTime = 0;
    var p = v.play();
    var ok = function () { slides[i].classList.add("live"); if (then) then(); };
    if (p && p.then) p.then(ok).catch(function (e) { if (e && e.name === "NotAllowedError") pause(true); });   // the browser wants a tap first: show the play button
    else ok();
  }

  function next() {
    var i = (now + 1) % films.length, v = films[i];
    if (changing || (v.readyState < 3 && films[now].currentTime < films[now].duration)) return;   // not here yet: the current film goes on
    if (v.readyState < 3) { films[now].currentTime = 0; films[now].play(); return; }               // still not here at the end: play it again
    changing = true; start(i, function () { change(i); });
  }

  films.forEach(function (v, i) {
    v.addEventListener("timeupdate", function () {
      if (i !== now || !v.duration) return;
      if (TAS.calm()) return calm();
      dots[i].style.setProperty("--p", Math.min(1, v.currentTime / (v.duration - FADE / 1000)));
      if (v.currentTime > v.duration / 2) fetchFilm(films[(i + 1) % films.length]);
      if (!held && v.currentTime > v.duration - FADE / 1000) next();
    });
    v.addEventListener("ended", function () { if (i === now && moving()) { if (held) { v.currentTime = 0; v.play(); } else next(); } });
  });

  function calm() { films.forEach(function (v) { v.pause(); }); slides.forEach(function (s) { s.classList.remove("live"); }); button.hidden = true; mark(now); }
  function go() {
    if (TAS.calm()) return calm();
    button.hidden = false;
    var v = films[now];
    if (!moving()) return v.pause();
    if (!v.getAttribute("src")) start(now); else { var p = v.play(); if (p && p.then) p.then(function () { slides[now].classList.add("live"); }).catch(function () {}); }
  }
  function pause(on) {
    paused = on; hero.classList.toggle("off", on); button.classList.toggle("off", on); button.setAttribute("aria-label", T(on ? "Play the films" : "Pause the films")); go();
  }

  button.addEventListener("click", function () { pause(!paused); });
  dots.forEach(function (d, i) {
    d.addEventListener("click", function () {
      if (i === now) return;
      if (!TAS.calm() && !paused) start(i);
      change(i);
      if (paused) films[i].pause();
    });
  });
  /* while someone is on the title, the dots or the pause button, the film stays: nothing changes under the pointer or the keyboard */
  var bar = $(".show-bar", show);
  ["pointerenter", "focusin"].forEach(function (e) { bar.addEventListener(e, function () { held = true; }); });
  ["pointerleave", "focusout"].forEach(function (e) { bar.addEventListener(e, function () { held = false; }); });

  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; go(); }, { threshold: .15 }).observe($(".show-stage", show));
  doc.addEventListener("visibilitychange", go); TAS.on("film", go);
  if ("MutationObserver" in window) new MutationObserver(go).observe(root, { attributes: true, attributeFilter: ["data-motion"] });   // the switch in Settings
  TAS.on("start", function () {
    var first = function () { begun = true; go(); };
    if (doc.readyState === "complete") first(); else window.addEventListener("load", first);
  });

  /* the word that changes. For screen readers the sentence stays as it is written. */
  var words = $$(".rot > span"), w = 0;
  setInterval(function () {
    if (!begun || !moving()) return;
    var old = words[w]; w = (w + 1) % words.length;
    old.classList.remove("on"); old.classList.add("out"); words[w].classList.add("on");
    setTimeout(function () { old.classList.remove("out"); }, 700);
  }, 2800);
});

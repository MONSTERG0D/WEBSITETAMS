/* Films in tiles. With a mouse they play silently under the pointer (or on keyboard focus). On touch screens, and for films
   marked data-loop everywhere, they play while they are in view. Never more than three at once: the ones nearest the middle win. */
function loadVid(v) {
  if (!v.dataset.src || v.getAttribute("src")) return;
  v.addEventListener("error", function () { wholeFilm(v, v.dataset.src, function () { emit("film"); }); }, { once: true });
  v.src = v.dataset.src;
}
/* Cloudflare Pages always sends a whole file, never a part of one. A browser that wants films in parts (Safari) may refuse it, and
   no browser can jump inside a film that comes that way. Fetched whole and played from memory, both work. */
function wholeFilm(v, address, then) {
  return fetch(address).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { v.src = URL.createObjectURL(b); if (then) then(); });
}
function playIn(m) { if (calm()) return; var v = $("video", m); if (!v) return; loadVid(v); var p = v.play(); if (p && p.then) p.then(function () { if (!v.paused) m.classList.add("playing"); }).catch(function () {}); }
function stopIn(m) { var v = $("video", m); if (!v) return; v.pause(); m.classList.remove("playing"); }
var previews = $$(".tile-media[data-preview]"), inView = $$(".tile-media[data-loop]"), MAX_FILMS = 3;
if (canHover) previews.forEach(function (m) {
  var host = m.closest(".tile, .clip-a") || m;
  ["mouseenter", "focus"].forEach(function (e) { host.addEventListener(e, function () { playIn(m); }); });
  ["mouseleave", "blur"].forEach(function (e) { host.addEventListener(e, function () { stopIn(m); }); });
}); else inView = inView.concat(previews);
if (inView.length && "IntersectionObserver" in window) {
  var seenFilms = [];
  var nearest = function () {
    var far = function (m) { var r = m.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - window.innerHeight / 2); };
    seenFilms.map(function (m) { return [far(m), m]; }).sort(function (a, b) { return a[0] - b[0]; })
      .forEach(function (x, i) { if (i < MAX_FILMS && !x[1].hasAttribute("data-held")) playIn(x[1]); else if (i >= MAX_FILMS) stopIn(x[1]); });
  };
  var vio = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      var i = seenFilms.indexOf(en.target), here = en.isIntersecting && en.intersectionRatio > .45;
      if (here && i < 0) seenFilms.push(en.target); else if (!here && i > -1) { seenFilms.splice(i, 1); stopIn(en.target); }
    });
    nearest();
  }, { threshold: [0, .25, .46, .75, 1] });
  on("film", nearest);
  inView.forEach(function (m) { vio.observe(m); });
}

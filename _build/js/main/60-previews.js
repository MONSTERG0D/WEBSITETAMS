/* Films in tiles: they play silently under the pointer, or when they are in view on touch screens. */
function loadVid(v) { if (v.dataset.src && !v.getAttribute("src")) v.src = v.dataset.src; }
function playIn(m) { if (reduced()) return; var v = $("video", m); if (!v) return; loadVid(v); var p = v.play(); if (p && p.then) p.then(function () { m.classList.add("playing"); }).catch(function () {}); }
function stopIn(m) { var v = $("video", m); if (!v) return; v.pause(); m.classList.remove("playing"); }
var previews = $$(".tile-media[data-preview]");
if (canHover) {
  previews.forEach(function (m) { var host = m.closest(".tile, .clip-a") || m; host.addEventListener("mouseenter", function () { playIn(m); }); host.addEventListener("mouseleave", function () { stopIn(m); }); });
} else if ("IntersectionObserver" in window) {
  var vio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting && en.intersectionRatio > .6) playIn(en.target); else stopIn(en.target); }); }, { threshold: [0, .6, 1] });
  previews.forEach(function (m) { vio.observe(m); });
}

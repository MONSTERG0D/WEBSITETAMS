/* Titles split into words, and blocks that appear as they come into view. */
$$(".split-words").forEach(function (el) {
  var walk = function (node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = doc.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(doc.createTextNode(w)); return; }
          var o = doc.createElement("span"); o.className = "w"; var i = doc.createElement("span"); i.textContent = w; o.appendChild(i); frag.appendChild(o);
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1 && !n.classList.contains("i")) walk(n);
    });
  };
  walk(el);
  $$(".w > span", el).forEach(function (s, i) { s.style.transitionDelay = Math.min(i * .045, .9) + "s"; });
});
var rvs = $$(".rv, .split-words, .wipe, .ipanel, .slash-in");
if ("IntersectionObserver" in window) {
  var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }); }, { rootMargin: "0px 0px -8% 0px", threshold: .06 });
  rvs.forEach(function (el) { io.observe(el); });
} else rvs.forEach(function (el) { el.classList.add("in"); });

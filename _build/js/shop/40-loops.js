/* Services: the silent loop of each package runs while it is on screen. With reduced motion, or when the visitor
   asked their browser to save data, the still picture stays. */
TAS.ready(function () {
  var $ = TAS.$, $$ = TAS.$$, boxes = $$("[data-loop]");
  if (!boxes.length || !("IntersectionObserver" in window)) return;
  var saving = navigator.connection && navigator.connection.saveData;
  function play(box) {
    var v = $("video", box); if (saving || TAS.reduced()) return stop(box);
    TAS.loadVid(v); var p = v.play();
    if (p && p.then) p.then(function () { box.classList.add("on"); }, function () {});
  }
  function stop(box) { var v = $("video", box); if (v.getAttribute("src")) v.pause(); if (TAS.reduced()) box.classList.remove("on"); }
  var seen = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.tasSeen = e.isIntersecting; if (e.isIntersecting) play(e.target); else stop(e.target); });
  }, { threshold: .35 });
  boxes.forEach(function (b) { seen.observe(b); });
  // "Reduce motion" in Settings takes effect at once
  new MutationObserver(function () { boxes.forEach(function (b) { if (b.tasSeen) play(b); }); }).observe(TAS.root, { attributes: true, attributeFilter: ["data-motion"] });
});

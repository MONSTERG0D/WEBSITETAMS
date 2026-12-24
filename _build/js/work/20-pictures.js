/* Pictures that open larger. Every <a data-zoom href="picture.webp"> on the page is one of the row: arrows or a swipe go on, Escape closes. */
TAS.ready(function () {
  var doc = TAS.doc, root = TAS.root, $ = TAS.$, $$ = TAS.$$, T = TAS.T, links = $$("a[data-zoom]");
  if (!links.length) return;
  var box = null, img, cap, num, i = 0, last = null, down = null, letGo = null;
  function arrow(d) { return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  function build() {
    box = doc.createElement("div"); box.className = "lbox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", T("Pictures"));
    box.innerHTML = '<div class="lbox-bar"><span class="lbox-n" data-no-i18n></span><button type="button" class="pill lbox-x"></button></div><div class="lbox-stage"><img alt=""></div><p class="lbox-cap" aria-live="polite"></p>' +
      '<button type="button" class="pill icon-pill lbox-go lbox-prev">' + arrow("m15 18-6-6 6-6") + '</button><button type="button" class="pill icon-pill lbox-go lbox-next">' + arrow("m9 18 6-6-6-6") + "</button>";
    img = $("img", box); cap = $(".lbox-cap", box); num = $(".lbox-n", box);
    var x = $(".lbox-x", box); x.innerHTML = arrow("M18 6 6 18M6 6l12 12"); x.appendChild(doc.createTextNode(" " + T("Close"))); $(".lbox-prev", box).setAttribute("aria-label", T("Previous picture")); $(".lbox-next", box).setAttribute("aria-label", T("Next picture"));
    box.addEventListener("click", function (e) {
      if (e.target.closest(".lbox-prev")) go(-1); else if (e.target.closest(".lbox-next")) go(1); else if (e.target.closest(".lbox-x") || e.target.closest(".lbox-stage") && e.target !== img && e.detail < 2) close();      // detail 2 is the second half of the double click that opened it
    });
    box.addEventListener("pointerdown", function (e) { down = e.isPrimary ? e.clientX : null; });
    box.addEventListener("pointerup", function (e) { if (down === null || e.target.closest("button")) return; var d = e.clientX - down; down = null; if (Math.abs(d) > 48) go((d < 0) === (doc.documentElement.dir !== "rtl") ? 1 : -1); });
    doc.body.appendChild(box);
  }
  function show(k) {
    i = (k + links.length) % links.length; var text = $("img", links[i]).alt;
    img.src = links[i].href; cap.textContent = text; num.textContent = (i + 1) + " / " + links.length;
    new Image().src = links[(i + 1) % links.length].href;      // the next one is ready when it is asked for
  }
  function go(d) { show(i + d); TAS.sfx("hover"); }
  function keys(e) {
    var fwd = doc.documentElement.dir === "rtl" ? "ArrowLeft" : "ArrowRight", back = fwd === "ArrowRight" ? "ArrowLeft" : "ArrowRight";
    if (e.key === "Escape") close(); else if (e.key === fwd) go(1); else if (e.key === back) go(-1); else if (e.key === "Tab") TAS.trap(box, e);
    e.stopPropagation(); if (/^(Escape|Arrow)/.test(e.key)) e.preventDefault();
  }
  function open(k) { if (!box) build(); last = links[k]; show(k); letGo = TAS.backCloses(close); box.classList.add("open"); root.style.overflow = "hidden"; doc.addEventListener("keydown", keys, true); TAS.sfx("open"); setTimeout(function () { $(".lbox-x", box).focus(); }, 40); }
  function close() { letGo(); box.classList.remove("open"); root.style.overflow = ""; doc.removeEventListener("keydown", keys, true); TAS.sfx("close"); if (last) last.focus(); }
  links.forEach(function (a, k) {
    a.setAttribute("aria-haspopup", "dialog");
    a.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); open(k); });
  });
});

/* The three interfaces, and the look settings (colours, brightness, text size, motion). */
function applyVisual() {
  root.setAttribute("data-ui", S.ui);
  if (S.cvd && S.cvd !== "none") root.setAttribute("data-cvd", S.cvd); else root.removeAttribute("data-cvd");
  if (+S.bright !== 100) root.style.setProperty("--bright", S.bright / 100); else root.style.removeProperty("--bright");
  root.style.fontSize = +S.text !== 100 ? S.text + "%" : "";
  if (S.motion) root.setAttribute("data-motion", S.motion); else root.removeAttribute("data-motion");
  if (S.links) root.setAttribute("data-links", "1"); else root.removeAttribute("data-links");
  var m = $('meta[name="theme-color"]'); if (m) m.setAttribute("content", S.cvd === "contrast" ? "#000000" : UI[S.ui].color);
  root.toggleAttribute("data-big", +S.text >= 115);
  drawings(); syncPanel(); fitHead();
}
/* The line drawings (robot, arm, bin) move by themselves and don't know "Reduce motion", so they are stopped and started here. */
function drawings() {
  $$("animate, animateTransform").forEach(function (a) {
    var s = a.ownerSVGElement; if (!s || !s.pauseAnimations) return;
    if (reduced()) { s.setCurrentTime(4.7); s.pauseAnimations(); } else s.unpauseAnimations();
  });
}

function setUI(u, silent) {
  S.uiPicked = true;
  if (!UI[u] || u === S.ui) { save(); syncPanel(); return; }
  S.ui = u; if (S.link) S.track = u; save();
  root.classList.add("ui-anim");
  applyVisual();
  setTimeout(function () { root.classList.remove("ui-anim"); }, 700);
  if (!silent) { sfx("switch"); announce(T("Interface: ") + T(UI[u].name) + (S.link ? T(", music: ") + T(UI[u].music) : "")); }
  if (playing && S.link) playMusic();
  if (S.amb) startAmb();
  emit("interface");
}
function setTrack(k) { S.track = k; save(); if (playing) playMusic(); announce(T("Music") + ": " + T(UI[k].music)); }

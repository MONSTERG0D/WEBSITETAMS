/* The three interfaces, and the look settings (colours, brightness, text size, motion). */
function applyVisual() {
  root.setAttribute("data-ui", S.ui);
  if (S.cvd && S.cvd !== "none") root.setAttribute("data-cvd", S.cvd); else root.removeAttribute("data-cvd");
  if (+S.bright !== 100) root.style.setProperty("--bright", S.bright / 100); else root.style.removeProperty("--bright");
  root.style.fontSize = +S.text !== 100 ? S.text + "%" : "";
  if (S.motion) root.setAttribute("data-motion", S.motion); else root.removeAttribute("data-motion");
  if (S.links) root.setAttribute("data-links", "1"); else root.removeAttribute("data-links");
  var m = $('meta[name="theme-color"]'); if (m) m.setAttribute("content", S.cvd === "contrast" ? "#000000" : UI[S.ui].color);
  syncPanel();
}

function setUI(u, silent, auto) {
  if (!auto) S.uiPicked = true;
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

/* time of day: re-check every 10 minutes while the visitor hasn't picked an interface */
setInterval(function () { if (!S.uiPicked && timeUI() !== S.ui) setUI(timeUI(), true, true); }, 600000);

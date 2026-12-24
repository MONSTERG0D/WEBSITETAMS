/* The intro, once per visit: 3 seconds, then it continues quietly on its own. It can be switched off in Settings. */
TAS.ready(function () {
  var root = TAS.root, $ = TAS.$, $$ = TAS.$$, S = TAS.S, ss = TAS.ss, save = TAS.save, reduced = TAS.reduced, trap = TAS.trap,
    unlock = TAS.unlock, playMusic = TAS.playMusic, stopMusic = TAS.stopMusic;

  var intro = $("#intro");
  function ready() { root.classList.add("ready"); TAS.emit("start"); }
  /* v3.4: the intro lasts 3 seconds, then continues quietly on its own.
     Skip is on screen from the first frame; pointing at a button or pressing Tab pauses the countdown. */
  var introT = null, introLeft = 3000, introAt = 0, introKeys = false;
  function introRun() { if (!intro || intro.hidden || introT) return; introAt = Date.now(); intro.classList.remove("held"); introT = setTimeout(function () { enter("quiet"); }, introLeft); }
  function introHold() { if (!introT) return; clearTimeout(introT); introT = null; introLeft = Math.max(500, introLeft - (Date.now() - introAt)); intro.classList.add("held"); }
  function enter(mode) {
    if (!intro || intro.hidden) return;
    clearTimeout(introT); introT = null;
    ss("tasIntro", "1"); unlock();
    if (mode === "sound") { S.sfx = true; save(); playMusic(); } else { stopMusic(); }
    intro.classList.add("out");
    setTimeout(function () { intro.hidden = true; intro.classList.remove("out"); root.style.overflow = ""; ready(); var m = $("#main"); if (m) m.focus({ preventScroll: true }); }, reduced() ? 0 : 430);
  }
  TAS.on("skip-intro", function () { enter("quiet"); });
  if (intro && !ss("tasIntro") && S.intro !== false) {
    intro.hidden = false; root.style.overflow = "hidden";
    if (!reduced()) intro.classList.add("play");
    $$("[data-enter]", intro).forEach(function (b) {
      b.addEventListener("click", function () { enter(b.getAttribute("data-enter")); });
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") introHold(); });
      b.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && !introKeys) introRun(); });
    });
    intro.addEventListener("keydown", function (e) { if (e.key === "Tab") { introKeys = true; introHold(); } trap(intro, e); });
    var firstBtn = $("[data-enter]", intro); if (firstBtn) firstBtn.focus({ preventScroll: true });
    introRun();
  } else ready();
});

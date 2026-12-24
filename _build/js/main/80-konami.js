/* Konami code: ↑ ↑ ↓ ↓ ← → ← → B A. Works on every page. To have it on Home only, move this file to js/home/. */
TAS.ready(function () {
  var doc = TAS.doc, root = TAS.root, $ = TAS.$, T = TAS.T, ss = TAS.ss, sfx = TAS.sfx, sound = TAS.sound, reduced = TAS.reduced;
  var code = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"], pos = 0;
  function howl() {
    var a = sound(); if (!a) return;
    var actx = a.ctx;
    var t0 = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(), v = actx.createOscillator(), vg = actx.createGain(), f = actx.createBiquadFilter();
    o.type = "sawtooth"; f.type = "lowpass"; f.frequency.value = 1400;
    o.frequency.setValueAtTime(330, t0); o.frequency.exponentialRampToValueAtTime(660, t0 + .7); o.frequency.setValueAtTime(660, t0 + 1.6); o.frequency.exponentialRampToValueAtTime(420, t0 + 2.6);
    v.frequency.value = 5.5; vg.gain.value = 9; v.connect(vg); vg.connect(o.frequency);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.16, t0 + .25); g.gain.setValueAtTime(.16, t0 + 2.1); g.gain.exponentialRampToValueAtTime(.0001, t0 + 2.8);
    o.connect(f); f.connect(g); g.connect(a.out); o.start(t0); v.start(t0); o.stop(t0 + 2.9); v.stop(t0 + 2.9);
  }
  function unlock() {
    root.classList.add("konami"); ss("tasKonami", "1");
    var box = doc.createElement("div"); box.className = "konami-fx"; box.setAttribute("role", "status");
    box.innerHTML = '<i class="kf-flash"></i><i class="kf-moon"></i><div class="kf-txt"><b>SSS</b><span>Smokin’ Sexy Style!!</span><em>' + T("Secret unlocked") + ' — ' + T("Wolf mode") + '</em><strong>AWOOOOO</strong></div>';
    doc.body.appendChild(box); howl(); sfx("switch");
    var hr = $("[data-hero-rank]"); if (hr) { hr.textContent = "SSS"; var w = $("[data-hero-rank-w]"); if (w) w.textContent = "Smokin' Sexy Style"; }
    setTimeout(function () { box.classList.add("out"); }, reduced() ? 2500 : 3600);
    setTimeout(function () { box.remove(); }, reduced() ? 2900 : 4400);
  }
  if (ss("tasKonami")) root.classList.add("konami");
  doc.addEventListener("keydown", function (e) {
    var k = (e.key || "").toLowerCase();
    if (k === code[pos]) { pos++; if (pos === code.length) { pos = 0; unlock(); } }
    else pos = k === code[0] ? 1 : 0;
  });
});

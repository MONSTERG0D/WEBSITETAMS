/* Click, hover and menu sounds, made live; and the quiet background ambience. */
var noiseBuf = null;
function noise() {
  if (noiseBuf) return noiseBuf;
  noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
  var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
function tone(type, f1, f2, dur, vol, when, dest) {
  var t0 = actx.currentTime + (when || 0), o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest || sfxGain); o.start(t0); o.stop(t0 + dur + .05);
}
function burst(freq, q, dur, vol, when, type) {
  var t0 = actx.currentTime + (when || 0), s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noise(); f.type = type || "bandpass"; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t0, Math.random()); s.stop(t0 + dur + .05);
}
var lastHover = 0;
function sfx(kind) {
  if (!S.sfx || !unlocked || !ctx()) return;
  if (actx.state === "suspended") actx.resume();
  var u = S.ui;
  if (kind === "hover") { var n = Date.now(); if (n - lastHover < 90) return; lastHover = n; }
  if (u === "riot") {
    if (kind === "click") { burst(2400, 1.2, .07, .35); tone("square", 180, 90, .06, .08); }
    else if (kind === "hover") { burst(5000, 6, .025, .08); }
    else if (kind === "open") { burst(6000, 2, .28, .25); tone("sawtooth", 900, 2400, .18, .05); }
    else if (kind === "close") { burst(3000, 2, .18, .2); tone("sawtooth", 1600, 400, .15, .05); }
    else if (kind === "switch") { burst(7000, 1, .4, .3); tone("sawtooth", 110, 55, .5, .12); tone("square", 220, 110, .3, .05, .02); }
  } else if (u === "noir") {
    if (kind === "click") { tone("sine", 880, 0, .12, .12); burst(9000, .7, .05, .05, 0, "highpass"); }
    else if (kind === "hover") { burst(7000, .5, .06, .025, 0, "highpass"); }
    else if (kind === "open") { tone("sine", 523.25, 0, .9, .1); tone("sine", 783.99, 0, 1.1, .07, .06); tone("sine", 1046.5, 0, 1.2, .04, .12); }
    else if (kind === "close") { tone("sine", 783.99, 0, .7, .08); tone("sine", 523.25, 0, .9, .07, .07); }
    else if (kind === "switch") { [349.23, 440, 523.25, 659.25].forEach(function (f, i) { tone("sine", f, 0, 1.4, .07, i * .07); }); }
  } else {
    if (kind === "click") { tone("sine", 320, 180, .09, .22); tone("triangle", 640, 0, .05, .06); }
    else if (kind === "hover") { tone("sine", 1200 + Math.random() * 400, 0, .08, .03); }
    else if (kind === "open") { [1568, 2093, 2349, 2637].forEach(function (f, i) { tone("sine", f * (1 + (Math.random() - .5) * .01), 0, 1.4, .045, i * .09); }); }
    else if (kind === "close") { [2349, 1760].forEach(function (f, i) { tone("sine", f, 0, 1, .045, i * .1); }); }
    else if (kind === "switch") { tone("triangle", 196, 0, 1.2, .12); [1568, 1976, 2349].forEach(function (f, i) { tone("sine", f, 0, 1.6, .04, .1 + i * .12); }); }
  }
}
var ambNodes = [], ambTimer = null;
function stopAmb() { ramp(ambGain, 0, .8); clearInterval(ambTimer); ambTimer = null; var n = ambNodes; ambNodes = []; setTimeout(function () { n.forEach(function (x) { try { x.stop(); } catch (e) {} }); }, 900); }
function startAmb() {
  if (!S.amb || !unlocked || !ctx()) return;
  stopAmb();
  setTimeout(function () {
    if (!S.amb) return;
    var u = S.ui, s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    s.buffer = noise(); s.loop = true;
    if (u === "village") { f.type = "lowpass"; f.frequency.value = 500; g.gain.value = .12; var lfo = actx.createOscillator(), lg = actx.createGain(); lfo.frequency.value = .08; lg.gain.value = 300; lfo.connect(lg); lg.connect(f.frequency); lfo.start(); ambNodes.push(lfo); }
    else if (u === "noir") { f.type = "highpass"; f.frequency.value = 3000; g.gain.value = .03; }
    else { f.type = "lowpass"; f.frequency.value = 160; g.gain.value = .1; var hum = actx.createOscillator(), hg = actx.createGain(); hum.type = "sawtooth"; hum.frequency.value = 50; hg.gain.value = .012; hum.connect(hg); hg.connect(ambGain); hum.start(); ambNodes.push(hum); }
    s.connect(f); f.connect(g); g.connect(ambGain); s.start(); ambNodes.push(s);
    ramp(ambGain, .6, 1.5);
    ambTimer = setInterval(function () {
      if (doc.hidden) return;
      var t0 = actx.currentTime;
      if (u === "village" && Math.random() < .5) { for (var i = 0; i < 3; i++) { var o = actx.createOscillator(), og = actx.createGain(); o.frequency.setValueAtTime(2600 + Math.random() * 900, t0 + i * .12); o.frequency.exponentialRampToValueAtTime(3800 + Math.random() * 800, t0 + i * .12 + .08); og.gain.setValueAtTime(.0001, t0 + i * .12); og.gain.exponentialRampToValueAtTime(.03, t0 + i * .12 + .01); og.gain.exponentialRampToValueAtTime(.0001, t0 + i * .12 + .1); o.connect(og); og.connect(ambGain); o.start(t0 + i * .12); o.stop(t0 + i * .12 + .15); } }
      if (u === "noir") { for (var j = 0; j < 6; j++) { var b = actx.createBufferSource(), bg = actx.createGain(); b.buffer = noise(); bg.gain.value = .05 + Math.random() * .08; b.connect(bg); bg.connect(ambGain); var w = t0 + Math.random() * 2; b.start(w, Math.random(), .004); } }
    }, 2000);
  }, 950);
}

function unlock() {
  if (unlocked) return; unlocked = true;
  ctx(); if (actx && actx.state === "suspended") actx.resume();
  if (S.music && !playing) playMusic();
  if (S.amb) startAmb();
}
["pointerdown", "keydown", "touchstart"].forEach(function (ev) { doc.addEventListener(ev, unlock, { once: true, passive: true }); });
/* For a page's own sounds: awake audio as { ctx, out }, or null while click sounds are off */
function sound() {
  if (!S.sfx || !ctx()) return null;
  unlocked = true; if (actx.state === "suspended") actx.resume();
  return { ctx: actx, out: sfxGain };
}

/* clicks on anything that can be pressed, hovers on links and buttons */
doc.addEventListener("click", function (e) { if (e.target.closest("a, button, label.chip, label.ui-card, label.tog, .star")) sfx("click"); }, true);
if (canHover) doc.addEventListener("mouseover", function (e) { var t = e.target.closest(".nav a, .btn, .pill, .index-list a, .ptable a, .chip, .tile, .clip-a"); if (t && !t.contains(e.relatedTarget)) sfx("hover"); });

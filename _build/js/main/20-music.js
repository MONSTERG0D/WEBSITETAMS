/* Music: one track per interface, faded in and out. */
var actx = null, master = null, musicGain = null, sfxGain = null, ambGain = null;
var tracks = {}, curTrack = null, playing = false, unlocked = false;
function ctx() {
  if (actx) return actx;
  var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  actx = new AC();
  master = actx.createGain(); master.connect(actx.destination);
  musicGain = actx.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
  sfxGain = actx.createGain(); sfxGain.gain.value = .5; sfxGain.connect(master);
  ambGain = actx.createGain(); ambGain.gain.value = 0; ambGain.connect(master);
  return actx;
}
function getTrack(k) {
  if (tracks[k]) return tracks[k];
  var a = new Audio(); a.src = ROOT + "assets/audio/" + (k === "riot" ? "guitar" : k === "noir" ? "jazz" : "village") + ".m4a";
  a.loop = true; a.preload = "auto"; a.crossOrigin = "anonymous";
  var t = { el: a, gain: null };
  if (ctx()) { try { var src = actx.createMediaElementSource(a); t.gain = actx.createGain(); t.gain.gain.value = 0; src.connect(t.gain); t.gain.connect(musicGain); } catch (e) {} }
  tracks[k] = t; return t;
}
function ramp(g, v, sec) { if (!g || !actx) return; var n = actx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(v, n + sec); }
function musicVol() { return Math.pow(S.vol / 100, 1.6) * .9; }
/* the music, louder or quieter for a while: 1 is the visitor's own volume, 0 is silent */
function duck(share, sec) { if (playing) ramp(musicGain, musicVol() * share, sec); }
function playMusic() {
  if (!ctx()) return;
  if (actx.state === "suspended") actx.resume();
  var k = S.link ? S.ui : S.track;
  var t = getTrack(k);
  if (curTrack && curTrack !== t) { var old = curTrack; ramp(old.gain, 0, 1.2); setTimeout(function () { if (old !== curTrack) old.el.pause(); }, 1300); }
  curTrack = t;
  var resumeAt = parseFloat(ss("tasT_" + k) || "0");
  if (t.el.paused && resumeAt && !t.el.currentTime) { try { t.el.currentTime = resumeAt; } catch (e) {} }
  var p = t.el.play();
  var ok = function () { playing = true; S.music = true; save(); ramp(musicGain, musicVol(), .4); ramp(t.gain, 1, 1.4); if (!t.gain) t.el.volume = Math.min(1, musicVol()); syncMusicUI(); };
  if (p && p.then) p.then(ok).catch(function () { playing = false; syncMusicUI(); }); else ok();
}
function stopMusic(keepPref) {
  playing = false; if (!keepPref) { S.music = false; save(); }
  if (curTrack) { var t = curTrack; ramp(t.gain, 0, .5); setTimeout(function () { if (!playing) t.el.pause(); }, 550); }
  syncMusicUI();
}
function toggleMusic() { if (playing) { stopMusic(); sfx("close"); announce(T("Music paused")); } else { playMusic(); sfx("open"); announce(T("Playing ") + T(UI[S.link ? S.ui : S.track].music)); } }
function syncMusicUI() {
  $$("[data-music-toggle]").forEach(function (b) {
    b.setAttribute("aria-pressed", playing ? "true" : "false");
    if (b.classList.contains("music-btn")) b.setAttribute("aria-label", playing ? T("Pause music") + " (" + T(UI[S.link ? S.ui : S.track].music) + ")" : T("Play music"));
  });
  $$("[data-music-label]").forEach(function (l) { l.textContent = playing ? T("Pause music") : T("Play music"); });
}
window.addEventListener("pagehide", function () { Object.keys(tracks).forEach(function (k) { if (!tracks[k].el.paused) ss("tasT_" + k, String(tracks[k].el.currentTime)); }); });

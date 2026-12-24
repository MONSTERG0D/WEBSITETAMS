/* The video player: HLS for the 4K originals, plain files for the rest. Any link or button with data-play opens it. */
var player = $("#player"), pv = player && $("video", player), pt = player && $(".player-title", player), pq = player && $(".player-q", player), hls = null, playerLast = null, playerNo = 0, playerBack = null;
function loadHlsJs(cb) {
  if (window.Hls) return cb();
  var s = doc.createElement("script"); s.src = ROOT + "assets/js/vendor/hls.light.min.js"; s.onload = function () { cb(); }; s.onerror = function () { cb(true); }; doc.head.appendChild(s);
}
function openPlayer(t) {
  if (!player) return;
  var mp4 = t.getAttribute("data-play"), m3u8 = t.getAttribute("data-hls"), title = t.getAttribute("data-ptitle") || t.getAttribute("data-title"), ori = t.getAttribute("data-ori") || "h";
  if (!playerOpen()) { playerLast = doc.activeElement; playerBack = backCloses(closePlayer); }
  var no = ++playerNo, stale = function () { return no !== playerNo; };      // closed, or another film was opened, while this one was still on its way
  if (hls) { hls.destroy(); hls = null; }
  player.classList.remove("v", "h"); player.classList.add(ori);
  pv.poster = t.getAttribute("data-poster") || ""; pt.textContent = title || ""; pq.textContent = "";
  player.classList.add("open"); player.setAttribute("aria-hidden", "false"); root.style.overflow = "hidden";
  duck(0, .4);
  var go = function () { var p = pv.play(); if (p && p.catch) p.catch(function () {}); };
  // the browser refuses the file (60-previews.js says why): fetch it whole
  pv.onerror = function () { pv.onerror = null; if (stale() || hls || !pv.getAttribute("src")) return; pq.textContent = T("Loading…"); fetch(mp4).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { if (stale()) return; pq.textContent = ""; pv.src = URL.createObjectURL(b); go(); }).catch(function () { if (!stale()) pq.textContent = T("This film doesn’t load right now."); }); };
  if (m3u8 && pv.canPlayType("application/vnd.apple.mpegurl")) { pv.src = m3u8; go(); }
  else if (m3u8) {
    loadHlsJs(function (err) {
      if (stale()) return;
      if (err || !window.Hls || !window.Hls.isSupported()) { pv.src = mp4; go(); return; }
      hls = new window.Hls({ capLevelToPlayerSize: true, startLevel: -1 });
      hls.loadSource(m3u8); hls.attachMedia(pv);
      hls.on(window.Hls.Events.LEVEL_SWITCHED, function (e, d) { var l = hls.levels[d.level]; if (l) pq.textContent = l.height >= 2160 ? "4K" : l.height + "p"; });
      hls.on(window.Hls.Events.ERROR, function (e, d) { if (d.fatal) { hls.destroy(); hls = null; pv.src = mp4; go(); } });
      go();
    });
  } else { pv.src = mp4; go(); }
  sfx("open");
  setTimeout(function () { $(".player-close", player).focus(); }, 60);
}
function playerOpen() { return !!player && player.classList.contains("open"); }
function closePlayer() {
  if (!playerOpen()) return;
  playerBack(); playerNo++; pv.onerror = null; pv.pause(); if (hls) { hls.destroy(); hls = null; } pv.removeAttribute("src"); pv.load();
  player.classList.remove("open"); player.setAttribute("aria-hidden", "true"); root.style.overflow = "";
  duck(1, .8);
  sfx("close"); if (playerLast && playerLast.focus) playerLast.focus();
}
if (player) {
  player.addEventListener("click", function (e) { if (e.detail > 1 && !e.target.closest(".player-close")) return; if (e.target === player || e.target.closest(".player-close") || e.target.classList.contains("player-stage")) closePlayer(); });
  player.addEventListener("keydown", function (e) { trap(player, e); });
}
doc.addEventListener("click", function (e) { var t = e.target.closest("[data-play]"); if (!t) return; e.preventDefault(); unlock(); openPlayer(t); });

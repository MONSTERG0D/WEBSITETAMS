/* The idle showreel: after 45 seconds without a touch the films play like an old DVD screensaver. Works on every page.
   To have it on Home only, move this file to js/home/ and print core.attract() on that page alone. */
TAS.ready(function () {
  var doc = TAS.doc, root = TAS.root, $ = TAS.$, $$ = TAS.$$, S = TAS.S, T = TAS.T, reduced = TAS.reduced, duck = TAS.duck;
  var box = $("#attract"); if (!box) return;
  var items = []; try { items = JSON.parse(box.getAttribute("data-items")); } catch (e) { return; }
  var vids = $$(".at-stage video", box), tt = $(".at-title", box), tk = $(".at-kind", box), logo = $(".at-logo", box);
  var IDLE = 45000, timer = null, on = false, idx = 0, cur = 0, swap = null, raf = null;
  var colors = ["#ff7a1a", "#ff2b45", "#d4a24c", "#3aa0ff", "#f4f1ea", "#e07a8a"], ci = 0;
  var x = 40, y = 40, dx = 2.2, dy = 1.7;
  function busy() {
    var a = doc.activeElement, tag = a && a.tagName;
    return doc.hidden || TAS.reading() || S.idle === false || TAS.introOpen() || TAS.playerOpen() || TAS.panelOpen() || TAS.menuOpen() || tag === "INPUT" || tag === "TEXTAREA" || root.classList.contains("lh-on");
  }
  function arm() { clearTimeout(timer); timer = setTimeout(function () { if (busy()) arm(); else start(); }, IDLE); }
  function showClip() {
    var it = items[idx % items.length], v = vids[cur], o = vids[1 - cur];
    v.src = it.s; v.currentTime = 0; var p = v.play(); if (p && p.catch) p.catch(function () {});
    v.classList.add("show"); o.classList.remove("show"); setTimeout(function () { if (on) o.pause(); }, 1000);
    tt.textContent = it.t; tk.textContent = T(it.k);
    cur = 1 - cur; idx++;
  }
  function bounce() {
    var W = window.innerWidth - logo.offsetWidth, H = window.innerHeight - logo.offsetHeight;
    x += dx; y += dy; var hit = false;
    if (x <= 0 || x >= W) { dx = -dx; x = Math.max(0, Math.min(W, x)); hit = true; }
    if (y <= 0 || y >= H) { dy = -dy; y = Math.max(0, Math.min(H, y)); hit = true; }
    if (hit) { ci = (ci + 1) % colors.length; logo.style.color = colors[ci]; }
    logo.style.transform = "translate(" + x + "px," + y + "px)";
    raf = requestAnimationFrame(bounce);
  }
  function start() {
    if (on || !items.length) return; on = true;
    idx = Math.floor(Math.random() * items.length);
    box.hidden = false; void box.offsetWidth; box.classList.add("on");
    duck(.5, 1);
    showClip(); swap = setInterval(showClip, 6500);
    if (!reduced()) { x = Math.random() * 200 + 20; y = Math.random() * 200 + 20; bounce(); }
    else logo.style.transform = "translate(24px,24px)";
  }
  function stop() {
    if (!on) return arm(); on = false;
    clearInterval(swap); cancelAnimationFrame(raf);
    box.classList.remove("on"); vids.forEach(function (v) { v.pause(); v.classList.remove("show"); });
    duck(1, .6);
    setTimeout(function () { if (!on) box.hidden = true; }, 800);
    arm();
  }
  ["mousemove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"].forEach(function (ev) {
    window.addEventListener(ev, function (e) { if (on) { if (ev === "keydown") e.preventDefault(); stop(); } else arm(); }, { passive: ev !== "keydown", capture: true });
  });
  arm();
});

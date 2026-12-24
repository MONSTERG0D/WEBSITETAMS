/* What the visitor chose. It is kept in this browser (localStorage "tas"). S is one object for the whole visit: change it, then save(). */
var UI = {
  riot: { name: "Riot", music: "Electric Guitar", color: "#0b0b0d" },
  noir: { name: "Noir", music: "Smooth Jazz", color: "#0e1424" },
  village: { name: "Village", music: "Ambient Village", color: "#efe6d2" }
};
var DEF = { ui: "noir", track: "noir", link: true, vol: 55, sfx: false, amb: false, cvd: "none", bright: 100, text: 100, motion: "", links: false, music: false, lang: "en", idle: false, uiPicked: false, intro: false, v: 3 };
var S = {};
try { S = JSON.parse(localStorage.getItem("tas") || "{}"); } catch (e) { S = {}; }
var oldSave = S.v;
Object.keys(DEF).forEach(function (k) { if (S[k] === undefined) S[k] = DEF[k]; });
if (oldSave === undefined) S.sfx = false;   /* v3.4: sound starts off; saves from before v3.4 had click sounds on by default */
/* Saves from before version 4: the look used to change with the clock, and the intro and the screensaver came by themselves.
   Now everyone sees Noir until they pick another look, and those two wait to be switched on in Settings. */
if (!(oldSave >= 3)) { S.idle = false; S.intro = false; S.v = 3; if (!S.uiPicked) S.ui = "noir"; }
if (!UI[S.ui]) S.ui = "noir";
if (S.link || !UI[S.track]) S.track = S.ui;
function save() { try { localStorage.setItem("tas", JSON.stringify(S)); } catch (e) {} }
function reduced() { return sysReduce || S.motion === "reduce"; }
/* Films stay pictures and nothing loads by itself: motion is switched off, the browser saves data, or the line is very slow. */
function calm() { var net = navigator.connection || {}; return reduced() || net.saveData === true || /2g/.test(net.effectiveType || ""); }

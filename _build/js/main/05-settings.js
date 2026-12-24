/* What the visitor chose. It is kept in this browser (localStorage "tas"). S is one object for the whole visit: change it, then save(). */
var UI = {
  riot: { name: "Riot", music: "Electric Guitar", color: "#0b0b0d" },
  noir: { name: "Noir", music: "Smooth Jazz", color: "#0e1424" },
  village: { name: "Village", music: "Ambient Village", color: "#efe6d2" }
};
var DEF = { ui: "riot", track: "riot", link: true, vol: 55, sfx: false, amb: false, cvd: "none", bright: 100, text: 100, motion: "", links: false, music: false, lang: "en", idle: true, uiPicked: false, intro: true, v: 2 };
var S = {};
try { S = JSON.parse(localStorage.getItem("tas") || "{}"); } catch (e) { S = {}; }
var oldSave = S.v;
Object.keys(DEF).forEach(function (k) { if (S[k] === undefined) S[k] = DEF[k]; });
if (oldSave === undefined) S.sfx = false;   /* v3.4: sound starts off; saves from before v3.4 had click sounds on by default */
function timeUI() { var h = new Date().getHours(); return h >= 5 && h < 12 ? "village" : h >= 12 && h < 18 ? "riot" : "noir"; }
if (!S.uiPicked) { S.ui = timeUI(); if (S.link) S.track = S.ui; }
if (!UI[S.ui]) S.ui = "riot";
if (!UI[S.track]) S.track = S.ui;
function save() { try { localStorage.setItem("tas", JSON.stringify(S)); } catch (e) {} }
function reduced() { return sysReduce || S.motion === "reduce"; }

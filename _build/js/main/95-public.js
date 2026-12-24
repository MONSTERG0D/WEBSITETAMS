/* The last part: put the chosen look on the page, then list what page files may use.
   A page file reads these at its top, inside TAS.ready(function () { ... }). Does it need one more? Add the name here.
   Anything that changes while the page is open is a function (TAS.playing(), TAS.menuOpen()), so a page file never holds an old value. */
applyVisual(); syncMusicUI();
if (!introBox) root.classList.add("ready");   // on Home the intro script does this

var names = {
  // the page
  doc: doc, root: root, ROOT: ROOT,            // document, <html>, the path back to the site's root ("" or "../")
  $: $, $$: $$, ss: ss,                        // one element, a list of elements, sessionStorage: ss(key) reads, ss(key, value) writes
  canHover: canHover, reduced: reduced,        // a mouse is in use; reduced() is true when motion is switched off
  calm: calm,                                  // true when films should stay pictures: motion off, data saver on, or a very slow line
  announce: announce,                          // says a line to screen readers
  on: on, emit: emit,                          // messages: "interface", "start", "skip-intro" (00-helpers.js)
  WA: WA, MAIL: MAIL,                          // WhatsApp number, email address
  // settings and languages
  S: S, save: save, UI: UI,                    // the visitor's choices (change S, then save()), and the three interfaces
  T: T,                                        // T("English text") in the visitor's language
  // music and sound
  playing: function () { return playing; },    // is music playing?
  playMusic: playMusic, stopMusic: stopMusic, duck: duck,   // duck(share, seconds): quieter for a while; duck(1, 1) brings it back
  sfx: sfx, tone: tone, sound: sound,          // sfx("click" | "hover" | "open" | "close" | "switch"); sound() wakes audio, or null while sounds are off
  unlock: unlock,                              // call it on the first press, before playing anything
  reading: function () { return reading; },    // is the page being read aloud?
  // layers
  menuOpen: menuOpen, panelOpen: panelOpen, playerOpen: playerOpen, introOpen: introOpen,
  openPause: openPause, closePause: closePause, openPanel: openPanel, openPlayer: openPlayer,   // the menu, the settings panel, the player (openPlayer(element with data-play))
  trap: trap,                                  // trap(box, event) keeps Tab inside an open layer
  backCloses: backCloses,                      // Android's Back closes a layer: var letGo = backCloses(close) when it opens, letGo() when it closes
  // smaller things
  loadVid: loadVid,                            // gives a <video data-src> its source
  wholeFilm: wholeFilm,                        // wholeFilm(video, address, then): fetches a film whole and hands it over from memory
  signedInHint: signedInHint, paintAccount: paintAccount   // looks signed in (a cookie, only a hint); paintAccount(true | false) sets the header, menu and footer links
};
Object.keys(names).forEach(function (k) { TAS[k] = names[k]; });

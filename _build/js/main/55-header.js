/* The header: its border while scrolling, how it makes room, and the sign-in links (header, menu, footer). */
var head = $(".site-head");
function onScroll() { if (head) head.classList.toggle("scrolled", window.scrollY > 8); }
window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

/* Long words, the wide letters of Riot or bigger text: then name, links and buttons don't fit side by side, and the last button would
   stand outside the screen. One step after the other until it fits: "snug" everything moves closer together, "slim" the links go into
   the menu as they do on phones, "bare" the button does too (it stands in the menu). */
function fitHead() {
  var row = head && $(".wrap", head), steps = ["snug", "slim", "bare"], i = 0; if (!row) return;
  var out = function () { var a = row.getBoundingClientRect(), b = row.lastElementChild.getBoundingClientRect(), pad = parseFloat(getComputedStyle(row).paddingLeft); return b.right > a.right - pad + 1 || b.left < a.left + pad - 1; };
  steps.forEach(function (c) { head.classList.remove(c); });
  while (i < steps.length && out()) head.classList.add(steps[i++]);
}
window.addEventListener("resize", fitHead); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fitHead);

/* header, menu and footer links say "Account" while signed in. The tas_in cookie is only a hint
   for this label; the real session cookie cannot be read by scripts. */
var links = $$("[data-acct-link]");
function paintAccount(on) {
  var s = T(on ? "Account" : "Sign in");
  links.forEach(function (a) { var t = $(".acct-t", a); if (t) t.textContent = s; a.setAttribute("aria-label", s); a.classList.toggle("on", !!on); });
}
function signedInHint() { return /(?:^|;\s*)tas_in=1(?:;|$)/.test(doc.cookie); }
paintAccount(signedInHint());

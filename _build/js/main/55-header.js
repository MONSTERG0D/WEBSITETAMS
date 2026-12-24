/* The header: its border while scrolling, and the sign-in links (header, menu, footer). */
var head = $(".site-head");
function onScroll() { if (head) head.classList.toggle("scrolled", window.scrollY > 8); }
window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

/* header, menu and footer links say "Account" while signed in. The tas_in cookie is only a hint
   for this label; the real session cookie cannot be read by scripts. */
var links = $$("[data-acct-link]");
function paintAccount(on) {
  var s = T(on ? "Account" : "Sign in");
  links.forEach(function (a) { var t = $(".acct-t", a); if (t) t.textContent = s; a.setAttribute("aria-label", s); a.classList.toggle("on", !!on); });
}
function signedInHint() { return /(?:^|;\s*)tas_in=1(?:;|$)/.test(doc.cookie); }
paintAccount(signedInHint());

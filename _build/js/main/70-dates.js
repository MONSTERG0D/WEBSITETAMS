/* Dates and clocks: the ninety-day grid (Home, Work), the footer's clock and year, dates in the visitor's language. */
$$("[data-days-start]").forEach(function (svg) {
  var start = new Date(svg.getAttribute("data-days-start") + "T00:00:00+05:30");
  var d = Math.max(0, Math.min(90, Math.floor((Date.now() - start.getTime()) / 86400000) + 1));
  $$(".days circle", svg).forEach(function (c, i) { if (i < d - 1) c.classList.add("d"); else if (i === d - 1) c.classList.add("today"); });
  var l = $("[data-days-label]", svg); if (l) l.textContent = d >= 90 ? "90 / 90 — COMPLETE" : "DAY " + d + " / 90";
});
var clock = $("[data-clock]");
if (clock) { var tick = function () { try { clock.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date()) + " IST"; } catch (e) {} }; tick(); setInterval(tick, 30000); }
$$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
$$("time[data-fmt-date]").forEach(function (t) {
  try { t.textContent = new Date(t.getAttribute("datetime") + "T00:00:00").toLocaleDateString(S.lang, { year: "numeric", month: "long", day: "numeric" }); } catch (e) {}
});

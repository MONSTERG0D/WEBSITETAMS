/* Dates: the ninety-day grid, the year in the footer, dates written the way the visitor's language writes them. */
$$("[data-days-start]").forEach(function (svg) {
  var start = new Date(svg.getAttribute("data-days-start") + "T00:00:00+05:30");
  var d = Math.max(0, Math.min(90, Math.floor((Date.now() - start.getTime()) / 86400000) + 1));
  $$(".days circle", svg).forEach(function (c, i) { if (i < d - 1) c.classList.add("d"); else if (i === d - 1) c.classList.add("today"); });
  var l = $("[data-days-label]", svg); if (l) l.textContent = d >= 90 ? "90 / 90 — COMPLETE" : "DAY " + d + " / 90";
});
$$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
$$("time[data-fmt-date]").forEach(function (t) {
  try { t.textContent = new Date(t.getAttribute("datetime") + "T00:00:00").toLocaleDateString(S.lang === "en" ? "en-GB" : S.lang, { year: "numeric", month: "long", day: "numeric" }); } catch (e) {}
});

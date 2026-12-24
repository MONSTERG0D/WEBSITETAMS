/* Prices that are written into a page (Services, Start a project), in the visitor's language and number style.
   data-price="reels"      the price of a service, as in the price list
   data-from="reels"       "From ₹200": its lowest price
   data-inr="200-500"      an amount, or low-high, in rupees */
TAS.ready(function () {
  var $$ = TAS.$$, T = TAS.T, CAT = TAS.shop.CAT, inr = TAS.shop.inr, inrRange = TAS.shop.inrRange, basePrice = TAS.shop.basePrice;
  if (!CAT) return;
  var items = CAT.data.items;
  $$("[data-price]").forEach(function (p) { var it = items[p.getAttribute("data-price")]; if (it) p.textContent = basePrice(it); });
  $$("[data-from]").forEach(function (p) { var it = items[p.getAttribute("data-from")]; if (it) p.textContent = T("From {p}").replace("{p}", inr(it.min)); });
  $$("[data-inr]").forEach(function (p) { var v = p.getAttribute("data-inr").split("-"); p.textContent = v[0] === v[1] ? inr(+v[0]) : inrRange(+v[0], +v[1]); });
});

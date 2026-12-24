/* Admin, for the owner only: orders, messages, payments, users, deletions, and the drawer for one order. The server refuses everyone else. */
TAS.ready(function () {
  var doc = TAS.doc, $ = TAS.$, $$ = TAS.$$, S = TAS.S, T = TAS.T, sfx = TAS.sfx, reduced = TAS.reduced, CAT = TAS.shop.CAT,
    inr = TAS.shop.inr, inrRange = TAS.shop.inrRange, estText = TAS.shop.estText, basePrice = TAS.shop.basePrice,
    catItem = TAS.shop.catItem, orderName = TAS.shop.orderName, timingName = TAS.shop.timingName, partName = TAS.shop.partName,
    ORDER_ST = TAS.shop.ORDER_ST, PART_ST = TAS.shop.PART_ST, SHOP_ERR = TAS.shop.SHOP_ERR, shopError = TAS.shop.shopError,
    apiCall = TAS.shop.apiCall, sheet = TAS.shop.sheet, twoStep = TAS.shop.twoStep;

  var box = $("[data-adm]"); if (!box) return;
  var status = $("[data-adm-status]", box), views = $$("[data-view]", box), q = $("[data-adm-q]", box), csv = $("[data-csv]", box);
  var thead = $("thead tr", box), tbody = $("tbody", box), shown = $("[data-adm-shown]", box), empty = $("[data-adm-empty]", box), region = $("[data-adm-region]", box);
  var msgs = $("[data-adm-msgs]", box), tab = "orders", timer = null, seq = 0;
  function show(name) { views.forEach(function (v) { v.hidden = v.getAttribute("data-view") !== name; }); }
  function note(t, cls) { status.className = "form-status acct-status" + (cls ? " " + cls : ""); status.textContent = t || ""; }
  function day(ts) { if (!ts) return "—"; try { return new Date(ts * 1000).toLocaleString(S.lang, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } }
  function money(minor, cur) {
    if (minor === null || minor === undefined) return "—";
    try { return new Intl.NumberFormat(S.lang, { style: "currency", currency: cur || "INR", maximumFractionDigits: minor % 100 ? 2 : 0 }).format(minor / 100); } catch (e) { return (cur || "INR") + " " + (minor / 100); }
  }
  var gone = function (e) { return /@deleted\.invalid$/.test(e || ""); };          // an account whose data was deleted (step 6)
  var mail = function (r) { return gone(r.email) ? T("Deleted account") : r.email; };
  function who(r) { return r.name ? r.name + " · " + mail(r) : mail(r); }
  var PAY_ST = { created: "Started", submitted: "Waiting for check", confirmed: "Confirmed", rejected: "Rejected", failed: "Failed", refunded: "Refunded" };
  var USER_ST = { active: "Active", blocked: "Blocked", deleted: "Deleted" };
  var DEL_ST = { requested: "Waiting", cancelled: "Cancelled", done: "Deleted" };
  var st = function (map) { return function (r) { return { text: T(map[r.status] || r.status), s: r.status }; }; };
  var COLS = {
    deletions: [["Name", function (r) { return r.name || "—"; }], ["Email", mail], ["Status", st(DEL_ST)], ["Requested", function (r) { return day(r.created_at); }],
      ["Open orders", "open_orders"], ["Action", function () { return ""; }]],
    users: [["Name", function (r) { return r.name || "—"; }], ["Email", mail],
      ["Signed in with", function (r) { return (r.signup_method === "google" ? "Google" : T("Email code")) + (r.signup_method !== "google" && r.google === "yes" ? " + Google" : ""); }],
      ["Status", st(USER_ST)], ["Orders", "orders"], ["Signed up", function (r) { return day(r.created_at); }], ["Last login", function (r) { return day(r.last_login_at); }]],
    orders: [["Order no.", "ref"], ["Title", "title"], ["Customer", who], ["Status", st(ORDER_ST)], ["When", function (r) { return timingName(r.timing) || "—"; }], ["Amount", function (r) { return money(r.amount_minor, r.currency); }], ["Created", function (r) { return day(r.created_at); }]],
    payments: [["Order no.", "ref"], ["UPI reference", function (r) { return r.reference || "—"; }], ["Customer", who], ["Status", st(PAY_ST)], ["Amount", function (r) { return money(r.amount_minor, r.currency); }], ["Created", function (r) { return day(r.created_at); }], ["Confirmed on", function (r) { return day(r.confirmed_at); }]]
  };
  /* The owner is signed out after a while without use. Any answer can then be "signed_out": show the way back in. */
  function call(path, body) {
    return apiCall(path, body).then(function (j) {
      if (j && j.error && j.error.code === "signed_out") {
        var a = $("[data-adm-in]", box); if (a) a.href = "account.html?next=" + encodeURIComponent("/admin.html?tab=" + tab);
        if (dsh && dsh.isOpen()) dsh.close();
        note(""); show("out");
      }
      return j;
    });
  }
  function get(path) { return call(path); }
  function url(kind, extra) { var v = q.value.trim(); return "admin/" + kind + "?" + (v ? "q=" + encodeURIComponent(v) + "&" : "") + (extra || ""); }
  /* a "Delete data" button for an open deletion request (tap twice) */
  function delButton(r) {
    var b = doc.createElement("button"), sp = doc.createElement("span");
    b.type = "button"; b.className = "btn btn--small btn--ghost"; sp.textContent = T("Delete data"); b.appendChild(sp);
    twoStep(b, "Delete data", "Tap again to confirm", function () {
      b.disabled = true;
      call("admin/deletion", { id: r.id }).then(function (j) {
        b.disabled = false;
        if (!j.ok) return note(shopError(j), "err");
        var sent = j.email && j.email.ok;
        load().then(function () {                    // reload first: loading clears the message line
          note(sent ? T("Data deleted. The person has been told. ✅") : T("Data deleted, but the email didn’t go out: {e}").replace("{e}", (j.email && j.email.error) || "?"), sent ? "ok" : "err");
        });
      });
    });
    return b;
  }
  /* ---------- messages: everything in them is typed by strangers, so it only ever goes on the page as text */
  var KIND = { message: "Message", quote: "Price request", feedback: "Feedback" };
  var MSG_ST = { "new": "New", done: "Done", spam: "Spam" };
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  function waLink(n) { var d = String(n).replace(/\D/g, "").replace(/^0+/, ""); return d.length === 10 ? "91" + d : d; }   // ten digits: an Indian number without its country code
  function drawMessage(m) {
    var li = el("li", "adm-msg"), head = el("div", "adm-msg-h"), who2 = el("b", "", m.name || T("No name")); who2.dir = "auto";
    li.setAttribute("data-s", m.status);
    head.appendChild(who2); head.appendChild(el("span", "muted", T(KIND[m.kind] || m.kind) + " · " + day(m.created_at)));
    if (m.status !== "new") head.appendChild(el("span", "adm-st", T(MSG_ST[m.status] || m.status)));
    li.appendChild(head);
    if (m.rating) { var st = el("p", "adm-stars", "★★★★★".slice(0, m.rating) + "☆☆☆☆☆".slice(m.rating)); st.setAttribute("role", "img"); st.setAttribute("aria-label", T("{n} of 5 stars").replace("{n}", m.rating)); li.appendChild(st); }
    var facts = [["Topic", m.topic], ["Services", (m.services || []).map(function (x) { return TAS.shop.itemName(x); }).join(", ")], ["Liked", (m.likes || []).concat((m.liked || []).map(function (x) { return T(x); })).join(", ")],
      ["Budget", m.budget ? T(m.budget) : ""], ["When", m.timing ? timingName(m.timing) : ""], ["Country", m.country]].filter(function (f) { return f[1]; });
    if (m.body) { var b = el("p", "adm-msg-b", m.body); b.dir = "auto"; li.appendChild(b); }
    if (facts.length) { var dl = el("dl", "ao-dl"); facts.forEach(function (f) { dl.appendChild(el("dt", "", T(f[0]))); var dd = el("dd", "", f[1]); dd.dir = "auto"; dl.appendChild(dd); }); li.appendChild(dl); }
    if (!m.mailed && m.status !== "spam") li.appendChild(el("p", "mini ad-warn", T("No email went out for this one.")));
    var row = el("div", "m-links");
    function link(href, text, solid) { var a = el("a", "btn btn--small" + (solid ? " btn--solid" : ""), text); a.href = href; if (/^https/.test(href)) { a.target = "_blank"; a.rel = "noopener"; } row.appendChild(a); }
    if (m.email) link("mailto:" + encodeURIComponent(m.email).replace(/%40/g, "@") + "?subject=" + encodeURIComponent("THE AAMIR SHEIKH"), T("Reply by email"), m.status === "new");
    if (m.contact && /\d{7}/.test(m.contact.replace(/\D/g, ""))) link("https://wa.me/" + waLink(m.contact), "WhatsApp " + m.contact, m.status === "new" && !m.email);
    else if (m.contact) li.appendChild(el("p", "", m.contact));
    function button(label, action, twice) {
      var btn = el("button", "btn btn--small btn--ghost"), sp = el("span", "", T(label)); btn.type = "button"; btn.appendChild(sp);
      var go = function () {
        $$("button", li).forEach(function (x) { x.disabled = true; });
        call("admin/messages", { id: m.id, action: action }).then(function (j) {
          if (!j.ok) { $$("button", li).forEach(function (x) { x.disabled = false; }); return note(shopError(j), "err"); }
          load().then(function () { sfx("switch"); });
        });
      };
      if (twice) twoStep(btn, label, "Tap again to confirm", go); else btn.addEventListener("click", go);
      row.appendChild(btn);
    }
    if (m.status === "new") { button("Done", "done"); button("Spam", "spam"); } else button("Mark as new", "reopen");
    button("Delete", "delete", true);
    li.appendChild(row);
    return li;
  }
  function drawMessages(j, term) {
    msgs.textContent = ""; msgs.hidden = !j.rows.length; region.hidden = true;
    j.rows.forEach(function (m) { msgs.appendChild(drawMessage(m)); });
    shown.textContent = j.total ? T("Showing {n} of {t}").replace("{n}", j.shown).replace("{t}", j.total) : "";
    empty.textContent = T(j.setup ? "Messages arrive by mail for now. Run the new migration to keep them here." : term ? "Nothing matches that search." : "Nothing here yet."); empty.hidden = j.rows.length > 0;
  }
  function draw(j, term) {
    msgs.hidden = true;
    if (tab === "messages") return drawMessages(j, term);
    var cols = COLS[tab];
    thead.textContent = ""; tbody.textContent = "";
    cols.forEach(function (c) { var th = doc.createElement("th"); th.scope = "col"; th.textContent = T(c[0]); thead.appendChild(th); });
    j.rows.forEach(function (r) {
      var tr = doc.createElement("tr");
      cols.forEach(function (c) {
        var td = doc.createElement("td"), v = typeof c[1] === "function" ? c[1](r) : r[c[1]];
        if (v && typeof v === "object") { td.textContent = v.text; td.setAttribute("data-s", v.s); td.className = "adm-st"; } else td.textContent = v === null || v === undefined || v === "" ? "—" : String(v);
        if (tab === "deletions" && c[0] === "Action") { td.textContent = ""; if (r.status === "requested") td.appendChild(delButton(r)); }
        if ((tab === "orders" || tab === "payments") && c[1] === "ref") { td.textContent = ""; var ob = doc.createElement("button"); ob.type = "button"; ob.className = "adm-open link"; ob.setAttribute("data-ref", r.ref); ob.textContent = r.ref; td.appendChild(ob); tr.classList.add("adm-click"); }
        if (td.className !== "adm-st") td.dir = "auto";   // emails, references and English titles keep their own direction in Arabic
        td.setAttribute("data-label", T(c[0])); tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    shown.textContent = j.total ? T("Showing {n} of {t}").replace("{n}", j.shown).replace("{t}", j.total) : "";
    empty.textContent = T(term ? "Nothing matches that search." : "Nothing here yet."); empty.hidden = j.rows.length > 0;
    region.hidden = !j.rows.length;
  }
  function load() {
    var my = ++seq, term = q.value.trim();
    csv.href = "/api/" + url(tab, "format=csv");
    region.setAttribute("aria-label", T({ users: "Users", orders: "Orders", messages: "Messages", payments: "Payments", deletions: "Deletions" }[tab]));
    return get(url(tab)).then(function (j) {
      if (my !== seq) return;                       // a newer search already answered
      if (!j.ok) { if (!j.error || j.error.code !== "signed_out") note(T("Couldn’t load this list."), "err"); return; }
      note(""); draw(j, term);
      if (!term) { var n = $('[data-count="' + tab + '"]', box); if (n) n.textContent = (j.waiting !== undefined ? j.waiting : j.total) || ""; }
    });
  }
  /* ---------- one order: details, price and parts, status, private note, history (v3.8) */
  var dEl = $("[data-adm-order]"), dsh = dEl ? sheet(dEl) : null, dCur = null, dBusy = false, split = "100";
  var HIST = { "order.created": "Order placed", "order.priced": "Price set", "order.part_opened": "Asked for the next part", "order.status": "Status changed", "order.note": "Note saved", "order.cancelled": "Cancelled by the customer",
    "payment.submitted": "UPI reference received", "payment.confirmed": "Payment confirmed", "payment.rejected": "Payment rejected" };
  var MOVE = { in_progress: "Start work", delivered: "Mark delivered", cancelled: "Cancel order" };
  function dq(s) { return $(s, dEl); }
  function dnote(t, cls) { var st = dq("[data-ad-status]"); st.className = "form-status acct-status" + (cls ? " " + cls : ""); st.textContent = t || ""; }
  function dfact(dl, k, v) { if (!v && v !== 0) return; var dt = doc.createElement("dt"), dd = doc.createElement("dd"); dt.textContent = T(k); dd.textContent = v; dd.dir = "auto"; dl.appendChild(dt); dl.appendChild(dd); }
  function rupeeParts() { return $$("[data-ad-parts] input", dEl).map(function (i) { return Math.max(0, Math.round(+i.value || 0)); }); }
  function splitInto(total, how) {
    if (!(total > 0)) return [Math.max(0, total || 0)];
    if (how === "lakh") {
      var n = Math.ceil(total / 100000), base = Math.floor(total / n), out = [];
      for (var k = 0; k < n; k++) out.push(base + (k < total - base * n ? 1 : 0));
      return out;
    }
    var pc = how.split(",").map(Number), acc = 0, res = pc.map(function (x, k) { if (k === pc.length - 1) return total - acc; var v = Math.round(total * x / 100); acc += v; return v; });
    return res.filter(function (v) { return v > 0; });
  }
  function drawParts(list) {
    var ol = dq("[data-ad-parts]"); ol.textContent = "";
    list.forEach(function (r, k) {
      var li = doc.createElement("li"), lab = doc.createElement("label"), sp = doc.createElement("span"), inp = doc.createElement("input");
      sp.textContent = partName(k + 1, list.length); inp.type = "number"; inp.min = "0"; inp.step = "1"; inp.inputMode = "numeric"; inp.dir = "ltr"; inp.value = r;
      lab.className = "fld"; lab.appendChild(sp); lab.appendChild(inp); li.appendChild(lab); ol.appendChild(li);
    });
    ol.hidden = list.length < 2;
    partsInfo();
  }
  function partsInfo() {
    var list = rupeeParts(), sum = list.reduce(function (a, b) { return a + b; }, 0), typed = Math.round(+dq("[data-ad-total]").value || 0);
    var txt = list.length > 1 ? T("Total {p} in {n} parts.").replace("{p}", inr(sum)).replace("{n}", list.length) : "";
    if (list.length > 1 && sum !== typed) txt += " " + T("The parts add up to {p}, not {t}.").replace("{p}", inr(sum)).replace("{t}", inr(typed));
    dq("[data-ad-sum]").textContent = txt;
    dq("[data-ad-warn]").hidden = !list.some(function (r) { return r > 100000; });
    dq("[data-ad-send-t]").textContent = T(sum === 0 ? "Accept for free" : "Send the price");
  }
  function drawDrawer(o) {
    dCur = o; var i = o.info || {}, it = catItem(i.service);
    dq("[data-ad-ref]").textContent = o.ref;
    dq("[data-ad-st]").textContent = T(ORDER_ST[o.status] || o.status);
    dq("[data-ad-name]").textContent = orderName(o);
    var dl = dq("[data-ad-facts]"); dl.textContent = "";
    dfact(dl, "Source", T(i.source === "form" ? "Order form" : "Services page"));
    dfact(dl, "When", timingName(i.timing));
    var tierRow = it && it.tiers ? it.tiers.filter(function (t) { return t.id === i.tier; })[0] : null;
    if (it) dfact(dl, "Base price", (tierRow ? inrRange(tierRow.min, tierRow.max) : basePrice(it)) + (it.unit ? " " + T(CAT.data.unitWords[String(it.unit)]) : ""));
    dfact(dl, o.amount_minor === null || o.amount_minor === undefined ? "Estimate" : "Price", o.amount_minor === 0 ? T("Free") : o.amount_minor !== null && o.amount_minor !== undefined ? money(o.amount_minor, o.currency) : i.est || it ? estText(i.est) : "");
    if (i.free) dfact(dl, "Note", T("First thumbnail: free"));
    if (i.source === "form") { dfact(dl, "Budget", i.budget ? T(i.budget) : ""); dfact(dl, "Liked", (i.likes || []).join(", ")); dfact(dl, "On the form", [i.name, i.contact].filter(Boolean).join(" · ")); }
    dfact(dl, "Created", day(o.created_at));
    if (o.priced_at) dfact(dl, "Priced", day(o.priced_at));
    // customer: email and WhatsApp as links
    var cu = dq("[data-ad-cust]"); cu.textContent = "";
    if (o.customer) {
      var nm = doc.createElement("b"); nm.textContent = o.customer.name || "—"; cu.appendChild(nm); cu.appendChild(doc.createElement("br"));
      if (gone(o.customer.email)) cu.appendChild(doc.createTextNode(T("Deleted account")));
      else { var ml = doc.createElement("a"); ml.className = "link"; ml.href = "mailto:" + o.customer.email + "?subject=" + encodeURIComponent(o.ref); ml.textContent = o.customer.email; ml.dir = "ltr"; cu.appendChild(ml); }
      if (i.phone) { cu.appendChild(doc.createElement("br")); var wa = doc.createElement("a"); wa.className = "link"; wa.target = "_blank"; wa.rel = "noopener"; wa.dir = "ltr"; wa.href = "https://wa.me/" + i.phone.replace(/\D/g, "").replace(/^0+/, ""); wa.textContent = "WhatsApp " + i.phone; cu.appendChild(wa); }
    }
    dq("[data-ad-brief]").textContent = o.brief || "—";
    // price: quick picks from the catalog, then the split
    var ps = dq("[data-ad-price]"); ps.hidden = !o.can.price;
    if (o.can.price) {
      var quick = dq("[data-ad-quick]"), picks = []; quick.textContent = "";
      var n = it && it.unit ? (i.units || 1) : 1;
      if (i.free) picks.push([T("Free"), 0]);
      if (it && it.kind === "fixed" && !i.tier) [100, 120, 130, 140, 150].forEach(function (pc) { picks.push(["×" + pc / 100, Math.round(it.min * n * pc / 100)]); });
      if (i.est && i.est.min) { picks.push([T("Low"), i.est.min]); if (i.est.max) picks.push([T("High"), i.est.max]); }
      picks.forEach(function (pk) {
        var b = doc.createElement("button"); b.type = "button"; b.className = "btn btn--small"; b.textContent = pk[0] + " · " + inr(pk[1]);
        b.addEventListener("click", function () { dq("[data-ad-total]").value = pk[1]; drawParts(splitInto(pk[1], split)); });
        quick.appendChild(b);
      });
      quick.hidden = !picks.length;
      var start = o.amount_minor !== null && o.amount_minor !== undefined ? Math.round(o.amount_minor / 100) : i.free ? 0 : i.est && i.est.min ? i.est.min : "";
      dq("[data-ad-total]").value = start; split = o.parts.length > 1 ? "custom" : "100";
      drawParts(o.parts.length > 1 ? o.parts.map(function (p) { return Math.round(p.amount_minor / 100); }) : [start === "" ? 0 : start]);
    }
    // payment plan
    var pb = dq("[data-ad-plan-box]"), pl = dq("[data-ad-plan]"); pl.textContent = ""; pb.hidden = !o.parts.length;
    o.parts.forEach(function (p) {
      var li = doc.createElement("li");
      [["o-t", partName(p.seq, o.parts.length)], ["o-s", T(p.checking ? "Waiting for check" : PART_ST[p.status] || p.status)], ["o-a", money(p.amount_minor, o.currency)]].forEach(function (c) {
        var s = doc.createElement("span"); s.className = c[0]; s.textContent = c[1]; if (c[0] === "o-s") s.setAttribute("data-s", p.status === "due" ? "pending" : p.status); li.appendChild(s);
      });
      pl.appendChild(li);
    });
    dq("[data-ad-next]").hidden = !o.can.next_part;
    dq("[data-ad-resend]").hidden = !o.can.resend;
    // payments: each UPI reference, with Mark paid / Reject while it waits
    var pays = o.payments || [], plist = dq("[data-ad-paylist]"); plist.textContent = ""; dq("[data-ad-pays]").hidden = !pays.length;
    pays.forEach(function (p) {
      var li = doc.createElement("li"), head = doc.createElement("p"), sub = doc.createElement("p"), st = doc.createElement("span");
      head.className = "ad-pay-h"; sub.className = "mini muted";
      var ref = doc.createElement("b"); ref.dir = "ltr"; ref.textContent = p.reference || T(p.provider === "manual" ? "Marked paid by hand" : "No reference");
      st.className = "adm-st"; st.setAttribute("data-s", p.status); st.textContent = T(PAY_ST[p.status] || p.status);
      head.appendChild(ref); head.appendChild(doc.createTextNode(" · " + money(p.amount_minor, p.currency) + " ")); head.appendChild(st);
      sub.textContent = (p.part ? partName(p.part, o.parts.length || 1) + " · " : "") + day(p.created_at) + (p.confirmed_at ? " → " + day(p.confirmed_at) : "");
      li.appendChild(head); li.appendChild(sub);
      if (p.status === "submitted") {
        var row = doc.createElement("div"), yes = doc.createElement("button"), no = doc.createElement("button"), ys = doc.createElement("span"), ns = doc.createElement("span");
        row.className = "m-links"; yes.type = no.type = "button"; yes.className = "btn btn--small btn--solid"; no.className = "btn btn--small btn--ghost";
        ys.textContent = T("Mark paid"); ns.textContent = T("Reject"); yes.appendChild(ys); no.appendChild(ns);
        yes.addEventListener("click", function () { act({ action: "confirm", payment_id: p.id }, T("Marked paid. The customer has been told. ✅")); });
        twoStep(no, "Reject", "Tap again to confirm", function () { act({ action: "reject", payment_id: p.id }, T("Rejected. The customer has been asked to check it. ✅")); });
        row.appendChild(yes); row.appendChild(no); li.appendChild(row);
      }
      plist.appendChild(li);
    });
    dq("[data-ad-markpaid]").hidden = !o.can.mark_paid; dq("[data-ad-mp-ref]").value = "";
    // status moves
    var mv = dq("[data-ad-moves]"), mb = dq("[data-ad-move-btns]"); mb.textContent = ""; mv.hidden = !o.can.status.length;
    o.can.status.forEach(function (to) {
      var b = doc.createElement("button"), sp = doc.createElement("span"); b.type = "button"; b.className = "btn btn--small" + (to === "cancelled" ? " btn--ghost" : ""); sp.textContent = T(MOVE[to]); b.appendChild(sp);
      var go = function () { act({ action: "status", status: to }, T("Saved. ✅")); };
      if (to === "cancelled") twoStep(b, MOVE[to], "Tap again to confirm", go); else b.addEventListener("click", go);
      mb.appendChild(b);
    });
    dq("[data-ad-note]").value = o.note || "";
    // history, newest first
    var hl = dq("[data-ad-hist]"); hl.textContent = "";
    (o.history || []).forEach(function (h) {
      var li = doc.createElement("li"), t = doc.createElement("span"), w = doc.createElement("span"), d = h.data || {};
      t.className = "ad-h-t"; t.textContent = day(h.at);
      var extra = h.action === "order.priced" ? " · " + (d.total === 0 ? T("Free") : inr(d.total)) + (d.parts > 1 ? " · " + T("{n} parts").replace("{n}", d.parts) : "")
        : h.action === "order.status" ? " · " + T(ORDER_ST[d.from] || d.from) + " → " + T(ORDER_ST[d.to] || d.to)
        : h.action === "order.part_opened" ? " · " + inr(d.amount) : h.action === "order.created" && d.amount ? " · " + inr(d.amount)
        : h.action === "order.email" && !d.ok && d.error ? " · " + d.error
        : /^payment\./.test(h.action) ? (d.reference ? " · " + d.reference : "") + (d.amount ? " · " + inr(d.amount) : "") : "";
      var what = h.action === "order.email" ? (d.to === "owner" ? (d.ok ? "Email to you: sent" : "Email to you failed") : (d.ok ? "Email to the customer: sent" : "Email to the customer failed")) : HIST[h.action] || h.action;
      w.textContent = T(what) + extra;
      if (h.action === "order.email" && !d.ok) li.classList.add("ad-h-bad"); li.appendChild(t); li.appendChild(w); hl.appendChild(li);
    });
    dq("[data-ad-body]").hidden = false;
  }
  function openOrder(ref) {
    if (!dsh) return;
    dq("[data-ad-ref]").textContent = ref; dq("[data-ad-body]").hidden = true; dnote(T("Checking…")); dsh.open();
    get("admin/order?ref=" + encodeURIComponent(ref)).then(function (j) {
      if (!j.ok) return dnote(shopError(j), "err");
      dnote(""); drawDrawer(j.order);
    });
  }
  function act(body, okText) {
    if (dBusy || !dCur) return; dBusy = true; body.ref = dCur.ref;
    $$("button", dEl).forEach(function (b) { b.disabled = true; });
    call("admin/order", body).then(function (j) {
      dBusy = false; $$("button", dEl).forEach(function (b) { b.disabled = false; });
      if (!j.ok) return dnote(shopError(j), "err");
      drawDrawer(j.order);
      if (j.email && !j.email.ok) dnote(T("Saved, but the email to the customer didn’t go out: {e}").replace("{e}", j.email.error || "?"), "err");
      else { dnote(okText, "ok"); sfx("switch"); }
      var card = $(".panel-card", dEl); if (card && card.scrollTo) card.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });   // the message sits at the top
      if (tab !== "users") load();
    });
  }
  if (dEl) {
    dq("[data-ad-total]").addEventListener("input", function () { var v = Math.round(+this.value || 0); drawParts(split === "custom" ? [v] : splitInto(v, split)); });
    $$("[data-split]", dEl).forEach(function (b) { b.addEventListener("click", function () { split = b.getAttribute("data-split"); drawParts(splitInto(Math.round(+dq("[data-ad-total]").value || 0), split)); }); });
    dq("[data-ad-parts]").addEventListener("input", function () { split = "custom"; partsInfo(); });
    dq("[data-ad-send]").addEventListener("click", function () {
      var list = rupeeParts(), sum = list.reduce(function (a, b) { return a + b; }, 0);
      if (list.length > 1 && list.some(function (r) { return r < 1; })) return dnote(T(SHOP_ERR.bad_parts), "err");
      if (list.length > 1) list = list.filter(function (r) { return r > 0; });
      act({ action: "price", parts: list.length ? list : [0] }, T(sum === 0 ? "Accepted. The customer has been told. ✅" : "Price sent to the customer. ✅"));
    });
    dq("[data-ad-next]").addEventListener("click", function () { act({ action: "next_part" }, T("Asked for the next part. ✅")); });
    dq("[data-ad-resend]").addEventListener("click", function () { act({ action: "resend" }, T("Email sent to the customer. ✅")); });
    twoStep(dq("[data-ad-mp]"), "Mark this part paid", "Tap again to confirm", function () {
      act({ action: "mark_paid", reference: dq("[data-ad-mp-ref]").value.trim() }, T("Marked paid. The customer has been told. ✅"));
    });
    dq("[data-ad-save-note]").addEventListener("click", function () { act({ action: "note", note: dq("[data-ad-note]").value }, T("Note saved. ✅")); });
  }
  tbody.addEventListener("click", function (e) {
    if (tab !== "orders" && tab !== "payments") return;
    var b = e.target.closest("[data-ref]") || e.target.closest("tr"); if (!b) return;
    var r = b.getAttribute("data-ref") || ($("[data-ref]", b) && $("[data-ref]", b).getAttribute("data-ref")); if (r) openOrder(r);
  });
  function pickTab(b) {
    tab = b.getAttribute("data-tab");
    $$("[data-tab]", box).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    return load();
  }
  $$("[data-tab]", box).forEach(function (b) {
    b.addEventListener("click", function () { q.value = ""; pickTab(b); });
  });
  q.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(load, 250); });
  q.addEventListener("keydown", function (e) { if (e.key === "Escape" && q.value) { e.stopPropagation(); q.value = ""; load(); } });
  get("auth/me").then(function (j) {
    if (!j.ok || !j.user) return show("out");
    if (!j.admin) return show("no");
    show("in");
    var here = new URLSearchParams(location.search), want = (here.get("order") || "").toUpperCase();   // the link in an order email
    var first = $('[data-tab="' + (here.get("tab") || "").replace(/[^a-z]/g, "") + '"]', box);           // the links in message and deletion emails
    if (/^TAS-[2-9A-HJ-NP-Z]{6}$/.test(want)) { pickTab($('[data-tab="orders"]', box)); openOrder(want); }
    else if (first) pickTab(first); else load();
    ["orders", "messages", "payments", "deletions"].forEach(function (k) { if (k !== tab) get("admin/" + k).then(function (r) { var n = $('[data-count="' + k + '"]', box); if (n && r.ok) n.textContent = (r.waiting !== undefined ? r.waiting : r.total) || ""; }); });
  });
});

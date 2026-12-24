/* The missions terminal: help, ls, open 2, whoami, contact, clear. Without JavaScript it is a plain list. */
TAS.ready(function () {
  var doc = TAS.doc, $ = TAS.$, $$ = TAS.$$, T = TAS.T, ROOT = TAS.ROOT, MAIL = TAS.MAIL, sfx = TAS.sfx, reduced = TAS.reduced;

  $$("[data-pterm]").forEach(function (box) {
    var out = $("[data-pterm-out]", box), form = $("[data-pterm-form]", box), inp = $("input", form), hint = $("[data-pterm-hint]", box);
    var items = $$(".pterm-ls a", box).map(function (a) { var m = a.textContent.match(/^(\d+)\s+(.*)$/); return { n: +m[1], t: m[2], h: a.getAttribute("href") }; });
    var hist = [], hi = 0;
    form.hidden = false; hint.hidden = false;
    function line(text, cls) { var p = doc.createElement("p"); if (cls) p.className = cls; p.textContent = text; out.appendChild(p); return p; }
    function echo(cmd) { var p = line("", "pterm-echo"); var pr = doc.createElement("span"); pr.className = "pterm-p"; pr.setAttribute("aria-hidden", "true"); pr.textContent = "aamir@tas:~$"; p.appendChild(pr); p.appendChild(doc.createTextNode(" " + cmd)); }
    function list() { var ul = doc.createElement("ul"); ul.className = "pterm-ls"; items.forEach(function (it) { var li = doc.createElement("li"), a = doc.createElement("a"); a.href = it.h; a.textContent = ("0" + it.n).slice(-2) + "  " + it.t; li.appendChild(a); ul.appendChild(li); }); out.appendChild(ul); }
    function run(raw) {
      var cmd = raw.trim(), lc = cmd.toLowerCase(); if (!cmd) return;
      echo(cmd);
      if (lc === "help" || lc === "?") line(T("Commands: ls · open 1–7 · whoami · contact · clear"));
      else if (lc === "ls" || lc === "ls missions" || lc === "dir") list();
      else if (lc === "clear" || lc === "cls") { out.textContent = ""; }
      else if (lc === "whoami") line(T("Motion designer, 3D artist and game developer — a computer science student at Tezpur University, Assam."));
      else if (lc === "contact") { var p = line(""), a = doc.createElement("a"); a.className = "link"; a.href = ROOT + "order.html"; a.textContent = T("Place an order"); p.appendChild(a); p.appendChild(doc.createTextNode(" · " + MAIL)); }
      else if (/^(open|cd|play)\s+/.test(lc)) {
        var q = lc.replace(/^(open|cd|play)\s+/, ""), it = items.filter(function (x) { return String(x.n) === q.replace(/^0+/, "") || x.t.toLowerCase().indexOf(q) === 0; })[0];
        if (!it) { line(T("No mission called “{q}”. Type ls.").replace("{q}", q), "pterm-err"); return; }
        line(T("Opening {name}…").replace("{name}", it.t)); sfx("switch");
        var target = doc.getElementById(it.h.slice(1));
        setTimeout(function () { if (target) { target.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" }); history.replaceState(null, "", it.h); } }, reduced() ? 0 : 350);
      }
      else if (lc === "sudo" || lc.indexOf("sudo ") === 0) line(T("Nice try."), "pterm-err");
      else line(T("Command not found: {c}. Type help.").replace("{c}", cmd), "pterm-err");
      out.scrollTop = out.scrollHeight;
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); var v = inp.value; if (v.trim()) { hist.push(v); hi = hist.length; } inp.value = ""; run(v); });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp" && hist.length) { e.preventDefault(); hi = Math.max(0, hi - 1); inp.value = hist[hi]; }
      else if (e.key === "ArrowDown" && hist.length) { e.preventDefault(); hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ""; }
    });
    box.addEventListener("click", function (e) { if (!e.target.closest("a") && !getSelection().toString()) inp.focus({ preventScroll: true }); });
  });
});

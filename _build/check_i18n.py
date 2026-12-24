#!/usr/bin/env python3
"""Lists every English text on the built pages that has no translation, the way the page script looks them up.
   python3 _build/check_i18n.py            all pages
   python3 _build/check_i18n.py index.html work/sundown-trail.html
Prints nothing but a count when all is well. Numbers, names in data-no-i18n and pure symbols are skipped."""
import os, re, sys
from html.parser import HTMLParser
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from core import ROOT
import i18n_all

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
# words that stay the same in every language
SAME = re.compile(r"^(?:[\W\d_]|Language: English|90 Day Progress|Echo Balancer|Arm Control Suite|Smart Bin|SIH|Team LUMOS|MIT|ISC|THE AAMIR SHEIKH|AAMIR|SHEIKH|THE|Aamir|Sheikh|Sundown Trail|FLOODGAME|Safed|Somna|Blender|Unreal Engine|Three\.js|WhatsApp|GitHub|Instagram|LinkedIn|Gmail|Google|PayPal|UPI|Noir|Riot|Village|EN|Esc|S|M|OK|3D|2D|4K|PC|C\+\+|JavaScript|HTML5|CSS3|Python|Arduino|After Effects|Premiere Pro|Premiere|DaVinci Resolve|Falkenrath|Jade Hollow|Copperbell|eYRC|TAS|Illustrator|Photoshop|Figma|VS Code|Chrome DevTools|2D Pincel|Krita|Sketchbook|OpenToonz|Adobe Animate|Cascadeur|Android Studio|Godot|WebGL|MPFB|MakeHuman|CoppeliaSim|IDE|PID|LQR|ESP32|LoRa|FastAPI|MongoDB|React Native|React|TypeScript|Copilot|Eli Rourke|Eli|Juniper|Lottie Ransome|Lottie|Sigrun Vik|Mae|Abel|Hollis|Android|iPhone|Mac)+$")

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.st = []; self.out = []; self.cap = None
    def skip(self): return any(s for _, s in self.st)
    def handle_starttag(self, t, a):
        a = dict(a)
        if self.cap is not None: self.cap[1].append(self.get_starttag_text())
        sk = t in ("script", "style", "svg", "textarea", "head", "noscript") or "data-no-i18n" in a or ("lang" in a and t != "html")
        if not (self.skip() or (sk and t not in ("textarea",))) :
            for k in ("aria-label", "placeholder", "alt"):
                if a.get(k): self.out.append((a[k], k))
        if t in VOID: return
        if self.cap is None and not self.skip() and not sk and (t in ("h1", "h2") or (t == "p" and "pull" in (a.get("class") or "").split())):
            self.cap = [t, [], len(self.st), len(self.out)]
        self.st.append((t, sk))
    def handle_startendtag(self, t, a): self.handle_starttag(t, a) if t in VOID else (self.handle_starttag(t, a), self.handle_endtag(t))
    def handle_endtag(self, t):
        if t in VOID: return
        while self.st:
            n, _ = self.st.pop()
            if n == t: break
        if self.cap is not None and len(self.st) == self.cap[2]:
            inner = re.sub(r"\s+", " ", "".join(self.cap[1])).strip()
            if "<" in inner: self.out.append(("html:" + inner, "block", self.cap[3], len(self.out)))
            self.cap = None
        elif self.cap is not None: self.cap[1].append(f"</{t}>")
    def handle_data(self, d):
        if self.cap is not None: self.cap[1].append(d.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))
        if self.skip(): return
        k = re.sub(r"\s+", " ", d).strip()
        if k: self.out.append((k, "text"))

def missing(path, data):
    pg = Page(); pg.feed(open(path, encoding="utf-8").read()); bad = []
    covered = set()
    for e in pg.out:                     # a translated heading covers the pieces inside it
        if e[1] == "block" and all(e[0] in data[l] for l in data): covered.update(range(e[2], e[3]))
    for i, e in enumerate(pg.out):
        if e[1] == "block" or i in covered: continue
        s = e[0]
        if SAME.match(s) or not re.search(r"[A-Za-z]{2}", s): continue
        no = [l for l in data if s not in data[l]]
        if no: bad.append((s, e[1], no))
    return bad

if __name__ == "__main__":
    data = i18n_all.tables(); args = sys.argv[1:]
    skip = {"sundown-trail", "90-day-progress", "truthbridge", "tests", "_build", "node_modules", ".git"}
    files = args or sorted(os.path.relpath(os.path.join(d, f), ROOT) for d, ds, fs in os.walk(ROOT) for f in fs if f.endswith(".html") and not skip & set(os.path.relpath(d, ROOT).split(os.sep)))
    files += [] if args else [f for f in ("sundown-trail/download/index.html",) if os.path.exists(os.path.join(ROOT, f))]
    seen, n = {}, 0
    for f in files:
        for s, kind, no in missing(os.path.join(ROOT, f), data):
            if s not in seen: seen[s] = (f, kind, no); n += 1
    for s, (f, kind, no) in seen.items(): print(f"{f}  [{kind}]  {s!r}" + ("" if len(no) == 8 else "  only missing: " + ",".join(no)))
    print(f"{n} texts without a translation on {len(files)} pages")

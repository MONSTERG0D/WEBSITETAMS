"""What every page shares: names and links, icons, the head, the header, the settings panel, the menu, the footer,
and page(), which puts a page together and writes it. Page text lives in _build/pages/."""
import html, json, os, re

import catalog as CAT   # the price list (v3.8): _build/catalog.py

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATD = CAT.data()
SITE = "https://theaamirsheikh.com"
BRAND = "THE AAMIR SHEIKH"
EMAIL = "ak4418561@gmail.com"
WHATSAPP = "918082285886"          # +91 80822 85886 (wa.me format, no +)
GITHUB = "https://github.com/MONSTERG0D"
INSTAGRAM = [("the_aamir_sheikh", "https://www.instagram.com/the_aamir_sheikh/"), ("stry.tas", "https://www.instagram.com/stry.tas/")]
# Empty until there is one. Fill it in, run the build, and it shows in the footer, on About and on Contact.
LINKEDIN = "https://www.linkedin.com/in/the-aamir-sheikh-3186b2366"                      # the full address: "https://www.linkedin.com/in/..."
CV = "assets/aamir-sheikh-cv.pdf"                            # the file, put in assets/ first: "assets/aamir-sheikh-cv.pdf"

def esc(s): return html.escape(s, quote=True)

# ---------------------------------------------------------------- icons (Lucide, ISC licence — see _build/icons/LICENSE-lucide.txt)
_ICONS = {}
def ico(name, cls=""):
    if name not in _ICONS:
        raw = open(os.path.join(ROOT, "_build", "icons", f"{name}.svg"), encoding="utf-8").read()
        raw = re.sub(r"\s+", " ", raw).strip()
        raw = re.sub(r'\s(width|height)="24"', "", raw)
        _ICONS[name] = raw.replace("<svg ", '<svg class="i ICLS" aria-hidden="true" focusable="false" ', 1)
    return _ICONS[name].replace("ICLS", cls)

# ---------------------------------------------------------------- the menu
PRIMARY = [("projects.html", "Work"), ("purpose.html", "About"), ("services.html", "Services"), ("contact.html", "Contact")]
LANGS = [("en", "English"), ("de", "Deutsch"), ("fr", "Français"), ("ja", "日本語"), ("es", "Español"), ("ru", "Русский"), ("ar", "العربية"), ("zh", "中文"), ("ko", "한국어")]

def primary_of(cur):
    """The menu link a page belongs to."""
    if cur.startswith("work/"): return "projects.html"
    if cur in ("inspirations.html",): return "purpose.html"
    if cur == "order.html": return "services.html"
    return cur

def nav_current(f, cur):
    if f == cur: return ' aria-current="page"'
    return ' aria-current="true"' if primary_of(cur) == f else ""

# ---------------------------------------------------------------- media
M = "assets/media/"
SD = "assets/img/sundown/"
B = "assets/img/blender/"
I = "assets/img/insp/"
# slug, title, a few words, year, shape (v = vertical 9:16, h and t = 16:9), streamed in 4K?
CLIPS = [
    ("money-follows", "Money Follows", "Vertical ad in 4K", "2026", "v", True),
    ("liquid-death", "Liquid Death", "Spec ad, motion graphics", "2026", "v", False),
    ("meant-to-be-felt", "Text Isn’t Just Text", "Kinetic type", "2026", "h", False),
    ("design-is-a-game", "Design Is Like a Game", "Kinetic type", "2026", "t", False),
    ("create-blue", "Create Something New", "Title design", "2026", "t", False),
    ("chalamet-edit", "Chalamet", "Fan edit, cut to the rhythm", "2026", "t", False),
]
CLIPS2 = [
    ("blind-justice", "Blind Justice", "3D motion", "", "h", False),
    ("drift-grade", "Drift", "Colour grade. Footage: 19Bozzy92", "", "h", False),
    ("drift-tracking", "Drift in the Rain", "Motion tracking. Footage: 19Bozzy92", "", "t", False),
    ("coca-cola-doc", "How Coca-Cola Sells", "Spec, remade after MagnatesMedia", "", "t", False),   # the film itself credits the original
    ("physics-robotics", "Physics × Robotics", "Glass panels in motion", "", "t", False),
    ("lego-engineering", "LEGO Engineering", "Spec, motion graphics", "", "t", False),
    ("this-is-my", "This Is My…", "Text motion", "", "t", False),
]
CLIP = {c[0]: c for c in CLIPS + CLIPS2}
HLS = {"money-follows": M + "money-follows/master.m3u8"}

def play_attrs(slug, p=""):
    c = CLIP[slug]
    a = f'data-play="{p}{M}{slug}.mp4" data-title="{esc(c[1])}" data-poster="{p}{M}{slug}.webp" data-ori="{"v" if c[4] == "v" else "h"}"'
    if slug in HLS: a += f' data-hls="{p}{HLS[slug]}"'
    return a

# ---------------------------------------------------------------- project art (theme-aware SVG)
def art(name):
    if name == "echo":
        return '''<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Line drawing of a self-balancing robot with a damped oscillation graph">
<defs><pattern id="eg" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" style="stroke:var(--a-grid)"/></pattern></defs>
<rect width="400" height="300" style="fill:var(--a-bg)"/><rect width="400" height="300" fill="url(#eg)"/>
<line x1="40" y1="221" x2="360" y2="221" style="stroke:var(--a-mute)"/>
<g fill="none" style="stroke:var(--a-ink)" stroke-width="2">
<g><animateTransform attributeName="transform" type="rotate" values="-9 170 205;7 170 205;-4 170 205;2.5 170 205;-1 170 205;0 170 205;0 170 205;-9 170 205" dur="6s" repeatCount="indefinite"/>
<rect x="164" y="92" width="12" height="113" rx="2"/><circle cx="170" cy="86" r="13"/><line x1="170" y1="40" x2="170" y2="64" stroke-dasharray="3 4" stroke-opacity=".5"/></g>
<circle cx="170" cy="205" r="16"/><circle cx="170" cy="205" r="3" style="fill:var(--a-ink)"/></g>
<path d="M226 150 C 238 110, 246 110, 256 150 S 270 182, 280 150 S 292 128, 300 150 S 310 164, 316 150 S 324 143, 330 150 S 338 154, 344 150 L 362 150" fill="none" style="stroke:var(--a-red)" stroke-width="2"/>
<g font-family="ui-monospace, Menlo, monospace" font-size="9" style="fill:var(--a-mute)" letter-spacing=".08em">
<text x="40" y="34">ECHO BALANCER · eYRC 2026–27</text><text x="226" y="100">θ(t) → 0</text><text x="226" y="198">PID · LQR</text></g></svg>'''
    if name == "arm":
        return '''<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Blueprint drawing of a robotic arm with gripper reaching a target">
<defs><pattern id="ag" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" style="stroke:var(--a-grid)"/></pattern></defs>
<rect width="400" height="300" style="fill:var(--a-bg)"/><rect width="400" height="300" fill="url(#ag)"/>
<path d="M30 232 A 150 150 0 0 1 310 170" fill="none" style="stroke:var(--a-mute)" stroke-dasharray="4 5"/>
<g fill="none" style="stroke:var(--a-ink)" stroke-width="2" stroke-linecap="round">
<rect x="120" y="240" width="80" height="14"/><line x1="100" y1="254" x2="220" y2="254"/>
<g><animateTransform attributeName="transform" type="rotate" values="0 160 232;-6 160 232;0 160 232" dur="5s" repeatCount="indefinite"/>
<line x1="160" y1="232" x2="196" y2="150"/><circle cx="160" cy="232" r="7" style="fill:var(--a-bg)"/>
<g><animateTransform attributeName="transform" type="rotate" values="0 196 150;10 196 150;0 196 150" dur="5s" repeatCount="indefinite"/>
<line x1="196" y1="150" x2="278" y2="122"/><circle cx="196" cy="150" r="6" style="fill:var(--a-bg)"/>
<circle cx="278" cy="122" r="5" style="fill:var(--a-bg)"/><path d="M282 116 l14 -6 l6 6 M282 128 l14 6 l6 -6"/></g></g></g>
<g style="stroke:var(--a-red)" stroke-width="1.5"><circle cx="318" cy="118" r="9" fill="none"/><line x1="304" y1="118" x2="332" y2="118"/><line x1="318" y1="104" x2="318" y2="132"/></g>
<g font-family="ui-monospace, Menlo, monospace" font-size="9" style="fill:var(--a-mute)" letter-spacing=".08em">
<text x="30" y="34">ARM CONTROL SUITE · SIM → REAL</text><text x="300" y="94">TARGET</text></g></svg>'''
    if name == "bin":
        return '''<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Drawing of a smart bin sending radio signals to a route map">
<rect width="400" height="300" style="fill:var(--a-bg)"/>
<g fill="none" style="stroke:var(--a-ink)" stroke-width="2"><path d="M86 130 h84 l-8 104 h-68 z"/><line x1="80" y1="122" x2="176" y2="122"/><line x1="112" y1="114" x2="144" y2="114"/></g>
<rect x="100" y="178" width="56" height="48" style="fill:var(--a-red)"/>
<g fill="none" style="stroke:var(--a-ink)" stroke-width="1.6">
<path d="M186 104 a 18 18 0 0 1 0 30"><animate attributeName="stroke-opacity" values=".2;1;.2" dur="1.8s" repeatCount="indefinite"/></path>
<path d="M196 94 a 32 32 0 0 1 0 50"><animate attributeName="stroke-opacity" values=".2;1;.2" dur="1.8s" begin=".3s" repeatCount="indefinite"/></path>
<path d="M206 84 a 46 46 0 0 1 0 70"><animate attributeName="stroke-opacity" values=".2;1;.2" dur="1.8s" begin=".6s" repeatCount="indefinite"/></path></g>
<path d="M250 230 L 278 180 L 330 196 L 316 120 L 362 92" fill="none" style="stroke:var(--a-mute)" stroke-dasharray="3 5"/>
<g style="fill:var(--a-ink)"><circle cx="250" cy="230" r="4"/><circle cx="278" cy="180" r="4"/><circle cx="330" cy="196" r="4"/><circle cx="362" cy="92" r="4"/></g>
<circle cx="316" cy="120" r="6" style="fill:var(--a-red)"><animate attributeName="r" values="5;8;5" dur="1.6s" repeatCount="indefinite"/></circle>
<g font-family="ui-monospace, Menlo, monospace" font-size="9" style="fill:var(--a-mute)" letter-spacing=".08em">
<text x="30" y="34">SMART BIN · SIH 2026 · TEAM LUMOS</text><text x="88" y="262">FILL 82%</text><text x="230" y="262">ROUTE → DRIVER APP</text></g></svg>'''
    if name == "flood":   # v3.13: FLOODGAME, a town under water (a domed pavilion, houses, a tree) and the waterline moving
        wa = "M0 196 C 30 190, 50 202, 80 196 S 130 190, 160 196 S 210 202, 240 196 S 290 190, 320 196 S 370 202, 400 196"
        wb = "M0 196 C 30 202, 50 190, 80 196 S 130 202, 160 196 S 210 190, 240 196 S 290 202, 320 196 S 370 190, 400 196"
        return f'''<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Line drawing of a town half under water, with a domed pavilion and a moving waterline">
<defs><pattern id="fg" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" style="stroke:var(--a-grid)"/></pattern></defs>
<rect width="400" height="300" style="fill:var(--a-bg)"/><rect width="400" height="300" fill="url(#fg)"/>
<g fill="none" style="stroke:var(--a-ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
<path d="M60 232 V152 h46 v80"/><path d="M54 154 L83 128 L112 154"/><rect x="70" y="166" width="10" height="14"/><rect x="88" y="166" width="10" height="14"/>
<path d="M120 232 V118 h40 v114"/><rect x="129" y="132" width="8" height="12"/><rect x="143" y="132" width="8" height="12"/><rect x="129" y="156" width="8" height="12"/><rect x="143" y="156" width="8" height="12"/>
<path d="M204 232 V176 h92 v56"/><path d="M214 176 V150 M238 176 V150 M262 176 V150 M286 176 V150"/><path d="M206 150 h88"/>
<path d="M214 150 C 216 116, 284 116, 286 150"/><path d="M250 117 V104"/><circle cx="250" cy="100" r="3"/>
<path d="M332 232 V170"/><circle cx="332" cy="157" r="16"/></g>
<path style="fill:var(--a-bg)" fill-opacity=".88" d="{wa} V300 H0 Z"><animate attributeName="d" dur="5s" repeatCount="indefinite" values="{wa} V300 H0 Z;{wb} V300 H0 Z;{wa} V300 H0 Z"/></path>
<path fill="none" style="stroke:var(--a-red)" stroke-width="2" d="{wa}"><animate attributeName="d" dur="5s" repeatCount="indefinite" values="{wa};{wb};{wa}"/></path>
<g fill="none" style="stroke:var(--a-mute)" stroke-dasharray="6 8"><line x1="24" y1="222" x2="376" y2="222"/><line x1="44" y1="246" x2="356" y2="246"/><line x1="74" y1="268" x2="326" y2="268"/></g>
<g font-family="ui-monospace, Menlo, monospace" font-size="9" style="fill:var(--a-mute)" letter-spacing=".08em">
<text x="30" y="34">FLOODGAME · UNREAL ENGINE 5 · PC + CONSOLE</text><text x="30" y="286">WATER ▲</text></g></svg>'''
    if name == "ninety":
        dots = "".join(f'<circle cx="{52 + (i % 15) * 21}" cy="{78 + (i // 15) * 25}" r="5.5"/>' for i in range(90))
        return ('<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A grid of ninety days, filled up to today" data-days-start="2026-09-23">'
                '<rect width="400" height="300" style="fill:var(--a-bg)"/>'
                f'<g class="days">{dots}</g>'
                '<g font-family="ui-monospace, Menlo, monospace" font-size="9" style="fill:var(--a-mute)" letter-spacing=".08em">'
                '<text x="52" y="44">90 DAY PROGRESS · ONE THING A DAY</text><text x="52" y="248" data-days-label>DAY — / 90</text></g></svg>')
    return ""

# ---------------------------------------------------------------- head / shell
# Runs before paint: restores interface, colour-vision mode, brightness and text size so nothing flashes.
# v3.11: who this site belongs to, in the form search engines read (home page only). Facts from this file only.
JSONLD = '<script type="application/ld+json">' + json.dumps({
    "@context": "https://schema.org",
    "@graph": [
        {"@type": "Person", "@id": SITE + "/#person", "name": BRAND, "url": SITE + "/", "email": "mailto:" + EMAIL,
         "image": SITE + "/assets/img/og.jpg",
         "jobTitle": "Motion designer, 3D artist and game developer",
         "description": "B.Tech Computer Science student at Tezpur University: motion design, 3D, games, robotics and web.",
         "affiliation": {"@type": "CollegeOrUniversity", "name": "Tezpur University"},
         "address": {"@type": "PostalAddress", "addressLocality": "Tezpur", "addressRegion": "Assam", "addressCountry": "IN"},
         "knowsAbout": ["Motion design", "Video editing", "Colour grading", "3D modelling", "Blender", "Game development", "Robotics", "Web development"],
         "sameAs": [GITHUB, *(u for _, u in INSTAGRAM), *([LINKEDIN] if LINKEDIN else [])]},
        {"@type": "WebSite", "@id": SITE + "/#website", "name": BRAND, "url": SITE + "/", "publisher": {"@id": SITE + "/#person"},
         "inLanguage": ["en", "de", "fr", "ja", "es", "ru", "ar", "zh", "ko"]},
    ]}, ensure_ascii=False, separators=(",", ":")) + "</script>\n"

I18N_LANGS = ("de", "fr", "ja", "es", "ru", "ar", "zh", "ko")
def i18n_versions():
    return json.dumps({c: ver(f"assets/js/i18n/{c}.js") for c in I18N_LANGS}, separators=(",", ":"))

_VER = {}
def ver(rel):
    """A short fingerprint of a file's contents, added to its address (style.css?v=…). Browsers may keep
    scripts and styles for a day (_headers), so a new fingerprint is what makes them fetch the new copy
    right after a deploy, instead of running yesterday's script with today's page."""
    if rel not in _VER:
        import hashlib
        with open(os.path.join(ROOT, rel), "rb") as f: _VER[rel] = hashlib.sha256(f.read()).hexdigest()[:10]
    return _VER[rel]

def address(path):
    """The address a page answers on: Cloudflare Pages serves projects.html as /projects and sends the longer form there."""
    return re.sub(r"(^|/)index$", r"\1", re.sub(r"\.html$", "", path))

def head(title, desc, path, p, scripts=(), og=None):
    """scripts: the page's own files in assets/js/, in the order they need each other. main.js is on every page and comes first;
    the others wait for it (TAS.ready). What each folder in _build/js/ holds is in README.md."""
    url = SITE + "/" + address(path)
    full = title if title.startswith(BRAND) else f"{title} — {BRAND}"
    return f'''<!doctype html>
<html lang="en" class="no-js" data-ui="noir">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script src="{p}assets/js/boot.js?v={ver("assets/js/boot.js")}" data-root="{p}"></script>
<title>{esc(full)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#0e1424">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{BRAND}">
<meta property="og:title" content="{esc(full)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/{og or "assets/img/og.jpg"}?v={ver(og or "assets/img/og.jpg")}">
<meta name="twitter:card" content="summary_large_image">
{JSONLD if path == "index.html" else ""}<link rel="icon" href="{p}assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{p}assets/img/apple-touch-icon.png">
<link rel="stylesheet" href="{p}assets/css/style.css?v={ver("assets/css/style.css")}">
<link rel="preload" as="font" type="font/woff2" href="{p}assets/fonts/instrument-serif-italic.woff2?v={ver("assets/fonts/instrument-serif-italic.woff2")}" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="{p}assets/fonts/space-grotesk-var.woff2?v={ver("assets/fonts/space-grotesk-var.woff2")}" crossorigin>
{"".join(f'<script src="{p}assets/js/{js}?v={ver("assets/js/" + js)}" defer></script>' + chr(10) for js in ("main.js", *scripts))}</head>
'''

def lang_menu():
    rows = "".join(f'<li role="none"><button role="menuitemradio" aria-checked="{"true" if k == "en" else "false"}" data-set-lang="{k}" lang="{k}"{" dir=" + chr(34) + "rtl" + chr(34) if k == "ar" else ""} type="button">{n}</button></li>' for k, n in LANGS)
    return f'''<div class="lang needs-js">
        <button class="pill lang-btn" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="lang-menu" aria-label="Language: English">{ico("languages")}<span data-lang-code>EN</span></button>
        <ul class="lang-menu" id="lang-menu" role="menu" aria-label="Language" hidden>{rows}</ul>
      </div>'''

def header(current, p):
    links = "".join(f'<a href="{p}{f}"{nav_current(f, current)}>{label}</a>' for f, label in PRIMARY)
    start = ' aria-current="page"' if current == "order.html" else ""
    return f'''<a class="skip" href="#main">Skip to content</a>
<div class="fx-tex" aria-hidden="true"></div>
<header class="site-head">
  <div class="wrap">
    <a class="wordmark" href="{p}index.html" aria-label="{BRAND}, home"><span class="wm-the">THE</span> AAMIR SHEIKH</a>
    <nav class="nav" aria-label="Primary">{links}</nav>
    <div class="head-r">
      {lang_menu()}
      <button class="pill icon-pill set-btn needs-js" type="button" data-panel-open aria-controls="panel" aria-expanded="false" aria-label="Settings">{ico("sliders-horizontal")}</button>
      <a class="btn btn--solid" href="{p}order.html"{start}>Start a project</a>
      <button class="pill icon-pill menu-btn needs-js" type="button" aria-controls="pause" aria-expanded="false" aria-label="Menu">{ico("menu")}</button>
    </div>
  </div>
</header>
'''

UIS = [
    # key, interface name, music name, icon, swatches, blurb
    ("noir", "Noir", "Smooth Jazz", "coffee", ["#0e1424", "#d4a24c", "#9a2a3a", "#f3e9d2"], "Midnight, brass, slow."),
    ("riot", "Riot", "Electric Guitar", "guitar", ["#09090d", "#ff7a1a", "#ff2b45", "#f1ece2"], "Loud, slashed, gothic."),
    ("village", "Village", "Ambient Village", "trees", ["#efe6d2", "#5b7b4a", "#c8643b", "#2b2a26"], "Paper, moss, morning."),
]

def settings_panel():
    first = UIS[0][0]
    ui_cards = "".join(f'''<label class="ui-card" data-ui-card="{k}"><input type="radio" name="ui" value="{k}"{" checked" if k == first else ""}>
<span class="sw" aria-hidden="true">{"".join(f'<i style="background:{c}"></i>' for c in sw)}</span>
<span class="ui-n">{n}</span><span class="ui-b">{b}</span></label>''' for k, n, mus, icon, sw, b in UIS)
    tracks = "".join(f'<label class="chip"><input type="radio" name="track" value="{k}"{" checked" if k == first else ""}><span>{mus}</span></label>' for k, n, mus, icon, sw, b in UIS)
    cvd = [("none", "Default"), ("protan", "Protanopia (red-weak)"), ("deutan", "Deuteranopia (green-weak)"), ("tritan", "Tritanopia (blue-weak)"), ("mono", "Monochrome"), ("contrast", "High contrast")]
    cvd_html = "".join(f'<label class="chip"><input type="radio" name="cvd" value="{k}"{" checked" if k == "none" else ""}><span>{n}</span></label>' for k, n in cvd)
    langs = "".join(f'<label class="chip"><input type="radio" name="lang" value="{k}"{" checked" if k == "en" else ""}><span lang="{k}">{n}</span></label>' for k, n in LANGS)
    def tog(name, text, on=False):
        return f'<label class="tog"><input type="checkbox" name="{name}"{" checked" if on else ""}><span class="tog-ui" aria-hidden="true"></span><span>{text}</span></label>'
    return f'''<div class="panel-wrap" id="panel" role="dialog" aria-modal="true" aria-labelledby="panel-h" aria-hidden="true">
  <div class="panel-card">
    <div class="panel-top"><h2 id="panel-h">Settings</h2><button type="button" class="pill icon-pill" data-panel-close aria-label="Close settings">{ico("x")}</button></div>

    <section aria-labelledby="ps-lang"><h3 id="ps-lang">Language</h3>
      <div class="chips" role="radiogroup" aria-label="Language">{langs}</div>
    </section>

    <section aria-labelledby="ps-ui"><h3 id="ps-ui">Interface</h3>
      <div class="ui-cards" role="radiogroup" aria-label="Interface">{ui_cards}</div>
    </section>

    <section aria-labelledby="ps-snd"><h3 id="ps-snd">Music &amp; sound</h3>
      <div class="row-ctl"><button type="button" class="btn btn--small" data-music-toggle aria-pressed="false">{ico("play", "i-play")}{ico("pause", "i-pause")}<span data-music-label>Play music</span></button>
        <label class="rng">{ico("volume-2")}<span class="sr">Music volume</span><input type="range" name="vol" min="0" max="100" value="55"></label></div>
      {tog("link", "Music follows the interface", True)}
      <div class="chips" role="radiogroup" aria-label="Music track" data-tracks>{tracks}</div>
      {tog("sfx", "Click &amp; menu sounds")}
      {tog("amb", "Background ambience")}
    </section>

    <section aria-labelledby="ps-a11y"><h3 id="ps-a11y">Accessibility</h3>
      <label class="rng wide"><span>Text size</span><input type="range" name="text" min="85" max="150" step="5" value="100" aria-describedby="text-v"><output id="text-v">100%</output></label>
      <label class="rng wide"><span>Brightness</span><input type="range" name="bright" min="50" max="130" value="100" aria-describedby="bright-v"><output id="bright-v">100%</output></label>
      {tog("motion", "Reduce motion")}
      {tog("links", "Underline all links")}
      <p class="mini muted">Colour vision</p>
      <div class="chips" role="radiogroup" aria-label="Colour vision mode">{cvd_html}</div>
      <div class="row-ctl"><button type="button" class="btn btn--small" data-read>{ico("speech")}<span data-read-label>Read this page aloud</span></button></div>
    </section>

    <section aria-labelledby="ps-fun"><h3 id="ps-fun">For fun</h3>
      {tog("intro", "Play the intro (3 seconds)")}
      {tog("idle", "Idle showreel (screensaver)")}
      <div class="row-ctl"><button type="button" class="btn btn--small" data-reset>{ico("rotate-ccw")}Reset</button></div>
      <p class="mini muted keys">Shortcuts: <kbd>Esc</kbd> menu · <kbd>S</kbd> settings · <kbd>M</kbd> music.</p>
    </section>
  </div>
</div>'''

def pause_menu(current, p):
    """The Esc menu, a nod to a paused game. On phones it is the site's menu."""
    items = "".join(f'<li><a href="{p}{f}"{nav_current(f, current)}>{label}</a></li>' for f, label in [("index.html", "Home")] + PRIMARY)
    return f'''<div class="pause" id="pause" role="dialog" aria-modal="true" aria-label="Menu" aria-hidden="true">
  <div class="pause-card">
    <div class="pause-top"><h2>Paused</h2><button type="button" class="pill icon-pill" data-resume aria-label="Close the menu">{ico("x")}</button></div>
    <ul class="pause-list">{items}</ul>
    <p class="pause-go"><a class="btn btn--solid" href="{p}order.html">Start a project</a></p>
    <div class="pause-more">
      <a href="{p}sundown-trail/">{ico("gamepad-2")} Play Sundown Trail</a>
      <button type="button" data-panel-open>{ico("sliders-horizontal")} Settings</button>
      <button type="button" data-panel-open>{ico("languages")} Language</button>
      <a href="{p}account.html" data-acct-link{" aria-current=page" if current == "account.html" else ""}>{ico("user-round")} <span class="acct-t">Sign in</span></a>
    </div>
  </div>
</div>
<div class="player" id="player" role="dialog" aria-modal="true" aria-label="Video player" aria-hidden="true">
  <div class="player-bar"><span class="player-title"></span><span class="player-q" aria-live="polite"></span><button class="pill player-close" type="button">{ico("x")} Close</button></div>
  <div class="player-stage"><video controls playsinline preload="none"></video></div>
</div>
<div class="sr" aria-live="polite" id="announce"></div>
'''

def intro():
    return f'''<div class="intro" id="intro" role="dialog" aria-modal="true" aria-labelledby="intro-t" hidden>
  <div class="intro-bars" aria-hidden="true"><i></i><i></i></div>
  <div class="intro-slash" aria-hidden="true"></div>
  <div class="intro-c">
    <p class="intro-k" aria-hidden="true">ザ・アーミル・シェイク</p>
    <h2 id="intro-t" class="intro-t"><span>THE AAMIR SHEIKH</span><em>production</em></h2>
    <div class="intro-btns">
      <button type="button" class="btn btn--ghost" data-enter="quiet">{ico("skip-forward")} Skip intro</button>
      <button type="button" class="btn btn--solid" data-enter="sound">{ico("headphones")} Enter with sound</button>
    </div>
    <div class="intro-count" aria-hidden="true"><i></i></div>
    <p class="mini intro-h">Continues quietly in 3 seconds</p>
  </div>
</div>'''

def find_me(p, contact=True):
    """Where to find him, as list items: Instagram, GitHub, LinkedIn and the CV when there are any, WhatsApp and email."""
    out = [f'<a href="{u}" rel="me noopener" target="_blank" data-no-i18n dir="ltr">@{h}</a>' for h, u in INSTAGRAM]
    out.append(f'<a href="{GITHUB}" rel="me noopener" target="_blank">GitHub</a>')
    if LINKEDIN: out.append(f'<a href="{LINKEDIN}" rel="me noopener" target="_blank">LinkedIn</a>')
    if CV: out.append(f'<a href="{p}{CV}" target="_blank">CV (PDF)</a>')
    if contact: out += [f'<a href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">WhatsApp</a>', f'<a href="mailto:{EMAIL}" data-no-i18n dir="ltr">{EMAIL}</a>']
    return "".join(f"<li>{a}</li>" for a in out)

def footer(p):
    pages = "".join(f'<li><a href="{p}{f}">{label}</a></li>' for f, label in PRIMARY)
    play = "".join(f'<li><a href="{p}{f}">{t}</a></li>' for f, t in [
        ("sundown-trail/", "Sundown Trail"), ("sundown-trail/download/", "Sundown Trail for Android"), ("play.html", "Lighthouse game"), ("90-day-progress/", "90 Day Progress")])
    return f'''<footer class="site-foot">
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-me">
        <a class="wordmark" href="{p}index.html" aria-label="{BRAND}, home"><span class="wm-the">THE</span> AAMIR SHEIKH</a>
        <p>Motion designer, 3D artist and game developer. Studying computer science at Tezpur University, Assam.</p>
      </div>
      <nav aria-label="Pages"><h2>Pages</h2><ul class="foot-list">{pages}</ul></nav>
      <nav aria-label="Games and apps"><h2>Games and apps</h2><ul class="foot-list">{play}</ul></nav>
      <nav aria-label="Find me"><h2>Find me</h2><ul class="foot-list">{find_me(p)}</ul></nav>
    </div>
    <div class="foot-base">
      <span>© <span data-year>2026</span> {BRAND}</span>
      <span><a class="link" href="{p}account.html" data-acct-link><span class="acct-t">Sign in</span></a> · <a class="link" href="{p}privacy.html">Privacy</a> · <a class="link" href="{p}credits.html">Credits</a></span>
    </div>
  </div>
</footer>
'''

def attract(p):
    items = [{"s": f"{p}{M}{c[0]}-loop.mp4", "t": c[1], "k": c[2], "o": c[4]} for c in CLIPS + CLIPS2]
    return f'''<div class="attract" id="attract" aria-hidden="true" hidden data-items='{esc(json.dumps(items))}'>
  <div class="at-stage"><video muted playsinline preload="none"></video><video muted playsinline preload="none"></video></div>
  <div class="at-cap"><p class="label">{ico("tv")} Now showing</p><h2 class="at-title"></h2><p class="at-kind"></p></div>
  <div class="at-logo"><span>THE</span> AAMIR SHEIKH</div>
  <p class="at-hint label">Press any key or move to continue</p>
</div>'''

WRITTEN = []        # every page search engines may list, in the order it was built (for the sitemap)

def page(path, title, desc, body, current=None, home=False, noindex=False, scripts=(), extra="", og=None):
    p = "../" * path.count("/")          # pages in a folder reach the site root with ../
    cls = ' class="home"' if home else ""
    # v3.11: the dialogs (menu, settings, screensaver, intro) come after the page, so the page's own h1 is the first
    # heading in the outline; they are fixed on screen and hidden until opened, so nothing moves visually.
    doc = (head(title, desc, path, p, scripts, og) + f"<body{cls}>\n" + header(current or path, p)
           + f'<main id="main" tabindex="-1">\n{body}\n</main>\n' + footer(p) + pause_menu(current or path, p)
           + settings_panel() + (attract(p) + intro() if home else "") + extra + "</body>\n</html>\n")
    doc = re.sub(r"</em>([.,?!])", r"\1</em>", doc)
    if not noindex: WRITTEN.append(path)
    if noindex: doc = doc.replace("<title>", '<meta name="robots" content="noindex">\n<title>', 1)
    out = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f: f.write(doc)
    print("wrote", path)

def page_head(h1, lead="", jump=()):
    """The top of a page: a title, one line, and for long pages links to their parts: jump=[("films", "Films"), ...]."""
    links = "".join(f'<a href="#{i}">{t}</a>' for i, t in jump)
    return f'''<section class="wrap page-head">
  <h1 class="h-xl slash-in">{h1}</h1>{f"""
  <p class="lead">{lead}</p>""" if lead else ""}{f"""
  <nav class="jump" aria-label="On this page">{links}</nav>""" if links else ""}
</section>
'''

def closing(p, heading="Got something <em>worth building</em>?"):
    """The last band of a page: one question and how to answer it."""
    return f'''<section class="closing cv">
  <div class="wrap section">
    <h2 class="h-xl">{heading}</h2>
    <div class="m-links">
      <a class="btn btn--solid" href="{p}order.html">Start a project</a>
      <a class="btn" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">{ico("message-circle")} WhatsApp</a>
      <a class="btn" href="{p}contact.html">Write to me</a>
    </div>
  </div>
</section>'''

def more(href, text):
    """A link that leads on, with an arrow."""
    return f'<a class="more" href="{href}">{text} {ico("arrow-right")}</a>'

def webp_width(path):
    """How wide a .webp really is, read from its first bytes. A wrong number in srcset makes phones fetch the big picture for nothing."""
    with open(os.path.join(ROOT, path), "rb") as f: b = f.read(30)
    if b[12:16] == b"VP8X": return 1 + int.from_bytes(b[24:27], "little")
    if b[12:16] == b"VP8L": return 1 + (int.from_bytes(b[21:25], "little") & 0x3FFF)
    return int.from_bytes(b[26:28], "little") & 0x3FFF

def srcset(src, sizes):
    """The two sizes of a picture for the browser to choose from, or nothing when there is only one. src without .webp."""
    f = src.replace("../", "")
    if not os.path.exists(os.path.join(ROOT, f + "-sm.webp")): return ""
    return f' srcset="{src}-sm.webp {webp_width(f + "-sm.webp")}w, {src}.webp {webp_width(f + ".webp")}w" sizes="{sizes}"'

def picture(src, alt, w=1600, h=900, sizes="100vw", cls="", eager=False):
    """A picture with a half-size copy for small screens: src "assets/img/3d/somna" has somna.webp and somna-sm.webp."""
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    c = f' class="{cls}"' if cls else ""
    return f'<img{c} src="{src}.webp"{srcset(src, sizes)} alt="{esc(alt)}" width="{w}" height="{h}" {load} decoding="async">'

def video_tile_media(slug, p="", full=False, sizes="(max-width: 620px) 92vw, 640px", eager=False):
    """A film's still picture with its short silent loop on top. The loop plays under the pointer, or in view on touch screens."""
    w, h = (1080, 1920) if CLIP[slug][4] == "v" else (1920, 1080)
    src, small = p + M + slug, srcset(p + M + slug, sizes)
    return f'''<div class="tile-media" data-preview><img src="{src}.webp"{small} alt="" {'fetchpriority="high"' if eager else 'loading="lazy"'} decoding="async" width="{w}" height="{h}"><video muted loop playsinline preload="none" data-src="{src}-loop.mp4" aria-hidden="true" tabindex="-1"></video></div>'''

def clip_html(c, p="", sizes="(max-width: 620px) 92vw, 640px", want=False, eager=False):
    """A film tile: press it and the film opens in the player. Below it the name, a few words and, with want=True, a quiet way to order one like it."""
    slug, title, kind, year, ori, hls = c
    like = f'<a class="want" href="{p}order.html?like={slug}" aria-describedby="film-{slug}">I want one like this</a>' if want else ""
    return f'''<div class="clip {ori}"><a class="clip-a" href="{p}{M}{slug}.mp4" {play_attrs(slug, p)}>{video_tile_media(slug, p=p, sizes=sizes, eager=eager)}<span class="play-ico" aria-hidden="true">{ico("play")}</span><span class="sr">Play</span> <span class="sr" data-no-i18n>{esc(title)}</span></a><div class="tile-cap"><h3 id="film-{slug}" data-no-i18n>{esc(title)}</h3><p class="tile-kind">{esc(kind)}</p>{like}</div></div>'''

def art_media(name, mode=""):
    """One of the line drawings, without the tiny words inside it: at the size of a card nobody can read them.
    It only decorates the card (the name and the line beside it say the same), so screen readers skip it."""
    svg = re.sub(r"<g font-family=.*?</g>", "", art(name), flags=re.S)
    return f'<div class="tile-media {mode}">{re.sub(r'role="img" aria-label="[^"]*"', 'aria-hidden="true" focusable="false"', svg, count=1)}</div>'

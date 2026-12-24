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
FONTS = ("https://fonts.googleapis.com/css2?family=Anton&family=Caveat:wght@600&family=Cinzel:wght@700"
         "&family=Instrument+Serif:ital@0;1&family=Space+Grotesk:wght@400;500;700&display=swap")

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

# ---------------------------------------------------------------- chapters / nav
CHAPTERS = [
    # file, nav label, roman, title, one-liner, icon
    ("purpose.html", "Story", "I", "Story", "Who I am and why this exists.", "flame"),
    ("struggles.html", "Struggles", "II", "Struggles", "The part of the run that usually gets cut.", "mountain"),
    ("skills.html", "Skills", "III", "Skills", "The tools I carry.", "layers"),
    ("projects.html", "Work", "IV", "Work", "Motion, 3D, games, robots, software.", "clapperboard"),
    ("inspirations.html", "Inspirations", "V", "Inspirations", "Wolves, games, films and anime.", "heart"),
    ("services.html", "Services", "VI", "Services", "What I can make for you.", "sparkles"),
    ("order.html", "Order", "VII", "Order & Feedback", "Pick what you want. I get it on WhatsApp.", "shopping-bag"),
]
# v3.4 primary navigation: Home · Work · About · Services · Contact.
# "About" groups the story chapters (with a sub-nav on those pages); "Contact" is the order page.
PRIMARY = [("index.html", "Home"), ("projects.html", "Work"), ("purpose.html", "About"), ("services.html", "Services"), ("order.html", "Contact")]
ABOUT = ["purpose.html", "struggles.html", "skills.html", "inspirations.html"]

def primary_of(cur):
    """Which primary nav item a page belongs to."""
    if cur in ABOUT or cur.startswith("skills/"): return "purpose.html"
    return cur

def nav_current(f, cur):
    if f == cur: return ' aria-current="page"'
    return ' aria-current="true"' if f == primary_of(cur) else ""

# ---------------------------------------------------------------- media
M = "assets/media/"
SD = "assets/img/sundown/"
B = "assets/img/blender/"
I = "assets/img/insp/"
# slug, title, kind, label, orientation (v = vertical 9:16, h = 16:9 wide, t = 16:9 third), hls?
CLIPS = [
    ("money-follows", "Money Follows", "Vertical ad · 4K original", "2026", "v", True),
    ("liquid-death", "Liquid Death — spec", "Motion graphics · ad", "2026", "v", False),
    ("meant-to-be-felt", "Text Isn’t Just Text", "Kinetic type", "2026", "h", False),
    ("design-is-a-game", "Design Is Like a Game", "Kinetic type", "2026", "t", False),
    ("create-blue", "Create Something New", "Title design", "2026", "t", False),
    ("chalamet-edit", "Chalamet — Fan Edit", "Edit · rhythm", "2026", "t", False),
]
CLIPS2 = [
    ("drift-grade", "Drift — Colour Grade", "Grade · footage © 19Bozzy92", "Grade", "h", False),
    ("blind-justice", "Blind Justice", "3D motion", "3D", "h", False),
    ("drift-tracking", "Drift in the Rain", "Tracking · footage © 19Bozzy92", "Track", "t", False),
    ("coca-cola-doc", "Coca-Cola — How They Sell", "Doc explainer · spec", "Doc", "t", False),
    ("physics-robotics", "Physics × Robotics", "Glass UI motion", "Motion", "t", False),
    ("lego-engineering", "LEGO — Engineering", "Motion · spec", "Motion", "t", False),
    ("this-is-my", "This Is My…", "Text motion", "Type", "t", False),
    ("ink-reveal", "Ink Reveal", "Animated render", "Render", "t", False),
]
CLIP = {c[0]: c for c in CLIPS + CLIPS2}
# Sundown Trail's in-game film (v3.11, from Aamir's "Timeline 1"): shown with the game on Work, not in the motion reel
CLIP["sundown-trail"] = ("sundown-trail", "Sundown Trail — in-game film", "Test build · riding, rain, night", "2026", "h", False)
HLS = {"money-follows": M + "money-follows/master.m3u8"}

BLENDER = [
    ("blender-2.webp", "Close-up · warm key", "Blender render: a pink-iced donut with sprinkles beside a ceramic mug in warm light"),
    ("blender-5.webp", "Walnut table", "Blender render: a walnut coffee table with tapered legs on a light wooden floor"),
    ("blender-1.webp", "A beam of sun", "Blender render: donut and mug on a dark concrete floor crossed by a beam of sunlight"),
    ("blender-3.webp", "Depth of field", "Blender render: donut, spoon and mug with shallow depth of field"),
    ("blender-4.webp", "Top-down · cool fill", "Blender render: top-down view of the donut and mug with blue shadows"),
]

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
BOOT = ("<script>(function(){var d=document.documentElement,s={};try{s=JSON.parse(localStorage.getItem('tas')||'{}')}catch(e){}"
        "var u=s.ui||'riot';if(!s.uiPicked){var h=new Date().getHours();u=h>=5&&h<12?'village':h>=12&&h<18?'riot':'noir'}d.setAttribute('data-ui',u);if(s.cvd)d.setAttribute('data-cvd',s.cvd);"
        "if(s.motion)d.setAttribute('data-motion',s.motion);if(s.links)d.setAttribute('data-links','1');"
        "var L=s.lang||'en';d.setAttribute('lang',L);d.setAttribute('data-lang',L);if(L==='ar')d.setAttribute('dir','rtl');"
        "if(s.text)d.style.fontSize=s.text+'%';if(s.bright&&s.bright!=100)d.style.setProperty('--bright',s.bright/100)})()</script>")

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
         "sameAs": [GITHUB] + [u for _, u in INSTAGRAM]},
        {"@type": "WebSite", "@id": SITE + "/#website", "name": BRAND, "url": SITE + "/", "publisher": {"@id": SITE + "/#person"},
         "inLanguage": ["en", "de", "fr", "ja", "es", "ru", "ar", "zh", "ko"]},
    ]}, ensure_ascii=False, separators=(",", ":")) + "</script>\n"

I18N_LANGS = ("de", "fr", "ja", "es", "ru", "ar", "zh", "ko")
# Starts fetching the visitor's language file while the page is still being read; main.js runs once it is in.
I18N_BOOT = ("(function(){var l=document.documentElement.getAttribute('data-lang'),v=window.TAS_I18V;if(!l||!v||!v[l])return;"
             "var k=document.createElement('link');k.rel='preload';k.as='script';k.href=window.TAS_ROOT+'assets/js/i18n/'+l+'.js?v='+v[l];document.head.appendChild(k)})()")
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

def head(title, desc, path, p, scripts=()):
    """scripts: the page's own files in assets/js/, in the order they need each other. main.js is on every page and comes first;
    the others wait for it (TAS.ready). What each folder in _build/js/ holds is in README.md."""
    url = SITE + "/" + ("" if path == "index.html" else path)
    full = title if title.startswith(BRAND) else f"{title} — {BRAND}"
    return f'''<!doctype html>
<html lang="en" class="no-js" data-ui="riot">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{BOOT}
<title>{esc(full)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#0b0b0d">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{BRAND}">
<meta property="og:title" content="{esc(full)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/assets/img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
{JSONLD if path == "index.html" else ""}<link rel="icon" href="{p}assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{p}assets/img/apple-touch-icon.png">
<link rel="stylesheet" href="{p}assets/css/style.css?v={ver("assets/css/style.css")}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="{FONTS}" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="{FONTS}"></noscript>
<script>window.TAS_ROOT="{p}";window.TAS_I18V={i18n_versions()};</script>
<script>{I18N_BOOT}</script>
{"".join(f'<script src="{p}assets/js/{js}?v={ver("assets/js/" + js)}" defer></script>' + chr(10) for js in ("main.js", *scripts))}</head>
'''

def header(current, p):
    links = [f'<a href="{p}{f}"{nav_current(f, current)}>{label}</a>' for f, label in PRIMARY]
    acct_cur = ' aria-current="page"' if current == "account.html" else ""
    return f'''<a class="skip" href="#main">Skip to content</a>
<div class="fx-tex" aria-hidden="true"></div>
<header class="site-head">
  <div class="wrap">
    <a class="wordmark" href="{p}index.html" aria-label="{BRAND}, home"><span class="wm-the">THE</span> AAMIR SHEIKH</a>
    <nav class="nav" aria-label="Primary">{"".join(links)}</nav>
    <div class="head-r">
      <div class="lang">
        <button class="pill lang-btn" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="lang-menu" aria-label="Language: English">{ico("languages")}<span data-lang-code>EN</span></button>
        <ul class="lang-menu" id="lang-menu" role="menu" aria-label="Language" hidden>
          <li role="none"><button role="menuitemradio" aria-checked="true" data-set-lang="en" lang="en" type="button">English</button></li>
          <li role="none"><button role="menuitemradio" aria-checked="false" data-set-lang="de" lang="de" type="button">Deutsch</button></li>
          <li role="none"><button role="menuitemradio" aria-checked="false" data-set-lang="fr" lang="fr" type="button">Français</button></li>
          <li role="none"><button role="menuitemradio" aria-checked="false" data-set-lang="ja" lang="ja" type="button">日本語</button></li>
          <li role="none"><button role="menuitemradio" aria-checked="false" data-set-lang="es" lang="es" type="button">Español</button></li>
          <li role="none"><button role="menuitemradio" aria-checked="false" data-set-lang="ru" lang="ru" type="button">Русский</button></li>
          <li role="none"><button role="menuitemradio" aria-checked="false" data-set-lang="ar" lang="ar" dir="rtl" type="button">العربية</button></li>
          <li role="none"><button role="menuitemradio" aria-checked="false" data-set-lang="zh" lang="zh" type="button">中文</button></li>
          <li role="none"><button role="menuitemradio" aria-checked="false" data-set-lang="ko" lang="ko" type="button">한국어</button></li>
        </ul>
      </div>
      <button class="pill icon-pill music-btn" type="button" data-music-toggle aria-pressed="false" aria-label="Play music">{ico("play", "i-play")}{ico("pause", "i-pause")}<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></button>
      <button class="pill icon-pill" type="button" data-panel-open aria-controls="panel" aria-expanded="false" aria-label="Open settings: interface, music, sound and accessibility">{ico("sliders-horizontal")}</button>
      <a class="pill acct-btn" href="{p}account.html" data-acct-link{acct_cur}>{ico("user-round")}<span class="acct-t">Sign in</span></a>
      <button class="pill menu-btn" type="button" aria-controls="pause" aria-expanded="false">{ico("menu")}<span class="menu-t">Menu</span> <kbd>Esc</kbd></button>
    </div>
  </div>
</header>
'''

UIS = [
    # key, interface name, music name, icon, swatches, blurb
    ("riot", "Riot", "Electric Guitar", "guitar", ["#09090d", "#ff7a1a", "#ff2b45", "#f1ece2"], "Loud, slashed, gothic."),
    ("noir", "Noir", "Smooth Jazz", "coffee", ["#0e1424", "#d4a24c", "#9a2a3a", "#f3e9d2"], "Midnight, brass, slow."),
    ("village", "Village", "Ambient Village", "trees", ["#efe6d2", "#5b7b4a", "#c8643b", "#2b2a26"], "Paper, moss, morning."),
]

def settings_panel():
    ui_cards = "".join(f'''<label class="ui-card" data-ui-card="{k}"><input type="radio" name="ui" value="{k}"{" checked" if k == "riot" else ""}>
<span class="sw" aria-hidden="true">{"".join(f'<i style="background:{c}"></i>' for c in sw)}</span>
<span class="ui-n">{ico(icon)} {n}</span><span class="ui-m">{ico("disc-3")} {mus}</span><span class="ui-b">{b}</span></label>''' for k, n, mus, icon, sw, b in UIS)
    tracks = "".join(f'<label class="chip"><input type="radio" name="track" value="{k}"{" checked" if k == "riot" else ""}><span>{ico(icon)} {mus}</span></label>' for k, n, mus, icon, sw, b in UIS)
    cvd = [("none", "Default"), ("protan", "Protanopia (red-weak)"), ("deutan", "Deuteranopia (green-weak)"), ("tritan", "Tritanopia (blue-weak)"), ("mono", "Monochrome"), ("contrast", "High contrast")]
    cvd_html = "".join(f'<label class="chip"><input type="radio" name="cvd" value="{k}"{" checked" if k == "none" else ""}><span>{n}</span></label>' for k, n in cvd)
    return f'''<div class="panel-wrap" id="panel" role="dialog" aria-modal="true" aria-labelledby="panel-h" aria-hidden="true">
  <div class="panel-card">
    <div class="panel-top"><h2 id="panel-h">{ico("sliders-horizontal")} Settings</h2><button type="button" class="pill icon-pill" data-panel-close aria-label="Close settings">{ico("x")}</button></div>

    <section aria-labelledby="ps-lang"><h3 id="ps-lang" class="label">{ico("languages")} Language</h3>
      <div class="chips" role="radiogroup" aria-label="Language">{"".join(f'<label class="chip"><input type="radio" name="lang" value="{k}"{" checked" if k == "en" else ""}><span lang="{k}">{n}</span></label>' for k, n in [("en", "English"), ("de", "Deutsch"), ("fr", "Français"), ("ja", "日本語"), ("es", "Español"), ("ru", "Русский"), ("ar", "العربية"), ("zh", "中文"), ("ko", "한국어")])}</div>
    </section>

    <section aria-labelledby="ps-ui"><h3 id="ps-ui" class="label">{ico("palette")} Interface</h3>
      <div class="ui-cards" role="radiogroup" aria-label="Interface">{ui_cards}</div>
      <label class="tog"><input type="checkbox" name="auto" checked><span class="tog-ui" aria-hidden="true"></span><span>Change with time of day (morning Village · afternoon Riot · night Noir)</span></label>
    </section>

    <section aria-labelledby="ps-snd"><h3 id="ps-snd" class="label">{ico("headphones")} Music &amp; sound</h3>
      <label class="tog"><input type="checkbox" name="link" checked><span class="tog-ui" aria-hidden="true"></span><span>Music follows the interface</span></label>
      <div class="chips" role="radiogroup" aria-label="Music track" data-tracks>{tracks}</div>
      <div class="row-ctl"><button type="button" class="btn btn--small" data-music-toggle aria-pressed="false">{ico("play", "i-play")}{ico("pause", "i-pause")}<span data-music-label>Play music</span></button>
        <label class="rng">{ico("volume-2")}<span class="sr">Music volume</span><input type="range" name="vol" min="0" max="100" value="55"></label></div>
      <label class="tog"><input type="checkbox" name="sfx" checked><span class="tog-ui" aria-hidden="true"></span><span>Click &amp; menu sounds</span></label>
      <label class="tog"><input type="checkbox" name="amb"><span class="tog-ui" aria-hidden="true"></span><span>Background ambience</span></label>
    </section>

    <section aria-labelledby="ps-a11y"><h3 id="ps-a11y" class="label">{ico("accessibility")} Accessibility</h3>
      <p class="mini">Colour vision</p>
      <div class="chips" role="radiogroup" aria-label="Colour vision mode">{cvd_html}</div>
      <label class="rng wide">{ico("sun-dim")}<span>Brightness</span><input type="range" name="bright" min="50" max="130" value="100" aria-describedby="bright-v"><output id="bright-v">100%</output></label>
      <label class="rng wide">{ico("a-large-small")}<span>Text size</span><input type="range" name="text" min="85" max="150" step="5" value="100" aria-describedby="text-v"><output id="text-v">100%</output></label>
      <label class="tog"><input type="checkbox" name="motion"><span class="tog-ui" aria-hidden="true"></span><span>Reduce motion</span></label>
      <label class="tog"><input type="checkbox" name="links"><span class="tog-ui" aria-hidden="true"></span><span>Underline all links</span></label>
      <label class="tog"><input type="checkbox" name="idle" checked><span class="tog-ui" aria-hidden="true"></span><span>Idle showreel (screensaver)</span></label>
      <label class="tog"><input type="checkbox" name="intro" checked><span class="tog-ui" aria-hidden="true"></span><span>Play the intro (3 seconds)</span></label>
      <div class="row-ctl"><button type="button" class="btn btn--small" data-read>{ico("speech")}<span data-read-label>Read this page aloud</span></button>
        <button type="button" class="btn btn--small btn--ghost" data-reset>{ico("rotate-ccw")}Reset</button></div>
      <p class="mini muted">Works with TalkBack, VoiceOver and NVDA. Shortcuts: <kbd>Esc</kbd> menu · <kbd>S</kbd> settings · <kbd>M</kbd> music.</p>
    </section>
  </div>
</div>'''

def pause_menu(current, p):
    items = ['<li><button type="button" data-resume><span class="num">▸</span>Resume</button></li>']
    def sub_cur(f):
        return ' aria-current="page"' if f == current or (f == "skills.html" and current.startswith("skills/")) else ""
    for i, (f, label) in enumerate(PRIMARY):
        sub = ""
        if f == "purpose.html":   # About → its chapters: one level, always visible (no hidden fly-out)
            sub = '<ul class="pause-sub">' + "".join(f'<li><a href="{p}{c[0]}"{sub_cur(c[0])}><span class="num">{c[2]}</span>{c[3]}</a></li>'
                                                     for c in CHAPTERS if c[0] in ABOUT) + "</ul>"
        items.append(f'<li><a href="{p}{f}"{nav_current(f, current) if f != "purpose.html" else (" aria-current=true" if primary_of(current) == f else "")}><span class="num">0{i + 1}</span>{label}</a>{sub}</li>')
    items.append(f'<li><a href="{p}90-day-progress/"><span class="num">↗</span>90 Day Progress</a></li>')
    items.append(f'<li><a href="{p}sundown-trail/"><span class="num">▶</span>Play Sundown Trail</a></li>')   # v3.12
    items.append(f'<li><a href="{p}play.html"{" aria-current=page" if current == "play.html" else ""}><span class="num">✦</span>Lighthouse game</a></li>')
    items.append(f'<li><a href="{p}account.html" data-acct-link{" aria-current=page" if current == "account.html" else ""}><span class="num">☺</span><span class="acct-t">Sign in</span></a></li>')
    items.append('<li><button type="button" data-panel-open><span class="num">⚙</span>Settings</button></li>')
    return f'''<div class="pause" id="pause" role="dialog" aria-modal="true" aria-label="Menu" aria-hidden="true">
  <div class="pause-card">
    <p class="pause-k" aria-hidden="true">PAUSED</p>
    <h2>Paused</h2>
    <ul class="pause-list">{"".join(items)}</ul>
    <div class="pause-foot"><span>↑ ↓ Select</span><span>S Settings</span><span>Esc Resume</span></div>
  </div>
</div>
<div class="player" id="player" role="dialog" aria-modal="true" aria-label="Video player" aria-hidden="true">
  <div class="player-bar"><span class="label player-title"></span><span class="player-q label" aria-live="polite"></span><button class="pill player-close" type="button">{ico("x")} Close</button></div>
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

def footer(p):
    pages = "".join(f'<li><a href="{p}{f}">{ico(icon)} {t}</a></li>' for f, l, r, t, d, icon in CHAPTERS)
    return f'''<footer class="site-foot">
  <div class="wrap">
    <div class="foot-grid">
      <div class="col big">
        <p class="label">{BRAND}</p>
        <p class="h-m mt-s">A living save file. Updated whenever I level up.</p>
        <div class="foot-cta mt-s">
          <a class="btn btn--solid" href="{p}order.html">{ico("shopping-bag")} Order</a>
          <a class="btn" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">{ico("message-circle")} WhatsApp</a>
          <a class="btn" href="mailto:{EMAIL}">{ico("mail")} Email</a>
        </div>
      </div>
      <div class="col"><p class="label">Chapters</p><ul class="mt-s foot-list">{pages}</ul></div>
      <div class="col"><p class="label">Elsewhere</p><ul class="mt-s foot-list"><li><a href="{GITHUB}" rel="me noopener" target="_blank">{ico("code-xml")} GitHub</a></li>{"".join(f'<li><a href="{u}" rel="me noopener" target="_blank">{ico("instagram")} @{h}</a></li>' for h, u in INSTAGRAM)}<li><a href="{p}90-day-progress/">{ico("trophy")} 90 Day Progress</a></li><li><a href="{p}sundown-trail/">{ico("gamepad-2")} Play Sundown Trail</a></li><li><a href="{p}sundown-trail/download/">{ico("smartphone")} Sundown Trail for Android</a></li><li><a href="{p}play.html">{ico("lighthouse")} Lighthouse game</a></li><li><a href="{p}account.html" data-acct-link>{ico("user-round")} <span class="acct-t">Sign in</span></a></li><li><a href="{p}order.html#feedback">{ico("star")} Leave feedback</a></li><li><a href="{p}credits.html">{ico("award")} Credits</a></li><li><a href="{p}privacy.html">{ico("shield-check")} Privacy</a></li><li><button type="button" data-panel-open class="foot-btn">{ico("accessibility")} Accessibility</button></li></ul></div>
    </div>
    <div class="foot-base label">
      <span>© <span data-year>2026</span> {BRAND}</span>
      <span>{ico("map-pin")} Tezpur, Assam · <span data-clock>IST</span></span>
      <span>Run with the pack</span>
    </div>
    <p class="giant" aria-hidden="true"><span>THE</span> AAMIR SHEIKH</p>
  </div>
</footer>
'''

def chapter_nav(current, p):
    files = [c[0] for c in CHAPTERS]
    i = files.index(current)
    nxt = CHAPTERS[(i + 1) % len(CHAPTERS)]
    prev = CHAPTERS[i - 1]
    return f'''<section class="wrap section--tight"><ul class="index-list">
<li><a href="{p}{nxt[0]}"><span class="num">{nxt[2]}</span><span class="t">{ico(nxt[5])} Next: {nxt[3]}</span><span class="d">{nxt[4]}</span></a></li>
<li><a href="{p}{prev[0]}"><span class="num">{prev[2]}</span><span class="t">{ico(prev[5])} Back: {prev[3]}</span><span class="d">{prev[4]}</span></a></li>
</ul></section>'''

def attract(p):
    items = [{"s": f"{p}{M}{c[0]}-loop.mp4", "t": c[1], "k": c[2], "o": c[4]} for c in CLIPS + CLIPS2]
    return f'''<div class="attract" id="attract" aria-hidden="true" hidden data-items='{esc(json.dumps(items))}'>
  <div class="at-stage"><video muted playsinline preload="none"></video><video muted playsinline preload="none"></video></div>
  <div class="at-cap"><p class="label">{ico("tv")} Now showing</p><h2 class="at-title"></h2><p class="at-kind"></p></div>
  <div class="at-logo"><span>THE</span> AAMIR SHEIKH</div>
  <p class="at-hint label">Press any key or move to continue</p>
</div>'''

def about_nav(current, p):
    """Secondary nav shown on the About pages (Story · Struggles · Skills · Inspirations)."""
    def cur(f): return ' aria-current="page"' if f == current or (f == "skills.html" and current.startswith("skills/")) else ""
    links = "".join(f'<a href="{p}{c[0]}"{cur(c[0])}>{ico(c[5])}<span>{c[3]}</span></a>' for c in CHAPTERS if c[0] in ABOUT)
    return f'<nav class="subnav wrap" aria-label="About"><span class="label subnav-k">{ico("user-round")} About</span><div class="subnav-l">{links}</div></nav>\n'

def page(path, title, desc, body, current=None, depth=0, home=False, noindex=False, scripts=(), extra=""):
    p = "../" * depth
    cls = ' class="home"' if home else ""
    if primary_of(current or path) == "purpose.html": body = about_nav(current or path, p) + body
    # v3.11: the dialogs (menu, settings, screensaver, intro) come after the page, so the page's own h1 is the first
    # heading in the outline; they are fixed on screen and hidden until opened, so nothing moves visually.
    doc = (head(title, desc, path, p, scripts) + f"<body{cls}>\n" + header(current or path, p)
           + f'<main id="main" tabindex="-1">\n{body}\n</main>\n' + footer(p) + pause_menu(current or path, p)
           + settings_panel() + attract(p) + (intro() if home else "") + extra + "</body>\n</html>\n")
    doc = re.sub(r"</em>([.,?!])", r"\1</em>", doc)
    if noindex: doc = doc.replace("<title>", '<meta name="robots" content="noindex">\n<title>', 1)
    out = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f: f.write(doc)
    print("wrote", path)

def page_head(roman, chapter, h1, lead, icon="sparkles"):
    return f'''<section class="wrap page-head">
  <span class="big-num" aria-hidden="true">{roman}</span>
  <div class="chapter rv"><span class="roman">{ico(icon)}</span><span class="label">Chapter {roman} — {chapter}</span></div>
  <h1 class="h-xl split-words slash-in">{h1}</h1>
  <p class="lead muted rv rv-d2">{lead}</p>
</section>'''

def epilogue(p, heading="Got something <em>worth building</em>?"):
    return f'''<section class="epilogue cv">
  <div class="wrap section">
    <div class="terminal rv"><span class="dim">&gt; INCOMING TRANSMISSION</span><br>&gt; PRIORITY ONE: SAY HELLO<span class="cursor"></span></div>
    <h2 class="h-xl split-words mt-m" style="max-width:12em">{heading}</h2>
    <div class="m-links mt-m rv">
      <a class="btn btn--solid" href="{p}order.html">{ico("shopping-bag")} Place an order <span class="arr">→</span></a>
      <a class="btn" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">{ico("message-circle")} WhatsApp</a>
      <a class="btn" href="mailto:{EMAIL}">{ico("mail")} {EMAIL}</a>
    </div>
  </div>
</section>'''

def video_tile_media(slug, p="", full=False):
    c = CLIP[slug]
    w, h = (1080, 1920) if c[4] == "v" else (1920, 1080)
    src = p + M + slug + "-loop.mp4"
    return f'''<div class="tile-media wipe" data-preview><img src="{p}{M}{slug}.webp" alt="" loading="lazy" decoding="async" width="{w}" height="{h}"><video muted loop playsinline preload="none" data-src="{src}" aria-hidden="true"></video></div>'''

def clip_html(c, p=""):
    slug, title, kind, year, ori, hls = c
    q = '<span class="q-badge">4K</span>' if hls else ""
    return f'''<div class="clip {ori} rv"><a class="clip-a" href="{p}{M}{slug}.mp4" {play_attrs(slug, p)} aria-label="Play {esc(title)}, {esc(kind)}">{video_tile_media(slug, p=p)}<span class="play-ico" aria-hidden="true">{ico("play")}</span>{q}</a><div class="tile-cap"><h3>{esc(title)}</h3><span class="label">{year}</span><p class="tile-kind">{esc(kind)}</p><a class="want" href="{p}order.html?like={slug}">{ico("shopping-bag")} I want one like this</a></div></div>'''

def art_media(name, mode):
    return f'<div class="tile-media wipe {mode}">{art(name)}</div>'

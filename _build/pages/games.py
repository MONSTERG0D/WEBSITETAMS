"""The small games and the game download: the Sundown ride (404.html), the lighthouse (play.html) and
Sundown Trail for Android (sundown-trail/download/)."""
import os, re, json
from core import (ROOT, GITHUB, esc, ico, M, B, head, header, settings_panel, pause_menu, footer, attract, page,
                  page_head)

# ================================================================= 404
# ---------------------------------------------------------------- lighthouse game (404 + play.html)
LH_WORKS = [
    # title, kind, image, link (into Work)
    ("Money Follows", "Vertical ad · 4K", M + "money-follows.webp", "projects.html#reel"),
    ("Liquid Death — spec", "Motion graphics", M + "liquid-death.webp", "projects.html#reel"),
    ("Sundown Trail", "Game · in development", "assets/img/sundown-trail-pause.webp", "projects.html#sundown-trail"),
    ("Blender Studies", "3D · lighting", B + "blender-2.webp", "projects.html#blender"),
    ("Echo Balancer", "Robotics · eYRC", "assets/img/art-echo.webp", "projects.html#echo-balancer"),
    ("Smart Bin", "IoT · SIH 2026", "assets/img/art-bin.webp", "projects.html#smart-bin"),
]

LH_TOWER = """<svg class="lh-tower" viewBox="0 0 120 300" aria-hidden="true" focusable="false">
<path d="M0 300V279Q14 262 30 270Q44 254 62 266Q80 252 96 268Q110 262 120 276V300Z" fill="#131720"/>
<path d="M40 272 48 112H72L80 272Z" fill="#2a2e3a"/>
<path class="lh-stripe" d="M45.2 168 46.5 142H73.5L74.8 168Z"/><path class="lh-stripe" d="M42.3 226 43.6 200H76.4L77.7 226Z"/>
<path d="M56 272V258Q60 251 64 258V272Z" fill="#0e1118"/>
<rect x="42" y="104" width="36" height="8" fill="#1d212b"/>
<path d="M42 104V96M51 104V96M60 104V96M69 104V96M78 104V96M42 96H78" stroke="#3b404e" stroke-width="1.6" fill="none"/>
<rect x="49" y="74" width="22" height="30" fill="#1a1d26"/><rect x="52" y="78" width="16" height="22" fill="#ffe6a6" opacity=".85"/>
<circle class="lh-lamp" cx="60" cy="89" r="6"/>
<path d="M46 76Q60 56 74 76Z" fill="#2a2e3a"/><path d="M60 61V50" stroke="#3b404e" stroke-width="2"/>
</svg>"""

def build_game(path, p):
    lost = path == "404.html"
    works = [{"t": t, "k": k, "img": p + img, "href": p + href} for t, k, img, href in LH_WORKS]
    if lost:
        intro_html = f'''<p class="label">{ico("skull")} Error 404</p>
      <h1 class="h-xl">Lost from the pack.</h1>
      <p class="lead">This page got cut in the edit.</p>
      <p class="lead">The lighthouse is on. Find the 6 hidden works in the dark.</p>'''
    else:
        intro_html = f'''<p class="label">{ico("lighthouse")} Side quest</p>
      <h1 class="h-xl">The lighthouse.</h1>
      <p class="lead">Six of my works are hidden in the dark. You have 45 seconds.</p>'''
    body = f'''<section class="wrap lh" data-lh data-works=\'{esc(json.dumps(works, ensure_ascii=False))}\'>
  <div class="lh-stage" data-lh-stage tabindex="0" role="group" aria-label="Lighthouse game" aria-describedby="lh-help">
    <div class="lh-sea" aria-hidden="true"></div>
    <div class="lh-works" aria-hidden="true"></div>
    <div class="lh-dark" aria-hidden="true"></div>
    <div class="lh-glow" aria-hidden="true"></div>
    <svg class="lh-beam" aria-hidden="true" focusable="false"><defs><linearGradient id="lh-g" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".42"/><stop offset="1" stop-color="#ffe2a0" stop-opacity=".07"/></linearGradient></defs><polygon fill="url(#lh-g)" points="0,0 0,0 0,0 0,0"/></svg>
    {LH_TOWER}
    <div class="lh-glints" aria-hidden="true"></div>
    <div class="lh-hud" aria-hidden="true">
      <span class="pill" data-lh-tpill>{ico("clock")} <b data-lh-time>45.0</b></span>
      <span class="pill">{ico("eye")} <b data-lh-count>0/6</b></span>
      <span class="pill">{ico("trophy")} <span>Best</span> <b data-lh-best>—</b></span>
    </div>
    <div class="lh-panel" data-lh-card>
      <div>
      {intro_html}
      <div class="m-links">
        <button type="button" class="btn btn--solid" data-lh-start>{ico("search")} Start the search</button>
        <a class="btn" href="{p}index.html">{ico("house")} Find the pack</a>
        <a class="btn" href="{p}projects.html">{ico("clapperboard")} See all work</a>
      </div>
      <p class="mini" id="lh-help">Move the light with your mouse or finger. Hold it on a work to collect it. Keyboard: arrow keys move the light, Enter collects.</p>
      </div>
    </div>
    <div class="lh-panel" data-lh-end hidden>
      <div>
      <p class="lh-rank" aria-hidden="true"><b data-lh-rank>S</b><span data-lh-rank-w>Stylish</span></p>
      <h2 class="h-l" data-lh-end-h tabindex="-1">All 6 found!</h2>
      <p class="lead" data-lh-end-s></p>
      <ul class="lh-endlist" data-lh-endlist></ul>
      <div class="m-links">
        <button type="button" class="btn btn--solid" data-lh-start>{ico("rotate-ccw")} Play again</button>
        <a class="btn" href="{p}projects.html">{ico("clapperboard")} See all work</a>
        <a class="btn" href="{p}index.html">{ico("house")} Find the pack</a>
      </div>
      </div>
    </div>
  </div>
  <div class="lh-tray">
    <p class="label">{ico("star")} Found works</p>
    <ul data-lh-found><li class="none">Nothing found yet.</li></ul>
  </div>
</section>'''
    if lost:
        doc = (head("Lost", "Page not found. Find six hidden works in the dark with the lighthouse.", "404.html", p, ("games.js",)).replace("<title>", '<meta name="robots" content="noindex">\n<title>', 1)
               + "<body>\n" + header("", p) + pause_menu("", p) + settings_panel() + attract(p)
               + f'<main id="main" tabindex="-1">{body}</main>\n' + footer(p) + "</body>\n</html>\n")
        doc = re.sub(r"</em>([.,?!])", r"\1</em>", doc)
        with open(os.path.join(ROOT, path), "w", encoding="utf-8") as f: f.write(doc)
        print("wrote", path)
    else:
        page(path, "Lighthouse game", "A tiny side quest: move the lighthouse beam and find six of THE AAMIR SHEIKH’s works hidden in the dark.", body, current="play.html", scripts=("games.js",))

def build_ride404():
    """v3.11: the 404 page is a small Sundown Trail ride — Juniper and her rider gallop home at sunset.
    The game itself is _build/js/games/10-ride.js; the lighthouse game stays on play.html."""
    p = "/"
    body = f'''<section class="wrap ride" data-ride>
  <div class="ride-stage" data-ride-stage tabindex="0" role="group" aria-label="Sundown Trail ride" aria-describedby="ride-help">
    <canvas class="ride-cv" data-ride-canvas aria-hidden="true"></canvas>
    <div class="ride-hud" aria-hidden="true">
      <span class="pill">{ico("map-pin")} <b data-ride-dist data-no-i18n>0</b> m</span>
      <span class="pill">{ico("apple")} <b data-ride-apples data-no-i18n>0</b></span>
      <span class="pill">{ico("trophy")} <span>Best</span> <b data-ride-best data-no-i18n>—</b></span>
    </div>
    <div class="ride-panel" data-ride-card>
      <div>
        <p class="label">{ico("skull")} Error 404</p>
        <h1 class="h-xl">Lost on the trail.</h1>
        <p class="lead">This page rode off into the sunset.</p>
        <p class="lead">Ride Juniper home: jump the fences, rocks and cacti, and grab the apples on the way.</p>
        <div class="m-links">
          <button type="button" class="btn btn--solid" data-ride-go>{ico("play")} Ride</button>
          <a class="btn" href="{p}index.html">{ico("house")} Find the pack</a>
          <a class="btn" href="{p}projects.html#sundown-trail">{ico("gamepad-2")} About Sundown Trail</a>
        </div>
        <p class="mini" id="ride-help">Space, the up arrow or a tap jumps. Hold it to jump higher.</p>
      </div>
    </div>
    <div class="ride-panel" data-ride-end hidden>
      <div>
        <p class="lh-rank" aria-hidden="true"><b data-ride-rank>D</b><span data-ride-rank-w>Dull</span></p>
        <h2 class="h-l" data-ride-end-h tabindex="-1" data-no-i18n></h2>
        <p class="lead" data-ride-end-s></p>
        <div class="m-links">
          <button type="button" class="btn btn--solid" data-ride-go>{ico("rotate-ccw")} Ride again</button>
          <a class="btn" href="{p}index.html">{ico("house")} Find the pack</a>
          <a class="btn" href="{p}projects.html">{ico("clapperboard")} See all work</a>
        </div>
      </div>
    </div>
    <p class="sr" role="status" aria-live="polite" data-ride-say></p>
  </div>
  <p class="mini muted ride-more">{ico("lighthouse")} Prefer the dark? <a class="link" href="{p}play.html">Play the lighthouse game</a></p>
</section>'''
    doc = (head("Lost", "Page not found. Ride Juniper home across the Sundown Trail at sunset: jump the fences and grab the apples.", "404.html", p, ("games.js",)).replace("<title>", '<meta name="robots" content="noindex">\n<title>', 1)
           + "<body>\n" + header("", p) + f'<main id="main" tabindex="-1">{body}</main>\n' + footer(p)
           + pause_menu("", p) + settings_panel() + attract(p) + "</body>\n</html>\n")
    doc = re.sub(r"</em>([.,?!])", r"\1</em>", doc)
    with open(os.path.join(ROOT, "404.html"), "w", encoding="utf-8") as f: f.write(doc)
    print("wrote 404.html")

def build_404():
    build_ride404()
    build_game("play.html", "")

# ================================================================= SUNDOWN TRAIL FOR ANDROID (v3.13)
# The signed APK is a GitHub Release asset on this repo (Cloudflare Pages takes files up to 25 MB; the APK is ~140 MB).
# For a new version: build the signed APK, upload it to a new release tagged sundown-trail-<version> with the file
# name below, then change version, date, size and sha256 here and run the build. Strings: _build/i18n_download.py.
DOWNLOAD = {
    "version": "1.3.0", "date": ("2026-12-13", "13 Dec 2026"),
    "file": "SundownTrail-1.3.0.apk", "tag": "sundown-trail-1.3.0",
    "size": "142 MB",  # 142,120,612 bytes
    "sha256": "f33f5b7e9feab04098f16a985aed2e28e46104ce1587c01b33a8a930713b16a7",
    "android": "8.0",
}
DOWNLOAD["url"] = f"{GITHUB}/WEBSITETAMS/releases/download/{DOWNLOAD['tag']}/{DOWNLOAD['file']}"

def build_download():
    d, p = DOWNLOAD, "../../"
    ready = bool(d["size"] and d["sha256"])
    facts = [("sparkles", "Version", f'<span data-no-i18n>{d["version"]}</span>'),
             ("clock", "Released", f'<time datetime="{d["date"][0]}" data-fmt-date data-no-i18n>{d["date"][1]}</time>'),
             ("download", "Size", f'<span data-no-i18n>{d["size"] or "—"}</span>'),
             ("smartphone", "Needs", f'<span data-no-i18n>Android {d["android"]}+</span>')]
    dl = "".join(f"<dt>{ico(i)} {k}</dt><dd>{v}</dd>" for i, k, v in facts)
    get = (f'<a class="btn btn--solid dl-btn" href="{d["url"]}" rel="noopener">{ico("download")} Download the APK</a>' if ready
           else f'<span class="btn dl-btn" aria-disabled="true">{ico("clock")} The download is being prepared</span>')
    steps = [("download", "Download", "Tap Download the APK. If Chrome asks whether to keep the file, tap Download anyway."),
             ("shield-check", "Allow", "Open the file. Android asks to allow installs from your browser: tap Settings, turn on Allow from this source, then go back."),
             ("smartphone", "Install", "Tap Install. If Play Protect says it doesn’t know the app, tap More details, then Install anyway."),
             ("gamepad-2", "Ride", "Open Sundown Trail, turn your phone sideways and ride.")]
    shtml = "".join(f'<div class="rv"><span class="st-i">{ico(i)}</span><p class="label">Step {k+1}</p><h3>{t}</h3><p>{x}</p></div>' for k, (i, t, x) in enumerate(steps))

    def card(icon, heading, lines, more=""):
        items = "".join(f"<li>{l}</li>" for l in lines)
        return f'<section class="prv-s rv"><h2 class="prv-h">{ico(icon)} {heading}</h2><ul class="prv-l">{items}</ul>{more}</section>'

    sha = f'<p class="dl-sha" data-no-i18n dir="ltr"><code>{d["sha256"]}</code></p>' if d["sha256"] else ""
    new = card("sparkles", "What’s new", ["Run like in Free Fire: push the joystick up onto the lock and let go, and you keep running.",
                                          "Hold Fire to aim, let go to shoot.", "A 3D map you can turn, tilt and zoom. Tap the minimap to open it.",
                                          "Smoother on phones, with the same graphics."])
    phone = card("smartphone", "Your phone", [f"Android {d['android']} or newer.", "A phone with 6 GB of memory or more plays best.",
                                              "If it runs hot or slow, open Settings, then Graphics, and pick Medium or Low."])
    upd = card("rotate-ccw", "Updating", ["Download the new APK and install it over the old one. Your saves stay.",
                                          "If you installed a test copy before, uninstall it first. Test copies are signed differently."])
    chk = card("shield-check", "Check the file", ["Only download Sundown Trail from this page.", "The file’s SHA-256 checksum:"], sha)
    prv = card("lock", "Privacy", ["Your saves stay on your phone. The game has no account and no analytics.", "This version shows Google’s test ads only. They earn nothing."],
               f'<p class="m-links"><a class="btn btn--small" href="{p}sundown-trail/privacy.html">{ico("shield-check")} Privacy policy</a></p>')
    body = page_head("Sundown Trail <em>for Android.</em>",
        "A western in your pocket. Free, plays offline, no account.")
    body += f'''<section class="wrap prv dl">
  <div class="prv-s dl-hero rv">
    <dl class="facts">{dl}</dl>
    <div class="m-links">{get}<a class="btn" href="{p}sundown-trail/">{ico("gamepad-2")} Play in your browser</a></div>
    <p class="mini muted">Not on Google Play yet. This is the same game, signed by THE AAMIR SHEIKH.</p>
  </div>
</section>
<section class="wrap section dl-steps">
  <div class="s-head"><p class="label">{ico("layers")} Install</p><h2 class="h-l split-words">Four steps, two minutes.</h2></div>
  <div class="steps">{shtml}</div>
</section>
<section class="wrap prv" style="padding-bottom:clamp(48px,8vw,120px)">
  {new}
  {phone}
  {upd}
  {chk}
  {prv}
</section>'''
    page("sundown-trail/download/index.html", "Sundown Trail for Android",
         f"Download Sundown Trail {d['version']} for Android: a free western by THE AAMIR SHEIKH. Install steps, what’s new, and the file’s checksum.",
         body, current="projects.html")

def build():
    build_download(); build_404()

"""The small games and the game download: the Sundown ride (404.html), the lighthouse (play.html) and
Sundown Trail for Android (sundown-trail/download/)."""
import os, re, json
from core import (ROOT, GITHUB, SD, esc, ico, M, head, header, settings_panel, pause_menu, footer, page, picture)

# ---------------------------------------------------------------- the lighthouse (play.html)
LH_WORKS = [
    # title, picture, link
    ("Money Follows", M + "money-follows.webp", "projects.html#reel"),
    ("Liquid Death — spec", M + "liquid-death.webp", "projects.html#reel"),
    ("Sundown Trail", SD + "falkenrath-rider-sm.webp", "work/sundown-trail.html"),
    ("FLOODGAME", "assets/img/3d/safed-side-sm.webp", "work/floodgame.html"),
    ("Somna", "assets/img/3d/somna-portrait-sm.webp", "work/3d.html"),
    ("Stagecoach", "assets/img/3d/stagecoach-sm.webp", "work/3d.html"),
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

def build_play():
    path, p = "play.html", ""
    works = [{"t": t, "img": p + img, "href": p + href} for t, img, href in LH_WORKS]
    intro_html = '''<h1 class="h-xl">The lighthouse.</h1>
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
        <a class="btn" href="{p}index.html">Back to the home page</a>
        <a class="btn" href="{p}projects.html">See all work</a>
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
        <a class="btn" href="{p}projects.html">See all work</a>
        <a class="btn" href="{p}index.html">Back to the home page</a>
      </div>
      </div>
    </div>
  </div>
  <div class="lh-tray">
    <h2 class="acct-h">Found works</h2>
    <ul data-lh-found><li class="none">Nothing found yet.</li></ul>
  </div>
</section>'''
    page(path, "Lighthouse game", "A tiny game: move the lighthouse beam and find six of THE AAMIR SHEIKH’s works hidden in the dark.", body, current="play.html", scripts=("games.js",))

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
        <p class="muted">Error 404</p>
        <h1 class="h-xl">Lost on the trail.</h1>
        <p class="lead">This page rode off into the sunset.</p>
        <p>Ride Juniper home: jump the fences, rocks and cacti, and grab the apples on the way.</p>
        <div class="m-links">
          <button type="button" class="btn btn--solid" data-ride-go>{ico("play")} Ride</button>
          <a class="btn" href="{p}index.html">Back to the home page</a>
          <a class="btn" href="{p}work/sundown-trail.html">About Sundown Trail</a>
        </div>
        <p class="mini" id="ride-help">Space, the up arrow or a tap jumps. Hold it to jump higher.</p>
      </div>
    </div>
    <div class="ride-panel" data-ride-end hidden>
      <div>
        <p class="lh-rank" aria-hidden="true"><b data-ride-rank>D</b><span data-ride-rank-w>Warm-up</span></p>
        <h2 class="h-l" data-ride-end-h tabindex="-1" data-no-i18n></h2>
        <p class="lead" data-ride-end-s></p>
        <div class="m-links">
          <button type="button" class="btn btn--solid" data-ride-go>{ico("rotate-ccw")} Ride again</button>
          <a class="btn" href="{p}index.html">Back to the home page</a>
          <a class="btn" href="{p}projects.html">See all work</a>
        </div>
      </div>
    </div>
    <p class="sr" role="status" aria-live="polite" data-ride-say></p>
  </div>
  <p class="mini muted ride-more">Prefer the dark? <a class="link" href="{p}play.html">Play the lighthouse game</a></p>
</section>'''
    doc = (head("Lost", "Page not found. Ride Juniper home across the Sundown Trail at sunset: jump the fences and grab the apples.", "404.html", p, ("games.js",)).replace("<title>", '<meta name="robots" content="noindex">\n<title>', 1)
           + "<body>\n" + header("", p) + f'<main id="main" tabindex="-1">{body}</main>\n' + footer(p)
           + pause_menu("", p) + settings_panel() + "</body>\n</html>\n")
    doc = re.sub(r"</em>([.,?!])", r"\1</em>", doc)
    with open(os.path.join(ROOT, "404.html"), "w", encoding="utf-8") as f: f.write(doc)
    print("wrote 404.html")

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
    facts = [("Version", f'<span data-no-i18n>{d["version"]}</span>'), ("Released", f'<time datetime="{d["date"][0]}" data-fmt-date data-no-i18n>{d["date"][1]}</time>'),
             ("Size", f'<span data-no-i18n>{d["size"] or "—"}</span>'), ("Needs", f'<span data-no-i18n>Android {d["android"]}+</span>')]
    dl = "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in facts)
    get = (f'<a class="btn btn--solid" href="{d["url"]}" rel="noopener">{ico("download")} Download the APK</a>' if ready
           else '<span class="btn" aria-disabled="true">The download is being prepared</span>')
    steps = [("Download", "Tap Download the APK. If Chrome asks whether to keep the file, tap Download anyway."),
             ("Allow", "Open the file. Android asks to allow installs from your browser: tap Settings, turn on Allow from this source, then go back."),
             ("Install", "Tap Install. If Play Protect says it doesn’t know the app, tap More details, then Install anyway."),
             ("Ride", "Open Sundown Trail, turn your phone sideways and ride.")]
    shtml = "".join(f"<li><h3>{t}</h3><p>{x}</p></li>" for t, x in steps)

    def block(heading, lines, more=""):
        items = "".join(f"<li>{l}</li>" for l in lines)
        return f'<section class="prv-s"><h2 class="prv-h">{heading}</h2><ul class="prv-l">{items}</ul>{more}</section>'

    sha = f'<p class="dl-sha" data-no-i18n dir="ltr"><code>{d["sha256"]}</code></p>' if d["sha256"] else ""
    blocks = [
        block("What’s new", ["Run like in Free Fire: push the joystick up onto the lock and let go, and you keep running.",
                             "Hold Fire to aim, let go to shoot.", "A 3D map you can turn, tilt and zoom. Tap the minimap to open it.",
                             "Smoother on phones, with the same graphics."]),
        block("Your phone", [f"Android {d['android']} or newer.", "A phone with 6 GB of memory or more plays best.",
                             "If it runs hot or slow, open Settings, then Graphics, and pick Medium or Low."]),
        block("Updating", ["Download the new APK and install it over the old one. Your saves stay.",
                           "If you installed a test copy before, uninstall it first. Test copies are signed differently."]),
        block("Privacy", ["Your saves stay on your phone. The game has no account and no analytics.", "This version shows Google’s test ads only. They earn nothing."],
              f'<p class="m-links"><a class="btn btn--small" href="{p}sundown-trail/privacy.html">Privacy policy</a></p>'),
        block("Check the file", ["Only download Sundown Trail from this page.", "The file’s SHA-256 checksum:"], sha),
    ]
    body = f'''<section class="wrap dl-hero">
  <div class="dl-t">
    <h1 class="h-xl">Sundown Trail <em>for Android.</em></h1>
    <p class="lead muted">A western in your pocket. Free, plays offline, no account.</p>
    <div class="m-links">{get}<a class="btn" href="{p}sundown-trail/">Play in your browser</a></div>
    <dl class="dl-facts">{dl}</dl>
    <p class="mini muted">Not on Google Play yet. This is the same game, signed by THE AAMIR SHEIKH.</p>
  </div>
  <div class="arch dl-pic">{picture(p + SD + "falkenrath-rider", "Sundown Trail: the rider in front of Falkenrath castle in evening light", sizes="(max-width: 860px) 88vw, 40vw", eager=True)}</div>
</section>
<section class="wrap section">
  <div class="s-head"><h2 class="h-l">Four steps, two minutes.</h2></div>
  <ol class="dl-steps">{shtml}</ol>
</section>
<section class="wrap section section--flush"><div class="dl-more">{"".join(blocks)}</div></section>'''
    page("sundown-trail/download/index.html", "Sundown Trail for Android",
         f"Download Sundown Trail {d['version']} for Android: a free western by THE AAMIR SHEIKH. Install steps, what’s new, and the file’s checksum.",
         body, current="projects.html", og="assets/img/og-sundown.jpg" if os.path.exists(os.path.join(ROOT, "assets/img/og-sundown.jpg")) else None)

def build():
    build_download(); build_ride404(); build_play()

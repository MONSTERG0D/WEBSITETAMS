"""Home: the hero, the featured strip, the showreel and the chapter list (index.html)."""
import os, re
from core import (ROOT, BRAND, INSTAGRAM, esc, ico, CHAPTERS, M, SD, B, CLIP, play_attrs, page, epilogue,
                  video_tile_media, art_media)

# ---------------------------------------------------------------- the hero
HERO_TAGS = [("clapperboard", "Motion"), ("box", "3D"), ("gamepad-2", "Games"), ("bot", "Robots"), ("code-xml", "Web")]

def riot_char():
    """v3.11: the Riot sticker girl, written into the page so her scarf, eyes, headphone light and blade can move
    (and stop with reduced motion). Same drawing as assets/img/chars/riot.svg."""
    svg = open(os.path.join(ROOT, "assets", "img", "chars", "riot.svg"), encoding="utf-8").read()
    svg = re.sub(r"<title>.*?</title>\s*", "", svg, flags=re.S)
    svg = re.sub(r'role="img" aria-label="[^"]*"', 'class="hero-char hc-riot" aria-hidden="true" focusable="false" width="360" height="760"', svg, count=1)
    for i in ("ht", "wrap", "edge"):
        svg = svg.replace(f'id="{i}"', f'id="rc-{i}"').replace(f"url(#{i})", f"url(#rc-{i})")
    svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S)
    return re.sub(r"\n\s*\n", "\n", svg).strip()

def hero():
    tags = "".join(f'<li>{ico(i)}<span>{t}</span></li>' for i, t in HERO_TAGS)
    return f'''<section class="hero" aria-labelledby="hero-t">
  <div class="hero-bg" aria-hidden="true">
    <video class="hero-vid" muted loop playsinline preload="none" data-src="{M}money-follows-loop.mp4" poster="{M}money-follows.webp"></video>
    <div class="hero-scene hs-riot"><i class="moon"></i><i class="rose"></i><i class="slash s1"></i><i class="slash s2"></i><i class="slash s3"></i><i class="clash"></i><span class="spray">TAS</span><span class="drip"></span><span class="ash">{"<i></i>" * 9}</span></div>
    <div class="hero-scene hs-noir"><i class="spot"></i><i class="smoke"></i></div>
    <div class="hero-scene hs-village"><svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMax slice"><circle class="sunc" cx="640" cy="150" r="64"/><path class="hill h3" d="M0 330 Q200 250 420 310 T820 290 T1200 300 V500 H0Z"/><path class="hill h2" d="M0 380 Q260 300 520 370 T1000 350 T1200 360 V500 H0Z"/><path class="hill h1" d="M0 430 Q300 380 600 420 T1200 410 V500 H0Z"/><g class="birds"><path d="M300 60 q8 -8 16 0 q8 -8 16 0"/><path d="M350 36 q6 -6 12 0 q6 -6 12 0"/><path d="M262 44 q5 -5 10 0 q5 -5 10 0"/></g></svg></div>
  </div>
  {riot_char()}
  <img class="hero-char hc-warm" src="assets/img/chars/village.svg" alt="" aria-hidden="true" width="360" height="760" decoding="async">
  <div class="wrap hero-in">
    <p class="hero-kicker label rv">{ico("map-pin")} B.Tech CSE · Tezpur University <span class="live">{ico("zap")} Open for freelance</span></p>
    <h1 id="hero-t" class="hero-title" aria-label="{BRAND}">
      <span class="ht-the" aria-hidden="true">THE</span>
      <span class="ht-row" aria-hidden="true"><span class="ht-a" data-text="AAMIR">AAMIR</span></span>
      <span class="ht-row" aria-hidden="true"><span class="ht-b" data-text="SHEIKH">SHEIKH</span></span>
      <span class="ht-cut" aria-hidden="true"></span>
    </h1>
    <p class="hero-line rv rv-d2">I make things <em class="rot" aria-label="move"><span class="on">move</span><span>feel</span><span>glow</span><span>howl</span></em> — pixels, players and robots.</p>
    <ul class="hero-tags rv rv-d3" aria-label="What I do">{tags}</ul>
    <div class="hero-cta rv rv-d3">
      <a class="btn btn--solid" href="projects.html">{ico("circle-play")} See the work</a>
      <a class="btn" href="order.html">{ico("shopping-bag")} Order something</a>
    </div>
  </div>
  <div class="hero-rank" aria-hidden="true"><b data-hero-rank>D</b><span data-hero-rank-w>Dull</span><i class="rank-bar"><i></i></i></div>
  <p class="hero-k" aria-hidden="true">ザ・アーミル・シェイク</p>
  <div class="hero-scroll label" aria-hidden="true">Scroll</div>
</section>'''

# ================================================================= HOME
def build_home():
    reel_items = ["money-follows", "meant-to-be-felt", "design-is-a-game", "blind-justice", "drift-grade"]
    vids = ticks = ""
    for s in reel_items:
        c = CLIP[s]
        vids += f'<video muted playsinline loop preload="none" data-src="{M}{s}-loop.mp4" poster="{M}{s}.webp" data-ori="{c[4]}" data-title="{esc(c[1])}" data-kind="{esc(c[2])}" {play_attrs(s).replace("data-title=", "data-ptitle=")} aria-hidden="true"></video>'
        ticks += f'<button type="button" aria-label="Show {esc(c[1])}"></button>'
    chapters = "".join(f'<li class="rv"><a href="{f}"><span class="num">{r}</span><span class="t">{ico(icon)} {t}</span><span class="d">{d}</span></a></li>' for f, l, r, t, d, icon in CHAPTERS)
    stats = [("film", "14", "films cut"), ("box", "5", "Blender studies"), ("bot", "3", "robots in progress"), ("gamepad-2", "1", "western you can play")]
    stat_html = "".join(f'<li class="rv"><span class="st-i">{ico(i)}</span><b data-count="{n}">{n}</b><span class="label">{t}</span></li>' for i, n, t in stats)
    # v3.11: who, what and where in one line, and three works that show it, right under the hero
    feat = [("projects.html#reel", f"{M}meant-to-be-felt.webp", 1280, 720, "film", "Motion Reel 2026", "Motion · edits · grades", "14 films"),
            ("projects.html#sundown-trail", f"{SD}st-1-sm.webp", 640, 400, "gamepad-2", "Sundown Trail", "Game · UI", "Playable in the browser"),
            ("projects.html#echo-balancer", "assets/img/art-echo.webp", 1200, 900, "bot", "Echo Balancer", "Robotics · eYRC", "In progress")]
    feat_html = "".join(f'''<li class="rv{" rv-d" + str(k) if k else ""}"><a class="feat-c" href="{h}"><span class="feat-m"><img src="{img}" alt="" loading="lazy" decoding="async" width="{w}" height="{hh}"></span>
      <span class="feat-t"><span class="label">{ico(ic)} {kind}</span><b>{t}</b><span class="feat-s">{st}</span></span><span class="feat-go" aria-hidden="true">{ico("arrow-right")}</span></a></li>'''
        for k, (h, img, w, hh, ic, t, kind, st) in enumerate(feat))
    body = hero() + f'''
<section class="wrap feat-strip" aria-labelledby="feat-h">
  <p class="who rv">Motion designer, 3D artist and game developer — a computer science student at Tezpur University, Assam.</p>
  <p class="now-b rv"><i class="now-dot" aria-hidden="true"></i><span>Currently building:</span> <a class="link" href="projects.html#sundown-trail">Sundown Trail</a> · <a class="link" href="projects.html#floodgame">FLOODGAME</a> · <a class="link" href="projects.html#robotic-arm">Arm Control Suite</a> · <a class="link" href="projects.html#echo-balancer">Echo Balancer</a></p>
  <h2 class="label feat-h" id="feat-h">{ico("sparkles")} Featured</h2>
  <ul class="feat">{feat_html}</ul>
</section>
<div class="marquee" aria-hidden="true"><div><span>Design is like a game</span><span>and I like to play</span><span>Create something new</span><span>Text isn’t just text</span><span>run with the pack</span></div><div><span>Design is like a game</span><span>and I like to play</span><span>Create something new</span><span>Text isn’t just text</span><span>run with the pack</span></div></div>

<section class="reel" aria-label="Showreel">
  <div class="reel-stage">{vids}<button class="reel-play" type="button" aria-label="Play with sound">{ico("play")}</button></div>
  <div class="reel-ui"><div><p class="label lbl">Showreel</p><p class="title">Showreel</p></div><div class="reel-ticks">{ticks}</div></div>
</section>

<section class="wrap section--tight"><ul class="stats">{stat_html}</ul></section>

<section class="wrap section cv">
  <div class="s-head"><p class="label">{ico("clapperboard")} (01) Selected work</p><h2 class="h-l split-words">Seven missions. One goal: make you <em>feel</em> something.</h2></div>
  <div class="tiles">
    <a class="tile tile--wide rv" href="projects.html#reel">{video_tile_media("meant-to-be-felt")}<div class="tile-cap"><h3>{ico("film")} Motion Reel 2026</h3><span class="label">14 films</span></div></a>
    <a class="tile rv" href="projects.html#blender"><div class="tile-media wipe"><img src="{B}blender-2.webp" alt="Blender render of a pink donut beside a mug" loading="lazy" decoding="async" width="1600" height="900"></div><div class="tile-cap"><h3>{ico("box")} Blender Studies</h3><span class="label">3D</span></div></a>
    <a class="tile rv rv-d1" href="projects.html#sundown-trail"><div class="tile-media wipe"><img src="{SD}st-1-sm.webp" srcset="{SD}st-1-sm.webp 640w, {SD}st-1.webp 1280w" sizes="(max-width: 520px) 100vw, 33vw" alt="Sundown Trail: the rider in tall grass at golden hour" loading="lazy" decoding="async" width="1280" height="800"></div><div class="tile-cap"><h3>{ico("gamepad-2")} Sundown Trail</h3><span class="label badge-live">Playable</span></div></a>
    <a class="tile rv" href="projects.html#echo-balancer">{art_media("echo", "art-night")}<div class="tile-cap"><h3>{ico("bot")} Echo Balancer</h3><span class="label badge-live">eYRC</span></div></a>
    <a class="tile rv rv-d1" href="projects.html#robotic-arm">{art_media("arm", "art-day")}<div class="tile-cap"><h3>{ico("cpu")} Arm Control Suite</h3><span class="label">Robotics</span></div></a>
    <a class="tile rv" href="projects.html#smart-bin">{art_media("bin", "art-night")}<div class="tile-cap"><h3>{ico("trees")} Smart Bin</h3><span class="label">SIH 2026</span></div></a>
    <a class="tile rv rv-d1" href="projects.html#ninety-days">{art_media("ninety", "art-day")}<div class="tile-cap"><h3>{ico("trophy")} 90 Day Progress</h3><span class="label">Live</span></div></a>
  </div>
</section>

<section class="wrap section cv" style="padding-top:0" aria-labelledby="ig-h">
  <div class="s-head"><p class="label">{ico("instagram")} (03) Latest on Instagram</p><h2 class="h-l split-words" id="ig-h">New work lands here first.</h2></div>
  <ul class="ig-cards">{"".join(f'<li class="rv"><a class="ig-card" href="{u}" target="_blank" rel="me noopener"><span class="ig-i">{ico("instagram")}</span><span class="ig-h">@{h}</span><span class="ig-go">Follow on Instagram {ico("arrow-up-right")}</span></a></li>' for h, u in INSTAGRAM)}</ul>
</section>

<section class="wrap section cv" style="padding-top:0">
  <p class="pull split-words">This site isn’t a résumé. It’s a <em>save file</em>.</p>
</section>

<section class="wrap section cv" style="padding-top:0">
  <div class="s-head"><p class="label">{ico("layers")} (04) Chapters</p><h2 class="h-l split-words">Pick up where you left off.</h2></div>
  <ul class="index-list">{chapters}</ul>
</section>
''' + epilogue("")
    page("index.html", f"{BRAND} — motion designer, 3D artist, game developer, CS student",
         "THE AAMIR SHEIKH: motion graphics, video editing, Blender 3D, game development and robotics by a computer science student at Tezpur University.",
         body, current="index.html", home=True, scripts=("home.js",))

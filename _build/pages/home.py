"""Home (index.html): who I am and three films in the arch, four selected works, a row of films, what I can make,
two sentences about me, and the closing band Safed runs along. The words for the other languages are in i18n_v4_home.py."""
import os, re
from core import ROOT, BRAND, CATD, CLIP, M, closing, esc, ico, more, page, picture, play_attrs

STILLS = "assets/img/stills/"       # one good moment of each film, taken from the film (with a half-size copy)

def film_name(slug): return CLIP[slug][1].split(" — ")[0]     # "Liquid Death — spec" is listed as "Liquid Death"
def film_kind(slug): return CLIP[slug][2]

def film(src, still):
    """A still picture with its silent film on top. _build/js/home/30-films.js plays it when it is its turn."""
    return f'<div class="film-m" data-film>{still}<video muted playsinline preload="none" data-src="{src}" aria-hidden="true"></video></div>'

# ---------------------------------------------------------------- the hero
# film, title, a few words, where it leads (a page, or a film of the reel to play), what it shows, the light it throws on the room
SHOW = [
    ("hero-rider", "Sundown Trail", "My open-world western", "work/sundown-trail.html",
     "Sundown Trail: Eli rides Juniper up the hill to the castle of Falkenrath", "#7f74d6"),
    ("hero-safed", "Safed", "The fox from FLOODGAME", "work/floodgame.html",
     "Safed, a white fox with a grey scarf, swims through blue water", "#1f9fc4"),
    ("hero-motion", film_name("liquid-death"), "Spec ad, motion graphics", "liquid-death",
     "A motion graphics ad: a black can in a dashed circle on white", "#a9a6c4"),
]
WORDS = ("move:", "feel:", "glow:", "howl:")

def riot_char():
    """The Riot girl, written into the page so her scarf, eyes, headphone light and blade can move
    (and stop with reduced motion). Same drawing as assets/img/chars/riot.svg."""
    svg = open(os.path.join(ROOT, "assets", "img", "chars", "riot.svg"), encoding="utf-8").read()
    svg = re.sub(r"<title>.*?</title>\s*", "", svg, flags=re.S)
    svg = re.sub(r'role="img" aria-label="[^"]*"', 'class="hero-char hc-riot" aria-hidden="true" focusable="false" width="360" height="760"', svg, count=1)
    for i in ("ht", "wrap", "edge"):
        svg = svg.replace(f'id="{i}"', f'id="rc-{i}"').replace(f"url(#{i})", f"url(#rc-{i})")
    svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S)
    return re.sub(r"\n\s*\n", "\n", svg).strip()

def show():
    """The arch. Its first picture is in the page from the start; the films come later, one by one (_build/js/home/10-hero.js)."""
    slides = caps = dots = lights = ""
    for k, (slug, title, words, to, alt, light) in enumerate(SHOW):
        first = k == 0
        on = " on" if first else ""
        load = 'fetchpriority="high"' if first else 'loading="lazy"'
        link = f'href="{M}{to}.mp4" {play_attrs(to)}' if to in CLIP else f'href="{to}"'
        slides += (f'<div class="show-s{on}"{"" if first else " aria-hidden=true"}><img src="{M}{slug}.webp" alt="{esc(alt)}" width="720" height="960" {load} decoding="async">'
                   f'<video muted playsinline preload="none" data-src="{M}{slug}.mp4" aria-hidden="true"></video></div>')
        caps += f'<a class="show-a{on}" {link}><b data-no-i18n>{esc(title)}</b><span>{esc(words)}</span></a>'
        dots += f'<button type="button" class="show-dot" aria-label="Show {esc(title)}"{" aria-current=true" if first else ""}><i></i></button>'
        lights += f'<i{" class=on" if first else ""} style="--c:{light}"></i>'
    return f'''<div class="show" data-show>
      <div class="show-light" aria-hidden="true">{lights}</div>
      <div class="show-stage">
        <i class="halo" aria-hidden="true"></i>
        <div class="arch show-arch"><div class="arch-in">{slides}</div></div>
        <img class="hero-char hc-warm" src="assets/img/chars/village.svg" alt="" width="360" height="760" loading="lazy" decoding="async">
        {riot_char()}
      </div>
      <div class="show-bar">
        <div class="show-cap">{caps}</div>
        <div class="show-ctl" role="group" aria-label="Choose a film">{dots}<button type="button" class="show-pause" aria-label="Pause the films">{ico("pause", "i-pause")}{ico("play", "i-play")}</button></div>
      </div>
    </div>'''

def hero():
    words = "".join(f'<span{" class=on" if k == 0 else " aria-hidden=true"}>{w}</span>' for k, w in enumerate(WORDS))
    return f'''<section class="hero" aria-labelledby="hero-t">
  <div class="ash" aria-hidden="true">{"<i></i>" * 6}</div>
  <div class="wrap hero-in">
    <div class="hero-text">
      <p class="hero-k"><span class="hero-ks"><span>Open for freelance</span> <span>Tezpur University, Assam</span></span></p>
      <h1 id="hero-t" class="hero-title"><span class="ht-the">THE</span> <span class="ht-a">AAMIR</span> <span class="ht-b">SHEIKH</span></h1>
      <p class="hero-line">I make things <em class="rot">{words}</em><br>pixels, players and robots.</p>
      <div class="hero-cta"><a class="btn btn--solid" href="projects.html">See the work</a><a class="btn hero-start" href="order.html">Start a project</a></div>
    </div>
    {show()}
  </div>
</section>'''

# ---------------------------------------------------------------- four selected works: one wide, one tall, two smaller
def work(place, media, title, line, link, name=True):
    """name: the title is a name and stays the same in every language."""
    return f'''<article class="sel-i {place}">{media}
      <div class="sel-t"><h3{" data-no-i18n" if name else ""}>{title}</h3><p>{line}</p>{link}</div></article>'''

def selected():
    ad = "money-follows"
    bridge = picture("assets/img/sundown/falkenrath-bridge", "Sundown Trail: a long hanging bridge leads to the castle of Falkenrath in evening light",
                     sizes="(max-width: 700px) 205vw, (min-width: 1360px) 1216px, 92vw")      # phones show a tall crop, so they need more pixels
    advert = picture(STILLS + ad, "Money Follows: a woman in an armchair, the word home standing in the room behind her", 1080, 1920, "(max-width: 700px) 80vw, 40vw")
    return f'''<section class="wrap section" aria-labelledby="sel-h">
  <div class="s-head"><h2 class="h-l" id="sel-h">Selected work</h2>{more("projects.html", "See all work")}</div>
  <div class="sel">
    {work("sel-wide", f'<div class="film-m">{bridge}</div>', "Sundown Trail",
          "An open-world western with horses, gunfights, a steam train and a castle at the far end of this bridge.",
          more("work/sundown-trail.html", "See the game"))}
    {work("sel-tall", film(f"{M}{ad}-loop.mp4", advert), film_name(ad),
          "A 47-second vertical ad in 4K, with words that stand in the room behind her.",
          f'<a class="more" href="{M}{ad}.mp4" {play_attrs(ad)}>Watch with sound {ico("play", "keep")}</a>')}
    {work("sel-a", film(f"{M}safed-swim.mp4", f'<img src="{M}safed-swim.webp" alt="Safed, a white fox with a grey scarf, swims through blue water" width="1280" height="720" loading="lazy" decoding="async">'), "FLOODGAME",
          "The game I’m building now: a drowned world, and Safed, a white fox who can turn into a wave.",
          more("work/floodgame.html", "Meet Safed"))}
    {work("sel-b", film(f"{M}turn-engine.mp4", f'<img src="{M}turn-engine.webp" alt="A red steam traction engine with big spoked wheels, modelled in Blender" width="960" height="720" loading="lazy" decoding="async">'), "Made in Blender",
          "Trains, coaches and a whole cast of people. This one is No.\u00a07, the Ironhorn.",
          more("work/3d.html", "See the models"), name=False)}
  </div>
</section>'''

# ---------------------------------------------------------------- the row of films
ROW = ["blind-justice", "liquid-death", "meant-to-be-felt", "drift-grade", "design-is-a-game", "create-blue", "lego-engineering"]

def films():
    tiles = ""
    for slug in ROW:
        tall = CLIP[slug][4] == "v"
        still = picture(STILLS + slug, "", 720, 1280, "(max-width: 740px) 26vw, 192px") if tall else picture(STILLS + slug, "", 1280, 720, "(max-width: 740px) 82vw, 604px")
        tiles += (f'<li class="film{" v" if tall else ""}"><a href="{M}{slug}.mp4" {play_attrs(slug)}>{film(f"{M}{slug}-loop.mp4", still)}'
                  f'<span class="film-t"><span class="sr">Play the film</span> <b data-no-i18n>{esc(film_name(slug))}{ico("play")}</b> <span>{esc(film_kind(slug))}</span></span></a></li>')
    return f'''<section class="section section--flush" aria-labelledby="films-h">
  <div class="wrap"><div class="s-head"><h2 class="h-l" id="films-h">More films</h2>
    <div class="films-go">{more("projects.html#reel", "All films")}<button type="button" class="pill icon-pill" data-films-go="-1" aria-label="Previous films">{ico("arrow-left")}</button><button type="button" class="pill icon-pill" data-films-go="1" aria-label="Next films">{ico("arrow-right")}</button></div></div></div>
  <ul class="films-row" data-films>{tiles}</ul>
</section>'''

# ---------------------------------------------------------------- what I can make for you
# id on services.html, name, a few words, the services of the price list it stands for (the lowest price is shown)
OFFER = [
    ("reels", "Reels and ads", "From plain cuts to full motion graphics", ("reels", "ads")),
    ("youtube", "YouTube edits", "Long videos, priced by the minute", ("youtube",)),
    ("three-d", "3D models and renders", "Modelled and lit in Blender", ("model", "render")),
    ("websites", "Websites", "Portfolios and landing pages. You’re on one.", ("portfolio", "landing")),
    ("games", "Games and game UI", "Menus, prototypes, whole games", ("gameui", "proto", "fullgame")),
]

def low(ids):
    """The lowest price of these services, in rupees, from _build/catalog.py."""
    return min(CATD["items"][i]["min"] for i in ids)

def rupees(n):
    """150000 -> 1,50,000: the Indian way to group digits."""
    return re.sub(r"(\d)(?=(\d\d)+\d$)", r"\1,", str(n))

def offer():
    rows = "".join(f'<li><a href="services.html#{i}"><b class="of-n">{name}</b><span class="of-w">{words}</span><span class="of-p"><span>from ₹{rupees(low(ids))}</span>{ico("arrow-right")}</span></a></li>'
                   for i, name, words, ids in OFFER)
    return f'''<section class="wrap section section--flush" aria-labelledby="offer-h">
  <div class="s-head"><h2 class="h-l" id="offer-h">What I can make for you</h2></div>
  <ul class="offer">{rows}</ul>
</section>'''

# ---------------------------------------------------------------- about, and the band Safed runs along
def about():
    """A photo saved as assets/img/aamir.webp (portrait, 3:4) shows up here by itself. Without it the text stands alone."""
    photo = ""
    if os.path.exists(os.path.join(ROOT, "assets", "img", "aamir.webp")):
        photo = '<div class="arch me-p"><img src="assets/img/aamir.webp" alt="Aamir" width="600" height="800" loading="lazy" decoding="async"></div>'
    return f'''<section class="wrap section section--flush me" aria-labelledby="me-h">
  <h2 class="sr" id="me-h">About</h2>
  <p class="me-q">A cut on the beat. Light falling just right. A robot that finally balances. Same rush, every time.</p>
  {photo}<div class="me-t">
    <p>I’m in my second year of computer science, and this site is my one place for the whole picture: the work, the half-finished things and the failures.</p>
    {more("purpose.html", "More about me")}
  </div>
</section>'''

RUN = '<div class="run" data-run aria-hidden="true"><i></i></div>'     # Safed: _build/js/home/40-safed.js

def build():
    body = "\n".join((hero(), selected(), films(), offer(), about(), RUN + closing("")))
    page("index.html", f"{BRAND} — motion designer, 3D artist, game developer, CS student",
         "THE AAMIR SHEIKH: motion graphics, video editing, Blender 3D, game development and robotics by a computer science student at Tezpur University.",
         body, current="index.html", home=True, scripts=("home.js",))

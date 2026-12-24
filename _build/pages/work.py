"""Work (projects.html) and the three project pages: work/sundown-trail.html, work/floodgame.html, work/3d.html."""
from core import (esc, ico, M, SD, B, CLIP, CLIPS, CLIPS2, play_attrs, page, page_head, closing, more, picture,
                  clip_html, art_media)
from pages.games import DOWNLOAD

D3, FL = "assets/img/3d/", "assets/img/flood/"
HALF, THIRD, QUARTER = "(max-width: 620px) 92vw, (max-width: 1000px) 47vw, 640px", "(max-width: 620px) 92vw, 420px", "(max-width: 860px) 46vw, 310px"
CLIP["safed-moves"] = ("safed-moves", "Safed, all his moves", "", "", "h", False)       # opens in the player, not in the reel
EARLY_BUILD = "The browser version is an early build. The castle, the temple and Somna are in the app."

# ---------------------------------------------------------------- pieces
def loop(p, name, alt, w, h, cls="", sizes=THIRD, eager=False):
    """A silent film that plays while it is in view. Without JavaScript or with reduced motion its picture stays."""
    img = picture(p + M + name, alt, w, h, sizes, eager=eager)
    return f'<div class="tile-media {cls}" data-loop>{img}<video muted loop playsinline preload="none" data-src="{p}{M}{name}.mp4" aria-hidden="true" tabindex="-1"></video></div>'

def shot(p, src, alt, cap="", w=1600, h=900, sizes=HALF, cls=""):
    """A picture that opens larger, with a line below it if it needs one."""
    c = f'<figcaption>{cap}</figcaption>' if cap else ""
    return f'<figure class="shot {cls}"><a class="zoom" href="{p}{src}.webp" data-zoom>{picture(p + src, alt, w, h, sizes)}</a>{c}</figure>'

def person(p, src, alt, name, line="", href=""):
    """Someone from the games in the arched window."""
    link = f'href="{href}"' if href else f'href="{p}{D3}{src}.webp" data-zoom'
    return (f'<figure class="person"><div class="arch"><a class="arch-in zoom" {link}>{picture(p + D3 + src, alt, 1200, 1600, QUARTER)}</a></div>'
            f'<figcaption><b>{name}</b>{f"<span>{line}</span>" if line else ""}</figcaption></figure>')

ALT = {
    "engine": "Red steam traction engine with a canopy and a tall chimney, on dark blue", "coach": "Red stagecoach with yellow wheels and luggage on the roof",
    "car": "Red open steam car with two rows of seats", "rider": "Eli Rourke in a brown coat and hat, sitting on his bay horse Juniper",
    "lottie": "Lottie Ransome: red hair, round glasses, a quilted leather jacket", "somna": "Somna, very tall and thin, in a black poncho with strings of beads",
    "safed": "Safed, a white fox with a grey scarf and a big tail", "swim": "Safed swimming under water, light falling from above",
    "bridge": "Falkenrath castle on its rock at sunset, seen along the hanging bridge",
}

# ================================================================= WORK
def build_work():
    c = {k: clip_html(CLIP[k], sizes="(max-width: 860px) 47vw, 400px") for k in ("money-follows", "liquid-death")}
    c.update({k: clip_html(CLIP[k], sizes=HALF) for k in ("meant-to-be-felt", "design-is-a-game", "create-blue", "chalamet-edit")})
    early = "".join(clip_html(x, sizes=THIRD) for x in CLIPS2)

    def card(id_, art, title, line, status, link=""):
        return (f'<article class="card bot" id="{id_}"><div class="card-m">{art_media(art)}</div><div><h3 data-no-i18n>{title}</h3><p>{line}</p>'
                f'<p class="bot-s">{status}</p>{link}</div></article>')

    body = f'<div class="work-top">{page_head("Work", "Films, games, 3D models and a few robots. Press any film to watch it.", [("reel", "Films"), ("games", "Games"), ("blender", "3D"), ("robots", "Robots and apps")])}</div>'
    body += f'''<section class="wrap" id="reel" aria-labelledby="reel-h">
  <h2 class="sr" id="reel-h">Films</h2>
  <div class="films">
    {c["money-follows"]}
    <div class="films-mid">{c["meant-to-be-felt"]}{c["design-is-a-game"]}</div>
    {c["liquid-death"]}
    {c["create-blue"]}{c["chalamet-edit"]}
  </div>
  <h2 class="h-l films-h">Earlier edits, grades and 3D</h2>
  <div class="films films--early">{early}</div>
</section>

<section class="wrap section" id="games" aria-labelledby="games-h">
  <div class="s-head"><h2 class="h-l" id="games-h">Games</h2></div>
  <article class="game" id="sundown-trail">
    <a class="game-m" href="work/sundown-trail.html" aria-hidden="true" tabindex="-1">{picture(SD + "falkenrath-bridge", "", 1600, 900, "(max-width: 1360px) 94vw, 1296px")}</a>
    <div class="game-t">
      <div><h3 class="h-l" data-no-i18n>Sundown Trail</h3><p>An open world western I’m building part by part. There is a castle above a waterfall, a steam railroad, and someone who visits at night.</p></div>
      <div class="game-go"><div class="m-links"><a class="btn btn--solid" href="sundown-trail/download/">Get it for Android</a><a class="btn" href="sundown-trail/">Play the early version</a></div>
      <p class="mini muted">{EARLY_BUILD}</p>{more("work/sundown-trail.html", "See the whole game")}</div>
    </div>
  </article>
  <article class="game" id="floodgame">
    <a class="game-m" href="work/floodgame.html" aria-hidden="true" tabindex="-1">{loop("", "safed-swim", "", 1280, 720, sizes="(max-width: 1360px) 94vw, 1296px")}</a>
    <div class="game-t">
      <div><h3 class="h-l" data-no-i18n>FLOODGAME</h3><p>A third-person adventure in a drowned world. You travel with Safed, a white fox who changes shape. In development in Unreal Engine 5.</p></div>
      <div class="game-go"><div class="m-links"><a class="btn" href="work/floodgame.html">Meet Safed</a></div></div>
    </div>
  </article>
  <ul class="small-games">
    <li><a class="link" href="play.html">Lighthouse game</a> <span>Find six of my works in the dark.</span></li>
    <li><a class="link" href="404.html">The 404 page</a> <span>Get lost on this site and you end up on a horse.</span></li>
  </ul>
</section>

<section class="wrap section section--flush" id="blender" aria-labelledby="blender-h">
  <div class="s-head"><h2 class="h-l" id="blender-h">3D</h2>{more("work/3d.html", "All 3D work")}</div>
  <div class="turns">
    <figure>{loop("", "turn-engine", ALT["engine"], 960, 720)}<figcaption>Steam traction engine</figcaption></figure>
    <figure>{loop("", "turn-coach", ALT["coach"], 960, 720)}<figcaption>Stagecoach</figcaption></figure>
    <figure>{loop("", "turn-car", ALT["car"], 960, 720)}<figcaption>Steam car</figcaption></figure>
  </div>
  <div class="people">
    {person("", "rider", ALT["rider"], "Eli and Juniper", href="work/3d.html#people")}
    {person("", "lottie", ALT["lottie"], "Lottie Ransome", href="work/3d.html#people")}
    {person("", "somna", ALT["somna"], "Somna", href="work/3d.html#somna")}
    {person("", "safed-front", ALT["safed"], "Safed", href="work/3d.html#safed")}
  </div>
</section>

<section class="wrap section section--flush" id="robots" aria-labelledby="robots-h">
  <div class="s-head"><h2 class="h-l" id="robots-h">Robots and apps</h2></div>
  <div class="bots">
    {card("echo-balancer", "echo", "Echo Balancer", "A robot that has to stay upright on its own. First with PID, then with LQR, in CoppeliaSim.", "In progress, for the e-Yantra Robotics Competition 2026\u201127")}
    {card("robotic-arm", "arm", "Arm Control Suite", "Desktop software for my robotic arm. I test a move on screen, then the real arm does it.", "In development")}
    {card("smart-bin", "bin", "Smart Bin", "Bins report over LoRa how full they are, so drivers know where to go first.", "Smart India Hackathon 2026, Team LUMOS", '<a class="more" href="https://github.com/BachirAfx/WasteFlow" target="_blank" rel="noopener">Code on GitHub ' + ico("arrow-up-right") + "</a>")}
    {card("ninety-days", "ninety", "90 Day Progress", "My accountability app. Big plans, small daily tasks, saved on your own device.", "Live", more("90-day-progress/", "Open the app"))}
  </div>
</section>
''' + closing("")
    page("projects.html", "Work", "Films, games, 3D and robots by THE AAMIR SHEIKH: a 2026 motion reel, the western Sundown Trail, FLOODGAME, Blender models, and robotics projects.", body)

def build():
    build_work()

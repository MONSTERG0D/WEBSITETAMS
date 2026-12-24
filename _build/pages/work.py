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

def shot(p, src, alt, cap="", w=1600, h=900, sizes=HALF, cls="", pos=""):
    """A picture that opens larger, with a line below it if it needs one."""
    c = f'<figcaption>{cap}</figcaption>' if cap else ""
    at = f' style="--pos:{pos}"' if pos else ""
    return f'<figure class="shot {cls}"{at}><a class="zoom" href="{p}{src}.webp" data-zoom>{picture(p + src, alt, w, h, sizes)}</a>{c}</figure>'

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
    c = {k: clip_html(CLIP[k], sizes="(max-width: 860px) 44vw, 342px", want=True, eager=True) for k in ("money-follows", "liquid-death")}      # on the first screen: not lazy
    c.update({k: clip_html(CLIP[k], sizes=HALF, want=True) for k in ("meant-to-be-felt", "design-is-a-game", "create-blue", "chalamet-edit")})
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
      <div><h3 class="h-l" data-no-i18n>Sundown Trail</h3><p>An open-world western I’m building part by part. There is a castle above a waterfall, a steam railroad, and someone who visits at night.</p></div>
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
    page("projects.html", "Work", "Films, games, 3D and robots by THE AAMIR SHEIKH: motion graphics and edits, the western Sundown Trail, FLOODGAME, Blender models and robotics projects.", body)

# ================================================================= SUNDOWN TRAIL
def next_page(href, text):
    return f'<p class="wrap next">{more(href, text)}</p>'

def title_card(p):
    """The top of the page. The title stands in the sky behind the castle: picture, title, then the towers alone on top."""
    def src(name, front):
        n = p + SD + name + ("-front" if front else "")
        return n
    def pic(front):
        a, b = src("falkenrath-title-tall", front), src("falkenrath-title", front)
        alt = "" if front else "Eli on Juniper looks up at Falkenrath castle in the evening light"
        size = 'width="2400" height="265"' if front else 'width="2400" height="1156" fetchpriority="high"'
        return (f'<picture><source media="(max-width: 700px)" srcset="{a}-sm.webp 720w, {a}.webp 1080w" sizes="100vw">'
                f'<img src="{b}.webp" srcset="{b}-sm.webp 1200w, {b}.webp 2400w" sizes="100vw" alt="{alt}" {size} decoding="async"></picture>')
    return f'''<div class="tcard"><div class="tcard-pic">{pic(False)}</div><h1 data-no-i18n><span>Sundown</span> <span>Trail</span></h1><div class="tcard-front" aria-hidden="true">{pic(True)}</div></div>'''

def build_sundown():
    p = "../"
    S = lambda name, alt, **k: shot(p, SD + name, alt, **k)
    def place(id_, name, line, pictures, cls=""):
        return f'''<section class="section place {cls}" aria-labelledby="{id_}">
  <div class="wrap place-t"><h2 class="h-l" id="{id_}">{name}</h2><p class="lead">{line}</p></div>
  {pictures}
</section>'''
    body = f'''{title_card(p)}
<section class="wrap tcard-t">
  <p class="lead">An open-world western with a castle on a cliff, a temple in the bamboo and a railroad through the desert.</p>
  <div><div class="m-links"><a class="btn btn--solid" href="{p}sundown-trail/download/">Get it for Android</a><a class="btn" href="{p}sundown-trail/">Play the early version</a></div>
  <p class="mini muted">{EARLY_BUILD}</p></div>
</section>
'''
    body += place("falkenrath", "Falkenrath", "A castle town above a great waterfall. A hanging bridge leads to it.", f'''<div class="wrap mosaic">
    {S("falkenrath-falls", "The great waterfall, with the hanging bridge and the castle high above it", cls="tall", pos="54% 50%")}
    {S("falkenrath-bridge", ALT["bridge"])}
    <div class="two">{S("falkenrath-square", "Falkenrath’s town square by day, with half-timbered houses and people walking", sizes=THIRD)}{S("falkenrath-night", "The castle gate and the square at night, lamps and windows lit", sizes=THIRD)}</div>
  </div>''')
    body += place("jade-hollow", "Jade Hollow", "A bamboo valley, and in it the Temple of the Quiet Rain. At dusk the lanterns come on.", f'''<div class="diptych">
    {S("jade-morning", "The temple of Jade Hollow through the bamboo in the morning")}{S("jade-dusk", "The same temple at dusk, its lanterns lit")}
  </div>''')
    body += place("winter-woods", "The winter woods", "Up in the mountains everything lies under snow. The snowy trees come from polygoniq’s snow pack.", f'''<div class="wrap pair">
    {S("winter-woods", "Eli on Juniper in deep snow, snow-covered trees behind them", pos="55% 50%")}{S("winter-sunset", "A rider in the snow against the setting sun", pos="58% 50%")}
  </div>''')
    body += place("copperbell", "Copperbell and the railroad", "A frontier town with a main street, and a steam train on a railroad of its own.", f'''<div class="wrap pair pair--flip">
    {S("copperbell", "Copperbell’s main street with the sun going down behind the houses", pos="30% 50%")}{S("train", "Steam train No. 60 at the desert station")}
  </div>''')
    body += f'''<section class="wrap section" id="people" aria-labelledby="people-h">
  <div class="cast">
    <div class="cast-t"><h2 class="h-l" id="people-h">The people</h2><p>Eli Rourke is the hero, Juniper is his horse. Lottie Ransome, Mae, Abel, Hollis, Judge Crane and Sigrun Vik, the bard, live around them, with townsfolk and outlaws.</p><p class="muted">I made them in Blender, starting from MakeHuman bodies.</p></div>
    {person(p, "rider", ALT["rider"], "Eli and Juniper")}{person(p, "lottie", ALT["lottie"], "Lottie Ransome")}
  </div>
</section>
<section class="somna" id="somna" aria-labelledby="somna-h">
  <div class="somna-n">{picture(p + SD + "somna-night", "Somna standing in the snow under the moon", 1600, 900, "100vw")}</div>
  <div class="wrap somna-t"><h2 class="h-xl" id="somna-h">Somna</h2><p class="lead">She comes at night and feeds on nightmares.</p></div>
  <div class="wrap somna-f">
    <div class="arch rv"><a class="arch-in zoom" href="{p}{D3}somna-portrait.webp" data-zoom>{picture(p + D3 + "somna-portrait", "Somna’s white porcelain face, black eyes and long black hair", 1200, 1600, "(max-width: 760px) 80vw, 420px")}</a></div>
    <div><p>She is my own character: 2.73 metres tall, with a white porcelain face and long black hair.</p><p>She has her own mission and her own fight. It’s called The Night Mare.</p></div>
  </div>
</section>
<section class="wrap section" id="vehicles" aria-labelledby="veh-h">
  <div class="s-head"><h2 class="h-l" id="veh-h">Wheels and steam</h2><p class="muted">A steam train, a stagecoach, a covered wagon, a traction engine, steam cars and buggies, all modelled in Blender.</p></div>
  <div class="turns">
    <figure>{loop(p, "turn-engine", ALT["engine"], 960, 720)}<figcaption>Steam traction engine</figcaption></figure>
    <figure>{loop(p, "turn-coach", ALT["coach"], 960, 720)}<figcaption>Stagecoach</figcaption></figure>
    <figure>{loop(p, "turn-car", ALT["car"], 960, 720)}<figcaption>Steam car</figcaption></figure>
  </div>
  <div class="halves">{shot(p, D3 + "covered-wagon", "Covered wagon with a canvas top and red sides", "Covered wagon", 1600, 1200)}{shot(p, D3 + "surrey", "Black buggy with red wheels and a fringed canopy", "Buggy", 1600, 1200)}</div>
</section>
<section class="wrap section section--flush" id="making" aria-labelledby="make-h">
  <div class="s-head"><h2 class="h-l" id="make-h">How it is made</h2></div>
  <div class="halves">{shot(p, D3 + "stagecoach", ALT["coach"], "The stagecoach in Blender", 1600, 1200, cls="cut")}{S("stagecoach", "The same stagecoach in the game, pulled by its horses", cap="The same one on the road", pos="42% 50%", cls="cut")}</div>
  <div class="made"><p>Every model starts in Blender. The game around them runs on Three.js.</p><p>I build it in parts, 30 so far: the open world, the horse, gunfights, towns, hunting, a ranch, story missions, the winter woods and a 3D map.</p><p>On Android it plays offline, with touch controls, a photo mode and graphics settings.</p></div>
</section>
{next_page("floodgame.html", "Next: FLOODGAME")}
''' + closing(p)
    page("work/sundown-trail.html", "Sundown Trail", f"Sundown Trail, an open-world western by THE AAMIR SHEIKH: Falkenrath castle, the temple of Jade Hollow, winter woods, steam trains and Somna. Free for Android, version {DOWNLOAD['version']}.",
         body, scripts=("work.js",), og="assets/img/og-sundown.jpg")

# ================================================================= FLOODGAME
def build_floodgame():
    p = "../"
    def ride(name, title, line, alt):
        return f'''<figure class="ride-card">{loop(p, "ride-" + name, alt, 720, 540)}<figcaption><h3 class="h-l" data-no-i18n>{title}</h3><p>{line}</p></figcaption></figure>'''
    body = f'''<div class="flood-top">{loop(p, "safed-swim", ALT["swim"], 1280, 720, sizes="100vw", eager=True)}
  <div class="wrap flood-t"><h1 class="h-xl" data-no-i18n>FLOODGAME</h1><p class="lead">A third-person adventure in a drowned world, with a white fox at your side.</p><p class="mini muted">In development in Unreal Engine 5. The name is a working title.</p></div>
</div>
<section class="wrap section" id="safed" aria-labelledby="safed-h">
  <div class="place-t"><h2 class="h-l" id="safed-h" data-no-i18n>Safed</h2><p class="lead">A white fox with a grey scarf. I modelled, rigged and animated him in Blender, and he has 17 moves.</p></div>
  <figure class="shot sheet"><a class="zoom" href="{p}{D3}safed-sheet.webp" data-zoom><picture><source media="(max-width: 620px)" srcset="{p}{D3}safed-sheet-tall-sm.webp 800w, {p}{D3}safed-sheet-tall.webp 1200w" sizes="92vw">{picture(p + D3 + "safed-sheet", "Safed from the front, from the side, diagonally from behind and from the back", 2400, 1000, "(max-width: 1360px) 92vw, 1296px")}</picture></a></figure>
</section>
<div class="runner" data-runner aria-hidden="true"><i></i></div>
<section class="wrap section" id="rides" aria-labelledby="rides-h">
  <div class="place-t"><h2 class="h-l" id="rides-h">You don’t ride him like a horse. He changes shape.</h2></div>
  <div class="ride-cards">
    {ride("flow", "Flow", "A wave you surf.", "Safed melted into a wave, a dark figure standing on his back")}
    {ride("glide", "Glide", "Four wings that carry you.", "Safed in the air with four wide wings, a dark figure on his back")}
    {ride("sling", "Sling", "Hold to load, let go to shoot.", "Safed crouching, a dotted arc showing where he will fly")}
  </div>
  <div class="moves"><a class="btn" href="{p}{M}safed-moves.mp4" {play_attrs("safed-moves", p)}>{ico("play")} Watch all his moves</a><p class="mini muted">These are animation tests. The dark shape stands in for the player.</p></div>
</section>
<section class="wrap section section--flush" id="tests" aria-labelledby="tests-h">
  <div class="place-t"><h2 class="h-l" id="tests-h">Early tests in the engine</h2><p class="lead">Grey boxes and no art yet. This is where I find out if it’s fun to move. You can already ride, swim, dive and climb, and there is a first level, a flooded metro station.</p></div>
  <div class="mosaic mosaic--3">{shot(p, FL + "swim", "Grey-box test: Safed swims through a flooded tunnel")}
  <div class="two two--col">{shot(p, FL + "follow", "Grey-box test: Safed runs across an empty test level", sizes=THIRD, pos="35% 60%")}{shot(p, FL + "glide", "Grey-box test: Safed glides over the ground with his wings out", sizes=THIRD, pos="35% 60%")}</div></div>
  <div class="made made--2"><p>Built in Unreal Engine 5 and C++, with a painterly look.</p><p>PC and console come first, then Mac, iPhone and Android.</p></div>
</section>
{next_page("3d.html", "Next: 3D")}
''' + closing(p)
    page("work/floodgame.html", "FLOODGAME", "FLOODGAME, a third-person adventure in a drowned world by THE AAMIR SHEIKH, in development in Unreal Engine 5. Meet Safed, the white fox who changes shape.",
         body, scripts=("work.js",), og="assets/img/og-flood.jpg")

# ================================================================= 3D
def build_3d():
    p = "../"
    def turn(name, alt, cap, cls="", eager=False, sizes=HALF):
        return (f'''<figure class="turn {cls}" data-turn>{loop(p, name, alt, 960, 720, sizes=sizes, eager=eager)}<label class="turn-bar" hidden><span class="sr">Turn the model</span><input type="range" min="0" max="119" value="0"></label><figcaption>{cap}</figcaption></figure>''')
    D = lambda name, alt, cap="", **k: shot(p, D3 + name, alt, cap, **{**dict(w=1600, h=1200), **k})
    steps = [("blender-2", "A pink donut with sprinkles beside a ceramic mug in warm light"), ("blender-5", "A walnut coffee table on a light wooden floor"), ("blender-1", "The donut and the mug in a beam of sunlight")]
    first = "".join(f'<figure class="shot"><a class="zoom" href="{p}{B}{f}.webp" data-zoom><img src="{p}{B}{f}.webp" alt="{esc(a)}" width="1600" height="900" loading="lazy" decoding="async"></a></figure>' for f, a in steps)
    body = f'''<section class="wrap d3-top">
  <div class="d3-t"><h1 class="h-xl">3D</h1><p class="lead">Vehicles, people, a fox and a castle. I model them in Blender, most of them for my games.</p><p class="mini muted turn-hint">Drag a model to turn it.</p></div>
  {turn("turn-engine", ALT["engine"], "Steam traction engine", eager=True, sizes="(max-width: 860px) 92vw, 860px")}
</section>
<section class="wrap section section--flush" id="places" aria-labelledby="places-h">
  <div class="s-head"><h2 class="h-l" id="places-h">Places in the game</h2>{more("sundown-trail.html", "See Sundown Trail")}</div>
  <div class="mosaic mosaic--flip">{shot(p, SD + "falkenrath-dusk", "Falkenrath against a pink evening sky, the first windows lit")}
  <div class="two two--col">{shot(p, SD + "jade-dusk", "The temple of Jade Hollow at dusk, its lanterns lit", sizes=THIRD)}{shot(p, SD + "falkenrath-square", "Falkenrath’s town square by day, with half-timbered houses and people walking", sizes=THIRD)}</div></div>
</section>
<section class="wrap section section--flush" id="people" aria-labelledby="people-h">
  <div class="cast"><div class="cast-t"><h2 class="h-l" id="people-h">People</h2><p>Eli and Lottie from Sundown Trail, and Juniper the horse.</p></div>
  {person(p, "rider", ALT["rider"], "Eli and Juniper")}{person(p, "lottie", ALT["lottie"], "Lottie Ransome")}</div>
</section>
<section class="wrap section section--flush" id="somna" aria-labelledby="somna-h">
  <div class="solo"><div class="solo-t"><h2 class="h-l" id="somna-h" data-no-i18n>Somna</h2><p>The Dreamsnatcher, my own character. 2.73 metres tall, with a porcelain face and strings of beads.</p></div>
  {D("somna", ALT["somna"], w=1200, h=1600, sizes=THIRD, cls="port")}{D("somna-portrait", "Somna’s white porcelain face, black eyes and long black hair", w=1200, h=1600, sizes=THIRD, cls="port")}</div>
</section>
<section class="wrap section section--flush" id="safed" aria-labelledby="safed-h">
  <div class="s-head"><h2 class="h-l" id="safed-h" data-no-i18n>Safed</h2>{more("floodgame.html", "Meet him in FLOODGAME")}</div>
  <div class="halves">{D("safed", "Safed, three-quarter view")}{D("safed-side", "Safed from the side, his scarf hanging down")}</div>
</section>
<section class="wrap section section--flush" id="vehicles" aria-labelledby="veh-h">
  <div class="s-head"><h2 class="h-l" id="veh-h">Vehicles</h2></div>
  <div class="halves">{turn("turn-coach", ALT["coach"], "Stagecoach")}{turn("turn-car", ALT["car"], "Steam car")}
  {D("covered-wagon", "Covered wagon with a canvas top and red sides", "Covered wagon")}{D("surrey", "Black buggy with red wheels and a fringed canopy", "Buggy")}</div>
</section>
<section class="wrap section section--flush" id="props" aria-labelledby="props-h">
  <div class="solo solo--wide"><div class="solo-t"><h2 class="h-l" id="props-h">The revolver</h2><p>Dark steel, brass and a wooden grip.</p></div>{D("revolver", "Dark revolver with brass parts and a wooden grip")}</div>
</section>
<section class="wrap section section--flush" id="first-steps" aria-labelledby="first-h">
  <div class="first"><div><h2 class="h-m" id="first-h">First steps</h2><p class="muted">A donut, a mug and a walnut table. This is where it started, in spring 2026.</p></div>{first}</div>
</section>
<p class="wrap next">{more("../projects.html", "See all work")}</p>
''' + closing(p)
    page("work/3d.html", "3D", "3D work by THE AAMIR SHEIKH, modelled in Blender: steam engines, a stagecoach, Eli and Juniper, Somna, Safed the fox, and the places of Sundown Trail.",
         body, scripts=("work.js",), og="assets/img/og-3d.jpg")

def build():
    build_work(); build_sundown(); build_floodgame(); build_3d()

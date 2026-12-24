"""About (purpose.html): one page about him. Who he is, what he works with, how a fox gets made, the run so far,
the part that usually gets cut, and what is on the desk now. Its styles are in css/55-about.css, its words in i18n_v4_about.py."""
import os
from core import ROOT, B, M, ico, page, closing, more, picture

A = "assets/img/about/"

# ================================================================= HIS PHOTO
# Save a portrait as assets/img/aamir.webp (upright, 1200 x 1600, face in the upper half) and run the build: it takes the
# arch at the top of the page by itself, and the note under it goes. Until then Safed, the fox from FLOODGAME, sits in for him.
PHOTO = "assets/img/aamir.webp"

def portrait():
    if os.path.exists(os.path.join(ROOT, PHOTO)):
        img = f'<img src="{PHOTO}" alt="Portrait of THE AAMIR SHEIKH" width="1200" height="1600" fetchpriority="high" decoding="async">'
        return f'<figure class="ab-me"><div class="arch">{img}</div></figure>'
    img = picture(A + "safed-portrait", "Safed, a white fox with a grey scarf, looking straight at you", 1200, 1600,
                  "(max-width: 760px) 290px, (max-width: 1360px) 30vw, 400px", eager=True)
    return f'''<figure class="ab-me"><div class="arch">{img}</div>
    <figcaption class="hand">Not me. That’s Safed, the fox from my next game. He’s more photogenic.</figcaption></figure>'''

# ================================================================= WHAT HE WORKS WITH
# craft, one sentence, the tools
CRAFTS = [
    ("Video and motion", "Cuts on the beat. Colour that sets the mood.", "Premiere Pro, After Effects, DaVinci Resolve"),
    ("3D", "Props, scenes and whole casts, lit until they feel real.", "Blender, MPFB, Cascadeur"),
    ("Games", "Systems, feel and atmosphere, all poured into Sundown Trail.", "Three.js, Unreal Engine 5, Android Studio"),
    ("Design and drawing", "Where every idea starts.", "Illustrator, Photoshop, Figma, Krita, Sketchbook"),
    ("Web", "Fast, hand-written sites that work everywhere.", "HTML, CSS, JavaScript, VS Code"),
    ("Code and robotics", "C++ from the ground up. Hardware that talks back.", "C++, Python, CoppeliaSim, Arduino IDE"),
]

# ================================================================= THE RUN SO FAR
RUN = [
    ("2025", ["Started computer science at Tezpur University"]),
    ("Jan 2026", ["Shipped this site, version one"]),
    ("May 2026", ["Survived the Blender donut"]),
    ("Jun – Aug", ["Went deep on motion design"]),
    ("Sep 2026", ["Smart India Hackathon, and a 90-day challenge"]),
    ("Oct 2026", ["Robots, a western and a 4K ad"]),
    ("Nov 2026", ["Sundown Trail, playable on this site"]),
    ("Dec 2026", ["Sundown Trail on Android", "FLOODGAME begins in Unreal Engine 5"]),
]

# ================================================================= THE PART THAT USUALLY GETS CUT
# the trouble, what he does about it
TROUBLES = [
    ("The voice that says I’m not good enough.", "I keep receipts. This site is one."),
    ("My own game ran hot and slow on my phone.", "Measure first. Cut the work nobody sees."),
    ("Google Play didn’t take my cards for its US$25 fee.", "Ship it free on my own site first. The store can wait."),
    ("Too much to learn, all at once.", "Learn by building, the same week."),
]

def fox(n, alt):
    return picture(f"{A}safed-{n}", alt, 874, 828, "(max-width: 760px) 44vw, 26vw", "ab-fox")

def build():
    crafts = "".join(f'<div><dt>{c}</dt><dd><p>{line}</p><p class="ab-tools" data-no-i18n>{tools}</p></dd></div>' for c, line, tools in CRAFTS)
    run = "".join(f'<li><span class="ab-when">{w}</span><span class="ab-what">{"".join(f"<span>{t}</span>" for t in ts)}</span></li>' for w, ts in RUN)
    troubles = "".join(f'<li><p class="ab-trouble">{t}</p><p class="ab-answer">{a}</p></li>' for t, a in TROUBLES)
    moves = f'data-play="{M}safed-moves.mp4" data-title="Safed" data-poster="{M}safed-moves.webp" data-ori="h"'
    body = f'''<section class="wrap page-head ab-open">
  <div class="ab-hello">
    <h1 class="h-xl slash-in">Every game starts with a <em>tutorial</em>. This is mine.</h1>
    <p class="lead">I’m in my second year of computer science at Tezpur University in Assam. When the lectures stop, I cut films, build things in Blender and make games.</p>
    <p class="ab-why">A cut on the beat. Light falling just right. A robot that finally balances. Same rush, every time.</p>
  </div>
  {portrait()}
</section>

<section class="wrap section ab-with">
  <h2 class="h-m">What I work with</h2>
  <dl class="ab-credits">{crafts}</dl>
</section>

<section class="section ab-make cv" id="fox">
  <div class="wrap">
    <h2 class="h-l">How a fox gets made</h2>
    <p class="lead muted">Safed is your companion in FLOODGAME, the game I’m building now. Making him went like this.</p>
    <ol class="ab-line">
      <li><div class="ab-stand">{fox("first", "Safed’s first model from the side: the tail is covered in stray grey spots")}</div>
        <div class="ab-words"><h3>First model</h3><p>Nobody ordered a spotted tail.</p></div></li>
      <li><div class="ab-stand">{fox("second", "Safed’s second model from the same side: clean layers of fur in the tail and a looser scarf")}</div>
        <div class="ab-words"><h3>Second model</h3><p>New tail, looser scarf.</p></div></li>
      <li class="ab-go"><div class="ab-stand"><div class="ab-run" role="img" aria-label="Safed running"></div></div>
        <div class="ab-words"><h3>Then he ran</h3><p>A skeleton and 17 moves, all in Blender.</p>
          <a class="more" href="{M}safed-moves.mp4" {moves}>{ico("play")} Watch all 17 moves (test film)</a></div></li>
    </ol>
    <figure class="ab-ue">
      {picture(A + "safed-unreal", "Safed stands next to a brown chequered pillar with a pointed nose, in an empty grey test level", 1500, 1000, "(max-width: 760px) 100vw, 62vw")}
      <figcaption><h3>Now he’s in Unreal Engine 5</h3><p>An early grey test level. The pillar with the nose is the player, for now.</p></figcaption>
    </figure>
  </div>
</section>

<section class="wrap section ab-so-far cv">
  <div><h2 class="h-l">The run so far</h2>
    <figure class="ab-donut"><img src="{B}blender-2.webp" alt="Blender render: a pink-iced donut with sprinkles beside a ceramic mug in warm light" width="1600" height="900" loading="lazy" decoding="async">
      <figcaption>The donut in question.</figcaption></figure></div>
  <ol class="ab-times">{run}</ol>
</section>

<section class="ab-cut cv">
  <div class="wrap section">
    <h2 class="h-m">The part that usually gets cut</h2>
    <p class="ab-rest">Everyone shows the highlight reel. Here’s the rest.</p>
    <ul class="ab-troubles">{troubles}</ul>
  </div>
</section>

<section class="wrap section ab-last cv">
  <div><h2 class="h-m">On the desk now</h2>
    <p class="pull"><a href="work/floodgame.html">FLOODGAME</a>, in <span class="nb">Unreal Engine 5.</span> <a href="work/sundown-trail.html">Sundown Trail</a>, on its way to Google Play. And <a href="projects.html#echo-balancer">a robot</a> that has to learn to balance.</p></div>
  <div><h2 class="h-m">Things I love</h2>
    <p class="pull">Wolves. Red Dead <span class="nb">Redemption 2.</span> A black-and-white film about two men and a lighthouse.</p>
    {more("inspirations.html", "What I took from each")}</div>
</section>
{closing("")}'''
    page("purpose.html", "About", "THE AAMIR SHEIKH studies computer science at Tezpur University and makes films, 3D and games. How a fox gets made, the run so far, and the part that usually gets cut.", body)

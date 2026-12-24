"""About: Story, Struggles and Skills, with one page per skill (purpose.html, struggles.html, skills.html, skills/*.html)."""
from core import (esc, ico, B, CLIP, BLENDER, chapter_nav, page, page_head, clip_html)

# ================================================================= STORY
def build_story():
    body = page_head("I", "Origin", "Every game starts with a <em>tutorial</em>. This is mine.",
        "A log of what I can do, what I’m building and where I’m headed.", "flame")
    facts = [("graduation-cap", "B.Tech CSE", "Tezpur University, Assam"), ("clapperboard", "Editor & animator", "Premiere · After Effects · Resolve"),
             ("box", "3D", "Blender"), ("gamepad-2", "Game dev", "Three.js · Unreal · Godot"), ("bot", "Robotics", "Python · C++ · Arduino")]
    fact_html = "".join(f'<li class="rv">{ico(i if i != "graduation-cap" else "award")}<b>{t}</b><span>{d}</span></li>' for i, t, d in facts)
    body += f'''
<section class="wrap cv"><ul class="id-card">{fact_html}</ul></section>
<section class="wrap section cv">
  <div class="split">
    <div class="side"><p class="label">{ico("heart")} Why</p></div>
    <div class="main"><p class="h-m rv">One place for the whole picture: skills, projects in progress, failures, and the stories that keep me going.</p></div>
  </div>
  <div class="split">
    <div class="side"><p class="label">{ico("zap")} The rush</p></div>
    <div class="main"><p class="h-m rv">A cut on the beat. Light falling just right. A robot that finally balances. Same rush, every time.</p></div>
  </div>
  <div class="split">
    <div class="side"><p class="label">{ico("trees")} The pack</p></div>
    <div class="main"><p class="h-m rv">A wolf is strong because of its pack. Team LUMOS, my eYRC team, everyone who answered a question I was embarrassed to ask.</p></div>
  </div>
</section>

<section class="wrap section cv" style="padding-top:0">
  <div class="s-head"><p class="label">{ico("map-pin")} The run so far</p><h2 class="h-l split-words">Checkpoints.</h2></div>
  <ol class="timeline">
    <li class="rv"><span class="when">2025</span><div><h3>{ico("award")} Joined B.Tech CSE, Tezpur</h3></div></li>
    <li class="rv"><span class="when">Jan 2026</span><div><h3>{ico("globe")} Shipped this site, version one</h3></div></li>
    <li class="rv"><span class="when">May 2026</span><div><h3>{ico("box")} Survived the Blender donut</h3></div></li>
    <li class="rv"><span class="when">Jun – Aug</span><div><h3>{ico("clapperboard")} Went deep on motion design</h3></div></li>
    <li class="rv"><span class="when">Sep 2026</span><div><h3>{ico("trophy")} SIH 2026 + the 90-day challenge</h3></div></li>
    <li class="rv"><span class="when">Oct 2026</span><div><h3>{ico("zap")} Robots, a western and a 4K ad</h3></div></li>
    <li class="rv"><span class="when">Nov 2026</span><div><h3>{ico("gamepad-2")} Sundown Trail, playable on this site</h3></div></li>
    <li class="rv"><span class="when">Dec 2026</span><div><h3>{ico("box")} A western cast, built in Blender</h3></div></li>
    <li class="rv"><span class="when">Dec 2026</span><div><h3>{ico("smartphone")} Sundown Trail on Android</h3></div></li>
    <li class="rv"><span class="when">Dec 2026</span><div><h3>{ico("wind")} FLOODGAME begins in Unreal Engine 5</h3></div></li>
  </ol>
</section>

<section class="wrap section cv" style="padding-top:0">
  <div class="s-head"><p class="label">{ico("arrow-right")} Next quests</p></div>
  <ul class="quests">
    <li class="rv">{ico("gamepad-2")}<h3>Sundown Trail on Google Play</h3></li>
    <li class="rv">{ico("wind")}<h3>Build FLOODGAME in Unreal Engine 5</h3></li>
    <li class="rv">{ico("code-xml")}<h3>Get strong at C++ &amp; DSA</h3></li>
    <li class="rv">{ico("bot")}<h3>Finish eYRC strong</h3></li>
    <li class="rv">{ico("shopping-bag")}<h3>Take on real clients</h3></li>
  </ul>
</section>
''' + chapter_nav("purpose.html", "")
    page("purpose.html", "Story", "Who THE AAMIR SHEIKH is, why this site exists and where he’s headed — Chapter I.", body)

# ================================================================= STRUGGLES
def build_struggles():
    trials = [
        ("clock", "Time", "Never enough hours.", "Small daily tasks, tracked in 90 Day Progress."),
        ("layers", "The learning curve", "Too much to learn, all at once.", "Learn by building — the same week."),
        ("eye", "Self-doubt", "The voice that says I’m not good enough.", "I keep receipts. This site is one."),
        ("cpu", "Resources", "Hardware is expensive. Renders are slow.", "Free tools first. Simulate before buying."),
        ("sun-dim", "Balance", "Too many tabs open in life.", "Clear goals. Ask for help. No wolf hunts alone."),
        ("credit-card", "Paying the store", "My cards couldn’t pay Google Play’s US$25 fee.", "Ship it free on my own site first. The store can wait."),
        ("smartphone", "Phones", "My own game ran hot and slow on my phone.", "Measure first. Cut the work nobody sees."),
        ("shield-check", "Licences", "Not every asset can go everywhere.", "Read the licence before the download."),
    ]
    rows = ""
    for i, (icon, name, h, camp) in enumerate(trials, 1):
        rows += f'''<article class="trial rv">
  <div class="no">0{i}</div>
  <div class="body"><p class="label">{ico(icon)} {name}</p><h2 class="mt-s">{h}</h2></div>
  <div class="camp"><p class="label">{ico("flame")} Base camp</p><p>{camp}</p></div>
</article>'''
    body = page_head("II", "A survivor is born", "Everyone shows the highlight reel. <em>Here’s the rest.</em>",
        "What I’m fighting right now — and what I’m doing about it.", "mountain")
    body += f'<section class="wrap cv" style="padding-bottom:clamp(48px,8vw,120px)">{rows}</section>'
    body += '''<section class="wrap section">
  <p class="pull split-words">Every version of me that failed taught the <em>next one</em> something.</p>
</section>''' + chapter_nav("struggles.html", "")
    page("struggles.html", "Struggles", "The struggles behind the work — time, the learning curve, self-doubt — and how THE AAMIR SHEIKH fights each one. Chapter II.", body)

# ================================================================= SKILLS
SKILLS = [
    ("video-editing", "Video Editing", "scissors", 4, "Confident", "Cuts on the beat. Colour that sets the mood.",
     ["Premiere Pro", "After Effects", "DaVinci Resolve"], ["Rotoscoping", "Tracking", "Masking"],
     ["Colour grading", "Compositing", "Transitions", "Motion graphics"], ["money-follows", "drift-grade", "drift-tracking", "chalamet-edit", "liquid-death", "coca-cola-doc"], []),
    ("modeling-3d", "3D Modelling", "box", 3, "Working", "Props, scenes and whole casts in Blender, lit until they feel real.",
     ["Blender", "MPFB (MakeHuman)", "Cascadeur", "Unreal Engine"], ["Modelling", "Texturing", "Lighting", "Rendering", "Baking"],
     ["Hard-surface", "Sculpting", "Shading", "Depth of field", "Characters (MPFB)", "Game-ready LODs"], ["blind-justice"], [b[0] for b in BLENDER]),
    ("graphic-design", "Graphic Design", "pen-tool", 3, "Working", "Layout, type and image, working together.",
     ["Illustrator", "Photoshop", "Figma"], ["Masking", "Recompositing"],
     ["Colour grading", "Compositing", "Text composition"], ["create-blue", "lego-engineering"], []),
    ("frontend", "Frontend Development", "code-xml", 3, "Working", "Fast, hand-written sites that work everywhere.",
     ["VS Code", "Chrome DevTools", "Figma"], ["HTML5", "CSS3", "JavaScript", "React (learning)"],
     ["Responsive", "Accessible", "Themes & sound"], [], []),
    ("drawing", "Drawing & Sketching", "brush", 3, "Working", "Where every idea starts.",
     ["2D Pincel", "Krita", "Sketchbook"], ["Graphics tablet", "Traditional"],
     ["Line art", "Inking", "Colouring", "Character design", "Concept art"], [], []),
    ("animation", "Animation", "sparkles", 2, "Learning", "Frame by frame or keyframed — making things feel alive.",
     ["OpenToonz", "Adobe Animate", "Blender", "Cascadeur"], ["Interpolation", "Principles", "Upscaling"],
     ["Frame by frame", "2D", "3D"], ["ink-reveal", "meant-to-be-felt", "design-is-a-game", "this-is-my", "physics-robotics"], []),
    ("game-dev", "Game Development", "gamepad-2", 3, "Working", "Systems, feel and atmosphere — all into Sundown Trail.",
     ["Three.js", "Unreal Engine", "Android Studio", "Blender", "Godot"], ["JavaScript", "C++", "WebGL", "Physics"],
     ["Game logic", "UI / menus", "Touch controls", "Performance"], [], []),
    ("programming-robotics", "Programming & Robotics", "bot", 2, "Learning", "C++ from the ground up. Hardware that talks back.",
     ["Python", "C++", "CoppeliaSim", "Arduino IDE"], ["PID", "LQR", "ESP32 · LoRa"],
     ["Simulate first", "Daily practice"], [], []),
]

def notches(n):
    return '<span class="notches" aria-hidden="true">' + "".join(f'<i class="{"f" if i < n else ""}"></i>' for i in range(5)) + '</span>'

def build_skills():
    cards = ""
    for i, s in enumerate(SKILLS):
        slug, name, icon, n, lvl, blurb, tools, tech, methods, seen, imgs = s
        cards += f'''<a class="charm rv" href="skills/{slug}.html">
  <span class="charm-i">{ico(icon)}</span>
  <h2>{name}</h2>
  <div class="top-r">{notches(n)}<span class="notches-lbl">{lvl}</span><span class="sr">Level: {lvl}, {n} of 5</span></div>
  <p class="tools">{" · ".join(tools)}</p>
  <span class="go" aria-hidden="true">{ico("arrow-up-right")}</span>
</a>'''
    body = page_head("III", "Craft", "Tools change. <em>Taste</em> compounds.", "Filled notches = how much of my build each skill takes.", "layers")
    body += f'''<section class="wrap cv" style="padding-bottom:clamp(48px,8vw,120px)"><div class="charms">{cards}</div></section>''' + chapter_nav("skills.html", "")
    page("skills.html", "Skills", "Skills of THE AAMIR SHEIKH: video editing, motion graphics, Blender 3D, graphic design, frontend, drawing, animation, game development and robotics. Chapter III.", body)

    for i, s in enumerate(SKILLS):
        slug, name, icon, n, lvl, blurb, tools, tech, methods, seen, imgs = s
        li = lambda xs: "".join(f"<li>{esc(x)}</li>" for x in xs)
        extra = ""
        if imgs:
            figs = "".join(f'<figure class="{"big" if k == 0 else ("sq" if k == 1 else "")} rv"><img src="../{B}{f}" alt="{esc(next(b[2] for b in BLENDER if b[0]==f))}" loading="lazy" decoding="async" width="1600" height="900"><figcaption>{esc(next(b[1] for b in BLENDER if b[0]==f))}</figcaption></figure>' for k, f in enumerate(imgs))
            extra += f'<section class="wrap section cv" style="padding-top:0"><div class="s-head"><h2 class="label">{ico("image")} Renders</h2></div><div class="bgal">{figs}</div></section>'
        if seen:
            clips = "".join(clip_html(CLIP[c], p="../") for c in seen)
            extra += f'<section class="wrap section cv" style="padding-top:0"><div class="s-head"><h2 class="label">{ico("film")} Proof of work</h2></div><div class="reel-grid">{clips}</div></section>'
        prev = SKILLS[i - 1]; nxt = SKILLS[(i + 1) % len(SKILLS)]
        body = f'''<section class="wrap page-head">
  <span class="big-num" aria-hidden="true">{i+1:02d}</span>
  <div class="chapter rv"><span class="roman">{ico(icon)}</span><span class="label"><a href="../skills.html" class="link">Skills</a> / {i+1:02d}</span></div>
  <h1 class="h-xl split-words slash-in">{name}</h1>
  <div class="top-r mt-m rv">{notches(n)}<span class="notches-lbl">{lvl} · {n}/5</span></div>
  <p class="lead muted rv rv-d2">{blurb}</p>
</section>
<section class="wrap" style="padding-bottom:clamp(48px,8vw,120px)">
  <div class="kit rv">
    <div><p class="label">{ico("pen-tool")} Tools</p><ul>{li(tools)}</ul></div>
    <div><p class="label">{ico("cpu")} Tech</p><ul>{li(tech)}</ul></div>
    <div><p class="label">{ico("sparkles")} Methods</p><ul>{li(methods)}</ul></div>
  </div>
  <p class="mt-m rv"><a class="btn btn--solid" href="../order.html?want={slug}">{ico("shopping-bag")} Order this</a></p>
</section>
{extra}
<section class="wrap section--tight"><ul class="index-list">
  <li><a href="{nxt[0]}.html"><span class="num">{ico("arrow-right")}</span><span class="t">{nxt[1]}</span><span class="d">Next skill</span></a></li>
  <li><a href="{prev[0]}.html"><span class="num">←</span><span class="t">{prev[1]}</span><span class="d">Previous skill</span></a></li>
</ul></section>'''
        page(f"skills/{slug}.html", name, f"{name} — tools, tech and methods THE AAMIR SHEIKH uses.", body, current="skills.html", depth=1)

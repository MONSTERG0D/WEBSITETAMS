"""Work: the mission list, the films, Sundown Trail and the other projects (projects.html)."""
from core import (esc, ico, M, SD, B, CLIPS, CLIPS2, BLENDER, play_attrs, art, chapter_nav, page, page_head,
                  video_tile_media, clip_html)

# Sundown Trail screenshots (v3.11): caption, alt text — what each capture shows
SUNDOWN_SHOTS = [
    ("Golden hour", "Sundown Trail: the rider walks through tall grass as the sun sets behind a stand of trees"),
    ("Swimming at dusk", "Sundown Trail: the rider swims in a lake at sunset, a red barn and a fence on the shore"),
    ("Riding Juniper", "Sundown Trail: the rider on Juniper, a bay mustang, crossing a dry field"),
    ("A herd in every coat", "Sundown Trail: saddled horses in many coat colours on open grass"),
    ("Dusk over the hills", "Sundown Trail: purple dusk over rolling hills and peaks"),
    ("Light through the trees", "Sundown Trail: low sun breaking through dark trees around the rider"),
    ("Horses by the hills", "Sundown Trail: a line of horses grazing below pine-covered hills"),
    ("Juniper, saddled", "Sundown Trail: Juniper standing saddled in a valley, ready to mount"),
]

# ================================================================= WORK
def build_work():
    clips = "".join(clip_html(c) for c in CLIPS)
    clips2 = "".join(clip_html(c) for c in CLIPS2)

    def mission(id_, tags, num, media, mode, title, icon, role, line, facts, links, flip):
        dl = "".join(f"<dt>{ico(fi)} {k}</dt><dd>{v}</dd>" for fi, k, v in facts)
        return f'''<article class="mission{' flip' if flip else ''}" id="{id_}" data-tags="{tags}">
  <div class="m-media"><div class="frame wipe {mode}">{media}<span class="m-num" aria-hidden="true">{num}</span></div></div>
  <div class="m-text rv rv-d1">
    <p class="label">Mission {num}</p>
    <h2>{ico(icon)} {title}</h2>
    <p class="role">{role}</p>
    <p class="m-line">{line}</p>
    <dl class="facts">{dl}</dl>
    <div class="m-links">{"".join(links)}</div>
  </div>
</article>'''

    # v3.11: screenshots from the game's test builds (assets/img/sundown/, cropped clean from Aamir's captures)
    st_figs = "".join(f'''<figure class="rv"><img src="{SD}st-{k+1}.webp" srcset="{SD}st-{k+1}-sm.webp 640w, {SD}st-{k+1}.webp 1280w" sizes="(max-width: 760px) 50vw, 31vw" alt="{esc(alt)}" loading="lazy" decoding="async" width="1280" height="800"><figcaption>{esc(cap)}</figcaption></figure>'''
                      for k, (cap, alt) in enumerate(SUNDOWN_SHOTS))
    st_film = f'''<figure class="big st-film rv"><a class="clip-a" href="{M}sundown-trail.mp4" {play_attrs("sundown-trail")} aria-label="Play the Sundown Trail in-game film">{video_tile_media("sundown-trail")}<span class="play-ico" aria-hidden="true">{ico("play")}</span></a><figcaption>In-game film</figcaption></figure>'''
    st_gal = f'''<div class="stgal-wrap"><h3 class="label stgal-h">{ico("image")} From the test builds</h3><div class="bgal stgal">{st_film}{st_figs}</div></div>'''
    m_sundown = mission("sundown-trail", "games", "02",
        '<img src="assets/img/sundown-trail-pause.webp" alt="Sundown Trail’s paper-journal pause menu: Resume, Save game, Load game, Settings, Quit to title" loading="lazy" decoding="async" width="780" height="1040">', "",
        "Sundown Trail", "gamepad-2", "A western, built one system at a time",
        "RDR2 made me want to build a world, not a level. Press Esc — this site’s menu is modelled on the game’s.",
        [("flame", "Status", '<span class="badge-live">Playable · browser and Android</span>'), ("layers", "Focus", "Game design · UI · Blender environments"),
         ("box", "Made in Blender", "People, Somna, horses, a castle, steam vehicles, winter trees"), ("globe", "Platform", "Browser · Android app (APK)"),
         ("gamepad-2", "Latest", "Parts 0–29: open world, horse, gunfights, towns, hunting, ranch, story missions, winter woods, a 3D map")],
        [f'<a class="btn btn--solid" href="sundown-trail/">{ico("gamepad-2")} Play in your browser</a>', f'<a class="btn" href="sundown-trail/download/">{ico("smartphone")} Download for Android</a>'], False)   # v3.12: the game itself, at /sundown-trail/; v3.13: the Android app
    rest = mission("echo-balancer", "robotics software", "04", art("echo"), "art-night", "Echo Balancer", "bot", "e-Yantra Robotics Competition 2026–27",
        "Keep an unstable robot upright. PID first, then LQR — in CoppeliaSim.",
        [("flame", "Status", '<span class="badge-live">In progress</span>'), ("code-xml", "Stack", "Python · CoppeliaSim"), ("award", "Competition", "eYRC · IIT Bombay")], [], True)
    rest += mission("robotic-arm", "robotics software", "05", art("arm"), "art-day", "Arm Control Suite", "cpu", "Desktop software for my robotic arm",
        "Test a move on screen. Press one button. Watch the real arm do it.",
        [("flame", "Status", '<span class="badge-live">In development</span>'), ("cpu", "Hardware", "Arm + gripper · Arduino"), ("layers", "Software", "Sim · kinematics · 3D view")], [], False)
    rest += mission("smart-bin", "robotics software", "06", art("bin"), "art-night", "Smart Bin", "trees", "Smart India Hackathon 2026 — Team LUMOS",
        "Bins report how full they are over LoRa. A priority engine tells drivers where to go first.",
        [("award", "Problem", "PS 195 · Smart Waste"), ("cpu", "Hardware", "ESP32-C3 · radar · SX1278"), ("code-xml", "Stack", "FastAPI · MongoDB · React Native")],
        [f'<a class="btn" href="https://github.com/BachirAfx/WasteFlow" target="_blank" rel="noopener">{ico("code-xml")} Code on GitHub</a>'], True)
    rest += mission("ninety-days", "software", "07", art("ninety"), "art-day", "90 Day Progress", "trophy", "My accountability app",
        "Big plans, small daily tasks, no overload. Saved on your own device.",
        [("zap", "Status", "Live"), ("code-xml", "Stack", "React · TypeScript")],
        [f'<a class="btn btn--solid" href="90-day-progress/">{ico("arrow-up-right")} Open the app</a>'], False)
    rest += mission("floodgame", "games", "08", art("flood"), "art-night", "FLOODGAME", "wind", "A flooded world, in Unreal Engine 5",
        "The game I’m building now: a third-person adventure in a drowned world. PC and console first, then Mac and phones.",
        [("flame", "Status", '<span class="badge-live">In development</span>'), ("cpu", "Engine", "Unreal Engine 5 · C++"), ("globe", "Platform", "PC · console, then Mac · iPhone · Android")], [], True)

    figs = "".join(f'<figure class="{"big" if k == 0 else ("sq" if k == 1 else "")} rv"><img src="{B}{f}" alt="{esc(alt)}" loading="lazy" decoding="async" width="1600" height="900"><figcaption>{esc(cap)}</figcaption></figure>' for k, (f, cap, alt) in enumerate(BLENDER))

    index_rows = [
        ("01", "Motion Reel 2026", "film", "Motion · edits · grades", "2026", "#reel", f"{M}money-follows.webp"),
        ("02", "Sundown Trail", "gamepad-2", "Game · UI", "Playable", "#sundown-trail", "assets/img/sundown-trail-pause.webp"),
        ("03", "Blender Studies", "box", "3D · lighting", "2026", "#blender", f"{B}blender-2.webp"),
        ("04", "Echo Balancer", "bot", "Robotics · eYRC", "2026", "#echo-balancer", "assets/img/art-echo.webp"),
        ("05", "Arm Control Suite", "cpu", "Robotics · software", "In dev", "#robotic-arm", "assets/img/art-arm.webp"),
        ("06", "Smart Bin", "trees", "IoT · SIH 2026", "2026", "#smart-bin", "assets/img/art-bin.webp"),
        ("07", "90 Day Progress", "trophy", "Software · React", "Live", "#ninety-days", "assets/img/art-ninety.webp"),
        ("08", "FLOODGAME", "wind", "Game · Unreal", "In dev", "#floodgame", "assets/img/art-flood.webp"),
    ]
    ptable = "".join(f'<li class="rv"><a href="{h}" data-peek="{img}"><span class="n">{n}</span><span class="t">{ico(ic)} <bdi>{t}</bdi></span><span class="k">{k}</span><span class="y">{y}</span><span class="ar">{ico("arrow-right")}</span></a></li>' for n, t, ic, k, y, h, img in index_rows)
    filters = [("all", "All", "layers"), ("motion", "Motion", "film"), ("3d", "3D", "box"), ("games", "Games", "gamepad-2"), ("robotics", "Robotics", "bot"), ("software", "Software", "code-xml")]
    fhtml = "".join(f'<button type="button" data-filter="{k}" aria-pressed="{"true" if k == "all" else "false"}">{ico(i)} {t}</button>' for k, t, i in filters)

    # v3.11: when each mission happened, from the facts above only (years, competitions, status)
    tl = [("Earlier", "", [("#reel", "Edits, grades & 3D", "")]),
          ("2026", "", [("#reel", "Motion Reel 2026", "14 films"), ("#blender", "Blender Studies", "3D"), ("#smart-bin", "Smart Bin", "SIH 2026"), ("#ninety-days", "90 Day Progress", "Live")]),
          ("Now", " mtl-now", [("#sundown-trail", "Sundown Trail", "In development"), ("#robotic-arm", "Arm Control Suite", "In development"), ("#echo-balancer", "Echo Balancer", "eYRC 2026–27"), ("#floodgame", "FLOODGAME", "In development")])]
    tl_html = "".join(f'''<li class="mtl-y{cls} rv"><span class="mtl-k">{k}</span><ul>{"".join(f'<li><a href="{h}"><b><bdi>{esc(t)}</bdi></b>{f"<span>{esc(st)}</span>" if st else ""}</a></li>' for h, t, st in items)}</ul></li>'''
                      for k, cls, items in tl)
    # v3.11: the missions as a small terminal: type help, ls, open 2 … (_build/js/work/20-terminal.js); without JavaScript it is a plain list
    term_ls = "".join(f'<li><a href="{h}">{n}  {esc(t)}</a></li>' for n, t, ic, k, y, h, img in index_rows)
    body = page_head("IV", "Missions", "The missions <em>log.</em>", "Hover to preview. Click to watch in full quality, with sound.", "clapperboard")
    body += f'''<section class="wrap" style="padding-bottom:clamp(40px,6vw,80px)">
  <ul class="ptable">{ptable}</ul>
  <h2 class="label mtl-h">{ico("clock")} Mission timeline</h2>
  <ol class="mtl">{tl_html}</ol>
</section>
<div class="peek" aria-hidden="true"><img alt=""></div>
<section class="wrap" style="padding-bottom:clamp(48px,8vw,120px)">
  <div class="filters" role="group" aria-label="Filter missions">{fhtml}</div>
  <article class="mission mission--full" id="reel" data-tags="motion">
    <div class="s-head"><p class="label">Mission 01</p><h2 class="h-xl split-words">Motion Reel 2026</h2><p class="muted rv">Kinetic type, spec ads, grades, tracking, 3D. Every film plays at its original quality.</p></div>
    <div class="reel-grid">{clips}</div>
    <div class="cat-head"><span class="label">Earlier</span><h2>Edits, grades &amp; 3D</h2></div>
    <div class="reel-grid">{clips2}</div>
  </article>
  {m_sundown}
  {st_gal}
  <article class="mission mission--full" id="blender" data-tags="3d">
    <div class="s-head"><p class="label">Mission 03</p><h2 class="h-xl split-words">Blender <em>Studies</em></h2><p class="muted rv">The donut, a mug, a walnut table — and one lamp moved a hundred times.</p><p class="muted rv">Since then: a whole cast of people, Somna, horses, a castle and steam vehicles for Sundown Trail (Mission 02).</p></div>
    <div class="bgal">{figs}</div>
  </article>
  {rest}
  <section class="pterm rv" aria-labelledby="pterm-h" data-pterm>
    <div class="pterm-bar"><i></i><i></i><i></i><h2 id="pterm-h" class="pterm-t">missions.log</h2></div>
    <div class="pterm-out" role="log" aria-live="polite" data-pterm-out>
      <p><span class="pterm-p" aria-hidden="true">aamir@tas:~$</span> ls missions</p>
      <ul class="pterm-ls">{term_ls}</ul>
      <p class="pterm-hint" data-pterm-hint hidden>Type help, ls or open 2 — then press Enter.</p>
    </div>
    <form class="pterm-in" data-pterm-form hidden><label class="pterm-p" for="pterm-cmd">aamir@tas:~$</label><input id="pterm-cmd" name="cmd" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="Terminal command" data-no-i18n></form>
  </section>
</section>
<div class="rank" aria-hidden="true"><b>D</b><span>Dull</span></div>''' + chapter_nav("projects.html", "")
    page("projects.html", "Work", "Projects by THE AAMIR SHEIKH: a 2026 motion reel, Blender 3D studies, Sundown Trail, eYRC Echo Balancer, robotic arm software, SIH Smart Bin and 90 Day Progress. Chapter IV.", body, scripts=("work.js",))

"""Inspirations: one panel per game, film, anime and person (inspirations.html)."""
from core import (ico, M, I, play_attrs, chapter_nav, page, page_head)

# ================================================================= INSPIRATIONS
# key, title, meta, one-liner, image key (assets/img/insp/<key>.webp), size class, motion
INSP_GAMES = [
    ("rdr2", "Red Dead Redemption 2", "Game · 2018", "A world that doesn’t need you — so you care about it.", "w8", "pan"),
    ("stray", "Stray", "Game · 2022", "Tell the story from knee height.", "w4", "zoom"),
    ("hollow", "Hollow Knight", "Game · 2017", "A tiny palette. A huge sense of place.", "w4", "glow"),
    ("tomb", "Tomb Raider trilogy", "Games · 2013–18", "Origin stories are about surviving, not winning.", "w4", "pan"),
    ("spidey", "Marvel’s Spider-Man 2", "Game · 2023", "Movement should feel good before it means anything.", "w4", "swing"),
    ("nier", "NieR: Automata", "Game · 2017", "The interface can be part of the story.", "w6", "glitch"),
    ("dmc", "Devil May Cry", "Games · 2001–", "Style is a score. Earn the S rank.", "w6", "slash"),
    ("stellar", "Stellar Blade", "Game · 2024", "Polish is respect for the player.", "w12", "pan"),
]
INSP_FILMS = [
    ("shawshank", "The Shawshank Redemption", "Film · 1994", "Patience is a plan. So is hope.", "w6", "rain"),
    ("angry", "12 Angry Men", "Film · 1957", "One room. No wasted frame.", "w6", "zoom"),
    ("lighthouse", "The Lighthouse", "Film · 2019", "Black, white and grain can be enough.", "w4", "flicker"),
    ("atonement", "Atonement", "Film · 2007", "One long take can carry a war.", "w4", "pan"),
    ("fightclub", "Fight Club", "Film · 1999", "Make people look twice.", "w4", "glitch"),
    ("alien", "Alien — Ripley", "Film · 1979", "Competence is the most heroic trait.", "w4", "scan"),
    ("mickey", "Mickey 17", "Film · 2025", "Each version of you gets a little better.", "w4", "snow"),
    ("thunder", "Thunderbolts*", "Film · 2025", "Broken people can still make a team.", "w4", "pan"),
    ("ff", "The Fantastic Four: First Steps", "Film · 2025", "The future as people once imagined it.", "w6", "flicker"),
    ("bnd", "Spider-Man: Brand New Day", "Film · 2026", "Starting over isn’t starting from zero.", "w6", "swing"),
    ("puss", "Puss in Boots: The Last Wish", "Film · 2022", "Painted, and moves like a comic.", "w6", "zoom"),
    ("aladdin", "Aladdin", "Film · Disney", "Wonder first, logic later.", "w6", "glow"),
]
INSP_ANIME = [
    ("nezha", "Ne Zha", "Animated film · 2019", "Fight the fate people write for you.", "w6", "glow"),
    ("jiang", "Jiang Ziya", "Animated film · 2020", "Ink, myth and big empty skies.", "w6", "pan"),
    ("onepiece", "One Piece", "Anime · 1999–", "Find your crew and keep sailing.", "w4", "swing"),
    ("hxh", "Hunter × Hunter", "Anime · 2011", "Rules make power interesting.", "w4", "zoom"),
    ("dororo", "Dororo", "Anime · 2019", "Take back what was taken, piece by piece.", "w4", "slash"),
    ("doro", "Dorohedoro", "Anime · 2020", "Grime and warmth can share a frame.", "w6", "glitch"),
    ("parasyte", "Parasyte -the maxim-", "Anime · 2014", "Change from the inside is still change.", "w6", "zoom"),
]

# how wide each panel is on screen, so phones and small windows fetch the 640px copy (v3.11)
IP_SIZES = {"w12": "(max-width: 760px) 100vw, 92vw", "w8": "(max-width: 760px) 100vw, 62vw", "w6": "(max-width: 760px) 100vw, 46vw", "w4": "(max-width: 760px) 100vw, 31vw"}

def insp_panel(k, title, meta, line, size, motion, serif=False, id_=""):
    idattr = f' id="{id_}"' if id_ else ""
    h = f'<h3 class="serif-i">{title}</h3>' if serif else f"<h3>{title}</h3>"
    return f'''<article class="ipanel {size} m-{motion} rv"{idattr}>
  <div class="ip-img"><img src="{I}{k}.webp" srcset="{I}{k}-sm.webp 640w, {I}{k}.webp 1200w" sizes="{IP_SIZES.get(size, "50vw")}" alt="" loading="lazy" decoding="async" width="1200" height="800"></div>
  <div class="ip-fx" aria-hidden="true"></div>
  <div class="ip-cap"><p class="label">{meta}</p>{h}<p class="take">“{line}”</p></div>
</article>'''

def build_inspirations():
    games = "".join(insp_panel(*x, id_=("stray" if x[0] == "stray" else "")) for x in INSP_GAMES)
    films = "".join(insp_panel(*x, serif=True) for x in INSP_FILMS)
    anim = "".join(insp_panel(*x) for x in INSP_ANIME)
    wolves = f'''<article class="ipanel w12 tall m-pan wolfpanel rv" id="wolves">
  <div class="ip-img"><img src="{I}wolves.webp" srcset="{I}wolves-sm.webp 640w, {I}wolves.webp 1200w" sizes="(max-width: 760px) 100vw, 92vw" alt="A pack of wolves walking through snowy forest" loading="lazy" decoding="async" width="1600" height="1000"></div>
  <div class="ip-fx" aria-hidden="true"></div>
  <div class="ip-cap"><p class="label">{ico("heart")} 00 · The pack · always</p>
    <h2 class="serif-i wolf-h">Wolves.</h2>
    <blockquote>“For the strength of the Pack is the Wolf, and the strength of the Wolf is the Pack.”<cite>Rudyard Kipling · 1894</cite></blockquote></div>
</article>'''
    people = f'''
<article class="ipanel w6 m-pan rv"><div class="ip-img"><img src="assets/img/mackesy-1.webp" alt="" loading="lazy" width="1200" height="800"></div><div class="ip-fx" aria-hidden="true"></div><div class="ip-cap"><p class="label">Book &amp; film · Charlie Mackesy</p><h3>The Boy, the Mole, the Fox &amp; the Horse</h3><p class="take">“A few lines of ink can carry more than a blockbuster.”</p></div></article>
<a class="ipanel w6 m-zoom rv" href="{M}chalamet-edit.mp4" {play_attrs("chalamet-edit")}><div class="ip-img"><img src="assets/img/chalamet.webp" alt="" loading="lazy" width="1200" height="800"></div><div class="ip-fx" aria-hidden="true"></div><div class="ip-cap"><p class="label">{ico("play")} Actor · watch my edit</p><h3>Timothée Chalamet</h3><p class="take">“More noise, more meaning.”</p></div></a>
<article class="ipanel w12 m-slash rv solid"><div class="ip-cap"><p class="label">Design studio</p><h3>Pentagram</h3><p class="take">“Hierarchy is kindness.”</p></div></article>
'''
    body = page_head("V", "Inspirations", "Everything I love <em>leaves a mark.</em>", "One line I took from each. Small nods are hidden all over this site.", "heart")
    body += f'''<section class="wrap" style="padding-bottom:clamp(48px,8vw,120px)">
  <div class="ipanels">{wolves}</div>
  <div class="cv"><div class="cat-head"><span class="label">{ico("gamepad-2")} 01</span><h2>Games</h2></div><div class="ipanels">{games}</div></div>
  <div class="cv"><div class="cat-head"><span class="label">{ico("film")} 02</span><h2>Films</h2></div><div class="ipanels">{films}</div></div>
  <div class="cv"><div class="cat-head"><span class="label">{ico("sparkles")} 03</span><h2>Anime &amp; animation</h2></div><div class="ipanels">{anim}</div></div>
  <div class="cv"><div class="cat-head"><span class="label">{ico("heart")} 04</span><h2>People</h2></div><div class="ipanels">{people}</div></div>
  <p class="pull split-words mt-l">Feel the <em>silence</em>.</p>
  <p class="mini muted mt-m">Mood photos from Unsplash — see <a class="link" href="credits.html">credits</a>. Titles belong to their creators.</p>
</section>''' + chapter_nav("inspirations.html", "")
    page("inspirations.html", "Inspirations", "The wolves, games, films, anime and people that inspire THE AAMIR SHEIKH. Chapter V.", body)

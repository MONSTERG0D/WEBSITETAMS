"""Things I love (inspirations.html): the wolves, then seven works that show in his own, each with the one line he took from
it and where you can see it. Everything else he loves is one short list of names. Styles: css/60-inspirations.css."""
import os
from core import ROOT, I, ico, page, page_head, closing, more, picture

# ================================================================= HIS DRAWINGS
# Every entry has room for a drawing of his own. Save it as assets/img/insp/drawn/<key>.webp (upright, 900 x 1200) and run
# the build: it appears in an arch above the name. Without one the name stands alone. The keys are the first words below.
# drawn/wolves.webp takes the place of the photo; then delete "Wolves" from _build/photo_credits.json too.
DRAWN = I + "drawn/"

def drawing(key):
    src = f"{DRAWN}{key}.webp"
    if not os.path.exists(os.path.join(ROOT, src)): return ""
    return f'<div class="arch in-draw"><img src="{src}" alt="Drawing by THE AAMIR SHEIKH" width="900" height="1200" loading="lazy" decoding="async"></div>'

# ================================================================= WHAT SHOWS IN HIS WORK
# key, title, the line he took from it, where it shows, a link to that place
SETTINGS = f'<button type="button" class="more" data-panel-open aria-controls="panel" aria-expanded="false">Switch it on in Settings {ico("arrow-right")}</button>'
LOVED = [
    ("rdr2", "Red Dead Redemption 2", "“A world that doesn’t need you — so you care about it.”",
     "It made me want to build a world, not a level. That became Sundown Trail.", more("work/sundown-trail.html", "See Sundown Trail")),
    ("hollow", "Hollow Knight", "“A tiny palette. A huge sense of place.”",
     "Safed, the fox in FLOODGAME, is white, grey and black. That’s the whole palette.", more("purpose.html#fox", "How he was made")),
    ("lighthouse", "The Lighthouse", "“Black, white and grain can be enough.”",
     "I built a small game around one lamp. Six of my works are hidden in the dark.", more("play.html", "Play the lighthouse game")),
    ("dmc", "Devil May Cry", "“Style is a score. Earn the S rank.”",
     "Riot, the loud look of this site.", SETTINGS),
    ("mackesy", "The Boy, the Mole, the Fox & the Horse", "“A few lines of ink can carry more than a blockbuster.”",
     "I have the fox and the horse now: Safed and Juniper. Still looking for a mole.", ""),
    ("spidey", "Marvel’s Spider-Man 2", "“Movement should feel good before it means anything.”",
     "FLOODGAME so far is mostly moving: surf, glide, sling, swim, climb.", more("work/floodgame.html", "See FLOODGAME")),
    ("pentagram", "Pentagram", "“Hierarchy is kindness.”",
     "This site. Seven text sizes, one loud button per screen.", ""),
]

# ================================================================= AND ALSO
ALSO = [
    ("Games", ["Stray", "Tomb Raider", "NieR: Automata", "Stellar Blade"]),
    ("Movies", ["The Shawshank Redemption", "12 Angry Men", "Atonement", "Fight Club", "Alien", "Mickey 17", "Thunderbolts*",
                "The Fantastic Four: First Steps", "Spider-Man: Brand New Day", "Puss in Boots: The Last Wish", "Aladdin"]),
    ("Anime & animation", ["One Piece", "Hunter × Hunter", "Dororo", "Dorohedoro", "Parasyte", "Ne Zha", "Jiang Ziya"]),
    ("People", ["Timothée Chalamet"]),
]

def loved(key, title, line, where, link):
    t = title.replace("&", "&amp;")
    return f'''<li id="{key}">{drawing(key)}<h2 class="h-xl" data-no-i18n>{t}</h2>
        <p class="in-line">{line}</p>
        <p class="in-where">{where}</p>{link}</li>'''

def build():
    wolves = drawing("wolves") or '<div class="in-snow">' + picture(I + "wolves", "A pack of wolves running through snow between dark trees", 1200, 836, "100vw", eager=True) + "</div>"
    items = [loved(*x) for x in LOVED]
    also = "".join(f'<div><dt>{h.replace("&", "&amp;")}</dt><dd data-no-i18n>{", ".join(f"<span>{n}</span>" for n in names)}</dd></div>' for h, names in ALSO)
    body = page_head("Everything I love <em>leaves a mark.</em>", "One line I took from each, and where you can see it.")
    body += f'''<section class="in-wolves" id="wolves">
  {wolves}
  <div class="wrap in-pack">
    <div><h2 class="h-xl">Wolves.</h2>
      <p class="in-where">A wolf is strong because of its pack. Team LUMOS, my eYRC team, everyone who answered a question I was embarrassed to ask.</p></div>
    <blockquote><p>“For the strength of the Pack is the Wolf, and the strength of the Wolf is the Pack.”</p><cite data-no-i18n>Rudyard Kipling, The Second Jungle Book</cite></blockquote>
  </div>
</section>

<section class="wrap section">
  <div class="in-loved">
    <ul>{"".join(items[0::2])}</ul>
    <ul>{"".join(items[1::2])}</ul>
  </div>
</section>

<section class="wrap section section--flush in-also">
  <h2 class="h-m">And also</h2>
  <dl>{also}</dl>
  <p class="in-small">Titles belong to their creators. The wolves are a photo from Unsplash.</p>
</section>
{closing("")}'''
    page("inspirations.html", "Things I love", "The wolves, games, films and people behind the work of THE AAMIR SHEIKH: one line he took from each, and where it shows.", body)

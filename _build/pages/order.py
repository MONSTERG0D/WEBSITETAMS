"""Start a project: the order form in three short steps (order.html). What it sends goes to the message form's address on this
site, to WhatsApp, or to the visitor's account. Its script is _build/js/order/."""
from core import (CATD, CLIP, CLIPS, CLIPS2, EMAIL, WHATSAPP, esc, ico, page, page_head)
from pages.services import ITEMS, PACKAGES, REST, UNITS, price, starts_at, timing_chips

PIC = "assets/img/order/"        # 400 by 250, one for each film and package

# The works a client can point at: "one like this". order.html?like=<slug> ticks one and the service beside it.
# slug: (short name, or None for the film's own title; the packages it is shown for; the service it picks)
LIKES = {
    "money-follows": (None, "reels", "ads"),
    "liquid-death": ("Liquid Death", "reels", "ads"),
    "meant-to-be-felt": (None, "reels", "kinetic"),
    "design-is-a-game": (None, "reels", "kinetic"),
    "this-is-my": (None, "reels", "kinetic"),
    "drift-grade": ("Drift", "reels", "colour"),
    "drift-tracking": (None, "reels", "tracking"),
    "chalamet-edit": ("Chalamet", "reels youtube", "reels"),
    "coca-cola-doc": ("How Coca-Cola Sells", "youtube", "explainer"),
    "blind-justice": (None, "youtube three-d", "anim3d"),
    "lego-engineering": ("LEGO", "youtube", "explainer"),
    "physics-robotics": (None, "youtube", "explainer"),
    "create-blue": (None, "youtube", "titles"),
    "ink-reveal": (None, "", "reels"),
    "turn-engine": ("Steam engine", "three-d", "model"),
    "turn-coach": ("Stagecoach", "three-d", "model"),
    "turn-car": ("Steam car", "three-d", "model"),
    "somna": ("Somna", "three-d", "model"),
    "safed": ("Safed", "three-d", "model"),
}
for _c in CLIPS + CLIPS2: LIKES.setdefault(_c[0], (None, "", "reels"))      # a film that is new on the site still works as ?like=
THUMB = {"reels": "money-follows", "youtube": "coca-cola-doc", "three-d": "turn-engine", "websites": "site", "games": "train"}
BUDGETS = ["Under ₹2k", "₹2k–5k", "₹5k–15k", "₹15k+", "Let’s talk"]          # the server knows these five (functions/_lib/orders.js)
WORK = {"turn-engine", "turn-coach", "turn-car"}                                # everyday words, so they are translated. The rest are names

def tick(iid):
    """One service to tick, with its price."""
    it = ITEMS[iid]; unit = f' <small>{esc(UNITS[str(it["unit"])])}</small>' if it["unit"] else ""
    return (f'<label class="tick"><input type="checkbox" name="svc" value="{iid}"><span class="tick-in"><span class="tick-n">{esc(it["name"])}</span>'
            f'<span class="tick-p">{price(iid)}{unit}</span></span></label>')

def choice(pid, name, sub, pic, body):
    """One big choice and, under it, the services inside it. They show once it is picked."""
    img = f'<img src="{PIC}{pic}.webp" alt="" width="400" height="250" decoding="async">' if pic else f'<span class="pk-more" aria-hidden="true">{ico("arrow-right")}</span>'
    return f'''<div class="pk" data-pk="{pid}">
      <label class="pk-h"><input type="radio" name="pkg" value="{pid}">{img}<span class="pk-t"><b>{esc(name)}</b><span>{sub}</span></span></label>
      <div class="pk-b" data-pk-body hidden>{body}</div>
    </div>'''

def like(slug):
    name, packs, svc = LIKES[slug]; film = CLIP.get(slug)
    title = film[1] if film else name + " (3D model)"
    keep = "" if slug in WORK else " data-no-i18n"
    return (f'<label class="lk" data-for="{packs}"><input type="checkbox" name="like" value="{esc(title)}" data-slug="{slug}" data-svc="{svc}">'
            f'<span class="lk-in"><img src="{PIC}{slug}.webp" alt="" width="400" height="250" loading="lazy" decoding="async"><span{keep}>{esc(name or film[1])}</span></span></label>')

TRAP = '<div class="trap" aria-hidden="true"><label data-no-i18n>Leave this empty <input name="company" type="text" tabindex="-1" autocomplete="off"></label></div>'

def elsewhere(mail_first=False):
    """WhatsApp and email. Hidden until the form can't send; the script fills in the text that was typed."""
    return f'''<p class="m-links m-else" data-m-else hidden><a class="btn btn--solid" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener" data-m-wa>{ico("message-circle")} WhatsApp</a><a class="btn" href="mailto:{EMAIL}" data-m-mail>Email</a></p>'''

def without_script(line):
    """Shown when JavaScript is off: the form needs it, WhatsApp and email don't."""
    return f'''<noscript><div class="m-off" data-no-i18n><p>{line}</p><p class="m-links"><a class="btn btn--solid" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">WhatsApp</a><a class="btn" href="mailto:{EMAIL}" data-no-i18n>{EMAIL}</a></p></div></noscript>'''

def sent(extra):
    """The thank-you that takes the form's place. Safed, the fox from FLOODGAME, runs off with the message."""
    return f'''<div class="done" data-done hidden>
    <span class="done-fox" aria-hidden="true"></span>
    <h2 class="h-l" tabindex="-1" data-done-h data-no-i18n></h2>
    <p data-done-p data-no-i18n></p>
    <p class="m-links">{extra}</p>
  </div>'''

def build_order():
    packs = "".join(choice(p["id"], p["name"], starts_at(p["order"]) + (f' <small>{esc(UNITS[str(ITEMS[p["order"]]["unit"])])}</small>' if ITEMS[p["order"]]["unit"] else ""), THUMB[p["id"]],
                           f'<p class="pk-q">Which of these?</p><div class="ticks">{"".join(tick(i) for i in p["items"])}</div>') for p in PACKAGES)
    rest = "".join(f'<p class="pk-q">{esc(n)}</p><div class="ticks">{"".join(tick(i) for i in ids)}</div>' for n, ids in REST)
    packs += choice("other", "Something else", "Logos, simulations, robots, bigger builds", "", rest + '<p class="mini muted">Not on the list? <a class="link" href="contact.html">Write to me</a></p>')
    likes = "".join(like(s) for s in LIKES)
    budgets = "".join(f'<label class="chip"><input type="radio" name="budget" value="{b}"><span>{b}</span></label>' for b in BUDGETS)
    body = page_head("Start a project", "Three short steps. I read it, answer with a price, and you pay nothing before that.")
    body += f'''<section class="wrap section section--flush">
  {without_script("This form needs JavaScript. WhatsApp and email work without it. Tell me what you need, when, and how to reach you.")}
  <form class="ord needs-js" data-order novalidate aria-label="Start a project">
    <ol class="ord-steps">
      <li><button type="button" data-to="1" aria-current="step"><b>1</b> <span>What</span></button></li>
      <li><button type="button" data-to="2"><b>2</b> <span>Details</span></button></li>
      <li><button type="button" data-to="3"><b>3</b> <span>You</span></button></li>
    </ol>

    <div class="ord-s" data-step="1">
      <h2 class="h-l" tabindex="-1">What do you need?</h2>
      <div class="pks fset" data-packs>{packs}<p class="pks-hint" data-packs-hint>Pick one. What is inside, and what it costs, shows up here.</p></div>
    </div>

    <div class="ord-s" data-step="2" hidden>
      <h2 class="h-l" tabindex="-1">What should it be like?</h2>
      <p class="muted">Skip whatever you don’t know yet.</p>
      <fieldset class="fset" data-likes hidden><legend>Like one of these?</legend><div class="lks">{likes}</div></fieldset>
      <div class="ord-2">
        <fieldset class="fset"><legend>When do you need it?</legend><div class="chips">{timing_chips("when")}</div></fieldset>
        <fieldset class="fset"><legend>Budget</legend><div class="chips">{budgets}</div></fieldset>
      </div>
      <div class="fld"><label for="o-text">A few words about it</label><textarea id="o-text" name="details" rows="4" placeholder="Links, ideas, where people will see it…"></textarea></div>
    </div>

    <div class="ord-s" data-step="3" hidden>
      <h2 class="h-l" tabindex="-1">Where do I send the price?</h2>
      <div class="ord-3">
        <div class="ord-you">
          <div class="fld"><label for="o-name">Your name</label><input id="o-name" name="name" autocomplete="name" maxlength="80" required></div>
          <div class="fld"><label for="o-contact">WhatsApp number or email</label><input id="o-contact" name="contact" autocomplete="on" autocapitalize="none" spellcheck="false" dir="ltr" maxlength="120" required></div>
          <p class="mini muted">This goes only to me. <a class="link" href="privacy.html">How I handle your data</a></p>
        </div>
        <div class="summary"><h3 class="sum-h">Your request</h3><dl class="sum" data-sum></dl></div>
      </div>
      <p class="ord-or" data-or><span>Or send it another way:</span> <a class="btn btn--small" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener" data-m-wa data-send-wa>Send on WhatsApp</a> <button type="button" class="btn btn--small" data-send-account hidden>Send to my account</button></p>
      {TRAP}
    </div>

    <div class="ord-bar">
      <p class="form-status" role="status" aria-live="polite" data-m-note></p>
      <div class="m-check" data-m-check></div>
      {elsewhere()}
      <div class="ord-nav"><button type="button" class="btn ord-back" data-back hidden>Back</button><p class="ord-picks" data-picks data-no-i18n></p>
        <button type="button" class="btn btn--solid" data-next>Next</button><button type="submit" class="btn btn--solid" data-m-send hidden>Send request</button></div>
    </div>
  </form>
  {sent('<a class="btn btn--solid" href="account.html" data-done-order hidden>See your order</a><a class="btn" href="sundown-trail/">Play Sundown Trail meanwhile</a>')}
</section>'''
    page("order.html", "Start a project", "Tell THE AAMIR SHEIKH what you need: reels, YouTube edits, 3D, a website or game UI. Three short steps, and a price comes back.", body, scripts=("catalog.js", "shop.js", "order.js"))

def build():
    build_order()

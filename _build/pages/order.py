"""Contact: the order form in three steps, and the feedback form (order.html)."""
from core import (CAT, CATD, esc, ico, M, CLIPS, CLIPS2, chapter_nav, page, page_head)

# ================================================================= ORDER + FEEDBACK
def build_order():
    groups = ""
    items = CATD["items"]
    for gid, gname, icon in CAT.GROUPS:
        chips = "".join(f'<label class="chip"><input type="checkbox" name="svc" value="{esc(gname)} → {esc(items[i]["name"])}" data-id="{i}" data-group="{gid}"><span>{esc(items[i]["name"])}</span></label>'
                        for i in CATD["order"] if items[i]["g"] == gid)
        groups += f'<fieldset class="og" data-group-box="{gid}"><legend>{ico(icon)} {esc(gname)}</legend><div class="chips">{chips}</div></fieldset>'
    likes = "".join(f'<label class="chip chip--img"><input type="checkbox" name="like" value="{esc(c[1])}" data-slug="{c[0]}"><span><img src="{M}{c[0]}.webp" alt="" loading="lazy" width="160" height="90">{esc(c[1])}</span></label>' for c in CLIPS + CLIPS2)
    budget = "".join(f'<label class="chip"><input type="radio" name="budget" value="{b}"><span>{b}</span></label>' for b in ["Under ₹2k", "₹2k–5k", "₹5k–15k", "₹15k+", "Let’s talk"])
    when = "".join(f'<label class="chip"><input type="radio" name="when" value="{b}"><span>{b}</span></label>' for b in ["ASAP", "1 week", "2–4 weeks", "Flexible"])
    stars = "".join(f'<label class="star"><input type="radio" name="rating" value="{n}"><span aria-hidden="true">{ico("star")}</span><span class="sr">{n} star{"s" if n > 1 else ""}</span></label>' for n in range(1, 6))
    fb_like = "".join(f'<label class="chip"><input type="checkbox" name="liked" value="{b}"><span>{b}</span></label>' for b in ["Design", "Videos", "Music", "Interfaces", "Accessibility", "Speed", "Story"])
    acct_btn = '\n  <button type="submit" class="btn" data-send="account">' + ico("user-round") + ' Send to my account</button>'
    status_p = '<p class="form-status" role="status" aria-live="polite"></p>'
    send_btns = lambda kind: f'''<div class="send-row">
  <button type="submit" class="btn btn--solid" data-send="whatsapp">{ico("message-circle")} Send on WhatsApp</button>
  <button type="submit" class="btn" data-send="email">{ico("mail")} Send to Gmail</button>{acct_btn if kind == "order" else ""}
</div>
{"" if kind == "order" else status_p}'''
    body = page_head("VII", "Order &amp; feedback", "Pick it. <em>Send it.</em>", "Tap what you want. It arrives on my WhatsApp and Gmail, neatly formatted.", "shopping-bag")
    body += f'''<section class="wrap" style="padding-bottom:clamp(48px,8vw,120px)">
  <div class="tabs" role="tablist" aria-label="Form type">
    <button role="tab" id="tab-order" aria-controls="p-order" aria-selected="true" type="button">{ico("shopping-bag")} Order</button>
    <button role="tab" id="tab-fb" aria-controls="feedback" aria-selected="false" tabindex="-1" type="button">{ico("star")} Feedback</button>
  </div>

  <form class="oform" id="p-order" role="tabpanel" aria-labelledby="tab-order" data-form="order" novalidate>
    <ol class="wiz-steps" aria-label="Steps">
      <li><button type="button" data-wiz-to="1" aria-current="step"><b>1</b><span>Service</span></button></li>
      <li><button type="button" data-wiz-to="2"><b>2</b><span>Details</span></button></li>
      <li><button type="button" data-wiz-to="3"><b>3</b><span>Review and send</span></button></li>
    </ol>
    <div class="wiz-p" data-wiz="1">
      <div class="step-h"><b>1</b><h2 tabindex="-1">What do you want?</h2><p class="mini muted">Pick as many as you like.</p></div>
      <div class="ogs">{groups}</div>
      <div class="step-h step-h--sub"><h3>Like any of these?</h3><p class="mini muted">Optional — tap a film you want something similar to.</p></div>
      <div class="chips chips--img">{likes}</div>
      <div class="wiz-nav"><button type="button" class="btn btn--solid" data-wiz-next>Next {ico("arrow-right")}</button></div>
    </div>
    <div class="wiz-p" data-wiz="2">
      <div class="step-h"><b>2</b><h2 tabindex="-1">Budget, timing and you</h2></div>
      <fieldset class="og"><legend>{ico("shopping-bag")} Budget</legend><div class="chips">{budget}</div></fieldset>
      <fieldset class="og"><legend>{ico("clock")} When</legend><div class="chips">{when}</div></fieldset>
      <div class="fields">
        <label class="fld"><span>Name *</span><input name="name" autocomplete="name" required></label>
        <label class="fld"><span>Phone or email *</span><input name="contact" autocomplete="email" required></label>
        <label class="fld wide"><span>Anything else?</span><textarea name="details" rows="4" placeholder="Links, ideas, deadline…"></textarea></label>
      </div>
      <div class="wiz-nav"><button type="button" class="btn" data-wiz-back>{ico("arrow-left")} Back</button><button type="button" class="btn btn--solid" data-wiz-next>Next {ico("arrow-right")}</button></div>
    </div>
    <div class="wiz-p" data-wiz="3">
      <div class="step-h"><b>3</b><h2 tabindex="-1">Check it, then send it</h2></div>
      <div class="summary" aria-live="polite"><p class="label">{ico("check")} Your order</p><pre data-summary>Nothing picked yet.</pre></div>
      {send_btns("order")}
      <p class="mini muted wiz-prv">{ico("shield-check")} Your details go only to me: on WhatsApp, in Gmail or in your account here. <a class="link" href="privacy.html">How I handle your data</a></p>
      <div class="wiz-nav"><button type="button" class="btn" data-wiz-back>{ico("arrow-left")} Back</button></div>
    </div>
    {status_p}
  </form>

  <form class="oform" id="feedback" role="tabpanel" aria-labelledby="tab-fb" data-form="feedback" hidden novalidate>
    <div class="step-h"><b>1</b><h2>How was it?</h2></div>
    <fieldset class="stars"><legend class="sr">Rating out of 5</legend>{stars}</fieldset>
    <div class="step-h"><b>2</b><h2>What did you like?</h2></div>
    <div class="chips">{fb_like}</div>
    <div class="step-h"><b>3</b><h2>Tell me more</h2></div>
    <div class="fields">
      <label class="fld wide"><span>What should I improve?</span><textarea name="details" rows="4"></textarea></label>
      <label class="fld"><span>Name (optional)</span><input name="name" autocomplete="name"></label>
      <label class="fld"><span>Contact (optional)</span><input name="contact" autocomplete="email"></label>
    </div>
    <div class="summary" aria-live="polite"><p class="label">{ico("check")} Your feedback</p><pre data-summary>…</pre></div>
    {send_btns("feedback")}
  </form>
  <p class="mini muted mt-m">WhatsApp opens with your message ready — just press send. Gmail sends straight from this page.</p>
  <p class="mini muted">“Send to my account” saves the order to your account, so I can send you a price and a pay link.</p>
</section>''' + chapter_nav("order.html", "")
    page("order.html", "Order & Feedback", "Order video edits, motion graphics, 3D, design, web, games or robotics from THE AAMIR SHEIKH — or leave feedback. Sent to WhatsApp and Gmail.", body, scripts=("catalog.js", "shop.js", "order.js"))

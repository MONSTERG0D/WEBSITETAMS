"""Contact: a short message form, the other ways to reach me, and feedback, folded (contact.html). Its script is _build/js/contact/."""
from core import (EMAIL, WHATSAPP, find_me, ico, page, page_head)
from pages.order import TRAP, elsewhere, sent, without_script

NUMBER = f"+{WHATSAPP[:2]} {WHATSAPP[2:7]} {WHATSAPP[7:]}"
LIKED = ["Design", "Videos", "Music", "Interfaces", "Accessibility", "Speed", "Story"]

def sending(button):
    """What stands under the fields of a form: what happens, the "are you human" check when it needs a click, and the button."""
    return f'''<p class="form-status" role="status" aria-live="polite" data-m-note></p>
      <div class="m-check" data-m-check></div>
      {elsewhere()}
      <button type="submit" class="btn btn--solid" data-m-send>{button}</button>
      {TRAP}'''

def build():
    stars = "".join(f'<label class="star"><input type="radio" name="rating" value="{n}"><span aria-hidden="true">{ico("star")}</span><span class="sr">{n} star{"s" if n > 1 else ""}</span></label>' for n in range(1, 6))
    liked = "".join(f'<label class="chip"><input type="checkbox" name="liked" value="{b}"><span>{b}</span></label>' for b in LIKED)
    body = page_head("Write to me", "A question, an idea or a job. It comes straight to my inbox.")
    body += f'''<section class="wrap section section--flush ct">
  <div class="ct-form" data-message-box>
    {without_script("This form needs JavaScript. WhatsApp and email work without it.")}
    <form class="mf needs-js" data-message novalidate aria-label="Write to me">
      <div class="fld"><label for="m-name">Your name</label><input id="m-name" name="name" autocomplete="name" maxlength="80" required></div>
      <div class="fld"><label for="m-email">Your email</label><input id="m-email" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" dir="ltr" maxlength="254" required></div>
      <div class="fld"><label for="m-text">Message</label><textarea id="m-text" name="message" rows="6" required></textarea></div>
      {sending("Send message")}
      <p class="mini muted">This goes only to me. <a class="link" href="privacy.html">How I handle your data</a></p>
    </form>
    {sent('<a class="btn btn--solid" href="sundown-trail/">Play Sundown Trail meanwhile</a><button type="button" class="btn" data-again>Write another message</button>')}
  </div>
  <div class="ct-ways">
    <a class="ct-big" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener"><b>WhatsApp</b><span dir="ltr" data-no-i18n>{NUMBER}</span></a>
    <a class="ct-big" href="mailto:{EMAIL}"><b>Email</b><span dir="ltr" data-no-i18n>{EMAIL}</span></a>
    <ul class="ct-more">{find_me("", contact=False)}</ul>
  </div>
</section>
<section class="wrap section section--flush">
  <details class="fold" id="feedback" data-feedback-box>
    <summary><span class="fold-t">Leave feedback</span><span class="fold-s">Stars, what you liked, what I should fix</span></summary>
    {without_script("This form needs JavaScript. WhatsApp and email work without it.")}
    <form class="mf fb needs-js" data-feedback novalidate aria-label="Leave feedback">
      <fieldset class="fset"><legend>How was it?</legend><div class="stars">{stars}</div></fieldset>
      <fieldset class="fset"><legend>What did you like?</legend><div class="chips">{liked}</div></fieldset>
      <div class="fld"><label for="f-text">What should I improve?</label><textarea id="f-text" name="message" rows="3"></textarea></div>
      {sending("Send feedback")}
    </form>
    <div class="done" data-done hidden><span class="done-fox" aria-hidden="true"></span><h2 class="h-l" tabindex="-1" data-done-h>Thank you.</h2><p>That helps me make this place better.</p></div>
  </details>
</section>'''
    page("contact.html", "Contact", "Write to THE AAMIR SHEIKH: a short message form, WhatsApp, email, Instagram and GitHub.", body, scripts=("shop.js", "contact.js"))

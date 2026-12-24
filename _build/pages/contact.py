"""Contact: a short message form and the other ways to reach me (contact.html)."""
from core import (EMAIL, WHATSAPP, ico, page, page_head)

def build():
    body = page_head("Write to me")
    body += f'''<section class="wrap section section--flush"><div class="m-links">
  <a class="btn btn--solid" href="https://wa.me/{WHATSAPP}" target="_blank" rel="noopener">{ico("message-circle")} WhatsApp</a>
  <a class="btn" href="mailto:{EMAIL}" data-no-i18n>{EMAIL}</a>
</div></section>'''
    page("contact.html", "Contact", "Write to THE AAMIR SHEIKH: a short message form, WhatsApp and email.", body)

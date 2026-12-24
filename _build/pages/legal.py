"""Credits and Privacy (credits.html, privacy.html)."""
import os, json
from core import (ROOT, EMAIL, esc, ico, page, page_head)

# ================================================================= CREDITS
CREDITS_MUSIC = [
    ("Electric Guitar (Riot)", "Strong Character — LightStockMusic", "https://pixabay.com/music/main-title-strong-character-powerful-fuzz-action-sport-rock-513742/"),
    ("Smooth Jazz (Noir)", "Smooth Instrumental Jazz Music — Tunetank", "https://pixabay.com/music/vintage-smooth-instrumental-jazz-music-349777/"),
    ("Ambient Village (Village)", "Village ambient textures, soft cowbells — DesiFreeMusic", "https://pixabay.com/music/ambient-village-ambient-textures-soft-cowbells-377886/"),
]

def build_credits():
    photos = json.load(open(os.path.join(ROOT, "_build", "photo_credits.json"))) if os.path.exists(os.path.join(ROOT, "_build", "photo_credits.json")) else {}
    mus = "".join(f'<li>{ico("disc-3")} <b>{a}</b> — <a class="link" href="{u}" target="_blank" rel="noopener">{esc(t)}</a> (Pixabay Content License)</li>' for a, t, u in CREDITS_MUSIC)
    ph = "".join(f'<li><a class="link" href="https://unsplash.com/photos/{v}" target="_blank" rel="noopener">{esc(k)}</a></li>' for k, v in photos.items())
    body = page_head("Thank <em>you.</em>",
        "Free, properly licensed resources used on this site.")
    body += f'''<section class="wrap" style="padding-bottom:clamp(48px,8vw,120px)">
  <div class="kit">
    <div><p class="label">{ico("headphones")} Music</p><ul class="credit-l">{mus}</ul></div>
    <div><p class="label">{ico("image")} Photos — Unsplash License</p><ul class="credit-l cols">{ph}</ul></div>
    <div><p class="label">{ico("sparkles")} Also</p><ul class="credit-l"><li>Icons: Lucide (ISC)</li><li>Fonts: Anton, Instrument Serif, Space Grotesk, Caveat (Google Fonts, OFL)</li><li>Video player: hls.js (Apache-2.0)</li><li>Sound effects: synthesised live in your browser</li><li>Drift footage © 19Bozzy92</li></ul></div>
  </div>
</section>'''
    page("credits.html", "Credits", "Music, photo, icon and font credits for theaamirsheikh.com.", body, current="credits.html")

# ================================================================= PRIVACY (step 6)
# Plain words for what the site keeps. Keep it true: when the code starts keeping something new, say so here
# and change PRIVACY_UPDATED. The text is translated in _build/i18n_privacy.py.
PRIVACY_UPDATED = ("2026-11-12", "12 Nov 2026")
PRIVACY = [
    ("user-round", "Who looks after your data", [
        "THE AAMIR SHEIKH, Tezpur, Assam, India.",
        "For any question or request about your data, write to:",
    ], "mail"),
    ("globe", "Browsing without an account", [
        "Your settings (interface, language, music, accessibility) are saved in your own browser, not on my server.",
        "Fonts come from Google Fonts, so your browser asks Google for them.",
        "Cloudflare hosts the site and handles every visit. It may keep short technical logs to keep the site safe.",
        "No analytics, no tracking, no ads.",
    ], None),
    ("lock", "When you sign in", [
        "Your email address. With Google sign-in, also your name and your Google account ID. No password: there isn’t one.",
        "A sign-in cookie that keeps you signed in for 30 days. You can sign out any time.",
        "A sign-in history: time, method, country, browser and a scrambled form of your IP address. It stops abuse and is deleted after 90 days.",
        "Email codes are stored only in scrambled form and stop working after 10 minutes.",
    ], None),
    ("shopping-bag", "When you order and pay", [
        "What you ordered, your brief, the timing and the price, and your WhatsApp number if you give it.",
        "UPI payments go straight from your UPI app to my account. This site never sees your bank details or UPI PIN. It keeps the amount, the date and the 12-digit UPI reference you type in.",
        "I use these only to do the work, send you prices and receipts, and keep my accounts.",
    ], None),
    ("message-circle", "The order form and feedback", [
        "“Send on WhatsApp” opens WhatsApp with your message, and “Send to Gmail” sends it through FormSubmit to my Gmail. Their own privacy rules apply.",
    ], None),
    ("users", "Who else handles it", [
        "Cloudflare: hosting, the database and the “are you human” check.",
        "Google: sign-in with Google, and fonts.",
        "Resend: sends the site’s emails (codes, prices, receipts).",
        "WhatsApp and FormSubmit: only if you use those buttons.",
        "I never sell your data or share it for advertising.",
    ], None),
    ("check", "Cookies", [
        "Only what sign-in needs: the sign-in cookie, a small cookie that tells the menu you are signed in, and a short-lived one during Google sign-in. No tracking or advertising cookies.",
    ], None),
    ("clock", "How long I keep it", [
        "Your account: until you ask me to delete it.",
        "Sign-in history: 90 days.",
        "Orders and payments: kept for my accounts. When your account is deleted, your name, email, WhatsApp number and briefs are removed, and only order numbers, services, amounts, dates and UPI references stay.",
    ], None),
    ("shield-check", "Your choices", [
        "See your orders any time on your account page.",
        "Ask me by email for a copy of your data, or to correct it.",
        "Ask to delete your data from your account page, or by email. I delete it within 30 days and confirm by email.",
    ], "account"),
]

def build_privacy():
    secs = ""
    for icon, heading, lines, extra in PRIVACY:
        items = "".join(f"<li>{esc(l)}</li>" for l in lines)
        more = ""
        if extra == "mail":
            more = f'<p class="prv-mail"><a class="link" href="mailto:{EMAIL}?subject=Privacy" data-no-i18n dir="ltr">{EMAIL}</a></p>'
        elif extra == "account":
            more = f'<p class="m-links"><a class="btn btn--small" href="account.html">{ico("user-round")} Your account</a></p>'
        secs += f'<section class="prv-s rv"><h2 class="prv-h">{ico(icon)} {esc(heading)}</h2><ul class="prv-l">{items}</ul>{more}</section>'
    body = page_head("Your data, <em>plainly.</em>",
        "What this site keeps about you, why, and how to have it deleted.")
    body += f'''<section class="wrap prv" style="padding-bottom:clamp(48px,8vw,120px)">
  {secs}
  <p class="mini muted prv-foot">Last updated: <time datetime="{PRIVACY_UPDATED[0]}" data-fmt-date data-no-i18n>{PRIVACY_UPDATED[1]}</time></p>
  <p class="mini muted">This page is translated from English. If a translation differs, the English text applies.</p>
</section>'''
    page("privacy.html", "Privacy", "What theaamirsheikh.com keeps about you, why, and how to have it deleted.", body, current="privacy.html")

def build():
    build_credits(); build_privacy()

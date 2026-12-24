"""Credits and Privacy (credits.html, privacy.html)."""
import os, json
from core import (ROOT, EMAIL, esc, page, page_head)

# ================================================================= CREDITS
CREDITS_MUSIC = [
    ("Electric Guitar (Riot)", "Strong Character — LightStockMusic", "https://pixabay.com/music/main-title-strong-character-powerful-fuzz-action-sport-rock-513742/"),
    ("Smooth Jazz (Noir)", "Smooth Instrumental Jazz Music — Tunetank", "https://pixabay.com/music/vintage-smooth-instrumental-jazz-music-349777/"),
    ("Ambient Village (Village)", "Village ambient textures, soft cowbells — DesiFreeMusic", "https://pixabay.com/music/ambient-village-ambient-textures-soft-cowbells-377886/"),
]

def build_credits():
    photos = json.load(open(os.path.join(ROOT, "_build", "photo_credits.json"))) if os.path.exists(os.path.join(ROOT, "_build", "photo_credits.json")) else {}
    out = lambda u, t: f'<a class="link" href="{u}" target="_blank" rel="noopener" data-no-i18n>{esc(t)}</a>'
    mus = "".join(f"<li><b data-no-i18n>{esc(a)}</b><br>{out(u, t)}</li>" for a, t, u in CREDITS_MUSIC)
    ph = "".join(f"<li>{out('https://unsplash.com/photos/' + v, k)}</li>" for k, v in photos.items())
    lists = [
        ("3D and games", "<li>The people in Sundown Trail start from MakeHuman (MPFB) bodies.</li><li>The winter trees and snow come from polygoniq’s snow pack.</li><li>Sundown Trail runs on three.js (MIT).</li>"),
        ("Films", "<li>Drift footage: 19Bozzy92.</li><li>Films marked “spec” are practice pieces. The brands belong to their owners.</li>"),
        ("Music", mus + "<li>Pixabay Content License</li>"),
        ("This site", "<li>Fonts: Instrument Serif, Space Grotesk, Anton, Caveat, Cinzel (Open Font License)</li><li>Icons: Lucide (ISC)</li><li>Video player: hls.js (Apache-2.0)</li><li>Menu sounds are made live in your browser.</li>")]
    if ph: lists.append(("Photos", ph + "<li>Unsplash License</li>"))
    body = page_head("Thank <em>you.</em>", "Work by other people that helped this site and my games.")
    body += '<section class="wrap section section--flush"><div class="credits">' + "".join(f'<div><h2 class="prv-h">{h}</h2><ul class="credit-l">{l}</ul></div>' for h, l in lists) + "</div></section>"
    page("credits.html", "Credits", "Music, photo, icon, font and 3D credits for theaamirsheikh.com.", body, current="credits.html")

# ================================================================= PRIVACY (step 6)
# Plain words for what the site keeps. Keep it true: when the code starts keeping something new, say so here
# and change PRIVACY_UPDATED. The text is translated in _build/i18n_privacy.py.
PRIVACY_UPDATED = ("2026-12-25", "25 Dec 2026")
PRIVACY = [
    ("Who looks after your data", [
        "THE AAMIR SHEIKH, Tezpur, Assam, India.",
        "For any question or request about your data, write to:",
    ], "mail"),
    ("Browsing without an account", [
        "Your settings (interface, language, music, accessibility) are saved in your own browser, not on my server.",
        "Cloudflare hosts the site and handles every visit. It may keep short technical logs to keep the site safe.",
        "Cloudflare also counts visits for me: which page, which country, which browser and how fast it loaded. It uses no cookies for this and does not follow you to other websites.",
        "Japanese, Russian, Arabic, Chinese and Korean letters come from Google Fonts, so in these languages your browser asks Google for them.",
        "No ads.",
    ], None),
    ("When you write to me", [
        "The message form keeps what you type, your name, how to reach you, your language and your country, so that I can answer.",
        "It also keeps a scrambled form of your IP address for a while. That stops people from flooding the form.",
        "“Send on WhatsApp” opens WhatsApp with your message. WhatsApp’s own privacy rules apply there.",
    ], None),
    ("When you sign in", [
        "Your email address. With Google sign-in, also your name and your Google account ID. No password: there isn’t one.",
        "A sign-in cookie that keeps you signed in for 30 days. You can sign out any time.",
        "A sign-in history: time, method, country, browser and a scrambled form of your IP address. It stops abuse and is deleted after 90 days.",
        "Email codes are stored only in scrambled form and stop working after 10 minutes.",
    ], None),
    ("When you order and pay", [
        "What you ordered, your brief, the timing and the price, and your name and how to reach you if you give them.",
        "A scrambled form of your IP address with each order, for 90 days. It stops abuse.",
        "UPI payments go straight from your UPI app to my account. This site never sees your bank details or UPI PIN. It keeps the amount, the date and the 12-digit UPI reference you type in.",
        "I use these only to do the work, send you prices and receipts, and keep my accounts.",
    ], None),
    ("Who else handles it", [
        "Cloudflare: hosting, the database, the visit counter and the “are you human” check.",
        "Google: sign-in with Google, and fonts for some languages.",
        "Resend: sends the site’s emails (codes, messages, prices, receipts).",
        "WhatsApp: only if you use that button.",
        "I never sell your data or share it for advertising.",
    ], None),
    ("Cookies", [
        "Only what sign-in needs: the sign-in cookie, a small cookie that tells the menu you are signed in, and a short-lived one during Google sign-in. No tracking or advertising cookies.",
    ], None),
    ("How long I keep it", [
        "Your account: until you ask me to delete it.",
        "Sign-in history: 90 days.",
        "Messages: up to a year. Spam: a month.",
        "Orders and payments: kept for my accounts. When your account is deleted, your name, email, contact details and briefs are removed, and only order numbers, services, amounts, dates and UPI references stay.",
    ], None),
    ("Your choices", [
        "See your orders any time on your account page. You can sign out on all your devices there too.",
        "Ask me by email for a copy of your data, or to correct it.",
        "Ask to delete your data from your account page, or by email. I delete it within 30 days and confirm by email.",
    ], "account"),
]

def build_privacy():
    secs = ""
    for heading, lines, extra in PRIVACY:
        items = "".join(f"<li>{esc(l)}</li>" for l in lines)
        more = ""
        if extra == "mail":
            more = f'<p><a class="link" href="mailto:{EMAIL}?subject=Privacy" data-no-i18n dir="ltr">{EMAIL}</a></p>'
        elif extra == "account":
            more = '<p class="m-links"><a class="btn btn--small" href="account.html">Your account</a></p>'
        secs += f'<section class="prv-s"><h2 class="prv-h">{esc(heading)}</h2><ul class="prv-l">{items}</ul>{more}</section>'
    body = page_head("Your data, <em>plainly.</em>",
        "What this site keeps about you, why, and how to have it deleted.")
    body += f'''<section class="wrap section section--flush prv">
  {secs}
  <div class="prv-foot muted mini"><p>Last updated: <time datetime="{PRIVACY_UPDATED[0]}" data-fmt-date data-no-i18n>{PRIVACY_UPDATED[1]}</time></p>
  <p>This page is translated from English. If a translation differs, the English text applies.</p></div>
</section>'''
    page("privacy.html", "Privacy", "What theaamirsheikh.com keeps about you, why, and how to have it deleted.", body, current="privacy.html")

def build():
    build_credits(); build_privacy()

# WEBSITETAMS — THE AAMIR SHEIKH

Personal website of THE AAMIR SHEIKH, live at https://theaamirsheikh.com (Cloudflare Pages, project `websitetams`).

## How it is built

Plain HTML, CSS and JavaScript. No framework, and nothing is built on the server. Everything is made on the computer by one command, run from the repo root after every edit:

    python3 _build/build.py

**Never edit the built files.** The next build overwrites them: every `.html` page, `assets/css/style.css`, `assets/js/{boot,main,home,work,shop,order,contact,account,admin,games}.js`, `assets/js/catalog.js`, `functions/_lib/catalog.js`, `assets/js/i18n/*.js` and `sitemap.xml`. Edit the parts in `_build/`, run the build, and commit both.

| To change… | Edit |
|---|---|
| The text of a page | its file in `_build/pages/`: `home.py`, `work.py` (Work and the pages in `work/`), `about.py`, `inspirations.py` (Things I love), `services.py`, `order.py` (Start a project), `contact.py`, `account.py`, `admin.py`, `legal.py` (Credits, Privacy), `games.py` (404 ride, lighthouse, Android download) |
| Header, menu, settings panel, footer, page head, links, the list of films, **your LinkedIn and CV** (`LINKEDIN`, `CV`: empty until you fill them in) | `_build/core.py` |
| Prices | `_build/catalog.py` |
| A look | the part with that name in `_build/css/`: `00-tokens.css` (colours and sizes of each interface), `15-buttons.css`, `17-forms.css`, `18-shared-blocks.css`, `20-header.css`, `25-footer.css`, `44-hero.css`, `46-home.css`, `50-work.css`, `55-about.css`, `65-services.css`, `70-order.css`, `75-account.css`, `80-admin.css`, `85-games.css` and so on. The first line of each part says what is in it |
| What a page does | its folder in `_build/js/`: `home/`, `work/`, `shop/` (prices, the API, the Services order panel), `order/`, `contact/`, `account/`, `admin/`, `games/` |
| What every page does (settings, languages, music, menu, player, keyboard, reveals) | `_build/js/main/` |
| A translation | the row with that English text in `_build/i18n_<page>.py` (`i18n_shared.py`: header, menu, footer; `i18n_messages.py`: what scripts and the server say) |

- **Styles.** The parts are joined in the order of their numbers. When two rules are equally specific the later one wins, so a rule belongs in the part of the thing it styles, below the rule it changes. A box with its own class goes in the lists in `18-shared-blocks.css` if it should get the corner brackets, the lift and the hairline.
- **Scripts.** One folder in `_build/js/` becomes one file in `assets/js/`, its parts joined in the order of their numbers. `main.js` is on every page and comes first. A page's own files are named in the `scripts=` of its `page()` call. Each part in a page's folder stands on its own: it starts with `TAS.ready(function () {` and reads what it needs from `TAS`. The full list of what `TAS` offers, with a line about each, is `_build/js/main/95-public.js`; prices, orders and the API are `TAS.shop` (end of `_build/js/shop/10-shop.js`).
- **A new page:** write a build function in `_build/pages/` and call it from that file's `build()`. The sitemap finds it by itself.
- **Languages** (English, Deutsch, Français, 日本語, Español, Русский, العربية, 中文, 한국어). One row per English text: `(en, de, fr, ja, es, ru, ar, zh, ko)` in the list `P` of `_build/i18n_<page>.py`. Change an English text on a page and you must change it in its row too. `python3 _build/check_i18n.py` lists every text that has no translation. A page loads only the visitor's language.
- **Text sizes and corners.** Seven text sizes (`--fs-1` to `--fs-7`), `--r-img` for pictures, `--r-card` for cards, `--radius` only for buttons and small chips. All in `_build/css/00-tokens.css`.

## What is on the site (version 4)

- **Pages:** Home, Work (`projects.html`) with a page each for Sundown Trail, FLOODGAME and the 3D models (`work/`), About (`purpose.html`), Things I love (`inspirations.html`), Services, Start a project (`order.html`), Contact, Account, Admin, Privacy, Credits. Struggles and Skills are part of About now; their old addresses lead there.
- **Looks:** Noir is the look everyone sees first. Riot and Village are in Settings (the S key), each with its own music. Sound is off until the visitor turns it on. The opening film and the idle showreel are off too, with a switch in Settings.
- **Accessibility:** colour-vision modes, high contrast, brightness, text size, reduced motion, underlined links, read-aloud. Every page works with the keyboard alone, and can be read without JavaScript.
- **Your photo:** save an upright picture, 1200 × 1600 with your face in the upper half, as `assets/img/aamir.webp` and run the build. It takes the fox's place on About.
- **Your drawings:** save them as `assets/img/insp/drawn/<key>.webp`, 900 × 1200, and run the build: `wolves`, `rdr2`, `hollow`, `lighthouse`, `dmc`, `mackesy`, `spidey`, `pentagram`.
- **Films:** `CLIPS` and `CLIPS2` in `_build/core.py`. Each film needs `assets/media/<name>.mp4`, `<name>-loop.mp4` (short, no sound) and `<name>.webp`. Keep a loop under 600 KB (960 px wide is enough). Money Follows streams in steps up to 4K from `assets/media/money-follows/` (Cloudflare Pages allows 25 MB per file). A small function sends films and music in parts, so that iPhones play them (`functions/_lib/parts.js`).
- **3D models that turn:** `assets/media/turn-*.mp4`, one full turn each. Drag, or use the slider.
- **Pictures:** `picture()` in `_build/core.py` uses `<name>.webp` and, when it exists, the 640 px copy `<name>-sm.webp`. Only pictures and films of the games belong here, never models or game files: this repository is public.
- **Prices:** `_build/catalog.py`. The page, the order panel and the server all follow.
- **Messages and orders:** the form on Contact and on Start a project goes to `functions/api/contact.js`: you get a mail and find the message in Admin, Messages. Services can also be ordered with an account; you set the price in Admin, and people pay by UPI.
- **Backend** (accounts, orders, UPI payments, messages): Cloudflare Pages Functions in `functions/api/` and a D1 database. The map, what to do for version 4, the setup commands and the list of secrets are in `_db/README.md`. Secrets live only in Cloudflare, never in this repo.
- **Trying it out** (Node 22.13 or newer, nothing to install): `node tests/run.mjs` tests the backend, the headers and the redirects in about 15 seconds; run it before every push. `node tests/serve.mjs --sample` runs the whole site on this computer with a working backend and made-up orders: open http://localhost:8301/__signin?as=owner for the admin page. Mails are shown in the terminal, not sent.
- **Security headers and caching** are in `_headers`, old addresses in `_redirects`. Pages may not contain scripts of their own (no `<script>` with code, no `onclick`): put them in `_build/js/`. A page that loads something from a new website needs that website in the first rule of `_headers`.
- **Privacy:** `PRIVACY` in `_build/pages/legal.py`. Change the text and `PRIVACY_UPDATED` whenever the site starts keeping something new.
- **Games on the site:** the 404 page is a ride home on Juniper, `play.html` is the lighthouse game (its six works: `LH_WORKS` in `_build/pages/games.py`).
- **Sundown Trail in the browser** lives in `sundown-trail/`, copied from the game's own repository. It is the early version, without the castle, the temple and the Blender cast. Don't edit it here; copy a new build over it.
- **Sundown Trail for Android:** `sundown-trail/download/`. The signed APK is a GitHub Release file of this repo (tag `sundown-trail-<version>`). For a new version: upload the APK to a new release, set `version`, `date`, `size` and `sha256` in `DOWNLOAD` in `_build/pages/games.py`, and run the build.
- **Sharing pictures** (1200 × 630): `assets/img/og.jpg`, `og-sundown.jpg`, `og-flood.jpg`, `og-3d.jpg`.
- **Credits:** music from Pixabay, icons from Lucide (ISC), fonts under the Open Font License (`assets/fonts/`), the wolves on Things I love from Unsplash. The full list is on `credits.html`.
- Raw sources stay on the computer in `_source_media/` (git-ignored).

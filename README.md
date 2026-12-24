# WEBSITETAMS — THE AAMIR SHEIKH

Personal website of THE AAMIR SHEIKH, live at https://theaamirsheikh.com (Cloudflare Pages, project `websitetams`).

## How it is built

Plain HTML, CSS and JavaScript. No framework, and nothing is built on the server. Everything is made on the computer by one command, run from the repo root after every edit:

    python3 _build/build.py

**Never edit the built files.** The next build overwrites them: every `.html` page, `assets/css/style.css`, `assets/js/{main,home,work,shop,order,account,admin,games}.js`, `assets/js/catalog.js`, `functions/_lib/catalog.js`, `assets/js/i18n/*.js` and `sitemap.xml`. Edit the parts in `_build/`, run the build, and commit both.

| To change… | Edit |
|---|---|
| The text of a page | its file in `_build/pages/`: `home.py`, `work.py`, `about.py` (Story, Struggles, Skills), `inspirations.py`, `services.py`, `order.py` (Contact), `account.py`, `admin.py`, `legal.py` (Credits, Privacy), `games.py` (404 ride, lighthouse, Android download) |
| Header, menu, settings panel, footer, page head, links, the list of films | `_build/core.py` |
| Prices | `_build/catalog.py` |
| A look | the part with that name in `_build/css/`: `00-tokens.css` (colours and sizes of each interface), `15-buttons.css`, `17-forms.css`, `18-shared-blocks.css`, `20-header.css`, `25-footer.css`, `44-hero.css`, `46-home.css`, `50-work.css`, `55-about.css`, `65-services.css`, `70-order.css`, `75-account.css`, `80-admin.css`, `85-games.css` and so on. The first line of each part says what is in it |
| What a page does | its folder in `_build/js/`: `home/`, `work/`, `shop/` (prices, the API, the Services order panel), `order/`, `account/`, `admin/`, `games/` |
| What every page does (settings, languages, music, menu, player, keyboard, reveals) | `_build/js/main/` |
| A translation | the row with that English text in `_build/i18n_*.py` |

- **Styles.** The parts are joined in the order of their numbers. When two rules are equally specific the later one wins, so a rule belongs in the part of the thing it styles, below the rule it changes. A box with its own class goes in the lists in `18-shared-blocks.css` if it should get the corner brackets, the lift and the hairline.
- **Scripts.** One folder in `_build/js/` becomes one file in `assets/js/`, its parts joined in the order of their numbers. `main.js` is on every page and comes first. A page's own files are named in the `scripts=` of its `page()` call. Each part in a page's folder stands on its own: it starts with `TAS.ready(function () {` and reads what it needs from `TAS`. The full list of what `TAS` offers, with a line about each, is `_build/js/main/95-public.js`; prices, orders and the API are `TAS.shop` (end of `_build/js/shop/10-shop.js`).
- **A new page:** write a build function in `_build/pages/`, call it in `_build/build.py`, and add it to `write_sitemap()` there.
- **Languages** (English, Deutsch, Français, 日本語, Español, Русский, العربية, 中文, 한국어). One row per English string: `(en, de, fr, ja, es, ru, ar, zh, ko)` in the list `P` of an `_build/i18n_*.py` file. A new file only has to be saved as `_build/i18n_<name>.py`: the build finds it. `ROW_FILES` in `_build/i18n_all.py` sets the order (when two files have the same English text, the later one wins). The build writes one file per language to `assets/js/i18n/`; a page loads only the visitor's language, and English needs none.

## What is on the site

- Three interfaces, each with its own music: **Riot** (electric guitar), **Noir** (smooth jazz), **Village** (ambient village). Visitors can link or unlink music from the interface in Settings (S key).
- Accessibility panel: colour-vision modes, high contrast, brightness, text size, reduced motion, underline links, read-aloud.
- Order & feedback form (`order.html`) sends to WhatsApp (wa.me prefill) and Gmail (FormSubmit — confirm the activation email the first time).
- Video: short films are bit-exact copies of the originals (or CRF 16 when over 24 MB). **Money Follows (v1)** streams as HLS from `assets/media/money-follows/` — the 4K rung is the original file, untouched, cut into 2.5 s chunks (Cloudflare Pages caps files at 25 MB).
- Music: Pixabay (Pixabay Content License). Photos: Unsplash. Icons: Lucide (ISC). Characters in `assets/img/chars/` are original SVG illustrations.
- Raw sources stay on the computer in `_source_media/` (git-ignored).
- Navigation (v3.4): **Home · Work · About · Services · Contact**. About = Story, Struggles, Skills, Inspirations (sub-nav on those pages); Contact = `order.html`. `/about` and `/contact` redirect there.
- Intro: 3 seconds, then continues quietly; Skip is visible from the first frame. Sound (music and click sounds) is off until the visitor turns it on. The intro can be switched off in Settings.
- Lighthouse game: `play.html` (footer + menu link). The dark hides six works; the light follows the mouse, finger or arrow keys. Edit the six works in `LH_WORKS` in `_build/pages/games.py`.
- Backend (accounts, orders, UPI payments, messages): Cloudflare Pages Functions in `functions/api/` and a D1 database. The map, what to do for version 4, the setup commands and the list of secrets are in `_db/README.md`. Secrets live only in Cloudflare, never in this repo.
- Trying it out (Node 22.13 or newer, nothing to install): `node tests/run.mjs` tests the backend, the headers and the redirects in about 15 seconds; run it before every push. `node tests/serve.mjs --sample` runs the whole site on this computer with a working backend and made-up orders: open http://localhost:8301/__signin?as=owner for the admin page. Mails are shown in the terminal, not sent.
- Security headers and caching are in `_headers`, old addresses in `_redirects`. Pages may not contain scripts of their own (no `<script>` with code, no `onclick`): put them in `_build/js/`. A page that loads something from a new website needs that website in the first rule of `_headers`.
- Account page (`account.html`): sign in with Google or a 6-digit code by email, see your own orders, sign out. Its strings for all nine languages are in `_build/i18n_acct.py`. The header button is hidden below 600px, where the Menu and the footer carry the link instead.
- Admin page (`admin.html`, owner only): users, orders and payments with search and CSV export. Only the address in the Cloudflare setting `ADMIN_EMAIL` can open it; its strings are in `_build/i18n_admin.py`. New sign-ups are emailed to the owner.
- Services and prices (v3.8): the price list is `_build/catalog.py` — edit it there and run the build; the page, the order panel and the server all follow. Tapping a service opens an order panel (timing, length, brief, live price). Single-price services with ASAP or 2–4 weeks are ordered at once; everything else is a request the owner prices in the admin page (optionally in parts). Orders show on the account page; the order form also has “Send to my account”. Strings: `_build/i18n_shop.py`. Details: `_db/README.md`.
- UPI payments (v3.9): the order page shows a Pay button on phones and a QR code on computers (`assets/js/qr.js`), then takes the 12-digit UPI reference; the owner presses Mark paid or Reject in Admin, and the customer gets an email either way. The UPI ID and payee name are Cloudflare settings (`UPI_ID`, `UPI_ID_BACKUP`, `UPI_PAYEE_NAME`), not in this repo.
- Privacy (v3.10): `privacy.html` says what is kept and why (strings in `_build/i18n_privacy.py`; edit `PRIVACY` in `_build/pages/legal.py` and update `PRIVACY_UPDATED`). Signed-in people can ask to delete their data on the account page; the owner does it in Admin → Deletions. Old sign-in history is cleared after 90 days. Details: `_db/README.md`.
- Polish (v3.11): Riot refresh in orange and crimson after Aamir's references — an orange halo behind the sticker girl (now with a white scarf, orange headphones, one red and one blue eye, a wrapped katana; drawn in the page so she moves, `assets/img/chars/riot.svg`), gothic corner frames, falling ash, an engraved style letter and a crimson edge flash at S rank. Every shape is drawn for this site (no game logos or characters). Home has a role line, three featured works and “Currently building”; the order form is three steps (service, details, review and send); Work has a mission timeline and a small missions terminal (type `help`). Google gets Person and WebSite data on the home page; Inspirations sends 640px images to phones.
- 404 page (v3.11): the Sundown ride — ride Juniper home at sunset, jump fences, rocks, tumbleweeds and cacti, collect apples; best distance is kept in the browser. All drawn on a canvas in `_build/js/games/10-ride.js`. The lighthouse game is on `play.html`.
- Sundown Trail on Work (v3.11): an in-game film (`assets/media/sundown-trail*.{mp4,webp}`, made from Aamir's 4K "Timeline 1" at 1080p, no sound track because the original is silent) and eight clean screenshots in `assets/img/sundown/` (1280 px + 640 px copies), captions in `SUNDOWN_SHOTS` in `_build/pages/work.py`.
- Sundown Trail, playable (v3.12): the whole game lives in `sundown-trail/` (its `index.html`, `style.css`, `src/` and the Blender-baked ground textures in `assets/terrain/`), copied from the game's own repository — don't edit it here, copy a new build over it. Work has a Play in your browser button, the menu and the footer have Play Sundown Trail, and it's in the sitemap. New strings: `_build/i18n_game.py`. Caching: `_headers` keeps the textures for a month and has the code checked on every visit.
- Sundown Trail for Android (v3.13): `sundown-trail/download/` (built by `build_download()` in `_build/pages/games.py`, strings in `_build/i18n_download.py`). The signed APK is a GitHub Release asset on this repo (tag `sundown-trail-<version>`), because Cloudflare Pages caps files at 25 MB. For a new version: upload the APK to a new release, then set `version`, `date`, `size` and `sha256` in `DOWNLOAD` and run the build. Until `size` and `sha256` are set, the page shows "The download is being prepared". `sundown-trail/privacy.html` is the game's privacy policy, copied from the game's repository.

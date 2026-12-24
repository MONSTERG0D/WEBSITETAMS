#!/usr/bin/env python3
"""Builds theaamirsheikh.com. Run it from the site root after every edit:

    python3 _build/build.py

It writes every .html page, assets/css/style.css, the scripts in assets/js/, the language files and the sitemap.
Never edit those by hand: the next build overwrites them. What to edit instead is in README.md ("How it is built").
"""
import os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bundle import write_css, write_js
from core import ROOT, SITE
from i18n_all import write_i18n
import core
from pages import home, work, about, inspirations, services, order, contact, account, admin, legal, games

PAGES = (home, work, about, inspirations, services, order, contact, account, admin, legal, games)
APPS = ("sundown-trail/", "90-day-progress/")       # they build themselves; only their address is listed here

def write_sitemap():
    pages = ["" if p == "index.html" else re.sub(r"(^|/)index\.html$", r"\1", p) for p in core.WRITTEN]
    urls = "".join(f"<url><loc>{SITE}/{p}</loc></url>" for p in [*pages, *APPS])
    with open(os.path.join(ROOT, "sitemap.xml"), "w") as f:
        f.write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n')
    print("wrote sitemap.xml,", len(pages) + len(APPS), "addresses")

if __name__ == "__main__":
    # scripts and styles first: each page's head carries a fingerprint of them
    write_css(); write_js()
    write_i18n(); services.write_catalog()
    for m in PAGES: m.build()
    write_sitemap()

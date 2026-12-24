#!/usr/bin/env python3
"""Builds theaamirsheikh.com. Run it from the site root after every edit:

    python3 _build/build.py

It writes every .html page, assets/css/style.css, the scripts in assets/js/, the language files and the sitemap.
Never edit those by hand: the next build overwrites them. What to edit instead is in README.md ("How it is built").
"""
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bundle import write_css, write_js
from core import ROOT, SITE
from i18n_all import write_i18n
from pages import home, about, work, inspirations, services, order, legal, games, account, admin

def write_sitemap():
    pages = ["", "purpose.html", "struggles.html", "skills.html", "projects.html", "inspirations.html", "services.html", "order.html", "credits.html", "privacy.html", "play.html", "90-day-progress/", "sundown-trail/", "sundown-trail/download/"] + [f"skills/{s[0]}.html" for s in about.SKILLS]
    urls = "".join(f"<url><loc>{SITE}/{p}</loc></url>" for p in pages)
    with open(os.path.join(ROOT, "sitemap.xml"), "w") as f:
        f.write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n')

if __name__ == "__main__":
    # scripts and styles first: each page's head carries a fingerprint of them
    write_css(); write_js()
    write_i18n(); services.write_catalog()
    home.build_home()
    about.build_story(); about.build_struggles(); about.build_skills()
    work.build_work()
    inspirations.build_inspirations()
    services.build_services()
    order.build_order()
    legal.build_credits(); legal.build_privacy()
    games.build_download()
    account.build_account()
    admin.build_admin()
    games.build_404()
    write_sitemap()

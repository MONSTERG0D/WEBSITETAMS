"""One file per page, or per small group of pages. Each one builds its text and calls core.page().

home.py          index.html
work.py          projects.html
about.py         purpose.html (Story), struggles.html, skills.html, skills/*.html
inspirations.py  inspirations.html
services.py      services.html, and the price list as code
order.py         order.html (Start a project: the order form)
contact.py       contact.html (a short message form)
account.py       account.html
admin.py         admin.html
legal.py         credits.html, privacy.html
games.py         404.html, play.html, sundown-trail/download/index.html

A new page: write it in the module it belongs to and call it from that module's build(). A new module: add it to PAGES in _build/build.py.
"""

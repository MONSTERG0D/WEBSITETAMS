"""One file per page, or per small group of pages. Each one builds its text and calls core.page().

home.py          index.html
work.py          projects.html
about.py         purpose.html (Story), struggles.html, skills.html, skills/*.html
inspirations.py  inspirations.html
services.py      services.html, and the price list as code
order.py         order.html (Contact: the order form and feedback)
account.py       account.html
admin.py         admin.html
legal.py         credits.html, privacy.html
games.py         404.html, play.html, sundown-trail/download/index.html

A new page: write its build function here, then call it in _build/build.py.
"""

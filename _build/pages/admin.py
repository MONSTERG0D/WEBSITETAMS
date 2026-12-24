"""Admin, for the owner only: users, orders, payments, deletions and the order drawer (admin.html)."""
from core import (ico, page, page_head)

# ================================================================= ADMIN (owner only)
def build_admin():
    """Owner-only lists of users, orders and payments, with search and CSV export.
    The HTML holds no data: its script (_build/js/admin/) asks /api/admin/* and the server refuses anyone but ADMIN_EMAIL."""
    tabs = "".join(f'<button type="button" data-tab="{k}" aria-pressed="{"true" if k == "users" else "false"}">{ico(i)} {t} <span class="adm-n" data-count="{k}"></span></button>'
                   for k, i, t in [("users", "users", "Users"), ("orders", "shopping-bag", "Orders"), ("payments", "credit-card", "Payments"), ("deletions", "trash-2", "Deletions")])
    body = page_head("The <em>back office.</em>",
        "Only you can see this page: everyone who signed up, every order and every payment.")
    body += f'''<section class="wrap acct adm" data-adm style="padding-bottom:clamp(48px,8vw,120px)">
  <noscript><p class="lead">This page needs JavaScript.</p></noscript>
  <p class="form-status acct-status" role="status" aria-live="polite" data-adm-status></p>
  <div class="acct-card" data-view="wait"><p class="label">{ico("clock")} Checking…</p></div>
  <div class="acct-card" data-view="out" hidden><p>Sign in first.</p><a class="btn btn--solid" href="account.html?next=/admin.html">{ico("user-round")} Sign in</a></div>
  <div class="acct-card" data-view="no" hidden><p>This page is only for the site owner.</p></div>
  <div class="adm-in" data-view="in" hidden>
    <div class="tabs adm-tabs">{tabs}</div>
    <div class="adm-bar">
      <label class="fld adm-q"><span class="sr">Search</span>{ico("search")}<input type="search" name="q" placeholder="Search" autocomplete="off" spellcheck="false" data-adm-q></label>
      <a class="btn btn--small" href="/api/admin/users?format=csv" data-csv download>{ico("download")} Download CSV</a>
    </div>
    <p class="mini muted" data-adm-shown></p>
    <div class="adm-scroll" tabindex="0" role="region" aria-label="Users" data-adm-region><table class="adm-t" data-no-i18n><thead><tr></tr></thead><tbody></tbody></table></div>
    <p class="muted" data-adm-empty hidden></p>
  </div>
</section>'''
    drawer = f'''<div class="panel-wrap adm-drawer" id="adm-order" role="dialog" aria-modal="true" aria-labelledby="ad-h" aria-hidden="true" data-adm-order>
  <div class="panel-card">
    <div class="panel-top"><h2 id="ad-h" data-ad-ref data-no-i18n>Order</h2><button type="button" class="pill icon-pill" data-ad-close aria-label="Close">{ico("x")}</button></div>
    <p class="form-status acct-status" role="status" aria-live="polite" data-ad-status></p>
    <div class="ad-body" data-ad-body hidden>
      <section><p class="label">{ico("shopping-bag")} <span data-ad-st data-no-i18n></span></p><p class="h-m ao-name" data-ad-name data-no-i18n></p><dl class="ao-dl" data-ad-facts data-no-i18n></dl></section>
      <section><p class="label">{ico("user-round")} Customer</p><p class="ad-cust" data-ad-cust data-no-i18n></p></section>
      <section><p class="label">{ico("square-pen")} Brief</p><p class="ao-brief" data-ad-brief data-no-i18n dir="auto"></p></section>
      <section class="ad-price" data-ad-price hidden>
        <h3 class="label">{ico("credit-card")} Set the price</h3>
        <div class="ad-quick" data-ad-quick data-no-i18n></div>
        <label class="fld"><span>Price (₹)</span><input type="number" min="0" step="1" inputmode="numeric" dir="ltr" data-ad-total></label>
        <p class="mini">Split it into parts</p>
        <div class="ad-quick" data-ad-splits>
          <button type="button" class="btn btn--small" data-split="100">One payment</button>
          <button type="button" class="btn btn--small" data-split="50,50">50 / 50</button>
          <button type="button" class="btn btn--small" data-split="30,40,30">30 / 40 / 30</button>
          <button type="button" class="btn btn--small" data-split="lakh">Up to ₹1 lakh each</button>
        </div>
        <ol class="ad-parts" data-ad-parts></ol>
        <p class="mini" data-ad-sum data-no-i18n></p>
        <p class="mini ad-warn" data-ad-warn hidden>UPI apps usually allow about ₹1 lakh a day. Keep each part at or under that.</p>
        <button type="button" class="btn btn--solid" data-ad-send><span data-ad-send-t data-no-i18n>Send the price</span></button>
      </section>
      <section data-ad-plan-box hidden><p class="label">{ico("layers")} Payment plan</p><ul class="acct-list ao-plan" data-ad-plan data-no-i18n></ul>
        <div class="m-links"><button type="button" class="btn btn--small" data-ad-next hidden>Ask for the next part</button>
        <button type="button" class="btn btn--small" data-ad-resend hidden>Email the pay link again</button></div></section>
      <section class="ad-pays" data-ad-pays hidden><p class="label">{ico("credit-card")} Payments</p><ul class="ad-paylist" data-ad-paylist data-no-i18n></ul></section>
      <section data-ad-markpaid hidden><p class="label">{ico("check")} Paid some other way?</p>
        <label class="fld"><span>UPI reference (optional)</span><input inputmode="numeric" maxlength="16" dir="ltr" autocomplete="off" data-ad-mp-ref></label>
        <button type="button" class="btn btn--small" data-ad-mp><span data-ad-mp-t data-no-i18n>Mark this part paid</span></button></section>
      <section data-ad-moves hidden><p class="label">{ico("sliders-horizontal")} Status</p><div class="m-links" data-ad-move-btns data-no-i18n></div></section>
      <section><label class="fld"><span>Private note</span><textarea rows="3" maxlength="2000" data-ad-note></textarea></label>
        <p class="mini muted">Only you see this note.</p><button type="button" class="btn btn--small" data-ad-save-note>Save note</button></section>
      <section><p class="label">{ico("clock")} History</p><ul class="ad-hist" data-ad-hist data-no-i18n></ul></section>
    </div>
  </div>
</div>
'''
    page("admin.html", "Admin", "Owner-only admin page.", body, current="admin.html", noindex=True, scripts=("catalog.js", "shop.js", "admin.js"), extra=drawer)

def build():
    build_admin()

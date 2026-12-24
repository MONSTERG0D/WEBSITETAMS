"""Account: sign in, your orders, one order and how to pay for it (account.html)."""
from core import (ico, page, page_head)

# ================================================================= ACCOUNT + SIGN-IN
# Google's "G" mark, unaltered, as its sign-in branding guidelines require.
G_LOGO = ('<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true" focusable="false">'
          '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>'
          '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>'
          '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>'
          '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>')

def build_account():
    """Sign in (Google or a code by email) and, once signed in, the visitor's own orders.
    The page is one shell with four views; its script (_build/js/account/) shows the right one after asking /api/auth/me."""
    body = page_head("Your <em>account.</em>",
        "Sign in to order, and to see your orders in one place.")
    body += f'''<section class="wrap acct" data-acct style="padding-bottom:clamp(48px,8vw,120px)">
  <noscript><p class="lead">Sign-in needs JavaScript.</p></noscript>
  <p class="form-status acct-status" role="status" aria-live="polite" data-acct-status></p>

  <div class="acct-card" data-view="wait"><p class="label">{ico("clock")} Checking…</p></div>

  <div class="acct-card" data-view="off" hidden><p>Sign-in is not switched on yet. Please come back soon.</p></div>

  <div class="acct-card" data-view="out" hidden>
    <a class="btn g-btn" href="/api/auth/google/start" data-google hidden>{G_LOGO}<span>Continue with Google</span></a>
    <p class="label acct-or" data-or hidden><span>or</span></p>
    <form class="acct-form" data-email-form novalidate hidden>
      <label class="fld"><span>Your email</span><input type="email" name="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" dir="ltr" required></label>
      <div class="acct-ts" data-ts></div>
      <button type="submit" class="btn btn--solid">{ico("mail")} Email me a code</button>
      <p class="mini muted">No password. I email you a 6-digit code that works for 10 minutes.</p>
    </form>
    <form class="acct-form" data-code-form novalidate hidden>
      <label class="fld"><span>Enter the 6-digit code</span><input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]*" maxlength="7" dir="ltr" required></label>
      <button type="submit" class="btn btn--solid">{ico("check")} Sign in</button>
      <button type="button" class="btn btn--ghost btn--small" data-code-back>Use a different email or send a new code</button>
    </form>
    <p class="mini muted acct-prv">{ico("shield-check")} <a class="link" href="privacy.html">How I handle your data</a></p>
  </div>

  <div class="acct-card" data-view="in" hidden>
    <div>
      <p class="label">{ico("user-round")} Signed in as</p>
      <p class="h-m acct-name" data-user-name data-no-i18n></p>
      <p class="muted acct-mail" data-user-email data-no-i18n hidden></p>
    </div>
    <div>
      <p class="label">{ico("shopping-bag")} Your orders</p>
      <ul class="acct-list" data-orders data-no-i18n></ul>
      <p class="muted mt-s" data-orders-none hidden>No orders yet.</p>
    </div>
    <div class="m-links">
      <a class="btn btn--solid" href="order.html">{ico("shopping-bag")} Place an order</a>
      <a class="btn" href="admin.html" data-admin-link hidden>{ico("lock")} Admin</a>
      <button type="button" class="btn" data-signout>Sign out</button>
    </div>
    <div class="acct-del" data-del-box>
      <p class="label">{ico("shield-check")} Your data</p>
      <p class="mini muted">What I keep about you, and why: <a class="link" href="privacy.html">Privacy</a></p>
      <p class="mini acct-del-state" data-del-state data-no-i18n hidden></p>
      <div class="m-links">
        <button type="button" class="btn btn--small btn--ghost" data-del-ask>{ico("trash-2")} <span data-del-ask-t data-no-i18n>Ask to delete my data</span></button>
        <button type="button" class="btn btn--small" data-del-keep hidden><span>Keep my account</span></button>
      </div>
    </div>
  </div>

  <div class="acct-card ao" data-view="order" hidden>
    <a class="link mini ao-back" href="account.html" data-o-back>{ico("arrow-right", "flip")} All orders</a>
    <div class="ao-head"><p class="label" data-o-ref data-no-i18n></p><span class="o-s" data-o-status data-no-i18n></span></div>
    <h2 class="h-m ao-name" data-o-name data-no-i18n></h2>
    <dl class="ao-dl" data-o-facts data-no-i18n></dl>
    <div class="summary ao-pay" data-o-pay hidden>
      <p class="label">{ico("credit-card")} Amount due now</p>
      <p class="os-total" data-o-due data-no-i18n></p>
      <p class="mini muted" data-o-part data-no-i18n hidden></p>
      <div class="ao-upi" data-o-upi hidden>
        <div class="ao-phone">
          <a class="btn btn--solid ao-paybtn" data-o-paylink href="#">{ico("smartphone")} Pay with a UPI app</a>
          <p class="ao-apps mini"><span>Or open:</span> <a class="link" data-o-app="gpay" href="#" data-no-i18n>Google Pay</a> · <a class="link" data-o-app="phonepe" href="#" data-no-i18n>PhonePe</a> · <a class="link" data-o-app="paytm" href="#" data-no-i18n>Paytm</a></p>
        </div>
        <div class="ao-desk">
          <div class="ao-qr" data-o-qr></div>
          <p class="mini">Scan with any UPI app on your phone.</p>
        </div>
        <dl class="ao-dl ao-upi-dl">
          <dt>UPI ID</dt><dd><span data-o-vpa data-no-i18n dir="ltr"></span> <button type="button" class="btn btn--small btn--ghost ao-copy" data-o-copy>{ico("copy")} <span data-o-copy-t data-no-i18n>Copy</span></button></dd>
          <dt>Name</dt><dd data-o-payee data-no-i18n></dd>
          <dt>Payment note</dt><dd data-o-note data-no-i18n dir="ltr"></dd>
        </dl>
        <details class="ao-more" data-o-more><summary>If the payment fails</summary>
          <p class="mini">Some apps block payments opened from a website. Scan the QR code from another phone, or pay by hand: open your UPI app, choose “Pay UPI ID”, and use one of these IDs with the same amount and note.</p>
          <ul class="ao-backups" data-o-backups data-no-i18n></ul>
        </details>
        <form class="acct-form ao-ref" data-o-ref-form novalidate>
          <label class="fld"><span>After paying: the 12-digit UPI reference</span><input name="utr" inputmode="numeric" autocomplete="off" maxlength="16" dir="ltr" placeholder="123456789012"></label>
          <p class="mini muted">Your UPI app shows it on the receipt, as “UPI transaction ID”, “UPI Ref No.” or “UTR”.</p>
          <button type="submit" class="btn btn--solid">{ico("check")} I’ve paid: send the reference</button>
        </form>
      </div>
      <p class="mini muted" data-o-upi-off hidden>UPI payment is not switched on yet. Please come back soon.</p>
      <p class="ao-checking" data-o-checking data-no-i18n hidden></p>
    </div>
    <div data-o-plan-box hidden><p class="label">{ico("layers")} Payment plan</p><ul class="acct-list ao-plan" data-o-plan data-no-i18n></ul></div>
    <p class="ao-state" data-o-state data-no-i18n></p>
    <div data-o-brief-box hidden><p class="label">{ico("square-pen")} Your brief</p><p class="ao-brief" data-o-brief data-no-i18n dir="auto"></p></div>
    <div class="m-links"><button type="button" class="btn btn--ghost btn--small" data-o-cancel hidden><span data-o-cancel-t data-no-i18n>Cancel this order</span></button></div>
  </div>
</section>'''
    page("account.html", "Account", "Sign in to THE AAMIR SHEIKH to place orders and see them in one place.", body, current="account.html", noindex=True, scripts=("catalog.js", "qr.js", "shop.js", "account.js"))

def build():
    build_account()

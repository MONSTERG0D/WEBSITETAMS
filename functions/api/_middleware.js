/* Runs before every /api/* route.
   1. Refuses writes that come from another website.
   2. Closes the API on old copies of the site (see below).
   3. Turns any crash into a clean JSON error (details go to the Cloudflare log, not to the visitor).
   4. Puts the security headers on every answer. The _headers file is only for static files: Cloudflare does not apply it here. */
import { HttpError, fail } from "../_lib/http.js";

const READ_ONLY = new Set(["GET", "HEAD", "OPTIONS"]);

const HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex",
  "Referrer-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",   // an answer is data: nothing in it may run
  "X-Frame-Options": "DENY",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Strict-Transport-Security": "max-age=31536000",
};

/* Browsers name the page a write comes from. One that names nothing is refused as well: every page of this site does. */
function fromThisSite(request) {
  const origin = request.headers.get("Origin");
  if (origin !== null) return origin === new URL(request.url).origin;
  return request.headers.get("Sec-Fetch-Site") === "same-origin";
}

/* Cloudflare keeps every version it ever put online at an address of its own (1a2b3c4d.websitetams.pages.dev), connected to the
   same database. A hole that is closed today would stay open there, so on such an address the API only answers /api/health.
   The live domain and the address of a branch (v3-preview.websitetams.pages.dev) are not affected. An address may end in a dot. */
const isOldCopy = (host) => /^[0-9a-f]{8}\.[a-z0-9-]+\.pages\.dev\.?$/.test(host);

export async function onRequest(context) {
  const { request } = context, url = new URL(request.url);
  let res;
  try {
    if (isOldCopy(url.hostname) && url.pathname !== "/api/health") {
      throw new HttpError(403, "old_address", "This is the address of one single version. Use the address of the site.");
    }
    if (!READ_ONLY.has(request.method) && !fromThisSite(request)) {
      throw new HttpError(403, "bad_origin", "This request did not come from the site.");
    }
    res = await context.next();
  } catch (err) {
    if (err instanceof HttpError) {
      res = fail(err.status, err.code, err.message, err.extra);
    } else {
      console.error("api error", request.method, url.pathname, err && err.stack ? err.stack : err);
      res = fail(500, "server_error", "Something went wrong on our side.");
    }
  }
  const out = new Response(res.body, res);
  for (const [name, value] of Object.entries(HEADERS)) out.headers.set(name, value);
  return out;
}

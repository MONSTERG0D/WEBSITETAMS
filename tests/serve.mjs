/* The whole site on this computer, with a working backend. Nothing to install, nothing to set up:

     node tests/serve.mjs                          then open http://localhost:8301
     node tests/serve.mjs --port 8400
     node tests/serve.mjs --root <folder>          the pages from another folder. The backend, _headers and _redirects are always the ones next to this file
     node tests/serve.mjs --sample                 starts with a customer, orders in every state, messages and a deletion request
     node tests/serve.mjs --schema 4               the database as it is before the last migration

   To be signed in at once, open one of these (add &next=/admin.html to land on another page):
     http://localhost:8301/__signin?as=owner       the owner (owner@example.com), for the admin page
     http://localhost:8301/__signin?as=customer    a customer (customer@example.com, the one the sample orders belong to)
     http://localhost:8301/__signin?as=a@b.com     anyone else
     http://localhost:8301/__signin?as=nobody      signed out

   Files, _headers and _redirects are handled the way Cloudflare Pages does it (tests/lib/pages.mjs), and /api/ runs the real functions
   with a database in memory. Stop the server and everything is gone. Nothing leaves this computer:
     - mails are not sent. They are printed here and listed at http://localhost:8301/__mails. Sign-in codes are in there.
     - the human check always passes (showing it needs the internet; a test page can send any text as "turnstile").
     - Google sign-in is off. */
import { createServer } from "node:http";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FakeD1, migrate } from "./lib/d1.mjs";
import { fileFor, headersFor, loadFunctions, parseHeaders, parseRedirects, redirectFor } from "./lib/pages.mjs";

const arg = (name, otherwise) => { const i = process.argv.indexOf("--" + name); return i > 0 ? process.argv[i + 1] : otherwise; };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), ".."), SITE = resolve(arg("root", ROOT)), PORT = Number(arg("port", 8301)), HOME = "http://localhost:" + PORT;

const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8", json: "application/json",
  svg: "image/svg+xml", webp: "image/webp", png: "image/png", jpg: "image/jpeg", ico: "image/x-icon", mp4: "video/mp4", webm: "video/webm", m4a: "audio/mp4", mp3: "audio/mpeg",
  woff2: "font/woff2", txt: "text/plain; charset=utf-8", xml: "application/xml", md: "text/markdown; charset=utf-8", py: "text/x-python", sql: "application/sql",
  m3u8: "application/vnd.apple.mpegurl", ts: "video/mp2t", wasm: "application/wasm", glb: "model/gltf-binary",
};

/* ---------------------------------------------------------------- the backend */
const db = new FakeD1(), mails = [];
let quiet = false;
migrate(db, ROOT, { upTo: Number(arg("schema", Infinity)) });
const env = {
  DB: db, SESSION_SECRET: randomBytes(24).toString("hex"),
  TURNSTILE_SITE_KEY: "1x00000000000000000000AA", TURNSTILE_SECRET_KEY: "local",        // Cloudflare's own test key: the check always passes
  EMAIL_API_KEY: "local", MAIL_FROM: "THE AAMIR SHEIKH <login@localhost>", NOTIFY_EMAIL: "inbox@example.com", ADMIN_EMAIL: "owner@example.com",
  UPI_ID: "test.payee@upi", UPI_ID_BACKUP: "spare@upi", UPI_PAYEE_NAME: "Test Payee",
  ASSETS: { async fetch(req) {                                                          // the files of the site, the way a function gets them from Pages
    const p = page({ headers: Object.fromEntries(req.headers) }, new URL(req.url)), body = req.method === "HEAD" || p.status === 304 ? null : p.body;
    return new Response(body, { status: p.status, headers: [...p.headers, ...(p.body ? [["content-length", String(p.body.length)]] : [])] });
  } },
};
const yes = (body) => new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
globalThis.fetch = async (input, init = {}) => {
  const url = String(input);
  if (url.startsWith("https://challenges.cloudflare.com/")) return yes({ success: true });
  if (url === "https://api.resend.com/emails") {
    const m = JSON.parse(init.body);
    mails.push({ at: new Date().toISOString(), ...m });
    if (!quiet) console.log(`\n--- mail to ${m.to[0]}: ${m.subject}\n${m.text}\n---`);
    return yes({ id: "local-" + mails.length });
  }
  throw new Error("the local server does not reach " + url);
};
const handle = await loadFunctions(ROOT);

async function run(request) {
  const jobs = [];
  Object.defineProperty(request, "cf", { value: { country: "IN" } });
  const res = await handle(request, env, jobs);
  await (quiet ? Promise.all(jobs) : null);
  Promise.all(jobs).catch((e) => console.error(e));
  return res;
}

async function api(req, url) {
  const headers = new Headers();
  for (let i = 0; i < req.rawHeaders.length; i += 2) headers.append(req.rawHeaders[i], req.rawHeaders[i + 1]);
  headers.set("CF-Connecting-IP", req.socket.remoteAddress || "127.0.0.1");
  const init = { method: req.method, headers, redirect: "manual" };
  if (!["GET", "HEAD"].includes(req.method)) {
    const parts = [];
    for await (const p of req) parts.push(p);
    init.body = Buffer.concat(parts);
  }
  return run(new Request(url, init));
}

/* ---------------------------------------------------------------- being somebody, without the form */
let guest = 0;
const post = (path, body, cookie = "", ip = "10.0.0." + (++guest % 250)) => run(new Request(HOME + "/api/" + path, { method: "POST", body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", Origin: HOME, "CF-Connecting-IP": ip, "User-Agent": "local server", ...(cookie ? { Cookie: cookie } : {}) } }));

/* Goes through the real sign-in: asks for a code, reads it from the mail, types it in. Answers the cookies. */
async function signIn(email) {
  const before = quiet; quiet = true;
  for (const t of ["login_events", "login_codes"]) db.raw.prepare(`DELETE FROM ${t} WHERE email = ?`).run(email);              // no waiting between two codes here
  await post("auth/email/start", { email, turnstile: "local" });
  const code = [...mails].reverse().find((m) => m.to[0] === email && /^\d{6} /.test(m.subject)).subject.slice(0, 6);
  const res = await post("auth/email/verify", { email, code });
  quiet = before;
  return res.headers.getSetCookie();
}
const asCookie = (set) => set.map((c) => c.split(";")[0]).join("; ");

/* A customer with orders in every state, messages of every kind and a request to be deleted, all made through the real API. */
async function sample() {
  quiet = true;
  const c = asCookie(await signIn("customer@example.com")), o = asCookie(await signIn(env.ADMIN_EMAIL)), other = asCookie(await signIn("leaving@example.com"));
  const order = async (body) => (await (await post("orders", { source: "service", brief: "Thirty seconds, fast cuts, for Instagram.\nThe footage is on a drive.", lang: "en", ...body }, c)).json()).order.ref;
  const own = (ref, body) => post("admin/order", { ref, ...body }, o), pay = (ref, n) => post("account/order", { ref, action: "paid", reference: String(400000000000 + n) }, c);
  const paid = await order({ service: "logo", timing: "month", phone: "+91 90000 00000" }), parts = await order({ service: "model", timing: "flex" });
  await order({ service: "youtube", units: 3, timing: "asap" }); await order({ service: "thumb", timing: "week" });
  const check = await order({ service: "kinetic", timing: "asap" });
  await pay(paid, 1); await own(paid, { action: "confirm", payment_id: db.value("SELECT id FROM payments") }); await own(paid, { action: "status", status: "delivered" });
  await own(parts, { action: "price", parts: [3000, 4000, 3000] }); await own(parts, { action: "mark_paid" }); await own(parts, { action: "next_part" });
  await pay(check, 2);
  await post("account/deletion", { action: "request" }, other);
  const say = (body) => post("contact", { turnstile: "local", lang: "en", ...body });
  await say({ name: "Asha", email: "asha@example.com", topic: "Video editing", budget: "₹2k–5k", message: "Can you cut a reel for my café?\nIt opens next month." });
  await say({ kind: "quote", name: "Ravi", contact: "+91 90000 11111", services: ["reels", "logo"], likes: ["Blind Justice"], budget: "₹5k–15k", timing: "week", lang: "de" });
  await say({ kind: "feedback", rating: 4, liked: ["Design"], message: "Lovely fox.", name: "Mo" });
  await say({ name: "Bot", email: "bot@example.com", message: "Cheap links for your site", company: "x" });
  quiet = false;
  console.log("Sample data is in: orders " + [paid, parts, check].join(", ") + " and two more, four messages, one deletion request.");
}
if (process.argv.includes("--sample")) await sample();

/* ---------------------------------------------------------------- the files */
const read = (name) => { try { return readFileSync(join(ROOT, name), "utf8"); } catch (e) { return ""; } };

function page(req, url) {
  const start = { "access-control-allow-origin": "*", "referrer-policy": "strict-origin-when-cross-origin", "x-content-type-options": "nosniff" };
  const rules = parseHeaders(read("_headers")).rules, answer = (status, path, more, body) => ({ status, headers: headersFor(rules, path, { ...start, ...more }), body });
  let path = url.pathname;
  const r = redirectFor(parseRedirects(read("_redirects")).rules, path);
  if (r && r.status !== 200) return answer(r.status, path, { location: r.to.includes("?") ? r.to : r.to + url.search });
  if (r) path = r.to;
  const f = fileFor(SITE, path);
  if (f.location) return answer(308, url.pathname, { location: f.location + url.search });
  const s = statSync(f.file), etag = '"' + createHash("sha1").update(f.file + s.size + s.mtimeMs).digest("hex").slice(0, 20) + '"';
  const more = { "content-type": TYPES[extname(f.file).slice(1)] || "application/octet-stream", "cache-control": f.status === 404 ? "no-store" : "public, max-age=0, must-revalidate", etag };
  if (f.status === 200 && req.headers["if-none-match"] === etag) return answer(304, url.pathname, more);
  return answer(f.status, url.pathname, more, readFileSync(f.file));
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://" + (req.headers.host || "localhost:" + PORT));
  try {
    if (url.pathname === "/__mails") { res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }); return res.end(JSON.stringify(mails, null, 2)); }
    if (url.pathname === "/__signin") {
      const who = url.searchParams.get("as") || "customer", next = url.searchParams.get("next") || (who === "owner" ? "/admin.html" : "/account.html");
      const set = who === "nobody" ? ["__Host-tas_session=; Max-Age=0; Path=/; Secure", "tas_in=; Max-Age=0; Path=/; Secure"]
        : await signIn(who === "owner" ? env.ADMIN_EMAIL : who.includes("@") ? who.toLowerCase() : "customer@example.com");
      res.writeHead(302, { Location: next, "Set-Cookie": set, "Cache-Control": "no-store" });
      return res.end();
    }
    const a = await api(req, url);
    if (a) {
      a.headers.forEach((v, k) => { if (k !== "set-cookie") res.setHeader(k, v); });
      if (a.headers.getSetCookie().length) res.setHeader("Set-Cookie", a.headers.getSetCookie());
      res.writeHead(a.status);
      return res.end(Buffer.from(await a.arrayBuffer()));
    }
    if (!["GET", "HEAD"].includes(req.method)) { res.writeHead(405); return res.end(); }
    const p = page(req, url);
    for (const [k, v] of p.headers) res.setHeader(k, v);
    res.writeHead(p.status);
    res.end(req.method === "HEAD" ? undefined : p.body);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end("the local server stumbled: " + (err && err.message));
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Pages from ${SITE}\n${HOME}   (owner: ${HOME}/__signin?as=owner, customer: ${HOME}/__signin?as=customer, mails: ${HOME}/__mails)`));

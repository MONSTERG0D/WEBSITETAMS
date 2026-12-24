/* A whole little world for one test: a fresh database, made-up settings, and stand-ins for the three
   services the site talks to (Google, Turnstile, Resend). Nothing here reaches the network, and every
   secret is random and made on the spot. */
import { randomBytes, createHash, generateKeyPairSync, createSign } from "node:crypto";
import { FakeD1, migrate } from "./d1.mjs";
import { loadFunctions } from "./pages.mjs";

export const SITE = "https://theaamirsheikh.com";
export const OWNER = "owner@example.com";
export const INBOX = "inbox@example.com";

/* ---------------------------------------------------------------- the clock */
const realNow = Date.now.bind(Date);
let shift = 0;
Date.now = () => realNow() + shift * 1000;
export const now = () => Math.floor(Date.now() / 1000);

/* ---------------------------------------------------------------- a Google that signs real tokens */
const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const wrongKeys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const KID = "test-key";
const b64 = (v) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
export function signToken(claims, { key = keys.privateKey, kid = KID, alg = "RS256" } = {}) {
  const body = b64({ alg, kid, typ: "JWT" }) + "." + b64(claims);
  return body + "." + createSign("RSA-SHA256").update(body).sign(key).toString("base64url");
}
export const wrongKey = wrongKeys.privateKey;

const quiet = [];
export const logged = quiet;
console.error = (...a) => { quiet.push(a.map(String).join(" ")); };       // the functions log what they refuse; keep the test output readable

export async function makeWorld({ root, schema = Infinity, db = true, mail = true, turnstile = true, google = true, owner = OWNER, upi = true, settings = {} }) {
  shift = 0;
  quiet.length = 0;
  const handle = await loadFunctions(root);
  const w = {
    routes: handle.routes, db: null, mails: [], mailMode: "ok", humans: new Set(), codes: new Map(), outside: [],
    forward(seconds) { shift += seconds; },
  };
  if (db) { w.db = new FakeD1(); if (schema) migrate(w.db, root, { upTo: schema }); }
  const rnd = () => randomBytes(24).toString("hex");
  w.env = {
    ...(db ? { DB: w.db } : {}),
    SESSION_SECRET: rnd(),
    ...(google ? { GOOGLE_CLIENT_ID: "test-client", GOOGLE_CLIENT_SECRET: rnd() } : {}),
    ...(turnstile ? { TURNSTILE_SITE_KEY: "test-site-key", TURNSTILE_SECRET_KEY: rnd() } : {}),
    ...(mail ? { EMAIL_API_KEY: rnd(), MAIL_FROM: "Test <login@example.com>" } : {}),
    ...(owner ? { ADMIN_EMAIL: owner } : {}), NOTIFY_EMAIL: INBOX,
    ...(upi ? { UPI_ID: "test.payee@upi", UPI_ID_BACKUP: "spare@upi", UPI_PAYEE_NAME: "Test Payee" } : {}),
    ...settings,
  };

  /* ---------- the outside world */
  const answer = (body, status = 200, headers = {}) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    w.outside.push(url);
    await new Promise((r) => setImmediate(r));
    if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
      const b = JSON.parse(init.body);
      const good = b.secret === w.env.TURNSTILE_SECRET_KEY && w.humans.delete(b.response);   // a token works once
      return answer({ success: good, "error-codes": good ? [] : ["invalid-input-response"] });
    }
    if (url === "https://api.resend.com/emails") {
      if (w.mailMode === "down") throw new TypeError("network is down");
      if (typeof w.mailMode === "object") return answer(w.mailMode.body || { name: "application_error", message: "fault" }, w.mailMode.status);
      const m = JSON.parse(init.body);
      if (!/^Bearer ./.test(new Headers(init.headers).get("Authorization") || "")) return answer({ name: "missing_api_key" }, 401);
      if (/[\r\n]/.test(m.subject)) return answer({ statusCode: 422, name: "validation_error", message: "The `\\n` is not allowed in the `subject` field." }, 422);
      w.mails.push(m);
      return answer({ id: "mail-" + w.mails.length });
    }
    if (url === "https://oauth2.googleapis.com/token") {
      const p = new URLSearchParams(String(init.body)), c = w.codes.get(p.get("code"));
      w.codes.delete(p.get("code"));
      if (!c || p.get("client_id") !== w.env.GOOGLE_CLIENT_ID || p.get("client_secret") !== w.env.GOOGLE_CLIENT_SECRET) return answer({ error: "invalid_grant" }, 400);
      if (createHash("sha256").update(p.get("code_verifier") || "").digest("base64url") !== c.challenge) return answer({ error: "invalid_grant" }, 400);
      if (p.get("redirect_uri") !== c.redirect) return answer({ error: "redirect_uri_mismatch" }, 400);
      return answer({ id_token: c.token, access_token: "unused" });
    }
    if (url === "https://www.googleapis.com/oauth2/v3/certs") {
      const j = keys.publicKey.export({ format: "jwk" });
      return answer({ keys: [{ ...j, kid: KID, alg: "RS256", use: "sig" }] }, 200, { "Cache-Control": "public, max-age=3600" });
    }
    throw new Error("a test tried to reach " + url);
  };
  w.human = () => { const t = "human-" + rnd(); w.humans.add(t); return t; };

  /* ---------- a visitor with their own cookie jar and address */
  let nextIp = 1;
  w.visitor = ({ ip, headers: always = {} } = {}) => {
    const jar = new Map();
    const v = { ip: ip || `198.51.100.${nextIp++}`, jar, problems: [] };
    v.send = async (method, path, { body, headers = {}, cookies = true, raw, wait = true } = {}) => {
      const h = new Headers({ "CF-Connecting-IP": v.ip, "User-Agent": "test browser", ...always });
      if (method !== "GET") { h.set("Origin", SITE); h.set("Sec-Fetch-Site", "same-origin"); }
      if (body !== undefined && raw === undefined) h.set("Content-Type", "application/json");
      const live = [...jar].filter(([, c]) => c.until > Date.now());
      if (cookies && live.length) h.set("Cookie", live.map(([k, c]) => `${k}=${c.value}`).join("; "));
      for (const [k, x] of Object.entries(headers)) { if (x === null) h.delete(k); else h.set(k, x); }
      const init = { method, headers: h, redirect: "manual" };
      if (raw !== undefined) { init.body = raw; if (raw instanceof ReadableStream) init.duplex = "half"; } else if (body !== undefined) init.body = JSON.stringify(body);
      const request = new Request(path.startsWith("http") ? path : SITE + path, init);
      Object.defineProperty(request, "cf", { value: { country: "IN" } });
      const jobs = [];
      const res = await handle(request, w.env, jobs);
      if (!res) throw new Error("no function answers " + path);
      for (const line of res.headers.getSetCookie()) {
        const [pair, ...rest] = line.split(";").map((x) => x.trim()), at = pair.indexOf("="), name = pair.slice(0, at), value = pair.slice(at + 1);
        const flag = (n) => rest.some((r) => r.toLowerCase() === n), attr = (n) => { const r = rest.find((x) => x.toLowerCase().startsWith(n + "=")); return r ? r.slice(n.length + 1) : null; };
        if (name.startsWith("__Host-") && !(flag("secure") && attr("path") === "/" && attr("domain") === null)) { v.problems.push("a browser would refuse the cookie " + name); continue; }
        const age = Number(attr("max-age"));
        if (age <= 0) jar.delete(name); else jar.set(name, { value, until: Date.now() + age * 1000, http: flag("httponly"), secure: flag("secure"), same: attr("samesite"), age });
      }
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch (e) {}
      if (wait) while (jobs.length) await jobs.shift();
      return { status: res.status, headers: res.headers, text, json, code: json && json.error ? json.error.code : null, location: res.headers.get("Location") };
    };
    v.get = (path, o) => v.send("GET", path, o);
    v.post = (path, body = {}, o = {}) => v.send("POST", path, { body, ...o });

    /* Signs in with an emailed code, the way the page does it. */
    v.signIn = async (email) => {
      const a = await v.post("/api/auth/email/start", { email, turnstile: w.human(), lang: "en" });
      if (a.status !== 200) throw new Error("could not ask for a code: " + a.text);
      const b = await v.post("/api/auth/email/verify", { email, code: w.lastCode(email), lang: "en" });
      if (b.status !== 200) throw new Error("could not sign in: " + b.text);
      return b;
    };
    /* Goes to Google and comes back. `claims` and `sign` change what Google says, `back` what the browser brings back. */
    v.google = async ({ email = "g.user@gmail.com", sub = "sub-" + email, name = "Google User", next, claims = {}, sign = {}, back = {}, between } = {}) => {
      const s = await v.get("/api/auth/google/start" + (next === undefined ? "" : "?next=" + encodeURIComponent(next)));
      const to = new URL(s.location, SITE);
      if (to.host !== "accounts.google.com") return s;
      const q = to.searchParams, code = "code-" + rnd();
      const token = signToken({ iss: "https://accounts.google.com", aud: w.env.GOOGLE_CLIENT_ID, sub, email, email_verified: true, name, nonce: q.get("nonce"), iat: now(), exp: now() + 3600, ...claims }, sign);
      w.codes.set(code, { token, challenge: q.get("code_challenge"), redirect: q.get("redirect_uri") });
      if (between) await between(q);
      const p = new URLSearchParams({ state: q.get("state"), code, ...back });
      return v.get("/api/auth/google/callback?" + p);
    };
    return v;
  };
  w.lastCode = (email) => {
    const m = [...w.mails].reverse().find((x) => x.to[0] === email && /^\d{6} /.test(x.subject));
    if (!m) throw new Error("no code was mailed to " + email);
    return m.subject.slice(0, 6);
  };
  w.mailsTo = (to, about) => w.mails.filter((m) => m.to.includes(to) && (!about || about.test(m.subject)));
  w.owner = async () => { const v = w.visitor(); await v.signIn(OWNER); return v; };
  w.customer = async (email = "customer@example.com") => { const v = w.visitor(); await v.signIn(email); return v; };
  return w;
}

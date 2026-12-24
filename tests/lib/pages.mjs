/* A small stand-in for Cloudflare Pages: finds the function for an address, runs the middleware around it,
   and reads _headers and _redirects the way Pages does. Used by run.mjs and serve.mjs.

   What it copies from Pages (checked against the docs and the open-source asset server):
     - functions/api/orders.js answers /api/orders, [[path]].js catches the rest, a file without a handler
       for the method is skipped
     - _middleware.js files run first, from the outside in
     - _headers: rules apply in file order, "! Name" removes what an EARLIER rule set, the same header set twice
       is joined with a comma, one * per rule, 100 rules, 2000 characters a line, never on function answers
     - _redirects run before anything else, even when a file exists. Status 200 shows another path instead
     - page.html is sent to /page, a missing file shows 404.html with status 404 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

export const MAX_RULES = 100, MAX_LINE = 2000;

/* ---------------------------------------------------------------- functions */
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out); else if (/\.js$/.test(f)) out.push(p);
  }
  return out;
}

export async function loadFunctions(root) {
  const base = join(root, "functions"), routes = [], middlewares = [];
  for (const file of walk(base)) {
    const rel = relative(base, file).split(sep).join("/").replace(/\.js$/, "");
    if (rel.startsWith("_lib/")) continue;
    const mod = await import(pathToFileURL(file).href);
    if (/(^|\/)_middleware$/.test(rel)) { middlewares.push({ at: "/" + rel.replace(/\/?_middleware$/, ""), run: [].concat(mod.onRequest) }); continue; }
    const handlers = Object.keys(mod).filter((k) => /^onRequest/.test(k));
    if (!handlers.length) continue;
    const all = /\/?\[\[\w+\]\]$/.test(rel);
    routes.push({ path: "/" + rel.replace(/\/?\[\[\w+\]\]$/, "").replace(/\/?index$/, ""), all, mod });
  }
  routes.sort((a, b) => (a.all === b.all ? b.path.length - a.path.length : a.all ? 1 : -1));
  middlewares.sort((a, b) => a.at.length - b.at.length);
  const under = (path, at) => at === "/" || path === at || path.startsWith(at + "/");

  /* Runs the function for a request, or answers null when no function is meant for this address.
     jobs collects what the function passed to waitUntil. */
  async function handle(request, env, jobs = []) {
    const path = new URL(request.url).pathname.replace(/(.)\/$/, "$1");
    const method = "onRequest" + request.method[0] + request.method.slice(1).toLowerCase();
    let run = null;
    for (const r of routes) {
      if (r.all ? !under(path, r.path) : path !== r.path) continue;
      run = r.mod[method] || r.mod.onRequest;
      if (run) break;
    }
    const chain = middlewares.filter((m) => under(path, m.at)).flatMap((m) => m.run);
    if (!run) return null;
    chain.push(run);
    const step = (i) => async () => {
      const ctx = { request, env, params: {}, data: {}, functionPath: path, waitUntil: (p) => { jobs.push(Promise.resolve(p)); }, passThroughOnException() {} };
      ctx.next = i + 1 < chain.length ? step(i + 1) : async () => new Response("no more", { status: 404 });
      return chain[i](ctx);
    };
    return step(0)();
  }
  handle.routes = routes.filter((r) => !r.all).map((r) => ({ path: r.path, methods: Object.keys(r.mod).filter((k) => /^onRequest/.test(k)).map((k) => k.slice(9).toUpperCase() || "ANY") }));
  return handle;
}

/* ---------------------------------------------------------------- _headers */
export function parseHeaders(text) {
  const rules = [], problems = [];
  let rule = null;
  text.split("\n").forEach((raw, i) => {
    const line = raw.trim(), n = i + 1;
    if (!line || line.startsWith("#")) return;
    if (line.length > MAX_LINE) { problems.push(`line ${n} has ${line.length} characters (${MAX_LINE} is the limit)`); return; }
    if (/^([^\s]+:\/\/|\/)/.test(line)) {
      rule = { path: line, set: {}, unset: [] };
      if ((line.match(/\*/g) || []).length > 1) problems.push(`line ${n}: more than one * in ${line}, Pages ignores the rule`);
      rules.push(rule);
      return;
    }
    if (!rule) { problems.push(`line ${n}: a header before any path`); return; }
    if (!line.includes(":")) {
      if (line.startsWith("! ")) rule.unset.push(line.slice(2).trim().toLowerCase()); else problems.push(`line ${n}: not a header`);
      return;
    }
    const at = line.indexOf(":"), name = line.slice(0, at).trim().toLowerCase(), value = line.slice(at + 1).trim();
    if (!name || !value || name.includes(" ")) { problems.push(`line ${n}: not a header`); return; }
    rule.set[name] = rule.set[name] ? rule.set[name] + ", " + value : value;
  });
  if (rules.length > MAX_RULES) problems.push(`${rules.length} rules (${MAX_RULES} is the limit)`);
  return { rules, problems };
}

function matcher(path) {
  if ((path.match(/\*/g) || []).length > 1) return null;          // Pages cannot read such a rule and drops it
  const esc = path.split("*").map((s) => s.replace(/[-/\\^$+?.()|[\]{}]/g, "\\$&")).join("(?<splat>.*)");
  return new RegExp("^" + esc.replace(/:([A-Za-z]\w*)/g, "(?<$1>[^/.]+)") + "$");
}

/* The headers Pages adds to a static file at this address. */
export function headersFor(rules, pathname, start = {}, host = "theaamirsheikh.com") {
  const out = new Map(Object.entries(start)), touched = new Set();
  for (const r of rules) {
    const re = matcher(r.path);
    if (!re || !re.test(/^https:/.test(r.path) ? "https://" + host + pathname : pathname)) continue;
    r.unset.forEach((k) => out.delete(k));
    for (const [k, v] of Object.entries(r.set)) {
      out.set(k, touched.has(k) && out.has(k) ? out.get(k) + ", " + v : v);
      touched.add(k);
    }
  }
  return out;
}

/* ---------------------------------------------------------------- _redirects */
export function parseRedirects(text) {
  const rules = [], problems = [];
  text.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const [from, to, code = "302"] = line.split(/\s+/), status = Number(code);
    if (!from || !to || !from.startsWith("/")) { problems.push(`line ${i + 1}: not a redirect`); return; }
    if (![200, 301, 302, 303, 307, 308].includes(status)) { problems.push(`line ${i + 1}: status ${code} is not supported`); return; }
    if (rules.some((r) => r.from === from)) { problems.push(`line ${i + 1}: ${from} is there twice`); return; }
    rules.push({ from, to, status });
  });
  return { rules, problems };
}

export function redirectFor(rules, pathname) {
  const exact = rules.find((r) => !/[*:]/.test(r.from) && r.from === pathname);
  if (exact) return { status: exact.status, to: exact.to };
  for (const r of rules) {
    if (!/[*:]/.test(r.from)) continue;
    const m = matcher(r.from) && matcher(r.from).exec(pathname);
    if (m) return { status: r.status, to: r.to.replace(/:([A-Za-z]\w*)/g, (all, k) => (m.groups && m.groups[k] !== undefined ? m.groups[k] : all)) };
  }
  return null;
}

/* Which file Pages shows for a path: { file, status } or { location } for its own redirects. */
export function fileFor(root, pathname) {
  let p = pathname;
  try { p = decodeURIComponent(p); } catch (e) {}
  const real = (rel) => { const f = join(root, rel); return !relative(root, f).startsWith("..") && existsSync(f) && statSync(f).isFile() ? f : null; };
  const lost = () => ({ file: real("404.html"), status: 404 });
  if (p.endsWith("/")) return real(p + "index.html") ? { file: real(p + "index.html"), status: 200 } : real(p.slice(0, -1) + ".html") ? { location: p.slice(0, -1) } : lost();
  if (real(p)) {
    if (!p.endsWith(".html")) return { file: real(p), status: 200 };
    const bare = p.slice(0, -5);
    return { location: bare.endsWith("/index") ? bare.slice(0, -5) : bare };
  }
  if (real(p + ".html")) return { file: real(p + ".html"), status: 200 };
  if (real(p + "/index.html")) return { location: p + "/" };
  return lost();
}

/* THE AAMIR SHEIKH — API helpers shared by every route in /functions/api.
   Responses are always JSON. Errors carry a short code; the pages translate codes
   into the visitor's language, so no user-facing prose lives in the API. */

export class HttpError extends Error {
  constructor(status, code, message, extra) {
    super(message || code);
    this.status = status;
    this.code = code;
    this.extra = extra || null;
  }
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

export function fail(status, code, message, extra) {
  return json({ ok: false, error: { code, message: message || code }, ...(extra || {}) }, status);
}

/* A redirect that can also carry cookies. */
export function redirect(location, setCookies = []) {
  const res = new Response(null, { status: 302, headers: { Location: location } });
  for (const c of setCookies) res.headers.append("Set-Cookie", c);
  return res;
}

/* The body as text, read piece by piece. The moment there is more than `maxBytes`, reading stops:
   nobody can make the server hold a huge upload in memory. */
async function readText(request, maxBytes) {
  const tooBig = () => new HttpError(413, "bad_request", "Too much data.");
  if (Number(request.headers.get("Content-Length")) > maxBytes) throw tooBig();
  if (!request.body) return "";
  const reader = request.body.getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) { reader.cancel().catch(() => {}); throw tooBig(); }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.byteLength; }
  return new TextDecoder().decode(all);
}

/* Reads a small JSON object from the request body. Insisting on a JSON content type also
   means a plain HTML form on another website can never post to these routes. */
export async function readJson(request, maxBytes = 8192) {
  if (!/^application\/json\b/i.test(request.headers.get("Content-Type") || "")) {
    throw new HttpError(415, "bad_request", "Send JSON.");
  }
  const text = await readText(request, maxBytes);
  let data = null;
  try { data = JSON.parse(text); } catch (e) { data = null; }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new HttpError(400, "bad_request", "Bad JSON.");
  return data;
}

export function cookies(request) {
  const out = Object.create(null);
  for (const part of (request.headers.get("Cookie") || "").split(";")) {
    const i = part.indexOf("=");
    if (i < 1) continue;
    const k = part.slice(0, i).trim();
    if (k && !(k in out)) out[k] = part.slice(i + 1).trim();
  }
  return out;
}

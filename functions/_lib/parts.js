/* Films and music in parts.

   Cloudflare Pages always sends a whole file, also when a browser asks for a part of it (answer 200 instead of 206). Safari on
   iPhone and Mac may then refuse to play films and music, and no browser can jump inside a film. This function stands in front of
   /assets/media/ and /assets/audio/, takes the file from Pages and cuts out the part that was asked for.
   Pictures, playlists and the pieces of a stream go through untouched. */
import { SIZES } from "./sizes.js";

const IN_PARTS = /\.(mp4|webm|m4a|mp3)$/i;
const PIECE = 512 * 1024;                    // read and written in large pieces: a function has little computing time

/* "bytes=0-1", "bytes=500-" or "bytes=-500": [first, last]. null: send the whole file. false: there is no such part. */
export function partOf(range, size) {
  const m = /^\s*bytes\s*=\s*(\d*)\s*-\s*(\d*)\s*$/i.exec(range || "");
  if (!m || (!m[1] && !m[2])) return null;
  if (!m[1]) return Number(m[2]) > 0 ? [Math.max(0, size - Number(m[2])), size - 1] : false;
  const first = Number(m[1]), last = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (m[2] && Number(m[2]) < first) return null;
  return first < size ? [first, last] : false;
}

/* `length` bytes of a stream, from `skip` on. */
function cut(body, skip, length) {
  const { readable, writable } = typeof FixedLengthStream === "function" ? new FixedLengthStream(length) : new TransformStream();
  const reader = body.getReader({ mode: "byob" });
  (async () => {
    const writer = writable.getWriter();
    try {
      for (let left = length; left > 0;) {
        const view = new Uint8Array(Math.min(PIECE, skip || left));
        const { value, done } = await (reader.readAtLeast ? reader.readAtLeast(view.byteLength, view) : reader.read(view));
        const got = value ? value.byteLength : 0;
        if (skip) skip -= got;
        else if (got) { await writer.write(value); left -= got; }
        if (done && left > 0) throw new Error("the file ended too early");
      }
      await writer.close();
    } catch (err) {                          // mostly a visitor who closed the film
      await writer.abort(err).catch(() => {});
    }
    await reader.cancel().catch(() => {});
  })();
  return readable;
}

export async function inParts({ request, env }) {
  const file = await env.ASSETS.fetch(request);
  const { pathname } = new URL(request.url);
  if (file.status !== 200 || !IN_PARTS.test(pathname)) return file;
  const size = Number(file.headers.get("Content-Length")) || SIZES[pathname];      // Pages leaves the length out, so the build writes a list
  if (!(size > 0) || file.headers.get("Content-Encoding")) return file;

  const headers = new Headers(file.headers);
  headers.set("Accept-Ranges", "bytes"); headers.set("Content-Length", String(size));
  const same = request.headers.get("If-Range");                          // "only if the file is still this one"
  const part = request.method !== "GET" || (same && same !== file.headers.get("ETag")) ? null : partOf(request.headers.get("Range"), size);
  if (part === null) return new Response(file.body, { status: 200, headers });
  if (part === false) {
    if (file.body) await file.body.cancel();
    headers.delete("Content-Length"); headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  const [first, last] = part, length = last - first + 1;
  headers.set("Content-Range", `bytes ${first}-${last}/${size}`);
  headers.set("Content-Length", String(length));
  return new Response(length === size ? file.body : cut(file.body, first, length), { status: 206, headers });
}

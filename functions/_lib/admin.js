/* Helpers for the owner-only admin routes: search, paging and CSV export. */
import { json } from "./http.js";
import { now } from "./auth.js";

export const PAGE = 200;      // rows shown on the page
export const CSV_MAX = 5000;  // rows in one export

/* What the owner typed in the search box, or null. */
export function searchTerm(url) {
  const q = (url.searchParams.get("q") || "").trim().slice(0, 100);
  return q ? q.replace(/[A-Z]/g, (c) => c.toLowerCase()) : null;       // lower() in SQLite only knows A to Z, so no more here either
}

/* The condition "one of these columns contains the search term", for a statement that takes the term once, as ?1.
   Not LIKE: the database refuses patterns over 50 bytes, which a long email address already is. */
export const contains = (...columns) => "(" + columns.map((c) => `instr(lower(COALESCE(${c}, '')), ?1) > 0`).join(" OR ") + ")";

export const wantsCsv = (url) => url.searchParams.get("format") === "csv";

/* One CSV cell. Quotes are doubled, and a cell that a spreadsheet could read as a formula gets a leading
   apostrophe, so nothing a customer typed can run when the file is opened in Excel or Sheets. (The wide signs at
   the end of the list are what Japanese and Chinese keyboards write for = + - @.) */
function cell(v) {
  if (v === null || v === undefined) return "";
  let s = String(v);
  if (/^\s*[=+\-@|\uff1d\uff0b\uff0d\uff20]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
  return /[",;\t\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

const stamp = (t) => (t ? new Date(t * 1000).toISOString().replace("T", " ").slice(0, 19) + " UTC" : "");
export const money = (minor) => (minor === null || minor === undefined ? "" : (minor / 100).toFixed(2));

export function csvResponse(name, columns, rows) {
  const lines = [columns.map((c) => cell(c[0])).join(",")];
  for (const r of rows) lines.push(columns.map((c) => cell(c[2] === "time" ? stamp(r[c[1]]) : c[2] === "money" ? money(r[c[1]]) : r[c[1]])).join(","));
  const day = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + lines.join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="tas-${name}-${day}.csv"` },
  });
}

/* Every export is written to the audit log: who, what, how many rows. */
export async function logExport(env, session, what, count) {
  await env.DB.prepare("INSERT INTO audit_log (actor_type, actor_user_id, action, entity_type, data_json, created_at) VALUES ('admin', ?, 'admin.export', ?, ?, ?)")
    .bind(session.user.id, what, JSON.stringify({ rows: count }), now()).run();
}

export const listResponse = (rows, total) => json({ ok: true, rows, total, shown: rows.length });

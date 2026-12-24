/* GET  /api/admin/messages?q=...&status=new|done|spam&format=csv   what people sent with the message form. Owner only.
   POST /api/admin/messages  { id, action }                         "done", "reopen" (also out of spam), "spam" or "delete"
   "waiting" is the number of new ones: the tab shows it instead of the total.
   Before migration 0005 has run there is no table: the list is empty and says setup: "needs_migration". */
import { HttpError, json, readJson } from "../../_lib/http.js";
import { requireAdmin, now } from "../../_lib/auth.js";
import { PAGE, CSV_MAX, searchTerm, contains, wantsCsv, csvResponse, logExport } from "../../_lib/admin.js";
import { messagesReady, showMessage } from "../../_lib/contact.js";
import { itemName, timingName } from "../../_lib/orders.js";

const COLUMNS = [["Kind", "kind"], ["Status", "status"], ["Name", "name"], ["Email", "email"], ["Contact", "contact"], ["Topic", "topic"], ["Budget", "budget"],
  ["When", "when"], ["Services", "wants"], ["Likes", "likes"], ["Rating", "rating"], ["Liked", "liked"], ["Message", "body"], ["Language", "lang"], ["Country", "country"],
  ["Emailed", "mailed"], ["Received", "created_at", "time"], ["Done", "done_at", "time"]];
const forSheet = (r) => ({ ...r, when: r.timing ? timingName(r.timing) : "", wants: r.services.map((id) => itemName(id)).join(", "), likes: r.likes.join(", "), liked: r.liked.join(", "), mailed: r.mailed ? "yes" : "no" });

const waiting = (env) => env.DB.prepare("SELECT COUNT(*) AS n FROM messages WHERE status = 'new'").first("n");

export async function onRequestGet({ request, env }) {
  const session = await requireAdmin(request, env);
  const url = new URL(request.url), term = searchTerm(url), csv = wantsCsv(url), status = url.searchParams.get("status");
  if (!(await messagesReady(env))) return csv ? csvResponse("messages", COLUMNS, []) : json({ ok: true, rows: [], total: 0, shown: 0, waiting: 0, setup: "needs_migration" });

  const conditions = [], args = [];
  if (term) { conditions.push(contains("name", "email", "contact", "topic", "body")); args.push(term); }          // takes the term as ?1, so it comes first
  if (["new", "done", "spam"].includes(status)) { args.push(status); conditions.push(`status = ?${args.length}`); }
  const from = "FROM messages" + (conditions.length ? " WHERE " + conditions.join(" AND ") : "");
  const rows = (await env.DB.prepare(`SELECT * ${from} ORDER BY (status = 'new') DESC, created_at DESC LIMIT ${csv ? CSV_MAX : PAGE}`).bind(...args).all()).results.map(showMessage);
  if (csv) { await logExport(env, session, "messages", rows.length); return csvResponse("messages", COLUMNS, rows.map(forSheet)); }
  const total = await env.DB.prepare(`SELECT COUNT(*) AS n ${from}`).bind(...args).first("n");
  return json({ ok: true, rows, total, shown: rows.length, waiting: await waiting(env) });
}

const TO = { done: "done", reopen: "new", spam: "spam" };

export async function onRequestPost({ request, env }) {
  const session = await requireAdmin(request, env);
  const body = await readJson(request), action = String(body.action), id = String(body.id || ""), t = now();
  if (action !== "delete" && !Object.hasOwn(TO, action)) throw new HttpError(400, "bad_request", "Unknown action.");
  if (!(await messagesReady(env))) throw new HttpError(503, "needs_migration", "Run the new migration first.");
  let row;
  if (action === "delete") {
    row = await env.DB.prepare("DELETE FROM messages WHERE id = ? RETURNING id").bind(id).first();
    if (row) await env.DB.prepare("INSERT INTO audit_log (actor_type, actor_user_id, action, entity_type, entity_id, created_at) VALUES ('admin', ?, 'message.deleted', 'message', ?, ?)").bind(session.user.id, id, t).run();
  } else {
    row = await env.DB.prepare("UPDATE messages SET status = ?, done_at = ? WHERE id = ? RETURNING *").bind(TO[action], action === "done" ? t : null, id).first();
  }
  if (!row) throw new HttpError(404, "not_found", "No such message.");
  return json({ ok: true, message: action === "delete" ? null : showMessage(row), waiting: await waiting(env) });
}

/* GET /api/admin/deletions?q=...&format=csv — requests to delete data, open ones first. Owner only.
   "waiting" is the number still to do: the tab shows it instead of the total.
   "open_orders" also counts a delivered order with something left to pay: deleting gives that money up. */
import { requireAdmin } from "../../_lib/auth.js";
import { json } from "../../_lib/http.js";
import { PAGE, CSV_MAX, searchTerm, contains, wantsCsv, csvResponse, logExport } from "../../_lib/admin.js";

const COLUMNS = [["Name", "name"], ["Email", "email"], ["Status", "status"], ["Requested", "created_at", "time"], ["Closed", "closed_at", "time"], ["Open orders", "open_orders"]];

export async function onRequestGet({ request, env }) {
  const session = await requireAdmin(request, env);
  const url = new URL(request.url), term = searchTerm(url), csv = wantsCsv(url);
  const where = term ? "WHERE " + contains("u.email", "u.name", "d.status") : "";
  const from = "FROM deletion_requests d JOIN users u ON u.id = d.user_id";
  const sql = `SELECT d.id, d.status, d.created_at, d.closed_at, u.name, u.email,
                      (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id AND (o.status IN ('requested', 'pending', 'paid', 'in_progress')
                        OR (o.status = 'delivered' AND EXISTS (SELECT 1 FROM order_parts p WHERE p.order_id = o.id AND p.status IN ('locked', 'due'))))) AS open_orders
                 ${from} ${where} ORDER BY (d.status = 'requested') DESC, d.created_at DESC LIMIT ${csv ? CSV_MAX : PAGE}`;
  const rows = (await (term ? env.DB.prepare(sql).bind(term) : env.DB.prepare(sql)).all()).results;
  if (csv) { await logExport(env, session, "deletions", rows.length); return csvResponse("deletions", COLUMNS, rows); }
  const total = await (term ? env.DB.prepare(`SELECT COUNT(*) AS n ${from} ${where}`).bind(term) : env.DB.prepare("SELECT COUNT(*) AS n FROM deletion_requests")).first("n");
  const waiting = await env.DB.prepare("SELECT COUNT(*) AS n FROM deletion_requests WHERE status = 'requested'").first("n");
  return json({ ok: true, rows, total, shown: rows.length, waiting });
}

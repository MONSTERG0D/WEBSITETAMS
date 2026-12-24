/* GET /api/health — is the backend alive, is the database wired up, and which settings are in place?
   Reports only harmless facts: yes/no answers, the schema version and which database this is. */
import { json } from "../_lib/http.js";
import { config } from "../_lib/auth.js";
import { formState } from "../_lib/contact.js";
import { upiConfig } from "../_lib/payments.js";

const TABLES = ["users", "sessions", "login_events", "login_codes", "services", "orders", "order_parts", "payments", "audit_log", "deletion_requests"];
const SCHEMA_NEEDED = 4;       // below this the site cannot take orders
const SCHEMA_LATEST = 5;       // with this one it also keeps the messages of the form

export async function onRequestGet({ env }) {
  const c = config(env), upi = upiConfig(env);
  const out = {
    ok: false, service: "tas-api", db: "missing", database: null, schema: null, schema_needed: SCHEMA_NEEDED, schema_latest: SCHEMA_LATEST, tables: 0,
    signin: { session_secret: c.secret, google: c.google, turnstile: c.turnstile, email_service: c.mail, email_code: c.email, admin_email: !!(env.ADMIN_EMAIL && String(env.ADMIN_EMAIL).trim()) },
    payments: { upi: !!upi, upi_backups: upi ? upi.backups.length : 0 },
    contact: { open: false, kept: false, mailed: false },
    time: new Date().toISOString(),
  };
  const notReady = (db, hint) => { out.db = db; out.hint = hint; return json(out, 503); };

  try {
    out.contact = await formState(env);
    if (!env.DB) return notReady("missing", "No database is connected. Add a D1 binding named DB in the Pages project settings, then deploy again.");
    const names = [...TABLES, "schema_migrations"];
    const found = (await env.DB.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (${names.map(() => "?").join(", ")})`).bind(...names).all()).results.map((r) => r.name);
    out.tables = found.filter((n) => n !== "schema_migrations").length;
    if (!found.includes("schema_migrations")) return notReady("no_schema", "The database is connected but its tables are missing. Run the setup script again.");
    out.schema = await env.DB.prepare("SELECT MAX(version) AS v FROM schema_migrations").first("v");
    out.database = await env.DB.prepare("SELECT value FROM app_meta WHERE key = 'env'").first("value");
    if (!(out.schema >= SCHEMA_NEEDED)) return notReady("old_schema", "The database needs an update. Run the files in _db/migrations that are newer than this schema (_db/README.md says how).");
    if (out.tables < TABLES.length) return notReady("no_schema", "Some tables are missing. Run every file in _db/migrations again: that is safe.");
    if (out.schema < SCHEMA_LATEST) out.hint = "Everything works. One newer file in _db/migrations has not run yet (_db/README.md says what it adds).";
    out.db = "ok";
    out.ok = true;
    return json(out);
  } catch (err) {
    console.error("health check failed", err && err.stack ? err.stack : err);
    return notReady("error", "The database did not answer. Check the D1 binding named DB.");
  }
}

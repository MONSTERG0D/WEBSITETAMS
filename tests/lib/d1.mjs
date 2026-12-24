/* A small stand-in for Cloudflare D1, built on the SQLite that ships with Node (node:sqlite).
   It has the parts the site uses (prepare, bind, first, all, run, batch, meta.changes) and copies the
   habits of the real thing that matter for tests:
     - every call answers a moment later, so requests that arrive together really do overlap
     - a batch is one transaction: if one statement fails, none of them happened
     - undefined cannot be bound, 100 values at most, LIKE patterns of 50 bytes at most
     - errors start with "D1_ERROR:" */
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const pause = () => new Promise((done) => setImmediate(done));
const bytes = (s) => new TextEncoder().encode(s).length;

function d1Error(err) {
  const kind = /constraint/i.test(err.message) ? "SQLITE_CONSTRAINT" : "SQLITE_ERROR";
  return new Error(`D1_ERROR: ${err.message}: ${kind}`);
}

class Statement {
  constructor(db, sql, args = []) { this.db = db; this.sql = sql; this.args = args; }

  bind(...args) {
    const clean = args.map((v) => {
      if (v === undefined) throw new Error("D1_TYPE_ERROR: Type 'undefined' not supported for value 'undefined'");
      if (typeof v === "boolean") return v ? 1 : 0;
      if (v !== null && !["string", "number"].includes(typeof v)) throw new Error(`D1_TYPE_ERROR: Type '${typeof v}' not supported for value '${v}'`);
      return v;
    });
    if (clean.length > 100) throw new Error("D1_ERROR: too many SQL variables: SQLITE_ERROR");
    return new Statement(this.db, this.sql, clean);
  }

  /* Runs the statement right now. Only called once the pause is over. */
  now() {
    const { raw, seen, fail } = this.db;
    seen.set(this.sql, (seen.get(this.sql) || 0) + 1);
    const planned = fail && fail(this.sql, this.args);
    if (planned) throw planned === true ? new Error("D1_ERROR: internal error; reference = test") : planned;
    if (/\bLIKE\b/i.test(this.sql) && this.args.some((a) => typeof a === "string" && a.includes("%") && bytes(a) > 50)) {
      throw new Error("D1_ERROR: LIKE or GLOB pattern too complex: SQLITE_ERROR");
    }
    const before = raw.prepare("SELECT total_changes() AS n").get().n;
    let rows;
    try { rows = raw.prepare(this.sql).all(...this.args); } catch (err) { throw d1Error(err); }
    const after = raw.prepare("SELECT total_changes() AS n, changes() AS c, last_insert_rowid() AS id").get();
    const changes = after.n === before ? 0 : after.c;
    this.db.written += changes;
    return { success: true, results: rows.map((r) => ({ ...r })), meta: { changes, last_row_id: after.id, duration: 0, rows_written: changes } };
  }

  async all() { await pause(); return this.now(); }
  async run() { await pause(); return this.now(); }
  async first(column) {
    await pause();
    const row = this.now().results[0];
    if (!row) return null;
    if (column === undefined) return row;
    if (!(column in row)) throw new Error("D1_ERROR: Column not found: " + column);
    return row[column];
  }
}

export class FakeD1 {
  constructor() {
    this.raw = new DatabaseSync(":memory:");
    this.raw.exec("PRAGMA foreign_keys = ON");
    this.seen = new Map();     // every statement that ran, for the index check
    this.written = 0;          // rows changed so far
    this.fail = null;          // (sql, args) => true or an Error, to pretend the database is broken
  }
  prepare(sql) { return new Statement(this, sql); }
  async batch(statements) {
    await pause();
    this.raw.exec("BEGIN");
    try {
      const out = statements.map((s) => s.now());
      this.raw.exec("COMMIT");
      return out;
    } catch (err) {
      this.raw.exec("ROLLBACK");
      throw err;
    }
  }
  async exec(sql) { await pause(); this.raw.exec(sql); return { count: 1, duration: 0 }; }

  /* For the tests themselves: look at the data at once, without the pause. */
  rows(sql, ...args) { return this.raw.prepare(sql).all(...args).map((r) => ({ ...r })); }
  row(sql, ...args) { return this.rows(sql, ...args)[0] || null; }
  value(sql, ...args) { const r = this.row(sql, ...args); return r ? Object.values(r)[0] : null; }
}

/* Runs the migration files of a site folder, in order. `upTo` stops after that number. */
export function migrate(db, root, { upTo = Infinity, twice = false } = {}) {
  const dir = join(root, "_db", "migrations"), done = [];
  for (const f of readdirSync(dir).filter((x) => /^\d{4}_.*\.sql$/.test(x)).sort()) {
    if (Number(f.slice(0, 4)) > upTo) break;
    const sql = readFileSync(join(dir, f), "utf8");
    for (let i = 0; i < (twice ? 2 : 1); i++) db.raw.exec(sql);
    done.push(f);
  }
  return done;
}

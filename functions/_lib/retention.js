/* Keeping only what is needed (privacy page, step 6): old records are removed at most once a day,
   the first time someone uses the site after the day has passed. Pages Functions have no timer of
   their own, so the clean-up rides along with an ordinary request, after the answer has gone out.
     sign-in history (login_events)           90 days
     scrambled IP addresses in audit_log       90 days (the line itself stays, without it)
     sessions                                  30 days after they expired or were ended
     email codes (login_codes)                 1 day after they expired
     counters of the message form              2 days
     messages                                  1 year, spam 30 days */
import { now } from "./auth.js";
import { messagesReady } from "./contact.js";

const DAY = 86400;
export const KEEP = { loginEvents: 90 * DAY, ipHashes: 90 * DAY, sessions: 30 * DAY, codes: DAY, counters: 2 * DAY, messages: 365 * DAY, spam: 30 * DAY };

export async function maybePrune(env) {
  if (!env.DB) return false;
  try {
    const t = now(), step = (sql, ...args) => env.DB.prepare(sql).bind(...args);
    const last = Number(await env.DB.prepare("SELECT value FROM app_meta WHERE key = 'pruned_at'").first("value")) || 0;
    if (t - last < DAY) return false;
    // many requests may see the same old date: the one that manages to change it does the work
    const mine = await step(
      `INSERT INTO app_meta (key, value) VALUES ('pruned_at', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value
        WHERE CAST(app_meta.value AS INTEGER) <= ? RETURNING value`, String(t), t - DAY).first("value");
    if (!mine) return false;
    await env.DB.batch([
      step("DELETE FROM login_events WHERE created_at < ?", t - KEEP.loginEvents),
      step("DELETE FROM sessions WHERE expires_at < ? OR (revoked_at IS NOT NULL AND revoked_at < ?)", t - KEEP.sessions, t - KEEP.sessions),
      step("DELETE FROM login_codes WHERE expires_at < ?", t - KEEP.codes),
      step("DELETE FROM audit_log WHERE entity_type = 'contact' AND created_at < ?", t - KEEP.counters),
      step("UPDATE audit_log SET ip_hash = NULL WHERE created_at < ? AND ip_hash IS NOT NULL", t - KEEP.ipHashes),
      ...(await messagesReady(env) ? [step("DELETE FROM messages WHERE created_at < ? OR (status = 'spam' AND created_at < ?)", t - KEEP.messages, t - KEEP.spam)] : []),
    ]);
    return true;
  } catch (err) {
    console.error("clean-up failed", err && err.message);
    return false;
  }
}

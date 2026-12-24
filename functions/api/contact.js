/* The message form of the contact page. No account needed.
   GET  /api/contact    { open, turnstile_site_key }: can the form take a message right now?
   POST /api/contact    { kind: "message",  name, email, message, topic, budget, turnstile, lang }
                        { kind: "quote",    name, contact, services, likes, budget, timing, message, turnstile, lang }
                        { kind: "feedback", rating, message, liked, name, contact, turnstile, lang }
   Answers 201 { ok, stored }. stored is false when the message could only be mailed (before migration 0005).
   How it works, and why it needs only one of database and mail, is told in _lib/contact.js. */
import { HttpError, json, readJson } from "../_lib/http.js";
import { verifyTurnstile } from "../_lib/turnstile.js";
import { readMessage, formState, admit, keep, mailOwner } from "../_lib/contact.js";
import { siteOrigin } from "../_lib/orders.js";
import { maybePrune } from "../_lib/retention.js";

export async function onRequestGet({ env, waitUntil }) {
  waitUntil(maybePrune(env));
  const { open } = await formState(env);
  return json({ ok: true, open, turnstile_site_key: open ? env.TURNSTILE_SITE_KEY : null });
}

export async function onRequestPost({ request, env, waitUntil }) {
  const body = await readJson(request, 64 * 1024);
  if (!(await formState(env)).open) throw new HttpError(503, "not_configured", "The form is not set up.");
  const m = readMessage(body);                                  // first, so that a mistake in a field does not use up the human check
  if (!body.turnstile) throw new HttpError(400, "turnstile_missing", "Complete the check first.");
  if (!(await verifyTurnstile(env, body.turnstile, request.headers.get("CF-Connecting-IP")))) throw new HttpError(400, "turnstile_failed", "The check failed.");

  const takeBack = await admit(env, request, m);
  const about = { country: (request.cf && request.cf.country) || null, origin: siteOrigin(request) };
  const id = await keep(env, m, about.country);
  if (id) {
    // it is safe: the answer does not wait for the mail. What the trap caught is kept as spam, without a mail
    if (!m.spam) waitUntil((async () => {
      if (await mailOwner(env, m, about)) await env.DB.prepare("UPDATE messages SET mailed = 1 WHERE id = ?").bind(id).run();
    })().catch((err) => console.error("a message was kept, but not mailed", err && err.message)));
  } else if (!(await mailOwner(env, m, about))) {
    await takeBack();                                           // it went nowhere, so it does not count
    throw new HttpError(503, "unavailable", "The message could not be taken.");
  }
  return json({ ok: true, stored: !!id }, 201);
}

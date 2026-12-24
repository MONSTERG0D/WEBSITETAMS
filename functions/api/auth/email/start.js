/* POST /api/auth/email/start  { email, turnstile, lang }
   Emails a 6-digit sign-in code. The code works for 10 minutes, once, and is stored only as a keyed hash.
   The answer is the same whether or not an account exists for the address, and whether or not it is blocked. */
import { HttpError, json, readJson } from "../../../_lib/http.js";
import {
  requireReady, cleanEmail, cleanLang, requestMeta, refuseTooManyFailures, logFailure, newCode, dropCode, codeWait, CODE_SECONDS,
} from "../../../_lib/auth.js";
import { verifyTurnstile } from "../../../_lib/turnstile.js";
import { sendMail, codeMail, mailsPerDay, CODE_SHARE } from "../../../_lib/mail.js";

export async function onRequestPost({ request, env }) {
  requireReady(env, "email");
  const body = await readJson(request);
  const email = cleanEmail(body.email);
  if (!email) throw new HttpError(400, "bad_email", "That email address does not look right.");
  const lang = cleanLang(body.lang);
  const meta = await requestMeta(request, env);

  if (!body.turnstile) throw new HttpError(400, "turnstile_missing", "Complete the check first.");
  await refuseTooManyFailures(env, meta);
  if (!(await verifyTurnstile(env, body.turnstile, meta.ip))) {
    await logFailure(env, meta, { method: "email", reason: "turnstile" });      // without the address: nobody has shown it is theirs
    throw new HttpError(400, "turnstile_failed", "The check failed.");
  }

  // a blocked account passes the same limits and gets the same friendly answer, but no email
  const user = await env.DB.prepare("SELECT id, status FROM users WHERE email = ?").bind(email).first();
  const blocked = !!user && user.status !== "active";
  const made = await newCode(env, meta, { email, userId: user ? user.id : null, silent: blocked, perDay: mailsPerDay(env, CODE_SHARE) });
  if (!made) throw new HttpError(429, "rate_limited", "Too many requests.", { retry_after: await codeWait(env, meta, email) });

  if (!blocked && !(await sendMail(env, { to: email, ...codeMail(lang, made.code) }))) {
    await dropCode(env, made);
    throw new HttpError(502, "email_failed", "The email could not be sent.");
  }
  return json({ ok: true, expires_in: CODE_SECONDS });
}

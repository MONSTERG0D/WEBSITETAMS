/* POST /api/auth/email/verify  { email, code, lang }
   Checks the emailed code and signs the person in. Five wrong tries retire the code. */
import { HttpError, json, readJson } from "../../../_lib/http.js";
import { signupNotice } from "../../../_lib/mail.js";
import { fromAnyone } from "../../../_lib/contact.js";
import {
  requireReady, cleanEmail, cleanLang, requestMeta, refuseTooManyFailures, logFailure, tryCode, findOrCreateUser, openSession, publicUser,
} from "../../../_lib/auth.js";

const REASON = { none: "no_code", wrong: "bad_code", worn: "too_many_attempts" };

export async function onRequestPost({ request, env, waitUntil }) {
  requireReady(env, "email");
  const body = await readJson(request);
  const email = cleanEmail(body.email);
  const code = typeof body.code === "string" ? body.code.replace(/\s+/g, "") : "";
  if (!email || !/^\d{6}$/.test(code)) throw new HttpError(400, "code_invalid", "That code is not right.");
  const lang = cleanLang(body.lang);
  const meta = await requestMeta(request, env);
  await refuseTooManyFailures(env, meta);

  const t = await tryCode(env, email, code);
  if (t.state !== "ok") {
    // without the address when no code is on its way to it: nobody has shown it is theirs
    await logFailure(env, meta, { email: t.state === "none" ? null : email, method: "email", reason: REASON[t.state] });
    if (t.state === "none") throw new HttpError(400, "code_invalid", "That code is not right.");
    throw new HttpError(400, t.left > 0 ? "code_invalid" : "too_many_attempts", "That code is not right.", { tries_left: t.left });
  }

  let found;
  try {
    found = await findOrCreateUser(env, { email, method: "email", lang });
  } catch (err) {
    if (err instanceof HttpError) await logFailure(env, meta, { email, method: "email", reason: err.code });
    throw err;
  }
  const setCookies = await openSession(request, env, { user: found.user, method: "email", event: found.created ? "signup" : "login", meta });
  if (found.created) waitUntil(fromAnyone(env, () => signupNotice(env, found.user, "email", meta))); // tell the owner, without making the visitor wait

  const res = json({ ok: true, user: publicUser(found.user), new_account: found.created });
  for (const c of setCookies) res.headers.append("Set-Cookie", c);
  return res;
}

/* POST /api/auth/logout                       ends this browser's session
   POST /api/auth/logout  { everywhere: true }  ends every session of this person, on every phone and computer */
import { json, readJson } from "../../_lib/http.js";
import { config, getSession, endSession, endEverySession, clearSessionCookies, requestMeta, eventStatement } from "../../_lib/auth.js";

export async function onRequestPost({ request, env }) {
  const c = config(env);
  const body = await readJson(request).catch(() => ({}));      // signing out never fails over a badly written request
  if (c.db && c.secret) {
    const session = await getSession(request, env);
    if (session) {
      const everywhere = body.everywhere === true, { user } = session;
      if (everywhere) await endEverySession(env, user.id); else await endSession(env, session.sessionId);
      await eventStatement(env, await requestMeta(request, env), { userId: user.id, email: user.email, method: session.method, event: "logout", reason: everywhere ? "everywhere" : null }).run();
    }
  }
  const res = json({ ok: true });
  for (const v of clearSessionCookies()) res.headers.append("Set-Cookie", v);
  return res;
}

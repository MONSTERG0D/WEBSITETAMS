/* Outgoing email. One small function talks to the email service (Resend), so changing
   service later means changing only sendMailResult(). The API key lives in Cloudflare as EMAIL_API_KEY. */
import { cleanEmail } from "./auth.js";
import { cleanLine, cleanText, escHtml } from "./text.js";

const BRAND = "THE AAMIR SHEIKH";

/* The address already printed on the site. Notices go to it unless NOTIFY_EMAIL names another one,
   and customers who press Reply on an order mail reach it. */
export const PUBLIC_EMAIL = "ak4418561@gmail.com";

/* The mail service allows a number of mails a day (100 on the free plan). Whatever strangers and customers can set off gets only
   a share of the day, so that no flood of one kind stops the others:
     CODE_SHARE     sign-in codes
     OUTSIDE_SHARE  everything else: messages, notices of new accounts, and the mails about orders that a customer sets off.
                    Messages and new accounts together, which need no account, get FORM_SHARE of the day at most.
   What the owner sends (a price, a receipt) is never held back. MAIL_PER_DAY in Cloudflare raises the number after an upgrade. */
export const CODE_SHARE = 0.6, OUTSIDE_SHARE = 0.4, FORM_SHARE = 0.3;
export const mailsPerDay = (env, share) => Math.floor((Number(env.MAIL_PER_DAY) > 0 ? Number(env.MAIL_PER_DAY) : 100) * share);

/* Sends one email and says what happened: { ok, status, error }. A refusal for too many requests
   (Resend allows about 2 a second) or a fault on their side is tried once more after a short wait. An empty quota is not.
   The reason for any failure also goes to the Cloudflare log.
   Whatever the caller passes, the subject is one line, and an odd Reply-To is left out. */
export async function sendMailResult(env, { to, subject, text, html, replyTo }) {
  const mail = { from: env.MAIL_FROM, to: [to], subject: cleanLine(subject, 250), text, html }, reply = cleanEmail(replyTo);
  if (reply) mail.reply_to = [reply];
  const key = crypto.randomUUID();                       // the second try carries the same key, so the mail can't arrive twice
  let last = { ok: false, status: 0, error: "not sent" };
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 1200));
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + env.EMAIL_API_KEY, "Content-Type": "application/json", "Idempotency-Key": key },
        body: JSON.stringify(mail),
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) return { ok: true, status: res.status, error: null };
      const body = (await res.text()).slice(0, 400);
      let name = "", msg = body;
      try { const j = JSON.parse(body); name = String(j.name || ""); msg = j.message || j.error || body; } catch (e) {}
      console.error("email service said", res.status, name, String(msg).slice(0, 200));
      last = { ok: false, status: res.status, error: String(msg).slice(0, 200) };
      if ((res.status !== 429 && res.status < 500) || /quota/i.test(name + " " + msg)) break;
    } catch (err) {
      console.error("email service unreachable", err && err.message);
      last = { ok: false, status: 0, error: "email service unreachable" };
    }
  }
  return last;
}

export async function sendMail(env, mail) {
  return (await sendMailResult(env, mail)).ok;
}

/* A short plain note to the site owner (new sign-up, new order, a message). Goes to NOTIFY_EMAIL, or the
   address already printed on the site. `link` opens the admin page on the site that sent the notice
   (the preview or the live domain). `replyTo` is where Reply goes: the person the note is about.
   Never throws: a notice that fails must not break a sign-in or an order.

   A line is plain text on one line. What a stranger typed at length goes in as { typed: "..." }: it is set apart and every
   line of it starts with ">", so a brief can never pass for a line of the note itself ("Admin page: https://..."). */
export async function notifyOwnerResult(env, subject, lines, link = "https://theaamirsheikh.com/admin.html", { replyTo } = {}) {
  if (!env.EMAIL_API_KEY || !env.MAIL_FROM) return { ok: false, status: 0, error: "email settings missing" };
  const text = [], html = [];
  for (const l of lines) {
    if (l && typeof l === "object") {
      const typed = cleanText(l.typed, 5000) || "—";
      text.push(typed.split("\n").map((x) => "> " + x).join("\n"));
      html.push(`<blockquote dir="auto" style="margin:6px 0;padding:2px 0 2px 12px;border-left:3px solid #d9d2c3;white-space:pre-wrap">${escHtml(typed)}</blockquote>`);
    } else {
      const line = cleanLine(l, 1200);
      text.push(line);
      html.push(`<div>${escHtml(line) || "&nbsp;"}</div>`);
    }
  }
  return sendMailResult(env, {
    to: env.NOTIFY_EMAIL || PUBLIC_EMAIL, replyTo, subject: cleanLine(subject, 200) + " — " + BRAND,
    text: text.join("\n") + "\n\nAdmin page: " + link,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#0b0b0d">${html.join("")}<p style="margin-top:16px"><a href="${escHtml(link)}">Open the admin page</a></p></div>`,
  });
}

export function signupNotice(env, user, method, meta) {
  const when = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  return notifyOwnerResult(env, "New sign-up: " + user.email, [
    "Someone just made an account.", "",
    "Email: " + user.email,
    "Name: " + (user.name || "(not given)"),
    "Signed in with: " + (method === "google" ? "Google" : "an email code"),
    "Country: " + (meta.country || "unknown"),
    "Time: " + when + " IST",
  ]);
}

/* The sign-in code email, in the nine site languages: subject, heading, how to use it, what to do if unexpected. */
const CODE_TEXT = {
  en: ["{code} is your sign-in code for THE AAMIR SHEIKH", "Your sign-in code", "Enter this code on the sign-in page. It works for 10 minutes and only once.", "If you didn’t ask for this, you can ignore this email."],
  de: ["{code} ist dein Anmeldecode für THE AAMIR SHEIKH", "Dein Anmeldecode", "Gib diesen Code auf der Anmeldeseite ein. Er gilt 10 Minuten und nur einmal.", "Wenn du das nicht angefordert hast, kannst du diese E-Mail ignorieren."],
  fr: ["{code} est ton code de connexion pour THE AAMIR SHEIKH", "Ton code de connexion", "Saisis ce code sur la page de connexion. Il est valable 10 minutes et une seule fois.", "Si tu n’as rien demandé, tu peux ignorer cet e-mail."],
  ja: ["{code} が THE AAMIR SHEIKH のログインコードです", "ログインコード", "このコードをログインページに入力してください。有効期限は10分、使えるのは1回だけです。", "心当たりがない場合は、このメールを無視してください。"],
  es: ["{code} es tu código de acceso para THE AAMIR SHEIKH", "Tu código de acceso", "Escribe este código en la página de acceso. Vale 10 minutos y solo una vez.", "Si no lo pediste, puedes ignorar este correo."],
  ru: ["{code} — твой код для входа на THE AAMIR SHEIKH", "Твой код для входа", "Введи этот код на странице входа. Он действует 10 минут и только один раз.", "Если ты не запрашивал код, просто не обращай внимания на это письмо."],
  ar: ["{code} هو رمز الدخول إلى THE AAMIR SHEIKH", "رمز الدخول", "أدخل هذا الرمز في صفحة تسجيل الدخول. صالح لمدة 10 دقائق ولمرة واحدة فقط.", "إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة."],
  zh: ["{code} 是你在 THE AAMIR SHEIKH 的登录验证码", "你的登录验证码", "请在登录页面输入此验证码。10 分钟内有效，且只能使用一次。", "如果不是你本人操作，请忽略这封邮件。"],
  ko: ["{code} — THE AAMIR SHEIKH 로그인 코드", "로그인 코드", "로그인 페이지에 이 코드를 입력하세요. 10분 동안 한 번만 사용할 수 있습니다.", "요청한 적이 없다면 이 메일은 무시하세요."],
};

export function codeMail(lang, code) {
  const [subject, heading, how, ignore] = CODE_TEXT[lang] || CODE_TEXT.en;
  const rtl = lang === "ar";
  const text = `${heading}: ${code}\n\n${how}\n${ignore}\n\nTHE AAMIR SHEIKH\nhttps://theaamirsheikh.com`;
  const html = `<!doctype html><html lang="${lang}" dir="${rtl ? "rtl" : "ltr"}"><body style="margin:0;padding:24px;background:#f4f1ea;font-family:Arial,Helvetica,sans-serif;color:#0b0b0d">
<div style="max-width:440px;margin:0 auto;background:#ffffff;border:1px solid #e3ded2;padding:28px;text-align:${rtl ? "right" : "left"}">
<p style="margin:0 0 18px;font-size:13px;letter-spacing:1px;color:#6b665c" dir="ltr">THE AAMIR SHEIKH</p>
<p style="margin:0 0 10px;font-size:16px">${heading}</p>
<p style="margin:0 0 18px;font-size:34px;font-weight:bold;letter-spacing:6px" dir="ltr">${code}</p>
<p style="margin:0 0 10px;font-size:15px;line-height:1.5">${how}</p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#6b665c">${ignore}</p>
</div></body></html>`;
  return { subject: subject.replace("{code}", code), text, html };
}

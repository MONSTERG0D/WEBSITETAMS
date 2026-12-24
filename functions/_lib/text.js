/* What people type, made safe to keep, to mail and to show. Used by every route that takes words from a visitor. */

/* Characters nobody types on purpose: control codes, and the marks that turn the direction of writing round (they can make
   one address read like another). The joiners that Hindi, Arabic and emoji need are left alone. */
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const HALF = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;   // half an emoji

/* Cuts a text to `max` characters without cutting an emoji in two. */
const cut = (s, max) => (s.length > max ? s.slice(0, max).replace(/[\ud800-\udbff]$/, "") : s);

/* Several lines, as in a brief or a message. Every kind of line break becomes \n. Anything that is not text becomes "". */
export function cleanText(v, max) {
  if (typeof v !== "string") return "";
  return cut(v.replace(/\r\n?|[\u0085\u2028\u2029]/g, "\n").replace(CONTROL, "").replace(HALF, "").trim(), max);
}

/* One line, as in a name, a title or a subject. A line break in one of these could pass for a new line of a mail. */
export function cleanLine(v, max) {
  if (typeof v !== "string") return "";
  return cut(v.replace(/[\s\u0085]+/g, " ").replace(CONTROL, "").replace(HALF, "").replace(/ {2,}/g, " ").trim(), max).trim();
}

/* A short list of short lines, without empty ones and doubles. */
export function cleanList(v, count, max) {
  return [...new Set((Array.isArray(v) ? v : []).map((s) => cleanLine(s, max)).filter(Boolean))].slice(0, count);
}

/* 7 to 15 digits, with + spaces dashes dots or brackets around them. Answers the number as typed, or null. */
export function phoneNumber(v) {
  const s = cleanLine(v, 40), digits = s.replace(/\D/g, "").length;
  return /^\+?[0-9 ()\-.]+$/.test(s) && digits >= 7 && digits <= 15 ? s : null;
}

export const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

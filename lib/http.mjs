import { readToken, signToken } from './crypto.mjs';
import { find, status, expiry } from './codes.mjs';

const BASE = { 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' };
export const reply = (body, status = 200, headers = {}) => new Response(body, { status, headers: { ...BASE, ...headers } });
export const json = (data, status = 200, headers = {}) => reply(JSON.stringify(data), status, { 'content-type': 'application/json; charset=utf-8', ...headers });
export const redirect = (to) => reply(null, 302, { location: to });

export function secret() {
  const s = process.env.SITE_SECRET;
  return s && s.length >= 32 ? s : null;
}
export const noSecret = () => json({ error: 'الموقع غير مُعدّ: أضف SITE_SECRET في إعدادات Netlify ثم أعد النشر.' }, 503);

const cookies = (req) => Object.fromEntries((req.headers.get('cookie') || '').split(/;\s*/).map((p) => {
  const i = p.indexOf('=');
  return [p.slice(0, i), p.slice(i + 1)];
}));
export const setCookie = (name, value, seconds, site = 'Lax') => `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=${site}; Max-Age=${Math.max(0, Math.floor(seconds))}`;

const ADMIN_HOURS = 12;
export const adminCookie = (sec) => setCookie('saq1_admin', signToken(sec, 'admin', { exp: Date.now() + ADMIN_HOURS * 3600e3 }), ADMIN_HOURS * 3600, 'Strict');
export function isAdmin(req, sec) {
  const t = readToken(sec, 'admin', cookies(req).saq1_admin);
  return !!t && t.exp > Date.now();
}

export const userCookie = (sec, c) => setCookie('saq1', signToken(sec, 'user', { code: c.code, id: c.id }), (expiry(c) - Date.now()) / 1000);
/** نراجع codes.json في كل طلب، فالإيقاف وتعديل الساعات يسريان فورًا. */
export async function subscriber(req, sec) {
  const t = readToken(sec, 'user', cookies(req).saq1);
  if (!t) return null;
  const c = await find(t.code);
  return c && c.id === t.id && status(c) === 'active' ? c : null;
}

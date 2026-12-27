import { hkdfSync, createCipheriv, createDecipheriv, createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** مفتاح مستقل لكل استخدام، كلها مشتقة من SITE_SECRET. */
const key = (secret, use) => Buffer.from(hkdfSync('sha256', secret, 'saq1', use, 32));

export function seal(secret, name, data) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(secret, 'vault'), iv);
  c.setAAD(Buffer.from(name));
  const body = Buffer.concat([c.update(data), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}

export function open(secret, name, blob) {
  const d = createDecipheriv('aes-256-gcm', key(secret, 'vault'), blob.subarray(0, 12));
  d.setAAD(Buffer.from(name));
  d.setAuthTag(blob.subarray(12, 28));
  return Buffer.concat([d.update(blob.subarray(28)), d.final()]);
}

const mac = (secret, use, text) => createHmac('sha256', key(secret, use)).update(text).digest('base64url');

export function signToken(secret, use, payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${body}.${mac(secret, use, body)}`;
}

export function readToken(secret, use, token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig || !same(sig, mac(secret, use, body))) return null;
  try { return JSON.parse(Buffer.from(body, 'base64url')); } catch { return null; }
}

/** مقارنة ثابتة الزمن. */
export function same(a, b) {
  const h = (x) => createHash('sha256').update(String(x)).digest();
  return timingSafeEqual(h(a), h(b));
}

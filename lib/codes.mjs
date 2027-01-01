import { getStore } from '@netlify/blobs';
import { randomInt } from 'node:crypto';

const KEY = 'codes.json';
const HOUR = 3600e3;
export const MAX_HOURS = 24 * 366 * 2;
const store = () => getStore({ name: 'subscriptions', consistency: 'strong' });

/** يقبل الأرقام العربية والمسافات والشرطات والأحرف الصغيرة. */
export const normalize = (s) => String(s ?? '')
  .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660)
  .replace(/[\s-]/g, '').toUpperCase();

export const generate = () => {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // بدون الأحرف المتشابهة
  return Array.from({ length: 8 }, () => abc[randomInt(abc.length)]).join('');
};

export const validHours = (h) => typeof h === 'number' && Number.isFinite(h) && h > 0 && h <= MAX_HOURS;

/** المدة تبدأ من أول دخول. */
export const expiry = (c) => (c.activatedAt ? Date.parse(c.activatedAt) + c.hours * HOUR : null);

export function status(c, now = Date.now()) {
  if (c.disabled) return 'disabled';
  const e = expiry(c);
  if (e === null) return 'new';
  return e > now ? 'active' : 'expired';
}

export async function list() {
  return (await store().get(KEY, { type: 'json' }))?.codes ?? [];
}

export async function find(code) {
  return (await list()).find((c) => c.code === code) ?? null;
}

/**
 * تعديل آمن: لو كتب طلب ثانٍ في نفس اللحظة نعيد المحاولة بدل ما نمسح تعديله.
 * fn ترجع undefined إذا ما فيه شيء يُحفظ.
 */
export async function update(fn) {
  const s = store();
  for (let i = 0; i < 8; i++) {
    const cur = await s.getWithMetadata(KEY, { type: 'json' });
    const codes = cur?.data?.codes ?? [];
    const result = fn(codes);
    if (result === undefined) return undefined;
    const { modified } = await s.setJSON(KEY, { codes }, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (modified) return result;
    await new Promise((r) => setTimeout(r, 30 + Math.random() * 120));
  }
  throw new Error('codes.json is busy');
}

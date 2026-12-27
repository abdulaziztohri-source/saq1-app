import { getStore } from '@netlify/blobs';

/** الملفات الكبيرة ترفعها من لوحة التحكم على أجزاء، وتُحفظ في تخزين Netlify. */
export const PART = 3 * 1024 * 1024;
export const NAMES = ['identity', 'solutions-433', 'solutions-4231', 'ten-men',
  ...[1, 2, 3, 4, 5, 6, 7].map((n) => `session-${n}`), ...[1, 2, 3, 4].map((n) => `library-${n}`), ...[1, 2, 3, 4, 5, 6].map((n) => `x-${n}`)];
const store = () => getStore({ name: 'videos', consistency: 'strong' });

export const meta = (name) => store().get(`${name}/meta.json`, { type: 'json' });
export const savePart = (name, upload, i, data) => store().set(`${name}/${upload}/${i}`, data);
export async function readPart(name, m, i) {
  const b = await store().get(`${name}/${m.upload}/${i}`, { type: 'arrayBuffer' });
  return b && Buffer.from(b);
}
export async function uploaded() {
  const { blobs } = await store().list();
  return new Set(blobs.filter((b) => b.key.endsWith('/meta.json')).map((b) => b.key.split('/')[0]));
}
export async function finish(name, upload, size) {
  const s = store();
  const parts = Math.ceil(size / PART);
  const { blobs } = await s.list({ prefix: `${name}/` });
  const have = new Set(blobs.map((b) => b.key));
  for (let i = 0; i < parts; i++) if (!have.has(`${name}/${upload}/${i}`)) return false;
  await s.setJSON(`${name}/meta.json`, { upload, size });
  await Promise.all([...have].filter((k) => k !== `${name}/meta.json` && !k.startsWith(`${name}/${upload}/`)).map((k) => s.delete(k)));
  return true;
}

/** يرجع [بداية، نهاية] أو null بدون Range، أو false إذا النطاق خطأ. */
export function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? +m[1] : Math.max(0, size - +m[2]);
  const end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  return start <= end && start < size ? [start, end] : false;
}

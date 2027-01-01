import { randomUUID } from 'node:crypto';
import { secret, noSecret, json, isAdmin, setCookie } from '../../lib/http.mjs';
import { list, update, normalize, generate, validHours, status, expiry } from '../../lib/codes.mjs';
import { meta, NAMES, PART, savePart, finish, uploaded } from '../../lib/videos.mjs';
import { dropIdentity } from '../../lib/identity.mjs';
import { hasVault } from '../../lib/vault.mjs';

const view = (c) => ({ ...c, status: status(c), expiresAt: expiry(c) });
const clean = (s) => String(s ?? '').trim().slice(0, 80);

export default async (req) => {
  const sec = secret();
  if (!sec) return noSecret();
  if (!isAdmin(req, sec)) return json({ error: 'سجّل دخول المدرب أولًا' }, 401);
  const url = new URL(req.url);
  const what = url.pathname.slice('/api/admin/'.length);
  const m = req.method;

  if (what === 'logout' && m === 'POST') return json({ ok: true }, 200, { 'set-cookie': setCookie('saq1_admin', '', 0, 'Strict') });

  if (what === 'codes') {
    if (m === 'GET') return json({ codes: (await list()).map(view) });
    const b = await req.json().catch(() => null);
    if (!b) return json({ error: 'طلب غير صالح' }, 400);

    if (m === 'POST') {
      const code = b.code ? normalize(b.code) : generate();
      if (!/^[A-Z0-9]{6,24}$/.test(code)) return json({ error: 'الكود من 6 إلى 24 خانة: أحرف إنجليزية وأرقام فقط' }, 400);
      if (!validHours(b.hours)) return json({ error: 'اكتب عدد ساعات صحيح' }, 400);
      const c = { id: randomUUID(), code, name: clean(b.name), hours: b.hours, createdAt: new Date().toISOString(), activatedAt: null, disabled: false };
      const ok = await update((codes) => (codes.some((x) => x.code === code) ? undefined : (codes.unshift(c), true)));
      return ok ? json({ code: view(c) }, 201) : json({ error: 'هذا الكود موجود من قبل' }, 409);
    }
    if (m === 'PATCH') {
      if ('hours' in b && !validHours(b.hours)) return json({ error: 'اكتب عدد ساعات صحيح' }, 400);
      const c = await update((codes) => {
        const x = codes.find((y) => y.id === b.id);
        if (!x) return undefined;
        if ('hours' in b) x.hours = b.hours;
        if ('disabled' in b) x.disabled = b.disabled === true;
        if (b.reset === true) x.activatedAt = null;
        return x;
      });
      return c ? json({ code: view(c) }) : json({ error: 'الكود غير موجود' }, 404);
    }
    if (m === 'DELETE') {
      const ok = await update((codes) => {
        const i = codes.findIndex((x) => x.id === b.id);
        return i < 0 ? undefined : (codes.splice(i, 1), true);
      });
      if (ok) await dropIdentity(b.id);
      return ok ? json({ ok }) : json({ error: 'الكود غير موجود' }, 404);
    }
  }

  if (what === 'videos') {
    if (m === 'GET') {
      const up = await uploaded();
      return json({ part: PART, videos: await Promise.all(NAMES.map(async (name) => ({ name, ready: up.has(name) || hasVault(`v/${name}.mp4`), size: up.has(name) ? (await meta(name))?.size : undefined }))) });
    }
    const q = url.searchParams;
    const name = q.get('name');
    const upload = q.get('upload');
    if (!NAMES.includes(name) || !/^[a-z0-9-]{8,40}$/.test(upload ?? '')) return json({ error: 'اسم الفيديو غير معروف' }, 400);
    if (m === 'PUT') {
      const i = Number(q.get('i'));
      const data = await req.arrayBuffer();
      if (!Number.isInteger(i) || i < 0 || i > 200 || !data.byteLength || data.byteLength > PART) return json({ error: 'جزء غير صالح' }, 400);
      await savePart(name, upload, i, data);
      return json({ ok: true });
    }
    if (m === 'POST') {
      const size = Number(q.get('size'));
      if (!Number.isInteger(size) || size <= 0) return json({ error: 'حجم غير صالح' }, 400);
      return (await finish(name, upload, size)) ? json({ ok: true }) : json({ error: 'الرفع ناقص، أعد المحاولة' }, 409);
    }
  }
  return json({ error: 'غير موجود' }, 404);
};

export const config = { path: ['/api/admin/codes', '/api/admin/videos', '/api/admin/logout'] };

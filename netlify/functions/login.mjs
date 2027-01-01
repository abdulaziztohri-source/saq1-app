import { secret, noSecret, json, adminCookie, userCookie } from '../../lib/http.mjs';
import { same } from '../../lib/crypto.mjs';
import { hasVault, readVault } from '../../lib/vault.mjs';
import { normalize, update, status, expiry } from '../../lib/codes.mjs';

export default async (req) => {
  const sec = secret();
  if (!sec) return noSecret();
  if (req.method !== 'POST') return json({ error: 'طريقة غير مسموحة' }, 405);
  const body = await req.json().catch(() => null);

  if (new URL(req.url).pathname === '/api/admin/login') {
    const given = String(body?.password ?? '').trim();
    // كلمة سر المدرب محفوظة مشفّرة في vault، و SITE_SECRET يعمل كمفتاح احتياطي
    const easy = hasVault('admin.txt') ? normalize(readVault(sec, 'admin.txt')) : '';
    if (!same(given, sec) && !(easy && same(normalize(given), easy))) return json({ error: 'كلمة السر غير صحيحة' }, 401);
    return json({ ok: true }, 200, { 'set-cookie': adminCookie(sec) });
  }

  const code = normalize(body?.code);
  if (!code) return json({ error: 'اكتب الكود أولًا' }, 400);
  let found = null;
  await update((codes) => {
    found = codes.find((c) => c.code === code) ?? null;
    if (!found || status(found) !== 'new') return undefined;
    found.activatedAt = new Date().toISOString(); // أول دخول: يبدأ العدّ
    return true;
  });
  const st = found && status(found);
  if (st === 'expired') return json({ error: 'انتهت مدة هذا الكود. تواصل مع المدرب للتجديد.' }, 403);
  if (st !== 'active') return json({ error: 'الكود غير صحيح أو موقوف' }, 401);
  return json({ ok: true, expiresAt: expiry(found) }, 200, { 'set-cookie': userCookie(sec, found) });
};

export const config = {
  path: ['/api/login', '/api/admin/login'],
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 15 },
};

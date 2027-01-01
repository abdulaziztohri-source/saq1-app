import { secret, noSecret, json, reply, redirect, subscriber, isAdmin, setCookie } from '../../lib/http.mjs';
import { expiry } from '../../lib/codes.mjs';
import { hasVault, readVault } from '../../lib/vault.mjs';
import { NAMES, PART, meta, readPart, uploaded, parseRange } from '../../lib/videos.mjs';
import { compose } from '../../lib/bar.mjs';
import { readIdentity, saveIdentity, MAX, readNotes, saveNotes, MAX_NOTES, readSessions, saveSessions, MAX_SESSIONS, readDrawings, saveDrawings, MAX_DRAWINGS, readJob } from '../../lib/identity.mjs';

const PAGES = ['home', 'coach', 'tasks', 'plans', 'drills', 'draw', 'session', 'identity'];
const SAVED = {
  'api/identity': [readIdentity, saveIdentity, MAX],
  'api/notes': [readNotes, saveNotes, MAX_NOTES],
  'api/sessions': [readSessions, saveSessions, MAX_SESSIONS],
  'api/drawings': [readDrawings, saveDrawings, MAX_DRAWINGS],
};

async function video(req, sec, name) {
  const m = await meta(name);
  const key = `v/${name}.mp4`;
  if (!m && !hasVault(key)) return json({ error: 'الفيديو لم يُرفع بعد' }, 404);
  const local = m ? null : readVault(sec, key);
  const size = m ? m.size : local.length;
  const part = async (i) => (m ? readPart(name, m, i) : local.subarray(i * PART, (i + 1) * PART));
  const head = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes' };
  const r = parseRange(req.headers.get('range'), size);
  if (r === false) return reply(null, 416, { 'content-range': `bytes */${size}` });
  if (r) {
    // نرسل جزءًا واحدًا كحد أقصى، والمشغّل يطلب الباقي بنفسه
    const i = Math.floor(r[0] / PART);
    const end = Math.min(r[1], (i + 1) * PART - 1);
    const data = await part(i);
    if (!data) return json({ error: 'الفيديو ناقص' }, 404);
    const cut = data.subarray(r[0] - i * PART, end + 1 - i * PART);
    return reply(cut, 206, { ...head, 'content-range': `bytes ${r[0]}-${end}/${size}`, 'content-length': String(cut.length) });
  }
  let i = 0;
  return reply(new ReadableStream({
    async pull(c) {
      if (i * PART >= size) return c.close();
      const data = await part(i++);
      if (data) c.enqueue(new Uint8Array(data)); else c.error(new Error('missing part'));
    },
  }), 200, head);
}

export default async (req) => {
  const sec = secret();
  if (!sec) return noSecret();
  const path = new URL(req.url).pathname.replace(/^\/app\/?/, '').replace(/\/$/, '');

  if (path === 'logout') return reply(null, 302, { location: '/', 'set-cookie': setCookie('saq1', '', 0) });

  const sub = await subscriber(req, sec);
  const admin = !sub && isAdmin(req, sec);
  // كل ما بعد هذا السطر لا يُقرأ إلا بكود صالح
  if (!sub && !admin) return PAGES.includes(path) || !path ? redirect('/?locked=1') : json({ error: 'يلزم كود صالح' }, 401);
  if (Object.hasOwn(SAVED, path)) {
    // هوية كل مشترك وتعديلاته وحصصه محفوظة برقم كوده، ولا يصل إليها غيره
    const [read, write, max] = SAVED[path];
    const owner = sub ? sub.id : 'admin';
    if (req.method === 'GET') return json({ data: await read(owner) });
    if (req.method !== 'PUT' || !/^application\/json/.test(req.headers.get('content-type') ?? '')) return json({ error: 'طريقة غير مسموحة' }, 405);
    const text = await req.text();
    if (text.length > max) return json({ error: 'المحتوى أكبر من المسموح' }, 413);
    let data = null;
    try { data = JSON.parse(text); } catch { /* يُرفض تحت */ }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'طلب غير صالح' }, 400);
    await write(owner, data);
    return json({ ok: true });
  }
  if (path === 'api/draw' && req.method === 'GET') {
    // نتيجة طلب الرسم: يقرؤها صاحب الطلب فقط
    const job = await readJob(sub ? sub.id : 'admin');
    return json({ data: job && job.job === new URL(req.url).searchParams.get('job') ? job : null });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return json({ error: 'طريقة غير مسموحة' }, 405);

  if (!path) return redirect('/app/home');
  if (PAGES.includes(path)) {
    const up = await uploaded();
    const missing = path === 'coach' ? NAMES.filter((n) => !up.has(n) && !hasVault(`v/${n}.mp4`)) : [];
    const left = sub ? expiry(sub) - Date.now() : null;
    const html = readVault(sec, `${path}.html`).toString('utf8');
    return reply(compose(html, path, left, missing, sub?.name), 200, { 'content-type': 'text/html; charset=utf-8' });
  }
  const v = /^v\/([a-z0-9-]+)\.(mp4|jpg)$/.exec(path);
  if (v && NAMES.includes(v[1])) {
    if (v[2] === 'mp4') return video(req, sec, v[1]);
    return reply(readVault(sec, path), 200, { 'content-type': 'image/jpeg' });
  }
  return json({ error: 'غير موجود' }, 404);
};

export const config = { path: ['/app', '/app/*'] };

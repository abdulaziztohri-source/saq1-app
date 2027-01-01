import { secret, noSecret, json, subscriber, isAdmin } from '../../lib/http.mjs';
import { readVault } from '../../lib/vault.mjs';
import { readJob, saveJob } from '../../lib/identity.mjs';
import { generate, MAX_TEXT } from '../../lib/draw.mjs';
import { KIND } from '../../lib/board.mjs';
import { asker, ready } from '../../lib/ask.mjs';

/** حد يومي لكل كود حتى لا يستهلك أحد رصيد الموقع. يتغير من إعدادات Netlify */
const DAILY = () => Math.max(1, Number(process.env.DRAW_DAILY) || 15);
const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

/** تعمل في الخلفية: المتصفح يرسل الطلب، ثم يسأل /app/api/draw عن النتيجة. */
export default async (req) => {
  const sec = secret();
  if (!sec) return noSecret();
  const sub = await subscriber(req, sec), admin = !sub && isAdmin(req, sec);
  if (!sub && !admin) return json({ error: 'يلزم كود صالح' }, 401);
  if (req.method !== 'POST' || !/^application\/json/.test(req.headers.get('content-type') ?? '')) return json({ error: 'طريقة غير مسموحة' }, 405);
  const body = await req.text();
  let q = null;
  try { q = body.length < 60000 ? JSON.parse(body) : null; } catch { /* يُرفض تحت */ }
  const job = str(q?.job, 40);
  if (!/^[a-z0-9]{6,40}$/.test(job)) return json({ error: 'طلب غير صالح' }, 400);
  const owner = sub ? sub.id : 'admin', day = new Date().toISOString().slice(0, 10), old = await readJob(owner);
  if (old?.job === job) return json({ ok: true }, 202); // نفس الطلب وصل مرتين
  const used = old?.day === day ? old.used : 0, put = (o) => saveJob(owner, { job, day, used: used + 1, at: Date.now(), ...o });
  const inp = { kind: q.kind, form: str(q.form, 12), text: str(q.text, MAX_TEXT) };
  if (!KIND[inp.kind] || inp.text.length < 10) { await put({ used, st: 'bad' }); return json({ error: 'طلب غير صالح' }, 400); }
  if (q.prev && typeof q.prev === 'object' && str(q.fix, 800)) { inp.prev = q.prev; inp.fix = str(q.fix, 800); }
  if (!ready()) { await put({ used, st: 'off' }); return json({ ok: true }, 202); }
  if (sub && used >= DAILY()) { await put({ used, st: 'limit', max: DAILY() }); return json({ ok: true }, 202); }
  await put({ st: 'work', step: 'draw' });
  try {
    const r = await generate(asker(), inp, JSON.parse(readVault(sec, 'shapes.json').toString('utf8')), (step) => put({ st: 'work', step }));
    await put({ st: 'done', ...r });
  } catch (e) {
    console.error('draw', e?.status ?? '', e?.message);
    // طلب لم ينجح لا يُحسب على المشترك
    await put({ used, st: 'fail', why: e?.status === 429 || e?.status === 402 ? 'busy' : e?.status === 401 ? 'off' : '' });
  }
  return json({ ok: true }, 202);
};

export const config = { path: ['/draw/run'], background: true };

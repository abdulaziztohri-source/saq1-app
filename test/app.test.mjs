import test, { before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import http from 'node:http';
import { seal, open } from '../lib/crypto.mjs';
import { CASES } from './draw.cases.mjs';

// خزنة وهمية بسر وهمي، فالاختبار ما يحتاج السر الحقيقي
const SECRET = 'test-secret-test-secret-test-secret!';
process.env.SITE_SECRET = SECRET;
const root = mkdtempSync(join(tmpdir(), 'vault-'));
mkdirSync(join(root, 'vault'));
for (const [n, d] of [['home.html', gzipSync('<head></head><body><i><!--hi--></i></body>')], ['coach.html', gzipSync('<body>COACH</body>')], ['tasks.html', gzipSync('<body>TASKS-SECRET</body>')], ['shapes.json', Buffer.from('{"S":{},"U":{}}')], ['admin.txt', Buffer.from('coach-1234\n')], ['v/ten-men.mp4', Buffer.from('0123456789')]]) writeFileSync(join(root, 'vault', `${n.replaceAll('/', '__')}.enc`), seal(SECRET, n, d));
process.chdir(root);

let S, admin;
const req = (p, o = {}) => fetch(S.base + p, { redirect: 'manual', ...o });
const send = (p, method, body, cookie = '') => req(p, { method, headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
const jar = (r) => r.headers.getSetCookie()[0].split(';')[0];
const make = async (o) => (await (await send('/api/admin/codes', 'POST', o, admin)).json()).code;

before(async () => {
  const { start } = await import('./server.mjs');
  S = await start();
  admin = jar(await send('/api/admin/login', 'POST', { password: SECRET }));
});
after(() => S.stop());

test('بدون كود: لا صفحات ولا فيديو ولا أكواد', async () => {
  for (const p of ['/app/home', '/app/session', '/app/tasks', '/app/coach', '/app/plans', '/app/v/ten-men.mp4', '/app/anything']) {
    for (const cookie of ['', 'saq1=abc.def', 'saq1_admin=e30.x']) {
      const r = await req(p, { headers: { cookie } });
      assert.ok([302, 401].includes(r.status), p);
      assert.doesNotMatch(await r.text(), /SECRET|COACH|0123/);
    }
  }
  assert.equal((await req('/api/admin/codes')).status, 401);
  assert.equal((await send('/api/admin/login', 'POST', { password: 'no' })).status, 401);
  assert.equal((await send('/api/login', 'POST', { code: 'WRONG123' })).status, 401);
});

test('كلمة سر المدرب السهلة', async () => {
  for (const password of ['coach-1234', ' Coach ١٢٣٤ ', SECRET]) assert.equal((await send('/api/admin/login', 'POST', { password })).status, 200);
  for (const password of ['', 'coach-1235', null]) assert.equal((await send('/api/admin/login', 'POST', { password })).status, 401);
});

test('المدة تبدأ من أول دخول وتنتهي في وقتها', async () => {
  const c = await make({ hours: 2, code: 'abc-1234' });
  assert.equal(c.code, 'ABC1234'); assert.equal(c.status, 'new');
  const r = await send('/api/login', 'POST', { code: ' abc ١٢٣٤ ' });
  assert.equal(r.status, 200);
  const cookie = jar(r);
  assert.match(await (await req('/app/tasks', { headers: { cookie } })).text(), /TASKS-SECRET/);
  assert.equal((await req('/api/admin/codes', { headers: { cookie } })).status, 401);
  const first = (await r.json()).expiresAt;
  assert.equal((await (await send('/api/login', 'POST', { code: 'ABC1234' })).json()).expiresAt, first);
  const now = Date.now();
  mock.timers.enable({ apis: ['Date'], now: now + 1.9 * 3600e3 });
  assert.equal((await req('/app/tasks', { headers: { cookie } })).status, 200);
  mock.timers.setTime(now + 2.01 * 3600e3);
  assert.equal((await req('/app/tasks', { headers: { cookie } })).status, 302);
  assert.equal((await send('/api/login', 'POST', { code: 'ABC1234' })).status, 403);
  mock.timers.reset();
});

test('الإيقاف والحذف يسريان فورًا', async () => {
  const c = await make({ hours: 5 });
  const cookie = jar(await send('/api/login', 'POST', { code: c.code }));
  const st = async () => (await req('/app/coach', { headers: { cookie } })).status;
  assert.equal(await st(), 200);
  await send('/api/admin/codes', 'PATCH', { id: c.id, disabled: true }, admin); assert.equal(await st(), 302);
  await send('/api/admin/codes', 'PATCH', { id: c.id, disabled: false }, admin); assert.equal(await st(), 200);
  await send('/api/admin/codes', 'DELETE', { id: c.id }, admin); assert.equal(await st(), 302);
  await make({ hours: 5, code: c.code }); // نفس الكود من جديد لا يحيي الدخول القديم
  assert.equal(await st(), 302);
});

test('مدخلات خاطئة وتكرار', async () => {
  for (const hours of [0, -1, '5', null, 1e9]) assert.equal((await send('/api/admin/codes', 'POST', { hours }, admin)).status, 400);
  await make({ hours: 1, code: 'DUPDUP' });
  assert.equal((await send('/api/admin/codes', 'POST', { hours: 1, code: 'dupdup' }, admin)).status, 409);
});

test('إنشاء متزامن لا يضيع أي كود', async () => {
  const made = await Promise.all([1, 2, 3, 4].map((h) => make({ hours: h })));
  const { codes } = await (await req('/api/admin/codes', { headers: { cookie: admin } })).json();
  for (const m of made) assert.ok(codes.some((c) => c.id === m.id));
});

test('الفيديو: نطاقات ورفع على أجزاء', async () => {
  const get = (n, range) => req(`/app/v/${n}.mp4`, { headers: { cookie: admin, ...(range && { range }) } });
  let r = await get('ten-men', 'bytes=2-4');
  assert.equal(r.status, 206); assert.equal(r.headers.get('content-range'), 'bytes 2-4/10'); assert.equal(await r.text(), '234');
  assert.equal((await get('ten-men', 'bytes=50-')).status, 416);
  assert.equal(await (await get('ten-men')).text(), '0123456789');
  assert.equal((await get('session-1')).status, 404);
  const P = 3 * 1024 * 1024, data = Buffer.alloc(P + 100, 7); data[P] = 9;
  const put = (i, d) => req(`/api/admin/videos?name=session-1&upload=upload-01&i=${i}`, { method: 'PUT', headers: { cookie: admin }, body: d });
  await put(0, data.subarray(0, P));
  const done = () => req(`/api/admin/videos?name=session-1&upload=upload-01&size=${data.length}`, { method: 'POST', headers: { cookie: admin } });
  assert.equal((await done()).status, 409);
  await put(1, data.subarray(P)); assert.equal((await done()).status, 200);
  r = await get('session-1', 'bytes=0-'); assert.equal(r.headers.get('content-range'), `bytes 0-${P - 1}/${data.length}`);
  r = await get('session-1', `bytes=${P}-`); assert.equal(Buffer.from(await r.arrayBuffer())[0], 9);
  assert.ok(Buffer.from(await (await get('session-1')).arrayBuffer()).equals(data));
  const v = (await (await req('/api/admin/videos', { headers: { cookie: admin } })).json()).videos;
  assert.equal(v.find((x) => x.name === 'session-1').size, data.length); assert.equal(v.find((x) => x.name === 'session-2').ready, false);
});

test('هوية الفريق: لكل كود هويته', async () => {
  assert.equal((await send('/app/api/identity', 'PUT', { v: 1 })).status, 401);
  const a = await make({ hours: 5, code: 'TEAMAAA1' }); await make({ hours: 5, code: 'TEAMBBB1' });
  const ca = jar(await send('/api/login', 'POST', { code: 'TEAMAAA1' })), cb = jar(await send('/api/login', 'POST', { code: 'TEAMBBB1' }));
  const read = async (c) => (await (await req('/app/api/identity', { headers: { cookie: c } })).json()).data;
  assert.equal(await read(ca), null);
  assert.equal((await send('/app/api/identity', 'PUT', { v: 1, team: 'أ' }, ca)).status, 200);
  assert.equal((await read(ca)).team, 'أ'); assert.equal(await read(cb), null); assert.equal(await read(admin), null);
  assert.equal((await send('/app/api/identity', 'PUT', [1], ca)).status, 400);
  assert.equal((await send('/app/api/identity', 'PUT', { t: 'x'.repeat(70000) }, ca)).status, 413);
  await send('/api/admin/codes', 'DELETE', { id: a.id }, admin);
  assert.equal((await req('/app/api/identity', { headers: { cookie: ca } })).status, 401);
});

test('تعديلات المدرب على الخطط: لكل كود تعديلاته', async () => {
  assert.equal((await send('/app/api/notes', 'PUT', { v: 1, f: {} })).status, 401);
  const a = await make({ hours: 5, code: 'NOTEAAA1' }); await make({ hours: 5, code: 'NOTEBBB1' });
  const ca = jar(await send('/api/login', 'POST', { code: 'NOTEAAA1' })), cb = jar(await send('/api/login', 'POST', { code: 'NOTEBBB1' }));
  const read = async (p, c) => (await (await req(`/app/api/${p}`, { headers: { cookie: c } })).json()).data;
  assert.equal(await read('notes', ca), null);
  assert.equal((await send('/app/api/notes', 'PUT', { v: 1, f: { '4-3-3': { t: { build: { my: 'أ' } } } } }, ca)).status, 200);
  assert.equal((await read('notes', ca)).f['4-3-3'].t.build.my, 'أ'); assert.equal(await read('notes', cb), null); assert.equal(await read('identity', ca), null);
  assert.equal((await send('/app/api/notes', 'PUT', { t: 'x'.repeat(400001) }, ca)).status, 413);
  await send('/api/admin/codes', 'DELETE', { id: a.id }, admin);
  assert.equal((await req('/app/api/notes', { headers: { cookie: ca } })).status, 401);
});

test('الحصص التدريبية: لكل كود حصصه، وتنحذف مع الكود', async () => {
  assert.equal((await send('/app/api/sessions', 'PUT', { v: 1, s: [] })).status, 401);
  const a = await make({ hours: 5, code: 'SESSAAA1' }); await make({ hours: 5, code: 'SESSBBB1' });
  const ca = jar(await send('/api/login', 'POST', { code: 'SESSAAA1' })), cb = jar(await send('/api/login', 'POST', { code: 'SESSBBB1' }));
  const read = async (p, c) => (await (await req(`/app/api/${p}`, { headers: { cookie: c } })).json()).data;
  assert.equal((await send('/app/api/sessions', 'PUT', { v: 1, s: [{ id: 'x' }] }, ca)).status, 200);
  assert.equal((await read('sessions', ca)).s[0].id, 'x'); assert.equal(await read('sessions', cb), null); assert.equal(await read('notes', ca), null);
  assert.equal((await send('/app/api/sessions', 'PUT', { t: 'x'.repeat(400001) }, ca)).status, 413);
  await send('/api/admin/codes', 'DELETE', { id: a.id }, admin);
  assert.equal((await req('/app/api/sessions', { headers: { cookie: ca } })).status, 401);
});

test('الرسم من الشرح: يلزم كود، والنتيجة لصاحبها فقط، وله حد يومي', async () => {
  const seen = [];
  const ai = http.createServer(async (q, r) => {
    const c = []; for await (const x of q) c.push(x); const b = JSON.parse(Buffer.concat(c)); seen.push([q.url, b]);
    const reply = (status, o) => { r.writeHead(status, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
    if (b.fallbacks) return reply(400, { type: 'error', error: { type: 'invalid_request_error', message: 'beta' } });
    if (b.messages[0].content.includes('انفجر')) return reply(401, { type: 'error', error: { type: 'authentication_error', message: 'x' } });
    const v = b.messages[0].content.startsWith('SENTENCES') ? { wrong: [] } : CASES[0].raw;
    reply(200, { id: 'm', type: 'message', role: 'assistant', model: b.model, stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: JSON.stringify(v) }], usage: { input_tokens: 1, output_tokens: 1 } });
  });
  await new Promise((r) => ai.listen(0, r));
  const env = { ...process.env }; delete process.env.ANTHROPIC_API_KEY; process.env.ANTHROPIC_BASE_URL = `http://localhost:${ai.address().port}`; process.env.DRAW_DAILY = '2';
  try {
    const a = await make({ hours: 5, code: 'DRAWAAA1' }); await make({ hours: 5, code: 'DRAWBBB1' });
    const ca = jar(await send('/api/login', 'POST', { code: 'DRAWAAA1' })), cb = jar(await send('/api/login', 'POST', { code: 'DRAWBBB1' }));
    const go = (job, text, c, o = {}) => send('/draw/run', 'POST', { job, kind: 'drill', text, ...o }, c), read = async (job, c) => (await (await req(`/app/api/draw?job=${job}`, { headers: { cookie: c } })).json()).data, T = CASES[0].inp.text;
    assert.equal((await go('job000', T, '')).status, 401); assert.equal(seen.length, 0);
    assert.equal((await req('/app/api/draw?job=job000')).status, 401);
    await go('job001', T, ca); assert.equal((await read('job001', ca)).st, 'off');
    process.env.ANTHROPIC_API_KEY = 'k';
    await go('job002', 'قصير', ca); assert.equal((await read('job002', ca)).st, 'bad'); assert.equal(seen.length, 0);
    await go('job003', T, ca); const d = await read('job003', ca);
    assert.equal(d.st, 'done'); assert.equal(d.spec.steps.length, 3); assert.deepEqual(d.wrong, []); assert.equal(await read('job003', cb), null);
    assert.ok(seen.every(([, b]) => b.output_config.format.type === 'json_schema' && !JSON.stringify(b).includes('DRAWAAA1')));
    await go('job004', 'انفجر انفجر انفجر', ca); assert.equal((await read('job004', ca)).st, 'fail');
    await go('job005', T, ca); assert.equal((await read('job005', ca)).st, 'done');
    await go('job006', T, ca); assert.equal((await read('job006', ca)).st, 'limit');
    await go('job007', T, cb); assert.equal((await read('job007', cb)).st, 'done');
    assert.equal((await send('/app/api/drawings', 'PUT', { v: 1, d: [{ id: 'x' }] }, ca)).status, 200);
    const mine = async (c) => (await (await req('/app/api/drawings', { headers: { cookie: c } })).json()).data;
    assert.equal((await mine(ca)).d[0].id, 'x'); assert.equal(await mine(cb), null);
    await send('/api/admin/codes', 'DELETE', { id: a.id }, admin); assert.equal((await go('job008', T, ca)).status, 401);
  } finally { process.env = env; ai.closeAllConnections(); ai.close(); }
});

test('الترحيب باسم المشترك، والاسم لا يدخل كود في الصفحة', async () => {
  const see = async (code, name) => {
    await make({ hours: 5, code, name });
    const cookie = jar(await send('/api/login', 'POST', { code }));
    assert.equal((await req('/app', { headers: { cookie } })).headers.get('location'), '/app/home');
    return (await req('/app/home', { headers: { cookie } })).text();
  };
  assert.match(await see('HELLO001', 'كوتش سعد'), /<i>أهلًا كوتش <bdi>سعد<\/bdi><\/i>/);
  assert.match(await see('HELLO002', ''), /<i>أهلًا يا كوتش<\/i>/);
  const x = await see('HELLO003', '<img src=x onerror=1>$&');
  assert.doesNotMatch(x, /<img src=x/); assert.match(x, /&#60;img src=x onerror=1&#62;\$&#38;/);
});

test('الخزنة لا تُفتح بسر خاطئ', () => {
  assert.throws(() => open('x'.repeat(40), 'a', seal(SECRET, 'a', Buffer.from('hi'))));
  assert.ok(existsSync('vault'));
});

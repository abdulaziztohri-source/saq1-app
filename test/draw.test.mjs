import test from 'node:test';
import assert from 'node:assert/strict';
import { norm, compile, check, read, still, clauses, named } from '../lib/board.mjs';
import { generate } from '../lib/draw.mjs';
import { CASES } from './draw.cases.mjs';

const P = (l) => l.trim().split(' ').map((q) => { const [id, x, y] = q.split(','); return [id, +x, +y]; });
export const SHAPES = { S: {
  '4-3-3': { build: { w: 60, h: 44, P: P('GK,3,22 5,12,14 4,12,30 3,16,4 2,16,40 6,22,22 10,31,14 8,30,31 11,46,5 7,46,39 9,46,22 o1,17.5,20 o2,26.5,22 o3,23,8 o4,23,36 o5,47,14 o6,48,27'), I: [{ id: 'g1', type: 'goal', side: 'left', pos: 22, size: 7.3 }] } },
  '4-2-3-1': { da: { w: 60, h: 44, P: P('GK,3,22 3,13,8 5,11,17 4,11,27 2,14,36 6,19,18 8,19,26 11,28,6 10,30,22 7,28,38 9,38,22 o1,33,33 o2,33,12 o3,46,16 o4,46,28 OGK,57,22'), I: [{ id: 'g1', type: 'goal', side: 'right', pos: 22, size: 7.3 }] } },
}, U: { '4-3-3': [[['3', '5', '4', '2'], ['10', '6', '8'], ['11', '9', '7']]] } };
const make = (c) => { const S = norm(c.raw, c.inp, SHAPES), C = compile(S); return { S, C, bad: check(S, c.inp.text, C) }; };

test('شرح صحيح ورسم صحيح: لا يوجد أي خطأ', () => {
  for (const c of CASES) {
    const { S, C, bad } = make(c);
    assert.deepEqual(bad.filter((b) => b.hard), [], c.n);
    assert.equal(C.steps.length, c.raw.steps.length, c.n);
    // الكرة لا تقفز: كل تمريرة تبدأ من مكان صاحبها وتصل إلى مكان المستلم
    for (const s of C.steps) for (const e of s.ev) if (e.a) {
      assert.ok(Math.hypot(...s.at(e.who, e.t0).map((v, i) => v - e.a[i])) < 0.6, `${c.n}: بداية ${e.who}`);
      if (e.to) assert.ok(Math.hypot(...s.at(e.to, e.t1).map((v, i) => v - e.b[i])) < 0.6, `${c.n}: وصول ${e.to}`);
    }
    // لا أحد يقف فوق أحد في نهاية كل خطوة
    for (const s of C.steps) { const q = S.players.map((p) => [p.id, s.at(p.id, 99)]); for (let i = 0; i < q.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(q[i][1][0] - q[j][1][0], q[i][1][1] - q[j][1][1]) > 40 / Math.min(1420 / S.w, 712 / S.h), `${c.n}: ${q[i][0]} فوق ${q[j][0]}`); }
    assert.ok(!/NaN|undefined/.test(still(S)), c.n);
    assert.deepEqual(norm(S, c.inp, SHAPES), S, `${c.n}: التنظيف ثابت`);
  }
});

test('أي خطأ في الرسم ينكشف', () => {
  const edit = (i, f) => { const c = structuredClone(CASES[i]); f(c.raw); return make(c).bad.filter((b) => b.hard).map((b) => b.m).join('\n'); };
  assert.match(edit(0, (r) => { r.steps[1].do[0].who = '6'; }), /لا يمكن|لا تصله|ليست معه/);
  assert.match(edit(0, (r) => { r.steps.splice(1, 1); }), /لم تنرسم/);
  assert.match(edit(0, (r) => { r.steps[2].do.pop(); }), /حركة لم تظهر/);
  assert.match(edit(0, (r) => { r.steps[0].do[0].to = '8'; }), /غير موجود|لا يتحرك/);
  assert.match(edit(3, (r) => { r.steps[1].do.pop(); }), /3/);
  assert.match(edit(4, (r) => { r.steps[3].do = [r.steps[3].do[2]]; }), /ليست معه/);
});

test('أرقام اللاعبين لا تختلط بالمسافات والأعداد', () => {
  assert.deepEqual(named('ملعب 20 في 15 ومرمى'), []);
  assert.deepEqual(named('المسافة 10 متر و 6 يمرر إلى 8'), ['6', '8']);
  assert.deepEqual(named('4 ضد 2 لمدة 3 دقائق'), []);
  assert.deepEqual(named('في 4-3-3 الظهيران 2 و3'), ['2', '3']);
  assert.deepEqual(named('٩ يسدد'), ['9']);
  assert.equal(clauses('1- الأول يمرر\n2- الثاني يسدد على المرمى').length, 2);
  assert.equal(clauses('المساحة 7.5 متر').length, 1);
});

test('الكلام المكتوب يطابق الرسم', () => {
  const t = CASES.map((c) => read(make(c).S).flat().join(' / '));
  assert.match(t[0], /6 يمرر إلى 10 \/ 10 يمرر إلى 6 \/ 6 يجري بالكرة .* \/ 6 يسدد على المرمى/);
  assert.match(t[4], /9 يضغط على المنافس 1 \/ المنافس 1 يمرر إلى المنافس 3 \/ 7 يقطع الكرة من المنافس 3/);
  assert.match(t[5], /المنافس 1 يمرر، و6 يقطع الكرة/);
});

test('التوليد: يصلح الخطأ، ثم يقارن الرسم بالشرح قبل أن يعرضه', async () => {
  const c = CASES[0], broken = structuredClone(c.raw); broken.steps.splice(1, 1);
  const calls = [], answers = [broken, c.raw, { wrong: [] }];
  const r = await generate(async (sys, user) => { calls.push(user); return structuredClone(answers.shift()); }, c.inp, SHAPES);
  assert.equal(calls.length, 3); assert.match(calls[1], /لم تنرسم/); assert.match(calls[2], /Step 2: 10 يمرر إلى 6/);
  assert.equal(r.spec.steps.length, 3); assert.deepEqual(r.wrong, []);
});

test('لا يدخل كود من الرسم إلى الصفحة', () => {
  const c = structuredClone(CASES[0]); c.raw.title = '<img src=x onerror=alert(1)>'; c.raw.players.push({ id: '"><b', x: 4, y: 4 }); c.raw.steps[0].text = '<script>'; c.raw.items.push({ id: '"on', type: 'cone', x: '1"', y: 3 });
  assert.ok(!/<(img|script|b)[ >]|"on/.test(still(make(c).S)));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { compose } from '../lib/bar.mjs';
import { motion } from '../lib/motion.mjs';
import { G } from '../lib/path.mjs';

const HOME = '<head></head><body><section class="ho"><div class="bs"><a class="btn" href="/app/session#new/skill">حصة</a></div></section><ol class="wy"></ol></body>';

test('الرئيسية: شريط فيه كل التشكيلات، والزر الأول ارسم شرحك', () => {
  const h = compose(HOME, 'home', null, []);
  const strip = h.slice(h.indexOf('<nav class="mq"'), h.indexOf('</nav>', h.indexOf('<nav class="mq"')));
  for (const f of G.flatMap((g) => g[1])) assert.equal(strip.split(`#${f}/film"`).length - 1, 2, f);
  assert.ok(h.indexOf('/app/draw#new">ارسم شرحك') < h.indexOf('/app/session#new/skill">حصة'));
  assert.match(h, /motion\.css/); assert.match(h, /motion\.js/);
});

test('لا تتغير صفحة غير الرئيسية، ولا صفحة تغيّر أولها', () => {
  assert.doesNotMatch(compose(HOME, 'plans', null, []), /motion\.js|class="mq"/);
  const other = '<head></head><body><main></main></body>';
  assert.equal(motion(other), other);
});

/** مقطع كل تشكيلة في صفحة الخطط: أشكالها الثلاثة، ثم مشكلاتها وحلولها، بأسلوب مقطع «حلول 4-3-3» */
import { mount, page, shapes, paint, PX, cl } from './film.js';
import { game, PLAY } from './model.js';
export { PLAY };
const $ = (i) => document.getElementById(i), px = (p) => Object.fromEntries(Object.entries(p).map(([n, q]) => [n, [PX.x + q[0] * PX.s, PX.y + q[1] * PX.s]]));
/** X: ما نحتاجه من صفحة الخطط (الأماكن والربط ومشغّل التمارين) */
export function film(el, f, X, auto) {
  const F = X.FORMS[f], and = (a) => (a.length < 2 ? a[0] ?? '' : `${a.slice(0, -1).join(' و')} و${a.at(-1)}`), nm = (j) => X.NMF(f, j).match(/^\d(-\d)+/)[0], own = (j) => X.NMF(f, j) === F.nm[j], U = [0, 1, 2].map((j) => X.shu(f, j)), K = Object.keys(X.PH).flatMap((i) => X.vars(f, i).slice(0, 1).map((k) => [i, k]));
  const sc = [{ build: () => page({ t: `تشكيلة ${f}`, s: 'الشكل والمشكلات وحلولها' }) },
    { t: `أشكال ${f} في المباراة`, tag: 'التشكيلة', name: f, ks: ['run'], build: () => shapes({ P: [0, 1, 2].map((j) => px(X.PSF(f, j))), gk: 'ح', nm: [0, 1, 2].map(nm), lk: (P, j) => X.lkf(U[j], P, 1),
      cap: [[1, 'الشكل الأساسي', `${nm(0)}: ${F.t}`], [2, 'معنا الكرة', own(1) ? F.a[0] : `نتحول إلى ${nm(1)}`], [3, 'بدون كرة', own(2) ? F.r[0] : `نتحول إلى ${nm(2)}`]], idea: (m, j) => `${and([...m].sort((a, b) => a - b))} ${m.length > 2 ? 'يغيّرون أماكنهم' : m.length > 1 ? 'يغيّران مكانيهما' : 'يغيّر مكانه'}، والبقية معهم`,
      dot: (n) => (n === 'ح' ? { n, fill: '#F26B1D', ink: '#0C3A26' } : { n }) }) },
    ...game(f, X),
    ...K.map(([i, k], z) => clip(k, X.PH[i], `المشكلة ${z + 1} من ${K.length}`, X)),
    { build: () => page({ end: true, dur: 3 }) }];
  return mount(el, { file: `تشكيلة ${f}`, scenes: sc, auto, head: 'أجزاء المقطع' });
}
const clip = (k, tag, sm, X) => { const S = X.DATA[k]; return { k, t: S.pb ?? S.ti, tag, name: S.ti, ks: [...new Set(S.mv.map((m) => m[1])), ...(S.op.length ? ['op'] : [])], build: () => drill(S, k, sm, X) }; };
/** مقاطع صفحة الفيديوهات: غلاف ثم المقاطع بالترتيب. L: [[المفتاح، المجموعة، وصف قصير]] */
export const reel = (el, o, L, X, auto) => mount(el, { file: o.t, auto, head: o.head, onpart: o.onpart, scenes: [{ build: () => page({ t: o.t, s: o.s }) }, ...(o.form ? game(o.form, X) : []), ...L.map(([k, tag, sm]) => clip(k, tag, sm, X)), { build: () => page({ end: true, dur: 3 }) }] });
/** يستخدم مشغّل صفحة الخطط نفسه، فالخطوط والحركة والربط مطابقة لها */
function drill(S, k, sm, X) {
  let V = null, svg = null; const G = X.geo(S), x = 960 - 58 - S.w * G.sc / 2, y = 477 - 50 - S.h * G.sc / 2, on = () => { if (!V || $('sv').firstElementChild !== svg) { V = X.player(k); svg = $('sv').firstElementChild; } }, kids = () => { const c = [...svg.children], i = c.findIndex((e) => e.id === 'lk'); return [c.slice(0, i).filter((e) => e.getAttribute('height') !== '820'), c.slice(i)]; }, dr = (c, l) => { c.save(); c.translate(x, y); for (const e of l) paint(c, e); c.restore(); }; on();
  return { dur: V.dur, stat(c) { on(); dr(c, kids()[0]); }, dyn(c, t) { on(); V.set(t); dr(c, kids()[1]); const f = V.F.find((p) => t < p.t1) ?? V.F.at(-1), g = $('tg'); return { ic: f.ic, sm: sm + (f.k === 'ex' ? ' · التنفيذ' : f.k === 'pt' ? ' · نقاط التدريب' : ''), tx: f.tx, tg: g.hidden ? '' : g.textContent }; } };
}

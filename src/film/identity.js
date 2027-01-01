/** فيديو هوية الفريق: تشكيلة المدرب، ثم حركة فريقه في كل حالة حسب اختياره وبكلامه، ثم الأدوار والمبادئ */
import { mount, page, shapes, pitch, dot, ball, ring, badge, corner, shape, links, paintStr, pages, rd, cl, iso, PX, ease } from './film.js';
const s = PX.s, X0 = PX.x + 105 * s, pt = (p) => [X0 - p[1] * s, PX.y + p[0] * s];
/** رسومات الصفحة تهاجم للأعلى، والفيديو يهاجم لليمين مثل الخانة: ندير الرسم فقط */
const turn = (c) => c.transform(0, s, -s, 0, X0, PX.y);
/** X: ما نحتاجه من صفحة فريقك */
export function film(el, X, auto) {
  const D = X.D(), I = Object.keys(D.pos[0]), LT = X.light(D.color), me = { fill: D.color, ring: LT ? '#0B2A1C' : '#8ED3B2', ink: LT ? '#0B2A1C' : '#fff' }, op = LT ? { fill: '#0B2A1C', ring: '#fff' } : { fill: '#fff', ring: '#0B2A1C' };
  const pl = (i) => ({ n: X.num(i), name: D.who[i]?.name ?? '', ...(i === '1' ? { fill: '#F26B1D', ring: '#8ED3B2', ink: '#0C3A26' } : me) }), T = X.title(), and = (a) => (a.length < 2 ? a[0] ?? '' : `${a.slice(0, -1).join(' و')} و${a.at(-1)}`), z = D.show.z;
  const P = [0, 1, 2].map((j) => Object.fromEntries(I.map((i) => [i, pt(D.pos[j][i])]))), back = (q) => Object.fromEntries(Object.entries(q).map(([n, v]) => [n, [(v[1] - PX.y) / s, (X0 - v[0]) / s]]));
  /** مسار الربط محسوب بإحداثيات الصفحة، ونحوّله إلى مكان الفيديو */
  const lk = (d) => d.replace(/([ML])([-\d.]+) ([-\d.]+)/g, (_, m, a, b) => `${m}${pt([+a, +b]).map((v) => v.toFixed(1)).join(' ')}`), nm = [0, 1, 2].map(X.nmJ);
  const st = [], miss = [];
  for (const [i, [t, o]] of Object.entries(X.ST)) {
    const q = D.style[i] ?? { c: [] }, c = o.filter((v) => q.c?.includes(v)), x = (q.t ?? '').trim(); if (!c.length && !x) { miss.push(t); continue; }
    (c.length ? c : [o[0]]).forEach((v, n, l) => st.push({ t: l.length > 1 ? `${t}: ${v}` : t, tag: t, name: c.length ? v : `مثال: ${v}`, col: D.color, build: () => scene(`${i}|${o.indexOf(v)}`, t, v, x, !c.length) }));
  }
  for (const q of st) { const k = new Set(X.film(`${Object.keys(X.ST).find((i) => X.ST[i][0] === q.tag)}|${X.ST[Object.keys(X.ST).find((i) => X.ST[i][0] === q.tag)][1].indexOf(q.name.replace('مثال: ', ''))}`).F.map((f) => f.k)); q.ks = ['run', 'op', ...k].filter(Boolean); }
  function scene(key, t, v, x, eg) {
    const A = X.film(key), F = A.F, n = F.length - 2, step = D.show.m === 'step', auto = !x || D.show.a, W = x ? pages(x, z) : [], S = []; let T = 0; const add = (a, b, d, cap) => { S.push({ a, b, t: T, d, cap }); T += d; }, big = { z };
    add(0, 0, rd(v), { ic: eg ? 'مثال' : 'طريقتنا', sm: t, tx: v }); if (x && !step) W.forEach((w) => add(0, 0, Math.max(3, rd(w)), { ic: 'كلام المدرب', sm: v, tx: w, ...big }));
    for (let i = 1; i <= n; i++) { const f = F[i], w = !x ? '' : step ? X.say2(x, i, n) : auto ? '' : W[Math.min(W.length - 1, Math.floor((i - 1) * W.length / n))], cap = { ic: i, sm: `${t} · الخطوة ${i} من ${n}`, tx: w || f.cap, sub: w && auto ? f.cap : '', ...(w ? big : {}) }; add(f.t, f.t + f.d, f.d, cap); const r = Math.max(rd(cap.tx + cap.sub) - f.d, 0.25); add(f.t + f.d - 1e-4, f.t + f.d - 1e-4, r, cap); }
    add(F.at(-1).t, A.T, F.at(-1).d, S.at(-1).cap);
    const Q = F.flatMap((f) => [...Object.values(f.us), ...f.op, ...Object.values(f.mv ?? {}).flatMap((m) => [0.25, 0.5, 0.75].map((u) => A.bz(m, u)))]).map(pt), name = X.moved() ? '' : X.UJ(A, F[0].j)[0], cn = name && corner(name, Q), mark = new Map();
    /** رقم الخطوة بجانب خطها، بعيدًا عن اللاعبين */
    const num = (f, g) => { if (mark.has(f)) return mark.get(f); const iso2 = /^\d+$/.test(f.h), m = f.k === 'drib' ? (iso2 ? f.mo[f.h] : f.mv[A.R[f.h]]) : f.k ? { a: A.at(g, f.from), b: f.k === 'shot' ? A.GO : A.at(f, f.h), l: 1 } : Object.entries(f.mv).filter(([q]) => q !== '1').map((q) => q[1]).sort((a, b) => b.d - a.d)[0], all = [...Object.values(g.us), ...g.op].map(pt), o = (u) => pt(m.l ? [m.a[0] + (m.b[0] - m.a[0]) * u, m.a[1] + (m.b[1] - m.a[1]) * u] : A.bz(m, u)); let b = null, v2 = -1e9; if (m) for (const u of [0.48, 0.38, 0.58, 0.3, 0.68]) for (const w of [26, -26, 36, -36, 48, -48]) { const p = o(u), q = o(u + 0.02), d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = [p[0] - (q[1] - p[1]) / d * w, p[1] + (q[0] - p[0]) / d * w], r = Math.min(6, ...all.map((a) => Math.hypot(a[0] - e[0], a[1] - e[1]) - 48)); if (r > v2 + 0.01) { v2 = r; b = e; } } mark.set(f, b); return b; };
    return { dur: T, stat: pitch, dyn(c, tt) {
      const g = S.findLast((q) => tt >= q.t) ?? S[0], ft = g.a + (g.b - g.a) * cl((tt - g.t) / g.d), q = A.pos(ft), f = q.f, pre = q.i && !f.end && ft < f.t + f.LD, u = ft - f.t, t1 = S.find((e) => e.b > e.a).t, on = !q.i || f.end; shape(c, name, cn); if (on) links(c, lk(X.lkD(A, q, ft)), q.i ? u / 0.6 : tt / 0.6, q.i ? 0 : (tt - t1 + 0.5) / 0.5);
      if (pre) { c.save(); c.globalAlpha = cl((f.LD - u) / 0.2); c.save(); turn(c); paintStr(c, X.plan(A, f, q.g, cl(u / 0.6)), 0.8); c.restore(); const b = u > 0.3 && num(f, q.g); if (b) badge(c, ...b, q.i); c.restore(); }
      for (const o of q.op) dot(c, ...pt(o), op); if (q.i && !f.end && !pre) for (const h of new Set([f.from, f.h])) if (h && !/^\d+$/.test(h)) ring(c, ...pt(q.P[A.R[h]])); for (const i in q.P) dot(c, ...pt(q.P[i]), pl(i)); const b = pt(q.b); ball(c, b[0], b[1] - q.up * 20, 1 + q.up * 0.5); return g.cap;
    } };
  }
  const role = I.filter((i) => D.who[i]?.role?.trim()), sc = [{ build: () => page({ t: D.team || 'هوية فريقنا', s: [D.team && 'هوية الفريق', D.age, T].filter(Boolean).join(' · ') }) },
    { t: 'التشكيلة', tag: 'التشكيلة', name: T, ks: ['run'], col: D.color, build: () => shapes({ P, gk: '1', nm, lk: (q, j) => lk(X.link(back(q), D.f, j)), cap: X.NM.map((m, j) => [j + 1, m, nm[j] ? ['نبدأ بشكل ', 'والكرة معنا نصير ', 'وبدون الكرة نصير '][j] + nm[j] : ['هذه أماكننا في بداية اللعب', 'هذه أماكننا والكرة معنا', 'هذه أماكننا والكرة مع المنافس'][j]]), idea: (m) => `${and(m.map(X.num))} ${m.length > 2 ? 'يغيّرون أماكنهم' : m.length > 1 ? 'يغيّران مكانيهما' : 'يغيّر مكانه'}، والبقية معهم`, dot: pl }) }, ...st,
    ...(role.length ? [{ t: 'أدوار اللاعبين', tag: 'الأدوار', name: T, col: D.color, build: () => { const S = []; let t = 0; for (const i of role) for (const w of pages(D.who[i].role.trim(), z)) { const d = Math.max(3, rd(w)); S.push({ i, t, tx: w }); t += d; } return { dur: t, stat: pitch, dyn(c, tt) { const g = S.findLast((q) => tt >= q.t) ?? S[0]; links(c, lk(X.link(D.pos[0], D.f, 0))); ring(c, ...P[0][g.i]); for (const i of I) dot(c, ...P[0][i], pl(i)); return { ic: X.num(g.i), sm: D.who[g.i].name ? `دور ${D.who[g.i].name}` : `دور رقم ${X.num(g.i)}`, tx: g.tx, z }; } }; } }] : []),
    ...(D.vals.length ? [{ t: 'مبادئنا', build: () => page({ t: 'مبادئنا', list: D.vals, gap: 1.6, dur: 3.5 + D.vals.length * 1.8 }) }] : []), { build: () => page({ end: true, dur: 3 }) }];
  return { ...mount(el, { file: `هوية ${D.team || 'فريقنا'}`, scenes: sc, auto }), miss };
}

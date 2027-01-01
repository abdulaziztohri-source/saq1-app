/**
 * السبورة: تأخذ وصف التمرين (لاعبون، أدوات، خطوات)، وتحسب الحركة ومسار الكرة، وتفحص الأخطاء، وترسم.
 * الأماكن بالمتر، والفريق يهاجم إلى اليمين، فالطرف الأيمن أسفل الرسم.
 * أسماء اللاعبين: رقم أو حرف = لاعبنا، GK = حارسنا، o1 = منافس، OGK = حارس المنافس، n1 = محايد، C = المدرب.
 */
const H = Math.hypot, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const r1 = (v) => Math.round(v * 10) / 10, dist = (a, b) => H(a[0] - b[0], a[1] - b[1]);
export const PHASE = { build: 'البناء', poss: 'الاستحواذ', att: 'الهجوم', fin: 'الإنهاء', ad: 'التحول للدفاع', da: 'التحول للهجوم', def: 'الدفاع' };
export const KIND = { drill: 'تمرين', tac: 'خطة تكتيكية', sit: 'حالة لعب' };
export const ACT = { pass: 'يمرر', lob: 'يرسل كرة عالية', shot: 'يسدد', drib: 'يجري بالكرة', run: 'يتحرك بدون كرة', press: 'يضغط', win: 'يقطع الكرة', take: 'يأخذ كرة جديدة' };
export const ITEM = { goal: 'مرمى', cone: 'قمع', gate: 'بوابة', hurdle: 'حاجز', zone: 'منطقة', box: 'منطقة الجزاء' };
export const SIDE = { right: 'اليمين', left: 'اليسار', top: 'الأعلى', bottom: 'الأسفل' };
export const team = (id) => (/^o\d+$/.test(id) ? 'opp' : /^n\d+$/.test(id) ? 'neu' : id === 'GK' ? 'gk' : id === 'OGK' ? 'ogk' : /^C\d?$/.test(id) ? 'coach' : 'us');
const foe = (id) => /^(opp|ogk)$/.test(team(id));
export const label = (id) => ({ opp: id.slice(1), neu: 'م', gk: 'ح', ogk: 'ح', coach: 'مد', us: id })[team(id)];
export const who = (id) => ({ opp: `المنافس ${id.slice(1)}`, neu: `المحايد${id === 'n1' ? '' : ' ' + id.slice(1)}`, gk: 'الحارس', ogk: 'حارس المنافس', coach: 'المدرب', us: /^\d/.test(id) ? id : `اللاعب ${id}` })[team(id)];
const BALLED = /^(pass|lob|shot|drib)$/, MOVES = /^(run|drib|press|win)$/;

/* ---------- تنظيف الوصف: لا يدخل الرسم شيء غير معروف ---------- */
const txt = (s, n) => String(s ?? '').replace(/[<>\u0000-\u0008]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? null : +v);
const list = (a, n) => (Array.isArray(a) ? a.slice(0, n) : []);
const ints = (a) => [...new Set(list(a, 60).map(Number).filter((x) => Number.isInteger(x) && x > 0))];
export const fixId = (s, kind = 'drill') => {
  const v = String(s ?? '').replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[\s<>"'&\\/.#]/g, '').slice(0, 4);
  if (/^(gk|ogk|c\d?)$/i.test(v)) return v.toUpperCase();
  if (/^[on]\d+$/i.test(v)) return v.toLowerCase();
  return v === 'ح' || (v === '1' && kind !== 'drill') ? 'GK' : v;
};
export function norm(q, inp = {}, shapes = null) {
  q = q && typeof q === 'object' ? q : {};
  const kind = KIND[inp.kind ?? q.kind] ? inp.kind ?? q.kind : 'drill';
  const form = kind === 'drill' ? '' : txt(inp.form ?? q.form, 12), phase = PHASE[q.phase] ? q.phase : '';
  const base = q.base === 'shape' && shapes?.S?.[form]?.[phase || 'build'];
  const w = base ? base.w : cl(r1(num(q.w) ?? 30), 8, 105), h = base ? base.h : cl(r1(num(q.h) ?? 20), 8, 68);
  const at = (x, y) => [r1(cl(x, 1, w - 1)), r1(cl(y, 1, h - 1))], P = new Map();
  if (base) for (const [id, x, y] of base.P) P.set(id, [x, y]);
  for (const p of list(q.players, 40)) { const id = fixId(p?.id, kind), x = num(p?.x), y = num(p?.y); if (id && x !== null && y !== null) P.set(id, at(x, y)); }
  const items = [], ids = new Set();
  const put = (o) => { let id = txt(o.id, 6).replace(/[^\w\u0600-\u06ff]/g, '') || 'k'; if (ids.has(id) || P.has(id)) { let n = 1; while (ids.has(id + '_' + n)) n++; id += '_' + n; } ids.add(id); items.push({ ...o, id }); };
  for (const o of [...(base ? base.I : []), ...list(q.items, 60)]) {
    const type = ITEM[o?.type] ? o.type : null, x = num(o?.x), y = num(o?.y), x2 = num(o?.x2), y2 = num(o?.y2);
    if (!type) continue;
    if (type === 'goal' || type === 'box') {
      const side = SIDE[o.side] ? o.side : 'right', L = /left|right/.test(side) ? h : w, pos = r1(cl(num(o.pos) ?? (/left|right/.test(side) ? y : x) ?? L / 2, 1, L - 1));
      if (items.some((k) => k.type === type && k.side === side && Math.abs(k.pos - pos) < 1)) continue;
      put({ id: o.id, type, side, pos, size: r1(cl(num(o.size) ?? 7.3, 1, 7.3)) });
    } else if (x === null || y === null) continue;
    else if (type === 'gate') put({ id: o.id, type, x: at(x, y)[0], y: at(x, y)[1], x2: at(x2 ?? x, 0)[0], y2: at(0, y2 ?? y + 2)[1] });
    else if (type === 'zone') { const a = at(Math.min(x, x2 ?? x + 5), Math.min(y, y2 ?? y + 5)), b = at(Math.max(x, x2 ?? x + 5), Math.max(y, y2 ?? y + 5)); put({ id: o.id, type, x: a[0], y: a[1], x2: b[0], y2: b[1] }); }
    else put({ id: o.id, type, x: at(x, y)[0], y: at(x, y)[1] });
  }
  const steps = list(q.steps, 16).map((s) => ({
    src: ints(s?.src), text: txt(s?.text, 160),
    do: list(s?.do, 14).filter((a) => ACT[a?.act]).map((a) => {
      const x = num(a.x), y = num(a.y), raw = txt(a.to, 6), to = ids.has(raw) ? raw : fixId(raw, kind), o = { who: fixId(a.who, kind), act: a.act, to };
      if (x !== null && y !== null) [o.x, o.y] = at(x, y);
      const via = list(a.via, 14).map((v) => [num(v?.x ?? v?.[0]), num(v?.y ?? v?.[1])]).filter((v) => v[0] !== null && v[1] !== null).map((v) => at(...v));
      if (via.length) o.via = via; return o;
    }),
  })).filter((s) => s.do.length || s.text);
  return {
    v: 1, kind, form, phase, title: txt(q.title, 70) || KIND[kind], goal: txt(q.goal, 200), org: txt(q.org, 260), points: list(q.points, 6).map((s) => txt(s, 160)).filter(Boolean), w, h,
    players: spread([...P].map(([id, p]) => ({ id, x: p[0], y: p[1] })), w, h), balls: list(q.balls, 24).map((b) => fixId(b, kind)).filter((b) => P.has(b)), items, steps,
    setup: ints(q.setup), notes: ints(q.notes), assumed: list(q.assumed, 8).map((s) => txt(s, 200)).filter(Boolean), unclear: list(q.unclear, 8).map((u) => ({ src: ints(u?.src), ask: txt(u?.ask, 200) })).filter((u) => u.ask),
    units: Array.isArray(q.units) ? q.units : unitsOf(form, phase, P, shapes),
  };
}
export const scale = (S) => Math.min(1420 / S.w, 712 / S.h);
/** أقل مسافة بين لاعبين حتى لا يغطي أحدهما الآخر في الرسم */
const gap = (S) => 57 / scale(S);
function spread(P, w, h) {
  const g = gap({ w, h });
  for (let k = 0; k < 40; k++) {
    let hit = false;
    for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) {
      const a = P[i], b = P[j], d = H(a.x - b.x, a.y - b.y); if (d >= g - 0.05) continue;
      const ux = d ? (a.x - b.x) / d : 0, uy = d ? (a.y - b.y) / d : 1, m = (g - d) / 2 + 0.05; hit = true;
      a.x = cl(a.x + ux * m, 1, w - 1); a.y = cl(a.y + uy * m, 1, h - 1); b.x = cl(b.x - ux * m, 1, w - 1); b.y = cl(b.y - uy * m, 1, h - 1);
    }
    if (!hit) break;
  }
  return P.map((p) => ({ ...p, x: r1(p.x), y: r1(p.y) }));
}

/* ---------- خطوط الربط بين اللاعبين ---------- */
const TGL = (F, u) => { let c = 0; const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); for (const P of F) { const s = []; for (const g of u) { const q = [...g].sort((a, b) => P[a][1] - P[b][1]); for (let i = 1; i < q.length; i++) s.push([q[i - 1], q[i]]); } s.forEach((e, i) => { const a = P[e[0]], b = P[e[1]], d = b[0] - a[0], w = b[1] - a[1]; if (Math.abs(d) > 27 && Math.abs(d) > 1.3 * Math.abs(w)) c++; for (let j = 0; j < i; j++) { const x = P[s[j][0]], y = P[s[j][1]]; if (o(a, b, x) * o(a, b, y) < 0 && o(x, y, a) * o(x, y, b) < 0) c++; } for (const x in P) if (!e.includes(x)) { const k = ((P[x][0] - a[0]) * d + (P[x][1] - a[1]) * w) / (d * d + w * w || 1); if (k > 0 && k < 1 && H(a[0] + k * d - P[x][0], a[1] + k * w - P[x][1]) < 1.7) c++; } }); } return c; };
const SPL = (P, u, D) => u.flatMap((g) => { const q = [...g].filter((x) => P[x]).sort((a, b) => P[a][1] - P[b][1]), o = []; let c = [], k = 0; for (const x of q) { if (D.has(x)) { k = 1; continue; } const y = c[c.length - 1]; if (y && k && (dist(P[x], P[y]) > 27 || TGL([P], [[y, x]]))) { o.push(c); c = []; } c.push(x); k = 0; } o.push(c); return o.filter((c) => c.length); });
/** كل لاعب مع خط تشكيلته. إذا ابتعد حتى تقاطع خطه مع غيره يختفي ربطه وحده، ويرجع إذا رجع */
const KEEP = (F, u) => { const D = new Set(), L = {}, R = [], N = u.flat(), av = (P, z) => N.reduce((s, n) => s + P[n][z], 0) / N.length, dep = (P, x) => H(...[0, 1].map((z) => P[x][z] - F[0][x][z] - av(P, z) + av(F[0], z))); F.forEach((P, i) => { for (const x of [...D]) { const E = new Set(D); E.delete(x); if (TGL([P], SPL(P, u, E)) > TGL([P], SPL(P, u, D))) L[x] = i; else if (i - L[x] > 6) D.delete(x); } let t = TGL([P], SPL(P, u, D)); while (t > 0) { let b = null, m = t, z = -1; for (const g of SPL(P, u, D)) if (g.length > 1) for (const x of g) { const E = new Set(D); E.add(x); const c = TGL([P], SPL(P, u, E)), d = dep(P, x); if (c < t && d > z) { m = c; b = x; z = d; } } if (!b) break; D.add(b); L[b] = i; t = m; } R.push(SPL(P, u, D)); }); return R; };
function unitsOf(form, phase, P, shapes) {
  const all = shapes?.U?.[form], us = [...P.keys()].filter((i) => team(i) === 'us'); if (!all || us.length < 7) return [];
  const j = { build: 0, da: 0, poss: 1, att: 1, fin: 1, ad: 1, def: 2 }[phase] ?? 0, Q = Object.fromEntries(us.map((i) => [i, P.get(i)]));
  const c = [j, 0, 1, 2].filter((i) => all[i]).map((i) => all[i].map((g) => g.filter((x) => Q[x])).filter((g) => g.length)).filter((u) => us.every((i) => u.flat().includes(i)));
  return c.sort((a, b) => TGL([Q], a) - TGL([Q], b))[0] ?? [];
}

/* ---------- الحركة: من الخطوات إلى مسارات وأزمنة ---------- */
const smooth = (p) => {
  if (p.length < 3) return p; const o = [p[0]], g = (i) => p[cl(i, 0, p.length - 1)];
  for (let i = 0; i < p.length - 1; i++) for (let k = 1; k <= 12; k++) { const t = k / 12, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); o.push([0, 1].map((z) => 0.5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t * t + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t * t * t))); }
  return o;
};
const plen = (p) => p.reduce((s, q, i) => (i ? s + dist(q, p[i - 1]) : 0), 0);
/** نقطة على المسار عند نسبة من طوله */
export const along = (p, u) => { let L = plen(p) * cl(u); for (let i = 1; i < p.length; i++) { const d = dist(p[i], p[i - 1]); if (L <= d || i === p.length - 1) { const k = d ? cl(L / d) : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; } L -= d; } return p[0]; };
const near = (c, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], u = cl(((c[0] - a[0]) * x + (c[1] - a[1]) * y) / (x * x + y * y || 1)); return [dist(c, [a[0] + u * x, a[1] + u * y]), u]; };
const goalAt = (S, g, d = 0) => ({ right: [S.w - d, g.pos], left: [d, g.pos], top: [g.pos, d], bottom: [g.pos, S.h - d] })[g.side];
const itemAt = (S, o) => (o.type === 'goal' || o.type === 'box' ? goalAt(S, o, 6) : o.type === 'cone' || o.type === 'hurdle' ? [o.x, o.y] : [(o.x + o.x2) / 2, (o.y + o.y2) / 2]);
/** المرمى الذي يسدد عليه اللاعب */
export const target = (S, a) => { const g = S.items.filter((o) => o.type === 'goal'); return g.find((o) => o.id === a.to) ?? g.find((o) => o.side === (foe(a.who) ? 'left' : 'right')) ?? g[0] ?? null; };
const DUR = { run: [6.5, 0.9, 2.4], press: [6.5, 0.8, 2], win: [6.5, 0.8, 2], drib: [5, 1, 3.4], pass: [16, 0.55, 1.1], lob: [15, 0.9, 1.5], shot: [24, 0.4, 0.7] };
const time = (k, L) => cl(L / DUR[k][0], DUR[k][1], DUR[k][2]);
export function compile(S) {
  const pos = Object.fromEntries(S.players.map((p) => [p.id, [p.x, p.y]])), G = gap(S), bad = [], IT = Object.fromEntries(S.items.map((o) => [o.id, o]));
  let balls = S.balls.map((b) => ({ h: b }));
  const steps = S.steps.map((s, i) => {
    const err = (m, a) => bad.push({ s: i, m, a }), b0 = structuredClone(pos), ball0 = structuredClone(balls), A = s.do.map((a) => ({ ...a })), cur = structuredClone(pos), last = {};
    // من معه الكرة نظريًا، لنعرف هل الجري بالكرة أو بدونها
    const own = new Set(balls.map((b) => b.h).filter(Boolean)), loose = balls.filter((b) => b.p).map((b) => b.p);
    A.forEach((a, k) => {
      if (!pos[a.who]) { err(`«${a.who || '؟'}» غير موجود في الملعب`, a); a.skip = 1; return; }
      if (/^(pass|lob|press|win)$/.test(a.act) && a.to && !pos[a.to] && !IT[a.to]) { err(`«${a.to}» غير موجود في الملعب`, a); a.skip = 1; return; }
      if (a.to === a.who) { err(`${who(a.who)} لا يمكن أن يكون هو المستلم`, a); a.skip = 1; return; }
      if (a.act === 'run' && own.has(a.who)) a.act = 'drib';
      if (/^(pass|lob)$/.test(a.act)) { own.delete(a.who); if (a.to) own.add(a.to); }
      if (a.act === 'shot') own.delete(a.who); if (a.act === 'win') { if (pos[a.to]) own.delete(a.to); own.add(a.who); } if (a.act === 'take') own.add(a.who);
      if (!MOVES.test(a.act)) return;
      let e = a.x != null ? [a.x, a.y] : pos[a.to] ? cur[a.to] : IT[a.to] ? itemAt(S, IT[a.to]) : null;
      if (!e && a.act === 'win') { const b = balls.find((q) => q.p) ?? balls.find((q) => q.h && foe(q.h) !== foe(a.who)); e = b?.p ?? (b && cur[b.h]); }
      if (!e) { err(`لم يتحدد أين يذهب ${who(a.who)}`, a); a.skip = 1; return; }
      const from = cur[a.who]; if (dist(from, e) < 0.4 && !a.via) { a.skip = a.act === 'win' ? 0 : 1; }
      a.p = [from, ...(a.via ?? []), e]; cur[a.who] = [...e]; last[a.who] = a; if (loose.some((q) => dist(q, e) < 2)) own.add(a.who);
    });
    // نهاية الجري لا تقع فوق لاعب آخر: يقف قبله بخطوة
    for (const id in last) {
      const a = last[id], n = a.p.length, e = a.p[n - 1], f = a.p[n - 2];
      for (const o in cur) { if (o === id || (last[o] && Object.keys(last).indexOf(o) > Object.keys(last).indexOf(id))) continue; const d = dist(cur[o], a.p[n - 1]); if (d >= G - 0.05) continue;
        const L = dist(f, cur[o]) || 1, ux = L > 0.5 ? (f[0] - cur[o][0]) / L : -1, uy = L > 0.5 ? (f[1] - cur[o][1]) / L : 0; a.p[n - 1] = [cl(cur[o][0] + ux * G, 1, S.w - 1), cl(cur[o][1] + uy * G, 1, S.h - 1)]; }
      if (a.p[n - 1] !== e) cur[id] = [...a.p[n - 1]];
    }
    // من يضغط لا يقف على طريق التمريرة التالية، بل بجانبها
    const nxt = S.steps[i + 1]?.do.find((x) => /^(pass|shot)$/.test(x.act));
    for (const a of A) if (a.act === 'press' && a.p && !a.skip && nxt?.who === a.to && cur[a.to] && a.p.length === 2) {
      const c = cur[a.to], z = nxt.act === 'shot' ? (target(S, nxt) ? goalAt(S, target(S, nxt)) : null) : nxt.x != null ? [nxt.x, nxt.y] : cur[nxt.to]; if (!z) continue; const e = a.p[1], ang = Math.atan2(e[1] - c[1], e[0] - c[0]), R = Math.max(G, dist(e, c));
      if (near(e, c, z)[0] > G * 0.62) continue;
      for (const t of [0.6, -0.6, 0.9, -0.9, 1.3, -1.3]) { const q = [c[0] + Math.cos(ang + t) * R, c[1] + Math.sin(ang + t) * R]; if (q[0] < 1 || q[1] < 1 || q[0] > S.w - 1 || q[1] > S.h - 1 || near(q, c, z)[0] <= G * 0.62 || Object.keys(cur).some((o) => o !== a.who && dist(cur[o], q) < G - 0.05)) continue; a.p[1] = q; cur[a.who] = [...q]; break; }
    }
    // إذا قطع الجري المستقيم مكان لاعب واقف، يلف حوله
    for (const a of A) if (a.p && !a.skip && a.p.length === 2) {
      const [f, e] = a.p, L = dist(f, e) || 1, nx = -(e[1] - f[1]) / L, ny = (e[0] - f[0]) / L;
      const still = Object.keys(pos).filter((o) => o !== a.who && !last[o] && o !== a.to).map((o) => pos[o]), cut = (p) => still.some((c) => p.some((q, k) => k && near(c, p[k - 1], q)[0] < G * 0.8 && dist(c, f) > G * 0.9 && dist(c, e) > G * 0.9));
      if (L > G * 1.5 && cut(a.p)) for (const m of [1.1, -1.1, 1.7, -1.7, 2.4, -2.4]) { const c = still.filter((q) => near(q, f, e)[0] < G * 0.8).sort((q, z) => near(q, f, e)[1] - near(z, f, e)[1])[0]; if (!c) break; const u = near(c, f, e)[1], v = [cl(f[0] + (e[0] - f[0]) * u + nx * G * m, 1, S.w - 1), cl(f[1] + (e[1] - f[1]) * u + ny * G * m, 1, S.h - 1)], q = smooth([f, v, e]); if (!cut(q)) { a.p = [f, v, e]; break; } }
    }
    // الأزمنة: الجري المتزامن يبدأ معًا، والكرة تصل إلى المستلم عند نهاية جريه
    const free = {}, here = structuredClone(b0), segs = {}, ev = [], lines = [], done = new Set();
    const move = (a, t0) => { const p = smooth(a.p), t1 = t0 + time(a.act, plen(p)); (segs[a.who] ??= []).push({ p, t0, t1, k: a.act }); free[a.who] = t1; here[a.who] = p[p.length - 1]; done.add(a); if (plen(p) > 0.4) lines.push({ n: i + 1, k: a.act === 'drib' ? 'drib' : 'run', p, who: a.who }); return t1; };
    const pick = (id, t) => { const b = balls.find((q) => q.p && !q.dead && dist(q.p, here[id]) < 2.2); if (b) { b.h = id; delete b.p; b.t = Math.max(b.t ?? 0, t); } };
    balls.forEach((b) => { b.t = 0; });
    A.forEach((a, k) => {
      if (a.skip || done.has(a)) return;
      const mine = balls.find((b) => b.h === a.who), T = free[a.who] ?? 0;
      if (a.act === 'take') { balls = balls.filter((b) => !b.dead); balls.push({ h: a.who, t: T }); ev.push({ k: 'take', who: a.who, t0: T, t1: T }); done.add(a); return; }
      if (a.act === 'run' || a.act === 'press') { pick(a.who, move(a, T)); return; }
      if (a.act === 'win') {
        const t1 = a.p ? move(a, T) : T, b = balls.find((q) => q.h && (q.h === a.to || (!a.to && foe(q.h) !== foe(a.who)))) ?? balls.find((q) => q.p && !q.dead);
        if (!b) err(`لا توجد كرة يقطعها ${who(a.who)}`, a); else { ev.push({ k: 'win', who: a.who, from: b.h ?? null, t0: t1, t1 }); b.h = a.who; delete b.p; b.t = t1; } return;
      }
      if (!mine) { err(`${who(a.who)} ${ACT[a.act]}، لكن الكرة ليست معه`, a); if (a.p) move(a, T); return; }
      const t0 = Math.max(T, mine.t);
      if (a.act === 'drib') { mine.t = move(a, t0); return; }
      const f = here[a.who]; let e, t1, R = null;
      if (a.act === 'shot') {
        if (pos[a.to]) { R = a.to; e = here[R]; } else { const g = target(S, a); if (!g) { err('لا يوجد مرمى للتسديد', a); return; } const c = goalAt(S, g, 0), q = Math.max(0.3, Math.min(g.size / 2 - 0.6, 2.4)), v = /left|right/.test(g.side), O = [f[v ? 1 : 0] > g.pos ? -q : q, f[v ? 1 : 0] > g.pos ? q : -q].map((o) => (v ? [c[0], c[1] + o] : [c[0] + o, c[1]])), kp = Object.keys(here).filter((id) => /gk/.test(team(id))).map((id) => here[id]);
          // نسدد في الزاوية البعيدة عن الحارس
          const free1 = (p) => Math.min(9, ...kp.map((k) => near(k, f, p)[0])); e = free1(O[0]) >= Math.min(G * 0.5, free1(O[1])) ? O[0] : O[1]; }
      } else if (pos[a.to]) {
        R = a.to; // المستلم الذي يجري في نفس الخطوة: نحرّكه أولًا ثم توصله الكرة
        const nx = A.slice(k + 1).find((x) => x.who === R && !x.skip && !done.has(x)); if (nx && /^(run|press)$/.test(nx.act)) move(nx, free[R] ?? 0);
        e = here[R];
      } else if (a.x != null) e = [a.x, a.y]; else if (IT[a.to]) e = itemAt(S, IT[a.to]); else { err(`لم يتحدد لمن يمرر ${who(a.who)}`, a); return; }
      const d = time(a.act, dist(f, e)), st = Math.max(t0, (R ? free[R] ?? 0 : 0) - d); t1 = st + d;
      ev.push({ k: a.act, who: a.who, to: R, a: [...f], b: [...e], t0: st, t1, goal: a.act === 'shot' && !R }); lines.push({ n: i + 1, k: a.act === 'lob' ? 'pass' : a.act, p: [[...f], [...e]], who: a.who, to: R });
      free[a.who] = Math.max(free[a.who] ?? 0, st + 0.15); delete mine.h; delete mine.p; mine.t = t1;
      if (R) { mine.h = R; free[R] = Math.max(free[R] ?? 0, t1); } else { mine.p = [...e]; if (a.act === 'shot') mine.dead = 1; else for (const id in here) if (last[id] && dist(here[id], e) < 2.2) { mine.h = id; delete mine.p; mine.t = Math.max(t1, free[id] ?? 0); break; } }
    });
    Object.assign(pos, here);
    if (!lines.length && !ev.length) err('لا توجد حركة في هذه الخطوة');
    return { b0, ball0, segs, ev, lines, end: Math.max(0.3, ...Object.values(segs).flat().map((x) => x.t1), ...ev.map((x) => x.t1)), at: (id, t) => { let p = b0[id]; for (const g of segs[id] ?? []) { if (t < g.t0) break; p = along(g.p, ease((t - g.t0) / (g.t1 - g.t0 || 1))); } return p; } };
  });
  return { steps, bad, balls };
}

/* ---------- نقول للمدرب ما رسمناه بالكلام ---------- */
const lane = (S, y) => (S.kind !== 'drill' ? ['الطرف الأيسر', 'نصف المساحة الأيسر', 'العمق', 'نصف المساحة الأيمن', 'الطرف الأيمن'][[0.206, 0.368, 0.632, 0.794, 1.1].findIndex((v) => y / S.h < v)] : y / S.h < 0.34 ? 'جهة اليسار' : y / S.h > 0.66 ? 'جهة اليمين' : 'الوسط');
export function place(S, p, skip) {
  const g = S.items.filter((o) => o.type === 'goal').map((o) => [o, dist(p, goalAt(S, o, 0))]).sort((a, b) => a[1] - b[1])[0], c = S.items.filter((o) => /cone|hurdle|gate/.test(o.type)).map((o) => [o, dist(p, itemAt(S, o))]).sort((a, b) => a[1] - b[1])[0], z = S.items.find((o) => o.type === 'zone' && p[0] >= o.x && p[0] <= o.x2 && p[1] >= o.y && p[1] <= o.y2);
  if (c && c[1] < 1.6) return `عند ${{ cone: 'القمع', hurdle: 'الحاجز', gate: 'البوابة' }[c[0].type]}${S.items.filter((o) => o.type === c[0].type).length > 1 ? ' ' + (S.items.filter((o) => o.type === c[0].type).indexOf(c[0]) + 1) : ''}`;
  if (z) return `داخل المنطقة المحددة، ${lane(S, p[1])}`;
  if (g && g[1] < Math.min(12, S.w * 0.3)) return `أمام ${S.items.filter((o) => o.type === 'goal').length > 1 ? 'مرمى ' + SIDE[g[0].side] : 'المرمى'}، على بعد ${Math.max(1, Math.round(g[1]))} م`;
  return `${lane(S, p[1])}، ${p[0] / S.w < 0.34 ? 'في الخلف' : p[0] / S.w > 0.66 ? 'في الأمام' : 'في وسط الملعب'}`;
}
const thing = (S, id) => { const o = S.items.find((q) => q.id === id); if (!o) return ''; const l = S.items.filter((q) => q.type === o.type); return (l.length === 1 ? { goal: 'المرمى', cone: 'القمع', gate: 'البوابة', hurdle: 'الحاجز', zone: 'المنطقة المحددة' }[o.type] ?? ITEM[o.type] : ITEM[o.type]) + (o.type === 'goal' && l.length > 1 ? ' ' + SIDE[o.side] : l.length > 1 ? ' ' + (l.indexOf(o) + 1) : ''); };
export function say(S, a, step) {
  const P = S.players.some((p) => p.id === a.to), N = P ? who(a.to) : thing(S, a.to), seg = step?.segs[a.who]?.find((g) => g.k === a.act || (a.act === 'run' && g.k === 'drib')), e = seg ? seg.p[seg.p.length - 1] : a.x != null ? [a.x, a.y] : null, goes = N && a.x == null ? (P ? `نحو ${N}` : `إلى ${N}`) : e ? `إلى ${place(S, e)}` : '';
  const act = a.act === 'run' && seg?.k === 'drib' ? 'drib' : a.act, w = who(a.who);
  if (act === 'pass' || act === 'lob') { if (P && foe(a.who) !== foe(a.to) && team(a.to) !== 'neu' && team(a.who) !== 'coach' && team(a.who) !== 'neu') return `${w} يمرر، و${N} يقطع الكرة`; return `${w} ${ACT[act]}${N ? ` إلى ${N}` : e ? ` ${goes}` : ''}`; }
  if (act === 'shot') { const g = target(S, a); return `${w} يسدد ${P ? `و${N} يمسك الكرة` : g ? `على ${thing(S, g.id)}` : 'على المرمى'}`; }
  if (act === 'press') return `${w} يضغط${P ? ` على ${N}` : ' ' + goes}`;
  if (act === 'win') return `${w} يقطع الكرة${P ? ` من ${N}` : ''}`;
  if (act === 'take') return `${w} يأخذ كرة جديدة`;
  const by = a.via?.length ? S.items.filter((o) => /cone|hurdle|gate/.test(o.type) && (seg?.p ?? a.via).some((q) => dist(q, itemAt(S, o)) < 2.2)) : [];
  return `${w} ${ACT[act]}${by.length > 1 ? ` بين ${by.length} ${by[0].type === 'cone' ? 'أقماع' : 'أدوات'}` : by.length ? ` ويلف حول ${{ cone: 'القمع', hurdle: 'الحاجز', gate: 'البوابة' }[by[0].type]}` : ''} ${goes}`;
}
export const read = (S, C = compile(S)) => S.steps.map((s, i) => s.do.map((a) => say(S, a, C.steps[i])));

/* ---------- نقسم شرح المدرب إلى جمل، ونتأكد أن كل جملة انرسمت ---------- */
export const digits = (s) => String(s).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x6f0);
const bare = (s) => digits(s).replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
export function clauses(text) {
  const raw = digits(text).replace(/\r/g, '').replace(/(\d)[.،](\d)/g, '$1\u0001$2').replace(/(^|\n)\s*(\d+)\s*[-.):]\s+/g, '$1').split(/[\n.؛;!؟?،,]+|\s+(?=ثم\s|وبعدها\s|بعدها\s|وبعدين\s|بعدين\s)/).map((s) => s.replace(/\u0001/g, '.').replace(/^[\s\-–•*]+/, '').trim()).filter(Boolean), out = [];
  for (const s of raw) { if (out.length && (s.length < 9 || /^(\d+\s*(و|و\s)?\s*)+$/.test(s)) && !/(يمرر|يسدد|يجري|يضغط)/.test(s)) out[out.length - 1] += '، ' + s; else out.push(s); }
  return out.slice(0, 60);
}
const UNIT = 'متر|امتار|م(?=\\s|$)|دقيقه|دقائق|ثانيه|ثواني|ثوان|لاعب|لاعبين|تمرير|لمس|مره|مرات|اقماع|قمع|كره|كرات|حواجز|حاجز|سنه|سنوات|في الم|ضد|x|×|\\*|مجموع|محايد|منافس|مدافع|خصم|بوابات|اهداف|نقاط|نقط|جول|تكرار|ممر|خطوط|خطوات';
/** أرقام اللاعبين المذكورة في جملة (نستبعد المسافات والأعداد والتشكيلات) */
export function named(s, kind = 'drill') {
  const t = bare(s).replace(/\d(\s*[-–]\s*\d){1,4}/g, ' ').replace(/\d+(\.\d+)?\s*(ضد|x|×|\*|في)\s*\d+(\.\d+)?/g, ' ').replace(new RegExp(`(ل?مده|مسافه|عرض|طول|بعد|كل|من|الي|او|ال|خلال)?\\s*\\d+(\\.\\d+)?\\s*(${UNIT})`, 'g'), ' ').replace(/(مسافه|عرض|عرضه|طول|طوله|مساحه|مساحته|بعد|علي بعد|u|تحت)\s*\d+/gi, ' ').replace(/(المنافس|منافس|المدافع|مدافع|المحايد|الخصم|القمع|قمع|البوابه|خطوه|الخطوه|رقم الخطوه)\s*(رقم\s*)?\d+/g, ' ');
  return [...new Set([...t.matchAll(/(?<![\d.])(\d{1,2})(?![\d.]*\d)/g)].map((m) => m[1]).filter((n) => +n >= 1 && +n <= 99))].map((n) => (n === '1' && kind !== 'drill' ? 'GK' : String(+n)));
}
const VERB = [['shot', /(يسدد|تسديد|سدد|يشوت|شوت|يصوب|ينهي الكره|يسجل)/, /^shot$/], ['pass', /(مرر|(?<!(يقفل|يغلق|يمنع|يقطع|يسد|قبل|بعد|زاويه|خط|خطوط|علي|مع|من|طريق) (ال)?)تمرير|يلعبها ل|يلعب الكره (ل|ا)|يعرض|عرضيه|يرفع الكره|يرفعها|يعيدها|يرجعها|يرجع الكره|يسلمها|باص|يحولها|ينقل الكره)/, /^(pass|lob)$/], ['drib', /(يجري بالكره|بالكره|يراوغ|مراوغه|يقود|يتقدم بالكره|يدخل بالكره)/, /^(drib|run)$/], ['press', /(يضغط|ضغط علي|يقطع|يخطف|يستعيد)/, /^(press|win|run|pass)$/]];
/** يفحص الرسم: أخطاء يجب أن تُحل (hard)، وتنبيهات للمدرب */
export function check(S, text, C = compile(S)) {
  const out = C.bad.map((b) => ({ hard: 1, s: b.s, m: b.m })), cs = clauses(text ?? ''), pid = new Set(S.players.map((p) => p.id));
  if (!S.steps.length) out.push({ hard: 1, s: null, m: 'لا توجد خطوات في الرسم' });
  const seen = new Set([...S.setup, ...S.notes, ...S.steps.flatMap((s) => s.src), ...S.unclear.flatMap((u) => u.src)]);
  cs.forEach((t, i) => {
    const n = i + 1; if (!seen.has(n)) { out.push({ hard: 1, s: null, src: n, m: `هذه الجملة لم تنرسم: «${t}»` }); return; }
    if (S.unclear.some((u) => u.src.includes(n))) return;
    const st = S.steps.map((s, k) => [s, k]).filter(([s]) => s.src.includes(n)), acts = st.flatMap(([s]) => s.do), k = st[0]?.[1] ?? null;
    for (const p of named(t, S.kind)) if (!pid.has(p)) out.push({ hard: 1, s: k, src: n, m: `ذكرت ${who(p)} في «${t}»، وهو غير موجود في الرسم` }); else if (st.length && !acts.some((a) => a.who === p || a.to === p)) out.push({ hard: 1, s: k, src: n, m: `ذكرت ${who(p)} في «${t}»، لكنه لا يتحرك ولا تصله الكرة في هذه الخطوة` });
    if (st.length) for (const [, q, need] of VERB) if (q.test(bare(t)) && !/(بدون|لا |ممنوع)/.test(bare(t)) && !acts.some((a) => need.test(a.act))) out.push({ hard: 1, s: k, src: n, m: `في «${t}» حركة لم تظهر في الرسم` });
  });
  C.steps.forEach((c, i) => {
    for (const e of c.ev) if (e.k === 'pass' || e.k === 'shot') for (const p of S.players) if (p.id !== e.who && p.id !== e.to && !(e.k === 'shot' && /ogk|gk/.test(team(p.id)))) {
      const [d, u] = near(c.at(p.id, (e.t0 + e.t1) / 2), e.a, e.b); if (u > 0.05 && u < 0.95 && d < Math.min(1.1, gap(S) * 0.45)) out.push({ hard: 0, lane: 1, s: i, m: `${e.k === 'shot' ? 'تسديدة' : 'تمريرة'} ${who(e.who)} تمر من فوق ${who(p.id)}` });
    }
    const id = Object.keys(c.b0); for (let t = 0.15; t < c.end; t += 0.15) for (let a = 0; a < id.length; a++) for (let b = 0; b < a; b++) { const x = id[a], y = id[b]; if (!c.segs[x] && !c.segs[y]) continue; if ([x, y].some((q) => c.segs[q]?.some((g) => /press|win/.test(g.k)))) continue; if (dist(c.at(x, t), c.at(y, t)) < gap(S) * 0.45) { const m = `${who(x)} و${who(y)} يتصادمان أثناء الجري`; if (!out.some((o) => o.m === m)) out.push({ hard: 0, lane: 1, s: i, m }); } }
    if (S.kind !== 'drill') for (const e of c.ev) if (/pass|lob/.test(e.k) && e.to && team(e.who) === 'us' && team(e.to) === 'us') { const x = c.at(e.to, e.t0)[0], l = S.players.filter((p) => foe(p.id)).map((p) => c.at(p.id, e.t0)[0]).sort((a, b) => b - a)[1]; if (l !== undefined && x > S.w / 2 && x > e.a[0] + 0.3 && x > l + 0.4) out.push({ hard: 0, s: i, m: `انتبه: ${who(e.to)} متسلل لحظة التمريرة` }); }
  });
  return out;
}

/* ---------- الرسم ---------- */
const IV = '#FFFFFF', DK = '#0C3A26', COL = { us: [DK, '#8ED3B2', '#d9f5e6'], opp: [IV, '#0B2A1C', DK], neu: ['#a9dcf0', '#0B2A1C', DK], gk: ['#F26B1D', '#8ED3B2', DK], ogk: ['#F26B1D', '#0B2A1C', DK], coach: ['#FFC39B', '#0B2A1C', DK] };
const lanes = (S) => S.kind !== 'drill' && S.h >= 38;
export const geo = (S) => { const sc = scale(S), top = S.items.some((o) => o.type === 'goal' && /top|bottom/.test(o.side)) ? 14 : 0; return { sc, X: (x) => x * sc + 58, Y: (y) => y * sc + 50 + top, W: S.w * sc + 116 + (lanes(S) ? 150 : 0), H: S.h * sc + 100 + top * 2 }; };
const f1 = (v) => v.toFixed(1), xml = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const TXT = (x, y, z, fill, t, w = 800) => `<text x="${f1(x)}" y="${f1(y)}" fill="${fill}" text-anchor="middle" direction="rtl" font-family="B,Tahoma,sans-serif" font-weight="${w}" font-size="${z}">${xml(t)}</text>`;
export const dot = (id, x, y, ref) => { const t = team(id), c = COL[t], n = label(id); return `<g ${ref ? `data-p="${xml(id)}"` : ''} transform="translate(${f1(x)} ${f1(y)})"><ellipse cx="0" cy="24" rx="25" ry="8" fill="#000" opacity=".22"/><circle cx="0" cy="0" r="26" fill="${c[0]}" stroke="${c[1]}" stroke-width="3.5"/>${TXT(0, 9.5, n.length > 2 ? 20 : 27, c[2], n)}</g>`; };
const BALL = `<circle cx="0" cy="0" r="11" fill="#fff" stroke="${DK}" stroke-width="3.5"/><circle cx="0" cy="0" r="3.6" fill="${DK}"/>`;
const cone = (x, y, k = 1) => `<path d="M${f1(x - 14 * k)} ${f1(y + 12 * k)}L${f1(x)} ${f1(y - 16 * k)}L${f1(x + 14 * k)} ${f1(y + 12 * k)}Z" fill="#F26B1D" stroke="#0B2A1C" stroke-width="1.5"/>`;
export function field(S, G) {
  const { sc, X, Y, W, H: HH } = G, x0 = X(0), y0 = Y(0), w = S.w * sc, h = S.h * sc; let b = '';
  for (let i = 0; i * 116 < W; i++) b += `<rect x="${i * 116}" y="0" width="${f1(Math.min(117, W - i * 116))}" height="${f1(HH)}" fill="${i % 2 ? '#37875D' : '#2F7D55'}"/>`;
  b += `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(w)}" height="${f1(h)}" fill="#fff" fill-opacity=".05" stroke="#fff" stroke-width="4"/>`;
  if (lanes(S)) [0, 0.206, 0.368, 0.632, 0.794].forEach((u, i, a) => { const p = Y(S.h * u), q = Y(S.h * (a[i + 1] ?? 1)), n = ['الطرف الأيسر', 'نصف المساحة الأيسر', 'العمق', 'نصف المساحة الأيمن', 'الطرف الأيمن'][i], l = i === 2 ? [n] : [n.replace(/ \S+$/, ''), n.split(' ').pop()]; if (i % 2) b += `<rect x="${f1(x0)}" y="${f1(p)}" width="${f1(w)}" height="${f1(q - p)}" fill="#fff" fill-opacity=".1"/>`; if (i) b += `<path d="M${f1(x0)} ${f1(p)}L${f1(x0 + w)} ${f1(p)}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3" stroke-dasharray="14 10"/>`; b += l.map((z, j) => TXT(x0 + w + 112, (p + q) / 2 + (l.length > 1 ? -5 + j * 29 : 8), 25, '#fff', z)).join(''); });
  if (S.w >= 58) b += `<path d="M${f1(x0 + w / 2)} ${f1(y0)}L${f1(x0 + w / 2)} ${f1(y0 + h)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>`;
  for (const o of S.items) {
    if (o.type === 'zone') b += `<rect x="${f1(X(o.x))}" y="${f1(Y(o.y))}" width="${f1((o.x2 - o.x) * sc)}" height="${f1((o.y2 - o.y) * sc)}" fill="#FFC39B" fill-opacity=".2" stroke="#FFC39B" stroke-width="3" stroke-dasharray="10 9"/>`;
    if (o.type === 'goal' || o.type === 'box') {
      const v = /left|right/.test(o.side), g = o.type === 'goal' ? o.size * sc : Math.min(40.3 * (v ? S.h : S.w) / 68, (v ? S.h : S.w) - 2) * sc, d = o.type === 'goal' ? 28 : 16.5 * (v ? S.h : S.w) / 68 * sc, c = (v ? Y(o.pos) : X(o.pos)) - g / 2, out = o.type === 'goal';
      const x = v ? (o.side === 'left' ? (out ? x0 - d : x0) : out ? x0 + w : x0 + w - d) : c, y = v ? c : o.side === 'top' ? (out ? y0 - d : y0) : out ? y0 + h : y0 + h - d;
      b += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(v ? d : g)}" height="${f1(v ? g : d)}" fill="#fff" fill-opacity="${out ? '.35' : '.04'}" stroke="#fff" stroke-width="${out ? 4 : 3}"/>`;
    }
    if (o.type === 'gate') b += cone(X(o.x), Y(o.y), 1.1) + cone(X(o.x2), Y(o.y2), 1.1);
    if (o.type === 'cone') b += cone(X(o.x), Y(o.y), 1.1);
    if (o.type === 'hurdle') b += `<path d="M${f1(X(o.x))} ${f1(Y(o.y) - 24)}L${f1(X(o.x))} ${f1(Y(o.y) + 24)}" fill="none" stroke="#FFC39B" stroke-width="7"/>`;
  }
  return b + [[0, 0], [S.w, 0], [0, S.h], [S.w, S.h]].map((c) => cone(X(c[0]), Y(c[1]), 0.85)).join('');
}
/** نجهز كل خط للرسم: مسار بالبكسل، مقصوص من الطرفين، ورقم الخطوة في مكان فاضٍ */
export function layout(L, G, dots) {
  const D = dots.map((p) => [G.X(p[0]), G.Y(p[1])]), B = [];
  const px = L.map((l) => l.p.map((p) => [G.X(p[0]), G.Y(p[1])])), st = (p) => p.length === 2;
  // تمريرة وراجعتها على نفس الطريق: نبعد الخطين عن بعض
  const Q = px.map((p, i) => { if (!st(p) || !px.some((q, j) => j !== i && st(q) && ((dist(p[0], q[1]) < 34 && dist(p[1], q[0]) < 34) || (dist(p[0], q[0]) < 34 && dist(p[1], q[1]) < 34)))) return p; const d = dist(...p) || 1, same = px.slice(0, i).filter((q) => st(q) && dist(p[0], q[0]) < 34 && dist(p[1], q[1]) < 34).length, o = 9 + same * 18, x = -(p[1][1] - p[0][1]) / d * o, y = (p[1][0] - p[0][0]) / d * o; return p.map((q) => [q[0] + x, q[1] + y]); });
  const out = L.map((l, i) => {
    const p = Q[i], d = plen(p) || 1, end = /run|drib|shot/.test(l.k) ? 5 : 34; let s = 34, e = end;
    if (d - s - e < 40) { s = Math.min(30, d * 0.3); e = Math.min(end, d * 0.3); }
    const me = D.map((q) => [q, dist(q, p[0])]).sort((a, b) => a[1] - b[1])[0]; let z = d - e; while (z - s > 44 && D.some((q) => !(me && q === me[0]) && dist(q, along(p, z / d)) < 33)) z -= 3;
    const N = Math.max(2, Math.round((z - s) / 3)); return { ...l, q: Array.from({ length: N + 1 }, (_, k) => along(p, (s + (z - s) * k / N) / d)) };
  });
  out.forEach((l, i) => { let b = null, m = -1e9; const n = l.q.length; for (const w of [0.48, 0.38, 0.58, 0.3, 0.68, 0.22, 0.78]) for (const o of [24, -24, 32, -32, 46, -46]) { const k = Math.min(n - 2, Math.round(w * n)), a = l.q[k], c = l.q[k + 1], d = dist(a, c) || 1, p = [a[0] - (c[1] - a[1]) / d * o, a[1] + (c[0] - a[0]) / d * o], v = Math.min(4, ...D.map((q) => dist(q, p) - 46), ...B.map((q) => dist(q, p) - 40), ...out.map((g, j) => (j === i ? 9 : Math.min(...g.q.filter((_, y) => y % 4 === 0).map((q) => dist(q, p))) - 20))); if (v > m + 0.01) { m = v; b = p; } } l.c = b; B.push(b); });
  return out;
}
export function line(l, f = 1) {
  const N = l.q.length - 1, M = Math.max(1, Math.round(N * f)), L = N * 3, w = l.k === 'drib' ? Math.max(2, Math.round(L / 26)) : 0; let p = '', b, dx = 1, dy = 0;
  for (let i = 0; i <= M; i++) { b = l.q[i]; const a = i < N ? b : l.q[i - 1], c = i < N ? l.q[i + 1] : b, d = dist(a, c) || 1; dx = (c[0] - a[0]) / d; dy = (c[1] - a[1]) / d; const o = w && i && i < N - 5 ? 8 * Math.sin(i / (N - 5) * Math.PI * 2 * w) : 0; p += (i ? 'L' : 'M') + f1(b[0] - dy * o) + ' ' + f1(b[1] + dx * o); }
  const k = l.k === 'shot' ? 25 : L < 60 ? 16 : 19, q = (x, y) => `${f1(b[0] + dx * x - dy * y)} ${f1(b[1] + dy * x + dx * y)}`;
  return `<path d="${p}" fill="none" stroke="${IV}" stroke-width="${l.k === 'shot' ? 7 : 4.5}"${l.k === 'run' ? ' stroke-dasharray="11 8"' : ''}/>` + (f > 0.96 ? `<path d="M${q(4, 0)}L${q(-k, k * 0.45)}L${q(-k, -k * 0.45)}Z" fill="${IV}"/>` : '') + (f > 0.4 ? `<g transform="translate(${f1(l.c[0])} ${f1(l.c[1])})"><circle cx="0" cy="0" r="18" fill="#FFC39B" stroke="${DK}" stroke-width="2.5"/>${TXT(0, 8, 24, DK, String(l.n))}</g>` : '');
}
const link = (R, Q, G) => R.map((g) => [...g].sort((a, b) => Q[a][1] - Q[b][1])).filter((g) => g.length > 1).map((g) => 'M' + g.map((n) => f1(G.X(Q[n][0])) + ' ' + f1(G.Y(Q[n][1]))).join('L')).join('');
const LK = (d, a = '') => `<path class="lk"${a} d="${d}" fill="none" stroke="#fff" stroke-opacity=".95" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>`;
const bxy = (S, G, b, P) => { const p = b.h ? P[b.h] : b.p, o = b.h ? 1 : 0; return [G.X(p[0]) + 22 * o, G.Y(p[1]) + 19 * o]; };
const wrap = (G, x, k = '') => `<svg viewBox="0 0 ${f1(G.W)} ${f1(G.H)}" ${k}>${x}</svg>`;
/** صورة ثابتة: كل الخطوات، أو خطوة واحدة فقط */
export function still(S, only = null, C = compile(S)) {
  const G = geo(S), c = only === null ? null : C.steps[only], P = c ? c.b0 : Object.fromEntries(S.players.map((p) => [p.id, [p.x, p.y]])), L = layout(c ? c.lines : C.steps.flatMap((s) => s.lines), G, Object.values(P)), B = c ? c.ball0 : S.balls.map((h) => ({ h })), us = Object.fromEntries(Object.entries(P).filter(([i]) => team(i) === 'us'));
  return wrap(G, field(S, G) + (S.units.length ? LK(link(KEEP([us], S.units)[0], us, G)) : '') + L.map((l) => line(l)).join('') + S.players.map((p) => dot(p.id, G.X(P[p.id][0]), G.Y(P[p.id][1]), 1)).join('') + B.filter((b) => !b.dead).map((b) => { const q = bxy(S, G, b, P); return `<g transform="translate(${f1(q[0])} ${f1(q[1])})">${BALL}</g>`; }).join(''), `role="img" aria-label="${xml(S.title)}"`);
}
/** الفيديو: الخطوط ترتسم أولًا بترتيب الخطوات، ثم يتحرك اللاعبون على نفس المسارات بدون خطوط */
export function movie(el, S, C = compile(S)) {
  const G = geo(S), LD = 1.15, F = [], cap = (k, d, ic, tx, o = {}) => { F.push({ k, t0: T, t1: (T += d), ic, tx, ...o }); }, rd = (s) => 1.8 + s.length / 14, P0 = Object.fromEntries(S.players.map((p) => [p.id, [p.x, p.y]])); let T = 0;
  const all = layout(C.steps.flatMap((s) => s.lines), G, Object.values(P0)), own = C.steps.map((s) => layout(s.lines, G, Object.values(s.b0)));
  if (S.goal) cap('goal', rd(S.goal), 'الهدف', S.goal); if (S.org) cap('org', rd(S.org), 'التنظيم', S.org);
  if (all.length) cap('plan', 0.4 + C.steps.length * 0.55 + 1.5, 'الخطة', 'تابع الأرقام: كل رقم خطوة');
  C.steps.forEach((c, i) => { const tx = S.steps[i].text; cap('ex', Math.max(LD + c.end + 0.5, 1 + tx.length / 17), i + 1, tx, { i }); });
  const lastEx = T; S.points.forEach((p, i) => cap('pt', Math.max(3, rd(p)), S.points.length > 1 ? 'نقطة ' + (i + 1) : 'نقطة', p));
  const us = S.players.filter((p) => team(p.id) === 'us').map((p) => p.id), X0 = F.find((f) => f.k === 'ex')?.t0 ?? 0;
  const st = (t) => { let f = F.filter((x) => x.k === 'ex' && x.t0 <= t).pop() ?? F.find((x) => x.k === 'ex'); return f ? [C.steps[f.i], Math.max(0, t - f.t0 - LD), f] : [null, 0, null]; }, at = (id, t) => { const [c, u] = st(t); return c ? c.at(id, u) : P0[id]; };
  const keep = S.units.length ? KEEP(Array.from({ length: Math.ceil((lastEx - X0) * 5) + 1 }, (_, i) => Object.fromEntries(us.map((n) => [n, at(n, X0 + i / 5)]))), S.units) : null;
  // الكرات: نتبع كل حدث في الخطوة ونحسب مكان الكرة
  const ballsAt = (t) => { const [c, u, f] = st(t); if (!c) return S.balls.map((h) => [...bxy(S, G, { h }, P0), 1]); const B = c.ball0.filter((b) => !b.dead).map((b) => ({ ...b })); let hide = 0;
    for (const e of c.ev) { if (u < e.t0) break; if (e.k === 'take') { B.push({ h: e.who }); continue; } if (e.k === 'win') { const b = B.find((q) => q.h === e.from) ?? B.find((q) => q.p); if (b) { b.h = e.who; delete b.p; } continue; } const b = B.find((q) => q.h === e.who); if (!b) continue; delete b.h; if (u < e.t1) { b.fly = [e, (u - e.t0) / (e.t1 - e.t0)]; } else if (e.to) b.h = e.to; else { b.p = e.b; b.in = e.goal ? cl((u - e.t1) / 0.2) : 0; const r = Object.keys(c.segs).find((id) => !e.goal && dist(c.at(id, u), e.b) < 2.2 && c.segs[id].some((g) => u >= g.t1 - 0.05)); if (r) b.h = r; } }
    return B.map((b) => { if (b.fly) { const [e, v] = b.fly, q = 1 - (1 - v) * (1 - v * 0.3), o = Math.abs(2 * v - 1) ** 3, x = e.a[0] + (e.b[0] - e.a[0]) * q, y = e.a[1] + (e.b[1] - e.a[1]) * q, k = e.goal ? 1 - v : o; return [G.X(x) + 22 * k, G.Y(y) + 19 * k, e.k === 'lob' ? 1 + 0.7 * Math.sin(Math.PI * v) : 1]; } return [...bxy(S, G, b, new Proxy({}, { get: (_, id) => c.at(id, u) })), 1]; }); };
  const nb = Math.max(1, S.balls.length + S.steps.flatMap((s) => s.do).filter((a) => a.act === 'take').length);
  el.innerHTML = wrap(G, `<g>${field(S, G)}</g>${LK('', ' data-u="lk"')}<g data-u="ln"></g><g data-u="rg"></g>${S.players.map((p) => dot(p.id, 0, 0, 1)).join('')}${Array.from({ length: nb }, () => `<g data-u="ball" visibility="hidden">${BALL}</g>`).join('')}`);
  const $ = (q) => el.querySelector(`[data-u="${q}"]`), lk = $('lk'), ln = $('ln'), rg = $('rg'), N = S.players.map((p) => [p.id, [...el.querySelectorAll('[data-p]')].find((e) => e.dataset.p === p.id)]), BN = [...el.querySelectorAll('[data-u="ball"]')];
  return { dur: T + 0.8, F, S, C, svg: el.firstElementChild, set(t) {
    t = cl(t, 0, T + 0.8); const f = F.find((x) => t < x.t1) ?? F[F.length - 1]; if (!f) return null; const q = f.k === 'pt' ? lastEx - 0.01 : f.k === 'ex' ? t : f.k === 'goal' || f.k === 'org' || f.k === 'plan' ? -1 : t, u = t - f.t0; let o = 0;
    if (f.k === 'plan') { ln.innerHTML = all.map((l) => { const v = ease(cl((u - 0.3 - (l.n - 1) * 0.55) / 0.47)); return v > 0.02 ? line(l, v) : ''; }).join(''); o = cl((f.t1 - t) / 0.3); } else if (f.k === 'ex' && u < LD) { ln.innerHTML = own[f.i].map((l) => line(l, Math.max(0.03, ease(cl(u / 0.5))))).join(''); o = cl((LD - u) / 0.2); } else if (ln.firstChild) ln.innerHTML = '';
    ln.setAttribute('opacity', o); const p = Object.fromEntries(N.map(([id]) => [id, q < 0 ? P0[id] : at(id, q)]));
    N.forEach(([id, e]) => e.setAttribute('transform', `translate(${f1(G.X(p[id][0]))} ${f1(G.Y(p[id][1]))})`)); const B = q < 0 ? S.balls.map((h) => [...bxy(S, G, { h }, P0), 1]) : ballsAt(q);
    BN.forEach((e, i) => { e.setAttribute('visibility', B[i] ? 'visible' : 'hidden'); if (B[i]) e.setAttribute('transform', `translate(${f1(B[i][0])} ${f1(B[i][1])}) scale(${f1(B[i][2])})`); });
    if (keep) { lk.setAttribute('d', link(keep[cl(Math.round((q - X0) * 5), 0, keep.length - 1)], p, G)); lk.setAttribute('opacity', 1 - o); }
    rg.innerHTML = f.k === 'ex' ? [...new Set(S.steps[f.i].do.map((a) => a.who))].filter((id) => p[id]).map((id) => `<ellipse cx="${f1(G.X(p[id][0]))}" cy="${f1(G.Y(p[id][1]) + 3)}" rx="43" ry="36" fill="none" stroke="#FFC39B" stroke-width="7"/>`).join('') : '';
    return f;
  } };
}

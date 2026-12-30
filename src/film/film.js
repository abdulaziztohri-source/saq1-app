/** فيديو بأسلوب خانة الفيديوهات: غلاف، ثم ملعب بخطوط الربط والحركة، وتحته الشرح، ثم الختام.
 *  نفس الرسم يشتغل داخل الصفحة وينحفظ MP4 في جهاز المدرب. */
import { encode, canvas, logo, fonts, out } from '../draw/export.js';
import LD from '../../public/assets/logo-d.svg';
import LV from '../../public/assets/logo-v.svg';

const W = 1920, H = 1080, F = 'B,Tahoma,sans-serif', DK = '#0C3A26', OR = '#F26B1D', MT = '#8ED3B2', IN = '#0B2A1C', PE = '#FFC39B';
export const iso = (s) => String(s ?? '').replace(/[\u2066-\u2069]/g, '').replace(/<br>/g, '\n').replace(/\d+(-\d+)+/g, '\u2066$&\u2069');
export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)), hyp = Math.hypot;
/** وقت قراءة السطر، نفس مقاطع الخانة */
export const rd = (s) => 1.8 + String(s ?? '').length / 14;
/* ---------- رسم SVG على canvas ---------- */
const at = (e, k) => { for (let q = e; q && q.nodeType === 1; q = q.parentNode) { const v = q.getAttribute(k); if (v !== null) return v; if (q.tagName === 'svg') break; } return null; };
const num = (e, k, d = 0) => { const v = e.getAttribute(k); return v === null ? d : parseFloat(v) || 0; };
export function paint(c, e, w = 1) {
  const T = e.tagName; if (T === 'style' || e.classList.contains('lk') && document.documentElement.classList.contains('nolk')) return;
  const o = e.style.opacity || e.getAttribute('opacity'); if (o && +o <= 0.004) return;
  c.save(); const t = e.getAttribute('transform') ?? ''; let m;
  if ((m = t.match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/))) c.translate(+m[1], +m[2]);
  if ((m = t.match(/scale\(([-\d.]+)\)/))) c.scale(+m[1], +m[1]);
  if (o) c.globalAlpha *= +o;
  if (T === 'g' || T === 'svg') for (const k of e.children) paint(c, k, w);
  else if (T === 'text') {
    const s = e.style, n = e.classList.contains('n'); c.font = `800 ${parseFloat(s.fontSize) || 27}px ${F}`; c.textAlign = n ? 'center' : 'left'; c.direction = n ? 'rtl' : 'ltr'; if (!n && 'letterSpacing' in c) c.letterSpacing = `${(parseFloat(s.fontSize) || 27) * 0.04}px`;
    c.fillStyle = at(e, 'fill') ?? '#fff'; c.fillText(e.textContent, num(e, 'x'), num(e, 'y'));
  } else {
    const p = new Path2D(T === 'path' ? e.getAttribute('d') ?? '' : undefined);
    if (T === 'rect') p.rect(num(e, 'x'), num(e, 'y'), num(e, 'width'), num(e, 'height'));
    if (T === 'circle') p.arc(num(e, 'cx'), num(e, 'cy'), num(e, 'r'), 0, 7);
    if (T === 'ellipse') p.ellipse(num(e, 'cx'), num(e, 'cy'), num(e, 'rx'), num(e, 'ry'), 0, 0, 7);
    const f = at(e, 'fill') ?? '#000', s = at(e, 'stroke'), a = c.globalAlpha;
    if (f !== 'none') { c.globalAlpha = a * +(at(e, 'fill-opacity') ?? 1); c.fillStyle = f; c.fill(p); }
    if (s && s !== 'none') { c.globalAlpha = a * +(at(e, 'stroke-opacity') ?? 1); c.strokeStyle = s; c.lineWidth = +(at(e, 'stroke-width') ?? 1) * w; c.lineJoin = at(e, 'stroke-linejoin') ?? 'miter'; c.lineCap = at(e, 'stroke-linecap') ?? 'butt'; c.setLineDash((at(e, 'stroke-dasharray') ?? '').split(/[ ,]+/).filter(Boolean).map(Number)); c.stroke(p); }
  }
  c.restore();
}
const TMP = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
export const paintStr = (c, s, w) => { TMP.innerHTML = s; paint(c, TMP, w); };
/* ---------- قطع الرسم ---------- */
const txt = (c, s, x, y, z, col, al = 'center', wt = 800) => { c.font = `${wt} ${z}px ${F}`; c.textAlign = al; c.direction = 'rtl'; c.fillStyle = col; c.fillText(s, x, y); };
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
export function dot(c, x, y, { n = '', fill = DK, ring = MT, ink = '#d9f5e6', name = '' }) {
  c.save(); c.globalAlpha *= 0.22; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y + 24, 25, 8, 0, 0, 7); c.fill(); c.restore();
  c.beginPath(); c.arc(x, y, 26, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = 3.5; c.strokeStyle = ring; c.stroke(); if (n !== '') txt(c, n, x, y + 10, 27, ink);
  if (name) { c.font = `800 21px ${F}`; c.textAlign = 'center'; c.direction = 'rtl'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = IN; c.strokeText(name, x, y + 50); c.fillStyle = '#fff'; c.fillText(name, x, y + 50); }
}
export const ball = (c, x, y, k = 1) => { c.lineWidth = 3.5 * k; c.beginPath(); c.arc(x, y, 11 * k, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = DK; c.stroke(); c.beginPath(); c.arc(x, y, 3.6 * k, 0, 7); c.fillStyle = DK; c.fill(); };
export const ring = (c, x, y) => { c.lineWidth = 7; c.strokeStyle = PE; c.beginPath(); c.ellipse(x, y + 3, 43, 36, 0, 0, 7); c.stroke(); };
export const badge = (c, x, y, n) => { c.beginPath(); c.arc(x, y, 18, 0, 7); c.fillStyle = PE; c.fill(); c.lineWidth = 2.5; c.strokeStyle = DK; c.stroke(); txt(c, String(n), x, y + 8, 24, DK); };
const LN5 = ['الطرف الأيسر', 'نصف المساحة الأيسر', 'العمق', 'نصف المساحة الأيمن', 'الطرف الأيمن'], LF = [0, 0.206, 0.368, 0.632, 0.794, 1];
/** الملعب الكامل: الهجوم إلى اليمين، وممرات الملعب الخمسة بأسمائها */
export const PX = { s: 712 / 68, x: 960 - 712 / 68 * 52.5, y: 477 - 356 };
export function pitch(c) {
  const { s, x, y } = PX, w = 105 * s, h = 712, r = (a, b, p, q) => c.strokeRect(x + a * s, y + b * s, p * s, q * s); c.save();
  c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x, y, w, h); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(x, y, w, h);
  LN5.forEach((q, i) => { const a = y + h * LF[i], b = y + h * LF[i + 1]; if (i % 2) { c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x, a, w, b - a); } if (i) { c.save(); c.globalAlpha = 0.8; c.lineWidth = 3; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(x, a); c.lineTo(x + w, a); c.stroke(); c.restore(); }
    (i === 2 ? [q] : [q.replace(/ \S+$/, ''), q.split(' ').pop()]).forEach((z, j, l) => txt(c, z, x + w + 128, (a + b) / 2 + (l.length > 1 ? -5 + j * 29 : 8), 25, '#fff')); });
  c.lineWidth = 3; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke(); c.beginPath(); c.arc(x + w / 2, y + h / 2, 9.15 * s, 0, 7); c.stroke(); r(0, 13.85, 16.5, 40.3); r(88.5, 13.85, 16.5, 40.3); r(0, 24.85, 5.5, 18.3); r(99.5, 24.85, 5.5, 18.3); c.globalAlpha = 1;
  for (const a of [x - 28, x + w]) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(a, y + h / 2 - 3.65 * s, 28, 7.3 * s); c.lineWidth = 4; c.strokeRect(a, y + h / 2 - 3.65 * s, 28, 7.3 * s); }
  for (const [a, b] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { c.beginPath(); c.moveTo(a - 12, b + 10); c.lineTo(a, b - 13.6); c.lineTo(a + 12, b + 10); c.closePath(); c.fillStyle = OR; c.fill(); c.lineWidth = 1.5; c.strokeStyle = IN; c.stroke(); }
  c.restore();
}
/** اسم التشكيل كبيرًا في زاوية لا يمر بها لاعب ولا سهم */
export function corner(n, Q) {
  const { s, x, y } = PX, x1 = x + 105 * s, y1 = y + 712;
  for (const z of [74, 60, 48, 38]) { const w = n.length * z * 0.6, h = z * 0.78; for (const [a, b] of [[x + 26, y1 - 24], [x1 - 26 - w, y1 - 24], [x + 26, y + 24 + h], [x1 - 26 - w, y + 24 + h]]) if (!Q.some((p) => p[0] > a - 40 && p[0] < a + w + 40 && p[1] > b - h - 38 && p[1] < b + 38)) return [a, b, z]; }
  return null;
}
export const shape = (c, n, p) => { if (!n || !p) return; c.font = `800 ${p[2]}px ${F}`; c.textAlign = 'left'; c.direction = 'ltr'; c.fillStyle = '#fff'; if ('letterSpacing' in c) c.letterSpacing = `${p[2] * 0.04}px`; c.fillText(n, p[0], p[1]); if ('letterSpacing' in c) c.letterSpacing = '0px'; };
/** الخط ينمو من لاعب إلى زميله (g)، ثم ينسحب بنفس الاتجاه (o) */
const grow = (d,g=1,o=0)=> {if(g>=1&&o<=0)return d;if(g<=0||o>=1)return'';const z=u=>u<=0?0:u>=1?1:u*u*(3-2*u);g=z(g);o=z(o);return d.split('M').filter(Boolean).flatMap(s=>{const q=s.replace('Z','').split('L').map(p=>p.trim().split(/[ ,]+/).map(Number));if(s.includes('Z'))q.push(q[0]);return q.slice(1).map((b,i)=>{const a=q[i],m=u=>(a[0]+(b[0]-a[0])*u).toFixed(2)+' '+(a[1]+(b[1]-a[1])*u).toFixed(2);return'M'+m(o)+'L'+m(g)})}).join('')};
export const links = (c, d, g = 1, o = 0) => { if (g <= 0 || o >= 1 || document.documentElement.classList.contains('nolk')) return; c.save(); c.globalAlpha *= 0.95 * (0.35 + 0.65 * Math.min(1, g)) * (1 - 0.5 * Math.max(0, o)); c.strokeStyle = '#fff'; c.lineWidth = 4.5; c.lineJoin = c.lineCap = 'round'; c.stroke(new Path2D(grow(d, g, o))); c.restore(); };
/** سهم متقطع لحركة لاعب بدون كرة */
export function run(c, a, b, q, o = 1) {
  const d = hyp(b[0] - a[0], b[1] - a[1]), n = (d - 42) * q; if (d < 60 || n < 18 || o <= 0) return; const ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, x = a[0] + ux * 36, y = a[1] + uy * 36, ex = x + ux * n, ey = y + uy * n; c.save(); c.globalAlpha *= o; c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 4.5; c.setLineDash([11, 8]);
  c.beginPath(); c.moveTo(x, y); c.lineTo(ex - ux * 14, ey - uy * 14); c.stroke(); c.beginPath(); c.moveTo(ex + ux * 4, ey + uy * 4); c.lineTo(ex - ux * 19 - uy * 8.5, ey - uy * 19 + ux * 8.5); c.lineTo(ex - ux * 19 + uy * 8.5, ey - uy * 19 - ux * 8.5); c.fill(); c.restore();
}
/** مشهد التشكيلة: الشكل الأساسي، ثم مع الكرة، ثم بدونها. الأسهم أولًا ثم الحركة، وحلقة على من يتغير مكانه.
 *  o: {P:[3 × {رقم:[x,y] بالبكسل}], lk:(أماكن,حالة)=>مسار الربط, nm:[3], cap:[3 × [ic,sm,tx]], idea:(أرقام,حالة)=>نص, dot:رقم=>شكل اللاعب, gk} */
export function shapes(o) {
  const mov = (i, j) => { const I = Object.keys(o.P[0]).filter((n) => n !== o.gk), D = I.map((n) => [0, 1].map((z) => o.P[j][n][z] - o.P[i][n][z])), m = [0, 1].map((z) => { const v = D.map((d) => d[z]).sort((a, b) => a - b); return (v[4] + v[5]) / 2; }), L = I.map((n, z) => [n, hyp(D[z][0] - m[0], (D[z][1] - m[1]) * 1.3)]).sort((a, b) => b[1] - a[1]); return L.filter((q) => q[1] > 7 * PX.s && q[1] > L[0][1] * 0.6).slice(0, 3).map((q) => q[0]); };
  const S = []; let T = 0; const add = (i, j, k, d, cap, mv = []) => { S.push({ i, j, k, t: T, d, cap, mv }); T += d; };
  add(0, 0, 'hold', rd(o.cap[0][2]) + 0.6, o.cap[0]); for (const [i, j] of [[0, 1], [1, 2]]) { const mv = mov(i, j); if (mv.length) add(i, j, 'idea', Math.max(2.6, rd(o.idea(mv, j)) - 0.6), ['الفكرة', o.cap[j][1], o.idea(mv, j)], mv); add(i, j, 'move', 1.7, o.cap[j], mv); add(j, j, 'hold', rd(o.cap[j][2]), o.cap[j], mv); } T += 0.4;
  const cn = o.nm.map((n) => (n ? corner(n, o.P.flatMap((p) => Object.values(p))) : null));
  return { dur: T, stat: pitch, dyn(c, t) {
    const s = S.findLast((q) => t >= q.t) ?? S[0], u = t - s.t, e = s.k === 'move' ? ease(u / 1.6) : 0, A = o.P[s.i], B = o.P[s.j], P = {}; for (const n in A) P[n] = [0, 1].map((z) => A[n][z] + (B[n][z] - A[n][z]) * e);
    const k = s.k === 'idea' ? s.i : s.j, hd = s.k === 'hold'; shape(c, o.nm[k], cn[k]); if (hd) links(c, o.lk(P, k), u / 0.6, s === S.at(-1) ? 0 : (u - s.d + 0.5) / 0.5);
    if (s.k === 'idea') for (const n of s.mv) run(c, A[n], B[n], ease(u / 0.9), cl((s.d - u) / 0.3));
    if (s.k !== 'idea') for (const n of s.mv) ring(c, ...P[n]); for (const n in P) dot(c, ...P[n], o.dot(n)); return { ic: s.cap[0], sm: s.cap[1], tx: s.cap[2] };
  } };
}
/* ---------- الإطار: العنوان ودليل الخطوط فوق، والشرح تحت ---------- */
let LG = {}; const pic = (s) => { const [, , w, h] = s.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number); return logo('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.replace('<svg ', `<svg width="${w}" height="${h}" `))); };
const load = async () => { if (!LG.d) { const [d, v] = await Promise.all([LD, LV].map(pic)); LG = { d, v }; } await Promise.all([fonts(), document.fonts.load('700 30px B', 'أ1').catch(() => {})]); };
const KEYS = { pass: 'تمريرة', run: 'جري بدون كرة', drib: 'جري بالكرة', shot: 'تسديد' };
function chrome(c, s) {
  for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#37875D' : '#2F7D55'; c.fillRect(i * 120, 0, 121, H); }
  const t = iso(s.name), g = iso(s.tag); let z = 33; const w = () => { c.font = `800 ${z}px ${F}`; return c.measureText(t).width + c.measureText(g).width + 16; }, k = [...['pass', 'run', 'drib', 'shot'].filter((q) => s.ks?.includes(q)), 'us', ...(s.ks?.includes('op') ? ['op'] : [])];
  c.font = `700 20px ${F}`; const nm = (q) => KEYS[q] ?? (q === 'us' ? 'فريقنا' : 'المنافس'), wd = k.map((q) => c.measureText(nm(q)).width + (KEYS[q] ? 52 : 28)), L = wd.reduce((a, b) => a + b, 0) + 20 * (k.length - 1) + 36, room = 1484 - (k.length > 1 ? L + 20 : 0) - 49; while (w() > room && z > 18) z--; const tw = w();
  box(c, 1702 - tw - 49, 14, tw + 49, 64, 8, DK); c.fillStyle = OR; c.fillRect(1693, 14, 9, 64); txt(c, g, 1673, 46 + z * 0.36, z, MT, 'right'); const gw = c.measureText(g).width; txt(c, t, 1673 - gw - 16, 46 + z * 0.36, z, '#fff', 'right');
  if (k.length < 2) return; box(c, 218, 14, L, 64, 8, DK); let x = 218 + L - 18;
  k.forEach((q, i) => { c.save(); c.strokeStyle = '#fff'; c.lineWidth = q === 'shot' ? 6 : 3; if (KEYS[q]) { c.translate(x - 44, 39); c.beginPath(); if (q === 'drib') { c.moveTo(2, 7); for (let a = 0; a < 40; a += 1) c.lineTo(2 + a, 7 - 4.5 * Math.sin(a / 8 * Math.PI)); } else { if (q === 'run') c.setLineDash([7, 5]); c.moveTo(2, 7); c.lineTo(42, 7); } c.stroke(); } else { c.beginPath(); c.arc(x - 10, 46, 8.5, 0, 7); c.fillStyle = q === 'us' ? s.col ?? DK : '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = q === 'us' ? MT : IN; c.stroke(); } c.restore(); txt(c, nm(q), x - (KEYS[q] ? 52 : 28), 53, 20, '#fff', 'right', 700); x -= wd[i] + 20; });
}
/** يقسم النص على السطور مثل ما كتبه المدرب */
const wrap = (c, t, w) => t.split('\n').flatMap((p) => { const o = ['']; for (const q of p.split(' ')) { const s = `${o.at(-1)} ${q}`.trim(); if (o.at(-1) && c.measureText(s).width > w) o.push(q); else o[o.length - 1] = s; } return o; });
const MC = document.createElement('canvas').getContext('2d'), Z = [[32, 3], [40, 2], [48, 2]], TW = 880;
/** كلام طويل: صفحات متتابعة بنفس السطور، ولا نحذف منه شيئًا */
export const pages = (t, z = 1) => { MC.font = `800 ${Z[z][0]}px ${F}`; const l = wrap(MC, iso(t), TW), o = []; for (let i = 0; i < l.length; i += Z[z][1]) o.push(l.slice(i, i + Z[z][1]).join('\n')); return o; };
const fitC = new Map();
function bar(c, { ic, sm = '', tx = '', sub = '', z = null, col = 0 }) {
  c.save(); c.shadowColor = '#0004'; c.shadowBlur = 20; c.shadowOffsetY = 6; box(c, 218, 884, 1484, 172, 14, '#fff'); c.restore(); c.save(); c.beginPath(); c.roundRect(218, 884, 1484, 172, 14); c.clip(); c.fillStyle = OR; c.fillRect(1686, 884, 16, 172); c.restore();
  if (LG.d) { const w = 250, h = w * LG.d.height / LG.d.width; c.drawImage(LG.d, 244, 970 - h / 2, w, h); c.fillStyle = '#CADBD1'; c.fillRect(520, 970 - h / 2, 2, h); }
  ic = iso(ic); let bz = 36; c.font = `800 36px ${F}`; const bw = Math.max(98, c.measureText(ic).width + 48); while (c.measureText(ic).width > bw - 30) c.font = `800 ${--bz}px ${F}`; box(c, 1660 - bw, 921, bw, 98, 49, col ? OR : '#1B7A4E'); txt(c, ic, 1660 - bw / 2, 970 + bz * 0.36, bz, col ? IN : '#fff');
  const x = 1660 - bw - 28, w = x - 548, key = [ic, tx, sub, z, sm ? 1 : 0].join('|'); let q = fitC.get(key);
  if (!q) { let f = z === null ? 40 : Z[z][0], l, m; for (; ; f--) { c.font = `800 ${f}px ${F}`; l = wrap(c, iso(tx), w); const g = Math.min(26, f - 4); c.font = `700 ${g}px ${F}`; m = sub ? wrap(c, iso(sub), w) : []; if ((sm ? 29 : 0) + l.length * f * 1.3 + m.length * g * 1.3 <= 156 || f <= 17) { q = { f, l, m, g }; break; } } if (fitC.size > 400) fitC.clear(); fitC.set(key, q); }
  let y = 970 - ((sm ? 29 : 0) + q.l.length * q.f * 1.3 + q.m.length * q.g * 1.3) / 2; if (sm) { txt(c, iso(sm), x, y + 23, 24, '#1B7A4E', 'right', 700); y += 29; }
  for (const s of q.l) { txt(c, s, x, y + q.f, q.f, IN, 'right'); y += q.f * 1.3; } for (const s of q.m) { txt(c, s, x, y + q.g, q.g, '#1B7A4E', 'right', 700); y += q.g * 1.3; }
}
/** غلاف وختام وصفحة قائمة، على خلفية الهوية */
export const page = (o) => ({ dur: o.dur ?? 3.5, full: true, stat() {}, dyn(c, t) {
  c.fillStyle = '#155C3B'; c.fillRect(0, 0, W, H); const a = o.list ? 0 : 1, v = LG.v;
  if (!o.list) { const w = o.end ? 760 : 560, h = v ? w * v.height / v.width : 0, z = 96, l = o.t ? (c.font = `800 ${z}px ${F}`, wrap(c, iso(o.t), 1500)) : [], all = h + (l.length ? 44 + l.length * 120 : 0) + (o.s ? 58 : 0) + 34; let y = 540 - all / 2; if (v) c.drawImage(v, 960 - w / 2, y, w, h); y += h; if (l.length) { y += 44; for (const s of l) { txt(c, s, 960, y + 92, z, '#fff'); y += 120; } } if (o.s) { txt(c, iso(o.s), 960, y + 44, 44, MT, 'center', 700); y += 58; } box(c, 900, y + 26, 120, 8, 4, OR); }
  else { txt(c, iso(o.t), 960, 150, 72, MT); box(c, 900, 184, 120, 8, 4, OR); const n = o.list.length, g = Math.min(130, 780 / n), z = Math.min(48, g * 0.42), y0 = 250 + (780 - n * g) / 2; o.list.forEach((s, i) => { const q = cl((t - 0.3 - i * (o.gap ?? 1)) / 0.4); if (!q) return; c.save(); c.globalAlpha = q; const y = y0 + i * g + g / 2; box(c, 260, y - g * 0.43, 1400, g * 0.86, 14, DK); c.beginPath(); c.arc(1600, y, g * 0.32, 0, 7); c.fillStyle = OR; c.fill(); txt(c, String(i + 1), 1600, y + z * 0.36, z, IN); let f = z, l; for (; ; f--) { c.font = `800 ${f}px ${F}`; l = wrap(c, iso(s), 1230); if (l.length * f * 1.25 <= g * 0.8 || f < 16) break; } l.forEach((r, j) => txt(c, r, 1530, y + f * 0.36 + (j - (l.length - 1) / 2) * f * 1.25, f, '#fff', 'right')); c.restore(); }); }
  return a ? { ic: '', tx: [o.t, o.s].filter(Boolean).join('\n') } : { ic: '', sm: o.t, tx: o.list[cl(Math.floor((t - 0.3) / (o.gap ?? 1)), 0, o.list.length - 1)] };
} });
/** يجمع المشهد مع إطاره. النسخة s: حجم اللوحة بالنسبة إلى 1920 */
const maker = (k) => { const c = k.getContext('2d', { alpha: false }), bg = Object.assign(document.createElement('canvas'), { width: k.width, height: k.height }), b = bg.getContext('2d', { alpha: false }), s = k.width / W; let was = null; return (sc, m, t) => { if (was !== m) { was = m; if (!m.full) { b.setTransform(s, 0, 0, s, 0, 0); chrome(b, sc); m.stat(b); } } c.setTransform(1, 0, 0, 1, 0, 0); if (!m.full) c.drawImage(bg, 0, 0); c.setTransform(s, 0, 0, s, 0, 0); const f = m.dyn(c, Math.min(t, m.dur - 1e-3)); if (!m.full) { if (f.tg) { c.font = `800 46px ${F}`; const w = c.measureText(f.tg).width + 72; box(c, 960 - w / 2, 96, w, 68, 12, OR); txt(c, f.tg, 960, 146, 46, IN); } bar(c, f); } return f; }; };
/* ---------- المشغّل داخل الصفحة ---------- */
const CSS = `.flm{margin-top:14px;max-width:1000px}.flm .fs{position:relative;aspect-ratio:16/9;background:#155C3B;border-radius:14px 14px 0 0;overflow:hidden}.flm canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.flm .fb{position:absolute;inset:0;width:100%;height:100%;min-height:0;border:0;padding:0;background:none;cursor:pointer;display:grid;place-items:end;padding:0 0 22px 22px;border-radius:inherit}@media(max-width:820px){.flm .fb{padding:0 0 10px 10px!important}.flm .fb i{scale:.7;transform-origin:0 100%}}.flm .fb i{width:84px;height:84px;border-radius:50%;background:#F26B1D;display:grid;place-items:center;box-shadow:0 6px 24px #0006}.flm .fb i::after{content:"";border:solid transparent;border-width:17px 0 17px 28px;border-left-color:#0B2A1C;margin-left:8px}.flm.on .fb i{opacity:0}.flm .fb:focus-visible{outline:4px solid #F26B1D;outline-offset:-4px}
.flm .fc{display:none;background:#fff;color:#0B2A1C;border-right:8px solid #F26B1D;padding:10px 14px;gap:12px;align-items:center;min-height:112px}.flm .fc i{flex:none;min-width:46px;height:46px;border-radius:23px;background:#1B7A4E;color:#fff;font:800 17px/46px B,Tahoma,sans-serif;text-align:center;padding:0 12px}.flm .fc i:empty{display:none}.flm .fc p{margin:0;flex:1;min-width:0;line-height:1.4;white-space:pre-line;overflow-wrap:anywhere}.flm .fc small{display:block;color:#1B7A4E;font-weight:700;font-size:14px}.flm .fc b{font-weight:800;font-size:19px}.flm .fc em{display:block;font-style:normal;font-weight:700;font-size:16px;color:#1B7A4E}
.flm .fk{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#0C3A26;padding:10px 12px;border-radius:0 0 14px 14px}.flm .fk button{min-height:46px;padding:4px 16px;border:0;border-radius:10px;background:#2A7A54;color:#fff;font:800 16px B,Tahoma,sans-serif;cursor:pointer}.flm .fk button:disabled{opacity:.45}.flm .fk .fp{background:#F26B1D;color:#0B2A1C;min-width:92px}.flm .fk input{flex:1 1 160px;min-width:120px;accent-color:#F26B1D;height:40px}
.flm .fx{margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}.flm .fx button{min-height:48px;padding:4px 18px;border-radius:10px;border:2px solid var(--ln);background:var(--card);color:inherit;font:800 17px B,Tahoma,sans-serif;cursor:pointer}.flm .fx .go{background:#F26B1D;border-color:#F26B1D;color:#0B2A1C}.flm .fx p{margin:0;font-weight:700;flex:1 1 100%}.flm h3{margin:18px 0 8px}.flm ol{list-style:none;margin:0!important;padding:0!important;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:8px}.flm ol li{margin:0!important;padding:0!important;max-width:none}.flm ol button{width:100%;min-height:52px;text-align:start;display:flex;gap:10px;align-items:center;padding:6px 12px;border-radius:12px;border:2px solid var(--ln);background:var(--card);color:inherit;font:700 16px/1.4 B,Tahoma,sans-serif;cursor:pointer}.flm ol button i{flex:none;font-style:normal;font-weight:800;width:32px;height:32px;border-radius:50%;background:#155C3B;color:#8ED3B2;display:grid;place-items:center}.flm ol button[aria-current]{border-color:#F26B1D}.flm ol button[aria-current] i{background:#F26B1D;color:#0B2A1C}
@media(max-width:820px){.flm:not(.big) .fs.cr{aspect-ratio:1920/872}.flm:not(.big) .fs.cr canvas{height:auto;aspect-ratio:16/9}.flm:not(.big) .fc{display:flex}}
.flm.big{position:fixed;inset:0;z-index:95;margin:0;max-width:none;background:#0C3A26;display:flex;flex-direction:column}.flm.big .fs{flex:1;min-height:0;aspect-ratio:auto;border-radius:0;background:#072014}.flm.big canvas{object-fit:contain}.flm.big .fx,.flm.big h3,.flm.big ol{display:none}.flm.big .fk{border-radius:0}`;
let NOW = null;
/** o: {file, scenes:[{name,tag,ks,col,t(اسم الجزء),build()}], auto, cover, head} */
export function mount(el, o) {
  NOW?.kill(); if (!document.getElementById('flmc')) document.head.append(Object.assign(document.createElement('style'), { id: 'flmc', textContent: CSS }));
  const S = o.scenes, G = S.filter((s) => s.t), M = new Map(), get = (i) => { if (!M.has(i)) M.set(i, S[i].build()); return M.get(i); };
  el.innerHTML = `<div class="flm"><div class="fs cr"><canvas width="1280" height="720" role="img"></canvas><button class="fb" aria-label="شغّل الفيديو"><i></i></button></div><div class="fc"><i></i><p><small></small><b></b><em></em></p></div><div class="fk"><button class="fp">تشغيل</button><button data-g="-1">السابق</button><button data-g="1">التالي</button><button data-big>توسيع</button><input type="range" min="0" max="1000" value="0" aria-label="موضع الجزء"></div><div class="fx"><button class="go" data-sv="all">احفظ الفيديو كامل</button><button data-sv="one">احفظ هذا الجزء فقط</button><p role="status" hidden></p></div><h3>${o.head ?? 'أجزاء الفيديو'}</h3><ol></ol></div>`;
  const r = el.firstElementChild, q = (s) => r.querySelector(s), k = q('canvas'), draw = maker(k), rg = q('input'), msg = q('.fx p'); q('ol').append(...G.map((s, i) => { const l = document.createElement('li'), b = document.createElement('button'), n = document.createElement('i'), x = document.createElement('span'); n.textContent = i + 1; x.textContent = iso(s.t); b.dataset.at = S.indexOf(s); b.append(n, x); l.append(b); return l; }));
  let i = 0, t = 0, on = false, l = 0, dead = false, raf = 0, job = 0, key = '', sk = 0, ready = null;
  const part = () => { for (let j = i; j >= 0; j--) if (S[j].t) return j; return -1; };
  const show = () => { const f = draw(S[i], get(i), t), s = [f.ic, f.sm, f.tx, f.sub].join('|'); rg.value = Math.round(t / get(i).dur * 1000); if (s !== key) { key = s; q('.fc i').textContent = iso(f.ic); q('.fc small').textContent = iso(f.sm); q('.fc b').textContent = iso(f.tx); q('.fc em').textContent = iso(f.sub); } };
  const mark = () => { const p = part(); r.querySelectorAll('ol button').forEach((b) => (+b.dataset.at === p ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); q('[data-g="-1"]').disabled = i === 0; q('[data-g="1"]').disabled = i === S.length - 1; k.setAttribute('aria-label', iso(`${S[i].tag ?? ''} ${S[i].name ?? ''}`)); if (p >= 0) o.onpart?.(S[p]); };
  const go = (n, p = on) => { i = cl(n, 0, S.length - 1); t = 0; mark(); show(); play(p); };
  const tick = (n) => { if (dead) return; if (!k.isConnected) { api.kill(); return; } if (on) { if (n - sk >= 30) { sk = n; if (l) t += Math.min(0.1, (n - l) / 1000); l = n; if (t >= get(i).dur) { if (i < S.length - 1) { i++; t = 0; mark(); } else { t = get(i).dur; play(false); show(); return; } } if (k.offsetParent || r.classList.contains('big')) show(); else play(false); } raf = requestAnimationFrame(tick); } };
  const play = (v) => { cancelAnimationFrame(raf); on = v; l = 0; if (v && i === S.length - 1 && t >= get(i).dur) { i = 0; t = 0; mark(); } r.classList.toggle('on', v); q('.fp').textContent = v ? 'إيقاف' : 'تشغيل'; q('.fb').setAttribute('aria-label', v ? 'أوقف الفيديو' : 'شغّل الفيديو'); if (v) raf = requestAnimationFrame(tick); };
  const big = (v) => { r.classList.toggle('big', v); q('[data-big]').textContent = v ? 'تصغير' : 'توسيع'; if (parent !== window) parent.postMessage({ full: v }, '*'); if (v) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const say = (s) => { msg.hidden = !s; msg.textContent = s; }, sv = (v) => r.querySelectorAll('[data-sv]').forEach((b) => { b.hidden = v; });
  const drop = () => r.querySelectorAll('[data-dn],[data-no]').forEach((b) => b.remove());
  const save = async (one) => {
    const J = ++job, L = one ? [part() < 0 ? S.findIndex((s) => s.t) : part()] : S.map((_, j) => j), nm = (one ? `${o.file} - ${iso(S[L[0]].t)}` : o.file).replace(/[\u2066-\u2069]/g, '').replace(/[\\/:*?"<>|\n]/g, ' ').trim(); play(false); drop(); sv(true); say('نجهّز الفيديو: 0%. ابقَ في هذه الصفحة حتى يكتمل');
    const no = Object.assign(document.createElement('button'), { textContent: 'إلغاء' }); no.dataset.no = 1; msg.before(no);
    try { await load(); const B = L.map((j) => get(j)), D = B.reduce((a, m) => a + m.dur, 0), K = canvas(), d2 = maker(K); let a = 0, T = 0; const v = await encode(K, (x) => { while (a < B.length - 1 && x >= T + B[a].dur) T += B[a++].dur; d2(S[L[a]], B[a], x - T); }, D, (p) => { if (J === job) say(`نجهّز الفيديو: ${Math.round(p * 100)}%. ابقَ في هذه الصفحة حتى يكتمل`); }, () => J !== job || dead, 0.5);
      if (!v || J !== job || dead) return; ready = [v, `${nm}.${v.type.includes('webm') ? 'webm' : 'mp4'}`]; drop(); sv(false); say('الفيديو جاهز'); const b = Object.assign(document.createElement('button'), { textContent: 'احفظه في جهازك', className: 'go' }); b.dataset.dn = 1; msg.after(b); b.focus({ preventScroll: true });
    } catch (e) { console.error(e); drop(); sv(false); say('هذا المتصفح لا يدعم حفظ الفيديو. حدّثه، أو افتح الموقع من Chrome أو Safari. المشاهدة تعمل هنا.'); }
    if (!dead) show();
  };
  r.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (b.matches('.fb,.fp')) { if (!msg.hidden && r.querySelector('[data-no]')) return; play(!on); } else if (d.g) { const p = S.findIndex((s, j) => j > i), n = +d.g > 0 ? p : t > 1.5 ? i : i - 1; go(n); } else if (d.at) { if (r.querySelector('[data-no]')) return; go(+d.at, true); q('.fs').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else if ('big' in d) big(!r.classList.contains('big')); else if (d.sv) save(d.sv === 'one'); else if (d.no) { job++; drop(); sv(false); say(''); show(); } else if (d.dn) { b.disabled = true; try { await out(...ready); } catch (x) { console.error(x); say('ما انحفظ، حاول مرة ثانية'); } b.disabled = false; } });
  rg.addEventListener('input', () => { play(false); t = rg.value / 1000 * get(i).dur; show(); });
  const esc = (e) => { if (e.key === 'Escape' && r.classList.contains('big')) big(false); }, fs = () => { if (!document.fullscreenElement && r.classList.contains('big')) big(false); }; addEventListener('keydown', esc); document.addEventListener('fullscreenchange', fs);
  const api = { kill() { if (dead) return; dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', esc); document.removeEventListener('fullscreenchange', fs); if (r.classList.contains('big') && parent !== window) parent.postMessage({ full: false }, '*'); if (NOW === api) NOW = null; }, go, play, seek: (j, x) => { play(false); i = j; t = x; mark(); show(); }, S, get, at: () => [i, t, on] };
  NOW = api; load().then(() => { if (dead) return; mark(); show(); if (o.auto) play(true); }); return api;
}
export { load, maker };

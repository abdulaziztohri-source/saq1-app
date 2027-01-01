/** يحوّل الرسم إلى صورة PNG وفيديو MP4 داخل جهاز المدرب، بدون رفع أي شيء. */
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { movie, still, geo } from '../../lib/board.mjs';

const n = (e, a, d = 0) => parseFloat(e.getAttribute(a) ?? d) || 0, W = 1920, H = 1080, F = 'B,Tahoma,sans-serif';
/** يرسم عناصر SVG التي نستخدمها فقط على canvas */
function paint(c, e, skip) {
  if (e === skip || e.getAttribute('visibility') === 'hidden' || (e.classList.contains('lk') && document.documentElement.classList.contains('nolk'))) return;
  c.save();
  const t = e.getAttribute('transform') ?? ''; let m;
  if ((m = t.match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/))) c.translate(+m[1], +m[2]);
  if ((m = t.match(/scale\(([-\d.]+)\)/))) c.scale(+m[1], +m[1]);
  const o = e.getAttribute('opacity'); if (o !== null) c.globalAlpha *= Math.max(0, +o);
  const T = e.tagName;
  if (T === 'g' || T === 'svg') { if (c.globalAlpha > 0.004) for (const k of e.children) paint(c, k, skip); }
  else if (T === 'text') { c.font = `${e.getAttribute('font-weight')} ${e.getAttribute('font-size')}px ${F}`; c.textAlign = 'center'; c.direction = 'rtl'; c.fillStyle = e.getAttribute('fill'); c.fillText(e.textContent, n(e, 'x'), n(e, 'y')); }
  else {
    const p = new Path2D(T === 'path' ? e.getAttribute('d') ?? '' : undefined);
    if (T === 'rect') p.rect(n(e, 'x'), n(e, 'y'), n(e, 'width'), n(e, 'height'));
    if (T === 'circle') p.arc(n(e, 'cx'), n(e, 'cy'), n(e, 'r'), 0, 7);
    if (T === 'ellipse') p.ellipse(n(e, 'cx'), n(e, 'cy'), n(e, 'rx'), n(e, 'ry'), 0, 0, 7);
    const f = e.getAttribute('fill') ?? '#000', s = e.getAttribute('stroke'), a = c.globalAlpha;
    if (f !== 'none') { c.globalAlpha = a * n(e, 'fill-opacity', 1); c.fillStyle = f; c.fill(p); }
    if (s && s !== 'none') { c.globalAlpha = a * n(e, 'stroke-opacity', 1); c.strokeStyle = s; c.lineWidth = n(e, 'stroke-width', 1); c.lineJoin = e.getAttribute('stroke-linejoin') ?? 'miter'; c.lineCap = e.getAttribute('stroke-linecap') ?? 'butt'; c.setLineDash((e.getAttribute('stroke-dasharray') ?? '').split(/[ ,]+/).filter(Boolean).map(Number)); c.stroke(p); }
  }
  c.restore();
}
export const canvas = () => Object.assign(document.createElement('canvas'), { width: W, height: H });
export const logo = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export const fonts = () => Promise.all([800, 500].map((w) => document.fonts.load(`${w} 30px B`, 'أ1'))).catch(() => {});
/** يقسم النص على سطرين ويصغّره حتى يدخل */
function lines(c, t, w, max, z, wt = 800) {
  for (; ; z -= 2) { c.font = `${wt} ${z}px ${F}`; const o = ['']; for (const q of t.split(' ')) { const s = (o[o.length - 1] + ' ' + q).trim(); if (o[o.length - 1] && c.measureText(s).width > w) o.push(q); else o[o.length - 1] = s; } if ((o.length <= max && o.every((l) => c.measureText(l).width <= w)) || z <= 18) return [o.slice(0, max), z]; }
}
/** إطار الصورة والفيديو: الشعار والعنوان فوق، والملعب في الوسط، وكلام الخطوة تحت */
function frame(c, G, title, img) {
  c.fillStyle = '#0C3A26'; c.fillRect(0, 0, W, H);
  if (img) { const h = 62, w = img.width / img.height * h; c.drawImage(img, W - 44 - w, 17, w, h); }
  c.fillStyle = '#fff'; c.direction = 'rtl'; c.textAlign = 'left';
  const [[t], z] = lines(c, title, 1250, 1, 44); c.font = `800 ${z}px ${F}`; c.fillText(t, 44, 64);
  const s = Math.min((W - 40) / G.W, 830 / G.H); return [s, (W - G.W * s) / 2, 96 + (830 - G.H * s) / 2];
}
function caption(c, ic, tx) {
  const y = 942, h = 122; c.fillStyle = '#fff'; c.fillRect(20, y, W - 40, h); c.fillStyle = '#F26B1D'; c.fillRect(W - 34, y, 14, h);
  c.direction = 'rtl'; c.font = `800 32px ${F}`; const w = Math.max(76, c.measureText(String(ic)).width + 44), x = W - 62 - w;
  if (ic !== '') { c.fillStyle = '#1B7A4E'; c.beginPath(); c.roundRect(x, y + 23, w, 76, 38); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(String(ic), x + w / 2, y + 73); }
  const [l, z] = lines(c, tx, x - 70, 2, 42); c.font = `800 ${z}px ${F}`; c.fillStyle = '#155C3B'; c.textAlign = 'right'; l.forEach((q, i) => c.fillText(q, (ic === '' ? W - 62 : x - 26), y + h / 2 + z * 0.36 + (i - (l.length - 1) / 2) * z * 1.22));
}
export async function image(S, src, step = null) {
  await fonts(); const k = canvas(), c = k.getContext('2d'), G = geo(S), d = document.createElement('div'); d.innerHTML = still(S, step);
  const [s, x, y] = frame(c, G, S.title, await logo(src)); c.save(); c.translate(x, y); c.scale(s, s); paint(c, d.firstElementChild); c.restore();
  caption(c, step === null ? '' : step + 1, step === null ? 'كل رقم على الرسم خطوة. ابدأ من الرقم 1 وتابع بالترتيب' : S.steps[step].text);
  return new Promise((ok) => k.toBlob(ok, 'image/png'));
}
const FPS = 30;
async function config() {
  if (!window.VideoEncoder) return null;
  for (const [codec, mux, w, h] of [['avc1.640028', 'avc', W, H], ['avc1.4d0028', 'avc', W, H], ['avc1.42E028', 'avc', W, H], ['avc1.4d001f', 'avc', 1280, 720], ['avc1.42E01F', 'avc', 1280, 720], ['vp09.00.40.08', 'vp9', W, H], ['vp09.00.31.08', 'vp9', 1280, 720]]) {
    const o = { codec, width: w, height: h, bitrate: w > 1300 ? 6e6 : 3.5e6, framerate: FPS, ...(mux === 'avc' ? { avc: { format: 'avc' } } : {}) };
    try { if ((await VideoEncoder.isConfigSupported(o)).supported) return { o, mux }; } catch { /* نجرب التالي */ }
  }
  return null;
}
/** يحوّل أي رسم متحرك إلى فيديو: draw(t) يرسم اللحظة t على k */
export async function encode(k, draw, dur, on = () => {}, stop = () => false, rate = 1) {
  const cfg = await config();
  if (!cfg) return record(k, draw, dur, on, stop);
  const N = Math.ceil(dur * FPS), { o, mux } = cfg, small = o.width !== W ? Object.assign(document.createElement('canvas'), { width: o.width, height: o.height }) : null, sc = small?.getContext('2d');
  const m = new Muxer({ target: new ArrayBufferTarget(), video: { codec: mux, width: o.width, height: o.height, frameRate: FPS }, fastStart: 'in-memory' }); let err = null;
  const enc = new VideoEncoder({ output: (q, meta) => m.addVideoChunk(q, meta), error: (e) => { err = e; } }); enc.configure({ ...o, bitrate: o.bitrate * rate });
  for (let i = 0; i < N && !err; i++) {
    if (stop()) { enc.close(); return null; }
    draw(i / FPS); if (sc) sc.drawImage(k, 0, 0, o.width, o.height);
    const f = new VideoFrame(small ?? k, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: i % 60 === 0 }); f.close();
    while (enc.encodeQueueSize > 8 && !err) await new Promise((r) => setTimeout(r, 4));
    if (i % 6 === 0) { on(i / N); await new Promise((r) => setTimeout(r)); }
  }
  if (!err) await enc.flush().catch((e) => { err = e; });
  if (err) throw err; m.finalize(); on(1); return new Blob([m.target.buffer], { type: 'video/mp4' });
}
export async function video(S, src, on = () => {}, stop = () => false) {
  await fonts(); const img = await logo(src), G = geo(S), d = document.createElement('div'), M = movie(d, S), k = canvas(), c = k.getContext('2d', { alpha: false });
  // أرضية الملعب ثابتة، نرسمها مرة واحدة
  const bg = canvas(), b = bg.getContext('2d'), [s, x, y] = frame(b, G, S.title, img), fld = M.svg.firstElementChild; b.save(); b.translate(x, y); b.scale(s, s); paint(b, fld); b.restore();
  const draw = (t) => { const f = M.set(t); c.drawImage(bg, 0, 0); c.save(); c.translate(x, y); c.scale(s, s); paint(c, M.svg, fld); c.restore(); if (f) caption(c, f.ic, f.tx); };
  return encode(k, draw, M.dur, on, stop);
}
/** الحفظ في الجهاز: مشاركة في الجوال، وتنزيل في الكمبيوتر، وفي المعاينة عن طريق الصفحة الخارجية */
export const out = async (blob, name) => {
  if (window.saveFile) return window.saveFile(blob, name);
  const f = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); return true;
};
/** للمتصفحات القديمة: تسجيل بسرعة العرض */
async function record(k, draw, dur, on, stop) {
  const type = ['video/mp4', 'video/webm'].find((t) => window.MediaRecorder?.isTypeSupported(t)); if (!type) throw new Error('unsupported');
  const r = new MediaRecorder(k.captureStream(FPS), { mimeType: type, videoBitsPerSecond: 6e6 }), out = []; r.ondataavailable = (e) => out.push(e.data); const end = new Promise((ok) => { r.onstop = ok; }), t0 = performance.now(); draw(0); r.start(1000); let dead = false;
  await new Promise((ok) => { const f = () => { const t = (performance.now() - t0) / 1000; if ((dead = stop()) || t > dur) return ok(); draw(t); on(t / dur); requestAnimationFrame(f); }; f(); });
  r.stop(); await end; return dead ? null : new Blob(out, { type });
}

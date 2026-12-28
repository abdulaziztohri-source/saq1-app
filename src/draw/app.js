/** «ارسم شرحك»: المدرب يكتب شرحه، والموقع يرسمه، ثم يراجعه خطوة بخطوة قبل الحفظ. */
import { norm, compile, check, read, still, movie, geo, clauses, team, who, place, KIND, PHASE, ACT, ITEM, SIDE } from '../../lib/board.mjs';
import { image, video } from './export.js';

const X = JSON.parse(document.getElementById('dat').textContent), SH = X.shapes, FORMS = Object.keys(SH.S), $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), ic = (k) => `<svg class="ic" viewBox="0 0 256 256" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8), get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* التخزين مقفل */ } };
const iso = (t) => esc(t).replace(/\d+(?:-\d+)+/g, '<bdi dir="ltr">$&</bdi>'), say = (t) => { $('ss').textContent = t; };
const MAX = 2500, EX = X.ex;

/* ---------- الحفظ في حساب المشترك ---------- */
let D = { v: 1, d: [] }, ok = false, dirty = false, busy = false, tm = 0;
const push = async () => {
  if (busy || !dirty) return; busy = true; dirty = false; clearTimeout(tm); tm = 0; const b = JSON.stringify(D);
  try { const r = await fetch('/app/api/drawings', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: b, keepalive: b.length < 20000 }); if (!r.ok) throw r.status; say('محفوظ'); }
  catch (e) { dirty = true; say(e === 401 ? 'انتهت مدة الكود، وآخر تعديل ما انحفظ' : e === 413 ? 'الرسومات المحفوظة كثيرة. احذف رسومات قديمة' : 'ما انحفظ. تأكد من الإنترنت، ونعيد المحاولة'); if (e !== 401 && e !== 413) tm = setTimeout(push, 5000); }
  busy = false; if (dirty && !tm) tm = setTimeout(push, 600);
};
const save = () => { if (!ok) { say('تعذر فتح رسوماتك المحفوظة. حدّث الصفحة قبل ما تعدّل'); return; } dirty = true; clearTimeout(tm); tm = setTimeout(push, 700); };
addEventListener('pagehide', push);
const inp = (d) => ({ kind: d.kind, form: d.form }), tidy = (d) => { d.spec = norm(d.spec, inp(d), SH); return d; };
const clean = (q) => ({ v: 1, d: (Array.isArray(q?.d) ? q.d : []).filter((d) => d?.id && d.spec && KIND[d.kind]).map((d) => tidy({ ...d, text: String(d.text ?? ''), wrong: Array.isArray(d.wrong) ? d.wrong : [] })) });
const find = (id) => D.d.find((d) => d.id === id);
let bak = null; const undo = (t, fn) => { bak = fn; $('ts').firstElementChild.textContent = t; $('ts').hidden = false; clearTimeout(undo.t); undo.t = setTimeout(() => { $('ts').hidden = true; }, 8000); };
$('un').onclick = () => { $('ts').hidden = true; bak?.(); bak = null; };

/* ---------- عرض الحركة ---------- */
let M = null, t0 = 0, last = 0, on = false, sp = 1, raf = 0;
const cap = (f) => { if (!f) return; const k = String(f.ic); if ($('ci').textContent !== k) $('ci').textContent = k; if ($('cb').textContent !== f.tx) $('cb').textContent = f.tx; };
const show = () => { cap(M.set(t0)); $('sk').value = Math.round(t0 / M.dur * 1000); $('pp').textContent = on ? 'إيقاف' : t0 >= M.dur - 0.01 ? 'أعد العرض' : 'تشغيل'; };
const tick = (n) => { if (!on || !M) return; t0 = Math.min(M.dur, t0 + Math.min(0.1, (n - last) / 1000) * sp); last = n; if (t0 >= M.dur) on = false; show(); if (on) raf = requestAnimationFrame(tick); };
const play = (v = true) => { on = v; if (v && t0 >= M.dur - 0.01) t0 = 0; cancelAnimationFrame(raf); last = performance.now(); show(); if (v) raf = requestAnimationFrame(tick); };
const load = (S, auto) => { $('pl').hidden = false; $('pl').classList.remove('ed', 'tap'); M = movie($('sv'), S); t0 = 0; auto && !matchMedia('(prefers-reduced-motion:reduce)').matches ? play() : (on = false, show()); };
const hush = () => { on = false; cancelAnimationFrame(raf); M = null; $('pl').hidden = true; $('sv').replaceChildren(); };
$('pp').onclick = () => play(!on); $('sk').oninput = (e) => { on = false; t0 = e.target.value / 1000 * M.dur; show(); };
const jump = (d) => { const F = M.F.filter((f) => f.k !== 'pt'), i = F.findLastIndex((f) => f.t0 <= t0 + 0.05); t0 = F[Math.max(0, Math.min(F.length - 1, i + d))].t0 + 0.01; play(on); };
$('bk').onclick = () => jump(-1); $('nx').onclick = () => jump(1); $('sp').onclick = () => { sp = sp === 1 ? 0.5 : sp === 0.5 ? 1.5 : 1; $('sp').textContent = `السرعة ×${sp}`; };

/* ---------- الصفحات ---------- */
let W = { kind: 'drill', form: '4-3-3', text: '' }, cur = null, E = null, G0 = 0;
const head = (h, b = '') => { $('h').innerHTML = h; $('b').innerHTML = b; };
const opt = (l, v) => l.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${n}</option>`).join('');
const cards = () => (D.d.length ? `<div class="pg">${D.d.map((d) => `<article>${still(d.spec)}<div class="in"><b>${iso(d.spec.title)}</b><p>${KIND[d.kind]}${d.form ? ` · ${iso(d.form)}` : ''}${d.ok ? '' : ' · <span class="bad">لم تراجعه بعد</span>'}</p><div class="rw"><a class="bt go" href="#${d.ok ? 'view' : 'edit'}/${d.id}">${d.ok ? 'افتحه' : 'راجعه'}</a><button class="bt" data-cp="${d.id}">${ic('copy')}انسخه</button><button class="bt i" data-dl="${d.id}" aria-label="احذف ${esc(d.spec.title)}">${ic('trash')}</button></div></div></article>`).join('')}</div>` : '<p>لا توجد رسومات محفوظة. اكتب أول شرح، وسنرسمه لك.</p>');
const all = () => { hush(); head(`<h2>رسوماتي</h2><p class="ld">كل ما رسمته من شرحك محفوظ هنا.</p><a class="bt go" href="#new">${ic('plus')}ارسم شرحًا جديدًا</a>`, `<div style="height:18px"></div>${cards()}`); };
const fresh = () => {
  hush(); const k = W.kind;
  head(`<h2>ارسم شرحك</h2><p class="ld">اكتب التمرين أو الخطة بكلامك، والموقع يرسمها لك بصورة وفيديو. وبعدها تراجع كل خطوة قبل الحفظ.</p>`,
    `<div class="rw" role="group" aria-label="نوع الشرح">${Object.entries(KIND).map(([v, n]) => `<button class="bt" data-kd="${v}" aria-pressed="${v === k}">${n}</button>`).join('')}</div>${k === 'drill' ? '' : `<label class="fd"><span>التشكيلة</span><select id="fo">${opt(FORMS.map((f) => [f, f]), W.form)}</select></label>`}
<label class="fd"><span>شرحك</span><textarea id="tx" maxlength="${MAX}" placeholder="${esc(EX[k])}">${esc(W.text)}</textarea></label><p class="hint">اكتب كل حركة في سطر، بترتيب حدوثها، واذكر رقم اللاعب: من يمرر، ولمن، وأين يتحرك.</p>
<div class="rw" style="margin-top:14px"><button class="bt go" data-go>${ic('draw')}ارسم شرحي</button><button class="bt" data-ex>ضع مثالًا</button><button class="bt" data-hand>ارسمه بيدي</button></div>${D.d.length ? `<h3>رسوماتي</h3>${cards()}` : ''}`);
};
const STG = [['draw', 'نقرأ شرحك ونرسم كل حركة'], ['fix', 'نصلح ما لم يطابق شرحك'], ['check', 'نقارن الرسم بشرحك جملة جملة']];
const wait = (s) => { const i = STG.findIndex((x) => x[0] === s); return `<div class="box wk" role="status"><ol>${STG.map(([k, n], j) => (k === 'fix' && s === 'draw' ? '' : `<li class="${j === i ? 'on' : j < i || (s === 'fix' && k === 'draw') ? 'ok' : ''}"><i></i>${n}</li>`)).join('')}</ol><p class="hint">قد يأخذ دقيقة أو دقيقتين. ابقَ في هذه الصفحة.</p><button class="bt" data-stop>إلغاء</button></div>`; };
const FAIL = { off: 'الرسم التلقائي غير مفعّل في الموقع الآن. كلامك محفوظ هنا، وتقدر ترسمه بيدك.', limit: 'وصلت إلى حد الرسومات التلقائية لهذا اليوم. جرّب غدًا، أو ارسمه بيدك.', busy: 'الرسم التلقائي مشغول الآن أو انتهى رصيده. حاول بعد قليل، أو ارسمه بيدك.', bad: 'اكتب شرحًا أطول قليلًا، فيه من يتحرك وإلى أين.', deny: 'تحتاج أن توافق على استخدام Claude حتى نرسم شرحك.', '': 'تعذر رسم الشرح هذه المرة. حاول مرة ثانية، أو ارسمه بيدك.' };
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
/** يرسل الشرح ويتابع النتيجة. g يتغير إذا ألغى المدرب أو خرج من الصفحة */
async function run(q, box) {
  const g = ++G0, job = q.job ?? uid(), show1 = (s) => { if (box.S !== s) { box.S = s; box.innerHTML = wait(s); } }; box.S = ''; show1('draw'); box.scrollIntoView({ block: 'nearest' });
  try {
    if (!q.job) { put('sf-job', JSON.stringify({ job, at: Date.now(), kind: q.kind, form: q.form, text: q.text, id: q.id ?? null })); const r = await fetch('/draw/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, kind: q.kind, form: q.form, text: q.text, fix: q.fix, prev: q.prev }) }); if (!r.ok) throw r.status === 400 ? 'bad' : ''; }
    for (const end = Date.now() + 8 * 6e4; Date.now() < end;) {
      await sleep(2500); if (g !== G0) return null;
      const r = await fetch(`/app/api/draw?job=${job}`).then((x) => (x.ok ? x.json() : null)).catch(() => null), j = r?.data; if (g !== G0) return null; if (!j) continue;
      if (j.st === 'work') show1(j.step); else if (j.st === 'done') { put('sf-job', null); return j; } else throw j.st === 'fail' ? j.why ?? '' : j.st;
    }
    throw '';
  } catch (e) { if (g !== G0) return null; put('sf-job', null); box.S = ''; box.innerHTML = `<div class="box ask" role="alert"><p>${FAIL[typeof e === 'string' ? e : ''] ?? FAIL['']}</p></div>`; return null; }
}
const keep = (r, q) => { const old = q.id && find(q.id), d = old || { id: uid(), kind: q.kind, form: q.kind === 'drill' ? '' : q.form }; Object.assign(d, { text: r.text, spec: r.spec, wrong: r.wrong ?? [], ok: false, hand: false, at: Date.now() }); tidy(d); if (!old) D.d.unshift(d); save(); return d; };
const go = async (q) => { const r = await run(q, q.id ? $('fxw') : $('b')); if (!r) { if ($('b').querySelector('.box.ask') && !q.id) $('b').insertAdjacentHTML('beforeend', '<div class="rw" style="margin-top:14px"><button class="bt go" data-back>ارجع إلى شرحي</button><button class="bt" data-hand>ارسمه بيدي</button></div>'); return; } const d = keep(r, q); if (q.id) { undoS(q.old); edit(d); scrollTo(0, 0); } else { W.text = ''; put('sf-txt', null); location.hash = `edit/${d.id}`; } };

/* ---------- المراجعة ---------- */
const issues = (d, C) => { const hard = C.bad.map((b) => ({ s: b.s, m: b.m })), c = check(d.spec, d.hand ? '' : d.text, C).filter((x) => !hard.some((h) => h.m === x.m && h.s === x.s)); return { hard: d.spec.steps.length ? hard : [{ s: null, m: 'أضف خطوة واحدة على الأقل' }], soft: [...d.wrong, ...(d.spec.steps.length ? c : [])] }; };
const stepBox = (d, C, I, i) => {
  const S = d.spec, s = S.steps[i], cs = d.hand ? [] : clauses(d.text), src = s.src.map((n) => cs[n - 1]).filter(Boolean), R = read(S, C)[i], bad = [...I.hard, ...I.soft].filter((x) => x.s === i), me = E?.k === i;
  return `<section class="stp${me ? ' cur' : ''}" id="s${i}"><header><i class="no2">${i + 1}</i><b>${iso(s.text || 'خطوة بدون شرح')}</b><span class="sp"></span></header>${me ? tools(d, C, i) : `<div class="cmp"><div><small>كلامك</small>${src.length ? src.map((t) => `<p>${iso(t)}</p>`).join('') : '<p>أضفتها أنت بيدك</p>'}</div><div><small>رسمنا</small><ul>${R.map((t) => `<li>${iso(t)}</li>`).join('')}</ul></div></div>`}${bad.map((b) => `<p class="bad">${iso(b.m)}</p>`).join('')}<div class="rw" style="margin-top:10px">${me ? `<button class="bt go" data-done>تم</button><button class="bt i" data-sm="-1"${i ? '' : ' disabled'} aria-label="قدّم الخطوة">${ic('up')}</button><button class="bt i" data-sm="1"${i < S.steps.length - 1 ? '' : ' disabled'} aria-label="أخّر الخطوة">${ic('down')}</button><button class="bt" data-sd>${ic('trash')}احذف الخطوة</button>` : `<button class="bt" data-see="${i}">${ic('play')}شاهدها</button><button class="bt" data-ed="${i}">${ic('draw')}عدّلها</button>`}</div></section>`;
};
const sideL = (S) => [...S.players].map((p) => [p.id, who(p.id)]), itemL = (S) => S.items.map((o) => { const l = S.items.filter((q) => q.type === o.type); return [o.id, ITEM[o.type] + (o.type === 'goal' ? ` ${SIDE[o.side]}` : l.length > 1 ? ` ${l.indexOf(o) + 1}` : '')]; });
const tools = (d, C, i) => {
  const S = d.spec, pl = sideL(S);
  return `<label class="fd"><span>شرح الخطوة</span><textarea rows="1" maxlength="160" data-st="${i}">${esc(S.steps[i].text)}</textarea></label>${S.steps[i].do.map((a, j) => {
    const mv = /^(run|drib|press|win)$/.test(a.act), to = a.act === 'take' ? [] : a.act === 'shot' ? itemL(S).filter(([k]) => S.items.find((o) => o.id === k).type === 'goal').concat(pl.filter(([k]) => /gk/i.test(k))) : [...pl.filter(([k]) => k !== a.who), ...itemL(S)], xy = a.x != null;
    return `<div class="ac"><select data-a="${j}.who" aria-label="اللاعب">${opt(pl, a.who)}</select><select data-a="${j}.act" aria-label="الحركة">${opt(Object.entries(ACT), a.act)}</select>${to.length ? `<select data-a="${j}.to" aria-label="إلى أين">${opt([...(xy || !a.to ? [['', xy ? 'مكان على الملعب' : 'اختر']] : []), ...to], xy ? '' : a.to)}</select>` : '<span></span>'}<button class="bt i" data-ad="${j}" aria-label="احذف الحركة">${ic('trash')}</button>${a.act === 'take' || a.act === 'shot' ? '' : `<div class="rw"><button class="bt" data-tp="${j}" aria-pressed="${E.tap?.j === j && E.tap.m === 'to'}">حدد المكان على الملعب</button>${mv ? `<button class="bt" data-tv="${j}" aria-pressed="${E.tap?.j === j && E.tap.m === 'via'}">أضف انعطافًا</button>${a.via ? `<button class="bt" data-vx="${j}">اجعله مستقيمًا</button>` : ''}` : ''}</div>`}</div>`;
  }).join('')}<div class="rw" style="margin-top:12px"><button class="bt" data-aa>${ic('plus')}أضف حركة</button></div>`;
};
const setTools = (d) => {
  const S = d.spec, P = S.players.find((p) => p.id === E.p), n = (r, f) => { let i = 1; while (S.players.some((p) => p.id === f(i))) i++; return f(i); }, add = [[n(0, (i) => String(i)), 'لاعب'], [n(0, (i) => `o${i}`), 'منافس'], [n(0, (i) => `n${i}`), 'محايد'], ...(['GK', 'OGK', 'C'].filter((k) => !S.players.some((p) => p.id === k)).map((k) => [k, who(k)]))];
  return `<section class="stp cur" id="s-1"><header><b>البداية: أماكن اللاعبين والأدوات</b></header><p class="hint">اسحب أي لاعب أو أداة إلى مكانها. واضغط على اللاعب لتغيير رقمه أو حذفه.</p>${P ? `<div class="box"><b>${who(P.id)}</b><div class="rw" style="margin-top:8px">${team(P.id) === 'us' ? `<label class="rw">رقمه<select class="bt" data-rn>${opt([...Array(99)].map((_, i) => String(i + 1)).filter((k) => k === P.id || !S.players.some((p) => p.id === k)).concat(/^\d+$/.test(P.id) ? [] : [P.id]).map((k) => [k, k]), P.id)}</select></label>` : ''}<button class="bt" data-bl aria-pressed="${S.balls.includes(P.id)}">معه كرة</button><button class="bt" data-pd>${ic('trash')}احذفه</button></div></div>` : ''}${E.i ? `<div class="box"><b>${itemL(S).find(([k]) => k === E.i)?.[1] ?? ''}</b><div class="rw" style="margin-top:8px"><button class="bt" data-ix>${ic('trash')}احذفه</button></div></div>` : ''}
<h3>أضف لاعبًا</h3><div class="tl">${add.map(([k, t]) => `<button class="bt" data-pa="${k}">${ic('plus')}${t}</button>`).join('')}</div><h3>أضف أداة</h3><div class="tl">${[['cone', 'قمع'], ['gate', 'بوابة'], ['hurdle', 'حاجز'], ['zone', 'منطقة'], ['goal', 'مرمى']].map(([k, t]) => `<button class="bt" data-ia="${k}">${ic('plus')}${t}</button>`).join('')}</div>
${d.kind === 'drill' ? `<h3>مساحة التمرين بالمتر</h3><div class="rw"><label class="rw">الطول<input class="bt" type="number" inputmode="numeric" min="8" max="105" data-wh="w" value="${S.w}" style="width:100px"></label><label class="rw">العرض<input class="bt" type="number" inputmode="numeric" min="8" max="68" data-wh="h" value="${S.h}" style="width:100px"></label></div>` : ''}<div class="rw" style="margin-top:14px"><button class="bt go" data-done>تم</button></div></section>`;
};
const edit = (d, keepScroll) => {
  cur = d; const S = d.spec, C = compile(S), I = issues(d, C), N = I.hard.length + I.soft.length, cs = clauses(d.text), un = d.hand ? [] : S.unclear, free = I.soft.concat(I.hard).filter((x) => x.s === null);
  $('h').innerHTML = `<h2>${iso(S.title)}</h2><p class="ld">${E ? 'عدّل على الملعب مباشرة، ثم اضغط «تم».' : d.hand ? 'ابنِ الخطوات بيدك، وشاهد الحركة أولًا بأول.' : 'هذا ما فهمناه من شرحك. قارن كل خطوة بكلامك، ثم احفظه.'}</p>`;
  if (E) board(d, C); else load(S, !keepScroll);
  $('b').innerHTML = `${un.length ? `<div class="box ask"><h3>نحتاج توضيحًا منك</h3><p>لم نرسم هذه الجمل حتى لا نخمّن:</p>${un.map((u, i) => `<label class="fd"><span>${u.src.map((n) => cs[n - 1]).filter(Boolean).map((t) => `<b>«${iso(t)}»</b><br>`).join('')}${iso(u.ask)}</span><input data-an="${i}" maxlength="200"></label>`).join('')}<div class="rw" style="margin-top:12px"><button class="bt go" data-as>أرسل الإجابات وأكمل الرسم</button></div></div>` : ''}${free.length ? `<div class="box ask"><h3>انتبه</h3><ul>${free.map((x) => `<li>${iso(x.m)}</li>`).join('')}</ul></div>` : ''}${S.assumed.length && !d.hand ? `<div class="box"><h3>أشياء لم تذكرها، فاخترناها لك</h3><ul>${S.assumed.map((x) => `<li>${iso(x)}</li>`).join('')}</ul></div>` : ''}
<div id="fxw"></div><h3>الخطوات</h3>${E?.k === -1 ? setTools(d) : `<button class="bt" data-ed="-1">عدّل أماكن اللاعبين والأدوات</button>`}${S.steps.map((_, i) => stepBox(d, C, I, i)).join('')}<div class="rw" style="margin-top:12px"><button class="bt" data-sa>${ic('plus')}أضف خطوة</button>${H.length ? `<button class="bt" data-un>${ic('undo')}تراجع</button>` : ''}</div>
${d.hand ? '' : `<label class="fd" style="margin-top:22px"><span>شيء غير صحيح؟ اكتبه بكلامك ونصلحه</span><textarea id="fx" rows="2" maxlength="800" placeholder="مثل: في الخطوة 3 اللاعب 8 يتحرك إلى الطرف الأيمن"></textarea></label><button class="bt" data-fx style="margin-top:8px">أصلح الرسم</button>`}
${un.length || I.hard.length ? `<p class="bad" style="margin-top:24px">${un.length ? 'أجب عن الأسئلة في الأعلى أولًا، أو عدّل الخطوة بيدك.' : 'أصلح الملاحظات المكتوبة على الخطوات حتى تقدر تحفظ الرسم.'}</p>` : N ? `<p style="margin-top:24px"><b>راجع الملاحظات قبل ما تحفظ.</b></p>` : ''}<div class="rw" style="margin-top:14px"><button class="bt go" data-ok${I.hard.length || un.length ? ' disabled' : ''}>${ic('check')}${N ? 'راجعت الملاحظات والرسم صحيح، احفظه' : 'الرسم مثل شرحي، احفظه'}</button>${un.length ? '<button class="bt" data-ig>احذف الجمل غير الواضحة وأكمل</button>' : ''}</div>`;
};
/* التعديل باليد */
let H = []; const undoS = (s) => { H.push(s); if (H.length > 40) H.shift(); }, snap = (d) => JSON.stringify([d.spec, d.wrong, d.text, d.hand]);
const change = (f, s = E?.k) => { const d = cur; undoS(snap(d)); f(d.spec); if (s >= 0) d.wrong = d.wrong.filter((w) => w.s !== s); tidy(d); d.ok = false; save(); edit(d, true); };
const board = (d, C = compile(d.spec)) => {
  on = false; M = null; const S = d.spec, G = geo(S), k = E.k; $('pl').hidden = false; $('pl').classList.add('ed'); $('pl').classList.toggle('tap', !!E.tap); $('sv').innerHTML = still(S, k < 0 ? null : k, C);
  const dot = (x, y, r, c) => `<circle cx="${G.X(x)}" cy="${G.Y(y)}" r="${r}" fill="${c}" fill-opacity=".75" stroke="#0B2A1C" stroke-width="3"/>`; let h = '';
  if (k >= 0) S.steps[k]?.do.forEach((a, j) => { if (a.x != null) h += dot(a.x, a.y, 17, '#FFD84D'); (a.via ?? []).forEach((v) => { h += dot(v[0], v[1], 11, '#FFD84D'); }); if (E.tap?.j === j) h += ''; });
  else if (E.p) { const p = S.players.find((q) => q.id === E.p); if (p) h = `<circle cx="${G.X(p.x)}" cy="${G.Y(p.y)}" r="36" fill="none" stroke="#FFD84D" stroke-width="7"/>`; }
  $('sv').firstElementChild.insertAdjacentHTML('beforeend', h); $('cb').textContent = E.tap ? 'اضغط على المكان في الملعب' : k < 0 ? 'اسحب اللاعبين والأدوات إلى أماكنها' : S.steps[k].do.some((a) => a.x != null) ? 'اسحب الدائرة الصفراء لتغيير نهاية الحركة' : 'اختر الحركة ومكانها من الأسفل';
};
const at = (e) => { const s = $('sv').firstElementChild, m = s.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m), G = geo(cur.spec); return [(p.x - G.X(0)) / G.sc, (p.y - G.Y(0)) / G.sc, 30 / s.getScreenCTM().a / G.sc]; };
const grab = (e) => {
  if (!E || E.tap) return null; const [x, y, r] = at(e), S = cur.spec, L = [];
  if (E.k < 0) { S.players.forEach((p) => L.push([p.x, p.y, (a, b) => { p.x = a; p.y = b; }, () => { E.p = p.id; E.i = null; }, 0])); S.items.forEach((o) => { const sel = () => { E.i = o.id; E.p = null; }; if (o.type === 'goal' || o.type === 'box') { const v = /left|right/.test(o.side); L.push([v ? (o.side === 'left' ? 0 : S.w) : o.pos, v ? o.pos : o.side === 'top' ? 0 : S.h, (a, b) => { o.pos = v ? b : a; }, sel, 0.4]); } else if (o.x2 != null) { L.push([o.x, o.y, (a, b) => { o.x = a; o.y = b; }, sel, 0.4]); L.push([o.x2, o.y2, (a, b) => { o.x2 = a; o.y2 = b; }, sel, 0.4]); } else L.push([o.x, o.y, (a, b) => { o.x = a; o.y = b; }, sel, 0.4]); }); }
  else S.steps[E.k]?.do.forEach((a) => { if (a.x != null) L.push([a.x, a.y, (p, q) => { a.x = p; a.y = q; }, null, 0]); a.via?.forEach((v) => L.push([v[0], v[1], (p, q) => { v[0] = p; v[1] = q; }, null, 0.2])); });
  const h = L.map((l) => [Math.hypot(l[0] - x, l[1] - y) + l[4], l]).sort((a, b) => a[0] - b[0])[0]; return h && h[0] < Math.max(r, 1) ? h[1] : null;
};
const cl = (v, m) => Math.round(Math.max(1, Math.min(m - 1, v)) * 10) / 10;
// نمنع تحريك الشاشة فقط إذا لمس المدرب لاعبًا أو أداة
$('sv').addEventListener('touchstart', (e) => { if (e.touches.length === 1 && grab(e.touches[0])) e.preventDefault(); }, { passive: false });
$('sv').addEventListener('pointerdown', (e) => {
  if (!E || !e.isPrimary) return; const h = grab(e); if (!h) return; e.preventDefault(); const old = snap(cur), S = cur.spec; let moved = false; const x0 = e.clientX, y0 = e.clientY;
  const mv = (q) => { if (q.pointerId !== e.pointerId) return; if (!moved && Math.hypot(q.clientX - x0, q.clientY - y0) < 6) return; moved = true; const [x, y] = at(q); h[2](cl(x, S.w), cl(y, S.h)); board(cur); };
  const up = (q) => { if (q.pointerId !== e.pointerId) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); h[3]?.(); if (moved) { undoS(old); cur.wrong = cur.wrong.filter((w) => w.s !== E.k); tidy(cur); cur.ok = false; save(); } edit(cur, true); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});
$('sv').addEventListener('click', (e) => { if (!E?.tap) return; const [x, y] = at(e), { j, m } = E.tap, S = cur.spec, p = [cl(x, S.w), cl(y, S.h)]; if (m === 'to') E.tap = null; change((s) => { const a = s.steps[E.k].do[j]; if (m === 'to') { [a.x, a.y] = p; a.to = ''; } else (a.via ??= []).push(p); }); });
const hand = () => {
  const k = W.kind, S = k === 'drill' ? { title: 'تمرين جديد', w: 30, h: 20, players: [{ id: '1', x: 6, y: 10 }, { id: '2', x: 16, y: 10 }], balls: ['1'], steps: [{ text: '1 يمرر إلى 2', do: [{ who: '1', act: 'pass', to: '2' }] }] } : { title: `${KIND[k]} ${W.form}`, base: 'shape', phase: k === 'sit' ? 'def' : 'build', balls: [k === 'sit' ? 'o1' : 'GK'], steps: [{ text: '', do: [{ who: '6', act: 'run', x: 28, y: 22 }] }] };
  const d = tidy({ id: uid(), kind: k, form: k === 'drill' ? '' : W.form, text: W.text.trim(), hand: true, wrong: [], ok: false, at: Date.now(), spec: S }); D.d.unshift(d); save(); location.hash = `edit/${d.id}`;
};
/* ---------- العرض والتنزيل ---------- */
const view = (d) => {
  cur = d; const S = d.spec, R = read(S), add = `/app/session#add/g_${d.id}`;
  $('h').innerHTML = `<h2>${iso(S.title)}</h2><p class="hint">${KIND[d.kind]}${d.form ? ` · ${iso(d.form)}` : ''}${S.phase ? ` · ${PHASE[S.phase]}` : ''} · المساحة ${S.w} × ${S.h} م</p>`; load(S, true);
  $('b').innerHTML = `<div class="rw"><button class="bt go" data-vd>${ic('film')}جهّز الفيديو</button><button class="bt" data-im>${ic('image')}نزّل الصورة</button><a class="bt" href="${add}">${ic('session')}أضفه إلى حصة</a><a class="bt" href="#edit/${d.id}">${ic('draw')}عدّله</a></div><div id="dw" role="status"></div>
${S.goal ? `<h3>الهدف</h3><p>${iso(S.goal)}</p>` : ''}${S.org ? `<h3>التنظيم</h3><p>${iso(S.org)}</p>` : ''}<h3>الخطوات</h3><ol>${S.steps.map((s, i) => `<li>${iso(s.text || R[i].join('، '))}</li>`).join('')}</ol>${S.points.length ? `<h3>نقاط التدريب</h3><ul>${S.points.map((p) => `<li>${iso(p)}</li>`).join('')}</ul>` : ''}<h3>الصورة</h3><div class="pic">${still(S)}</div>${d.text ? `<h3>شرحك كما كتبته</h3><p style="white-space:pre-line">${iso(d.text)}</p>` : ''}<label class="fd"><span>اسم الرسم</span><input id="nm" maxlength="70" value="${esc(S.title)}"></label>`;
};
const file = (d, x) => `${d.spec.title.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'رسم'}.${x}`;
/** الحفظ في الجهاز: مشاركة في الجوال، وتنزيل في الكمبيوتر، وفي المعاينة عن طريق الصفحة الخارجية */
const out = async (blob, name) => {
  if (window.saveFile) return window.saveFile(blob, name);
  const f = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); return true;
};
let ready = null;
const mkVideo = async (d, b) => {
  const g = ++G0, w = $('dw'); b.disabled = true; play(false); w.innerHTML = '<div class="box"><p id="pc">نجهّز الفيديو: 0%</p><p class="hint">ابقَ في هذه الصفحة حتى يكتمل.</p></div>';
  try { const v = await video(d.spec, X.logo, (p) => { const e = $('pc'); if (e && g === G0) e.textContent = `نجهّز الفيديو: ${Math.round(p * 100)}%`; }, () => g !== G0); if (!v || g !== G0) return; ready = [v, file(d, v.type.includes('webm') ? 'webm' : 'mp4')]; w.innerHTML = `<div class="box"><p><b>الفيديو جاهز</b></p><button class="bt go" data-sv style="margin-top:8px">احفظ الفيديو في جهازك</button></div>`; w.querySelector('button').focus({ preventScroll: true }); }
  catch (e) { console.error(e); w.innerHTML = '<div class="box ask"><p>هذا المتصفح لا يدعم تجهيز الفيديو. حدّث المتصفح، أو افتح الموقع من Chrome أو Safari. الصورة والعرض المتحرك يعملان هنا.</p></div>'; }
  b.disabled = false;
};
/* ---------- الأزرار ---------- */
const sync = () => { if ($('tx')) { W.text = $('tx').value; put('sf-txt', W.text || null); } }, need = () => { if (!ok) say('تعذر فتح رسوماتك المحفوظة. حدّث الصفحة'); return ok; };
$('v').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b || b.closest('#pl')) return; const d = b.dataset, has = (k) => k in d;
  if (has('kd')) { sync(); W.kind = d.kd; fresh(); $('b').querySelector(`[data-kd="${d.kd}"]`).focus(); return; }
  if (has('ex')) { $('tx').value = EX[W.kind]; sync(); $('tx').focus(); return; }
  if (has('back')) { fresh(); return; }
  if (has('stop')) { G0++; put('sf-job', null); cur && $('fxw') ? edit(cur, true) : fresh(); return; }
  if (!need()) return;
  if (has('go')) { sync(); if (W.text.trim().length < 10) { say(FAIL.bad); $('tx').focus(); return; } say(''); go({ ...W, text: W.text.trim() }); }
  else if (has('hand')) { sync(); hand(); }
  else if (has('cp')) { const q = structuredClone(find(d.cp)); q.id = uid(); q.spec.title = `${q.spec.title} (نسخة)`.slice(0, 70); D.d.unshift(q); save(); route(true); }
  else if (has('dl')) { const i = D.d.findIndex((q) => q.id === d.dl), [q] = D.d.splice(i, 1); save(); route(true); undo('حذفنا الرسم', () => { D.d.splice(i, 0, q); save(); route(true); }); }
  else if (has('see')) { E = null; edit(cur, true); t0 = M.F.find((f) => f.k === 'ex' && f.i === +d.see).t0 + 0.01; play(); $('pl').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  else if (has('ed')) { E = { k: +d.ed, tap: null }; edit(cur, true); $('pl').scrollIntoView({ block: 'start' }); }
  else if (has('done')) { E = null; edit(cur, true); }
  else if (has('tp') || has('tv')) { const m = has('tp') ? 'to' : 'via', j = +(d.tp ?? d.tv); E.tap = E.tap?.j === j && E.tap.m === m ? null : { j, m }; edit(cur, true); $('pl').scrollIntoView({ block: 'start' }); }
  else if (has('vx')) change((S) => { delete S.steps[E.k].do[d.vx].via; });
  else if (has('ad')) change((S) => { S.steps[E.k].do.splice(+d.ad, 1); });
  else if (has('aa')) change((S) => { const w = S.steps[E.k].do.at(-1)?.who ?? S.balls[0] ?? S.players[0]?.id, p = S.players.find((q) => q.id === w) ?? { x: 5, y: 5 }; S.steps[E.k].do.push({ who: w, act: 'run', to: '', x: cl(p.x + S.w / 6, S.w), y: p.y }); });
  else if (has('sa')) { const n = cur.spec.steps.length, w = cur.spec.players.find((p) => team(p.id) === 'us')?.id ?? '1'; if (n >= 16) { say('أكثر عدد للخطوات 16'); return; } const c = compile(cur.spec).steps.at(-1), p = c?.at(w, 99) ?? [5, 5]; E = { k: n, tap: null }; change((S) => { S.steps.push({ src: [], text: '', do: [{ who: w, act: 'run', to: '', x: cl(p[0] + S.w / 6, S.w), y: cl(p[1], S.h) }] }); }); $(`s${n}`)?.scrollIntoView({ block: 'nearest' }); }
  else if (has('sm')) { const i = E.k, j = i + +d.sm; E.k = j; change((S) => { [S.steps[i], S.steps[j]] = [S.steps[j], S.steps[i]]; }); cur.wrong = cur.wrong.filter((w) => w.s !== i && w.s !== j); }
  else if (has('sd')) { const i = E.k; E = null; change((S) => { S.steps.splice(i, 1); }); cur.wrong = cur.wrong.filter((w) => w.s !== i).map((w) => (w.s > i ? { ...w, s: w.s - 1 } : w)); edit(cur, true); }
  else if (has('un')) { const s = H.pop(); if (s) { [cur.spec, cur.wrong, cur.text, cur.hand] = JSON.parse(s); tidy(cur); if (E && E.k >= cur.spec.steps.length) E = null; if (E) E.tap = null; save(); edit(cur, true); } }
  else if (has('pa')) { E.p = d.pa; E.i = null; change((S) => { S.players.push({ id: d.pa, x: d.pa === 'OGK' ? S.w - 2 : d.pa === 'GK' ? 2 : S.w / 2, y: S.h / 2 }); }); }
  else if (has('pd')) { const id = E.p; E.p = null; change((S) => { S.players = S.players.filter((p) => p.id !== id); S.balls = S.balls.filter((p) => p !== id); S.units = S.units.map((u) => u.filter((p) => p !== id)); S.steps.forEach((s) => { s.do = s.do.filter((a) => a.who !== id && a.to !== id); }); }); }
  else if (has('bl')) change((S) => { S.balls = S.balls.includes(E.p) ? S.balls.filter((p) => p !== E.p) : [...S.balls, E.p]; });
  else if (has('ia')) change((S) => { const x = S.w / 2, y = S.h / 2, id = `k${Date.now() % 1e4}`, sd = ['right', 'left', 'top', 'bottom'].find((q) => !S.items.some((o) => o.type === 'goal' && o.side === q)); E.i = id; E.p = null; S.items.push(d.ia === 'goal' ? { id, type: 'goal', side: sd ?? 'right', pos: /top|bottom/.test(sd) ? x : y, size: Math.min(7.3, S.h / 3) } : { id, type: d.ia, x, y: y + 2, ...(d.ia === 'gate' ? { x2: x, y2: y + 4 } : d.ia === 'zone' ? { x2: x + S.w / 5, y2: y + S.h / 4 } : {}) }); });
  else if (has('ix')) { const id = E.i; E.i = null; change((S) => { S.items = S.items.filter((o) => o.id !== id); S.steps.forEach((s) => { s.do = s.do.filter((a) => a.to !== id); }); }); }
  else if (has('ok')) { cur.ok = true; E = null; H = []; save(); location.hash = `view/${cur.id}`; }
  else if (has('ig')) change((S) => { S.notes = [...S.notes, ...S.unclear.flatMap((u) => u.src)]; S.unclear = []; });
  else if (has('fx') || has('as')) { const t = has('fx') ? $('fx').value.trim() : cur.spec.unclear.map((u, i) => [u, $('b').querySelector(`[data-an="${i}"]`).value.trim()]).filter((q) => q[1]).map(([u, a]) => `${u.ask.replace(/[؟?،,.؛;\n]/g, ' ').trim()}: ${a}`).join('\n'); if (t.length < 2) { say('اكتب التصحيح أو الإجابة أولًا'); return; } say(''); E = null; b.disabled = true; go({ id: cur.id, kind: cur.kind, form: cur.form, text: cur.text, prev: cur.spec, fix: t, old: snap(cur) }); $('fxw').scrollIntoView({ block: 'center' }); }
  else if (has('vd')) mkVideo(cur, b);
  else if (has('im')) { b.disabled = true; try { await out(await image(cur.spec, X.logo), file(cur, 'png')); } catch (x) { console.error(x); say('ما انحفظت الصورة، حاول مرة ثانية'); } b.disabled = false; }
  else if (has('sv') && ready) { const r = await Promise.resolve(out(...ready)).catch(() => false); if (r) b.textContent = 'انحفظ الفيديو'; }
});
$('v').addEventListener('change', (e) => {
  const t = e.target, d = t.dataset; if (t.id === 'fo') { W.form = t.value; put('sf-form', t.value); document.dispatchEvent(new Event('sf-go')); return; }
  if (d.a) { const [j, k] = d.a.split('.'); E.tap = null; change((S) => { const a = S.steps[E.k].do[j]; a[k] = t.value; if (k === 'to' && t.value) { delete a.x; delete a.y; } if (k === 'who' && a.to === a.who) a.to = ''; if (k === 'act') { if (t.value === 'shot' || t.value === 'take') { delete a.x; delete a.y; delete a.via; a.to = ''; } else if (/pass|lob/.test(t.value)) delete a.via; } }); $('b').querySelector(`[data-a="${d.a}"]`)?.focus({ preventScroll: true }); }
  else if (d.st) change((S) => { S.steps[d.st].text = t.value; });
  else if (d.wh) change((S) => { const v = Math.max(8, Math.min(d.wh === 'w' ? 105 : 68, +t.value || S[d.wh])), r = v / S[d.wh], k = d.wh === 'w' ? 0 : 1, m = (o, x) => { if (o[x] != null) o[x] *= r; }; [...S.players, ...S.items, ...S.steps.flatMap((s) => s.do)].forEach((o) => { m(o, 'xy'[k]); m(o, ['x2', 'y2'][k]); o.via?.forEach((q) => { q[k] *= r; }); if (o.pos != null && /left|right/.test(o.side) === !!k) o.pos *= r; }); S[d.wh] = v; });
  else if ('rn' in d) { const a = E.p, n = t.value; E.p = n; change((S) => { const f = (x) => (x === a ? n : x); S.players.forEach((p) => { p.id = f(p.id); }); S.balls = S.balls.map(f); S.units = S.units.map((u) => u.map(f)); S.steps.forEach((s) => { s.text = s.text.replace(new RegExp(`(?<!\\d)${a}(?!\\d)`, 'g'), n); s.do.forEach((q) => { q.who = f(q.who); q.to = f(q.to); }); }); }); }
  else if (t.id === 'nm') { cur.spec.title = t.value.trim() || cur.spec.title; tidy(cur); save(); view(cur); }
});
$('v').addEventListener('input', (e) => { if (e.target.id === 'tx') sync(); });
const route = (first) => {
  G0++; E = null; H = []; ready = null; const [a, b] = location.hash.slice(1).split('/'), d = find(b); cur = null;
  if ((a === 'edit' || a === 'view') && !ok) head('<p>نفتح رسمك…</p>'); else if (a === 'view' && d?.ok) view(d); else if ((a === 'edit' || a === 'view') && d) edit(d); else if (a === 'all') all(); else { fresh(); resume(); }
  document.dispatchEvent(new Event('sf-go')); if (!first) { scrollTo(0, 0); $('v').focus({ preventScroll: true }); }
};
/* إذا تحدّثت الصفحة أثناء الرسم نكمل متابعة نفس الطلب */
let once = false; const resume = () => { if (once || !ok) return; once = true; let q = null; try { q = JSON.parse(get('sf-job')); } catch { /* تالف */ } if (q?.job && !q.id && Date.now() - q.at < 6e5) go(q); else put('sf-job', null); };
W.form = FORMS.includes(get('sf-form')) ? get('sf-form') : '4-3-3'; W.text = get('sf-txt') ?? '';
addEventListener('hashchange', () => route()); route(true);
fetch('/app/api/drawings').then((r) => { if (!r.ok) throw 0; return r.json(); }).then(({ data }) => { D = clean(data); ok = true; sync(); route(true); }).catch(() => say('تعذر فتح رسوماتك المحفوظة. حدّث الصفحة'));

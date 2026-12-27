/** القائمة الجانبية المنسدلة والوقت المتبقي وزر التوسيع، تُضاف لكل صفحة محمية. */
const F = ['4-3-3', '4-2-3-1', '4-4-2', '3-5-2', '5-3-2', '3-4-3'];
const PH = [['shape', 'الشكل والشرح'], ['attack', 'طريقة الهجوم'], ['defend', 'طريقة الدفاع'], ['sol', 'المشكلات والحلول'], ['build', 'البناء'], ['poss', 'الاستحواذ'], ['def', 'الحالة الدفاعية'], ['att', 'الحالة الهجومية'], ['da', 'التحول من الدفاع للهجوم'], ['ad', 'التحول من الهجوم للدفاع'], ['fin', 'الإنهاء'], ['ten', 'النقص العددي']];
const ltr = (s) => `<bdi dir="ltr">${s}</bdi>`;
/** [الصفحة، الاسم، [[الرابط، الاسم، [روابط فرعية]]]] */
const MENU = [
  ['identity', 'هوية فريقك', [['lineup', 'التشكيلة'], ['style', 'طريقة اللعب'], ['values', 'مبادئ الفريق'], ['show', 'العرض على اللاعبين']]],
  ['plans', 'خطط اللعب', F.map((f) => [f, ltr(f), PH.map(([i, t]) => [`${f}/${i}`, t])])],
  ['tasks', 'مهام اللاعبين', F.map((f) => [`${f.replaceAll('-', '')}-1-1`, ltr(f)])],
  ['coach', 'الفيديوهات', [['s1', 'حلول الخطتين'], ['s2', 'النقص العددي'], ['s3', 'حصص مراحل اللعب'], ['s4', 'مكتبة الفيديو']]],
  ['season', 'الموسم الكامل', [['wk', 'الحصص'], ['hl', 'حلول الخطتين'], ['tn', 'النقص العددي'], ['sm', 'خريطة الموسم'], ['lbs', 'مكتبة التمارين'], ['hw', 'قبل أن تبدأ']]],
];
export function bar(page, left, missing) {
  // روابط نفس الصفحة تبقى داخلها بدون إعادة تحميل
  const a = (p, h, t) => `<a href="${p === page ? '' : `/app/${p}`}#${h}">${t}</a>`;
  const menu = MENU.map(([p, t, subs]) => `<details name="m1"${p === page ? ' open class="cur"' : ''}><summary>${t}</summary>${subs.map(([h, n, deep]) => (deep
    ? `<details name="m2" data-h="${h}"><summary>${n}</summary>${deep.map(([dh, dn]) => a(p, dh, dn)).join('')}</details>` : a(p, h, n))).join('')}</details>`).join('');
  return `<style>#sq{background:#0d1a16;color:#f5f1e8;font:700 15px/1.4 B,Tahoma,sans-serif;position:sticky;top:0;z-index:40}#sq>div{padding:6px 12px;display:flex;gap:6px;align-items:center}#sq a{color:inherit;text-decoration:none;padding:10px 12px;border-radius:9px;white-space:nowrap}#sq a:hover{background:#2a4d42}#sqm{background:#d9a441;color:#1d3a31;border:0;border-radius:10px;min-height:44px;padding:4px 16px;font:800 17px B,Tahoma,sans-serif;cursor:pointer}#sqt{margin-inline-start:auto;color:#e8c27a;padding-inline:8px;white-space:nowrap}
#sn{position:fixed;inset-block:0;inset-inline-start:0;width:min(300px,86vw);background:#14251f;color:#f5f1e8;z-index:60;overflow:auto;overscroll-behavior:contain;padding:12px 10px 30px;font:700 16px/1.4 B,Tahoma,sans-serif;visibility:hidden;transform:translateX(100%);transition:transform .22s,visibility .22s}#sn.on{visibility:visible;transform:none}#sn>b{display:block;font-size:20px;font-weight:800;padding:8px 10px 12px;color:#e8c27a}
#sn summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;min-height:50px;padding:6px 14px;border-radius:10px;font-weight:800;font-size:18px}#sn summary::-webkit-details-marker{display:none}#sn summary::after{content:"";width:8px;height:8px;border:solid #e8c27a;border-width:0 3px 3px 0;transform:rotate(45deg)}#sn [open]>summary::after{transform:rotate(225deg)}#sn>details{margin-bottom:6px;background:#1d3a31;border-radius:12px;overflow:hidden}#sn>.cur>summary{color:#e8c27a}
#sn details details{border-top:1px solid #2f5a4d}#sn details details summary{font-size:17px;min-height:46px;padding-inline:20px}#sn a{display:flex;align-items:center;min-height:44px;padding:4px 20px;color:#dbe8e0;text-decoration:none;border-top:1px solid #2f5a4d}#sn details details a{padding-inline-start:34px;background:#172d26}#sn a:hover,#sn summary:hover{background:#2a4d42}#sn a[aria-current]{background:#d9a441;color:#1d3a31}#sn :focus-visible,#sq :focus-visible{outline:3px solid #fff;outline-offset:-3px}
#sb{position:fixed;inset:0;background:#0009;z-index:50}#sb[hidden]{display:none}
@media(min-width:1100px){body{padding-inline-start:280px}#sn{width:280px;visibility:visible;transform:none}#sqm,#sb{display:none!important}}@media(prefers-reduced-motion:reduce){#sn{transition:none}}
.sqx{background:#d9a441;color:#1d3a31;border:0;border-radius:10px;min-height:44px;padding:4px 16px;font:800 16px B,Tahoma,sans-serif;cursor:pointer}figcaption .sqx{display:block;margin-top:8px}
.sqf{position:fixed!important;inset:0!important;z-index:90!important;width:100vw!important;max-width:none!important;height:100dvh!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;display:flex!important;flex-direction:column;background:#1d3a31!important;color:#fff;overflow:auto}.sqf video{flex:1;min-height:0;height:0;object-fit:contain;aspect-ratio:auto!important;background:#0d1a16!important}.sqf .st{flex:1 1 0;min-height:180px}.sqf .st>div{position:absolute;inset:0}.sqf .st svg{width:100%;height:100%;max-height:none}.sqf .cp{min-height:70px}
.nolk .lk{display:none!important}.nolk [data-lk]{opacity:.55;text-decoration:line-through}
.soon{position:relative}.soon img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;opacity:.45}.soon em{position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:19px}
@media print{#sq,#sn,#sb{display:none!important}body{padding:0!important}}</style>
<div id="sq"><div><button id="sqm" aria-expanded="false" aria-controls="sn">☰ القائمة</button><span id="sqt">${left === null ? 'وضع المدرب' : ''}</span>${left === null ? '<a href="/admin.html">الأكواد</a>' : '<a href="/app/logout">خروج</a>'}</div></div>
<nav id="sn" aria-label="قائمة الموقع"><b>القائمة</b>${menu}</nav><div id="sb" hidden></div>
<script>{const g=i=>document.getElementById(i);document.body.prepend(g('sq'),g('sn'),g('sb'));
const left=${left === null ? 'null' : Math.floor(left)},end=left===null?null:performance.timeOrigin+performance.now()+left,t=g('sqt');
const tick=()=>{const ms=end-Date.now();if(ms<=0){location.replace('/?locked=1');return}const m=Math.ceil(ms/6e4),d=Math.floor(m/1440),h=Math.floor(m%1440/60);t.textContent='باقي: '+(d?d+' يوم و'+h+' ساعة':h?h+' ساعة و'+m%60+' دقيقة':m+' دقيقة')};
if(end!==null){tick();setInterval(tick,1e4)}
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
const nav=o=>{g('sn').classList.toggle('on',o);g('sb').hidden=!o;g('sqm').setAttribute('aria-expanded',o)};
g('sqm').onclick=()=>nav(true);g('sb').onclick=()=>nav(false);addEventListener('keydown',e=>e.key==='Escape'&&nav(false));
g('sn').addEventListener('click',e=>e.target.closest('a')&&nav(false));
const mark=()=>{let h=location.hash;try{h=decodeURIComponent(h)}catch{}if('${page}'==='plans')h=h.split('/').slice(0,2).join('/');document.querySelectorAll('#sn a[href^="#"]').forEach(a=>{const on='${page}'==='tasks'?a.getAttribute('href').split('-')[0]===h.split('-')[0]:a.getAttribute('href')===h;on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on){const d=a.closest('[data-h]');if(d)d.open=true}})};
mark();addEventListener('hashchange',mark);if('${page}'==='tasks')document.addEventListener('click',()=>setTimeout(mark));
if('${page}'==='plans'&&!location.hash&&innerWidth<1100)nav(true);
for(const n of ${JSON.stringify(missing)}){const v=document.querySelector('video[src="v/'+n+'.mp4"]');if(!v)continue;const b=document.createElement('div');b.className='soon';b.innerHTML='<img alt="" src="v/'+n+'.jpg"><em>الفيديو يُضاف قريبًا</em>';v.replaceWith(b)}
/* خطوط الربط بين اللاعبين: زر واحد لكل الصفحات */
const H=document.documentElement,lks=()=>document.querySelectorAll('[data-lk]').forEach(b=>b.setAttribute('aria-pressed',!H.classList.contains('nolk')));
try{if(localStorage.getItem('nolk')==='1')H.classList.add('nolk')}catch{}lks();addEventListener('hashchange',()=>setTimeout(lks));
document.addEventListener('click',e=>{if(!e.target.closest('[data-lk]'))return;const o=H.classList.toggle('nolk');try{localStorage.setItem('nolk',o?'1':'0')}catch{}lks()});
/* التوسيع: ملء الشاشة من المتصفح، وإذا منعه الجهاز نكبّر داخل الصفحة */
let big=null;const tell=f=>{if(parent!==window)parent.postMessage({full:f},'*')};
const small=()=>{if(!big)return;big.box.classList.remove('sqf');big.b.textContent='توسيع';big=null;tell(false);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
const grow=(box,b)=>{big={box,b};box.classList.add('sqf');b.textContent='تصغير';tell(true)};
const btn=(box,v)=>{const b=document.createElement('button');b.type='button';b.className='sqx';b.textContent='توسيع';b.onclick=async()=>{if(big){small();return}
if(v){try{if(v.requestFullscreen){await v.requestFullscreen();v.play().catch(()=>{});return}if(v.webkitEnterFullscreen){v.webkitEnterFullscreen();return}}catch{}grow(box(),b);v.play().catch(()=>{});return}
grow(box(),b);document.documentElement.requestFullscreen?.().catch(()=>{})};return b};
document.querySelectorAll('figure video').forEach(v=>{const f=v.closest('figure');f.querySelector('figcaption').append(btn(()=>f,v))});
const ct=document.querySelector('.ct');if(ct)ct.append(btn(()=>ct.closest('dialog')||ct.parentElement));
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)small()});addEventListener('keydown',e=>e.key==='Escape'&&small());addEventListener('hashchange',small);g('dg')?.addEventListener('close',small)}</script>`;
}

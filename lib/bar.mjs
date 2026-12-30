/** القائمة الجانبية المنسدلة (فيها كل الروابط والوقت المتبقي والخروج) وزر التوسيع، تُضاف لكل صفحة محمية. */
import { G, TEAM, PLAN, SIT, TRAIN, DRAW, SESSION, VIDEO, SKILL, steps } from './path.mjs';
import { ic, sprite } from './icons.mjs';
import { motion } from './motion.mjs';
/** مصادر برخصة مفتوحة، ومناهج رسمية متاحة للقراءة مجانًا (لا ننسخ منها) */
const OPEN = [
  ['رخصة مفتوحة، ويُسمح بإعادة الاستخدام مع ذكر المصدر', [
    ['Wikipedia: التشكيلات وتاريخها', 'CC BY-SA', 'https://en.wikipedia.org/wiki/Formation_(association_football)'],
    ['Frontiers: التحول الهجومي ونجاحه', 'CC BY', 'https://frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2024.1462932/pdf'],
    ['Frontiers: كيف نحدد تشكيل الفريق', 'CC BY', 'https://frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2024.1512386/pdf'],
    ['PLOS ONE: القلوب في خط الثلاثة والأربعة', 'CC BY', 'https://publikationen.bibliothek.kit.edu/1000144265/148557535'],
    ['PLOS ONE: مراجعة الألعاب المصغرة', 'CC BY', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7880470'],
  ]],
  ['مناهج رسمية مجانية للقراءة، وحقوقها لأصحابها', [
    ['الاتحاد الأسترالي: المنهج الوطني', '', 'https://footballaustralia.com.au/media/document/1046'],
    ['الاتحاد الأمريكي: نماذج اللعب', '', 'https://www.ussoccer.com/us-way/player-development/game/game-models/u13-u14'],
    ['FIFA Training Centre: خطط حصص', '', 'https://fifatrainingcentre.com/en/downloadable-session-plans-now-available.php'],
    ['The FA: مركز المدربين', '', 'https://www.thefa.com/bootroom/resources/england-dna/how-we-play/in-possession'],
    ['أكاديمية أياكس', '', 'https://english.ajax.nl/youth-academy.htm'],
    ['الاتحاد الأسترالي: حصص مرحلة المهارة', '', 'https://playfootball.com.au/coach/skill-acquisition-phase-sessions'],
    ['الاتحاد الأمريكي: خطط حصص 11 ضد 11', '', 'https://dt5602vnjxv0c.cloudfront.net/portals/10017/docs/coach_resources/edu-v1-11v11-12wk-practiceplans-vol1.pdf'],
    ['The FA: الجري بالكرة', '', 'https://www.thefa.com/bootroom/resources/coaching/how-to-encourage-running-with-the-ball'],
    ['The FA: الضغط الناجح', '', 'https://www.thefa.com/bootroom/resources/coaching/press-for-success'],
    ['The FA: دليل رخصة UEFA B', '', 'https://ourcitysc.com/docs/coaches/UEFA_B_Technical_Guidelines.pdf'],
  ]],
  ['مدربون ومواقع تدريب، للقراءة وحقوقها لأصحابها', [
    ['SoccerXpert: أفكار تمارين', '', 'https://soccerxpert.com/drills'],
    ['Modern Soccer Coach: أنماط التمرير', '', 'https://www.modernsoccercoach.com/post/5-pro-level-high-intensity-technical-passing-drills'],
    ['Little Lever SC: كتاب الروندو', '', 'https://littleleversportsclub.com/wp-content/uploads/2025/06/Rondos-Positional-Games.pdf'],
    ['Sport Session Planner: الجري بالكرة', '', 'https://www.sportsessionplanner.com/s/3OHIh/Running-With-The-ball.html'],
    ['Spanish Football Desk: الضغط العكسي', '', 'https://spanishfootballdesk.com/counterpressing-five-second-rule-youth-rondo'],
    ['CoachNotes: الضغط العكسي', '', 'https://coachnotes.co.uk/blogs/how-to-coach/how-to-coach-counter-pressing'],
    ['iCoach Football: الإنهاء والعرضيات', '', 'https://www.icoachfootball.net/1v1-finishing-drills-soccer/'],
    ['Football Coach Hub: العرضيات', '', 'https://footballcoachhub.com/football-crossing-drills'],
    ['Professional Soccer Coaching: العرضيات والإنهاء', '', 'https://www.professionalsoccercoaching.com/attacking-phases-of-play/coachcrossingfinishing'],
    ['Gaffer Book: انطلاق الظهير', '', 'https://gafferbook.com/drills/build-up-play/full-back-receive-and-go/'],
  ]],
];
const F0 = '<bdi class="fnow" dir="ltr">4-3-3</bdi>';
const heads = (l, fn) => l.flatMap(([g, x]) => [[null, g], ...x.map(fn)]);
/** القائمة بترتيب عمل المدرب: [الصفحة، الاسم، [[الرابط، الاسم، أيقونة]]]. روابط الخطط والمهام تتبع التشكيلة المختارة */
const MENU = [
  ['identity', 'فريقك', TEAM],
  ['forms', 'التشكيلات', G.flatMap(([g, l]) => [[null, g], ...l.map((f) => [f, `<bdi dir="ltr">${f}</bdi>`])])],
  ['plans', `خطة ${F0}`, heads(PLAN, ([h, n]) => [h, n])],
  ['tasks', 'مهام اللاعبين', heads(SIT, ([h, n]) => [h, n])],
  ['drills', 'التدريبات', heads(TRAIN, ([h]) => [h, SKILL[h], h])],
  ['draw', 'ارسم شرحك', DRAW],
  ['session', 'الحصص التدريبية', SESSION],
  ['coach', 'الفيديوهات', VIDEO],
];
const hash = (p, h) => (p === 'plans' ? `4-3-3/${h}` : p === 'tasks' ? `433-1-${h}` : h);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** ترحيب باسم المشترك المكتوب مع كوده */
export function hello(name) {
  const n = String(name ?? '').trim().replace(/^(ال)?(كوتش|كابتن|مدرب)\s+/, '');
  return n ? `أهلًا كوتش <bdi>${esc(n)}</bdi>` : 'أهلًا يا كوتش';
}
/** يوضع داخل head ليظهر الوضع الصحيح من أول لحظة */
export const HEAD = '<link rel="icon" href="/assets/icon.svg"><link rel="apple-touch-icon" href="/assets/icon-180.png"><link rel="stylesheet" href="/assets/theme.css"><link rel="stylesheet" href="/assets/menu.css"><script src="/assets/theme.js"></script>';
/** يركّب الصفحة المحمية: الألوان، والترحيب، ثم القائمة */
export function compose(html, page, left, missing, name) {
  const h = (page === 'home' ? motion(html) : html).replace('</head>', () => `${HEAD}</head>`).replace('<!--hi-->', () => hello(name));
  const at = h.lastIndexOf('</body>');
  return h.slice(0, at) + bar(page, left, missing, name) + h.slice(at);
}
export function bar(page, left, missing, name) {
  const a = (p, h, t, i) => p === 'forms' ? `<a data-form="${h}" href="${page === 'plans' ? '' : '/app/plans'}#${h}/film"><span>${t}</span></a>` : `<a data-p="${p}" data-h="${h}" href="${p === page ? '' : `/app/${p}`}#${hash(p, h)}">${i ? ic(i) : ''}<span>${t}</span></a>`;
  const menu = `<a class="fc" href="/app/plans#all"><span><small>تشكيلتك الآن</small><b>${F0}</b></span><em class="fset">غيّرها</em></a>` + MENU.map(([p, t, l], n) => `<details name="m1"${p === page ? ' open class="cur"' : ''}><summary><i class="no">${n + 1}</i><span>${t}</span></summary>${l.map(([h, x, i]) => (h === null ? `<b class="gh">${x}</b>` : a(p, h, x, i))).join('')}</details>`).join('');
  const open = `<details name="m1" id="osr"><summary>${ic('open')}<span>المصادر المفتوحة</span></summary>${OPEN.map(([g, l]) => `<b class="gh">${g}</b>${l.map(([n, c, u]) => `<a href="${u}" target="_blank" rel="noopener"><span>${n}${c ? ` <bdi dir="ltr">${c}</bdi>` : ''}</span></a>`).join('')}`).join('')}<p>الشرح والرسومات والتمارين مكتوبة ومرسومة لهذا الموقع. لم ننسخ نصًا أو صورة من هذه المصادر.</p></details>`;
  return `${sprite}<style>.sqx{background:#F26B1D;color:#0B2A1C;border:0;border-radius:10px;min-height:44px;padding:4px 16px;font:800 16px B,Tahoma,sans-serif;cursor:pointer}figcaption .sqx{display:block;margin-top:8px}
.sqf{position:fixed!important;inset:0!important;z-index:90!important;width:100vw!important;max-width:none!important;height:100dvh!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;display:flex!important;flex-direction:column;background:#0C3A26!important;color:#fff;overflow:auto}.sqf video{flex:1;min-height:0;height:0;object-fit:contain;aspect-ratio:auto!important;background:#072014!important}.sqf .st{flex:1 1 0;min-height:180px}.sqf .st>div{position:absolute;inset:0}.sqf .st svg{width:100%;height:100%;max-height:none}.sqf .cp{min-height:70px}
.nolk .lk,.nolk .zn{display:none!important}.nolk [data-lk]{opacity:.55;text-decoration:line-through}
.soon{position:relative}.soon img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;opacity:.45}.soon em{position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:19px}</style>
<header id="tp"><button id="sqm" aria-expanded="false" aria-controls="sn" aria-label="افتح القائمة"><i></i><i></i><i></i></button><a class="lg0" href="/app/home" aria-label="الرئيسية"><img class="lgd" src="/assets/logo.svg" alt="Space Foot ++"><img class="lgl" src="/assets/logo-d.svg" alt="Space Foot ++"></a><button class="thm" type="button" aria-label="الوضع النهاري">${ic('sun').replace('ic"', 'ic on-d"')}${ic('moon').replace('ic"', 'ic on-l"')}</button></header>
<nav id="sn" aria-label="قائمة الموقع"><p class="hi0">${hello(name)}</p><a href="/app/home"${page === 'home' ? ' aria-current="page"' : ''}>${ic('home')}الرئيسية</a>${menu}<p id="sqt">${left === null ? 'وضع المدرب' : ''}</p>${left === null ? `<a id="sqo" href="/admin.html">${ic('codes')}<span>الأكواد</span></a>` : `<a id="sqo" href="/app/logout">${ic('out')}<span>خروج</span></a>`}${open}</nav><div id="sb"></div>
<script src="/assets/menu.js"></script><script type="application/json" id="pth">${JSON.stringify(steps(page))}</script>
<script>{const g=i=>document.getElementById(i);document.body.prepend(g('tp'),g('sn'),g('sb'));
const left=${left === null ? 'null' : Math.floor(left)},end=left===null?null:performance.timeOrigin+performance.now()+left,t=g('sqt');
const tick=()=>{const ms=end-Date.now();if(ms<=0){location.replace('/?locked=1');return}const m=Math.ceil(ms/6e4),d=Math.floor(m/1440),h=Math.floor(m%1440/60);t.textContent='باقي: '+(d?d+' يوم و'+h+' ساعة':h?h+' ساعة و'+m%60+' دقيقة':m+' دقيقة')};
if(end!==null){tick();setInterval(tick,1e4)}
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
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
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)small()});addEventListener('keydown',e=>e.key==='Escape'&&small());addEventListener('hashchange',small);g('dg')?.addEventListener('close',small)}</script><script src="/assets/guide.js"></script>`;
}

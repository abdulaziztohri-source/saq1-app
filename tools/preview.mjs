/** يبني نسخة معاينة من نفس صفحات الموقع في مجلد preview/ (خارج git). أكوادها تجريبية ولا تتصل بالموقع. */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { compose } from '../lib/bar.mjs';
import { ic, ICONS } from '../lib/icons.mjs';
import { NAMES, PART } from '../lib/videos.mjs';
import { bundle } from './draw.mjs';

// نفس كود الرسم الذي يشتغل في السيرفر، والمعاينة تسأل Claude من حساب من يفتحها
const GEN = await bundle({ stdin: { contents: "export { generate, MAX_TEXT } from './lib/draw.mjs'", resolveDir: '.' }, globalName: 'GEN' });

const out = 'preview', p = `${out}/p`;
rmSync(out, { recursive: true, force: true });
mkdirSync(`${p}/v`, { recursive: true });
cpSync('public/assets', `${p}/assets`, { recursive: true });
for (const n of NAMES) cpSync(`content/v/${n}.jpg`, `${p}/v/${n}.jpg`);
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error(`المعاينة: لم أجد ${a}`); return s.replaceAll(a, b); };

// وسيط داخل كل صفحة: الروابط والطلبات تروح للإطار الخارجي بدل السيرفر
const SHIM = `<script>{const w={};let k=0;document.documentElement.classList.add('in-preview');
addEventListener('message',e=>{const d=e.data||{};if(e.source!==parent)return;if(w[d.id]){w[d.id](d);delete w[d.id]}});
window.saveFile=(blob,name)=>new Promise(r=>{const id='s'+(++k);w[id]=d=>r(d.status===200);parent.postMessage({id,save:blob,name},'*')});
window.goTo=u=>parent.postMessage({go:u},'*');
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="/"]');if(a){e.preventDefault();goTo(a.getAttribute('href'))}});
window.fetch=(u,o={})=>new Promise(r=>{const id='r'+(++k);w[id]=d=>r(new Response(JSON.stringify(d.body),{status:d.status,headers:{'content-type':'application/json'}}));parent.postMessage({id,url:String(u),method:o.method||'GET',body:typeof o.body==='string'?JSON.parse(o.body):null},'*')});}</script>`;
const head = (s) => s.replace('</head>', `${SHIM}</head>`);
const local = (s) => swap(s, '"/assets/', '"assets/');
// تبديل طريقة العرض داخل نفس القائمة الجانبية، ولا شيء أعلى الصفحة
const PV = `<details class="pvm"><summary>${ic('try')}<span>تجربة المعاينة</span></summary><a href="/pv/user">افتح كمشترك</a><a href="/pv/coach">افتح كمدرب (الأكواد)</a><a href="/pv/plans">دخول سريع بدون كود</a></details>`;

let login = local(readFileSync('public/index.html', 'utf8'));
login = swap(login, "location.href='/app/home'", "goTo('/app/home')");
login = swap(login, "history.replaceState(null,'','/')", '0');
login = swap(login, '</form>', '<p><b>للتجربة:</b> اكتب <bdi dir="ltr">NASHEEN2027</bdi>، أو أي كود تنشئه كمدرب.</p></form>');
login = swap(login, '<span class="sp0"></span>', '<button id="sqm" aria-expanded="false" aria-controls="sn" aria-label="افتح القائمة"><i></i><i></i><i></i></button>');
login = swap(login, '</body>', `<svg width="0" height="0" style="position:absolute"><symbol id="i-try" viewBox="0 0 256 256">${ICONS.try}</symbol></svg><nav id="sn" aria-label="قائمة المعاينة">${PV.replace('<details', '<details open')}</nav><div id="sb"></div><script src="assets/menu.js"></script></body>`);
writeFileSync(`${p}/login.html`, head(login));

let admin = local(readFileSync('public/admin.html', 'utf8'));
admin = swap(admin, "catch{prompt('انسخ:',t)}", "catch{toast('الكود: '+c.code)}");
admin = swap(admin, "bt('تمديد',()=>{const h=Number(prompt('كم ساعة تضيف؟','24'))", "bt('تمديد',async()=>{const h=Number(await ask('كم ساعة تضيف؟','24'))");
admin = swap(admin, "bt('حذف',()=>confirm('تحذف الكود '+c.code+'؟')&&act(", "bt('حذف',async()=>await ask('تحذف الكود '+c.code+'؟')&&act(");
admin = swap(admin, "$('save').onclick=()=>{", "$('save').onclick=()=>{toast('في الموقع ينزل ملف codes.json على جهازك');return;");
admin = swap(admin, "$('files').onchange=async e=>{", "$('files').onchange=async e=>{$('vm').textContent='رفع الفيديو يشتغل في الموقع فقط';e.target.value='';return;");
admin = swap(admin, 'location.reload()', "goTo('/admin.html')");
admin = swap(admin, "$('panel').hidden=$('sqm').hidden=$('sn').hidden=true", "$('panel').hidden=true;$('sqm').hidden=$('sn').hidden=false");
admin = swap(admin, '</nav><div id="sb">', `${PV}</nav><div id="sb">`);
admin = swap(admin, '+location.origin', "+'رابط موقعك'");
admin = admin.replace('</body>', `<style>#ask{border:0;border-radius:16px;padding:20px;background:var(--card);color:var(--ink);width:min(360px,90vw)}#ask::backdrop{background:#0008}#ask div{display:flex;gap:8px;margin-top:14px}#ask button{flex:1}#ask .no{background:var(--ln);border-radius:12px;font-weight:700}</style><dialog id="ask"><form method="dialog"><label id="aq" for="ai"></label><input id="ai" inputmode="decimal"><div><button class="go" value="1">تأكيد</button><button class="no" value="" formnovalidate>إلغاء</button></div></form></dialog><script>const ask=(q,v)=>new Promise(r=>{const d=document.getElementById('ask'),i=document.getElementById('ai');document.getElementById('aq').textContent=q;i.hidden=v==null;i.value=v??'';d.returnValue='';d.onclose=()=>r(d.returnValue?(v==null?true:i.value):null);d.querySelector('form').onsubmit=e=>{e.preventDefault();d.close(e.submitter?.value??'1')};d.showModal()});</script></body>`);
writeFileSync(`${p}/admin.html`, head(admin));

for (const page of ['home', 'identity', 'coach', 'tasks', 'plans', 'drills', 'draw', 'session']) {
  const html = head(readFileSync(`content/${page}.html`, 'utf8').replace(/<meta name="claude:search"[^>]*>\n?/, ''));
  let b = local(compose(html, page, 987654321, [], 'NM0'));
  b = b.replaceAll('أهلًا كوتش <bdi>NM0</bdi>', '<span class="nm0">أهلًا يا كوتش</span>');
  b = b.replace('</body>', () => "<script>{const n=new URLSearchParams(location.search).get('n');if(n)document.querySelectorAll('.nm0').forEach(e=>{const b=document.createElement('bdi');b.textContent=n;e.replaceChildren('أهلًا كوتش ',b)})}</script></body>");
  b = swap(b, '<p id="sqt">', `${PV}<p id="sqt">`);
  b = swap(b, 'const left=987654321', "const left=Number(new URLSearchParams(location.search).get('left'))||null");
  b = swap(b, "location.replace('/?locked=1')", "goTo('/?locked=1')");
  b = swap(b, 'if(end!==null){', "if(end===null){t.textContent='وضع المدرب';const a=document.getElementById('sqo');a.lastElementChild.textContent='الأكواد';a.href='/admin.html'}\nif(end!==null){");
  writeFileSync(`${p}/${page}.html`, b);
}

writeFileSync(`${out}/index.html`, `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>معاينة موقع المدرب | ⁦Space Foot ++⁩</title>
<meta name="claude:search" content="نسخة تجربة من موقع مدرب كرة قدم قبل تحديثه. يفتحها المدرب كمشترك أو كمدرب، ويجرب الأكواد ويبني هوية فريقه ويرسم شرحه ويتصفح الخطط ومهام اللاعبين والتدريبات والفيديوهات. Preview and staging copy of a football coaching subscription site.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
@font-face{font-family:B;font-weight:500;src:url(p/assets/b500.woff) format('woff')}
@font-face{font-family:B;font-weight:800;src:url(p/assets/b800.woff) format('woff')}
:root{color-scheme:dark;--bg:#072A1B}
*{box-sizing:border-box;min-width:0}
body{margin:0;height:100dvh;display:flex;flex-direction:column;background:var(--bg);font:500 16px/1.45 B,Tahoma,sans-serif;overflow:hidden}
button{font:800 16px B,Tahoma,sans-serif;min-height:48px;padding:4px 16px;border:0;background:#F26B1D;color:#0B2A1C;cursor:pointer}
button:focus-visible{outline:3px solid #fff;outline-offset:-3px}[hidden],body.full #dl{display:none}
main{flex:1;min-height:0;display:flex;justify-content:center}
iframe{border:0;width:100%;height:100%;background:var(--bg)}
</style></head><body>
<main id="m"><iframe id="f" title="صفحات الموقع" allow="fullscreen" allowfullscreen></iframe></main><button id="dl" hidden>حمّل الفيديوهات</button>
<script>${GEN}</script><script>{
const SHAPES=${readFileSync('content/shapes.json', 'utf8')};
const NAMES=${JSON.stringify(NAMES)},PART=${PART},H=36e5,KEY='saq1-preview';
let saver=null;const $=i=>document.getElementById(i),now=()=>Date.now(),iso=t=>new Date(t).toISOString();
// أكواد تجريبية للبداية، وتنحفظ في هذا المتصفح فقط
const seed=()=>[
{id:'1',code:'NASHEEN2027',name:'كوتش سعد',hours:168,createdAt:iso(now()),activatedAt:null,disabled:false},
{id:'2',code:'TAJRIBA48',name:'كود شغّال',hours:48,createdAt:iso(now()-20*H),activatedAt:iso(now()-20*H),disabled:false},
{id:'3',code:'MUNTAHI24',name:'كود منتهي',hours:24,createdAt:iso(now()-90*H),activatedAt:iso(now()-80*H),disabled:false}];
let st={codes:seed(),role:'user',user:null,admin:true};
try{const q=JSON.parse(localStorage.getItem(KEY));if(q&&Array.isArray(q.codes))st=q}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch{}};
// نفس قواعد lib/codes.mjs
const norm=s=>String(s??'').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/[\\s-]/g,'').toUpperCase();
const expiry=c=>c.activatedAt?Date.parse(c.activatedAt)+c.hours*H:null;
const status=c=>c.disabled?'disabled':expiry(c)===null?'new':expiry(c)>now()?'active':'expired';
const view=c=>({...c,status:status(c),expiresAt:expiry(c)});
const okH=h=>typeof h==='number'&&Number.isFinite(h)&&h>0&&h<=17568;
const gen=()=>Array.from({length:8},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random()*31|0]).join('');
const err=(s,error)=>[s,{error}];
// الرسم من الشرح: نفس خطوات الموقع، لكن السؤال يروح لـ Claude من حساب من يفتح المعاينة
let job=null,ai=null;Promise.resolve(window.claude?.use?.('sample')).then(x=>{ai=x||null}).catch(()=>{});
const draw=async q=>{const j=job={job:q.job,st:'work',step:'draw'};if(!ai){j.st='off';return}
try{const r=await GEN.generate((sys,user,schema)=>ai.json(sys+'\\n\\nJSON SCHEMA of the reply:\\n'+JSON.stringify(schema)+'\\n\\n---\\n\\n'+user,{modelTier:'complex',cache:false}),{kind:q.kind,form:q.form||'',text:String(q.text||'').slice(0,GEN.MAX_TEXT),...(q.prev&&q.fix?{prev:q.prev,fix:String(q.fix).slice(0,800)}:{})},SHAPES,s=>{j.step=s});Object.assign(j,r,{st:'done'})}
catch(e){console.error('draw',e?.code,e?.message);j.st=e?.code==='not_granted'?'deny':'fail';j.why=e?.code==='rate_limited'?'busy':''}};
const api=(url,m,b)=>{b=b||{};
if(url==='/api/login'){const c=st.codes.find(x=>x.code===norm(b.code));if(c&&status(c)==='new')c.activatedAt=iso(now());const s=c&&status(c);
if(s==='expired')return err(403,'انتهت مدة هذا الكود. تواصل مع المدرب للتجديد.');if(s!=='active')return err(401,'الكود غير صحيح أو موقوف');st.user=c.id;return[200,{ok:true}]}
if(url==='/api/admin/login'){st.admin=true;return[200,{ok:true}]}
if(url==='/api/admin/logout'){st.admin=false;return[200,{ok:true}]}
if(url==='/app/api/identity'){const o=st.role==='coach'?'admin':st.user;st.ids=st.ids||{};if(m==='GET')return[200,{data:st.ids[o]||null}];st.ids[o]=b;return[200,{ok:true}]}
if(url==='/app/api/notes'){const o=st.role==='coach'?'admin':st.user;st.nts=st.nts||{};if(m==='GET')return[200,{data:st.nts[o]||null}];st.nts[o]=b;return[200,{ok:true}]}
if(url==='/app/api/sessions'){const o=st.role==='coach'?'admin':st.user;st.ses=st.ses||{};if(m==='GET')return[200,{data:st.ses[o]||null}];st.ses[o]=b;return[200,{ok:true}]}
if(url==='/app/api/drawings'){const o=st.role==='coach'?'admin':st.user;st.drw=st.drw||{};if(m==='GET')return[200,{data:st.drw[o]||null}];st.drw[o]=b;return[200,{ok:true}]}
if(url==='/draw/run'){draw(b);return[202,{ok:true}]}
if(url.startsWith('/app/api/draw?'))return[200,{data:job&&url.endsWith('='+job.job)?job:null}];
if(!st.admin)return err(401,'سجّل دخول المدرب أولًا');
if(url==='/api/admin/videos')return[200,{part:PART,videos:NAMES.map(name=>({name,ready:true}))}];
if(url!=='/api/admin/codes')return err(404,'غير موجود');
if(m==='GET')return[200,{codes:st.codes.map(view)}];
if(m==='POST'){const code=b.code?norm(b.code):gen();if(!/^[A-Z0-9]{6,24}$/.test(code))return err(400,'الكود من 6 إلى 24 خانة: أحرف إنجليزية وأرقام فقط');if(!okH(b.hours))return err(400,'اكتب عدد ساعات صحيح');if(st.codes.some(c=>c.code===code))return err(409,'هذا الكود موجود من قبل');
const c={id:gen(),code,name:String(b.name||'').trim().slice(0,80),hours:b.hours,createdAt:iso(now()),activatedAt:null,disabled:false};st.codes.unshift(c);return[201,{code:view(c)}]}
const c=st.codes.find(x=>x.id===b.id);if(!c)return err(404,'الكود غير موجود');
if(m==='DELETE'){st.codes=st.codes.filter(x=>x!==c);return[200,{ok:true}]}
if('hours' in b){if(!okH(b.hours))return err(400,'اكتب عدد ساعات صحيح');c.hours=b.hours}if('disabled' in b)c.disabled=b.disabled===true;return[200,{code:view(c)}]};
// التنقل بنفس شروط الموقع: بدون كود شغّال ترجع لصفحة الدخول
const go=v=>{if(v.startsWith('/pv/')){MODE[v.slice(4)]?.();return}const[u,h]=v.split('#'),[path,q]=u.split('?'),pg=path.replace('/app/','');let src='login.html'+(q?'?'+q:'');
if(path==='/admin.html'){st.role='coach';src='admin.html'}
else if(pg==='logout')st.user=null;
else if(path.startsWith('/app/')){if(st.role==='coach'&&st.admin)src=pg+'.html';else{const c=st.codes.find(x=>x.id===st.user);src=c&&status(c)==='active'?pg+'.html?left='+(expiry(c)-now())+'&n='+encodeURIComponent(c.name.replace(/^(ال)?(كوتش|كابتن|مدرب)\\s+/,'')):'login.html?locked=1'}}
save();$('f').src='p/'+src+(h?'#'+h:'');paint()};
const paint=()=>{$('dl').hidden=!saver||st.role!=='coach'||!$('f').src.includes('admin')};
addEventListener('message',e=>{if(e.source!==$('f').contentWindow)return;const d=e.data||{};if('full' in d)document.body.classList.toggle('full',!!d.full);if(d.go)go(d.go);if(d.save){const back=status=>e.source.postMessage({id:d.id,status},'*');if(saver)saver.save({filename:String(d.name),data:d.save}).then(()=>back(200),()=>back(500));else{const a=document.createElement('a');a.href=URL.createObjectURL(d.save);a.download=String(d.name);a.click();back(200)}return}if(d.id){const[s,b]=api(d.url,d.method,d.body);save();paint();$('f').contentWindow.postMessage({id:d.id,status:s,body:b},'*')}});
const MODE={user:()=>{st.role='user';const c=st.codes.find(x=>x.id===st.user);go(c&&status(c)==='active'?'/app/home':'/')},
// اختصار: يفتح الخطط مباشرة بدخول تجريبي
plans:()=>{st.role='user';let c=st.codes.find(x=>x.id===st.user);if(!c||status(c)!=='active'){c=st.codes.find(x=>status(x)==='active');if(!c){c={id:gen(),code:gen(),name:'دخول سريع',hours:168,createdAt:iso(now()),activatedAt:iso(now()),disabled:false};st.codes.unshift(c)}st.user=c.id}go('/app/home')},
coach:()=>go('/admin.html')};
// يجمع الفيديوهات في ملف ZIP واحد بدون ضغط، ثم يحفظه بضغطة ثانية
const CT=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const crc=u=>{let c=~0;for(let i=0;i<u.length;i++)c=CT[(c^u[i])&255]^(c>>>8);return~c>>>0};
const rec=(sig,vals)=>{const d=new DataView(new ArrayBuffer(4+vals.reduce((a,[n])=>a+n,0)));d.setUint32(0,sig,true);let o=4;for(const[n,v]of vals){n===2?d.setUint16(o,v,true):d.setUint32(o,v,true);o+=n}return d.buffer};
async function pack(){const out=[],dir=[];let off=0,dl=0;for(let i=0;i<NAMES.length;i++){$('dl').textContent='يجهز '+(i+1)+' من '+NAMES.length;const r=await fetch('p/v/'+NAMES[i]+'.mp4');if(!r.ok)throw new Error(NAMES[i]);const b=await r.arrayBuffer(),n=new TextEncoder().encode(NAMES[i]+'.mp4');
const base=[[2,0],[2,0],[2,0],[2,0x5c21],[4,crc(new Uint8Array(b))],[4,b.byteLength],[4,b.byteLength],[2,n.length],[2,0]],h=rec(0x04034b50,[[2,20],...base]);
const c=rec(0x02014b50,[[2,20],[2,20],...base,[2,0],[2,0],[2,0],[4,0],[4,off]]);out.push(h,n,new Blob([b]));dir.push(c,n);off+=h.byteLength+n.length+b.byteLength;dl+=c.byteLength+n.length}
return new Blob([...out,...dir,rec(0x06054b50,[[2,0],[2,0],[2,NAMES.length],[2,NAMES.length],[4,dl],[4,off],[2,0]])],{type:'application/zip'})}
let zip=null;$('dl').onclick=async e=>{const b=e.target;b.disabled=true;try{if(!zip){zip=await pack();b.textContent='جاهز، اضغط للحفظ'}else{await saver.save({filename:'videos.zip',data:zip});b.textContent='انحفظ videos.zip'}}
catch(x){b.textContent=x&&x.code==='host_unavailable'?'افتح الصفحة من Chrome للحفظ':zip?'ما انحفظ، اضغط للحفظ':'تعذر التجهيز، حاول مرة ثانية'}b.disabled=false};
Promise.resolve(window.claude?.use?.('downloads')).then(d=>{saver=d||null;paint()}).catch(()=>{});
st.role==='coach'?go('/admin.html'):MODE.user();
}</script></body></html>`);
console.log('✓ preview/');

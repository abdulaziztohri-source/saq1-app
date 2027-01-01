/* دليل المدرب: التشكيلة المختارة تمشي معه في كل الموقع، وآخر كل صفحة فيه الخطوة التالية */
{const D=JSON.parse(document.getElementById('pth').textContent),PG=D.page,K='sf-form',FH=Object.fromEntries(D.F.map(f=>[f.replaceAll('-',''),f])),$$=q=>document.querySelectorAll(q);
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let F=D.F.includes(get(K))?get(K):'',N='1';try{N=String(JSON.parse(get('roles')).n||1)}catch{}
const form=()=>F||'4-3-3',bd=f=>`<bdi dir="ltr">${f}</bdi>`,url=(p,h)=>(p===PG?'':'/app/'+p)+'#'+h;
const hash=(p,h)=>p==='plans'&&h!=='all'?form()+'/'+h:p==='tasks'?form().replaceAll('-','')+'-'+N+'-'+h:h;
const setF=f=>{if(f&&f!==F){F=f;put(K,f)}};
const ic=k=>`<svg class="ic" viewBox="0 0 256 256" aria-hidden="true"><use href="#i-${k}"/></svg>`;
/* أين المدرب الآن؟ */
const where=()=>{let h=location.hash.slice(1);try{h=decodeURIComponent(h)}catch{}
if(PG==='plans'){const[f,i]=h.split('/');if(!D.F.includes(f))return'all';setF(f);if(i==='film')return i;return D.plan.some(x=>x[0]===i)?i:'shape'}
if(PG==='tasks'){const m=h.match(/^(\d+)-(\d+)-(\d+)$/);if(!m)return'1';setF(FH[m[1]]);N=m[2];return m[3]}
if(PG==='drills')return h.split('/')[0];
if(PG==='session')return h.startsWith('new/')?h:/^(edit|add)\//.test(h)?'mk':h.startsWith('view/')?'view':'all';
if(PG==='draw')return h.startsWith('edit/')?'mk':h.startsWith('view/')?'view':h==='all'?'all':'new';
if(PG==='identity')return D.team.some(x=>x[0]===h)?h:'lineup';if(PG==='coach')return/^s[1-4]$/.test(h)?h:'s1';return h};
const card=(p,h,t,s,on)=>`<a class="nc${on?' on':''}" href="${url(p,hash(p,h))}">${ic(p)}<span><small>${s}</small><b>${t}</b></span>${ic('go')}</a>`;
const chips=(t,a)=>`<p class="nt">${t}</p><div class="nk">${a.map(s=>`<a href="${url('drills',s)}">${ic(s)}${D.skill[s]}</a>`).join('')}</div>`;
const pn=i=>D.plan.find(x=>x[0]===i),sn=k=>D.sit.find(x=>x[0]==k);
const add=()=>{const k=document.getElementById('v')?.dataset.k;if(!k)return'';const s=get('sf-ses');return(s?card('session',s,'ارجع إلى حصتك','كنت تجهّز حصة',1):'')+card('session','add/'+k,'أضف هذا التمرين إلى حصتك','جهّز حصتك',!s)};
const next=w=>{const f=bd(form());if(w==='all'&&PG==='plans')return'';
if(PG==='identity'){const i=D.team.findIndex(x=>x[0]===w),n=D.team[i+1];return n?card('identity',n[0],n[1],`الجزء ${i+2} من ${D.team.length} في فريقك`,1):card('plans','shape','خطة '+f,'فريقك جاهز. افهم خطته',1)+card('tasks','1','مهام اللاعبين في '+f,'ثم وزّع المهام')}
if(PG==='plans'&&w==='film')return card('plans','shape','شرح خطة '+f,'الشكل والهجوم والدفاع بالتفصيل',1)+card('tasks','1','مهام اللاعبين في '+f,'ثم وزّع المهام')+card('identity','lineup','عدّلها على فريقك','حرّك اللاعبين واكتب طريقتك');
if(PG==='plans'){const p=pn(w);if(!p)return'';const A=add();return card('tasks',p[2],sn(p[2])[1]+'، مهمة كل لاعب','وزّع المهام على لاعبيك',!A)+A+(w==='sol'?'':card('plans','sol','المشكلات والحلول في '+f,'إذا واجهتك مشكلة في المباراة'))+chips(w==='shape'?'تمارين تجهّز فريقك لهذه الخطة':'تمارين تخدم هذه الحالة',p[3])}
if(PG==='tasks'){const q=sn(w);if(!q)return'';const n=D.sit[D.sit.indexOf(q)+1];return chips('درّب لاعبيك على هذه الحالة',q[3])+(n?card('tasks',n[0],n[1],'الحالة التي بعدها',1):'')+(q[2]?card('plans',q[2],pn(q[2])[1]+' في '+f,'راجع شرح الحالة وتمرينها'):'')}
if(PG==='drills'){const s=D.train[w];if(!s)return'';const A=add();return A+(s[0]?card('plans',s[0],pn(s[0])[1]+' في '+f,'أين تستخدمها في خطتك؟',!A):'')+card('tasks',s[1],sn(s[1])[1]+'، مهمة كل لاعب','اربطها بمهام لاعبيك',!A&&!s[0])}
if(PG==='draw'){if(w!=='view')return'';const s=get('sf-ses');return(s?card('session',s,'ارجع إلى حصتك','كنت تجهّز حصة',1):'')+card('draw','new','ارسم شرحًا آخر','تمرين أو خطة أو حالة لعب',!s)}
if(PG==='session')return w!=='view'?'':card('identity','show','اعرض فكرة فريقك على اللاعبين','قبل التمرين',1)+card('coach','s3','مراحل اللعب في '+f,'شاهد مقاطعها');
if(PG==='coach'){const i=D.video.findIndex(x=>x[0]===w),n=D.video[i+1];return(n?card('coach',n[0],n[1]+' في '+f,`القسم ${i+2} من ${D.video.length} في الفيديوهات`,1):'')+card('plans','sol','المشكلات والحلول في '+f,'طبّق ما شاهدته على تشكيلتك',!n)+card('session','all','الحصص التدريبية','جهّز الحصة القادمة')}return''};
/* مكان «الخطوة التالية» في كل صفحة */
const box=document.createElement('section');box.id='nxt';box.setAttribute('aria-label','الخطوة التالية');
if(PG==='tasks')document.querySelector('section.main').after(box);else if(PG==='identity')document.getElementById('film').after(box);else if(PG!=='home')document.querySelector('main').append(box);
let was=null;const go=()=>{const w=where(),f=form();
if(PG==='identity')D.team.forEach(([s])=>document.getElementById(s).hidden=s!==w);
/* نتذكر الحصة المفتوحة ليرجع لها المدرب بعد مشاهدة التمرين */
if(PG==='session')put('sf-ses',/^#(edit|view)\/\w+$/.test(location.hash)?location.hash.slice(1):'');
const H=next(w);box.hidden=!H;if(box.H!==H){box.H=H;box.innerHTML='<h2>الخطوة التالية</h2>'+H}
$$('a[data-p]').forEach(a=>{const p=a.dataset.p,h=a.dataset.h;a.setAttribute('href',url(p,hash(p,h)));if(!a.closest('#sn'))return;const on=p===PG&&(h===w||(PG==='session'||PG==='draw')&&h==='all'&&(w==='mk'||w==='view'));on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on&&was!==w)a.closest('details').open=true});
$$('#sn a[data-form]').forEach(a=>{const on=PG==='plans'&&w==='film'&&a.dataset.form===F;on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on&&was!==w)a.closest('details').open=true});
$$('.fnow').forEach(e=>{if(e.textContent!==f)e.textContent=f});$$('.fset').forEach(e=>e.textContent=F?'غيّرها':'اختر تشكيلتك');
$$('[data-pick]').forEach(a=>{const on=a.dataset.pick===F;on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')});
if(PG!=='home'&&w!==was&&w!=='all'){const t=PG==='identity'?D.team.find(x=>x[0]===w)[1]:PG==='tasks'?'مهام '+f+': '+(sn(w)||['',''])[1]:(document.querySelector('#v h2')?.innerText||'الفيديوهات');put('sf-last',JSON.stringify(['/app/'+PG+location.hash,t]))}
was=w};
document.addEventListener('sf-go',go);addEventListener('hashchange',()=>{setTimeout(go);if(PG==='identity')scrollTo(0,0)});
document.addEventListener('click',e=>{if(PG==='identity'){const b=e.target.closest('#fo [data-f]');if(b)setF(b.dataset.f)}if(PG==='coach'){const b=e.target.closest('[data-cf]');if(b){setF(b.dataset.cf);setTimeout(go)}}if(PG==='tasks'||PG==='identity')setTimeout(go)});
go();
/* أول مرة على هذا الجهاز: نأخذ التشكيلة المحفوظة في هوية الفريق */
if(!F)fetch('/app/api/identity').then(r=>r.json()).then(({data:q})=>{if(!F&&q&&D.F.includes(q.f)){setF(q.f);go()}}).catch(()=>{});
/* الرئيسية: زر يكمل من آخر صفحة */
if(PG==='home'){const b=document.getElementById('last');try{const[u,t]=JSON.parse(get('sf-last'));if(/^\/app\/[a-z]+(#|$)/.test(u)){b.href=u;b.querySelector('b').textContent=t;b.hidden=false}}catch{}}}
/* لمسات الحركة: البطاقات تظهر بهدوء مع النزول، والأرقام تعدّ مرة واحدة. بدونها كل شيء ظاهر كالعادة */
if('IntersectionObserver'in window&&Element.prototype.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){const Q='.sg>a,.ks>a,.wy>li,.vs>figure,.ft',seen=new WeakSet,
io=new IntersectionObserver(L=>{let i=0;for(const x of L)if(x.isIntersecting){io.unobserve(x.target);x.target.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1}],{duration:420,delay:Math.min(i++,5)*55,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'})}},{rootMargin:'0px 0px 30px'}),
add=()=>document.querySelectorAll(Q).forEach(e=>{if(!seen.has(e)){seen.add(e);io.observe(e)}});
add();new MutationObserver(add).observe(document.querySelector('main')||document.body,{childList:true,subtree:true});
document.querySelectorAll('[data-n]').forEach(e=>{const n=+e.dataset.n;let t0=0;const f=t=>{t0||=t;const p=Math.min(1,(t-t0)/1400);e.textContent=Math.round(n*(1-(1-p)**3));if(p<1)requestAnimationFrame(f)};new IntersectionObserver((x,o)=>{if(x[0].isIntersecting){o.disconnect();requestAnimationFrame(f)}}).observe(e)})}

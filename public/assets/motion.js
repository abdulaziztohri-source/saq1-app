/* يشغّل حركات الرئيسية، ويتركها ثابتة لمن ضبط جهازه على تقليل الحركة */
{const R=document.documentElement,q=document.querySelector('.mq'),L=[...document.querySelectorAll('.wy li')],still=matchMedia('(prefers-reduced-motion:reduce)');let io;
const set=()=>{const on=!still.matches;R.classList.toggle('anim',on);io?.disconnect();L.forEach(l=>l.classList.remove('pre'));if(!on||!('IntersectionObserver'in window))return;
if(q)q.scrollLeft=0;
L.forEach(l=>{if(l.getBoundingClientRect().top>innerHeight)l.classList.add('pre')});
io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('pre');io.unobserve(e.target)}}),{threshold:.08});L.forEach(l=>io.observe(l))};
set();still.addEventListener('change',set);
/* اللمس يوقف الشريط لحظة حتى يختار المدرب تشكيلته */
if(q){q.addEventListener('touchstart',()=>q.classList.add('hold'),{passive:true});for(const t of['touchend','touchcancel'])addEventListener(t,()=>setTimeout(()=>q.classList.remove('hold'),1200),{passive:true})}}

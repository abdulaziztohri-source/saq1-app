/* زر الثلاث شرط: ضغطة تفتح القائمة، وضغطة ثانية ترجعها */
{const H=document.documentElement,b=document.getElementById('sqm'),n=document.getElementById('sn');
const nav=o=>{H.classList.toggle('mo',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'أغلق القائمة':'افتح القائمة')};
b.onclick=()=>nav(!H.classList.contains('mo'));document.getElementById('sb').onclick=()=>nav(false);
addEventListener('keydown',e=>{if(e.key==='Escape')nav(false)});
n.addEventListener('click',e=>{if(e.target.closest('a')&&innerWidth<1100)nav(false)})
/* أي زر عليه data-nav يفتح القائمة */
document.addEventListener('click',e=>{if(e.target.closest('[data-nav]'))nav(true)})}

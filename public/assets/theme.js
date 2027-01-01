/* الوضع الليلي هو الأساس، وزر الشمس والقمر يبدّل ويحفظ اختيار المدرب على جهازه */
{const H=document.documentElement,K='sf-theme';let t='dark';try{t=localStorage.getItem(K)==='light'?'light':'dark'}catch{}
const put=v=>{t=v;H.dataset.theme=v;document.querySelectorAll('.thm').forEach(b=>b.setAttribute('aria-label',v==='dark'?'الوضع النهاري':'الوضع الليلي'))};put(t);
document.addEventListener('DOMContentLoaded',()=>put(t));
document.addEventListener('click',e=>{if(!e.target.closest('.thm'))return;put(t==='dark'?'light':'dark');try{localStorage.setItem(K,t)}catch{}dispatchEvent(new Event('themechange'))});
addEventListener('storage',e=>{if(e.key===K)put(e.newValue==='light'?'light':'dark')})}

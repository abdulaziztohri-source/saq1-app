/** شريط التنقل والوقت المتبقي، يُضاف أعلى كل صفحة محمية. */
export function bar(page, left, missing) {
  const link = (id, t) => `<a href="/app/${id}"${id === page ? ' aria-current="page"' : ''}>${t}</a>`;
  return `<style>#sq{background:#0d1a16;color:#f5f1e8;font:700 15px/1.4 B,Tahoma,sans-serif}#sq div{max-width:1180px;margin:auto;padding:6px 16px;display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center}#sq a{color:inherit;text-decoration:none;padding:10px 12px;border-radius:9px;white-space:nowrap}#sq a:hover{background:#2a4d42}#sq a[aria-current]{background:#2a4d42;color:#e8c27a}#sq span{margin-inline-start:auto;color:#e8c27a;padding-inline:8px;white-space:nowrap}.soon{position:relative}.soon img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;opacity:.45}.soon em{position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:19px}</style>
<nav id="sq" aria-label="التنقل"><div>${link('coach', 'ملف المدرب')}${link('tasks', 'مهام اللاعبين')}${link('plans', 'الخطط')}${link('season', 'الموسم')}<span id="sqt">${left === null ? 'وضع المدرب' : ''}</span>${left === null ? '<a href="/admin.html">الأكواد</a>' : '<a href="/app/logout">خروج</a>'}</div></nav>
<script>{document.body.prepend(document.getElementById('sq'));
const left=${left === null ? 'null' : Math.floor(left)},end=left===null?null:performance.timeOrigin+performance.now()+left,t=document.getElementById('sqt');
const tick=()=>{const ms=end-Date.now();if(ms<=0){location.replace('/?locked=1');return}const m=Math.ceil(ms/6e4),d=Math.floor(m/1440),h=Math.floor(m%1440/60);t.textContent='باقي: '+(d?d+' يوم و'+h+' ساعة':h?h+' ساعة و'+m%60+' دقيقة':m+' دقيقة')};
if(end!==null){tick();setInterval(tick,1e4)}
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
for(const n of ${JSON.stringify(missing)}){const v=document.querySelector('video[src="v/'+n+'.mp4"]');if(!v)continue;const b=document.createElement('div');b.className='soon';b.innerHTML='<img alt="" src="v/'+n+'.jpg"><em>الفيديو يُضاف قريبًا</em>';v.replaceWith(b)}}</script>`;
}

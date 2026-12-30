/** حركات الصفحة الرئيسية: شريط التشكيلات، وزر «ارسم شرحك» الرئيسي. الشكل في public/assets/motion.css والتشغيل في motion.js */
import { G } from './path.mjs';

const FIRST = ['4-3-3', '4-2-3-1', '4-4-2', '3-5-2', '5-3-2'];
const ALL = [...new Set([...FIRST, ...G.flatMap((g) => g[1])])];

/** رسم صغير لشكل التشكيلة: كل خط من الدفاع إلى الهجوم عمود نقاط */
const dots = (f) => {
  const lines = f.split('-').map(Number);
  return lines.map((k, i) => Array.from({ length: k }, (_, j) => `<circle cx="${Math.round(8 + (i * 48) / (lines.length - 1))}" cy="${(20 + (j - (k - 1) / 2) * 7.6).toFixed(1)}" r="2.7"/>`).join('')).join('');
};
const group = (copy) => `<div class="mg"${copy ? ' aria-hidden="true"' : ''}>${ALL.map((f) => `<a href="/app/plans#${f}/film"${copy ? ' tabindex="-1"' : ''}><svg viewBox="0 0 64 40" aria-hidden="true">${dots(f)}</svg>${f}</a>`).join('')}</div>`;
const strip = `<nav class="mq" aria-label="كل التشكيلات" dir="ltr"><div class="mt0">${group(false)}${group(true)}</div></nav>`;

const BTN = '<div class="bs"><a class="btn" href="/app/session#new/skill">';
/** إذا تغيّر أول الصفحة ولم نجد مكان الإضافة، ترجع الصفحة كما هي */
export function motion(html) {
  const hero = html.indexOf('<section class="ho">');
  const end = html.indexOf('</section>', hero);
  if (hero < 0 || end < 0 || !html.includes(BTN)) return html;
  return (html.slice(0, end) + '</section>' + strip + html.slice(end + '</section>'.length))
    .replace(BTN, () => '<div class="bs"><a class="btn big" href="/app/draw#new">ارسم شرحك</a><a class="btn c" href="/app/session#new/skill">')
    .replace('</head>', () => '<link rel="stylesheet" href="/assets/motion.css"></head>')
    .replace('</body>', () => '<script src="/assets/motion.js"></script></body>');
}

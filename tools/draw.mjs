/** يبني صفحة «ارسم شرحك» من src/draw إلى content/draw.html (تتشفر بعدها مثل بقية الصفحات). */
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { EX } from '../src/draw/examples.mjs';

/** فيديو الصفحة: من src/film */
export const filmJs = (page) => bundle({ entryPoints: [new URL(`../src/film/${page}.js`, import.meta.url).pathname], globalName: 'FILM', loader: { '.svg': 'text' } });
export const bundle = async (o) => (await build({ bundle: true, format: 'iife', minify: true, write: false, target: 'es2022', charset: 'utf8', legalComments: 'none', ...o })).outputFiles[0].text.replaceAll('</script', '<\\/script');
if (process.argv[1] === import.meta.filename) {
  const js = await bundle({ entryPoints: ['src/draw/app.js'] }), logo = 'data:image/svg+xml;base64,' + Buffer.from(readFileSync('public/assets/logo.svg', 'utf8').replace('<svg ', '<svg width="610" height="102" ')).toString('base64');
  const data = JSON.stringify({ shapes: JSON.parse(readFileSync('content/shapes.json', 'utf8')), logo, ex: EX }).replaceAll('<', '\\u003c');
  writeFileSync('content/draw.html', `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ارسم شرحك | ⁦Space Foot ++⁩</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>${readFileSync('src/draw/page.css', 'utf8')}</style></head><body>
<main class="lay"><section id="v" tabindex="-1"><div id="h"></div><div id="pl" hidden><div class="st"><div id="sv"></div></div><div class="cp"><i id="ci"></i><b id="cb"></b></div><div class="ct"><button id="pp">تشغيل</button><button id="bk">الخطوة السابقة</button><button id="nx">الخطوة التالية</button><button id="sp">السرعة ×1</button><button data-lk>خطوط الربط</button><input id="sk" type="range" min="0" max="1000" value="0" aria-label="موضع العرض"></div></div><div id="b"></div></section><p id="ss" role="status"></p></main>
<footer class="foot"><div class="in"><bdi dir="ltr">Space Foot ++</bdi></div></footer><div id="ts" role="status" hidden><span></span><button class="bt" id="un">تراجع</button></div>
<script type="application/json" id="dat">${data}</script><script>${js}</script></body></html>`);
  console.log('✓ content/draw.html', Math.round(js.length / 1024) + 'KB');
}

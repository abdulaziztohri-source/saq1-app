/** سيرفر محلي يشغّل نفس الدوال مع تخزين Blobs محلي. */
import http from 'node:http';
import { readFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BlobsServer } from '@netlify/blobs/server';

export async function start(port = 0) {
  const blobs = new BlobsServer({ directory: await mkdtemp(join(tmpdir(), 'saq1-')), token: 't' });
  // المحاكي يفحص etag ثم يكتب بخطوتين، بعكس الخدمة الحقيقية. نجعل الكتابة بالدور لتصير ذرّية مثلها.
  const put = blobs.put.bind(blobs);
  let queue = Promise.resolve();
  blobs.put = (r) => (queue = queue.then(() => put(r)));
  const { port: bp } = await blobs.start();
  const u = `http://localhost:${bp}`;
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: u, uncachedEdgeURL: u, siteID: 's', token: 't' })).toString('base64');
  const mods = await Promise.all(['login', 'admin', 'app', 'draw'].map((n) => import(`../netlify/functions/${n}.mjs`)));
  const type = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', woff: 'font/woff', woff2: 'font/woff2' };
  const srv = http.createServer(async (q, s) => {
    try {
      const url = new URL(q.url, `http://${q.headers.host}`);
      const hit = mods.find((m) => m.config.path.some((p) => (p.endsWith('/*') ? url.pathname.startsWith(p.slice(0, -1)) : p === url.pathname)));
      if (hit) {
        const chunks = []; for await (const c of q) chunks.push(c);
        const r = await hit.default(new Request(url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(chunks) }));
        s.writeHead(r.status, Object.fromEntries(r.headers));
        return s.end(Buffer.from(await r.arrayBuffer()));
      }
      const f = url.pathname === '/' ? '/index.html' : url.pathname;
      const data = await readFile(join('public', f));
      s.writeHead(200, { 'content-type': type[f.split('.').pop()] }); s.end(data);
    } catch (e) { s.writeHead(e.code === 'ENOENT' ? 404 : 500); s.end(String(e)); }
  });
  await new Promise((r) => srv.listen(port, r));
  return { base: `http://localhost:${srv.address().port}`, stop: () => { srv.closeAllConnections(); srv.close(); return blobs.stop(); } };
}
if (process.argv[1] === import.meta.filename) console.log((await start(8899)).base);

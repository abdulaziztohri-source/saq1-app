/** يشفّر ملفات مجلد content/ إلى vault/ . الاستخدام: SITE_SECRET=... npm run encrypt */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { seal } from '../lib/crypto.mjs';

const secret = process.env.SITE_SECRET;
if (!secret || secret.length < 32) throw new Error('SITE_SECRET ناقص');
mkdirSync('vault', { recursive: true });
for (const f of readdirSync('content', { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue;
  const path = join(f.parentPath, f.name);
  const name = path.slice('content/'.length);
  const raw = readFileSync(path);
  writeFileSync(`vault/${name.replaceAll('/', '__')}.enc`, seal(secret, name, name.endsWith('.html') ? gzipSync(raw) : raw));
  console.log('✓', name);
}

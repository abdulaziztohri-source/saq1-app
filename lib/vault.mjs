import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { open } from './crypto.mjs';

const ROOT = [process.cwd(), process.env.LAMBDA_TASK_ROOT || ''].map((d) => join(d, 'vault')).find((d) => existsSync(d)) ?? 'vault';
const file = (name) => join(ROOT, `${name.replaceAll('/', '__')}.enc`);
const cache = new Map();

export const hasVault = (name) => existsSync(file(name));
export function readVault(secret, name) {
  if (cache.has(name)) return cache.get(name);
  let data = open(secret, name, readFileSync(file(name)));
  if (name.endsWith('.html')) data = gunzipSync(data);
  cache.set(name, data);
  return data;
}

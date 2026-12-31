// 讀回某一波寫入的 KV 是否都是本次的連結。用法：node kv-readback.mjs w58 [w59 …]
import fs from 'node:fs'; import { kvBulk } from './kv-bulk.mjs';
const D = new URL('.', import.meta.url).pathname; let bad = 0;
for (const w of process.argv.slice(2)) {
  const a = JSON.parse(fs.readFileSync(`${D}sp-applied-${w}.json`, 'utf8')), m = await kvBulk(a.map(x => x.key)); let ok = 0;
  for (const x of a) { const v = m.get ? m.get(x.key) : m[x.key]; const s = typeof v === 'string' ? v : JSON.stringify(v || ''); if (s.includes(x.url.split('/').pop())) ok++; else { bad++; console.log('MISS', x.key, s.slice(0, 160)); } }
  console.log(`${w} readback ${ok}/${a.length}`);
}
process.exit(bad ? 1 : 0);

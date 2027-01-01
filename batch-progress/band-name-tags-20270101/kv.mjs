// 撞名樂團掛到別人的金屬標籤：把 tags.json 裡的正確標籤寫進 KV mapgenre3 與 data/rawgenres-cache.json。
//   node batch-progress/band-name-tags-20270101/kv.mjs            只讀：印出 KV 現值並存 kv-before.json（已有就不覆蓋）
//   node batch-progress/band-name-tags-20270101/kv.mjs --write    寫入後逐張讀回比對
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(DIR, '../..'), WRITE = process.argv.includes('--write');
const ACC = '3a23f905e8f31d91c85050f2ed304321', NS = '5f65e74b17d644b68a3f542b08a5c105';
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` };
const u = k => `https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/values/${encodeURIComponent('mapgenre3:' + k)}`;
const get = async k => { const r = await fetch(u(k), { headers: H, signal: AbortSignal.timeout(20000) }); if (r.status === 404) return null; if (!r.ok) throw new Error(`讀 ${k} HTTP ${r.status}`); return r.json(); };
const T = JSON.parse(fs.readFileSync(path.join(DIR, 'tags.json'), 'utf8')), BEFORE = path.join(DIR, 'kv-before.json');
const now = {}; for (const k of Object.keys(T)) { now[k] = await get(k); console.log(k, JSON.stringify(now[k])); }
if (!fs.existsSync(BEFORE)) fs.writeFileSync(BEFORE, JSON.stringify(now, null, 1) + '\n');
if (WRITE) {
  const F = path.join(ROOT, 'data/rawgenres-cache.json'), raw = fs.readFileSync(F, 'utf8'), c = JSON.parse(raw);
  const sp = [0, 1, 2].find(i => JSON.stringify(JSON.parse(raw), null, i) === raw.trimEnd()); if (sp === undefined) throw new Error('快取排版不同，不寫');
  for (const [k, v] of Object.entries(T)) {
    if (!c[k]) throw new Error('快取沒有 ' + k); const val = { genres: v.genres, rawGenres: v.rawGenres };
    const r = await fetch(u(k), { method: 'PUT', headers: { ...H, 'Content-Type': 'text/plain' }, body: JSON.stringify(val), signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`寫 ${k} HTTP ${r.status}`); c[k] = { ...c[k], ...val };
  }
  fs.writeFileSync(F, JSON.stringify(c, null, sp) + raw.slice(raw.trimEnd().length));
  await new Promise(r => setTimeout(r, 4000));
  for (const [k, v] of Object.entries(T)) { const g = await get(k); console.log(JSON.stringify(g) === JSON.stringify({ genres: v.genres, rawGenres: v.rawGenres }) ? '讀回一致' : '✘ 讀回不一致', k); }
}

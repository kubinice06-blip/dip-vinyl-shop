// 試用版（/tune-lab/）要顯示「正在放的是哪一首」：歌名平常從 data/apple-audio-map-v1.json 的 previewTrackName 拿；
// 那裡沒記到的（多半是早期上架批次），用專輯編號跟蘋果查，拿試聽檔號對出是哪一首，存成 fly-songs.json { 雜湊: 歌名 }。
// 用法：NODE_USE_ENV_PROXY=1 node batch-progress/tune-lab/fly-songs.mjs（已經查過的不會重查；查不到的記空字串，頁面就維持原樣不寫歌名）
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(DIR, '../..'), OUT = path.join(DIR, 'fly-songs.json'), rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const runtime = rd(path.join(ROOT, 'data/apple-audio-runtime-v1.json')).entries, map = rd(path.join(ROOT, 'data/apple-audio-map-v1.json')).entries, out = fs.existsSync(OUT) ? rd(OUT) : {};
const save = () => fs.writeFileSync(OUT, JSON.stringify(Object.fromEntries(Object.entries(out).sort((a, b) => a[0] < b[0] ? -1 : 1)), null, 0).replace(/","/g, '",\n"') + '\n');
const file = u => (/mzaf_(\d+)/.exec(u || '') || [])[1], wait = ms => new Promise(r => setTimeout(r, ms));
// 鍵用「正規化過的藝人＋盤名」（跟 runtime 同一把），不用雜湊：查表的那支程式兩邊都對得到
const todo = new Map(); for (const [k, h] of Object.entries(runtime)) { const v = Array.isArray(h) ? h : typeof h === 'string' ? JSON.parse(h) : null; if (!v?.[2] || map[k]?.previewTrackName || out[k.replace('\0', '|')] !== undefined) continue; const c = (v[0] || 'US').toLowerCase(); if (!todo.has(c)) todo.set(c, []); todo.get(c).push([k, String(v[1]), file(v[2])]); }
let n = 0, hit = 0; const all = [...todo.values()].reduce((s, a) => s + a.length, 0); console.log('要查', all, [...todo].map(([c, a]) => c + ' ' + a.length).join('、'));
async function ask(c, ids) { for (let t = 0; t < 5; t++) { try { const r = await fetch(`https://itunes.apple.com/lookup?id=${ids.join(',')}&entity=song&country=${c}&limit=200`, { headers: { 'User-Agent': 'Mozilla/5.0' } }); if (r.ok) return (await r.json()).results || []; } catch (_) {} await wait(4000 * (t + 1)); } return null; }
for (const [c, L] of todo) for (let i = 0; i < L.length;) {
  let k = Math.min(8, L.length - i), R = await ask(c, L.slice(i, i + k).map(x => x[1])); while (R && R.length >= 200 && k > 1) { k = Math.ceil(k / 2); await wait(1500); R = await ask(c, L.slice(i, i + k).map(x => x[1])); }
  if (R) { const by = new Map(R.filter(r => r.wrapperType === 'track' && r.previewUrl).map(r => [file(r.previewUrl), r.trackName])); for (const [key, , f] of L.slice(i, i + k)) { const t = by.get(f); out[key.replace('\0', '|')] = t || ''; n++; if (t) hit++; } save(); }
  i += k; if (n % 40 < k) console.log(n + '／' + all, '對到', hit); await wait(1500);
}
save(); console.log('完成', n, '對到', hit);

// 12-26：從各波已接連結的專輯頁收藝人 ID，補進 sp-artists-linked.json（只收還有缺口卡、且還沒有 ID 的藝人；
// 古典卡的專輯掛作曲家名，名字對不上就不收）。之後跑 sp-toptracks／sp-crawl。用法：node sp-artists-linked.mjs
import fs from 'node:fs';
import { nameVariants, normalize } from '../spotify-fill-20261106/match.mjs';
import { spAlbum } from './sp-page.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(D + f, 'utf8'));
const ids = J('sp-artist-ids-all.json'), out = J('sp-artists-linked.json');
const applied = fs.readdirSync(D).filter(f => /^sp-applied-w\d+\.json$/.test(f)).flatMap(J), doneKeys = new Set(applied.map(a => a.key));
const need = new Map(); for (const r of J('inventory.json')) if (r.spotify !== 'url' && !doneKeys.has(r.kvKey) && !(ids[r.artist] || []).length && !out[r.artist]) need.set(r.artist, (need.get(r.artist) || 0) + 1);
const plans = fs.readdirSync(D).filter(f => /^sp-plan-w\d+\.json$/.test(f)).flatMap(J).filter(p => doneKeys.has(p.key) && need.has(p.artist));
let add = 0; const names = [];
for (const p of plans) {
  if (out[p.artist]) continue; const a = await spAlbum(p.id); if (!a || a.gone) continue;
  const want = new Set([p.artist, ...(nameVariants(p.artist) || [])].map(normalize)); const all = a.artists || [];
  const hit = all.filter(x => x.id && (want.has(normalize(x.name)) || (all.length === 1 && p.how === 'exact')));
  if (hit.length) { out[p.artist] = hit.map(x => x.id); add++; names.push(`${p.artist}(${need.get(p.artist)})`); }
}
fs.writeFileSync(D + 'sp-artists-linked.json', JSON.stringify(out)); console.log('需要的藝人', need.size, '有已接專輯', new Set(plans.map(p => p.artist)).size, '新增', add, names.join('、'));

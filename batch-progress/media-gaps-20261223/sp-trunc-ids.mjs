// 重建「藝人頁被截斷」的藝人清單（sp-albums.mjs --ids 用）：公開藝人頁每區只帶最新 8 張（albums／compilations／singles），
// 碰到上限的藝人，舊專輯只能靠 /v1/artists/{id}/albums 列目錄。12-23 04:13 第一版 1,362 位；之後 Wikidata、MusicBrainz url-rels、
// 新寫入卡的專輯頁又補了藝人 ID，這支把它們併進來（舊清單保留，sp-albums 只列還有缺口卡的藝人，多列不花額度）。
// 用法：node sp-trunc-ids.mjs [--dry]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, nameVariants } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const DRY = process.argv.includes('--dry');
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const rj = f => fs.existsSync(D + f) ? JSON.parse(fs.readFileSync(D + f, 'utf8')) : {};
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const applied = new Set(); for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) applied.add(a.key || a);
// 藝人 ID 來源：與 sp-crawl.mjs 相同
const ids = new Map(); const add = (a, id) => { if (!a || !id) return; if (!ids.has(a)) ids.set(a, new Set()); ids.get(a).add(id); };
for (const [a, v] of Object.entries(rj('sp-artists.json'))) if (v?.id) add(a, v.id);
for (const f of ['sp-artists-wd.json', 'sp-artists-mb.json']) for (const [a, v] of Object.entries(rj(f))) for (const id of v?.ids || []) add(a, id);
for (const f of ['sp-wd.jsonl', 'sp-search.jsonl']) for (const r of readJsonl(f)) if (r.found) {
  const p = rj(`sp-pages/${r.id}.json`); const vars = nameVariants(r.artist, aliases);
  for (const a of p?.artists || []) if (vars.has(normalize(a.name))) add(r.artist, a.id);
}
for (const r of readJsonl('sp-albums.jsonl')) if (r.artistId) add(r.artist, r.artistId);
for (const f of fs.readdirSync(D).filter(f => /^sp-plan-w\d+\.json$/.test(f))) {
  const apf = `sp-applied-${f.slice(8, -5)}.json`; if (!fs.existsSync(D + apf)) continue;
  const ap = new Set(rj(apf).map(x => x.key || x));
  // 專輯頁只有一位藝人時不比名字（同 sp-crawl.mjs；中日文藝人在 Spotify 常用英文名）
  for (const p of rj(f)) { if (!ap.has(p.key) || !p.artist) continue; const pg = rj(`sp-pages/${p.id}.json`); const vars = nameVariants(p.artist, aliases); const arts = (pg?.artists || []).filter(a => a.id); if (arts.length === 1) add(p.artist, arts[0].id); else for (const a of arts) if (vars.has(normalize(a.name))) add(p.artist, a.id); }
}
const old = rj('sp-artist-ids-trunc.json');
const missing = inv.filter(c => c.spotify !== 'url' && !applied.has(c.kvKey));
const cnt = new Map(); for (const c of missing) cnt.set(c.artist, (cnt.get(c.artist) || 0) + 1);
const out = { ...old }; let added = 0, noPage = 0, notTrunc = 0;
const capOf = id => { const p = rj(`sp-pages/artist-${id}.json`); if (!p?.items) return null; const s = {}; for (const i of p.items) s[i.sec] = (s[i.sec] || 0) + 1; return Math.max(s.albums || 0, s.compilations || 0, s.singles || 0); };
for (const [a] of cnt) {
  if (out[a] || !ids.has(a)) continue;
  let best = null, bestCap = -1;
  for (const id of ids.get(a)) { const cap = capOf(id); if (cap === null) { noPage++; continue; } if (cap >= 8 && cap > bestCap) { best = id; bestCap = cap; } }
  if (best) { out[a] = { id: best, added: '12-23 trunc2' }; added++; } else notTrunc++;
}
const live = Object.keys(out).filter(a => cnt.has(a));
console.log(JSON.stringify({ old: Object.keys(old).length, added, total: Object.keys(out).length, artistsWithMissingCards: live.length, missingCardsCovered: live.reduce((s, a) => s + cnt.get(a), 0), noPage, notTrunc }));
if (!DRY) fs.writeFileSync(D + 'sp-artist-ids-trunc.json', JSON.stringify(out, null, 1));

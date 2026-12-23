// Spotify 藝人 ID 補源（不吃 Spotify 額度）：還沒有藝人 ID 的缺口卡藝人 → Wikidata 搜尋（wbsearchentities）
// → 實體的 P1902（Spotify artist ID）＋標籤／別名要對得上卡片藝人（nameVariants）。輸出 sp-artists-wd.json（可續跑，每 20 位寫回）。
// 之後 sp-crawl.mjs 會把這些 ID 也拿去抓藝人公開頁比盤名。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, nameVariants, langOf } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'sp-artists-wd.json';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const resolved = new Set();
for (const f of ['sp-wd.jsonl', 'sp-albums.jsonl', 'sp-search.jsonl', 'sp-crawl.jsonl', 'sp-lb.jsonl']) for (const r of readJsonl(f)) if (r.found) resolved.add(r.kvKey);
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) resolved.add(a.key);
const spa = fs.existsSync(D + 'sp-artists.json') ? JSON.parse(fs.readFileSync(D + 'sp-artists.json', 'utf8')) : {};
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const VA = /^(various artists?|v\.?a\.?|群星|合輯|オムニバス|soundtrack|original soundtrack|cast recording)$/i;
const artists = [...new Set(inv.filter(c => c.spotify !== 'url' && !resolved.has(c.kvKey)).map(c => c.artist))]
  .filter(a => !VA.test(a.trim()) && !spa[a]?.id && !(a in out));
console.log(`artists to look up ${artists.length} (already ${Object.keys(out).length})`);
const UA = { 'User-Agent': 'dip-media-gaps/1.0 (batch script; music catalogue matching)' };
async function api(params) {
  const u = 'https://www.wikidata.org/w/api.php?' + new URLSearchParams({ format: 'json', ...params });
  for (let i = 0; i < 5; i++) {
    try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(30000) }); if (r.status === 429 || r.status >= 500) { await sleep(5000 * (i + 1)); continue; } return await r.json(); } catch { await sleep(3000 * (i + 1)); }
  }
  return null;
}
const LANGS = 'en|ja|zh|zh-tw|zh-hant|zh-hk|ko|fr|de|es|pt|it';
let n = 0;
const CONC = 4; // 4 路並行（Wikidata API 對帶 UA 的批次腳本可接受）
let cursor = 0;
async function worker() { while (cursor < artists.length) { const a = artists[cursor++]; await one(a); } }
async function one(a) {
  const vars = nameVariants(a, aliases);
  const lang = langOf(a) || 'en';
  const searchLangs = [...new Set([lang === 'zh' ? 'zh-tw' : lang, 'en'])];
  const qids = new Set();
  for (const L of searchLangs) {
    const j = await api({ action: 'wbsearchentities', search: a, language: L, uselang: L, type: 'item', limit: '8', strictlanguage: 'false' });
    for (const x of j?.search || []) qids.add(x.id);
    await sleep(120);
  }
  const hits = [];
  if (qids.size) {
    const j = await api({ action: 'wbgetentities', ids: [...qids].join('|'), props: 'claims|labels|aliases', languages: LANGS });
    for (const e of Object.values(j?.entities || {})) {
      const sp = (e.claims?.P1902 || []).map(c => c.mainsnak?.datavalue?.value).filter(Boolean);
      if (!sp.length) continue;
      const names = [...Object.values(e.labels || {}).map(l => l.value), ...Object.values(e.aliases || {}).flat().map(l => l.value)];
      if (!names.some(nm => vars.has(normalize(nm)))) continue;
      hits.push({ q: e.id, ids: sp.slice(0, 3), label: e.labels?.en?.value || names[0] });
    }
    await sleep(120);
  }
  out[a] = hits.length ? { ids: [...new Set(hits.flatMap(h => h.ids))].slice(0, 4), q: hits.map(h => h.q), label: hits[0].label, src: 'wikidata-p1902' } : null;
  if (++n % 20 === 0) { fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log(`${n}/${artists.length} with ids ${Object.values(out).filter(Boolean).length}`); }
}
await Promise.all(Array.from({ length: CONC }, worker));
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`sp-wd-artists done ${n}, with ids ${Object.values(out).filter(Boolean).length}`);

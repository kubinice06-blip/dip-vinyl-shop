// Spotify 藝人 ID 補源之三（12-23 10:52 UTC，不吃 Spotify 額度）：缺口卡裡「藝人沒有任何 Spotify 藝人 ID」的
// （sp-artists＝同藝人已有連結的專輯頁、sp-artists-wd＝Wikidata P1902、sp-albums／sp-wd／sp-search／各波寫入的專輯頁都沒有）
// → MusicBrainz 藝人搜尋（名字或別名要對得上 nameVariants）→ 藝人的 url-rels 裡的 open.spotify.com/artist 連結。
// 12-23 10:50 量過：缺 Spotify 7,474 張裡 4,434 張（3,479 位藝人）沒有藝人 ID，sp-crawl 完全碰不到；其中 3,473 位 Wikidata 查過沒有。
// 同名異人不在這裡擋：sp-crawl 還要藝人頁上的盤名對得上卡片、再過專輯頁驗證（同 sp-wd-artists 的做法）。
// 輸出 sp-artists-mb.json（藝人 → { ids, mbids, names } 或 null），每 10 位寫回、可續跑。MusicBrainz 每 1.2 秒一次。
// 用法：node sp-mb-artists.mjs [--sample=N]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, nameVariants } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'sp-artists-mb.json';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const applied = new Set(); for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) applied.add(a.key || a);
// 已有藝人 ID 的（與 sp-crawl 讀的來源相同）
const hasId = new Set();
const spa = fs.existsSync(D + 'sp-artists.json') ? JSON.parse(fs.readFileSync(D + 'sp-artists.json', 'utf8')) : {};
for (const [a, v] of Object.entries(spa)) if (v?.id) hasId.add(a);
const wdA = fs.existsSync(D + 'sp-artists-wd.json') ? JSON.parse(fs.readFileSync(D + 'sp-artists-wd.json', 'utf8')) : {};
for (const [a, v] of Object.entries(wdA)) if (v?.ids?.length) hasId.add(a);
for (const r of readJsonl('sp-albums.jsonl')) if (r.artistId) hasId.add(r.artist);
for (const f of ['sp-wd.jsonl', 'sp-search.jsonl']) for (const r of readJsonl(f)) if (r.found) hasId.add(r.artist);
for (const f of fs.readdirSync(D).filter(f => /^sp-plan-w\d+\.json$/.test(f))) for (const p of JSON.parse(fs.readFileSync(D + f, 'utf8'))) if (p.artist && applied.has(p.key)) hasId.add(p.artist);
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const count = new Map();
for (const c of inv) if (c.spotify !== 'url' && !applied.has(c.kvKey) && !hasId.has(c.artist)) count.set(c.artist, (count.get(c.artist) || 0) + 1);
// 合輯卡（Various Artists 之類）沒有藝人頁可爬
const VA = /^(various artists?|v\.?a\.?|群星|合輯|オムニバス|soundtrack|original soundtrack)$/i;
let todo = [...count].filter(([a]) => !(a in out) && !VA.test(a.trim())).sort((x, y) => y[1] - x[1]).map(([a]) => a);
const SAMPLE = +((process.argv.find(a => a.startsWith('--sample=')) || '').slice(9)) || 0;
if (SAMPLE && todo.length > SAMPLE) { const step = todo.length / SAMPLE; todo = Array.from({ length: SAMPLE }, (_, i) => todo[Math.floor(i * step)]); }
console.log(`artists without spotify id ${count.size}, done ${Object.keys(out).length}, todo ${todo.length}`);

const UA = { 'User-Agent': 'dip-vinyl-tools/1.0 ( media-gaps audit )', Accept: 'application/json' };
let next = 0, calls = 0, errs = 0;
// 這台出口打 MusicBrainz 約六成回 503（共用出口 IP 的「server busy」，不是我們超速）：指數退避會讓一個請求等到 105 秒，
// 改成和 sp-mbtracks 一樣隔 2 秒重試（12-23 11:28 UTC：第一版 12 分鐘跑不到 10 位藝人）
let throttled = 0;
async function mb(url) {
  for (let i = 0; i < 15; i++) {
    const now = Date.now(); const at = Math.max(now, next); next = at + 1200; if (at > now) await sleep(at - now);
    try {
      calls++;
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
      if (r.status === 503 || r.status === 429) { throttled++; await r.text().catch(() => {}); next = Date.now() + 2000; continue; }
      if (r.status === 404) return null;
      if (!r.ok) return { __error: r.status };
      return await r.json();
    } catch { await sleep(4000 * (i + 1)); }
  }
  errs++;
  return { __error: 'retries' };
}
// Lucene 特殊字元跳脫（MusicBrainz 搜尋語法）
const esc = s => String(s).replace(/([+\-&|!(){}\[\]^"~*?:\\/])/g, '\\$1');
const SP = /open\.spotify\.com\/artist\/([A-Za-z0-9]{22})/;
let n = 0, hit = 0;
for (const artist of todo) {
  const vars = nameVariants(artist, aliases);
  const q = `artist:"${esc(artist)}" OR alias:"${esc(artist)}"`;
  const s = await mb(`https://musicbrainz.org/ws/2/artist?query=${encodeURIComponent(q)}&fmt=json&limit=8`);
  if (!s || s.__error) { if (++n % 10 === 0) console.log(`${n}/${todo.length} hit ${hit} | mb ${calls} (503 ${throttled}, fail ${errs})`); continue; } // 不寫：下次重試
  // 名字、排序名或別名的正規化要在 nameVariants 裡（不收只是相似的）
  const cands = (s.artists || []).filter(a => (a.score ?? 0) >= 85 && [a.name, a['sort-name'], ...(a.aliases || []).map(x => x.name)].some(x => x && vars.has(normalize(x)))).slice(0, 3);
  const rec = { ids: [], mbids: [], names: [] };
  let bad = false;
  for (const a of cands) {
    const L = await mb(`https://musicbrainz.org/ws/2/artist/${a.id}?inc=url-rels&fmt=json`);
    if (L?.__error) { bad = true; continue; }
    const ids = (L?.relations || []).map(r => r.url?.resource?.match(SP)?.[1]).filter(Boolean);
    if (ids.length) { rec.mbids.push(a.id); rec.names.push(a.name + (a.disambiguation ? ` (${a.disambiguation})` : '')); for (const id of ids) if (!rec.ids.includes(id)) rec.ids.push(id); }
  }
  if (bad && !rec.ids.length) { if (++n % 10 === 0) console.log(`${n}/${todo.length} hit ${hit} | mb ${calls} (503 ${throttled}, fail ${errs})`); continue; } // 查詢失敗 → 下次重試
  out[artist] = rec.ids.length ? { ...rec, src: 'musicbrainz-url-rels' } : null;
  if (rec.ids.length) hit++;
  if (++n % 10 === 0) { fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log(`${n}/${todo.length} hit ${hit} | mb ${calls} (503 ${throttled}, fail ${errs})`); }
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`sp-mb-artists done: ${n} artists, hit ${hit}, mb ${calls} (fail ${errs})`);

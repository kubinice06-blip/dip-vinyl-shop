// Spotify 缺口卡：已知藝人 ID → /v1/artists/{id}/albums（不吃搜尋額度）列出整個目錄 → 本地比對盤名。
// 比對規則沿用 match.mjs（只收完全相同／只差版本後綴；另一種作品不收；Spotify 年份早於卡片一年以上不收）。
// 盤名別名：identify.jsonl 中「嚴格吻合（auto）」的 Deezer／Apple 盤名（例：單程車票 ↔ One Way Ticket）。
// 目錄快取在 sp-listings/{artistId}.json；結果寫 sp-albums.jsonl（可續跑）。
// 用法：node sp-albums.mjs [--ids=sp-artist-ids.json] [--max-pages=40] [--limit-artists=N] [--budget=N]
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, stripEdition } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const arg = (k, d) => { const m = process.argv.find(a => a.startsWith(`--${k}=`)); return m ? m.split('=').slice(1).join('=') : d; };
const IDS = D + arg('ids', 'sp-artist-ids.json'), MAXP = +arg('max-pages', 40), LIM = +arg('limit-artists', 0) || Infinity;
// 12-23：每日配額與正式站共用（約千次），加上呼叫數上限；到上限就停（已列完的藝人目錄在 sp-listings/ 快取，下次不再花）
const BUDGET = +arg('budget', 0) || Infinity;
// 12-24：--gap=<毫秒> 呼叫間隔（預設 380）。12-23 約 90 次、12-24 約 99 次時吃 24 小時鎖（12-24 截斷名單約 93 次在一分鐘內打完），
// 分不出是每日上限還是太密；解鎖後可用 --gap=20000 之類的慢速試一次。
const GAP = Math.max(380, +arg('gap', 380) || 380);
const LDIR = D + 'sp-listings/'; fs.mkdirSync(LDIR, { recursive: true });
const OUT = D + 'sp-albums.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const ids = JSON.parse(fs.readFileSync(IDS, 'utf8'));
// 11-07 起人工裁定不收的卡（Koyaanisqatsi 重錄版、Les Demoiselles 純音樂版、Cats 電影精選）：整張跳過，不再自動配
const prevRejected = new Set(JSON.parse(fs.readFileSync(D + '../spotify-fill-20261106/rejected.json', 'utf8')).map(r => r.key));
// identify.jsonl：auto 的盤名別名
const alias = new Map();
for (const f of ['identify.jsonl']) if (fs.existsSync(D + f)) for (const l of fs.readFileSync(D + f, 'utf8').split('\n')) {
  if (!l.trim()) continue; let r; try { r = JSON.parse(l); } catch { continue; }
  if (r.cls !== 'auto') continue;
  const t = new Set();
  if (r.dz?.title) t.add(r.dz.title);
  if (r.best?.dz?.title) t.add(r.best.dz.title);
  if (r.best?.collectionName) t.add(r.best.collectionName);
  alias.set(r.kvKey, { titles: [...t], nb: r.best?.dz?.nb || r.dz?.nb || 0 });
}
const done = new Set();
// 只跳過已找到的；沒找到的每輪重比（目錄有磁碟快取，重比不花 API），讓後來補上的別名也用得到
if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) if (l.trim()) { try { const r = JSON.parse(l); if (r.found) done.add(r.kvKey); } catch {} }
let gap = inv.filter(r => r.spotify !== 'url' && !done.has(r.kvKey) && !prevRejected.has(r.kvKey) && ids[r.artist]?.id);
// 12-23 09:32：先整批讀 KV（不花 Spotify 額度）——正式站已補上的卡拿掉；排序時 KV 有記錄沒連結的卡（使用者看到灰的）算兩張
const { kvBulk } = await import('./kv-bulk.mjs');
const kvNow = await kvBulk(gap.map(r => r.kvKey));
gap = gap.filter(r => !kvNow.get(r.kvKey)?.spotifyUrl);
const weight = cards => cards.reduce((s, r) => s + (kvNow.has(r.kvKey) ? 2 : 1), 0);
const byArtist = new Map();
for (const r of gap) { const id = ids[r.artist].id; if (!byArtist.has(id)) byArtist.set(id, []); byArtist.get(id).push(r); }
console.log(`cards ${gap.length}, artist ids ${byArtist.size}, aliases ${alias.size}`);

let token = '', tokenAt = 0, calls = 0;
function getToken() {
  if (token && Date.now() - tokenAt < 45 * 60000) return token;
  const out = execSync('curl -s -X POST -H "Content-Type: application/x-www-form-urlencoded" -d grant_type=client_credentials https://accounts.spotify.com/api/token', { encoding: 'utf8' });
  token = JSON.parse(out).access_token; tokenAt = Date.now();
  if (!token) throw new Error('no token');
  return token;
}
let next = 0;
async function api(url) {
  for (let i = 0; i < 6; i++) {
    const now = Date.now(); const at = Math.max(now, next); next = at + GAP; if (at > now) await sleep(at - now);
    if (calls >= BUDGET) { console.log(`budget ${BUDGET} reached → stop (calls ${calls})`); process.exit(4); }
    calls++;
    let r;
    try { r = await fetch(url, { headers: { Authorization: 'Bearer ' + getToken() }, signal: AbortSignal.timeout(20000) }); }
    catch { await sleep(3000); continue; }
    if (r.status === 429) {
      const ra = +(r.headers.get('retry-after') || 30);
      if (ra > 120) { console.log(`429 long retry-after ${ra}s → stop (calls ${calls}，含這次)`); process.exit(3); }
      await sleep((ra + 1) * 1000); continue;
    }
    if (r.status === 401) { token = ''; continue; }
    if (r.status === 404) return null;
    if (!r.ok) { await sleep(2000 * (i + 1)); continue; }
    return r.json();
  }
  throw new Error('api failed ' + url);
}
async function listing(artistId, groups) {
  const f = `${LDIR}${artistId}-${groups.replace(/,/g, '_')}.json`;
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  const items = []; let total = 0;
  for (let p = 0; p < MAXP; p++) {
    const j = await api(`https://api.spotify.com/v1/artists/${artistId}/albums?include_groups=${groups}&market=TW&limit=10&offset=${p * 10}`);
    if (!j) break;
    total = j.total || 0;
    for (const a of j.items || []) items.push({ id: a.id, name: a.name, type: a.album_type, group: a.album_group, date: a.release_date, n: a.total_tracks, img: a.images?.[0]?.url || '', artists: (a.artists || []).map(x => x.name) });
    if (!j.next) break;
  }
  const res = { total, items, truncated: total > items.length };
  fs.writeFileSync(f, JSON.stringify(res));
  return res;
}
function match(card, items) {
  const titles = [card.album, ...(alias.get(card.kvKey)?.titles || [])];
  const hits = [];
  for (const a of items) {
    for (const [ti, t] of titles.entries()) {
      const m = titleMatch(t, a.name);
      if (!m) continue;
      const y = +String(a.date || '').slice(0, 4) || 0;
      const early = card.year && y && y < card.year - 1;
      hits.push({ a, m, ti, early, y });
      break;
    }
  }
  const ok = hits.filter(h => !h.early);
  // 原卡名完全相同 > 原卡名版本差 > 別名；同級取年份最接近卡片、再取曲數最接近 Deezer
  const nb = alias.get(card.kvKey)?.nb || 0;
  ok.sort((p, q) => (p.ti > 0) - (q.ti > 0) || (p.m === 'exact' ? 0 : 1) - (q.m === 'exact' ? 0 : 1)
    || Math.abs((p.y || 9999) - card.year) - Math.abs((q.y || 9999) - card.year) || (nb ? Math.abs(p.a.n - nb) - Math.abs(q.a.n - nb) : 0));
  return { ok, rejectedEarly: hits.filter(h => h.early).map(h => `${h.a.name} (${h.y})`) };
}

let n = 0, found = 0;
let ai = 0;
// 12-23：缺口卡多的藝人先列（一次列目錄能解掉好幾張；--limit-artists 控制當天花多少次 API）
for (const [artistId, cards] of [...byArtist].sort((a, b) => weight(b[1]) - weight(a[1]))) {
  if (++ai > LIM) break;
  let L = await listing(artistId, 'album,compilation');
  const rows = [];
  for (const card of cards) {
    let { ok, rejectedEarly } = match(card, L.items);
    let groups = 'album,compilation';
    if (!ok.length) {
      const S = await listing(artistId, 'single');
      const m2 = match(card, S.items.filter(a => a.n >= 3));
      if (m2.ok.length) { ok = m2.ok; groups = 'single'; }
      rejectedEarly = rejectedEarly.concat(m2.rejectedEarly);
    }
    const best = ok[0];
    const row = { kvKey: card.kvKey, artist: card.artist, album: card.album, year: card.year, spotify: card.spotify, spTag: card.spTag, artistId, artistName: ids[card.artist].name || '',
      found: !!best, how: best ? (best.ti > 0 ? 'alias-' : '') + best.m : '', group: groups, id: best?.a.id || '', name: best?.a.name || '', date: best?.a.date || '', n: best?.a.n || 0, img: best?.a.img || '', spArtists: best?.a.artists || [],
      alts: ok.slice(1, 4).map(h => `${h.a.name} (${h.a.date}, ${h.a.n})`), rejectedEarly: rejectedEarly.slice(0, 3), listed: L.items.length, truncated: L.truncated };
    rows.push(row); n++; if (best) found++;
  }
  fs.appendFileSync(OUT, rows.map(r => JSON.stringify(r)).join('\n') + '\n');
  if (n % 200 < cards.length) console.log(`${n}/${gap.length} found ${found} | spotify calls ${calls}`);
}
console.log(`sp-albums done: ${n} cards, found ${found}, calls ${calls}`);

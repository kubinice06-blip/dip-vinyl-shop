// Spotify 搜尋（吃搜尋配額，與正式站共用）：只查免費來源補不到的卡。
//   A. 嚴格辨識（auto）且有 Deezer UPC → q=upc:XXXX（同一個發行，命中即準）
//   B. 其餘 → album:"盤名" artist:"藝人"（藝人名依序：卡名、Deezer／Apple 嚴格辨識的名字、羅馬字別名）
// 命中後仍要過 titleMatch＋藝人同名＋年份＋台灣可播（專輯公開頁）。遇長 429（>120 秒）立刻停。
// 用法：node sp-search.mjs --budget=300
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants, langOf } from '../spotify-fill-20261106/match.mjs';
import { plausible } from './sp-upc-plausible.mjs';
import { spAlbum } from './sp-page.mjs';
import { kvBulk } from './kv-bulk.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const arg = (k, d) => { const m = process.argv.find(a => a.startsWith(`--${k}=`)); return m ? m.split('=').slice(1).join('=') : d; };
const BUDGET = +arg('budget', 0);
const OUT = D + 'sp-search.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const rejected = new Set(JSON.parse(fs.readFileSync(D + '../spotify-fill-20261106/rejected.json', 'utf8')).map(r => r.key));
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const resolved = new Set();
for (const f of ['sp-wd.jsonl', 'sp-albums.jsonl', 'sp-crawl.jsonl']) for (const r of readJsonl(f)) if (r.found) resolved.add(r.kvKey);
for (const r of readJsonl('sp-mb.jsonl')) if (r.url) resolved.add(r.kvKey);
// 12-23：ListenBrainz 命中、各波已寫進 KV 的、主線手動處理過的（含古典拿掉連結的 3 張）都不再花搜尋額度
for (const r of readJsonl('sp-lb.jsonl')) if (r.found) resolved.add(r.kvKey);
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) resolved.add(a.key || a);
for (const f of fs.readdirSync(D).filter(f => /^sp-(classical-)?manual(-\d+)?\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) resolved.add(a.key);
// 12-23 09:37：免費來源「找到」、但 sp-apply 沒寫成的卡不算已解決——ID 已下架又找不到現行版（w12 時 55 張）、審核否決、台灣不能播⋯
// 原本被當成已解決，永遠輪不到 API 搜尋，卡片一直是灰的。審核中的（sp-risky／古典待審）與主線手動處理過的不動。
const lastSkip = fs.readdirSync(D).filter(f => /^sp-skipped-w\d+\.json$/.test(f)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]).pop();
const skippedNow = lastSkip ? JSON.parse(fs.readFileSync(D + lastSkip, 'utf8')) : [];
const appliedKeys = new Set(); for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) appliedKeys.add(a.key || a);
const manualKeys = new Set(); for (const f of fs.readdirSync(D).filter(f => /^sp-(classical-)?manual(-\d+)?\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) manualKeys.add(a.key);
const inReview = new Set([...(fs.existsSync(D + 'sp-risky.json') ? JSON.parse(fs.readFileSync(D + 'sp-risky.json', 'utf8')).map(x => x.k) : []),
  ...(fs.existsSync(D + 'sp-classical-pending.json') ? JSON.parse(fs.readFileSync(D + 'sp-classical-pending.json', 'utf8')).map(x => String(x.k).replace(/^retro:/, '')) : [])]);
const deadKnown = new Set(skippedNow.filter(x => String(x.why || '').startsWith('dead-id')).map(x => x.key));
let unresolvedN = 0;
for (const x of skippedNow) if (resolved.has(x.key) && !appliedKeys.has(x.key) && !manualKeys.has(x.key) && !inReview.has(x.key)) { resolved.delete(x.key); unresolvedN++; }
const idf = new Map(readJsonl('identify.jsonl').map(r => [r.kvKey, r]));
// 12-27：待審卡（cls review）的 Deezer 候選若歌手、盤名都合理，只用 UPC 查一次（upcRev）；條碼沒中不算「搜過」，以後仍可文字搜
const srows = readJsonl('sp-search.jsonl').filter(r => !r.err), upcTried = new Set(srows.filter(r => r.upcRev).map(r => r.kvKey));
const revDz = card => { const r = idf.get(card.kvKey); if (r?.cls !== 'review' || upcTried.has(card.kvKey)) return null; const d = r.best?.dz || r.dz; return plausible(card, d, aliases) ? d : null; };
const done = new Set(srows.filter(r => !r.upcRev || r.found || (r.near || []).length).map(r => r.kvKey));
const todo = inv.filter(r => r.spotify !== 'url' && !rejected.has(r.kvKey) && !resolved.has(r.kvKey) && (!done.has(r.kvKey) || revDz(r))).map(card => {
  const r = idf.get(card.kvKey);
  const dz = r?.cls === 'auto' ? (r.best?.dz || r.dz) : null;
  const rv = revDz(card); if (rv) return { card, upc: rv.upc, upcRev: true, titles: [card.album], artists: [card.artist, aliases[card.artist]].filter(Boolean) };
  return { card, upc: dz?.upc || '', titles: [card.album, dz?.title, r?.cls === 'auto' ? r.best?.collectionName : ''].filter(Boolean), artists: [card.artist, dz?.artist, r?.cls === 'auto' ? r.best?.artistName : '', aliases[card.artist]].filter(Boolean) };
});
// 12-23 09:32：花額度前先整批讀 KV（讀不花 Spotify 額度）——正式站已補上連結的跳過；
// KV 有記錄沒連結的（正式站找過、沒找到＝使用者看到灰的，含空物件 {}）排最前，KV 沒記錄的（正式站還沒查過）排後
const kvNow = await kvBulk(todo.map(t => t.card.kvKey));
for (let i = todo.length - 1; i >= 0; i--) { const v = kvNow.get(todo[i].card.kvKey); if (v?.spotifyUrl) todo.splice(i, 1); else todo[i].kvState = v ? 'nourl' : 'nokey'; }
// 排序：KV 有記錄沒連結的先 → 有 UPC 的先（命中即準）→ 中日韓卡先（免費來源最弱）→ 藝人 ID 未知的先（藝人頁爬取幫不上）
const spa = fs.existsSync(D + 'sp-artists.json') ? JSON.parse(fs.readFileSync(D + 'sp-artists.json', 'utf8')) : {};
const known = a => !!spa[a]?.id;
const cjk = s => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(s);
// 已下架 ID 的卡（上面 deadKnown）：專輯確定在 Spotify 上過，文字搜尋命中率高，排第二
// 12-24：sp-search-priority.json（kvKey 陣列）列的卡排最前（店主點名的卡，例：伍佰《順流逆流》），沒有這個檔就照舊
const PRIO = new Set(fs.existsSync(D + 'sp-search-priority.json') ? JSON.parse(fs.readFileSync(D + 'sp-search-priority.json', 'utf8')) : []);
// 12-26：依 889 張的搜尋紀錄，Apple／Deezer 嚴格辨識過的（cls auto）命中 57%、其他 1～4%，排第二
// 12-26：再依 gap-class.mjs 的分類（歷來命中：藝人清單被截斷 27%、清單完整 11%）；審過退掉、台灣不能播、舊編號失效的排最後
const CLS = fs.existsSync(D + 'gap-class.json') ? JSON.parse(fs.readFileSync(D + 'gap-class.json', 'utf8')) : {};
const rankOf = t => ({ truncated: 0, noArtist: 1, fullList: 2, rejected: 3, notTW: 4, dead: 5 })[CLS[t.card.kvKey]] ?? 2;
const strict = t => idf.get(t.card.kvKey)?.cls === 'auto';
todo.sort((a, b) => PRIO.has(b.card.kvKey) - PRIO.has(a.card.kvKey) || strict(b) - strict(a) || (!!b.upcRev) - (!!a.upcRev) || rankOf(a) - rankOf(b) || (b.kvState === 'nourl') - (a.kvState === 'nourl') || deadKnown.has(b.card.kvKey) - deadKnown.has(a.card.kvKey) || (!!b.upc) - (!!a.upc) || cjk(b.card.artist + b.card.album) - cjk(a.card.artist + a.card.album) || known(a.card.artist) - known(b.card.artist));
console.log(`free-source finds not applied → back to search ${unresolvedN}`);
console.log(`todo ${todo.length} (KV 有記錄沒連結 ${todo.filter(t => t.kvState === 'nourl').length}, 已下架 ID ${todo.filter(t => deadKnown.has(t.card.kvKey)).length}, with upc ${todo.filter(t => t.upc).length}, 待審條碼 ${todo.filter(t => t.upcRev).length}), budget ${BUDGET}`);

let token = '', tokenAt = 0, calls = 0;
function getToken() {
  if (token && Date.now() - tokenAt < 45 * 60000) return token;
  token = JSON.parse(execSync('curl -s -X POST -H "Content-Type: application/x-www-form-urlencoded" -d grant_type=client_credentials https://accounts.spotify.com/api/token', { encoding: 'utf8' })).access_token; tokenAt = Date.now();
  return token;
}
async function search(q, lang = 'en') {
  for (let i = 0; i < 4; i++) {
    if (calls >= BUDGET) return { __stop: 'budget' };
    await sleep(1500);
    calls++;
    // 依卡片語系送 Accept-Language：Spotify 會回在地藝人名（伍佰 vs Wu Bai），中日韓卡才比得到（11-06 批次同規則）
    const r = await fetch(`https://api.spotify.com/v1/search?type=album&limit=10&market=TW&q=${encodeURIComponent(q)}`, { headers: { Authorization: 'Bearer ' + getToken(), 'Accept-Language': lang === 'en' ? 'en' : lang } }).catch(() => null);
    if (!r) { await sleep(3000); continue; }
    if (r.status === 429) { const ra = +(r.headers.get('retry-after') || 60); if (ra > 120) return { __stop: '429 ' + ra }; await sleep((ra + 1) * 1000); continue; }
    if (r.status === 401) { token = ''; continue; }
    if (!r.ok) { await sleep(2000); continue; }
    return r.json();
  }
  return { __error: true };
}
const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function prefixRel(a, b) {
  a = String(a || '').toLowerCase().trim(); b = String(b || '').toLowerCase().trim();
  if (a.length < 3 || b.length < 3) return false;
  const re = x => new RegExp('^' + esc(x) + '\\s*(&|and|with|\\+|,|feat\\.?|featuring|/)\\s', 'i');
  return re(a).test(b) || re(b).test(a);
}
let hit = 0, n = 0;
for (const t of todo) {
  const vars = new Set(); for (const a of t.artists) for (const v of nameVariants(a, aliases)) vars.add(v);
  const qs = [];
  // Spotify 的 upc 欄位是 13 碼 EAN：Deezer 給 12 碼 UPC-A 時要補前導 0（2026-12-23 實測：Daft Punk Discovery 724384960650 查無、0724384960650 命中）
  if (t.upc) qs.push('upc:' + (t.upc.length === 12 ? '0' + t.upc : t.upc));
  const ttl = t.card.album.replace(/"/g, '');
  if (!t.upcRev) for (const a of [...new Set(t.artists)].slice(0, 2)) qs.push(`album:"${ttl}" artist:"${a.replace(/"/g, '')}"`);
  // 中日韓卡：Spotify 常用羅馬拼音藝人名（伍佰 & China Blue → Wu Bai），只用盤名再查一次，藝人改用前綴關係＋年份把關
  if (!t.upcRev && /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(t.card.album)) qs.push(`album:"${ttl}"`);
  const row = { kvKey: t.card.kvKey, artist: t.card.artist, album: t.card.album, year: t.card.year, spotify: t.card.spotify, found: false, via: '', q: '', near: [] };
  if (t.upcRev) row.upcRev = true;
  let stop = '';
  for (const q of qs) {
    const j = await search(q, langOf(t.card.artist + ' ' + t.card.album));
    if (j?.__stop) { stop = j.__stop; break; }
    if (j?.__error) { row.err = 'api'; continue; }
    row.q = q;
    const items = j?.albums?.items || [];
    const cands = [];
    for (const a of items) {
      const how = t.titles.map(x => titleMatch(x, a.name)).find(Boolean) || '';
      const exactArtist = (a.artists || []).some(x => vars.has(normalize(x.name)));
      // 前綴關係（Wu Bai ↔ Wu Bai & China Blue、Bob Seger ↔ Bob Seger & The Silver Bullet Band）：盤名完全相同且年份差 ≤1 才自動收
      const y0 = +String(a.release_date || '').slice(0, 4) || 0;
      const prefixArtist = !exactArtist && (a.artists || []).some(x => t.artists.some(n => prefixRel(n, x.name))) && t.titles.some(x => titleMatch(x, a.name) === 'exact') && (!t.card.year || (y0 && Math.abs(y0 - t.card.year) <= 1));
      const artistOk = exactArtist || prefixArtist;
      if (how && artistOk) cands.push({ a, how });
      else if (q.startsWith('upc:') || how || artistOk) row.near.push(`${(a.artists || []).map(x => x.name).join(', ')} — ${a.name} (${a.release_date}, ${a.total_tracks}, ${a.album_type})${q.startsWith('upc:') ? ' [UPC]' : ''} id=${a.id}`);
    }
    for (const c of cands) {
      const p = await spAlbum(c.a.id);
      const y = +String(c.a.release_date || '').slice(0, 4) || 0;
      const why = [];
      if (t.card.year && y && y < t.card.year - 1) why.push('early ' + y);
      if (p?.tw === false) why.push('not-in-TW');
      if (c.a.album_type === 'single' && c.a.total_tracks < 4) why.push('single');
      if (why.length) { row.near.push(`${c.a.name} (${c.a.release_date}) [${why.join(',')}] id=${c.a.id}`); continue; }
      Object.assign(row, { found: true, via: q.startsWith('upc:') ? 'search-upc' : 'search-text', id: c.a.id, name: c.a.name, date: c.a.release_date, n: c.a.total_tracks, img: c.a.images?.[0]?.url || p?.img || '', how: c.how, spArtists: (c.a.artists || []).map(x => x.name) });
      break;
    }
    if (row.found) break;
  }
  if (stop) { console.log('stop:', stop); break; }
  row.near = row.near.slice(0, 5);
  fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
  n++; if (row.found) hit++;
  if (n % 25 === 0) console.log(`${n} hit ${hit} calls ${calls}`);
}
console.log(`sp-search done: ${n} cards, hit ${hit}, calls ${calls}`);

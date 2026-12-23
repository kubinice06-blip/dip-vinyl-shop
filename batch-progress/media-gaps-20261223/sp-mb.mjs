// Spotify 缺口卡 → MusicBrainz（免 Spotify 配額）：release-group 搜尋（或 KV 既有 rgMbid）→ 底下各發行版的 url-rels
// → open.spotify.com/album 連結 → oEmbed 核盤名（titleMatch，含 identify 的嚴格別名）。1.2 秒一次，可續跑（sp-mb.jsonl）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'sp-mb.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ACC = process.env.CLOUDFLARE_ACCOUNT_ID, NS = '5f65e74b17d644b68a3f542b08a5c105';
const H = { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' };
const KV = `https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}`;
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const rejected = new Set(JSON.parse(fs.readFileSync(D + '../spotify-fill-20261106/rejected.json', 'utf8')).map(r => r.key));
const done = new Set();
if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) if (l.trim()) { try { const r = JSON.parse(l); if (!r.err) done.add(r.kvKey); } catch {} }
const found = new Set();
if (fs.existsSync(D + 'sp-albums.jsonl')) for (const l of fs.readFileSync(D + 'sp-albums.jsonl', 'utf8').split('\n')) if (l.trim()) { try { const r = JSON.parse(l); if (r.found) found.add(r.kvKey); } catch {} }
const alias = new Map();
if (fs.existsSync(D + 'identify.jsonl')) for (const l of fs.readFileSync(D + 'identify.jsonl', 'utf8').split('\n')) {
  if (!l.trim()) continue; let r; try { r = JSON.parse(l); } catch { continue; }
  if (r.cls !== 'auto') continue;
  alias.set(r.kvKey, [r.dz?.title, r.best?.dz?.title, r.best?.collectionName].filter(Boolean));
}
// 12-23 08:40：本輪各波已寫入的卡不再查
const applied = new Set();
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-w\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(D + f, 'utf8'))) applied.add(x.key);
let todo = inv.filter(r => r.spotify !== 'url' && !rejected.has(r.kvKey) && !done.has(r.kvKey) && !found.has(r.kvKey) && !applied.has(r.kvKey));
// 既有 KV（nourl）帶 rgMbid 的先做（少一次搜尋）
const rg = {};
// 12-23 08:40：所有待查卡都讀一次 KV——正式站已補上連結的跳過；有 rgMbid 的省一次搜尋
const filled = new Set();
const allKeys = todo.map(r => r.kvKey);
for (let i = 0; i < allKeys.length; i += 100) {
  const j = await (await fetch(KV + '/bulk/get', { method: 'POST', headers: H, body: JSON.stringify({ keys: allKeys.slice(i, i + 100) }) })).json();
  if (!j.success) throw new Error('bulk get ' + JSON.stringify(j.errors));
  for (const [k, v] of Object.entries(j.result?.values || {})) { try { const o = typeof v === 'string' ? JSON.parse(v) : v; if (o?.spotifyUrl) filled.add(k); else if (o?.rgMbid) rg[k] = o.rgMbid; } catch {} }
}
todo = todo.filter(r => !filled.has(r.kvKey));
// 抽樣（12-23）命中全在拉丁字母的卡，且 6 張裡 5 張是 KV 沒有鍵（nokey，正式站從沒查過）的；
// 帶 rgMbid 的都是正式站查過、標「查無」（nourl）的，前 230 張 0 命中 → 排序：拉丁字母 nokey → 拉丁字母其他 → 非拉丁
const nonLatin = r => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f\u0400-\u04ff\u0370-\u03ff]/.test(r.artist + r.album);
const tier = r => (nonLatin(r) ? 2 : 0) + (r.spotify === 'nokey' ? 0 : 1);
todo.sort((a, b) => tier(a) - tier(b));
console.log(`todo ${todo.length}, with rgMbid ${Object.keys(rg).length}, KV already filled ${filled.size}, non-latin ${todo.filter(nonLatin).length}`);

const UA = { 'User-Agent': 'dip-vinyl-tools/1.0 ( media-gaps audit )', Accept: 'application/json' };
let next = 0;
async function mb(url) {
  for (let i = 0; i < 5; i++) {
    const now = Date.now(); const at = Math.max(now, next); next = at + 1200; if (at > now) await sleep(at - now);
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
      if (r.status === 503 || r.status === 429) { await sleep(5000 * (i + 1)); continue; }
      if (r.status === 404) return null;
      if (!r.ok) return { __error: r.status };
      return await r.json();
    } catch { await sleep(4000 * (i + 1)); }
  }
  return { __error: 'retry' };
}
const lq = s => '"' + String(s).replace(/[\\"]/g, ' ').replace(/\s+/g, ' ').trim() + '"';
async function oembed(id) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch('https://open.spotify.com/oembed?url=https://open.spotify.com/album/' + id, { signal: AbortSignal.timeout(15000) }); if (r.status === 404) return null; if (r.ok) return r.json(); } catch {}
    await sleep(2000);
  }
  return null;
}
function creditOk(set, credit) {
  if (!credit?.length) return false;
  const joined = credit.map(c => (c.name || '') + (c.joinphrase || '')).join('');
  if (set.has(normalize(joined))) return true;
  return credit.some(c => set.has(normalize(c.name)) || set.has(normalize(c.artist?.name)) || set.has(normalize(c.artist?.['sort-name'])));
}

let n = 0, hit = 0;
for (const card of todo) {
  const set = nameVariants(card.artist, aliases);
  const titles = [card.album, ...(alias.get(card.kvKey) || [])];
  const row = { kvKey: card.kvKey, artist: card.artist, album: card.album, year: card.year, rgs: [], url: '', id: '', title: '', how: '', err: '' };
  let rgids = rg[card.kvKey] ? [rg[card.kvKey]] : [];
  if (!rgids.length) {
    const q = `releasegroup:${lq(card.album)} AND artist:${lq(card.artist)}`;
    const j = await mb('https://musicbrainz.org/ws/2/release-group?fmt=json&limit=8&query=' + encodeURIComponent(q));
    if (j?.__error) row.err = 'mb-search-' + j.__error;
    const ok = (j?.['release-groups'] || []).filter(g => titles.some(t => titleMatch(t, g.title)) && creditOk(set, g['artist-credit']));
    const y = g => +String(g['first-release-date'] || '').slice(0, 4) || 0;
    ok.sort((a, b) => (titleMatch(card.album, b.title) === 'exact') - (titleMatch(card.album, a.title) === 'exact') || Math.abs(y(a) - card.year) - Math.abs(y(b) - card.year));
    rgids = ok.slice(0, 2).map(g => g.id);
    row.rgs = ok.slice(0, 2).map(g => `${g.title} (${g['first-release-date'] || ''}) ${g['primary-type'] || ''}/${(g['secondary-types'] || []).join(',')}`);
  } else row.rgs = ['kv:' + rgids[0]];
  for (const id of rgids) {
    const j = await mb(`https://musicbrainz.org/ws/2/release?release-group=${id}&inc=url-rels&fmt=json&limit=100`);
    if (j?.__error) { row.err = 'mb-rel-' + j.__error; continue; }
    const urls = [...new Set((j?.releases || []).flatMap(rel => (rel.relations || []).map(x => x.url?.resource || '')).filter(u => /open\.spotify\.com\/album\/[A-Za-z0-9]{22}/.test(u)).map(u => u.match(/album\/([A-Za-z0-9]{22})/)[1]))];
    for (const sid of urls.slice(0, 4)) {
      const o = await oembed(sid);
      if (!o?.title) continue;
      const how = titles.map(t => titleMatch(t, o.title)).find(Boolean) || '';
      if (how) { row.url = 'https://open.spotify.com/album/' + sid; row.id = sid; row.title = o.title; row.how = how; row.thumb = o.thumbnail_url || ''; break; }
      else if (!row.title) row.title = '(不符) ' + o.title;
    }
    if (row.url) break;
  }
  if (row.url) { row.err = ''; hit++; }
  fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
  if (++n % 100 === 0) console.log(`${n}/${todo.length} hit ${hit}`);
}
console.log(`sp-mb done ${n} hit ${hit}`);

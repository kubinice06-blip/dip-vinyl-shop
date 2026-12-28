// 12-28：用 Apple 正式歌手名補 Spotify 歌手 ID（只看本機存過的專輯頁／歌手頁，不花 API 額度），抓公開歌手頁，再用正式盤名比「歌手頁＋所有專輯頁的更多專輯」。
// 輸出 sp-official-artists.jsonl（格式同 sp-official-pages.jsonl）；抓過的歌手頁有快取，可續跑。用法：node sp-official-artists.mjs [--fetch=N]
import fs from 'node:fs';
import { normalize, titleMatch } from '../spotify-fill-20261106/match.mjs';
import { spArtist } from './sp-page.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(D + f, 'utf8')), P = D + 'sp-pages/', MAX = +(process.argv.find(a => a.startsWith('--fetch='))?.split('=')[1] ?? 0);
const off = J('apple-official.json'), inv = new Map(J('inventory.json').map(r => [r.kvKey, r])), t0 = Date.now();
const ids = new Map(), pool = new Map(), have = new Set(); // 正規化歌手名 → ID 集合；歌手 ID → 專輯清單
const nameOf = new Map(), addN = (n, id) => { if (n && id && !nameOf.has(id)) nameOf.set(id, n); const k = normalize(n || ''); if (k && id) (ids.get(k) || ids.set(k, new Set()).get(k)).add(id); };
const addA = (id, x) => { if (id && x?.id && x.name) (pool.get(id) || pool.set(id, new Map()).get(id)).set(x.id, x); };
for (const f of fs.readdirSync(P)) { let p; try { p = JSON.parse(fs.readFileSync(P + f, 'utf8')); } catch { continue; }
  if (f.startsWith('artist-')) { have.add(p.id); addN(p.name, p.id); for (const x of p.items || []) addA(p.id, x); }
  else if (!p.gone) { for (const a of p.artists || []) { addN(a.name, a.id); addA(a.id, p); } for (const x of p.more || []) addA(x.artistId || p.artists?.[0]?.id, x); } }
for (const f of ['sp-artist-ids-all.json', 'sp-artists-linked.json', 'sp-artists-local.json']) { try { for (const [n, v] of Object.entries(J(f))) for (const x of [v].flat()) addN(n, typeof x === 'string' ? x : x?.id); } catch {} }
console.log('names', ids.size, 'artists with albums', pool.size, Math.round((Date.now() - t0) / 1000) + 's');
const bg = t => { const n = normalize(t || ''), m = new Map(); for (let i = 0; i < n.length - 1; i++) { const g = n.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
const nums = t => (String(t).match(/\d+/g) || []).join(','), sim = (a, b) => { if (nums(a) !== nums(b)) return 0; const A = bg(a), B = bg(b); let i = 0, n = 0; for (const [g, v] of A) { i += Math.min(v, B.get(g) || 0); n += v; } for (const v of B.values()) n += v; return n ? 2 * i / n : 0; };
const cards = []; let noId = 0; const need = new Map();
for (const [k, o] of Object.entries(off)) { const c = inv.get(k); if (!c || c.spotify === 'url') continue;
  const names = [c.artist, ...o.artists, ...o.artists.flatMap(a => a.split(/\s*(?:[&,、]|feat\.)\s*/))]; const s = new Set(names.flatMap(n => [...(ids.get(normalize(n)) || [])])); if (!s.size) { noId++; continue; }
  cards.push([k, c, o, s]); for (const id of s) if (!have.has(id)) need.set(id, (need.get(id) || 0) + 1); }
console.log('cards', cards.length, 'no artist id', noId, 'artist pages to fetch', need.size);
let n = 0; for (const [id] of [...need].sort((a, b) => b[1] - a[1])) { if (n >= MAX) break; const A = await spArtist(id).catch(() => null); n++; for (const x of A?.items || []) addA(id, x); }
const VA = '0LyfQWJT6nXafLPZqxe9Of'; // 群星（Various Artists）頁：盤名差一點就是別張合輯，不做 near 比對
const rows = []; for (const [k, c, o, s] of cards) { const hits = new Map();
  for (const id of s) for (const x of pool.get(id)?.values() || []) { const m = o.names.map(t => titleMatch(t, x.name)).find(Boolean); if (m && !hits.has(x.id)) hits.set(x.id, { m, id: x.id, name: x.name, year: x.year, type: x.type || '', artistId: id, by: nameOf.get(id) || '' }); }
  // 盤名差一點點（副標、標點、拼法）：字元 bigram Dice ≥0.6、卷號相同，標 near，一律送審
  if (!hits.size) for (const id of s) if (id !== VA) for (const x of pool.get(id)?.values() || []) { const d = Math.max(...[...o.names, c.album].map(t => sim(t, x.name))); if (d >= 0.6 && x.type !== 'SINGLE' && !hits.has(x.id)) hits.set(x.id, { m: 'near', sim: +d.toFixed(2), id: x.id, name: x.name, year: x.year, type: x.type || '', artistId: id, by: nameOf.get(id) || '' }); }
  // 同名盤可能有好幾個版本（舊編號、台灣不能播），前五個都交給 sp-apply 挑
  for (const h of [...hits.values()].sort((a, b) => (a.type === 'SINGLE') - (b.type === 'SINGLE') || (b.m === 'exact') - (a.m === 'exact') || (b.sim || 0) - (a.sim || 0) || Math.abs((a.year || 0) - (c.year || 0)) - Math.abs((b.year || 0) - (c.year || 0))).slice(0, 5)) rows.push({ kvKey: k, ...h }); }
fs.writeFileSync(D + 'sp-official-artists.jsonl', rows.map(r => JSON.stringify(r)).join('\n') + '\n');
const old = new Set(fs.readFileSync(D + 'sp-official-pages.jsonl', 'utf8').split('\n').filter(Boolean).map(l => { const r = JSON.parse(l); return r.kvKey + r.id; })); console.log('fetched', n, 'cards', new Set(rows.map(r => r.kvKey)).size, 'hits', rows.length, 'new vs sp-official-pages', rows.filter(r => !old.has(r.kvKey + r.id)).length);

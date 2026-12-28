// 12-28：拿 Apple 正式盤名／歌手到 Deezer 找同一個發行，取條碼（給 Spotify upc: 查）。免費，不花 Spotify 額度。
// 收的條件：盤名與正式盤名相同（或只差版本字樣），且曲數與 Apple 相同 → strong；只有盤名相同、曲數不同 → weak（之後一律人工審）。
// 可續跑，輸出 dz-official.jsonl。用法：node dz-official.mjs [--minutes=30]
import fs from 'node:fs';
import { normalize, titleMatch, nameVariants } from '../spotify-fill-20261106/match.mjs';
import { plausible } from './sp-upc-plausible.mjs';
const D = new URL('.', import.meta.url).pathname, OUT = D + 'dz-official.jsonl', END = Date.now() + 60000 * +(process.argv.find(a => a.startsWith('--minutes='))?.slice(10) || 30);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const aliases = JSON.parse(fs.readFileSync(D + '../../data/artist-romanization.json')).entries || {};
const off = JSON.parse(fs.readFileSync(D + 'apple-official.json')), inv = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json')).map(r => [r.kvKey, r]));
const done = new Set(fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(r => !r.err).map(r => r.kvKey) : []);
let next = 0, calls = 0; const gate = async () => { const t = Date.now(), at = Math.max(t, next); next = at + 125; if (at > t) await sleep(at - t); };
async function dz(p) { for (let i = 0; i < 5; i++) { await gate(); calls++; try { const r = await fetch('https://api.deezer.com/' + p, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw 0; const j = await r.json(); if (j?.error?.code === 4) throw 0; return j; } catch { await sleep(2500 * (i + 1)); } } return null; }
const todo = Object.keys(off).filter(k => inv.get(k)?.spotify !== 'url' && !done.has(k)); console.log('todo', todo.length);
let at = 0, n = 0, st = 0, wk = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (at < todo.length && Date.now() < END) {
  const k = todo[at++], o = off[k], c = inv.get(k), hits = new Map(); let err = false;
  const names = o.names, same = t => names.map(x => titleMatch(x, t)).find(Boolean) || '';
  const artOk = (x, extra = []) => [x, ...extra].filter(Boolean).some(y => [c.artist, ...o.artists].some(z => nameVariants(z, aliases).has(normalize(y)))) || names.some(t => [c.artist, ...o.artists].some(z => plausible({ artist: z, album: t }, { upc: '1', title: t, artist: x, contributors: extra }, aliases)));
  const qs = [...new Set([`${o.artists.at(-1)} ${names.at(-1)}`, `${o.artists[0]} ${names[0]}`, `${c.artist} ${names[0]}`, names.at(-1)])];
  for (const q of qs) { const j = await dz('search/album?limit=15&q=' + encodeURIComponent(q.slice(0, 180))); if (!j) { err = true; continue; }
    for (const a of j.data || []) { const m = same(a.title); if (m) hits.set(a.id, { a, s: (a.nb_tracks === o.n ? 4 : 0) + (m === 'exact' ? 2 : 1) + (artOk(a.artist?.name) ? 1 : 0) }); }
    if ([...hits.values()].some(h => h.s >= 6)) break; }
  const row = { kvKey: k, upcs: [] };
  for (const { a } of [...hits.values()].sort((x, y) => y.s - x.s).slice(0, 3)) { const d = await dz('album/' + a.id); if (!d) { err = true; continue; } if (!d.upc) continue;
    const cn = (d.contributors || []).map(x => x.name); if (!artOk(d.artist?.name, cn)) continue;
    row.upcs.push({ upc: d.upc, title: d.title, artist: d.artist?.name, who: cn.slice(0, 5), n: d.nb_tracks, date: d.release_date, label: d.label, strong: d.nb_tracks === o.n }); if (d.nb_tracks === o.n) break; }
  row.upcs.sort((x, y) => y.strong - x.strong); if (err && !row.upcs.length) row.err = 1;
  fs.appendFileSync(OUT, JSON.stringify(row) + '\n'); n++; if (row.upcs[0]?.strong) st++; else if (row.upcs.length) wk++; if (n % 100 === 0) console.log(n, 'strong', st, 'weak', wk, 'calls', calls);
} })); console.log('done', n, 'strong', st, 'weak', wk, 'calls', calls);

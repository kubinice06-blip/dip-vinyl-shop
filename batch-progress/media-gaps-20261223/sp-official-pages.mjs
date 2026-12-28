// 12-28：不連網。用 Apple 正式盤名重新比對已抓過的 Spotify 歌手頁（sp-pages/artist-*.json），找到的寫 sp-official-pages.jsonl。
import fs from 'node:fs';
import { normalize, titleMatch } from '../spotify-fill-20261106/match.mjs';
const D = new URL('.', import.meta.url).pathname, off = JSON.parse(fs.readFileSync(D + 'apple-official.json')), inv = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json')).map(r => [r.kvKey, r]));
const spa = JSON.parse(fs.readFileSync(D + 'sp-artists.json')), byName = new Map();
for (const [n, v] of Object.entries(spa)) if (v?.id) byName.set(normalize(n), v.id);
const pages = new Map(); const rd = id => { if (!pages.has(id)) { const f = D + 'sp-pages/artist-' + id + '.json'; pages.set(id, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null); } return pages.get(id); };
for (const f of fs.readdirSync(D + 'sp-pages')) if (f.startsWith('artist-')) { const p = rd(f.slice(7, -5)); if (p?.name && !byName.has(normalize(p.name))) byName.set(normalize(p.name), p.id); }
const rows = []; let noId = 0, nopage = 0;
for (const [k, o] of Object.entries(off)) { const c = inv.get(k); if (!c || c.spotify === 'url') continue;
  const ids = new Set([c.artist, ...o.artists, ...o.artists.flatMap(a => a.split(/\s*[&,]\s*/))].map(a => byName.get(normalize(a))).filter(Boolean)); if (!ids.size) { noId++; continue; }
  let best = null; for (const id of ids) { const p = rd(id); if (!p) { nopage++; continue; } for (const x of p.items || []) { const m = o.names.map(t => titleMatch(t, x.name)).find(Boolean); if (m && (!best || (m === 'exact' && best.m !== 'exact'))) best = { m, id: x.id, name: x.name, year: x.year, by: p.name }; } }
  if (best) rows.push({ kvKey: k, ...best }); }
fs.writeFileSync(D + 'sp-official-pages.jsonl', rows.map(r => JSON.stringify(r)).join('\n') + '\n'); console.log('hits', rows.length, 'no artist id', noId, 'page missing', nopage);

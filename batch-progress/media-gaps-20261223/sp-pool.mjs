// 12-28：本機存過的專輯頁／歌手頁／API 目錄合成一個候選池，給「連結接錯，要換哪張」查。用法：node sp-pool.mjs <清單檔：每行 歌手|盤名> → 印出每張卡現在接的、以及同歌手盤名相近的其他專輯
import fs from 'node:fs';
import { normalize } from '../spotify-fill-20261106/match.mjs';
const D = new URL('.', import.meta.url).pathname, P = D + 'sp-pages/', J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const pool = new Map(), byName = new Map(), addN = (n, id) => { const k = normalize(n || ''); if (k && id) (byName.get(k) || byName.set(k, new Set()).get(k)).add(id); };
const add = (id, x) => { if (id && x?.id && x.name) { const m = pool.get(id) || pool.set(id, new Map()).get(id), o = m.get(x.id); m.set(x.id, { id: x.id, name: x.name, year: x.year || +String(x.date || '').slice(0, 4), type: String(x.type || o?.type || '').toUpperCase(), n: x.n || o?.n }); } };
for (const f of fs.readdirSync(P)) { let p; try { p = J(P + f); } catch { continue; } if (f.startsWith('artist-')) { addN(p.name, p.id); for (const x of p.items || []) add(p.id, x); } else if (!p.gone) { for (const a of p.artists || []) { addN(a.name, a.id); add(a.id, { ...p, date: '' }); } for (const x of p.more || []) add(x.artistId || p.artists?.[0]?.id, x); } }
for (const f of fs.readdirSync(D + 'sp-listings')) for (const x of J(D + 'sp-listings/' + f).items || []) add(f.replace('.json', ''), x);
const inv = J(D + 'inventory.json'), am = J(D + '../../data/apple-audio-map-v1.json').entries, links = new Map(J(process.argv[3]));
const bg = t => { const n = normalize(t || '').replace(/\s/g, ''), s = new Set(); for (let i = 0; i < n.length - 1; i++) s.add(n.slice(i, i + 2)); return s; }, sim = (a, b) => { a = bg(a); b = bg(b); let i = 0; for (const x of a) if (b.has(x)) i++; return a.size && b.size ? Math.max(2 * i / (a.size + b.size), i / Math.min(a.size, b.size) * .8) : 0; };
for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean)) { const [a, b] = l.split('|'), c = inv.find(r => r.artist === a && r.album === b); if (!c) { console.log('??', l); continue; }
  const id = links.get(c.kvKey)?.match(/album\/([A-Za-z0-9]{22})/)?.[1], p = id && fs.existsSync(P + id + '.json') ? J(P + id + '.json') : null, e = am[c.mapKey] || {}, ids = new Set([...(p?.artists || []).map(x => x.id), ...[a, ...a.split(/\s*(?:&|,|\/| and )\s*/)].flatMap(n => [...(byName.get(normalize(n)) || [])])]);
  console.log(`\n# ${a}|${b}|${c.year} 現在 ${id} ${p?.name} ${p?.year} ${p?.type} ${p?.n}軌 ｜Apple ${e.status || '-'} ${e.collectionId || ''} ${e.collectionName || ''} ${e.previewTrackCount || ''}`);
  const h = new Map(); for (const i of ids) for (const x of pool.get(i)?.values() || []) { const s = sim(b, x.name); if (s >= .45 && x.id !== id) h.set(x.id, { ...x, s }); }
  for (const x of [...h.values()].sort((x, y) => y.s - x.s).slice(0, 7)) console.log('  ', x.id, x.name, x.year, x.type, x.n || '', x.s.toFixed(2)); }

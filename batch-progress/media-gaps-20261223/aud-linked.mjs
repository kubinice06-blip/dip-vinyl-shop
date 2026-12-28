// 12-28：全池已接的 Spotify 連結對照專輯頁快取（sp-pages/），列出：① 短（EP／單曲型、總長 25 分以下，且 Apple 那版曲數明顯較多或查無 Apple）② 歌手對不上 ③ 盤名對不上。只列清單，不改東西。
// 用法：node aud-linked.mjs <kv-links.json> <輸出.json>；已審過的（sp-verdicts.json 判 accept 且編號相同）標 ok
import fs from 'node:fs';
import { normalize, titleMatch, nameVariants } from '../spotify-fill-20261106/match.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(f)), [LINKS, OUT] = process.argv.slice(2);
const inv = new Map(J(D + 'inventory.json').map(c => [c.kvKey, c])), am = J(D + '../../data/apple-audio-map-v1.json').entries, V = J(D + 'sp-verdicts.json');
const aliases = J(D + '../../data/artist-romanization.json').entries || {};
const big = s => { const t = normalize(s).replace(/\s/g, ''), r = new Set(); for (let i = 0; i < t.length - 1; i++) r.add(t.slice(i, i + 2)); return r; };
const dice = (a, b) => { a = big(a); b = big(b); if (!a.size || !b.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n++; return 2 * n / (a.size + b.size); };
const out = { short: [], artist: [], title: [] };
for (const [k, u] of J(LINKS)) { const id = u.match(/album\/([A-Za-z0-9]{22})/)?.[1], f = D + 'sp-pages/' + id + '.json', c = inv.get(k); if (!id || !c || !fs.existsSync(f)) continue; const p = J(f); if (p.gone) continue;
  const v = V[k] || V['retro:' + k], ok = v?.verdict === 'accept' && (!v.id || v.id === id), e = am[c.mapKey], an = e?.status === 'matched' ? e.previewTrackCount : 0;
  const min = (p.tracksAll || []).reduce((s, t) => s + t.s, 0) / 60, row = { k, id, artist: c.artist, album: c.album, year: c.year, pn: p.name, pa: p.artists.map(a => a.name).join(' / '), py: p.year, type: p.type, n: p.n, min: Math.round(min), full: (p.tracksAll || []).length >= p.n, an, ok };
  if (row.full && min < 25 && p.type !== 'ALBUM' && (!an || p.n < an)) out.short.push(row);
  const names = [c.artist, ...c.artist.split(/\s*(?:&|,|\/| and | with | x |、)\s*/i)], va = new Set(names.flatMap(n => [...nameVariants(n, aliases)]));
  const ahit = p.artists.some(a => va.has(normalize(a.name)) || [...nameVariants(a.name, aliases)].some(x => va.has(x)) || names.some(n => dice(n, a.name) >= .6));
  if (!ahit && !c.composer) out.artist.push(row);
  if (!titleMatch(c.album, p.name) && !c.composer) { row.d = +dice(c.album, p.name).toFixed(2); out.title.push(row); } }
for (const k in out) console.log(k, out[k].length, '未審', out[k].filter(r => !r.ok).length); fs.writeFileSync(OUT, JSON.stringify(out));

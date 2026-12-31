// 12-31：拿簡介裡〈〉點名的歌，核對 pv-song 用的曲目表。點名的一首都不在曲目表裡的列出來人工看（曲目表可能抓到同名的別張）。用法：node pv-song-desccheck.mjs <desc.json（mapKey→簡介）>
import fs from 'node:fs'; import { normalize } from '../spotify-fill-20261106/match.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(f, 'utf8')), T = J(D + 'pv-song-tracks.json'), inv = new Map(J(D + 'inventory.json').map(r => [r.kvKey, r])), desc = J(process.argv[2]), E = J(D + '../../data/apple-audio-map-v1.json').entries; let n = 0, ok = 0, none = 0;
for (const l of J(D + 'pv-song-log.json')) { const c = inv.get(l.kvKey), e = c && E[c.mapKey]; if (!e || e.note !== 'same-recording' || e.status !== 'matched') continue; const d = desc[c.mapKey], x = typeof d === 'string' ? d : JSON.stringify(d || ''), S = [...new Set([...x.matchAll(/〈([^〉]+)〉/g)].map(m => m[1]))]; if (!S.length) { none++; continue; }
  const t = T[l.kvKey].tracks.map(t => normalize(t[0])).filter(Boolean), hit = S.filter(s => { const k = normalize(s); return k && t.some(q => q.includes(k) || (q.length >= 4 && k.includes(q))); }); if (hit.length) { ok++; continue; }
  n++; console.log(`${c.artist}《${c.album}》${c.year}｜點名 ${S.join('、')}｜曲目 ${T[l.kvKey].tracks.slice(0, 7).map(t => t[0]).join(' / ')}｜→ ${e.previewTrackName} / ${e.collectionName} / ${T[l.kvKey].src} ${T[l.kvKey].early || ''}`); }
console.log('點名的歌都不在', n, '有對到', ok, '簡介沒點名', none);

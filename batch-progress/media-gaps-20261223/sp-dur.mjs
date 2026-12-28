// 12-28：審稿用。把 sp-official-search.jsonl 搜到的專輯，逐軌秒數對 Apple 已配好的那張（iTunes lookup＋Spotify 公開頁，不吃 API 額度）。可續跑。
// 輸出 sp-dur.jsonl：same＝同位置差 2 秒內的軌數、any＝不管位置能在 Spotify 找到同秒數的 Apple 軌數。用法：node sp-dur.mjs [part] [parts]
import fs from 'node:fs'; import { spAlbum } from './sp-page.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(D + f, 'utf8')), OUT = D + 'sp-dur.jsonl';
const L = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const [part = 0, parts = 1] = process.argv.slice(2).map(Number), done = new Set(L(OUT).map(r => r.kvKey + (r.first || r.id))), off = J('apple-official.json');
const todo = [...new Map(L(D + 'sp-official-search.jsonl').filter(r => r.found && !done.has(r.kvKey + r.id)).map(r => [r.kvKey, r])).values()].filter((_, i) => i % parts === part);
for (let i = 0; i < todo.length; i += 8) { const g = todo.slice(i, i + 8), bySf = {}; for (const r of g) (bySf[off[r.kvKey].sf || 'US'] ||= []).push(off[r.kvKey].cid);
  const ap = {}; for (const [sf, ids] of Object.entries(bySf)) { const j = await fetch(`https://itunes.apple.com/lookup?country=${sf}&id=${ids.join(',')}&entity=song&limit=200`).then(r => r.json()).catch(() => null); if (!j) { console.log('apple fail', sf); continue; }
    for (const x of j.results) if (x.wrapperType === 'collection') (ap[x.collectionId] ||= { t: [] }).al = x; else if (x.collectionId) (ap[x.collectionId] ||= { t: [] }).t.push(x); await new Promise(r => setTimeout(r, 1500)); }
  for (const r of g) { const a = ap[off[r.kvKey].cid]; if (!a?.al) { console.log('no apple', r.kvKey); continue; }
    const A = a.t.map(x => Math.round(x.trackTimeMillis / 1000)), near = (x, y) => Math.abs(x - y) <= 2; let best = null; // 公開頁最多給前 30 軌
    for (const id of r.cands || [r.id]) { const p = await spAlbum(id, { needTracks: true, needAll: true }).catch(() => null); if (!p || p.gone) continue;
      const S = (p.tracksAll || []).map(t => t.s), pool = [...S]; let any = 0; for (const x of A) { const k = pool.findIndex(y => near(x, y)); if (k >= 0) { any++; pool.splice(k, 1); } }
      if (!best || any * 2 + (p.tw === true) > best.any * 2 + (best.p.tw === true)) best = { id, p, S, any }; if (p.tw === true && any >= Math.min(A.length, 30)) break; }
    if (!best) { console.log('no page', r.kvKey); continue; } const { p, S, any } = best;
    fs.appendFileSync(OUT, JSON.stringify({ kvKey: r.kvKey, id: best.id, first: r.id, card: `${r.artist} — ${r.album} (${r.year})`, ap: a.al.collectionName, apBy: a.al.artistName, apC: a.al.copyright, apN: A.length, sp: p.name, spBy: p.artists.map(x => x.name).join(', '), spY: p.year, spN: S.length, tw: p.tw, same: A.filter((x, k) => near(x, S[k] ?? -99)).length, any, A: A.slice(0, 12), S: S.slice(0, 12) }) + '\n'); } }
console.log('done', part, todo.length);

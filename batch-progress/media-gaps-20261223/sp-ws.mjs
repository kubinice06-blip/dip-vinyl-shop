// 12-25：收網路搜尋代理交的專輯 ID（ws-batches/ws-NNN.out）→ 抓專輯公開頁核對 → sp-ws.jsonl（自動收）＋ sp-ws-near.json（要人看）。
// 自動收：藝人對得上（ID 或名字變體）、titleMatch、台灣可播、不是短單曲、年份不早於卡片。how＝exact／edition（edition 會被 sp-apply 送審）。
// 每次整份重建，頁面有快取。用法：node sp-ws.mjs
import fs from 'node:fs';
import { spAlbum, spTrack } from './sp-page.mjs';
import { normalize, nameVariants, titleMatch, stripEdition } from '../spotify-fill-20261106/match.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(D + f, 'utf8'));
const inv = new Map(J('inventory.json').map(r => [r.kvKey, r])), index = J('ws-index.json'), ids = J('sp-artist-ids-all.json');
const aliases = J('../../data/artist-romanization.json').entries || {};
const rows = [], trk = [], bad = []; let nRows = 0;
for (const f of fs.readdirSync(D + 'ws-batches').filter(f => f.endsWith('.out')).sort()) {
  const legal = new Set(fs.readFileSync(D + 'ws-batches/' + f.replace('.out', '.tsv'), 'utf8').split('\n').filter(Boolean).map(l => +l.split('\t')[0]));
  for (const l of fs.readFileSync(D + 'ws-batches/' + f, 'utf8').split('\n')) {
    if (!l.trim()) continue; const m = l.match(/^(\d+)\s*(.*)$/); if (!m || !legal.has(+m[1])) { bad.push(f + ': ' + l); continue; } nRows++;
    for (const id of new Set((m[2].match(/(?:t:)?\b[A-Za-z0-9]{22}\b/g) || []))) (id.startsWith('t:') ? trk : rows).push({ key: index[+m[1]], id: id.replace('t:', '') }); // t:＝曲目頁 ID，反查所屬專輯
  }
}
const sim = (a, b) => { const g = s => { const o = new Set(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; }; const x = g(a), y = g(b); let n = 0; for (const k of x) if (y.has(k)) n++; return x.size + y.size ? 2 * n / (x.size + y.size) : 0; };
const pages = new Map(); let dn = 0;
const fetchPages = async () => { const uniq = [...new Set(rows.map(r => r.id))].filter(id => !pages.has(id));
await Promise.all(Array.from({ length: 4 }, async () => { while (uniq.length) { const id = uniq.pop(); pages.set(id, await spAlbum(id)); if (++dn % 100 === 0) console.log('pages', dn, 'left', uniq.length); } })); };
await fetchPages();
// 曲目頁 → 所屬專輯；只留盤名像卡片的（曲目常來自精選輯或別張）
// 已經有「藝人、盤名都對、台灣可播」專輯頁的卡不必再查曲目頁
{ const ok = new Set(rows.filter(r => { const c = inv.get(r.key), p = pages.get(r.id); return c && p && p.tw && titleMatch(c.album, p.name) && p.artists.some(a => [...nameVariants(a.name, aliases)].some(v => nameVariants(c.artist, aliases).has(v))); }).map(r => r.key));
  const need = trk.filter(r => !ok.has(r.key)); console.log(`tracks ${trk.length}, needed ${need.length}`);
  const tp = new Map(), u = [...new Set(need.map(r => r.id))]; await Promise.all(Array.from({ length: 4 }, async () => { while (u.length) { const id = u.pop(); tp.set(id, await spTrack(id)); } }));
  const seen = new Set(rows.map(r => r.key + r.id)); let n = 0;
  for (const r of need) { const c = inv.get(r.key), a = tp.get(r.id)?.album; if (!c || !a?.id || seen.has(r.key + a.id)) continue;
    if (!titleMatch(c.album, a.name) && sim(normalize(stripEdition(c.album)), normalize(stripEdition(a.name))) < 0.6) continue; seen.add(r.key + a.id); rows.push({ key: r.key, id: a.id }); n++; }
  console.log(`tracks ${trk.length} → new albums ${n}`); }
await fetchPages();
const good = new Map(), near = new Map(), why = {};
for (const { key, id } of rows) {
  const c = inv.get(key), p = pages.get(id); const no = w => { why[w] = (why[w] || 0) + 1; };
  if (!c) { no('no-card'); continue; } if (!p || p.gone) { no('gone'); continue; } if (p.tw === false) { no('not-in-TW'); continue; }
  const vars = nameVariants(c.artist, aliases), known = new Set((ids[c.artist] || []).map(x => x.id || x));
  const aOk = p.artists.some(a => known.has(a.id) || [...nameVariants(a.name, aliases)].some(v => vars.has(v)));
  const t = titleMatch(c.album, p.name), short = p.type === 'SINGLE' && p.n < 4, early = c.year && p.year && p.year < c.year - 1;
  const rec = { kvKey: key, artist: c.artist, album: c.album, year: c.year, found: true, id, name: p.name, date: String(p.year), n: p.n, img: p.img, how: t, via: 'web-search' };
  if (aOk && t && !short && !early) { (good.get(key) || good.set(key, []).get(key)).push(rec); no('ok-' + t); continue; }
  const a = normalize(stripEdition(c.album)), b = normalize(stripEdition(p.name)), s = Math.max(sim(a, b), a.length > 3 && (b.includes(a) || a.includes(b)) ? 0.8 : 0);
  if (short) { no('short-single'); continue; }
  if (!near.has(key)) near.set(key, []); near.get(key).push({ id, name: p.name, by: p.artists.map(x => x.name).join(', '), year: p.year, n: p.n, type: p.type, sim: +s.toFixed(2), flags: [aOk ? '' : 'artist?', t ? '' : 'title?', early ? 'early' : ''].filter(Boolean).join(',') }); no('near');
}
fs.writeFileSync(D + 'sp-ws.jsonl', [...good.values()].flat().map(r => JSON.stringify(r)).join('\n') + '\n');
const N = [...near].filter(([k]) => !good.has(k)).map(([k, L]) => ({ key: k, card: `${inv.get(k).artist} — ${inv.get(k).album} (${inv.get(k).year})`, cands: L.sort((a, b) => b.sim - a.sim) }));
fs.writeFileSync(D + 'sp-ws-near.json', JSON.stringify(N, null, 1));
console.log(`cards answered ${nRows}, candidates ${rows.length}, auto ${good.size}, near cards ${N.length}`, why); if (bad.length) console.log('bad lines', bad.length, bad.slice(0, 5));

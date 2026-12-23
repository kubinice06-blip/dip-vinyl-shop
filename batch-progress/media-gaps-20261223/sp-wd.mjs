// Spotify 缺口卡 × Wikidata P2205（專輯的 Spotify ID，wd/albums-*.tsv）：盤名＋演出者雙重比對 → 專輯公開頁驗證
// （盤名 titleMatch、藝人同名、年份不早於卡片一年以上、台灣可播、非單曲）。免 API 額度。輸出 sp-wd.jsonl（可續跑）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants, stripEdition } from '../spotify-fill-20261106/match.mjs';
import { spAlbum } from './sp-page.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'sp-wd.jsonl';
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const rejected = new Set(JSON.parse(fs.readFileSync(D + '../spotify-fill-20261106/rejected.json', 'utf8')).map(r => r.key));
const done = new Set();
if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) if (l.trim()) { try { done.add(JSON.parse(l).kvKey); } catch {} }
// 嚴格辨識（auto）給的別名：盤名＋Deezer／Apple 藝人名
const alias = new Map();
if (fs.existsSync(D + 'identify.jsonl')) for (const l of fs.readFileSync(D + 'identify.jsonl', 'utf8').split('\n')) {
  if (!l.trim()) continue; let r; try { r = JSON.parse(l); } catch { continue; }
  if (r.cls !== 'auto') continue;
  const dz = r.best?.dz || r.dz;
  alias.set(r.kvKey, { titles: [dz?.title, r.best?.collectionName].filter(Boolean), artists: [dz?.artist, r.best?.artistName].filter(Boolean) });
}
// Wikidata 索引
const items = new Map();
const unq = s => { const m = String(s || '').match(/^"(.*)"(@[\w-]+)?$/); return m ? m[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\') : ''; };
for (const f of fs.readdirSync(D + 'wd').filter(f => /^albums-.*\.tsv$/.test(f) || f === 'albums.tsv')) {
  const lines = fs.readFileSync(D + 'wd/' + f, 'utf8').split('\n');
  for (const line of lines.slice(1)) {
    const [a, s, l, pl] = line.split('\t'); if (!a || !s) continue;
    const q = a.replace(/[<>]/g, '').split('/').pop();
    if (!items.has(q)) items.set(q, { ids: new Set(), labels: new Set(), perf: new Set() });
    const it = items.get(q);
    const sid = unq(s); if (/^[A-Za-z0-9]{22}$/.test(sid)) it.ids.add(sid);
    const lab = unq(l); if (lab) it.labels.add(lab);
    const p = unq(pl); if (p) it.perf.add(normalize(p));
  }
}
const index = new Map();
const put = (k, q) => { if (!k) return; if (!index.has(k)) index.set(k, new Set()); index.get(k).add(q); };
for (const [q, it] of items) for (const lab of it.labels) { put(normalize(lab), q); put(normalize(stripEdition(lab)), q); }
console.log(`wikidata items ${items.size}, index keys ${index.size}`);

const todo = inv.filter(r => r.spotify !== 'url' && !rejected.has(r.kvKey) && !done.has(r.kvKey));
let n = 0, hit = 0, cand = 0;
for (const card of todo) {
  const al = alias.get(card.kvKey) || { titles: [], artists: [] };
  const titles = [card.album, ...al.titles];
  const vars = nameVariants(card.artist, aliases); for (const a of al.artists) vars.add(normalize(a));
  const qs = new Set();
  for (const t of titles) for (const k of [normalize(t), normalize(stripEdition(t))]) for (const q of index.get(k) || []) qs.add(q);
  const matched = [...qs].filter(q => { const it = items.get(q); return [...it.perf].some(p => vars.has(p)) && [...it.labels].some(lab => titles.some(t => titleMatch(t, lab))); });
  const row = { kvKey: card.kvKey, artist: card.artist, album: card.album, year: card.year, spotify: card.spotify, found: false, via: 'wikidata', items: matched.slice(0, 3) };
  if (matched.length) {
    cand++;
    const ids = [...new Set(matched.flatMap(q => [...items.get(q).ids]))].slice(0, 5);
    const checked = [];
    for (const id of ids) {
      const p = await spAlbum(id);
      if (!p || p.gone) { checked.push({ id, bad: 'gone' }); continue; }
      const how = titles.map(t => titleMatch(t, p.name)).find(Boolean) || '';
      const artistOk = p.artists.some(a => vars.has(normalize(a.name)));
      const why = [];
      if (!how) why.push('title');
      if (!artistOk) why.push('artist');
      if (card.year && p.year && p.year < card.year - 1) why.push(`early ${p.year}`);
      if (p.tw === false) why.push('not-in-TW');
      if (p.type === 'SINGLE' && p.n < 4) why.push('single');
      checked.push({ id, name: p.name, year: p.year, n: p.n, how, tw: p.tw, img: p.img, artists: p.artists.map(a => a.name), bad: why.join(',') });
    }
    const ok = checked.filter(c => !c.bad).sort((a, b) => (a.how === 'exact' ? 0 : 1) - (b.how === 'exact' ? 0 : 1) || Math.abs(a.year - card.year) - Math.abs(b.year - card.year));
    if (ok[0]) Object.assign(row, { found: true, id: ok[0].id, name: ok[0].name, date: String(ok[0].year), n: ok[0].n, img: ok[0].img, how: ok[0].how, spArtists: ok[0].artists });
    row.checked = checked;
    if (row.found) hit++;
  }
  fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
  if (++n % 500 === 0) console.log(`${n}/${todo.length} candidates ${cand} hit ${hit}`);
}
console.log(`sp-wd done ${n}, candidates ${cand}, hit ${hit}`);

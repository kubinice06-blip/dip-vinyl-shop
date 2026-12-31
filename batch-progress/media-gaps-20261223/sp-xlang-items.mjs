// 12-24：跨語言／異名配對出題——有藝人 ID、藝人頁已快取，但盤名規則對不上的缺口卡，和「這位藝人頁上還沒接給別張卡的專輯」並列，
// 交代理配對（只提案；配到的寫 sp-xlang.jsonl、how=xlang，一律再過審核）。
// 只出有機會的：盤名文字系統不同（漢字假名／韓文／西里爾／泰文… 對拉丁字母），或年份差 1 年內。
// 輸出 xl-batches/xl-NNN.json。已出過的卡記在 sp-xlang-asked.json，不重出。用法：node sp-xlang-items.mjs [--count] [--per=60]
import fs from 'node:fs';
import { normalize, titleMatch } from '../spotify-fill-20261106/match.mjs';
const D = new URL('.', import.meta.url).pathname;
const J = f => JSON.parse(fs.readFileSync(D + f, 'utf8'));
const COUNT = process.argv.includes('--count'), PER = +(process.argv.find(a => a.startsWith('--per='))?.split('=')[1] || 60);
const inv = J('inventory.json'), ids = J('sp-artist-ids-all.json');
const done = new Set(), used = new Set();
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f) || /^sp-(classical-)?manual(-\d+)?\.json$/.test(f))) for (const a of J(f)) { done.add(a.key || a); const m = String(a.url || a.spotifyUrl || a.id || '').match(/([A-Za-z0-9]{22})/); if (m) used.add(m[1]); }
for (const l of fs.readFileSync(D + 'sp-crawl.jsonl', 'utf8').split('\n')) if (l.trim()) { try { const r = JSON.parse(l); if (r.found) { done.add(r.kvKey); used.add(r.id); } } catch {} }
const asked = new Set(fs.existsSync(D + 'sp-xlang-asked.json') ? J('sp-xlang-asked.json') : []);
const script = s => /[぀-ヿ]/.test(s) ? 'J' : /[가-힯]/.test(s) ? 'K' : /[㐀-鿿]/.test(s) ? 'H' : /[Ѐ-ӿ]/.test(s) ? 'C' : /[Ͱ-Ͽ]/.test(s) ? 'G' : /[\u0530-\u10ff\u1200-\u137f\u1780-\u17ff]/.test(s) ? 'X' : 'L';
const titlesOf = new Map(); for (const r of inv) { if (!titlesOf.has(r.artist)) titlesOf.set(r.artist, []); titlesOf.get(r.artist).push(r); }
const pageOf = new Map();
const page = id => { if (!pageOf.has(id)) { const f = `${D}sp-pages/artist-${id}.json`; pageOf.set(id, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null); } return pageOf.get(id); };
const groups = []; let nCards = 0;
for (const [artist, cards] of titlesOf) {
  const gap = cards.filter(r => r.spotify !== 'url' && !done.has(r.kvKey) && !asked.has(r.kvKey)); if (!gap.length || !ids[artist]?.length) continue;
  const linked = cards.filter(r => !gap.includes(r));
  const pool = new Map(); for (const id of ids[artist]) for (const x of page(id)?.items || []) if (x.type !== 'SINGLE' || /J|K|H|C|X/.test(script(x.name))) pool.set(x.id, x);
  // 去掉已接的、已對到其他卡片盤名的；同名只留一筆
  const seen = new Set(); const sp = [...pool.values()].filter(x => !used.has(x.id) && !cards.some(c => titleMatch(c.album, x.name)) && !seen.has(normalize(x.name)) && seen.add(normalize(x.name)));
  if (!sp.length) continue;
  const g = gap.filter(c => sp.some(x => (script(c.album) !== script(x.name) && !(x.year && c.year && x.year < c.year - 1)) || (c.year && x.year && Math.abs(c.year - x.year) <= 1)));
  if (!g.length) continue;
  const S = sp.filter(x => g.some(c => (script(c.album) !== script(x.name) && !(x.year && c.year && x.year < c.year - 1)) || (c.year && x.year && Math.abs(c.year - x.year) <= 1)));
  groups.push({ artist, spotifyArtist: [...new Set(ids[artist].map(i => page(i)?.name).filter(Boolean))], cards: g.map(c => ({ k: c.kvKey, album: c.album, year: c.year })), otherCards: linked.slice(0, 12).map(c => c.album), spotify: S.slice(0, 24).map(x => ({ id: x.id, name: x.name, year: x.year, type: x.type })) });
  nCards += g.length;
}
const cross = groups.filter(g => g.cards.some(c => g.spotify.some(s => script(c.album) !== script(s.name))));
console.log(`groups ${groups.length} cards ${nCards}; cross-script groups ${cross.length} cards ${cross.reduce((a, g) => a + g.cards.length, 0)}`);
if (!COUNT) {
  fs.mkdirSync(D + 'xl-batches', { recursive: true });
  let b = [], n = 0, i = fs.readdirSync(D + 'xl-batches').length; const files = [];
  const flush = () => { if (!b.length) return; const f = `xl-batches/xl-${String(++i).padStart(3, '0')}.json`; fs.writeFileSync(D + f, JSON.stringify(b, null, 1)); files.push(f); b = []; n = 0; };
  for (const g of groups) { b.push(g); n += g.cards.length; if (n >= PER) flush(); } flush();
  for (const g of groups) for (const c of g.cards) asked.add(c.k);
  fs.writeFileSync(D + 'sp-xlang-asked.json', JSON.stringify([...asked]));
  console.log(files.length, 'files', files[0], files.at(-1));
}

// Spotify 缺口卡 × 藝人公開頁（免 API 額度）：已知藝人 ID（KV 既有連結的專輯頁、Wikidata 命中的專輯頁）→ 藝人頁的
// 熱門／專輯／合輯／單曲清單＋已抓專輯頁的「更多專輯」→ 盤名比對 → 專輯頁驗證（同 sp-wd 規則）。輸出 sp-crawl.jsonl（可續跑）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants } from '../spotify-fill-20261106/match.mjs';
import { spAlbum, spArtist } from './sp-page.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'sp-crawl.jsonl';
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const rejected = new Set(JSON.parse(fs.readFileSync(D + '../spotify-fill-20261106/rejected.json', 'utf8')).map(r => r.key));
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const resolved = new Set();
for (const f of ['sp-wd.jsonl', 'sp-albums.jsonl', 'sp-search.jsonl']) for (const r of readJsonl(f)) if (r.found) resolved.add(r.kvKey);
for (const r of readJsonl('sp-mb.jsonl')) if (r.url) resolved.add(r.kvKey);
for (const r of readJsonl('sp-lb.jsonl')) if (r.found) resolved.add(r.kvKey);
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) resolved.add(a.key);
// 12-23 10:35 UTC（漏洞稽核 sp-flow-crawl-done-stale）：舊版把「爬過」都算完成，沒找到的卡永遠不再比。但候選池
// （藝人頁＋已快取專輯頁的「更多專輯」）會隨其他卡的專輯頁進快取而變大——藝人頁被截斷的藝人（sp-artist-ids-trunc.json），
// 缺的那張常只出現在別張專輯頁的「更多專輯」裡。改成只有找到的才算完成；沒找到的每次用現在的池重比，
// 只驗先前沒驗過的 ID，有新驗證才 append 一列（讀取端都是「任何一列 found 就算找到」）。
const crawled = readJsonl('sp-crawl.jsonl');
const done = new Set(crawled.filter(r => r.found).map(r => r.kvKey));
const checkedBefore = new Map();
for (const r of crawled) { if (!checkedBefore.has(r.kvKey)) checkedBefore.set(r.kvKey, new Set()); for (const c of r.checked || []) if (c.id) checkedBefore.get(r.kvKey).add(c.id); }
const alias = new Map();
for (const r of readJsonl('identify.jsonl')) if (r.cls === 'auto') { const dz = r.best?.dz || r.dz; alias.set(r.kvKey, { titles: [dz?.title, r.best?.collectionName].filter(Boolean), artists: [dz?.artist, r.best?.artistName].filter(Boolean) }); }
// 藝人 ID 來源
const ids = new Map(); // card.artist → Set(artistId)
const add = (artist, id) => { if (!id) return; if (!ids.has(artist)) ids.set(artist, new Set()); ids.get(artist).add(id); };
const spa = fs.existsSync(D + 'sp-artists.json') ? JSON.parse(fs.readFileSync(D + 'sp-artists.json', 'utf8')) : {};
for (const [a, v] of Object.entries(spa)) if (v?.id) add(a, v.id);
// Wikidata P1902（sp-wd-artists.mjs）：名字對得上卡片藝人的實體所列的 Spotify 藝人 ID（同名異人靠盤名＋專輯頁驗證擋）
const wdA = fs.existsSync(D + 'sp-artists-wd.json') ? JSON.parse(fs.readFileSync(D + 'sp-artists-wd.json', 'utf8')) : {};
for (const [a, v] of Object.entries(wdA)) for (const id of v?.ids || []) add(a, id);
// MusicBrainz 藝人 url-rels（sp-mb-artists.mjs，12-23 10:53 UTC）：Wikidata 沒有 P1902 的藝人
const mbA = fs.existsSync(D + 'sp-artists-mb.json') ? JSON.parse(fs.readFileSync(D + 'sp-artists-mb.json', 'utf8')) : {};
for (const [a, v] of Object.entries(mbA)) for (const id of v?.ids || []) add(a, id);
// 12-24 網路搜尋找到、sp-web-artists.mjs 用公開頁驗證過的藝人 ID（中日文名 vs Spotify 英文名）；驗證過的 Spotify 名字也加進該卡的名字變體
const webA = fs.existsSync(D + 'sp-artists-web.json') ? JSON.parse(fs.readFileSync(D + 'sp-artists-web.json', 'utf8')) : {};
const webNames = new Map();
for (const [a, v] of Object.entries(webA)) for (const x of v?.ids || []) { add(a, x.id); if (!webNames.has(a)) webNames.set(a, new Set()); if (x.name) webNames.get(a).add(normalize(x.name)); }
// 12-24：已快取頁面裡找到的藝人 ID（sp-artists-local.mjs）；component＝團長／成員個人頁，命中標 +artist-component 交審核
const locA = fs.existsSync(D + 'sp-artists-local.json') ? JSON.parse(fs.readFileSync(D + 'sp-artists-local.json', 'utf8')) : {};
const compIds = new Map(); // card.artist → Set(團長／成員的藝人 ID)
for (const [a, v] of Object.entries(locA)) for (const x of v?.ids || []) {
  add(a, x.id);
  if (x.how === 'component') { if (!compIds.has(a)) compIds.set(a, new Set()); compIds.get(a).add(x.id); }
  else { if (!webNames.has(a)) webNames.set(a, new Set()); webNames.get(a).add(normalize(x.name)); }
}
// 12-26：試聽重選那批從已接連結的專輯頁收到的藝人 ID（sp-artists-linked.json）；命中仍要過藝人名＋盤名＋年份
const lnA = fs.existsSync(D + 'sp-artists-linked.json') ? JSON.parse(fs.readFileSync(D + 'sp-artists-linked.json', 'utf8')) : {};
for (const [a, l] of Object.entries(lnA)) for (const id of l) add(a, id);
for (const f of ['sp-wd.jsonl', 'sp-search.jsonl']) for (const r of readJsonl(f)) if (r.found) {
  const p = fs.existsSync(`${D}sp-pages/${r.id}.json`) ? JSON.parse(fs.readFileSync(`${D}sp-pages/${r.id}.json`, 'utf8')) : null;
  const vars = nameVariants(r.artist, aliases);
  for (const a of p?.artists || []) if (vars.has(normalize(a.name))) add(r.artist, a.id);
}
for (const r of readJsonl('sp-albums.jsonl')) if (r.artistId) add(r.artist, r.artistId);
// 本輪已寫進 KV 的連結（各波 sp-plan 中確實寫入的）：專輯頁上名字對得上卡片藝人的 Spotify 藝人 ID——
// 補上一張就能順著藝人頁找同藝人其他缺口專輯（12-23 第四輪：1,916 位新藝人、616 張缺口卡）
for (const f of fs.readdirSync(D).filter(f => /^sp-plan-w\d+\.json$/.test(f))) {
  const apf = `${D}sp-applied-${f.slice(8, -5)}.json`; if (!fs.existsSync(apf)) continue;
  const ap = new Set(JSON.parse(fs.readFileSync(apf, 'utf8')).map(x => x.key || x));
  for (const p of JSON.parse(fs.readFileSync(D + f, 'utf8'))) {
    if (!ap.has(p.key) || !p.artist) continue;
    const pg = fs.existsSync(`${D}sp-pages/${p.id}.json`) ? JSON.parse(fs.readFileSync(`${D}sp-pages/${p.id}.json`, 'utf8')) : null;
    const vars = nameVariants(p.artist, aliases);
    // 12-23（12:19 UTC 記）：中日文藝人在 Spotify 常用英文名（渡辺貞夫＝Sadao Watanabe、日野皓正＝Terumasa Hino），名字比對把本輪寫入卡的藝人 ID 擋掉了
    // （164 位藝人、303 張缺口卡）。專輯頁只有一位藝人時不比名字：這張專輯已經對過卡片（審核或 exact），那位就是卡片藝人。
    const arts = (pg?.artists || []).filter(a => a.id);
    if (arts.length === 1) add(p.artist, arts[0].id);
    else for (const a of arts) if (vars.has(normalize(a.name))) add(p.artist, a.id);
  }
}
// 12-23 下午：把藝人 → ID 對照存一份給 sp-nearmiss.mjs（近似盤名稽核）用，不影響本支流程
fs.writeFileSync(D + 'sp-artist-ids-all.json', JSON.stringify(Object.fromEntries([...ids].map(([a, s]) => [a, [...s]]))));
const todo = inv.filter(r => r.spotify !== 'url' && !rejected.has(r.kvKey) && !resolved.has(r.kvKey) && !done.has(r.kvKey) && ids.has(r.artist));
console.log(`artists with ids ${ids.size}, todo cards ${todo.length}`);
// 同藝人已抓的專輯頁「更多專輯」
const moreBy = new Map();
for (const f of fs.readdirSync(D + 'sp-pages').filter(f => !f.startsWith('artist-'))) {
  try { const p = JSON.parse(fs.readFileSync(D + 'sp-pages/' + f, 'utf8')); for (const a of p.artists || []) { if (!moreBy.has(a.id)) moreBy.set(a.id, []); moreBy.get(a.id).push(...(p.more || [])); } } catch {}
}
let n = 0, hit = 0;
for (const card of todo) {
  const al = alias.get(card.kvKey) || { titles: [], artists: [] };
  const titles = [card.album, ...al.titles];
  const vars = nameVariants(card.artist, aliases); for (const a of al.artists) vars.add(normalize(a));
  for (const nm of webNames.get(card.artist) || []) vars.add(nm);
  const pool = new Map();
  for (const aid of ids.get(card.artist)) {
    const A = await spArtist(aid);
    for (const x of [...(A?.items || []), ...(moreBy.get(aid) || [])]) if (x?.id && !pool.has(x.id)) pool.set(x.id, x);
  }
  const seenIds = checkedBefore.get(card.kvKey);
  const cands = [...pool.values()].map(x => ({ x, how: titles.map(t => titleMatch(t, x.name)).find(Boolean) || '' })).filter(c => c.how && !seenIds?.has(c.x.id))
    .sort((a, b) => (a.how === 'exact' ? 0 : 1) - (b.how === 'exact' ? 0 : 1) || Math.abs((a.x.year || 9999) - card.year) - Math.abs((b.x.year || 9999) - card.year));
  if (seenIds && !cands.length) continue; // 爬過、池裡沒有新的同名專輯：不重寫
  const row = { kvKey: card.kvKey, artist: card.artist, album: card.album, year: card.year, spotify: card.spotify, found: false, via: 'artist-page', pool: pool.size, checked: [] };
  for (const c of cands.slice(0, 3)) {
    const p = await spAlbum(c.x.id);
    if (!p || p.gone) { row.checked.push({ id: c.x.id, bad: 'gone' }); continue; }
    const why = [];
    const nameOk = p.artists.some(a => vars.has(normalize(a.name)));
    const viaComp = !nameOk && p.artists.some(a => compIds.get(card.artist)?.has(a.id));
    if (!nameOk && !viaComp) why.push('artist');
    if (card.year && p.year && p.year < card.year - 1) why.push('early ' + p.year);
    if (p.tw === false) why.push('not-in-TW');
    if (p.type === 'SINGLE' && p.n < 4) why.push('single');
    row.checked.push({ id: p.id, name: p.name, year: p.year, n: p.n, tw: p.tw, bad: why.join(',') });
    if (!why.length) { Object.assign(row, { found: true, id: p.id, name: p.name, date: String(p.year), n: p.n, img: p.img, how: viaComp ? c.how + '+artist-component' : c.how, spArtists: p.artists.map(a => a.name) }); break; }
  }
  fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
  n++; if (row.found) hit++;
  if (n % 200 === 0) console.log(`${n}/${todo.length} hit ${hit}`);
}
console.log(`sp-crawl done ${n} hit ${hit}`);

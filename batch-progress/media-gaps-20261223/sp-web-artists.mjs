// 12-24 店主：「你不是有方法可以靠外部方法搜尋嗎」——Spotify API 當天額度用完，改用網路搜尋（WebSearch，代理執行）
// 找「查不到 Spotify 藝人 ID」的藝人（多半是中日文名、Spotify 用英文名：浅川マキ＝Maki Asakawa），
// 結果在 sp-web-artists-*.jsonl（代理寫：artistIds／albumIds 只抄搜尋結果網址裡的 ID）。
// 這支逐一用 Spotify 公開頁驗證（免 API 額度）：
//   name   藝人頁名字在卡片藝人的名字變體裡（artist-romanization.json 別名）
//   album  藝人頁的專輯（含搜尋結果裡屬於這位藝人的專輯頁）盤名對上這位藝人某張缺口卡的盤名或 MB 原盤名
//   manual 主線人工判定（sp-web-artists-manual.json：{ 卡片藝人: [藝人ID, ...] }，理由寫 rulings）
// 通過的寫 sp-artists-web.json（sp-crawl.mjs 當作藝人 ID 來源，名字也加進比對用的名字變體）；
// 沒過的列在 sp-web-artists-unverified.json 給主線判斷。可重跑（頁面有快取）。用法：node sp-web-artists.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants } from '../spotify-fill-20261106/match.mjs';
import { spAlbum, spArtist } from './sp-page.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const mbrel = fs.existsSync(D + 'sp-mbrel.json') ? JSON.parse(fs.readFileSync(D + 'sp-mbrel.json', 'utf8')) : {};
const manual = fs.existsSync(D + 'sp-web-artists-manual.json') ? JSON.parse(fs.readFileSync(D + 'sp-web-artists-manual.json', 'utf8')) : {};
const rows = [];
for (const f of fs.readdirSync(D).filter(f => /^sp-web-artists-\d+\.jsonl$/.test(f)).sort())
  for (const l of fs.readFileSync(D + f, 'utf8').split('\n')) { if (!l.trim()) continue; try { rows.push(JSON.parse(l)); } catch {} }

const titlesOf = new Map(); // 卡片藝人 → 該藝人所有卡的盤名（＋MB 原盤名）
for (const r of inv) {
  if (!titlesOf.has(r.artist)) titlesOf.set(r.artist, new Set());
  titlesOf.get(r.artist).add(r.album);
  if (mbrel[r.kvKey]?.title) titlesOf.get(r.artist).add(mbrel[r.kvKey].title);
}
const out = {}, unverified = [];
let nArt = 0, nOk = 0;
for (const row of rows) {
  const vars = nameVariants(row.artist, aliases);
  const titles = [...(titlesOf.get(row.artist) || [])];
  const cand = new Map(); // artistId → { from }
  for (const x of row.artistIds || []) if (/^[A-Za-z0-9]{22}$/.test(x.id)) cand.set(x.id, { from: 'artist-url', title: x.title });
  const albumHits = new Map(); // artistId → [album names from search results]
  for (const x of row.albumIds || []) {
    if (!/^[A-Za-z0-9]{22}$/.test(x.id)) continue;
    const p = await spAlbum(x.id);
    if (!p || p.gone) continue;
    for (const a of p.artists || []) {
      if (!a.id) continue;
      if (!cand.has(a.id)) cand.set(a.id, { from: 'album-url', title: x.title });
      if (!albumHits.has(a.id)) albumHits.set(a.id, []);
      albumHits.get(a.id).push(p.name);
    }
  }
  nArt++;
  const ok = [], bad = [];
  for (const [id, c] of cand) {
    const A = await spArtist(id);
    if (!A || A.gone) { bad.push({ id, why: 'gone' }); continue; }
    const names = [...(A.items || []).map(x => x.name), ...(albumHits.get(id) || [])];
    const albumMatch = titles.map(t => names.find(n => titleMatch(t, n)) && [t, names.find(n => titleMatch(t, n))]).find(Boolean);
    const how = (manual[row.artist] || []).includes(id) ? 'manual' : vars.has(normalize(A.name)) ? 'name' : albumMatch ? 'album' : '';
    if (how) ok.push({ id, name: A.name, how, albumMatch: albumMatch || null, from: c.from });
    else bad.push({ id, name: A.name, from: c.from, title: c.title, sample: (A.items || []).slice(0, 4).map(x => `${x.name} (${x.year})`) });
  }
  if (ok.length) { out[row.artist] = { ids: ok, src: 'websearch' }; nOk++; }
  else unverified.push({ artist: row.artist, note: row.note || '', cards: titles.slice(0, 4), cands: bad });
}
fs.writeFileSync(D + 'sp-artists-web.json', JSON.stringify(out, null, 1));
fs.writeFileSync(D + 'sp-web-artists-unverified.json', JSON.stringify(unverified, null, 1));
console.log(`rows ${nArt}, verified ${nOk} (name ${Object.values(out).filter(v => v.ids.some(x => x.how === 'name')).length}, album-only ${Object.values(out).filter(v => v.ids.every(x => x.how === 'album')).length}, manual ${Object.values(out).filter(v => v.ids.some(x => x.how === 'manual')).length}), unverified ${unverified.length} (with candidates ${unverified.filter(u => u.cands.length).length})`);

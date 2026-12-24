// 配對代理的提案（sp-xlang-pairs-<批>.json：[{k,id,why}]）→ 逐一抓 Spotify 公開頁核可播／年份／類型／藝人，過的寫 sp-xlang.jsonl（how=xlang，一律交審核）。
// 用法：node sp-xlang-apply.mjs <journal.jsonl> <批名>　（journal＝workflow 的逐代理結果）
import fs from 'node:fs';
import { spAlbum } from './sp-page.mjs';
const D = new URL('.', import.meta.url).pathname;
const [jf, tag] = process.argv.slice(2);
const un = s => String(s).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const inv = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8')).map(r => [r.kvKey, r]));
const ids = JSON.parse(fs.readFileSync(D + 'sp-artist-ids-all.json', 'utf8'));
const legal = new Map(); for (const f of fs.readdirSync(D + 'xl-batches')) for (const g of JSON.parse(fs.readFileSync(D + 'xl-batches/' + f, 'utf8'))) for (const c of g.cards) legal.set(c.k, new Set(g.spotify.map(s => s.id)));
const pairs = fs.readFileSync(jf, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(x => x.type === 'result').flatMap(x => (typeof x.result === 'string' ? JSON.parse(x.result) : x.result)?.pairs || []).map(p => ({ k: un(p.k), id: p.id, why: un(p.why) }));
fs.writeFileSync(`${D}sp-xlang-pairs-${tag}.json`, JSON.stringify(pairs, null, 1));
const have = new Set(fs.readFileSync(D + 'sp-xlang.jsonl', 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).kvKey));
const st = { ok: 0, badKey: 0, dup: 0 }, bad = [];
for (const p of pairs) {
  const c = inv.get(p.k); if (!c || !legal.get(p.k)?.has(p.id)) { st.badKey++; bad.push([p.k, p.id, 'not in batch']); continue; }
  if (have.has(p.k)) { st.dup++; continue; } have.add(p.k);
  const a = await spAlbum(p.id); const why = [];
  if (!a || a.gone) why.push('gone'); else {
    if (a.tw === false) why.push('not-in-TW');
    if (a.type === 'SINGLE' && a.n < 4) why.push('single');
    if (c.year && a.year && a.year < c.year - 1) why.push('early ' + a.year);
    // 專輯頁署名不是這位藝人（古典多半只掛作曲家、合作盤掛別人）：候選本來就取自這位藝人自己的 Spotify 頁，仍放行，審核題會看到署名
  }
  if (why.length) { bad.push([p.k, a?.name, why.join(',')]); continue; }
  fs.appendFileSync(D + 'sp-xlang.jsonl', JSON.stringify({ kvKey: p.k, artist: c.artist, album: c.album, year: c.year, found: true, id: a.id, name: a.name, date: String(a.year), n: a.n, img: a.img, how: 'xlang', via: 'xlang-manual', why: p.why, spArtists: a.artists.map(x => x.name) }) + '\n'); st.ok++;
}
console.log(`pairs ${pairs.length}`, st); for (const b of bad) console.log('  ×', b.join(' | '));

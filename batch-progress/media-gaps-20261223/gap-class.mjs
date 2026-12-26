// 12-26：缺口卡分類（不連網），給 sp-search 排序、也讓店主知道哪些接不了。依序歸第一個符合的類：
//   applied    這幾波剛寫入
//   notTW      Spotify 有、台灣不能播　dead　舊編號已失效、找不到台灣可播的現行版
//   rejected   有候選、審過不是同一張
//   noArtist   不知道 Spotify 藝人 ID
//   truncated  藝人頁某一區滿 8 張被截斷，舊專輯可能沒列出來（還有機會）
//   fullList   藝人頁沒截斷，清單裡沒有這張（多半沒上架）
// searched＝用 API 逐張搜過。用法：node gap-class.mjs [--calib]　輸出 gap-class.json
import fs from 'node:fs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(D + f, 'utf8'));
const L = f => fs.readFileSync(D + f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const why = J('gap-why.json'), nt = new Set(why.notTW.map(x => x[0])), ids = J('sp-artist-ids-all.json'), V = J('sp-verdicts.json');
const waves = fs.readdirSync(D).filter(f => /^sp-skipped-w\d+\.json$/.test(f)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]);
const dead = new Set(J(waves.at(-1)).filter(x => /^dead-id|^page-gone/.test(x.why)).map(x => x.key));
const applied = new Set(); for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of J(f)) applied.add(a.key || a);
const S = new Map(L('sp-search.jsonl').filter(r => !r.err).map(r => [r.kvKey, r]));
const cache = new Map(); const page = id => { if (!cache.has(id)) { let p = null; try { p = J(`sp-pages/artist-${id}.json`); } catch {} cache.set(id, p); } return cache.get(id); };
const list = a => { const l = (ids[a] || []).map(page).filter(p => p && !p.gone); if (!l.length) return 'noArtist'; return l.some(p => { const s = {}; for (const i of p.items) s[i.sec] = (s[i.sec] || 0) + 1; return ['albums', 'compilations', 'singles'].some(k => (s[k] || 0) >= 8); }) ? 'truncated' : 'fullList'; };
if (process.argv.includes('--calib')) { const c = {}; for (const r of S.values()) { const k = list(r.artist); (c[k] ||= { n: 0, hit: 0 }).n++; if (r.found) c[k].hit++; } console.log('歷來搜尋命中', c); }
const out = {}, cls = {};
for (const r of J('inventory.json')) {
  if (r.spotify === 'url') continue; const k = r.kvKey;
  const c = applied.has(k) ? 'applied' : nt.has(k) ? 'notTW' : dead.has(k) ? 'dead' : V[k] && V[k].verdict !== 'accept' ? 'rejected' : list(r.artist);
  cls[k] = c; const q = c + (S.has(k) ? '+searched' : ''); out[q] = (out[q] || 0) + 1;
}
fs.writeFileSync(D + 'gap-class.json', JSON.stringify(cls)); console.log(out);

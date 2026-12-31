// Spotify 缺口卡的近似盤名稽核（12-23 下午）：藝人有 ID、藝人頁已快取，但盤名比對（titleMatch）沒放行的卡。
// 用字元 bigram 的 Dice 相似度找「其實是同一張、只是寫法不同」的候選（括號副標、Vol./No.、標點、拼法），
// 只列出、不寫 KV；要上線一律走 rv-items 的審核題。輸出 sp-nearmiss.json。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const resolved = new Set();
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f))) for (const a of JSON.parse(fs.readFileSync(D + f, 'utf8'))) resolved.add(a.key);
for (const r of readJsonl('sp-crawl.jsonl')) if (r.found) resolved.add(r.kvKey);
// 藝人 → ID：sp-crawl.mjs 每次執行時存的 sp-artist-ids-all.json（與爬蟲用同一份對照）
const idsAll = JSON.parse(fs.readFileSync(D + 'sp-artist-ids-all.json', 'utf8'));
const bigr = s => { const t = normalize(s).replace(/\s+/g, ''); const m = new Map(); for (let i = 0; i < t.length - 1; i++) { const g = t.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return [m, Math.max(0, t.length - 1)]; };
const dice = (a, b) => { const [A, na] = bigr(a), [B, nb] = bigr(b); if (!na || !nb) return normalize(a) === normalize(b) ? 1 : 0; let x = 0; for (const [g, c] of A) x += Math.min(c, B.get(g) || 0); return 2 * x / (na + nb); };
// 數字（卷號、續集、交響曲號）不同就是另一張：Vol. 1 vs Vol. 2、II vs 無、No. 5 vs No. 6、Water World 3。
// 年份（19xx／20xx）不算；羅馬數字與英文數字詞折成阿拉伯數字；「1／I／One」與「沒有數字」視為相容（第一卷常不標號）。
const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const nums = t => { const s = new Set(); for (const w of String(t).toLowerCase().replace(/[^0-9a-z\u00c0-\u024f]+/g, ' ').split(' ')) { if (!w) continue; if (/^\d+$/.test(w)) { const n = +w; if (!(n >= 1900 && n <= 2099)) s.add(n); } else if (ROMAN[w] && w !== 'i' && w !== 'v' && w !== 'x') s.add(ROMAN[w]); else if (WORDS[w]) s.add(WORDS[w]); }
  for (const m of String(t).matchAll(/(?:vol\.?|volume|pt\.?|part|no\.?|nos\.?)\s*(i{1,3}|iv|v|vi{0,3}|ix|x)\b/gi)) s.add(ROMAN[m[1].toLowerCase()]);
  return s; };
const sameNums = (a, b) => { const A = nums(a), B = nums(b); const key = S => [...S].sort((x, y) => x - y).join(','); if (key(A) === key(B)) return true; const one = S => S.size === 1 && S.has(1); return (one(A) && !B.size) || (one(B) && !A.size); };
// 已快取專輯頁的「More by」（藝人層級的 10 張熱門）也併進候選池，與 sp-crawl.mjs 同一份來源
const moreBy = new Map();
for (const f of fs.readdirSync(D + 'sp-pages').filter(f => !f.startsWith('artist-'))) {
  try { const p = JSON.parse(fs.readFileSync(D + 'sp-pages/' + f, 'utf8')); for (const a of p.artists || []) { if (!moreBy.has(a.id)) moreBy.set(a.id, []); moreBy.get(a.id).push(...(p.more || [])); } } catch {}
}
const MIN = +(process.env.MIN || 0.6);
const out = [];
let cards = 0, noPage = 0;
for (const c of inv) {
  if (c.spotify === 'url' || resolved.has(c.kvKey)) continue;
  const ids = idsAll[c.artist]; if (!ids?.length) continue;
  cards++;
  const pool = new Map();
  for (const id of ids) {
    const f = `${D}sp-pages/artist-${id}.json`; if (!fs.existsSync(f)) { noPage++; continue; }
    for (const it of JSON.parse(fs.readFileSync(f, 'utf8')).items || []) if (it.type !== 'SINGLE' || it.sec !== 'singles') pool.set(it.id, it);
  }
  for (const id of ids) for (const it of moreBy.get(id) || []) if (it?.id && !pool.has(it.id)) pool.set(it.id, it);
  // API 列過的完整目錄（sp-albums.mjs 的 sp-listings/<藝人ID>-album_compilation.json，12-24 起）：被截斷藝人的舊專輯只在這裡
  for (const id of ids) {
    const lf = `${D}sp-listings/${id}-album_compilation.json`; if (!fs.existsSync(lf)) continue;
    for (const it of JSON.parse(fs.readFileSync(lf, 'utf8')).items || []) if (it?.id && !pool.has(it.id)) pool.set(it.id, { id: it.id, name: it.name, year: +String(it.date || '').slice(0, 4) || 0, type: String(it.type || '').toUpperCase() });
  }
  const list = [];
  for (const it of pool.values()) {
    if (titleMatch(c.album, it.name)) continue; // 已被正規比對處理過（放行或另有理由跳過）
    if (!normalize(c.album).replace(/\s+/g, '') || !normalize(it.name).replace(/\s+/g, '')) continue; // 泰文、希伯來文等被正規化清空的盤名無從比
    if (!sameNums(c.album, it.name)) continue;
    if (it.type === 'SINGLE') continue;
    // 否決過的 (卡, ID) 由 rv-items 的 askable() 擋；這裡每張卡留前三名，第一名被否決後下一輪能問第二名
    const s = dice(c.album, it.name);
    if (s >= MIN) list.push({ sim: +s.toFixed(2), id: it.id, name: it.name, year: it.year, type: it.type });
  }
  list.sort((a, b) => b.sim - a.sim);
  if (list.length) out.push({ key: c.kvKey, card: `${c.artist} — ${c.album} (${c.year})`, ...list[0], cands: list.slice(0, 3) });
}
out.sort((a, b) => b.sim - a.sim);
fs.writeFileSync(D + 'sp-nearmiss.json', JSON.stringify(out, null, 1));
console.log(`cards with artist ids ${cards}, near-miss ≥${MIN}: ${out.length} (≥0.8 ${out.filter(x => x.sim >= 0.8).length})`);

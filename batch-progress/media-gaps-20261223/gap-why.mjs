// 12-26：把所有來源驗證過的候選彙整，說明缺口卡為什麼接不上（不連網）。
// notTW＝盤名、藝人、年份都對，只差台灣不能播；artistOnly＝台灣可播、只因專輯頁署名跟卡片不同被擋（列出來給主線判）。
// 用法：node gap-why.mjs [--list]　輸出 gap-why.json
import fs from 'node:fs';
import { titleMatch, normalize } from '../spotify-fill-20261106/match.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(D + f, 'utf8'));
const L = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const gap = new Map(J('inventory.json').filter(r => r.spotify !== 'url').map(r => [r.kvKey, r]));
const seen = new Map(); const add = (k, id) => { if (!gap.has(k) || !/^\w{22}$/.test(id || '')) return; if (!seen.has(k)) seen.set(k, new Set()); seen.get(k).add(id); };
for (const f of fs.readdirSync(D).filter(f => /^sp-(crawl|wd|mb|mbdump|albums|ws|lb|xlang|search)\.jsonl$/.test(f))) for (const r of L(f)) { add(r.kvKey, r.id); for (const c of r.checked || []) add(r.kvKey, c.id); for (const n of r.near || []) add(r.kvKey, String(n).match(/id=(\w{22})/)?.[1]); }
const last = fs.readdirSync(D).filter(f => /^sp-skipped-w\d+\.json$/.test(f)); for (const f of last) for (const x of J(f)) add(x.key, x.id);
const V = J('sp-verdicts.json'), page = id => { try { return JSON.parse(fs.readFileSync(`${D}sp-pages/${id}.json`, 'utf8')); } catch { return null; } };
const ids = J('sp-artist-ids-all.json'), notTW = [], artistOnly = [], dead = [];
for (const [k, S] of seen) {
  const c = gap.get(k); let nt = null, ao = null, dd = null;
  for (const id of S) {
    const p = page(id); if (!p || p.gone || !titleMatch(c.album, p.name || '')) continue;
    if (c.year && p.year && p.year < c.year - 1) continue;
    const same = (p.artists || []).some(a => normalize(a.name) === normalize(c.artist) || (ids[c.artist] || []).includes(a.id));
    if (p.markets === 0) { dd ||= p; continue; }
    if (p.tw === false) { if (same && (p.type !== 'SINGLE' || p.n >= 4)) nt ||= p; continue; }
    if (p.tw && !(p.type === 'SINGLE' && p.n < 4)) ao ||= p;
  }
  if (ao) artistOnly.push([c, ao]); else if (nt) notTW.push([c, nt]); else if (dd) dead.push([c, dd]);
}
fs.writeFileSync(D + 'gap-why.json', JSON.stringify({ gap: gap.size, notTW: notTW.map(([c, p]) => [c.kvKey, p.id]), playableUnapplied: artistOnly.map(([c, p]) => [c.kvKey, p.id]), dead: dead.map(([c, p]) => [c.kvKey, p.id]) }, null, 0));
console.log({ gap: gap.size, withCandidate: seen.size, notTW: notTW.length, playableUnapplied: artistOnly.length, dead: dead.length });
if (process.argv.includes('--list')) for (const [c, p] of artistOnly) console.log(`${c.artist} | ${c.album} | ${c.year} → ${(p.artists || []).map(a => a.name).join(', ')} | ${p.name} | ${p.year} n${p.n} ${p.id} :: ${V[c.kvKey]?.verdict || V['retro:' + c.kvKey]?.verdict || '-'} ${(V[c.kvKey]?.reason || V['retro:' + c.kvKey]?.reason || '').slice(0, 70)}`);

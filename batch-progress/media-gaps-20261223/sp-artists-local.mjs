// 12-24 12:22 UTC 起（店主「繼續把連結補齊」）：不上網，從已快取的 Spotify 頁面（sp-pages/）補藝人 ID，寫 sp-artists-local.json 給 sp-crawl。
//   exact      卡片藝人（含別名變體）就出現在某張已快取的專輯頁／藝人頁上
//   component  團名／合作名拆成團長、成員（Dexter Gordon Quartet → Dexter Gordon；A & B → A、B）——Spotify 常掛在個人名下。
//              這類命中 sp-crawl 標 how +artist-component，sp-apply 一律交審核。
// 可重跑。用法：node sp-artists-local.mjs
import fs from 'node:fs';
import { normalize, nameVariants } from '../spotify-fill-20261106/match.mjs';
const D = new URL('.', import.meta.url).pathname;
const J = f => JSON.parse(fs.readFileSync(D + f, 'utf8'));
const inv = J('inventory.json'), aliases = J('../../data/artist-romanization.json').entries || {}, ids = J('sp-artist-ids-all.json');
// sp-artist-ids-all.json 由 sp-crawl 寫出、含上一次本支的結果：先扣掉，重跑才不會把自己找到的當成「已有」
if (fs.existsSync(D + 'sp-artists-local.json')) for (const [a, v] of Object.entries(J('sp-artists-local.json'))) { const mine = new Set(v.ids.map(x => x.id)); if (ids[a]) ids[a] = ids[a].filter(id => !mine.has(id)); }
const done = new Set();
for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f) || /^sp-(classical-)?manual(-\d+)?\.json$/.test(f))) for (const a of J(f)) done.add(a.key || a);
const gap = inv.filter(r => r.spotify !== 'url' && !done.has(r.kvKey));
const seen = new Map(); // 正規化名字 → Map(id → Spotify 名字)
const add = (n, id) => { const k = normalize(n); if (!k || !id) return; if (!seen.has(k)) seen.set(k, new Map()); seen.get(k).set(id, n); };
for (const f of fs.readdirSync(D + 'sp-pages')) {
  let p; try { p = JSON.parse(fs.readFileSync(D + 'sp-pages/' + f, 'utf8')); } catch { continue; }
  if (f.startsWith('artist-')) { if (p.name) add(p.name, p.id); } else for (const a of p.artists || []) add(a.name, a.id);
}
const known = new Map([...seen].map(([k, m]) => [k, new Map(m)])); // 拆名用：再加上已知藝人 ID 對照
for (const [a, l] of Object.entries(ids)) for (const v of nameVariants(a, aliases)) if (v) for (const id of l) { if (!known.has(v)) known.set(v, new Map()); if (!known.get(v).has(id)) known.get(v).set(id, a); }
const find = (map, name) => [...nameVariants(name, aliases)].filter(Boolean).flatMap(v => [...(map.get(v) || new Map())]);
const GROUP = /\s*\b(new|original|modern jazz|jazz)?\s*(trio|quartet|quartette|quintet|sextet|septet|octet|nonet|orchestra|ensemble|group|big band|band|combo|all[- ]?stars?|unit|project|duo)\s*$/i;
const GROUPJ = /(トリオ|カルテット|クァルテット|クヮルテット|クインテット|クィンテット|セクステット|オーケストラ|グループ|楽団|バンド|オールスターズ|四重奏団?|三重奏団?)$/;
const split = a => [...new Set(a.replace(/[()（）]/g, ' , ').split(/\s*(?:&|,|;|\/|\+|と|×|、|\band\s+(?:his|her|the|their)\b|\b(?:and|with|feat\.?|featuring|meets|vs\.?|presents|og|und|et|y|e)\b)\s*/i)
  .flatMap(s => { const b = s.replace(/^(the|his|her)\s+/i, '').trim(); const c = b.replace(GROUP, '').replace(GROUPJ, '').replace(/['’]s$/, '').trim(); return [b, c]; }))]
  .filter(s => normalize(s).length > 3 && normalize(s) !== normalize(a) && !/^(his|her|the|their|friends?|orchestra|chorus|band|trio|quartet|various artists)$/i.test(s));
const out = {}; const st = { exact: [0, 0], component: [0, 0] };
const byA = new Map(); for (const r of gap) byA.set(r.artist, (byA.get(r.artist) || 0) + 1);
for (const [a, n] of byA) {
  const have = new Set(ids[a] || []), rec = [];
  if (!have.size) for (const [id, name] of find(seen, a)) if (!have.has(id)) { have.add(id); rec.push({ id, name, how: 'exact' }); }
  if (rec.length) { st.exact[0]++; st.exact[1] += n; }
  const comp = []; for (const s of split(a)) for (const [id, name] of find(known, s)) if (!have.has(id)) { have.add(id); comp.push({ id, name: s, how: 'component' }); }
  if (comp.length) { st.component[0]++; st.component[1] += n; }
  if (rec.length || comp.length) out[a] = { ids: [...rec, ...comp.slice(0, 8)], src: 'page-cache' };
}
fs.writeFileSync(D + 'sp-artists-local.json', JSON.stringify(out, null, 1));
console.log(`gap artists ${byA.size}; exact ${st.exact[0]} 位／${st.exact[1]} 張; component ${st.component[0]} 位／${st.component[1]} 張`);

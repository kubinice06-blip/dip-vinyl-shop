// 類型挑片（星圖版，dip-sky.js）的代表唱片：選單上點一下哪一格，就放那一格的其中一張。
//   來源：scripts/genre-reps-picks.json＝人挑的，{ "格的 id": ["藝人|專輯", …] }，排越前面越常被放到（第一張約兩成，前四張將近一半）。
//   輸出：data/genre-reps.json＝前台讀的，藝人與專輯換成卡的代號（跟星圖同一套 fnv，約四分之一大小）。reps＝代表唱片；
//         skip＝代表都放過以後，前台會換同一類的其他唱片接著放，分類有疑問的（batch-progress/genre-reps/proposals.json 的 wrong）先跳過，
//         一張唱片在某個第二層底下的細類全被標成有疑問，那個第二層也跳過；
//         「*」＝哪一格都不放：封面確定掛錯、還找不到對的（cover-mismatch.json）。只影響選單上放什麼，抽還是抽得到。
// 要換哪一張：改 picks 那份、跑一次這支，兩個檔一起提交。藝人、專輯照 seed_cards.json 的寫法一字不差。
//   node scripts/build-genre-reps.mjs            檢查並重寫 data/genre-reps.json
//   node scripts/build-genre-reps.mjs dist       部署時由 pages-build.sh 呼叫：照當天的卡池重做一份進 dist，
//                                                下架的、沒有試聽或封面的先拿掉（前台自己也會略過，一格全沒了就在那一類隨便挑）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] ? path.resolve(process.argv[2]) : ROOT;
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const codeOf = (a, b) => fnv(`${a || ''}|${b || ''}`.toLowerCase().replace(/\//g, '-').trim()).toString(36);

const picks = read('scripts/genre-reps-picks.json').reps, pool = new Map(read('seed_cards.json').map(r => [r[0] + '|' + r[1], codeOf(r[0], r[1])]));
// 部署時已經切好的小表：[封面, 試聽網址, …]；本機沒有就不檢查這一項
const T = new Map(), dir = path.join(OUT, 'tune/t');
if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (/^\d+\.json$/.test(f)) for (const [h, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))) T.set(h, v);

const cells = []; for (const g of read('genre-tree.json').genres) (function walk(n, up) { const id = up ? up + '/' + n.id : n.id; cells.push(id); for (const c of n.children || []) walk(c, id); })(g, '');
const reps = {}, gone = [], quiet = [], thin = [], stray = Object.keys(picks).filter(id => !cells.includes(id)); let n = 0;
for (const id of cells) {
  const L = [...new Set(picks[id] || [])].map(k => { const h = pool.get(k); if (!h) { gone.push(`${id}：${k}`); return null; } const t = T.get(h); if (T.size && !(t && t[0] && t[1])) { quiet.push(`${id}：${k}`); return null; } return h; }).filter(Boolean);
  if (L.length) reps[id] = L; n += L.length; if (L.length < 3) thin.push(`${id}（${L.length}）`);
}
const skip = {}, doubt = {}, bad = read('batch-progress/genre-reps/cover-mismatch.json').rows.filter(r => r.level === '錯' && r.result !== '換' && !/多半是卡片的片名寫錯/.test(r.result || '')).map(r => pool.get(r.artist + '|' + r.album)).filter(Boolean);
for (const [k, id] of read('batch-progress/genre-reps/proposals.json').wrong) { const h = pool.get(k); if (h && cells.includes(id) && !(reps[id] || []).includes(h)) (skip[id] ||= []).push(h); (doubt[k] ||= new Set()).add(id); }
const paths = read('card-subgenres.json'); for (const [k, W] of Object.entries(doubt)) {
  const h = pool.get(k), P = paths[k] || []; if (!h) continue;
  for (const up of new Set([...W].filter(id => id.split('/').length > 2).map(id => id.split('/').slice(0, 2).join('/')))) { const deep = P.filter(p => p.startsWith(up + '/')); if (deep.length && deep.every(p => W.has(p)) && cells.includes(up) && !(reps[up] || []).includes(h) && !(skip[up] || []).includes(h)) (skip[up] ||= []).push(h); }
}
if (bad.length) skip['*'] = bad;
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true }); fs.writeFileSync(path.join(OUT, 'data/genre-reps.json'), JSON.stringify({ v: 1, reps, skip }) + '\n');
console.log(`✓ 代表唱片：${Object.keys(reps).length}／${cells.length} 格、${n} 張次；接著放時跳過 ${Object.values(skip).flat().length} 張次`);
for (const [t, L] of [['卡池裡沒有（下架或改名），先拿掉', gone], ['沒有試聽或封面，先拿掉', quiet], ['少於三張的格', thin], ['分類裡沒有這一格', stray]]) if (L.length) console.log(`  ${t}：${L.length}　${L.slice(0, OUT === ROOT ? 99 : 6).join('、')}`);

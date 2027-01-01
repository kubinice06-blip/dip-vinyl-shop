// rulers.mjs — v7 量尺 T1–T10 一張表（dev/v7/SPEC.md §3；量具說明 dev/v7/build/NOTES.md）。
//
// 用法（在 repo 任何地方都可以跑；node ≥ 18）：
//
//   1. 吃 sim 的 JSON：
//        node game-lab/dev/v7/build/rulers.mjs <v7.json> [<另一份.json> …] [--base <現況.json>] [--wall <名字>=<json> …] [--t8] [--json <輸出.json>]
//      <v7.json>＝sim.mjs --json 的輸出，要有手型統計（每格的 v7h：--v7 有規則生效，或 --v7stats）。
//        可以給好幾份（例：策略分開跑）；同一個流程裡同名策略的格子，後面的蓋前面的。
//        需要的策略：v7readerH、v7safe、v7back、formula、novice（T1、T5、T6）；v7reader 有也會列。
//      --base <json>   現況對照（--v7 off 的 JSON；T5b「不高於現況 +5 點」、T2／T6 的對照列）。只給 --base、不給 <v7.json>＝只印現況表。
//      --wall 名字=json  T10 牆的回歸：拿掉一條牆跑出來的 JSON（例：--wall 沒有A3=out/no-a3.json）；可以給好幾個
//      --t8            順便跑 t8.sh（T8 那一列才有結果；不給＝那一列寫「另跑 t8.sh」）
//      --json <檔>     把算出來的數字也寫成 JSON（貼 TUNING.md 用）
//
//   2. 直接叫 sim 跑一份再印表：
//        node game-lab/dev/v7/build/rulers.mjs --run [--v7 all|a1,a2,…] [--n 200] [--cap 300] [--policies …] [--patch '<json>'] [--tag <名字>] [--out <資料夾>] [--base …] [--wall …] [--t8]
//      --patch＝原樣轉給 sim（deep-merge 進 content；S1b 調 C.v7 的數字用，例：--patch '{"v7":{"rest":{"n":1}}}'）；--tag＝輸出檔名的名字（沒給＝照 --v7）
//      等於先跑
//        node game-lab/sim.mjs --n <N> --cap <CAP> --mode runs --flows smart --policies v7readerH,v7reader,v7safe,v7back,formula,novice --v7 <…> --json <out>/v7-<規則>-n<N>.json
//      再照用法 1 印表。--v7 沒給＝照 content C.v7（一條都沒開時自動加 --v7stats，量到的是舊規則的手型）。
//      六支策略 n=200 要好幾分鐘（v7 開著更久）：請放背景跑、輸出寫檔。--out 預設系統暫存資料夾底下的 dip-v7-rulers（不放 repo）。
//      sim 自己的門檻沒過會 exit 1，這裡不看它的結束碼，只看 JSON 有沒有寫出來。
//
// 判定欄：
//   過／不過　　照規格的門檻（不過就是不過，不改尺）
//   記錄　　　　規格只要記錄、沒有門檻（T10）
//   待 S1　　　 這一列要的規則引擎還沒接上（sim 的 report.v7.impl 沒有它＝engine V7_IMPL），或缺那支策略的格子／缺 v7h／樣本是 0。
//               量得到數字的照樣印出來，並註明那是舊規則下的數字。
//
// 每一列怎麼算（v7h 的欄位見 sim.mjs 檔頭）：
//   T1  第 6–15 位同場勝率：v7readerH −「所有無腦解裡最好的」（v7safe、v7back、formula、novice 取最高）≥5 點。
//       同場＝v7h.same：在 v7readerH 那一格走到的每一場，把開打的局面拷貝給每支策略各打完一次（同一位客人、同一副牌、同一個種子）。沒有 v7readerH 的格子就用第一個有 v7h 的格子（表裡會註明）。
//   T2  平均手數 3.8–4.6／剋中幾下倒 2.5–2.9（他開場聲望 ÷ 你剋中一下平均扣多少；REVIEW-theory §4 的定義）／六手比聲望條結束 ≤15%。v7readerH 那一格、全部位數；細目列分段。
//   T3  第 6–15 位手型（v7readerH 那一格）：他只剩一色（色背 ≤1 色）≤15%；你只剩一色以下能打（那色出得了 ≥4 星的顏色 ≤1 種）≤20%；v7readerH 與 v7safe 出不一樣顏色的手 ≥25%。
//   T4  「有不會輸又最賺的顏色」的手＝讀真值的最佳出法（v7reader）落在不會被剋的顏色上；第 6–10 位、第 11–25 位各 ≤50%。
//   T4s 每一手有沒有一色穩賺（記錄；店主 12-10 試玩回饋七）：有「他出得了的顏色都剋不到」的顏色的手（v7h 的 safe）。蓋一張（C.v7.backs.hide 1）的一趟照玩家看得到的算
//       （亮著的色背＋蓋著那張可能的顏色），細目另列「全亮的話」（v7h.hide.safeT）、有一張蓋著的手佔幾成、蓋著那張可能是幾色。T4 主列在蓋一張的一趟也是照玩家看得到的算。
//   T5a 新手（novice 那一格）第 1–3 位死亡 8–15%。
//   T5b 新手走到第 10 位不高於現況 +5 點（要 --base）；深度中位 ≥5。
//   T6  整趟深度中位：v7readerH − v7safe ≥5 位（另列對 v7back、formula 的差，只供參考）。
//   T7  單件配件讓最佳出法改變的手（v7h.t7，預設策略 v7reader）：每一件（帶著它的手 ≥200）都要 ≥8%。
//   T8  全關＝與 main 逐位元相同（t8.sh）。
//   T9  上場五張裡「兩軸以上 ≥4 星」的張數，平均 ≤2（v7readerH 那一格、上場制那幾輪）。
//   T10 拿掉一條牆時 v7safe 與 v7readerH 的第 6–15 位同場勝率（--wall；記錄）。
//   T11（E3；深度）  v7readerH 整趟深度：中位落在第 30–42 位、走到第 50 位 ≤25%、走到第 100 位 ≤2%（要跑到 --cap ≥101 才判）；另列各策略深度中位。
//   T12（E3；買唱片還有沒有用）  v7readerH 那一格：上場那幾張與實際出的牌各是哪來的（開局牌／櫃檯買的／收音機／戰利品／其他），第 6–15 位、第 16–25 位各佔幾成；
//       一趟在櫃檯箱子買幾張、花多少。判定：第 16–25 位櫃檯買的佔上場 ≥10%，而且（有給 --off）買唱片次數 ≥ 現況的一半。
//       --off <json>＝現況那把尺（sim --v7 off --v7stats [--v7lite] 的 JSON；拿「會讀的」thoughtful 那一格，沒有就 v7readerH 那一格）
//   耐聽（S1b；SPEC §2 B2「到第 25 位上場五張同時聽膩 ≤2 張」）：v7readerH 那一格、上場制那幾輪每位第一場開打時，上場那幾張裡聽膩的張數；
//       判定＝第 6–25 位裡同時聽膩 ≥3 張的位數 ≤5%（95% 的位數守得住 ≤2 張）；另列第一次聽膩在第幾位（v7h.wear）。
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.resolve(HERE, '../../..');
const argv = process.argv.slice(2);
const FLAGS1 = ['base', 'json', 'v7', 'n', 'cap', 'policies', 'out', 'patch', 'tag', 'flow', 'i0', 'v7look', 'off'];   // 帶一個值的旗標
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] != null ? argv[i + 1] : d; };
const has = k => argv.includes('--' + k);
const walls = [], files = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--wall') { const v = argv[++i] || '', k = v.indexOf('='); if (k <= 0) { console.error('--wall 名字=json'); process.exit(2); } walls.push([v.slice(0, k), v.slice(k + 1)]); }
  else if (a.startsWith('--')) { if (FLAGS1.includes(a.slice(2))) i++; else if (!['run', 't8', 'help', 'lite'].includes(a.slice(2))) { console.error('不認得的旗標 ' + a + '（用法見檔頭）'); process.exit(2); } }
  else files.push(a);
}
if (has('help') || (!files.length && !has('run') && !opt('base', null))) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(has('help') ? 0 : 2);
}
const FLOW = opt('flow', 'smart');
const readJ = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.error('讀不到 JSON：' + f + '（' + e.message + '）'); process.exit(2); } };

// ---------------- --run：直接叫 sim ----------------
if (has('run')) {
  const n = +opt('n', 200), cap = opt('cap', null), v7 = opt('v7', null), pols = opt('policies', 'v7readerH,v7reader,v7safe,v7back,formula,novice');
  const out = opt('out', path.join(os.tmpdir(), 'dip-v7-rulers'));
  fs.mkdirSync(out, { recursive: true });
  const patch = opt('patch', null);
  const tag = (opt('tag', null) || v7 || 'content').replace(/[^a-z0-9]+/gi, '-'), jf = path.join(out, 'v7-' + tag + '-n' + n + (cap ? '-cap' + cap : '') + (opt('i0', null) ? '-i' + opt('i0') : '') + '.json');
  const E = (await import('module')).createRequire(import.meta.url)(path.join(LAB, 'engine.js')), C = (await import('module')).createRequire(import.meta.url)(path.join(LAB, 'content.js'));
  const eff = E.v7Of(C, { v7: v7 == null ? undefined : E.v7Parse(v7) });
  const args = [path.join(LAB, 'sim.mjs'), '--n', String(n), '--mode', 'runs', '--flows', FLOW, '--gate', FLOW, '--policies', pols, '--json', jf];
  if (cap) args.push('--cap', cap);
  if (patch) args.push('--patch', patch);
  if (v7 != null) args.push('--v7', v7);
  if (opt('i0', null)) args.push('--i0', opt('i0'));                       // E3：換一批種子（sim5-<i0>…）
  if (opt('v7look', null)) args.push('--v7look', opt('v7look'));           // E3：規劃休息的兩個係數
  if (has('lite')) args.push('--v7lite');                                  // E3：不跑對照策略（只量深度、T2、T9、耐聽、T11、T12）
  if (!eff) args.push('--v7stats');
  console.error('跑 sim：node ' + args.map(a => (/[ ,]/.test(a) && !a.startsWith('/') ? JSON.stringify(a) : a)).join(' '));
  try { fs.unlinkSync(jf); } catch (_) {}
  const t0 = Date.now(), r = spawnSync(process.execPath, args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  fs.writeFileSync(jf.replace(/\.json$/, '.txt'), (r.stdout || '') + (r.stderr || ''));
  if (!fs.existsSync(jf)) { console.error('sim 沒有寫出 JSON（輸出在 ' + jf.replace(/\.json$/, '.txt') + '）\n' + String(r.stderr || '').split('\n').slice(-8).join('\n')); process.exit(1); }
  console.error('sim 跑完（' + ((Date.now() - t0) / 1000).toFixed(0) + ' 秒）：' + jf);
  files.push(jf);
}

// ---------------- 讀檔、合併格子 ----------------
const reps = files.map(f => ({ f, j: readJ(f) }));
const cells = {};                                                          // 策略 → 格子（指定流程；後面的檔蓋前面的）
for (const { j } of reps) for (const [p, c] of Object.entries(((j.runs || {})[FLOW]) || {})) cells[p] = c;
const main = reps.length ? reps[reps.length - 1].j : null;
const BASE = opt('base', null) ? readJ(opt('base')) : null;
const bcell = p => (BASE && ((BASE.runs || {})[FLOW] || {})[p]) || null;
const RULES_ON = main && main.v7 ? main.v7.rules || [] : [], IMPL = main && main.v7 ? main.v7.impl || [] : [];
const LABEL = { thoughtful: '會讀的', novice: '新手', formula: '舊口訣', humanRead: '一般玩家', v7readerH: '看色背的（人做得到）', v7reader: '看色背的（讀真值）', v7safe: '只出不會被剋的', v7back: '新口訣' };
const NOBRAIN = ['v7safe', 'v7back', 'formula', 'novice'];
const B615 = ['6-10', '11-15'], B1125 = ['11-15', '16-25'];
const pc = (a, b) => (b > 0 ? 100 * a / b : null);
const f1 = x => (x == null || Number.isNaN(x) ? '—' : x.toFixed(1));
const f2 = x => (x == null || Number.isNaN(x) ? '—' : x.toFixed(2));
const P = x => (x == null || Number.isNaN(x) ? '—' : x.toFixed(1) + '%');
// 幾個位數段加總（數字、陣列、物件都加）
function add(a, b) {
  if (typeof b === 'number') return (a || 0) + b;
  if (Array.isArray(b)) return b.map((x, i) => add(a ? a[i] : undefined, x));
  if (b && typeof b === 'object') { const o = Object.assign({}, a || {}); for (const k of Object.keys(b)) o[k] = add(o[k], b[k]); return o; }
  return a !== undefined ? a : b;
}
const band = (cell, keys) => { const h = cell && cell.v7h; if (!h) return null; let acc; for (const k of keys || h.bands) if (h.by[k]) acc = add(acc, h.by[k]); return acc || null; };
// 主格子：v7readerH；沒有就第一個有 v7h 的
const PRIME = cells.v7readerH && cells.v7readerH.v7h ? 'v7readerH' : Object.keys(cells).find(p => cells[p].v7h) || null;
const prime = PRIME ? cells[PRIME] : null, primeNote = PRIME && PRIME !== 'v7readerH' ? '（沒有 v7readerH 的格子，用「' + (LABEL[PRIME] || PRIME) + '」那一格）' : '';
const need = (...ks) => ks.filter(k => !IMPL.includes(k));               // 這一列要的規則裡，引擎還沒接上的
const rows = [], detail = [], out = {};
const verdict = (missing, okv, extra) => (missing.length ? '待 S1（' + (RULES_ON.length ? '引擎還沒接上' : 'v7 沒開；要') + missing.join('、') + '）' : okv == null ? '待 S1（' + (extra || '量不到') + '）' : okv ? '過' : '不過');
const row = (id, what, got, gate, v) => rows.push([id, what, got, gate, v]);
const old = miss => (miss.length ? '〔舊規則下〕' : '');

// ---------------- T1 ----------------
{
  const miss = need('a1', 'a2'), S = prime ? band(prime, B615) : null, sm = S && S.same;
  const wr = p => (sm && sm[p] && sm[p].fights ? pc(sm[p].wins, sm[p].fights) : null);
  const me = wr('v7readerH'), nb = NOBRAIN.map(p => [p, wr(p)]).filter(x => x[1] != null).sort((a, b) => b[1] - a[1]);
  const diff = me != null && nb.length ? me - nb[0][1] : null;
  out.T1 = { cell: PRIME, fights: sm && sm.v7readerH ? sm.v7readerH.fights : 0, v7readerH: me, best: nb[0] || null, diff, all: sm ? Object.fromEntries(Object.keys(sm).map(p => [p, wr(p)])) : null };
  row('T1', '第 6–15 位同場勝率：看色背的 − 無腦解裡最好的', diff == null ? '—' : old(miss) + (diff >= 0 ? '+' : '') + f1(diff) + ' 點（' + P(me) + ' 對 ' + (LABEL[nb[0][0]] || nb[0][0]) + ' ' + P(nb[0][1]) + '）', '≥5 點',
    verdict(miss, diff == null ? null : diff >= 5 - 1e-9, '沒有同場對照（要有 v7h 的格子）'));
  if (sm) detail.push('T1 同場（' + (LABEL[PRIME] || PRIME) + '那一格走到的第 6–15 位，' + out.T1.fights + ' 場）' + primeNote + '：' + Object.keys(sm).map(p => (LABEL[p] || p) + ' ' + P(wr(p))).join('、'));
  const own = Object.keys(cells).filter(p => cells[p].v7h).map(p => { const b = band(cells[p], B615); return b && b.fights ? (LABEL[p] || p) + ' ' + P(pc(b.wins, b.fights)) + '（' + b.fights + ' 場）' : null; }).filter(Boolean);
  if (own.length) detail.push('T1 參考：各自那一趟走到第 6–15 位的勝率（不是同一批場次，弱的策略只有運氣好的趟走得到）：' + own.join('、'));
}
// ---------------- T2 ----------------
{
  const miss = need('b1'), A = prime ? band(prime) : null;
  const t2 = b => (b && b.fights ? { hands: b.fHands / b.fights, downs: b.cHit && b.cDmg ? (b.eHp / b.fights) / (b.cDmg / b.cHit) : null, bar: pc(b.bar, b.fights), koCounter: b.ko ? b.koCounter / b.ko : null, fights: b.fights } : null);
  const x = t2(A);
  out.T2 = { cell: PRIME, all: x, byBand: prime && prime.v7h ? Object.fromEntries(prime.v7h.bands.map(k => [k, t2(prime.v7h.by[k])])) : null };
  const okv = x ? x.hands >= 3.8 - 1e-9 && x.hands <= 4.6 + 1e-9 && x.downs != null && x.downs >= 2.5 - 1e-9 && x.downs <= 2.9 + 1e-9 && x.bar <= 15 + 1e-9 : null;
  row('T2', '平均手數／剋中幾下倒／六手比聲望條結束', x ? old(miss) + f2(x.hands) + ' 手／' + f2(x.downs) + ' 下／' + P(x.bar) : '—', '3.8–4.6／2.5–2.9／≤15%', verdict(miss, okv, '沒有 v7h'));
  if (out.T2.byBand) detail.push('T2 分段（' + (LABEL[PRIME] || PRIME) + '）' + primeNote + '：' + Object.entries(out.T2.byBand).filter(([, v]) => v).map(([k, v]) => '第 ' + k + ' 位 ' + f2(v.hands) + ' 手／' + f2(v.downs) + ' 下／' + P(v.bar) + '（打倒他的場實際剋中 ' + f2(v.koCounter) + ' 下；' + v.fights + ' 場）').join('；'));
  const bt = bcell('thoughtful'); if (bt) detail.push('T2 現況（--base 會讀的）：' + f2(bt.hands) + ' 手、比聲望條結束 ' + P(100 * bt.barShare));
}
// ---------------- T3 ----------------
{
  const miss = need('a1', 'a2', 'a3'), S = prime ? band(prime, B615) : null;
  const e1 = S && S.hands ? pc(S.eCol[0] + S.eCol[1], S.hands) : null, p1 = S && S.hands ? pc(S.pCol['4'][0] + S.pCol['4'][1], S.hands) : null;
  const dk = S && S.probe && S.probe.diff['v7readerH|v7safe'], df = dk && S.probe.n ? pc(dk.attr, S.probe.n) : null;
  out.T3 = { cell: PRIME, hands: S ? S.hands : 0, eOne: e1, pOne: p1, diff: df, eCol: S ? S.eCol : null, pCol4: S ? S.pCol['4'] : null };
  // E3：第 4 手起手上可出幾張（上場制那幾輪＝第 6–25 位；休息 2／3 手對照表用）
  { const S4 = prime ? band(prime, ['6-10', '11-15', '16-25']) : null;
    if (S4 && S4.hands4) { out.T3.hands4 = S4.hands4; out.T3.pCards4 = S4.pCards4.map(x => pc(x, S4.hands4)); out.T3.pCardsAll = S4.pCards.map(x => pc(x, S4.hands));
      detail.push('T3 參考：第 4 手起手上可出幾張（第 6–25 位，' + S4.hands4 + ' 手）' + primeNote + '：' + [0, 1, 2, 3, 4, 5, 6].map(k => k + ' 張 ' + P(out.T3.pCards4[k])).join('、') + '；平均 ' + f2(S4.pCards4.reduce((t, x, k) => t + x * k, 0) / S4.hands4) + ' 張'); } }
  const okv = e1 == null || p1 == null || df == null ? null : e1 <= 15 + 1e-9 && p1 <= 20 + 1e-9 && df >= 25 - 1e-9;
  row('T3', '第 6–15 位手型：他只剩一色／你只剩一色以下能打／看色背的與只出不會被剋的出不一樣', e1 == null ? '—' : old(miss) + P(e1) + '／' + P(p1) + '／' + P(df), '≤15%／≤20%／≥25%', verdict(miss, okv, '沒有 v7h'));
  if (S && S.hands) detail.push('T3 細目（第 6–15 位，' + S.hands + ' 手）' + primeNote + '：他手上 1／2／3 色 ' + [1, 2, 3].map(k => P(pc(S.eCol[k], S.hands))).join('／') + '；你能打（≥4 星）0／1／2／3 色 ' + S.pCol['4'].map(x => P(pc(x, S.hands))).join('／')
    + '；你這手可出 3／4／5 張 ' + [3, 4, 5].map(k => P(pc(S.pCards[k], S.hands))).join('／') + '；六支對照策略全部同色 ' + P(pc(S.probe.allSame, S.probe.n)));
}
// ---------------- T4 ----------------
{
  const miss = need('a1', 'a2'), a = prime ? band(prime, ['6-10']) : null, b = prime ? band(prime, B1125) : null;
  const t4 = S => (S && S.probe && S.probe.n ? pc(S.probe.inSafe.v7reader, S.probe.n) : null), x = t4(a), y = t4(b);
  out.T4 = { cell: PRIME, b610: x, b1125: y, safeWin4: [a, b].map(S => (S && S.hands ? pc(S.safeWin4, S.hands) : null)) };
  row('T4', '有不會輸又最賺的顏色的手：第 6–10 位／第 11–25 位', x == null && y == null ? '—' : old(miss) + P(x) + '／' + P(y), '各 ≤50%', verdict(miss, x == null || y == null ? null : x <= 50 + 1e-9 && y <= 50 + 1e-9, y == null ? '第 11–25 位沒有樣本' : '沒有 v7h'));
  if (a || b) detail.push('T4 參考' + primeNote + '：手上有「不會被剋、剋得到他、你又出得了 ≥4 星」的顏色的手：第 6–10 位 ' + P(out.T4.safeWin4[0]) + '、第 11–25 位 ' + P(out.T4.safeWin4[1]) + '（主列＝讀真值的最佳出法落在不會被剋的顏色上）');
  // 每一手有沒有一色穩賺（店主 12-10 試玩回饋七；TUNING §9）：有「他出得了的顏色都剋不到」的顏色的手。全亮＝照他手上三張算；蓋一張（v7h 有 hide）＝照玩家看得到的算
  //   （亮著的色背＋蓋著那張可能的顏色：公開牌單扣掉丟過的、亮著的，還剩哪幾色），另列同一批手「全亮的話」是多少、有一張蓋著的手佔幾成、蓋著那張可能是幾色
  { const sf = S => (S && S.hands ? pc(S.safe, S.hands) : null), hd = S => (S && S.hide && S.hide.hands ? S.hide : null), ha = hd(a), hb = hd(b);
    out.T4s = { cell: PRIME, hide: !!(ha || hb), safe: [sf(a), sf(b)], safeT: [ha ? pc(ha.safeT, ha.hands) : null, hb ? pc(hb.safeT, hb.hands) : null], hid: [ha ? pc(ha.hid, ha.hands) : null, hb ? pc(hb.hid, hb.hands) : null],
      col: [ha, hb].map(h => (h && h.hid ? h.col.map(x => pc(x, h.hid)) : null)), inSafeT: [a, b].map((S, i) => { const h = i ? hb : ha; return h && S.probe && S.probe.n ? pc(h.inSafeT.v7reader, S.probe.n) : null; }) };
    row('T4s', '每一手有沒有一色穩賺（有他出得了的顏色都剋不到的顏色）：第 6–10 位／第 11–25 位' + (out.T4s.hide ? '〔蓋一張：照玩家看得到的算〕' : ''), out.T4s.safe[0] == null && out.T4s.safe[1] == null ? '—' : old(miss) + P(out.T4s.safe[0]) + '／' + P(out.T4s.safe[1]), '記錄', a || b ? '記錄' : '待 S1（沒有 v7h）');
    if (out.T4s.hide) detail.push('T4s 蓋一張細目' + primeNote + '：同一批手如果三張全亮，有一色穩賺的手 第 6–10 位 ' + P(out.T4s.safeT[0]) + '、第 11–25 位 ' + P(out.T4s.safeT[1]) + '；讀真值的最佳出法落在「全亮的話不會被剋」的顏色上 ' + P(out.T4s.inSafeT[0]) + '／' + P(out.T4s.inSafeT[1])
      + '；有一張蓋著的手 ' + P(out.T4s.hid[0]) + '／' + P(out.T4s.hid[1]) + '；蓋著那張照公開牌單可能是 1／2／3 色：第 6–10 位 ' + (out.T4s.col[0] ? [1, 2, 3].map(k => P(out.T4s.col[0][k])).join('／') : '—') + '、第 11–25 位 ' + (out.T4s.col[1] ? [1, 2, 3].map(k => P(out.T4s.col[1][k])).join('／') : '—')); }
}
// ---------------- T5a／T5b ----------------
{
  const nv = cells.novice || null, bn = bcell('novice'), miss = IMPL.length ? [] : ['任何一條規則（這是現況的數字）'];
  const d13 = nv ? 100 * nv.die13 : null;
  out.T5a = { die13: d13, n: nv ? nv.n : 0 };
  row('T5a', '新手第 1–3 位死亡', nv ? old(miss) + P(d13) : '—', '8–15%', nv ? verdict(miss, d13 >= 8 - 1e-9 && d13 <= 15 + 1e-9) : '待 S1（沒有 novice 的格子）');
  const r10 = nv ? 100 * nv.reach[1] : null, b10 = bn ? 100 * bn.reach[1] : null, med = nv ? nv.median : null;
  out.T5b = { reach10: r10, base10: b10, median: med };
  row('T5b', '新手走到第 10 位／深度中位', nv ? old(miss) + P(r10) + (b10 != null ? '（現況 ' + P(b10) + '，' + (r10 - b10 >= 0 ? '+' : '') + f1(r10 - b10) + ' 點）' : '（沒給 --base）') + '／第 ' + med + ' 位' : '—', '不高於現況 +5 點／≥5',
    nv ? verdict(miss, b10 == null ? null : r10 <= b10 + 5 + 1e-9 && med >= 5, '沒給 --base，比不了現況') : '待 S1（沒有 novice 的格子）');
}
// ---------------- T6 ----------------
{
  const miss = need('a1', 'a2'), a = cells.v7readerH, b = cells.v7safe, d = a && b ? a.median - b.median : null;
  out.T6 = { v7readerH: a ? a.median : null, v7safe: b ? b.median : null, diff: d, others: Object.fromEntries(['v7back', 'formula', 'novice', 'v7reader'].filter(p => cells[p]).map(p => [p, cells[p].median])) };
  row('T6', '整趟深度中位：只出不會被剋的比看色背的淺', d == null ? '—' : old(miss) + d + ' 位（第 ' + a.median + ' 位 對 第 ' + b.median + ' 位）', '≥5 位', a && b ? verdict(miss, d >= 5) : '待 S1（要 v7readerH 與 v7safe 兩格）');
  const o = Object.keys(cells).map(p => (LABEL[p] || p) + ' 第 ' + cells[p].median + ' 位（到第 10／20／50 位 ' + [1, 2, 3].map(k => P(100 * cells[p].reach[k])).join('／') + '）');
  if (o.length) detail.push('T6 各策略深度中位：' + o.join('、'));
}
// ---------------- T7 ----------------
{
  const miss = need('c4'), T = prime && prime.v7h ? prime.v7h.t7 : null, MIN = 200;
  const list = T ? Object.entries(T.by).map(([id, v]) => ({ id, hands: v.hands, share: pc(v.changed, v.hands) })).sort((x, y) => y.share - x.share) : [];
  const big = list.filter(x => x.hands >= MIN), pass = big.filter(x => x.share >= 8 - 1e-9);
  out.T7 = { cell: PRIME, pol: T ? T.pol : null, any: T ? pc(T.any.changed, T.any.hands) : null, none: T ? pc(T.none.changed, T.none.hands) : null, by: list };
  row('T7', '單件配件讓最佳出法改變的手', big.length ? old(miss) + pass.length + '／' + big.length + ' 件 ≥8%（最高 ' + big[0].id + ' ' + P(big[0].share) + '、最低 ' + big[big.length - 1].id + ' ' + P(big[big.length - 1].share) + '）' : '—', '每件 ≥8%',
    verdict(miss, big.length ? pass.length === big.length : null, T ? '帶著配件的手不到 ' + MIN : '沒有 v7h'));
  if (list.length) detail.push('T7 細目（' + (LABEL[PRIME] || PRIME) + '那一格；最佳出法＝' + T.pol + '；帶著那件的手數）' + primeNote + '：' + list.map(x => x.id + ' ' + P(x.share) + '（' + x.hands + (x.hands < MIN ? '，樣本少不判' : '') + '）').join('、')
    + '；任一件 ' + P(out.T7.any) + '、全拿掉 ' + P(out.T7.none));
}
// ---------------- T8 ----------------
{
  let got = '另跑 bash game-lab/dev/v7/build/t8.sh', v = '另跑 t8.sh';
  if (has('t8')) { const r = spawnSync('bash', [path.join(HERE, 't8.sh')], { encoding: 'utf8' }); got = String(r.stdout || '').trim().split('\n').pop() || '（沒有輸出）'; v = r.status === 0 ? '過' : '不過'; out.T8 = { ok: r.status === 0, line: got }; }
  row('T8', '全關＝與 main 逐位元相同', got, '必過', v);
}
// ---------------- T9 ----------------
{
  const miss = need('a3', 'b3'), A = prime ? band(prime) : null, L = A && A.lu, avg = L && L.n ? L.two4 / L.n : null;
  out.T9 = { cell: PRIME, lineups: L ? L.n : 0, avg, hist: L ? L.hist : null, cards: L && L.n ? L.cards / L.n : null };
  row('T9', '上場五張裡兩軸以上 ≥4 星的張數（平均）', avg == null ? '—' : old(miss) + f2(avg) + ' 張（' + L.n + ' 位；上場平均 ' + f2(L.cards / L.n) + ' 張）', '≤2', verdict(miss, avg == null ? null : avg <= 2 + 1e-9, '這一格沒有走到上場制那幾輪'));
}
// ---------------- T10 ----------------
{
  const miss = need('a3', 'b2'), list = [];
  // 回 {safe, read, diff, fights}：v7readerH 那一格走到的第 6–15 位同場，v7safe 與 v7readerH 各自的勝率（S1b：兩支都列）
  const sv = j => { const c = ((j.runs || {})[FLOW]) || {}, p = c.v7readerH && c.v7readerH.v7h ? c.v7readerH : Object.values(c).find(x => x.v7h), S = p ? band(p, B615) : null, sm = S && S.same;
    const w = k => (sm && sm[k] && sm[k].fights ? pc(sm[k].wins, sm[k].fights) : null), a = w('v7safe'), b = w('v7readerH');
    return { safe: a, read: b, diff: a != null && b != null ? b - a : null, fights: sm && sm.v7readerH ? sm.v7readerH.fights : 0 }; };
  const here = cells.v7readerH || PRIME ? sv({ runs: { [FLOW]: cells } }) : null;
  for (const [name, f] of walls) list.push([name, sv(readJ(f))]);
  out.T10 = { all: here, walls: Object.fromEntries(list) };
  const show = x => (x ? '只出不會被剋的 ' + P(x.safe) + '／看色背的 ' + P(x.read) + '（差 ' + (x.diff == null ? '—' : (x.diff >= 0 ? '+' : '') + f1(x.diff)) + ' 點）' : '—');
  row('T10', '牆的回歸：拿掉一條牆時第 6–15 位同場勝率（只出不會被剋的／看色背的）', list.length ? old(miss) + list.map(([k, v]) => k + '：' + show(v)).join('；') + '；牆都在：' + show(here) : '—', '記錄', list.length ? (miss.length ? verdict(miss, null) : '記錄') : '待 S1（要另跑拿掉 a3、拿掉 b2 的 JSON，用 --wall 給）');
}
// ---------------- 耐聽 v7 版（S1b；SPEC §2 B2：目標到第 25 位上場五張同時聽膩 ≤2 張）----------------
{
  const miss = need('b2', 'b3'), S = prime ? band(prime, ['6-10', '11-15', '16-25']) : null, L = S && S.lu, W = prime && prime.v7h ? prime.v7h.wear : null;
  const ge3 = L && L.n && L.wHist ? pc(L.wHist.slice(3).reduce((s, x) => s + x, 0), L.n) : null, avg = L && L.n && L.wHist ? L.worn / L.n : null;
  const mx = L && L.wHist ? L.wHist.reduce((m, x, k) => (x > 0 ? k : m), 0) : null;
  out.wear = { cell: PRIME, first: W || null, lineups: L ? L.n : 0, avg, ge3, max: mx, hist: L ? L.wHist || null : null,
    byBand: prime && prime.v7h ? Object.fromEntries(['6-10', '11-15', '16-25', '26+'].map(k => { const l = prime.v7h.by[k] && prime.v7h.by[k].lu; return [k, l && l.n && l.wHist ? { n: l.n, avg: l.worn / l.n, ge3: pc(l.wHist.slice(3).reduce((s, x) => s + x, 0), l.n) } : null]; })) : null };
  row('耐聽', '第一次聽膩在第幾位（中位）／第 6–25 位上場五張同時聽膩（平均；≥3 張的位數）', avg == null ? '—' : old(miss) + '第 ' + (W && W.median != null ? W.median : '—') + ' 位／' + f2(avg) + ' 張；≥3 張 ' + P(ge3) + '（最多 ' + mx + ' 張）', '同時聽膩 ≤2 張（≥3 張的位數 ≤5%）',
    verdict(miss, ge3 == null ? null : ge3 <= 5 + 1e-9, '這一格沒有走到上場制那幾輪或 JSON 沒有 wHist'));
  if (out.wear.byBand) detail.push('耐聽分段（' + (LABEL[PRIME] || PRIME) + '）' + primeNote + '：' + Object.entries(out.wear.byBand).filter(([, v]) => v).map(([k, v]) => '第 ' + k + ' 位 平均 ' + f2(v.avg) + ' 張、≥3 張 ' + P(v.ge3) + '（' + v.n + ' 位）').join('；')
    + (W ? '；第一次聽膩：' + W.worn + '／' + W.runs + ' 趟有聽膩過，第 ' + W.p25 + '／' + W.median + '／' + W.p75 + ' 位（25／50／75 分位），到第 10 位以前 ' + P(pc(W.by10, W.runs)) + '、到第 25 位以前 ' + P(pc(W.by25, W.runs)) : ''));
}

// ---------------- T11 深度（E3）----------------
{
  const a = cells.v7readerH, capN = main ? main.CAP | 0 : 0;
  const med = a ? a.median : null, r50 = a ? 100 * a.reach[3] : null, r100 = a ? 100 * a.reach[4] : null;
  out.T11 = { median: med, reach50: r50, reach100: r100, cap: capN, others: Object.fromEntries(Object.keys(cells).map(p => [p, { median: cells[p].median, mean: cells[p].mean, reach: cells[p].reach }])) };
  const okv = a == null || capN < 101 ? null : med >= 30 && med <= 42 && r50 <= 25 + 1e-9 && r100 <= 2 + 1e-9;
  row('T11', '看色背的整趟深度：中位／走到第 50 位／走到第 100 位', a ? '第 ' + med + ' 位／' + P(r50) + '／' + P(r100) : '—', '第 30–42 位／≤25%／≤2%', a ? (okv == null ? '量不到（--cap ' + capN + ' 不到 101）' : okv ? '過' : '不過') : '待 S1（沒有 v7readerH 的格子）');
}
// ---------------- T12 買唱片還有沒有用（E3）----------------
{
  const SRCK = ['start', 'shop', 'radio', 'loot', 'other'], SRCN = { start: '開局牌', shop: '櫃檯買的', radio: '收音機', loot: '戰利品', other: '其他' };
  const OFFJ = opt('off', null) ? readJ(opt('off')) : null, offCells = OFFJ ? ((OFFJ.runs || {})[FLOW]) || {} : null;
  const offCell = offCells ? (offCells.thoughtful && offCells.thoughtful.v7h ? offCells.thoughtful : offCells.v7readerH && offCells.v7readerH.v7h ? offCells.v7readerH : Object.values(offCells).find(c => c.v7h)) || null : null;
  const offName = offCell ? Object.keys(offCells).find(k => offCells[k] === offCell) : null;
  const shareOf = o => { const t = o ? SRCK.reduce((s, k) => s + (o[k] || 0), 0) : 0; return t ? Object.fromEntries(SRCK.map(k => [k, 100 * (o[k] || 0) / t])) : null; };
  const t12 = cell => {
    if (!cell || !cell.v7h || !cell.v7h.by['1-5'] || !cell.v7h.by['1-5'].buy) return null;
    const runs = cell.v7h.wear ? cell.v7h.wear.runs : cell.n, B = ks => band(cell, ks), all = B(), a = B(B615), b = B(['16-25']), c = B(['26+']);
    const per = (S, k) => (S && S.posN ? S.buy[k] / S.posN : null);
    return { runs, lu615: shareOf(a && a.lu.src), lu1625: shareOf(b && b.lu.src), lu26: shareOf(c && c.lu.src), play615: shareOf(a && a.play), play1625: shareOf(b && b.play), play26: shareOf(c && c.play),
      shopPerRun: all.buy.shop / runs, spentPerRun: all.buy.shopSpent / runs, radioPerRun: all.buy.radio / runs, radioSpentPerRun: all.buy.radioSpent / runs, lootPerRun: all.buy.loot / runs, otherPerRun: all.buy.other / runs, soldPerRun: all.buy.sold / runs,
      shopPerPos: { '1-5': per(B(['1-5']), 'shop'), '6-15': per(a, 'shop'), '16-25': per(b, 'shop'), '26+': per(c, 'shop') }, median: cell.median };
  };
  const me = t12(prime), off = t12(offCell);
  out.T12 = { cell: PRIME, v7: me, off, offCell: offName };
  const sh = (x, k) => (x && x[k] ? P(x[k].shop) : '—');
  const okv = me && me.lu1625 ? me.lu1625.shop >= 10 - 1e-9 && (off ? me.shopPerRun >= off.shopPerRun / 2 - 1e-9 : true) : null;
  row('T12', '櫃檯買的唱片佔上場五張：第 6–15 位／第 16–25 位；一趟在櫃檯買幾張／花多少', me ? sh(me, 'lu615') + '／' + sh(me, 'lu1625') + '；' + f2(me.shopPerRun) + ' 張／$' + Math.round(me.spentPerRun) + (off ? '（現況 ' + f2(off.shopPerRun) + ' 張／$' + Math.round(off.spentPerRun) + '）' : '（沒給 --off）') : '—',
    '第 16–25 位 ≥10%；買的次數 ≥ 現況一半', me ? (okv == null ? '量不到（沒走到第 16–25 位）' : okv ? '過' : '不過') : '待（JSON 沒有來源統計；sim 要 E3 之後的版本）');
  const line = (name, x) => { if (!x) return null; const f = o => (o ? SRCK.map(k => SRCN[k] + ' ' + P(o[k])).join('、') : '—');
    return 'T12 ' + name + '（深度中位第 ' + x.median + ' 位、' + x.runs + ' 趟）：上場那幾張 第 6–15 位〔' + f(x.lu615) + '〕、第 16–25 位〔' + f(x.lu1625) + '〕、第 26 位起〔' + f(x.lu26) + '〕；實際出的牌 第 6–15 位〔' + f(x.play615) + '〕、第 16–25 位〔' + f(x.play1625) + '〕、第 26 位起〔' + f(x.play26) + '〕；一趟：櫃檯箱子買 ' + f2(x.shopPerRun) + ' 張（$' + Math.round(x.spentPerRun) + '）、收音機 ' + f2(x.radioPerRun) + ' 張（$' + Math.round(x.radioSpentPerRun) + '）、領獎拿 ' + f2(x.lootPerRun) + ' 張、其他 ' + f2(x.otherPerRun) + ' 張、賣掉 ' + f2(x.soldPerRun) + ' 張；每位在櫃檯買幾張 第 1–5／6–15／16–25／26 位起 ' + ['1-5', '6-15', '16-25', '26+'].map(k => f2(x.shopPerPos[k])).join('／'); };
  for (const l of [line((LABEL[PRIME] || PRIME || '') + ' v7', me), line('現況（--v7 off；' + (LABEL[offName] || offName || '') + '）', off)]) if (l) detail.push(l);
}

// ---------------- 印表 ----------------
const src = reps.map(r => path.basename(r.f) + '（n=' + r.j.N + '、最多第 ' + r.j.CAP + ' 位）').join('、') || '（沒有 v7 的 JSON）';
console.log('### v7 量尺（dev/v7/SPEC.md §3）\n');
console.log('來源：' + src + '；流程 ' + FLOW + (BASE ? '；現況對照 ' + path.basename(opt('base')) + '（n=' + BASE.N + '）' : '；沒給 --base'));
console.log('v7 生效的規則：' + (RULES_ON.length ? RULES_ON.join('、') : '沒有（舊規則' + (main && main.v7stats ? '，--v7stats 的手型' : '') + '）') + '；其中引擎已經接上：' + (IMPL.length ? IMPL.join('、') : '沒有'));
if (reps.length && !PRIME) console.log('注意：這份 JSON 沒有手型統計（v7h）。請用 --v7 開規則或加 --v7stats 重跑 sim。');
console.log('\n| 尺 | 內容 | 量到 | 門檻 | 判定 |\n|---|---|---|---|---|');
for (const r of rows) console.log('| ' + r.join(' | ') + ' |');
if (detail.length) console.log('\n' + detail.map(l => '- ' + l).join('\n'));
if (BASE) {
  console.log('\n現況（--base；' + FLOW + '）：\n\n| 策略 | 深度中位 | 平均 | 到第 5／10／20／50／100 位 | 第 1–3 位死亡 | 平均手數 | 比聲望條結束 | 每場勝率 |\n|---|---|---|---|---|---|---|---|');
  for (const [p, c] of Object.entries(((BASE.runs || {})[FLOW]) || {})) console.log('| ' + [LABEL[p] || p, c.median, f1(c.mean), c.reach.map(x => f1(100 * x)).join('／'), P(100 * c.die13), f2(c.hands), P(100 * c.barShare), P(100 * c.win)].join(' | ') + ' |');
  out.base = Object.fromEntries(Object.entries(((BASE.runs || {})[FLOW]) || {}).map(([p, c]) => [p, { median: c.median, mean: c.mean, reach: c.reach, die13: c.die13, hands: c.hands, barShare: c.barShare, win: c.win }]));
}
if (opt('json', null)) { fs.writeFileSync(opt('json'), JSON.stringify({ files: reps.map(r => r.f), flow: FLOW, rules: RULES_ON, impl: IMPL, prime: PRIME, rulers: out }, null, 1)); console.log('\n數字已寫 ' + opt('json')); }

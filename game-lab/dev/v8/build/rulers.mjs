// rulers.mjs — v8 量尺 W1–W6 一張表（dev/v8/SPEC.md §7；施工筆記 dev/v8/build/NOTES-E2.md；調整紀錄 dev/v8/build/TUNING.md）。
//
// 用法（在 repo 任何地方都可以跑；node ≥ 18）：
//
//   1. 吃 sim 的 JSON：
//        node game-lab/dev/v8/build/rulers.mjs --on <開.json>[,<開2.json>…] --off <關.json>[,<關2.json>…] [--reader v7readerH] [--json <輸出.json>]
//      <開.json>＝sim.mjs --json 的輸出（v8 開著＝每格有 v8x）；<關.json>＝同 n、同 cap、同種子、`--v8 off --v8stats` 的輸出（W2、W6 要關那一組的 v8x）。
//        逗號隔開的好幾份＝好幾批種子（--i0 0／200／400）或策略分開跑：同名策略的格子合併（次數相加；比例照趟數加權）。
//      --reader  判「會讀的」用哪一支（預設 v7readerH＝人做得到的那一支；其他讀牌策略另列參考）
//      --json    把算出來的數字也寫成 JSON
//
//   2. 直接叫 sim 跑，再印表：
//        node game-lab/dev/v8/build/rulers.mjs --run [--n 200] [--cap 300] [--batches 0,1,2] [--policies …] [--patch '<json>'] [--tag <名字>] [--out <資料夾>] [--jobs 4] [--offdir <資料夾>]
//      每一批種子、每一支策略、v8 開／關各跑一支 sim（--jobs 支同時跑）：
//        node game-lab/sim.mjs --n <N> --cap <CAP> --mode runs --flows smart --gate smart --policies <p> --v7lite [--i0 <批×N>] [--patch …] --json <out>/on-<p>-i<批>.json
//        node game-lab/sim.mjs …同上… --v8 off --v8stats --json <offdir>/off-<p>-i<批>.json
//      --batches 0,1,2＝第 0／1／2 批＝--i0 0／N／2N（sim 的 --i0 是趟號起點；照 dev/v7/build/TUNING.md 的先例，一批 N 趟不重疊）
//      --patch＝原樣轉給 v8 開的那一組（調 C.v8 的數字；v8 關的那一組不受 C.v8 影響，所以不帶）
//      --offdir＝關那一組放哪裡（預設 <out>/off）；檔案已經在就不重跑（調數字的那幾輪共用同一份「關」）
//      --v7lite：v7 手型統計不跑對照策略（每一趟的結果逐手相同，只是快；W1–W6 用不到 v7 的對照）
//      預設策略：v7readerH,v7reader,thoughtful,v7safe,v7back,formula,novice（SPEC §7「六支策略＋新手」）
//      輸出預設系統暫存資料夾底下的 dip-v8-rulers（不放 repo）。sim 自己的門檻沒過會 exit 1，這裡不看它的結束碼，只看 JSON 有沒有寫出來。
//
// 每一列怎麼算（v8x 的欄位見 sim.mjs 檔頭 v8 那段；「會讀的」＝--reader 那一格）：
//   W1  新手第 1–3 位陣亡率（die13）：開 ≥ 關 −1 點；會讀的走到第 10 位（reach[1]）：開 − 關 ≤ +8 點。兩條都過才過（硬門檻）
//   W2  會讀的第 1–15 位客人場「你打倒他、而且只剋中 ≤2 下」（v8x ko2÷fights）：開 − 關 ≤ +5 點；開的平均手數（hands÷fights）≥3.6
//   W3  會讀的第 1–15 位首戰勝率（pos 的 win1，照到過的趟數加權）或深度中位：開比關好（方向對就好）
//   W4  會讀的第 11 位首戰那一場牌堆裡帶籤平均 ≤2、第 16 位 ≤3（v8x tagLu；那一位是上場制＝上場五張）
//   W5  會讀的第 1–15 位「主打色相同、可出的有兩張以上、其中有籤」的手裡，拿掉籤之後出的那張不一樣的比例 ≥20%（v8x w5）；新手另列（應該是 0）
//   W6  會讀的第 10、15 位首戰開打前身上的錢：開比關少（v8x money）
//   另列：每趟委託／盲選／整新／戰利品帶籤（v8x run）、籤每場生效幾手（tagFx）、靠簽名翻面每場幾次（signFlip；舊 JSON 沒有＝—）
//         v8.3 T6（NOTES-E5）：委託那一箱像的 放了幾張／被買走幾張（run.stats.v8 askLike／askLikeBuy；ask.like 關或舊 JSON＝—）
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.resolve(HERE, '../../..');
const argv = process.argv.slice(2);
const FLAGS1 = ['on', 'off', 'reader', 'json', 'n', 'cap', 'batches', 'policies', 'patch', 'tag', 'out', 'jobs', 'offdir'];
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] != null ? argv[i + 1] : d; };
const has = k => argv.includes('--' + k);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith('--')) { console.error('不認得的參數 ' + a + '（用法見檔頭）'); process.exit(2); }
  if (FLAGS1.includes(a.slice(2))) i++; else if (!['run', 'help'].includes(a.slice(2))) { console.error('不認得的旗標 ' + a + '（用法見檔頭）'); process.exit(2); }
}
if (has('help') || (!has('run') && !(opt('on', null) && opt('off', null)))) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(has('help') ? 0 : 2);
}
const readJ = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.error('讀不到 JSON：' + f + '（' + e.message + '）'); process.exit(2); } };
const READER = opt('reader', 'v7readerH');
const LABEL = { thoughtful: '會讀的（讀真值）', novice: '新手', formula: '舊口訣', humanRead: '一般玩家', v7readerH: '看色背的（人做得到）', v7reader: '看色背的（讀真值）', v7safe: '只出不會被剋的', v7back: '新口訣' };
const READERS = ['v7readerH', 'v7reader', 'thoughtful', 'humanRead'];

// ---------------- --run：叫 sim ----------------
let ON_FILES = (opt('on', '') || '').split(',').filter(Boolean), OFF_FILES = (opt('off', '') || '').split(',').filter(Boolean);
if (has('run')) {
  const n = +opt('n', 200), cap = opt('cap', '300'), batches = opt('batches', '0,1,2').split(',').map(Number), pols = opt('policies', 'v7readerH,v7reader,thoughtful,v7safe,v7back,formula,novice').split(',');
  const out = opt('out', path.join(os.tmpdir(), 'dip-v8-rulers')), offdir = opt('offdir', path.join(out, 'off')), patch = opt('patch', null), tag = (opt('tag', null) || 'content').replace(/[^a-z0-9]+/gi, '-');
  fs.mkdirSync(path.join(out, tag), { recursive: true }); fs.mkdirSync(offdir, { recursive: true });
  const jobs = [];
  const base = (p, b) => ['--n', String(n), '--cap', String(cap), '--mode', 'runs', '--flows', 'smart', '--gate', 'smart', '--policies', p, '--v7lite'].concat(b ? ['--i0', String(b * n)] : []);
  for (const b of batches) for (const p of pols) {
    const fo = path.join(out, tag, 'on-' + p + '-i' + b + '.json'), ff = path.join(offdir, 'off-' + p + '-n' + n + '-cap' + cap + '-i' + b + '.json');
    ON_FILES.push(fo); OFF_FILES.push(ff);
    jobs.push({ f: fo, args: base(p, b).concat(patch ? ['--patch', patch] : [], ['--json', fo]) });
    if (!fs.existsSync(ff)) jobs.push({ f: ff, args: base(p, b).concat(['--v8', 'off', '--v8stats', '--json', ff]) });
  }
  const J = Math.max(1, +opt('jobs', 4)), t0 = Date.now();
  console.error('跑 ' + jobs.length + ' 支 sim（同時 ' + J + ' 支）→ ' + path.join(out, tag) + '；關那一組 ' + offdir);
  await new Promise(done => {
    let next = 0, live = 0;
    const kick = () => {
      while (live < J && next < jobs.length) {
        const j = jobs[next++]; live++;
        try { fs.unlinkSync(j.f); } catch (_) {}
        const log = fs.openSync(j.f.replace(/\.json$/, '.txt'), 'w');
        const c = spawn(process.execPath, [path.join(LAB, 'sim.mjs')].concat(j.args), { stdio: ['ignore', log, log] });
        c.on('exit', () => { fs.closeSync(log); live--; console.error((fs.existsSync(j.f) ? '  好了 ' : '  沒寫出 JSON ') + path.basename(j.f) + '（' + ((Date.now() - t0) / 1000).toFixed(0) + ' 秒）'); if (next >= jobs.length && !live) done(); else kick(); });
      }
    };
    if (!jobs.length) done(); else kick();
  });
  const miss = ON_FILES.concat(OFF_FILES).filter(f => !fs.existsSync(f));
  if (miss.length) { console.error('這幾份沒寫出來：\n' + miss.join('\n')); process.exit(1); }
}

// ---------------- 讀檔、合併格子（同名策略：次數相加、比例照趟數加權） ----------------
function add(a, b) {
  if (typeof b === 'number') return (a || 0) + b;
  if (Array.isArray(b)) return b.map((x, i) => add(a ? a[i] : undefined, x));
  if (b && typeof b === 'object') { const o = Object.assign({}, a || {}); for (const k of Object.keys(b)) o[k] = add(o[k], b[k]); return o; }
  return a !== undefined ? a : b;
}
function merge(files) {
  const M = {}, meta = { files: files.length, v8: null, cap: null, ns: [] };
  for (const f of files) {
    const j = readJ(f);
    if (j.v8) meta.v8 = j.v8;
    meta.cap = j.CAP;
    for (const [p, c] of Object.entries((j.runs || {}).smart || {})) {
      const m = M[p] || (M[p] = { n: 0, die13: 0, reach10: 0, medians: [], pos: {}, v8x: null, x8runs: 0 });
      m.n += c.n; m.die13 += (c.die13 || 0) * c.n; m.reach10 += (c.reach[1] || 0) * c.n; m.medians.push(c.median);
      for (const P of c.pos || []) { const q = m.pos[P.d] || (m.pos[P.d] = { reached: 0, w1: 0 }); q.reached += P.reached; q.w1 += (P.win1 || 0) * P.reached; }
      if (c.v8x) {
        const X = c.v8x, R = {}; for (const k of Object.keys(X.run || {})) R[k] = X.run[k] * c.n;
        m.v8x = add(m.v8x, { by: X.by, money: X.money, tagLu: X.tagLu, run: R }); m.x8runs += c.n;
      }
    }
  }
  return { M, meta };
}
const ON = merge(ON_FILES), OFF = merge(OFF_FILES);
const pc = (a, b) => (b > 0 ? 100 * a / b : null);
const f1 = x => (x == null || Number.isNaN(x) ? '—' : x.toFixed(1));
const f2 = x => (x == null || Number.isNaN(x) ? '—' : x.toFixed(2));
const P = x => (x == null || Number.isNaN(x) ? '—' : x.toFixed(1) + '%');
const sg = x => (x == null || Number.isNaN(x) ? '—' : (x >= 0 ? '+' : '') + x.toFixed(1));
const B115 = ['1-5', '6-10', '11-15'];
const bandSum = (m, keys) => { if (!m || !m.v8x) return null; let a; for (const k of keys) if (m.v8x.by[k]) a = add(a, m.v8x.by[k]); return a || null; };
const win115 = m => { let r = 0, w = 0; for (let d = 1; d <= 15; d++) if (m.pos[d]) { r += m.pos[d].reached; w += m.pos[d].w1; } return pc(w, r); };
const medOf = m => { let best = null; for (const d of Object.keys(m.pos).map(Number).sort((a, b) => a - b)) if (m.pos[d].reached >= m.n / 2) best = d; return best; };
const medAvg = m => m.medians.reduce((s, x) => s + x, 0) / Math.max(1, m.medians.length);
const pols = Object.keys(ON.M).filter(p => OFF.M[p]);
if (!ON.M[READER] || !OFF.M[READER]) { console.error('開／關兩邊都要有「' + READER + '」那一格（--reader）'); process.exit(2); }
const rows = [], out = { reader: READER, on: ON_FILES, off: OFF_FILES, n: { on: ON.M[READER].n, off: OFF.M[READER].n }, cap: ON.meta.cap, w: {}, by: {} };
const row = (id, what, got, gate, ok) => { rows.push([id, what, got, gate, ok == null ? '量不到' : ok ? '過' : '**不過**']); out.w[id] = ok; };

// 每支策略的數字
for (const p of pols) {
  const a = ON.M[p], b = OFF.M[p], A = bandSum(a, B115), Bo = bandSum(b, B115);
  const w5 = A && A.w5, w5a = A && A.w5any;
  out.by[p] = {
    n: a.n, die13: [pc(b.die13, b.n), pc(a.die13, a.n)], reach10: [pc(b.reach10, b.n), pc(a.reach10, a.n)],
    ko2: [Bo ? pc(Bo.ko2, Bo.fights) : null, A ? pc(A.ko2, A.fights) : null], hands: [Bo ? Bo.hands / Math.max(1, Bo.fights) : null, A ? A.hands / Math.max(1, A.fights) : null],
    win115: [win115(b), win115(a)], median: [medOf(b), medOf(a)], medAvg: [medAvg(b), medAvg(a)],
    tag11: a.v8x ? a.v8x.tagLu[11].sum / Math.max(1, a.v8x.tagLu[11].n) : null, tag16: a.v8x ? a.v8x.tagLu[16].sum / Math.max(1, a.v8x.tagLu[16].n) : null,
    lu11: a.v8x ? pc(a.v8x.tagLu[11].lu, a.v8x.tagLu[11].n) : null, lu16: a.v8x ? pc(a.v8x.tagLu[16].lu, a.v8x.tagLu[16].n) : null,
    w5: w5 ? pc(w5.changed, w5.hands) : null, w5n: w5 ? w5.hands : 0, w5to: w5 ? w5.to : null, w5any: w5a ? pc(w5a.changed, w5a.hands) : null,
    money10: [b.v8x ? b.v8x.money[10].sum / Math.max(1, b.v8x.money[10].n) : null, a.v8x ? a.v8x.money[10].sum / Math.max(1, a.v8x.money[10].n) : null],
    money15: [b.v8x ? b.v8x.money[15].sum / Math.max(1, b.v8x.money[15].n) : null, a.v8x ? a.v8x.money[15].sum / Math.max(1, a.v8x.money[15].n) : null],
    run: a.v8x ? Object.fromEntries(Object.entries(a.v8x.run).map(([k, v]) => [k, v / Math.max(1, a.x8runs)])) : null,
    tagFx: A ? { first: A.tagFx.first / Math.max(1, A.fights), mint: A.tagFx.mint / Math.max(1, A.fights), sign: A.tagFx.sign / Math.max(1, A.fights) } : null,
    signFlip: A && A.signFlip != null ? A.signFlip / Math.max(1, A.fights) : null,
  };
}
const R = out.by[READER], NV = out.by.novice, L = LABEL[READER] || READER;
// W1
{
  const dn = NV ? NV.die13[1] - NV.die13[0] : null, dr = R.reach10[1] - R.reach10[0];
  const ok1 = NV ? dn >= -1 : null, ok2 = dr <= 8;
  row('W1', '前期不能變簡單（硬門檻）：新手第 1–3 位陣亡 開 ≥ 關 −1 點；' + L + '走到第 10 位 開 − 關 ≤ +8 點',
    '新手 ' + (NV ? P(NV.die13[1]) + ' 對 ' + P(NV.die13[0]) + '（' + sg(dn) + '）' : '—') + '；' + L + ' ' + P(R.reach10[1]) + ' 對 ' + P(R.reach10[0]) + '（' + sg(dr) + '）',
    '≥ −1／≤ +8', ok1 == null ? null : ok1 && ok2);
}
// W2
{
  const d = R.ko2[1] - R.ko2[0];
  row('W2', '一場不能變更短：' + L + '第 1–15 位「剋中 ≤2 下就打倒他」的場 開 − 關 ≤ +5 點；開的平均手數 ≥3.6',
    P(R.ko2[1]) + ' 對 ' + P(R.ko2[0]) + '（' + sg(d) + '）；手數 ' + f2(R.hands[1]) + '（關 ' + f2(R.hands[0]) + '）', '≤ +5／≥3.6', d <= 5 && R.hands[1] >= 3.6);
}
// W3
{
  const dw = R.win115[1] - R.win115[0], dm = R.median[1] - R.median[0];
  row('W3', '有感：' + L + '第 1–15 位首戰勝率或深度中位，開比關好（方向對就好）',
    '勝率 ' + P(R.win115[1]) + ' 對 ' + P(R.win115[0]) + '（' + sg(dw) + '）；深度中位 ' + (R.median[1] ?? '—') + ' 對 ' + (R.median[0] ?? '—') + '（各批中位平均 ' + f1(R.medAvg[1]) + ' 對 ' + f1(R.medAvg[0]) + '）',
    '> 0', dw > 0 || dm > 0);
}
// W4
row('W4', '飽和：' + L + '第 11 位上場帶籤平均 ≤2、第 16 位 ≤3',
  f2(R.tag11) + '／' + f2(R.tag16) + '（上場制的場 ' + P(R.lu11) + '／' + P(R.lu16) + '）', '≤2／≤3', R.tag11 != null && R.tag11 <= 2 && R.tag16 <= 3);
// W5
row('W5', '籤改變出牌：' + L + '第 1–15 位「同色可出 ≥2 張、其中有籤」的手，拿掉籤出的那張不一樣',
  P(R.w5) + '（' + R.w5n + ' 手；改出首版 ' + (R.w5to ? R.w5to.first : 0) + '、近全新 ' + (R.w5to ? R.w5to.mint : 0) + '、簽名 ' + (R.w5to ? R.w5to.sign : 0) + '、沒籤的 ' + (R.w5to ? R.w5to.none : 0) + '）；新手 ' + (NV ? P(NV.w5) : '—'),
  '≥20%', R.w5 != null ? R.w5 >= 20 : null);
// W6
row('W6', '閒錢：' + L + '第 10、15 位開打前身上的錢 開比關少',
  '$' + Math.round(R.money10[1] ?? 0) + ' 對 $' + Math.round(R.money10[0] ?? 0) + '；$' + Math.round(R.money15[1] ?? 0) + ' 對 $' + Math.round(R.money15[0] ?? 0), '開 < 關',
  R.money10[0] != null && R.money10[1] < R.money10[0] && R.money15[1] < R.money15[0]);

// ---------------- 印表 ----------------
const lines = [];
lines.push('v8 量尺（dev/v8/SPEC.md §7）：開 ' + ON_FILES.length + ' 份、關 ' + OFF_FILES.length + ' 份；會讀的＝' + L + '；每支策略 n＝' + R.n + '（開）／' + out.n.off + '（關）；cap ' + out.cap);
lines.push('');
lines.push('| 尺 | 量什麼 | 量到（開 對 關） | 門檻 | 判定 |');
lines.push('|---|---|---|---|---|');
for (const r of rows) lines.push('| ' + r.join(' | ') + ' |');
lines.push('');
lines.push('各策略（開 對 關；第 1–15 位）：');
lines.push('');
lines.push('| 策略 | 第 1–3 位陣亡 | 到第 10 位 | 首戰勝率 1–15 | 深度中位 | 剋中 ≤2 下倒 | 手數 | 第 10／15 位的錢 | 第 11／16 位帶籤 | W5 同色／有籤就算 |');
lines.push('|---|---|---|---|---|---|---|---|---|---|');
for (const p of pols) {
  const x = out.by[p];
  lines.push('| ' + (LABEL[p] || p) + ' | ' + P(x.die13[1]) + ' 對 ' + P(x.die13[0]) + ' | ' + P(x.reach10[1]) + ' 對 ' + P(x.reach10[0]) + ' | ' + P(x.win115[1]) + ' 對 ' + P(x.win115[0]) +
    ' | ' + (x.median[1] ?? '—') + ' 對 ' + (x.median[0] ?? '—') + ' | ' + P(x.ko2[1]) + ' 對 ' + P(x.ko2[0]) + ' | ' + f2(x.hands[1]) + ' 對 ' + f2(x.hands[0]) +
    ' | $' + Math.round(x.money10[1] ?? 0) + '／' + Math.round(x.money15[1] ?? 0) + ' 對 $' + Math.round(x.money10[0] ?? 0) + '／' + Math.round(x.money15[0] ?? 0) +
    ' | ' + f2(x.tag11) + '／' + f2(x.tag16) + ' | ' + P(x.w5) + '／' + P(x.w5any) + ' |');
}
lines.push('');
lines.push('每趟（v8 開；整趟）：');
lines.push('');
lines.push('| 策略 | 委託 出／買到／交／留著／過期 | 像的 放／買走 | 盲選 包／花／帶籤 | 整新 | 戰利品列帶籤／拿了帶籤的 | 籤每場生效（第 1–15 位）首版／近全新／簽名 | 靠簽名翻面（每場） |');
lines.push('|---|---|---|---|---|---|---|---|');
for (const p of pols) {
  const r = out.by[p].run || {}, t = out.by[p].tagFx || {};
  lines.push('| ' + (LABEL[p] || p) + ' | ' + [r.ask, r.askGot, r.askDone, r.askKept, r.askGone].map(f2).join('／') + ' | ' + [r.askLike, r.askLikeBuy].map(f2).join('／') + ' | ' + f2(r.blind) + '／$' + Math.round(r.blindSpend || 0) + '／' + f2(r.blindTag) +
    ' | ' + f2(r.mint) + ' | ' + f2(r.rowTag) + '／' + f2(r.takeTag) + ' | ' + [t.first, t.mint, t.sign].map(f2).join('／') + ' | ' + (out.by[p].signFlip == null ? '—' : out.by[p].signFlip.toFixed(3)) + ' |');
}
console.log(lines.join('\n'));
out.table = lines.join('\n');
if (opt('json', null)) fs.writeFileSync(opt('json'), JSON.stringify(out, null, 1));

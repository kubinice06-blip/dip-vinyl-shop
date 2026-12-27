// game-lab/test/plant.test.mjs — v9 盆栽養成（dev/v9/SPEC.md §4）：純函式 plant-core.js＋店裡那一盆的畫法與熱點（shop-props.js、shop.js）。
//   node game-lab/test/plant.test.mjs        # 有失敗 exit 1
// 測：
//   帳（P1、P3、P4、P8）：預設值、讀檔檢查、澆水、打完一位（土濕才長、一位只算一次、每階要幾格 [1,1,2,5,5]、第一盆 13 位開完、澆 5 次）、
//     花苞一位一顆照那一位出最多的屬性上色（一樣多照經典、冷門、硬蕊）、開花的花色＝五顆裡最多的（一樣多取晚的）、還沒演的長大（pend）。
//   畫（P12）：沒有狀態＝原本的畫法（跟拿掉 id 的同一盆畫出來的指令逐筆相同）、算佔地不吃狀態、每一階的外框只長不縮且在 26×30 之內。
//   分株（P11）、提醒（P6）：五朵全開才分得了、搬去窗邊的五朵照原來的顏色、小盆回到小芽、「開過的花」那一色加一；除了分株以外階段只增不減；出水滴之後送走 1 位還沒澆＝該提醒。
//   窗邊那一大盆：沒有搬過＝原本的畫法；搬過＝多五朵、最上面那一朵比葉子高一列（外框要重量）。
//   熱點（P5、P10）：沒有狀態／沒有 tap＝照舊是遮擋物（hit.test 第 51、161 行那兩條照舊）；tap＝兩塊小的、slopLast（容錯那一圈讓給別人）、直接點中照算。
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.resolve(HERE, '..');
const K = require(path.join(LAB, 'plant-core.js'));
const CS = await import(pathToFileURL(path.join(LAB, 'tools/check-shops.mjs')).href);

let pass = 0, fail = 0; const fails = [];
function ok(cond, name, info) { if (cond) pass++; else { fail++; fails.push(name + (info !== undefined ? ' :: ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); } }
function eq(a, b, name) { const A = JSON.stringify(a), B = JSON.stringify(b); ok(A === B, name, A + ' !== ' + B); }
function section(name, fn) { const f0 = fail; try { fn(); } catch (e) { fail++; fails.push(name + ' threw: ' + (e.stack || e)); } console.log((fail === f0 ? 'ok  ' : 'FAIL') + ' ' + name); }

const CFG = { on: true, need: [1, 1, 2, 5, 5], water: 3, start: 1, unlockPos: 2, hintAfter: 1 };
const log = s => s.split('').map(a => ({ pAttr: a }));
let seq = 0;
const guest = (p, attrs, at) => K.tick(p, CFG, { at: at || 'r#' + (++seq), log: log(attrs || 'ccc'), open: true });

section('預設值與設定', () => {
  const d = K.def(CFG);
  eq([d.v, d.st, d.g, d.w, d.buds, d.col, d.at, d.pend, d.wn], [1, 1, 0, 0, [], null, '', null, 0], '預設：第 1 階、0 格、乾的、沒有花苞');
  eq([d.n, d.got, d.last, d.win, d.seen, d.hint], [0, { c: 0, o: 0, h: 0 }, null, [], 0, false], '預設：沒分株過、窗邊沒有花、沒提醒過');
  eq([K.cfgOf(null).hintAfter, K.cfgOf({ hintAfter: 0 }).hintAfter, K.cfgOf({ hintAfter: 3 }).hintAfter], [1, 1, 3], 'hintAfter：預設 1、壞的換預設');
  eq(K.cfgOf(null).need, [1, 1, 2, 5, 5], '沒給設定＝[1,1,2,5,5]');
  eq(K.cfgOf({ need: [1, 1, 3, 4, 9] }).need, [1, 1, 3, 5, 5], '花苞、花那兩階固定 5 格（畫法只有五個位置）');
  eq([K.cfgOf({ water: 0 }).water, K.cfgOf({ water: 9 }).water, K.cfgOf({ start: 7 }).start], [3, 5, 1], '壞的數字換預設、水最多 5');
  eq([0, 1, 2, 3, 4, 5].map(s => K.needOf(s, CFG)), [1, 1, 2, 5, 5, 0], '每一階要幾格（第 5 階＝0）');
});

section('讀檔檢查（fix）', () => {
  eq(K.fix(null, CFG), K.def(CFG), '沒有＝預設');
  eq(K.fix('x', CFG), K.def(CFG), '不是物件＝預設');
  eq(K.fix([1], CFG), K.def(CFG), '陣列＝預設');
  eq(K.fix({ st: 9 }, CFG), K.def(CFG), '階段超出範圍＝整塊換預設');
  eq(K.fix({ st: 'a' }, CFG), K.def(CFG), '階段不是數字＝整塊換預設');
  const f = K.fix({ st: 2, g: 9, w: 99, buds: ['o'], ear: { c: -1, o: 2.7, h: 'x' }, heard: 5, col: 'z', last: 'q', at: 12, wn: -3, hint: 1, said: true, pend: { st: 5, g: 0 } }, CFG);
  eq([f.st, f.g, f.w, f.buds, f.ear, f.heard, f.col, f.last, f.at, f.wn, f.hint, f.said, f.pend], [2, 1, 5, [], { c: 0, o: 2, h: 0 }, 5, null, null, '', 0, false, true, null],
    'g 夾在這一階要的格數之內、w 夾 0–5、計數非負整數、花色只准三個屬性、還沒到花苞階段不留 buds、pend 不合理就丟');
  eq(K.fix({ st: 3, g: 3, buds: ['o', 'x', 'h'] }, CFG).buds, ['o', 'h', 'c'], '第 3 階：buds 補到 g 顆（壞的丟掉、缺的補經典）');
  eq(K.fix({ st: 3, g: 1, buds: ['o', 'h', 'c'] }, CFG).buds, ['o'], '第 3 階：buds 多了就切到 g 顆');
  eq(K.fix({ st: 4, g: 2, buds: ['o'] }, CFG).buds.length, 5, '第 4 階：五顆');
  const b = K.fix({ st: 5, g: 3, buds: ['o', 'o', 'h', 'h', 'c'], col: null, w: 2 }, CFG);
  eq([b.g, b.col], [0, 'h'], '第 5 階：g＝0、花色沒存就照五顆算（一樣多取晚的）');
  eq(K.fix({ st: 2, g: 1, pend: { st: 2, g: 0 } }, CFG).pend, { st: 2, g: 0 }, '合理的 pend 留著');
  eq(K.fix({ st: 2, g: 0, pend: { st: 2, g: 0 } }, CFG).pend, null, 'pend 跟現在一樣＝丟掉');
  const src = { st: 1, g: 0, w: 0 }; K.fix(src, CFG); eq(src, { st: 1, g: 0, w: 0 }, 'fix 不改傳進來的物件');
  eq(K.fix({ st: 0, n: 2, got: { c: 1, o: 1, h: 0 }, last: 'o', win: ['o', 'o', 'c', 'o', 'h'] }, CFG).win, ['o', 'o', 'c', 'o', 'h'], '窗邊那盆的五朵：合理的留著');
  eq([K.fix({ st: 0, win: ['o', 'o'] }, CFG).win, K.fix({ st: 0, win: ['o', 'x', 'c', 'o', 'h'] }, CFG).win, K.fix({ st: 0, win: 'oocoh' }, CFG).win, K.fix({ st: 0, win: ['o', 'o', 'c', 'o', 'h', 'c', 'c'] }, CFG).win],
    [[], [], [], ['o', 'o', 'c', 'o', 'h']], '窗邊那盆：不滿五朵、有壞的、不是陣列＝當成沒搬過；多的切掉');
  eq([K.fix({ st: 0, n: -1, got: { c: 2.9, o: 'x' }, seen: -4 }, CFG)].map(x => [x.n, x.got, x.seen])[0], [0, { c: 2, o: 0, h: 0 }, 0], '分株次數、開過的花、看過乾的：非負整數');
});

section('澆水', () => {
  const p = K.def(CFG);
  ok(K.canWater(p), '乾的＝可以澆');
  ok(K.water(p, CFG), '澆了');
  eq([p.w, p.wn], [3, 1], '水夠 3 位、澆過 1 次');
  ok(!K.canWater(p) && !K.water(p, CFG), '還濕著不用澆');
  eq([p.w, p.wn], [3, 1], '再澆不會變');
  const top = K.fix({ st: 5, buds: ['c', 'c', 'c', 'c', 'c'] }, CFG);
  ok(!K.canWater(top), '開完花不用澆');
});

section('這一場出最多的屬性', () => {
  eq(K.mainAttr(log('ccoh')), 'c', '最多的');
  eq(K.mainAttr(log('ohho')), 'o', '一樣多：冷門在硬蕊前面');
  eq(K.mainAttr(log('chch')), 'c', '一樣多：經典在最前面');
  eq(K.mainAttr(log('hhho')), 'h', '硬蕊最多');
  eq(K.mainAttr([]), null, '沒有紀錄＝null');
  eq(K.mainAttr([{ pAttr: 'x' }, null, {}]), null, '壞的不算');
  eq(K.lead(['c', 'o', 'o', 'c', 'h']), 'c', '五顆裡最多；一樣多取比較晚冒出來的（c 最後一顆在第 4 格、o 在第 3 格）');
  eq(K.lead(['o', 'c', 'c', 'o', 'h']), 'o', '一樣多取晚的');
  eq(K.lead([]), null, '沒有＝null');
});

section('打完一位：土濕才長、一位只算一次、聽過的照記', () => {
  const p = K.def(CFG);
  let r = guest(p, 'cco', 'a#1');
  eq([r.grew, p.st, p.g, p.ear, p.heard, p.pend], [false, 1, 0, { c: 2, o: 1, h: 0 }, 3, null], '土乾：不長，聽過的照記');
  eq(p.seen, 1, '出水滴之後沒澆、送走 1 位（第二段的提醒用）');
  eq(guest(p, 'cco', 'a#1'), null, '同一位（說情再打）不算第二次');
  eq(p.heard, 3, '同一位不重複記');
  K.water(p, CFG);
  eq(p.seen, 0, '澆了：歸零');
  r = guest(p, 'ooo', 'a#2');
  eq([r.grew, r.up, r.from, p.st, p.g, p.w, p.pend], [true, true, { st: 1, g: 0 }, 2, 0, 2, { st: 1, g: 0 }], '土濕：長 1 格、水少 1 格；第 1 階 1 格就升階；記下還沒演的');
  eq(guest(p, 'ooo', 'a#2'), null, '重新整理後同一位再結算一次：不算');
  eq([p.st, p.g, p.w], [2, 0, 2], '沒有多長');
  r = guest(p, 'hhh', 'a#3');
  eq([r.up, p.st, p.g, p.w, p.pend], [false, 2, 1, 1, { st: 1, g: 0 }], '第 2 階長 1 格（多一片葉）；還沒演的留最早那個樣子');
  r = guest(p, 'hhh', 'a#4');
  eq([r.up, p.st, p.g, p.w], [true, 3, 0, 0], '第 2 階 2 格＝換大盆；一壺水剛好三位');
  r = guest(p, 'hhh', 'a#5');
  eq([r.grew, p.st, p.g], [false, 3, 0], '水用完：不長');
  const q = K.def(CFG); q.hint = true; guest(q, 'c', 'b#1'); eq(q.seen, 0, '提醒講過了就不再數');
  const n = K.def(CFG); K.tick(n, CFG, { at: 'c#1', log: log('c'), open: false }); eq(n.seen, 0, '還沒出水滴（新帳號第 1 位）不數');
  // 修正 M2：種子很長（at 超過 80 字）時，記帳存的跟讀檔修過的一樣長；重新整理之後說情再打同一位照樣不算第二次。不同位（#後面不一樣）照算
  const long = 'S'.repeat(90) + '#1', L = K.def(CFG); K.water(L, CFG);
  r = guest(L, 'ccc', long + '#2');
  eq([r && r.grew, L.at.length, L.at.endsWith('#1#2')], [true, 80, true], '長種子：記下的 at 切到 80 字（留後面的「#第幾趟#第幾位」）');
  const L2 = K.fix(JSON.parse(JSON.stringify(L)), CFG);
  eq(L2.at, L.at, '讀檔修過的 at＝記帳存的（兩邊同一個上限）');
  eq(guest(L2, 'ccc', long + '#2'), null, '長種子：重新整理之後同一位再結算一次＝不算');
  eq([L2.g, L2.w], [L.g, L.w], '長種子：沒有多長、沒有多耗水');
  r = guest(L2, 'ccc', long + '#3');
  eq(!!(r && r.grew), true, '長種子：下一位照算（切掉的是前面的種子，不是第幾位）');
  eq([K.atKey(undefined), K.atKey('a#1'), K.atKey('x'.repeat(81)).length], ['', 'a#1', 80], 'atKey：不是字串＝空的、短的不動、長的切到 80');
});

section('第一盆：13 位開完、澆 5 次；花苞一位一顆、顏色照那一位', () => {
  const p = K.def(CFG); let guests = 0, waters = 0;
  const plays = ['ccc', 'ccc', 'ccc', 'ooo', 'hhc', 'ooc', 'ohh', 'coh', 'ccc', 'ccc', 'ccc', 'ccc', 'ccc'];
  const seen = [];
  while (p.st < 5 && guests < 40) {
    if (K.canWater(p)) { K.water(p, CFG); waters++; }
    const r = guest(p, plays[guests] || 'ccc'); guests++;
    seen.push([p.st, p.g, p.buds.join('')].join(':'));
    ok(r.grew, '第 ' + guests + ' 位：有長');
  }
  eq([guests, waters], [13, 5], '13 位開花、澆 5 次');
  eq(seen, ['2:0:', '2:1:', '3:0:', '3:1:o', '3:2:oh', '3:3:oho', '3:4:ohoh', '4:0:ohohc', '4:1:ohohc', '4:2:ohohc', '4:3:ohohc', '4:4:ohohc', '5:0:ohohc'],
    '每一位都看得到變化：長高 → 多一片葉 → 換大盆 → 一位一顆花苞（顏色＝那一位出最多的；一樣多照經典、冷門、硬蕊）→ 一位開一朵');
  eq([p.col, p.w, K.canWater(p)], ['h', 0, false], '花色＝五顆裡最多的（o、h 各兩顆：取晚冒出來的 h）；開完花不用澆');
  const r = guest(p, 'ooo');
  eq([r.grew, p.st, p.g, p.ear.o > 0], [false, 5, 0, true], '開完花：不再長（聽過的照記）');
  // 分株之後的每一盆從第 0 階開始：14 位
  const s = K.fix({ st: 0 }, CFG); let g2 = 0;
  while (s.st < 5 && g2 < 40) { if (K.canWater(s)) K.water(s, CFG); guest(s, 'c'); g2++; }
  eq(g2, 14, '從小芽開始＝14 位');
  eq([0, 1, 2, 3, 4, 5].map(st => K.left({ st, g: 0 }, CFG)), [1, 1, 2, 5, 5, 0], '還差幾位');
});

section('畫面要的樣子（look）', () => {
  const p = K.fix({ st: 3, g: 2, w: 1, buds: ['o', 'h'] }, CFG);
  eq(K.look(p), { st: 3, g: 2, wet: true, buds: 'oh', win: '' }, '現在的樣子');
  eq(K.look(p, { st: 3, g: 1 }), { st: 3, g: 1, wet: true, buds: 'o', win: '' }, '還沒演的長大：長之前的樣子（少一顆花苞、土是濕的）');
  eq(K.look(p, { st: 2, g: 1 }), { st: 2, g: 1, wet: true, buds: '', win: '' }, '長之前還沒有花苞');
  const q = K.fix({ st: 4, g: 3, w: 0, buds: ['o', 'h', 'c', 'c', 'o'] }, CFG);
  eq(K.look(q), { st: 4, g: 3, wet: false, buds: 'ohcco', win: '' }, '第 4 階：五顆都在（前 3 顆開成花由畫法決定）');
  eq(K.look(K.fix({ st: 0, win: ['h', 'h', 'c', 'o', 'h'] }, CFG)).win, 'hhcoh', '窗邊那盆的五朵跟著給畫面');
});

section('分株（P11）：五朵全開才行；搬去窗邊、小盆換小芽、開過的花加一', () => {
  for (const st of [0, 1, 2, 3, 4]) { const x = K.fix({ st, g: 0, w: 2, buds: ['c', 'c', 'c', 'c', 'c'] }, CFG), before = JSON.stringify(x); ok(!K.canSplit(x) && K.split(x) === null && JSON.stringify(x) === before, '第 ' + st + ' 階：不能分株、什麼都沒變'); }
  const p = K.fix({ st: 5, buds: ['o', 'o', 'c', 'o', 'h'], col: 'o', ear: { c: 6, o: 30, h: 4 }, heard: 40, wn: 5, said: true, hint: true, at: 'r#13', seen: 0 }, CFG);
  ok(K.canSplit(p), '五朵全開＝可以分株');
  const r = K.split(p);
  eq(r, { col: 'o', win: ['o', 'o', 'c', 'o', 'h'], from: { st: 5, g: 0, buds: 'oocoh' } }, '回：整盆算什麼顏色、搬去窗邊的五朵、分株之前的樣子');
  eq([p.st, p.g, p.w, p.buds, p.col, p.pend, p.ear], [0, 0, 0, [], null, null, { c: 0, o: 0, h: 0 }], '小盆：回到小芽、乾的、沒有花苞、這一盆聽過的歸零');
  eq([p.n, p.got, p.last, p.win], [1, { c: 0, o: 1, h: 0 }, 'o', ['o', 'o', 'c', 'o', 'h']], '分株 1 次、冷門那一格亮、窗邊那盆＝原來那五朵的顏色（不統一成一色）');
  eq([p.heard, p.wn, p.said, p.hint, p.at], [40, 5, true, true, 'r#13'], '一輩子的紀錄（聽過幾手、澆過幾次、老闆講過的、上一位）留著');
  ok(K.canWater(p) && !K.canSplit(p), '分完：可以澆、不能再分');
  eq(K.fix(p, CFG), p, '分完的那一塊過得了讀檔檢查（不會被改）');
  ok(K.water(p, CFG) && p.w === 3, '不換大壺：一壺還是夠 3 位');
  // 第二盆：14 位開完；開別的顏色再分一次
  let g = 0; while (p.st < 5 && g < 40) { if (K.canWater(p)) K.water(p, CFG); guest(p, 'hhh'); g++; }
  eq([g, p.col, p.buds], [14, 'h', ['h', 'h', 'h', 'h', 'h']], '第二盆從小芽開始 14 位開完，這一盆都出硬蕊＝五朵紅的');
  eq(p.win, ['o', 'o', 'c', 'o', 'h'], '還沒分之前，窗邊還是上一盆');
  const r2 = K.split(p);
  eq([r2.col, p.n, p.got, p.last, p.win], ['h', 2, { c: 0, o: 1, h: 1 }, 'h', ['h', 'h', 'h', 'h', 'h']], '第二次分株：硬蕊那一格也亮、窗邊換成新的五朵');
  // 花色沒存（舊資料）：照五朵算；少了的補成整盆的顏色
  const q = K.fix({ st: 5, buds: ['c', 'h', 'h'] }, CFG); q.col = null; q.buds = ['c', 'h', 'h'];
  eq(K.split(q).win, ['c', 'h', 'h', 'h', 'h'], '五朵不齊：缺的補整盆的顏色（硬蕊最多）');
});

section('除了分株以外，階段只增不減（隨機一長串操作）', () => {
  let a = 20261213; const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const p = K.def(CFG); let bad = 0, splits = 0, blooms = 0, i2 = 0, lastN = 0;
  for (let i = 0; i < 4000; i++) {
    const st0 = p.st, g0 = p.g, x = rnd();
    if (x < 0.25) K.water(p, CFG);
    else if (x < 0.85) { const r = K.tick(p, CFG, { at: rnd() < 0.15 ? p.at : 'z#' + (++i2), log: log(['ccc', 'ooo', 'hhh', 'coh', ''][Math.floor(rnd() * 5)]), open: rnd() < 0.9 }); if (r && r.bloom) blooms++; }
    else if (x < 0.9) { if (K.split(p)) { splits++; if (st0 !== 5 || p.st !== 0) bad++; continue; } }
    else { const f = K.fix(p, CFG); if (JSON.stringify(f) !== JSON.stringify(p)) bad++; }
    if (p.st < st0 || (p.st === st0 && p.g < g0)) bad++;
    if (p.w < 0 || p.w > 3 || p.g < 0 || p.g >= Math.max(1, K.needOf(p.st, CFG)) && p.st < 5) bad++;
    if (p.n !== splits || p.got.c + p.got.o + p.got.h !== splits) bad++;
    if (p.n !== lastN) { lastN = p.n; if (p.win.length !== 5) bad++; }
  }
  eq(bad, 0, '4000 步：沒有退階、水與格數都在範圍內、分株次數＝開過的花加起來、存檔一直過得了檢查');
  ok(splits >= 3 && blooms >= splits, '這一串真的開過花、分過株', { splits, blooms });
});

section('老闆提醒澆水（P6）：出水滴之後送走 1 位還沒澆', () => {
  const p = K.def(CFG);
  ok(!K.hintDue(p, CFG), '還沒送走過＝不提醒');
  K.tick(p, CFG, { at: 'h#1', log: log('c'), open: false });
  ok(!K.hintDue(p, CFG), '那一位的時候還沒出水滴（新帳號第 1 位）＝不算');
  guest(p, 'c', 'h#2');
  ok(K.hintDue(p, CFG) && p.seen === 1, '出水滴之後送走 1 位還沒澆＝該提醒');
  ok(!K.hintDue(p, { hintAfter: 2 }), 'hintAfter 2：還差一位');
  const w = JSON.parse(JSON.stringify(p)); K.water(w, CFG); ok(!K.hintDue(w, CFG), '澆了＝不用提醒');
  p.hint = true; ok(!K.hintDue(p, CFG), '講過了＝一輩子不再提');
  const top = K.fix({ st: 5, buds: ['c', 'c', 'c', 'c', 'c'], seen: 3 }, CFG); ok(!K.hintDue(top, CFG), '開完花（不用澆）＝不提醒');
  // 水用完之後又送走一位沒澆（之前沒提醒過）：一樣提醒
  const q = K.def(CFG); K.water(q, CFG); guest(q, 'c'); guest(q, 'c'); guest(q, 'c'); ok(q.w === 0 && !K.hintDue(q, CFG), '剛用完水：還沒白送走任何一位');
  guest(q, 'c'); ok(K.hintDue(q, CFG), '水用完之後又送走 1 位沒澆：該提醒');
});

section('聽了幾手（AUX-impl 6.3）：三個屬性的票數加起來＝手數', () => {
  const p = K.def(CFG); K.tick(p, CFG, { at: 't#1', log: log('cohhc').concat([{ pAttr: 'x' }, null, {}]), open: true });
  eq([p.ear, p.heard, p.ear.c + p.ear.o + p.ear.h], [{ c: 2, o: 1, h: 2 }, 5, 5], '壞的那幾筆不算；票數加起來＝聽過幾手');
});

// ---------------------------------------------------------------- 店裡那一盆：畫法與熱點（跑真的 shop.js／shop-props.js）
const lib = CS.loadLib();
const dip = CS.readJSON('shops/dip.json');
ok((p => p && p.x === 80 && p.y === 354)(dip.props.find(o => o.id === 'plant')), 'v162：小盆搬到沙發旁邊');
dip.props = dip.props.filter(o => !/^x21/.test(o.type)); Object.assign(dip.props.find(o => o.id === 'plant'), { x: 276, y: 258 });   // 下面驗的是畫法、框、讓位的規則，照舊位置（右牆邊）驗
const DS = lib.DipShop, PROPS = DS.O34.PROPS, PO = lib.PropsO;
const small = dip.props.find(o => o.id === 'plant'), big = dip.props.find(o => o.id === 'plant-big');
// 記下畫了什麼（每一筆指令）
function record(o, S) {
  const out = [], T = { ctx: null, k: 1, cx: 0, cy: 0, meas: null, cover: null, used: null, pool: [] };
  const ctx = { globalAlpha: 1, fillStyle: '', fillRect(x, y, w, h) { out.push([ctx.fillStyle, ctx.globalAlpha, x, y, w, h].join(',')); } };
  T.ctx = ctx;
  PROPS.plant.draw(DS.OPainter(T), o, S);
  return out;
}
const view = (st, g, o) => Object.assign({ st, g: g || 0, wet: false, buds: 'cohco'.slice(0, st === 3 ? g : st >= 4 ? 5 : 0), tap: false }, o || {});

section('畫（P12）：沒有狀態＝原本的畫法；算佔地不吃狀態', () => {
  ok(small && big, 'dip.json：小盆 id plant、窗邊大盆 id plant-big');
  eq([small.x, small.y, small.size, big.x, big.y, big.size], [276, 258, 'small', 270, 93, 'big'], '位置沒動');
  const bare = Object.assign({}, small); delete bare.id;
  const plain = record(bare, { state: {} });
  ok(plain.length > 20, '原本的畫法有東西', plain.length);
  eq(record(small, { state: {} }), plain, '沒有狀態：跟原本逐筆相同');
  eq(record(small, {}), plain, '沒有 state：一樣');
  eq(record(small, { state: { plant: null } }), plain, 'state.plant＝null：一樣');
  eq(record(bare, { state: { plant: view(4, 2) } }), plain, '不是 id plant 的盆（你家那兩盆）不讀狀態');
  eq(record(big, { state: { plant: view(4, 2) } }), record(Object.assign({}, big, { id: undefined }), { state: {} }), '窗邊大盆不讀小盆的狀態');
  const s1 = record(small, { state: { plant: view(1, 0) } });
  eq(s1.filter(x => plain.indexOf(x) < 0).length, 1, '開著、第 1 階、乾的：只比原本多盆口一列土色');
  eq(plain.filter(x => s1.indexOf(x) < 0).length, 0, '原本的每一筆都還在');
  // 佔地：propFoot／footprints 用的是空 state，傳了真的狀態也一樣
  const L = JSON.parse(JSON.stringify(dip));
  const f0 = DS.footprints(L, PROPS).filter(f => f.id === 'plant')[0];
  ok(f0 && f0.rects.length === 1, '小盆有腳下範圍', f0);
  eq(PROPS.plant.foot(small), [272, 254, 8, 4], '腳下那一塊固定寬 8、深 4');
  eq([PROPS.plant.skey(small, { state: {} }), PROPS.plant.hkey(small, { state: {} })], ['', ''], '沒有狀態：畫法與熱點的鍵都是定值');
});

section('畫：每一階的外框（美術格）', () => {
  ok(PO && PO.plant && typeof PO.plant.box === 'function', 'DipPropsO.plant.box 在');
  const B = [[0, 0], [1, 0], [2, 0], [2, 1], [3, 0], [3, 5 - 1], [4, 0], [4, 4], [5, 0]].map(([st, g]) => ({ st, g, b: PO.plant.box(small, view(st, g)) }));
  eq(B[1].b, [268, 236, 16, 22], '第 1 階＝原本那一盆的大小（16×22）');
  for (const x of B) {
    const [bx, by, bw, bh] = x.b;
    ok(bx >= 261 && bx + bw <= 287 && by >= 228 && by + bh === 258, '第 ' + x.st + ' 階（' + x.g + ' 格）在 x 261–287、y 228–258 之內', x.b);
  }
  ok(B[0].b[3] < B[1].b[3] && B[1].b[3] < B[2].b[3] && B[2].b[3] <= B[4].b[3], '越長越高', B.map(x => x.b[3]));
  ok(B[3].b[2] >= B[2].b[2], '第 2 階多一片葉：不會變窄', [B[2].b, B[3].b]);
  ok(B[3].b[0] >= B[4].b[0] && B[3].b[0] + B[3].b[2] <= B[4].b[0] + B[4].b[2] && B[3].b[1] >= B[4].b[1], '多的那片葉不超出第 3 階的範圍', [B[3].b, B[4].b]);
  // 花苞一位一顆、花一位一朵：顏色照 buds
  const F = PO.plant.PLANT.FLOWER;
  const cols = (st, g, buds) => { const r = record(small, { state: { plant: view(st, g, { buds }) } }); return ['c', 'o', 'h'].map(a => r.filter(x => x.indexOf(F[a].p + ',') === 0).length); };
  eq(cols(3, 0, ''), [0, 0, 0], '第 3 階 0 格：沒有花苞');
  eq(cols(3, 1, 'o'), [0, 2, 0], '第 3 階 1 格：一顆冷門的花苞（兩筆花瓣色）');
  eq(cols(3, 3, 'ohc'), [2, 2, 2], '三顆各自的顏色');
  eq(cols(4, 0, 'ohcco'), [4, 4, 2], '第 4 階 0 格：五顆（c、o 各兩顆、h 一顆）');
  // 花才有的深色花瓣（每朵 4 格）：數得出開了幾朵、是誰的顏色
  const open = (st, g, buds) => { const r = record(small, { state: { plant: view(st, g, { buds }) } }); return ['c', 'o', 'h'].map(a => r.filter(x => x.indexOf(F[a].d + ',') === 0).length / 4); };
  eq(open(3, 3, 'ohc'), [0, 0, 0], '第 3 階：都還是花苞');
  eq(open(4, 0, 'ohcco'), [0, 0, 0], '第 4 階 0 格：五顆花苞、還沒開');
  eq(open(4, 2, 'ohcco'), [0, 1, 1], '第 4 階 2 格：前兩顆（冷門、硬蕊）開成花，沿用花苞的顏色');
  eq(open(4, 4, 'ohcco'), [2, 1, 1], '第 4 階 4 格：開了四朵');
  eq(open(5, 0, 'ohcco'), [2, 2, 1], '第 5 階：五朵全開');
  const dry = record(small, { state: { plant: view(2, 0) } }), wet = record(small, { state: { plant: view(2, 0, { wet: true }) } });
  ok(dry.some(x => x.indexOf('#b08a5c,') === 0) && wet.some(x => x.indexOf('#3d2616,') === 0), '土：乾的淺、濕的深');
  ok(wet.filter(x => x.indexOf('#d8f1ff,') === 0).length === 3 && !dry.some(x => x.indexOf('#d8f1ff,') === 0), '濕的：葉面三顆水珠');
  ok(PROPS.plant.skey(small, { state: { plant: view(2, 0) } }) !== PROPS.plant.skey(small, { state: { plant: view(2, 1) } }), '長一格＝畫法的鍵會變（快取要重畫）');
});

section('窗邊那一大盆（P11）：搬過去的五朵照原來的顏色；最上面那一朵比葉子高一列', () => {
  const F = PO.plant.PLANT.FLOWER, plainBig = record(Object.assign({}, big, { id: undefined }), { state: {} });
  const W = (win, o) => ({ state: { plant: Object.assign(view(0, 0), { win }, o || {}) } });
  eq(record(big, { state: {} }), plainBig, '沒有狀態：原本的畫法');
  eq(record(big, W('')), plainBig, '還沒分株過（win 空的）：原本的畫法');
  eq(record(big, W('oo')), plainBig, 'win 不滿五格：當成沒有');
  eq(PROPS.plant.skey(big, W('')), '', '沒有花：畫法的鍵是定值');
  const r = record(big, W('oochh'));
  eq(r.slice(0, plainBig.length), plainBig, '有花：原本的每一筆都還在、順序不變（花畫在葉子上面）');
  const core = r.slice(plainBig.length).filter(x => x.indexOf(PO.plant.PLANT.CORE + ',') === 0);
  eq(core.length, 5, '多五朵（五個花心）');
  eq(['c', 'o', 'h'].map(a => r.filter(x => x.indexOf(F[a].d + ',') === 0).length / 4), [1, 2, 2], '顏色照原來每一朵（不統一成一色）');
  eq(core.map(x => x.split(',').slice(2, 4).map(Number)), PO.plant.PLANT.BIG_TIPS.map(t => [big.x + t[0], big.y + t[1]]), '五朵的位置（P1 §4.1 那張表）');
  eq(record(big, W('oochh', { winN: 2 })).slice(plainBig.length).filter(x => x.indexOf(PO.plant.PLANT.CORE + ',') === 0).length, 2, '一朵一朵點出來：winN 2＝先畫兩朵');
  eq(record(big, W('oochh', { winN: 0 })), plainBig, 'winN 0＝還沒開始點');
  const keys = [PROPS.plant.skey(big, W('oochh')), PROPS.plant.skey(big, W('oochh', { winN: 2 })), PROPS.plant.skey(big, W('hhhhh'))];
  ok(keys[0] && new Set(keys).size === 3 && keys.every(k => k !== ''), '顏色、朵數變了＝畫法的鍵會變（快取重畫、重量外框）', keys);
  eq(record(small, W('oochh')).filter(x => x.indexOf(PO.plant.PLANT.CORE + ',') === 0).length, 0, '小盆不畫窗邊那五朵');
  eq(PROPS.plant.hkey(big, W('oochh')), '', '窗邊那盆沒有熱點（還是遮擋物）');
  // 外框：量畫出來的範圍（shop.js makeEntry 同一個量法）。原本頂在 y 41，開花之後最上面那一朵頂到 y 40
  const box = S => { const T = { ctx: null, k: 1, cx: 0, cy: 0, meas: [1e9, 1e9, -1e9, -1e9], cover: null, used: null, pool: [] }, M = Object.create(DS.OPainter(T)); M.a = function () {}; PROPS.plant.draw(M, big, S); return T.meas.map(Math.floor); };
  const b0 = box({ state: {} }), b1 = box(W('oochh'));
  eq([b0[1], b1[1]], [41, 40], '外框上緣：原本 y 41、開花之後 y 40（多一列，不重量會被裁掉）');
  ok(b1[0] >= 254 && b1[2] <= 292 && b1[0] === b0[0] && b1[2] === b0[2] && b1[3] === b0[3], '左右與下緣不變（花不超出葉子的寬度；收音機的熱點到 x 254）', [b0, b1]);
});

const S0 = { card: () => null };
const hotsOf = st => DS.buildHotList(JSON.parse(JSON.stringify(dip)), PROPS, Object.assign({}, S0, st ? { state: { plant: st } } : {}));
const R390 = Math.max(dip.fat || 6, Math.ceil(22 / (390 / 292)));
const pick = (hots, x, y) => { const h = DS.hitPick(hots, x, y, { r: R390 }); return h ? h.id : null; };

section('熱點（P5、P10）：沒有 tap＝遮擋物；tap＝兩塊小的、容錯讓位', () => {
  const h0 = hotsOf(null), h1 = hotsOf(view(1, 0)), n0 = h0.filter(h => !h.occluder).length;
  eq(h0.filter(h => h.occluder).map(h => h.prop.type).sort(), ['plant', 'plant', 'shelving', 'stool'], '沒有狀態：兩盆都是遮擋物（跟現在一樣）');
  eq(h1.filter(h => h.occluder).map(h => h.prop.type).sort(), ['plant', 'plant', 'shelving', 'stool'], '有狀態、沒有 tap（對決、領獎、標題）：照舊是遮擋物');
  eq(h1.filter(h => !h.occluder).length, n0, '沒有 tap：可以點的熱點一個都沒多');
  eq(pick(h1, 276, 250), null, '沒有 tap：點在盆上＝null（不往後穿、不吸到別人）');
  const v = view(1, 0, { tap: true, label: '盆栽', emote: 'drop', amp: 2 });
  const hs = hotsOf(v), mine = hs.filter(h => h.action === 'plant');
  eq(mine.map(h => h.id), ['plant', 'plant-drop'], 'tap：兩塊（盆與葉、水滴泡泡）');
  eq(hs.filter(h => h.occluder).map(h => h.prop.type).sort(), ['plant', 'shelving', 'stool'], 'tap：小盆不再另外列遮擋物（窗邊大盆照舊）');
  eq(mine[0].rect, [268, 236, 16, 22], '盆與葉＝畫出來的外框，不加邊');
  eq(mine[1].rect, [268, 216 - 2, 16, 19 + 2], '水滴泡泡 16×19，含上下浮的 2 格');
  ok(mine.every(h => h.slopLast && h.noSparkle && !h.sub && h.label === '盆栽' && h.depth === 258), '都是主熱點、slopLast、不閃提示星、名牌「盆栽」、深度＝盆底');
  eq([pick(hs, 276, 250), pick(hs, 276, 224)], ['plant', 'plant-drop'], '直接點中：算');
  eq(hotsOf(view(1, 0, { tap: true, label: '盆栽' })).filter(h => h.action === 'plant').map(h => h.id), ['plant'], '土濕（沒有水滴）：只有一塊');
  // 容錯：盆栽附近、沒有直接點中任何東西
  const counter = hs.find(h => h.id === 'counter');
  ok(counter, '櫃檯熱點在');
  const cb = counter.rect[1] + counter.rect[3];   // 櫃檯下緣
  eq(pick(hs, counter.rect[0] + counter.rect[2] - 2, cb + 6), 'counter', '櫃檯右下緣往下 6 格：吸到櫃檯（不被盆栽搶走）');
  eq(pick(hs, 288, 246), 'plant', '盆栽右邊的牆邊（附近沒有別人）：吸到盆栽');
  eq(pick(hs, 262, 250), 'plant', '盆栽左邊 6 格的地板（附近沒有別人）：吸到盆栽');
  // 有人站在結帳位置（264,224）：他的熱點在半徑內就讓給他
  const L2 = JSON.parse(JSON.stringify(dip)); L2.hotspots.push({ id: 'guest', follow: 'f', rel: [-15, -45, 30, 30], action: 'talk:xiaoyu', label: '客人' });
  const hg = DS.buildHotList(L2, PROPS, Object.assign({}, S0, { state: { plant: v }, actor: id => (id === 'f' ? { x: 264, y: 224 } : id === 'o' ? { x: 200, y: 170 } : null) }));
  const g = hg.find(h => h.id === 'guest');
  eq(g.rect, [249, 179, 30, 30], '客人的熱點＝頭與上半身');
  eq(pick(hg, 264, 222), 'guest', '點客人的腳邊（熱點下面 13 格）：吸到他，不是盆栽');
  eq(pick(hg, 258, 214), 'guest', '點客人的腿：吸到他');
  eq(pick(hg, 276, 250), 'plant', '直接點盆栽：還是盆栽');
  // 泡泡讓到右上：有人停在結帳位置
  const hk = (side) => PROPS.plant.hkey(small, { W: 292, state: { plant: v }, standing: () => side });
  ok(hk(false) !== hk(true), '有人停在結帳位置＝熱點的鍵會變（泡泡換位置）');
  const hr = DS.buildHotList(JSON.parse(JSON.stringify(dip)), PROPS, Object.assign({}, S0, { W: 292, state: { plant: v }, standing: () => true })).find(h => h.id === 'plant-drop');
  eq(hr.rect, [276, 214, 16, 21], '讓到右上：貼著右牆（x 276–292）');
  // 第 3 階：外框變大、泡泡往上
  const h3 = hotsOf(view(3, 2, { tap: true, emote: 'drop', amp: 1 })).filter(h => h.action === 'plant');
  ok(h3[0].rect[2] > 16 && h3[0].rect[1] === 228 && h3[1].rect[1] + h3[1].rect[3] === 227, '第 3 階：盆與葉的框跟著變大、泡泡在它上面', h3.map(h => h.rect));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) { console.log(fails.map(f => '  ✗ ' + f).join('\n')); process.exit(1); }

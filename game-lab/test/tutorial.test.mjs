// game-lab/test/tutorial.test.mjs — 序章男子那場的引導教學 v4（SPEC-v4 §2.5.5、§2.2.10、§5.1 B2）
//   node game-lab/test/tutorial.test.mjs        # 有失敗 exit 1
// 用 content.js 的 C.tutorial、tutorial.js 的純邏輯（stepsFor／createRunner／matches…）與真引擎（startFight(run, C, {tutorial:true})）：
// 照教學的每一步餵 gate（跟 duel.js 送的一樣；v5 手風琴：點一張封面（疊著那排露出來的那一條）＝在那張打開 {kind:'card'} → 點屬性鈕＝丟 {kind:'throw'}；
//   再點打開那張、點手牌外面 {kind:'collapse'} 教學中一律不放行、也不罵；沒有 {kind:'spread'} 了），丟出去時 resolveTurn。
// 路線：三張名盤 × 特價箱 C(n,3) 種挑法（店主 11-16 換牌後 12 張＝220 種；原本 9 張 84 種）× {照做、真的點（card 帶 at 座標）、點錯、看唱片資訊}，每條：
//   26 步照順序走完、每手 kind／toE／toP＝C.tutorial.expect、第 5 手剋不動（你 −(5−冷)）、第 6 手名盤 KO、前 5 手不 KO、學到 L1–L6、你沒倒。
//   手牌 5 張（FIXLIST 11；CFG.handSize）：每一手開手時你手上都是 5 張、要教的那張在手上；第 5 手手指指的（blockedChoice 最左）＝特價箱挑的第 2 張。男子的暗手照舊 3 張。
// v10（店主 2026-12-22「一開始的教學也沒有用到我後來更正的輔助牌模式」）：上面這些是舊教法（第 6 手丟 7 星名盤；?v9=0、?apex=0、舊存檔打到一半還在用），
//   先把 C.v9.ace.on 關掉照舊驗；檔案最後的「v12」那幾段打開來驗新教法：六手全部換新劇本（第 4 手自己挑），第 6 手＝點名盤、播、看效果、照樣出一張。
// 另外測：步驟資料（六手、字數、禁用字、目標名＝duel.js 的名字、allow、三角邊、小卡）、老闆說的話是真的、擋錯招（e2e #20 的純邏輯版）、
// 重掛（依 duel.n 接到那一手）、跳過、放手、重看教學的包包（禮物＋特價箱 c／o／h 或上次序章挑的三張）。
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.resolve(HERE, '..');
const require = createRequire(import.meta.url);
const E = require(path.join(LAB, 'engine.js'));
const C = require(path.join(LAB, 'content.js'));
const TUT = require(path.join(LAB, 'tutorial.js'));

let pass = 0, fail = 0; const fails = [];
function ok(cond, name, info) { if (cond) pass++; else { fail++; fails.push(name + (info !== undefined ? ' :: ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); } return !!cond; }
function eq(a, b, name) { const A = JSON.stringify(a), B = JSON.stringify(b); return ok(A === B, name, A + ' !== ' + B); }
function section(name, fn) { const f0 = fail; try { fn(); } catch (e) { fail++; fails.push(name + ' threw: ' + (e.stack || e)); } console.log((fail === f0 ? 'ok  ' : 'FAIL') + ' ' + name); }

const T = C.tutorial;
const ACE_ON = C.v9.ace.on;   // 總開關（出貨＝開）；舊教法那幾段先關掉，最後的 v10 段再打開
const SRC0 = JSON.stringify(C.tutorial);
C.v9.ace.on = false;
const TIERS = ['hall', 'pearl', 'heresy'];
const ATTRS = ['c', 'o', 'h'];
const ZH = E.ZH, BEATS = E.BEATS;
const len = s => [...String(s)].length;
const POOL = C.bargain.pool.slice();
const COMBOS = [];
for (let a = 0; a < POOL.length; a++) for (let b = a + 1; b < POOL.length; b++) for (let c = b + 1; c < POOL.length; c++) COMBOS.push([POOL[a], POOL[b], POOL[c]]);
const IDS = ['m1', 'm2', 'm3', 'm4', 'm5', 'k0', 'k1', 'k2', 'k3', 'c0', 'c1', 'c2', 'c3', 'h0', 'h1', 'h2', 'h3', 'h4', 'b0', 'b1', 'b2', 'b3', 'b4', 'a1', 'a2', 'a3'];   // v5 教學（店主 11-12）：第 2–5 手前面加說明（讀提示）、第 3–5 手結算再講一次、第 4 手指相剋圖
const LEARN_AT = { m4: 'L1', k3: 'L2', c3: 'L3', h3: 'L4', b3: 'L5', a3: 'L6' };
const LEARNED = { L1: '同色比星數', L2: '冷門剋經典：大家都聽過的不稀奇', L3: '經典剋硬蕊：經得起時間', L4: '硬蕊剋冷門：稀有不等於有料', L5: '差 2 星以上：剋不動', L6: '名盤 7 星，一場用一次' };   // §2.5.5；L2–L5 店主 11-12 改
const TRI = { k1: ['oc'], k2: ['oc'], c1: ['ch'], c2: ['ch'], h1: ['ho'], h2: ['ho'], h4: ['oc', 'ch', 'ho'], b1: ['oc'], b2: ['oc'] };

// 教學那場：跟 ui.js 一樣用 startFight(run, C, {tutorial:true})；包包＝老闆四張＋特價箱挑的三張（照挑的順序）
function tutDuel(tier, bargain, seedKey) {
  const run = E.newRun(C, { seedKey: seedKey || ('tut-' + tier), nightNo: 1, ace: tier, prologue: true });
  run.bag = C.gifts[tier].concat(bargain || POOL.filter(id => E.topAttr(C.cards[id]) === 'c').slice(0, 1).concat(POOL.filter(id => E.topAttr(C.cards[id]) === 'o').slice(0, 1), POOL.filter(id => E.topAttr(C.cards[id]) === 'h').slice(0, 1)));
  run.shop.bargainPicked = true;
  const r = E.startFight(run, C, { tutorial: true });
  return { run, duel: r.duel, events: r.events };
}
const actOf = pick => pick.i === 'ace' ? { ace: true } : { i: pick.i, attr: pick.attr };
const cardAt = (duel, i) => i === 'ace' ? duel.p.ace : duel.p.hand[i];
const idxOf = (duel, id) => duel.p.ace && duel.p.ace.id === id ? 'ace' : duel.p.hand.findIndex(c => c && c.id === id);
const axisOf = duel => E.aceAxis(duel.p.ace);
// duel.js 會送的 gate：點封面＝浮起（attr＝topAttr；名盤＝它那軸）、點屬性鈕＝丟、（API select(i,attr)）換預覽屬性
const cardAct = (duel, i) => { const c = cardAt(duel, i); return { kind: 'card', i, attr: i === 'ace' ? axisOf(duel) : E.topAttr(c), id: c.id }; };
const chipAct = (duel, i, attr) => { const c = cardAt(duel, i); return { kind: 'chip', i, attr: i === 'ace' ? axisOf(duel) : attr, id: c.id }; };
const shotAct = (duel, i, attr) => { const c = cardAt(duel, i); return { kind: 'throw', i, attr: i === 'ace' ? axisOf(duel) : attr, id: c.id }; };
// 這一手 pick 指的那一顆（{i, attr}）
function target(duel, pick) {
  if (pick === 'ace') return { i: 'ace', attr: axisOf(duel) };
  if (pick === 'blocked:o') return E.blockedChoice(duel, 'o');
  const i = idxOf(duel, pick.id); return i == null || i < 0 ? null : { i, attr: pick.attr };
}

// ---------------------------------------------------------------------------
// 一條路線（DOM 的順序：丟 → resolveTurn → 結算時講的步驟（盤面 hold）→ 分出勝負才 R.resolved → 下一手 handReady）
//   variant：'plain' 照手指點（點封面＝打開那張、點屬性鈕）｜'tap' 跟 duel.js 真的點一樣（card 帶 at 座標）｜'wrong' 每個操作步先點錯幾種｜'info' 每一步先開唱片資訊再關
function route(tier, bargain, variant = 'plain', o = {}) {
  const { run, duel } = tutDuel(tier, bargain, o.seedKey);
  const bargainOf = run.bag.slice(4);   // 特價箱挑的三張（照挑的順序）
  const R = TUT.createRunner(C, tier, duel, { engine: E });
  const out = { clashes: [], steps: [], blocked: 0, infoOk: 0, hpAfter: [], over: null, learnedAt: {}, hints: [] };
  const tag = tier + '/' + variant + '/' + (bargain || []).map(id => id.slice(0, 8)).join('+');
  const tryWrong = (a, why) => {
    const idx = R.idx, n = duel.n, st = R.state;
    const res = R.gate(a);
    ok(res === false, tag + ' ' + (R.cur() || {}).id + ' 擋住 ' + why, a);
    ok(R.idx === idx && R.state === st && duel.n === n, tag + ' 擋住後不前進 ' + why);
    ok(R.last && R.last.wrong === 'target', tag + ' 擋住時標記 wrong ' + why);
    out.blocked++;
  };
  const peek = () => {
    const idx = R.idx;
    ok(R.gate({ kind: 'info', where: 'e-rec' }) === true, tag + ' 看唱片資訊放行 ' + (R.cur() ? R.cur().id : '-'));
    ok(R.gate({ kind: 'close' }) === true, tag + ' 關唱片資訊放行');
    ok(R.idx === idx && R.state === 'run', tag + ' 看一眼唱片資訊不算完成、也不算錯');
    out.infoOk++;
  };
  let guard = 0;
  while (R.state === 'run' && guard++ < 60) {
    const s = R.begin(); if (!s) break;
    if (variant === 'info') peek();
    if (s.kind === 'say') {
      ok(!TUT.atResolve(s) || (out.clashes.length && s.hand === out.clashes.length), tag + ' ' + s.id + ' 結算時講的步驟只在剛結算完出現');
      if (variant === 'wrong') { tryWrong({ kind: 'card', i: 0, attr: 'o', id: duel.p.hand[0] && duel.p.hand[0].id }, '說明步點封面'); tryWrong({ kind: 'spread' }, '說明步送舊的 spread（v5 沒有了）'); }
      out.steps.push(s.id);
      if (s.learn) out.learnedAt[s.learn] = s.id;
      R.done();
      continue;
    }
    ok(s.kind === 'do', tag + ' ' + s.id + ' 只有說／做兩種');
    const al = s.allow || {};
    const want = target(duel, s.pick);
    ok(!!want, tag + ' ' + s.id + ' 手指指得到（' + JSON.stringify(s.pick) + '）');
    if (!al.throw) {
      eq(duel.p.hand.filter(Boolean).length, E.CFG.handSize, tag + ' ' + s.id + ' 第 ' + duel.n + ' 手：手上 ' + E.CFG.handSize + ' 張');
      eq(duel.e.hand.length, 3, tag + ' ' + s.id + ' 男子的暗手 3 張（店主 12-22 取消六手：他出掉的也回他牌堆底，最後兩手照樣三張）');
      if (s.pick === 'blocked:o' && bargainOf) {
        // 店主 12-10（主線驗收補）：第 5 手也出最高軸。手牌＝[特價箱第 2 張, 第 3 張, 禮物, 禮物, 特價箱第 1 張]：手指＝照這個順序第一張「冷門是最高軸」的；
        //   三張都不是（序章那一箱挑不出這種組合，這裡照樣走）＝退回最左那張
        const order5 = [bargainOf[1], bargainOf[2], bargainOf[0]];
        const want5 = order5.find(id => E.topAxes(C.cards[id]).includes('o')) || order5[0];
        ok(duel.p.hand[0].id === bargainOf[1] && want && duel.p.hand[want.i].id === want5, tag + ' 第 5 手手指＝特價箱裡冷門最高的那張（最左；沒有才是最左那張）', { want, want5, hand: duel.p.hand.map(c => c.id) });
        if (order5.some(id => E.topAxes(C.cards[id]).includes('o'))) ok(want && E.topAxes(duel.p.hand[want.i]).includes('o'), tag + ' 第 5 手出的冷門是那張的最高軸');
      }
    }
    if (!want) break;
    // 點手牌外面（收回）：教學中不放行、不算點錯、不前進
    { const idx = R.idx; ok(R.gate({ kind: 'collapse' }) === false && R.last.quiet === true && !R.last.wrong && R.idx === idx, tag + ' ' + s.id + ' 收回手牌：不放行、不罵'); }
    if (!al.throw) {                    // 點那一張（＝在那張打開）
      ok(TUT.isLift(s), tag + ' ' + s.id + ' 是點那張的步驟');
      if (variant === 'wrong') {
        const others = duel.p.hand.map((c, i) => i).filter(i => i !== want.i && duel.p.hand[i]);
        if (want.i !== 'ace' && duel.p.ace && !duel.p.aceUsed) tryWrong(cardAct(duel, 'ace'), '點名盤');
        if (others.length) { tryWrong(cardAct(duel, others[0]), '點別張的封面'); tryWrong(chipAct(duel, others[0], want.attr), '別張同色（API）'); }
        tryWrong(shotAct(duel, want.i, want.attr), '還沒浮起就丟');
      }
      const a = cardAct(duel, want.i);
      if (variant === 'tap') a.at = { x: 120, y: 560 };
      ok(R.gate(a) === true, tag + ' ' + s.id + ' 點手指那張（' + a.kind + '）', a);
      ok(R.last.final === true && R.state === 'run', tag + ' ' + s.id + ' 這步完成');
      out.steps.push(s.id);
      continue;
    }
    // 點那個屬性＝丟
    const p = R.pick;
    ok(p && p.i === want.i, tag + ' ' + s.id + ' 上一步點的就是手指那張', { p, want });
    if (variant === 'wrong') {
      const others = duel.p.hand.map((c, i) => i).filter(i => i !== want.i && duel.p.hand[i]);
      if (others.length) { tryWrong(cardAct(duel, others[0]), '丟之前換浮起別張'); tryWrong(shotAct(duel, others[0], want.attr), '丟別張'); }
      if (want.i !== 'ace') for (const a of ATTRS.filter(a => a !== want.attr)) tryWrong(shotAct(duel, want.i, a), '丟同張別色 ' + a);
      tryWrong({ kind: 'spread' }, '點屬性那步送舊的 spread');
    }
    out.hints.push(E.view(duel).hint.line);
    const plan = duel.plan;
    ok(R.gate(shotAct(duel, want.i, want.attr)) === true, tag + ' ' + s.id + ' 點屬性鈕＝丟');
    ok(R.last.commit === true && R.awaiting === true, tag + ' ' + s.id + ' 丟出去＝等結算');
    out.steps.push(s.id);
    if (s.learn) out.learnedAt[s.learn] = s.id;
    const act = actOf(want);
    const pv = E.preview(duel, act, { i: plan.idx, attr: plan.attr });
    const evs = E.resolveTurn(duel, act, {});
    const cl = evs.find(e => e.t === 'clash');
    if (!ok(!!cl, tag + ' 引擎收了第 ' + (out.clashes.length + 1) + ' 手', act)) break;
    out.clashes.push(cl);
    ok(pv.kind === cl.kind && pv.toE === cl.toE && pv.toP === cl.toP && pv.blocked === cl.blocked, tag + ' 第 ' + cl.n + ' 手：預告＝結算', { pv, cl });
    out.hpAfter.push([duel.p.hp, duel.e.hp]);
    // 盤面 hold 住，講結算時的步驟
    while (R.state === 'run' && TUT.atResolve(R.cur())) { const s2 = R.begin(); if (variant === 'info') peek(); out.steps.push(s2.id); if (s2.learn) out.learnedAt[s2.learn] = s2.id; R.done(); }
    const over = evs.find(e => e.t === 'over');
    if (over) { R.resolved(evs); out.over = over; break; }
    R.handReady();
  }
  out.learned = R.learnedIds.slice();
  out.state = R.state;
  out.duel = duel;
  out.tag = tag;
  return out;
}

// ---------------------------------------------------------------------------
section('C.tutorial：聲望 18、六手課表、劇本（他出的牌與色、提示、手牌）、三名盤的 expect', () => {
  eq(T.hp, 18, '教學場聲望 18');
  eq(C.enemies.man.hp, 10, '男子本身 10（直接開打）');
  eq(T.lessons, ['mirror', 'oc', 'ch', 'ho', 'block', 'ace'], '課表：比星數、冷剋經、經剋硬、硬剋冷、差 2 星剋不動、名盤');
  eq(T.plays.map(p => p.attr), ['c', 'c', 'h', 'o', 'c', 'c'], '他出 經→經→硬→冷→經→經');
  eq(T.hints, ['c5', 'c2', 'h2', 'o2', 'c4', 'c2'], '提示句照 §2.2.10');
  for (const t of TIERS) {
    const s = T.script[t];
    eq([...s.hand, ...s.draw].sort(), [...C.gifts[t]].sort(), t + ' 起手＋抽牌＝老闆四張');
    eq(s.pick.length, 6, t + ' pick 6 手');
    eq(s.hand.length + s.draw.length, 4, t + ' 劇本起手＋抽牌＝四張（第 5 張是特價箱挑的第 1 張）');
    eq(s.pick.slice(0, 4).map(p => p.id), [...s.hand, ...s.draw], t + ' 劇本的四張照出牌順序排（第 k 手出第 k 格）');
    const { run, duel, events } = tutDuel(t);
    eq([duel.e.hp, duel.p.hp], [18, E.CFG.playerHp], t + ' startFight(tutorial)：他 18、你 ' + E.CFG.playerHp);
    eq(duel.e.hand.length && duel.plan && duel.plan.attr, 'c', t + ' 第一手他打算出經典');
    eq(E.CFG.handSize, 5, '手牌 5 張（FIXLIST 11）');
    eq([E.CFG.enemyHand, duel.e.hand.length], [3, 3], t + ' 男子的暗手 3 張（CFG.enemyHand）');
    eq(duel.p.hand.map(c => c.id), s.hand.concat(run.bag.slice(4)).slice(0, E.CFG.handSize), t + ' 起手照劇本：四張＋特價箱挑的第 1 張');
    eq(duel.p.ace.id, C.aces[t], t + ' 名盤');
    ok(events.length && events[0].t === 'hand' && events[0].n === 1 && events[0].hint.line === 'c5', t + ' 開場事件 hand 1、提示 c5');
  }
  const run = E.newRun(C, { seedKey: 'skip', nightNo: 1, ace: 'pearl', prologue: true });
  const r = E.startFight(run, C, {});
  eq(r.duel.e.hp, 10, '直接開打：男子 10');
  eq(r.duel.script, null, '直接開打：沒有劇本');
});

// ---------------------------------------------------------------------------
const duelSrc = fs.readFileSync(path.join(LAB, 'duel.js'), 'utf8');
const tutSrc = fs.readFileSync(path.join(LAB, 'tutorial.js'), 'utf8');
// 目標名：duel.js 的 data-tut 名或 elByName 認得的前綴；'tile:' 是 tutorial.js 自己的前綴（那顆所在的整格）
function nameKnown(n) {
  if (n.startsWith('tile:')) return tutSrc.includes("'tile:'") && nameKnown(n.slice(5));
  for (const pre of ['chip:id:', 'chip:blocked:', 'card:id:', 'card:blocked:', 'chip:best:', 'card:best:']) if (n.startsWith(pre)) return duelSrc.includes("'" + pre + "'") || duelSrc.includes("startsWith('" + pre);
  return duelSrc.includes('data-tut="' + n + '"') || duelSrc.includes("'" + n + "'") || duelSrc.includes('"' + n + '"') || new RegExp('data-tut="\\$\\{isAce \\? \'' + n + '\'').test(duelSrc);
}
section('步驟資料：26 步、六手、≤25 字、禁用字、目標名＝duel.js、allow、三角邊、小卡 L1–L6', () => {
  const steps = T.steps;
  eq(steps.map(s => s.id), IDS, '26 步照順序');
  const FORBID = /——|—|派對|櫃台|卡片資訊|氣勢|輾壓|賭注|相生|割捨|七星回擊|霸權|點播|配件|脾氣|急了|看穿/;
  for (const s of steps) {
    const texts = typeof s.text === 'object' ? Object.values(s.text) : [s.text];
    ok(s.spread == null, s.id + ' 沒有 spread（v5 手風琴：沒有「點牌堆攤開」）');
    for (const t of texts) {
      ok(typeof t === 'string' && t.length > 0, s.id + ' 有台詞');
      ok(len(t) <= 25, s.id + ' ≤25 字（' + len(t) + '）：' + t);
      ok(!FORBID.test(t), s.id + ' 沒有禁用字：' + t);
      ok(!/[經冷硬](?![典門蕊])/.test(t.replace(/剋/g, '')) || /經典|冷門|硬蕊/.test(t), s.id + ' 屬性寫全名：' + t);
    }
    ok(s.tag === '新', s.id + ' tag 新');
    ok(['say', 'do'].includes(s.kind), s.id + ' 說或做');
    if (s.tri) eq(s.tri, TRI[s.id], s.id + ' 三角亮邊');
    else ok(!TRI[s.id], s.id + ' 要亮三角');
    if (s.kind === 'do') ok(s.allow && s.allow.pick === true && Object.keys(s.allow).every(k => k === 'pick' || k === 'throw'), s.id + ' 做的步驟：點那張（allow.pick）或點那個屬性＝丟（allow.pick＋throw）');
  }
  eq(steps.find(s => s.id === 'm2').text, '先出這張：點一下。', '第 1 手點那張那步：「先出這張：點一下。」（v5：點疊著那排露出來的那一條就打開）');
  ok(!steps.some(s => /攤開/.test(typeof s.text === 'object' ? Object.values(s.text).join('') : s.text)), '教學沒有一句說「攤開」');
  eq(Object.fromEntries(steps.filter(s => s.learn).map(s => [s.id, s.learn])), LEARN_AT, '學會的小卡在 m4／k3／c3／h3／b3／a3');
  eq(T.learned, LEARNED, '小卡 L1–L6＝§2.5.5');
  for (const v of Object.values(T.learned)) ok(len(v) <= 16 && !/霸權|配件/.test(v), '小卡 ≤16 字、沒有禁用字：' + v);
  eq(Object.keys(T.ui).sort(), ['learnedPrefix', 'learnedTitle', 'replay', 'skipTut', 'who', 'wrong'], 'ui 只剩用得到的鍵');
  for (const [k, v] of Object.entries(T.ui)) ok(len(v) <= 18, 'ui.' + k + ' ≤18');
  eq(T.ui.wrong, '先點我指的這裡。', '點錯的那句（e2e #20）');
  for (const t of TIERS) {
    const S = TUT.stepsFor(C, t), pick = T.script[t].pick;
    eq(S.map(s => s.hand), [1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6], t + ' 每步屬於第幾手');
    for (let h = 1; h <= 6; h++) eq(S.filter(s => s.hand === h && s.allow && s.allow.throw).length, 1, t + ' 第 ' + h + ' 手剛好一個「丟」');
    for (const s of S) {
      for (const n of [...(s.target || []), ...(s.point ? [s.point] : []), ...(s.look || []), ...(s.keep || [])]) {
        ok(n !== 'pick' && n !== 'tile:pick', t + ' ' + s.id + ' pick 都代入了：' + n);
        ok(nameKnown(n), t + ' ' + s.id + ' 目標名在 duel.js 裡：' + n);
      }
      const p = pick[s.hand - 1];
      if (s.kind === 'do' && !s.allow.throw) {        // 點那張（疊著時 tutorial.js 先指 'hand'）
        ok(TUT.isLift(s), t + ' ' + s.id + ' isLift');
        if (p === 'ace') { eq(s.allow, { ace: true }, t + ' ' + s.id + ' 第 6 手只放行名盤'); eq([s.target, s.point], [['card-ace'], 'card-ace'], t + ' ' + s.id + ' 洞＝名盤封面、手指指它'); }
        else if (p === 'blocked:o') { eq(s.allow, { card: { blocked: 'o' } }, t + ' ' + s.id + ' 第 5 手只放行 blockedChoice 那張'); eq([s.target, s.point], [['card:blocked:o'], 'card:blocked:o'], t + ' ' + s.id + ' 手指 card:blocked:o'); }
        else { eq(s.allow, { card: { id: p.id } }, t + ' ' + s.id + ' 只放行 pick 那張'); eq([s.target, s.point], [['card:id:' + p.id], 'card:id:' + p.id], t + ' ' + s.id + ' 洞＝那張封面、手指指它'); }
      }
      if (s.kind === 'do' && s.allow.throw) {         // 點那個屬性＝丟
        ok(!TUT.isLift(s) && TUT.isCommit(s), t + ' ' + s.id + ' isCommit');
        if (p === 'ace') { eq(s.allow, { throw: true, ace: true }, t + ' ' + s.id + ' 只放行名盤那顆'); eq([s.target, s.point, s.look], [['chip-ace'], 'chip-ace', ['card-ace']], t + ' ' + s.id + ' 洞＝名盤那顆、看得到名盤'); }
        else if (p === 'blocked:o') { eq(s.allow, { throw: true, chip: { blocked: 'o' } }, t + ' ' + s.id + ' 只放行 blockedChoice 那張的冷門'); eq([s.target, s.point, s.look], [['chip:blocked:o'], 'chip:blocked:o', ['card:blocked:o']], t + ' ' + s.id + ' 手指 chip:blocked:o'); }
        else { eq(s.allow, { throw: true, chip: { id: p.id, attr: p.attr } }, t + ' ' + s.id + ' 只放行那張那色'); eq([s.target, s.point, s.look], [['chip:id:' + p.id + ':' + p.attr], 'chip:id:' + p.id + ':' + p.attr, ['card:id:' + p.id]], t + ' ' + s.id + ' 洞＝那顆屬性鈕、看得到那張'); }
      }
    }
    eq(S.find(s => s.id === 'a3').text, T.steps.find(s => s.id === 'a3').text[t], t + ' a3 用這張名盤的那句');
  }
});

// ---------------------------------------------------------------------------
section('老闆說的話是真的：提示、點破的關鍵字、三相剋、剋中扣你那顆星、剋不動、名盤 7 星', () => {
  const hint = id => C.hints[id[0]].find(h => h.id === id);
  ok(T.steps.find(s => s.id === 'm1').target.includes('e-hint'), 'm1 指著提示句');
  const key1 = hint(T.hints[0]).key;
  ok(T.steps.find(s => s.id === 'm5').text.includes('『' + key1 + '』就是' + ZH[T.plays[0].attr]), 'm5 點破的關鍵字＝第 1 手提示句的 key（' + key1 + '）＋他出的色');
  ok(T.steps.find(s => s.id === 'b0').text.includes(hint(T.hints[4]).key), 'b0「這次是真正的百大專輯」＝第 5 手提示句的 key');
  for (const [id, h] of [['k0', 1], ['c0', 2], ['h0', 3]]) ok(T.steps.find(s => s.id === id).text.startsWith('『' + hint(T.hints[h]).key + '』'), id + ' 說明點破第 ' + (h + 1) + ' 手提示句的 key（' + hint(T.hints[h]).key + '）');
  for (const id of ['k0', 'c0', 'h0', 'b0']) ok(T.steps.find(s => s.id === id).target.includes('e-hint'), id + ' 指著提示句');
  ok(T.steps.find(s => s.id === 'h4').target.includes('tri') && TUT.atResolve(T.steps.find(s => s.id === 'h4')), 'h4 指相剋圖、結算時講');
  eq(hint(T.hints[4]).key, key1, '第 5 手的關鍵字跟第 1 手點破的一樣（又是）');
  eq([BEATS.o, BEATS.c, BEATS.h], ['c', 'h', 'o'], '冷剋經、經剋硬、硬剋冷');
  ok(T.steps.find(s => s.id === 'k3').text.includes('冷門剋經典') && T.plays[1].attr === 'c', 'k3 冷門剋經典，他第 2 手出經典');
  ok(T.steps.find(s => s.id === 'c3').text.startsWith('經典剋硬蕊') && T.plays[2].attr === 'h', 'c3 經典剋硬蕊，他第 3 手出硬蕊');
  ok(T.steps.find(s => s.id === 'h3').text.startsWith('硬蕊剋冷門') && T.plays[3].attr === 'o', 'h3 硬蕊剋冷門，他第 4 手出冷門');
  for (const t of TIERS) {
    const r = route(t, null);
    const [c1, c2, , , c5, c6] = r.clashes;
    ok(c1.pAttr === c1.eAttr && c1.kind === 'mirrorWin', t + ' m4「同色就比星數，多的扣差額」：第 1 手同色、比星', c1);
    eq(c1.toE, c1.pStar - c1.eStar, t + ' m4 多的扣差額');
    ok(c2.kind === 'counter' && c2.toE === c2.pStar, t + ' k3「剋中：用你那顆星扣他」', c2);
    ok(c5.kind === 'mirrorLose' && c5.blocked === 'gap' && c5.eStar - c5.pStar >= 2 && c5.toP === c5.eStar - c5.pStar, t + ' b3／b4「他高你 2 星以上，戳不動」「剋不動，就改比星數」', c5);
    eq(c6.pStar, 7, t + ' a1「名盤：7 星」');
    eq(E.CFG.aceStar, 7, '名盤 7 星');
  }
  const a3 = T.steps.find(s => s.id === 'a3').text;
  const hall = route('hall', null).clashes[5], pearl = route('pearl', null).clashes[5], heresy = route('heresy', null).clashes[5];
  ok(hall.kind === 'mirrorWin' && hall.pAttr === hall.eAttr && a3.hall.includes(hall.pStar + ' 比 ' + hall.eStar) && a3.hall.includes('−' + hall.toE), '殿堂 a3：' + a3.hall, hall);
  ok(pearl.kind === 'counter' && a3.pearl.includes('−' + pearl.toE) && a3.pearl.startsWith(ZH[pearl.pAttr] + '剋' + ZH[pearl.eAttr]), '流亡 a3：' + a3.pearl, pearl);
  ok(heresy.kind === 'mirrorWin' && heresy.by === 'e' && heresy.blocked && a3.heresy.startsWith(ZH[heresy.eAttr] + '剋' + ZH[heresy.pAttr]) && a3.heresy.includes('−' + heresy.toE), '異端 a3（COPY-04：跟另外兩種一樣寫出扣多少）：' + a3.heresy, heresy);
});

// ---------------------------------------------------------------------------
section('三名盤 × 特價箱 C(n,3) 種挑法 × {照做、真的點、點錯、看唱片資訊}：26 步走完、每手＝expect、第 6 手 KO、學到 L1–L6', () => {
  // 店主 11-16 特價箱換牌（12–15 張，每張最高 ≤3、加總 ≤5）：原本 9 張 84 種；現在 n 張 C(n,3) 種，全部照樣走
  const nP = POOL.length;
  ok(nP >= 12 && nP <= 15, '特價箱 12–15 張，現在 ' + nP);
  eq(COMBOS.length, nP * (nP - 1) * (nP - 2) / 6, '特價箱 ' + nP + ' 張挑 3＝C(' + nP + ',3) 種');
  let n = 0;
  for (const t of TIERS) for (let k = 0; k < COMBOS.length; k++) {
    for (const variant of ['plain', 'tap', 'wrong', 'info']) {
      // 挑的順序也換一換（照挑的順序抽）
      const combo = k % 2 ? COMBOS[k].slice().reverse() : COMBOS[k];
      const r = route(t, combo, variant, { seedKey: 'tut-' + t + '-' + k });
      const exp = T.expect[t];
      n++;
      eq(r.steps, IDS, r.tag + ' 26 步照順序');
      eq(r.clashes.length, 6, r.tag + ' 打 6 手');
      r.clashes.forEach((cl, h) => {
        const x = exp[h];
        ok(cl.kind === x.kind && (x.toE == null || cl.toE === x.toE) && (h === 4 || cl.toP === x.toP) && (x.blocked == null || cl.blocked === x.blocked), r.tag + ' 第 ' + (h + 1) + ' 手＝expect', { cl: { kind: cl.kind, toE: cl.toE, toP: cl.toP, blocked: cl.blocked }, x });
        eq(cl.eCard.id, T.plays[h].id, r.tag + ' 第 ' + (h + 1) + ' 手他出的牌照劇本');
      });
      const c5 = r.clashes[4];
      ok(c5 && combo.includes(c5.pCard.id) && c5.pAttr === 'o' && c5.pStar <= 3 && c5.toP === 5 - c5.pStar, r.tag + ' 第 5 手：特價箱那張冷 ≤3 → 剋不動、你 −(5−冷)', c5);
      eq(r.hints, T.hints, r.tag + ' 每手提示句照劇本');
      ok(r.hpAfter.slice(0, 5).every(([, eh]) => eh > 0), r.tag + ' 前 5 手不 KO');
      ok(r.over && r.over.win === true && r.over.by === 'hp' && r.clashes.length === 6, r.tag + ' 第 6 手名盤 KO', r.over);
      ok(r.clashes[5].ace === true, r.tag + ' 第 6 手丟的是名盤');
      ok(r.hpAfter.every(([ph]) => ph > 0), r.tag + ' 你沒倒');
      eq(r.state, 'done', r.tag + ' 教學完成');
      eq(r.learned, ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'], r.tag + ' 六張小卡照順序');
      eq(r.learnedAt, Object.fromEntries(Object.entries(LEARN_AT).map(([k, v]) => [v, k])), r.tag + ' 小卡在對的步驟學到');
      if (variant === 'wrong') ok(r.blocked >= 40, r.tag + ' 點錯都被擋（' + r.blocked + ' 次）');
      if (variant === 'info') ok(r.infoOk >= 18, r.tag + ' 每一步都能看唱片資訊（' + r.infoOk + ' 次）');
    }
  }
  eq(n, 3 * COMBOS.length * 4, '路線數 3 名盤 × ' + COMBOS.length + ' 種 × 4 種點法');
});

// ---------------------------------------------------------------------------
section('擋錯招（e2e #20 的純邏輯版）：第 1 手點別張／名盤、點同張別色、第 5 手點不是 blockedChoice 的那張 → 不前進、標 wrong；收回手牌不罵', () => {
  for (const t of TIERS) {
    const { duel } = tutDuel(t);
    const R = TUT.createRunner(C, t, duel, { engine: E });
    R.begin(); R.done();                                   // m1
    eq(R.cur().id, 'm2', t + ' 到 m2');
    R.begin();
    const w = target(duel, T.script[t].pick[0]);
    for (const a of [cardAct(duel, (w.i + 1) % duel.p.hand.length), cardAct(duel, 'ace'), chipAct(duel, (w.i + 1) % duel.p.hand.length, 'c'), shotAct(duel, w.i, 'c')])
      eq(R.gate(a), false, t + ' m2 擋 ' + JSON.stringify(a));
    eq([R.cur().id, duel.n, R.state], ['m2', 1, 'run'], t + ' 被擋後還在 m2、引擎第 1 手');
    eq(R.last.wrong, 'target', t + ' 標 wrong');
    eq([R.gate({ kind: 'collapse' }), R.last.quiet, R.cur().id], [false, true, 'm2'], t + ' 收回手牌：不放行、不罵');
    eq([R.gate({ kind: 'spread' }), R.cur().id], [false, 'm2'], t + ' m2 舊的 spread：擋、還在 m2');
    ok(R.gate(cardAct(duel, w.i)) && R.cur().id === 'm3', t + ' m2 點那張 → m3');
    R.begin();
    for (const a of ATTRS.filter(a => a !== w.attr).map(a => shotAct(duel, w.i, a)).concat([cardAct(duel, (w.i + 1) % duel.p.hand.length), { kind: 'spread' }]))
      eq(R.gate(a), false, t + ' m3 擋 ' + JSON.stringify(a));
    eq(R.cur().id, 'm3', t + ' 被擋後還在 m3');
    // 等結算時點封面／屬性／手牌：擋；看唱片資訊：放行
    R.gate(shotAct(duel, w.i, w.attr));
    ok(R.awaiting, t + ' 丟出去之後在等結算');
    eq(R.gate(chipAct(duel, 0, 'c')), false, t + ' 等結算時點屬性：擋');
    eq(R.gate(cardAct(duel, 0)), false, t + ' 等結算時點封面：擋');
    eq(R.gate({ kind: 'collapse' }), false, t + ' 等結算時收回手牌：擋');
    eq(R.gate({ kind: 'info', where: 'slot-e' }), true, t + ' 等結算時看唱片資訊：放行');
  }
  // 第 5 手：手牌三張特價箱都冷 ≤3（都會剋不動），手指只指 blockedChoice 那張（最左；這裡挑三張經典色的＝沒有冷門最高的，退回最左那張。有冷門最高的那條在下面）
  const { duel } = tutDuel('pearl', [POOL[0], POOL[3], POOL[1]]);
  for (let h = 0; h < 4; h++) { const p = target(duel, T.script.pearl.pick[h]); E.resolveTurn(duel, actOf(p), {}); }
  eq(duel.n, 5, '第 5 手');
  const R5 = TUT.createRunner(C, 'pearl', duel, { engine: E });
  eq(R5.cur().id, 'b0', '重掛在 b0（第 5 手的說明）');
  R5.begin(); R5.done();
  eq(R5.cur().id, 'b1', '說明講完到 b1');
  R5.begin();
  const b = E.blockedChoice(duel, 'o');
  ok(b && b.i === 0, 'blockedChoice＝最左那張', b);
  eq(R5.gate(cardAct(duel, 1)), false, 'b1 點別張：擋');
  eq(R5.gate(cardAct(duel, 0)), true, 'b1 點 blockedChoice 那張：放行');
  R5.begin();
  eq(R5.cur().id, 'b2', '到 b2');
  eq(R5.gate(shotAct(duel, 0, 'c')), false, 'b2 那張的經典：擋');
  eq(R5.gate(shotAct(duel, 1, 'o')), false, 'b2 別張的冷門：擋');
  eq(R5.gate(shotAct(duel, 0, 'o')), true, 'b2 那張的冷門：放行（丟）');
});

// ---------------------------------------------------------------------------
section('第 5 手也出最高軸（店主 12-10「牌主要是看數據最高的」）：手指跳過冷門不是最高的、指冷門最高的那張；序章那一箱任挑三張都挑得到', () => {
  // 挑 [Oasis（經典 3）、The Strokes（經典 2）、Megadeth《Risk》（經典 2＝冷門 2）]：第 5 手手牌＝[Strokes, Risk, 禮物, 禮物, Oasis] → 手指指第 2 格的 Risk
  const isTopO = id => E.topAxes(C.cards[id]).includes('o');
  const pick3 = [POOL.find(id => !isTopO(id)), POOL.filter(id => !isTopO(id))[1], POOL.find(id => isTopO(id) && E.topAxes(C.cards[id]).length > 1)];
  ok(pick3.every(Boolean), '特價箱找得到兩張冷門不是最高的、一張冷門並列最高的', pick3);
  for (const t of TIERS) {
    ok(T.script[t].top === true, t + ' 劇本帶 top');
    const { duel } = tutDuel(t, pick3);
    ok(duel.script && duel.script.top === true, t + ' 對決的劇本帶 top');
    for (let h = 0; h < 4; h++) E.resolveTurn(duel, actOf(target(duel, T.script[t].pick[h])), {});
    eq(duel.n, 5, t + ' 第 5 手');
    const b = E.blockedChoice(duel, 'o');
    ok(b && b.i === 1 && duel.p.hand[1].id === pick3[2], t + ' 手指＝第 2 格那張冷門並列最高的（最左那張冷門只有 1，跳過）', { b, hand: duel.p.hand.map(c => c && c.id) });
    const R5 = TUT.createRunner(C, t, duel, { engine: E });
    R5.begin(); R5.done(); R5.begin();
    eq(R5.cur().id, 'b1', t + ' 到 b1');
    eq(R5.gate(cardAct(duel, 0)), false, t + ' b1 點最左那張（冷門不是最高）：擋');
    eq(R5.gate(cardAct(duel, 1)), true, t + ' b1 點冷門最高的那張：放行');
    const evs5 = E.resolveTurn(duel, { i: 1, attr: 'o' }, {});
    const cl = (Array.isArray(evs5) ? evs5 : (evs5 && evs5.events) || []).find(e => e.t === 'clash');
    ok(cl && cl.blocked === 'gap' && cl.toP === 5 - C.cards[pick3[2]].o && cl.toE === 0, t + ' 剋不動：你扣 5−冷門星', cl && { blocked: cl.blocked, toP: cl.toP, toE: cl.toE });
  }
  // 劇本沒帶 top（基準那份）＝照舊最左那張
  { const { duel } = tutDuel('hall', pick3); delete duel.script.top;
    for (let h = 0; h < 4; h++) E.resolveTurn(duel, actOf(target(duel, T.script.hall.pick[h])), {});
    const b = E.blockedChoice(duel, 'o'); ok(b && b.i === 0, '劇本沒帶 top：照舊最左那張', b); }
  // 序章那一箱：冷門色 4 張＋另外兩色各 1 張 → 20 種挑法每一種都有一張冷門最高的；不是序章的一趟照舊每色 2 張
  let nBin = 0;
  for (const t of TIERS) for (let k = 0; k < 40; k++) {
    const run = E.newRun(C, { seedKey: 'tut-bin-' + k, runNo: 1, ace: t, prologue: true });
    const bin = run.shop.bargain;
    eq([bin.length, bin.filter(isTopO).length >= 4, bin.map(id => E.bargainLane(C.cards[id])).sort().join('')], [6, true, 'choooo'], t + ' 序章那一箱＝冷門色 4＋經典 1＋硬蕊 1（種子 ' + k + '）');
    for (let a = 0; a < 6; a++) for (let b2 = a + 1; b2 < 6; b2++) for (let c = b2 + 1; c < 6; c++) { nBin++; ok([bin[a], bin[b2], bin[c]].some(isTopO), t + ' 種子 ' + k + ' 挑 ' + a + b2 + c + '：有一張冷門最高的'); }
    const again = E.newRun(C, { seedKey: 'tut-bin-' + k, runNo: 2, ace: t, prologue: false });
    eq(again.shop.bargain.map(id => E.bargainLane(C.cards[id])).sort().join(''), 'cchhoo', t + ' 再挑戰一趟照舊每色 2 張（種子 ' + k + '）');
  }
  eq(nBin, 3 * 40 * 20, '序章那一箱 20 種挑法 × 120 箱都驗過');
});

// ---------------------------------------------------------------------------
section('重掛：依 duel.n 接到那一手（1 m1、2 k0、3 c0、4 h0、5 b0、6 a1），前面的小卡算學過、不飛', () => {
  const firstOf = { 1: 'm1', 2: 'k0', 3: 'c0', 4: 'h0', 5: 'b0', 6: 'a1' };
  const before = { 1: [], 2: ['L1'], 3: ['L1', 'L2'], 4: ['L1', 'L2', 'L3'], 5: ['L1', 'L2', 'L3', 'L4'], 6: ['L1', 'L2', 'L3', 'L4', 'L5'] };
  for (const t of TIERS) {
    const { duel } = tutDuel(t);
    for (let h = 1; h <= 6; h++) {
      const R = TUT.createRunner(C, t, duel, { engine: E });
      eq(R.cur() && R.cur().id, firstOf[h], t + ' n=' + h + ' → ' + firstOf[h]);
      eq(R.learnedIds, before[h], t + ' n=' + h + ' 前面的小卡算學過');
      eq(R.learnQ, [], t + ' n=' + h + ' 重掛不飛小卡');
      if (h === 6) break;
      E.resolveTurn(duel, actOf(target(duel, T.script[t].pick[h - 1])), {});
    }
    const steps = TUT.stepsFor(C, t);
    for (let h = 1; h <= 6; h++) eq(steps[TUT.stepForHand(steps, h)].id, firstOf[h], t + ' stepForHand(' + h + ')');
    eq(TUT.stepForHand(steps, 7), steps.length, t + ' stepForHand(7)＝結束');
    eq(TUT.createRunner(C, t, duel, { engine: E, from: 2 }).cur().id, 'k0', t + ' from 可以指定那一手');
  }
});

// ---------------------------------------------------------------------------
section('跳過、放手、輸了：狀態、gate 全放行', () => {
  const { duel } = tutDuel('pearl');
  const R = TUT.createRunner(C, 'pearl', duel, { engine: E });
  R.skip();
  eq(R.state, 'skipped', 'skip → skipped');
  eq(R.gate({ kind: 'chip', i: 2, attr: 'h', id: 'x' }), true, '跳過之後 gate 全放行');
  ok(!('forcedAttr' in R), 'v3 的 forcedAttr 拿掉了（他出什麼由引擎的 script 決定）');
  R.skip(); eq(R.state, 'skipped', '再 skip 一次不變');
  const R2 = TUT.createRunner(C, 'hall', tutDuel('hall').duel, { engine: E });
  R2.release(); eq(R2.state, 'released', 'release → released');
  const R3 = TUT.createRunner(C, 'hall', tutDuel('hall').duel, { engine: E });
  R3.resolved([{ t: 'clash' }, { t: 'over', win: false, by: 'hp' }]);
  eq(R3.state, 'released', '教學中輸了 → 放手（不會發生，但要收得乾淨）');
  const R4 = TUT.createRunner(C, 'hall', tutDuel('hall').duel, { engine: E });
  R4.resolved([{ t: 'over', win: true, by: 'hp' }]);
  eq([R4.state, R4.learnedIds], ['done', ['L1', 'L2', 'L3', 'L4', 'L5', 'L6']], '教學中贏了 → 完成、小卡全學到');
  R.resolved([{ t: 'over', win: true }]); eq(R.state, 'skipped', '跳過之後的結算不改狀態');
  // 跳過之後自由打：引擎照劇本出牌，隨便打也打得完
  const d = tutDuel('heresy').duel;
  const rr = E.makeRng(5);
  for (let g = 0; g < 12 && !d.over; g++) E.resolveTurn(d, E.policies.thoughtful(d, rr, {}, C), {});
  ok(!!d.over, '跳過之後自由打得完', d.over);
});

// ---------------------------------------------------------------------------
// 店主 12-10（v7 試玩回饋二）：「牌除非數值都一樣很高不然主要是看數據最高的」
section('教學每一手出最高軸：他的六手、你的第 1–4 手（老闆四張）出的屬性＝那張最高的那一軸（並列最高才可以挑）；第 6 手名盤', () => {
  const top = c => Math.max(c.c, c.o, c.h);
  C.tutorial.plays.forEach((p, k) => { const c = C.cards[p.id]; ok(c && c[p.attr] === top(c), '他第 ' + (k + 1) + ' 手 ' + p.id + ' 出 ' + p.attr + '＝最高軸', c && { c: c.c, o: c.o, h: c.h }); });
  for (const t of ['hall', 'pearl', 'heresy']) {
    const S = C.tutorial.script[t];
    S.pick.slice(0, 4).forEach((p, k) => { const c = C.cards[p.id]; ok(c && c[p.attr] === top(c), t + ' 你第 ' + (k + 1) + ' 手 ' + p.id + ' 出 ' + p.attr + '＝最高軸', c && { c: c.c, o: c.o, h: c.h }); });
    eq(S.pick.slice(0, 4).map(p => p.attr), ['c', 'o', 'c', 'h'], t + ' 前四手的屬性照課表（比星數、冷剋經、經剋硬、硬剋冷）');
    const A = C.cards[C.aces[t]]; ok(A[E.TIER_AXIS[t]] === 7 && top(A) === 7, t + ' 名盤那軸 7 星');
    const four = C.tutorial.expect[t].slice(0, 4).reduce((a, x) => a + x.toE, 0);
    eq(four, 16, t + ' 前四手他扣 16（< ' + C.tutorial.hp + '，第 6 手名盤才倒）');
  }
});

// ---------------------------------------------------------------------------
section('matches／chipOk：點那張認 id／blocked／ace；點屬性（丟）要是那張那色', () => {
  const { duel } = tutDuel('hall');
  const R = TUT.createRunner(C, 'hall', duel, { engine: E });
  const ctx = R.context();
  const S = TUT.stepsFor(C, 'hall');
  const k1 = S.find(s => s.id === 'k1'), k2 = S.find(s => s.id === 'k2'), m2 = S.find(s => s.id === 'm2'), m3 = S.find(s => s.id === 'm3');
  const kf = "甜梅號|金光之鄉", low = "daft punk|random access memories";   // 店主 11-13：殿堂那組換成有名的（第 1 手 Random Access Memories）；店主 12-10：第 2 手換成冷門最高的（教學每一手出最高軸；2027-01-01 店主挑的《金光之鄉》）
  const iKF = idxOf(duel, kf), iLow = idxOf(duel, low);
  ok(TUT.matches(m2, cardAct(duel, iLow), ctx), 'm2 點 Random Access Memories 的封面：放行');
  ok(!TUT.matches(m2, cardAct(duel, iKF), ctx), 'm2 點別張：擋');
  ok(!TUT.matches(m2, shotAct(duel, iLow, 'c'), ctx), 'm2 還沒浮起就丟：擋');
  eq(E.topAttr(C.cards[kf]), 'o', '《金光之鄉》的 topAttr 是冷門（第 2 手出的就是最高軸）');
  ok(TUT.matches(k1, cardAct(duel, iKF), ctx), 'k1 點《金光之鄉》的封面：放行');
  ok(TUT.matches(k2, shotAct(duel, iKF, 'o'), ctx), 'k2 點《金光之鄉》的冷門：放行');
  ok(!TUT.matches(k2, shotAct(duel, iKF, 'c'), ctx), 'k2 點《金光之鄉》的經典（不是手指指的那一顆）：擋');
  ok(!TUT.matches(m3, shotAct(duel, iKF, 'c'), ctx), 'm3 丟別張：擋');
  ok(TUT.matches(m3, shotAct(duel, iLow, 'c'), ctx), 'm3 丟 Random Access Memories 的經典：放行');
  ok(TUT.matches({ allow: { ace: true } }, { kind: 'card', i: 'ace', attr: 'c', id: C.aces.hall }, ctx), 'allow.ace：點名盤封面');
  ok(TUT.matches({ allow: { throw: true, ace: true } }, { kind: 'throw', i: 'ace', attr: 'c', id: C.aces.hall }, ctx) && !TUT.matches({ allow: { throw: true, ace: true } }, shotAct(duel, 0, 'c'), ctx), 'allow throw＋ace：只丟名盤');
  ok(!TUT.matches({ allow: { ace: true } }, cardAct(duel, 0), ctx), 'allow.ace：點別張擋');
  const bk = { o: { i: 2, attr: 'o' } };
  ok(TUT.matches({ allow: { card: { blocked: 'o' } } }, cardAct(duel, 2), Object.assign({}, ctx, { blocked: bk })) && !TUT.matches({ allow: { card: { blocked: 'o' } } }, cardAct(duel, 1), Object.assign({}, ctx, { blocked: bk })), 'allow.card.blocked：只認 blockedChoice 那張');
  ok(!TUT.matches({ allow: { card: { blocked: 'o' } } }, cardAct(duel, 2), Object.assign({}, ctx, { blocked: { c: null, o: null, h: null } })), 'blocked 沒有那張：擋');
  ok(!TUT.matches({ allow: { throw: true, chip: { blocked: 'o' } } }, shotAct(duel, 0, 'o'), Object.assign({}, ctx, { blocked: { c: null, o: null, h: null } })), 'blocked 沒有那張：丟也擋');
  ok(!TUT.matches(m2, { kind: 'info', where: 'e-rec' }, ctx), '沒有 allow.info 的步驟：看唱片資訊不算完成這步');
  ok(!TUT.matches(m2, { kind: 'spread' }, ctx) && TUT.isLift(m2) && !TUT.isLift(m3), 'spread 不放行（v5 沒有了）；m2 是點那張的步驟');
  ok(!TUT.matches(null, chipAct(duel, 0, 'o'), ctx) && !TUT.matches(m2, null, ctx), 'null 安全');
  // v3 的 {i:'best'|'any'} 照收
  ok(TUT.chipOk({ i: 'any', attr: 'h' }, { kind: 'chip', i: 1, attr: 'h' }, ctx) && !TUT.chipOk({ i: 'any', attr: 'h' }, { kind: 'chip', i: 1, attr: 'o' }, ctx), 'v3 {i:any} 照收');
});

// ---------------------------------------------------------------------------
section('重看教學：包包＝老闆四張＋特價箱 c／o／h 各第一張（或上次序章挑的三張）；照劇本打得完', () => {
  for (const t of TIERS) {
    const def = TUT.replayBag(C, t, null, E);
    const firsts = ATTRS.map(a => POOL.find(id => E.topAttr(C.cards[id]) === a));
    eq(def, C.gifts[t].concat(firsts), t + ' 預設：禮物＋特價箱 c、o、h 各第一張');
    const last = [POOL[8], POOL[2], POOL[4]];
    eq(TUT.replayBag(C, t, last, E), C.gifts[t].concat(last), t + ' 上次序章挑的三張（照挑的順序）');
    for (const bad of [[POOL[0], POOL[0], POOL[1]], [POOL[0], 'no-such-card', POOL[1]], [POOL[0]], 'x', [C.gifts[t][0], POOL[1], POOL[2]]])
      eq(TUT.replayBag(C, t, bad, E), def, t + ' 上次挑的不合法 → 預設 ' + JSON.stringify(bad).slice(0, 40));
    for (const lb of [null, last]) {
      const rp = TUT.replayDuel(C, t, 7, E, { bargain: lb });
      eq([rp.duel.e.hp, rp.duel.p.hp], [18, E.CFG.playerHp], t + ' 重看教學那場：他 18、你 ' + E.CFG.playerHp);
      eq(rp.duel.p.hand.map(c => c.id), T.script[t].hand.concat(TUT.replayBag(C, t, lb, E).slice(4)).slice(0, E.CFG.handSize), t + ' 重看教學起手一樣（四張＋特價箱第 1 張）');
      eq(rp.duel.p.relics, [], t + ' 重看教學沒有發燒配件');
      // 照教學走一遍（用 runner、跟真的一樣）
      const R = TUT.createRunner(C, t, rp.duel, { engine: E });
      const clashes = [];
      for (let g = 0; g < 60 && R.state === 'run'; g++) {
        const s = R.begin(); if (!s) break;
        if (s.kind === 'say') { R.done(); continue; }
        const w = target(rp.duel, s.pick);
        if (!s.allow.throw) { R.gate(cardAct(rp.duel, w.i)); continue; }
        R.gate(shotAct(rp.duel, w.i, w.attr));
        const evs = E.resolveTurn(rp.duel, actOf(w), {});
        clashes.push(evs.find(e => e.t === 'clash'));
        while (R.state === 'run' && TUT.atResolve(R.cur())) { R.begin(); R.done(); }
        const over = evs.find(e => e.t === 'over');
        if (over) { R.resolved(evs); break; }
        R.handReady();
      }
      eq(clashes.map(c => c.kind), T.expect[t].map(x => x.kind), t + ' 重看教學（' + (lb ? '上次挑的' : '預設') + '）每手照 expect');
      ok(rp.duel.over && rp.duel.over.win && clashes.length === 6, t + ' 重看教學第 6 手 KO');
    }
  }
});

// ---------------------------------------------------------------------------
section('tutorial.js 在 Node 只輸出純邏輯，不碰 DOM／localStorage；v3 的機制不回來', () => {
  ok(!/localStorage/.test(tutSrc.replace(/\/\/.*$/gm, '')), 'tutorial.js 不碰 localStorage（存檔交給 ui.js）');
  for (const k of ['stepsFor', 'pickSpec', 'createRunner', 'matches', 'chipOk', 'stepForHand', 'atResolve', 'isCommit', 'replayBag', 'replayDuel', 'TIERS']) ok(k in TUT, 'core 匯出 ' + k);
  ok(!('startDuelLesson' in TUT), 'Node 不輸出瀏覽器 API');
  for (const w of ['forcedAttr', 'e-stars', 'e-habit', 'C.junk', 'habit', 'forcedCell', 'openSheetKind', 'qi6']) ok(!tutSrc.replace(/\/\/.*$/gm, '').includes(w), 'tutorial.js 沒有舊的 ' + w);
});

// ===========================================================================
// v10：第 7 手教輔助牌（C.v9.ace.tut；engine.tutOf）：名盤不佔手，播完照樣出一張
// v12（2026-12-23）：七手整個換新劇本——字與步驟全部換掉（C.tutorial.steps 一個字不動，?v9=0、?apex=0 照舊用舊的）、第 4 手自己挑、字裡的數字用算的。
//   這裡驗資料與走法（每一條特價箱挑法 × 照做／點錯／看唱片資訊）；第 4 手、冷門流第 7 手「每一張挑得下去的」全部走一遍在 test/v12-t.test.mjs
// ===========================================================================
C.v9.ace.on = true;
const U12 = C.v9.ace.tut;
const ALL12 = ['s1a', 's1b', 's1c', 's1d', 's1e', 's2a', 's2b', 's2c', 's3a', 's3b', 's3c', 's4a', 's4b', 's4c', 's4d', 's4e', 's4f', 's5a', 's5b', 's5c', 's5d', 's6a', 's6b', 's6c', 's6d', 's6e', 's7a', 's7b', 's7c', 's7d', 's7e', 's7f', 's7g', 's7h', 's7i', 's7j', 's7k'];
const SIX12 = { hall: ['s7b', 's7c', 's7d', 's7e', 's7f', 's7i'], pearl: ['s7b', 's7c', 's7d', 's7g', 's7h', 's7j', 's7k'], heresy: ['s7a', 's7b', 's7c', 's7d', 's7e', 's7f', 's7i'] };
const IDS10 = Object.fromEntries(TIERS.map(t => [t, ALL12.slice(0, 26).concat(SIX12[t])]));      // 那一派的步驟（有的步驟有條件，那一場用不到就跳過）
const LEARN10 = { s1e: 'L1', s2c: 'L2', s3c: 'L3', s4e: 'L4', s6d: 'L5', s7i: 'L6', s7j: 'L6', s7k: 'L6' };
const NEW_LEARNED = { L1: '同一種比星數，差幾顆就扣幾點', L5: '差 2 星以上：剋不動，改比星數', L6: '名盤一場播一次，播完照樣出一張' };
const HP10 = { hall: 22, pearl: 23, heresy: 23 };
const apexAct = op => ({ kind: 'apex', op, id: 'ace' });
// 序章那一箱：冷門 4、經典 1、硬蕊 1（engine bargainLane）→ 挑三張最多一張經典、一張硬蕊。重看教學用的也是序章挑的那三張
const LANE = id => E.bargainLane(C.cards[id]);
const REAL = COMBOS.filter(x => x.filter(id => LANE(id) === 'c').length <= 1 && x.filter(id => LANE(id) === 'h').length <= 1);
// 序章那一趟：背包＝老闆送的五張（E.newRun 給的）＋特價箱挑的三張
function tutDuel10(tier, bargain, seedKey) {
  const run = E.newRun(C, { seedKey: seedKey || ('tut10-' + tier), nightNo: 1, ace: tier, prologue: true });
  const five = run.bag.slice();
  run.bag = five.concat(bargain || run.shop.bargain.slice(0, 3));
  run.shop.bargainPicked = true;
  const r = E.startFight(run, C, { tutorial: true });
  return { run, five, duel: r.duel, events: r.events };
}
// 劇本第 n 手照手指出的那一張（pick 的寫法照 C.tutorial.script）
function target10(duel, pick) {
  if (pick === 'last:o') { const i = TUT.lastIdx(duel); return i == null ? null : { i, attr: 'o' }; }
  return target(duel, pick);
}
const rawTag = (d, i, a) => E.v9Tag(d, { i, attr: a }, 'raise');
// 走一條：o.k4／o.k6＝自己挑那兩步挑第幾張收得下去的（沒給＝手指會指的那張）
function route10(tier, bargain, variant = 'plain', o = {}) {
  const { run, five, duel } = tutDuel10(tier, bargain, o.seedKey);
  const T10 = E.tutOf(C, tier), P = duel.p;
  const R = TUT.createRunner(C, tier, duel, { engine: E });
  const tag = 'v12 ' + tier + '/' + variant + '/' + (bargain || []).map(id => id.slice(0, 8)).join('+');
  const out = { run, five, duel, R, tag, steps: [], texts: {}, clashes: [], hpAfter: [], blocked: 0, learnedAt: {}, apex: null, hints: [], words: [], chose: {} };
  const no = (a, why) => { const idx = R.idx, n = duel.n; ok(R.gate(a) === false && R.idx === idx && duel.n === n && R.state === 'run', tag + ' ' + (R.cur() || {}).id + ' 擋住 ' + why, a); out.blocked++; };
  let free = null;
  for (let guard = 0; R.state === 'run' && guard < 80; guard++) {
    if (!R.settle()) break;
    const s = R.begin(); if (!s) break;
    if (variant === 'info') { const idx = R.idx; ok(R.gate({ kind: 'info', where: 'e-rec' }) === true && R.gate({ kind: 'close' }) === true && R.idx === idx, tag + ' ' + s.id + ' 看唱片資訊放行、不前進'); }
    out.steps.push(s.id); out.texts[s.id] = R.textOf(s); out.words[duel.n - 1] = R.words();
    if (s.kind === 'say') {
      if (variant === 'wrong') { no(cardAct(duel, 0), '說明步點封面'); if (!P.aceUsed) no(apexAct('open'), '說明步點名盤'); }
      if (s.learn) out.learnedAt[s.learn] = s.id;
      R.done(); continue;
    }
    const al = s.allow;
    if (al.apex) {
      if (variant === 'wrong') {
        no(apexAct(al.apex === 'open' ? 'use' : 'open'), '名盤的順序顛倒');
        no(apexAct('close'), '把名盤那一頁收掉');
        for (const i of [0, 4]) { no(cardAct(duel, i), '該點名盤的時候點唱片'); no(shotAct(duel, i, 'c'), '該點名盤的時候出唱片'); }
        ok(R.gate({ kind: 'collapse' }) === false && !R.last.wrong, tag + ' ' + s.id + ' 點空白：不放行、不罵');
      }
      ok(R.gate(apexAct(al.apex)) === true && R.last.final === true && !R.last.commit, tag + ' ' + s.id + ' 放行（不算出手）');
      if (al.apex === 'use') {
        const hp0 = [P.hp, duel.e.hp], n0 = duel.n, look = E.apexLook(duel), evs = E.activateApex(duel), ev = evs.find(e => e.t === 'apex');
        ok(ev && duel.n === n0 && !duel.over, tag + ' 播名盤不佔這一手', ev);
        out.apex = { ev, hp0, hp1: [P.hp, duel.e.hp], look, hint: E.view(duel).hint };
      }
      continue;
    }
    // 要點哪一張：照手指；自己挑的＝收得下去的裡面第幾張
    let want = R.want(s);
    if (TUT.isFree(s)) {
      if (!al.throw) {
        const okd = P.hand.map((c, i) => i).filter(i => R.gateTest ? 0 : TUT.matches(s, cardAct10(duel, i), R.ctx || R.context()));
        const k = s.hand === 4 ? o.k4 : o.k6, i = okd[Math.min(k == null ? okd.indexOf(want.i) : k, okd.length - 1)];
        free = { i, attr: faceOf(duel, i), n: okd.length };
      }
      want = { i: free.i, attr: free.attr, id: P.hand[free.i].id };
      out.chose[s.hand] = want.id;
    }
    if (!ok(!!want && P.hand[want.i], tag + ' ' + s.id + ' 手指指得到（' + JSON.stringify(s.pick) + '）')) break;
    const others = P.hand.map((c, i) => i).filter(i => i !== want.i && P.hand[i]);
    if (!al.throw && !al.chip) {
      eq([P.hand.filter(Boolean).length, duel.e.hand.length], [5, 3], tag + ' 第 ' + duel.n + ' 手：你台上 5 張、他手上 3 張');
      if (variant === 'wrong') {
        const bad = TUT.isFree(s) ? others.filter(i => rawTag(duel, i, faceOf(duel, i)) !== 'win') : others;
        if (bad.length) no(cardAct10(duel, bad[0]), '點別張');
        no(shotAct(duel, want.i, want.attr), '還沒打開就出'); if (!P.aceUsed) no(apexAct('open'), '還沒教到就點名盤');
      }
      const a = cardAct10(duel, want.i); if (variant === 'tap') a.at = { x: 120, y: 560 };
      ok(R.gate(a) === true && R.last.final === true, tag + ' ' + s.id + ' 點那張', a);
      continue;
    }
    if (al.chip && !al.throw) {      // 第 5 手換屬性（第 6 手那張先選的不是冷門也走這裡）：點「或改出」
      if (variant === 'wrong') no(shotAct(duel, want.i, want.attr), '還沒改就出');
      ok(R.gate(chipAct(duel, want.i, want.attr)) === true && R.last.final === true, tag + ' ' + s.id + ' 改出那一種');
      continue;
    }
    if (variant === 'wrong') {
      const bad = i => ATTRS.filter(x => rawTag(duel, i, x) !== 'win');
      if (TUT.isFree(s)) { for (const x of bad(want.i)) no(shotAct(duel, want.i, x), '出同張、不是「剋他」的那一種 ' + x); }
      else { no(shotAct(duel, others[0], want.attr), '出別張'); for (const x of ATTRS.filter(x => x !== want.attr)) no(shotAct(duel, want.i, x), '出同張別的屬性 ' + x); }
      if (!P.aceUsed) no(apexAct('open'), '還沒教到就點名盤');
    }
    out.hints.push(E.view(duel).hint.line);
    const act = { i: want.i, attr: want.attr }, pv = E.preview(duel, act, { i: duel.plan.idx, attr: duel.plan.attr }), tagWas = rawTag(duel, want.i, want.attr);
    ok(R.gate(shotAct(duel, want.i, want.attr)) === true && R.last.commit === true && R.awaiting === true, tag + ' ' + s.id + ' 出手＝等結算');
    if (s.learn) out.learnedAt[s.learn] = s.id;
    const evs = E.resolveTurn(duel, act, {}), cl = evs.find(e => e.t === 'clash');
    if (!ok(!!cl, tag + ' 引擎收了第 ' + (out.clashes.length + 1) + ' 手', act)) break;
    ok(pv.kind === cl.kind && pv.toE === cl.toE && pv.toP === cl.toP && pv.blocked === cl.blocked, tag + ' 第 ' + cl.n + ' 手：預告＝結算', { pv, cl });
    cl.tagWas = tagWas;
    out.clashes.push(cl); out.hpAfter.push([P.hp, duel.e.hp]);
    R.clash = cl;                                      // tutorial.js：揭曉前先記這一手的結果（字裡的數字、when far／near 照它）
    while (R.state === 'run' && TUT.atResolve(R.settle())) { const s2 = R.begin(); out.steps.push(s2.id); out.texts[s2.id] = R.textOf(s2); if (s2.learn) out.learnedAt[s2.learn] = s2.id; R.done(); }
    const over = evs.find(e => e.t === 'over');
    if (over) { R.resolved(evs); out.over = over; break; }
    R.handReady();
  }
  out.learned = R.learnedIds.slice(); out.state = R.state; out.T = T10;
  return out;
}
// 台上那一格現在寫的是哪一種（view().words；點那張＝先選那一種）
function faceOf(duel, i) { const w = (E.view(duel).words || [])[i]; return (w && w.attr) || E.topAttr(duel.p.hand[i]); }
const cardAct10 = (duel, i) => ({ kind: 'card', i, attr: faceOf(duel, i), id: duel.p.hand[i].id });

section('v12 總開關與資料：出貨＝開；tutOf 換掉步驟、聲望與第 7 手、第 5 手插進換屬性（其他五手他出什麼、提示、你手上那幾張一字不差）；C.tutorial 本身沒被動過；關掉＝回 C.tutorial 本身', () => {
  eq(ACE_ON, true, '出貨就是新教法（C.v9.ace.on）');
  for (const t of TIERS) {
    const X = E.tutOf(C, t);
    ok(X !== T && X.v10 === true, t + ' 開著＝新的那一份');
    eq([X.plays.length, X.hints.length, X.script[t].pick.length, X.expect[t].length], [7, 7, 7, 7], t + ' 七手');
    const old5 = l => l.slice(0, 4).concat(l.slice(5, 6));      // 舊的第 1–5 手＝新的第 1–4、6 手
    eq(old5(X.plays), T.plays.slice(0, 5), t + ' 那五手他出的一樣'); eq(old5(X.hints), T.hints.slice(0, 5), t + ' 那五手的提示一樣');
    eq(old5(X.script[t].pick), T.script[t].pick.slice(0, 5), t + ' 那五手你出的一樣'); eq(old5(X.expect[t]), T.expect[t].slice(0, 5), t + ' 那五手的結果一樣');
    // 第 5 手換屬性（店主 2026-12-29「三個相剋後 才教玩家換屬性」）：他又出冷門；老闆送的那張最高是經典（被剋），改出硬蕊就剋他
    { const w = X.script[t].pick[4], c = C.cards[w.id]; ok(X.plays[4].attr === 'o' && w.swap === true && w.attr === 'h' && C.gifts[t].includes(w.id) && c.c > c.h && c.c > c.o, t + ' 第 5 手：打開最高是經典的那張、改出硬蕊', [w, c.c, c.o, c.h]); }
    eq([X.script[t].hand, X.script[t].draw, X.script[t].top], [T.script[t].hand, T.script[t].draw, true], t + ' 起手與抽牌順序一樣');
    eq(X.hp, HP10[t], t + ' 他的聲望 ' + HP10[t]);
    eq(TUT.stepsFor(C, t).map(s => s.id), IDS10[t], t + ' 步驟：舊的 26 步全部拿掉、換成新的七手');
    eq(X.learned, Object.assign({}, T.learned, NEW_LEARNED), t + ' 小卡 L1、L5、L6 換字，L2–L4 照舊');
    ok(E.tutOf(C, t) === X, t + ' 同一份、不重算');
  }
  eq(JSON.stringify(C.tutorial), SRC0, 'C.tutorial 一個字都沒被改到');
  C.v9.ace.on = false; ok(E.tutOf(C, 'hall') === T, '關掉＝C.tutorial 本身'); eq(TUT.stepsFor(C, 'hall').map(s => s.id), IDS, '關掉＝舊的 26 步'); C.v9.ace.on = true;
  // 舊的那一場（進行中的舊存檔、?apex=0）：名盤不是輔助牌＝照舊教 7 星
  for (const t of TIERS) { const d = TUT.replayDuel(C, t, 7, E, { apex: false }).duel; ok(!(d.p.ability && d.p.ability.v10), t + ' ?apex=0 的那場不是輔助牌'); const R0 = TUT.createRunner(C, t, d, { engine: E }); eq(R0.steps.map(s => s.id), IDS, t + ' 那一場照舊的 26 步教'); eq([R0.v12, R0.words()], [false, null], t + ' 那一場不走新教學的那幾條（標籤全部都畫）'); }
});

section('v12 步驟資料：≤25 字、沒有禁用字也沒有舊說法、目標名＝duel.js、只放行該放行的、三角邊、小卡 ≤16 字、點錯回的話', () => {
  const BAD = /——|—|派對|櫃台|卡片資訊|氣勢|輾壓|賭注|相生|割捨|七星回擊|霸權|點播|配件|脾氣|急了|安可|發動|輔助|頂點|手牌|牌組|出牌|卡池|包包|寶箱|戰力|打倒|對戰台|心聲|7 星|Lv|立功|丟|同色|同屬性|％|%/;
  const flat = t => t.replace(/\{\w+\}/g, '8');         // 字裡的 {p} {e} {d} {hp} 都是一兩位數
  eq([U12.drop, U12.steps.map(s => s.id)], [IDS, ALL12], '舊的 26 步全部拿掉、換上新的');
  for (const s of U12.steps) {
    ok(s.tag === '新', s.id + ' tag 新');
    for (const t of typeof s.text === 'object' ? Object.values(s.text) : [s.text]) { ok(t.length > 0 && len(flat(t)) <= 25, s.id + ' ≤25 字（' + len(flat(t)) + '）：' + t); ok(!BAD.test(t), s.id + ' 沒有禁用字、沒有舊說法：' + t); }
  }
  for (const k of Object.keys(NEW_LEARNED)) ok(len(U12.learned[k]) <= 16 && !BAD.test(U12.learned[k]), k + ' 小卡 ≤16 字：' + U12.learned[k]);
  eq(U12.learned, NEW_LEARNED, '小卡三條的字');
  for (const [k, v] of Object.entries(U12.short)) ok(k in U12.learned && len(v) < len(U12.learned[k]) && !BAD.test(v), '規則卡那一排的短版 ' + k + '：' + v);
  eq(Object.keys(U12.say).sort(), ['ace', 'hard', 'hardAlt', 'hp', 'later', 'leave', 'less', 'lose', 'loseAlt', 'solo', 'soloAlt', 'soloTie', 'tag', 'tie', 'tieAlt', 'where'], '另外那幾句（點錯、跳過、重看）');
  for (const [k, v] of Object.entries(U12.say)) if (k !== 'tag') ok(len(v) <= 25 && !BAD.test(v), 'say.' + k + ' ≤25 字：' + v);
  eq(U12.words, [['tie'], ['tie', 'win'], ['tie', 'win'], ['tie', 'win', 'lose'], ['tie', 'win', 'lose'], ['tie', 'win', 'lose', 'hard']], '標籤一手多教一個（第 7 手沒寫＝全部）');
  const known = n => n.startsWith('t:') ? TUT.DYN.includes(n) : /^v9-alt-[coh]$/.test(n) ? duelSrc.includes('data-tut="v9-alt-${x}"') : nameKnown(n) || nameKnown(n.replace(/^(chip|card):last:[coh]$/, '$1:last:'));
  for (const t of TIERS) {
    const S = TUT.stepsFor(C, t), by = id => S.find(s => s.id === id), p = E.tutOf(C, t).script[t].pick[6];
    eq(S.map(s => s.hand), IDS10[t].map(id => +id[1]), t + ' 每一步算在對的那一手');
    for (let h = 1; h <= 7; h++) eq(S.filter(s => s.hand === h && s.allow && s.allow.throw).length, 1, t + ' 第 ' + h + ' 手剛好出一張');
    for (const s of S) {
      for (const n of [...(s.target || []), ...(s.point ? [s.point] : []), ...(s.look || []), ...(s.also || [])]) { ok(typeof n === 'string' && n !== 'pick' && n !== 'card:pick', t + ' ' + s.id + ' 目標都代入了：' + JSON.stringify(n)); ok(known(n), t + ' ' + s.id + ' 目標名有這個東西：' + n); }
      ok(s.kind === 'say' ? !s.allow : !!s.allow, t + ' ' + s.id + ' 說明步不放行、操作步寫清楚放行什麼');
      if (s.kind === 'do') ok(s.bubble === 'free', t + ' ' + s.id + ' 操作步的泡泡放空的地方（不蓋要點的東西）');
    }
    eq([by('s7b').allow, by('s7b').point, by('s7c').allow, by('s7c').point], [{ apex: 'open' }, 'card-ace', { apex: 'use' }, 'apex-go'], t + ' s7b 點名盤、s7c 按大封面');
    ok(!TUT.isCommit(by('s7c')) && !TUT.isLift(by('s7b')), t + ' 播名盤不算出手、也不算打開唱片');
    eq([by('s5a').allow, by('s5b').allow, by('s5b').point, by('s5c').allow], (w => [{ card: { id: w.id } }, { chip: { id: w.id, attr: 'h' } }, 'v9-alt-h', { throw: true, chip: { id: w.id, attr: 'h' } }])(E.tutOf(C, t).script[t].pick[4]), t + ' 第 5 手：打開那張 → 按「或改出 硬蕊」→ 出這張');
    // 自己挑的：第 4 手（三派）、第 7 手（冷門流）
    eq(S.filter(TUT.isFree).map(s => s.id), t === 'pearl' ? ['s4c', 's4d', 's7g', 's7h'] : ['s4c', 's4d'], t + ' 自己挑的那幾步');
    eq([by('s4c').allow, by('s4d').allow], t === 'pearl' ? [{ free: 'win', best: true }, { free: 'win', throw: true, best: true }] : [{ free: 'win' }, { free: 'win', throw: true }], t + ' 第 4 手：寫「剋他」的都收（冷門流只收星數最多的那張）');
    ok(!by('s4c').point, t + ' 第 4 手一開始沒有手指');
    if (t !== 'pearl') { eq([by('s7e').allow, by('s7f').allow], [{ card: { id: p.id } }, { throw: true, chip: { id: p.id, attr: p.attr } }], t + ' 第 7 手只放行那張、那個屬性'); eq([by('s7e').tri, by('s7f').tri], [[p.attr + BEATS[p.attr]], [p.attr + BEATS[p.attr]]], t + ' 三角亮的就是要出的那一條'); }
    else eq([by('s7g').allow, by('s7h').allow, by('s7g').tri], [{ free: 'win' }, { free: 'win', throw: true }, ['oc']], t + ' 第 7 手：五張都收');
    // 前四手的三角邊＝老闆講的那一條；撞牌：剋中那幾手撞、第 6 手彈回
    eq(['s2a', 's2b', 's3a', 's3b', 's4c', 's4d', 's5a', 's5b', 's5c', 's6a', 's6c'].map(id => (by(id).tri || [])[0]), ['oc', 'oc', 'ch', 'ch', 'ho', 'ho', 'ho', 'ho', 'ho', 'oc', 'oc'], t + ' 三角亮的那一條');
    eq(S.filter(s => s.bump).map(s => s.id + s.bump), ['s2chit', 's3chit', 's4ehit', 's5dhit', 's6dbounce'].concat(t === 'pearl' ? ['s7jhit', 's7khit'] : ['s7ihit']), t + ' 撞牌：剋中的撞、剋不動的彈回');
    ok(S.filter(s => s.learn).every(s => TUT.atResolve(s) && LEARN10[s.id] === s.learn), t + ' 小卡都在結算那一句給');
    ok(by('s7d').after === 'apex', t + ' s7d 等名盤演完');
    // 老闆在講他說的那一種、他說的那句話：泡泡放舞台那塊空地，封套與那句話都不蓋；講到的一起亮（T-4）
    const b4 = by('s4b'), b6 = by('s7d'); eq([b4.look, b4.bubble, b4.keep], [['t:said'], 'free', ['v9-say', 't:row']], t + ' s4b 框相剋圖：泡泡放舞台、他說要出的那張亮著');
    eq([b6.look, b6.bubble, b6.keep], t === 'heresy' ? [['t:line'], 'free', ['v9-say', 't:row']] : [undefined, undefined, undefined], t + ' s7d ' + (t === 'heresy' ? '他那句話亮著、泡泡放舞台' : '照舊'));
  }
  // 規格的原話（老闆五條好句）沒被動到
  const flatAll = U12.steps.flatMap(s => typeof s.text === 'object' ? Object.values(s.text) : [s.text]);
  for (const q of ['硬蕊剋冷門：稀有，不等於有料。', '說一套、出一套，被名盤掀開了。', '經典剋硬蕊：百大專輯是時間淬煉過的。']) ok(flatAll.includes(q), '照用的那一句：' + q);
});

section('v12 三派 × 序章挑得到的每一種特價箱 × {照做、真的點、點錯、看唱片資訊}：走完、第 7 手先播名盤再出一張、他剛好倒、學到 L1–L6；名盤從頭到尾不佔手', () => {
  let n = 0;
  for (const t of TIERS) for (let k = 0; k < REAL.length; k++) for (const variant of ['plain', 'tap', 'wrong', 'info']) {
    const r = route10(t, k % 2 ? REAL[k].slice().reverse() : REAL[k], variant, { seedKey: 'tut10-' + t + '-' + k }), exp = r.T.expect[t]; n++;
    const cut = new Set([r.steps.includes('s4a') ? 's4b' : 's4a', 's6b', ...(t === 'pearl' ? [r.steps.includes('s7j') ? 's7k' : 's7j'] : [])]);
    eq(r.steps, IDS10[t].filter(id => !cut.has(id)), r.tag + ' 步驟照順序（有條件的那幾步只走該走的）');
    eq(r.clashes.length, 7, r.tag + ' 出 7 張唱片');
    r.clashes.forEach((cl, h) => { const x = exp[h]; ok(cl.kind === x.kind && (x.toE == null || h === 3 || cl.toE === x.toE) && (h === 5 || cl.toP === x.toP) && (x.blocked == null || cl.blocked === x.blocked) && !cl.ace, r.tag + ' 第 ' + (h + 1) + ' 手＝expect、出的都是唱片', { cl: { kind: cl.kind, toE: cl.toE, toP: cl.toP, blocked: cl.blocked, ace: cl.ace }, x }); });
    r.clashes.forEach((cl, h) => eq([cl.eCard.id, cl.eAttr], [r.T.plays[h].id, r.T.plays[h].attr], r.tag + ' 他第 ' + (h + 1) + ' 手照劇本'));
    eq(r.hints, r.T.hints, r.tag + ' 每手提示句照劇本');
    eq(r.clashes.map(c => c.tagWas), ['tie', 'win', 'win', 'win', 'win', 'hard', 'win'], r.tag + ' 出下去之前那張寫的：比星、剋他、剋他、剋他、剋他（改出來的）、難剋、剋他');
    ok(r.hpAfter.slice(0, 6).every(([p, e]) => p > 0 && e > 0) && r.over && r.over.win && r.over.by === 'hp', r.tag + ' 前 6 手沒人歸零、第 7 手他歸零', r.hpAfter);
    ok(r.duel.p.aceUsed === true && r.apex && r.apex.ev.n === 7, r.tag + ' 名盤在第 7 手用掉');
    eq(r.words, U12.words.concat([null]), r.tag + ' 標籤一手多一個、第 7 手全部');
    eq([r.state, r.learned], ['done', ['L1', 'L2', 'L3', 'L4', 'L5', 'L6']], r.tag + ' 走完、六張小卡');
    ok(Object.entries(r.learnedAt).every(([L, id]) => LEARN10[id] === L) && Object.keys(r.learnedAt).length === 6, r.tag + ' 小卡在對的步驟', r.learnedAt);
    if (variant === 'wrong') ok(r.blocked >= 45, r.tag + ' 點錯都被擋（' + r.blocked + ' 次）');
  }
  eq(n, 3 * REAL.length * 4, '路線數'); ok(REAL.length >= 60, '序章挑得到的組合（不看順序）' + REAL.length + ' 種');
});

section('v12 老闆說的話是真的：字裡的數字＝引擎真的算出來的；三派第 7 手都是「沒有名盤就難，播了就通」', () => {
  for (const t of TIERS) {
    const r = route10(t, null), cl = r.clashes, x = r.texts, [c5, c6] = cl.slice(5), A = r.apex, cid = r.duel.p.ability.id;
    // 每一手：老闆唸的星數、扣幾點
    eq(x.s1e, `平手就比星數：你 ${cl[0].pStar}、他 ${cl[0].eStar}，扣他 ${cl[0].toE}。`, t + ' 第 1 手的數字');
    ok(cl[0].toE === cl[0].pStar - cl[0].eStar, t + ' 第 1 手：差幾顆扣幾點');
    eq(x.s2c, `剋中！不比星數，你的 ${cl[1].pStar} 顆星全扣他。`, t + ' 第 2 手的數字'); ok(cl[1].toE === cl[1].pStar, t + ' 第 2 手：你的星數全扣');
    { const c = cl[4], w = r.T.script[t].pick[4]; eq([c.pCard.id, c.pAttr, c.kind, c.toP], [w.id, 'h', 'counter', 0], t + ' 第 5 手：那張改出硬蕊、剋中'); eq(x.s5d, `換屬性也剋中！照硬蕊的 ${c.toE} 顆星扣。`, t + ' 第 5 手的數字'); }
    eq(x.s6a, `這次是真正的百大專輯，${c5.eStar} 顆星。點這張。`, t + ' 第 6 手他那張幾顆星');
    eq(x.s6e, `改比星數：他 ${c5.eStar}、你 ${c5.pStar}，扣你 ${c5.toP}。`, t + ' 第 6 手的數字'); ok(c5.blocked === 'gap' && c5.eStar - c5.pStar >= 2 && c5.toP === c5.eStar - c5.pStar && c5.toE === 0, t + ' 第 6 手：高 2 星以上、剋不動、改比星數', c5);
    ok(Object.values(x).every(s => !/\{\w+\}/.test(s)), t + ' 沒有一句留著沒代入的 {…}', x);
    ok(r.duel.p.ability.v10 === true && r.duel.p.ace.id === C.aces[t], t + ' 帶的就是老闆送的那一張、是輔助牌');
    ok(!E.canApex(r.duel), t + ' s7c「一場幫你一次」：用過就不能再用');
    eq(c6.kind, 'counter', t + ' 第 7 手剋中');
    if (t === 'hall') {
      eq(cid, 'okc-airbag', '經典流是 OK Computer');
      ok(c5.toP > 0 && A.ev.heal === Math.min(4, c5.toP) && A.hp1[0] === A.hp0[0] + A.ev.heal, 's7b「剛剛扣的聲望，播名盤補回來」、s7d「補回來了」：第 6 手扣 ' + c5.toP + '、補 ' + A.ev.heal, A);
      eq([A.look.from, A.look.to], [A.hp0[0], A.hp1[0]], '「現在播：聲望 a → b」說的就是真的');
      eq(x.s7e, `這次他只有 ${c6.eStar} 顆星，剋得動。扣 ${c6.pStar} 就歸零。`, 's7e 的兩個數字'); ok(c5.eStar - c5.pStar >= 2 && c6.eStar - c6.pStar < 2 && c5.eAttr === c6.eAttr, 's7e「這次…剋得動」：上一手同一種差 2 星以上剋不動，這一手不是', [c5, c6]); ok(c6.pStar >= r.hpAfter[5][1] && c6.toE === c6.pStar, 's7e「就歸零」是真的', c6);
    }
    if (t === 'pearl') {
      eq(cid, 'zodiac-borrow', '冷門流是 Zodiac');
      ok(c5.blocked === 'gap' && c5.eCard.id === c6.eCard.id, 's7b「又是那張百大專輯」：第 6、7 手他出同一張', [c5.eCard.id, c6.eCard.id]);
      ok(c6.toE === c6.eStar && c6.toE === 5, 's7j「照他的 5 顆星扣」', c6);
      eq(c6.eStar - c6.pStar >= 2 ? x.s7j : x.s7k, (c6.eStar - c6.pStar >= 2 ? '靠名盤才剋得動，' : '播了名盤，') + `照他的 ${c6.eStar} 顆星扣。`, '本來就剋得動的那張不說「靠名盤才剋得動」');
    }
    if (t === 'heresy') {
      eq(cid, 'filth-expose', '硬蕊流是 Filth');
      eq([A.hint.attr, A.ev.reveal, A.ev.open && A.ev.open.attr, c6.eAttr, c6.bluff], ['c', 'bluff', 'h', 'h', true], 's7d「說經典，其實要出硬蕊」：掀開的就是他出的那張', A);
      ok(c6.pAttr === 'c' && BEATS.c === 'h', 's7e「硬蕊怕經典」');
      eq(A.ev.open.id, c6.eCard.id, '掀開的那張＝他真的出的那張');
    }
    // 沒播名盤：同一張出下去就倒不了他（名盤有用）
    if (t !== 'heresy') { const { duel } = tutDuel10(t); const X = E.tutOf(C, t); for (let h = 0; h < 6; h++) { const w = target10(duel, X.script[t].pick[h]); E.resolveTurn(duel, { i: w.i, attr: w.attr }, {}); }
      const w = target10(duel, X.script[t].pick[6]), c = E.resolveTurn(duel, { i: w.i, attr: w.attr }, {}).find(e => e.t === 'clash');
      if (t === 'pearl') ok(c.blocked === 'gap' && !duel.over, 'Zodiac 沒播：同一張又剋不動', c); else ok(duel.p.hp < r.duel.p.hp, 'OK Computer 沒播：聲望少 ' + (r.duel.p.hp - duel.p.hp)); }
  }
});

section('v12 重新整理：每一手接在那一手的第一步；名盤已經播了、唱片還沒出＝接在 s7d（不會再叫你點一顆已經沒有的鈕）；跳過、放手照舊全放行', () => {
  const firstOf = { 1: 's1a', 2: 's2a', 3: 's3a', 4: 's4a', 5: 's5a', 6: 's6a' };
  for (const t of TIERS) {
    let { duel } = tutDuel10(t); const X = E.tutOf(C, t);
    for (let h = 1; h <= 7; h++) {
      const back = JSON.parse(JSON.stringify(duel)), R = TUT.createRunner(C, t, back, { engine: E }), at = firstOf[h] || SIX12[t][0];
      eq([R.cur().id, R.learnedIds, R.learnQ], [at, ['L1', 'L2', 'L3', 'L4', 'L5'].slice(0, h <= 5 ? h - 1 : h - 2), []], t + ' 第 ' + h + ' 手重新整理接在 ' + at);
      eq(R.words(), U12.words[h - 1] || null, t + ' 第 ' + h + ' 手重新整理：標籤還是那幾種');
      if (h < 7) { const w = target10(duel, X.script[t].pick[h - 1]); E.resolveTurn(duel, { i: w.i, attr: w.attr }, {}); }
    }
    E.activateApex(duel);
    duel = JSON.parse(JSON.stringify(duel));
    const R = TUT.createRunner(C, t, duel, { engine: E });
    eq(R.cur().id, 's7d', t + ' 播完名盤重新整理：接在 s7d');
    // 接著走完
    for (let g = 0; g < 9 && R.state === 'run'; g++) {
      if (!R.settle()) break; const s = R.begin(); if (s.kind === 'say') { R.done(); continue; }
      const w = R.want(s); if (!s.allow.throw) { ok(R.gate(cardAct10(duel, w.i)), t + ' 接回來點那張'); continue; }
      ok(R.gate(shotAct(duel, w.i, w.attr)), t + ' 接回來出那張'); const evs = E.resolveTurn(duel, { i: w.i, attr: w.attr }, {}); R.clash = evs.find(e => e.t === 'clash');
      while (R.state === 'run' && TUT.atResolve(R.settle())) { R.begin(); R.done(); } R.resolved(evs);
    }
    eq([R.state, duel.over && duel.over.win], ['done', true], t + ' 接回來也走得完');
    const R2 = TUT.createRunner(C, t, tutDuel10(t).duel, { engine: E }); R2.skip(); ok(R2.gate(apexAct('open')) && R2.gate(apexAct('use')) && R2.gate(cardAct(tutDuel10(t).duel, 0)), t + ' 跳過之後名盤、唱片都隨便點'); eq(R2.words(), null, t + ' 跳過之後標籤全部都畫');
  }
  // 跳過之後自由打（ui.js 會先叫 E.tutRelease：他的聲望照直接打的那一場）：三派都打得完、名盤照樣能用
  for (const t of TIERS) for (let s = 1; s <= 40; s++) {
    const { duel: d } = tutDuel10(t, null, 'free' + s); if (s % 2) { const z = E.tutRelease(d, C); ok(z && d.e.hp <= 10 && d.e.max === 10 && !d.script, t + ' tutRelease：他的聲望 ≤10', z); }
    const rr = E.makeRng(s); for (let g = 0; g < 60 && !d.over; g++) { if (rr() < 0.4 && E.canApex(d)) E.activateApex(d); E.resolveTurn(d, E.policies.random(d, rr), {}); } ok(!!d.over, t + ' 跳過之後亂打也打得完（種子 ' + s + '）');
  }
});

section('v10 老闆送的五張：教學那場起手就是送的四張＋特價箱第 1 張、第 5 張在背包裡；重看教學的背包＝五張＋三張；第 1 位開場五張都在台上（E.newRun／startFight 那條路）', () => {
  for (const t of TIERS) {
    const { run, five, duel } = tutDuel10(t), four = [...T.script[t].hand, ...T.script[t].draw];   // 劇本排的上場順序（同樣那四張）
    eq([four.slice().sort(), four.length], [C.gifts[t].slice().sort(), 4], t + ' 劇本起手＝送的那四張');
    eq([five.length, five.slice(0, 4), run.bag.length], [5, C.gifts[t], 8], t + ' 開局五張（前四張＝C.gifts）＋特價箱三張＝八張');
    eq(five, E.giftsOf(C, t), t + ' 五張＝E.giftsOf');
    eq(duel.p.hand.map(c => c.id), four.concat(run.bag[5]), t + ' 起手＝送的四張＋特價箱第 1 張');
    ok(duel.p.hand.concat(duel.p.draw).some(c => c.id === five[4]), t + ' 第 5 張也在這一場的背包裡');
    eq(TUT.replayBag(C, t, null, E).slice(0, 5), five, t + ' 重看教學：前五張一樣');
    eq([TUT.replayBag(C, t, null, E).length, TUT.replayBag(C, t, null, E, { apex: false }).length], [8, 7], t + ' 重看教學八張；?apex=0 照舊七張');
    for (const lb of [null, [POOL[8], POOL[2], POOL[4]]]) {
      const rp = TUT.replayDuel(C, t, 7, E, { bargain: lb }).duel;
      eq([rp.e.hp, rp.p.hp, rp.p.ability.v10, rp.p.hand.map(c => c.id).slice(0, 4)], [HP10[t], E.CFG.playerHp, true, four], t + ' 重看教學那場＝同一套');
    }
    // 第 1 位客人：開場台上就是老闆送的五張（店主「教學送的後來也沒有出現在遊戲裡」）
    for (let k = 0; k < 20; k++) {
      const r1 = E.newRun(C, { seedKey: 'g1-' + t + k, nightNo: 1, ace: t, prologue: false });
      const d1 = E.startFight(r1, C, {}).duel;
      eq(d1.p.hand.map(c => c.id).sort(), E.giftsOf(C, t).slice().sort(), t + ' 第 1 位開場：五張都在台上（種子 ' + k + '）');
    }
  }
});
C.v9.ace.on = ACE_ON;

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) { fails.slice(0, 40).forEach(f => console.log('  ✗ ' + f)); process.exitCode = 1; }

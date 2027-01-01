// game-lab/test/v12-t.test.mjs — v12 教學七手（content C.v9.ace.tut；dev/v12 T 線）：每一條走法真的走一遍
//   node game-lab/test/v12-t.test.mjs        # 有失敗 exit 1；約 20 秒（696 種挑法、五千八百多條走法）
// tutorial.test.mjs 驗資料與「照手指走」；這裡驗玩家自己挑的那兩手（第 4 手三派、第 7 手冷門流）：
//   三派 × 序章特價箱真的抽得到的每一種挑法（含先後順序）× 第 4 手每一張收得下去的（含打開之後改出別種）× 冷門流第 7 手每一張收得下去的
//   走的時候跟瀏覽器一樣照教學狀態機放行（TUT.createRunner 的 gate），出手用真引擎。
// 1. 走法：前三手指的那張寫「比星／剋他／剋他」而且是台上那一種星數最多的；第 4 手收下去的都剋中；第 6 手台上沒有任何一張寫「剋他」、要點的那張寫「難剋」；
//    第 7 手剛好打完（他歸零、你沒歸零）；經典流第 6 手扣的聲望，名盤補得回來
// 2. 點錯：每一步點別張，回的那一句跟那張台上寫的標籤對得上
// 3. 標籤一手多教一個：老闆那一句提到的標籤，那一手看得到、台上真的有那種
// 4. 字裡的數字＝引擎算的（每一條走法的第 7 手都算一次，不只照手指走的那一條）
//    聲望條上的斜線預告也一樣：每一條走法、每一手，畫多少就真的扣多少（他的、你的）
// 5. 跳過教學：每一手跳過，他的聲望縮到 10 以下、標籤全開、什麼都能點；自己打得完
// 7. 跳過之後那一場：名盤掀開過的那張不換、招牌那張一定出場、不連三手同一種、他講的句子配得上那張唱片
// 8. 第 6→7 手：同一張唱片從「難剋」變「剋他」，老闆一定有講為什麼（硬蕊流第 7 手他說的還是第 6 手那張百大專輯，不會變）
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), LAB = path.resolve(HERE, '..');
const require = createRequire(import.meta.url);
const E = require(path.join(LAB, 'engine.js')), C = require(path.join(LAB, 'content.js')), TUT = require(path.join(LAB, 'tutorial.js'));

let pass = 0, fail = 0; const fails = new Map();
const ok = (c, name, info) => { if (c) pass++; else { fail++; const l = fails.get(name) || []; if (l.length < 3) l.push(info === undefined ? '' : JSON.stringify(info)); l.n = (l.n || 0) + 1; fails.set(name, l); } return !!c; };
const eq = (a, b, name, info) => ok(JSON.stringify(a) === JSON.stringify(b), name, { got: a, want: b, info });
const T0 = Date.now();
const section = (name, fn) => { const f0 = fail, t = Date.now(); let note = ''; try { note = fn() || ''; } catch (e) { fail++; fails.set(name + ' threw', [String(e && e.stack || e)]); } console.log((fail === f0 ? 'ok  ' : 'FAIL') + ' ' + name + (note ? '：' + note : '') + ' (' + (Date.now() - t) + ' ms)'); };

const TIERS = ['hall', 'pearl', 'heresy'], ATTRS = ['c', 'o', 'h'], ZH = { hall: '經典流', pearl: '冷門流', heresy: '硬蕊流' };
const HP = { hall: 22, pearl: 23, heresy: 23 };
const U = C.v9.ace.tut, SAY = U.say, WORD = { win: '剋', hard: '難剋', tie: '平手', lose: '被剋' };
const POOL = C.bargain.pool, lane = id => E.bargainLane(C.cards[id]);
// 序章那一箱（冷門 4、經典 1、硬蕊 1）抽得到的挑法，先後順序也算（順序會改變台上由左到右的位置）
const PICKS = [];
for (const a of POOL) for (const b of POOL) for (const c of POOL) if (a !== b && b !== c && a !== c) { const l = [a, b, c].map(lane); if (l.filter(x => x === 'c').length <= 1 && l.filter(x => x === 'h').length <= 1) PICKS.push([a, b, c]); }
const clone = x => JSON.parse(JSON.stringify(x));
const view = d => E.view(d), tagOf = (d, i, a) => E.v9Tag(d, { i, attr: a }, 'raise');
const row = d => { const v = view(d); return v.words.map((w, i) => ({ i, id: v.hand[i].id, attr: w.attr, tag: w.tag || w.raise, star: d.p.hand[i][w.attr] })); };
const card = (d, i, a) => ({ kind: 'card', i, attr: a || row(d)[i].attr, id: d.p.hand[i].id });
const thr = (d, i, a) => ({ kind: 'throw', i, attr: a, id: d.p.hand[i].id });
const start = (t, picks, o) => { const run = E.newRun(C, { seedKey: 'v12t', nightNo: 1, ace: t, prologue: true }); run.bag = run.bag.slice(0, 5).concat(picks); run.shop.bargainPicked = true; return E.startFight(run, C, Object.assign({ tutorial: true }, o || {})).duel; };
const runner = (t, d) => { const R = TUT.createRunner(C, t, d, { engine: E }); return R; };
// 走到下一個要動手的步驟（說話的步驟點一下過）；回傳 { s, said:[走過的步驟] }
function toDo(R) { const said = []; for (let g = 0; g < 20; g++) { const s = R.settle(); if (!s) return { s: null, said }; R.begin(); if (s.kind !== 'say') return { s, said }; said.push({ id: s.id, text: R.textOf(s) }); R.done(); } return { s: null, said }; }
// 出手 → 結算那幾句 → 下一手
function shoot(R, d, i, a) {
  if (!ok(R.gate(thr(d, i, a)) === true, '出手沒放行', [R.tier, d.n, d.p.hand[i].id, a])) return null;
  const pk = E.v9Peek(d, { i, attr: a }), n0 = d.n;
  const evs = E.resolveTurn(d, { i, attr: a }, {}), cl = evs.find(e => e.t === 'clash'), said = []; R.clash = cl;
  eq([pk && pk.e && pk.e.hit, pk && pk.p.hit], [cl.toE, cl.toP], '聲望條上的斜線預告（打開那張、按下「出這張」之前看到的）＝撞完真的扣的', [R.tier, '第 ' + n0 + ' 手', a]);
  while (R.state === 'run' && TUT.atResolve(R.settle())) { const s = R.begin(); said.push({ id: s.id, text: R.textOf(s) }); R.done(); }
  if (evs.some(e => e.t === 'over')) R.resolved(evs); else R.handReady();
  return { cl, said };
}

const STAT = {}, WALKS = { n: 0 }, WHY = {};
section('1–4 三派 × 特價箱抽得到的每一種挑法 × 自己挑的每一張：第 7 手剛好打完、第 6 手台上沒有「剋他」；字、標籤、點錯回的話都對', () => {
  for (const t of TIERS) {
    const X = E.tutOf(C, t), pk = X.script[t].pick, S = STAT[t] = { walks: 0, picks4: {}, picks6: {}, minMe: 99, noLose: 0 };
    eq(X.hp, HP[t], ZH[t] + ' 他的聲望');
    for (const picks of PICKS) {
      const at = [t, picks], d = start(t, picks), R = runner(t, d);
      eq(d.e.hp, HP[t], ZH[t] + ' 開場他的聲望', at);
      // ---- 第 1–3 手：手指指的那一張
      for (let h = 1; h <= 3; h++) {
        const words = R.words(), { s: s1 } = toDo(R), w = R.want(s1), r = row(d), mine = r[w.i], a = pk[h - 1].attr;
        ok(w.id === pk[h - 1].id && w.attr === a && mine.attr === a, '第 ' + h + ' 手：手指指的那張、那一格寫的就是要教的那一種', [at, w, mine]);
        ok(mine.tag === (h === 1 ? 'tie' : 'win') && words.includes(mine.tag), '第 ' + h + ' 手：要點的那張寫「' + (h === 1 ? '平手' : '剋') + '」而且那一手看得到這個標籤', [at, mine, words]);
        ok(w.star === Math.max(...d.p.hand.map(c => c[a])), '第 ' + h + ' 手：要點的那張是台上那一種星數最多的', [at, w]);
        wrongs(R, s1, d, at);
        if (!ok(R.gate(card(d, w.i)) === true, '第 ' + h + ' 手點那張有放行', at)) return;
        R.settle(); R.begin();
        const z = shoot(R, d, w.i, a); if (!z) return;
        ok(h === 1 ? z.cl.kind === X.expect[t][0].kind && z.cl.pAttr === z.cl.eAttr && z.cl.toE === z.cl.pStar - z.cl.eStar && z.cl.toE > 0 && !z.cl.toP : z.cl.kind === 'counter' && z.cl.toE === z.cl.pStar && !z.cl.toP, '第 ' + h + ' 手的結果：' + (h === 1 ? '同一種比星數，差幾顆扣幾點' : '剋中，你的星數全扣'), [at, z.cl.kind, z.cl.toE, z.cl.toP]);
      }
      // ---- 第 4 手：自己挑
      const w4 = R.words(), g4 = toDo(R), r4 = row(d), s4 = g4.s; eq([d.n, s4 && s4.id], [4, 's4c'], '第 4 手走到自己挑那一步', at);
      const lose = r4.some(x => x.tag === 'lose');
      eq(g4.said.map(x => x.id), [lose ? 's4a' : 's4b'], '第 4 手先講「被剋」：台上有就框那張，沒有就框相剋圖', at);
      if (!lose) S.noLose++;
      ok(w4.includes('lose') && w4.includes('win'), '第 4 手看得到「被剋」「剋他」', w4);
      wrongs(R, s4, d, at);
      const best = Math.max(...r4.filter(x => x.tag === 'win').map(x => x.star)), take = [];
      for (const x of r4) {
        const okd = TUT.matches(s4, card(d, x.i), R.ctx);
        ok(okd === (t === 'pearl' ? x.tag === 'win' && x.star >= best : x.tag === 'win'), '第 4 手收哪幾張：寫「剋他」的都收（冷門流只收星數最多的）', [at, x, okd]);
        if (okd) take.push(x);
      }
      ok(take.length > 0, '第 4 手至少有一張可以挑', at);
      // 每一張、打開之後改出別種還是「剋他」的也算
      const c4 = []; for (const x of take) for (const a of ATTRS) if (E.isLegal(d, { i: x.i, attr: a }) && tagOf(d, x.i, a) === 'win' && (a === x.attr || t !== 'pearl' || d.p.hand[x.i][a] >= best)) c4.push([x, a]);
      S.picks4[c4.length] = (S.picks4[c4.length] || 0) + 1;
      for (const [x, a4] of c4) {
        const d4 = clone(d), R4 = runner(t, d4); toDo(R4);
        if (!ok(R4.gate(card(d4, x.i)) === true, '第 4 手點那張有放行', [at, x])) continue;
        R4.settle(); R4.begin();
        for (const a of ATTRS) if (tagOf(d4, x.i, a) !== 'win') ok(TUT.matches(R4.cur(), thr(d4, x.i, a), R4.ctx) === false, '第 4 手打開後改成不是「剋他」的那一種：不收', [at, x, a]);
        const z4 = shoot(R4, d4, x.i, a4); if (!z4) continue;
        ok(z4.cl.kind === 'counter' && z4.cl.toE === z4.cl.pStar && z4.cl.toP === 0, '第 4 手：剋中、你沒扣', [at, x.id, z4.cl]);
        eq(z4.said.map(y => y.id), ['s4e', 's4f'], '第 4 手結算講兩句', at);
        // ---- 第 5 手：換屬性（店主 2026-12-29「三個相剋後 才教玩家換屬性」）：那張先寫「被剋」→ 打開、改出硬蕊 → 「剋他」→ 出，剋中
        const wA = R4.words(), gA = toDo(R4), qA = R4.want(gA.s), mA = qA && row(d4)[qA.i], pA = pk[4];
        eq([d4.n, gA.s && gA.s.id, gA.said], [5, 's5a', []], '第 5 手第一步就叫你打開那張', at);
        ok(!!mA && mA.id === pA.id && mA.attr === 'c' && mA.tag === 'lose' && wA.includes('lose') && !wA.includes('hard'), '第 5 手要打開的那張寫「被剋」', [at, '第 4 手 ' + x.id, mA]);
        ok(tagOf(d4, qA.i, 'h') === 'win', '第 5 手：改出硬蕊就變「剋他」', [at, mA]);
        for (const y of row(d4)) if (y.i !== qA.i) ok(R4.why({ i: y.i, attr: y.attr }) === null, '第 5 手點別張＝「先點我指的這裡。」', [at, y]);
        if (!ok(R4.gate(card(d4, qA.i)) === true, '第 5 手打開那張有放行', at)) continue;
        const sA = R4.settle(); R4.begin(); eq(sA.id, 's5b', '第 5 手：打開後叫你換', at);
        ok(TUT.matches(sA, thr(d4, qA.i, 'c'), R4.ctx) === false && TUT.matches(sA, { kind: 'chip', i: qA.i, attr: 'o', id: pA.id }, R4.ctx) === false, '第 5 手：還沒換不能出、換成別種不收', at);
        if (!ok(R4.gate({ kind: 'chip', i: qA.i, attr: 'h', id: pA.id }) === true, '第 5 手「或改出 硬蕊」有放行', at)) continue;
        eq((R4.settle() || {}).id, 's5c', '第 5 手：換完就出這張', at); R4.begin();
        const zA = shoot(R4, d4, qA.i, 'h'); if (!zA) continue;
        ok(zA.cl.kind === 'counter' && zA.cl.toE === C.cards[pA.id].h && zA.cl.toP === 0 && !d4.over, '第 5 手：剋中、照硬蕊的星數扣', [at, zA.cl.kind, zA.cl.toE]);
        eq(zA.said, [{ id: 's5d', text: `換屬性也剋中！照硬蕊的 ${zA.cl.toE} 顆星扣。` }], '第 5 手結算那一句', at);
        // ---- 第 6 手：台上沒有一張「剋他」；要點的那張寫「難剋」
        const w5 = R4.words(), r5 = row(d4), g5 = toDo(R4), w = R4.want(g5.s), m5 = w && r5[w.i];
        eq([d4.n, g5.s && g5.s.id], [6, 's6a'], '第 6 手第一步', at);
        // 冷門流例外（店主 2027-01-01 挑的第 5 張《Awakening》冷門 4，只差 1 星）：那一張會寫「剋」，點到它老闆說「別張等一下教」，第 7 手就能出；其他都不准寫「剋」
        const w6 = r5.filter(y => y.tag === 'win'), g5id = t === 'pearl' ? C.assist.gift5.pearl : null;
        ok(w6.every(y => y.id === g5id), '第 6 手台上沒有「剋他」（冷門流的第 5 張除外）', [at, '第 4 手 ' + x.id, w6]);
        for (const y of w6) eq(R4.why({ i: y.i, attr: y.attr }), SAY.later, '第 6 手點那張「剋」：老闆說別張等一下教', at);
        ok(!!m5 && m5.tag === 'hard' && m5.attr === 'o' && w5.includes('hard') && picks.includes(m5.id), '第 6 手要點的那張（特價箱挑的）寫「難剋」', [at, '第 4 手 ' + x.id, m5]);
        wrongs(R4, g5.s, d4, at);
        eq(g5.s && R4.textOf(g5.s), '這次是真正的百大專輯，5 顆星。點這張。', '第 6 手他那張幾顆星', at);
        if (!ok(R4.gate(card(d4, w.i)) === true, '第 6 手點那張有放行', at)) continue;
        const s5 = R4.settle(); R4.begin(); eq(s5.id, 's6c', '第 6 手打開就能出（不用先改別種）', [at, m5]);
        const z5 = shoot(R4, d4, w.i, 'o'); if (!z5) continue;
        ok(z5.cl.blocked === 'gap' && z5.cl.toE === 0 && z5.cl.toP === z5.cl.eStar - z5.cl.pStar && z5.cl.eStar - z5.cl.pStar >= 2, '第 6 手：高 2 星以上剋不動、改比星數扣你', [at, z5.cl]);
        eq(z5.said, [{ id: 's6d', text: '剋不動！他高你 2 星以上，就剋不動。' }, { id: 's6e', text: `改比星數：他 ${z5.cl.eStar}、你 ${z5.cl.pStar}，扣你 ${z5.cl.toP}。` }], '第 6 手的兩句', at);
        ok(!d4.over && d4.n === 7 && d4.e.hp > 0 && d4.p.hp > 0, '打到第 7 手還沒分勝負', [at, x.id, d4.e.hp, d4.p.hp]);
        // ---- 第 7 手：先播名盤，照樣出一張
        const v6 = view(d4), hp0 = d4.p.hp, g6 = toDo(R4);
        if (t === 'heresy') { ok(v6.may != null && v6.may !== v6.raise, '硬蕊流第 7 手他真的掛著虛線那張', [at, v6.raise, v6.may]); eq(g6.said.map(y => y.id), ['s7a'], '硬蕊流先講虛線那張', at); }
        eq(R4.words(), null, '第 7 手標籤全部看得到', at);
        eq(g6.s && g6.s.id, 's7b', '第 7 手先點名盤', at);
        wrongs(R4, g6.s, d4, at);
        ok(R4.gate({ kind: 'apex', op: 'open', id: 'ace' }), '點名盤有放行', at); R4.settle(); R4.begin();
        ok(R4.gate({ kind: 'apex', op: 'use', id: 'ace' }), '播名盤有放行', at);
        E.activateApex(d4);
        const g7 = toDo(R4), r6 = row(d4); eq(g7.said.map(y => y.id), ['s7d'], '播完講一句真的變了的東西', at);
        if (t === 'hall') ok(d4.p.hp > hp0 && z5.cl.toP > 0, '經典流「補回來了」：第 6 手扣的聲望真的補回來', [at, hp0, d4.p.hp]);
        if (t === 'pearl') ok(r6.length === 5 && r6.every(y => y.tag === 'win'), '冷門流「整排都變『剋』」：五張都寫', [at, r6]);
        if (t === 'heresy') { const v = view(d4); ok(v.hint && v.hint.attr === 'c', '硬蕊流「說經典」', [at, v.hint]); }
        const c6 = []; let TXT6 = null;
        if (t === 'pearl') { for (const y of r6) for (const a of ATTRS) if (TUT.matches(g7.s, card(d4, y.i), R4.ctx) && E.isLegal(d4, { i: y.i, attr: a }) && tagOf(d4, y.i, a) === 'win') c6.push([y.i, a]); eq([...new Set(c6.map(q => q[0]))].length, 5, '冷門流第 7 手五張都收', at); }
        else { const q = R4.want(g7.s); ok(r6[q.i].tag === 'win' && r6[q.i].attr === q.attr && q.star === Math.max(...d4.p.hand.map(c => c[q.attr])), '第 7 手要點的那張寫「剋他」、是台上那一種星數最多的', [at, q, r6[q.i]]); c6.push([q.i, q.attr]);
          if (t === 'hall') TXT6 = R4.textOf(g7.s);
          if (t === 'hall') ok(q.star >= d4.e.hp, '第 7 手「扣 ' + q.star + ' 就歸零」是真的', [at, x.id, q, d4.e.hp]); }
        for (const [i6, a6] of c6) {
          const d6 = c6.length > 1 ? clone(d4) : d4, R6 = c6.length > 1 ? runner(t, d6) : R4; if (R6 !== R4) toDo(R6);
          if (!ok(R6.gate(card(d6, i6)) === true, '第 7 手點那張有放行', [at, i6])) continue;
          R6.settle(); R6.begin();
          const hpE = d6.e.hp, z6 = shoot(R6, d6, i6, a6); if (!z6) continue;
          S.walks++; WALKS.n++; S.picks6[c6.length] = (S.picks6[c6.length] || 0) + 1; S.minMe = Math.min(S.minMe, d6.p.hp);
          ok(d6.over && d6.over.win && d6.over.by === 'hp' && d6.e.hp <= 0 && z6.cl.n === 7, '第 7 手剛好打完', [at, '第 4 手 ' + x.id, '他剩 ' + hpE, z6.cl.toE]);
          ok(d6.p.hp > 0 && z6.cl.toP === 0, '你沒有歸零、第 7 手你不扣', [at, d6.p.hp, z6.cl.toP]);
          if (TXT6) eq(TXT6, `這次他只有 ${z6.cl.eStar} 顆星，剋得動。扣 ${z6.cl.pStar} 就歸零。`, '第 7 手「他幾顆星、扣幾」是真的', at);
          eq(R6.state, 'done', '教學走完', at);
          const far = z6.cl.eStar - z6.cl.pStar >= 2;
          if (t === 'pearl') eq(z6.said, [{ id: far ? 's7j' : 's7k', text: (far ? '靠名盤才剋得動，照他的 ' : '播了名盤，照他的 ') + z6.cl.toE + ' 顆星扣。' }], '冷門流最後一句的數字、沒有誇名盤', [at, z6.cl]);
          else eq(z6.said.map(y => y.id), ['s7i'], '最後一句', at);
          eq(R6.learnedIds.slice().sort(), ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'], '六張小卡都學到', at);
        }
      }
    }
    ok(S.minMe >= 5, ZH[t] + ' 打完你至少還剩 5', S.minMe);
  }
  return `特價箱 ${PICKS.length} 種挑法、${WALKS.n} 條走法；` + TIERS.map(t => `${ZH[t]} ${STAT[t].walks} 條、你最少剩 ${STAT[t].minMe}`).join('；');
});
// 每一步點別張：回的那一句要跟那張台上寫的標籤對得上
function wrongs(R, s, d, at) {
  const r = row(d), w = R.want(s), free = TUT.isFree(s), apex = !!(s.allow && s.allow.apex);
  const hit = (k, why, x) => { const q = k || '（保底）'; WHY[q] = (WHY[q] || 0) + 1; ok(why, '點錯回的話對不上（' + (k ? SAY[k] : '先點我指的這裡。') + '）', [at, s.id, x]); };
  for (const x of r) {
    if (free && x.tag === 'win') for (const b of ATTRS) { const tg = b === x.attr || !E.isLegal(d, { i: x.i, attr: b }) ? null : tagOf(d, x.i, b); if (tg && tg !== 'win') { const k2 = R.why({ i: x.i, attr: b }); hit(k2, k2 === (tg === 'lose' ? 'loseAlt' : tg === 'hard' ? 'hardAlt' : 'tieAlt'), [x, b, tg]); } }   // 按「或改出」換掉一張本來就剋得到的：說的是改出那一種
    if (TUT.matches(s, card(d, x.i), R.ctx) || (!free && !apex && x.i === w.i)) continue;
    const k = R.why({ i: x.i, attr: x.attr });
    if (apex) { hit(k, k === null || (k === 'later' && x.tag === 'win'), x); continue; }
    if (free) hit(k, k === ({ lose: 'lose', win: 'less', tie: 'tie', hard: 'hard' })[x.tag], x);                             // 被剋＝「這張會被他剋」；星數少的剋他＝「扣得少」；差太多星＝「剋不動」；其他＝「只能比星數」
    else if (x.tag === 'win') hit(k, r[w.i].tag === 'win' ? k === (x.star < w.star ? 'less' : null) : k === 'later', x);      // 別張也寫「剋他」：這一步還沒教＝「等一下教」；教過了＝「星數少，扣得少」
    else hit(k, k === null, x);
  }
  if (!apex) hit(R.why({ i: 'ace' }), R.why({ i: 'ace' }) === 'ace', 'ace');      // 還沒教到就點名盤＝「名盤先留著」
}
section('2 點錯回的話：每一種都真的會出現、句子裡叫你找的標籤台上看得到', () => {
  for (const k of ['lose', 'tie', 'hard', 'less', 'later', 'ace', 'loseAlt', 'tieAlt']) ok(WHY[k] > 0, '走法裡沒有出現過這一句：' + SAY[k], WHY);
  ok(/被他剋/.test(SAY.lose) && /『剋』/.test(SAY.lose) && /『剋』/.test(SAY.tie) && /剋不動/.test(SAY.hard) && /『剋』/.test(SAY.hard) && /星數少/.test(SAY.less) && /等一下/.test(SAY.later) && /名盤/.test(SAY.ace), '句子講的東西', SAY);
  return Object.entries(WHY).map(([k, n]) => (k === '（保底）' ? k : '「' + SAY[k] + '」') + ' ' + n).join('、');
});
section('3 標籤一手多教一個：老闆的話裡提到的標籤，那一手看得到；第一次提到的那一手就是第一次看得到的那一手', () => {
  const firstSeen = {}, firstSaid = {};
  U.words.forEach((l, k) => l.forEach(x => { if (!(x in firstSeen)) firstSeen[x] = k + 1; }));
  for (const st of U.steps) for (const q of (typeof st.text === 'object' ? Object.values(st.text) : [st.text]).join('').matchAll(/『(.+?)』/g)) {
    const key = Object.keys(WORD).find(k => WORD[k] === q[1]), h = +st.id[1]; if (!ok(!!key, '老闆說了台上沒有的標籤：『' + q[1] + '』', st.id)) continue;
    ok(!U.words[h - 1] || U.words[h - 1].includes(key), st.id + ' 說『' + q[1] + '』那一手看得到', U.words[h - 1]);
    if (!(key in firstSaid)) firstSaid[key] = h;
  }
  eq(firstSaid, { tie: 1, win: 2, lose: 4, hard: 6 }, '第一次說『平手』『剋』『被剋』『難剋』');
  for (const k of Object.keys(firstSaid)) eq(firstSeen[k], firstSaid[k], WORD[k] + '：第一次看得到的那一手就教');
  eq(firstSeen, { tie: 1, win: 2, lose: 4, hard: 6 }, '每一手多出來的標籤');
  // 沒教到的那一格空著：第 1 手台上真的有寫「剋他」「被剋」的別張被收起來（不然就會跟「先學比星數」打架）
  let hid = 0; for (const t of TIERS) { const d = start(t, PICKS[0]), w = U.words[0]; hid += row(d).filter(x => !w.includes(x.tag)).length; } ok(hid > 0, '第 1 手有別種標籤被收起來');
});
section('5 跳過教學：任何一手跳過，他的聲望縮到 10 以下、標籤全開、什麼都能點；照著「挑寫『剋』的」打得贏', () => {
  let n = 0, win = 0, tot = 0; const solo = {}, direct = t => (direct[t] || (direct[t] = start(t, PICKS[0], { tutorial: false })));
  for (const t of TIERS) for (let h = 1; h <= 7; h++) for (let k = 0; k < 20; k++) {
    const d = start(t, PICKS[(k * 37 + h) % PICKS.length]), X = E.tutOf(C, t), R = runner(t, d);
    for (let q = 1; q < h; q++) { const p = X.script[t].pick[q - 1], w = q === 4 ? TUT.bestWin(TUT.rowOf(E, d)) : p === 'blocked:o' ? E.blockedChoice(d, 'o') : { i: d.p.hand.findIndex(c => c && c.id === p.id), attr: p.attr }; E.resolveTurn(d, { i: w.i, attr: w.attr }, {}); }
    const hp0 = d.e.hp, me = d.p.hp, z = E.tutRelease(d, C); n++;
    ok(!!z && d.e.hp === Math.min(hp0, 10) && d.e.max === 10 && !d.script && d.p.hp === me && d.n === h && !d.over, '第 ' + h + ' 手跳過：他的聲望 ' + '最多 10、你的不變、還是同一手', [t, hp0, d.e.hp, d.e.max]);
    R.skip(); ok(R.words() === null && R.gate({ kind: 'apex', op: 'open' }) && R.gate(card(d, 0)) && R.gate(thr(d, 0, 'c')), '跳過之後什麼都能點、標籤全部看得到', t);
    // v143 審查：老闆那句跟台上對得上（有「剋他」才叫人挑「剋他」，挑了真的剋中；沒有＝叫人挑「比星」，台上真的有比星）；之後他換著出、不唬人＝跟選單直接跳過同一份
    { const W = E.view(d).words, key = TUT.soloKey(W, TUT.altWin(E, d)), G = row(d), g = G.filter(x => x.tag === 'win'), al = E.legalActions(d).filter(x => !x.ace && E.v9Tag(d, x, 'raise') === 'win'); solo[key] = (solo[key] || 0) + 1;
      ok(key === 'solo' ? g.length > 0 : key === 'soloAlt' ? !g.length && al.length > 0 : !al.length && G.some(x => x.tag === 'tie'), '第 ' + h + ' 手跳過：老闆說的那一種台上真的有', [t, key, G.map(x => x.tag)]);
      (key === 'soloAlt' ? al : g).forEach(x => { const c = JSON.parse(JSON.stringify(d)), cl = E.resolveTurn(c, { i: x.i, attr: x.attr }, {}).find(e => e.t === 'clash'); ok(cl.kind === 'counter', '第 ' + h + ' 手跳過：寫「剋他」的真的剋中', [t, cl.kind, cl.eAttr, d.plan.hint.attr]); });
      ok(!d.plan.bluff && JSON.stringify(d.mix) === JSON.stringify(direct(t).mix) && !!d.mix, '跳過之後他換著出、不唬人（跟選單直接跳過同一份）', [t, h, d.plan.bluff, d.mix]); }
    const back = JSON.parse(JSON.stringify(d)); ok(back.e.max === 10 && !back.script, '存檔再讀回來還是一樣', t);
    // 照老闆那一句打：有「剋他」就出星數最多的那張，沒有就挑比星數裡星數最多的
    for (let g = 0; g < 40 && !d.over; g++) { const r = row(d), b = r.filter(x => x.tag === 'win').sort((p, q) => q.star - p.star)[0] || r.filter(x => x.tag === 'tie' || x.tag === 'hard').sort((p, q) => q.star - p.star)[0] || r[0]; E.resolveTurn(d, { i: b.i, attr: b.attr }, {}); }
    ok(!!d.over, '跳過之後打得完', t); tot++; if (d.over && d.over.win) win++;
  }
  ok(win / tot >= 0.9, '照「挑寫『剋』的出」打，十場至少贏九場（' + win + '／' + tot + '）');
  ok(solo.solo > 0 && solo.soloTie > 0 && solo.soloAlt > 0, '三句都講到過', solo);
  return n + ' 場、照那一句打贏 ' + win + '／' + tot + '；' + JSON.stringify(solo);
});
// 店主 2026-12-23：「前一回合冷門3剋不動經典5 為何這一場就可以？」——第 6 手剛教「差 2 星剋不動」，第 7 手同一張唱片（同一種屬性）從「難剋」變「剋他」，老闆一定要講
section('8 第 6→7 手：同一張唱片從「難剋」變「剋他」一定有講為什麼（經典流：他這次只有幾顆星；冷門流：名盤播完、整排改出冷門；硬蕊流：不會發生）', () => {
  const Z = { hall: 0, pearl: 0, heresy: 0 }, S = U.steps, tx = (id, t) => { const x = S.find(s => s.id === id).text; return typeof x === 'string' ? x : x[t]; };
  const T = t => E.tutOf(C, t), at = (d, p) => p === 'last:o' ? { i: TUT.lastIdx(d), attr: 'o' } : p === 'blocked:o' ? E.blockedChoice(d, 'o') : { i: d.p.hand.findIndex(c => c && c.id === p.id), attr: p.attr };
  for (const t of TIERS) for (const p of PICKS) {
    const d = start(t, p).duel || start(t, p); let five = null;
    for (let h = 0; h < 7; h++) {
      const now = new Map(row(d).map(r => [r.id + r.attr, r.tag]));
      if (h === 5) five = now;
      if (h === 6) { const flip = [...now].filter(([k, v]) => v === 'win' && five.get(k) === 'hard'); if (flip.length) { Z[t]++; if (t === 'heresy') ok(false, '硬蕊流第 7 手：同一張從「難剋」變「剋他」', [p, flip]); if (t === 'hall') ok(/只有 \{e\} 顆星，剋得動/.test(tx('s7e', 'hall')), '經典流：老闆講他這次星數少'); if (t === 'pearl') ok(false, '冷門流還沒播名盤就變「剋他」', [p, flip]); } break; }
      const w = at(d, T(t).script[t].pick[h]); E.resolveTurn(d, { i: w.i, attr: w.attr }, {});
    }
  }
  ok(/差幾星都剋得動/.test(tx('s7d', 'pearl')) && /改出冷門/.test(tx('s7g', 'pearl')), '冷門流：播完整排變「剋他」、換成冷門，兩句都有講');
  return '每派 ' + PICKS.length + ' 種挑法；會變的：經典流 ' + Z.hall + '（有講）、冷門流 ' + Z.pearl + '、硬蕊流 ' + Z.heresy;
});
section('6 重看教學：牌跟序章一樣、聲望一樣（不動這一趟的東西）', () => {
  for (const t of TIERS) for (const last of [null, PICKS[0], PICKS[PICKS.length - 1]]) {
    const d = TUT.replayDuel(C, t, 7, E, { bargain: last }).duel; eq([d.e.hp, d.n, d.p.hand.length, !!d.p.ability.v10], [HP[t], 1, 5, true], ZH[t] + ' 重看那場');
    const R = runner(t, d); eq([R.v12, R.cur().id, R.words()], [true, 's1a', ['tie']], ZH[t] + ' 重看從第 1 手第一步開始、標籤也一手多教一個');
  }
});

section('7 跳過之後那一場：已經掀開的那張不換、招牌那張一定出場、不連三手同一種、他講的句子配得上那張唱片（第 1–7 手、播過名盤再跳過、選單直接跳過）', () => {
  const SIG = C.enemies.man.sig.id, TXT = {}, act = new Set(C.hintAct || []); let n = 0, opened = 0, honest = 0, acts = 0;
  for (const a of ATTRS) for (const x of C.hints[a].concat(C.hintLines.one[a], (C.hintLines.more || {})[a] || [])) TXT[x.id] = x.text;
  for (const t of TIERS) for (let h = 0; h <= 7; h++) for (const ace of h ? [0, 1] : [0]) for (let k = 0; k < 12; k++) {
    const d = start(t, PICKS[(k * 41 + h * 7) % PICKS.length], h ? {} : { tutorial: false }), S = E.tutOf(C, t).script[t], at = [ZH[t], h ? '第 ' + h + ' 手跳過' + (ace ? '（播過名盤）' : '') : '選單直接跳過'];
    if (h) {
      for (let q = 1; q < h; q++) { const p = S.pick[q - 1], w = q === 4 ? TUT.bestWin(TUT.rowOf(E, d)) : p === 'blocked:o' ? E.blockedChoice(d, 'o') : { i: d.p.hand.findIndex(c => c && c.id === p.id), attr: p.attr }; E.resolveTurn(d, { i: w.i, attr: w.attr || p.attr }); }
      if (ace) { if (!E.canApex(d)) continue; E.activateApex(d); }
      const id0 = d.e.hand[d.plan.idx].id, on = d.p.apexOn; E.tutRelease(d, C);
      if (on && on.open && on.n === d.n) { opened++; ok(d.e.hand[d.plan.idx].id === id0, '名盤掀開來看過的那張，跳過之後還是那張', at); }
    }
    n++; ok(d.tell > 0 && !!d.e.fit && Array.isArray(d.hintTable.act), '他講的句子照唱片挑（tell、fit、act 都接上）', at);
    const back = clone(d); eq([back.tell, !!back.e.fit], [d.tell, true], '存檔再讀回來還是一樣', at);
    let first = true, seen = (d.log || []).some(l => l.eId === SIG), last = null, run = 0; (d.log || []).forEach(l => { run = l.eAttr === last ? run + 1 : 1; last = l.eAttr; });
    for (let g = 0; g < 60 && !d.over; g++) {
      const hint = E.view(d).hint, r = row(d), b = r.filter(x => x.tag === 'win').sort((p, q) => q.star - p.star)[0] || r.filter(x => x.tag === 'tie' || x.tag === 'hard').sort((p, q) => q.star - p.star)[0] || r[0];
      const cl = E.resolveTurn(d, { i: b.i, attr: b.attr }).find(e => e.t === 'clash'); if (cl.eCard.id === SIG) seen = true;
      run = cl.eAttr === last ? run + 1 : 1; last = cl.eAttr; ok(run < 3, '不連三手同一種', at);
      if (hint && hint.kind === 'one' && !(first && h)) {                        // 跳過的那一手：句子是劇本寫好的（那幾句本來就對得上）
        if (cl.eAttr === hint.attr) { honest++; if (act.has(hint.line)) acts++; ok(E.hintFits(C.hintFit[hint.line], E.hintFacts(C.cards[cl.eCard.id])), '照實出的那一手，句子配得上翻開的那張', at.concat(TXT[hint.line], cl.eCard.id)); }
        else ok(!act.has(hint.line), '手上做的不騙人：動作句只在照實的那一手', at.concat(TXT[hint.line]));
      }
      first = false;
    }
    ok(seen, '招牌那張（結尾掉在地上的那張）那一場出過', at); ok(!!d.over, '打得完', at);
  }
  ok(opened > 0, '真的有測到「名盤掀開之後才跳過」', opened); ok(acts > 0, '動作句也真的講到過', acts);
  return n + ' 場；掀開之後才跳過 ' + opened + ' 場；照實的 ' + honest + ' 手（動作句 ' + acts + '）';
});

console.log('\n' + pass + ' passed, ' + fail + ' failed（' + ((Date.now() - T0) / 1000).toFixed(1) + ' 秒）');
if (fail) { for (const [k, l] of fails) console.log('  ✗ ' + k + (l.n > 1 ? '（' + l.n + ' 次）' : '') + '\n      ' + l.join('\n      ')); process.exit(1); }

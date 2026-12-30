// v12 M 線：配件說明（C.shop12.gear）逐件跟引擎核對——新牌桌真的開一場（newRun → startFight），有那件／沒那件各算一次，字上寫的「誰做什麼、扣誰、扣多少」都要跟引擎一樣
//   node test/v12-m.test.mjs      # 有一件不對 exit 1
// 每一件都做兩件事：①句子裡的數字＝引擎那件現在的效果（C.v7.relics.fx → C.relics[id].fx → engine CFG）；②照句子寫的條件去算（條件成立差剛好那麼多、不成立一點都不差）
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const EN = require(path.join(HERE, '../engine.js')), C0 = require(path.join(HERE, '../content.js')), C = Object.assign({}, C0, { v18: Object.assign({}, C0.v18, { on: false }), v9: Object.assign({}, C0.v9, { tal: Object.assign({}, C0.v9.tal, { rules: Object.assign({}, C0.v9.tal.rules, { fac: false }) }) }) });   // 這支量的是原本那 20 件：v18（新六件、真空管換效果）關掉；v18 的在 engine #84、e2e-v18 #9；天賦樹也關掉（經典流「出過一次經典，之後少扣」會跟配件的少扣疊在一起，量不出配件自己的數字）
const A = ['c', 'o', 'h'], cl = x => JSON.parse(JSON.stringify(x)), G = Object.fromEntries(Object.entries(C.shop12.gear).filter(([id]) => !(C.relics[id] || {}).v18)), T8 = 'hall';
let pass = 0; const fails = [];
const ok = (c, name, info) => { if (c) { pass++; return true; } fails.push(name + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 500) : '')); return false; };

// ---- 一趟新牌桌的（第 2 趟起、序章打完；一直走到真的能開打）----
const newR = (sk, pos) => { const r = EN.newRun(C, { seedKey: sk, runNo: 2, ace: 'hall', prologue: false }); if (pos > 1) EN.jumpTo(r, C, pos); return r; };
const fight = (sk, relics, pos, prep) => { const r = newR(sk, pos || 2); r.relics = relics.slice(); r.atk = 0; r.def = 0; if (prep) prep(r); const f = EN.startFight(r, C, {}); return f ? f.duel : null; };
{ const r = newR('v12m-0', 2); ok(!!r.v9 && r.v7 && r.v7.rules.c4 === true && EN.deckOn(r), '量的是新牌桌、整包輪流的一趟', { v9: !!r.v9 }); }

// ---- 哪幾件要有字：配得到的每一件（headphone 還沒開）；不多、不少；每句 ≤26 字 ----
{ const want = Object.keys(C.relics).filter(id => C.relics[id].v4 !== false && !C.relics[id].v18).sort();
  ok(want.length === 20 && JSON.stringify(Object.keys(G).sort()) === JSON.stringify(want), '配得到的 20 件都有說明、沒有多的', { want, got: Object.keys(G) });
  ok(Object.values(G).every(t => typeof t === 'string' && [...t].length <= 26 && /。$/.test(t)), '每句 ≤26 字、句號收尾', Object.entries(G).filter(([, t]) => [...t].length > 26)); }

// ---- 逐個合法動作 × 他出的（三色 × 1–6 星）比：rule(a 沒那件, b 有那件, act, e, duel) → 'hit'（條件成立而且差對了）｜true（不成立、一點都沒差）｜其他＝錯 ----
const same = (a, b) => a.kind === b.kind && a.toE === b.toE && a.toP === b.toP;
function cmp(id, rule, o) {
  o = o || {}; let n = 0, hit = 0, first = null;
  for (let s = 1; s <= 14; s++) {
    const d0 = fight('v12m-' + s, [], o.pos, o.prep), d1 = fight('v12m-' + s, [id], o.pos, o.prep); if (!d0 || !d1) continue;
    if (o.duel) { o.duel(d0); o.duel(d1); }
    for (const act of EN.legalActions(d0)) for (const attr of A) for (let star = 1; star <= 6; star++) {
      const e = { attr, star }, a = EN.preview(d0, act, e), b = EN.preview(d1, act, e); if (!a || !b) continue;
      n++; const v = rule(a, b, act, e, d0, d1); if (v === 'hit') hit++; else if (v !== true && !first) first = { s, act, e, a: [a.kind, a.toE, a.toP], b: [b.kind, b.toE, b.toP], v };
    }
  }
  return ok(n > 300 && hit > 0 && !first, id + '：「' + G[id] + '」', first || { n, hit });
}
const RX = C.v7.relics.fx, nums = id => (G[id].match(/\d+/g) || []).map(Number), fx = id => RX[id] || C.relics[id].fx || {};
const eqNums = (id, want) => ok(JSON.stringify(nums(id)) === JSON.stringify(want), id + '：句子裡的數字＝引擎的', { text: G[id], nums: nums(id), want });
const plus = (a, b, dE, dP) => a.kind === b.kind && b.toE === a.toE + dE && b.toP === a.toP + dP;
const isAce = act => !!act.ace || act.i === 'ace', my = (d, act) => (isAce(act) ? null : d.p.hand[act.i][act.attr]);   // 我這張這種屬性幾星（引擎開打時已經算好聽膩、壓過的）
const lied = (d, attr) => { const h = EN.view(d).hint; return !!h && (h.kind === 'one' ? attr !== h.attr : h.kind === 'half' ? attr === h.not : false); };   // 他說了一種、出的不是那種＝唬

// 防塵套：每場第一次被剋少扣 2（扣到 0 為止；扣到 0 那一下他的品味也不加）；用掉了就不再有
eqNums('dustcover', [fx('dustcover').guard]);
cmp('dustcover', (a, b) => a.kind === 'countered' ? (b.kind === a.kind && b.toE === a.toE && (a.toP - b.toP === fx('dustcover').guard || b.toP === 0 && b.toP < a.toP) ? 'hit' : 'x') : same(a, b));
{ const o = { duel: d => { d.p.dustUsed = true; } }; let bad = 0; for (let s = 1; s <= 6; s++) { const d0 = fight('v12m-' + s, []), d1 = fight('v12m-' + s, ['dustcover']); o.duel(d1); for (const act of EN.legalActions(d0)) for (const attr of A) for (let star = 1; star <= 6; star++) if (!same(EN.preview(d0, act, { attr, star }), EN.preview(d1, act, { attr, star }))) bad++; } ok(bad === 0, 'dustcover：第二次被剋就不擋了', bad); }
// 三件單色：只有你用那一種屬性剋中才多扣
for (const [id, at] of [['obi', 'c'], ['testpress', 'o'], ['stylus', 'h']]) { eqNums(id, [fx(id).colorHit]); ok(G[id].includes({ c: '經典', o: '冷門', h: '硬蕊' }[at]), id + '：寫的是' + at); cmp(id, (a, b, act) => a.kind === 'counter' && act.attr === at ? (plus(a, b, fx(id).colorHit, 0) ? 'hit' : 'x') : same(a, b)); }
// 唱片清潔液：出一樣的屬性、比星沒輸（平手或你贏）
eqNums('cleaner', [fx('cleaner').sameHit]);
cmp('cleaner', (a, b, act, e) => act.attr === e.attr && (a.kind === 'tie' || a.kind === 'mirrorWin') ? (plus(a, b, fx('cleaner').sameHit, 0) ? 'hit' : 'x') : same(a, b));
// 三件加星：你出那一種屬性就 +1 星（＝那張原本就多一顆星算出來的結果）；王牌不加
for (const [id, at] of [['boost_c', 'c'], ['boost_o', 'o'], ['boost_h', 'h']]) {
  eqNums(id, [EN.CFG.boostStar]); ok(G[id].includes({ c: '經典', o: '冷門', h: '硬蕊' }[at]) && /名盤不算/.test(G[id]), id + '：寫的是' + at + '、名盤不算');
  cmp(id, (a, b, act, e, d0) => { if (isAce(act) || act.attr !== at) return same(a, b); const t = cl(d0); t.p.hand[act.i][at] += EN.CFG.boostStar; const w = EN.preview(t, act, e); return same(w, b) ? 'hit' : 'x'; });
}
// 監聽喇叭：他第一次唬（一場一次）扣他 2；每次被你看穿（唬又被你剋中）再扣 2，可以同一手
eqNums('monitor', [fx('monitor').bluffHit, fx('monitor').caughtHit]);
cmp('monitor', (a, b, act, e, d0) => { if (!lied(d0, e.attr)) return same(a, b); return plus(a, b, fx('monitor').bluffHit + (a.kind === 'counter' && a.toE > 0 ? fx('monitor').caughtHit : 0), 0) ? 'hit' : 'x'; });
cmp('monitor', (a, b, act, e, d0) => { if (!lied(d0, e.attr) || a.kind !== 'counter' || !(a.toE > 0)) return same(a, b); return plus(a, b, fx('monitor').caughtHit, 0) ? 'hit' : 'x'; }, { duel: d => { d.e.g2bluff = true; } });   // 唬過第一次了：只剩看穿那 2（每次都有）
// 品相放大鏡、真空管擴大機：開打就先少（上限不動；放大鏡只對達人、藏家）
for (const [id, posOn, posOff] of [['loupe', [4, 5], [2, 3]], ['tube', [2, 3, 4, 5], []]]) {
  eqNums(id, [-fx(id).eHp]); const D = p => [fight('v12m-hp', [], p), fight('v12m-hp', [id], p)].map(d => [d.e.hp, d.e.max]);
  ok(posOn.every(p => { const [x, y] = D(p); return y[0] === x[0] + fx(id).eHp && y[1] === x[1]; }) && posOff.every(p => { const [x, y] = D(p); return y[0] === x[0]; }), id + '：「' + G[id] + '」', posOn.concat(posOff).map(p => [p, EN.classAt(p), D(p)]));
}
ok(/達人、藏家/.test(G.loupe) && EN.classAt(4) === 'elite' && EN.classAt(5) === 'boss' && EN.classAt(3) === 'normal', 'loupe：寫明只對達人、藏家');
// 軟木唱盤墊：他出剋你的那一種、你的星數沒比他少＝反扣 3（他剋得動、剋不動都算）
eqNums('mat', [fx('mat').backHit]);
cmp('mat', (a, b, act, e, d0) => { if (isAce(act)) return true; const theirs = EN.BEATS ? EN.BEATS[e.attr] === act.attr : a.kind === 'countered' || a.by === 'e'; return theirs && my(d0, act) >= e.star ? (plus(a, b, fx('mat').backHit, 0) ? 'hit' : 'x') : same(a, b); });
// 碳纖維刷：每位客人都少帶一張
{ const N = p => [fight('v12m-cut', [], p), fight('v12m-cut', ['brush'], p)].map(d => EN.view(d).eDeckIds.length - ((EN.view(d).eCutIds || []).length)); ok(fx('brush').cut === 1 && !fx('brush').cls && [2, 3, 4, 5].every(p => { const [x, y] = N(p); return y === x - 1; }), 'brush：「' + G.brush + '」', [2, 3, 4, 5].map(N)); }
// 針壓計：每場他第一次扣你少扣 1（他有品味才有得少；第 2 位起每位都有）；用掉了就沒有
eqNums('gauge', [fx('gauge').atkFirst]); ok([2, 3, 4, 5, 6, 7, 11, 16].every(p => (fight('v12m-g', [], p).e.atk | 0) >= 1), 'gauge：第 2 位起每一位客人都有品味可以少算');
cmp('gauge', (a, b) => a.toP > 0 ? (plus(a, b, 0, -fx('gauge').atkFirst) ? 'hit' : 'x') : same(a, b));
cmp('gauge', (a, b) => same(a, b) ? 'hit' : 'x', { duel: d => { d.e.g2atk = true; } });
// 唱頭放大器：連兩手剋中＝第二手多 1、第三手起多 2
eqNums('preamp', [fx('preamp').combo, fx('preamp').combo3]);
for (const [k, add] of [[1, fx('preamp').combo], [2, fx('preamp').combo3], [5, fx('preamp').combo3]]) cmp('preamp', (a, b) => a.kind === 'counter' ? (plus(a, b, add, 0) ? 'hit' : 'x') : same(a, b), { duel: d => { d.p.g2prev = { n: d.n - 1, kind: 'counter', k }; } });
cmp('preamp', (a, b) => same(a, b) ? 'hit' : 'x', { duel: d => { d.p.g2prev = { n: d.n - 1, kind: 'mirrorWin', k: 0 }; } });
// 唱片架：帶著它每打贏 5 位上限 +1、最多 +3（真的一場一場打贏量）
eqNums('rack', [fx('rack').rack, 1, fx('rack').max]);
{ const r = newR('v12m-rack', 2); r.relics = ['rack']; const got = [], h0 = r.maxHp; let lv = 0;
  for (let k = 1; k <= 22; k++) { for (let g = 0; g < 40 && (r.pending || EN.canBargainPick(r)); g++) { const ch = r.pending ? EN.cPolicy(r, C, {}) || EN.runPolicy(r, C) : EN.bargainPolicy(r, C); if (!ch || !EN.choose(r, C, ch).ok) break; }
    if (!r.relics.includes('rack')) r.relics = ['rack']; const f = EN.startFight(r, C, {}); if (!f) break; f.duel.e.hp = 0; f.duel.over = { win: true, by: 'ko' }; const b = r.g2rackHp | 0; const x = EN.finishFight(r, C); if (!x) break; if ((r.g2rackHp | 0) > b) got.push(k); }
  ok(JSON.stringify(got) === JSON.stringify([5, 10, 15]) && (r.g2rackHp | 0) === 3, 'rack：「' + G.rack + '」（打贏第 5、10、15 位各 +1，之後不再加）', { got, n: r.g2rackHp }); }
// 音響櫃：身上滿三件（算它自己；側袋不算）剋中才多 1
eqNums('cabinet', [fx('cabinet').fullHit]); ok(fx('cabinet').need === 3 && /三件（它也算）/.test(G.cabinet), 'cabinet：寫滿三件、它自己也算');
{ const two = ['cabinet', 'rack'], three = ['cabinet', 'rack', 'loupe'], bad = []; let hit = 0;
  for (let s = 1; s <= 8; s++) { const z = [[], two, three, two.concat('sleeve')].map(R => fight('v12m-cab' + s, R, 2)); const [d0, d2, d3] = z;
    for (const act of EN.legalActions(d0)) for (const attr of A) for (let star = 1; star <= 6; star++) { const e = { attr, star }, a = EN.preview(d0, act, e), b = EN.preview(d2, act, e), c = EN.preview(d3, act, e);
      if (!same(a, b)) bad.push(['two', act, e]); if (a.kind === 'counter' ? !plus(a, c, fx('cabinet').fullHit, 0) : !same(a, c)) bad.push(['three', act, e]); else if (a.kind === 'counter') hit++; } }
  ok(!bad.length && hit > 0, 'cabinet：「' + G.cabinet + '」', bad.slice(0, 3)); }
// 鑽石唱針：剋中多扣他 2、被剋也多扣你 2
eqNums('diamond', [fx('diamond').hit, fx('diamond').hurt]);
cmp('diamond', (a, b) => a.kind === 'counter' ? (plus(a, b, fx('diamond').hit, 0) ? 'hit' : 'x') : a.kind === 'countered' ? (plus(a, b, 0, fx('diamond').hurt) ? 'hit' : 'x') : same(a, b));
// 超音波洗碟機：聽膩的那張剋中多 3；沒聽膩的不加
eqNums('washer', [fx('washer').wornHit]);
cmp('washer', (a, b) => a.kind === 'counter' ? (plus(a, b, fx('washer').wornHit, 0) ? 'hit' : 'x') : same(a, b), { duel: d => { d.p.hand.forEach(c => { c.worn = 1; }); } });
cmp('washer', (a, b) => same(a, b) ? 'hit' : 'x', { duel: d => { d.p.hand.forEach(c => { c.worn = 0; }); } });
// 唱片袋側袋：台上多一張、不佔三件的位子
{ const a = EN.view(fight('v12m-sl', [], 3)).hand.length, b = EN.view(fight('v12m-sl', ['sleeve'], 3)).hand.length, r = newR('v12m-sl', 3); r.relics = ['obi', 'tube', 'gauge'];
  ok(b === a + 1 && EN.isSlotRelic(C, 'sleeve') && EN.relicFull(r, C, 'loupe') && !EN.relicFull(r, C, 'sleeve'), 'sleeve：「' + G.sleeve + '」', { a, b }); }

// ---- 結果框那格、名字：清潔液、針壓計（M19；「品味 −1」看不出是誰的）----
ok(C.relics.cleaner.name === '唱片清潔液' && C.v7.relics.text.cleaner.note === '清潔液：他 −' + fx('cleaner').sameHit && C.relics.gauge.note === '針壓計：少扣 ' + fx('gauge').atkFirst, '清潔液的名字與結果框、針壓計的結果框', [C.relics.cleaner.name, C.v7.relics.text.cleaner.note, C.relics.gauge.note]);

// ---- v143：藏家的木箱至少一張好貨、至少一張收進背包會變強（C.waveC.chest.sure9）；別的趟（run.v9 沒開）照舊那一套 ----
{ let n = 0, gold = 0, up = 0, old = 0; const bad = [], CX = Object.assign({}, C, { waveC: Object.assign({}, C.waveC, { chest: Object.assign({}, C.waveC.chest, { sure9: false }) }) });
  for (let s = 1; s <= 40; s++) for (const pos of [5, 10]) {
    const mk = () => { const r = newR('v12m-ch' + s, pos); const f = EN.startFight(r, C, {}); return f ? [r, f.duel] : null; }, A = mk(), B = mk(), O = mk(); if (!A) continue; n++;
    const met = A[1].e.deckIds.slice(0, 4), R = EN.chestRow(A[0], C, A[1], met, pos, false), g = R.src.some(x => x === 'gold' || x === 'apex'), u = R.cards.some(id => EN.bagGain(A[0], C, id) > 0.005);
    if (g) gold++; else bad.push(['沒有好貨', s, pos, R.src]); if (u) up++;
    delete B[0].v9; const b = EN.chestRow(B[0], C, B[1], met, pos, false), o = EN.chestRow(O[0], CX, O[1], met, pos, false); if (JSON.stringify(b.cards) === JSON.stringify(o.cards) && JSON.stringify(b.src) === JSON.stringify(o.src)) old++; else bad.push(['舊的那一套變了', s, pos]);
    if (R.cards.length !== 3 || new Set(R.cards).size !== 3 || R.cards.some(id => A[0].bag.includes(id))) bad.push(['張數或重複', s, pos, R.cards]);
  }
  ok(n >= 70 && gold === n && up >= n * 0.95 && old === n && !bad.length, '藏家的木箱：每一箱都有好貨、' + up + '/' + n + ' 箱至少一張會讓背包變強；新牌桌以外的照舊', bad.slice(0, 3)); }

// ---- v143（審查 engine-1、engine-3）：背包已經很強的時候，木箱照樣有一張會變強的（好貨池整池找；沒有再從全部的唱片找）；換上來的先挑唱片櫃還沒有的 ----
{ const bad = [], P = EN.wcPool(C, 0); let n = 0, full = 0, sw = 0, own = 0;
  for (let s = 1; s <= 14; s++) for (const pos of [5, 10, 15, 25]) {
    const r = newR('v12m-cs' + s, pos); let i = s * 131 % P.length; for (let k = 0; k < 500 && r.bag.length < pos + 2; k++) { i = (i + 397) % P.length; const id = P[i].id; if (!r.bag.includes(id) && EN.bagGain(r, C, id) > 0.005) r.bag.push(id); }   // 只收會變強的
    const f = EN.startFight(r, C, {}); if (!f) continue; const cl = x => JSON.parse(JSON.stringify(x)), met = f.duel.e.deckIds.slice(0, 4), up = (q, id) => EN.bagGain(q, C, id) > 0.005; n++;
    const a = cl(r), R = EN.chestRow(a, C, f.duel, met, pos, false); if (R.cards.length !== 3 || new Set(R.cards).size !== 3 || R.cards.some(id => r.bag.includes(id)) || R.src.length !== 3) bad.push(['張數或重複', s, pos, R]);
    if (!R.cards.some(id => up(r, id))) { if (P.some(c => !r.bag.includes(c.id) && up(r, c.id))) bad.push(['有得變強卻沒給', s, pos, R.cards]); else full++; }
    // 唱片櫃已經有一半：木箱裡「會變強」的金邊那張，先給還沒有的
    const has = id => { let h = s; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 2 === 0; };
    EN.setCtx({ owned: has }); const b = cl(r), Q = EN.chestRow(b, C, f.duel, met, pos, false); EN.setCtx(null);
    const gu = Q.gold.filter(id => up(r, id)); if (gu.length) { sw++; if (gu.every(has)) { own++; if (EN.wcPool(C, EN.wcTh(C, pos, 'gold', r.tier)).some(c => !has(c.id) && !r.bag.includes(c.id) && !Q.cards.includes(c.id) && !(r.road || []).includes(c.id) && !f.duel.e.deckIds.includes(c.id) && up(r, c.id))) bad.push(['給了唱片櫃已經有的', s, pos, gu]); } }
  }
  ok(n >= 50 && !bad.length && sw >= 20, '藏家的木箱（背包很強）：' + n + ' 箱裡 ' + (n - full) + ' 箱有一張會變強，' + full + ' 箱是整池都沒有更好的；唱片櫃有一半的時候，' + sw + ' 箱的金邊會變強、' + own + ' 箱只剩已經有的', bad.slice(0, 3)); }

// ---- v143：挖寶攤的攤名跟翻出來的唱片對得上（C.waveC.stall.name9；古典樂迷的書房原本八成沒有一張古典）----
{ const ST = C.waveC.stall, Z = {}, bad = [];
  for (let i = 0; i < 240; i++) {
    const r = newR('v12m-dig' + i, [5, 10, 15, 20][i % 4] + 1);
    r.pending = { type: 'stall', mode: 'market', q: [], k: 0, after: r.pos - 1, tiles: ['dig'], free: [], slots: 3, left: 3, went: {}, acts: {}, seen: {}, cur: null };
    EN.choose(r, C, { type: 'stallEnter', kind: 'dig' }); const cur = r.pending && r.pending.cur; if (!cur || !cur.cards) { bad.push(['進不去', i]); continue; }
    const nm = ST.digNames.find(x => x.id === cur.name); if (!nm) continue; const hit = c => (nm.genres || []).some(g => (c.genres || []).includes(g)) || (nm.region || []).includes(c.region);
    const q = Z[cur.name] = Z[cur.name] || { n: 0, zero: 0 }; q.n++; if ((nm.genres || nm.region) && !cur.cards.some(id => hit(C.cards[id]))) { q.zero++; if (bad.length < 3) bad.push([nm.id, cur.cards]); }
  }
  ok(!bad.length && Object.keys(Z).length >= 6, '挖寶攤：每一攤至少一張對得上攤名（' + Object.keys(Z).map(k => k + ' ' + Z[k].n).join('、') + '）', bad); }
// 樂歷 Lv7 的第四張也一樣（審查 engine-2：原本爵士櫃的第四張六成不是爵士）；金邊換掉的那張不算
{ const ST = C.waveC.stall, bad = []; let n = 0;
  for (let i = 0; i < 240; i++) {
    const r = newR('v12m-dg4' + i, [5, 10, 15, 20][i % 4] + 1); r.digN = 4;
    r.pending = { type: 'stall', mode: 'market', q: [], k: 0, after: r.pos - 1, tiles: ['dig'], free: [], slots: 3, left: 3, went: {}, acts: {}, seen: {}, cur: null };
    EN.choose(r, C, { type: 'stallEnter', kind: 'dig' }); const cur = r.pending && r.pending.cur, nm = cur && ST.digNames.find(x => x.id === cur.name); if (!nm || !(nm.genres || nm.region)) continue;
    if (cur.cards.length !== 4 || new Set(cur.cards).size !== 4) bad.push(['不是四張', i, cur.cards]); const c = C.cards[cur.cards[3]]; if (cur.gold === c.id) continue; n++;
    if (!((nm.genres || []).some(g => (c.genres || []).includes(g)) || (nm.region || []).includes(c.region)) || (nm.y9 && (c.year | 0) > nm.y9) || (nm.r9 && c.region !== nm.r9)) bad.push([nm.id, c.id]);
  }
  ok(n >= 120 && !bad.length, '挖寶攤第四張（樂歷 Lv7）：' + n + ' 張都對得上攤名', bad.slice(0, 3)); }

// ---- v143（審查 shop-6）：門票「今天還能算 n 張」＝照著買滿，每一張都真的 +20（先逛過唱盤、公關片、錄音室，路線樂歷另外有總上限）；舊規則那一趟照舊只看門票自己的上限 ----
{ const bad = [], per = C.waveC.stall.gig.lexp | 0; let n = 0, less = 0;
  for (let i = 0; i < 200; i++) {
    const r = newR('v12m-gg' + i, [6, 11, 16, 21, 26][i % 5]); r.bestStreak = [0, 3, 5, 10, 20][(i / 5 | 0) % 5]; r.lexp = { gig: per * (i % 3), home: 20 * (i % 4), promo: 10 * (i % 5), demo: 15 * (i % 3), packet: 0 };
    const gain = q => EN.careerGain(C, EN.runSummary(q), { best: 99, tier: 0, lowMul: 1 }), k = EN.gigRoom(r, C), g0 = gain(r), q = cl(r); q.lexp.gig += per * k; const g1 = gain(q); n++;
    if (g1.total - g0.total !== per * k) bad.push(['買滿沒有全算', i, k, g1.total - g0.total]);
    const z = cl(r); z.lexp.gig += per * (k + 1); if (gain(z).total - g0.total >= per * (k + 1)) bad.push(['其實還能再算一張', i, k]);
    const o = cl(r); delete o.v9; const kO = EN.gigRoom(o, C); if (kO < k) bad.push(['舊規則變少了', i]); if (k < kO) less++;
  }
  ok(n === 200 && !bad.length && less > 20, '門票「還能算 n 張」：' + n + ' 種情況照著買滿都真的 +20×n（其中 ' + less + ' 種原本多寫了）', bad.slice(0, 3)); }

// ---- v143（自己試玩）：市集擺出演唱會＝至少還有一張票算樂歷（從中繼點開局的第一個市集原本一半會擺出來、一張都不能買）；其他攤數不變、至少一攤藍框；舊規則那一趟照舊會擺 ----
{ const bad = [], BLUE = C.waveC.stall.blue; let n = 0, gig = 0, old = 0;
  for (let i = 0; i < 240; i++) {
    const from = [0, 10, 20, 30][i % 4], pos = from ? from + 1 : [11, 16, 21, 26][(i / 4 | 0) % 4], r = newR('v12m-gn' + i, pos); if (from) r.cpFrom = from; r.lexp = { gig: 0, home: 0, promo: 0, demo: 0, packet: 0 }; r.pending = null;
    const o = cl(r); delete o.v9; EN.stallSession(r, C); EN.stallSession(o, C); const t = (r.pending || {}).tiles || [], u = (o.pending || {}).tiles || []; if (!t.length) continue; n++;
    if (t.includes('gig')) { gig++; if (EN.gigRoom(r, C) <= 0) bad.push(['擺出來卻不能買', i, r.pos, from]); } if (u.includes('gig') && EN.gigRoom(o, C) <= 0) old++;
    if (t.length !== u.length) bad.push(['攤數變了', i, t.length, u.length]); if (!t.some(k => BLUE.includes(k))) bad.push(['沒有藍框攤', i, t]); if (new Set(t).size !== t.length) bad.push(['重複', i, t]);
  }
  ok(n >= 200 && gig > 15 && old > 60 && !bad.length, '市集擺出演唱會的 ' + gig + ' 次都還有票算樂歷（' + n + ' 個市集；舊規則同一批有 ' + old + ' 次擺了卻一張都不算）', bad.slice(0, 3)); }

// ---- v143（審查 shop-5、複核員）：算命答完一題，阿姨接的那句「『…』啊。」——題庫每一個答案切出來引號都成對、不是空的（用 stalls.js 真的那一行切）----
{ const fs = await import('node:fs'), src = fs.readFileSync(path.join(HERE, '../stalls.js'), 'utf8'), m = /S\.moodA = String\(\(q\.o \|\| \[\]\)\[k\] \|\| ''\)(\.split\([^;]*'\$1'\));/.exec(src), bad = []; let n = 0;
  if (ok(!!m, 'stalls.js 找得到阿姨接話那一行')) { const cut = new Function('t', 'return t' + m[1]), J = JSON.parse(fs.readFileSync(path.join(HERE, '../../mood-quiz.json'), 'utf8')), Q = Array.isArray(J) ? J : Object.values(J).find(Array.isArray);
    for (const q of Q) for (const o of q.o || []) { const t = typeof o === 'string' ? o : o.t, a = cut(String(t || '')); if (!t) continue; n++; let d = 0, k = !!a.trim(); for (const c of a) { if ('「『'.includes(c)) d++; if ('」』'.includes(c) && --d < 0) k = false; } if (d || !k) bad.push([q.id, t, a]); }
    ok(n > 400 && !bad.length, '算命阿姨接的那句：' + n + ' 個答案引號都成對', bad.slice(0, 3)); } }

// ---- v143（審查 duel-4）：《Zodiac》那一頁寫「多 n 張剋得動」＝照台上那幾格寫的數：播下去真的有 n 格從別的變成「剋他」 ----
{ const bad = [], BIG = Object.values(C.cards).filter(c => !c.tier && Math.max(c.c, c.o, c.h) >= 5).map(c => c.id); let n = 0, m = 0, cn = 0;
  for (let s = 1; s <= 700; s++) {
    const r = EN.newRun(C, { seedKey: 'v12m-zd' + s, runNo: 2, ace: 'pearl', aceId: 'barney wilen|zodiac', prologue: false }); EN.jumpTo(r, C, 2 + s % 14); r.maxHp = 40; r.hp = 40; for (let k = 0; k < 8; k++) { const q = BIG[(s * 7 + k * 31) % BIG.length]; if (!r.bag.includes(q)) r.bag.push(q); }   // 背包厚一點：才會有「一張都不會多剋得動、他改出另一張卻會」的手
    const f = EN.startFight(r, C, {}); if (!f) continue; const d = f.duel;
    for (let k = 0; k < 8 && !d.over; k++) {
      const L = EN.apexLook(d); if (!L || L.op !== 'theirStar') break; n++;
      const w0 = EN.view(d).words, z = cl(d); let ev = null; try { ev = EN.activateApex(z); } catch (_) {} const w1 = ev && EN.view(z).words;
      if (w1 && L.may > 0) { m++; const g = w1.filter((w, i) => w && w0[i] && w0[i].may !== 'win' && w.may === 'win').length; if (g !== L.may) bad.push(['多幾張不對', s, k, L.may, g]); }
      if (w1 && !L.any && !L.n && !L.up && !L.may) { cn++; const hit = EN.legalActions(z).some(a => a && a.i !== 'ace' && !a.ace && EN.v9Word(z, { i: a.i, attr: a.attr }, 'raise') === 'win'); if (hit !== !!L.can) bad.push(['寫剋不到他，其實剋得到', s, k, L, hit]); }
      if (w1 && L.n > 0) { const g = w1.filter((w, i) => w && w0[i] && w0[i].raise !== 'win' && w.raise === 'win').length; if (g !== L.n) bad.push(['剋得動幾張不對', s, k, L.n, g]); }
      const G = EN.legalActions(d).filter(a => a && a.i !== 'ace' && !a.ace); if (!G.length) break; EN.resolveTurn(d, G[(s + k * 3) % G.length], {}); d.p.hp = Math.max(d.p.hp, 9); d.e.hp = Math.max(d.e.hp, 9);
    }
  }
  ok(n > 300 && m > 3 && !bad.length, '《Zodiac》那一頁的張數＝播下去台上真的翻成「剋他」的張數（' + n + ' 手，其中 ' + m + ' 手是「他改出…」那一句；一張都不會變的 ' + cn + ' 手，剋不剋得到他也寫對）', bad.slice(0, 4)); }

// ---- v143：市集那一格寫的「$n 起」＝進攤真的最便宜的那一樣，而且算的時候不動這一趟 ----
{ const bad = []; let n = 0;
  for (let i = 0; i < 30; i++) for (const kind of ['trade', 'market']) {
    const r = newR('v12m-from' + i, [5, 10, 15, 20][i % 4] + 1); r.money = 99999;
    r.pending = { type: 'stall', mode: 'market', q: [], k: 0, after: r.pos - 1, tiles: [kind], free: [], slots: 3, left: 3, went: {}, acts: {}, seen: {}, cur: null };
    const a = JSON.stringify(r), v = EN.stallFrom(r, C, kind), b = JSON.stringify(r); EN.choose(r, C, { type: 'stallEnter', kind }); const cur = r.pending.cur || {};
    const L = (cur.cards || []).filter(id => !r.bag.includes(id)).map(id => EN.priceOf(C, id)); if (kind === 'market') { if ((cur.relics || []).length) L.push(C.waveC.stall.gearPrice); if (EN.gigRoom(r, C) > 0) L.push(EN.gigPrice(r, C, 1)); L.push(C.waveC.stall.market.bag.price); }
    n++; if (a !== b || v !== Math.min(...L)) bad.push([kind, i, v, Math.min(...L), a === b]);
  }
  ok(n === 60 && !bad.length, '「$n 起」：同業調貨、黑膠特賣各 30 場都是真的最低價、算的時候不改這一趟', bad.slice(0, 3)); }

// ---- v143（自己試玩）：側袋不佔三件的位子＝身上最多四件 → 下一趟「挑一件帶著」四件都列、挑哪一件就帶哪一件；舊牌桌照舊只看前三件；只開天賦的一趟也照舊 ----
{ const four = ['sleeve', 'loupe', 'monitor', 'diamond'], o = v => ({ seedKey: 'v12m-carry', runNo: 3, prologue: false, relics: four, v9: v }), off = EN.carryOffer(C, four, o(undefined)), old = EN.carryOffer(C, four, o(false)), tal = EN.carryOffer(C, four, o('tal'));
  ok(off && off.ask && off.n === 1 && off.list.join() === four.join(), '新牌桌：四件都列', off); ok(old && old.list.join() === four.slice(0, 3).join() && tal && tal.list.join() === old.list.join(), '舊牌桌、只開天賦：照舊前三件', [old, tal]);
  ok(EN.carryOffer(C, ['loupe', 'monitor', 'diamond', 'tube'], o(undefined)).list.length === 3, '沒有側袋＝最多三件');
  const bad = []; for (const id of four) { const r = EN.newRun(C, o(undefined)); if (r.relics.join() !== 'sleeve') bad.push(['預設第一件', r.relics]); const x = EN.carrySet(r, C, off.list, id), want = EN.newRun(C, Object.assign(o(undefined), { carry: [id] })); if (!x.ok || r.relics.join() !== id || JSON.stringify(r) !== JSON.stringify(want)) bad.push([id, x, r.relics]); }
  ok(!bad.length, '四件輪流挑：身上就是那一件，跟一開始就那樣開的一趟逐字相同', bad.slice(0, 2)); }

// ---- v143（審查 extra-1）：領獎頁、木箱、攤位寫幾顆星（v7Card），收下去就是幾顆；木箱裡畫「↑」的收下去真的變強，三張都沒有「↑」＝他剩下的牌和整池真的一張都沒有 ----
{ const bad = [], POOL = Object.values(C.cards).filter(c => !c.tier && c.status !== 'draft'); let n = 0, ch = 0, up = 0, none = 0;
  for (let s = 0; s < 12; s++) for (const ace of ['hall', 'pearl', 'heresy']) {
    const r = EN.newRun(C, { seedKey: 'v12m-gs' + s, runNo: 2, ace }), pick = s % 2; let rn = s * 31 + ace.length; const R = k => { rn = (rn * 1103515245 + 12345) & 0x7fffffff; return rn % k; };
    const act = c => { const b = cl(r), x = EN.choose(r, C, c); if (!x || !x.ok) return false; for (const id of r.bag) if (!b.bag.includes(id)) { const v = EN.v7Card(C, b, id), w = EN.v7Card(C, r, id); n++; if (A.some(a => v[a] !== w[a])) bad.push(['寫的星數跟收下去不一樣', s, ace, b.pos, id, A.map(a => v[a]), A.map(a => w[a])]); } return true; };
    for (let g = 0; g < 500 && !r.over && r.pos <= 16; g++) { const k = EN.nextStep(r); if (!k) break;
      if (k === 'fight') { EN.startFight(r, C, {}); const d = r.duel; for (let q = 0; !d.over && q < 80; q++) { d.p.hp = d.p.max; d.e.hp = 1; const L = EN.legalActions(d).filter(a => a && a.i !== 'ace' && !a.ace), b = L.find(a => EN.v9Word(d, { i: a.i, attr: a.attr }, 'raise') === 'win') || L[R(L.length)]; EN.resolveTurn(d, { i: b.i, attr: b.attr }, {}); } if (!d.over) break; EN.finishFight(r, C);
        const P = r.pending; if (P && P.kind === 'chest') { ch++; const base = EN.bagScore(C, r.bag, r), U = P.cards.filter(id => !r.bag.includes(id) && EN.bagGain(r, C, id) > .005); if (!U.length) { none++; const x = POOL.find(c => !r.bag.includes(c.id) && EN.bagGain(r, C, c.id) > .005); if (x) bad.push(['整池還有卻沒給', s, ace, r.pos, x.id]); }
          for (const id of U) { up++; const q = cl(r); EN.choose(q, C, { type: 'take', cardId: id }); if (!(EN.bagScore(C, q.bag, q) - base > .005)) bad.push(['↑ 是假的', s, ace, r.pos, id]); } }
        continue; }
      const P = r.pending || {}; let c = null; if (k === 'reward' && !P.cardDone && (P.cards || []).length) { const L = P.cards.filter(id => !r.bag.includes(id)), G = L.filter(id => EN.bagGain(r, C, id) > .005); c = pick ? (G.length ? { type: 'take', cardId: G[0] } : { type: 'skip' }) : L.length ? { type: 'take', cardId: L[R(L.length)] } : { type: 'skip' }; } else c = EN.cPolicy(r, C, { preferRelic: false }) || { type: 'skip' };
      if (!act(c) && ![{ type: 'skip' }, { type: 'stallAct', act: 'back' }, { type: 'stallAct', act: 'done' }, { type: 'stallLeave' }].some(act)) break; } }
  ok(n > 300 && ch > 80 && up > 80 && !bad.length, '收下去的星數跟寫的一樣：' + n + ' 張；木箱 ' + ch + ' 個、「↑」' + up + ' 張都是真的（' + none + ' 個沒有「↑」，整池真的沒有）', bad.slice(0, 4)); }

// ---- v143（複核員）：打贏那一下引擎不能算太久（手機約慢 4 倍、這段畫面是停住的）：第 20 位以後的藏家，木箱拿好貨時曾經從全店五千張一張一張找，手機停 2 秒多 ----
{ let n = 0, slow = 0; const T = []; const t0 = Date.now();
  for (let s = 0; n < 24 && Date.now() - t0 < 40000; s++) for (const ace of ['hall', 'pearl', 'heresy']) { const r = EN.newRun(C, { seedKey: 'v12m-ms-' + s, runNo: 3, ace }), act = a => { const q = EN.choose(r, C, a); return !!q && q.ok; };
    for (let g = 0; g < 900 && !r.over && r.pos <= 40; g++) { const k = EN.nextStep(r); if (!k) break;
      if (k === 'fight') { EN.startFight(r, C, {}); const d = r.duel; if (!d) break; for (let q = 0; !d.over && q < 60; q++) { d.p.hp = d.p.max; d.e.hp = 1; const L = EN.legalActions(d).filter(x => !x.ace && x.i !== 'ace'); if (!L.length) break; EN.resolveTurn(d, L.find(x => EN.v9Word(d, x, 'raise') === 'win') || L[q % L.length], {}); }
        if (!d.over || d.over.win === false) break; const pos = r.pos, t = performance.now(); EN.finishFight(r, C); const ms = performance.now() - t; if (pos >= 20 && pos % 5 === 0) { n++; T.push(Math.round(ms)); if (ms > 150) slow++; } continue; }
      const P = r.pending || {}; let c = null; if (k === 'reward' && !P.cardDone && (P.cards || []).length) { const G = P.cards.filter(id => !r.bag.includes(id)).map(id => [EN.bagGain(r, C, id), id]).sort((x, y) => y[0] - x[0]); if (G.length && G[0][0] > .005) c = { type: 'take', cardId: G[0][1] }; }
      if (!act(c || EN.cPolicy(r, C, { preferRelic: false }) || { type: 'skip' }) && ![{ type: 'skip' }, { type: 'stallAct', act: 'back' }, { type: 'stallAct', act: 'done' }, { type: 'stallLeave' }].some(act)) break; } }
  ok(n >= 20 && slow <= n * .1, '第 20 位以後打贏藏家 ' + n + ' 次，那一下引擎最久 ' + Math.max(...T) + ' ms（超過 150 ms 的 ' + slow + ' 次）', T); }

if (fails.length) console.log('沒過：\n- ' + fails.join('\n- '));
console.log(pass + '/' + (pass + fails.length) + ' 通過');
process.exit(fails.length ? 1 : 0);

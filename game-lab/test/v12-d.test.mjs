// game-lab/test/v12-d.test.mjs — v12 D 線（對決畫面的字與帳）的純邏輯檢查（店主 2026-12-23；規格 D-1、D-3、D-4；畫面那一半在 tests/e2e-v12-d.mjs）
//   node game-lab/test/v12-d.test.mjs            # 有失敗 exit 1；約 10 秒
//   V12D_HANDS=20000 V12D_SEED=7 node …          # 多跑幾手、換種子
// 用真引擎隨機打（三十張名盤、三種唱片籤、二十件配件、品味底氣、高粱、聽膩、三派的天賦樹亂點、副修、樂歷的天賦板），每一手：
//   四場有一場打舊的流派規則（?fac=1；天賦樹開著就收掉，兩套不會同時出現，那幾場用拿掉天賦樹的內容）
//   一、結果框的帳（duel.js ledgerOf）：把畫面上每一顆小框「寫的字」裡的數字加起來＝大字（扣他的一排、扣你的一排各自對）；一顆「其他」都不能有；
//       每一種會動到扣分的東西至少出現過一次（沒出現過＝這支測試沒有真的驗到它，也算沒過）
//   二、結果那句話（clashText＋C.v9.duel.ui）：猜對了可是剋不動、說一種出一種、他唬你就不再寫「他讀到你了」；沒給 v9＝照舊那幾句
//   三、標籤的意思（engine v9Tag）：「剋他」出下去、他照他說的那張出，一定剋中；「難剋」一定是比星數；「被剋」一定不會剋到他
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), LAB = path.resolve(HERE, '..'), require = createRequire(import.meta.url);
const E = require(path.join(LAB, 'engine.js')), C0 = require(path.join(LAB, 'content.js')), CARDS = require(path.join(LAB, 'cards.js')), BINS = require(path.join(LAB, 'bins.js'));
const C = Object.assign({}, C0, { cards: CARDS.cards || CARDS, bins: BINS.bins || BINS });
const CF = Object.assign({}, C, { v9: Object.assign({}, C.v9, { tal: Object.assign({}, C.v9.tal, { rules: Object.assign({}, C.v9.tal.rules, { fac: false }) }) }) }), FT = C.v9.tal.fac;   // CF＝拿掉天賦樹
const HANDS = Math.max(200, +process.env.V12D_HANDS || 6000), SEED = +process.env.V12D_SEED || 20261223;

let pass = 0, fail = 0; const fails = [];
const ok = (cond, name, info) => { if (cond) pass++; else { fail++; if (fails.length < 60) fails.push(name + (info !== undefined ? ' :: ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); } return !!cond; };
const section = (name, fn) => { const f0 = fail; try { fn(); } catch (e) { fail++; fails.push(name + ' threw: ' + (e.stack || e)); } console.log((fail === f0 ? 'ok  ' : 'FAIL') + ' ' + name); };

// duel.js 是瀏覽器檔：包在假的 window 裡載進來，只用它的 _fmt（純文字函式，不碰 DOM）
const F = (() => {
  const win = { DipLabEngine: E, DipLabContent: C };
  const sb = { window: win, console, URLSearchParams, location: { search: '' }, document: { addEventListener() {}, documentElement: { style: {} } }, navigator: {}, setTimeout, clearTimeout, requestAnimationFrame: () => 0 };
  vm.createContext(sb); vm.runInContext(fs.readFileSync(path.join(LAB, 'duel.js'), 'utf8'), sb, { filename: 'duel.js' });
  return win.DipLabDuel._fmt;
})();
const V9 = C.v9.duel.ui, W = V9.sum, ZH = E.ZH, BEATS = E.BEATS, TAG = C.v8.ui.tag, DT = C.duelText;
const CTO = { v7: true, ui: C.v7.ui, v9: V9 }, OLD = { v7: true, ui: C.v7.ui };
const fill = (t, o) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
// 玩家讀到的數字：最後那個數，前面有「−」＝扣掉；括號裡的「（重量盤 +1）」是說那幾顆星怎麼來的，不另外算
const readN = t => { const m = /([+−]?)(\d+)(?!.*\d)/.exec(String(t).replace(/（.*?）/g, '')); return m ? (m[1] === '−' ? -1 : 1) * +m[2] : 0; };
const rnd = E.makeRng(SEED), pick = (a, n) => { const b = a.slice(), o = []; while (o.length < n && b.length) o.push(b.splice(Math.floor(rnd() * b.length), 1)[0]); return o; };

// ---------------- 隨機打：把每一手收起來 ----------------
const RELS = Object.keys(C.relics), LOG = [];
let fights = 0;
(function play() {
  // 天賦樹亂點：每一格點幾次、二選一挑哪格、有沒有副修
  const some = t => Object.fromEntries(FT.rows[t].flatMap(R => (R.one ? [R.nodes[Math.floor(rnd() * 2)]] : R.nodes).map(id => [id, Math.floor(rnd() * ((FT.nodes[t][id].max || 1) + 1))]).filter(x => x[1])));
  for (let k = 0; LOG.length < HANDS && k < HANDS; k++) {
    const fac = k % 4 === 0, ace = E.TIERS[(k >> 2) % 3], relics = pick(RELS, 1 + Math.floor(rnd() * 3));   // 四場有一場開著流派（?fac=1 才有）；其餘是現在線上的樣子
    const favs = Object.keys(C.bins), board = !fac && rnd() < .5 ? { fav: favs[Math.floor(rnd() * favs.length)], find: ['keep', 'peek', 'blind'][k % 3], kit: ['cash', 'swap'][k % 2] } : undefined;   // 樂歷的天賦板：不動扣分，帶著打也不能多出一顆對不上的
    const K = fac ? CF : C, sub = pick(E.TIERS.filter(t => t !== ace), 1)[0], tree = fac ? undefined : Object.assign({ [ace]: some(ace) }, rnd() < .4 ? { [sub]: some(sub), sub, rows: Math.floor(rnd() * 4) } : {});
    const r = E.newRun(K, { seedKey: `v12d-${SEED}-${k}`, runNo: 2, ace, prologue: false, relics, fac: fac || undefined, board, tree, cond: k % 3 === 2 ? false : undefined }), L30 = C.v9.ace.list[ace];   // 三場有一場打舊規則的一趟（聽膩；洗碟機的「剋中多扣 3」只剩那裡有）
    if (!fac) r.aceId = L30[Math.floor(rnd() * L30.length)];
    const bp = E.bargainPolicy(r, K); if (bp) E.choose(r, K, bp);
    const pos = 1 + Math.floor(rnd() * 26); if (pos > 1) E.jumpTo(r, K, pos);
    r.relics = relics; r.atk = Math.floor(rnd() * 5); r.def = Math.floor(rnd() * 4); r.hp = r.maxHp = 40;
    if (rnd() < .3) r.drink = { kind: 'sorghum', left: 3, n: 3, k: 3 };
    if (r.fac) { const X = C.factions[ace]; r.fac.picks = {}; pick(X.picks.map(x => x.id), 1 + Math.floor(rnd() * 4)).forEach(id => { r.fac.picks[id] = 1; }); r.fac.tal = {}; E.treeNodes(C, ace).forEach(n => { if (n.op && n.op !== 'undefined' && rnd() < .5) r.fac.tal[n.id] = 1; }); }
    r.tag = r.tag || {}; r.bag.forEach(id => { if (rnd() < .5) r.tag[id] = ['first', 'mint', 'sign'][Math.floor(rnd() * 3)]; });
    if (r.wear) r.bag.forEach(id => { if (rnd() < .4) r.wear[id] = { g: Math.floor(rnd() * 5), n: Math.floor(rnd() * 3) }; });
    if (r.cond) r.bag.forEach(id => { if (rnd() < .4) r.cond.c[id] = { h: 1 + Math.floor(rnd() * 9), w: Math.floor(rnd() * 3) }; });   // 片況：六級都會遇到（有雜音少 1 星、洗碟機吃得到）
    for (const ch of E.lineupPrep(r, K)) E.choose(r, K, ch);
    if (r.lineupDue && E.runPolicy(r, K)) E.choose(r, K, E.runPolicy(r, K));
    const f = E.startFight(r, K, {}); if (!f) continue;
    const d = f.duel; fights++; d.e.hp = d.e.max = 60;
    for (let t = 0; t < 14 && !d.over; t++) {
      if (E.canApex(d) && rnd() < .5) { const v = E.view(d); E.activateApex(d, rnd() < .5 ? { i: Math.floor(rnd() * v.hand.length), attr: E.ATTRS[Math.floor(rnd() * 3)] } : {}); }
      const a = E.legalActions(d); if (!a.length) break;
      const act = rnd() < .7 ? (E.policies.thoughtful(d, E.makeRng(Math.floor(rnd() * 1e9)), {}, K) || a[0]) : a[Math.floor(rnd() * a.length)];
      const v = E.view(d), said = d.plan && d.plan.ri === d.plan.idx && v.raise != null, tag = v.raise != null && act.i != null && !act.apex ? E.v9Tag(d, act, 'raise') : null,   // act.apex＝這一手才播名盤（一拆就塌、侵蝕、關門會讓他重說），播之前的標籤不算
        open = !!(d.p.apexOn && d.p.apexOn.open);
      const res = E.resolveTurn(d, act), cl = (res.events || res).find(x => x.t === 'clash'); if (!cl) continue;
      LOG.push({ cl, L: F.ledgerOf(cl, d, W, x => TAG[x]), ct: F.clashText(cl, null, C.hints, null, CTO), old: F.clashText(cl, null, C.hints, null, OLD), said, tag, open, fac, ace, id: r.aceId || C.aces[ace], tr: cl.tr || null, rel: d.p.relics.map(x => x.id), pos, cond: !!r.cond });
    }
  }
})();

section('〇、片況的一趟：洗碟機只管免費洗片，對決裡不多扣', () => { const M = LOG.filter(x => x.cond && x.rel.includes('washer')); ok(M.length > 50 && !M.some(x => JSON.stringify([x.L.e, x.L.p, x.cl.notes || []]).includes('洗碟機')), '帳裡沒有洗碟機', M.length); });
section(`一、結果框的帳：${LOG.length} 手（${fights} 場），小框寫的數字加起來＝大字，一顆「其他」都沒有`, () => {
  ok(LOG.length >= 200, '至少 200 手', LOG.length);
  LOG.forEach((x, n) => {
    const { cl, L } = x, ctx = () => ({ n, kind: cl.kind, blocked: cl.blocked, e: L.e.map(q => q.t), p: L.p.map(q => q.t), toE: cl.toE, toP: cl.toP, notes: cl.notes, rel: x.rel, fac: x.fac && x.ace, id: x.id, tr: x.tr, star: [cl.pStar, cl.eStar, cl.pBase] });
    for (const [s, tot] of [['e', cl.toE | 0], ['p', cl.toP | 0]]) {
      ok(L[s].reduce((a, q) => a + readN(q.t), 0) === (L[s].length ? tot : 0) && (tot === 0 || L[s].length > 0), s === 'e' ? '扣他的那一排加起來＝大字' : '扣你的那一排加起來＝大字', ctx());
      ok(!L[s].some(q => q.k === 'more'), '沒有對不起來、用「其他」補的', ctx());
      ok(L[s].every((q, i) => q.t.trim() === q.t && !/undefined|\{|\}|NaN|^[+−]/.test(q.t) && (i === 0 || q.k !== 'base')), '每一顆都有名字、底數只在最前面', ctx());
      ok(L[s].every(q => q.k === 'base' ? !q.d : q.d === ((s === 'e') === (readN(q.t) > 0) ? 'g' : 'b')), '綠＝對你好、橘＝對你不好', ctx());
      const names = L[s].map(q => q.t.replace(/ [+−]\d+$/, '')); ok(new Set(names).size === names.length, '同一件東西只寫一顆', ctx());
    }
    ok(L.side.every(q => !(L.e.concat(L.p)).some(y => y.t === q.t)), '另外那一行不重複帳裡的', ctx());
    ok(!!((cl.notes || []).some(q => q && q.apex && q.text)) === (L.side.some(q => q.k === 'ace') || L.aceIn), '王牌做了什麼一定看得到（在帳裡或另外一行）', ctx());
  });
});

section('一之二、會動到扣分的東西每一種都真的出現過（沒出現＝這支沒有驗到它）', () => {
  const seen = {}, side = {}; LOG.forEach(({ L }) => { L.e.concat(L.p).forEach(q => { const t = q.t.replace(/ [+−]\d+$/, ''); seen[t] = (seen[t] || 0) + 1; const b = /（(.*)）/.exec(q.t); if (b) b[1].split('、').forEach(z => { const y = z.replace(/ [+−]\d+$/, ''); seen[y] = (seen[y] || 0) + 1; }); }); L.side.forEach(q => { side[q.k] = (side[q.k] || 0) + 1; }); });
  const has = t => Object.keys(seen).some(k => k === t);
  const kinds = {}; LOG.forEach(({ cl }) => { const k = cl.kind + (cl.blocked === 'gap' ? '/gap' : ''); kinds[k] = (kinds[k] || 0) + 1; });
  for (const k of ['counter', 'countered', 'tie', 'mirrorWin', 'mirrorLose', 'mirrorLose/gap']) ok(kinds[k] > 0, '每一種結果都打到過：' + k, kinds);
  ok(LOG.some(x => x.cl.toE > 0 && x.cl.toP > 0), '兩邊都扣的那一手也有');
  for (const k of ['atk', 'def', 'eAtk', 'eDef']) ok(has(W[k]), '品味底氣（你的、他的）：' + W[k], Object.keys(seen));
  for (const k of ['first', 'mint']) ok(has(TAG[k]), '唱片籤：' + TAG[k]);
  for (const id of RELS) { const R = C.relics[id], nm = String(R.note || '').split('：')[0], live = !/^(headphone|sleeve|loupe|brush|tube|rack|eq|puck|arm|stand)$/.test(id); if (live) ok(has(nm), `配件「${R.name}」在帳裡寫「${nm}」`, Object.keys(seen)); }   // v18 四件（等化器、唱片鎮、展示架加在星數裡，自動回臂只管變舊）；剩下六件：開打前就生效、或不動扣分（耳機、側袋、刷子、放大鏡、真空管、唱片架）
  ok(has('高粱後勁') || Object.keys(seen).some(k => /高粱/.test(k)), '高粱', Object.keys(seen));
  ok(side.ace > 0, '王牌做了什麼寫在另外一行', side);
  ok(LOG.some(x => x.fac && /[+−]/.test(x.L.e.concat(x.L.p).map(q => q.t).join('')) && x.L.e.concat(x.L.p).some(q => q.t.indexOf(W.fac) === 0 || q.t.includes(W.fac + ' +'))), '流派的加減');
  console.log('      出現過：' + Object.entries(seen).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k.replace(/\d+/g, 'n')}×${n}`).filter((x, i, a) => a.findIndex(y => y.split('×')[0] === x.split('×')[0]) === i).join('、'));
});

section('一之三、玩家貼過的那一種：他 −11，框裡只看得到兩顆（店主規格 D-3：加起來一定等於大字）', () => {
  // 你 5 星（重量盤 +1）剋中，品味 +2、鑽石唱針 +2、原版側標 +2、首版 +1、他的底氣 −1 ＝ 11
  const cl = { t: 'clash', pAttr: 'c', eAttr: 'h', pStar: 5, eStar: 4, pBase: 4, kind: 'counter', toE: 11, toP: 0, blocked: null, tag: { k: 'first', to: 'e', n: 1 },
    notes: [{ relic: 'boost_c', text: '重量盤：+1 星' }, { relic: 'obi', text: '原版側標：多扣 2' }, { relic: 'diamond', text: '鑽石唱針：多扣 2' }, { stat: 'atk', n: 2, text: '品味：多扣 2' }, { stat: 'eDef', n: 1, text: '他的底氣：少扣 1' }] };
  const D = { p: { atk: 2, def: 0, relics: [{ id: 'boost_c' }, { id: 'obi', fx: { colorHit: 2 } }, { id: 'diamond', fx: { hit: 2, hurt: 2 } }] }, e: { atk: 0, def: 1 } };
  const L = F.ledgerOf(cl, D, W, k => TAG[k]);
  ok(JSON.stringify(L.e.map(x => x.t)) === JSON.stringify(['你 5 星（重量盤 +1）', '原版側標 +2', '鑽石唱針 +2', '品味 +2', '他的底氣 −1', '首版 +1']) && L.p.length === 0, '六顆全在、照引擎算的順序', L.e.map(x => x.t));
  // 同一顆星被剋：近全新、防塵套、底氣各扣各的
  const c2 = { t: 'clash', pAttr: 'o', eAttr: 'h', pStar: 3, eStar: 7, pBase: 3, kind: 'countered', toE: 0, toP: 4, blocked: null, tag: { k: 'mint', to: 'p', n: -2 }, notes: [{ relic: 'dustcover', text: '防塵套：少扣 1' }, { stat: 'eAtk', n: 1, text: '他的品味：多扣 1' }, { stat: 'def', n: 1, text: '底氣：少扣 1' }] };
  const L2 = F.ledgerOf(c2, { p: { def: 1, relics: [{ id: 'dustcover' }] }, e: { atk: 1 } }, W, k => TAG[k]);
  ok(JSON.stringify(L2.p.map(x => x.t)) === JSON.stringify(['他 7 星', '防塵套 −1', '他的品味 +1', '底氣 −1', '近全新 −2']), '近全新、防塵套、底氣、他的品味都寫', L2.p.map(x => x.t));
});

// 名盤改過的那一手：磁極對調＝相剋倒過來；正負號標出來的、口是心非、磁極對調、即興翻開之後換的＝不是你自己看穿的（duel.js clashText 的 made／opened）
const beat = (cl, a, b) => (cl.rev ? BEATS[b] === a : BEATS[a] === b), byAce = cl => !!cl.mark || (cl.kind === 'counter' && !!(cl.tieHit || cl.rev || (cl.ax && cl.ax.op === 'improv' && cl.ax.was && cl.ax.was !== cl.ax.attr)));

section('二、結果那句話：猜對了可是剋不動、說一種出一種、他唬你就不寫「讀到你了」', () => {
  const C3 = { gap: 0, said: 0, sw: 0, saw: 0, read: 0, readLie: 0 };
  LOG.forEach(({ cl, L, ct, old, id }, n) => {
    const h = cl.hint, hk = h ? h.kind || 'one' : null, opened = byAce(cl) || (cl.notes || []).some(q => q && q.apex && q.op === 'reveal' && q.hit), lie = !!h && !opened && (hk === 'one' ? !!cl.bluff : hk === 'half' ? cl.eAttr === h.not : false), right = beat(cl, cl.pAttr, cl.eAttr), ctx = { n, id, tr: cl.tr, l1: ct.l1, l3: ct.l3, rule: ct.rule, kind: cl.kind, gap: cl.blocked, hint: h, e: cl.eAttr, why: cl.why, trick: cl.trick };
    ok(!/\{|\}|undefined|還是出/.test([ct.l1, ct.l2, ct.l3, ct.rule].join('')), '字都代好了、沒有「還是出」', ctx);
    if (lie && right && cl.blocked === 'gap') {   // 猜對他要唬你、可是他高你 2 星以上
      const g = Math.abs(cl.eStar - cl.pStar); C3.gap++;
      ok(ct.miss === true && ct.l1 === fill(V9.sawGap, { n: g }) && g >= 2 && ct.rule === fill(V9.gapRule, { a: (cl.ace ? DT.aceWord || '' : '') + ZH[cl.pAttr], b: ZH[cl.eAttr] }), '「你猜對了他要唬你，可惜他高你 n 星。」n＝真的差幾星、第一行只寫剋不動', ctx);
      const base = L.p.find(q => q.k === 'base') || L.e.find(q => q.k === 'base'); if (cl.kind === 'mirrorLose' && !cl.ace && base) ok(readN(base.t) === g, '跟帳上「差 n 星」同一個數', { t: base.t, g });
      ok(ct.saw === true && !/看穿/.test(ct.l1), '算看穿（紀錄、王牌翻面照算），可是不寫「你看穿了」', ctx);
    } else {
      ok(!ct.miss, '不是那一種就沒有 miss', ctx);
      if (lie) {
        const tk = cl.trick === 'switch';
        ok(tk ? /換成/.test(ct.l1) : hk !== 'one' || ct.l1 === fill(ct.saw ? V9.sawSaid : V9.bluffSaid, { hint: ZH[h.attr], e: ZH[cl.eAttr] }), '他說一種、出另一種：兩種都寫出來', ctx);
        ok(!/讀到你/.test(ct.l1), '封面蓋「他唬你！」那手，下面不寫「他讀到你了！」', ctx); C3[tk ? 'sw' : 'said']++; if (ct.saw) C3.saw++; if (ct.gotRead) C3.readLie++;
        ok(ct.saw === (cl.kind === 'counter'), '看穿＝剋中他', ctx);
      } else if (ct.gotRead && !opened) { C3.read++; ok(/讀到你/.test(ct.l1), '他照實說、又剋中你：照舊寫讀到你了', ctx); }
    }
    ok(ct.bluff === old.bluff && ct.saw === old.saw && ct.gotRead === old.gotRead && ct.cls === old.cls && ct.read === old.read, '紀錄的籤、顏色、看穿的判斷跟以前同一個', ctx);
    ok(!('miss' in old) && ![V9.sawGap, V9.sawSaid, V9.bluffSaid].some(t => new RegExp(t.replace(/[{][a-z]+[}]/g, '.+').replace(/[，。！]/g, '.')).test(old.l1)), '沒給 v9（舊規則、?v9=0）＝還是以前那幾句', { l1: old.l1 });
  });
  for (const k of ['gap', 'said', 'sw', 'saw', 'read', 'readLie']) ok(C3[k] > 0, '這一種真的打到過：' + k, C3);
  // 被剋但防塵套整個擋掉：寫「擋下來了，不扣。」，不寫「一樣大」
  const z = F.clashText({ pAttr: 'o', eAttr: 'h', pStar: 1, eStar: 1, kind: 'countered', toE: 0, toP: 0, notes: [], hint: { attr: 'h', kind: 'one' } }, null, C.hints, null, CTO), z0 = F.clashText({ pAttr: 'o', eAttr: 'h', pStar: 1, eStar: 1, kind: 'countered', toE: 0, toP: 0, notes: [], hint: { attr: 'h', kind: 'one' } }, null, C.hints, null, OLD);
  ok(z.l2 === V9.zeroHit && z0.l2 !== V9.zeroHit, '被剋、整個擋掉的那一手', { l2: z.l2, old: z0.l2 });
  console.log('      ' + JSON.stringify(C3));
});

section('三、標籤說的是真的：剋他一定剋中、難剋一定比星數、被剋一定剋不到他', () => {
  const n = {};
  LOG.forEach(({ cl, said, tag, open, id }) => {
    if (!said || !tag || tag === 'unk' || open) return; n[tag] = (n[tag] || 0) + 1; const ctx = { tag, id, tr: cl.tr, ax: cl.ax, kind: cl.kind, gap: cl.blocked, p: [cl.pAttr, cl.pStar], e: [cl.eAttr, cl.eStar], notes: (cl.notes || []).map(q => q.text || q) };
    if (tag === 'win') ok(cl.kind === 'counter', '「剋他」、他照說的出＝剋中', ctx);
    else if (tag === 'hard') ok(beat(cl, cl.pAttr, cl.eAttr), '「難剋」＝顏色真的剋得到（只是可能剋不動）', ctx);
    else if (tag === 'tie') ok((cl.kind !== 'counter' || !!(cl.tr && cl.tr.flip)) && cl.kind !== 'countered', '「比星」＝比星數，誰也沒剋到誰（唱反調：他那一種有的剋得動你、有的剋不動，先說比較差的那個）', ctx);
    else ok(cl.kind !== 'counter' && beat(cl, cl.eAttr, cl.pAttr), '「被剋」＝他那種剋你這種', ctx);
  });
  for (const k of ['win', 'hard', 'tie', 'lose']) ok(n[k] > 0, '每一種標籤都出過：' + k, n);
  console.log('      ' + JSON.stringify(n));
});

console.log(`${pass} passed, ${fail} failed`);
if (fail) { console.log(fails.slice(0, 20).join('\n')); process.exit(1); }

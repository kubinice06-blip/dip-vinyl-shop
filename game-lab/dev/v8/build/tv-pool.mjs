// v8.5 X11（dev/v8/build/MAIN.md 第六輪；NOTES-U10）：冷知識池夠不夠把 C.trivia.maxTrip 3→5、gap 3→2。
//   照 ui.js tvSources／tvPick／tvFree／tvGate 的挑法（包包＝王牌排第一、架上＝他停那箱、他口味的；這一趟講過的卡排掉；講過的條目 tv.said，ring 400；
//   三個來源都空＝said 砍掉較舊的一半再挑＝「重講」）在 node 裡重跑，量：
//     (1) 連三趟（每一趟都是新的一趟：包包重來）同一條有沒有重講（任何三趟的窗口裡，挑到的條目之前講過＝重講）
//     (2) said 第一次超過 ring（400）＝轉一圈，是第幾趟
//   兩種講法：max＝每一下點熟客只要過閘門就講冷知識（一趟講滿 maxTrip，上限）；real＝過閘門後照權重抽到冷知識才講（w 15／周姐 wz 25 對其他話題約 100）
//   包包＝老闆送的四張（王牌那派）＋特價箱三張＋序章那張＋每一位戰利品一張、第 2 位起盲選一張（從卡池隨機，跟真玩的組成同一個量級）；一趟 13 位
//   每一位店裡兩位熟客（照 weight 抽），玩家每位點 3 下（beatsPerVisit）
//   v8.6 Y8（dev/v8/build/MAIN.md 第七輪；NOTES-U11b；TUNING.md §8）：加「真人」模式（human）＝照 VERIFY6 §1 的點法：每一位點店裡 1–2 位熟客、每位點 1–2 下
//     （--present 3＝每一位店裡來過三位熟客〔照 weight〕、玩家點其中兩位〔20% 只點到一位〕，周姐在就先點她＝VERIFY6 §1 的點法），每一下照 ui.js crowdChatNow 組 ctx、直接叫 crowd-core.js 的 chatPick 挑分類（hello／again／trip／chat／dig／shelf／close／mem／trivia；周姐 know＝欄位樣板或摘句，摘句要 lore.json 有那位藝人），
//     冷知識照 tvGate（一趟上限、全店間隔、這次來只講一次）＋tvPick（包包／架上／他口味的，排掉這一趟講過的卡與講過的條目）；量每趟冷知識幾則（保證段不算）、連三趟重講、周姐摘句幾次
// 用法：node game-lab/dev/v8/build/tv-pool.mjs [--players 400] [--trips 120] [--seed 1]
//       node game-lab/dev/v8/build/tv-pool.mjs --human [--players 60] [--trips 60] [--w 15 --wz 25 --gap 2 --maxTrip 5 --againP 0.25]（只跑真人模式；不給 w＝跑一張比較表）
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const C = require('../../../content.js'), T = require('../../../trivia.json');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
const CLICKS = (() => { const i = process.argv.indexOf('--clicks'); return i > 0 ? +process.argv[i + 1] : 2; })();   // 每位最多點幾下（2＝1–2 下各半；1＝VERIFY6 盲玩那種一位一下）
const HUMAN = process.argv.includes('--human'), PRESENT = (() => { const i = process.argv.indexOf('--present'); return i > 0 ? +process.argv[i + 1] : 3; })();
const PLAYERS = arg('players', HUMAN ? 60 : 400), TRIPS = arg('trips', HUMAN ? 60 : 120), SEED = arg('seed', 1);
let a = SEED >>> 0; const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = arr => arr[Math.floor(rnd() * arr.length)];
const cards = C.cards, ids = Object.keys(cards), R = C.regulars, who6 = Object.keys(R);
const byBin = {}; for (const id of ids) { const b = cards[id].bin; if (b) (byBin[b] = byBin[b] || []).push(id); }
const items = id => (T.c[id] && T.c[id].length ? T.c[id] : null);
const free = (id, said) => { const it = items(id); if (!it) return -1; for (let k = 0; k < it.length; k++) if (!said.includes(id + '#' + k)) return k; return -1; };
const taste = (id, w) => { const c = cards[id], r = R[w]; const likes = (r.likes || []).map(s => s.replace(/^c-/, '')); return (!!c.bin && likes.includes(c.bin)) || ((r.enc && r.enc.deck) || []).includes(id); };
const own = {}; for (const w of who6) own[w] = Object.keys(T.c).filter(id => cards[id] && taste(id, w));
const aces = Object.keys(C.gifts || {});
function runOne(cfg, mode) {
  const out = { repeats3: 0, firstRepeatTrip: null, wrapTrip: null, perTrip: [], spoke: 0 };
  let said = [], first = false, gap = null;
  const recent = [];   // 每一趟講過的條目（看三趟窗口）
  for (let t = 1; t <= TRIPS; t++) {
    const ace = pick(aces), bag = (C.gifts[ace] || []).slice();
    for (let i = 0; i < 4; i++) bag.push(pick(ids));
    const trip = { n: 0, cards: {} }, spokenNow = [];
    gap = null;   // UI.tvGap 是記憶體（重新整理、換趟從頭）：沒講過＝無限大
    for (let pos = 1; pos <= 13; pos++) {
      bag.push(pick(ids)); if (pos >= 2) bag.push(pick(ids));
      const here = [];
      while (here.length < 2) { const tot = who6.reduce((s, w) => s + (R[w].weight || 1), 0); let u = rnd() * tot, w = who6[0]; for (const x of who6) { u -= (R[x].weight || 1); if (u <= 0) { w = x; break; } } if (!here.includes(w)) here.push(w); }
      for (const w of here) {
        const lib = (R[w].likes || []).map(s => s.replace(/^c-/, '')), stand = pick(lib), shelf = []; for (let i = 0; i < 6; i++) shelf.push(pick(byBin[stand] || ids));
        let tvThisVisit = false;
        for (let beat = 0; beat < 3; beat++) {
          const isFirst = !first;
          const gateOk = isFirst || (trip.n < cfg.maxTrip && (gap == null ? Infinity : gap) >= cfg.gap && !tvThisVisit);
          const wantTv = isFirst || (gateOk && (mode === 'max' || rnd() < (R[w].expert ? 25 / 125 : 15 / 115)));
          let got = null;
          if (wantTv) {
            let s2 = said.slice(), S = null, halved = false;
            for (let pass = 0; pass < 16; pass++) {
              const ok = id => !!cards[id] && !trip.cards[id] && free(id, s2) >= 0;
              const bg = []; for (const id of bag) if (!bg.includes(id)) bg.push(id);
              S = { bag: bg.filter(ok), shelf: shelf.filter(ok), own: own[w].filter(ok) };
              if (S.bag.length || S.shelf.length || S.own.length) break;
              if (!s2.length) { S = null; break; }
              s2 = s2.slice(Math.ceil(s2.length / 2)); halved = true;
            }
            if (S) {
              const have = ['bag', 'shelf', 'own'].filter(k => S[k].length);
              let src = have[0];
              if (isFirst) src = S.bag.length ? 'bag' : have[0];
              else { const W = C.trivia.srcW, tot = have.reduce((s, k) => s + (W[k] || 0), 0); let u = rnd() * tot; for (const k of have) { u -= W[k] || 0; if (u <= 0) { src = k; break; } } }
              const list = S[src], id = isFirst && src === 'bag' ? list[0] : pick(list), k = free(id, s2);
              got = id + '#' + k;
              const rep = said.includes(got) || halved;   // 講過的（砍掉一半之後才挑得到＝重講）
              if (rep && out.firstRepeatTrip == null) out.firstRepeatTrip = t;
              if (rep && recent.slice(-2).some(set => set.has(got))) out.repeats3++;
              said = s2.filter(x => x !== got).concat([got]);
              if (said.length > cfg.ring) { said = said.slice(-cfg.ring); if (out.wrapTrip == null) out.wrapTrip = t; }
              first = true; trip.cards[id] = true; if (!isFirst) trip.n++; gap = 0; tvThisVisit = true; spokenNow.push(got); out.spoke++;
            }
          }
          if (!got) gap = (gap == null ? cfg.gap : gap) + 1;
        }
      }
    }
    // 連三趟窗口裡同一條講兩次
    const cur = new Set(spokenNow);
    if (cur.size < spokenNow.length) out.repeats3++;
    for (const set of recent.slice(-2)) for (const x of cur) if (set.has(x)) out.repeats3++;
    recent.push(cur); out.perTrip.push(spokenNow.length);
  }
  return out;
}
const pct = (arr, p) => { const s = arr.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
if (!HUMAN) for (const cfg of [{ maxTrip: 3, gap: 3, ring: 400 }, { maxTrip: 5, gap: 2, ring: 400 }]) {
  for (const mode of ['max', 'real']) {
    const rs = []; for (let i = 0; i < PLAYERS; i++) rs.push(runOne(cfg, mode));
    const rep3 = rs.reduce((s, r) => s + r.repeats3, 0), rep3p = rs.filter(r => r.repeats3 > 0).length;
    const fr = rs.map(r => r.firstRepeatTrip == null ? Infinity : r.firstRepeatTrip), wr = rs.map(r => r.wrapTrip == null ? Infinity : r.wrapTrip);
    const per = rs.flatMap(r => r.perTrip), mean = per.reduce((s, x) => s + x, 0) / per.length;
    const fmt = x => (x === Infinity ? `>${TRIPS}` : x);
    console.log(`maxTrip ${cfg.maxTrip}／gap ${cfg.gap}［${mode}］玩家 ${PLAYERS}×${TRIPS} 趟：每趟平均講 ${mean.toFixed(2)} 段（最多 ${Math.max(...per)}）；` +
      `三趟窗口重講 ${rep3} 次（${rep3p} 位）；第一次重講在第 ${fmt(pct(fr, 0.01))}／${fmt(pct(fr, 0.5))} 趟（1%／中位）；said 超過 400＝轉一圈在第 ${fmt(pct(wr, 0.01))}／${fmt(pct(wr, 0.5))} 趟（1%／中位）`);
  }
}

// ---------------------------------------------------------------- v8.6 Y8 真人模式（human）
const K = require('../../../crowd-core.js'), LORE = require('../../../lore.json');
const TALK = Object.assign({}, K.DEF.talk, (C.crowd && C.crowd.talk) || {});
const chatLen = t => Array.from(String(t)).length;
const textsOf = l => (Array.isArray(l.text) ? l.text : [l.text]);
const fill = (t, v) => String(t).replace(/\{([a-zA-Z]+)\}/g, (m0, k) => (v && v[k] != null ? String(v[k]) : m0));
const MAXF = (C.crowdFact && C.crowdFact.maxFilled) || 40, TPL = { shelf: 1, fact: 1, loreIn: 1, loreOut: 1 };
const chatPool = (pool, v) => pool.filter(l => !TPL[l.cat] || textsOf(l).every(t => { const f = fill(t, v); return /\{[a-zA-Z]+\}/.test(f) || chatLen(f) <= MAXF; }));
const tvPoolOf = (who, id) => { const c = cards[id] || {}; return (C.triviaLines || []).filter(l => l && l.who === who).map(l => Object.assign({}, l, { text: textsOf(l).map(t => fill(t, { album: c.album || null })) }))
  .filter(l => l.text.every(t => !/\{[a-zA-Z]+\}/.test(t) && chatLen(t) <= MAXF)); };
const loreKey = a => { let s = String(a == null ? '' : a); try { s = s.normalize('NFC'); } catch (_) {} return s.trim().toLowerCase(); };
const loreOf = c => (c && Array.isArray(LORE.a[loreKey(c.artist)]) && LORE.a[loreKey(c.artist)].length ? LORE.a[loreKey(c.artist)] : null);
function factVars(c, binLabel) {
  const F = C.crowdFact || {}, ok = typeof c.year === 'number' && c.year >= (F.minYear || 1950);
  const ax = ['c', 'o', 'h'].map(k => [k, +c[k] || 0]).sort((a, b) => b[1] - a[1]);
  return { artist: c.artist || null, album: c.album || null, year: ok ? c.year : null, decade: ok ? Math.floor(c.year / 10) * 10 : null,
    genre: (F.genre || {})[(c.genres || [])[0]] || null, bin: binLabel || null, region: (F.region || {})[c.region] || null,
    tune: ((C.tunes && C.tunes.names) || {})[c.tune] || null, axis: ax[0][1] >= (F.axisMin || 4) && ax[0][1] > ax[1][1] ? (F.axis || {})[ax[0][0]] || null : null };
}
function runHuman(cfg) {
  const out = { perTrip: [], lorePerTrip: [], clicksPerTrip: [], repeats3: 0, firstRepeatTrip: null, wrapTrip: null, guar: 0 };
  const P = { said: [], first: false, met: {}, n: 0, recent: {} };
  const recentSets = [];
  for (let t = 1; t <= TRIPS; t++) {
    const ace = pick(aces), bag = (C.gifts[ace] || []).slice(); for (let i = 0; i < 4; i++) bag.push(pick(ids));
    const runTag = 'trip#' + t, runs = t - 1, trip = { n: 0, cards: {} }, loreSaid = {}, spoken = [];
    let tvGap = null, lore = 0, clicks = 0;
    for (let pos = 1; pos <= 13; pos++) {
      bag.push(pick(ids)); if (pos >= 2) bag.push(pick(ids));
      if (t === 1 && pos === 1) continue;                                   // 第一次玩那一趟第 1 位店裡還沒開人流（C.crowd.firstRunFrom 2）
      // 店裡這一位來過的熟客（照 weight 抽、不重複）PRESENT 位；玩家點其中最多兩位（VERIFY6 §1：周姐先，其他照順序；20% 只點到一位＝另一位沒停下來或出門了）
      const inShop = [];
      while (inShop.length < PRESENT) { const tot = who6.reduce((s, w) => s + (R[w].weight || 1), 0); let u = rnd() * tot, w = who6[0]; for (const x of who6) { u -= (R[x].weight || 1); if (u <= 0) { w = x; break; } } if (!inShop.includes(w)) inShop.push(w); }
      inShop.sort((x, y) => (R[y].expert ? 1 : 0) - (R[x].expert ? 1 : 0));
      const here = inShop.slice(0, rnd() < 0.8 ? 2 : 1);
      for (const who of here) {
        const at = pick(R[who].likes || []), bin = String(at).replace(/^c-/, ''), shelf = [];
        if (byBin[bin] && C.bins[bin]) for (let i = 0; i < 6; i++) shelf.push(pick(byBin[bin]));
        const cats = [], beats = CLICKS > 1 && rnd() < 0.5 ? 2 : 1, expert = !!R[who].expert;
        for (let b = 0; b < beats; b++) {
          clicks++;
          const m = P.met[who] || null;
          const vars = { title: (C.aceTitle || {})[ace] || null, pos, last: runs ? 13 : null, far: runs ? 13 : null };
          const ctx = { talk: TALK, runs, trip: { pos, streak: 0, hpHalf: false, retried: false, dare: false, bag: bag.length, ace, firstRun: !runs, newFar: false, encWon: false, encLost: false },
            metIds: Object.keys(P.met), visit: cats.slice(), at, vars, recent: P.recent[who] || [], met: !!m, talks: m ? m.talks : 0, againAt: m ? m.againAt : '', runTag };
          // 冷知識（ui.js crowdChatNow）：保證段（第一次點熟客）或過了閘門（tvGate）才挑卡
          let tvx = null, tvLines = [];
          const isFirst = !P.first;
          const gate = isFirst || (trip.n < cfg.maxTrip && (tvGap == null ? Infinity : tvGap) >= cfg.gap && !cats.includes('trivia'));
          if (gate) {
            let s2 = P.said.slice(), S = null, halved = false;
            for (let pass = 0; pass < 16; pass++) {
              const ok = id => !!cards[id] && !trip.cards[id] && free(id, s2) >= 0;
              const bg = []; for (const id of bag) if (!bg.includes(id)) bg.push(id);
              S = { bag: bg.filter(ok), shelf: shelf.filter(ok), own: own[who].filter(ok) };
              if (S.bag.length || S.shelf.length || S.own.length) break;
              if (!s2.length) { S = null; break; }
              s2 = s2.slice(Math.ceil(s2.length / 2)); halved = true;
            }
            if (S) {
              const have = ['bag', 'shelf', 'own'].filter(k => S[k].length);
              let src = have[0];
              if (isFirst) src = S.bag.length ? 'bag' : have[0];
              else { const W = C.trivia.srcW, tot = have.reduce((s, k) => s + (W[k] || 0), 0); let u = rnd() * tot; for (const k of have) { u -= W[k] || 0; if (u <= 0) { src = k; break; } } }
              const list = S[src], id = isFirst && src === 'bag' ? list[0] : pick(list), k = free(id, s2);
              tvx = { id, k, said: s2, halved, first: isFirst };
              tvLines = tvPoolOf(who, id);
              const T0 = Object.assign({}, TALK); T0.w = Object.assign({}, T0.w, { trivia: cfg.w }); T0.expert = Object.assign({}, T0.expert, { trivia: cfg.wz });
              ctx.talk = T0;
              ctx.trivia = { src, first: isFirst, force: false, againP: cfg.againP, outP: +C.trivia.outP };
            }
          }
          if (shelf.length) { ctx.shelf = shelf; if (!expert) { const sc = cards[shelf[Math.floor(rnd() * shelf.length)]]; vars.album = sc.album; vars.artist = sc.artist; } }
          const pk = kc => { const v = Object.assign({}, kc ? kc.vars : {}, vars); return K.chatPick({ who, pool: tvLines.length ? chatPool(C.chat, v).concat(tvLines) : chatPool(C.chat, v), seen: m ? m.seen : {}, n: P.n, ctx: Object.assign({}, ctx, kc ? { card: kc } : {}) }); };
          let res = null, kc = null;
          if (!expert) res = pk(null);
          else {   // 周姐（ui.js zhouGroups／zhouPick／zhouCard）：她停那箱架上的 → 你包包裡的（非王牌）；挑到知識段才換成有摘句的藝人那張
            const lab = C.bins[bin] ? C.bins[bin].label : null;
            const G = [shelf.map(id => ({ id, onShelf: !!lab, bin: lab })), bag.slice(4).map(id => ({ id }))].map(g => g.filter(x => cards[x.id] && !cards[x.id].tier && !loreSaid[x.id]));
            const zp = (pred, salt) => { for (let i = 0; i < G.length; i++) { const a = pred ? G[i].filter(pred) : G[i]; if (a.length) return a[Math.min(a.length - 1, Math.floor(K.hash01(P.n + '#zhoujie#card#' + i + salt) * a.length))]; } return null; };
            const zc = (x, quotes) => { const c = cards[x.id]; return { id: x.id, o: c.o, h: c.h, c: c.c, onShelf: !!x.onShelf, lore: !!quotes, quotes: quotes || null, vars: factVars(c, x.onShelf ? x.bin : null), artist: c.artist }; };
            const fx = zp(null, ''), plain = fx ? zc(fx, null) : null, r0 = pk(plain);
            res = r0; kc = plain;
            if (r0 && r0.cat === 'know') { const lx = zp(x => !!loreOf(cards[x.id]), '#lore'); if (lx) { const k2 = zc(lx, loreOf(cards[lx.id])), rk = pk(k2); if (rk) { res = rk; kc = k2; } } }
          }
          if (!res || !res.lines || !res.lines.length) continue;
          P.n++;
          P.met[who] = K.noteChat(P.met[who], res, runTag);
          if (cats.some(c => c === 'hello' || c === 'again')) P.met[who].againAt = runTag;
          P.recent[who] = res.recent || [];
          if (res.mode === 'trivia' && tvx) {
            const got = tvx.id + '#' + tvx.k;
            if (!tvx.first) {
              const rep = P.said.includes(got) || tvx.halved;
              if (rep && out.firstRepeatTrip == null) out.firstRepeatTrip = t;
              spoken.push(got); trip.n++;
            } else out.guar++;
            P.said = tvx.said.filter(x => x !== got).concat([got]);
            if (P.said.length > 400) { P.said = P.said.slice(-400); if (out.wrapTrip == null) out.wrapTrip = t; }
            P.first = true; trip.cards[tvx.id] = true; tvGap = 0;
            cats.push(res.cat === 'hello' ? 'hello' : 'trivia');
          } else {
            tvGap = (tvGap == null ? cfg.gap : tvGap) + 1;
            if (res.mode === 'lore' && kc && kc.quotes) lore++;
            if (kc && res.cat === 'know') loreSaid[kc.id] = true;
            if (res.cat) cats.push(res.cat);
          }
        }
      }
    }
    const cur = new Set(spoken);
    if (cur.size < spoken.length) out.repeats3 += spoken.length - cur.size;
    for (const set of recentSets.slice(-2)) for (const x of cur) if (set.has(x)) out.repeats3++;
    recentSets.push(cur);
    out.perTrip.push(spoken.length); out.lorePerTrip.push(lore); out.clicksPerTrip.push(clicks);
  }
  return out;
}
if (HUMAN) {
  const base = { ring: 400, againP: +C.trivia.againP }, VT = (C.v8 && C.v8.ask && C.v8.ask.trivia) || {};
  const one = process.argv.includes('--w');
  const cfgs = one ? [Object.assign({}, base, { w: arg('w', 15), wz: arg('wz', 25), gap: arg('gap', 2), maxTrip: arg('maxTrip', 5), againP: arg('againP', base.againP) })]
    : [{ name: 'v8 關（C.trivia 原值）', w: C.trivia.w, wz: C.trivia.wz, gap: C.trivia.gap, maxTrip: C.trivia.maxTrip },
       { name: 'v8.5（X11 5／2、權重沒動）', w: 15, wz: 25, gap: 2, maxTrip: 5 },
       { name: 'C.v8.ask.trivia（現在的出貨值）', w: VT.w ?? C.trivia.w, wz: VT.wz ?? C.trivia.wz, gap: VT.gap ?? C.trivia.gap, maxTrip: VT.maxTrip ?? C.trivia.maxTrip, againP: VT.againP ?? base.againP }]
      .map(c => Object.assign({}, base, c));
  for (const cfg of cfgs) {
    a = SEED >>> 0;
    const rs = []; for (let i = 0; i < PLAYERS; i++) rs.push(runHuman(cfg));
    const after = rs.flatMap(r => r.perTrip.slice(1)), all1 = rs.map(r => r.perTrip[0]);
    const mean = x => x.reduce((s, v) => s + v, 0) / Math.max(1, x.length);
    const lore = rs.flatMap(r => r.lorePerTrip.slice(1)), clicks = rs.flatMap(r => r.clicksPerTrip.slice(1));
    const rep3 = rs.reduce((s, r) => s + r.repeats3, 0), rep3p = rs.filter(r => r.repeats3 > 0).length;
    const fr = rs.map(r => r.firstRepeatTrip == null ? Infinity : r.firstRepeatTrip), wr = rs.map(r => r.wrapTrip == null ? Infinity : r.wrapTrip);
    const fmt = x => (x === Infinity ? `>${TRIPS}` : x), hist = {}; for (const x of after) hist[x] = (hist[x] || 0) + 1;
    console.log(`［真人］${cfg.name || ''} w ${cfg.w}／wz ${cfg.wz}／gap ${cfg.gap}／maxTrip ${cfg.maxTrip}／againP ${cfg.againP}；玩家 ${PLAYERS}×${TRIPS} 趟：` +
      `一趟點熟客 ${mean(clicks).toFixed(1)} 下；冷知識（保證段不算）第 2 趟起平均 ${mean(after).toFixed(2)} 則（分布 ${JSON.stringify(hist)}）、第 1 趟 ${mean(all1).toFixed(2)} 則＋保證段 ${(rs.reduce((s, r) => s + r.guar, 0) / PLAYERS).toFixed(2)}；` +
      `周姐摘句第 2 趟起平均 ${mean(lore).toFixed(2)} 次；三趟窗口重講 ${rep3} 次（${rep3p} 位）；第一次重講第 ${fmt(pct(fr, 0.01))}／${fmt(pct(fr, 0.5))} 趟（1%／中位）；said 轉一圈 ${fmt(pct(wr, 0.01))}／${fmt(pct(wr, 0.5))} 趟`);
  }
}

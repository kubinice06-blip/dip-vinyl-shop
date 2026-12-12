// v8.5 X11（dev/v8/build/MAIN.md 第六輪；NOTES-U10）：冷知識池夠不夠把 C.trivia.maxTrip 3→5、gap 3→2。
//   照 ui.js tvSources／tvPick／tvFree／tvGate 的挑法（包包＝王牌排第一、架上＝他停那箱、他口味的；這一趟講過的卡排掉；講過的條目 tv.said，ring 400；
//   三個來源都空＝said 砍掉較舊的一半再挑＝「重講」）在 node 裡重跑，量：
//     (1) 連三趟（每一趟都是新的一趟：包包重來）同一條有沒有重講（任何三趟的窗口裡，挑到的條目之前講過＝重講）
//     (2) said 第一次超過 ring（400）＝轉一圈，是第幾趟
//   兩種講法：max＝每一下點熟客只要過閘門就講冷知識（一趟講滿 maxTrip，上限）；real＝過閘門後照權重抽到冷知識才講（w 15／周姐 wz 25 對其他話題約 100）
//   包包＝老闆送的四張（王牌那派）＋特價箱三張＋序章那張＋每一位戰利品一張、第 2 位起盲選一張（從卡池隨機，跟真玩的組成同一個量級）；一趟 13 位
//   每一位店裡兩位熟客（照 weight 抽），玩家每位點 3 下（beatsPerVisit）
// 用法：node game-lab/dev/v8/build/tv-pool.mjs [--players 400] [--trips 120] [--seed 1]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const C = require('../../../content.js'), T = require('../../../trivia.json');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
const PLAYERS = arg('players', 400), TRIPS = arg('trips', 120), SEED = arg('seed', 1);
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
for (const cfg of [{ maxTrip: 3, gap: 3, ring: 400 }, { maxTrip: 5, gap: 2, ring: 400 }]) {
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

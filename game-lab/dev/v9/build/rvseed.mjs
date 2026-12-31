// rvseed.mjs：給 tests/e2e-v9duel.mjs 的 R1–R4、R6、R7 找種子（他怎麼騙的規則改了、第 1 位的台上五張換了、那幾條的「第 3、4 手偷換」對不上時用）。
//   node game-lab/dev/v9/build/rvseed.mjs [從第幾個] [到第幾個]     （六千個約 1 分半；找到就印：種子、每一手出第幾張、五手的樣子；把種子與那串數字填回 RVFIVE、RVACTS）
// 要的樣子：第 1 位、每手出那一張最高的屬性 → 1 照實被剋、2 照實剋中、3 偷換被剋、4 偷換（沒看穿）、5 照實剋不動；五手都沒打完。
// 2026-12-22（v10）：第 1 位開場台上固定是老闆送的五張，一律出第 0 張湊不出來（兩萬個種子 0 個）→ 每一手都試台上的每一張
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const LAB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), require = createRequire(path.join(LAB, 'x.js')), E = require('./engine.js'), C = require('./content.js');
const src = fs.readFileSync(path.join(LAB, 'tests/e2e-v9duel.mjs'), 'utf8'), A0 = +(process.argv[2] || 0), A1 = +(process.argv[3] || 6000), MAIN = (0, eval)('(' + src.match(/const MAIN = (\{.*?\});/)[1] + ')');
const J = x => JSON.parse(JSON.stringify(x)); let found = 0;
const want = [(sw, ev) => !sw && ev.kind === 'countered' && !ev.blocked, (sw, ev) => !sw && ev.kind === 'counter' && !ev.blocked, (sw, ev) => sw && ev.bluff && ev.kind === 'countered' && !ev.blocked, (sw, ev) => sw && ev.bluff && ev.kind !== 'counter', (sw, ev) => !sw && ev.blocked === 'gap'];
for (let s = A0; s < A1 && found < 6; s++) {
  const o = Object.assign({}, MAIN, { seedKey: 'rv-' + s }), T = x => x == null || x === '0' ? false : x === '1' || x === 1 ? true : x;
  const r = E.newRun(C, { seedKey: o.seedKey, runNo: o.runNo || 1, ace: o.ace || 'pearl', prologue: false, relics: o.relics || [], v7: T(o.v7), v9: T(o.v9) }); r.tut = false;
  const ch = E.bargainPolicy(r, C); if (ch) E.choose(r, C, ch); if (o.pos != null) E.jumpTo(r, C, o.pos); for (const k of ['maxHp', 'hp', 'atk', 'def', 'level']) if (o[k] != null) r[k] = o[k];
  const f = E.startFight(r, C, {}); if (!f) continue;
  const go = (d, k, acts, W) => {
    if (k === 5) { found++; console.log('rv-' + s, JSON.stringify(acts), W.join(' ｜ '), '聲望', d.p.hp, d.e.hp); return true; }
    for (let i = 0; i < d.p.hand.length; i++) {
      const c = d.p.hand[i]; if (!c) continue; const mx = Math.max(c.c, c.o, c.h), tops = ['c', 'o', 'h'].filter(a => c[a] === mx); if (tops.length !== 1) continue;
      const q = J(d), pl = q.plan, sw = pl.attr !== pl.hint.attr || pl.idx !== pl.ri, ev = E.resolveTurn(q, { i, attr: tops[0] }).find(e => e.t === 'clash'); if (!want[k](sw, ev) || q.over) continue;
      if (go(q, k + 1, acts.concat(i), W.concat((sw ? '換' : '實') + ev.kind + (ev.blocked === 'gap' ? '/gap-' + ev.by : '') + (ev.bluff ? '唬' : '') + ' ' + ev.toE + '/' + ev.toP))) return true;
    }
    return false;
  };
  go(f.duel, 0, [], []);
}
if (!found) console.log('沒找到');

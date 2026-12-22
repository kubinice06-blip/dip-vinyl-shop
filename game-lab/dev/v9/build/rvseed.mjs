// rvseed.mjs：給 tests/e2e-v9duel.mjs 的 R1–R4、R6、R7 找種子（他怎麼騙的規則改了、那幾條的「第 3、4 手偷換」對不上時用）。
//   node game-lab/dev/v9/build/rvseed.mjs [從第幾個] [到第幾個]     （2 萬 5 千個約 1 分半；找到一個就印）
// 要的樣子：第 1 位、每手打第 0 張（最高的那一色）→ 1 照實被剋、2 照實剋中、3 偷換被剋、4 偷換（沒看穿）、5 照實剋不動；五手都沒打完。
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const LAB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), require = createRequire(path.join(LAB, 'x.js')), E = require('./engine.js'), C = require('./content.js');
const src = fs.readFileSync(path.join(LAB, 'tests/e2e-v9duel.mjs'), 'utf8'), A0 = +(process.argv[2] || 0), A1 = +(process.argv[3] || 60000), MAIN = (0, eval)('(' + src.match(/const MAIN = (\{.*?\});/)[1] + ')'); 
const out = []; let best = [];
for (let s = A0; s < A1 && !out.length; s++) {
  const o = Object.assign({}, MAIN, { seedKey: 'rv-' + s }), T = x => x == null || x === '0' ? false : x === '1' || x === 1 ? true : x;
  const r = E.newRun(C, { seedKey: o.seedKey, runNo: o.runNo || 1, ace: o.ace || 'pearl', prologue: false, relics: o.relics || [], v7: T(o.v7), v9: T(o.v9) }); r.tut = false;
  const ch = E.bargainPolicy(r, C); if (ch) E.choose(r, C, ch); if (o.pos != null) E.jumpTo(r, C, o.pos); for (const k of ['maxHp', 'hp', 'atk', 'def', 'level']) if (o[k] != null) r[k] = o[k];
  const f = E.startFight(r, C, {}), d = f.duel, W = []; let ok = true;
  for (let k = 1; k <= 5 && ok; k++) {
    const c = d.p.hand[0], mx = Math.max(c.c, c.o, c.h), tops = ['c', 'o', 'h'].filter(a => c[a] === mx); if (tops.length !== 1) { ok = false; break; }
    const pl = d.plan, swap = pl.attr !== pl.hint.attr || pl.idx !== pl.ri, act = { i: 0, attr: tops[0] };
    const ev = E.resolveTurn(d, act).find(e => e.t === 'clash'), kind = ev.kind + (ev.blocked === 'gap' ? '/gap-' + ev.by : '');
    W.push((swap ? '換' : '實') + kind + (ev.bluff ? '唬' : '') + (d.log[k - 1].trick || '') + ' ' + ev.toE + '/' + ev.toP);
    if (k === 1) ok = !swap && ev.kind === 'countered' && !ev.blocked; if (k === 2) ok = !swap && ev.kind === 'counter' && !ev.blocked;
    if (k === 3) ok = swap && ev.bluff && ev.kind === 'countered' && !ev.blocked; if (k === 4) ok = swap && ev.bluff && ev.kind !== 'counter'; if (k === 5) ok = !swap && ev.blocked === 'gap';
    if (d.over) ok = false;
  }
  if (W.length > best.length) best = W.concat(['rv-' + s]); if (ok) { out.push(['rv-' + s, W]); console.log('rv-' + s, W.join(' ｜ '), 'hp', d.p.hp, d.e.hp); }
}
if (!out.length) console.log('沒找到；最接近', best.join(' ｜ '));

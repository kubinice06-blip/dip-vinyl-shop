// 天賦樹試算 2／4：把模擬裡每一場開打那一刻的局面整份記下來。之後拿同一批局面，比「沒有天賦」跟「有天賦」。
//   GL=<複本> REC_OUT=<局面資料夾>/nov-hall.json node --require ./rec.cjs <複本>/sim.mjs --n 40 --mode runs --flows smart --policies novice --ace hall --cap 40
//   六個檔：nov-hall、nov-pearl、nov-heresy（novice，n 40）、hum-hall、hum-pearl、hum-heresy（humanRead，n 12）
const E = require(process.env.GL + '/engine.js'), fs = require('fs'), F = [], s0 = E.startFight;
E.startFight = function (run, C, o) {
  const f = s0(run, C, o);
  if (f && f.duel && !f.resumed && run.prologue !== 'pending') F.push({ k: run.seedKey + '#' + run.runNo, p: run.pos, d: JSON.stringify(f.duel) });
  return f;
};
process.on('exit', () => fs.writeFileSync(process.env.REC_OUT, JSON.stringify(F)));

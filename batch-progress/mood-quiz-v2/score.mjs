// 綜合評分（店主 2026-12-30：「我覺得用綜合評分是不是比較好 這樣前幾個回答也不會浪費」）
// 每個答案、每份解答都標了「底」，就是它在講哪一種心事（dig.txt）。五題每一題都替解答加分；前三題各自帶四份解答，各留分數最高的一份，三份裡最高的就是他現在的心情。
// dig.mjs 拿來檢查，build.mjs 塞進頁面，兩邊用同一份。
export const BASE = { 臉: '在意別人怎麼看', 疑: '對自己沒把握', 累: '累了', 憋: '有話沒說', 氣: '心裡有氣', 念: '放不下以前的事', 躲: '想一個人靜一靜', 伴: '想有人在旁邊', 看: '想被看見', 扛: '替別人扛著', 客: '怕麻煩別人', 好: '心情不錯', 變: '想換一種過法', 怕: '怕出事', 空: '提不起勁', 拖: '一直還沒開始' };
const NEAR = { 臉疑: 5, 臉憋: 3, 臉怕: 4, 臉看: 3, 臉客: 3, 疑怕: 4, 疑看: 3, 疑拖: 3, 疑空: 3, 累躲: 5, 累空: 5, 累扛: 4, 累憋: 3, 累變: 3, 憋氣: 5, 憋伴: 3, 憋客: 3, 氣看: 3, 念伴: 4, 念空: 3, 躲變: 4, 躲空: 3, 伴看: 4, 扛客: 4, 扛怕: 3, 空拖: 3, 拖變: 3 };
export const bag = t => [...t.matchAll(/(\D)(\d)/g)].map(m => [m[1], +m[2]]);
const near = (a, b) => a === b ? 1 : (NEAR[a + b] || NEAR[b + a] || 0) / 10, fit = (a, e) => { let s = 0; for (const [x, n] of bag(a)) for (const [y, m] of bag(e)) s += n * m * near(x, y); return s; };
// B 是全部的條、keys 是前三題選的（'win-0'）、k 卡在第幾題、q4 q5 追問選第幾個、twice 那題要不要算兩倍 → 三個心情，分數高的在前面
// 前三題：自己帶出來的那份固定 2 分，別題帶出來的看合不合，0–3 分；卡住那題算兩倍。追問 0–5 分。最後一題直接選到的那份 8 分，其他 0–3 分。
// 輕重是拿 36 個假的玩家盲評試出來的：最後一題直接問心裡在想什麼，最準，所以算最重；追問給到 5 分，換一個答案計分板才會動。
export function tally(B, keys, k, q4, q5, twice) {
  const b = B[keys[k]], pts = (a, e) => Math.min(3, Math.round(fit(a, e) / 2)), L = keys.map((key, q) => B[key].end.map((e, i) => {
    const mine = +(q === k), p = keys.map((x, n) => (n === q ? 2 : pts(B[x].t, e.t)) * (n === k && twice ? 2 : 1));
    p.push(Math.max(mine, Math.min(5, Math.round(fit(b.u[q4], e.t)))), mine && i === q5 ? 8 : Math.max(mine, pts(b.end[q5].t, e.t)));
    return { k: key, i, q, p, s: p.reduce((x, y) => x + y, 0) };
  }).sort((x, y) => y.s - x.s || (y.i === q5) - (x.i === q5))[0]);
  L.sort((x, y) => y.s - x.s || (y.q === k) - (x.q === k) || x.q - y.q); if (L[0].s === L[1].s) { L[0].p[4]++; L[0].s++; }      // 同分就聽卡住那題的，最後一題多算 1 分，計分板才不會打平
  return L;
}

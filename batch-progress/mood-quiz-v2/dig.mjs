// 跳針版（店主 2026-12-28：「都不夠好玩 再用心點加強心理測驗體驗 讓解答戳中心坎」）
// 店主自己的九題，一局抽三題。先答三題，看他在哪一題停最久、有沒有改答案，唱針就卡在那一題，只往那裡再問兩題。第五題決定心情跟唱片。
// 五題都要用到（店主 2026-12-30：「不能選了卻沒影響 不好玩」）：沒被挑到的兩題，選得快的那題給「別人眼中的你」，慢的那題給「你自己知道」；第四題給「順便看出來的」。
// dig.txt：@題目-選項|選完翻過來的那句|別人眼中的你|你自己知道　?追問的題目　-選項|翻過來的那句|順便看出來的|他說「不像我」的時候改猜第幾份　+最後一題的選項|心情|標題|內文|歌手|專輯|唱片的故事
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { sets, NO } from './sets.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url)), ids = ['sleep', 'lie', 'closet', 'delay', 'win', 'vent', 'leave', 'search', 'askme'], B = {}, bad = [];
// 前面 1,344 份沒用過的唱片：歌手|專輯 → 年份、封面網址（跟站上一樣）、圖檔名
const MORE = JSON.parse(fs.readFileSync(path.join(dir, 'dig-albums.json'), 'utf8'));
const ALB = Object.fromEntries(Object.entries(sets.read).flatMap(([k, L]) => L.map(x => [x.a + '|' + x.b, { y: x.y, cover: x.cover, r: (k.length > 3 ? k[0] + '-' : '') + x.i }]))); for (const k in MORE) ALB[k] = { y: MORE[k][0], cover: MORE[k][1], r: MORE[k][2] };
let b = null;
for (const l of fs.readFileSync(path.join(dir, 'dig.txt'), 'utf8').split('\n')) {
  if (!l.trim()) continue; const c = l[0], f = l.slice(1).split('|');
  if (c === '@') { const [id, o] = f[0].split('-'); if (!ids.includes(id) || B[f[0]] || f.length !== 4) bad.push('這條不對 ' + l); B[f[0]] = b = { s: f[1], f: f[2], p: f[3], r: [], q: [], o: [[], []], a: [], lean: [], end: [], no: NO[id][o], main: sets.q.find(q => q.id === id).o[o] }; }
  else if (c === '?') b.q.push(f[0]);
  else if (c === '-') { if (f.length !== 4 || !/^[1-4]$/.test(f[3])) bad.push('少一塊 ' + l); b.o[0].push(f[0]); b.a.push(f[1]); b.r.push(f[2]); b.lean.push(f[3] - 1); }
  else if (c === '+') { const [o, mood, say, now, a, al, st] = f, x = ALB[a + '|' + al]; if (f.length !== 7) bad.push('少一塊 ' + l.slice(0, 40)); else if (!x) bad.push('找不到這張 ' + a + '|' + al); else { b.o[1].push(o); b.end.push({ mood, say, now, al: st, a, b: al, ...x }); } }
  else bad.push('看不懂 ' + l);
}
const WORDS = /對方|也許|或許|彷彿|療癒|內心|其實|真正|！|——|推薦|應該|你可以|你需要|你不用|你要(?!他|人)|最近|這陣子|接下來|以後會|那個.{1,8}的你/;
const E = Object.entries(B).flatMap(([k, b]) => b.end.map((e, i) => ({ k: k + '-' + i, b, e, o: b.o[1][i] }))), once = (L, t) => { const s = new Set(); for (const x of L) s.has(x) ? bad.push(t + '重複 ' + x) : s.add(x); };
if (Object.keys(B).length !== ids.length * 4) bad.push('不是一個選項一條'); for (const k in B) { const b = B[k]; if (b.q.length !== 2 || b.o[0].length !== 4 || b.o[1].length !== 4 || b.end.length !== 4) bad.push('題目或選項少了 ' + k); if (new Set(b.lean).size !== 4) bad.push('改猜的四份沒有各一次 ' + k); }
once(E.map(x => x.e.a + x.e.b), '專輯'); once(E.map(x => x.e.say), '標題'); once(E.map(x => x.e.mood), '心情');
const FINE = { 'closet-3-3': '打折' };      // 「你對自己好，都要等打折。」拿他選的來講他這個人，是故意的
const inside = (o, t) => { for (let i = 0; i + 4 <= o.length; i++) if (!/[，。？]/.test(o.slice(i, i + 4)) && t.includes(o.slice(i, i + 4))) return o.slice(i, i + 4); };
for (const { k, b, e, o } of E) {
  const t = e.mood + e.say + e.now, all = t + e.al, w = all.match(WORDS);
  if (w) bad.push(`不要用的字 ${k} ${w[0]}`); if (/你/.test(e.al.replace(/《[^》]*》|〈[^〉]*〉|「[^」]*」/g, ''))) bad.push('唱片那段不要對著人講 ' + k); if ([...e.say].length > 17) bad.push('標題太長 ' + k + ' ' + e.say);
  const n = e.now.split('。').length - 1; if (n < 3 || n > 5) bad.push(`內文 ${n} 句 ${k}`); const m = t.match(b.no); if (m && FINE[k] !== m[0]) bad.push(`唸到前面選的 ${k} ${m[0]}`); for (const x of [o, b.main]) { const r = inside(x, t); if (r) bad.push(`跟選項一樣的字 ${k} ${r}`); }
}
// 前面那三句：短短一句，不要把他選的再講一遍
const LN = Object.entries(B).flatMap(([k, b]) => [['別人眼中的你', b.f, b.main], ['你自己知道', b.p, b.main], ...b.r.map((x, i) => ['順便看出來的 ' + (i + 1), x, b.o[0][i]])].map(([n, x, o]) => ({ k: k + ' ' + n, x, o, b })));
once(LN.map(l => l.x), '前面三句'); for (const { k, x, o, b } of LN) { const w = x.match(WORDS), m = x.match(b.no), r = inside(o, x) || inside(b.main, x); if (!/。$/.test(x) || [...x].length > 26) bad.push(`太長或沒有句點 ${k} ${x}`); if (w) bad.push(`不要用的字 ${k} ${w[0]}`); if (m) bad.push(`唸到前面選的 ${k} ${m[0]}`); if (r) bad.push(`跟選項一樣的字 ${k} ${r}`); }
if (bad.length) throw new Error(bad.join('\n'));
export const dig = { ids, b: Object.fromEntries(Object.entries(B).map(([k, { no, main, ...b }]) => [k, b])) };

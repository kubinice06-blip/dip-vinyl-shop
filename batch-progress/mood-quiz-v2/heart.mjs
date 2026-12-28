// 新寫法（店主 2026-12-27：「B蠻好的 先講心聲再針對心聲推唱片」）：一句標題｜生活裡的一件小事＋沒說出口的那一句（跟他選的東西是同一個原因，換一件事講）｜唱片的故事，最後一句扣回標題。每個選項背後的原因寫在 MOOD_QUIZ_PLAN.md。先寫第一組，一種答法一份：三題各選第幾個|專輯編號|三段
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { sets, NO } from './sets.mjs';
const T = f => fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), f), 'utf8'), ids = sets.sets[0], NEAR = [[/說錯|講錯/, /準備|上台|簡報/, /開心|快樂/, /寄到|包裹|期待/], [/朋友|聯絡/, /新朋友|第一次見/, /公司|同事|上班|工作/, /喜歡的人|告白|心動/], [/學新|外語|上課/, /小說|故事|作品/, /打掃|整理|房間|收拾/, /運動|跑|鞋/]], read = {}, bad = [];
for (const l of T('heart1.txt').trim().split('\n')) {
  const [k, i, say, now, al] = l.split('|'), x = sets.read[k]?.find(x => x.i === +i); if (!al || !x || read[k]) { bad.push('少一塊、專輯不對或重複 ' + l.slice(0, 30)); continue; }
  read[k] = { i: +i, say, now, al, a: x.a, b: x.b, y: x.y };
  [...k].forEach((c, n) => { const m = (say + now + al).match(NO[ids[n]][c]); if (m) bad.push(`唸到他選的 ${k} ${say} ${m[0]}`); });
  // 店主 2026-12-28：不要指著人說（推薦給你、你應該、你會發生什麼事）；選了什麼，解答就不能講那件事
  const w = (say + now + al).match(/對方|也許|彷彿|療癒|內心|其實|真正|！|——|推你|適合聽|推薦|應該|你可以|你需要|你不用|你要|最近|這陣子|接下來|以後會|睡不著|訊息|拖/); if (w) bad.push(`不要用的字 ${k} ${w[0]}`); if (/你/.test(al)) bad.push('唱片那段不要對著人講 ' + k);
  [...k].forEach((c, n) => { const m = (say + now + al.replace(/^.*?。/, '')).match(NEAR[n][c]); if (m) bad.push(`跟他選的太近 ${k} ${say} ${m[0]}`); });
}
if (Object.keys(read).length !== 64) bad.push('不是 64 份'); if (new Set(Object.values(read).map(x => x.say)).size !== 64) bad.push('第一句重複');
if (bad.length) throw new Error(bad.join('\n')); export const heart = read;
// 照店主說「有比較中」的寫法改好的（先寫心情，小事只當例子）。前八組不管怎麼選，都至少有兩個答案跟其中一組一樣；122 是店主看過的那份。玩的時候只從這裡給，改好一批就加進來
export const ready = ['001', '020', '113', '132', '200', '221', '312', '333', '122'];

// 第一組：三題、64 種答法、每種三份，各配一張不同的專輯。這裡把題目、解答、封面併成一份，順便檢查有沒有缺、有沒有唸到他選的
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { data } from './data.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url)), T = f => fs.readFileSync(path.join(dir, f), 'utf8');
// 「接下來」那段的他要先交代是誰（那個人、那位朋友），不然會以為在講前一段的歌手
export const IDS = ['sleep', 'unsent', 'delay'];
const NO = { sleep: ['說錯|講錯', '會議|開會|明天早上', '最開心', '網購|包裹|下單'], unsent: ['沒聯絡|老朋友', '剛認識', '同事|群組', '暗戀|喜歡的人'], delay: ['日文|日本|報名|初級', '小說|作家|構思', '打掃|房間|整理', '跑步|慢跑'] };
const q = data.q.map(({ id, q, o }) => ({ id, q, o })), Q = IDS.map(id => q.find(x => x.id === id)), fx = JSON.parse(T('set1-albums.json')), bad = [], read = {}; let k;
for (const l of T('set1.txt').split('\n')) { if (!l.trim()) continue; if (l[0] === '@') { const [key, o] = l.slice(1).split('|'); k = key; read[k] = []; if ([...k].map((c, i) => Q[i].o[c]).join('／') !== o) bad.push('選項對不上 ' + l); continue; }      // @三題各選第幾個（從 0 開始）|選項
  const [i, say, now, al, next] = l.split('|'), f = fx[i], t = say + now + al + next; if (!next || !f) bad.push('少一塊 ' + l.slice(0, 30)); else read[k].push({ i: +i, say, now, al, next, a: f.a, b: f.b, y: f.y, cover: f.cover });
  [...k].forEach((c, n) => { const m = t.match(NO[IDS[n]][c]); if (m) bad.push('唸到他選的 ' + k + ' ' + say + ' ' + m[0]); }); const h = next.search(/(?<!其)他|她/); if (h >= 0 && !/人|朋友|同學/.test(next.slice(0, h))) bad.push('接下來那段的他是誰 ' + say); }
const all = Object.values(read).flat(); if (Object.keys(read).length !== 64 || Object.values(read).some(L => L.length !== 3)) bad.push('不是 64 種各三份'); if (new Set(all.map(x => x.i)).size !== 192) bad.push('專輯重複'); if (new Set(all.map(x => x.say)).size !== 192) bad.push('斷語重複');
if (bad.length) throw new Error(bad.join('\n')); export const set1 = { ids: IDS, q, read };

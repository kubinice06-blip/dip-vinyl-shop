// 新寫法（店主 2026-12-27：「B蠻好的 先講心聲再針對心聲推唱片」）：一句心聲｜為什麼會這樣（三個選項背後的原因合起來講成一件事）｜推哪張唱片、怎麼回答他。每個選項背後的原因寫在 MOOD_QUIZ_PLAN.md。先寫第一組，一種答法一份：三題各選第幾個|專輯編號|三段
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { sets, NO } from './sets.mjs';
const T = f => fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), f), 'utf8'), ids = sets.sets[0], read = {}, bad = [];
for (const l of T('heart1.txt').trim().split('\n')) {
  const [k, i, say, now, al] = l.split('|'), x = sets.read[k]?.find(x => x.i === +i); if (!al || !x || read[k]) { bad.push('少一塊、專輯不對或重複 ' + l.slice(0, 30)); continue; }
  read[k] = { i: +i, say, now, al, a: x.a, b: x.b, y: x.y };
  [...k].forEach((c, n) => { const m = (say + now + al).match(NO[ids[n]][c]); if (m) bad.push(`唸到他選的 ${k} ${say} ${m[0]}`); });
  const w = (say + now + al).match(/(?<!是)不是|而是|其實|真正|睡不著|訊息|拖|最近你會|慢慢地?發現|對方|也許|彷彿|療癒|內心|！|——/); if (w) bad.push(`不要用的字 ${k} ${w[0]}`);
}
if (Object.keys(read).length !== 64) bad.push('不是 64 份'); if (new Set(Object.values(read).map(x => x.say)).size !== 64) bad.push('第一句重複');
if (bad.length) throw new Error(bad.join('\n')); export const heart = read;

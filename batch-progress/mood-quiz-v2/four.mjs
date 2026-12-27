// 四題版：四題固定、256 種答法，每種一份、各配一張專輯（跟七組的也不重複）。four.txt 一行一份：四題各選第幾個（從 0 開始）|專輯編號|斷語|現在|專輯|接下來
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { sets, NO } from './sets.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url)), T = f => fs.readFileSync(path.join(dir, f), 'utf8');
const ids = ['leave', 'bestie', 'reread', 'sleep'], fx = JSON.parse(T('four-albums.json')), read = {}, bad = [];
for (const l of T('four.txt').trim().split('\n')) {
  const [k, i, say, now, al, next] = l.split('|'), f = fx[i]; if (!next || !f || read['f' + k]) { bad.push('少一塊或重複 ' + l.slice(0, 30)); continue; }
  read['f' + k] = { i: +i, say, now, al, next, a: f.a, b: f.b, y: f.y, cover: f.cover };
  [...k].forEach((c, n) => { const m = (say + now + next).match(NO[ids[n]][c]); if (m) bad.push(`唸到他選的 ${k} ${say} ${m[0]}`); });
}
const all = Object.values(read), old = Object.values(sets.read).flat(), dup = f => new Set([...old, ...all].map(f)).size !== old.length + all.length;
if (all.length !== 256) bad.push('不是 256 份，是 ' + all.length); if (dup(x => (x.a + x.b).toLowerCase())) bad.push('專輯重複'); if (dup(x => x.say)) bad.push('斷語重複');
if (bad.length) throw new Error(bad.join('\n')); export const four = { ids, read };

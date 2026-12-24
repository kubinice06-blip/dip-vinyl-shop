#!/usr/bin/env node
// 「盤名」是收藏圈用語，一般客人看不懂，換成「專輯名」（2026-12-24）。用法：node …/panming.mjs <檔案…>（out 或 rows 格式都行，只動 desc）
import fs from 'node:fs';
export const fix = d => { let s = d.replace(/盤名/g, '專輯名').replace(/專輯，專輯名/g, '專輯，名字').replace(/第一張專輯也用它當專輯名/, '第一張專輯也用它當名字'); if ([...s].length > 240 && [...d].length <= 240) s = s.replace('專輯名的 1972', '標題的 1972').replace('歌詞跟專輯名一樣直接', '歌詞跟標題一樣直接').replace('專輯名', '名字'); return s; };
let n = 0; for (const f of process.argv.slice(2)) { const o = JSON.parse(fs.readFileSync(f, 'utf8')); let c = 0; for (const x of o) if (x.desc) { const d = fix(x.desc); if (d !== x.desc) { x.desc = d; c++; } } if (c) { fs.writeFileSync(f, JSON.stringify(o, null, 1)); n += c; } } console.log('改', n);

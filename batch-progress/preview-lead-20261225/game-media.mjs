// 只換遊戲精選新卡的試聽欄（cards-media.json 第 2 欄＝pool-list.json 的試聽），版號照 bake-cards.mjs 同一條算法重算。
// 正規做法是 bake-cards.mjs --pool-only；12-25 主站把兩張古典改名（George Antheil|Ballet mécanique、Ruth Crawford Seeger|Portrait），
// 遊戲清單還是舊名，烘焙被 MISSING-IN-SEED 擋下，改名會動到玩家存檔，所以這次只換試聽。
import fs from 'node:fs'; import crypto from 'node:crypto';
const L = new URL('../../game-lab/', import.meta.url).pathname, PRE = 'https://audio-ssl.itunes.apple.com/itunes-assets/';
const raw = fs.readFileSync(L + 'tools/pool-list.json', 'utf8'), list = JSON.parse(raw), rows = list.rows || Object.values(list).find(v => Array.isArray(v) && Array.isArray(v[0]));
const media = JSON.parse(fs.readFileSync(L + 'cards-media.json', 'utf8')); let js = fs.readFileSync(L + 'cards-pool.js', 'utf8');
if (rows.length !== media.rows.length) throw new Error('列數不同');
const J = v => JSON.stringify(v), mk = r => '"rows":[\n' + r.map(J).join(',\n') + '\n]';
const m = js.match(/return \{"v":"([0-9a-f]{8})",([\s\S]*)\};\n\}\);\n$/), hash = r => crypto.createHash('sha1').update(m[2] + '\n' + mk(r)).digest('hex').slice(0, 8);
console.log('舊版號可重現', hash(media.rows) === m[1] && media.v === m[1]);
let n = 0; const next = media.rows.map(([c, p], i) => { const u = rows[i][5], q = u.startsWith(PRE) ? u.slice(PRE.length) : u; if (q !== p) n++; return [c, q]; });
const v = hash(next); js = js.replace(`return {"v":"${m[1]}",`, `return {"v":"${v}",`);
fs.writeFileSync(L + 'cards-pool.js', js); fs.writeFileSync(L + 'cards-media.json', '{"v":' + J(v) + ',\n' + mk(next) + '}\n'); console.log('換試聽', n, '新版號', v);

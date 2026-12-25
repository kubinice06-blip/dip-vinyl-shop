// 題目、票數、解牌、牌，併成一份
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.dirname(fileURLToPath(import.meta.url)), T = f => fs.readFileSync(path.join(dir, f), 'utf8'), J = f => JSON.parse(T(f)), lines = f => T(f).split('\n').filter(l => l.trim());
export const MS = 'flame restless still lowtide seeker anchor hermit crowd keeper drift'.split(' ');
const COLOR = { flame: '#ff8a3d', restless: '#e5484d', still: '#7fa7c9', lowtide: '#6d7fe0', seeker: '#7bc96f', anchor: '#c79a5b', hermit: '#a684e0', crowd: '#ff7fb0', keeper: '#f2e6b8', drift: '#5fd0c5' };
const q = []; for (const l of lines('pieces.txt')) { if (l[0] === '@') { const [id, t] = l.slice(1).split('|'); q.push({ id, q: t, o: [] }); } else q.at(-1).o.push(l); }
/* 票：三個人各自估「這種心情的十個人，會怎麼選這四個」，加起來。每題四列（選項）× 十欄（心情，照 MS 的順序） */
const V = J('votes.json'); if (V.moods.join() !== MS.join()) throw new Error('心情順序不對');
for (const x of q) { x.p = V.q[x.id]; if (!x.p) throw new Error('沒有票 ' + x.id); if (x.o.length !== 4) throw new Error('選項不是四個 ' + x.id); }
const id = Object.fromEntries(q.map((x, i) => [x.id, i])), TW = [['m50', 'm43', 'n41', 'n82', 'x03'], ['p16', 'p42', 'p45'], ['p42', 'n62', 'n90'], ['m11', 'n90'], ['m11', 'n92'], ['m11', 'n62', 'n93'], ['n93', 'n90'], ['m22', 'm26'], ['m26', 'm28'], ['n72', 'n81'], ['n81', 'm29'], ['m29', 'n85'], ['m29', 'n70'], ['n79', 'n80', 'n76', 'n85', 'n91'], ['n70', 'n76'], ['n74', 'n76'], ['n85', 'p45'], ['p03', 'p43'], ['p41', 'p45'], ['p37', 'p38'], ['p37', 'n92'], ['m28', 'p38'], ['n74', 'm43', 'p46', 'n93'], ['n65', 'm10'], ['x11', 'n68'], ['n89', 'n72'], ['n80', 'n89'], ['n90', 'p45'], ['n90', 'm29'], ['p43', 'n76'], ['p07', 'n89'], ['n94', 'n80'], ['n94', 'n82'], ['n94', 'n41'], ['n94', 'n79'], ['n93', 'n65'], ['x08', 'n93'], ['m22', 'n91']];
/* 第五題固定問這個：先想一件事，它現在怎樣。前四題只管心情 */
const last = { q: '最近一直在想的一件事，先想好。現在怎樣了？', o: [['D', '還在想怎麼辦'], ['W', '還在等'], ['S', '沒跟別人講'], ['G', '很好，滿開心的'], ['T', '沒有要怎樣，就是會想到']] };
/* 解牌：@心情|第五題選哪個（D W S G T）|嘴巴上說的|心裡那句，下面兩行是兩段話。十種心情加還好，每種都要五個配滿。整份都在講玩家自己想的那件事 */
const read = {}; let cur; for (const l of lines('read.txt')) { if (l[0] === '@') { const [m, t, out, say] = l.slice(1).split('|'); cur = { t, out, say, p: [] }; (read[m] ??= []).push(cur); } else cur.p.push(l); }
for (const m of [...MS, 'balance']) for (const [t] of last.o) if (!read[m]?.some(x => x.t === t)) throw new Error('沒有配滿 ' + m + ' ' + t);
for (const m in read) for (const x of read[m]) if (x.p.length !== 2 || !x.out || !x.say || !last.o.some(o => o[0] === x.t)) throw new Error('這份少一塊 ' + m + ' ' + x.say);
const fx = J('albums.json');
/* 牌：編號|心情|封面上有什麼|那件事|那件事是好事的時候 */
const cards = lines('cards.txt').map(l => { const [i, m, s, n, g] = l.split('|'), f = fx[i]; if (!g) throw new Error('這張牌少一塊 ' + i); return { i: +i, m, s, n, g, a: f.a, b: f.b, y: f.y, cover: f.cover }; });
export const data = { q, twin: TW.map(g => g.map(k => id[k]).filter(i => i != null)).filter(g => g.length > 1), moods: MS.map(m => ({ id: m, c: COLOR[m] })), last, read, cards, flat: .2 };

// 題目、票數、解讀、心裡那句、牌，併成一份
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.dirname(fileURLToPath(import.meta.url)), T = f => fs.readFileSync(path.join(dir, f), 'utf8'), J = f => JSON.parse(T(f)), lines = f => T(f).split('\n').filter(l => l.trim());
export const MS = 'flame restless still lowtide seeker anchor hermit crowd keeper drift'.split(' ');
const COLOR = { flame: '#ff8a3d', restless: '#e5484d', still: '#7fa7c9', lowtide: '#6d7fe0', seeker: '#7bc96f', anchor: '#c79a5b', hermit: '#a684e0', crowd: '#ff7fb0', keeper: '#f2e6b8', drift: '#5fd0c5' };
const q = []; for (const l of lines('pieces.txt')) { if (l[0] === '@') { const [id, t] = l.slice(1).split('|'); q.push({ id, q: t, o: [], r: [] }); } else { const [o, a, b] = l.split('|'); q.at(-1).o.push(o); q.at(-1).r.push([a, b]); } }
/* 票：三個人各自估「這種心情的十個人，會怎麼選這四個」，加起來。每題四列（選項）× 十欄（心情，照 MS 的順序） */
const V = J('votes.json'); if (V.moods.join() !== MS.join()) throw new Error('心情順序不對');
for (const x of q) { x.p = V.q[x.id]; if (!x.p) throw new Error('沒有票 ' + x.id); if (x.o.length !== 4) throw new Error('選項不是四個 ' + x.id); }
/* 1 想找人，-1 在躲人：兩題剛好相反時，解讀中間會加「可是」 */
const SIDE = { p05: [1, -1, 0, 0], p12: [1, 0, 0, -1], p16: [1, 0, 0, 0], p24: [0, -1, 0, 1], p35: [0, 0, -1, 1], m22: [-1, 0, 0, 1], n51: [1, -1, 0, 0], n20: [-1, -1, 0, 1], m29: [1, -1, 1, 0], m26: [0, 0, 1, 0], m11: [1, -1, 0, 0], m50: [0, 1, 0, 0], m43: [1, -1, 0, 0], x11: [0, 0, 1, 0], x13: [0, 0, 1, 0], x12: [0, 0, 0, 1], m34: [0, -1, 0, 0], n06: [1, -1, 1, 0], x03: [0, -1, 0, 1], n22: [0, 0, 1, 0], x08: [0, 0, 0, -1], n61: [0, 1, 0, 0], n62: [0, 0, -1, 0], p36: [0, 0, 0, 1], n65: [0, 0, 1, 0], n68: [0, -1, 0, 0] };
for (const k in SIDE) { const x = q.find(y => y.id === k); if (!x) throw new Error('沒有這題 ' + k); x.s = SIDE[k]; }
const id = Object.fromEntries(q.map((x, i) => [x.id, i])), TW = [['p24', 'n51', 'x08'], ['p07', 'p19', 'p37'], ['m50', 'm44', 'n41', 'm43'], ['p16', 'p05'], ['n20', 'm29', 'n61'], ['p13', 'x11'], ['x12', 'm34'], ['n06', 'm11', 'n62'], ['p11', 'p16'], ['p07', 'p35', 'p36'], ['p36', 'm28'], ['p36', 'n41'], ['n68', 'x11'], ['n68', 'n22'], ['n69', 'n62', 'n68'], ['n69', 'm11'], ['n69', 'n51'], ['n69', 'p07'], ['n65', 'm10']];
const grid = f => Object.fromEntries(lines(f).map(l => { const [k, ...r] = l.split('|'); return [k, r]; })), say = grid('say.txt'), claim = grid('claim.txt');
for (const m of MS) for (const g of [say, claim]) if (g[m]?.length !== 10) throw new Error('不是十句 ' + m);
const fx = J('albums.json');
const cards = lines('cards.txt').map(l => { const [i, m, t, z] = l.split('|'), f = fx[i]; return { i: +i, m, t, a: f.a, b: f.b, y: f.y, cover: f.cover, ...(z === '先' ? { f: 1 } : {}) }; });      // f：這張先講牌，最後收在講你的那句
export const data = { q, twin: TW.map(g => g.map(k => id[k]).filter(i => i != null)).filter(g => g.length > 1), moods: MS.map(m => ({ id: m, c: COLOR[m] })), say, claim, cards, flat: .28, gap: .8 };

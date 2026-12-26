// 題目、解題、牌，併成一份
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.dirname(fileURLToPath(import.meta.url)), T = f => fs.readFileSync(path.join(dir, f), 'utf8'), lines = f => T(f).split('\n').filter(l => l.trim());
export const MS = 'flame restless still lowtide seeker anchor hermit crowd keeper drift'.split(' ');
const COLOR = { flame: '#ff8a3d', restless: '#e5484d', still: '#7fa7c9', lowtide: '#6d7fe0', seeker: '#7bc96f', anchor: '#c79a5b', hermit: '#a684e0', crowd: '#ff7fb0', keeper: '#f2e6b8', drift: '#5fd0c5' };
/* 十三種心事。選了哪個選項，就洩了哪一種底 */
export const KIND = { A: '一直拖著、還沒決定', N: '有事要面對，心裡會怕', W: '在等一個回覆', E: '在等一件好事', S: '有話沒有講出來', G: '有好事', R: '一直重播、後悔', M: '以前的事放著沒丟', H: '還放不下以前的那個人', K: '心裡有一個有好感的人', P: '都在顧別人', C: '累了', L: '想有人在旁邊' };
/* 題目：@代號|題目|哪一類（同一局每一類只出一題），下面四行：選項|洩了哪一種底（字母＋幾分）|什麼心情（代號＋幾分）|解題裡有這些字就不要給他（免得唸到他選的） */
const wt = (s, ok, id) => Object.fromEntries((s || '').split(' ').filter(Boolean).map(x => { const [, k, n] = x.match(/^([A-Za-z]+)(\d)$/) || []; if (!ok(k)) throw new Error('看不懂 ' + id + ' ' + x); return [k, +n]; }));
const q = []; for (const l of lines('pieces.txt')) { if (l[0] === '@') { const [id, t, g] = l.slice(1).split('|'); q.push({ id, q: t, g, o: [], t: [], m: [], x: [] }); } else { const Q = q.at(-1), [o, t, m, x] = l.split('|'); Q.o.push(o); Q.t.push(wt(t, k => KIND[k], Q.id)); Q.m.push(wt(m, k => MS.includes(k), Q.id)); Q.x.push(x || ''); } }
for (const x of q) if (x.o.length !== 4) throw new Error('選項不是四個 ' + x.id);
const by = {}; for (const x of q) by[x.g] = (by[x.g] || 0) + 1; if (Object.keys(by).length !== 5 || new Set(Object.values(by)).size !== 1) throw new Error('五類要一樣多 ' + JSON.stringify(by));
/* 解題：@心情|哪幾種心事（第一個是主要的）|嘴巴上說的|心裡那句，下面兩行是兩段話 */
const read = {}; let cur; for (const l of lines('read.txt')) { if (l[0] === '@') { const [m, t, out, say] = l.slice(1).split('|'); cur = { t, out, say, p: [] }; (read[m] ??= []).push(cur); } else cur.p.push(l); }
for (const m in read) for (const x of read[m]) if (x.p.length !== 2 || !x.out || !x.say || !(x.t === '*' || [...x.t].every(k => KIND[k]))) throw new Error('這份少一塊 ' + m + ' ' + x.say);
/* 牌：編號|心情|這張專輯是什麼（怎麼來的、在唱什麼，要查過）|那件事|那件事是好事的時候|講的是最近的你 */
const fx = JSON.parse(T('albums.json')), cards = lines('cards.txt').map(l => { const [i, m, s, n, g, p] = l.split('|'), f = fx[i]; if (!p) throw new Error('這張牌少一塊 ' + i); return { i: +i, m, s, n, g, p, a: f.a, b: f.b, y: f.y, cover: f.cover }; });
/* base：每題先扣掉「隨便按也會拿到」的分（不然每題都有的那種底永遠贏）；any：什麼都看不出來的人的門檻；calm：「還好」那幾份的心情分；lean：沒把握的時候往每個人都有一點的靠（累、怕、有話沒講），在等什麼、想有人陪的，要有把握才講 */
export const data = { q, kind: KIND, moods: MS.map(m => ({ id: m, c: COLOR[m] })), read, cards, base: 1, any: .6, calm: 1.1, lean: { C: .4, N: .4, S: .4, E: -.4, W: -.4, L: -.4 } };

// 唱片櫃資料層的測試：node --test scripts/shelf-store.test.mjs（假的資料庫與假的 localStorage，不連網路）
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const S = createRequire(import.meta.url)('../dip-shelf-store.js'), eq = assert.deepEqual;
class LS { constructor(cap = Infinity) { this.m = new Map(); this.cap = cap; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { v = String(v); let n = v.length; this.m.forEach((x, j) => { if (j !== k) n += x.length; }); if (n > this.cap) throw new Error('QuotaExceededError'); this.m.set(k, v); } removeItem(k) { this.m.delete(k); } }
// 假資料庫：支援路徑、merge、mergeFields（跟真的一樣，搭 increment 會先把舊的數字清掉）、increment、arrayUnion、批次（整批一起成或一起敗；update 的那張不在就整批敗）。reads 照正式計費的算法：查一筆算一次，讀整櫃算張數
function cloud() {
  const D = {}, C = { D, reads: 0, writes: 0, fail: null, lag: 0 }, cp = v => JSON.parse(JSON.stringify(v)), isOp = v => v && v.__;
  const val = (old, v) => (isOp(v) ? v.__ === 'inc' ? (Number(old) || 0) + v.n : v.__ === 'add' ? [...new Set([...(old || []), ...v.a])] : (old || []).filter(x => !v.a.includes(x)) : v && typeof v === 'object' && !Array.isArray(v) ? deep(old && typeof old === 'object' ? old : {}, v) : v);
  const deep = (old, v) => { const o = { ...old }; for (const k of Object.keys(v)) o[k] = val(o[k], v[k]); return o; };
  const at = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
  const put = (p, v, o) => { C.writes++; if (o && o.mergeFields) { const d = cp(D[p] || {}); for (const f of o.mergeFields) { const nv = at(v, f); assert.notEqual(nv, undefined, 'mergeFields 有、資料沒有：' + f); const ks = f.split('.'), last = ks.pop(); let t = d; for (const k of ks) t = t[k] = t[k] && typeof t[k] === 'object' ? t[k] : {}; t[last] = val(isOp(nv) && nv.__ === 'inc' ? 0 : t[last], nv); } D[p] = d; } else D[p] = o && o.merge ? deep(D[p] || {}, v) : deep({}, v); };
  const gate = async k => { await new Promise(r => setTimeout(r, C.lag)); if (C.fail && C.fail(k)) throw new Error('unavailable'); };
  C.fs = { doc: (d, ...p) => p.join('/'), collection: (d, ...p) => p.join('/'), increment: n => ({ __: 'inc', n }), arrayUnion: (...a) => ({ __: 'add', a }), arrayRemove: (...a) => ({ __: 'del', a }),
    getDoc: async p => { await gate('read'); C.reads++; const v = D[p] && cp(D[p]); return { exists: () => !!v, data: () => v }; },
    runTransaction: async (d, f) => { for (let i = 0; i < 5; i++) { const got = {}, q = [], r = await f({ get: async p => { got[p] = JSON.stringify(D[p]); return C.fs.getDoc(p); }, set: (...a) => q.push(a) }); await gate('write'); if (Object.keys(got).every(p => JSON.stringify(D[p]) === got[p])) { q.forEach(a => put(...a)); return r; } } throw new Error('aborted'); },
    getDocs: async p => { const hit = Object.keys(D).filter(k => k.startsWith(p + '/')).map(k => ({ id: k.slice(p.length + 1), v: cp(D[k]) })); await gate('list'); C.reads += Math.max(1, hit.length); return { docs: hit.map(x => ({ id: x.id, data: () => x.v })) }; },
    writeBatch: () => { const q = []; return { set: (...a) => q.push(() => put(...a)), delete: p => q.push(() => { C.writes++; delete D[p]; }), update: (p, v) => { q.need = [...(q.need || []), p]; q.push(() => put(p, v, { merge: true })); }, commit: async () => { await gate('write'); if ((q.need || []).some(p => !D[p])) throw new Error('not-found'); q.forEach(f => f()); } }; } };
  return C;
}
const card = (i, more) => ({ artist: 'A' + i, album: 'B' + i, _coverUrl: 'https://x.test/' + i + '.jpg', ...more });
let T = 1e12; const now = () => ++T;
const dev = (C, ls = new LS(), o = {}) => { const s = S.create({ ls, now, ...o }); if (C) s.connect({ db: 1, fs: C.fs }); s.ls = ls; return s; };
const cards = (C, u) => Object.keys(C.D).filter(k => k.startsWith(`collections/${u}/cards/`));

test('訪客收三張，重新整理還在，登入後雲端三張、本機清空，再登入一次不會變六張', async () => {
  const C = cloud(), a = dev(C); a.login(null); for (const i of [1, 2, 3]) eq((await a.add(card(i), { source: 'genre', drawId: i })).state, 'new');
  const b = dev(C, a.ls); eq(b.peek(), true); b.login(null); eq(b.list().map(x => x.no), [3, 2, 1]); b.login('u'); const r = await b.merge(); eq([r.added.length, r.dup.length, r.left], [3, 0, 0]);
  eq(cards(C, 'u').length, 3); eq(b.guestLeft, 0); eq(C.D['users/u'].musicMap.albums, 3); const c = dev(C, a.ls); c.peek(); c.login('u'); eq((await c.merge()).added.length, 0); await c.sync(); eq(c.size, 3); eq(c.list()[0].count, 1);
});
test('訪客滿 300 張：第 301 張說滿了，不會默默不見', async () => {
  const a = dev(); a.login(null); for (let i = 0; i < 300; i++) await a.add(card(i)); eq((await a.add(card(301))).state, 'full'); eq(a.size, 300); eq((await a.add(card(5))).state, 'same');
});
test('存不進去要說：不能說收好了', async () => { const a = dev(null, new LS(10)); a.login(null); eq((await a.add(card(1))).state, 'nosave'); eq(a.size, 0); });
test('併到一半斷線：本機剩下的還在，下次接著併', async () => {
  const C = cloud(), a = dev(C, new LS(), { step: 2 }); a.login(null); for (let i = 0; i < 5; i++) await a.add(card(i)); a.login('u'); let n = 0; C.fail = k => k === 'write' && ++n > 1;
  const r = await a.merge(); eq([r.added.length, r.left], [2, 3]); eq(cards(C, 'u').length, 2); C.fail = null; const r2 = await a.merge(); eq([r2.added.length, r2.left], [3, 0]); eq(cards(C, 'u').length, 5); eq(C.D['users/u'].musicMap.albums, 5);
});
test('本來就有的不加張數，來源也不動', async () => {
  const C = cloud(), m = dev(C); m.login('u'); await m.add(card(1), { source: 'quiz', note: '那段話', drawId: 9 }); const a = dev(C); a.login(null); await a.add(card(1), { source: 'search' }); await a.add(card(2)); a.login('u'); const r = await a.merge();
  eq([r.added.length, r.dup.length], [1, 1]); const d = C.D['collections/u/cards/a1|b1']; eq([d.count, d.source, d.note], [1, 'quiz', '那段話']);
});
test('同一次抽卡連按、重新整理再按，張數都是一；真的再抽到才加', async () => {
  for (const u of [null, 'u']) { const C = cloud(), a = dev(C); a.login(u); eq((await a.add(card(1), { drawId: 7 })).state, 'new'); eq((await a.add(card(1), { drawId: 7 })).state, 'same'); const b = dev(C, a.ls); b.peek(); b.login(u); eq((await b.add(card(1), { drawId: '7' })).state, 'same'); eq((await b.add(card(1), { drawId: 8 })).state, 'dup'); eq(b.list()[0].count, 2); eq((await b.add(card(1), { source: 'search' })).state, 'same'); eq(b.list()[0].count, 2); }
});
test('拿掉再復原：整筆跟原本一樣，號碼也一樣；拿掉以後後面的號碼不往前補', async () => {
  for (const u of [null, 'u']) {
    const C = cloud(), a = dev(C); a.login(u); for (let i = 1; i <= 4; i++) await a.add(card(i, i === 2 ? { hall: true, reelUrl: 'https://i.test/r' } : {}), { source: 'quiz', note: '話' + i, drawId: i }); const was = JSON.stringify(a.get('a2|b2')), raw = u && JSON.stringify(C.D['collections/u/cards/a2|b2']);
    const r = await a.remove('a2|b2'); eq(a.list().map(x => x.no), [4, 3, 1]); const b = dev(C, u ? new LS() : a.ls); b.login(u); await b.sync(); eq(b.list().map(x => x.no), [4, 3, 1]); eq((await a.add(card(9))).rec.no, 5); eq(await r.undo(), true); eq(JSON.stringify(a.get('a2|b2')), was); if (u) eq(JSON.stringify(C.D['collections/u/cards/a2|b2']), raw); eq(a.list().map(x => x.no), [5, 4, 3, 2, 1]);
  }
});
test('櫃子沒變：第二次打開只讀一筆會員資料；自己收的、刪的也不用重讀', async () => {
  const C = cloud(), a = dev(C); a.login('u'); for (let i = 0; i < 30; i++) await a.add(card(i)); await a.sync(); C.reads = 0; const b = dev(C, a.ls); eq(b.peek(), true); eq(b.size, 30); b.login('u'); eq((await b.sync()).read, 0); eq(C.reads, 1);
  await b.add(card(99)); await b.remove('a3|b3'); C.reads = 0; eq((await b.sync()).read, 0); eq(C.reads, 1); eq(b.size, 30); T += 9e7; eq((await b.sync()).read, 30);
});
test('兩台輪流收、刪，回到第一台看到的是新的；對戰收的也看得到', async () => {
  const C = cloud(), a = dev(C), b = dev(C); a.login('u'); b.login('u'); await a.sync(); await b.sync(); await a.add(card(1)); await b.add(card(2)); await a.sync(); eq(a.size, 2); await a.remove('a2|b2'); await b.sync(); eq(b.size, 1); await b.add(card(3)); await a.add(card(4)); await a.sync(); eq(a.size, 3);
  C.D['collections/u/cards/x|y'] = { artist: 'X', album: 'Y', count: 1, obtainedAt: T, source: 'battle' }; C.D['users/u'].musicMap.albums++; eq((await a.sync()).changed, true); eq(a.size, 4);
});
test('換帳號看不到前一個人的；登出就清掉', async () => {
  const C = cloud(), a = dev(C); a.login('u'); await a.add(card(1)); await a.sync(); const b = dev(C, a.ls); b.peek(); eq(b.size, 1); b.login('w'); eq(b.size, 0); eq(a.ls.getItem('dip_shelf_cache_v1'), null);
  const c = dev(C, a.ls); c.login('u'); await c.sync(); eq(c.size, 1); c.logout(); eq([c.size, c.who, a.ls.getItem('dip_shelf_cache_v1')], [0, 'guest', null]); const d = dev(C, a.ls); eq(d.peek(), false);
  const e = dev(C, a.ls); e.login('u'); await e.sync(); const f = dev(C, a.ls); f.peek(); f.login(null); eq([f.size, f.who], [0, 'guest']);
});
test('斷線：收不進去要說，櫃子裡不留假的；拿不掉就還在', async () => {
  const C = cloud(), a = dev(C); a.login('u'); await a.add(card(1)); C.fail = () => true; eq((await a.add(card(2))).state, 'error'); eq(a.size, 1); eq(await a.remove('a1|b1'), null); eq(a.size, 1); C.fail = k => k === 'write'; eq((await a.add(card(2))).state, 'error'); eq(cards(C, 'u').length, 1); eq(C.D['users/u'].musicMap.albums, 1);
});
test('讀到一半自己又收了一張，不會被舊資料蓋掉', async () => { const C = cloud(), a = dev(C); a.login('u'); await a.add(card(1)); C.lag = 5; const p = a.sync({ force: true }); await new Promise(r => setTimeout(r, 7)); await a.add(card(2)); await p; eq(a.size, 2); });
test('舊收藏：沒有代號、沒有來源、文件代號跟片名對不上，都讀得出來也拿得掉', async () => {
  const C = cloud(); C.D['collections/u/cards/old'] = { artist: 'AC/DC', album: 'Back in Black', count: 3 }; C.D['collections/u/cards/b'] = { artist: 'Z', album: 'Z', obtainedAt: 5 }; const a = dev(C); a.login('u'); await a.sync(); eq(a.find('ac/dc', 'BACK IN BLACK').id, 'old'); eq(a.list().map(x => [x.id, x.no]), [['b', 2], ['old', 1]]);
  eq((await a.add({ artist: 'AC/DC', album: 'Back in Black' }, { drawId: 1 })).state, 'dup'); eq(C.D['collections/u/cards/old'].count, 4); eq(cards(C, 'u').length, 2); await a.remove('old'); eq(cards(C, 'u').length, 1);
});
test('抽卡紀錄：舊的讀得出來、最多 300 筆、存不下先丟圖', () => {
  const ls = new LS(60000); ls.setItem('dip_history', JSON.stringify(Array.from({ length: 50 }, (_, i) => ({ id: String(1e12 + i), type: 'quiz', artist: 'a' + i, album: 'b' + i, coverData: 'x'.repeat(900), date: '8/1' })))); const a = dev(null, ls); eq(a.draws.list().length, 50);
  for (let i = 0; i < 320; i++) a.draws.add({ type: 'genre', artist: 'n' + i, album: 'm', cover: 'https://x.test/1.jpg' }); const l = a.draws.list(); eq(l.length, 300); eq(l[0].artist, 'n319'); eq(a.draws.add({ type: 'genre', artist: 'n319', album: 'm' }), l[0].id); eq(a.draws.list().length, 300); eq(a.draws.clear().length, 300); eq(a.draws.list().length, 0);
});
test('代號跟 dip-shop.js 的短代碼同一套', () => { eq(S.codeOf('大貫妙子', 'Grey Skies'), 'tywrz0'); });
test('張數一直往上加：第二張以後不會變回一，曲風也各自累加', async () => {
  const C = cloud(), a = dev(C); a.login('u'); for (const i of [1, 2, 3]) await a.add(card(i, { genres: i < 3 ? ['jazz'] : [] })); eq(C.D['users/u'].musicMap.albums, 3); eq(C.D['users/u'].musicMap.credits, { jazz: 2 }); eq(C.D['users/u'].musicMap.untagged, 1);
});
test('舊版對戰頁還用 mergeFields 寫（張數被清成一）：看最後收的時間也認得出櫃子變了', async () => {
  const C = cloud(), a = dev(C); a.login('u'); await a.add(card(1)); await a.sync(); C.D['collections/u/cards/x|y'] = { artist: 'X', album: 'Y', obtainedAt: now(), count: 1 }; C.D['users/u'].musicMap = { albums: 1, updatedAt: now() }; eq((await a.sync()).changed, true); eq(a.size, 2);
});
test('雲端有壞資料：數字的藝人轉成字，空殼那筆略過，其他照常', async () => {
  const C = cloud(), a = dev(C); C.D['collections/u/cards/1'] = { artist: 311, album: 'Music' }; C.D['collections/u/cards/2'] = { coverUrl: 'https://x' }; C.D['collections/u/cards/3'] = { artist: 'A', album: 'B' }; a.login('u'); await a.sync(); eq(a.list().map(r => r.artist).sort(), ['311', 'A']);
});
test('補封面遇到別台已經拿掉的那張：不會寫出只有封面的空殼，也不會放回畫面', async () => {
  const C = cloud(), a = dev(C), b = dev(C); a.login('u'); await a.add(card(1, { _coverUrl: '' })); b.login('u'); await b.sync(); await a.remove('a1|b1'); eq(await b.patch('a1|b1', { coverUrl: 'https://x.test/1.jpg' }, { quiet: true }), false); eq(cards(C, 'u').length, 0);
});
test('別台先拿掉了，這台再拿掉、復原：用手上那份放回來', async () => {
  const C = cloud(), a = dev(C), b = dev(C); a.login('u'); await a.add(card(1), { source: 'quiz', note: '那段話' }); b.login('u'); await b.sync(); await a.remove('a1|b1'); const r = await b.remove('a1|b1'); eq(await r.undo(), true); const d = C.D['collections/u/cards/a1|b1']; eq([d.source, d.note, d.count, 'no' in d, 'id' in d], ['quiz', '那段話', 1, false, false]); eq(b.size, 1);
});
test('拿掉的時候網路吊住：說沒拿掉，之後通了那張也還在', async () => {
  const C = cloud(), a = dev(C, new LS(), { slow: 20 }); a.login('u'); await a.add(card(1)); let hold = true; const wb = C.fs.writeBatch; C.fs.writeBatch = () => { const b = wb(), go = b.commit; b.commit = async () => { while (hold) await new Promise(r => setTimeout(r, 5)); return go(); }; return b; };
  eq(await a.remove('a1|b1'), null); eq(a.size, 1); hold = false; await new Promise(r => setTimeout(r, 60)); eq(cards(C, 'u').length, 1); await a.sync(); eq(a.size, 1); eq(a.list()[0].no, 1);
});
test('訪客兩個分頁：一邊拿掉，不會蓋掉另一邊剛收的；復原也只放回那一張', async () => {
  const ls = new LS(), a = dev(null, ls), b = dev(null, ls); a.login(null); await a.add(card(1)); b.login(null); await a.add(card(2)); await b.add(card(3)); const r = await a.remove('a1|b1'); eq(a.size, 2); await b.add(card(4)); await r.undo(); const c = dev(null, ls); c.login(null); eq(c.list().map(x => x.artist).sort(), ['A1', 'A2', 'A3', 'A4']);
});
test('訪客拿掉過再登入：第幾張的號碼照舊，不往前補', async () => {
  const C = cloud(), a = dev(C); a.login(null); for (const i of [1, 2, 3, 4]) await a.add(card(i)); await a.remove('a2|b2'); eq(a.list().map(r => r.no), [4, 3, 1]); a.login('u'); await a.merge(); eq(a.list().map(r => r.no), [4, 3, 1]); await a.sync({ force: true }); eq(a.list().map(r => r.no), [4, 3, 1]);
});
test('兩個分頁同時用同一張抽卡券：只有一邊抽得到，券只扣一次', async () => {
  const C = cloud(), a = dev(C), b = dev(C); C.D['users/u'] = { specialDraws: [{ tier: 'hall', grantedAt: 1 }, { tier: 'hall', grantedAt: 2 }] }; a.login('u'); b.login('u'); await a.sync(); await b.sync();
  const use = u => { const l = (u.specialDraws || []).slice(), i = l.findIndex(x => x.grantedAt === 1); if (i < 0) return null; l.splice(i, 1); return { specialDraws: l }; };
  const r = await Promise.all([a.add(card(1, { hall: true }), { drawId: 1, source: 'special', spend: use }), b.add(card(2, { hall: true }), { drawId: 2, source: 'special', spend: use })]);
  eq(r.map(x => x.state).sort(), ['error', 'new']); eq(cards(C, 'u').length, 1); eq(C.D['users/u'].specialDraws, [{ tier: 'hall', grantedAt: 2 }]); eq(C.D['users/u'].musicMap.albums, 1); await a.sync(); await b.sync(); eq([a.size, b.size], [1, 1]);
});
test('斷線時套件拿排隊中的那幾筆當答案：不算讀到，原本記得的不能被清掉', async () => {
  const C = cloud(), a = dev(C); a.login('u'); for (const i of [1, 2, 3]) await a.add(card(i)); await a.sync({ force: true }); const fs = C.fs, off = { ...fs, getDoc: async p => ({ ...(await fs.getDoc(p)), metadata: { fromCache: true } }), getDocs: async () => ({ docs: [], metadata: { fromCache: true } }) };
  a.connect({ db: 1, fs: off }); await assert.rejects(a.sync({ force: true })); eq(a.size, 3); const b = dev(C, a.ls); b.peek(); eq(b.size, 3); eq((await a.add(card(4))).state, 'error'); eq(await a.remove('a1|b1'), null); eq(a.size, 3);
  const g = dev(C); g.login(null); await g.add(card(7)); g.login('u'); g.connect({ db: 1, fs: off }); eq((await g.merge()).left, 1); g.connect({ db: 1, fs }); eq((await g.merge()).added.length, 1); eq(cards(C, 'u').length, 4);
});
test('排隊等著併的時候登出了：不併，訪客那份留著', async () => {
  const C = cloud(), a = dev(C); a.login(null); await a.add(card(1)); eq((await a.merge()).left, 0); a.login('u'); const p = a.merge(); a.logout(); eq((await p).left, 1); eq(cards(C, 'u').length, 0); eq(a.size, 1);
});
test('收藏日期是資料庫自己的時間格式：照樣排得對，拿掉再放回來也一樣', async () => {
  const C = cloud(), a = dev(C), at = 1789999000; C.D['collections/u/cards/a1|b1'] = { artist: 'A1', album: 'B1', obtainedAt: { seconds: at, nanoseconds: 0 } }; C.D['collections/u/cards/a2|b2'] = { artist: 'A2', album: 'B2', obtainedAt: at * 1000 - 5 }; a.login('u'); await a.sync(); eq(a.list().map(r => r.id), ['a1|b1', 'a2|b2']); eq(a.list()[0].obtainedAt, at * 1000);
  const r = await a.remove('a1|b1'); await r.undo(); eq(a.list()[0].obtainedAt, at * 1000); eq(C.D['collections/u/cards/a1|b1'].obtainedAt.seconds, at);
});

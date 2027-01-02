// 唱片櫃資料層的測試：node --test scripts/shelf-store.test.mjs（假的資料庫與假的 localStorage，不連網路）
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const S = createRequire(import.meta.url)('../dip-shelf-store.js'), eq = assert.deepEqual;
class LS { constructor(cap = Infinity) { this.m = new Map(); this.cap = cap; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { v = String(v); let n = v.length; this.m.forEach((x, j) => { if (j !== k) n += x.length; }); if (n > this.cap) throw new Error('QuotaExceededError'); this.m.set(k, v); } removeItem(k) { this.m.delete(k); } }
// 假資料庫：支援路徑、merge、mergeFields、increment、arrayUnion、批次（整批一起成或一起敗）。reads 照正式計費的算法：查一筆算一次，讀整櫃算張數
function cloud() {
  const D = {}, C = { D, reads: 0, writes: 0, fail: null, lag: 0 }, cp = v => JSON.parse(JSON.stringify(v)), isOp = v => v && v.__;
  const val = (old, v) => (isOp(v) ? v.__ === 'inc' ? (Number(old) || 0) + v.n : v.__ === 'add' ? [...new Set([...(old || []), ...v.a])] : (old || []).filter(x => !v.a.includes(x)) : v && typeof v === 'object' && !Array.isArray(v) ? deep(old && typeof old === 'object' ? old : {}, v) : v);
  const deep = (old, v) => { const o = { ...old }; for (const k of Object.keys(v)) o[k] = val(o[k], v[k]); return o; };
  const at = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
  const put = (p, v, o) => { C.writes++; if (o && o.mergeFields) { const d = cp(D[p] || {}); for (const f of o.mergeFields) { const nv = at(v, f); assert.notEqual(nv, undefined, 'mergeFields 有、資料沒有：' + f); const ks = f.split('.'), last = ks.pop(); let t = d; for (const k of ks) t = t[k] = t[k] && typeof t[k] === 'object' ? t[k] : {}; t[last] = val(t[last], nv); } D[p] = d; } else D[p] = o && o.merge ? deep(D[p] || {}, v) : deep({}, v); };
  const gate = async k => { await new Promise(r => setTimeout(r, C.lag)); if (C.fail && C.fail(k)) throw new Error('unavailable'); };
  C.fs = { doc: (d, ...p) => p.join('/'), collection: (d, ...p) => p.join('/'), increment: n => ({ __: 'inc', n }), arrayUnion: (...a) => ({ __: 'add', a }), arrayRemove: (...a) => ({ __: 'del', a }),
    getDoc: async p => { await gate('read'); C.reads++; const v = D[p] && cp(D[p]); return { exists: () => !!v, data: () => v }; },
    getDocs: async p => { const hit = Object.keys(D).filter(k => k.startsWith(p + '/')).map(k => ({ id: k.slice(p.length + 1), v: cp(D[k]) })); await gate('list'); C.reads += Math.max(1, hit.length); return { docs: hit.map(x => ({ id: x.id, data: () => x.v })) }; },
    writeBatch: () => { const q = []; return { set: (...a) => q.push(() => put(...a)), delete: p => q.push(() => { C.writes++; delete D[p]; }), commit: async () => { await gate('write'); q.forEach(f => f()); } }; } };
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

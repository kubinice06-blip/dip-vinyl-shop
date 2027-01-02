/* 唱片櫃的資料層（2027-01-02）。首頁、唱片櫃頁 /shelf/ 共用這一支，畫面不在這裡。
 *
 * 兩種身分，同一套收法：
 *   訪客  存在這台裝置（localStorage），最多 300 張。登入後 merge() 併進雲端，成功一批才清掉本機那一批。
 *   會員  Firestore collections/{uid}/cards/{藝人|片名}。這台裝置另外留一份，打開就先畫；再讀一筆會員資料看櫃子有沒有變，沒變就不用重讀。
 *
 * 「有沒有變」看三個值：musicMap.albums（每收一次加一，對戰那邊收的也會加）、musicMap.updatedAt（最後一次收的時間）、shelfN（刪、復原、改備註加一）。
 * 自己這台寫的自己也跟著記，所以對得起來就是沒有別台動過。超過 24 小時一律重讀。
 * ⚠ 張數一定要用 { merge: true } 寫。用 mergeFields 搭配 increment，Firestore 會先把舊的數字清掉再加，永遠是 1（2027-01-02 用官方模擬器測到的）。
 *
 * 第幾張收的（no）：照 obtainedAt 排第幾，不另外存。拿掉的在 users/{uid}.shelfGone 留一筆「收的時間.代號」，
 * 後面的號碼就不會往前遞補。
 *
 *   DipShelf.connect({ db, fs })        fs＝Firestore 的函式（doc getDoc getDocs collection increment writeBatch arrayUnion arrayRemove，用抽卡券的頁面再加 runTransaction）
 *   DipShelf.peek()                     馬上拿這台裝置記得的，不用等網路。回有沒有東西
 *   DipShelf.login(uid｜null)           登入狀態確定了（null＝沒登入）。換人、登出時上一個人的會清掉
 *   DipShelf.sync({ force })            跟雲端對一次。回 { read: 讀了幾筆, changed }
 *   DipShelf.list()                     新到舊；每張多了 id、no
 *   DipShelf.find(藝人, 片名)／get(id)
 *   DipShelf.add(卡, { source, note, drawId, spend })  spend(會員資料)：收這張要先扣掉的東西，回要改的欄位，不能扣就回 null（整筆不收）。回 { state, rec }。state：new 新的｜dup 又抽到一次，張數加一｜same 同一次抽卡或自己加過，沒變｜full 訪客滿了｜nosave 這個瀏覽器不讓存｜error 沒存到
 *   DipShelf.remove(id)                 回 { rec, undo() }；沒拿掉回 null
 *   DipShelf.merge()                    訪客的併進雲端。回 { added, dup, left }
 *   DipShelf.logout()                   清掉這台裝置上這個會員的櫃子
 *   DipShelf.on(fn)                     櫃子變了、換身分了都會叫
 *   DipShelf.draws                      抽卡紀錄（只存在這台裝置）
 */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DipShelf = api.create();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const GUEST = 'dip_guest_shelf_v1', CACHE = 'dip_shelf_cache_v1', CAP = 300, DAY = 864e5, SLOW = 15000, SLOWER = 90000;
  const TAGS = ['jazz', 'rock', 'electronic', 'soul', 'hiphop', 'folk', 'classical', 'world', 'pop', 'blues'];
  const idOf = (artist, album) => ((artist || '') + '|' + (album || '')).toLowerCase().replace(/\//g, '-').trim();      // 跟後端 /album-rating 的鍵同一條規則
  const hash = s => { let n = 0x811c9dc5; for (let i = 0; i < s.length; i++) { n ^= s.charCodeAt(i); n = Math.imul(n, 0x01000193); } return n >>> 0; };
  const codeOf = (artist, album) => hash(idOf(artist, album)).toString(36);      // 跟 dip-shop.js 的 albumCode 同一套
  const text = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const stone = r => `${Number(r.obtainedAt) || 0}.${hash(r.id).toString(36)}`;      // 拿掉的那張留下的記號
  const cardOf = (c, o, at) => ({
    artist: String(c.artist || ''), album: String(c.album || ''), coverUrl: c._coverUrl || c.coverUrl || '', desc: text(c.desc, 1500), count: 1, obtainedAt: at,
    ...(o.source ? { source: o.source } : {}), ...(text(o.note, 300) ? { note: text(o.note, 300) } : {}), ...(o.drawId ? { drawId: String(o.drawId) } : {}),
    ...(c.reelUrl ? { reelUrl: c.reelUrl } : {}), ...Object.fromEntries(['hall', 'pearl', 'heresy'].filter(k => c[k] || c['_' + k]).map(k => [k, true])),
    ...(tagsOf(c).length ? { mapGenres: tagsOf(c) } : {}),
  });
  const tagsOf = c => [...new Set([].concat(c.mapGenres || c.genres || []).filter(g => TAGS.includes(g)))];

  function create(o = {}) {
    const now = o.now || (() => Date.now()), ears = new Set();
    let box = o.ls; if (!box) try { box = localStorage; } catch (e) { box = null; }
    const rd = k => { try { return JSON.parse(box.getItem(k)); } catch (e) { return null; } }, wr = (k, v) => { try { box.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, rm = k => { try { box.removeItem(k); } catch (e) { /* 存不了就沒有東西要清 */ } };
    let db = null, F = null, uid = null, known = false, recs = new Map(), keys = new Map(), gone = [], stamp = null, seen = 0, asked = 0, user = null, syncing = null, ver = 0;
    const tell = (type, more) => { ver++; ears.forEach(f => { try { f({ type, ...more }); } catch (e) { console.error(e); } }); };
    const put = a => { recs = new Map(); keys = new Map(); a.forEach(keep); };
    const keep = r => { recs.set(r.id, r); const k = idOf(r.artist, r.album); if (!keys.has(k) || keys.get(k) === r.id) keys.set(k, r.id); };
    const lose = r => { recs.delete(r.id); const k = idOf(r.artist, r.album); if (keys.get(k) === r.id) { keys.delete(k); recs.forEach(x => { if (idOf(x.artist, x.album) === k) keys.set(k, x.id); }); } };
    const late = (p, ms) => { let t; return Promise.race([p, new Promise((ok, no) => { t = setTimeout(() => no(new Error('slow')), o.slow || ms || SLOW); })]).finally(() => clearTimeout(t)); };      // 收訊差時資料庫會吊著不回，十五秒就當沒成功；讀整櫃的放寬到九十秒，張數多的人才讀得完
    // 雲端的舊資料什麼都可能有：該是字的轉成字、該是清單的不是就當沒有，沒藝人或沒片名的那筆略過。一筆壞的不能讓整櫃打不開
    const str = v => (v == null || typeof v === 'object' ? '' : String(v)), ms = v => (v && typeof v === 'object' ? Number(v.seconds) * 1000 : Number(v) || Date.parse(v)) || 0;
    const sane = a => a.filter(r => r && typeof r === 'object').map(r => {
      const o = { ...r, artist: str(r.artist).trim(), album: str(r.album).trim(), obtainedAt: ms(r.obtainedAt) }; ['coverUrl', 'desc', 'note', 'source', 'reelUrl'].forEach(k => { if (k in o) o[k] = str(o[k]); });
      if ('mapGenres' in o && !Array.isArray(o.mapGenres)) o.mapGenres = []; return o;
    }).filter(r => r.artist && r.album), tidy = r => sane([r])[0] || r;

    // ── 這台裝置上的 ──
    const readGuest = () => { const g = rd(GUEST); return g && Array.isArray(g.recs) ? { recs: sane(g.recs).map(r => ({ ...r, id: r.id || idOf(r.artist, r.album) })), gone: Array.isArray(g.gone) ? g.gone : [] } : { recs: [], gone: [] }; };
    const saveGuest = () => (recs.size ? wr(GUEST, { v: 1, recs: [...recs.values()], gone }) : (rm(GUEST), true));
    function saveCache() {      // 存不下就先不存介紹，再不行就不留（下次多讀一次雲端而已）
      if (!uid) return; const all = [...recs.values()], body = a => ({ v: 1, uid, at: seen, stamp, gone, recs: a }), slim = () => all.map(({ desc, ...r }) => r);
      if ((all.length > 800 || !wr(CACHE, body(all))) && !wr(CACHE, body(slim()))) rm(CACHE);
    }
    const save = () => (uid ? saveCache() : saveGuest());
    const freshGuest = () => { const g = readGuest(); put(g.recs); gone = g.gone; };      // 訪客每次動手前都重讀一次：另一個分頁、按上一頁回來的舊頁面，手上那份可能是舊的，直接存會蓋掉別頁剛收的
    function useGuest() { freshGuest(); stamp = null; seen = 0; user = null; }
    function useCache(c) { put(sane(c.recs).filter(r => r.id)); gone = c.gone || []; stamp = c.stamp || null; seen = c.at || 0; }
    function peek() {
      if (known) return recs.size > 0; const c = rd(CACHE); if (c && c.uid && Array.isArray(c.recs)) { uid = c.uid; useCache(c); } else useGuest();
      tell('who'); return recs.size > 0;
    }
    function login(id) {
      const first = !known; known = true; id = id || null; if (!first && id === uid) return;
      const c = rd(CACHE), mine = c && c.uid === id && Array.isArray(c.recs); if (c && !mine) rm(CACHE);      // 換人了：上一個人的不留
      uid = id; syncing = null; user = null; if (!id) useGuest(); else if (mine) useCache(c); else { put([]); gone = []; stamp = null; seen = 0; } tell('who');
    }
    function logout() { rm(CACHE); known = true; uid = null; syncing = null; useGuest(); tell('who'); }

    // ── 雲端 ──
    const real = s => { if (s && s.metadata && s.metadata.fromCache) throw new Error('offline'); return s; };      // 斷線時套件不報錯，會拿這台排隊中的那幾筆當答案（整櫃變成空的）。那不算讀到
    const connect = x => { db = x.db; F = x.fs; }, uref = () => F.doc(db, 'users', uid), cref = id => F.doc(db, 'collections', uid, 'cards', id);
    const stampOf = u => { const m = u.musicMap || {}; return { a: Number(m.albums) || 0, n: Number(u.shelfN) || 0, u: Number(m.updatedAt) || 0 }; }, same = (p, q) => !!p && !!q && p.a === q.a && p.n === q.n && p.u === q.u;
    const count1 = (k, at, m = 1) => { if (stamp) stamp = { ...stamp, [k]: stamp[k] + m, ...(at ? { u: at } : {}) }; };      // 自己這台寫的，記號跟著加
    async function sync({ force } = {}) {
      if (!uid) { const sig = () => [...recs.values()].map(r => r.id + ' ' + (r.count || 1)).join('\n'), was = sig(); useGuest(); const changed = sig() !== was; if (changed) tell('change'); return { read: 0, changed }; }
      if (syncing && !force) return syncing; const me = uid;
      const job = syncing = (async () => {
        const us = real(await late(F.getDoc(uref()))); if (uid !== me) return { read: 0, changed: false }; user = us.exists() ? us.data() : {}; asked = now(); const s = stampOf(user);
        if (!force && seen && same(stamp, s) && now() - seen < DAY && now() >= seen) { tell('user'); return { read: 0, changed: false }; }
        const at = ver, snap = real(await late(F.getDocs(F.collection(db, 'collections', me, 'cards')), SLOWER)); if (uid !== me) return { read: 0, changed: false };
        if (at !== ver) return again(me);      // 讀到一半自己又收了一張：重讀，免得把剛收的蓋掉
        put(sane(snap.docs.map(d => ({ ...d.data(), id: d.id })))); gone = Array.isArray(user.shelfGone) ? user.shelfGone : []; stamp = s; seen = now(); saveCache(); tell('change'); return { read: recs.size, changed: true };
      })();
      job.catch(() => {}).finally(() => { if (syncing === job) syncing = null; }); return job;
    }
    const again = me => { syncing = null; return uid === me ? sync({ force: true }) : { read: 0, changed: false }; };
    // 收了一張：會員資料那邊的張數加一（後台與對戰也看這個數字）
    function credit(list, at, more) {      // list：一張一組曲風
      const c = {}; list.forEach(tags => tags.forEach(t => { c[t] = (c[t] || 0) + 1; })); const ks = Object.keys(c);
      return [uref(), { musicMap: { albums: F.increment(list.length), untagged: F.increment(list.filter(t => !t.length).length), updatedAt: at, ...(ks.length ? { credits: Object.fromEntries(ks.map(k => [k, F.increment(c[k])])) } : {}) }, ...more }, { merge: true }];
    }
    const mark = more => [uref(), { shelfN: F.increment(1), ...more }, { merge: true }];
    async function write(fill) { const b = F.writeBatch(db); fill(b); await late(b.commit()); }      // 卡片跟會員資料一起寫：要嘛都成，要嘛都沒有

    // ── 收 ──
    const again1 = (cur, c, o2, at) => {      // 已經有這張：同一次抽卡、或是自己加的，不加張數
      const up = {}; ['hall', 'pearl', 'heresy'].forEach(k => { if ((c[k] || c['_' + k]) && !cur[k]) up[k] = true; }); if (!cur.coverUrl && (c._coverUrl || c.coverUrl)) up.coverUrl = c._coverUrl || c.coverUrl;
      const more = !!o2.drawId && String(o2.drawId) !== String(cur.drawId || ''); if (more) Object.assign(up, { count: (Number(cur.count) || 1) + 1, lastObtainedAt: at, drawId: String(o2.drawId) }); return [more, up];
    };
    async function add(c, o2 = {}) {
      const id = idOf(c.artist, c.album); if (!c.artist || !c.album) return { state: 'error' }; const at = now();
      if (!uid) {
        freshGuest(); const cur = find(c.artist, c.album);
        if (cur) { const [more, up] = again1(cur, c, o2, at), was = { ...cur }; if (!Object.keys(up).length) return { state: 'same', rec: get(cur.id) }; Object.assign(cur, up); if (!saveGuest()) { Object.assign(cur, was); return { state: 'nosave' }; } tell('change', { id: cur.id }); return { state: more ? 'dup' : 'same', rec: get(cur.id) }; }
        if (recs.size >= CAP) return { state: 'full' }; const r = { ...cardOf(c, o2, at), id }; keep(r); if (!saveGuest()) { lose(r); return { state: 'nosave' }; } tell('change', { id }); return { state: 'new', rec: get(id) };
      }
      const me = uid, mine = () => uid === me; let old = keys.get(id) || id;
      try {
        if (o2.spend) {      // 扣券跟收進來是同一筆交易：讀到的會員資料在寫進去之前被別人動過，資料庫會整筆重來
          const got = await late(F.runTransaction(db, async t => {
            const us = await t.get(uref()), cs = await t.get(cref(old)), u = us.exists() ? us.data() : {}, pay = o2.spend(u); if (!pay) throw new Error('used');
            const cur = cs.exists() ? { ...cs.data(), id: old } : null, [more, up] = cur ? again1(cur, c, o2, at) : [true, null], r = cur ? null : cardOf(c, o2, at);
            if (!cur) t.set(cref(id), { cardId: id, ...r }); else if (Object.keys(up).length) t.set(cref(old), up, { merge: true }); t.set(...(more ? credit([cur ? tagsOf(cur) : r.mapGenres || []], at, pay) : mark(pay)));
            return { more, user: { ...u, ...pay }, rec: cur ? { ...cur, ...up } : { cardId: id, ...r, id }, state: cur ? (more ? 'dup' : 'same') : 'new' };
          }), 30000); if (!mine()) return { state: 'error' };
          user = got.user; got.more ? count1('a', at) : count1('n'); keep(tidy(got.rec)); save(); tell('change', { id: got.rec.id }); return { state: got.state, rec: get(got.rec.id) };
        }
        const snap = real(await late(F.getDoc(cref(old)))); if (!mine()) return { state: 'error' };
        if (snap.exists()) {
          const cur = { ...snap.data(), id: old }, [more, up] = again1(cur, c, o2, at);
          if (Object.keys(up).length) { await write(b => { b.set(cref(old), up, { merge: true }); more ? b.set(...credit([tagsOf(cur)], at)) : b.set(...mark()); }); if (!mine()) return { state: 'error' }; more ? count1('a', at) : count1('n'); }
          keep(tidy({ ...cur, ...up })); save(); tell('change', { id: old }); return { state: more ? 'dup' : 'same', rec: get(old) };
        }
        const r = cardOf(c, o2, at); await write(b => { b.set(cref(id), { cardId: id, ...r }); b.set(...credit([r.mapGenres || []], at)); }); if (!mine()) return { state: 'error' };
        count1('a', at); keep({ cardId: id, ...r, id }); save(); tell('change', { id }); return { state: 'new', rec: get(id) };
      } catch (e) { console.warn('[唱片櫃] 沒收進去', e); return { state: 'error' }; }
    }

    // ── 拿掉、放回來 ──
    async function remove(id) {
      const r = recs.get(id); if (!r) return null; const t = stone(r);
      if (!uid) {
        freshGuest(); const y = recs.get(id); if (y) { lose(y); gone = [...gone, t]; saveGuest(); } tell('change', { id });
        return { rec: y || r, undo: async () => { if (uid) return false; freshGuest(); if (!recs.has(id)) { keep(y || r); gone = gone.filter(x => x !== t); } const ok = saveGuest(); tell('change', { id }); return ok; } };
      }
      const me = uid, { id: _id, no: _no, ...mem } = r;
      try {
        const snap = real(await late(F.getDoc(cref(id)))), raw = snap.exists() ? snap.data() : mem; if (uid !== me) return null;      // 整筆留著，放回來才會一模一樣。別台已經先拿掉的，用這台記得的那份
        const back = b => { b.set(cref(id), raw); b.set(...mark({ shelfGone: F.arrayRemove(t) })); };
        try { await write(b => { b.delete(cref(id)); b.set(...mark({ shelfGone: F.arrayUnion(t) })); }); }
        catch (e) { if (e && e.message === 'slow' && uid === me) { const b = F.writeBatch(db); back(b); b.commit().catch(() => {}); } throw e; }      // 太慢當作沒拿掉，可是那筆刪除還排著隊、網路一好就會送出去：緊接著排一筆放回來
        if (uid !== me) return null;
        count1('n'); lose(r); gone = [...gone, t]; save(); tell('change', { id });
        return { rec: r, undo: async () => {
          if (uid !== me) return false;
          try { await write(back); } catch (e) { console.warn('[唱片櫃] 沒放回來', e); return false; }
          if (uid !== me) return true; count1('n'); gone = gone.filter(x => x !== t); keep(tidy({ ...raw, id })); save(); tell('change', { id }); return true;
        } };
      } catch (e) { console.warn('[唱片櫃] 沒拿掉', e); return null; }
    }
    // 改幾個欄位。quiet：補封面這種別台自己也補得到的，不用叫別台重讀
    async function patch(id, v, { quiet } = {}) {
      if (!uid) freshGuest(); const r = recs.get(id); if (!r) return false; const me = uid, was = { ...r }; Object.assign(r, v);
      if (!uid) { if (saveGuest()) { tell('change', { id, quiet }); return true; } Object.assign(r, was); return false; }
      try { await write(b => { b.update(cref(id), v); if (!quiet) b.set(...mark()); }); if (uid !== me) return true; if (!quiet) count1('n'); save(); tell('change', { id, quiet }); return true; }
      catch (e) { if (uid === me && recs.has(id)) recs.set(id, was); return false; }      // 那張在別台被拿掉了，update 會失敗；用 set 的話會寫出一筆只有封面的空殼
    }

    // ── 訪客的併進來 ──
    // 一批一批寫，寫成功才從這台裝置拿掉那一批：中間斷掉，剩下的下次登入再併。本來就有的不加張數
    async function merge() {
      if (!uid || !readGuest().recs.length) return { added: [], dup: [], left: 0 };
      const me = uid, lock = typeof navigator !== 'undefined' && navigator.locks; return lock && !o.ls ? navigator.locks.request('dip-shelf-merge', () => merge1(me)) : merge1(me);      // 兩個分頁同時登入，只讓一個併
    }
    async function merge1(me) {      // 排隊等的時候可能已經登出、換人：那就不併
      const added = [], dup = []; let g = readGuest(); if (!me || uid !== me || !g.recs.length) return { added, dup, left: g.recs.length };
      try {
        await sync({ force: true });
        while (uid === me && (g = readGuest()).recs.length) {
          const part = g.recs.slice().sort((a, b) => (a.obtainedAt || 0) - (b.obtainedAt || 0)).slice(0, o.step || 200), fresh = part.filter(r => !find(r.artist, r.album)), had = part.filter(r => !fresh.includes(r));
          const at = now(), old = g.gone; if (fresh.length) await write(b => {      // 訪客拿掉過的也帶過去，第幾張的號碼才不會往前補
            fresh.forEach(({ id, ...r }) => b.set(cref(idOf(r.artist, r.album)), { cardId: idOf(r.artist, r.album), ...r })); b.set(...credit(fresh.map(tagsOf), at, old.length ? { shelfGone: F.arrayUnion(...old) } : null));
          });
          const did = new Set(part.map(r => r.id)), rest = readGuest(); rest.recs = rest.recs.filter(r => !did.has(r.id)); if (fresh.length) rest.gone = rest.gone.filter(x => !old.includes(x)); rest.recs.length ? wr(GUEST, { v: 1, ...rest }) : rm(GUEST);
          if (uid !== me) break; if (fresh.length) { count1('a', at, fresh.length); gone = [...new Set([...gone, ...old])]; }
          fresh.forEach(r => { const id = idOf(r.artist, r.album); keep({ cardId: id, ...r, id }); added.push(id); }); had.forEach(r => dup.push(find(r.artist, r.album).id)); save(); tell('change', {});
        }
      } catch (e) { console.warn('[唱片櫃] 併到一半', e); }
      return { added, dup, left: readGuest().recs.length };
    }

    // ── 讀 ──
    const find = (artist, album) => recs.get(keys.get(idOf(artist, album))) || null;
    let memo = null, memoV = -1;
    function list() {      // 新到舊，附上第幾張
      if (memoV === ver && memo) return memo; const at = s => Number(String(s).split('.')[0]) || 0, a = [...recs.values()].sort((x, y) => (Number(x.obtainedAt) || 0) - (Number(y.obtainedAt) || 0) || (x.id < y.id ? -1 : 1)), g = gone.map(at).sort((x, y) => x - y); let k = 0;
      memo = a.map((r, i) => { while (k < g.length && g[k] < (Number(r.obtainedAt) || 0)) k++; return { ...r, no: i + 1 + k }; }).reverse(); memoV = ver; return memo;
    }
    const get = id => { const r = recs.get(id); return r ? list().find(x => x.id === id) || { ...r } : null; };

    // ── 抽卡紀錄：只存在這台裝置，最多 300 筆。封面存網址，不再存圖 ──
    const LOG = 'dip_history', LOGS = 300;
    const draws = {
      MAX: LOGS,
      list: () => { const a = rd(LOG); return Array.isArray(a) ? a.filter(r => r && r.album) : []; },
      save(a) {      // 存不下：先丟舊紀錄裡存的圖，再不行就從最舊的開始丟
        if (a.length > LOGS) a.length = LOGS; if (wr(LOG, a)) return; a.forEach((r, i) => { if (i > 9) delete r.coverData; }); if (wr(LOG, a)) return;
        for (let k = a.length >> 1; k; k >>= 1) if (wr(LOG, a.slice(0, k))) return;
      },
      edit(f) { const a = draws.list(); const r = f(a); draws.save(a); return r; },
      // 跟上一筆一樣的不記。回這一筆的編號，收進唱片櫃時當 drawId
      add({ id: own, type, artist, album, reason, cover, reelUrl }) {      // id：已經先拿到編號的才給
        const last = draws.list()[0]; if (last && last.artist === artist && last.album === album) return last.id;
        const at = now(), id = own || String(at); draws.edit(a => a.unshift({ id, type, artist, album, reason: reason || '', at, ...(cover ? { cover } : {}), ...(reelUrl ? { reelUrl } : {}) })); return id;
      },
      idOf: (artist, album) => { const r = draws.list().slice(0, 40).find(x => x.artist === artist && x.album === album); return r ? r.id : ''; },
      clear() { const a = draws.list(); rm(LOG); return a; },
    };

    if (typeof addEventListener === 'function' && !o.ls) {
      addEventListener('storage', e => { if ((e.key === GUEST || e.key === null) && !uid) { useGuest(); tell('change'); } });      // 另一個分頁收了一張
      // 按上一頁回來的是凍住的舊頁面，放了一陣子的分頁也可能是舊的：再對一次。會員一次讀一筆，一分鐘內對過的不再問
      const look = () => { if (known && (!uid || (asked && db))) void sync().catch(() => {}); };
      addEventListener('pageshow', e => { if (e.persisted) look(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden && now() - asked > 6e4) look(); });
    }
    return { CAP, connect, peek, login, logout, sync, add, remove, patch, merge, list, get, find, draws, idOf, codeOf,
      on: f => { ears.add(f); return () => ears.delete(f); }, get who() { return uid ? 'member' : 'guest'; }, get uid() { return uid; }, get known() { return known; }, get size() { return recs.size; }, get user() { return user; }, set user(v) { user = v; }, get guestLeft() { return readGuest().recs.length; } };
  }
  return { create, idOf, codeOf, hash };
});

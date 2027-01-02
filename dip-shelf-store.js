/* 唱片櫃的資料層（2027-01-02）。首頁、唱片櫃頁 /shelf/ 共用這一支，畫面不在這裡。
 *
 * 兩種身分，同一套收法：
 *   訪客  存在這台裝置（localStorage），最多 300 張。登入後 merge() 併進雲端，成功一批才清掉本機那一批。
 *   會員  Firestore collections/{uid}/cards/{藝人|片名}。這台裝置另外留一份，打開就先畫；再讀一筆會員資料看櫃子有沒有變，沒變就不用重讀。
 *
 * 「有沒有變」看兩個只會往上加的數字：musicMap.albums（每收一次加一，對戰那邊收的也會加）、shelfN（刪、復原、改備註加一）。
 * 自己這台寫的自己也跟著加，所以對得起來就是沒有別台動過。超過 24 小時一律重讀。
 *
 * 第幾張收的（no）：照 obtainedAt 排第幾，不另外存。拿掉的在 users/{uid}.shelfGone 留一筆「收的時間.代號」，
 * 後面的號碼就不會往前遞補。
 *
 *   DipShelf.connect({ db, fs })        fs＝Firestore 的函式（doc getDoc getDocs setDoc deleteDoc collection increment writeBatch arrayUnion arrayRemove）
 *   DipShelf.peek()                     馬上拿這台裝置記得的，不用等網路。回有沒有東西
 *   DipShelf.login(uid｜null)           登入狀態確定了（null＝沒登入）。換人、登出時上一個人的會清掉
 *   DipShelf.sync({ force })            跟雲端對一次。回 { read: 讀了幾筆, changed }
 *   DipShelf.list()                     新到舊；每張多了 id、no
 *   DipShelf.find(藝人, 片名)／get(id)
 *   DipShelf.add(卡, { source, note, drawId })  回 { state, rec }。state：new 新的｜dup 又抽到一次，張數加一｜same 同一次抽卡或自己加過，沒變｜full 訪客滿了｜nosave 這個瀏覽器不讓存｜error 沒存到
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
  const GUEST = 'dip_guest_shelf_v1', CACHE = 'dip_shelf_cache_v1', CAP = 300, DAY = 864e5, SLOW = 15000;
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
    let db = null, F = null, uid = null, known = false, recs = new Map(), keys = new Map(), gone = [], stamp = null, seen = 0, user = null, syncing = null, ver = 0;
    const tell = (type, more) => { ver++; ears.forEach(f => { try { f({ type, ...more }); } catch (e) { console.error(e); } }); };
    const put = a => { recs = new Map(); keys = new Map(); a.forEach(keep); };
    const keep = r => { recs.set(r.id, r); const k = idOf(r.artist, r.album); if (!keys.has(k) || keys.get(k) === r.id) keys.set(k, r.id); };
    const lose = r => { recs.delete(r.id); const k = idOf(r.artist, r.album); if (keys.get(k) === r.id) { keys.delete(k); recs.forEach(x => { if (idOf(x.artist, x.album) === k) keys.set(k, x.id); }); } };
    const late = p => { let t; return Promise.race([p, new Promise((ok, no) => { t = setTimeout(() => no(new Error('slow')), o.slow || SLOW); })]).finally(() => clearTimeout(t)); };      // 收訊差時資料庫會吊著不回，十五秒就當沒成功

    // ── 這台裝置上的 ──
    const readGuest = () => { const g = rd(GUEST); return g && Array.isArray(g.recs) ? { recs: g.recs.filter(r => r && r.artist && r.album).map(r => ({ ...r, id: r.id || idOf(r.artist, r.album) })), gone: Array.isArray(g.gone) ? g.gone : [] } : { recs: [], gone: [] }; };
    const saveGuest = () => (recs.size ? wr(GUEST, { v: 1, recs: [...recs.values()], gone }) : (rm(GUEST), true));
    function saveCache() {      // 存不下就先不存介紹，再不行就不留（下次多讀一次雲端而已）
      if (!uid) return; const all = [...recs.values()], body = a => ({ v: 1, uid, at: seen, stamp, gone, recs: a }), slim = () => all.map(({ desc, ...r }) => r);
      if ((all.length > 800 || !wr(CACHE, body(all))) && !wr(CACHE, body(slim()))) rm(CACHE);
    }
    const save = () => (uid ? saveCache() : saveGuest());
    function useGuest() { const g = readGuest(); put(g.recs); gone = g.gone; stamp = null; seen = 0; user = null; }
    function useCache(c) { put(c.recs); gone = c.gone || []; stamp = c.stamp || null; seen = c.at || 0; }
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
    const connect = x => { db = x.db; F = x.fs; }, uref = () => F.doc(db, 'users', uid), cref = id => F.doc(db, 'collections', uid, 'cards', id);
    const stampOf = u => ({ a: Number(u.musicMap && u.musicMap.albums) || 0, n: Number(u.shelfN) || 0 }), same = (p, q) => !!p && !!q && p.a === q.a && p.n === q.n;
    const count1 = k => { if (stamp) stamp = { ...stamp, [k]: stamp[k] + 1 }; };      // 自己這台寫的，記號跟著加
    async function sync({ force } = {}) {
      if (!uid) { const g = readGuest(), was = [...recs.keys()].join('\n'); useGuest(); if (g.recs.map(r => r.id).join('\n') !== was) tell('change'); return { read: 0, changed: false }; }
      if (syncing && !force) return syncing; const me = uid;
      const job = syncing = (async () => {
        const us = await late(F.getDoc(uref())); if (uid !== me) return { read: 0, changed: false }; user = us.exists() ? us.data() : {}; const s = stampOf(user);
        if (!force && seen && same(stamp, s) && now() - seen < DAY && now() >= seen) { tell('user'); return { read: 0, changed: false }; }
        const at = ver, snap = await late(F.getDocs(F.collection(db, 'collections', me, 'cards'))); if (uid !== me) return { read: 0, changed: false };
        if (at !== ver) return again(me);      // 讀到一半自己又收了一張：重讀，免得把剛收的蓋掉
        put(snap.docs.map(d => ({ ...d.data(), id: d.id }))); gone = Array.isArray(user.shelfGone) ? user.shelfGone : []; stamp = s; seen = now(); saveCache(); tell('change'); return { read: recs.size, changed: true };
      })();
      job.catch(() => {}).finally(() => { if (syncing === job) syncing = null; }); return job;
    }
    const again = me => { syncing = null; return uid === me ? sync({ force: true }) : { read: 0, changed: false }; };
    // 收了一張：會員資料那邊的張數加一（後台與對戰也看這個數字）
    function credit(tags) {
      const v = { musicMap: { albums: F.increment(1), untagged: F.increment(tags.length ? 0 : 1), updatedAt: now() } }; if (tags.length) v.musicMap.credits = Object.fromEntries(tags.map(t => [t, F.increment(1)]));
      return [uref(), v, { mergeFields: ['musicMap.albums', 'musicMap.untagged', 'musicMap.updatedAt', ...tags.map(t => 'musicMap.credits.' + t)] }];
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
        const g = readGuest(); if (g.recs.length !== recs.size) { put(g.recs); gone = g.gone; }      // 另一個分頁也在收
        const cur = find(c.artist, c.album);
        if (cur) { const [more, up] = again1(cur, c, o2, at), was = { ...cur }; if (!Object.keys(up).length) return { state: 'same', rec: get(cur.id) }; Object.assign(cur, up); if (!saveGuest()) { Object.assign(cur, was); return { state: 'nosave' }; } tell('change', { id: cur.id }); return { state: more ? 'dup' : 'same', rec: get(cur.id) }; }
        if (recs.size >= CAP) return { state: 'full' }; const r = { ...cardOf(c, o2, at), id }; keep(r); if (!saveGuest()) { lose(r); return { state: 'nosave' }; } tell('change', { id }); return { state: 'new', rec: get(id) };
      }
      const me = uid, mine = () => uid === me; let old = keys.get(id) || id;
      try {
        const snap = await late(F.getDoc(cref(old))); if (!mine()) return { state: 'error' };
        if (snap.exists()) {
          const cur = { ...snap.data(), id: old }, [more, up] = again1(cur, c, o2, at);
          if (Object.keys(up).length) { await write(b => { b.set(cref(old), up, { merge: true }); more ? b.set(...credit(tagsOf(cur))) : b.set(...mark()); }); if (!mine()) return { state: 'error' }; count1(more ? 'a' : 'n'); }
          keep({ ...cur, ...up }); save(); tell('change', { id: old }); return { state: more ? 'dup' : 'same', rec: get(old) };
        }
        const r = cardOf(c, o2, at); await write(b => { b.set(cref(id), { cardId: id, ...r }); b.set(...credit(r.mapGenres || [])); }); if (!mine()) return { state: 'error' };
        count1('a'); keep({ cardId: id, ...r, id }); save(); tell('change', { id }); return { state: 'new', rec: get(id) };
      } catch (e) { console.warn('[唱片櫃] 沒收進去', e); return { state: 'error' }; }
    }

    // ── 拿掉、放回來 ──
    async function remove(id) {
      const r = recs.get(id); if (!r) return null; const t = stone(r);
      if (!uid) { lose(r); gone = [...gone, t]; saveGuest(); tell('change', { id }); return { rec: r, undo: async () => { if (uid) return false; if (!recs.has(id)) { keep(r); gone = gone.filter(x => x !== t); } const ok = saveGuest(); tell('change', { id }); return ok; } }; }
      const me = uid;
      try {
        const snap = await late(F.getDoc(cref(id))), raw = snap.exists() ? snap.data() : null; if (uid !== me) return null;      // 整筆留著，放回來才會一模一樣
        await write(b => { b.delete(cref(id)); b.set(...mark({ shelfGone: F.arrayUnion(t) })); }); if (uid !== me) return null;
        count1('n'); lose(r); gone = [...gone, t]; save(); tell('change', { id });
        return { rec: r, undo: async () => {
          if (uid !== me) return false;
          try { await write(b => { if (raw) b.set(cref(id), raw); b.set(...mark({ shelfGone: F.arrayRemove(t) })); }); } catch (e) { console.warn('[唱片櫃] 沒放回來', e); return false; }
          if (uid !== me) return true; count1('n'); gone = gone.filter(x => x !== t); if (raw) keep({ ...raw, id }); save(); tell('change', { id }); return true;
        } };
      } catch (e) { console.warn('[唱片櫃] 沒拿掉', e); return null; }
    }
    // 改幾個欄位。quiet：補封面這種別台自己也補得到的，不用叫別台重讀
    async function patch(id, v, { quiet } = {}) {
      const r = recs.get(id); if (!r) return false; const me = uid, was = { ...r }; Object.assign(r, v);
      if (!uid) { if (saveGuest()) { tell('change', { id, quiet }); return true; } Object.assign(r, was); return false; }
      try { await write(b => { b.set(cref(id), v, { merge: true }); if (!quiet) b.set(...mark()); }); if (uid !== me) return true; if (!quiet) count1('n'); save(); tell('change', { id, quiet }); return true; }
      catch (e) { if (uid === me) { recs.set(id, was); } return false; }
    }

    // ── 訪客的併進來 ──
    // 一批一批寫，寫成功才從這台裝置拿掉那一批：中間斷掉，剩下的下次登入再併。本來就有的不加張數
    async function merge() {
      if (!uid || !readGuest().recs.length) return { added: [], dup: [], left: 0 };
      const lock = typeof navigator !== 'undefined' && navigator.locks; return lock && !o.ls ? navigator.locks.request('dip-shelf-merge', merge1) : merge1();      // 兩個分頁同時登入，只讓一個併
    }
    async function merge1() {
      const added = [], dup = [], me = uid; let g = readGuest(); if (!g.recs.length) return { added, dup, left: 0 };
      try {
        await sync({ force: true });
        while (uid === me && (g = readGuest()).recs.length) {
          const part = g.recs.slice().sort((a, b) => (a.obtainedAt || 0) - (b.obtainedAt || 0)).slice(0, o.step || 200), fresh = part.filter(r => !find(r.artist, r.album)), had = part.filter(r => !fresh.includes(r));
          if (fresh.length) {
            const credits = {}; let bare = 0; fresh.forEach(r => { const t = tagsOf(r); if (!t.length) bare++; t.forEach(k => { credits[k] = (credits[k] || 0) + 1; }); }); const ks = Object.keys(credits);
            await write(b => {
              fresh.forEach(({ id, ...r }) => b.set(cref(idOf(r.artist, r.album)), { cardId: idOf(r.artist, r.album), ...r }));
              b.set(uref(), { musicMap: { albums: F.increment(fresh.length), untagged: F.increment(bare), updatedAt: now(), ...(ks.length ? { credits: Object.fromEntries(ks.map(k => [k, F.increment(credits[k])])) } : {}) } }, { mergeFields: ['musicMap.albums', 'musicMap.untagged', 'musicMap.updatedAt', ...ks.map(k => 'musicMap.credits.' + k)] });
            });
          }
          const did = new Set(part.map(r => r.id)), rest = readGuest(); rest.recs = rest.recs.filter(r => !did.has(r.id)); rest.recs.length ? wr(GUEST, { v: 1, ...rest }) : rm(GUEST);
          if (uid !== me) break; if (stamp && fresh.length) stamp = { ...stamp, a: stamp.a + fresh.length };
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
      add({ type, artist, album, reason, cover, reelUrl }) {
        const last = draws.list()[0]; if (last && last.artist === artist && last.album === album) return last.id;
        const at = now(), id = String(at); draws.edit(a => a.unshift({ id, type, artist, album, reason: reason || '', at, ...(cover ? { cover } : {}), ...(reelUrl ? { reelUrl } : {}) })); return id;
      },
      idOf: (artist, album) => { const r = draws.list().slice(0, 40).find(x => x.artist === artist && x.album === album); return r ? r.id : ''; },
      clear() { const a = draws.list(); rm(LOG); return a; },
    };

    if (typeof addEventListener === 'function' && !o.ls) {
      addEventListener('storage', e => { if (e.key === GUEST && !uid && known) { useGuest(); tell('change'); } });      // 另一個分頁收了一張
    }
    return { CAP, connect, peek, login, logout, sync, add, remove, patch, merge, list, get, find, draws, idOf, codeOf,
      on: f => { ears.add(f); return () => ears.delete(f); }, get who() { return uid ? 'member' : 'guest'; }, get uid() { return uid; }, get known() { return known; }, get size() { return recs.size; }, get user() { return user; }, set user(v) { user = v; }, get guestLeft() { return readGuest().recs.length; } };
  }
  return { create, idOf, codeOf, hash };
});

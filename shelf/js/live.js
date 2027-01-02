/* 唱片櫃的真資料：把收藏（dip-shelf-store.js）、卡池（data/pool.bin）、後台校正、店裡的價格接成畫面要的樣子。
 * 畫面只認 H.items 裡那些唱片物件；這一支負責把它們填好、改好，再 H.emit('change')。用法寫在 README.txt「真資料」那一節。
 *
 * 開頁的順序：這台裝置記得的先畫 → 登入元件好了，讀一筆會員資料看櫃子有沒有變 → 有變才整櫃重讀。
 * 年份、曲風、星等、座標、書背顏色在卡池檔裡，問過一次就記在這台裝置上（facts），下次不用等檔案。 */
(function (H) {
  'use strict';
  const ST = window.DipShelf, Shop = window.DipShop, Cover = window.DipCover, Bc = window.DipBandcamp, DAY = 864e5;
  const WORKER = 'https://dip-vinyl-worker.kubinice06.workers.dev';
  const rd = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 存不了就每次重抓 */ } };
  const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 400));
  const json = (u, o) => fetch(u, o).then(r => (r.ok ? r.json() : Promise.reject(new Error(u + ' ' + r.status))));
  const once = f => { let p = null; return () => (p = p || f().catch(e => { p = null; throw e; })); };      // 成功就不再抓，失敗下次再試

  // ── 誰都能讀的資料庫資料：走一般網路請求，不等登入元件（跟首頁同一套寫法）──
  const FS = 'https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents', KEY = 'AIzaSyBpR5XKKHwT_eQoShtBPtFNRXz4ymzPWQg';
  const val = v => (!v || 'nullValue' in v ? null : 'mapValue' in v ? map(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(val) : 'integerValue' in v ? Number(v.integerValue) : Object.values(v)[0]), map = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, val(v)]));
  async function ask(verb, body) { const r = await fetch(`${FS}:${verb}?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined }); if (!r.ok) throw new Error(`${verb} ${r.status}`); return r.json(); }
  const path = (col, id) => `${FS.slice(FS.indexOf('projects/'))}/${col}/${id}`;
  // 回 Map(代號 → 資料)，沒有的記 null；沒問到的不在裡面
  async function readMany(col, ids) {
    const out = new Map(), some = async a => { const rows = await ask('batchGet', { documents: a.map(id => path(col, id)) }); rows.forEach(x => { if (x.found) out.set(x.found.name.split('/').pop(), map(x.found.fields)); else if (x.missing) out.set(x.missing.split('/').pop(), null); }); };
    for (let i = 0; i < ids.length; i += 100) { const a = ids.slice(i, i + 100); try { await some(a); } catch (e) { if (/ 400$/.test(e.message) && a.length > 1) await Promise.all(a.map(id => some([id]).catch(() => {}))); } }      // 一筆代號不合規定，整批都會被退
    return out;
  }

  // ── 卡池檔：每張一筆固定長度，照雜湊排好，二分找 ──
  const TAG = ['jazz', 'rock', 'electronic', 'soul', 'hiphop', 'folk', 'classical', 'world', 'pop', 'blues'], TIERS = ['', 'hall', 'pearl', 'heresy'];
  let pool = null;
  const loadPool = once(async () => {
    const b = await fetch('/shelf/data/pool.bin').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('pool ' + r.status)))), d = new DataView(b), n = d.getUint32(4, true); if (d.getUint32(0) !== 0x44535031) throw new Error('pool 格式不對'); let o = 12;
    const u32 = () => { const a = new Uint32Array(b, o, n); o += n * 4; return a; }, u16 = () => { const a = new Uint16Array(n); for (let i = 0; i < n; i++) a[i] = d.getUint16(o + i * 2, true); o += n * 2; return a; }, u8 = k => { const a = new Uint8Array(b, o, n * (k || 1)); o += n * (k || 1); return a; };
    pool = { n, sig: d.getUint32(8, true), hash: u32(), year: u8(), genres: u16(), stars: u16(), flags: u8(), pos: u8(3), tone: u8(3) }; return pool;
  });
  const at = code => { if (!pool) return -1; const h = parseInt(code, 36); let a = 0, b = pool.n - 1; while (a <= b) { const m = (a + b) >> 1, v = pool.hash[m]; if (v === h) return m; if (v < h) a = m + 1; else b = m - 1; } return -1; };
  const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  // 第 i 筆攤開。f：1 有 Apple 直連、2 Spotify、4 Bandcamp、8 沒有試聽、16 試聽在 YouTube、32 已經移出卡池（不推薦給人）
  function factAt(i) {
    const { n } = pool, g = pool.genres[i], s = pool.stars[i], first = TAG[g >> 10], all = TAG.filter((t, k) => g >> k & 1), t = [0, 1, 2].map(k => pool.tone[i + n * k]);
    return { y: pool.year[i] ? pool.year[i] + 1899 : 0, g: [first, ...all.filter(x => x !== first)].filter(x => all.includes(x)), s: [s & 7, s >> 3 & 7, s >> 6 & 7], t: TIERS[s >> 9 & 3], c: s >> 14 & 1 ? H.CELLS[s >> 11 & 7] : '', p: s >> 14 & 1 ? [0, 1, 2].map(k => Math.round(pool.pos[i + n * k] / 2.55 * 10) / 10) : null, h: t.some(Boolean) ? hex(...t) : '', f: pool.flags[i] };
  }
  const F0 = rd('dip_shelf_facts_v1'), facts = new Map(Object.entries((F0 && F0.f) || {})); let factsSig = F0 && F0.sig, factsAt = (F0 && F0.at) || 0;
  const saveFacts = () => wr('dip_shelf_facts_v1', { sig: factsSig, at: factsAt, f: Object.fromEntries(H.items.filter(x => facts.has(x.id)).map(x => [x.id, facts.get(x.id)])) });
  const factOf = code => { const i = at(code); if (i >= 0) { const f = factAt(i), old = facts.get(code); if (old && factsSig === pool.sig) ['sp', 'bc', 'ap'].forEach(k => { if (old[k]) f[k] = old[k]; }); facts.set(code, f); return f; } return facts.get(code) || null; };

  // ── 後台校正（星等、等級、固定試聽）：只問畫面上的，記七天 ──
  const ovs = new Map(Object.entries(rd('dip_shelf_ov_v1') || {}).filter(([, v]) => Date.now() - v.at < 7 * DAY)), asked = new Set();
  const slim = o => (o ? { ...(APEX[o.tier] ? { t: o.tier } : {}), ...(o.classic || o.obscurity || o.accessibility ? { s: [o.classic || 0, o.obscurity || 0, o.accessibility || 0] } : {}), ...(o.previewUrl ? { u: o.previewUrl } : {}), ...(o.previewStatus ? { st: o.previewStatus } : {}) } : {});
  const APEX = { hall: 1, pearl: 1, heresy: 1 };
  async function see(list) {
    const todo = list.filter(x => x.doc && !ovs.has(x.doc) && !asked.has(x.doc)), bare = list.filter(x => !x.cover && !asked.has('c' + x.doc)); todo.forEach(x => asked.add(x.doc)); bare.forEach(x => asked.add('c' + x.doc));
    const [a, b] = await Promise.all([todo.length ? readMany('album_overrides', todo.map(x => x.doc)).catch(() => new Map()) : new Map(), bare.length ? readMany('card_catalog', bare.map(x => x.doc)).catch(() => new Map()) : new Map()]); let hit = 0;
    todo.forEach(x => { if (!a.has(x.doc)) return asked.delete(x.doc); const v = { at: Date.now(), ...slim(a.get(x.doc)) }; ovs.set(x.doc, v); if (Object.keys(v).length > 1) { fit(x); hit++; } });
    bare.forEach(x => { const u = Cover.safe(b.get(x.doc) && b.get(x.doc).coverUrl); if (!u) return; faces(x, u); hit++; if (H.has(x)) void ST.patch(x.doc, { coverUrl: u }, { quiet: true }); });
    if (todo.length) wr('dip_shelf_ov_v1', Object.fromEntries([...ovs].filter(([, v]) => Object.keys(v).length > 1).slice(-400).concat([...ovs].filter(([, v]) => Object.keys(v).length === 1).slice(-600))));
    if (hit) H.emit('change'); return hit;
  }

  // ── 填一張唱片 ──
  const rate = (a, [c, o, h]) => (!o ? '' : EPIC[a] ? 'epic' : (n => (n >= 9 ? 'legendary' : n >= 8 ? 'epic' : n >= 7 ? 'uncommon' : n >= 6 ? 'rare' : 'common'))(c + h + (o >= 5 ? 1 : 0))), EPIC = { 'dollar brand': 1, 'abdullah ibrahim': 1 };      // 跟首頁 rarityFromRatings 同一條線
  function faces(x, url) { const u = Cover.clean(url); x.url = u; x.cover = Cover.thumb(u, 500); x.coverS = Cover.thumb(u, 300); }
  const sid = s => 'https://open.spotify.com/album/' + s, aid = s => 'https://music.apple.com/tw/album/' + s;      // Apple 一律連台灣商店，有沒有看旗標 1。名稱那一段不能省：iPhone 的 App 不跟轉址，少了會停在首頁
  // 卡池的事實、後台校正、卡上的旗標合在一起。等級：後台 > 卡上的旗標 > 卡池 > 照星等算
  function fit(x) {
    const f = factOf(x.id), o = ovs.get(x.doc) || {}, r = x.rec || {}, st = o.st || (window.DipPreviewStatus || {})[x.doc] || ''; x.known = !!f;
    const s = f && f.s[1] ? f.s.slice() : [0, 0, 0]; if (o.s) o.s.forEach((v, i) => { if (v) s[i] = v; });
    const flag = ['hall', 'pearl', 'heresy'].find(k => r[k]), apex = o.t || flag || (f && f.t) || '';
    Object.assign(x, { year: (f && f.y) || x.year || 0, genres: f && f.g.length ? f.g : (r.mapGenres || []).filter(g => H.GENRE[g]), stars: s, apex: !!apex, tier: apex || rate((x.artist || '').toLowerCase().trim(), s), cell: (f && f.c) || '', pos: (f && f.p) || null, spine: (f && f.h) || x.spine || '',
      pv: o.u || '', preview: !(st === 'unavailable' || st === 'disabled') && !(f && f.f & 8) || !!o.u, tube: !!(f && f.f & 16), dir: f ? { apple: !!(f.f & 1), spotify: !!(f.f & 2), bandcamp: !!(f.f & 4) } : {} });
    x.spotify = f && f.sp ? sid(f.sp) : ''; x.bandcamp = (f && f.bc) || ''; x.apple = f && /.\/\d+$/.test(f.ap || '') ? aid(f.ap) : ''; return x;
  }
  const made = new Map();      // 代號 → 唱片物件。同一張永遠是同一個物件，正在放的、選起來的才認得
  function bare(artist, album) {      // 還沒收的一張
    const id = ST.codeOf(artist, album), x = H.get(id) || made.get(id); if (x && x.id === id) return x;
    const y = { id, doc: ST.idOf(artist, album), artist, album, no: 0, at: 0, source: '', note: '', desc: '', count: 1, price: null, cover: '', coverS: '', lists: new Set(), memo: '' }; made.set(id, y); fit(y); price(y); return H.know(y);
  }
  function of(o) { const x = bare(o.artist, o.album), u = o.cover || o.coverUrl; if (u && !x.cover) faces(x, u); return x; }
  const hidden = new Set(), coming = new Map();      // 按了拿掉、還沒寫好的先不畫；按了收、還沒寫好的先畫
  function shape(r) {
    const id = ST.codeOf(r.artist, r.album); let x = made.get(id) || (H.get(id) && H.get(id).id === id ? H.get(id) : null); if (!x) { x = { id, lists: new Set(), memo: '', price: null }; made.set(id, x); }
    const u = Cover.clean(r.coverUrl); if (u ? x.url !== u : x.cover === undefined) faces(x, u);
    Object.assign(x, { doc: r.id, rec: r, artist: r.artist, album: r.album, no: r.no, at: Number(r.obtainedAt) || 0, source: r.source || '', note: r.note || '', desc: x.desc || r.desc || '', count: Number(r.count) || 1, reel: r.reelUrl || '' }); fit(x); price(x); return H.know(H.dress(x));
  }
  function fill(how) {
    const a = ST.list().filter(r => !hidden.has(r.id)).map(shape), seen = new Set(a), got = a.filter((x, i) => a.indexOf(x) === i); coming.forEach(x => { if (!seen.has(x)) got.unshift(x); });
    if (got[0] && !H.items.length && got[0].at > Date.now() - 6e5) got[0].fresh = true;      // 剛在別頁收的，進來看得到是哪一張
    H.items.splice(0, H.items.length, ...got); H.emit('change', how); need();
  }
  // 有哪一張還沒有卡池資料，或記的太舊了，才去拿卡池檔
  const old = () => Date.now() - factsAt > 7 * DAY, lack = () => H.items.some(x => !facts.has(x.id));
  let asking = false, missed = '';
  function need() {
    const sig = H.items.filter(x => !facts.has(x.id)).map(x => x.id).join(); if (asking || (!old() && (!lack() || sig === missed))) { links(); return; } asking = true;
    loadPool().then(p => { const fresh = factsSig !== p.sig; if (fresh) facts.forEach(f => { delete f.sp; delete f.bc; delete f.ap; }); H.items.forEach(fit); factsSig = p.sig; factsAt = Date.now(); missed = H.items.filter(x => !facts.has(x.id)).map(x => x.id).join(); saveFacts(); H.emit('change'); H.emit('pool'); }).catch(e => console.warn('[唱片櫃] 卡池資料', e)).finally(() => { asking = false; links(); });
  }

  // ── 串流直連：一個平台一個檔，整櫃一次補齊；問到的都記下來 ──
  const loadSp = once(async () => { const [p, b] = await Promise.all([loadPool(), fetch('/shelf/data/spotify.bin').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('spotify ' + r.status))))]), d = new DataView(b); if (d.getUint32(0) !== 0x44535331 || d.getUint32(8, true) !== p.sig) throw new Error('spotify 檔跟卡池檔對不上'); return new Uint8Array(b, 12); });
  const loadAp = once(async () => { const [p, t] = await Promise.all([loadPool(), fetch('/shelf/data/apple.txt').then(r => (r.ok ? r.text() : Promise.reject(new Error('apple ' + r.status))))]), a = t.split('\n'); if (a.shift() !== `DSA1 ${p.n} ${p.sig}`) throw new Error('apple 檔跟卡池檔對不上'); return a; });
  const loadBc = once(() => json('/shelf/data/bandcamp.json')), B62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function b62(a) { let n = 0n, s = ''; a.forEach(v => { n = n << 8n | BigInt(v); }); if (!n) return ''; while (n) { s = B62[Number(n % 62n)] + s; n /= 62n; } return s.padStart(22, '0'); }
  async function linkUp(list, app) {      // 回有沒有補到
    const a = list.filter(x => x.dir && x.dir[app] && !x[app] && facts.has(x.id)); if (!a.length) return 0; let n = 0;
    if (app === 'spotify') { const t = await loadSp(); a.forEach(x => { const i = at(x.id), s = i < 0 ? '' : b62(t.subarray(i * 16, i * 16 + 16)); if (s) { facts.get(x.id).sp = s; x.spotify = sid(s); n++; } }); }
    if (app === 'bandcamp') { const t = await loadBc(); a.forEach(x => { if (t[x.id]) { facts.get(x.id).bc = x.bandcamp = t[x.id]; n++; } }); }
    if (app === 'apple') { const t = await loadAp(); a.forEach(x => { const i = at(x.id), s = i < 0 ? '' : t[i]; if (s) { facts.get(x.id).ap = s; x.apple = aid(s); n++; } }); }
    return n;
  }
  let linking = '';
  function links() {
    const app = H.state.app; if (!app || app === 'yt' || linking === app) return; linking = app;
    linkUp(H.items, app).then(n => { if (n) { saveFacts(); H.emit('change', { links: true }); } }).catch(e => console.warn('[唱片櫃] 直連', e)).finally(() => { linking = ''; });
  }

  // ── 店裡現在有的：跟首頁同一份清單、同一套比對 ──
  let byKey = new Map(), recs = [], sure = false; const shopAt = { at: '' };      // sure：能不能線上訂問到了
  const price = x => { const r = byKey.get(Shop.keyOf(x.artist, x.album)) || null; x.shop = r; x.price = r && r.price ? r.price : null; x.net = !!(r && r.online); };
  const ITEM = ['group', 'published', 'artist', 'name', 'customPrice', 'condition', 'pressing', 'edition', 'obi', 'genre', 'imageUrl', 'imageUrls', 'musicEmbedUrl', 'description', 'createdAt', 'showNewBadge'];
  const loadShop = once(async () => {
    const base = { items: [], at: '', seed: [], pending: {} }, put = on => { recs = Shop.merge(on, base.items, base); byKey = Shop.indexByKey(recs); made.forEach(price); H.items.forEach(price); shopAt.at = base.at; H.emit('change', { shop: true }); H.emit('shop'); };
    const live = Promise.all([ask('runQuery', { structuredQuery: { from: [{ collectionId: 'items' }], select: { fields: ITEM.map(fieldPath => ({ fieldPath })) }, where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: '庫存' } } } } }).then(a => a.filter(x => x.document).map(x => ({ ...map(x.document.fields), id: x.document.name.split('/').pop(), _at: x.document.updateTime })).filter(p => !p.group || p.group === '一般庫存')).catch(() => null), readMany('settings', ['shopInventory']).then(m => m.get('shopInventory')).catch(() => null)]);
    const [inv, cards, pend] = await Promise.all(['inventory', 'cards', 'pending-meta'].map(f => json(`/data/shop/${f}.json`).catch(() => null))); if (inv) Object.assign(base, { items: inv.items || [], at: inv.snapshotAt || '' }); if (cards) Object.assign(base, { seed: cards.rows || [], names: cards.names || {} }); if (pend) base.pending = pend.items || {}; if (inv) put([]);
    const [items, now] = await live; if (now && Array.isArray(now.items) && now.items.length) { base.items = now.items; base.at = now.notionFetchedAt || now.syncedAt || base.at; }
    if (items) { const gone = items.filter(p => p.published === false); base.off = gone; base.gone = gone.filter(p => Date.parse(p._at) > +new Date(base.at)); sure = true; } if (items || now) put(items ? items.filter(p => p.published !== false) : []); return recs;
  });

  // ── 整份卡池的名字：抽券、跟這張像的才用得到 ──
  const seed = once(() => json('/seed_cards.json')); let names = null;
  const nameOf = async code => { const a = names ? null : await seed(); if (!names) names = new Map(a.map(r => [ST.codeOf(r[0], r[1]), r])); return names.get(code) || null; };      // 檔案到了才建表：沒載到的下次還能再問，同時問兩張也不會有一張撲空
  // 跟這張像的：八格座標最近、曲風有搭到的，不含自己有的、同一個藝人最多一張。回 n 張還沒收的
  async function like(x, n = 6) {
    await loadPool(); const i = at(x.id); let p = x.pos, g = 0; if (i >= 0) g = pool.genres[i] & 1023; else if (x.genres) x.genres.forEach(k => { g |= 1 << TAG.indexOf(k); }); if (!p || !p.length) return [];
    const q = p.map(v => v * 2.55), N = pool.n, own = new Set(H.items.map(y => parseInt(y.id, 36))), best = [], f0 = i >= 0 ? pool.genres[i] >> 10 : -1;
    for (let j = 0; j < N; j++) { if (j === i || !(pool.stars[j] >> 14 & 1) || own.has(pool.hash[j]) || pool.flags[j] & 40) continue; const gj = pool.genres[j]; if (g && !(gj & 1023 & g)) continue; let d = (gj >> 10 === f0 ? 0 : 500); for (let k = 0; k < 3; k++) d += (pool.pos[j + N * k] - q[k]) ** 2; if (best.length < 60 || d < best[best.length - 1][0]) { best.push([d, j]); best.sort((a, b) => a[0] - b[0]); if (best.length > 60) best.pop(); } }
    const out = [], who = new Set([H.norm(x.artist)]); for (const [, j] of best) { const r = await nameOf(pool.hash[j].toString(36)); if (!r || who.has(H.norm(r[0]))) continue; who.add(H.norm(r[0])); out.push(bare(r[0], r[1])); if (out.length >= n) break; } await see(out); return out;
  }
  // 某一種頂點卡隨便一張：沒收過的優先
  async function apex(tier) { const t = tier === 'random3' || !APEX[tier] ? Object.keys(APEX)[Math.random() * 3 | 0] : tier, a = (await seed()).filter(r => r[8] === t), have = new Set(H.items.map(x => x.id)), fresh = a.filter(r => !have.has(ST.codeOf(r[0], r[1]))), b = fresh.length ? fresh : a; if (!b.length) throw new Error('沒有可抽的'); const r = b[Math.random() * b.length | 0]; return { artist: r[0], album: r[1], tier: t }; }

  // 介紹：後台改過的優先，再來是站上的專輯介紹。一張只問一次
  const words = new Map();
  function desc(x) {
    if (!words.has(x.id)) words.set(x.id, (async () => { const [o, d] = await Promise.all([readMany('album_overrides', [x.doc]).then(m => m.get(x.doc)).catch(() => null), json(`${WORKER}/album-desc?artist=${encodeURIComponent(x.artist)}&album=${encodeURIComponent(x.album)}`).catch(() => null)]); if (o) { ovs.set(x.doc, { at: Date.now(), ...slim(o) }); fit(x); } const t = ((o && o.desc) || (d && d.desc) || '').trim(); if (!o && !d) words.delete(x.id); if (t) x.desc = t; return t || x.desc; })()); return words.get(x.id);
  }

  // ── 收、拿掉。core.js 的 add／remove 叫這裡 ──
  const online = () => (ST.who === 'member' && !fire ? Promise.race([booted, new Promise(r => setTimeout(r, 15000))]) : 0);      // 一開頁就按：資料庫的程式還在路上，等它到
  async function save(x, source, o) {
    coming.set(x.id, x); await online(); const r = await ST.add({ artist: x.artist, album: x.album, coverUrl: x.url || '', genres: x.genres, reelUrl: x.reel }, { source, note: o.note, drawId: o.drawId }); coming.delete(x.id); fill(); return r.state;
  }
  async function drop(x) { hidden.add(x.doc); fill(); await online(); const r = await ST.remove(x.doc); hidden.delete(x.doc); fill(); return r; }

  // ── 平常用哪個聽：跟著帳號走。這台裝置選過的照這台的；沒選過，用帳號上記的 ──
  const saveApp = k => { if (ST.who === 'member' && fire) void fire.app(ST.uid, k).catch(() => {}); };
  function myApp() { const k = ST.user && ST.user.shelfApp; if (ST.who !== 'member' || !ST.user) return; if (!H.state.picked) { if (H.APPS[k]) H.setApp(k, true); } else if (!k) saveApp(H.state.app); }

  // ── 登入 ──
  const inApp = window.DipNav.inApp;
  let fire = null, wantIn = false, ready; const booted = new Promise(ok => { ready = ok; });
  async function boot(f) {      // fire.js 載好了會叫
    fire = f; off = false; ST.connect({ db: f.db, fs: f.fs }); ready();      // 晚了但還是載到了，就不算連不上
    f.watch(async u => {
      const was = ST.who; synced = false; ST.login(u ? u.uid : null); wr('dip_shelf_in', u ? 1 : 0); H.setWho(ST.who); fill(); if (!u) { wantIn = false; return H.emit('login', null); }
      const before = ST.guestLeft, asked1 = wantIn; wantIn = false; let m = null;
      try { if (before) m = await ST.merge(); await ST.sync(); synced = true; off = false; myApp(); } catch (e) { console.warn('[唱片櫃] 沒對到雲端', e); off = true; H.emit('offline'); }
      if (ST.uid !== u.uid) return; fill(); H.emit('login', { asked: asked1 || was === 'guest' && !!before, before, added: m ? m.added : [], dup: m ? m.dup : [], left: m ? m.left : 0 }); if (synced) void f.profile(u, ST.user);      // 沒連上的時候不寫：那筆會先排著隊
    });
  }
  async function login() {      // 回 true 表示登入視窗走完了；後面的事在 H.on('login')
    const a = inApp(); if (a) { H.emit('inapp', a); return false; } if (!fire) { H.toast('登入的程式還在載，等一下再按。'); return false; }
    wantIn = true; try { await fire.signIn(); return true; } catch (e) { wantIn = false; const c = (e && e.code) || ''; if (!/popup-closed|cancelled-popup/.test(c)) H.toast(c === 'auth/unauthorized-domain' ? '這是預覽站，還不能登入；正式站照常。' : c === 'auth/popup-blocked' ? '登入的視窗被瀏覽器擋住了，允許彈出視窗再按一次。' : '沒登入成功，再試一次。'); return false; }
  }
  async function logout() { H.stop(); wr('dip_shelf_in', 0); ST.logout(); H.setWho('guest'); fill(); try { if (fire) await fire.signOut(); } catch (e) { console.warn(e); } }

  // ── 抽卡券、新手禮 ──
  const GIFT = [['Radiohead', 'OK Computer'], ['Pink Floyd', 'The Dark Side of the Moon'], ['The Beatles', 'Abbey Road'], ['Miles Davis', 'Kind of Blue'], ['Marvin Gaye', "What's Going On"], ['Fleetwood Mac', 'Rumours'], ['Nirvana', 'Nevermind'], ['Michael Jackson', 'Thriller'], ['The Velvet Underground', 'The Velvet Underground & Nico'], ['Joni Mitchell', 'Blue'], ['Stevie Wonder', 'Songs in the Key of Life'], ['Lauryn Hill', 'The Miseducation of Lauryn Hill'], ['David Bowie', 'The Rise and Fall of Ziggy Stardust and the Spiders from Mars'], ['Bob Dylan', 'Highway 61 Revisited'], ['John Coltrane', 'A Love Supreme'], ['Kendrick Lamar', 'To Pimp a Butterfly'], ['The Clash', 'London Calling'], ['My Bloody Valentine', 'Loveless']];
  const gift = () => ST.who === 'member' && !!ST.user && !ST.user.welcomeHallClaimed, tickets = () => (ST.who === 'member' && ST.user && Array.isArray(ST.user.specialDraws) ? ST.user.specialDraws : []);
  let drawing = false;
  // 抽一張頂點卡直接收進去。kind：'gift' 新手禮、'ticket' 抽卡券（從第一張用起）。收那張跟扣券是同一筆交易：兩個分頁同時按，也只有一邊抽得到。回那一張，沒抽成回 null
  const used = t => u => { if (!t) return u.welcomeHallClaimed ? null : { welcomeHallClaimed: true, welcomeHallClaimedAt: Date.now() }; const a = (u.specialDraws || []).slice(), i = a.findIndex(v => v.tier === t.tier && v.grantedAt === t.grantedAt); if (i < 0) return null; a.splice(i, 1); return { specialDraws: a }; };
  async function draw(kind) {
    if (drawing || ST.who !== 'member' || !fire) return null; drawing = true;
    try {
      const me = ST.uid, now = await fire.user(me); if (!now) return null; ST.user = now; const t = kind === 'ticket' ? tickets()[0] : null; if (kind === 'gift' ? !gift() : !t) { H.emit('change'); return null; }
      const own = new Set(H.items.map(x => x.id)), g0 = GIFT.filter(a => !own.has(ST.codeOf(...a))), g = (g0.length ? g0 : GIFT)[Math.random() * (g0.length || GIFT.length) | 0], r = t ? await apex(t.tier) : { artist: g[0], album: g[1], tier: 'hall' };
      const x = bare(r.artist, r.album); await see([x]); if (!x.url) { const c = await json(`${WORKER}/spotify-search?artist=${encodeURIComponent(x.artist)}&album=${encodeURIComponent(x.album)}`).catch(() => null), u = Cover.safe(c && c.imageUrl); if (u) faces(x, u); }
      const id = String(Date.now()), had = H.has(x), a = await ST.add({ artist: x.artist, album: x.album, coverUrl: x.url || '', genres: x.genres, [r.tier]: true }, { source: t ? 'special' : 'welcome', drawId: id, spend: used(t) });
      if (!['new', 'dup', 'same'].includes(a.state) || ST.uid !== me) { if (ST.uid === me) { ST.user = await fire.user(me).catch(() => ST.user); void ST.sync().catch(() => {}); } return null; }      // 別的分頁剛用掉的話，重讀一次才說得對
      ST.draws.add({ id, type: 'special', artist: x.artist, album: x.album, cover: x.url || '' });      // 抽成了才留紀錄
      if (!had) { const y = H.get(x.id); if (y) y.fresh = true; } fill(); return H.get(x.id);
    } catch (e) { console.warn('[抽卡券]', e); return null; } finally { drawing = false; }
  }

  // 還不知道櫃子裡有什麼：登入元件還沒回、會員的還沒讀到。這時候畫空位，不要先說「唱片櫃是空的」
  const t00 = performance.now(), hint = () => rd('dip_shelf_in') === 1; let synced = false, off = false;
  const waiting = () => !H.items.length && !off && (!ST.known ? hint() || performance.now() - t00 < 1500 : ST.who === 'member' && !synced);

  // ── 一開頁 ──
  ST.on(e => { if (e.type === 'change' && !e.quiet) fill(); });
  H.live = { ST, WORKER, saveApp, pool: loadPool, get bin() { return pool; }, factAt, fit, see, links, linkUp, of, bare, desc, like, seed, nameOf, save, drop, boot, booted, login, logout, retry, inApp, gift, tickets, draw, get waiting() { return waiting(); }, get offline() { return off; }, readMany, json, loadShop, get shop() { return recs; }, get shopSure() { return sure; }, shopAt, fill, saveFacts,
    open() { ST.peek(); H.setWho(ST.who); fill(); idle(() => { H.ready(); loadShop().catch(() => {}); }); setTimeout(() => { if (!H.items.length) H.emit('change'); }, 1550); setTimeout(() => { if (!fire) { off = true; H.emit('offline'); H.emit('change'); } }, 15000); } };
  // 畫面上出現了哪些唱片：去問這幾張的後台校正、補沒有的封面
  const queue = new Set(); let qt = 0; H.on('painted', box => { box.querySelectorAll('article[data-id]').forEach(e => { const x = H.get(e.dataset.id); if (x) queue.add(x); }); clearTimeout(qt); qt = setTimeout(() => { const a = [...queue]; queue.clear(); void see(a); links(); }, 250); });
  // 再連一次，沒併完的也接著放進來。回連上了沒；登入的程式根本沒載到就回 null（要整頁重開）
  async function retry() {
    if (!fire) return null; const me = ST.uid, before = ST.guestLeft; let m = null; if (!me) { off = false; return true; }
    try { if (before) m = await ST.merge(); await ST.sync(); synced = true; off = false; } catch (e) { off = true; } if (ST.uid !== me) return !off;
    fill(); if (m && m.added.length + m.dup.length) H.emit('login', { asked: false, before, added: m.added, dup: m.dup, left: m.left }); return !off;
  }
  addEventListener('online', () => { if (off) void retry(); });
})(window.SHELF);

/* 唱片行：把兩份各自為政的在售清單併成一份。
 *
 *   線上可訂  Firestore `items`（status=庫存、已上架）——有實拍照、品相、店家寫的介紹，能放進購物車。
 *   門市寄售  Firestore `settings/shopInventory`，讀不到才退 `data/shop/inventory.json`——水星藝大書店架上那批。
 *
 * 2026-12-22 比對：線上 22 張裡有 20 張同時在門市清單、售價一模一樣，舊版卻分成兩個頁面、
 * 兩種卡片、兩種詳情。這裡只管資料（純函式，Node 也能跑），畫面在 index.html。
 *
 * 「同一張」的判定：
 *   1. 卡池鍵相同（正規化規則＝scripts/sync-shop-inventory.mjs）；
 *   2. 專輯名相同且售價相同——線上寫樂團全名、門市寫主奏者，藝人欄常對不上
 *      （The Oscar Peterson Trio／Oscar Peterson、浜田金吾／濱田金吾）。
 * 兩條都不成立就當兩張，不硬猜。
 */
(function (global) {
  'use strict';

  const norm = v => String(v || '').toLowerCase().replace(/[\u2010-\u2015\uff0d]/g, '-').normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '');
  const keyOf = (artist, album) => norm(artist) + '|' + norm(album);
  // 線上品名常帶「2LP」這類規格字樣，比對前拿掉；顯示時另外放到規格標籤
  const FORMAT_RE = /\s*[（(]?\s*(\d+\s*LP|LP|EP|\d+\s*[x×]\s*LP)\s*[)）]?\s*$/i;
  const stripFormat = name => String(name || '').replace(FORMAT_RE, '').trim() || String(name || '');
  const formatOf = name => { const m = String(name || '').match(FORMAT_RE); return m ? m[1].replace(/\s+/g, '').toUpperCase() : ''; };

  const GENRE_ZH = {
    Jazz: '爵士', Soul: '靈魂', 'R&B': '節奏藍調', 'Hip-Hop': '嘻哈', Rock: '搖滾', Folk: '民謠',
    'City Pop': '城市流行', Pop: '流行', Electronic: '電子', Soundtrack: '原聲帶', Classical: '古典',
    Reggae: '雷鬼', Blues: '藍調', World: '世界音樂', Experimental: '實驗',
  };
  const genreZh = g => GENRE_ZH[g] || g;
  // 線上商品的曲風是自由填的（Piano Jazz、Experimental…），收斂到門市那套詞彙
  const GENRE_ALIAS = { 'Piano Jazz': 'Jazz', 'Fusion': 'Jazz', 'Funk': 'Soul', 'Hip Hop': 'Hip-Hop', 'Experimental': 'Electronic' };
  const listOf = v => (Array.isArray(v) ? v : (v ? [v] : []));
  const cleanGenres = v => [...new Set(listOf(v).map(g => GENRE_ALIAS[g] || g).filter(Boolean))];

  // 售價只認店家定的台幣價。basePrice 是進貨價（可能是日圓、美金），以前沒定價時會拿它頂替還標成 NT$
  const priceOf = item => { const n = Number(item && item.customPrice); return n > 0 ? n : null; };
  const dateOf = v => (v ? String(v).slice(0, 10) : '');

  function photosOf(item) {
    if (!item) return [];
    if (Array.isArray(item.imageUrls) && item.imageUrls.length) return item.imageUrls.filter(Boolean);
    return item.imageUrl ? [item.imageUrl] : [];
  }

  function rarityOf(row, axes) {
    if (row && ['hall', 'pearl', 'heresy'].includes(row[8])) return row[8];
    const c = Number(axes && axes[0]) || 0, o = Number(axes && axes[1]) || 0, a = Number(axes && axes[2]) || 0;
    if (!o) return null;
    const s = c + a + (o >= 5 ? 1 : 0);
    return s >= 9 ? 'legendary' : s >= 8 ? 'epic' : s >= 7 ? 'uncommon' : s >= 6 ? 'rare' : 'common';
  }

  /* online：Firestore items（已過濾在售）；inventory：門市 items[]
   * extra：{ seed, descs, descEdits, pending } 都可省略 */
  function merge(online, inventory, extra) {
    const x = extra || {};
    const seedBy = new Map((x.seed || []).map(r => [keyOf(r[0], r[1]), r]));
    const descByKey = new Map(), descById = new Map();
    for (const d of (x.descs || [])) { if (d.key) descByKey.set(d.key, d); for (const id of (d.ids || [])) descById.set(id, d); }
    const edits = x.descEdits || {};
    const pending = x.pending || {};

    const recs = [];
    const byKey = new Map(), byAlbum = new Map();
    for (const it of (inventory || [])) {
      if (it.status !== 'in_stock' && it.status !== 'pending_card') continue;
      const def = descById.get(it.id) || (it.cardKey ? descByKey.get(it.cardKey) : null);
      const artist = it.artist || (def && def.artist) || it.listedArtist || '';
      const album = it.album || (def && def.album) || it.listedTitle || '';
      const key = it.cardKey || keyOf(artist, album);
      const row = seedBy.get(key) || null;
      const m = pending[it.id] || {};
      const axes = row ? [row[2], row[3], row[4]].map(Number) : (m.axes ? [m.axes.classic, m.axes.obscurity, m.axes.accessibility].map(Number) : null);
      const edit = def ? edits[def.key] : null;
      const rec = {
        id: 'st-' + it.id, key, artist, album, format: formatOf(it.listedTitle),
        year: (row && Number(row[6])) || Number(m.year) || null,
        genres: cleanGenres((it.genres && it.genres.length) ? it.genres : m.genres),
        price: Number(it.priceNT) > 0 ? Number(it.priceNT) : null,
        condition: it.condition || '', pressingYear: it.pressingYear || null, pressing: '', edition: '', obi: false,
        inStore: true, online: null, photos: [], cover: m.cover || '',
        text: String((edit && edit.text) || (def && def.text) || '').trim(), textFrom: 'shop',
        rarity: rarityOf(row, axes), axes, inPool: !!row,
        added: dateOf(it.firstSeen),
      };
      recs.push(rec);
      byKey.set(key, rec);
      for (const name of [album, it.listedTitle]) {
        const n = norm(stripFormat(name)); if (!n) continue;
        if (!byAlbum.has(n)) byAlbum.set(n, []);
        if (!byAlbum.get(n).includes(rec)) byAlbum.get(n).push(rec);
      }
    }

    for (const p of (online || [])) {
      const name = stripFormat(p.name);
      const price = priceOf(p);
      const key = keyOf(p.artist, name);
      let rec = byKey.get(key);
      if (!rec) rec = (byAlbum.get(norm(name)) || []).find(r => !r.online && price && r.price === price) || null;
      if (rec && rec.online) rec = null;      // 同一鍵上了兩筆（兩張不同品相）→ 各自一張
      if (!rec) {
        const row = seedBy.get(key) || null;
        const axes = row ? [row[2], row[3], row[4]].map(Number) : null;
        rec = {
          id: 'on-' + p.id, key, artist: p.artist || '', album: name, format: '',
          year: (row && Number(row[6])) || null, genres: cleanGenres(p.genre), price,
          condition: '', pressingYear: null, pressing: '', edition: '', obi: false,
          inStore: false, online: null, photos: [], cover: '', text: '', textFrom: 'item',
          rarity: rarityOf(row, axes), axes, inPool: !!row, added: '',
        };
        recs.push(rec);
      }
      rec.online = p;
      rec.itemId = p.id;
      rec.photos = photosOf(p);
      rec.format = formatOf(p.name) || rec.format;
      rec.price = price || rec.price;
      rec.condition = p.condition || rec.condition;
      rec.pressing = p.pressing || '';
      rec.edition = p.edition || '';
      rec.obi = !!p.obi;
      rec.added = dateOf(p.createdAt) || rec.added;
      if (!rec.text && p.description) { rec.text = String(p.description).trim(); rec.textFrom = 'item'; }
      rec.itemText = String(p.description || '').trim();
    }
    return recs;
  }

  // 曲風 → 張數，多的排前面
  function genreCounts(recs) {
    const n = new Map();
    for (const r of recs) for (const g of r.genres) n.set(g, (n.get(g) || 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, zh: genreZh(id), count }));
  }

  const SORTS = {
    random: null,                                                  // 店主 2026-10-09：每次打開都亂數
    new: (a, b) => (b.added || '').localeCompare(a.added || ''),
    low: (a, b) => (a.price || Infinity) - (b.price || Infinity),
    high: (a, b) => (b.price || 0) - (a.price || 0),
  };
  function shuffle(list, rnd) {
    const r = rnd || Math.random, a = list.slice();
    for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; }
    return a;
  }
  // f：{ q, genre, onlineOnly, sort }；recs 傳進來時已洗過牌，random 就沿用那個順序
  function filter(recs, f) {
    const o = f || {};
    const q = norm(o.q);
    const out = recs.filter(r => (!o.genre || r.genres.includes(o.genre))
      && (!o.onlineOnly || !!r.online)
      && (!q || norm(r.artist).includes(q) || norm(r.album).includes(q) || norm(r.online && r.online.name).includes(q) || norm(r.online && r.online.artist).includes(q)));
    const cmp = SORTS[o.sort];
    return cmp ? out.sort(cmp) : out;
  }

  // 「這張店裡有沒有」：用正式卡名查，給結果頁、搜尋、唱片櫃標示用
  function indexByKey(recs) {
    const m = new Map();
    for (const r of recs) { if (!m.has(r.key)) m.set(r.key, r); }
    return m;
  }

  // 與某張專輯曲風接近的在售唱片（結果頁「店裡也有」用）；genres 是卡池的小寫 id
  const POOL_TO_SHOP = {
    jazz: ['Jazz'], rock: ['Rock'], pop: ['Pop', 'City Pop'], folk: ['Folk'], soul: ['Soul', 'R&B'], hiphop: ['Hip-Hop', 'R&B'],
    electronic: ['Electronic'], classical: ['Classical', 'Soundtrack'], world: ['Reggae', 'World', 'Folk'], blues: ['Soul', 'Jazz', 'Rock'],
  };
  function similar(recs, poolGenres, n, exceptKey, rnd) {
    const want = [...new Set(listOf(poolGenres).flatMap(g => POOL_TO_SHOP[g] || []))];
    const usable = recs.filter(r => r.key !== exceptKey && (r.photos.length || r.cover));
    const score = r => { const i = want.findIndex(g => r.genres.includes(g)); return i < 0 ? 0 : 10 - i; };
    return shuffle(usable, rnd).sort((a, b) => score(b) - score(a)).slice(0, n);
  }

  const money = n => (n ? 'NT$ ' + Number(n).toLocaleString('en-US') : '');

  global.DipShop = { norm, keyOf, stripFormat, formatOf, genreZh, cleanGenres, priceOf, photosOf, rarityOf, merge, genreCounts, filter, shuffle, indexByKey, similar, money, SORTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.DipShop;
})(typeof window !== 'undefined' ? window : globalThis);

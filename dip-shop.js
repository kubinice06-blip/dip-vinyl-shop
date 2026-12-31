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
 *      （The Oscar Peterson Trio／Oscar Peterson、浜田金吾／濱田金吾）；
 *   3. 兩邊連專輯名都寫得不一樣的，列在 SAME 對照表（逐張人工核對過）。
 * 三條都不成立就當兩張，不硬猜。
 *
 * 搜尋比對（words／hit）也放這裡：首頁、唱片行、搜尋專輯共用同一套，免得同一個字在這頁找得到、那頁找不到。
 */
(function (global) {
  'use strict';

  const norm = v => String(v || '').toLowerCase().replace(/[\u2010-\u2015\uff0d]/g, '-').normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '');
  const keyOf = (artist, album) => norm(artist) + '|' + norm(album);
  // 線上品名常帶「2LP」這類規格字樣，比對前拿掉；顯示時另外放到規格標籤
  const FORMAT_RE = /\s*[（(]?\s*(\d+\s*LP|LP|EP|\d+\s*[x×]\s*LP)\s*[)）]?\s*$/i;
  const stripFormat = name => String(name || '').replace(FORMAT_RE, '').trim() || String(name || '');
  const formatOf = name => { const m = String(name || '').match(FORMAT_RE); return m ? m[1].replace(/\s+/g, '').toUpperCase() : ''; };

  // 線上商品 id → 門市清單 id：兩邊名字寫法不同、確定是同一張的（2026-12-23 逐張核對）。
  // 規則 2 本來就對得到前六張，釘在這裡是因為它看價格：哪天只改了一邊的價錢，同一張會變成兩張
  const SAME = {
    ngkqG6vYASkEfGqgIQ9h: '3ee0ad0255ff811384acfaa789257db2',   // Miles Davis Quintet／Miles Davis《Round About Midnight》
    KMOm3CLCab6qbtVcdLpH: '3ee0ad0255ff81149ff3d195232423af',   // 三人掛名／Roy Haynes《We Three》
    CQzulIr4svqSmIpAxOPM: '3ee0ad0255ff8130b3aacbe9b193b612',   // The Oscar Peterson Trio／Oscar Peterson《Night Train》
    DkjTkEfAnCXUYk0wJsRO: '3ee0ad0255ff81668a74d3448af000fe',   // 浜田金吾／濱田金吾《Mugshot》
    j1uvm3VehdmiSB68hrJ5: '3ee0ad0255ff8175b3c8f5f06e26186c',   // The New George Otsuka Trio／ジョージ大塚トリオ《You Are My Sunshine》
    IGSqKaDKWFcvihGAqKap: '3ee0ad0255ff81d5ac89e7189702697c',   // Steve Kuhn Trio／Steve Kuhn《Watch What Happens!》
    KlffXe0CaYnnTcVdr1yV: '3ee0ad0255ff818f924dd849be3239b1',   // 線上「Cross」＝門市《Crossings》
    c3RbFDElZUE55XJdXMXE: '3ee0ad0255ff8150aae7d1fff94122fd',   // 三上寛 1972 零狐徒現場，兩邊片名寫法不同
  };

  // 日文新字體 → 台灣正體（2026-10-23 店主：打「久石讓」只搜到 Piano Stories，卡池的吉卜力原聲帶全寫「久石譲」）。
  // 「の」也折成「之」，讓「風之谷」對得上「風の谷のナウシカ」。只用在搜尋比對，不影響顯示。
  const JP_TW = '臺台譲讓沢澤広廣竜龍斉齊辺邊浜濱桜櫻恵惠栄榮来來気氣楽樂図圖国國黒黑売賣読讀歩步戦戰鉄鐵薬藥蔵藏駅驛円圓声聲学學絵繪伝傳転轉対對単單関關険險験驗剣劍応應帰歸写寫実實権權歓歡観觀発發様樣横橫縄繩麺麵鶏雞亜亞悪惡圧壓囲圍隠隱営營駆驅区區経經継繼軽輕県縣検檢姫姬涙淚戸戶争爭静靜謡謠揺搖遥遙渋澀拝拜緑綠録錄蛍螢猫貓雑雜数數稲稻総總聴聽帯帶弾彈団團断斷虫蟲灯燈当當徳德独獨乗乘脳腦拡擴覚覺巻卷旧舊挙舉暁曉恋戀芸藝撃擊号號済濟斎齋参參残殘糸絲歯齒児兒寿壽従從獣獸処處将將焼燒証證条條状狀嬢孃触觸尽盡酔醉穂穗随隨瀬瀨銭錢双雙荘莊捜搜巣巢装裝騒騷増增臓臟属屬続續体體滝瀧択擇担擔遅遲昼晝点點悩惱髪髮抜拔晩晚蛮蠻払拂仏佛変變宝寶豊豐没沒万萬満滿黙默訳譯誉譽頼賴乱亂覧覽両兩猟獵塁壘励勵礼禮霊靈齢齡炉爐労勞楼樓湾灣亀龜戻戾歳歲説說鋭銳悦悅脱脫税稅彦彥勲勳浅淺会會薫薰寛寬顕顯絶絕奥奧殻殼恒恆聡聰黄黃仮假壊壞顔顏戯戲郷鄉渓溪鉱礦姉姊辞辭舎舍闘鬥廃廢弥彌縁緣温溫画畫懐懷陥陷専專挿插庁廳盗盜歴歷産產呉吳収收潜潛眞真の之';
  const JP_TW_MAP = new Map();
  { const chars = [...JP_TW]; for (let i = 0; i + 1 < chars.length; i += 2) JP_TW_MAP.set(chars[i], chars[i + 1]); }
  const foldKanji = s => String(s || '').replace(/[\u3040-\u30ff\u3400-\u9fff]/g, ch => JP_TW_MAP.get(ch) || ch);
  // 拉丁字母不計重音：手機鍵盤很少人特地打 ö、é，「bjork」「beyonce」也要找得到。只拿掉 U+0300–036F，日文濁點不受影響
  const LATIN = { ø: 'o', ł: 'l', đ: 'd', æ: 'ae', œ: 'oe', ß: 'ss', ı: 'i' };
  const bare = s => (/[^\x00-\x7f]/.test(s) ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[øłđæœßı]/gi, ch => LATIN[ch.toLowerCase()] || ch) : s);
  const plain = s => norm(foldKanji(bare(String(s || '').normalize('NFKC'))));
  // 關鍵字照空白拆開，每個字都要找得到：「coltrane crescent」「爵士 1972」都有結果
  // 「and」不拿來比：團名多半寫「&」，打「Bob Marley and the Wailers」也要找得到（只打 and 的話照舊）
  const words = q => { const w = String(q || '').normalize('NFKC').split(/[\s\u3000]+/).map(plain).filter(Boolean), k = w.filter(x => x !== 'and'); return k.length ? k : w; };
  // 四個字母以內的英文字要從單字開頭中：不然打「YMO」會先看到 SaturdaY MOrning。R.E.M. 中間有點、接在中日文後面的都算開頭
  const mark = s => ' ' + bare(String(s || '').normalize('NFKC')).toLowerCase().replace(/([^\x00-\x7f])(?=[a-z0-9])/g, '$1 ').split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ');
  // 團名縮寫：打「YMO」要找得到 Yellow Magic Orchestra（三到五個字的團名才算）
  const initials = s => { const w = mark(s).trim().split(' '); return w.length > 2 && w.length < 6 ? w.map(x => x[0]).join('') : ''; };
  const short = w => w.length <= 4 && /^[a-z0-9]+$/.test(w);
  // names：這一列原本的名字（函式，短字真的中了才拿來細看）
  const hit = (hay, ws, names) => {
    let marks = null;
    return ws.every(w => hay.includes(w) && (!names || !short(w) || new RegExp(' ' + [...w].join(' ?')).test(marks = marks ?? names().map(mark).join(' |'))));
  };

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

  // 售價只認店家定的台幣價；沒定價就不顯示價格，不拿別的欄位頂替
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
   * extra：{ seed, names, descs, descEdits, pending, gone } 都可省略。gone＝清單日期之後才下架的線上商品；
   * names＝還沒進卡池、標價單又寫得不一樣的那幾張整理過的 [藝人, 片名]（介紹是照這個名字對的）。
   * seed 給卡池列或 data/shop/cards.json 的 rows（同樣的前九欄，另帶封面與開場一句） */
  function merge(online, inventory, extra) {
    const x = extra || {};
    const seedBy = new Map((x.seed || []).map(r => [keyOf(r[0], r[1]), r]));
    const descByKey = new Map(), descById = new Map();
    for (const d of (x.descs || [])) { if (d.key) descByKey.set(d.key, d); for (const id of (d.ids || [])) descById.set(id, d); }
    const edits = x.descEdits || {};
    const pending = x.pending || {};

    const recs = [];
    const byAlbum = new Map(), byId = new Map();
    for (const it of (inventory || [])) {
      if (it.status !== 'in_stock' && it.status !== 'pending_card') continue;
      const def = descById.get(it.id) || (it.cardKey ? descByKey.get(it.cardKey) : null);
      const nm = (x.names || {})[it.id] || [];
      const artist = it.artist || (def && def.artist) || nm[0] || it.listedArtist || '';
      const album = it.album || (def && def.album) || nm[1] || it.listedTitle || '';
      const key = it.cardKey || keyOf(artist, album);
      const row = seedBy.get(key) || null;
      const m = pending[it.id] || {};
      const axes = row ? [row[2], row[3], row[4]].map(Number) : (m.axes ? [m.axes.classic, m.axes.obscurity, m.axes.accessibility].map(Number) : null);
      const edit = def ? edits[def.key] : null;
      // 同一張、同價錢、同品相登記了兩筆：排成一格（兩張長得一模一樣的卡並排，客人會以為網站出錯）
      const twin = recs.find(r => r.key === key && r.price === (Number(it.priceNT) || null) && r.condition === (it.condition || ''));
      if (twin) { twin.copies++; byId.set(it.id, twin); continue; }
      const rec = {
        id: 'st-' + it.id, key, artist, album, aka: [[it.listedArtist || artist, it.listedTitle || album]], format: formatOf(it.listedTitle),
        year: (row && Number(row[6])) || Number(m.year) || null,
        genres: cleanGenres((it.genres && it.genres.length) ? it.genres : m.genres),
        price: Number(it.priceNT) > 0 ? Number(it.priceNT) : null,
        condition: it.condition || '', pressingYear: it.pressingYear || null, pressing: '', edition: '', obi: false,
        inStore: true, copies: 1, online: null, photos: [], cover: m.cover || (row && row[9]) || '', hook: (row && row[10]) || '',
        text: String((edit && edit.text) || (def && def.text) || '').trim(), textFrom: 'shop',
        rarity: rarityOf(row, axes), axes, inPool: !!row,
        added: dateOf(it.firstSeen),
      };
      recs.push(rec);
      byId.set(it.id, rec);
      for (const name of [album, it.listedTitle]) {
        const n = norm(stripFormat(name)); if (!n) continue;
        if (!byAlbum.has(n)) byAlbum.set(n, []);
        if (!byAlbum.get(n).includes(rec)) byAlbum.get(n).push(rec);
      }
    }

    // 門市清單裡還沒配走的那一筆；同名有兩張時先挑價錢一樣的
    const free = r => !!r && !r.online && !r.gone;
    const partner = (p) => {
      const name = stripFormat(p.name), price = priceOf(p), key = keyOf(p.artist, name);
      if (free(byId.get(SAME[p.id]))) return byId.get(SAME[p.id]);
      const same = recs.filter(r => r.key === key && free(r));
      return same.find(r => r.price === price) || same[0] || (byAlbum.get(norm(name)) || []).find(r => free(r) && price && r.price === price) || null;
    };

    for (const p of (online || [])) {
      const name = stripFormat(p.name);
      const price = priceOf(p);
      const key = keyOf(p.artist, name);
      let rec = partner(p);                   // 對不到（或同名那筆已經配走）→ 自己一張
      if (!rec) {
        const row = seedBy.get(key) || null;
        const axes = row ? [row[2], row[3], row[4]].map(Number) : null;
        rec = {
          id: 'on-' + p.id, key, artist: p.artist || '', album: name, aka: [], format: '',
          year: (row && Number(row[6])) || null, genres: cleanGenres(p.genre), price,
          condition: '', pressingYear: null, pressing: '', edition: '', obi: false,
          inStore: false, copies: 1, online: null, photos: [], cover: (row && row[9]) || '', hook: (row && row[10]) || '', text: '', textFrom: 'item',
          rarity: rarityOf(row, axes), axes, inPool: !!row, added: '',
        };
        recs.push(rec);
      }
      rec.online = p;
      rec.itemId = p.id;
      rec.aka = [...rec.aka, [p.artist || '', p.name || ''], [p.artist || '', name]];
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
    // 已經下架、書店清單還是下架之前的那一份：對到的那張先拿下來，不讓人白跑一趟
    for (const p of (x.gone || [])) { const rec = partner(p); if (rec && --rec.copies < 1) rec.gone = true; }
    x.left = recs.filter(r => r.gone);                             // 唱片頁要寫「已經不在架上了」
    return recs.filter(r => !r.gone);
  }

  // 曲風 → 張數，多的排前面
  function genreCounts(recs) {
    const n = new Map();
    for (const r of recs) for (const g of r.genres) n.set(g, (n.get(g) || 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([id, count]) => ({ id, zh: genreZh(id), count }));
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
  // 一張唱片能被哪些字找到：藝人、專輯，書店標價單與線上商品的寫法（aka）也算。
  // field：artist｜album｜all 只比名字（搜尋專輯用）；不給就連曲風中英文、年份一起比（店內挖寶用）
  const namesOf = (r, field) => [
    ...(field === 'album' ? [] : [r.artist, ...r.aka.map(a => a[0])]),
    ...(field === 'artist' ? [] : [r.album, ...r.aka.map(a => a[1])]),
    ...(field ? [] : [...r.genres, ...r.genres.map(genreZh), r.year]),
  ];
  const has = (r, ws, field) => hit(namesOf(r, field).map(plain).join('|'), ws, () => namesOf(r, field)) || (field !== 'album' && ws.length === 1 && initials(r.artist) === ws[0]);
  // f：{ q, genre, onlineOnly, sort }；recs 傳進來時已洗過牌，random 就沿用那個順序
  function filter(recs, f) {
    const o = f || {};
    const ws = words(o.q);
    const out = recs.filter(r => (!o.genre || r.genres.includes(o.genre))
      && (!o.onlineOnly || !!r.online)
      && (!ws.length || has(r, ws)));
    const cmp = SORTS[o.sort];
    return cmp ? out.sort(cmp) : out;
  }

  // 「這張店裡有沒有」：用正式卡名查，給結果頁、搜尋、唱片櫃標示用
  function indexByKey(recs) {
    const m = new Map();
    for (const r of recs) { const had = m.get(r.key); if (!had || (r.online && !had.online)) m.set(r.key, r); }     // 同名兩張：可線上訂的優先
    // 舊站收進唱片櫃的用的是線上品名、標價單寫法：一樣認得
    for (const r of recs) for (const [a, n] of r.aka) { const k = keyOf(a, stripFormat(n)); if (!m.has(k)) m.set(k, r); }
    return m;
  }

  // 與某張專輯曲風接近的在售唱片（結果頁「店裡也有」用）；genres 是卡池的小寫 id
  const POOL_TO_SHOP = {
    jazz: ['Jazz'], rock: ['Rock'], pop: ['Pop', 'City Pop'], folk: ['Folk'], soul: ['Soul', 'R&B'], hiphop: ['Hip-Hop', 'R&B'],
    electronic: ['Electronic'], classical: ['Classical', 'Soundtrack'], world: ['Reggae', 'World', 'Folk'], blues: ['Soul', 'Jazz', 'Rock'],
  };
  // artist 有給的話，同一位藝人的排最前面；曲風完全對不上的不硬湊
  function similar(recs, poolGenres, n, exceptKey, artist, rnd) {
    const want = [...new Set(listOf(poolGenres).flatMap(g => POOL_TO_SHOP[g] || [g]))];   // 卡池的小寫 id 或門市詞彙都收
    const usable = recs.filter(r => r.key !== exceptKey && (r.photos.length || r.cover));
    const who = norm(artist);
    const score = r => { const i = want.findIndex(g => r.genres.includes(g)); return (who && norm(r.artist) === who ? 100 : 0) + (i < 0 ? 0 : 10 - i); };
    return shuffle(usable, rnd).filter(r => score(r) > 0).sort((a, b) => score(b) - score(a)).slice(0, n);
  }

  // 每張唱片的短代碼（網址 /?album=…）：fnv1a32(卡號) 轉 36 進位，卡號規則＝index.html 的 cardIdOf。22,302 張實測無重複，不能改
  function albumCode(artist, album) {
    const id = (artist + '|' + album).toLowerCase().replace(/\//g, '-').trim();
    let h = 0x811c9dc5;
    for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(36);
  }
  // 這張唱片的每一種寫法各自的短代碼：照舊名字分享出去的連結也要打得開
  const codesOf = r => [[r.artist, r.album], ...r.aka].map(a => albumCode(a[0], a[1]));
  const money = n => (n ? 'NT$' + Number(n).toLocaleString('en-US') : '');
  const PRESSING_ZH = { JP: '日本', US: '美國', UK: '英國', EU: '歐洲', DE: '德國', FR: '法國', IT: '義大利', NL: '荷蘭', CA: '加拿大', KR: '韓國', TW: '台灣' };
  const pressingZh = v => String(v || '').replace(/^([A-Z]{2})(?=盤)/, m => PRESSING_ZH[m] || m);     // 後台存「JP盤」，寫成「日本盤」
  // 唱片界通用的品相縮寫，不是老客人看不懂，旁邊補一句白話
  const CONDITION_ZH = { M: '全新', NM: '近全新', 'M-': '近全新', EX: '極佳', 'EX+': '極佳', 'VG+': '很好', VG: '好', 'VG-': '有使用痕跡', 'G+': '有明顯使用痕跡', G: '有明顯使用痕跡' };
  const conditionZh = c => CONDITION_ZH[String(c || '').trim().toUpperCase()] || '';

  global.DipShop = { norm, keyOf, stripFormat, formatOf, genreZh, cleanGenres, priceOf, photosOf, rarityOf, merge, genreCounts, filter, has, initials, codesOf, shuffle, indexByKey, similar, money, conditionZh, pressingZh, albumCode, SORTS, foldKanji, plain, words, hit };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.DipShop;
})(typeof window !== 'undefined' ? window : globalThis);

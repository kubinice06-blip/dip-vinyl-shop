/* 唱片櫃：共用的底——狀態、元件、放歌、面板、網址。資料由 live.js 填進來，這裡不碰資料庫。
 * 怎麼加畫面、有哪些元件，看同一個資料夾的 README.txt。 */
(function () {
  'use strict';
  const NAMES = { calm: '放鬆', still: '平靜', languid: '恍惚', decay: '頹靡', lift: '雀躍', crisp: '冷冽', boil: '沸騰', charge: '暴躁' }, ROOT = document.documentElement;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 900px)');
  const wait = (ms, v) => new Promise(ok => setTimeout(ok, ms, v));

  // ── 事件：SHELF.on('change', fn)。change 資料或篩選變了｜play 放歌的狀態變了｜tick 每走一秒｜route 換畫面｜multi 多選變了 ──
  const ears = {};
  const on = (t, f) => { (ears[t] = ears[t] || []).push(f); return () => { ears[t] = ears[t].filter(x => x !== f); }; };
  const emit = (t, d) => (ears[t] || []).slice().forEach(f => f(d));

  // ── 像素圖示：一個字一格，一格固定 2px（跟框線同粗）。k 跟著文字色，g 是金色，其他是機器的鐵與銅 ──
  const INK0 = { k: 'currentColor', g: '#ffd166', r: '#d8553f', w: '#fff3c8', m: '#4a5158', M: '#737b83', n: '#21262a', v: '#08080a', V: '#2c2c33', a: '#ffb753', b: '#bda074' };
  const PX = {
    search: '..kkkk.....|.k....k....|k.gg...k...|k.g....k...|k......k...|k......k...|.k....k....|..kkkkkk...|.......kkk.|........kkk|.........kk',
    grid: 'kkkk..kkkk|k..k..k..k|k..k..k..k|kkkk..kkkk|..........|..........|kkkk..kkkk|k..k..k..k|k..k..k..k|kkkk..kkkk',
    list: 'kkk.kkkkkkk|k.k........|kkk.kkkk...|...........|kkk.kkkkkkk|k.k........|kkk.kkkk...|...........|kkk.kkkkkkk|k.k........|kkk.kkkk...',
    info: '...kkkkk...|..k.....k..|.k...k...k.|k.........k|k...kk....k|k....k....k|k....k....k|k....k....k|.k..kkk..k.|..k.....k..|...kkkkk...',
    out: '..kkkkk|.....kk|....k.k|...k..k|..k...k|.k.....|k......',
    ok: '........k|.......kk|......kk.|k....kk..|kk..kk...|.kkkk....|..kk.....',
    plus: '....k....|....k....|....k....|....k....|kkkkkkkkk|....k....|....k....|....k....|....k....',
    x: 'k.......k|.k.....k.|..k...k..|...k.k...|....k....|...k.k...|..k...k..|.k.....k.|k.......k',
    share: '.....k.....|....kkk....|...k.k.k...|..k..k..k..|.....k.....|.....k.....|k....k....k|k....k....k|k.........k|k.........k|kkkkkkkkkkk',
    back: '...k......|..k.......|.k........|kkkkkkkkkk|.k........|..k.......|...k......',
    sort: '..k...kkkkk|..k........|..k...kkkk.|..k........|..k...kkk..|k.k.k......|.kkk..kk...|..k........',
    filter: 'kkkkkkkkkkk|k.........k|.k.......k.|..k.....k..|...k...k...|....k.k....|....k.k....|....k.k....|....kkk....',
    clock: '...kkkkk...|..k.....k..|.k...k...k.|k....k....k|k....k....k|k....kkk..k|k.........k|k.........k|.k.......k.|..k.....k..|...kkkkk...',
    import: '....kkkkkkk|....k.....k|..........k|...k......k|....k.....k|kkkkkk....k|....k.....k|...k......k|..........k|....k.....k|....kkkkkkk',
    export: 'kkkkkkk....|k.....k....|k..........|k.......k..|k........k.|k....kkkkkk|k........k.|k.......k..|k..........|k.....k....|kkkkkkk....',
    heart: '..kk...kk..|.kkkk.kkkk.|kkkkkkkkkkk|kkkkkkkkkkk|kkkkkkkkkkk|.kkkkkkkkk.|..kkkkkkk..|...kkkkk...|....kkk....|.....k.....',
    heart0: '..kk...kk..|.k..k.k..k.|k....k....k|k.........k|k.........k|.k.......k.|..k.....k..|...k...k...|....k.k....|.....k.....',
    trash: '...kkkk...|kkkkkkkkkk|..........|.kkkkkkkk.|.k..k.k.k.|.k..k.k.k.|.k..k.k.k.|.k..k.k.k.|.k......k.|.kkkkkkkk.',
    pen: '........kk.|.......k..k|......k.k.k|.....k...k.|....k...k..|...k...k...|..k...k....|.k...k.....|.kk.k......|.kkk.......|kk.........',
    // 隨便放一張：那台唱盤機縮到最小
    deck: 'MMMMMMMMMMMMMMMMMM|MmmmmmmmmmmmmmmmmM|MmmmvvvvvmmmmmmaaM|MmmvvVVVvvmmmnnnmM|MmvvVvvvVvvmmnwnmM|MmvvvrrrvvvmmmwmmM|MmvVvrwrvVvmmmwmmM|MmvvvrrrvvvmmwmmmM|MmvvVvvvVvvmwmmmmM|MmmvvVVVvvmwwmmmmM|MmmmvvvvvmmmmmmbbM|MmmmmmmmmmmmmmmmmM|MMMMMMMMMMMMMMMMMM',
    play: 'kk.....|kkkk...|kkkkkk.|kkkkkkk|kkkkkk.|kkkk...|kk.....', stop: 'kkkkkk|kkkkkk|kkkkkk|kkkkkk|kkkkkk|kkkkkk',
    next: 'k...k...|kk..kk..|kkk.kkk.|kkkkkkkk|kkk.kkk.|kk..kk..|k...k...',
    down: 'kkkkkkk|.kkkkk.|..kkk..|...k...', up: '...k...|..kkk..|.kkkkk.|kkkkkkk',
    down2: 'kkkkkkkkk|.kkkkkkk.|..kkkkk..|...kkk...|....k....', up2: '....k....|...kkk...|..kkkkk..|.kkkkkkk.|kkkkkkkkk',      // 單獨放在一顆鈕裡的上下用這張，不要把小的放大
    minus: '.........|.........|.........|.........|kkkkkkkkk|.........|.........|.........|.........',
    left: '....k|...k.|..k..|.k...|k....|.k...|..k..|...k.|....k', right: 'k....|.k...|..k..|...k.|....k|...k.|..k..|.k...|k....',
    more: 'kk..kk..kk|kk..kk..kk', lock: '..kkkk..|.k....k.|.k....k.|kkkkkkkk|k......k|k..kk..k|k..kk..k|k......k|kkkkkkkk',
  };
  // 導覽用的品味生死鬥：原圖 49 格，縮進 32px 就不是整數倍。照原圖的構圖（黑片紅標、白片金標、撞出來的線）重畫成 32 格，米白外框已經畫在裡面
  const BATTLE = '................................|.........................o......|.......oooooooo.......o..o..o...|.....ookkkkkkkkoo.....o....o....|....ookkkkkkkkkkoo...o....o.....|...ookkkkkkkkkkkkoo..o...o......|...okkkkkkkkkkkkkko..o..o....o..|..okkkkkkkkkkkkkkkko...o...oo...|..okkkkkkrrrrkkkkkko......o.....|..okkkkkrrrrrrkkkkko.........o..|..okkkkkrrrrrrkkkkkooooo....ogo.|..okkkkkrrrrrrkkkkkkkkkkoo...o..|..okkkkkrrrrrrkkkkkwwwwkkko.....|..okkkkkkrrrrkkkkkwwwwwwwkko....|..okkkkkkkkkkkkwwkwwkwwwwwwko...|...okkkkkkkkkkkkwwkwwwwwwwwkko..|...ookkkkkkkkkwwkwwkkkkwwwwwko..|....ookkkkkkkkkwwwkggggkwwwwkko.|.....ookkkkkkwwkwkggggggkwwwwko.|.......oooookwwwwkggggggkwwwwko.|...........okwwwwkggggggkwwwwko.|...........okwwwwkggggggkwwwwko.|.......oo..okkwwwwkggggkwwwwkko.|.....oo...o.okwwwwwkkkkwwwwwko..|....o....o..okkwwwwwwwwwwwwkko..|........o..o.okwwwwwwwwwwwwko...|.......o...o..okkwwwwwwwwkko....|......o...o....okkkwwwwkkko.....|.....o....o.....ookkkkkkoo......|.......o..........oooooo........|................................|................................', INK = { k: '#0d0c11', o: '#e9e2c8', g: '#b8860b', r: '#c11628', w: '#fff' };
  function draw(rows, z, PAL = INK0) {
    const R = typeof rows === 'string' ? rows.split('|') : rows, w = R[0].length, h = R.length, d = {};
    R.forEach((r, y) => { for (let x = 0, n; x < w; x += n) { for (n = 1; r[x + n] === r[x] && x + n < w;) n++; if (PAL[r[x]]) d[r[x]] = (d[r[x]] || '') + `M${x} ${y}h${n}v1h-${n}z`; } });
    return `<svg class="px" width="${w * z}" height="${h * z}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${Object.keys(d).map(c => `<path fill="${PAL[c]}" d="${d[c]}"/>`).join('')}</svg>`;
  }
  // px('out')：這裡畫的，第二個數字是一格幾 px（預設 2）；px('quiz', 28)：站上原本那十張，第二個數字是大小
  const px = (n, z) => (PX[n] ? draw(PX[n], z || 2) : window.DipNav.icon(n, z || 28));
  px.add = (n, rows) => { PX[n] = rows; };

  // ── 名稱 ──
  const GENRE = { __proto__: null, rock: '搖滾', pop: '流行', electronic: '電子', jazz: '爵士', folk: '民謠', soul: '靈魂', classical: '古典', world: '世界', hiphop: '嘻哈', blues: '藍調' };
  const TIER = { __proto__: null, hall: '殿堂', pearl: '流亡', heresy: '異端', legendary: '傳奇', epic: '史詩', uncommon: '獨特', rare: '稀有', common: '普通' };
  const CELL = { calm: '#f2cf5b', lift: '#ff9a3c', boil: '#ff4d3a', languid: '#e8578f', still: '#5ee6f0', crisp: '#bfe8ff', charge: '#4f8dff', decay: '#9b6bff' };
  const SRC = { __proto__: null,      // 短名給篩選，長的寫在側標上
    quiz: ['心情選歌', '心情選歌抽到的'], genre: ['類型挑片', '類型挑片抽到的'], artist: ['猜你喜歡', '猜你喜歡抽到的'], tune: ['頻率光譜', '頻率光譜抽到的'], random: ['直接來一張', '直接來一張抽到的'],
    special: ['抽卡券', '用抽卡券抽到的'], welcome: ['新手禮', '新手禮抽到的'], battle: ['卡牌對戰', '卡牌對戰收的'], rogue: ['品味試煉', '品味試煉收的'], search: ['自己搜尋', '自己搜尋加的'], shop: ['店內挖寶', '從店內挖寶加的'], link: ['朋友的連結', '朋友的連結加的'], import: ['匯入', '匯入的'], own: ['自己填的', '自己加的'], want: ['想要清單', '從想要清單收的'],
    next: ['跟某張像的', '逛唱片櫃時收的', '唱片櫃'],      // 第三個是側標上寫大的那幾個字
  };
  const APPS = { apple: 'Apple Music', spotify: 'Spotify', yt: 'YT Music', bandcamp: 'Bandcamp' }, APP1 = { apple: 'Apple', spotify: 'Spotify', yt: 'YT', bandcamp: 'Bandcamp' };
  const SORT = { new: '最近收的', old: '最早收的', artist: '藝人', year: '年代', tier: '等級' };
  const D = '〇一二三四五六七八九';
  const zh = n => (n < 10 ? D[n] : n < 20 ? '十' + (n % 10 ? D[n % 10] : '') : D[n / 10 | 0] + '十' + (n % 10 ? D[n % 10] : ''));
  const day = t => { const d = new Date(t + 288e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
  const zhDate = t => `${[...String(t.y)].map(c => D[c]).join('')}年${zh(t.m)}月${zh(t.d)}日`;
  const nt = n => 'NT$' + Number(n).toLocaleString();

  // ── 資料。no＝第幾張收的，跟著唱片走、不重編 ──
  const ODD = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i' };
  const fold = s => (window.DipShop ? window.DipShop.foldKanji(String(s || '').normalize('NFKC')) : String(s || ''));      // 久石譲＝久石讓，跟站上的搜尋同一張對照表
  const norm = s => fold(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[øłđðþßæœı]/g, c => ODD[c]).replace(/[\s\p{P}\p{S}]/gu, '');      // 附加符號拿掉：打 bjork 找得到 Björk；日文濁點不在這個範圍，不會少掉
  const dress = x => Object.assign(x, { key: x.key || norm(x.artist + x.album), t: x.at ? day(x.at) : null, lists: x.lists || new Set(), memo: x.memo || '' });
  const items = [], lists = [], book = new Map();      // items 是同一個陣列，live.js 就地換掉裡面的唱片；book 記得每一張看過的，包括還沒收的
  const get = k => (k && k.id ? k : book.get(String(k)) || null);      // 給代號或整張都可以
  const has = x => items.includes(get(x));

  const mem = k => { try { return localStorage.getItem('dip_shelf_' + k) || ''; } catch (e) { return ''; } }, memo = (k, v) => { try { localStorage.setItem('dip_shelf_' + k, v); } catch (e) { /* 不讓存就每次照預設 */ } };      // 習慣的平台、看封面還是清單、怎麼排，都記在這台裝置
  const S = { app: 'spotify', picked: false, view: 'grid', sort: 'new', q: '', genre: '', list: '', dec: new Set(), cell: new Set(), src: new Set(), tier: new Set(), shop: false };
  const decOf = x => (!x.year ? '' : x.year < 1970 ? 1960 : Math.floor(x.year / 10) * 10);
  const DEC = { 1960: '1969 年以前', 1970: '1970 年代', 1980: '1980 年代', 1990: '1990 年代', 2000: '2000 年代', 2010: '2010 年代', 2020: '2020 年代' };      // 篩選與照年代排的段頭同一種寫法
  // 打好幾個字：每個字都要有，片名、藝人、備註都算。davis blue → Kind of Blue
  const words = q => { const w = String(q || '').split(/[\s,，、]+/).map(norm).filter(Boolean), k = w.filter(x => x !== 'and'); return k.length ? k : w; };      // 團名多半寫「&」，打 and 也要找得到（只打 and 的話照舊）
  const match = (x, q) => { if (!q) return true; const w = words(q); return w.length ? w.every(k => x.key.includes(k) || norm(x.memo).includes(k)) : (x.artist + x.album).includes(q); };
  const TEST = {
    q: x => match(x, S.q), genre: x => !S.genre || x.genres.includes(S.genre), list: x => !S.list || x.lists.has(S.list),
    dec: x => !S.dec.size || S.dec.has(String(decOf(x))), cell: x => !S.cell.size || S.cell.has(x.cell), src: x => !S.src.size || S.src.has(SRC[x.source] ? x.source : ''), tier: x => !S.tier.size || S.tier.has(x.tier), shop: x => !S.shop || !!x.price,
  };
  const pass = (x, skip) => Object.keys(TEST).every(k => k === skip || TEST[k](x));
  // count('genre', x => x.genres)：別的條件都算進去、自己這一項不算，每個選項剩幾張
  const count = (skip, key) => { const m = {}; items.forEach(x => { if (pass(x, skip)) [].concat(key(x)).forEach(k => { m[k] = (m[k] || 0) + 1; }); }); return m; };
  const hits = () => items.filter(TEST.q).length;      // 只看搜尋的字，曲風、篩選、清單都先不管
  const nFilter = () => S.dec.size + S.cell.size + S.src.size + S.tier.size + (S.shop ? 1 : 0);
  const filtered = () => !!(S.q || S.genre || S.list || nFilter());
  const clear = () => { S.q = S.genre = S.list = ''; ['dec', 'cell', 'src', 'tier'].forEach(k => S[k].clear());  S.shop = false; emit('change'); };
  const loosen = () => { const q = S.q; clear(); S.q = q; emit('change'); };      // 曲風、篩選、清單放回全部，搜尋的字留著
  const facet = skip => [S.q && skip !== 'q' && `「${S.q}」`, S.genre && GENRE[S.genre], S.list, ...[...S.dec].map(k => DEC[k] || '沒寫年份'), ...[...S.cell].map(k => NAMES[k] || '還沒歸類'), ...[...S.src].map(k => (SRC[k] || ['沒記到的'])[0]), ...[...S.tier].map(k => TIER[k] || '還沒有等級'), S.shop && '店裡有的'].filter(Boolean).join('、');      // 空的鍵是「沒有這一項資料的」

  const coll = new Intl.Collator('zh-Hant-u-co-stroke'), isLat = x => /[A-Za-zÀ-ž]/.test(x.artist) && !/[\u3040-\u9fff]/.test(x.artist[0]);
  const abc = x => x.artist.normalize('NFD').replace(/[øłđðþßæœı]/gi, c => ODD[c.toLowerCase()]).replace(/^[^A-Za-z]*/, '').replace(/^The /, '') || x.artist;      // 藝人可以只叫「Ø」
  const kin = x => (isLat(x) ? 0 : /^[\u3040-\u30ff]/.test(x.artist) ? 1 : /^[\u3400-\u9fff\uf900-\ufaff]/.test(x.artist) ? 2 : 3), KIN = ['', '日文假名', '漢字', '數字與其他文字'];      // 2814、!!!、한국어 這種另外一段
  // 照目前的排序分段：[{ key, name, tier?, items }]。照收藏先後就一路排下去，不分月份（店主 2027-01-01），那一段的名字寫「現在看的是什麼」，不寫排序（排序在上面那格已經寫了）
  function cutUp() {
    const a = items.filter(x => pass(x)), TO = Object.keys(TIER), out = []; let by;
    if (S.sort === 'new' || S.sort === 'old') { a.sort((x, y) => (S.sort === 'new' ? y.no - x.no : x.no - y.no)); by = () => ['all', S.genre ? GENRE[S.genre] : '全部']; }
    if (S.sort === 'year') { a.sort((x, y) => (x.year || 9999) - (y.year || 9999) || x.no - y.no); by = x => { const d = decOf(x); return [d, DEC[d] || '沒寫年份']; }; }
    if (S.sort === 'artist') { a.sort((x, y) => kin(x) - kin(y) || (isLat(x) ? abc(x).localeCompare(abc(y), 'en') : coll.compare(x.artist, y.artist)) || x.year - y.year); by = x => { const i = isLat(x) && abc(x)[0].toUpperCase(), s = !i ? KIN[kin(x)] : i < 'E' ? 'A–D' : i < 'L' ? 'E–K' : i < 'Q' ? 'L–P' : 'Q–Z'; return [s, s]; }; }
    if (S.sort === 'tier') { const at = x => (x.tier ? TO.indexOf(x.tier) : 99); a.sort((x, y) => at(x) - at(y) || y.no - x.no); by = x => [x.tier || '', TIER[x.tier] || '還沒有等級']; }
    a.forEach(x => { const [key, name] = by(x); let s = out[out.length - 1]; if (!s || s.key !== key) out.push(s = { key, name, tier: S.sort === 'tier' ? key : '', items: [] }); s.items.push(x); });
    return out;
  }
  // 哪一張的資料怪到排不出來，就退回「最近收的」：排序會記著，不退回的話每次打開都是空白
  const sections = () => { try { return cutUp(); } catch (e) { console.error('[唱片櫃] 排不出來', e); S.sort = 'new'; memo('sort', 'new'); return cutUp(); } };
  const list = () => sections().flatMap(s => s.items);

  // 拿掉，八秒內可以反悔。畫面先拿掉，背後再寫；沒寫成就放回來、說一聲
  function remove(x) {
    x = get(x); if (!items.includes(x)) return; if (P.x === x) stop(); const p = api.live.drop(x).then(r => { if (!r) { toast(`《${esc(cut(x.album))}》沒拿掉，連線好了再試一次。`, { ms: 8000 }); } return r; });
    toast(`已拿掉《${esc(cut(x.album))}》`, { act: '復原', ms: 8000, fn: async () => { const r = await p; if (r && !(await r.undo())) toast('沒放回來，連線好了再按一次復原。', { act: '復原', ms: 12000, fn: () => r.undo() }); } });
  }
  /* 收進唱片櫃。每一個入口都走這裡，要擋、要提醒的掛在這裡一次就好：
     before('add', fn(x, source)) 收之前問一聲，回 false 就不收（訪客收滿了）
     after('add', fn(x, source))  收好以後；自己有話要說（第 20 張的提醒）就回 false，那句「收進唱片櫃了」就不跳 */
  const gates = {}, gate = when => (k, f) => { const g = gates[when + k] = gates[when + k] || []; g.push(f); return () => g.splice(g.indexOf(f), 1); }, ask = (k, ...a) => (gates[k] || []).slice().every(f => f(...a) !== false);
  const before = gate('<'), after = gate('>');
  // 只收，不說話。回 Promise：收好了給那一張，被擋下來、沒收成給 null。畫面先畫上去，沒寫成再拿掉。o：{ drawId, note }
  async function add(x, source, o = {}) {
    x = get(x) || know(x); for (let i = 0; i < 20 && !items.includes(x) && api.unsure && api.unsure(); i++) await new Promise(r => setTimeout(r, 200));      // 會員的櫃子還沒讀到：等一下，不然早就有的會多加一張
    if (items.includes(x)) return x; if (!ask('<add', x, source, o)) return null;
    Object.assign(x, { no: Math.max(0, ...items.map(y => y.no)) + 1, at: Date.now(), source: source || 'search', count: 1, fresh: true }); dress(x); items.unshift(x); emit('change');
    const st = await api.live.save(x, source || 'search', o); if (['new', 'dup', 'same'].includes(st)) return x; Object.assign(x, { no: 0, at: 0, source: '', fresh: false }); emit('change'); emit('nosave', { x, source, o, why: st }); return null;
  }
  // 收，再說一聲。o：{ undo: true 或 fn 按鈕換成「復原」（在收的那一頁上按的）, quiet 不說話, wait 等動畫跑完幾毫秒再說 }
  async function collect(x, source, o = {}) { const t0 = performance.now(), y = await add(x, source, o); if (!y) return null; const said1 = ask('>add', y, source); if (said1 && !o.quiet) setTimeout(() => said(y, o), Math.max(0, (o.wait || 0) - (performance.now() - t0))); return y; }
  async function unadd(x) { x = get(x); if (!items.includes(x)) return; if (P.x === x) stop(); x.fresh = false; if (!(await api.live.drop(x))) toast('沒拿掉，連線好了再試一次。'); }      // 反悔：剛收的又不要了
  const said = (x, o = {}) => toast(`收進唱片櫃了，第 ${x.no} 張。`, o.undo ? { act: '復原', fn: () => { unadd(x); if (o.undo !== true) o.undo(x); } } : { act: '去看', fn: () => api.locate(x) });
  const know = x => { const y = book.get(String(x.id)); if (y && y !== x) return y; book.set(String(x.id), dress(x)); return x; };      // 登記一張：get 找得到、開得了專輯頁，不一定在櫃子裡
  const wid = c => (c.charCodeAt(0) > 0x2e7f ? 2 : 1), upto = (s, n) => { let w = 0; const a = [...String(s)], i = a.findIndex(c => (w += wid(c)) > n); return i < 0 ? a.join('') : a.slice(0, i).join(''); };      // 中文算兩格

  // ── 去聽：有直連就去，沒有就寫「在哪裡找」。x.dir 說哪幾個平台有直連，網址晚一點才到（到之前 href 先放搜尋） ──
  const FIND = { apple: 'https://music.apple.com/tw/search?term=', spotify: 'https://open.spotify.com/search/', yt: 'https://music.youtube.com/search?q=', bandcamp: 'https://bandcamp.com/search?q=' };
  const cut = (s, n = 22) => { const t = upto(s, n); return t === String(s) ? s : t.trim() + '⋯'; };
  /* Bandcamp 多半搜不到（規劃書 §2.1）：選了 Bandcamp、這張又沒有直連，就不送人去搜尋，改寫「看別的平台」，按了列出另外三個（other: true） */
  // 還沒選過平台（S.picked）就只寫「去聽」，按下去由 find.js 問
  const link = (x, app) => { const k = app || S.app, ask = !app && !S.picked, u = x[k], yes = !!u || !!(x.dir && x.dir[k]), other = !yes && !ask && k === 'bandcamp'; return { direct: yes || ask, other, href: u || FIND[k] + encodeURIComponent(x.artist + ' ' + x.album), short: yes || ask ? '去聽' : other ? '看別的平台' : `在 ${APP1[k]} 找`, long: ask ? '去聽' : yes ? `去 ${APPS[k]} 聽` : other ? '看別的平台' : `在 ${APPS[k]} 找` }; };
  // 去聽的連結。o：{ cls, long:true 寫全名, txt 自己寫字 }
  const goBtn = (x, o = {}) => { const l = link(x), txt = `<span>${o.txt || (o.long ? l.long : l.short)}</span>`, name = `aria-label="${esc(l.long)}：${esc(x.album)}"`, cls = `class="${o.cls || 'go'}${l.direct ? '' : ' is-find'}"`; return l.other ? `<button type="button" ${cls} data-act="elsewhere" data-arg="${x.id}" aria-haspopup="dialog" ${name}>${txt}</button>` : `<a ${cls} href="${esc(l.href)}" target="_blank" rel="noopener" data-listen="${x.id}" ${name}>${txt}${l.direct ? px('out') : ''}</a>`; };
  const goAct = x => { const l = link(x); return !S.picked ? { act: l.long, fn: () => run('listen', x) } : l.other ? { act: l.long, fn: () => run('elsewhere', x) } : { act: l.long, href: l.href }; };      // 同一件事放在提示條上
  const setApp = (k, from) => { S.app = k; S.picked = true; memo('app', k); if (!from) api.live.saveApp(k); emit('change'); api.live.links(); };      // from：帳號上記的拿來用，不用再寫回去

  // ── 共用元件：都回一段 HTML，按鈕靠 data-play／data-open／data-listen／href="#畫面" 就會動 ──
  const APEX = { hall: 1, pearl: 1, heresy: 1 };
  const sq = (t, all) => (t && (all || APEX[t] || t === 'legendary' || t === 'epic') ? `<i class="tq t-${t}" role="img" aria-label="${TIER[t]}"></i>` : '');      // 等級小色塊。旁邊一定要有字，或是排在等級底下；封面牆不放，直接寫殿堂、流亡、異端
  // 封面。w 是畫面上大概多寬，拿來挑圖；抓不到就黑底片名
  const cover = (x, w = 180, o = {}) => `<span class="cv${APEX[x.tier] ? ' ap rarity-' + x.tier : ''}${x.coverS || x.cover ? '' : ' no'}"><i class="cv-b" aria-hidden="true">${esc(x.album)}</i>${x.coverS || x.cover ? `<img src="${esc(w > 300 ? x.cover || x.coverS : x.coverS || x.cover)}" ${w <= 300 && x.cover && x.coverS ? `srcset="${esc(x.coverS)} 300w, ${esc(x.cover)} 500w" sizes="${w}px"` : ''} alt="" referrerpolicy="no-referrer" ${o.eager ? '' : 'loading="lazy"'} decoding="async"${x.url && x.url !== x.cover ? ` data-full="${esc(x.url)}"` : ''} onerror="SHELF.noimg(this)">` : ''}</span>`;
  function noimg(i) { const u = i.dataset.full; if (u) { delete i.dataset.full; i.removeAttribute('srcset'); i.removeAttribute('sizes'); i.src = u; } else { i.parentNode.classList.add('no'); i.remove(); } }      // 縮圖抓不到，換原圖再試一次
  /* 書背：一張一條，顏色取自那張的封面，高矮差一格；最新的那張露出頭一格。正在放的那條會變金色（deck.js 管）。
     spines(list, { max 最多畫幾條, pitch 一條佔幾 px（6 有縫、4 緊貼）, cls, flat 暗邊合成一筆，元素少三分之二（唱片櫃那一排用） }) */
  const hue = new Map();
  function tone(hex) {      // 太暗的在黑底上看不見，太亮的像沒畫到，各收一點
    if (!hue.has(hex)) { let c = [1, 3, 5].map(i => parseInt((hex || '#8a7a55').slice(i, i + 2), 16)); const mix = (k, t) => { c = c.map((v, i) => Math.round(v + (t[i] - v) * k)); }, L = c[0] * .3 + c[1] * .59 + c[2] * .11; if (L < 62) mix((62 - L) / 110 + .06, [138, 122, 85]); if (L > 205) mix(.55, [233, 226, 200]); hue.set(hex, [c, c.map(v => Math.round(v * .68))].map(a => '#' + a.map(v => v.toString(16).padStart(2, '0')).join(''))); }
    return hue.get(hex);
  }
  function spines(a, o = {}) {
    if (!a.length) return ''; let shade = ''; const n = Math.min(a.length, o.max || 64), p = (o.pitch || (n > 28 ? 4 : 6)) / 2, top = a.reduce((m, x) => ((x.no || 0) > (m.no || 0) ? x : m), a[0]);
    const one = (x, i) => { const s = [...String(x.id)].reduce((k, c) => (k * 31 + c.charCodeAt(0)) >>> 0, 7), h = x === top ? 9 : 6 + s % 3, [c, d] = tone(x.spine), X = i * p, dark = `M${X + 1} ${9 - h}h1v${h}h-1z${s % 4 ? `M${X} ${11 - h + s % 2}h1v1h-1z` : ''}`, face = `fill="${c}" d="M${X} ${9 - h}h2v${h}h-2z"/>`; if (o.flat) { shade += dark; return `<path data-s="${x.id}" ${face}`; } return `<g data-s="${x.id}"><path ${face}<path fill="${d}" d="${dark}"/></g>`; };
    const w = n * p - (p > 2 ? 1 : 0); return `<svg class="sp ${o.cls || ''}" width="${w * 2}" height="18" viewBox="0 0 ${w} 9" shape-rendering="crispEdges" aria-hidden="true">${a.slice(0, n).map(one).join('')}${shade ? `<path d="${shade}" fill-opacity=".32"/>` : ''}</svg>`;
  }
  /* 側標：封面是藝人的，側標是你的。只在有話要說的時候出現。
     obi({ text:'正在放', no:97 })  貼在封面左緣的窄條（封面外面那層要 position:relative）
     obi(x)                        打開一張時那條寬的：號碼、日期、怎麼來的、×2、等級 */
  const nth = (n, a = '第') => `${a ? `<span>${a}</span>` : ''}<span>${n}</span><span>張</span>`;      // 第／94／張，直排三行；一共幾張就寫 nth(100, '')
  const obi = o => {
    if (!o.id) return `<span class="obi-s"><b>${esc(o.text)}</b>${o.no ? `<i>${nth(o.no)}</i>` : ''}</span>`;
    const ft = [o.count > 1 && `<span>×${o.count}</span>`, APEX[o.tier] && `<span>${TIER[o.tier]}</span>`].filter(Boolean).join('');
    return `<div class="obi">${o.no ? `<b class="obi-no">第 ${o.no} 張</b>` : ''}<div class="obi-v">${o.t ? `<span>${zhDate(o.t)}</span>` : ''}${SRC[o.source] ? `<span>${SRC[o.source][1]}</span>` : ''}</div>${ft ? `<div class="obi-ft">${ft}</div>` : ''}</div>`;
  };
  const playName = x => `放 30 秒：${esc(x.album)}`;
  const tagOf = x => (P.x === x && P.st ? { text: P.st === 'end' ? '放完了' : P.st === 'load' ? '載入中' : '正在放', no: x.no } : x.fresh ? { text: '剛收的', no: x.no } : null);
  /* 一張唱片。o：{ eager 前幾張先載, w 封面多寬, foot 換掉「去聽／ⓘ」那一行, obi 換掉側標, sub 藝人那行右邊換成別的, cls } */
  const card = (x, o = {}) => { const t = o.obi === undefined ? tagOf(x) : o.obi, multi = M.on && !o.foot;
    return `<article class="lp${P.x === x && P.st ? ' is-on' : ''}${M.set.has(x.id) ? ' is-sel' : ''} ${o.cls || ''}" data-id="${x.id}"><div class="lp-cv"><button type="button" class="lp-play" data-play="${x.id}" ${multi ? `aria-pressed="${M.set.has(x.id)}"` : ''} aria-label="${multi ? '選' + '《' + esc(x.album) + '》' : playName(x)}">${cover(x, o.w || 180, o)}${x.price ? `<span class="price-tag">${nt(x.price)}</span>` : ''}<span class="lp-obi">${t ? obi(t) : ''}</span>${multi ? `<i class="lp-ck">${px('ok')}</i>` : ''}</button></div>
<p class="lp-by"><span>${esc(x.artist)}</span>${o.sub !== undefined ? o.sub : `<small>${APEX[x.tier] ? `<b>${TIER[x.tier]}</b>` : ''}${x.year || ''}</small>`}</p><h3 class="lp-al">${esc(x.album)}${x.count > 1 ? `<small> ×${x.count}</small>` : ''}</h3>
<div class="lp-ft">${o.foot !== undefined ? o.foot : `${goBtn(x)}<button type="button" class="inf" data-open="${x.id}" aria-label="打開《${esc(x.album)}》">${px('info')}</button>`}</div></article>`; };
  // 清單裡的一行。o：{ foot 換掉右邊的按鈕 }
  const row = (x, o = {}) => `<article class="lr${P.x === x && P.st ? ' is-on' : ''}${M.set.has(x.id) ? ' is-sel' : ''}" data-id="${x.id}"><b class="lr-no">${x.no || ''}</b><button type="button" class="lr-cv" data-play="${x.id}" aria-label="${playName(x)}">${cover(x, 60, o)}</button>
<button type="button" class="lr-tx" data-open="${x.id}"><span class="lr-al">${esc(x.album)}${x.count > 1 ? `<small> ×${x.count}</small>` : ''}</span><span class="lr-ar">${x.no ? `<span>第 ${x.no} 張</span>` : ''}${x.year ? `<span class="lr-y">${x.year}</span>` : ''}${esc(x.artist)}</span></button>
<span class="lr-c lr-c1">${esc(x.artist)}</span><span class="lr-c">${x.year || ''}</span><span class="lr-c">${(x.genres || []).map(g => GENRE[g]).join('、')}</span><span class="lr-c">${sq(x.tier)}${TIER[x.tier] || ''}</span><span class="lr-c">${x.t ? `${x.t.m}/${x.t.d}` : ''}</span>
${o.foot !== undefined ? o.foot : `${goBtn(x, { txt: link(x).direct ? '去聽' : link(x).other ? '別的平台' : '去找' })}<button type="button" class="inf" data-open="${x.id}" aria-label="打開《${esc(x.album)}》">${px('info')}</button>`}</article>`;
  /* 段頭。第二個給一排唱片就畫書背，給數字就畫虛線：
     secLabel('爵士', [唱片…])　secLabel('備註')　secLabel('殿堂', [唱片…], { tier:'hall' })　secLabel('清單', 3, { unit:'個' }) */
  const secLabel = (name, a, o = {}) => { const l = Array.isArray(a), n = l ? a.length : a; return `<h2 class="sec${l ? ' has-sp' : ''} ${o.cls || ''}"><b>${o.tier ? sq(o.tier, 1) : ''}${name}</b>${l ? `<span class="sp-w">${spines(a, o)}</span>` : ''}${n === undefined || n === null ? '' : `<span class="sec-n">${typeof n === 'number' ? `${n} ${o.unit || '張'}` : n}</span>`}</h2>`; };
  const fields = (a, cls) => `<dl class="fields ${cls || ''}">${a.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>`;
  // 鈕：btn('確定', 'data-act="x"', 'btn-k')。btn-k 是主鈕（米白底，一個畫面一顆），不寫就是次鈕；btn-w 滿寬
  const btn = (txt, attr = '', cls = '') => `<button type="button" class="btn ${cls}" ${attr}>${txt}</button>`;
  // 勾選格：<button class="ch" aria-pressed>；按了換狀態由各畫面自己接 attr 上的 data-
  const check = (txt, pressed, attr = '', n = '') => `<button type="button" class="ch" aria-pressed="${!!pressed}" ${attr}><i class="ck">${px('ok')}</i>${txt}${n !== '' ? `<small>${n}</small>` : ''}</button>`;
  // 輸入框：input({ id, icon:'search', ph:'…', value, type, attr, area:true 多行 })
  const input = o => `<label class="inp${o.area ? ' is-area' : ''}">${o.icon ? px(o.icon) : ''}${o.area ? `<textarea ${o.id ? `id="${o.id}"` : ''} placeholder="${esc(o.ph || '')}" ${o.attr || ''}>${esc(o.value || '')}</textarea>` : `<input ${o.id ? `id="${o.id}"` : ''} type="${o.type || 'text'}" placeholder="${esc(o.ph || '')}" value="${esc(o.value || '')}" autocomplete="off" ${o.attr || ''}>`}</label>`;
  // 分段切換：seg([['a','年代'],['b','心情']], 'a', k => 'data-act="tab" data-arg="'+k+'"')
  const seg = (a, v, attr) => `<div class="seg-b" role="group">${a.map(([k, n, c]) => `<button type="button" aria-pressed="${k === v}" ${attr(k)}>${n}${c !== undefined ? `<small>${c}</small>` : ''}</button>`).join('')}</div>`;
  // 單選：一行一個。pick({ title, value, opts:[[鍵, 名字, 張數]], fn(鍵), at 桌機貼著哪顆鈕, note 底下一行小字 })
  function pick(o) {
    const h = sheet({ title: o.title, at: o.at, cls: 'is-pick', html: `<div class="opts" role="radiogroup" aria-label="${esc(o.title)}">${o.opts.map(([k, n, c]) => `<button type="button" role="radio" aria-checked="${k === o.value}" data-k="${esc(k)}"><i class="rd"></i>${n}${c !== undefined ? `<small>${c}</small>` : ''}</button>`).join('')}</div>${o.note ? `<p class="lay-note">${o.note}</p>` : ''}`, focus: '[aria-checked="true"]' });
    h.box.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; h.close(); o.fn(b.dataset.k); });
    h.box.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], a = $$('[data-k]', h.box), i = a.indexOf(document.activeElement); if (d && i >= 0) { e.preventDefault(); a[(i + d + a.length) % a.length].focus(); } }); return h;
  }
  const stars = x => `<div class="album-ratings">${[['經典度', 0, 'hall'], ['冷門度', 1, 'pearl'], ['硬蕊度', 2, 'heresy']].map(([t, i, k]) => { const s = x.tier === k, n = s ? 7 : x.stars[i], m = s ? 7 : 5; return `<div class="rating-row" role="img" aria-label="${t} ${n} 分，滿分 ${m} 分"><span class="rating-label">${t}</span><span class="rating-stars${s ? ' ' + k : ''}">${Array.from({ length: m }, (_, j) => `<span class="${j < n ? 'on' : 'off'}">★</span>`).join('')}</span></div>`; }).join('')}</div>`;

  // ── 放 30 秒 ──
  // P.st：'' 沒在放｜load 載入中｜on 正在放｜end 放完了。P.ask＝瀏覽器不准出聲，要客人點一下。P.slow＝唱片放好了，聲音還沒到，唱臂懸著等
  const P = { x: null, st: '', t: 0, loop: false, ask: false, slow: false, queue: null }, DP = window.DipPlayer;
  let job = 0, clock = 0, t0 = 0, mine = false;      // mine：現在出聲的是這裡叫的
  // 播放器要先有地方待才出得了聲；YouTube 的那幾張，手機還要先備好才准在點下去的當下出聲。開頁閒下來就放好，趕不及的話按下去當場放
  let seat0 = null; const ready = () => { if (seat0 || !DP) return; seat0 = document.createElement('div'); seat0.setAttribute('aria-hidden', 'true'); document.body.append(seat0); DP.mount(seat0, { hidden: true }); };
  const hush = () => { const m = mine; mine = false; if (m) DP.stop(); };      // 先放掉再停：停的時候播放器會回報「停了」，還記著就會被當成聲音斷掉
  const now = () => { if (P.st === 'on') P.t = (performance.now() - t0) / 1000; return Math.min(30, P.t); };
  async function play(k, o = {}) {      // o：{ from 封面元素（唱片從這裡抽出來）, queue 接下一張的順序 }
    const x = get(k); if (!x) return;
    if (P.x === x && P.st && P.st !== 'end' && !o.again) return stop();
    if (!x.preview) return toast(`《${esc(cut(x.album))}》沒有試聽。`, goAct(x));
    const me = ++job; clearInterval(clock); x.fresh = false; hush(); ready();
    DP.unlock({ grant: true }); void DP.warmAlbum({ artist: x.artist, album: x.album });      // 手機只准在點下去的當下開聲音：先開好，唱針碰到盤面才出聲
    Object.assign(P, { x, st: 'load', t: 0, ask: false, slow: false }); if (o.queue !== undefined) P.queue = o.queue;
    emit('play', o); await (api.landing ? api.landing(x, o) : 0); if (me !== job) return; P.slow = true; emit('play', {}); await sound(x, me);
  }
  // 出聲。st 是瀏覽器回的：playing 有聲音了｜Y2 要客人再點一下｜其他就是放不出來
  async function sound(x, me) {
    mine = true; let code = ''; const off = DP.onStateChange(s => { if (s.code) code = s.code; }), ok = await DP.playAlbum({ artist: x.artist, album: x.album, prefer: 'itunes', previewUrl: x.pv || '', cover: x.cover || '', fixedOnly: !!x.pv || x.tube }).catch(() => false); off(); if (me !== job) return;
    if (!ok && code === 'Y2') { Object.assign(P, { st: 'on', ask: true, slow: false }); t0 = performance.now(); emit('play', {}); return; }
    if (!ok) return fail(); Object.assign(P, { st: 'on', ask: false, slow: false }); t0 = performance.now(); emit('play', { start: true });
    let s = -1; clearInterval(clock); clock = setInterval(() => { const t = now(), i = Math.floor(t); if (i !== s) { s = i; emit('tick', i); } if (t >= 30) finish(); }, 120);
  }
  function fail() { const x = P.x; stop(); toast(`《${esc(cut(x.album))}》的試聽放不出來。`, { ...goAct(x), ms: 8000 }); }
  function stop() { if (!P.x) return; job++; clearInterval(clock); hush(); const was = P.x; Object.assign(P, { x: null, st: '', t: 0, ask: false, slow: false }); emit('play', { was }); }
  function finish() {      // 放完就停；勾了「一直放」才接下一張
    clearInterval(clock); if (P.loop && queue().length) return next(); P.st = 'end'; P.t = 30; const me = ++job; emit('play', { end: true }); setTimeout(() => { if (me === job) stop(); }, 2400);
  }
  // 播放器自己停了：聲音先放完（試聽常常不到 30 秒）、被別的 App 搶走聲音、網路斷了
  if (DP) DP.onStateChange(s => { if (!mine || P.st !== 'on' || P.ask || !['stopped', 'error'].includes(s.status)) return; mine = false; if (s.status === 'error') return fail(); now() > 12 ? finish() : stop(); });
  const queue = () => [P.queue || list(), items].map(a => a.filter(x => x.preview)).find(a => a.length) || [];      // 正在看的那幾張都沒有試聽（或搜尋到一張都不剩），就從整個櫃子接
  const next = () => { const q = queue(), i = q.indexOf(P.x); if (q.length) play(q[(i + 1) % q.length], { again: true, next: true }); };
  const any = o => { const q = [list(), items].map(a => a.filter(x => x.preview && x !== P.x)).find(a => a.length); if (q) play(q[Math.random() * q.length | 0], { queue: null, ...o }); else if (items.length && !P.st) toast('這幾張都沒有試聽。'); };
  addEventListener('click', e => { if (!P.ask || e.target.closest('[data-stop],[data-play],[data-next]')) return; P.ask = false; DP.unlock({ grant: true }); P.slow = true; P.st = 'load'; emit('play', {}); void sound(P.x, job); }, true);

  // ── 多選：櫃子裡勾好幾張。畫面下方那排動作由「多選」那個畫面自己放 ──
  const M = { on: false, set: new Set() };
  const multi = {
    get on() { return M.on; }, get size() { return M.set.size; }, items: () => [...M.set].map(get).filter(Boolean), has: x => M.set.has(get(x).id),
    start(x) { M.on = true; M.set.clear(); if (x) M.set.add(get(x).id); stop(); emit('multi', { mode: true }); }, end() { if (!M.on) return; M.on = false; M.set.clear(); emit('multi', { mode: true }); },
    toggle(x) { x = get(x); M.set.has(x.id) ? M.set.delete(x.id) : M.set.add(x.id); emit('multi', { x }); }, all(a) { a.forEach(x => M.set.add(x.id)); emit('multi', {}); }, none() { M.set.clear(); emit('multi', {}); },
  };

  // ── 底部佔了多高：唱盤機、托盤、多選那排都用它，提示條與頁尾才不會被蓋住 ──
  const docks = {}; const dock = (name, h) => { docks[name] = h || 0; ROOT.style.setProperty('--dock', Math.max(0, ...Object.values(docks)) + 'px'); };

  // ── 焦點 ──
  // 重畫、換畫面以後焦點還在同一顆鈕上：記它的 data-*（沒有就記 data-keep、id、href），不是記元素
  const trace = e => {
    if (!e || e === document.body || !e.dataset) return ''; const t = e.tagName.toLowerCase(), q = (k, v) => `[${k}="${CSS.escape(v)}"]`, d = Object.entries(e.dataset).filter(([k]) => k !== 'keep').map(([k, v]) => q('data-' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()), v)).join('');
    return d ? t + d : e.dataset.keep ? q('data-keep', e.dataset.keep) : e.id ? '#' + CSS.escape(e.id) : e.getAttribute('href') ? t + q('href', e.getAttribute('href')) : '';
  };
  const seen = e => !!e && e !== document.body && e.isConnected && e.getClientRects().length > 0, topLay = () => layers[layers.length - 1];
  const lost = () => { const e = document.activeElement; return !seen(e) || e === page0 || !!e.closest('.lay.out'); };      // 正在收掉的面板裡也算沒有：等一下整塊就不在了
  // 回到那一顆：元素還在就用它，換過了就照記號找。有面板開著只在面板裡找。找到才回 true
  function refocus(e, t) { const l = topLay(), ok = x => seen(x) && x !== page0 && (l ? l.el.contains(x) : !x.closest('.lay')), to = ok(e) ? e : t && $$(t).find(ok); if (to) to.focus({ preventScroll: true }); return !!to && document.activeElement === to; }
  function land() {      // 那顆已經不在了：給畫面上看得到的第一張唱片，沒有唱片就給第一顆能按的
    const l = topLay(), r = l ? l.box : base && base.el, a = r ? $$('[data-play]', r).filter(seen) : [], t = a.find(e => e.getBoundingClientRect().top > 60) || a[0] || (r && $$('a[href],button:not(:disabled)', r).find(seen)) || r; if (t) t.focus({ preventScroll: true });
  }
  const keep = fn => { const e = document.activeElement, t = trace(e); fn(); if (e && e !== document.body && document.activeElement !== e && (!e.isConnected || lost())) refocus(e, t); };      // 搬過位置的還在頁面上，焦點也一樣會掉
  let hit = null;      // 最後按的那顆：Safari 的按鈕按了不會拿到焦點
  const origin = () => (seen(document.activeElement) ? document.activeElement : seen(hit) ? hit : null);

  // ── 提示條。焦點在裡面時不倒數；收掉時焦點還給跳出來之前那顆 ──
  const tst = Object.assign(document.createElement('div'), { className: 'tst', hidden: true }); tst.setAttribute('role', 'status'); let tt = 0, ret = null;
  const seat = () => { const l = topLay(), f = l && !wide.matches && $('.lay-ft', l.box); tst.style.bottom = f ? `calc(${f.offsetHeight + 14}px${l.kind === 'sheet' ? ' + env(safe-area-inset-bottom)' : ''})` : ''; };      // 面板底部有一排鈕，就站到那一排上面
  function hush0() { clearTimeout(tt); if (!tst.classList.contains('on')) return; const f = tst.contains(document.activeElement); tst.classList.remove('on'); if (f && !(ret && refocus(...ret))) land(); tt = setTimeout(() => { tst.hidden = true; }, calm.matches ? 0 : 180); }
  function toast(msg, o = {}) {      // o：{ act 按鈕的字, fn 按了做什麼, href 或者是連結, ms 停多久 }
    const e = document.activeElement, had = tst.contains(e); if (!had) ret = [e, trace(e)];
    tst.innerHTML = `<span>${msg}</span>${o.act ? (o.href ? `<a href="${esc(o.href)}" target="_blank" rel="noopener">${o.act}${px('out')}</a>` : `<button type="button">${o.act}</button>`) : ''}`;
    const a = $('a,button', tst); seat(); tst.hidden = false; void tst.offsetHeight; tst.classList.add('on'); clearTimeout(tt); tt = setTimeout(hush0, o.ms || (o.act ? 6000 : 3200));
    if (had) a ? a.focus() : refocus(...ret) || land(); if (a) a.onclick = () => { hush0(); if (o.fn) o.fn(); };
    return hush0;
  }
  tst.addEventListener('focusin', () => clearTimeout(tt)); tst.addEventListener('focusout', e => { if (!tst.contains(e.relatedTarget) && tst.classList.contains('on')) { clearTimeout(tt); tt = setTimeout(hush0, 3200); } });

  // ── 蓋在上面的東西：sheet 從底下滑上來（桌機是置中的小視窗，給 at 就貼著那個按鈕）；page 手機整頁、桌機大視窗 ──
  const layers = []; let seq = 0, routing = false;
  const outer = () => [...document.body.children].filter(e => e !== tst && e.tagName !== 'SCRIPT');
  function cage() { const top = layers[layers.length - 1]; outer().forEach(e => { e.inert = !!top && e !== top.el; }); const sb = innerWidth - ROOT.clientWidth; if (top && !ROOT.classList.contains('locked')) document.body.style.paddingRight = sb ? sb + 'px' : ''; ROOT.classList.toggle('locked', !!top); if (!top) document.body.style.paddingRight = ''; if (tst.classList.contains('on')) seat(); }
  function layer(kind, o) {
    const id = ++seq, el = document.createElement('div'), from = origin(), mark = trace(from), mine = !routing, pop = from && from.hasAttribute('aria-haspopup') && mark, lit = v => { if (pop) $$(pop).forEach(e => (v ? e.setAttribute('aria-expanded', 'true') : e.removeAttribute('aria-expanded'))); };      // 畫面 enter() 裡開的，關掉＝離開那個畫面；其他時候開的自己記一筆上一頁
    el.className = `lay is-${kind} ${o.cls || ''}`; el.innerHTML = `<div class="lay-bg" data-close></div><section class="lay-in" role="dialog" aria-modal="true" aria-label="${esc(o.label || o.title || '')}" tabindex="-1"></section>`;
    const box = $('.lay-in', el), h = { id, el, mine, kind, box, mark, open: true };
    h.set = p => { Object.assign(o, p); const y = h.body ? h.body.scrollTop : 0, f = document.activeElement && box.contains(document.activeElement) && document.activeElement.dataset.keep;
      box.innerHTML = `${o.title ? `<header class="lay-hd"><h2>${o.title}</h2><button type="button" class="lay-x" data-close aria-label="關掉">${px('x')}</button></header>` : ''}<div class="lay-bd">${o.html || ''}</div>${o.foot ? `<footer class="lay-ft">${o.foot}</footer>` : ''}`;
      h.body = $('.lay-bd', box); h.body.scrollTop = y; if (f) $(`[data-keep="${f}"]`, box)?.focus({ preventScroll: true }); place(); };
    const place = h.place = () => { box.style.cssText = ''; if (kind !== 'sheet' || !o.at || !wide.matches || !o.at.isConnected) return el.classList.remove('is-at'); el.classList.add('is-at'); const a = o.at.getBoundingClientRect(), R = (o.at.closest('[data-edge]') || document.body).getBoundingClientRect().right; if (o.fit) box.style.width = Math.round(a.width) + 'px'; box.style.left = Math.round(Math.max(16, Math.min(a.left - 1, R - box.offsetWidth))) + 'px'; box.style.top = Math.round(a.bottom) + 'px'; box.style.maxHeight = Math.round(innerHeight - a.bottom - 24) + 'px'; };
    h.kill = quiet => { if (!h.open) return; h.open = false; layers.splice(layers.indexOf(h), 1); cage(); if (calm.matches || quiet) el.remove(); else { el.classList.add('out'); setTimeout(() => el.remove(), 180); } lit(false); if (o.onClose) o.onClose(); if (!quiet && !refocus(from, mark) && lost()) land(); };
    h.close = () => { if (!h.open || h.shut) return; h.shut = true; setTimeout(() => { h.shut = false; }, 600); if (!mine) return back(); if (history.state && history.state.lay === id) history.back(); else h.kill(); };      // 退一頁要等一下才生效，這段時間連點第二下不算，不然會多退一頁
    document.body.append(el); h.set({}); layers.push(h); lit(true); if (mine) history.pushState({ ...(history.state || {}), lay: id }, ''); cage();
    (o.focus && $(o.focus, box) || box).focus({ preventScroll: true }); return h;
  }
  const sheet = o => layer('sheet', o), page = o => layer('page', o);
  addEventListener('keydown', e => { if (e.key === 'Escape' && layers.length && !e.isComposing) { e.preventDefault(); layers[layers.length - 1].close(); } });
  addEventListener('resize', () => layers.forEach(h => h.place()));

  // ── 畫面與網址 ──
  const screens = [], act = {}, foc = {}; let cur = null, base = null, over = '', arg, started = false, top0 = {}, navOn = 'collection', deep = -1;
  const find = id => screens.find(s => s.id === id), dep = () => (history.state && history.state.d) || 0;
  /* SHELF.screen({ id, hash, title, tab, actions, over, nav, solo, enter(el, arg, { fresh }), leave() })
     over 可以是字，也可以是函式（從哪一頁打開就留著哪一頁）；nav 導覽亮哪一格（不寫＝你的收藏）；solo 這一頁不要頂欄、導覽、唱盤機 */
  function screen(s) {
    s.hash = s.hash || s.id; s.tab = s.tab === undefined ? 'shelf' : s.tab; screens.push(s);
    if (!s.over) { s.el = document.createElement('section'); s.el.className = 'v v-' + s.id; s.el.hidden = true; page0.append(s.el); }
    if (started && read().h === s.hash && cur !== s) route();
    return s;
  }
  const read = () => { let r = location.hash.slice(1); try { r = decodeURIComponent(r); } catch (e) { /* 網址壞了照原樣 */ } r = r || 'shelf'; const i = r.indexOf('/'); return i < 0 ? { h: r } : { h: r.slice(0, i), a: r.slice(i + 1) }; };
  const setNav = id => { if (id === navOn) return; navOn = id; $$('.site-nav .nav-item').forEach(a => { const y = a.dataset.nav === id; a.classList.toggle('on', y); y ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); };
  function route(o = {}) {
    const { h, a } = read(), s = screens.find(t => t.hash === h) || find('shelf'); if (!s || (s === cur && a === arg)) return;
    const up = (typeof s.over === 'function' ? s.over() : s.over) || '', b = up ? find(up) || find('shelf') : s, was = cur, e = { fresh: !!o.fresh };
    if (s !== cur) { layers.slice().reverse().forEach(l => l.kill(!!up || l.mine)); if (cur && cur.leave && (over || b !== base)) cur.leave(); }
    cur = s; over = up; arg = a; document.body.dataset.screen = s.id;
    if (b !== base) {
      if (base) { top0[base.id] = scrollY; if (base.leave && base !== was) base.leave(); base.el.hidden = true; }
      base = b; document.body.dataset.base = b.id; document.body.classList.toggle('is-solo', !!b.solo); b.el.hidden = false; head(b); setNav(b.nav || 'collection'); scrollTo(0, 0); b.enter && b.enter(b.el, up ? undefined : a, e); scrollTo(0, o.fresh ? 0 : top0[b.id] || 0);
    } else if (s === b && (!was || was === s || o.fresh || a !== undefined)) { if (o.fresh) scrollTo(0, 0); b.enter && b.enter(b.el, a, e); }
    if (up) { routing = true; try { s.enter && s.enter(b.el, a, e); } finally { routing = false; } }
    const d = dep(); if (s.id === 'shelf') deep = d; else if (d <= deep) deep = -1;
    emit('route', { screen: s, base: b, arg: a });
  }
  const at0 = () => { try { return decodeURIComponent(location.hash); } catch (e) { return location.hash; } };
  function go(h, o = {}) {      // 到別的畫面：go('open/94')。replace 不留上一頁
    h = String(h).replace(/^#/, ''); const url = '#' + h, d = dep(), mine = layers.filter(l => l.mine); if (!o.replace) foc[d] = mine.length ? mine[0].mark : trace(origin());
    if (mine.length || o.replace) { mine.reverse().forEach(l => l.kill(true)); history.replaceState({ d: o.fresh ? 0 : d + (mine.length ? 1 : 0) }, '', url); }      // 面板自己佔一筆上一頁，換畫面時拿那一筆來用，所以多一層
    else if (at0() !== url) history.pushState({ d: d + 1 }, '', url);
    route(o); if (!layers.length && lost()) page0.focus({ preventScroll: true });      // 新的一頁：焦點從這一頁的開頭算起，不要掉回頁首
  }
  function back() { if (dep()) history.back(); else go(over ? find(over).hash : 'shelf', { replace: true }); }
  // 做完一件事回唱片櫃：退回原本那一頁，不要再疊一層，不然按上一頁又會掉進剛剛的步驟裡。stay＝停在原本捲到的地方，不寫就回最上面
  function home(stay) { const k = dep() - deep, up = () => { if (!stay) { scrollTo(0, 0); page0.focus({ preventScroll: true }); } }; if (deep >= 0 && k > 0) { addEventListener('popstate', up, { once: true }); history.go(-k); } else { go('shelf', { replace: true }); up(); } }
  function pop() {      // 按上一頁回來：捲動位置在 route 裡接，焦點接回離開時按的那顆，找不到就給目前的分頁
    const st = history.state || {}, was = cur, wa = arg; layers.slice().reverse().forEach(l => { if (l.mine && l.id > (st.lay || 0)) l.kill(); }); route();
    if ((cur === was && arg === wa) || tst.contains(document.activeElement) || refocus(null, foc[st.d || 0]) || !lost() || topLay()) return; const t = $('.mine-tabs a.on'); (seen(t) ? t : page0).focus({ preventScroll: true });
  }
  addEventListener('popstate', pop); addEventListener('hashchange', pop);
  // 各欄位、按鈕按下去做什麼，由各組的檔登記：SHELF.action('filter', () => SHELF.go('filter'))
  const action = (k, f) => { act[k] = f; }, run = (k, ...a) => (act[k] ? act[k](...a) ?? true : false);

  // ── 標題列與四個分頁 ──
  const TABS = [['shelf', '唱片櫃'], ['history', '抽卡紀錄'], ['sky', '星圖']];
  function head(s) {
    const mh = $('.mine-head'); mh.hidden = ft.hidden = !s.tab; $$('.mine-tabs a').forEach(e => { const y = e.dataset.tab === s.tab; e.classList.toggle('on', y); y ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'); });
    $('.mh-a').innerHTML = s.actions ? (typeof s.actions === 'function' ? s.actions() : s.actions) : '';
  }
  // 紅點：dot('history', '有新的') 亮，dot('history', false) 關，dot('history') 問亮著沒有。分頁與導覽的「你的收藏」一起亮
  const dots = new Map();
  function dot(k, v) {
    if (v === undefined) return dots.has(k); v ? dots.set(k, v === true ? '有新的' : v) : dots.delete(k); $$('.dot-tab,.dot-nav').forEach(e => e.remove());
    dots.forEach((t, n) => $(`.mine-tabs [data-tab="${n}"]`)?.insertAdjacentHTML('beforeend', `<i class="dot dot-tab" role="img" aria-label="，${esc(t)}"></i>`)); if (dots.size) $('.site-nav [data-nav="collection"] .nav-ico')?.insertAdjacentHTML('beforeend', '<i class="dot dot-nav"></i>');
  }
  const setWho = k => { document.body.dataset.who = k; emit('who', k); };      // 'member' 會員｜'guest' 訪客：只有會員看得到「登出」

  // ── 全站的點擊 ──
  document.addEventListener('click', e => {
    const b = e.target.closest('a,button,[data-close]'); if (!b) return; const d = b.dataset; if (!tst.contains(b)) hit = b;
    if ('close' in d) { e.preventDefault(); const l = layers.find(h => h.el.contains(b)); return l && l.close(); }
    if (d.play) { if (M.on && b.closest('.lp,.lr') && has(d.play)) return multi.toggle(d.play); return play(d.play, { from: $('.cv', b) || b, queue: b.closest('[data-queue]') ? [...b.closest('[data-queue]').querySelectorAll('[data-play]')].map(y => get(y.dataset.play)) : has(d.play) ? null : undefined }); }
    if (d.open) { if (M.on && b.closest('.lp,.lr') && has(d.open)) return multi.toggle(d.open); const x = get(d.open); return has(x) ? go('open/' + x.id) : run('album', x); }
    if (d.listen) { const x = get(d.listen); if (link(x).other) { e.preventDefault(); return run('elsewhere', x); } if (act.listen && run('listen', x, e) === true) return e.preventDefault(); return stop(); }      // 去聽就把試聽停掉，不搶聲音
    if ('stop' in d) return stop(); if ('next' in d) return next(); if ('any' in d) return any({ from: b.querySelector('.px') }); if ('loop' in d) { P.loop = !P.loop; return emit('play', { loop: true }); }
    if (d.act) { e.preventDefault(); return run(d.act, d.arg !== undefined ? get(d.arg) || d.arg : undefined, b); }      // <button data-act="artist" data-arg="編號">
    if (d.nav === 'collection' && !(e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); return go('shelf'); }      // 已經在這一頁了
    const h = b.getAttribute('href'); if (h && h[0] === '#' && h.length > 1) { e.preventDefault(); go(h); }
  });
  // 分享：手機叫系統的分享單，桌機把連結複製起來。data-act="share" data-arg="編號"
  const albumUrl = x => 'https://dipvinyl.tw/?album=' + x.id;      // 代號跟 dip-shop.js 的 albumCode 同一套
  action('share', async x => {
    x = x && x.id ? x : base && get(arg); const url = x ? albumUrl(x) : 'https://dipvinyl.tw/';
    try { if (navigator.share && matchMedia('(hover: none)').matches) return await navigator.share({ title: x ? `${x.artist}《${x.album}》` : '沾記唱片', url }); await navigator.clipboard.writeText(url); toast('連結複製好了。'); } catch (e) { if (e.name !== 'AbortError') toast(`這裡不能自動複製，連結是 ${url.slice(8)}`, { ms: 8000 }); }
  });
  // 選了 Bandcamp、這張沒有直連：列出另外三個。有直連的排前面
  action('elsewhere', x => {
    x = get(x); if (!x) return; const a = Object.keys(APPS).filter(k => k !== S.app).map(k => [k, link(x, k)]).sort((p, q) => q[1].direct - p[1].direct);
    const h = sheet({ title: '在別的平台聽', cls: 'is-else', html: `<p class="lay-note is-top">${APPS[S.app]} 沒有《${esc(cut(x.album, 30))}》的連結，換一個聽：</p><div class="opts">${a.map(([k, l]) => `<a href="${esc(l.href)}" target="_blank" rel="noopener" data-k="${k}"><span>${APPS[k]}</span><small>${l.direct ? '直接開這張' : '用搜尋找這張'}</small>${px('out')}</a>`).join('')}</div>` });
    h.box.addEventListener('click', e => { if (e.target.closest('.opts a')) { stop(); h.close(); } });
    a.forEach(([k]) => api.live.linkUp([x], k).then(n => { const b = n && h.open && $(`a[data-k="${k}"]`, h.box); if (b) b.href = link(x, k).href; }).catch(() => {}));      // 網址晚到的，到了再換上去
  });

  const api = window.SHELF = {
    $, $$, esc, calm, wide, px, on, emit, action, run,
    items, lists, state: S, mem, memo, P, GENRE, TIER, CELL, NAMES, CELLS: Object.keys(NAMES), SRC, APPS, SORT, DEC, APEX,
    get, has, know, pass, count, words, match, hits, nFilter, filtered, clear, loosen, facet, cut, sections, list, decOf, norm, dress, nt, zh, zhDate,
    before, after, add, unadd, collect, said, remove,
    keep, refocus, land, link, goBtn, goAct, setApp, cover, noimg, obi, nth, spines, tone, card, row, sq, tagOf, secLabel, fields, btn, check, input, seg, pick, stars,
    play, stop, ready, time: now, landing: null, multi, dock, toast, sheet, page, layers,
    dot, setWho, albumUrl, slot: k => $(`[data-slot="${k}"]`), locate: null, toTop: null,      // slot 唱片櫃留給別組的位置；locate(x) 回唱片櫃捲到那一張；toTop() 捲回唱片開頭（後兩個在 shelf.js）
    screen, go, back, home, here: () => ({ screen: cur, base, arg }), screens,
    start() {      // 全部的檔載完才開始（index.html 會叫）：先把這台裝置記得的櫃子填好再畫
      Object.assign(S, { app: APPS[mem('app')] ? mem('app') : 'spotify', picked: !!APPS[mem('app')], view: mem('view') === 'list' ? 'list' : 'grid', sort: SORT[mem('sort')] ? mem('sort') : 'new' }); started = true; api.live.open(); route({ fresh: true }); document.body.classList.add('ready');
    },
  };

  // ── 擺好頂欄、分頁 ──
  window.DipNav.mount('collection', 'collection');
  const nb = $('.site-nav [data-hubico="battle"]'); if (nb) { nb.classList.add('is-own'); nb.innerHTML = draw(BATTLE, 1, INK).replace('class="px"', ''); }
  const mh = $('.mine-head'), mt = document.createElement('div'); mt.className = 'mh-t'; mh.prepend(mt); mt.append($('.view-title', mh)); mt.insertAdjacentHTML('beforeend', '<div class="mh-a"></div>');
  mh.insertAdjacentHTML('beforeend', '<button type="button" class="mh-out lnk" data-act="logout"><span>登出</span></button>');
  $('.mine-tabs', mh).innerHTML = TABS.map(([k, n]) => `<a href="#${k}" data-tab="${k}">${n}</a>`).join('');
  const page0 = $('#page'), ft = Object.assign(document.createElement('footer'), { className: 'v-ft', innerHTML: '<span>已經登入，換手機也看得到。</span><button type="button" class="lnk" data-act="logout"><span>登出</span></button>' }); page0.after(ft); document.body.append(tst);
})();

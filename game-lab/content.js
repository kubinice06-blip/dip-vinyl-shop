/* content.js：品味對決 v4 的純資料（SPEC-v4 §2.2、§4；第一波 A1）。
 *
 * 瀏覽器：讀 window.DipLabCards（cards.js 先載入）、window.DipLabPool（cards-pool.js，可沒有）與 window.DipLabBins（bins.js，可沒有），輸出 window.DipLabContent，
 *   並把 window.DipLabCards 換成展開後的整池（C.cards；cardinfo.js、stage.js 呼叫當下才讀它）。
 * Node：require('./cards.js')、try require('./cards-pool.js')、try require('./bins.js')，module.exports = 同一份物件；展開後再 try 套 ./cards-media.json（封面、試聽）。
 *   require('./cards.js') 永遠只有核心 379 張（C.cards 是另一個新物件）；要整池一律讀 require('./content.js').cards。
 * 只有資料，沒有邏輯；engine.js 只讀不改。
 *
 * v4：三相剋＋門檻 N=2（被剋方高 2 星以上剋不動，改比星）、對手暗選（提示＋誠實度，會唬人）、王牌 7 星（一場一次；沒有「不會被剋」，FIXLIST 2）、
 *     六手上限（比聲望條剩幾成，FIXLIST 3；店主 2026-12-22 取消，C.v9.duel.rules.noCap，打到有人聲望歸零）；拿掉脾氣、急了、翻面、B 面。
 *     經濟（FIXLIST 8 台幣行情）：贏了拿錢、箱子買唱片（照稀有度定價）、櫃檯買配件、特價箱。
 * v5 無限試煉（店主 11-12；SPEC 無限試煉 §0）：沒有時間、沒有打烊；一輪 5 位，打到輸為止；錢、包包、配件、王牌整趟帶著走（C.trial）。
 *
 * 第一波（A1）：§2.2.2–§2.2.10 的資料。第二波（B2）：v4 劇本（C.script、C.tonightLines、C.blocking，§2.5.4）、
 *   刪掉 v3 外殼墊片（junk、habits、retorts、v3 劇本、bins[*].ids）；教學步驟（C.tutorial.steps／learned／ui）第二波第 2 階段改。
 *
 * 文案慣例（店主規則）：
 *   - script 的 Beat.text：說話者的台詞包在「」裡（同現行 RPG_BEATS）；旁白第二人稱「你」、不加「」。
 *   - lines.*（舞台泡泡）：不加「」，由 UI 決定怎麼框。
 *   - 不用破折號；櫃檯、硬蕊、發燒配件、唱片資訊；「派對」不出現。
 *   - 每一句都有來源標記：script 的 Beat.tag；lines／shopLines 的標記在 lineTags／shopLineTags（同形狀、平行的表）；
 *     其他字串用自己的 tag 欄位或 xxxTag。
 *     標記值：'原句'＝現行 roguelike.html 一字不改、'店主'＝DECISIONS-v4 裡店主寫／核可的字（逐字比對 tools/owner-lines-v4.json）、
 *     '拍板'＝店主親定（v3）、'新'＝試做版新寫、'新:A'～'新:D'＝取自概念稿（同樣待店主過目）。
 */
(function (root, factory) {
  var node = typeof module === 'object' && module.exports;
  var cards = node ? require('./cards.js') : root.DipLabCards;
  var bins = node ? (function () { try { return require('./bins.js'); } catch (_) { return {}; } })() : root.DipLabBins;
  // 精選新卡（第 B 波 SPEC-B §1.3；cards-pool.js，bake-cards.mjs --pool-only 產生）：沒有＝只有核心 379 張（dev harness 不載；正式頁沒載到 C.poolLoaded false → ui.js 整份唯讀）
  var pool = node ? (function () { try { return require('./cards-pool.js'); } catch (_) { return null; } })() : (root.DipLabPool || null);
  var content = factory(cards || {}, bins || {}, pool);
  // 每次開局現場生成的客人（guests.js；2027-01-01）：把 C.enemies、台詞表包一層，查得到 'g-…' 的編號。沒載到＝照原本那幾位
  var guests = node ? (function () { try { return require('./guests.js'); } catch (_) { return null; } })() : (root.DipLabGuests || null);
  if (guests) guests.install(content); else content.gen.on = false;
  if (node) {
    // Node（sim、tests、tools）：封面／試聽也套上（瀏覽器由 ui.js 在標題畫好後 fetch cards-media.json 再套）
    try { content.attachMedia(require('./cards-media.json')); } catch (_) {}
    module.exports = content;
  } else {
    root.DipLabContent = content;
    root.DipLabCards = content.cards;     // 整池（新物件）；cards.js 的匯出物件不動
  }
})(typeof self !== 'undefined' ? self : this, function (CARDS, BINS, POOL) {
  'use strict';
  var C = {};
  C.version = 'lab-4';
  // 卡池（第 B 波 SPEC-B §1.2／§1.3）：核心 379 張（cards.js；368 張＋2026-12-30 新名盤的 11 張）＋精選新卡（cards-pool.js 展開，pool: true）。C.cards 是新物件（不改 cards.js 的匯出）。
  C.cards = Object.assign({}, CARDS);
  // 卡片 id（第 B 波 SPEC-B §1.1）：一律是主站 catalogId＝(藝人+'|'+專輯).toLowerCase()、斜線換連字號（＝主站 index.html cardIdOf、bake-cards.mjs catalogId、
  //   dip-tune.js idOf、主站唱片櫃 Firestore 文件 id）。含 | 與空白，可能有 ' " & + % 等字元：進網址要 encodeURIComponent、進 CSS 選擇器要 CSS.escape。
  C.catalogId = function (a, b) { return ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim(); };
  // 舊卡片 id（第 B 波之前的 bake slug；舊存檔、舊 ?card= 連結會帶）：藝人-專輯 去重音、小寫、非英數中日文換 -、去頭尾 -、截 60 字（照抄 bake-cards.mjs oldSlug）。
  //   舊 slug 一定沒有 |、catalogId 一定有 | → 一眼分得出新舊，遷移可重入。
  C.oldSlug = function (a, b) {
    return (a + '-' + b).normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').toLowerCase()
      .replace(/[^a-z0-9㐀-鿿぀-ヿ]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  };
  // 舊 id 對照表 { 舊 slug: catalogId }：執行期從核心卡（!c.pool；王牌、頂點試做都算）的藝人／專輯推（不帶檔、0 byte），第一次呼叫才算、之後快取。
  //   核心卡日後改名、推不出原本的舊 slug 時，把 { 舊 slug: catalogId } 手寫補在 legacyExtra。
  //   tools/legacy-ids.json 是 B 波換 id 當下凍結的一份（368 筆）：check-content 比對「推出來的＋legacyExtra」＝它，一筆不同就失敗（防改名讓老存檔遷不過去）。
  //   I-1（11-20 店主挑頂點輔助卡）：換下的 6 張離開遊戲（cards.js 沒有了）→ 舊 slug 照樣對到主站 catalogId（legacyExtra；C.apexRetired＝這幾張，check-content 不要求在 C.cards）；
  //   換上的 6 張是 B 波以後才進核心的卡，沒有舊 slug（C.legacyNone：不推）。
  C.legacyExtra = {
    '陳綺貞-cheer-chen-讓我想一想': '陳綺貞 cheer chen|讓我想一想', '周杰倫-范特西': '周杰倫|范特西', 'kendrick-lamar-to-pimp-a-butterfly': 'kendrick lamar|to pimp a butterfly',
    '羅大佑-之乎者也': '羅大佑|之乎者也', '夾子電動大樂隊-地下人': '夾子電動大樂隊|地下人', 'blue-notes-blue-notes-for-mongezi': 'blue notes|blue notes for mongezi'
  };
  C.apexRetired = ['陳綺貞 cheer chen|讓我想一想', '周杰倫|范特西', 'kendrick lamar|to pimp a butterfly', '羅大佑|之乎者也', '夾子電動大樂隊|地下人', 'blue notes|blue notes for mongezi'];
  C.legacyNone = { 'guru|jazzmatazz, vol. 1': 1, 'slum village|fan-tas-tic, volume 1': 1, "art blakey and the jazz messengers|moanin'": 1,
    '濁水溪公社|台客的復仇': 1, '生活向上委員会|生活向上委員会ニューヨーク支部': 1, 'モア|モア': 1,
    // 三十張名盤（2026-12-30）新進來的十張，加上頂替 Otha Turner 的一般唱片
    'robert johnson|king of the delta blues singers': 1, 'kraftwerk|trans-europe express': 1, 'buena vista social club|buena vista social club': 1,
    '陳達|民族樂手陳達和他的歌': 1, 'fraction|moon blood': 1, 'ukandanz|yetchalal': 1, "charles dodge|earth's magnetic field": 1,
    'pierre henry|variations pour une porte et un soupir': 1, 'death grips|exmilitary': 1, 'jonathan nott|ligeti: atmosphères - lontano': 1,
    'thomas mapfumo & the blacks unlimited|gwindingwi rine shumba': 1,
    // 2027-01-01 吉他手牌單：閃靈《失竊千年》硬蕊更正成 2，換成硬蕊最高的這張（星數同原本 3/3/4）
    "iceage|you're nothing": 1,
    // 2027-01-01 店主挑的開局五張，從精選卡池升進核心的八張（冷門流第 5 張當天重挑成 Jim O'Rourke《Eureka》）；客人牌組讓位、補上同星數的三張
    '甜梅號|金光之鄉': 1, 'eric dolphy|other aspects': 1, 'kenny wheeler|gnu high': 1, '百合花 lilium|萬事美妙': 1, '坂本龍一|b-2 unit': 1,
    'ornette coleman|at the "golden circle" stockholm, volume two': 1, 'don cherry|eternal rhythm': 1, "jim o'rourke|eureka": 1,
    '阿飛西雅|失語的鱷魚社會': 1, 'mississippi fred mcdowell|long way from home': 1, 'sun ra|the heliocentric worlds of sun ra, volume 2': 1 };
  // 一般唱片改當名盤的（Otha Turner 從二手店老闆的牌單改成冷門流的名盤）：舊存檔裡的一律換成同樣星數的那一張，只換一次（ui.js moveIds、存檔的 moved9）
  C.movedIds = { "otha turner & the rising star fife & drum band|everybody hollerin' goat": 'thomas mapfumo & the blacks unlimited|gwindingwi rine shumba' };
  var legacyMap = null;
  C.legacyIds = function () {
    if (legacyMap) return legacyMap;
    var m = {};
    Object.keys(C.cards).forEach(function (id) {
      var c = C.cards[id];
      if (c && !c.pool && !C.legacyNone[id]) m[C.oldSlug(c.artist, c.album)] = C.catalogId(c.artist, c.album);
    });
    for (var k in C.legacyExtra) if (Object.prototype.hasOwnProperty.call(C.legacyExtra, k)) m[k] = C.legacyExtra[k];
    legacyMap = m;
    return m;
  };
  // 精選新卡展開（SPEC-B §1.3）：cards-pool.js（照欄存：art 藝人索引差、alb、year、c、o、h、bin、tune、gen、reg；bake-cards.mjs 檔頭）→ C.cards 每張
  //   { id, artist, album, year, genres, region, c, o, h, tier: null, coverUrl: null, localCover: null, previewUrl: '', tags, pitch: null, tune, bin, pool: true }
  //   tags 照 bake 公式（g:曲風、y:<1980／y:>=2000、r:地區）。pool: true＝不是核心卡（shop.js 填空封面池、check 用；engine 不讀）。
  //   撞到核心的鍵 → throw（bake 的 POOL-DUP-CORE 已擋，雙保險）。再叫一次（R3 備案 boot 晚展開、重試）不會重複：已展開的新卡照原物件留著。
  //   回展開張數；設 C.poolVersion（內容雜湊）、C.poolLoaded（列數＝n）。之後要叫 C.deriveAll(C)（箱子的 all），content.js 載入時自己叫過一次。
  C.poolVersion = null;
  C.poolLoaded = false;
  C.mediaReady = false;
  var poolOrder = [];        // cards-pool.js 的順序 → 卡 id（cards-media.json 同順序）
  var POOL_COLS = ['art', 'alb', 'year', 'c', 'o', 'h', 'bin', 'tune', 'gen', 'reg'];
  C.expandPool = function (pool) {
    if (!pool || !(pool.n > 0) || !POOL_COLS.every(function (k) { return Array.isArray(pool[k]) && pool[k].length === pool.n; })) return 0;
    var A = pool.A || [], K = pool.K || [], T = pool.T || [], G = pool.G || [], R = pool.R || [];
    var order = [], n = 0, ai = 0;
    for (var i = 0; i < pool.n; i++) {
      ai += pool.art[i];
      var artist = A[ai], album = pool.alb[i], id = C.catalogId(artist, album);
      var old = C.cards[id];
      if (old && !old.pool) throw new Error('cards-pool.js：' + id + ' 撞到核心卡（重烘 bake-cards.mjs --pool-only）');
      order.push(id);
      if (old) continue;
      var genres = (pool.gen[i] || []).map(function (k) { return G[k]; }), year = pool.year[i], region = R[pool.reg[i]] || 'xx';
      var tags = genres.map(function (g) { return 'g:' + g; })
        .concat(year < 1980 ? ['y:<1980'] : year >= 2000 ? ['y:>=2000'] : [])
        .concat(region !== 'xx' ? ['r:' + region] : []);
      C.cards[id] = { id: id, artist: artist, album: album, year: year, genres: genres, region: region, c: pool.c[i], o: pool.o[i], h: pool.h[i], tier: null,
        coverUrl: null, localCover: null, previewUrl: '', tags: tags, pitch: null, tune: T[pool.tune[i]] || null, bin: K[pool.bin[i]], pool: true };
      n++;
    }
    poolOrder = order;
    C.poolVersion = pool.v || null;
    C.poolLoaded = true;      // 每一欄都在、長度都＝n（上面驗過；沒過回 0、poolLoaded 留 false）
    return n;
  };
  // 封面／試聽（SPEC-B §1.3；cards-media.json { v, rows:[[封面碼, 試聽碼]] }，順序同 cards-pool.js）：解碼照 bake-cards.mjs coverOf／previewOf。
  //   版本不合（m.v ≠ C.poolVersion：快取到舊檔）或列數不合 → 不套、回 0；否則原地寫進同一張卡物件（不換物件），回套用張數、設 C.mediaReady。
  //   冪等：同一份套兩次結果一樣（重試、兩個請求先後到都不會錯）。
  var CAA = 'https://coverartarchive.org/', PREVIEW_BASE = 'https://audio-ssl.itunes.apple.com/itunes-assets/';
  function coverOf(k) {
    k = String(k || ''); var t = k.charAt(0), r = k.slice(1), i;
    if (t === 'c') return CAA + 'release/' + r + '/front-250';
    if (t === 'g') return CAA + 'release-group/' + r + '/front-250';
    if (t === 'C') { i = r.indexOf('/'); return CAA + 'release/' + r.slice(0, i) + '/' + r.slice(i + 1) + '-250.jpg'; }
    if (t === 'a') return 'https://is' + r.charAt(0) + '-ssl.mzstatic.com/image/thumb/' + r.slice(1) + '/300x300bb.jpg';
    if (t === 's') return 'https://i.scdn.co/image/ab67616d00001e02' + r;
    if (t === 'u') return r;
    return '';
  }
  function previewOf(k) { return !k ? '' : /^https:\/\//.test(k) ? k : PREVIEW_BASE + k; }
  C.attachMedia = function (m) {
    if (!m || !C.poolVersion || m.v !== C.poolVersion || !Array.isArray(m.rows) || m.rows.length !== poolOrder.length) return 0;
    var n = 0;
    for (var i = 0; i < m.rows.length; i++) {
      var c = C.cards[poolOrder[i]], row = m.rows[i] || [];
      if (!c || !c.pool) continue;
      c.coverUrl = coverOf(row[0]) || null;
      c.previewUrl = previewOf(row[1]);
      if (row[2]) c.yt = { id: row[2][0], at: row[2][1] | 0 }; else delete c.yt;   // Apple 沒有對的那一版：放 YouTube（fx.js）
      n++;
    }
    C.mediaReady = true;
    C.aceSongs();
    return n;
  };
  // 名盤的試聽＝名曲那一首（店主 2027-01-01「讓名盤名曲的試聽片段對應到」）：abil 寫了 play 的，卡上的試聽直接換掉，所有畫面都播這一首。封面資料晚到會蓋回去，所以套完再換一次
  C.aceSongs = function () {
    var A = (((C.v9 || {}).ace || {}).abil) || {};
    Object.keys(A).forEach(function (k) { if (A[k].play && C.cards[k]) { C.cards[k].previewUrl = A[k].play; delete C.cards[k].yt; } if (A[k].yt && C.cards[k]) C.cards[k].yt = A[k].yt; });   // yt（店主 2027-01-01「沒有找到試聽片段的 去yt找」）：Apple 沒有的，放 YouTube 那支影片；at＝從第幾秒開始
  };
  if (POOL) C.expandPool(POOL);

  function L(text, tag) { return { _t: text, _g: tag }; }
  function pick(raw, which) {
    if (raw && typeof raw === 'object' && '_t' in raw) return which === 't' ? raw._t : raw._g;
    if (Array.isArray(raw)) return raw.map(function (x) { return pick(x, which); });
    var o = {}; for (var k in raw) o[k] = pick(raw[k], which); return o;
  }

  // ===================================================================
  // 王牌、老闆送的四張（§4.2）、特價箱（§4.3）。每一趟包包開局＝老闆四張（第二趟起種子佔掉幾格）；特價箱挑三張後 7 張；包包不限張數（店主 11-16；engine CFG.bagMax＝Infinity），一趟結束才重置
  // ===================================================================
  C.aces = { hall: "radiohead|ok computer", pearl: "barney wilen|zodiac", heresy: "swans|filth" };
  // 第 D 波（SPEC-D §3.1；預設就換，不跟旗標）：流派名＝經典流／冷門流／硬蕊流（店主 11-16 定的新名稱，原本括號帶著的「殿堂（經典）」拿掉；硬蕊流原本叫異端流，2026-12-30 起跟店主說的、天賦頁一樣）；
  //   一字圖示 aceIcon（比／借／拆：對決頂欄王牌格旁、開局派系卡）。殿堂／流亡／異端只留給頂點卡等級名（apexTierName：唱片櫃頂點卡標、C.apexTrial 的 grade）
  C.aceTitle = { hall: '經典流', pearl: '冷門流', heresy: '硬蕊流' };    // 流派名（{title}；挑王牌面板、解鎖、換王牌那行）
  C.aceIcon = { hall: '比', pearl: '借', heresy: '拆' };
  C.apexTierName = { hall: '殿堂', pearl: '流亡', heresy: '異端' };      // 頂點卡等級名（唱片櫃、卡角的章；原本借用 aceTitle）
  // 新手推薦標（SPEC-D §3.9，§14-1 建議 B）：只在序章第一次挑派時標；冷門「新手推薦」、經典「前期較難」，異端不標（不寫機率、百分比；不跟 ?fac=1）
  C.aceNewbie = { pearl: '新手推薦', hall: '前期較難' };
  C.aceNewbieTag = '新';
  C.aceGloss = { hall: '大家都聽過的專輯', pearl: '沒幾個人聽過', heresy: '難入耳，越前衛越高' };   // 三軸 7 星的白話（挑王牌那行括號、唱盤前三張的小字；店主 11-12）
  C.aceGlossTag = '新';
  C.aceAxis = { hall: 'c', pearl: 'o', heresy: 'h' };                    // 7 星那軸（王牌只能丟這一軸）
  // 序章猜唱片猜中的獎勵（店主 12-10，v7 試玩回饋五）：這一趟開局多 money（跟樂歷「開局錢」一級一樣大；engine guessBonusOf／newRun o.guessRight，只有序章那一趟、只給一次）。
  //   toast＝老闆說「……你眼光真不錯。」（script.prologue O8r，bonus:'guess'）開口那一刻的吐司，{n}＝千分位的錢。money 設 0＝不給、吐司也不出
  //   （店主 12-13，v9 回饋五：原本另外一句「猜中的有賞。」O8g 拿掉，獎金與吐司照舊）
  C.guessBonus = { money: 500, toast: '猜中 +${n}' };
  C.guessBonusTag = '新';
  C.gifts = {
    // 店主 11-13：經典那組要有名一點（原本除了 Bowie 都偏冷門）→ Daft Punk、Miles Davis 第一代經典五重奏《Cookin'》、Brian Eno；Bowie 留著
    // 店主 12-10（v7 試玩回饋二）：「牌除非數值都一樣很高不然主要是看數據最高的」→ 教學每一手都拿那張最高的屬性出（並列最高才可以挑）。
    //   每組＝兩張經典最高＋一張冷門最高＋一張硬蕊最高：殿堂換下 Miles Davis（冷門只有 2）、Brian Eno（硬蕊只有 3），
    //   換上陳建年《大地》（c3 o4 h2）、Ornette Coleman《This Is Our Music》（c3 o2 h4）；流亡換上 Ryoji Ikeda《1000 Fragments》（c3 o4 h4），
    //   傷心欲絕《我愛您》（c3 o4 h3）搬到異端、換下 Magma。換下的三張留在卡池（tools/deck-lists.json keep_pool）。
    //   新的三張同時也在箱子裡（tw／jazz／elec）：engine drawLot 不上包包裡的（dev/v7/ui/BUILD-2.md A 段裁定 A1）
    // 2027-01-01 五張全部換成店主自己在選片單上挑的（第 5 張在下面 assist.gift5）：每一格的星數都照教學那一手要的挑過，舊的照樣在店裡買得到。
    //   經典流 5/2/3、5/1/1、3/4/3、3/3/4；冷門流 3/5/3、5/3/3、4/4/2、3/4/4；硬蕊流 5/3/4、4/4/5、4/3/4、4/4/3
    hall:   ["王菲|浮躁", "daft punk|random access memories", "甜梅號|金光之鄉", "eric dolphy|other aspects"],
    pearl:  ["菊地雅章|end for the beginning", "kenny wheeler|gnu high", "百合花 lilium|萬事美妙", "三上寛・古澤良治郎|職業"],
    heresy: ["坂本龍一|b-2 unit", "裸のラリーズ|the oz tapes", "ornette coleman|at the \"golden circle\" stockholm, volume two", "大象體操 elephant gym|角度"]
  };
  // 特價箱（店主 11-16：「三張特價，星星最高三，加起來不高於五」）：12 張，每張最高星 ≤3、三軸加起來 ≤5（check-content 驗）。
  //   「色」＝engine.bargainLane：峰值那軸，並列時取後面那軸（硬→冷→經）。全卡池符合的 402 張照 topAttr 分只有冷 1、硬 3（經 398），
  //   所以冷、硬兩條用並列的牌補（經 2＝冷 2 的 2/2/1 算冷、經 2＝硬 2 的 2/1/2 算硬；特價箱價籤兩軸都亮）。經／冷／硬各 4 張，
  //   每條第一張是 topAttr 純色（重看教學、對決試玩照 topAttr 找三色）。每輪擺 6 張＝每色 2 張（engine restock：各色洗牌取前兩張、池子扣掉包包裡的）；冷門都 ≤3（教學第 5 手剋不動）
  //   序章那一箱（教學劇本 top:true）＝冷門色 4 張＋經典、硬蕊各 1 張：第 5 手一定有一張「冷門是最高軸」的可以出（店主 12-10）
  //   retired＝換下來的舊特價箱（v4 那 9 張扣掉留下的 2 張）：舊存檔的包包、這一輪的特價箱可能還有 → 照特價算價（priceOf／賣回半價）、不上架、收音機不抽
  C.bargain = {
    label: '特價',
    pool: ["oasis|dig out your soul", "lady gaga|artpop", "arcade fire|everything now", "the strokes|angles",
      "queensrÿche|take cover", "david bowie|never let me down", "megadeth|risk", "kiss|hot in the shade",
      "limp bizkit|gold cobra", "eminem|revival", "daft punk|human after all", "the weeknd|kiss land"],
    retired: ["blur|the great escape", "the velvet underground|squeeze", "stevie wonder|eivets rednow", "the kinks|preservation act 1",
      "metallica|reload", "weezer|van weezer", "ramones|halfway to sanity"]
  };
  C.bargainTag = '新';

  // ===================================================================
  // 頻率（v5 規劃書第六項第二期，店主 11-15「五六全做」）：每張卡的 tune＝主站頻率光譜的八格之一（cards.js 烘焙時從 data/mood/card-moods.json 判格）。
  //   只上色、不進戰鬥規則（engine 的 outcome／星數不准讀 tune）：對決提示籤前的小圓點（客人常聽頻率）、唱片資訊「頻率 ● 暴躁」、客人資訊「常聽 ● 暴躁」、收音機轉頻率。
  //   值照抄主站（check-content 會比對，走鐘只警告）：order＝dip-tune.js ORDER、names＝card-moods.json names、colors＝dip-tune.js CELL_COLOR（店主 10-22 定稿，給深色底設計的：
  //   遊戲白底上淺色格要靠圓點的 1 px 墨框；不另調色票）。遊戲頁不載 dip-tune.js（3D 星圖＋600 KB 資料）。
  //   頻率色跟三軸色撞（暴躁≈經典藍、頹靡≈冷門紫、沸騰≈硬蕊紅）：只用小圓點＋中文名，不染字、不染框。
  // ===================================================================
  C.tunes = {
    label: '頻率',                                       // 唱片資訊那一行「頻率 ● 暴躁」（主站結果頁同一個寫法）
    guest: '常聽',                                       // 客人資訊那一行「常聽 ● 暴躁」
    guestAria: '常聽頻率：{name}',                        // 提示籤前那顆圓點的讀屏字／title
    order: ['calm', 'still', 'languid', 'decay', 'lift', 'crisp', 'boil', 'charge'],
    names: { calm: '放鬆', still: '平靜', languid: '恍惚', decay: '頹靡', lift: '雀躍', crisp: '冷冽', boil: '沸騰', charge: '暴躁' },
    colors: { calm: '#f2cf5b', lift: '#ff9a3c', boil: '#ff4d3a', languid: '#e8578f', still: '#5ee6f0', crisp: '#bfe8ff', charge: '#4f8dff', decay: '#9b6bff' }
  };
  C.tunesTag = '新';
  // 收音機「轉頻率」（第六項第二期；店主 11-15）：兩位客人之間、每輪一次，挑一格頻率，抽一張那格的唱片放進這一輪的特價箱（照原價，不是特價）。{x} 由畫面代入
  C.radio = {
    title: '收音機',
    prompt: '轉一個頻率，抽一張放進這一輪的特價箱。',
    price: '電台播的照原價。',
    got: '特價箱多了一張《{album}》。',
    used: '這一輪轉過了。',
    usedSub: '這一輪轉到{name}：《{album}》',
    empty: '這個頻率沒有唱片了。',
    later: '兩位客人之間才能轉。',
    tag: '電台',                                         // 特價箱那一格的小籤
    toBargain: '去特價箱看看',
    bagged: '已經收進背包了。',                           // 電台那張這一輪買走了（在包包）：取代「去特價箱看看」
    gone: '已經不在特價箱了。'                           // 買走又賣掉了
  };
  C.radioTag = '新';
  // 背景音樂（第 I 波 §4；店主 11-20 第 4 點「平時沒有對戰的時候 播放自己唱片包裡的專輯 隨機輪流放 並且在收音機那邊彈出顯示正在播放的音樂」）：
  //   來客（含攤位）、領獎、說情時，輪流放這一趟包包裡有試聽的唱片（洗牌佇列：每張放過一輪才重洗、剛收的插到最前面；王牌／頂點卡不放）；樂歷 Lv5 起可選「包包＋唱片櫃」。
  //   只顯示卡片欄位（藝人《專輯》），不寫曲名（沒有資料，不編）。數字：popMs＝收音機旁泡泡停多久；popGap＝距離上一次展開多久以上換歌才再展開；
  //   tries＝連試幾首抓不到就停、retryMs 後再試；idleMs＝多久沒點擊就淡出停；fetchMax＝一次造訪輪播最多新抓幾首（之後只重播快取裡的）；resumeMs＝玩家點的那首放完／唱片資訊關掉後多久接回輪播；
  //   fadeIn＝輪播每首淡入；fadeOut＝離開輪播畫面時輪播那首淡出（v6-6；換曲、⏸ 關聲音的 0.8 秒在 fx.js BGM_OUT_MS）；vols＝⏸「音樂音量 小／中／大」
  //   （第 I 波修正）giveUpMs＝輪播抓檔等多久才算抓不到（fx 預設 2.5 秒是給對決動畫的；慢網路 1 MB 要 3 秒上下）；popWait＝第一首、隔 2 分鐘的泡泡等鏡頭停、熟客聊完最多等多久；
  //   popTapWait＝點 ♪ 時歌還在抓最多等多久（聊天中點 ♪ 不等：避開聊天泡泡擺；post 審查）
  //   （第 I 波 post 審查）第二行「藝人《專輯》」放不下：展開 mqDelay 毫秒後往左捲到尾巴，每秒 mqPxS px、最久 mqMaxS 秒（6 秒內捲完、停在尾巴）
  //   （第 I 波第三輪審查）popChatGap＝熟客聊天收掉後自動展開再等多久（下一句、老闆接話常緊接著出來）；popHoldMax＝自動展開為了等人開口（聊天、切磋挑戰者走過來到嗆完、第一次老闆提示）最多多等多久
  C.bgm = {
    popMs: 6000, popGap: 120000, tries: 3, retryMs: 60000, idleMs: 600000, fetchMax: 30, resumeMs: 1500, fadeIn: 1200, fadeOut: 800, vols: [0.3, 0.5, 0.7],
    giveUpMs: 12000, popWait: 8000, popTapWait: 6000, mqDelay: 1100, mqPxS: 40, mqMaxS: 3.2, popChatGap: 600, popHoldMax: 20000,
    ui: {
      np: '正在播放',                                       // 收音機旁泡泡第一行（♪ 正在播放）
      tapPlay: '點我放歌',                                  // 這次造訪還沒點過畫面（瀏覽器還不讓出聲）：收音機旁 ♪ 後面的字；只有這種情況才出字
      icon: '正在播放的歌',                                  // ♪ 小圖示的讀屏字
      bgm: '背景音樂',                                      // ⏸ 選單：背景音樂 開／關
      vol: '音樂音量',                                      // ⏸ 選單：音樂音量 小／中／大
      volNames: ['小', '中', '大'],
      src: '背景音樂放',                                    // ⏸ 選單（樂歷 Lv5 起）：背景音樂放 包包／包包＋唱片櫃
      srcBag: '背包',
      srcBoth: '背包＋唱片櫃',
      note: '每首約 1 MB，行動網路只播已下載的。'          // ⏸ 選單三行下面的說明小字
    }
  };
  C.bgmTag = '新';
  C.bgm.level = true;                                      // 每一首自動調成差不多大聲（店裡、對決、點來聽的都一樣；fx.js roomChain，裁定 389、478）
  // 對決放音樂（店主 2026-12-24「輪播手上的音樂 然後誰勝利就播誰的」、2026-12-26「對決放音樂可以」＝預設開；規則寫在 duel.js「對決音樂」）
  //   fetchMax＝一次造訪在對決裡最多新抓幾首（一首約 1 MB）；到了只放抓過的。關：⏸「背景音樂」，或網址 ?mu=0
  C.duelMusic = { on: true, fetchMax: 120 };

  // ===================================================================
  // v6 試玩捷徑（店主 11-28 試玩用；ui.js tryKit）：只在預覽站（*.pages.dev）或網址帶 ?try=1 出現，正式站看不到。
  //   畫面左上角半透明「試玩」小鈕 → 小面板：一顆鈕直接到一個改過的地方（店主 11-30：店內背景音樂、熟客切磋、市集挖寶攤、王牌獨立一格、老闆第一次來客提示、跳過序章）。{x} 由畫面代入
  //   v6 第 2 段（聲望不補滿＋飲料攤、耐聽第 1 位起；C.repWear）的五顆（sec2），第 1 段那六顆留在最下面（sec1）
  //   v6 第 3 段（王牌＝輔助牌出貨；sec3）：輔助牌直接開打、每張 debuff 一顆、王牌差一點升級／直接 Lv3、開局 5 張、挑王牌
//   v6 第 4 段（sec4）排最上面；順序 sec4 → sec3 → sec2 → sec0（手牌排法）→ sec1
  // ===================================================================
  C.tryKit = {
    ui: {
      // v6 第 4 段（熟客冷知識 C.trivia＋新發燒配件 C.gear2；sec4）排最上面：熟客講冷知識／第一次見面保證／三種來源；新配件一件一顆直接開打（{name}＝配件名、{desc}＝說明、how_<id>＝怎麼觸發）；三件組合；說明框；菁英獎勵
      sec4: '第 4 段：冷知識與新配件',   // relic（試玩面板：新發燒配件）
      tv: '熟客講冷知識',
      tvSub: '叫一位熟客來講一段，點他看下一句',
      tvGo: '{name}進店了，點他看下一句。',
      tvFirst: '第一次見面保證',
      tvFirstSub: '重來第一次點熟客：招呼＋你的名盤',
      tvFirstGo: '小魚第一次見面：招呼＋你名盤的冷知識',
      tvSrc: '冷知識三種來源',
      tvSrcSub: '每按一次換：你背包的／架上的／他帶的',
      tvSrcGo: '這次講{src}，點{name}看下一句。',
      srcBag: '你背包裡的',
      srcShelf: '他翻的那箱裡的',
      srcOwn: '他自己帶來的',
      tvOff: '冷知識關著（網址有 trivia=0）。',
      tvFail: '冷知識載不到，等一下再按。',
      gear: '{name}：直接開打',
      gearSub: '{desc}',
      gearGo: '帶著「{name}」開打：{how}',
      how_monitor: '他第一次唬你那手，扣他 2',
      how_loupe: '直接打達人：開場他 −2',
      how_mat: '台上換成大星，讓他剋不動你',
      how_brush: '直接打達人：他少帶一張',
      how_tube: '第 4 手起唱片都 +1 星',
      how_gauge: '他第一次扣你，品味少算 1',
      how_preamp: '連剋兩手，第二手多扣 1',
      how_rack: '已算贏 4 位：打贏這場上限 +1',
      how_cabinet: '配件補滿三件：剋中多扣 1',   // relic（試玩面板：音響櫃）
      how_diamond: '剋中多扣 2，被剋也多扣 2',
      how_washer: '台上有張聽膩：用它剋中多扣 3',
      combo: '三件組合開打',
      comboSub: '每按一次換：削弱三件／條件三件／混搭',
      comboGo: '{set}：{names}',
      comboA: '削弱三件',
      comboB: '條件三件',
      comboC: '混搭三件',
      box: '配件說明框',   // relic（試玩面板：新發燒配件）
      boxSub: '新配件 11 件：說明、灰字、唱片架進度',   // relic（試玩面板：新發燒配件）
      boxTitle: '新發燒配件',   // relic（試玩面板：新發燒配件）
      rew: '打贏達人挑一件',
      rewSub: '直接打達人，打贏挑配件（有一件新的）',   // relic（試玩面板：新發燒配件）
      rewGo: '打贏這位達人，領獎挑一件（有一件新的）',
      gearOff: '新配件關著（網址有 gear2=0）。',   // relic（試玩面板：新發燒配件）
      gearFail: '湊不出這件要的唱片，換下一位再按。',
      chip: '試玩',
      title: '試玩捷徑',
      close: '收起',
      note: '只在預覽站出現，正式站看不到。',
      sec2: '第 2 段：聲望與耐聽',
      sec1: '第 1 段',
      wear: '耐聽：直接開打',
      wearSub: '台上一張再一次就膩（黃點）、一張聽膩（−1）',
      wearSet: '台上：黃點＝再一次就膩，−1＝聽膩扣一星。',
      wearFail: '這一位湊不出來，換下一位再按。',
      drink: '飲料攤（聲望沒滿）',
      drinkSub: '直接到市集：聲望扣一截、背包有張聽膩',
      drinkGo: '聲望 {hp}/{max}、有張聽膩：點飲料攤看冬瓜茶',
      hp: '聲望沒滿的來客畫面',
      hpSub: '聲望扣 5 點回來客畫面；打贏一般客人回 1',
      hpGo: '聲望 {hp}/{max}：打贏這位回 1，達人、藏家回 3',
      back: '換輪回耐聽',
      backSub: '前三輪換輪每張回 3 格、整輪沒出的回滿',
      backHd: '換輪前 → 換輪後（背包看得到耐聽點）：',
      backLine: '《{album}》{a} → {b}',
      wAlmost: '再一次就膩',
      wWorn: '聽膩 −{n}',
      wLeft: '耐聽 {n}/{max}',
      wFull: '回滿',
      wRest: '（整輪沒出）',
      rules: '規則（新寫法）',
      rulesSub: '聲望、耐聽、上場那幾段照新規則',
      // v6 第 3 段（王牌＝輔助牌出貨，C.assist）：放最上面。db／dbSub 每張 debuff 王牌一顆（{name}＝能力名、{album}、{text}＝能力說明，都照 content 的能力字）
      sec3: '第 3 段：名盤',
      assist: '名盤：直接開打',
      assistSub: '名盤在最右邊那一格，點它就能用',
      assistGo: '名盤《{album}》在最右邊，點它就能用。',
      assistHp: '聲望先扣 3：點最右邊《{album}》回聲望。',
      db: '{name}：直接開打',
      dbSub: '《{album}》{text}',
      dbGo: '名盤換成《{album}》{name}：點最右邊就能用。',
      aceAsFail: '換不上這張名盤，回標題再按一次。',
      aceNear: '名盤差一點升級',
      aceNearSub: '立功差 1 次：這場用名盤、打贏就升級',
      aceNearGo: '立功 {xp}／{next}：這場用名盤、打贏就升 Lv{n}。',
      aceMax: '名盤直接 Lv3',
      aceMaxSub: '立功補滿到最高級，直接開打看角標',
      aceLvMax: '這張名盤已經是最高級，直接開打。',
      gift5: '開局 5 張',
      gift5Sub: '放棄這一趟、開新的一趟，直接打第 1 位',
      gift5Go: '老闆送 {n} 張（第 {n} 張《{album}》）＋右邊名盤。',
      acePick: '挑名盤（兩張挑一張）',
      acePickSub: '老闆那句＋挑名盤面板；打過第 1 位＝開新的一趟',
      aceOff: '名盤現在照舊是 7 星（網址有 apex=0）。',
      sec0: '剛改的：唱片排法',
      hands: '台上張數（多拿幾張）',
      handsSub: '每按一次 6→7→5 張，直接開打看排法',
      handsGo: '這一趟台上 {n} 張：多就擠、少就鬆，名盤不動',
      handsLu: '第 4 輪起只上場五張，回前三輪再按',
      skip: '跳過序章',
      skipSub: '當作序章打完、回到標題，按推門就開一趟',
      skipOk: '序章跳過了，按推門開一趟。',
      skipDone: '序章早就打完了。',
      dig: '市集挖寶攤',
      digSub: '直接進挖寶攤：三張蓋著挑一張',
      digFail: '這一趟跳不到市集。',
      spar: '熟客找你切磋',
      sparSub: '直接進店叫一位熟客；點他聊天才有切磋',
      sparWhere: '先到來客畫面（客人等你開打時）再按。',
      sparOff: '店裡的人流關著，叫不來。',
      sparBusy: '這一位剛切磋過，換下一位客人再叫。',
      sparCome: '{name}進店了，點他聊天才會問你要不要切磋。',
      bgm: '店內背景音樂',
      bgmSub: '直接進店放背包裡的唱片，下面看有沒有在響',
      duel: '名盤獨立一格',
      duelSub: '直接開打這一位，看唱片排法',
      hint: '老闆第一次來客提示',
      hintSub: '重新看一次；點泡泡換句、點別處就收',
      bgmOn: '在響',
      bgmOff: '沒在響：{why}',
      whyZone: '這個畫面不放背景音樂',
      whyOff: '背景音樂關著（⏸ 可以打開）',
      whySound: '聲音關著',
      whyLocked: '瀏覽器還不讓出聲，點一下畫面',
      whyLoad: '歌還在載入',
      whyNone: '背包裡沒有能放的歌',
      bgmNow: '放的是：{album}',
      bgmNone: '放的是：（沒有）',
      bgmVol: '音量：{name}（{v}），現在 {g}'
    }
  };
  C.tryKitTag = '新';

  // ===================================================================
  // 誠實度（D §5：照實出的機率 q）與出招難度（原版 aiPlan 的係數，roguelike.html:3650-3660，拿掉相生與氣勢）
  //   誠實度只在引擎裡用，畫面上不寫任何誠實度的字（店主 2026-11-08 06:05「不用寫什麼提示大多可信 看了很煩」，FIXLIST 6）；
  //   玩家從結果句「他唬你！」自己體會。
  // ===================================================================
  C.honesty = {
    honest:    { q: 1 },     // 序章男子
    sometimes: { q: 0.8 },   // 一般客人
    often:     { q: 0.75 },  // 菁英（R1：原 .7）
    veteran:   { q: 0.75 }   // 傳說藏家（R1：原 .6；藏家聲望 ≥22 時 .6 單場掉到 44%，過不了 S7 下限 45%）
  };
  C.planners = {
    easy:   { w: 0.45, nz: 2.4, mercy: false },   // 原版 easy：星×0.45＋U(0,2.4)，不鈍化（mercy＝出招變鈍；放水唬人 trial.curve.mercyFeint 三種都吃，主線 11-16）
    normal: { w: 0.6,  nz: 1.4, mercy: true },    // 原版 normal：星×0.6＋U(0,1.4)
    hard:   { w: 0.7,  nz: 0.8, mercy: true }     // 原版 hard：星×0.7＋U(0,0.8)
  };
  // 出招難度跟著位數走（無限試煉曲線 V3，C.trial.curve.planner：第 1–2 位 easy、3–4 normal、5 起 hard＝原版 enemyForDepth）；
  //   C.honesty 只剩序章男子與直接開打的對決在用（無限試煉的說真話機率照位數，C.trial.curve.q）。一晚版的 C.plannerByDepth 拿掉了

  // ===================================================================
  // 發燒配件（9 件；全部被動、自動生效、最多帶 3 件；照 v3 帶到下一晚）
  //   desc＝說明（點圖示時看）；note＝生效那手結果行補的一句（engine 的 clash.notes[].text）
  //   價錢：一律 C.economy.relicPrice（$3,000 一件，FIXLIST 8）；序章／獎勵拿到的只用來算賣回（半價）。要個別定價再在這裡加 price
  //   boost＝出那色時 +1 星（engine outcome；王牌不加）；v4:false＝v4 哪裡都拿不到（engine newRun 濾掉）
  //   icon＝ui.js LAB_ICONS（roguelike.html PIX_ICONS_LV）的鍵；heavy180／numbered／matrix 由 B2 加進 LAB_ICONS
  //   序章收尾三選一：防塵套／黑膠唱針／唱片清潔液；菁英、藏家打贏：他丟過的唱片挑一張，或改拿 rewards.relicPool 裡的一件；櫃檯只賣三件加成
  // ===================================================================
  C.relics = {
    dustcover: { id: 'dustcover', name: '防塵套',     icon: 'dustcover', desc: '每場第一次被剋少扣 1。', note: '防塵套：少扣 1',      tag: '新' },
    stylus:    { id: 'stylus',    name: '黑膠唱針',   icon: 'stylus',    desc: '硬蕊剋中，多扣 1。',       note: '黑膠唱針：多扣 1',    tag: '新' },
    cleaner:   { id: 'cleaner',   name: '唱片清潔液', icon: 'cleaner',   desc: '同屬性同星，扣他 1。',   note: '清潔液：他 −1',       tag: '新' },   // v12 M19：原名「洗碟水」（台灣講唱片清潔液）
    obi:       { id: 'obi',       name: '原版側標',   icon: 'obi',       desc: '經典剋中多扣 1。',       note: '原版側標：多扣 1',    tag: '新' },
    testpress: { id: 'testpress', name: '神秘見本盤', icon: 'testpress', desc: '冷門剋中多扣 1。',       note: '神秘見本盤：多扣 1',  tag: '新' },
    // 〔補〕⚠規則：v3 效果靠名牌脾氣，v4 已無脾氣；新效果（第一手他不唬人）等店主決定，預設哪裡都拿不到（SPEC-v4 §2.2.6、§5.7 #7）
    headphone: { id: 'headphone', name: '監聽耳機',   icon: 'headphone', desc: '每場第一手他不唬人。',   note: '監聽耳機：他照實出',  v4: false, tag: '新' },
    boost_c:   { id: 'boost_c',   name: '180g 重量盤', icon: 'heavy180', desc: '經典出招時 +1 星。',     note: '重量盤：+1 星',       boost: 'c', tag: '新' },
    boost_o:   { id: 'boost_o',   name: '絕版編號標', icon: 'numbered',  desc: '冷門出招時 +1 星。',     note: '絕版編號標：+1 星',   boost: 'o', tag: '新' },
    boost_h:   { id: 'boost_h',   name: '內圈刻字',   icon: 'matrix',    desc: '硬蕊出招時 +1 星。',     note: '內圈刻字：+1 星',     boost: 'h', tag: '新' },
    // 第 I 波 I-2（SPEC-I §5.2-3）：替補格（type slot：對決裡沒有效果，engine benchN 多一格）。只在上場制開著的一趟出現在器材行／老闆的倉庫（engine wcRelics）；
    //   序章、菁英／藏家獎勵、櫃檯都不給（rewards.relicPool、relicShop.pool 不放）。上場制關著＝哪裡都拿不到（逐字現況）
    sleeve:    { id: 'sleeve',    name: '唱片袋側袋', icon: 'sleeve',    desc: '多一張替補，聽膩時頂上。', note: '側袋：替補頂上',      type: 'slot', tag: '新' }
  };
  // v18（店主 2026-12-27「配件都是以輔助功能為主，所以沒有存在可以使用他的時機」）：六件新的，全部自動生效。v18: 1＝只有 v18 的一趟才會出現（engine gear18）；誰不再出現看 C.v18.gear.off
  //   fx：eqStar 背包裡最多的那一派 +n 星　mixHit 上一手剋中、這一手換一派又剋中多扣 n　puck 同一派連出，第二張起 +n 星　arm 每場第一手不會變舊　capIn 被剋一次最多扣 n　standStar 帶標籤的 +n 星
  Object.assign(C.relics, {
    eq:    { id: 'eq',    name: '等化器',   icon: 'eq',    desc: '你帶最多的那一派，+1 星。', note: '等化器：+1 星',   v18: 1, fx: { eqStar: 1 }, tag: '新' },
    mixer: { id: 'mixer', name: '混音器',   icon: 'mixer', desc: '換一派接著剋中，多扣 3。',   note: '混音器：多扣 3',  v18: 1, fx: { mixHit: 3 }, tag: '新' },
    puck:  { id: 'puck',  name: '唱片鎮',   icon: 'puck',  desc: '連出同一派，第二張 +2 星。', note: '唱片鎮：+2 星',   v18: 1, fx: { puck: 2 }, tag: '新' },
    arm:   { id: 'arm',   name: '自動回臂', icon: 'arm',   desc: '每場出的第一張不會變舊。',   note: '自動回臂：沒變舊', v18: 1, fx: { arm: 1 }, tag: '新' },
    damp:  { id: 'damp',  name: '避震墊',   icon: 'damp',  desc: '被剋一次，最多扣 5。',       note: '避震墊：最多扣 5', v18: 1, fx: { capIn: 5 }, tag: '新' },
    stand: { id: 'stand', name: '展示架',   icon: 'stand', desc: '有標籤的唱片都 +1 星。',     note: '展示架：+1 星',   v18: 1, fx: { standStar: 1 }, tag: '新' }
  });
  C.relicMax = 3;
  C.rewards = {
    prologueRelics: ['dustcover', 'stylus', 'cleaner'],
    relicPool: ['obi', 'testpress', 'stylus', 'dustcover', 'cleaner']
  };
  C.relicShop = { pool: ['boost_c', 'boost_o', 'boost_h'] };     // 櫃檯只賣三件屬性加成（D §6）
  // v6 第 4 段 gear2：新發燒配件 11 件（店主 11-28 第 5 條「參考其他 roguelike 或卡牌遊戲」、12-01「朝 debuff 想」；設計與量測 scratchpad v6/s4/design.md B 節）。
  //   g2＝類別：'debuff' 削弱對手（6 件）／'cond' 條件／'grow' 成長／'cost' 有代價；fx＝engine 的效果鍵（engine 檔頭 Gear2；check-content gear2Problems 擋鍵名與範圍）：
  //     bluffHit n＝他第一次唬人扣他 n（一場一次）　eHp −n＝開打他的聲望 −n（最低 1）　blockHit n＝他剋不動你扣他 n　cut n＋cutMode 'rand'＝他牌堆隨機少 n 張（不拿王牌）
  //     atkFirst n＝每場他第一次扣你，他的品味少算 n　cls＝只對哪類客人（normal／elite／boss）　combo n＝連剋兩手第二手多扣 n　rack 位／max＝每打贏幾位聲望上限 +1（最多 max）
  //     fullHit n／need＝配件帶滿 need 件剋中多扣 n　hit n＝剋中多扣 n　hurt n＝被剋多扣 n（結果句 note2）　wornHit n＝聽膩的那張剋中多扣 n
  //   量過不出貨（碰王牌、封色、他的星數、給情報）見 design.md B-4「試過、不收的」。價錢照 C.economy.relicPrice（不個別定價）
  Object.assign(C.relics, {
    monitor: { id: 'monitor', name: '監聽喇叭',     icon: 'monitor', desc: '他第一次唬人，扣他 2。',   note: '監聽喇叭：拆穿 −2', g2: 'debuff', fx: { bluffHit: 2 }, tag: '新' },
    loupe:   { id: 'loupe',   name: '品相放大鏡',   icon: 'loupe',   desc: '達人、藏家開場聲望 −2。', note: '放大鏡：他 −2',     g2: 'debuff', fx: { eHp: -2, cls: ['elite', 'boss'] }, tag: '新' },
    mat:     { id: 'mat',     name: '軟木唱盤墊',   icon: 'mat',     desc: '他剋不動你時，扣他 2。',   note: '唱盤墊：他 −2',     g2: 'debuff', fx: { blockHit: 2 }, tag: '新' },
    brush:   { id: 'brush',   name: '碳纖維刷',     icon: 'brush',   desc: '達人、藏家少帶一張。', note: '碳纖維刷：他 −1 張', g2: 'debuff', fx: { cut: 1, cutMode: 'rand', cls: ['elite', 'boss'] }, tag: '新' },
    tube:    { id: 'tube',    name: '真空管擴大機', icon: 'tube',    desc: '開打時，他的聲望 −1。',   note: '真空管：他 −1',     g2: 'debuff', fx: { eHp: -1 }, tag: '新' },
    gauge:   { id: 'gauge',   name: '針壓計',       icon: 'gauge',   desc: '他第一次扣你，品味少 1。', note: '針壓計：少扣 1',   g2: 'debuff', fx: { atkFirst: 1 }, tag: '新' },
    preamp:  { id: 'preamp',  name: '唱頭放大器',   icon: 'preamp',  desc: '連剋兩手，第二手多扣 1。', note: '放大器：多扣 1',    g2: 'cond', fx: { combo: 1 }, tag: '新' },
    rack:    { id: 'rack',    name: '唱片架',       icon: 'rack',    desc: '每打贏 5 位，聲望上限 +1。', note: '唱片架：上限 +1', g2: 'grow', fx: { rack: 5, max: 3 }, tag: '新' },
    cabinet: { id: 'cabinet', name: '音響櫃',       icon: 'cabinet', desc: '配件帶滿三件，剋中多扣 1。', note: '音響櫃：多扣 1',  g2: 'cond', fx: { fullHit: 1, need: 3 }, tag: '新' },   // relic 音響櫃：數的是配件格（側袋不算）
    diamond: { id: 'diamond', name: '鑽石唱針',     icon: 'diamond', desc: '剋中多扣 2，被剋多扣 2。', note: '鑽石唱針：多扣 2',  note2: '鑽石唱針：被剋多 2', g2: 'cost', fx: { hit: 2, hurt: 2 }, tag: '新' },
    washer:  { id: 'washer',  name: '超音波洗碟機', icon: 'washer',  desc: '聽膩的唱片剋中，多扣 3。', note: '洗碟機：多扣 3',    g2: 'cond', fx: { wornHit: 3 }, tag: '新' }
  });
  // C.gear2：on＝退回開關（false＝新配件哪裡都拿不到、身上的不生效、沒有 rewardTwo＝跟 0907a571a 逐字，sim n60 JSON 驗）。
  //   reward＝菁英／藏家獎勵池多的（只放削弱類）；gear＝攤位（器材行、老闆的倉庫、市集器材、轉蛋）多的；序章三選一、櫃檯照舊不動
  //   rewardTwo＝菁英／藏家獎勵框抽到的都是舊配件時，再用雜湊補一件新的（不取 run.rng；樂歷 Lv10 三選一＝第三件換成新的）
  //   pref＝自動遊玩（sim、策略）挑配件的分數（舊配件：顏色配件＝包包那色 4 星以上張數、防塵套 3、清潔液 1）
  //   ui＝畫面字（{n}{k}{max} 由畫面代入；gear2Tag）：hpCut 開場扣他聲望的浮字、rackUp 領獎那行、rackLeft 說明框進度、tagDebuff／tagCost 說明框灰字、tip 第一次拿到削弱類的老闆小提示、
  //     stampBluff 監聽喇叭拆穿那手他封面上的紅章
  C.gear2 = { on: true, rewardTwo: true,
    reward: ['monitor', 'loupe', 'mat', 'brush', 'tube', 'gauge'],
    gear: ['preamp', 'rack', 'cabinet', 'diamond', 'washer', 'monitor', 'loupe', 'mat', 'brush', 'tube', 'gauge'],
    pref: { monitor: 3, loupe: 3, tube: 3, gauge: 2, brush: 2, mat: 1, rack: 3, cabinet: 2, diamond: 2, preamp: 1, washer: 1 },
    ui: { hpCut: '他的聲望 −{n}', rackUp: '唱片架：聲望上限 +1', rackLeft: '再贏 {n} 位（已加 {k}／{max}）', rackMax: '已加滿（{k}／{max}）', tagDebuff: '削弱對手', tagCost: '有代價', tip: '這件開打就整他，不用按。', stampBluff: '唬' } };
  C.gear2Tag = '新';

  // ===================================================================
  // 經濟（台幣行情，FIXLIST 8＋X／Y 契約；整趟無限試煉帶著走，輸了開新一趟才歸零）。畫面一律寫千分位（$1,200；engine.moneyText）
  //   唱片照稀有度定價（engine.rarity：score＝經典＋硬蕊＋(冷門=5 ? 1 : 0)；≤5 普通、6 稀有、7 獨特、8 史詩、≥9 傳奇；頂點卡＝頂點）
  //   箱子／新進／店長推薦只上普通～獨特（$800–1,200）；門口牆最靠門那格 FEATURE 只上史詩 $3,000／傳奇 $4,000；頂點 $8,000 先備好、v4 不上架（王牌是老闆送的）
  //   特價箱每張照最高星 $100／200／300（序章挑三張照舊免費）；櫃檯配件一件 $3,000；賣回一律半價
  //   start／win＝sim.mjs --n 3000 校準（dev/notes-X.md、dev/sim-v4.json）；其他是店主定的價，不拿來校準
  //   win.boss：打贏藏家不再打烊，給菁英的 1.5 倍（主線裁定 3，真人試玩再調）
  // ===================================================================
  C.economy = {
    start: 1000,                                                  // 開局的錢（校準）
    win:   { prologue: 0, normal: 1500, elite: 2500, boss: 3750 },   // 贏一位客人拿多少（校準；序章 0、藏家＝菁英 ×1.5）
    price: { common: 800, rare: 1000, uncommon: 1200, epic: 3000, legendary: 4000, apex: 8000 },
    bargain: { 1: 100, 2: 200, 3: 300 },                          // 特價箱每張，照那張最高星
    relicPrice: 3000,                                             // 櫃檯配件一件
    sellRate: 0.5,                                                // 半價賣回
    stock: [4, 6], featureStock: [2, 3], relicStock: [2, 3]       // 每區 4–6 張（FEATURE 2–3 張）、櫃檯 2–3 件
  };
  C.rarityZh = { common: '普通', rare: '稀有', uncommon: '獨特', epic: '史詩', legendary: '傳奇', apex: '頂點' };   // CARD_GAME_DESIGN §5 的名字
  C.rarityTag = '店主';
  // 店裡的箱子（bins.js，由 tools/bake-cards.mjs 產生；沒有 bins.js 時是空的）。
  //   X／Y 契約：每個 key { key, label, zh, pool, front }：jazz tw rock elec soul hiphop citypop classical world folk indierock indiepop blues new feature picks（v5 店面改版：pop → citypop、加 indierock／indiepop）
  //   一檔貨（第 B 波 SPEC-B §3）：每輪（打完藏家）抽一檔，第 1 檔從 pool（策展池，bins.js）、第 2 檔起從 all（全卡池：每張卡的 bin＝k，
  //   核心卡的 bin 來自 bake、精選新卡來自 cards-pool.js；C.deriveAll 推）；每位客人從這一檔輪流上架。front＝畫在道具上的封面（Y，固定門面、不跟貨走）；名牌英文 label、點了看 zh
  C.bins = {};
  (function () {
    var B = (BINS && BINS.shops && BINS.shops.dip) || (BINS && BINS.bins) || {};
    Object.keys(B).forEach(function (k) {
      var b = B[k], o = {};
      if (!b || typeof b !== 'object' || !Array.isArray(b.pool)) return;
      for (var x in b) o[x] = b[x];
      C.bins[k] = o;
    });
  })();
  // 每箱的全卡池 all（SPEC-B §1.5【定稿 E1】）：content.bins 每箱 all＝content.cards 裡 bin＝k 的卡 id（排序）。
  //   content.js 載入時叫一次；sim --data 換掉 C.cards／C.bins 之後、engine.test 的假箱子也要叫（假卡沒有 bin → all 空 → engine 退回 pool）。
  C.deriveAll = function (content) {
    content = content || C;
    var by = {}, cs = content.cards || {}, bs = content.bins || {};
    Object.keys(cs).forEach(function (id) { var b = cs[id] && cs[id].bin; if (b) (by[b] = by[b] || []).push(id); });
    Object.keys(bs).forEach(function (k) { if (bs[k] && typeof bs[k] === 'object') bs[k].all = (by[k] || []).slice().sort(); });
    return content;
  };
  C.deriveAll(C);
  // 一檔貨的數字（SPEC-B §3.2；engine 有同名預設 LOT，沒給時用）：一檔 size 張＝每箱底 floor＋照全卡池各箱張數比例（最大餘數法）、FEATURE feature 張；
  //   每位客人架上每箱 show 張（FEATURE featureShow）；firstCurated＝第 1 檔從策展池；想要清單每張每檔擲 wantP、一檔最多 wantMax 張（§5）。
  //   on: false＝回到每輪補貨（economy.stock／featureStock、從 pool 抽；sim 對照與緊急關閉用）
  C.lot = { on: true, size: 100, floor: 5, feature: 6, show: 3, featureShow: 2, firstCurated: true, wantP: 0.35, wantMax: 3 };

  // ===================================================================
  // v6 第 2 段：聲望不補滿＋飲料攤補別的＋耐聽從第一場（店主 11-28 試玩回饋第 8 條「聲望每一場都會補滿 那飲料攤的意義不大 所以讓聲望每一場都不會補滿
  //   但又不會因此而難度太高 或是飲料攤補別的？」、第 1 條「耐聽度怎麼沒有做？」＋追加「耐聽第一場開始就要有了」）。設計與量測：scratchpad v6/s2/design.md、build.md。
  //   總開關 C.repWear.on：true＝下面六件一起上；false＝HEAD 1b5374085 逐字（緊急退回只改這一個；engine 讀不到下面的鍵＝照舊）。六件寫在各自的地方（RW ? 新 : 舊）：
  //     ① 開局聲望 12→14（C.trial.youHp）　② 打贏一般客人回 1、菁英／傳說藏家照舊回 3（C.trial.healNormal）
  //     ③ 每個市集都有飲料攤（C.waveC.stall.fair.always：佔一格、不進權重抽）
  //     ④ 冬瓜茶 +2→+7、順便讓最膩那張唱片耐聽回滿（tea.wash）、喝完同一個時段還能再點一杯熱美式／高粱（tea.plus）
  //     ⑤ 耐聽從每一趟第 1 位起（C.wear.start／startFirstRun；上場制照舊第 16 位〔第 4 輪〕起，不提前）
  //     ⑥ 前三輪（整包上場、還沒有板凳）換輪時每張回 3 格、聽膩會退層（C.wear.backPre、backAll）；一整輪沒出過的回滿；第 4 輪起照舊（上場的不回、坐板凳一輪回滿）
  //   為什麼：HEAD 前兩輪每場只掉 1.7–2.1、打贏回 3 有一半以上溢出 → 會讀的第 2–5 位 72%、第 6–10 位 61% 的場開打是滿的（＝店主說的「每一場都補滿」）。
  //     單純少回（回 2）前期只少 10 點、後期每場少回 1＝會讀的到第 50 位 −8.6 點 → 把回復從「每場」搬到「每輪的飲料攤」：一般客人回 1 讓第 2–4 位不會補滿、
  //     菁英藏家回 3 保住每輪第 5 位（新手 L1）、開局 14 補新手第 1–3 位；冬瓜茶固定 +7（中段≈上限三成、後段比較少；照比例回的話後段太好過）。
  //     耐聽第 1 位起但前三輪沒有板凳 → 換輪回 3 格＋冬瓜茶洗最膩那張（「飲料攤補別的」）；上場制提前到第 1 輪量過新手前期大幅變簡單（到第 10 位 +6.9）、M3 3.27 → 不提前。
  //   量測（sim n4000 --mode runs --flows smart --hpx、同一批客人 seedKey sim5-i，對 HEAD；design.md 段落 14、build.md 定案重量）：
  //     §9a 會讀的到第 50 位 18.1 對 17.4%（+0.70）、§9b 一般玩家中位 29 對 30（−1）、§9c 新手第 1–3 位死 −0.78、§9d 新手到第 10 位 −0.67、W5 0.91／0.976、
  //     試煉第 4／8 階到第 21 位 −3.4／−8.2（變難，沒變簡單）；L1 新手第 4、5 位 −1.8／−1.1（五位合起來≈0）、M3 每輪用掉 2.96（HEAD 2.86；飲料攤變必經站）。
  //     開打時滿（會讀的第 2–5／6–10 位）72→51%、61→53%；飲料攤被去 74→91%、冬瓜茶每趟 1.6→5.2 杯、每杯實回 2→5.2、96% 的杯有洗到唱片；第一次聽膩中位第 19→第 5 位。
  //   試過約 40 組（design.md 段落 12 一組一行）；退回量法同上把 on 改 false 重跑（＝HEAD 位元相同）。
  // ===================================================================
  C.repWear = { on: true };
  var RW = !!C.repWear.on;

  // ===================================================================
  // 無限試煉（店主 11-12 拍板；SPEC 無限試煉 §0，engine.js trialCfg 讀這份，沒寫的欄位用 engine TRIAL 預設）
  //   序章打完＝第 1 位；一輪 5 位：一般 3、第 4 位菁英、第 5 位傳說藏家；打完藏家接下一輪新面孔；打到輸為止。
  //   你 12 聲望、帶到下一場、打贏回 3（不超過上限；v6 第 2 段 C.repWear：開局 14、打贏一般客人回 1）；客人 12、藏家 14。老闆說情一趟 1 次（v171）；架上唱片每位客人換一批（一檔貨，C.lot）、配件與特價箱每輪補一次。
  //   局內升級：贏一般 +2 經驗、菁英 +3、藏家 +4；升下一級要「目前等級＋3」；每升一級聲望上限 +1（現有聲望也 +1），再三選一（picks）。
  //   中繼點：打贏第 10、20、30、50、75、100 位，之後每 50 位（票之後再做）。
  //   curve＝難度曲線 V3（../curve/curves.cjs；照店主舊版 roguelike enemyForDepth 的形狀，第 6 位之後客人品味每 5 位 +1）＋11-16 前期加難（只動第 1–4 位）。改難度只改這裡；
  //   tiers＝之後的難度階梯（像 Monster Train 的 Covenant）：第 k 階＝tiers[k−1]，是 curve／guestHp… 的部分覆寫，例 { curve: { atk: { add: 1 } } }
  // ===================================================================
  C.trial = {
    classes: ['normal', 'normal', 'normal', 'elite', 'boss'],
    retry: 1, retryRun: true,                       // 老闆說情一趟 1 次（同一位、同一副牌、聲望回到開打前；店主 2026-12-28「留第二個也是一趟限一次」：原本每輪補 1 次）
    // 開局聲望（升級會加；＝engine CFG.playerHp）；打贏回 heal（菁英、傳說藏家）、healNormal（一般客人；沒給＝heal）。v6 第 2 段（C.repWear）：12→14、一般客人 3→1
    youHp: RW ? 14 : 12, heal: 3, healNormal: RW ? 1 : null,
    guestHp: { normal: 12, elite: 12, boss: 14 },
    // 客人補償（[[第幾位起, +n], …]，可多段、照位數遞增；[]＝關）。第 C 波（SPEC-C §5.5）：第 31 位起一般／菁英 12→13、藏家 14→15。
    //   第 D 波 V3（SPEC-D §4.3，預設就上）：第 51 位起每 5 位再 +1（一般客人第 50 位 13、第 100 位 23、第 150 位 33；藏家 +2）。
    //   產生法＝[[31,1]].concat(range(51, 301, 5).map(p => [p, 1]))；新帳號到第 50 位逐字不變。理由：樂歷戰力天賦（SPEC-D §13-1）
    guestHpSteps: [[31, 1], [51, 1], [56, 1], [61, 1], [66, 1], [71, 1], [76, 1], [81, 1], [86, 1], [91, 1], [96, 1], [101, 1], [106, 1],
      [111, 1], [116, 1], [121, 1], [126, 1], [131, 1], [136, 1], [141, 1], [146, 1], [151, 1], [156, 1], [161, 1], [166, 1], [171, 1],
      [176, 1], [181, 1], [186, 1], [191, 1], [196, 1], [201, 1], [206, 1], [211, 1], [216, 1], [221, 1], [226, 1], [231, 1], [236, 1],
      [241, 1], [246, 1], [251, 1], [256, 1], [261, 1], [266, 1], [271, 1], [276, 1], [281, 1], [286, 1], [291, 1], [296, 1]],
    xp: { normal: 2, elite: 3, boss: 4 }, levelNeed: 3, levelHp: 1,
    // 第 I 波 I-0（SPEC-I §7.2；店主 11-20「第一輪就要讓玩家升級 局內升級也是」）：Lv1→2 只要 firstNeed 經驗＝打贏第 1 位就升（之後照舊 等級＋levelNeed）；
    //   全贏 Lv2 第 1 位、Lv3 第 4 位、Lv4 第 5 位（第一輪升 3 次；原本第 2、4、6 位）。抵銷：第一級不自動加聲望上限（firstHp 0；之後每級 +levelHp、三選一的 +2 照舊）。
    //   q.easy 不動（守 11-16「前期保留放水」）；SPEC-I 附錄 Z5（n 2000）：新手第 1–3 位死 14.4→14.5%、會讀的到第 50 位 19.1→18.6%。engine xpNeed／levelHpAt
    firstNeed: 2, firstHp: 0,
    picks: { atk: 1, def: 1, hp: 2 },               // 三選一：品味 +1、底氣 +1、聲望上限 +2（現有聲望也 +2）
    checkpoints: [10, 20, 30, 50, 75, 100], checkpointEvery: 50,
    curve: {
      // 前期加難（店主 11-16「前期太簡單了，沒有挑戰性」）：只動第 1–4 位，第 5 位起跟 V3 逐位一樣。
      //   原本第 1–2 位說真話 1（永遠不唬）、品味第 4 位、底氣第 5 位才有，照提示剋就送分；現在第 1 位就會唬人（品味、底氣仍 0，要讀出唬人才贏得穩）、
      //   第 2 位品味 1、第 3–4 位品味 2 底氣 1、唬人 25%（有放水）。sim smart：新手第 1–3 位死 1.5%→約 9%、會讀的約 1%（T1／T1b）
      //   第 A 波合併（11-16）：客人第 1 位起照主屬性組牌＋easy 也吃放水唬人，n 2000 掉到 6.8%（T1 下限 8%）→ q.easy 0.8→0.75＝第 1–4 位都 0.75（n 1000／2000／4000：10.4／8.6／9.4%）
      planner: { easyTo: 2, normalTo: 4 },          // 出招難度：第 1–2 位 easy（出招不鈍化）、第 3–4 位 normal、第 5 位起 hard（C.planners）
      // 說真話機率 q：easy 0.75、normal 0.72、hard 1−min(0.40, 0.25＋0.05×max(0, 位−5))（第 5 位 0.75、6 位 0.70、7 位 0.65、第 8 位起封底 0.60）
      //   11-17 店主「讀牌太簡單、舊版難度剛好」（scratchpad v5/harder/DESIGN.md §2.2）：原本 normal 0.75、hard 0.82→0.45（第 13 位起）。
      //   難度改由「客人讀你」「兩種唬人」「提示分級」（下面 read、hintMix）撐，q 只微調：前 10 位每手都可能被唬，後段不再靠「十手有六手唬你」
      q: { easy: 0.75, normal: 0.72, feintBase: 0.25, feintStep: 0.05, feintFrom: 5, feintMax: 0.40 },
      // 客人讀你（11-17；engine beginHand、relOf／streakOf／rhoOf）：第 from 位起，他看你上一手（明指那手）怎麼應付提示
      //   （照提示剋＝counter／跟提示同色＝mirror／防他唬人＝third），這手有 ρ 的機率出「剋你照舊那招」的顏色；連兩手同一種應對 ρ×streakMul（上限 cap）。
      //   ρ：第 3–4 位 normal 0.30、第 5 位 hard 0.45，每位 +step 0.02、封頂 max 0.55（第 10 位）；藏家再 +boss。放水時 ρ×(1−mercy×放水程度)（舊版 roguelike.html:3652）。
      //   beta：基本唬人走「剋你剋法」（BEATS[提示]＝現行唬法）的比例，其餘出「剋提示色本身」那色：每手三色都可能，沒有永遠安全的牌（第 from 位起；之前＝1）。
      //   hit：第 from 位起，他沒照提示出、又剋中你＝被唬到，多扣 n（結果小字 notes.feint）。watch：第 1 手讀你上一場（第二波給傳說藏家用，現在關）。
      //   sim smart n 1000（DESIGN §1.3）：會讀的 到第 10 位 95%、新手 27%（現況 97／95）；舊腦袋（會算機率、不知道會被讀）72%
      read: { from: 3, rho: { normal: 0.30, hard: 0.45, step: 0.02, max: 0.55, boss: 0 }, streakMul: 2, cap: 0.90, beta: 0.65, mercy: 0.7, hit: { from: 5, n: 1 }, watch: false },
      // 提示分級（11-17）：明指（一句指一色）／半指（只說他不出哪一色）／不露（沒有提示）。半指：第 3–4 位 15%、第 5 位 20%、每位 +1 點、封頂 30%；
      //   不露：第 6 位 5%、每位 +2 點、封頂 15%。半指、不露那手，下一手他不讀你（你沒有可以被讀的應對）
      hintMix: { half: { from: 3, normal: 0.15, hard: 0.20, step: 0.01, max: 0.30 }, none: { from: 6, base: 0.05, step: 0.02, max: 0.15 } },
      // 放水：你落後時他少唬，唬人率 ×(1−0.8×mercy)（舊版 roguelike.html:3693-3695）。三種出招難度都吃（主線 11-16「放水前期保留」：
      //   前期加難後第 1–2 位 easy 也會唬，原本 easy 不放水＝落後時照樣 20% 唬你；現在跟 normal／hard 同一套）；出招變鈍仍只有 normal／hard（C.planners.mercy）
      mercyFeint: 0.8,
      // 放水前期保留、後期照機率（店主 11-16 選 C；engine mercyPAt）：第 1–10 位每手都放水（第 1–2 位 easy 也算）；第 11 位起每手照機率才放水，
      //   p＝max(min, p0 − step×⌊(位−from)/every⌋)：第 11–15 位 90%、16–20 位 80%…第 46 位起 20%（畫面不顯示；同一場同一手一定一樣）
      mercyP: { from: 11, p0: 0.9, step: 0.1, every: 5, min: 0.2 },
      // 出招偏主屬性（第 A 波 6 審查；engine beginHand）：第 from 位起，他挑這手要打哪色時，主屬性那色的星數多算 n 星（只改他挑哪色，不改牌、不多取亂數）。
      //   牌組照主屬性組了（mainShare），出招仍看手上哪色星最高；池子大多是經典星高的牌，不偏的話第 4–10 位仍約 38％ 出經典。
      //   第 1–3 位不偏：偏了以後他少出硬蕊、多出你難剋的色，新手第 1–3 位死亡率翻倍（T1）。n 0＝不偏
      mainBias: { from: 4, n: 1.5 },
      // 客人品味（他這手扣到你才加，再扣你的底氣）：min(2, round(0.75×max(0, 位−1)))＋⌊max(0, 位−6)/5⌋，藏家 +1；add＝之後難度階梯用
      //   lateFrom 1（V3 是 3）：第 1 位 0、第 2 位 1、第 3 位起 2（第 5 位起跟 V3 一樣）
      atk: { lateFrom: 1, rate: 0.75, cap: 2, slopeFrom: 6, slopeEvery: 5, boss: 1, add: 0 },
      // 客人底氣（最多擋一半）：min(1, round(0.45×max(0, 位−1)))，藏家 +1（lateFrom 1：第 3 位起 1；V3 是第 5 位起）
      def: { lateFrom: 1, rate: 0.45, cap: 1, boss: 1, add: 0 },
      // 客人牌組：三軸總星下限 min(13, 3＋⌊0.7×位⌋)（低於的換掉）；主軸加 ⌊max(0, 位−3)/3⌋ 星、上限 5；
      //   藏家必帶王牌；一般客人第 5 位起帶王牌機率 min(60%, 15%×(位−4))
      //   mainShare：客人主屬性（第 A 波 6，店主問「為何對手都打經典」）：每位客人有主屬性，同一輪一般 3 位經／冷／硬各一、菁英與藏家照種子輪（engine roundMains）；
      //     牌組至少 round(0.7×張數) 張是主屬性那軸最高的牌（他自己的先留，不夠從池子補）、其他格子另外兩軸輪流補，加星加在主屬性那軸。0＝只標示、不改牌組
      deck: { floorBase: 3, floorRate: 0.7, floorMax: 13, minPool: 7, buffFrom: 3, buffEvery: 3, buffCap: 5, aceFrom: 5, aceRate: 0.15, aceMax: 0.6, mainShare: 0.7 }
    },
    // 客人稱號（第 A 波 3；舊版 roguelike.html enemyForDepth 的 titles，原字照搬）：每 titleEvery 位換一次，第 15 位起停在品味之神。
    //   顯示在來客條與對決他名字旁（engine guestTitle：傳說藏家不掛稱號〔舊版藏家的稱號就是「傳說藏家」〕、跟他的名字一樣的不重複掛）
    titles: ['音樂小白', '文青同好', '社團學長', '資深樂評', '二手店老闆', '地下廠牌主理人', '品味行家', '品味之神'],
    titleEvery: 2,
    // 來客條頭像下的小名牌放不下的（「地下廠牌主理人級」8 字，360–375 寬一格約 65–68 px，跟隔壁的名牌黏在一起）→ 只在來客條用短寫；對決、客人資訊照原字
    titlesShort: { 地下廠牌主理人: '廠牌主理人' },
    // 試煉階級（第 D 波棒三；SPEC-D §5；Monster Train 誓約式）：第 k 階＝tiers[0..k−1] 全部疊上（engine trialCfg 依序 addMerge）。
    //   一階一條（name 兩字、text＝這一階新加的那條，畫面字）；其餘鍵＝trialCfg 的部分覆寫，一律用相對值：{add:n}＝在現值上加（現值是數字或物件的 add 鍵），
    //   頂層 add:{healAdd:−1}＝打贏少回 1、{healAddNormal:−1}＝只有打贏一般客人少回 1（finishFight 兩種模式都扣：頂點卡試做的 winHeal 4 也是）。
    //   開下一階＝在那一階打倒第 20 位傳說藏家（走到第 21 位；engine trialRecord）；新帳號 open 0＝看不到。獎勵只有樂歷 ×(1＋0.1k)（careerGain tier）。
    //   順序＝SPEC-D §5.2 定稿（輕的四條在前、老藏家第 5、第 10 階大場面）；棒三 sim n 4000 重量（T-1–T-5，build3/SIM.md）
    tiers: [
      { name: '不說', text: '什麼都不露的提示多 5%。', curve: { hintMix: { none: { base: { add: 0.05 }, max: { add: 0.05 } } } } },
      { name: '好貨', text: '客人的唱片加星變快（每 2 位一次）。', curve: { deck: { buffEvery: { add: -1 } } } },
      { name: '話少', text: '只說一半的提示多 10%。', curve: { hintMix: { half: { normal: { add: 0.10 }, hard: { add: 0.10 }, max: { add: 0.10 } } } } },
      { name: '達人', text: '達人聲望 +3。', guestHp: { elite: { add: 3 } } },
      { name: '老藏家', text: '傳說藏家聲望 +3。', guestHp: { boss: { add: 3 } } },
      { name: '會唬', text: '客人唬人多 5%。', curve: { q: { feintBase: { add: 0.05 }, feintMax: { add: 0.05 } } } },
      { name: '硬底', text: '客人底氣 +1。', curve: { def: { add: 1 } } },
      { name: '小氣', text: '打贏一般客人回的聲望少 1。', add: { healAddNormal: -1 } },   // §14-5：n4000 量到 −13.6 點（上限 12）→ 改只有一般客人少回（菁英、藏家照舊）。v6 第 2 段（C.repWear）一般客人本來就只回 1 → 疊上變 0（會讀的第 8 階到第 21 位 −8.2；待主線定要不要改「冬瓜茶少回」）
      { name: '挑剔', text: '達人、藏家品味 +1。', curve: { atk: { elite: { add: 1 }, boss: { add: 1 } } } },   // §14-5 同理：n4000 原版「客人品味 +1」接在新小氣後面 −13.2 點（上限 12）→ 只加菁英、藏家
      { name: '大場面', text: '達人、藏家聲望再 +3。', guestHp: { elite: { add: 3 }, boss: { add: 3 } } },
      // 第 11–13 階（棒三 sim，§14-5「高手嫌不夠難再往上加第 11 階以後」）：T-4（career --tierpol climb 第 30 趟）十階時開到頂還過 77.5%（帶 15–60%）→ 往上加三階。
      //   沒天賦 n1000：第 10→13 階 20.0→13.0→6.8→3.6%（每階 −7.0／−6.2／−3.2，T-1 2–12）；climb 100×30 第 30 趟 挑 11.65 階、過關 52%。交件數字 build3/SIM.md
      { name: '更挑剔', text: '所有客人品味 +1。', curve: { atk: { add: 1 } } },                       // 一般客人 +1、菁英藏家疊上第 9 階共 +2
      { name: '更小氣', text: '打贏回的聲望再少 1（達人、藏家也是）。', add: { healAdd: -1 } },       // 一般客人疊上第 8 階 3→1、菁英藏家 3→2（頂點卡試做 4→2／3）；v6 第 2 段 一般客人 0（不會扣成負的）
      { name: '更硬底', text: '客人底氣再 +1。', curve: { def: { add: 1 } } }                          // 疊上第 7 階共 +2
    ],
    // ---- 畫面字（{x} 由畫面代入；第二棒 ui.js 用）----
    ui: {
      game: '品味生死鬥',                             // 標題、還沒開這一趟時的頂欄（沒有日期、沒有雨夜）
      prologue: '序章',
      pos: '第 {n} 位',                              // 頂欄只寫這個（店主：不寫時間）
      round: '第 {r} 輪',
      elite: '達人', boss: '傳說藏家',
      toCheckpoint: '離下個中繼點還有 {n} 位',
      checkpoint: '中繼點：第 {n} 位',               // 走到中繼點那一位（來客畫面）的吐司
      retryLeft: '老闆說情 剩 {n} 次',
      next: '下一位：第 {n} 位　{name} ▸',
      guestDone: '打過了', guestCur: '下一位', guestLater: '還沒輪到',
      hasAce: '帶 7 星',
      hp: '聲望 {n}/{max}',
      heal: '聲望 +{n}',                             // 打贏回 3 的吐司
      level: 'Lv {n}', xp: '經驗 {n}/{need}', atk: '品味 {n}', def: '底氣 {n}', maxHp: '聲望上限 {n}',
      atkShort: '品 {n}', defShort: '底 {n}',        // 對決「你／他」那列的小籤（大於 0 才顯示）
      // 品味／底氣在做什麼（聲望那顆點開、客人頭像點開；{n}＝點數）：你的品味只加在剋中，客人的品味只要扣到你就加；底氣兩邊一樣
      atkHelp: '剋中多扣 {n}', defHelp: '被扣少扣 {n}（最多擋一半）', eAtkHelp: '扣你時多扣 {n}',
      stuck: '卡住了。進度已存，重新整理就能繼續。', reload: '重新整理',
      cont: '繼續試煉 ▸', abandon: '放棄這一趟', abandonWarn: '再按一次就放棄這一趟（{where}）。', lastSummary: '看上一趟結算',
      retryMenu: ['▶ 再一場（一趟限一次）', '到這裡就好'],
      shelfNew: '這一趟新認識',
      // 換王牌（店主 11-13：開局沿用上次那張；第 1 位開打前，來客畫面點老闆才換）。aceAsk＝換王牌面板的標題（老闆說的）
      owner: '老闆', aceTalk: '聊聊', aceSwap: '換一張名盤', aceSwapSub: '老闆送的也會換',
      aceNow: '現在帶的：{title}《{album}》', aceAsk: '「想換一張？」', aceHint: '想換名盤，點老闆。', aceSwapped: '名盤換成《{album}》',
      // 客人主屬性（第 A 波 6）：客人資訊那一行；{attr}＝engine.ZH[main]（經典／冷門／硬蕊；roundGuests[i].main、view.eMain）
      mainAttr: '常出：{attr}',
      // 客人稱號（第 A 波 3）的寫法：{t}＝C.trial.titles 的字（engine guestTitle）。稱號 8 個裡 5 個就是客人的名字（文青同好、資深樂評…），
      //   照原字掛會跟同一排別人的名字撞、看起來像兩個人名（審查 A-6）→ 一律寫成「○○級」（品味等級，不是名字）：來客條名牌、對決他名字旁；客人資訊另起一行 titleLine
      titleFmt: '{t}級', titleLine: '稱號：{t}',
      // 第 A 波 4（演出與字）：對決頂欄離最遠紀錄 3 位內（{n}＝再贏幾位才破）；打贏時大章下的連勝（{n}＝打贏這位之後的連勝）；剩 1–2 聲望贏下的大章
      toRecord: '再贏 {n} 位破紀錄', streak: '連勝 +1（{n} 連勝）', closeWin: '險勝！',
      // 流派解鎖（店主 11-16「流派的頂點卡要透過遊戲蒐集才能解鎖」）：新玩家只有第一次挑的那派（初始流派），其他派打倒傳說藏家才解鎖（被剋鏈：冷門流→經典流→硬蕊流→冷門流）。
      //   {title}＝經典流／冷門流／硬蕊流（C.aceTitle）、{axis}＝經典／冷門／硬蕊、{icon}＝比／借／拆。第 D 波（SPEC-D §3.1）：名字本身就帶軸，樣板拿掉「派」與「（{axis}）」
      aceLocked: '打贏傳說藏家解鎖',                                  // 挑王牌面板：鎖住那派封面下面那行；點老闆小選單「換一張王牌」換不了時的小字
      aceLockedNote: '{title}尚未解鎖。',               // 挑王牌面板：點了鎖住的那派，說明那行
      aceSwapNone: '其他流派尚未解鎖',                                  // 點老闆小選單：只有一派能挑時，「換一張王牌」改成這句（按不下去）
      firstPick: '「先挑一派。其他流派，打贏傳說藏家再解鎖。」',        // 跳過序章（?apex=1）的新存檔：先三選一挑初始流派（面板標題，老闆說的）
      firstPickNote: '初始流派，其他兩派於日後解鎖。',   // 序章 O9 挑王牌（新玩家第一次挑）：說明那行最後一行（審查 11-16：這一挑會定下初始流派，原本沒講）
      lockHint: '打贏傳說藏家，解鎖{title}。',   // 只解鎖一派時，第 1 位開打前的一次性吐司（第一晚等老闆四句看完才出；同一次櫃檯賣給老闆的提示出了就不出、下次再說；save.seen.unlockHint）
      unlocked: '解鎖了{title}',                                       // 打倒傳說藏家、他那張讓新的一派解鎖（送牌那段的大字、吐司）
      unlockedSub: '下一趟可選。',
      newOwn: '新收藏',                                                // 送牌那段封面角的章：這張是新收進「我的收藏」的（原本的章寫「新認識」）
      unlockProg: '流派 {n}／3',                                       // 標題畫面紀錄那行、唱片櫃：解鎖進度
      unlockNext: '下一派：{title}',                                   // 接在進度後面：下一次打倒傳說藏家會解鎖哪一派
      apexProg: '頂點唱片 {n}／{total}',                                 // ?apex=1：收了幾張頂點卡（標題、唱片櫃）
      bossCarry: '帶著 7 星《{album}》',                                 // 點傳說藏家的頭像：他這一輪帶哪張（每輪可以不同）
      bossUnlock: '打贏他，解鎖{title}',                               //   接在後面：打倒他會解鎖哪一派
      bossCollect: '打贏他，收進唱片櫃',                          //   ?apex=1、三派都開之後：他帶的是你還沒收到的那張
      // 試煉階級（第 D 波棒三；SPEC-D §5.4；{k}＝第幾階、{text}＝tiers[k−1].text、{n}＝條數）。推門那列只在 save.trial.open ≥1 才出（新帳號看不到）
      tierRow: '試煉階級', tierN: '第 {k} 階', tierZero: '不加條件', tierNew: '這一階：{text}', tierMore: '另外 {n} 條',
      tierTag: '第 {k} 階',                                            // 對決頂欄、來客條名字旁的小標（run.tier ≥1 才出）
      tierOpen: '開了第 {k} 階：{text}',                               // 主鈕之後的過場卡（trialRecord 回 opened）
      tierLadder: '試煉階級：開到第 {k} 階',                           // 樂歷頁解鎖區最後一行
      tierHow: '打贏第 20 位藏家開下一階',                              //   接在後面（括號由畫面加）；推門那列沒開的下一階也用
      tierReward: '樂歷 ×{m}',                                         // 推門那列：這一階的樂歷倍率（1＋0.1k；{m} 畫面代入，例 1.3）
      // 棒三介面補的字（ui.js 推門那列、試煉階級面板、過場卡）
      tierShort: '試煉',                                               // 推門那列的小標（≤600px 跟樂歷第二行併成同一列時用短的）
      tierDn: '少一階', tierUp: '多一階', tierAll: '點開看每一階',         // ‹ › 與中間那顆的讀屏字
      tierZeroSub: '每高一階，多一個條件，樂歷更多。',              // 推門那列選第 0 階時下面那行（>600px）
      tierStack: '條件逐階累加，樂歷也越多。',             // 試煉階級面板的說明（每一階疊在前一階上）
      tierPassed: '過關', tierFar: '最遠第 {n} 位', tierNone: '還沒打過', tierPicked: '已選',   // 面板每一階的紀錄（過關＝打倒了那一階的第 20 位藏家）
      tierOpenSub: '在店門口的「試煉階級」選；樂歷 ×{m}。',   // 過場卡「開了第 k 階」下面那行（棒三審查：原本寫「在標題選」——「標題」是開發用語；而且「再挑戰一趟」照舊打原本那一階）
      tierRowNext: '下一趟'                                            // 推門那列的小標：有一趟在打時（這一列選的是重新推門那一趟的階；這一趟的階寫在「繼續試煉」副字）
    },
    // 升級三選一（固定 品味→底氣→聲望上限；engine.levelOffer）。字是店主暫定的名字（品味／底氣），句子新寫
    //   atkSub／defSub／hpSub 的 {n}＝這一格加幾點（C.trial.picks）。sub（自動加的聲望上限）：升到 Lv2 那次不出（engine levelHpAt 0）
    //   第 I 波 I-0（SPEC-I §7.2）：title 放大成一句話；chapter＝打贏那一手結果句之後先跳的「升級！」章（停住、點了收，再接戰利品列）；
    //   first＝第一次升級（save.seen.lv1）升級面板出來時老闆的泡泡
    levelUp: { title: '升到 Lv{n}：挑一項，整趟有效', sub: '聲望上限 +1（自動）', atk: '品味 +1', def: '底氣 +1', hp: '聲望上限 +2', atkSub: '剋中多扣 {n}', defSub: '被扣少扣 {n}（最多擋一半）', hpSub: '現在的聲望也 +{n}',
      chapter: '升級！Lv{n}', first: '打贏會升級，挑一項，整趟有效。' },
    // 結果行補的一句（engine outcome 的 notes；{n}＝多扣／少扣幾點）
    notes: { atk: '品味：多扣 {n}', def: '底氣：少扣 {n}', eAtk: '他的品味：多扣 {n}', eDef: '他的底氣：少扣 {n}', feint: '被唬到：多扣 {n}' }   // feint：11-17 被唬到多扣（C.trial.curve.read.hit）
  };
  C.trialTag = '新';

  // ===================================================================
  // 客人（10 位；SPEC-v4 §2.2.3、§4.1。聲望＝sim.mjs --n 3000 校準後的值（男子固定 10、教學 18），過程見 dev/notes-X.md、dev/notes-R1.md、dev/notes-H1.md）
  //   FIXLIST 11 平衡 H5-1（手牌 5 張；主線 2026-11-08 選案，scratchpad/v4/balance/H5A/results.md）：
  //   無限試煉不用這裡的 hp（照 C.trial.guestHp：12／14）；這裡的 hp 只剩直接開打的對決（?debug=1 的對決實驗室、sim S7）在用。
  //   一般 25（社團學長、二手店老闆 20）、菁英 主理人 25／樂評 26、藏家 28——聲望 一般 ≤ 菁英 ≤ 藏家（sim HP 檢查）；一晚版你 9。
  //   手牌 3 → 5 張讓「剋不到」的手從約 19% 降到 12%，R1 的數字通關率變 87%（超過 85）、KO 60%：你 −1 聲望壓通關率（約 −7 點），
  //   客人聲望往上加把多出來的 KO 收回（59.8% → 47.8%）。社團學長、二手店老闆是最難的兩位（單場約 79%），放低到 20 讓一般客人差距 ≤20 點。
  //   出招難度（C.plannerByDepth）與唬人率（C.honesty）照 R1 不動。R1（手牌 3 張）是 你 10、一般 22（社團學長 21）、菁英 22／24、藏家 24。
  //   name：一看就知道是誰、偏好什麼的身分（FIXLIST 6，店主 2026-11-08 06:03）；原本的綽號＋副標（title）併掉，沒有 title 欄
  //   honesty：C.honesty 的鍵（男子老實、一般客人偶爾唬人、菁英愛唬人、藏家老江湖；只在引擎裡，不上畫面）；無限試煉的出招難度與說真話機率跟著位數走（C.trial.curve）
  //   taste：三軸並列時的順序（只當並列順序）；deck：7 張真唱片（藏家 6 張＋你沒選的那張王牌，由 engine 加；男子 6 張）。無限試煉照位數換牌、加星（engine trialDeck）
  //   line：口頭禪（開場泡泡，= lines[id].line）；drop：序章男子打輸掉出來的那張
  //   tune：常聽頻率（C.tunes 八格之一；只上色：對決提示籤前的小圓點、客人資訊「常聽」那行；不進戰鬥規則）。主線 11-15 裁定：底牌星數加權多數決
  //     （每張的權重＝三軸星數總和 c＋o＋h；無限試煉照位數換牌，這裡固定看 deck 底牌，不在執行期重算），並列或撞格人工分散、每格最多 2 位：
  //       男子 沸騰 13（多數）｜文青同好 恍惚（頹靡 20／雀躍 19／恍惚 18 幾乎三格並列 → 分到沒人的恍惚；Beach House、Weyes Blood 的夢幻感）
  //       社團學長 冷冽 25（多數）｜音響發燒友 冷冽 40（多數；冷冽滿 2 位）｜二手店老闆 放鬆 55（多數）｜地下樂團吉他手 暴躁 51（多數）
  //       前衛樂迷 頹靡 28（多數）｜地下廠牌主理人 沸騰（暴躁 24＝冷冽 24 並列、兩格都已滿 2 位 → 第三名沸騰 13）
  //       資深樂評 暴躁 44（多數；暴躁滿 2 位）｜傳說藏家 雀躍（暴躁 39 第一但撞格：吉他手 71%、樂評 58%、藏家 51% 佔比最低 → 第二名雀躍 25）
  //     每格人數：沸騰 2、冷冽 2、暴躁 2、放鬆 1、恍惚 1、頹靡 1、雀躍 1、平靜 0。
  // ===================================================================
  // 客人會聽什麼（C.v9.duel.rules.kin；engine deckV7）：第 1–5 位拿手挑的七張（v7.decks.ownTo），之後從卡池抽，同一種屬性裡先抽符合下面任何一條的，不夠才抽別的。
  //   一條裡寫了的都要符合：g 曲風、r 地區、t 頻率（C.tunes）、b 箱子、y1 最晚哪一年。每位每種屬性至少 9 張（check-content 擋）。藏家什麼都收，不列
  C.guestKin = {
    copycat: [{ b: ['indiepop', 'indierock'] }, { g: ['pop', 'rock', 'folk'], t: ['languid'] }, { g: ['rock'], t: ['decay'] }],                                   // 文青同好：獨立流行、夢幻、後搖
    already: [{ g: ['electronic'], t: ['decay', 'calm', 'still', 'crisp', 'languid'] }, { g: ['rock'], t: ['decay'] }],                                        // 社團學長：氛圍、電子、慢的重的
    needle:  [{ g: ['jazz', 'classical'], y1: 1995 }],                                                                                                         // 音響發燒友：爵士、古典老錄音
    skip:    [{ g: ['world', 'folk', 'blues', 'soul'], y1: 1989 }, { g: ['jazz'], y1: 1969 }],                                                                 // 二手店老闆：世界、民謠、藍調、靈魂的老片
    broke:   [{ g: ['rock'], r: ['tw', 'jp'] }, { g: ['rock'], t: ['charge'] }],                                                                               // 地下樂團吉他手：台日搖滾、衝的
    buyer:   [{ g: ['electronic'], t: ['decay', 'crisp', 'still'] }, { g: ['jazz', 'classical'], t: ['crisp'] }],                                              // 前衛樂迷：噪音、自由爵士、現代音樂
    label:   [{ g: ['rock', 'jazz', 'electronic', 'folk', 'soul'], r: ['jp'] }, { g: ['rock', 'electronic', 'folk'], r: ['tw'] }, { g: ['rock', 'electronic'], t: ['decay'] }],   // 地下廠牌主理人：日本地下、台灣獨立
    critic:  [{ g: ['rock'], t: ['boil', 'crisp', 'decay'] }, { g: ['jazz'], t: ['boil', 'crisp', 'charge'] }]                                                 // 資深樂評：迷幻、德國搖滾那一路、自由爵士
  };

  C.enemies = {
    man: {
      id: 'man', name: '男子', spr: 'e0', avatar: null,
      honesty: 'honest', hp: 10, taste: 'coh', tune: 'boil',
      // 店主 11-13：掉落的必須是他牌組裡的專輯 → 改成掉 Eminem《The Eminem Show》（原本就在他牌組；Fishmans 不再出現），讓他某一手打出來，打完掉在地上
      deck: ["coldplay|mylo xyloto", "imagine dragons|night visions", "limp bizkit|results may vary", "老王樂隊|暮夜徐行",
        "eminem|the eminem show", "katy perry|prism"],
      drop: "eminem|the eminem show", sig: { id: "eminem|the eminem show", n: 2 },   // sig：直接開打那條路第 2 手一定出這張（教學那條路照 TUT_PLAYS 第 5 手）
      prologue: true, voice: { freq: 659, wave: 'square' }
    },
    copycat: {
      id: 'copycat', name: '文青同好', spr: 'e1', avatar: null,
      honesty: 'sometimes', hp: 25, taste: 'och', tune: 'languid',
      deck: ["beach house|teen dream", "weyes blood|titanic rising", "mitski|be the cowboy", "billie eilish|when we all fall asleep, where do we go?",
        "low|double negative", "sophie|oil of every pearl's un-insides", "阿飛西雅|失語的鱷魚社會"],
      voice: { freq: 523, wave: 'square' }
    },
    already: {
      id: 'already', name: '社團學長', spr: 'e2', avatar: null,
      honesty: 'sometimes', hp: 20, taste: 'hco', tune: 'crisp',
      deck: ["don slepian|sea of bliss", "harold budd|abandoned cities", "demetrio stratos|metrodora",
        "étron fou leloublan|les trois fou's perdégagnent (au pays des...)", "nocturnal emissions|fruiting body", "eivind aarset|électronique noire",
        "yezda urfa|boris"],
      voice: { freq: 440, wave: 'square' }
    },
    needle: {
      id: 'needle', name: '音響發燒友', spr: 'e6', avatar: null,
      honesty: 'sometimes', hp: 25, taste: 'coh', tune: 'crisp',
      deck: ["steely dan|gaucho", "art pepper|art pepper meets the rhythm section", "bill evans|waltz for debby", "kenny burrell|midnight blue",
        "roscoe mitchell sextet|sound", "john zorn|cobra", "andrew cyrille|what about?"],
      voice: { freq: 587, wave: 'triangle' }
    },
    skip: {
      id: 'skip', name: '二手店老闆', spr: 'e4', avatar: null,
      honesty: 'sometimes', hp: 20, taste: 'coh', tune: 'calm',
      deck: ["roberto goyeneche|cantor de mi barrio", "amália rodrigues|gostava de ser quem era", "king sunny adé|aura",
        "washington phillips|the key to the kingdom", "thomas mapfumo & the blacks unlimited|gwindingwi rine shumba",
        "tony scott & the indonesian all stars|djanger bali", "barney wilen|moshi"],
      voice: { freq: 330, wave: 'square', jitter: 20 }
    },
    broke: {
      id: 'broke', name: '地下樂團吉他手', spr: null,
      avatar: { head: 'cap', hair: 'u', shirt: 'r', pants: 'd', skin: 's' },
      honesty: 'sometimes', hp: 25, taste: 'och', tune: 'charge',
      deck: ["血肉果汁機 flesh juicer|golden太子bro", "血肉果汁機 flesh juicer|深海童話", "iceage|you're nothing",
        "血肉果汁機 flesh juicer|血肉宮建宮蓋廟演唱會", "閃靈|永劫輪迴", "閃靈|醒靈寺大決戰", "林強|驚蟄"],
      voice: { freq: 494, wave: 'square' }
    },
    buyer: {
      id: 'buyer', name: '前衛樂迷', spr: null,
      avatar: { head: 'fedora', hair: 'k', shirt: 'g', pants: 'k', skin: 't' },
      honesty: 'sometimes', hp: 25, taste: 'coh', tune: 'decay',
      deck: ["swans|soundtracks for the blind", "venetian snares|making orange things", "nurse with wound|homotopy to marie",
        "ryoji ikeda|mort aux vaches", "sunn o)))|white1", "sigur rós|von", "william basinski|the disintegration loops"],
      voice: { freq: 554, wave: 'square' }
    },
    label: {
      id: 'label', name: '地下廠牌主理人', spr: 'e5', avatar: null,
      honesty: 'often', hp: 25, taste: 'ohc', tune: 'boil',
      deck: ["廢五金|廢五金", "明田川荘之|yamazaki blues", "mississippi fred mcdowell|long way from home", "keiji haino|watashi dake?",
        "harry roesli gang|philosophy gang", "c.o.b.|moyshe mcstiff and the tartan lancers of the sacred heart", "pholas dactylus|concerto delle menti"],
      elite: true, voice: { freq: 294, wave: 'sine' }
    },
    critic: {
      id: 'critic', name: '資深樂評', spr: 'e3', avatar: null,
      honesty: 'often', hp: 26, taste: 'ohc', tune: 'charge',
      deck: ["tim buckley|starsailor", "throbbing gristle|20 jazz funk greats", "black midi|schlagenheim", "faust|faust iv",
        "neu!|neu!", "sun ra|space is the place", "the plastic people of the universe|egon bondy's happy hearts club banned"],
      elite: true, voice: { freq: 392, wave: 'square' }
    },
    boss: {
      id: 'boss', name: '傳說藏家', spr: 'boss', avatar: null,
      honesty: 'veteran', hp: 28, taste: 'coh', tune: 'lift',
      deck: ["交工樂隊|我等就來唱山歌", "ganelin trio|ancora da capo", "luis russell|the luis russell story 1929-1934",
        "raw material|time is...", "alexander von schlippenbach|globe unity", "sun ra|the heliocentric worlds of sun ra, volume 2"],
      boss: true, voice: { freq: 147, wave: 'sine' }
    }
  };
  C.normals = ['copycat', 'already', 'needle', 'skip', 'broke', 'buyer'];
  C.elites = ['label', 'critic'];
  C.prologueEnemy = 'man';
  // 客人牌組裡的店主私藏（金邊）：客人丟出來、你收下的那張不標「私藏」（COPY-12：私藏＝老闆的；Barney Wilen、Tony Scott 在二手店老闆、John Zorn 在音響發燒友手上）
  (function () {
    var mine = {}; Object.keys(C.gifts || {}).forEach(function (t) { (C.gifts[t] || []).forEach(function (id) { mine[id] = 1; }); });
    Object.keys(C.enemies || {}).forEach(function (eid) { (C.enemies[eid].deck || []).forEach(function (id) { var c = C.cards[id]; if (c && c.gold && !mine[id]) c.gold = false; }); });
  })();
  C.boss = 'boss';

  // A3-M2 換牌（SPEC-v4 §3.1 A1 交件 5(b)、§6.7；理由與模擬見 dev/notes-A1.md）：already 的 Pauline Anna Strom／Gigi Masin 換成
  //   Don Slepian／Harold Budd，skip 的 Mina／Dorival Caymmi 換成 Roberto Goyeneche／King Sunny Adé（冷 5 → 嚴格冷 4，位置不變），
  //   S7（一般客人單場最高減最低 ≤20 點）與 S4（≤3 手 ≤5%）才能一起過。A3-M2 已烘進 cards.js，上面的牌單直接寫新卡。

  C.voices = { owner: { freq: 196, wave: 'square' }, narrator: null };   // 打字機嗶聲

  // ===================================================================
  // 今晚那張（三張王牌之一，日期種子決定）的兩句音樂描述（D §2 猜歌第 2 步；店主草稿，逐字收在 tools/owner-lines-v4.json）
  //   序章 O5a／O5b 依今晚那張的 tier 取（Beat.text 是 {hall, pearl, heresy} 物件）；沒開聲音也照樣念，玩家聽描述也猜得出來
  // ===================================================================
  C.tonightLines = {
    hall: ['清脆的吉他分解和弦，底下墊著一層像機器運轉的電子聲。', '一個又高又細的男聲飄在上面，聽起來疲憊又不安。'],
    pearl: ['一支薩克斯風自顧自地吹，旋律說斷就斷。', '鼓和貝斯不照拍子走，像在跟它鬥嘴。'],
    heresy: ['鼓一下一下砸下來，像有人在敲鐵門。', '低音一直磨同一個音，一個男聲在吼，聽不出在唱什麼。']
  };
  C.tonightLinesTag = '店主';

  // ===================================================================
  // 劇本（SPEC-v4 §2.5.3、§2.5.4；D §2、§3）。ui.js 的逐句執行器（beat runner）照這份演，不寫死人名與站位。
  //   Beat = { id, who, text, tag, if?, set?, pre?, act?, music?, ui?, prompt?, prompts?, button?, bonus? }
  //     id：'O1'…'O21'、'E1'…'E11'、'B1'…（測試與時間軸用）
  //     who：''＝旁白、'老闆'、'男子'、'藏家'、'？？？'、'player'
  //     text：字串，或 { hall, pearl, heresy }＝依今晚那張（C.tonightLines）
  //     tag：'原句'（roguelike.html RPG_BEATS／TUT_EPILOGUE_BEATS 一字不差）、'店主'（owner-lines-v4.json 逐字）、'新'
  //     if：'guessRight' 猜中、'guessWrong' 猜錯；沒有 if 的一律播
  //     bonus：'guess'＝這一句開口那一刻出猜中獎勵的吐司（C.guessBonus.toast；只在 flags.guessBonus 亮時，ui.js guessBonusBeat）
  //     set：開口前立即套用 { put:{id:spot}, door:'open'|'swing'|'close', notes:bool, sprite:{id:spr}, hide:{id:bool}, sil:{id:bool},
  //          pose:{id:name|null}, emote:{id:kind|null}, stamp:'主字：副字' }
  //     pre：開口前依序做完的步驟（對話框空著、不打字）；act：跟打字同時開始、依序做的步驟。▼ 等字打完而且 act 做完才亮
  //     music：'tonight' 開始播今晚那張、'stake' 播那張盤、{ stop: fadeMs } 淡出（在 set 那一刻開始）
  //     ui：選擇句（▼ 以選擇樣式亮，點一下才開面板）：'guess' 猜歌、'acePick' 挑王牌、'recs' 老闆的四張、'bargain' 特價區挑三張、
  //         'duel' 兩顆接受對決、'stake' 地上那張盤、'relic' 發燒配件三選一、'map' 進今晚來客
  //     prompt：面板上方那行字；prompts：選單的鈕（duel）；button：面板的確認鈕（recs）
  //     ms：沒有 ui 的句子自動前進的毫秒數（沒給＝照字數；點一下照樣走）；text 裡的 {x} 由執行器代入（again 的 {ace}＝這一趟王牌的專輯名）
  //   Step = { do:'walk', id, to:[spot|[x,y]…], speed? } | { do:'pose', id, name, ms? } | { do:'emote', id, kind, ms? } | { do:'wait', ms }
  //        | { do:'door', mode } | { do:'face', id, to } | { do:'hold', id, what } | { do:'hide', id, on } | { do:'give', from, gap }
  //        | { do:'floor', at } | { do:'sfx', name } | { do:'par', steps } | { do:'seq', steps }
  //   人物：p＝你、o＝老闆、f＝門口進來的那位。原本站樁的熟客 r1 退役（SPEC-H §2.4）：活店的熟客與路人用走動槽 w1–w3，由導演 crowd.js 管，不進劇本。
  //   '@' 開頭的值由執行器代入：'@man' 序章男子的小人、'@guest' 今晚第一位客人的小人、'@gift' 老闆送的第一張（依你挑的王牌）
  //   走路：序章與收尾預設速度 C.blocking.speed（54＝1.5 倍）；O20「緩步」36。一律用走的（不瞬移）；翻箱（dig）一定在走到之後
  // ===================================================================
  function walk(id, to, speed) { var s = { do: 'walk', id: id, to: [].concat(to) }; if (speed) s.speed = speed; return s; }
  function pose(id, name, ms) { var s = { do: 'pose', id: id, name: name }; if (ms) s.ms = ms; return s; }
  function face(id, to) { return { do: 'face', id: id, to: to }; }
  function wait(ms) { return { do: 'wait', ms: ms }; }
  function door(mode) { return { do: 'door', mode: mode }; }
  function hold(id, what) { return { do: 'hold', id: id, what: what }; }
  function hide(id, on) { return { do: 'hide', id: id, on: on }; }
  function sfx(name) { return { do: 'sfx', name: name }; }
  function par() { return { do: 'par', steps: [].slice.call(arguments) }; }
  function seq() { return { do: 'seq', steps: [].slice.call(arguments) }; }
  function tonight(k) { return { hall: C.tonightLines.hall[k], pearl: C.tonightLines.pearl[k], heresy: C.tonightLines.heresy[k] }; }

  C.blocking = {
    speed: 54,
    // O21 選完「接受對決」（不加台詞；對話框留著老闆那句，到盤面滑進來才收，整合版面 b）：老闆帶路走到唱盤後面，兩人走到唱盤兩側；三人站定才播遇敵特效（D §3）
    toDuel: [par(walk('o', 'ref'), seq(wait(400), par(walk('f', 'duelE'), walk('p', 'duelP'))))],
    // 再挑戰一趟：老闆說「老樣子」（王牌固定，點老闆才換），走到門邊的特價箱挑三張（§2.5.2）
    toSale: [walk('p', 'sale')]
  };

  // 開頭旁白＋玻璃倒影捏人（店主 11-10 定稿；只在第一次推門）：黑幕兩句 → 捏人（玻璃門上的倒影）→ 序章從 O2 接下去
  //   第一次推門但捏過人（序章中途放棄、又推一次門）：只念第一句，直接接 O2
  C.intro = {
    lines: [
      { id: 'I1', text: '雨下個不停。巷子深處，有人輕輕推開那扇半掩的門，門上的鈴鐺清脆一響，隨即被雨聲吞沒。', tag: '店主' },
      { id: 'I2', text: '玻璃門晃了晃，映出推門的人。', tag: '店主' }
    ],
    title: '玻璃上的你',
    skip: '先隨便'
  };

  C.script = {
    // 序章（O1–O21）：原版 RPG_BEATS 為底（D §2）。猜歌七步、四張、特價區三張、八張、兩顆接受對決
    prologue: [
      // 原本的 O1「下著雨。你推開……鈴鐺，響了一聲。」拿掉：內容已經在開頭旁白（C.intro，店主 11-10）；它的站位搬到 O2
      { id: 'O2', who: '', text: '櫃檯後面的老闆抬頭看了你一眼，又低下頭，繼續整理手上的唱片。', tag: '原句',
        set: { put: { p: 'door', o: 'counter' }, hide: { f: true }, door: 'swing', pose: { o: 'busy' } },
        act: [pose('o', null), wait(600), pose('o', 'busy')] },
      { id: 'O3', who: '', text: '你自己逛自己的。一排排的黑膠，大部分連名字都沒看過。', tag: '原句', act: [walk('p', 'browse')] },
      { id: 'O4', who: '', text: '這時候，店裡的音響傳出一段旋律。', tag: '原句', set: { notes: true }, music: 'tonight' },
      { id: 'O5a', who: '', text: tonight(0), tag: '店主' },
      { id: 'O5b', who: '', text: tonight(1), tag: '店主' },
      { id: 'O6', who: '', text: '你抬起頭。老闆正把一張唱片放上唱盤。櫃檯上還攤著兩張，封套邊緣磨損嚴重，顯然塵封已久。', tag: '原句',
        act: [face('p', 'o')] },
      { id: 'O7', who: '老闆', text: '「這三張，是我這裡最貴的三張。」他沒抬頭。「你覺得，現在播的是哪張？」', tag: '店主',
        ui: 'guess', prompt: '你覺得，現在播的是哪張？' },
      // 店主 12-10（v7 試玩回饋五：「一開始猜唱片那邊 猜對給獎勵」）：猜中有賞＝這一趟開局多 C.guessBonus.money（engine newRun o.guessRight）。
      //   店主 12-13（v9 回饋五：「一開始猜中專輯不要寫那個台詞很俗」）：原本另外一句 O8g「猜中的有賞。」拿掉，獎金照給；
      //   bonus:'guess'＝這一句開口那一刻畫面出吐司 C.guessBonus.toast（只在猜中而且有設獎勵時：flags.guessBonus，畫面 guessPanel 設）。O8r 是原句，字不動
      { id: 'O8r', who: '老闆', text: '「……你眼光真不錯。」老闆終於抬起頭來，看著你。', tag: '原句', if: 'guessRight', bonus: 'guess', set: { pose: { o: null } } },
      { id: 'O8w', who: '老闆', text: '「可惜啊。」老闆終於抬起頭來，看著你。', tag: '店主', if: 'guessWrong', set: { pose: { o: null } } },
      { id: 'O9', who: '老闆', text: '「跟你很有緣，挑一張送你。」', tag: '店主', ui: 'acePick', prompt: '（挑一張。）' },
      // 音樂播到這句說完（D：私人收藏那句「之後」才停）
      { id: 'O10', who: '老闆', text: '「這張是我的私人收藏。今天讓給你。」', tag: '原句' },
      // 老闆走到長桌（dig1）翻、再到 dig2 翻，拿著唱片；O14 走回櫃檯看過才入袋（包包條在那之前一律空）
      { id: 'O11', who: '', text: '老闆不發一語，走出櫃檯，在那張長桌上的木箱裡翻翻找找。', tag: '原句', set: { notes: false }, music: { stop: 1500 },
        act: [walk('o', 'dig1'), pose('o', 'dig', 1000), walk('o', 'dig2'), pose('o', 'dig', 1000), hold('o', { sleeve: '@gift' })] },
      { id: 'O12', who: '老闆', text: '「這四張也很適合你。收下吧。」', tag: '店主', pre: [face('o', 'p')],
        ui: 'recs', prompt: '（老闆把四張盤遞給你。）', button: '收下這四張' },
      { id: 'O13', who: '老闆', text: '「特價區那邊，隨便挑三張。」', tag: '店主', act: [walk('p', 'sale')], ui: 'bargain', prompt: '（挑三張。）' },
      { id: 'O14', who: '', text: '你把八張唱片放到櫃檯上。老闆一張一張看過，替你收進紙袋。', tag: '店主',
        pre: [par(walk('p', 'pay'), seq(walk('o', 'counter'), hold('o', null)))],
        act: [pose('o', 'busy'), { do: 'give', from: 'counter', gap: 250 }, pose('o', null)],
        // v12 P-4：原本 5.8 秒（前 3 秒是空的黑框、21 聲一樣的聲音）→ 一開口就走、邊走邊放，2.7 秒做完；收進紙袋一張比一張高
        v10: { pre: [], act: [par(seq(walk('o', 'counter', 108), hold('o', null), pose('o', 'busy')), walk('p', 'pay', 108), seq(wait(600), { do: 'give', from: 'counter', gap: 92, up: 28, pop: true })), pose('o', null)] } },
      { id: 'O15', who: '', text: '你抱著紙袋，心滿意足，往門口走去。', tag: '原句', act: [walk('p', 'leaving')] },
      { id: 'O16', who: '', text: '這時，門開了。', tag: '原句', set: { sprite: { f: '@man' }, put: { f: 'door' }, hide: { f: false }, sil: { f: false }, door: 'open' } },
      // 嗆聲在後走道（門邊）：誰都還不去唱盤
      { id: 'O17', who: '', text: '一名男子走進來。他的視線，落在你手上的那幾張專輯上。', tag: '原句',
        act: [walk('f', 'atdoor'), door('close'), face('f', 'p'), face('p', 'f')] },
      { id: 'O18', who: '男子', text: '「……這品味，也敢出來丟臉？」', tag: '原句' },
      { id: 'O19', who: '', text: '你的憤怒表露無遺。', tag: '原句', set: { emote: { p: 'anger' } }, act: [sfx('faceChange')] },
      { id: 'O20', who: '', text: '老闆不發一語，緩步走出櫃檯，站在兩人之間。', tag: '原句', set: { emote: { p: null } }, act: [walk('o', 'mid', 36)] },
      // 兩顆都是接受：第 0 顆＝老闆帶的教學那場、第 1 顆＝直接打；沒有「轉身離開」。選完照 C.blocking.toDuel 走到唱盤
      { id: 'O21', who: '老闆', text: '「既然雙方都不服氣，不如來一場品味對決如何？」', tag: '原句', ui: 'duel',
        prompts: ['▶ 接受對決（看向老闆）', '▶ 接受對決（手伸進袋子，準備出招）'], promptSubs: ['', '跳過教學'], promptSubs12: ['老闆先教你', '跳過教學'], v10: { br: '，' } }   // promptSubs：按鈕下方的小字（店主 11-12：不接在括號後面）
    ],
    // 序章收尾（贏了男子；人物起點 p duelP、f duelE、o ref）：原版 TUT_EPILOGUE_BEATS 十一句
    //   E4 他真的走出門（走到門口門才晃），地上留一張盤（男子的 drop，Eminem）→ 掉落旁白（C.script.drop，ui.js 在撿起面板前念）→ 撿起面板（沒有敘述標題）
    epilogueWin: [
      { id: 'E1', who: '', text: '對決結束。店裡安靜了幾秒。', tag: '原句', v10: { music: { stop: 900 } } },   // v12 P-6：字寫安靜了，音樂也要停
      { id: 'E2', who: '男子', text: '「……哼。」他把自己的唱片塞回袋子裡，看都不看你一眼。', tag: '原句', act: [face('f', 'p')] },
      { id: 'E3', who: '男子', text: '「搵休督欸丟！」', tag: '原句' },
      { id: 'E4', who: '', text: '門上的鈴鐺又響了一聲。他走了。', tag: '原句',
        act: [{ do: 'floor', at: 'duelE' }, walk('f', 'door'), door('swing'), wait(200), walk('f', 'out'), hide('f', true)], ui: 'stake' },
      { id: 'E5', who: '老闆', text: '「年輕人。」老闆看著你，慢慢點了點頭。', tag: '原句', pre: [walk('o', 'visit'), face('o', 'p')] },
      { id: 'E6', who: '老闆', text: '「我看你對音樂脈絡，很有天份。」', tag: '原句' },
      { id: 'E7', who: '老闆', text: '「我這邊有一些被我淘汰的設備，你挑一個，帶回去吧。」', tag: '原句',
        act: [walk('o', 'dig2', 108), pose('o', 'dig', 1000)], ui: 'relic', prompt: '（老闆從長桌底下拖出一個木箱。）' },
      { id: 'E8', who: '老闆', text: '「年輕人，有空再來這邊走走，與大家交流音樂。」', tag: '原句', pre: [walk('o', 'visit'), face('o', 'p')] },
      { id: 'E9', who: '', text: '你正要道謝，門又開了。', tag: '原句', set: { sprite: { f: '@guest' }, put: { f: 'door' }, hide: { f: false }, sil: { f: false }, door: 'open' } },
      { id: 'E10', who: '？？？', text: '「聽說這裡有個新來的，品味不錯？」', tag: '原句', act: [walk('f', 'atdoor'), door('close')] },
      { id: 'E11', who: '', text: '無止盡的品味試煉，開始了。', tag: '原句', ui: 'map', v10: { sfx: 'slam' } }
    ],
    // 每輪第 5 位，傳說藏家推門（B2＝原版 BOSS_LINES[0]；出場蓋章＝BOSS_LINES[4]）
    bossEnter: [
      { id: 'B1', who: '', text: '這時，門開了。', tag: '原句', set: { sprite: { f: 'boss' }, put: { f: 'door' }, hide: { f: false }, sil: { f: false }, door: 'open' } },
      { id: 'B2', who: '傳說藏家', text: '「讓我看看你的品味有幾兩重。」', tag: '原句', set: { stamp: '三十年的耳朵，不會騙人。' },
        act: [walk('f', 'atdoor'), door('close')], ui: 'duel', prompt: '▶ 品味對決' }
    ],
    // 打倒傳說藏家（每一輪；原本打烊那段的送牌搬過來，主線裁定 5）：他用過的那張王牌（你當初沒選的）翻開、播放、收進唱片櫃；接著領獎、升級、下一輪
    bossDown: [
      { id: 'C1', who: '傳說藏家', text: '「……這張，送你。三十年前，我也是這樣拿到的。」', tag: '新:A', ui: 'stake', music: 'stake' }
    ],
    // 散場（倒下，這一趟結束）
    dead: [
      { id: 'D1', who: '老闆', text: '「……就到這裡吧。」', tag: '新', music: { stop: 1500 } }
    ],
    // 打贏客人、進領獎之前（店主 11-13 §0：掉落台詞）：客人掉的唱片一定是他這一場的牌（engine finishFight 的獎勵候選）；有能收的唱片才念
    drop: [
      { id: 'G1', who: '', text: '對方似乎掉落了什麼……', tag: '店主' }
    ],
    // 再挑戰一趟（≤10 秒）：門晃 → 老闆說你帶的還是上次那張（店主 11-13：開局不再挑王牌；想換，來客畫面點老闆）→（第二趟起）從唱片櫃挑種子（C.seeds）
    //   → 走到特價箱挑三張（C.blocking.toSale）→ 來客
    again: [
      { id: 'A1', who: '老闆', text: '「……又是你。」', tag: '新', set: { put: { p: 'door', o: 'counter' }, hide: { f: true }, door: 'swing' }, ms: 1600 },
      { id: 'A2', who: '老闆', text: '「老樣子，《{ace}》。」', tag: '新', ms: 2400 }
    ]
  };

  // ===================================================================
  // 台詞（舞台泡泡）。lines[誰][鍵]＝字串或字串陣列；lineTags 同形狀，記每句的來源標記。
  //   line 口頭禪（開場泡泡）、intro 進門那句、lose 你贏時（他說）、win 你輸時（他說）；v4 拿掉 switch（急了／翻面）與 man.jabBubble
  //   owner：retry 老闆說情（輸了重打同一位）、relicFull 配件滿 3 件（包包不限張數之後沒有「包包滿」那句，店主 11-16）
  // ===================================================================
  var RAW_LINES = {
    owner: {
      retry: L('……再一場。', '新'),                 // 序章男子輸了（免費、不用選）
      retryAsk: L('……要不要再一場？', '新'),         // 客人輸了：接著是「先回店裡準備（一趟限一次）／到這裡就好」兩顆（C.trial.ui.retryMenu；COPY-07：不要連說三次「再一場」）
      relicFull: L('配件最多帶三件。先放一件回去。', '新'),
      // 第 D 波（SPEC-D §2.7、§2.8-7）：這一輪的說情用完了、用樂歷存的備用說情（pending.plea）時，接在 retryAsk 那段（retryFlow）
      retryPlea: L('這是你存的那次說情，用完就沒了。', '新'),
      // 第 D 波（SPEC-D §3.6，R-F6）：第一次解鎖某派，熟練度先蓋兩章（避開今日推薦的「集點卡」）
      profFirst: L('老客人，先蓋兩個章。', '新')
    },
    // 序章男子：只有原版的句子（D §2：試做版自己加的口頭禪、贏你那句拿掉；COPY-01）。lose＝E2／E3 原句（收尾對白講，盤面不再冒泡泡）
    man: {
      intro: L('……這品味，也敢出來丟臉？', '原句'),
      lose: [L('……哼。', '原句'), L('搵休督欸丟！', '原句')]
    },
    copycat: {
      line: L('你手上那幾張，我應該都有。', '新'),          // COPY-03：開打前就會說，不能是對你出的招的反應
      intro: L('欸你這張哪裡買的？', '新:C'),
      lose: [L('我回去也要買一張。', '新:A')],
      win: L('這張我有，兩張。', '新')
    },
    already: {
      line: L('你背包裡那些，社團都放過了。', '新'),        // COPY-03
      intro: L('這張？我高中就聽過了。', '新:D'),
      lose: [L('……這張我真的沒聽過。可以借我嗎？', '新:B')],
      win: L('黑膠版聽完了沒？還沒吧。', '新')        // COPY-17：少一句「回去…再來」
    },
    needle: {
      line: L('你手上這張，我盯很久了。', '新'),
      intro: L('你這張是幾版？', '新:D'),
      lose: [L('……我回去重新校正。', '新:D')],
      win: L('先把唱臂調平再來。', '新')
    },
    skip: {
      line: L('來，看看你帶的貨。', '新'),              // 11-17 審查：開場泡泡跟第 1 手提示框同屏，不講唱片冷不冷（原句「這張在我店裡放了十年，沒人問過。」像冷門提示）
      intro: L('你手上這張，我收的時候才五十塊。', '新'),
      lose: [L('……下次這張，我要開高一點。', '新')],
      win: L('這張你出得太早了。', '新')                // COPY-17
    },
    broke: {
      line: L('打完我還要趕去練團。', '新'),            // 11-17 審查：同上（原句「這段吉他，我練了一整個暑假。」跟他的經典提示「這段 solo，我國中就會彈了」同一種說法）
      intro: L('剛從練團室出來，耳朵還在嗡嗡叫。', '新'),
      lose: [L('……回去再練一百遍。', '新')],
      win: L('週末來看我們的場，報我名字。', '新')
    },
    buyer: {
      line: L('別急，我們慢慢來。', '新'),                    // 11-17 審查：同上（原句「這張你聽得完嗎？」是硬蕊提示的「聽完／聽不完」說法）
      intro: L('這張四十分鐘只有一個音。很好聽。', '新'),
      lose: [L('……原來你也聽到最後。', '新')],
      win: L('耳朵還沒打開，回去再磨。', '新')
    },
    label: {
      line: L('你以為我會出最大的？', '新'),
      intro: L('這張是我們廠牌的第一號。封套是我自己摺的。', '新'),   // R-04：原句含提示關鍵字「只壓了三百張」
      lose: [L('……下一批，算你一張。', '新:A')],
      win: L('旋律太多了，下次少一點。', '新')
    },
    critic: {
      line: L('你這手，我會寫進專欄。', '新'),              // COPY-06／R-04：不用提示關鍵字（百大專輯）
      intro: L('我寫過這張的樂評。', '新:A'),
      lose: [L('……這張，我重寫一篇。', '新')],
      win: L('這段樂史，你漏了一頁。', '新')            // COPY-17
    },
    boss: {
      line: L('……這張，我也有。', '新'),
      intro: L('讓我看看你的品味有幾兩重。', '原句'),          // BOSS_LINES[0]（roguelike.html:3555）去掉引號
      stampSub: L('三十年的耳朵，不會騙人。', '原句'),      // 出場蓋章的副標
      lose: [L('……這張，送你。三十年前，我也是這樣拿到的。', '新:A')],
      give: [L('……這張也拿去。放你那裡，才有人聽。', '新'), L('……這張，我找了十年。你好好放。', '新'), L('……又少一張。木箱快空了，我倒不心疼。', '新')],   // 第二次起打倒他：送片那句換一句（ui.js bossDownFlow；第一次照原句）
      own: L('……這張你早就有了。木箱打開，自己挑。', '新'),   // v15：他那張王牌你已經有了，沒有東西送（ui.js bossBook15）
      win: L('我的木箱裡，沒有一張爛盤。', '原句')
    }
  };
  C.lines = pick(RAW_LINES, 't');
  C.lineTags = pick(RAW_LINES, 'g');
  Object.keys(C.enemies).forEach(function (k) { if (C.lines[k] && C.lines[k].line) C.enemies[k].line = C.lines[k].line; });

  // ===================================================================
  // 提示句（§2.2.4）：他這手「計畫」出的屬性 → 一句動作或短句，帶一個可以學的關鍵字，**不寫屬性名**。
  //   hintKeywords＝D §5 的關鍵字族（tag 店主，只是參考清單，不是限制）；hints 每色 5 句：13 句＝D §5 草稿一字不差（tag 店主）、c1／c3 改過（tag 新，draft＝原文，LINES-REVIEW 另列）
  //   key 必填、必為 text 的子字串；揭曉後的結果句用它教「『key』是 X」（duelText.bluff／honest）——11-17 起只有教學那場（有劇本）念關鍵字；
  //   正式對局這 15 句也算明指通用句（下面 C.hintLines.one 接在後面），結果句改 honestPlain／bluffPlain（不念關鍵字，提示句不再是對照表）
  //   startFight 把 hints 的 id 組成 hintTable 傳進 startDuel；duel 裡只存 id
  // ===================================================================
  C.hintKeywords = { c: ['百大專輯', '紀念版', '大家都聽過'], o: ['絕版', '自主發行', '沒人聽過'], h: ['噪音', '聽不懂', '實驗'] };
  C.hintKeywordsTag = '店主';
  C.hints = {
    c: [
      { id: 'c1', text: '「這張，大家都聽過吧？」', key: '大家都聽過', tag: '新', draft: '「這張，你總聽過吧？」' },   // draft＝D §5 店主草稿原文（改成含關鍵字「大家都聽過」；等店主決定，R-03／COPY-05）
      { id: 'c2', text: '他抽出一張週年紀念版。', key: '紀念版', tag: '店主' },
      { id: 'c3', text: '他哼起那段大家都會唱的副歌。', key: '大家都會唱', tag: '新', draft: '他哼起全場都會唱的那段副歌。' },
      { id: 'c4', text: '他翻到「百大專輯」那一頁。', key: '百大專輯', tag: '店主' },
      { id: 'c5', text: '他把那張百大專輯擦得發亮。', key: '百大專輯', tag: '店主' }
    ],
    o: [
      { id: 'o1', text: '他嘴角藏著「你沒聽過吧」的笑。', key: '沒聽過', tag: '店主' },
      { id: 'o2', text: '他從箱底挖出一張自主發行盤。', key: '自主發行', tag: '店主' },   // 店主 11-12（v5 教學）：白版 → 自主發行
      { id: 'o3', text: '「這張只壓了三百張。」', key: '只壓了三百張', tag: '店主' },
      { id: 'o4', text: '他翻著一本手寫的絕版清單。', key: '絕版', tag: '店主' },
      { id: 'o5', text: '「這張，網路上查不到。」', key: '查不到', tag: '店主' }
    ],
    h: [
      { id: 'h1', text: '他露出「越難懂越屌」的眼神。', key: '難懂', tag: '店主' },
      { id: 'h2', text: '他耳機漏出一陣刺耳的噪音。', key: '噪音', tag: '店主' },
      { id: 'h3', text: '「聽不懂？那就對了。」', key: '聽不懂', tag: '店主' },
      { id: 'h4', text: '封套上只有一片雜訊。', key: '雜訊', tag: '店主' },
      { id: 'h5', text: '他說，要聽就聽實驗的。', key: '實驗', tag: '店主' }
    ]
  };

  // ===================================================================
  // 提示句庫（11-17 店主「提示詞很單調，看來看去都這幾句，多一點，自然平順的口吻」；scratchpad v5/harder DESIGN §3、LINES.md）
  //   one＝明指（一句指一色；上面 C.hints 的 15 句也算明指通用句、教學照舊用那 15 句）；half＝半指（鍵＝他「不出」的那色）；none＝不露（不指任何色）
  //   voice：沒寫＝誰都會講；有寫＝只有那位客人（C.enemies 的鍵）會講。form：act 動作｜say 說出口（要有「」）｜look 神情（只給 lint 與審稿用）
  //   engine beginHand 照這裡的 id 選句（一趟內盡量不重複：run.hintSeen）；duel.js 用 id 找字。不寫屬性名、不寫關鍵字對照（結果句不念關鍵字）
  // ===================================================================
  C.hintLines = {
    one: {
      // 明指・經典（61 句）
      c: [
        { id: 'c06', text: '他抽出一張封面誰都認得的。', form: 'act', tag: '新' },
        { id: 'c07', text: '「你爸應該也有一張。」', form: 'say', tag: '新' },
        { id: 'c08', text: '他輕輕哼起電台天天放的那段。', form: 'act', tag: '新' },
        { id: 'c09', text: '「這首，KTV 一定點得到。」', form: 'say', tag: '新' },
        { id: 'c10', text: '「前奏一下，大家就知道是哪首。」', form: 'say', tag: '新' },
        { id: 'c11', text: '「喜宴上，一定聽得到這首。」', form: 'say', tag: '新' },
        { id: 'c12', text: '他手上的唱片，已經是第八次再版。', form: 'act', tag: '新' },
        { id: 'c13', text: '「當年的獎，幾乎都被它拿走了。」', form: 'say', tag: '新' },
        { id: 'c14', text: '「小時候家裡天天在放這張。」', form: 'say', tag: '新' },
        { id: 'c15', text: '他從最顯眼的那一排抽出一張。', form: 'act', tag: '新' },
        { id: 'c16', text: '「隨便問路人，都知道這張。」', form: 'say', tag: '新' },
        { id: 'c17', text: '「畢業典禮，每年都放這首。」', form: 'say', tag: '新' },
        { id: 'c18', text: '他把封面轉向你，你一眼就認出來。', form: 'act', tag: '新' },
        { id: 'c19', text: '「這首，我阿嬤也會跟著唱。」', form: 'say', tag: '新' },
        { id: 'c20', text: '「早餐店的收音機，天天在放這首。」', form: 'say', tag: '新' },
        { id: 'c21', text: '豪華盒裝版，裡面還附海報。', form: 'act', tag: '新' },
        { id: 'c22', text: '「聽了幾十年，還是不會膩。」', form: 'say', tag: '新' },
        { id: 'c23', text: '「音樂課本裡，就有寫這張。」', form: 'say', tag: '新' },
        { id: 'c24', text: '他一哼，你不自覺就接了下一句。', form: 'act', tag: '新' },
        { id: 'c25', text: '「排行榜上，它待了一整年。」', form: 'say', tag: '新' },
        { id: 'c26', text: '他把一張燙金的精選輯擺上檯面。', form: 'act', tag: '新' },
        { id: 'c27', text: '「誰家的唱片櫃，都有這一張。」', form: 'say', tag: '新' },
        { id: 'c28', text: '「好幾部電影，都用過這首。」', form: 'say', tag: '新' },
        { id: 'c29', text: '「翻唱的版本，多到數不完。」', form: 'say', tag: '新' },
        { id: 'c30', text: '「畢旅的遊覽車上，大家都搶著唱。」', form: 'say', tag: '新' },
        { id: 'c31', text: '「尾牙每年都有人上台唱這首。」', form: 'say', tag: '新' },
        { id: 'c32', text: '「歷年的榜單，它從來沒缺席過。」', form: 'say', tag: '新' },
        { id: 'c33', text: '「以前一堆人的手機鈴聲，就是這首。」', form: 'say', tag: '新' },
        { id: 'c34', text: '他吹起口哨，那段旋律誰都熟。', form: 'act', tag: '新' },
        { id: 'c35', text: '「拍廣告的，最愛拿這首來用。」', form: 'say', tag: '新' },
        { id: 'c36', text: '「五十週年，又出了一次紀念版。」', form: 'say', tag: '新' },
        { id: 'c37', text: '「不用試聽，閉著眼睛買就對了。」', form: 'say', tag: '新' },
        { id: 'c38', text: '「這首副歌，你一定唱過。」', form: 'say', tag: '新' },
        { id: 'c39', text: '「入門第一張，就是它。」', form: 'say', tag: '新' },
        { id: 'c40', text: '「滿街的 T 恤，都印過這張封面。」', form: 'say', tag: '新' },
        { id: 'c41', text: '他翻出一張唱片行永遠不缺貨的。', form: 'act', tag: '新' },
        { id: 'c42', text: '「演唱會最後一首，全場都在等它。」', form: 'say', tag: '新' },
        { id: 'c43', text: '「不認識這張，會被笑喔。」', form: 'say', tag: '新' },
        { id: 'c44', text: '「那個封面，被模仿過無數次。」', form: 'say', tag: '新' },
        { id: 'c45', text: '側標上印著「銷售破百萬」。', form: 'act', tag: '新' },
        { id: 'c46', text: '他笑著看你，像在等你一起唱。', form: 'look', tag: '新' },
        { id: 'c47', text: '他指了指封套上的金唱片貼紙。', form: 'act', tag: '新' },
        { id: 'c48', text: '「買來送人，最不會出錯的一張。」', form: 'say', tag: '新' },
        { id: 'c-copycat-1', text: '「大家都在推，我當然也買了。」', voice: 'copycat', form: 'say', tag: '新' },
        { id: 'c-copycat-2', text: '「我發限動放這首，一堆人按愛心。」', voice: 'copycat', form: 'say', tag: '新' },
        { id: 'c-already-1', text: '「社團新生，第一張都聽這個。」', voice: 'already', form: 'say', tag: '新' },
        { id: 'c-already-2', text: '「社辦那台唱盤，最常放的就是這張。」', voice: 'already', form: 'say', tag: '新' },
        { id: 'c-needle-1', text: '「每場音響展，都在放這張。」', voice: 'needle', form: 'say', tag: '新' },
        { id: 'c-needle-2', text: '「同一張，我買過五個版本。」', voice: 'needle', form: 'say', tag: '新' },
        { id: 'c-skip-1', text: '「我店裡一年可以賣掉二十張。」', voice: 'skip', form: 'say', tag: '新' },
        { id: 'c-skip-2', text: '「這張啊，每次收貨都收得到。」', voice: 'skip', form: 'say', tag: '新' },
        { id: 'c-broke-1', text: '「這首，我們團練暖身都在彈。」', voice: 'broke', form: 'say', tag: '新' },
        { id: 'c-broke-2', text: '「這段 solo，我國中就會彈了。」', voice: 'broke', form: 'say', tag: '新' },
        { id: 'c-buyer-1', text: '「偶爾，也要聽聽大家都在聽的。」', voice: 'buyer', form: 'say', tag: '新' },
        { id: 'c-buyer-2', text: '「太流行了，但我承認它好聽。」', voice: 'buyer', form: 'say', tag: '新' },
        { id: 'c-label-1', text: '「它賣的，比我們全廠牌加起來還多。」', voice: 'label', form: 'say', tag: '新' },
        { id: 'c-label-2', text: '「當年賣到缺貨，我看了很羨慕。」', voice: 'label', form: 'say', tag: '新' },
        { id: 'c-critic-1', text: '「樂史課的第一堂，就講這張。」', voice: 'critic', form: 'say', tag: '新' },
        { id: 'c-critic-2', text: '「輪不到我評，大家早就評過了。」', voice: 'critic', form: 'say', tag: '新' },
        { id: 'c-boss-1', text: '「當年，人手一張。」', voice: 'boss', form: 'say', tag: '新' },
        { id: 'c-boss-2', text: '「我年輕的時候，滿街都在放。」', voice: 'boss', form: 'say', tag: '新' }
      ],
      // 明指・冷門（58 句）
      o: [
        { id: 'o06', text: '他抽出一張標籤是手寫的。', form: 'act', tag: '新' },
        { id: 'o07', text: '「問了三家店，都說沒有。」', form: 'say', tag: '新' },
        { id: 'o08', text: '他亮出一張試壓盤，封膜都還在。', form: 'act', tag: '新' },
        { id: 'o09', text: '「從來沒有再版過。」', form: 'say', tag: '新' },
        { id: 'o10', text: '「海外郵購，等了三個月才到。」', form: 'say', tag: '新' },
        { id: 'o11', text: '封套是影印的，邊邊還歪了。', form: 'look', tag: '新' },
        { id: 'o12', text: '「當年只在演出現場賣。」', form: 'say', tag: '新' },
        { id: 'o13', text: '「這個團，只出過這一張就散了。」', form: 'say', tag: '新' },
        { id: 'o14', text: '封套上蓋著「宣傳用」的章。', form: 'act', tag: '新' },
        { id: 'o15', text: '「跳蚤市場翻了一下午，才翻到它。」', form: 'say', tag: '新' },
        { id: 'o16', text: '「上網搜，只會搜到我的貼文。」', form: 'say', tag: '新' },
        { id: 'o17', text: '他從牛皮紙袋裡抽出一張唱片。', form: 'act', tag: '新' },
        { id: 'o18', text: '「全台灣，可能就這一張。」', form: 'say', tag: '新' },
        { id: 'o19', text: '「出它的小廠牌，早就倒了。」', form: 'say', tag: '新' },
        { id: 'o20', text: '他翻到背面，上面手寫編號 47。', form: 'act', tag: '新' },
        { id: 'o21', text: '「拍賣網上，從來沒看過有人賣。」', form: 'say', tag: '新' },
        { id: 'o22', text: '標籤全白，一個字都沒印。', form: 'act', tag: '新' },
        { id: 'o23', text: '「知道這張的人，一隻手數得完。」', form: 'say', tag: '新' },
        { id: 'o24', text: '「當年沒人理，現在大家在找。」', form: 'say', tag: '新' },
        { id: 'o25', text: '「原版的價錢，比我的機車還貴。」', form: 'say', tag: '新' },
        { id: 'o26', text: '「拿三張跟人換，才換到這張。」', form: 'say', tag: '新' },
        { id: 'o27', text: '「當年只在南部發過。」', form: 'say', tag: '新' },
        { id: 'o28', text: '「樂手自己都不記得錄過這張。」', form: 'say', tag: '新' },
        { id: 'o29', text: '他翻出一張你在店裡從沒看過的。', form: 'act', tag: '新' },
        { id: 'o30', text: '「排行榜？從來沒上過。」', form: 'say', tag: '新' },
        { id: 'o31', text: '「從資源回收場救回來的。」', form: 'say', tag: '新' },
        { id: 'o32', text: '「是留學生從國外帶回來的。」', form: 'say', tag: '新' },
        { id: 'o33', text: '「只在深夜電台放過一次。」', form: 'say', tag: '新' },
        { id: 'o34', text: '「連唱片行的人都沒看過。」', form: 'say', tag: '新' },
        { id: 'o35', text: '他壓低聲音：「很少人知道這張。」', form: 'say', tag: '新' },
        { id: 'o36', text: '「當年只印了一批，沒有第二批。」', form: 'say', tag: '新' },
        { id: 'o37', text: '「錄音室流出來的，沒正式發過。」', form: 'say', tag: '新' },
        { id: 'o38', text: '「封面是樂手自己剪貼的。」', form: 'say', tag: '新' },
        { id: 'o39', text: '他從一疊沒標價的唱片裡抽出一張。', form: 'act', tag: '新' },
        { id: 'o40', text: '「年份到現在都還查不出來。」', form: 'say', tag: '新' },
        { id: 'o41', text: '「台灣從來沒進過貨。」', form: 'say', tag: '新' },
        { id: 'o42', text: '他捧著一張唱片，像怕它碎掉。', form: 'look', tag: '新' },
        { id: 'o43', text: '「樂手的名字，你應該第一次聽到。」', form: 'say', tag: '新' },
        { id: 'o44', text: '「好不容易，才等到有人釋出。」', form: 'say', tag: '新' },
        { id: 'o45', text: '「發行量？大概幾十張吧。」', form: 'say', tag: '新' },
        { id: 'o-copycat-1', text: '「朋友去東京挖回來的，只有一張。」', voice: 'copycat', form: 'say', tag: '新' },
        { id: 'o-copycat-2', text: '「排了一整晚，才買到這張。」', voice: 'copycat', form: 'say', tag: '新' },
        { id: 'o-already-1', text: '「學弟妹應該都沒聽過吧。」', voice: 'already', form: 'say', tag: '新' },
        { id: 'o-already-2', text: '「社辦找不到，是我高中挖到的。」', voice: 'already', form: 'say', tag: '新' },
        { id: 'o-needle-1', text: '「日本首版，側標都還在。」', voice: 'needle', form: 'say', tag: '新' },
        { id: 'o-needle-2', text: '「這版的母帶，後來燒掉了。」', voice: 'needle', form: 'say', tag: '新' },
        { id: 'o-skip-1', text: '「我收過一次，就再也沒看過。」', voice: 'skip', form: 'say', tag: '新' },
        { id: 'o-skip-2', text: '「這張，我從來不擺上架。」', voice: 'skip', form: 'say', tag: '新' },
        { id: 'o-broke-1', text: '「前輩團的，自己錄自己賣。」', voice: 'broke', form: 'say', tag: '新' },
        { id: 'o-broke-2', text: '「表演完，在門口跟樂手買的。」', voice: 'broke', form: 'say', tag: '新' },
        { id: 'o-buyer-1', text: '「錄音帶轉的，原版早就沒了。」', voice: 'buyer', form: 'say', tag: '新' },
        { id: 'o-buyer-2', text: '「這張，我找了七年。」', voice: 'buyer', form: 'say', tag: '新' },
        { id: 'o-label-1', text: '「這批，我們只壓了一百張。」', voice: 'label', form: 'say', tag: '新' },
        { id: 'o-label-2', text: '「封面是我們一張一張手印的。」', voice: 'label', form: 'say', tag: '新' },
        { id: 'o-critic-1', text: '「當年的樂評，只有我寫過它。」', voice: 'critic', form: 'say', tag: '新' },
        { id: 'o-critic-2', text: '「樂史上，它只佔一個註腳。」', voice: 'critic', form: 'say', tag: '新' },
        { id: 'o-boss-1', text: '「全世界，剩不到十張。」', voice: 'boss', form: 'say', tag: '新' },
        { id: 'o-boss-2', text: '「這張，我等了三十年才等到。」', voice: 'boss', form: 'say', tag: '新' }
      ],
      // 明指・硬蕊（62 句）
      h: [
        { id: 'h06', text: '「聽完這張，要休息一下。」', form: 'say', tag: '新' },
        { id: 'h07', text: '「一首就二十分鐘，還沒有歌詞。」', form: 'say', tag: '新' },
        { id: 'h08', text: '「沒有一個音是準的。」', form: 'say', tag: '新' },
        { id: 'h09', text: '「放出來，鄰居會來敲門。」', form: 'say', tag: '新' },
        { id: 'h10', text: '唱針一放，喇叭先爆了一聲。', form: 'act', tag: '新' },
        { id: 'h11', text: '「聽完，耳鳴了三天。」', form: 'say', tag: '新' },
        { id: 'h12', text: '「沒有旋律，只有聲音。」', form: 'say', tag: '新' },
        { id: 'h13', text: '封面是一張在尖叫的臉。', form: 'look', tag: '新' },
        { id: 'h14', text: '「鼓手好像在拆鼓。」', form: 'say', tag: '新' },
        { id: 'h15', text: '「聽沒兩分鐘，頭就開始痛。」', form: 'say', tag: '新' },
        { id: 'h16', text: '「吉他失真到聽不出是吉他。」', form: 'say', tag: '新' },
        { id: 'h17', text: '「裡面有一段，是拿電鑽錄的。」', form: 'say', tag: '新' },
        { id: 'h18', text: '「一半是即興，一半是吵架。」', form: 'say', tag: '新' },
        { id: 'h19', text: '他翻開附贈的樂譜，上面只有幾條線。', form: 'act', tag: '新' },
        { id: 'h20', text: '「開車的時候，千萬別放這張。」', form: 'say', tag: '新' },
        { id: 'h21', text: '「聽到一半，你會以為唱盤壞了。」', form: 'say', tag: '新' },
        { id: 'h22', text: '「人聲全部用吼的。」', form: 'say', tag: '新' },
        { id: 'h23', text: '「錄音師錄完這張就辭職了。」', form: 'say', tag: '新' },
        { id: 'h24', text: '「不是壞掉，本來就這樣。」', form: 'say', tag: '新' },
        { id: 'h25', text: '他手指在檯面上亂敲，完全沒拍子。', form: 'act', tag: '新' },
        { id: 'h26', text: '「薩克斯風吹得像在慘叫。」', form: 'say', tag: '新' },
        { id: 'h27', text: '「先做好心理準備，再放。」', form: 'say', tag: '新' },
        { id: 'h28', text: '「聽起來像隔壁在裝潢。」', form: 'say', tag: '新' },
        { id: 'h29', text: '「整張聽起來，像收音機沒對到台。」', form: 'say', tag: '新' },
        { id: 'h30', text: '「一放，連貓都躲起來。」', form: 'say', tag: '新' },
        { id: 'h31', text: '「放給爸媽聽，會被罵。」', form: 'say', tag: '新' },
        { id: 'h32', text: '「錄的是鐵片互相刮的聲音。」', form: 'say', tag: '新' },
        { id: 'h33', text: '「我聽到第五次，才聽完一整張。」', form: 'say', tag: '新' },
        { id: 'h34', text: '全黑的封套，只有一行白字。', form: 'look', tag: '新' },
        { id: 'h35', text: '「節拍數到七，就亂掉了。」', form: 'say', tag: '新' },
        { id: 'h36', text: '「每一首都像在打架。」', form: 'say', tag: '新' },
        { id: 'h37', text: '「聽得懂這張的人，都怪怪的。」', form: 'say', tag: '新' },
        { id: 'h38', text: '「歌詞只有一個字，喊了十分鐘。」', form: 'say', tag: '新' },
        { id: 'h39', text: '「嬰兒聽了會哭的那種。」', form: 'say', tag: '新' },
        { id: 'h40', text: '「在廢棄工廠裡錄的。」', form: 'say', tag: '新' },
        { id: 'h41', text: '他戴上耳機，馬上往後一縮。', form: 'look', tag: '新' },
        { id: 'h42', text: '他從背包裡掏出一副耳塞。', form: 'act', tag: '新' },
        { id: 'h43', text: '他一試聽，旁邊的人都退了一步。', form: 'act', tag: '新' },
        { id: 'h44', text: '「音量開到一半，就夠你受了。」', form: 'say', tag: '新' },
        { id: 'h45', text: '「這種東西，越聽越不像音樂。」', form: 'say', tag: '新' },
        { id: 'h46', text: '封套背面，畫滿看不懂的符號。', form: 'look', tag: '新' },
        { id: 'h47', text: '他做了個摀耳朵的動作，自己先笑了。', form: 'act', tag: '新' },
        { id: 'h48', text: '「聽完以後，安靜都變得很好聽。」', form: 'say', tag: '新' },
        { id: 'h49', text: '「錄音的時候，麥克風燒掉兩支。」', form: 'say', tag: '新' },
        { id: 'h-copycat-1', text: '「我聽不完，但封面很好看。」', voice: 'copycat', form: 'say', tag: '新' },
        { id: 'h-copycat-2', text: '「大家說它很吵，我才去買的。」', voice: 'copycat', form: 'say', tag: '新' },
        { id: 'h-already-1', text: '「放社辦，學弟妹都跑光。」', voice: 'already', form: 'say', tag: '新' },
        { id: 'h-already-2', text: '「高一聽不懂，聽到高三才懂。」', voice: 'already', form: 'say', tag: '新' },
        { id: 'h-needle-1', text: '「這張的高頻，聽了牙齒會酸。」', voice: 'needle', form: 'say', tag: '新' },
        { id: 'h-needle-2', text: '「拿來測喇叭，差點把它燒了。」', voice: 'needle', form: 'say', tag: '新' },
        { id: 'h-skip-1', text: '「放在店裡，客人聽兩秒就走。」', voice: 'skip', form: 'say', tag: '新' },
        { id: 'h-skip-2', text: '「每次試聽，都有人叫我關掉。」', voice: 'skip', form: 'say', tag: '新' },
        { id: 'h-broke-1', text: '「破音開到最大，音箱都在抖。」', voice: 'broke', form: 'say', tag: '新' },
        { id: 'h-broke-2', text: '「照這張的彈法，弦一定斷。」', voice: 'broke', form: 'say', tag: '新' },
        { id: 'h-buyer-1', text: '「要關燈聽，聽到你怕。」', voice: 'buyer', form: 'say', tag: '新' },
        { id: 'h-buyer-2', text: '「耳朵打不開的，撐不過第一首。」', voice: 'buyer', form: 'say', tag: '新' },
        { id: 'h-label-1', text: '「母帶是我們故意弄破的。」', voice: 'label', form: 'say', tag: '新' },
        { id: 'h-label-2', text: '「發的時候，通路嫌太吵不收。」', voice: 'label', form: 'say', tag: '新' },
        { id: 'h-critic-1', text: '「我寫了三千字，還是沒寫懂。」', voice: 'critic', form: 'say', tag: '新' },
        { id: 'h-critic-2', text: '「聽到一半，我的耳朵先投降。」', voice: 'critic', form: 'say', tag: '新' },
        { id: 'h-boss-1', text: '「當年在店裡放，有人來砸門。」', voice: 'boss', form: 'say', tag: '新' },
        { id: 'h-boss-2', text: '「三十年前，就把人嚇跑了。」', voice: 'boss', form: 'say', tag: '新' }
      ]
    },
    half: {
      // 半指・他不出經典（22 句）
      c: [
        { id: 'nc01', text: '他把暢銷榜那疊推到一邊。', form: 'act', tag: '新' },
        { id: 'nc02', text: '「想聽大家都聽過的？下次吧。」', form: 'say', tag: '新' },
        { id: 'nc03', text: '「這手不走流行路線。」', form: 'say', tag: '新' },
        { id: 'nc04', text: '他的手從精選輯上面滑過去。', form: 'act', tag: '新' },
        { id: 'nc05', text: '「不會是電台在放的那種。」', form: 'say', tag: '新' },
        { id: 'nc06', text: '「要唱 KTV 金曲，自己去包廂。」', form: 'say', tag: '新' },
        { id: 'nc07', text: '他跳過了紀念版那一櫃。', form: 'act', tag: '新' },
        { id: 'nc08', text: '「這手，你跟著唱不了。」', form: 'say', tag: '新' },
        { id: 'nc09', text: '「你家架上也有的，我幹嘛出？」', form: 'say', tag: '新' },
        { id: 'nc10', text: '他把封面誰都認得的唱片收起來。', form: 'act', tag: '新' },
        { id: 'nc11', text: '「今天不考音樂課本。」', form: 'say', tag: '新' },
        { id: 'nc12', text: '「不用往大家都知道的那邊猜。」', form: 'say', tag: '新' },
        { id: 'nc13', text: '「我沒去翻你爸媽的唱片櫃。」', form: 'say', tag: '新' },
        { id: 'nc-copycat-1', text: '「這次我不跟風。」', voice: 'copycat', form: 'say', tag: '新' },
        { id: 'nc-already-1', text: '「我早就聽膩新生入門那幾張了。」', voice: 'already', form: 'say', tag: '新' },
        { id: 'nc-needle-1', text: '「不放音響行拿來試機的那幾張。」', voice: 'needle', form: 'say', tag: '新' },
        { id: 'nc-skip-1', text: '「好賣的貨，我留著做生意。」', voice: 'skip', form: 'say', tag: '新' },
        { id: 'nc-broke-1', text: '「團練暖身曲？彈到爛了，跳過。」', voice: 'broke', form: 'say', tag: '新' },
        { id: 'nc-buyer-1', text: '「我的耳朵會自動跳過主流。」', voice: 'buyer', form: 'say', tag: '新' },
        { id: 'nc-label-1', text: '「這手不跟大廠拚銷量。」', voice: 'label', form: 'say', tag: '新' },
        { id: 'nc-critic-1', text: '「排行榜的東西，我寫到不想寫了。」', voice: 'critic', form: 'say', tag: '新' },
        { id: 'nc-boss-1', text: '「人手一張的？那太好猜了。」', voice: 'boss', form: 'say', tag: '新' }
      ],
      // 半指・他不出冷門（22 句）
      o: [
        { id: 'no01', text: '他連箱底看都沒看。', form: 'act', tag: '新' },
        { id: 'no02', text: '「今天不挖寶。」', form: 'say', tag: '新' },
        { id: 'no03', text: '「壓箱寶沒帶出門。」', form: 'say', tag: '新' },
        { id: 'no04', text: '他把限量那盒又鎖了回去。', form: 'act', tag: '新' },
        { id: 'no05', text: '他碰都沒碰手寫標籤那疊。', form: 'act', tag: '新' },
        { id: 'no06', text: '「這手，不考你冷知識。」', form: 'say', tag: '新' },
        { id: 'no07', text: '「網路上一查就有。」', form: 'say', tag: '新' },
        { id: 'no08', text: '他把那本郵購目錄闔上。', form: 'act', tag: '新' },
        { id: 'no09', text: '「稀有盤，我才捨不得拿出來。」', form: 'say', tag: '新' },
        { id: 'no10', text: '「試壓盤？想都別想。」', form: 'say', tag: '新' },
        { id: 'no11', text: '「不是什麼絕版貨。」', form: 'say', tag: '新' },
        { id: 'no12', text: '他從沒標價的那箱前面走開。', form: 'act', tag: '新' },
        { id: 'no13', text: '「誰挖得比較深，下次再比。」', form: 'say', tag: '新' },
        { id: 'no-copycat-1', text: '「國外帶回來的？還在我朋友那。」', voice: 'copycat', form: 'say', tag: '新' },
        { id: 'no-already-1', text: '「我高中挖到的寶，只放給自己聽。」', voice: 'already', form: 'say', tag: '新' },
        { id: 'no-needle-1', text: '「難找的首版，鎖在防潮箱裡。」', voice: 'needle', form: 'say', tag: '新' },
        { id: 'no-skip-1', text: '「櫃檯底下的私藏，今天不見客。」', voice: 'skip', form: 'say', tag: '新' },
        { id: 'no-broke-1', text: '「現場才買得到的，剛好借給鼓手。」', voice: 'broke', form: 'say', tag: '新' },
        { id: 'no-buyer-1', text: '「找了七年的唱片？還不到時候。」', voice: 'buyer', form: 'say', tag: '新' },
        { id: 'no-label-1', text: '「限量盤？連我自己都還沒拆。」', voice: 'label', form: 'say', tag: '新' },
        { id: 'no-critic-1', text: '「冷僻盤我寫夠了，換個話題。」', voice: 'critic', form: 'say', tag: '新' },
        { id: 'no-boss-1', text: '「今天不動木箱最底下那層。」', voice: 'boss', form: 'say', tag: '新' }
      ],
      // 半指・他不出硬蕊（22 句）
      h: [
        { id: 'nh01', text: '他把音量轉小。', form: 'act', tag: '新' },
        { id: 'nh02', text: '「今天不吵你。」', form: 'say', tag: '新' },
        { id: 'nh03', text: '他把耳塞收回口袋。', form: 'act', tag: '新' },
        { id: 'nh04', text: '「不會刺耳，別緊張。」', form: 'say', tag: '新' },
        { id: 'nh05', text: '他把黑色封套那疊塞回櫃子。', form: 'act', tag: '新' },
        { id: 'nh06', text: '「鄰居不用來敲門。」', form: 'say', tag: '新' },
        { id: 'nh07', text: '「放心，這手你聽得懂。」', form: 'say', tag: '新' },
        { id: 'nh08', text: '「不拿你的耳朵做實驗。」', form: 'say', tag: '新' },
        { id: 'nh09', text: '「這次喇叭撐得住。」', form: 'say', tag: '新' },
        { id: 'nh10', text: '「耳朵可以放假了。」', form: 'say', tag: '新' },
        { id: 'nh11', text: '「這手，不會嚇到人。」', form: 'say', tag: '新' },
        { id: 'nh12', text: '「旋律，這手還是有的。」', form: 'say', tag: '新' },
        { id: 'nh13', text: '他把會讓人耳鳴的唱片收了起來。', form: 'act', tag: '新' },
        { id: 'nh-copycat-1', text: '「太吵的，我朋友都不聽。」', voice: 'copycat', form: 'say', tag: '新' },
        { id: 'nh-already-1', text: '「學弟妹在，吵的先不放。」', voice: 'already', form: 'say', tag: '新' },
        { id: 'nh-needle-1', text: '「不想讓擴大機受苦。」', voice: 'needle', form: 'say', tag: '新' },
        { id: 'nh-skip-1', text: '「吵的放下去，客人會跑光。」', voice: 'skip', form: 'say', tag: '新' },
        { id: 'nh-broke-1', text: '「今天不插電。」', voice: 'broke', form: 'say', tag: '新' },
        { id: 'nh-buyer-1', text: '「好啦，放過你的耳朵。」', voice: 'buyer', form: 'say', tag: '新' },
        { id: 'nh-label-1', text: '「怕吵到你，最吵的沒帶。」', voice: 'label', form: 'say', tag: '新' },
        { id: 'nh-critic-1', text: '「不想再寫三千字的樂評了。」', voice: 'critic', form: 'say', tag: '新' },
        { id: 'nh-boss-1', text: '「聽起來像砸門的？改天再放。」', voice: 'boss', form: 'say', tag: '新' }
      ]
    },
    // 不露（42 句）
    none: [
      { id: 'x01', text: '他看了你一眼，什麼也沒說。', form: 'look', tag: '新' },
      { id: 'x02', text: '他把內袋抽出一半，又推回去。', form: 'act', tag: '新' },
      { id: 'x03', text: '「你先。」', form: 'say', tag: '新' },
      { id: 'x04', text: '他手指輕輕敲著檯面。', form: 'act', tag: '新' },
      { id: 'x05', text: '他喝了一口茶，一點也不急。', form: 'act', tag: '新' },
      { id: 'x06', text: '「這手，你自己猜。」', form: 'say', tag: '新' },
      { id: 'x07', text: '「不告訴你。」', form: 'say', tag: '新' },
      { id: 'x08', text: '他眨了眨眼，看不出在想什麼。', form: 'look', tag: '新' },
      { id: 'x09', text: '他盯著你的手，等你先動。', form: 'look', tag: '新' },
      { id: 'x10', text: '「看你的囉。」', form: 'say', tag: '新' },
      { id: 'x11', text: '他推了推眼鏡。', form: 'act', tag: '新' },
      { id: 'x12', text: '他翻了翻，挑了一張，沒讓你看。', form: 'act', tag: '新' },
      { id: 'x13', text: '「說了就不好玩了。」', form: 'say', tag: '新' },
      { id: 'x14', text: '他背過身去挑了一張。', form: 'act', tag: '新' },
      { id: 'x15', text: '他看向窗外，像在想別的事。', form: 'look', tag: '新' },
      { id: 'x16', text: '「猜猜看啊。」', form: 'say', tag: '新' },
      { id: 'x17', text: '他聳聳肩。', form: 'act', tag: '新' },
      { id: 'x18', text: '他用手掌蓋住封面。', form: 'act', tag: '新' },
      { id: 'x19', text: '「你覺得呢？」', form: 'say', tag: '新' },
      { id: 'x20', text: '他把唱片疊好，抽了一張蓋著。', form: 'act', tag: '新' },
      { id: 'x21', text: '「祕密。」', form: 'say', tag: '新' },
      { id: 'x22', text: '他伸了個懶腰，慢慢挑。', form: 'act', tag: '新' },
      { id: 'x23', text: '他把手插進口袋，靠在檯邊。', form: 'act', tag: '新' },
      { id: 'x24', text: '「嗯……」他想了很久。', form: 'say', tag: '新' },
      { id: 'x-copycat-1', text: '「欸你先出，我再決定。」', voice: 'copycat', form: 'say', tag: '新' },
      { id: 'x-copycat-2', text: '他偷瞄你手上那疊。', voice: 'copycat', form: 'look', tag: '新' },
      { id: 'x-already-1', text: '「這手先不講，免得你學起來。」', voice: 'already', form: 'say', tag: '新' },
      { id: 'x-already-2', text: '「學長出什麼，你猜啊。」', voice: 'already', form: 'say', tag: '新' },
      { id: 'x-needle-1', text: '他拿絨布擦唱片，擦了很久。', voice: 'needle', form: 'act', tag: '新' },
      { id: 'x-needle-2', text: '「等一下，我先除個靜電。」', voice: 'needle', form: 'say', tag: '新' },
      { id: 'x-skip-1', text: '他翻著帳本，頭也沒抬。', voice: 'skip', form: 'act', tag: '新' },
      { id: 'x-skip-2', text: '「年輕人，你先。」', voice: 'skip', form: 'say', tag: '新' },
      { id: 'x-broke-1', text: '他抖著腳，等你先出。', voice: 'broke', form: 'act', tag: '新' },
      { id: 'x-broke-2', text: '他把撥片在指間轉來轉去。', voice: 'broke', form: 'act', tag: '新' },
      { id: 'x-buyer-1', text: '「答案，你自己聽。」', voice: 'buyer', form: 'say', tag: '新' },
      { id: 'x-buyer-2', text: '他盯著天花板，一動也不動。', voice: 'buyer', form: 'look', tag: '新' },
      { id: 'x-label-1', text: '「這手是商業機密。」', voice: 'label', form: 'say', tag: '新' },
      { id: 'x-label-2', text: '他低頭滑手機，回了一封信。', voice: 'label', form: 'act', tag: '新' },
      { id: 'x-critic-1', text: '他翻開筆記本，寫了幾個字。', voice: 'critic', form: 'act', tag: '新' },
      { id: 'x-critic-2', text: '「先看你怎麼出，我再下筆。」', voice: 'critic', form: 'say', tag: '新' },
      { id: 'x-boss-1', text: '他閉上眼睛，好像在聽什麼。', voice: 'boss', form: 'look', tag: '新' },
      { id: 'x-boss-2', text: '他摸著木箱的邊，不急。', voice: 'boss', form: 'act', tag: '新' }
    ]
  };
  C.hintLinesTag = '新';
  // 接在明指後面的新句（2026-12-23；只有 duel.tell 開著的對決才接，見 engine startDuel）。上面 300 句一個字都沒動；下面 hintFit 會把一部分舊句留給配得上的唱片，所以補這幾句才輪得過來：
  //   經典＝圈內公認（不講「大家都聽過」：工業噪音、自由爵士也有經典 5）；冷門＝難找、難收（不講「只壓幾張」「沒人聽過」：老歌星、大廠牌的唱片也有冷門 5）；另外幾句是「他做了什麼」
  C.hintLines.more = {
    c: [
      { id: 'c49', text: '「你喜歡的團，都說聽這張長大的。」', form: 'say', tag: '新' },
      { id: 'c50', text: '「講到這種音樂，第一個就講它。」', form: 'say', tag: '新' },
      { id: 'c51', text: '「它出了以後，大家都在學它。」', form: 'say', tag: '新' },
      { id: 'c52', text: '「每本樂評書，都留一頁給它。」', form: 'say', tag: '新' },
      { id: 'c53', text: '「樂手被問到影響，都會提這張。」', form: 'say', tag: '新' },
      { id: 'c54', text: '「沒有這張，後面那些團都不會有。」', form: 'say', tag: '新' },
      { id: 'c55', text: '「每隔幾年，就有人重發一次。」', form: 'say', tag: '新' },
      { id: 'c56', text: '「當年罵它的人，現在都改口了。」', form: 'say', tag: '新' },
      { id: 'c57', text: '「逛二手行，老客人都先找這張。」', form: 'say', tag: '新' },
      { id: 'c58', text: '「採樣它的人，多到可以排隊。」', form: 'say', tag: '新' },
      { id: 'c59', text: '「聊到這張，店裡每個人都有話說。」', form: 'say', tag: '新' },
      { id: 'c60', text: '「這張進店，從來不會過夜。」', form: 'say', tag: '新' },
      { id: 'c61', text: '他把唱片立起來，封面對著大家。', form: 'act', tag: '新' },
      { id: 'c62', text: '他拍拍封面，像在介紹老朋友。', form: 'act', tag: '新' }
    ],
    o: [
      { id: 'o46', text: '「品相這麼好的，我只看過兩次。」', form: 'say', tag: '新' },
      { id: 'o47', text: '「上架那天，我提早下班去搶的。」', form: 'say', tag: '新' },
      { id: 'o48', text: '「我加了三個收購群組，才等到它。」', form: 'say', tag: '新' },
      { id: 'o49', text: '「賣我的老闆，後來一直想買回去。」', form: 'say', tag: '新' },
      { id: 'o50', text: '「找它的時間，比聽它的時間還久。」', form: 'say', tag: '新' },
      { id: 'o51', text: '「聽過的人不多，想收的人不少。」', form: 'say', tag: '新' },
      { id: 'o52', text: '「同一家店，我跑了五趟才買到。」', form: 'say', tag: '新' },
      { id: 'o53', text: '「這張，我平常不拿給人看的。」', form: 'say', tag: '新' },
      { id: 'o54', text: '「有人開價，我連回都沒回。」', form: 'say', tag: '新' },
      { id: 'o55', text: '他戴上白手套，才敢碰唱片。', form: 'act', tag: '新' },
      { id: 'o56', text: '他先看看四周，才把唱片拿出來。', form: 'act', tag: '新' },
      { id: 'o57', text: '他用手遮著標籤，不給你看。', form: 'act', tag: '新' },
      { id: 'o58', text: '封套上蓋著「見本盤・非賣品」的章。', form: 'act', tag: '新' },   // 換掉 o14「宣傳用」（看不出是冷門）；舊規則照舊講 o14
      { id: 'o59', text: '「當年只壓了一批，沒有第二批。」', form: 'say', tag: '新' }        // 換掉 o36「只印了一批」（唱片是壓的）
    ],
    h: [
      { id: 'h50', text: '他放下唱針前，先把音量轉小。', form: 'act', tag: '新' },
      { id: 'h51', text: '他先把旁邊的玻璃杯都收走。', form: 'act', tag: '新' },
      { id: 'h52', text: '他先跟隔壁說了聲不好意思。', form: 'act', tag: '新' },
      { id: 'h53', text: '「節拍數到十一，就亂掉了。」', form: 'say', tag: '新' }          // 換掉 h35「數到七」（七拍的流行歌也有）
    ]
  };
  // 句子分兩種（從字面算出來，不另外標）：hintAct＝他做了什麼、唱片長什麼樣（沒開口）；其他＝他開口說的（有「」，或「他說…」）。engine tellOf／pickLine（duel.tell）用
  C.hintAct = (function () {
    var out = [], put = function (h) { if (h && h.id && !/^「/.test(h.text) && !/^他(說|壓低聲音)/.test(h.text)) out.push(h.id); };
    ['c', 'o', 'h'].forEach(function (a) { C.hints[a].forEach(put); C.hintLines.one[a].forEach(put); (C.hintLines.more[a] || []).forEach(put); });
    return out;
  })();
  // 哪一句配得上哪一種唱片（duel.tell；engine hintFacts／pickLine）。沒列＝每一張都配得上。主線審稿 2026-12-23，逐句挑的；試玩的人翻開來笑場的就是這幾種：
  //   江蕙《酒後的心聲》（官方 116 萬張）配「這張只壓了三百張。」、工業噪音配「早餐店的收音機，天天在放這首。」、電子樂配「薩克斯風吹得像在慘叫。」
  //   k＝大家都聽過的（原本的冷門、硬蕊都不到 3 星）；s＝大家會跟著唱的（k，而且是流行／靈魂／搖滾／民謠／嘻哈）；r＝真的沒幾個人聽過的（不是流行，原本經典不到 3 或冷門 5 以上）；
  //   g＝曲風要有其中一種；x＝曲風不能有這些；y0／y1＝年份要在它之後／之前（含）；z＝1 中文唱片才配、0 不是中文唱片才配；no＝不用（翻開封面、看到年份就露餡，或講錯：試壓盤沒有封膜）
  C.hintFit = {
    c1: { k: 1 }, c2: { y1: 2016 }, c3: { s: 1 }, c06: { k: 1 }, c07: { k: 1, y1: 2005 }, c08: { s: 1 }, c09: { s: 1 }, c10: { s: 1 }, c11: { s: 1 }, c12: { y1: 2012 }, c13: { k: 1 }, c14: { k: 1, y1: 2005 }, c16: { k: 1 }, c17: { s: 1 },
    c18: { k: 1 }, c19: { s: 1, z: 1, y1: 1995 }, c20: { s: 1 }, c22: { y1: 1996 }, c23: { g: 'jazz classical blues folk' }, c24: { s: 1 }, c25: { k: 1 }, c26: { no: 1 }, c28: { k: 1 }, c29: { s: 1 }, c30: { s: 1 }, c31: { s: 1 }, c33: { s: 1 },
    c34: { k: 1 }, c35: { k: 1 }, c36: { y1: 1976 }, c38: { s: 1 }, c40: { k: 1, g: 'rock hiphop pop' }, c42: { s: 1 }, c44: { k: 1 }, c45: { k: 1 }, c46: { s: 1 }, c47: { k: 1 }, c48: { k: 1 }, c49: { y1: 2010 }, c54: { y1: 2010 }, c55: { y1: 2010 }, c56: { y1: 2010 },
    c58: { g: 'soul jazz hiphop blues world' , y1: 2000 },
    'c-copycat-2': { k: 1 }, 'c-needle-1': { k: 1, g: 'jazz classical pop soul', x: 'hiphop' }, 'c-skip-2': { k: 1 }, 'c-broke-1': { g: 'rock' }, 'c-broke-2': { g: 'rock' }, 'c-buyer-1': { k: 1 }, 'c-buyer-2': { s: 1 }, 'c-boss-1': { k: 1, y1: 1996 }, 'c-boss-2': { k: 1, y1: 1996 },
    o2: { r: 1 }, o3: { r: 1 }, o5: { r: 1 }, o06: { r: 1 }, o08: { no: 1 }, o09: { r: 1 }, o10: { z: 0 }, o11: { no: 1 }, o12: { r: 1 }, o13: { no: 1 }, o14: { no: 1 }, o16: { r: 1 }, o18: { r: 1 }, o19: { r: 1 }, o21: { r: 1 }, o22: { r: 1 }, o23: { r: 1 }, o24: { r: 1 }, o27: { no: 1 },
    o28: { no: 1 }, o30: { r: 1 }, o32: { z: 0 }, o33: { r: 1 }, o34: { r: 1 }, o35: { r: 1 }, o36: { no: 1 }, o58: { z: 0 }, o59: { r: 1 }, o37: { no: 1 }, o38: { no: 1 }, o40: { no: 1 }, o41: { z: 0 }, o43: { r: 1 }, o45: { r: 1 },
    'o-copycat-1': { z: 0 }, 'o-already-1': { r: 1 }, 'o-broke-1': { r: 1, g: 'rock folk hiphop' }, 'o-broke-2': { r: 1, g: 'rock folk hiphop', y0: 1985 }, 'o-buyer-1': { r: 1 }, 'o-label-1': { r: 1 }, 'o-label-2': { no: 1 }, 'o-critic-1': { r: 1 }, 'o-critic-2': { r: 1 },
    'o-boss-1': { r: 1 }, 'o-boss-2': { y1: 1996 },
    h4: { no: 1 }, h07: { g: 'jazz electronic classical', x: 'pop hiphop' }, h12: { g: 'electronic classical', x: 'pop hiphop' }, h13: { no: 1 }, h14: { g: 'rock jazz', x: 'electronic classical' }, h16: { g: 'rock', x: 'jazz classical' }, h17: { g: 'electronic' }, h18: { g: 'jazz' },
    h19: { g: 'classical electronic jazz' }, h22: { g: 'rock', x: 'electronic jazz classical folk' }, h26: { g: 'jazz' }, h32: { g: 'electronic classical' }, h34: { no: 1 }, h35: { no: 1 }, h53: { g: 'rock jazz' }, h38: { g: 'rock', x: 'jazz classical' }, h40: { g: 'electronic' },
    'h-broke-1': { g: 'rock' }, 'h-broke-2': { g: 'rock' }, 'h-label-1': { no: 1 }, 'h-boss-2': { y1: 1996 }
  };

  // ===================================================================
  // 一次性老闆小提示（每種一輩子只出一次，不擋點擊，5 秒；≤20 字）。鍵＝duel.js hooks.hint(id) 的 id。
  // ===================================================================
  C.coachTips = {
    tip_mirror: '同色比星數，多的扣差額。',
    tip_bluff: '嘴上說百大專輯，手上不一定是。',
    tip_block: '差 2 星以上，剋不動。',
    tip_ace: '名盤 7 星，一場用一次。',
    tip_rounds: '六手沒分勝負，比聲望條剩幾成。',
    tip_lastplay: '上一手留在上面，點一下看唱片資訊。',   // 店主 11-16「打完要把上一手的專輯留在檯面上」；12-10 回饋三：點一下＝那張的唱片資訊（11-17～12-09 是上一手詳情，現在只從「紀錄」進）
    // 11-17 讀牌加難（DESIGN §2.3）：客人會讀你上一手、提示分級、被唬到多扣
    tip_read: '他會記得你上一手怎麼出。',
    tip_half: '這句只說他不出哪一種。',
    tip_none: '這手他不露口風。',
    tip_hit: '被他唬到，多扣 1。'
  };
  C.coachTipWhen = {
    tip_mirror: '第一次同色比星（含同色同星）', tip_bluff: '第一次被唬', tip_block: '第一次剋不動（你或他）',
    tip_ace: '第一次丟名盤', tip_rounds: '第一次打到第 6 手', tip_lastplay: '第一次出現上一手小列（第 2 手；點開＝它的唱片資訊）',
    tip_read: '第一次被他讀到（他照你上一手的應付方式剋你）', tip_half: '第一次看到半指的提示（只說他不出哪一種）', tip_none: '第一次看到不露的提示（這手沒給提示）',
    tip_hit: '第一次被唬到多扣'
  };
  C.coachTipTags = {};
  Object.keys(C.coachTips).forEach(function (k) { C.coachTipTags[k] = '新'; });

  // ===================================================================
  // 對決盤面上的字（§2.2.7；A1 寫字、B1 組句。{x} 由 UI 代入）
  //   結果三行：l1 規則句（counter／countered／blockedYou／blockedHim／mirror／tie）、l2 扣多少（hitE／hitP）、
  //   l3 關鍵字那句（bluff／honest；key 為 null 時用 bluffNoKey／honestNoKey）
  //   {a}＝你出的屬性中文（王牌前面加「王牌」）、{b}／{e}＝他出的、{hint}＝提示屬性中文、{key}＝C.hints 的 key
  //   王牌沒有「不會被剋」了（FIXLIST 2）：王牌被 ≤5 星剋＝差 2 星以上剋不動，走 blockedYou／blockedHim；aceYou／aceHim 刪掉
  //   六手打完（FIXLIST 3）：roundsScore 的 {p}／{e}＝聲望條剩幾 %（over 事件的 pct＝engine.pctPair），{who}＝你／他；兩邊比例一樣（算你贏）用 roundsEven
  // ===================================================================
  C.duelText = {
    hintLabel: '提示', sleeve: '蓋著', rounds: '第 {n}／{max} 手', hp: '聲望', aceSlot: '名盤', aceWord: '名盤',
    he: '他・', you: '你・', slotE: '他丟的', slotP: '你丟的', lastPrefix: '上一手', pileLeft: '他還有 {n} 張',
    counter: '{a}剋{b}，剋中！', countered: '{b}剋{a}，被剋了。',
    blockedYou: '{a}剋{b}，但他高你 2 星以上，剋不動。比星數，', blockedHim: '{b}剋{a}，但你高他 2 星以上，他剋不動。比星數，',
    mirror: '同樣是{a}，比星數，', tie: '一樣大，不扣。',
    hitE: '他 −{n}', hitP: '你 −{n}',
    bluff: '他唬你！『{key}』是{hint}，他出的是{e}。', honest: '『{key}』是{hint}，他照實出。',
    bluffNoKey: '他唬你！提示是{hint}，他出的是{e}。', honestNoKey: '提示是{hint}，他照實出。',
    koWin: '品味勝出', koWinSub: '你贏了【{name}】。', koLose: '聲望歸零',
    roundsOut: '六手打完，比聲望條', roundsScore: '你剩 {p}%，他剩 {e}%：{who}贏', roundsEven: '你剩 {p}%，他剩 {e}%：一樣，算你贏',
    tapOn: '點一下繼續',   // 唬你／剋不動的結果框停住時（店主 11-12：看不清楚被唬了什麼）
    // 讀對了就說出來（第 A 波 4，規劃書三＋四 ①）：剋中他（照實出）結果句前加 readRight；他唬人、你照他真正出的剋中＝seeThrough（取代「他唬你！」那句）
    readRight: '讀對了。', seeThrough: '你看穿了！『{key}』是{hint}，他出的是{e}。', seeThroughNoKey: '你看穿了！提示是{hint}，他出的是{e}。',
    lpAria: '上一手{who}丟的：{t}，點一下看這手細節，按住看唱片資訊',   // 12-10 起不再用（回饋三：小列點一下一律是唱片資訊，讀屏字改拿 lpAriaInfo）；鍵留著（check-content 的鍵表）
    lpAriaInfo: '上一手{who}丟的：{t}，點一下看唱片資訊',   // 上一手小列的讀屏字（店主 11-16；12-10 起每一場都用這句）；{who}＝他／你，{t}＝藝人《專輯》
    // 11-17 讀牌加難（DESIGN §2.3）：結果句不念關鍵字（背對照表沒得背；上面 bluff／honest／seeThrough 那幾句只剩教學那場用）。{e}＝他出的
    //   honestPlain＝他照實（明指；半指＝他沒出他說不出的那色）；bluffPlain＝他唬你；seeThroughPlain＝你剋中他真正那張；
    //   readHit＝他照你上一手的應付方式剋你（clash why read／readHonest），l3 依你上一手：readCounter 照提示剋／readMirror 跟提示同色／readThird 防他唬人
    honestPlain: '他照實出。', bluffPlain: '他唬你！他出的是{e}。', seeThroughPlain: '你看穿了！他出的是{e}。',
    // v9 換花樣（店主 2026-12-22）：唬人的那一手說得出是哪一種騙法——Switch＝他說的跟上一手出的一樣、其實換了；Again＝他說要換、其實還是上一手那一種（clash 事件的 trick；字數跟上面兩句一樣）
    bluffSwitch: '他唬你！他換成{e}了。', bluffAgain: '他唬你！他還是出{e}。', sawSwitch: '你看穿了！他換成{e}了。', sawAgain: '你看穿了！他還是出{e}。',
    readHit: '他讀到你了！他出的是{e}。',
    readCounter: '你上一手照提示剋，他就在等這招。', readMirror: '你上一手跟提示同色，他換了一招。', readThird: '你防他唬人，他偏偏照實來。',
    // 11-17 上一手細節（店主「上一場發生了什麼事的細節還是來不及看清楚，一閃就沒了」；scratchpad v5/recap）：
    //   揭曉後停住等點（tapOn 那行）；點上一手小列＝上一手詳情；頂欄「紀錄」＝這場每一手一行。結果字一律是上面那些結果句（recap.js 經 clashText 重排），這裡只有面板的框字
    //   rcHand／rcOf＝詳情頂列「第 n 手／6」（不限手數的場只寫 rcHand；頂欄的「第 n 手」也是它）；rcAfter＝這手打完雙方的聲望（log 的 pHp／eHp；不單寫「打完」：遊戲裡多指整場，審查 11-17）；rcCounter…rcTie＝紀錄每列的結果詞；rcBluff／rcSaw／rcRead＝籤（＝結果句的唬你／看穿／讀到）
    rcLink: '紀錄', rcList: '這場紀錄', rcListDone: '上一場紀錄', rcCount: '{n} 手', rcAll: '全部', rcEmpty: '第 1 手揭曉後才有紀錄。',
    rcHand: '第 {n} 手', rcOf: '／{max}', rcAfter: '這手打完　你 {p}／{pm}　他 {e}／{em}', rcVs: '對', rcNone: '不扣',
    rcCounter: '你剋中', rcCountered: '被他剋', rcGapYou: '剋不動', rcGapHim: '他剋不動', rcMirrorWin: '比星贏', rcMirrorLose: '比星輸', rcTie: '平手',
    rcBluff: '被唬', rcSaw: '看穿', rcRead: '被讀到',
    rcPrev: '前一手', rcNext: '後一手', rcClose: '關閉', rcCover: '{t}，點一下看唱片資訊'
  };
  C.duelTextTag = '新';
  // 牌桌小抄（點相剋圖打開；店主 11-12）：[左欄, 右欄]，左欄寫全名；duel.js 只把屬性第一個字上色、第二個字黑、剋灰（店主 11-12）
  C.cheatSheet = [['冷門剋經典', '大家都聽過的不稀奇'], ['經典剋硬蕊', '再難入耳也比不過百大專輯'], ['硬蕊剋冷門', '再冷門，碰上真硬的也得低頭'], ['差 2 星以上', '剋不動，比星數']];
  C.cheatSheetTag = '新';
  // 選屬性時相剋圖旁那一行（v5 規劃書第二項的小尾巴；店主 11-15 開工）：{a}＝你選的屬性、{b}＝它剋的、{c}＝剋它的。
  //   duel.js 把屬性第一個字上色、第二個字黑（同小抄）；「剋」綠、「怕」紅＝相剋圖亮的綠箭頭（你剋得到）／紅箭頭（剋你的）
  C.triLegend = '{a}：剋{b}｜怕{c}';
  C.triLegendTag = '新';

  // ===================================================================
  // 規則卡（§2.2.8；「?」小抄與標題畫面共用）。lines＝D §5 規則卡六行，第 6 行照 FIXLIST 2／3 改（tag 店主；畫面上的編號由 UI 加）
  //   foot 的 {normal}／{elite}／{boss}：由 UI 代入 hpText（同一級聲望都一樣寫單一數字，不一樣寫「最小–最大」）
  // ===================================================================
  C.rules = {
    title: '品味生死鬥・規則',
    lines: [
      '每張專輯有經典／冷門／硬蕊三個星數。',
      '每一手，你和他各暗中挑一張專輯、一個屬性，同時亮出。',
      '冷門剋經典、經典剋硬蕊、硬蕊剋冷門：剋中，就用你那個屬性的星數扣他聲望。',   // 店主 11-12：屬性寫全名（畫面上第一個字照屬性色、第二個字黑、剋灰，ui.js rulesHTML）
      '被剋的一方高 2 星以上，剋不動，改成比星數。',
      '沒有相剋就比星數，高的扣差額；一樣大不扣。',
      '提示會暗示他這手的打算，但有些人會唬你。名盤 7 星，一場用一次。打到其中一方聲望歸零為止。'
    ],
    // 第 6 行最後一句（店主 2026-12-22「取消六手的限制」）：現在＝open；還有六手上限的場（改版前開打、還沒打完的那一場，?v9=0 的對照）畫面換回 cap（ui.js rulesHTML）
    end: { open: '打到其中一方聲望歸零為止。', cap: '六手內沒分出勝負，比誰的聲望條剩得多。' },
    why: '為什麼這樣剋：冷門笑經典太大眾，經典壓得住難懂的硬蕊，硬蕊拆穿只是沒人聽過的冷門。',   // 六行下面另起一段（店主 11-12；六行一字不動）
    relics: '發燒配件：自動生效，最多帶三件。',
    // foot[1] 的數字照 C.trial（開局聲望、打贏回幾點）；foot[2]＝品味／底氣（無限試煉升級加的；對決名字列的「品」「底」小籤）
    //   v6 第 2 段（C.repWear）：一般客人回 healNormal、菁英藏家回 heal 分開寫；規則卡 375×548／360×640 一格都沒得多（HEAD 剛好不捲），
    //   這一行只放得下一行 → 「客人 {normal}、傳說藏家 {boss}」拿掉（客人聲望在來客條、對決都看得到；量過留著都會變兩行＝捲 15–31 px）
    foot: ['點專輯再點屬性就出；按住封面看唱片資訊。', RW ? '你開局 ' + C.trial.youHp + ' 聲望（升級會加），打贏回 ' + C.trial.healNormal + '；達人、藏家回 ' + C.trial.heal + '。'
      : '你開局 ' + C.trial.youHp + ' 聲望（升級會加），打贏回 ' + C.trial.heal + '；客人 {normal}、傳說藏家 {boss}。',
      '品味：剋中多扣，客人扣到就多扣；底氣：被扣少扣，最多擋一半。']   // 一行放得下（375 寬）：規則卡四個尺寸不捲動
  };
  C.rulesTag = '新';          // title／relics／foot
  C.rulesLinesTag = '店主';   // lines（六行）
  // hpText：無限試煉的客人聲望（C.trial.guestHp；頁尾 {normal}／{elite}／{boss}）
  C.rules.hpText = { normal: String(C.trial.guestHp.normal), elite: String(C.trial.guestHp.elite), boss: String(C.trial.guestHp.boss) };

  // ===================================================================
  // 序章男子那場的教學（§2.2.10）。A1 寫規則資料：hp／plays／hints／lessons／script／expect；B2（第二波）寫 steps／learned／ui。
  //   他六手照 plays 出（全部都在男子的牌單裡）、提示照 hints（只用帶 D 族詞的句子），課表：比星數 → 冷剋經 → 經剋硬 → 硬剋冷 → 差 2 星剋不動 → 王牌。
  //   你（FIXLIST 11：手牌 5 張；男子的暗手照舊 3 張）：script.hand＝老闆四張、照出牌順序排（第 1–4 手各出一張，第 k 手出第 k 格），draw 空；
  //     起手第 5 張＝特價箱挑的第 1 張（有 script 不洗牌：包包照挑的順序接在四張後面）。每手出掉的那格補牌：第 1 手後補特價箱第 2 張（第 1 格）、
  //     第 2 手後補第 3 張（第 2 格）、之後牌堆空了把丟過的禮物洗回來補第 3、4 格。所以：
  //     - 第 1–4 手要教的那張都還在手上（第 k 格到第 k 手才出、才被換掉）；
  //     - 第 5 手手牌＝[特價箱第 2 張, 第 3 張, 洗回的禮物, 洗回的禮物, 特價箱第 1 張]：engine.blockedChoice 找特價箱的（冷門 ≤3，對他的經典 5 剋不動）。
  //       店主 12-10（v7 試玩回饋二，主線驗收補）：第 5 手也要「拿那張最高的屬性出」→ 劇本帶 top:true：
  //         (a) blockedChoice 先找「冷門是最高軸（並列也算）」的那張（最左），沒有才退回最左那張；
  //         (b) 序章那一箱特價區改擺 冷門色 4 張＋經典、硬蕊各 1 張（engine restock；平常每色 2 張）→ 任挑三張一定挑得到一張冷門最高的（check-content 驗）；
  //     - 第 6 手王牌 KO。挑哪三張、洗回哪兩張都一樣（tutorial.test：三王牌 × 84 種 × 四種點法）。
  //   pick：每手手指指哪張、用哪個屬性（{id, attr}｜'blocked:o'＝engine.blockedChoice(duel,'o')｜'ace'）
  //   expect：每手結果（第 5 手 toP＝5−那張的冷門星，只寫 kind 與 blocked）。前四手他扣 16／16／16 < 18 ≤ 加上第 6 手（12-10 改：每一手出最高軸）
  // ===================================================================
  var TUT_PLAYS = [
    { id: "coldplay|mylo xyloto", attr: 'c' }, { id: "imagine dragons|night visions", attr: 'c' }, { id: "limp bizkit|results may vary", attr: 'h' },
    { id: "老王樂隊|暮夜徐行", attr: 'o' }, { id: "eminem|the eminem show", attr: 'c' }, { id: "katy perry|prism", attr: 'c' }
  ];
  var TUT_HINTS = ['c5', 'c2', 'h2', 'o2', 'c4', 'c2'];
  var TUT_HANDS = {
    // 店主 12-10（v7 試玩回饋二）：每一手都拿那張「最高的屬性」出（並列最高才可以挑；check-content 逐手驗）。三組前四手都是 3＋4＋…＝16 < 18，第 6 手王牌才倒。
    hall: {
      // 第 1 手 Random Access Memories 經典 5（比星數 −3）、第 2 手 甜梅號《金光之鄉》冷門 4（冷剋經 −4）、第 3 手 王菲《浮躁》經典 5（經剋硬 −5）、
      //   第 4 手 Other Aspects 硬蕊 4（硬剋冷 −4；他的冷門 4 沒高 2 星，剋得動）；前四手 16、第 6 手王牌 −5 → 21
      hand: ["daft punk|random access memories", "甜梅號|金光之鄉", "王菲|浮躁", "eric dolphy|other aspects"], draw: [], top: true,
      pick: [{ id: "daft punk|random access memories", attr: 'c' }, { id: "甜梅號|金光之鄉", attr: 'o' }, { id: "王菲|浮躁", attr: 'c' },
        { id: "eric dolphy|other aspects", attr: 'h' }, 'blocked:o', 'ace']
    },
    pearl: {
      // 第 1 手 Gnu High 經典 5（−3）、第 2 手 End for the Beginning 冷門 5（−5）、第 3 手 萬事美妙 經典 4（經典冷門並列 4；−4）、第 4 手 職業 硬蕊 4（冷門硬蕊並列 4；−4）；前四手 16、王牌 −7 → 23
      hand: ["kenny wheeler|gnu high", "菊地雅章|end for the beginning", "百合花 lilium|萬事美妙", "三上寛・古澤良治郎|職業"], draw: [], top: true,
      pick: [{ id: "kenny wheeler|gnu high", attr: 'c' }, { id: "菊地雅章|end for the beginning", attr: 'o' }, { id: "百合花 lilium|萬事美妙", attr: 'c' },
        { id: "三上寛・古澤良治郎|職業", attr: 'h' }, 'blocked:o', 'ace']
    },
    heresy: {
      // 第 1 手 B-2 Unit 經典 5（−3）、第 2 手 角度 冷門 4（經典冷門並列 4）（−4）、第 3 手 Golden Circle 二集 經典 4（經典硬蕊並列 4；−4）、第 4 手 The Oz Tapes 硬蕊 5（−5）；前四手 16、王牌 −5 → 21
      hand: ["坂本龍一|b-2 unit", "大象體操 elephant gym|角度", "ornette coleman|at the \"golden circle\" stockholm, volume two", "裸のラリーズ|the oz tapes"], draw: [], top: true,
      pick: [{ id: "坂本龍一|b-2 unit", attr: 'c' }, { id: "大象體操 elephant gym|角度", attr: 'o' }, { id: "ornette coleman|at the \"golden circle\" stockholm, volume two", attr: 'c' },
        { id: "裸のラリーズ|the oz tapes", attr: 'h' }, 'blocked:o', 'ace']
    }
  };
  var GAP5 = { kind: 'mirrorLose', blocked: 'gap' };
  C.tutorial = {
    hp: 18,
    plays: TUT_PLAYS,
    hints: TUT_HINTS,
    lessons: ['mirror', 'oc', 'ch', 'ho', 'block', 'ace'],
    script: {},
    expect: {
      hall: [{ kind: 'mirrorWin', toE: 3, toP: 0 }, { kind: 'counter', toE: 4, toP: 0 }, { kind: 'counter', toE: 5, toP: 0 },
        { kind: 'counter', toE: 4, toP: 0 }, GAP5, { kind: 'mirrorWin', toE: 5, toP: 0 }],
      pearl: [{ kind: 'mirrorWin', toE: 3, toP: 0 }, { kind: 'counter', toE: 5, toP: 0 }, { kind: 'counter', toE: 4, toP: 0 },
        { kind: 'counter', toE: 4, toP: 0 }, GAP5, { kind: 'counter', toE: 7, toP: 0 }],
      heresy: [{ kind: 'mirrorWin', toE: 3, toP: 0 }, { kind: 'counter', toE: 4, toP: 0 }, { kind: 'counter', toE: 4, toP: 0 },
        { kind: 'counter', toE: 5, toP: 0 }, GAP5, { kind: 'mirrorWin', toE: 5, toP: 0, blocked: 'gap' }]
    },
    // ---- 以下 steps／learned／ui 由 B2 寫（§2.5.5）：六手各教一件事；FIXLIST 11（H2）改成「點那張 → 點那個屬性（＝丟）」 ----
    //   'card:pick'＝這一手 script[tier].pick 那張的封面、'pick'＝那張那個屬性的屬性鈕（tutorial.js stepsFor 代入：{id,attr}→card:id:<id>／chip:id:<id>:<attr>、
    //   'blocked:o'→card:／chip:blocked:o、'ace'→card-ace／chip-ace）。allow.pick：點那張那步＝只放行那張；點屬性那步（allow.throw）＝只放行那一顆。
    //   點那張那步（v5 手風琴）：手牌疊著，洞與手指指那張露出來的那一條；點了就在那張打開，下一步指屬性鈕。
    //   每手：（說明）→ 點那張 → 點那個屬性（丟出去）→（結算浮框出現時講，target 含 result）。learn＝這步做完就學到哪張小卡。
    //   bump（店主 12-13，v9 回饋六「教相剋的時候 讓牌去碰被剋的那張牌」；只給結算時講的步驟，tutorial.js stepBump）：
    //     'hit'＝牌桌上你那張滑過去撞他那張（剋中：他那張晃、歪、縮一點、暗下去去色，再回來）；'bounce'＝撞上去彈回來、他那張不動（剋不動）。
    //     ▼ 等動畫做完才亮；動畫中點一下＝直接做完。字一個都沒動。
    //     帶 bump 的那一手，結果框不往上蓋兩張封面底下寫屬性與星數的那一行（b3＝「他・經典 5」對「你・冷門」幾星）（放不下改往下長；duel.js placeCall0、tutorial.js calloutLow）。
    //     h4（指相剋圖那一步）不演（A1b：圖只有 60 px 看不出誰撞誰，唱盤前 T6 才剛演過同樣的三連撞）
    //   第 1 手前一句說明提示；第 1 手結算後老闆點破關鍵字一次（提示 c5「他把那張百大專輯擦得發亮。」→「百大專輯」＝經典；規劃書，不是 D，列 §5.7）。
    steps: [
      { id: 'm1', kind: 'say', target: ['e-hint'], text: '上面這句是提示，暗示他這手要出什麼。', bubble: 'below', tag: '新' },
      { id: 'm2', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, text: '先出這張：點一下。', bubble: 'above', tag: '新' },
      { id: 'm3', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, text: '他炫百大專輯，你也拿百大專輯：比星數。', bubble: 'above', tag: '新' },
      { id: 'm4', kind: 'say', target: ['result'], text: '同色比星數，多的扣差額。', learn: 'L1', tag: '新' },
      { id: 'm5', kind: 'say', target: ['result'], text: '『百大專輯』就是經典。提示裡會藏這種字。', tag: '新' },
      // v5（店主 11-12）：第 2–5 手「讀提示（說明）→ 講道理（點牌）→ 出牌（點屬性）→ 結算再講一次」
      { id: 'k0', kind: 'say', target: ['e-hint'], text: '『紀念版』：他要拿大家都聽過的壓你。', bubble: 'below', tag: '新' },
      { id: 'k1', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, tri: ['oc'], text: '大家都聽過的，不稀奇。出這張。', bubble: 'above', tag: '新' },
      { id: 'k2', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, tri: ['oc'], text: '出冷門。', bubble: 'above', tag: '新' },
      { id: 'k3', kind: 'say', target: ['result'], bump: 'hit', text: '剋中！冷門剋經典，用你那顆星扣他。', learn: 'L2', tag: '新' },
      { id: 'c0', kind: 'say', target: ['e-hint'], text: '『噪音』：他要拿難懂的嚇你。', bubble: 'below', tag: '新' },
      { id: 'c1', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, tri: ['ch'], text: '再難入耳，也比不過百大專輯。出這張。', bubble: 'above', tag: '新' },
      { id: 'c2', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, tri: ['ch'], text: '出經典。', bubble: 'above', tag: '新' },
      { id: 'c3', kind: 'say', target: ['result'], bump: 'hit', text: '經典剋硬蕊：百大專輯是時間淬煉過的。', learn: 'L3', tag: '新' },
      { id: 'h0', kind: 'say', target: ['e-hint'], text: '『自主發行』：他要拿沒人聽過的唬你。', bubble: 'below', tag: '新' },
      { id: 'h1', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, tri: ['ho'], text: '沒人聽過，不代表厲害。出這張。', bubble: 'above', tag: '新' },
      { id: 'h2', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, tri: ['ho'], text: '出硬蕊。', bubble: 'above', tag: '新' },
      { id: 'h3', kind: 'say', target: ['result'], bump: 'hit', text: '硬蕊剋冷門：稀有，不等於有料。', learn: 'L4', tag: '新' },
      // 指相剋圖（結算時講：target 含 result，洞連相剋圖一起框、三條箭頭都亮）
      { id: 'h4', kind: 'say', target: ['result', 'tri'], tri: ['oc', 'ch', 'ho'], text: '他炫哪一種，你就拿剋它的那種回。', tag: '新' },
      { id: 'b0', kind: 'say', target: ['e-hint'], text: '這次是真正的百大專輯。', bubble: 'below', tag: '新' },
      { id: 'b1', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, tri: ['oc'], text: '拿特價箱這張冷門，戳戳看。', bubble: 'above', tag: '新' },
      { id: 'b2', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, tri: ['oc'], text: '出冷門。', bubble: 'above', tag: '新' },
      { id: 'b3', kind: 'say', target: ['result'], bump: 'bounce', text: '差太多了：他高你 2 星以上，戳不動。', learn: 'L5', tag: '新' },
      { id: 'b4', kind: 'say', target: ['result'], text: '剋不動，就改比星數。', tag: '新' },
      { id: 'a1', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, text: '最後一手。丟名盤：7 星，一場用一次。', bubble: 'above', tag: '新' },
      { id: 'a2', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, text: '丟！', bubble: 'above', tag: '新' },
      { id: 'a3', kind: 'say', target: ['result'], learn: 'L6', tag: '新',
        text: { hall: '同色比星數，7 比 2，他 −5。', pearl: '冷門剋經典，名盤 7 星，他 −7。', heresy: '經典剋硬蕊，但你高 2 星以上，剋不動：他 −5。' } }   // a3.heresy：COPY-04 照結果句的講法、寫出扣多少（tutorial.test 對 toE）
    ],
    learned: { L1: '同色比星數', L2: '冷門剋經典：大家都聽過的不稀奇', L3: '經典剋硬蕊：經得起時間', L4: '硬蕊剋冷門：稀有不等於有料', L5: '差 2 星以上：剋不動', L6: '名盤 7 星，一場用一次' },
    // 唱盤前（只在「看向老闆」那條路；三人站定後、遇敵前）：老闆攤開猜歌那三張（三軸各 7 星），一句亮一條箭頭（店主 11-12，v5 教學 A 案）
    //   lit：'all'＝三張各亮自己那一色；tri：亮哪幾條箭頭（'oc' 冷→經、'ch' 經→硬、'ho' 硬→冷）；三張的小字＝C.aceGloss
    //   牌撞牌（店主 12-13，v9 回饋六）：有 tri 的句子，箭頭先亮、剋人的那張再滑過去撞被剋的那張，一條箭頭撞一次、照 tri 的順序（T6 三條依序各撞一次）；
    //     畫面 ui.js tutIntroPanel（tutorial.js DipLabTut.bump）。六句的字一個都沒動，也沒有加欄位
    intro: {
      who: '老闆',
      lines: [
        { id: 'T1', text: '「這三張，各據一座山頭。」', lit: 'all' },
        { id: 'T2', text: '「其實每張唱片三種都有，只是有高有低。」', lit: 'all' },
        { id: 'T3', text: '「冷門剋經典：大家都聽過的，碰上沒幾個人聽過的，就輸了。」', tri: ['oc'] },
        { id: 'T4', text: '「經典剋硬蕊：再難入耳，也贏不了大家都聽過的專輯。」', tri: ['ch'] },
        { id: 'T5', text: '「硬蕊剋冷門：只是沒幾個人聽過，碰上真正難入耳的，就輸了。」', tri: ['ho'] },
        { id: 'T6', text: '「他炫哪一種，你就拿剋它的那種回他。」', tri: ['oc', 'ch', 'ho'], lit: 'all' }
      ]
    },
    introTag: '新',
    ui: { who: '老闆', learnedPrefix: '學會了：', wrong: '先點我指的這裡。', skipTut: '跳過教學', replay: '重看教學', learnedTitle: '學會的規則' },
    uiTag: '新'
  };
  ['hall', 'pearl', 'heresy'].forEach(function (t) {
    var H = TUT_HANDS[t];
    C.tutorial.script[t] = {
      plays: TUT_PLAYS.map(function (p) { return { id: p.id, attr: p.attr }; }), hints: TUT_HINTS.slice(),
      hand: H.hand.slice(), draw: H.draw.slice(), top: !!H.top,
      pick: H.pick.map(function (p) { return typeof p === 'string' ? p : { id: p.id, attr: p.attr }; })
    };
  });

  // ===================================================================
  // 店裡熱點的一句話、來客、台北地圖預告（ui.js 讀這些鍵，沒有的鍵就不出那句）。來源標記在 shopLineTags（同形狀）。
  // ===================================================================
  var RAW_SHOP = {
    cat: L('……喵。', '新'),
    poster: L('冷門剋經典，經典剋硬蕊，硬蕊剋冷門。', '新'),   // 公告：點了開規則卡
    locked: L('這間還沒開。', '新'),
    binBusy: L('打完再翻。', '店主'),                           // 序章／對決中點箱子（D §6）
    ownerHint: {
      title: L('外面雨大，進來坐。', '新'),
      scene: L('慢慢看，不趕你。', '新'),
      night: L('客人一個一個來。', '新'),
      duel: L('先看提示那句。', '新'),
      reward: L('收好，別折到封套。', '新')
    },
    // 換王牌（店主 11-13）：換完、選同一張、打過第 1 位之後點老闆（不給換了）
    aceDone: L('好，換這張。送你的也一起換了。', '新'),
    aceSame: L('那就照舊。', '新'),
    aceLater: L('想換名盤？下一趟開門前再說。', '新'),
    aceKeep: L('好，就帶這張。', '新'),                          // 頂點卡試做（?apex=1）：同一派換另一張頂點卡（送的四張沒換）
    aceLockedSay: L('這張還沒到手。打贏傳說藏家再說。', '新'),      // 解鎖制（店主 11-16）：換到鎖住的派／沒收到的頂點卡（畫面已經擋，保險）
    // 第 1 句講對戰台（第 A 波 1：客人走過去等你，你走過去／點對戰台就開打；審查 A-11）；第 4 句：移出包包只能在兩位客人之間去櫃檯賣給老闆
    //   （第 A 波 5；店主 11-16「就是 Monster Train 的方式」）——這四句是老闆自己講的，用「我」（審查 A-13）
    nightIntro: [L('客人在唱盤台等，走過去就開打，輸了才停。', '新'), L('客人跟剛才那位不一樣，有時會唬你。', '新'), L('贏了有錢，兩位客人之間可以去箱子買唱片。', '新'),
      L('用不到的唱片，拿來櫃檯，我半價收。', '新')],
    // 第 A 波：險勝（剩 1–2 聲望贏下，大章換「險勝！」時老闆補一句）；櫃檯交還老闆送的／櫃裡帶來的（$0）那一下老闆說的
    closeWin: L('好險，差一點就輸了。', '新'),
    reclaimGift: L('送你的，我先收回來。', '新'),
    reclaimSeed: L('你自己帶來的？我先替你收著。', '新'),
    bin: L('點封面看資訊、試聽。', '新'),
    booth: L('挑一張你唱片櫃裡的，放來聽聽。', '新'),
    boothEmpty: L('唱片櫃還空著。贏一場再來聽。', '新'),
    titleHint: L('點店裡的東西看看：牆上的唱片、箱子、試聽機', '新'),
    taipeiHere: L('你在這', '新'),
    taipeiNote: L('其他店還沒開。之後一家一家開，每家的箱子、客人、老闆都不一樣。', '新'),
    taipeiLink: L('出門看看（台北地圖・預告）', '新'),
    backToShop: L('回店裡', '新'),
    // 你家（聆聽室，v5 第六項第三期第一步）：台北地圖的小房子、房間的頂欄與面板、唱片架、唱盤、控制台（頻率光譜的星圖）、想要清單
    homeBtn: L('你家', '新'),
    homeTitle: L('你家', '新'),
    homeSub: L('聆聽室', '新'),
    homeNote: L('點唱片架、唱盤、控制台，會走過去打開。', '新'),
    homeEmpty: L('唱片架還空著。推門玩一趟，帶走的唱片會擺在這裡。', '新'),
    homeShelf: L('唱片架', '新'),
    homeDeck: L('唱盤', '新'),
    homeConsole: L('控制台', '新'),
    homeShelfSub: L('點封面看唱片資訊，按「放唱盤」就放來聽。', '新'),
    homeDeckSub: L('挑一張放上唱盤。放完接下一張收藏。', '新'),
    homeDeckEmpty: L('唱片架還空著，唱盤沒東西放。', '新'),
    homePut: L('放唱盤', '新'),
    homeOnDeck: L('放上唱盤：《{album}》', '新'),
    homeStop: L('停', '新'),
    homeNow: L('唱盤上', '新'),
    homeIdle: L('唱盤空著。點唱盤挑一張來放。', '新'),
    homeWantN: L('想要清單 {n} 張', '新'),
    homeWant: L('《{album}》加進想要清單。', '新'),
    homeWantAgain: L('《{album}》已經在想要清單裡。', '新'),
    homeTuneFail: L('控制台開不起來，等一下再試。', '新'),
    homeTuneLoading: L('控制台開機中…', '新'),
    homeTuneBack: L('回房間', '新'),
    // 一檔貨（第 B 波 SPEC-B §3.7）：第一次在兩位客人之間換過貨（save.seen.lotHint）；第一次碰到全卡池那一檔（save.seen.lotAll，第 2 輪開頭）
    lotHint: L('每位客人走了，每一箱都換上新的一排；打完傳說藏家，整批貨換新。', '新'),   // 驗收：原本「換幾張」，實際每箱整排換
    lotAll: L('新的一批到了，這批是從倉庫深處挖出來的。', '新'),
    // 今日推薦（SPEC-B §4.6）：當天第一次到標題、或兩位客人之間還沒收（一趟一次）
    dailyNew: L('今天幫你留了一張，放在試聽機。', '新')
  };
  C.shopLines = pick(RAW_SHOP, 't');
  C.shopLineTags = pick(RAW_SHOP, 'g');
  C.shopLineWho = { cat: '店貓', poster: '老闆', locked: '（畫面字）', binBusy: '老闆', ownerHint: '老闆', nightIntro: '老闆', bin: '老闆', booth: '老闆', boothEmpty: '老闆',
    aceDone: '老闆', aceSame: '老闆', aceLater: '老闆', aceKeep: '老闆', aceLockedSay: '老闆', closeWin: '老闆', reclaimGift: '老闆', reclaimSeed: '老闆',
    titleHint: '（畫面字）', taipeiHere: '（畫面字）', taipeiNote: '（畫面字）', taipeiLink: '（畫面字）', backToShop: '（畫面字）',
    homeBtn: '（畫面字）', homeTitle: '（畫面字）', homeSub: '（畫面字）', homeNote: '（畫面字）', homeEmpty: '（畫面字）', homeShelf: '（畫面字）', homeDeck: '（畫面字）',
    homeConsole: '（畫面字）', homeShelfSub: '（畫面字）', homeDeckSub: '（畫面字）', homeDeckEmpty: '（畫面字）', homePut: '（畫面字）', homeOnDeck: '（畫面字）', homeStop: '（畫面字）', homeNow: '（畫面字）', homeIdle: '（畫面字）',
    homeWantN: '（畫面字）', homeWant: '（畫面字）', homeWantAgain: '（畫面字）', homeTuneFail: '（畫面字）',
    homeTuneLoading: '（畫面字）', homeTuneBack: '（畫面字）', lotHint: '老闆', lotAll: '老闆', dailyNew: '老闆' };

  // 經濟介面的字（B3 用；{x} 由 UI 代入；${n} 的 $ 是錢的符號，{n} 一律代入千分位字串 engine.moneyText(n)：$1,200）
  C.shopUi = {
    money: '${n}',
    binTitle: '{label}',
    buy: '買 ${n}',
    noMoney: '錢不夠',
    giftTag: '老闆送的',             // 老闆送的（王牌那組四張；engine.isGift）：包包面板、櫃檯「賣給老闆」的小籤（交還老闆，$0）
    seedTag: '櫃裡帶來',             // 從唱片櫃帶來的種子（engine.isSeed）：包包面板、櫃檯「賣給老闆」的小籤（交還老闆，$0）
    bought: '《{album}》進背包，−${n}',
    sold: '《{album}》賣掉，+${n}',
    relicTitle: '櫃檯的配件',
    relicFull: '配件最多三件：先賣一件，半價 ${n}',
    relicBought: '拿到「{name}」，−${n}',
    bargainTitle: '特價區',
    bargainPrompt: '（挑三張。）',
    bargainTake: '收下這三張',
    bargainBuy: '買下 ${n}',                                      // {n}＝挑的那幾張特價加起來（engine.bargainPriceOf；每張 $100／200／300）
    bargainEach: '${n}',                                          // 特價箱每張封面下的價（engine.bargainPriceOf）
    bargainEmpty: '特價區賣完了，下一輪再補。',
    // 一檔貨（第 B 波 SPEC-B §3.7）：抽屜空箱兩種字照 engine.lotLeft 選；C.lot.on false 時用舊字 binEmptyRound
    binEmptyLot: '這一箱賣完了，打完傳說藏家換新。',
    binEmptyRound: '這一箱賣完了，下一輪再補。',
    // 想要清單（SPEC-B §5.3）：抽屜稀有度籤旁的小籤；第一次上架的吐司（{bin}＝店裡箱子的英文名牌＋中文，例「JAZZ（爵士）」；
    //   多張用 wantOnShelfN，{bins}＝幾個箱子的英文名牌「JAZZ、SOUL」；驗收：只講中文箱名對不上店裡的名牌、多張沒說在哪）
    wantTag: '你想要的',
    wantOnShelf: '你想要的《{album}》上架了，在{bin}箱。',
    wantOnShelfN: '你想要的 {n} 張上架了：{bins}。',
    close: '關閉',
    earned: '+${n}',
    // B3 econ.js 用到的字（notes-B3 請求 7；econ.js 有同字後備）
    bag: '背包 {n} 張',                 // 包包不限張數（店主 11-16）：只寫張數，不寫上限（抽屜標題、來客包包條、領獎面板）
    binEmpty: '這一箱賣完了，下一位來之前換一批。',   // 一檔貨（SPEC-B §3.7）：這一檔這一箱還有貨（沒貨了＝binEmptyLot）
    owned: '背包裡有了',
    relicSell: '賣這件',
    relicSold: '「{name}」賣掉，+${n}',
    relicEmpty: '櫃檯的配件賣完了，下一輪再補。',
    relicMoneyShort: '錢不夠：先賣一件，半價 ${n}',
    relicSellFirst: '先賣一件',
    bargainHint: '挑一到三張',                                     // 特價箱（之後買）還沒挑時的鈕
    bargainFree: '這次免費',                                       // 序章／開局挑三張：每張的特價劃掉
    prev: '上一張',
    next: '下一張',
    infoAria: '唱片資訊、試聽',
    // 櫃檯賣給老闆（第 A 波 5；店主 11-16「要去櫃檯賣給老闆才能移出包包，這也是在局中備戰時發生，就是 Monster Train 的方式」）：
    //   移出包包只走櫃檯（engine.choose sell＋sellQuote）；櫃檯抽屜兩個分頁「配件／賣給老闆」。一般唱片半價；老闆送的、櫃裡帶來的交還老闆（$0）
    relicTab: '配件', sellTab: '賣給老闆',
    sellTitle: '賣給老闆',
    sellNote: '半價收。老闆送的、帶來的交還老闆。',
    sellAsk: '賣掉《{album}》？',            // 點一張：底下那條先問一次
    sellGo: '賣給老闆 +${n}',
    reclaimAsk: '把《{album}》交還老闆？',
    reclaimGo: '交還老闆',
    reclaimTag: '交還老闆',                  // 送的／種子那格封面下的字（不寫錢）
    reclaimed: '《{album}》交還老闆',          // 吐司
    sellNo: '算了',
    sellInfo: '唱片資訊',                    // 賣給老闆：選了一張，底下那條旁邊的小鈕（開唱片資訊、試聽；審查 A-8）
    bagSellMin: '除了名盤，至少留 {n} 張。',   // {n}＝engine.CFG.handSize（engine 'bagMin'）
    goCounter: '去櫃檯賣唱片',               // 箱子／特價箱錢不夠：鈕下面的小字（買唱片時不能順手賣，engine 'counterOnly'）
    // 包包面板（來客畫面點「包包」）：只看、點封面開唱片資訊；說明那行指去櫃檯
    bagNote: '不要的唱片可拿去櫃檯賣。',
    bagSellHint: '背包越塞越滿？拿去櫃檯賣給老闆，半價。'   // 一次性提示（save.seen.bagSell）：兩位客人之間、包包 10 張以上，老闆頭上閃一下＋吐司
  };
  C.shopUiTag = '新';

  // ===================================================================
  // 從唱片櫃挑牌開局（店主 11-13；SPEC 從唱片櫃挑牌開局）：唱片櫃分「擁有」（我的收藏）與「認識」；第二趟起開局從收藏挑最多 3 張種子，
  //   其餘老闆送的、特價箱補；每一趟結束從這一趟進過包包、客人掉落的唱片帶走一張（店內取得：金框）。{x} 由畫面代入
  //   掉落旁白（店主句）在 C.script.drop；賣回擋種子的字在 C.shopUi（seedTag／seedNoSell）
  // ===================================================================
  C.seeds = {
    ui: {
      pickTitle: '從唱片櫃帶唱片來開局',
      pickSub: '開局 {n} 張：你帶的，加上老闆送的補滿（最多帶 {max} 張）',   // n＝老闆送的那組幾張（4）；這次王牌那組不列（照樣會送，審查 #3）
      pickCount: '{n}／{max}',
      pickTake: '帶這張',
      // 開局五張自己挑（店主 2026-12-26「老闆送的就是在唱片櫃給玩家挑，而不是挑完後才自動補進包包」；ui.js pick5Flow）：老闆送的跟自己的收藏擺在同一頁
      p5Title: '挑五張開局',
      p5Sub: '自己的最多 {max} 張。點一下挑選，按住看資訊。',
      p5Gift: '老闆送的',
      p5Own: '我的收藏',
      p5Go: '就這五張 ▸',
      p5Left: '還差 {n} 張',
      p5All: '老闆這五張都帶 ▸',
      p5Fill: '剩下用老闆的',
      p5Clear: '重挑',
      p5Full: '五張滿了，先拿掉一張。',
      p5OwnFull: '自己的最多 {max} 張，先拿掉一張。',
      picked: '✓ 帶了',
      pickGo: '就這幾張 ▸',
      pickNone: '先不挑',
      pickAll: '全部',
      pickEmpty: '這個顏色最強的，還沒有收藏。',                   // 篩選＝那一色是這張最高的（平手兩色都算，審查 #8）
      pickFull: '最多帶 {max} 張。先取消一張。',
      pickFullToast: '已經帶滿 {max} 張，先取消一張再換。',   // 滿了還點：吐司（面板捲到下面也看得到，審查 #4）
      keepTitle: '這一趟帶走一張',
      keepSub: '收進「我的收藏」，下一趟可帶。',
      keepPick: '帶走這張',
      keepCount: '{n} 張可以挑：進過背包的、客人掉的',
      keepLater: '先不帶',
      keepDone: '《{album}》收進「我的收藏」了',
      keepNone: '這一趟的唱片都收藏過了。',
      fromBag: '進過背包',
      fromDrop: '客人掉的',
      shelfOwn: '我的收藏 {n} 張',
      shelfOwnSub: '可帶來開局。',
      shelfOwnEmpty: '還沒有收藏。每一趟可帶走一張。',
      shelfKnown: '認識過 {n}／{total}',
      shelfKnownSub: '客人出的、你收的、老闆送的都算。',            // 360／375 寬也排一行（審查 #9）
      // 「認識」的說法（唱片櫃＝「我的收藏」＋「認識過」兩段；沒收的只是認識，不能帶來開局，審查 #5）。包包不限張數之後沒有「挑一張拿出來」（店主 11-16）
      rewardNote: '點封面看唱片資訊、試聽。沒收的也都算認識了。',
      stakeSkipSub: '也算認識了',
      storeTag: '店內取得',
      // 主站頻率光譜「帶去店裡對決」帶來的那張（v5 第六項第一期）：下一趟開局挑種子排第一、預設勾好；不用擁有，用一次就沒了（不進戰鬥規則、不動平衡）
      pickBrought: '帶來的',                                            // 挑種子面板那張封面左上的小籤
      bringToast: '《{album}》在櫃檯等你：下一趟開局可以帶來',          // 標題畫面吐司（網址 ?card= 收下時）
      bringToastFirst: '《{album}》在櫃檯等你：先跟老闆走一趟，下一趟帶來',   // 第一次玩（接著是序章，序章那一趟不挑種子）
      bringMissing: '店裡沒有這張唱片。',                                 // ?card= 查不到或是王牌（帶不進來）
      bringLegend: '《{album}》是傳奇唱片，帶來太好打，店裡不收；史詩以下都能帶。',   // ?card= 是傳奇（主線 M2：不收；史詩照帶）
      // 存檔唯讀（第 B 波 SPEC-B §2.1、附錄 A）：標題 lb-foot 一行；兩個都有只出 migrateFail
      migrateFail: '存檔升級失敗，這次不存檔，請重新整理。',      // 卡片 id 換 catalogId 那一步丟例外（整份唯讀、不覆寫）
      poolMissing: '唱片沒載完，這次不存檔，請重新整理。'   // cards-pool.js 沒載到（C.poolLoaded false）
    }
  };
  C.seedsTag = '新';

  // ===================================================================
  // 今日推薦集點卡（第 B 波 SPEC-B §4；店主 11-16「每日上線可收到推薦新專輯，蒐集一週給獎勵」）：每天第一次來，老闆在試聽機留一張你還沒認識的；
  //   收下＝擁有（唱片櫃 src daily）、蓋一格；滿七格三選一換一張史詩（不給傳奇：帶上場太好打，主線 M2）。不必連續、不歸零。{x} 由畫面代入
  // ===================================================================
  C.daily = {
    title: '今日推薦',
    hint: '每天第一次來，我留一張你還沒認識的唱片在這裡。收下就是你的，下一趟可以帶來店裡；蓋滿七格，換一張好盤。',   // 第一次打開（save.seen.dailyHint）
    take: '收下',
    taken: '收進唱片櫃了',
    tomorrow: '明天再來，我再幫你留一張。',          // 收過之後那顆鈕的灰字（老闆第一人稱，跟 hint 同一個口吻；驗收）
    none: '今天店裡沒有你還沒聽過的了。',             // 沒候選（E.dailyPick 回 null）
    stamps: '集點卡 {n}／7',
    firstStamp: '見面禮',                          // 第一格角落小字（第一次建立先送一格；新玩家也有，所以不寫「老客人」；驗收）
    claim: '換獎勵',
    claimTitle: '挑一張帶回家',
    claimed: '收進唱片櫃，下一趟可帶。',          // 換完的吐司
    titleChip: '今日推薦：《{album}》'                // 標題 lb-foot 的小籤（沒收時；收過＝stamps）
  };
  C.dailyTag = '新';

  // 結算（這一趟結束）：「走到第 23 位・最多連贏 12 位・收了 9 張」（店主 11-12）；標題畫面的紀錄「最遠：第 23 位」
  C.summary = { title: '試煉結束', reached: '走到第 {n} 位', streak: '最多連贏 {n} 位', taken: '收了 {n} 張', wins: '贏了 {n} 位', none: '這一趟沒收唱片',
    best: '最遠：第 {n} 位', newRecord: '新紀錄', checkpoints: '中繼點：第 {list} 位', again: '再挑戰一趟',
    more: '還有 {n} 張，點了開唱片櫃',                 // 結算那面牆只排一排，多的收成「+N」那格（讀屏念這句）
    // 差一點摘要（第 A 波 4，規劃書三＋四「都是真的資訊，不造假」）：走到的那一列後面的小籤；輸掉那場他剩的聲望與翻盤那一手
    toBreak: '差 {n} 位破紀錄', closeHp: '他只剩 {n} 聲望', flipBy: '第 {k} 手被{e}剋{p}翻盤', flipAt: '第 {k} 手被他翻盤' };
  C.summaryTag = '新';

  // ===================================================================
  // 第 C 波：獎勵與店內攤位（店主 11-16「全部開始做吧」；規格 scratchpad v5/wave-c SPEC-C；engine.js WAVEC 是同一份預設、全關，wcCfg 逐層合併）
  //   loot  每打贏一位一般／菁英：戰利品列（三張蓋牌挑一、不收 +$200；15% 金邊盤、6% 紅包）
  //   chest 打贏藏家：寶箱（三張；8% 鎮店盤格〔九第二波前＝金邊盤〕、30% 金邊；連 5 箱沒有鎮店盤格下一箱必有，跨趟）；藏家帶的頂點卡照 #465 直接收下，寶箱不放頂點卡
  //   stall 每打完一輪：今天的攤位二選一（花錢站每組最多 1、四站至少一個藍框；第一趟固定；中繼點多市集＋錄音室；這一趟第 30 位起 35% 踢館帖）
  //   safety 新手保底（上一趟沒到第 10 位：第 1 位輸了免費重打一次）；draft 中繼點開局快速選秀（null＝照公式）
  //   撿來的盤（戰利品列、寶箱、挖寶攤、倉庫、寄賣領回、選秀收的）櫃檯賣回一律＝不收的錢（$200）；樂歷 C 波只記帳（save.lexpBank），D 波一次入帳
  //   ui：畫面字（{n} 等由畫面代入；錢先 E.moneyText）
  // ===================================================================
  // 驗收修正（2026-11-17，D2）：新帳號第一趟一定有新手保底（ui createRun），帶保底量新手到第 10 位 33.5%（≤33% 不過）；
  //   多的幾點幾乎全來自戰利品列的錢（不收、紅包；全歸 0＝28.2%）→ 不收 $400→$200（寶箱、挖寶攤同；撿來的賣回照「＝不收」也是 $200）、紅包 12%→6%：31.9%
  C.waveC = {
    loot: { on: true, n: 3, gold: 0.15, packet: 0.06, packetCash: 0.7, packetLexp: 15, skipCash: 200 },
    chest: { on: true, n: 3, apex: 0.08, gold: 0.30, pity: 5, dareN: 4, dareCash: 5000, skipCash: 200, sure9: true },   // sure9：新牌桌那一趟，木箱至少一張好貨、至少一張會讓背包變強（v143）
    pools: { goldPlus: 2, goldMin: 10, goldCap: 12, goodPlus: 1, goodMin: 9, goodCap: 12, powerMin: 6, powerCap: 11, colorMin: 30 },
    stall: {
      on: true,
      weights: { dig: 3, trade: 2, gear: 2, snack: 2, gig: 2, promo: 2, fortune: 1.5, consign: 1, home: 1 },
      unlock: { promo: 10, consign: 15, dare: 30 },               // promo／consign 看 max(最遠紀錄, 剛打完第幾位)；dare 只給解鎖階梯顯示（出不出照 dare.from）
      first: [['dig', 'fortune'], ['warehouse', 'home']],          // 第一趟（每一趟打完第 5 位）固定；後面再接錄音室（宵夜換窗邊算命，§14-4）
      paid: ['trade', 'gear', 'gig'], blue: ['gig', 'promo', 'home'],   // 花錢站每組最多 1 個；四站至少一個藍框（樂歷站）
      leaveCash: 1000, reroll: 500, skipCash: 200, tradeN: 3, gearN: 2, gearPrice: 3000, snackHp: 3,
      gig: { base: 3000, step: 1000, lexp: 20, keep: 4000 },       // 第 k 張 $3,000＋$1,000×(k−1)，整趟累計；keep＝「買到剩 $4,000」
      promoN: 3, promoLexp: 10, homeLexp: 30, demoLexp: 15, consignRounds: 2,
      market: { cards: 6, gear: 3, bag: { price: 2500, n: 3, apex: 0.06, max: 1 } },
      dare: { from: 30, p: 0.35, tough: { atk: 1 }, tank: { hp: 4 } },   // from 看「這一趟剛打完第幾位」，不看最遠紀錄
      // v6 第 7 條 挖寶攤盲挑（店主 11-28「挖寶箱翻盤只能抽一張，而且最好是王牌等級，選定後才揭曉答案」）：三張蓋著、背面露顏色（＋金邊），只能挑一張、挑了才翻、不能再翻；
      //   star＝每張背面那色至少 5 星（一般唱片最高 5 星；王牌 7 星是老闆送的那張，不進攤）；那色那池少於 min 張就降戰力門檻；est＝策略估值的樣本張數（sim 量法：scratchpad v6/s1/dig.md）
      blind: { on: true, star: 5, min: 12, est: 8 },
      name9: 3,                                                    // v143 新牌桌那一趟：那一色對得上攤名的有這麼多張以上，就一定從裡面抽（0＝照舊只是權重 ×3；engine digDeal）
      digNames: [                                                  // 攤名＝曲風／地區 ×3（不是篩選）；lit＝店裡跟著亮的箱（shops/dip.json prop id）
        { id: 'jazzTeacher', genres: ['jazz'], lit: ['crate-jazz'] },
        { id: 'bandRoom', genres: ['rock'], lit: ['isl-0a'] },
        { id: 'djAbroad', genres: ['electronic', 'hiphop'], lit: ['isl-0b', 'isl-1b'] },
        { id: 'oldRadio', region: ['tw', 'zh'], lit: ['crate-tw'] },
        { id: 'grandpa', genres: ['pop', 'soul', 'blues'], y9: 1979, r9: 'xx', lit: ['isl-1a', 'winbin'] },   // y9／r9：新牌桌那一趟「西洋老歌」只收 1979 以前、西洋的
        { id: 'classicalStudy', genres: ['classical'], lit: ['isl-2b'] },
        { id: 'backpacker', genres: ['world'], lit: ['isl-3a'] },
        { id: 'closedShop', lit: [] }],                            // 不加權
      // 第 I 波 I-3a 市集（店主 11-20：「中間的市集什麼的 不要分兩邊跑 然後不要只有選項 要有現場可以互動的」；SPEC-I §6；契約 wave-i/build3/CONTRACT.md）
      //   mode 'market'＝一次攤開、每輪 3 個時段（中繼點 4）、進攤不扣、那攤第一個動作扣 1 個；收攤剩下的時段每個 +$300；'pick'＝C 波二選一（緊急退回）
      //   出貨 'market'（I-3a 修正棒後主線裁 K1′／W3／M5 開；?market=0／sim --market off＝pick 對照）
      //   fair（規格寫 market:{…}；stall.market 已經是黑膠特賣那一攤的貨）：first＝每一趟第一個市集固定組（＋錄音室）；中繼點＋黑膠特賣＋錄音室；
      //     weights 權重不重複抽 tiles 攤（樂歷 Lv4 一般輪 6 攤），花錢攤（paid）≤ paidMax、至少一攤藍框（blue）；免費格：錄音室、踢館帖（dare 規則照舊）、寄賣到期領取
      //     fortune 算命翻籤：打開就翻第 1 張、第 2 張 $1,000（樂歷 Lv6 免費）、第 3 張 $2,000、25% 凶籤（這一輪某位一般客人品味 +1）
      //     drinks 飲料攤（I-3a 只有冬瓜茶＝C 波宵夜的聲望回復，免費、只花時段；sim 棒定 +2，見下）；studioMax＝錄音室試錄一趟最多幾格（?fac=1）
      mode: 'market',
      fair: { slots: 3, relaySlots: 4, tiles: 5, slotCash: 300, first: ['dig', 'fortune', 'snack', 'warehouse', 'home'],
        weights: { dig: 3, fortune: 2, snack: 2, gear: 2, trade: 2, gig: 2, promo: 2, consign: 1, home: 1 }, paidMax: 2,
        // v6 第 2 段（C.repWear）：always＝每個市集都擺的攤（佔 tiles 裡的一格、不進權重抽；[]＝照權重，HEAD）。飲料攤不保證擺的話（只把冬瓜茶調好）會讀的到第 50 位 −5.6（design.md dD）
        always: RW ? ['snack'] : [],
        fortune: { price: [0, 1000, 2000], omen: 0.25, omenAtk: 1, pool: ['boss', 'elite', 'aces', 'top'] },
        // tea 冬瓜茶：hp 回幾聲望、免費、花一個時段；v6 第 2 段（C.repWear）hp 2→7、wash＝順便讓一張唱片耐聽回滿（engine teaWashPick：最膩那張、上場的優先）、
        //   plus＝喝完同一個時段還能再點一杯熱美式／高粱（不另扣時段；只有冬瓜茶好喝時三杯只能點一杯→熱美式 0%〔M4〕，plus 後 47%）
        drinks: { tea: RW ? { hp: 7, price: 0, wash: 1, plus: 1 } : { hp: 2, price: 0 }, coffee: { def: 1, n: 3, price: 1500 }, sorghum: { atk: 1, n: 2, pen: 1, price: 2000 } }, studioMax: 3,
        // 第 I 波 I-3b 市集新攤（SPEC-I §6.3；契約 wave-i/build3b/CONTRACT.md）：newStalls＝唱片醫生、飲料攤的熱美式／高粱、小物攤的轉蛋機一起開關
        //   （11-27 出貨 true；engine 預設 false＝一切逐字 I-3a；?newstalls=0／sim --newstalls off 看關著的樣子）。關著時 doctor、gacha、drinks 的 coffee／sorghum 一個都不讀
        //   doctor 唱片醫生：w 權重（每趟第 from 個市集起才抽得到）；wash＝那張聽膩全清、耐聽回滿；press＝只能壓這一輪新到的（run.lineupFresh；整包輪流的一趟＝剛打完那五位之間拿的＋這個市集剛拿的，engine docFresh）、挑一軸 +star 星（最多到 cap）、
        //     每張 1 次、每趟 pressMax 張；一次進攤最多 acts 個動作
        //   drinks：coffee 熱美式＝接下來 n 位底氣 +def；sorghum 高粱＝接下來 n 位品味 +atk，但每位第一次被剋多扣 pen（跟流派代價同一步、取大不相加）；同時只有一杯在作用（新點的取代舊的）
        //   gacha 轉蛋機（小物攤右半）：一次進攤最多轉 price.length 次（第 1 次 $1,000、第 2 次 $2,000）；六格各 1/6：
        //     gold 金邊盤一張進包包、cash +$3,000、heal 回滿聲望、relic 配件一件（滿 3 件改 relicCash）、bump 這一輪下一位客人品味 +bumpAtk、ouch 聲望 −ouch（最少剩 1）
        newStalls: true,
        doctor: { w: 2, from: 2, wash: 800, press: 2000, pressMax: 3, acts: 2, star: 1, cap: 5 },
        gacha: { price: [1000, 2000], cells: ['gold', 'cash', 'heal', 'relic', 'bump', 'ouch'], cash: 3000, relicCash: 2000, bumpAtk: 1, ouch: 3 },
        homeLexp: 20 } },   // 市集的店裡唱盤樂歷（newStalls 開著才讀；關著＝stall.homeLexp 30＝I-3a 逐字）：11-27 主線裁定 +30→+20（+30 出現時 96% 去、K1′ 上限 85；+20 85%、W5 對全關 1.00）
      // I-3a sim 棒（11-22；wave-i/build3/SIM.md）：冬瓜茶 3→2。聲望 +3 時市集 vs pick 會讀的到第 50 位 +2.15 點（n4000，§9 上限 +1）：第一個市集固定有飲料攤、
      //   一般輪 5 攤常出、3 個時段排得進去 → 每趟攤位回聲望 7.5 對 pick 宵夜 4.8。§9 ② 時段 3→2 量過沒用（+2.00，照喝）、+2 剛好回到 4.8（+0.2～+0.6 點）、+1 −1.6 點。
      //   v6 第 2 段（C.repWear）改成 2→7＋wash＋plus＋每個市集都有：打贏一般客人只回 1 之後，回復搬到每輪的飲料攤（每趟冬瓜茶 1.6→5.2 杯、每杯實回 2→5.2）。
      //   +7 是掃出來的：+5／+6 一般玩家中位 −5／−3、照上限三成 −2 但會讀的後段太好過（+2.7）、回滿 +9.1（design.md 段落 6–11）。退回＝C.repWear.on false（stalls.js 字照 content 走）
    safety: { on: true },
    draft: { k: null, m: null, mLess: 1, mRate: null },          // 中繼點開局選秀：升級 m＝round(期望等級−1−mLess)（比從頭打少一級）；mRate 給數字＝舊公式 round(mRate×(L−1))
    ui: {
      // 戰利品列（掉落字幕沿用 C.script.drop G1，店主句一字不改）
      take: '收這張',
      skip: '不收（+${n}）',
      orRelic: '或改拿一件發燒配件',                              // 菁英（relic）
      firstLoot: '背包越厚，好唱片越難輪到。不收也有 ${n}。',         // 老闆，第一次出戰利品列說一次（save.seen）
      foundSell: '賣給老闆 ${n}（撿來的）',                        // 櫃檯價籤：撿來的一律＝不收的錢（$200）
      foundTag: '撿來的',                                          // 櫃檯「賣給老闆」格子上的小籤（介面 A 加；確認鈕寫 foundSell）
      packetCash: '酬勞再給一次',
      packetLexp: '樂歷 +{n}',                                    // 第 D 波：樂歷入帳了（SPEC-D §2.6-7、§2.8-5），不寫「之後開放」
      // 戰利品列、寶箱的面板（介面 A 加；loot.js）
      lootTitle: '他掉的唱片：挑一張收進背包',
      lootFlip: '點一下翻開',                                       // 蓋著那張的說明（讀屏、小字）
      xpGain: '經驗 +{n}',                                          // 音符旁邊那個數
      upHint: '收進背包會變強',                                     // 角落「↑」（bagScore 會漲才畫）
      shelfPlus: '唱片櫃 +{n}',                                     // 不收：三張飛向唱片牆
      chestTitle: '藏家的木箱：挑一張收進背包',
      chestOpen: '點一下掀開',
      // 寶箱
      chestRelic: '改拿一件配件',                                  // 寶箱第二顆鈕（relic）
      chestPity: '這箱有好東西。',
      dareDone: '踢館帖撐完 +${n}',
      // 今天的攤位（底部面板）
      stallTitle: '今天的攤位',
      stallHint: '選一邊，另一邊今天就收了。',
      left: '左邊', right: '右邊', pickThis: '就這組',
      priceFree: '免費', priceFrom: '${n} 起', priceLexp: '樂歷',
      leave: '今天不逛了（剩下每攤 +${n}）',
      leaveAsk: '今天不逛了？剩下的攤位每攤給你 ${n}。',
      leaveYes: '不逛了', leaveNo: '再看看',
      busy: '先逛完今天的攤位。',                                   // 攤位中點箱子、收音機、櫃檯、對戰台
      done: '逛完了',
      spent: '−${n}',                                               // 攤位花錢時頂上那條（跳錢條，往下數；賺錢照舊 shopUi.earned）
      lexpLater: '樂歷 +{n}',                                     // 攤位（公關片、店裡唱盤、演唱會）的樂歷吐司；鍵名沿用 C 波
      // 各站的鈕與小字
      reroll: '再翻一次（${n}）',
      sellOne: '賣一張給他',
      relicFull: '配件滿 3 件，先選一件半價賣掉。',                  // 器材行、市集器材（relic）
      snackBtn: '聲望 +{n}',
      snackFull: '聲望滿了，吃完就走',                               // 宵夜：聲望已滿時那顆鈕（按了 +0，照實寫）
      snackFullTag: '免費・聲望已滿',                                // 選組那列的站牌第三行（聲望滿了，選之前就看得出來）
      snackFullToast: '聲望本來就滿了。',
      gigBuy: '買 {k} 張（${n}）',
      gigKeep: '買到剩 ${n}',
      gigKeepN: '買到剩 ${n}（{k} 張）',                              // 演唱會：括號＝留 $4,000 之後買得起幾張
      gigNone: '先不買',
      promoNote: '收進唱片櫃，認識一下。',
      fortuneRatio: '他帶了：經典 {c} 張・冷門 {o} 張・硬蕊 {h} 張',
      fortuneAce: '他帶的 7 星',
      consignPick: '挑一張寄賣',
      consignBack: '寄賣到期，三張挑一張。',
      homePick: '挑一張放上去',
      // 踢館帖：加的是這一輪 5 位對手（不是你）；面板寫撐完有什麼
      dareTough: '接：狠角色（這輪 5 位品味各 +{n}）', dareTank: '接：耐打（這輪 5 位聲望各 +{n}）', dareNo: '不接',
      dareReward: '撐完這一輪：藏家的木箱 {k} 張挑一（保證一張金邊），再加 ${n}。',
      dareToughOn: '接了踢館帖：這輪客人品味各 +{n}', dareTankOn: '接了踢館帖：這輪客人聲望各 +{n}',
      marketTabs: ['唱片', '器材', '門票', '福袋'],
      bagBuy: '福袋 ${n}',
      bagNote: '開出 {k} 張史詩以上，挑一張收進背包；每次市集限買 {m} 個。',   // 市集福袋分頁的說明
      bagSold: '今天的福袋賣完了',
      bagPick: '福袋開出這幾張，挑一張收進背包。',
      bagFirst: '先從福袋挑一張',                                    // 福袋開了還沒挑：「逛完了」換成這句、按不下去（不然 $2,500 白花）
      demo: '錄了一段 demo。樂歷 +{n}',                            // 錄音室（C 波自動帶過，浮一行）
      // 各站面板補的鈕（介面 B 加；stalls.js）
      rareTag: '同業珍品',                                          // 同業調貨那格史詩／傳奇的小籤
      sellFor: '賣 +${n}',                                          // 「賣一張給他」每張的鈕（撿來的＝不收的錢、送的／種子寫「交還老闆」）
      pass: '先不拿',                                               // 老闆的倉庫、寄賣領回：不拿（沒有錢）
      promoOk: '收進唱片櫃',
      fortuneOk: '記下了',
      homePut: '放這張', homeNone: '不放了',                       // 店裡唱盤：挑一張放上去／不放（樂歷照記）
      consignNone: '先不寄',
      then: '之後：{list}',                                         // 選組那塊標題旁：選完兩站之後還有的（市集、錄音室）
      // 新手保底
      safety: '第一位不算，再來一次。', safetyBtn: '再來一次',
      // 中繼點開局
      cpTitle: '從哪裡開始？', cpFirst: '第 1 位（從頭）', cpAt: '第 {n} 位（中繼點）',
      draftCard: '補到第 {n} 位：挑一張唱片 {i}/{k}', draftLevel: '補到第 {n} 位：升級 {i}/{m}',
      cpFrom: '這一趟從第 {n} 位開始',                             // 結算頁
      cpWhere: '中繼點開局',                                        // 標題「繼續試煉 ▸第 N 位・中繼點開局」（選秀途中；pos 還是 1）
      cpSkip: '這一趟沒遇到',                                       // 中繼點開局：這一輪第 N 位之前那幾位（點頭像）
      // 解鎖階梯（標題頁、結算頁一行；E.stallLadder）
      ladder: '店內攤位 {a}/{b}｜再走 {n} 位開{name}', ladderAll: '店內攤位 {a}/{b}',
      // 第 I 波 I-3a 市集（stall.mode 'market'；SPEC-I §6.3、§6.4；契約 wave-i/build3/CONTRACT.md §7）
      mkName: '市集',
      mkTitle: '今晚的市集',
      mkHint: '今晚的市集都在中間，慢慢逛。',                      // 老闆句（市集模式取代 stallHint）
      mkBusy: '先逛完今晚的市集。',                                  // 市集中點箱子（島台以外）、收音機、櫃檯、對戰台、「就他了」（市集模式取代 busy）
      mkSlots: '時段 {n}／{m}',                                    // 月亮那列（讀屏）
      mkSlotUsed: '用掉一個時段',                                  // 那攤做了第一個動作（讀屏）
      mkNoSlot: '今晚的時段用完了。',                              // 時段用完還點沒去過的攤
      mkLeave: '收攤回店（+${n}）',                                // 還有時段：剩下每個 $300 合起來
      mkLeaveNone: '收攤回店',
      mkLeaveAsk: '還有 {k} 個時段沒用，收攤每個換 ${n}。',          // 這一趟第一次收攤、剩 ≥2 個時段才問
      mkLeaveYes: '收攤', mkLeaveNo: '再逛逛',
      mkWent: '去過了',
      mkFreeNote: '不用時段',                                       // 免費攤（錄音室、踢館帖、寄賣領取）格子第二行；右上角另標「免費」
      mkBack: '回攤位',
      mkFlip: '翻下一張（${n}）', mkFlipFree: '翻下一張（免費）',   // 算命攤
      mkFlipTap: '點一下翻開',
      mkOmenWarn: '第 3 張可能是凶籤',
      mkSlipBoss: '藏家帶了：經典 {c} 張・冷門 {o} 張・硬蕊 {h} 張',
      mkSlipElite: '達人帶了：經典 {c} 張・冷門 {o} 張・硬蕊 {h} 張',
      mkSlipAces: '這一輪帶 7 星的：{list}', mkSlipAce: '第 {pos} 位（{attr}）', mkSlipAcesNone: '這一輪沒有人帶 7 星',
      mkSlipTop: '達人帶的最大一張',
      mkSlipTopIs: '達人帶的最大一張：《{album}》',                 // 點客人頭像（市集翻到的籤記在他身上）
      mkOmen: '凶籤「隔牆有耳」：第 {pos} 位也聽到了，品味 +{n}',
      mkOmenTag: '凶',                                              // 來客條那位頭像上的紅標
      mkTea: '冬瓜茶（聲望 +{n}）', mkTeaFull: '冬瓜茶（聲望滿了，+0）',   // 飲料攤（I-3a 只有冬瓜茶，免費）
      // v6 第 2 段（C.repWear）冬瓜茶 wash／plus：杯子下面那行（喝了會洗哪張／都還沒膩）、喝完的吐司、喝過那杯灰掉、上面那行補「還能再點一杯」
      mkTeaWash: '《{album}》耐聽回滿', mkTeaNoWash: '唱片都還不膩', mkTeaWashed: '《{album}》耐聽回滿了。', mkTeaDone: '喝過了', mkTeaMore: '還能再點一杯',
      mkStudio: '試錄一軌：挑一格，這一趟有效', mkStudioLeft: '這一趟還能試 {n} 格', mkStudioDemo: '錄 demo（樂歷 +{n}）',
      mkRecord: '試錄：{name}',
      mkDemoAuto: '收攤前順手錄了一段 demo。樂歷 +{n}',             // 收攤時錄音室還沒去（自動錄 demo）
      // I-3a 修正棒（11-22 審查）：時段說清楚（格子角落小月亮＝用 1 個時段；「免費」只留給不用時段的攤）、挖寶要點、算命翻滿可以直接收攤、寄賣不重疊
      mkSlotWord: '時段',                                           // 頂列月亮前面
      mkLiveUpS: '樂歷 Lv {n}！結束後點天賦',                          // 上面那句還是放不下（360 寬、錢五位數）
      mkLiveUp: '樂歷 Lv {n}！這趟結束可點天賦',                       // 頂列樂歷細條跨一級那一刻（careerUi.liveUp 的短版；中繼點 4 顆月亮時原句放不下）
      mkSlotCost: '用 1 個時段',                                    // 扣時段的格子角落小月亮（讀屏）
      mkNoCost: '不花錢',                                           // 扣時段、不花錢的格子第二行（挖寶、倉庫、飲料；原本寫「免費」跟免費攤撞）
      mkHpFull: '聲望已滿',                                         // 飲料攤格子第二行：聲望滿了
      mkFortuneTile: '打開就翻一張',                                 // 算命攤格子第二行（打開就用掉一個時段）
      mkDigTap: '點一張翻開',                                       // 挖寶攤：三張還蓋著（翻開一張就收掉）；blind 關著才用
      // v6 第 7 條 挖寶攤盲挑（blind 開著）：背面那行寫顏色與星數、鈕「挑這張」、挑完只翻那張（停住等點「回攤位」），其他留在箱底不翻
      digPick: '挑一張，選了才知道是什麼。', digBack: '{attr} {n} 星', digPickBtn: '挑這張', digPickAria: '挑這張（{attr} {n} 星）',
      digGot: '收進背包了', digLeft: '另外 {n} 張留在箱底。',
      mkNotedLeave: '記下了，收攤',                                  // 算命翻滿停住：時段用完、沒別的攤能逛＝這一下直接收攤
      mkConsignBusy: '寄賣的還沒領回，先不能再寄。',                // 寄賣攤（舊存檔才會遇到）：上一張還在外面
      // 第 I 波 I-3b 市集新攤（SPEC-I §6.3、§6.4-5；契約 wave-i/build3b/CONTRACT.md §6）。{n}{p} 等由畫面代入；錢先 E.moneyText
      //   唱片醫生（清潔墊：預設放最膩那張、上方一列可換；洗＝聽膩全清、重壓＝先選軸；不是這一輪新到的那張重壓鈕灰掉寫 mkPressOnlyNew）
      mkWash: '洗（${n}）', mkWashHint: '聽膩全清、耐聽回滿', mkPress: '重壓（${n}）', mkPressHint: '挑一軸 +{k} 星，這一趟有效',
      mkPressAxis: '壓哪一軸？', mkPressOnlyNew: '只能壓這一輪新到的盤', mkPressDone: '這張壓過了', mkPressMax: '這一趟已經壓滿 {n} 張',
      mkNotWorn: '這張還沒聽膩', mkPressTag: '壓',                     // mkPressTag：重壓過的封面角落小字
      mkDocLeft: '這一次還能做 {n} 件事', mkWashed: '洗好了，耐聽回滿。', mkPressed: '重壓好了：{attr} +{n}',
      //   飲料攤（一排三杯、一次一杯；同時只有一杯在作用＝新點的換掉舊的；來客條頭像下畫杯子＋剩幾位）
      mkCoffee: '熱美式（${p}）', mkCoffeeHint: '接下來 {n} 位，底氣 +{d}', mkSorghum: '高粱（${p}）', mkSorghumHint: '接下來 {n} 位品味 +{a}，每位第一次被剋多扣 {pen}',
      mkDrinkLeft: '還剩 {n} 位', mkDrinkSwap: '會換掉手上那杯{name}', mkPenNote: '高粱後勁：多扣 {n}',   // mkPenNote：對決結果行小字（引擎帶進對決）
      drinkNames: { tea: '冬瓜茶', coffee: '熱美式', sorghum: '高粱' },
      //   小物攤右半：轉蛋機（投幣、搖桿點一下轉、蛋掉出來、點蛋打開＝停住等點；一次進攤最多轉兩次）
      mkGacha: '轉蛋（${n}）', mkGachaTap: '點搖桿轉一顆', mkEggTap: '點蛋打開', mkGachaMax: '今晚轉夠了',
      mkGachaGold: '金邊盤一張，放進背包了。', mkGachaCash: '蛋裡塞了 ${n}。', mkGachaHeal: '聲望回滿了。', mkGachaRelic: '轉到一件配件。',
      mkGachaRelicCash: '配件帶滿了，換成 ${n}。', mkGachaBump: '他也來轉了一顆：第 {pos} 位品味 +{n}', mkGachaOuch: '空蛋，白跑一趟：聲望少 {n}',
      mkBumpTag: '轉',                                              // 來客條那位頭像上的小標（轉蛋「他也來轉了一顆」；凶籤是 mkOmenTag）
      //   算命攤接主站心情選歌題庫（店主 11-23）：每翻一張籤先問一題（題目、選項照 mood-quiz.json 原文）；三題答完講心情＋唸一段（mood-bank.json 原文、一字不改）
      mkMoodAsk: '翻之前，先回答我一題。', mkMoodIs: '你今晚的心情：{name}', mkMoodPick: '這張適合現在的你：《{album}》',
      mkMoodWant: '記進想要清單了。', mkMoodWantHad: '這張已經在想要清單裡。', mkMoodWantFull: '想要清單滿了，這張先記在心裡。',
      //   I-3b 畫面棒（11-23）多的字：清潔墊上沒東西可做、新到的小標、選軸的鈕；飲料攤手上那杯；轉蛋機還能轉幾顆；算命攤問題下面那行（選一個＝翻那張）
      mkDocNone: '背包裡沒有聽膩的，也沒有這一輪新到的盤。', mkDocFresh: '這一輪新到的', mkFreshTag: '新', mkPressTo: '{attr} {a}→{b}',
      mkDrinkNow: '手上：{name}，{left}', mkGachaLeft: '這次還能轉 {n} 顆',
      mkMoodFlip: '選一個就翻第 {i} 張（${n}）', mkMoodFlipFree: '選一個就翻第 {i} 張', mkMoodLoad: '阿姨在洗籤，等一下。'
    },
    // 站名（底部面板站牌、小面板標題、解鎖階梯 {name}）
    stations: { stall: '攤位', dig: '挖寶攤', trade: '同業調貨', gear: '器材行', snack: '宵夜', gig: '演唱會', promo: '公關片', fortune: '窗邊算命',
      consign: '寄賣', consignGet: '寄賣簿', home: '店裡唱盤', dare: '踢館帖', warehouse: '老闆的倉庫', market: '黑膠市集', studio: '錄音室' },
    // 站主一句（≤16 字）
    stationLines: { dig: '蓋著挑一張，挑了才翻。', trade: '這幾張我只賣懂的人。', gear: '這批唱針剛到，要不要？', snack: '先吃碗麵線，再回去拚。',
      gig: '今晚這場，聽完再顧店。', promo: '公關片來了，聽聽看。', fortune: '下個藏家？我看看……', consign: '放這裡，兩輪後回來換。',
      home: '放一張，把今天記下來。', dare: '下一輪都是來踢館的，接不接？', warehouse: '倉庫翻到的，挑一件帶走。', market: '攤位全擺出來了，慢慢挑。' },
    // 第 I 波 I-3a 市集模式的攤名／站主一句（沒列的照 stations／stationLines）：宵夜換飲料攤、器材行換小物攤、窗邊算命換算命攤、黑膠市集改名黑膠特賣
    fairStations: { fortune: '算命攤', snack: '飲料攤', gear: '小物攤', market: '黑膠特賣', doctor: '唱片醫生' },   // doctor：I-3b（newStalls 開著才出現）
    // snack：v6 第 2 段（C.repWear）冬瓜茶順便洗一張唱片
    fairLines: { fortune: '翻一張籤，看看今晚。', snack: RW ? '冬瓜茶一杯，人跟唱片都回神。' : '冬瓜茶一杯，喝了再拚。', gear: '小東西，帶著走。', market: '特賣全擺出來了，慢慢挑。', doctor: '膩了就洗，新到的可以重壓。' },
    // 挖寶攤攤名（全部虛構，不放真實店名）
    digTitles: { jazzTeacher: '退休老師的爵士櫃', bandRoom: '解散樂團的團練室', djAbroad: '要出國的 DJ', oldRadio: '老電台的片庫',
      grandpa: '阿公的西洋老歌', classicalStudy: '古典樂迷的書房', backpacker: '背包客的世界音樂', closedShop: '收掉的小唱片行' }
  };
  C.waveCTag = '新';

  // ===================================================================
  // v12 M 線：市集、櫃檯、委託、規則頁的新字（只有新牌桌那一趟讀＝run.v9；?v9=0 與舊存檔照舊讀 C.waveC.ui／C.shopUi／C.v8.ui／C.rules，一個字都不變）。
  //   登記在 dev/v9/build/NEWTEXT-shop.md；{x} 由畫面代入（錢先過 E.moneyText；數字一律照引擎快照，不寫死）。每一條字 ≤30（不算 {x}）；檢查在 tools/lint-copy.mjs「v12・市集與櫃檯」
  // ===================================================================
  C.shop12 = {
    // 市集每一攤名字下面那行：去了會得到什麼（S-08；≤8 字、{n}＝照引擎的數字）。snack 聲望沒滿／snackWash 聲望滿了但有唱片聽膩／snackFull 都滿了
    gets: { dig: '挑一張唱片', fortune: '答一題，翻一張籤', snack: '聲望 +{n}', snackWash: '耐聽回滿一張', snackFull: '聲望滿了', gear: '配件、轉蛋', gear0: '買配件', warehouse: '白拿一件配件', warehouseRec: '白拿一張唱片',   // relic（發燒配件）
      doctor: '洗、重壓、整新', trade: '買賣唱片', market: '唱片、配件、福袋', gig: '門票，換樂歷', gigFull: '門票不算樂歷了', promo: '樂歷 +{n}', consign: '寄一張，兩輪後換', consignGet: '領一張金邊盤', home: '樂歷 +{n}', studio: '樂歷 +{n}', dare: '接了變難，獎更大' },   // relic
    ui: {
      // 市集第一次（S-08）：mkHint 後面再一句（{z}＝這一場幾個時段的國字）；收攤寫剩幾個時段；聲望低又沒喝茶就要收攤先問
      moons: '{z}個月亮逛{z}攤。\n沒逛完的，一個換 ${n}。',
      leave: '收攤回店（剩 {n} 個時段，+${m}）',
      teaAsk: '還剩 {k} 個時段。聲望 {hp}/{max}，先喝杯茶？', teaGo: '去喝茶',
      // 要付錢的頁（S-03、S-13）：點一下＝選，底下那顆寫清楚價錢的再按一次才付
      info: '唱片資訊',                                             // 封面右下角 ⓘ（讀屏）
      pickOne: '先點一張',                                          // 還沒選：付錢那顆灰著、寫這句
      pickItem: '先點一件',
      buy: '買 ${n}',
      lack: '還差 ${n}',                                            // 選了買不起的：付錢那顆灰著、寫還差多少
      lackSell: '賣一件還差 ${n}',                                // 配件滿三件：已經算進賣一件舊的那筆錢還是不夠（v143：只寫「還差 $500」，數字看起來是錯的）
      gotRec: '《{album}》進背包。', homeDone: '今天店裡放《{album}》。',   // 不花錢拿到一張（倉庫、福袋、寄賣領回）、店裡唱盤放好了：吐司一句（v143：原本直接跳回攤位格，沒說拿到什麼）
      got: '收進背包了',                                            // 剛買的、剛拆的那一張（S-14：不寫「背包裡有了」，不然以為買重複）
      relNew: '換來', relBack: '放回這件', relBuy: '買「{name}」${n}', relTake: '拿「{name}」',   // 配件滿三件要換掉一件的那張單子：最上面寫換來哪一件；點一件舊的，底下那顆寫賣掉（或放回去）、換來什麼
      buyDrop: '先賣一件舊的',                                      // 配件滿三件：付錢那顆底下的小字
      // 同業調貨、黑膠特賣「賣唱片給他」：老闆送的、櫃裡帶來的不列在這裡
      sellOpen: '賣唱片給他',
      sellWho: '賣哪幾張？老闆送的、帶來的不收。',
      sellNone: '沒有能賣的。',
      sellGo: '賣 ${n}', sellGoN: '賣 {k} 張 ${n}',
      soldN: '賣掉 {k} 張，+${n}',
      // 飲料攤、小物攤、老闆的倉庫、寄賣（同一套：先點、再按）
      pickCup: '先點一杯', drink: '喝這杯', drinkN: '喝這杯 ${n}', teaIdle: '現在喝了沒用',   // teaIdle：聲望滿、唱片也都不膩（灰著，不讓人白白用掉一個時段）
      takeItem: '拿這件', whRec: '倉庫翻到的，挑一張。',
      gacha: '轉一顆', gearOnce: '一次限買一件。',
      gachaGood: '好：金邊盤、${n}、配件、聲望回滿',              // 轉蛋裡有什麼（投錢之前就寫；數字照 fair.gacha；relic＝配件那格）
      gachaBad: '壞：空蛋聲望 −{h}、下一位品味 +{a}',
      consignWhy: '寄出後離開背包，兩輪後金邊盤三選一。',
      consignGo: '寄這張', consigned: '《{album}》寄在這裡了。',
      // 唱片醫生（S-09）：點一件事，底下那行寫付了會怎樣，再按一次才付；錢不夠也看得到
      docWash: '洗', docPress: '重壓', docMint: '整新',
      docPickN: '先點一件事（這次能做 {n} 件）', docLeave: '不做了（剩 {n} 件）',
      docPick: '先點一件事',
      docWorn: '聽膩了，少 {n} 星', docWear: '再放 {n} 次會聽膩', docFresh: '這一輪新到的', docPressed: '壓過了',   // 清潔墊上那張現在怎樣
      washFx: '聽膩少的 {n} 星補回來，再放 {g} 次才會聽膩。',
      washFx0: '耐聽回滿：再放 {g} 次才會聽膩。',
      washNo: '還不用洗。',
      washGo: '洗 ${n}',
      pressFx: '挑一種加 {k} 星，整趟有效。',
      pressNo: '限這一輪新到的，挑一種加 {k} 星。',
      pressDone: '這張壓過了。',
      pressMax: '這一趟壓滿 {n} 張了。',
      pressAx: '{attr} {a}→{b}', pressCap: '{attr} {a} 滿了',
      pressGo: '重壓 ${n}', pressPick: '先點一種',
      mintFx: '變成{tag}：{fx}。適合拿來擋。',
      mintFrom: '原本的{from}會消失。',
      mintHas: '這張已經是{tag}了。', mintMax: '這次限整新 {n} 張。',
      mintGo: '整新 ${n}',
      // 算命（S-09）：翻完停住，再翻要另外按一次
      flipMore: '再翻一張（${n}）', flipMoreFree: '再翻一張（免費）', flipNo: '不用了',
      flipWhy: '再翻一張，多看一件客人的事。', flipHeard: '『{a}』啊。來，看這張。', slipTop: '名盤以外，達人最大的一張：《{album}》',   // flipHeard＝答完題阿姨接的那句（{a}＝你選的那個答案的前半句）
      flipOmen: '第 3 張可能是凶籤：一位客人品味 +{n}。',
      // 挖寶、錄音室、公關片、門票
      digGold: '好貨',                                              // 金框那張
      recNow: '錄音中', recGot: '錄了一段 demo，樂歷 +{n}',
      promoWhy: '唱片公司寄來的試聽片，收進唱片櫃。',
      gigWhy: '聽現場長樂歷，下一趟更好打。',
      gigRoom: '每張樂歷 +{per}，越買越貴，今天還能算 {n} 張。', gigFull: '今天的樂歷滿了。'   // v143：加號只能加到還能算的張數（原本錢花了、樂歷卻不算）
    },
    // 店裡的箱子、盲選、櫃檯（S-13、S-14、TP24；econ.js n9() 的一趟）
    econ: {
      rotate: '客人走了就換一排',                                   // 打開箱子：區名下面那行灰字（引擎 shelve：每位客人之間換一排）
      lack: '還差 ${n}',                                            // 買不起：鈕變成灰底的一行字（底下照舊寫價錢、去櫃檯賣唱片）
      lackSell: '賣一件還差 ${n}',                                // 同上，配件滿三件、已經算進賣一件舊的那筆錢
      blindSub: '一包一張',                                         // 盲選「買下拆開」底下的小字
      pick: '先點一件', swapSub: '換主修', shortSub: '錢不夠，先賣一件 +${n}',   // 櫃檯配件：還沒點；撞主修那件底下的小字（relic）；錢不夠、賣一件舊的就夠（原本只寫「先賣一件」，看不出是錢不夠；v143 試玩）
      sellNoteQ: '半價收。', sellNote: '半價收，可多選。',                        // 賣給老闆：上面那行（有送的、帶來的再接 sellBack）
      sellBack: '「交還老闆」的沒有錢。',
      sellPick: '先點要賣的',
      sellRec: '先賣唱片', sellGear: '先賣配件', gearBack: '一件 +${n}',   // 櫃檯配件（relic），錢不夠：背包裡的唱片賣一賣就夠＝帶你去賣；賣一件舊配件也夠＝兩顆都給
      goal: '還差 ${n}，挑幾張賣。', goalOk: '這樣就夠了。',        // 為了買那件配件去賣唱片：上面那行（邊勾邊少）；勾夠了
      more: '下面還有 {k} 張 ▼',                                    // 清單比畫面長、下一排整排藏在下面：賣給老闆、委託換籤那條空的底行；背包、帶走一張、市集的面板底邊（ui.js moreCue）
      backLine: '沒有錢，這一趟拿不回來。'                            // 挑了老闆送的、帶來的那張：底下那行（鈕是「交還老闆」）
    },
    // 熟客委託（S-10；ui.js askNow／askBarTap／v8FirstSay、econ.js askHTML）：{ini}＝名字開頭、{tag}／{from}＝籤名、{fx}＝engine v8TagInfo 的效果、{n}＝實付
    ask: {
      owner: '熟客託我找一張，點下面那條。',                          // 第一次有委託：老闆那句（那一條同時圈起來）
      ownerCmp: '熟客託我找一張，點下面那格。',                       // 矮螢幕那一條收成「下一位」左邊一格
      // 第三句：名字開頭可能是歌手也可能是團名 → 拿掉「樂手」兩個字；一定要講是「藝人」（主線試玩：老陳要 60 年代的古典、「M」開頭，《Massenet: Werther》1969 就在同一箱，買了才知道他講的是藝人）
      ini: { xiaoyu: '歌手還是團名，我只記得是「{ini}」開頭。', akai: '藝人是「{ini}」開頭的，這個我確定。', datou: '藝人……「{ini}」開頭，對，就是這個。',
        afang: '藝人好像是「{ini}」開頭。', laochen: '藝人是「{ini}」開頭，我只記得這個。', zhoujie: '藝人「{ini}」開頭，其他就看你了。' },
      why: '找到交給老闆：退錢，再挑一張換成{tag}。限這一輪。',   // 細條那顆泡泡最下面（每一段都在）
      got: '找到{name}要的唱片了，點這裡交。',                        // 買到還沒決定交不交：細條
      giveSub: '退你 ${n}，\n挑一張換成{tag}', giveSub0: '退你 ${n}',   // 「交給老闆」底下的小字（giveSub0：背包裡沒有能換的）
      keepSub: '收進背包，\n委託就結束',
      fx: '{tag}：{fx}。{fit}',                                      // 挑之前先寫換了會怎樣
      fit: { mint: '適合拿來擋。', first: '適合拿來剋他。' },           // 簽名的效果句已經說完了，不接
      from: '原本的{from}會消失。', prev: '上一步', go: '就換這張',
      back: '{name}把 ${n} 還你。'
    },
    // 發燒配件的說明（S-15）：櫃檯、小物攤、倉庫、領獎、身上那排、對決裡點圖示＝「誰做什麼、扣誰」那一句（ui.js／econ.js 的 relicOf 疊上去；切磋與 ?v9=0 照舊讀 C.v7.relics.text／C.relics）。
    //   數字照引擎逐件核對過（v7 那一組 → C.relics[id].fx → engine CFG；check-content「shop12」每一句都重比）。每句 ≤26 字、不佔三件的寫明
    gear: {
      dustcover: '每場首次被剋，少扣 2。',
      stylus: '硬蕊剋中，多扣 2。',
      cleaner: '同屬性比星沒輸，多扣 3。',
      obi: '經典剋中，多扣 2。',
      testpress: '冷門剋中，多扣 2。',
      boost_c: '經典 +1 星，名盤除外。',
      boost_o: '冷門 +1 星，名盤除外。',
      boost_h: '硬蕊 +1 星，名盤除外。',
      sleeve: '台上多放一張，不佔三件的位子。',
      monitor: '他首次唬你，扣他 2；每次看穿，再扣 2。',
      loupe: '達人、藏家開場聲望 −2。',
      mat: '被剋但星數沒輸，反扣他 3。',
      brush: '每位客人少帶一張。',
      tube: '開打時，他聲望 −1。',
      gauge: '每場首次被扣，少扣 1。',
      preamp: '連續剋中，第二手多扣 1，第三手起多扣 2。',
      rack: '每打贏 5 位，聲望上限 +1，最多 +3。',
      cabinet: '配件帶滿三件，剋中多扣 1。',   // relic（音響櫃）
      diamond: '剋中多扣 2，被剋也多扣 2。',
      washer: '聽膩的唱片剋中，多扣 3。',
      eq: '背包最多的一派，每張 +1 星。',
      mixer: '換一派接著剋中，多扣 3。',
      puck: '連出同一派，第二張 +2 星。',
      arm: '每場第一張不會變舊。',
      damp: '被剋一次，最多扣 5。',
      stand: '有標籤的唱片 +1 星。'
    },
    // 第二趟起「從哪裡開始？」（MERGED 37；stalls.js cpPick）：每顆鈕第二行寫會怎樣（{k}、{m}＝engine draftPlan）、底下一行灰字；shut＝這一階本來打贏就開下一階、可是從這裡開不算（engine TRIAL_OPEN_FROM）
    start: { first: '樂歷拿最多', at: '先補 {k} 張、升 {m} 級，直接對上傳說藏家', shut: '從這裡開始，不開下一階', note: '背包重來，樂歷從那一位起算。' },
    // 唱片封面角落那行小字（C.v8.ui.tipTag／fx.sign 的新牌桌寫法；ui.js v8TipText、v8C）：第一次看到時老闆那句、「簽名」的效果句（近全新是品相、簽名才算來歷，原句兩種都叫「來歷」）
    tag: { tip: '封面角落的小字有特殊效果。', sign: '剋中，名盤再播一次' },
    // 規則頁（「?」）六行底下補的那幾行（S-16）：只有新牌桌（ui.js rx12HTML；切磋與 ?v9=0 照舊那幾段）。k＝左邊的小標。六行、「為什麼這樣剋」一個字都不動。
    //   還沒遇到的不寫：序章只寫「怎麼出」；打贏第 1 位起多「補聲望」「品味」「底氣」；有唱片快聽膩了才寫「聽膩」；有開打換一張（樂歷 Lv 3）才寫「換片」。
    //   他會換＝C.v9.duel.ui.rule、台上＝deckRule、換片＝swapRule、聽膩＝deckWear、配件＝C.rules.relics 冒號後面那半句（同一份字，不另外寫）；{go}＝大封面上那顆鈕、{n}{e}{b}＝打贏一般客人／達人／藏家回幾（照這一趟的試煉階級）
    rules: {
      k: { open: '怎麼出', tags: '標籤', may: '他會換', deck: '台上', swap: '換片', wear: '聽膩', heal: '補聲望', lose: '輸了', atk: '品味', def: '底氣', relic: '配件' },   // relic＝發燒配件那一行
      open: '點一張打開，再按「{go}」。按 ⓘ 看唱片資訊。',
      tags: { win: '剋得到', hard: '差太多星', tie: '比星數', lose: '你被扣' },
      heal: '打贏回 {n}，達人 {e}、藏家 {b}，冬瓜茶也能補。',
      heal0: '打贏達人回 {e}、藏家回 {b}，冬瓜茶也能補。',
      lose: '這一趟結束；老闆說情，一趟可重打一次。',
      atk: '剋中多扣，他扣你也多扣。',
      def: '被扣少扣，最多擋一半。'
    }
  };
  C.shop12Tag = '新';

  // ===================================================================
  // 第 D 波：樂歷（局外成長；SPEC-D §2、§4.1，scratchpad v5/wave-d）——預設就開。engine.js CAREER 是同一份預設，careerCfg 逐層合併（物件逐鍵、陣列整個換）
  //   一趟拿多少（careerGain）＝round((基本＋破紀錄＋路線) × (1＋0.1×試煉階級) × (這趟沒走到第 10 位 ? 2 : 1))
  //     基本＝15×實際打過的位數＋8×最多連贏（＝C 波 LEXP_BASE）；破紀錄 +30（最遠紀錄 >0 才給）；路線＝演唱會 ≤ 基本 25%、五項合計 ≤ 基本 40%（執行期截斷）
  //     lowMul／lowBelow＝新手補貼（SPEC-D §14-2 建議 B：沒走到第 10 位那趟樂歷 ×2；lowMul 1＝關）
  //   等級（careerLevel）：Lv n→n+1 要 100n（n<10），之後每級 1,000（累計 Lv2 100、Lv5 1,000、Lv10 4,500、Lv20 14,500）；每升一級 +1 天賦點、抽一張盤進唱片櫃
  //     第 I 波 I-0（SPEC-I §7.3 c；店主 11-20「樂歷的成長曲線也要做好 第一輪就要讓玩家升級」）：curve.table＝前 7 級 100／150／250／350／500／650／800
  //     （累計 Lv2 100、Lv3 250、Lv4 500、Lv5 850、Lv6 1,350、Lv7 2,000、Lv8 2,800 不變；每級只增不減）。Lv8 戰力天賦的 xp 與點數不變，前面多出來的點只能點錢類
  //   第一趟保底（lexp.firstLv，SPEC-I §7.3 a）：新帳號第一趟（save.runs 還沒有任何一趟）結算至少到 Lv firstLv（careerGain o.first）；0＝關
  //   天賦（talents；cost [a,'k']＝第 k 級 a×k 點、[a,'flat']＝每級 a 點、[a,'k+1']＝第 k 級 a＋k−1 點；max 0＝不封頂；open＝樂歷幾級開；soon＝D 波不做、畫灰）
  //     戰力（品味、底氣、聲望）6k 點、Lv8 開——規劃書價（1＋⌊(k−1)/5⌋、Lv5 開）一點戰力就讓深度差太多，多趟第 5 趟中位就到第 130 位（SPEC-D §11.4、§11.5）
  //   解鎖階梯（ladder；照等級自動開、不花點）：relicPick＝菁英／藏家配件三選一、seedMax＝種子格、goldAdd＝戰利品列金邊機率 +n（加在 C.waveC.loot.gold）
  //   熟練度（prof；每派一條，預設就記）：一章 150、十章一級；落後（<最高那派一半）×2；第一次解鎖先蓋兩章；派點與派樹在 ?fac=1（棒三）
  // ===================================================================
  C.career = {
    lexp: { pos: 15, streak: 8, record: 30, caps: { gig: 0.25, route: 0.40 }, tierMul: 0.10, lowMul: 2, lowBelow: 10, firstLv: 2 },
    curve: { table: [100, 150, 250, 350, 500, 650, 800], tri: 100, triTo: 10, after: 1000 },
    draw: { every5: 'epic', epicFrom: 10, other: ['rare', 'uncommon'] },   // Lv10、15、20…史詩；其他稀有／獨特各半（Lv5 也是稀有／獨特：戰力相關的一律 Lv8 以後）
    talentFx: { atk: 1, def: 1, hp: 2, xp: 0.10, plea: 1, money: 500, pay: 0.10, rare: 0.02 },
    talents: [
      { id: 'atk', cat: 'power', cost: [6, 'k'], max: 0, open: 8 }, { id: 'def', cat: 'power', cost: [6, 'k'], max: 0, open: 8 },
      { id: 'hp', cat: 'power', cost: [6, 'k'], max: 0, open: 8 }, { id: 'xp', cat: 'xp', cost: [3, 'k'], max: 2, open: 8 },
      { id: 'plea', cat: 'safe', cost: [15, 'flat'], max: 1, open: 20 },
      { id: 'money', cat: 'money', cost: [1, 'flat'], max: 3, open: 2 }, { id: 'pay', cat: 'money', cost: [1, 'flat'], max: 3, open: 2 },
      { id: 'rare', cat: 'luck', cost: [2, 'flat'], max: 3, open: 8 },
      { id: 'piggy', cat: 'money', cost: [1, 'flat'], max: 3, open: 2, soon: true }, { id: 'reroll', cat: 'luck', cost: [2, 'flat'], max: 3, open: 2, soon: true },
      { id: 'ban', cat: 'luck', cost: [2, 'flat'], max: 3, open: 2, soon: true }, { id: 'intel', cat: 'info', cost: [2, 'k+1'], max: 2, open: 5, soon: true }
    ],
    ladder: [
      { lv: 2, key: 'talents' },
      { lv: 3, key: 'pick3', needs: 'tree', ui: true },            // needs tree＝天賦樹開著才列（這種格都是 ui：真正的等級在 C.v9.tal.fac.open／sub 與 rows，check-content 對得上才過）
      { lv: 3, key: 'bench', lineupBonus: 1, needs: 'lineup' },    // 第 I 波 I-2（§5.2-3、§7.3 d）：上場制多帶一張替補（talentArgs lineupBonus）。needs＝上場制開著才算、才畫（ladderList 濾掉）
      { lv: 3, key: 'swap1', tableSwap: 1, needs: 'deck' },        // 店主 2026-12-23「樂歷 Lv 3 就改成開打換一張台上的唱片」：整包輪流（C.v9.duel deck）開著才算、才畫，取代上面那一格（兩格永遠只有一格在）。每場丟出第一張之前可以換掉台上 1 張
      { lv: 4, key: 'kit4', needs: 'tree', ui: true },
      { lv: 4, key: 'tile6', marketTiles: 6, needs: 'market' },    // 第 I 波 I-3a（§7.3 d）：市集一般輪多一攤（6 攤、時段不變）。needs market＝市集模式才算、才畫
      { lv: 5, key: 'tree2', needs: 'tree', ui: true },
      { lv: 5, key: 'bgmShelf', ui: true },                       // 第 I 波 §7.3 d（跟 I-4 背景音樂一起上）：⏸ 可選「背景音樂放：包包＋唱片櫃」。ui＝只給畫面、引擎的 CAREER 預設不抄（engine.test 比對時略過）
      { lv: 6, key: 'fortune2', fortuneFree: 1, needs: 'market' }, // 第 I 波 I-3a：算命攤第 2 張免費（＝SPEC-D intel 的雛形）
      { lv: 7, key: 'dig4', digN: 4, needs: 'market' },            // 第 I 波 I-3a：挖寶攤多一張蓋牌（三張 → 四張選一）
      { lv: 8, key: 'tree3', needs: 'tree', ui: true },
      { lv: 8, key: 'power' }, { lv: 10, key: 'relic3', relicPick: 3 }, { lv: 10, key: 'off' },
      { lv: 12, key: 'tree4', needs: 'tree', ui: true },
      { lv: 12, key: 'seed4', seedMax: 4 }, { lv: 15, key: 'gold', goldAdd: 0.01 }, { lv: 18, key: 'tree5', needs: 'tree', ui: true }, { lv: 20, key: 'plea' },
      { lv: 25, key: 'sub', needs: 'tree', ui: true }, { lv: 30, key: 'sub1', needs: 'tree', ui: true }, { lv: 40, key: 'sub2', needs: 'tree', ui: true }, { lv: 50, key: 'sub3', needs: 'tree', ui: true },
      { lv: 0, key: 'seed5', soon: true }, { lv: 0, key: 'relicsNew', soon: true }, { lv: 0, key: 'regulars', soon: true }, { lv: 0, key: 'outfit', soon: true }
    ],
    offFrom: 10,                                                  // 樂歷 Lv10 起樂歷頁才有「下一趟的樂歷 照用／關掉」開關（＝ladder 的 off）
    prof: { stamp: 150, per: 10, lagMul: 2, lagBelow: 0.5, firstStamps: 2, pointFrom: 2,
      auto: [{ lv: 3, key: 'sigil', soon: true }, { lv: 5, key: 'tier3' }, { lv: 7, key: 'giftSwap', soon: true }, { lv: 10, key: 'outfit', soon: true }] },
    // 畫面字（{x} 由畫面代入；錢先 E.moneyText）。groups＝樂歷頁天賦表一類一組（cats＝talents[].cat）
    ui: {
      // 樂歷頁（openPage('career')；SPEC-D §2.8-2）
      page: '樂歷', title: '樂歷 Lv {n}', bar: '{a}／{b}', points: '天賦點 {n}', nextLv: '下一級還要 {n}',
      groups: [{ key: 'power', name: '對決', cats: ['power'] }, { key: 'money', name: '錢與經驗', cats: ['money', 'xp'] },
        { key: 'luck', name: '運氣', cats: ['luck', 'info'] }, { key: 'safe', name: '安全網', cats: ['safe'] }],
      names: { atk: '開局品味', def: '開局底氣', hp: '開局聲望', xp: '局內經驗', plea: '備用說情', money: '開局錢', pay: '酬勞', rare: '稀有率',
        piggy: '存錢筒', reroll: '再翻一次', ban: '封掉', intel: '客人底細', safety: '新手多一次' },
      fx: { atk: '每級開局品味 +1', def: '每級開局底氣 +1', hp: '每級開局聲望上限 +2，現有的也 +2', xp: '每級局內經驗 +10%',
        plea: '每趟一次，說情用完才用', money: '每級開局多 ${n}', pay: '每級打贏的錢 +10%', rare: '每級挑唱片時金邊機率 +2%',
        piggy: '輸了，餘錢 10% 帶到下一趟', reroll: '每趟多一次', ban: '每趟封掉一件配件或一張盤', intel: '看他三種各帶幾張',   // ban：配件＝relic
        safety: '上一趟沒到第 10 位，第一位輸了可重打' },
      moneyOnly: '（多錢＝多買幾樣，不直接加星）',                             // 開局錢、酬勞兩列效果句後面的灰字（CRITIQUE 4.4）
      powerLater: '對決天賦 Lv{n} 開，點數可先存',              // Lv8 前天賦頁頂端
      now: '現在 {n} 級', cost: '下一級 {n} 點', maxed: '已滿', auto: '自動', lock: '樂歷 Lv{n} 開', soon: '之後開放',
      respec: '全部重配（免費）', respecDone: '點數已退回。',
      // 解鎖階梯（已開的打勾、下一個亮、之後的灰）
      ladderTitle: '每一級開什麼', ladderRow: 'Lv{n} {name}',
      ladder: { talents: '天賦頁', tree1: '流派天賦第一層', tree2: '流派天賦第二層', tree3: '流派天賦第三層', tree4: '流派天賦第四層', tree5: '流派天賦第五層', pick3: '挑本命', kit4: '隨身二選一',
        sub: '副修一派', sub1: '副修用到第一層', sub2: '副修用到第二層', sub3: '副修用到第三層', power: '對決天賦', relic3: '達人、藏家的配件三選一', off: '可以關掉樂歷', seed4: '開局可帶 4 張',
        gold: '挑唱片時金邊機率 +1%', plea: '備用說情', bgmShelf: '背景音樂也放唱片櫃的歌', bench: '上場多帶一張替補',
        swap1: '開打換一張台上的唱片',                                       // 整包輪流（店主 2026-12-23）：取代 bench 那一格
        tile6: '市集多一攤', fortune2: '鑑定攤第 2 張免費', dig4: '挖寶攤多蓋一張',   // 第 I 波 I-3a（市集模式才列）
        seed5: '開局可帶 5 張', relicsNew: '新配件', regulars: '新常客', outfit: '捏角色新服裝' },
      ladderHow: { swap1: '出第一張前，打開台上一張，按「換掉這張」。' },   // 升級過場卡「開了：…」下面那行小字：這個獎勵怎麼用（引號裡＝v9.duel.ui.swap）
      drawRow: '每升一級：送一張盤進唱片櫃（Lv10 起每 5 級史詩）',
      // 關掉樂歷（Lv10 起、只在樂歷頁；下一趟起生效）
      off: '下一趟的樂歷', offSub: '關掉＝天賦、開局張數、配件三選一、金邊全部還原，樂歷照拿。', offOn: '樂歷關', offBest: '關樂歷',   // 配件三選一＝relicPick
      offSw: '照用', offSwOn: '關掉',                              // 開關右邊的狀態字（不用「開／關」：「關掉樂歷：關」會讀成雙重否定）
      // 標題頁第二行（整行可點＝開樂歷頁；高 ≤600px 用 lineShort）
      line: '樂歷 Lv {n}・下一個：Lv{m} {name} ›', lineAll: '樂歷 Lv {n} ›', lineShort: '樂歷 Lv {n} ›', shelfBtn: '樂歷',
      bestTier: '最遠 {n}（第 {k} 階 {m}）',                        // 試煉階級開了以後第一行的短版（棒三）
      // 結算頁一行＋明細抽屜（SPEC-D §2.8-4）
      endLine: '樂歷 +{n} ›', tierPre: '第 {k} 階・',
      partPos: '走了 {k} 位 +{n}', partStreak: '最多連贏 {k} 場 +{n}', partRecord: '破紀錄 +{n}', partRoute: '路線 +{n}', partCut: '（已到上限）',
      partTier: '×{m} 第 {k} 階', partLow: '還沒走到第 {n} 位：樂歷 ×{m}', partProf: '{title} 蓋了 {n} 個章', partOff: '這一趟關樂歷（樂歷照拿）',
      routeCap: '路線樂歷已到上限',
      // 主鈕之後的過場卡（一次升一級＝一張；升兩級以上合成一張清單卡 lvList，第 I 波 I-0）
      lvUp: '樂歷 Lv {n}！天賦點 +1', drawGot: '送你一張，收進唱片櫃', ladderOpen: '開了：{name}', goTalent: '去點天賦',
      profUp: '{title} 熟練 Lv{n}',
      // 開機入帳（careerDeposit）的吐司
      depositFirst: '老闆：你之前的樂歷我都記著呢。樂歷 +{n}，升到 Lv {to}。', depositMore: '老闆：上次的樂歷補記給你。樂歷 +{n}。',
      // 演唱會買票面板（C 波站牌「每張樂歷 +20」那行；n＝E.gigRoom，照現在的基本樂歷算，是下限）
      gigRoom: '每張樂歷 +{per}・這一趟還能算 {n} 張（越往後走越多）', gigFull: '這一趟的演唱會樂歷已到上限，買票只算聽歌',
      // 來客條說情（C.trial.ui.retryLeft 那格；有備用說情時後面接 pleaSpare）
      pleaLeft: '說情剩 {n}', pleaSpare: '・備用 {n}',
      // 熟練度（派系卡、樂歷頁）
      prof: '熟練 Lv{n}・章 {s}／{per}',
      srcLexp: '樂歷送的',                                        // 唱片櫃來源（src 'lexp'）
      // 第 D 波棒一介面補的字（ui.js）：樂歷頁的鈕與小標、結算明細、過場卡、備用說情那顆
      buy: '加一級', sell: '退一級', noPoints: '天賦點不夠', profTitle: '熟練度', unlockTitle: '流派與攤位',
      tabTalent: '天賦',                                            // 第 D 波棒三：?fac=1 樂歷頁分頁「天賦｜派樹」的第一個
      lastLine: '上一趟 樂歷 +{n}', nextRun: '下一趟生效',
      gainTitle: '這一趟的樂歷 +{n}', toPage: '看樂歷頁 ›', cardNext: '繼續', cardTap: '點一下看下一張',
      pleaMenu: '▶ 再一場（用掉備用說情）',                         // 備用說情那次的第一顆（C.trial.ui.retryMenu[0] 寫「一趟限一次」，這次不是）
      // 第 I 波 I-0（SPEC-I §7.3、§7.5；契約 wave-i/build0/CONTRACT.md）
      partFirst: '第一趟：樂歷至少到 Lv {n}',                       // 結算明細（careerGain 的 first >0 才出；{n}＝lexp.firstLv）
      live: '樂歷 這一趟 至少 +{n}',                                // 攤位頂列細條（engine careerLive；只顯示、一趟結束才入帳）
      liveUp: '樂歷 Lv {n}！這一趟結束就能點天賦',                  //   跨過一級的那一刻（金色閃、停 3 秒、點了收；不另跳老闆泡泡）。審查：寫「樂歷」，別跟局內等級（升級！Lv{n}）打架
      recurve: '樂歷算法改了，補你 {n} 級。',                        // 開機吐司（engine careerRecurve 的 missing 有東西：補抽那幾級）
      lvList: '樂歷 Lv {n}！', lvNew: '開了：{list}',               // 一次升好幾級合成的那張清單卡（標題、新開的階梯用「、」接）。審查：跟一級一張的 lvUp／ladderOpen 同寫法
      lvPts: '天賦點 +{n}', drawGotN: '送你 {n} 張，收進唱片櫃',     //   清單卡標題右邊（升了幾級＝多幾點）、抽到的盤那行（一張照舊 drawGot）
      liveLv: 'Lv {n}'                                              // 攤位頂列細條的進度條前面（careerLive 的 level：這一趟結束會到的等級；跟「樂歷 Lv {n}」同寫法）
    }
  };
  C.careerTag = '新';

  // ===================================================================
  // 一趟的流程（v143，S 線；規格 S-04～S-18）：輸了之後、結算、帶走一張、來客、一次一件新事、第二趟。
  //   只有新牌桌（C.v9.ace 開著＝ui.js ace10()）讀這一塊；?v9=0 照舊用 C.trial.ui、C.career.ui… 原本那幾句。{x} 由畫面代入。
  //   新字，登記 dev/v9/build/NEWTEXT-shop.md（tag＝C.flowTag）。
  // ===================================================================
  C.flow = {
    ui: {
      // 輸了之後：兩顆（v171，店主 2026-12-28「前兩個選項沒什麼差別 留第二個也是一趟限一次」：拿掉直接再一場），每顆底下一行小字。{hp}＝你這一場從幾分開始（引擎：開打前的聲望）
      retry: { shop: '▶ 先回店裡準備（一趟限一次）', shopPlea: '▶ 先回店裡準備（用掉備用說情）', end: '到這裡就好', shopSub: '你聲望 {hp}，他補滿', endSub: '這一趟就結束', endAsk: '再按一次，這一趟結束' },
      againSay: '不急，他等你。先去櫃檯、箱子看看。',                 // 先回店裡：老闆第一次說
      record: '破紀錄！',                                            // 打贏的大章底下那顆小章：這一位贏了就比最遠紀錄多走一位（對決頂欄一直寫「再贏 1 位破紀錄」，贏了卻沒有人講）
      againSub: '同一位客人等你', againCur: '再打一次', nextAgain: '再打一次：第 {n} 位　{name} ▸',   // 回到店裡：名單那行、最下面那顆
      retryLeft: '輸了還能再打 {n} 次', retrySpare: '・備用 {n} 次', retryPlea: '輸了還有備用說情 {n} 次', retryNone: '輸了，這一趟結束',
      // 結算頁（S-05）：第一行＝最後一手誰出什麼、扣多少（引擎的數字）；better＝在那一手開始前的盤面上，用引擎把台上每一張每一種屬性各出一次，真的比較好才寫
      end: {
        lose: '最後一手他出{a} {s} 剋你，扣 {n}', loseAce: '最後一手他出名盤{a} {s} 剋你，扣 {n}', same: '最後一手都出{a}，他 {s} 你 {p}，扣 {n}', gap: '最後一手他出{a} {s}，你 {p} 星剋不動，扣 {n}', other: '最後一手扣 {n}', left: '，那時你只剩 {hp}。',
        betterIt: '《{album}》改出{a}就剋得到。', better: '台上的《{album}》出{a}就剋得到。', starIt: '《{album}》改出{a}，就比他高。', star: '台上的《{album}》出{a}，就比他高。', tieIt: '《{album}》改出{a}，就打平。', tie: '台上的《{album}》出{a}，就打平。',
        by: '輸給「{name}」', byHp: '輸給「{name}」，他只剩 {n} 聲望', flip: '第 {k} 手被他翻盤',
        reached: '走到', streak: '最多連贏', taken: '收了',
        tonight: '今晚的唱片', most: '今晚放最多次', mostN: '{n} 次', mostW: '{n} 次・放到聽膩', best: '最得意的一手', bestT: '《{p}》贏了《{e}》', bestN: '扣他 {n}', bestRead: '看穿他，扣他 {n}', bestUp: '{p} 星贏 {e} 星，扣他 {n}', last: '最後一張',
        wornOne: '《{album}》聽膩了', wornN: '{k} 張聽膩了',
        wearFirst: '這張你太常放，有點聽膩了。去市集喝杯冬瓜茶就好。'   // 第一次聽膩（領獎畫面，老闆）：跟 C.wear.ui.first 同一件事，短兩個字，泡泡剛好斷在句號
      },
      keepSub: '收進唱片櫃，下一趟可帶。', keepWarn: '還沒挑，再按一次就不帶',
      // 帶走一張、唱片櫃（S-06）。keepStar：量過 98 張，客人那張主打高的 69、一樣 18、低 11（v7.decks.main 照位數壓），所以寫「會差一點」，不寫「高一點」
      keepStar: '星數以原本的為準。', keepBuy: '花錢買的不列。', keepDone: '收進唱片櫃了，下一趟可帶。', keepOk: '收進唱片櫃', nextBring: '下一趟就能帶',
      // 來客與頭像（S-07）。eliteRelic：引擎＝達人那場獎金比一般客人高、領獎時唱片或配件挑一樣（need 'cardOrRelic'）；bossFirst 的 {n}＝這一輪藏家帶的那張的星數；一輩子只講一次
      seven: '帶 {n} 星', eliteRelic: '達人：較難，獎金更多，也可改拿配件。', flat: '品味 0、底氣 0：照星數扣。',
      cpShort: '離中繼點 {n} 位', cpInfo: '中繼點：下一趟可從那裡開始。', retryInfo: '輸了可重打同一位，一趟一次。', retryUsed: '這一趟的用掉了。', cpToast: '中繼點：第 {n} 位。下一趟可從這裡開始。',
      bossSay: '他是藏家，手上有 {n} 星。贏了，木箱給你挑。',
      // 一次一件新事（S-11、S-17）：回到店裡老闆講的，一位最多一句、等點。想換名盤、流派開了＝不講（2026-12-30 起開局那一頁就挑得到；店主「整體不用這麼多提示」）；
      //   profSay＝第一次解鎖某派送的兩個章（引擎 profFirst.stamps），開木箱那頁不講了，之後回店裡空下來才講
      sellSay: '背包越塞越滿？拿來櫃檯賣給我，半價。',
      profSay: '{name}的章，我先幫你蓋兩個。樂歷頁看得到。',
      // 樂歷頁（S-17）：what 接在「改了下一趟開局才算」前面；favHow＝本命空格底下（{n}＝要本命的那一排有幾格）；pick／pickFav＝有點數、又有東西點得下去（別格還點不下去＝先挑本命）。fastTip＝第一趟結束講一次
      tal: { what: '樂歷越高，開局越有利。', favHow: '挑一箱，下面 {n} 格都跟著它。', pick: '有 {n} 點，先挑一格。', pickFav: '有 {n} 點，先挑一箱當本命。' },
      fastTip: '想快一點：暫停，打開「動畫加速」。',
      encOld: '切磋照舊玩法：他只給一句提示。'                       // 切磋的邀請單（切磋還是舊的台子：他的唱片蓋著、一句提示）
    }
  };
  C.flowTag = '新';

  // ===================================================================
  // 頂點卡純輔助卡試做（店主 11-15「三流派先各挑十～二十張賦予特殊能力試試看；純輔助卡，不是七星卡」；只在網址 ?apex=1 生效）。
  //   規格：scratchpad v5/apextrial（FRAME.md 框架、ABILITIES.json 平衡表、CONTRACT.md 給畫面的 API）。旗標關時沒有任何程式讀這一節。
  //   開旗標：你的王牌不比星、一場發動一次、出唱片前發動、不佔這一手（那手照樣出一張唱片）；藏家／客人帶的王牌照舊 7 星（試做待定）。序章照舊 7 星教學。
  //   hall／pearl／heresy：每派 15 張，順序＝挑王牌面板 5×3；第 1 張＝C.aces[tier]（預設那張：舊存檔、沒挑過的都用它）。
  //   每張 { card（cards.js id）, id（能力 id，全表唯一；存檔、統計、e2e 用）, name（≤8 字）, text（≤25 字）, timing 'hand' 這手｜'duel' 整場｜'hold' 留著,
  //          op（engine APEX_OPS 的原語；'combo'＝params.ops 幾個原語合一）, params（範圍見 engine APEX_OPS，check-content 擋）,
  //          hold（只有 timing 'hold'：{op, params}＝還沒發動前每手都有的小效果；發動＝放掉它、換這手的 op）,
  //          grade／power（Simulate 棒實量：會讀的深度中位 ÷ 同派現行 7 星王牌 %，N=600、封頂 200，scratchpad sim-results.md；引擎不讀）, fact（典故出處，不上畫面） }
  //   數字照模擬調過（11-16）：比星多算 2→3（我們與他們、夏日音牆、口是心非、讓我想一想）、拆穿回血 ×2→×1（四面回授、年度結算）、彈回只在被剋時（流亡者回敬、浪打回頭）
  //   winHeal：旗標下打贏回幾聲望（現行 C.trial.heal 3；FRAME 方案 B／Balance 棒建議 4：純輔助卡補不回 7 星那手保住的聲望，改這一個數字就能拿掉）
  //   頂點卡只放王牌格（engine：不進客人牌組、箱子、收音機、種子）；這 42 張新卡（C.apexTrialOnly）旗標關時畫面要當作不存在（唱片櫃分母等，見 CONTRACT.md）
  // ===================================================================
  C.apexTrial = {
    winHeal: 4,
    hall: [
      { card: "radiohead|ok computer", id: 'okc-airbag', name: '安全氣囊', text: '氣囊救了你一命：回 2 聲望。', timing: 'hand', op: 'heal', params: { n: 2 }, hold: null,
        grade: '主力（預設）', power: 89, fact: '開場曲〈Airbag〉唱的是車禍生還（An airbag saved my life）；回聲望＝保住帶著走的聲望。預設那一張：新手第 1 手就用也不浪費。' },
      { card: "glenn gould|bach: the goldberg variations (1955)", id: 'gould-variations', name: '三十段變奏', text: '一段詠嘆調變三十次：這場比星多算 1。', timing: 'duel', op: 'mirrorPlus', params: { n: 1 }, hold: null,
        grade: '主力', power: 87, fact: '《郭德堡變奏曲》＝一段詠嘆調＋30 段變奏，最後詠嘆調再回來；1955 年錄音是顧爾德的第一張唱片。一個主題撐全曲＝一個效果撐整場。' },
      { card: "miles davis|kind of blue", id: 'kob-so-what', name: '那又怎樣', text: '比輸了又怎樣：這手比星輸了不扣。', timing: 'hand', op: 'loseZero', params: {}, hold: null,
        grade: '特色', power: 79, fact: '開場曲〈So What〉＝那又怎樣。敢「疑」、跟他正面比，輸了不扣；「信」那條路照樣會被剋。' },
      { card: "the beatles|abbey road", id: 'abbey-carry-weight', name: '扛起重擔', text: '這場比星多算 1，被剋少扣 1。', timing: 'duel', op: 'combo', params: { ops: [{ op: 'mirrorPlus', params: { n: 1 } }, { op: 'shield', params: { n: 1 } }] }, hold: null,
        grade: '主力', power: 94, fact: 'B 面組曲裡的〈Carry That Weight〉：比星有份量、被剋也扛得住一點（少扣最少扣 1）。' },
      { card: "pink floyd|the dark side of the moon", id: 'dsotm-us-them', name: '我們與他們', text: '正面比個高下：這手比星多算 3。', timing: 'hand', op: 'mirrorPlus', params: { n: 3 }, hold: null,
        grade: '主力', power: 86, fact: '〈Us and Them〉＝我們與他們，正面比。留到正面對決那手才用。' },
      { card: "bob marley & the wailers|exodus", id: 'exodus-lights-low', name: '調暗燈光', text: '燈光調暗一點：這手他的唱片少 1 星。', timing: 'hand', op: 'eStar', params: { n: 1 }, hold: null,
        grade: '主力', power: 85, fact: '專輯裡的〈Turn Your Lights Down Low〉：把他的唱片的光調暗一格。' },
      { card: "大滝詠一|a long vacation", id: 'longvac-wall', name: '夏日音牆', text: '音牆疊得厚：這手比星多算 3。', timing: 'hand', op: 'mirrorPlus', params: { n: 3 }, hold: null,
        grade: '主力', power: 86, fact: '大瀧詠一學 Phil Spector「音牆」的厚實編曲；封面是永井博的泳池插畫。聲音疊得厚＝正面比多兩星份量。' },
      { card: "michael jackson|thriller", id: 'thriller-bestseller', name: '史上最暢銷', text: '百大專輯份量最重：這手你的唱片 +1 星。', timing: 'hand', op: 'star', params: { n: 1 }, hold: null,
        grade: '明星', power: 100, fact: '金氏世界紀錄列為史上最暢銷的專輯：「百大專輯講份量」最直接的一張。殿堂唯一的 +1 星（模擬要盯的那一張）。' },
      { card: "鄧麗君 teresa teng|淡淡幽情", id: 'teng-longlast', name: '但願人長久', text: '留著：被剋少扣 1；用掉：這手他少 1 星。', timing: 'hold', op: 'eStar', params: { n: 1 }, hold: { op: 'shield', params: { n: 1 } },
        grade: '特色', power: 83, fact: '整張把古典詩詞譜成歌，〈但願人長久〉唱的是蘇軾〈水調歌頭〉：留得越久越好，捨得放才換一次大的。' },
      { card: "張雨生|口是心非", id: 'chang-two-faced', name: '口是心非', text: '他說的不算：這手比星多算 3，輸了不扣。', timing: 'hand', op: 'combo', params: { ops: [{ op: 'mirrorPlus', params: { n: 3 } }, { op: 'loseZero', params: {} }] }, hold: null,
        grade: '主力', power: 86, fact: '同名曲〈口是心非〉：嘴上說的跟心裡想的不一樣，正好是唬人。不信提示、直接正面比；「信」那條路照樣會被剋。' },
      { card: "guru|jazzmatazz, vol. 1", id: 'jazzmatazz-live', name: '真人進棚', text: '留著：同色同星扣他 1；用掉：這手比星多算 3。', timing: 'hold', op: 'mirrorPlus', params: { n: 3 }, hold: { op: 'tieWin', params: { n: 1 } },
        grade: '特色', power: 88, fact: 'Guru 說 Jazzmatazz 的構想是把原本被取樣的那些樂手真的請進錄音室（Donald Byrd、Roy Ayers 等現場演奏，他在上面饒舌；data/artist-intros guru）。留著＝取樣那份小份量，用掉＝正主進棚。I-1 換下《讓我想一想》，能力照同一個原語（power 沿用，未重量）。' },
      { card: "daft punk|discovery", id: 'discovery-stronger', name: '更快更強', text: '更硬更好更快更強：這場比星多算 1。', timing: 'duel', op: 'mirrorPlus', params: { n: 1 }, hold: null,
        grade: '主力', power: 87, fact: '〈Harder, Better, Faster, Stronger〉；整張專輯後來配成一整部動畫電影《Interstella 5555》（2003）：一整張＝一整場。' },
      { card: "slum village|fan-tas-tic, volume 1", id: 'slum-offbeat', name: '錯開的拍子', text: '拍子故意錯開：這手他的唱片少 1 星。', timing: 'hand', op: 'eStar', params: { n: 1 }, hold: null,
        grade: '主力', power: 85, fact: 'Slum Village 的聲音核心是 Jay Dee（J Dilla）在 MPC 上手動敲擊、讓元素錯位，做出非直拍也非搖擺的「第三種時間感」（data/artist-intros slum village、j dilla）。拍子不踩在格子上，他的唱片就對不準。I-1 換下《范特西》，能力照同一個原語。' },
      { card: "art blakey and the jazz messengers|moanin'", id: 'moanin-press-roll', name: '雷鳴滾奏', text: '鼓聲一路推到底：這場比星多算 1。', timing: 'duel', op: 'mirrorPlus', params: { n: 1 }, hold: null,
        grade: '主力', power: 87, fact: 'Art Blakey 的鼓以雷鳴般的 press roll 著稱，協助確立 hard bop、把鼓推上獨奏位置（data/artist-intros art blakey and the jazz messengers）。鼓在後面撐一整晚＝整場有效。I-1 換下《To Pimp a Butterfly》，能力照同一個原語。' },
      { card: "濁水溪公社|台客的復仇", id: 'loh-taike', name: '台客的復仇', text: '台客回來討公道：這手他的唱片少 1 星。', timing: 'hand', op: 'eStar', params: { n: 1 }, hold: null,
        grade: '主力', power: 85, fact: '濁水溪公社自稱走「台客」路線，把龐克、噪音、民謠與那卡西揉在一起，以台語寫社會亂象與基層生活（data/artist-intros 濁水溪公社）；盤名就是台客的復仇。I-1 換下《之乎者也》（店主 11-20 退出頂點唱片），能力照同一個原語。' }
    ],
    pearl: [
      { card: "barney wilen|zodiac", id: 'zodiac-borrow', name: '黃道借星', text: '借他的星：這場你剋他一律剋得動，扣你我較大的星數。', timing: 'duel', op: 'theirStar', params: {}, hold: null,
        grade: '明星（預設）', power: 103, fact: '法國次中音薩克斯風手，年輕時吹過 Miles Davis《死刑台與電梯》配樂；1966 年這張轉進自由爵士。黃道＝星座：借他的唱片的星來扣他。' },
      { card: "beyond|再見理想", id: 'beyond-selffund', name: '自掏腰包', text: '硬碰大牌：這場你剋他一律剋得動，扣你我較大的星數。', timing: 'duel', op: 'theirStar', params: {}, hold: null,
        grade: '明星', power: 103, fact: '出道前自己出錢錄、以卡帶發行的第一張：沒有唱片公司撐腰，照樣跟大牌硬碰。' },
      { card: "harry roesli|ken arok", id: 'kenarok-rise', name: '草莽稱王', text: '草莽挑王：這場你剋他，他高你 3 星以上才剋不動。', timing: 'duel', op: 'pThr', params: { n: 3 }, hold: null,
        grade: '主力', power: 90, fact: '印尼搖滾歌劇，取材爪哇傳說：Ken Arok 出身草莽、奪位開創新王朝。小人物也剋得動高他一截的對手。' },
      { card: "生活向上委員会|生活向上委員会ニューヨーク支部", id: 'seikatsu-ny', name: '紐約支部', text: '闖蕩紐約：這場你剋他，他高你 3 星以上才剋不動。', timing: 'duel', op: 'pThr', params: { n: 3 }, hold: null,
        grade: '主力', power: 90, fact: '梅津和時隻身前往紐約，投入下東城的 loft 爵士圈；1975 年他與原田依幸在那裡結識 Ahmed Abdullah、William Parker 等人，錄下這張（data/artist-intros 梅津和時、生活向上委員会）。外地來的小團也剋得動大場面。I-1 換下《地下人》，能力照同一個原語。' },
      { card: "灰野敬二|滲有無", id: 'haino-seep', name: '滲透', text: '滲過去：這場你剋他，他高你 3 星以上才剋不動。', timing: 'duel', op: 'pThr', params: { n: 3 }, hold: null,
        grade: '主力', power: 90, fact: '盤名的「滲」：聲音一點一點滲過去，他靠星數築起的「剋不動」那道牆被滲穿。' },
      { card: "楊祖珺|楊祖珺", id: 'yang-unbanned', name: '禁不掉', text: '禁不掉：這場你剋他，他高你 3 星以上才剋不動。', timing: 'duel', op: 'pThr', params: { n: 3 }, hold: null,
        grade: '主力', power: 90, fact: '唱過李雙澤〈美麗島〉的民歌手；那首歌後來成了禁歌，她轉進社運：想擋也擋不住。（只講那首歌，不說這張專輯被禁）' },
      { card: "嘉手苅林昌|嘉手苅林昌", id: 'kadekaru-shima', name: '島唄之神', text: '老神在在：這場你剋他，他高你 3 星以上才剋不動。', timing: 'duel', op: 'pThr', params: { n: 3 }, hold: null,
        grade: '主力', power: 90, fact: '被稱為「島唄之神」的沖繩民謠歌手：老神在在，一把三線也壓得住比他大的對手。（原本的「留著」型字寫不清楚，改成整場剋得動）' },
      { card: "モア|モア", id: 'moa-matsuri', name: '祭典之歌', text: '這場被剋時，扣你的星有一半彈回去扣他。', timing: 'duel', op: 'bounce', params: { lose: false }, hold: null,
        grade: '新手向', power: 66, fact: '1983 年日本私製盤，〈まつりの歌〉分成 Part 1、Part 2 放在 A、B 兩面（Discogs https://www.discogs.com/release/20594359）：打過來的，有一半在另一面還回去。I-1 換下《Blue Notes for Mongezi》，能力照同一個原語。' },
      { card: "小久保隆|get at the wave", id: 'kokubo-wave', name: '浪打回頭', text: '這場被剋時，扣你的星有一半彈回去扣他。', timing: 'duel', op: 'bounce', params: { lose: false }, hold: null,
        grade: '新手向', power: 66, fact: '日本環境音樂。盤名的浪：打過來的浪有一半退回去。' },
      { card: "derek bailey|solo guitar volume 1", id: 'bailey-solo', name: '一把吉他', text: '一把吉他：這手你剋他一律剋得動，扣你我較大的星數。', timing: 'hand', op: 'theirStar', params: {}, hold: null,
        grade: '特色（看時機）', power: 69, fact: '自由即興吉他宗師的第一張獨奏（1971，他參與創辦的 Incus 發行）：一個人一把吉他，正面對上整個傳統。' },
      { card: "gorilla biscuits|demo 1987", id: 'gb-demo', name: '一卷 demo', text: '這手你剋他一律剋得動，扣你我較大的星數。', timing: 'hand', op: 'theirStar', params: {}, hold: null,
        grade: '特色（看時機）', power: 69, fact: '紐約硬蕊樂團出道前的一卷 demo 帶：最小的發行形式，扣的卻是大牌的份量。' },
      { card: "高柳昌行|eclipse-侵蝕", id: 'takayanagi-erode', name: '侵蝕', text: '以彼之道：這手你剋他一律剋得動，扣你我較大的星數。', timing: 'hand', op: 'theirStar', params: {}, hold: null,
        grade: '特色（看時機）', power: 69, fact: '盤名「侵蝕」：拿他自己的唱片的份量反過來蝕掉他（以彼之道，還施彼身）。日本自由爵士吉他手。' },
      { card: "1976|late summer of 1976 不插電現場實況", id: '1976-unplugged', name: '不插電', text: '拔掉插頭：這手你剋他一律剋得動，扣你我較大的星數。', timing: 'hand', op: 'theirStar', params: {}, hold: null,
        grade: '特色（看時機）', power: 69, fact: '拔掉插頭、音量最小的一場，照樣扣得到大牌的份量。台灣獨立樂團。' },
      { card: "black renaissance|body, mind and spirit", id: 'blackren-heal', name: '身心靈', text: '身心靈都養回來：回 2 聲望。', timing: 'hand', op: 'heal', params: { n: 2 }, hold: null,
        grade: '主力', power: 97, fact: '盤名就是身、心、靈：回聲望＝養回來。Harry Whitaker 帶的一次性錄音，靈性爵士的冷門聖杯。' },
      { card: "alton ellis|a new day", id: 'alton-newday', name: '新的一天', text: '新的一天重新站起來：回 2 聲望。', timing: 'hand', op: 'heal', params: { n: 2 }, hold: null,
        grade: '主力', power: 97, fact: '盤名「新的一天」＝重新站起來、回一口氣。rocksteady 教父。' }
    ],
    heresy: [
      { card: "swans|filth", id: 'filth-expose', name: '揭穿髒招', text: '唬人是髒招：這場抓到他唬你，扣加倍。', timing: 'duel', op: 'crit', params: { mult: 2 }, hold: null,
        grade: '主力（預設）', power: 88, fact: 'Swans 第一張錄音室專輯，以極慢、極重、極大音量出名。Filth＝骯髒：他唬你是髒招，揭穿就加倍奉還。' },
      { card: "ornette coleman|free jazz: a collective improvisation", id: 'freejazz-double', name: '雙四重奏', text: '兩組四重奏齊上：這場抓到他唬你，扣加倍。', timing: 'duel', op: 'crit', params: { mult: 2 }, hold: null,
        grade: '主力', power: 88, fact: '兩組四重奏各佔立體聲左右聲道，一整首集體即興佔滿兩面黑膠（封面開窗是 Jackson Pollock 的畫）。兩組＝加倍，一整首＝整場。' },
      { card: "captain beefheart & his magic band|trout mask replica", id: 'trout-mask-off', name: '撕下面具', text: '面具撕下來：這場抓到他唬你，扣加倍。', timing: 'duel', op: 'crit', params: { mult: 2 }, hold: null,
        grade: '主力', power: 88, fact: '專輯名＝鱒魚面具複製品，封面上 Beefheart 戴著一顆魚頭；Frank Zappa 製作。唬人就是戴面具，撕下來。' },
      { card: "discharge|hear nothing see nothing say nothing", id: 'hnsnsn-hear-nothing', name: '什麼都不聽', text: '他說的都不聽：這場抓到他唬你，扣三倍。', timing: 'duel', op: 'crit', params: { mult: 3 }, hold: null,
        grade: '主力', power: 89, fact: 'Discharge 第一張專輯，D-beat 這個名字就來自這個團。專輯名三個 Nothing＝三倍；「不聽」他的提示，正好就是「疑」。' },
      { card: "lou reed|metal machine music", id: 'mmm-feedback', name: '四面回授', text: '回授：這場抓到他唬你，扣到的一半回你聲望。', timing: 'duel', op: 'critLeech', params: { mult: 1 }, hold: null,
        grade: '主力', power: 93, fact: '雙張黑膠四面全是吉他回授疊出來的噪音。回授＝訊號繞回自己：扣到他的，有一半繞回你身上；四面一口氣放完＝整場。' },
      { card: "throbbing gristle|the second annual report", id: 'tg-annual-report', name: '年度結算', text: '對帳：這場抓到他唬你，扣到的一半回你聲望。', timing: 'duel', op: 'critLeech', params: { mult: 1 }, hold: null,
        grade: '主力', power: 93, fact: 'TG 第一張專輯，由自家 Industrial Records 發行，「工業音樂」這個詞就從這個廠牌來。專輯名＝第二份年度報告：整場記帳，抓到唬人那筆，一半入你口袋。' },
      { card: "alvin lucier|i am sitting in a room", id: 'lucier-room', name: '一遍又一遍', text: '一遍遍錄回來：這場抓到他唬你，扣到的一半回你聲望。', timing: 'duel', op: 'critLeech', params: { mult: 1 }, hold: null,
        grade: '主力', power: 93, fact: '念一段話錄下來，放回房間再錄，一遍又一遍，到最後只剩房間的共振。一遍遍「回來」＝整場回聲望。' },
      { card: "les rallizes dénudés|'77 live", id: 'rallizes-denuded', name: '赤裸裸', text: '剝個精光：照出這手提示是真話還是唬人。', timing: 'hand', op: 'reveal', params: {}, hold: null,
        grade: '明星', power: 117, fact: '1977 年 3 月在東京立川的現場錄音，1991 年才發行；團名的 Dénudés 是法文「剝光、赤裸」。現場盤＝台下看得一清二楚。' },
      { card: "ryoji ikeda|+--", id: 'ikeda-plusminus', name: '正負號', text: '非正即負：照出這手提示是真話還是唬人。', timing: 'hand', op: 'reveal', params: {}, hold: null,
        grade: '明星', power: 117, fact: '池田亮司用正弦波、高頻脈衝做的專輯，名字就是「正或負」：照出來只給二選一的答案，真或唬。' },
      { card: "非常階段|蔵六の奇病", id: 'hijokaidan-exit', name: '逃生梯', text: '先走逃生梯：回 2 聲望。', timing: 'hand', op: 'heal', params: { n: 2 }, hold: null,
        grade: '主力', power: 100, fact: '團名「非常階段」＝日文的緊急逃生梯；《蔵六の奇病》是日本噪音早期經典。打不下去先走逃生梯，保住帶著走的聲望。異端裡新手也有感的一張。' },
      { card: "einstürzende neubauten|kollaps", id: 'neubauten-collapse', name: '一拆就塌', text: '謊話一拆就塌：這場抓到他唬你，扣加倍。', timing: 'duel', op: 'crit', params: { mult: 2 }, hold: null,
        grade: '主力', power: 88, fact: '團名＝倒塌的新建築，第一張專輯 Kollaps＝崩塌，拿廢鐵、電鑽當樂器。他的謊話一拆就塌。' },
      { card: "零與聲音解放組織|z.s.l.o.", id: 'zslo-zero', name: '往零推', text: '往零推一格：這手他的唱片少 1 星。', timing: 'hand', op: 'eStar', params: { n: 1 }, hold: null,
        grade: '主力', power: 94, fact: '林其蔚等人在 1990 年代初組成的台灣噪音先驅。團名的「零」：把他的唱片往零推一格。異端頂點唱片裡唯一的台灣盤。' },
      { card: "sunn o)))|black one", id: 'sunn-low-end', name: '低頻壓頂', text: '低頻壓下來：這手他的唱片少 1 星。', timing: 'hand', op: 'eStar', params: { n: 1 }, hold: null,
        grade: '主力', power: 94, fact: '以極大音量、拉得極長的低頻聞名，台上披連帽長袍、滿台煙霧：噪音蓋過他，壓下去一顆星。' },
      { card: "napalm death|scum", id: 'scum-one-second', name: '一秒鐘', text: '一秒就結束：這手抓到他唬你，扣三倍。', timing: 'hand', op: 'crit', params: { mult: 3 }, hold: null,
        grade: '特色', power: 72, fact: '常被當成 grindcore 的起點；裡面的〈You Suffer〉只有一秒多，金氏世界紀錄列為最短的歌。一秒＝只有這一手。' },
      { card: "peter brötzmann|machine gun", id: 'brotzmann-machine-gun', name: '機關槍', text: '留著：剋中多扣 1；用掉：這手抓到他唬你扣三倍。', timing: 'hold', op: 'crit', params: { mult: 3 }, hold: { op: 'counterPlus', params: { n: 1 } },
        grade: '特色', power: 80, fact: '1968 年的八重奏錄音，歐洲自由爵士代表作，名字就叫機關槍：平常一發一發點放（剋中多扣 1），用掉就整排掃出去。' }
    ],
    // 畫面字（FRAME 第 7 節；{x} 由畫面代入）
    ui: {
      slot: '名盤', use: '用這張', used: '用過', usedNote: '這場用過了', noStar: '名盤不比星。',
      timing: { hand: '這手', duel: '整場', hold: '留著' },
      rule: '你的名盤不比星，每場用一次；客人的照舊 7 星。',     // 一句話規則（規則卡第 6 行；藏家、第 5 位起的客人帶的王牌照舊 7 星比星，審查 11-16）
      intro: '「接下來，名盤不上場比星，改成一場幫你一次。」',       // 序章打完、第 1 位開打前，老闆說（然後跳挑王牌面板）
      pickTitle: '「這派的名盤有十五張，挑一張帶著。」', pickGo: '就這張', pickSame: '就帶這張',
      pickLine: '{name}・{timing}：{text}',                           // 挑王牌面板第二行：能力名・時機：說明
      infoTitle: '名盤能力',                                          // 唱片資訊多一塊
      revealHonest: '真話', revealBluff: '唬人！',                    // 看穿：提示框上蓋的章
      fired: '名盤《{album}》：{name}',                              // 發動那一刻提示框下面跳的一行
      healToast: '聲望 +{n}',                                         // 回聲望（發動當下）
      rulesFoot: '你開局 {hp} 聲望（升級會加），打贏回 {heal}；客人 {normal}、傳說藏家 {boss}。',   // 規則卡頁尾第 2 行（旗標下；{heal}＝winHeal）
      // 介面棒加的（ui.js）：tag＝標題牌與挑王牌面板角上的小字；tutNote＝序章挑王牌那行、教學那場開打的吐司（教學照舊 7 星，FRAME 1.6）
      tag: '頂點唱片試做', tutNote: '教學這場名盤照舊 7 星，之後一場幫你一次。',
      // 審查 11-16 補的：full＝只會回聲望的王牌在聲望滿時（不能發動）能力框那行；結果框：hitBoth＝同一手兩邊都扣（彈回）、loseFree＝比星輸了但王牌免扣、
      //   eAceNote＝他丟的是他帶的王牌（照舊 7 星比星）時結果行補的一句
      full: '聲望是滿的，掉了再用。', hitBoth: '你 −{p}，他 −{e}', loseFree: '你輸了，但不扣。', eAceNote: '他的名盤照舊 7 星',
      // 店主 11-16「給我一個可以跳過序章、直接玩輔助卡版本的選項」：標題畫面多一顆鈕（只在 ?apex=1）；skipSub＝鈕下的小字
      skip: '跳過序章，直接開打 ▸', skipSub: '名盤試做・挑一張就開始', skipAgain: '再按一次：放棄這一趟、直接開打',
      skipSubFirst: '名盤試做・先挑你的初始流派',   // 新存檔（一派都還沒解鎖）：鈕下的小字（審查 11-16：這一下會定下初始流派）
      // 頂點卡也要收集（店主 11-16）：一開始只有初始流派預設那一張；每打倒一位傳說藏家，收他帶的那一張。挑王牌面板沒收到的灰掉、上鎖
      got: '已收 {n}／{total}',                    // 挑王牌面板：這派收了幾張
      notYet: '還沒收到', lockCard: '打贏傳說藏家收集',   // 挑王牌面板：點了沒收到的那一張，說明那行（「還沒收到：打倒傳說藏家收集」）；點老闆小選單換不了時的小字
      lockNote: '有鎖的還沒收到：打贏傳說藏家收集',       // 挑王牌面板：沒點別的時候灰字那行（這派有沒收到的、或有鎖住的派；審查 11-16：原本要先點一張鎖住的才看得到）
      pickKeep: '還是帶《{album}》',                       // 挑王牌面板：點了沒收到的那一張（說明換成那一張）時的大鈕＝按下去帶的是原本選中那一張（審查 11-16）
      gotNew: '收進唱片櫃，下一趟開局可以換',        // 打倒傳說藏家收到新的一張（沒有解鎖新的一派時）
      noneMore: '還沒收到別張名盤'                   // 點老闆小選單：一派一張、沒得換時「換一張王牌」改成這句
    },
    // 一次性老闆小提示（旗標下多兩則；≤20 字）
    tips: { tip_apex: '名盤一場用一次，不佔這一手。', tip_apexMiss: '名盤要碰到條件才有用。' },
    // 結果行補的一句（engine outcome 的 notes：{apex, op, src, d, h, text}；{d}＝這手王牌替你多賺／少扣幾點、{h}＝回幾聲望、{name}＝能力名）
    //   combo（兩個原語合一）用 combo；none＝發動那手沒碰到條件；noneHonest＝拆穿類發動那手他沒唬你
    notes: {
      heal: '名盤：回 {d} 聲望',
      star: '名盤：你 +1 星，多賺 {d}', eStar: '名盤：他少 1 星，多賺 {d}', mirrorPlus: '名盤：比星多算，多賺 {d}',
      loseZero: '名盤：比星輸了不扣，少扣 {d}', tieWin: '名盤：同色同星，他 −{d}',
      shield: '名盤：被剋少扣 {d}', halfIn: '名盤：被剋減半，少扣 {d}',
      theirStar: '名盤：以小搏大，多賺 {d}', pThr: '名盤：剋得動了，多賺 {d}', bounce: '名盤：彈回去 {d}',
      crit: '名盤：拆穿！多扣 {d}', critLeech: '名盤：拆穿！多扣 {d}，回 {h} 聲望', leech: '名盤：拆穿！回 {h} 聲望', leechFull: '名盤：拆穿！聲望是滿的，沒回到',
      counterPlus: '名盤：剋中多扣 {d}', counterMult: '名盤：剋中加倍，多扣 {d}',
      combo: '名盤：{name}，多賺 {d}',
      none: '名盤：這手沒碰到，沒作用', noneHonest: '名盤：他這手沒唬你，沒作用'
    },
    holdNotes: { shield: '名盤（留著）：被剋少扣 {d}', tieWin: '名盤（留著）：同色同星，他 −{d}', counterPlus: '名盤（留著）：剋中多扣 {d}' }
  };
  C.apexTrialTag = '新';
  // 只有試做才用到的 42 張（三派 15 張扣掉 C.aces）：旗標關時畫面當作不存在（唱片櫃「認識過 m／N」的 N、搜尋、匯出給主站的卡池…）
  C.apexTrialOnly = [];
  ['hall', 'pearl', 'heresy'].forEach(function (t) { C.apexTrial[t].forEach(function (x) { if (x.card !== C.aces[t]) C.apexTrialOnly.push(x.card); }); });

  // ===================================================================
  // v6 第 3 段「王牌＝輔助牌」出貨（店主 11-28 第 2 條「王牌當輔助卡怎麼不見了？」→ 放最右側獨立一格；12-01「開局會改成五張？還有王牌輔助牌？」、
  //   「輔助牌可以讓對手牌組少一張牌或兩張牌…一些 debuff」）。規格 scratchpad v6/s3/design.md（量測、試過的方案、選定方案）。
  //   on：true＝出貨（正式遊戲預設就是輔助牌：engine fightSetup／encStart 沒給 o.apex 就開；畫面 ?apex=0＝現行 7 星、?apex=1＝45 張試做）。
  //     退回＝false：這一節沒有任何程式讀（跟 a605b245b 逐字相同；sim n60 會讀的＋新手 JSON cmp 驗過，見 scratchpad v6/s3/engine.md）。
  //   list：出貨的頂點卡（每派第 1 張＝這派預設：經典、冷門＝C.aces，異端改 Rallizes 看穿〔Filth 留在序章 7 星教學〕；第 2 張＝debuff；兩張一開始都擁有）。trial：畫面 ?apex=1 時設 true＝照 C.apexTrial 每派 15 張（試做照舊）。
  //   abil：{卡 id: 蓋過 C.apexTrial 那一張的欄位}（engine apexList 合併；名字、說明、典故只用 C.apexTrial 原本查過的典故，見各筆 fact）。
  //   gift5：開局第 5 張送的（engine giftsOf；序章那趟也是 5 張，教學劇本外的那一張排到牌堆最後）。winHeal：輔助牌模式打贏回幾（{normal, elite, boss}；null＝照 C.trial），不再用 C.apexTrial.winHeal 4。
  //   grow：王牌養成（存檔層）：need＝Lv2／Lv3 要幾點（這張王牌「有發動、這場打贏」一場 1 點；engine finishFight 回 aceXp）；cards＝每張 Lv2、Lv3 換成什麼。
  //   notes：debuff 的結果句（{d}＝拿掉幾張、{x}＝封住那色）。
  // ===================================================================
  C.assist = {
    on: true,
    trial: false,
    encore: false,   // 輔助牌不翻面（7 星王牌那半照舊）：少一層規則，量起來會讀的 −0.9、新手一樣；養成 Lv2 起翻面回來（grow.cards[…].encore）
    list: {
      hall: ["radiohead|ok computer", "bob marley & the wailers|exodus"],
      pearl: ["barney wilen|zodiac", "高柳昌行|eclipse-侵蝕"],
      heresy: ["les rallizes dénudés|'77 live", "einstürzende neubauten|kollaps"]
    },
    abil: {
      "bob marley & the wailers|exodus": { id: 'exodus-lights-out', name: '調暗燈光', text: '燈光調暗：下一手，他最強那色出不了。', timing: 'duel', op: 'seal', params: { n: 1 }, hold: null,
        grade: 'debuff', fact: '專輯裡的〈Turn Your Lights Down Low〉（C.apexTrial 原典故）：把他最亮的那一色調暗到出不了。' },
      "高柳昌行|eclipse-侵蝕": { id: 'takayanagi-erode', name: '侵蝕', text: '一點一點蝕掉：他最大的一張沒了。', timing: 'hand', op: 'deckCut', params: { n: 1 }, hold: null,
        grade: 'debuff', fact: '盤名「侵蝕」（C.apexTrial 原典故；日本自由爵士吉他手）：把他帶的裡面最有份量的那一張先蝕掉。' },
      "einstürzende neubauten|kollaps": { id: 'neubauten-collapse', name: '一拆就塌', text: '一拆就塌：他最大的兩張沒了。', timing: 'hand', op: 'deckCut', params: { n: 2 }, hold: null,
        grade: 'debuff', fact: '團名＝倒塌的新建築，第一張專輯 Kollaps＝崩塌（C.apexTrial 原典故）：他帶的一拆就塌兩張。' }
    },
    // abilLab：量過、沒出貨的 debuff 能力（engine 不讀：apexList 只合併 abil；?apex=1 試做那兩張照 C.apexTrial 原能力）。sim 量法：--patch '{"assist":{"abil":{…這一格…}}}'。
    //   少一張可挑（eHandCap，1976）兩邊都變難；他少 1 星改抽牌（Z.S.L.O.）異端已有抽 2；明指（plainHint）量在 Rallizes 上、新手到第 10 位 −26（design.md 段落 4、6）
    abilLab: {
      "1976|late summer of 1976 不插電現場實況": { id: '1976-unplug-hand', name: '不插電', text: '拔掉插頭：下一手起，他只剩兩張可挑。', timing: 'duel', op: 'eHandCap', params: { n: 2 }, hold: null,
        grade: 'debuff（沒出貨）', fact: '拔掉插頭、音量最小的一場（C.apexTrial 原典故；台灣獨立樂團）：他手上的唱片也少一張。' },
      "零與聲音解放組織|z.s.l.o.": { id: 'zslo-cut', name: '往零推', text: '往零推一格：他最大的一張沒了。', timing: 'hand', op: 'deckCut', params: { n: 1 }, hold: null,
        grade: 'debuff（沒出貨）', fact: '團名的「零」（C.apexTrial 原典故；林其蔚等人 1990 年代初組成的台灣噪音先驅）：把他帶的往零推一張。' }
    },
    gift5: { hall: "can|ege bamyasi", pearl: "jim o'rourke|eureka", heresy: "don cherry|eternal rhythm" },
    // 打贏回幾（輔助牌模式）：一般 1、菁英 3 照第 2 段；傳說藏家 3→2（會讀的少 1.6 點：沒有 7 星那一下＋第 5 張讓會讀的 n8000 +1.24，壓回 −0.39；新手第 1–5 位不受影響：藏家是每輪最後一位）。
    //   量測 design.md 段落 11（W2）；退回＝null（照 C.trial：一般 1、菁英／藏家 3）
    winHeal: { normal: 1, elite: 3, boss: 2 },
    // 養成（12-01 量過：Lv2 直接數字 +1＝會讀的到第 50 位 +15、Lv3 +22，太猛）→ Lv2＝學會翻面（輔助牌預設不翻面）、Lv3＝翻面加成 2（下一手剋中多扣 2）；
    //   全部 Lv2／Lv3 量起來會讀的到第 50 位 +1.1／+1.9、新手不變（新手很少湊到「看穿他一次」；design.md 段落 10）。立功＝有發動、這場打贏；need＝立功幾次升 Lv2／Lv3。
    //   退回＝grow: null（沒有養成：finishFight 不回 aceXp、run.aceLvs 不收）
    grow: {
      need: [10, 40], max: 3,
      cards: {
        "radiohead|ok computer": [{ encore: true }, { encore: true, encN: 2 }],
        "bob marley & the wailers|exodus": [{ encore: true }, { encore: true, encN: 2 }],
        "barney wilen|zodiac": [{ encore: true }, { encore: true, encN: 2 }],
        "高柳昌行|eclipse-侵蝕": [{ encore: true }, { encore: true, encN: 2 }],
        "les rallizes dénudés|'77 live": [{ encore: true }, { encore: true, encN: 2 }],
        "einstürzende neubauten|kollaps": [{ encore: true }, { encore: true, encN: 2 }]
      },
      // 量過不用的 Lv3（數字 +1）：OK Computer 回 3、Exodus 封 2 手、Zodiac＋被剋少扣 1、侵蝕抽 2、Rallizes＋這手 +1 星、Kollaps 抽 2 王牌也算＝全部 Lv3 會讀的 +17、新手到第 10 位 +8（design.md 段落 10）
      numbers: {
        "radiohead|ok computer": { params: { n: 3 }, text: '氣囊救了你一命：回 3 聲望。' },
        "bob marley & the wailers|exodus": { params: { n: 2 }, text: '燈光調暗：接下來兩手，他最強那色出不了。' },
        "barney wilen|zodiac": { op: 'combo', params: { ops: [{ op: 'theirStar', params: {} }, { op: 'shield', params: { n: 1 } }] }, text: '這場剋他一律剋得動、扣較大的星；被剋少扣 1。' },
        "高柳昌行|eclipse-侵蝕": { params: { n: 2 }, text: '一點一點蝕掉：他最大的兩張沒了。' },
        "les rallizes dénudés|'77 live": { op: 'combo', params: { ops: [{ op: 'reveal', params: {} }, { op: 'star', params: { n: 1 } }] }, text: '照出這手提示是真是唬，這手你 +1 星。' },
        "einstürzende neubauten|kollaps": { params: { n: 2, ace: true }, text: '一拆就塌：他最大的兩張沒了，名盤也算。' }
      }
    },
    //   sealN＝封多手（養成數字版、之後的配件：params.n > 1；{n} 手數）；deckCut0＝發動時他已經沒有別的牌可拿（只剩這手那張）
    notes: { deckCut: '名盤：他少了 {d} 張', deckCut0: '名盤：他沒別張可以拿掉了', seal: '名盤：下一手，他出不了{x}', sealN: '名盤：接下來 {n} 手，他出不了{x}',
      plainHint: '名盤：下一手起，他的提示都說清楚', eHandCap: '名盤：下一手起，他只剩兩張可挑' },
    // 畫面字（下一棒接；{x} 由畫面代入）。rule＝規則卡第 6 行「王牌 7 星，一場用一次。」換成這句（六行店主拍板：換句要店主點頭）；intro＝序章打完、第 1 位開打前老闆那句；
    //   tutL6＝序章小卡 L6（原「王牌 7 星，一場用一次」：序章後還留在「學會的規則」，不能留錯的）；lv*＝王牌養成（王牌格角標、挑王牌面板第三行、唱片資訊、領獎吐司）；
    //   cut／seal＝他的牌單被拿掉那張的小章、提示框角上封住那色的小章
    ui: {
      rule: '名盤不比星，一場用一次。',
      intro: '「教學時名盤是直接上場的。之後它不上場，一場幫你一次。」',
      pickTitle: '「這派的名盤有兩張，挑一張帶著。」',
      tutL6: '名盤一場用一次',
      lv: 'Lv{n}', lvLine: '立功 {xp}／{next}，下一級：{text}', lvMax: '名盤已經是最高級。', lvHow: '用了名盤、又打贏＝立功一次。',
      lvEnc: '學會翻面', lvEncN: '翻面加成變成 {n}',   // aceGrowView.nextKind 'encore'／'encN' 時的 {text}
      lvUp: '名盤升級！《{album}》Lv{n}',
      cut: '被拿掉', seal: '封：{x}',
      foot: '你開局 {hp} 聲望（升級會加），打贏回 {normal}；達人 {elite}、藏家 {boss}。',   // 規則卡頁尾第 2 行（winHeal 分級時；比第 2 段那行多 1 字，375×548 要量）
      // 畫面棒（v6 第 3 段）加的：
      //   開局 5 張（gift5）時序章 O12／O14 的張數（顯示時換；C.script 原句是店主句、一字不動，要店主點頭才改 content）
      giftSay: '「這五張也很適合你。收下吧。」', giftPrompt: '（老闆把五張盤遞給你。）', giftButton: '收下這五張',
      bagSay: '你把九張唱片放到櫃檯上。老闆一張一張看過，替你收進紙袋。',
      //   cutFly＝發動抽牌那一下「他還有 N 張」上方飄的字（{n} 張；被拿掉的封面另外蓋 cut 章）；sealNext＝提示框角上的章還沒生效（發動那手＝灰；生效那手照 seal）
      cutFly: '他少了 {n} 張', sealNext: '下一手封：{x}',
      //   tmNext＝封幾手的能力（seal params.n）的時機小字：engine 的 timing 是 duel（從下一手起算），畫面寫「下一手」不寫「整場」（挑王牌面板、能力框、王牌格、唱片資訊）
      tmNext: '下一手',
      //   挑王牌面板：只有兩張（出貨），每張第三行＝lvLine；第一次（Lv1、沒立功過）多一句 lvHow；唱片資訊「王牌能力」那塊同一行
      lvNow: '名盤 Lv{n}'
    },
    // 一次性老闆小提示（≤20 字）：第一次帶抽牌型、封色型王牌開打
    tips: { tip_assistCut: '拿他的唱片，越早用越划算。', tip_assistSeal: '封住那色，下一手他就出不了。' }
  };
  C.assistTag = '新';   // lint-copy：C.assist 的畫面字（能力、結果句、畫面字、小提示）

  // ===================================================================
  // 第 I 波 I-1「安可」（店主 11-20「每個王牌 發動條件加成 比如 補血的ok computer可以多家條件 如果看穿對手 可以再次發動」；
  //   規格 scratchpad v5/wave-i SPEC-I §1、附錄 Y；給畫面／sim 的契約 wave-i/build1/CONTRACT.md）。
  //   每張王牌＝原本的效果＋一條安可「{條件}，{加成}」：讀對了才有、一場一次、條件成立時這場剛好打完就留到下一位（只留一場）。
  //   on＝總開關（sim --encore off＝false：兩半都關＝現況逐字）。預設 7 星王牌那半：主線對決自動有（序章、切磋沒有）；頂點卡那半跟 ?apex=1。
  //   aceStar＝7 星王牌安可那一次是幾星（7 星會變簡單：SPEC-I 附錄 Z4 會讀的到第 50 位 +2.6 點、6 星 +0.4；11-20 修正輪 6→5：會湊條件的策略 6 星 一般玩家 +1.75，build1/FIX.md R2）；star／hit／heal＝三種加成的數字；lowPct＝背水的門檻（聲望剩幾 %）。
  //   aces＝三張預設 7 星王牌：丟出之後看穿他一次 → 王牌回到手上（5 星）；facHeresy＝?fac=1 時異端改同色比贏（異端被動本來就吃拆穿，看穿不給三份；連剋新手照提示剋就成立，不是讀牌獎勵）。
  //   byFamily＝頂點卡的家族預設（鍵＝'原語:時機'；combo 看第一個原語、留著型照發動那個原語的 hand；'*:hand'／'*:duel'＝沒列到的）：
  //     when＝經典、冷門的條件，heresy＝異端的（沒寫＝同 when），give＝加成。C.apexTrial 某張要跟家族不同才寫 encore:{when, give}（AN3 逐張量過再改，只改資料）。
  //   條件 when：caught 看穿他一次（＝結果句「你看穿了！」：他這手是看得出來的唬、你剋中）｜combo2 連剋兩手｜sameWin 同色比贏一次｜lowhp 聲望剩三成以下（只配回聲望型）。
  //     頂點卡發動那手不算（從下一手起）；7 星王牌丟出去那手就算。
  //   加成 give：again 再發動一次（手型、留著型；7 星王牌＝王牌回到手上）｜star 下一手 +1 星｜hit 下一手剋中多扣 2（在倍數之後、他的底氣之前）｜heal 回 2 聲望（當場、跟同一手其他回聲望取大）。
  // ===================================================================
  C.encore = {
    on: true, aceStar: 5, carry: true, star: 1, hit: 1, heal: 2, lowPct: 30,
    aces: { hall: { when: 'caught', give: 'again' }, pearl: { when: 'caught', give: 'again' }, heresy: { when: 'caught', give: 'again' } },
    facHeresy: 'sameWin',
    // 11-20 修正輪（build1/FIX.md R1–R3；量測 build1/fix/）：連剋兩手量起來不是讀牌獎勵（新手照提示剋就成立 52–57%）→ 全換掉：冷門、經典看穿，異端同色比贏（照出真假、回聲望例外：看穿）；
    //   會回聲望的翻面（回聲望型再發動、回 2）與整場 +1 星，--apex 逐張量起來會讀的到第 50 位 +5～+11 點（OK Computer +6.0、モア +10.9）→ 整場型與回聲望手型一律「下一手剋中多扣 2」（OKC +0.8）；
    //   手型再發動逐張量：他少 1 星／你 +1 星／照出真假再來一次也太強（Exodus 一般玩家中位 +4、鄧麗君 +4.1、Thriller 一般 +4、Z.S.L.O. +3.4、Rallizes +8.9）→ 同樣改「下一手剋中多扣 2」；
    //   比星多算（DSOTM、大滝、口是心非、Jazzmatazz）、比星輸不扣（Kind of Blue）、這手剋得動（冷門四張）、拆穿三倍（Napalm、Machine Gun）照留「再發動一次」（−1.6～+0.2）；
    //   hit 2→1（多扣 2 時 Exodus、Lou Reed、Gould、Rallizes 仍 +1～+3 點；回聲望型也一樣是 +1 就夠「讀對了有獎」）
    byFamily: {
      'heal:hand': { when: 'caught', give: 'hit' },
      'star:hand': { when: 'sameWin', give: 'hit' },
      'eStar:hand': { when: 'sameWin', give: 'hit' },
      'mirrorPlus:hand': { when: 'caught', give: 'again' },
      'tieWin:hand': { when: 'caught', give: 'again' },
      'loseZero:hand': { when: 'caught', give: 'again' },
      'theirStar:hand': { when: 'caught', heresy: 'sameWin', give: 'again' },
      'reveal:hand': { when: 'caught', give: 'hit' },
      'crit:hand': { when: 'sameWin', give: 'again' },
      'critAdd:hand': { when: 'caught', heresy: 'sameWin', give: 'again' },
      'deckCut:hand': { when: 'caught', heresy: 'sameWin', give: 'hit' },   // v6 第 3 段（C.assist）：拿牌再發動一次＝再拿＝太強，改下一手剋中多扣
      '*:hand': { when: 'caught', heresy: 'sameWin', give: 'again' },
      'mirrorPlus:duel': { when: 'caught', give: 'hit' },
      'theirStar:duel': { when: 'caught', heresy: 'sameWin', give: 'hit' },
      'pThr:duel': { when: 'caught', heresy: 'sameWin', give: 'hit' },
      'bounce:duel': { when: 'caught', give: 'hit' },
      'crit:duel': { when: 'caught', give: 'hit' },
      'critAdd:duel': { when: 'caught', heresy: 'sameWin', give: 'hit' },
      'critLeech:duel': { when: 'sameWin', give: 'hit' },
      '*:duel': { when: 'caught', heresy: 'sameWin', give: 'hit' }
    },
    // 畫面字（{n}＝加成的數字、{star}＝翻面那張王牌幾星、{album}＝王牌專輯名、{verb}＝發動｜丟；engine encoreLine／encoreTag 會代入條件句與加成句）
    //   店主 11-20 改名：玩家看得到的字一律叫「翻面」（唱片翻到 B 面再來一次），不叫「安可」（lint-copy 擋）；程式識別字（encore）照舊
    ui: {
      name: '翻面',
      when: { caught: '看穿他一次', combo2: '連剋兩手', sameWin: '同色比贏一次', lowhp: '聲望剩三成以下' },
      give: { again: '再用一次', ace: '名盤回到手上（{star} 星）', star: '下一手 +{n} 星', hit: '下一手剋中多扣 {n}', heal: '回 {n} 聲望' },
      tpl: '翻面：{when}，{give}。',                 // 頂點卡：「翻面：看穿他一次，再發動一次。」
      aceTpl: '翻面：丟出之後{when}，{give}。',      // 7 星王牌：「翻面：丟出之後看穿他一次，王牌回到手上（5 星）。」
      tagWhen: { caught: '看穿', combo2: '連剋', sameWin: '同色贏', lowhp: '背水' },
      tagGive: { again: '再一次', ace: '再丟', star: '+{n} 星', hit: '多扣 {n}', heal: '回 {n}' },
      tag: '{when}→{give}',                          // 王牌格下方的籤（灰＝還在等、金＝翻面了）
      lit: '翻面！{give}',                            // 成立那手：結果句多一行小字
      litCarry: '翻面！留到下一位',                    // 成立那手剛好打完這場（王牌這時不回來；修正輪）
      toast: '翻面！《{album}》可以再{verb}一次', verbApex: '用', verbAce: '丟',
      next: { star: '下一手 +{n} 星', hit: '下一手剋中多扣 {n}' },   // 王牌格下方小字（加成等著用的時候）
      note: { star: '翻面：+{n} 星', hit: '翻面：剋中多扣 {n}' },    // 吃加成那手的結果句小字（engine outcome 的 notes）
      healToast: '翻面：聲望 +{n}',
      carry: '翻面留到下一位',                         // 領獎畫面小字（這場剛好打完）
      carryTag: '翻面×1',                              // 下一場王牌格的金籤
      infoTitle: '名盤翻面',                           // 唱片資訊「王牌能力」區多一行的標題
      first: '「看到沒？讀對了，唱片翻到 B 面再來一次。」',   // 第一次翻面成立（save.seen.encore），老闆說
      // 規則卡翻面那段（11-20 修正輪：寫具體的）＝這一趟王牌的翻面句（engine encoreLine）＋ruleCarry；?apex=1 還沒有這一趟＝ruleApex
      ruleApex: '翻面：做到名盤下方籤上寫的條件，就有加成。',
      ruleCarry: '剛好打完就留到下一位。',                   // 規則卡翻面句後面接這句
      ruleHead: '翻面（例外）',                              // 規則卡翻面那段開頭（「翻面：」換成這個）：第 6 行「王牌 7 星，一場用一次」的例外（六行店主拍板、不改字）
      exc: '（翻面例外）',                                  // 「王牌…一場用一次」後面補（規則卡第 6 行、挑王牌面板、老闆小提示）
      tipAce: '名盤 7 星，一場用一次（翻面例外）。',         // 老闆小提示 tip_ace（翻面開著時換掉 C.coachTips 那句；≤20 字）
      tipApex: '名盤一場用一次（翻面例外），不佔這手。',   // ?apex=1 老闆小提示 tip_apex（同上）
      stamp: '翻面！',                                  // 成立那手：你頭上飄的小章
      recap: '翻面'                                     // 上一手詳情／這場紀錄：成立那手的章
    }
  };
  C.encoreTag = '新';

  // ===================================================================
  // 第 I 波 I-2：上場＋耐聽（scratchpad v5/wave-i SPEC-I §3、§5；給畫面／sim／e2e 的契約 wave-i/build2/CONTRACT.md）
  //   店主 11-20：「卡好像可以設計類似耐久度的東西 或出牌次數限制 不然才第15回合 專輯已經固定不會想再購買或換牌」「一次能帶五張上場 發燒配件 或是 天賦 能讓帶上場的」
  //   §12-1 店主沒回＝照（甲）每輪挑：第 2 輪起（新帳號第一趟第 11 位起），每輪從包包挑 n 張上場（手牌＝這 n 張，每手都看得到全部）；
  //     替補＝配件「唱片袋側袋」（slotRelic）或樂歷 Lv3（C.career.ladder 的 bench 格），每位開打前可以拿替補換掉上場的一張；最多 max 張（上場＋替補）。
  //   耐聽（C.wear）：上場制那幾輪起，唱片在主線對決每出一次用掉 1 格；grooves 格用完＝聽膩一層（主打軸 −star 星、最低 1 星；最多 maxLayers 層，之後不再扣）；
  //     一整輪沒上場（坐板凳）＝換輪時聽膩全清、耐聽回滿。說情重打那場、序章、切磋不算。王牌、頂點卡不算。
  //   on：兩個一起開、一起關（單開上場會變簡單、單開耐聽會變難；SPEC-I §A-5）；?lineup=1／?lineup=0＝畫面開機把兩個都設 true／false（sim --lineup on／off）。
  //     出貨開（11-22 修正棒）：n4000 同一批客人 W1–W5、L1、L2、L3（e2e 一般輪 2 下）、§9 三條、檔頭門檻全過；替補（樂歷 Lv3／側袋）那組 W2 也過、W3 照規格只在沒替補時判（build2/FINAL.md）
  //   pen＝「幫我挑」（engine lineupPolicy，畫面與 sim 同一個函式）每層聽膩扣幾分：施工量過定 1.5（＝§5.3 原文；Z4 補量用的 3.5 讓聽膩的幾乎不上場，
  //     W3「第 16–30 位打出去的裡聽膩的」只有 4.2%＜5%＝沒感覺；1.5＝7.0%）
  //   from／firstRunFrom＝上場制從第幾位那一輪起：施工量過定 11（§A-9「第幾輪起」是起點）——第 6 位起（§5.2 起點）新手第 6–10 位變簡單（到第 10 位 30.9→37.2%、T2c 破 35%），
  //     第 11 位起新手逐字現況、會讀的深度一樣（補量 Z4 也是）；新帳號第一趟本來就 11（build2/eng.md、m/*.txt）
  //   合併棒三後（11-22 post；build2/FINAL-post.md）：試煉階級量「不變簡單」（會讀的、不帶種子、到第 21 位 on−off ≤ +1）第 4／8／10 階 +1.8／+1.4／+1.0（n8000）✗——
  //     偏易出在第 11–20 位（上場制看得到這一輪的客人、挑最好的五張；耐聽要到第 20 位以後才咬人）。照 SPEC-I §9／§3.8 的順序：①耐聽 7→6 第 8 階 n8000 +1.25 ✗、
  //     ②再加聽膩扣兩軸 ✗（耐聽旋鈕動不到第 21 位以前）、③客人品味 +1 是跨棒的（I-ALL 定）→ 動 C.lineup 自己的 from：11→16（第 4 輪起）＋耐聽 7→5
  //     （from 16 時第 16–30 位咬得到的場少一輪，7 格 W3 4.1%、6 格 5.0% 貼線 ✗，5 格 6.3%）：第 4／8／10／13 階 +0.7／+0.9（n8000）／+0.3／−0.3 ✓，
  //     第 0 階 W1 96.5%、W2 −2.0、W3 6.3%、W4 74.3%、W5 0.95／0.984、一般玩家中位 +1、L2 +0.5 全過。可逆：改回 from 11／grooves 7（兩處）＋兩句規則字
  //   benchMode＝替補怎麼用：'worn'（備案，SPEC-I §5.2-3）＝上場那張聽膩、替補比它新鮮 → 開打時自動頂上（純分攤耐聽，不當戰力賣）；
  //     'swap'＝每位開打前手動換一張（§5.2-3 原案；施工 n4000 量到會讀的到第 50 位 −0.1 點＝L2 ≤0 → 照規格改備案）
  //   quietMax＝前期省一下：包包 ≤ 這麼多張、這一輪沒有新拿到的、也沒有聽膩的 → 不出上場面板（吐司 quiet，直接用 lineupPolicy）
  //   字（{n}＝張數、{album}＝專輯名；Tag 新）。「上場」只指這件；從唱片櫃帶進一趟的種子說「帶來」（SPEC-I §A-3）
  // ===================================================================
  C.lineup = {
    on: true, n: 5, from: 16, firstRunFrom: 16, slotRelic: 'sleeve', slotTalentLv: 3, max: 7, pen: 1.5, quietMax: 6, benchMode: 'worn',   // on：門檻全過才開（緊急退回＝兩個一起改 false）
    ui: {
      title: '這一輪挑 {n} 張上場',                               // 上場面板標題
      guests: '這一輪的客人',                                     // 面板頂：5 位客人小頭像那排的讀屏字
      auto: '幫我挑', go: '就這五張',                             // 面板底兩顆（≥44 px）
      slot: '上場', bench: '替補', empty: '空著',                 // 上場格、替補格（虛線框）、上場那張被賣掉後的空格
      onTag: '上場', newTag: '新',                                // 包包格、包包面板的小標
      bagBtn: '背包 {n}',                                         // 來客畫面上場列旁收起來的包包鈕
      benchHint: '上場的聽膩了，替補會自動頂上',                 // 來客畫面上場列有替補格時的小字（benchMode 'worn'：開打時自動頂上，不給手動換）
      benchHintSwap: '開打前可以拿替補換掉一張',                   // benchMode 'swap'（原案、現在不用）：點替補 → 點一張 → 對調
      benchPick: '換下哪一張？',                                  //   'swap' 點了替補格之後
      swapIn: '換上場', swapWhich: '換掉哪一張？',                // 一輪中途拿到新唱片：戰利品列／包包面板那顆小鈕與小面板
      swapNo: '先放背包', swapped: '《{album}》換上場',            //   小面板的「不換」鈕、換好的吐司（介面棒）
      pickHint: '點背包換上場：先點一格就換那格，沒點換最弱的',    // 上場面板：格子下面一行小字（沒選格子＝換掉分數最低那格、那格描虛線；修正棒 11-22：原字「換掉選中的那格」開面板時沒有選中的格）
      due: '上場少一張，挑一張補上',                               // 上場那張賣掉或寄賣之後，下一位開打前跳面板
      quiet: '背包沒有新的，這一輪的五張幫你挑好了',               // 前期省一下（不出面板、直接用「幫我挑」）的吐司（修正棒 11-22：原字「照上一輪的五張（包包可以換）」兩處不對）
      benchIn: '《{out}》聽膩了，替補《{album}》頂上',               // 開打前替補自動頂上（benchMode 'worn'）的吐司（修正棒 11-22：有替補的人看得到耐聽在作用）
      first: '背包越來越厚了，這一輪挑五張上場。聽膩的換下來休息一輪就好。',   // 老闆，第一次出上場面板（save.seen.lineup）
      // 規則卡那段（第 16 位起＝第 4 輪〔11-22 post 從第 3 輪改〕；接 C.wear.ui.rule 一行寫完：375×548 學會六張的規則卡不捲，修正棒 11-22）
      //   v6 第 2 段（C.repWear）：耐聽比上場制早開 → 規則卡先寫耐聽句、再接這句（ui.js luRuleHTML 照 engine wearCfg start 排）；
      //   375×548／360×640 規則卡一格都沒得多 → 兩句合起來要一行（量過「…，休一輪回滿。」「之後挑五張上場、休的回滿。」都變兩行＝捲 15 px）；坐板凳回滿交給上場面板與包包的「休息中・下一輪回滿」
      rule: RW ? '第 4 輪起挑五張上場。' : '第 4 輪起每輪挑五張上場；',
      firstLoot: '背包多一張不會稀釋，下一輪可以挑它上場。不收也有 ${n}。',   // 上場制下換掉 C.waveC.ui.firstLoot
      upHint: '比上場最弱的還強'                                // 上場制下換掉 C.waveC.ui.upHint（拿那張跟上場最弱那張比）
    }
  };
  C.wear = {
    on: true, grooves: 5, maxLayers: 2, star: 1, axes: 1, back: 0, restFull: true, from: 16, firstRunFrom: 16,   // axes 2＝主打軸與次軸各扣（太簡單的調整②）；back＝上場中的每輪也回幾格（太難的調整②）
    // v6 第 2 段（C.repWear；店主 11-28「耐聽第一場開始就要有了」）：start／startFirstRun＝耐聽從第幾位那一輪起（跟上場制拆開；0／null＝跟上場制同一輪＝HEAD；
    //   from／firstRunFrom 從此只是「上場制起點」的註記，engine 不讀〔check-content 要＝lineup 的〕）。新帳號第一趟也第 1 位起；序章、切磋、說情重打照舊不算。
    //   backPre＝整包上場那幾輪（上場制之前）換輪時每張回幾格、backAll＝回格可以退掉聽膩層（總用量＝層×格＋格）；一整輪沒出過的照舊回滿（restFull）。
    //   量（n2000，耐聽第 1 位起、沒有聲望那半）：前三輪不回＝新手到第 10 位 −5.1、回 2 格 −2.4…−2.9、回 3 格 −2.4（wf1／wf1b2／wf1b3）；加上冬瓜茶洗＋開局 14 後持平（−0.67）。
    //   耐聽 6 格量過：第一次聽膩中位第 10 位（不算「前幾位就遇到」）、會讀的再鬆 +0.8 → 照舊 5 格。上場制那幾輪 back 照舊 0（W3 第 16–30 位聽膩照舊咬）
    start: RW ? 1 : 0, startFirstRun: RW ? 1 : null, backPre: RW ? 3 : null, backAll: RW,
    ui: {
      ear: '耐聽 {n}／{max}',                                     // grooves 顆小點的讀屏字（包包、上場面板、戰利品列）
      almost: '再一次就膩',                                       // 手牌：星數旁一顆黃點的讀屏字
      worn: '聽膩 −{n}',                                          // 手牌：主打軸星數旁紅字（畫面只寫 −{n}）
      resting: '休息中・下一輪回滿',                               // 坐板凳的那幾張
      got: RW ? '《{album}》聽膩了（−{n}），冬瓜茶或休一輪就好' : '《{album}》聽膩了（−{n}），下一輪換下來休息就好',   // 領獎畫面小字（finishFight effects 的 worn；停住，跟其他獎勵字一起）
      gotShort: '《{album}》聽膩了（−{n}）',                       // 矮螢幕（375×548）的領獎畫面：寫在標題列右邊一行（全句照放讀屏字；修正棒 11-22）
      // 老闆，第一次聽膩（save.seen.wear）；v6 第 2 段（C.repWear）第一次聽膩多半在第 1 輪（中位第 5 位），那時還沒有板凳 → 指去飲料攤
      first: RW ? '這張你最近很常放，有點聽膩了。去市集喝杯冬瓜茶就好。' : '這張你最近很常放，有點聽膩了。換下來休息一輪就好。',
      // 規則卡那段（≤30：lint-copy）：HEAD 接在 C.lineup.ui.rule 後面同一行；v6 第 2 段（C.repWear）排在前面、上場句接後面
      rule: RW ? '出 5 次聽膩 −1 星，前三輪換輪回 3 格；' : '出 5 次聽膩 −1 星，休一輪回滿。'
    }
  };
  C.lineupTag = '新';
  // ===================================================================
  // 片況（v13；規格 dev/v13/SPEC-cond.md；engine「片況」那一段）
  //   店主 2026-12-23：「讓每一張專輯分成不同的片況 每次出牌都會減損耐久 可以靠找老闆洗片恢復一些 但最大值每次都會永久下降（這個數值隱藏 只顯示片況 比如 new nm+ nm vg+ vg fair）
  //     最後壞了就不能播放了 如果想要就得碰運氣再從店裡買回來」；12-24：「片況就是我說的new nm+這個系統」
  //   整包輪流、新開的一趟才有；有片況的一趟沒有聽膩（C.wear 那一套整個不進場）。on:false 或網址 ?cond=0＝新的一趟照舊用聽膩
  // ===================================================================
  C.cond = {
    on: true,
    num: {                                                          // 開局整段快照進 run.cond.k（舊的一趟不跟著改）
      // 等級由好到壞：at＝還能放幾次以上算這一級（藏起來的數字，畫面不准寫）；star＝最高的屬性少幾星（最低 1 星）；最後一級 at 一定是 1＝這場出過就壞
      grades: [{ k: 'NEW', at: 9 }, { k: 'NM+', at: 8 }, { k: 'NM', at: 6 }, { k: 'VG+', at: 4 }, { k: 'VG', at: 2, star: 1 }, { k: 'FAIR', at: 1, star: 1 }],
      caps: [9, 7, 5],                                              // 洗過 0、1、2 次最多回到還能放幾次（第一次洗 → NM、第二次 → VG+、再來洗不動）
      // 怎麼來的 → 剛拿到還能放幾次。gifts＝老闆送的那五張（他店裡在放的，越強的放越多次）：照那一派由強到弱，店主 12-23「讓每一張專輯分成不同的片況」＝一開局台上就有新有舊（原本八張全是 NEW，要到第 6–10 位才第一次有感）；
      //   own 從唱片櫃帶來的、buy 照原價買的（買回來的也是）、crate 藏家木箱、drop 打贏客人拿的、sale 特價區（開局免費挑的三張也是）、dig 挖到撿到轉到的
      start: { gifts: [5, 6, 7, 8, 9], own: 9, buy: 9, crate: 8, drop: 7, sale: 5, dig: 5 },
      price: 400,                                                   // 洗一張（$800 會輸給「賣掉、買一張同價全新的」：架上八成的時候有同一種、星數不輸的；$400 第一次洗跟換一張差不多，喜歡的、有籤的才划算留著洗）
      free: 2,                                                      // 洗碟機（relic washer）：每一輪免費洗幾張
      floor: 8,                                                     // 背包最少留幾張（賣、寄賣都擋；挑完特價就是 8 張）：賣到只剩最強的五張，台上永遠同一批，整包輪流跟片況都碰不到他
      sellCap: 200,                                                 // 有雜音的、洗過的，老闆最多出這麼多
      back: 0.5                                                     // 播壞的，每輪多大的機會找得到（這一趟第一次一定找得到）
    },
    // v15（店主 2026-12-24「讓唱片的耐久度更容易下降更需要洗 洗完第一次播放會有效果加成」；規格 dev/v15/SPEC.md §1）：開著 C.v15 的新一趟用這一組（快照進 run.cond.k，多一個記號 k.v15）；
    //   舊的一趟、?v15=0 照上面 num。跟 num 同一種形狀，不同的地方：每出一次降一級、可以洗三次、洗一張便宜；fresh＝洗好（整新好）第一次播，三種屬性各多幾星
    //   店主 2026-12-25「然後讓唱片每次出牌都會降耐久度」（SPEC §8）：at 一級差 1＝出一次貼紙一定往下一格（輸贏都算、當場就變；引擎 condWear）。六級一級一次的結構不要動，要調難度動 start、price、free
    num15: {
      grades: [{ k: 'NEW', at: 6 }, { k: 'NM+', at: 5 }, { k: 'NM', at: 4 }, { k: 'VG+', at: 3 }, { k: 'VG', at: 2, star: 1 }, { k: 'FAIR', at: 1, star: 1 }],
      caps: [6, 5, 4, 3],                                           // 洗一次 → NM+、兩次 → NM、三次 → VG+，再來洗不動
      start: { gifts: [3, 4, 4, 5, 6], own: 6, buy: 6, crate: 6, drop: 5, sale: 3, dig: 3 },
      price: 300, free: 2, floor: 8, sellCap: 200, back: 0.5,
      fresh: 1
    },
    // 畫面上的字（cond.js 的 ui()；{x} 由畫面代入）。等級照店主寫的英文；zh＝小名，只在打開一張、唱片資訊、讀屏這些寫得下的地方接在後面。
    //   不准寫還剩幾次、洗過之後還能放幾次（藏起來的數字）；舊的字（聽膩、耐聽、近全新）一句都沒刪：沒有片況的一趟照舊用那幾句
    ui: {
      k: '片況', zh: { 'NEW': '全新', 'NM+': '像新的', 'NM': '很乾淨', 'VG+': '有細紋', 'VG': '有雜音', 'FAIR': '快壞了' }, bad: '壞了',
      aria: '片況 {g}，{zh}', all: '都是 {g}，{zh}',                      // all＝一整頁都同一級的（打贏挑的、木箱、挖寶、特賣）只寫一次
      // 對決：打開一張，專輯名上面那顆小標。openLast＝快壞的；openWon＝快壞的這場已經出過、又抽回來；切磋不算數，一律寫 open
      open: '{g} {zh}', openLast: '{g} 再出就壞', openWon: '{g} 打贏就壞',
      low: '{from}→{to} 雜音', lowA: '{a} {from}→{to} 雜音',             // 屬性標旁邊那顆小籤（換掉「5→4 聽膩」）；lowA＝現在選的不是少星的那一種
      pack: '出掉的回背包底，再抽一張。',                          // 對決裡點背包那一疊的第一行（C.flow.ui.packLine 少了「不會用完」：FAIR 打完會壞）
      // 背包、唱片資訊、規則頁
      infoLow: '{a}少 {n} 星', bag: '左下角是片況，越出越舊。', wash1: '洗過 1 次', washN: '洗過 {n} 次', washMax: '洗過 {n} 次，洗不動了',
      fairN: '快壞 {n} 張',
      rule: '越出越舊；VG 起少 1 星，FAIR 再出就壞。找老闆洗。',
      // 找老闆洗片（點老闆那張小卡、背包頁最上面那顆鈕 → 櫃檯抽屜「洗片」那一頁）
      wash: '洗片', washSub: '{k} 張有雜音', washSubN: '還不用洗', washSub0: '都洗不動了',        // washSub0＝有雜音的都洗滿了：照樣打得開（裡面寫得出為什麼）
     
      washNote: '一張 ${n}。第一次洗到 {a}，第二次到 {b}，之後洗不動。', washPick: '先點要洗的', washGo: '洗 {k} 張・${n}', washGo0: '洗 {k} 張・免費', washFree: '洗碟機免費 {k} 張，再來一張 ${n}。', washPoor: '還差 ${n}',
      washTo: '{from} → {to}', washSpent: '洗不動了', washOk: '洗好了', washNone: '沒有要洗的。', washNone2: '出到 VG 就有雜音，再拿來洗。',
      washAria: '洗了從 {from} 變 {to}', washDone: '《{album}》洗回 {g}',
      // 播壞了（領獎前那張小卡）；{t}＝《A》《B》，三張以上寫張數
      broke: '《{album}》壞了', brokePos: '陪你打到第 {pos} 位', brokeMore: '{t}也壞了', brokeMoreN: '另外 {k} 張也壞了',
      brokeFill: '背包不滿五張，老闆補了{t}', brokeFillN: '背包不滿五張，老闆補了 {k} 張', brokeShelf: '唱片櫃裡的沒事。', brokeStamp: '壞了',
      // 領獎那一頁標題旁邊那行小字：掉到有雜音、快壞的先寫（兩種都有先寫快壞的；洗得動＝後面接 gotWash）；都沒有＝寫這一場哪幾張掉了一級（gotDown…）
      gotVG: '《{album}》有雜音了，少 1 星', gotVG0: '《{album}》有雜音了', gotVGn: '《{album}》等 {k} 張有雜音了', gotFAIR: '《{album}》快壞了', gotFAIRn: '《{album}》等 {k} 張快壞了', gotWash: '找老闆洗', gotIn: '背包裡{t}',
      gotDown: '《{album}》變舊了：{from} → {g}', gotDownN: '《{album}》等 {k} 張變舊了', gotDownS: '{k} 張變舊了',
      gotDownC: '背包 {k} 張變舊', gotVGC: '背包 {k} 張雜音', gotFAIRC: '背包 {k} 張快壞',   // 矮螢幕標題列那格的最後一種（右邊就是「NM 很乾淨」，要講是背包的）
      // 老闆幫你找回來的（特價區第一格）；foundS＝窄的格子
      found: '幫你找到的', foundS: '找到的', foundKeep: '老闆幫你找回來的，只留這一輪。', back: '《{album}》回來了，−${n}', spar: '輸贏都沒損失，唱片不變舊。', home: '挑一張放上去，不會變舊。', foundGo: '點封面，去特價區看',   // foundGo＝老闆說「找到一張」時封面旁的小字
      // 櫃檯、寄賣、市集賣給他
      sellMin: '除了名盤，至少留 {n} 張。', sellLow: '有雜音的、洗過的，最多 ${n}。', goalBk: '回去買', lowTag: '有雜音', washedTag: '洗過', noConsign: '有雜音的、洗過的不收。', noTag: '不收',
      // 籤「近全新」在片況的一趟改叫「平整」（近全新就是 NM 的中文，撞名）；整新會一起洗乾淨
      mint: '平整',
      docLine: '新到的可重壓，主力和有雜音的可整新。', docGets: '重壓、整新', docNone: '沒有能重壓或整新的。',
      docMinted: '整新好了：{from} → {to}，{tag}', docMintDone: '《{album}》{tag}了，洗到 {g}。', docDid: '這張整新過了。', docPressFx: '挑一種加 {k} 星，整趟有效，片況不變。',
      // 醫生：選了「整新」、付錢之前那一行（{from}、{to}＝貼紙；docFxHas＝已經平整、只是有雜音）；飲料攤站主那句（有片況＝只補聲望）；寄賣一張都不收時那顆灰的鈕
      docFx: '{from} → {to}，變成{tag}：{fx}。', docFxHas: '{from} → {to}，{tag}還在。', fresh: '新到', teaLine: '冬瓜茶一杯，喝了再拚。', consignNone: '沒有能寄的',
      // 委託換籤：換來的是他那張
      askNew: '換來的至少是 {g}。',
      // 洗碟機（relic）
      washer: '每一輪，找老闆洗片免費 {n} 張。',
      // 結束那一頁「今晚放最多次」：不寫放了幾次（藏起來的數字）；還在背包＝open（VG 有雜音），壞了＝brokePos（陪你打到第幾位）
      // 預覽的試玩面板（正式站不出）
      try: { sec: '之前加的：片況', grade: '六種片況', gradeSub: '直接開打，台上從 NEW 排到 FAIR', wash: '找老闆洗片', washSub: '三張有雜音，直接開洗片那一頁', broke: '播壞一張', brokeSub: '出過 FAIR 又打贏，就壞了', brokeGo: '出過的 FAIR 再打贏，就壞了。',
        found: '找回來了', foundSub: '老闆幫你找到，放在特價區',
        mine: '回到原本那一趟', mineSub: '第 {pos} 位那一趟，背包照原樣',       // 按過上面任何一顆才出
        // ↓ 舊的那幾顆寫到聽膩、耐聽：有片況的一趟換成這幾句（鍵跟 C.tryKit.ui 同名）
        sec2: '第 2 段：聲望', drinkSub: '直接到市集：聲望扣一截', drinkGo: '聲望 {hp}/{max}：點飲料攤看冬瓜茶', rulesSub: '聲望、片況、上場那幾段照新規則', how_washer: '三張有雜音，這一輪前兩張免費洗', gearWash: '{name}：直接洗片' }   // how_washer＝洗碟機（relic）
    },
    // v15 那一趟（run.cond.k.v15）換掉、或多出來的字；沒寫在這裡的照上面 ui／tip
    ui15: {
      rule: '每出一次降一級；VG 起少 1 星，FAIR 再出就壞。找老闆洗，第一次播多 1 星。',
      wearNoisy: '有雜音了，下次少 1 星', wearFair: '再出就壞', wearBroke: '《{album}》壞了',   // 對決結果框多的那一行（引擎 clash.wear 的 noisy／fair／broke；一手最多一行）
      openWon: '{g} 再出就壞',                                        // 打開一張快壞的：這一趟輸贏都算（原本那句是「打贏就壞」）
      washNote: '一張 ${n}。洗好先上台，第一次播多 1 星；洗三次就洗不動。', washNoteQ: '一張 ${n}。洗好第一次播多 1 星。',
      washNone2: '出到 VG 就有雜音，再拿來洗。',
      washFreeO: '老闆免費幫你洗 1 張，再來一張 ${n}。', washFreeB: '老闆、洗碟機免費 {k} 張，再來一張 ${n}。', washFreeA: '老闆全部幫你洗好，洗不動的也行。',   // 免費的那幾張是誰請的：老闆欠你的（run.cond.tk＝1）｜兩樣都有｜老闆欠你一次全部洗好（tk＝2）；只有洗碟機＝上面 ui.washFree
      dirtyN: '雜音 {n} 張',                                            // 來客畫面背包那一格：沒有快壞的、有有雜音的（快壞的寫 ui.fairN）
      fresh: '剛洗好', freshOpen: '{g} 剛洗好，多 1 星', freshInfo: '剛洗好，第一次播多 1 星',
      freshHit: '剛洗好，多 1 星', freshKey: '就靠剛洗好那 1 星',             // 結算框那一行：freshKey＝少了這 1 星，這一手的結果就不一樣
      washDone: '《{album}》洗好了，第一次播多 1 星',
      try: { brokeSub: '台上有一張 FAIR，再出就壞', brokeGo: '台上的 FAIR 再出一次，就壞了。' }                 // 試玩那顆（原本那兩句寫「打贏才壞」）
    },
    tip15: { fresh: '剛洗好的，第一次播多 1 星。', wear: '出一次就降一級，看貼紙。' },
    // 老闆說的（stageSay；{album} 由畫面代入）。noisy、fair＝第一次掉到有雜音、快壞（一輩子各一次）；broke1＝第一次播壞（寫在小卡上）、broke＝之後
    say: {
      noisy: '《{album}》有雜音了，少 1 星。點我，我幫你洗。', noisy0: '《{album}》有雜音了。點我，我幫你洗。', fairSpent: '《{album}》再出就壞，也洗不動了。', fair: '《{album}》再出就壞了，要洗趁現在。',
      broke1: '壞了就播不動了。下一輪我幫你找找看。', broke: '我再找找看，不一定有。', brokeTalk: '壞了別丟，封面掛牆上也好看。',
      found: '《{album}》找到了，照原價賣你。', washed: '洗好了。', washedLast: '好了。這張下次洗不動了。', washedLastN: '好了。有 {k} 張下次洗不動了。', washedLast1: '好了。《{album}》下次洗不動了。'
    },
    // 對決裡第一次遇到那一句（tutorial.js；一輩子各一次，每句 ≤25）；six、v8tag＝有片況時換掉的原句（「唱片顧得好」「封面角落有小字的」會被看成在講片況）
    tip: { look: '唱片左下角是片況，越出越舊。', fair: 'FAIR 再出就壞了，捨不得先別出。', six: '後面的客人會帶 {n} 星的唱片。', v8tag: '有小籤的有特殊效果。' }
  };
  C.condTag = '新';

  // ===================================================================
  // v15（規格 dev/v15/SPEC.md；店主 2026-12-24）
  //   「讓對手與對手之間有一些互動獎勵 讓玩家會期待開啟下一場比賽 比完可以有一個小結算頁面 每五場打完傳說玩家後也有一個結算頁面 最後死亡後也有一個結算頁面」
  //   開局快照進 run.v15（整包輪流、新開的一趟才有）；沒有 run.v15＝舊的一趟、?v15=0、?v9=0、序章、切磋＝下面全部不進場，原本的流程一個字都不變
  // ===================================================================
  C.v15 = {
    on: true,
    // 打贏他，你要哪一樣（engine wantRoll／wantDone）。cash＝第 1 輪多給多少、cashUp＝之後每一輪再多多少、cashMax＝最多；poor＝第 1 輪身上不到這麼多才會出「多給」（第 2 輪起錢夠多了，照樣出）；allFrom＝第幾輪起「免費洗一張」變成「全部洗好」（洗不動的也洗）；tagFrom＝第幾位起會出「有一張帶籤」；gearFrom＝第幾輪起達人那一格換成有條件的配件
    want: { cash: 500, cashUp: 500, cashMax: 3000, poor: 1500, tagFrom: 6, gearFrom: 2, chain: 3, allFrom: 2 },
    ui: {
      // 來客畫面最下面
      ask: '打贏{name}，你要哪一樣？', askS: '贏了他，你要哪一樣？', hint: '點了就開打', go: '開打 ▸',
      one: '打贏他，老闆免費幫你洗一張', boss: '打贏傳說藏家，開他的木箱', bossSub: '{n} 張挑一張', bossAce: '還有他的《{album}》',
      keep: '講好的還在：{t}', stick: '停一下再按',
      // 八樣：名字（粗）＋小字。same 的 {a}＝他的主打；his 的小字＝《專輯》
      more: '多翻一張', moreSub: '四張挑一張', fresh: '三張都全新', freshSub: '貼紙都是 NEW', same: '三張都{a}', sameSub: '他的拿手',
      his: '他手上這張', hisSub: '《{album}》', tag: '有一張帶籤', tagSub: '簽名、平整那種',
      wash: '免費洗一張', washSub: '可以先留著', washAll: '全部洗好', washAllSub: '洗不動的也行', cash: '多給 ${n}', cashSub: '打贏就拿', crate: '木箱多一張', crateSub: '傳說藏家那一箱',
      gear: '配件也給你', gearClean: '一次都別被剋', gearChain: '要連剋他三次',                    // gear＝發燒配件（relic）
      gearPick: '配件也給你：挑一件', gearNo: '不用了',                                                       // relic：唱片拿完那一頁
      // 對決頂欄那顆小籤（gear 的兩種條件）
      chipClean: '配件：別被剋', chipChain: '配件：連剋 {k}/{n}', chipOk: '配件：到手', chipNo: '配件：沒了',   // relic
      // 小結算
      won: '打贏{name}', streak: '連贏 {n} 位', record: '破紀錄！', close: '險勝！', best: '最漂亮的一手',
      read: '看穿他，扣 {n}', up: '{p} 星贏 {e} 星，扣 {n}', hit: '剋中他，扣 {n}', high: '星數比他高，扣 {n}', last: '最後一手，扣 {n}', aceLast: '名盤收尾',
      xp: '經驗', lv: '升到 Lv {n}', hp: '聲望', hpUp: '+{n}',
      deal: '講好的：{t}', dealClean: '配件沒拿到：被剋了 {n} 次', dealChain: '配件沒拿到：最多連剋 {n} 次', dealWash: '免費洗一張，先幫你記著', dealWashAll: '全部洗好，先幫你記著',   // relic
      noisy: '《{album}》有雜音了', noisySub: '少 1 星，洗好先上台', fair: '《{album}》快壞了', fairSub: '再出就壞', washGo: '洗這張', washFree: '免費', washPoor: '還差 ${n}',
      noisyN: '《{album}》等 {k} 張有雜音', fairN: '《{album}》等 {k} 張快壞了', mixN: '《{album}》等 {k} 張要洗了', mixSub: '其中 {n} 張快壞了', washGoN: '洗 {k} 張', lastSub: '最後一次，洗到 {g}', total: '共 ${n}',
      washed: '《{album}》洗好了', washedSub: '第一次播多 1 星', washedN: '{k} 張都洗好了', washedLast: '多 1 星，下次洗不動了',
      flip: '翻開他掉的{n}張 ▸', flipNew: '翻開{n}張全新的 ▸', flipSame: '翻開{n}張{a} ▸', back: '回店裡 ▸', num: '零一二三四五六七八九',
      // 打贏傳說藏家
      round: '第 {n} 輪，五位都打贏了', roundCut: '第 {n} 輪，打贏了傳說藏家', top: '最漂亮', lid: '掀開他的木箱 ▸',
      // 每一位一個小詞（一輪裡不重複；由上往下第一個符合的）
      w: { close: '險勝', up: '以小贏大', read: '看穿他', ace: '名盤收尾', chain: '連剋三次', clean: '沒被剋', quick: '速戰速決', ok: '贏下來了', again: '第二次才贏' },
      // 一趟結束
      endAt: '今晚走到第 {n} 位', endRec: '破紀錄！以前最遠第 {n} 位', endMore: '比上次多走 {n} 位', endSame: '跟上次走到一樣遠', endLess: '上次走到第 {n} 位', endNear: '差 {n} 位就破紀錄', endFirst: '第一次就走到這裡', endOne: '再來一次，他還在等你',
      list: '今晚的唱片', listSub: '每一位靠哪張贏的', listAt: '第 {n}', listLost: '輸了', listMore: '前面還有 {n} 位', proud: '今晚最得意的一手', proudAt: '第 {n} 位・{name}',
      keepIt: '帶《{album}》回去', keepSub: '下一趟可以帶它開局', keepSwap: '換一張', keepOk: '收進唱片櫃了',
      // 預覽的試玩面板（正式站不出）
      try: { sec: '之前加的：結算', tally: '打贏一位', tallySub: '直接開小結算', boss: '打贏傳說藏家', bossSub: '直接開第 1 輪的結算', end: '一趟結束', endSub: '直接開結束那一頁' }
    }
  };
  C.v15Tag = '新';

  // ===================================================================
  // v16（店主 2026-12-26；規格 dev/v16/SPEC.md）：開打前畫面＋挑戰（up）、店裡的「！」（ev）、牆上的頂點名盤（wall）、鑑定攤（ap）
  //   開局快照進 run.v16（有 run.v15 的一趟才有）；改版前開的那一趟讀檔就換成現在的（engine move16，裁定 474）；沒有 run.v16＝更舊的一趟、?v16=0＝下面全部不進場，原本的流程一個字都不變
  // ===================================================================
  C.v16 = {
    on: true,
    // 挑戰（engine upRoll）：from＝第幾位起有、fromNew＝第一趟從第幾位；hp＝他聲望多幾成（最少 hpMin）；atk、def＝第 deep 位以前多幾點、之後 deepN 點；cash＝傳說藏家的配件你全有了＝改給多少錢（×第幾輪）
    up: { from: 1, fromNew: 3, hp: 0.2, hpMin: 3, atk: 1, def: 1, deep: 11, deepN: 2, cash: 1500 },
    // 牆上的頂點名盤（engine wallRoll）：掛 n 張頂點；price＝第一張多少錢、之後每買一張多 step。三種籤一次貼滿、沒有壞處
    wall: { n: 10, price: 15000, step: 7500 },
    // 鑑定攤（engine apGoods；市集裡頂替算命攤）：第 1、2、3 張各多少錢（樂歷 Lv 6 第 2 張免費）
    ap: { price: [0, 1000, 2000] },
    // 店裡的「！」（engine evRoll）：兩位客人之間的小事，做不做都行。from＝第幾位起有、fromNew＝第一趟從第幾位；two＝一次出兩件的機會；gap＝最近幾件出過的先不出；first＝第一趟頭幾位照順序出哪一種
    //   cash＝猜對、撿到給多少（base＋step×第幾輪，最多 max）；full＝聲望滿的時候每一點換多少錢；sell＝開價是店裡的幾成、殺一次少幾成、他最多讓幾次；call＝電話來買出老闆收購價的幾倍；
    //   tries＝跳針能試幾次；odd、slip＝聲望加多少；cat＝每摸一下加多少；quiz＝老闆挑的那張算幾成
    ev: { from: 1, fromNew: 2, two: 0.6, gap: 4, first: ['cat', 'corner', 'sell', 'odd'], cash: { base: 300, step: 100, max: 800 }, full: 100, sell: { off: 0.8, cut: 0.1, max: 3 }, call: 2, tries: 3, odd: 4, slip: 4, cat: [1, 1, 2], quiz: 0.5 },
    ui: {
      // 來客畫面最下面那一顆
      go: '去唱盤台 ▸', wait: '{name}在等你', late: '{name}快到了', again: '{name}還在等，再打一次',
      // 開打前畫面
      vs: '他', you: '你', hp: '聲望', atk: '品味', def: '底氣', atkSub: '剋中多扣', defSub: '被扣少扣',
      main: '他常出{a}', beat: '你有 {n} 張{b}剋他', beat0: '沒有{b}，剋不到他',
      ask: '打贏他，你要哪一樣？', one: '打贏他，你拿到', kept: '講好的還在', boss: '打贏他，開他的木箱', bossSub: '唱片 {n} 張、配件一件，挑一樣', bossSub0: '唱片 {n} 張，挑一張', bossAce: '還有他的《{album}》',   // relic
      up: '挑戰', upHp: '他聲望 +{n}', upAtk: '他品味 +{n}，剋中你多扣 {n}', upDef: '他底氣 +{n}，每次少扣 {n}',
      both: '打贏兩樣都拿', bossBoth: '唱片、配件都拿', bossCash: '再多給 ${n}',   // relic
      elite: '較難，獎金更多，也可改拿配件',   // relic
      stay: '先不打', fight: '開打 ▸', plus: '＋',
      // 打贏之後
      // 鑑定攤（stalls.js appr9）：挑一張 → 他看內圈刻字說出兩樣 → 挑一樣貼上
      ap: { name: '鑑定攤', gets: '挑一張，變更強', line: '拿一張來，我看看內圈刻了什麼。', line2: '兩樣都對得上，你要貼哪一個？', line3: '看好了，貼上去就跟著它。',
        why: '他看完會說出兩樣，挑一樣貼上去。', go: '請他看', more: '再看一張（${n}）', more0: '再看一張（免費）', now: '現在貼著「{t}」', pick: '挑一樣', stick: '貼上「{t}」', keep: '留著「{t}」',
        got: '貼上「{t}」了', kept: '「{t}」留著', none: '沒有能看的唱片。名盤、牆上買的，他不收。',
        read: { first: '內圈這串刻字對得上，是第一批壓的。', mint: '對著燈轉一圈，一點都沒翹。', sign: '封底這行不是印的，是親筆簽的。',
          color: '對著燈看，盤面透出顏色來了。', heavy: '放上秤，比一般的重好多。', r45: '這張要轉快一點，45 轉的。', skip: '這裡有一道傷，放到這就會跳。', twin: '封套特別厚，裡面有兩片。', lyric: '內袋後面夾著一本歌詞。', seal: '膠膜還在，沒有人拆過。', pic: '圖直接壓在盤面裡。', promo: '封套蓋了章，是送電台試聽的。', obi: '側標還在，一點都沒破。', price: '當年的標價貼紙還黏著。' } },
      // 店裡的「！」（events.js）：t 標題；沒寫誰說的＝旁白；who 是路人的那兩種照長相配台詞（C.crowd.passers 的順序：年輕女生、年輕男生、阿伯、阿嬤）
      ev: { back: '回店裡', hp: '聲望 +{n}', cash: '+${n}', wash: '免費洗一張', full: '聲望是滿的，換成錢', if: '猜中', ifSkip: '成功', ifCat: '摸滿三下', price: '店裡賣 ${n}', bag: '收進背包了', poor: '錢不夠',
        blind: '兩包盲選', wall: '店長私藏釋出', last: '有唱片快壞了',
        sell: { t: '有人來賣唱片', no: '不用了', cut: '殺價', buy: '買 ${n}', left: '算了，我自己留著。', leftSub: '他抱著唱片走了。', noSub: '他點點頭，走了。', got: '買到了',
          face: ['他不急，還在看牆上的唱片。', '他看了一下手錶。', '他把唱片往懷裡收。'], ok: ['好啦，${n}。', '……${n}，就這樣了。', '${n}，再低我不賣。'],
          say: [['要搬家了，整箱帶不走。這張你收不收？', '前男友留下來的，我不想再看到它。'], ['我媽說再買就不用回家了，這張先處理掉。', '月底了，這張先讓給你。'], ['唱盤壞掉十年了，唱片倒是收得好好的。', '清倉庫翻出來的，我兒子說現在值錢。'], ['我先生留下來的，家裡沒人會放了。', '孫子叫我丟掉，我捨不得，拿來問問。']] },
        call: { t: '櫃檯電話響了', a: '喂？店裡有沒有{x}一點的？急著要，出兩倍價錢。', b: '喂？我想找{x}的唱片。急著要，出兩倍價錢。', pick: '挑一張賣他', no: '跟他說沒有', go: '賣 ${n}', got: '賣掉了', gotSub: '他說等等就來拿。', noSub: '他說沒關係，掛了。' },
        swap: { t: '他想跟你換', mine: '你給他哪一張？', no: '不換', go: '換', pick: '先挑一張', got: '換到了', noSub: '他說沒關係，再逛逛。',
          say: ['我這張聽好幾年了，想換一張聽聽。', '想聽沒聽過的，跟你換好不好？', '跟人家換，比自己買有意思。', '每天都放同一張，放到會背了。'] },
        skip: { t: '試聽機跳針了', say: '又跳針了。針走到亮的那一段，幫我按下去。', go: '按下去', miss: '沒按到，再一次。', left: '還有 {n} 次', got: '接回去了', gotSub: '老闆：手很穩嘛。', bad: '針滑到最後一圈了', badSub: '老闆走過來，把它停掉。' },
        corner: { t: '這是哪一張？', say: '有人把唱片塞歪了，只露出這一角。', got: '就是它', gotSub: '老闆說你眼力好，塞了錢給你。', bad: '猜錯了', badSub: '是《{album}》。' },
        odd: { t: '這一箱是{x}', say: '有一張放錯了，是哪一張？', got: '找到了', gotSub: '它是{x}，放錯箱了。', bad: '不是這張', badSub: '放錯的是《{album}》，它是{x}。' },
        slip: { t: '封套裡夾著東西', say: ['翻到一半，封套裡掉出幾張鈔票。', '翻到一半，封套裡掉出一張樂手的簽名卡。', '翻到一半，封套裡掉出老闆寫的紙條：「洗片一次，免費。」'], give: '拿給老闆', keep: '自己收著', sign: '《{album}》貼簽名', gave: '你拿給老闆了', gaveSub: '他看了你一眼，笑了一下。', kept: '你收起來了', keptSub: '看看左右，沒人發現。' },
        cat: { t: '店貓睡在唱片上', say: '尾巴停下來的時候，輕輕摸一下。', go: '摸一下', pet: ['牠動了動耳朵。', '牠翻了個身。'], got: '牠開始打呼嚕了', gotSub: '老闆：牠平常不給人摸的。', bad: '牠嚇到，跳下去了', badSub: '下次等尾巴停了再摸。' },
        song: { t: '收音機在放歌', say: '前奏剛過。這是哪一張裡面的？', again: '再放一次', got: '聽出來了', gotSub: '老闆說你耳朵好，塞了錢給你。', bad: '猜錯了', badSub: '是《{album}》。' },
        quiz: { t: '老闆問你一題', load: '老闆在想要問什麼……', hear: '聽起來你今天「{m}」。這張算你半價。', no: '下次再說', buy: '半價買 ${n}', got: '買到了', noSub: '老闆把它放回架上。' } },
      // 牆上的頂點名盤（econ.js 抽屜、舞台、唱片資訊）
      wall: { name: '店長私藏釋出', plate: 'PRIVATE', plate2: 'FEATURE', name2: '精選', sub: '買一張，下一張 +${n}', sub18: '每買一張，其餘漲價', sold: '已售出', soldS: '售出', soldSub: '下一輪老闆再掛一張', got: '你買走了', broke: '這種等級的不好找。哪天牆上又掛出來，你再下手。' },
      won: '挑戰贏了：{t}', wonBoss: '唱片、配件都拿', wonCash: '多給 ${n}', keepUp: '挑戰還開著：兩樣都拿', keepBoss: '挑戰還開著：唱片、配件都拿', chip: '挑戰：兩樣都拿', chipBoss: '挑戰：都拿', gearSub: '打贏就拿',   // relic
      try: { sec: '之前加的：店裡', pre: '開打前畫面', preSub: '走到唱盤台', ev: '店裡的驚嘆號', evSub: '每按一次換兩件', wall: '店長私藏釋出', wallSub: '錢給你帶夠', ap: '鑑定攤', apSub: '直接走到那一攤' }
    },
    // 嗆聲（開打前畫面他頭上那顆大泡泡）：同一位照第幾輪輪著出。跟口頭禪、推門那句、贏了那句都不重複
    taunt: {
      copycat: ['先說好，撞片的話算我贏。', '這間店我比你早兩年來。', '你挑的，我大概都聽過了。'],
      already: ['這間店我大一就在混了，你慢慢來。', '你先回去補課，我可以等。', '我們社辦那台唱盤，年紀比你還大。'],
      needle: ['你聽的是音樂，我聽的是錄音室的牆壁。', '先問一句，你唱針多久沒換了？', '我家光是插座就比你這箱貴。'],
      skip: ['你帶的貨，我看一眼就開得出價。', '輸了別難過，整箱賣我，付現。', '我收唱片三十年，沒跟人客氣過。'],
      broke: ['我們的 demo 壓了五十張，賣掉三張，照樣上台。', '音量開大一點，不然我當你怕。', '昨天唱到沒聲音，今天用唱片跟你講。'],
      buyer: ['你要是先問旋律在哪，就輸一半了。', '前十分鐘沒聲音是故意的，別急著出。', '這一面二十三分鐘，我等得起。'],
      label: ['我們廠牌沒賠過錢，因為從來沒算過。', '你收熱門的，我收倉庫裡賣不掉的。', '我壓過的唱片，連我媽都沒聽完。'],
      critic: ['標題我想好了，就差你輸的過程。', '今晚我只打算給你兩顆星。', '慢慢挑，我寫得比你放得快。'],
      boss: ['坐到我對面的人，放過什麼我都記得。', '贏過我的人，一隻手數得完。', '這間店的招牌，是我看著掛上去的。', '唱針放下去，就沒有重來了。']
    },
    // 把挑戰打開，他回的那一句
    upSay: {
      copycat: '認真的？那我把不外借的也拿出來。', already: '好啊，那我不放水了。', needle: '行，我先把音量轉到底。', skip: '加碼？做生意的最愛聽這句。', broke: '我的音箱可以轉到十一。',
      buyer: '很好，燈關掉再聽。', label: '行，還沒發行的我也帶了。', critic: '這篇我多寫五百字。', boss: '……好。那我就不留手了。'
    },
    // 先不打：你走回店裡，他站在唱盤台說一句
    staySay: {
      copycat: '去翻啊，看到重複的跟我講。', already: '去準備，我不急。', needle: '去吧，我先把唱針擦一擦。', skip: '慢慢逛，記得帶錢回來。', broke: '那我先調個音。',
      buyer: '不急，安靜也是一種音樂。', label: '去翻翻看有沒有我們家的。', critic: '正好，我先把開頭寫完。', boss: '……去吧。我等過更久的。'
    }
  };
  C.v16Tag = '新';

  // ===================================================================
  // v17（店主 2026-12-26；規格 dev/v17/SPEC.md）：場與場之間再多一點事做——每打完一位多兩樣補給（sup；「很多做要付出代價 不只錢 可能還有別的代價」）、
  //   調轉速（spin）、你來放（dj）、手下敗將留下來（stay）、三張換一張（tri）、鎖起來的櫃子（lock）、把貓養熟（cat）
  //   開局快照進 run.v17（有 run.v16.ev 的一趟才有）；改版前開的那一趟讀檔就換成現在的（engine move17）；?v17=0＝整套不進場，原本的流程一個字都不變
  // ===================================================================
  C.v17 = {
    on: true,
    // 補給（engine supInfo／supDo）：from＝第幾位起有、n＝一次幾樣、gap＝最近幾樣出過的先不出；two＝有補給的時候「！」出兩件的機會；lead、first＝第一趟頭幾位照順序出哪一種（「！」、補給）
    //   每一樣：拿到什麼、代價是什麼
    sup: { from: 2, n: 2, gap: 4, two: 0.25, lead: ['corner', 'spin', 'sell', 'dj'], first: [['tea', 'poster'], ['sleeve', 'borrow'], ['pocket', 'give'], ['review', 'decor']],
      tea: { hp: 4, up: 3 },                                       // 茶：聲望 +hp／下一位也喝，他聲望 +up
      pocket: { price: 600, brush: 2 },                            // 口袋小物：刷子（這一手 +brush 星）、45 轉接頭、倒轉，三樣挑一樣／price 元
      sleeve: { n: 3 },                                            // 換新內袋：接下來播 n 次不會變舊／拆另一張的內袋，那一張舊一級
                                                                   // 同一張再來一張：全新／照原價
      review: { star: 1 },                                         // 樂評：最高的那一派 +star 星／樂評人帶回去聽，下一場不能用
      reissue: { star: 1, hp: 3 },                                 // 重新發行：冷門 N 變經典 N＋star／聲望 −hp
      give: { max: 1, hp: 1 },                                     // 送給學生：聲望上限 +max、聲望 +hp／背包少一張
      polish: { star: 1, bust: [0, 0.3, 0.5] },                    // 拋一下：每次 +star 星／每次舊一級，拋過頭（第幾次的機會）這次加的全沒了
      rescue: { h: 2 },                                            // 救回一張：壞掉的修好，還能放 h 次（VG）／之後洗不動了
      poster: { star: 1, pay: 0.5 },                               // 門口貼海報：下一場那一派 +star 星／贏了只拿 pay 成的錢
                                                                   // 跟老闆借一張：下一場多一張 7 星／押最強的那一張，打完換回來
      decor: { max: 3, lamp: 1, sofa: 1, neon: 300 } },            // 店裡多擺一樣：檯燈（每場第一手 +lamp 星）、沙發（每打贏一位聲望 +sofa）、霓虹燈（每打贏一位 +$neon）／聲望上限 −max
    // 調轉速（店裡的小事）：越快調好工錢越多——at＝幾秒以內，pay＝平常那一筆的幾倍
    spin: { pay: [1.6, 1.3, 1], at: [8, 16] },
    // 換你決定店裡放什麼（店裡的小事）：pay[幾個人聽到想聽的]＝平常那一筆的幾倍；max＝最多放幾張
    dj: { pay: [0, 0.25, 0.5, 1, 1.5], max: 4 },
    // 手下敗將留下來：half＝讓給你的那一張幾折；buy＝他買你一張出老闆收購價的幾倍；keep＝再比一手，他還是出剛剛那一派的機會；lose＝比輸了聲望少幾點
    stay: { half: 0.5, buy: 2, keep: 0.75, lose: 2 },
    // 三張換一張：from–to 星的才收
    tri: { from: 2, to: 4 },
    // 鎖起來的櫃子：from＝第幾輪起有（fromNew＝第一趟）；rest＝打開之後隔幾輪才又有；paid＝裡面那張當成花多少錢買的（賣回去照這個算半價）
    lock: { from: 2, fromNew: 2, rest: 3, paid: 2000 },
    // 把貓養熟：can＝一罐多少錢；up＝每照顧一下多熟一點；lv＝熟到多少（會跟著你、幫你擋、跟你最好）
    cat: { can: 100, up: 1, lv: [30, 65, 100] },
    // 店裡好處變多，走得遠的客人也跟著強一點：從第 from 位起，聲望每 hpEvery 位 +hp、品味每 atkEvery 位 +atk（engine late17；不是玩法，畫面不另外說）
    late: { from: 16, hp: 2, hpEvery: 5, atk: 1, atkEvery: 5 },
    // 畫面上的字（events17.js、ui.js、pre.js、duel.js、settle.js）。{a}＝那一派的色塊
    ui: {
      no: '先不要', back: '回店裡', poor: '錢不夠', pick: '先挑一張', pickOne: '先挑一樣', bag: '收進背包了', st: '{a} {n} 星', hp: '聲望 +{n}', cash: '+${n}',
      sup: {
        tea: { t: '老闆泡的茶', say: '喝一杯再打。下一位我也幫他倒了。', get: '聲望 +{hp}', pay: '下一位聲望 +{up}', go: '喝掉', got: '喝完了，舒服多了', gotSub: '下一位也喝了，他聲望 +{up}。' },
        pocket: { t: '口袋小物', say: '挑一樣放口袋。對決時按一下，用掉就沒了。', go: '買 ${n}', got: '{x}放進口袋了', gotSub: '{fx}。' },
        sleeve: { t: '換新內袋', say: '內袋剛好沒了，要從別張拆一個過來。', pick: '哪一張換新內袋？', get: '播 {n} 次不變舊', pay: '拆這張的，降一級', go: '換上', got: '換好了', gotSub: '《{album}》{n} 次內不變舊。' },
        copy: { t: '同一張再來一張', say: '倉庫找得到一模一樣的，全新的，照原價。', pick: '哪一張再來一張？', go: '買 ${n}', got: '現在有兩張了', gotSub: '後來的是全新的。' },
        review: { t: '樂評寫一篇', say: '借我寫一篇，看完的人都會想聽。你下一場打完再還你。', pick: '借他哪一張？', get0: '最高的那一派 +{n} 星', get: '{a} {n} → {m} 星', pay: '下一場不能用', go: '借給他', got: '寫得很好', gotSub: '《{album}》變成{a} {m} 星，下一場打完歸還。' },
        reissue: { t: '重新發行', say: '冷門的重新發行，買得到的人多了，就變經典。不過老樂迷會念。', pick: '哪一張重新發行？', get0: '變經典，再 +{n} 星', get: '冷門 {n} → 經典 {m}', pay: '聲望 −{hp}', go: '重新發行', got: '變成經典了', gotSub: '老樂迷念了你幾句，聲望 −{hp}。' },
        give: { t: '送給學生', say: '我剛買唱盤，家裡一張唱片都沒有……', pick: '送他哪一張？', get: '聲望上限 +{max}，聲望 +{hp}', go: '送出去', got: '送出去了', gotSub: '學生抱著《{album}》，一路笑著回家。' },
        polish: { t: '再拋一次', say: '拋一次 +1 星，也磨舊一級。拋過頭，加的星全沒了。', pick: '哪一張拿來拋？', go: '拋一次', more: '再拋一次', stop: '見好就收', now: '多了 {n} 星', risk: ['這一次很穩', '有點冒險', '很冒險'], got: '+{n} 星，收工', gotSub: '《{album}》現在是{a} {m} 星。', bust: '拋過頭了', bustSub: '加的星全沒了，片況剩 {g}。', bustSub0: '沒加到星，片況剩 {g}。' },
        rescue: { t: '救回一張', say: '放壞的我修得好。不過修過的就不能再洗了。', pick: '修哪一張？', go: '修好它', got: '修好了', gotSub: '《{album}》回到背包了。' },
        poster: { t: '門口貼海報', say: '貼哪一派，大家就想聽哪一派。印刷費從下一場的獎金扣。', have: '背包 {n} 張', get0: '下一場，一派 +{n} 星', get: '下一場{a} +{n} 星', pay: '獎金剩一半', go: '貼上去', got: '貼好了', gotSub: '下一場，{a}都 +{n} 星。' },
        borrow: { t: '跟老闆借一張', say: '挑一張，打完還我。你最強的先押在我這。', pay: '押這張，打完還你', go: '借這張', got: '借到了', gotSub: '下一場打完，兩張各自歸還。' },
        decor: { t: '店裡多擺一樣', say: '挑一樣擺進來，整趟都有效。擺了就佔位子，站得下的人會少一點。', pay: '聲望上限 −{n}', go: '擺上去', got: '{x}擺好了', gotSub: '{fx}。' }
      },
      pk: { brush: ['刷子', '這一手 +{n} 星'], adapter: ['45 轉接頭', '這一手可出任一派'], rewind: ['倒轉', '上一手重來'] },
      decor: { sofa: ['單人沙發', '每打贏一位，聲望 +{n}'], lamp: ['檯燈', '每場第一手 +{n} 星'], neon: ['霓虹燈', '每打贏一位，多 ${n}'] },
      stay: {
        say: {
          copycat: ['輸給你了。這張我聽到會背了，半價讓給你。', '我又買到重複的了……半價給你，拜託。'], label: ['算你厲害。這張倉庫還有，半價給你。', '反正賣不掉，不如給懂的人。算你半價。'],
          already: ['下一位我認識，他第一手放什麼我都會背了。要聽嗎？', '下一位是我學弟，他每次都先放同一張。要聽嗎？'], critic: ['下一位我訪問過，他第一手放什麼我知道。要聽嗎？', '我寫過下一位。他第一手放什麼，要聽嗎？'],
          needle: ['你的唱片灰塵太多，我看不下去。拿一張來，我幫你洗。', '唱片要洗，不要省。這次我幫你洗一張。'], skip: ['不服。再比一手，輸了這張給你。', '做生意不怕輸。再一手，你贏了這張拿走。'],
          buyer: ['你背包裡有一張我找很久了。兩倍價錢，賣不賣？', '我剛剛一直在看你的背包。挑一張賣我，兩倍。'], broke: ['我認識幾個樂手，晚上碰得到。拿一張來，我幫你要簽名。', '等一下有個樂手要來找我。拿一張來，我請他簽。']
        },
        cashSay: '剛剛那一場聽得很過癮，這個給你買清潔液。',
        idle: ['我留下來，看你跟傳說藏家打。', '加油，我坐這裡看。', '我先挑唱片，你忙你的。'],
        sell: { go: '買 ${n}', own: '你已經有這張了', got: '買到了' }, tip: { go: '告訴我', got: '他第一手會放這張', later: '下一位的事你都知道了，打完再來問我。' }, wash: { go: '交給他', cash: '收下', got: '免費洗一張', gotSub: '到櫃檯找老闆洗。', gotCash: '收下了' },
        dare: { hint: '他剛剛最常出{a}', lose: '輸了聲望 −{n}', win: '他出{a}，被你剋中了', winSub: '《{album}》歸你了。', tie: '他也出{a}，平手', tieSub: '他說改天再比。', bad: '他出{a}，剋中你了', badSub: '聲望 −{n}。', own: '這張你已經有了，他想了想，不比了。', poor: '聲望只剩 {n} 點，輸不起。' },
        buy: { pick: '賣他哪一張？', go: '賣 ${n}', got: '賣掉了', none: '你背包裡沒有他要的。', mine: '這一輪便宜買來的，他不收。' }, sign: { pick: '拿哪一張給他？', go: '拿給他', got: '簽好了', gotSub: '《{album}》貼上簽名了。', none: '沒有能簽的了。' }
      },
      tri: { t: '三張換一張', say: '同星數三張，換一張多 1 星的。哪派多，就換哪派。', left: '再挑 {n} 張 {s} 星的', look: '換到 {n} 星的{a}', any: '換到 {n} 星的，老闆挑派', go: '換', got: '換到了', none: '沒有同星數的三張。', room: '背包太少張，不能換。', done: '換過了，打完下一位再來。' },
      lock: { t: '鎖起來的櫃子', say: '裡面是一張頂點唱片。三個數字，打贏一位給你一個提示。', till: '傳說藏家來之前打得開，就是你的。', no: '第 {i} 碼', wait: '打贏第 {i} 位', q: '哪一年的？看最後一個數字', bin: '在{bin}那一箱', own: '在你背包裡', digit: '是 {d}', got: '打開了', gotSub: '《{album}》是你的了。' },
      cat: { t: '店貓', lv: ['不理你', '肯讓你摸', '會跟著你', '跟你最好'], can: '罐罐 ${n}', brush: '梳毛', pet: '摸頭', hard: '太用力了', eat: '嚼嚼嚼', mad: '牠生氣了，打完下一位再來。', full: '今天夠了，打完下一位再來。', gift: '牠叼了一張來給你', take: '收下', leave: '不用了', block: '對上傳說藏家，牠會幫你擋一次。' },
      spin: { t: '唱盤轉速跑掉了', say: '推到聲音對、白點停住。', lamp: '轉速', slow: '轉慢一點', fast: '轉快一點', got: '就是這個速度', gotSub: '老闆把工錢塞給你。' },
      dj: { t: '換你決定放什麼', say: '頭上是他想聽的，格子是耐心。', got: ['大家都走了', '有一位聽到想聽的', '兩位聽到想聽的', '三位聽到想聽的', '整間店都在點頭'], none: '下次早一點放他要的。' },
      // 開打前畫面
      pre: { star: '海報 {a} +{n} 星', pay: '獎金剩一半', lend: '借來的', no: '這場不能用', tip: '他第一手放《{album}》' },
      // 對決
      held: { dep: '押著', hold: '借出去了', say: '打完下一場拿回來' }, fin: '修過的，不能再洗', finS: '修過的',
      duel: { use: '用掉', used: '用掉了', no: '不用', lay: '{x} +{n} 星', back: '口袋裡還有倒轉，這一手重來？', cat: '店貓跳上桌，幫你擋掉了', slv: '有新內袋，沒變舊' },
      // 小結算
      settle: { neon: '霓虹燈 +${n}', off: '印海報 −${n}', sofa: '沙發 聲望 +{n}', back: '拿回來了：{album}' },
      try: { sec: '這次加的：每場之間', sup: '補給', supSub: '每按一次換兩樣', stay: '手下敗將', staySub: '都站進店裡', lock: '櫃子', lockSub: '提示都給你', tri: '三張換一張', triSub: '走到木箱前', cat: '店貓', catSub: '再熟一點', spin: '調轉速', spinSub: '唱盤轉速跑掉', dj: '你來放', djSub: '換你決定放什麼' }
    }
  };
  // ===================================================================
  // v18 標籤、配件、店長私藏釋出、移除標籤（店主 2026-12-27；規格 dev/v18/SPEC.md；engine v18Cfg、star18、tagStep）
  // ===================================================================
  C.v18 = {
    on: true,
    // 唱片標籤：late＝第幾位起抽得到新的十一種（之前只有首版、平整、簽名）；w＝抽到的比重
    tag: { late: 6, w: { first: 4, mint: 3, sign: 3, color: 2, heavy: 2, r45: 2, skip: 2, twin: 2, lyric: 2, seal: 2, pic: 2, promo: 2, obi: 2, price: 2 },
      color: { n: 2 }, heavy: { pen: 1 }, r45: { star: 2, pen: 1 }, skip: {}, twin: {}, lyric: { pen: 1 }, seal: { star: 3, sell: 2 }, pic: { star: 2, wear: 2 }, promo: { heal: 1 }, obi: { hit: 3 }, price: { cash: 200, sell: 0.5 } },
    // 配件：off＝不再出現（側標、見本盤、重量盤變成標籤，內圈刻字、絕版編號標、針壓計收掉）；身上已經有的照樣有效
    gear: { off: ['obi', 'testpress', 'boost_c', 'boost_o', 'boost_h', 'gauge'], add: ['eq', 'mixer', 'puck', 'arm', 'damp', 'stand'],
      fx: { tube: { lateStar: 1, lateFrom: 4 } }, text: { tube: { desc: '第 4 手起，唱片都 +1 星。', note: '真空管：+1 星' } }, line: { tube: '暖機要一下：第 4 手起，你的唱片都 +1 星。' } },
    // 店長私藏釋出：十格裡 k 格是一般唱片，一張三個標籤（只有好處）；price 第一張、之後每買一張（哪一種都算）多 step
    wall: { k: 5, price: 7000, step: 3500, sets: ['first+obi+r45', 'mint+heavy+promo', 'skip+first+price', 'twin+pic+mint', 'twin+promo+sign', 'lyric+skip+sign', 'heavy+first+sign', 'obi+pic+promo', 'r45+twin+first', 'lyric+pic+heavy'] },
    strip: { price: 200 },                                         // 移除標籤：在櫃檯找老闆，一張多少錢
    ui: {
      strip: '移除標籤', stripSub: '一張 ${n}', stripNone: '沒有標籤', stripSay: '拿掉哪一張的標籤？', stripBtn: '拿掉・${n}', stripPick: '先點一張', stripPoor: '還差 ${n}', stripDone: '《{album}》的{tag}拿掉了。', stripMany: '{n} 張有標籤',
      lyricTrue: '真話', lyricLie: '騙你的', lyricBy: '歌詞本', twin: '還有一片，留在台上', unseal: '拆封了，標籤消失', heal: '見本盤：聲望 +{n}', arm: '自動回臂：這張沒變舊', cash: '標價貼紙 +${n}', noSell: '見本盤是非賣品', noSellS: '非賣品', tags3: '三標籤', tagS: { heavy: '重量', r45: '45轉', twin: '雙片', lyric: '歌詞', seal: '未拆', promo: '見本', price: '標價', full: '三標' },
      try: { sec: '這次加的：標籤、配件', tag: '換標籤', tagSub: '每按一次，背包換一批標籤', strip: '移除標籤', stripSub: '直接走到櫃檯', gear: '換配件', gearSub: '每按一次換三件新的' }   // relic
    }
  };
  // v20（dev/v20/SPEC.md；店主 2026-12-27「捏人物我要 4、5、6、7、9、11」）：客人認得你穿什麼、打贏誰就拿到他的東西
  //   like[id]＝{ t 他喜歡什麼（點他頭像看得到）, say 看到了說的, on 哪些零件算（槽位→id；art 'own'＝自己畫的那件） }；穿到＝打贏多給 cash。文青同好每次都跟你穿一樣的上衣
  //   own＝你身上穿的就是他的東西；odd＝沒穿到他喜歡的，看到特別的一趟各講一次（{t}＝身上印的那張專輯，他這一場真的帶著才講）
  C.v20 = {
    cash: 200,
    like: {
      copycat: { t: '帆布袋、底片相機', say: '「你也背這個？我也有。」', on: { bag: ['tote', 'camera'] } },
      already: { t: '棒球帽、帽 T、社團外套', say: '「學弟妹？來來來。」', on: { hat: ['cap', 'capback', 'trucker'], top: ['hoodie', 'varsity', 'club'] } },
      needle: { t: '耳機，哪一種都行', say: '「耳機戴著進來？行家。」', on: { hat: ['phones', 'bigphones', 'neckphones', 'gphones'], ear: ['buds', 'wired'] } },
      skip: { t: '格紋襯衫、開襟衫、皮衣', say: '「這件有年份了吧？好看。」', on: { top: ['flannel', 'cardigan', 'leather'] } },
      broke: { t: '背著吉他', say: '「等一下彈一段？」', on: { bag: ['guitar', 'eguitar'] } },
      buyer: { t: '怪一點的眼鏡', say: '「眼鏡哪裡找的？夠怪。」', on: { glasses: ['threed', 'goggles', 'shield', 'patch', 'half', 'star', 'heart'] } },
      label: { t: '自己畫的 T 恤', say: '「衣服自己畫的？可以拿來當封面了。」', on: { top: ['labeltee'], art: 'own' } },
      critic: { t: '貝雷帽、西裝、領結', say: '「穿得像樣，我喜歡。」', on: { hat: ['beret'], top: ['suit', 'tux'], neck: ['bowtie', 'tie'] } },
      boss: { t: '高禮帽', say: '「帽子不錯。哪裡買的？」', on: { hat: ['tophat', 'ghat'] } }
    },
    side: { t: '店裡還有這些事', gift: '店貓叼了一張來', odd: '有一張放錯箱了', plant: '盆栽要澆水', split: '盆栽可以分株', ask: '有人託你找' },   // 下面那一條右邊的「！」點開（ui.js sideList）
    odd: { own: '「等等，這不是我的嗎？」', cover: '「《{t}》？我今天也帶了。」', copy: '「你也穿這件？」', art: '「衣服自己畫的？」', horn: '「等一下吹一段？」', mohawk: '「頭髮梳多久？」', afro: '「後面的人看得到嗎？」', tired: '「昨晚沒睡？」', shut: '「醒醒，換你了。」', helmet: '「進來店裡，安全帽可以拿下來。」' },
    ui: { like: '喜歡：{t}', chip: '他喜歡你這一身：打贏多給 ${n}', cash: '喜歡你這一身，多給 ${n}', got: '拿到他的{t}', wear: '穿上', worn: '穿上了', man: '他的{t}你留著，那邊的穿衣鏡可以換上。' }
  };
  // v21（dev/v21/SPEC.md；店主 2026-12-27「試做後給我看預覽」）：店面重排多的三樣。single＝七吋單曲（一輪 per 張，一場只放一張）；bench＝工作檯；caps＝扭蛋機
  C.v21 = {
    on: true,
    single: { per: 3, intro: { price: 300, n: 1 }, warm: { price: 400, n: 3 }, hit: { price: 200, n: 500 }, slow: { price: 300, n: 3 }, theme: { price: 500, n: 1 } },
    bench: { sleeve: { price: 300, n: 2 }, flat: { price: 500, bust: [0.1, 0.15, 0.25, 0.35, 0.5] } },   // bust：壓壞的機會，照片況 NEW、NM+、NM、VG+、VG（店主 2026-12-28「工作台的平整 可能會把唱片壓壞減損片況值」）：壓壞＝降一級、沒貼到平整；FAIR 不收
    caps: { price: 300, max: 3, wear: 0.65, hp: 2, cash: 500, cash0: 200, ids: ['cap01', 'cap02', 'cap03', 'cap04', 'cap05', 'cap06', 'cap07', 'cap08', 'cap09', 'cap10', 'cap11', 'cap12'] },
    ui: {
      rack: { t: '七吋單曲', say: '挑一張，下一場先放。', fx: { intro: ['開場曲', '第一手 +{n} 星'], warm: ['暖場曲', '他聲望 −{n}'], hit: ['熱門曲', '贏了多 ${n}'], slow: ['慢歌', '贏了聲望 +{n}'], theme: ['主打歌', '{a} +{n} 星'] }, go: '買 ${n}', gone: '買走了', on: '下一場放', full: '一場一張，打完再來。', got: '下一場就放這張', no: '打贏傳說藏家，換一批新的。' },
      bench: { t: '工作檯', wash: '洗唱片', washN: '{n} 張要洗', washNo: '都很乾淨', sleeve: '換新內袋', sleeveS: '播 {n} 次不變舊', flat: '壓平', flatS: '貼上平整，有風險', pick: { sleeve: '哪一張換新內袋？', flat: '哪一張拿去壓？' }, done: '打完再來', none: '沒有能弄的', get: { flat: '{fx}' }, pay: { flat: '下一場不能用' }, rule: '越舊越易壓壞，壓壞降一級。', risk: ['還算穩', '有點冒險', '很冒險'], drop: '壓壞變', bust: '壓壞了', bustSub: '《{album}》沒壓平，片況剩 {g}。', going: '壓下去了……', go: { sleeve: '換上 ${n}', flat: '壓下去 ${n}' }, got: { sleeve: '換好了', flat: '壓著了' }, gotSub: { sleeve: '《{album}》{n} 次內不變舊。', flat: '《{album}》要壓一晚，下一場打完拿回。' }, back: '回上一頁' },
      caps: { t: '扭蛋機', say: '帽子、眼鏡、衣服，還有一些小東西。', go: '轉一次 ${n}', again: '再轉一次 ${n}', left: '還能轉 {n} 次', out: '打完再來', set: '衣服 {n}／{m}', wear: '穿上', worn: '穿上了', gotSub: '收進衣櫃了', pk: '放進口袋，對決時用', hp: '一包糖果', cash: '老闆塞的 ${n}', cashSub: '扭蛋裡包著錢' },
      pre: { sg: '{x}：{fx}' }, settle: { hit: '熱門曲 +${n}', slow: '慢歌 聲望 +{n}' },
      try: { sec: '這次加的：店面重排', rack: '七吋單曲', rackSub: '走到轉架前', bench: '工作檯', benchSub: '洗、換內袋、壓平', caps: '扭蛋機', capsSub: '錢給你帶夠' }
    }
  };
  C.v18Tag = '新';
  C.v17Tag = '新';

  // ===================================================================
  // 活店（SPEC-H：熟客進進出出、點人聊天、行家、切磋）——棒 3a 資料。店主 11-18：「熟客平常會走來走去 翻翻挖挖 然後走出門 就像真的活人」
  //   畫面上沒有「熟客／常客」類別字（點人只浮名字或「客人」）；台詞照店主口語說「熟客」；程式命名空間 regulars（§2.1）。
  //   舞台：走動槽 w1 w2 w3（熟客、路人共用，外觀每次進門換；不准 p／o／f／q 開頭）；停留點在 shops/dip.json crowd.stops（棒 1）。
  // ===================================================================
  // C.regulars[id] = { name, look, voice:{freq,wave}, likes:[停留點 id ×3 權重], weight（推門抽人的權重）, encW（切磋「嗆」的權重）,
  //                    enc:{ off（棋力：等效位數＝run.pos＋off）, main（主屬性）, deck:[7 張], taste, honesty, tune } }   SPEC-H §2.2、§7.2、§7.4、附錄 A
  //   look：chars.js 的 npc id 字串，或 spec 物件（chars.js 一行不改，不碰 chars.test 逐格比對）。
  //   撞造型（check-content LD2）：帽子分族比，不准跟任何挑戰者同族——耳機族 phones／bigphones／neckphones、毛帽族 beanie／pompom、
  //     鴨舌帽族 cap／capback／trucker、beret、紳士帽族 fedora／tophat、crown（現況全用到 → 只剩 none／bucket／bandana）；上衣不准 apron／suit。
  //   設定（只給寫手看，畫面不出）：
  //     小魚 xiaoyu：大學生，玩黑膠第一年，下課常來，什麼都想問。原本站樁的 r1（同一套 girl）；權重最高，店裡空著開場時優先她（§3.3）
  //     阿凱 akai：上班族，下班先來翻一輪才回家，嘴硬。cust2 但不戴帽（鴨舌帽族跟社團學長撞），多一個炭灰後背包（不然跟玩家預設的藍 T 太像；背面翻箱也認得出）
  //     大頭 datou：週末在酒吧放歌、在練接歌，講話快。dude 但炭灰毛帽換漁夫帽（毛帽族跟文青同好撞）
  //     阿芳 afang：開咖啡店，來找店裡要放的歌
  //     老陳 laochen：退休老師，年輕時買不起、現在慢慢補，有耐心
  //     周姐 zhoujie（行家）：以前在別間唱片行顧過櫃檯，跟老闆是老朋友。講的知識只照抄藝人介紹原句或填卡片欄位，不編（§6）
  //   off（審查修正 p2b 重量）：照 sim 量到的切磋勝率排出個性順序——小魚最好打、阿芳、阿凱／大頭、老陳、周姐最難（各人牌組強弱不同，off 要補：
  //     小魚 −3、阿芳 −4、阿凱 +2、大頭 −3、老陳 +11、周姐 0；老陳的牌最軟，要 +11 才排到第二難）。scratchpad liveshop/p2b/fix/SIM.md
  //   牌組（§7.4）：只從核心卡（cards.js，有介紹、封面、試聽）選，不跟 10 位主線客人、老闆四張、特價箱、王牌重複，不選頂點卡；
  //     主屬性那軸嚴格峰值 ≥4 張（deckMain＝main）、曲風對得上愛停的箱。棋力與聲望照主線同一條 V3 曲線（engine trialGuest at posEff），
  //     honesty 一律一般客人的 sometimes（說真話機率由曲線蓋過）。tune：底牌星數加權多數決，撞格往下一名分散、每格最多 2 位（同 C.enemies 的作法）：
  //       小魚 放鬆 45／阿芳 放鬆 56（滿 2 位）｜大頭 放鬆 25 撞格 → 第二名 暴躁 11｜老陳 放鬆 24 撞格 → 第二名 雀躍 11｜阿凱 暴躁 51｜周姐 恍惚 21
  C.regulars = {
    xiaoyu: {
      name: '小魚', look: 'girl', voice: { freq: 740, wave: 'triangle' },
      likes: ['c-citypop', 'c-folk', 'c-listen'], weight: 1.4, encW: 2,
      enc: { off: -3, main: 'c', taste: 'coh', honesty: 'sometimes', tune: 'calm',
        deck: ["miki matsubara|pocket park", "大貫妙子|grey skies", "anri|timely!!", "間宮貴子|love trip",
          "judee sill|judee sill", "nick drake|bryter layter", "vashti bunyan|just another diamond day"] }
    },
    akai: {
      name: '阿凱',
      look: { skin: 's', hair: 'neat', hairColor: 'choco', hat: 'none', top: 'tee', topColor: 'navy', bottom: 'pants', bottomColor: 'khaki', shoesColor: 'k', bag: 'backpack', bagColor: 'char' },
      voice: { freq: 370, wave: 'square' },
      likes: ['c-rock', 'c-hiphop', 'c-elec'], weight: 1.0, encW: 3,
      enc: { off: 2, main: 'h', taste: 'hco', honesty: 'sometimes', tune: 'charge',
        deck: ["opeth|morningrise", "billy woods|church", "venetian snares|detrimentalist", "merzbow|noisembryo",
          "dälek|negro necro nekros", "gza|liquid swords", "sonic youth|dirty"] }
    },
    datou: {
      name: '大頭',
      look: { skin: 'honey', hair: 'neat', hairColor: 'k', hat: 'bucket', hatColor: 'char', top: 'flannel', topColor: 'brick', top2Color: 'k', bottom: 'pants', bottomColor: 'denim', shoesColor: 'w' },
      voice: { freq: 466, wave: 'square', jitter: 12 },
      likes: ['c-elec', 'c-soul', 'c-hiphop'], weight: 1.0, encW: 3,
      enc: { off: -3, main: 'o', taste: 'och', honesty: 'sometimes', tune: 'charge',
        deck: ["bonobo|dial ‘m' for monkey", "millie jackson|hard times", "ohio players|tenderness", "stevie wonder|eivets rednow",
          "shackleton|primal forms", "a tribe called quest|midnight marauders", "global communication|76:14"] }
    },
    afang: {
      name: '阿芳',
      look: { skin: 'rose', hair: 'bob', hairColor: 'auburn', top: 'sweater', topColor: 'mustard', bottom: 'longskirt', bottomColor: 'forest', bag: 'crossbag', bagColor: 'cream' },
      voice: { freq: 622, wave: 'triangle' },
      likes: ['c-citypop', 'c-world', 'c-listen'], weight: 1.0, encW: 2,
      enc: { off: -4, main: 'o', taste: 'och', honesty: 'sometimes', tune: 'calm',
        deck: ["佐藤博|awakening", "南佳孝|摩天楼のヒロイン", "りんけんバンド|なんくる", "cesária évora|miss perfumado",
          "mississippi john hurt|last sessions", "江蕙|紅線", "蔡琴|蔡琴老歌"] }
    },
    laochen: {
      name: '老陳',
      look: { skin: 't', hair: 'sidepart', hairColor: 'plat', glasses: 'browline', facial: 'mustache', top: 'jacket', topColor: 'khaki', bottom: 'slim', bottomColor: 'char' },
      voice: { freq: 247, wave: 'triangle' },
      likes: ['c-classical', 'c-soul', 'c-folk'], weight: 1.0, encW: 2,
      enc: { off: 11, main: 'c', taste: 'coh', honesty: 'sometimes', tune: 'lift',
        deck: ["herbert von karajan|beethoven: 9 symphonies (1963)", "arthur rubinstein|chopin: nocturnes", "glenn gould & leonard bernstein|brahms: piano concerto no. 1 (1962)",
          "curtis mayfield|there's no place like america today", "isaac hayes|shaft: music from the soundtrack", "bob dylan|john wesley harding", "leonard cohen|songs from a room"] }
    },
    zhoujie: {
      name: '周姐', look: 'regular', voice: { freq: 349, wave: 'sine' }, expert: true,
      likes: ['c-world', 'c-classical', 'c-folk'], weight: 0.8, encW: 1,
      enc: { off: 0, main: 'c', taste: 'coh', honesty: 'sometimes', tune: 'languid',
        deck: ["einojuhani rautavaara|cantus arcticus", "erik satie|vexations", "nass el ghiwane|nass el ghiwane", "the congos|heart of the congos",
          "toumani diabaté|kaira", "brigitte fontaine & areski belkacem|vous et nous", "richard & linda thompson|shoot out the lights"] }
    }
  };

  // 節奏與規則數字（附錄 A 照抄；ms 一律再 ÷ speed()（?fast=1 是 4）；聊天泡泡例外：不吃動畫加速，只除 ?fast=1）
  C.crowd = {
    on: true,
    max: 3,                         // 同時走動的人；reduced-motion 時 1
    firstRunFrom: 2,                // 第一次玩的那一趟從第 2 位起才開
    startInside: [[0, 0.15], [1, 0.60], [2, 0.25]],   // 店裡空的時候，一開畫面就在翻的人數（不放 c-listen）
    doorEvent: { after: [0, 1500], earlyLeave: 0.6 }, // 門鎖一解後多久排一次門事件；停留已過 60% 的人可以提前出門（§3.3 門事件保證）
    gap: [18000, 30000],            // 之後每次推門（未滿才進）。棒 5 照 §3.3 實量調過：16–28 秒時 6 個種子各 5 分鐘平均 1.96（最高 2.19，超出 1.5–2.1）→ 18–30 秒平均 1.84（1.62–2.04）
    refill: [6000, 12000],          // 滿了、有人出門後再等多久
    doorLock: { afterGuest: 1200, afterSwing: 3000, swing: 1100 },
    kinds: { regular: 0.65, passer: 0.35 },
    recent: 60000,                  // 離開不到 60 秒的人不再抽
    stops: { n: [[1, 15], [2, 50], [3, 35]], dig: [9000, 16000], listen: [12000, 20000], pay: [3000, 5000] },
    likeW: 3, otherSide: 2,         // 愛停的點權重、第二三位挑另一排的權重
    payP: 0.4,
    speed: 30, yieldSpeed: 48,      // ×walkK 2 ＝ 60／96 美術格／秒
    pass: { near: 30, resume: 800 },// 借過：你走到 30 格內停手轉向你，過去 0.8 秒後接著翻
    emote: { after: [4000, 8000], record: 0.18, note: 0.08, listenNote: 0.3 },
    talk: { beatsPerVisit: 3, passerBeats: 1, busyMute: 12000, extend: 4000, resume: 2000, ringK: 0.75, trip: 0.35,
            w: { chat: 40, dig: 25, shelf: 15, close: 10, mem: 10 }, expert: { know: 55, chat: 25, trip: 10, mem: 10 },
            closeAt: 8, memAt: 12, loreP: 0.8 },
    bubble: { base: 3000, perChar: 200, min: 6000, max: 12000, holdMore: 20000, narrowW: 150, quoteW: 220, sideIfCover: 0.5 },
    hot: { rel: [-12, -46, 24, 28], minY: 150 },
    title: { max: 1, minY: 189, move: [20000, 40000] },
    warm: { batchMs: 8, maxWait: 3000 },
    // 路人 4 套凍結外觀（§2.3）：DipLabChars.random('dip-passer-<n>') n＝1…200 照撞造型規則濾掉剩 98 套，看圖挑 4 個、照原樣凍結（只寫跟預設不同的欄位，出圖逐格相同）。
    //   不用漁夫帽（留給大頭）。執行期不隨機捏人（快取只付一次、截圖可重現、審得到）。外觀池總數＝熟客 6＋路人 4＝10 套。
    passers: [
      { skin: 't', hair: 'bob', hairColor: 'u', top: 'graphic', topColor: 'cream', bottom: 'jeans', shoesColor: 'r' },                                         // #149 年輕女生：棕色妹妹頭、米白印花 T、黑色破洞褲
      { skin: 'deep', hair: 'sidepart', glasses: 'round', top: 'hoodie', topColor: 'y', bottom: 'jeans', bottomColor: 'brick', shoesColor: 'r' },            // #168 年輕男生：黑旁分、細框眼鏡、黃帽 T
      { skin: 'u', hair: 'curtain', hairColor: 'd', top: 'jacket', topColor: 'w', bottom: 'shorts', bottomColor: 'brick' },                                   // #22 阿伯：灰中分、白外套、磚紅短褲
      { skin: 'v', hair: 'afro', hairColor: 'w', top: 'sweater', topColor: 'forest', top2Color: 'e', bottomColor: 'moss', neck: 'scarf', bag: 'tote' }     // #91 阿嬤：白色燙捲、綠毛衣、圍巾、帆布袋
    ]
  };

  // 切磋（＝店主說的遭遇戰；§7）。第一階段關：第二階段 LS0–LS9 過了、§15 拍板後才開
  C.encounter = {
    on: true,                       // 第二階段收尾（p2b 修正棒）：LS0–LS9 全過（唱片櫃模式）→ 打開；自動化瀏覽器照舊由活店開關擋（navigator.webdriver 預設關）
    reward: 'shelf',                // 'shelf' 收進唱片櫃（預設）｜'bag' 進這一趟包包（§15 拍板）
    from: 6, p: 0.5, perRound: 1, slots: [0, 1, 2],   // 一般客人位（idx）
    lapse: 30000,                   // 邀請沒理他多久就走（抽屜、面板、頁面開著不算）
    short: 0.65,                    // 短局：雙方聲望與上限比例（下半重量：0.6 → 0.65；你上限 12 → 8、他 13 → 9；一場 2.2–2.7 手，0.6 會讀的只打 1.85 手）
    // 切磋強度的位移（主線 11-21 裁定「牌組身分跟強度分開」）：他的等效位數＝第幾位＋自己的 off＋位移，品味、底氣、讀你、放水…照主線同一條曲線在那個位數；
    //   熟客一律出自己那 7 張（只照等效位數補星、不換牌）。審查修正 p2b：原本全程 +31（第 6 位的熟客＝第 37 位客人：前期比主線難很多、後段又比主線好打），
    //   改成照位數走的折線 [第幾位, 位移]（兩點之間線性內插）：每一段切磋勝率跟同段主線一般客人首戰勝率差不多（−10～+4 點；sim 分段表；scratchpad liveshop/p2b/fix/SIM.md）
    posAdd: [[6, 16], [10, 20], [15, 27], [20, 33], [30, 38], [45, 42], [55, 50]],
    // 試煉階級再加的位移（合併審查 F2）：[第幾階, 位移] 折線（兩點之間線性內插；第 0 階一律 0），只在第 tierFrom 位起加。
    //   試煉的「小氣／更小氣」、菁英藏家加聲望只壓主線（打贏少回、打過藏家的累積傷），切磋開打一律 ceil(short×maxHp) 吃不到 → 高階切磋相對同段主線變好打
    //   （n4000 會讀的：第 8 階 16–45 位 +4.5／+5.5／+4.6、第 13 階 11–15 位 +7.3；第 4、7 階沒漂、第 6–10 位每階都沒漂）。
    //   第 12 階（更小氣：打贏都少回）漂最多、而且越後面越多（+8 時 n8000 16–20 位還 +5.5）→ 第 12 階 11；第 13 階的更硬底切磋也吃得到 → 回 9。量測 build3/post/fixsim、FINAL-post.md
    tierAdd: [[7, 0], [8, 3], [10, 5], [12, 11], [13, 9]],
    tierFrom: 11,
    // 不收唱片改拿的錢＝C.waveC.loot.skipCash（$200，跟主線戰利品列同一個數，不另設）
    noDareRound: true, noStall: true
  };

  // 介面字（第一階段 3 句＋路人泡泡第一行；第二階段切磋 14 句 enc*，棒 3d 2026-11-21 搬）。intro／expertIntro 是老闆說的一次性提示（§3.2）、src＝行家摘句泡泡下緣的出處（§5.2、§6.3）
  C.crowdUi = {
    intro: '熟客都會來翻，想聊就點他們。',
    expertIntro: '周姐來了，她懂很多，想聽就去問她。',
    src: '藝人介紹・{artist}',
    passer: '客人',                 // 路人泡泡第一行（不算句子）
    // 第二階段：切磋（棒 3d 寫 lines/C-ui.json，主線 11-21 審過；{name}＝熟客名字、${cash}＝「$」字面＋{cash}，照 '${n}' 的寫法；
    //   lint-copy：不准「踢館」「帖」「番外」「這一輪」，不算 {x} ≤28 字）
    encTitle: '{name}想跟你切磋一盤',   // 邀請面板標題
    encRisk: '輸了什麼都不扣：聲望、說情、走到第幾位都不變。',   // 邀請面板：風險一行
    encRewardShelf: '贏了挑一張{name}的唱片收進唱片櫃，或改拿 ${cash}。',   // 邀請面板：獎勵一行（唱片櫃模式）
    encRewardBag: '贏了挑一張{name}的唱片收進背包，或改拿 ${cash}。',   // 邀請面板：獎勵一行（包包模式）
    // 審查修正 p2b（新）：他那 7 張你大多收過了（沒收的不到三張，戰利品列會用卡池補別人的唱片）＝不說是他的唱片
    encRewardShelfAny: '贏了挑一張唱片收進唱片櫃，或改拿 ${cash}。',
    encRewardBagAny: '贏了挑一張唱片收進背包，或改拿 ${cash}。',
    encShort: '這盤是短局：雙方聲望都只拿三分之二出來打。',   // 邀請面板：短局一行（一開打聲望變三分之二，不寫會以為被扣了）
    encHint: '{name}在找你切磋：點人決定打不打，直接叫下一位就是改天。',   // 第一次有熟客來嗆，老闆說一次（save.seen.encHint）；v6 第 3 條（店主 11-28）起不用：熟客不上對戰台嗆你、不叫老闆提醒（字留著）
    encTopSub: '短局',   // 對決頂欄「切磋・{name}」下面那行小字
    encBtnYes: '來一盤',   // 邀請面板：接受鈕
    encBtnNo: '改天',   // 邀請面板：不打鈕
    encTop: '切磋・{name}',   // 對決頂欄（切磋沒有第幾位）
    encSkip: '改拿 ${cash}',   // 戰利品列「不收」鈕（{cash}＝engine.moneyText）
    encLootShelf: '{name}的唱片：挑一張收進唱片櫃',   // 戰利品列標題（唱片櫃模式）
    encLootBag: '{name}的唱片：挑一張收進背包',   // 戰利品列標題（包包模式）
    encLootShelfAny: '{name}的唱片你大多有了：挑一張收進唱片櫃',   // 戰利品列標題：有卡池補的唱片時（審查修正 p2b，新）
    encLootBagAny: '{name}的唱片你大多帶著了：挑一張收進背包',
    encLootNote: '盤面上{name}的唱片補過星，收下的是原本的星數。',   // 戰利品列格子下面（他的牌補過星時；審查修正 p2b，新）
    encShelfToast: '收進唱片櫃了，下一趟可以帶。',   // 唱片櫃模式收下的吐司
    encVoidNote: '剛剛的切磋沒打完，這盤不算，什麼都不扣。',   // 作廢（重新整理在打）；熟客也會講自己的 encVoid，畫面只要一句就用熟客那句
    encWait: '先挑完唱片或改拿錢，再叫下一位。',   // 沒收／沒拿錢時按「下一位」被擋
    encSrc: '切磋贏來的'   // 唱片櫃來源小籤（src enc；對照 career.ui.srcLexp）
  };
  C.crowdUiTag = '新';

  // 台詞（§5.7；全標「新」進 LINES-REVIEW；棒 3b 搬句，2026-11-18：lines/A.json（小魚、阿凱、大頭、路人、老闆、介面）＋B.json（阿芳、老陳、周姐），主線逐句審過、全收、不改字）。
  //   C.chat：熟客（who＝C.regulars 的鍵）與路人（who＝'passer'）；C.ownerChat：老闆（who＝'owner'）。
  //   line＝{ id（全域唯一）, who, cat, text:'…'|['…','…']（一個字串＝一個泡泡）, need?, tag:'新' }
  //   切磋另有（審查修正 p2b）：own:true＝encLose 裡講「我的唱片」那句（戰利品列有卡池補的別人唱片時不用，改用同一位沒 own 的那句）；
  //     out:true＝encNo／encLapse／encWin／encVoid 裡講「要走了」那句（說完直接出門，不去翻箱）
  //   cat：hello／again／chat／dig／shelf／trip／close／mem／busy（熟客）；周姐另有 loreIn（摘句引子）／loreOut（收尾）／fact（欄位樣板），沒有 dig／shelf；
  //        路人只有 chat（隨口 12、找唱片 10、對店 8 共用一個環）；老闆 chat（閒聊 01–12＋店裡的事 13–22，後者帶 need.met）／trip。
  //        第二階段才有 encDare／encYes／encNo／encLapse／encLose／encWin／encVoid 與 trip 的 encWon／encLost（棒 3d，2026-11-21 搬：lines/C.json 83 句接在 C.chat 尾巴，
  //        主線審過、不改字；每位 嗆 3、接了 1、改天 2、沒理他 1、他輸了 2、他贏了 2、作廢 1＝12，trip 切磋輸贏五位 1＋1、周姐 1；check-content LD3 驗）。
  //   第一階段句數（check-content LD3 門檻、crowd.test LE11）：熟客每位 hello 2（泡）、again 6、chat 12、dig 8、shelf 4、trip 6、close 3、mem 3、busy 2＝46；
  //     周姐 hello 2、again 6、chat 8、trip 3、close 3、mem 3、busy 2、loreIn 10、loreOut 8（規格 4；LE11「連續 10 段不重複」4 句過不了，照 §5.5 補句）、fact 20＝65；路人 chat 30；老闆 chat 22、trip 8＝30。
  //   空格：手寫句只准 {title}{pos}{last}{far}{name}；樣板（shelf／fact／loreIn／loreOut）另准卡片欄位，怎麼填見下面 C.crowdFact（填不出來＝null，chatPick 的 usable 判掉那句）。
  C.chat = [
    // 小魚
    { id: 'xiaoyu-hello-01', who: 'xiaoyu', cat: 'hello', text: ['你也常來？我叫小魚。', '我下課就來這裡報到。'], tag: '新' },
    { id: 'xiaoyu-again-01', who: 'xiaoyu', cat: 'again', text: '又遇到你了！今天也是下課就跑來。', tag: '新' },
    { id: 'xiaoyu-again-02', who: 'xiaoyu', cat: 'again', text: ['欸，是你！我剛好有事想問你。', '……算了，我忘記要問什麼了。'], tag: '新' },
    { id: 'xiaoyu-again-03', who: 'xiaoyu', cat: 'again', text: '你來啦，我今天一進門就先衝試聽桌。', tag: '新' },
    { id: 'xiaoyu-again-04', who: 'xiaoyu', cat: 'again', text: '嗨！我上完早八就來了，眼睛還沒醒。', tag: '新' },
    { id: 'xiaoyu-again-05', who: 'xiaoyu', cat: 'again', text: '你也在！那我翻慢一點，等等找你講話。', tag: '新' },
    { id: 'xiaoyu-again-06', who: 'xiaoyu', cat: 'again', text: '哈囉，今天沒課，我可以待久一點。', tag: '新' },
    { id: 'xiaoyu-chat-01', who: 'xiaoyu', cat: 'chat', text: '我跟自己說今天只看不買，結果手上已經兩張了。', tag: '新' },
    { id: 'xiaoyu-chat-02', who: 'xiaoyu', cat: 'chat', text: '我的唱盤是學長畢業留給我的，聲音小小的但很可愛。', tag: '新' },
    { id: 'xiaoyu-chat-03', who: 'xiaoyu', cat: 'chat', text: '室友說黑膠很麻煩，可是放唱針那一下我好喜歡。', tag: '新' },
    { id: 'xiaoyu-chat-04', who: 'xiaoyu', cat: 'chat', text: '打工的錢一半都花在這裡，我媽不知道。', tag: '新' },
    { id: 'xiaoyu-chat-05', who: 'xiaoyu', cat: 'chat', text: '你第一次買黑膠是買哪一張？我好好奇。', tag: '新' },
    { id: 'xiaoyu-chat-06', who: 'xiaoyu', cat: 'chat', text: '我宿舍桌上只放得下唱盤，書都堆到地上了。', tag: '新' },
    { id: 'xiaoyu-chat-07', who: 'xiaoyu', cat: 'chat', text: '封面好看的我都會先拿起來，不管聽不聽得懂。', tag: '新' },
    { id: 'xiaoyu-chat-08', who: 'xiaoyu', cat: 'chat', text: '聽黑膠要起來翻面，我覺得這樣反而比較專心。', tag: '新' },
    { id: 'xiaoyu-chat-09', who: 'xiaoyu', cat: 'chat', text: '我最近愛上那種聽起來像夏天傍晚的歌。', tag: '新' },
    { id: 'xiaoyu-chat-10', who: 'xiaoyu', cat: 'chat', text: '上課聽不下去的時候，我就在腦中排等等要翻哪幾箱。', tag: '新' },
    { id: 'xiaoyu-chat-11', who: 'xiaoyu', cat: 'chat', text: '同學都用手機聽歌，只有我抱著唱片搭捷運。', tag: '新' },
    { id: 'xiaoyu-chat-12', who: 'xiaoyu', cat: 'chat', text: '我還分不太出來好壞，只知道聽了會不會想哭。', tag: '新' },
    { id: 'xiaoyu-dig-01', who: 'xiaoyu', cat: 'dig', text: '翻到第三輪才看到想要的，那種最爽。', tag: '新' },
    { id: 'xiaoyu-dig-02', who: 'xiaoyu', cat: 'dig', text: '我翻箱子好慢，因為每張封面都想看。', tag: '新' },
    { id: 'xiaoyu-dig-03', who: 'xiaoyu', cat: 'dig', text: '剛剛翻到一張封面是貓的，差點就買了。', tag: '新' },
    { id: 'xiaoyu-dig-04', who: 'xiaoyu', cat: 'dig', text: '每次翻到手指黑黑的，就覺得自己有認真挖。', tag: '新' },
    { id: 'xiaoyu-dig-05', who: 'xiaoyu', cat: 'dig', text: '我有個習慣，每一箱都要翻到底才甘願。', tag: '新' },
    { id: 'xiaoyu-dig-06', who: 'xiaoyu', cat: 'dig', text: '找到想要的唱片時，我會先抱著它在店裡繞一圈。', tag: '新' },
    { id: 'xiaoyu-dig-07', who: 'xiaoyu', cat: 'dig', text: '有時候翻到沒看過的，光看歌名就好想聽。', tag: '新' },
    { id: 'xiaoyu-dig-08', who: 'xiaoyu', cat: 'dig', text: '挖到喜歡的我會先夾在手臂下，怕被別人拿走。', tag: '新' },
    { id: 'xiaoyu-shelf-01', who: 'xiaoyu', cat: 'shelf', text: '這箱有張《{album}》，封面我盯好久了。', tag: '新' },
    { id: 'xiaoyu-shelf-02', who: 'xiaoyu', cat: 'shelf', text: '你看過《{album}》嗎？我好想帶回家。', tag: '新' },
    { id: 'xiaoyu-shelf-03', who: 'xiaoyu', cat: 'shelf', text: '{artist}的《{album}》在這箱耶，我要先存錢。', tag: '新' },
    { id: 'xiaoyu-shelf-04', who: 'xiaoyu', cat: 'shelf', text: '這張《{album}》我每次來都會拿起來看一下。', tag: '新' },
    { id: 'xiaoyu-trip-01', who: 'xiaoyu', cat: 'trip', text: '你今天手好順，連贏幾個了？', need: { streakGte: 3 }, tag: '新' },
    { id: 'xiaoyu-trip-02', who: 'xiaoyu', cat: 'trip', text: '你臉色不太好，要不要先去試聽一張？', need: { hpHalf: true }, tag: '新' },
    { id: 'xiaoyu-trip-03', who: 'xiaoyu', cat: 'trip', text: '你剛開始打對吧？我也是剛開始玩黑膠，一起加油！', need: { firstRun: true }, tag: '新' },
    { id: 'xiaoyu-trip-04', who: 'xiaoyu', cat: 'trip', text: '你走{title}喔？好帥，我都還不知道自己是哪一派。', need: { ace: 'hall' }, tag: '新' },
    { id: 'xiaoyu-trip-05', who: 'xiaoyu', cat: 'trip', text: '你背包好鼓喔，裡面到底裝了幾張啊？', need: { bagGte: 10 }, tag: '新' },
    { id: 'xiaoyu-trip-06', who: 'xiaoyu', cat: 'trip', text: '你今天打得比以前都遠耶，我在旁邊看得好緊張。', need: { newFar: true }, tag: '新' },
    { id: 'xiaoyu-close-01', who: 'xiaoyu', cat: 'close', text: '跟你聊過之後，我比較敢問老闆問題了。', tag: '新' },
    { id: 'xiaoyu-close-02', who: 'xiaoyu', cat: 'close', text: '室友問我店裡有沒有認識的人，我說有一個。', tag: '新' },
    { id: 'xiaoyu-close-03', who: 'xiaoyu', cat: 'close', text: '以後你挖到好聽的，也跟我說好不好？', tag: '新' },
    { id: 'xiaoyu-mem-01', who: 'xiaoyu', cat: 'mem', text: '你上一趟停在第 {last} 位對吧？我有記住喔。', tag: '新' },
    { id: 'xiaoyu-mem-02', who: 'xiaoyu', cat: 'mem', text: '你最遠打到第 {far} 位耶，我還跟同學炫耀過。', tag: '新' },
    { id: 'xiaoyu-mem-03', who: 'xiaoyu', cat: 'mem', text: '上次跟你聊完，我回家把唱片全部重新排了一遍。', tag: '新' },
    { id: 'xiaoyu-busy-01', who: 'xiaoyu', cat: 'busy', text: '我再翻一下，等等聊。', need: { at: ['c-rock', 'c-soul', 'c-citypop', 'c-world', 'c-elec', 'c-hiphop', 'c-classical', 'c-folk'] }, tag: '新' },
    { id: 'xiaoyu-busy-02', who: 'xiaoyu', cat: 'busy', text: '等我一下下，這張我還在猶豫！', tag: '新' },
    // 阿凱
    { id: 'akai-hello-01', who: 'akai', cat: 'hello', text: ['阿凱。下班順路，進來看看而已。', '……好啦，其實每天都順路。'], tag: '新' },
    { id: 'akai-again-01', who: 'akai', cat: 'again', text: '喔，又是你。', tag: '新' },
    { id: 'akai-again-02', who: 'akai', cat: 'again', text: '你也在喔。我只是路過，翻一下就走。', tag: '新' },
    { id: 'akai-again-03', who: 'akai', cat: 'again', text: '又來？你比我還常來吧。', tag: '新' },
    { id: 'akai-again-04', who: 'akai', cat: 'again', text: '嗯。今天加班，晚了一點。', tag: '新' },
    { id: 'akai-again-05', who: 'akai', cat: 'again', text: '你比較早喔，我還以為我第一個到。', tag: '新' },
    { id: 'akai-again-06', who: 'akai', cat: 'again', text: '別看我，我今天沒有要買。', tag: '新' },
    { id: 'akai-chat-01', who: 'akai', cat: 'chat', text: '下班不想直接回家，先來這裡翻一輪。', tag: '新' },
    { id: 'akai-chat-02', who: 'akai', cat: 'chat', text: '主管今天又改需求，我需要很吵的東西洗耳朵。', tag: '新' },
    { id: 'akai-chat-03', who: 'akai', cat: 'chat', text: '我不是喜歡吵，是安靜的歌會讓我想太多。', tag: '新' },
    { id: 'akai-chat-04', who: 'akai', cat: 'chat', text: '同事問我平常聽什麼，我說隨便聽聽。', tag: '新' },
    { id: 'akai-chat-05', who: 'akai', cat: 'chat', text: '耳機戴一整天，回家還是想放唱片，很怪吧。', tag: '新' },
    { id: 'akai-chat-06', who: 'akai', cat: 'chat', text: '也沒有很愛啦，就是一個禮拜來五天而已。', tag: '新' },
    { id: 'akai-chat-07', who: 'akai', cat: 'chat', text: '我房間放不下了，現在只買真的很想要的。', tag: '新' },
    { id: 'akai-chat-08', who: 'akai', cat: 'chat', text: '週五晚上不用趕，翻到老闆開始看手錶我才走。', tag: '新' },
    { id: 'akai-chat-09', who: 'akai', cat: 'chat', text: '聽重的東西會累？不會，那是在放鬆。', tag: '新' },
    { id: 'akai-chat-10', who: 'akai', cat: 'chat', text: '我買唱片不聽別人推薦，自己踩雷比較甘心。', tag: '新' },
    { id: 'akai-chat-11', who: 'akai', cat: 'chat', text: '我搭捷運都在想下一張要買什麼，比想工作認真。', tag: '新' },
    { id: 'akai-chat-12', who: 'akai', cat: 'chat', text: '老闆那隻貓每次都瞪我，我又沒怎樣。', tag: '新' },
    { id: 'akai-dig-01', who: 'akai', cat: 'dig', text: ['上禮拜在這箱挖到一張，回家聽到睡著。', '是好的那種睡著。'], need: { at: ['c-rock', 'c-soul', 'c-citypop', 'c-world', 'c-elec', 'c-hiphop', 'c-classical', 'c-folk'] }, tag: '新' },
    { id: 'akai-dig-02', who: 'akai', cat: 'dig', text: '翻箱子會上癮，明明說好只翻一箱。', tag: '新' },
    { id: 'akai-dig-03', who: 'akai', cat: 'dig', text: '挖到一張想要的，整天的鳥事就算了。', tag: '新' },
    { id: 'akai-dig-04', who: 'akai', cat: 'dig', text: '我翻很快，封面閃過去一眼就知道要不要。', tag: '新' },
    { id: 'akai-dig-05', who: 'akai', cat: 'dig', text: '有一次翻到想很久的唱片，我假裝很冷靜拿去結帳。', tag: '新' },
    { id: 'akai-dig-06', who: 'akai', cat: 'dig', text: ['空手回家也沒差啦，翻的過程比較重要。', '……騙你的，有差。'], tag: '新' },
    { id: 'akai-dig-07', who: 'akai', cat: 'dig', text: '封面越醜的我越想拿起來看，通常都不會錯。', tag: '新' },
    { id: 'akai-dig-08', who: 'akai', cat: 'dig', text: '我都從最後面往前翻，別人翻過的我不信。', tag: '新' },
    { id: 'akai-shelf-01', who: 'akai', cat: 'shelf', text: '這箱的《{album}》，我看了三次還沒買。', tag: '新' },
    { id: 'akai-shelf-02', who: 'akai', cat: 'shelf', text: '《{album}》？還好啦，我只是剛好拿起來。', tag: '新' },
    { id: 'akai-shelf-03', who: 'akai', cat: 'shelf', text: '誰把《{album}》塞在這箱最後面，想藏起來喔？', tag: '新' },
    { id: 'akai-shelf-04', who: 'akai', cat: 'shelf', text: '《{album}》你要嗎？不要我就拿走了。', tag: '新' },
    { id: 'akai-trip-01', who: 'akai', cat: 'trip', text: '都打到第 {pos} 位了，算你有兩下。', need: { posGte: 10 }, tag: '新' },
    { id: 'akai-trip-02', who: 'akai', cat: 'trip', text: '你氣色很差欸。……我沒有在擔心，只是說說。', need: { hpHalf: true }, tag: '新' },
    { id: 'akai-trip-03', who: 'akai', cat: 'trip', text: '你這趟有拜託老闆再一場吧？我看到了，不會講出去。', need: { retried: true }, tag: '新' },
    { id: 'akai-trip-04', who: 'akai', cat: 'trip', text: '連贏那麼多喔。普通啦，換我也可以。', need: { streakGte: 4 }, tag: '新' },
    { id: 'akai-trip-05', who: 'akai', cat: 'trip', text: '你這輪接了踢館帖？有種，我欣賞。', need: { dare: true }, tag: '新' },
    { id: 'akai-trip-06', who: 'akai', cat: 'trip', text: '才第 {pos} 位而已，別緊張，手放輕鬆。', need: { posLte: 3 }, tag: '新' },
    { id: 'akai-close-01', who: 'akai', cat: 'close', text: '老實說，你挑盤的眼光還不錯啦。', tag: '新' },
    { id: 'akai-close-02', who: 'akai', cat: 'close', text: ['這間店是我下班唯一會想去的地方。', '……不要跟老闆說。'], tag: '新' },
    { id: 'akai-close-03', who: 'akai', cat: 'close', text: '下次你翻到吵的，留一張給我，我請你喝飲料。', tag: '新' },
    { id: 'akai-mem-01', who: 'akai', cat: 'mem', text: '上一趟你停在第 {last} 位，這次給我撐久一點。', tag: '新' },
    { id: 'akai-mem-02', who: 'akai', cat: 'mem', text: '你最遠到第 {far} 位喔，我記性好而已，別多想。', tag: '新' },
    { id: 'akai-mem-03', who: 'akai', cat: 'mem', text: ['上次你走了之後，老闆一直在講你。', '……我沒在聽。'], tag: '新' },
    { id: 'akai-busy-01', who: 'akai', cat: 'busy', text: '等一下，我這箱還沒翻完。', need: { at: ['c-rock', 'c-soul', 'c-citypop', 'c-world', 'c-elec', 'c-hiphop', 'c-classical', 'c-folk'] }, tag: '新' },
    { id: 'akai-busy-02', who: 'akai', cat: 'busy', text: '現在不行，我在找東西。', tag: '新' },
    // 大頭
    { id: 'datou-hello-01', who: 'datou', cat: 'hello', text: ['欸你好你好，我大頭，週末在酒吧放歌！', '你也來挖寶齁？挖到好接的跟我說！'], tag: '新' },
    { id: 'datou-again-01', who: 'datou', cat: 'again', text: '欸你來了！剛好，我在找下一首要接的歌。', tag: '新' },
    { id: 'datou-again-02', who: 'datou', cat: 'again', text: '又見面啦！我跟你說，昨天客人留到很晚都不走。', tag: '新' },
    { id: 'datou-again-03', who: 'datou', cat: 'again', text: '嘿！你今天也來挖喔，搶不贏我啦。', tag: '新' },
    { id: 'datou-again-04', who: 'datou', cat: 'again', text: '你來啦你來啦，我剛好想找人講話。', tag: '新' },
    { id: 'datou-again-05', who: 'datou', cat: 'again', text: '欸欸，是你！我只有半小時，等等要去試音。', tag: '新' },
    { id: 'datou-again-06', who: 'datou', cat: 'again', text: '喔喔，熟面孔！要不要比誰先翻到好貨？', tag: '新' },
    { id: 'datou-chat-01', who: 'datou', cat: 'chat', text: '週末那場要放兩個小時，我還在湊歌單。', tag: '新' },
    { id: 'datou-chat-02', who: 'datou', cat: 'chat', text: '我在練接歌，這箱的鼓都很好接。', need: { at: ['c-elec', 'c-hiphop', 'c-soul'] }, tag: '新' },
    { id: 'datou-chat-03', who: 'datou', cat: 'chat', text: '上禮拜放到一半唱針跳掉，全場在看我，超尷尬。', tag: '新' },
    { id: 'datou-chat-04', who: 'datou', cat: 'chat', text: '客人一跳起來，我就知道這首接對了。', tag: '新' },
    { id: 'datou-chat-05', who: 'datou', cat: 'chat', text: '我手機記事本裡全是歌單，有幾百條。', tag: '新' },
    { id: 'datou-chat-06', who: 'datou', cat: 'chat', text: '接歌最怕兩首速度差太多，硬接會很好笑。', tag: '新' },
    { id: 'datou-chat-07', who: 'datou', cat: 'chat', text: '我在家練到半夜，樓下阿伯跑上來敲門。', tag: '新' },
    { id: 'datou-chat-08', who: 'datou', cat: 'chat', text: '有時候最安靜的那首，反而讓全場停下來聽。', tag: '新' },
    { id: 'datou-chat-09', who: 'datou', cat: 'chat', text: '酒吧老闆說我放的歌太冷門，可是客人都留下來啊。', tag: '新' },
    { id: 'datou-chat-10', who: 'datou', cat: 'chat', text: '我耳朵現在聽什麼都在算拍子，職業病啦。', tag: '新' },
    { id: 'datou-chat-11', who: 'datou', cat: 'chat', text: '老歌接新歌的時候，台下會有人突然大叫，超爽。', tag: '新' },
    { id: 'datou-chat-12', who: 'datou', cat: 'chat', text: '平日翻唱片，週末放唱片，我的人生就這兩件事。', tag: '新' },
    { id: 'datou-dig-01', who: 'datou', cat: 'dig', text: '箱底常有好東西，就看你翻不翻得到。', tag: '新' },
    { id: 'datou-dig-02', who: 'datou', cat: 'dig', text: '我翻箱一定戴耳機，聽著歌翻比較有手感。', tag: '新' },
    { id: 'datou-dig-03', who: 'datou', cat: 'dig', text: '挖到一張別人都沒聽過的，放出來大家都跑來問我。', tag: '新' },
    { id: 'datou-dig-04', who: 'datou', cat: 'dig', text: '有一次挖到一張，放第一首我就決定拿來開場。', tag: '新' },
    { id: 'datou-dig-05', who: 'datou', cat: 'dig', text: '翻箱就是要快狠準，猶豫一下就被別人拿走了。', tag: '新' },
    { id: 'datou-dig-06', who: 'datou', cat: 'dig', text: '我會一次抱五六張去試聽桌，老闆都翻白眼。', tag: '新' },
    { id: 'datou-dig-07', who: 'datou', cat: 'dig', text: '今天翻了三箱，挖到兩張，賺了賺了。', tag: '新' },
    { id: 'datou-dig-08', who: 'datou', cat: 'dig', text: '我最愛撿別人剛翻完的箱子，常有好貨被跳過。', tag: '新' },
    { id: 'datou-shelf-01', who: 'datou', cat: 'shelf', text: '《{album}》這張，我在想排進歌單會不會太跳。', tag: '新' },
    { id: 'datou-shelf-02', who: 'datou', cat: 'shelf', text: '欸這箱有《{album}》！先讓我卡位一下。', tag: '新' },
    { id: 'datou-shelf-03', who: 'datou', cat: 'shelf', text: '{artist}的《{album}》，你聽過嗎？我還沒。', tag: '新' },
    { id: 'datou-shelf-04', who: 'datou', cat: 'shelf', text: '這張《{album}》封面好讚，我想拿回去裱起來。', tag: '新' },
    { id: 'datou-trip-01', who: 'datou', cat: 'trip', text: '欸你連贏欸！今天手氣好旺，衝一波！', need: { streakGte: 3 }, tag: '新' },
    { id: 'datou-trip-02', who: 'datou', cat: 'trip', text: '欸你還好嗎？剛剛那場看得我都替你緊張。', need: { hpHalf: true }, tag: '新' },
    { id: 'datou-trip-03', who: 'datou', cat: 'trip', text: '原來你是{title}的，跟我放歌的路數一樣嘛！', need: { ace: 'pearl' }, tag: '新' },
    { id: 'datou-trip-04', who: 'datou', cat: 'trip', text: '你背包裡那麼多張，借我幾張去放啦。', need: { bagGte: 10 }, tag: '新' },
    { id: 'datou-trip-05', who: 'datou', cat: 'trip', text: '你破紀錄了吧？這要放首歌慶祝一下！', need: { newFar: true }, tag: '新' },
    { id: 'datou-trip-06', who: 'datou', cat: 'trip', text: '第 {pos} 位了欸！你到底要打到哪裡？', need: { posGte: 20 }, tag: '新' },
    { id: 'datou-close-01', who: 'datou', cat: 'close', text: '下次來酒吧聽我放歌啊，我請你喝一杯。', tag: '新' },
    { id: 'datou-close-02', who: 'datou', cat: 'close', text: '跟你聊完我都會冒出新的歌單點子，你是我的靈感啦。', tag: '新' },
    { id: 'datou-close-03', who: 'datou', cat: 'close', text: '你是少數聽我講接歌不會恍神的人，感謝喔。', tag: '新' },
    { id: 'datou-mem-01', who: 'datou', cat: 'mem', text: '上一趟你到第 {last} 位，這次衝更遠啦！', tag: '新' },
    { id: 'datou-mem-02', who: 'datou', cat: 'mem', text: '你最遠到第 {far} 位對吧？我都記在手機裡。', tag: '新' },
    { id: 'datou-mem-03', who: 'datou', cat: 'mem', text: '上次跟你講的那個接法，我週末真的用了，有效！', tag: '新' },
    { id: 'datou-busy-01', who: 'datou', cat: 'busy', text: '等我一下，我在想下一首接什麼。', tag: '新' },
    { id: 'datou-busy-02', who: 'datou', cat: 'busy', text: '欸等等等，我快翻到了，給我十秒！', need: { at: ['c-rock', 'c-soul', 'c-citypop', 'c-world', 'c-elec', 'c-hiphop', 'c-classical', 'c-folk'] }, tag: '新' },
    // 阿芳
    { id: 'afang-hello-01', who: 'afang', cat: 'hello', text: ['你好，我在附近開咖啡店，叫我阿芳就好。', '我常來幫店裡找歌，以後應該常碰面。'], tag: '新' },
    { id: 'afang-again-01', who: 'afang', cat: 'again', text: '哈囉，今天也來挖寶啊？我也是。', tag: '新' },
    { id: 'afang-again-02', who: 'afang', cat: 'again', text: '欸，是你！我剛好來補店裡的歌。', tag: '新' },
    { id: 'afang-again-03', who: 'afang', cat: 'again', text: '今天店裡公休，我打算在這耗一整天。', tag: '新' },
    { id: 'afang-again-04', who: 'afang', cat: 'again', text: '嗨，我只能待一下下，咖啡店只有工讀生在顧。', tag: '新' },
    { id: 'afang-again-05', who: 'afang', cat: 'again', text: '又見面了，最近咖啡店客人多，歌都不夠換。', tag: '新' },
    { id: 'afang-again-06', who: 'afang', cat: 'again', text: '你也在啊，我剛送完一批外帶就跑過來。', tag: '新' },
    { id: 'afang-chat-01', who: 'afang', cat: 'chat', text: '店裡要放的歌我都來這邊找，客人很挑。', tag: '新' },
    { id: 'afang-chat-02', who: 'afang', cat: 'chat', text: '早上開店放輕快的，下午就換慢一點的。', tag: '新' },
    { id: 'afang-chat-03', who: 'afang', cat: 'chat', text: ['上次有客人喝完咖啡跑來問歌名。', '我開心到多送他一塊蛋糕。'], tag: '新' },
    { id: 'afang-chat-04', who: 'afang', cat: 'chat', text: '磨豆機一開，什麼歌都聽不到，好氣。', tag: '新' },
    { id: 'afang-chat-05', who: 'afang', cat: 'chat', text: '下雨天咖啡店人少，我就偷放自己想聽的。', tag: '新' },
    { id: 'afang-chat-06', who: 'afang', cat: 'chat', text: '我店裡那台唱盤是二手的，轉起來有點喘。', tag: '新' },
    { id: 'afang-chat-07', who: 'afang', cat: 'chat', text: '有客人坐一整個下午，就為了聽完一整面。', tag: '新' },
    { id: 'afang-chat-08', who: 'afang', cat: 'chat', text: '這箱的人聲都軟軟的，好適合店裡的下午。', need: { at: ['c-citypop'] }, tag: '新' },
    { id: 'afang-chat-09', who: 'afang', cat: 'chat', text: '這區的節奏好特別，客人聽了會跟著點頭。', need: { at: ['c-world'] }, tag: '新' },
    { id: 'afang-chat-10', who: 'afang', cat: 'chat', text: '聽不懂歌詞的歌放店裡剛好，不會吵到人聊天。', tag: '新' },
    { id: 'afang-chat-11', who: 'afang', cat: 'chat', text: '我家那位說，我買唱片比買咖啡豆還兇。', tag: '新' },
    { id: 'afang-chat-12', who: 'afang', cat: 'chat', text: '關店後一個人擦杯子聽歌，是一天最爽的時候。', tag: '新' },
    { id: 'afang-dig-01', who: 'afang', cat: 'dig', text: '找到一張適合下午放的，心情就好一整天。', tag: '新' },
    { id: 'afang-dig-02', who: 'afang', cat: 'dig', text: '封面好看的我都先抽出來，再一張一張試聽。', tag: '新' },
    { id: 'afang-dig-03', who: 'afang', cat: 'dig', text: '我翻得很慢，一邊翻一邊想放在店裡會怎樣。', tag: '新' },
    { id: 'afang-dig-04', who: 'afang', cat: 'dig', text: '翻到一張，馬上就想到我店裡哪個熟客會喜歡。', tag: '新' },
    { id: 'afang-dig-05', who: 'afang', cat: 'dig', text: '有些封面上的字一個都看不懂，反而更想聽。', tag: '新' },
    { id: 'afang-dig-06', who: 'afang', cat: 'dig', text: ['挖到好東西不能叫太大聲。', '被旁邊的人聽到，就換他先拿走了。'], tag: '新' },
    { id: 'afang-dig-07', who: 'afang', cat: 'dig', text: '翻到手指都黑了，回去洗杯子前要先洗手。', tag: '新' },
    { id: 'afang-dig-08', who: 'afang', cat: 'dig', text: '在試聽機前多站一下，才知道放店裡合不合。', need: { at: ['c-listen'] }, tag: '新' },
    { id: 'afang-shelf-01', who: 'afang', cat: 'shelf', text: '這箱的《{album}》，放在店裡應該很搭。', tag: '新' },
    { id: 'afang-shelf-02', who: 'afang', cat: 'shelf', text: '《{album}》我想買回去，早上開店的時候放。', tag: '新' },
    { id: 'afang-shelf-03', who: 'afang', cat: 'shelf', text: '這箱有張{artist}的，我想先拿去試聽看看。', tag: '新' },
    { id: 'afang-shelf-04', who: 'afang', cat: 'shelf', text: '《{album}》的封面好漂亮，好想裱起來掛在店裡。', tag: '新' },
    { id: 'afang-trip-01', who: 'afang', cat: 'trip', text: '你也走{title}的路子？難怪會翻這種箱。', need: { ace: 'pearl' }, tag: '新' },
    { id: 'afang-trip-02', who: 'afang', cat: 'trip', text: '你看起來好累，我口袋裡有糖，分你一顆。', need: { hpHalf: true }, tag: '新' },
    { id: 'afang-trip-03', who: 'afang', cat: 'trip', text: '連贏好幾個了耶，我在旁邊看得手心都是汗。', need: { streakGte: 3 }, tag: '新' },
    { id: 'afang-trip-04', who: 'afang', cat: 'trip', text: '你背包也太滿了吧，跟我店裡的豆子櫃一樣。', need: { bagGte: 8 }, tag: '新' },
    { id: 'afang-trip-05', who: 'afang', cat: 'trip', text: '你是新來的吧？別緊張，這間店又不會跑掉。', need: { firstRun: true }, tag: '新' },
    { id: 'afang-trip-06', who: 'afang', cat: 'trip', text: '你今天走得比上次還遠耶，回去要跟客人講。', need: { newFar: true }, tag: '新' },
    { id: 'afang-close-01', who: 'afang', cat: 'close', text: '有空來店裡坐，咖啡算我的。', tag: '新' },
    { id: 'afang-close-02', who: 'afang', cat: 'close', text: '上次你拿的唱片，我後來也買回店裡放了。', tag: '新' },
    { id: 'afang-close-03', who: 'afang', cat: 'close', text: '哪天你挑一張來店裡放，我想聽聽你的口味。', tag: '新' },
    { id: 'afang-mem-01', who: 'afang', cat: 'mem', text: '你上一趟走到第 {last} 位，我還跟客人說過呢。', tag: '新' },
    { id: 'afang-mem-02', who: 'afang', cat: 'mem', text: '我在點單本背面記著，你最遠到過第 {far} 位。', tag: '新' },
    { id: 'afang-mem-03', who: 'afang', cat: 'mem', text: '上次看你打到第 {last} 位，回店裡拉花都拉歪了。', tag: '新' },
    { id: 'afang-busy-01', who: 'afang', cat: 'busy', text: '我先挑完這幾張，等等再聊。', tag: '新' },
    { id: 'afang-busy-02', who: 'afang', cat: 'busy', text: '等我一下，我在想這張放店裡會不會太吵。', tag: '新' },
    // 老陳
    { id: 'laochen-hello-01', who: 'laochen', cat: 'hello', text: ['這位同學，第一次見面，我姓陳。', '以前教書的，叫我老陳就好。'], tag: '新' },
    { id: 'laochen-again-01', who: 'laochen', cat: 'again', text: '你也來啦，我才剛到，箱子都還沒碰。', tag: '新' },
    { id: 'laochen-again-02', who: 'laochen', cat: 'again', text: '又遇到你了，同學今天精神不錯喔。', tag: '新' },
    { id: 'laochen-again-03', who: 'laochen', cat: 'again', text: '呵呵，我們還真有緣，又碰到了。', tag: '新' },
    { id: 'laochen-again-04', who: 'laochen', cat: 'again', text: '來啦？我今天腰比較不痠，可以多翻幾箱。', tag: '新' },
    { id: 'laochen-again-05', who: 'laochen', cat: 'again', text: '你來得正好，我剛翻到一張找了好久的。', tag: '新' },
    { id: 'laochen-again-06', who: 'laochen', cat: 'again', text: '又見面了。今天我太太准我買兩張。', tag: '新' },
    { id: 'laochen-chat-01', who: 'laochen', cat: 'chat', text: '年輕時買不起，現在買得起了，耳朵也老了。', tag: '新' },
    { id: 'laochen-chat-02', who: 'laochen', cat: 'chat', text: '以前教書，下課鐘一響就想往唱片行跑。', tag: '新' },
    { id: 'laochen-chat-03', who: 'laochen', cat: 'chat', text: '我太太說，家裡的牆快被唱片吃掉了。', tag: '新' },
    { id: 'laochen-chat-04', who: 'laochen', cat: 'chat', text: '晚上泡一壺茶，聽一面就好，不貪心。', tag: '新' },
    { id: 'laochen-chat-05', who: 'laochen', cat: 'chat', text: '老花眼看封底的小字，要拿得好遠才看得到。', tag: '新' },
    { id: 'laochen-chat-06', who: 'laochen', cat: 'chat', text: '以前學生畢業送我一張唱片，到現在還捨不得拆。', tag: '新' },
    { id: 'laochen-chat-07', who: 'laochen', cat: 'chat', text: '有些歌年輕時聽不懂，現在一聽就鼻酸。', tag: '新' },
    { id: 'laochen-chat-08', who: 'laochen', cat: 'chat', text: '退休以後時間多了，就是錢少了，呵呵。', tag: '新' },
    { id: 'laochen-chat-09', who: 'laochen', cat: 'chat', text: '我家那台唱盤跟了我很久，到現在還很勇。', tag: '新' },
    { id: 'laochen-chat-10', who: 'laochen', cat: 'chat', text: '以前守著收音機等那首歌，現在終於買到唱片了。', tag: '新' },
    { id: 'laochen-chat-11', who: 'laochen', cat: 'chat', text: '這箱的弦樂，晚上關了燈聽最有味道。', need: { at: ['c-classical'] }, tag: '新' },
    { id: 'laochen-chat-12', who: 'laochen', cat: 'chat', text: '這箱的和聲一疊上來，我的腳就跟著打拍子。', need: { at: ['c-soul'] }, tag: '新' },
    { id: 'laochen-dig-01', who: 'laochen', cat: 'dig', text: '翻箱子跟釣魚一樣，急不來的。', tag: '新' },
    { id: 'laochen-dig-02', who: 'laochen', cat: 'dig', text: '翻久了腰會痠，翻完一箱就伸個懶腰。', tag: '新' },
    { id: 'laochen-dig-03', who: 'laochen', cat: 'dig', text: '以前想要的唱片，有時翻著翻著就冒出來了。', tag: '新' },
    { id: 'laochen-dig-04', who: 'laochen', cat: 'dig', text: '我口袋裡有張清單，找了好久還劃不掉幾個。', tag: '新' },
    { id: 'laochen-dig-05', who: 'laochen', cat: 'dig', text: '翻到一半眼鏡一直滑下來，推了又推。', tag: '新' },
    { id: 'laochen-dig-06', who: 'laochen', cat: 'dig', text: '每次翻到想要的，都想跟年輕的自己說一聲。', tag: '新' },
    { id: 'laochen-dig-07', who: 'laochen', cat: 'dig', text: '一箱翻完再從頭翻一次，常常第二次才看到。', tag: '新' },
    { id: 'laochen-dig-08', who: 'laochen', cat: 'dig', text: '在試聽機前站一下，腳就捨不得走了。', need: { at: ['c-listen'] }, tag: '新' },
    { id: 'laochen-shelf-01', who: 'laochen', cat: 'shelf', text: '這箱有張《{album}》，我看看清單上有沒有。', tag: '新' },
    { id: 'laochen-shelf-02', who: 'laochen', cat: 'shelf', text: '《{album}》這張，我得回家查查是不是買過了。', tag: '新' },
    { id: 'laochen-shelf-03', who: 'laochen', cat: 'shelf', text: '{artist}的唱片我太太也愛聽，帶一張回去好了。', tag: '新' },
    { id: 'laochen-shelf-04', who: 'laochen', cat: 'shelf', text: '《{album}》先放著，翻完一輪還在就帶走。', tag: '新' },
    { id: 'laochen-trip-01', who: 'laochen', cat: 'trip', text: '說情過啦？我當學生時也補考過，呵呵。', need: { retried: true }, tag: '新' },
    { id: 'laochen-trip-02', who: 'laochen', cat: 'trip', text: '看你有點累，先坐一下，不急。', need: { hpHalf: true }, tag: '新' },
    { id: 'laochen-trip-03', who: 'laochen', cat: 'trip', text: '連贏好幾場，同學手氣正旺啊。', need: { streakGte: 3 }, tag: '新' },
    { id: 'laochen-trip-04', who: 'laochen', cat: 'trip', text: '第 {pos} 位了？我年輕時可沒這種膽量。', need: { posGte: 20 }, tag: '新' },
    { id: 'laochen-trip-05', who: 'laochen', cat: 'trip', text: '接了踢館帖啊？這一輪我陪你一起緊張。', need: { dare: true }, tag: '新' },
    { id: 'laochen-trip-06', who: 'laochen', cat: 'trip', text: '比上一趟走得還遠了，穩穩走，別急。', need: { newFar: true }, tag: '新' },
    { id: 'laochen-close-01', who: 'laochen', cat: 'close', text: '跟你聊天，好像回到以前教書的時候。', tag: '新' },
    { id: 'laochen-close-02', who: 'laochen', cat: 'close', text: '我的清單，你看到哪張就幫我留意一下。', tag: '新' },
    { id: 'laochen-close-03', who: 'laochen', cat: 'close', text: '哪天來我家聽唱片，我太太泡的茶很好喝。', tag: '新' },
    { id: 'laochen-mem-01', who: 'laochen', cat: 'mem', text: '第 {last} 位，是你上一趟停下來的地方吧？這次穩一點。', tag: '新' },
    { id: 'laochen-mem-02', who: 'laochen', cat: 'mem', text: '你最遠走到第 {far} 位吧？老師記性還不錯。', tag: '新' },
    { id: 'laochen-mem-03', who: 'laochen', cat: 'mem', text: '上一趟第 {last} 位，以前我會在考卷上寫：可再加油。', tag: '新' },
    { id: 'laochen-busy-01', who: 'laochen', cat: 'busy', text: '讓我先看完這幾張，老人家手腳慢。', tag: '新' },
    { id: 'laochen-busy-02', who: 'laochen', cat: 'busy', text: '同學稍等，老人家一次只能專心一件事。', tag: '新' },
    // 周姐（行家；知識只有欄位樣板與藝人介紹摘句，寫手不寫事實、引子不帶事實，§6）
    { id: 'zhoujie-hello-01', who: 'zhoujie', cat: 'hello', text: ['新面孔？我跟你們老闆認識很久了。', '叫我周姐，以前我們在同一間店上班。'], tag: '新' },
    { id: 'zhoujie-again-01', who: 'zhoujie', cat: 'again', text: '來啦，今天想聽點什麼？', tag: '新' },
    { id: 'zhoujie-again-02', who: 'zhoujie', cat: 'again', text: '又是你。你們老闆最近有沒有偷懶？', tag: '新' },
    { id: 'zhoujie-again-03', who: 'zhoujie', cat: 'again', text: '我剛跟老闆喝完茶，換你陪我翻。', tag: '新' },
    { id: 'zhoujie-again-04', who: 'zhoujie', cat: 'again', text: '唷，你也在。這幾箱我先幫你看過一輪了。', tag: '新' },
    { id: 'zhoujie-again-05', who: 'zhoujie', cat: 'again', text: '來得正好，我剛好想找個人說說話。', tag: '新' },
    { id: 'zhoujie-again-06', who: 'zhoujie', cat: 'again', text: '嗨，今天手氣如何？我先說，我的不錯。', tag: '新' },
    { id: 'zhoujie-chat-01', who: 'zhoujie', cat: 'chat', text: '年輕人，翻慢一點，好盤會等你。', tag: '新' },
    { id: 'zhoujie-chat-02', who: 'zhoujie', cat: 'chat', text: '以前顧櫃檯，客人哼兩句我就知道要哪張。', tag: '新' },
    { id: 'zhoujie-chat-03', who: 'zhoujie', cat: 'chat', text: '你們老闆年輕時，比你還會殺價。', tag: '新' },
    { id: 'zhoujie-chat-04', who: 'zhoujie', cat: 'chat', text: '顧店那幾年，最怕客人說隨便推薦一張。', tag: '新' },
    { id: 'zhoujie-chat-05', who: 'zhoujie', cat: 'chat', text: '唱片行好玩的地方，是每天都有人帶故事進來。', tag: '新' },
    { id: 'zhoujie-chat-06', who: 'zhoujie', cat: 'chat', text: '現在不顧店了，換我當客人，輕鬆多了。', tag: '新' },
    { id: 'zhoujie-chat-07', who: 'zhoujie', cat: 'chat', text: '看到有人整隻手按在封面上，我還是會皺眉。', tag: '新' },
    { id: 'zhoujie-chat-08', who: 'zhoujie', cat: 'chat', text: '我推過的唱片，有人回來罵，也有人回來道謝。', tag: '新' },
    { id: 'zhoujie-trip-01', who: 'zhoujie', cat: 'trip', text: '今天打得不錯，看得出來有在聽。', need: { streakGte: 3 }, tag: '新' },
    { id: 'zhoujie-trip-02', who: 'zhoujie', cat: 'trip', text: '走{title}的啊？我年輕時也愛跟人唱反調。', need: { ace: 'heresy' }, tag: '新' },
    { id: 'zhoujie-trip-03', who: 'zhoujie', cat: 'trip', text: '輸一場不算什麼，我顧店時也常被客人考倒。', need: { retried: true }, tag: '新' },
    { id: 'zhoujie-close-01', who: 'zhoujie', cat: 'close', text: '跟你聊天，比跟你們老闆聊有意思。', tag: '新' },
    { id: 'zhoujie-close-02', who: 'zhoujie', cat: 'close', text: '下次有好東西進來，我叫老闆先留給你看。', tag: '新' },
    { id: 'zhoujie-close-03', who: 'zhoujie', cat: 'close', text: '你這樣翻下去，哪天換你來教我。', tag: '新' },
    { id: 'zhoujie-mem-01', who: 'zhoujie', cat: 'mem', text: '上一趟你走到第 {last} 位，老闆跟我說了。', tag: '新' },
    { id: 'zhoujie-mem-02', who: 'zhoujie', cat: 'mem', text: '最遠到過第 {far} 位？那我得重新看你一眼。', tag: '新' },
    { id: 'zhoujie-mem-03', who: 'zhoujie', cat: 'mem', text: '上次停在第 {last} 位，這次別急，一位一位來。', tag: '新' },
    { id: 'zhoujie-busy-01', who: 'zhoujie', cat: 'busy', text: '這箱我還沒看完，你先去翻別的。', need: { at: ['c-rock', 'c-soul', 'c-citypop', 'c-world', 'c-elec', 'c-hiphop', 'c-classical', 'c-folk'] }, tag: '新' },
    { id: 'zhoujie-busy-02', who: 'zhoujie', cat: 'busy', text: '等一下，這張我得看仔細。', tag: '新' },
    { id: 'zhoujie-loreIn-01', who: 'zhoujie', cat: 'loreIn', text: '{artist}啊，我記得介紹上寫：', tag: '新' },
    { id: 'zhoujie-loreIn-02', who: 'zhoujie', cat: 'loreIn', text: '說到{artist}，介紹裡有一句我很喜歡：', tag: '新' },
    { id: 'zhoujie-loreIn-03', who: 'zhoujie', cat: 'loreIn', text: '{artist}啊，我照介紹念給你聽：', tag: '新' },
    { id: 'zhoujie-loreIn-04', who: 'zhoujie', cat: 'loreIn', text: '我不亂講，介紹上是這樣寫{artist}的：', tag: '新' },
    { id: 'zhoujie-loreIn-05', who: 'zhoujie', cat: 'loreIn', text: '這張是{artist}的。介紹上有一段：', tag: '新' },
    { id: 'zhoujie-loreIn-06', who: 'zhoujie', cat: 'loreIn', text: '{artist}的事我不憑印象講，照介紹來：', tag: '新' },
    { id: 'zhoujie-loreIn-07', who: 'zhoujie', cat: 'loreIn', text: '{artist}？等我想想，介紹上寫過：', tag: '新' },
    { id: 'zhoujie-loreIn-08', who: 'zhoujie', cat: 'loreIn', text: '跟你講個{artist}的事，介紹上看來的：', tag: '新' },
    { id: 'zhoujie-loreIn-09', who: 'zhoujie', cat: 'loreIn', text: '《{album}》是{artist}的，介紹裡提到：', tag: '新' },
    { id: 'zhoujie-loreIn-10', who: 'zhoujie', cat: 'loreIn', text: '{artist}這名字你記一下，介紹上說：', tag: '新' },
    { id: 'zhoujie-loreOut-01', who: 'zhoujie', cat: 'loreOut', text: '想知道更多，點封面看唱片資訊。', tag: '新' },
    { id: 'zhoujie-loreOut-02', who: 'zhoujie', cat: 'loreOut', text: '我就記得這些，其他的你自己聽。', tag: '新' },
    { id: 'zhoujie-loreOut-03', who: 'zhoujie', cat: 'loreOut', text: '好了，講太多就不好玩了，自己去聽吧。', tag: '新' },
    { id: 'zhoujie-loreOut-04', who: 'zhoujie', cat: 'loreOut', text: '聽完再來跟我說，你覺得怎樣。', tag: '新' },
    { id: 'zhoujie-fact-01', who: 'zhoujie', cat: 'fact', text: '《{album}》是{year}年發行的。', tag: '新' },
    { id: 'zhoujie-fact-02', who: 'zhoujie', cat: 'fact', text: '{artist}這張是{decade}年代發行的。', tag: '新' },
    { id: 'zhoujie-fact-03', who: 'zhoujie', cat: 'fact', text: '{artist}這張曲風標{genre}，不過你自己聽了算。', tag: '新' },
    { id: 'zhoujie-fact-04', who: 'zhoujie', cat: 'fact', text: '這張是{region}的唱片，翻到我都會多看一眼。', tag: '新' },
    { id: 'zhoujie-fact-05', who: 'zhoujie', cat: 'fact', text: '我看這張標{tune}，挑對心情再放。', tag: '新' },
    { id: 'zhoujie-fact-06', who: 'zhoujie', cat: 'fact', text: '照店裡的分法，《{album}》偏{axis}。', tag: '新' },
    { id: 'zhoujie-fact-07', who: 'zhoujie', cat: 'fact', text: '{artist}這張，知道的人不多。', need: { o: 4 }, tag: '新' },
    { id: 'zhoujie-fact-08', who: 'zhoujie', cat: 'fact', text: '《{album}》是少人知道的那種，遇到就是緣分。', need: { o: 4 }, tag: '新' },
    { id: 'zhoujie-fact-09', who: 'zhoujie', cat: 'fact', text: '{artist}這張不少人知道，翻到不稀奇。', need: { o: '<=2' }, tag: '新' },
    { id: 'zhoujie-fact-10', who: 'zhoujie', cat: 'fact', text: '《{album}》入耳有點門檻，要慢慢聽。', need: { h: 4 }, tag: '新' },
    { id: 'zhoujie-fact-11', who: 'zhoujie', cat: 'fact', text: '{artist}這張不好入耳，多給它幾次機會。', need: { h: 4 }, tag: '新' },
    { id: 'zhoujie-fact-12', who: 'zhoujie', cat: 'fact', text: '《{album}》很好入耳，什麼時候放都行。', need: { h: '<=2' }, tag: '新' },
    { id: 'zhoujie-fact-13', who: 'zhoujie', cat: 'fact', text: '{artist}這張，在它那一圈算經典。', need: { c: 4 }, tag: '新' },
    { id: 'zhoujie-fact-14', who: 'zhoujie', cat: 'fact', text: '想認識{artist}，先從《{album}》這種經典聽起。', need: { c: 4 }, tag: '新' },
    { id: 'zhoujie-fact-15', who: 'zhoujie', cat: 'fact', text: '《{album}》又少人知道又不好入耳，敢聽算你有種。', need: { o: 4, h: 4 }, tag: '新' },
    { id: 'zhoujie-fact-16', who: 'zhoujie', cat: 'fact', text: '唱片就在{bin}那箱，自己去聽聽。', need: { onShelf: true }, tag: '新' },
    { id: 'zhoujie-fact-17', who: 'zhoujie', cat: 'fact', text: '《{album}》就插在{bin}那箱，被買走就沒了。', need: { onShelf: true }, tag: '新' },
    { id: 'zhoujie-fact-18', who: 'zhoujie', cat: 'fact', text: '《{album}》還在{bin}那箱，想聽就去翻。', need: { onShelf: true }, tag: '新' },
    { id: 'zhoujie-fact-19', who: 'zhoujie', cat: 'fact', text: '{artist}這張就在{bin}那箱，點封面就能試聽。', need: { onShelf: true }, tag: '新' },
    { id: 'zhoujie-fact-20', who: 'zhoujie', cat: 'fact', text: '算算日子，{artist}出這張是{year}年的事。', tag: '新' },
    { id: 'zhoujie-loreOut-05', who: 'zhoujie', cat: 'loreOut', text: '其他的你自己去翻，比我講的有趣。', tag: '新' },
    { id: 'zhoujie-loreOut-06', who: 'zhoujie', cat: 'loreOut', text: '差不多就這樣，剩下的交給你的耳朵。', tag: '新' },
    { id: 'zhoujie-loreOut-07', who: 'zhoujie', cat: 'loreOut', text: '記不住沒關係，點封面都查得到。', tag: '新' },
    { id: 'zhoujie-loreOut-08', who: 'zhoujie', cat: 'loreOut', text: '我就講到這，喜不喜歡你自己決定。', tag: '新' },
    // 路人（共用一個環；每次來只講一句：隨口 01–12、找唱片 13–22、對店 23–30）
    { id: 'passer-chat-01', who: 'passer', cat: 'chat', text: '本來只是進來躲雨的。', tag: '新' },
    { id: 'passer-chat-02', who: 'passer', cat: 'chat', text: '這裡好安靜，跟外面像兩個世界。', tag: '新' },
    { id: 'passer-chat-03', who: 'passer', cat: 'chat', text: '我只是看看，不用招呼我。', tag: '新' },
    { id: 'passer-chat-04', who: 'passer', cat: 'chat', text: '原來現在還有人在買黑膠。', tag: '新' },
    { id: 'passer-chat-05', who: 'passer', cat: 'chat', text: '這裡的味道好像我小時候的家。', tag: '新' },
    { id: 'passer-chat-06', who: 'passer', cat: 'chat', text: '逛累了，進來休息一下。', tag: '新' },
    { id: 'passer-chat-07', who: 'passer', cat: 'chat', text: '封面都好漂亮，可以拿起來看嗎？', tag: '新' },
    { id: 'passer-chat-08', who: 'passer', cat: 'chat', text: '等人等太久，乾脆進來逛逛。', tag: '新' },
    { id: 'passer-chat-09', who: 'passer', cat: 'chat', text: '我看不太懂，但覺得很厲害。', tag: '新' },
    { id: 'passer-chat-10', who: 'passer', cat: 'chat', text: '下雨天逛唱片行，好有感覺。', tag: '新' },
    { id: 'passer-chat-11', who: 'passer', cat: 'chat', text: '我家也有一台唱盤，好久沒開了。', tag: '新' },
    { id: 'passer-chat-12', who: 'passer', cat: 'chat', text: '下次帶朋友來，他一定會瘋掉。', tag: '新' },
    { id: 'passer-chat-13', who: 'passer', cat: 'chat', text: '幫朋友找一張，名字忘了。', tag: '新' },
    { id: 'passer-chat-14', who: 'passer', cat: 'chat', text: '有沒有適合送人的？我不太懂。', tag: '新' },
    { id: 'passer-chat-15', who: 'passer', cat: 'chat', text: '我在找小時候家裡常放的唱片。', tag: '新' },
    { id: 'passer-chat-16', who: 'passer', cat: 'chat', text: '想找一張下雨天聽的。', tag: '新' },
    { id: 'passer-chat-17', who: 'passer', cat: 'chat', text: '有首歌我只會哼，不知道叫什麼。', tag: '新' },
    { id: 'passer-chat-18', who: 'passer', cat: 'chat', text: '想找一張讀書時可以放的。', tag: '新' },
    { id: 'passer-chat-19', who: 'passer', cat: 'chat', text: '我要找封面是藍色的，就這樣。', tag: '新' },
    { id: 'passer-chat-20', who: 'passer', cat: 'chat', text: '聽說這裡挖得到別的地方沒有的。', tag: '新' },
    { id: 'passer-chat-21', who: 'passer', cat: 'chat', text: '想找一張送爸爸當生日禮物。', tag: '新' },
    { id: 'passer-chat-22', who: 'passer', cat: 'chat', text: '請問這種要從哪一箱開始翻？', tag: '新' },
    { id: 'passer-chat-23', who: 'passer', cat: 'chat', text: '這間店好難找，繞了兩圈。', tag: '新' },
    { id: 'passer-chat-24', who: 'passer', cat: 'chat', text: '那隻貓是店貓嗎？好可愛。', tag: '新' },
    { id: 'passer-chat-25', who: 'passer', cat: 'chat', text: '這裡的老闆好像不太講話。', tag: '新' },
    { id: 'passer-chat-26', who: 'passer', cat: 'chat', text: '店好小，東西好多。', tag: '新' },
    { id: 'passer-chat-27', who: 'passer', cat: 'chat', text: '這門好重，我還以為沒開。', tag: '新' },
    { id: 'passer-chat-28', who: 'passer', cat: 'chat', text: '在這裡講話都會不自覺小聲。', tag: '新' },
    { id: 'passer-chat-29', who: 'passer', cat: 'chat', text: '我經過好幾次，今天終於進來了。', tag: '新' },
    { id: 'passer-chat-30', who: 'passer', cat: 'chat', text: '這邊的箱子是照什麼排的啊？', need: { at: ['c-rock', 'c-soul', 'c-citypop', 'c-world', 'c-elec', 'c-hiphop', 'c-classical', 'c-folk'] }, tag: '新' },
    // 切磋（第二階段；棒 3d 寫 lines/C.json，主線 11-21 逐句審過、改 5 處）：每位 嗆 encDare 3、接了 encYes 1、改天 encNo 2、沒理他 encLapse 1、
    //   他輸了 encLose 2（至少一句接「唱片你挑」）、他贏了 encWin 2、作廢 encVoid 1；trip 的 encWon／encLost 五位各 1＋1、周姐只有 encWon 1。
    //   全部單泡（對決畫面的 line／intro／lose／win 是單一字串）；enc* 不在 chatPick 權重表，只由導演硬指定 ctx.cat；trip 那兩類寫成中性（不分跟誰打）。
    // 切磋・小魚
    { id: 'xiaoyu-encDare-01', who: 'xiaoyu', cat: 'encDare', text: '那個，可以跟你切磋一盤嗎？我想練習！', tag: '新' },
    { id: 'xiaoyu-encDare-02', who: 'xiaoyu', cat: 'encDare', text: '學長說要找厲害的人練，所以我來找你了！', tag: '新' },
    { id: 'xiaoyu-encDare-03', who: 'xiaoyu', cat: 'encDare', text: '我會緊張，可是我真的很想跟你打打看！', tag: '新' },
    { id: 'xiaoyu-encYes-01', who: 'xiaoyu', cat: 'encYes', text: '真的可以嗎！等我一下，我先深呼吸。', tag: '新' },
    { id: 'xiaoyu-encNo-01', who: 'xiaoyu', cat: 'encNo', text: '好喔，那我先去翻箱，你忙完再找我！', tag: '新' },
    { id: 'xiaoyu-encNo-02', who: 'xiaoyu', cat: 'encNo', text: '沒關係啦，其實我也還沒準備好，哈哈。', tag: '新' },
    { id: 'xiaoyu-encLapse-01', who: 'xiaoyu', cat: 'encLapse', text: '你好像在忙耶，那我不吵你了喔。', tag: '新' },
    { id: 'xiaoyu-encLose-01', who: 'xiaoyu', cat: 'encLose', text: '嗚嗚，我輸了啦！挑一張帶走，要好好聽喔。', tag: '新' },
    { id: 'xiaoyu-encLose-02', who: 'xiaoyu', cat: 'encLose', text: '你出得好快，我腦袋完全跟不上耶。', tag: '新' },
    { id: 'xiaoyu-encWin-01', who: 'xiaoyu', cat: 'encWin', text: '我贏了？真的假的，我要跟室友講！', tag: '新' },
    { id: 'xiaoyu-encWin-02', who: 'xiaoyu', cat: 'encWin', text: '原來我也可以贏，你該不會是故意的吧？', tag: '新' },
    { id: 'xiaoyu-encVoid-01', who: 'xiaoyu', cat: 'encVoid', text: '欸，我們剛剛是不是沒打完？那就不算囉！', tag: '新' },
    { id: 'xiaoyu-trip-07', who: 'xiaoyu', cat: 'trip', text: '你切磋贏了耶！出唱片的訣竅可以教我嗎？', need: { encWon: true }, tag: '新' },
    { id: 'xiaoyu-trip-08', who: 'xiaoyu', cat: 'trip', text: '我切磋也常常輸啦，輸久就習慣了。', need: { encLost: true }, tag: '新' },
    // 切磋・阿凱
    { id: 'akai-encDare-01', who: 'akai', cat: 'encDare', text: '欸，看你打好久了，跟我來一盤？', tag: '新' },
    { id: 'akai-encDare-02', who: 'akai', cat: 'encDare', text: '主管念了我一整天，陪我打一盤消消氣。', tag: '新' },
    { id: 'akai-encDare-03', who: 'akai', cat: 'encDare', text: '先說好，我不是想跟你打，是剛好有空。', tag: '新' },
    { id: 'akai-encYes-01', who: 'akai', cat: 'encYes', text: '好，等等輸了不准說我欺負你。', tag: '新' },
    { id: 'akai-encNo-01', who: 'akai', cat: 'encNo', text: '隨便，我本來就要回家了。', tag: '新' },
    { id: 'akai-encNo-02', who: 'akai', cat: 'encNo', text: '改天喔？好啦，反正我天天都順路。', tag: '新' },
    { id: 'akai-encLapse-01', who: 'akai', cat: 'encLapse', text: '不理我？算了，我又不是很想打。', tag: '新' },
    { id: 'akai-encLose-01', who: 'akai', cat: 'encLose', text: '好啦，算你狠，我的唱片隨你挑。', own: true, tag: '新' },
    { id: 'akai-encLose-03', who: 'akai', cat: 'encLose', text: '好啦，算你狠，挑一張喜歡的帶走。', tag: '新' },
    { id: 'akai-encLose-02', who: 'akai', cat: 'encLose', text: '今天加班太累，不然才不會輸你。', tag: '新' },
    { id: 'akai-encWin-01', who: 'akai', cat: 'encWin', text: '贏了。你出太急了，跟我主管一樣。', tag: '新' },
    { id: 'akai-encWin-02', who: 'akai', cat: 'encWin', text: '不要太在意，我只是運氣比較好。……大概。', tag: '新' },
    { id: 'akai-encVoid-01', who: 'akai', cat: 'encVoid', text: '剛剛那盤不算，我還沒認真。', tag: '新' },
    { id: 'akai-trip-07', who: 'akai', cat: 'trip', text: '贏一盤切磋而已，不要太得意喔。', need: { encWon: true }, tag: '新' },
    { id: 'akai-trip-08', who: 'akai', cat: 'trip', text: '切磋輸了喔？……我沒有在笑。', need: { encLost: true }, tag: '新' },
    // 切磋・大頭
    { id: 'datou-encDare-01', who: 'datou', cat: 'encDare', text: '你的盤我看一眼就知道路數，來一盤？', tag: '新' },
    { id: 'datou-encDare-02', who: 'datou', cat: 'encDare', text: '欸欸，來比一下誰帶的歌比較會炸場！', tag: '新' },
    { id: 'datou-encDare-03', who: 'datou', cat: 'encDare', text: '等等要去試音，先跟你暖個手啦！', tag: '新' },
    { id: 'datou-encYes-01', who: 'datou', cat: 'encYes', text: '讚啦！開打開打，速戰速決！', tag: '新' },
    { id: 'datou-encNo-01', who: 'datou', cat: 'encNo', text: '齁，好啦，下次一定要陪我喔！', tag: '新' },
    { id: 'datou-encNo-02', who: 'datou', cat: 'encNo', text: '沒差沒差，我先去挖下一首要接的。', tag: '新' },
    { id: 'datou-encLapse-01', who: 'datou', cat: 'encLapse', text: '欸你在恍神喔？好啦，我等等再來堵你！', tag: '新' },
    { id: 'datou-encLose-01', who: 'datou', cat: 'encLose', text: '輸了輸了！我的歌你拿去，算我繳學費啦。', own: true, tag: '新' },
    { id: 'datou-encLose-03', who: 'datou', cat: 'encLose', text: '輸了輸了！挑一張拿去，算我繳學費啦。', tag: '新' },
    { id: 'datou-encLose-02', who: 'datou', cat: 'encLose', text: '你這幾張超會接，我要偷偷抄進歌單！', tag: '新' },
    { id: 'datou-encWin-01', who: 'datou', cat: 'encWin', text: '嘿嘿，這盤我手感超順，像接歌接到對的拍子。', tag: '新' },
    { id: 'datou-encWin-02', who: 'datou', cat: 'encWin', text: '贏啦！我要把這盤記進手機，週末拿來炫耀。', tag: '新' },
    { id: 'datou-encVoid-01', who: 'datou', cat: 'encVoid', text: '那盤打到一半斷掉，像唱針跳掉，不算不算！', tag: '新' },
    { id: 'datou-trip-07', who: 'datou', cat: 'trip', text: '欸你切磋贏了齁！下次再跟我比，不准跑！', need: { encWon: true }, tag: '新' },
    { id: 'datou-trip-08', who: 'datou', cat: 'trip', text: '沒差啦，我放歌也常接錯，切磋輸一盤算什麼。', need: { encLost: true }, tag: '新' },
    // 切磋・阿芳
    { id: 'afang-encDare-01', who: 'afang', cat: 'encDare', text: '工讀生在顧店，我有一點空，陪我來一盤？', tag: '新' },
    { id: 'afang-encDare-02', who: 'afang', cat: 'encDare', text: '我帶了幾張店裡常放的，想跟你比比看。', tag: '新' },
    { id: 'afang-encDare-03', who: 'afang', cat: 'encDare', text: '我沖咖啡的手很穩，放唱片應該也不會太差。', tag: '新' },
    { id: 'afang-encYes-01', who: 'afang', cat: 'encYes', text: '好呀，我們慢慢來，不用急。', tag: '新' },
    { id: 'afang-encNo-01', who: 'afang', cat: 'encNo', text: '好，不勉強，我去挑幾張下午要放的。', tag: '新' },
    { id: 'afang-encNo-02', who: 'afang', cat: 'encNo', text: '沒事，我也該回去看工讀生了。', out: true, tag: '新' },
    { id: 'afang-encLapse-01', who: 'afang', cat: 'encLapse', text: '看你忙著，我就不打擾了，改天吧。', tag: '新' },
    { id: 'afang-encLose-01', who: 'afang', cat: 'encLose', text: '這幾張陪我好多個下午，你挑一張帶走吧。', own: true, tag: '新' },
    { id: 'afang-encLose-03', who: 'afang', cat: 'encLose', text: '被你贏了呢，挑一張喜歡的帶回去吧。', tag: '新' },
    { id: 'afang-encLose-02', who: 'afang', cat: 'encLose', text: '被你打得心服口服，回去要多練練了。', tag: '新' },
    { id: 'afang-encWin-01', who: 'afang', cat: 'encWin', text: '哎呀，贏了，可能是今天咖啡喝得剛好。', tag: '新' },
    { id: 'afang-encWin-02', who: 'afang', cat: 'encWin', text: '別難過，我也是被客人一路磨出來的。', tag: '新' },
    { id: 'afang-encVoid-01', who: 'afang', cat: 'encVoid', text: '被打斷了呢，就當沒開始過，改天再約。', tag: '新' },
    { id: 'afang-trip-07', who: 'afang', cat: 'trip', text: '看你心情很好，切磋贏了吧？該喝杯咖啡慶祝。', need: { encWon: true }, tag: '新' },
    { id: 'afang-trip-08', who: 'afang', cat: 'trip', text: '輸了切磋別放心上，喝杯熱的就好了。', need: { encLost: true }, tag: '新' },
    // 切磋・老陳
    { id: 'laochen-encDare-01', who: 'laochen', cat: 'encDare', text: '同學，陪老人家來一盤如何？點到為止。', tag: '新' },
    { id: 'laochen-encDare-02', who: 'laochen', cat: 'encDare', text: '老師也想放鬆一下，賞個臉來一盤？', tag: '新' },
    { id: 'laochen-encDare-03', who: 'laochen', cat: 'encDare', text: '這幾張都跟了我很久，讓你見識見識。', tag: '新' },
    { id: 'laochen-encYes-01', who: 'laochen', cat: 'encYes', text: '那就請指教了，輸贏都要笑著收場。', tag: '新' },
    { id: 'laochen-encNo-01', who: 'laochen', cat: 'encNo', text: '不急不急，改天有空再陪我。', tag: '新' },
    { id: 'laochen-encNo-02', who: 'laochen', cat: 'encNo', text: '也好，同學先顧正事要緊。', tag: '新' },
    { id: 'laochen-encLapse-01', who: 'laochen', cat: 'encLapse', text: '同學想事情想得出神了，老人家先告退。', out: true, tag: '新' },
    { id: 'laochen-encLose-01', who: 'laochen', cat: 'encLose', text: '後生可畏，喜歡哪張就挑去吧。', tag: '新' },
    { id: 'laochen-encLose-02', who: 'laochen', cat: 'encLose', text: '這一盤打得漂亮，老人家佩服。', tag: '新' },
    { id: 'laochen-encWin-01', who: 'laochen', cat: 'encWin', text: '承讓承讓，改天再來討教。', tag: '新' },
    { id: 'laochen-encWin-02', who: 'laochen', cat: 'encWin', text: '這盤先記著，回去複習一遍，下次會更好。', tag: '新' },
    { id: 'laochen-encVoid-01', who: 'laochen', cat: 'encVoid', text: '沒考完的不打分數，那盤下次再來。', tag: '新' },
    { id: 'laochen-trip-07', who: 'laochen', cat: 'trip', text: '勝不驕，切磋贏了，下一盤更要穩。', need: { encWon: true }, tag: '新' },
    { id: 'laochen-trip-08', who: 'laochen', cat: 'trip', text: '就當是課後練習，切磋輸了不要緊。', need: { encLost: true }, tag: '新' },
    // 切磋・周姐
    { id: 'zhoujie-encDare-01', who: 'zhoujie', cat: 'encDare', text: '年輕人，陪我玩一盤，我想看看你怎麼出。', tag: '新' },
    { id: 'zhoujie-encDare-02', who: 'zhoujie', cat: 'encDare', text: '以前在櫃檯後面只能看人打，今天換我下場。', tag: '新' },
    { id: 'zhoujie-encDare-03', who: 'zhoujie', cat: 'encDare', text: '我出手不會客氣，你也別跟我客氣。', tag: '新' },
    { id: 'zhoujie-encYes-01', who: 'zhoujie', cat: 'encYes', text: '唷，爽快。那就認真來，別讓我失望。', tag: '新' },
    { id: 'zhoujie-encNo-01', who: 'zhoujie', cat: 'encNo', text: '行，等你準備好再來找我。', tag: '新' },
    { id: 'zhoujie-encNo-02', who: 'zhoujie', cat: 'encNo', text: '不打啊？那我再挑兩張就走。', tag: '新' },
    { id: 'zhoujie-encLapse-01', who: 'zhoujie', cat: 'encLapse', text: '想這麼久啊？我先去翻，你慢慢想。', tag: '新' },
    { id: 'zhoujie-encLose-01', who: 'zhoujie', cat: 'encLose', text: '好，這盤我服氣，唱片你挑。', tag: '新' },
    { id: 'zhoujie-encLose-02', who: 'zhoujie', cat: 'encLose', text: '出得很穩，比我當年顧店時還強。', tag: '新' },
    { id: 'zhoujie-encWin-01', who: 'zhoujie', cat: 'encWin', text: '還早呢，再多翻幾年箱子吧。', tag: '新' },
    { id: 'zhoujie-encWin-02', who: 'zhoujie', cat: 'encWin', text: '別灰心，你這幾手已經比很多客人強了。', tag: '新' },
    { id: 'zhoujie-encVoid-01', who: 'zhoujie', cat: 'encVoid', text: '中途斷掉的不算數，改天再陪你好好打。', tag: '新' },
    { id: 'zhoujie-trip-04', who: 'zhoujie', cat: 'trip', text: '切磋贏了？別急著高興，好對手還在後頭。', need: { encWon: true }, tag: '新' }
  ];
  C.ownerChat = [
    // 閒聊（沒有 need）
    { id: 'owner-chat-01', who: 'owner', cat: 'chat', text: '唱片放久了會有自己的脾氣，跟人一樣。', tag: '新' },
    { id: 'owner-chat-02', who: 'owner', cat: 'chat', text: '貓不給摸，你不用試了。', tag: '新' },
    { id: 'owner-chat-03', who: 'owner', cat: 'chat', text: '生意好不好，看貓睡在哪裡就知道。', tag: '新' },
    { id: 'owner-chat-04', who: 'owner', cat: 'chat', text: '封套舊沒關係，裡面乾淨就好。', tag: '新' },
    { id: 'owner-chat-05', who: 'owner', cat: 'chat', text: '我年輕時也是這樣，一箱一箱翻到腰痛。', tag: '新' },
    { id: 'owner-chat-06', who: 'owner', cat: 'chat', text: '茶在那邊，自己倒。', tag: '新' },
    { id: 'owner-chat-07', who: 'owner', cat: 'chat', text: '那台收音機壞過三次，都是我自己修的。', tag: '新' },
    { id: 'owner-chat-08', who: 'owner', cat: 'chat', text: '有人一進門就知道要什麼，有人翻一下午，都好。', tag: '新' },
    { id: 'owner-chat-09', who: 'owner', cat: 'chat', text: '唱片賣出去那一刻，我都會多看它一眼。', tag: '新' },
    { id: 'owner-chat-10', who: 'owner', cat: 'chat', text: '開店這些年，最常聽到的一句是「我只是看看」。', tag: '新' },
    { id: 'owner-chat-11', who: 'owner', cat: 'chat', text: '下雨天放唱片，聲音好像特別近。', tag: '新' },
    { id: 'owner-chat-12', who: 'owner', cat: 'chat', text: '店裡的歌我隨便放，聽到喜歡的再來問我。', tag: '新' },
    // 店裡的事（會講到熟客：need.met＝見過那位才講）
    { id: 'owner-chat-13', who: 'owner', cat: 'chat', text: '小魚第一次來，連唱針都不敢放。', need: { met: 'xiaoyu' }, tag: '新' },
    { id: 'owner-chat-14', who: 'owner', cat: 'chat', text: '小魚每次結帳都先數零錢，數很久。', need: { met: 'xiaoyu' }, tag: '新' },
    { id: 'owner-chat-15', who: 'owner', cat: 'chat', text: '阿凱嘴巴說隨便看看，每次都買最多。', need: { met: 'akai' }, tag: '新' },
    { id: 'owner-chat-16', who: 'owner', cat: 'chat', text: '阿凱說他只是順路，可是他家在反方向。', need: { met: 'akai' }, tag: '新' },
    { id: 'owner-chat-17', who: 'owner', cat: 'chat', text: '大頭在這裡練過接歌，被我趕出去。', need: { met: 'datou' }, tag: '新' },
    { id: 'owner-chat-18', who: 'owner', cat: 'chat', text: '大頭講話很快，你聽不懂就點頭，他不會發現。', need: { met: 'datou' }, tag: '新' },
    { id: 'owner-chat-19', who: 'owner', cat: 'chat', text: '阿芳店裡放的歌，一半是從這裡帶走的。', need: { met: 'afang' }, tag: '新' },
    { id: 'owner-chat-20', who: 'owner', cat: 'chat', text: '老陳以前是老師，問他問題要有心理準備。', need: { met: 'laochen' }, tag: '新' },
    { id: 'owner-chat-21', who: 'owner', cat: 'chat', text: '周姐以前跟我在別間店一起顧櫃檯。', need: { met: 'zhoujie' }, tag: '新' },
    { id: 'owner-chat-22', who: 'owner', cat: 'chat', text: '周姐的耳朵比我還利，我進貨都會先問她。', need: { met: 'zhoujie' }, tag: '新' },
    // 看你這一趟
    { id: 'owner-trip-01', who: 'owner', cat: 'trip', text: '撐著點，先喝口茶再上。', need: { hpHalf: true }, tag: '新' },
    { id: 'owner-trip-02', who: 'owner', cat: 'trip', text: '連贏了啊。別笑太開，客人會記仇。', need: { streakGte: 3 }, tag: '新' },
    { id: 'owner-trip-03', who: 'owner', cat: 'trip', text: '那次說情算你的，下次自己撐住。', need: { retried: true }, tag: '新' },
    { id: 'owner-trip-04', who: 'owner', cat: 'trip', text: '接了踢館帖，就打到底。', need: { dare: true }, tag: '新' },
    { id: 'owner-trip-05', who: 'owner', cat: 'trip', text: '第一趟，輸贏都是學費。', need: { firstRun: true }, tag: '新' },
    { id: 'owner-trip-06', who: 'owner', cat: 'trip', text: '走這麼遠了？我都快不認得你了。', need: { newFar: true }, tag: '新' },
    { id: 'owner-trip-07', who: 'owner', cat: 'trip', text: '背包那麼重，肩膀別壓壞了。', need: { bagGte: 12 }, tag: '新' },
    { id: 'owner-trip-08', who: 'owner', cat: 'trip', text: '第 {pos} 位了，你比我年輕時能撐。', need: { posGte: 15 }, tag: '新' }
  ];

  // 卡片空格怎麼填（周姐的 fact／loreIn、熟客的 shelf；§6.2；棒 3b 逐個對過卡片資料，2026-11-18）。
  //   導演（棒 4）照這張表組 chatPick 的 ctx.card.vars（shelf 的 {album}{artist} 放 ctx.vars）：**填不出來一律給 null**，crowd-core usable() 會把
  //   用到那個空格的句子判掉；不准拿預設字補（「某年」「其他地區」「這一類」都不行）。check-content LD3 驗這張表跟卡池、主站 genre-tree.json 對得上。
  //   {artist} ← card.artist（5,045 張都有）　{album} ← card.album（都有）
  //   {year}   ← card.year（專輯發行年，主站 seed、release-years 校對過）；**year < minYear → null**：卡池 12 張 1950 年以前的多半是錄音年或作曲年
  //              （Erik Satie《Vexations》1893＝作曲年，說成「1893年發行」就是編造；周姐牌組就有這張）
  //   {decade} ← floor(year/10)×10（year 是 null 它就是 null）
  //   {genre}  ← genre[card.genres[0]]（十類都有中文＝主站 genre-tree.json 頂層的 zh）
  //   {bin}    ← C.bins[那張現在在的箱].label（箱子名牌，店裡看得到的字）；**那張真的在 run.shop.bins 裡才填**（同時 card.onShelf＝true），不然 null
  //   {region} ← region[card.region]（只有 tw／jp／zh；xx＝其他地區 → null，4,454 張）
  //   {tune}   ← C.tunes.names[card.tune]（八格都有）
  //   {axis}   ← axis[那一軸]：三軸 ≥ axisMin 而且嚴格高過另外兩軸的那一軸（經典 5、冷門 4 → 經典）；並列（經典 4、冷門 4）或都 < axisMin → null
  //              （「偏{axis}」不能只說一半；717 張並列、889 張都 <4）
  //   填完超過 maxFilled 字的樣板換一句（都超過就改閒聊），§5.4。
  C.crowdFact = {
    minYear: 1950,
    genre: { rock: '搖滾', jazz: '爵士', electronic: '電子', soul: '靈魂放克', hiphop: '嘻哈 R&B', classical: '古典', folk: '民謠', pop: '流行', world: '世界', blues: '藍調' },
    region: { tw: '台灣', jp: '日本', zh: '華語' },
    axis: { c: '經典', o: '冷門', h: '硬蕊' }, axisMin: 4,
    maxFilled: 40
  };
  // v6 第 4 段 熟客講唱片冷知識（店主 11-28 第 4 條；設計 scratchpad v6/s4/design.md A 節）：開關與數字（規則層先放；ui.js／crowd-core.js／trivia.json 由冷知識那幾棒接）。
  //   on＝退回開關（false＝ui.js 一行都不走：不抓 trivia.json、權重表不加、hello 不改＝0907a571a 逐字）；w／wz＝冷知識的權重（周姐 wz）；againP＝again 那段換成冷知識的機率；
  //   gap＝全店兩段冷知識至少隔幾段；maxTrip＝一趟最多幾段；srcW＝三個來源（你包包／他停那箱架上／他自己帶的）的權重、firstSrc＝第一次見面保證段講哪個來源；
  //   outP＝講完接收尾句的機率；ring＝存檔記講過的條目上限；maxAlbum＝泡泡小字的專輯名超過幾字就截（截完補「…」）；timeout＝載 trivia.json 的逾時（ms）；site／srcFmt＝泡泡小字「《專輯》・站名」
  //   v8.5 X11（主線第六輪）改過 maxTrip 3→5、gap 3→2；v8.6 Y4（主線第七輪；NOTES-U11b）：這裡回到原值（v8 關照舊），v8 的數值搬到 C.v8.ask.trivia（ui.js TVV 讀這一趟的 v8 快照）
  C.trivia = { on: true, w: 15, wz: 25, againP: 0.25, gap: 3, maxTrip: 3, srcW: { bag: 30, shelf: 40, own: 30 }, firstSrc: 'bag', outP: 0.5, ring: 400, maxAlbum: 12, timeout: 2500,
    site: { wikipedia: '維基百科', discogs: 'Discogs', allmusic: 'AllMusic', pitchfork: 'Pitchfork', bandcamp: 'Bandcamp', musicbrainz: 'MusicBrainz' }, srcFmt: '《{album}》・{site}' };
  C.triviaTag = '新';
  // C.triviaLines：冷知識段的開場（tvIn）與收尾（tvOut），熟客口吻（設計 A-2 表；tag 新）。另一個陣列、不併進 C.chat：C.trivia.on false 時 C.chat 一字不差（check-content LD3 句數、crowd.test 不動）。
  //   tvIn need.src＝'bag' 你包包那張（含這一趟的輔助王牌）｜'shelf' 他停那箱架上那張｜'own' 他自己帶來的（他口味的卡）；每位每個來源 2 句、至少 1 句不帶 {album}（專輯名太長、填完超過 maxFilled 就用那句）。
  //   tvOut：講完接一句（outP）；need.onShelf＝只在架上那張用（「就在這箱」）。空格只准 {album}（ui.js 先填好那張的專輯名再交給 crowd-core chatPick）
  C.triviaLines = [
    // 小魚
    { id: 'xiaoyu-tvIn-bag-01', who: 'xiaoyu', cat: 'tvIn', text: '你背包裡的《{album}》，借我看一下！', need: { src: 'bag' }, tag: '新' },
    { id: 'xiaoyu-tvIn-bag-02', who: 'xiaoyu', cat: 'tvIn', text: '欸你也有這張！我學長說過一件事：', need: { src: 'bag' }, tag: '新' },
    { id: 'xiaoyu-tvIn-shelf-01', who: 'xiaoyu', cat: 'tvIn', text: '這箱有張《{album}》，我剛查到一件事：', need: { src: 'shelf' }, tag: '新' },
    { id: 'xiaoyu-tvIn-shelf-02', who: 'xiaoyu', cat: 'tvIn', text: '你看這張，我剛從箱子抽出來的。', need: { src: 'shelf' }, tag: '新' },
    { id: 'xiaoyu-tvIn-own-01', who: 'xiaoyu', cat: 'tvIn', text: '這張《{album}》是我上禮拜買的！', need: { src: 'own' }, tag: '新' },
    { id: 'xiaoyu-tvIn-own-02', who: 'xiaoyu', cat: 'tvIn', text: '我最近一直在聽這張，跟你說喔：', need: { src: 'own' }, tag: '新' },
    { id: 'xiaoyu-tvOut-01', who: 'xiaoyu', cat: 'tvOut', text: '好酷喔，我要去跟室友炫耀。', tag: '新' },
    { id: 'xiaoyu-tvOut-02', who: 'xiaoyu', cat: 'tvOut', text: '我也是剛知道的啦。', tag: '新' },
    { id: 'xiaoyu-tvOut-03', who: 'xiaoyu', cat: 'tvOut', text: '就在這箱，你要不要先拿？', need: { onShelf: true }, tag: '新' },
    // 阿凱
    { id: 'akai-tvIn-bag-01', who: 'akai', cat: 'tvIn', text: '你這張《{album}》，給我看一下。', need: { src: 'bag' }, tag: '新' },
    { id: 'akai-tvIn-bag-02', who: 'akai', cat: 'tvIn', text: '這張你也有？那你知道這個嗎：', need: { src: 'bag' }, tag: '新' },
    { id: 'akai-tvIn-shelf-01', who: 'akai', cat: 'tvIn', text: '這箱的《{album}》，跟你說個事。', need: { src: 'shelf' }, tag: '新' },
    { id: 'akai-tvIn-shelf-02', who: 'akai', cat: 'tvIn', text: '這張先借我拿一下，跟你講個東西。', need: { src: 'shelf' }, tag: '新' },
    { id: 'akai-tvIn-own-01', who: 'akai', cat: 'tvIn', text: '我背包裡剛好有這張，聽好：', need: { src: 'own' }, tag: '新' },
    { id: 'akai-tvIn-own-02', who: 'akai', cat: 'tvIn', text: '《{album}》，我下班路上剛聽完。', need: { src: 'own' }, tag: '新' },
    { id: 'akai-tvOut-01', who: 'akai', cat: 'tvOut', text: '不信你回家自己查。', tag: '新' },
    { id: 'akai-tvOut-02', who: 'akai', cat: 'tvOut', text: '……我只是剛好知道而已。', tag: '新' },
    { id: 'akai-tvOut-03', who: 'akai', cat: 'tvOut', text: '在這箱，要買快一點。', need: { onShelf: true }, tag: '新' },
    // 大頭
    { id: 'datou-tvIn-bag-01', who: 'datou', cat: 'tvIn', text: '欸你這張《{album}》！我放過！你知道嗎：', need: { src: 'bag' }, tag: '新' },
    { id: 'datou-tvIn-bag-02', who: 'datou', cat: 'tvIn', text: '這張我在酒吧放過，跟你說：', need: { src: 'bag' }, tag: '新' },
    { id: 'datou-tvIn-shelf-01', who: 'datou', cat: 'tvIn', text: '這箱有《{album}》耶，我跟你講：', need: { src: 'shelf' }, tag: '新' },
    { id: 'datou-tvIn-shelf-02', who: 'datou', cat: 'tvIn', text: '這張我差點排進歌單，因為：', need: { src: 'shelf' }, tag: '新' },
    { id: 'datou-tvIn-own-01', who: 'datou', cat: 'tvIn', text: '我今天背這張來試聽，聽我說：', need: { src: 'own' }, tag: '新' },
    { id: 'datou-tvIn-own-02', who: 'datou', cat: 'tvIn', text: '《{album}》，我週末要放的！', need: { src: 'own' }, tag: '新' },
    { id: 'datou-tvOut-01', who: 'datou', cat: 'tvOut', text: '這種梗放歌的時候講，台下超嗨。', tag: '新' },
    { id: 'datou-tvOut-02', who: 'datou', cat: 'tvOut', text: '記起來，下次你也可以講。', tag: '新' },
    { id: 'datou-tvOut-03', who: 'datou', cat: 'tvOut', text: '在這箱，手腳要快！', need: { onShelf: true }, tag: '新' },
    // 阿芳
    { id: 'afang-tvIn-bag-01', who: 'afang', cat: 'tvIn', text: '你背包裡的《{album}》，店裡客人也問過。', need: { src: 'bag' }, tag: '新' },
    { id: 'afang-tvIn-bag-02', who: 'afang', cat: 'tvIn', text: '這張我店裡也有放，有個小故事：', need: { src: 'bag' }, tag: '新' },
    { id: 'afang-tvIn-shelf-01', who: 'afang', cat: 'tvIn', text: '這箱的《{album}》，我想起一件事。', need: { src: 'shelf' }, tag: '新' },
    { id: 'afang-tvIn-shelf-02', who: 'afang', cat: 'tvIn', text: '這張封面好熟，我跟你說：', need: { src: 'shelf' }, tag: '新' },
    { id: 'afang-tvIn-own-01', who: 'afang', cat: 'tvIn', text: '這張是我早上開店放的，跟你說：', need: { src: 'own' }, tag: '新' },
    { id: 'afang-tvIn-own-02', who: 'afang', cat: 'tvIn', text: '《{album}》，我店裡最近常放。', need: { src: 'own' }, tag: '新' },
    { id: 'afang-tvOut-01', who: 'afang', cat: 'tvOut', text: '下次來店裡，我放給你聽。', tag: '新' },
    { id: 'afang-tvOut-02', who: 'afang', cat: 'tvOut', text: '客人聽到這個都很驚訝。', tag: '新' },
    { id: 'afang-tvOut-03', who: 'afang', cat: 'tvOut', text: '就在這箱，可以先試聽。', need: { onShelf: true }, tag: '新' },
    // 老陳
    { id: 'laochen-tvIn-bag-01', who: 'laochen', cat: 'tvIn', text: '你背包裡的《{album}》，我年輕時聽過。', need: { src: 'bag' }, tag: '新' },
    { id: 'laochen-tvIn-bag-02', who: 'laochen', cat: 'tvIn', text: '同學，這張你也有，老師補充一件事：', need: { src: 'bag' }, tag: '新' },
    { id: 'laochen-tvIn-shelf-01', who: 'laochen', cat: 'tvIn', text: '這箱有張《{album}》，我說個典故。', need: { src: 'shelf' }, tag: '新' },
    { id: 'laochen-tvIn-shelf-02', who: 'laochen', cat: 'tvIn', text: '這張我記在清單上，因為這件事：', need: { src: 'shelf' }, tag: '新' },
    { id: 'laochen-tvIn-own-01', who: 'laochen', cat: 'tvIn', text: '我袋子裡這張剛買的，講給你聽：', need: { src: 'own' }, tag: '新' },
    { id: 'laochen-tvIn-own-02', who: 'laochen', cat: 'tvIn', text: '《{album}》這張啊，我查過資料：', need: { src: 'own' }, tag: '新' },
    { id: 'laochen-tvOut-01', who: 'laochen', cat: 'tvOut', text: '這些啊，都是查資料看來的。', tag: '新' },
    { id: 'laochen-tvOut-02', who: 'laochen', cat: 'tvOut', text: '年紀大了，就愛講這些。', tag: '新' },
    { id: 'laochen-tvOut-03', who: 'laochen', cat: 'tvOut', text: '在這箱，你可以翻翻看。', need: { onShelf: true }, tag: '新' },
    // 周姐
    { id: 'zhoujie-tvIn-bag-01', who: 'zhoujie', cat: 'tvIn', text: '你這張《{album}》，我顧店時賣過。', need: { src: 'bag' }, tag: '新' },
    { id: 'zhoujie-tvIn-bag-02', who: 'zhoujie', cat: 'tvIn', text: '這張我熟，跟你說件事：', need: { src: 'bag' }, tag: '新' },
    { id: 'zhoujie-tvIn-shelf-01', who: 'zhoujie', cat: 'tvIn', text: '這箱的《{album}》，有段故事：', need: { src: 'shelf' }, tag: '新' },
    { id: 'zhoujie-tvIn-shelf-02', who: 'zhoujie', cat: 'tvIn', text: '你看這張，以前店裡客人很愛問：', need: { src: 'shelf' }, tag: '新' },
    { id: 'zhoujie-tvIn-own-01', who: 'zhoujie', cat: 'tvIn', text: '我今天帶這張來給老闆聽，你聽好：', need: { src: 'own' }, tag: '新' },
    { id: 'zhoujie-tvIn-own-02', who: 'zhoujie', cat: 'tvIn', text: '《{album}》這張，我說件你不知道的。', need: { src: 'own' }, tag: '新' },
    { id: 'zhoujie-tvOut-01', who: 'zhoujie', cat: 'tvOut', text: '我不亂講，資料上都查得到。', tag: '新' },
    { id: 'zhoujie-tvOut-02', who: 'zhoujie', cat: 'tvOut', text: '這種事，以前顧店我天天講。', tag: '新' },
    { id: 'zhoujie-tvOut-03', who: 'zhoujie', cat: 'tvOut', text: '就在這箱，自己去聽。', need: { onShelf: true }, tag: '新' }
  ];

  // 第 D 波棒二：三流派（網址 ?fac=1 試做旗標；scratchpad v5/wave-d SPEC-D §3.2–§3.5、§3.9–§3.10、§4.2、§6-3；給畫面／sim 的契約 build2/CONTRACT.md）。
  //   旗標關（run 沒有 fac）時沒有任何程式讀這一節。名稱、一字圖示照 C.aceTitle／C.aceIcon（預設就換，不跟旗標）。
  //   fx＝核心被動＋代價（engine outcome 的派別路；鍵名見 engine facFxOf）；picks＝本派選項（升級第 4 格：每 levelEvery 級一次、佔那一級的屬性；
  //   哪一項先出＝雜湊，每項一趟最多 1 次；第 5 項 second＝第二招）；priority 只給棒三錄音室試錄的策略用（本派格不看它）。
  //   notes＝結果行小字（{n}：full／borrow／underdog＝這手扣他的總數；crit／crit2／loseCost／cCost／tieCost＝多扣的那一份；heal／leech＝回幾聲望；thorn＝他也扣幾）。
  //   數字：SPEC-D §4.2 定稿（異端拆穿多扣 1、回 2，比星輸多扣 1：§14-3 主線照建議）。棒二 sim n 4000 重量（F1–F9），沒過只調這裡的數字。
  // ===================================================================
  C.factions = {
    on: true, levelEvery: 5, occupy: true,
    // 派樹的價（第 D 波棒三；SPEC-D §3.7a）：第 1／2／3 層 layer 點（第 3 層另要熟練 Lv5＝C.career.prof.auto tier3）；深耕第 2、3 級各 more 點（深耕 D 波封頂 3 級＝節點的 max）
    treeCost: { layer: [1, 2, 2], more: 1 },
    // 派樹「同本派選項」那幾格（op start）的意思：'first'＝本派格先出這項、'start'＝開局就有（engine 兩種都有）。
    //   棒三審查（build3/FINAL.md）：'first' 只是把弱的本派選項排到前面、擠掉第二招和識貨（經典、冷門乙路線點了反而變弱）；'start' 每項白送 +3～+34%（冷門每項 ≥+15%）
    //   → content 的樹不再用 start 格，改成每格自己的小效果（tieHeal／pleaHp／spine／deep 跨場／fx 鍵），每格單點量起來 +2～+7%（n1000 會讀的，build3/fx）
    treeStart: 'start',
    // ?fac=1 那一趟的客人（棒三：G3 與「?fac=1 整體變簡單」的調法；engine facGuestAdd／guestDef 只在 run.fac 才加，旗標關一行不走）。[[第幾位起, +n], …] 跟 C.trial.guestHpSteps 疊。
    //   棒三審查重訂（派樹改成每格真的有效之後；build3/FINAL.md §2-4、fix.md）：原本的 L8（品味第 21 位 +1、第 51 位起每 30 位 +1；聲望第 36 位起每 5 位 +1、第 61 位起每 10 位再 +1）
    //   壓過頭——career 第 10 趟只有沒旗標的 0.85；換成有效的樹以後中段回到 1.0、後段 1.08–1.12 → 再加：品味第 46、56 位各 +1、聲望第 46 位起每 5 位再 +1。
    //   career 200×30 對沒旗標逐趟平均比 0.94–1.04（會讀的 G3 ×1.29／×1.68、一般玩家 ×1.40／×1.80；沒旗標 ×1.36／×1.69、×1.38／×1.79）；
    //   第 1 趟（n1000、沒樹）到第 50 位 會讀的 18.3% 對沒旗標 19.1%、一般玩家 16.9 對 17.2%（G4，品味第 56 位那步只動第 56 位以後）。
    guest: {
      atkSteps: [[21, 1], [46, 1], [51, 1], [56, 1], [81, 1], [111, 1], [141, 1], [171, 1], [201, 1], [231, 1], [261, 1], [291, 1]],
      hpSteps: [[36, 1], [41, 1], [46, 2], [51, 2], [56, 2], [61, 3], [66, 2], [71, 3], [76, 2], [81, 3], [86, 2], [91, 3], [96, 2],
        [101, 3], [106, 2], [111, 3], [116, 2], [121, 3], [126, 2], [131, 3], [136, 2], [141, 3], [146, 2], [151, 3], [156, 2], [161, 3],
        [166, 2], [171, 3], [176, 2], [181, 3], [186, 2], [191, 3], [196, 2], [201, 3], [206, 2], [211, 3], [216, 2], [221, 3], [226, 2],
        [231, 3], [236, 2], [241, 3], [246, 2], [251, 3], [256, 2], [261, 3], [266, 2], [271, 3], [276, 2], [281, 3], [286, 2], [291, 3],
        [296, 2]]
    },
    notes: { full: '正面對決：扣整張 {n}', tieCost: '平手算你輸 {n}', borrow: '借他的份量：扣他 {n}', underdog: '以小搏大：扣他 {n}', cCost: '被剋：多扣 {n}',
      crit: '拆穿！多扣 {n}', crit2: '爆音！多扣 {n}', heal: '回 {n} 聲望', loseCost: '比星輸：多扣 {n}', leech: '餘韻：回 {n} 聲望', thorn: '回授：他也扣 {n}',
      spine: '刺蝟：少扣 {n}', insider: '圈內人：回 {n} 聲望' },   // 第 D 波棒三派樹（異端乙 II、III）：spine {n}＝他沒加上的品味、insider {n}＝回幾聲望
    // ?fac=1&apex=1 同開才用（SPEC-D §6-3「三家換一格」）：engine apexAbilityOf 換掉那張的 op／params／text（name、典故不動；C.apexTrial 本身不改）。
    //   ops＝這個原語的卡都換（冷門 theirStar／pThr＝被動已有；異端 crit／critLeech＝被動已有／七不收）；cards＝指定那張（優先）。timing：留著型照舊留著
    //   數字（拆穿多扣 2、比星多算 2）＝規格起點，棒二 sim F9 量；on false＝退回只標示（ui.apexMixed；對照表留著，on 改回 true 就換）
    //   棒二 sim（build2/SIM.md）：規格起點的 Zodiac「這手他少 1 星」一場省 1 點、累積起來冷門 32→42（F9 1.31 ✗；eStar 範圍 [1,1] 調不動）；
    //   退回只標示＝直接同開 35／32／20（1.75，異端跟提示同色 13.2%）比換一格更不平 → 棒二審查定案：Zodiac 不另外指定、照家族換「拆穿多扣 2」，
    //   異端照換「比星多算 2」：n4000 會讀的 35／31／32（1.13 ✓）、異端跟提示同色 8.1%（build2/FINAL.md）
    apexSwap: {
      on: true,
      notes: { critAdd: '名盤：拆穿！多扣 {d}', leechFac: '名盤：拆穿！回聲望跟流派取大，不另加' },   // leechFac：拆穿回血那手回的被流派蓋過（取大）＝這張沒另外回（只開 on false 時碰得到）
      pearl: {
        ops: { theirStar: { op: 'critAdd', params: { n: 2 }, timing: 'hand', text: '這手抓到他唬你，多扣 2。' },
               pThr: { op: 'critAdd', params: { n: 2 }, timing: 'hand', text: '這手抓到他唬你，多扣 2。' } }
      },
      heresy: {
        ops: { crit: { op: 'mirrorPlus', params: { n: 2 }, timing: 'hand', text: '這手比星多算 2。' },
               critLeech: { op: 'mirrorPlus', params: { n: 2 }, timing: 'hand', text: '這手比星多算 2。' } },
        cards: { 'brotzmann-machine-gun': { op: 'mirrorPlus', params: { n: 2 }, timing: 'hold', text: '留著：剋中多扣 1；用掉：這手比星多算 2。' } }
      }
    },
    hall: { name: '經典流', icon: '比', deepCell: 'honest',
      tagline: '正面跟他比份量。', passive: '同色大他 2 星以上：扣他你這張的整張星數。', cost: '同色平手：你扣 1。',
      read: '先看這色有沒有比他大 2 星。', first: '經典流：同色大他 2 星，扣整張；同色平手，你扣 1。',
      fx: { mirrorWinFull: 1, fullMin: 2, tieCost: 1 },
      picks: [
        { id: 'h_eye', name: '識貨', op: 'starPlus', axis: 'c', n: 1, text: '你的經典 +1 星（名盤不加）。' },
        { id: 'h_first', name: '初版', op: 'fullPlus', n: 1, text: '扣整張那手，再多扣 1。' },
        { id: 'h_old', name: '老派', op: 'tieFree', text: '每場第一次同色平手，你不扣。' },
        { id: 'h_seen', name: '見過世面', op: 'counteredCut', n: 2, text: '每場第一次被剋，少扣 2（最少扣 1）。' },
        { id: 'h_leech', name: '餘韻', op: 'leech', max: 2, second: true, text: '扣整張那手，扣到的一半回聲望，一場最多 2。' } ],
      priority: ['h_eye', 'h_seen', 'h_leech', 'h_old', 'h_first'],   // 棒三審查：照單項價值排（每項「開局就會」n1000 會讀的平均 +34／+20／+14／+9／+3%，build3/fx）；只有「挑著學」出兩個時用
      tree: [
        { id: 'a1', name: '先聲奪人', op: 'fx', fx: { fullPlus: 1 }, text: '扣整張那手，再多扣 1（跟「初版」疊加）。' },
        { id: 'a2', name: '挑著學', op: 'pick2', nth: 2, text: '第二次本派格出兩個，挑一個學。' },
        { id: 'a3', name: '口碑', op: 'deep', cell: 'honest', per: [8, 6, 4], max: 3, carry: true, text: '信對的手累積滿 8／6／4 手，打贏多回 1。' },
        { id: 'b1', name: '和氣', op: 'tieHeal', n: 1, text: '同色平手回 1 聲望（每場一次）。' },
        { id: 'b2', name: '不計較', op: 'fx', fx: { tieFree: 1 }, text: '每場第一次同色平手，你不扣。' },
        { id: 'b3', name: '老客人的面子', op: 'pleaHp', n: 1, text: '說情重打那場，開打聲望 +1。' },
        { id: 'c1', name: '老店', soon: 'later', text: '開局老闆多送一張唱片。' },
        { id: 'c2', name: '尋寶眼光', soon: 'apex', text: '藏家的木箱更常翻到本派的頂點唱片。' },
        { id: 'c3', name: '雙唱盤', soon: 'apex', text: '可以帶兩張頂點唱片上場。' } ] },
    pearl: { name: '冷門流', icon: '借', deepCell: 'caught',
      tagline: '借他的份量，只讀真假。', passive: '你剋他一定剋得動，扣他唱片的星數；他大你 2 星以上那手不加品味。', cost: '被剋：多扣 1。',
      read: '只讀真假，信的時候丟最小的。', first: '冷門流：剋他一定剋得動，扣他唱片的星數；被剋多扣 1。',
      fx: { counterAlways: 1, underdogNoAtk: 1, counteredCost: 1 },
      picks: [
        { id: 'p_remember', name: '有人記得', op: 'cCostFree', text: '被剋不再多扣 1。' },
        { id: 'p_bench', name: '冷板凳', op: 'counteredCut', n: 2, text: '每場第一次被剋，少扣 2（最少扣 1）。' },
        { id: 'p_regular', name: '熟客', op: 'lowHeal', n: 2, text: '聲望不到一半時，打贏多回 2。' },
        { id: 'p_hp', name: '地下串連', op: 'maxHp', n: 3, text: '聲望上限 +3，現有聲望也 +3。' },
        { id: 'p_thorn', name: '回授', op: 'thorn', n: 2, max: 2, second: true, text: '被剋時他也扣 2，一場最多 2 次。' } ],
      priority: ['p_bench', 'p_regular', 'p_remember', 'p_hp', 'p_thorn'],   // 同上：+23／+18／+16／+15／+11%（原本反傷排第一＝最弱那項，挑著學反而 −2%）
      tree: [
        { id: 'a1', name: '默契', op: 'tieHeal', n: 1, text: '同色平手回 1 聲望（每場一次）。' },
        { id: 'a2', name: '挑著學', op: 'pick2', nth: 2, text: '第二次本派格出兩個，挑一個學。' },
        { id: 'a3', name: '識破', op: 'deep', cell: 'caught', per: [8, 6, 4], max: 3, carry: true, text: '拆穿累積滿 8／6／4 手，打贏多回 1。' },
        { id: 'b1', name: '有人撐腰', op: 'pleaHp', n: 1, text: '說情重打那場，開打聲望 +1。' },
        { id: 'b2', name: '韌性', op: 'spine', n: 1, text: '每場第一次比星輸，他的品味少算 1。' },
        { id: 'b3', name: '撐住', op: 'fx', fx: { lowHealQ: 1 }, text: '聲望不到三分之一時，打贏多回 1。' },
        { id: 'c1', name: '翻箱人', soon: 'later', text: '打贏多翻一張可以挑。' },
        { id: 'c2', name: '尋寶眼光', soon: 'apex', text: '藏家的木箱更常翻到本派的頂點唱片。' },
        { id: 'c3', name: '雙唱盤', soon: 'apex', text: '可以帶兩張頂點唱片上場。' } ] },
    heresy: { name: '硬蕊流', icon: '拆', deepCell: 'honest',
      tagline: '賭他在唬，拆穿他。', passive: '他唬你、你剛好剋中（拆穿）：多扣 1，回 2 聲望。', cost: '比星輸：多扣 1。',
      read: '賭他在唬；他少唬的時候就信。', first: '硬蕊流：拆穿多扣 1、回 2 聲望；比星輸多扣 1。',
      fx: { critMult: 1, critPre: 1, critHeal: 2, loseCost: 1 },
      picks: [
        { id: 'x_crack', name: '破音', op: 'critPrePlus', n: 1, text: '拆穿那手再多扣 1。' },
        { id: 'x_echo', name: '回音', op: 'critHealPlus', n: 1, text: '拆穿那手再多回 1 聲望。' },
        { id: 'x_thick', name: '臉皮厚', op: 'loseFree', text: '每場第一次比星輸，不多扣。' },
        { id: 'x_dist', name: '失真', op: 'starPlus', axis: 'h', n: 1, text: '你的硬蕊 +1 星（名盤不加）。' },
        { id: 'x_crit', name: '爆音', op: 'critSafe', n: 1, second: true, text: '拆穿再多扣 1，比星輸不再多扣。' } ],
      priority: ['x_dist', 'x_thick', 'x_echo', 'x_crit', 'x_crack'],   // 同上：+22／+9／+8／+7／+4%
      tree: [
        { id: 'a1', name: '圈內人', op: 'tieHeal', n: 1, text: '同色平手回 1 聲望（每場一次）。' },
        { id: 'a2', name: '挑著學', op: 'pick2', nth: 2, text: '第二次本派格出兩個，挑一個學。' },
        { id: 'a3', name: '破例', op: 'deep', cell: 'honest', per: [10, 8, 6], max: 3, carry: true, text: '信對的手累積滿 10／8／6 手，打贏多回 1。' },
        { id: 'b1', name: '留後路', op: 'pleaHp', n: 1, text: '說情重打那場，開打聲望 +1。' },
        { id: 'b2', name: '刺蝟', op: 'spine', n: 1, text: '每場第一次比星輸，他的品味少算 1。' },
        { id: 'b3', name: '撐住', op: 'fx', fx: { lowHealQ: 1 }, text: '聲望不到三分之一時，打贏多回 1。' },
        { id: 'c1', name: '地下名店', soon: 'market', text: '店裡的硬蕊 5 星唱片打八折。' },
        { id: 'c2', name: '尋寶眼光', soon: 'apex', text: '藏家的木箱更常翻到本派的頂點唱片。' },
        { id: 'c3', name: '雙唱盤', soon: 'apex', text: '可以帶兩張頂點唱片上場。' } ] },
    // 畫面字（ui.js：標題旗標章、開局派系卡、升級面板第 4 格、頂欄圖示的本派說明、我的狀態；{x} 由畫面代入）
    ui: {
      badge: '流派試做', badgeBoth: '流派＋頂點唱片試做',                 // 標題旗標章（?fac=1）；≤600px 跟 ?apex=1 合成一顆
      passive: '被動', cost: '代價', second: '第二招',                   // 派系卡、本派說明的小標
      pickTag: '本派', pickNote: '不加屬性',                             // 升級第 4 格：小標、灰字小註（拿了這一級不加屬性）
      pickFirst: '這一級可以學一招本派的。',                             // Lv5 第一次出現第 4 格時老闆說
      mine: '本派：{list}', mineNone: '本派：還沒學',                    // 我的狀態那一行（{list}＝拿過的本派選項名，用「、」接）
      costOff: '已取消',                                                 // 本派說明：本派選項取消了代價（有人記得、爆擊）時，代價那行劃掉、後面標這兩字（審查 棒二）
      infoTitle: '{name}・{icon}',                                       // 頂欄一字圖示點開的標題
      leftLeech: '餘韻這場還能回 {n} 聲望', leftThorn: '回授這場還剩 {n} 次',   // 本派說明：這場第二招還剩幾
      firstTip: '點頂欄這個字，看本派的被動和代價。',                    // 第一次觸發被動或代價那手的老闆小提示（指頂欄一字圖示 data-tut=fac；提示出來時結果框已收，審查 棒二：原本叫人看結果行小字，那時看不到）
      pickGo: '就這一派',                                                // 開局派系卡的大鈕（棒二介面）
      profFar: '熟練 Lv{n}・最遠第 {far} 位', profOnly: '熟練 Lv{n}',    // 派系卡最下面那行（這一派打過最遠的那一趟；還沒打過＝只寫熟練）
      swapped: '跟流派一起試，這張換過能力',                             // ?fac=1&apex=1：換過能力的頂點卡（挑王牌面板、唱片資訊）
      apexMixed: '頂點唱片跟流派一起試：有幾張還沒換能力',                // 退回「只標示」時（apexSwap.on false）標題旗標章下的小字
      // 第 D 波棒三派樹（樂歷頁「派樹」分頁，?fac=1；SPEC-D §3.6–§3.7；engine treeList／treePoints／treeBuy／treeSell／treeRespec）。{x} 由畫面代入
      treeTab: '派樹', treePoints: '派點 {n}', treeOf: '{title}的派樹',
      treePath: { a: '本派', b: '抵代價', c: '收藏' },                   // 三條路線（甲／乙／丙）；棒三審查：乙原本叫「代價」，看起來像會扣東西的格子
      treeCost: '{n} 點', treeLv: '{k}／{max} 級', treeHave: '已點',
      treeNeed: '先點「{name}」', treeProf: '熟練 Lv{n} 開', treeNoPts: '派點不夠',
      treeSoon: '之後開放', treeSoonApex: '頂點唱片正式上線後開', treeSoonMarket: '市集上線後開',   // 棒三審查：畫面沒有地方叫「鎮店盤」；?apex=1 是「試做」，寫「正式上線」才不矛盾
      treeRespec: '全部重配（免費）', treeHow: '這派打一趟就蓋章，10 章升一級、多 1 派點。',   // 棒三審查：原本只寫「熟練每升一級，多 1 派點」，沒說熟練怎麼來
      treePtsUp: '派點 +{n}', goTree: '去點派樹',                          // 熟練升級的過場卡那行後面（?fac=1）；天賦點用完、派點有剩時最後一張的鈕
      treeOffNote: '關掉樂歷時，派樹也不算。',                           // 關樂歷那一趟（talentArgs／treeArgs 都回 {}）
      treeStart: '本派格先出：{list}',                                   // 本派說明、我的狀態：派樹排在前面的本派選項（treeStart 'first'）
      deepWin: '{name}：多回 {n} 聲望',                                   // 打贏那場深耕多回的（finishFight 回 deep {name, n}）
      pleaHp: '老客人的面子：聲望 +{n}',                                  // 說情重打那場開打（choose retry 的 effect pleaHp）
      treeFirstHow: '升級的本派格先出它；學了照樣佔那一級。',             // 派樹 start 格點開的說明（treeStart 'first'：不白送）
      treeDep: '先退「{name}」',                                          // 退一級被擋（同路線下一層還點著）
      deepNow: '{name}：記了 {h}／{per} 手，記滿那場打贏多回 1',           // 本派說明：深耕跨場累積到幾手（view().fac.deep acc／per；棒三審查：原本「這場記了 0 手」沒說記的是什麼）
      deepHow: { honest: '一手＝信他明指的那色、他照實出、你剋中', caught: '一手＝他唬你、你剛好剋中（拆穿）' },   //   接在下面一行：記的是哪一種手（深耕節點的 cell）
      treeMine: '派樹：{list}', treeLvN: '{k} 級'                                             // 本派說明：這一趟帶著的派樹格（開局就會的本派選項另列在本派選項那段）
    }
  };
  C.factionsTag = '新';

  // ===================================================================
  // v7「讓對決更好玩」（規格 dev/v7/SPEC.md r2；進度與裁定 dev/v7/build/NOTES.md）。這一節只放 v7 的開關與數字：既有的鍵（C.lineup、C.trial、C.relicShop、
  //   C.assist、C.encore、engine CFG…）一個都不動，v7 開著時由這裡的數字去蓋。
  //   誰讀：只有 engine.v7Of(content, opts) 讀這一節（單一入口）；它把「這一趟生效的規則與數字」算好，newRun 快照進 run.v7（序章那一趟不寫）、
  //     fightSetup→startDuel 把對決層那幾條快照進 duel.v7（序章那場、切磋不寫）。之後引擎與畫面一律讀快照，不回頭讀 C.v7：
  //     沒有快照＝舊規則（進行中的一趟、打到一半的對決不會半路換規則）。
  //   退回：on:false＝整節沒有任何程式讀（sim JSON 跟改版前逐位元相同，dev/v7/build/t8.sh 驗）；rules.<鍵>:false＝只退那一條。
  //     網址 ?v7=0 全關、?v7=a1,a2 只開列出的（試玩與除錯用）；sim.mjs --v7 off|all|a2,a3。
  //   rules：每條規則一個子開關（鍵＝規格 §2 的代號小寫）。還沒實作的先關著，實作那一棒量過再打開；開著的那幾條，下面對應的數字才會進快照。
  //   各條的數字（先放規格的起點值；調數字記在 dev/v7/build/TUNING.md）——
  //     a1 backs：色背。max＝他手上露幾張（暗手上限）。讀：engine view().eBacks（畫面與策略）、組牌時寫在牌上的 back。
  //       hide（店主 2026-12-10 試玩回饋七「還有猜牌的樂趣嗎」）＝1：他手上剛拿的那一張封套蓋著（view().eBacks 那一格只有 {hid:true}，顏色不出引擎；下一手翻開；第一手照雜湊蓋一張；
  //         這一手沒補牌＝沒有蓋著的）；0＝三張全亮。沒有這個鍵的快照（改版前開打的一趟）＝全亮。讀：engine beginHand／view／backLook、策略（v7HidDist／v7Held）。
  //     a2 held：手上有才出得了。fb＝讀你／唬人要去的顏色手上沒有時怎麼辦：'other' 換另一種唬法、還是沒有就照實；'honest' 直接照實。讀：engine beginHand。
  //     a3 decks：客人牌偏科、照身分配色。main＝主打軸目標星（[到第幾位, 最低, 最高]；0＝之後）、mix＝最低與最高不同的那一段，一副牌有幾成拿最高（主打色的先拿）、
  //       off＝其他軸最多幾星、shapes＝每個身分 7 張的配色（[主打色, 第二色, 第三色] 幾張；同一輪至少三種形狀）、
  //       boss＝藏家那 6 張（三色各 2；另外帶的那張王牌算它自己的主打色）、ownTo＝到第幾位為止他自己原本的唱片先留（顏色對得上的；0＝一律從卡池挑）、
  //       floor false＝不走 C.trial.curve.deck 的總星下限那條成長線、lootKeep＝戰利品保留壓過的星數。讀：engine trialDeck／guestDef、戰利品列。
//       shopKeep {on, from}（E3）＝櫃檯箱子裡的唱片也照這一輪客人的主打星壓成同樣的偏科版本（主打軸＝目標星、其他軸 ≤off；買到的就是架上那個版本，沿用戰利品保留星數的機制；
//         價錢不動；特價箱、收音機照舊）。from＝從第幾位那一輪起（之前照卡池原星）。on false＝櫃檯照卡池原星。讀：engine v7ShopKept（v7Card／choose buy／shopPolicy）。
  //       形狀照身分（理由見 dev/v7/build/NOTES.md S1a）：文青同好、地下樂團吉他手 5+1+1（一路聽到底）；社團學長、音響發燒友、主理人 4+2+1（主打之外有一門副修）；
  //       二手店老闆、前衛樂迷、樂評 3+3+1（兩門都熟）；藏家三色各 2（什麼都收）。
  //     a4 flip：翻面（現成機制，只改設定；C.assist.encore、C.encore.byFamily 不動）。lv1 true＝輔助牌 Lv1 就會翻面、when＝條件（出貨六張一律 caught 看穿他一次；
  //       一拆就塌照家族原本是同色比贏，v7 下也改看穿）、give＝出貨六張各給什麼（'again' 再發動一次｜'hit' 下一手剋中多扣 hit）、
  //       lvHit＝養成 Lv1／Lv2／Lv3 下一手剋中再多扣幾（'hit' 那幾張加在 hit 上；'again' 那幾張＝再發動之外另外多扣）、readCaught＝他想抓你上一手而你剋中也算、
  //       readHit＝被唬到多扣幾（蓋 C.trial.curve.read.hit.n；0＝拿掉）。讀：engine fightSetup→playerDef（v7Flip）／encWhen／trialGuest；序章、切磋、?fac=1 不套。
  //     b1 arc：一場三下。hp＝客人聲望（normal／boss 各一張 [到第幾位, 聲望] 表，0＝之後；菁英比照一般）、atk＝他的品味封頂（到第 capTo 位封頂 cap，之後每 every 位 +1；
  //       只套基本曲線，藏家與試煉階級的加成在後）、heal＝打贏回幾。讀：engine trialGuest／finishFight。
  //       late（E3）＝第 from 位起再開一段變難（第 from 位以前一個數字都不動；from 要是某一輪的第一位、而且在 hp 表最後一段裡）：hpAdd／hpEvery＝聲望每 hpEvery 位再 +hpAdd（第 from 位就加）、
  //         atkAdd／atkEvery＝品味同上、feintStep／feintMax＝唬人上限每位再 +feintStep 封頂 feintMax、rhoStep／rhoMax＝讀你同上。沒給的那一項＝不動；整個不給＝第 26 位以後不再變難（E2）。
  //     b2 rest：放過休息。n＝上場五張的場，放過的那張休息幾手。wearBack＝v7 開著時上場中的牌換輪也回幾格耐聽。讀：engine resolveTurn／pull、換輪那一步。
  //     b3 lineupFrom：上場五張從第幾位那一輪起（首趟也是）；newRun 寫 run.lineupFrom 時蓋過 C.lineup.from／firstRunFrom。
  //     c1 major：主修色。max＝「出那色 +1 星」的配件（C.relics[id].boost）同時最多帶幾件。讀：engine relicGive（所有發配件的入口）／relicClash／relicFree（清單不再出另外兩件）／
  //       relicNeed（畫面：清單擺出來之後才拿到主修的那幾件標「換主修」、沿用「先賣一件」那張單子）／relicStart（開局：舊存檔帶兩三件加成的只留第一件）。
  //     c2 counter：櫃檯每輪 n 件，從 pool 用雜湊挑（'all'＝整個配件池；側袋只在上場制的一趟）、skip＝不上櫃檯的。價錢不動（C.economy.relicPrice）。讀：engine restock→counterPick。
  //     c3 carry：新的一趟從上一趟的配件挑幾件帶（沒得挑就不問）。讀：engine carryOffer（畫面 createRun 開局前問）／newRun 的 o.carry→relicStart；sim --returning prev。
  //     c4 relics：配件數字與字。fx＝{配件 id: 開打時快照進那件配件的效果}（整個換掉、不是疊上去；沒列的照舊）。
  //       鍵（check-content V7_FX）：sameHit n＝同色沒輸（比星贏或平手）多扣 n　bluffHit n＝他第一次唬人扣 n（一場一次，照舊）　caughtHit n＝你每次看穿多扣 n
  //         combo n／combo3 m＝連剋第二手多扣 n、第三手起多扣 m　backHit n＝你被剋（含他剋不動你）但你那張星數不比他低，反扣他 n　colorHit n＝那色剋中多扣 n
  //         guard n＝每場第一次被剋少扣 n　cut n＋cutMode 'rand'＝每位客人開場牌組少 n 張（沒有 cls＝不分一般／菁英／藏家）　handPlus n＝手牌多 n 張
  //       text＝{配件 id: {desc 說明 ≤16 字, note 生效那手結果行補的一句 ≤12 字, note2?, notes?: {效果鍵: 同一件第二種生效句 ≤12 字}}}：v7 的那一組字（名字不動）。
  //         關掉 c4＝字與數字一起退回 C.relics 原本那一組。lint-copy 掃這一段（禁用字、字數）。
  //       swap＝改效果的兩件（碳纖維刷：每位客人少一張；唱片袋側袋：手牌多一張、不再是替補格）各自一個開關：false＝那一件留原樣（fx 與字都不套）。量測結果見 dev/v7/build/TUNING.md。
  //       讀：engine fightSetup→playerDef（relicV7：疊到對決裡你身上的配件）／outcome（舊五件的數字先看 fx、沒有才退回 CFG 常數）／g2Start／handPlusOf／benchN；
  //         畫面拿字一律走 engine.relicInfo(content, id, run.v7)。序章那場、切磋不疊（照舊）。
  // ===================================================================
  C.v7 = {
    on: true,
    rules: { a1: true, a2: true, a3: true, a4: true, b1: true, b2: true, b3: true, c1: true, c2: true, c3: true, c4: true },   // S1a 打開 a1／a2／a3、S1b 打開 b1／b2／b3、E2 打開 a4、c1–c4（engine V7_IMPL）
    backs: { max: 3, hide: 1 },                                         // hide（店主 12-10 試玩回饋七）：1＝他剛拿的那張封套蓋著、0＝三張全亮（dev/v7/build/TUNING.md §9）
    // ↓ S1b 第一輪調整定的值（dev/v7/build/TUNING.md「R7」；量尺 T1–T6、T9 在這一組全過）：held.q（唬人上限 0.4→0.3）、decks.main（第 6–15 位 5→5–6 星、第 16 位起 6 星）、
    //   decks.shapes（一色偏到底的 5+1+1 改 4+2+1、4+2+1 改 3+2+2）、arc.hp（一般 13／18／22／25、藏家 15／17／19／22／25）、rest.n（2→3）
    // ↓ E3 第二輪調整（TUNING.md「第二輪」；n=200 三批種子）：decks.shopKeep 開（櫃檯箱子照這一輪的主打星壓；T12）、arc.hp 第 6 位起每段 +1（一般 13／19／23／26、藏家 15／18／20／23／26；T2）、
    //   held.q 唬人上限 0.3→0.2（T1、T4 的餘裕）、arc.late（第 26 位起品味每 5 位 +2、唬人上限每位 +0.02 到 0.4；T11 深度）。rest.n 維持 3（休息 2 手的對照表在 TUNING 第 5c 小節）
    held: { fb: 'honest', q: { feintMax: 0.2 } },   // E3：唬人上限 0.3→0.2（T1、T4 的餘裕；TUNING「第二輪」第 2b 小節）
    decks: {
      main: [[5, 4, 5], [15, 5, 6], [0, 6, 6]],
      mix: 0.5,
      off: 3,
      shapes: { copycat: [4, 2, 1], broke: [4, 2, 1], already: [3, 2, 2], needle: [3, 2, 2], skip: [3, 3, 1], buyer: [3, 3, 1], label: [3, 2, 2], critic: [3, 3, 1] },
      boss: [2, 2, 2],
      ownTo: 5,
      floor: false, lootKeep: true,
      shopKeep: { on: true, from: 6 }                                 // E3（T12）：櫃檯箱子的唱片照這一輪客人的主打星壓成偏科版本（engine v7ShopKept；量測見 TUNING「第二輪」）
    },
    flip: {
      lv1: true,
      give: {
        "radiohead|ok computer": 'again', "bob marley & the wailers|exodus": 'again', "les rallizes dénudés|'77 live": 'again',
        "barney wilen|zodiac": 'hit', "高柳昌行|eclipse-侵蝕": 'hit', "einstürzende neubauten|kollaps": 'hit'
      },
      when: 'caught', hit: 2, lvHit: [0, 1, 2], readCaught: true, readHit: 0
    },
    arc: {
      hp: { normal: [[5, 13], [15, 19], [25, 23], [0, 26]], boss: [[5, 15], [10, 18], [15, 20], [20, 23], [0, 26]] },   // E3：第 6 位起每段 +1（T2；第 1–5 位留 13／15，新手前三位的死亡率才不會貼上限；TUNING「第二輪」第 2、2c 小節）
      atk: { cap: 3, capTo: 15, every: 10 },
      heal: { normal: 1, elite: 3, boss: 2 },
      late: { from: 26, atkAdd: 2, atkEvery: 5, feintStep: 0.02, feintMax: 0.4 }   // E3（T11 深度）：第 26 位起再變難——品味每 5 位再 +2（第 26 位就 +2）、唬人上限每位 +0.02 到 0.4
    },
    rest: { n: 3 },
    wearBack: 3,
    lineupFrom: 6,
    major: { max: 1 },
    counter: { n: 3, pool: 'all', skip: [] },
    carry: 1,
    // 畫面字的 v7 版（S1b 先備好、畫面那一棒接；不進快照：畫面照 run.v7.rules 決定用哪一組，規則關掉＝用原本那句）。
    //   luRule＝C.lineup.ui.rule 的 v7 版（b3：第 2 輪起）、wearRule＝C.wear.ui.rule 的 v7 版（b2：每一輪換輪都回格）、rest／restRule＝放過休息（b2）的手牌記號與一句規則、
    //   handsLu／backSub＝試玩面板那兩句（C.tryKit.ui 的 handsLu／backSub）的 v7 版。數字要跟上面的 lineupFrom／rest.n／wearBack 對得上（check-content v7Problems）
    ui: {
      luRule: '第 2 輪起挑五張上場。',
      wearRule: '出 5 次聽膩 −1 星，換輪回 3 格；',
      rest: '休息 {n} 手',
      restRule: '丟過的唱片休息 {n} 手。',
      handsLu: '第 2 輪起只上場五張，回第 1 輪再按',
      backSub: '換輪每張回 3 格、整輪沒出的回滿',
      // ↓ S2 畫面第一段（dev/v7/ui/PLAN.md §0-2、RULINGS.md）：他那格的色背（a1 的場才用）。backs3／2／1＝「他・」後面那幾個字；backAce＝色背上的王牌籤；
      //   backHit…backSameLose＝打開一張牌時每張色背底下的詞（顏色看結果：engine backLook）；backSeal＝封色那一手被封的那一欄；backCut＝碳纖維刷拿掉的那一欄；
      //   backsAria＝他那格的讀屏字（{list}＝「經典、王牌冷門（封住）、硬蕊」）；eTaste／eGrit＝點他名字跳的小框
      backs3: '手上三張',
      backs2: '手上兩張',
      backs1: '最後一張',
      backAce: '名盤',
      backHit: '剋 −{n}',
      backMiss: '剋不動',
      backMaybe: '不一定',
      backLose: '被剋',
      backHold: '擋得住',
      backSame: '同色',
      backSameWin: '同色贏',
      backSameLose: '同色輸',
      backSeal: '封住',
      backCut: '拿掉',
      backsAria: '他手上：{list}',
      // ↓ 蓋一張（店主 12-10 試玩回饋七；backs.hide 1 的一趟）：backHid＝蓋著那一格的讀屏字、backHidMark＝封套上與打開一張牌時它底下的那個記號
      backHid: '蓋著',
      backHidMark: '？',
      eTaste: '品味 {n}：他扣到你就多扣 {n}',
      eGrit: '底氣 {n}：他被扣時少扣 {n}',
      // ↓ S2 畫面第二段（PLAN §1-c、d、e）：休息與結果。restTag＝休息中的牌上那顆籤（後面接還要休息幾手；讀屏用上面的 rest）；
      //   tipRest＝第一次有牌休息時老闆的一次性小提示（{n}＝這一場休息幾手；畫面併進 C.coachTips.tip_rest，≤20 字）；
      //   readDodge／readWhy＝他想抓你上一手而唬人、被你剋中（翻面成立的那一手）結果框第三行：第一行不是看穿句用 readDodge，已經是「你看穿了！…」用 readWhy（同一個框不講兩次看穿）；
      //   bigTurn／bigSaw／bigAce＝大場面的章（一手最多一個；「品味勝出」是收尾那張大章，用 duelText.koWin）
      restTag: '休息',
      tipRest: '丟過的唱片休息 {n} 手，到了就回來。',
      // 店主 12-10「看不懂這個機制到底是怎樣？」：第一次遇到色背，老闆分句帶過（一次性小提示，一輩子各一次、各自等點；duel.js handStart／renderBackWords 送 tip_v7*，
      //   ui.js v7TipWalk 把字併進 C.coachTips；只在真的一趟，測試對決／切磋／自動打不出）。tipHand → tipHid（蓋一張的場）｜tipColor（三張全亮的場）→ tipHint＝第 1 手一開始；
      //   tipLook → tipTone＝第一次打開一張牌、色背底下有詞的時候。backCap＝那一行詞上面的說明字（打開一張牌才有；每次都在）
      tipHand: '這幾張是他手上的唱片，這一手出其中一張。',
      tipHid: '封套寫的是唱片的屬性，「？」還蓋著。',
      tipColor: '封套寫的就是唱片的屬性。',
      tipHint: '他這句話在暗示要出哪一張，偶爾唬人。',
      tipLook: '下面的字：他出這張的話，你會怎樣。',
      tipTone: '綠字你賺，紅字你虧。換一張看看。',
      backCap: '他出這張，你會',
      readDodge: '他想抓你上一手，被你看穿了。',
      readWhy: '他想抓你上一手。',
      bigTurn: '翻盤',
      bigSaw: '看穿',
      bigAce: '剋中 7 星',
      // ↓ S2 畫面第三段（PLAN §1-i、§1-j（c））：來客畫面與包包。nightMain＝來客頭像下的主打色（{a}＝經典／冷門／硬蕊；a3 的一趟）、guestMain＝來客資料卡那一行（取代原本的「常出：」）；
      //   luRow／luSwap／luLocked＝來客畫面「這一輪上場」那一列（b3 的一趟：換輪那一刻右端「換」、一輪中途同一個位置「已定」）、luSwapAria／luLockedAria＝整列讀屏字的後半；
      //   counterNew／counterNewAria＝底欄「櫃檯到貨」小籤（c2 的一趟；第 2 輪起這一輪還沒開過櫃檯才亮）；
      //   majorSwap／relicMajorNote＝「先賣一件」那張單子撞主修時的小標與小字（c1 的一趟：加星的那幾件一次只能帶一件；relic 的字，鍵名帶 relic 是 lint-copy 的規定）
      nightMain: '主打{a}',
      guestMain: '主打：{attr}',
      luRow: '這一輪上場',
      luSwap: '換',
      luSwapAria: '點了可以換',
      luLocked: '已定',
      luLockedAria: '這一輪已經定了',
      counterNew: '櫃檯到貨',
      counterNewAria: '櫃檯到新貨了，去看看',
      majorSwap: '換主修',
      relicMajorNote: '加星的配件一次只能帶一件。',
      // ↓ S2 畫面第四段（PLAN §1-j、k、l）：開局、規則卡、試玩。relicCarryAsk／carryNote／carryGo＝開局帶一件的面板（c3 的一趟、上一趟留下兩件以上才問；標題畫面加「」當老闆的話；
      //   小字照實寫：沒挑的那幾件這一趟不帶、存檔也不留，CRITIQUE B2）；ownerBacks＝第一次看到色背時老闆在舞台上說的那一句（a1 的場；一輩子一次，save.seen.v7backs）；
      //   ruleBacks＝規則卡六行下面補的那一句（a2 的一趟；六行本身是店主鎖的，不動）；
      //   trySec…tryHideSub＝試玩面板（只有預覽站有）「v7」那一段的段名與六顆鈕（大字／小字；tryLu 的位數要跟 lineupFrom 對得上、tryRest 的 {n}＝現在休息幾手、{m}＝按了換成幾手）
      relicCarryAsk: '上一趟的配件，挑一件帶著。',
      carryNote: '沒挑的不會留著。',
      carryGo: '就帶這件',
      ownerBacks: '封套寫什麼，他才出得了什麼。',
      ruleBacks: '他只出得了手上封套寫的那幾種，唬人也一樣。',
      // ↓ 蓋一張（backs.hide 1 的一趟用這兩句換掉上面兩句；hide 0 的一趟照舊）：老闆那句 ≤16 個字（舞台泡泡一行）、規則卡那句一行放得下（375 寬）
      ownerBacksHide: '封套寫的他才出得了，蓋著的要猜。',
      ruleBacksHide: '他只出得了手上封套的顏色，唬人也一樣。剛拿的蓋著。',
      trySec: 'v7：讓對決更好玩',
      tryBacks: '色背：直接開打',
      tryBacksSub: '他那格三張封套，寫他手上有哪幾種',
      tryLu: '第 6 位：挑五張上場',
      tryLuSub: '上場五張提前到第 2 輪，丟過的休息',
      tryRelic: '帶配件開打',
      tryRelicSub: '先挑一件上一趟的配件，再打第 1 位',
      tryFlip: '翻面：直接看一次',
      tryFlipSub: '這一手他想抓你，剋中就翻面',
      tryFlipGo: '第 1 手幫你丟了，名盤也用過了。這一手丟{album}的{attr}，剋中就翻面。',   // 翻面那一顆到了第 2 手出的吐司（{album}＝《專輯》、{attr}＝屬性全名）
      tryFlipNone: '這次沒找到那種局面，先照一般的打。',
      tryOff: 'v7 全關對照',
      tryOffSub: '同一位客人，照舊規則打一場',
      tryRest: '休息 {n} 手：按一下換 {m} 手',
      tryRestSub: '丟過的唱片休息幾手，換了再開打',
      // ↓ 蓋一張的切換（試玩面板；{now}＝現在哪一種、{to}＝按了換成哪一種：tryHideOn／tryHideOff）。只改記憶體裡的 content，新開的一趟才照新的
      tryHide: '色背：{now}，按一下換{to}',
      tryHideOn: '剛拿的蓋著',
      tryHideOff: '全亮',
      tryHideSub: '換了要開新的一趟才算數'
    },
    relics: {
      fx: {
        cleaner: { sameHit: 3 },
        monitor: { bluffHit: 2, caughtHit: 2 },
        preamp: { combo: 1, combo3: 2 },
        mat: { backHit: 3 },
        obi: { colorHit: 2 }, testpress: { colorHit: 2 }, stylus: { colorHit: 2 },
        dustcover: { guard: 2 },
        brush: { cut: 1, cutMode: 'rand' },
        sleeve: { handPlus: 1 }
      },
      text: {
        cleaner:   { desc: '同色沒輸，多扣他 3。', note: '清潔液：他 −3' },
        monitor:   { desc: '第一次唬人扣 2，看穿多扣 2。', note: '監聽喇叭：唬人 −2', notes: { caughtHit: '監聽喇叭：看穿 −2' } },
        preamp:    { desc: '連剋第二手多扣 1、之後 2。', note: '放大器：多扣 1', notes: { combo3: '放大器：多扣 2' } },
        mat:       { desc: '被剋但星數沒輸，反扣他 3。', note: '唱盤墊：反扣 3' },
        obi:       { desc: '經典剋中多扣 2。', note: '原版側標：多扣 2' },
        testpress: { desc: '冷門剋中多扣 2。', note: '神秘見本盤：多扣 2' },
        stylus:    { desc: '硬蕊剋中多扣 2。', note: '黑膠唱針：多扣 2' },
        dustcover: { desc: '每場第一次被剋少扣 2。', note: '防塵套：少扣 2' },
        brush:     { desc: '每位客人少帶一張。', note: '碳纖維刷：他 −1 張' },
        sleeve:    { desc: '台上多一張。', note: '側袋：台上 +1' }
      },
      swap: { brush: true, sleeve: false }   // S2 畫面主線裁定 1（dev/v7/ui/RULINGS.md）：側袋這一版不改效果（退回「多一張替補」）；上場五張的場拿不到第六張，「上場 5＋N 張」列下一版
    }
  };

  C.v7Tag = '新';

  // ===================================================================
  // v8「唱片行本身要好玩」（規格 dev/v8/SPEC.md r2；施工筆記 dev/v8/build/NOTES-*.md）。這一節只放 v8 的開關與數字，既有的鍵一個都不動。
  //   誰讀：只有 engine.v8Of(content, opts) 讀這一節（單一入口）；newRun 把「這一趟生效的規則與數字」快照進 run.v8（序章那一趟也寫：序章那一場本身沒有 v8，
  //     打完進第 1 位起才有）、fightSetup→startDuel 把對決層那一條（tag）快照進 duel.v8、這一場用得到的唱片籤拍進 duel.pTag（序章那場、切磋不寫）。
  //     之後引擎一律讀快照，不回頭讀 C.v8：沒有快照＝沒有 v8（進行中的舊一趟不半路換規則）。
  //   退回：on:false＝整節沒有任何程式讀（sim JSON 跟改版前逐位元相同，dev/v7/build/t8.sh 帶 --v8 off 驗）；rules.<鍵>:false＝只退那一條。
  //     網址 ?v8=0 全關、?v8=tag,blind 只開列出的；sim.mjs --v8 off|all|tag,loot。v8 多出來的隨機一律 hash01（字串帶這一趟的 seedKey 與 runNo），不取對決亂數、不動補貨亂數。
  //   rules（引擎還沒接上的先關著；engine V8_IMPL 登記表，check-content v8Problems 擋）：
  //     tag 唱片籤（對決裡的效果；其他來源給的籤也要它開著才算數）、loot 戰利品列與藏家寶箱帶籤、blind 新進那箱的盲選、ask 熟客委託（要 tag 也開著：籤是報酬）、doc 唱片醫生「整新」。
  //   各節數字（規格 §5 的起點值，第 2 棒照 §7 的尺調過兩輪：dev/v8/build/TUNING.md；起點值寫在各節後面的註解）：
  //     tag：first 首版＝剋中多扣 hit、被剋多扣 pen；mint 近全新＝被剋少扣 cut、剋中少扣 pen（兩種減項都最少還是扣 min）；sign 簽名＝剋中直接讓這場王牌的翻面條件成立一次（v8.1 R5：看穿／連剋兩手／同色比贏／聲望低都算；一場一次照舊）；
  //       w＝來源抽種類的權重（首版：近全新：簽名）。疊加順序：現行全部算完（配件、品味、底氣、翻面、監聽喇叭…）最後才加減。王牌不帶籤。讀：engine outcome（tag 那一步）、encWhen（簽名）。
  //     loot.p／chest.p＝戰利品列／藏家寶箱的三張裡有幾成機率其中一張帶籤；loot.first＝這一趟第一次戰利品（序章那一場的掉落不算）必有一張；
  //       loot.from＝保底那一張以外，第幾位起才擲（列與寶箱都算）；loot.firstK＝保底那一張固定哪一種（沒給＝照 w 抽）。讀：engine finishFight→v8RowTag。
  //     blind：from＝第幾位之前的空檔起（第 2 位＝第 1、2 位之間）、price＝一包多少錢（店主定；先用預設）、p＝帶籤機率。讀：engine v8BlindRoll／blindView／choose blindBuy。
  //     ask：熟客委託（第 2 棒接；from＝第幾位打完之後起〔那一輪第 3、4 位之間那種空檔〕、perRound＝一輪幾件、by＝{熟客 id: 他常帶的籤}）。
  //     doc：唱片醫生多一個「整新」（包包一張變近全新）；max＝一次市集最多幾張、price＝沿用醫生「重壓」的價（不新增價格；check-content 驗兩個一樣）。
  //   ui＝畫面字（不進快照）：tag 籤名（2–3 字）、fx 效果句（{hit}{pen}{cut} 由畫面照快照代入、代入後 ≤14 字）、chip 結果框那個小籤（{name}{d}；d＝+2／−2）、
  //     signLine 簽名剋中那一行、signNone／signDone 簽名唱片資訊那一行的另外兩種（王牌不會翻面／這場已經翻過；≤14 字）、tipTag 第一次看到唱片籤的小提示（≤20 字）、infoLine 唱片資訊那一行；盲選：blind 包裝上的名字、blindBuy 鈕、blindDec 年代那個詞（{n}＝70／2000）、
  //     ownerBlind 第一次有盲選時老闆在舞台上那句；docMint／docMintSub 唱片醫生那一格。lint-copy 掃這一節（禁用字、字數）。
  // ===================================================================
  C.v8 = {
    on: true,
    rules: { tag: true, blind: true, ask: true, doc: true, loot: true },
    // 第 2 棒調過（TUNING.md 第 1、2 輪）：近全新 cut 2→3、pen 1→2（變成真的取捨：被剋少扣 3、剋中也少扣 2＝讀得準的手不出它；W5）；種類 4:3:3→3:5:2（首版少一點；W2）
    //   v8.2 S4（dev/v8/build/MAIN.md 第三輪；TUNING.md §5）：S1、S2、S5 做完重量，種類換回規格預設 4:3:3（W1、W2、W4 三條都過才換；W2 +2.8、手數 3.82）
    tag: { first: { hit: 2, pen: 1 }, mint: { cut: 3, pen: 2, min: 1 }, sign: {}, w: { first: 4, mint: 3, sign: 3 } },
    // 第 2 輪（W1 沒過，照 SPEC §7 回退）：保底以外的戰利品／寶箱籤第 6 位（第 2 輪）起才擲（起點＝第 1 位起）；保底那一張固定近全新（起點＝照 w 抽；量到保底那張是首版時新手第 1–3 位最好打）
    loot: { p: 0.2, first: true, from: 6, firstK: 'mint' },
    chest: { p: 0.4 },
    blind: { from: 2, price: 1500, p: 0.5 },          // price：盲選一包的價錢，店主點頭前先用預設；from：第 2 輪一度回退到 6，主線驗收挪回 2（TUNING §3：W1 −0.5 照過）
    // ask：熟客委託（第 2 棒；NOTES-E2）。by＝每位熟客常帶的籤（照 C.regulars 的設定配：小魚玩黑膠第一年、阿芳咖啡店天天放＝近全新；阿凱嘴硬愛比首版、老陳慢慢補當年買不起的＝首版；
    //   大頭在酒吧放歌常碰到樂手、周姐以前顧唱片行認識的人多＝簽名）。perRound 只能是 1（一輪一件；check-content 擋）。
    //   from：第 2 輪一度回退到 8，主線驗收挪回 3（第一件在第 3、4 位之間；TUNING §3 量過）
    //   like：v8.3 T6（dev/v8/build/MAIN.md 第四輪；NOTES-E5）＝委託那一箱另外放兩張「像的」（同一箱的真卡：一張同年代、不同開頭；一張同開頭、不同年代），
    //     只看年代或只看開頭都是兩選一，年代＋開頭或 ▶ 試聽才唯一。像的是普通貨（原價能買、不算委託）。拿掉／false＝照 v8.2（只插目標）
    // ask.trivia：v8.6 Y4／Y8（dev/v8/build/MAIN.md 第七輪；NOTES-U11b；TUNING.md §8）＝委託開著的一趟（快照 run.v8.ask 帶著它）熟客冷知識改用的數字，有寫的鍵蓋過 C.trivia（ui.js TVV 讀這一趟的快照）：
    //   gap／maxTrip（v8.5 X11 的 2／5 搬過來）、w／wz（冷知識的權重；卡住的是這個，不是一趟上限）。放在 ask 底下＝跟著委託那條規則進快照（C.v8 頂層只准 on／rules／ui＋V8_SEC 那幾節，engine 測試 9527）；
    //   engine／sim 不讀它；v8 關（?v8=0、沒有快照）或委託關著＝C.trivia 原值
    ask: { from: 3, perRound: 1, by: { xiaoyu: 'mint', akai: 'first', datou: 'sign', afang: 'mint', laochen: 'first', zhoujie: 'sign' }, like: true, trivia: { w: 30, wz: 40, gap: 2, maxTrip: 5 } },
    // first：v8.2 S5（dev/v8/build/MAIN.md 第三輪；NOTES-E4）＝第一個市集固定組（C.waveC.stall.fair.first）裡換成唱片醫生的那一格（店裡唱盤：樂歷在錄音室那格照拿、在這一趟不加戰力，
    //   讓位最不傷；飲料攤要回聲望、倉庫是第一件免費配件、挖寶與算命是第一個市集的互動，都不換）。拿掉＝第一個市集照舊
    doc: { mint: true, max: 1, price: 2000, first: 'home' },   // 整新沿用唱片醫生「重壓」的 $2,000（C.waveC.stall.fair.doctor.press）
    ui: {
      // v18（店主 2026-12-27）：十一種新標籤；名字 ≤4 字（封面角落那行小字）
      tag: { first: '首版', mint: '近全新', sign: '簽名', color: '彩膠', heavy: '重量盤', r45: '45 轉', skip: '跳針', twin: '雙片裝', lyric: '附歌詞本', seal: '未拆封', pic: '圖膠', promo: '見本盤', obi: '側標', price: '標價貼紙', full: '頂點' },   // full＝牆上的頂點名盤（v16）：三種籤一次貼滿
      // v8.1 R5（NOTES-E3）：簽名剋中＝王牌的翻面條件（看穿／連剋兩手／同色比贏／聲望低）直接成立一次，照實寫（原句「剋中算看穿一次」只對看穿那種王牌對）。
      //   signNone／signDone＝唱片資訊那一行的另外兩種（engine v8TagInfo 照 v8SignState 換）：王牌不會翻面、這場王牌已經翻過（含上一場留下來的）
      fx: { first: '剋中多扣 {hit}，被剋多扣 {pen}', mint: '被剋少扣 {cut}，剋中少扣 {pen}', sign: '剋中，名盤翻面',
        color: '三派星數同最高，固定扣 {n}', heavy: '必定剋得動，剋中少扣 {pen}', r45: '每場第一手 +{star} 星，之後少 {pen} 星', skip: '剋中扣兩次，被剋也扣兩次',
        twin: '一場可連出兩次，每次都變舊', lyric: '抽上台那一手，看出他說的真假；少 {pen} 星', seal: '第一次播 +{star} 星，播過就拆封；未拆是 NEW，賣兩倍', pic: '+{star} 星，每出一次舊兩級',
        promo: '剋中聲望 +{heal}，不能賣或換', obi: '同派比星贏，多扣 {hit}；被剋後，這一場失效', price: '剋中多拿 ${cash}，打贏才給；賣價減半', full: '剋中多扣 {hit}、名盤翻面，被剋少扣 {cut}' },
      // 店長私藏的一般唱片（一張三個標籤）：只有好處，沒寫的＝跟上面那句一樣
      fxGood: { first: '剋中多扣 {hit}', mint: '被剋少扣 {cut}', heavy: '必定剋得動', r45: '每場第一手 +{star} 星', skip: '剋中扣兩次', twin: '一場可連出兩次', lyric: '抽上台那一手，看出他說的真假', pic: '+{star} 星', promo: '剋中聲望 +{heal}', obi: '同派比星贏，多扣 {hit}', price: '剋中多拿 ${cash}，打贏才給' },
      fullNo: '剋中多扣 {hit}，被剋少扣 {cut}',                 // 頂點名盤：王牌不會翻面、這場已經翻過
      signNone: '你的名盤不會翻面，無效',
      signDone: '這場翻過面了',
      chip: '{name} {d}',
      // v8.2 S6（NOTES-E4）：結果框／這場紀錄那一行只在那手真的因簽名翻面時出（engine 在那手 log 的 tag、st.last.tag 記 flip）；原句「簽名：算你看穿」只對看穿那種王牌對
      signLine: '簽名：名盤翻面',
      fullLine: '頂點：名盤翻面',                             // v16 牆上的頂點名盤：剋中那手王牌也翻面
      tipTag: '封面角落的小字，是這一張的來歷。',
      infoLine: '{name}：{fx}。',
      blind: '盲選',
      blindBuy: '買下拆開',
      blindDec: '{n} 年代',
      blindPop: '流行',                                      // v8.1 R3（NOTES-E3）：盲選第二個詞找不到曲風箱（只標流行、沒有對得上的箱子）時寫的詞；不寫店長推薦那類策展箱
      blindNext: '{attr}其次',                               // v8.2 S2（NOTES-E4）：兩包第三個詞（最高那一色）一樣時，兩包都改寫成第二高那一色（{attr}＝屬性全名）；engine blindView 代入
      // v8.2 S2／S4（dev/v8/build/MAIN.md 第三輪；NOTES-U5）：新進那箱抽屜兩包並排，中間直寫 blindOr；買一包＝另一包老闆收回（blindBack 吐司）。
      //   拆開帶籤＝「進包包」那句後面接唱片資訊那一行（infoLine，engine v8TagInfo 給）；戰利品收下帶籤那張＝tagGot（{line}＝同一行）
      blindOr: '二選一',
      blindBack: '另一包老闆收回了。',
      tagGot: '《{album}》進背包・{line}',
      ownerBlind: '新進那箱有兩包盲選，挑一包，拆了才知道是哪張。',
      docMint: '整新',
      docLine: '要上場的也能整新。',                          // v8.2 S5（NOTES-E4）：v8 整新開著時，醫生開場那句（C.waveC.fairLines.doctor，原句不改）後面多這半句
      // v8.1 R1（dev/v8/build/MAIN.md 第二輪；NOTES-U4）：唱片醫生第三顆鈕「整新」＝清潔墊上那張變近全新（stalls.js doctorBody／mkEffects 代入；{tag}＝籤名、{n}＝錢、{fx}＝近全新的效果句照快照）。
      //   docMintSub＝鈕下那行（亮的時候）；docMintHas／docMintAce／docMintMax＝灰的原因（已經是近全新／王牌／這一攤整新過）；docMinted＝面板那行；docMintDone＝整新完那句吐司。
      //   換掉首版／簽名先問：沿用委託換籤那兩句 askSwap／askSwapGo
      docMintSub: '這張變成{tag}',
      docMintBtn: '整新（${n}）',
      docMintHas: '已經是{tag}了',
      docMintAce: '名盤不帶籤',
      docMintMax: '這次只能整新 {n} 張',
      docMinted: '整新好了：{tag}',
      docMintDone: '《{album}》變成{tag}：{fx}。',
      // 委託（第 2 棒；SPEC §4、§6.4）。{dec}＝年代那個詞（blindDec 代入，例「70 年代」）、{bin}＝箱子中文全名、{ini}＝藝人名第一個字／第一個字母（大寫）、
      //   {name}＝熟客名字、{tag}／{from}＝籤名、{album}＝專輯名。engine askView 代好給畫面（lines）。每位熟客自己的講法在 askBy（check-content：open／openMute 要有 {dec}、hint 要有 {bin}、ini 要有 {ini}；v8.2 S1）
      askMore: '還有呢？',                                   // 聊天面板第二段之後的鈕（再點一次＝講名字開頭）
      askBar: '委託：{dec}的{bin}',                          // 來客畫面「下一位」上面那條細條
      askBar0: '委託：{dec}的唱片',                          // v8.2 S1（NOTES-E4）：細條還沒聽到第二段（哪一箱）時的寫法（只有年代；engine lines.bar0）。聽過第二段＝askBar
      askGive: '交給老闆',                                   // 買到時的確認：交
      askKeep: '先留著',                                     // 買到時的確認：留著
      askPick: '挑一張換成{tag}',                            // 換籤面板標題
      askSwap: '這張已經是{from}，要換成{tag}嗎？',          // 換籤：挑到已經有籤的那張先問
      askSwapGo: '換成{tag}',                                // 換籤：先問的那一下，確定的鈕（第 4 棒畫面二）
      askDone: '《{album}》換成{tag}：{fx}。',                // 換好的吐司（v8.2 S4：帶那種籤的效果句，跟整新 docMintDone 同一種寫法；{fx}＝engine v8TagInfo）
      ownerAsk: '熟客有事找你，點他看看。',                  // 第一次有委託：舞台上老闆那句泡泡
      // v8.2 S1（dev/v8/build/MAIN.md 第三輪；NOTES-E4）：三段線索由寬到窄＝open 試聽＋年代（▶ 跟著這一句）→ hint 哪一箱 → ini 樂手名字開頭。
      //   openMute＝靜音或沒有試聽時的第一段（只講年代、不提「聽」）。只用 year、bin、artist 三個欄位（熟客知識只講查得到的）
      askBy: {
        xiaoyu: { open: '我一直在找這張，你聽聽看，好像是 {dec}的。', openMute: '我一直在找一張 {dec}的唱片。', hint: '應該是放在{bin}那箱吧。', ini: '我只記得樂手名字是「{ini}」開頭。',
          got: '這張就是{name}在找的。交給老闆轉給她？', thanks: '謝謝你！你挑一張，我拿{tag}的跟你換。', kept: '你也喜歡喔？那你先留著聽！', lapse: '沒找到也沒關係啦，我下次自己再來翻。' },
        akai: { open: '幫我找一張，你先聽聽看，{dec}的。', openMute: '幫我找一張 {dec}的唱片。', hint: '在{bin}那箱，這個我記得很清楚。', ini: '樂手名字是「{ini}」開頭，這個我確定。',
          got: '這張就是{name}在找的。交給老闆轉給他？', thanks: '謝啦。你這張……我拿{tag}的跟你換。', kept: '你要留著喔？好啦，算你識貨。', lapse: '算了，我自己再找。' },
        datou: { open: '有一張我一直找不到，你聽一下，{dec}的東西。', openMute: '有一張我一直找不到，{dec}的東西。', hint: '我記得是放在{bin}那箱。', ini: '樂手名字……「{ini}」開頭，對，就是這個。',
          got: '這張就是{name}在找的。交給老闆轉給他？', thanks: '太好了！你挑一張，我拿{tag}的跟你換。', kept: '你也要喔？那下次借我放一下。', lapse: '先不用了，我再問問別人。' },
        afang: { open: '店裡想放這張，你幫我聽聽看，應該是 {dec}的。', openMute: '店裡想放一張 {dec}的唱片。', hint: '大概在{bin}那箱。', ini: '樂手的名字，好像是「{ini}」開頭。',
          got: '這張就是{name}在找的。交給老闆轉給她？', thanks: '謝謝你。挑一張吧，我拿{tag}的跟你換。', kept: '你也喜歡？那你留著，我再找找。', lapse: '沒關係，店裡先放別的。' },
        laochen: { open: '這張我找了好多年，你聽聽看，是 {dec}的。', openMute: '有張 {dec}的唱片，我找了好多年。', hint: '照理說該在{bin}那箱。', ini: '樂手名字是「{ini}」開頭，我只記得這個。',
          got: '這張就是{name}在找的。交給老闆轉給他？', thanks: '真是謝謝你。挑一張，我拿{tag}的跟你換。', kept: '你留著也好，好唱片有人聽就好。', lapse: '不急，我慢慢找就好。' },
        zhoujie: { open: '幫我留意一張，你先聽聽看，{dec}的。', openMute: '幫我留意一張 {dec}的唱片。', hint: '照理會放在{bin}那箱。', ini: '樂手名字「{ini}」開頭，其他就看你了。',
          got: '這張就是{name}在找的。交給老闆轉給她？', thanks: '謝了。挑一張，我拿{tag}的跟你換。', kept: '你要留著？眼光不錯。', lapse: '找不到就算了，下次有緣再說。' }
      }
    }
  };
  C.v8Tag = '新';

  // ===================================================================
  // v9（規格 dev/v9/SPEC.md；施工筆記 dev/v9/build/NOTES-*.md）。這一節只放 v9 的開關與數字，既有的鍵一個都不動。
  //   底座（NOTES-BASE）只放骨架：規則一條都還沒有（rules 是空的）＝engine v9Of 回 null＝run.v9 不存在＝存檔與 sim JSON 跟改版前逐位元相同（dev/v9/build/t9.sh）。
  //   三塊，兩種：
  //     duel（對決線；SPEC 第 1 節、1-3 的形狀）、tal（天賦線；SPEC 第 3 節）＝規則類。rules＝{規則名: 布林}，同一塊的其他鍵＝那一塊的數字；
  //       那一塊的畫面字放 ui（例 C.v9.duel.ui；比照 C.v7.ui／C.v8.ui）：ui 不進快照，畫面直接讀。
  //       誰讀：只有 engine.v9Of(content, opts) 讀這兩塊（單一入口）。開新的一趟時把「開著的規則＋那一塊的數字」拍快照進 run.v9（序章那一趟也寫；序章那一場本身沒有）、
  //       fightSetup→startDuel 把 duel 那一塊帶進 duel.v9（序章那場、有劇本、切磋不帶）。之後引擎與畫面一律讀快照（engine v9On／v9Get／v9Num），不回頭讀 C.v9：
  //       沒有快照（?v9=0、舊存檔打到一半、切磋）＝現在的規則與現在的畫面。一塊裡一條規則都沒開＝那一塊不進快照；兩塊都沒有＝沒有快照。
  //     plant（盆栽線；SPEC 第 4 節）＝畫面類。不進快照、不進引擎、不進模擬；畫面直接看 C.v9.plant.on。
  //   on:false＝整節沒有任何程式讀（總開關；網址與 sim 也開不了）。規則名在網址與 sim 帶命名空間：?v9=0 全關、?v9=all 全開、?v9=duel.raise,tal.fav 只開列出的、
  //     ?v9=duel＝對決那一塊全開；sim.mjs --v9 off|all|duel.raise,tal（--patch 之後套）。規則名只用英數字（不能有「.」；同一塊裡不分大小寫不能重複：check-content v9Problems）。
  //   v9 多出來的隨機一律 hash01，不取對決亂數（每一手固定 8 個不變）。玩家看得到的新字標 tag「新」並登記 dev/v9/build/NEWTEXT.md（SPEC 總則 3）。
  // ===================================================================
  C.v9 = {
    on: true,
    // 對決線（SPEC 第 1 節「他舉一張，也可能換一張」；引擎這一棒的筆記 dev/v9/build/NOTES-DUEL.md）。rules 裡的每一條引擎都做完了才放進來；
    //   board（新牌桌畫面）是畫面那一棒的（dev/v9/build/NOTES-UI.md）。這一塊要 v7 的 a1（色背）＋a2（手上有才出得了）開著才有東西可以舉（check-content 擋）。
    //   raise    他舉一張：每一手他說要出的那張封套推高（view().raise＝eBacks 的第幾格）。照實＝真的出的就是舉的那張。照實率第 1–5 位照 honest 那張表（單一值），第 6 位起照原本的曲線
    //   may      也可能：一手最多一張封套掛「也可能」（view().may）。鐵則＝他真的出的那一張一定是舉的或掛著也可能的那一張。他照舉的出時，照 may.decoy（第幾位起 → 掛假的機會；hash01）掛一張假的
    //   noHalf   半指拿掉：抽到半指的那一手當明指（同一次抽句子的亂數）
    //   hideFrom 第 backs.hideFrom 位起才蓋一張（之前三張全亮）；舉的那張一定亮著
    //   noneFrom 第 hint.noneFrom 位起才有不舉牌的手（之前抽到的當明指）
    //   readFrom 「讀你上一手」第 read.from 位才開：start 起步、每位 +step，不超過原本的曲線
    //   first    第 first.guest 位第 first.hand 手一定照實、不掛也可能
    //   demo     新帳號第一趟（newRun 的 v9demo 旗標）第 demo.guest 位：第 fromHand 手起示範一次偷換（換成剋他舉的那一色的顏色）；手上沒有那一色就順延，過了第 toHand 手就不示範
    //   arc      聲望照 arc.hpAdd 那張表加（normal＝一般與菁英、boss＝傳說藏家；鍵＝第幾位）
    //   deck     整包輪流（店主 2026-12-22）：台上固定五張，出掉的放回卡池底、再從卡池頂抽一張；整趟都是這一條。開著＝沒有「挑五張上場」（C.lineup、v7 b3）、
    //            沒有「放過休息」（v7 b2）、沒有替補；耐聽照舊，只有換輪改回 deck.back 格（整包輪流一張一輪大約出兩次，照原本回 3 格＝永遠聽不膩；
    //            0／1／2／3 格量過：dev/v9/build/MEASURE.md「整包輪流」）；唱片袋側袋改成手牌多一張（v7 relics 本來就寫好的那一組）。engine deckOn 那一段
    //   mix      對手換花樣（店主 2026-12-22：「對手如果一直出一樣的類型很無聊 所以有可能是 雖然說出一樣 但可能會騙人 或 一直出不一樣 但也在騙人 實際上還是出一樣」）。
    //            每一手他有三種說法：echo＝說跟上一手說的同一種、swap＝說不同的（這一手很愛騙：其實還是上一手出的那一種）、vary＝照抽。p＝這一手走 echo／swap 的機會，
    //            echo＝那裡面走「說一樣」的份（每 keep 手換一次花樣）；trick／vary＝騙的機會乘幾倍（乘在 1−照實率上），cap＝一手最多騙到這麼多（一半：再怎麼看都不會八成是騙的）。
    //            另外照實的不連著三手出同一種；他手上三張同一色就先換一張別色的上來。engine「換花樣」那一段（mixAt、mixMove、mixWeights、mixDraw）
    //   noCap    不限手數（店主 2026-12-22「取消六手的限制」）：打到有人聲望歸零；他出掉的那張（王牌以外）回他牌堆底、輪到再抽上來。沒有數字
    //   board    新牌桌畫面（duel.js .dl.v9b；引擎不讀、沒有數字）：要 raise 也開著（engine v9Raise）才畫；關掉＝規則照新的、畫面用舊的（除錯用）。序章那一場看這一趟的 run.v9
    duel: {
      rules:  { raise: true, may: true, noHalf: true, hideFrom: true, noneFrom: true, readFrom: true, first: true, demo: true, arc: true, board: true, deck: true, mix: true, noCap: true, tell: true, kin: true },
      // tell（2026-12-23；店主「確保流程順利 好玩有趣」；裁定 RULINGS 103 起）：嘴巴講的可能唬你，手上做的騙不了人——「他做了什麼」的提示句（C.hintAct）只在他照實出的那一手出現；
      //   p＝照實的那一手有多少機會用這種句子（0.45：這種句子出現的次數跟以前一樣多，大約五手一次，差別是現在它一定是真的）。
      //   另外每一句只配得上的唱片才用（C.hintFit）：工業噪音不會再配「早餐店的收音機，天天在放這首」、江蕙不會再配「這張只壓了三百張」。他出什麼、騙不騙，一個都沒動
      tell:   { p: 0.45 },
      // kin（2026-12-23，RULINGS 110）：客人掏出來的唱片像他這個人——音響發燒友拿爵士與古典、地下樂團吉他手拿台灣日本搖滾（清單＝C.guestKin；手挑的七張在第 1–5 位照舊先出）。只換哪一張，星數照舊；難度量過沒變
      // honest、may.decoy、read.start／step、arc.hpAdd：量尺那一棒照 SPEC 1-4 的尺調過（起點＝SPEC 1-3；每一輪的數字見 dev/v9/build/MEASURE.md）
      may:    { decoy: { 1: 0.35, 3: 0.5, 6: 1.0 } },          // 第幾位起 → 他照舉的出時，掛一張假「也可能」的機會（取不超過這一位的最大那個鍵）
      hint:   { noneFrom: 16 },
      backs:  { hideFrom: 11 },
      read:   { from: 6, start: 0.25, step: 0 },        // 第 6 位起讀你一直是 0.25、不爬到原曲線（可猜度：讀你高，也可能的真假就跟你上一手怎麼出綁在一起）
      first:  { guest: 1, hand: 1 },
      demo:   { guest: 1, fromHand: 2, toHand: 4 },
      mix:    { p: { 1: 0.5, 3: 0.7, 6: 0.8 }, echo: 0.55, trick: { 1: 2.0, 2: 1.25, 3: 1.05, 6: 2.2 }, vary: { 1: 0.4, 3: 0.45, 6: 0.5 }, cap: 0.5, keep: 3, same: 4 },   // same＝同一種連說到這麼多手，下一手手上有別種就換一種說
      deck:   { back: 1 },                              // 整包輪流：換輪時每張唱片的耐聽回幾格（一整輪沒出過的照樣回滿）；規則卡 ui.deckWear 的數字要一樣
      honest: { 1: 0.75, 2: 0.62, 3: 0.48, 4: 0.50, 5: 0.50 },
      //   arc：第 1–5 位（易、走多遠 v9label）＋第 6–10 位每位 +2、第 11–100 位 +4（讀你壓低之後把 v9label、v9reader 拉回原本的深度）。
      //     上場制的時候第 6–100 位都是 +4；整包輪流之後重量過：第 6–10 位包包還薄、弱的那幾張也會輪到＝比較難，減 2；第 16 位起台上永遠有五張可以挑＝比較好打，加 2。
      //     換花樣上線之後他騙得比較勤、會讀的那支從 38 掉到 32，第 16 位起加的那 2 收回來（回到 34 上下，原本 35；場也短一點）。
      //     這張表一位一個鍵（engine guestV9），第 101 位起回到原本的曲線
      arc:    { hpAdd: (() => { const normal = { 1: 4, 2: 4, 3: 7, 4: 7 }, boss = { 5: 5 }; for (let d = 6; d <= 100; d++) (d % 5 ? normal : boss)[d] = d <= 10 ? 2 : 4; return { normal, boss }; })() },
      // 畫面字（不進快照；畫面直接讀）。tiers＝試煉階級在 v9 的一趟換掉的名字與那一行（鍵＝C.trial.tiers 原本的名字；engine trialTiers(content, run) 會換好）：
      //   原本「話少」（只說一半的提示多 10%）在 noHalf 開著時沒有東西可以加，效果改成他偷換牌的機會多一成（engine trialGuest）；
      //   「不說」字不動，效果改成不舉牌的手多、而且第 6 位就有
      //   新牌桌（board；dev/v9/build/NEWTEXT-duel.md 畫面那一段）：raise＝舉的那張封套上緣的小旗、may＝掛著也可能那張的小旗；
      //   word＝手牌屬性標底下的詞（engine v9Tag 的 win／hard／tie／lose；'unk'＝蓋著那張，用 C.v7.ui.backHidMark「？」）；
      //   讀屏（SPEC D20）：raiseAria／mayAria 接在他那一排的讀屏字後面（{a}＝屬性全名）、wordAria／wordMayAria 接在每張手牌的讀屏字後面（{w}＝詞）
      //   打開一張牌（Open；SPEC D5、D6）：go＝右欄黑色大鈕（全畫面唯一會出牌的）、alt＝右欄上面那兩顆小鈕的標（點了只換屬性、不出牌）、
      //     zero＝最慘那一下會見底時，你的聲望條旁那顆橘底小籤（也接在大鈕的讀屏字後面）
      //   揭曉（Reveal；SPEC D7）：said＝他偷換那一手，他那張封面左上角的小標「他說 冷門」（屬性另外接、劃掉）；stamp＝他唬你（沒被你看穿）那一手蓋在他那張封面上的橘章
      ui: {
        tiers: { 話少: { name: '手快', text: '客人更常偷換唱片。' } },
        raise: '他說要出', may: '也可能',
        // 三張都掛字（店主 2026-12-22「然後這是啥意思？」「他說要出 也可能硬蕊 也可能冷門？」）：由左到右固定排 舉的 → 也可能 → 不出的；raiseTail／mayTail 接在小旗後面，單看小旗也讀得通
        //   （打開一張牌時封套變小，只寫前半）；out＝這一手不會出的那幾張、any＋anyTail＝他什麼都沒說的那一手（三張都有可能）；outAria＝讀屏（{a}＝不出的那幾張）
        raiseTail: '這張', mayTail: '出這張', out: '這張不出', any: '可能', anyTail: '出這張', outAria: '不出的是{a}',   // out：原本「這手不出」，跟左邊「他說要出這張　經典」並排時像在講反話（八個試玩的人六個卡住），改成跟左邊兩張同一種說法
        // 點他那三張封套（v12 主線補）：跳一句這張是什麼、唱片上哪一排字在講它。up＝他說要出的（up1＝他只掛一張、唱片上只有一排字）；虛線那張用 tips.may 同一句；no＝不出的；any＝他什麼都沒說的那一手
        backTip: { up: '他說要出這張。唱片上排的字就是對它。', up1: '他說要出這張。唱片上的字就是對它。', no: '這張他這一手不出。', any: '他沒說要出哪一張，哪一張都有可能。' },
        cheatMay: ['虛線的唱片', '他可能偷換成它'],         // 牌桌小抄多一行（這一手有虛線那張才出）
        noSay: '他沒說，自己猜',                         // 他什麼都沒說的那一手（第 16 位起）：台上沒有「剋他／被剋」那排字，原地寫這句
        word: { win: '剋', hard: '難剋', tie: '平手', lose: '被剋' },   // 店主 2026-12-29：「剋 被剋 平手 這樣比較清楚」（原本 剋他／比星）； hard＝顏色剋得到，但他這張可能高你 2 星以上（engine v9Tag）
        raiseAria: '他說要出{a}', mayAria: '也可能{a}', wordAria: '他說要出：{w}', wordMayAria: '也可能：{w}',
        go: '出這張', alt: '或改出', zero: '可能歸零',
        // v12（店主 2026-12-23；dev/v9/build/NEWTEXT-duel.md「v12・D 線」）。
        //   worn＝打開一張聽膩的，屬性標旁邊那顆小籤（{from}{to}＝原本幾星、現在幾星）；wornOther＝現在選的不是被扣的那一種時，前面多寫是哪一種
        worn: '{from}→{to} 聽膩', wornOther: '{a} {from}→{to} 聽膩',
        // 結果那句話（duel.js clashText；只有新牌桌，舊規則照舊寫 C.duelText 那幾句）：bluffSaid／sawSaid＝他說一種、出另一種（或出的還是同一種）；
        //   sawGap＋gapRule＝猜對他要唬你、可是他高你 {n} 星剋不動（第一行只留「冷門剋經典」）；zeroHit＝被剋，防塵套整個擋掉
        bluffSaid: '他唬你！他說{hint}，出的是{e}。', sawSaid: '你看穿了！他說{hint}，出的是{e}。',
        sawGap: '你猜對了他要唬你，可惜他高你 {n} 星。', gapRule: '{a}剋{b}，剋不動。', zeroHit: '擋下來了，不扣。',
        // 結果框的帳（duel.js ledgerOf）：大字＝第一顆（底數）＋後面每一顆。you／he＝剋中扣你那張的星、被剋扣他那張的星；gap＝比星數扣差額；full＝經典流扣整張；same＝一樣大（底數 0、只有加減）；
        //   plus＝星數裡已經含的加星；其餘是每一項的名字（數字自己接「 +2」「 −1」）；more＝對不起來時補的那一顆（正常不會出現）；start＝開打前就生效的配件（不是這一手扣的，寫在另外一行）
        sum: { you: '你 {n} 星', he: '他 {n} 星', gap: '差 {n} 星', full: '整張 {n} 星', same: '一樣大', plus: '（{list}）', atk: '品味', def: '底氣', eAtk: '他的品味', eDef: '他的底氣',
          feint: '被唬到', enc: '翻面', fac: '本派', cut: '少扣', ace: '名盤', more: '其他', noneP: '你 不扣', noneE: '他 不扣', start: '開打前　{t}' },
        // 品味、底氣小籤點了跳的那一句（{n}＝幾點）：你的兩句、他的兩句
        stat: { atk: '品味 {n}：你剋中他就多扣 {n}', def: '底氣 {n}：你被扣時少扣 {n}，最多擋一半', eAtk: '品味 {n}：他扣到你就多扣 {n}', eDef: '底氣 {n}：他被扣時少扣 {n}，最多擋一半' },
        said: '他說', stamp: '他唬你！',
        // v12 T-8 第一次遇到的事，老闆當場講一句（一手最多一則、一輩子各一次；不擋手的小泡泡）：duel.js firsts 列出這一手成立的、ui.js v12Firsts 挑第一則沒看過的併進 C.coachTips、tutorial.js queueTip 出。
        //   鍵＝id 去掉 tip_。lowB＝A 面播過了、B 面能播；alt1＝他只掛一張（底下只有一排字）；atkA／atkD＝他只有品味／只有底氣（分開記）；hid2＝蓋著的那張只剩兩種可能（掛著「也可能」的不會是他說的那一種），{list}＝那兩種；
        //   {n}＝台上幾張、聽膩少幾星、那張幾星（都照引擎）；mute＝他什麼都沒說的那一手（第 16 位起：台上的標籤整排不見、三張封套都掛「可能」）
        tips: {
          low: '聲望不多了，名盤還沒播。', lowB: '聲望不多了，B 面還沒播。',
          may: '他可能偷換成虛線這張。唱片下排的字就是對它。',
          swap: '他真的會換。上下兩排都沒寫『被剋』的，最穩。',
          alt: '上排沒有『剋』？打開這張，右邊能改出別種。', alt1: '沒有『剋』？打開這張，右邊能改出別種。',
          pool: '出掉的回背包最底下，再抽一張。台上一直是{n}張。',
          worn: '有黃點的快聽膩了。再出一次，下一位起少 {n} 星。',
          atk: '『品』：他扣你會多扣。『底』：你扣他會少扣。', atkA: '『品』：他扣你會多扣。', atkD: '『底』：你扣他會少扣。',
          tell: '嘴巴講的可能唬你，手上做的騙不了人。',
          six: '後面的客人，唱片顧得好，有 {n} 顆星的。',
          hid: '他剛拿的蓋著，三種都有可能。', hid2: '他剛拿的蓋著，{list}都有可能。',
          mute: '他不講了。看他手上那三張，挑最穩的。'
        },
        // v12 S-01、S-02 店裡老闆當場講的話（只有新牌桌的一趟；?v9=0 照 C.shopLines.nightIntro 四句）：night＝開店第一次那三句，依序圈頭像、錢、「下一位」（tutorial.js firstTime 的 steps：點哪裡都是下一句，最後一句才收）；
        //   won＝這輩子第一次打贏第 1 位回到店裡；low＝打贏回來聲望剩一半以下，跟他說哪裡能補（一趟一次；{hp}＝剩幾點、{n}＝再打贏幾位就有市集，都照引擎），lowNow＝市集就在眼前的那一次（ui.js v12ShopSay）；
        //   heal＝打贏回聲望那顆吐司；zero／zeroN＝點開底列「聲望」那張小卡，聲望那行右邊的灰字（{n}＝這一輪的說情＋備用的還剩幾次；用完了＝zero）
        //   規格寫的第三句是「輸了，這一趟就結束。」：引擎每一輪還有一次說情（同一張卡上就寫著剩 1 次），照事實改成「聲望歸零就輸了。」
        shop: {
          night: ['下一位在唱盤台等。點頭像看他的來頭。', '身上的錢現在就能花，先去箱子翻翻。', '準備好就按這裡。聲望歸零就輸了。'],
          won: '聲望會帶到下一位，打贏只補一點。',
          low: '聲望剩 {hp}。再 {n} 位就有市集，冬瓜茶能補。', lowNow: '先去飲料攤喝杯冬瓜茶。',
          heal: '打贏，聲望 +{n}', zero: '歸零，這一趟結束', zeroN: '歸零，還能再打 {n} 次',
          // v143：同一張小卡最後一行，聲望沒滿時改說怎麼補（ui.js fix12）：{n}＝打贏下一位回幾（一般客人／達人／藏家，照引擎）、{m}＝冬瓜茶回幾；fix0＝打贏這位不回；fixMk＝市集就在眼前、還沒去飲料攤
          fixK: '補聲望', fix: '打贏這位回 {n}，市集的冬瓜茶回 {m}', fix0: '市集的冬瓜茶回 {m}', fixMk: '飲料攤的冬瓜茶回 {m}'
        },
        // 整包輪流（deck；店主 2026-12-22）：pool＝王牌格上面那一疊的字（張數另外寫在唱片圓標裡）、poolAria＝它的讀屏字；
        //   deckRule＋deckWear＝規則卡那一段（換掉「挑五張上場」與「休息 n 手」；deckWear＝耐聽那句，數字照 C.wear.grooves 與 deck.back）；deckGotN＋deckGot＝領獎時聽膩那行小字（整包輪流常常一場膩好幾張：同一層的併成一句，三張以上寫第一張與張數；沒有板凳可以休了、冬瓜茶一杯只回滿一張）、
        //   deckDoc＝唱片醫生整新那半句（換掉 C.v8.ui.docLine「要上場的也能整新」）；trySec／tryDeck／tryDeckSub＝試玩面板第一顆、tryBack＝「換輪回耐聽」那顆的小字（只有預覽站有）
        pool: '背包', poolAria: '背包還有 {n} 張',
        deckRule: '固定五張，出一張，補一張。', deckWear: '出 5 次少 1 星。換輪回 1 格，冬瓜茶回滿一張。', earNote: '小黑點：還能出幾次才聽膩（最高那個屬性少 1 星）。',   // v12 S-16：規則頁左邊有小標「台上」「聽膩」了，句子裡不重複寫
        deckGotN: '《{album}》等 {k} 張聽膩了（−{n}）', deckGot: '，冬瓜茶能回滿一張',
        deckDoc: '常出的也能整新。',
        // 開打換一張（樂歷 Lv 3；店主 2026-12-23；duel.js swapOn／swapTap、dev/v10/SPEC-swap.md）：swapTag＝背包那一疊下緣的側標（swapTagSm＝台上 6、7 張、那一疊縮成一小條時）、swap＋swapSub＝打開台上一張時大封面右上角的鈕、
        //   swapRule＝規則卡多的那一句（這一趟有這個獎勵才寫）；swapPool（那一疊點得動時後面接 swapPoolTap）／swapAria／swapDone＝讀屏（{n}＝背包幾張、{t}＝藝人《專輯》（自帶書名號）、{a}{s}＝屬性與星數）；trySwap*＝預覽的試玩面板
        swapTag: '可換一張', swapTagSm: '背包可換', swap: '換掉這張', swapSub: '從背包抽',
        swapRule: '出第一張前，可換掉台上一張，一場一次。',
        trySwapSec: '之前改的：樂歷 Lv 3', trySwap: '開打換一張台上的唱片', trySwapSub: '直接開打。打開一張，右上角就能換掉', trySwapGo: '打開台上一張，右上角可以把它換掉。',
        swapPool: '背包 {n} 張，可換掉台上一張', swapPoolTap: '，點了打開星數最低的', swapAria: '換掉{t}，從背包抽一張上來，一場一次', swapDone: '換好了，抽到{t}，{a} {s} 星', swapOk: '換好了',   // swapOk＝那顆鈕的位置停一下的看得見的那一句
        trySec: '輪流上場', tryDeck: '帶唱片上場：10 張＋名盤', tryDeckSub: '五張在台上、五張在背包，出一張補一張', tryBack: '換輪每張回 {n} 格、整輪沒出的回滿',
        // 規則卡六行底下補的那一句（SPEC 1-5 第 2 點；換掉 v7 的 ruleBacks／ruleBacksHide。六行本身不動）：v9 新牌桌的一趟才寫（ui.js v9RuleLine）
        rule: '上排對他說的，下排對『也可能』；他只會出這兩張。'
      }
    },
    tal:   { rules: {} },   // 天賦線之後往這裡加（SPEC 第 3 節）
    plant: { on: false }    // 盆栽線（畫面層，不進快照）
  };
  C.v9Tag = '新';
  // v12 R 線・揭曉與打擊感的字（標 新；duel.js 讀 U9.feel；登記 dev/v9/build/NEWTEXT-duel.md「v12 揭曉與打擊感」）
  //   pack*＝D-14 點背包那一疊的小卡：packLine 規則一句、packLeft 底下那排唱片的標（{n}＝幾張）、packEmpty 背包沒有別的唱片時、packMore 排不下時最後一格（／＝換行）、packTap／packCell＝讀屏（{t}＝藝人《專輯》、{a}{s}＝最高那個屬性與星數）
  C.v9.duel.ui.feel = {
    packLine: '出掉的回背包底，再抽一張。', packLeft: '背包裡的 {n} 張（不照順序）', packEmpty: '背包空了，出掉的直接回台上。', packMore: '還有／{n} 張',
    packTap: '，點了看還有哪些', packCell: '{t}，{a} {s} 星',
    // D-13 平手：連續第 2 次平手起，客人在舞台上冒一句（不擋手、不用點，你出下一張才收）。tie 輪流講、同一場不重複；tieSame 只在兩邊真的出到同一張唱片時講
    tie: ['喔？你也聽這種？', '半斤八兩。', '再來。', '這樣下去要打到關店。'], tieSame: '你也有這張？',
    // D-15 一趟各一次（不擋手、不用點；每一句在最矮、最窄的手機上都要一行寫完，兩行會蓋住他的臉）：tg 有人翻出 C.v9EggTg 那張；boss 藏家出他那張 7 星、而且不是你序章選的；sale 特價區的唱片贏了他 5 星以上的經典；
    //   same 兩邊同一手出到同一位藝人（{a}＝名字；一行寫不下用 sameLong）；cat 翻開硬蕊 5 星以上，櫃檯那隻貓躲起來
    tg: '寫二十首爵士放克，一首也沒有。', boss: '眼熟嗎？你那天沒選。', sale: '特價區的贏了。一年才這麼一次。',
    same: '……你也帶了{a}？', sameLong: '……你也帶了？', cat: '貓又躲進去了。',
  };
  C.v9EggTg = 'throbbing gristle|20 jazz funk greats';
  // v10 王牌融進牌桌（店主 2026-12-22「現在的王牌模式無法融入遊戲…」；規格 dev/v10/SPEC.md、裁定 dev/v9/build/RULINGS.md 63 起；引擎＝assistCfg 那一層覆蓋）。
  //   ⚠⚠ on 關掉（畫面 ?v9=0、sim --v9 off 也會關）＝王牌整套回到 C.assist／C.v7.flip（名單、能力、翻面、教學第六手丟 7 星）。這一塊不進快照：進行中的一趟下一場開打就換過來。
  //   list  每派十張：第一張＝老闆在開場送你的那一張（跟 C.aces 同一張，從教學一路帶下去）；其他九張＝打贏傳說藏家送的（give）。keep＝退出名單、但舊存檔已經帶著的照樣能用
  //   abil  六張都是「這一手就看得到」：回聲望、封住他說要出的那張（重說）、剋得動、拿走他手上最大的、掀開他真的要出的那張。text＝大封面上那句（一句話；數字要跟 params 一樣，check-content ace10Problems 驗）；short＝王牌格下緣那一行（≤6 字）
  //   flip  A 面、B 面（每一張同一條）：這一場第一次看穿他（用王牌之前也算）＝翻到 B 面、可以再用一次；lvHit＝Lv1／2／3 用 B 面那一手剋中多扣幾（都是 0＝升級不加東西；立功照記在 save.aceXp、畫面不寫 Lv）；read＝他照實出、但你讀對他想躲的那一手也算看穿；open＝王牌掀開來看的那一手算不算（不算）
  // ===================================================================
  C.v9.ace = {
    on: true,
    list: {
      hall: ["radiohead|ok computer", "bob marley & the wailers|exodus", "miles davis|kind of blue", "張雨生|口是心非",
        "michael jackson|thriller", "guru|jazzmatazz, vol. 1", "濁水溪公社|台客的復仇", "robert johnson|king of the delta blues singers", "kraftwerk|trans-europe express", "buena vista social club|buena vista social club"],
      pearl: ["barney wilen|zodiac", "高柳昌行|eclipse-侵蝕", "beyond|再見理想", "生活向上委員会|生活向上委員会ニューヨーク支部",
        "black renaissance|body, mind and spirit", "陳達|民族樂手陳達和他的歌", "fraction|moon blood", "ukandanz|yetchalal", "charles dodge|earth's magnetic field", "otha turner & the rising star fife & drum band|everybody hollerin' goat"],
      heresy: ["swans|filth", "einstürzende neubauten|kollaps", "discharge|hear nothing see nothing say nothing", "零與聲音解放組織|z.s.l.o.",
        "非常階段|蔵六の奇病", "peter brötzmann|machine gun", "ryoji ikeda|+--", "pierre henry|variations pour une porte et un soupir", "death grips|exmilitary", "jonathan nott|ligeti: atmosphères - lontano"]
    },
    keep: ["les rallizes dénudés|'77 live"],
    cutin: true,   // 名盤發動時演「甩出唱片」（cutin.js；店主 2026-12-31「先這個動畫吧」，三十張都套）、放歌名那一首（play）。拿掉＝退回金底字條
    cutSrc: ['hall', 'pearl', 'heresy'],   // 這幾派演的時候寫原文歌名（src；店主 2026-12-31「經典歌用原文寫看看」→ 三派都寫）；abil 的 cut＝大字另外寫法（「|」斷行）；拿掉＝全部寫中文名字。中文歌本來就是原文
    // 給片（店主 2026-12-30「應該是每打贏一次傳說藏家就給一張專輯 當下可以選擇換卡 然後未來玩家開局選流派後可以選不同專輯」）：打贏傳說藏家一定送一張還沒有的名盤——先給這一趟這一派的，收齊了才給別派；
    //   開打前那一頁看得到是哪張、當場選「換這張」或「先帶原本的」；之後只有開局（選流派那一頁）換得了。解鎖別派照舊：他那張 7 星＝那一派的第一張。拿掉＝名單上的一開始都有
    give: true,
    first: { hall: "michael jackson|thriller", pearl: "fraction|moon blood", heresy: "discharge|hear nothing see nothing say nothing" },   // 那一派只有第一張的人，第一次拿到的固定這一張（一句話就懂的先來）；之後不照順序
    openAt: 1,        // 第幾位客人開場，台上就是開局那五張（老闆送的；店主「教學送的後來也沒有出現在遊戲裡」）。拿掉＝照舊洗
    // 名字＝那張專輯裡的一首歌（店主 2026-12-31 在「名盤取名」那一頁自己挑的；侵蝕、紐約支部＝專輯名）。src＝歌名原文（名字本來就是原文的不寫），畫面寫在名字旁邊〈〉；整排拿掉＝不顯示
    abil: {
      "radiohead|ok computer": { id: 'okc-airbag', name: '業力警察', src: "Karma Police", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/46/21/35/46213520-da4a-1806-0c59-5ca6ad008b4e/mzaf_5277404092043261430.plus.aac.p.m4a', text: '補回 3 到 5 聲望。', short: '補回聲望', timing: 'hand', op: 'heal', params: { n: 3, back: true, cap: 5 }, hold: null },
      "bob marley & the wailers|exodus": { id: 'exodus-lights-out', name: '話真多', src: "So Much Things to Say", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/94/7d/6d/947d6db0-0143-b216-5676-5825462824bb/mzaf_13465981983207583767.plus.aac.p.m4a', text: '他說的不准出，改說實話。', short: '他得換一張', timing: 'hand', op: 'resay', params: { honest: true }, hold: null },
      "barney wilen|zodiac": { id: 'zodiac-borrow', name: '天秤座', src: "Balance", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview116/v4/9b/41/43/9b414393-75d5-bcfa-379c-fe717306375a/mzaf_15780017037515552391.plus.aac.p.m4a', text: '下次必定剋得動，照較高的星數扣。', short: '一定剋得動', timing: 'hand', op: 'theirStar', params: { stay: true }, hold: null },
      "高柳昌行|eclipse-侵蝕": { id: 'takayanagi-erode', name: '侵蝕', yt: { id: 'm1F7Hs87C4g', at: 1410 }, text: '拿走他最大的一張，再扣 3 聲望。', short: '拿走 1 張', timing: 'hand', op: 'deckCut', params: { n: 1, hit: 3 }, hold: null },
      "swans|filth": { id: 'filth-expose', name: '對還是錯', src: "Right Wrong", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/27/95/51/2795515f-97b4-cdc3-4f1a-4e90fcd03034/mzaf_5783600331847922704.plus.aac.p.m4a', text: '掀開他要出的唱片。', short: '看他出哪張', timing: 'hand', op: 'reveal', params: { open: true }, hold: null },
      // v188 六張新的（規格 dev/v10/SPEC-six.md）
      "miles davis|kind of blue": { id: 'kob-so-what', name: '那又怎樣', src: "So What", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/79/c0/14/79c01421-eb80-cc91-f85d-d5d19e0df7ba/mzaf_13543626106591155064.plus.aac.p.m4a', text: '下次被扣，少扣 3。', short: '少扣 3 點', timing: 'hand', op: 'guard', params: { stay: true, max: 3 }, hold: null, fact: '開場曲〈So What〉＝那又怎樣。' },
      "張雨生|口是心非": { id: 'chang-two-faced', name: '口是心非', song: true, text: '這一手，平手也算剋中。', short: '平手也算', timing: 'hand', op: 'tieHit', params: {}, hold: null, fact: '同名曲〈口是心非〉：他嘴上說的跟實際出的不一樣，你也有兩種屬性能贏他。' },
      "beyond|再見理想": { id: 'beyond-selffund', name: '再見理想', song: true, play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/5d/f6/5c/5df65c79-1dcd-8421-09b5-4b7afb27340e/mzaf_2218767005554643779.plus.aac.p.m4a', text: '從背包挑一張上台，這一手多 2 星。', short: '自己挑', timing: 'hand', op: 'fetch', params: { star: 2 }, hold: null, fact: '出道前自己出錢錄、以卡帶發行。' },
      "生活向上委員会|生活向上委員会ニューヨーク支部": { id: 'seikatsu-ny', name: '紐約支部', yt: { id: 'Fz8ZLWEM7_Y', at: 60 }, text: '同屬性兩張齊出，星數相加，最多 7 星。', short: '兩張一起', timing: 'hand', op: 'duo', params: { cap: 7 }, hold: null, fact: '梅津和時、原田依幸 1975 年在紐約跟當地樂手一起錄下的一張。' },
      "discharge|hear nothing see nothing say nothing": { id: 'hnsnsn-hear-nothing', name: '人間煉獄', src: "A Hell on Earth", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/2a/b8/12/2ab81237-a1bd-7556-40e2-1484cdac9be2/mzaf_16444574885620765581.plus.aac.p.m4a', text: '下次剋中爆音，扣兩倍。', short: '剋中兩倍', timing: 'hand', op: 'boom', params: { stay: true }, hold: null },
      "零與聲音解放組織|z.s.l.o.": { id: 'zslo-zero', name: '無意識鋼鐵位移', yt: { id: '_eNWzKDiPSw', at: 1900 }, src: "Out of Conscious-Steel-Displacements", cut: "Out of|Conscious-Steel-|Displacements", text: '他這一手只剩 1 星。', short: '他剩 1 星', timing: 'hand', op: 'eOne', params: {}, hold: null },
      // 三十張名盤的另外 18 張（店主 2026-12-30「這10張定案」；名單與故事 dev/v10/LIST-30.md、規則 RULINGS 605 起）。經典＝撐得久、冷門＝讓他落空或借別人的、硬蕊＝拆他的、豁出去
      "michael jackson|thriller": { id: 'thriller-no1', name: '顫慄', src: "Thriller", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b1/18/ca/b118ca81-9ce7-f47a-6824-1aaf7b2cf57e/mzaf_11826442121511520055.plus.aac.p.m4a', text: '每贏一手，補回 3 聲望，輸了就停。', short: '贏就補回', timing: 'hand', op: 'streak', params: { n: 3 }, hold: null },
      "guru|jazzmatazz, vol. 1": { id: 'jazzmatazz-live', name: '看看你自己', src: "Take a Look (at Yourself)", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/5a/3e/70/5a3e705d-875a-211e-8e31-0fb7e3a4d840/mzaf_13632384379495760257.plus.aac.p.m4a', text: '這一手不扣你，改由另一張降一級片況。', short: '不扣你', timing: 'hand', op: 'stand', params: {}, hold: null },
      "濁水溪公社|台客的復仇": { id: 'taike-revenge', name: '農村出事情', yt: { id: 'tIS0_4NPF10', at: 0 }, song: true, text: '這一手，聲望每少 2 多 1 星，最多 4 星。', short: '越慘越強', timing: 'hand', op: 'revenge', params: { per: 2, cap: 4 }, hold: null },
      "robert johnson|king of the delta blues singers": { id: 'delta-crossroads', name: '十字路口的藍調', src: "Cross Road Blues", text: '先拿 6 聲望，贏了還 3。', short: '先拿 6', timing: 'hand', op: 'loan', params: { n: 6, back: 3 }, hold: null },
      "kraftwerk|trans-europe express": { id: 'tee-depart', name: '櫥窗假人', src: "Showroom Dummies", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/e0/46/65/e046657a-a723-9441-a88a-b46842cbdfa3/mzaf_11482944227171836863.plus.aac.p.m4a', text: '三手內，每次最多扣你 2。', short: '最多扣 2', timing: 'hand', op: 'capIn', params: { n: 2, k: 3 }, hold: null },
      "buena vista social club|buena vista social club": { id: 'bvsc-comeback', name: 'Chan Chan', song: true, text: '每手補回 1 聲望，直到打完。', short: '每手補 1', timing: 'hand', op: 'regen', params: { n: 1 }, hold: null },
      "black renaissance|body, mind and spirit": { id: 'blackren-unsigned', name: '魔法儀式', src: "Magic Ritual", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ac/b1/44/acb144d1-9fda-8721-afff-e46d0e0312f4/mzaf_8703914943445493713.plus.aac.p.m4a', text: '從他出過的唱片，挑一張來出。', short: '拿他一張', timing: 'hand', op: 'steal', params: {}, hold: null },
      "陳達|民族樂手陳達和他的歌": { id: 'chenda-improvise', name: '思想起', song: true, text: '等他翻開，再換成最有利的屬性。', short: '翻開再選', timing: 'hand', op: 'improv', params: {}, hold: null },
      "fraction|moon blood": { id: 'fraction-200', name: '颱風眼', src: "Eye of the Hurricane", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview116/v4/ba/80/af/ba80af79-ce96-61f6-a1be-5f70671686d6/mzaf_15194306678460895055.plus.aac.p.m4a', text: '兩手內，他扣不到你。', short: '扣不到你', timing: 'hand', op: 'ghost', params: { k: 2 }, hold: null },
      "ukandanz|yetchalal": { id: 'ukandanz-guest', name: '阿迪斯是我家', src: "Addis Abèba Bété", cut: "Addis Abèba|Bété", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview115/v4/5e/d7/21/5ed721cd-b8a3-f959-d1b4-7d51777e7b59/mzaf_9409417529081803151.plus.aac.p.m4a', text: '店裡抽三張，借一張出，多 2 星。', short: '借一張', timing: 'hand', op: 'guest', params: { n: 3, star: 2 }, hold: null },
      "charles dodge|earth's magnetic field": { id: 'dodge-flip', name: '地球磁場', src: "Earth's Magnetic Field", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/Music4/v4/b5/be/03/b5be03ab-6149-92f7-0814-d28c26f6c9ba/mzaf_5200030235261677404.plus.aac.p.m4a', text: '這一手相剋反轉，被剋變剋中。', short: '相剋反轉', timing: 'hand', op: 'rev', params: {}, hold: null },
      "otha turner & the rising star fife & drum band|everybody hollerin' goat": { id: 'otha-tough', name: '酥油和母鴨', src: "Short'nin' / Henduck", cut: "Short'nin'|Henduck", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/e3/09/f3/e309f375-8979-1efd-1249-28adc9cd3977/mzaf_15853780025037452487.plus.aac.p.m4a', text: '這一手，片況每掉一級多 1 星。', short: '越舊越強', timing: 'hand', op: 'aged', params: {}, hold: null },
      "非常階段|蔵六の奇病": { id: 'hijokaidan-smash', name: '磔磔', yt: { id: 'JPgGcMDt5lQ', at: 140 }, src: "磔磔（京都）1981.4.19", cut: "磔磔", text: '砸壞台上一張，扣他兩倍星數。', short: '砸壞一張', timing: 'hand', op: 'smash', params: { mult: 2 }, hold: null },
      "peter brötzmann|machine gun": { id: 'brotzmann-spray', name: '機關槍', yt: { id: 'kXLw8gZVIOM', at: 0 }, src: "Machine Gun", text: '台上齊播，剋中的每張扣 4，片況全降一級。', short: '一起播', timing: 'hand', op: 'sweep', params: { n: 4, all: true }, hold: null },
      "ryoji ikeda|+--": { id: 'ikeda-sign', name: '正負號', src: "+/-", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/f2/1a/0b/f21a0b20-12ae-5ad8-9b3d-c23721d103eb/mzaf_5964845677293071068.plus.aac.p.m4a', text: '付 2 聲望，兩手內標出他說的真假。', short: '標出真假', timing: 'hand', op: 'mark', params: { k: 2, pay: 2 }, hold: null },
      "pierre henry|variations pour une porte et un soupir": { id: 'henry-shut', name: '發燒', src: "Fièvre 1・2", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c2/29/e9/c229e9c4-7a89-3bdb-c1c2-6803abc6988d/mzaf_4072606905866081051.plus.aac.p.m4a', text: '付 1 聲望，挑一種屬性，他兩手內不准出。', short: '封一種', timing: 'hand', op: 'shut', params: { k: 2, pay: 1 }, hold: null },
      "death grips|exmilitary": { id: 'deathgrips-guillotine', name: '斷頭台', src: "Guillotine", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/c2/65/23/c26523c9-005b-0eae-c1b2-dc98edd2cfd3/mzaf_3355491568053404651.plus.aac.p.m4a', text: '賭他在唬你。賭對他只剩 1 聲望，賭錯扣你 1。', short: '賭他在唬', timing: 'hand', op: 'bet', params: { cost: 1, left: 1 }, hold: null },
      "jonathan nott|ligeti: atmosphères - lontano": { id: 'ligeti-no-beat', name: '幻影', src: "Apparitions", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/c3/f1/38/c3f13871-f847-b15d-f6be-bea010c2231c/mzaf_14988733137488293865.plus.aac.p.m4a', text: '付 3 聲望，他停一手，你出什麼都剋中。', short: '他停一手', timing: 'hand', op: 'rest', params: { pay: 3 }, hold: null },
      "les rallizes dénudés|'77 live": { id: 'rallizes-denuded', name: '赤裸裸', text: '掀開他要出的唱片。', short: '看他出哪張', timing: 'hand', op: 'reveal', params: { open: true }, hold: null },
      "einstürzende neubauten|kollaps": { id: 'neubauten-collapse', name: '鋸腦', src: "Hirnsäge", play: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1e/bc/f2/1ebcf223-1d2c-74cd-1920-5dab20467933/mzaf_8471569884070117421.plus.aac.p.m4a', text: '拿走他最大的兩張，每張再扣 2 聲望。', short: '拿走 2 張', timing: 'hand', op: 'deckCut', params: { n: 2, each: 2 }, hold: null }
    },
    flip: { lvHit: [0, 0, 0], read: true, open: false },
    grow: { need: [10, 40], max: 3, cards: {} },   // 哪幾張記得「用過幾次」＝名單＋keep，每張同一份（下面填）
    // 每張一句故事（挑名盤那一頁、唱片資訊；店主「用心點吧」「故事蠻適合當輔助卡」）：都跟主站那張的簡介對過（2026-12-30），傳說就寫傳說
    story: {
      "radiohead|ok computer": '團員間的玩笑話：誰做壞事，就叫業力警察來。',
      "bob marley & the wailers|exodus": '在家遇上槍擊受了傷，他離開牙買加，隔年出了這張。',
      "miles davis|kind of blue": '樂手進錄音室只拿到幾張草稿，幾乎一次就錄完。',
      "張雨生|口是心非": '生前最後一張國語專輯，拿下一生唯一一座金曲獎。',
      "michael jackson|thriller": '在美國的專輯榜，累計 37 週冠軍。',
      "guru|jazzmatazz, vol. 1": '把爵士樂手本人請進錄音室，不只拿唱片取樣。',
      "濁水溪公社|台客的復仇": '三更半夜撿錄音室的空檔錄，自己掏了約四十萬。',
      "robert johnson|king of the delta blues singers": '傳說他在十字路口跟魔鬼換來琴藝。在世時唱片賣不到五千張。',
      "kraftwerk|trans-europe express": '到鐵路橋邊錄火車聲，做成可以跳舞的節奏。',
      "buena vista social club|buena vista social club": '馬利樂手的簽證沒下來，改找古巴老樂手，六天錄成。',
      "barney wilen|zodiac": '十二首曲子，一首一個星座。',
      "高柳昌行|eclipse-侵蝕": '1975 年的原版，只壓了 100 張。',
      "beyond|再見理想": '出道前自己出錢錄的卡帶，拿到唱片行寄賣。',
      "生活向上委員会|生活向上委員会ニューヨーク支部": '兩個日本樂手 1975 年在紐約錄的，自己出錢壓片。',
      "black renaissance|body, mind and spirit": '母帶寄到日本，還沒簽約就被壓成唱片賣。',
      "陳達|民族樂手陳達和他的歌": '不識字也不識譜，看到什麼就唱什麼，唱完常常就忘了。',
      "fraction|moon blood": '只租得起三小時錄音室，一次錄完，約壓了兩百張。',
      "ukandanz|yetchalal": '里昂的樂團，請來在警察樂團唱歌出身的衣索比亞歌手。',
      "charles dodge|earth's magnetic field": '地球磁場一整年的變化，一個數字換成一個音。',
      "otha turner & the rising star fife & drum band|everybody hollerin' goat": '九十歲才出第一張專輯，多半錄在自己的農場。',
      "swans|filth": '兩個貝斯手、兩個鼓手，還拿金屬帶敲桌子。',
      "einstürzende neubauten|kollaps": '團名是「倒塌中的新建築」，打擊樂器是金屬板。',
      "discharge|hear nothing see nothing say nothing": '十四首歌，沒有一首慢下來。',
      "零與聲音解放組織|z.s.l.o.": '台灣第一個噪音團體，在藝術祭上潑過一桶廚餘。',
      "非常階段|蔵六の奇病": '現場砸燈、噴滅火器、撒生魚，把場地弄壞。',
      "peter brötzmann|machine gun": '八個人同時演奏。「機關槍」是 Don Cherry 幫他取的外號。',
      "ryoji ikeda|+--": '專輯名就是正號和負號，用正弦波和測試音做的。',
      "pierre henry|variations pour une porte et un soupir": '只用門的嘎吱聲、人的嘆息，和一件 flexatone。',
      "death grips|exmilitary": '放在網站上免費下載的混音帶，〈Guillotine〉就在裡面。',
      "jonathan nott|ligeti: atmosphères - lontano": '沒有旋律，也沒有拍子。《2001 太空漫遊》用過他的曲子。',
      "les rallizes dénudés|'77 live": '轟音大到連他在唱什麼都聽不清楚。'
    },
    notes: { heal: '名盤：聲望 +{d}', reveal: '名盤：掀開他的唱片', resay: '名盤：他換了一張', deckCut: '名盤：拿走他 {d} 張', deckCutHit: '名盤：拿走 {d} 張、他 −{q}', theirStar: '名盤：一定剋得動', theirStarOn: '名盤：還在播',
      guard: '名盤：擋下 {d} 點', tieHit: '名盤：平手也算剋中', fetch: '名盤：換一張上台', duo: '名盤：兩張一起出', crit: '名盤：看穿，扣兩倍', eOne: '名盤：他只剩 1 星',
      boom: '名盤：爆音，扣兩倍', boomOn: '名盤：還在播', streak: '名盤：贏一手，聲望 +{d}', streak0: '名盤：聲望已滿', streakEnd: '名盤：輸一手，停了', stand: '名盤：另一張替你擋下', revenge: '名盤：多 {d} 星', loan: '名盤：先拿 {d} 聲望', capIn: '名盤：擋下 {d} 點',
      regen: '名盤：聲望 +{d}', regen0: '名盤：聲望已滿', lend: '名盤：用完歸還', lend0: '名盤：沒出，已歸還', improv: '名盤：翻開後改出{x}', ghost: '名盤：他扣不到你', rev: '名盤：相剋反轉', rev0: '名盤：同屬性，反轉無效', aged: '名盤：多 {d} 星', aged0: '名盤：全新，不加星',
      smash: '名盤：砸掉一張，他 −{d}', sweep: '名盤：一起播，多扣 {d}', sweep0: '名盤：其他沒剋中', shut: '名盤：他不准出{x}', bet: '名盤：賭對，他聲望剩 1', betNo: '名盤：賭錯了', rest: '名盤：他停一手' },
    // 教學七手的新劇本（v12，2026-12-23：老闆教的每一句跟畫面上的標籤、手指、數字一致；第 4 手自己挑）。engine tutOf 把這一份疊在 C.tutorial 上：
    //   drop＝舊的每一步全部拿掉（C.tutorial.steps 不動：?v9=0、?apex=0 照舊）；他每手出什麼、你手上那四張照 C.tutorial.script，聲望與最後一手換掉、第 4 手後面插一手換屬性（店主 2026-12-29「三個相剋後 才教玩家換屬性 這樣才清楚」）
    //   七手：1 比星數 → 2 冷門剋經典 → 3 經典剋硬蕊 → 4 自己挑一張剋得到他的 → 5 經典那張寫「被剋」，改出硬蕊就變「剋他」 → 6 差 2 星以上剋不動 → 7 先播王牌、照樣出一張（三派各一套，沒有王牌就難、播了就通）
    //     經典流：第 6 手剛被扣聲望 → OK Computer 補回來，再拿《金光之鄉》剋他（−4）
    //     冷門流：第 6 手那張百大專輯他再出一次 → Zodiac 之後台上五張都剋得動，隨你挑（扣大的那個星數 5）
    //     硬蕊流：他說經典（say），真的要出的是硬蕊 → Filth 掀開來看，再拿經典剋（−5）
    //   six[派]：swap＝第 5 手換屬性那一手（他出什麼、提示、你要打開哪張改出哪一種；pick.swap:true＝那張先照它最高的屬性標「被剋」，按了「或改出」才換）；其他是第 7 手：hp＝他開場聲望；play.pull＝那張還在他牌堆裡就先抽上來；play.lead＝他嘴巴說的是哪一張（硬蕊流：還是第 6 手那張百大專輯，台上「難剋」的照樣難剋，不會同一張忽然變「剋他」）；again＝你出過的照這個順序回到手上（不洗）；keep＋pick 'last'＝第 6 手剛出的那張馬上回到手上
    //     hp 22／23／23 與 again：三派 × 特價箱每一種挑法 × 第 4 手每一張挑得下去的，都在第 7 手剛好倒、第 6 手台上沒有一張寫「剋他」、你沒有歸零（test/v12-t.test.mjs 全部走一遍）
    //   steps 的寫法照 C.tutorial.steps（標記 新），多的幾種（tutorial.js 檔頭有完整說明）：
    //     操作步的泡泡都放空的地方（bubble 'free'，多半是舞台那一塊）：不蓋台上那排的標籤、打開後底下那排、你的聲望；指哪裡有金框和手指
    //     字裡的 {p}＝你那張的星數、{e}＝他那張的、{d}＝這一手扣掉的、{hp}＝他現在的聲望（照這一手的結果代入，不寫死）
    //     allow.free 'win'＝自己挑：寫「剋他」的都收（打開後改出別種、還是「剋他」也收）；best＝那一派只收星數最多的那張
    //       （冷門流：《職業》不在第 4 手出掉的話，第 6 手台上會多一張「剋他」，跟老闆要教的「難剋」打架）
    //     when＝有才走的步：'lose' 台上有「被剋」／'nolose' 沒有（硬蕊流特價箱沒挑經典的時候）、'alt' 要教的那一色不是那張先選的那一色、'far' 差 2 星以上才靠王牌剋動／'near' 本來就剋得動
    //     target 的 t:…＝牌桌上沒有名字的那幾塊（兩條聲望、最左邊那張「被剋」、台上那一排、虛線那張、掀開的那張…）
    //     bubble／keep／look 也能照派寫（{ heresy: … }）；只框相剋圖（target 只有 'tri'）的那一句：泡泡放舞台、他說要出的那張封套也亮（tutorial.js stepsFor——圖就貼在封套底下、他那句話旁邊，泡泡貼著圖一定蓋到一樣）
    //   words＝第 1–6 手台上看得到哪幾種標籤（一手多教一個；第 7 手全部）：hooks.tut.words() 給 duel.js
    //   say＝點錯時照那張是什麼回的那一句、跳過教學之後老闆的話、重看時的按鈕（全部標記 新）
    tut: {
      drop: ['m1', 'm2', 'm3', 'm4', 'm5', 'k0', 'k1', 'k2', 'k3', 'c0', 'c1', 'c2', 'c3', 'h0', 'h1', 'h2', 'h3', 'h4', 'b0', 'b1', 'b2', 'b3', 'b4', 'a1', 'a2', 'a3'],
      six: {
        hall: { hp: 22, swap: { play: { id: "老王樂隊|暮夜徐行", attr: 'o', pull: true }, hint: 'o1', pick: { id: "王菲|浮躁", attr: 'h', swap: true }, expect: { kind: 'counter', toE: 3, toP: 0 } }, play: { id: "katy perry|prism", attr: 'c' }, hint: 'c2', again: ["王菲|浮躁", "daft punk|random access memories", "甜梅號|金光之鄉"], pick: { id: "甜梅號|金光之鄉", attr: 'o' }, expect: { kind: 'counter', toE: 4, toP: 0 } },
        pearl: { hp: 23, swap: { play: { id: "老王樂隊|暮夜徐行", attr: 'o', pull: true, keep: true }, hint: 'o1', pick: { id: "kenny wheeler|gnu high", attr: 'h', swap: true }, expect: { kind: 'counter', toE: 3, toP: 0 } }, play: { id: "eminem|the eminem show", attr: 'c', pull: true }, hint: 'c4', again: ["kenny wheeler|gnu high"], keep: true, pick: 'last:o', expect: { kind: 'counter', toE: 5, toP: 0 } },
        heresy: { hp: 23, swap: { play: { id: "老王樂隊|暮夜徐行", attr: 'o', pull: true, keep: true }, hint: 'o1', pick: { id: "坂本龍一|b-2 unit", attr: 'h', swap: true }, expect: { kind: 'counter', toE: 4, toP: 0 } }, play: { id: "limp bizkit|results may vary", attr: 'h', say: 'c', pull: true, lead: "eminem|the eminem show" }, hint: 'c1', again: ["坂本龍一|b-2 unit"], pick: { id: "坂本龍一|b-2 unit", attr: 'c' }, expect: { kind: 'counter', toE: 5, toP: 0 } }
      },
      words: [['tie'], ['tie', 'win'], ['tie', 'win'], ['tie', 'win', 'lose'], ['tie', 'win', 'lose'], ['tie', 'win', 'lose', 'hard']],
      steps: [
        // 第 1 手：聲望、他那一排封套、比星數
        { id: 's1a', kind: 'say', target: ['t:hpe', 't:hpp'], bubble: 'free', tag: '新', text: '這是聲望。誰先歸零，誰就輸。' },
        { id: 's1b', kind: 'say', target: ['e-hint'], bubble: 'below', tag: '新', text: '他說要出經典。另外兩張，這一手不出。' },
        { id: 's1c', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, bubble: 'free', tag: '新', text: '他出經典，你也出經典：『平手』。點這張。' },
        { id: 's1d', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, bubble: 'free', tag: '新', text: '出這張。' },
        { id: 's1e', kind: 'say', target: ['result'], learn: 'L1', tag: '新', text: '平手就比星數：你 {p}、他 {e}，扣他 {d}。' },
        // 第 2 手：冷門剋經典
        { id: 's2a', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, tri: ['oc'], bubble: 'free', tag: '新', text: '看到『剋』了嗎？冷門剋經典，點它。' },
        { id: 's2b', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, tri: ['oc'], bubble: 'free', tag: '新', text: '出冷門。' },
        { id: 's2c', kind: 'say', target: ['result'], bump: 'hit', learn: 'L2', tag: '新', text: '剋中！不比星數，你的 {p} 顆星全扣他。' },
        // 第 3 手：經典剋硬蕊
        { id: 's3a', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, tri: ['ch'], bubble: 'free', tag: '新', text: '他說硬蕊，經典剋它。挑星數最多的。' },
        { id: 's3b', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, tri: ['ch'], bubble: 'free', tag: '新', text: '出經典。' },
        { id: 's3c', kind: 'say', target: ['result'], bump: 'hit', learn: 'L3', tag: '新', text: '經典剋硬蕊：百大專輯是時間淬煉過的。' },
        // 第 4 手：自己挑（硬蕊剋冷門）
        { id: 's4a', kind: 'say', when: 'lose', target: ['t:lose'], look: ['e-hint'], tag: '新', text: '他說冷門。寫『被剋』的別出，出了換你被扣。' },
        { id: 's4b', kind: 'say', when: 'nolose', target: ['tri'], tri: ['oc'], tag: '新', text: '他說冷門。經典碰上它會『被剋』，換你被扣。' },
        { id: 's4c', kind: 'do', target: ['t:row'], point: false, allow: { free: 'win', best: ['pearl'] }, tri: ['ho'], bubble: 'free', tag: '新', text: '換你挑。哪一張剋得到他？' },
        { id: 's4d', kind: 'do', target: ['v9-go'], point: 'v9-go', look: ['v9-cover'], also: ['t:tabs', 't:alts'], allow: { free: 'win', best: ['pearl'], throw: true }, tri: ['ho'], bubble: 'free', tag: '新', text: '挑好了，出這張。' },
        { id: 's4e', kind: 'say', target: ['result'], bump: 'hit', learn: 'L4', tag: '新', text: '硬蕊剋冷門：稀有，不等於有料。' },
        { id: 's4f', kind: 'say', target: ['result', 'tri'], tri: ['oc', 'ch', 'ho'], tag: '新', text: '三種都剋過了。忘了誰剋誰，看這個圖。' },
        // 第 5 手：換屬性（店主 2026-12-29「三個相剋後 才教玩家換屬性 這樣才清楚」）：他又說冷門，經典那張寫「被剋」→ 打開、改出硬蕊 → 變「剋他」→ 就出這張
        { id: 's5a', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, tri: ['ho'], bubble: 'free', tag: '新', text: '他又說冷門。這張寫『被剋』，打開它。' },
        { id: 's5b', kind: 'do', target: ['v9-alt-h'], point: 'v9-alt-h', look: ['card:pick'], allow: { pick: 'alt' }, tri: ['ho'], bubble: 'free', tag: '新', text: '每張唱片都能換屬性。右邊，改出硬蕊。' },
        { id: 's5c', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, tri: ['ho'], bubble: 'free', tag: '新', text: '變成『剋』了！就出這張。' },
        { id: 's5d', kind: 'say', target: ['result'], bump: 'hit', tag: '新', text: '換屬性也剋中！照硬蕊的 {p} 顆星扣。' },
        // 第 6 手：差 2 星以上，剋不動
        { id: 's6a', kind: 'do', target: ['card:pick'], point: 'card:pick', allow: { pick: true }, tri: ['oc'], bubble: 'free', tag: '新', text: '這次是真正的百大專輯，{e} 顆星。點這張。' },
        { id: 's6b', kind: 'do', when: 'alt', target: ['v9-alt-o'], point: 'v9-alt-o', look: ['card:pick'], allow: { chip: { blocked: 'o' } }, tri: ['oc'], bubble: 'free', tag: '新', text: '跟剛剛一樣換屬性，點冷門。' },
        { id: 's6c', kind: 'do', target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, tri: ['oc'], bubble: 'free', tag: '新', text: '冷門剋經典，可是寫『難剋』。出出看。' },
        { id: 's6d', kind: 'say', target: ['result'], bump: 'bounce', learn: 'L5', tag: '新', text: '剋不動！他高你 2 星以上，就剋不動。' },
        { id: 's6e', kind: 'say', target: ['result'], tag: '新', text: '改比星數：他 {e}、你 {p}，扣你 {d}。' },
        // 第 7 手：先播王牌，照樣出一張
        { id: 's7a', kind: 'say', tier: 'heresy', target: ['t:may'], tag: '新', text: '虛線這張要小心：他可能偷換成它。' },
        { id: 's7b', kind: 'do', target: ['card-ace'], point: 'card-ace', allow: { apex: 'open' }, bubble: 'free', tag: '新', text: { hall: '剛剛扣的聲望，播名盤補回來。點它。', pearl: '又是百大專輯。這次先播名盤，點它。', heresy: '播名盤，掀開來看。點它。' } },
        { id: 's7c', kind: 'do', target: ['apex-go'], point: 'apex-go', look: ['v9-cover'], allow: { apex: 'use' }, bubble: 'free', tag: '新', text: '名盤不用出，一場幫你一次。' },
        { id: 's7d', kind: 'say', target: { hall: ['t:hpp'], pearl: ['t:row'], heresy: ['t:real'] }, look: { heresy: ['t:line'] }, after: 'apex', bubble: { heresy: 'free' }, keep: { heresy: ['v9-say', 't:row'] }, tag: '新', text: { hall: '補回來了。播完，照樣出一張。', pearl: '看，整排都變『剋』：差幾星都剋得動。', heresy: '看，說經典，其實要出硬蕊。' } },
        { id: 's7e', kind: 'do', tier: ['hall', 'heresy'], target: ['card:pick'], point: 'card:pick', allow: { pick: true }, tri: { hall: ['oc'], heresy: ['ch'] }, bubble: 'free', tag: '新', text: { hall: '這次他只有 {e} 顆星，剋得動。扣 {p} 就歸零。', heresy: '硬蕊怕經典，挑星數最多的。' } },
        { id: 's7f', kind: 'do', tier: ['hall', 'heresy'], target: ['pick'], point: 'pick', look: ['card:pick'], allow: { pick: true, throw: true }, tri: { hall: ['oc'], heresy: ['ch'] }, bubble: 'free', tag: '新', text: { hall: '出冷門。', heresy: '出經典。' } },
        { id: 's7g', kind: 'do', tier: 'pearl', target: ['t:row'], point: false, allow: { free: 'win' }, tri: ['oc'], bubble: 'free', tag: '新', text: '每張都改出冷門。照樣出一張，隨你挑。' },
        { id: 's7h', kind: 'do', tier: 'pearl', target: ['v9-go'], point: 'v9-go', look: ['v9-cover'], also: ['t:tabs', 't:alts'], allow: { free: 'win', throw: true }, tri: ['oc'], bubble: 'free', tag: '新', text: '出冷門。' },
        { id: 's7i', kind: 'say', tier: ['hall', 'heresy'], target: ['result'], bump: 'hit', learn: 'L6', tag: '新', text: { hall: '他歸零了。下一位客人，名盤又能播。', heresy: '說一套、出一套，被名盤掀開了。' } },
        { id: 's7j', kind: 'say', tier: 'pearl', when: 'far', target: ['result'], bump: 'hit', learn: 'L6', tag: '新', text: '靠名盤才剋得動，照他的 {e} 顆星扣。' },
        { id: 's7k', kind: 'say', tier: 'pearl', when: 'near', target: ['result'], bump: 'hit', learn: 'L6', tag: '新', text: '播了名盤，照他的 {e} 顆星扣。' }
      ],
      learned: { L1: '同一種比星數，差幾顆就扣幾點', L5: '差 2 星以上：剋不動，改比星數', L6: '名盤一場播一次，播完照樣出一張' },
      short: { L1: '同一種比星數', L5: '差 2 星以上：剋不動' },      // 規則卡「學會的規則」那一排用的短版（六行規則就在上面；長的會把 375×548 那一頁撐到要捲）
      say: {
        tag: '新',
        lose: '這張會被他剋。找寫『剋』的。', tie: '這張是平手。找寫『剋』的。', hard: '這張星數太少，剋不動。找寫『剋』的。', ace: '名盤先留著，等一下教。', later: '別張等一下教，先點這張。', less: '這張也剋得到。可是星數少，扣得少。', loseAlt: '改出這一種會被他剋。原本那種才剋得到。', tieAlt: '改出這一種是平手。原本那種才剋得到。', hardAlt: '改出這一種星數太少。原本那種才剋得到。',
        solo: '好，你自己打。挑寫『剋』的出，贏面最大。', soloTie: '好，你自己打。這一手剋不到他，挑『平手』星數高的。', soloAlt: '好，你自己打。點開唱片，有一張改出別種就剋得到。', hp: '名字下面那條是聲望，先歸零的人輸。', leave: '結束重看', where: '想重看教學：回標題，按『？』。'
      }
    },
    // 畫面上的字（duel.js U10；標記 新）。「／」＝換行的位置。{a} 屬性全名、{n} 數字、{from}{to} 前後
    ui: {
      tag: '新',
      go: '播這張', goB: '播 B 面', sideA: 'A 面', sideB: 'B 面', hold: '按住看唱片資訊',
      st: { can: '可以播', hold: '先留著', next: '接著播', live: '正在播', done: '播過了', lock: '要看穿他' },   // hold＝這一面有得播、但現在播沒用（聲望是滿的、這一手已經在播同一張…）；next＝還沒播 A 面就看穿他了：B 面排在 A 面後面
      tile: { heal: '補回 {n}', cut: '拿走 {n} 張', live: '♪ 正在播', used: '看穿他／再播一次', usedOpen: '自己看穿／再播一次', done: '播過了', twice: '×2' },   // twice＝還沒播 A 面就看穿過他了：這一場可以播兩次
      why: { full: '聲望是滿的', none: '先留著', mute: '他沒說', dup: '♪ 正在播', bag: '背包沒了', pair: '湊不到', early: '他還沒出過', fresh: '都還是新的', sure: '他沒在唬', calm: '還不夠慘', poor: '聲望不夠' },
      off: { live: '正在播', used: '看穿他／再播', usedOpen: '自己看穿／再播', usedOpenTab: '自己／看穿', done: '播過了', full: '聲望／是滿的', none: '先留著', mute: '先留著', dup: '正在播', bag: '先留著', pair: '先留著', early: '先留著', fresh: '先留著', sure: '先留著', calm: '先留著', poor: '聲望／不夠' },
      now: {
        // 三十張名盤的另外 18 張。{n}{k}{star}{hits}{cost}{back}＝引擎算好的數
        early: '他還沒出過唱片。', fresh: '台上都是新的。', sure: '這一手他沒唬你。', calm: '聲望少 2 以上才有用。', poor: '聲望不夠。',
        boom: '播到剋中為止。', streak: '現在播：之後每贏一手 +{n}', stand: '現在播：這一手他扣不到你', revenge: '現在播：每張多 {star} 星', revengeN: '現在播：每張多 {star} 星，多 {n} 張剋他', loan: '現在播：聲望 {from} → {to}，贏了還 {back}',
        capIn: '現在播：{k} 手內，每次最多扣 {n}', regen: '現在播：每手 +{n}，直到打完', steal: '現在播：{n} 張可挑', guest: '現在播：抽了 {n} 張，挑一張', improv: '等他翻開，再換成最有利的屬性。', improvN: '現在播：台上多 {n} 張剋他', ghost: '現在播：{k} 手內，他扣不到你',
        rev: '現在播：台上多 {n} 張剋他', revLess: '現在播：多 {n} 張剋他，少 {less} 張', rev0: '這一手播了反而吃虧。', revAny: '剋與被剋對調。', aged: '越舊，星越多。', agedN: '現在播：台上多 {n} 張剋他',
        smash: '挑一張砸掉，最多扣他 {n}', sweep: '現在播：{hits} 張剋得到他', sweep0: '台上沒有剋得到他的。', sweepAny: '剋中的，每張多扣 {n}。', mark: '現在播：付 {pay} 聲望，{k} 手內標出真假', shut: '付 {pay} 聲望，挑一種，他 {k} 手內不准出', bet: '賭對，他 −{n}。賭錯，你 −{cost}。', rest: '現在播：付 {pay} 聲望，你出什麼都剋中',
        liveBoom: '播到剋中為止，照樣出一張。', liveRest: '他停一手，出什麼都剋中。', liveImprov: '照樣出一張，翻開後再換屬性。', liveLend: '借來的，打完這一手歸還。',
        // v188 六張新的
        bag: '背包沒有別張了。', pair: '台上沒有同屬性的兩張。',
        guard: '播到擋下一次為止。', tieHit: '現在播：台上多 {n} 張剋他', tieHitNone: '台上沒有平手的。', tieHitAny: '平手也算剋中。', eOne: '現在播：台上多 {n} 張剋他', eOneNone: '他這一手只剩 1 星。',
        fetch: '現在播：背包 {n} 張可挑', duo: '現在播：兩張加起來，最多 {n} 星', crit: '播到看穿他為止。',
        liveGuard: '播到擋下一次為止，照樣出一張。', liveCrit: '播到看穿他為止，照樣出一張。', liveDuo: '正在播，出一張，另一張跟著出。',
        live: '正在播，照樣出一張。', liveStay: '播到剋中為止，照樣出一張。', used: '看穿他，就能播 B 面。', usedOpen: '自己看穿他，就能播 B 面。', done: '播過了，下一場再播。', full: '聲望已滿。', none: '他剩沒幾張了。', mute: '他沒說要出哪張。', dup: '正在播，照樣出一張。',
        heal: '現在播：聲望 {from} → {to}', deckCut: '現在播：他手上剩 {to} 張', deckCutHit: '現在播：他手上剩 {to} 張，聲望 −{hit}', resay: '現在播：他不准出{a}', resayTo: '現在播：{a}不准出，他得換{b}', or: '或', resay0: '現在播：他得換一張',
        reveal2: '現在播：看他出兩張裡的哪張', reveal3: '現在播：看他出三張裡的哪張', revealAny: '現在播：看他要出哪張', reveal1: '他只掛一張，就是這張。', theirStar: '現在播：台上多 {n} 張剋得動', theirUp: '現在播：剋中扣更多', theirMay: '現在播：他改出{a}，多 {n} 張剋得動', theirNone: '這一手播了沒差。', theirAny: '現在播：下次必定剋得動', theirStay: '這一手剋不到，播到剋中為止。'
      },
      big: { heal: '聲望 +{n}', resay: '這張不准出！', theirStar: '一定剋得動！', deckCut: '拿走他 {n} 張！', reveal: '他真的要出這張！', guard: '下一次，少扣 3 點！', tieHit: '平手也算剋中！', fetch: '換這張上台！', duo: '兩張一起出！', crit: '看穿他，扣兩倍！', eOne: '只剩 1 星！',
        boom: '下一次剋中，爆音！', streak: '每贏一手，+{n}！', stand: '這一手，扣不到你！', revenge: '台上每張，多 {n} 星！', loan: '先拿 {n} 聲望！', capIn: '最多只扣你 {n}！', regen: '每一手，+{n}！', steal: '借他的來出！', improv: '等他翻開再說！', ghost: '他扣不到你！', guest: '外援上台！',
        rev: '相剋，反過來！', aged: '越舊，星越多！', smash: '砸掉！他 −{n}！', sweep: '台上一起播！', mark: '是真是假，標出來！', shut: '{x}，不准出！', bet: '賭他在唬你！', rest: '他，停一手！' },
      // 要先挑一樣才播的四張：背包那一塊的標題與收起來那顆字（沒簽約、外援、砸場、關門）
      choose: { steal: '挑一張他出過的', guest: '借哪一張？', smash: '挑一張砸掉', shut: '不准他出哪一種？', close: '先不播', lend: '換下《{album}》，打完換回', smashOut: '砸了就沒了', aria: '{t}，{a} {n} 星', smashN: '他 −{n}' },
      // 接下來好幾手都有效的：「你」那一列的小牌子（{n} 幾點、{k} 還有幾手、{x} 哪一種）
      ax: { streak: '蟬聯 +{n}', capIn: '最多扣 {n}・{k} 手', regen: '每手 +{n}', ghost: '扣不到你・{k} 手', mark: '標真假・{k} 手', shut: '不准{x}・{k} 手', loan: '打贏還 {n}' },
      restWord: '停一手', restAria: '他這一手不出', lentWord: '借來的', markOk: '真話', markNo: '在唬你', loanPaid: '還《{album}》借的 {n} 聲望',
      tieRule: '{a}對{b}，平手也算剋中，', restRule: '他停一手，你照出，',
      // v188 自己挑一張上台：背包那一塊的標題、會換下去的是哪張；兩張一起出：打開一張時封面上那一條、換一張
      fetch: { say: '挑一張換上台', out: '換下《{album}》', aria: '換上{t}，{a} {n} 星', close: '先不換', next: '下一頁' },
      duo: { plus: '＋{n}', one: '一起出', swap: '換一張', aria: '一起出的是{t}，多 {n} 星。點一下換別張' },
      opened: '他說{hint}，其實出{e}。', openedKey: '『{key}』是{hint}，他其實出{e}。',   // 王牌掀開的那一手：結果框那一句（他沒唬到你，不寫「他唬你！」）
      lit: '名盤翻到 B 面，再播一次', litPre: '名盤播完，還能播 B 面',   // 結果框的金籤（上面那行已經寫「你看穿了！」）、紀錄
      first: '看到沒？看穿他，名盤就翻到 B 面，再播一次。',   // 老闆：第一次看穿之後說（save.seen.encore；接替 C.encore.ui.first）。v12 T-8：「唱片」會讀成剛出的那張，改「王牌」
      real: '他真的要出', realTail: '這張', realAria: '他真的要出{t}，{a} {n} 星', ban: '不准出', banAria: '{a}這一手不准出', cut: '拿走了',
      backAce: '7 星',        // 他帶的那張照舊 7 星比星：封套、牌桌、紀錄上寫星數，不跟你的「王牌」叫同一個名字
      // 挑一張送你（序章、跳過教學、換派）：封面下寫派名＋short，說明三行——是什麼、會做什麼、挑了就定下初始流派
      pick: '名曲', once: '一場一次', pickAb: '{text}',   // 第一次挑流派那一頁：標＋歌名〈原文〉＋一場一次，下一行寫會做什麼（店主 2027-01-01：這裡就要寫出歌名；標叫「名曲」，不寫絕招）
      flip: '看穿他，翻 B 面再播一次。', flipOpen: '自己看穿他，翻 B 面再播一次。',   // flipOpen＝會掀開他那張的王牌（Filth、’77 Live）：王牌掀開的那一手不算你看穿的
      swapTitle: '「帶哪一張？」', swapGo: '帶這張', swapSame: '還是帶這張',
      two: { bag: '換名盤', swap: '換一張名盤', swapSub: '帶《{album}》' },   // 第 1 位開打前：背包頁、點老闆
      // 給片（C.v9.ace.give）：pre＝開打前那一頁、go＝結算頁的黑鈕、其他＝他送的那一頁。{fac} 流派名、{n}／{all} 這一派拿到第幾張、un＝這一場解鎖的那一派也給一張、other＝這一派收齊了、送的是別派的；
      //   lock＝挑名盤那一頁點了還沒有的、always＝流派加成那一格的標（內容讀 C.v9.tal.ui.fac.root）
      give: { pre: '還送你名盤《{album}》', go: '收下他的名盤 ▸', title: '他送你一張名盤', n: '{fac} {n}／{all}', now: '現在帶的', swap: '換這張', keep: '先帶原本的', un: '解鎖了{fac}，《{album}》也給你。', other: '下一趟選{fac}可帶。', take: '收下',
        lock: '打贏傳說藏家取得。', always: '{fac}加成' },
      swapTier: '換流派，老闆送的唱片也會換。',
      rule: '名盤一場播一次，播完照樣出一張；看穿他，翻 B 面再播一次。', ruleSpar: '名盤一場播一次，播完照樣出一張。',
      gift: '老闆送的', giftFirst: '「先用我送你的五張。」', giftKeep: '「那五張，也替你留著。」', giftKeepN: '「另外{n}張，也替你留著。」',   // giftKeepN：這一趟帶了自己的唱片，老闆送的就少幾張（說真的張數）
      miss: '這場的名盤還沒播。',
      // 試玩面板（只有預覽站有）最上面那一段
      tryk: { sec: '名盤', tut: '重看開場教學', tutSub: '從老闆那六句開始；第 4 手換你自己挑', one: '從第 1 位重來', oneSub: '放棄這一趟；第 1 位，台上就是老闆送的五張', ace: '這一場換一張名盤打打看', aceGo: '名盤換成《{album}》，在最右邊那一格。', give: '傳說藏家送名盤', giveSub: '直接開他送的那一頁', all: '三十張都給我', allSub: '放棄這一趟，重開一趟自己挑', tal: '天賦樹全開', talSub: '樂歷拉到 Lv 18，三派各 16 點，自己點' },
      box: { slot: '名盤', use: '播這張', eAceNote: '他這張是 7 星。', healToast: '聲望 +{n}' }   // 舊的小框（切磋、舊存檔的牌桌）蓋過 C.apexTrial.ui 同名的字
    }
  };
  (function (A) { var g = [{ encore: true }, { encore: true, encN: 2 }]; [].concat(A.list.hall, A.list.pearl, A.list.heresy, A.keep).forEach(function (id) { A.grow.cards[id] = g; }); })(C.v9.ace);
  // v12 P 線（序章與面板；P-1～P-8）：只有新牌桌那一邊才讀的字（ui.js P12U；?v9=0 不讀、一個字都不變）。登記：dev/v9/build/NEWTEXT-shop.md
  C.v9.ace.ui.p = {
    tag: '新',
    guessWas: '播的是 {t}。',                                        // 猜錯：老闆「可惜啊。」那一刻，跟「猜中 +$500」同一個位置（{t}＝藝人《專輯》）
    // 挑一張王牌：說明第二行。聲望那一種寫白話（{n}＝引擎的數字，兩個數字寫「2 到 4」）；其他照王牌大封面那句（C.v9.ace.abil 的 text）
    aceDoes: { heal: '補回 {n} 聲望。' }, aceTo: '{a} 到 {b}',
    aceInfo: '看《{album}》的唱片資訊',                                // 封面右下角那顆小 i 的讀屏字
    // 升級：三格各一句講得出好處；選完人物跳一下、頭上飄 got
    levelSub: { atk: '剋中多扣 {n}', def: '被扣少扣 {n}', hp: '馬上補 {n}' },
    levelFirst: '升級挑一項，整趟有效。',
    // 特價區挑三張：下面那行（還沒點時、滿三張又點第四張時）；點了＝那張的名字＋老闆那句
    saleHint: '點一下挑選，按住看資訊。', saleMax: '最多三張，先拿掉一張。',
    // 掉落頁：有配件可以改拿＝「挑一樣帶走」；灰字（這一列有綠色 ↑ 的才接前半句）
    gearBack: '上一趟的「{name}」還在。',                 // 第二趟起：上一趟只留下一件配件＝自動帶著（兩件以上才會問要帶哪一件）
    gearAuto: '自動生效。',                             // 第一次拿到削弱對手的配件（監聽喇叭要等他唬人才作用，不是「開打就」）
    lootTitle: '挑一樣帶走', lootUp: '↑＝比背包裡的強', lootNote: '點封面看資訊、試聽。'
  };

  // v9 盆栽養成（SPEC v9 §4；設計 dev/v9/design/P1.md；筆記 dev/v9/build/NOTES-PLANT.md）
  //   櫃檯下方右牆邊那一小盆：澆一次水夠三位客人；土濕的時候每送走一位就長一點；每一顆花苞的顏色＝那一位客人你出最多的屬性。
  //   開了五朵就搬去窗邊（窗邊那一大盆照那五朵的顏色開），小盆換一株小芽重新來。
  //   全部在畫面與存檔那一層（save.plant），不進 run、不進模擬。on 關掉＝畫面跟現在一個像素不差、存檔不多任何鍵。
  //   C.v9 的骨架由底座那一線建；這裡只掛 plant 這一塊（合回時主線整理）。
  //   字都是新寫的（v9PlantTag），登記在 dev/v9/build/NEWTEXT-plant.md。
  // ===================================================================
  C.v9 = C.v9 || {};
  C.v9.plant = {
    on: true,
    need: [1, 1, 2, 5, 5],     // 第 0、1、2、3、4 階各要幾格才升階（第 3、4 階＝花苞、花一位一顆共五顆，固定 5）
    water: 3,                  // 一壺夠幾位
    start: 1,                  // 第一盆從第幾階開始（第 1 階＝現在店裡那一盆的樣子）
    unlockPos: 2,              // 新帳號到第幾位才出水滴（在那之前盆栽跟現在一樣：不能點）
    hintAfter: 1,              // 出水滴之後送走幾位還沒澆，老闆提醒一次（一輩子一次）
    popMs: 2500,               // 特寫小卡多久自己收（長大自己跳出來的那張）
    stayMs: 8000,              // 玩家自己點開的那張：點一下就收，最久留這麼久
    popEvery: true,            // 每次長大都跳特寫（false＝只有換階段才跳）
    ui: {
      name: '盆栽',                                                   // 小卡第一行、熱點的名牌
      stages: ['小芽', '小苗', '長葉', '結苞', '開花中', '開花了'],     // 第 0–5 階（修正 4：第 3、4 階原本「茂盛」「花苞」跟進度那一行差一格：第 3 階在數花苞、第 4 階在數開了幾朵）
      left: ['再 {n} 位長新葉', '再 {n} 位長新葉', '再 {n} 位換大盆'],  // 第 0、1、2 階的進度
      buds: '花苞 {n}／5',                                            // 第 3 階的進度
      flowers: '開了 {n}／5 朵',                                      // 第 4、5 階的進度
      water: '水夠 {n} 位',
      dry: '土乾了',
      toast: { leaf: '盆栽長新葉了', pot: '盆栽換大盆了', bud: '盆栽冒花苞了', bloom: '盆栽開花了' },
      ownerFirst: '它聽什麼，長什麼。',                                // 第一次澆水之後老闆那一句（舞台上的泡泡，一輩子一次）
      ownerHint: '那盆有點渴。',                                      // 出水滴之後送走一位還沒澆：老闆提醒（舞台上的泡泡，一輩子一次）
      ownerSplit: '這盆我搬去窗邊。',                                 // 分株確認之後老闆那一句（舞台上的泡泡）
      got: '開過的花',                                                // 小卡最後一行：三格（經典、冷門、硬蕊），分株過的那一色亮（五朵全開、或分株過之後才有這一行）
      // 分株的確認單（五朵全開之後點它；從畫面底下浮上來的小單子，跟切磋邀請同一種）：標題、兩行字、兩顆鈕
      //   修正 5：確定鈕原本跟標題一樣寫「分株」、第一行「老闆搬去窗邊」跟老闆接著講的那一句重複 → 鈕寫要做的事、第一行不提老闆
      split: { title: '分株', body: ['開花的這盆搬去窗邊。', '盆裡留一株小芽，從頭長。'], yes: '搬去窗邊', no: '先留著' }
    }
  };
  C.v9PlantTag = '新';

  // ===================================================================
  // 新玩家沒有 DipChar 時的名字與造型（roguelike.html RANDOM_NAMES 去掉敵人用掉的 8 個）
  // ===================================================================
  C.names = [
    '慢轉33', '七吋魂', '內圈溝', 'B面控', '除塵刷', '靜電剋星', '唱針殺手', '原盤至上',
    '買了沒拆', '又敗一張', '整箱扛回家', '折扣區之王', '特價箱撿寶', '二手店幽靈', '跳蚤市場王', '唱片行釘子戶',
    '初回限定', '限量編號', '再版也買', '雙碟主義', '封套派',
    '只聽前奏', '副歌之前', '試聽三分鐘', '一次聽完', 'A面就睡', '邊聽邊睡', '聽過但忘了', '沒聽過欸',
    '金耳朵', '木耳朵', '地下鼴鼠', '排行榜絕緣', '低頻怪', '音場派', '退燒中', '燒不完'
  ];
  // dip-character.js avatarRows() 的零件：head∈AVATAR_HEADS、hair／shirt／pants／skin∈AVATAR_COLORS
  C.avatarsFallback = [
    { head: 'neat',   hair: 'k', shirt: 'b', pants: 'k', skin: 's' },
    { head: 'bob',    hair: 'd', shirt: 'y', pants: 'b', skin: 'v' },
    { head: 'spike',  hair: 'o', shirt: 'n', pants: 'k', skin: 't' },
    { head: 'long',   hair: 'k', shirt: 'p', pants: 'd', skin: 's' },
    { head: 'beanie', hair: 'c', shirt: 'w', pants: 'n', skin: 'u' },
    { head: 'phones', hair: 'm', shirt: 'k', pants: 'e', skin: 'v' }
  ];

  // ===================================================================
  // v9 天賦：本命，加「怎麼找」「隨身」兩排（規格 dev/v9/SPEC.md 第 3 節；施工筆記 dev/v9/build/NOTES-TAL.md）。
  //   上面 C.v9 骨架裡 tal 那一行不動，在這裡整塊換上（對決線、盆栽線會改骨架的另外兩行；分開寫，合併不會撞）。
  //   這一批（甲）＝不碰對決的六格。下一批（乙）加「試聽」、「怎麼放」那一排、「招牌」那一排：rules／rows／nodes／ui 各加一筆＋引擎掛法（NOTES-TAL「給下一批」）。
  //   rules：一格一條（fav＝本命那一排）。至少一條 true＝板子開著：樂歷頁改畫這張板子；舊的七條加數字的天賦不顯示、不套用、點數退回（備用說情照留、單獨算）。
  //     某一條寫 false＝那一格不畫、不能買、開局不套用。還沒做完的格子不要先放進來（?v9=all 會把 false 的也打開）。
  //   bins：可以當本命的箱（13 個曲風箱；要是 engine V8_ASK_BINS 裡的、C.bins 有中文名字的）。只能挑唱片櫃擁有過的（那一箱擁有至少 1 張；王牌、頂點卡不算）。
  //   rows：由上到下畫的順序。open＝樂歷幾級開；fav:true＝這一排要先挑本命才作用（沒挑＝不能買、開局不套用）；nodes＝這一排的格（每排一趟只開一個）。
  //     id 'fav'＝本命那一排（不花點、沒有 nodes），要排第一個。
  //   nodes：n＝玩家看得到的那個數字（ui 裡的 {n}）。換哪一個不用錢，改了下一趟開局才算。cost＝幾點（2026-12-30 天賦樹上線後不用點數，等級到了就能挑；fac 關著才看 cost）。
  //     keep  老闆幫你留：櫃檯上本命箱每位客人多擺 n 張；每輪進貨時那一箱另外多留 add 張（先補這一輪那一箱缺的顏色；不動每箱的配額）。
  //     peek  多看一張：打贏挑唱片多 n 張本命唱片。pool＝從哪一級挑（'power' 戰利品的底｜'good' 好貨｜'gold' 金邊；那一級沒有本命唱片＝往下一級找）。
  //           起點 'good'（初量：照戰利品的底那一級抽，會讀的機器人收下的比例不到 1%，那一張幾乎都比他那副牌的三張弱；NOTES-TAL「我自己定的事」）。
  //     blind 盲選有底：兩包盲選的第一包從本命唱片裡挑（挑不到＝照原本那一包）。
  //     cash  預支：開局多帶 $n。
  //     swap  換一批：每輪 n 次，櫃檯的配件整排換一批，不花錢。
  //   ui 不進快照（畫面直接讀）；數字不要放在 ui 底下。新字 tag＝C.v9TalTag，登記在 dev/v9/build/NEWTEXT-tal.md。
  // ===================================================================
  C.v9.tal = {
    rules: { fav: true, keep: true, peek: true, blind: true, cash: true, swap: true, fac: true },   // fac＝三派的天賦樹（下面 fac 那一塊）；開著的時候這三排不用點數、等級到了就能挑
    bins: ['jazz', 'tw', 'rock', 'elec', 'soul', 'hiphop', 'citypop', 'classical', 'world', 'folk', 'indierock', 'indiepop', 'blues'],
    rows: [
      { id: 'fav', open: 3 },
      { id: 'find', open: 3, fav: true, nodes: ['keep', 'peek', 'blind'] },
      { id: 'kit', open: 4, nodes: ['cash', 'swap'] }
    ],
    nodes: {
      keep: { n: 2, add: 4 },
      peek: { n: 1, pool: 'good' },
      blind: {},
      cash: { n: 1500 },
      swap: { n: 1 }
    },
    // ---- 天賦樹（店主 2026-12-30；設計 dev/v10/TREE.md、裁定 dev/v9/build/RULINGS.md；engine tr9 那一段）：三派各一棵，只有出自己那一派的唱片才有用 ----
    //   hall 經典、pearl 冷門、heresy 硬蕊。走得遠＝樂歷＝開新的一層（open，三棵一起）；出那一派剋中＝存技能點（pts：一次 hit、開局選的那一派 own；第 n 點要存 base＋(n−1)²；old＝舊存檔的熟練度乘多少）。
    //   rows：one＝二選一（兩格都能點開，一趟只用一格）；nodes：max＝能疊幾次（沒寫＝一次）、n＝疊一次多多少。其他數字：
    //     mul 倍數、top 最多、cut 少扣幾、min 少扣到剩幾、gain 一次存幾次；weak／less／pay＝代價（剋中少扣、少幾星、開局上限少幾）
    //   sub：樂歷 base 級起開局多選一派（副修），拿它一直有的；open 那幾級起用到第一、二、三層。foe：客人聲望跟著多幾點 [[第幾位起, 多幾], …累加]
    fac: {
      open: [2, 5, 8, 12, 18],
      sub: { base: 25, open: [30, 40, 50] },
      pts: { base: 20, hit: 1, own: 3, old: 0.2 },
      foe: [[1, 6], [6, 1]],
      base: { hall: { cut: 2, min: 1 }, pearl: { gain: 1, top: 1 }, heresy: { mul: 2 } },
      rows: {
        heresy: [{ nodes: ['chain', 'raw'] }, { nodes: ['over', 'scare'] }, { one: true, nodes: ['full', 'ramp'] }, { nodes: ['echo', 'stay'] }, { one: true, nodes: ['pent', 'open'] }],
        hall: [{ nodes: ['tie', 'again'] }, { nodes: ['last', 'owe'] }, { one: true, nodes: ['bass', 'long'] }, { nodes: ['keep', 'fresh'] }, { one: true, nodes: ['mix', 'grow'] }],
        pearl: [{ nodes: ['left', 'first'] }, { nodes: ['dodge', 'carry'] }, { one: true, nodes: ['box', 'two'] }, { nodes: ['rare', 'dig'] }, { one: true, nodes: ['cut', 'flip'] }]
      },
      nodes: {
        heresy: { chain: { max: 3, n: 1 }, raw: { n: 1 }, over: { max: 3, n: 3 }, scare: {}, full: { mul: 3, weak: 2 }, ramp: { n: 3, top: 12 }, echo: { max: 3, n: 2 }, stay: {}, pent: { n: 3, top: 9, less: 1 }, open: { n: 2, less: 1 } },
        hall: { tie: { max: 3, n: 2 }, again: { n: 3 }, last: { max: 3, n: 2 }, owe: {}, bass: { mul: 3, cut: 1 }, long: { cut: 4, less: 1 }, keep: { max: 3, n: 1 }, fresh: {}, mix: { mul: 2, weak: 1 }, grow: { n: 1, top: 10, pay: 4 } },
        pearl: { left: { max: 3, n: 1 }, first: {}, dodge: { max: 3, n: 3 }, carry: {}, box: { n: 2 }, two: { top: 2, weak: 1 }, rare: { max: 3, n: 1 }, dig: { mul: 2 }, cut: { n: 2, less: 1 }, flip: {} }
      }
    },
    ui: {
      tab: '天賦', tabLadder: '每一級開什麼',                           // 樂歷頁的兩個分頁
      row: { fav: '本命', find: '怎麼找', kit: '隨身' },                // 每一排的小標
      rowFav: '挑一箱愛聽的', rowPick: '{n} 個挑一個',                      // 小標後面的灰字（本命那一排／其他排；{n}＝那一排有幾格）
      node: { keep: '老闆幫你留', peek: '多看一張', blind: '盲選有底', cash: '預支', swap: '換一批' },
      short: { keep: '櫃檯多擺 {n} 張', peek: '打贏多 {n} 張可挑', blind: '一包一定是本命', cash: '開局多帶 ${n}', swap: '配件換一批' },   // 格子上那一行短效果（不用點開就看得到）；swap 的配件＝relic（櫃檯的發燒配件）
      fx: {                                                             // 說明卡上的整句（SPEC 3-2 的那一句）
        fav: '挑一箱當本命，封面標「本」。',
        keep: '每位客人，本命箱多擺 {n} 張。',
        peek: '打贏後，多 {n} 張本命唱片可挑。',
        blind: '兩包盲選，必有一包本命。',
        cash: '開局多帶 ${n}。',
        swap: '每輪免費換一批配件。' },             // 配件＝relic
      favNone: '還沒挑本命', favPick: '挑一箱 ›', favChange: '換 ›',     // 本命那一格（還沒挑／挑了）
      favTitle: '挑本命', favHint: '收藏過的箱才能挑。', favOwn: '擁有 {n} 張', favNo: '還沒有', favGo: '就挑{bin}', favClear: '先不挑本命',   // 挑本命那張單子
      needFav: '先挑本命',                                              // 要本命的那一排、還沒挑的時候
      buy: '買（{n} 點）', use: '改用這個', using: '在用', bought: '買了',   // 說明卡的鈕與格子上的狀態
      cost: '{n} 點', lack: '還差 {n} 點', rowLock: 'Lv {n} 開放',       // 格子上還沒買的價錢、說明卡點數不夠那行（橘）、等級沒到的那一排（整排只寫這一行）
      nextTitle: '下一趟',                                              // 「下一趟」摘要：每排一行
      sumFav: '本命＝{bin}', sumFavNone: '本命：還沒挑',
      sumRow: { find: '每場都有：{line}', kit: '隨身：{line}' },
      sumOff: '{row}：沒開', sumNeedFav: '{row}：先挑本命',
      sum: { keep: '櫃檯{bin}箱多擺 {n} 張', peek: '打贏多 {n} 張{bin}可挑', blind: '盲選必有一包{bin}', cash: '開局多帶 ${n}', swap: '每輪免費換一批配件' },   // 配件＝relic
      bestTitle: '本命履歷', best: '{bin}：最遠走到第 {n} 位', bestNone: '挑了本命才有紀錄。',   // 履歷：每個本命箱一行（只是紀錄）
      moved: '天賦更新，點數已退回。',                  // 板子第一次打開的那一句（只出一次）
      runTitle: '這一趟我帶了什麼', runNone: '沒帶天賦。',        // 暫停頁那一段（句子照「下一趟」摘要）
      mark: '本', markAria: '本命唱片',                                 // 封面上的「本」字與它的讀屏字
      lootFav: '多看的一張',                                            // 戰利品裡多的那一張
      swapBtn: '換一批', swapLeft: '這一輪還能換 {n} 次', swapUsed: '這一輪換過了', swapDone: '配件換了一批。', swapEmpty: '沒有別的配件了。',   // 櫃檯的配件（relic）那一排
      // 三派的天賦樹。{n}＝疊起來的數字（頁面寫成 1／2／3，現在是哪一個畫底線）；{mul} 寫國字（兩、三）
      fac: {
        name: { heresy: '硬蕊流', hall: '經典流', pearl: '冷門流' }, shop: '共用', lv: '等級',      // 四個分頁
        axis: { heresy: '硬蕊', hall: '經典', pearl: '冷門' },
        root: { heresy: ['硬蕊剋中', '扣{mul}倍'], hall: ['出過經典後', '每次少扣 {cut}'], pearl: ['冷門剋中後', '抵銷下次扣分'] },   // 流派加成：選了這一派就有（不用點）
        tier: '第{k}層・樂歷 Lv {n}', one: '二選一', kth: ['一', '二', '三', '四', '五'],
        left: '剩 {n} 點', full: '點滿了', how: '出{t}剋中就存，存滿拿 1 點', reset: '全部收回', resetAsk: '再按一次，{t}全部收回', resetDone: '點數已退回。', nextRun: '下一趟生效',
        auto: '每趟一次', plea: '輸了可多回店裡一次', gotPts: '拿到 {n} 點', gotHits: '剋中 {n} 次', runMain: '{t}：{list}', runSub: '副修：{t}',
          // 對決畫面（duel.js；2026-12-30）：結果框小籤 boom／dodge／cut（其他的用那一格的名字）、big＝蓋在封面上的章、chip＝「你」那一列的小牌子（{n}＝幾倍、幾點、幾次；{m}＝再多扣幾）、
          //   flipRule＝唱反調那一手的規則句、zero＝整個不算那一手的大字、sure＝嚇住之後他舉的那張（接「這張」）、start＝餘音（上一位扣過頭的，開場先扣）、heal＝回聲望那一行
          hit: { boom: '爆音', dodge: '抵銷', cut: '少扣', big: { boom: '爆音！', dodge: '抵銷！', flip: '唱反調！' },
            chip: { boom: '爆音 ×{n}', boomUp: '爆音 ×{n} +{m}', cut: '少扣 {n}', save: '抵銷 {n} 次', save0: '抵銷' },
            flipRule: '{b}剋{a}，反轉！', zero: '抵銷，不扣。', sure: '他一定出', start: '餘音：他先扣 {n}', heal: '{t}：補 {n} 聲望' },
          win: { heal: '{t} +{n}', grow: '{t}：聲望上限 +{n}', over: '{t}：下一位先扣 {n}', save: '{t}：留 {n} 次給下一位' },   // 打贏的小結算那一行（settle.js trNote；{t}＝那一格的名字）   // 共用頁的備用說情；一趟結束那三條
        node: {
          chain: '連播', raw: '破音', over: '餘音', scare: '嚇住', full: '全開', ramp: '漸強', echo: '殘響', stay: '回放', pent: '爆點', open: '開場曲',
          tie: '和聲', again: '耐聽', last: '再版', owe: '回授', bass: '重低音', long: '長銷', keep: '保值', fresh: '常青', mix: '合輯', grow: '典藏',
          left: '全身而退', first: '前奏', dodge: '撲空', carry: '沒聽過', box: '壓箱寶', two: '留兩張', rare: '限量', dig: '出土', cut: '插播', flip: '唱反調'
        },
        fx: {
          chain: '剋中後，下一手硬蕊多 {n} 星', raw: '硬蕊多 {n} 星', over: '扣過頭的，留給下一位，最多 {n}', scare: '爆音後，他下一手不敢唬你', full: '爆音扣{mul}倍',
          ramp: '每次爆音再多扣 {n}，最多 {top}', echo: '爆音後，下一手必扣 {n}', stay: '爆音的唱片留在台上，片況不降', pent: '每出一手別的，下次爆音多扣 {n}，最多 {top}', open: '每場第一手硬蕊多 {n} 星',
          tie: '每場首次經典平手，補 {n} 聲望', again: '經典剋中後，下一手再少扣 {n}', last: '最後一手經典打贏，補 {n} 聲望', owe: '被扣多少，下次經典剋中奉還', bass: '經典剋中，多扣{mul}倍底氣',
          long: '每次改少扣 {cut}', keep: '聲望過半，經典剋中多扣 {n}', fresh: '經典剋中，片況不降', mix: '三種都出過，經典剋中扣{mul}倍', grow: '最後一手經典打贏，聲望上限 +{n}，最多 {top}',
          left: '打贏時抵銷沒用掉，補 {n} 聲望', first: '每場首次出冷門，抵銷扣分', dodge: '抵銷的扣分反扣他，最多 {n}', carry: '抵銷沒用掉，留到下一位', box: '抵銷沒用掉時，冷門多 {n} 星',
          two: '抵銷最多存兩次', rare: '台上只剩一張冷門時，多 {n} 星', dig: '抵銷後，下次冷門剋中扣{mul}倍', cut: '上一手出別的，冷門多 {n} 星', flip: '冷門被剋，反算剋中，一場一次'
        },
        pay: {                                                          // 代價（橘字）
          full: '出別的，剋中少扣 {weak}', ramp: '被扣就重來', pent: '連出硬蕊，第二手少 {less} 星', open: '第一手出別的，少 {less} 星',
          bass: '每次只少扣 {cut}', long: '連出經典，第二手少 {less} 星', mix: '沒出齊，剋中少扣 {weak}', grow: '開局聲望上限少 {pay}',
          box: '抵銷後，這場不再存', two: '出別的，剋中少扣 {weak}', cut: '連出冷門，第二手少 {less} 星', flip: '用過，這場不再存'
        },
        sub: { title: '副修', what: '開局加選一派，加成同享', none: '不選', lock: '樂歷 Lv {n}', rows: '用到第{k}層', next: 'Lv {n} 用到下一層' }
      }
    }
  };
  C.v9TalTag = '新';

  // ---------------- 提示刪減（店主 2026-12-26「整體不用這麼多提示」）：自動跳出來教你怎麼做的話，只出 keep 這幾則，其他一律不出（ui.js hush；?hints=1＝舊的照出，舊測試用）。
  //   點了才說的（點老闆、點他的封套、？規則頁、攤位上的字）照舊。
  //   night＝打完序章第一次回到店裡，只講一句（原本三句，留 C.v9.duel.ui.shop.night 的第幾句）；condFound＝播壞的那張幫你找回來了
  //   （後面這則是有東西給你，不是教你怎麼玩）。原本還有 ace2（老闆在店裡送你第二張名盤）：2026-12-30 起名盤改成打贏傳說藏家當場給，拿掉
  C.quiet = { on: true, keep: ['night', 'condFound'], night: 1 };

  // ---------------- 每次開局現場生成的客人（店主 2027-01-01「我要無限對手組合 每次開局都不一樣」；guests.js、engine genRound、guestDef）
  //   elite＝達人比同一輪的一般客人多幾點聲望、第 atkFrom 位起多幾點品味；boss.over＝傳說藏家至少比同一輪的一般客人多幾點聲望；varyFrom＝第幾位起數字有小差別（guests.js VARY）
  //   love＝客人資訊、開打前畫面寫的那一行；only＝傳說藏家的
  C.gen = { on: true, elite: { hp: 3, atk: 1, atkFrom: 9 }, boss: { over: 2 }, varyFrom: 3, love: '愛聽：{x}', only: '只收：{x}' };

  C.aceSongs();
  return C;
});

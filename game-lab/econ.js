/* game-lab/econ.js：經濟介面（SPEC-v4 §2.5.6；D §6）。B3。
 *
 * window.DipLabEcon = {
 *   configure({ content, engine, stage, run:()=>save.run, choose:(ch)=>res, info:(card)=>Promise, sfx, toast, app:()=>#app,
 *               coverBase?, relicIcon?(id,size), makeRoom?([x,y]), onSellOpen?(), luTag?(id), earDots?(id), favTag?(id), favAria?(id) })   // favTag／favAria：v9 天賦本命唱片的「本」字（封面角落那顆 HTML、讀屏字尾巴）   // luTag／earDots：第 I 波 I-2 上場＋耐聽（櫃檯賣給老闆的格子）   // onSellOpen：櫃檯「賣給老闆」分頁打開了（ui.js 記 save.seen.counterSell）   // makeRoom：你要走去站的位置旁邊有人時，ui.js 請他讓開   // ui.js boot 呼叫（B2，§2.5.2）；沒 configure 就呼叫別的方法 → console.error 並 resolve，不丟例外
 *   openBin(key)      → Promise<void>     // 走過去翻 → 抽屜（一張大封面翻著看）→ 關掉才 resolve；key==='sale' 轉 openBargain
 *                                         //   標題＝名牌英文＋中文（C.bins[key].label／zh；FEATURE 金色名牌）；每張標稀有度（C.rarityZh）與價（engine.priceOf）
 *   openBargain()     → Promise<void>     // 之後買特價箱（每張 $100／200／300、最多三張，付挑的那幾張的總和）；還沒挑過開局三張（canBargainPick）→ 轉 bargainPick
 *   bargainPick(o)    → Promise<ids|null> // 開局挑三張（免費）；o = { prompt }；被外部 close() 收掉時回 null
 *   openRelicShop(o?) → Promise<void>     // 櫃檯：兩個分頁「配件」（2–3 件，滿 3 件先半價賣一件）／「賣給老闆」（第 A 波 5）；o.tab＝'sell' 直接開賣給老闆
 *   openCounterSell() → Promise<void>     // ＝openRelicShop({tab:'sell'})（來客畫面點老闆選「賣給老闆」）
 *   openWash()        → Promise<void>     // 片況（2026-12-24；dev/v13/SPEC-cond.md 第 9 點）：找老闆洗片，櫃檯抽屜自己一頁；這一趟沒有片況、現在不能逛店＝什麼都不開
 *   openAsk()         → Promise<void>     // v8 委託：買到目標還沒決定（run.ask got）＝重開那一箱的抽屜、直接回到確認（交給老闆／先留著；不走過去）
 *                                         //   configure 可多給 onAsk?(kind 'give'|'keep', askView, res)：交了／留著之後通知 ui.js
 *   moneyHTML(n)      → string            // 「$1,200」（千分位＝engine.moneyText；FIXLIST 8）
 *   isOpen() → bool ; close()
 * }
 *
 * 規則（D §6、SPEC-v4 §2.5.6）：
 *   - 點箱子：你的人物照路線走到那一箱的 stand（1.5 倍速，走路途中點一下＝直接走到），到了才翻（pose dig）、才開抽屜；那一箱一直描框。
 *   - 抽屜＝#app 底部的面板，最高 #app 的 50%（內容照可用高度縮放，不捲動）；開的同時 stage.focus(那一箱, {panelMin: 抽屜高})，箱子整個留在畫面上。
 *   - 點抽屜外面（或 ✕、Esc）關掉：stage.highlight([])、stage.unfocus()、pose null。開局挑三張不能關（一定要挑）。
 *   - 序章／對決中（run.duel、prologue 'pending'、等你收獎勵）點箱子：老闆說 C.shopLines.binBusy（「打完再翻。」），不開抽屜。
 *   - 沒有 run（標題畫面、這一趟結束了）：抽屜列那一區卡池的前 6 張，只能翻、看唱片資訊；有 run 但 !canShop：列這一輪的貨，一樣不能買。
 *   - 價格、賣回、能不能買全部問引擎（priceOf／bargainPriceOf／relicPrice／sellValue／rarity／canShop／canBargainPick），交易一律走 configure 給的 choose。
 *   - 台幣行情（FIXLIST 8）：箱子／新進／店長推薦照稀有度 $800／1,000／1,200；FEATURE 史詩 $3,000／傳奇 $4,000；特價箱每張 $100–300（序章挑三張免費：價錢劃掉）；
 *     配件一件 $3,000；賣回半價。畫面上的錢一律千分位（mt＝engine.moneyText）。
 *   - 移出包包只走櫃檯「賣給老闆」（第 A 波 5；店主 11-16「要去櫃檯賣給老闆才能移出包包，這也是在局中備戰時發生，就是 Monster Train 的方式」）：
 *     買唱片、買特價箱都不能順手賣（engine 'counterOnly'）；錢不夠＝鈕停用、小字「去櫃檯賣唱片」（C.shopUi.goCounter；包包有能換錢的才寫）。
 *     櫃檯抽屜的「賣給老闆」分頁：列包包每一張（engine.sellQuote）：一般唱片「+$半價」、老闆送的／櫃裡帶來的「交還老闆」（$0，engine reclaim）；
 *     點一張＝選它，底下那條問「賣掉《…》？」→「賣給老闆 +$n」／「交還老闆」才賣（engine.choose sell）；包包剩 5 張（bagMin）全停用、說明變紅。
 *     包包長了（20、30 張）：格子縮到 36 px 還放不下，就把封面放回 56 px、讓格子那一區自己捲（.ec-scroll），標題、說明、鈕留在原位；點選重畫時捲到哪留在哪。
 *     排法：能換錢的排前面 → 櫃裡帶來的 → 老闆送的（同一類照包包順序）。交還送的／種子：老闆說一句（C.shopLines.reclaimGift／reclaimSeed）。
 *   - 配件的「先賣一件」（滿 3 件、或錢不夠）照舊。
 * 前綴 ec-；樣式在 econ.css。只掛 window.DipLabEcon；不碰 localStorage。
 */
(function () {
  'use strict';
  var W = window, D = document;
  var WALK = 54;          // 1.5 倍速（shop 預設 36＝每秒 72 格）
  var LONG_MS = 450;      // 長按＝唱片資訊（同 duel.js）
  var ZH1 = { c: '經', o: '冷', h: '硬' }, ATTRS = ['c', 'o', 'h'];
  // C.shopUi 沒有的字（新；已請 B2 補進 C.shopUi，見 dev/notes-B3.md「請求」）
  var FALLBACK = {
    bag: '背包 {n} 張', binEmpty: '這一箱賣完了，下一位客人來之前會換一批。', owned: '背包裡有了',   // 包包不限張數（店主 11-16）：只寫張數
    binEmptyLot: '這一批的這一箱賣完了，打完傳說藏家整批換新。', binEmptyRound: '這一箱賣完了，下一輪再補。', wantTag: '你想要的',
    relicSell: '賣這件', relicSold: '「{name}」賣掉，+${n}', relicEmpty: '櫃檯的配件賣完了，下一輪再補。',   // relic
    prev: '上一張', next: '下一張', infoAria: '唱片資訊、試聽',
    relicMoneyShort: '錢不夠：先賣一件，半價 ${n}', relicSellFirst: '先賣一件',
    bargainHint: '挑一到三張', bargainFree: '這次免費',
    giftTag: '老闆送的', seedTag: '櫃裡帶來',   // 賣給老闆：送的／種子的小籤
    // 櫃檯賣給老闆（第 A 波 5）
    relicTab: '配件', sellTab: '賣給老闆', sellTitle: '賣給老闆', sellNote: '半價收。老闆送的、櫃裡帶來的交還老闆。',
    sellAsk: '賣掉《{album}》？', sellGo: '賣給老闆 +${n}', reclaimAsk: '把《{album}》交還老闆？', reclaimGo: '交還老闆', reclaimTag: '交還老闆',
    reclaimed: '《{album}》交還老闆', sellNo: '算了', bagSellMin: '除了銘盤，至少留 {n} 張，台上才補得滿。', goCounter: '去櫃檯賣唱片'
  };
  var RAR_ZH = { common: '普通', rare: '稀有', uncommon: '獨特', epic: '史詩', legendary: '傳奇', apex: '頂點' };

  // 封面失敗：1.5 秒後重試一次，再失敗才移除（SPEC-B C7）；ui.js 也用
  W.DipCoverErr = function (img) {
    if (!img || !img.getAttribute) return;
    if (img.getAttribute('data-again') === '1') { img.remove(); return; }   // 記號不能叫 data-r：那是配件鈕的（領獎頁照它認配件）
    img.setAttribute('data-again', '1'); img.style.visibility = 'hidden';
    img.onload = function () { img.style.visibility = ''; };
    setTimeout(function () { if (!img.isConnected) return; var u = img.src; img.removeAttribute('src'); img.src = u; }, 1500);
  };
  var CFG = null;
  var S = { open: false, kind: null, token: 0, walking: false, el: null, veil: null, res: null, sel: [], sub: null, idx: 0 };

  // ------------------------------------------------------------------ 小工具
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function fill(s, v) { return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); }
  function ok(fn) { if (CFG && CFG.content && CFG.engine) return true; console.error('[econ] ' + fn + '：先呼叫 DipLabEcon.configure()'); return false; }
  function C() { return CFG.content; }
  function E() { return CFG.engine; }
  function ST() { try { return typeof CFG.stage === 'function' ? CFG.stage() : CFG.stage; } catch (_) { return null; } }
  function app() { try { return (CFG.app && CFG.app()) || D.getElementById('app') || D.body; } catch (_) { return D.getElementById('app') || D.body; } }
  function ui(k) { var u = C().shopUi || {}; return u[k] != null ? u[k] : FALLBACK[k] != null ? FALLBACK[k] : ''; }
  function card(id) { var K = C().cards || {}; return K[id] || null; }
  // v7 畫面第三段（dev/v7/ui/PLAN.md §0-1：一律照這一趟的快照 run.v7.rules；沒有快照＝下面每一支都回原本的東西，櫃檯一字不變）
  //   relicOf：c4 的一趟名字與說明拿 v7 那一組（engine relicInfo；c4 沒開＝原本的 C.relics[id]）
  //   v7run(id)＝這一趟有沒有開這一條 · v7txt(k)＝C.v7.ui 的字 · binCard(c)＝櫃檯箱子裡這張要畫的星數（a3 的一趟：engine v7Card＝這一輪壓過的版本／包包裡那張現在的星；沒壓過＝原卡）
  function v7run(id) { var r = null; try { r = CFG && CFG.run ? CFG.run() : null; } catch (_) {} return r && r.prologue !== 'pending' && E().v7On && E().v7On(r, id) ? r : null; }   // 序章那一場進行中（挑特價箱）＝舊畫面（ui.js v7r 同一條；12-10 起序章那一趟也有快照）
  function v7txt(k) { var u = (C().v7 && C().v7.ui) || {}; return u[k] || ''; }
  function relicOf(id) {
    var d = (C().relics || {})[id] || null, r = null;
    if (!d || !E().relicInfo) return d;
    try { r = CFG && CFG.run ? CFG.run() : null; } catch (_) {}
    d = r && r.v7 && r.prologue !== 'pending' ? (E().relicInfo(C(), id, r.v7) || d) : d;
    var t12 = r && r.v9 && C().shop12 && C().shop12.gear ? (E().v18Has && E().v18Has(r, 'gear') && C().v18.gear.line[id]) || C().shop12.gear[id] : '';   // v12 S-15：新牌桌＝「誰做什麼、扣誰」那一句（ui.js gear12 同一條）
    if (id === 'washer' && K9(r)) t12 = K9(r).ui('washer', { n: r.cond.k.free | 0 }) || t12;   // 片況（2026-12-24）：沒有聽膩了，洗碟機改成每一輪免費洗幾張（relic；engine condFree）
    return t12 ? Object.assign({}, d, { desc: t12 }) : d;
  }
  function ds12(t) { return CFG && CFG.ds12 ? CFG.ds12(t) : esc(t); }   // v12 S-15：配件說明照標點分段（ui.js ds12；不是新牌桌＝原樣）
  function binCard(c) { var r = c && E().v7Card ? v7run('a3') : null; return r ? (E().v7Card(C(), r, c.id) || c) : c; }
  // 片況（2026-12-24；cond.js、dev/v13/SPEC-cond.md）：K9(r)＝這一趟有片況才回那支共用程式；沒有（舊的一趟、?v9=0、?cond=0、序章、沒載 cond.js）＝null，下面每一處都照舊、一字不變。
  //   貼紙一律在封面左下角（老闆就是這樣教的）；排在籤（.v8t）前面，籤自動站到它上面（cond.css .cnd~.v8t）
  function K9(r) { var K = W.DipLabCond; try { return K && r && K.on(r) ? K : null; } catch (e) { console.error(e); return null; } }
  function offStk(where, id, r) { var K = K9(r); return K ? K.off(where, id, r) : ''; }        // 還沒拿到的：拿到時是哪一級
  function bagStk(id, r) { var K = K9(r); return K ? K.bag(id, r) : ''; }                        // 背包裡的：現在哪一級
  function offAria9(where, id, r) { var K = K9(r); return K ? K.ariaOff(where, id, r) : ''; }
  function bagAria9(id, r) { var K = K9(r); return K ? K.ariaOf(id, r) : ''; }
  // c1 的一趟（加星的那幾件＝主修，一次只能帶一件）：買這件得先換掉的那件主修｜null（engine relicNeed；NOTES E2「給畫面的接口」）
  function majorNeed(id) { var r = E().relicNeed ? v7run('c1') : null, n = r ? E().relicNeed(r, C(), id) : null; return n && n.major ? n : null; }
  function sfx(n, o) { if (CFG && typeof CFG.sfx === 'function') try { CFG.sfx(n, o); } catch (e) { console.error(e); } }
  // 千分位（engine.moneyText；FIXLIST 8：畫面一律寫 $1,200）
  function p12() { try { return (CFG && CFG.p12 && CFG.p12()) || null; } catch (_) { return null; } }   // v12 P-4：新牌桌那一邊特價箱的字（{hint, max, talk}）；?v9=0＝null（照舊）
  function mt(n) { var e = CFG && CFG.engine; if (e && typeof e.moneyText === 'function') return e.moneyText(n); return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function money(n) { return fill(ui('money') || '${n}', { n: mt(n) }); }
  // 稀有度（engine.rarity；名字 C.rarityZh）：箱子抽屜每張都標，FEATURE 放大
  function rarityOf(c) { try { return E().rarity ? E().rarity(c) : null; } catch (_) { return null; } }
  function rarityZh(k) { var z = C().rarityZh || {}; return z[k] || RAR_ZH[k] || ''; }
  function rarHTML(c, cls) { var k = rarityOf(c); return k ? '<span class="ec-rar r-' + k + (cls ? ' ' + cls : '') + '">' + esc(rarityZh(k)) + '</span>' : ''; }
  // 「你想要的」小籤（run.want；SPEC-B §5.3）
  function wanted(r, id) { return !!(r && id && Array.isArray(r.want) && r.want.indexOf(id) >= 0); }
  function wantHTML() { return '<span class="ec-want">' + esc(ui('wantTag')) + '</span>'; }
  // 空箱的字（SPEC-B §3.7）：檔裡還有（lotLeft）／這一檔賣光／lot 關
  function emptyText(r, key) {
    if ((C().lot || {}).on === false) return ui('binEmptyRound');
    try { if (r && r.shop && r.shop.lot && E().lotLeft && !E().lotLeft(r, key)) return ui('binEmptyLot'); } catch (e) { console.error(e); }
    return ui('binEmpty');
  }
  // 區名：名牌英文＋中文（C.bins[key]：X／Y 契約）；沒有就用舞台給的中文
  function binTitleHTML(key, fallback) {
    var b = (C().bins || {})[key];
    if (!b || !b.label) return esc(fallback || '');
    if (wallKey(key)) return '<span class="ec-plate' + (key === 'picks' ? ' gold' : '') + '">' + esc(W16(key === 'picks' ? 'plate' : 'plate2')) + '</span>' + esc(wallName(key));
    return '<span class="ec-plate' + (key === 'feature' ? ' gold' : '') + '">' + esc(b.label) + '</span>' + esc(b.zh || fallback || '');
  }
  // v16 牆上的頂點名盤（店主 2026-12-26「牆面上的店長推薦 改放超貴的頂點銘盤 buff也是疊滿」；engine wallOf、字＝C.v16.ui.wall）：PICKS 那一區這一趟掛的是頂點，FEATURE 改叫精選。
  //   沒有這一套的一趟（舊的、?v16=0）＝null，抽屜照舊、一字不變。標題畫面還沒開局＝CFG.wall0（先掛十張給你看）
  function W16(k, o) { var u = (C().v16 || {}).ui, x = u && u.wall && u.wall[k]; return typeof x === 'string' ? fill(x, o || {}) : ''; }
  function wall16() {
    var r = null; try { r = CFG && CFG.run ? CFG.run() : null; } catch (_) {}
    try { return r ? (E().wallOf ? E().wallOf(r) : null) : CFG && CFG.wall0 ? CFG.wall0() : null; } catch (e) { console.error(e); return null; }
  }
  function wallKey(key) { return (key === 'picks' || key === 'feature') && !!W16('name') && !!wall16(); }
  function wallName(key) { return W16(key === 'picks' ? 'name' : 'name2'); }
  function wallOn() { return S.kind === 'bin' && S.key === 'picks' && !S.sub ? wall16() : null; }   // 現在開著的就是那一面牆
  // 特價箱每一格的價：收音機抽的那張照原價（engine.bargainPriceIn；v5 第六項第二期），其他照特價（bargainPriceOf）
  function bargainPrice(id) {
    try {
      var r = liveRun();
      if (r && E().bargainPriceIn) return E().bargainPriceIn(r, C(), id);
      return E().bargainPriceOf ? E().bargainPriceOf(C(), id) : 100;
    } catch (_) { return null; }
  }
  // 收音機這一輪抽到、擺在特價箱的那張：{cell, id}｜null
  function radioOf(r) { var x = r && r.shop && r.shop.radio; return x && x.id ? x : null; }
  // 那一格的小籤：「● 電台」（色點＝那格頻率；C.radio.tag、C.tunes.colors）
  function radioTagHTML(cell) {
    var T = C().tunes || {}, R = C().radio || {}, col = (T.colors || {})[cell] || '#ccc';
    return '<span class="ec-radio" title="' + esc(((T.names || {})[cell] || '') + '・' + (R.tag || '')) + '"><i style="--tn:' + esc(col) + '" aria-hidden="true"></i><b>' + esc(R.tag || '') + '</b></span>';
  }
  function moneyHTML(n) { return '<span class="ec-money">' + esc(money(n == null ? 0 : n)) + '</span>'; }
  function relicMax() { return (E().CFG && E().CFG.relicMax) || 3; }
  // 第 I 波 I-2 修正棒：唱片袋側袋（type slot）不佔配件格——「n/3」、滿了沒、要先賣哪件都只算一般配件（上場制關著沒有側袋＝照舊）
  function slotRelic(id) { try { return !!(E().isSlotRelic && E().isSlotRelic(C(), id)); } catch (_) { return false; } }
  function relicCount(r) { return r.relics.filter(function (id) { return !slotRelic(id); }).length; }
  function pickN() { return (E().CFG && E().CFG.bargainPick) || 3; }
  function reduced() { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } }
  function toast(text, cls) {   // cls：ui.js toast 的 class（'long'＝多留一下；v8.2 帶籤效果句那幾句用）
    if (!text) return;
    if (CFG && typeof CFG.toast === 'function') { try { CFG.toast(text, cls); } catch (e) { console.error(e); } return; }
    var t = D.createElement('div'); t.className = 'lb-toast ec-toast' + (cls ? ' ' + cls : ''); t.textContent = text; app().appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 400); }, 1900);
  }
  function info(c) {
    if (!c) return Promise.resolve();
    sfx('tick');
    try {
      if (CFG && typeof CFG.info === 'function') return Promise.resolve(CFG.info(c));
      if (W.DipLabCardInfo) return W.DipLabCardInfo.open(c, { from: 'econ' });
    } catch (e) { console.error(e); }
    return Promise.resolve();
  }
  function coverSrc(c) {
    if (!c) return '';
    if (c.localCover) return (CFG.coverBase || '') + c.localCover;
    return c.coverUrl || '';
  }
  function coverImg(c) {
    var src = coverSrc(c);
    return '<span class="ec-alt" aria-hidden="true">' + esc(c ? c.album : '') + '</span>' +
      (src ? '<img alt="" src="' + esc(src) + '" draggable="false" loading="lazy" onerror="DipCoverErr(this)">' : '');
  }
  // v12（MERGED 26；新牌桌才有）：封面先抓好再掀。開一箱＝還在走過去就先抓整排（盲選那兩包也算）；買下拆開那一刻圖還沒到＝紙包抖著等，圖到了再撕（最多等 UNWRAP_WAIT）。
  //   挖寶那三張也走這裡（stalls.js → W.DipLabEcon.preload）。抓壞了就忘掉，下次再抓
  var PRE = {}, UNWRAP_WAIT = 1500;
  function preload(id) {
    var c = card(id), u = coverSrc(c); if (!u) return null;
    if (PRE[u]) return PRE[u];
    var P = PRE[u] = { st: 'wait', cbs: [], im: null };
    var done = function (s) { if (P.st !== 'wait') return; P.st = s; if (s === 'bad') delete PRE[u]; P.cbs.splice(0).forEach(function (f) { f(); }); };
    try {
      var im = P.im = new Image(); im.decoding = 'async';
      im.onload = function () { var ok = function () { done('ok'); }; if (im.decode) im.decode().then(ok, ok); else ok(); };
      im.onerror = function () { done('bad'); }; im.src = u;
    } catch (_) { done('bad'); }
    return P;
  }
  function preAll9() {
    var r = n9(); if (!r || !/^(bin|bargain|pick)$/.test(S.kind)) return;
    if (blindHere(r)) (((r.shop || {}).blind || {}).packs || []).forEach(function (P) { preload(P.id); });
    binIds().forEach(function (id) { if (!isBlind(id)) preload(id); });
  }
  function peakOf(c) { return Math.max(c.c || 0, c.o || 0, c.h || 0); }
  function starsHTML(c, o) {
    o = o || {};
    var pk = o.peak ? peakOf(c) : -1;
    return '<span class="ec-stars' + (o.col ? ' col' : '') + '">' + ATTRS.map(function (a) {
      return '<b class="' + a + ((c[a] || 0) === pk ? ' pk' : '') + (o.worn === a ? ' wn' : '') + (o.v7 && (c[a] | 0) === 6 && !c.tier ? ' s6' : '') + '"><i>' + ZH1[a] + '</i>' + (c[a] || 0) + '</b>';   // wn＝聽膩扣過的那軸（第 I 波 I-2）；s6＝v7 的一趟剛好 6 星、不是王牌的那一軸實心
    }).join('') + '</span>';
  }
  // 錢不夠：鈕停用，字寫「錢不夠」，底下小字標價（看得到差多少）
  //   go：箱子／特價箱的唱片——包包有能換錢的就多寫「・去櫃檯賣唱片」（買的時候不能順手賣，第 A 波 5）
  //   v12 S-14：新牌桌的一趟寫「還差 $n」（鈕是灰底的一行字，econ.css .n12），不寫「錢不夠」；
  //     v143：也不接「・去櫃檯賣唱片」（過得去櫃檯的時候這顆是亮的，走 sellGoHTML；灰的＝在標題畫面，過不去）
  function poorHTML(price, go, back) { var r9 = n9(); return '<span class="ec-poor' + (go ? ' ec-go' : '') + '">' + esc(r9 ? q12('econ', (back | 0) > 0 ? 'lackSell' : 'lack', { n: mt(Math.max(0, price - (back | 0) - r9.money)) }) : ui('noMoney')) + '<small>' + esc(money(price)) + (go && !r9 ? '・' + esc(ui('goCounter')) : '') + '</small></span>'; }
  // v143 試玩：買不起、背包裡有東西能換錢＝這顆可以按：關掉箱子、直接過去櫃檯「賣給老闆」（以前只寫著「去櫃檯賣唱片」，按了沒反應）。舊牌桌照舊是停用的一行字
  //   標題畫面也開得了箱子（還沒按繼續試煉）：那裡過不去櫃檯（CFG.goOk 回 false）＝照舊一行灰字「還差 $n」
  function goSell(r, price) { return !!(n9() && r && S.mode === 'buy' && price != null && (typeof CFG.goOk !== 'function' || CFG.goOk()) && canRaise(r, price)); }
  function sellGoHTML(price) { return '<span class="ec-poor ec-go"' + (K9(liveRun()) ? ' data-need="' + (price | 0) + '"' : '') + '>' + esc(ui('goCounter')) + '<small>' + esc(money(price)) + '・' + esc(q12('econ', 'lack', { n: mt(Math.max(0, price - n9().money)) })) + '</small></span>'; }
  // 錢不夠但賣一件就夠（配件）：鈕照樣寫價格，底下小字「先賣一件」
  function sellFirstHTML(price, k) { return '<span class="ec-poor ec-sf">' + esc(fill(ui('buy'), { n: mt(price) })) + '<small>' + esc(ui(k)) + '</small></span>'; }
  function maxOf(vals) { return Math.max.apply(null, vals.concat([0])); }
  function relicIconHTML(id, size) {
    try {
      if (CFG.relicIcon) return CFG.relicIcon(id, size);
      if (W.DipLabUI && W.DipLabUI.relicIcon) return W.DipLabUI.relicIcon(id, size);
    } catch (e) { console.error(e); }
    var r = relicOf(id); return '<span class="ec-ri">' + esc(((r && r.name) || '?').slice(0, 1)) + '</span>';
  }
  function range(vals) {
    if (!vals.length) return '0';
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    return lo === hi ? mt(lo) : mt(lo) + '–' + mt(hi);
  }

  // ------------------------------------------------------------------ run 的狀態
  function liveRun() { var r = null; try { r = CFG.run ? CFG.run() : null; } catch (_) {} return r && !r.over ? r : null; }
  // v12 M 線（S-10、S-13、S-14；字＝C.shop12，登記 dev/v9/build/NEWTEXT-shop.md）：新牌桌那一趟（run.v9）才有的畫法；?v9=0、舊存檔、序章挑特價箱＝null（照舊，一字不變）
  function n9() { var r = liveRun(); return r && r.v9 && r.prologue !== 'pending' && C().shop12 ? r : null; }
  function q12(g, k, o) { var U = (C().shop12 || {})[g] || {}; return typeof U[k] === 'string' ? fill(U[k], o || {}) : ''; }
  function sub12(t) { return t ? '<small class="ec-s12">' + esc(t) + '</small>' : ''; }                  // 鈕底下那行小字（\n＝換行）
  // 老闆送的（王牌那組四張；engine.isGift，沒有就看 C.gifts[run.ace]）：賣給老闆時交還（$0），小籤「老闆送的」
  function isGift(r, id) {
    if (!r || !id) return false;
    try { if (E().isGift) return !!E().isGift(r, C(), id); } catch (_) {}
    return id === ((C().aces || {})[r.ace]) || ((C().gifts || {})[r.ace] || []).indexOf(id) >= 0;
  }
  // 撿來的（第 C 波 SPEC-C §2.2 run.found：戰利品列、寶箱等收下的）：賣回一律 $400（engine.sellCore 回 found）；畫面字在 C.waveC.ui
  function foundOf(r, id, q) { if (q && q.ok) return !!q.found; return !!(r && Array.isArray(r.found) && r.found.indexOf(id) >= 0); }
  function wcUi(k) { var u = (C().waveC && C().waveC.ui) || {}; return u[k] != null ? u[k] : ''; }
  // 從唱片櫃帶來的種子（engine.isSeed；沒有就看 run.seeds）
  function isSeed(r, id) {
    if (!r || !id) return false;
    try { if (E().isSeed) return !!E().isSeed(r, C(), id); } catch (_) {}
    return Array.isArray(r.seeds) && r.seeds.indexOf(id) >= 0;
  }
  // 櫃檯賣給老闆（engine.sellQuote：跟 choose sell 同一套檢查、不改 run）→ {ok, earn, reclaim} 或 {ok:false, error}
  // 第 I 波 I-2 上場＋耐聽（configure 的 luTag(id)／earDots(id)；上場制關＝''，格子一字不變）：「上場」「替補」小標、耐聽 7 顆點
  // v8 唱片籤（dev/v8/SPEC.md §6-1）：賣給老闆那頁的格子＝封面左下角一行小字（照這一趟的快照；v8 關＝空字串）。籤跟著唱片走：賣掉就沒了
  function v8Tag(r, id) { var X = E(); return r && r.prologue !== 'pending' && X.v8On && X.v8On(r, 'tag') && X.tagOf ? X.tagOf(r, id) : null; }
  function v8TagName(k) { var U = (C().v8 && C().v8.ui) || {}; return (k && E().tagZh && E().tagZh(liveRun(), C(), k)) || (k && U.tag && U.tag[k]) || ''; }   // 片況（2026-12-24）：先問引擎——有片況的一趟「近全新」叫「平整」（近全新就是 NM 的中文，撞名）
  function v8TagHTML(r, id) { var k = v8Tag(r, id), g = !!(k && E().tagGood && E().tagGood(k)), nm = g ? C().v18.ui.tags3 : v8TagName(k); return nm ? '<span class="v8t ' + (g ? 'full' : esc(k)) + '" data-v8t="' + esc(k) + '" aria-hidden="true">' + esc(nm) + '</span>' : ''; }
  // v9 天賦「本」字（configure 的 favTag(id)／favAria(id)；dev/v9/build/NOTES-TAL.md 第二段）：這一趟的本命唱片＝封面角落一顆「本」、讀屏字接「・本命唱片」。沒給、不是本命＝''（格子一字不變）
  function favHTML(id) { try { return CFG.favTag ? CFG.favTag(id) || '' : ''; } catch (_) { return ''; } }
  function favAria(id) { try { return CFG.favAria ? CFG.favAria(id) || '' : ''; } catch (_) { return ''; } }
  // v8 盲選（dev/v8/SPEC.md §3、§6-3；施工筆記 dev/v8/build/NOTES-U2.md）：新進那箱抽屜的第一格＝那一包（binIds 前面多一個 BLIND）。
  //   拆開前：牛皮紙（三個手寫詞＝年代、原本那一箱、最高那一色）、價錢、「買下拆開」；買下＝拆紙演出（UNWRAP_MS 內演完；點抽屜任何地方＝略過；減少動態＝直接換成翻開那張）
  //   → 那一格之後就是翻開那張（封面左下角的籤）；「《…》進包包」的吐司等拆完才出（不然字先爆雷）。v8 關／沒有快照＝沒有這一格
  //   v8.2 S2（dev/v8/build/MAIN.md 第三輪；NOTES-U5）：每個空檔兩包、只能挑一包。抽屜前兩格＝'#blind0'、'#blind1'（engine blindView.packs 的索引）；
  //   在這兩格任一格，大封面那一區畫「兩包並排」（.ec-two：左右兩張牛皮紙、各自三個詞＋紙上價錢、各一顆「買下拆開」，中間直寫 C.v8.ui.blindOr「二選一」；這一格那包描框）。
  //   買一包（engine choose blindBuy which）＝列上只剩買的那一格（'#blind'＋索引＝翻開那張），另一包老闆收回（effects blindBack＝一句吐司 blindBack）。舊存檔一包（n 1）＝照舊單包畫法
  var BLIND = '#blind', UNWRAP_MS = 1100;
  function v8u(k) { var U = (C().v8 && C().v8.ui) || {}; return U[k] == null ? '' : U[k]; }
  function isBlind(id) { return typeof id === 'string' && id.indexOf(BLIND) === 0; }
  function packOf(id) { var i = parseInt(String(id).slice(BLIND.length), 10); return i > 0 ? i : 0; }
  function blindOf(r) {
    var X = E(); if (!r || r.prologue === 'pending' || !X.v8On || !X.v8On(r, 'blind') || typeof X.blindView !== 'function') return null;
    try { var v = X.blindView(r, C()); return v && (!v.bought || card(v.id)) ? v : null; } catch (e) { console.error(e); return null; }
  }
  function blindHere(r) { return S.kind === 'bin' && S.key === 'new' ? blindOf(r) : null; }
  // 抽屜前面那幾格：還沒買＝每包一格；買了＝只剩買的那一格（另一包老闆收回）
  function blindSlots(v) { return !v ? [] : v.bought ? [BLIND + (v.boughtI | 0)] : (v.packs || []).map(function (P, i) { return BLIND + i; }); }
  // 唱片籤的效果句（v8.2 S4：拆開、換籤、戰利品收下的吐司）：ui.js 給的 v8Info（engine v8TagInfo）｜沒給就直接問引擎。{k, name, fx, line}｜null
  //   v8.3 T2（dev/v8/build/MAIN.md 第四輪；NOTES-U7）：店裡的吐司一律通用效果句（{plain:true}：簽名＝「剋中直接讓王牌翻面」，不接 signNone／signDone；那兩句只留給長按唱片資訊與對決裡）
  function v8Info(k) {
    try {
      if (CFG && typeof CFG.v8Info === 'function') return CFG.v8Info(k) || null;
      var r = liveRun(); return r && E().v8TagInfo ? E().v8TagInfo(r, C(), k, { plain: true }) : null;
    } catch (e) { console.error(e); return null; }
  }
  // 一個手寫詞在紙上佔幾個字寬（中日韓字 1、其他 0.55）：寫字的那塊（.ec-pkw 寬 64%）一行放得下約 4.6 字，再長就縮字（「店長推薦精選」不壓到直的那條繩子）
  function kraftEm(w) { var n = 0; String(w || '').replace(/[\s\S]/g, function (ch) { n += /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch) ? 1 : 0.55; return ch; }); return n; }
  function kraftHTML(words) {
    return '<span class="ec-pkp" aria-hidden="true"><span class="ec-pkw">' + (words || []).map(function (w) { var n = kraftEm(w); return '<i' + (n > 4.6 ? ' style="font-size:' + (4.6 / n).toFixed(2) + 'em"' : '') + '>' + esc(w) + '</i>'; }).join('') + '</span>' +
      '<b class="ec-pkv"></b><b class="ec-pkh"></b><b class="ec-pkbow"></b><b class="ec-pktag"></b></span>';
  }
  // v8 委託（dev/v8/SPEC.md §4.3、§6-4）：買到目標（engine effects askGot）＝抽屜換成確認（lines.got；先留著／交給老闆）→ 交＝換籤面板（包包格子，跟賣給老闆那頁同一個樣子；
  //   只有 swap 裡的能點；點沒籤的那張＝直接換；有別的籤＝先問 askSwap）。抽屜裡不貼「委託」籤（規格 §4.2）
  function askOf(r) {
    var X = E(); if (!r || r.prologue === 'pending' || !X.v8On || !X.v8On(r, 'ask') || typeof X.askView !== 'function') return null;
    try { return X.askView(r, C()); } catch (e) { console.error(e); return null; }
  }
  function askSub() { return !!(S.sub && (S.sub.kind === 'askGot' || S.sub.kind === 'askSwap')); }
  function luTagHTML(id) { var t = ''; try { t = CFG.luTag ? CFG.luTag(id) || '' : ''; } catch (_) {} return t ? '<span class="ec-lu">' + esc(t) + '</span>' : ''; }
  function earHTML(id) { try { return CFG.earDots ? CFG.earDots(id) || '' : ''; } catch (_) { return ''; } }
  //   聽膩的那張：星照扣過的畫（configure 的 luCard(id)＝聽膩後的拷貝；沒膩／上場制關＝null 照原卡）
  //   片況（2026-12-24）：背包裡那張星照扣過的畫（有雜音＝最高的少 1 星、橘字）；luCard 沒給就直接問引擎 effCard
  function luStarsHTML(c, o) { var w = null; try { w = CFG.luCard ? CFG.luCard(c.id) : null; if (!w && K9(liveRun())) w = E().effCard(C(), liveRun(), c.id); } catch (_) {} if (v7run('a3')) o = Object.assign({}, o, { v7: true }); return w ? starsHTML(w, Object.assign({}, o, { worn: w.wornAxis })) : starsHTML(c, o); }
  // 這張值多少（格子上寫的）：除了王牌只剩五張、現在不能賣的時候也照寫原價（v143：原本變成「$0」，看起來像不值錢）
  function worth9(r, id) { var q = quote(r, id), x = null; if (q.ok || !n9()) return q.ok ? q.earn | 0 : 0; try { x = E().sellQuote(Object.assign({}, r, { bag: r.bag.concat(r.bag, r.bag) }), C(), id); } catch (_) {} return x && x.ok ? x.earn | 0 : 0; }
  // 片況（2026-12-24）：這張是不是被「有雜音的、洗過的最多 $n」那一條壓低了（engine sellQuote 的 low）→ 價錢下面那行小字；沒有＝''。現在不能賣（只剩五張）的也照樣講
  function lowTag9(r, id) {
    var K = K9(r), q = K ? quote(r, id) : null; if (!K) return '';
    if (!q.ok) try { q = E().sellQuote(Object.assign({}, r, { bag: r.bag.concat(r.bag, r.bag) }), C(), id); } catch (_) {}
    return q && q.ok && q.low ? K.ui((K.of(id, r) || {}).star > 0 ? 'lowTag' : 'washedTag') : '';
  }
  function quote(r, id) { try { return E().sellQuote ? E().sellQuote(r, C(), id) : { ok: false, error: 'badSell' }; } catch (_) { return { ok: false, error: 'badSell' }; } }
  // 錢不夠時要不要寫「去櫃檯賣唱片」：包包至少留 handMin() 張，最多能賣多出來的那幾張；挑最值錢的那幾張賣掉，錢加起來夠買這一張（price）才寫——
  //   賣光也不夠就只寫「錢不夠」，不引你去白賣牌（審查 A-10：開局 $1,000、7 張裡 4 張送的，最多湊 $300，原本 FEATURE $3,000 也叫你去賣）
  function raiseMax(r) {
    var k = r ? r.bag.length - handMin() : 0; if (k <= 0) return 0;
    var vals = r.bag.map(function (id) { var q = quote(r, id); return q.ok ? q.earn | 0 : 0; }).filter(function (v) { return v > 0; }).sort(function (a, b) { return b - a; });
    return vals.slice(0, k).reduce(function (s, v) { return s + v; }, 0);
  }
  function canRaise(r, price) { var m = raiseMax(r); return m > 0 && r.money + m >= price; }
  function handMin() { var r = liveRun(); return r && E().bagKeep ? E().bagKeep(r) : (E().CFG && E().CFG.handSize) || 5; }   // 片況的一趟最少留 8 張（engine bagKeep；沒有片況＝台上那五張）
  function minTx9() { var K = K9(liveRun()), n = { n: handMin() }; return K ? K.ui('sellMin', n) : fill(ui('bagSellMin'), n); }
  // D §6：序章／對決中（含等你收獎勵）點箱子＝老闆「打完再翻。」
  function busy(r) { return !!(r && (r.duel || r.prologue === 'pending' || r.pending)); }
  function canShop(r) { return !!r && E().canShop(r); }
  function sayBusy() {
    var st = ST(), t = (C().shopLines || {}).binBusy || '打完再翻。';
    if (st && st.say) st.say('o', t, { tone: 'owner', ms: 1600 });
  }
  function binInfo(key) {
    var st = ST(), bs = st && st.bins ? st.bins() : [];
    for (var i = 0; i < bs.length; i++) if (bs[i].key === key) return bs[i];
    return null;
  }

  // ------------------------------------------------------------------ 走過去（D §6：走到箱子前才翻）
  function centerOf(hotId) {
    var st = ST(), hs = st && st.hotspots ? st.hotspots() : [];
    for (var i = 0; i < hs.length; i++) if (hs[i].id === hotId) { var r = hs[i].rect; return [r[0] + r[2] / 2, r[1] + r[3] / 2]; }
    return null;
  }
  function approach(tok, hotId, stand, o) {
    o = o || {};
    var st = ST(); if (!st) return Promise.resolve(false);
    if (st.highlight && hotId) st.highlight([{ ids: [hotId] }]);
    var p = st.pos ? st.pos('p') : null, face = o.face || centerOf(hotId);
    var arrive = function () {
      if (tok !== S.token) return false;
      S.walking = false;
      if (face && st.faceTo) st.faceTo('p', face);
      if (o.dig !== false) st.pose('p', 'dig');
      return true;
    };
    if (!p || p.hidden || p.outside || !stand) return Promise.resolve(arrive());
    if (Math.round(p.x) === Math.round(stand[0]) && Math.round(p.y) === Math.round(stand[1])) return Promise.resolve(arrive());
    st.pose('p', null);
    // 站位旁邊有人（門邊等的第一位客人）：先請他讓開，不要兩個人疊在一起（RT-12；ui.js 給的 makeRoom）
    if (CFG && typeof CFG.makeRoom === 'function') try { CFG.makeRoom(stand.slice(0, 2)); } catch (e) { console.error(e); }
    S.walking = true; veil(true);
    var pr;
    try { pr = Promise.resolve(st.walkIn && D.documentElement.classList.contains('v9c') ? st.walkIn('p', [stand.slice(0, 2)], WALK, 1.3) : st.walk('p', [stand.slice(0, 2)], WALK)); } catch (e) { console.error(e); pr = Promise.resolve(); }
    return pr.catch(function () { /* 嚴格模式走不到：shop 已經印錯；照樣開 */ }).then(arrive);
  }

  // ------------------------------------------------------------------ 抽屜外框
  function veil(on) {
    if (!on) { if (S.veil) { if (S.veil._pre) W.removeEventListener('pointerdown', S.veil._pre, true); S.veil.remove(); S.veil = null; } return; }
    if (S.veil) return;
    var v = D.createElement('div'); v.className = 'ec-veil';
    if (n9()) W.addEventListener('pointerdown', v._pre = function (e) {   // 這一下按在等點的泡泡上（泡泡在按下去時就收掉了，所以要先記）
      v._bub = [].some.call(D.querySelectorAll('.ds-say.wait'), function (b) { var q = b.getBoundingClientRect(); return q.width > 2 && e.clientX >= q.left && e.clientX <= q.right && e.clientY >= q.top && e.clientY <= q.bottom; });
    }, true);
    var top = app().querySelector(':scope > .lb-top'); if (top) v.style.top = top.offsetHeight + 'px';
    // 只認「在 veil 上按下」的點擊：點舞台開抽屜的那一下，放開後瀏覽器補送的 click 會落在剛蓋上的 veil，不能當成「點外面」
    v.addEventListener('pointerdown', function (e) { e.preventDefault(); v._down = true; });
    v.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!v._down) return;
      v._down = false;
      if (S.walking) { var st = ST(); if (st && st.finish) st.finish('p'); return; }   // 走路途中點一下＝直接走到
      if (!S.open) return;
      if (v._bub) { v._bub = false; return; }       // 點的是老闆那顆泡泡＝只收泡泡
      if (S.kind === 'pick') { nudge(); return; }   // 開局挑三張：一定要挑
      if ((washOn() || stripOn()) && (S.wake && Date.now() < S.wake || Date.now() - (S.sayOff9 || 0) < 450)) return;   // 片況（2026-12-24）洗片頁：剛滑上來，連點的下一下不算；這一下是在點掉老闆那句（泡泡在按下去時收），不要連這一頁一起關（同 ui.js oSayOffAt）
      var nx = nextAt(e); if (nx && CFG && typeof CFG.next === 'function') try { CFG.next(nx); } catch (er) { console.error(er); }
      close();
    });
    app().appendChild(v); S.veil = v;
  }
  // 抽屜開著、點到店裡另一箱（或櫃檯）：關掉這個、直接過去那一箱（v143；以前只關掉，要再點一次）。點到同一箱、對戰台、客人、空地＝照舊只關掉。
  //   正在拆盲選、正在問要不要的那幾頁不換：先把這一頁收完
  function nextAt(e) {
    var st = ST(), h; if (!n9() || S.mode !== 'buy' && S.mode !== 'view' || S.sub || S.unw || !st || !st.hitAt || S.kind !== 'bin' && S.kind !== 'bargain' && S.kind !== 'relic' && S.kind !== 'wash' && S.kind !== 'untag') return null;
    try { h = st.hitAt(e.clientX, e.clientY); } catch (_) { h = null; }
    return h && h.id !== S.hotId && /^(?:(?:crate|bin):.+|counter)$/.test(h.action || '') ? { action: h.action, hot: h } : null;
  }
  function nudge() {
    var b = S.el && S.el.querySelector('[data-a=take]'); if (!b) return;
    b.classList.remove('ec-nudge'); void b.offsetWidth; b.classList.add('ec-nudge');
  }
  function mountDrawer(cls, label) {
    var el = D.createElement('div');
    el.className = 'ec-drawer ' + cls + (reduced() ? '' : ' ec-in');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label || '');
    el.addEventListener('click', onClick);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onCancel);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    veil(true);
    app().appendChild(el);
    app().classList.add('ec-open');          // 抽屜開著：後面的來客藏起來，不會半截露在抽屜上面（V12）
    S.el = el; S.open = true;
    D.addEventListener('keydown', onKey, true);
    W.addEventListener('resize', onResize);
    return el;
  }
  var rzT = 0;
  function onResize() { clearTimeout(rzT); rzT = setTimeout(function () { if (S.open) { render(); refocus(0); } }, 120); }
  function onKey(e) {
    if (!S.open || (W.DipLabCardInfo && W.DipLabCardInfo.isOpen())) return;
    if (e.key === 'Escape' && S.kind !== 'pick') { e.preventDefault(); e.stopPropagation(); if (S.sub && S.sub.kind === 'askSwap' && S.sub.pick) { S.sub.pick = null; render(); } else if (S.sub && !askSub()) { S.sub = null; render(); } else close(); }
    else if (e.key === 'ArrowLeft' && S.kind === 'bin' && !S.sub) { e.preventDefault(); flip(-1); }
    else if (e.key === 'ArrowRight' && S.kind === 'bin' && !S.sub) { e.preventDefault(); flip(1); }
  }
  // 抽屜高（開的時候量一次，給 stage.focus 的 panelMin）；高度變了（變高或變矮）就重新對焦——
  //   變矮沒對焦會在店景與抽屜之間露出一條來客（RT-5／V12：櫃檯「先賣一件」）
  function refocus(ms) {
    var st = ST(); if (!st || !st.focus || !S.el || !S.hotId) return Promise.resolve();
    var h = S.el.offsetHeight;
    if (S.focusH != null && Math.abs(h - S.focusH) < 2 && ms !== 0) return Promise.resolve();
    S.focusH = h;
    return Promise.resolve(st.focus(S.hotId, { panelMin: h, ms: ms == null ? 300 : ms })).catch(function (e) { console.error(e); });
  }

  function close() {
    var was = S.open || S.walking;
    if (S.unw) { var u0 = S.unw; S.unw = null; clearTimeout(u0.t); blindToast(u0.res); }   // v8 盲選拆紙中關掉：吐司照出（帶籤＝接效果句，同 unwrapDone；rev3 B1）
    if (S.w9) { washStop9(true); S.w9 = null; }   // 片況（2026-12-24）：洗到一半關掉（早就洗好、存好了）＝不演了，老闆那句照說
    S.token++;
    var st = ST();
    if (S.el) { S.el.remove(); S.el = null; }
    app().classList.remove('ec-open');
    veil(false);
    D.removeEventListener('keydown', onKey, true);
    W.removeEventListener('resize', onResize);
    clearTimeout(S.lpT); clearTimeout(S.lpOpenT); S.lpFired = false; S.lpTile = null;
    var focused = S.focusH != null, wasWalking = S.walking;
    S.open = false; S.walking = false; S.kind = null; S.sub = null; S.focusH = null; S.hotId = null;
    if (was && st) {
      if (st.highlight) st.highlight([]);
      if (wasWalking && st.finish) st.finish('p');
      if (st.pose) st.pose('p', null);
      if (focused && st.unfocus) Promise.resolve(st.unfocus(300)).catch(function (e) { console.error(e); });
    }
    var r = S.res; S.res = null;
    if (r) r(S.result === undefined ? undefined : S.result);
    S.result = undefined;
  }

  // ------------------------------------------------------------------ 開
  function begin(kind, o) {
    close();
    var tok = ++S.token;
    S.at9 = binAt9 && kind === 'bin' && binAt9.key === o.key ? binAt9 : null;
    S.kind = kind; S.key = o.key; S.hotId = o.hotId; S.label = o.label; S.titleHTML = o.title || null; S.mode = o.mode; S.items = o.items || null;
    S.idx = 0; S.sel = []; S.sub = null; S.prompt = o.prompt || ''; S.focusId = null; S.maxHit = false; S.wake = 0; S.result = kind === 'pick' ? null : undefined;
    S.tab = o.tab || 'relic'; S.spick = null; S.sp9 = []; S.sp9keep = null; S.sp9max = false; S.rsel = null; S.goal9 = null; S.goalP = o.price | 0; S.goalB = o.back || null; S.w9 = null; if (o.sub) S.sub = o.sub;   // v8 委託：買到還沒決定（got）重開＝直接回到確認
    if (binAt9 && binAt9.key === 'sale' && kind === 'bargain') { var L9 = (liveRun() || { shop: {} }).shop.bargain || []; S.sel = (binAt9.ids || []).filter(function (id) { return L9.indexOf(id) >= 0; }); }
    binAt9 = null;
    var pr = new Promise(function (res) { S.res = res; });
    try { preAll9(); } catch (e) { console.error(e); }
    approach(tok, o.hotId, o.stand, { dig: o.dig, face: o.face }).then(function (arrived) {
      if (tok !== S.token) return;
      mountDrawer('ec-' + kind, o.label);
      render();
      wake(kind);
      refocus();
      if (csOn()) sellOpened();
    });
    return pr;
  }

  // 剛講完「隨便挑三張。」就滑上來、買到委託那張換成確認頁（v12 P-1）：先淡、亮了才收真人的點（自動測試與 ?fast=1 的 talk＝0，不受影響）
  function wake(kind) {
    var P = kind === 'pick' || kind === 'ask' || kind === 'wash' || kind === 'untag' ? p12() : null, el = S.el; if (!P || !(P.talk > 0) || !el) return;
    var ms = kind === 'wash' || kind === 'untag' ? WASH_WAKE : P.talk;   // 片況（2026-12-24）洗片頁：手指還停在剛剛點「洗片」的地方，頭 0.7 秒不收（點外面關掉也不算）
    S.wake = Date.now() + ms; el.classList.add('ec-p12', 'ec-wake');
    setTimeout(function () { el.classList.remove('ec-wake'); }, ms);
  }

  function openBin(key) {   // key 也可以給 { key, id }：打開就停在那一張（v17 櫃子的提示）
    if (!ok('openBin')) return Promise.resolve();
    if (key && typeof key === 'object') { binAt9 = { key: key.key, id: key.id, i: 0 }; key = key.key; }
    if (key === 'sale') return openBargain();
    var r = liveRun();
    if (busy(r)) { sayBusy(); return Promise.resolve(); }
    var b = binInfo(key);
    if (!b) { console.warn('[econ] 沒有這一箱：' + key); return Promise.resolve(); }
    var shop = !!r && canShop(r);
    var items = null, w16 = wallKey(key); if (w16) b = Object.assign({}, b, { label: wallName(key) });
    if (w16 && key === 'picks') items = null;
    else if (!r) items = ((C().bins || {})[key] || {}).pool ? C().bins[key].pool.filter(card).slice(0, 6) : [];
    else if (!shop) items = ((r.shop && r.shop.bins && r.shop.bins[key]) || []).slice();
    return begin('bin', { key: key, hotId: b.hotId, label: b.label, title: binTitleHTML(key, b.label), stand: b.stand, mode: shop ? 'buy' : 'view', items: items });
  }
  function openBargain() {
    if (!ok('openBargain')) return Promise.resolve();
    var r = liveRun();
    if (busy(r)) { sayBusy(); return Promise.resolve(); }   // 序章途中點特價箱也一樣（序章那次由劇本 O13 直接叫 bargainPick）
    if (r && E().canBargainPick(r)) return bargainPick({}).then(function () {});   // 再來一夜還沒挑開局三張
    var b = binInfo('sale') || { hotId: 'bin:sale', label: ui('bargainTitle'), stand: null };
    var shop = !!r && canShop(r);
    if (shop && !(r.shop.bargain || []).length) {
      if (n9() && CFG && typeof CFG.next === 'function') { CFG.next({ say: ui('bargainEmpty') }); return Promise.resolve(); }   // 買光之後再點一次：馬上講的話，2 毫秒就被來客那頁重畫收掉（看起來像沒反應）→ 畫好才講（ui.js econCall）
      var st = ST(); if (st && st.say) st.say('o', ui('bargainEmpty'), { tone: 'owner', ms: 2200 });
      return Promise.resolve();
    }
    var items = null;
    if (!r) items = (((C().bargain || {}).pool) || []).filter(card).slice(0, 6);
    else if (!shop) items = ((r.shop && r.shop.bargain) || []).slice();
    return begin('bargain', { key: 'sale', hotId: b.hotId, label: ui('bargainTitle') || b.label, stand: b.stand, mode: shop ? 'buy' : 'view', items: items });
  }
  function bargainPick(o) {
    o = o || {};
    if (!ok('bargainPick')) return Promise.resolve(null);
    var r = liveRun();
    if (!r || !E().canBargainPick(r)) { console.warn('[econ] 現在不能挑特價箱'); return Promise.resolve(null); }
    var b = binInfo('sale') || { hotId: 'bin:sale', label: ui('bargainTitle'), stand: null };
    return begin('pick', { key: 'sale', hotId: b.hotId, label: ui('bargainTitle') || b.label, stand: b.stand, mode: 'pick', prompt: o.prompt || ui('bargainPrompt') });
  }
  function openRelicShop(o0) {
    if (!ok('openRelicShop')) return Promise.resolve();
    var r = liveRun();
    if (!r) return Promise.resolve();
    if (busy(r)) { sayBusy(); return Promise.resolve(); }
    var st = ST(), stand = st && st.spot ? st.spot('pay') : null;
    var o = st && st.pos ? st.pos('o') : null, shop = canShop(r);
    // 兩位客人之間才有「賣給老闆」分頁（engine.canShop＝sell 的時機）；其他時候只看配件
    return begin('relic', { key: 'counter', hotId: 'counter', label: ui('relicTitle'), stand: stand, mode: shop ? 'buy' : 'view', dig: false, face: o ? [o.x, o.y] : null,
      tab: shop && o0 && o0.tab === 'sell' ? 'sell' : 'relic', price: shop && o0 ? o0.price | 0 : 0, back: shop && o0 && o0.back || null });
  }
  function openCounterSell(o) { return openRelicShop({ tab: 'sell', price: o && o.price | 0, back: o && o.back }); }   // price＝為了買那張（片況的一趟）：上面那行寫還差多少；back＝從哪一箱來的（湊夠了「回去買」）
  // 片況（2026-12-24；店主「可以靠找老闆洗片恢復一些」）：找老闆洗片。走到櫃檯、開、關、收場都跟賣給老闆同一套，只是自己一頁（kind 'wash'；內容在 washHTML）
  function openWash() {
    if (!ok('openWash')) return Promise.resolve();
    var r = liveRun(), K = K9(r); if (!K) return Promise.resolve();
    if (busy(r)) { sayBusy(); return Promise.resolve(); }
    if (!canShop(r)) return Promise.resolve();
    var st = ST(), o = st && st.pos ? st.pos('o') : null;
    return begin('wash', { key: 'counter', hotId: 'counter', label: K.ui('wash'), stand: st && st.spot ? st.spot('pay') : null, mode: 'buy', dig: false, face: o ? [o.x, o.y] : null });
  }

  // v18 移除標籤：走位、開關都跟洗片同一套，自己一頁（stripHTML）
  function openStrip() {
    if (!ok('openStrip')) return Promise.resolve();
    var r = liveRun(); if (!r || !E().v18Has || !E().v18Has(r, 'strip')) return Promise.resolve();
    if (busy(r)) { sayBusy(); return Promise.resolve(); }
    if (!canShop(r)) return Promise.resolve();
    var st = ST(), o = st && st.pos ? st.pos('o') : null;
    return begin('untag', { key: 'counter', hotId: 'counter', label: U18().strip, stand: st && st.spot ? st.spot('pay') : null, mode: 'buy', dig: false, face: o ? [o.x, o.y] : null });
  }

  // ------------------------------------------------------------------ 每一種抽屜的內容
  function binIds() {
    var r = liveRun();
    var W = wallOn(); if (W) return W.list.map(function (x) { return x.id; }).filter(card);   // v16 牆上的頂點名盤：十格都在，賣掉的也看得到
    if (S.kind === 'bin') { var ids0 = S.mode === 'buy' ? ((r && r.shop.bins[S.key]) || []).filter(card) : (S.items || []); return blindSlots(blindHere(r)).concat(ids0); }   // v8 盲選：新進那箱前兩格（v8.2 S2 兩包）
    if (S.kind === 'bargain' || S.kind === 'pick') return (S.mode === 'view' ? (S.items || []) : ((r && r.shop.bargain) || [])).filter(card);
    return [];
  }
  function headHTML(title, extra) {
    var r = liveRun(), w = '', W6 = wallOn(), under = W6 ? '<small class="ec-rot">' + esc(W6.list[0] && W6.list[0].tag ? W16('sub18') : W16('sub', { n: mt(W6.step) })) + '</small>' : rotates9() && !quiet9() ? '<small class="ec-rot">' + esc(q12('econ', 'rotate')) + '</small>' : '';   // v12 TP24：區名下面一行灰字「客人走了就換一排」
    if (S.mode === 'buy' && r) {
      w = '<span class="ec-wallet">' + moneyHTML(r.money) +
        (S.kind === 'relic' && S.tab !== 'sell'
          ? '<span class="ec-rl">' + r.relics.map(function (id) { return '<i>' + relicIconHTML(id, 16) + '</i>'; }).join('') + '<small>' + relicCount(r) + '/' + relicMax() + '</small></span>'
          : '<span class="ec-bag">' + esc(fill(ui('bag'), { n: r.bag.length + (r.ace ? 1 : 0) })) + '</span>') + '</span>';
    }
    var x = S.kind === 'pick' ? '' : '<button type="button" class="ec-x" data-a="close" aria-label="' + esc(ui('close')) + '">✕</button>';
    var t = S.titleHTML && title === S.label ? S.titleHTML : esc(title);
    // 櫃檯（兩位客人之間）：標題換成兩個分頁「配件／賣給老闆」（第 A 波 5）
    if (S.kind === 'relic' && S.mode === 'buy' && !S.sub) t = '<span class="ec-tabs" role="tablist">' + [['relic', 'relicTab'], ['sell', 'sellTab']].map(function (x2) {
      var on = (S.tab || 'relic') === x2[0];
      return '<button type="button" class="ec-tab' + (on ? ' on' : '') + '" role="tab" aria-selected="' + on + '" data-a="tab" data-t="' + x2[0] + '">' + esc(ui(x2[1])) + '</button>';
    }).join('') + '</span>';
    return '<div class="ec-hd' + ((W6 ? true : S.key === 'feature' && !wallKey('feature')) ? ' ec-feat' : '') + (S.kind === 'relic' && S.mode === 'buy' && !S.sub ? ' ec-hdtabs' : '') + '"><b class="ec-ttl' + (under ? ' ec-ttl2' : '') + '">' + (under ? '<span>' + t + '</span>' + under : t) + '</b>' + (extra || '') + w + x + '</div>';
  }
  // v12 TP24：這一箱是不是每位客人之間換一排（engine shelve：一檔貨開著、這一輪有檔）。特價箱、櫃檯是整輪的，不寫
  function rotates9() { var r = n9(); return !!(r && S.kind === 'bin' && S.mode === 'buy' && !S.sub && (C().lot || {}).on !== false && r.shop && r.shop.lot); }
  // 一張大封面翻著看（箱子）
  var binAt9 = null;   // 「回去買」：下一次開這一箱時停在哪一張（begin 用掉）
  function binHTML() {
    var ids = binIds(), r = liveRun();
    if (S.at9) { var i9 = ids.indexOf(S.at9.id); if (i9 < 0 && isBlind(S.at9.id || '')) i9 = Math.min(S.at9.i | 0, ids.length - 1); if (i9 >= 0) S.idx = i9; S.at9 = null; }
    if (!ids.length) return headHTML(S.label) + '<p class="ec-empty">' + esc(emptyText(r, S.key)) + '</p>';
    if (S.idx >= ids.length) S.idx = ids.length - 1;
    if (S.idx < 0) S.idx = 0;
    var W = wallOn(); if (W) return wallHTML(W, r, ids);
    var bv = isBlind(ids[S.idx]) ? blindHere(r) : null;   // v8 盲選那一格：還沒買＝牛皮紙（兩包＝並排）；買了＝翻開那張（拆紙中蓋著紙）
    var n = ids.length;
    return headHTML(S.label) +
      '<div class="ec-flip">' +
        (bv && !bv.bought ? ((bv.packs || []).length > 1 ? blindTwoHTML(bv, r, n) : blindOneHTML(bv, r, n)) : cardOneHTML(card(bv ? bv.id : ids[S.idx]), r, n, bv)) +
        '<div class="ec-strip">' +
          '<button type="button" class="ec-nav" data-a="prev" aria-label="' + esc(ui('prev')) + '"' + (n < 2 ? ' disabled' : '') + '>‹</button>' +
          '<div class="ec-ths">' + ids.map(function (id, i) {
            if (isBlind(id)) {
              var b2 = blindHere(r), k2 = b2 && b2.bought && !S.unw ? card(b2.id) : null, P2 = b2 && !b2.bought ? (b2.packs || [])[packOf(id)] : null;
              if (!k2) return '<button type="button" class="ec-th ec-thpk' + (i === S.idx ? ' on' : '') + '" data-a="go" data-i="' + i + '" aria-label="' + esc(v8u('blind') + (P2 ? '：' + (P2.words || []).join('、') : '')) + '"><span class="ec-thc"><span class="ec-pkp"><b class="ec-pkv"></b><b class="ec-pkh"></b></span></span></button>';
              id = k2.id;
            }
            var k = card(id);
            var kr = rarityOf(k), kw = wanted(r, id);
            return '<button type="button" class="ec-th' + (i === S.idx ? ' on' : '') + (kr ? ' r-' + kr : '') + (kw ? ' ec-w' : '') + '" data-a="go" data-i="' + i + '" aria-label="' + esc(k.artist + '《' + k.album + '》' + (kr ? '・' + rarityZh(kr) : '') + (kw ? '・' + ui('wantTag') : '') + favAria(id)) + '"><span class="ec-thc">' + coverImg(k) + favHTML(id) + '</span></button>';
          }).join('') + '</div>' +
          '<button type="button" class="ec-nav" data-a="next" aria-label="' + esc(ui('next')) + '"' + (n < 2 ? ' disabled' : '') + '>›</button>' +
        '</div>' +
      '</div>';
  }
  // v16 牆上的頂點名盤：左邊大封面（金框）、右邊名字／星數／買；中間一行＝三種籤＋效果；下面十張小封面跟牆上同一個順序（賣掉的變淡）。剛買下的那張：三種籤一個一個蓋上去
  function wallHTML(W, r, ids) {
    var x = W.list[S.idx], c = card(x.id), n = ids.length, mine = W.got.indexOf(x.id) >= 0, pr = x.price || W.price, buy = S.mode === 'buy' && !!r, can = buy && !x.sold && r.money >= pr;   // v18：一般唱片＋三個標籤的比頂點便宜，一張一個價
    var pop = S.wgot && S.wgot.id === x.id && Date.now() - S.wgot.t < 1500 ? Date.now() - S.wgot.t : -1;
    var btn = x.sold ? '<span class="ec-wsold">' + esc(W16(mine ? 'got' : 'sold')) + '<small>' + esc(W16('soldSub')) + '</small></span>'
      : !buy ? '<span class="ec-pv">' + esc(money(pr)) + '</span>'
        : !can && goSell(r, pr) ? '<button type="button" class="ec-buy lb-btn ec-togo" data-a="sellgo">' + sellGoHTML(pr) + '</button>'
          : '<button type="button" class="ec-buy lb-btn pri" data-a="buy" data-cid="' + esc(x.id) + '"' + (can ? '' : ' disabled') + '>' + (can ? esc(fill(ui('buy'), { n: mt(pr) })) : poorHTML(pr, canRaise(r, pr))) + '</button>';
    var T = (C().v8 || {}), fx = null; try { fx = r && E().v8TagInfo ? E().v8TagInfo(r, C(), 'full', { plain: true }) : null; } catch (e) { console.error(e); }
    var ft = fx && fx.fx ? fx.fx : fill((((T.ui || {}).fx) || {}).full || '', { hit: ((T.tag || {}).first || {}).hit | 0, cut: ((T.tag || {}).mint || {}).cut | 0 });
    var tags = ['first', 'mint', 'sign'].map(function (k, i) { return '<b class="' + k + '" style="--i:' + i + '">' + esc(v8TagName(k)) + '</b>'; }).join('') + '<span>' + esc(ft) + '</span>', tri = '';
    if (x.reg) { var f3 = null; try { f3 = E().v8TagInfo(r, C(), x.tag, { plain: true, v8: r ? null : { tag: C().v18.tag } }); } catch (e) { console.error(e); } tri = ' tri'; tags = ((f3 && f3.parts) || []).map(function (y, i) { return '<p><b class="' + esc(y.k) + '" style="--i:' + i + '">' + esc(y.name) + '</b><span>' + esc(y.fx) + '</span></p>'; }).join(''); }   // 三個標籤：一行一個
    return headHTML(S.label) +
      '<div class="ec-flip ec-wall' + (pop >= 0 ? ' pop' : '') + '"' + (pop > 0 ? ' style="--ec-pop:-' + pop + 'ms"' : '') + '>' +
        '<div class="ec-one' + (x.sold && !(mine && pop >= 0) ? ' off' : '') + '">' +
          '<button type="button" class="ec-cv' + (x.reg ? ' r-tri' : ' r-apex') + '" data-a="info" data-cid="' + esc(x.id) + '" aria-label="' + esc(c.artist + '《' + c.album + '》' + (x.sold ? '・' + W16(mine ? 'got' : 'sold') : '') + offAria9('bin', x.id, r) + '：' + ui('infoAria')) + '">' + coverImg(c) +
            '<span class="ec-play" aria-hidden="true"></span><span class="ec-pos">' + (S.idx + 1) + '／' + n + '</span>' + (x.sold ? '' : offStk('bin', x.id, r)) + '</button>' +
          '<div class="ec-meta"><div class="ec-ar">' + esc(c.artist) + '</div><div class="ec-al">' + esc(c.album) + '</div><div class="ec-yr">' + esc(c.year || '') + rarHTML(c) + '</div>' + starsHTML(x.reg ? binCard(c) : c, { peak: S.mode === 'buy' }) + btn + '</div>' +   // 一般唱片：跟箱子裡一樣，寫這一輪的星數（買下來就是這幾顆）
        '</div>' +
        '<div class="ec-wtag' + tri + '">' + tags + '</div>' +
        '<div class="ec-strip"><div class="ec-ths">' + ids.map(function (id, i) {
          var k = card(id), y = W.list[i];
          return '<button type="button" class="ec-th' + (y.reg ? ' r-tri' : ' r-apex') + (i === S.idx ? ' on' : '') + (y.sold ? ' sold' : '') + '" data-a="go" data-i="' + i + '" aria-label="' + esc(k.artist + '《' + k.album + '》' + (y.sold ? '・' + W16('sold') : '')) + '"><span class="ec-thc">' + (y.sold ? '<i>' + esc(W16('soldS')) + '</i>' : coverImg(k)) + '</span></button>';
        }).join('') + '</div></div>' +
      '</div>';
  }
  // 大封面那一格（一般唱片；bv＝v8 盲選翻開的那張：封面角落掛籤，拆紙中蓋著兩半紙往外撕）
  function cardOneHTML(c, r, n, bv) {
    var btn = '';
    if (S.mode === 'buy' && r) {
      var price = E().priceOf(C(), c);
      var owned = r.bag.indexOf(c.id) >= 0;
      var can = price != null && !owned && r.money >= price;   // 買的時候不能順手賣（第 A 波 5：移出包包只走櫃檯）：錢不夠就停用、指去櫃檯
      if (!can && !owned && goSell(r, price)) btn = '<button type="button" class="ec-buy lb-btn ec-togo" data-a="sellgo">' + sellGoHTML(price) + '</button>';
      else btn = '<button type="button" class="ec-buy lb-btn pri" data-a="buy" data-cid="' + esc(c.id) + '"' + (can ? '' : ' disabled') + '>' +
        (owned ? esc(bv && bv.bought && n9() ? q12('ui', 'got') : ui('owned')) : !can ? poorHTML(price, price != null && canRaise(r, price)) : esc(fill(ui('buy'), { n: mt(price) }))) + '</button>';
    } else {   // 只看（標題畫面、現在還不能買）：照樣標價
      var pv = E().priceOf(C(), c);
      if (pv != null) btn = '<span class="ec-pv">' + esc(money(pv)) + '</span>';
    }
    var feat = S.key === 'feature', rk = rarityOf(c), wt = wanted(r, c.id) ? wantHTML() : '';
    var unw = bv && S.unw && S.unw.id === c.id ? S.unw : null;
    return '<div class="ec-one' + (unw ? ' ec-unwing' + (unw.wait ? ' ec-unwait' : '') : '') + '"' + (unw && !unw.wait ? ' style="--ec-unw:-' + Math.min(UNWRAP_MS, Date.now() - unw.t0) + 'ms"' : '') + '>' +
          '<button type="button" class="ec-cv' + (rk ? ' r-' + rk : '') + '" data-a="info" data-cid="' + esc(c.id) + '" aria-label="' + esc(c.artist + '《' + c.album + '》' + (wt ? '・' + ui('wantTag') : '') + (bv && v8Tag(r, c.id) ? '・' + v8TagName(v8Tag(r, c.id)) : '') + offAria9(bv ? 'blind' : 'bin', c.id, r) + favAria(c.id) + '：' + ui('infoAria')) + '">' + coverImg(c) +
            '<span class="ec-play" aria-hidden="true"></span><span class="ec-pos">' + (S.idx + 1) + '／' + n + '</span>' + (feat ? rarHTML(c, 'ec-rbig') : '') + offStk(bv ? 'blind' : 'bin', c.id, r) + (bv ? v8TagHTML(r, c.id) : '') + favHTML(c.id) +
            (unw ? '<span class="ec-unw" aria-hidden="true"><span class="l">' + kraftHTML(bv.words) + '</span><span class="r">' + kraftHTML(bv.words) + '</span></span>' : '') + '</button>' +
          '<div class="ec-meta"><div class="ec-ar">' + esc(c.artist) + '</div><div class="ec-al">' + esc(c.album) + '</div><div class="ec-yr">' + esc(c.year || '') + (feat ? '' : rarHTML(c)) + wt + '</div>' +
            starsHTML(binCard(c), { peak: S.mode === 'buy', v7: !!v7run('a3') }) + btn + '</div>' +   // v7 a3 的一趟：架上那張畫這一輪壓過的星數（買到的就是這個版本；價錢照舊看原卡）
        '</div>';
  }
  function blindBuyHTML() { return n9() ? '<span class="ec-poor ec-go">' + esc(v8u('blindBuy')) + '<small>' + esc(q12('econ', 'blindSub')) + '</small></span>' : esc(v8u('blindBuy')); }   // v12 S-14：底下寫「一包一張」
  // v8 盲選那一包（還沒買）：牛皮紙＋三個手寫詞；右邊「盲選」、價錢、「買下拆開」（錢不夠＝跟一般唱片同一個停用樣子）
  function blindOneHTML(v, r, n) {
    var btn = '', price = v.price | 0;
    if (S.mode === 'buy' && r && v.why === 'noMoney' && goSell(r, price)) btn = '<button type="button" class="ec-buy lb-btn ec-bbl ec-togo" data-a="sellgo">' + sellGoHTML(price) + '</button>';
    else if (S.mode === 'buy' && r) btn = '<button type="button" class="ec-buy lb-btn pri ec-bbl" data-a="blind"' + (v.can ? '' : ' disabled') + '>' +
      (v.why === 'noMoney' ? poorHTML(price, canRaise(r, price)) : blindBuyHTML()) + '</button>';
    return '<div class="ec-one ec-blind">' +
        '<div class="ec-cv ec-pk" role="img" aria-label="' + esc(v8u('blind') + '：' + (v.words || []).join('、') + '・' + money(price)) + '">' + kraftHTML(v.words) +
          '<span class="ec-pos">' + (S.idx + 1) + '／' + n + '</span></div>' +
        '<div class="ec-meta"><div class="ec-al">' + esc(v8u('blind')) + '</div><div class="ec-pv ec-bpv">' + esc(money(price)) + '</div>' + btn + '</div>' +
      '</div>';
  }
  // v8.2 S2：兩包並排（還沒買；抽屜前兩格任一格都畫這個）。每包一欄：牛皮紙（三個手寫詞、左上幾／幾、右上價錢貼紙；點紙＝選它）＋「買下拆開」（data-w＝哪一包）；
  //   中間直寫「二選一」。這一格那包描框（.on）。錢不夠＝兩顆都是一般唱片那種停用樣子；只看（現在還不能買）＝沒有鈕
  function blindTwoHTML(v, r, n) {
    var ids = binIds(), cur = packOf(ids[S.idx]);
    var col = function (P) {
      var price = P.price | 0, btn = '', i = ids.indexOf(BLIND + P.i);
      if (S.mode === 'buy' && r && v.why === 'noMoney' && goSell(r, price)) btn = '<button type="button" class="ec-buy lb-btn ec-bbl ec-togo" data-a="sellgo">' + sellGoHTML(price) + '</button>';
      else if (S.mode === 'buy' && r) btn = '<button type="button" class="ec-buy lb-btn pri ec-bbl" data-a="blind" data-w="' + P.i + '"' + (v.can ? '' : ' disabled') + '>' +
        (v.why === 'noMoney' ? poorHTML(price, canRaise(r, price)) : blindBuyHTML()) + '</button>';
      return '<div class="ec-pc' + (P.i === cur ? ' on' : '') + '">' +
          '<button type="button" class="ec-cv ec-pk ec-pk2" data-a="go" data-i="' + i + '" aria-label="' + esc(v8u('blind') + '：' + (P.words || []).join('、') + '・' + money(price)) + '">' + kraftHTML(P.words) +
            '<span class="ec-pos">' + (i + 1) + '／' + n + '</span><span class="ec-pkpr" aria-hidden="true">' + esc(money(price)) + '</span></button>' +
          btn + '</div>';
    };
    var P = v.packs || [];
    return '<div class="ec-one ec-blind ec-two" role="group" aria-label="' + esc(v8u('blind') + v8u('blindOr')) + '">' + col(P[0]) +
        '<span class="ec-or" aria-hidden="true"><i>' + esc(v8u('blindOr')) + '</i></span>' + col(P[1]) + '</div>';
  }
  // 特價箱（挑三張免費／之後每張 $100–300、最多三張／只看）：六格；每格封面下標那張的特價（序章挑三張那次劃掉＝免費）
  function gridHTML() {
    var ids = binIds(), r = liveRun(), pick = S.kind === 'pick', view = S.mode === 'view';
    S.sel = S.sel.filter(function (id) { return ids.indexOf(id) >= 0; });
    var extra = pick ? '<span class="ec-cnt">' + S.sel.length + '／' + pickN() + '</span>' : '';
    var title = pick ? S.label + '　' + S.prompt : S.label;
    if (pick && S.prompt) extra = '<span class="ec-free">' + esc(ui('bargainFree')) + '</span>' + extra;
    var fc = S.focusId && card(S.focusId);
    var rad = radioOf(r);
    // 背包裡已經有的那張（客人掉的剛好同一張）：跟一般箱子一樣寫「背包裡有了」、不能勾（v143：原本勾得起來、按「買下」沒反應，一起勾的也買不成）。舊牌桌照舊
    var own9 = function (id) { return !pick && !view && !!n9() && r.bag.indexOf(id) >= 0; };
    S.sel = S.sel.filter(function (id) { return !own9(id); });
    // 片況（2026-12-24）：左下角貼紙（開局免費挑的算老闆送的＝gift），價錢讓到右邊（econ.css；擠不下＝往上一行，fitTags9）；老闆找回來的那張左上寫「幫你找到的」（也是你想要的＝只寫這個）
    var wh9 = pick ? 'gift' : 'bargain', K = K9(r), fd9 = K && E().condFind ? E().condFind(r) : null;
    var tiles = ids.map(function (id) {
      var c = card(id), on = S.sel.indexOf(id) >= 0, bp = bargainPrice(id), isRad = !!rad && rad.id === id, w = wanted(r, id), fd = !!fd9 && fd9 === id;
      if (own9(id)) return '<button type="button" class="ec-tile own9" data-a="tog" data-cid="' + esc(id) + '" disabled aria-label="' + esc(c.artist + '《' + c.album + '》：' + ui('owned')) + '"><span class="ec-tcv">' + coverImg(c) + '<span class="ec-pt">' + esc(ui('owned')).replace('裡', '裡<wbr>') + '</span></span>' + starsHTML(c, { col: true }) + '</button>';
      var pt = bp == null ? '' : '<span class="ec-pt' + (pick ? ' free' : '') + '">' + (pick ? '<s>' + esc(money(bp)) + '</s>' : esc(fill(ui('bargainEach'), { n: mt(bp) }))) + '</span>';
      return '<button type="button" class="ec-tile' + (on ? ' sel' : '') + '" data-a="' + (view ? 'info' : 'tog') + '" data-cid="' + esc(id) + '"' + (bp == null ? '' : ' data-price="' + bp + '"') + (view ? '' : ' aria-pressed="' + on + '"') +
        ' aria-label="' + esc(c.artist + '《' + c.album + '》' + (isRad ? '（' + ((C().radio || {}).tag || '') + '）' : '') + (fd ? '・' + K.ui('found') : w ? '・' + ui('wantTag') : '') + offAria9(wh9, id, r) + favAria(id) + (bp == null ? '' : (pick ? '（免費）' : ' ' + money(bp)))) + '"' + (isRad ? ' data-radio="1"' : '') + '><span class="ec-tcv">' + coverImg(c) + (on ? '<span class="ec-chk" aria-hidden="true">✓</span>' : '') + (isRad ? radioTagHTML(rad.cell) : '') + (fd ? '<span class="ec-fd9">' + esc(K.ui('found')) + '</span>' : w ? wantHTML() : '') + offStk(wh9, id, r) + pt + favHTML(id) + '</span>' + starsHTML(c, { col: true }) + '</button>';
    }).join('');
    var foot = '';
    if (pick) foot = '<button type="button" class="lb-btn pri big wide" data-a="take"' + (S.sel.length === pickN() ? '' : ' disabled') + '>' + esc(ui('bargainTake')) + '</button>';
    else if (!view && r) {
      var k = S.sel.length, price = bargainTotal(S.sel);   // 包包不限張數（店主 11-16）：放得下，錢夠就能買
      var can = k >= 1 && k <= pickN() && r.money >= price;
      var cheapest = Math.min.apply(null, ids.filter(function (id) { return !own9(id); }).map(bargainPrice).filter(function (v) { return v != null; }).concat([Infinity]));
      var none9 = cheapest === Infinity && !!n9();   // v143：箱裡剩下的背包裡都有了、或整箱剛買光（抽屜還沒收的那 0.6 秒）；原本算出「還差 $Infinity」
      var poorAll = !none9 && r.money < cheapest;   // 連最便宜的一張都買不起
      var label = k < 1 ? (none9 ? esc(ui('owned')) : poorAll ? (n9() ? poorHTML(cheapest, canRaise(r, cheapest)) : esc(ui('noMoney'))) : esc(ui('bargainHint'))) : can ? esc(fill(ui('bargainBuy'), { n: mt(price) })) : poorHTML(price, canRaise(r, price));
      var need = k < 1 ? (poorAll ? cheapest : null) : can || k > pickN() ? null : price;   // 這時候差的是哪個價錢（沒差＝null）
      foot = need != null && goSell(r, need) ? '<button type="button" class="lb-btn big wide ec-togo" data-a="sellgo" data-total="' + price + '">' + sellGoHTML(need) + '</button>'
        : '<button type="button" class="lb-btn pri big wide" data-a="bbuy"' + (can ? '' : ' disabled') + ' data-total="' + price + '">' + label + '</button>';
    }
    // v12 P-4：點哪張，下面就是哪張的名字＋老闆那句（pitch；沒寫的那幾張只有名字）；還沒點＝教一下怎麼用；挑滿三張又點第四張＝說最多三張
    if (!fc && fd9 && !pick && !view && ids.indexOf(fd9) >= 0) fc = card(fd9);   // 片況：還沒點哪張，先講老闆找回來的那張
    var P = view ? null : p12(), line = !P ? '<p class="ec-line">' + (fc ? esc(fc.artist + '《' + fc.album + '》') : '&nbsp;') + '</p>'
      : '<p class="ec-line p12' + (S.maxHit ? ' max' : fc ? '' : ' tip') + '" role="status"><span class="n">' + (S.maxHit ? esc(P.max) : fc ? esc(fc.artist + '《' + fc.album + '》') : esc(P.hint || '') || '&nbsp;') + '</span>' +
        (fc && !S.maxHit && (fd9 && fc.id === fd9 ? K.ui('foundKeep') : fc.pitch) ? '<span class="pt">' + esc(fd9 && fc.id === fd9 ? K.ui('foundKeep') : fc.pitch) + '</span>' : '') + '</p>';
    return headHTML(title, extra) +
      '<div class="ec-grid' + (ids.length > 6 ? ' ec-g4' : '') + '">' + tiles + '</div>' +   // 收音機多一張（7 張）：改四欄兩排（375×548 三欄三排會太擠；店主 11-15 裁定）
      line +
      (foot ? '<div class="ec-foot">' + foot + '</div>' : '');
  }
  // 櫃檯的配件
  function relicHTML() {
    var r = liveRun();
    var ids = (r && r.shop && r.shop.relics) || [];
    // 12-10 獨立驗證（dev/v7/ui/VERIFY-2.md）：身上已經有的那一件不列。櫃檯是這一輪開頭擺的，之後領獎（序章老闆送的三選一、戰利品）拿到同一件，
    //   引擎不賣第二件（choose buyRelic 回 owned），鈕卻亮著、按了沒反應。只在 v7 的一趟收（舊規則那條路的畫面不動）
    if (r && r.v7 && r.prologue !== 'pending') ids = ids.filter(function (id) { return (r.relics || []).indexOf(id) < 0; });
    if (!ids.length) return headHTML(S.label) + '<p class="ec-empty">' + esc(ui('relicEmpty')) + '</p>' + swapRowHTML(r);
    if (n9() && S.mode === 'buy') return relicHTML9(r, ids);
    var full = relicCount(r) >= relicMax();
    var maxSell = maxOf(r.relics.filter(function (id) { return !full || !slotRelic(id); }).map(function (id) { return E().sellValue(C(), id); }));
    return headHTML(S.label) + '<div class="ec-rows">' + ids.map(function (id) {
      var x = relicOf(id); if (!x) return '';
      var price = E().relicPrice(C(), id), short = price != null && r.money < price;
      var can = S.mode === 'buy' && price != null && r.money + (full || short ? maxSell : 0) >= price;   // 滿 3 件、或錢不夠：要先賣一件
      var mj = majorNeed(id);                                       // v7 c1：撞主修＝一定先賣那件主修（賣了它夠不夠買）；鈕照樣寫價格、底下小字「換主修」
      if (mj) can = S.mode === 'buy' && price != null && r.money + E().sellValue(C(), mj.major) >= price;
      return '<div class="ec-row"><span class="ec-pix">' + relicIconHTML(id, 30) + '</span><span class="ec-tx"><b>' + esc(x.name) + '</b><small>' + esc(x.desc) + '</small></span>' +
        (S.mode === 'buy' ? '<button type="button" class="lb-btn pri ec-rbuy" data-a="rbuy" data-r="' + esc(id) + '"' + (can ? '' : ' disabled') + '>' +
          (!can ? poorHTML(price) : mj ? '<span class="ec-poor ec-sf v7mj">' + esc(fill(ui('buy'), { n: mt(price) })) + '<small>' + esc(v7txt('majorSwap')) + '</small></span>' : short && !full ? sellFirstHTML(price, 'relicSellFirst') : esc(fill(ui('buy'), { n: mt(price) }))) + '</button>' : '') + '</div>';
    }).join('') + '</div>' + swapRowHTML(r);
  }
  // v12 S-14：櫃檯配件＝點一件是選、底下寫清楚價錢的再按一次才付（跟市集每一攤同一套）。滿三件、錢不夠但賣一件就夠、撞主修：
  //   鈕底下先寫「先賣一件」／「換主修」，按了開原本那張單子（挑一件、再按才成交）；全賣也不夠＝灰的，寫還差多少
  function relicBuy9(r, id) {
    var price = E().relicPrice(C(), id), full = relicCount(r) >= relicMax() && !slotRelic(id), short = price != null && r.money < price, mj = majorNeed(id);
    var most = maxOf(r.relics.filter(function (x) { return !full || !slotRelic(x); }).map(function (x) { return E().sellValue(C(), x); }));
    var back = (mj ? E().sellValue(C(), mj.major) : full || short ? most : 0) | 0, can = price != null && r.money + back >= price;
    // v143（自己試玩）：錢不夠，但背包裡的唱片賣一賣就夠（只差 $500、背包有三張用不到的，原本只叫你賣掉唯一的配件；一件都沒有的人看到的是一顆灰的，沒人告訴他可以賣唱片）。must＝滿三件／撞主修：那一件非賣不可，先算進去
    var must = !!(mj || full), lack = price == null ? 0 : Math.max(0, price - r.money - (must ? back : 0));
    return { price: price, can: can, back: back, lack: lack, must: must, rec: S.mode === 'buy' && lack > 0 && raiseMax(r) >= lack, sub: !can ? '' : mj ? q12('econ', 'swapSub') : full ? q12('ui', 'buyDrop') : short ? q12('econ', 'shortSub', { n: mt(back) }) || ui('relicSellFirst') : '' };
  }
  function relicHTML9(r, ids) {
    if (S.rsel && ids.indexOf(S.rsel) < 0) S.rsel = null;
    var rows = ids.map(function (id) {
      var x = relicOf(id); if (!x) return '';
      var W0 = relicBuy9(r, id), on = S.rsel === id;
      return '<button type="button" class="ec-row ec-rpick' + (on ? ' sel' : '') + '" data-a="rpick" data-r="' + esc(id) + '" aria-pressed="' + on + '"><span class="ec-pix">' + relicIconHTML(id, 30) + '</span>' +
        '<span class="ec-tx"><b>' + esc(x.name) + '</b><small>' + ds12(x.desc) + '</small></span><span class="ec-pr12' + (W0.can ? '' : ' no') + '">' + esc(money(W0.price)) + '</span></button>';
    }).join('');
    var W1 = S.rsel ? relicBuy9(r, S.rsel) : null;
    var top = headHTML(S.label) + '<div class="ec-rows">' + rows + '</div>' + swapRowHTML(r);
    if (W1 && W1.rec) {   // 賣唱片就夠：去「賣給老闆」那一頁湊；賣一件舊配件也夠的時候兩顆都給
      var sm = function (t, s) { return '<span class="ec-poor ec-go">' + esc(t) + '<small>' + esc(s) + '</small></span>'; }, lk = q12('econ', W1.must ? 'lackSell' : 'lack', { n: mt(W1.lack) });
      if (W1.can && !W1.must) return top + '<div class="ec-foot two ec-r2"><button type="button" class="lb-btn" data-a="rbuy" data-r="' + esc(S.rsel) + '">' + sm(q12('econ', 'sellGear'), q12('econ', 'gearBack', { n: mt(W1.back) })) + '</button>' +
        '<button type="button" class="lb-btn pri ec-rbuy12" data-a="rrec">' + sm(q12('econ', 'sellRec'), lk) + '</button></div>';
      return top + '<div class="ec-foot"><button type="button" class="lb-btn pri big wide ec-rbuy12" data-a="rrec">' + sm(q12('econ', 'sellRec'), money(W1.price) + '・' + lk) + '</button></div>';
    }
    return top +
      '<div class="ec-foot"><button type="button" class="lb-btn pri big wide ec-rbuy12" data-a="rbuy"' + (S.rsel ? ' data-r="' + esc(S.rsel) + '"' : '') + (W1 && W1.can ? '' : ' disabled') + '>' +
        (!W1 ? esc(q12('econ', 'pick')) : !W1.can ? poorHTML(W1.price, false, W1.back) : W1.sub ? '<span class="ec-poor ec-go">' + esc(fill(ui('buy'), { n: mt(W1.price) })) + '<small>' + esc(W1.sub) + '</small></span>' : esc(fill(ui('buy'), { n: mt(W1.price) }))) + '</button></div>';
  }
  // v9 天賦「換一批」（dev/v9/SPEC.md 3-2；engine swapInfo／choose relicSwap；施工筆記 dev/v9/build/NOTES-TAL.md 第二段）：這一趟帶了這一格＝配件那一排最下面一列
  //   「這一輪還能換 n 次｜這一輪換過了」＋「換一批」（不花錢；沒有別的可以換＝按了吐司說一聲、不扣次數）。沒帶這一格、只看（不能買的時候）＝''（一字不變）
  function talU(k, o) { var U = (C().v9 && C().v9.tal && C().v9.tal.ui) || {}; return typeof U[k] === 'string' ? fill(U[k], o || {}) : ''; }
  function swapRowHTML(r) {
    var X = E(), w = null; if (S.mode !== 'buy' || !r || !X.swapInfo) return '';
    try { w = X.swapInfo(r, C()); } catch (e) { console.error(e); return ''; }
    if (!w || !w.has) return '';
    var can = w.ok || w.why === 'empty';
    return '<div class="ec-swap' + (can ? '' : ' used') + '"><span class="ec-swl">' + esc(w.left > 0 ? talU('swapLeft', { n: w.left }) : talU('swapUsed')) + '</span>' +
      '<button type="button" class="lb-btn ec-rswap" data-a="rswap"' + (can ? '' : ' disabled') + '>' + esc(talU('swapBtn')) + '</button></div>';
  }
  function swapRelics() {
    var r = liveRun(), w = null; if (!r) return;
    try { w = E().swapInfo(r, C()); } catch (e) { console.error(e); }
    if (w && w.why === 'empty') { sfx('tick'); toast(talU('swapEmpty')); return; }
    var res = choose({ type: 'relicSwap' });
    if (!res) { sfx('tick'); render(); return; }
    S.lockUntil = Date.now() + LOCK_MS; sfx('readHit'); toast(talU('swapDone')); render();
  }
  // 先賣（唱片：錢不夠、賣一張就夠；配件：滿 3 件、或錢不夠）
  function sellHTML() {
    var r = liveRun(), sub = S.sub;
    if (askSub()) return askHTML(sub);
    if (sub.kind === 'relic') {
      var sellable = sub.major ? sub.drop.slice() : r.relics.filter(function (id) { return sub.why !== 'full' || !slotRelic(id); });   // 滿了要先賣：側袋賣了騰不出格，不列。v7 撞主修：只列換得掉的那一件（engine relicNeed 的 drop）
      var vals = sellable.map(function (id) { return E().sellValue(C(), id); });
      // v7 撞主修（PLAN §1-j（c））：沿用這張單子，那一件名字後面掛「換主修」、說明那一行換成「加星的配件一次只能帶一件。」（格子沒滿時「配件最多三件」那句不是真的）
      return headHTML(S.label) + '<p class="ec-msg' + (sub.major ? ' v7mjn' : '') + '">' + esc(sub.major ? v7txt('relicMajorNote') : fill(ui(sub.why === 'money' ? 'relicMoneyShort' : 'relicFull'), { n: range(vals) })) + '</p>' +
        '<div class="ec-rows">' + sellable.map(function (id) {
          var x = relicOf(id) || { name: id, desc: '' }, on = sub.picks.indexOf(id) >= 0, poor = r.money + E().sellValue(C(), id) < sub.price;
          return '<button type="button" class="ec-row ec-spick' + (on ? ' sel' : '') + (poor ? ' poor' : '') + '" data-a="spick" data-r="' + esc(id) + '" aria-pressed="' + on + '"' + (poor ? ' disabled' : '') + '><span class="ec-pix">' + relicIconHTML(id, 30) + '</span>' +
            '<span class="ec-tx"><b>' + esc(x.name) + (sub.major === id ? '<span class="v7mj">' + esc(v7txt('majorSwap')) + '</span>' : '') + '</b><small>' + ds12(x.desc) + '</small></span><span class="ec-sv">+' + esc(money(E().sellValue(C(), id))) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="ec-foot two"><button type="button" class="lb-btn" data-a="back">' + esc(n9() ? q12('ask', 'prev') : ui('close')) + '</button>' +
        '<button type="button" class="lb-btn pri col ec-sellb" data-a="sell"' + (sellReady() ? '' : ' disabled') + '><span>' + esc(ui('relicSell')) + '</span>' + tgtHTML(sub) + '</button></div>';
    }
    return '';
  }
  // v12 S-10：那種籤會怎樣（「近全新：被剋少扣 3，剋中少扣 2。適合拿來擋。」；效果字＝engine v8TagInfo 照這一趟的快照代數字）
  function askFx9(A) { var ti = v8Info(A.k); return '<p class="ec-fx12">' + ds12(q12('ask', 'fx', { tag: A.tagZh, fx: (ti && ti.fx) || '', fit: ((C().shop12.ask || {}).fit || {})[A.k] || '' })) + '</p>'; }
  // 片況（2026-12-24）：換來的是他那張 → 「換來的至少是 NM。」（engine condSwap：跟打贏客人拿的一樣新；你那張比較新＝不變差）
  function askNew9(r) { var K = K9(r), t = K ? K.ui('askNew', { g: K.offer('loot', null, r) }) : ''; return t ? '<p class="ec-msg ec-cnote ok ec-asknew">' + esc(t) + '</p>' : ''; }
  // v8 委託：買到目標的確認（askGot）／換籤面板（askSwap）。委託不在 got 了（別的地方決定過）＝回到箱子
  function askHTML(sub) {
    var r = liveRun(), A = askOf(r);
    if (!r || !A || A.state !== 'got') { S.sub = null; return binHTML(); }
    var c = card(A.id) || {}, L = A.lines || {};
    if (sub.kind === 'askGot') {
      return headHTML(S.label) +
        '<div class="ec-ask"><span class="ec-tcv">' + coverImg(c) + offStk('ask', A.id, r) + '</span><div class="ec-askm"><div class="ec-ar">' + esc(c.artist || '') + '</div><div class="ec-al">' + esc(c.album || '') + '</div>' +
          '<p class="ec-askq">' + (n9() ? esc(L.got).replace(/[^。？！]+[。？！]/g, '<i>$&</i>') : esc(L.got)) + '</p></div></div>' + (n9() && (A.swap || []).length ? askFx9(A) : '') +
        '<div class="ec-foot two' + (n9() ? ' n12' : '') + '"><button type="button" class="lb-btn" data-a="askKeep">' + esc(L.keep) + (n9() ? sub12(q12('ask', 'keepSub')) : '') + '</button>' +
          '<button type="button" class="lb-btn pri" data-a="askGive">' + esc(L.give) + (n9() ? sub12(q12('ask', (A.swap || []).length ? 'giveSub' : 'giveSub0', { n: mt(A.paid), tag: A.tagZh })) : '') + '</button></div>';   // v12 S-10：兩顆鈕底下寫按了會怎樣
    }
    var swap = A.swap || [], pick = sub.pick && swap.indexOf(sub.pick) >= 0 ? sub.pick : null;
    if (!pick) sub.pick = null;
    // v8.4 V6（dev/v8/build/MAIN.md 第五輪；NOTES-U9）：這一輪上場的五張排最前面（格子標「上場」那幾張；包包順序），其餘照包包原順序。上場制沒開（第 1 輪、v6 關）＝照包包順序
    var onLu = function (id) { return !!luTagHTML(id) && Array.isArray(r.lineup) && r.lineup.indexOf(id) >= 0; };
    var order = r.bag.filter(onLu).concat(r.bag.filter(function (id) { return !onLu(id); }));
    var tiles = order.map(function (id) {
      var k = card(id); if (!k) return '';
      var can = swap.indexOf(id) >= 0, on = pick === id, tg = v8Tag(r, id);
      return '<button type="button" class="ec-tile ec-spick ec-cs' + (on ? ' sel' : '') + '" data-a="apick" data-cid="' + esc(id) + '" aria-pressed="' + on + '"' + (can ? '' : ' disabled') +
        ' aria-label="' + esc(k.artist + '《' + k.album + '》' + (tg ? '・' + v8TagName(tg) : '') + bagAria9(id, r) + favAria(id)) + '">' +
        '<span class="ec-tcv">' + coverImg(k) + (on ? '<span class="ec-chk" aria-hidden="true">✓</span>' : '') + luTagHTML(id) + bagStk(id, r) + v8TagHTML(r, id) + favHTML(id) + '</span>' + luStarsHTML(k, { col: true }) + '</button>';
    }).join('');
    if (n9()) {   // v12 S-10：格子上面先寫換了會怎樣；點一張＝選（再點一次放掉），底下「就換這張」才算；「上一步」＝回到交不交那一頁
      var from = pick ? v8Tag(r, pick) : null, pk = pick ? card(pick) || {} : null;
      return headHTML(L.pick) + '<p class="ec-msg ec-cnote ok ec-askt"><b>' + esc(A.name) + '</b>' + esc(L.thanks) + '</p>' +
        askFx9(A) + askNew9(r) +
        '<div class="ec-grid ec-g4">' + tiles + '</div>' +
        '<p class="ec-line ec-cl ec-askl">' + (pk ? (from && K9(r) ? '<span class="tx bk12"><span class="t">《' + esc(pk.album) + '》</span><span class="p">' + esc(q12('ask', 'from', { from: v8TagName(from) })) + '</span></span>' : '<span class="tx">《' + esc(pk.album) + '》' + (from ? esc(q12('ask', 'from', { from: v8TagName(from) })) : '') + '</span>') + '<button type="button" class="ec-inf" data-a="info" data-cid="' + esc(pick) + '">' + esc(ui('sellInfo') || ui('infoAria')) + '</button>' : '&nbsp;') + '</p>' +
        '<div class="ec-foot two"><button type="button" class="lb-btn" data-a="aback">' + esc(q12('ask', 'prev')) + '</button>' +
        '<button type="button" class="lb-btn pri" data-a="ago"' + (pick ? '' : ' disabled') + '>' + esc(pick ? q12('ask', 'go') : q12('ui', 'pickOne')) + '</button></div>';
    }
    var ask = pick ? '<p class="ec-line ec-cl ec-askl"><span class="tx">' + esc(fill(v8u('askSwap'), { from: v8TagName(v8Tag(r, pick)), tag: A.tagZh })) + '</span></p>' +
      '<div class="ec-foot two"><button type="button" class="lb-btn" data-a="ano">' + esc(ui('sellNo')) + '</button>' +
      '<button type="button" class="lb-btn pri" data-a="ago">' + esc(fill(v8u('askSwapGo'), { tag: A.tagZh })) + '</button></div>' : '';
    return headHTML(L.pick) + '<p class="ec-msg ec-cnote ok ec-askt"><b>' + esc(A.name) + '</b>' + esc(L.thanks) + '</p>' +
      '<div class="ec-grid ec-g4">' + tiles + '</div>' + ask;
  }
  // 櫃檯「賣給老闆」分頁（第 A 波 5）：包包每一張（engine.sellQuote）；點一張＝選，底下那條問一次才賣（engine.choose sell）
  //   排法：能換錢的 → 櫃裡帶來的 → 老闆送的（同一類照包包順序）；包包剩 5 張（bagMin）全停用、說明變紅
  function held7(r, id) { var X = E().nxOf ? E().nxOf(r) : null, U = ((C().v17 || {}).ui || {}).held || {}; return X && X.lend && X.lend.dep === id ? U.dep : U.hold; }
  function counterSellHTML() {
    var r = liveRun();
    if (!r) return headHTML(S.label);
    if (n9()) sellPicks9(r);
    var atMin = r.bag.length <= handMin();
    if (S.spick && r.bag.indexOf(S.spick) < 0) S.spick = null;
    var rank = function (id) { return isGift(r, id) ? 2 : isSeed(r, id) ? 1 : 0; };
    var order = r.bag.map(function (id, i) { return { id: id, i: i, k: rank(id) }; }).sort(function (a, b) { return a.k - b.k || a.i - b.i; }).map(function (x) { return x.id; });
    var tiles = order.map(function (id) {
      var c = card(id); if (!c) return '';
      var q = quote(r, id), gift = isGift(r, id), seed = !gift && isSeed(r, id), back = !!(q.ok && q.reclaim) || gift || seed, on = n9() ? S.sp9.indexOf(id) >= 0 : S.spick === id;
      var fd = !back && foundOf(r, id, q);                 // 撿來的（第 C 波：戰利品列、寶箱收的）一律 $400，格子多一行小籤「撿來的」
      var lab = back ? '<span class="ec-sv ' + (gift ? 'ec-gift' : 'ec-seed') + '">' + esc(ui('reclaimTag')) + '</span>' :
        '<span class="ec-sv' + (fd ? ' ec-found' : '') + '">+' + esc(money(q.ok ? q.earn : n9() ? worth9(r, id) : E().sellValue(C(), c))) + (fd ? '<small>' + esc(wcUi('foundTag')) + '</small>' : '') + '</span>';
      var tag = gift ? ui('giftTag') : seed ? ui('seedTag') : fd ? wcUi('foundTag') : '', lo = back ? '' : lowTag9(r, id);
      if (lo) { tag = lo; lab = '<span class="ec-sv ec-found ec-low9">+' + esc(money(q.ok ? q.earn : worth9(r, id))) + '<small>' + esc(lo) + '</small></span>'; }   // 片況（2026-12-24）：有雜音、洗過的老闆出不高，價錢下面寫為什麼
      var hl = !q.ok && q.error === 'held' ? held7(r, id) : ''; if (hl) { tag = hl + '，' + ((C().v17.ui.held || {}).say || ''); lab = '<span class="ec-sv ec-held">' + esc(hl) + '</span>'; }   // v17 押著的、借出去的：打完下一場才拿回來
      if (!q.ok && q.error === 'promo') { tag = hl = U18().noSell; lab = '<span class="ec-sv ec-held">' + esc(U18().noSellS || '') + '</span>'; }   // v18 見本盤：非賣品
      return '<button type="button" class="ec-tile ec-spick ec-cs' + (on ? ' sel' : '') + (gift ? ' gift' : '') + (seed ? ' seed' : '') + '" data-a="cpick" data-cid="' + esc(id) + '" aria-pressed="' + on + '"' + (q.ok ? '' : ' disabled') +
        (back ? ' data-back="1"' : '') + ' aria-label="' + esc(c.artist + '《' + c.album + '》' + (v8Tag(r, id) ? '・' + v8TagName(v8Tag(r, id)) : '') + bagAria9(id, r) + favAria(id) + (tag ? '（' + tag + '）' : '') + (hl ? '' : '：' + (back ? ui('reclaimTag') : '+' + money(q.ok ? q.earn : worth9(r, id))))) + '">' +
        '<span class="ec-tcv">' + coverImg(c) + (on ? '<span class="ec-chk" aria-hidden="true">✓</span>' : '') + luTagHTML(id) + bagStk(id, r) + v8TagHTML(r, id) + favHTML(id) + '</span>' + lab + luStarsHTML(c, { col: true }) + earHTML(id) + '</button>';
    }).join('');
    if (n9()) return sellHTML9(r, tiles, atMin, order);
    var pc = S.spick ? card(S.spick) : null, pq = pc ? quote(r, pc.id) : null, pback = !!(pq && pq.ok && pq.reclaim);
    // 選了一張：底下那條問一次，旁邊「唱片資訊」（賣之前看得到是哪張、試聽；格子長按也開，審查 A-8）
    var line = pc ? '<span class="tx">' + esc(fill(ui(pback ? 'reclaimAsk' : 'sellAsk'), { album: pc.album })) + '</span>' +
      '<button type="button" class="ec-inf" data-a="info" data-cid="' + esc(pc.id) + '">' + esc(ui('sellInfo') || ui('infoAria')) + '</button>' : '&nbsp;';
    var go = pc && pq && pq.ok ? (pback ? esc(ui('reclaimGo')) : pq.found && wcUi('foundSell') ? esc(fill(wcUi('foundSell'), { n: mt(pq.earn) })) : esc(fill(ui('sellGo'), { n: mt(pq.earn) }))) : esc(ui('sellTitle'));
    return headHTML(S.label) + '<p class="ec-msg ec-cnote' + (atMin ? '' : ' ok') + '">' + esc(atMin ? minTx9() : ui('sellNote')) + '</p>' +
      '<div class="ec-grid ec-g4">' + tiles + '</div>' +
      '<p class="ec-line ec-cl">' + line + '</p>' +
      '<div class="ec-foot two"><button type="button" class="lb-btn" data-a="cno"' + (pc ? '' : ' disabled') + '>' + esc(ui('sellNo')) + '</button>' +
      '<button type="button" class="lb-btn pri ec-sellb' + (pq && pq.ok && pq.found && !pback ? ' ec-fgo' : '') + '" data-a="cgo"' + (pc && pq && pq.ok ? '' : ' disabled') + '>' + go + '</button></div>';
  }
  // v12 S-13：一次可以挑好幾張。S.sp9＝挑好的（照點的順序）；老闆送的、櫃裡帶來的照舊一張一張單獨問（不跟要賣的混在一起，一按就跟著沒了）
  function sellPicks9(r) {
    S.sp9 = (S.sp9 || []).filter(function (id) { return r.bag.indexOf(id) >= 0 && quote(r, id).ok; });
    var mx = Math.max(0, r.bag.length - handMin()); if (S.sp9.length > mx) { S.sp9.length = mx; S.sp9max = true; }   // 交還老闆那張之後背包少一張：先前勾好的跟著少勾，上面那行寫為什麼（v143：原本鈕寫「賣 3 張 $400」、按下去只賣 2 張）
    return S.sp9;
  }
  function sellBack9(r, id) { var q = quote(r, id); return !!(q.ok && q.reclaim); }
  function sellTap9(r, id) {
    var P = sellPicks9(r), i = P.indexOf(id); if (!quote(r, id).ok) return;
    S.sp9max = false;
    var put = function () { var K = S.sp9keep || []; S.sp9keep = null; K.forEach(function (x) { if (r.bag.indexOf(x) >= 0 && quote(r, x).ok && P.indexOf(x) < 0) P.push(x); }); };
    if (i >= 0) { P.splice(i, 1); if (!P.length) put(); sfx('tick'); render(); return; }
    // 送的、帶來的單獨問：先前勾好要賣的那幾張先收著，問完（取消、或改點要賣的）放回來（v143：原本默默取消）
    if (sellBack9(r, id)) { if (P.length && !sellBack9(r, P[0])) S.sp9keep = P.slice(); P.length = 0; }
    else if (P.length && sellBack9(r, P[0])) { P.length = 0; put(); if (P.indexOf(id) >= 0) { sfx('select'); render(); return; } }   // 點的就是先前勾過的其中一張：放回來就好，不要再加一次
    if (P.length >= r.bag.length - handMin()) { S.sp9max = true; sfx('tick'); render(); var nt = S.el && S.el.querySelector('.ec-cnote'); if (nt) nt.classList.add('ec-nudge'); return; }   // 再賣就不夠五張：不選，上面那行寫為什麼
    P.push(id); sfx('select'); render();
  }
  function sellHTML9(r, tiles, atMin, order) {
    var P = S.sp9, last = P.length ? card(P[P.length - 1]) : null, back = !!last && sellBack9(r, last.id), warn = atMin || !!S.sp9max;
    var sum = P.reduce(function (t, id) { return t + (quote(r, id).earn | 0); }, 0), hasBack = order.some(function (id) { return isGift(r, id) || isSeed(r, id); });
    var gl = S.goal9 ? goalLack9(r) - sum : S.goalP > 0 && K9(r) ? S.goalP - r.money - sum : null;   // 為了買哪件配件來賣的：還差多少（把勾好的算進去）
    var note = warn ? minTx9() : (gl == null ? q12('econ', quiet9() ? 'sellNoteQ' : 'sellNote') : gl > 0 ? q12('econ', 'goal', { n: mt(gl) }) : q12('econ', 'goalOk')) + (hasBack ? q12('econ', 'sellBack') : ''), en = !warn && CFG.earNote ? CFG.earNote() : '';
    // 片況（2026-12-24）：有被壓價的才多一句「有雜音的、洗過的，最多 $200。」；句子多了，折行折在句號後面（一句一塊）
    var K = K9(r), nt = esc(note);
    if (K && !warn) nt = note.replace(/[^。]+。?/g, function (t) { return '<i class="ec-snt">' + esc(t) + '</i>'; }) + (order.some(function (id) { return !isGift(r, id) && !isSeed(r, id) && lowTag9(r, id); }) ? '<i class="ec-snt low">' + esc(K.ui('sellLow', { n: mt(r.cond.k.sellCap) })) + '</i>' : '');
    var line = last ? '<span class="tx' + (back ? ' bk12' : '') + '"><span class="t">' + P.map(function (id) { return '《' + esc((card(id) || {}).album) + '》'; }).join('') + '</span>' + (back ? '<span class="p">' + esc(q12('econ', 'backLine')) + '</span>' : '') + '</span>' +
      '<button type="button" class="ec-inf" data-a="info" data-cid="' + esc(last.id) + '">' + esc(ui('sellInfo') || ui('infoAria')) + '</button>' : '&nbsp;';
    var go = !P.length ? q12('econ', 'sellPick') : back ? ui('reclaimGo') : P.length > 1 ? q12('ui', 'sellGoN', { k: P.length, n: mt(sum) }) : q12('ui', 'sellGo', { n: mt(sum) });
    return headHTML(S.label) + '<p class="ec-msg ec-cnote' + (warn ? '' : ' ok') + '">' + nt + (en ? '<br>' + esc(en) : '') + '</p>' +
      '<div class="ec-grid ec-g4">' + tiles + '</div>' +
      '<p class="ec-line ec-cl">' + line + '</p>' +
      '<div class="ec-foot two">' + (K && !P.length && S.goalB && S.goalP > 0 && r.money >= S.goalP ? '<button type="button" class="lb-btn key" data-a="cback">' + esc(K.ui('goalBk')) + '</button>' : '<button type="button" class="lb-btn" data-a="cno"' + (P.length ? '' : ' disabled') + '>' + esc(ui('sellNo')) + '</button>') +
      '<button type="button" class="lb-btn pri ec-sellb" data-a="cgo" data-n="' + P.length + '"' + (P.length ? '' : ' disabled') + '>' + esc(go) + '</button></div>';
  }
  // 為了買哪件配件來賣唱片（S.goal9）：還差多少；賣夠了＝自動回「配件」那一頁、那一件還選著，直接按買
  function goalLack9(r) { var W2 = S.goal9 ? relicBuy9(r, S.goal9) : null; return W2 ? W2.lack : 0; }
  function goalBack9() {
    var r = n9(); if (!S.goal9 || !r || goalLack9(r) > 0) return;
    S.rsel = S.goal9; S.goal9 = null; S.tab = 'relic'; S.spick = null; S.sp9 = []; S.sp9keep = null; S.sp9max = false;
    S.lockUntil = Date.now() + 700;                                  // 「買」剛好長在「賣 n 張」的位置：連點的第二下不算
  }
  function sellGo9(r) {
    var P = sellPicks9(r).slice(), sum = 0, n = 0; if (!P.length || !csOn()) return;
    S.sp9 = P.length === 1 && sellBack9(r, P[0]) ? S.sp9keep || [] : []; S.sp9keep = null; S.sp9max = false;   // 交還老闆那張＝先前勾好要賣的還在
    if (P.length === 1) { sellToOwner(P[0]); return; }              // 一張：照舊那支（送的、帶來的老闆會說一句）
    P.forEach(function (id) {
      var res = choose({ type: 'sell', cardId: id }); if (!res) return;
      n++; (res.effects || []).forEach(function (x) { if (x.loseCard) sum += x.earn | 0; });
    });
    S.lockUntil = Date.now() + LOCK_MS;
    if (n) { sfx('readHit'); toast(q12('ui', 'soldN', { k: n, n: mt(sum) })); }
    goalBack9(); render();
  }
  // ---- 片況（2026-12-24；dev/v13/SPEC-cond.md 第 9 點）：洗片頁 ----
  //   只列有雜音的（engine condWashList：洗得動的在前、快壞的在前）；一開先勾好洗得動的，勾到錢用完為止。能不能洗、多少錢全部問引擎（condWashQuote），一次 choose 洗完。
  //   按下去那一刻就扣錢、存檔了，後面只是演給你看：演到一半重新整理、關掉都不會少洗。
  //   S.w9＝{ ids 這一頁列的（開頁時排好；洗好的留在原位，不會跳走）, sel 勾好的, done {id:{from, to, c0 洗之前的星}} 這一頁洗好的, fx {ids, t0, gap, tm} 正在演的｜null }
  var WASH_WAKE = 700, WASH_ONE = 900, WASH_SWAP = 670, WASH_MAX = [168, 150, 112, 88];   // 一張洗多久、演到多久換新貼紙（econ.css ecW…）；一到四欄的封面最大多寬
  function washOn() { return S.kind === 'wash'; }
  function pageOn() { return washOn() || stripOn(); }
  function washCols9(n) { return n < 4 ? Math.max(1, n) : n === 5 || n === 6 ? 3 : 4; }
  function washRows9(r) {
    var L = E().condWashList(r, C()), by = {}, w = S.w9;
    if (!w) { var each = r.cond.k.price | 0; w = S.w9 = { ids: L.map(function (x) { return x.id; }), done: {}, fx: null, sel: L.filter(function (x) { return !x.spent; }).slice(0, each > 0 ? E().condFree(r) + Math.floor(r.money / each) : L.length).map(function (x) { return x.id; }) }; }
    L.forEach(function (x) { by[x.id] = x; if (w.ids.indexOf(x.id) < 0) w.ids.push(x.id); });
    w.ids = w.ids.filter(function (id) { return by[id] || w.done[id]; });
    w.sel = w.sel.filter(function (id) { return by[id] && !by[id].spent && !w.done[id]; });
    return w.ids.map(function (id) { return w.done[id] ? { id: id, g: w.done[id].to, done: w.done[id] } : by[id]; });
  }
  // 「一張 $800。第一次回到 NM，第二次只到 VG+，再來洗不動。」：等級照這一趟的 caps 查（不寫死）、畫成貼紙；多少錢一塊、洗了會怎樣一塊，折行折在中間
  function quiet9() { var q = C() && C().quiet; return !!(q && q.on); }   // 提示刪減（2026-12-26）：常駐的說明小字不出
  function washNote9(K, r) {
    var k = r.cond.k, G = k.grades, at = function (h) { for (var i = 0; i < G.length; i++) if (h >= G[i].at) return G[i].k; return G[G.length - 1].k; };
    var st = function (i) { return K.stk(at(k.caps[Math.min(i, k.caps.length - 1)]), { cls: 'in' }).replace(' aria-hidden="true"', ''); };
    var fr = E().condFree(r), ow = Math.min(fr, (r.cond.tk | 0) === 1 ? 1 : 0), al = (r.cond.tk | 0) === 2;                // ow＝老闆欠的那一張（v15 打贏講好的 run.cond.tk）；其他的才是洗碟機（relic）這一輪還剩的
    var fx = al ? K.ui('washFreeA') : fr > 0 ? K.ui(!ow ? 'washFree' : fr > ow ? 'washFreeB' : 'washFreeO', { k: fr, n: mt(k.price) }) : '';   // 還有免費的：價錢那一句換成它，寫清楚是誰請的
    return '<p class="ec-msg ec-cnote ok ec-wnote">' + esc(K.ui(quiet9() && k.fresh ? 'washNoteQ' : 'washNote', { n: mt(k.price), a: '\u0001', b: '\u0002' })).replace(/^([^。]*。)?([\s\S]+)$/, function (m, a, b) { return (fx || a ? '<i class="ec-snt">' + (esc(fx) || a) + '</i>' : '') + '<i class="ec-snt">' + b + '</i>'; }).replace('\u0001', st(1)).replace('\u0002', st(2)) + '</p>';
  }
  function washTile9(x, i, r, K, one) {
    var c = card(x.id) || {}, w = S.w9, D = x.done, fx = D && w.fx && w.fx.ids.indexOf(x.id) >= 0 ? w.fx : null, on = w.sel.indexOf(x.id) >= 0, v7 = v7run('a3') ? { v7: true } : {};
    var row = function (t, cls, c1) { return '<b class="' + cls + '">' + esc(t) + '</b>' + (c1 ? starsHTML(c1, Object.assign({ worn: c1.wornAxis }, v7)) : luStarsHTML(c, {})); };
    var no17 = x.fin ? ((C().v17 || {}).ui || {}).finS || K.ui('washSpent') : K.ui('washSpent'), now = D ? row(K.ui('washOk'), 'ok') : x.spent ? row(no17, 'no') : row(K.ui('washTo', { from: x.g, to: x.to }), 'to');
    // 正在洗的那格：洗好的樣子先畫好，舊的（.o9）蓋在上面，演到一半換掉（econ.css）；--wt＝這一格還要等多久（負的＝重畫時接著演）
    var was = fx ? row(K.ui('washTo', { from: D.from, to: D.to }), 'to', D.c0) : '', tg = v8Tag(r, x.id);
    return '<button type="button" class="ec-tile ec-wt' + (on ? ' sel' : '') + (D ? ' done' : x.spent ? ' spent' : '') + (fx ? ' fx' : '') + '" data-a="wpick" data-cid="' + esc(x.id) + '" aria-pressed="' + on + '"' + (D || x.spent ? ' aria-disabled="true"' : '') +   // 不用 disabled：停用的鈕收不到點——正在洗的那格點了要能略過、長按要能看唱片資訊
        (fx ? ' style="--wt:' + (fx.ids.indexOf(x.id) * fx.gap - (Date.now() - fx.t0)) + 'ms"' : '') +
        ' aria-label="' + esc(c.artist + '《' + c.album + '》' + K.aria(x.g) + (tg ? '・' + v8TagName(tg) : '') + favAria(x.id) + '：' + (D ? K.ui('washOk') : x.spent ? no17 : K.ui('washAria', { from: x.g, to: x.to }))) + '">' +
      '<span class="ec-wc"><span class="ec-tcv">' + coverImg(c) + (on ? '<span class="ec-chk" aria-hidden="true">✓</span>' : '') + K.stk(x.g, { cls: fx ? 'n9' : '', fresh: K.isFresh(x.id, r) }) + (fx ? K.stk(D.from, { cls: 'o9' }) : '') + v8TagHTML(r, x.id) + favHTML(x.id) + (fx ? '<span class="ec-wdisc" aria-hidden="true"></span>' : '') + '</span>' +
        (fx ? '<span class="ec-wdrop" aria-hidden="true"></span>' : '') + '</span>' +
      '<span class="ec-wm">' + (one ? '<span class="ec-al">' + esc(c.album) + '</span><span class="ec-ar">' + esc(c.artist) + '</span>' : '') +
        (fx ? '<span class="ec-ws"><span class="n9">' + now + '</span><span class="o9" aria-hidden="true">' + was + '</span></span>' : '<span class="ec-ws">' + now + '</span>') + '</span></button>';
  }
  function washHTML() {
    var r = liveRun(), K = K9(r); if (!K) return headHTML(S.label);
    var R = washRows9(r), w = S.w9, n = R.length, each = r.cond.k.price | 0;
    var btn = function (a, t, on, cls) { return '<div class="ec-foot"><button type="button" class="lb-btn big wide' + (cls || '') + '" data-a="' + a + '"' + (on ? '' : ' disabled') + '>' + esc(t) + '</button></div>'; };
    if (!n) return headHTML(S.label) + washNote9(K, r) + '<div class="ec-wash ec-wnone"><p><b>' + esc(K.ui('washNone')) + '</b></p>' + K.ladder('', r) + '<p>' + esc(K.ui('washNone2')) + '</p></div>' + btn('wclose', ui('close'), true);
    var q = w.sel.length ? E().condWashQuote(r, C(), w.sel) : null, left = R.some(function (x) { return !x.done && !x.spent; }), did = Object.keys(w.done);
    // 底下那顆：勾了＝「洗 2 張・$1,600」（不夠＝「還差 $n」）；沒勾＝「先點要洗的」。洗過了、或沒有洗得動的＝「關閉」（不留一顆按不下去的鈕）
    var foot = q ? (q.ok ? btn('wgo', K.ui(q.price > 0 ? 'washGo' : 'washGo0', { k: w.sel.length, n: mt(q.price) }), true, ' pri') : btn('wgo', q.error === 'noMoney' ? K.ui('washPoor', { n: mt(q.price - r.money) }) : K.ui('washPick'), false, ' pri'))
      : did.length || !left ? btn('wclose', ui('close'), true) : btn('wgo', r.money < each && !E().condFree(r) ? K.ui('washPoor', { n: mt(each - r.money) }) : K.ui('washPick'), false, ' pri');
    return headHTML(S.label) + washNote9(K, r) +
      '<div class="ec-grid ec-wash ec-wg' + washCols9(n) + '">' + R.map(function (x, i) { return washTile9(x, i, r, K, n === 1); }).join('') + '</div>' +
      (n > 8 ? '<p class="ec-line ec-cl">&nbsp;</p>' : '') + foot;
  }
  // ---- v18 移除標籤（店主 2026-12-27）：背包裡有標籤的都列出來，點一張看它的好壞，付錢拿掉。跟鑑定攤（隨機給標籤）是兩回事；牆上買的不列 ----
  function U18() { return (C().v18 || {}).ui || {}; }
  function stripOn() { return S.kind === 'untag'; }
  function stripHTML() {
    var r = liveRun(), U = U18(), ids = r ? E().stripList(r, C()) : [], p = r && r.v18 && r.v18.strip ? r.v18.strip.price | 0 : 0, foot = function (a, t, on, cls) { return '<div class="ec-foot"><button type="button" class="lb-btn big wide' + (cls || '') + '" data-a="' + a + '"' + (on ? '' : ' disabled') + '>' + esc(t) + '</button></div>'; };
    if (!ids.length) return headHTML(S.label) + '<div class="ec-wash ec-wnone"><p><b>' + esc(U.stripNone) + '</b></p></div>' + foot('wclose', ui('close'), true);
    if (S.pk18 && ids.indexOf(S.pk18) < 0) S.pk18 = null; if (ids.length === 1) S.pk18 = ids[0];
    var k = S.pk18 ? v8Tag(r, S.pk18) : null, t = k ? v8Info(k) : null;
    return headHTML(S.label) + '<p class="ec-msg ec-cnote ok ec-wnote ec-st18">' + (t ? '<b class="v8n ' + esc(k) + '">' + esc(v8TagName(k)) + '</b><span>' + esc(t.fx) + '</span>' : '<span>' + esc(U.stripSay) + '</span>') + '</p>' +
      '<div class="ec-grid ec-wash ec-wg' + washCols9(ids.length) + '">' + ids.map(function (id) {
        var c = card(id) || {}, on = S.pk18 === id;
        return '<button type="button" class="ec-tile ec-wt' + (on ? ' sel' : '') + '" data-a="spk18" data-cid="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + esc(c.artist + '《' + c.album + '》・' + v8TagName(v8Tag(r, id)) + bagAria9(id, r) + favAria(id)) + '">' +
          '<span class="ec-wc"><span class="ec-tcv">' + coverImg(c) + (on ? '<span class="ec-chk" aria-hidden="true">✓</span>' : '') + bagStk(id, r) + v8TagHTML(r, id) + favHTML(id) + '</span></span><span class="ec-wm"><span class="ec-ws">' + luStarsHTML(c, {}) + '</span></span></button>';
      }).join('') + '</div>' + (ids.length > 8 ? '<p class="ec-line ec-cl">&nbsp;</p>' : '') +
      foot('sgo18', !S.pk18 ? U.stripPick : r.money < p ? fill(U.stripPoor, { n: mt(p - r.money) }) : fill(U.stripBtn, { n: mt(p) }), !!S.pk18 && r.money >= p, ' pri');
  }
  function stripGo() {
    var r = liveRun(), id = S.pk18, k = id && v8Tag(r, id); if (!k) return;
    var res = choose({ type: 'strip', id: id }); if (!res) { render(); return; }
    S.pk18 = null; sfx('pop'); toast(fill(U18().stripDone, { album: (card(id) || {}).album || '', tag: v8TagName(k) }), 'long'); render();
  }
  function washTap9(id) {
    var w = S.w9, i = w ? w.sel.indexOf(id) : -1; if (!w || w.fx || w.done[id] || (E().condWashList(liveRun(), C()) || []).some(function (x) { return x.id === id && x.spent; })) return;   // 洗好的、洗不動的點了沒事
    if (i >= 0) w.sel.splice(i, 1); else w.sel.push(id);
    sfx(i >= 0 ? 'tick' : 'select'); render();
  }
  function washGo9() {
    var r = liveRun(), K = K9(r), w = S.w9; if (!K || !w || w.fx || !w.sel.length) return;
    var ids = w.ids.filter(function (id) { return w.sel.indexOf(id) >= 0; }), m0 = r.money, c0 = {}, last = 0, lid = null;
    ids.forEach(function (id) { c0[id] = E().effCard(C(), r, id); });
    var res = choose({ type: 'wash', ids: ids }); if (!res) { render(); return; }
    var F = (res.effects || []).filter(function (x) { return x.washed; });
    F.forEach(function (x) { w.done[x.washed] = { from: x.from, to: x.to, c0: c0[x.washed] }; if (E().condOf(r, x.washed).washed >= r.cond.k.caps.length - 1) { last++; lid = x.washed; } });
    w.sel = []; w.say = { n: F.length, last: last, id: lid, id1: (F[0] || {}).washed };
    sfx('water');
    if (reduced() || !F.length) { sfx('pop'); washEnd9(); return; }
    var fx = w.fx = { ids: F.map(function (x) { return x.washed; }), t0: Date.now(), gap: F.length > 1 ? Math.min(180, Math.round(900 / (F.length - 1))) : 0, tm: [] };
    fx.ids.forEach(function (id, i) { if (i < 6) fx.tm.push(setTimeout(function () { sfx('pop', { k: i }); }, i * fx.gap + WASH_SWAP)); });
    fx.tm.push(setTimeout(washEnd9, (fx.ids.length - 1) * fx.gap + WASH_ONE));
    if (S.el) S.el.classList.add('ec-wait9');
    render(); washRoll9(m0, r.money, fx);
  }
  // 錢一格一格扣下去（半秒；重畫了也接著跑）
  function washRoll9(a, b, fx) {
    var step = function () {
      var el = S.el && S.w9 && S.w9.fx === fx ? S.el.querySelector('.ec-money') : null, p = Math.min(1, (Date.now() - fx.t0) / 500); if (!el) return;
      el.textContent = money(Math.round(b + (a - b) * (1 - p) * (1 - p)));
      if (p < 1) fx.tm.push(setTimeout(step, 40));
    }; step();
  }
  // 不演了（演完、點一下略過、關掉）：老闆說一句。剛用掉最後一次洗的機會＝講清楚
  function washStop9(off) {
    var w = S.w9, st = ST(), K = K9(liveRun()), x = w && w.say; if (!w) return;
    if (w.fx) { w.fx.tm.forEach(clearTimeout); w.fx = null; }
    w.say = null; if (!x || !K) return;
    var dn = x.n === 1 && !x.last && x.id1 && K.isFresh(x.id1) ? K.ui('washDone', { album: (card(x.id1) || {}).album || '' }) : '';   // v15：洗一張＝「《X》洗好了，第一次播多 1 星。」
    var t = dn ? dn + '。' : !x.last ? K.say('washed') : x.n > 1 ? (x.last === 1 && x.id && K.say('washedLast1', { album: (card(x.id) || {}).album || '' })) || K.say('washedLastN', { k: x.last }) || K.say('washedLast') : K.say('washedLast');
    var go = function () { if (t && st && st.say) st.say('o', t, { tone: 'owner', ms: 2400, onClose: function () { S.sayOff9 = Date.now(); } }); };
    if (off) { if (t && CFG && typeof CFG.next === 'function') CFG.next({ say: t }); } else go();   // off＝關掉的那一下：交給 ui.js，等來客那頁重畫完才講，後面排隊的話等玩家點掉它（同「特價區賣完了」那句）
  }
  function washEnd9() {
    var el = S.el; S.lockUntil = Date.now() + WASH_WAKE; washStop9(); if (!el) return;
    el.classList.add('ec-wait9'); setTimeout(function () { el.classList.remove('ec-wait9'); }, WASH_WAKE); render();
  }   // 洗完那顆鈕換成「關閉」，長在同一個位置：連點的那幾下不算
  // 賣這張鈕下面的小字：賣掉之後要買的是什麼（「《Low》買 $400」）
  //   專輯名太長只切專輯名，價錢一定看得到（V5-play-6：「《Come On Die Young》買…」把價錢切掉了）
  function tgtHTML(sub) { return sub.tgt ? '<span class="sub"><span class="t">' + esc(sub.tgt) + '</span><span class="p">' + esc(fill(ui('buy'), { n: mt(sub.price) })) + '</span></span>' : ''; }
  function sellReady() {
    var r = liveRun(), sub = S.sub; if (!r || !sub || sub.picks.length !== sub.need) return false;
    var earn = sub.picks.reduce(function (s, id) { return s + E().sellValue(C(), id); }, 0);   // 只剩配件的先賣（唱片的先賣拿掉了，第 A 波 5）
    return r.money + earn >= sub.price;
  }

  // ------------------------------------------------------------------ 畫＋量（抽屜最高 #app 的 50%，內容縮到放得下，不捲動；只有先賣子面板包包太長時格子那一區自己捲）
  function sellOpened() { if (CFG && typeof CFG.onSellOpen === 'function') try { CFG.onSellOpen(); } catch (e) { console.error(e); } }
  function csOn() { return S.kind === 'relic' && S.mode === 'buy' && S.tab === 'sell' && !S.sub; }   // 櫃檯「賣給老闆」分頁開著
  function swapOn() { return !!(S.sub && S.sub.kind === 'askSwap'); }                                   // v8 委託換籤面板開著
  function render() {
    var el = S.el; if (!el) return;
    // 賣給老闆的格子自己捲（.ec-scroll）：點一張會整個重畫——捲到哪留在哪（審查：跳回頂端，剛選的那張被捲出畫面）。剛切到這一頁（上一畫不是）從頂端開始
    var g0 = pageOn() || (csOn() || swapOn()) && el.classList.contains('ec-csell') ? el.querySelector('.ec-grid') : null, keep = g0 ? g0.scrollTop : 0;
    var html = washOn() ? washHTML() : stripOn() ? stripHTML() : S.sub ? sellHTML() : S.kind === 'bin' ? binHTML() : csOn() ? counterSellHTML() : S.kind === 'relic' ? relicHTML() : gridHTML();
    el.innerHTML = html;
    el.classList.toggle('ec-sub', !!S.sub);
    el.classList.toggle('ec-cnd9', !!K9(liveRun()));       // 片況（2026-12-24）：這一趟有片況＝少掉的那顆星寫橘的（紅只給硬蕊）
    el.classList.toggle('ec-csell', csOn() || swapOn());   // v8 委託換籤面板＝跟賣給老闆那頁同一個樣子
    fit();
    if (keep > 0) { var g1 = el.querySelector('.ec-grid'); if (g1) g1.scrollTop = keep; }
    more9();
    if (S.focusH != null) refocus();   // 高度變了（賣回子面板變高、先賣一件變矮）就重新對焦：箱子不被蓋到、也不露出後面的來客
  }
  // v12 主線補：格子那一區自己捲，下一排剛好整排藏在下面，看起來像只有八張 → 還沒選的時候，底下那條空的寫「下面還有 n 張 ▼」；捲下去就變少、到底收掉
  function more9() {
    var el = S.el, g = n9() && el.classList.contains('ec-scroll') ? el.querySelector('.ec-grid') : null, ln = g && el.querySelector('.ec-line.ec-cl');
    if (!ln || ln.querySelector('.tx')) return;
    var K = K9(liveRun()), upd = function () {
      var b = g.getBoundingClientRect().bottom - 14, n = [].filter.call(g.children, function (t) { var q = t.getBoundingClientRect(); return K ? q.bottom > b + 17 : q.top > b; }).length;   // 片況的一趟：最下面那行（賣多少、洗到哪）沒整個露出來的都算
      ln.classList.toggle('mr12', n > 0); ln.textContent = n ? q12('econ', 'more', { k: n }) : '\u00a0';
    };
    g.addEventListener('scroll', upd, { passive: true }); upd();
  }
  function fit() {
    var el = S.el; if (!el) return;
    var r12 = !!n9(), a = app(), maxH = Math.floor(a.clientHeight * (r12 && (S.kind === 'relic' || swapOn() || pageOn()) ? 0.64 : el.querySelector('.ec-wall') ? 0.56 : 0.5)), w = el.clientWidth || a.clientWidth;   // v12：櫃檯、換籤那幾頁要看的多，抽屜高一點（封面不會縮到 36 px）
    el.classList.toggle('n12', r12);
    var short = a.clientHeight < 600;
    var flip = el.querySelector('.ec-flip'), grid = el.querySelector('.ec-grid');
    el.style.maxHeight = maxH + 'px';
    el.style.minHeight = '';
    var over = function () { return el.scrollHeight > maxH + 0.5; };   // 內容高（抽屜本身被 max-height 夾住，量 scrollHeight）
    if (flip) {
      var cv = Math.round(Math.min(short ? 132 : 172, (w - 24) * 0.44));
      el.style.setProperty('--ec-cv', cv + 'px');
      var two = el.querySelector('.ec-two'), pc = two && two.querySelector('.ec-pc');
      if (two && pc) {   // v8.2 S2 兩包並排：紙寬＝那一欄寬、紙高從 0.8 倍寬（矮螢幕最多 112、其他最多 150）往下縮到放得下（最矮 64）
        var pw = Math.floor(pc.getBoundingClientRect().width), ph = Math.round(Math.min(short ? 112 : 150, pw * 0.8));
        el.style.setProperty('--ec-pkw', pw + 'px'); el.style.setProperty('--ec-pkh', ph + 'px');
        while (over() && ph > 64) { ph -= 4; el.style.setProperty('--ec-pkh', ph + 'px'); }
      } else while (over() && cv > 72) { cv -= 6; el.style.setProperty('--ec-cv', cv + 'px'); }
    }
    el.classList.remove('ec-tight', 'ec-scroll');
    if (over() && el.querySelector('.ec-rows')) el.classList.add('ec-tight');   // 矮螢幕：配件列收成一行（說明藏起來）
    if (grid) {
      // 片況（2026-12-24）：封面角落多一張貼紙 → 特價區的封面至少 66（貼紙跟價錢並排才放得下）、賣給老闆與換籤至少 52、洗片頁 46（再小就捲）。洗片頁看列幾張：一張最大、兩張兩欄…（washCols9）
      var K = K9(liveRun()), wn = pageOn() ? washCols9(grid.children.length) : 0, big = K ? 66 : 56, lo = wn ? 46 : K && !/^(bargain|pick)$/.test(S.kind) ? 52 : 36;
      var cols = wn || (grid.classList.contains('ec-g4') ? 4 : 3), gap = 6;
      var side = wn ? 4 : cols === 3 ? 30 : 0;   // 三欄：封面右邊放三軸星數
      var t = Math.floor(Math.min((w - 24 - gap * (cols - 1)) / cols - side, wn ? WASH_MAX[wn - 1] : cols === 3 ? 104 : 88));
      el.style.setProperty('--ec-tile', t + 'px');
      var t0 = t, ex9 = K && /^(bargain|pick)$/.test(S.kind) ? pitchRoom9(el) : 0; if (ex9) { maxH += ex9; el.style.maxHeight = maxH + 'px'; }   // 片況（2026-12-24）：介紹要兩行的，抽屜就高那一行，封面不縮
      while (over() && t > lo) { t -= 4; el.style.setProperty('--ec-tile', t + 'px'); }
      if (r12 && (S.kind === 'bargain' && cols === 4 || K && /^(bargain|pick)$/.test(S.kind)) && t < big) {   // 特價箱 7 張：封面 35 px 時價錢貼邊、勾蓋住價錢（375×548）→ 抽屜高一點，封面留 56 px
        maxH = Math.min(Math.floor(a.clientHeight * 0.62) + ex9, maxH + 2 * (big - t) + 4); el.style.maxHeight = maxH + 'px'; t = Math.min(t0, big); el.style.setProperty('--ec-tile', t + 'px');
        while (over() && t > 36) { t -= 4; el.style.setProperty('--ec-tile', t + 'px'); }
      }
      // 片況（2026-12-24）：多了貼紙、「有雜音」那行字 → 封面要縮到 56 以下就先把抽屜拉高（最多 0.74）；拉高了還是放不下＝照原本的高度捲（下面那句：至少露出完整兩排）
      if (K && (csOn() || swapOn() || wn) && t < Math.min(t0, 56)) {
        var mh = maxH; maxH = Math.floor(a.clientHeight * 0.74); el.style.maxHeight = maxH + 'px'; t = Math.min(t0, 56); el.style.setProperty('--ec-tile', t + 'px');
        while (over() && t > lo) { t -= 4; el.style.setProperty('--ec-tile', t + 'px'); }
        if (over()) { maxH = mh; el.style.maxHeight = maxH + 'px'; }
      }
      // 賣給老闆列整個包包（不限張數，店主 11-16）：縮到 36 px 還放不下（包包長了）→ 封面放回 56 px（看得出是哪張），格子那一區自己捲（標題、說明、鈕不動）；
      //   包包不長（放得下）照舊縮到放得下、不捲
      if ((csOn() || swapOn() || wn) && over()) {
        t = Math.min(t0, 56); el.style.setProperty('--ec-tile', t + 'px'); el.classList.add('ec-scroll');
        if (K) {   // 片況（2026-12-24）：至少露出完整兩排（375×548 原本第二排只看得到封面，看不出賣多少）。差幾 px 抽屜就高幾 px、最高 0.74；不多拉——多拉的話，下緣會切在第三排的字上、「下面還有 n 張」也會不見
          var cut9 = function () { var q = 0; [].slice.call(grid.children, 0, 2 * cols).forEach(function (x) { q = Math.max(q, x.getBoundingClientRect().bottom); }); return q - grid.getBoundingClientRect().bottom; }, d9 = cut9();
          if (d9 > 0) { maxH = Math.min(Math.floor(a.clientHeight * 0.74), maxH + Math.ceil(d9) + 2); el.style.maxHeight = maxH + 'px'; }
          while (cut9() > 0.5 && t > lo) { t -= 2; el.style.setProperty('--ec-tile', t + 'px'); }   // 拉到上限還差一點（兩排都有「有雜音」那行字）：封面再縮一點
        }
      }
      // 封面太窄（375×548 四欄 47 px）：電台籤（約 39 px）會碰到右上的選取勾（18 px）→ 只留色點、不寫字（讀屏字在格子的 aria-label）
      grid.classList.toggle('ec-narrow', t < 64);
      if (K && /^(bargain|pick)$/.test(S.kind)) fitTags9(grid, K);
    }
    var h12 = el.offsetHeight, g12 = r12 ? floorGap(h12) : 0;
    if (g12 > 1) el.style.minHeight = Math.min(maxH, h12 + g12) + 'px';
  }
  // 片況（2026-12-24）特價區下面那句介紹：老闆送的那幾張最常放到壞、再找回來擺在這裡，它們的介紹常要兩行，這一行原本只留一行高（第二行被切掉）。
  //   這一頁有這種的就整頁都留夠（看最長的那句，不看現在選哪張）——點來點去格子才不會跳。回：比原本多幾 px
  function pitchRoom9(el) {
    var ln = el.querySelector('.ec-line.p12'), p = ''; if (!ln) return 0;
    [].forEach.call(el.querySelectorAll('.ec-tile'), function (x) { var c = card(x.getAttribute('data-cid')), q = c && c.pitch || ''; if (q.length > p.length) p = q; });
    ln.style.height = ''; if (!p) return 0;
    var q = ln.cloneNode(false), h0 = ln.offsetHeight; q.removeAttribute('role'); q.style.cssText = 'position:absolute;visibility:hidden;height:auto;width:' + ln.clientWidth + 'px';
    q.innerHTML = '<span class="n">&nbsp;</span><span class="pt">' + esc(p) + '</span>'; el.appendChild(q);
    var h = q.offsetHeight; el.removeChild(q);
    if (h <= h0 + 1) return 0;
    ln.style.height = h + 'px'; return h - h0;
  }
  // 片況（2026-12-24）特價區格子：貼紙左下、價錢右下；兩個放不下（$1,000 以上、小格子）＝價錢往上一行（.up）。左上那條（幫你找到的、你想要的）頂到右上的 ✓＝✓ 往下一行（.ckd）；寫不下「幫你找到的」＝「找到的」
  function fitTags9(grid, K) {
    [].forEach.call(grid.querySelectorAll('.ec-tcv'), function (x) {
      var w = x.clientWidth, st = x.querySelector('.cnd'), pt = x.querySelector('.ec-pt'), fd = x.querySelector('.ec-fd9'), tg = x.querySelector('.ec-radio') || fd || x.querySelector('.ec-want');   // 電台那張：頂到 ✓ 的是最上面那條「電台」（你想要的在它下面）
      if (fd && fd.offsetWidth > w) fd.textContent = K.ui('foundS');
      x.classList.toggle('up', !!(st && pt && st.offsetWidth + pt.offsetWidth > w));
      x.classList.toggle('ckd', !!(tg && tg.offsetWidth + 18 > w));
    });
  }
  // v12：螢幕高、抽屜矮的時候，店景已經整面寬、長不下來，地板跟抽屜中間會空一條黑——差幾 px，抽屜就高幾 px（h＝抽屜本來的高）
  function floorGap(h) {
    var st = ST(), sg = D.getElementById('stage'); if (!st || !st.camCssH || !st.view || !S.hotId || !sg) return 0;
    try { return Math.round(app().clientHeight - sg.offsetTop - h - st.camCssH('full', { panelMin: h, noAuto: true }) - (st.view().ext || 0)); } catch (e) { console.error(e); return 0; }
  }

  // ------------------------------------------------------------------ 點擊
  function flip(d) {
    if (S.unw) unwrapDone();
    var ids = binIds(), n = ids.length; if (n < 2) return;
    var i0 = S.idx;
    S.idx = (S.idx + d + n) % n; sfx('tick');
    render();
    slideIn(ids, i0, d);
  }
  // 翻到下一格的那一下（大封面滑進來）；兩包並排裡換一包＝同一個畫面、只換描框，不滑（v8.2 S2）
  function slideIn(ids, i0, d) {
    var cv = S.el && S.el.querySelector('.ec-one');
    if (cv && !reduced() && !(isBlind(ids[i0]) && isBlind(ids[S.idx]) && cv.classList.contains('ec-two'))) cv.classList.add(d < 0 ? 'ec-fl' : 'ec-fr');
  }
  function onClick(e) {
    if (S.lpFired) {   // 長按放開後的那個 click：在這裡開唱片資訊（先開的話，這個 click 會落在資訊遮罩上把它關掉）
      S.lpFired = false; clearTimeout(S.lpOpenT); e.preventDefault(); e.stopPropagation();
      var lt = S.lpTile; S.lpTile = null; if (lt) { lt.classList.remove('ec-lp'); info(card(lt.getAttribute('data-cid'))); }
      return;
    }
    if (S.swiped) { S.swiped = false; e.preventDefault(); e.stopPropagation(); return; }
    if (S.unw) { e.preventDefault(); e.stopPropagation(); unwrapDone(); return; }   // v8 盲選拆紙中：點一下＝略過
    if (S.w9 && S.w9.fx && !(e.target.closest && e.target.closest('.ec-x'))) { e.preventDefault(); e.stopPropagation(); if (Date.now() - S.w9.fx.t0 > LOCK_MS) washEnd9(); return; }   // 片況（2026-12-24）：正在洗＝點一下略過（連點的第二下不算；✕ 照樣關）
    e.stopPropagation();
    var b = e.target.closest && e.target.closest('[data-a]'); if (!b || b.disabled || !S.el || !S.el.contains(b)) return;
    var a = b.getAttribute('data-a');
    // 剛買完：抽屜換成下一張、「買」鈕在同一個位置——連點的第二下不算（RT-2：雙擊買到兩張）
    if (S.lockUntil && Date.now() < S.lockUntil && /^(buy|bbuy|rbuy|rswap|sell|spick|tog|take|cpick|cgo|blind|askGive|askKeep|apick|ago|wpick|wgo|wclose|spk18|sgo18)$/.test(a)) return;
    if (S.wake && e.isTrusted && Date.now() < S.wake) return;                    // v12 P-1：剛滑上來
    if (a === 'close') { close(); return; }
    if (a === 'info') { info(card(b.getAttribute('data-cid'))); return; }
    if (a === 'prev') { flip(-1); return; }
    if (a === 'next') { flip(1); return; }
    if (a === 'go') { var i = +b.getAttribute('data-i'); if (i >= 0 && i !== S.idx) { var d = i < S.idx ? -1 : 1, i0 = S.idx, ids1 = binIds(); S.idx = i; sfx('tick'); render(); slideIn(ids1, i0, d); } return; }
    if (a === 'tog') { toggle(b.getAttribute('data-cid')); return; }
    if (a === 'take') { takeThree(); return; }
    if (a === 'sellgo') { sfx('tick'); if (CFG && typeof CFG.next === 'function') try { var nd9 = b.querySelector('[data-need]'); CFG.next({ sell: true, price: nd9 ? +nd9.getAttribute('data-need') : 0, back: S.kind === 'bargain' ? { key: 'sale', ids: S.sel.slice() } : S.kind === 'bin' ? { key: S.key, i: S.idx, id: binIds()[S.idx] } : null }); } catch (er) { console.error(er); } close(); return; }   // v143：關掉箱子、直接過去櫃檯賣唱片
    if (a === 'cback') { sfx('tick'); if (S.goalB && CFG && typeof CFG.next === 'function') { var gb9 = S.goalB; binAt9 = gb9; try { CFG.next({ bin: gb9.key }); } catch (er) { console.error(er); } } close(); return; }   // 片況的一趟：錢湊夠了，回去原本那一箱
    if (a === 'buy') { buyCard(b.getAttribute('data-cid')); return; }
    if (a === 'bbuy') { buyBargain(); return; }
    if (a === 'rbuy') { buyRelic(b.getAttribute('data-r')); return; }
    if (a === 'rswap') { swapRelics(); return; }
    if (a === 'spick') { sellPick(b.getAttribute('data-r')); return; }
    if (a === 'tab') { var t2 = b.getAttribute('data-t'); if (t2 !== S.tab) { S.tab = t2; S.goal9 = null; S.goalP = 0; S.spick = null; S.sp9 = []; S.sp9keep = null; S.sp9max = false; sfx('tick'); render(); if (t2 === 'sell') sellOpened(); } return; }
    if (a === 'rrec') { S.goal9 = S.rsel; S.tab = 'sell'; S.spick = null; S.sp9 = []; S.sp9keep = null; S.sp9max = false; sfx('tick'); render(); sellOpened(); return; }   // v143：先賣唱片（湊買這件的錢）
    if (a === 'rpick') { var rq = b.getAttribute('data-r'); S.rsel = S.rsel === rq ? null : rq; sfx(S.rsel ? 'select' : 'tick'); render(); return; }   // v12 S-14：櫃檯配件點一下＝選
    if (/^(cpick|cno|cgo)$/.test(a) && n9()) {                      // v12 S-13：可以一次挑好幾張
      if (a === 'cpick') sellTap9(n9(), b.getAttribute('data-cid'));
      else if (a === 'cno') { var bk0 = S.sp9.length && sellBack9(n9(), S.sp9[0]); S.sp9 = bk0 ? S.sp9keep || [] : []; S.sp9keep = null; S.sp9max = false; sfx('tick'); render(); }   // 問送的那張時按「算了」＝先前勾好要賣的放回來
      else sellGo9(n9());
      return;
    }
    if (a === 'cpick') { var cid = b.getAttribute('data-cid'); S.spick = S.spick === cid ? null : cid; sfx(S.spick ? 'select' : 'tick'); render(); return; }
    if (a === 'cno') { S.spick = null; sfx('tick'); render(); return; }
    if (a === 'cgo') { sellToOwner(S.spick); return; }
    if (a === 'back') { S.sub = null; sfx('tick'); render(); return; }
    if (a === 'sell') { var sub = S.sub; if (sub && sellReady()) sub.done(sub.picks.slice()); return; }
    if (a === 'blind') { buyBlind(+b.getAttribute('data-w') || 0); return; }   // v8.2 S2：data-w＝哪一包
    if (a === 'askKeep') { askKeep(); return; }
    if (a === 'askGive') { var A0 = askOf(liveRun()); if (A0 && A0.state === 'got' && (A0.swap || []).length) { S.sub = { kind: 'askSwap', pick: null }; sfx('tick'); render(); } else askGive(null); return; }
    if (a === 'aback') { S.sub = { kind: 'askGot' }; sfx('tick'); render(); return; }   // v12 S-10：回到「交給老闆／先留著」
    if (a === 'apick') { var aid = b.getAttribute('data-cid'); if (n9() || v8Tag(liveRun(), aid)) { S.sub.pick = S.sub.pick === aid ? null : aid; sfx(S.sub.pick ? 'select' : 'tick'); render(); } else askGive(aid); return; }
    if (a === 'ano') { if (S.sub) S.sub.pick = null; sfx('tick'); render(); return; }
    if (a === 'ago') { if (S.sub && S.sub.pick) askGive(S.sub.pick); return; }
    if (a === 'wpick') { washTap9(b.getAttribute('data-cid')); return; }   // 片況（2026-12-24）洗片頁
    if (a === 'spk18') { var i18 = b.getAttribute('data-cid'); S.pk18 = S.pk18 === i18 ? null : i18; sfx(S.pk18 ? 'select' : 'tick'); render(); return; }   // v18 移除標籤
    if (a === 'sgo18') { stripGo(); return; }
    if (a === 'wgo') { washGo9(); return; }
    if (a === 'wclose') { close(); return; }
  }
  // 大封面左右滑＝翻；格子長按＝唱片資訊
  function onDown(e) {
    var bt9 = n9() && S.lockUntil && Date.now() < S.lockUntil && e.target.closest ? e.target.closest('[data-a]') : null;   // 只算按在鈕上的；點格子挑唱片不延，手快的人照樣挑得到
    if (bt9 && /^(buy|bbuy|rbuy|rswap|sell|take|cgo|blind|askGive|askKeep|ago|wgo|wclose|sgo18)$/.test(bt9.getAttribute('data-a'))) S.lockUntil = Math.max(S.lockUntil, Date.now() + 350);
    S.swiped = false; S.lpFired = false; clearTimeout(S.lpOpenT);
    if (S.lpTile) { S.lpTile.classList.remove('ec-lp'); S.lpTile = null; }
    var t = e.target.closest && e.target.closest('.ec-cv, .ec-tile');
    if (!t) { S.drag = null; return; }
    S.drag = { x: e.clientX, y: e.clientY, el: t, id: e.pointerId, long: false };
    clearTimeout(S.lpT);
    if (t.classList.contains('ec-tile') && (n9() ? /^(tog|cpick|apick|wpick|spk18)$/ : /^(tog|cpick)$/).test(t.getAttribute('data-a') || '')) {   // 特價箱挑牌、櫃檯賣給老闆的格子
      // 長按 450 ms：先標起來（看得到按住了），放開才開唱片資訊
      S.lpT = setTimeout(function () { if (!S.drag || S.drag.el !== t) return; S.drag.long = true; t.classList.add('ec-lp'); }, LONG_MS);
    }
  }
  function onMove(e) {
    var d = S.drag; if (!d || e.pointerId !== d.id) return;
    if (Math.abs(e.clientX - d.x) > 10 || Math.abs(e.clientY - d.y) > 10) { clearTimeout(S.lpT); if (d.long) { d.long = false; d.el.classList.remove('ec-lp'); } }
  }
  function onUp(e) {
    var d = S.drag; S.drag = null; clearTimeout(S.lpT);
    if (!d || e.pointerId !== d.id) return;
    if (d.long) {   // 放開：等補送的 click（在 onClick 開）；瀏覽器沒送 click 就 350 ms 後自己開
      S.lpFired = true; S.lpTile = d.el;
      S.lpOpenT = setTimeout(function () { if (!S.lpFired) return; S.lpFired = false; var lt = S.lpTile; S.lpTile = null; if (lt) { lt.classList.remove('ec-lp'); info(card(lt.getAttribute('data-cid'))); } }, 350);
      return;
    }
    var dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (d.el.classList.contains('ec-cv') && Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy) * 1.3) { S.swiped = true; flip(dx < 0 ? 1 : -1); }
  }
  function onCancel() { if (S.drag && S.drag.long) S.drag.el.classList.remove('ec-lp'); S.drag = null; clearTimeout(S.lpT); }

  function toggle(id) {
    var i = S.sel.indexOf(id);
    if (i >= 0) S.sel.splice(i, 1);
    else if (S.sel.length < pickN()) S.sel.push(id);
    else if (p12()) {                         // v12 P-4：已經三張——講出來，不要悄悄退掉最早那張
      S.maxHit = true; sfx('tick'); render();
      var ln = S.el && S.el.querySelector('.ec-line'); if (ln) ln.classList.add('ec-nudge');
      return;
    }
    else { S.sel.shift(); S.sel.push(id); }   // 已經三張：換掉最早挑的那張
    S.maxHit = false;
    S.focusId = id; sfx('select'); render();
  }
  function choose(ch) {
    var res;
    try { res = CFG.choose ? CFG.choose(ch) : E().choose(CFG.run(), C(), ch); } catch (e) { console.error(e); res = { ok: false, error: 'exception' }; }
    if (!res || !res.ok) {
      console.warn('[econ] choose 失敗', res && res.error, ch);
      if (res && res.error === 'noMoney') toast(ui('noMoney'));
      return null;
    }
    return res;
  }
  function effectsToast(res) {
    var parts = [], gains = [], spend = 0;
    (res.effects || []).forEach(function (f) {
      if (f.loseCard) parts.push(fill(ui('sold'), { album: (card(f.loseCard) || {}).album || '', n: mt(f.earn || 0) }));
      if (f.loseRelic) parts.push(fill(ui('relicSold'), { name: (relicOf(f.loseRelic) || {}).name || '', n: mt(f.earn || 0) }));
      if (f.gainCard) { gains.push((card(f.gainCard) || {}).album || ''); spend += f.spend || 0; }
      if (f.gainRelic) parts.push(fill(ui('relicBought'), { name: (relicOf(f.gainRelic) || {}).name || '', n: mt(f.spend || 0) }));
    });
    if (gains.length) parts.push(S.back9 && gains.length === 1 ? K9(liveRun()).ui('back', { album: gains[0], n: mt(spend) }) : fill(ui('bought'), { album: gains.join('》《'), n: mt(spend) }));   // back9＝買的正是老闆找回來的那張
    S.back9 = false; toast(parts.join('・'));
  }
  function takeThree() {
    if (S.wake && Date.now() < S.wake && S.sel.length !== pickN()) return;
    if (S.sel.length !== pickN()) { nudge(); return; }
    var ids = S.sel.slice(), res = choose({ type: 'bargainPick', ids: ids });
    if (!res) { render(); return; }
    sfx('select');
    S.result = ids; close();
  }
  function buyCard(id) {
    var r = liveRun(); if (!r) return;
    var W = wallOn(), c = card(id), price = W ? W.price : E().priceOf(C(), c);
    if (price != null && r.money < price) { toast(ui('goCounter')); return; }   // 錢不夠（鈕本來就停用）：買的時候不能順手賣，去櫃檯（第 A 波 5）
    if (W) { var rw = choose({ type: 'buy', key: S.key, cardId: id }); if (rw) S.wgot = { id: id, t: Date.now() }; done(rw); if (rw) sfx('slam'); return; }   // v16 名盤：三種籤一個一個蓋上去
    done(choose({ type: 'buy', key: S.key, cardId: id }));
  }
  // 櫃檯賣給老闆（第 A 波 5）：engine.choose sell；一般唱片 +半價、送的／種子交還老闆（$0）＋老闆一句；包包剩 5 張 → 說明那行（bagMin）
  function sellToOwner(id) {
    var r = liveRun(); if (!r || !id || !csOn()) return;
    var c = card(id) || {}, res = choose({ type: 'sell', cardId: id });
    S.spick = null;
    if (!res) { render(); return; }
    S.lockUntil = Date.now() + LOCK_MS;
    var f = (res.effects || []).filter(function (x) { return x.loseCard; })[0] || {};
    sfx(f.reclaim ? 'select' : 'readHit');
    if (f.reclaim) {
      var st = ST(), L = C().shopLines || {}, t = f.reclaim === 'seed' ? L.reclaimSeed : L.reclaimGift;
      if (!(K9(r) && t && st && st.say)) toast(fill(ui('reclaimed'), { album: c.album || '' }));   // 片況的一趟：老闆會講，不出這條（剛好蓋住他那句）
      if (t && st && st.say) st.say('o', t, { tone: 'owner', ms: 2400 });
    } else toast(fill(ui('sold'), { album: c.album || '', n: mt(f.earn || 0) }));
    goalBack9(); render();
  }
  function bargainTotal(ids) { return ids.reduce(function (s, id) { var p = bargainPrice(id); return s + (p == null ? 0 : p); }, 0); }
  function buyBargain() {
    var r = liveRun(); if (!r || !S.sel.length) return;
    if (K9(liveRun())) S.maxHit = false;   // 「最多三張，先拿掉一張。」買完就收掉（沒有片況的一趟照舊）
    S.back9 = !!K9(liveRun()) && S.sel.length === 1 && E().condFind && S.sel[0] === E().condFind(liveRun());
    done(choose({ type: 'buyBargain', ids: S.sel.slice() })); S.back9 = false;   // 包包不限張數（店主 11-16）：不用先賣
  }
  function buyRelic(id) {
    var r = liveRun(); if (!r) return;
    var price = E().relicPrice(C(), id), full = relicCount(r) >= relicMax() && !slotRelic(id);
    var mj = majorNeed(id);
    if (mj) {   // v7 c1 撞主修：先賣那件主修（同一張「先賣一件」的單子，只列它、先幫你選好）；engine buyRelic 帶 sellRelicId
      S.sub = { kind: 'relic', why: 'major', major: mj.major, drop: mj.drop.slice(), need: 1, picks: price != null && r.money + E().sellValue(C(), mj.major) >= price ? [mj.major] : [], price: price, tgt: '「' + ((relicOf(id) || {}).name || '') + '」', done: function (picks) { done(choose({ type: 'buyRelic', relicId: id, sellRelicId: picks[0] })); } };
      sfx('tick'); render(); return;
    }
    if (full || (price != null && r.money < price)) {   // 滿 3 件、或錢不夠：先賣一件
      S.sub = { kind: 'relic', why: full ? 'full' : 'money', need: 1, picks: [], price: price, tgt: '「' + ((relicOf(id) || {}).name || '') + '」', done: function (picks) { done(choose({ type: 'buyRelic', relicId: id, sellRelicId: picks[0] })); } };
      sfx('tick'); render(); return;
    }
    done(choose({ type: 'buyRelic', relicId: id }));
  }
  var LOCK_MS = 450;
  function done(res) {
    S.sub = null;
    if (res && (res.effects || []).some(function (f) { return f.askGot; })) {   // v8 委託：買到目標＝先不進包包，抽屜換成確認（交給老闆／先留著）
      S.lockUntil = Date.now() + LOCK_MS; sfx('readHit'); S.sub = { kind: 'askGot' }; render(); wake('ask'); return;   // v12 P-1：「交給老闆／先留著」剛好長在「買」的位置
    }
    if (res) {
      S.lockUntil = Date.now() + LOCK_MS;
      if (S.el) { var el0 = S.el; el0.classList.add('ec-lock'); setTimeout(function () { el0.classList.remove('ec-lock'); }, LOCK_MS); }
      sfx('readHit'); effectsToast(res);
      S.sel = []; S.focusId = null;
      if (S.kind === 'bargain') { var r = liveRun(); if (r && !(r.shop.bargain || []).length) { render(); setTimeout(function () { if (S.kind === 'bargain') { if (n9() && CFG && typeof CFG.next === 'function') { CFG.next({ say: ui('bargainEmpty') }); close(); return; } close(); var st = ST(); if (st && st.say) st.say('o', ui('bargainEmpty'), { tone: 'owner', ms: 2200 }); } }, 600); return; } }
    }
    render();
  }
  function sellPick(id) {   // 配件的先賣（滿 3 件、或錢不夠）
    var sub = S.sub; if (!sub) return;
    var i = sub.picks.indexOf(id);
    if (i >= 0) sub.picks.splice(i, 1);
    else if (sub.picks.length < sub.need) sub.picks.push(id);
    else { sub.picks.shift(); sub.picks.push(id); }
    sfx('select'); render();
  }

  // v8 盲選：買下拆開（engine choose blindBuy）→ 拆紙演出（減少動態＝直接換）→ 吐司
  //   v8.2 S2：which＝哪一包；買了另一包老闆收回（effects blindBack）＝當下一句吐司 blindBack（不爆雷，不用等拆完）；列上只剩買的那一格（S.idx 0）
  //   v8.2 S4：拆完那句吐司＝「《…》進包包，−$…」＋帶籤的話接唱片資訊那一行（「首版：剋中多扣 2，被剋多扣 1。」；沒籤＝只有進包包那句）
  function buyBlind(which) {
    var r = liveRun(), v = blindHere(r); if (!r || !v || v.bought) return;
    if (!v.can) { if (v.why === 'noMoney') toast(ui('goCounter')); return; }
    var w = which > 0 && which < (v.packs || []).length ? which | 0 : 0;
    var res = choose({ type: 'blindBuy', which: w });
    if (!res) { render(); return; }
    var f = (res.effects || []).filter(function (x) { return x.gainCard; })[0];
    S.lockUntil = Date.now() + LOCK_MS; S.idx = 0;
    if ((res.effects || []).some(function (x) { return x.blindBack != null; })) toast(v8u('blindBack'));
    if (reduced() || !f) { sfx('readHit'); blindToast(res); render(); return; }
    sfx('select');
    S.unw = { id: f.gainCard, res: res, t0: Date.now(), t: setTimeout(unwrapDone, UNWRAP_MS) };
    var P = n9() ? preload(f.gainCard) : null;
    if (P && P.st === 'wait') unwrapWait(P);
    render();
  }
  // v12：封面還在路上＝先抖著（.ec-unwait），到了（或等滿 UNWRAP_WAIT）才從頭撕；等的時候點一下照樣略過
  function unwrapWait(P) {
    var u = S.unw, go = function () { if (S.unw !== u || !u.wait) return; u.wait = false; clearTimeout(u.t); u.t0 = Date.now(); u.t = setTimeout(unwrapDone, UNWRAP_MS); if (S.el) render(); };
    clearTimeout(u.t); u.wait = true; u.t = setTimeout(go, UNWRAP_WAIT); P.cbs.push(go);
  }
  function unwrapDone() {
    var u = S.unw; if (!u) return;
    S.unw = null; clearTimeout(u.t);
    sfx('readHit'); blindToast(u.res);
    if (S.el) render();
  }
  function blindToast(res) {
    var f = (res.effects || []).filter(function (x) { return x.gainCard; })[0], t = (res.effects || []).filter(function (x) { return x.tagCard; })[0];
    if (!f) { effectsToast(res); return; }
    var s = fill(ui('bought'), { album: (card(f.gainCard) || {}).album || '', n: mt(f.spend || 0) }), ti = t ? v8Info(t.k) : null;
    if (ti && ti.line) toast(s + '・' + ti.line, 'long v8got'); else toast(s);
  }
  // v8 委託：交給老闆（cardId＝包包裡換籤的那張；包包沒有能換的＝不給）→ 吐司「《…》換成{籤}：{效果}。」（v8.2 S4）；留著＝進包包、吐司他那句
  function askGive(id) {
    var r = liveRun(), A = askOf(r); if (!A || A.state !== 'got') { S.sub = null; render(); return; }
    var res = choose(id ? { type: 'askGive', cardId: id } : { type: 'askGive' });
    if (!res) { render(); return; }
    S.sub = null; S.lockUntil = Date.now() + LOCK_MS; sfx('readHit');
    var t = (res.effects || []).filter(function (x) { return x.tagCard; })[0];
    var g = n9() && (res.effects || []).filter(function (x) { return x.askGive; })[0], bk = g && g.refund > 0 ? q12('ask', 'back', { name: A.name, n: mt(g.refund) }) : '';   // v12 S-10：錢退了多少也說一聲
    if (t) { var ti = v8Info(t.k);   // v8.2 S4：換好的吐司帶那種籤的效果句（跟整新同一種寫法；字＝engine v8TagInfo）
      toast((bk ? bk + '\n' : '') + fill(v8u('askDone'), { album: (card(t.tagCard) || {}).album || '', tag: v8TagName(t.k), fx: ti && ti.fx ? ti.fx : '' }).replace(/：。$/, '。'), 'long v8got' + (bk ? ' ln12' : '')); }
    else if (bk) toast(bk);
    if (CFG && typeof CFG.onAsk === 'function') try { CFG.onAsk('give', A, res); } catch (e) { console.error(e); }
    render();
  }
  function askKeep() {
    var r = liveRun(), A = askOf(r); if (!A || A.state !== 'got') { S.sub = null; render(); return; }
    var res = choose({ type: 'askKeep' });
    if (!res) { render(); return; }
    S.sub = null; S.lockUntil = Date.now() + LOCK_MS; sfx('readHit');
    toast(A.lines && A.lines.kept ? A.name + '：' + A.lines.kept : '');
    if (CFG && typeof CFG.onAsk === 'function') try { CFG.onAsk('keep', A, res); } catch (e) { console.error(e); }
    render();
  }
  // v8 委託：買到還沒決定（got）時重開那一箱的抽屜、直接回到確認（來客畫面細條、「下一位」；不用走過去）
  function openAsk() {
    if (!ok('openAsk')) return Promise.resolve();
    var r = liveRun(), A = askOf(r);
    if (!A || A.state !== 'got') return Promise.resolve();
    var b = binInfo(A.bin) || { hotId: 'bin:' + A.bin, label: A.binZh, stand: null };
    return begin('bin', { key: A.bin, hotId: b.hotId, label: b.label, title: binTitleHTML(A.bin, b.label), stand: null, dig: false, mode: 'buy', sub: { kind: 'askGot' } });
  }

  // ------------------------------------------------------------------ 給測試看的
  function debug() {
    return { cfg: !!(CFG && CFG.content && CFG.engine), open: S.open, walking: S.walking, kind: S.kind, key: S.key, mode: S.mode, idx: S.idx, ids: S.open ? binIds() : [], sel: (S.sel || []).slice(),
      sub: S.sub ? { kind: S.sub.kind, why: S.sub.why || 'full', need: S.sub.need, picks: (S.sub.picks || []).slice(), pick: S.sub.pick || null } : null, unw: !!S.unw, unwait: !!(S.unw && S.unw.wait), height: S.el ? S.el.offsetHeight : 0, focusH: S.focusH,
      scroll: !!(S.el && S.el.classList.contains('ec-scroll')), tab: S.kind === 'relic' ? S.tab : null, spick: S.spick || null, picks: (S.sp9 || []).slice(), rsel: S.rsel || null,
      wash: S.w9 ? { ids: S.w9.ids.slice(), sel: S.w9.sel.slice(), done: Object.keys(S.w9.done), fx: !!S.w9.fx } : null };
  }

  // 新卡封面晚到（dip:media）：抽屜開著就重畫
  D.addEventListener('dip:media', function () { if (S.open && S.el) try { render(); } catch (e) { console.error(e); } });

  W.DipLabEcon = {
    configure: function (o) { CFG = Object.assign({}, o || {}); return W.DipLabEcon; },
    openBin: openBin, openBargain: openBargain, bargainPick: bargainPick, openRelicShop: openRelicShop, openCounterSell: openCounterSell, openWash: openWash, openStrip: openStrip, openAsk: openAsk,
    moneyHTML: function (n) { return CFG && CFG.content ? moneyHTML(n) : '<span class="ec-money">$' + esc(mt(n == null ? 0 : n)) + '</span>'; },
    isOpen: function () { return !!(S.open || S.walking); },
    close: close,
    preload: function (ids) { (ids || []).forEach(function (id) { try { preload(id); } catch (e) { console.error(e); } }); },
    debug: debug
  };
})();

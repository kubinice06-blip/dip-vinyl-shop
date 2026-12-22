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
    reclaimed: '《{album}》交還老闆', sellNo: '算了', bagSellMin: '除了王牌，至少留 {n} 張，台上才補得滿。', goCounter: '去櫃檯賣唱片'
  };
  var RAR_ZH = { common: '普通', rare: '稀有', uncommon: '獨特', epic: '史詩', legendary: '傳奇', apex: '頂點' };

  // 封面失敗：1.5 秒後重試一次，再失敗才移除（SPEC-B C7）；ui.js 也用
  W.DipCoverErr = function (img) {
    if (!img || !img.getAttribute) return;
    if (img.getAttribute('data-r') === '1') { img.remove(); return; }
    img.setAttribute('data-r', '1'); img.style.visibility = 'hidden';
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
    return r && r.v7 && r.prologue !== 'pending' ? (E().relicInfo(C(), id, r.v7) || d) : d;
  }
  function binCard(c) { var r = c && E().v7Card ? v7run('a3') : null; return r ? (E().v7Card(C(), r, c.id) || c) : c; }
  // c1 的一趟（加星的那幾件＝主修，一次只能帶一件）：買這件得先換掉的那件主修｜null（engine relicNeed；NOTES E2「給畫面的接口」）
  function majorNeed(id) { var r = E().relicNeed ? v7run('c1') : null, n = r ? E().relicNeed(r, C(), id) : null; return n && n.major ? n : null; }
  function sfx(n, o) { if (CFG && typeof CFG.sfx === 'function') try { CFG.sfx(n, o); } catch (e) { console.error(e); } }
  // 千分位（engine.moneyText；FIXLIST 8：畫面一律寫 $1,200）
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
    return '<span class="ec-plate' + (key === 'feature' ? ' gold' : '') + '">' + esc(b.label) + '</span>' + esc(b.zh || fallback || '');
  }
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
  function poorHTML(price, go) { return '<span class="ec-poor' + (go ? ' ec-go' : '') + '">' + esc(ui('noMoney')) + '<small>' + esc(money(price)) + (go ? '・' + esc(ui('goCounter')) : '') + '</small></span>'; }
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
  function v8TagName(k) { var U = (C().v8 && C().v8.ui) || {}; return (k && U.tag && U.tag[k]) || ''; }
  function v8TagHTML(r, id) { var k = v8Tag(r, id), nm = v8TagName(k); return nm ? '<span class="v8t ' + esc(k) + '" data-v8t="' + esc(k) + '" aria-hidden="true">' + esc(nm) + '</span>' : ''; }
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
  function luStarsHTML(c, o) { var w = null; try { w = CFG.luCard ? CFG.luCard(c.id) : null; } catch (_) {} if (v7run('a3')) o = Object.assign({}, o, { v7: true }); return w ? starsHTML(w, Object.assign({}, o, { worn: w.wornAxis })) : starsHTML(c, o); }
  function quote(r, id) { try { return E().sellQuote ? E().sellQuote(r, C(), id) : { ok: false, error: 'badSell' }; } catch (_) { return { ok: false, error: 'badSell' }; } }
  // 錢不夠時要不要寫「去櫃檯賣唱片」：包包至少留 5 張，最多能賣（張數 − 5）張；挑最值錢的那幾張賣掉，錢加起來夠買這一張（price）才寫——
  //   賣光也不夠就只寫「錢不夠」，不引你去白賣牌（審查 A-10：開局 $1,000、7 張裡 4 張送的，最多湊 $300，原本 FEATURE $3,000 也叫你去賣）
  function raiseMax(r) {
    var k = r ? r.bag.length - handMin() : 0; if (k <= 0) return 0;
    var vals = r.bag.map(function (id) { var q = quote(r, id); return q.ok ? q.earn | 0 : 0; }).filter(function (v) { return v > 0; }).sort(function (a, b) { return b - a; });
    return vals.slice(0, k).reduce(function (s, v) { return s + v; }, 0);
  }
  function canRaise(r, price) { var m = raiseMax(r); return m > 0 && r.money + m >= price; }
  function handMin() { return (E().CFG && E().CFG.handSize) || 5; }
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
    try { pr = Promise.resolve(st.walk('p', [stand.slice(0, 2)], WALK)); } catch (e) { console.error(e); pr = Promise.resolve(); }
    return pr.catch(function () { /* 嚴格模式走不到：shop 已經印錯；照樣開 */ }).then(arrive);
  }

  // ------------------------------------------------------------------ 抽屜外框
  function veil(on) {
    if (!on) { if (S.veil) { S.veil.remove(); S.veil = null; } return; }
    if (S.veil) return;
    var v = D.createElement('div'); v.className = 'ec-veil';
    var top = app().querySelector(':scope > .lb-top'); if (top) v.style.top = top.offsetHeight + 'px';
    // 只認「在 veil 上按下」的點擊：點舞台開抽屜的那一下，放開後瀏覽器補送的 click 會落在剛蓋上的 veil，不能當成「點外面」
    v.addEventListener('pointerdown', function (e) { e.preventDefault(); v._down = true; });
    v.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!v._down) return;
      v._down = false;
      if (S.walking) { var st = ST(); if (st && st.finish) st.finish('p'); return; }   // 走路途中點一下＝直接走到
      if (!S.open) return;
      if (S.kind === 'pick') { nudge(); return; }   // 開局挑三張：一定要挑
      close();
    });
    app().appendChild(v); S.veil = v;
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
    S.kind = kind; S.key = o.key; S.hotId = o.hotId; S.label = o.label; S.titleHTML = o.title || null; S.mode = o.mode; S.items = o.items || null;
    S.idx = 0; S.sel = []; S.sub = null; S.prompt = o.prompt || ''; S.focusId = null; S.result = kind === 'pick' ? null : undefined;
    S.tab = o.tab || 'relic'; S.spick = null; if (o.sub) S.sub = o.sub;   // v8 委託：買到還沒決定（got）重開＝直接回到確認
    var pr = new Promise(function (res) { S.res = res; });
    approach(tok, o.hotId, o.stand, { dig: o.dig, face: o.face }).then(function (arrived) {
      if (tok !== S.token) return;
      mountDrawer('ec-' + kind, o.label);
      render();
      refocus();
      if (csOn()) sellOpened();
    });
    return pr;
  }

  function openBin(key) {
    if (!ok('openBin')) return Promise.resolve();
    if (key === 'sale') return openBargain();
    var r = liveRun();
    if (busy(r)) { sayBusy(); return Promise.resolve(); }
    var b = binInfo(key);
    if (!b) { console.warn('[econ] 沒有這一箱：' + key); return Promise.resolve(); }
    var shop = !!r && canShop(r);
    var items = null;
    if (!r) items = ((C().bins || {})[key] || {}).pool ? C().bins[key].pool.filter(card).slice(0, 6) : [];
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
      tab: shop && o0 && o0.tab === 'sell' ? 'sell' : 'relic' });
  }
  function openCounterSell() { return openRelicShop({ tab: 'sell' }); }

  // ------------------------------------------------------------------ 每一種抽屜的內容
  function binIds() {
    var r = liveRun();
    if (S.kind === 'bin') { var ids0 = S.mode === 'buy' ? ((r && r.shop.bins[S.key]) || []).filter(card) : (S.items || []); return blindSlots(blindHere(r)).concat(ids0); }   // v8 盲選：新進那箱前兩格（v8.2 S2 兩包）
    if (S.kind === 'bargain' || S.kind === 'pick') return (S.mode === 'view' ? (S.items || []) : ((r && r.shop.bargain) || [])).filter(card);
    return [];
  }
  function headHTML(title, extra) {
    var r = liveRun(), w = '';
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
    return '<div class="ec-hd' + (S.key === 'feature' ? ' ec-feat' : '') + (S.kind === 'relic' && S.mode === 'buy' && !S.sub ? ' ec-hdtabs' : '') + '"><b class="ec-ttl">' + t + '</b>' + (extra || '') + w + x + '</div>';
  }
  // 一張大封面翻著看（箱子）
  function binHTML() {
    var ids = binIds(), r = liveRun();
    if (!ids.length) return headHTML(S.label) + '<p class="ec-empty">' + esc(emptyText(r, S.key)) + '</p>';
    if (S.idx >= ids.length) S.idx = ids.length - 1;
    if (S.idx < 0) S.idx = 0;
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
  // 大封面那一格（一般唱片；bv＝v8 盲選翻開的那張：封面角落掛籤，拆紙中蓋著兩半紙往外撕）
  function cardOneHTML(c, r, n, bv) {
    var btn = '';
    if (S.mode === 'buy' && r) {
      var price = E().priceOf(C(), c);
      var owned = r.bag.indexOf(c.id) >= 0;
      var can = price != null && !owned && r.money >= price;   // 買的時候不能順手賣（第 A 波 5：移出包包只走櫃檯）：錢不夠就停用、指去櫃檯
      btn = '<button type="button" class="ec-buy lb-btn pri" data-a="buy" data-cid="' + esc(c.id) + '"' + (can ? '' : ' disabled') + '>' +
        (owned ? esc(ui('owned')) : !can ? poorHTML(price, price != null && canRaise(r, price)) : esc(fill(ui('buy'), { n: mt(price) }))) + '</button>';
    } else {   // 只看（標題畫面、現在還不能買）：照樣標價
      var pv = E().priceOf(C(), c);
      if (pv != null) btn = '<span class="ec-pv">' + esc(money(pv)) + '</span>';
    }
    var feat = S.key === 'feature', rk = rarityOf(c), wt = wanted(r, c.id) ? wantHTML() : '';
    var unw = bv && S.unw && S.unw.id === c.id ? S.unw : null;
    return '<div class="ec-one' + (unw ? ' ec-unwing' : '') + '"' + (unw ? ' style="--ec-unw:-' + Math.min(UNWRAP_MS, Date.now() - unw.t0) + 'ms"' : '') + '>' +
          '<button type="button" class="ec-cv' + (rk ? ' r-' + rk : '') + '" data-a="info" data-cid="' + esc(c.id) + '" aria-label="' + esc(c.artist + '《' + c.album + '》' + (wt ? '・' + ui('wantTag') : '') + (bv && v8Tag(r, c.id) ? '・' + v8TagName(v8Tag(r, c.id)) : '') + favAria(c.id) + '：' + ui('infoAria')) + '">' + coverImg(c) +
            '<span class="ec-play" aria-hidden="true"></span><span class="ec-pos">' + (S.idx + 1) + '／' + n + '</span>' + (feat ? rarHTML(c, 'ec-rbig') : '') + (bv ? v8TagHTML(r, c.id) : '') + favHTML(c.id) +
            (unw ? '<span class="ec-unw" aria-hidden="true"><span class="l">' + kraftHTML(bv.words) + '</span><span class="r">' + kraftHTML(bv.words) + '</span></span>' : '') + '</button>' +
          '<div class="ec-meta"><div class="ec-ar">' + esc(c.artist) + '</div><div class="ec-al">' + esc(c.album) + '</div><div class="ec-yr">' + esc(c.year || '') + (feat ? '' : rarHTML(c)) + wt + '</div>' +
            starsHTML(binCard(c), { peak: S.mode === 'buy', v7: !!v7run('a3') }) + btn + '</div>' +   // v7 a3 的一趟：架上那張畫這一輪壓過的星數（買到的就是這個版本；價錢照舊看原卡）
        '</div>';
  }
  // v8 盲選那一包（還沒買）：牛皮紙＋三個手寫詞；右邊「盲選」、價錢、「買下拆開」（錢不夠＝跟一般唱片同一個停用樣子）
  function blindOneHTML(v, r, n) {
    var btn = '', price = v.price | 0;
    if (S.mode === 'buy' && r) btn = '<button type="button" class="ec-buy lb-btn pri ec-bbl" data-a="blind"' + (v.can ? '' : ' disabled') + '>' +
      (v.why === 'noMoney' ? poorHTML(price, canRaise(r, price)) : esc(v8u('blindBuy'))) + '</button>';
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
      if (S.mode === 'buy' && r) btn = '<button type="button" class="ec-buy lb-btn pri ec-bbl" data-a="blind" data-w="' + P.i + '"' + (v.can ? '' : ' disabled') + '>' +
        (v.why === 'noMoney' ? poorHTML(price, canRaise(r, price)) : esc(v8u('blindBuy'))) + '</button>';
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
    var tiles = ids.map(function (id) {
      var c = card(id), on = S.sel.indexOf(id) >= 0, bp = bargainPrice(id), isRad = !!rad && rad.id === id, w = wanted(r, id);
      var pt = bp == null ? '' : '<span class="ec-pt' + (pick ? ' free' : '') + '">' + (pick ? '<s>' + esc(money(bp)) + '</s>' : esc(fill(ui('bargainEach'), { n: mt(bp) }))) + '</span>';
      return '<button type="button" class="ec-tile' + (on ? ' sel' : '') + '" data-a="' + (view ? 'info' : 'tog') + '" data-cid="' + esc(id) + '"' + (bp == null ? '' : ' data-price="' + bp + '"') + (view ? '' : ' aria-pressed="' + on + '"') +
        ' aria-label="' + esc(c.artist + '《' + c.album + '》' + (isRad ? '（' + ((C().radio || {}).tag || '') + '）' : '') + (w ? '・' + ui('wantTag') : '') + favAria(id) + (bp == null ? '' : (pick ? '（免費）' : ' ' + money(bp)))) + '"' + (isRad ? ' data-radio="1"' : '') + '><span class="ec-tcv">' + coverImg(c) + (on ? '<span class="ec-chk" aria-hidden="true">✓</span>' : '') + (isRad ? radioTagHTML(rad.cell) : '') + (w ? wantHTML() : '') + pt + favHTML(id) + '</span>' + starsHTML(c, { col: true }) + '</button>';
    }).join('');
    var foot = '';
    if (pick) foot = '<button type="button" class="lb-btn pri big wide" data-a="take"' + (S.sel.length === pickN() ? '' : ' disabled') + '>' + esc(ui('bargainTake')) + '</button>';
    else if (!view && r) {
      var k = S.sel.length, price = bargainTotal(S.sel);   // 包包不限張數（店主 11-16）：放得下，錢夠就能買
      var can = k >= 1 && k <= pickN() && r.money >= price;
      var cheapest = Math.min.apply(null, ids.map(bargainPrice).filter(function (v) { return v != null; }).concat([Infinity]));
      var poorAll = r.money < cheapest;   // 連最便宜的一張都買不起
      var label = k < 1 ? (poorAll ? esc(ui('noMoney')) : esc(ui('bargainHint'))) : can ? esc(fill(ui('bargainBuy'), { n: mt(price) })) : poorHTML(price, canRaise(r, price));
      foot = '<button type="button" class="lb-btn pri big wide" data-a="bbuy"' + (can ? '' : ' disabled') + ' data-total="' + price + '">' + label + '</button>';
    }
    return headHTML(title, extra) +
      '<div class="ec-grid' + (ids.length > 6 ? ' ec-g4' : '') + '">' + tiles + '</div>' +   // 收音機多一張（7 張）：改四欄兩排（375×548 三欄三排會太擠；店主 11-15 裁定）
      '<p class="ec-line">' + (fc ? esc(fc.artist + '《' + fc.album + '》') : '&nbsp;') + '</p>' +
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
            '<span class="ec-tx"><b>' + esc(x.name) + (sub.major === id ? '<span class="v7mj">' + esc(v7txt('majorSwap')) + '</span>' : '') + '</b><small>' + esc(x.desc) + '</small></span><span class="ec-sv">+' + esc(money(E().sellValue(C(), id))) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="ec-foot two"><button type="button" class="lb-btn" data-a="back">' + esc(ui('close')) + '</button>' +
        '<button type="button" class="lb-btn pri col ec-sellb" data-a="sell"' + (sellReady() ? '' : ' disabled') + '><span>' + esc(ui('relicSell')) + '</span>' + tgtHTML(sub) + '</button></div>';
    }
    return '';
  }
  // v8 委託：買到目標的確認（askGot）／換籤面板（askSwap）。委託不在 got 了（別的地方決定過）＝回到箱子
  function askHTML(sub) {
    var r = liveRun(), A = askOf(r);
    if (!r || !A || A.state !== 'got') { S.sub = null; return binHTML(); }
    var c = card(A.id) || {}, L = A.lines || {};
    if (sub.kind === 'askGot') {
      return headHTML(S.label) +
        '<div class="ec-ask"><span class="ec-tcv">' + coverImg(c) + '</span><div class="ec-askm"><div class="ec-ar">' + esc(c.artist || '') + '</div><div class="ec-al">' + esc(c.album || '') + '</div>' +
          '<p class="ec-askq">' + esc(L.got) + '</p></div></div>' +
        '<div class="ec-foot two"><button type="button" class="lb-btn" data-a="askKeep">' + esc(L.keep) + '</button>' +
          '<button type="button" class="lb-btn pri" data-a="askGive">' + esc(L.give) + '</button></div>';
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
        ' aria-label="' + esc(k.artist + '《' + k.album + '》' + (tg ? '・' + v8TagName(tg) : '') + favAria(id)) + '">' +
        '<span class="ec-tcv">' + coverImg(k) + (on ? '<span class="ec-chk" aria-hidden="true">✓</span>' : '') + luTagHTML(id) + v8TagHTML(r, id) + favHTML(id) + '</span>' + luStarsHTML(k, { col: true }) + '</button>';
    }).join('');
    var ask = pick ? '<p class="ec-line ec-cl ec-askl"><span class="tx">' + esc(fill(v8u('askSwap'), { from: v8TagName(v8Tag(r, pick)), tag: A.tagZh })) + '</span></p>' +
      '<div class="ec-foot two"><button type="button" class="lb-btn" data-a="ano">' + esc(ui('sellNo')) + '</button>' +
      '<button type="button" class="lb-btn pri" data-a="ago">' + esc(fill(v8u('askSwapGo'), { tag: A.tagZh })) + '</button></div>' : '';
    return headHTML(L.pick) + '<p class="ec-msg ec-cnote ok ec-askt"><b>' + esc(A.name) + '</b>' + esc(L.thanks) + '</p>' +
      '<div class="ec-grid ec-g4">' + tiles + '</div>' + ask;
  }
  // 櫃檯「賣給老闆」分頁（第 A 波 5）：包包每一張（engine.sellQuote）；點一張＝選，底下那條問一次才賣（engine.choose sell）
  //   排法：能換錢的 → 櫃裡帶來的 → 老闆送的（同一類照包包順序）；包包剩 5 張（bagMin）全停用、說明變紅
  function counterSellHTML() {
    var r = liveRun();
    if (!r) return headHTML(S.label);
    var atMin = r.bag.length <= handMin();
    if (S.spick && r.bag.indexOf(S.spick) < 0) S.spick = null;
    var rank = function (id) { return isGift(r, id) ? 2 : isSeed(r, id) ? 1 : 0; };
    var order = r.bag.map(function (id, i) { return { id: id, i: i, k: rank(id) }; }).sort(function (a, b) { return a.k - b.k || a.i - b.i; }).map(function (x) { return x.id; });
    var tiles = order.map(function (id) {
      var c = card(id); if (!c) return '';
      var q = quote(r, id), gift = isGift(r, id), seed = !gift && isSeed(r, id), back = !!(q.ok && q.reclaim) || gift || seed, on = S.spick === id;
      var fd = !back && foundOf(r, id, q);                 // 撿來的（第 C 波：戰利品列、寶箱收的）一律 $400，格子多一行小籤「撿來的」
      var lab = back ? '<span class="ec-sv ' + (gift ? 'ec-gift' : 'ec-seed') + '">' + esc(ui('reclaimTag')) + '</span>' :
        '<span class="ec-sv' + (fd ? ' ec-found' : '') + '">+' + esc(money(q.ok ? q.earn : E().sellValue(C(), c))) + (fd ? '<small>' + esc(wcUi('foundTag')) + '</small>' : '') + '</span>';
      var tag = gift ? ui('giftTag') : seed ? ui('seedTag') : fd ? wcUi('foundTag') : '';
      return '<button type="button" class="ec-tile ec-spick ec-cs' + (on ? ' sel' : '') + (gift ? ' gift' : '') + (seed ? ' seed' : '') + '" data-a="cpick" data-cid="' + esc(id) + '" aria-pressed="' + on + '"' + (q.ok ? '' : ' disabled') +
        (back ? ' data-back="1"' : '') + ' aria-label="' + esc(c.artist + '《' + c.album + '》' + (v8Tag(r, id) ? '・' + v8TagName(v8Tag(r, id)) : '') + favAria(id) + (tag ? '（' + tag + '）' : '') + '：' + (back ? ui('reclaimTag') : '+' + money(q.ok ? q.earn : 0))) + '">' +
        '<span class="ec-tcv">' + coverImg(c) + (on ? '<span class="ec-chk" aria-hidden="true">✓</span>' : '') + luTagHTML(id) + v8TagHTML(r, id) + favHTML(id) + '</span>' + lab + luStarsHTML(c, { col: true }) + earHTML(id) + '</button>';
    }).join('');
    var pc = S.spick ? card(S.spick) : null, pq = pc ? quote(r, pc.id) : null, pback = !!(pq && pq.ok && pq.reclaim);
    // 選了一張：底下那條問一次，旁邊「唱片資訊」（賣之前看得到是哪張、試聽；格子長按也開，審查 A-8）
    var line = pc ? '<span class="tx">' + esc(fill(ui(pback ? 'reclaimAsk' : 'sellAsk'), { album: pc.album })) + '</span>' +
      '<button type="button" class="ec-inf" data-a="info" data-cid="' + esc(pc.id) + '">' + esc(ui('sellInfo') || ui('infoAria')) + '</button>' : '&nbsp;';
    var go = pc && pq && pq.ok ? (pback ? esc(ui('reclaimGo')) : pq.found && wcUi('foundSell') ? esc(fill(wcUi('foundSell'), { n: mt(pq.earn) })) : esc(fill(ui('sellGo'), { n: mt(pq.earn) }))) : esc(ui('sellTitle'));
    return headHTML(S.label) + '<p class="ec-msg ec-cnote' + (atMin ? '' : ' ok') + '">' + esc(atMin ? fill(ui('bagSellMin'), { n: handMin() }) : ui('sellNote')) + '</p>' +
      '<div class="ec-grid ec-g4">' + tiles + '</div>' +
      '<p class="ec-line ec-cl">' + line + '</p>' +
      '<div class="ec-foot two"><button type="button" class="lb-btn" data-a="cno"' + (pc ? '' : ' disabled') + '>' + esc(ui('sellNo')) + '</button>' +
      '<button type="button" class="lb-btn pri ec-sellb' + (pq && pq.ok && pq.found && !pback ? ' ec-fgo' : '') + '" data-a="cgo"' + (pc && pq && pq.ok ? '' : ' disabled') + '>' + go + '</button></div>';
  }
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
    var g0 = (csOn() || swapOn()) && el.classList.contains('ec-csell') ? el.querySelector('.ec-grid') : null, keep = g0 ? g0.scrollTop : 0;
    var html = S.sub ? sellHTML() : S.kind === 'bin' ? binHTML() : csOn() ? counterSellHTML() : S.kind === 'relic' ? relicHTML() : gridHTML();
    el.innerHTML = html;
    el.classList.toggle('ec-sub', !!S.sub);
    el.classList.toggle('ec-csell', csOn() || swapOn());   // v8 委託換籤面板＝跟賣給老闆那頁同一個樣子
    fit();
    if (keep > 0) { var g1 = el.querySelector('.ec-grid'); if (g1) g1.scrollTop = keep; }
    if (S.focusH != null) refocus();   // 高度變了（賣回子面板變高、先賣一件變矮）就重新對焦：箱子不被蓋到、也不露出後面的來客
  }
  function fit() {
    var el = S.el; if (!el) return;
    var a = app(), maxH = Math.floor(a.clientHeight * 0.5), w = el.clientWidth || a.clientWidth;
    var short = a.clientHeight < 600;
    var flip = el.querySelector('.ec-flip'), grid = el.querySelector('.ec-grid');
    el.style.maxHeight = maxH + 'px';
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
      var cols = grid.classList.contains('ec-g4') ? 4 : 3, gap = 6;
      var side = cols === 3 ? 30 : 0;   // 三欄：封面右邊放三軸星數
      var t = Math.floor(Math.min((w - 24 - gap * (cols - 1)) / cols - side, cols === 3 ? 104 : 88));
      el.style.setProperty('--ec-tile', t + 'px');
      var t0 = t;
      while (over() && t > 36) { t -= 4; el.style.setProperty('--ec-tile', t + 'px'); }
      // 賣給老闆列整個包包（不限張數，店主 11-16）：縮到 36 px 還放不下（包包長了）→ 封面放回 56 px（看得出是哪張），格子那一區自己捲（標題、說明、鈕不動）；
      //   包包不長（放得下）照舊縮到放得下、不捲
      if ((csOn() || swapOn()) && over()) { t = Math.min(t0, 56); el.style.setProperty('--ec-tile', t + 'px'); el.classList.add('ec-scroll'); }
      // 封面太窄（375×548 四欄 47 px）：電台籤（約 39 px）會碰到右上的選取勾（18 px）→ 只留色點、不寫字（讀屏字在格子的 aria-label）
      grid.classList.toggle('ec-narrow', t < 64);
    }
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
    e.stopPropagation();
    var b = e.target.closest && e.target.closest('[data-a]'); if (!b || b.disabled || !S.el || !S.el.contains(b)) return;
    var a = b.getAttribute('data-a');
    // 剛買完：抽屜換成下一張、「買」鈕在同一個位置——連點的第二下不算（RT-2：雙擊買到兩張）
    if (S.lockUntil && Date.now() < S.lockUntil && /^(buy|bbuy|rbuy|rswap|sell|spick|tog|take|cpick|cgo|blind|askGive|askKeep|apick|ago)$/.test(a)) return;
    if (a === 'close') { close(); return; }
    if (a === 'info') { info(card(b.getAttribute('data-cid'))); return; }
    if (a === 'prev') { flip(-1); return; }
    if (a === 'next') { flip(1); return; }
    if (a === 'go') { var i = +b.getAttribute('data-i'); if (i >= 0 && i !== S.idx) { var d = i < S.idx ? -1 : 1, i0 = S.idx, ids1 = binIds(); S.idx = i; sfx('tick'); render(); slideIn(ids1, i0, d); } return; }
    if (a === 'tog') { toggle(b.getAttribute('data-cid')); return; }
    if (a === 'take') { takeThree(); return; }
    if (a === 'buy') { buyCard(b.getAttribute('data-cid')); return; }
    if (a === 'bbuy') { buyBargain(); return; }
    if (a === 'rbuy') { buyRelic(b.getAttribute('data-r')); return; }
    if (a === 'rswap') { swapRelics(); return; }
    if (a === 'spick') { sellPick(b.getAttribute('data-r')); return; }
    if (a === 'tab') { var t2 = b.getAttribute('data-t'); if (t2 !== S.tab) { S.tab = t2; S.spick = null; sfx('tick'); render(); if (t2 === 'sell') sellOpened(); } return; }
    if (a === 'cpick') { var cid = b.getAttribute('data-cid'); S.spick = S.spick === cid ? null : cid; sfx(S.spick ? 'select' : 'tick'); render(); return; }
    if (a === 'cno') { S.spick = null; sfx('tick'); render(); return; }
    if (a === 'cgo') { sellToOwner(S.spick); return; }
    if (a === 'back') { S.sub = null; sfx('tick'); render(); return; }
    if (a === 'sell') { var sub = S.sub; if (sub && sellReady()) sub.done(sub.picks.slice()); return; }
    if (a === 'blind') { buyBlind(+b.getAttribute('data-w') || 0); return; }   // v8.2 S2：data-w＝哪一包
    if (a === 'askKeep') { askKeep(); return; }
    if (a === 'askGive') { var A0 = askOf(liveRun()); if (A0 && A0.state === 'got' && (A0.swap || []).length) { S.sub = { kind: 'askSwap', pick: null }; sfx('tick'); render(); } else askGive(null); return; }
    if (a === 'apick') { var aid = b.getAttribute('data-cid'); if (v8Tag(liveRun(), aid)) { S.sub.pick = S.sub.pick === aid ? null : aid; sfx(S.sub.pick ? 'select' : 'tick'); render(); } else askGive(aid); return; }
    if (a === 'ano') { if (S.sub) S.sub.pick = null; sfx('tick'); render(); return; }
    if (a === 'ago') { if (S.sub && S.sub.pick) askGive(S.sub.pick); return; }
  }
  // 大封面左右滑＝翻；格子長按＝唱片資訊
  function onDown(e) {
    S.swiped = false; S.lpFired = false; clearTimeout(S.lpOpenT);
    if (S.lpTile) { S.lpTile.classList.remove('ec-lp'); S.lpTile = null; }
    var t = e.target.closest && e.target.closest('.ec-cv, .ec-tile');
    if (!t) { S.drag = null; return; }
    S.drag = { x: e.clientX, y: e.clientY, el: t, id: e.pointerId, long: false };
    clearTimeout(S.lpT);
    if (t.classList.contains('ec-tile') && /^(tog|cpick)$/.test(t.getAttribute('data-a') || '')) {   // 特價箱挑牌、櫃檯賣給老闆的格子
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
    else { S.sel.shift(); S.sel.push(id); }   // 已經三張：換掉最早挑的那張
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
    if (gains.length) parts.push(fill(ui('bought'), { album: gains.join('》《'), n: mt(spend) }));
    toast(parts.join('・'));
  }
  function takeThree() {
    if (S.sel.length !== pickN()) { nudge(); return; }
    var ids = S.sel.slice(), res = choose({ type: 'bargainPick', ids: ids });
    if (!res) { render(); return; }
    sfx('select');
    S.result = ids; close();
  }
  function buyCard(id) {
    var r = liveRun(); if (!r) return;
    var c = card(id), price = E().priceOf(C(), c);
    if (price != null && r.money < price) { toast(ui('goCounter')); return; }   // 錢不夠（鈕本來就停用）：買的時候不能順手賣，去櫃檯（第 A 波 5）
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
      toast(fill(ui('reclaimed'), { album: c.album || '' }));
      var st = ST(), L = C().shopLines || {}, t = f.reclaim === 'seed' ? L.reclaimSeed : L.reclaimGift;
      if (t && st && st.say) st.say('o', t, { tone: 'owner', ms: 2400 });
    } else toast(fill(ui('sold'), { album: c.album || '', n: mt(f.earn || 0) }));
    render();
  }
  function bargainTotal(ids) { return ids.reduce(function (s, id) { var p = bargainPrice(id); return s + (p == null ? 0 : p); }, 0); }
  function buyBargain() {
    var r = liveRun(); if (!r || !S.sel.length) return;
    done(choose({ type: 'buyBargain', ids: S.sel.slice() }));   // 包包不限張數（店主 11-16）：不用先賣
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
      S.lockUntil = Date.now() + LOCK_MS; sfx('readHit'); S.sub = { kind: 'askGot' }; render(); return;
    }
    if (res) {
      S.lockUntil = Date.now() + LOCK_MS;
      if (S.el) { var el0 = S.el; el0.classList.add('ec-lock'); setTimeout(function () { el0.classList.remove('ec-lock'); }, LOCK_MS); }
      sfx('readHit'); effectsToast(res);
      S.sel = []; S.focusId = null;
      if (S.kind === 'bargain') { var r = liveRun(); if (r && !(r.shop.bargain || []).length) { render(); setTimeout(function () { if (S.kind === 'bargain') { close(); var st = ST(); if (st && st.say) st.say('o', ui('bargainEmpty'), { tone: 'owner', ms: 2200 }); } }, 600); return; } }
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
    render();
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
    if (t) { var ti = v8Info(t.k);   // v8.2 S4：換好的吐司帶那種籤的效果句（跟整新同一種寫法；字＝engine v8TagInfo）
      toast(fill(v8u('askDone'), { album: (card(t.tagCard) || {}).album || '', tag: v8TagName(t.k), fx: ti && ti.fx ? ti.fx : '' }).replace(/：。$/, '。'), 'long v8got'); }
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
      sub: S.sub ? { kind: S.sub.kind, why: S.sub.why || 'full', need: S.sub.need, picks: (S.sub.picks || []).slice(), pick: S.sub.pick || null } : null, unw: !!S.unw, height: S.el ? S.el.offsetHeight : 0, focusH: S.focusH,
      scroll: !!(S.el && S.el.classList.contains('ec-scroll')), tab: S.kind === 'relic' ? S.tab : null, spick: S.spick || null };
  }

  // 新卡封面晚到（dip:media）：抽屜開著就重畫
  D.addEventListener('dip:media', function () { if (S.open && S.el) try { render(); } catch (e) { console.error(e); } });

  W.DipLabEcon = {
    configure: function (o) { CFG = Object.assign({}, o || {}); return W.DipLabEcon; },
    openBin: openBin, openBargain: openBargain, bargainPick: bargainPick, openRelicShop: openRelicShop, openCounterSell: openCounterSell, openAsk: openAsk,
    moneyHTML: function (n) { return CFG && CFG.content ? moneyHTML(n) : '<span class="ec-money">$' + esc(mt(n == null ? 0 : n)) + '</span>'; },
    isOpen: function () { return !!(S.open || S.walking); },
    close: close,
    debug: debug
  };
})();

/* stage.js：DipLabStage，game-lab 的常駐舞台（SPEC-v2 §2、§5.3；v4＝SPEC-v4 §2.3，version '4.0'）。包住 DipShop（shop.js），給 ui.js／duel.js／tutorial.js 用。
 * v3.1：本店換成斜俯視 3/4 的店（路線 P2，shops/dip.json projection:'oblique34'）；API 不變。唱盤區的幾何（轉盤中心、相撞點、落點、弧高）都從 layout.duel 讀，
 *       手的位置問 shop.handAt（DipLabChars 有錨點就用錨點）。小人：window.DipLabChars 有就用，沒有就用原本的 16×16 小人 ×3。
 *
 *   DipLabStage.mount(hostEl, { shop:'dip', cards, coverBase:'./', sprites: labSpr(), spritePal: PIX_PAL, player: avatar|fn, onAction(action, hot) })
 *     → Promise<Stage>        // 整個 session 只 mount 一次；換畫面只換鏡頭（camera）與下方面板
 *
 *   Stage.load(shopId) → Promise              換一家店（台北地圖預告）；同一個 host
 *   Stage.camera(name, { ms, screen, panelMin, growPanel }) → Promise ; Stage.camCssH(name, o) → 這個鏡頭現在的舞台 CSS 高（strip 的 grow：高螢幕往上長）
 *   Stage.floorExt(px) → 店景下面接著畫幾 CSS px 木地板（V03；鏡頭看到店的最下面時才畫；回畫出來的）
 *       整數場景像素插值；同步設定 host 高度；ms 0＝直接切；strip 在可視高 <600 自動換 stripS；
 *       full／reward 有矮螢幕規則（從牆頂往下裁到 minH，再不夠才降倍率）；prefers-reduced-motion＝150 ms 淡入淡出
 *   Stage.put(id, spot | [x,y,outside], sprite?) ; walk(id, spots[], speed?) → Promise ; hide(id,on) ; sil(id,on) ; sprite(id,spr)
 *   Stage.say(id, text, { tone:'owner'|null, ms = 2600 })   ms 0＝不自動收；text 空＝收掉
 *   Stage.tapSay = fn(id, text, o) → true＝這一句不計時、等玩家點才收（.ds-say.wait；12-10 店主試玩回饋六；ui.js 給：真玩家＝true，自動遊玩與 ?fast=1＝false）
 *   Stage.pose(id, 'atk'|'hurt'|'ko'|'warn'|'dig'|'busy'|'sit'|null, ms?)
 *   Stage.emote(id, 'anger'|'record'|'note'|'excl'|'sweat'|'tea'|null, ms?)   頭上像素小圖示（不用 emoji）
 *   Stage.door('open'|'swing'|'close') ; Stage.play(on) ; Stage.setNow(cardId|null) ; nowKey()（第 I 波：櫃檯唱盤封面＝正在放的那張） ; Stage.flash(color='#fff', ms=160)（只閃舞台；減少動態不閃） ; Stage.dim(k)
 *   Stage.tag(id, text, 'e'|'p', 'L'|'R') ; Stage.untag(id?) ; Stage.float(id, text|{text,sub}, cls?)
 *   Stage.anchor(id) → HTMLElement (#anc-<id>) ; Stage.hotRect(hotId) → DOMRect
 *   Stage.highlight([{ ids:[hotId…], label }]) ; highlight([]) 清掉
 *   Stage.isle(src|null) ; isleState()   第 I 波 I-3a 市集：島台小道具（攤位圖示、去過的變暗、翻籤；src 每格讀一次，見 isleTick）
 *   Stage.blind(src|null) ; blindState()   v8 盲選：新進那箱上的牛皮紙小包（src 每格讀一次 → {bin, n}｜null，n＝幾包；畫在 shop-props.js blindPack，見 blindTick）
 *   Stage.plant(src|null) ; plantState()   v9 盆栽養成：櫃檯下方那一小盆現在的樣子（src 每格讀一次 → 物件｜null；畫在 shop-props.js 盆栽那一段，見 plantTick）
 *   Stage.hotspots() ; Stage.tap(hotId) ; Stage.hitAt(clientX, clientY) → 熱點｜null ; Stage.reveal(ms) ; Stage.interact(mode) ; Stage.allow(fn|patterns|null)
 *   Stage.legacy(name) → spot ; Stage.destroy()
 *   Stage.duelIn({ foe, ms }) / duelOut({ screen }) → Promise   進出對決的走位＋鏡頭（選用的便利函式；shop.route 回 [] 時用直線距離估路長）
 *   v4（SPEC-v4 §2.3）：
 *   Stage.finish(id) ; finishAll()        正在走的那段直接放到終點（⏩／點一下快轉）；finishAll＝p、o、f、q1、q2
 *   Stage.faceTo(id, other) ; floorRecord(at | null, { attr, card })   面向對方；地上一張平躺的唱片（收尾 E4）
 *   Stage.bins() → [{ key, hotId:'bin:'+key, label, stand, propId }] ; focus(hotId, { panelMin, ms }) → Promise ; unfocus(ms)
 *   唱盤區（v4：一台置中，老闆在台後當裁判，他左你右）：
 *   Stage.clash({ kind, blocked, by, toE, toP, speed, reduced, nameE, p:{attr,star,card,ace}, e:{attr,star,card,ace}, onHit(side), onLand(side,card) })
 *       → Promise（1460 ms÷速度；減少動態 560 ms÷速度）。v3 呼叫（沒有 star／blocked／by）照演：星數退回卡片那軸、by 從屬性推
 *   Stage.clearClash(ms=150) ; hold(side 'e'|'f'|'p'|'o', {sleeve:id, back?}|'ace'|null) ; deck({rec:{attr,card,kind}, state, by}|null)（舊 deck(side, d) 照收）
 *   Stage.badge(side, {attr, star, ace}|null, ms?) ; badgeRect(side) → DOMRect|null   頭頂屬性方塊（.ds-badge；方塊在時那人的名牌暫時收起）
 *   Stage.flag('e'|'p'|null, ms) ; burst(x,y,size,color,ms) ; flatDisc(at, attr, o)
 *   Stage.pause(on) ; speed(k) ; seek(t|null) ; clashState() → { items, deck, held, badges, paused, speed, fast }
 *   Stage.freeze(on)：店景迴圈整個停／恢復（v5 第六項第三期：聆聽室的控制台全螢幕星圖開著時）；Stage.load(layout 物件) 也收（你家：ui.js 塞好唱片架再載）
 *   舊 Stage 相容：anger notes busy dig show foe setSprite actor cls stamp clearStamps unmount
 *   活店（SPEC-H §11.3，棒 1；導演 crowd.js 用）：
 *   Stage.addHot({ id, follow, rel, action, label, pri, noSparkle, minY, noLabel }) ; removeHot(id)   執行期跟著人走的熱點（hotspots() 列得到；Stage.load 換店後回到有 crowd 的店會自動補回）
 *   Stage.say(id, text, { chat:true, who, more, quote, src, ms, onTap, onClose })   聊天泡泡（shop.js 的 chat 模式）；say(id, null) 收
 *   Stage.pose(id, 'talk') ; back(id, on) ; hold(id, {sleeve}|null)＝任何人（e/f/p/o 以外＝隨手拿著 carry）
 *   Stage.camRect(name, o?) → {x,y,w,h}（這支螢幕這個鏡頭看得到的美術座標框；strip 高螢幕會往上長）
 *   Stage.route(from, to|keys) → [[x,y]…]（含起點；shop.js route 逐段接起來，跟 walk 走的同一條）
 *   Stage.crowdStops() → [{ id, x, y, side, pose, kind, back, short, guestClear, hotPri, bin, at }] ; crowdVia() ; crowdGuest() → {in, out} ; crowdConf()
 *   mount 選項 onTapAny(x, y, hit)（或之後設 stage.onTapAny）：舞台任何一下點擊先通知，那一下照常生效
 *   stage.onTapFirst(x, y, hit)：比上面那個更早問；回 true＝這一下用掉了（對白等你點的時候，點店裡哪裡都算往下）
 *
 * 規則：整支包在 IIFE；只掛 window.DipLabStage；讀 dip-character.js 的 avatarRows／PIX_PAL，不宣告同名全域；不碰 localStorage。
 */
(function () {
  'use strict';
  var W = window, D = document;
  var QS = {};
  try { new URLSearchParams(location.search).forEach(function (v, k) { QS[k] = v; }); } catch (_) {}

  // 舊 POS 名稱 → 新 spot（SPEC-v2 §5.2）。ui.js 的字串不必改。
  var ALIAS = {
    'p.door': 'door', 'p.browse': 'browse', 'p.pay': 'pay', 'p.leaving': 'leave', 'p.atdoor': 'atdoor', 'p.duel': 'duelP', 'p.map': 'map',
    'o.counter': 'counter', 'o.aisle': 'aisle', 'o.frontleft': 'frontleft', 'o.dig1': 'dig1', 'o.dig2': 'dig2', 'o.dig3': 'dig3', 'o.between': 'between',
    'f.out': 'out', 'f.door': 'door', 'f.in': 'in', 'f.duel': 'duelE', 'f.near': 'near', 'f.visit': 'visit',
    'q.q1': 'q1', 'q.q2': 'q2'
  };
  // 矮螢幕規則：面板最少要留多高（SPEC-v2 §2）
  var PANEL_MIN = { title: 130, scene: 164, map: 200, reward: 260, node: 260, end: 260, taipei: 92, home: 120 };
  var CAM_PANEL = { full: 150, scene: 150, map: 200, reward: 260 };
  // 每個畫面舞台上哪些東西可以點（SPEC-v2 §5.4；v4 §2.3.8：scene／duel／reward 也能點箱子，ui.js 決定開抽屜還是老闆說「打完再翻。」）
  var INTERACT = {
    all: null,
    title: null, map: null,
    scene: ['rack:*', 'now', 'bin:*'],
    duel: ['rack:*', 'now', 'owner', 'bin:*'],
    reward: ['bin:*'],
    node: [], none: [],
    taipei: ['pin-*'],
    home: ['rack:*', 'door', 'shelf', 'deck', 'console']   // 你家（v5 第六項第三期）：牆上唱片（唱片資訊）、門、唱片架、唱盤、控制台
  };
  var layoutCache = {};

  function visH() {
    var h = W.innerHeight || 664, v = W.visualViewport;
    if (v && v.height) h = Math.min(h, v.height);
    return h - (W.__dipSapp | 0);   // 主畫面 App：上面讓給 iOS 的那一截（ui.js SAPP）
  }
  function reduced() { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } }
  function layoutURL(id, base) { return (base || 'shops/') + encodeURIComponent(id) + '.json'; }
  function loadLayout(id, base) {
    if (id && typeof id === 'object') return Promise.resolve(id);
    var key = (base || '') + '|' + id;
    if (!layoutCache[key]) {
      layoutCache[key] = fetch(layoutURL(id, base), { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('layout ' + id + ' ' + r.status);
        return r.json();
      }).catch(function (e) { delete layoutCache[key]; throw e; });
    }
    // 每次給一份新的（舞台會在 layout 上記狀態，例如地圖圖釘）
    return layoutCache[key].then(function (L) { return JSON.parse(JSON.stringify(L)); });
  }
  // v212 高螢幕（iPhone 主畫面 App、大手機）整間店拉長（店主 2027-01-02「下方空出來一排怎辦」）：以前多的高全接成唱盤台下面一塊空地板。
  //   L.stretch＝{ c, d }：地板前緣在 c 以下＝沙發區那一排、d 以下＝唱盤台那一排；多出 e 格 → 沙發區往下 44%、唱盤台往下 82%，剩下的留在最底。
  //   座標全部照這一份移（道具、站位、路點、擋路的、燈、鏡頭）；e＝0＝原樣。一般瀏覽器的高度不夠，一格都不動
  function stretchLayout(L, e) {
    var K = L && L.stretch; e = Math.floor(e || 0); if (!K || !(e > 0)) return L;
    var sc = Math.round(e * 0.44), sd = Math.round(e * 0.82), by = function (y) { return y >= K.d ? sd : y >= K.c ? sc : 0; };
    var pt = function (a) { if (Array.isArray(a) && typeof a[1] === 'number') a[1] += by(a[1]); };
    var H = L.size[1];
    Object.keys(L.spots || {}).forEach(function (k) { pt(L.spots[k]); });
    (L.nav || []).forEach(pt); (L.obstacles || []).forEach(pt); ((L.light || {}).pools || []).forEach(pt); if (L.duel) pt(L.duel.deck);
    (L.props || []).forEach(function (o) {
      var s = typeof o.y === 'number' && o.type !== 'bang' ? by(o.y) : 0; if (!s) return;
      ['y', 'top', 'base', 'ty'].forEach(function (k) { if (typeof o[k] === 'number') o[k] += s; });
      if (o.hot && Array.isArray(o.hot.rect)) o.hot.rect[1] += s;
      if (o.bin && Array.isArray(o.bin.stand)) o.bin.stand[1] += s;
    });
    (L.hotspots || []).forEach(function (h) { if (Array.isArray(h.rect)) h.rect[1] += by(h.rect[1]); });
    Object.keys(L.cameras || {}).forEach(function (k) {
      var c = L.cameras[k], b = c.y + c.h;
      if (b >= H) { if (c.y > 0) c.y += e; else c.h += e; } else if (b >= K.d) c.y += sd;   // 看到店底的跟著加高（或往下移）；唱盤台那幾顆跟著唱盤台；只看上半間的不動
    });
    L.size[1] = H + e; L.lift = { e: e, c: sc, d: sd };
    return L;
  }
  function matcher(pats) {
    if (pats == null) return null;
    if (typeof pats === 'function') return pats;
    var res = [].concat(pats).map(function (p) { return new RegExp('^' + String(p).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'); });
    return function (h) { for (var i = 0; i < res.length; i++) if (res[i].test(h.id)) return true; return false; };
  }

  // 矮螢幕規則（純函式，test/shop.test.mjs 直接測）：c＝layout 的鏡頭 {y,h,minH,anchor}；o＝{ dpr, dev（依寬度的最大裝置像素倍率）, avail（舞台可用 CSS 高）}
  // 放得下→原樣；放不下→照 anchor 從牆頂往下裁（留腳）到 minH；再不夠才把倍率降一級（×3→×2.667→…→×2）。回 {y,h,dev|null}
  function fitCamera(c, o) {
    // grow＝{ panel }（對決橫條 strip）：高螢幕上盤面只要 panel 那麼高，多出來的高度讓橫條往上長（多看到店裡），不在盤面下面留空帶
    //   o.growAvail＝可視高 − 頂欄 − grow.panel（CSS px）；放不下原本的 h 就照原樣
    if (c.grow && o.growAvail > 0) {
      var pr = (o.dev || Math.round(3 * (o.dpr || 1))) / (o.dpr || 1), gr = Math.floor(o.growAvail / pr + 1e-6), bot = c.y + c.h;
      if (gr > c.h) { var gh = Math.min(gr, bot, c.grow.maxH || bot); return { y: bot - gh, h: gh, dev: null }; }
    }
    if (c.minH == null || !(o.avail > 0)) return { y: c.y, h: c.h, dev: null };
    var dpr = o.dpr || 1, dev0 = o.dev || Math.round(3 * dpr), minDev = Math.max(1, Math.floor(2 * dpr + 1e-6));
    if (o.fine) {   // 細格子世界（倍率非整數）：先裁到 minH，再不夠才把倍率每次降 8%，最多降到 70%
      var full = Math.floor(o.avail / (dev0 / dpr) + 1e-6);
      if (full >= c.h) return { y: c.y, h: c.h, dev: null };
      var cropF = function (rows, dev) { rows = Math.max(1, Math.min(c.h, rows)); var y = c.anchor === 'top' ? c.y : c.anchor === 'center' ? c.y + Math.floor((c.h - rows) / 2) : c.y + c.h - rows; return { y: y, h: rows, dev: dev }; };
      if (full >= c.minH) return cropF(full, null);
      var lo = c.minF || 0.7;   // v167 minF＝這顆鏡頭最多縮到幾成（領獎：店景不能被結算頁擠得太小）
      for (var f = 0.92; f >= lo - 0.01; f -= 0.08) { var dv = dev0 * f, rw = Math.floor(o.avail / (dv / dpr) + 1e-6); if (rw >= c.minH) return cropF(rw, dv); }
      return cropF(c.minH, dev0 * lo);
    }
    function crop(rows, dev) {
      rows = Math.max(1, Math.min(c.h, rows));
      var y = c.anchor === 'top' ? c.y : c.anchor === 'center' ? c.y + Math.floor((c.h - rows) / 2) : c.y + c.h - rows;
      return { y: y, h: rows, dev: dev };
    }
    for (var d = dev0; d >= minDev; d--) {
      var rows = Math.floor(o.avail / (d / dpr) + 1e-6), dv = d === dev0 ? null : d;
      if (rows >= c.h) return { y: c.y, h: c.h, dev: dv };
      if (rows >= c.minH) return crop(rows, dv);
    }
    return crop(c.minH, minDev < dev0 ? minDev : null);
  }
  // 對決鏡頭：可視高 <600 換 stripS（兩個對決者全身都在）
  function pickCamera(name, cams, vh) { return (name === 'strip' && cams && cams.stripS && vh < 600) ? 'stripS' : name; }

  function mount(host, opts) {
    opts = Object.assign({}, opts || {});
    if (!W.DipShop) return Promise.reject(new Error('DipShop not loaded'));
    var shopId = opts.shop || 'dip';
    if (QS.debug === '1' && QS.shop && !opts.layout) shopId = QS.shop;   // ?debug=1&shop=basement
    return loadLayout(opts.layout || shopId, opts.layoutBase).then(function (L) { return makeStage(host, L, opts); });
  }

  function makeStage(host, L0, opts) {
    var shop = null, L = L0, camName = 'full', interactMode = 'all', destroyed = false, stamps = [];
    var timers = [];
    function T(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
    function speed() { var k = typeof opts.speed === 'function' ? opts.speed() : (opts.speed || 1); return k > 0 ? k : 1; }
    function sfx(n, o) {   // o 照傳下去（chime 的 {attr}）
      if (opts.sfx === false) return;
      if (typeof opts.sfx === 'function') { try { opts.sfx(n, o); } catch (e) { console.error(e); } return; }
      var f = W.DipLabFx; if (f && typeof f.sfx === 'function') try { f.sfx(n, o); } catch (e) { console.error(e); }
    }
    // 你的表情（v160；對決裡被剋中皺眉、贏了瞇眼笑）：只換眉眼，不加嘴巴（店主 2026-12-27「笑臉不好看 風格差太多」）；過了 ms 就換回來；ms 0＝留到下一次換
    var MOOD = { bad: { eyes: 'dot', brow: 'angry' }, good: { eyes: 'line', brow: 'none', marks: 'blush' }, sad: { eyes: 'dot', brow: 'worry' } }, mood = null, moodT = 0;
    function moodOf(av) {
      var m = MOOD[mood], CH = W.DipLabChars; if (!m || !CH || !CH.normalize) return av;
      try {
        var a = Object.assign({}, 'head' in av || 'shirt' in av ? CH.fromDipChar(av) : av, m);
        if (mood !== 'good' && a.glasses && a.glasses !== 'none') a.marks = 'sweat';   // 戴眼鏡遮住眉眼：改冒一滴汗
        return CH.normalize(a);
      } catch (_) { return av; }
    }
    function moodLook() { try { if (shop && shop.has && shop.has('p')) shop.sprite('p', 'player'); } catch (e) { console.error(e); } }
    function avatarRowsOf(av) { return (typeof W.avatarRows === 'function') ? W.avatarRows(av) : null; }
    function resolveSprite(spr) {
      if (spr === 'player') {
        var pl = typeof opts.player === 'function' ? opts.player() : opts.player;
        if (Array.isArray(pl)) return pl;
        if (pl && typeof pl === 'object') return avatarRowsOf(pl);
        return avatarRowsOf({ head: 'neat' });
      }
      if (spr && typeof spr === 'object' && !Array.isArray(spr)) return avatarRowsOf(spr);
      return null;
    }
    function spotName(id, key) {
      if (key == null) return null;
      if (Array.isArray(key) || typeof key === 'object') return key;
      var sp = L.spots || {};
      if (sp[key]) return key;
      var g = String(id || '').charAt(0), a = ALIAS[g + '.' + key] || ALIAS[key];
      if (a && sp[a]) return a;
      return null;
    }
    function hotId(id) {
      if (typeof id !== 'string') return id;
      if (id.indexOf('rec:') === 0) return 'rack:' + id.slice(4);
      if (id.indexOf('wall-record:') === 0) { var cid = id.slice(12); return shop && shop.hotspots().some(function (h) { return h.id === 'now' && h.action === id; }) && !shop.hotspots().some(function (h) { return h.id === 'rack:' + cid; }) ? 'now' : 'rack:' + cid; }
      return id;
    }
    function applyInteract() {
      if (!shop) return;
      var pats = INTERACT.hasOwnProperty(interactMode) ? INTERACT[interactMode] : null;
      shop.allow(customAllow || matcher(pats));
    }
    var customAllow = null;

    // 這支手機放得下整間店之後還多幾格（來客畫面的算法：可視高 − 頂欄 − 底下那兩排）
    function roomExtra(Q) {
      if (!Q || !Q.stretch) return 0;
      var w = host.clientWidth || W.innerWidth || 0, k = Math.min(w / Q.size[0], Q.maxScale || 1.5); if (!(k > 0)) return 0;
      var e = Math.floor((visH() - 32 - Math.max(104, PANEL_MIN.night || 0)) / k) - Q.size[1];
      return e < 16 ? 0 : Math.min(e, 170);
    }
    function mountShop(layout) {
      L = stretchLayout(layout, roomExtra(layout));
      shop = W.DipShop.mount(host, L, {
        onTapAny: function (x, y, hit) { var f = stage.onTapAny; if (typeof f === 'function') f(x, y, hit); },
        onTapFirst: function (x, y, hit) { var f = stage.onTapFirst; return typeof f === 'function' && f(x, y, hit) === true; },
        cards: opts.cards || W.DipLabCards || {},
        coverBase: opts.coverBase || './',
        sprites: opts.sprites,
        spritePal: opts.spritePal || (typeof PIX_PAL !== 'undefined' ? PIX_PAL : null),   // eslint-disable-line no-undef
        resolveSprite: resolveSprite,
        resolveAvatar: function (spr) { if (spr !== 'player') return null; var pl = typeof opts.player === 'function' ? opts.player() : opts.player; return moodOf((pl && typeof pl === 'object' && !Array.isArray(pl)) ? pl : { head: 'neat' }); },
        sparkle: opts.sparkle !== false && !QS.nosparkle,
        fixedTime: QS.shopT != null ? +QS.shopT : undefined,
        speed: speed,
        onAction: function (action, hot) { if (typeof stage.onAction === 'function') stage.onAction(action, hot); }
      });
      shop.face('f', 1).face('p', -1);
      shop.sprite('p', 'player');   // 你的小人（還沒 put 之前不畫）
      if (L.crowd && typeof shop.addHot === 'function') Object.keys(DYN).forEach(function (k) { shop.addHot(DYN[k]); });   // 活店：回到有 crowd 的店，補回執行期熱點
      ISL.reg = {}; ISL.seen = -1; shop.onTick(isleTick);   // 第 I 波 I-3a 市集：島台小道具（每格讀一次 ISL.src）
      shop.onTick(blindTick);                              // v8 盲選：新進那箱上的牛皮紙小包（每格讀一次 BLD.src）
      shop.onTick(wallTick); wallTick();                   // v16 牆上的頂點名盤：這一趟掛的那十張
      shop.onTick(followTick);                             // v172 劇情畫面：鏡頭跟著人
      shop.onTick(bangTick); bangTick();                   // v16 店裡的「！」
      shop.onTick(x17Tick); x17Tick();                     // v17 櫃子、木箱、沙發、檯燈、霓虹燈
      shop.onTick(plantTick); plantTick();                 // v9 盆栽養成：那一小盆現在的樣子（每格讀一次 PLT.src；掛上去就先讀一次，第一格就是對的樣子）
      applyInteract();
      return shop;
    }
    var DYN = {};   // 活店：addHot 加過、還沒 removeHot 的（Stage.load 換店會整個重掛 shop）

    // ---------------- 鏡頭
    //   o.growPanel（CSS px）：面板要這麼高、剩下的高讓這個鏡頭往上長（沒有 grow 的 stripS 也行；ui.js 開面板收成橫條時，橫條長到剛好放得下面板，V5-play-8）
    function fitCam(name, c, o) {
      var v = shop.view();
      var pm = o.panelMin != null ? o.panelMin : (PANEL_MIN[o.screen] != null ? PANEL_MIN[o.screen] : (CAM_PANEL[name] != null ? CAM_PANEL[name] : 150));
      var gp = o.growPanel != null ? o.growPanel : (c.grow ? c.grow.panel | 0 : null);
      if (gp != null && o.growPanel != null) c = Object.assign({}, c, { grow: Object.assign({}, c.grow || {}, { panel: gp }) });
      return fitCamera(c, { dpr: v.dpr, dev: v.baseDev, avail: visH() - 32 - pm, fine: !!(L.fine || L.projection), growAvail: gp != null ? visH() - 32 - gp : 0 });
    }
    // 這個鏡頭在現在的可視高下，舞台會是幾 CSS px 高（ui.js 對決進場時先把盤面定在最後的高度）
    function camCssH(name, o) {
      o = o || {};
      var cams = L.cameras || {}, nm = o.noAuto ? name : pickCamera(name, cams, visH()), c = camOf(nm, o) || { y: 0, h: L.core || L.size[1] };
      var v = shop.view(), t = fitCam(nm, c, o), dev = t.dev || v.baseDev || v.dev;
      return Math.round(t.h * dev / (v.dpr || 1));
    }
    var lastCam = { name: 'full', o: {} }, tweening = 0, focusPrev = null;
    function toView(tgt, ms) {
      if (ms > 0 && reduced()) {
        return new Promise(function (res) {
          host.classList.add('ds-fade');
          T(function () { shop.setView(tgt); host.classList.remove('ds-fade'); T(res, 75); }, 75);
        });
      }
      tweening++;
      return shop.tweenView(tgt, ms).then(function () { tweening--; }, function (e) { tweening--; throw e; });
    }
    // v166 對戰區搬到最下面：有對戰區的畫面（劇情、領獎）用整間店那顆 full 時，改看到店的最底（cameras.scene）；標題、逛店照舊看上半間
    function camOf(nm, o) { var cams = L.cameras || {}; return nm === 'full' && cams.scene && /^(?:scene|reward)$/.test((o && o.screen) || '') ? cams.scene : cams[nm] || (nm === 'rewardS' && cams.reward) || cams.full; }
    function camera(name, o) {
      o = o || {};
      focusPrev = null;   // 換鏡頭＝抽屜那一箱的對焦結束
      lastCam = { name: name, o: { screen: o.screen, panelMin: o.panelMin, noAuto: o.noAuto, growPanel: o.growPanel } };
      var cams = L.cameras || {};
      if (!o.noAuto) name = pickCamera(name, cams, visH());
      var c = camOf(name, o) || { y: 0, h: L.core || L.size[1] };
      camName = name;
      shop.sparkle(opts.sparkle !== false && !QS.nosparkle && !/^strip/.test(name));
      if (typeof shop.strip === 'function') shop.strip(/^strip/.test(name));   // 唱盤區橫條：泡泡避開中間（strip 的 grow 讓高螢幕的橫條變高，shop 不能只看可視列數）
      var tgt = fitCam(name, c, o); if (followOn() && c === cams.scene && tgt.h < c.h) tgt.y = followY(c, tgt.h);
      return toView(tgt, o.ms || 0);
    }
    // v172 劇情畫面（對白在下面、店面只看得到一截）的鏡頭跟著人走（店主 2026-12-28「版面變得很奇怪 上面被咔掉」）：
    //   人都在上半間＝從牆頂看起；有人走到唱盤區才往下移；上下都有人、一個畫面放不下＝跟剛走動的那個。每格讀現在的位置，走多少移多少
    var FOL = { id: null, y: null };
    function followOn() { return !!((L.cameras || {}).scene && lastCam.name === 'full' && (lastCam.o || {}).screen === 'scene' && !lastCam.focus); }
    function followY(c, h) {
      var lo = Infinity, hi = -Infinity, mv = null;
      ['p', 'o', 'f'].forEach(function (id) {
        var a = shop.has(id) && shop.pos(id); if (!a || a.hidden || a.outside) return;
        var head = typeof shop.headY === 'function' ? shop.headY(id) : a.y - 48;
        lo = Math.min(lo, head); hi = Math.max(hi, a.y); if (id === FOL.id) mv = { t: head, b: a.y };
      });
      if (!isFinite(lo)) return c.y;
      var max = c.y + c.h - h, y = hi + 22 - h;                 // 腳下留一點地板（唱盤區＝剛好看到店的最底）
      if (lo - 22 < y) y = Math.max(lo - 22, hi + 4 - h);       // 頭上留表情圖示的位置
      if (lo - 4 < y && mv && mv.t - 4 < y) y = mv.t - 4;       // 還是放不下：剛走動的那個整個看得到
      return Math.max(c.y, Math.min(max, Math.round(y)));
    }
    //   店裡動畫的節拍（一秒十幾格）只看要不要動；真的在移的時候照螢幕更新走（約 0.4 秒到位），不會一格一格的
    var folRaf = 0, folT = 0;
    function followTick() { if (!folRaf && followStep(0) && typeof W.requestAnimationFrame === 'function') { folT = 0; folRaf = W.requestAnimationFrame(followFrame); } }
    function followFrame(t) { var dt = folT ? Math.min(60, t - folT) : 16; folT = t; folRaf = followStep(dt) ? W.requestAnimationFrame(followFrame) : 0; }
    function followStep(dt) {                                  // 回 true＝還沒到位
      if (!shop || destroyed || tweening || !followOn()) { FOL.y = null; return false; }
      var v = shop.view(), c = L.cameras.scene, h = Math.round(v.h), y = v.y; if (h >= c.h) return false;
      var to = followY(c, h); if (FOL.y == null || Math.abs(FOL.y - y) > 1.5) FOL.y = y;
      var d = to - FOL.y; if (Math.abs(d) < 0.6 || (dt && reduced())) { FOL.y = to; if (to !== y) shop.setView({ y: to, h: v.h }); return false; }
      if (dt) { FOL.y += d * (1 - Math.exp(-dt / 130)); if (Math.round(FOL.y) !== y) shop.setView({ y: Math.round(FOL.y), h: v.h }); }
      return true;
    }
    // 熱點的形狀（場景座標外框）：shop 的熱點清單有就用；箱子 bin:<key> 還沒有熱點時退回道具的 box
    function shapeOf(hid) {
      var hs = shop.hotspots ? shop.hotspots() : [];
      for (var i = 0; i < hs.length; i++) if (hs[i].id === hid) return hs[i].rect;
      if (/^bin:/.test(hid)) {
        var k = hid.slice(4), pr = (L.props || []).filter(function (o) { return o.bin && o.bin.key === k; })[0], sp = pr && W.DipShop.O34 && W.DipShop.O34.PROPS[pr.type];
        if (sp && sp.box) return sp.box(pr);
      }
      return null;
    }
    // 對焦一箱（抽屜開著時，SPEC-v4 §2.3.8）：full 的鏡頭規則、面板最少 panelMin，再把 y 移到形狀整個在畫面裡（上下各留 6 格）
    function focusView(hid, o) {
      var C0 = L.cameras || {}, near = !!(o.cam && C0[o.cam]), c = (near ? C0[o.cam] : C0.full) || { y: 0, h: L.core || L.size[1] }, tgt = fitCam(near ? o.cam : 'full', c, { panelMin: o.panelMin, screen: o.screen });   // v168 o.cam＝'ev'（店裡的小事）：店面滿版不縮小，那一樣東西放中間
      var r = shapeOf(hid), H = L.core || L.size[1]; if (r && r[1] + r[3] + 6 > H) H = L.size[1];   // v162：下半間（沙發、工作檯、扭蛋機）在 core 底下，鏡頭要能往下移
      if (r) {
        var m = 6, y = tgt.y, h = tgt.h;
        if (H > (L.core || H)) { var v = shop.view(), see = Math.floor((visH() - 32 - (o.panelMin || 0)) / ((tgt.dev || v.baseDev) / (v.dpr || 1))); if (see > 60 && see < h) h = see; }   // 矮手機：畫面最少 250 格，底下那截被面板蓋住；看下半間時照真的看得到的高算
        if (near) y = Math.round(r[1] + r[3] / 2 - h * 0.45);
        if (r[1] - m < y) y = r[1] - m;
        if (r[1] + r[3] + m > y + h) y = r[1] + r[3] + m - h;
        if (r[3] + 2 * m > h) y = r[1] - m;   // 比畫面還高：上緣優先
        tgt = { y: Math.max(0, Math.min(H - h, Math.round(y))), h: h, dev: tgt.dev };
      }
      return tgt;
    }
    function focus(hid, o) {
      o = o || {};
      if (!focusPrev) focusPrev = { name: lastCam.name, o: lastCam.o };   // unfocus 回到第一次 focus 之前的鏡頭
      var prev = focusPrev;
      lastCam = { name: 'full', o: {}, focus: hid, fo: { panelMin: o.panelMin, screen: o.screen, cam: o.cam } };
      camName = 'full';
      shop.sparkle(opts.sparkle !== false && !QS.nosparkle);
      if (typeof shop.strip === 'function') shop.strip(false);
      var pr = toView(focusView(hid, o), o.ms == null ? 300 : o.ms);
      focusPrev = prev;
      return pr;
    }
    function unfocus(ms) {
      if (!focusPrev) return Promise.resolve();
      var p = focusPrev; focusPrev = null;
      return camera(p.name, Object.assign({}, p.o, { ms: ms == null ? 300 : ms }));
    }
    // 可視高改變（轉向、Safari 工具列收起來、鍵盤）：用同一個鏡頭重新套矮螢幕規則
    var rzT = 0;
    function onResize() {
      clearTimeout(rzT);
      rzT = setTimeout(function () {
        if (destroyed || !shop || tweening) return;
        if (lastCam.focus && focusPrev) toView(focusView(lastCam.focus, lastCam.fo || {}), 0);   // 抽屜開著：重新對焦那一箱
        else camera(lastCam.name, Object.assign({ ms: 0 }, lastCam.o));
      }, 150);
    }
    W.addEventListener('resize', onResize);
    if (W.visualViewport) W.visualViewport.addEventListener('resize', onResize);

    // ======================================================================= 唱盤區（v4：一台置中，SPEC-v4 §2.3.3／§2.3.4）
    // 老闆站在台後（ref）當裁判，他在左（duelE）、你在右（duelP）。一手＝roundItem：兩人舉起封套（他背面朝外）→ 他翻面 → 頭頂屬性方塊
    // → 判定（剋中：火花從贏家方塊射到輸家；剋不動：防守方方塊一圈白環＋比星閃；同色：一起閃）→ 輸家受擊、贏家上前把唱片放上轉盤
    // （落針、屬性短音、NOW 小窗、音符、老闆舉旗）→ 輸家收回袋子；平手＝空盤、老闆搖頭。
    // 時間 t＝duel.js 叫 clash() 那一刻（ms，速度 1；實際 ÷ TT.speedK）。每格把台上的唱片填進 shop.state.deck（單數）、特效填進 shop.state.fx。
    var TT = { items: [], deck: null, held: {}, badges: {}, nudge: {}, floor: null, paused: false, speedK: 1, off: null, fast: false, last: 0 };
    var RT = { flip: 200, face: 240, badge: 280, judge: 480, flash: 520, hit: 560, slide: 600, stepEnd: 680, put: 700, land: 800, arm: 880, flag: 900, spin: 960, chime: 980,
      shake: 600, shakeEnd: 1320, back: 1300, home: 1400, done: 1460, flagEnd: 1800, end: 1800 };
    var ATTRC = { c: '#1f5fae', o: '#6a3fa0', h: '#c11628' }, ZH1 = { c: '經', o: '冷', h: '硬' }, BEATS = { o: 'c', c: 'h', h: 'o' };
    function ttK() { return L.spriteScale || 1; }
    function sid(side) { return side === 'e' || side === 'f' ? 'f' : 'p'; }
    function sideOf(id) { return id === 'f' || id === 'e' ? 'e' : 'p'; }
    function lerp(a, b, u) { return a + (b - a) * u; }
    function seg(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
    function arcP(S0, E0, h, u) { return [lerp(S0[0], E0[0], u), lerp(S0[1], E0[1], u) - 4 * h * u * (1 - u)]; }
    function spinFr(t, t0, ms) { return Math.floor(Math.max(0, t - t0) / (ms || 100)) & 3; }
    // 幾何：轉盤中心＝layout.duel.deck（沒寫就問 duelDeck 道具，再沒有就取兩個對決者中間）；贏家上前 duel.step 格
    function geo() {
      var Dd = L.duel || {}, sp = L.spots || {}, K = ttK();
      var pr = (L.props || []).filter(function (o) { return o.type === 'duelDeck'; })[0];
      var spec = pr && W.DipShop.O34 && W.DipShop.O34.PROPS && W.DipShop.O34.PROPS.duelDeck;
      var fE = sp.duelE || [0, 0], fP = sp.duelP || [0, 0];
      var pc = Dd.deck || (spec && spec.center ? spec.center(pr) : [Math.round((fE[0] + fP[0]) / 2), fE[1] - 8 * K]);
      return { K: K, pc: [Math.round(pc[0]), Math.round(pc[1])], step: Dd.step || 10 };
    }
    // 手的位置（場景座標）：小人腳底 + 格子（flip 後朝對手）
    function handAt(id, kind, base) {
      if (typeof shop.handAt === 'function') { var hq = shop.handAt(id, kind || 'none'); if (hq) { if (base) { var cur = shop.pos(id); if (cur) { hq[0] += Math.round(base.x) - Math.round(cur.x); hq[1] += Math.round(base.y) - Math.round(cur.y); } } return [Math.round(hq[0]), Math.round(hq[1])]; } }
      var a = base || shop.pos(id) || { x: 0, y: 0 }, K = ttK(), hp = (W.DipShop.HANDAT || {})[kind || 'none'] || [13, 10];
      var col = id === 'p' ? 15 - hp[0] : hp[0];
      return [Math.round(a.x) - 8 * K + col * K + (K >> 1) + (TT.nudge[id] || 0), Math.round(a.y) - 15 * K + 1 + hp[1] * K + (K >> 1)];
    }
    // 老闆舉旗的位置：旗竿下半段握在手上，旗尖指贏家（他贏＝老闆轉向左）
    function flagPos(side) {
      if (typeof shop.handAt === 'function') { shop.flip('o', side === 'e'); var hq = shop.handAt('o', 'flag'); if (hq) return { x: Math.round(hq[0]), y: Math.round(hq[1]), side: side }; }
      var K = ttK(), a = shop.pos('o') || { x: 0, y: 0 }, hp = (W.DipShop.HANDAT || {}).flag || [14, 5], col = side === 'e' ? 15 - hp[0] : hp[0];
      return { x: Math.round(a.x) - 8 * K + col * K + (K >> 1), y: Math.round(a.y) - 15 * K + 1 + hp[1] * K + (K >> 1) - 16, side: side };
    }
    function emptyFx() { return { discs: [], trails: [], sparks: [], shards: [], notes: [], dots: [], excl: [], flag: null }; }
    function ttTick(rt) {
      if (!shop) return;
      var dt = Math.max(0, (rt - TT.last) * 1000); TT.last = rt;
      if (TT.paused) dt = 0;
      var fx = emptyFx(), wantFast = false;
      TT.items = TT.items.filter(function (it) {
        it.t = it.adv ? it.adv(it.t, dt * TT.speedK) : it.t + dt * (it.ignoreSpeed ? 1 : TT.speedK);   // adv＝等下面牌桌的那一種（v12 D-9，roundItem）
        var r; try { r = it.step(it.t, fx); } catch (e) { console.error(e); r = false; }
        if (r !== false && it.fastTo && it.t < it.fastTo) wantFast = true;
        if (r === false && it.end) { try { it.end(); } catch (e) { console.error(e); } }
        return r !== false;
      });
      // 地上平躺的唱片（收尾：他走了，唱片留在他站的位置）
      //   V16：畫成看得出來的一張（白封套＋露出半張黑膠、亮邊），每隔一下閃一顆星，撿起面板才有原因
      if (TT.floor) {
        fx.discs.push({ x: TT.floor.x, y: TT.floor.y, attr: TT.floor.attr, kind: TT.floor.kind, flat: true, big: true });
        if ((Math.floor(rt * 2) % 3) === 0 && fx.sparks) fx.sparks.push({ x: TT.floor.x + 6, y: TT.floor.y - 5, size: 'small' });
      }
      // 台上的唱片：常駐狀態（spin 一直轉到下一手 clearClash）；這一格有暫時狀態（clearClash 抬針、閃兩下）就用暫時的
      shop.state.deck = fx.hasOwnProperty('deck') ? fx.deck : TT.deck;
      shop.state.fx = fx;
      placeBadges();
      if (wantFast !== TT.fast) { TT.fast = wantFast; shop.fast(wantFast); }
    }
    function ttStart() { if (!TT.off && shop) { TT.last = shop.now(); TT.off = shop.onTick(ttTick); } }
    function ttAdd(it) { it.t = it.t || 0; TT.items.push(it); ttStart(); return it; }
    function setFlips() { shop.flip('p', true); shop.flip('f', false); }
    function setNudge(id, dx) { dx = Math.round(dx || 0); if ((TT.nudge[id] || 0) !== dx) { TT.nudge[id] = dx; shop.nudge(id, dx); } }

    // ---------------- 頭頂屬性方塊（DOM .ds-badge，掛在舞台 host 裡；每格用 shop.hostCss 重新定位）
    // 下緣＝頭頂上方 2 格；鏡頭上緣不夠放就貼齊舞台上緣 2 CSS px（可以壓到頭頂一點，不移到頭的側邊）。方塊在的時候那個人的名牌 tag 暫時收起。
    var BADGE = {}, TAGS = {};
    function badgeEl(side) {
      if (!D || typeof D.createElement !== 'function' || !host || typeof host.appendChild !== 'function') return null;
      var b = BADGE[side];
      if (!b || b.parentNode !== host) { b = D.createElement('div'); b.className = 'ds-badge ' + side; b.setAttribute('aria-hidden', 'true'); b.style.display = 'none'; host.appendChild(b); b._k = ''; BADGE[side] = b; }
      return b;
    }
    function starOf(v) {
      if (v.star != null && v.star !== '') return v.star | 0;
      if (v.ace) return 7;
      var cs = opts.cards || W.DipLabCards || {}, c = v.card && cs[v.card];
      return c ? (c[v.attr] | 0) : 0;   // v3 呼叫（沒有 star）：退回卡片那軸的星數
    }
    function tagHide(id) { if (TAGS[id] && shop) shop.untag(id); }
    function tagRestore(id) { var t = TAGS[id]; if (t && shop) shop.tag(id, t[0], t[1], t[2]); }
    function setBadge(side, v, fxCls) {
      side = sideOf(side); var id = sid(side), was = !!TT.badges[side];
      if (!v) {
        if (!was) return;
        TT.badges[side] = null;
        var b0 = BADGE[side]; if (b0) { b0.style.display = 'none'; b0._k = ''; }
        tagRestore(id);
        return;
      }
      var at = ZH1[v.attr] ? v.attr : 'c', st = starOf(v), ace = !!v.ace, fxc = fxCls || '';
      TT.badges[side] = { attr: at, star: st, ace: ace, fx: fxc };
      if (!was) tagHide(id);
      var b = badgeEl(side); if (!b) return;
      var cls = 'ds-badge ' + side + ' ' + at + (ace ? ' ace' : '') + (fxc ? ' ' + fxc : ''), key = cls + '|' + st;
      if (b._k !== key) { var tg = b.classList.contains('tight'); b.className = cls + (tg ? ' tight' : ''); b.innerHTML = '<i>' + ZH1[at] + '</i><b>' + st + '</b>'; b._k = key; }
      b.style.display = '';
      placeBadge(side);
      ttStart();
    }
    function placeBadge(side) {
      var b = BADGE[side], v = TT.badges[side]; if (!b) return;
      var id = sid(side), a = shop && shop.pos(id);
      if (!v || !a || a.hidden || !shop.has(id)) { b.style.display = 'none'; return; }
      b.style.display = '';
      var hy = typeof shop.headY === 'function' ? shop.headY(id) : a.y - 15 * ttK();
      var p = shop.hostCss(Math.round(a.x) + (TT.nudge[id] || 0), hy - 2);
      // 頭頂上方放不下一般大小（矮螢幕 stripS）：換小一號（.tight），貼齊舞台上緣 2 px 時下緣仍 ≤ 頭頂＋1 格（§2.3.3）
      var tight = b.classList.contains('tight');
      if (!tight && b.offsetHeight) b._hN = b.offsetHeight;
      var want = p.y - (b._hN || 21) < 2;
      if (want !== tight) b.classList.toggle('tight', want);
      var w = b.offsetWidth || 30, h = b.offsetHeight || 16, hw = host.clientWidth || 0;
      var cx = hw ? Math.max(2 + w / 2, Math.min(hw - 2 - w / 2, p.x)) : p.x;
      b.style.left = Math.round(cx - w / 2) + 'px'; b.style.top = Math.round(Math.max(2, p.y - h)) + 'px';
    }
    function placeBadges() { placeBadge('e'); placeBadge('p'); }
    // 方塊中心（場景座標）＋半寬半高（格）：火花從這裡射出去
    function badgeAt(side) {
      var id = sid(side), b = BADGE[side], v = shop.view ? shop.view() : null, a = shop.pos(id) || { x: 0, y: 0 };
      var hy = typeof shop.headY === 'function' ? shop.headY(id) : a.y - 15 * ttK();
      if (!b || b.style.display === 'none' || !v || !v.scale) return [Math.round(a.x) + (TT.nudge[id] || 0), hy - 8, 8, 5];
      var o0 = shop.hostCss(0, v.y), w = b.offsetWidth || 30, h = b.offsetHeight || 16;
      return [Math.round(((parseFloat(b.style.left) || 0) + w / 2 - o0.x) / v.scale), Math.round(((parseFloat(b.style.top) || 0) + h / 2) / v.scale + v.y), w / 2 / v.scale, h / 2 / v.scale];
    }
    function hideBadges() { setBadge('e', null); setBadge('p', null); }
    // 扣血的 −N：名牌收起時 shop.float 會飄到「面向」那一側（他朝右＝飄到老闆臉上）；改飄到外側（離唱盤那一邊），不蓋老闆
    function floatOut(id, text, cls) {
      var fw = id === 'f' ? 1 : -1;
      shop.face(id, -fw); try { shop.float(id, text, cls); } finally { shop.face(id, fw); }
    }

    // ---------------- 一手的整段演出（取代 v3 的 clashItem）
    function roundItem(o) {
      var G = geo(), kind = o.kind || 'counter';
      if (/^hegemony/.test(kind)) kind = 'tie';
      var Wn = (kind === 'counter' || kind === 'mirrorWin') ? 'p' : (kind === 'countered' || kind === 'mirrorLose') ? 'e' : null;
      var Lo = Wn === 'p' ? 'e' : Wn === 'e' ? 'p' : null;
      var p = o.p || {}, e = o.e || {}, pl = { p: p, e: e }, lab = { p: ZH1[p.attr] ? p.attr : 'c', e: ZH1[e.attr] ? e.attr : 'c' };
      var bv = { p: { attr: lab.p, star: p.star, ace: !!p.ace, card: p.card }, e: { attr: lab.e, star: e.star, ace: !!e.ace, card: e.card } };
      var dmg = { e: o.toE | 0, p: o.toP | 0 }, blocked = o.blocked || null;
      // by＝誰出了剋招（同色 null）；v3 呼叫沒有 by → 從兩邊的屬性推
      var by = o.by !== undefined ? o.by : (lab.p === lab.e ? null : BEATS[lab.p] === lab.e ? 'p' : 'e');
      var def = by === 'p' ? 'e' : by === 'e' ? 'p' : null;
      var mode = kind === 'tie' ? 'tie' : (by && !blocked) ? 'beat' : (by && blocked) ? 'block' : 'mirror';
      var dir = { p: -1, e: 1 }, fired = {}, it = { kind: kind, fastTo: RT.end, res: null, round: true };
      // v12 D-9（新牌桌 o.sync）：這裡不自己走完，等下面牌桌——clashGo('flip')＝他那張翻開了（他頭上的方塊才亮）；'judge', ms＝兩張開始撞（ms 之後撞上：火花飛這麼久）；
      //   'hit'＝撞上那一刻（受擊、−N、落針才接下去）；'end'＝要換手了，收掉不出聲。o.feel＝顏色與聲音照新牌桌：−N 照誰扣分綠／橘、扣多字大，落針後那串音只在你贏的時候放
      //   沒人叫（換畫面、出錯）：等 9 秒自己放行，不會卡住。舊牌桌不給 sync＝照舊 560 自己演
      var gate = o.sync ? { flip: false, judge: false, hit: false, lead: 80, idle: 0 } : null;
      if (gate) {
        it.adv = function (t, d) {
          if (gate.hit) return t + d;
          var lim = gate.judge ? RT.hit : gate.flip ? RT.judge : RT.flip, n = t + d * (gate.judge && t >= RT.judge ? (RT.hit - RT.judge) / gate.lead : 1);
          if (n < lim) return n;
          gate.idle += d; if (gate.idle > 9000) it.go('hit');
          return Math.max(t, lim - 0.01);
        };
        it.go = function (k, ms) {
          if (k === 'flip') { gate.flip = true; return; }
          if (k === 'judge') { if (gate.hit) return; gate.flip = gate.judge = true; gate.lead = Math.max(40, ms || 80); it.t = Math.max(it.t, RT.judge); return; }
          if (k === 'hit' && !gate.hit) { gate.flip = gate.judge = gate.hit = true; it.t = Math.max(it.t, RT.hit); return; }
          if (k === 'end') { gate.flip = gate.judge = gate.hit = true; fired.needle = fired.chime = fired.chime0 = 1; it.t = Math.max(it.t, RT.end); }
        };
      }
      var feel = !!o.feel, dmgCls = function (s) { var n = dmg[s]; return feel ? (s === 'p' ? 'or' : 'g') + (n >= 5 ? ' xl' : n >= 3 ? ' lg' : '') : (s === 'p' ? 'r' : null); };
      function once(k, fn) { if (!fired[k]) { fired[k] = 1; try { fn(); } catch (er) { console.error(er); } } }
      function rec(side) { return { attr: lab[side], card: pl[side].card || null, kind: pl[side].ace ? 'ace' : null }; }
      function sleeve(side, back, sx) {
        var c = pl[side], h = { sleeve: c.card || null };
        if (back) h.back = true; else if (c.ace) h.ace = true;
        if (sx != null && sx < 1) h.sx = Math.max(0, sx);
        return h;
      }
      function hand(side, arm, what) { if (pl[side].rest) { arm = what = null; }   // 他停一手（名盤「沒有拍子」）：手上不舉封套、頭上不冒方塊
         var id = sid(side); shop.arm(id, what ? arm : null); shop.hold(id, what || null); }
      function resolve() { if (it.res) { var r = it.res; it.res = null; r(); } }
      function badgeOn(s, v, fx) { setBadge(s, pl[s].rest ? null : v, fx); }
      function badgeFx(side, t) {   // 這一格方塊要加的 class（判定 480–560、受擊 560–760、贏家發亮）
        var c = [];
        if (mode === 'tie') { if (t >= RT.judge) c.push('ring'); return c.join(' '); }
        if (mode === 'block' && side === def && t >= RT.judge) c.push('ring');
        if ((mode === 'block' && t >= RT.flash && t < RT.hit) || (mode === 'mirror' && t >= RT.judge && t < RT.hit)) c.push('flash');
        if (mode === 'beat' && side === Wn && t >= RT.judge && t < RT.hit) c.push('zap');
        if (side === Wn && t >= RT.hit) c.push('win');
        if (side === Lo && t >= RT.hit && t < 760) c.push('hit');
        return c.join(' ');
      }
      function flagOn(fx, side) { fx.flag = flagPos(side); shop.arm('o', 'flag'); it.flagged = true; }
      function flagOff() { if (it.flagged) { it.flagged = false; shop.arm('o', null); shop.flip('o', false); } }
      it.step = function (t, fx) {
        var wid = Wn && sid(Wn), lid = Lo && sid(Lo);
        // ---- 減少動態：不舉、不翻、不滑、沒火花；560 方塊出現、贏家的唱片直接在台上轉、舉旗；560 resolve
        if (o.reduced) {
          if (t >= RT.hit) {
            once('r', function () {
              ['e', 'p'].forEach(function (s) { hand(s, null, null); });
              if (Wn) TT.deck = { rec: rec(Wn), state: 'spin', by: Wn };
              if (Lo && dmg[Lo] > 0) floatOut(lid, '−' + dmg[Lo], dmgCls(Lo));
              if (Lo && typeof o.onHit === 'function') o.onHit(Lo);
              if (Wn) { sfx('needle'); if (!feel || Wn === 'p') sfx('chime', { attr: lab[Wn] }); if (typeof o.onLand === 'function') o.onLand(Wn, pl[Wn].card || null); }
              else sfx('chime', { attr: null });
              resolve();
            });
            ['e', 'p'].forEach(function (s) { if (t < RT.done) badgeOn(s, bv[s], badgeFx(s, RT.done - 1)); else setBadge(s, null); });
            if (Wn && t < RT.hit + 900) flagOn(fx, Wn); else flagOff();
          }
          return t < RT.done;
        }
        setFlips();
        // ---- 手上的封套：0 舉起（他背面朝外）；200–280 他翻面（橫向壓扁再展開）
        ['e', 'p'].forEach(function (s) {
          var back = s === 'e' && t < RT.face, sx = s === 'e' ? (t < RT.flip ? 1 : t < RT.face ? 1 - seg(t, RT.flip, RT.face) : t < RT.badge ? seg(t, RT.face, RT.badge) : 1) : 1;
          var up = sleeve(s, back, sx);
          if (mode === 'tie' || !Wn) { if (t < RT.flag) hand(s, 'wind', up); else hand(s, null, null); }
          else if (s === Lo) { if (t < RT.put) hand(s, 'wind', up); else hand(s, null, null); }
          else { if (t < RT.hit) hand(s, 'wind', up); else if (t < RT.stepEnd) hand(s, 'throw', up); else if (t < RT.home) hand(s, 'show', up); else hand(s, null, null); }
        });
        if (t >= RT.flip) once('flip', function () { sfx('flip'); });
        // ---- 頭頂方塊：280 出現、1460 收起
        ['e', 'p'].forEach(function (s) { if (t >= RT.badge && t < RT.done) badgeOn(s, bv[s], badgeFx(s, t)); else setBadge(s, null); });
        // ---- 判定：剋中＝火花從贏家方塊射到輸家方塊（480–560），560 打中
        if (mode === 'beat' && Wn && t >= RT.judge && t < RT.hit + 60) {
          var bw = badgeAt(Wn), bl = badgeAt(Lo), ex = [bl[0] + dir[Lo] * Math.round(bl[2]), bl[1]];   // 輸家方塊朝唱盤那一邊（dir＝往唱盤的方向）
          if (t < RT.hit) {
            var fs = function (tt) { return arcP([bw[0] + dir[Wn] * Math.round(bw[2]), bw[1]], ex, 6, seg(tt, RT.judge, RT.hit)); }, q = fs(t);
            fx.sparks.push({ x: q[0], y: q[1], size: 'small', c: ATTRC[lab[Wn]] });
            [20, 40].forEach(function (d) { if (t - d >= RT.judge) { var r = fs(t - d); fx.trails.push([r[0], r[1], 'rgba(255,241,194,' + (d === 20 ? 0.8 : 0.45) + ')']); } });
          } else fx.sparks.push({ x: ex[0], y: ex[1], size: 'big', c: feel ? '#f2a53c' : '#ec4a5a' });
        }
        // ---- 560：輸家受擊（hurt 200、頭上 −N）
        if (t >= RT.hit && Lo) once('hit', function () {
          shop.state.hurtOrg = feel; shop.pose(lid, 'hurt'); it.hurt = lid;
          if (dmg[Lo] > 0) floatOut(lid, '−' + dmg[Lo], dmgCls(Lo));
          if (typeof o.onHit === 'function') o.onHit(Lo);
        });
        if (t >= 760 && it.hurt) once('hurtEnd', function () { shop.pose(it.hurt, null); it.hurt = null; });
        if (Wn) {
          // ---- 贏家：560–680 往唱盤上前 step 格；1300–1400 退回原位
          var st = G.step, nx = t < RT.hit ? 0 : t < RT.stepEnd ? st * seg(t, RT.hit, RT.stepEnd) : t < RT.back ? st : t < RT.home ? st * (1 - seg(t, RT.back, RT.home)) : 0;
          setNudge(wid, dir[Wn] * nx); setNudge(lid, 0);
          // ---- 600–800：唱片從贏家手上滑到轉盤中心（扁弧）
          if (t >= RT.slide && t < RT.land) {
            var h0 = handAt(wid, 'throw'), u = seg(t, RT.slide, RT.land), q2 = arcP(h0, G.pc, 5, u);
            fx.discs.push({ x: q2[0], y: q2[1], attr: lab[Wn], kind: pl[Wn].ace ? 'ace' : 'disc', fr: spinFr(t, RT.slide, 60) });
          }
          // ---- 700：輸家放下封套，腰間冒一點灰（收回袋子）
          if (t >= RT.put && t < RT.flag) { var hw0 = handAt(lid, 'none'), k = seg(t, RT.put, RT.flag); [[-2, 0], [1, -1], [3, 1]].forEach(function (d, i) { if (k < 0.9 - i * 0.2) fx.dots.push([hw0[0] + d[0], hw0[1] + d[1] - Math.round(k * 4), '#b8b4ae']); }); }
          // ---- 800 落下 → 880 抬到一半 → 960 在轉（落針、屬性短音、NOW 小窗、音符）
          if (t >= RT.land) {
            TT.deck = { rec: rec(Wn), state: t < RT.arm ? 'land' : t < RT.spin ? 'armMid' : 'spin', by: Wn };
            if (t < RT.arm) fx.dots.push([G.pc[0] - 12, G.pc[1] + 1, '#e8e8ee'], [G.pc[0] + 12, G.pc[1] + 1, '#e8e8ee']);
          } else TT.deck = null;
          if (t >= RT.spin) once('needle', function () { sfx('needle'); if (typeof o.onLand === 'function') o.onLand(Wn, pl[Wn].card || null); });
          if (t >= RT.chime) once('chime', function () { if (!feel || Wn === 'p') sfx('chime', { attr: lab[Wn] }); });   // 新牌桌：他贏的時候只留落針那一下「叩」（往上的那串音只給你）
          // ---- 900–1800：老闆朝贏家舉旗
          if (t >= RT.flag && t < RT.flagEnd) flagOn(fx, Wn); else flagOff();
        } else {
          // ---- 平手：空盤、不落針、不舉旗；600–1320 老闆搖頭（每 120 ms 翻面一次、共 6 次，回到原本朝向）；960 中性短音（空轉的唱針聲）
          setNudge('f', 0); setNudge('p', 0); TT.deck = null;
          // 老闆的小人左右對稱，光翻面看不出來：翻面時整個人跟著往那邊偏 2 格（左右晃＝搖頭；不聳肩、不冒點點）
          if (t >= RT.shake && t < RT.shakeEnd) { var lf = Math.floor((t - RT.shake) / 120) % 2 === 0; shop.flip('o', lf); setNudge('o', lf ? -2 : 2); it.shook = true; }
          else if (it.shook) { it.shook = false; shop.flip('o', false); setNudge('o', 0); }
          if (t >= RT.spin) once('chime0', function () { sfx('chime', { attr: null }); });
        }
        if (t >= RT.done) resolve();
        return t < RT.end;
      };
      it.end = function () {
        setNudge('f', 0); setNudge('p', 0);
        if (it.hurt) { shop.pose(it.hurt, null); it.hurt = null; }
        if (it.flagged || it.shook) { shop.arm('o', null); shop.flip('o', false); setNudge('o', 0); it.flagged = it.shook = false; }
        hideBadges(); resolve();
      };
      return it;
    }
    var turntable = {
      // 一手：t=0（按「丟！」）呼叫；Promise 在 1460 ms ÷ 速度 resolve（減少動態 560 ms ÷ 速度）
      clash: function (o) {
        o = o || {};
        if (!shop || !shop.has('f') || !shop.has('p')) return Promise.resolve();
        if (o.speed > 0) TT.speedK = o.speed;
        if (o.reduced == null) o.reduced = reduced();
        TT.items.filter(function (x) { return x.kind; }).forEach(function (x) { x.step = function () { return false; }; });
        var it = roundItem(o);
        TT.held = {};
        return new Promise(function (res) { it.res = res; ttAdd(it); });
      },
      // 新牌桌（o.sync）：下面翻開／開始撞／撞上／要換手（roundItem 的 it.go）。沒有在演、舊牌桌＝沒事
      catHide: function () { if (shop) shop.state.scare = shop.state.rt; return stage; },   // v12 D-15：櫃檯上睡覺的貓嚇一跳、躲到櫃檯後面，過一會兒才回來（shop-props.js counter）
      clashGo: function (k, ms) { TT.items.forEach(function (x) { if (x.go) x.go(k, ms); }); return stage; },
      // 下一手 t=0：抬針（armMid 80 ms）→ 唱片閃兩下消失；方塊收起；TT.deck＝null
      clearClash: function (ms) {
        TT.items.forEach(function (x) { x.step = function () { return false; }; });
        var keep = TT.deck, tot = ms == null ? 150 : ms; TT.deck = null;
        if (tot > 0 && keep && keep.rec) ttAdd({ ignoreSpeed: true, step: function (t, fx) {
          if (t >= tot) return false;
          var lifted = { rec: keep.rec, state: 'armMid', by: keep.by };
          if (t < Math.min(80, tot)) { fx.deck = lifted; return true; }
          var ph = Math.floor((t - 80) / Math.max(1, (tot - 80) / 4));
          fx.deck = ph % 2 === 0 ? lifted : null; return true;
        } });
        hideBadges();
        ttStart(); if (shop) ttTick(shop.now());
        return stage;
      },
      // 手上拿著：{ sleeve: cardId, back? } | 'ace' | null。side：'e'|'f'＝他、'p'＝你（選牌時就看得到：他一直拿著 {back:true}，你點了哪張就拿哪張）；
      // 'o'＝老闆（序章 O11 拿著唱片走回櫃檯）：直接 shop.hold＋arm，不動對決的翻面、不記進 TT.held
      hold: function (side, what) {
        if (side === 'o') { shop.hold('o', what || null); shop.arm('o', what ? 'show' : null); return stage; }
        // 活店（SPEC-H §4.2）：e／f／p／o 以外的人（走動槽 w1–w3）＝隨手拿著（carry：不舉起、不強迫正面、走路照轉向；背對鏡頭時畫在身體後面）
        if (side !== 'e' && side !== 'f' && side !== 'p') {
          var cw = what ? Object.assign({ carry: true }, typeof what === 'object' ? what : (what === 'ace' ? { ace: true } : { sleeve: what })) : null;
          shop.hold(side, cw); shop.arm(side, null); return stage;
        }
        var id = sid(side); TT.held[id] = what || null;
        setFlips(); shop.hold(id, what || null); shop.arm(id, what ? 'show' : null);
        return stage;
      },
      // 唱盤：deck({ rec:{attr,card,kind}, state:'land'|'armMid'|'spin', by:'e'|'p' } | null)；舊的 deck(side, d) 照收（side 當成 by）
      deck: function (a, b) {
        var d = a, by = null;
        if (typeof a === 'string') { by = a === 'f' ? 'e' : a; d = b; }
        TT.deck = d && d.rec ? { rec: d.rec, state: d.state || 'spin', by: by || d.by || null } : null;
        ttStart(); ttTick(shop.now());
        return stage;
      },
      // 頭頂屬性方塊：badge(side, {attr, star, ace} | null, ms?)；badgeRect(side) → 方塊目前的 CSS 外框（DOMRect，跟 hotRect 同一套座標）| null
      badge: function (side, v, ms) {
        setBadge(side, v || null, v && v.fx);
        if (v && ms > 0) { var s0 = sideOf(side), k0 = TT.badges[s0]; T(function () { if (TT.badges[s0] === k0) setBadge(s0, null); }, ms); }
        return stage;
      },
      badgeRect: function (side) {
        var s = sideOf(side), b = BADGE[s];
        if (!TT.badges[s] || !b || b.style.display === 'none' || typeof b.getBoundingClientRect !== 'function') return null;
        placeBadge(s); return b.getBoundingClientRect();
      },
      // 老闆三角旗：黑＝你、白＝他（null 收起）
      flag: function (side, ms) {
        if (!side) { shop.arm('o', null); return stage; }
        var f = flagPos(side);
        shop.arm('o', 'flag'); shop.flip('o', side === 'e');
        ttAdd({ ignoreSpeed: true, step: function (t, fx) { if (t >= (ms || 900)) return false; fx.flag = f; return true; }, end: function () { shop.arm('o', null); shop.flip('o', false); } });
        return stage;
      },
      burst: function (x, y, size, color, ms) { ttAdd({ fastTo: ms || 120, step: function (t, fx) { fx.sparks.push({ x: x, y: y, size: size || 'small', c: color }); return t < (ms || 120); } }); return stage; },
      flatDisc: function (at, attr, o) { o = o || {}; ttAdd({ step: function (t, fx) { fx.discs.push({ x: at[0], y: at[1], attr: attr, flat: true, void: !!o.void, kind: o.kind }); return t < (o.ms || 2000); } }); return stage; },
      // 地上一張平躺的唱片，直到 floorRecord(null)（收尾 E4：他走了，唱片留在他站的位置）。at＝spot 名、[x,y] 或人（'f'／'p'／'o'）
      floorRecord: function (at, o) {
        o = o || {};
        if (at == null) { TT.floor = null; if (shop) ttTick(shop.now()); return stage; }
        var q = null;
        if (Array.isArray(at)) q = at;
        else { var k = spotName('p', at); if (k && (L.spots || {})[k]) q = L.spots[k]; else { var a = shop.pos(at); if (a) q = [Math.round(a.x), Math.round(a.y)]; } }
        if (!q) { console.warn('[stage] floorRecord: unknown place', at); return stage; }
        TT.floor = { x: q[0], y: q[1], attr: o.attr || 'c', card: o.card || null, kind: o.kind || (o.ace ? 'ace' : null) };
        ttStart(); ttTick(shop.now());
        return stage;
      },
      pause: function (on) { TT.paused = !!on; return stage; },
      // 停／恢復店景迴圈（shop.freeze；聆聽室的控制台蓋滿畫面時）。pause 只停唱盤區的時間軸，這個連店景都不畫
      freeze: function (on) { if (shop && typeof shop.freeze === 'function') shop.freeze(on !== false); return stage; },
      speed: function (k) { if (k > 0) TT.speedK = k; return stage; },
      // 除錯／截圖：把正在演的時間軸停在 t（ms）。t==null＝放開
      seek: function (t) { if (t == null) { TT.paused = false; return stage; } TT.paused = true; TT.items.forEach(function (x) { x.t = t; }); ttTick(shop.now()); shop.render(); return stage; },
      clashState: function () {
        var bd = {}; ['e', 'p'].forEach(function (s) { var v = TT.badges[s]; bd[s] = v ? { attr: v.attr, star: v.star, ace: v.ace, fx: v.fx || '' } : null; });
        return { items: TT.items.length, deck: TT.deck ? JSON.parse(JSON.stringify(TT.deck)) : null, held: JSON.parse(JSON.stringify(TT.held)), badges: bd, paused: TT.paused, speed: TT.speedK, fast: TT.fast };
      }
    };
    function ttReset() {
      TT.items = []; TT.deck = null; TT.held = {}; TT.paused = false; hideBadges(); TT.badges = {};
      if (TT.off) { TT.off(); TT.off = null; } if (TT.fast && shop) shop.fast(false); TT.fast = false;
      if (shop) { shop.state.fx = null; shop.state.deck = null; ['f', 'p', 'o'].forEach(function (id) { shop.arm(id, null); shop.hold(id, null); shop.nudge(id, 0); }); }
      TT.nudge = {};
      if (TT.floor) ttStart();   // 地上的唱片留到 floorRecord(null)
    }

    // ---------------- 活店的幾何（SPEC-H §3.1、§4.1、§4.3）
    // 這支螢幕這個鏡頭看得到的美術座標框（camera() 同一套矮螢幕規則；strip 在可視高 <600 換 stripS、高螢幕往上長）。o＝{ screen, panelMin, growPanel, noAuto }
    function camRect(name, o) {
      o = o || {};
      var cams = L.cameras || {}, nm = o.noAuto ? name : pickCamera(name, cams, visH()), c = camOf(nm, o) || { y: 0, h: L.core || L.size[1] };
      if (o.growPanel != null) c = Object.assign({}, c, { grow: Object.assign({}, c.grow || {}, { panel: o.growPanel }) });
      var t = shop ? fitCam(nm, c, o) : { y: c.y, h: c.h };
      return { x: 0, y: t.y, w: L.size[0], h: t.h, name: nm };
    }
    // 一個地方 → [x, y]：[x,y]、spot 名（含舊別名）、或人（'o'、'p'、'w1'…，取現在的位置）
    function placeXY(k) {
      if (Array.isArray(k)) return [k[0], k[1], !!k[2]];
      if (k && typeof k === 'object' && k.x != null) return [k.x, k.y, !!k.outside];
      var sp = L.spots || {}, nm = spotName('p', k);
      if (typeof nm === 'string' && sp[nm]) return [sp[nm][0], sp[nm][1], !!sp[nm][2]];
      var a = shop && shop.pos(k);
      return a ? [Math.round(a.x), Math.round(a.y), !!a.outside] : null;
    }
    // 路線點列（含起點）：to＝一個地方，或一串地方（keys）；每段照 shop.route（跟 walk 一樣繞家具；門外那段直走；走不到＝直線）
    function routeOf(from, to) {
      var A = placeXY(from); if (!A) return [];
      var keys = (Array.isArray(to) && !(to.length >= 2 && typeof to[0] === 'number')) ? to : [to];
      var pts = [[A[0], A[1]]], cur = A;
      keys.forEach(function (k) {
        var B = placeXY(k); if (!B) return;
        var r = (!B[2] && !cur[2] && L.nav && shop && typeof shop.route === 'function') ? shop.route([cur[0], cur[1]], [B[0], B[1]]) : null;
        if (!r || !r.length) r = [[B[0], B[1]]];
        r.forEach(function (q) { pts.push([q[0], q[1]]); });
        cur = B;
      });
      return pts;
    }
    // 停留點（dip.json crowd.stops）：bin＝那一箱的 bin.stand；at＝spots 的一格（座標只有一份，不抄）；side＝左排（x<140）／右排
    function crowdStops() {
      var C = L.crowd; if (!C || !Array.isArray(C.stops)) return [];
      var stands = {}; (L.props || []).forEach(function (o) { if (o.bin && o.bin.key && o.bin.stand) stands[o.bin.key] = o.bin.stand; });
      return C.stops.map(function (s) {
        var xy = s.bin ? stands[s.bin] : (L.spots || {})[s.at]; if (!xy) return null;
        return { id: s.id, x: xy[0], y: xy[1], side: xy[0] < 140 ? 'left' : 'right', pose: s.pose || null, kind: s.kind || (s.bin ? 'dig' : null),
          back: !!s.back, short: !!s.short, guestClear: !!s.guestClear, hotPri: s.hotPri || 2, bin: s.bin || null, at: s.at || null };
      }).filter(Boolean);
    }

    // ---------------- 第 I 波 I-3a 市集：島台小道具（SPEC-I §6.4-2、4；畫在 shop-props.js isleDraw＝duelfx 的 glow）
    //   isle(src)：src()→{ key（這一場市集）, cells:[{ hot:'bin:…', kind, went, open, rows（12×12 圖示）}], slips:{ hot, total, faces:[籤種類…] }|null }｜null（收掉）；
    //     每格讀一次（ui.js 給；不是市集回 null）。這裡補幾何：那一箱的 binTable 道具、去過的那一箱看得到的那一塊（被前面的箱子、人擋住的不算；鏡頭換了才重算）
    //   翻籤動畫只演看著它翻的那一次：同一個 key 第一次讀到就已經翻開的（重新整理回來、換畫面回來）直接畫翻好的
    var ISL = { src: null, key: '', seen: -1, flipAt: [], reg: {}, pourN: null, pourAt: null, docN: null, docAt: null, docK: null, gN: null, gAt: null, gK: null };   // doc*／g*：I-3b 清潔墊、轉蛋機那一下
    function isleProp(hot) { var k = String(hot || '').replace(/^bin:/, ''); return (L.props || []).filter(function (o) { return o.bin && o.bin.key === k && o.type === 'binTable'; })[0] || null; }
    function isleSpans(hot) {
      var v = shop.view(), key = v.y + ',' + v.h, c = ISL.reg[hot];
      if (c && c.key === key) return c.spans;
      var R = typeof shop.hotRegion === 'function' ? shop.hotRegion(hot) : null, out = [];
      if (R) for (var j = 0; j < R.box[3]; j++) {
        var x0 = -1;
        for (var i = 0; i <= R.box[2]; i++) {
          var on = i < R.box[2] && R.m[j * R.box[2] + i];
          if (on && x0 < 0) x0 = i; else if (!on && x0 >= 0) { out.push([R.box[1] + j, R.box[0] + x0, R.box[0] + i]); x0 = -1; }
        }
      }
      ISL.reg[hot] = { key: key, spans: out };
      return out;
    }
    function isleTick(rt) {
      if (!shop) return;
      var s = null;
      if (ISL.src) { try { s = ISL.src(); } catch (e) { console.error(e); } }
      if (!s) { shop.state.isle = null; ISL.key = ''; return; }
      if (s.key !== ISL.key) { ISL.key = s.key; ISL.seen = -1; ISL.flipAt = []; ISL.pourN = s.pour ? s.pour.n : null; ISL.pourAt = null;   // 換一場市集：已經倒過的不再演
        ISL.docN = s.doc && s.doc.fx ? s.doc.fx.n : null; ISL.docAt = null; ISL.gN = s.gacha && s.gacha.fx ? s.gacha.fx.n : null; ISL.gAt = null; }
      // 第 I 波 I-3b：清潔墊（洗／壓那一下）、轉蛋機（轉、打開那一下）：fx.n 換了＝從這一格開始演
      var dc = s.doc && isleProp(s.doc.hot) ? s.doc : null, gm = s.gacha && isleProp(s.gacha.hot) ? s.gacha : null, cu = s.cups && isleProp(s.cups.hot) ? s.cups : null;
      if (dc && dc.fx && dc.fx.n !== ISL.docN) { ISL.docN = dc.fx.n; ISL.docAt = rt; ISL.docK = dc.fx.kind; }
      if (gm && gm.fx && gm.fx.n !== ISL.gN) { ISL.gN = gm.fx.n; ISL.gAt = rt; ISL.gK = gm.fx.kind; }
      var po = s.pour && isleProp(s.pour.hot) ? s.pour : null;      // 飲料攤倒一杯（修正棒）：新的一杯＝從這一格開始演（約 3 秒）
      if (po && po.n !== ISL.pourN) { ISL.pourN = po.n; ISL.pourAt = rt; }
      var sl = s.slips && isleProp(s.slips.hot) ? s.slips : null, faces = sl ? (sl.faces || []).slice(0, 4) : [];
      if (ISL.seen < 0) ISL.seen = faces.length;                               // 第一次讀到：已經翻開的不演
      for (var i = ISL.seen; i < faces.length; i++) ISL.flipAt[i] = reduced() ? null : rt;   // 減少動態：直接畫翻好的
      ISL.seen = Math.max(ISL.seen, faces.length);
      var cells = [];
      (s.cells || []).forEach(function (c) {
        var o = isleProp(c.hot); if (!o) return;
        var went = !!c.went && !c.open;
        var pouring = !!(po && po.hot === c.hot && ISL.pourAt != null && rt - ISL.pourAt < 3.2);
        var p2 = !!((dc && dc.hot === c.hot) || (gm && gm.hot === c.hot) || (cu && cu.hot === c.hot && !pouring));   // I-3b：這格畫小道具（不畫圖示）
        cells.push({ prop: o, hot: c.hot, kind: c.kind || '', rows: Array.isArray(c.rows) ? c.rows : null, went: went, open: !!c.open, spans: went ? isleSpans(c.hot) : null, slip: !!(sl && sl.hot === c.hot), pour: pouring, prop2: p2 });
      });
      shop.state.isle = { cells: cells, slips: sl ? { prop: isleProp(sl.hot), hot: sl.hot, total: sl.total | 0 || 3, faces: faces, flipAt: ISL.flipAt.slice(0, faces.length) } : null,
        pour: po && ISL.pourAt != null && rt - ISL.pourAt < 3.2 ? { prop: isleProp(po.hot), hot: po.hot, kind: po.kind, at: ISL.pourAt, rm: reduced() } : null,
        doc: dc ? { prop: isleProp(dc.hot), hot: dc.hot, attr: dc.attr || 'c', at: ISL.docAt, kind: ISL.docK, rm: reduced() } : null,
        gacha: gm ? { prop: isleProp(gm.hot), hot: gm.hot, phase: gm.phase || 'idle', n: ISL.gN | 0, at: ISL.gAt, kind: ISL.gK, rm: reduced() } : null,
        cups: cu ? { prop: isleProp(cu.hot), hot: cu.hot, kinds: (cu.kinds || []).slice(0, 3) } : null };
    }

    // ---------------- v8 盲選（dev/v8/SPEC.md §3、§6-3）：新進那箱上的牛皮紙小包。blind(src)：src()→{ bin, n（v8.2 S2：幾包） }｜null（ui.js 給：來客畫面、這一位有盲選、還沒買）；
    //   每格讀一次填 shop.state.blind（rm＝減少動態：不晃）；畫在 shop-props.js blindPack（店裡沒有這個道具＝不畫）
    var BLD = { src: null };
    function blindTick() {
      if (!shop) return;
      var s = null;
      if (BLD.src) { try { s = BLD.src(); } catch (e) { console.error(e); } }
      shop.state.blind = s ? { bin: s.bin || 'new', rm: reduced(), n: s.n > 1 ? 2 : 1, bub: !!s.bub } : null;   // v8.2 S2（NOTES-U5）：n＝幾包（2＝畫兩個小包）
    }

    // ---------------- v16 牆上的頂點名盤（dev/v16/SPEC.md §4）：wall(src)：src()→ { picks:{ cards:[id], sold:[bool], plate, gold, label }, feature:{…} }｜null（照店面資料畫）；每格讀一次填 shop.state.wall
    var WAL = { src: null };
    function wallTick() {
      if (!shop) return;
      var s = null;
      if (WAL && WAL.src) { try { s = WAL.src(); } catch (e) { console.error(e); } }
      shop.state.wall = s || null;
    }

    // ---------------- v16 店裡的「！」（dev/v16/SPEC.md §2）：bang(src)：src()→ [{ id, at:[x,y]＝尖角指的那一格 ｜ follow: 演員 id（指他頭頂）｜ bin: 哪一箱, action, label, ic: 'phone' 響著的電話 }]｜null；
    //   每格讀一次填 shop.state.bang＝{ rm, list }；畫在 shop-props.js 道具 bang（打光之後、蓋在最上面；泡泡自己是熱點，永遠比後面的東西先點到）
    //   v164：矮手機的來客鏡頭裁掉店的最上面（375×548 裁 76 格）→ 掛在上面那排的泡泡（牆、門口、窗邊）往下貼著畫面上緣，看得到也點得到。BNG.top＝來客鏡頭停好時的上緣（對焦、換鏡頭的途中不跟著跑）
    var BNG = { src: null, top: 0 };
    function bangXY(b) {   // 這一顆的尖角指哪一格（null＝那個人不在）
      var at = b.at; if (b.follow) { var p = shop.pos(b.follow); if (!p || p.hidden || p.outside) return null; at = [Math.round(p.x) + (b.dx | 0), Math.round(p.y) - 46]; }
      if (b.bin) { var q = shapeOf('bin:' + b.bin); if (!q) return null; at = [Math.round(q[0] + (q[2] > 40 ? 35 : q[2] / 2)), q[1] + 17]; }   // 那一箱：名牌右邊，不蓋住箱子的名字
      if (at && !b.follow && at[1] < BNG.top + 30) at = [at[0], BNG.top + 30];
      return at;
    }
    function bangTick() {
      if (!shop) return;
      var a = null;
      if (BNG && BNG.src) { try { a = BNG.src(); } catch (e) { console.error(e); } }
      if (!a || !a.length) { shop.state.bang = null; return; }
      if (camName === 'night' && !tweening && !lastCam.focus) BNG.top = Math.ceil(shop.view().y);
      var L1 = a.map(function (b) {
        var at = bangXY(b);
        return at ? { id: b.id, x: at[0], y: at[1], action: b.action, label: b.label || '', ic: b.ic || null, pic: b.pic || null, off: !!b.off, man: !!b.follow && b.follow !== 'o' } : null;   // 老闆：只有泡泡是這一件，身體照舊（點他＝聊聊、賣唱片）
      }).filter(Boolean);
      shop.state.bang = L1.length ? { rm: reduced(), list: L1 } : null;
    }

    // ---------------- v17 店裡多的那幾樣（dev/v17/SPEC.md；畫在 shop-props17.js）：x17(src)：src()→ { lock:{id,open,n,label}, tri:{done,label}, sofa, lamp, neon }｜null；每格讀一次填 shop.state.x17
    //   pet(n)：對決裡跟著你的店貓（1＝坐在你腳邊、2＝跳上桌幫你擋、0＝沒有；duel.js 叫）
    var X17 = { src: null, pet: 0, petAt: 0 };
    function x17Tick() {
      if (!shop) return;
      var s = null;
      if (X17 && X17.src) { try { s = X17.src(); } catch (e) { console.error(e); } }
      if (X17.pet) s = s || {};
      shop.state.x17 = s ? Object.assign({ rm: reduced(), pet: X17.pet, petAt: X17.petAt }, s) : null;
    }

    // ---------------- v9 盆栽養成（dev/v9/SPEC.md §4）：plant(src)：src()→ 畫面要的樣子（ui.js plantNow：階段、乾濕、花苞顏色、現在點不點得到、頭上的泡泡與動畫）｜null
    //   （開關關著、新帳號還沒解鎖＝null）。每格讀一次填 shop.state.plant；畫在 shop-props.js 盆栽那一段（只有 id 'plant' 那一盆讀它）。沒有＝原本的畫法，一格不差
    var PLT = { src: null };
    function plantTick() {
      if (!shop) return;
      var s = null;
      if (PLT && PLT.src) { try { s = PLT.src(); } catch (e) { console.error(e); } }   // PLT 還沒建好（第一次 mountShop 比這一段早跑）＝沒有來源
      shop.state.plant = s || null;
    }

    // ---------------- 公開 API
    var WALK = {};   // id → { to, done }：最後一次 walk 的終點（finish 用）
    var stage = {
      version: '4.0',
      get shopId() { return L.id; },
      get layout() { return L; },
      get canvas() { return shop && shop.canvas; },
      get shop() { return shop; },
      host: host,
      onAction: opts.onAction || null,
      onTapAny: opts.onTapAny || null,
      ALIAS: ALIAS,
      load: function (id, o) {
        o = o || {};
        return loadLayout(id, opts.layoutBase).then(function (layout) {
          if (destroyed) return stage;
          stage.clearStamps(); TT.floor = null; ttReset(); TAGS = {}; WALK = {}; focusPrev = null;
          shop.destroy(); mountShop(layout);
          return camera(o.camera || 'full', { ms: 0, screen: o.screen }).then(function () { return stage; });
        });
      },
      camera: camera,
      cameraName: function () { return camName; },
      put: function (id, key, spr) {
        if (spr != null && spr !== undefined) shop.sprite(id, spr);
        var k = spotName(id, key);
        if (k == null) { if (key != null && typeof console !== 'undefined') console.warn('[stage] unknown spot', id, key); return stage; }
        shop.put(id, k, spr);
        return stage;
      },
      walk: function (id, keys, spd) {
        var path = [].concat(keys || []).map(function (k) { return spotName(id, k); }).filter(function (k) { return k != null; });
        var pr = shop.walk(id, path, spd), w = { to: path.length ? path[path.length - 1] : null, done: !path.length };
        WALK[id] = w; FOL.id = id;
        if (pr && typeof pr.then === 'function') pr.then(function () { w.done = true; });   // 只接成功：嚴格模式走不到的 reject 照樣冒出來
        return pr;
      },
      // 走過去、最多花 maxS 秒：近的照 spd 走，遠的（繞家具 3 秒那種）走快一點（v143 試玩：逛五、六箱都在等走路）
      walkIn: function (id, keys, spd, maxS) {
        var at = shop.pos(id), v = spd || 36, pts = at && !at.outside ? routeOf([at.x, at.y], keys) : [], len = 0;
        for (var i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        return stage.walk(id, keys, Math.max(v, len / Math.max(0.3, maxS || 1.3) / (L.walkK || 2)));
      },
      // ⏩／點一下快轉（SPEC-v4 §2.3.2）：把這個人正在走的那段直接放到終點（shop.put 會 resolve 那個 walk Promise），姿勢回 null
      finish: function (id) {
        var w = WALK[id];
        if (!w || w.done || w.to == null || !shop) return stage;
        w.done = true; shop.put(id, w.to); shop.pose(id, null);
        return stage;
      },
      // 只收 p、o、f、q1、q2：活店走動槽（w1–w3，閒逛的熟客與路人）不快轉——他們照自己的步調走，⏩ 不會把人瞬移到停留點（SPEC-H §4.3）
      finishAll: function () { ['p', 'o', 'f', 'q1', 'q2'].forEach(function (id) { stage.finish(id); }); return stage; },
      // 讓 id 面向 other（人、spot 名或 [x,y]）
      faceTo: function (id, other) {
        var a = shop.pos(id), b = null;
        if (Array.isArray(other)) b = { x: other[0], y: other[1] };
        else if (other != null) { b = shop.pos(other); if (!b) { var k = spotName(id, other); if (k && (L.spots || {})[k]) b = { x: L.spots[k][0], y: L.spots[k][1] }; } }
        if (a && b && Math.round(b.x) !== Math.round(a.x)) shop.flip(id, b.x < a.x);
        return stage;
      },
      hide: function (id, on) { shop.hide(id, on); return stage; },
      sil: function (id, on) { shop.sil(id, on); return stage; },
      sprite: function (id, spr) { shop.sprite(id, spr); return stage; },
      has: function (id) { return shop.has(id); },
      pos: function (id) { return shop.pos(id); },
      // 12-10 店主試玩回饋六：外殼給 stage.tapSay（回 true＝這一句要等玩家點才收）時，計時的台詞泡泡（不是聊天泡泡、ms 不是 0）改成等點（shop.js o.wait）。
      //   沒給 tapSay（測試頁、模型頁）＝照舊計時
      say: function (id, text, o) {
        if (text && !(o && (o.chat || o.wait || o.ms === 0)) && typeof stage.tapSay === 'function') {
          var w = false; try { w = !!stage.tapSay(id, text, o || {}); } catch (e) { console.error(e); }
          if (w) { var tap0 = o && o.onTap; o = Object.assign({}, o || {}, { wait: true, onTap: function (el) { stage.waitTapAt = Date.now(); if (typeof tap0 === 'function') tap0(el); } }); }   // v12：什麼時候被點掉的（ui.js onStageAction：同一下不要順便點到後面的箱子）
        }
        if (text && !(o && o.chat) && typeof stage.sayFit === 'function' && stage.sayFit()) o = Object.assign({}, o || {}, { fit: true });   // v143 S-18：泡泡旁邊放不下就收窄、留在舞台框裡（shop.js o.fit；ui.js 只在新牌桌給 true）
        return shop.say(id, text, o);
      },
      pose: function (id, name, ms) {
        if (ms == null && (name === 'atk' || name === 'hurt')) ms = 200;
        shop.pose(id, name, ms);
        return stage;
      },
      emote: function (id, kind, ms) { shop.emote(id, kind, ms); return stage; },
      mood: function (k, ms) { k = MOOD[k] ? k : null; clearTimeout(moodT); if (k !== mood) { mood = k; moodLook(); } if (mood && ms > 0) moodT = setTimeout(function () { mood = null; moodLook(); }, ms); return stage; },
      door: function (mode, o) { shop.door(mode, (mode === 'open' || mode === 'swing') && !(o && o.quiet) ? function () { sfx('bell'); } : null); return stage; },   // o.quiet：門照晃、不響鈴（開頭旁白已經響過）
      play: function (on) { shop.play(on); return stage; },
      // 第 I 波 §4.3：櫃檯唱盤的封面＝正在放的那張（key＝卡 id；null／不認得＝回 layout 寫死的那張）；熱點「正在放：《專輯》」跟著換。沒有櫃檯（你家）＝不做
      setNow: function (key) {
        if (!shop) return stage;
        var pr = (L.props || []).filter(function (o) { return o.type === 'counter' && o.now; })[0]; if (!pr) return stage;
        var cards = opts.cards || W.DipLabCards || {}, k = key && cards[key] ? key : null;
        if ((shop.state.now || null) === k) return stage;
        shop.state.now = k;
        var id = k || pr.now, cd = cards[id], hl = typeof shop.hotList === 'function' ? shop.hotList() : [];
        hl.forEach(function (h) { if (h.id === 'now') { h.action = 'wall-record:' + id; h.label = '正在放：' + (cd ? cd.album : ''); } });
        return stage;
      },
      nowKey: function () { return (shop && shop.state.now) || null; },
      dim: function (k) { shop.dim(k); return stage; },
      flash: function (color, ms) { shop.flash(color, ms); return stage; },
      // 名牌：記下來（頭頂屬性方塊出現時暫時收起、收方塊時還原）
      tag: function (id, text, side, lr) {
        TAGS[id] = text ? [text, side, lr] : null;
        if (text && (id === 'f' || id === 'p') && TT.badges[sideOf(id)]) { shop.untag(id); return null; }
        return shop.tag(id, text, side, lr);
      },
      untag: function (id) { if (id == null) TAGS = {}; else delete TAGS[id]; shop.untag(id); return stage; },
      float: function (id, text, cls) { return shop.float(id, text, cls); },
      hop: function (id, ms, h) { return shop.hop ? shop.hop(id, ms, h) : null; },   // v12 P-5：升級選完，人物小跳一下
      anchor: function (id) { return shop.anchor(id); },
      hotRect: function (id) { return shop.hotRect(hotId(id)); },
      highlight: function (list) { shop.highlight(list || []); return stage; },
      labels: function (map) { if (shop.labels) shop.labels(map || null); return stage; },   // v12：市集時點島台那一箱，頭上小籤寫攤位名（{'bin:classical':'錄音室'}；null＝照舊）
      // 第 I 波 I-3a 市集：島台小道具的來源（見上面 isleTick）；null＝收掉。isleState()＝現在畫的（測試、截圖用；沒有＝null）
      isle: function (src) { ISL.src = typeof src === 'function' ? src : null; ISL.key = ''; if (shop && !ISL.src) shop.state.isle = null; return stage; },
      // v8 盲選：牛皮紙小包的來源（見上面 blindTick）；null＝收掉。blindState()＝現在畫的（測試用；沒有＝null）
      blind: function (src) { BLD.src = typeof src === 'function' ? src : null; if (shop && !BLD.src) shop.state.blind = null; return stage; },
      // v9 盆栽養成：那一小盆的來源（見上面 plantTick）；null＝收掉（變回原本的畫法）。plantState()＝現在畫的（測試用；沒有＝null）
      plant: function (src) { PLT.src = typeof src === 'function' ? src : null; plantTick(); return stage; },
      plantState: function () { return (shop && shop.state.plant) || null; },
      // v16 牆上的頂點名盤：來源（見上面 wallTick）；null＝照店面資料。wallState()＝現在畫的（測試用）
      wall: function (src) { WAL.src = typeof src === 'function' ? src : null; wallTick(); return stage; },
      // v16 店裡的「！」：來源（見上面 bangTick）；null＝收掉。bangState()＝現在畫的（測試用；沒有＝null）
      // v212 寫死的座標（泡泡尖角指的那一格）換成拉長之後的；沒拉長＝原樣
      lift: function (a) { var q = L.lift, K = L.stretch; return !q || !K ? a : [a[0], a[1] + (a[1] >= K.d ? q.d : a[1] >= K.c - 28 ? q.c : 0)]; },
      bang: function (src) { BNG.src = typeof src === 'function' ? src : null; bangTick(); return stage; },
      bangState: function () { return (shop && shop.state.bang) || null; },
      bangXY: function (b) { return shop ? bangXY(b) : null; },   // v167：還沒畫出來也問得到（留下來的人挑位置時避開）
      wallState: function () { return (shop && shop.state.wall) || null; },
      // v17 櫃子、木箱、沙發、檯燈、霓虹燈：來源（見上面 x17Tick）；null＝收掉。x17State()＝現在畫的（測試用）
      x17: function (src) { X17.src = typeof src === 'function' ? src : null; x17Tick(); return stage; },
      pet: function (n) { X17.pet = n | 0; X17.petAt = shop ? shop.state.rt : 0; x17Tick(); return stage; },
      x17State: function () { return (shop && shop.state.x17) || null; },
      blindState: function () {
        var B = shop && shop.state.blind; if (!B) return null;
        if (B.bub) return { bin: B.bin, rm: !!B.rm, n: B.n, prop: null, rect: null, bub: true };   // v164：來客畫面改冒一顆泡泡（bangState 的 bang-blind），箱子上不畫小紙包
        var o = (L.props || []).filter(function (p) { return p.type === 'blindPack' && (!p.crate || p.crate === B.bin); })[0] || null;
        //   v8.2 S2：兩包＝第二包畫在左後方（shop-props blindPack：x −11、低 1 格）→ rect 包住兩包
        var two = B.n > 1, ty = o ? (o.top != null ? o.top : o.y - 12) : 0;
        return { bin: B.bin, rm: !!B.rm, n: two ? 2 : 1, prop: o ? o.id || o.type : null, rect: o ? (two ? [o.x - 11, ty, 25, 13] : [o.x, ty, 14, 12]) : null };
      },
      isleState: function () {
        var I = shop && shop.state.isle; if (!I) return null;
        return { cells: I.cells.map(function (c) { return { hot: c.hot, kind: c.kind, went: c.went, open: c.open, slip: c.slip, icon: !!c.rows, prop2: !!c.prop2 }; }),
          doc: I.doc ? { hot: I.doc.hot, attr: I.doc.attr, kind: I.doc.kind || null } : null, gacha: I.gacha ? { hot: I.gacha.hot, phase: I.gacha.phase, kind: I.gacha.kind || null } : null, cups: I.cups ? I.cups.kinds.slice() : null,
          slips: I.slips ? { hot: I.slips.hot, total: I.slips.total, faces: I.slips.faces.slice(), anim: I.slips.flipAt.map(function (t) { return t != null; }) } : null };
      },
      // 箱子（SPEC-v4 §2.3.5、§2.3.8）：從 layout 讀；focus／unfocus＝抽屜開著時把那一箱留在畫面上
      bins: function () {
        return (L.props || []).filter(function (o) { return o.bin && o.bin.key; }).map(function (o) {
          return { key: o.bin.key, hotId: 'bin:' + o.bin.key, label: o.bin.label || '', stand: (o.bin.stand || []).slice(), propId: o.id };
        });
      },
      focus: focus,
      following: followOn,
      unfocus: unfocus,
      hotspots: function () { return shop.hotspots(); },
      hitAt: function (cx, cy) { return shop.hitAt ? shop.hitAt(cx, cy) : null; },   // 畫面上這一點底下是哪個熱點（econ.js：抽屜開著時點另一箱）
      tap: function (id, o) { return shop.tap(hotId(id), o); },
      reveal: function (ms) { shop.reveal(ms); return stage; },
      spotlight: function (id, text) { return shop.spotlight(id ? hotId(id) : null, text); },
      interact: function (mode) { interactMode = mode || 'all'; customAllow = null; applyInteract(); return stage; },
      allow: function (f) { customAllow = matcher(f); applyInteract(); return stage; },
      legacy: function (name, id) {
        if (name == null) return null;
        var s = String(name), g = id ? String(id).charAt(0) : (s.indexOf('.') > 0 ? s.charAt(0) : ''), k = s.indexOf('.') > 0 ? s.slice(s.indexOf('.') + 1) : s;
        return spotName(g || 'p', k);
      },
      spot: function (name) { var s = (L.spots || {})[name]; return s ? s.slice() : null; },
      view: function () { return shop.view(); },
      camCssH: function (name, o) { return camCssH(name, o); },
      // 地板往下延伸幾 CSS px（V03：高螢幕序章，店景下面不留白；鏡頭看到店的最下面時才畫）→ 回畫出來的
      floorExt: function (px) { return shop && typeof shop.floorExt === 'function' ? shop.floorExt(px) : 0; },
      cssOf: function (x, y) { return shop.hostCss(x, y); },
      bump: function () { shop.bump(); return stage; },
      // ---- 活店（SPEC-H §11.3）
      addHot: function (h) {
        if (!h || typeof h.id !== 'string') return stage;
        DYN[h.id] = Object.assign({}, h);
        if (shop && typeof shop.addHot === 'function') shop.addHot(DYN[h.id]);
        return stage;
      },
      removeHot: function (id) { delete DYN[id]; if (shop && typeof shop.removeHot === 'function') shop.removeHot(id); return stage; },
      back: function (id, on) { if (shop && typeof shop.back === 'function') shop.back(id, on); else if (shop && typeof shop.dir === 'function') shop.dir(id, on === false ? 'front' : 'back'); return stage; },
      camRect: function (name, o) { return camRect(name, o); },
      route: function (from, to) { return routeOf(from, to); },
      crowdStops: crowdStops,
      crowdVia: function () { var c = L.crowd && L.crowd.via; return c ? JSON.parse(JSON.stringify(c)) : null; },
      crowdGuest: function () { var g = L.crowd && L.crowd.guest; return g ? { in: (g.in || []).slice(), out: (g.out || []).slice() } : null; },
      crowdConf: function () { return L.crowd ? JSON.parse(JSON.stringify(L.crowd)) : null; },
      // ---- 進／出對決的舞台部分（SPEC-v2 §3.7，選用；「！」與黑條由 fx.encounterFx 負責，這裡只管走位與鏡頭，兩者同時跑）
      // o: { foe: sprite, ms = 600, walkSpeed = 96 }。他走到 duelE、你走到 duelP、老闆回櫃檯，同時鏡頭推近成橫條。
      duelIn: function (o) {
        o = o || {};
        if (o.foe != null) shop.sprite('f', o.foe);
        var sp = o.walkSpeed || 96, jobs = [], ms0 = o.ms == null ? 600 : o.ms;
        [['f', 'duelE'], ['p', 'duelP'], ['o', (L.spots || {}).ref ? 'ref' : 'counter']].forEach(function (x) {
          var id = x[0], to = x[1], at = shop.pos(id), s = (L.spots || {})[to];
          if (!s) return;
          if (!at || at.hidden || !shop.has(id)) { if (id !== 'o' || shop.has('o')) shop.put(id, to); return; }
          if (Math.round(at.x) === s[0] && Math.round(at.y) === s[1]) return;
          // 繞過家具的路比直線長：走快一點，鏡頭推近收完時三個人都已經站定（盤面一出來就不會還有人在走）
          var v = sp;
          if (typeof shop.route === 'function' && !at.outside) {
            // shop.route 回 []（或舊版 null）＝走不到：路長用直線距離估，照常 walk（walk 自己走退路，SPEC-v4 §2.4.5）
            var rt = shop.route([at.x, at.y], to); if (!rt || !rt.length) rt = [[s[0], s[1]]];
            var pts = [[at.x, at.y]].concat(rt), len = 0;
            for (var i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
            v = Math.max(sp, len / Math.max(0.25, ms0 * 0.6 / 1000) / (L.walkK || 2) / speed());
          }
          jobs.push(shop.walk(id, at.outside ? ['door', to] : [to], v));
        });
        stage.interact('duel');
        jobs.push(camera('strip', { ms: o.ms == null ? 600 : o.ms }));
        return Promise.all(jobs).then(function () { if (shop) setFlips(); return stage; });
      },
      duelOut: function (o) {
        o = o || {};
        shop.untag(); ['f', 'p'].forEach(function (id) { shop.say(id, null); shop.emote(id, null); });
        ttReset(); shop.flip('p', false);
        stage.interact(o.interact || 'scene');
        return camera(o.camera || 'full', { ms: o.ms == null ? 600 : o.ms, screen: o.screen || 'scene' }).then(function () { return stage; });
      },
      // ---- 舊 Stage 相容（ui.js v1 的呼叫）
      anger: function (on, id) { shop.emote(id || 'f', on ? 'anger' : null); return stage; },
      notes: function (on) { shop.play(!!on); return stage; },
      busy: function (on) { shop.pose('o', on ? 'busy' : null); return stage; },
      dig: function (id, on) { shop.pose(id, on ? 'dig' : null); return stage; },
      show: function (id, on) { shop.hide(id, !on); return stage; },
      foe: function (spr) { shop.sprite('f', spr); return stage; },
      setSprite: function (id, spr) { shop.sprite(id, spr); return stage; },
      actor: function (id) { return shop.anchor(id); },
      cls: function (id, c, on) { shop.pose(id, on ? c : null); return stage; },
      stamp: function (text, sub, cls, ms) {
        var s = D.createElement('div'); s.className = 'ds-stamp' + (cls ? ' ' + cls : '');
        s.textContent = text; if (sub) { var sm = D.createElement('small'); sm.textContent = sub; s.appendChild(sm); }
        host.appendChild(s); stamps.push(s);
        if (ms) T(function () { s.style.transition = 'opacity .35s'; s.style.opacity = '0'; T(function () { s.remove(); }, 400); }, ms / speed());
        return s;
      },
      clearStamps: function () { stamps.forEach(function (s) { s.remove(); }); stamps = []; return stage; },
      unmount: function () {   // 舊介面：v2 舞台常駐，不拆；只收掉暫時的東西
        stage.clearStamps(); shop.untag(); shop.highlight([]);
        ['p', 'f', 'o'].forEach(function (id) { shop.say(id, null); shop.pose(id, null); shop.emote(id, null); });
        ['w1', 'w2', 'w3'].forEach(function (id) { shop.say(id, null); shop.emote(id, null); });   // 活店走動槽：收泡泡與頭上圖示（姿勢不動，翻箱的照翻）
        return stage;
      },
      destroy: function () {
        destroyed = true; ttReset(); timers.forEach(clearTimeout); clearTimeout(rzT);
        W.removeEventListener('resize', onResize); if (W.visualViewport) W.visualViewport.removeEventListener('resize', onResize); timers = []; stage.clearStamps(); if (shop) shop.destroy(); shop = null; }
    };

    // 唱盤區 API 掛到 stage 上（duel.js 有就用、沒有就退回 pose／float）
    Object.keys(turntable).forEach(function (k) { stage[k] = turntable[k]; });
    mountShop(L0);
    // 預設三人：老闆在櫃檯（layout.actors）、你、他（選填）
    if (opts.p) stage.put('p', opts.p, 'player');
    if (opts.f) stage.put('f', opts.f, opts.fSpr || 'e0');
    return camera(opts.camera || 'full', { ms: 0, screen: opts.screen }).then(function () { return stage; });
  }

  W.DipLabStage = { mount: mount, loadLayout: loadLayout, fitCamera: fitCamera, stretchLayout: stretchLayout, pickCamera: pickCamera, ALIAS: ALIAS, PANEL_MIN: PANEL_MIN, INTERACT: INTERACT, version: '4.0' };
})();

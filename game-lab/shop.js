/* shop.js：DipShop 像素唱片行渲染器（核心）。SPEC-v2 §5。
 *
 * 兩種畫法（DipShop.mount 看 layout 決定）：
 *   斜俯視 3/4（本店 dip，layout.projection＝'oblique34'；店主 2026-11-07 看過路線 P2：「我覺得這個背景製作的還不錯」）：
 *     292×322 美術格，x＝寬、y＝地板前緣（越下越近）、高度直接往上減；1 美術格＝k 裝置 px（390 寬 @3 → k≈4，非整數、每個矩形各自四捨五入）。
 *     封面與中文字用裝置解析度；地板＋後牆、每個靜態道具、打光都烤成快取，每格只畫會動的東西。道具在 shop-props.js 用 DipShop.defO 註冊。
 *     人：window.DipLabChars 有就用它畫；沒有就用原本的 16×16 Q 版小人（dip-character.js avatarRows／ui.js LAB_SPR）×3（48 格高），加 1 格深色描邊。
 *     走位會繞過家具（layout.nav 路點＋道具的地面範圍）。
 *   格子版（basement、taipei 地圖）：1 場景像素 = 1 小人像素，整數倍率 ×3（下面的 mountGrid；細格子 layout.fine 也還認得）。
 *
 *   var shop = DipShop.mount(hostEl, layoutJSON, {
 *     cards: { id: { localCover, coverUrl, artist, album } },  // 牆上唱片、箱子、正在放
 *     coverBase: './',                                         // localCover 相對路徑的基準
 *     sprites: { owner: rows, e0: rows } | function () {},    // 小人（dip-character.js 的列格式）
 *     spritePal: PIX_PAL, onAction: function (action, hot) {}
 *   });
 *   shop.put('p', 'door', rows) / walk('p', ['door','pay']) / say('o','「歡迎。」') / door('open')
 *   shop.setView({ y, h }) / tweenView({ y, h }, ms) / tag / untag / float / anchor / pose / emote / highlight / hotRect
 *   唱盤區（v3）：shop.arm(id, 'wind'|'throw'|'shield'|'up'|'flag'|'shrug'|null) / hold(id, what) / nudge(id, dx)
 *                 shop.state.fx（飛行唱片、火花、碎片、旗…，由 stage.js 的 clash() 每格填）/ state.decks / fast(on) / onTick(fn)
 *   朝向（v5 第五項，寶可夢黃版三向）：走路時 faceDir 自己算（往上走背面、往下正面、橫走側面＋左右翻＝鏡像，有遲滯）；
 *                 DipLabChars.DIRS 沒有 'side'（?chars=0、舊 chars.js）時橫走照第一步：正面左右翻。只有站、走有背面／側面，其他姿勢一律正面。
 *                 到站 0.2 秒後轉回正面（試聽桌 listen 例外：背面；layout.faceAt 可改，見 arriveDir）；
 *                 停著時叫 flip／pose／arm／hold 轉回正面、put 一律正面；shop.pos(id).dir／flip 給測試看；shop.dir(id, 'back') 劇本手動指定
 *   活店（SPEC-H §5、§11.3，斜俯視才有）：
 *     shop.addHot({ id, follow, rel, action, label, pri, noSparkle, minY, noLabel }) / removeHot(id)：執行期加跟著人走的熱點（不進 layout.hotspots）；
 *       minY＝那個人的腳底 y < minY 時 gone；noLabel＝點到、滑過、reveal 都不浮名牌；hotspots()／hotPoints()／pick()／tap() 照樣看得到
 *     shop.say(id, text, { wait:true, onTap, onClose })：等點的泡泡（.ds-say.wait；12-10 店主試玩回饋六）——不計時，玩家點一下才收（點泡泡＝收、點別處＝收而且照樣點到底下）；
 *       onTap(el)＝被玩家點掉；onClose(el)＝這個泡泡不見了（被點掉、被下一句換掉、say(id, null)）。
 *     shop.say(id, text, { chat:true, who, more, quote, src, ms, onTap, onClose })：聊天泡泡（.ds-say.chat）。第一行小字＝who；
 *       只有 more（還有下一句，右下角 ▼）的泡泡吃點擊（點＝onTap；Enter／空白鍵在它有焦點時也是），其他 pointer-events:none（點下去落到底下的封面）；
 *       舞台寬 ≤400 CSS px 時 max-width 150（quote 220），否則 260；quote＝字外加「」、下緣一行 src；夾在舞台框內；
 *       頭頂那塊蓋到 bin:*／rack:*／poster:*／feature／sale 任一熱點過半、而且身體旁（放得下的那一邊）擋得比較少 → 改放身體旁（.side）；
 *       o.sideIfCover 改門檻（預設 0.5）。chat 的 ms 不除動畫速度；沒給 ms＝不自動收；o.onClose(el)＝被收掉時（到時、換句、say(id, null)）
 *     opts.onTapAny(x, y, hit)：舞台任何一下點擊（有沒有點中熱點都算）先通知，那一下照常生效
 *     shop.back(id, on)：執行期背對鏡頭（跟 layout.actors 的 back 一樣；走路、拿東西也維持背面）
 *     shop.hold(id, { sleeve, carry:true })：carry＝隨手拿著（不舉起、不強迫正面、走路照轉向；背對鏡頭時畫在身體後面）
 *     pose 'talk'：DipLabChars 的說話比手勢（2 格）
 *
 * 道具在 shop-props.js 用 DipShop.defProp(type, spec) 註冊；店的配置是純 JSON（shops/*.json）。
 * 只掛 window.DipShop；不宣告 dip-character.js 的同名全域。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DipShop = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ===================================================================== 調色盤
  // 名字 → 色碼。店的 JSON 可以覆寫任何一格（不同店＝不同配色，同一套道具程式）。
  var DEFAULT_PAL = {
    // 小人與全站共用（dip-character.js PIX_PAL 的 17 色）
    k: '#111111', g: '#b8860b', r: '#c11628', b: '#1f5fae', w: '#ffffff', e: '#d8d8d8', d: '#888888',
    n: '#2e7d52', p: '#6a3fa0', o: '#e0851c', y: '#f0c75e', s: '#e8b48c', c: '#3fb6c9', t: '#c68642',
    u: '#8d5524', v: '#f6dcc4', m: '#e75480',
    line: '#1c120b',
    // 家具木頭（深→淺）
    wd0: '#2a1a10', wd1: '#452c1b', wd2: '#673f24', wd3: '#8a5730', wd4: '#ae7642', wd5: '#cf9a5e', wd6: '#e8c38c',
    // 牆（淺木板）
    wl0: '#8c6a44', wl1: '#b18c5c', wl2: '#c9a571', wl3: '#dbbb86', wl4: '#ecd3a5',
    // 地板
    fl0: '#3a2414', fl1: '#553620', fl2: '#6e4629', fl3: '#865733', fl4: '#9e6a3f',
    // 夜、雨、玻璃
    nt0: '#0d1220', nt1: '#18223a', nt2: '#27385a', nt3: '#456189', nt4: '#88a8d0', nt5: '#cfe0f2',
    // 金屬、塑膠
    mt0: '#1f1f24', mt1: '#36363e', mt2: '#55555f', mt3: '#83838e', mt4: '#b9b9c2', mt5: '#e8e8ee',
    // 植物
    gr0: '#163a25', gr1: '#235c38', gr2: '#2e7d52', gr3: '#4ea468', gr4: '#8acb7c',
    // 紙、海報
    pp0: '#d9ccb0', pp1: '#efe5cf', pp2: '#fbf6ea',
    // 燈
    lt0: '#ffd27a', lt1: '#fff1c2',
    // 選取外框
    hi: '#ffffff', hi2: '#f0c75e', shade: '#000000'
  };
  // 封面縮圖 palette 模式用的量化色盤
  var COVER_EXTRA = ['#000000', '#2b2b2b', '#4a4a4a', '#6f6f6f', '#9a9a9a', '#c4c4c4', '#eeeeee', '#ffffff',
    '#5a1a14', '#8e2a1e', '#c94a2a', '#e8803a', '#f2b45a', '#f7e08a', '#cbbf6a', '#7e7a2e',
    '#1e3a1e', '#3e6e3a', '#7aa858', '#1a2a4a', '#2c5a9a', '#5a8ad0', '#9ac4ec', '#3a2060',
    '#7a4aa8', '#c47ab8', '#e8a0a8', '#f4cfb0', '#c08a64', '#7a4a2e', '#3a2418', '#e0d4b8'];

  var BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bayer(x, y) { return BAYER4[(y & 3) * 4 + (x & 3)] / 16; }
  function hexRGB(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function seeded(seed) {   // mulberry32
    var a = 0; for (var i = 0; i < String(seed).length; i++) a = (a * 31 + String(seed).charCodeAt(i)) | 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  function reducedMotion() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } }

  // ===================================================================== 3×5 像素字（招牌、箱子標籤）
  var GLYPH = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '1000111011101011000110001', N: '10011101101110011001', O: '010101101101010',
    P: '111101111100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101010010', W: '1000110001101011101110001', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
    '4': '101101111001001', '5': '111100110001110', '6': '011100110101010', '7': '111001010010010', '8': '010101010101010',
    '9': '010101011001110', '-': '000000111000000', '/': '001001010100100', '.': '000000000000010', '!': '010010010000010',
    '?': '110001010000010', '&': '010101010101011', "'": '010010000000000', ':': '000010000010000', ' ': '000000000000000',
    '♪': '011010010110110', '+': '000010111010000', '#': '101111101111101'
  };

  // 像素手指（教學聚光與 tutorial.js 共用，9×9）
  var HAND = ['...kk....', '..kwwk...', '..kwwk...', '..kwwkkk.', '.kkwwwwwk', 'kwkwwwwwk', 'kwwwwwwwk', '.kwwwwwk.', '..kkkkk..'];
  // 頭上小圖示（舞台畫，不用 emoji 字元）
  var EMOTE = {
    anger: ['.r...r.', 'rr...rr', '.......', '.......', '.......', 'rr...rr', '.r...r.'],
    angerB: ['.......', '..r.r..', '.rr.rr.', '.......', '.rr.rr.', '..r.r..', '.......'],
    note: ['..kk', '..kk', '..k.', '..k.', 'kkk.', 'kkk.'],
    record: ['.kkk.', 'kkkkk', 'kkrkk', 'kkkkk', '.kkk.'],
    excl: ['.rr.', '.rr.', '.rr.', '.rr.', '....', '.rr.'],
    sweat: ['.c.', 'ccc', 'ccc', '.c.'],
    tea: ['.d..d.', '..d..d', 'kkkkk.', 'kwwwkk', 'kwwwk.', '.kkk..'],
    dots: ['k.k.k']
  };

  // ===================================================================== 畫筆（全部整數座標）
  function Painter(ctx, pal) {
    var P = {
      ctx: ctx, pal: pal,
      col: function (c) { return c == null ? null : (c.charAt(0) === '#' || c.indexOf('rgb') === 0) ? c : (pal[c] || '#ff00ff'); },
      rect: function (x, y, w, h, c) { if (w <= 0 || h <= 0 || c == null) return; ctx.fillStyle = P.col(c); ctx.fillRect(x | 0, y | 0, w | 0, h | 0); },
      px: function (x, y, c) { P.rect(x, y, 1, 1, c); },
      hl: function (x, y, n, c) { P.rect(x, y, n, 1, c); },
      vl: function (x, y, n, c) { P.rect(x, y, 1, n, c); },
      frame: function (x, y, w, h, c) { P.hl(x, y, w, c); P.hl(x, y + h - 1, w, c); P.vl(x, y, h, c); P.vl(x + w - 1, y, h, c); },
      box: function (x, y, w, h, fill, line) { P.rect(x, y, w, h, fill); if (line) P.frame(x, y, w, h, line); },
      dither: function (x, y, w, h, c, level, ox, oy) {
        ctx.fillStyle = P.col(c); ox = ox || 0; oy = oy || 0;
        for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) if (bayer(x + i + ox, y + j + oy) < level) ctx.fillRect(x + i, y + j, 1, 1);
      },
      ellipse: function (cx, cy, rx, ry, c) {
        ctx.fillStyle = P.col(c);
        for (var j = -ry; j <= ry; j++) { var hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / ((ry + 0.5) * (ry + 0.5))))); if (hw > 0 || j === 0) ctx.fillRect(cx - hw, cy + j, hw * 2 + 1, 1); }
      },
      ring: function (cx, cy, rx, ry, c) {
        ctx.fillStyle = P.col(c); var last = null;
        for (var a = 0; a < 360; a += 2) { var x = Math.round(cx + rx * Math.cos(a * Math.PI / 180)), y = Math.round(cy + ry * Math.sin(a * Math.PI / 180)); var k = x + ',' + y; if (k !== last) { ctx.fillRect(x, y, 1, 1); last = k; } }
      },
      textW: function (s) { s = String(s).toUpperCase(); var w = 0; for (var i = 0; i < s.length; i++) w += ((GLYPH[s.charAt(i)] || GLYPH['?']).length / 5) + 1; return Math.max(0, w - 1); },
      text: function (s, x, y, c, k) {
        s = String(s).toUpperCase(); ctx.fillStyle = P.col(c); k = k || 1;
        var cx = x;   // 可變寬：3、4、5 格寬的字（M、N、W 用寬字）
        for (var i = 0; i < s.length; i++) { var g = GLYPH[s.charAt(i)] || GLYPH['?'], gw = g.length / 5; for (var b = 0; b < g.length; b++) if (g.charAt(b) === '1') ctx.fillRect(cx + (b % gw) * k, y + ((b / gw) | 0) * k, k, k); cx += (gw + 1) * k; }
        return cx - x - k;
      },
      // 小人／圖示：rows 是字母陣列，sp 是字母→色碼（PIX_PAL 格式）；o.k＝每格幾個場景像素（細格子世界 ×5）
      sprite: function (rows, x, y, sp, o) {
        o = o || {}; var w = rows[0].length, k = o.k || 1;
        for (var j = 0; j < rows.length; j++) {
          var row = rows[j];
          for (var i = 0; i < w; i++) {
            var ch = row.charAt(o.flip ? w - 1 - i : i); if (ch === '.' || ch === ' ' || !ch) continue;
            ctx.fillStyle = o.sil ? (o.sil === true ? '#0b0f1a' : o.sil) : ((sp && sp[ch]) || pal[ch] || '#ff00ff');
            ctx.fillRect(x + i * k, y + j * k, k, k);
          }
        }
      },
      img: function (cv, x, y, w, h) { if (cv) ctx.drawImage(cv, x | 0, y | 0, w || cv.width, h || cv.height); },
      shadow: function (x, y, w, lvl) { P.dither(x, y, w, 1, 'shade', lvl == null ? 0.5 : lvl); }
    };
    return P;
  }

  // ===================================================================== 道具註冊表
  var PROPS = {};
  // spec: { layer:'wall'|'floor'|'stand'|'ceiling'|'front', box(o)->[x,y,w,h], base(o)->y, draw(P,o,S), lights(o)->[], hots(o,S)->[] }
  function defProp(type, spec) { PROPS[type] = spec; }
  function propBox(o) { var sp = PROPS[o.type]; return (sp && sp.box) ? sp.box(o) : [o.x, o.y, o.w || 8, o.h || 8]; }
  function propBase(o) { if (o.base != null) return o.base; var sp = PROPS[o.type]; if (sp && sp.base) return sp.base(o); var b = propBox(o); return b[1] + b[3]; }
  function propLayer(o) { return o.layer || (PROPS[o.type] && PROPS[o.type].layer) || 'stand'; }

  // ===================================================================== 封面 → 像素封面
  var coverCache = {};
  // v185 小畫布放在一般記憶體（willReadFrequently），不佔 iPhone 的顯示記憶體：小人、封面、會動的道具。系統把顯示記憶體收走時這些不會變空白
  var SOFT = { willReadFrequently: true };
  function dropCv(cv) { if (cv) { cv.width = 0; cv.height = 0; } }   // 用完馬上還：iOS 等垃圾回收才還，畫布記憶體會越積越多
  function nearestFn(palHex) {
    var P = palHex.map(hexRGB);
    return function (r, g, b) {
      var best = 0, bd = 1e9;
      for (var i = 0; i < P.length; i++) { var dr = r - P[i][0], dg = g - P[i][1], db = b - P[i][2]; var d = dr * dr * 0.30 + dg * dg * 0.59 + db * db * 0.11; if (d < bd) { bd = d; best = i; } }
      return P[best];
    };
  }
  var coverNearest = null;
  function pixelateCover(img, size, mode) {
    var S4 = size * 4, big = document.createElement('canvas'); big.width = big.height = S4;
    var bx = big.getContext('2d', { willReadFrequently: true }); bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = 'high';
    // 先縮到中間尺寸再縮到 4 倍、自己做 4×4 平均：瀏覽器之間結果一致
    var mid = document.createElement('canvas'); mid.width = mid.height = Math.max(S4, 64);
    var mx = mid.getContext('2d'); mx.imageSmoothingEnabled = true; mx.imageSmoothingQuality = 'high';
    mx.drawImage(img, 0, 0, mid.width, mid.height); bx.drawImage(mid, 0, 0, S4, S4);
    var src = bx.getImageData(0, 0, S4, S4).data;   // 跨來源沒 CORS 會丟 SecurityError，由呼叫端接
    var out = document.createElement('canvas'); out.width = out.height = size;
    var ox = out.getContext('2d', SOFT), od = ox.createImageData(size, size), d = od.data;
    if (!coverNearest) coverNearest = nearestFn(COVER_EXTRA);
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
      var r = 0, g = 0, b = 0;
      for (var j = 0; j < 4; j++) for (var i = 0; i < 4; i++) { var k = ((y * 4 + j) * S4 + (x * 4 + i)) * 4; r += src[k]; g += src[k + 1]; b += src[k + 2]; }
      r /= 16; g /= 16; b /= 16;
      var l = (r + g + b) / 3; r = l + (r - l) * 1.25; g = l + (g - l) * 1.25; b = l + (b - l) * 1.25;
      r = (r - 128) * 1.08 + 128; g = (g - 128) * 1.08 + 128; b = (b - 128) * 1.08 + 128;
      var q;
      if (mode === 'palette') q = coverNearest(r, g, b);
      else if (mode === 'poster') { var L = 5, st = 255 / (L - 1), th = (bayer(x, y) - 0.5) * st * 0.6; q = [r, g, b].map(function (v) { return clamp(Math.round((v + th) / st) * st, 0, 255); }); }
      else q = [r, g, b].map(function (v) { return clamp(v, 0, 255); });
      var o = (y * size + x) * 4; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255;
    }
    ox.putImageData(od, 0, 0); dropCv(big); dropCv(mid);
    return out;
  }
  function loadCover(url, size, mode) {
    var key = url + '@' + size + ':' + mode;
    var c = coverCache[key];
    if (c) return c.cv;
    c = coverCache[key] = { cv: null };
    var img = new Image();
    var src = url;
    if (/^https?:/.test(url) && url.indexOf(location.origin) !== 0) {
      img.crossOrigin = 'anonymous';
      // 跟頁面上一般 <img>（no-cors）分開快取：同一網址先被 no-cors 載過時，Chrome 可能拿那份沒帶 ACAO 的快取來配 CORS 請求而報錯
      src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'px=1';
    }
    img.decoding = 'async';
    img.onload = function () { try { c.cv = pixelateCover(img, size, mode); } catch (e) { c.cv = null; c.failed = true; } };
    img.onerror = function () { c.failed = true; };
    img.src = src;
    return null;
  }

  // 高解析封面（牆上蓋的真封面）：原圖直接平滑縮到裝置像素，跟初版手繪封面一樣細。CORS 讀（?px=1），畫布不會被汙染。
  var hiCache = {};
  function loadHiCover(url, onload) {
    var c = hiCache[url];
    if (c) { if (!c.img && !c.failed && onload && c.cbs.indexOf(onload) < 0) c.cbs.push(onload); return c.img; }
    c = hiCache[url] = { img: null, failed: false, cbs: onload ? [onload] : [] };
    var img = new Image(), src = url;
    if (/^https?:/.test(url) && url.indexOf(location.origin) !== 0) { img.crossOrigin = 'anonymous'; src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'px=1'; }
    img.decoding = 'async';
    img.onload = function () { c.img = img; var cb = c.cbs; c.cbs = []; cb.forEach(function (f) { try { f(); } catch (_) {} }); };
    img.onerror = function () { c.failed = true; c.cbs = []; };
    img.src = src;
    return null;
  }

  // ===================================================================== 小人變形（倒下＝轉 90 度）
  function rotRows(rows) {   // 順時針轉 90 度：頭朝右躺下
    var h = rows.length, w = rows[0].length, out = [];
    for (var i = 0; i < w; i++) { var s = ''; for (var j = h - 1; j >= 0; j--) s += rows[j].charAt(i) || '.'; out.push(s); }
    return out;
  }

  // ===================================================================== 手臂姿勢（唱盤區，v3）
  // 小人 16 欄：右手在第 12 欄（第 9–10 列）。改格子畫出蓄力／出手／擋／舉高／舉旗；flip 之後自動朝對手。
  function armRows(rows, kind) {
    if (!kind || !rows || rows.length < 12 || rows[0].length < 16) return rows;
    var R = rows.map(function (r) { return r.split(''); }), sl = R[8][12], sk = R[9][12];
    if (sl === '.' || sk === '.') return rows;
    function put(c, r, ch) { if (R[r]) R[r][c] = ch; }
    if (/^(wind|show|throw|up|shield|flag)$/.test(kind)) { put(12, 9, '.'); put(12, 10, '.'); }
    if (kind === 'wind' || kind === 'show') { put(12, 7, sl); put(13, 6, sl); put(13, 5, sk); put(13, 4, sk); }
    else if (kind === 'throw') { put(13, 8, sl); put(14, 8, sl); put(15, 8, sk); }
    else if (kind === 'up') { put(12, 7, sl); put(13, 6, sl); put(13, 5, sl); put(13, 4, sk); put(13, 3, sk); }
    else if (kind === 'shield') { put(13, 8, sl); put(13, 9, sk); }
    else if (kind === 'flag') { put(12, 8, sl); put(13, 7, sl); put(14, 6, sk); }
    else if (kind === 'shrug') { put(3, 9, '.'); put(3, 10, '.'); put(2, 8, R[8][3]); put(2, 7, sk); put(12, 9, '.'); put(12, 10, '.'); put(13, 8, sl); put(13, 7, sk); }
    return R.map(function (r) { return r.join(''); });
  }
  // 手的位置（小人格，未 flip）：拿封套、唱片、大金盤、旗都畫在這裡
  var HANDAT = { wind: [13, 3], show: [14, 5], throw: [15, 8], up: [13, 2], shield: [13, 9], flag: [14, 5], shrug: [13, 6], none: [13, 10] };
  // 道具庫可以掛的掛勾（shop-props.js 填）：holdDraw(P, actor, hx, hy, K, S)＝手上拿的東西
  var HOOKS = {};
  function hook(name, fn) { HOOKS[name] = fn; }

  // ===================================================================== 掛載（格子版：地下室、台北地圖；本店 dip 走下面的斜俯視版）
  // 等點的泡泡（12-10 店主試玩回饋六「不要自動跳對話」）：say(id, text, { wait:true })＝不計時（ms 不看），停到玩家點一下才收。
  //   點泡泡本身＝收掉（那一下不算點舞台）；點別的地方＝也收掉、那一下照樣點到底下的東西（不擋操作；跟來客畫面的老闆提示同一套，店主 11-30）。
  //   泡泡出現後 WAIT_GUARD 內的點不算（叫出這一句的那一下、手指已經在半路上的那一下不會把它收掉）。▼ 用 ::before 畫，不進 textContent。
  //   drop()＝把這個泡泡拿掉（各版面自己的 dropMarks；被下一句換掉、say(id, null) 也會走 off 把監聽拿掉）。o.onTap(el)＝被玩家點掉的那一刻
  var WAIT_GUARD = 600;
  function waitBubble(m, o, drop) {
    var el = m.el, t0 = now(), gone = false;
    el.classList.add('wait'); el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0');
    var doc = el.ownerDocument || document;
    var off = function () { doc.removeEventListener('pointerdown', away, true); doc.removeEventListener('click', away, true); };
    var close = function () {
      if (gone) return; gone = true; off(); drop();
      if (typeof o.onTap === 'function') { try { o.onTap(el); } catch (e) { console.error(e); } }
    };
    function away(ev) {
      if (gone) return off();
      if (!el.isConnected) { gone = true; return off(); }
      if (now() - t0 < WAIT_GUARD || (ev && ev.target && el.contains(ev.target))) return;
      close();
    }
    var fire = function (ev) {
      if (ev) { if (ev.stopPropagation) ev.stopPropagation(); if (ev.preventDefault) ev.preventDefault(); }
      if (now() - t0 < WAIT_GUARD) return;
      close();
    };
    el.addEventListener('click', fire);
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') fire(ev); });
    el.addEventListener('pointerdown', function (ev) { if (ev.stopPropagation) ev.stopPropagation(); });   // 外殼看不到這一下（點泡泡＝收掉，不是點舞台）
    setTimeout(function () { if (!gone && el.isConnected) { doc.addEventListener('pointerdown', away, true); doc.addEventListener('click', away, true); } }, 0);
    m.offWait = function () { gone = true; off(); };
  }
  function mount(host, layout, opts) {
    return (layout && layout.projection === 'oblique34') ? mountOblique(host, layout, opts) : mountGrid(host, layout, opts);
  }
  function mountGrid(host, layout, opts) {
    opts = opts || {};
    var L = layout, W = L.size[0], H = L.size[1];
    var pal = Object.assign({}, DEFAULT_PAL, L.palette || {});
    var spritePal = Object.assign({}, opts.spritePal || {}), spritePal0 = spritePal;
    var world = document.createElement('canvas'); world.width = W; world.height = H;
    var wctx = world.getContext('2d', { willReadFrequently: true });
    var P = Painter(wctx, pal);
    var view = document.createElement('canvas'); view.className = 'ds-canvas';
    view.setAttribute('aria-hidden', 'true');
    var vctx = view.getContext('2d');
    var overlay = document.createElement('div'); overlay.className = 'ds-overlay';
    host.classList.add('ds-host'); host.innerHTML = ''; host.appendChild(view); host.appendChild(overlay);
    var state = { door: 'closed', playing: true, t: 0, rt: 0, frame: 0, spot: null, flash: null, reveal: 0, hover: null, hi: [], poke: {} };
    state.door = (L.ambience && L.ambience.door) || 'closed';
    if (L.ambience && L.ambience.playing === false) state.playing = false;
    var actors = {}, hots = [], destroyed = false, lightMap = null;
    var scale = 3, vx = 0, vy = 0, vw = W, vh = H, hostW = 0, devPx = 3;
    var cam = { y: 0, h: H, dev: null };
    var c0 = (L.cameras || {}).full; if (c0) { cam.y = c0.y; cam.h = c0.h; }
    var cardOf = function (id) { return (opts.cards && opts.cards[id]) || (opts.extraCards && opts.extraCards[id]) || null; };
    // ---------------- 背景圖層（route B：沿用初版描圖的牆面＋地板；家具全部是程式畫的道具）
    var bgImg = null, bgGrid = null, bgMode = opts.bgMode || (L.bg && L.bg.mode) || 'native';
    if (L.bg) {
      bgImg = new Image(); bgImg.decoding = 'async';
      bgImg.onload = function () {
        if (bgMode === 'grid') {   // 縮到場景格：每個場景像素 = 原圖 2.5×2.5 的平均
          var g = document.createElement('canvas'); g.width = W; g.height = H;
          var gx = g.getContext('2d'); gx.imageSmoothingEnabled = true; gx.imageSmoothingQuality = 'high';
          gx.drawImage(bgImg, 0, 0, W, H); bgGrid = g;
        }
        if (!destroyed) { try { render(); } catch (e) { console.error(e); } }
      };
      bgImg.src = (opts.bgBase || '') + L.bg.src;
    }
    function tagOn(id) { for (var i = 0; i < marks.length; i++) if (marks[i].kind === 'tag' && marks[i].id === id && marks[i].lr === 'T') return true; return false; }
    var coverMode = opts.coverMode || L.coverMode || 'raw';
    var sparkleOn = opts.sparkle !== false, allowFn = null;
    function spd() { var k = typeof opts.speed === 'function' ? opts.speed() : (opts.speed || 1); return k > 0 ? k : 1; }

    // ---------------- 封面
    function coverURL(id) {
      var c = cardOf(id); if (!c) return null;
      var u = c.localCover || c.coverUrl; if (!u) return null;
      if (c.localCover) { try { u = new URL(c.localCover, new URL(opts.coverBase || './', location.href)).href; } catch (_) {} }
      return u;
    }
    function cover(id, size) { var u = coverURL(id); if (!u) return null; return loadCover(u, size, coverMode); }

    var hiT = 0; function hiReady() { if (destroyed || hiT) return; hiT = setTimeout(function () { hiT = 0; if (!destroyed) { try { blit(); } catch (_) {} } }, 30); }
    // ---------------- 場景物件 S（給道具用）
    var S = {
      W: W, H: H, layout: L, pal: pal, state: state,
      get t() { return state.t; }, get rt() { return state.rt; }, get frame() { return state.frame; },
      cover: cover, card: cardOf, rand: seeded,
      // 高解析層（只在有背景圖的店：牆在背景圖裡，世界格只有家具）：道具 spec.hires(V, o, S) 直接畫到裝置像素
      hires: !!(L.bg && (L.bg.mode || 'native') === 'native' && opts.bgMode !== 'grid'),
      coverImg: function (id) { var u = coverURL(id); return u ? loadHiCover(u, hiReady) : null; },
      wallBase: (L.wall && L.wall.h != null) ? L.wall.h : 58,
      // 門、窗會呼叫：把站在門外的人畫在開口裡（clip）；o.sil＝隔著玻璃只看得到剪影
      drawOutside: function (P2, rect, o) {
        o = o || {};
        var list = Object.keys(actors).map(function (k) { return actors[k]; }).filter(function (a) { return !a.hidden && a.outside && a.rows; });
        if (!list.length) return;
        var c = P2.ctx; c.save(); c.beginPath(); c.rect(rect[0], rect[1], rect[2], rect[3]); c.clip();
        list.sort(function (a, b) { return a.y - b.y; }).forEach(function (a) { drawActor(P2, a, o.sil ? 'sil' : 'night'); });
        if (!o.sil) { c.fillStyle = 'rgba(13,18,40,0.38)'; c.fillRect(rect[0], rect[1], rect[2], rect[3]); }
        c.restore();
      }
    };

    // ---------------- 小人
    function rowsOf(spr) {
      if (!spr) return null;
      if (Array.isArray(spr)) return spr;
      var lib = typeof opts.sprites === 'function' ? opts.sprites() : opts.sprites;
      if (typeof spr === 'string' && lib && lib[spr]) return lib[spr];
      var sr = specRows(spr); if (sr) return sr;
      if (typeof opts.resolveSprite === 'function') { var r = opts.resolveSprite(spr); if (r) return r; }
      return null;
    }
    // 捏人存的 v2 spec（{ v:2, hair, top… }）：舊的 avatarRows 讀不懂、台北地圖上的你一直是預設的藍衣西裝頭。
    // 改用 DipLabChars 畫成同格式的字母圖（rows.pal＝這一張自己的配色；ax／ay＝腳底那格，高帽子會超出 16 列）
    function specRows(spr) {
      var CH = typeof window !== 'undefined' && window.DipLabChars;
      if (!CH || typeof CH.rows !== 'function' || typeof CH.isSpec !== 'function' || !spr || typeof spr !== 'object' || !CH.isSpec(spr)) return null;
      if (opts.noChars || L.noChars || /[?&]chars=0/.test(location.search)) return null;   // ?chars=0＝照舊字母圖（跟本店一樣）
      try {
        var R = CH.rows(spr, 'idle', 0), rows = R.rows.slice();
        rows.pal = R.pal; rows.ax = R.ax; rows.ay = R.ay;
        return rows;
      } catch (e) { console.error(e); return null; }
    }
    function spotXY(key) {
      if (Array.isArray(key)) return { x: key[0], y: key[1], outside: !!key[2] };
      if (key && typeof key === 'object' && key.x != null) return { x: key.x, y: key.y, outside: !!key.outside };
      var sp = (L.spots || {})[key];
      if (!sp && typeof opts.resolveSpot === 'function') sp = opts.resolveSpot(key);
      if (!sp) return null;
      return { x: sp[0], y: sp[1], outside: !!sp[2] };
    }
    function poseOf(a) { if (a.poseUntil && state.rt > a.poseUntil) { a.pose = null; a.poseUntil = 0; } return a.pose; }
    // 細格子世界（route B：448×492，1 場景像素≈1 CSS px）：小人一格＝K 個場景像素，所有「以小人格計」的位移都乘 K
    var K = L.spriteScale || 1, KE = L.iconScale || Math.max(1, K - 2);
    function drawActor(P2, a, inOutside) {
      var rows = a.rows; if (!rows) return;
      // spec 畫的字母圖：自己的配色、腳底不一定在第 8 欄／第 15 列（高帽子）；舊字母圖照舊（spritePal、16×16）
      var spritePal = rows.pal || spritePal0, rax = rows.ax != null ? rows.ax : 8, ray = rows.ay != null ? rows.ay : 15, rw = rows[0].length, specDrawn = !!rows.pal;
      if (a.arm) { if (!a._arm || a._arm.src !== rows || a._arm.kind !== a.arm) a._arm = { src: rows, kind: a.arm, rows: (typeof opts.arm === 'function' ? opts.arm : armRows)(rows, a.arm) }; rows = a._arm.rows; }
      var pose = inOutside ? null : poseOf(a);
      var bob = 0, ox = 0, oy = 0;
      if (a.moving) bob = (Math.floor(state.t * 8) % 2) * K;
      if (pose === 'atk') ox = 2 * (a.fwd || 1) * K;
      else if (pose === 'hurt') ox = -(a.fwd || 1) * K;
      else if (pose === 'dig') oy = (Math.floor(state.t * 8) % 2) * K;
      else if (pose === 'busy') oy = (Math.floor(state.t * 3) % 2) * K;
      var fx = Math.round(a.x) + ox + (a.ox || 0), fy = Math.round(a.y);
      if (pose === 'ko') {
        var rr = a._rot || (a._rot = { src: rows, rows: rotRows(rows) });
        if (rr.src !== rows) { rr.src = rows; rr.rows = rotRows(rows); }
        // 躺在地上：頭朝門外那側，腳底對齊地面
        if (!inOutside) P2.rect(fx - 8 * K, fy + 1, 16 * K, K, 'rgba(18,8,2,0.4)');
        P2.sprite(rr.rows, fx - 9 * K, fy - 12 * K, spritePal, { flip: (a.fwd || 1) > 0, k: K });
        return;
      }
      if (pose === 'sit') {   // 坐下（門口台階、試聽機的圓凳）：不畫腿，身體往下 3 格
        rows = a._sit && a._sit.src === a.rows ? a._sit.rows : (a._sit = { src: a.rows, rows: a.rows.slice(0, 12 + ray - 15) }).rows;
        oy = 3 * K;
      }
      var x = fx - (a.flip ? rw - rax : rax) * K, y = fy - ray * K + 1 + (a.dy || 0) + oy;
      // 腳下影子：細格子世界用兩層（外淡內濃），不是一條 1 px 線
      if (!inOutside && !a.sil) { P2.rect(fx - 5 * K, fy - 1, 10 * K, 3, 'rgba(18,8,2,0.22)'); P2.rect(fx - 4 * K, fy, 8 * K, 2, 'rgba(18,8,2,0.28)'); }
      var sil = a.sil ? true : inOutside === 'sil' ? '#0a0e1c' : null;
      var by = y - (a.moving ? bob : 0);
      if (pose === 'warn' && !sil) {   // 金色描邊（脈動）
        if (Math.floor(state.t * 4) % 2 === 0) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { P2.sprite(rows, x + d[0] * 2, by + d[1] * 2, spritePal, { flip: a.flip, sil: '#f0c75e', k: K }); });
      }
      // 細格子世界：小人加一圈 1 px 深色描邊，貼在細緻的牆與家具前面才不會糊進背景（初版的小人也是黑邊）
      if (!sil && L.spriteOutline) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { P2.sprite(rows, x + d[0], by + d[1], spritePal, { flip: a.flip, sil: L.spriteOutline, k: K }); });
      P2.sprite(rows, x, by, spritePal, { flip: a.flip, sil: sil, k: K });
      // 受擊：閃紅（疊一層半透明紅，不整個塗掉，看得出是誰）
      if (pose === 'hurt' && !sil && Math.floor((state.rt - (a.poseAt || 0)) * 10) % 2 === 0) P2.sprite(rows, x, y, spritePal, { flip: a.flip, sil: 'rgba(230,40,56,0.6)', k: K });
      // 呼吸：站著時偶爾眨眼。只有舊的 16×16 字母圖：spec 畫的（rows.pal，台北地圖上捏好的你）頭髮、鏡框、墨鏡也是 'k'，
      // 照「這列 k、上一列不是 k」塗膚色會把黑髮和鏡框挖洞（審查修正）→ 不眨，跟本店 DipLabChars 小人一樣
      if (!specDrawn && !a.moving && !sil && a.bob !== false && !pose && rows[4] && Math.floor(state.t * 10 + a.phase * 7) % 34 === 0) {
        for (var i = 0; i < rows[4].length; i++) if (rows[4].charAt(i) === 'k' && rows[3].charAt(i) !== 'k') P2.rect(x + (a.flip ? rows[4].length - 1 - i : i) * K, y + 4 * K, K, K, spritePal.s || '#e8b48c');
      }
      if (a.hold && !sil) {
        var hd = opts.holdDraw || HOOKS.holdDraw, hp = HANDAT[a.arm || 'none'] || HANDAT.none, hc = a.flip ? 15 - hp[0] : hp[0];
        if (typeof hd === 'function') hd(P2, a, x + hc * K + (K >> 1), by + hp[1] * K + (K >> 1), K, S);
      }
      // 頭上小圖示
      if (a.emote && (!a.emoteUntil || state.rt < a.emoteUntil)) {
        var k = a.emote; if (k === 'anger' && Math.floor(state.t * 4) % 2) k = 'angerB';
        var er = EMOTE[k]; if (er) {
          // 頭頂右上，白色描邊（在深色櫃檯、牆上也看得清楚）
          var ew = er[0].length * KE, ex = fx + 5 * K - Math.floor(ew / 2), ey = y - er.length * KE - KE + (Math.floor(state.t * 3) % 2) * KE;
          if (tagOn(a.id)) { ex = fx + (a.fwd || 1) * 9 * K - Math.floor(ew / 2); ey = y + K + (Math.floor(state.t * 3) % 2) * KE; }   // 頭上有名牌：圖示改到臉的內側
          if (k === 'anger' || k === 'angerB') P2.sprite(er, ex + KE, ey + KE, null, { sil: 'rgba(17,17,17,0.7)', k: KE });   // 怒：細線條，只加陰影不描白（描白會糊成一團）
          else [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { P2.sprite(er, ex + d[0] * KE, ey + d[1] * KE, null, { sil: '#ffffff', k: KE }); });
          P2.sprite(er, ex, ey, { r: '#e0303f', k: '#111111', c: '#3fb6c9' }, { k: KE });
        }
      } else if (a.emote) a.emote = null;
    }
    function actor(id) {
      if (!actors[id]) actors[id] = { id: id, x: 0, y: 0, rows: null, hidden: true, flip: false, phase: Math.random() * 2, outside: false };
      return actors[id];
    }

    // ---------------- 熱點
    function buildHots() {
      hots = [];
      (L.props || []).forEach(function (o, idx) {
        var sp = PROPS[o.type]; if (!sp || o.hidden) return;
        if (sp.hots) (sp.hots(o, S) || []).forEach(function (h) { h.prop = o; h.order = idx; h.sub = !h.main; hots.push(h); });
        if (o.hot) {
          var b = propBox(o);
          hots.push({ id: o.id || (o.type + idx), rect: o.hot.rect || b, label: o.hot.label, action: o.hot.action, prop: o, order: idx, mask: null, pri: o.hot.pri || 0, noSparkle: !!o.hot.noSparkle, rectOnly: !!o.hot.rectOnly });
        }
      });
      (L.hotspots || []).forEach(function (h, k) { hots.push(Object.assign({ order: 1000 + k }, h)); });
      // 遮罩：把道具單獨畫一次，取不透明像素，算外框
      var mc = document.createElement('canvas'); mc.width = W; mc.height = H;
      var mx = mc.getContext('2d', { willReadFrequently: true }), MP = Painter(mx, pal);
      hots.forEach(function (h) {
        var r = h.rect; h.mask = null; h.outline = [];
        if (h.prop && !h.sub && !h.rectOnly) {
          mx.clearRect(0, 0, W, H);
          try { PROPS[h.prop.type].draw(MP, h.prop, maskS); } catch (e) {}
          var d = mx.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H), any = false;
          for (var i = 0; i < W * H; i++) if (d[i * 4 + 3] > 20) { m[i] = 1; any = true; }
          if (any) h.mask = m;
        }
        h.outline = outlineOf(h.mask, r);
        h.cx = r[0] + r[2] / 2; h.cy = r[1] + r[3] / 2;
      });
    }
    var maskS = Object.create(S); Object.defineProperty(maskS, 't', { value: 0 }); Object.defineProperty(maskS, 'frame', { value: 0 }); maskS.drawOutside = function () {}; maskS.mask = true;
    function outlineOf(mask, r) {
      var out = [];
      if (!mask) {
        for (var q = 1; q <= (L.outlineW || 1); q++) {
          for (var x = r[0] - q; x <= r[0] + r[2] - 1 + q; x++) { out.push([x, r[1] - q]); out.push([x, r[1] + r[3] - 1 + q]); }
          for (var y = r[1] - q + 1; y < r[1] + r[3] - 1 + q; y++) { out.push([r[0] - q, y]); out.push([r[0] + r[2] - 1 + q, y]); }
        }
        return out;
      }
      var ow = L.outlineW || 1, m = mask, ring = null;
      for (var pass = 0; pass < ow; pass++) {
        var nm = new Uint8Array(W * H);
        for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) {
          var ii = yy * W + xx; if (m[ii]) { nm[ii] = 1; continue; }
          if ((xx > 0 && m[ii - 1]) || (xx < W - 1 && m[ii + 1]) || (yy > 0 && m[ii - W]) || (yy < H - 1 && m[ii + W])) { nm[ii] = 2; out.push([xx, yy]); }
        }
        m = nm;
      }
      return out;
    }
    // 跟著小人走的熱點（例：老闆走去挖箱時，點他本人還是「老闆」）：rel＝相對腳底的 [dx, dy, w, h]
    function syncFollow() {
      hots.forEach(function (h) {
        if (!h.follow) return;
        var a = actors[h.follow], rel = h.rel || [-6 * K, -14 * K, 12 * K, 15 * K];
        h.gone = !a || a.hidden || a.outside || !a.rows;
        if (h.gone) return;
        var r = [Math.round(a.x) + rel[0], Math.round(a.y) + rel[1], rel[2], rel[3]];
        if (!h.rect || r[0] !== h.rect[0] || r[1] !== h.rect[1]) { h.rect = r; h.outline = outlineOf(null, r); h.cx = r[0] + r[2] / 2; h.cy = r[1] + r[3] / 2; }
      });
    }
    function enabled(h) { return !h.disabled && !h.gone && (!allowFn || allowFn(h)); }
    function hitTest(x, y) {
      syncFollow();
      var cand = hots.filter(enabled);
      cand.sort(function (a, b) { return (b.sub ? 1 : 0) - (a.sub ? 1 : 0) || (b.pri || 0) - (a.pri || 0) || b.order - a.order; });
      for (var i = 0; i < cand.length; i++) {
        var h = cand[i], r = h.rect;
        if (x < r[0] || y < r[1] || x >= r[0] + r[2] || y >= r[1] + r[3]) continue;
        if (h.mask && !maskNear(h.mask, x, y, 1)) continue;
        return h;
      }
      // 手指胖：4 格內最近的
      var best = null, bd = (L.fat || 4) * (L.fat || 4);
      cand.forEach(function (h) { var r = h.rect; var dx = Math.max(r[0] - x, 0, x - (r[0] + r[2] - 1)), dy = Math.max(r[1] - y, 0, y - (r[1] + r[3] - 1)); var d = dx * dx + dy * dy; if (d < bd) { bd = d; best = h; } });
      return best;
    }
    function maskNear(m, x, y, rad) { for (var j = -rad; j <= rad; j++) for (var i = -rad; i <= rad; i++) { var xx = x + i, yy = y + j; if (xx >= 0 && yy >= 0 && xx < W && yy < H && m[yy * W + xx]) return true; } return false; }
    function hotById(id) { for (var i = 0; i < hots.length; i++) if (hots[i].id === id) return hots[i]; return null; }

    // ---------------- 光（靜態光照圖）
    function buildLight() {
      var lt = L.light || {}, amb = lt.ambient == null ? 0.92 : lt.ambient, vig = lt.vignette == null ? 0.22 : lt.vignette;
      var lights = [];
      (L.props || []).forEach(function (o) { var sp = PROPS[o.type]; if (sp && sp.lights && !o.hidden) lights = lights.concat(sp.lights(o, S) || []); });
      (lt.extra || []).forEach(function (l) { lights.push(l); });
      var m = new Float32Array(W * H), step = lt.step || 0.07;
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        var v = amb;
        var ex = (x - W / 2) / (W / 2), ey = (y - H * 0.45) / (H * 0.62);
        v -= vig * Math.max(0, Math.sqrt(ex * ex + ey * ey) - 0.55) * 1.6;
        for (var k = 0; k < lights.length; k++) { var l = lights[k], dx = (x - l.x) / l.rx, dy = (y - l.y) / (l.ry || l.rx); var d = Math.sqrt(dx * dx + dy * dy); if (d < 1) v += (l.power || 0.25) * (1 - d) * (1 - d * 0.3); }
        m[y * W + x] = clamp(lt.dither ? Math.floor((v + (bayer(x, y) - 0.5) * step) / step + 0.5) * step : Math.round(v * 64) / 64, 0.35, 1.35);
      }
      lightMap = m;
      state.warm = hexRGB(lt.warm || '#ffcf80');
    }
    function applyLight() {
      if (!lightMap || (L.light && L.light.off)) return;
      var id; try { id = wctx.getImageData(0, 0, W, H); } catch (e) { return; }
      var d = id.data, wr = state.warm, dim = state.dim || 1;
      for (var i = 0, n = W * H; i < n; i++) {
        var k = lightMap[i] * dim; if (k === 1) continue; var o = i * 4;
        if (k < 1) { d[o] *= k; d[o + 1] *= k * 0.98; d[o + 2] *= k * 1.02; }
        else { var e = k - 1; d[o] = Math.min(255, d[o] * (1 + e * 0.5) + wr[0] * e * 0.35); d[o + 1] = Math.min(255, d[o + 1] * (1 + e * 0.45) + wr[1] * e * 0.3); d[o + 2] = Math.min(255, d[o + 2] * (1 + e * 0.2) + wr[2] * e * 0.15); }
      }
      wctx.putImageData(id, 0, 0);
    }

    // ---------------- 牆與地板
    function drawShell() {
      var wall = L.wall || {}, floor = L.floor || {}, wb = S.wallBase;
      var fs = PROPS['floor:' + (floor.style || 'planks')]; if (fs) fs.draw(P, Object.assign({ y: wb, h: H - wb }, floor), S);
      var ws = PROPS['wall:' + (wall.style || 'panel')]; if (ws) ws.draw(P, Object.assign({ y: 0, h: wb }, wall), S);
    }

    // ---------------- 一格畫面（世界）＋貼到可視畫布
    function render() {
      wctx.setTransform(1, 0, 0, 1, 0, 0);
      wctx.clearRect(0, 0, W, H);
      if (bgGrid) wctx.drawImage(bgGrid, 0, 0);       // 背景圖縮到場景格（bgMode=grid）：牆／地板跟道具同一格
      else if (!L.bg) drawShell();
      var props = L.props || [];
      var byLayer = { wall: [], floor: [], stand: [], ceiling: [], front: [], glow: [] };
      props.forEach(function (o) { if (!o.hidden && PROPS[o.type]) (byLayer[propLayer(o)] || byLayer.stand).push(o); });
      byLayer.wall.forEach(function (o) { PROPS[o.type].draw(P, o, S); });
      byLayer.floor.forEach(function (o) { PROPS[o.type].draw(P, o, S); });
      // 站立層：道具＋小人按腳底 y 排序（櫃檯後的老闆、箱子後翻箱的人自動被擋住）
      var items = byLayer.stand.map(function (o) { return { base: propBase(o), o: o }; });
      Object.keys(actors).forEach(function (k) { var a = actors[k]; if (!a.hidden && !a.outside && a.rows) items.push({ base: a.y + (a.zb || 0), a: a }); });
      items.sort(function (p, q) { return p.base - q.base; });
      items.forEach(function (it) { if (it.o) PROPS[it.o.type].draw(P, it.o, S); else drawActor(P, it.a, false); });
      byLayer.ceiling.forEach(function (o) { PROPS[o.type].draw(P, o, S); });
      byLayer.front.forEach(function (o) { PROPS[o.type].draw(P, o, S); });
      if (!L.bg) applyLight();
      byLayer.glow.forEach(function (o) { PROPS[o.type].draw(P, o, S); });
      drawFocus();
      blit();
    }
    // 可視畫布直接用裝置像素大小（每格 devPx×devPx 個裝置像素），自己用最近鄰放大：
    // 不靠 CSS image-rendering（舊 iOS Safari 對 canvas 的 pixelated 不可靠），每一格在任何瀏覽器都是銳利的方塊。
    function blit() {
      var k = devPx, bw = Math.round(vw * k), bh = Math.round(vh * k);
      if (view.width !== bw) view.width = bw;
      if (view.height !== bh) view.height = bh;
      vctx.clearRect(0, 0, bw, bh);
      // 背景（初版描圖的牆與地板）：原生解析度 1120×1231，直接平滑縮到裝置像素——細節跟初版一樣
      if (L.bg && !bgGrid) {
        if (bgImg && bgImg.complete && bgImg.naturalWidth) {
          var bs = bgImg.naturalWidth / W;
          vctx.imageSmoothingEnabled = true; vctx.imageSmoothingQuality = 'high';
          vctx.drawImage(bgImg, vx * bs, vy * bs, vw * bs, vh * bs, 0, 0, bw, bh);
        } else { vctx.fillStyle = L.bg.color || '#3a2a18'; vctx.fillRect(0, 0, bw, bh); }
      }
      // 高解析層（牆上蓋的真封面、小木架上的 7 吋）：在背景圖之上、家具之下
      if (S.hires) {
        var V = { ctx: vctx, k: k, vx: vx, vy: vy, X: function (x) { return (x - vx) * k; }, Y: function (y) { return (y - vy) * k; } };
        (L.props || []).forEach(function (o) { var sp = PROPS[o.type]; if (sp && sp.hires && !o.hidden) { vctx.save(); try { sp.hires(V, o, S); } catch (e) { console.error(e); } vctx.restore(); } });
      }
      vctx.imageSmoothingEnabled = false; vctx.webkitImageSmoothingEnabled = false;
      vctx.drawImage(world, vx, vy, vw, vh, 0, 0, bw, bh);
      // 高解析頂層（木箱裡朝外的那張、櫃檯上正在放的那張）：世界格已經畫了像素版；前面沒有人擋著才用原圖蓋上去（有人擋就留像素版，前後關係永遠對）
      if (S.hires) {
        var V2 = { ctx: vctx, k: k, vx: vx, vy: vy, X: function (x) { return (x - vx) * k; }, Y: function (y) { return (y - vy) * k; }, blocked: blockedBy };
        (L.props || []).forEach(function (o) { var sp = PROPS[o.type]; if (sp && sp.hiresTop && !o.hidden) { vctx.save(); try { sp.hiresTop(V2, o, S); } catch (e) { console.error(e); } vctx.restore(); } });
        vctx.imageSmoothingEnabled = false;
      }
    }
    // 這個矩形（場景座標）前面有沒有東西：腳底比 base 低（站得比較前面）的小人、飛行中的唱片
    function blockedBy(r, base) {
      for (var id in actors) {
        var a = actors[id]; if (a.hidden || a.outside || !a.rows) continue;
        if (base != null && a.y + (a.zb || 0) <= base) continue;
        var x0 = Math.round(a.x) - 9 * K, y0 = Math.round(a.y) - 16 * K;
        if (x0 < r[0] + r[2] && x0 + 18 * K > r[0] && y0 < r[1] + r[3] && Math.round(a.y) + 2 > r[1]) return true;
      }
      var fx = state.fx;
      if (fx && fx.discs) for (var i = 0; i < fx.discs.length; i++) { var d = fx.discs[i]; if (d.x + 8 > r[0] && d.x - 8 < r[0] + r[2] && d.y + 8 > r[1] && d.y - 8 < r[1] + r[3]) return true; }
      return false;
    }
    // 選取外框、教學聚光、今晚亮金框、提示星
    function drawFocus() {
      var t = state.t, P2 = P;
      syncFollow();
      if (state.spot) {
        var h = state.spot.h, m = h.mask, r = h.rect, pad = 2;
        if (!state.spot.ov) {
          var ov = document.createElement('canvas'); ov.width = W; ov.height = H;
          var oc = ov.getContext('2d'); oc.fillStyle = 'rgba(8,6,12,0.62)';
          for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
            var inside = m ? maskNear(m, x, y, 1) : (x >= r[0] - pad && y >= r[1] - pad && x < r[0] + r[2] + pad && y < r[1] + r[3] + pad);
            if (!inside) oc.fillRect(x, y, 1, 1);
          }
          state.spot.ov = ov;
        }
        wctx.drawImage(state.spot.ov, 0, 0);
        outlineDraw(h, t);
        var bx = Math.round(h.cx) - 3 * KE, by = Math.round(r[1] + r[3]) + KE + (Math.floor(t * 3) % 2) * KE;
        if (by + 9 * KE > H) by = Math.round(r[1]) - 10 * KE - (Math.floor(t * 3) % 2) * KE;
        P2.sprite(HAND, bx, by, { k: '#111111', w: '#ffffff', s: '#f6dcc4' }, { k: KE });
      }
      // 今晚可去的地方：金／奶油雙色外框（慢慢呼吸，不跑馬燈）
      if (state.hi.length) {
        var on = Math.floor(t * 2.5) % 2;
        state.hi.forEach(function (g) { g.hots.forEach(function (h) { wctx.fillStyle = on ? '#f0c75e' : '#fff1c2'; h.outline.forEach(function (p) { wctx.fillRect(p[0], p[1], 1, 1); }); }); });
      }
      var show = [];
      if (state.flash && state.rt < state.flash.until) show.push(state.flash.h);
      if (state.hover) show.push(state.hover);
      if (state.reveal > state.rt) hots.forEach(function (h) { if (enabled(h) && (!h.sub || h.revealSub || h._rv)) show.push(h); });
      show.forEach(function (h) { if (h) outlineDraw(h, t); });
      // 提示星：每 3.2 秒在一個可互動物件角落閃一下（手遊常見的「這裡可以點」）
      if (!state.spot && sparkleOn && hots.length) {
        var cyc = Math.floor(t / 3.2), ph = t - cyc * 3.2;
        if (ph < 0.55) {
          var main = hots.filter(function (h) { return !h.sub && !h.noSparkle && enabled(h); });
          var hh = main[cyc % (main.length || 1)];
          if (hh) { var q = KE, sx = hh.rect[0] + hh.rect[2] - 2 * q, sy = hh.rect[1] + q, big = ph > 0.15 && ph < 0.4; P2.rect(sx, sy, q, q, 'hi'); if (big) { P2.rect(sx - q, sy, q, q, 'hi2'); P2.rect(sx + q, sy, q, q, 'hi2'); P2.rect(sx, sy - q, q, q, 'hi2'); P2.rect(sx, sy + q, q, q, 'hi2'); } }
        }
      }
    }
    function outlineDraw(h, t) {
      var on = Math.floor(t * 6) % 2;
      h.outline.forEach(function (p) { wctx.fillStyle = ((p[0] + p[1] + (on ? 1 : 0)) % 4 < 2) ? pal.hi : pal.hi2; wctx.fillRect(p[0], p[1], 1, 1); });
    }

    // ---------------- 尺寸與鏡頭
    function dprNow() { return (typeof devicePixelRatio === 'number' && devicePixelRatio > 0) ? devicePixelRatio : 1; }
    // 依寬度算的最大倍率（裝置像素）：dev = floor(容器寬 × DPR ÷ 安全區寬)，上限 maxScale × DPR
    function baseDev() {
      var hw = host.clientWidth || hostW || 390, safe = L.safe || [0, W], sw = safe[1] - safe[0], dpr = dprNow();
      // 細格子世界：倍率不必是整數（1 場景像素 = 2.6 個裝置像素也行），寬度貼滿；最近鄰放大，每格 2～3 個裝置像素
      if (L.fine) return Math.max(0.5, Math.min((opts.maxScale || L.maxScale || 1.5) * dpr, hw * dpr / sw));
      return Math.max(1, Math.min(Math.floor((opts.maxScale || L.maxScale || 3) * dpr + 1e-6), Math.floor(hw * dpr / sw + 1e-6)));
    }
    function fit() {
      hostW = host.clientWidth || hostW || 390;
      var dpr = dprNow(), dev = baseDev();
      if (cam.dev) dev = Math.min(dev, cam.dev);
      devPx = dev; scale = dev / dpr;
      vw = Math.min(W, Math.floor(hostW / scale + 1e-6));
      if (L.fine && vw > W - 2) vw = W;
      var safe = L.safe || [0, W], cx = (safe[0] + safe[1]) / 2; vx = clamp(Math.round(cx - vw / 2), 0, W - vw);
      vy = clamp(Math.round(cam.y), 0, H - 1); vh = clamp(Math.round(cam.h), 1, H - vy);
      var cssW = vw * scale, cssH = vh * scale;
      view.style.width = cssW + 'px'; view.style.height = cssH + 'px';
      if (opts.sizeHost !== false) host.style.height = cssH + 'px';
      overlay.style.width = cssW + 'px'; overlay.style.height = cssH + 'px';
      overlay.style.left = Math.round((hostW - cssW) / 2) + 'px'; overlay.style.top = '0px';
      host.style.setProperty('--ds-scale', scale);
      blit();
      layoutOverlay();
    }
    function setView(v) {
      if (v.y != null) cam.y = v.y; if (v.h != null) cam.h = v.h;
      if (v.dev !== undefined) cam.dev = v.dev;
      fit();
    }
    var tween = null;
    function tweenView(to, ms) {
      if (tween) { tween.cancel = true; var r0 = tween.res; tween = null; if (r0) r0(); }
      var from = { y: cam.y, h: cam.h };
      if (to.dev !== undefined) cam.dev = to.dev;
      if (!ms || ms <= 0 || (from.y === to.y && from.h === to.h)) { setView(to); return Promise.resolve(); }
      return new Promise(function (res) {
        var tw = tween = { cancel: false, res: res }, t0 = now();
        function ease(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
        (function step() {
          if (tw.cancel || destroyed) return;
          var p = clamp((now() - t0) / ms, 0, 1), e = ease(p);
          var y = Math.round(from.y + (to.y - from.y) * e), h = Math.round(from.h + (to.h - from.h) * e);
          if (y !== cam.y || h !== cam.h) { cam.y = y; cam.h = h; fit(); }
          if (p < 1) requestAnimationFrame(step); else { tween = null; cam.y = to.y; cam.h = to.h; fit(); res(); }
        })();
      });
    }
    function toCss(x, y) { return { x: (x - vx) * scale, y: (y - vy) * scale }; }
    function hostCss(x, y) { var p = toCss(x, y); return { x: p.x + (parseFloat(overlay.style.left) || 0), y: p.y }; }
    function fromEvent(ev) { var r = view.getBoundingClientRect(); return { x: Math.floor((ev.clientX - r.left) / scale) + vx, y: Math.floor((ev.clientY - r.top) / scale) + vy }; }
    function rectToScreen(r) {
      var b = view.getBoundingClientRect(), x = b.left + (r[0] - vx) * scale, y = b.top + (r[1] - vy) * scale, w = r[2] * scale, h = r[3] * scale;
      try { return new DOMRect(x, y, w, h); } catch (_) { return { x: x, y: y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h }; }
    }

    // ---------------- DOM 疊層（文字一律 DOM：中文在 5 px 字裡不可能好看）
    var marks = [];   // { el, place(), until?, kind, id? }
    function addMark(m) { marks.push(m); overlay.appendChild(m.el); m.place(); return m; }
    function dropMarks(f) { marks = marks.filter(function (m) { if (f(m)) { m.el.remove(); if (m.offWait) m.offWait(); if (m.onDrop) { try { m.onDrop(m.el); } catch (e) { console.error(e); } } return false; } return true; }); }
    function layoutOverlay() { marks.forEach(function (m) { try { m.place(); } catch (_) {} }); }
    function sideShift(el, px) {
      var w = el.offsetWidth, ow = overlay.clientWidth || vw * scale, left = px - w / 2;
      return left < 2 ? 2 - left : left + w > ow - 2 ? (ow - 2) - (left + w) : 0;
    }
    function labelFor(h, cls, ms) {
      var d = document.createElement('div'); d.className = 'ds-label' + (cls ? ' ' + cls : ''); d.textContent = h.label || '';
      return addMark({ el: d, kind: 'label', h: h, until: ms ? state.rt + ms / 1000 : 0, place: function () {
        var r = h.rect, la = h.labelAt || (h.prop && h.prop.hot && h.prop.hot.labelAt), p = la ? toCss(la[0], la[1]) : toCss(r[0] + r[2] / 2, r[1]), below = p.y < 26;
        if (below) p = toCss(r[0] + r[2] / 2, r[1] + r[3]);
        d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; d.classList.toggle('below', below);
        d.style.setProperty('--shift', sideShift(d, p.x) + 'px');
      } });
    }
    function bubbleFor(id, text, o) {
      var el = document.createElement('div'); el.className = 'ds-say' + (o.tone ? ' ' + o.tone : ''); el.textContent = text;
      return addMark({ el: el, kind: 'say', id: id, place: function () {
        var a = actors[id]; if (!a) return;
        var head = a.y - 15 * K - (o.lift || 0) - (tagOn(id) ? 20 : 0), p = toCss(a.x, head), bh = el.offsetHeight || 24;
        if (p.y - bh - 8 < 0) {   // 頭頂放不下（例：對決橫條裡櫃檯後的老闆）→ 放在身體旁邊
          var right = toCss(a.x + 8 * K, a.y - 10 * K), left = toCss(a.x - 8 * K, a.y - 10 * K), ow = overlay.clientWidth || vw * scale, w = el.offsetWidth;
          var useRight = right.x + 6 + w <= ow - 2 || left.x - 6 - w < 2;
          el.classList.add('side'); el.classList.toggle('sl', !useRight); el.classList.toggle('sr', useRight);
          var top = clamp(right.y, bh / 2 + 2, (vh * scale) - bh / 2 - 2);
          el.style.left = (useRight ? right.x + 6 : left.x - 6) + 'px'; el.style.top = top + 'px';
          el.style.setProperty('--shift', '0px'); el.style.setProperty('--tail', '0px');
          return;
        }
        el.classList.remove('side', 'sl', 'sr');
        el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
        var sh = sideShift(el, p.x);
        el.style.setProperty('--shift', sh + 'px'); el.style.setProperty('--tail', (-sh) + 'px');
      } });
    }

    // ---------------- 輸入
    var down = null;
    function onDown(ev) { var p = fromEvent(ev); down = { x: p.x, y: p.y, h: hitTest(p.x, p.y), t: now() }; }
    function onUp(ev) {
      if (!down) return; var p = fromEvent(ev), h = hitTest(p.x, p.y), d0 = down; down = null;
      var tol = L.fine ? 14 : 6;
      if (!h || h !== d0.h || Math.abs(p.x - d0.x) > tol || Math.abs(p.y - d0.y) > tol) return;
      if (state.spot && state.spot.h !== h) { bump(); return; }
      tap(h);
    }
    function onMove(ev) {
      if (ev.pointerType !== 'mouse') return;
      var p = fromEvent(ev), h = hitTest(p.x, p.y);
      if (h !== state.hover) { state.hover = h; dropMarks(function (m) { return m.hover; }); if (h) labelFor(h, 'hover').hover = true; view.style.cursor = h ? 'pointer' : 'default'; }
    }
    function onLeave() { state.hover = null; dropMarks(function (m) { return m.hover; }); }
    function bump() { host.classList.remove('ds-bump'); void host.offsetWidth; host.classList.add('ds-bump'); }
    function tap(h) {
      state.flash = { h: h, until: state.rt + 0.9 };
      if (h.prop && h.prop.id) state.poke[h.prop.id] = state.rt + 1.6;   // 道具自己的小反應（貓坐起來、箱子裡的唱片被翻動）
      dropMarks(function (m) { return m.tapLbl; }); labelFor(h, 'tap', 1100).tapLbl = true;
      if (state.spot && state.spot.h === h) { var cb = state.spot.done; api.spotlight(null); if (cb) cb(h); }
      if (opts.onAction) { try { opts.onAction(h.action, h); } catch (e) { console.error(e); } }
    }
    view.addEventListener('pointerdown', onDown);
    view.addEventListener('pointerup', onUp);
    view.addEventListener('pointermove', onMove);
    view.addEventListener('pointerleave', onLeave);
    view.addEventListener('pointercancel', function () { down = null; });

    // ---------------- 迴圈（10 fps：像素動畫用跳格）；分頁藏起來時停
    // 唱盤區演出（clash）時每個 rAF 都畫（fast>0），演完回 10 fps；onTick 的函式每格在畫之前跑（stage.js 用來推進時間軸）
    var last = 0, raf = 0, t0 = now(), fixedT = opts.fixedTime, tPaused = 0, fastN = 0, ticks = [];
    function loop(ts) {
      if (destroyed) return;
      raf = requestAnimationFrame(loop);
      if (!fastN && ts - last < 95) return; var dt = Math.min(0.2, (ts - last) / 1000); last = ts;
      state.rt = (now() - t0 - tPaused) / 1000; state.t = fixedT != null ? fixedT : state.rt; state.frame++;   // rt＝真時間（到期用），t＝畫面動畫時間（可凍結截圖）
      for (var ti = 0; ti < ticks.length; ti++) { try { ticks[ti](state.rt, dt); } catch (e) { console.error(e); } }
      stepActors(dt);
      dropMarks(function (m) { return m.until && state.rt > m.until; });
      render();
      layoutOverlay();
    }
    var hiddenAt = 0;
    function onVis() {
      if (destroyed) return;
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; hiddenAt = now(); }
      else if (!raf) { if (hiddenAt) tPaused += now() - hiddenAt; hiddenAt = 0; last = 0; raf = requestAnimationFrame(loop); }
    }
    document.addEventListener('visibilitychange', onVis);
    function stepActors(dt) {
      var k = spd();
      Object.keys(actors).forEach(function (id) {
        var a = actors[id]; if (!a.path || !a.path.length) return;
        var tgt = a.path[0], dx = tgt.x - a.x, dy = tgt.y - a.y, dist = Math.sqrt(dx * dx + dy * dy), sp = (a.speed || 36) * (L.walkK || K) * dt * k;
        a.moving = true; if (Math.abs(dx) > 0.5) a.flip = (a.faceFlip ? dx > 0 : false);
        if (dist <= sp) { a.x = tgt.x; a.y = tgt.y; a.outside = tgt.outside; a.path.shift(); if (!a.path.length) { a.moving = false; var r = a.res; a.res = null; if (r) r(); } }
        else { a.x += dx / dist * sp; a.y += dy / dist * sp; if (tgt.outside !== a.outside && dist < 6 * K) a.outside = tgt.outside; }
      });
    }

    // ---------------- 公開 API
    var api = {
      layout: L, world: world, canvas: view, overlay: overlay, host: host, state: state,
      put: function (id, key, spr) {
        var a = actor(id), p = spotXY(key); if (spr != null) a.rows = rowsOf(spr);
        if (p) { a.x = p.x; a.y = p.y; a.outside = p.outside; if (a.res) { var r = a.res; a.res = null; r(); } a.path = null; a.moving = false; a.hidden = false; }
        layoutOverlay(); return api;
      },
      sprite: function (id, spr) { actor(id).rows = rowsOf(spr); return api; },
      hide: function (id, on) { actor(id).hidden = on !== false; layoutOverlay(); return api; },
      sil: function (id, on) { actor(id).sil = !!on; return api; },
      has: function (id) { var a = actors[id]; return !!(a && !a.hidden && a.rows); },
      pos: function (id) { var a = actors[id]; return a ? { x: a.x, y: a.y, outside: a.outside, hidden: a.hidden } : null; },
      walk: function (id, keys, speed) {
        var a = actor(id); a.hidden = false;
        if (a.res) { var r0 = a.res; a.res = null; r0(); }
        a.path = [].concat(keys).map(spotXY).filter(Boolean);
        if (speed) a.speed = speed;
        return new Promise(function (res) { if (!a.path.length) { a.moving = false; res(); return; } a.res = res; });
      },
      face: function (id, fwd) { actor(id).fwd = fwd; return api; },
      // route B：手臂姿勢（wind／throw／flag…，改小人格子）、手上拿的東西（封套、唱片）、水平位移（受擊後退）
      arm: function (id, kind) { actor(id).arm = kind || null; return api; },
      hold: function (id, what) { actor(id).hold = what || null; return api; },
      nudge: function (id, dx) { actor(id).ox = dx || 0; return api; },
      flip: function (id, on) { actor(id).flip = !!on; return api; },
      fast: function (on) { fastN = Math.max(0, fastN + (on ? 1 : -1)); return api; },
      onTick: function (fn) { ticks.push(fn); return function () { ticks = ticks.filter(function (f) { return f !== fn; }); }; },
      tick: function () { state.rt = (now() - t0 - tPaused) / 1000; if (fixedT == null) state.t = state.rt; ticks.forEach(function (f) { try { f(state.rt, 0); } catch (e) { console.error(e); } }); render(); layoutOverlay(); return api; },
      now: function () { return (now() - t0 - tPaused) / 1000; },
      pose: function (id, name, ms) {
        var a = actor(id); a.pose = name || null; a.poseAt = state.rt;
        a.poseUntil = (name && ms) ? state.rt + ms / 1000 / spd() : 0;
        return api;
      },
      emote: function (id, kind, ms) { var a = actor(id); a.emote = kind || null; a.emoteUntil = (kind && ms) ? state.rt + ms / 1000 : 0; return api; },
      say: function (id, text, o) {
        o = o || {};
        dropMarks(function (m) { return m.kind === 'say' && m.id === id; });
        if (!text) return null;
        var m = bubbleFor(id, text, o);
        var ms = o.ms == null ? 2600 : o.ms;
        if (typeof o.onClose === 'function') m.onDrop = o.onClose;
        if (o.wait) waitBubble(m, o, function () { dropMarks(function (x) { return x === m; }); });   // 12-10 回饋六：等點、不計時
        else if (ms) setTimeout(function () { dropMarks(function (x) { return x === m; }); }, ms / spd());
        return m.el;
      },
      tag: function (id, text, side, lr) {
        if (L.tagTop) lr = 'T';
        dropMarks(function (m) { return m.kind === 'tag' && m.id === id; });
        if (!text) return null;
        var d = document.createElement('div'); d.className = 'ds-tag ' + (side === 'p' ? 'p' : 'e') + ' ' + (lr === 'R' ? 'R' : lr === 'T' ? 'T' : 'L'); d.textContent = text;
        addMark({ el: d, kind: 'tag', id: id, lr: lr, place: function () {
          var a = actors[id]; if (!a || a.hidden) { d.style.display = 'none'; return; }
          d.style.display = '';
          var w = d.offsetWidth, ow = overlay.clientWidth || vw * scale, p;
          if (lr === 'T') {   // 名牌在頭上（唱盤區對決）：置中、夾在畫面內
            p = toCss(a.x, a.y - 14 * K - 3); p.x = clamp(p.x, 2 + w / 2, ow - 2 - w / 2);
          } else {
            p = toCss(lr === 'R' ? a.x + 8 * K : a.x - 8 * K, a.y - 9 * K);
            // 長名字（冷門仙人、那張我有）不要被舞台邊緣切掉：夾在畫面內，必要時蓋到身體一點點
            if (lr === 'R') p.x = Math.min(p.x, ow - 2 - 3 - w); else p.x = Math.max(p.x, 2 + 3 + w);
          }
          d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
        } });
        return d;
      },
      untag: function (id) { dropMarks(function (m) { return m.kind === 'tag' && (id == null || m.id === id); }); return api; },
      float: function (id, text, cls) {
        var a = actors[id]; if (!a || text == null || text === '') return null;
        var d = document.createElement('div'); d.className = 'ds-float' + (cls ? ' ' + cls : '');
        if (typeof text === 'object') { d.textContent = text.text; if (text.sub) { var sm = document.createElement('small'); sm.textContent = text.sub; d.appendChild(sm); } }
        else d.textContent = text;
        // 對決的兩個人（有面向）：數字飄在頭旁邊、朝對手那一側（頭上留給台詞泡泡，外側留給名牌），怎樣都不會疊在一起。
        // 其他人：飄在頭上；頭上正有泡泡就改飄在身體上。
        var x0 = a.x, y0 = a.y, fw = a.fwd || 0, talking = marks.some(function (m) { return m.kind === 'say' && m.id === id; });
        var m = addMark({ el: d, kind: 'float', place: function () {
          var tg = tagOn(id), p = tg ? toCss(x0 + (fw || 1) * 11 * K, y0 - 13 * K) : fw ? toCss(x0 + fw * 12 * K + 0.5, y0 - 4 * K) : toCss(x0 + 0.5, talking ? y0 - 3 * K : y0 - 15 * K);
          d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
        } });
        setTimeout(function () { dropMarks(function (x) { return x === m; }); }, 1000);
        return d;
      },
      anchor: function (id) {
        var ex = null; marks.forEach(function (m) { if (m.kind === 'anc' && m.id === id) ex = m; });
        if (ex) { ex.place(); return ex.el; }
        var d = document.createElement('div'); d.className = 'ds-anc'; d.id = 'anc-' + id;
        addMark({ el: d, kind: 'anc', id: id, place: function () {
          var a = actors[id]; if (!a || a.hidden) { d.style.display = 'none'; return; }
          d.style.display = '';
          var p0 = toCss(a.x - 6 * K, a.y - 14 * K), p1 = toCss(a.x + 6 * K, a.y + 1);
          d.style.left = p0.x + 'px'; d.style.top = p0.y + 'px'; d.style.width = (p1.x - p0.x) + 'px'; d.style.height = (p1.y - p0.y) + 'px';
        } });
        return d;
      },
      door: function (mode, cb) {
        if (cb && mode !== 'close') cb();
        if (mode === 'open') { state.door = 'ajar'; setTimeout(function () { state.door = 'open'; }, 180); }
        else if (mode === 'swing') { state.door = 'ajar'; setTimeout(function () { state.door = 'open'; }, 180); setTimeout(function () { state.door = 'ajar'; }, 900); setTimeout(function () { state.door = 'closed'; }, 1080); }
        else state.door = 'closed';
        return api;
      },
      play: function (on) { state.playing = on !== false; return api; },
      dim: function (k) { state.dim = k || 1; return api; },
      // 舞台閃一下（七星回擊「舞台閃白一下」）：只蓋舞台，不蓋盤面；減少動態＝不閃
      flash: function (color, ms) {
        if (reducedMotion()) return api;
        var d = document.createElement('div'); d.className = 'ds-flash'; d.style.background = color || '#fff';
        overlay.appendChild(d); ms = ms || 160;
        var an = null; try { an = d.animate([{ opacity: 0.92 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' }); } catch (_) {}
        setTimeout(function () { if (an) try { an.cancel(); } catch (_) {} d.remove(); }, ms + 40);
        return api;
      },
      // 教學聚光（店內版）：只有目標能點，點了就 resolve
      spotlight: function (hotId, text) {
        dropMarks(function (m) { return m.spotLbl; });
        if (!hotId) { state.spot = null; return Promise.resolve(); }
        var h = hotById(hotId); if (!h) return Promise.resolve();
        return new Promise(function (res) {
          state.spot = { h: h, done: res };
          if (text) labelFor({ rect: h.rect, label: text }, 'spot').spotLbl = true;
        });
      },
      reveal: function (ms) {
        ms = ms || 2600; state.reveal = state.rt + ms / 1000; dropMarks(function (m) { return m.revealLbl; });
        hots.forEach(function (h) { if (!h.sub && h.label && enabled(h)) labelFor(h, 'reveal', ms).revealLbl = true; });
        // 沒有整體熱點、但裡面每張都能點的道具（牆上唱片架）：給一個總名牌
        (L.props || []).forEach(function (o) {
          if (!o.revealLabel || o.hidden) return;
          var subs = hots.filter(function (h) { return h.sub && h.prop === o && enabled(h); }); if (!subs.length) return;
          labelFor({ rect: propBox(o), label: o.revealLabel }, 'reveal', ms).revealLbl = true;
          subs.forEach(function (h) { h._rv = true; });
        });
        return api;
      },
      highlight: function (list) {
        dropMarks(function (m) { return m.kind === 'hi'; });
        state.hi = [];
        (list || []).forEach(function (g) {
          var hs = (g.ids || []).map(hotById).filter(Boolean); if (!hs.length) return;
          state.hi.push({ hots: hs, label: g.label });
          if (!g.label) return;
          var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
          hs.forEach(function (h) { var r = h.rect; x0 = Math.min(x0, r[0]); x1 = Math.max(x1, r[0] + r[2]); y0 = Math.min(y0, r[1]); y1 = Math.max(y1, r[1] + r[3]); });
          var d = document.createElement('div'); d.className = 'ds-opt'; d.textContent = g.label;
          addMark({ el: d, kind: 'hi', place: function () {
            // 標籤預設在上面；上面放不下、或會蓋住站在那裡的人的頭，就放到下面
            var heads = Object.keys(actors).some(function (k) { var a = actors[k]; return !a.hidden && !a.outside && a.rows && a.x + 5 > x0 && a.x - 5 < x1 && a.y - 15 < y0 + 2 && a.y > y0 - 12; });
            var p = toCss((x0 + x1) / 2, y0), below = g.below || p.y < 30 || heads;
            if (below) p = toCss((x0 + x1) / 2, y1);
            d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; d.classList.toggle('below', below);
            d.style.setProperty('--shift', sideShift(d, p.x) + 'px');
          } });
        });
        return api;
      },
      setView: function (v) { if (tween) { tween.cancel = true; var r = tween.res; tween = null; if (r) r(); } setView(v); return api; },
      tweenView: tweenView,
      view: function () { return { y: vy, h: vh, x: vx, w: vw, scale: scale, dev: devPx, baseDev: baseDev(), dpr: dprNow() }; },
      camera: function (name) { var c = (L.cameras || {})[name]; if (c) api.setView({ y: c.y, h: c.h, dev: null }); return api; },
      hotspots: function () { syncFollow(); return hots.map(function (h) { return { id: h.id, label: h.label, action: h.action, rect: h.rect.slice(), sub: !!h.sub }; }); },
      hotRect: function (hotId) { syncFollow(); var h = hotById(hotId); return h ? rectToScreen(h.rect) : null; },
      rectOf: function (r) { return rectToScreen(r); },
      // 程式點一下（測試、教學）：跟手指點一樣受 allow() 限制；o.force 才繞過
      tap: function (hotId, o) { syncFollow(); var h = hotById(hotId); if (!h || (!(o && o.force) && !enabled(h))) return false; tap(h); return true; },
      allow: function (fn) { allowFn = fn || null; return api; },
      sparkle: function (on) { sparkleOn = !!on; return api; },
      bump: bump,
      toCss: toCss, hostCss: hostCss, render: render, fit: fit,
      setTime: function (t) { fixedT = t; state.t = t; render(); return api; },
      destroy: function () {
        destroyed = true; cancelAnimationFrame(raf); if (ro) ro.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        marks = []; host.innerHTML = ''; host.classList.remove('ds-host', 'ds-bump');
      }
    };

    buildHots(); buildLight();
    var ro = null;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(function () { if ((host.clientWidth || 0) !== hostW) fit(); }); ro.observe(host); }
    (L.actors || []).forEach(function (a) { api.put(a.id, a.at, a.sprite); if (a.flip) actor(a.id).flip = true; });
    fit();
    render();
    raf = requestAnimationFrame(loop);
    return api;
  }


  // =====================================================================================================================
  // 斜俯視 3/4 renderer（本店 dip；layout.projection＝'oblique34'）。店主 2026-11-07 看過路線 P2：「我覺得這個背景製作的還不錯」。
  //   世界 292×322 美術格；1 美術格＝k 裝置 px（390 寬 @3 → k≈4，非整數），每個矩形各自四捨五入到裝置像素（最近鄰），
  //   封面與中文字用裝置解析度。人（16×16 小人 ×3）48 格高＝1.70 m。
  //   快取：地板＋後牆一張、每個靜態道具一張（自己的外框）、打光（乘＋濾色）各一張；每格只畫會動的（門、櫃檯、唱盤台、人、特效）。
  // =====================================================================================================================
  var O34 = (function () {
    function hash(a, b, c) {
      var h = (a | 0) * 374761393 + (b | 0) * 668265263 + (c | 0) * 362437 + 1013904223;
      h = Math.imul(h ^ (h >>> 13), 1274126177); h = h ^ (h >>> 16);
      return (h >>> 0) / 4294967296;
    }
    function hx(c) { c = String(c).replace('#', ''); if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
    function toHex(r, g, b) { return '#' + [r, g, b].map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
    var sc = {};
    function shade(c, f) {
      var key = c + f; if (sc[key]) return sc[key];
      var a = hx(c), o = f >= 0 ? toHex(a[0] + (255 - a[0]) * f, a[1] + (255 - a[1]) * f, a[2] + (255 - a[2]) * f) : toHex(a[0] * (1 + f), a[1] * (1 + f), a[2] * (1 + f));
      return (sc[key] = o);
    }
    function mix(c1, c2, t) { var a = hx(c1), b = hx(c2); return toHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); }
    var C = {
      O: '#1d1712',
      wall: '#e4dccb', wallL: '#efe9dc', wallD: '#cfc5b0', wallDD: '#b9ae97',
      cap: '#2b2420', capL: '#463b33',
      pine: '#d4a265', pineL: '#e8bf84', pineD: '#b5844a', pineDD: '#8d6233', pineX: '#6e4a26',
      walnut: '#76492b', walnutL: '#93603b', walnutD: '#55331c', walnutDD: '#3b2313',
      teal: '#2fb2c4', tealL: '#6fd6e2', tealD: '#1f8a99', tealDD: '#166874',
      chrome: '#d7dade', chromeD: '#8c9097',
      interior: '#2e1e12'
    };
    var FONT = {
      A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
      G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
      M: '10001/11011/10101/10001/10001', N: '1001/1101/1011/1001/1001', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
      S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '10001/10001/10101/11011/10001', X: '101101010101101',
      Y: '101101010010010', Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
      '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001110',
      '&': '010101010101011', '-': '000000111000000', ' ': '000000000000000', '.': '000000000000010', '!': '010010010000010', '?': '110001010000010'
    };
    function glyph(ch) { var g = FONT[ch] || FONT['?']; return g.indexOf('/') >= 0 ? g.split('/') : [g.slice(0, 3), g.slice(3, 6), g.slice(6, 9), g.slice(9, 12), g.slice(12, 15)]; }
    return {
      hash: hash, shade: shade, mix: mix, C: C, FONT: FONT, glyph: glyph, PROPS: {}, HOOKS: {},
      SLEEVES: ['#efe8d6', '#ebe2cc', '#f1e4ad', '#e6cd7c', '#dcd6c6', '#c3bca9', '#efe8d6', '#2c2725', '#e9ddbd', '#d8b56c', '#f2ecdf', '#e4dccb', '#cfc8b4', '#efe8d6', '#f3e9c2'],
      SLEEVE_ACC: ['#b9443a', '#3f6fa6', '#5f8f4e', '#8b5aa0', '#d9783a', '#2b6b6b'],
      FONT_CSS: '"Noto Sans TC","PingFang TC","Heiti TC","Microsoft JhengHei","WenQuanYi Zen Hei",sans-serif'
    };
  })();
  function defO(type, spec) { O34.PROPS[type] = typeof spec === 'function' ? { draw: spec } : spec; }
  function hookO(name, fn) { O34.HOOKS[name] = fn; }

  // 斜俯視畫筆：美術格座標 → 裝置像素。T＝{ ctx, k, cx, cy, meas([x0,y0,x1,y1]｜null：只量外框), cover(id)→img, used{}, pool[] }
  var markIds = new Map(), markN = 1;   // 顏色、字、圖 → 號碼
  function idOf(c) {
    if (c == null) return 0; if (typeof c === 'number') return c * 64 | 0;
    if (typeof c === 'object') return c.__dipN || (c.__dipN = ++markN);
    var n = markIds.get(c); if (!n) { if (markIds.size > 4000) markIds.clear(); markIds.set(c, n = ++markN); } return n;
  }
  function OPainter(T) {
    function X(x) { return Math.round((x - T.cx) * T.k); }
    function Y(y) { return Math.round((y - T.cy) * T.k); }
    // 量外框時順便算指紋 T.h（每一筆的位置、大小、顏色、圖）：指紋跟上一格一樣＝畫出來一模一樣，不用重畫（v186）
    function mark(v) { T.h = Math.imul((T.h | 0) ^ v, 16777619) + 0x9e37 | 0; }
    function grow(x, y, w, h, c) { var m = T.meas; T.n = (T.n | 0) + 1; mark(x * 64 | 0); mark(y * 64 | 0); mark(w * 4096 + h * 64 | 0); mark(idOf(c)); if (x < m[0]) m[0] = x; if (y < m[1]) m[1] = y; if (x + w > m[2]) m[2] = x + w; if (y + h > m[3]) m[3] = y + h; }
    function font(size, bold) { return (bold ? 'bold ' : '') + (size * T.k) + 'px ' + O34.FONT_CSS; }
    var P = {
      C: O34.C, shade: O34.shade, mix: O34.mix, hash: O34.hash, X: X, Y: Y,
      get k() { return T.k; }, get ctx() { return T.ctx; },
      r: function (x, y, w, h, c) {
        if (!(w > 0 && h > 0)) return;
        if (T.meas) { grow(x, y, w, h, c); return; }
        var ctx = T.ctx, x0 = X(x), y0 = Y(y); ctx.fillStyle = c; ctx.fillRect(x0, y0, X(x + w) - x0, Y(y + h) - y0);
      },
      p: function (x, y, c) { P.r(x, y, 1, 1, c); },
      cut: function () { if (T.meas && T.parts) T.parts(); },   // 一個道具分開畫好幾顆（泡泡）：畫完一顆叫一次，量外框時一顆一個框
      a: function (al, fn) { if (T.meas) { mark(al * 4096 | 0); fn(); mark(7); return; } var c = T.ctx, g = c.globalAlpha; c.globalAlpha = g * al; try { fn(); } finally { c.globalAlpha = g; } },
      ell: function (cx, cy, rx, ry, c) {
        for (var yy = Math.floor(cy - ry); yy <= Math.ceil(cy + ry); yy++) {
          var dy = (yy + 0.5 - cy) / ry; if (Math.abs(dy) > 1) continue;
          var hw = rx * Math.sqrt(1 - dy * dy), x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
          if (x1 > x0) P.r(x0, yy, x1 - x0, 1, c);
        }
      },
      line: function (x0, y0, x1, y1, c) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (var i = 0; i <= n; i++) P.p(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); },
      ptext: function (s, x, y, c) {
        s = String(s).toUpperCase(); var cx = x;
        for (var i = 0; i < s.length; i++) { var rows = O34.glyph(s[i]); for (var j = 0; j < 5; j++) for (var b = 0; b < rows[j].length; b++) if (rows[j][b] === '1') P.p(cx + b, y + j, c); cx += rows[0].length + 1; }
      },
      pwidth: function (s) { s = String(s).toUpperCase(); var w = -1; for (var i = 0; i < s.length; i++) w += O34.glyph(s[i])[0].length + 1; return w; },
      textW: function (s, size, bold) {
        var ctx = T.ctx || T.mctx; size = size || 7;
        if (!ctx || typeof ctx.measureText !== 'function') return String(s).length * size;
        ctx.font = font(size, bold); var m = ctx.measureText(String(s)); return (m && m.width ? m.width : String(s).length * size * T.k) / T.k;
      },
      text: function (s, x, y, o) {
        o = o || {}; var size = o.size || 7;
        if (T.meas) { var tw = String(s).length * size; grow(o.align === 'left' ? x : x - tw / 2, y - size / 2, tw, size, String(s) + '|' + (o.color || '') + (o.bold ? 'b' : '') + (o.dy || 0)); return; }
        var ctx = T.ctx; if (typeof ctx.fillText !== 'function') return;
        ctx.font = font(size, o.bold); ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.color || '#111';
        ctx.fillText(String(s), (x - T.cx) * T.k, (y - T.cy) * T.k + (o.dy || 0) * T.k);
      },
      cover: function (id, x, y, w, h, o) {
        o = o || {};
        if (T.meas) { grow(x, y, w, h, String(id) + '|' + (id && T.cover && T.cover(id) ? 1 : 0) + '|' + (o.clipY || 0) + '|' + (o.shade || 0) + '|' + (o.glare === false ? 1 : 0)); return; }
        if (T.used && id) T.used[id] = 1;
        var ctx = T.ctx, im = (id && T.cover) ? T.cover(id) : null;
        var dx = X(x), dy = Y(y), dw = X(x + w) - dx, dh = Y(y + h) - dy;
        ctx.save();
        if (o.clipY != null && ctx.clip) { ctx.beginPath(); ctx.rect(dx, dy, dw, Y(o.clipY) - dy); ctx.clip(); }
        if (im) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, dx, dy, dw, dh); ctx.imageSmoothingEnabled = false; }
        else { var hc = Math.floor(O34.hash(String(id).length, String(id || 'x').charCodeAt(0), 5) * O34.SLEEVE_ACC.length); ctx.fillStyle = O34.SLEEVE_ACC[hc]; ctx.fillRect(dx, dy, dw, dh); }
        if (o.shade) { ctx.fillStyle = 'rgba(20,10,0,' + o.shade + ')'; ctx.fillRect(dx, dy, dw, dh); }
        if (o.glare !== false) {   // 塑膠封套反光：兩條斜的細光
          var ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.16; ctx.fillStyle = '#ffffff';
          for (var i = 0; i < Math.min(w, h) - 2; i++) ctx.fillRect(X(x + 2 + i), Y(y + h - 3 - i), Math.ceil(T.k), Math.ceil(T.k));
          ctx.globalAlpha = ga;
        }
        ctx.restore();
      },
      // 美術格解析度的小圖（小人、圖示）：最近鄰放大到裝置像素
      img: function (cv, x, y, w, h) {
        if (!cv) return;
        if (T.meas) { grow(x, y, w, h, cv); return; }
        var x0 = X(x), y0 = Y(y), ctx = T.ctx; ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, x0, y0, X(x + w) - x0, Y(y + h) - y0);
      },
      // 字母列小圖（EMOTE、手指）：每格 q 美術格
      rows: function (rows, x, y, pal, q, o) {
        o = o || {}; q = q || 1; var w = rows[0].length;
        for (var j = 0; j < rows.length; j++) for (var i = 0; i < w; i++) {
          var ch = rows[j].charAt(o.flip ? w - 1 - i : i); if (ch === '.' || ch === ' ' || !ch) continue;
          P.r(x + i * q, y + j * q, q, q, o.sil || (pal && pal[ch]) || '#ff00ff');
        }
      },
      poolPick: function (seed) { var pool = T.pool || []; return pool.length ? pool[Math.floor(O34.hash(seed, 77, 3) * pool.length)] : null; }
    };
    return P;
  }

  // 走位：兩點之間有家具就繞（layout.nav 的路點＋每個道具的地面範圍 foot）
  function segHitsRect(a, b, r) {   // Liang–Barsky：線段 a→b 有沒有穿過矩形 r=[x,y,w,h]
    var x0 = a[0], y0 = a[1], dx = b[0] - x0, dy = b[1] - y0, t0 = 0, t1 = 1;
    var p = [-dx, dx, -dy, dy], q = [x0 - r[0], r[0] + r[2] - x0, y0 - r[1], r[1] + r[3] - y0];
    for (var i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return false; continue; }
      var t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t0 < t1;
  }
  function inRect(p, r) { return p[0] > r[0] && p[0] < r[0] + r[2] && p[1] > r[1] && p[1] < r[1] + r[3]; }

  // ---- 多邊形（腳下範圍、避障框）：[[x,y],…]，邊界上的點不算「在裡面」（跟 inRect／segHitsRect 一樣只算內部）
  function onSeg(p, a, b) {
    var cr = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (Math.abs(cr) > 1e-9 * (1 + Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]))) return false;
    return p[0] >= Math.min(a[0], b[0]) - 1e-9 && p[0] <= Math.max(a[0], b[0]) + 1e-9 && p[1] >= Math.min(a[1], b[1]) - 1e-9 && p[1] <= Math.max(a[1], b[1]) + 1e-9;
  }
  function inPoly(p, poly) {   // 嚴格在裡面（邊界上＝false）
    var n = poly.length, inside = false;
    for (var i = 0, j = n - 1; i < n; j = i++) {
      var a = poly[j], b = poly[i];
      if (onSeg(p, a, b)) return false;
      if ((b[1] > p[1]) !== (a[1] > p[1]) && p[0] < (a[0] - b[0]) * (p[1] - b[1]) / (a[1] - b[1]) + b[0]) inside = !inside;
    }
    return inside;
  }
  // 線段 a→b 有沒有穿過多邊形內部：找出線段碰到每條邊的參數 t，相鄰兩個 t 的中點只要有一個嚴格在裡面就算穿過
  // （沿著邊走、只擦過角＝不算，跟 segHitsRect 一樣）
  function segHitsPoly(a, b, poly) {
    var dx = b[0] - a[0], dy = b[1] - a[1], ts = [0, 1], n = poly.length;
    for (var i = 0, j = n - 1; i < n; j = i++) {
      var p = poly[j], q = poly[i], ex = q[0] - p[0], ey = q[1] - p[1], den = dx * ey - dy * ex;
      var wx = p[0] - a[0], wy = p[1] - a[1];
      if (Math.abs(den) < 1e-12) {   // 平行：共線就把這條邊的兩端投影到線段上
        if (Math.abs(wx * dy - wy * dx) > 1e-9) continue;
        var dd = dx * dx + dy * dy; if (!dd) continue;
        [p, q].forEach(function (v) { var t = ((v[0] - a[0]) * dx + (v[1] - a[1]) * dy) / dd; if (t > 0 && t < 1) ts.push(t); });
        continue;
      }
      var t = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
      if (t > 0 && t < 1 && u >= -1e-12 && u <= 1 + 1e-12) ts.push(t);
    }
    ts.sort(function (x, y) { return x - y; });
    for (var k = 1; k < ts.length; k++) {
      if (ts[k] - ts[k - 1] < 1e-9) continue;
      var tm = (ts[k] + ts[k - 1]) / 2;
      if (inPoly([a[0] + dx * tm, a[1] + dy * tm], poly)) return true;
    }
    return false;
  }
  function rectPoly(r) { return [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]]; }
  // 一組矩形的聯集 → 階梯形多邊形（順時針：上緣左→右、下緣右→左）。按 x 的分界切成直條，每條取蓋到它的矩形的最上與最下；
  // 沒蓋到的直條（縫）照兩邊補起來（gapFix 記最寬的縫，check-shops 擋 >2 格）。同一直條裡有兩段（中間空著）也當一段（保守）
  function rectsPoly(rects) {
    var xs = [];
    rects.forEach(function (r) { xs.push(r[0], r[0] + r[2]); });
    xs = xs.sort(function (a, b) { return a - b; }).filter(function (v, i, A) { return i === 0 || v !== A[i - 1]; });
    var S = [];
    for (var i = 0; i + 1 < xs.length; i++) {
      var x0 = xs[i], x1 = xs[i + 1], t = Infinity, b = -Infinity;
      rects.forEach(function (r) { if (r[0] <= x0 && r[0] + r[2] >= x1) { t = Math.min(t, r[1]); b = Math.max(b, r[1] + r[3]); } });
      S.push({ x0: x0, x1: x1, t: t, b: b });
    }
    var gap = 0;
    S.forEach(function (s, i) {
      if (s.t < Infinity) return;
      var L0 = null, R0 = null, k;
      for (k = i - 1; k >= 0; k--) if (S[k].t < Infinity) { L0 = S[k]; break; }
      for (k = i + 1; k < S.length; k++) if (S[k].t < Infinity) { R0 = S[k]; break; }
      var w = (R0 ? R0.x0 : s.x1) - (L0 ? L0.x1 : s.x0); gap = Math.max(gap, w);
      s.t = Math.min(L0 ? L0.t : Infinity, R0 ? R0.t : Infinity); s.b = Math.max(L0 ? L0.b : -Infinity, R0 ? R0.b : -Infinity);
    });
    var pts = [], n = S.length;
    pts.push([S[0].x0, S[0].t]);
    for (i = 1; i < n; i++) if (S[i].t !== S[i - 1].t) { pts.push([S[i].x0, S[i - 1].t]); pts.push([S[i].x0, S[i].t]); }
    pts.push([S[n - 1].x1, S[n - 1].t]); pts.push([S[n - 1].x1, S[n - 1].b]);
    for (i = n - 1; i > 0; i--) if (S[i].b !== S[i - 1].b) { pts.push([S[i].x0, S[i].b]); pts.push([S[i].x0, S[i - 1].b]); }
    pts.push([S[0].x0, S[0].b]);
    pts.gapFix = gap;
    return pts;
  }
  function polyBox(poly) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    poly.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    return [x0, y0, x1 - x0, y1 - y0];
  }

  // ---- 腳下範圍（FIXLIST 1，店主：「不要跨過中島唱片區」）
  // 斜俯視裡人腳站的那一格＝畫面上那一格：腳落在道具「畫出來的範圍」裡，不是站在道具上，就是被道具蓋住腳（看起來走在箱子裡）。
  // 所以站立道具的腳下範圍＝它實際畫出來的那一塊（用畫筆量，不是猜的）：
  //   左右＝畫出來的最左到最右；上緣＝最上面一列「連續 ≥3 格不透明」的那列（1–2 格寬的細柱：箱子的鉻管、燈桿、耳機線不算）；
  //   下緣＝地板前緣 o.y 與畫出來的最下緣取大的（地上半透明的影子不算）；再跟道具自己的 foot（地面那塊）取聯集。
  //   L.footprints.behind＝{道具 id: [xa, xb]}（櫃檯、唱盤台）：老闆站在它後面（spots.counter、ref；被它擋住腳是故意的）——
  //     x 在 xa–xb 之間、地面那塊後面那一條（畫出來的上緣到 o.y−d）留給老闆站（口袋）；其餘照畫出來的整塊。
  //     櫃檯的口袋＝整個寬（老闆在櫃檯後面走動）；唱盤台的口袋＝轉盤那一段（裁判站在轉盤正後面），兩側照擋，別人不會從唱盤台上走過去。
  //   L.footprints.groups（中島）：成員合成一塊多邊形（rectsPoly，欄間的縫補起來）。避障（navObstacles，加 navMargin）、
  //   check-shops 的「路線不穿家具」、shop.test、dev/stage-harness 的路線圖都用這一份。
  var FOOT_PAD = 24;
  function maskPainter(W, H) {
    var MW = W + 2 * FOOT_PAD, MH = H + 2 * FOOT_PAD, M = new Uint8Array(MW * MH), clip = null;
    var ctx = {
      globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '7px sans-serif', textAlign: 'center', textBaseline: 'middle', imageSmoothingEnabled: false, imageSmoothingQuality: 'low',
      fillRect: function (x, y, w, h) {
        if (!(w > 0 && h > 0) || ctx.globalAlpha < 0.99 || /^rgba\(/.test(String(ctx.fillStyle))) return;   // 半透明＝影子、光、反光，不算道具本體
        var x0 = x, y0 = y, x1 = x + w, y1 = y + h;
        if (clip) { x0 = Math.max(x0, clip[0]); y0 = Math.max(y0, clip[1]); x1 = Math.min(x1, clip[0] + clip[2]); y1 = Math.min(y1, clip[1] + clip[3]); }
        x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(MW, Math.ceil(x1)); y1 = Math.min(MH, Math.ceil(y1));
        for (var yy = y0; yy < y1; yy++) for (var xx = x0; xx < x1; xx++) M[yy * MW + xx] = 1;
      },
      fillText: function (s, x, y) {   // 字：每字一個字級寬的方塊（量外框用；中文標籤都在自己的底框裡）
        var m = /([\d.]+)px/.exec(ctx.font || ''), sz = m ? +m[1] : 7, w = String(s).length * sz;
        var x0 = ctx.textAlign === 'left' ? x : ctx.textAlign === 'right' ? x - w : x - w / 2;
        ctx.fillRect(x0, y - sz / 2, w, sz);
      },
      measureText: function (t) { var m = /([\d.]+)px/.exec(ctx.font || ''); return { width: String(t).length * (m ? +m[1] : 7) }; },
      drawImage: function () {}, save: function () {}, restore: function () { clip = null; }, beginPath: function () {}, rect: function (x, y, w, h) { clip = [x, y, w, h]; }, clip: function () {},
      fill: function () {}, stroke: function () {}, moveTo: function () {}, lineTo: function () {}, arc: function () {}, closePath: function () {}, setTransform: function () {}, translate: function () {}, scale: function () {}
    };
    return { ctx: ctx, M: M, MW: MW, MH: MH, T: { ctx: ctx, k: 1, cx: -FOOT_PAD, cy: -FOOT_PAD, meas: null, cover: function () { return null; }, used: {}, pool: [] } };
  }
  // 道具畫出來的範圍（不透明、不含影子）：{ x0, x1, top（最上面一列連續 ≥3 格）, topAny（最上面一格）, bottom }｜null
  function drawnExtent(o, PR, S) {
    var sp = PR[o.type]; if (!sp || !sp.draw) return null;
    var W = (S.L && S.L.size && S.L.size[0]) || 320, H = (S.L && S.L.size && S.L.size[1]) || 320, mp = maskPainter(W, H);
    try { sp.draw(OPainter(mp.T), o, S); } catch (e) { return null; }
    var M = mp.M, MW = mp.MW, MH = mp.MH, x0 = Infinity, x1 = -Infinity, top = Infinity, topAny = Infinity, bottom = -Infinity;
    for (var y = 0; y < MH; y++) {
      var run = 0, wide = false, any = false;
      for (var x = 0; x < MW; x++) {
        if (M[y * MW + x]) { any = true; run++; if (run >= 3) wide = true; if (x < x0) x0 = x; if (x + 1 > x1) x1 = x + 1; } else run = 0;
      }
      if (any) { if (y < topAny) topAny = y; bottom = y + 1; }
      if (wide && y < top) top = y;
    }
    if (!(x1 > x0) || top === Infinity) return null;
    return { x0: x0 - FOOT_PAD, x1: x1 - FOOT_PAD, top: top - FOOT_PAD, topAny: topAny - FOOT_PAD, bottom: bottom - FOOT_PAD };
  }
  function sceneFor(L) { return { L: L, layout: L, W: L.size && L.size[0], H: L.size && L.size[1], state: {}, t: 0, rt: 0, frame: 0, card: function () { return null; } }; }
  function standing(o, PR) { var sp = PR[o.type], ly = propLayerO(o, PR); return !!sp && !o.hidden && ly !== 'wall' && ly !== 'bg' && ly !== 'fx'; }
  // 一件站立道具的腳下範圍：矩形陣列 [[x, y, w, h]…]（見上；沒有口袋＝一個矩形）；量不到就退回 foot；兩個都沒有回 null。
  // behind＝[xa, xb]：口袋（見上）——回地面那塊＋口袋左右兩段畫出來的部分
  function propFoot(o, PR, S, behind) {
    PR = PR || O34.PROPS; var sp = PR[o.type]; if (!sp) return null;
    var f = sp.foot ? sp.foot(o) : null, d = drawnExtent(o, PR, S || {});
    if (!d) return f ? [f.slice()] : null;
    var fy = o.y != null ? o.y : d.bottom, x0 = d.x0, x1 = d.x1, y0 = d.top, y1 = Math.max(fy, d.bottom);
    if (f) { x0 = Math.min(x0, f[0]); x1 = Math.max(x1, f[0] + f[2]); y0 = Math.min(y0, f[1]); y1 = Math.max(y1, f[1] + f[3]); }
    if (!behind) return [[x0, y0, x1 - x0, y1 - y0]];
    var fb = f ? f[1] : fy - (o.d || 0), xa = Math.max(x0, behind[0]), xb = Math.min(x1, behind[1]), out = [[x0, fb, x1 - x0, y1 - fb]];
    if (xa > x0) out.push([x0, y0, xa - x0, fb - y0]);
    if (xb < x1) out.push([xb, y0, x1 - xb, fb - y0]);
    return out;
  }
  // 口袋那一條（不加邊）：[x, y, w, h]｜null（給 check-shops：只有站在口袋裡的人的路線可以進去）
  function pocketRect(o, PR, S, behind) {
    PR = PR || O34.PROPS; var sp = PR[o.type], d = sp && drawnExtent(o, PR, S || {}), f = sp && sp.foot ? sp.foot(o) : null; if (!d || !behind) return null;
    var fb = f ? f[1] : o.y - (o.d || 0), xa = Math.max(d.x0, behind[0]), xb = Math.min(d.x1, behind[1]);
    return xb > xa && fb > d.top ? [xa, d.top, xb - xa, fb - d.top] : null;
  }
  // 整間店的腳下範圍：[{ id, props:[道具 id…], rects:[[x,y,w,h]…], poly:[[x,y]…], box, behind?:[xa,xb], pocket?:[x,y,w,h] }]（站立、沒 hidden、block 不是 false 的道具；
  // 群組＝一塊多邊形）。PR 預設 O34.PROPS；margin＝[mx,my]（或 function(那一塊的 id) → [mx,my]）時每個成員矩形先往外加邊再合（navObstacles 用）
  function footprints(L, PR, margin) {
    PR = PR || O34.PROPS; var S = sceneFor(L), F = L.footprints || {}, groups = F.groups || {}, bh = F.behind || {}, gOf = {}, out = [], byG = {};
    Object.keys(groups).forEach(function (g) { (groups[g] || []).forEach(function (id) { gOf[id] = g; }); });
    (L.props || []).forEach(function (o, i) {
      if (!standing(o, PR) || o.block === false) return;
      var id = o.id || (o.type + '#' + i), b = Array.isArray(bh[id]) ? bh[id] : null, rs = propFoot(o, PR, S, b); if (!rs) return;
      var g = gOf[id], m = typeof margin === 'function' ? margin(g || id) : margin, mx = m ? m[0] : 0, my = m ? m[1] : 0;
      if (mx || my) rs = rs.map(function (r) { return [r[0] - mx, r[1] - my, r[2] + 2 * mx, r[3] + 2 * my]; });
      if (g) { if (!byG[g]) { byG[g] = { id: g, props: [], rects: [] }; out.push(byG[g]); } byG[g].props.push(id); rs.forEach(function (r) { byG[g].rects.push(r); }); return; }
      var e = { id: id, props: [id], rects: rs };
      if (b) { e.behind = b.slice(); e.pocket = pocketRect(o, PR, S, b); }
      out.push(e);
    });
    out.forEach(function (f) { f.poly = f.rects.length === 1 ? rectPoly(f.rects[0]) : rectsPoly(f.rects); f.gap = f.poly.gapFix || 0; f.box = polyBox(f.poly); });
    return out;
  }
  // 避障框：腳下範圍加 navMargin（每件道具的矩形各自加邊再合；L.footprints.margin 可以逐塊指定）＋ layout.obstacles（直接給的矩形）
  function navObstacles(L) {
    var m = L.navMargin || [5, 2], mm = (L.footprints && L.footprints.margin) || {};
    var out = footprints(L, O34.PROPS, function (id) { return mm[id] || m; }).map(function (f) { return { id: f.id, poly: f.poly, box: f.box }; });
    (L.obstacles || []).forEach(function (r, i) { out.push({ id: 'obstacles[' + i + ']', poly: rectPoly(r), box: r.slice() }); });
    return out;
  }
  // 障礙可以是 {poly, box} 或舊式矩形 [x,y,w,h]
  function inObs(p, o) {
    if (Array.isArray(o) && typeof o[0] === 'number') return inRect(p, o);
    var b = o.box; if (b && !(p[0] > b[0] && p[0] < b[0] + b[2] && p[1] > b[1] && p[1] < b[1] + b[3])) return false;
    return inPoly(p, o.poly || o);
  }
  function segHitsObs(p, q, o) {
    if (Array.isArray(o) && typeof o[0] === 'number') return segHitsRect(p, q, o);
    var b = o.box; if (b && !segHitsRect(p, q, [b[0] - 1e-6, b[1] - 1e-6, b[2] + 2e-6, b[3] + 2e-6]) && !inRect(p, b) && !inRect(q, b)) return false;
    return segHitsPoly(p, q, o.poly || o);
  }
  // 線段 p→q 不穿過任何障礙（端點本身在框裡的那個框跳過：spot 站在框裡由 check-shops 擋）
  function navClear(obs, p, q) { for (var i = 0; i < obs.length; i++) { var r = obs[i]; if (inObs(p, r) || inObs(q, r)) continue; if (segHitsObs(p, q, r)) return false; } return true; }
  // SPEC-v4 §2.4.5：走不到回 null（不再回 [b]＝直線穿家具）；自己絕不丟例外。呼叫端一定要處理 null（routed()、api.route、stage.duelIn、check-shops、shop.test）
  function navRoute(L, a, b, obs) {
    try {
      obs = obs || navObstacles(L);
      if (navClear(obs, a, b)) return [b];
      var N = [a].concat((L.nav || []).map(function (p) { return [p[0], p[1]]; }), [b]), n = N.length, dist = [], prev = [], done = [];
      for (var i = 0; i < n; i++) { dist.push(Infinity); prev.push(-1); done.push(false); }
      dist[0] = 0;
      for (;;) {
        var u = -1; for (var j = 0; j < n; j++) if (!done[j] && dist[j] < Infinity && (u < 0 || dist[j] < dist[u])) u = j;
        if (u < 0 || u === n - 1) break; done[u] = true;
        for (var v = 0; v < n; v++) {
          if (done[v] || v === u) continue;
          var d = Math.hypot(N[v][0] - N[u][0], N[v][1] - N[u][1]);
          if (dist[u] + d < dist[v] && navClear(obs, N[u], N[v])) { dist[v] = dist[u] + d; prev[v] = u; }
        }
      }
      if (prev[n - 1] < 0) return null;
      var path = [], c = n - 1; while (c > 0) { path.unshift(N[c]); c = prev[c]; }
      return path;
    } catch (e) { return null; }
  }
  // 執行期退路（非嚴格模式，§2.4.5）：先走到「從起點直線走得到、離終點最近」的 nav 點，再 navRoute(那個點, 終點)；
  // 還是走不到就直線走過去（人仍在走、看得到）。回 { pts, how:'detour'|'straight' }，絕不回 null、絕不瞬移
  function navFallback(L, a, b, obs) {
    obs = obs || navObstacles(L);
    var best = null, bd = Infinity;
    (L.nav || []).forEach(function (p) {
      if ((p[0] === a[0] && p[1] === a[1]) || !navClear(obs, a, p)) return;
      var d = Math.hypot(p[0] - b[0], p[1] - b[1]); if (d < bd) { bd = d; best = [p[0], p[1]]; }
    });
    if (best) { var r = navRoute(L, best, b, obs); if (r) return { pts: [best].concat(r), how: 'detour' }; }
    return { pts: [b], how: 'straight' };
  }

  // ===================================================================== 走路朝向（v5 第五項：往上走背面、往下正面、橫走側面；第一步沒有側面圖時橫走＝正面左右翻）
  // faceDir(cur, dx, dy, o) → { dir, flip, at }：純函式（Node 測得到；stepActors 每一步叫一次）
  //   cur＝{ dir:'front'|'back'|'side', flip, at:上次換向的時間（秒）}
  //   (dx, dy)＝剩下到這個路點的向量（美術格；斜俯視地板 1:1，y 越大越靠近鏡頭）。用「剩下的」不用每格位移：同一段裡方向不變
  //   o＝{ t:現在（秒，走路時鐘）, seg:這一段起點時的長度, hi:55, lo:35, minSeg:6, hold:0.12, side:false }
  // 遲滯（方向要明顯換了才轉、不會抖）：θ＝atan2(|dy|, |dx|)。θ ≥ hi → 上下（dy<0＝背面、dy>0＝正面）；θ ≤ lo → 橫走
  //   （o.side＝有側面圖（stepActors 看 DipLabChars.DIRS）→ 'side'，沒有 → 'front'；flip＝往左）；中間 → 保持原方向。這一段短於 minSeg 格 → 不轉。
  //   換過方向後 hold 秒內不再換（flip 也算）。flip 只在橫走時更新：上下走保留原本的左右（單肩包、單片眼鏡不會往下走時突然換邊）
  var FACE = { hi: 55, lo: 35, minSeg: 6, hold: 0.12, arrive: 0.2 };
  // 到站之後朝哪（審查修正：走完留在背面＝來客畫面、門邊等的客人一直是後腦勺）：預設轉回正面；只有「面向東西」的站位照表
  //   FACE_AT＝預設表（試聽桌：戴著桌邊的耳機面向桌子）；layout.faceAt 可以蓋／加（{ 站名: 'front'|'back'|'keep' }，keep＝留在最後走的方向）
  //   arriveDir(L, 站名, 現在的朝向) → 'front'|'back'|…：純函式；stepActors 在到站 FACE.arrive 秒（走路時鐘）後才轉，
  //   接連走（walk().then(walk)）不會在中間那站閃一格正面（迴圈 10 fps，一格就 100 ms）
  var FACE_AT = { listen: 'back' };
  function arriveDir(L, name, cur) {
    var fa = (L && L.faceAt) || {}, v = Object.prototype.hasOwnProperty.call(fa, name) ? fa[name] : FACE_AT[name];
    if (v === 'keep') return cur || 'front';
    return v === 'back' || v === 'side' ? v : 'front';
  }
  function faceDir(cur, dx, dy, o) {
    cur = cur || {}; o = o || {};
    var res = { dir: cur.dir || 'front', flip: !!cur.flip, at: cur.at == null ? null : cur.at };
    var hi = o.hi != null ? o.hi : FACE.hi, lo = o.lo != null ? o.lo : FACE.lo, minSeg = o.minSeg != null ? o.minSeg : FACE.minSeg, hold = o.hold != null ? o.hold : FACE.hold;
    var len = Math.sqrt(dx * dx + dy * dy), seg = o.seg != null ? o.seg : len;
    if (!(len > 1e-6) || seg < minSeg) return res;
    if (res.at != null && o.t != null && o.t - res.at < hold) return res;
    var th = Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI, nd, nf = res.flip;
    if (th >= hi) nd = dy < 0 ? 'back' : 'front';
    else if (th <= lo) { nd = o.side ? 'side' : 'front'; nf = dx < 0; }
    else return res;
    if (nd !== res.dir || nf !== res.flip) { res.dir = nd; res.flip = nf; res.at = o.t == null ? null : o.t; }
    return res;
  }

  // ===================================================================== 命中（SPEC-v4 §2.4：看得到的形狀＋深度＋沒命中才容錯）
  // hot = { id, action, label, rect, shape:[[x,y,w,h],…], depth, sub?, parent?, pri?, enabled, occluder? }
  //   主熱點（道具的 hot、箱子的 bin）、子熱點（道具 hots(o,S)：牆上封面、矮櫃封面、櫃檯 now／cat；深度＝父道具＋0.01）、
  //   跟著人走（layout.hotspots 的 follow：深度＝那個人的 y＋0.5；沒 follow 的＝牆層 −1）、遮擋物（沒有主熱點的站立道具：植物、凳子、矮櫃、高櫃、唱盤台）。
  //   深度跟畫圖排序同一把尺（render：站立層按 o.y、人按 y）；wall＝−1、bg＝−2。
  function propLayerO(o, PR) { return o.layer || (PR[o.type] && PR[o.type].layer) || 'stand'; }
  function depthOf(o, PR) { var ly = propLayerO(o, PR); return ly === 'bg' ? -2 : ly === 'wall' ? -1 : (o.y != null ? o.y : 0); }
  // 道具看得到的外框：有 box 用 box；沒有就量它畫出來的範圍（OPainter 量外框模式，純計算）；量不到才退回 [x, y−h, w, h]
  function propVisBox(o, PR, S) {
    var sp = PR[o.type];
    if (sp && sp.box) return sp.box(o).map(Math.round);
    if (sp && sp.draw) {
      try {
        var T = { ctx: null, k: 1, cx: 0, cy: 0, meas: [1e9, 1e9, -1e9, -1e9], cover: null, used: null, pool: [] };
        sp.draw(OPainter(T), o, S); var m = T.meas;
        if (m[2] > m[0] && m[3] > m[1]) { var x0 = Math.floor(m[0]), y0 = Math.floor(m[1]); return [x0, y0, Math.ceil(m[2]) - x0, Math.ceil(m[3]) - y0]; }
      } catch (_) {}
    }
    return [o.x || 0, (o.y || 0) - (o.h || 8), o.w || 8, o.h || 8];
  }
  function shapeBox(shape) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    shape.forEach(function (r) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[0] + r[2]); y1 = Math.max(y1, r[1] + r[3]); });
    return [x0, y0, x1 - x0, y1 - y0];
  }
  function inShape(h, x, y) { var s = h.shape; for (var i = 0; i < s.length; i++) { var r = s[i]; if (x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3]) return true; } return false; }
  function shapeArea(h) { var a = 0; h.shape.forEach(function (r) { a += r[2] * r[3]; }); return a; }
  // 跟著人走的熱點：rect／shape／depth 跟著那個人（a＝{x,y,hidden,outside,look}；沒有人＝gone）
  //   h.minY（活店 SPEC-H §5.1）：那個人的腳底 y < minY 時也算 gone（走在門口、後走道、進門走廊那幾秒點不到人，不把點封面／特價箱誤開成聊天）
  function followHot(h, a, KS) {
    var rel = h.rel || [-5 * (KS || 3), -15 * (KS || 3), 10 * (KS || 3), 10 * (KS || 3)];
    h.gone = !a || !!a.hidden || !!a.outside || a.look === false || (h.minY != null && a.y < h.minY);
    if (h.gone) return h;
    h.rect = [Math.round(a.x) + rel[0], Math.round(a.y) + rel[1], rel[2], rel[3]]; h.shape = [h.rect.slice()];
    h.depth = a.y + 0.5; h.cx = h.rect[0] + rel[2] / 2; h.cy = h.rect[1] + rel[3] / 2;
    return h;
  }
  // 純函式（給 shop.js 自己、Node 測試、檢查工具）：L＝layout、PROPS＝O34.PROPS（或任何 defO 表）、S＝道具用的場景物件（card(id)、state、actor(id)）
  function buildHotList(L, PROPS, S) {
    PROPS = PROPS || O34.PROPS;
    S = S || {};
    if (!S.L) S = Object.assign({ L: L, layout: L, W: L.size && L.size[0], H: L.size && L.size[1], state: {}, t: 0, rt: 0, frame: 0, card: function () { return null; } }, S);
    var KS = L.spriteScale || 3, out = [];
    (L.props || []).forEach(function (o, idx) { propHots(o, idx, PROPS, S, out); });
    (L.hotspots || []).forEach(function (h0, i) {
      var c = Object.assign({ order: 1000 + i }, h0); c.rect = (h0.rect || [0, 0, 1, 1]).slice(); c.shape = [c.rect.slice()]; c.depth = -1;
      if (c.follow) {
        var a = typeof S.actor === 'function' ? S.actor(c.follow) : null;
        if (!a) {   // 純函式用：layout.actors 一開始站的位置
          var la = (L.actors || []).filter(function (x) { return x.id === c.follow; })[0], sp0 = la && L.spots && L.spots[la.at];
          a = sp0 ? { x: sp0[0], y: sp0[1], outside: !!sp0[2] } : null;
        }
        followHot(c, a, KS);
      }
      out.push(c);
    });
    out.forEach(function (h, i) { h.idx = i; hotInit(h); });
    return out;
  }
  function hotInit(h) { if (h.enabled == null) h.enabled = !h.occluder; h.cx = h.rect[0] + h.rect[2] / 2; h.cy = h.rect[1] + h.rect[3] / 2; return h; }
  // 一個道具的熱點（主熱點、箱子、道具自己的子熱點；都沒有的站立道具＝遮擋物）接到 out 後面
  //   道具自己給的熱點帶 main＝不是子熱點（v9 盆栽：整盆＝一個可以點的東西，這時候不另外列遮擋物）
  function propHots(o, idx, PROPS, S, out) {
      var sp = PROPS[o.type]; if (!sp || o.hidden) return;
      var ly = propLayerO(o, PROPS); if (ly === 'fx') return;
      var depth = depthOf(o, PROPS), mains = [], ownMain = false;
      if (o.hot) {
        var hr = (o.hot.rect || propVisBox(o, PROPS, S)).map(Math.round);
        mains.push({ id: o.id || (o.type + idx), rect: hr, shape: [hr.slice()], depth: depth, label: o.hot.label, action: o.hot.action, prop: o, order: idx, pri: o.hot.pri || 0, noSparkle: !!o.hot.noSparkle, labelAt: o.hot.labelAt });
      }
      if (o.bin && o.bin.key) {
        var bb = propVisBox(o, PROPS, S);
        mains.push({ id: 'bin:' + o.bin.key, rect: bb, shape: [bb.slice()], depth: depth, label: o.bin.label || o.bin.key, action: 'crate:' + o.bin.key, prop: o, order: idx, pri: 0, bin: o.bin, stand: o.bin.stand || null });
      }
      mains.forEach(function (h) { out.push(h); });
      var parent = mains.length ? mains[mains.length - 1].id : null;
      if (sp.hots) (sp.hots(o, S) || []).forEach(function (h) {
        h.prop = o; h.order = idx; h.rect = h.rect.map(Math.round); h.shape = [h.rect.slice()];
        h.sub = !h.main; h.depth = depth + (h.sub ? 0.01 : 0); if (h.sub && parent) h.parent = parent;
        if (h.main) ownMain = true;
        out.push(h);
      });
      if (!mains.length && !ownMain && !sp.thru && ly !== 'wall' && ly !== 'bg') {   // sp.thru（v17）＝只是擺飾：不擋手指
        var ob = propVisBox(o, PROPS, S);
        // 0 寬／0 高的框擋不到任何一格：不列（v8 盲選小包 box 刻意 0 寬＝點小包就是點那一箱，不當遮擋物）
        if (ob[2] > 0 && ob[3] > 0) out.push({ id: '~' + (o.id || (o.type + idx)), occluder: true, rect: ob, shape: [ob.slice()], depth: depth, prop: o, order: idx, enabled: false });
      }
  }
  function hotRank(h) { return h.occluder ? 0 : h.sub ? 2 : 1; }
  // a 比 b 更前面（被點到）？深度大 → 子熱點 > 主熱點 > 遮擋物 → pri 大 → 面積小 → 順序後
  function hotBefore(a, b) {
    if (a.depth !== b.depth) return a.depth > b.depth;
    var ra = hotRank(a), rb = hotRank(b); if (ra !== rb) return ra > rb;
    if ((a.pri || 0) !== (b.pri || 0)) return (a.pri || 0) > (b.pri || 0);
    var aa = shapeArea(a), ab = shapeArea(b); if (aa !== ab) return aa < ab;
    if ((a.order || 0) !== (b.order || 0)) return (a.order || 0) > (b.order || 0);
    return (a.idx || 0) > (b.idx || 0);
  }
  // 這一格最上面的是誰（含遮擋物、含停用的；gone 的不算）
  function hitTop(hots, x, y) {
    var best = null;
    for (var i = 0; i < hots.length; i++) { var h = hots[i]; if (h.gone || !h.shape || !inShape(h, x, y)) continue; if (!best || hotBefore(h, best)) best = h; }
    return best;
  }
  function rectDist2(r, x, y) { var dx = Math.max(r[0] - x, 0, x - (r[0] + r[2] - 1)), dy = Math.max(r[1] - y, 0, y - (r[1] + r[3] - 1)); return dx * dx + dy * dy; }
  // SPEC-v4 §2.4.2：o.r＝容錯半徑（美術格）；o.enabled(h)（預設看 h.enabled）；o.raw＝回最上面那個（遮擋物、停用的也回，給工具算可見區）
  function hitPick(hots, x, y, o) {
    o = o || {};
    var en = typeof o.enabled === 'function' ? o.enabled : function (h) { return h.enabled !== false && !h.occluder; };
    var top = hitTop(hots, x, y);
    if (top) {
      if (o.raw) return top;
      if (top.occluder || !en(top)) {              // 被擋住／停用：不往後穿
        // h.near（片況 2026-12-24；老闆說「點我，我幫你洗」）：站在櫃子、牆前面的人，手指偏幾格落在他後面那塊上＝也算點他（擋在他前面的東西照舊擋住）
        var nb = null, nd = Infinity;
        hots.forEach(function (h) { if (!(h.near > 0) || h.gone || h.occluder || !h.shape || !en(h) || hotBefore(top, h)) return; h.shape.forEach(function (q) { var d2 = rectDist2(q, x, y); if (d2 <= h.near * h.near && d2 < nd) { nd = d2; nb = h; } }); });
        return nb;
      }
      if (!top.sub) {   // 主熱點、而它的子熱點也包含這點 → 子熱點
        for (var i = 0; i < hots.length; i++) { var s = hots[i]; if (s.sub && s.parent === top.id && !s.gone && en(s) && inShape(s, x, y)) return s; }
      }
      return top;
    }
    if (o.raw) return null;
    var r = o.r != null ? o.r : 6; if (!(r > 0)) return null;
    // h.slopLast（v9 盆栽）：容錯那一圈排最後——半徑內有別的熱點就讓給別人；只有它才輪到它（直接點中不受影響）
    var best = null, bd = r * r, last = null, ld = r * r;
    hots.forEach(function (h) {
      if (h.gone || h.occluder || !h.shape || !en(h)) return;
      var d = Infinity; h.shape.forEach(function (q) { d = Math.min(d, rectDist2(q, x, y)); });
      if (h.slopLast) { if (d <= ld && (!last || d < ld || hotBefore(h, last))) { ld = d; last = h; } return; }
      if (d <= bd && (!best || d < bd || hotBefore(h, best))) { bd = d; best = h; }
    });
    return best || last;
  }
  // 可見區（不在任何更前面的形狀裡）：在 clip=[x,y,w,h] 內，最上面就是 h 的格子。回 { box:[x0,y0,w,h], m:Uint8Array, n }
  // withSubs：子熱點蓋住的那幾格也算（描框用：後牆矮櫃的框圍住整個櫃子，不在每張封面周圍挖洞）
  function hotRegion(hots, h, clip, withSubs) {
    if (!h || h.gone || !h.shape) return null;
    var b = shapeBox(h.shape), x0 = Math.max(b[0], clip ? clip[0] : -1e9), y0 = Math.max(b[1], clip ? clip[1] : -1e9);
    var x1 = Math.min(b[0] + b[2], clip ? clip[0] + clip[2] : 1e9), y1 = Math.min(b[1] + b[3], clip ? clip[1] + clip[3] : 1e9);
    if (x1 <= x0 || y1 <= y0) return null;
    var w = x1 - x0, hh = y1 - y0, m = new Uint8Array(w * hh), n = 0;
    var cand = hots.filter(function (q) { return q === h || (!q.gone && q.shape && hotBefore(q, h) && q.shape.some(function (r) { return r[0] < x1 && r[0] + r[2] > x0 && r[1] < y1 && r[1] + r[3] > y0; })); });
    for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) { var t = hitTop(cand, x, y); if (t === h || (withSubs && t && t.sub && t.parent === h.id && inShape(h, x, y))) { m[(y - y0) * w + (x - x0)] = 1; n++; } }
    return n ? { box: [x0, y0, w, hh], m: m, n: n } : null;
  }
  // 可見區裡「最裡面」的一格（離邊界最遠；並列取離重心最近）：真點一定點得到、四捨五入也不會滑出去
  function regionCenter(R) {
    if (!R) return null;
    var w = R.box[2], hh = R.box[3], m = R.m, D = new Int32Array(w * hh), BIG = 1e6, i, x, y;
    for (y = 0; y < hh; y++) for (x = 0; x < w; x++) {
      i = y * w + x; if (!m[i]) { D[i] = 0; continue; }
      var v = BIG; v = Math.min(v, x > 0 ? D[i - 1] + 1 : 1, y > 0 ? D[i - w] + 1 : 1, (x > 0 && y > 0) ? D[i - w - 1] + 1 : 1, (x < w - 1 && y > 0) ? D[i - w + 1] + 1 : 1);
      D[i] = v;
    }
    for (y = hh - 1; y >= 0; y--) for (x = w - 1; x >= 0; x--) {
      i = y * w + x; if (!m[i]) continue;
      D[i] = Math.min(D[i], x < w - 1 ? D[i + 1] + 1 : 1, y < hh - 1 ? D[i + w] + 1 : 1, (x < w - 1 && y < hh - 1) ? D[i + w + 1] + 1 : 1, (x > 0 && y < hh - 1) ? D[i + w - 1] + 1 : 1);
    }
    var sx = 0, sy = 0; for (i = 0; i < m.length; i++) if (m[i]) { sx += i % w; sy += (i / w) | 0; }
    var gx = sx / R.n, gy = sy / R.n, best = -1, bv = -1, bg = Infinity;
    for (i = 0; i < m.length; i++) {
      if (!m[i]) continue; var d = D[i], g = Math.hypot(i % w - gx, ((i / w) | 0) - gy);
      if (d > bv || (d === bv && g < bg)) { bv = d; bg = g; best = i; }
    }
    return { x: R.box[0] + best % w, y: R.box[1] + ((best / w) | 0), depth: bv };
  }
  // 可見區外圍一圈（描框用：畫在可見區外面那一格，被前面的箱子擋住的部分不描）
  function regionOutline(R) {
    if (!R) return [];
    var w = R.box[2], hh = R.box[3], m = R.m, out = [];
    function on(x, y) { return x >= 0 && y >= 0 && x < w && y < hh && m[y * w + x] === 1; }
    for (var y = -1; y <= hh; y++) for (var x = -1; x <= w; x++) {
      if (on(x, y)) continue;
      if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x - 1, y - 1) || on(x + 1, y - 1) || on(x - 1, y + 1) || on(x + 1, y + 1)) out.push([R.box[0] + x, R.box[1] + y]);
    }
    return out;
  }

  function mountOblique(host, layout, opts) {
    opts = opts || {};
    var L = layout, W = L.size[0], H = L.size[1], OP = O34.PROPS;
    var KS = L.spriteScale || 3, KE = L.iconScale || 2;   // 小人一格＝KS 美術格；頭上圖示一格＝KE
    var spritePal = Object.assign({}, DEFAULT_PAL, opts.spritePal || {});
    var view = document.createElement('canvas'); view.className = 'ds-canvas'; view.setAttribute('aria-hidden', 'true');
    var vctx = view.getContext('2d');
    var overlay = document.createElement('div'); overlay.className = 'ds-overlay';
    host.classList.add('ds-host'); host.innerHTML = ''; host.appendChild(view); host.appendChild(overlay);
    var state = { door: (L.ambience && L.ambience.door) || 'closed', playing: !(L.ambience && L.ambience.playing === false), t: 0, rt: 0, frame: 0, spot: null, flash: null, reveal: 0, hover: null, hi: [], poke: {}, decks: {}, fx: null, dim: 1 };
    var actors = {}, hots = [], destroyed = false, allowFn = null, sparkleOn = opts.sparkle !== false;
    var k = 4, scale = 4 / 3, vy = 0, vh = H, hostW = 0, stripOn = false;   // stripOn：舞台說現在是唱盤區橫條（strip 高螢幕會往上長，不能只看 vh）
    var cam = { y: 0, h: H, dev: null };
    var c0 = (L.cameras || {}).full; if (c0) { cam.y = c0.y; cam.h = c0.h; }
    var cardOf = function (id) { return (opts.cards && opts.cards[id]) || (opts.extraCards && opts.extraCards[id]) || null; };
    function spd() { var s = typeof opts.speed === 'function' ? opts.speed() : (opts.speed || 1); return s > 0 ? s : 1; }
    var pool = (L.coverPool && L.coverPool.length) ? L.coverPool.filter(function (id) { return cardOf(id); }) : Object.keys(opts.cards || {}).filter(function (id) { var c = cardOf(id); return c && !c.pool && (c.localCover || c.coverUrl); }).sort();   // 只取核心卡（第 B 波：精選新卡的封面晚到，混進來牆上會變、不可重現）

    // ---------------- 封面（裝置解析度，原圖平滑縮小；不用 CORS：畫布只畫不讀）
    var imgs = {}, cache = null, coverQ = 0;
    function coverURL(id) {
      var c = cardOf(id); if (!c) return null;
      if (c.localCover) { try { return new URL(c.localCover, new URL(opts.coverBase || './', location.href)).href; } catch (_) { return c.localCover; } }
      return c.coverUrl || null;
    }
    function coverImg(id) {
      var u = coverURL(id); if (!u) return null;
      var e = imgs[u];
      if (!e) {
        e = imgs[u] = { img: new Image(), ok: false, ids: {} }; e.ids[id] = 1;
        var im = e.img, c = cardOf(id); im.decoding = 'async';
        im.onload = function () { e.ok = true; if (!destroyed) coverLoaded(e); };
        im.onerror = function () { if (c && c.localCover && c.coverUrl && im.src !== c.coverUrl) im.src = c.coverUrl; };
        im.src = u;   // 不用 CORS：畫布只畫不讀（不取像素），跟頁面上的 <img> 共用快取
      } else e.ids[id] = 1;
      return e.ok ? e.img : null;
    }
    function coverLoaded(e) {
      if (!cache) return;
      var any = false;
      cache.entries.forEach(function (en) { for (var id in e.ids) if (en.used[id]) { en.dirty = true; any = true; } });
      if (any && !coverQ) coverQ = setTimeout(function () { coverQ = 0; if (!destroyed) { refreshDirty(); render(); } }, 100);   // 封面陸續到：合併成每 100 ms 重烘一次（SPEC-v4 §6.4）
    }

    // ---------------- 畫筆目標與場景物件 S（給道具用）
    var T = { ctx: vctx, k: k, cx: 0, cy: 0, meas: null, cover: coverImg, used: null, pool: pool };
    var P = OPainter(T);
    var S = {
      L: L, layout: L, W: W, H: H, state: state, card: cardOf,
      get t() { return state.t; }, get rt() { return state.rt; }, get frame() { return state.frame; },
      outsideCount: function () { var n = 0; for (var id in actors) { var a = actors[id]; if (!a.hidden && a.outside && hasLook(a)) n++; } return n; },
      // v9 盆栽：有沒有人停在 (x,y) 附近（±rx、±ry 美術格；走過去的不算）——水滴泡泡要不要讓到右上
      standing: function (x, y, rx, ry) { for (var id in actors) { var a = actors[id]; if (!a.hidden && !a.outside && !a.moving && hasLook(a) && Math.abs(a.x - x) <= rx && Math.abs(a.y - y) <= ry) return true; } return false; },
      drawOutside: function (P2, rect) {
        var list = Object.keys(actors).map(function (id) { return actors[id]; }).filter(function (a) { return !a.hidden && a.outside && hasLook(a); });
        if (!list.length) return;
        var c = T.ctx, x0 = P2.X(rect[0]), y0 = P2.Y(rect[1]);
        c.save(); c.beginPath(); c.rect(x0, y0, P2.X(rect[0] + rect[2]) - x0, P2.Y(rect[1] + rect[3]) - y0); c.clip();
        list.sort(function (a, b) { return a.y - b.y; }).forEach(function (a) { drawActor(a, a.sil ? 'sil' : 'night'); });
        P2.a(0.3, function () { P2.r(rect[0], rect[1], rect[2], rect[3], '#0d1228'); });
        c.restore();
      }
    };

    // ---------------- 小人（DipLabChars 有就用；沒有就用原本的 16×16 小人 ×3，加 1 格深色描邊）
    function charsApi() { var CH = (typeof window !== 'undefined') && window.DipLabChars; return (CH && typeof CH.render === 'function' && !opts.noChars && !L.noChars && !/[?&]chars=0/.test(location.search)) ? CH : null; }
    function rowsOf(spr) {
      if (!spr) return null;
      if (Array.isArray(spr)) return spr;
      var lib = typeof opts.sprites === 'function' ? opts.sprites() : opts.sprites;
      if (typeof spr === 'string' && lib && lib[spr]) return lib[spr];
      if (typeof opts.resolveSprite === 'function') { var r = opts.resolveSprite(spr); if (r) return r; }
      return null;
    }
    function specOf(spr) {
      var CH = charsApi(); if (!CH || spr == null || Array.isArray(spr)) return null;
      try {
        if (spr === 'player') { var av = typeof opts.resolveAvatar === 'function' ? opts.resolveAvatar('player') : null; return av ? specOf(av) : null; }
        if (typeof spr === 'string') return typeof CH.npc === 'function' ? CH.npc(spr) : null;
        if (typeof spr === 'object') {
          if (('head' in spr) || ('shirt' in spr) || ('pants' in spr)) return typeof CH.fromDipChar === 'function' ? CH.fromDipChar(spr) : null;
          return typeof CH.normalize === 'function' ? CH.normalize(spr) : spr;
        }
      } catch (e) { console.error(e); }
      return null;
    }
    var charScale = 0;
    function cScale() {
      if (charScale) return charScale;
      if (L.charScale) return (charScale = L.charScale);
      var CH = charsApi(); charScale = KS;
      try { var cv = document.createElement('canvas'); cv.width = cv.height = 96; var r = CH.render(cv.getContext('2d'), CH.npc ? CH.npc('owner') : {}, 'idle', 0, 48, 90, { scale: 1 }); if (r && r.h > 0) charScale = Math.max(1, Math.floor(52 / r.h)); } catch (_) {}
      return charScale;
    }
    function hasLook(a) { return !!(a.rows || a.spec); }
    function actor(id) {
      if (!actors[id]) actors[id] = { id: id, x: 0, y: 0, rows: null, spec: null, hidden: true, flip: false, phase: Math.random() * 2, outside: false, head: 15 * KS };
      return actors[id];
    }
    function setLook(a, spr) { a.spr = spr; a.rows = rowsOf(spr); a.spec = specOf(spr); a.specKey = a.spec ? JSON.stringify(a.spec) : null; a.head = headOf(a); }
    function headOf(a) {
      if (a.spec) { var b = charBitmap(a, 'idle', 0, false, null, 'front'); if (b && b.top != null) return b.top; }
      if (a.rows) { for (var r = 0; r < a.rows.length; r++) if (/[^. ]/.test(a.rows[r])) return (15 - r) * KS; }
      return 15 * KS;
    }
    function poseOf(a) { if (a.poseUntil && state.rt > a.poseUntil) { a.pose = null; a.poseUntil = 0; } return a.pose; }

    // 16×16 列 → 美術格點陣圖（每格 KS×KS；variant：''＝描邊、'sil'、'gold'、'red'＝受擊疊紅）
    var rowCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
    function rowsBitmap(rows, flip, variant) {
      var bag = rowCache && rowCache.get(rows); if (!bag) { bag = {}; if (rowCache) rowCache.set(rows, bag); }
      var key = (flip ? 'f' : 'n') + (variant || ''); if (bag[key]) return bag[key];
      var w = rows[0].length, h = rows.length, q = KS, cv = document.createElement('canvas'); cv.width = w * q + 2; cv.height = h * q + 2;
      var c = cv.getContext('2d', SOFT);
      function each(fn) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { var ch = rows[j].charAt(flip ? w - 1 - i : i); if (ch && ch !== '.' && ch !== ' ') fn(i, j, ch); } }
      if (variant === 'sil' || variant === 'night' || variant === 'gold') { c.fillStyle = variant === 'gold' ? '#f0c75e' : '#0b0f1a'; each(function (i, j) { c.fillRect(1 + i * q, 1 + j * q, q, q); }); }
      else {
        if (L.spriteOutline !== false) { c.fillStyle = L.spriteOutline || '#1d1712'; each(function (i, j) { c.fillRect(i * q, j * q, q + 2, q + 2); }); }
        each(function (i, j, ch) { c.fillStyle = spritePal[ch] || '#ff00ff'; c.fillRect(1 + i * q, 1 + j * q, q, q); });
        // GBA 小人的一階陰影：輪廓右緣、下緣 1 格（臉、五官、黑色不動；比例與臉一格都不變）
        if (L.spriteShade !== false) {
          var at = function (i, j) { if (j < 0 || j >= h || i < 0 || i >= w) return '.'; var ch2 = rows[j].charAt(flip ? w - 1 - i : i); return ch2 && ch2 !== ' ' ? ch2 : '.'; };
          each(function (i, j, ch) {
            if (ch === 'k' || ch === 's' || ch === 'v' || ch === 't' || ch === 'u' || j < 7) return;   // 頭（前 7 列）與皮膚不畫陰影
            var col = spritePal[ch]; if (!col || col.charAt(0) !== '#') return;
            var dk = O34.shade(col.length === 4 ? '#' + col[1] + col[1] + col[2] + col[2] + col[3] + col[3] : col, -0.28);
            c.fillStyle = dk;
            if (at(i + 1, j) === '.') c.fillRect(1 + i * q + q - 1, 1 + j * q, 1, q);
            if (at(i, j + 1) === '.') c.fillRect(1 + i * q, 1 + j * q + q - 1, q, 1);
          });
        }
        if (variant === 'red' || variant === 'org') { c.globalCompositeOperation = 'source-atop'; c.fillStyle = variant === 'org' ? 'rgba(236,132,32,0.62)' : 'rgba(230,40,56,0.6)'; c.fillRect(0, 0, cv.width, cv.height); }
      }
      var b = bag[key] = { cv: cv, ax: 8 * q + 1, ay: 15 * q + 1, s: 1 };
      return b;
    }
    // DipLabChars → 點陣圖。×3（美術格模式）：toCanvas 直接給 1 美術格＝1 px 的圖，含 GBA 修飾（1 格描邊＋一階陰影；臉與比例一格不動）。
    // layout.charScale 不是 3 的話退回舊作法（scale 1 平面畫，再 ×cScale）。快取 key＝spec＋姿勢＋格＋翻面＋朝向＋變體
    // 快取：多了朝向（正／背／側 ×3）以後 400 張會常常整包清空、走路時重算掉格 → 上限 900、超過只丟最久沒用的 300 張（Map 照放進去的順序；用到就移到最後）
    //   估量（第二步）：一個人站 2＋走 2 格 × 翻面 2 × 朝向 3＝24 張，加正面才有的姿勢（翻箱、受擊、丟…）約 20 張、剪影／金框變體，同場 8 人約 400–500 張，900 夠
    var charCache = new Map(), CHAR_MAX = 900;
    function cachePut(key, v) { charCache.set(key, v); if (charCache.size > CHAR_MAX) { var it = charCache.keys(); for (var n = 0; n < 300; n++) charCache.delete(it.next().value); } return v; }
    function artMode() { return cScale() === 3 && typeof charsApi().toCanvas === 'function'; }
    function charBitmap(a, pose, frame, flip, variant, dir) {
      var CH = charsApi(); if (!CH || !a.spec) return null;
      dir = dir || 'front';
      var key = a.specKey + '|' + pose + '|' + frame + '|' + (flip ? 1 : 0) + dir.charAt(0) + (a.phones ? 'h' : '') + '|' + (variant || '');
      var hit = charCache.get(key); if (hit) { charCache.delete(key); charCache.set(key, hit); return hit; }
      try {
        var o = { flip: !!flip, dir: dir, shadow: false };
        if (a.phones && !/phones$/.test(String(a.spec.hat || ''))) o.wear = { hat: 'phones', hatColor: 'd' };   // 站在試聽桌前：戴上桌邊那副耳機
        if (variant === 'sil' || variant === 'night') o.sil = '#0b0f1a'; else if (variant === 'gold') o.sil = '#f0c75e'; else if (variant === 'red' || variant === 'org') o.tint = { color: variant === 'org' ? '#ec8420' : '#e62838', a: 0.6 };
        if (L.spriteOutline === false && L.spriteShade === false) o.plain = true;
        else { if (L.spriteOutline === false) o.outline = false; if (L.spriteShade === false) o.shade = false; }
        if (artMode()) {
          var tc = CH.toCanvas(a.spec, pose, frame, o);
          if (tc) return cachePut(key, { cv: tc, ax: tc.ax, ay: tc.ay, s: 1, top: tc.ay, anchors: tc.anchors || null });
        }
        var cv = document.createElement('canvas'); cv.width = 80; cv.height = 80;
        var c = cv.getContext('2d', SOFT); o.scale = 1;
        var r = CH.render(c, a.spec, pose, frame, 40, 74, o) || {};
        var s = cScale();
        return cachePut(key, { cv: cv, ax: 40, ay: 74, s: s, top: r.y != null ? (74 - r.y) * s : null, anchors: r.anchors || null });
      } catch (e) { console.error(e); a.spec = null; a.head = headOf(a); return null; }
    }
    function charPose(a, pose) {
      var CH = charsApi(), P0 = (CH && CH.POSES) || {}, ok = function (p) { return !CH.POSES || P0[p] != null; };
      var t = state.t + a.phase;
      if (a.arm && CH.ARM && CH.ARM[a.arm]) return CH.ARM[a.arm];
      if (pose === 'ko' && ok('ko')) return ['ko', 0];
      if (pose === 'hurt' && ok('hurt')) return ['hurt', Math.floor(t * 10) % 2];
      if (pose === 'dig' && ok('dig')) return ['dig', Math.floor(t * 3) % 2];   // 翻箱：每秒換 3 格（店裡的熟客一直在翻，太快會像在發抖）
      if (pose === 'sit' && ok('sit')) return ['sit', 0];
      if (a.moving && ok('walk')) return ['walk', Math.floor(state.t * 8) % 2];   // 2 格、每 125 ms 換（chars.js 的 walk 就 2 格；%4 會把同一張圖存兩份）
      if (pose === 'talk' && ok('talk')) return ['talk', Math.floor(t * 2) % 2];   // 活店聊天：說話比手勢（2 格、每 0.5 秒換）；走路中照走路畫（導演先叫他停下來再講）
      if (pose === 'atk' && ok('throw')) return ['throw', 1];
      return ['idle', Math.floor(t * 1.5) % 2];
    }
    // 這一格畫哪一面（v5 第五項）：layout 強制背面（熟客 r1 背對鏡頭翻箱）排第一；手上有東西、對決、翻箱、丟牌、受擊…一律正面；
    // 只有站（idle）跟走（walk）照走路算出來的 a.dir
    //   hold.carry（活店：客人隨手拿著翻到的那張走去結帳）不算「手上有東西」：照走路的朝向畫
    function holding(a) { return !!(a.hold && !a.hold.carry); }
    function dirFor(a, pose) {
      if (a.back) return 'back';
      if (a.arm || holding(a) || (pose !== 'idle' && pose !== 'walk')) return 'front';
      return a.dir || 'front';
    }
    function shownDir(a) { var cp = a.spec && charsApi() ? charPose(a, poseOf(a)) : [a.moving ? 'walk' : 'idle']; return dirFor(a, cp[0]); }
    // 停著的時候被叫 flip／pose／arm／hold（faceTo、對決站位、翻箱、序章的 pose／face）→ 轉回正面；走路中由走路決定（不閃一格正面）
    function faceFront(a) { if (!(a.path && a.path.length)) { a.dir = 'front'; a.arrive = null; } }
    function rowsForPose(a, pose) {
      var rows = a.rows; if (!rows) return null;
      if (a.arm) { if (!a._arm || a._arm.src !== rows || a._arm.kind !== a.arm) a._arm = { src: rows, kind: a.arm, rows: (typeof opts.arm === 'function' ? opts.arm : armRows)(rows, a.arm) }; rows = a._arm.rows; }
      if (pose === 'ko') { if (!a._rot || a._rot.src !== rows) a._rot = { src: rows, rows: rotRows(rows) }; return a._rot.rows; }
      if (pose === 'sit') { if (!a._sit || a._sit.src !== rows) a._sit = { src: rows, rows: rows.slice(0, 12) }; return a._sit.rows; }
      return rows;
    }
    // 一個小人這一格的點陣圖：{ cv, ax, ay（腳底中點）, s（美術格/點陣格）}
    function lookOf(a, pose, variant) {
      if (a.spec) { var cp = charPose(a, pose), b = charBitmap(a, cp[0], cp[1], a.flip, variant, dirFor(a, cp[0])); if (b) return b; }
      var rows = rowsForPose(a, pose); if (!rows) return null;
      var bm = rowsBitmap(rows, pose === 'ko' ? (a.fwd || 1) > 0 : a.flip, variant);
      if (pose === 'ko') return { cv: bm.cv, ax: 8 * KS + 1, ay: 12 * KS + 1, s: 1 };
      if (pose === 'sit') return { cv: bm.cv, ax: bm.ax, ay: 12 * KS + 1, s: 1 };
      return bm;
    }
    function blitLook(b, fx, fy) { P.img(b.cv, fx - b.ax * b.s, fy - b.ay * b.s, b.cv.width * b.s, b.cv.height * b.s); }
    // 手的位置（場景座標）：拿封套、唱片、大金盤、旗都畫在這裡；stage.js 的 clash() 也用它算出手點
    function handAt(id, kind) {
      var a = actors[id]; if (!a) return null;
      kind = kind || a.arm || 'none';
      var base = [Math.round(a.x) + (a.ox || 0), Math.round(a.y)];
      if (a.spec) {
        var CH = charsApi();
        try {
          if (CH && typeof CH.anchor === 'function') {
            var art = artMode(), sc = art ? 3 : 1, cp = (CH.ARM && CH.ARM[kind]) || ['idle', 0], an = CH.anchor(a.spec, cp[0], cp[1], kind === 'none' ? 'handN' : 'held', { flip: !!a.flip, scale: sc }) || CH.anchor(a.spec, cp[0], cp[1], 'handN', { flip: !!a.flip, scale: sc });
            if (an) { var s = art ? 1 : cScale(); return [base[0] + an[0] * s, base[1] + an[1] * s]; }
          }
        } catch (_) {}
      }
      var hp = HANDAT[kind] || HANDAT.none, col = a.flip ? 15 - hp[0] : hp[0];
      return [base[0] - 8 * KS + col * KS + (KS >> 1), base[1] - 15 * KS + hp[1] * KS + (KS >> 1)];
    }
    function drawHeld(a, dx, dy) { var hd = opts.holdDraw || O34.HOOKS.holdDraw, hp = handAt(a.id); if (typeof hd === 'function' && hp) hd(P, a, hp[0] + dx, hp[1] + dy, S); }
    function drawActor(a, inOutside) {
      if (!hasLook(a)) return;
      var pose = inOutside ? null : poseOf(a), K = KS, ox = 0, oy = 0;
      var walkBob = a.moving && !a.spec ? (Math.floor(state.t * 8) % 2) * K : 0;
      if (pose === 'atk') ox = 2 * (a.fwd || 1) * K;
      else if (pose === 'hurt') ox = -(a.fwd || 1) * K;
      else if (pose === 'dig' && !a.spec) oy = (Math.floor(state.t * 8) % 2) * K;
      else if (pose === 'busy') oy = (Math.floor(state.t * 3) % 2) * K;
      var fx = Math.round(a.x) + ox + (a.ox || 0), fy = Math.round(a.y) + (a.dy || 0);
      var silV = a.sil || inOutside === 'sil' ? 'sil' : null;
      if (!inOutside && !a.sil) P.a(0.38, function () { P.ell(fx, fy - 0.5, pose === 'ko' ? 20 : 11, 2.2, '#140a04'); });
      var b = lookOf(a, pose, silV); if (!b) return;
      if (a.hopAt != null) { var hk = (state.rt - a.hopAt) / a.hopS; if (hk > 0 && hk < 1) walkBob += Math.round(4 * a.hopH * hk * (1 - hk)); }   // 小跳（hop）：只抬身體與手上的東西，影子不動
      var by = fy + oy - walkBob;
      if (pose === 'warn' && !silV && Math.floor(state.t * 4) % 2 === 0) { var g = lookOf(a, pose, 'gold'); if (g) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { blitLook(g, fx + d[0], by + d[1]); }); }
      // 背對鏡頭時手上拿的東西（活店：站在櫃檯前結帳、把翻到的那張遞給老闆）在身體前面＝被身體擋住：先畫，只露出兩側的邊
      var heldBehind = !!(a.hold && !silV && a.spec && shownDir(a) === 'back');
      if (heldBehind) drawHeld(a, ox, oy - walkBob);
      blitLook(b, fx, by);
      if (pose === 'hurt' && !silV && Math.floor((state.rt - (a.poseAt || 0)) * 10) % 2 === 0) { var rd = lookOf(a, pose, state.hurtOrg ? 'org' : 'red'); if (rd) blitLook(rd, fx, by); }   // hurtOrg（v12 新牌桌；stage.js roundItem）：被打到閃橘的，紅色只給硬蕊
      // 站著偶爾眨眼（只有 16×16 小人；DipLabChars 自己有 idle 兩格）
      if (!a.spec && !a.moving && !silV && !pose && a.rows && a.rows[4] && Math.floor(state.t * 10 + a.phase * 7) % 34 === 0) {
        var r4 = a.rows[4], r3 = a.rows[3] || ''; for (var i = 0; i < r4.length; i++) if (r4.charAt(i) === 'k' && r3.charAt(i) !== 'k') P.r(fx - 8 * K + (a.flip ? r4.length - 1 - i : i) * K, by - 15 * K + 4 * K, K, K, spritePal.s || '#e8b48c');
      }
      if (a.hold && !silV && !heldBehind) drawHeld(a, ox, oy - walkBob);
      if (a.emote && (!a.emoteUntil || state.rt < a.emoteUntil)) {
        var kk = a.emote; if (kk === 'anger' && Math.floor(state.t * 4) % 2) kk = 'angerB';
        var er = EMOTE[kk];
        if (er) {
          var ew = er[0].length * KE, ex = fx + 5 * K - Math.floor(ew / 2), ey = fy - a.head - er.length * KE - KE + (Math.floor(state.t * 3) % 2) * KE;
          if (tagOn(a.id)) { ex = fx + (a.fwd || 1) * 9 * K - Math.floor(ew / 2); ey = fy - a.head + K + (Math.floor(state.t * 3) % 2) * KE; }
          if (kk === 'anger' || kk === 'angerB') P.rows(er, ex + 1, ey + 1, null, KE, { sil: 'rgba(17,17,17,0.7)' });
          else [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { P.rows(er, ex + d[0], ey + d[1], null, KE, { sil: '#ffffff' }); });
          P.rows(er, ex, ey, { r: '#e0303f', k: '#111111', c: '#3fb6c9', d: '#888888', w: '#ffffff' }, KE);
        }
      } else if (a.emote) a.emote = null;
    }

    // ---------------- 熱點（SPEC-v4 §2.4：buildHotList＝看得到的形狀＋深度；hots＝可以點的，hitList＝再加遮擋物，給 hitPick）
    var hitList = [];
    function propBoxO(o) { var sp = OP[o.type]; return (sp && sp.box) ? sp.box(o) : [o.x || 0, (o.y || 0) - (o.h || 8), o.w || 8, o.h || 8]; }
    function actorView(id) { var a = actors[id]; return a ? { x: a.x, y: a.y, hidden: a.hidden, outside: a.outside, look: hasLook(a), dir: shownDir(a), flip: !!a.flip } : null; }
    // 活店（SPEC-H §5.1）：執行期加的跟著人走的熱點（addHot），layout 重建命中表時接在後面；order 2000 起（同深度時排在 layout 熱點前面）
    var dynHots = [], dynSeq = 0;
    function makeDyn(h0) {
      var c = Object.assign({ order: 2000 + (h0._seq || 0) }, h0);
      c.rect = (h0.rect || [0, 0, 1, 1]).slice(); c.shape = [c.rect.slice()]; c.depth = -1; c.dyn = true; c.enabled = true;
      if (c.follow) followHot(c, actorView(c.follow), KS);
      c.cx = c.rect[0] + c.rect[2] / 2; c.cy = c.rect[1] + c.rect[3] / 2;
      return c;
    }
    function buildHots() {
      hitList = buildHotList(L, OP, Object.assign(Object.create(S), { actor: actorView }));
      dynHots.forEach(function (h0) { hitList.push(makeDyn(h0)); });
      hitList.forEach(function (h, i) { h.idx = i; });
      hots = hitList.filter(function (h) { return !h.occluder; });
      keyedProps.forEach(function (o, i) { hkeys[i] = keyOf(o, 'hkey'); });
    }
    // ---------------- v9 盆栽：會跟著狀態換樣子的靜態道具（道具有 skey(o,S)＝畫法的鍵、hkey(o,S)＝熱點的鍵；沒有狀態時兩個都是定值＝什麼都不會發生）
    //   skey 變了 → 那一張快取重量外框、重畫（長大會變寬變高）；hkey 變了 → 只重建那一個道具的熱點（別人的熱點物件不換，按到一半的不會斷）
    var keyedProps = (L.props || []).filter(function (o) { var sp = OP[o.type]; return !!(sp && (sp.skey || sp.hkey)); }), hkeys = [];
    function keyOf(o, f) { var sp = OP[o.type]; if (!sp || !sp[f] || o.hidden) return null; try { return sp[f](o, S); } catch (e) { console.error(e); return null; } }
    function rebuildPropHots(o) {
      var idx = (L.props || []).indexOf(o); if (idx < 0) return;
      var fresh = [], at = -1, keep = [];
      propHots(o, idx, OP, Object.assign(Object.create(S), { actor: actorView }), fresh);
      fresh.forEach(hotInit);
      hitList.forEach(function (h) { if (h.prop === o && !h.dyn) { if (at < 0) at = keep.length; } else keep.push(h); });
      if (at < 0) { at = keep.length; for (var i = 0; i < keep.length; i++) if (!keep[i].prop || keep[i].dyn || keep[i].order > idx) { at = i; break; } }
      hitList = keep.slice(0, at).concat(fresh, keep.slice(at));
      hitList.forEach(function (h, i) { h.idx = i; });
      hots = hitList.filter(function (h) { return !h.occluder; });
      function remap(h) { if (!h || h.prop !== o || h.dyn) return h; for (var j = 0; j < fresh.length; j++) if (fresh[j].id === h.id && !fresh[j].occluder) return fresh[j]; return null; }
      if (down && down.h) down.h = remap(down.h);
      if (state.press && state.press.h) { var ph = remap(state.press.h); if (ph) state.press.h = ph; else state.press = null; }
      if (state.hover) state.hover = remap(state.hover);
      if (state.flash && state.flash.h) { var fh = remap(state.flash.h); if (fh) state.flash.h = fh; else state.flash = null; }
      // 修正 M5（審查：點水滴澆水，水滴那一塊熱點拿掉了，「盆栽」名牌還浮在原本水滴的位置 1.1 秒）：這個道具的名牌跟著換到新的那一顆
      //   （同一個 id 的；那一顆沒了就掛到這個道具剩下的第一顆）。剩下的時間、種類（點了才出的、滑鼠移上去的、說明全亮的）照舊；一顆都沒有就收掉
      var moved = [];
      dropMarks(function (m) { if (m.kind !== 'label' || !m.h || m.h.prop !== o || m.h.dyn) return false; moved.push(m); return true; });
      moved.forEach(function (m) {
        var nh = remap(m.h) || fresh.filter(function (f) { return !f.occluder; })[0], left = m.until ? (m.until - state.rt) * 1000 : 0;
        if (!nh || nh.noLabel || (m.until && left <= 0)) return;
        var nm = labelFor(nh, (m.el.className || '').replace(/\bds-label\b/, '').trim(), left);
        ['tapLbl', 'hover', 'revealLbl', 'spotLbl'].forEach(function (k) { if (m[k]) nm[k] = m[k]; });
      });
    }
    function syncKeyedItem(it) {
      var sp = OP[it.p.type]; if (!sp || !sp.skey) return;
      var sk = keyOf(it.p, 'skey'); if (sk === it.skey) return;
      it.skey = sk;
      var old = it.en, en = makeEntry(it.p), j = old ? cache.entries.indexOf(old) : -1;
      if (old) cache.bytes -= old.cv.width * old.cv.height * 4;
      if (en) cache.bytes += en.cv.width * en.cv.height * 4;
      if (j >= 0) { if (en) cache.entries[j] = en; else cache.entries.splice(j, 1); } else if (en) cache.entries.push(en);
      it.en = en || undefined; cache.ver++;
    }
    function syncKeyed() {
      if (!keyedProps.length) return;
      if (cache && cache.k === k) { cache.stand.forEach(syncKeyedItem); cache.wall.forEach(syncKeyedItem); }
      // 修正 M6（審查：按著水滴還沒放開，結帳的客人剛好站定／起步，水滴左右換位、熱點重建，放開的那一點不在新框裡＝這一下不算）：
      //   手指正按在這個道具的熱點上＝熱點先不換（畫的照換），放開之後下一格再換。最多等 1.5 秒（滑鼠拖出畫布外放開、收不到放開的那一下時不會一直卡著）
      for (var i = 0; i < keyedProps.length; i++) { var o = keyedProps[i], hk = keyOf(o, 'hkey'); if (hk !== hkeys[i]) { if (down && down.h && down.h.prop === o && !down.h.dyn && now() - down.t < 1500) continue; hkeys[i] = hk; rebuildPropHots(o); } }
    }
    function dropDyn(id) {
      dynHots = dynHots.filter(function (h0) { return h0.id !== id; });
      hitList = hitList.filter(function (h) { return !(h.dyn && h.id === id); });
      hots = hots.filter(function (h) { return !(h.dyn && h.id === id); });
      if (state.hover && state.hover.id === id) state.hover = null;
      if (state.press && state.press.h && state.press.h.id === id) state.press = null;
      if (state.flash && state.flash.h && state.flash.h.id === id) state.flash = null;
    }
    function syncFollow() {
      hots.forEach(function (h) { if (h.follow) followHot(h, actorView(h.follow), KS); });
    }
    function enabled(h) { return !h.occluder && !h.disabled && !h.gone && (!allowFn || allowFn(h)); }
    function syncHots() { syncKeyed(); syncFollow(); hitList.forEach(function (h) { h.enabled = enabled(h); }); }
    function slopR() { return Math.max(L.fat || 6, Math.ceil(22 / (scale || 1))); }
    function hitTest(x, y) { syncHots(); return hitPick(hitList, x, y, { r: slopR() }); }
    // 這個熱點在目前鏡頭裡看得到的那一塊（不在任何更前面的形狀裡）
    function visRegion(h) { syncFollow(); return hotRegion(hitList, h, [0, vy, W, vh]); }
    function hotById(id) { for (var i = 0; i < hots.length; i++) if (hots[i].id === id) return hots[i]; return null; }

    // ---------------- 快取：地板＋後牆（bg）、每個靜態道具一張點陣圖（自己的外框）、打光兩張
    function withTarget(ctx, cx, cy, fn) {
      var s = { ctx: T.ctx, cx: T.cx, cy: T.cy, used: T.used };
      T.ctx = ctx; T.cx = cx; T.cy = cy; ctx.imageSmoothingEnabled = false;
      try { fn(); } finally { T.ctx = s.ctx; T.cx = s.cx; T.cy = s.cy; T.used = s.used; }
    }
    function layerOf(o) { return o.layer || (OP[o.type] && OP[o.type].layer) || 'stand'; }
    function isDyn(o) { return !!(o.dyn || (OP[o.type] && OP[o.type].dyn)); }
    function drawProp(o) { var sp = OP[o.type]; if (sp && sp.draw) { try { sp.draw(P, o, S); } catch (e) { console.error(e); } } }
    // v185 會動的道具（喇叭、霓虹燈、櫃子、唱盤台…）：先在自己的小畫布畫好（一般記憶體，不經過 GPU），再整張貼上去。以前每一格都是一格一格的小方塊直接送 GPU（一格約 1,200 個），
    //   對決演出時每秒 60 格＝每秒十幾萬個，iPhone 會塞住、整個畫面凍住，GPU 被系統砍掉之後店面全黑（店主 2026-12-28「玩到一半變這樣」）。看不到的（鏡頭外）不畫；只有幾塊的直接畫
    //   演出時（fastN）道具每 45 ms 換一次就好；平常每一格都重畫（10 fps）
    var dynC = new Map(), DYN_MS = 45, DYN_MIN = 16;
    function prepDyn(o) {   // 回這一格佔的裝置像素框（null＝沒畫到）
      var d = dynC.get(o); if (!d) dynC.set(o, d = { cv: null, at: -1e9, ch: 0 });
      if (!fastN || now() - d.at >= DYN_MS) {
        d.at = now(); T.meas = [1e9, 1e9, -1e9, -1e9]; T.n = 0; T.h = 0; drawProp(o); var m = T.meas; T.meas = null;
        var sg = T.h + '|' + T.n + '|' + cache.id + '|' + vy + '|' + vh; if (sg === d.sg) return d.box; d.sg = sg; d.ch++; d.mode = 0; d.vy = vy; d.box = null;
        var x0 = Math.max(-1, Math.floor(m[0]) - 1), y0 = Math.max(Math.floor(vy) - 1, Math.floor(m[1]) - 1), x1 = Math.min(W + 1, Math.ceil(m[2]) + 1), y1 = Math.min(Math.ceil(vy + vh) + 1, Math.ceil(m[3]) + 1);
        if (!(x1 - x0 > 2 && y1 - y0 > 2)) return null;   // 什麼都沒畫、整個在鏡頭外
        d.x = P.X(x0); d.y = P.Y(y0); d.w = Math.ceil((x1 - x0) * k) + 1; d.h = Math.ceil((y1 - y0) * k) + 1;
        if (T.n < DYN_MIN) d.mode = 1;
        else {
          d.mode = 2;
          if (!d.cv) { d.cv = document.createElement('canvas'); d.cv.width = d.w; d.cv.height = d.h; d.c = d.cv.getContext('2d', SOFT); }
          else if (d.cv.width < d.w || d.cv.height < d.h) { d.cv.width = Math.max(d.cv.width, d.w); d.cv.height = Math.max(d.cv.height, d.h); }
          else { d.c.setTransform(1, 0, 0, 1, 0, 0); d.c.clearRect(0, 0, d.w, d.h); }
          d.c.setTransform(1, 0, 0, 1, -d.x, -d.y);   // 用平移、不改原點：每一格取整跟直接畫一模一樣（鏡頭在演出中移動的那 45 ms 照原來的位置）
          withTarget(d.c, T.cx, T.cy, function () { drawProp(o); });
        }
      }
      return (d.box = d.mode ? [d.x, d.y + Math.round((d.vy - vy) * k), d.w, d.h] : null);
    }
    function blitDyn(o) { var d = dynC.get(o); if (!d) return; if (d.mode === 1) drawProp(o); else if (d.mode === 2) T.ctx.drawImage(d.cv, 0, 0, d.w, d.h, d.x, d.y + Math.round((d.vy - vy) * k), d.w, d.h); }
    function paintEntry(en) {
      var c = en.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, en.cv.width, en.cv.height);
      en.used = {};
      withTarget(c, en.x, en.y, function () { T.used = en.used; if (en.bg) en.bg.forEach(drawProp); else drawProp(en.p); });
      en.dirty = false;
    }
    // 一個靜態道具的快取：先量它畫出來的外框（四邊各留 1 格），開一張剛好的畫布畫上去；什麼都沒畫＝null
    function makeEntry(o) {
      T.meas = [1e9, 1e9, -1e9, -1e9]; drawProp(o); var m = T.meas; T.meas = null;
      if (!(m[2] > m[0])) return null;
      var bx = Math.floor(m[0]) - 1, by = Math.floor(m[1]) - 1, ew = Math.ceil(m[2]) - bx + 1, eh = Math.ceil(m[3]) - by + 1;
      var en = { p: o, x: bx, y: by, cv: document.createElement('canvas'), used: {} };
      en.cv.width = Math.max(1, Math.ceil(ew * k) + 1); en.cv.height = Math.max(1, Math.ceil(eh * k) + 1);
      paintEntry(en);
      return en;
    }
    // v185 畫布被手機清空（iOS 記憶體不夠、切到背景太久）：全部丟掉重畫。切回來、從上一頁回來一律重畫；在前景每 2 秒看一眼哨兵（底圖上有外站的封面，瀏覽器不准讀它的像素，所以另外放一張同樣在 GPU 上的小畫布），變透明＝被清了
    function dropCache() { if (!cache) return; cache.entries.forEach(function (en) { dropCv(en.cv); }); dropCv(cache.mul); dropCv(cache.scr); dropCv(cache.sent); cache = null; lastBox = null; }
    function revive() {
      if (destroyed) return;
      dropCache(); dynC.forEach(function (d) { dropCv(d.cv); }); dynC.clear(); charCache.clear(); if (rowCache) rowCache = new WeakMap(); coverCache = {}; revived++;
      var CH = charsApi(); if (CH && CH.flush) CH.flush();
      fit();
    }
    var cacheN = 0, revived = 0, probeAt = 0, probeCv = null, probeC = null;
    function probe() {
      if (fastN || !cache || !cache.sent || now() - probeAt < 2000) return; probeAt = now();
      try {
        if (!probeCv) { probeCv = document.createElement('canvas'); probeCv.width = probeCv.height = 1; probeC = probeCv.getContext('2d', SOFT); }
        probeC.clearRect(0, 0, 1, 1); probeC.drawImage(cache.sent, 128, 128, 1, 1, 0, 0, 1, 1);
        if (probeC.getImageData(0, 0, 1, 1).data[3] === 0) { revive(); try { window.dispatchEvent(new CustomEvent('dipcanvaslost')); } catch (_) {} }
      } catch (_) {}
    }
    function buildCache() {
      dropCache(); var t0 = now(), Wd = W, Hd = H;
      cache = { k: k, id: ++cacheN, ver: 0, entries: [], wall: [], stand: [], bytes: 0 };
      var bgList = (L.props || []).filter(function (o) { return !o.hidden && OP[o.type] && layerOf(o) === 'bg'; });
      var bg = { bg: bgList, x: 0, y: 0, cv: document.createElement('canvas'), used: {} };
      bg.cv.width = Math.round(Wd * k); bg.cv.height = Math.round(Hd * k);
      paintEntry(bg); cache.bg = bg; cache.entries.push(bg); cache.bytes += bg.cv.width * bg.cv.height * 4;
      (L.props || []).forEach(function (o) {
        if (o.hidden || !OP[o.type]) return;
        var ly = layerOf(o); if (ly === 'bg' || ly === 'fx') return;
        var item = { p: o, y: o.y != null ? o.y : 0 };
        if (!isDyn(o)) {
          var en = makeEntry(o);
          if (en) { cache.entries.push(en); cache.bytes += en.cv.width * en.cv.height * 4; item.en = en; }
          if (OP[o.type].skey) item.skey = keyOf(o, 'skey');   // v9 盆栽：這一張是照哪個狀態畫的（syncKeyed）
        }
        (ly === 'wall' ? cache.wall : cache.stand).push(item);
      });
      var st = cache.sent = document.createElement('canvas'), sg; st.width = st.height = 256; sg = st.getContext('2d'); sg.fillStyle = '#fff'; sg.fillRect(0, 0, 256, 256);
      bakeLight();
      cache.ms = now() - t0;
    }
    function refreshDirty() { if (cache) cache.entries.forEach(function (en) { if (en.dirty) { paintEntry(en); cache.ver++; } }); }
    // 打光：乘（暖色環境光＋暗角，量化成 6 階＋有序網點）＋濾色（燈池）。都在美術格解析度算，最近鄰放大（像素光）
    function bakeLight() {
      var lt = L.light || {};
      if (lt.off) { cache.mul = cache.scr = null; return; }
      var w = W, h = H;   // v185：兩張光影存美術格大小就好，貼的時候才放大（以前先放大好存著，一支手機要多佔 15 MB）
      var lc = document.createElement('canvas'); lc.width = w; lc.height = h;
      var g = lc.getContext('2d', SOFT);
      g.fillStyle = lt.ambient || '#fff6ea'; g.fillRect(0, 0, w, h);
      var rg = g.createRadialGradient(w * 0.52, h * 0.5, 40, w * 0.52, h * 0.55, h * 0.78);
      rg.addColorStop(0, 'rgba(255,248,236,0)'); rg.addColorStop(1, lt.vignette || 'rgba(120,88,60,0.55)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      try {
        var id = g.getImageData(0, 0, w, h), d = id.data, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
        for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) { var i = (yy * w + xx) * 4, t = (B4[(yy & 3) * 4 + (xx & 3)] / 16 - 0.5) * 10; for (var c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, Math.round((d[i + c] + t) / 10) * 10)); }
        g.putImageData(id, 0, 0);
      } catch (_) {}
      var mul = lc, scr = document.createElement('canvas'); scr.width = w; scr.height = h;
      var sc = scr.getContext('2d', SOFT); sc.fillStyle = '#000'; sc.fillRect(0, 0, w, h); sc.globalCompositeOperation = 'lighter'; sc.imageSmoothingEnabled = false;
      var pools = (lt.pools || []).slice();
      (L.props || []).forEach(function (o) { var sp = OP[o.type]; if (sp && sp.lights && !o.hidden) pools = pools.concat(sp.lights(o, S) || []); });
      var pc = document.createElement('canvas'); pc.width = w; pc.height = h; var q = pc.getContext('2d', SOFT);
      pools.forEach(function (p) {
        q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h);
        q.translate(p[0], p[1]); q.scale(1, p[3] / p[2]);
        var gg = q.createRadialGradient(0, 0, 0, 0, 0, p[2]); gg.addColorStop(0, p[4]); gg.addColorStop(1, 'rgba(0,0,0,0)');
        q.fillStyle = gg; q.beginPath(); q.arc(0, 0, p[2], 0, Math.PI * 2); q.fill();
        sc.globalAlpha = p[5] == null ? 0.15 : p[5]; sc.drawImage(pc, 0, 0); sc.globalAlpha = 1;
      });
      dropCv(pc); cache.mul = mul; cache.scr = scr; cache.bytes += 2 * w * h * 4;
    }

    // ---------------- 一格畫面
    var bw = 1, bh = 1;
    // v186 只重畫有動的地方：小人、會動的道具、燈光音符、選取框各量一個框（這一格的＋上一格的），合成幾塊，一塊一塊照原本的順序整疊重畫；其他像素留著上一格的。
    //   保險：平常每 2 秒整張重畫一次（手機只清掉看得到的那張畫布時，沒動的地方才不會一直黑著）
    //   以前每一格都把整間店（底圖、兩張光影）重畫一次，三次滿版。鏡頭、倍率、快取、明暗、聚光有變＝整張重畫；要重畫的超過六成也整張重畫
    var lastFull = -1e9, lastBox = null, focusBoxes = null, lastKey = '', paintStat = { full: 0, part: 0, px: 0, all: 0 };
    function measBox(fn) {
      T.meas = [1e9, 1e9, -1e9, -1e9]; T.h = 0; try { fn(); } catch (e) { console.error(e); } var m = T.meas; T.meas = null;
      var b = toBox(m); if (b) b.h = T.h; return b;
    }
    function toBox(m) { if (!(m[2] > m[0])) return null; var x = P.X(Math.floor(m[0]) - 2), y = P.Y(Math.floor(m[1]) - 2); return [x, y, P.X(Math.ceil(m[2]) + 2) - x, P.Y(Math.ceil(m[3]) + 2) - y]; }
    function clipBox(b) { var x0 = Math.max(0, b[0]), y0 = Math.max(0, b[1]), x1 = Math.min(bw, b[0] + b[2]), y1 = Math.min(bh, b[1] + b[3]); return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null; }
    function hitBox(a, b) { return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]; }
    function mergeBoxes(list) {
      var out = list.map(clipBox).filter(Boolean), again = true, f = 1.15;
      while (again) {
        again = false;
        for (var i = 0; i < out.length && !again; i++) for (var j = i + 1; j < out.length; j++) {
          var a = out[i], b = out[j], x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.max(a[0] + a[2], b[0] + b[2]) - x, h = Math.max(a[1] + a[3], b[1] + b[3]) - y;
          if (w * h <= (a[2] * a[3] + b[2] * b[3]) * f) { out[i] = [x, y, w, h]; out.splice(j, 1); again = true; break; }
        }
        if (!again && out.length > 14) { f *= 1.5; again = true; }   // 最多 14 塊：太碎就放寬合併
      }
      return out;
    }
    function render() {
      if (destroyed) return;
      T.k = k; T.meas = null;
      if (!cache || cache.k !== k) buildCache(); else refreshDirty();
      syncKeyed();
      var ctx = vctx; T.ctx = ctx; T.k = k; T.cx = 0; T.cy = vy; T.meas = null; T.used = null;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false;
      var sy = Math.round(vy * k), items = [], glows = [], boxes = new Map(), i;   // boxes：會動的東西 → 框（b.h＝指紋）
      function still(en) { items.push({ en: en, x: P.X(en.x), y: P.Y(en.y), b: [P.X(en.x), P.Y(en.y), en.cv.width, en.cv.height] }); }
      function dyn(o) { var b = prepDyn(o); if (b) { b.h = dynC.get(o).ch; items.push({ dyn: o, b: b }); boxes.set(o, b); } }
      cache.wall.forEach(function (it) { if (it.en) still(it.en); else if (isDyn(it.p)) dyn(it.p); });
      var objs = cache.stand.map(function (it) { return { y: it.y, o: 0, it: it }; });
      Object.keys(actors).forEach(function (id, n) { var a = actors[id]; if (!a.hidden && !a.outside && hasLook(a)) objs.push({ y: a.y + (a.zb || 0), o: 1 + n * 0.001, a: a }); });
      objs.sort(function (A, B) { return A.y - B.y || A.o - B.o; });
      objs.forEach(function (e) {
        if (e.a) { var b = measBox(function () { drawActor(e.a, false); }); if (b) { items.push({ a: e.a, b: b }); b.y = e.a.y + (e.a.zb || 0); boxes.set(e.a, b); } }
        else if (e.it.en) still(e.it.en);
        else if (isDyn(e.it.p)) dyn(e.it.p);
      });
      (L.props || []).forEach(function (o) { if (!o.hidden && layerOf(o) === 'fx') dyn(o); });
      (L.props || []).forEach(function (o, pi) {
        var sp = OP[o.type]; if (!sp || !sp.glow || o.hidden) return;
        var g = { fn: function () { sp.glow(P, o, S); }, bs: [] }, n = 0;
        function part() { var b = toBox(T.meas); if (b) { b.h = T.h; g.bs.push(b); boxes.set('g' + pi + '_' + (n++), b); } T.meas = [1e9, 1e9, -1e9, -1e9]; T.h = 0; }
        T.meas = [1e9, 1e9, -1e9, -1e9]; T.h = 0; T.parts = part; try { g.fn(); } catch (e) { console.error(e); } part(); T.parts = null; T.meas = null;
        if (g.bs.length) glows.push(g);
      });
      focusBoxes = []; var fb = measBox(drawFocus); focusBoxes.concat(fb ? [fb] : []).forEach(function (b, n) { boxes.set('f' + n, b); }); var fa = focusBoxes; focusBoxes = null;
      var key = [k, vy, vh, bw, bh, state.dim, state.noLight ? 1 : 0, state.spot ? 1 : 0, cache.id, cache.ver].join(), rects = null;
      if (lastBox && key === lastKey && (fastN || now() - lastFull < 2000) && !state.spot && !state.fullDraw && typeof ctx.clip === 'function') {
        var ch = [];   // 有變的：這一格的框＋上一格的框（位置、長相、前後順序任一個不同；多出來、不見了也算）
        boxes.forEach(function (b, id) { var o = lastBox.get(id); if (!o) ch.push(b); else if (o.h !== b.h || o.y !== b.y || o[0] !== b[0] || o[1] !== b[1] || o[2] !== b[2] || o[3] !== b[3]) ch.push(b, o); });
        lastBox.forEach(function (o, id) { if (!boxes.has(id)) ch.push(o); });
        rects = mergeBoxes(ch);
        var area = 0; for (i = 0; i < rects.length; i++) area += rects[i][2] * rects[i][3];
        if (area > bw * bh * 0.6) rects = null; else { paintStat.part++; paintStat.px += area; }
      }
      paintStat.all += bw * bh; if (!rects) { lastFull = now(); paintStat.full++; paintStat.px += bw * bh; }
      lastBox = boxes; lastKey = key;
      function paint(R) {
        var sh = Math.min(bh, cache.bg.cv.height - sy), see = function (b) { return !R || hitBox(R, b); };
        ctx.fillStyle = '#1a120c'; ctx.fillRect(0, 0, bw, bh);
        ctx.drawImage(cache.bg.cv, 0, sy, bw, sh, 0, 0, bw, sh);
        items.forEach(function (it) { if (!see(it.b)) return; if (it.en) ctx.drawImage(it.en.cv, it.x, it.y); else if (it.a) drawActor(it.a, false); else blitDyn(it.dyn); });
        if (cache.mul && !state.noLight) {
          ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(cache.mul, 0, 0, W, H, 0, -sy, Math.round(W * k), Math.round(H * k));
          ctx.globalCompositeOperation = 'screen'; ctx.drawImage(cache.scr, 0, 0, W, H, 0, -sy, Math.round(W * k), Math.round(H * k)); ctx.restore();
        }
        if (state.dim < 1) { ctx.fillStyle = 'rgba(8,5,3,' + (1 - state.dim).toFixed(3) + ')'; ctx.fillRect(0, 0, bw, bh); }
        glows.forEach(function (g) { if (g.bs.some(see)) { try { g.fn(); } catch (e) { console.error(e); } } });
        if ((fb && see(fb)) || fa.some(see)) drawFocus();
      }
      if (!rects) paint(null);
      else for (i = 0; i < rects.length; i++) { var q = rects[i]; ctx.save(); ctx.beginPath(); ctx.rect(q[0], q[1], q[2], q[3]); ctx.clip(); try { paint(q); } finally { ctx.restore(); } }
    }
    // 選取外框、教學聚光、今晚亮金框、提示星
    function frame(r, c1, c2, ph) {
      for (var i = -1; i <= r[2]; i++) { var c = ((i + ph) & 2) ? c2 : c1; P.p(r[0] + i, r[1] - 1, c); P.p(r[0] + i, r[1] + r[3], c); }
      for (var j = 0; j < r[3]; j++) { var d = ((j + ph) & 2) ? c2 : c1; P.p(r[0] - 1, r[1] + j, d); P.p(r[0] + r[2], r[1] + j, d); }
    }
    // 熱點看得到的那一塊的外框（快取在 h._ol：鏡頭、跟著人走的位置變了才重算）
    function outlineVis(h, c1, c2, ph) {
      if (focusBoxes && T.meas && h._ol && h._olKey === vy + ',' + vh + ',' + h.rect.join(',')) {   // 只量外框（v186）：一圈框切成 24 格一段一段，中間那一大塊沒動就不用重畫
        var cells = {};
        h._ol.forEach(function (p) { var id = Math.floor(p[0] / 24) + '_' + Math.floor(p[1] / 24), c = cells[id] || (cells[id] = [1e9, 1e9, -1e9, -1e9]); c[0] = Math.min(c[0], p[0]); c[1] = Math.min(c[1], p[1]); c[2] = Math.max(c[2], p[0] + 1); c[3] = Math.max(c[3], p[1] + 1); });
        for (var ci in cells) { var c0 = cells[ci], bx = P.X(c0[0] - 1), by = P.Y(c0[1] - 1), bb = [bx, by, P.X(c0[2] + 1) - bx, P.Y(c0[3] + 1) - by]; bb.h = c1 + c2 + ph + h.id; focusBoxes.push(bb); }
        return;
      }
      var key = vy + ',' + vh + ',' + h.rect.join(',');
      if (!h._ol || h._olKey !== key) { syncFollow(); h._ol = regionOutline(hotRegion(hitList, h, [0, vy, W, vh], true)); h._olKey = key; if (!h._ol.length) h._ol = null; }
      if (!h._ol) { h.shape.forEach(function (r) { frame(r, c1, c2, ph); }); return; }
      h._ol.forEach(function (p) { P.p(p[0], p[1], ((p[0] + p[1] + ph) & 2) ? c2 : c1); });
    }
    function drawFocus() {
      var t = state.t;
      syncFollow();
      if (state.spot) {
        var r = state.spot.h.rect, pad = 2, x0 = r[0] - pad, y0 = r[1] - pad, x1 = r[0] + r[2] + pad, y1 = r[1] + r[3] + pad;
        P.a(0.62, function () { P.r(0, 0, W, Math.max(0, y0), '#08060c'); P.r(0, y1, W, H - y1, '#08060c'); P.r(0, y0, Math.max(0, x0), y1 - y0, '#08060c'); P.r(x1, y0, W - x1, y1 - y0, '#08060c'); });
        frame(r, '#ffffff', '#f0c75e', Math.floor(t * 6) * 2);
        var hx = Math.round(state.spot.h.cx) - 4 * KE, hy = r[1] + r[3] + KE + (Math.floor(t * 3) % 2) * KE;
        if (hy + 9 * KE > H) hy = r[1] - 10 * KE - (Math.floor(t * 3) % 2) * KE;
        P.rows(HAND, hx, hy, { k: '#111111', w: '#ffffff', s: '#f6dcc4' }, KE);
      }
      if (state.hi.length) {
        var on = Math.floor(t * 2.5) % 2, ph = Math.floor(t * 4) * 2;
        state.hi.forEach(function (g) { g.hots.forEach(function (h) { outlineVis(h, on ? '#ffd75e' : '#fff1c2', 'rgba(0,0,0,0)', ph); }); });   // 箱子：只描看得到的那一塊
      }
      var show = [];
      if (state.flash && state.rt < state.flash.until && state.flash.h !== (state.press && state.press.h)) show.push(state.flash.h);
      if (state.hover) show.push(state.hover);
      if (state.reveal > state.rt) hots.forEach(function (h) { if (enabled(h) && (!h.sub || h._rv)) show.push(h); });
      show.forEach(function (h) { if (h) outlineVis(h, '#ffffff', '#f0c75e', Math.floor(t * 6) * 2); });
      // 按下去（pointerdown）就描金框，直到放開或 900 ms（SPEC-v4 §2.4.3）；描「看得到的那一塊」的外圍，被前面的箱子擋住的部分不描
      if (state.press && state.rt < state.press.until) outlineVis(state.press.h, '#ffcf3a', '#ffcf3a', 0);
      if (!state.spot && sparkleOn && hots.length) {
        var cyc = Math.floor(t / 3.2), p2 = t - cyc * 3.2;
        if (p2 < 0.55) {
          var main = hots.filter(function (h) { return !h.sub && !h.noSparkle && enabled(h) && h.rect[1] + h.rect[3] > vy && h.rect[1] < vy + vh; });
          var hh = main[cyc % (main.length || 1)];
          if (hh) { var sx = hh.rect[0] + hh.rect[2] - 2, sy2 = hh.rect[1] + 1, big = p2 > 0.15 && p2 < 0.4; P.p(sx, sy2, '#ffffff'); if (big) { P.p(sx - 1, sy2, '#f0c75e'); P.p(sx + 1, sy2, '#f0c75e'); P.p(sx, sy2 - 1, '#f0c75e'); P.p(sx, sy2 + 1, '#f0c75e'); } }
        }
      }
    }

    // ---------------- 尺寸與鏡頭
    function dprNow() { return (typeof devicePixelRatio === 'number' && devicePixelRatio > 0) ? devicePixelRatio : 1; }
    function baseDev() { var hw = host.clientWidth || hostW || 390, dpr = dprNow(); return Math.max(0.5, Math.min((opts.maxScale || L.maxScale || 1.5) * dpr, hw * dpr / W)); }
    function fit() {
      hostW = host.clientWidth || hostW || 390;
      var dpr = dprNow(), dev = baseDev();
      if (cam.dev) dev = Math.min(dev, cam.dev);
      k = dev; scale = k / dpr; T.k = k;
      vy = clamp(Math.round(cam.y), 0, H - 1); vh = clamp(Math.round(cam.h), 1, H - vy);
      // v160 店面往下加大（layout.core＝原本的底 322，size 高 406）：鏡頭停在原本的底、面板下面還有空＝先多露出真的店面，整間都露完了才接延伸地板
      var core = L.core || H, more = 0; extPx = extCss;
      if (extCss > 0 && core < H && vy + vh === core) { var h0 = Math.round((vy + vh) * k); more = Math.min(H - core, Math.max(0, Math.floor(extCss * dpr / k + 1e-6))); vh += more; more = (Math.round((vy + vh) * k) - h0) / dpr; extPx = Math.max(0, extCss - more); if (extPx * dpr < k) extPx = 0; }
      extSeen = more;
      // 高＝鏡頭上下緣各自取整後相減（跟背景快取 round(H·k) 對齊）：倍率不是整數時，round(vh·k) 可能比快取剩下的多一列，
      //   最後一列沒畫到＝店景與延伸地板之間一條 1 裝置像素的暗線（RH-4：430×932 @2 開面板時 831 列）
      bw = Math.round(W * k); bh = Math.max(1, Math.round((vy + vh) * k) - Math.round(vy * k));
      if (view.width !== bw) view.width = bw;
      if (view.height !== bh) view.height = bh;
      var cssW = bw / dpr, cssH = bh / dpr;
      view.style.width = cssW + 'px'; view.style.height = cssH + 'px';
      overlay.style.width = cssW + 'px'; overlay.style.height = cssH + 'px';
      overlay.style.left = Math.round((hostW - cssW) / 2) + 'px'; overlay.style.top = '0px';
      host.style.setProperty('--ds-scale', scale);
      render();
      var ex = fitExt(cssW, cssH);
      extSeen += ex;
      if (opts.sizeHost !== false) host.style.height = (cssH + ex) + 'px';
      layoutOverlay();
    }
    // 地板往下延伸（V03：高螢幕上店景已經整面寬、不能再大，鏡頭看到店的最下面時，剩下的高接著畫木地板，不在店景下面留白）。
    //   extCss＝要延伸幾 CSS px（外殼量完面板的空位再給，0＝不延伸）；同一套 bg 道具（地板、後牆左右收邊）照同一個種子往下畫，打光照店景最下面那一列
    var ext = null, extCss = 0, extPx = 0, extSeen = 0;   // extCss＝要延伸幾 CSS px；extPx＝扣掉多露出來的真店面之後，地板還要接多少；extSeen＝現在總共多了多少
    function fitExt(cssW, cssH) {
      var px = (vy + vh >= H && extPx > 0) ? Math.round(extPx) : 0;
      if (!px) { if (ext) ext.style.display = 'none'; return 0; }
      if (!ext) { ext = document.createElement('canvas'); ext.className = 'ds-floorx'; ext.setAttribute('aria-hidden', 'true'); host.insertBefore(ext, overlay); }
      var dpr = dprNow(), eh = Math.max(1, Math.round(px * dpr)), rows = Math.ceil(eh / k) + 1;
      if (ext.width !== bw) ext.width = bw;
      if (ext.height !== eh) ext.height = eh;
      ext.style.cssText = 'display:block;position:absolute;left:' + overlay.style.left + ';top:' + cssH + 'px;width:' + cssW + 'px;height:' + px + 'px;pointer-events:none';
      var c = ext.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
      c.fillStyle = '#1a120c'; c.fillRect(0, 0, bw, eh);
      var L2 = Object.create(L); L2.size = [W, H + rows]; L2.extFrom = H;
      var S2 = Object.create(S); S2.L = L2; S2.layout = L2; S2.H = H + rows;
      withTarget(c, 0, H, function () {
        T.used = null;
        (L.props || []).forEach(function (o) { var sp = OP[o.type]; if (!o.hidden && sp && sp.draw && layerOf(o) === 'bg') { try { sp.draw(P, o, S2); } catch (e) { console.error(e); } } });
      });
      if (cache && cache.mul && !(L.light || {}).off) {
        var my = cache.mul.height - 1;
        c.save(); c.globalCompositeOperation = 'multiply'; c.drawImage(cache.mul, 0, my, cache.mul.width, 1, 0, 0, bw, eh);
        c.globalCompositeOperation = 'screen'; c.drawImage(cache.scr, 0, my, cache.scr.width, 1, 0, 0, bw, eh); c.restore();
      }
      return px;
    }
    function setView(v) { if (v.y != null) cam.y = v.y; if (v.h != null) cam.h = v.h; if (v.dev !== undefined) cam.dev = v.dev; fit(); }
    var tween = null;
    function tweenView(to, ms) {
      if (tween) { tween.cancel = true; var r0 = tween.res; tween = null; if (r0) r0(); }
      var from = { y: cam.y, h: cam.h };
      if (to.dev !== undefined) cam.dev = to.dev;
      if (!ms || ms <= 0 || (from.y === to.y && from.h === to.h)) { setView(to); return Promise.resolve(); }
      return new Promise(function (res) {
        var tw = tween = { cancel: false, res: res }, t0 = now();
        function ease(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
        (function step() {
          if (tw.cancel || destroyed) return;
          var p = clamp((now() - t0) / ms, 0, 1), e = ease(p);
          var y = Math.round(from.y + (to.y - from.y) * e), h = Math.round(from.h + (to.h - from.h) * e);
          if (y !== cam.y || h !== cam.h) { cam.y = y; cam.h = h; fit(); }
          if (p < 1) requestAnimationFrame(step); else { tween = null; cam.y = to.y; cam.h = to.h; fit(); res(); }
        })();
      });
    }
    function toCss(x, y) { return { x: x * scale, y: (y - vy) * scale }; }
    function hostCss(x, y) { var p = toCss(x, y); return { x: p.x + (parseFloat(overlay.style.left) || 0), y: p.y }; }
    function fromEvent(ev) { var r = view.getBoundingClientRect(); return { x: Math.floor((ev.clientX - r.left) / scale), y: Math.floor((ev.clientY - r.top) / scale) + vy }; }
    function rectToScreen(r, clip) {
      if (clip !== false) {   // 在畫面裡露出一部分：只回看得到的那一塊（中心點一定點得到）
        var x0 = Math.max(r[0], 0), y0 = Math.max(r[1], vy), x1 = Math.min(r[0] + r[2], W), y1 = Math.min(r[1] + r[3], vy + vh);
        if (x1 > x0 && y1 > y0) r = [x0, y0, x1 - x0, y1 - y0];
      }
      var b = view.getBoundingClientRect(), x = b.left + r[0] * scale, y = b.top + (r[1] - vy) * scale, w = r[2] * scale, h = r[3] * scale;
      try { return new DOMRect(x, y, w, h); } catch (_) { return { x: x, y: y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h }; }
    }

    // ---------------- DOM 疊層（文字一律 DOM）
    var marks = [];
    function addMark(m) { marks.push(m); overlay.appendChild(m.el); m.place(); return m; }
    // m.onDrop：收掉時通知（聊天泡泡的 onClose）；等整個清單換好才叫，回呼裡再 say() 不會被吃掉
    function dropMarks(f) {
      var gone = [];
      marks = marks.filter(function (m) { if (f(m)) { m.el.remove(); if (m.offWait) m.offWait(); if (m.onDrop) gone.push(m); return false; } return true; });
      gone.forEach(function (m) { try { m.onDrop(m.el); } catch (e) { console.error(e); } });
    }
    function layoutOverlay() { marks.forEach(function (m) { try { m.place(); } catch (_) {} }); }
    function tagOn(id) { for (var i = 0; i < marks.length; i++) if (marks[i].kind === 'tag' && marks[i].id === id && marks[i].lr === 'T') return true; return false; }
    function sideShift(el, px) { var w = el.offsetWidth, ow = overlay.clientWidth || W * scale, left = px - w / 2; return left < 2 ? 2 - left : left + w > ow - 2 ? (ow - 2) - (left + w) : 0; }
    function labelFor(h, cls, ms) {
      var d = document.createElement('div'); d.className = 'ds-label' + (cls ? ' ' + cls : ''); var w16 = state.wall && /^bin:/.test(h.id || '') ? state.wall[h.id.slice(4)] : null; d.textContent = (state.labels && h.id && state.labels[h.id]) || (w16 && w16.label) || h.label || '';   // labels：市集時島台那一箱寫攤位名（v12；stage.labels）
      return addMark({ el: d, kind: 'label', h: h, until: ms ? state.rt + ms / 1000 : 0, place: function () {
        var r = h.rect, la = h.labelAt, p = la ? toCss(la[0], la[1]) : toCss(r[0] + r[2] / 2, Math.max(r[1], vy)), below = p.y < 26;
        if (below) p = toCss(r[0] + r[2] / 2, r[1] + r[3]);
        d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; d.classList.toggle('below', below);
        d.style.setProperty('--shift', sideShift(d, p.x) + 'px');
      } });
    }
    // 聊天泡泡（活店 SPEC-H §5.2）的內容：第一行小字＝誰在講；quote＝字外加「」、下緣一行出處；more＝右下角 ▼、整個泡泡吃點擊（點＝o.onTap）
    function fillChat(el, text, o) {
      el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      // v8.6 Y1（VERIFY6 疑問 1；dev/v8/build/MAIN.md 第七輪；NOTES-U11a）：有 ▶ 的泡泡（委託第一段）＝▶ 移出字行、疊在泡泡右上自己一格（36×28，字的右邊讓出那一格），字放在 .bd 裡、蓋滿整顆泡泡（內距搬進 .bd）。
      //   ▶ 在右上角（名字那行旁邊），離泡泡中央遠；
      //   Chrome 觸控校正：可點的內層（▶）在可點的外層（泡泡）裡，外層整個不算候選＝▶ 旁邊 10–16 px 的點全吸到 ▶（VERIFY6：▶ 框 3.9%、吸走 15–19%、剛好在泡泡正中央）。
      //   .bd 跟 ▶ 是兄弟、也吃點擊（空的 click，只為了讓它算「點得到」），按在 .bd 上就是 .bd 贏＝只剩 ▶ 自己那一格會放試聽；.bd 的點擊照樣冒泡到泡泡（下一句）
      var pl = null, box = el;
      if (typeof o.play === 'function') {
        el.classList.add('haspl');
        box = document.createElement('div'); box.className = 'bd'; box.addEventListener('click', function () {}); el.appendChild(box);
      }
      if (o.who) { var w = document.createElement('span'); w.className = 'who'; w.textContent = o.who; box.appendChild(w); }
      // 摘句外加「」；原句裡的「」改成『』（台灣排版：引號裡的引號用雙引號；build2 審查：30 句變成「…「…」…」）
      var tx = document.createElement('span'); tx.className = 'tx'; tx.textContent = o.quote ? '「' + String(text).replace(/「/g, '『').replace(/」/g, '』') + '」' : text; box.appendChild(tx);
      if (o.quote) { el.classList.add('quote'); if (o.src) { var sr = document.createElement('span'); sr.className = 'src'; sr.textContent = o.src; box.appendChild(sr); } }
      // v8 委託（crowd.js chatShow）：o.play(鈕)＝泡泡裡一顆 ▶（試聽；按了不換句，回 true＝在放）；o.moreText＝▼ 換成一行字鈕（「還有呢？」）；o.tapEnd＝最後一句也點了才收（等點）
      if (box !== el) {
        pl = document.createElement('button'); pl.type = 'button'; pl.className = 'pl'; pl.setAttribute('aria-label', '播放試聽'); pl.setAttribute('aria-pressed', 'false');
        pl.addEventListener('pointerdown', function (ev) { if (ev.stopPropagation) ev.stopPropagation(); });
        pl.addEventListener('click', function (ev) {
          if (ev) { if (ev.stopPropagation) ev.stopPropagation(); if (ev.preventDefault) ev.preventDefault(); }
          var on = false; try { on = !!o.play(pl); } catch (e) { console.error(e); }
          pl.classList.toggle('on', on); pl.setAttribute('aria-pressed', String(on)); pl.setAttribute('aria-label', on ? '停止試聽' : '播放試聽');
        });
        el.appendChild(pl);
        var sp = document.createElement('span'); sp.className = 'plsp'; sp.setAttribute('aria-hidden', 'true'); box.insertBefore(sp, box.firstChild);   // 讓出 ▶ 那一格（浮在右上角，名字那行和字的第一行繞開；shop.css）
      }
      if (!o.more && !o.tapEnd) return;
      el.classList.add(o.more ? 'more' : 'tapend'); el.setAttribute('tabindex', '0');
      if (o.more) { var nx = document.createElement('span'); nx.className = 'nx' + (o.moreText ? ' tx2' : ''); nx.setAttribute('aria-hidden', 'true'); nx.textContent = o.moreText ? o.moreText + ' ▼' : '▼'; box.appendChild(nx); }
      // VERIFY5 B1：點人那一下（畫布 pointerup 就開聊天）第一泡剛好出在手指底下＝同一下的 click 落在新泡泡上、直接換到第二泡（375x548 右排三格必中：委託第一段連同 ▶ 被跳過）。
      //   泡泡出現 WAIT_GUARD 內、按下去的那一下不是按在這顆泡泡上（沒有它自己的 pointerdown）＝叫出它的那一下的尾巴，不算點泡泡。真的按在泡泡上（pointerdown 在它身上）照常換句；鍵盤、程式的 click() 不受影響
      var born = now(), armed = false;
      var fire = function (ev) {
        if (ev) { if (ev.stopPropagation) ev.stopPropagation(); if (ev.preventDefault) ev.preventDefault(); }
        if (ev && ev.type === 'click' && ev.isTrusted && !armed && now() - born < WAIT_GUARD) return;
        if (typeof o.onTap === 'function') { try { o.onTap(); } catch (e) { console.error(e); } }
      };
      el.addEventListener('click', fire);
      el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') fire(ev); });
      el.addEventListener('pointerdown', function (ev) { armed = true; if (ev.stopPropagation) ev.stopPropagation(); });   // 外殼看不到這一下（點▼泡泡＝下一句，不是點舞台）
    }
    // 聊天泡泡會不會擋住能點的封面與箱子：r＝泡泡的 CSS 外框（疊層座標 [x, y, w, h]）
    //   → { frac：被蓋最多的那個熱點被蓋住的比例（0–1），n：被蓋過半的熱點有幾個，area：蓋到這些熱點的總面積（CSS px²） }
    var COVER_RE = /^(bin:|rack:|poster:)/;
    function coverOf(r) {
      var worst = 0, n = 0, area = 0;
      hots.forEach(function (h) {
        if (h.gone || !h.rect || !(COVER_RE.test(h.id) || h.id === 'feature' || h.id === 'sale')) return;
        var q = h.rect, p0 = toCss(q[0], q[1]), hw = q[2] * scale, hh = q[3] * scale;
        var ix = Math.max(0, Math.min(r[0] + r[2], p0.x + hw) - Math.max(r[0], p0.x)), iy = Math.max(0, Math.min(r[1] + r[3], p0.y + hh) - Math.max(r[1], p0.y));
        var f = ix * iy / Math.max(1, hw * hh); if (f > worst) worst = f; if (f > 0.5) n++; area += ix * iy;
      });
      return { frac: worst, n: n, area: area };
    }
    function lessCover(a, b) { return a.n !== b.n ? a.n < b.n : a.area < b.area; }   // a 擋得比 b 少：先比蓋過半的個數（一張張封面），再比總面積
    // v8.5 X2（dev/v8/build/MAIN.md 第六輪；NOTES-U10）：聊天泡泡擺放多看三樣，前面的優先＝o.avoid() 給的（外殼照順序：♪ 收音機鈕的點擊區＞委託開著時那一箱）＞說話的人。
    //   o.avoid() 回 [ { box:{l,t,r,b}（螢幕座標，碰到就算）} | { hot:'bin:…'（蓋到中心或過四成才算）} | null, … ]；回 null＝不看（v8 關、沒有快照：照現行）。
    //   說話的人＝他的身體框（跟 anchor 同一個框）蓋過四分之一才算。回 [{ r:[x,y,w,h]（疊層座標）, how }]，空陣列＝不用看
    function avoidList(o, id) {
      var A = null; try { A = typeof o.avoid === 'function' ? o.avoid() : null; } catch (e) { console.error(e); A = null; }
      if (!Array.isArray(A)) return [];
      var out = [], ob = null;
      A.forEach(function (x) {
        if (!x) return;
        if (x.box && x.box.r > x.box.l && x.box.b > x.box.t) {
          if (!ob) ob = overlay.getBoundingClientRect();
          out.push({ r: [x.box.l - ob.left, x.box.t - ob.top, x.box.r - x.box.l, x.box.b - x.box.t], how: 'any' });
        } else if (x.hot) {
          var h = hotById(x.hot); if (!h || h.gone || !h.rect) return;
          var q = h.rect, p0 = toCss(q[0], q[1]); out.push({ r: [p0.x, p0.y, q[2] * scale, q[3] * scale], how: 'hot' });
        }
      });
      var a = actors[id];
      if (a && !a.hidden) {
        // v8.6 Y2：說話的人＝身體框（腳底到頭頂、x±5 格）；他的點擊熱點（cw-，跟著他走的那個）也一起看（r2），兩個取蓋得多的
        var s0 = toCss(a.x - 5 * KS, a.y - a.head), s1 = toCss(a.x + 5 * KS, a.y + 1), sv = { r: [s0.x, s0.y, s1.x - s0.x, s1.y - s0.y], how: 'self' };
        syncFollow();
        for (var i = 0; i < hots.length; i++) { var fh = hots[i]; if (fh.follow === id && !fh.gone && fh.rect) { var fq = fh.rect, f0 = toCss(fq[0], fq[1]); sv.r2 = [f0.x, f0.y, fq[2] * scale, fq[3] * scale]; break; } }
        out.push(sv);
      }
      return out;
    }
    // 泡泡框 b 蓋到 r 多少：{ a：面積、f：佔 r 的比例、c：蓋到 r 的中心 }
    function ovOf(b, r) {
      var ix = Math.max(0, Math.min(b[0] + b[2], r[0] + r[2]) - Math.max(b[0], r[0])), iy = Math.max(0, Math.min(b[1] + b[3], r[1] + r[3]) - Math.max(b[1], r[1]));
      var cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
      return { a: ix * iy, f: ix * iy / Math.max(1, r[2] * r[3]), c: cx > b[0] && cx < b[0] + b[2] && cy > b[1] && cy < b[1] + b[3] };
    }
    function selfOf(b, v) { return Math.max(ovOf(b, v.r).f, v.r2 ? ovOf(b, v.r2).f : 0); }
    // v8.6 Y2（rev6 A；dev/v8/build/MAIN.md 第七輪；NOTES-U11a）：蓋到哪幾樣 → 一個數（越小越好）。照重到輕：
    //   ♪（碰到就算）1000 ＞ 那一箱中心或過四成 100 ＞ 說話的人被蓋過半 20 ＞ 過四分之一 10 ＞ 那一箱一角（不到中心、不過四成）1。
    //   ＝說話的人被蓋過半比蓋到那一箱一角糟（X2 原本說話的人最輕，貼框放會整個蓋住他）；♪ 仍最優先、那一箱中心仍比蓋人糟（X2 的順序）
    function avoidCost(b, AV) {
      var s = 0;
      for (var i = 0; i < AV.length; i++) {
        var v = AV[i];
        if (v.how === 'any') { if (ovOf(b, v.r).a > 0) s += 1000; }
        else if (v.how === 'hot') { var q = ovOf(b, v.r); s += q.f > 0.4 || q.c ? 100 : q.a > 0 ? 1 : 0; }
        else if (v.how === 'self') { var g = selfOf(b, v); s += g > 0.5 ? 20 : g > 0.25 ? 10 : 0; }
      }
      return s;
    }
    // v8.6 Y1（NOTES-U11a）：有 ▶ 的泡泡最少多大（CSS px²）：▶ 36×28＝1008，佔 6.7% 以下（觸控吸到 ▶ 的點就是 ▶ 那一格；VERIFY6 plgrid 每 4 px 一點的量法，
    //   格點剛好對齊 ▶ 邊緣時會多算一排，留到 ≤8%）。150 寬的泡泡＝至少 100 高（多的放在字跟「還有呢？」之間）
    var PL_AREA = 15000;
    function bubbleFor(id, text, o) {
      var el = document.createElement('div'); el.className = 'ds-say' + (o.tone ? ' ' + o.tone : '') + (o.chat ? ' chat' : '');
      if (o.chat) fillChat(el, text, o); else el.textContent = text;
      // o.fit（新牌桌）：一句一塊，放得下就只在標點後面換行（「…我們廠牌的第一／號。」）；會多出一行的照原本的折法。寬變了再試一次
      //   字裡自己帶的換行（老闆第一次升級那句）照樣是換行，不包進詞組裡（v143：包進去會在兩行中間多出一行空白）
      var phr = o.fit && !o.chat ? String(text).split('\n').map(function (l) { return l.match(/[^，。！？；：]*[，。！？；：]+[」』）]*|[^，。！？；：]+$/g) || []; }) : null;
      if (phr && (phr.reduce(function (n, l) { return n + l.length; }, 0) < 2 || phr.map(function (l) { return l.join(''); }).join('\n') !== String(text))) phr = null;
      var phOn = false, phMap = {}, phSet = function (on) {
        if (on === phOn) return; phOn = on; el.textContent = on ? '' : text;
        if (on) phr.forEach(function (l, n) {
          if (n) el.appendChild(document.createTextNode('\n'));
          l.forEach(function (t) { var i = document.createElement('i'); i.className = 'ph12'; i.textContent = t; el.appendChild(i); });
        });
      }, phFit = function () {
        if (!phr) return; if (el.querySelector(':scope > :not(.ph12)')) { phr = null; return; }   // 別人往泡泡裡放了東西（第二張王牌旁邊那張小封面、整句一塊的那種）＝不再動它（v143 審查 duel-6：小封面一閃就被洗掉）
        var k = (el.style.maxWidth || '-') + (el.classList.contains('wait') ? '▼' : '');   // 等點的右邊多讓 10 px 給 ▼：分開記
        if (phMap[k] == null) { phSet(false); var h0 = el.offsetHeight; if (!h0) return; phSet(true); phMap[k] = el.offsetHeight <= h0; }
        phSet(phMap[k]);
      };
      // 有 ▶ 的泡泡：寬給定之後（窄一點的候選也是）面積不夠 PL_AREA 就加高（字那一塊 .tx 的 min-height：多的高度在字跟「還有呢？」之間）
      var ptx = el.classList.contains('haspl') ? el.querySelector('.tx') : null;
      var plFit = function () {
        if (!ptx) return; ptx.style.minHeight = '';
        var bw0 = el.offsetWidth, bh0 = el.offsetHeight; if (bw0 > 0 && bw0 * bh0 < PL_AREA) ptx.style.minHeight = (ptx.offsetHeight + Math.ceil(PL_AREA / bw0) - bh0) + 'px';
      };
      return addMark({ el: el, kind: 'say', id: id, chat: !!o.chat, place: function () {
        var a = actors[id]; if (!a) return;
        var head = a.y - a.head - (o.lift || 0) - (tagOn(id) ? 20 / scale : 0), p = toCss(a.x, head);
        if (a.hidden) { el.style.display = 'none'; return; } el.style.display = '';
        var ow = overlay.clientWidth || W * scale, oh = vh * scale;
        // 聊天泡泡的寬（§5.2）：舞台寬 ≤400 CSS px 時 150（行家摘句 220），其他照現行 260
        var chatW = o.chat ? (ow <= 400 ? (o.quote ? 220 : 150) : 260) : 0;
        if (vh <= 120 || stripOn) {
          // 唱盤區橫條（strip／stripS，SPEC-v4 §2.3.7）：泡泡避開中間（唱盤與站在台後的老闆，老闆 x±16 格）。
          // 說話的人在哪半邊，泡泡中心就夾在那半邊：左 [4+w/2, mid−ownerHalf−6−w/2]、右 [mid+ownerHalf+6+w/2, ow−4−w/2]；寬 ≤ mid−ownerHalf−10。
          // 頭頂放得下就放頭頂，放不下就貼在橫條頂上、尾巴朝下指他。老闆（站中間）照舊置中。會蓋到自己的名牌，沒關係（尾巴已經說是誰）
          var ow0 = ow, mid = ow0 / 2, ax0 = a.x * scale, ctr = Math.abs(ax0 - mid) < ow0 * 0.12, oh0 = 16 * scale;
          el.classList.remove('side', 'sl', 'sr');
          var mw0 = Math.floor(ctr ? ow0 * 0.62 : mid - oh0 - 10);
          el.style.maxWidth = (chatW ? Math.min(chatW, mw0) : mw0) + 'px'; plFit(); phFit();
          var w0 = el.offsetWidth, h0 = el.offsetHeight || 24;
          var lo = ctr ? 4 + w0 / 2 : (ax0 < mid ? 4 + w0 / 2 : mid + oh0 + 6 + w0 / 2), hi = ctr ? ow0 - 4 - w0 / 2 : (ax0 < mid ? mid - oh0 - 6 - w0 / 2 : ow0 - 4 - w0 / 2);
          var sh0 = clamp(p.x, lo, Math.max(lo, hi)) - p.x;
          el.style.left = p.x + 'px'; el.style.top = (p.y - h0 - 8 < 0 ? h0 + 4 + 7 : p.y) + 'px';
          el.style.setProperty('--shift', sh0 + 'px'); el.style.setProperty('--tail', (-sh0) + 'px');
          return;
        }
        el.style.maxWidth = chatW ? chatW + 'px' : ''; plFit(); phFit();
        var bw = el.offsetWidth, bh2 = el.offsetHeight || 24, sh = 0;
        var side = p.y - bh2 - 8 < (o.chat ? 2 : 0);   // 頭頂放不下（聊天泡泡：上緣不出舞台框）→ 放在身體旁邊
        var right = toCss(a.x + 8 * KS, a.y - 10 * KS), left = toCss(a.x - 8 * KS, a.y - 10 * KS), w = bw;
        var top = clamp(right.y, bh2 / 2 + 2, oh - bh2 / 2 - 2);
        var fitR = right.x + 6 + w <= ow - 2, fitL = left.x - 6 - w >= 2, pick = null;
        if (o.chat) {
          // 頭頂那塊蓋到 bin:*／rack:*／poster:*／feature／sale 任一熱點過半（批判 3.4）→ 改放身體旁；
          //   但旁邊（放得下的那一邊）擋得不比頭頂少就留在頭頂（店裡箱子很密：中島旁的人頭頂和旁邊常常都蓋過半，換位置不能反而擋更多）。
          //   「擋得少」＝蓋過半的熱點個數少（後牆矮櫃一整排封面 vs 旁邊兩三箱），一樣多再比總面積；兩邊都放得下挑擋得少的
          var cR = fitR ? coverOf([right.x + 6, top - bh2 / 2, w, bh2]) : null, cL = fitL ? coverOf([left.x - 6 - w, top - bh2 / 2, w, bh2]) : null;
          var best = cR && (!cL || !lessCover(cL, cR)) ? 'R' : cL ? 'L' : null, bestC = best === 'R' ? cR : best === 'L' ? cL : null;
          if (!side) {
            el.classList.remove('side', 'sl', 'sr');
            sh = sideShift(el, p.x);
            var cT = coverOf([p.x + sh - bw / 2, p.y - 7 - bh2, bw, bh2]);
            if (cT.frac > (o.sideIfCover != null ? o.sideIfCover : 0.5) && bestC && lessCover(bestC, cT)) { side = true; pick = best; }
          } else pick = best;
        }
        if (side && o.chat && !fitR && !fitL && chatW > 150) {
          // 寬泡泡（行家摘句 220）兩邊都放不下：縮回一般聊天的 150 寬（變高）再放身體旁（build2 審查：375×548 周姐站上排，220 寬的摘句夾回舞台框後整個蓋住她）
          el.style.maxWidth = '150px'; plFit();
          bw = el.offsetWidth; bh2 = el.offsetHeight || 24; w = bw;
          top = clamp(right.y, bh2 / 2 + 2, oh - bh2 / 2 - 2);
          fitR = right.x + 6 + w <= ow - 2; fitL = left.x - 6 - w >= 2;
          if (fitR || fitL) {
            var cR2 = fitR ? coverOf([right.x + 6, top - bh2 / 2, w, bh2]) : null, cL2 = fitL ? coverOf([left.x - 6 - w, top - bh2 / 2, w, bh2]) : null;
            pick = cR2 && (!cL2 || !lessCover(cL2, cR2)) ? 'R' : 'L';
          }
        }
        // v143 S-18（stage.sayFit＝新牌桌）：台詞泡泡兩邊都放不下（鏡頭拉近、人在邊邊）＝挑比較寬的那邊，泡泡收窄、字往下折，整句留在舞台框裡（原本一律往右跑出畫面）
        if (side && o.fit && !o.chat && !fitR && !fitL) {
          var roomR = ow - 2 - (right.x + 6), roomL = left.x - 6 - 2, room = Math.floor(Math.max(roomR, roomL));
          if (room >= 96) {
            el.style.maxWidth = room + 'px'; phFit(); bw = el.offsetWidth; bh2 = el.offsetHeight || 24; w = bw;
            top = clamp(right.y, bh2 / 2 + 2, Math.max(bh2 / 2 + 2, oh - bh2 / 2 - 2)); pick = roomR > roomL ? 'R' : 'L';
          }
        }
        var useRight = false, lx = 0, tyPx = null;
        if (side) {
          useRight = pick ? pick === 'R' : (fitR || !fitL);
          lx = useRight ? right.x + 6 : left.x - 6;
          if (o.chat && !fitR && !fitL) {   // 兩邊都放不下（極窄）：夾在舞台框內，寧可蓋到自己的肩膀
            useRight = true; lx = clamp(right.x + 6, 2, Math.max(2, ow - 2 - w));
          }
        }
        if (o.chat) {
          // v8.5 X2：上面挑好的位置（現行）蓋到 ♪／委託那一箱／說話的人＝在頭頂（含左右滑開，尾巴還在泡泡裡）、身體右、身體左裡挑蓋到的最輕的那個；
          //   一樣輕的照 coverOf（擋箱子、封面少的先）；沒有比現行輕的＝照現行（都避不開）
          // v8.6 Y2（rev6 A；dev/v8/build/MAIN.md 第七輪；NOTES-U11a）：
          //   (1) 輕重改 avoidCost（說話的人被蓋過半比蓋到那一箱一角糟）；現行只蓋到那一箱一角＝照現行（不為了一角換位置）。
          //   (2) 身體左右多「上下錯開」的位置（往上、往下挪到尾巴離泡泡上下緣 12 px，或剛好讓開 ♪／那一箱）；尾巴照樣指在他的胸口（--ty），尾巴落不到他身上（頭頂到腳底）的不要。
          //   (3)「貼框放」只在真的差一點時收：貼完蓋他 ≤25%，或尾巴沒越過他的 x（不然會把他整個蓋住、尾巴指到另一邊）。
          //   (4) 上面都還蓋到 ♪／那一箱中心／說話的人：身體左右再試「窄一點」的泡泡（剛好讓開 ♪／那一箱、或剛好放得下那一邊；最窄 100，有 ▶ 的 110），會變高、但不用蓋東西。
          //   (5) o.keepSide（crowd.js：同一串第一泡那一側 'T'／'R'／'L'）：後面幾泡沿用；那一側（含窄一點的）放不下、會蓋 ♪、或比照常挑的多蓋到那一箱中心／說話的人才換。o.onSide(s)＝回報這一泡在哪一側
          var AV = avoidList(o, id);
          if (AV.length) {
            var chestY = right.y, headY = toCss(a.x, a.y - a.head).y, footY = toCss(a.x, a.y).y, selfV = null, W0 = w, H0 = bh2;
            AV.forEach(function (v) { if (v.how === 'self') selfV = v; });
            var mk = function (sd, rt, x0, cy, ty, s, cw, chh) {
              return { side: sd, right: rt, lx: x0, top: cy, ty: ty, sh: s, w: cw, h: chh, b: sd ? [rt ? x0 : x0 - cw, cy - chh / 2, cw, chh] : [p.x + s - cw / 2, p.y - 7 - chh, cw, chh] };
            };
            var cur = side ? mk(true, useRight, lx, top, null, 0, w, bh2) : mk(false, false, 0, 0, null, sh, bw, bh2);
            cur.cost = avoidCost(cur.b, AV);
            // 身體右／左（X：{ rt, x, tight }）在 cw×chh 大小下、上下各種錯法的候選
            var sides = function (X, cw, chh, out, nw) {
              var lo = chh / 2 + 2, hi = oh - chh / 2 - 2, d = Math.max(0, chh / 2 - 12), seen = {};
              if (hi < lo) return;
              var cys = [clamp(chestY, lo, hi), chestY - d, chestY + d];
              AV.forEach(function (v) { if (v.how !== 'self') cys.push(v.r[1] - 2 - chh / 2, v.r[1] + v.r[3] + 2 + chh / 2); });
              cys.forEach(function (cy0, k) {
                var cy = clamp(cy0, lo, hi), key = Math.round(cy); if (seen[key]) return; seen[key] = 1;
                var ty = null;
                if (k > 0 || nw) {   // 上下錯開的（或窄的）：尾巴照樣指他的胸口（夾在泡泡上下緣 12px 內），而且要落在他身上（頭頂到腳底）
                  var tyY = chh < 24 ? cy : clamp(chestY, cy - chh / 2 + 12, cy + chh / 2 - 12);
                  if (tyY < headY + 2 || tyY > footY - 2) return;
                  ty = tyY - (cy - chh / 2);
                }
                var c = mk(true, X.rt, X.x, cy, ty, 0, cw, chh); c.nw = nw || 0;
                if (X.tight && selfV) {
                  var crossed = X.rt ? c.b[0] < p.x : c.b[0] + c.b[2] > p.x;
                  if (crossed && selfOf(c.b, selfV) > 0.25) return;   // 貼框不是差一點（尾巴越過他、又蓋他超過四分之一）＝不收
                }
                c.cost = avoidCost(c.b, AV);
                out.push(c);
              });
            };
            var all = null, candsAll = function () {
              if (all) return all;
              all = [];
              if (p.y - bh2 - 8 >= 2) {   // 頭頂（含左右滑開清掉那一樣，尾巴離泡泡邊 ≥14px）
                var sh0 = sideShift(el, p.x), shs = [sh0], lim = Math.max(0, bw / 2 - 14);
                AV.forEach(function (v) { shs.push(v.r[0] - 2 - (p.x + bw / 2), v.r[0] + v.r[2] + 2 - (p.x - bw / 2)); });
                shs.forEach(function (s) {
                  if (Math.abs(s) > lim && s !== sh0) return;
                  var bx = p.x + s - bw / 2; if (bx < 2 - 0.5 || bx + bw > ow - 2 + 0.5) return;
                  var c = mk(false, false, 0, 0, null, s, bw, bh2); c.cost = avoidCost(c.b, AV); all.push(c);
                });
              }
              // 身體右、身體左；那一邊差一點放不下＝貼著舞台框放（tight，sides 裡再看是不是真的差一點）
              if (fitR) sides({ rt: true, x: right.x + 6 }, w, bh2, all); else { var lxR = Math.min(right.x + 6, ow - 2 - w); if (lxR >= 2) sides({ rt: true, x: lxR, tight: true }, w, bh2, all); }
              if (fitL) sides({ rt: false, x: left.x - 6 }, w, bh2, all); else { var lxL = Math.max(left.x - 6, 2 + w); if (lxL <= ow - 2) sides({ rt: false, x: lxL, tight: true }, w, bh2, all); }
              return all;
            };
            // 窄一點的（只放身體左右）：寬度＝剛好讓開每一樣（♪、那一箱）或剛好放得下那一邊；量一次高度（max-width 改了要重排）
            var narrow = null, narrowAll = function () {
              if (narrow) return narrow;
              narrow = [];
              var minW = el.classList.contains('haspl') ? 110 : 100, xR = right.x + 6, xL = left.x - 6, ws = {}, mw0 = el.style.maxWidth;
              var add = function (v) { v = Math.floor(v); if (v >= minW && v <= W0 - 4) ws[v] = 1; };
              add(ow - 2 - xR); add(xL - 2);
              AV.forEach(function (v) { if (v.how === 'self') return; if (v.r[0] > xR) add(v.r[0] - 2 - xR); if (v.r[0] + v.r[2] < xL) add(xL - (v.r[0] + v.r[2]) - 2); });
              Object.keys(ws).map(Number).sort(function (x, y) { return y - x; }).slice(0, 4).forEach(function (nw) {
                el.style.maxWidth = nw + 'px'; plFit();
                var cw = el.offsetWidth, chh = el.offsetHeight || 24;
                if (xR + cw <= ow - 2) sides({ rt: true, x: xR }, cw, chh, narrow, nw);
                if (xL - cw >= 2) sides({ rt: false, x: xL }, cw, chh, narrow, nw);
              });
              el.style.maxWidth = mw0; plFit();   // 量完放回原本的寬（挑中窄的才在下面改）
              return narrow;
            };
            var cv = function (c) { return c.cv || (c.cv = coverOf(c.b)); };
            var dist = function (c) { return Math.abs(c.b[0] - cur.b[0]) + Math.abs(c.b[1] - cur.b[1]); };
            var bestOf = function (list) {
              return list.slice().sort(function (x, y) { return x.cost - y.cost || (lessCover(cv(x), cv(y)) ? -1 : lessCover(cv(y), cv(x)) ? 1 : 0) || (y.nw || 1e4) - (x.nw || 1e4) || dist(x) - dist(y); })[0] || null;
            };
            var sideKey = function (c) { return c.side ? (c.right ? 'R' : 'L') : 'T'; };
            var fin = cur;
            if (cur.cost >= 5) { var bst = bestOf(candsAll().filter(function (c) { return c.cost < cur.cost; })); if (bst) fin = bst; }
            var keep = o.keepSide === 'T' || o.keepSide === 'R' || o.keepSide === 'L' ? o.keepSide : null;
            if (keep && sideKey(fin) !== keep) {
              var okK = function (c) { return !!c && c.cost < 1000 && c.cost <= Math.max(fin.cost, 4); };
              var kb = bestOf(candsAll().filter(function (c) { return sideKey(c) === keep; }));
              if (!okK(kb) && keep !== 'T') kb = bestOf(narrowAll().filter(function (c) { return sideKey(c) === keep; }));
              if (okK(kb)) fin = kb;
            }
            if (fin.cost >= 5) { var nb = bestOf(narrowAll().filter(function (c) { return c.cost < fin.cost; })); if (nb) fin = nb; }
            if (typeof o.onSide === 'function') { try { o.onSide(sideKey(fin)); } catch (e) { console.error(e); } }
            if (fin.nw) { el.style.maxWidth = fin.nw + 'px'; plFit(); }
            side = fin.side;
            if (side) { useRight = fin.right; lx = fin.lx; top = fin.top; tyPx = fin.ty; } else sh = fin.sh;
          }
        }
        if (side) {
          el.classList.add('side'); el.classList.toggle('sl', !useRight); el.classList.toggle('sr', useRight);
          el.style.left = lx + 'px'; el.style.top = top + 'px';
          el.style.setProperty('--shift', '0px'); el.style.setProperty('--tail', '0px');
          if (tyPx != null) el.style.setProperty('--ty', Math.round(tyPx - 2) + 'px'); else el.style.removeProperty('--ty');   // --ty 從內緣算（框 2px）
          return;
        }
        el.classList.remove('side', 'sl', 'sr');
        el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
        if (!o.chat) sh = sideShift(el, p.x);
        el.style.setProperty('--shift', sh + 'px'); el.style.setProperty('--tail', (-sh) + 'px');
      } });
    }

    // ---------------- 輸入
    var down = null;
    // 按下：命中就立刻描框（不等 click、不等下一格；SPEC-v4 §2.4.3）
    function onDown(ev) {
      var p = fromEvent(ev), h = hitTest(p.x, p.y);
      down = { x: p.x, y: p.y, h: h, t: now() };
      state.press = h ? { h: h, until: state.rt + 0.9 } : null;
      if (h) { try { render(); } catch (e) { console.error(e); } }
    }
    function unpress() { if (state.press) { state.press = null; try { render(); } catch (_) {} } }
    function onUp(ev) {
      if (!down) return; var p = fromEvent(ev), h = hitTest(p.x, p.y), d0 = down; down = null;
      unpress();
      var tol = L.tapTol || 10, isTap = Math.abs(p.x - d0.x) <= tol && Math.abs(p.y - d0.y) <= tol;
      // v12：對白正在等你點（ui.js Dialogue.stageTap）：點店裡哪裡都算「往下」，回 true＝這一下用掉了，不再當成點箱子、點老闆。打光（spotlight）指著要點哪裡的時候不問
      if (isTap && !state.spot && typeof opts.onTapFirst === 'function') { try { if (opts.onTapFirst(p.x, p.y, h && h === d0.h ? h : null) === true) return; } catch (e) { console.error(e); } }
      // 活店（SPEC-H §5.2）：舞台任何一下點擊先通知（導演收掉聊天泡泡）；那一下照常生效
      if (isTap && typeof opts.onTapAny === 'function') { try { opts.onTapAny(p.x, p.y, h && h === d0.h ? h : null); } catch (e) { console.error(e); } }
      if (!h || h !== d0.h || !isTap) return;
      if (state.spot && state.spot.h !== h) { bump(); return; }
      tapHot(h);
    }
    function onMove(ev) {
      if (ev.pointerType !== 'mouse') return;
      var p = fromEvent(ev), h = hitTest(p.x, p.y);
      if (h !== state.hover) { state.hover = h; dropMarks(function (m) { return m.hover; }); if (h && !h.noLabel) labelFor(h, 'hover').hover = true; view.style.cursor = h ? 'pointer' : 'default'; }
    }
    function onLeave() { state.hover = null; dropMarks(function (m) { return m.hover; }); }
    function bump() { host.classList.remove('ds-bump'); void host.offsetWidth; host.classList.add('ds-bump'); }
    function tapHot(h) {
      state.flash = { h: h, until: state.rt + 0.9 };
      if (h.prop && h.prop.id) state.poke[h.prop.id] = state.rt + 1.6;
      if (h.id) state.poke[h.id] = state.rt + 1.6;
      dropMarks(function (m) { return m.tapLbl; }); if (!h.noLabel) labelFor(h, 'tap', 1100).tapLbl = true;   // noLabel（活店的人）：名字寫在聊天泡泡第一行，不另外浮名牌
      if (state.spot && state.spot.h === h) { var cb = state.spot.done; api.spotlight(null); if (cb) cb(h); }
      if (opts.onAction) { try { opts.onAction(h.action, h); } catch (e) { console.error(e); } }
    }
    view.addEventListener('pointerdown', onDown);
    view.addEventListener('pointerup', onUp);
    view.addEventListener('pointermove', onMove);
    view.addEventListener('pointerleave', onLeave);
    view.addEventListener('pointercancel', function () { down = null; unpress(); });
    // 手機 Chrome 的「觸控調整」（touch adjustment）只把有 click／mouse 監聽的元素當成點得到的目標：畫布只有 pointer 監聽時，
    // 點在舞台上緣附近會被吸到頂列的「捏角色」連結（e2e-taps 375×548 抓到）。掛一個空的 click 讓畫布自己就是點擊目標。
    view.addEventListener('click', function () {});
    view.addEventListener('contextrestored', function () { revive(); });   // v186：系統說畫布壞掉又接回來了＝全部重畫

    // ---------------- 迴圈（10 fps；唱盤區演出時每個 rAF 都畫）；分頁藏起來時停
    var last = 0, raf = 0, t0 = now(), fixedT = opts.fixedTime, tPaused = 0, fastN = 0, ticks = [];
    function loop(ts) {
      if (destroyed) return;
      raf = requestAnimationFrame(loop);
      if (ts - last < (fastN ? 30 : 95)) return; var dt = Math.min(0.2, (ts - last) / 1000); last = ts;   // 演出＝每秒最多 30 格（v185；以前跟著螢幕 60 格）
      state.rt = (now() - t0 - tPaused) / 1000; state.t = fixedT != null ? fixedT : state.rt; state.frame++;
      for (var ti = 0; ti < ticks.length; ti++) { try { ticks[ti](state.rt, dt); } catch (e) { console.error(e); } }
      stepActors(dt); probe();
      syncListen();
      dropMarks(function (m) { return m.until && state.rt > m.until; });
      render();
      layoutOverlay();
    }
    var hiddenAt = 0, frozen = false, frozenAt = 0;
    function onVis() {
      if (destroyed || frozen) return;   // 凍著（freeze）：迴圈本來就停了，回前景也不重開（解凍時才開）
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; hiddenAt = now(); dropCache(); }   // 切到背景：大張的先還回去（看得到的那一張留著），回來再畫
      else if (!raf) { if (hiddenAt) tPaused += now() - hiddenAt; hiddenAt = 0; last = 0; raf = requestAnimationFrame(loop); revive(); }
    }
    function onShow(e) { if (e && e.persisted) revive(); }
    document.addEventListener('visibilitychange', onVis); if (window.addEventListener) window.addEventListener('pageshow', onShow);
    // 停／恢復店景迴圈（v5 第六項第三期：聆聽室的控制台推近成全螢幕星圖時，被蓋住的店景不用每格畫）；照 onVis 的寫法，停著的時間不算（走路、動畫接著原本的進度）
    function freeze(on) {
      if (destroyed) return;
      if (on) { if (frozen) return; frozen = true; cancelAnimationFrame(raf); raf = 0; frozenAt = now(); if (hiddenAt) { tPaused += now() - hiddenAt; hiddenAt = 0; } return; }
      if (!frozen) return;
      frozen = false; tPaused += now() - frozenAt; frozenAt = 0; last = 0;
      if (document.hidden) { hiddenAt = now(); return; }
      if (!raf) raf = requestAnimationFrame(loop);
    }
    var OBS = null;
    function spotXY(key) {
      if (Array.isArray(key)) return { x: key[0], y: key[1], outside: !!key[2] };
      if (key && typeof key === 'object' && key.x != null) return { x: key.x, y: key.y, outside: !!key.outside };
      var sp = (L.spots || {})[key];
      if (!sp && typeof opts.resolveSpot === 'function') sp = opts.resolveSpot(key);
      if (!sp) return null;
      return { x: sp[0], y: sp[1], outside: !!sp[2] };
    }
    function spotName(k) { return typeof k === 'string' ? k : Array.isArray(k) ? '[' + k.slice(0, 2).join(',') + ']' : (k && k.x != null) ? '[' + k.x + ',' + k.y + ']' : String(k); }
    // 每一段之間有家具就沿路點繞過去（門外那段直走）。走不到（navRoute 回 null，SPEC-v4 §2.4.5）：
    //   嚴格模式（DipShop.strict；Node 測試、harness、e2e 的 ?strict=1）丟錯；執行期繞最近的 nav 點、再不行直線走（console.warn），絕不瞬移
    function routed(a, targets, id) {
      var out = [], cur = [a.x, a.y], curOut = a.outside, curName = a.at != null ? a.at : spotName(cur);
      targets.forEach(function (tg) {
        if (!tg) return;
        if (!tg.outside && !curOut && L.nav) {
          if (!OBS) OBS = navObstacles(L);
          var r = navRoute(L, cur, [tg.x, tg.y], OBS);
          if (!r) {
            var msg = '[shop] no route ' + id + ' ' + curName + '→' + tg.name;
            if (EXPORTS.strict) throw new Error(msg);
            var fb = navFallback(L, cur, [tg.x, tg.y], OBS); r = fb.pts;
            console.warn(msg + (fb.how === 'detour' ? '（繞最近的路點走）' : '（直線走過去）'));
          }
          r.forEach(function (q, i, arr) { out.push(i === arr.length - 1 ? tg : { x: q[0], y: q[1], outside: false, via: true }); });
        }
        else out.push(tg);
        cur = [tg.x, tg.y]; curOut = tg.outside; curName = tg.name;
      });
      return out;
    }
    // 走路時鐘（秒，跟著倍速）：faceDir 的「換向後 0.12 秒內不再換」用它，⏩ 時一樣是走了那段距離才能再換
    function faceOpts(a) { var CH = charsApi(); return { t: state.wt, seg: a.segLen, hi: L.faceDeg || FACE.hi, side: !!(CH && CH.DIRS && CH.DIRS.indexOf('side') >= 0) }; }
    function stepActors(dt) {
      var kk = spd();
      state.wt = (state.wt || 0) + dt * kk;
      Object.keys(actors).forEach(function (id) {
        var a = actors[id];
        if (!a.path || !a.path.length) {   // 停著：到站滿 FACE.arrive 秒就轉成那一站的朝向（手上有東西的照舊正面，dirFor 會管）
          if (a.arrive && state.wt - a.arrive.t >= FACE.arrive - 1e-6) { a.dir = a.arrive.dir; a.arrive = null; }
          return;
        }
        var tgt = a.path[0], dx = tgt.x - a.x, dy = tgt.y - a.y, dist = Math.sqrt(dx * dx + dy * dy), sp = (a.speed || 36) * (L.walkK || 2) * dt * kk;
        if (a.segTo !== tgt) { a.segTo = tgt; a.segLen = dist; }   // 這一段起點時的長度（短段不轉身）
        a.moving = true; a.arrive = null;   // 又開始走：上一站的待轉作廢
        if (!holding(a) && !a.arm) {   // 手上拿著東西（對決的封套）就不轉身；隨手拿著（hold.carry）照轉
          var fd = faceDir({ dir: a.dir, flip: a.flip, at: a.dirAt }, dx, dy, faceOpts(a));
          a.dir = fd.dir; a.flip = fd.flip; a.dirAt = fd.at;
        }
        if (dist <= sp) {
          a.x = tgt.x; a.y = tgt.y; a.outside = tgt.outside; a.path.shift();
          if (!a.path.length) { a.moving = false; a.arrive = { t: state.wt, dir: arriveDir(L, a.at, a.dir) }; var r = a.res; a.res = null; if (r) r(); }
        }
        else { a.x += dx / dist * sp; a.y += dy / dist * sp; if (tgt.outside !== a.outside && dist < 6 * KS) a.outside = tgt.outside; }
      });
    }

    // 試聽桌：有人停在 listen 點 → 桌邊掛著的耳機戴到他頭上（只有 DipLabChars 的小人）；走開就掛回桌邊
    function syncListen() {
      var sp = L.spots && L.spots.listen; if (!sp) return;
      var any = false;
      Object.keys(actors).forEach(function (id) {
        var a = actors[id], on = !!(a.spec && !a.hidden && !a.outside && !a.moving && Math.abs(a.x - sp[0]) <= 3 && Math.abs(a.y - sp[1]) <= 3);
        if (on) any = true; a.phones = on;
      });
      if (any !== !!state.listenInUse) { state.listenInUse = any; if (cache) cache.entries.forEach(function (en) { if (en.p && en.p.type === 'listenDesk') en.dirty = true; }); }
    }

    // ---------------- 公開 API（跟格子版 DipShop 一樣）
    var api = {
      layout: L, world: null, canvas: view, overlay: overlay, host: host, state: state, oblique: true,
      put: function (id, key, spr) {
        var a = actor(id), p = spotXY(key); if (spr != null) setLook(a, spr);
        if (p) { a.x = p.x; a.y = p.y; a.outside = p.outside; a.at = spotName(key); if (a.res) { var r = a.res; a.res = null; r(); } a.path = null; a.moving = false; a.hidden = false; a.dir = 'front'; a.arrive = null; }
        layoutOverlay(); return api;
      },
      sprite: function (id, spr) { setLook(actor(id), spr); return api; },
      hide: function (id, on) { actor(id).hidden = on !== false; layoutOverlay(); return api; },
      sil: function (id, on) { actor(id).sil = !!on; return api; },
      has: function (id) { var a = actors[id]; return !!(a && !a.hidden && hasLook(a)); },
      pos: function (id) { var a = actors[id]; return a ? { x: a.x, y: a.y, outside: a.outside, hidden: a.hidden, dir: shownDir(a), flip: !!a.flip } : null; },
      walk: function (id, keys, speed) {
        var a = actor(id); a.hidden = false;
        if (a.res) { var r0 = a.res; a.res = null; r0(); }
        var tgs = [].concat(keys).map(function (k) { var p = spotXY(k); if (p) p.name = spotName(k); return p; }).filter(Boolean);
        try { a.path = routed(a, tgs, id); }
        catch (e) { a.path = null; a.moving = false; console.error(e.message); return Promise.reject(e); }   // 嚴格模式：walk 的 Promise reject，人不動
        if (tgs.length) a.at = tgs[tgs.length - 1].name;
        if (speed) a.speed = speed;
        return new Promise(function (res) { if (!a.path.length) { a.moving = false; res(); return; } a.res = res; });
      },
      // 舊呼叫端 [at].concat(shop.route(...)) 不會壞：走不到回 []（不回 null，SPEC-v4 §2.4.5）
      route: function (from, to) { var A = spotXY(from), B = spotXY(to); if (!A || !B) return []; if (!OBS) OBS = navObstacles(L); return navRoute(L, [A.x, A.y], [B.x, B.y], OBS) || []; },
      face: function (id, fwd) { actor(id).fwd = fwd; return api; },
      arm: function (id, kind) { var a = actor(id); a.arm = kind || null; faceFront(a); return api; },
      hold: function (id, what) { var a = actor(id); a.hold = what || null; if (!(what && what.carry)) faceFront(a); return api; },
      // 活店（SPEC-H §11.3）：執行期背對鏡頭（layout.actors 的 back 一樣的效果：走路、拿東西都維持背面）；on=false 回到照走路算
      back: function (id, on) { var a = actor(id); a.back = on !== false; if (!a.back) faceFront(a); return api; },
      nudge: function (id, dx) { actor(id).ox = dx || 0; return api; },
      // 小跳一下（v12 P-5：升級選完）：腳離地 h px、影子留在地上；減少動態＝不跳
      hop: function (id, ms, h) {
        var a = actor(id); if (reducedMotion()) return api;
        a.hopAt = state.rt; a.hopS = (ms || 420) / 1000; a.hopH = h || 10; api.fast(true);
        setTimeout(function () { a.hopAt = null; api.fast(false); }, (ms || 420) + 80);
        return api;
      },
      flip: function (id, on) { var a = actor(id); a.flip = !!on; faceFront(a); return api; },
      // 劇本要某人背對鏡頭站著（例：老闆面向唱片牆）：dir(id, 'back')；之後走路、flip、pose…照規則再換。不給 d＝回現在畫的那一面
      dir: function (id, d) { var a = actor(id); if (d == null) return shownDir(a); a.dir = d === 'back' || d === 'side' ? d : 'front'; a.arrive = null; return api; },
      handAt: handAt,
      headY: function (id) { var a = actors[id]; return a ? a.y - a.head : null; },
      fast: function (on) { fastN = Math.max(0, fastN + (on ? 1 : -1)); return api; },
      onTick: function (fn) { ticks.push(fn); return function () { ticks = ticks.filter(function (f) { return f !== fn; }); }; },
      tick: function () { state.rt = (now() - t0 - tPaused) / 1000; if (fixedT == null) state.t = state.rt; ticks.forEach(function (f) { try { f(state.rt, 0); } catch (e) { console.error(e); } }); render(); layoutOverlay(); return api; },
      now: function () { return (now() - t0 - tPaused) / 1000; },
      pose: function (id, name, ms) { var a = actor(id); a.pose = name || null; a.poseAt = state.rt; a.poseUntil = (name && ms) ? state.rt + ms / 1000 / spd() : 0; faceFront(a); return api; },
      emote: function (id, kind, ms) { var a = actor(id); a.emote = kind || null; a.emoteUntil = (kind && ms) ? state.rt + ms / 1000 : 0; return api; },
      // o.chat（活店聊天泡泡，SPEC-H §5.2）：ms 沒給＝不自動收、給了也不除動畫速度（導演自己算 ?fast=1）；o.onClose(el)＝這個泡泡被收掉時（到時、被下一句換掉、say(id, null)）
      say: function (id, text, o) {
        o = o || {};
        dropMarks(function (m) { return m.kind === 'say' && m.id === id; });
        if (!text) return null;
        var m = bubbleFor(id, text, o), ms = o.ms == null ? (o.chat ? 0 : 2600) : o.ms;
        if (typeof o.onClose === 'function') m.onDrop = o.onClose;
        if (o.wait && !o.chat) waitBubble(m, o, function () { dropMarks(function (x) { return x === m; }); });   // 12-10 回饋六：等點、不計時（聊天泡泡照舊）
        else if (ms) setTimeout(function () { dropMarks(function (x) { return x === m; }); }, o.chat ? ms : ms / spd());
        return m.el;
      },
      tag: function (id, text, side, lr) {
        if (L.tagTop) lr = 'T';
        dropMarks(function (m) { return m.kind === 'tag' && m.id === id; });
        if (!text) return null;
        var d = document.createElement('div'); d.className = 'ds-tag ' + (side === 'p' ? 'p' : 'e') + ' ' + (lr === 'R' ? 'R' : lr === 'T' ? 'T' : 'L'); d.textContent = text;
        addMark({ el: d, kind: 'tag', id: id, lr: lr, place: function () {
          var a = actors[id]; if (!a || a.hidden) { d.style.display = 'none'; return; }
          d.style.display = '';
          var w = d.offsetWidth, ow = overlay.clientWidth || W * scale, p;
          if (lr === 'T') { p = toCss(a.x, a.y - a.head - 2); p.x = clamp(p.x, 2 + w / 2, ow - 2 - w / 2); }
          else {
            p = toCss(lr === 'R' ? a.x + 8 * KS : a.x - 8 * KS, a.y - 9 * KS);
            if (lr === 'R') p.x = Math.min(p.x, ow - 2 - 3 - w); else p.x = Math.max(p.x, 2 + 3 + w);
          }
          d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
        } });
        return d;
      },
      untag: function (id) { dropMarks(function (m) { return m.kind === 'tag' && (id == null || m.id === id); }); return api; },
      float: function (id, text, cls) {
        var a = actors[id]; if (!a || text == null || text === '') return null;
        var d = document.createElement('div'); d.className = 'ds-float' + (cls ? ' ' + cls : '');
        if (typeof text === 'object') { d.textContent = text.text; if (text.sub) { var sm = document.createElement('small'); sm.textContent = text.sub; d.appendChild(sm); } }
        else d.textContent = text;
        var x0 = a.x, y0 = a.y, hd = a.head, fw = a.fwd || 0, talking = marks.some(function (m) { return m.kind === 'say' && m.id === id; });
        var up = /(^| )lvp( |$)/.test(cls || '');   // v12 P-5：升級那行大字＝飄在頭頂正上方（不管他朝哪邊），不出舞台邊
        var m = addMark({ el: d, kind: 'float', place: function () {
          if (up) { var q = toCss(x0 + 0.5, y0 - hd - 9 * KS), hw = d.offsetWidth / 2 + 4; d.style.left = clamp(q.x, hw, (overlay.clientWidth || W * scale) - hw) + 'px'; d.style.top = q.y + 'px'; return; }
          var tg = tagOn(id), p = tg ? toCss(x0 + (fw || 1) * 11 * KS, y0 - hd + 2 * KS) : fw ? toCss(x0 + fw * 12 * KS + 0.5, y0 - 4 * KS) : toCss(x0 + 0.5, talking ? y0 - 3 * KS : y0 - hd);
          d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
        } });
        setTimeout(function () { dropMarks(function (x) { return x === m; }); }, up ? 1200 : 1000);
        return d;
      },
      anchor: function (id) {
        var ex = null; marks.forEach(function (m) { if (m.kind === 'anc' && m.id === id) ex = m; });
        if (ex) { ex.place(); return ex.el; }
        var d = document.createElement('div'); d.className = 'ds-anc'; d.id = 'anc-' + id;
        addMark({ el: d, kind: 'anc', id: id, place: function () {
          var a = actors[id]; if (!a || a.hidden) { d.style.display = 'none'; return; }
          d.style.display = '';
          var p0 = toCss(a.x - 5 * KS, a.y - a.head), p1 = toCss(a.x + 5 * KS, a.y + 1);
          d.style.left = p0.x + 'px'; d.style.top = p0.y + 'px'; d.style.width = (p1.x - p0.x) + 'px'; d.style.height = (p1.y - p0.y) + 'px';
        } });
        return d;
      },
      // 門是人推開的（店主 2026-12-28「不是電動門是手推的」）：'open'／'swing' 都等有人走到門邊才開（已經在門邊＝馬上）；cb＝真的開的那一刻（響鈴用）
      door: function (mode, cb) {
        var tk = (state.doorTk = (state.doorTk | 0) + 1), n = 0, at = function (ms, st) { setTimeout(function () { if (state.doorTk === tk) state.door = st; }, ms); };
        if (mode !== 'open' && mode !== 'swing') { state.door = 'closed'; return api; }
        var sp = (L.spots || {}).door, by = function (a) { return Math.hypot(a.x - sp[0], a.y - sp[1]) < 44; };
        var ready = function () { if (!sp) return true; var walking = false; for (var id in actors) { var a = actors[id]; if (a.hidden || a.outside) continue; if (by(a)) return true; if (a.path && a.path.length) walking = true; } return n > 0 && !walking; };   // 沒有人在走＝沒人要過門，照開（不會卡住）
        var go = function () { state.door = 'ajar'; at(180, 'open'); if (mode === 'swing') { at(900, 'ajar'); at(1080, 'closed'); } if (cb) try { cb(); } catch (e) { console.error(e); } };
        var wait = function () { if (state.doorTk !== tk) return; if (ready() || n++ > 80) go(); else setTimeout(wait, 60); };
        if (ready()) go(); else { n = 1; setTimeout(wait, 60); }
        return api;
      },
      play: function (on) { state.playing = on !== false; return api; },
      dim: function (v) { state.dim = v || 1; return api; },
      flash: function (color, ms) {
        if (reducedMotion()) return api;
        var d = document.createElement('div'); d.className = 'ds-flash'; d.style.background = color || '#fff';
        overlay.appendChild(d); ms = ms || 160;
        var an = null; try { an = d.animate([{ opacity: 0.92 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' }); } catch (_) {}
        setTimeout(function () { if (an) try { an.cancel(); } catch (_) {} d.remove(); }, ms + 40);
        return api;
      },
      spotlight: function (hid, text) {
        dropMarks(function (m) { return m.spotLbl; });
        if (!hid) { state.spot = null; return Promise.resolve(); }
        syncFollow(); var h = hotById(hid); if (!h) return Promise.resolve();
        return new Promise(function (res) { state.spot = { h: h, done: res }; if (text) labelFor({ rect: h.rect, label: text }, 'spot').spotLbl = true; });
      },
      reveal: function (ms) {
        ms = ms || 2600; state.reveal = state.rt + ms / 1000; dropMarks(function (m) { return m.revealLbl; });
        syncFollow();
        hots.forEach(function (h) { if (!h.sub && h.label && !h.noLabel && enabled(h)) labelFor(h, 'reveal', ms).revealLbl = true; });
        (L.props || []).forEach(function (o) {   // 裡面每張都能點的道具（牆上的唱片）：給一個總名牌
          if (!o.revealLabel || o.hidden) return;
          var subs = hots.filter(function (h) { return h.sub && h.prop && (h.prop === o || (o.id && h.prop.reveal === o.id)) && enabled(h); }); if (!subs.length) return;
          var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; subs.forEach(function (h) { var r = h.rect; x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[0] + r[2]); y1 = Math.max(y1, r[1] + r[3]); });
          labelFor({ rect: [x0, y0, x1 - x0, y1 - y0], label: o.revealLabel }, 'reveal', ms).revealLbl = true;
          subs.forEach(function (h) { h._rv = true; });
        });
        return api;
      },
      labels: function (map) { state.labels = map && typeof map === 'object' ? map : null; return api; },
      highlight: function (list) {
        dropMarks(function (m) { return m.kind === 'hi'; });
        state.hi = []; syncFollow();
        (list || []).forEach(function (g) {
          var hs = (g.ids || []).map(hotById).filter(Boolean); if (!hs.length) return;
          state.hi.push({ hots: hs, label: g.label });
          if (!g.label) return;
          var d = document.createElement('div'); d.className = 'ds-opt'; d.textContent = g.label;
          addMark({ el: d, kind: 'hi', place: function () {
            var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
            hs.forEach(function (h) { var r = h.rect; x0 = Math.min(x0, r[0]); x1 = Math.max(x1, r[0] + r[2]); y0 = Math.min(y0, r[1]); y1 = Math.max(y1, r[1] + r[3]); });
            var heads = Object.keys(actors).some(function (id) { var a = actors[id]; return !a.hidden && !a.outside && hasLook(a) && a.x + 15 > x0 && a.x - 15 < x1 && a.y - a.head < y0 + 2 && a.y > y0 - 12; });
            var p = toCss((x0 + x1) / 2, Math.max(y0, vy)), below = g.below || p.y < 30 || heads;
            if (below) p = toCss((x0 + x1) / 2, y1);
            d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; d.classList.toggle('below', below);
            d.style.setProperty('--shift', sideShift(d, p.x) + 'px');
          } });
        });
        return api;
      },
      setView: function (v) { if (tween) { tween.cancel = true; var r = tween.res; tween = null; if (r) r(); } setView(v); return api; },
      tweenView: tweenView,
      view: function () { return { y: vy, h: vh, x: 0, w: W, scale: scale, dev: k, baseDev: baseDev(), dpr: dprNow(), ext: Math.round(extSeen) }; },
      // 地板往下延伸幾 CSS px（V03；鏡頭看到店的最下面時才畫）；回現在畫出來的
      floorExt: function (px) { px = Math.max(0, Math.round(+px || 0)); if (px !== extCss) { extCss = px; fit(); } return Math.round(extSeen); },
      camera: function (name) { var c = (L.cameras || {})[name]; if (c) api.setView({ y: c.y, h: c.h, dev: null }); return api; },
      // 看得到的排前面（矮螢幕鏡頭從牆頂裁掉一截時，先給畫面裡點得到的）；同一級照 layout 的順序
      hotspots: function () {
        syncFollow();
        var vis = function (h) { var r = h.rect, a = Math.max(0, Math.min(r[1] + r[3], vy + vh) - Math.max(r[1], vy)); return a >= r[3] ? 0 : a > 0 ? 1 : 2; };
        return hots.map(function (h, i) { return { h: h, i: i, v: vis(h) }; }).sort(function (a, b) { return a.v - b.v || a.i - b.i; })
          .map(function (x) {
            var h = x.h, o = { id: h.id, label: h.label, action: h.action, rect: h.rect.slice(), shape: h.shape.map(function (r) { return r.slice(); }), depth: h.depth, sub: !!h.sub, parent: h.parent || null, visible: x.v < 2 };
            if (h.dyn) { o.dyn = true; o.follow = h.follow || null; o.gone = !!h.gone; }   // 活店 addHot 加的（跟著人走；gone＝人不在、在門外或腳底 y<minY）
            return o;
          });
      },
      // SPEC-v4 §2.4.3：每個啟用的熱點一個一定點得到的點（CSS px，相對 #stage host）：形狀內、不在任何更前面的形狀裡、取那塊可見區域最裡面的一格。e2e 用它真點
      hotPoints: function () {
        syncHots();
        var out = [];
        hots.forEach(function (h) {
          if (!h.enabled) return;
          var c = regionCenter(visRegion(h)); if (!c) return;
          var q = hostCss(c.x + 0.5, c.y + 0.5); out.push({ id: h.id, x: q.x, y: q.y, art: [c.x, c.y] });
        });
        return out;
      },
      // 測試／工具用：命中清單（含遮擋物；live 物件，別改）、某一格的命中（美術格）、某熱點看得到的那一塊
      hotList: function () { syncHots(); return hitList; },
      // 活店（SPEC-H §5.1、§11.3）：執行期加／拿掉跟著人走的熱點。h＝{ id, follow, rel, action, label, pri, noSparkle, minY, noLabel }；同 id 再加＝換掉
      addHot: function (h) {
        if (!h || typeof h.id !== 'string' || !h.id) return api;
        dropDyn(h.id);
        if (hots.some(function (x) { return x.id === h.id; })) { console.warn('[shop] addHot: id 跟 layout 的熱點重複 ' + h.id); return api; }
        var h0 = Object.assign({}, h); if (h0.rel) h0.rel = h0.rel.slice(); h0._seq = dynSeq++;
        dynHots.push(h0);
        var c = makeDyn(h0); c.idx = hitList.length; hitList.push(c); hots.push(c);
        return api;
      },
      removeHot: function (id) { dropDyn(id); return api; },
      pick: function (x, y, o) { syncHots(); return hitPick(hitList, x, y, Object.assign({ r: slopR() }, o || {})); },
      hitAt: function (cx, cy) { var p = fromEvent({ clientX: cx, clientY: cy }); return hitTest(p.x, p.y) || null; },   // 畫面上這一點底下是哪個熱點（抽屜開著時點另一箱用：econ.js veil）
      hotRegion: function (hid) { syncHots(); var h = hotById(hid); return h ? visRegion(h) : null; },
      hotRect: function (hid) { syncFollow(); var h = hotById(hid); return h ? rectToScreen(h.rect) : null; },
      rectOf: function (r) { return rectToScreen(r, false); },
      tap: function (hid, o) { syncFollow(); var h = hotById(hid); if (!h || (!(o && o.force) && !enabled(h))) return false; tapHot(h); return true; },
      allow: function (fn) { allowFn = fn || null; return api; },
      strip: function (on) { if (stripOn !== !!on) { stripOn = !!on; layoutOverlay(); } return api; },
      sparkle: function (on) { sparkleOn = !!on; return api; },
      bump: bump,
      toCss: toCss, hostCss: hostCss, render: function () { lastBox = null; render(); }, fit: fit,
      setTime: function (t) { fixedT = t; state.t = t; render(); return api; },
      cacheInfo: function () { return cache ? { ms: Math.round(cache.ms), entries: cache.entries.length, mb: Math.round(cache.bytes / 1048576 * 10) / 10, k: k, revived: revived, paint: paintStat } : null; },
      // 測試用：同一刻的畫面，現在這張（只重畫有動的地方拼起來的）跟整張重畫比，差幾個像素（外站封面擋著讀不到＝-1）
      paintCheck: function () { try { render(); var A = vctx.getImageData(0, 0, bw, bh).data, x0 = bw, y0 = bh, x1 = -1, y1 = -1, n = 0; state.fullDraw = true; render(); state.fullDraw = false; var B = vctx.getImageData(0, 0, bw, bh).data; for (var i = 0; i < A.length; i += 4) if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2]) { n++; var x = (i / 4) % bw, y = Math.floor(i / 4 / bw); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { n: n, box: n ? [x0 / k, y0 / k + vy, x1 / k, y1 / k + vy].map(Math.round) : null }; } catch (e) { state.fullDraw = false; return { n: -1, err: String(e) }; } },
      revive: revive,
      freeze: function (on) { freeze(on !== false); return api; },
      get frozen() { return frozen; },
      destroy: function () {
        destroyed = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); clearTimeout(coverQ);
        document.removeEventListener('visibilitychange', onVis); if (window.removeEventListener) window.removeEventListener('pageshow', onShow);
        marks = []; dropCache(); dynC.forEach(function (d) { dropCv(d.cv); }); host.innerHTML = ''; host.classList.remove('ds-host', 'ds-bump');
      }
    };

    buildHots();
    var ro = null;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(function () { if ((host.clientWidth || 0) !== hostW) fit(); }); ro.observe(host); }
    // layout.actors：店裡本來就在的人（老闆；店裡閒逛的熟客）。back＝背對鏡頭、pose＝一直維持的姿勢（例 dig 翻箱）
    (L.actors || []).forEach(function (a) { api.put(a.id, a.at, a.sprite); var b = actor(a.id); if (a.flip) b.flip = true; if (a.back) b.back = true; if (a.pose) api.pose(a.id, a.pose); if (a.phase != null) b.phase = a.phase; });
    // 中文字型（Noto Sans TC）晚到：到了重烤一次（箱子的「台灣」、試聽牌）
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!destroyed && cache) { cache.k = -1; render(); } }); } catch (_) {}
    fit();
    raf = requestAnimationFrame(loop);
    return api;
  }

  // strict：走不到就丟錯（Node 測試設 DipShop.strict＝true；瀏覽器用 ?strict=1 開，SPEC-v4 §2.4.5）
  var EXPORTS = { mount: mount, defProp: defProp, hook: hook, HOOKS: HOOKS, PROPS: PROPS, Painter: Painter, DEFAULT_PAL: DEFAULT_PAL, GLYPH: GLYPH, HAND: HAND, EMOTE: EMOTE, HANDAT: HANDAT, armRows: armRows, bayer: bayer, seeded: seeded,
    defO: defO, hookO: hookO, O34: O34, OPainter: OPainter, faceDir: faceDir, FACE: FACE, FACE_AT: FACE_AT, arriveDir: arriveDir, navRoute: navRoute, navObstacles: navObstacles, navClear: navClear, navFallback: navFallback, segHitsRect: segHitsRect,
    segHitsPoly: segHitsPoly, inPoly: inPoly, rectPoly: rectPoly, rectsPoly: rectsPoly, inObs: inObs, segHitsObs: segHitsObs, drawnExtent: drawnExtent, propFoot: propFoot, pocketRect: pocketRect, footprints: footprints,
    buildHotList: buildHotList, hitPick: hitPick, hitTop: hitTop, hotRegion: hotRegion, regionCenter: regionCenter, regionOutline: regionOutline, followHot: followHot, propVisBox: propVisBox,
    strict: false, version: '4.0' };
  try { if (typeof location !== 'undefined' && /[?&]strict=1(&|$)/.test(location.search || '')) EXPORTS.strict = true; } catch (_) {}
  return EXPORTS;
});

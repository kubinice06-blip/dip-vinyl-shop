/* charedit.js — DipLabCharEdit：捏角色（原版 16×16 Q 版小人，零件見 chars.js）。依賴 chars.js（window.DipLabChars）。
 * 店主 2026-11-07：「人物維持原本的可愛q版風格 類似寶可夢黃版的人 但細節更多」「可自訂的人物造型也可以多增加更豐富」
 *
 *   var ed = DipLabCharEdit.open(container, { name: '你', spec: save.player.avatar }, {
 *     onSave: function (r) { save.player.name = r.name; save.player.avatar = r.spec; },  // r = { name, spec }（純 JSON；spec 是 DipLabChars 的 v2 spec）
 *     onCancel: function () {},     // 沒給就不顯示 ✕
 *     onChange: function (r) {},    // 選填：每改一次
 *     tab: 'hair', title: '捏一個你' // 選填
 *     scene: 'glass', skip: '先隨便' // 選填（開頭旁白那次，店主 11-10）：舞台換成玻璃門上的倒影（門外下雨、門裡暖光）；✕ 換成寫字的略過鈕（按了也是 onCancel）
 *   });
 *   按「完成」→ onSave(r) 後自己關掉（onSave 回傳 false 就不關）；✕ 或 Esc → onCancel() 後關掉（onCancel 回傳 false 也不關）。
 *   ed.get() → { name, spec } ／ ed.set({ name?, spec? }) ／ ed.tab('top') ／ ed.close() ／ ed.el
 *   spec 也可以給舊的 dip-character 捏角色 {head,hair,shirt,pants,skin}（會換成一模一樣的 v2 spec）。
 *
 *   container：給一個有高度的元素（例如整個面板），畫面塞滿它、頁面不捲；只有選項格在裡面捲。
 *              沒有高度（或給 document.body）就自己開一層全螢幕白底。
 *
 * 版面（390×664、375×548、360×640 都不捲頁面）
 *   上：店裡一角（P2 斜俯視的木地板、牆、唱片箱）＋你站在中間，放大到 1 小人格＝3 美術格×3；會呼吸。點人換動作（站著→走路（側面）→丟唱片→歡呼→翻箱→轉一圈→被打中）。
 *       舞台的店景：有 DipLabStage.paintSlice／DipShop.paintSlice(ctx, { x, y, w, h, unit }) 就用店裡真的；沒有就畫同一套木色的一角。
 *       頭上是名牌（黑底白字，跟店裡的「你」一樣），點了就能改名。
 *   中：8 個分頁（造型、臉、頭髮、帽子、眼鏡、上衣、下身、配件）；給了 closet 再多一頁「衣櫃」（打贏拿到的、自己畫的 T 恤、封面印衣服，見 closet.js）。
 *   closet（選填）：{ got:{ 對手id:1 }, arts:[...], covers:[{ id,t,a,src }], who(id)→名字, onArts(arts) }；沒給＝開頭那次，還沒拿到的東西整件不出現。
 *   下：選項格（每格＝你自己穿上那一款，只截那個部位）＋色票；最底「隨機」「完成」。
 * 只掛 window.DipLabCharEdit；樣式在 charedit.css（前綴 ce-）。舊的 mount(host, { spec, onDone, onCancel, onChange }) 仍可用。
 */
(function (root, factory) {
  function getCH() {
    if (root && root.DipLabChars) return root.DipLabChars;
    if (typeof require === 'function') { try { return require('./chars.js'); } catch (e) { return null; } }
    return null;
  }
  var api = factory(root, getCH);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DipLabCharEdit = api;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this), function (W, getCH) {
  'use strict';

  // ===================================================================== 純邏輯（Node 測得到）
  var NAME_MAX = 8, NAME_DEFAULT = '你';
  function clone(s) { return JSON.parse(JSON.stringify(s || {})); }
  function norm(s) { var CH = getCH(); return CH ? CH.normalize(s) : clone(s); }
  function charsOf(s) { return Array.from ? Array.from(String(s)) : String(s).split(''); }
  function clampName(s) { s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ''); return charsOf(s).slice(0, NAME_MAX).join(''); }
  function finalName(s) { var n = clampName(String(s == null ? '' : s).replace(/\s+/g, ' ').trim()).trim(); return n || NAME_DEFAULT; }

  function second(kind, id) { var CH = getCH(); return !!(CH && CH.SECOND[kind] && CH.SECOND[kind][id]); }
  // 分頁：每頁幾段（kind：parts＝款式縮圖、color＝色票）。crop＝縮圖截哪一塊；when＝什麼時候才出現
  var TABS = [
    { id: 'fit', label: '造型', groups: [
      { key: 'fit', label: '從一種開始，再慢慢改', kind: 'fit', crop: 'full' }] },
    { id: 'face', label: '臉', groups: [
      { key: 'skin', label: '膚色', kind: 'color', list: 'skin' },
      { key: 'eyes', label: '眼睛', kind: 'parts', list: 'eyes', crop: 'eyes' },
      { key: 'eyeColor', label: '眼睛顏色', kind: 'color', list: 'eyeColor', when: function (s) { return !/^(star|love|line|shut|smile|cross)$/.test(s.eyes || ''); } },
      { key: 'mouth', label: '嘴巴', kind: 'parts', list: 'mouth', crop: 'eyes' },
      { key: 'brow', label: '眉毛', kind: 'parts', list: 'brow', crop: 'eyes' },
      { key: 'marks', label: '臉上（可以選好幾個）', kind: 'multi', list: 'marks', crop: 'eyes' },
      { key: 'facial', label: '鬍子', kind: 'parts', list: 'facial', crop: 'face' },
      { key: 'facialColor', label: '鬍子顏色', kind: 'color', list: 'hairColor', auto: '跟髮色', when: function (s) { return s.facial !== 'none'; } }] },
    { id: 'hair', label: '頭髮', groups: [
      { key: 'hair', label: '髮型', kind: 'parts', list: 'hair', crop: 'head' },
      { key: 'hairColor', label: '髮色', kind: 'color', list: 'hairColor' },
      { key: 'dye', label: '挑染', kind: 'parts', list: 'dye', crop: 'head', when: function (s) { return s.hair !== 'bald'; } },
      { key: 'dyeColor', label: '挑染顏色', kind: 'color', list: 'hairColor', when: function (s) { return !!s.dye && s.hair !== 'bald'; } }] },
    { id: 'hat', label: '帽子', groups: [
      { key: 'hat', label: '帽子', kind: 'parts', list: 'hat', crop: 'head' },
      { key: 'hatColor', label: '顏色', kind: 'color', list: 'color', auto: '原色', when: function (s) { return s.hat !== 'none'; } },
      { key: 'hat2Color', label: '第二色', kind: 'color', list: 'color', auto: '原色', when: function (s) { return second('hat', s.hat); } }] },
    { id: 'glasses', label: '眼鏡', groups: [
      { key: 'glasses', label: '眼鏡', kind: 'parts', list: 'glasses', crop: 'face' },
      { key: 'glassesColor', label: '鏡框', kind: 'color', list: 'glassesColor', auto: '原色', when: function (s) { return s.glasses !== 'none'; } }] },
    { id: 'top', label: '上衣', groups: [
      { key: 'top', label: '上衣', kind: 'parts', list: 'top', crop: 'torso' },
      { key: 'topColor', label: '顏色', kind: 'color', list: 'color' },
      { key: 'top2Color', label: '第二色', kind: 'color', list: 'color', auto: '原色', when: function (s) { return second('top', s.top); } },
      { key: 'pat', label: '花紋和圖案', kind: 'parts', list: 'pat', crop: 'torso' },
      { key: 'patColor', label: '圖案顏色', kind: 'color', list: 'color', when: function (s) { return !!s.pat; } }] },
    { id: 'bottom', label: '下身', groups: [
      { key: 'bottom', label: '褲子／裙子', kind: 'parts', list: 'bottom', crop: 'legs' },
      { key: 'bottomColor', label: '顏色', kind: 'color', list: 'color' },
      { key: 'shoes', label: '鞋子', kind: 'parts', list: 'shoes', crop: 'feet' },
      { key: 'shoesColor', label: '鞋子顏色', kind: 'color', list: 'shoesColor' },
      { key: 'bpat', label: '褲子花紋', kind: 'parts', list: 'bpat', crop: 'legs' },
      { key: 'bpatColor', label: '花紋顏色', kind: 'color', list: 'color', when: function (s) { return !!s.bpat; } }] },
    { id: 'acc', label: '配件', groups: [
      { key: 'bag', label: '包包', kind: 'parts', list: 'bag', crop: 'bag' },
      { key: 'bagColor', label: '包包顏色', kind: 'color', list: 'color', auto: '原色', when: function (s) { return s.bag !== 'none'; } },
      { key: 'neck', label: '脖子', kind: 'parts', list: 'neck', crop: 'torso' },
      { key: 'neckColor', label: '顏色', kind: 'color', list: 'color', auto: '原色', when: function (s) { return s.neck !== 'none'; } },
      { key: 'ear', label: '耳朵', kind: 'parts', list: 'ear', crop: 'head' },
      { key: 'earColor', label: '顏色', kind: 'color', list: 'color', auto: '原色', when: function (s) { return !!s.ear; } },
      { key: 'hold', label: '手上拿的', kind: 'parts', list: 'hold', crop: 'bag' },
      { key: 'wrist', label: '手腕', kind: 'parts', list: 'wrist', crop: 'bag' },
      { key: 'wristColor', label: '顏色', kind: 'color', list: 'color', auto: '原色', when: function (s) { return !!s.wrist; } }] }
  ];
  // 八種音樂人造型（店主 2026-12-27 第 5 項）：點一下整個人換，膚色留著；再點同一種＝換另一套配色
  var FITS = [
    { id: 'punk', label: '龐克', s: { hair: 'liberty', hairColor: 'm', top: 'leather', topColor: 'k', bottom: 'kilt', bottomColor: 'r', shoes: 'boots', shoesColor: 'k', eyes: 'mad', neck: 'choker', wrist: 'spike', ear: 'stud' }, alt: [{ hairColor: 'n', bottomColor: 'navy' }, { hair: 'mohawk', hairColor: 'y', bottom: 'jeans', bottomColor: 'char', shoesColor: 'r' }] },
    { id: 'jazz', label: '爵士樂手', s: { hair: 'buzz', hairColor: 'k', hat: 'fedora', hatColor: 'char', top: 'suit', topColor: 'navy', bottom: 'pants', bottomColor: 'navy', shoesColor: 'k', eyes: 'shut', hold: 'horn' }, alt: [{ hatColor: 'cream', topColor: 'cream', bottomColor: 'cream', shoesColor: 'u' }, { hat: 'bowler', hatColor: 'k', topColor: 'wine', bottomColor: 'k', glasses: 'round', neck: 'bowtie' }] },
    { id: 'hip', label: '嘻哈', s: { hair: 'cornrow', hairColor: 'k', hat: 'capback', hatColor: 'n', top: 'hoodie', topColor: 'forest', bottom: 'baggy', bottomColor: 'khaki', shoes: 'high', shoesColor: 'w', eyes: 'half', neck: 'chain' }, alt: [{ hatColor: 'r', topColor: 'char', bottomColor: 'denim', shoesColor: 'r' }, { hat: 'bucket', hatColor: 'y', top: 'puffer', topColor: 'y', bottomColor: 'k', hold: 'mic' }] },
    { id: 'disco', label: '迪斯可', s: { hair: 'afro', hairColor: 'choco', glasses: 'star', top: 'sequin', topColor: 'lavender', bottom: 'bell', bottomColor: 'w', shoes: 'platform', shoesColor: 'p', marks: 'blush' }, alt: [{ glasses: 'heart', topColor: 'mustard', bottomColor: 'brick', shoesColor: 'w' }, { topColor: 'c', bottomColor: 'navy', shoesColor: 'w', glasses: 'aviator' }] },
    { id: 'metal', label: '金屬', s: { hair: 'long', hairColor: 'choco', facial: 'goatee', top: 'tee', topColor: 'k', pat: 'bolt', patColor: 'r', bottom: 'leatherp', bottomColor: 'char', shoes: 'boots', shoesColor: 'k', eyes: 'mad', wrist: 'spike' }, alt: [{ hairColor: 'plat', pat: 'skull', patColor: 'w' }, { hairColor: 'k', pat: 'flame', patColor: 'o', facial: 'none', top: 'tank', marks: 'bolt' }] },
    { id: 'city', label: '城市流行', s: { hair: 'wavy', hairColor: 'u', glasses: 'sunglasses', glassesColor: 'c', top: 'pads', topColor: 'pink', bottom: 'skirt', bottomColor: 'sky', shoes: 'mary', shoesColor: 'w', ear: 'hoop' }, alt: [{ topColor: 'mint', bottomColor: 'w', glassesColor: 'm' }, { hair: 'sidepart', hairColor: 'choco', topColor: 'w', bottom: 'pants', bottomColor: 'sky', ear: 'none', mouth: 'smile' }] },
    { id: 'folk', label: '民謠', s: { hair: 'curtain', hairColor: 'auburn', facial: 'beard', top: 'flannel', topColor: 'moss', bottom: 'jeans', bottomColor: 'denim', shoes: 'boots', shoesColor: 'u', eyes: 'smile', bag: 'guitar' }, alt: [{ topColor: 'brick', bottomColor: 'u' }, { hair: 'longpart', facial: 'none', hat: 'flower', top: 'cardigan', topColor: 'khaki', bottom: 'longskirt', bottomColor: 'forest' }] },
    { id: 'elec', label: '電子', s: { hair: 'sidepart', hairColor: 'c', glasses: 'shield', top: 'tee', topColor: 'k', pat: 'eq', patColor: 'n', bottom: 'slim', bottomColor: 'k', shoes: 'sneak', shoesColor: 'w' }, alt: [{ hairColor: 'm', patColor: 'm' }, { hair: 'space', hairColor: 'lilac', glasses: 'none', hat: 'bigphones', hatColor: 'w', topColor: 'w', patColor: 'p', eyes: 'shine' }] }
  ];
  function fitSpec(F, skin, n) { var k = (n | 0) % ((F.alt || []).length + 1); return norm(Object.assign({ v: 2, skin: skin || 's' }, F.s, k ? F.alt[k - 1] : null)); }
  var OLD_TAB = { skin: 'face', facial: 'face', hairColor: 'hair', topColor: 'top', shoes: 'bottom', body: 'face' };
  function tabOf(id) { id = OLD_TAB[id] || id; for (var i = 0; i < TABS.length; i++) if (TABS[i].id === id) return TABS[i]; return null; }
  function visibleGroups(spec, tabId) { var T = tabOf(tabId) || TABS[0], s = norm(spec); return T.groups.filter(function (g) { return !g.when || g.when(s); }); }
  function listOf(g) { var CH = getCH(); return (CH && CH.parts[g.list]) || []; }
  function labelOf(list, id) { var CH = getCH(), L = (CH && CH.parts[list]) || []; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i].label; return ''; }
  // 改一個欄位。換款式時，那一款的顏色若沒被玩家親手選過（keep），就回到「原色」（auto＝那一款的招牌色）
  var COLOR_OF = { hat: ['hatColor', 'hat2Color'], top: ['top2Color'], neck: ['neckColor'], bag: ['bagColor', 'bag2Color'], glasses: ['glassesColor'], ear: ['earColor'], wrist: ['wristColor'] };
  function printable(s) { var CH = getCH(); return !!(CH && CH.PRINT && CH.PRINT[s.top]); }
  function motif(id) { var CH = getCH(); return !!(CH && CH.MOTIF && CH.MOTIF[id]); }
  function apply(spec, key, value, keep) {
    var s = clone(norm(spec)); keep = keep || {};
    s[key] = value;
    (COLOR_OF[key] || []).forEach(function (k) { if (!keep[k]) s[k] = 'auto'; });
    // 胸前只有一塊地方：選了圖案就把畫的／封面收起來，反過來也是；換成印不上去的衣服，圖案不留（免得改回來才冒出來）
    if (key === 'pat' && motif(value)) delete s.art;
    if (key === 'art' && value && motif(s.pat)) delete s.pat;
    if (key === 'art' && value && !printable(s)) s.top = 'tee';
    if (key === 'pat' && value && value !== 'none' && s.patColor == null && (s.topColor === 'w' || s.topColor === 'cream')) s.patColor = 'k';   // 白衣服配預設的白圖案會看不到
    return norm(s);
  }
  // 讀進來的存檔：已經不是「原色」的顏色＝玩家以前親手選的，換款式時照樣留著
  function keepOf(spec) { var s = norm(spec), k = {}; Object.keys(COLOR_OF).forEach(function (p) { COLOR_OF[p].forEach(function (c) { if (s[c] && s[c] !== 'auto') k[c] = true; }); }); return k; }
  function shuffle(seed, got) { var CH = getCH(); return CH ? CH.random(seed == null ? Date.now() + ':' + Math.random() : seed, { got: got || {} }) : {}; }
  // 一句話描述（無障礙）：黑色西裝頭・藍色 T 恤・黑色長褲
  function summary(spec) {
    var s = norm(spec), out = [];
    out.push(s.hair === 'bald' ? '光頭' : labelOf('hairColor', s.hairColor) + '色' + labelOf('hair', s.hair));
    if (s.hat !== 'none') out.push(labelOf('hat', s.hat));
    if (s.glasses !== 'none') out.push(labelOf('glasses', s.glasses));
    if (s.facial !== 'none') out.push(labelOf('facial', s.facial));
    out.push((labelOf('color', s.topColor) ? labelOf('color', s.topColor) + '色' : '') + labelOf('top', s.top));
    out.push((labelOf('color', s.bottomColor) ? labelOf('color', s.bottomColor) + '色' : '') + labelOf('bottom', s.bottom));
    if (s.neck !== 'none') out.push(labelOf('neck', s.neck));
    if (s.bag !== 'none') out.push(labelOf('bag', s.bag));
    ['eyes', 'mouth', 'ear', 'hold', 'wrist'].forEach(function (k) { if (s[k]) out.push(labelOf(k, s[k])); });
    if (s.art) out.push(s.art.charAt(0) === 'c' ? '衣服上印著封面' : '衣服上是自己畫的');
    return out.join('・');
  }
  function result(name, spec) { return { name: finalName(name), spec: clone(norm(spec)) }; }

  var LOGIC = { FITS: FITS, fitSpec: fitSpec, motif: motif, printable: printable, apply: apply, shuffle: shuffle, summary: summary, labelOf: labelOf, clampName: clampName, finalName: finalName,
    visibleGroups: visibleGroups, tabOf: tabOf, result: result, TABS: TABS, NAME_MAX: NAME_MAX, NAME_DEFAULT: NAME_DEFAULT };

  // ===================================================================== 店裡一角（P2 斜俯視的同一套木色；美術格）
  function hash(a, b, c) { var h = (a | 0) * 374761393 + (b | 0) * 668265263 + (c | 0) * 362437 + 1013904223; h = Math.imul(h ^ (h >>> 13), 1274126177); h = h ^ (h >>> 16); return (h >>> 0) / 4294967296; }
  function hx(c) { c = c.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function shade(c, f) { var a = hx(c), o = f >= 0 ? a.map(function (v) { return v + (255 - v) * f; }) : a.map(function (v) { return v * (1 + f); }); return '#' + o.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  var PC = { wall: '#e4dccb', wallL: '#efe9dc', wallD: '#cfc5b0', wallDD: '#b9ae97', walnut: '#76492b', walnutL: '#93603b', walnutD: '#55331c',
    pine: '#d4a265', pineL: '#e8bf84', pineD: '#b5844a', pineDD: '#8d6233', pineX: '#6e4a26', interior: '#2e1e12', O: '#1d1712',
    sleeves: ['#efe8d6', '#ebe2cc', '#f1e4ad', '#e6cd7c', '#dcd6c6', '#c3bca9', '#2c2725', '#e9ddbd', '#d8b56c', '#f2ecdf'],
    covers: [['#1d1b1a', '#f2cf3e'], ['#d9473a', '#f6f3ea'], ['#2f4f80', '#e98a3c'], ['#f1ece1', '#1d1b1a'], ['#3c7b5c', '#f2cf3e'], ['#e7c64f', '#7a3b6b'], ['#5ba6c3', '#f6f3ea'], ['#7a3b6b', '#e7c64f']] };
  // 畫一張 wArt×hArt 的小店景（地板線 floorY；人站在 standX, standY）。回傳 canvas（1 美術格＝1 px）
  function paintCorner(wArt, hArt) {
    var cv = document.createElement('canvas'); cv.width = wArt; cv.height = hArt;
    var g = cv.getContext('2d');
    function r(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
    var base = Math.round(hArt * 0.36);   // 牆腳
    // 牆
    r(0, 0, wArt, base, PC.wall);
    for (var y = 0; y < base; y++) for (var x = 0; x < wArt; x++) { var q = hash(x, y, 5); if (q < 0.035) r(x, y, 1, 1, PC.wallD); else if (q > 0.975) r(x, y, 1, 1, PC.wallL); }
    r(0, 0, wArt, 1, PC.wallDD); r(0, 1, wArt, 2, PC.wallD);
    // 牆上的唱片架（封面朝外）
    var ly = Math.max(6, base - 26), n = Math.floor((wArt - 8) / 15);
    for (var i = 0; i < n; i++) {
      var sx = 6 + i * 15, cc = PC.covers[i % PC.covers.length];
      r(sx - 1, ly - 1, 14, 14, PC.O); r(sx, ly, 12, 12, cc[0]);
      if (i % 3 === 0) { r(sx + 3, ly + 3, 6, 6, cc[1]); r(sx + 5, ly + 5, 2, 2, cc[0]); }
      else if (i % 3 === 1) { r(sx, ly + 7, 12, 2, cc[1]); r(sx + 2, ly + 2, 3, 3, cc[1]); }
      else { for (var k = 0; k < 4; k++) r(sx + k * 3, ly + k * 3, 3, 3, cc[1]); }
    }
    r(3, ly + 12, wArt - 6, 2, PC.walnutL); r(3, ly + 14, wArt - 6, 1, PC.walnutD);
    // 牆腳板
    r(0, base - 3, wArt, 3, PC.walnut); r(0, base - 3, wArt, 1, PC.walnutL);
    // 木地板（P2 同一套：6 格寬的板子、長短不一、木紋）
    var cols = ['#8e5a35', '#865330', '#93613b', '#7e4e2c', '#9a673e', '#8a5733', '#83512e', '#965f37'];
    for (var bx = 0, bi = 0; bx < wArt; bx += 6, bi++) {
      var yy = base - Math.floor(hash(bi, 1, 1) * 45), j = 0;
      while (yy < hArt) {
        var len = 30 + Math.floor(hash(bi, j, 7) * 46), c = cols[Math.floor(hash(bi, j, 3) * cols.length)];
        var ys = Math.max(yy, base), ye = Math.min(yy + len, hArt);
        if (ye > ys) {
          r(bx, ys, 6, ye - ys, c); r(bx + 1, ys, 1, ye - ys, shade(c, 0.08));
          for (var gg = 0; gg < 2 + Math.floor((ye - ys) / 10); gg++) { var gx = bx + 2 + Math.floor(hash(bi, j * 13 + gg, 17) * 4), gy = ys + Math.floor(hash(bi, j * 13 + gg, 19) * Math.max(1, ye - ys - 2)); r(gx, gy, 1, Math.min(2 + Math.floor(hash(bi, j * 13 + gg, 23) * 9), ye - gy), shade(c, hash(bi, j * 13 + gg, 29) < 0.6 ? -0.14 : 0.1)); }
          if (yy + len < hArt) r(bx, yy + len - 1, 6, 1, '#4b2d18');
        }
        yy += len; j++;
      }
      r(bx, base, 1, hArt - base, '#4f301b');
    }
    g.globalAlpha = 0.4; r(0, base, wArt, 2, '#1b0e05'); g.globalAlpha = 1;
    // 右邊一張唱片箱桌（只露出一半）：前板＋箱裡的唱片上緣＋最前面那張封面
    var tw = 44, tx = wArt - 30, fy = hArt - 6, th = 15, d = 18, lip = fy - th, back = fy - d - th;
    g.globalAlpha = 0.42; r(tx - 1, fy - 1, tw + 3, 3, '#1b0e05'); g.globalAlpha = 1;
    r(tx, back, tw, d, PC.interior); r(tx, back, 2, d, PC.pine); r(tx, back, 1, d, PC.pineL);
    for (var y2 = back + 1; y2 < lip - 6; y2++) { var sc = PC.sleeves[Math.floor(hash(tx, y2, 12) * PC.sleeves.length)]; r(tx + 2, y2 - 7, 12, 1, sc); r(tx + 15, y2 - 6, 12, 1, PC.sleeves[Math.floor(hash(tx + 1, y2, 12) * PC.sleeves.length)]); r(tx + 28, y2 - 8, 12, 1, PC.sleeves[Math.floor(hash(tx + 2, y2, 12) * PC.sleeves.length)]); }
    [[tx + 2, PC.covers[2]], [tx + 15, PC.covers[5]], [tx + 28, PC.covers[0]]].forEach(function (p, ii) { var fx = p[0], fb = lip - 10 + (ii % 2); r(fx - 1, fb - 1, 14, 13, PC.O); r(fx, fb, 12, 11, p[1][0]); r(fx + 2, fb + 3, 8, 3, p[1][1]); });
    r(tx, lip, tw, th, PC.pine); r(tx, lip, tw, 2, PC.pineL); r(tx, lip + 2, tw, 1, PC.pineD);
    for (var py = lip + 8; py < fy - 4; py += 6) r(tx + 1, py, tw - 2, 1, shade(PC.pine, -0.1));
    r(tx, lip, 1, th, PC.pineL); r(tx + 2, fy - 3, tw - 4, 3, PC.pineDD); r(tx, fy - 1, tw, 1, PC.pineX);
    // 左邊一盆小植物（P2 窗邊那種）
    var px = 8, pyb = hArt - 10;
    r(px, pyb - 9, 10, 9, '#b4643c'); r(px, pyb - 9, 10, 2, '#cf7b4f'); r(px + 1, pyb - 1, 8, 1, '#8a4a2a');
    [[3, -16, 6], [8, -20, 5], [12, -15, 5], [5, -22, 4], [1, -13, 4]].forEach(function (l) { r(px + l[0] - 1, pyb + l[1] - 1, l[2] + 2, 6, PC.O); r(px + l[0], pyb + l[1], l[2], 4, '#3f8a4a'); r(px + l[0], pyb + l[1], l[2], 1, '#6cb36a'); });
    // 暖色燈光（中間亮、四角暗；量化成幾階，跟 P2 一樣的像素光）
    var id = g.getImageData(0, 0, wArt, hArt), D = id.data, cx0 = wArt * 0.45, cy0 = hArt * 0.55, R = Math.max(wArt, hArt) * 0.75;
    for (var y3 = 0; y3 < hArt; y3++) for (var x3 = 0; x3 < wArt; x3++) {
      var dd = Math.min(1, Math.hypot((x3 - cx0) / R, (y3 - cy0) / R)), f = 1 - Math.round(dd * dd * 0.42 * 6) / 6 * 0.6, ii2 = (y3 * wArt + x3) * 4;
      D[ii2] = Math.min(255, D[ii2] * f * 1.02); D[ii2 + 1] = D[ii2 + 1] * f * 0.98; D[ii2 + 2] = D[ii2 + 2] * f * 0.92;
    }
    g.putImageData(id, 0, 0);
    return { cv: cv, floorY: base, standX: Math.round(wArt * 0.42), standY: hArt - 8 };
  }
  // 7 吋小唱片（拿在手上）
  function disc(g, cx, cy, u, col) {
    var px = [[-1, -2], [0, -2], [1, -2], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-2, 0], [-1, 0], [1, 0], [2, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [-1, 2], [0, 2], [1, 2]];
    g.fillStyle = PC.O; [[-1, -3], [0, -3], [1, -3], [-2, -2], [2, -2], [-3, -1], [3, -1], [-3, 0], [3, 0], [-3, 1], [3, 1], [-2, 2], [2, 2], [-1, 3], [0, 3], [1, 3]].forEach(function (p) { g.fillRect(cx + p[0] * u, cy + p[1] * u, u, u); });
    g.fillStyle = '#222'; px.forEach(function (p) { g.fillRect(cx + p[0] * u, cy + p[1] * u, u, u); });
    g.fillStyle = col || '#c11628'; g.fillRect(cx, cy, u, u);
    g.fillStyle = '#5a5a5a'; g.fillRect(cx - u, cy - 2 * u, u, u);
  }

  // ===================================================================== 玻璃門上的倒影（開頭旁白那次；店主 11-10「玻璃門晃了晃，映出推門的人。」）
  // 底：隔著玻璃看進店裡（暗、暖，牆上唱片架和燈都糊糊的）＋你背後巷子的霓虹倒影；front：門框、銅把手、門鈴、玻璃反光（畫在倒影上面）
  function paintGlass(wArt, hArt) {
    var cv = document.createElement('canvas'); cv.width = wArt; cv.height = hArt;
    var g = cv.getContext('2d');
    function r(x, y, w, h, c, a) { g.globalAlpha = a == null ? 1 : a; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
    var wall = Math.round(hArt * 0.58);
    r(0, 0, wArt, hArt, '#1c130d');
    r(0, 0, wArt, wall, '#2f2016');
    // 店裡牆上的唱片架（糊成色塊）
    for (var row = 0; row < 2; row++) {
      var y0 = Math.round(hArt * 0.12) + row * 17;
      for (var i = 0; i * 13 + 8 < wArt; i++) { var cc = PC.covers[(i + row * 3) % PC.covers.length]; r(6 + i * 13, y0, 11, 11, cc[0], 0.26); r(8 + i * 13, y0 + 4, 7, 3, cc[1], 0.18); }
      r(0, y0 + 12, wArt, 2, '#4a3020', 0.8);
    }
    // 長桌和木箱的剪影
    r(Math.round(wArt * 0.1), wall + 4, Math.round(wArt * 0.34), 12, '#3a2618'); r(Math.round(wArt * 0.62), wall + 8, Math.round(wArt * 0.3), 10, '#3a2618');
    r(0, wall, wArt, 1, '#120c08', 0.8);
    // 暖燈（量化的圓光）
    var id = g.getImageData(0, 0, wArt, hArt), D = id.data, lx = wArt * 0.72, ly = hArt * 0.2, R = Math.max(wArt, hArt) * 0.55;
    for (var y = 0; y < hArt; y++) for (var x = 0; x < wArt; x++) {
      var d = Math.min(1, Math.hypot((x - lx) / R, (y - ly) / (R * 0.8))), f = Math.round((1 - d) * (1 - d) * 5) / 5, k = (y * wArt + x) * 4;
      D[k] = Math.min(255, D[k] + 120 * f); D[k + 1] = Math.min(255, D[k + 1] + 70 * f); D[k + 2] = Math.min(255, D[k + 2] + 22 * f);
    }
    g.putImageData(id, 0, 0);
    // 你背後的巷子（倒影）：兩塊霓虹、遠處的路燈
    r(Math.round(wArt * 0.08), Math.round(hArt * 0.08), 14, 5, '#e0405a', 0.22); r(Math.round(wArt * 0.08) + 2, Math.round(hArt * 0.08) + 6, 10, 2, '#e0405a', 0.14);
    r(Math.round(wArt * 0.82), Math.round(hArt * 0.5), 4, 12, '#3fc6c0', 0.18);
    // 玻璃：整片偏冷、上面一點霧
    r(0, 0, wArt, hArt, '#5f86ad', 0.2);
    for (var y2 = 0; y2 < hArt; y2 += 2) for (var x2 = (y2 >> 1) % 2; x2 < wArt; x2 += 2) if (hash(x2, y2, 41) < 0.06) r(x2, y2, 1, 1, '#c8d8ea', 0.18);
    // 玻璃上的水珠（不動的）
    for (var j = 0; j < Math.round(wArt * hArt / 280); j++) { var bx = Math.floor(hash(j, 3, 51) * wArt), by = Math.floor(hash(j, 7, 52) * hArt); r(bx, by, 1, 1, '#dbe7f5', 0.32 + hash(j, 9, 53) * 0.3); if (hash(j, 1, 54) < 0.3) r(bx, by + 1, 1, 1, '#0e1520', 0.3); }
    // front：門框（深色木）＋銅把手＋門鈴＋兩道斜斜的反光
    var fr = document.createElement('canvas'); fr.width = wArt; fr.height = hArt;
    var q = fr.getContext('2d');
    function f2(x, y, w, h, c, a) { q.globalAlpha = a == null ? 1 : a; q.fillStyle = c; q.fillRect(x, y, w, h); q.globalAlpha = 1; }
    q.save(); q.beginPath(); q.moveTo(wArt * 0.18, 0); q.lineTo(wArt * 0.3, 0); q.lineTo(wArt * 0.1, hArt); q.lineTo(-wArt * 0.02, hArt); q.closePath(); q.globalAlpha = 0.07; q.fillStyle = '#ffffff'; q.fill();
    q.beginPath(); q.moveTo(wArt * 0.36, 0); q.lineTo(wArt * 0.4, 0); q.lineTo(wArt * 0.2, hArt); q.lineTo(wArt * 0.16, hArt); q.closePath(); q.globalAlpha = 0.05; q.fill(); q.restore();
    var st = Math.max(4, Math.round(wArt * 0.035));
    f2(0, 0, st, hArt, PC.walnut); f2(st - 1, 0, 1, hArt, PC.walnutD); f2(1, 0, 1, hArt, PC.walnutL);
    f2(wArt - st, 0, st, hArt, PC.walnut); f2(wArt - st, 0, 1, hArt, PC.walnutD); f2(wArt - 2, 0, 1, hArt, PC.walnutL);
    f2(0, 0, wArt, st, PC.walnut); f2(0, st - 1, wArt, 1, PC.walnutD); f2(0, 1, wArt, 1, PC.walnutL);
    var hx0 = wArt - st - 5, hy0 = Math.round(hArt * 0.42);
    f2(hx0 - 1, hy0 - 1, 4, 20, PC.O); f2(hx0, hy0, 2, 18, '#c9a24a'); f2(hx0, hy0, 1, 18, '#efd27a'); f2(hx0 + 2, hy0 + 2, 3, 2, '#8a6a2a'); f2(hx0 + 2, hy0 + 14, 3, 2, '#8a6a2a');
    var bx0 = Math.round(wArt * 0.62); f2(bx0 + 2, st, 1, 4, '#8a6a2a'); f2(bx0, st + 4, 5, 1, PC.O); f2(bx0 - 1, st + 5, 7, 4, PC.O); f2(bx0, st + 5, 5, 3, '#d9b04e'); f2(bx0, st + 5, 2, 2, '#f3dc8a'); f2(bx0 + 2, st + 9, 1, 1, '#8a6a2a');
    return { cv: cv, front: fr, glass: true, standX: Math.round(wArt * 0.5), standY: hArt - 8 };
  }
  // 雨：順著玻璃往下滑的水痕（美術格；t＝毫秒；reduce motion 就停在一格）
  function rainOnGlass(g, wArt, hArt, U, t) {
    var n = Math.max(8, Math.round(wArt / 7));
    for (var i = 0; i < n; i++) {
      var x = 3 + Math.floor(hash(i, 1, 71) * (wArt - 6)), sp = 7 + hash(i, 2, 72) * 16, len = 2 + Math.floor(hash(i, 3, 73) * 5), ph = hash(i, 4, 74);
      var y = ((t / 1000 * sp + ph * (hArt + len)) % (hArt + len)) - len;
      g.globalAlpha = 0.34; g.fillStyle = '#cfdced'; g.fillRect(x * U, Math.round(y) * U, U, len * U);
      g.globalAlpha = 0.7; g.fillStyle = '#eef4fb'; g.fillRect(x * U, Math.round(y + len) * U, U, U);
    }
    g.globalAlpha = 1;
  }

  // ===================================================================== 畫面
  var EL = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var ICON_X = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
  var ICON_DICE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="4" y="4" width="2.5" height="2.5" fill="currentColor"/><rect x="9.5" y="9.5" width="2.5" height="2.5" fill="currentColor"/><rect x="6.75" y="6.75" width="2.5" height="2.5" fill="currentColor"/></svg>';
  var CROPS = {   // 縮圖截哪一塊（小人格，原版 16×16 的欄列）
    head: { c0: 0, c1: 16, r0: -2.5, r1: 8 }, face: { c0: 2, c1: 14, r0: 1, r1: 8 }, torso: { c0: 0, c1: 16, r0: 5, r1: 13 },
    eyes: { c0: 3, c1: 13, r0: 2, r1: 8 }, feet: { c0: 3, c1: 13, r0: 11.4, r1: 15.4 },
    legs: { c0: 1, c1: 15, r0: 9, r1: 15.4 }, full: { c0: -1, c1: 17, r0: -1, r1: 15.4 }, bag: { c0: -1, c1: 17, r0: 5, r1: 14 }
  };
  var ACTIONS = [['idle', '站著'], ['walk', '走路'], ['throw', '丟唱片'], ['cheer', '歡呼'], ['dig', '翻箱'], ['turn', '轉一圈'], ['hurt', '被打中']];
  // 轉一圈（v5 第五項第二步）：正 → 側（朝右）→ 背 → 另一側（朝左＝鏡像）→ 正，一圈 2.25 秒、轉完在正面多停一下再轉；站姿呼吸
  //   chars.js 沒有側面（DIRS 沒有 'side'）時只轉正、背兩面
  var TURN = [['front', false, 900], ['side', false, 450], ['back', false, 450], ['side', true, 450]];
  function turnAt(ph, hasSide) {
    var seq = hasSide ? TURN : [TURN[0], TURN[2]], tot = 0, i;
    for (i = 0; i < seq.length; i++) tot += seq[i][2];
    var k = ((ph % tot) + tot) % tot;
    for (i = 0; i < seq.length; i++) { if (k < seq[i][2]) return { dir: seq[i][0], flip: seq[i][1] }; k -= seq[i][2]; }
    return { dir: 'front', flip: false };
  }
  LOGIC.ACTIONS = ACTIONS; LOGIC.turnAt = turnAt;

  function open(container, init, cb) {
    var CH = getCH(); if (!CH || typeof document === 'undefined') return null;
    init = init || {}; cb = cb || {};
    var dpr = Math.max(1, Math.min(3, W.devicePixelRatio || 1));
    var closet = cb.closet || null, got = (closet && closet.got) || {}, CL = W.DipLabCloset || null, tabList = closet && CL ? TABS.concat([{ id: 'mine', label: '衣櫃', groups: [] }]) : TABS;
    var state = { fit: null, fitN: 0, spec: norm(init.spec || {}), name: clampName(init.name == null ? NAME_DEFAULT : init.name), tab: cb.tab === 'mine' && tabList !== TABS ? 'mine' : (tabOf(cb.tab) || TABS[0]).id, keep: {}, act: 0, t0: 0 };
    state.keep = keepOf(state.spec);
    if (state.name === NAME_DEFAULT) state.name = '';
    function snd(n, o) { if (typeof cb.sfx === 'function') try { cb.sfx(n, o); } catch (e) { console.error(e); } }   // v12 P-6：呼叫端給聲音才響（沒給＝照舊沒聲音）
    var veil = null, host = container;
    if (!host || host === document.body || !host.clientHeight) { veil = EL('div', 'ce-veil'); document.body.appendChild(veil); host = veil; }
    var root = EL('div', 'ce'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', cb.title || '捏一個你');
    // --- 舞台
    var stage = EL('div', 'ce-stage'), cv = EL('canvas', 'ce-cv'), ttl = EL('div', 'ce-ttl', esc(cb.title || '捏一個你'));
    cv.setAttribute('aria-label', '點人換動作'); cv.setAttribute('role', 'button'); cv.tabIndex = 0;
    var tag = EL('label', 'ce-tag'), inp = EL('input', 'ce-name');
    inp.type = 'text'; inp.size = 1; inp.maxLength = 16; inp.placeholder = NAME_DEFAULT; inp.value = state.name; inp.setAttribute('aria-label', '名字（最多 8 個字）'); inp.autocomplete = 'off'; inp.enterKeyHint = 'done';
    tag.appendChild(inp); tag.appendChild(EL('i', 'ce-pen', '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 9l1-3 5-5 2 2-5 5z" fill="currentColor"/></svg>'));
    var act = EL('div', 'ce-act');
    stage.appendChild(cv); stage.appendChild(ttl); stage.appendChild(tag); stage.appendChild(act);
    if (cb.onCancel) { var bx = EL('button', 'ce-x' + (cb.skip ? ' ce-skip' : ''), '<i>' + (cb.skip ? esc(cb.skip) : ICON_X) + '</i>'); bx.type = 'button'; bx.setAttribute('aria-label', cb.skip ? cb.skip + '：略過，就用現在的樣子' : '不改了'); bx.onclick = function () { cancel(); }; stage.appendChild(bx); }
    // --- 分頁
    var tabs = EL('div', 'ce-tabs'); tabs.setAttribute('role', 'tablist');
    tabList.forEach(function (T) {
      var b = EL('button', 'ce-tab', esc(T.label)); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.tab = T.id;
      b.onclick = function () { snd('tick'); setTab(T.id); }; tabs.appendChild(b);
    });
    // --- 選項
    var body = EL('div', 'ce-body'); body.setAttribute('role', 'tabpanel');
    // --- 底部
    var foot = EL('div', 'ce-foot');
    var bRand = EL('button', 'ce-btn ce-rand', ICON_DICE + '<span>隨機</span>'); bRand.type = 'button';
    var bDone = EL('button', 'ce-btn ce-done', '<span>完成</span>'); bDone.type = 'button';
    foot.appendChild(bRand); foot.appendChild(bDone);
    var live = EL('div', 'ce-sr'); live.setAttribute('aria-live', 'polite');
    root.appendChild(stage); root.appendChild(tabs); root.appendChild(body); root.appendChild(foot); root.appendChild(live);
    host.appendChild(root);

    // --- 舞台大小：依容器高度決定（1 美術格＝U 裝置 px，整數）
    var scene = null, U = 6, artW = 0, artH = 0, raf = 0, closed = false, glass = cb.scene === 'glass', refl = null;
    var still = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (glass) root.classList.add('ce-glass');
    function layoutStage() {
      var H = root.clientHeight || 600, sh = Math.round(Math.max(150, Math.min(268, H * 0.37)));
      stage.style.height = sh + 'px';
      var cw = stage.clientWidth || 390;
      U = Math.max(dpr >= 2 ? 3 : 2, Math.floor(sh * dpr / 90));   // 1 倍螢幕的矮舞台：一格 2 px，人不會大到頭被裁、名牌壓在頭髮上（V14）
      artW = Math.ceil(cw * dpr / U); artH = Math.ceil(sh * dpr / U);
      cv.width = Math.round(cw * dpr); cv.height = Math.round(sh * dpr); cv.style.width = cw + 'px'; cv.style.height = sh + 'px';
      scene = null; refl = null;
      var painter = glass ? null : ((W.DipLabStage && W.DipLabStage.paintSlice) || (W.DipShop && W.DipShop.paintSlice));
      if (glass) { scene = paintGlass(artW, artH); refl = document.createElement('canvas'); refl.width = cv.width; refl.height = cv.height; }
      if (painter) {
        try { var sc = document.createElement('canvas'); sc.width = artW; sc.height = artH; if (painter(sc.getContext('2d'), { x: 0, y: 0, w: artW, h: artH, unit: 1, purpose: 'charedit' }) !== false) scene = { cv: sc, standX: Math.round(artW * 0.42), standY: artH - 8 }; } catch (e) { scene = null; }
      }
      if (!scene) scene = paintCorner(artW, artH);
      draw();
    }
    function curPose(t) {
      var a = ACTIONS[state.act][0], ph = t - state.t0, side = !!(CH.DIRS && CH.DIRS.indexOf('side') >= 0);
      if (a === 'idle') return { pose: 'idle', frame: Math.floor(ph / 520) % 2 };
      if (a === 'walk') return { pose: 'walk', frame: Math.floor(ph / 190) % 2, dir: side ? 'side' : 'front' };   // 走路看側面（店裡最常看到自己的就是橫走）
      if (a === 'throw') { var k = ph % 1500; return { pose: k < 700 ? 'throw' : k < 1100 ? 'throw' : 'idle', frame: k < 700 ? 0 : 1, disc: k < 700 ? 'hand' : null, fly: k >= 700 && k < 1100 ? (k - 700) / 400 : null }; }
      if (a === 'cheer') return { pose: 'cheer', frame: Math.floor(ph / 260) % 2 };
      if (a === 'dig') return { pose: 'dig', frame: Math.floor(ph / 640) % 2, disc: Math.floor(ph / 640) % 2 ? 'held' : null };
      if (a === 'turn') { var tn = turnAt(ph, side); return { pose: 'idle', frame: Math.floor(ph / 520) % 2, dir: tn.dir, flip: tn.flip }; }
      return { pose: 'hurt', frame: Math.floor(ph / 120) % 2, tint: (ph % 1200) < 240 ? '#ff3030' : null };
    }
    // 頭髮那一頁先不戴帽子（v143 試玩：預設戴毛帽，換髮型、髮色玻璃上完全看不出來，以為壞了）；換到別頁就戴回去。舊牌桌照舊
    function bare() { var s = state.spec; return state.tab === 'hair' && !!s.hat && s.hat !== 'none' && document.documentElement.classList.contains('v9c'); }
    function bareEye() { var s = state.spec; return state.tab === 'face' && s.glasses !== 'none' && document.documentElement.classList.contains('v9c'); }   // 臉那一頁先不戴眼鏡，不然選了眼睛看不到
    function shown() { return bare() ? Object.assign({}, state.spec, { hat: 'none' }) : bareEye() ? Object.assign({}, state.spec, { glasses: 'none' }) : state.spec; }
    function draw(t) {
      if (!scene || closed) return;
      t = t || (W.performance ? performance.now() : Date.now());
      var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
      g.drawImage(scene.cv, 0, 0, artW * U, artH * U);
      var P = curPose(t), fx = scene.standX * U, fy = scene.standY * U, body0 = shown();
      var o = { scale: 3 * U, dir: P.dir || 'front', flip: !!P.flip }; if (P.tint) o.tint = P.tint;
      // 玻璃門：人先畫在另一張畫布，染一層冷色、半透明疊上去（倒影），再畫雨痕和門框
      var pg = g;
      if (scene.glass && refl) { pg = refl.getContext('2d'); pg.imageSmoothingEnabled = false; pg.clearRect(0, 0, refl.width, refl.height); }
      var r = CH.render(pg, body0, P.pose, P.frame, fx, fy, o);
      if (P.disc) { var a = P.disc === 'held' ? r.anchors.held || r.anchors.hand : r.anchors.hand; if (a) disc(pg, Math.round(a.x), Math.round(a.y - 2 * U), U, '#6a3fa0'); }
      if (P.fly != null && r.anchors.hand) disc(pg, Math.round(r.anchors.hand.x + P.fly * 60 * U), Math.round(r.anchors.hand.y - Math.sin(P.fly * Math.PI) * 10 * U), U, '#6a3fa0');
      if (pg !== g) {
        pg.globalCompositeOperation = 'source-atop'; pg.fillStyle = 'rgba(126,164,212,0.2)'; pg.fillRect(0, 0, refl.width, refl.height); pg.globalCompositeOperation = 'source-over';
        g.globalAlpha = 0.88; g.drawImage(refl, 0, 0); g.globalAlpha = 1;
        rainOnGlass(g, artW, artH, U, still ? 0 : t);
        g.drawImage(scene.front, 0, 0, artW * U, artH * U);
      }
      // 名牌貼頭頂（站著時的頭頂，動作時不跟著跳）
      var head = CH.anchor(body0, 'idle', 0, 'head', { scale: 3 * U });
      var tx = fx / dpr, ty = (fy + head[1]) / dpr - 10;
      tag.style.transform = 'translate(' + Math.round(tx - tag.offsetWidth / 2) + 'px,' + Math.round(ty - tag.offsetHeight) + 'px)';
    }
    function loop(t) { if (closed) return; draw(t); raf = W.requestAnimationFrame(loop); }
    // --- 選項
    function setTab(id) {
      state.tab = id === 'mine' && tabList !== TABS ? 'mine' : (tabOf(id) || TABS[0]).id;
      Array.prototype.forEach.call(tabs.children, function (b) { var on = b.dataset.tab === state.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      body.scrollTop = 0; fill();
    }
    // 矮螢幕：清單下面還有沒露出來的（髮色第二排、帽子的顏色、鞋子）→ 看得到的最後一個標題右邊放一顆「下面還有 ▼」，點了捲到底；到底就收（v143 試玩：髮色第二排只露 5 px，不知道還有）。舊牌桌照舊
    var dn = EL('button', 'ce-dn', '下面還有 ▼'); dn.type = 'button';
    dn.onclick = function () { snd('tick'); try { body.scrollTo({ top: body.scrollHeight, behavior: still ? 'auto' : 'smooth' }); } catch (_) { body.scrollTop = body.scrollHeight; } };
    function more() {
      if (closed || !document.documentElement.classList.contains('v9c')) return;
      var B = body.getBoundingClientRect(), hd = null;
      if (body.scrollHeight - body.clientHeight - body.scrollTop > 12) Array.prototype.forEach.call(body.querySelectorAll('.ce-hd'), function (h) { var r = h.getBoundingClientRect(); if (r.top >= B.top - 2 && r.bottom <= B.bottom - 8) hd = h; });
      if (hd) { if (dn.parentNode !== hd) hd.appendChild(dn); } else if (dn.parentNode) dn.parentNode.removeChild(dn);
    }
    body.addEventListener('scroll', more, { passive: true });
    function thumb(spec, crop, size) {
      var c = EL('canvas', 'ce-th'), dev = Math.round(size * dpr); c.width = dev; c.height = dev; c.style.width = size + 'px'; c.style.height = size + 'px';
      var g = c.getContext('2d'), C = CROPS[crop] || CROPS.full, src = CH.toCanvas(spec, 'idle', 0, {});
      if (!src) return c;
      var x0 = src.ax + (C.c0 - 8) * 3, y0 = src.ay + (C.r0 - 15) * 3, w = (C.c1 - C.c0) * 3, h = (C.r1 - C.r0) * 3;
      var u = Math.max(1, Math.floor(Math.min((dev - 4) / w, (dev - 4) / h)));
      g.imageSmoothingEnabled = false;
      g.drawImage(src, Math.round((dev - w * u) / 2 - x0 * u), Math.round((dev - h * u) / 2 - y0 * u), src.width * u, src.height * u);
      return c;
    }
    function fill() {
      body.innerHTML = '';
      if (state.tab === 'mine') { CL.fill(body, api20); more(); return; }
      var s = state.spec, groups = visibleGroups(s, state.tab);
      groups.forEach(function (G) {
        var sec = EL('section', 'ce-sec'), list = listOf(G), cur = s[G.key] == null && CH.DEF20 ? CH.DEF20[G.key] : s[G.key], many = G.kind === 'multi' ? CH.marksOf(cur) : null;
        if (CH.GOTS) list = list.filter(function (it) { var who = CH.GOTS[G.list + ':' + it.id]; return !who || got[who] || it.id === cur; });   // 還沒拿到的不混在這裡（衣櫃那頁看得到黑影）
        if (G.key === 'pat' && !printable(s)) list = list.filter(function (it) { return !motif(it.id); });   // 這件衣服胸前印不上去，只留布料花紋
        var hd = EL('div', 'ce-hd');
        var curLabel = many ? many.map(function (m) { return labelOf('marks', m); }).join('、') : G.kind === 'fit' ? '再點同一個，換一套配色' : cur === 'auto' ? (G.auto || '原色') : labelOf(G.list, cur);
        hd.innerHTML = '<b>' + esc(G.label) + '</b><span>' + esc(curLabel || '') + '</span>' + (G.key === 'hair' && bare() ? '<span class="ce-bare">帽子先拿下來，換頁就戴回去</span>' : '') + (G.key === 'eyes' && bareEye() ? '<span class="ce-bare">眼鏡先拿下來，換頁就戴回去</span>' : '');
        sec.appendChild(hd);
        var grid = EL('div', G.kind === 'color' ? 'ce-sw' : G.kind === 'fit' ? 'ce-grid ce-fits' : 'ce-grid');
        if (G.kind === 'fit') {
          FITS.forEach(function (F) {
            var on = state.fit === F.id, b = EL('button', 'ce-opt ce-fit' + (on ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-label', '造型：' + F.label); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.dataset.fit = F.id;
            b.appendChild(thumb(fitSpec(F, s.skin, on ? state.fitN : 0), 'full', 72)); b.appendChild(EL('b', '', esc(F.label)));
            b.onclick = function () {
              snd('flip'); state.fitN = state.fit === F.id ? state.fitN + 1 : 0; state.fit = F.id;
              var art = state.spec.art; state.spec = fitSpec(F, state.spec.skin, state.fitN); state.keep = {}; if (art && printable(state.spec) && !motif(state.spec.pat)) state.spec.art = art;
              state.act = 3; state.t0 = now(); fill(); draw(); changed();
              clearTimeout(state.tm); state.tm = setTimeout(function () { if (!closed && state.act === 3) { state.act = 0; state.t0 = now(); } }, 1100);
            };
            grid.appendChild(b);
          });
        } else if (G.kind === 'multi') {
          list.forEach(function (it) {
            var on = many.indexOf(it.id) >= 0, b = EL('button', 'ce-opt' + (on ? ' on' : '')); b.type = 'button'; b.title = it.label; b.setAttribute('aria-label', '臉上：' + it.label); b.setAttribute('aria-pressed', on ? 'true' : 'false');
            var next = on ? many.filter(function (m) { return m !== it.id; }) : many.concat([it.id]);
            var t = clone(s); t.glasses = 'none'; t.marks = on ? many.join('+') : next.join('+'); b.appendChild(thumb(norm(t), G.crop, root.clientWidth < 370 ? 50 : 54));
            b.onclick = function () { snd('select'); set('marks', next.join('+')); };
            grid.appendChild(b);
          });
        } else if (G.kind === 'parts') {
          var size = root.clientWidth < 370 ? 50 : 54;
          list.forEach(function (it) {
            var b = EL('button', 'ce-opt' + (it.id === cur ? ' on' : '')); b.type = 'button'; b.title = it.label; b.setAttribute('aria-label', G.label + '：' + it.label); b.setAttribute('aria-pressed', it.id === cur ? 'true' : 'false');
            var sp = it.id === cur ? norm(s) : apply(s, G.key, it.id, state.keep);   // 選中的那格＝現在身上那套
            if (G.key === 'hair' && sp.hat && sp.hat !== 'none') { sp = clone(sp); sp.hat = 'none'; }
            if (G.crop === 'eyes' || G.key === 'facial') { sp = clone(sp); sp.glasses = 'none'; if (G.key === 'brow' && /^(neat|none)$/.test(sp.hair) === false) sp.hair = 'neat'; }
            if (G.key === 'dye') { sp = clone(sp); sp.hat = 'none'; }
            if (G.key === 'pat') { sp = clone(sp); sp.bag = 'none'; sp.neck = 'none'; sp.hold = 'none'; if (it.id !== 'none' && !motif(it.id)) delete sp.art; }   // 髮型縮圖不戴帽子，不然 17 款看起來都一樣
            b.appendChild(thumb(sp, G.crop, size));
            if (it.id === 'none') b.appendChild(EL('i', 'ce-none', '不要'));
            b.onclick = function () { snd('select'); set(G.key, it.id); };
            grid.appendChild(b);
          });
        } else {
          var items = (G.auto ? [{ id: 'auto', label: G.auto }] : []).concat(list);
          items.forEach(function (it) {
            var b = EL('button', 'ce-c' + (it.id === cur ? ' on' : '') + (it.id === 'auto' ? ' ce-auto' : '')); b.type = 'button'; b.title = it.label;
            b.setAttribute('aria-label', G.label + '：' + it.label); b.setAttribute('aria-pressed', it.id === cur ? 'true' : 'false');
            var hexv = it.hex || CH.swatch(it.id);
            b.innerHTML = it.id === 'auto' ? '<i>原</i>' : '<i style="background:' + hexv + '"></i>';
            b.onclick = function () { snd('select'); state.keep[G.key] = it.id !== 'auto'; set(G.key, it.id); };
            grid.appendChild(b);
          });
        }
        sec.appendChild(grid); body.appendChild(sec);
      });
      more();
    }
    // 衣櫃（closet.js）用得到的東西
    var api20 = { CH: CH, EL: EL, esc: esc, closet: closet, root: root, stage: stage, snd: snd, thumb: thumb, still: still, spec: function () { return state.spec; },
      set: function (k, v) { set(k, v); }, setAll: function (sp) { state.spec = norm(sp); state.keep = keepOf(state.spec); fill(); draw(); changed(); }, refill: function () { fill(); },
      preview: function (sp) { state.spec = norm(sp); draw(); }, act: function (i) { state.act = i; state.t0 = now(); } };
    function changed() {
      live.textContent = summary(state.spec);
      if (cb.onChange) try { cb.onChange(result(state.name, state.spec)); } catch (e) { console.error(e); }
    }
    function set(key, value) {
      var top = body.scrollTop;
      state.spec = apply(state.spec, key, value, state.keep);
      fill(); body.scrollTop = top; draw(); changed();
    }
    function randomize() { state.fit = null; state.spec = shuffle(null, got); state.keep = {}; fill(); state.act = 0; state.t0 = now(); act.textContent = ''; draw(); changed(); }
    function now() { return W.performance ? performance.now() : Date.now(); }
    cv.onclick = function () { snd('tick'); state.act = (state.act + 1) % ACTIONS.length; state.t0 = now(); act.textContent = ACTIONS[state.act][1]; act.classList.remove('show'); void act.offsetWidth; act.classList.add('show'); };
    cv.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cv.onclick(); } };
    inp.oninput = function () { var v = clampName(inp.value); if (v !== inp.value) inp.value = v; state.name = v; tag.setAttribute('data-v', v || NAME_DEFAULT); draw(); };
    inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } };
    inp.onblur = function () { state.name = clampName(inp.value.trim()); inp.value = state.name; tag.setAttribute('data-v', state.name || NAME_DEFAULT); draw(); changed(); };
    tag.setAttribute('data-v', state.name || NAME_DEFAULT);
    bRand.onclick = function () { snd('flip'); randomize(); };
    bDone.onclick = function () { snd('ding'); var r = result(state.name, state.spec); var keepOpen = cb.onSave ? cb.onSave(r) === false : false; if (!keepOpen) close(); };
    function cancel() { var keep = false; if (cb.onCancel) try { keep = cb.onCancel() === false; } catch (e) { console.error(e); } if (!keep) close(); }   // onCancel 回傳 false 就不關（呼叫端自己 close，例：開頭旁白跟黑幕一起淡掉）
    function onKey(e) { if (e.key === 'Escape' && cb.onCancel && document.activeElement !== inp) { e.preventDefault(); cancel(); } }
    document.addEventListener('keydown', onKey);
    var ro = W.ResizeObserver ? new W.ResizeObserver(function () { layoutStage(); more(); }) : null;
    if (ro) ro.observe(root); else W.addEventListener('resize', layoutStage);
    function close() {
      if (closed) return; closed = true;
      W.cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey);
      if (ro) ro.disconnect(); else W.removeEventListener('resize', layoutStage);
      if (root.parentNode) root.parentNode.removeChild(root);
      if (veil && veil.parentNode) veil.parentNode.removeChild(veil);
    }
    setTab(state.tab); layoutStage(); more(); live.textContent = summary(state.spec);
    raf = W.requestAnimationFrame(loop);
    return {
      el: root,
      _state: state, get: function () { return result(state.name, state.spec); },
      set: function (o) { o = o || {}; if (o.spec) { state.spec = norm(o.spec); state.keep = keepOf(state.spec); } if (o.name != null) { state.name = clampName(o.name); inp.value = state.name; tag.setAttribute('data-v', state.name || NAME_DEFAULT); } fill(); draw(); },
      tab: function (id) { setTab(id); },
      act: function (i) { state.act = ((i | 0) % ACTIONS.length + ACTIONS.length) % ACTIONS.length; state.t0 = now(); draw(); },
      close: close
    };
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }

  // 舊介面：mount(host, { spec, title, tab, onChange(spec), onDone(spec), onCancel() }) → { el, get()→spec, set(spec), tab(), destroy() }
  function mount(host, o) {
    o = o || {};
    var h = open(host, { spec: o.spec, name: o.name }, {
      title: o.title, tab: o.tab,
      onChange: o.onChange ? function (r) { o.onChange(r.spec); } : null,
      onSave: o.onDone ? function (r) { return o.onDone(r.spec, r.name); } : null,
      onCancel: o.onCancel || null
    });
    if (!h) return null;
    return { el: h.el, get: function () { return h.get().spec; }, set: function (s) { h.set({ spec: s }); }, tab: h.tab, destroy: h.close };
  }

  return { open: open, mount: mount, TABS: TABS, _logic: LOGIC, _paintCorner: typeof document !== 'undefined' ? paintCorner : null, version: '5.0' };
});

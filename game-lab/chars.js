/* chars.js — DipLabChars：原版 16×16 Q 版小人（dip-character.js 捏角色＋roguelike.html 的 SPR），加姿勢、加零件、照原樣畫。
 *
 * 店主 2026-11-07：「人物維持原本的可愛q版風格 類似寶可夢黃版的人 但細節更多」「寧可原本的人物還比較可愛」
 *                  「可自訂的人物造型也可以多增加更豐富」「整體風格要接近老gba像素風」
 *   → 臉、比例、每一格都跟原版一樣（16×16 格、大頭短身、兩顆豆豆眼）；放進 P2 店裡一律整數 ×3＝48 美術格高，跟 P2 的人同高。
 *     GBA 修飾（可關）：外圍 1 美術格深色描邊＋每塊顏色一階陰影（只動 3×3 的右緣／下緣那一條，正中間那一格永遠是原色）。
 *
 * 座標：小人格（sprite px）＝原版 16×16 的一格；×3 後 1 小人格＝3 美術格（art px）。腳底中點＝原版第 8 欄左緣、第 15 列上緣。
 *       預設朝右（flip＝朝左）。帽沿、單邊的包、丟唱片那隻手（畫面右邊那隻）都跟著翻。
 *
 * API（window.DipLabChars；Node 用 require 也拿得到）
 *   render(ctx, spec, pose, frame, x, y, opts) → { x, y, w, h, anchors }
 *       (x, y)＝腳底中點（ctx 座標）。opts：
 *         scale   ctx px／小人格，預設 3（ctx 以美術格為單位時）；P2 裝置解析度就給 3*k。3 的倍數或 ≥6 → 美術格模式（含 GBA 修飾），
 *                 其他（1、2、4、5）→ 原版平面像素（沒有描邊）。
 *         flip    朝左；dir 朝向 'front'｜'back'｜'side'（DIRS；舊的 back:true＝dir:'back'，照收）；倒地一律正面；
 *                 側面畫朝右（flip＝朝左＝鏡像），只有 idle／walk 有，其他姿勢退回正面
 *         outline／shade（預設 true）；plain:true＝兩個都關（＝原版一模一樣）
 *         tint    受傷閃色：'#ff3030' 或 { color, a }；sil 剪影色（整個人塗成一色）；alpha；shadow（預設 true，地上的橢圓影子）
 *         wear    臨時穿戴（例：{ hat:'phones' } 試聽機戴上耳機），不改 spec
 *       anchors（ctx 座標）：foot 腳底、head 頭頂（含帽子；名牌、泡泡貼這）、face 臉、chest 胸口（被打中的點）、
 *                            hand 前手（丟唱片那隻）、handB 後手、held 手上東西的中心（丟、舉、拿著）、seat 坐姿屁股
 *   compose(spec, pose, frame, opts) → { w, h, data(RGBA Uint8ClampedArray), ax, ay, anchors, unit:'art'|'sprite' }（Node 也能跑；anchors 為相對腳底的美術格）
 *   toCanvas(spec, pose, frame, opts) → canvas（1:1；.ax .ay）；toDataURL(...)
 *   runs(spec, pose, frame, opts) → [[列, x0, x1, 'rgb()']…]（同色一段一段；自己用 fillRect 畫，例如 P2 的 P.r）
 *   rows(spec, pose, frame, { flip, dir, back }) → { rows:[16 字串…], pal:{字:色}, ax, ay }（小人格平面圖，舊 P.sprite／pixArtHTML 用得上）
 *   svg(spec, size, { pose, frame, crop:'full'|'head'|'bust', flip }) → '<svg …>'（HTML 頭像；原版平面）
 *   anchor(spec, pose, frame, name, { flip, dir, back, scale }) → [dx, dy]（相對腳底，ctx 單位）
 *   npc(id) → spec：男子 man／copycat／already／needle／skip／broke／buyer／label／critic／boss／owner，
 *                   舊 SPR 鍵 e0…e7／boss／guard／digger／heretic／owner，店裡閒逛的客人 girl／cust2／dude／regular
 *   fromDipChar(avatar) → spec（dip-character.js 的 {head,hair,shirt,pants,skin}，畫出來跟 avatarRows 一格不差）
 *   toDipChar(spec) → avatar | null（舊格式表達得了才回傳）
 *   random(seed, { base }) → spec（同 seed 同一個人）；normalize(spec)；isSpec(x)
 *   parts → 零件目錄 { skin, hair, hairColor, hat, glasses, facial, top, bottom, neck, bag, color, shoesColor, glassesColor }，每項 { id, label[, hex] }
 *   SECOND → { hat, top, bag }：哪幾款有第二色；DEFAULT → 預設 spec（＝原版預設小人）；DEFAULTS → 每款的招牌色
 *   spec 參數也可以直接給：npc id 字串（'e0'、'owner'…）、舊捏角色物件、roguelike SPR 的字母圖陣列（認得出來的話）
 *   POSES → { idle:2, walk:2, throw:2, hurt:2, ko:1, cheer:2, dig:2, hold:1, point:1, sit:1, talk:2 }
 *       idle 呼吸（第 2 格上身沉 1 美術格）、walk 兩步（抬一隻腳、另一邊手前擺）、throw 0 舉到臉旁蓄力／1 手伸直丟出、
 *       hurt 往後仰（0／1 抖）、ko 倒地、cheer 雙手舉高（1 跳起來）、dig 彎腰翻箱（1 抽出一張）、hold 雙手拿在胸前、
 *       point 手伸直指（老闆舉旗）、sit 坐著、talk 說話比手勢
 *   ARM／P2POSE → 舊 shop.js 的手勢、P2 原型的 pose 名稱對到 [pose, frame]
 *   DIRS → ['front','back','side']：畫得出來的朝向（shop.js 看這個決定橫走用不用側面）
 *   cast() → 全部 npc id；legacyParity() → 瀏覽器裡有 dip-character.js 時，核對抄過來的資料跟原檔一致
 *
 * spec（缺的補預設；顏色值＝調色盤 id，舊的單字母 k g r b w e d n p o y c t u v m s 都照原色；'auto'＝那一款的預設色）
 *   { skin, hair, hairColor, hat, hatColor, hat2Color, glasses, glassesColor, facial, facialColor,
 *     top, topColor, top2Color, bottom, bottomColor, shoesColor, neck, neckColor, bag, bagColor, bag2Color }
 *
 * 規則：只掛 window.DipLabChars；dip-character.js 的 PIX_PAL／SPR_BODY／AVATAR_HEADS 是另一支 classic script 的頂層 const，
 *       這裡只用 typeof 讀（legacyParity），自己的資料另外取名（LP／LBODY／LHEADS），不重複宣告。
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DipLabChars = api;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this), function (root) {
  'use strict';

  // ===================================================================== 原版資料（抄自 dip-character.js；legacyParity() 會對照原檔）
  var LP = { k: '#111', g: '#b8860b', r: '#c11628', b: '#1f5fae', w: '#fff', e: '#d8d8d8', d: '#888', n: '#2e7d52', p: '#6a3fa0', o: '#e0851c', y: '#f0c75e', s: '#e8b48c', c: '#3fb6c9', t: '#c68642', u: '#8d5524', v: '#f6dcc4', m: '#e75480' };
  var LBODY = ['....TTTTTTTT....', '...TTTTTTTTTT...', '...sTTTTTTTTs...', '...sTTTTTTTTs...', '....TTTTTTTT....', '....LLLLLLLL....', '....LLL..LLL....', '....kkk..kkk....', '................'];
  var LHEADS = {
    neat: ['................', '.....HHHHHH.....', '....HHHHHHHH....', '....HssssssH....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'],
    bob: ['................', '.....HHHHHH.....', '....HHHHHHHH....', '....HHHHHHHH....', '....HskssksH....', '....HssssssH....', '.....ssssss.....'],
    spike: ['....H.H..H.H....', '....HHHHHHHH....', '....HHHHHHHH....', '....HssssssH....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'],
    long: ['................', '.....HHHHHH.....', '....HHHHHHHH....', '...HHssssssHH...', '...HHskssksHH...', '...HssssssssH...', '.....ssssss.....'],
    cap: ['................', '.....HHHHHH.....', '..HHHHHHHHHH....', '....kssssssk....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'],
    ballcap: ['................', '.....HHHHHH.....', '....HHHHHHHHHH..', '....kssssssk....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'],
    beanie: ['................', '.....HHHHHH.....', '....HHHHHHHH....', '....HssssssH....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'],
    beret: ['................', '......HHHH......', '....HHHHHHHH....', '....kssssssk....', '....ekkeekke....', '....ssssssss....', '.....ssssss.....'],
    fedora: ['................', '.....HHHHHH.....', '.....HHHHHH.....', '...HHHHHHHHHH...', '....ssksskss....', '....ssssssss....', '.....ssssss.....'],
    phones: ['.....gggggg.....', '.....HHHHHH.....', '....HHHHHHHH....', '...gHssssssHg...', '...gssksskssg...', '....ssssssss....', '.....ssssss.....']
  };
  var LDEFAULT = { head: 'neat', hair: 'k', shirt: 'b', pants: 'k', skin: 's' };
  function legacyRows(av) {   // = dip-character.js avatarRows（測試用、也給 legacyParity 比對）
    av = Object.assign({}, LDEFAULT, av || {});
    var h = LHEADS[av.head] || LHEADS.neat;
    function ok(v, d) { return (typeof v === 'string' && LP[v]) ? v : d; }
    var hr = ok(av.hair, 'k'), sk = ok(av.skin, 's'), sh = ok(av.shirt, 'b'), pt = ok(av.pants, 'k');
    var rows = h.map(function (r) { return r.replace(/H/g, hr); }).concat(LBODY.map(function (r) { return r.replace(/T/g, sh).replace(/L/g, pt); }));
    return rows.map(function (r) { return r.replace(/s/g, sk); });
  }
  // roguelike.html 的 SPR（~L1378–1426）原樣抄過來（sprRows 的結果），測試逐格對照 npc() 畫出來的
  function sprRows(head, shirt, pants, patch) {
    var rows = head.concat(LBODY.map(function (r) { return r.replace(/T/g, shirt).replace(/L/g, pants); }));
    if (patch) Object.keys(patch).forEach(function (i) { rows[+i] = patch[i]; });
    return rows;
  }
  var LSPR = {
    e0: sprRows(['.....gggggg.....', '.....kkkkkk.....', '....kkkkkkkk....', '...gksssssskg...', '...gssksskssg...', '....ssssssss....', '.....ssssss.....'], 'w', 'b'),
    e1: sprRows(['................', '.....nnnnnn.....', '....nnnnnnnn....', '....nssssssn....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'e', 'k', { 7: '....rrrrrrrr....' }),
    e2: sprRows(['................', '.....bbbbbb.....', '....bbbbbbbbbb..', '....kssssssk....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'w', 'k'),
    e3: sprRows(['................', '......pppp......', '....pppppppp....', '....kssssssk....', '....ekkeekke....', '....ssssssss....', '.....ssssss.....'], 'e', 'k'),
    e4: sprRows(['................', '................', '.....ssssss.....', '....ssssssss....', '....ssksskss....', '....sdssssds....', '.....dddddd.....'], 'w', 'd', { 8: '...wggggggggw...', 9: '...sggggggggs...', 10: '...sggggggggs...', 11: '....gggggggg....' }),
    e5: sprRows(['................', '.....kkkkkk.....', '....kkkkkkkk....', '...kksssssskk...', '...kksksskskk...', '...kssssssssk...', '.....ssssss.....'], 'k', 'k'),
    e6: sprRows(['................', '.....oooooo.....', '.....oooooo.....', '...oooooooooo...', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'p', 'k'),
    e7: sprRows(['....y.y..y.y....', '....yyyyyyyy....', '....kkkkkkkk....', '....kssssssk....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'p', 'p'),
    boss: sprRows(['.....kkkkkk.....', '.....kkkkkk.....', '.....kkkkkk.....', '...kkkkkkkkkk...', '....ssssssss....', '....sskssyys....', '.....ssssss.....'], 'k', 'k', { 7: '....kkwrrwkk....', 8: '...kkkwrrwkkk...' }),
    guard: sprRows(['................', '.....kkkkkk.....', '....kkkkkkkk....', '....kssssssk....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'b', 'k'),
    digger: sprRows(['................', '.....nnnnnn.....', '..nnnnnnnnnn....', '....kssssssk....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'n', 'd'),
    heretic: sprRows(['....k.k..k.k....', '....kkkkkkkk....', '....kkkkkkkk....', '....kssssssk....', '....ssksskss....', '....ssssssss....', '.....ssssss.....'], 'r', 'k'),
    owner: sprRows(['................', '.....dddddd.....', '....dddddddd....', '....dssssssd....', '....ekkeekke....', '....sdssssds....', '.....dddddd.....'], 'w', 'd', { 8: '...wnnnnnnnnw...', 9: '...snnnnnnnns...', 10: '...snnnnnnnns...', 11: '....nnnnnnnn....' })
  };

  // ===================================================================== 調色盤（原版 17 色＋新色；id → hex）
  var PAL = {};
  Object.keys(LP).forEach(function (k) { PAL[k] = LP[k]; });
  var EXTRA = {
    // 膚色
    rose: '#f9d9cb', honey: '#dc9f68', deep: '#5c3a25',
    // 髮色
    choco: '#3b2418', auburn: '#8e3524', plat: '#efe6c6', ash: '#a39e94', lilac: '#b9a4dc',
    // 布料
    cream: '#efe5cb', char: '#3a3a43', wine: '#7a1d31', brick: '#b5532f', mustard: '#d4a93a', khaki: '#c3aa7b', moss: '#6c7337',
    forest: '#24583b', mint: '#9ad6b9', sky: '#8fc2e8', denim: '#4a6d9c', navy: '#25335c', lavender: '#b8a3dd', pink: '#f4a7bf'
  };
  Object.keys(EXTRA).forEach(function (k) { PAL[k] = EXTRA[k]; });
  var LABEL = {
    k: '黑', g: '金', r: '紅', b: '藍', w: '白', e: '淺灰', d: '灰', n: '綠', p: '紫', o: '橘', y: '黃', s: '小麥', c: '水藍', t: '焦糖', u: '咖啡', v: '白皙', m: '桃紅',
    rose: '粉嫩', honey: '蜜糖', deep: '深褐', choco: '深棕', auburn: '紅棕', plat: '白金', ash: '灰褐', lilac: '淡紫',
    cream: '米白', char: '炭灰', wine: '酒紅', brick: '磚紅', mustard: '芥末黃', khaki: '卡其', moss: '橄欖綠', forest: '墨綠', mint: '薄荷',
    sky: '天藍', denim: '丹寧', navy: '海軍藍', lavender: '薰衣草', pink: '粉紅'
  };
  var SKIN_LABEL = { rose: '粉嫩', v: '白皙', s: '小麥', honey: '蜜糖', t: '焦糖', u: '咖啡', deep: '深褐' };
  var HAIR_LABEL = { w: '銀白', y: '金', d: '灰', u: '棕', o: '橘', b: '藍', c: '水藍', n: '綠', m: '桃紅', r: '紅', p: '紫' };
  var SKINS = ['rose', 'v', 's', 'honey', 't', 'u', 'deep'];
  var HAIRCOLS = ['k', 'choco', 'u', 'auburn', 'o', 'y', 'plat', 'ash', 'd', 'w', 'r', 'm', 'p', 'lilac', 'b', 'c', 'n'];
  var CLOTHS = ['w', 'cream', 'e', 'd', 'char', 'k', 'r', 'wine', 'brick', 'o', 'mustard', 'y', 'g', 'khaki', 't', 'u', 'moss', 'n', 'forest', 'mint', 'c', 'sky', 'b', 'denim', 'navy', 'p', 'lavender', 'm', 'pink'];
  var SHOECOLS = ['k', 'w', 'u', 'r', 'b', 'e', 'y', 'n'];
  var GLASSCOLS = ['k', 'e', 'd', 'g', 'u', 'r', 'b', 'c', 'm'];
  var OUTLINE = '#1d1712';   // P2 的描邊色

  // 色彩小工具
  function hex6(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return '#' + h.toLowerCase(); }
  function rgb(h) { h = hex6(h).slice(1); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hexOf(r, g, b) { function c(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); } return '#' + c(r) + c(g) + c(b); }
  function mix(a, b, t) { var A = rgb(a), B = rgb(b); return hexOf(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
  function lum(h) { var c = rgb(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
  var shadeCache = {};
  // 一階陰影：往暗紫偏（像素畫的冷影）；很亮的白／米色壓多一點才看得出來
  function shadeOf(h) { if (shadeCache[h]) return shadeCache[h]; var L = lum(h); return (shadeCache[h] = mix(h, '#2a1838', L > 0.85 ? 0.2 : 0.3)); }
  function colorHex(id) { if (!id) return null; if (PAL[id]) return hex6(PAL[id]); if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(id)) return hex6(id); return null; }

  // ===================================================================== 零件
  // 每一層：{ y:起始列, rows:[16 字串] }（欄 0–15 對原版；'.'＝不畫）。字母：
  //   角色色：H 頭髮、s 皮膚、A 帽、a 帽的暗面、B 帽第二色、G 鏡框、F 鬍子、f 鬍渣／剃邊（膚＋髮混色）、T 上衣、U 上衣第二色、L 褲裙、S 鞋、N 頸飾、M 包、Q 包第二色
  //   固定色：k g r b w e d n p o y c t u v m（原版調色盤）
  function L(y, rows) { return { y: y, rows: rows }; }
  function mirrorL(l) { return l && L(l.y, l.rows.map(function (r) { return r.split('').reverse().join(''); })); }

  // 頭（光頭＋臉）：原版每種頭在這底下都長一樣（眼睛在第 4 列第 6、9 欄）
  var HEAD_BASE = L(2, ['.....ssssss.....', '....ssssssss....', '....ssksskss....', '....ssssssss....', '.....ssssss.....']);

  // 髮型：f＝臉前面那層、b＝身體後面那層（長髮垂到肩後）、bk＝背面時頭髮蓋到第幾列（-1＝光頭）、
  //       bb＝背面多畫的，有 bb 的背面就不畫 b（馬尾：正面甩在一邊的 b、背面只剩正中那條 bb）
  var HAIR = [
    { id: 'neat', label: '西裝頭', legacy: 1, f: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '....H......H....']), bk: 5 },
    { id: 'bob', label: '妹妹頭', legacy: 1, f: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '....HHHHHHHH....', '....H......H....', '....H......H....']), bk: 5 },
    { id: 'spike', label: '刺蝟頭', legacy: 1, f: L(0, ['....H.H..H.H....', '....HHHHHHHH....', '....HHHHHHHH....', '....H......H....']), bk: 5 },
    { id: 'long', label: '長髮', legacy: 1, f: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '...HH......HH...', '...HH......HH...', '...H........H...']), bk: 7 },
    { id: 'sidepart', label: '旁分', f: L(1, ['.....HHHHHHH....', '....HHHHHHHHH...', '....HHHH...H....']), bk: 5 },
    { id: 'curtain', label: '中分', f: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '....HHH..HHH....', '....H......H....', '....H......H....']), bk: 5 },
    { id: 'buzz', label: '平頭', f: L(2, ['.....HHHHHH.....', '....H......H....']), bk: 5 },
    { id: 'mohawk', label: '龐克頭', f: L(-1, ['.......HH.......', '......HHHH......', '......HHHH......', '.....fHHHHf.....', '....f......f....']), bk: -1, bb: L(-1, ['.......HH.......', '......HHHH......', '......HHHH......', '.....fHHHHf.....', '....ffHHHHff....', '....ffffffff....']) },
    { id: 'bald', label: '光頭', f: null, bk: -1 },
    { id: 'mullet', label: '鯔魚頭', f: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '....H......H....']), b: L(5, ['...HH......HH...', '...HH......HH...', '...HH......HH...']), bk: 7 },
    { id: 'bun', label: '包包頭', f: L(-1, ['.......HH.......', '......HHHH......', '.....HHHHHH.....', '....HHHHHHHH....', '....H......H....']), bk: 5 },
    { id: 'ponytail', label: '馬尾', f: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '....H......H....']), b: L(1, ['................', '..rHH...........', '.HH.............', '.HH.............', '.H..............', '..H.............']), bk: 5, bb: L(2, ['.......rr.......', '.......HH.......', '.......HH.......', '.......HH.......', '.......HH.......', '........H.......']) },
    { id: 'twintails', label: '雙馬尾', f: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '...rH......Hr...']), b: L(3, ['..HH........HH..', '.HH..........HH.', '.HH..........HH.', '.HH..........HH.', '..H..........H..', '..H..........H..']), bk: 5 },
    { id: 'bangs', label: '公主切', f: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HH......HH...', '...HH......HH...', '...HH......HH...']), b: L(7, ['...HH......HH...', '...HH......HH...', '...H........H...']), bk: 9 },
    { id: 'wavy', label: '大波浪', f: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '...HHH....HHH...', '...HH......HH...', '..HHH......HHH..', '..HH........HH..']), b: L(7, ['..HHH......HHH..', '...HH......HH...', '...H........H...']), bk: 9 },
    { id: 'afro', label: '爆炸頭', f: L(-1, ['.....HHHHHH.....', '...HHHHHHHHHH...', '..HHHHHHHHHHHH..', '..HHHHHHHHHHHH..', '..HHH......HHH..', '..HH........HH..', '...H........H...']), bk: 6 },
    { id: 'curly', label: '捲髮', f: L(0, ['.....HH..HH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HHH....HHH...', '...H........H...']), bk: 5 }
  ];
  // 帽子：cut＝第幾列（含）以上的頭髮被帽子蓋掉；dc／dc2＝這一款的預設色（hatColor 沒指定時、捏人換款時）；back＝背面圖
  var HATS = [
    { id: 'none', label: '不戴' },
    { id: 'cap', label: '棒球帽', legacy: 1, dc: 'r', f: L(1, ['.....AAAAAA.....', '....AAAAAAAAAA..']), cut: 2, back: L(1, ['.....AAAAAA.....', '....AAAAAAAA....']) },
    { id: 'capback', label: '反戴帽', legacy: 1, dc: 'n', f: L(1, ['.....AAAAAA.....', '..AAAAAAAAAA....']), cut: 2, back: L(1, ['.....AAAAAA.....', '....AAAAAAAA....', '......AAAA......']) },
    { id: 'trucker', label: '卡車帽', dc: 'navy', dc2: 'w', f: L(1, ['.....ABBBBA.....', '....AAAAAAAAAA..']), cut: 2, back: L(1, ['.....AAAAAA.....', '....AAAAAAAA....']) },
    { id: 'beanie', label: '毛帽', legacy: 1, dc: 'n', f: L(1, ['.....AAAAAA.....', '....AAAAAAAA....', '....A......A....']), cut: 3 },
    { id: 'pompom', label: '毛球帽', dc: 'mustard', dc2: 'w', f: L(-1, ['.......BB.......', '.....AAAAAA.....', '....AAAAAAAA....', '....aaaaaaaa....']), cut: 2 },
    { id: 'bucket', label: '漁夫帽', dc: 'khaki', f: L(0, ['.....AAAAAA.....', '.....AAAAAA.....', '...AAAAAAAAAA...', '...A........A...']), cut: 2 },
    { id: 'beret', label: '貝雷帽', legacy: 1, dc: 'p', f: L(1, ['......AAAA......', '....AAAAAAAA....']), cut: 2 },
    { id: 'fedora', label: '紳士帽', legacy: 1, dc: 'o', f: L(1, ['.....AAAAAA.....', '.....AAAAAA.....', '...AAAAAAAAAA...']), cut: 3 },
    { id: 'tophat', label: '高禮帽', dc: 'k', dc2: 'r', f: L(-2, ['.....AAAAAA.....', '.....AAAAAA.....', '.....AAAAAA.....', '.....BBBBBB.....', '...AAAAAAAAAA...']), cut: 2 },
    { id: 'bandana', label: '頭巾', dc: 'r', dc2: 'w', f: L(1, ['.....AABAAA.....', '....ABAAABAAA...', '............AA..']), cut: 2,
      back: L(1, ['.....AAABAA.....', '....ABAAABAA....', '.......AA.......', '......A..A......']) },   // 背面：結在後腦正中、兩條尾巴垂下來
    { id: 'phones', label: '耳機', legacy: 1, dc: 'g', f: L(0, ['.....AAAAAA.....', '................', '................', '...A........A...', '...A........A...']), cut: -9 },
    { id: 'bigphones', label: '大耳罩', dc: 'k', dc2: 'r', f: L(0, ['.....AAAAAA.....', '....A......A....', '...A........A...', '..BB........BB..', '..BB........BB..']), cut: -9 },
    { id: 'neckphones', label: '掛脖耳機', dc: 'k', dc2: 'r', f: L(6, ['....A......A....', '....BB....BB....']), cut: -9, neck: 1 },
    { id: 'crown', label: '小皇冠', dc: 'y', f: L(0, ['....A.A..A.A....', '....AAAAAAAA....']), cut: 1 }
  ];
  // 眼鏡（眼睛在第 4 列第 6、9 欄）
  var GLASSES = [
    { id: 'none', label: '不戴' },
    { id: 'classic', label: '老派眼鏡', legacy: 1, dc: 'e', f: L(4, ['....GkkGGkkG....']) },
    { id: 'round', label: '細框', dc: 'g', f: L(4, ['....GekGGkeG....']) },
    { id: 'square', label: '方框', dc: 'u', f: L(3, ['.....GG..GG.....', '....GekGGkeG....', '.....GG..GG.....']) },
    { id: 'browline', label: '眉框', dc: 'k', f: L(3, ['.....GG..GG.....', '....GekGGkeG....']) },
    { id: 'sunglasses', label: '墨鏡', dc: 'k', f: L(3, ['.....GG..GG.....', '....GwkGGwkG....']) },
    { id: 'monocle', label: '單片眼鏡', dc: 'y', f: L(3, ['........GGG.....', '........G.G.....', '........GGGG....', '...........G....']) }
  ];
  var FACIAL = [
    { id: 'none', label: '沒有' },
    { id: 'beard', label: '落腮鬍', legacy: 1, f: L(5, ['.....F....F.....', '.....FFFFFF.....']) },
    { id: 'mustache', label: '八字鬍', f: L(5, ['......FFFF......']) },
    { id: 'goatee', label: '山羊鬍', f: L(5, ['......FFFF......', '.......FF.......']) },
    { id: 'stubble', label: '鬍渣', f: L(5, ['.....f....f.....', '.....ffffff.....']) },
    { id: 'sideburns', label: '鬢角', f: L(4, ['....F......F....', '....F......F....']) }
  ];
  // 上衣（第 7–11 列；sl＝袖子幾格：0 背心、1 短袖＝原版、2 長袖）；hood＝第 6 列頭後面露出來的帽子；back＝背面
  var TOPS = [
    { id: 'tee', label: 'T 恤', legacy: 1, dc: 'b', sl: 1, f: L(7, ['....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....']) },
    { id: 'graphic', label: '印花 T', dc: 'w', dc2: 'k', sl: 1, f: L(7, ['....TTTTTTTT....', '....TTTUUTTT....', '....TTUrrUTT....', '....TTTUUTTT....', '....TTTTTTTT....']), back: 'plain' },
    { id: 'tank', label: '背心', dc: 'w', sl: 0, f: L(7, ['....sTTTTTTs....', '....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....']) },
    { id: 'stripe', label: '條紋衫', dc: 'navy', dc2: 'w', sl: 1, f: L(7, ['....TTTTTTTT....', '....UUUUUUUU....', '....TTTTTTTT....', '....UUUUUUUU....', '....TTTTTTTT....']) },
    { id: 'hoodie', label: '帽 T', dc: 'd', dc2: '~', sl: 2, hood: L(6, ['....T......T....']), f: L(7, ['....TTwTTwTT....', '....TTwTTwTT....', '....TTTTTTTT....', '....TUUUUUUT....', '....TTTTTTTT....']), back: L(7, ['....TUUUUUUT....', '....TTUUUUTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....']) },
    { id: 'sweater', label: '毛衣', dc: 'mustard', dc2: '~', sl: 2, f: L(7, ['....TTUUUUTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....UUUUUUUU....']), back: L(7, ['....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....UUUUUUUU....']) },
    { id: 'flannel', label: '格紋襯衫', dc: 'r', dc2: 'k', sl: 2, f: L(7, ['....TTUTTUTT....', '....TTUTTUTT....', '....UUUUUUUU....', '....TTUTTUTT....', '....TTUTTUTT....']) },
    { id: 'jacket', label: '外套', dc: 'denim', dc2: 'w', sl: 2, f: L(7, ['....TTUUUUTT....', '....TTTUUTTT....', '....TTTUUTTT....', '....TTTUUTTT....', '....TTTUUTTT....']), back: 'plain' },
    { id: 'suit', label: '西裝', legacy: 1, dc: 'k', dc2: 'r', sl: 1, f: L(7, ['....TTwUUwTT....', '....TTwUUwTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....']), back: 'plain' },
    { id: 'apron', label: '圍裙', legacy: 1, dc: 'w', dc2: 'g', sl: 1, f: L(7, ['....TTTTTTTT....', '....UUUUUUUU....', '....UUUUUUUU....', '....UUUUUUUU....', '....UUUUUUUU....']), back: L(7, ['....TTTTTTTT....', '....TTTTTTTT....', '....TTTUUTTT....', '....UUUTTUUU....', '....TTTTTTTT....']) }
  ];
  // 褲裙（第 12–13 列；裙子會蓋到 14）。skirt＝走路時腳不抬（裙子遮著）；over＝畫在上衣上面的（吊帶）；back／overBack＝背面
  var BOTTOMS = [
    { id: 'pants', label: '長褲', legacy: 1, dc: 'k', f: L(12, ['....LLLLLLLL....', '....LLL..LLL....']) },
    { id: 'jeans', label: '破洞牛仔褲', dc: 'denim', f: L(12, ['....LLLLLLLL....', '....LsL..LsL....']), back: L(12, ['....LLLLLLLL....', '....LLL..LLL....']) },   // 洞在膝蓋前面，背後看不到
    { id: 'slim', label: '窄管褲', dc: 'k', f: L(12, ['....LLLLLLLL....', '.....LL..LL.....']) },
    { id: 'shorts', label: '短褲', dc: 'khaki', f: L(12, ['....LLLLLLLL....', '....sss..sss....']) },
    { id: 'skirt', label: '短裙', dc: 'navy', skirt: 1, f: L(12, ['....LLLLLLLL....', '...LLLLLLLLLL...']) },
    { id: 'longskirt', label: '長裙', dc: 'wine', skirt: 1, f: L(12, ['....LLLLLLLL....', '...LLLLLLLLLL...', '...LSSLLLLSSL...']) },
    { id: 'overalls', label: '吊帶褲', dc: 'denim', f: L(12, ['....LLLLLLLL....', '....LLL..LLL....']), over: L(7, ['.....L....L.....', '.....L....L.....', '.....LLLLLL.....', '.....LLLLLL.....', '....LLLLLLLL....']),
      overBack: L(7, ['.....L....L.....', '......L..L......', '.......LL.......', '......L..L......', '....LLLLLLLL....']) }   // 背面：兩條吊帶在背後交叉，沒有護胸
  ];
  // 頸飾：背面預設只畫第一列（圍巾繞過後頸）；back＝背面另給（null＝背面看不到）
  var NECKS = [
    { id: 'none', label: '沒有' },
    { id: 'scarf', label: '圍巾', legacy: 1, dc: 'r', f: L(7, ['....NNNNNNNN....']) },
    { id: 'longscarf', label: '長圍巾', dc: 'mustard', f: L(7, ['....NNNNNNNN....', '.........N......', '.........N......', '.........N......']) },
    { id: 'bowtie', label: '領結', dc: 'r', f: L(7, ['......NkkN......']), back: null },   // 領結在前面，背後看不到
    { id: 'necklace', label: '項鍊', dc: 'g', f: L(7, ['.....N....N.....', '......NNNN......', '.......NN.......']) }
  ];
  // 包：f 正面、back 背面（'mirror'＝正面左右翻：掛在一邊肩上的包，從背後看在另一邊）
  var BAGS = [
    { id: 'none', label: '沒有' },
    { id: 'recordbag', label: '唱片袋', dc: 'w', dc2: 'k', f: L(7, ['............Q...', '.............kk.', '.............MMM', '.............MQM', '.............MMM', '.............MMM']), back: 'mirror' },
    { id: 'tote', label: '帆布袋', dc: 'cream', dc2: 'r', f: L(7, ['...Q............', '..Q.............', 'MMM.............', 'MQM.............', 'MMM.............', 'MMM.............']), back: 'mirror' },
    { id: 'crossbag', label: '斜背包', dc: 'u', dc2: 'k', f: L(7, ['..........Q.....', '.........Q......', '........Q.......', '...MMMMQ........', '...MMMM.........']), back: L(7, ['.....Q..........', '......Q.........', '.......Q........', '........QMMMM...', '.........MMMM...']) },
    { id: 'backpack', label: '後背包', dc: 'o', dc2: 'k', f: L(7, ['.....M....M.....', '.....M....M.....', '.....M....M.....']), back: L(6, ['.....MMMMMM.....', '....MMMMMMMM....', '....MMMMMMMM....', '....MMMMMMMM....', '....MQQQQQQM....', '....MMMMMMMM....']) }
  ];
  // ===================================================================== v20 加量（店主 2026-12-27「捏人物我要 4、5、6、7、9、11／…我要的是能選擇的元素更多 變化更多」；dev/v20/SPEC.md）
  // 上面那些零件一格不動；這裡全部是多的。兩種畫法：
  //   格子圖 Z(起始列, 起始欄, '列/列/…')：跟上面的 L 同一套字母，只是不用補滿 16 欄
  //   細部圖 K(x, y, '列/列/…')：美術格（1 小人格＝3×3；x＝欄×3、y＝列×3），只在美術格模式畫，不打陰影、照樣描邊。a 正面、as 側面、ab 背面（'='＝跟正面同一張）
  // 多出來的字母：h 染的那一段、E 眼珠、P 圖案、J 褲裙圖案、V 耳環、W 手上戴的；暗一階：j 皮膚、q 上衣、l 褲裙、z 鞋、x 包
  // 側面直接寫在同一件上（sd、sdb、legs、over 側面＝sov）；bt＝背面頭髮從第幾列開始（地中海）；fb＝正面畫在身體後面那層；arm＝袖子用哪個字母；pr＝可以畫圖、印封面
  // lock＝打贏那一位才拿得到（charedit.js 沒拿到的只畫黑影）；eye＝鏡框裡看得到眼睛
  function Z(y, c, s) { return L(y, s.split('/').map(function (r) { r = '................'.slice(0, c) + r; return (r + '................').slice(0, 16); })); }
  function K(x, y, s) { return { x: x, y: y, rows: s.split('/') }; }
  HAIR.push(
    { id: 'pixie', label: '精靈短髮', f: Z(1, 4, '.HHHHHH./HHHHHHHH/HHHH.HHH/H'), bk: 5, sd: Z(1, 4, '.HHHHHH./HHHHHHHH/HHHHHH.H/HHH/H') },
    { id: 'bowl', label: '西瓜皮', f: Z(1, 4, '.HHHHHH./HHHHHHHH/HHHHHHHH/H......H'), bk: 4, sd: Z(1, 4, '.HHHHHH./HHHHHHHH/HHHHHHHH/HHHH') },
    { id: 'slick', label: '油頭', f: Z(1, 4, '.HHHHHH./fHHHHHHf/f......f'), bk: 5, sd: Z(1, 4, '.HHHHHH./HHHHHHHH/Hfffff/ff') },
    { id: 'pomp', label: '飛機頭', f: Z(-1, 4, '..HHHHH./.HHHHHHH/.HHHHHHH/HHHHHHHH/H......H'), bk: 5, sd: Z(-1, 4, '.....HHHH/..HHHHHHH/.HHHHHHHH/HHHHHHHH/HHHH/HHH/HH') },
    { id: 'dreads', label: '髒辮', f: Z(0, 4, '.HHHHHH./HHHHHHHH/HHHHHHHH/HH.HH.HH/H......H'), b: Z(5, 2, 'H.H......H.H/H.H......H.H/HH........HH/.H........H./.H........H.'), bk: 8, sd: Z(0, 4, '.HHHHHH./HHHHHHHH/HHHHHHHH/HHHHH.H/HHHH/H.HH'), sdb: Z(6, 3, 'H.H/H.H/H.H') },
    { id: 'braids', label: '麻花辮', f: Z(1, 4, '.HHHHHH./HHHHHHHH/HHH..HHH/H......H/H......H/H......H/H......H/.H....H./H......H/.r....r.'), bk: 5, sd: Z(1, 4, '.HHHHHH./HHHHHHHH/HHHHH/HHHH/HHH/.HH/.HH/..H/.HH/..r') },
    { id: 'space', label: '雙丸子', f: Z(-1, 3, 'HH......HH/HHH....HHH/.HHHHHHHH./.HHHHHHHH./.H......H.'), bk: 5, sd: Z(-1, 4, 'HHH/HHHH/HHHHHHH/HHHHHHHH/HHHHH/HHH/HH') },
    { id: 'wolf', label: '狼尾', f: Z(0, 4, '..H.HH.H/.HHHHHH./HHHHHHHH/HH.HH.HH/H......H'), b: Z(5, 3, 'H........H/HH......HH/.H......H.'), bk: 7, sd: Z(0, 4, '..H.HH/.HHHHHH/HHHHHHHH/HHHHHH.H/HHH/HHH/HH'), sdb: Z(7, 3, 'HHH/HH') },
    { id: 'emo', label: '蓋眼瀏海', f: Z(1, 4, '.HHHHHH./HHHHHHHH/HHHHHH.H/HHHH...H/HHH....H'), bk: 5, cov: 1, sd: Z(1, 4, '.HHHHHH./HHHHHHHH/HHHHHHHH/HHHHH/HHHH/HH') },
    { id: 'liberty', label: '尖刺頭', f: Z(-2, 2, 'H....HH....H/HH..HHHH..HH/.HH.HHHH.HH./..HHHHHHHH../..HHHHHHHH../..H......H..'), bk: 5, sd: Z(-2, 3, 'H...H...H/HH.HHH.HH/HHHHHHHHH/.HHHHHHHH/.HHHHHH/.HHH/.HH') },
    { id: 'topknot', label: '武士頭', f: Z(-1, 4, '...HH.../...HH.../.HHHHHH./fHHHHHHf/f......f'), bk: 5, sd: Z(-1, 4, '.HH/.HH/.HHHHHH./HHHHHHHH/Hffff/ff') },
    { id: 'longpart', label: '中分長髮', f: Z(1, 3, '..HHHHHH../.HHHHHHHH./HHHH..HHHH/HH......HH/HH......HH/HH......HH/HH......HH'), b: Z(8, 3, 'HH......HH/H........H'), bk: 9, sd: Z(1, 3, '..HHHHHH/.HHHHHHHH/HHHHHH.H/HHHHH/HHHHH/HHHHH/HHH'), sdb: Z(8, 3, 'HHH/HH') },
    { id: 'monk', label: '地中海', f: Z(3, 4, 'HH....HH/H......H'), bk: 5, bt: 3, sd: Z(3, 4, 'HHHH/HHH/HH') },
    { id: 'cornrow', label: '玉米辮', f: Z(1, 4, '.HfHfHf./HfHfHfHf/H......H'), b: Z(5, 3, 'H........H/H........H'), bk: 6, sd: Z(1, 4, '.HHHHHH./ffffffff/HHHHH/ffff/HHH'), sdb: Z(6, 3, 'HH/HH') },
    { id: 'lob', label: '齊肩髮', f: Z(1, 3, '..HHHHHH../.HHHHHHHH./.HHH.HHHH./HH......HH/HH......HH/HHH....HHH'), bk: 6, sd: Z(1, 3, '..HHHHHH/.HHHHHHHH/.HHHHHH.H/HHHHH/HHHHH/HHHHHH') },
    { id: 'perm', label: '泡麵頭', f: Z(-1, 3, '..HH.HH.HH/.HHHHHHHHH/HHHHHHHHHH/HHHHHHHHHH/HH.H..H.HH/H........H/HH......HH'), bk: 6, sd: Z(-1, 3, '.HH.HH.H/HHHHHHHHH/HHHHHHHHHH/HHHHHHHHHH/HHHHHHH.H/HHHHH/HHHHH/HHH') },
    { id: 'ahoge', label: '呆毛', f: Z(-1, 4, '....HH../...H..../.HHHHHH./HHHHHHHH/HHH.H.HH/H......H'), bk: 5, sd: Z(-1, 4, '...HH/..H/.HHHHHH./HHHHHHHH/HHHHHH.H/HHH/HH') },
    { id: 'sidetail', label: '側馬尾', f: Z(1, 4, '.HHHHHH./HHHHHHHH/HHHH...H'), b: Z(2, 12, 'rHH/.HH/.HH/.HH/..H/..H'), bk: 5, bb: Z(2, 1, 'HHr/HH/HH/HH/H/H'), sd: Z(1, 4, '.HHHHHH./HHHHHHHH/HHHHHH/HHH/HH'), sdb: Z(3, 2, 'Hr/HH/HH/H') }
  );
  HATS.push(
    { id: 'newsboy', label: '報童帽', dc: 'khaki', f: Z(0, 3, '...AAAA.../.AAAAAAAA./AAAAAAAAAA'), cut: 2, a: [K(12, 9, 'aaaaaaaaaaaaaaaaaaaaaaaa/.aaaaaaaaaaaaaaaaaaaaaa.')], sd: Z(0, 3, '..AAAAA/.AAAAAAAA/AAAAAAAAAaa') },
    { id: 'cowboy', label: '牛仔帽', dc: 'u', dc2: 'k', f: Z(-2, 1, '....AA..AA..../....AAAAAA..../....BBBBBB..../A...AAAAAA...A/AAAAAAAAAAAAAA'), cut: 2, sd: Z(-2, 2, '...AAAAAA/...AAAAAA/...BBBBBB/A..AAAAAA..A/AAAAAAAAAAAA') },
    { id: 'straw', label: '草帽', dc: 'sand', dc2: 'r', f: Z(-1, 2, '....AAAA..../...AAAAAA.../...BBBBBB.../AAAAAAAAAAAA'), cut: 2, a: [K(17, -1, 'a..a..a..a'), K(8, 7, 'a...a...a...a...a...a...a...a...a')], sd: Z(-1, 2, '....AAAA/...AAAAAA/...BBBBBB/AAAAAAAAAAAA') },
    { id: 'sunvisor', label: '遮陽帽', dc: 'w', f: Z(2, 4, 'AAAAAAAA/.aaaaaa.'), cut: -9, back: Z(2, 4, 'AAAAAAAA'), sd: Z(2, 4, 'AAAAAAAAaaa') },
    { id: 'sweat', label: '運動頭帶', dc: 'r', dc2: 'w', f: Z(2, 4, 'AAABBAAA'), cut: -9, back: Z(2, 4, 'AAAAAAAA'), sd: Z(2, 4, 'AAAAAAAA') },
    { id: 'bow', label: '蝴蝶結', dc: 'm', dc2: 'wine', f: Z(-1, 8, 'AA.AA/AABAA/AA.AA'), cut: -9, back: Z(-1, 3, 'AA.AA/AABAA/AA.AA'), sd: Z(-1, 5, 'AA.AA/AABAA/AA.AA') },
    { id: 'cat', label: '貓耳', dc: 'k', dc2: 'pink', f: Z(-1, 4, 'A......A/AB....BA/.AAAAAA.'), cut: -9, back: Z(-1, 4, 'A......A/AA....AA/.AAAAAA.'), sd: Z(-1, 6, '.A./ABA/AAA') },
    { id: 'bunny', label: '兔耳', dc: 'w', dc2: 'pink', f: Z(-3, 5, 'AA..AA/AB..BA/AB..BA/AA..AA/AAAAAA'), cut: -9, back: Z(-3, 5, 'AA..AA/AA..AA/AA..AA/AA..AA/AAAAAA'), sd: Z(-3, 6, 'AA/AB/ABA/AAA/.AA') },
    { id: 'frog', label: '青蛙帽', dc: 'n', dc2: 'w', f: Z(-1, 3, '.AA....AA./.BkA..AkB./.AAAAAAAA./.AAAAAAAA./.A......A.'), cut: 3, back: Z(-1, 3, '.AA....AA./.AAA..AAA./.AAAAAAAA./.AAAAAAAA./.AAAAAAAA.'), sd: Z(-1, 4, '...AA/...ABk/.AAAAAA./AAAAAAAA/AAAAA') },
    { id: 'helmet', label: '安全帽', dc: 'w', dc2: 'c', f: Z(-1, 3, '..AAAAAA../.AAABBAAA./AAAABBAAAA/AAAABBAAAA/AA......AA/A........A'), cut: 3, back: Z(-1, 3, '..AAAAAA../.AAABBAAA./AAAABBAAAA/AAAABBAAAA/AAAABBAAAA/.AAAAAAAA.'), sd: Z(-1, 3, '..AAAAAA/.AAAAAAAA/ABBBBBBBBA/AAAAAAAAAA/AAAAAA/AAAAA/.AA') },
    { id: 'sleep', label: '睡帽', dc: 'sky', dc2: 'w', f: Z(-1, 4, '...AAA../.AAAAAAA/AAAAAAAAA/BBBBBBBBA/........BB'), cut: 2, back: Z(-1, 2, '....AAA./..AAAAAAA/.AAAAAAAAA/.ABBBBBBBB/BB'), sd: Z(-1, 3, '..AAA/.AAAAAA/AAAAAAAAA/ABBBBBBBB/BB') },
    { id: 'trapper', label: '毛毛耳帽', dc: 'u', dc2: 'cream', f: Z(0, 3, '..AAAAAA../.AAAAAAAA./.BBBBBBBB./BB......BB/BB......BB/BB......BB'), cut: 3, back: Z(0, 3, '..AAAAAA../.AAAAAAAA./.AAAAAAAA./.AAAAAAAA./BB......BB/BB......BB'), sd: Z(0, 4, '.AAAAAA./AAAAAAAA/AAABBBBB/ABBBB/.BBB/.BBB') },
    { id: 'bowler', label: '圓頂禮帽', dc: 'k', dc2: 'd', f: Z(-1, 3, '...AAAA.../..AAAAAA../..BBBBBB../AAAAAAAAAA'), cut: 2, sd: Z(-1, 3, '...AAAA/..AAAAAA/..BBBBBB/AAAAAAAAAA') },
    { id: 'flower', label: '花圈', dc: 'm', dc2: 'y', f: Z(1, 4, '.A.B.A../BnAnBnAn'), cut: -9, sd: Z(1, 4, '..A.B.A./AnBnAnBn') },
    { id: 'propel', label: '竹蜻蜓帽', dc: 'r', dc2: 'y', f: Z(-2, 3, 'cccc..mmmm/....kk..../...AABB.../..AABBAA../.AABBAABB.'), cut: 2, sd: Z(-2, 3, 'cccc.mmmm/....kk/...AABB/..AABBAA/.AABBAABB') },
    { id: 'halo', label: '光環', dc: 'y', f: Z(-3, 5, '.AAAA./A....A/.AAAA.'), cut: -9, sd: Z(-3, 6, '.AAA./A...A/.AAA.') },
    { id: 'gphones', label: '金耳機', lock: 'needle', f: Z(0, 2, '...gggggg.../..g......g../.g........g./yy........yy/yy........yy'), cut: -9, a: [K(17, 0, 'yyy'), K(7, 10, 'w'), K(37, 10, 'w')], sd: Z(0, 4, '.ggg/..g/.yyy/yygyy/.yyy') },
    { id: 'price', label: '標價牌', lock: 'skip', f: Z(-1, 8, '.k../oooo/oooo/oooo'), cut: -9, a: [K(24, 0, '............/....ww..ww../...w.w...w../...ww....w../....ww...w../...w.w...w../...ww....w../............')], back: Z(-1, 4, '..k./oooo/oooo/oooo'), sd: Z(-1, 6, '.k../oooo/oooo/oooo') },
    { id: 'ghat', label: '金禮帽', lock: 'boss', f: Z(-2, 3, '..gggggg../..gggggg../..gggggg../..kkkkkk../gggggggggg'), cut: 2, a: [K(17, -5, 'yy/yy/yy/y./yy/y./y.'), K(29, -5, 'w/w/.'), K(11, 6, 'yyyyyyyyyyyyyyyyyyyyyyyyyy')], ab: [K(17, -5, 'yy/yy/yy/y./yy/y.'), K(11, 6, 'yyyyyyyyyyyyyyyyyyyyyyyyyy')], sd: Z(-2, 3, '..gggggg/..gggggg/..gggggg/..kkkkkk/gggggggggg') }
  );
  // 眼鏡：鏡片 7×6，左 x16、右 x25；側面一片 x28
  function lens(s, y, bridge) { return [K(16, y, s), K(25, y, s.split('/').map(function (r) { return r.split('').reverse().join(''); }).join('/')), K(23, y + 2, bridge || 'GG')]; }
  function lensS(s, y, ch) { return [K(28, y, s), K(20, y + 2, (ch || 'G').repeat(8))]; }
  [['heart', '愛心墨鏡', 'm', '.GG.GG./GGGGGGG/GwGGGGG/.GGGGG./..GGG../...G...', 11], ['star', '星星墨鏡', 'y', '...G.../..GGG../GGGGGGG/.GwGGG./.GG.GG./.G...G.', 11], ['aviator', '飛行員墨鏡', 'char', 'ggggggg/gGGGGGg/gGwGGGg/gGGGGGg/.ggggg.', 11, 'gg'],
   ['lennon', '小圓墨鏡', 'b', '.ggggg./gGGGGGg/gGwGGGg/gGGGGGg/.ggggg.', 11, 'gg'], ['big', '粗黑框', 'k', 'GGGGGGG/GG...GG/G.....G/GG...GG/GGGGGGG', 11, 'GG', 1], ['cateye', '貓眼框', 'r', 'GGGGGGG/.G...G./.G...G./.GGGGG.', 11, 'GG', 1], ['goggles', '蛙鏡', 'c', '.kkkkkk/kGGGGGk/kGwGGGk/kGGGGGk/.kkkkk.', 11, 'kk']
  ].forEach(function (q) { GLASSES.push({ id: q[0], label: q[1], dc: q[2], a: lens(q[3], q[4], q[5]), as: lensS(q[3], q[4], q[5] && q[5].charAt(0)), eye: q[6] }); });
  GLASSES.push(
    { id: 'threed', label: '3D 眼鏡', dc: 'r', a: [K(15, 11, 'wwwwwwwwwwwwwwwwww/wGGGGGGwwwwccccccw/wGGGGGGw..wccccccw/wGGGGGGw..wccccccw/wwwwwwww..wwwwwwww')], as: [K(20, 11, 'wwwwwwwwwwwwwwww/........wccccccw/........wccccccw/........wwwwwwww')] },
    { id: 'shield', label: '面罩', dc: 'c', a: [K(11, 10, 'kkkkkkkkkkkkkkkkkkkkkkkkkk/kGGGGGwwwGGGGGGGGGGGGGGGGk/kGGGGwwwGGGGGGGGGGGGGGwwGk/kGGGwwwGGGGGGGGGGGGGGwwGGk/kkkkkkkkkkkkkkkkkkkkkkkkkk')], as: [K(18, 10, 'kkkkkkkkkkkkkkkkkkk/kkkkGGGGGwwwGGGGGGk/kkkkGGGGwwwGGGGGGGk/kkkkGGGwwwGGGGGGGGk/kkkkkkkkkkkkkkkkkkk')] },
    { id: 'patch', label: '眼罩', dc: 'k', a: [K(12, 9, 'GG/..GGG/.....GGG/........GGG/...........GGG'), K(25, 11, 'GGGGGGG/GGGGGGG/GGGGGGG/.GGGGG./..GGG..'), K(32, 11, 'GGGG')], as: [K(28, 11, 'GGGGGGG/GGGGGGG/GGGGGGG/.GGGGG./..GGG..'), K(12, 11, 'GGGGGGGGGGGGGGGG')], eye: 1 },
    { id: 'half', label: '半邊眼鏡', lock: 'buyer', dc: 'y', a: [K(15, 10, 'yyyyyyyyy/ykkkkkkky/yk.....ky/yk.....ky/yk.....ky/ykkkkkkky/yyyyyyyyy'), K(24, 12, 'yyy/..y/..y')], as: [K(27, 10, 'yyyyyyyy/ykkkkkky/yk....ky/yk....ky/yk....ky/ykkkkkky/yyyyyyyy'), K(20, 12, 'yyyyyyy')], eye: 1 }
  );
  GLASSES.forEach(function (g) { if (/^(classic|round|square|browline)$/.test(g.id)) g.eye = 1; });
  FACIAL.push(
    { id: 'walrus', label: '海象鬍', f: Z(5, 5, 'FFFFFF/F....F'), sd: Z(5, 9, 'FFF/F') },
    { id: 'curl', label: '翹鬍子', a: [K(15, 13, 'FF..............FF/FF..............FF/FFFFFFFFFFFFFFFFFF/.FFFFFFFFFFFFFFFF./...FFFFF..FFFFF...')], as: [K(25, 13, '.......FF/FF.....FF/FFFFFFFFF/.FFFFFFFF/..FFFFF..')] },
    { id: 'big', label: '大鬍子', f: Z(5, 4, 'F......F/FFFFFFFF/.FFFFFF./..FFFF..'), sd: Z(5, 7, 'F.FFF/FFFFF/.FFFF/..FF') },
    { id: 'soul', label: '下巴一撮', a: [K(22, 18, 'FFFF/.FF.')], as: [K(31, 18, 'FFF/FF')] },
    { id: 'chops', label: '絡腮鬢角', f: Z(4, 4, 'F......F/FF....FF/.F....F.'), sd: Z(3, 7, 'F/FF/FF') }
  );
  var T5 = 'TTTTTTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT', S5 = 'TTTTTT/TTTTTT/TTTTTT/TTTTTT/TTTTTT';
  ['tee', 'tank', 'hoodie', 'sweater'].forEach(function (id) { TOPS.forEach(function (t) { if (t.id === id) t.pr = 1; }); });
  TOPS.push(
    { id: 'longtee', label: '長袖 T', dc: 'w', sl: 2, pr: 1, f: Z(7, 4, T5), sd: Z(7, 5, S5) },
    { id: 'raglan', label: '棒球 T', dc: 'w', dc2: 'b', sl: 2, arm: 'U', pr: 1, f: Z(7, 4, 'UTTTTTTU/TTTTTTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT'), sd: Z(7, 5, 'UUTTTT/TTTTTT/TTTTTT/TTTTTT/TTTTTT') },
    { id: 'polo', label: 'POLO 衫', dc: 'n', dc2: 'w', sl: 1, f: Z(7, 4, 'TUUUUUUT/TTTwTTTT/TTTkTTTT/TTTTTTTT/TTTTTTTT'), back: Z(7, 4, 'TUUUUUUT/TTTTTTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT'), sd: Z(7, 5, 'TTUUUU/TTTTTk/TTTTTT/TTTTTT/TTTTTT') },
    { id: 'crop', label: '短版上衣', dc: 'm', sl: 1, f: Z(7, 4, 'TTTTTTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT/ssssssss'), sd: Z(7, 5, 'TTTTTT/TTTTTT/TTTTTT/TTTTTT/ssssss') },
    { id: 'turtle', label: '高領毛衣', dc: 'char', dc2: '~', sl: 2, pr: 1, f: Z(7, 4, 'TUUUUUUT/TTTTTTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT'), sd: Z(7, 5, 'TUUUUU/TTTTTT/TTTTTT/TTTTTT/TTTTTT') },
    { id: 'hawaii', label: '花襯衫', dc: 'teal', dc2: 'w', sl: 1, f: Z(7, 4, 'TTTssTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT'), back: 'plain', a: [K(12, 21, 'U......................U/UU..y..............y..UU/U...................U../......U......U...UyU.../.....UyU....U.U...U..../......U....U.y.U......../y...........U.U......../....U........U.....U.../...UyU............UyU../....U...U........U.U.../.......UyU...U........./........U...UyU....U.../..U..........U....UyU../.UyU..............U..../..U.....................')], ab: '=', as: [K(15, 21, 'U.....y......./UU...U.U..U.../U.....U..UyU../..........U.../...U........../..UyU......y../...U...U....../......UyU..U../.......U..UyU./...........U../..U.........../.UyU...U....../..U...UyU...../.......U......')], sd: Z(7, 5, 'TTTTTs/TTTTTT/TTTTTT/TTTTTT/TTTTTT') },
    { id: 'sailor', label: '水手服', dc: 'w', dc2: 'navy', sl: 1, f: Z(7, 4, 'UUTTTTUU/TUUrrUUT/TTTrrTTT/TTTTTTTT/TTTTTTTT'), back: Z(7, 4, 'UUUUUUUU/UUUUUUUU/TTTTTTTT/TTTTTTTT/TTTTTTTT'), sd: Z(7, 5, 'UUUUTT/UUUTrT/TTTTTr/TTTTTT/TTTTTT') },
    { id: 'knitvest', label: '針織背心', dc: 'forest', dc2: 'w', sl: 2, arm: 'U', f: Z(7, 4, 'TTUUUUTT/TTTUUTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT'), back: 'plain', sd: Z(7, 5, 'TTTTUU/TTTTTU/TTTTTT/TTTTTT/TTTTTT') },
    { id: 'cardigan', label: '開襟衫', dc: 'lavender', dc2: 'g', sl: 2, f: Z(7, 4, 'TTwwwwTT/TTwwwwTT/TTTwwTTT/TTTUTTTT/TTTUTTTT'), back: 'plain', sd: Z(7, 5, 'TTTTww/TTTTww/TTTTTw/TTTTTU/TTTTTT') },
    { id: 'track', label: '運動外套', dc: 'n', dc2: 'w', sl: 2, f: Z(7, 4, 'UUTTTTUU/TTTTwTTT/TTTTwTTT/TTTTwTTT/TTTTwTTT'), back: Z(7, 4, 'UUTTTTUU/TTTTTTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT'), sd: Z(7, 5, 'UUUTTT/TTTTTw/TTTTTw/TTTTTw/TTTTTw') },
    { id: 'vest', label: '牛仔背心', dc: 'denim', dc2: 'w', sl: 1, arm: 'U', f: Z(7, 4, 'TTUUUUTT/TTUUUUTT/TTUUUUTT/TTUUUUTT/TTUUUUTT'), back: 'plain', a: [K(13, 25, 'qqqqq/q...q/qqqqq'), K(31, 24, '.yy/yyy/yy.')], sd: Z(7, 5, 'TTTTUU/TTTTUU/TTTTUU/TTTTUU/TTTTUU') },
    { id: 'leather', label: '皮衣', dc: 'k', dc2: 'e', sl: 2, f: Z(7, 4, 'TTUwwUTT/TTTUwTTT/TTTTUTTT/TTTTUTTT/TTTTUTTT'), back: 'plain', a: [K(13, 22, 'e.e.e/.e.e.'), K(30, 22, 'e.e.e/.e.e.'), K(14, 31, 'eeee'), K(30, 31, 'eeee')], ab: [K(13, 22, 'e.e.e.e.e.e.e.e.e.e.e.e'), K(16, 27, 'e..............e/.e............e./..e..........e..')], as: [K(15, 22, 'e.e.e.e/.e.e.e.'), K(18, 31, 'eeee')], sd: Z(7, 5, 'TTTTUw/TTTTTw/TTTTTU/TTTTTU/TTTTTU') },
    { id: 'varsity', label: '棒球外套', dc: 'wine', dc2: 'cream', sl: 2, arm: 'U', f: Z(7, 4, 'TTUwwUTT/TTTwwTTT/TTTUUTTT/TTTUUTTT/UUUUUUUU'), back: Z(7, 4, 'TTTTTTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT/UUUUUUUU'), sd: Z(7, 5, 'TTTTUw/TTTTTw/TTTTTU/TTTTTU/UUUUUU') },
    { id: 'puffer', label: '羽絨外套', dc: 'coral', dc2: '~', sl: 2, f: Z(7, 3, '.TTTTTTTT./.UUUUUUUU./.TTTTTTTT./.UUUUUUUU./.TTTTTTTT.'), a: [K(23, 21, 'kk/kk/kk/kk/kk/kk/kk/kk/kk/kk/kk/kk/kk/kk/kk')], sd: Z(7, 5, 'TTTTTT/UUUUUU/TTTTTT/UUUUUU/TTTTTT'), as: [K(32, 21, 'k/k/k/k/k/k/k/k/k/k/k/k/k/k/k')] },
    { id: 'sequin', label: '亮片上衣', dc: 'silver', sl: 1, f: Z(7, 4, 'TTssssTT/TTTssTTT/TTTTTTTT/TTTTTTTT/TTTTTTTT'), back: 'plain', a: [K(12, 21, 'w..q................w../..............q......q.q/.q..w............w....../......q........q....w../w..q.....w..q......q..../....w..q......w..q....w./.q......w..q......w...../...w..q......w..q....q../q......w...q......w....w/..w..q......w..q......../......w..q......w..q.w../.q..q......w..q......q../...w......q......w....../q......w......q....q.w../..q..q......w......w....')], ab: [K(12, 21, 'w..q......w...q.....w../......w......q......q.q./.q..w......q.....w....../......q..w.....q....w../w..q.....w..q......q..../....w..q......w..q....w./.q......w..q......w...../...w..q......w..q....q../q......w...q......w....w/..w..q......w..q......../......w..q......w..q.w..')], as: [K(15, 21, 'w..q....w./....w..q../.q....w..q.w/...w....q./w....q..w..q/..q.w....q/.w....q..w/...q..w.../q....w..q.w/..w..q..../....w..q.w')], sd: Z(7, 5, 'TTTTss/TTTTTs/TTTTTT/TTTTTT/TTTTTT') },
    { id: 'pads', label: '墊肩外套', dc: 'pink', dc2: 'w', sl: 2, f: Z(7, 2, 'TTTTUUUUTTTT/..TTTUUTTT../..TTTUUTTT../..TTTTTTTT../..TTTTTTTT..'), back: Z(7, 2, 'TTTTTTTTTTTT/..TTTTTTTT../..TTTTTTTT../..TTTTTTTT../..TTTTTTTT..'), a: [K(23, 30, 'gg/gg')], sd: Z(7, 4, 'TTTTTUU/.TTTTTU/.TTTTTU/.TTTTTT/.TTTTTT') },
    { id: 'tux', label: '燕尾服', dc: 'k', dc2: 'w', sl: 2, f: Z(7, 4, 'TTUrrUTT/TTTUUTTT/TTTUUTTT/TTTUUTTT/TTTUUTTT'), back: 'plain', a: [K(23, 25, 'k/./././k/./././k')], sd: Z(7, 5, 'TTTTUr/TTTTUU/TTTTTU/TTTTTU/TTTTTU') },
    { id: 'parade', label: '儀隊服', dc: 'r', dc2: 'y', sl: 2, f: Z(7, 4, 'UTTTTTTU/TUUUUUUT/TTTTTTTT/TUUUUUUT/TTTTTTTT'), back: 'plain', a: [K(12, 21, 'yyyy................yyyy/y.y.y..............y.y.y'), K(23, 22, 'yy/../../../yy/yy/../../../yy/yy')], sd: Z(7, 5, 'UUTTTT/TTTUUU/TTTTTT/TTTUUU/TTTTTT') },
    { id: 'club', label: '社團外套', lock: 'already', sl: 2, arm: 'w', f: Z(7, 4, 'nnywwynn/nnnwwnnn/nnnyynnn/nnnyynnn/yyyyyyyy'), back: Z(7, 4, 'nnnnnnnn/nnnnnnnn/nnnnnnnn/nnnnnnnn/yyyyyyyy'), a: [K(29, 24, 'yyyy./yy.yy/yy.yy/yy.yy/yyyy.')], ab: [K(19, 23, 'yyyyyyyy../yyy..yyyy./yyy...yyy./yyy...yyy./yyy...yyy./yyy..yyyy./yyyyyyyy..')], sd: Z(7, 5, 'nnnnyw/nnnnnw/nnnnny/nnnnny/yyyyyy') },
    { id: 'labeltee', label: '地下廠牌 T', lock: 'label', sl: 1, arm: 'k', f: Z(7, 4, T5.replace(/T/g, 'k')), a: [K(18, 22, '....pppp..../..pppppppp../.pppppppppp./.pppwwwwppp./ppppwkkwpppp/ppppwkkwpppp/.pppwwwwppp./.pppppppppp./..pppppppp../....pppp..../............/.ww.w.ww.ww.')], ab: [K(15, 24, 'ww.ww.w.www.w.ww.w')], as: [K(29, 24, 'pppp/pppp/ppww/ppww/pppp/pppp')], sd: Z(7, 5, S5.replace(/T/g, 'k')) }
  );
  // 褲裙：側面＝站、跨步兩張
  function lg(st, sr) { return [Z(12, 3, st), Z(12, 3, sr)]; }
  var ST = '..LLLLLL/...LLLL/...SSSSS', SR = '..LLLLLL/..LL..LL/.SSS..SSS';
  BOTTOMS.push(
    { id: 'baggy', label: '垮褲', dc: 'khaki', f: Z(12, 3, 'LLLLLLLLLL/LLLL..LLLL'), a: [K(10, 40, 'lllllllllll......lllllllllll')], legs: lg('..LLLLLL/..LLLLLL/...SSSSS', '..LLLLLL/.LLLL.LLL/.SSS..SSS') },
    { id: 'bell', label: '喇叭褲', dc: 'w', f: Z(12, 4, 'LLLLLLLL/LLL..LLL'), flare: 1, legs: lg(ST, SR) },
    { id: 'cargo', label: '工裝褲', dc: 'moss', f: Z(12, 4, 'LLLLLLLL/LLL..LLL'), a: [K(12, 37, 'lllll..............lllll/l...l..............l...l/lllll..............lllll/l...l..............l...l')], as: [K(20, 37, 'lllll/l...l/lllll/l...l')], legs: lg(ST, SR) },
    { id: 'trackp', label: '運動褲', dc: 'navy', f: Z(12, 4, 'LLLLLLLL/LLL..LLL'), a: [K(12, 36, 'w.w..................w.w/w.w..................w.w/w.w..................w.w/w.w..................w.w/w.w..................w.w/w.w..................w.w')], ab: '=', as: [K(22, 36, 'w.w/w.w/w.w/w.w/w.w/w.w')], legs: lg(ST, SR) },
    { id: 'leatherp', label: '皮褲', dc: 'k', f: Z(12, 4, 'LLLLLLLL/LLL..LLL'), a: [K(14, 36, 'e...............e/e...............e/.e.............e./.................e/.e...............')], ab: '=', as: [K(20, 36, 'e/e/.e/.e')], legs: lg(ST, SR) },
    { id: 'capri', label: '七分褲', dc: 'cream', f: Z(12, 4, 'LLLLLLLL/LLL..LLL'), a: [K(12, 40, 'ssssssssssssssssssssssss/ssssssssssssssssssssssss')], ab: '=', as: [K(12, 40, 'ssssssssssssssssssssssss/ssssssssssssssssssssssss')], legs: lg(ST, SR) },
    { id: 'tights', label: '褲襪短裙', dc: 'plum', f: Z(12, 4, 'LLLLLLLL/.kk..kk.'), legs: lg('..LLLLLL/...kkkk/...SSSSS', '..LLLLLL/..kk..kk/.SSS..SSS') },
    { id: 'kilt', label: '蘇格蘭裙', dc: 'r', skirt: 1, f: Z(12, 3, '.LLLLLLLL./LLLLLLLLLL'), a: [K(9, 36, 'k....y....k....y....k....y....k'), K(9, 37, 'k....y....k....y....k....y..../kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk/k....y....k....y....k....y..../k....y....k....y....k....y..../yyyyyyyyyyyyyyyyyyyyyyyyyyyyyy')], ab: '=', as: [K(12, 36, 'k....y....k....y....k..../k....y....k....y....k..../kkkkkkkkkkkkkkkkkkkkkkkk/k....y....k....y....k..../k....y....k....y....k..../yyyyyyyyyyyyyyyyyyyyyyyy')], legs: lg('..LLLLLL/.LLLLLLLL/...SSSSS', '..LLLLLL/.LLLLLLLL/.SSS..SSS') },
    { id: 'tutu', label: '澎澎裙', dc: 'pink', skirt: 1, f: Z(12, 2, '.LLLLLLLLLL./LLLLLLLLLLLL'), a: [K(6, 36, '......l......w......l......w......l./..l......w......l......w......l...../..........l......w......l......w..../.w....l......w......l......w......l./....w......l......w......l......w.../l.....w......l......w......l......w.')], ab: '=', as: [K(9, 36, '......l......w......l......w/..l......w......l......w..../..........l......w......l.../.w....l......w......l....../....w......l......w......l..')], legs: lg('.LLLLLLLL/LLLLLLLLLL/...SSSSS', '.LLLLLLLL/LLLLLLLLLL/.SSS..SSS') }
  );
  NECKS.push(
    { id: 'tie', label: '領帶', dc: 'r', a: [K(22, 21, 'NNNN/.NN./.NN./NNNN/NNNN/NNNN/NNNN/NNNN/NNNN/.NN.')], as: [K(30, 21, 'NNN/.NN/.NN/NNN/NNN/NNN/NNN/.NN')] },
    { id: 'kerchief', label: '領巾', dc: 'r', a: [K(15, 21, 'NNNNNNNNNNNNNNNNNN/.NNwNNNNwNNNNwNNN./...NNNNNNNNNNNN.../.....NNwNNwNN...../.......NNNN......./........NN........')], ab: [K(15, 21, 'NNNNNNNNNNNNNNNNNN/.NNNNNNNNNNNNNNNN.')], as: [K(18, 21, 'NNNNNNNNNNNNNNN/.NNNwNNNNwNNNNN/......NNNNNNNNN/.........NNwNN./...........NN..')] },
    { id: 'choker', label: '頸圈', dc: 'k', a: [K(15, 21, 'NNNNNNNNNNNNNNNNNN/NNNNNNNNNNNNNNNNNN/........yy......../........yy........')], ab: [K(15, 21, 'NNNNNNNNNNNNNNNNNN/NNNNNNNNNNNNNNNNNN')], as: [K(17, 21, 'NNNNNNNNNNNNNNNN/NNNNNNNNNNNNNNNN/.............yy')] },
    { id: 'pearls', label: '珍珠項鍊', dc: 'w', a: [K(14, 21, 'N..................N/.N................N./..N..............N../...NN..........NN.../.....N.NN..NN.N...../......N..NN..N......')], as: [K(24, 21, 'N......../.N......./..N....../...NN..../.....N.NN/......N..')] },
    { id: 'chain', label: '大金鍊', dc: 'g', a: [K(14, 21, 'NN................NN/NNy..............yNN/.NNy............yNN./..NNy..........yNN../...NNNN......NNNN.../.....NNkkkkkkNN...../.......kyyyyk......./.......kyNNyk......./.......kyNNyk......./.......kyyyyk......./.......kkkkkk.......')], ab: [K(14, 21, 'NNNNNNNNNNNNNNNNNNNN')], as: [K(23, 21, 'NN......../NNy......./.NNy....../..NNNN..../....Nkkkkk/.....kyyyk/.....kyNyk/.....kyyyk/.....kkkkk')] },
    { id: 'towel', label: '毛巾', dc: 'w', a: [K(13, 20, 'NNNNNNNNNNNNNNNNNNNNNN/NNNNNNNNNNNNNNNNNNNNNN/NNNNNN..........NNNNNN/.NNNNN..........NNNNN./.NNNNN..........NNNNN./.NNNNN..........NNNNN./.bbbbb..........NNNNN./.NNNNN..........bbbbb./.NNNNN..........NNNNN./................NNNNN.')], ab: [K(13, 20, 'NNNNNNNNNNNNNNNNNNNNNN/NNNNNNNNNNNNNNNNNNNNNN/.NNNNNNNNNNNNNNNNNNNN.')], as: [K(16, 20, 'NNNNNNNNNNNNNNNNN/NNNNNNNNNNNNNNNNN/...........NNNNN./...........NNNNN./...........bbbbb./...........NNNNN.')] },
    { id: 'pass', label: '後台證', dc: 'b', a: [K(17, 21, 'N............N/.N..........N./.N..........N./..N........N../...N......N.../....N....N..../...wwwwwwww.../...wNNNNNNw.../...wwwwwwww.../...wkkwkkkw.../...wwwwwwww.../...wkkkkwww.../...wwwwwwww...')], ab: [K(17, 21, 'NNNNNNNNNNNNNN')], as: [K(24, 21, 'N......../.N......./..N....../...N...../..wwwwwww/..wNNNNNw/..wwwwwww/..wkkkkww/..wwwwwww')] },
    { id: 'pick', label: '彈片項鍊', lock: 'broke', a: [K(16, 21, 'k..............k/.k............k./..k..........k../...k........k.../....kk....kk..../......k..k....../.....yyyyyy...../.....yggggy...../......yggy....../.......yy.......')], as: [K(24, 21, 'k......../.k......./..kk...../....k..../..yyyyy../..ygggy../...yyy.../....y....')] }
  );
  BAGS.push(
    { id: 'guitar', label: '木吉他', dc: 't', dc2: 'u', fb: Z(3, 1, '............QQ/............Q./...........Q../............../............../.M............/MMM.........../MMM.........../.MM...........'), a: [K(12, 21, '.....................uu/...................uu../.................uu..../..............uuu....../............uu........../.........uuu............/.......uu.............../.....uu................./...uu.................../.uu.....................')], back: Z(2, 3, 'QQ......../.Q......../..Q......./...Q....../....Q...../.....MMMM./.....MMMMM/....MkkMMM/....MkkMMM/.....MMMMM/......MMM.'), sd: null, sdb: Z(3, 1, 'QQ/.Q/.Q/.Q/.MM/MMM/MMM/MMM/.MM'), as: [K(18, 21, '............uuu/.........uuu.../......uuu....../...uuu........./uuu............')] },
    { id: 'eguitar', label: '電吉他', dc: 'r', dc2: 'k', fb: Z(3, 1, '............QQ/............QQ/...........Q../............../............../M.M.........../MMM.........../.MM...........'), a: [K(12, 21, '.....................kk/...................kk../.................kk..../..............kkk....../............kk........../.........kkk............/.......kk.............../.....kk................./...kk.................../.kk.....................')], back: Z(2, 3, 'QQ......../QQ......../..Q......./...Q....../....Q.M.../.....MMM.M/.....MwwMM/....MMwwM./.....MMMM./......MM..'), sdb: Z(3, 1, 'QQ/QQ/.Q/.Q/M.M/MMM/MwM/.MM'), as: [K(18, 21, '............kkk/.........kkk.../......kkk....../...kkk........./kkk............')] },
    { id: 'waist', label: '腰包', dc: 'k', dc2: 'd', f: Z(11, 4, 'QQQQMMMQ'), a: [K(24, 34, 'yyyyyyy')], back: Z(11, 4, 'QQQQQQQQ'), sd: Z(11, 5, 'QQQMMM') },
    { id: 'satchel', label: '側背書包', dc: 'choco', dc2: 'u', f: Z(7, 5, 'Q/.Q/..Q/...QMMMM/....MgMM/....MMMM'), back: Z(7, 3, '.......Q/......Q/.....Q/MMMMQ/MMMM/MMMM'), sd: Z(7, 6, 'Q/.Q/..MMMM/..MgMM/..MMMM') },
    { id: 'boombox', label: '手提音響', dc: 'd', dc2: 'k', f: Z(10, 12, 'QQQ/MMMM/QMQM/MMMM'), a: [K(37, 34, 'r.y.c')], back: 'mirror', sd: Z(10, 5, 'QQQQ/MMMM/QMMQ/MMMM') },
    { id: 'wings', label: '翅膀', dc: 'w', fb: Z(5, 0, 'M..............M/MM............MM/MMM..........MMM/.MMM........MMM./..MM........MM..'), back: Z(5, 0, 'M..............M/MMM.M......M.MMM/MMMMMMMMMMMMMMMM/.MMMMMMMMMMMMMM./..MMM.MMMM.MMM../...M...MM...M...'), sdb: Z(5, 0, '.M/MMM/MMMMMM/.MMMMM/..MMMM') },
    { id: 'cape', label: '披風', dc: 'wine', dc2: 'g', fb: Z(7, 2, '.MMMMMMMMMM./MMMMMMMMMMMM/MMMMMMMMMMMM/MMMMMMMMMMMM/MMMMMMMMMMMM/MMMMMMMMMMMM/MMMMMMMMMMMM'), f: Z(7, 4, 'MMQ..QMM'), back: Z(7, 2, '.MMMMMMMMMM./MMMMMMMMMMMM/MMMMMMMMMMMM/MMMMMMMMMMMM/MMMMMMMMMMMM/MMMMMMMMMMMM/MMMMMMMMMMMM'), sd: Z(7, 5, 'MMMMQ'), sdb: Z(7, 2, '..MM/.MMM/.MMM/.MMM/MMMM/MMMM/MMMM') },
    { id: 'camera', label: '底片相機', lock: 'copycat', a: [K(15, 21, 'u................u/.u..............u./..u............u../...u..........u.../....u........u..../...kkkkkkkkkkkk.../...eeewweeeekke.../...kkkkbbbkkkkk.../...kkkbccwbkkkk.../...kkkbcccbkkkk.../...kkkkbbbkkkkk...')], ab: [K(15, 21, 'uuuuuuuuuuuuuuuuuu')], as: [K(24, 21, 'u......../.u......./..u....../...kkkkkk/...eeewwe/...kkkbbb/...kkkbcc/...kkkbbb')] }
  );
  // ---- 新的分類
  // 眼睛：正面左 x18、右 x27（列 4＝y12）；e＝[左, 右]，沒有右＝左右翻；側面用右眼那張（x30）
  // 店主 2026-12-27「笑臉不好看 風格差太多」：臉上每一筆至少 2 格粗，跟原本 3×3 的方塊眼同一種份量，不用 1 格細線
  var EYES = [
    { id: 'dot', label: '豆豆眼' },
    { id: 'big', label: '水汪汪', e: [0, 0, 'EEE/EwE/EEE/EEE'] },
    { id: 'round', label: '大眼睛', e: [-1, 0, 'EEEE/EwwE/EwwE/EEEE'], same: 1 },
    { id: 'lash', label: '長睫毛', e: [-2, -1, 'EE.../EEEEE/..EEE/..EEE'] },
    { id: 'side', label: '斜眼看', e: [-1, 0, 'wwEEE/wwEEE/wwEEE'], same: 1 },
    { id: 'smile', label: '笑瞇瞇', e: [-1, 1, '.EEE./EEEEE'] },
    { id: 'shut', label: '閉眼聽', e: [-1, 1, 'EEEEE/.EEE.'] },
    { id: 'line', label: '瞇瞇眼', e: [-1, 1, 'EEEEE/EEEEE'] },
    { id: 'half', label: '半睜', e: [0, 0, 'jjj/EEE/EEE'] },
    { id: 'mad', label: '不服氣', e: [-1, -1, 'EE.../EEEE./.EEE./.EEE.'] },
    { id: 'sad', label: '委屈', e: [-1, -1, '...EE/.EEEE/.EEE./.EEE.'] },
    { id: 'wink', label: '眨一隻', e: [0, 0, 'EEE/EEE/EEE'], r: [-1, 1, 'EEEEE/EEEEE'] },
    { id: 'shine', label: '眼睛發亮', e: [-1, -1, 'EwwEE/EwwEE/EEEEE/EEEEE/.EEE.'], same: 1 },
    { id: 'star', label: '星星眼', e: [-1, -1, '..oo../oooooo/.oooo./oo..oo'] },
    { id: 'love', label: '愛心眼', e: [-1, -1, 'mm.mm/mmmmm/mmmmm/.mmm.'] },
    { id: 'cross', label: '昏頭眼', e: [-1, -1, 'EE.EE/EEEEE/.EEE./EEEEE/EE.EE'] },
    { id: 'tired', label: '沒睡飽', e: [0, 0, 'jjj/EEE/EEE/jjj'] },
    { id: 'tear', label: '淚汪汪', e: [0, 0, 'EEE/EEE/EEE/.cc/.cc/.cc'] }
  ];
  var BROWS = [
    { id: 'none', label: '沒有' }, { id: 'thin', label: '短眉', e: [0, -2, 'HHHH/HHHH'] }, { id: 'thick', label: '粗眉', e: [-2, -2, 'HHHHHH/HHHHHH'] }, { id: 'arch', label: '挑一邊', e: [0, -2, '...'], r: [-1, -2, 'HHHHH/HHHHH'] }, { id: 'angry', label: '倒八字', e: [-1, -2, 'HHH../HHHHH'] },
    { id: 'worry', label: '八字眉', e: [-1, -2, '..HHH/HHHHH'] }, { id: 'cut', label: '斷眉', e: [-1, -2, 'HHHHH/HHHHH'], r: [-1, -2, 'HH.HH/HH.HH'] }, { id: 'uni', label: '一字眉', e: [-1, -2, 'HHHHHHHH/HHHHHHHH'] }
  ];
  // 嘴巴：中線 x24、第 5 列 y15；s＝側面
  var MOUTHS = [
    { id: 'none', label: '沒有' },
    { id: 'smile', label: '微笑', a: [K(21, 16, 'kk..kk/.kkkk.')], as: [K(31, 16, 'kk../.kkk')] },
    { id: 'grin', label: '大笑', a: [K(21, 16, 'wwwwww/.rrrr.')], as: [K(31, 16, 'wwww/.rrr')] },
    { id: 'open', label: '哇', a: [K(22, 15, 'kkkk/kkkk/kkkk')], as: [K(32, 15, 'kkk/kkk/kkk')] },
    { id: 'flat', label: '沒表情', a: [K(21, 16, 'kkkkkk/kkkkkk')], as: [K(31, 16, 'kkkk/kkkk')] },
    { id: 'frown', label: '嘴角往下', a: [K(21, 16, '.kkkk./kk..kk')], as: [K(31, 16, '.kkk/kk..')] },
    { id: 'cat', label: '貓嘴', a: [K(20, 16, 'kk.kk.kk/.kk..kk.')], as: [K(30, 16, 'kk.kk/.kk..')] },
    { id: 'tongue', label: '吐舌頭', a: [K(21, 15, 'kkkkkk/kkkkkk/..mmm./..mmm.')], as: [K(31, 15, 'kkkk/kkkk/.mmm/.mmm')] },
    { id: 'teeth', label: '兔寶寶牙', a: [K(21, 15, 'kkkkkk/kkkkkk/.wwww./.wwww.')], as: [K(31, 15, 'kkkk/kkkk/.www/.www')] },
    { id: 'lips', label: '紅嘴唇', a: [K(21, 16, 'rrrrrr/.rrrr.')], as: [K(31, 16, 'rrrr/.rrr')] },
    { id: 'gum', label: '吹泡泡糖', a: [K(20, 15, '..mmmm../.mmmmmm./mmwwmmmm/mmwwmmmm/mmmmmmmm/.mmmmmm./..mmmm..')], as: [K(34, 14, '..mmm../.mmmmm./mmwwmmm/mmwwmmm/mmmmmmm/.mmmmm./..mmm..')] },
    { id: 'toothpick', label: '叼牙籤', a: [K(21, 16, 'kkkkktttttttt/kkkkktttttttt')], as: [K(31, 16, 'kkkktttttt/kkkktttttt')] }
  ];
  // 臉上的小東西：可以好幾樣一起（存成 'aid+blush'）
  var MARKS = [
    { id: 'blush', label: '腮紅', a: [K(13, 15, '####/####'), K(31, 15, '####/####')], as: [K(24, 15, '###/###')] },
    { id: 'freck', label: '雀斑', a: [K(13, 14, 'uu.../uu.../...uu/...uu'), K(30, 14, '...uu/...uu/uu.../uu...')], as: [K(24, 14, 'uu.../uu.../...uu/...uu')] },
    { id: 'mole', label: '小痣', a: [K(31, 16, 'kk/kk')], as: [K(28, 16, 'kk/kk')] },
    { id: 'aid', label: 'OK 繃', a: [K(29, 15, 'vvttvv/vvttvv/vvttvv')], as: [K(23, 15, 'vvttvv/vvttvv/vvttvv')] },
    { id: 'nose', label: '鼻貼', a: [K(21, 13, 'wwwwww/wwwwww')], as: [K(32, 13, 'wwww/wwww')] },
    { id: 'scar', label: '刀疤', a: [K(30, 9, '.$$/.$$/$$./$$./.$$/.$$/$$./$$.')], as: [K(28, 9, '.$$/.$$/$$./$$./.$$/.$$')] },
    { id: 'paint', label: '應援彩繪', a: [K(12, 14, 'ccccc/ccccc/mmmmm/mmmmm'), K(31, 14, 'ccccc/ccccc/mmmmm/mmmmm')], as: [K(24, 14, 'cccc/cccc/mmmm/mmmm')] },
    { id: 'bolt', label: '閃電彩繪', a: [K(25, 9, '...rrr/..rrr./.rrr../rrrrrr/..rrrr/..rrr./.rrr../.rr...')], as: [K(28, 9, '...rrr/..rrr./.rrr../rrrrrr/..rrrr/..rrr./.rrr..')] },
    { id: 'star', label: '星星貼紙', a: [K(12, 14, '..oo../oooooo/.oooo./oo..oo')], as: [K(23, 14, '..oo../oooooo/.oooo./oo..oo')] },
    { id: 'heart', label: '愛心貼紙', a: [K(31, 14, 'mm.mm/mmmmm/.mmm.')], as: [K(24, 14, 'mm.mm/mmmmm/.mmm.')] },
    { id: 'glit', label: '亮片妝', a: [K(13, 14, 'ww.../ww.mm/...mm'), K(30, 14, '...ww/mm.ww/mm...')], as: [K(24, 14, 'ww.../ww.mm/...mm')] },
    { id: 'sweat', label: '一滴汗', a: [K(32, 8, '.cc./cccc/cwwc/.cc.')], as: [K(18, 8, '.cc./cccc/cwwc/.cc.')] }
  ];
  var MARKN = {}; MARKS.forEach(function (m, i) { MARKN[m.id] = i; });
  var EARS = [
    { id: 'none', label: '沒有' },
    { id: 'stud', label: '耳釘', dc: 'g', a: [K(11, 16, 'V'), K(36, 16, 'V')], as: [K(21, 16, 'V')] },
    { id: 'hoop', label: '圈圈耳環', dc: 'g', a: [K(9, 16, '.VV/V.V/V.V/.V.'), K(36, 16, 'VV./V.V/V.V/.V.')], as: [K(20, 16, 'VVV/V.V/V.V/.V.')] },
    { id: 'bighoop', label: '大圈耳環', dc: 'g', a: [K(7, 16, '..VVV/.V..V/V...V/V...V/.VVV.'), K(36, 16, 'VVV../V..V./V...V/V...V/.VVV.')], as: [K(19, 16, '.VVV./V...V/V...V/V...V/.VVV.')] },
    { id: 'cross', label: '十字耳環', dc: 'e', a: [K(9, 16, '.V./VVV/.V./.V.'), K(36, 16, '.V./VVV/.V./.V.')], as: [K(20, 16, '.V./VVV/.V./.V.')] },
    { id: 'pearl', label: '珍珠耳環', dc: 'w', a: [K(10, 16, 'VV/VV'), K(36, 16, 'VV/VV')], as: [K(21, 16, 'VV/VV')] },
    { id: 'feather', label: '羽毛耳環', dc: 'c', a: [K(36, 16, '.g/VV/VV/VV/VV/V.')], as: [K(20, 16, '.g/VV/VV/VV/VV/V.')] },
    { id: 'buds', label: '無線耳機', dc: 'w', a: [K(10, 13, 'VV/VV/VV/.V/.V'), K(36, 13, 'VV/VV/VV/V./V.')], as: [K(21, 13, 'VVV/VVV/.V/.V/.V')] },
    { id: 'wired', label: '有線耳機', lock: 'man', dc: 'w', a: [K(10, 13, 'VV..........................VV/VV..........................VV/.V..........................V./.V..........................V./.V..........................V./..V........................V../..V........................V../...V......................V.../...VV....................VV.../.....VV................VV...../.......VVV..........VVV......./..........VVVV..VVVV........../..............VV............../..............VV............../..............VV............../.............VVVV............./.............VkkV............./.............VVVV.............')], as: [K(21, 13, 'VVV......./VVV......./.V......../.V......../.V......../.V......../..V......./...VV...../.....VV.../.......V../.......V../.......V..')] },
    { id: 'pen', label: '樂評的紅筆', lock: 'critic', dc: 'r', a: [K(33, 5, '....kk/....rr/...rr./...rr./...rr./..rr../..rr../..rr../.ww.../.k....')], as: [K(16, 9, 'k................/rrrrrrrrrrrr...../..rrrrrrrrrrrrww./...............wk')] }
  ];
  // v162 扭蛋機才有的（店主 2026-12-27「試做後給我看預覽」的 D；cap＝第幾號，放在 save.closet.got）
  HATS.push(
    { id: 'disc', label: '唱片帽', cap: 'cap01', f: Z(0, 1, '...kkkkkkkk.../kkkkkrrrrkkkkk/kkdkkryyrkkdkk/...kkkkkkkk...'), cut: 3, sd: Z(0, 1, '...kkkkkkkk/kkkkkrrrrkkkkk/kkdkkryyrkkdkk/...kkkkkkkk') },
    { id: 'note', label: '音符髮夾', cap: 'cap02', dc: 'y', f: Z(-3, 5, '.AAAAAA/.A....A/AA...AA/AA...AA'), cut: -9, sd: Z(-3, 5, '.AAAAAA/.A....A/AA...AA/AA...AA') },
    { id: 'horn', label: '留聲機喇叭', cap: 'cap03', f: Z(-3, 3, 'gyyyyyyyyg/.gyyyyyyg./..gyyyyg../...gggg...'), cut: -9, sd: Z(-3, 3, 'gyyyyyyyyg/.gyyyyyyg./..gyyyyg../...gggg...') },
    { id: 'catnap', label: '頭上睡一隻貓', cap: 'cap04', f: Z(-2, 2, '.o.o......../.ooooo....oo/.okoko..ooo./.ooooooooooo/.owwoooowwo.'), cut: 1, a: [K(24, -1, 'tt..tt..tt')], back: Z(-2, 2, '........o.o./oo....ooooo./.ooo..ooooo./ooooooooooo./.owwoooowwo.'), sd: Z(-2, 2, '.......o.o/oo....ooooo/.ooo..okoko/ooooooooooo/.owwoooowwo') },
    { id: 'opensign', label: '營業中燈牌', cap: 'cap05', f: Z(-2, 4, 'kkkkkkkk/kcccccck/kcccccck/kkkkkkkk'), cut: 1, a: [K(16, -3, 'www.www.www.w..w/w.w.w.w.w...ww.w/w.w.www.ww..w.ww/w.w.w...w...w..w/www.w...www.w..w')], sd: Z(-2, 4, 'kkkkkkkk/kcccccck/kcccccck/kkkkkkkk') }
  );
  GLASSES.push(
    { id: 'discshade', label: '唱片墨鏡', cap: 'cap06', dc: 'k', a: lens('.kkkkk./kkkkkkk/kkkyykk/kkkyykk/kkkkkkk/.kkkkk.', 10, 'kk'), as: lensS('.kkkkk./kkkkkkk/kkkyykk/kkkyykk/kkkkkkk/.kkkkk.', 10, 'k') },
    { id: 'vushade', label: '音量墨鏡', cap: 'cap07', dc: 'k', a: [K(11, 10, 'kkkkkkkkkkkkkkkkkkkkkkkkkk/kkknn..kkkkkkkkkkkkoo.kkkk/kkknnknnkoo.kkknn.knoo.kkk/kkknnknnkookkknnknnkookkkk/kkknnknnkookkknnknnkookkkk/kkkkkkkkkkkkkkkkkkkkkkkkkk'.replace(/[.]/g, 'k'))], as: [K(18, 10, 'kkkkkkkkkkkkkkkkkkk/kkkkkkkkkkkkkkookkk/kkkkkkkknnkkkkookkk/kkkkkkkknnknnkookkk/kkkkkkkknnknnkookkk/kkkkkkkkkkkkkkkkkkk')] }
  );
  TOPS.push(
    { id: 'eqtee', label: '音量條 T', cap: 'cap08', sl: 1, arm: 'k', f: Z(7, 4, T5.replace(/T/g, 'k')), a: [K(14, 22, '.........rr........./.........rr........./..................../...yy....yy....yy.../...yy.yy.yy....yy.../..................../nn.nn.nn.nn.nn.nn.../nn.nn.nn.nn.nn.nn.nn/..................../nn.nn.nn.nn.nn.nn.nn/nn.nn.nn.nn.nn.nn.nn')], as: [K(25, 23, 'nn.rr.yy/nn.yy.yy/......../nn.nn.nn/nn.nn.nn/......../nn.nn.nn/nn.nn.nn')], sd: Z(7, 5, S5.replace(/T/g, 'k')) },
    { id: 'tapetee', label: '卡帶 T', cap: 'cap09', dc: 'o', sl: 1, f: Z(7, 4, T5), a: [K(15, 22, 'kkkkkkkkkkkkkkkkkk/kwwwwwwwwwwwwwwwwk/kwrrrrrrrrrrrrrrwk/kwwwwwwwwwwwwwwwwk/kwwkkkwwwwwwkkkwwk/kwwkwkwwwwwwkwkwwk/kwwkkkwwwwwwkkkwwk/kwwwwwwwwwwwwwwwwk/kkkkeeeeeeeeeekkkk/kkkkkkkkkkkkkkkkkk')], as: [K(26, 23, 'kkkkkkkk/kwwwwwwk/krrrrrrk/kwwkkwwk/kwwkkwwk/kwwwwwwk/kkkkkkkk')], sd: Z(7, 5, S5) }
  );
  NECKS.push(
    { id: 'adapter', label: '轉接頭項鍊', cap: 'cap10', dc: 'y', a: [K(15, 21, 'kk..............kk/.kk............kk./..kk..........kk../...kk..NNNN..kk.../....kkNNNNNNkk..../......NNkkNN....../......NkkkkN....../......NNkkNN....../......NNNNNN....../.......NNNN.......')], as: [K(24, 21, 'kk......./.kk....../..kkNNNN./...NNNNNN/...NNkkNN/...NNNNNN/....NNNN.')] }
  );
  BAGS.push(
    { id: 'discpack', label: '唱片背包', cap: 'cap11', dc: 'k', dc2: 'r', fb: Z(4, 0, '...MMMMMMMMMM.../.MMMMMMMMMMMMMM./.MMMMMMMMMMMMMM./MMMMMMMMMMMMMMMM/MMMMMMMMMMMMMMMM/MMMMMMMMMMMMMMMM/.MMMMMMMMMMMMMM./.MMMMMMMMMMMMMM.'), f: Z(7, 5, 'M....M/M....M/M....M'), back: Z(5, 2, '...MMMMMM.../.MMMMMMMMMM./MMMMQQQQMMMM/MMMQQwwQQMMM/MMMQQwwQQMMM/MMMMQQQQMMMM/.MMMMMMMMMM./...MMMMMM...'), sd: Z(7, 5, 'MMQ/MMQ/MMM'), sdb: Z(5, 1, '.MMM/MMMM/MMMM/MMMM/MMMM/.MMM') }
  );
  EARS.push(
    { id: 'discear', label: '唱片耳環', cap: 'cap12', dc: 'k', a: [K(6, 16, '.kkk./kkkkk/kkykk/kkkkk/.kkk.'), K(37, 16, '.kkk./kkkkk/kkykk/kkkkk/.kkk.')], as: [K(19, 16, '.kkk./kkkkk/kkykk/kkkkk/.kkk.')] }
  );
  // 鞋：畫法在 shoeArt；hi＝蓋住小腿那一列
  var SHOES = [
    { id: 'plain', label: '皮鞋' }, { id: 'sneak', label: '運動鞋' }, { id: 'canvas', label: '帆布鞋' }, { id: 'high', label: '高筒球鞋', hi: 1 }, { id: 'boots', label: '馬汀靴', hi: 1 }, { id: 'rain', label: '雨鞋', hi: 1 },
    { id: 'platform', label: '厚底鞋' }, { id: 'sandal', label: '涼鞋' }, { id: 'slip', label: '藍白拖' }, { id: 'mary', label: '瑪莉珍' }, { id: 'skate', label: '輪鞋', hi: 1 }
  ];
  // 手腕（兩隻手都有；c＝整隻手掌換色）
  var WRISTS = [{ id: 'none', label: '沒有' }, { id: 'watch', label: '手錶', dc: 'k' }, { id: 'band', label: '護腕', dc: 'r' }, { id: 'spike', label: '尖刺護腕', dc: 'k' }, { id: 'beads', label: '彩色手環', dc: 'm' }, { id: 'gloves', label: '手套', dc: 'k' }, { id: 'tattoo', label: '刺青', dc: 'navy' }];
  // 拿在手上（畫面右邊那隻；丟唱片、抱唱片、翻箱的時候先收起來）：座標相對那隻手的左上角
  var HOLDS = [
    { id: 'none', label: '空手' },
    { id: 'tea', label: '手搖飲', a: K(0, -7, '....r./...rr./...r../eeeeee/tttttt/tttttt/tttttt/.tttt./.kktk./.tkkt.') },
    { id: 'coffee', label: '咖啡', a: K(0, -5, '.eeee./eeeeee/.wwww./.uuuu./.uuuu./.wwww./.wwww.') },
    { id: 'mic', label: '麥克風', a: K(-1, -6, '.eee./edede/eeede/.eee./.kkk./..k../..k../..k../..k..') },
    { id: 'sticks', label: '鼓棒', a: K(-1, -10, 't.....t/tt...tt/.t...t./.t...t./..t.t../..t.t../..t.t../...t.../...t.../..t.t../..t.t..') },
    { id: 'horn', label: '小號', a: K(-10, -3, '.....g.g.g......y/.....g.g.g....yyy/ggggggggggggggyyy/ggggggggggggggyyy/....g.....g...yyy/....ggggggg.....y') },
    { id: 'lolly', label: '棒棒糖', a: K(-1, -8, '.mmm./mwwmm/mwmwm/mmwwm/.mmm./..w../..w../..w../..w..') },
    { id: 'disc', label: '小唱片', a: K(0, -4, '..kkkkk../.kkkdkkk./kkkkkkkkk/kkkrrrkkk/kdkryrkdk/kkkrrrkkk/kkkkkkkkk/.kkkdkkk./..kkkkk..') },
    { id: 'umbrella', label: '收起的傘', a: K(0, -2, '.uu./.u.u/.u../.bbb/.bbb/.bbb/.bbb/.bbb/..b./..b./..k.') },
    { id: 'flower', label: '一朵花', a: K(-1, -9, '.m.m./mmymm/.yyy./mmymm/.m.m./..n../..n../.nn../..nn./..n..') }
  ];
  // 圖案：all＝整件（畫在布的每一格），a＝胸口一個（可以畫圖的才有？不用，露得出來就畫）。P＝圖案色
  var PATS = [
    { id: 'none', label: '沒有' },
    { id: 'dots', label: '圓點', all: function (x, y) { var r = (y / 4) | 0, u = (x + (r % 2) * 3) % 6; return u < 2 && y % 4 < 2; } },
    { id: 'vline', label: '直條', all: function (x) { return x % 4 === 1; } },
    { id: 'hline', label: '細橫條', all: function (x, y) { return y % 4 === 1; } },
    { id: 'grid', label: '小格子', all: function (x, y) { return x % 5 === 2 || y % 5 === 2; } },
    { id: 'chess', label: '棋盤格', all: function (x, y) { return (((x / 3) | 0) + ((y / 3) | 0)) % 2 === 0; } },
    { id: 'argyle', label: '菱格', all: function (x, y) { var u = x % 8, v = y % 8; return Math.abs(u - 4) + Math.abs(v - 4) <= 2; } },
    { id: 'zig', label: '鋸齒', all: function (x, y) { var u = x % 6; return (y + (u < 3 ? u : 6 - u)) % 5 === 0; } },
    { id: 'diag', label: '斜條', all: function (x, y) { return (x + y) % 6 < 2; } },
    { id: 'camo', label: '迷彩', all: function (x, y) { var a = Math.sin(x * 0.9 + y * 0.35) + Math.sin(y * 0.8 - x * 0.3 + 2); return a > 0.55 ? true : a < -0.95 ? 'q' : false; } },
    { id: 'leo', label: '豹紋', all: function (x, y) { var r = (y / 5) | 0, u = (x + (r % 2) * 3) % 6, v = y % 5; return (v === 0 && u > 0 && u < 3) || (v === 1 && (u === 0 || u === 3)) || (v === 2 && u === 0) || (v === 3 && (u === 1 || u === 2)); } },
    { id: 'tie', label: '渲染', all: function (x, y) { var a = Math.atan2(y - 7, x - 11.5), d = Math.hypot(x - 11.5, y - 7); return Math.sin(a * 3 + d * 0.8) > 0.25; } },
    { id: 'stars', label: '滿天星', all: function (x, y) { var r = (y / 5) | 0, u = (x + (r % 2) * 4) % 8, v = y % 5; return (u === 2 && v < 3) || (v === 1 && u > 0 && u < 4); } },
    { id: 'spark', label: '亮粉', all: function (x, y) { var h = Math.sin(x * 12.99 + y * 78.2) * 43758.5; h -= Math.floor(h); return h > 0.86; } },
    { id: 'vinyl', label: '唱片', a: '....kkkkk..../..kkkkkkkkk../.kkkdkkkkkkk./.kkdkkkkkkkk./kkkkkPPPkkkkk/kkkkPPPPPkkkk/kkkkPPkPPkkkk/kkkkPPPPPkkkk/kkkkkPPPkkkkk/.kkkkkkkkdkk./.kkkkkkkdkkk./..kkkkkkkkk../....kkkkk....' },
    { id: 'tape', label: '錄音帶', a: 'kkkkkkkkkkkkkkk/kPPPPPPPPPPPPPk/kPkkkkkkkkkkkPk/kPPPPPPPPPPPPPk/kPPkkkPPPkkkPPk/kPPkwkPPPkwkPPk/kPPkkkPPPkkkPPk/kPPPPPPPPPPPPPk/kPPPkkkkkkkPPPk/kkkkkkkkkkkkkkk' },
    { id: 'note', label: '音符', a: '...PPPPPPPP/...PPPPPPPP/...P......P/...P......P/...P......P/...P......P/.PPP....PPP/PPPP...PPPP/PPPP...PPPP/.PP.....PP.' },
    { id: 'heart', label: '愛心', a: '.PPP...PPP./PPPPP.PPPPP/PPPPPPPPPPP/PPPPPPPPPPP/PPPPPPPPPPP/.PPPPPPPPP./..PPPPPPP../...PPPPP.../....PPP..../.....P.....' },
    { id: 'bolt', label: '閃電', a: '......PPPP/.....PPPP./....PPPP../...PPPP.../..PPPPPPPP/.....PPPP./....PPPP../...PPP..../..PPP...../..PP....../.PP......./.P........' },
    { id: 'star', label: '一顆星', a: '.....PP...../.....PP...../....PPPP..../....PPPP..../PPPPPPPPPPPP/.PPPPPPPPPP./..PPPPPPPP../...PPPPPP.../..PPPPPPPP../..PPP..PPP../.PP......PP.' },
    { id: 'smiley', label: '笑臉', a: '...PPPPPP.../..PPPPPPPP../.PPPPPPPPPP./PPPPkPPkPPPP/PPPPkPPkPPPP/PPPPPPPPPPPP/PPkPPPPPPkPP/PPPkPPPPkPPP/.PPPkkkkPPP./..PPPPPPPP../...PPPPPP...' },
    { id: 'skull', label: '骷髏', a: '..PPPPPPP../.PPPPPPPPP./PPPPPPPPPPP/PPkkkPkkkPP/PPkkkPkkkPP/PPkkkPkkkPP/.PPPPkPPPP./..PPPPPPP../..P.P.P.P../..PPPPPPP..' },
    { id: 'kitty', label: '貓', a: 'P.........P/PP.......PP/PPPPPPPPPPP/PPPPPPPPPPP/PPkPPPPPkPP/PPkPPPPPkPP/PPPPPkPPPPP/PPPPkPkPPPP/.PPPPPPPPP./...PPPPP...' },
    { id: 'moon', label: '月亮', a: '....PPPP.../..PPPP...../.PPPP....../PPPP......./PPPP......./PPPP......./PPPPP....P./.PPPPP.PPP./..PPPPPPP../....PPPP...' },
    { id: 'eq', label: '等化器', a: '......PP....../......PP....PP/PP....PP....PP/PP.PP.PP....PP/PP.PP.PP.PP.PP/PP.PP.PP.PP.PP/PP.PP.PP.PP.PP/PP.PP.PP.PP.PP/PP.PP.PP.PP.PP' },
    { id: 'palm', label: '椰子樹', a: '..PP...PPP./PPPPP.PPPPP/P..PPPPP..P/..PPPPPPP../.PP..P..PP./.P...P...P./.....P...../....P....../....P....../....P....../..PPPPPP...' },
    { id: 'flame', label: '火焰', a: '.....P..../....PP..../...PPP..P./.P.PPPP.P./.PPPPPPPP./PPPPPPPPPP/PPPPyyPPPP/PPPyyyyPPP/PPyyyyyyPP/.PPyyyyPP./..PPyyPP..' },
    { id: 'cherry', label: '櫻桃', a: '.....nnn/....nn.n/...n.n../..n...n./.PP...n./PPPP..PP/PwPP.PPP/PPPP.PwP/.PP..PPP' },
    { id: 'dip', label: '大大的 D', a: 'PPPPPPPP../PPPPPPPPP./PPP...PPPP/PPP....PPP/PPP....PPP/PPP....PPP/PPP....PPP/PPP....PPP/PPP...PPPP/PPPPPPPPP./PPPPPPPP..' }
  ];
  var BPATS = [PATS[0]].concat(['dots', 'vline', 'grid', 'chess', 'camo', 'leo', 'stars'].map(function (id) { return PATS.filter(function (p) { return p.id === id; })[0]; }));
  // 挑染：哪幾格換成第二個髮色
  var DYES = [{ id: 'none', label: '沒有' }, { id: 'tips', label: '髮尾' }, { id: 'streak', label: '挑染' }, { id: 'bangs', label: '瀏海' }, { id: 'half', label: '半邊' }, { id: 'pudding', label: '布丁頭' }];
  function dyed(cells, kind, dir, lo, hi) {
    if (!kind || kind === 'none') return cells;
    return cells.map(function (x) {
      if (x[2] !== 'H') return x; var c = x[0], r = x[1], on = kind === 'tips' ? r >= lo - (lo >= 6 ? 2 : 1) : kind === 'streak' ? (dir === 'side' ? c === 9 || c === 6 : c === 9 || c === 5) : kind === 'bangs' ? (dir === 'side' ? c >= 9 : dir === 'front' && r >= 2 && r <= 4 && c >= 4 && c <= 11) : kind === 'half' ? (dir === 'side' ? false : dir === 'back' ? c < 8 : c >= 8) : r <= Math.max(1, hi);
      return on ? [c, r, 'h'] : x;
    });
  }
  BAGS.forEach(function (b) { if (b.back === 'mirror') b.back = mirrorL(b.f); });
  function byId(list) { var o = {}; list.forEach(function (x) { o[x.id] = x; }); return o; }
  var HAIR_ = byId(HAIR), HATS_ = byId(HATS), GLASSES_ = byId(GLASSES), FACIAL_ = byId(FACIAL), TOPS_ = byId(TOPS), BOTTOMS_ = byId(BOTTOMS), NECKS_ = byId(NECKS), BAGS_ = byId(BAGS),
    EYES_ = byId(EYES), BROWS_ = byId(BROWS), MOUTHS_ = byId(MOUTHS), EARS_ = byId(EARS), SHOES_ = byId(SHOES), WRISTS_ = byId(WRISTS), HOLDS_ = byId(HOLDS), PATS_ = byId(PATS), BPATS_ = byId(BPATS), DYES_ = byId(DYES);

  // 只給 NPC 的整顆頭（原版就長這樣、零件拼不出來的）：傳說藏家（高禮帽壓低、臉長一格、單片眼鏡）
  var HEADS = {
    boss: { f: L(0, ['.....kkkkkk.....', '.....kkkkkk.....', '.....kkkkkk.....', '...kkkkkkkkkk...', '....ssssssss....', '....sskssyys....', '.....ssssss.....']),
      back: L(0, ['.....kkkkkk.....', '.....kkkkkk.....', '.....kkkkkk.....', '...kkkkkkkkkk...', '....kkkkkkkk....', '....kkkkkkkk....', '.....ssssss.....']) }
  };

  // ===================================================================== 側面（v5 第五項第二步：寶可夢黃版的前／後／側三向）
  // 側面一律畫朝右，朝左＝整張鏡像（flip）；單邊的東西（旁分、單片眼鏡、斜背包、帽沿…）鏡像後會換邊，寶可夢也這樣。
  // 只有站（idle）跟走（walk）有側面，其他姿勢 compose 退回正面。正面 build() 一行不動（原版逐格比對的測試靠它），側面另外畫：buildSide()。
  // 版型：身體中線在欄 8（跟正面一樣，轉身不會左右跳一格）；頭 欄 4–11、臉朝右、一隻眼在第 4 列第 10 欄、耳朵在欄 7；
  //       身體 欄 5–10（比正面窄）；看得到的那隻手從欄 8 的肩膀垂下來；腿＝站（兩腿併）、跨步（前腳往前、後腳往後）兩格。
  // 欄位：sd＝畫在前面那層、sdb＝畫在身體後面那層（長髮、馬尾、帽 T 的帽子、身後的包）；
  //       下身 legs＝[站, 跨步]（第 12–14 列，含鞋 S）、over＝吊帶；帽子 cut＝蓋掉第幾列以上的頭髮（沒給就沿用正面）。字母同正面（見「零件」）。
  var SIDE_HEAD = L(2, ['.....ssssss.....', '....ssssssss....', '....ssssssks....', '....ssssssss....', '.....ssssss.....']);
  var SIDE = {
    hair: {
      neat: { sd: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '....HHHH........', '....HHH.........', '....HH..........']) },
      bob: { sd: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '....HHHHHHHH....', '....HHHHH.......', '....HHHHH.......', '....HHH.........']) },
      spike: { sd: L(0, ['...H.H.H.H......', '...HHHHHHHH.....', '....HHHHHHHH....', '....HHHHH.......', '....HHH.........', '....HH..........']) },
      long: { sd: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHH......', '...HHHHHH.......', '...HHHHHH.......', '...HHHH.........']),
        sdb: L(7, ['...HHH..........', '...HHH..........', '....H...........']) },
      sidepart: { sd: L(1, ['.....HHHHHHH....', '....HHHHHHHHH...', '....HHHHHH..H...', '....HHH.........', '....HH..........']) },
      curtain: { sd: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '....HHHHHHHH....', '....HHHH...H....', '....HHH.........']) },
      buzz: { sd: L(2, ['.....HHHHHH.....', '....HHHHH.......', '....HH..........']) },
      mohawk: { sd: L(-1, ['....H.HH.HH.....', '....HHHHHHH.....', '....HHHHHHH.....', '.....ffffff.....', '....ffff........']) },
      bald: {},
      mullet: { sd: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '....HHHHH.......', '...HHHH.........', '...HHHH.........', '...HHH..........']),
        sdb: L(7, ['...HHH..........', '...HH...........']) },
      bun: { sd: L(-1, ['....HH..........', '...HHHH.........', '...HHHHHHHH.....', '....HHHHHHHH....', '....HHHHH.......', '....HHH.........', '....HH..........']) },
      ponytail: { sd: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '...rHHHHH.......', '....HHH.........', '....HH..........']),
        sdb: L(4, ['..HH............', '.HH.............', '.HH.............', '..H.............']) },
      twintails: { sd: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '...rHHHHH.......', '...HHHH.........', '...HHH..........', '...HH...........', '...HH...........', '...HH...........', '....H...........']) },
      bangs: { sd: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHH....', '...HHHHHH.......', '...HHHHHH.......', '...HHHHH........']),
        sdb: L(7, ['...HHH..........', '...HHH..........', '...HH...........']) },
      wavy: { sd: L(1, ['.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHH.....', '..HHHHHH........', '..HHHHHH........', '..HHHHH.........']),
        sdb: L(7, ['..HHHH..........', '...HHH..........', '..HH............']) },
      afro: { sd: L(-1, ['....HHHHHH......', '..HHHHHHHHHH....', '.HHHHHHHHHHHH...', '.HHHHHHHHHHHH...', '.HHHHHHHHH......', '.HHHHHHH........', '..HHHHHH........', '...HHH..........']) },
      curly: { sd: L(0, ['....HH.HH.......', '...HHHHHHHH.....', '...HHHHHHHHH....', '...HHHHHHH.H....', '...HHHH.........', '....HH..........']) }
    },
    hat: {
      cap: { sd: L(1, ['.....AAAAAA.....', '....AAAAAAAAAA..']) },
      capback: { sd: L(1, ['.....AAAAAA.....', '..AAAAAAAAAA....']) },
      trucker: { sd: L(1, ['.....AAABBB.....', '....AAAABBBAAA..']) },
      beanie: { sd: L(1, ['.....AAAAAA.....', '....AAAAAAAA....', '....AAAAA.......']) },
      pompom: { sd: L(-1, ['......BB........', '.....AAAAAA.....', '....AAAAAAAA....', '....aaaaaaaa....']) },
      bucket: { sd: L(0, ['.....AAAAAA.....', '.....AAAAAA.....', '...AAAAAAAAAA...', '...A........A...']) },
      beret: { sd: L(0, ['.......a........', '....AAAAAA......', '...AAAAAAAA.....']) },
      fedora: { sd: L(1, ['......AAAAA.....', '.....AAAAAA.....', '..AAAAAAAAAAAA..']) },
      tophat: { sd: L(-2, ['.....AAAAAA.....', '.....AAAAAA.....', '.....AAAAAA.....', '.....BBBBBB.....', '...AAAAAAAAAA...']) },
      bandana: { sd: L(1, ['.....AABAAA.....', '...AABAAABAA....', '..AA............', '...A............']) },
      phones: { sd: L(0, ['......AAA.......', '.......A........', '.......A........', '......AA........', '......AA........']) },
      bigphones: { sd: L(0, ['.....AAA........', '......A.........', '.....BBB........', '....BBBBB.......', '.....BBB........']) },
      neckphones: { sd: L(6, ['.....A..........', '......BB........']) },
      crown: { sd: L(0, ['....A.A.A.A.....', '....AAAAAAAA....']) }
    },
    glasses: {
      classic: { sd: L(4, ['.......GGGkk....']) },
      round: { sd: L(4, ['.......GGGke....']) },
      square: { sd: L(3, ['..........GG....', '.......GGGke....', '..........GG....']) },
      browline: { sd: L(3, ['.........GGG....', '.......GGGke....']) },
      sunglasses: { sd: L(3, ['..........GG....', '.......GGGwk....']) },
      monocle: { sd: L(3, ['.........GGG....', '.........G.G....', '.........GGG....', '...........G....']) }
    },
    facial: {
      beard: { sd: L(5, ['.......F..FF....', '.......FFFFF....']) },
      mustache: { sd: L(5, ['.........FFF....']) },
      goatee: { sd: L(5, ['..........FF....', '..........FF....', '...........F....']) },
      stubble: { sd: L(5, ['.......f...f....', '.......ffff.....']) },
      sideburns: { sd: L(4, ['.......F........', '......FF........']) }
    },
    top: {
      tee: { sd: L(7, ['.....TTTTTT.....', '.....TTTTTT.....', '.....TTTTTT.....', '.....TTTTTT.....', '.....TTTTTT.....']) },
      graphic: { sd: L(7, ['.....TTTTTT.....', '.....TTTTTU.....', '.....TTTTUr.....', '.....TTTTTU.....', '.....TTTTTT.....']) },
      tank: { sd: L(7, ['.....TTTsTT.....', '.....TTTTTT.....', '.....TTTTTT.....', '.....TTTTTT.....', '.....TTTTTT.....']) },
      stripe: { sd: L(7, ['.....TTTTTT.....', '.....UUUUUU.....', '.....TTTTTT.....', '.....UUUUUU.....', '.....TTTTTT.....']) },
      hoodie: { sd: L(7, ['.....TTTTTw.....', '.....TTTTTw.....', '.....TTTTTT.....', '.....TTTUUU.....', '.....TTTTTT.....']),
        sdb: L(6, ['....T...........', '....T...........']) },
      sweater: { sd: L(7, ['.....TTUUUU.....', '.....TTTTTT.....', '.....TTTTTT.....', '.....TTTTTT.....', '.....UUUUUU.....']) },
      flannel: { sd: L(7, ['.....TUTTUT.....', '.....TUTTUT.....', '.....UUUUUU.....', '.....TUTTUT.....', '.....TUTTUT.....']) },
      jacket: { sd: L(7, ['.....TTTTUU.....', '.....TTTTTU.....', '.....TTTTTU.....', '.....TTTTTU.....', '.....TTTTTU.....']) },
      suit: { sd: L(7, ['.....TTTTww.....', '.....TTTTwU.....', '.....TTTTTU.....', '.....TTTTTT.....', '.....TTTTTT.....']) },
      apron: { sd: L(7, ['.....TTTTTT.....', '.....TTTTUU.....', '....UUUUUUU.....', '....UTTTUUU.....', '.....TTTUUU.....']) }
    },
    bottom: {
      pants: { legs: [L(12, ['.....LLLLLL.....', '......LLLL......', '......SSSSS.....']), L(12, ['.....LLLLLL.....', '.....LL..LL.....', '....SSS..SSS....'])] },
      jeans: { legs: [L(12, ['.....LLLLLL.....', '......LLsL......', '......SSSSS.....']), L(12, ['.....LLLLLL.....', '.....LL..sL.....', '....SSS..SSS....'])] },
      slim: { legs: [L(12, ['.....LLLLLL.....', '.......LL.......', '......SSSS......']), L(12, ['.....LLLLLL.....', '......L..L......', '.....SSS.SSS....'])] },
      shorts: { legs: [L(12, ['.....LLLLLL.....', '......ssss......', '......SSSSS.....']), L(12, ['.....LLLLLL.....', '.....ss..ss.....', '....SSS..SSS....'])] },
      skirt: { legs: [L(12, ['.....LLLLLL.....', '....LLLLLLLL....', '......SSSSS.....']), L(12, ['.....LLLLLL.....', '....LLLLLLLL....', '....SSS..SSS....'])] },
      longskirt: { legs: [L(12, ['.....LLLLLL.....', '....LLLLLLLL....', '....LLLLLLSS....']), L(12, ['.....LLLLLL.....', '....LLLLLLLL....', '...SLLLLLLLSS...'])] },
      overalls: { legs: [L(12, ['.....LLLLLL.....', '......LLLL......', '......SSSSS.....']), L(12, ['.....LLLLLL.....', '.....LL..LL.....', '....SSS..SSS....'])],
        over: L(7, ['.......LL.......', '......L..L......', '.....L...LL.....', '.....L..LLL.....', '.....LLLLLL.....']) }
    },
    neck: {
      scarf: { sd: L(7, ['.....NNNNNNN....']) },
      longscarf: { sd: L(7, ['.....NNNNNNN....', '..........N.....', '..........N.....', '..........N.....']) },
      bowtie: { sd: L(7, ['..........kN....']) },
      necklace: { sd: L(7, ['.........N......', '..........N.....', '.........NN.....']) }
    },
    bag: {
      recordbag: { sd: L(7, ['........Q.......', '.......Q........', '...kkkk.........', '...MMMM.........', '...MQMM.........', '...MMMM.........']) },
      tote: { sdb: L(7, ['................', '....Q...........', '...MMM..........', '...MQM..........', '...MMM..........', '...MMM..........']) },
      crossbag: { sd: L(7, ['.......Q........', '........Q.......', '.........Q......', '.........MMM....', '.........MMM....']) },
      backpack: { sd: L(6, ['...MMM..........', '..MMMM.M........', '..MMMM.M........', '..MQMM..........', '..MQMM..........', '..MMMM..........']) }
    },
    head: {   // NPC 的整顆頭（傳說藏家：高禮帽壓低、單片眼鏡在看得到的那隻眼）
      boss: L(0, ['.....kkkkkk.....', '.....kkkkkk.....', '.....kkkkkk.....', '..kkkkkkkkkkkk..', '....kkssssss....', '....kksssyys....', '.....ssssss.....'])
    }
  };
  // v20 的零件：側面直接寫在同一件上，這裡搬過來
  [['hair', HAIR], ['hat', HATS], ['glasses', GLASSES], ['facial', FACIAL], ['top', TOPS], ['bottom', BOTTOMS], ['neck', NECKS], ['bag', BAGS]].forEach(function (p) {
    p[1].forEach(function (x) { if (!SIDE[p[0]][x.id] && (x.sd || x.sdb || x.as || x.legs)) SIDE[p[0]][x.id] = { sd: x.sd || null, sdb: x.sdb || null, as: x.as || null, legs: x.legs }; });
  });
  // 側面的手：看得到的那隻（近手）從欄 8 的肩膀垂下來；走路跨步那格近手往前擺、遠手往後（只露出身後的手掌）
  //   從第 7 列的肩頭算起，袖子＝上衣的 sl＋1 格（短袖蓋到上臂、長袖蓋到手腕、背心沒有袖子），顏色 X＝上衣暗一階
  var SARMS = { down: [[8, 7], [8, 8], [8, 9], [8, 10]], fwd: [[8, 7], [9, 8], [10, 9], [11, 10]], back: [[7, 7], [6, 8], [5, 9], [4, 10]] };

  // ===================================================================== spec
  var DEFAULT = { skin: 's', hair: 'neat', hairColor: 'k', hat: 'none', hatColor: 'auto', hat2Color: 'auto', glasses: 'none', glassesColor: 'auto',
    facial: 'none', facialColor: 'auto', top: 'tee', topColor: 'b', top2Color: 'auto', bottom: 'pants', bottomColor: 'k', shoesColor: 'k',
    neck: 'none', neckColor: 'auto', bag: 'none', bagColor: 'auto', bag2Color: 'auto' };
  var FIELDS = Object.keys(DEFAULT);
  // v20 多的欄位：跟預設一樣就不寫進 spec（舊存檔、NPC 的 spec 一個字都不變）。marks＝'aid+blush'、art＝畫的圖或封面（見 artOK）
  var DEF20 = { eyes: 'dot', eyeColor: 'k', brow: 'none', mouth: 'none', marks: '', ear: 'none', earColor: 'auto', dye: 'none', dyeColor: 'm', pat: 'none', patColor: 'w', bpat: 'none', bpatColor: 'k', shoes: 'plain', wrist: 'none', wristColor: 'auto', hold: 'none', art: '' };
  var F20 = Object.keys(DEF20);
  var PARTF = { hair: HAIR_, hat: HATS_, glasses: GLASSES_, facial: FACIAL_, top: TOPS_, bottom: BOTTOMS_, neck: NECKS_, bag: BAGS_,
    eyes: EYES_, brow: BROWS_, mouth: MOUTHS_, ear: EARS_, dye: DYES_, pat: PATS_, bpat: BPATS_, shoes: SHOES_, wrist: WRISTS_, hold: HOLDS_ };
  function marksOf(v) { var seen = {}; return String(v || '').split('+').filter(function (m) { return m in MARKN && !seen[m] && (seen[m] = 1); }).sort(function (a, b) { return MARKN[a] - MARKN[b]; }); }
  // 衣服上的圖：'p:'＋24×15 格（360 個字；'.'＝沒畫，其他＝原版調色盤的字母）｜'c:'＋唱片 id（encodeURIComponent）＋':'＋16 色（96 個 hex）＋':'＋13×13 格（169 個 hex）
  var AW = 24, AH = 15, CW = 13;
  function artOK(v) { return typeof v === 'string' && (/^p:[.kgrbwednpoyctuvms]{360}$/.test(v) && /[^.]/.test(v.slice(2)) || /^c:[^:]{1,300}:[0-9a-f]{96}:[0-9a-f]{169}$/.test(v)); }
  function isLegacyAvatar(x) { return !!(x && typeof x === 'object' && !Array.isArray(x) && x.v !== 2 && x.top == null && x.hairColor == null && ('head' in x || 'shirt' in x || 'pants' in x)); }
  function isSpec(x) { return !!(x && typeof x === 'object' && !Array.isArray(x) && (x.v === 2 || x.top != null || x.hairColor != null || x.hair != null && PARTF.hair[x.hair] && !('shirt' in x))); }
  function okColor(v) { return v === 'auto' || !!colorHex(v); }
  function normalize(x) {
    if (typeof x === 'string') return npc(x);
    if (Array.isArray(x)) {   // 舊 shop.js 給的字母圖：認得出是哪一位 SPR 就換成那位
      var j = x.join('|'), hit = Object.keys(LSPR).filter(function (k) { return LSPR[k].join('|') === j; })[0];
      return hit ? npc(hit) : normalize({});
    }
    if (isLegacyAvatar(x)) return fromDipChar(x);
    x = (x && typeof x === 'object') ? x : {};
    var s = { v: 2 };
    FIELDS.forEach(function (k) {
      var v = x[k], d = DEFAULT[k];
      if (PARTF[k]) s[k] = (typeof v === 'string' && PARTF[k][v]) ? v : d;
      else s[k] = (typeof v === 'string' && okColor(v)) ? v : d;
    });
    F20.forEach(function (k) {
      var v = x[k], d = DEF20[k];
      if (typeof v !== 'string' || v === d) return;
      if (k === 'marks') { v = marksOf(v).join('+'); if (v) s[k] = v; } else if (k === 'art') { if (artOK(v)) s[k] = v; }
      else if (PARTF[k] ? PARTF[k][v] : okColor(v) && (v !== 'auto' || d === 'auto')) s[k] = v;
    });
    if (typeof x.head === 'string' && HEADS[x.head]) s.head = x.head;
    if (!colorHex(s.skin)) s.skin = 's';
    if (!colorHex(s.hairColor)) s.hairColor = 'k';
    if (!colorHex(s.topColor)) s.topColor = 'b';
    if (!colorHex(s.bottomColor)) s.bottomColor = 'k';
    if (!colorHex(s.shoesColor)) s.shoesColor = 'k';
    return s;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function S(o) { return normalize(Object.assign({}, o, { v: 2 })); }

  // 舊捏角色 → spec（畫出來跟 avatarRows 一格不差：avatarRows 先把 H 換髮色、最後把所有 s 換膚色，所以「顏色選 s」＝跟著膚色）
  var LEG_HEAD = {
    neat: { hair: 'neat' }, bob: { hair: 'bob' }, spike: { hair: 'spike' }, long: { hair: 'long' },
    cap: { hair: 'neat', hairK: 1, hat: 'capback' }, ballcap: { hair: 'neat', hairK: 1, hat: 'cap' },
    beanie: { hair: 'neat', hat: 'beanie' }, beret: { hair: 'neat', hairK: 1, hat: 'beret', glasses: 'classic' },
    fedora: { hair: 'neat', hat: 'fedora' }, phones: { hair: 'neat', hat: 'phones', hatG: 1 }
  };
  function fromDipChar(av) {
    av = Object.assign({}, LDEFAULT, (av && typeof av === 'object') ? av : {});
    function ok(v, d) { return (typeof v === 'string' && LP[v]) ? v : d; }
    var sk = ok(av.skin, 's');
    function c(v, d) { v = ok(v, d); return v === 's' ? sk : v; }
    var hr = c(av.hair, 'k'), m = LEG_HEAD[av.head] || LEG_HEAD.neat;
    var s = Object.assign({}, DEFAULT, { v: 2, skin: sk, hair: m.hair, hairColor: m.hairK ? 'k' : hr, topColor: c(av.shirt, 'b'), bottomColor: c(av.pants, 'k') });
    if (m.hat) { s.hat = m.hat; s.hatColor = m.hatG ? 'g' : hr; }
    if (m.glasses) { s.glasses = m.glasses; s.glassesColor = 'e'; }
    return s;
  }
  function toDipChar(spec) {
    var s = normalize(spec), heads = Object.keys(LHEADS);
    var ok = function (v) { return typeof v === 'string' && LP[v] && v !== 's'; };
    if (!ok(s.topColor) || !ok(s.bottomColor) || !(s.skin in LP)) return null;
    for (var i = 0; i < heads.length; i++) {
      var m = LEG_HEAD[heads[i]], hair = m.hat ? (m.hatG ? s.hairColor : s.hatColor) : s.hairColor;
      if (!ok(hair)) continue;
      var av = { head: heads[i], hair: hair, shirt: s.topColor, pants: s.bottomColor, skin: s.skin };
      if (sameRows(rows(s).rows, rows(fromDipChar(av)).rows) && JSON.stringify(rows(s).pal) === JSON.stringify(rows(fromDipChar(av)).pal)) return av;
    }
    return null;
  }
  function sameRows(a, b) { return a.join('|') === b.join('|'); }

  // ===================================================================== NPC（臉跟原版 SPR 一格不差；測試逐格比）
  var NPCS = {
    e0: { hair: 'neat', hairColor: 'k', hat: 'phones', hatColor: 'g', topColor: 'w', bottomColor: 'b' },                       // 音樂小白：耳機
    e1: { hair: 'neat', hairColor: 'k', hat: 'beanie', hatColor: 'n', neck: 'scarf', neckColor: 'r', topColor: 'e', bottomColor: 'k' }, // 文青同好：毛帽＋圍巾
    e2: { hair: 'neat', hairColor: 'k', hat: 'cap', hatColor: 'b', topColor: 'w', bottomColor: 'k' },                          // 社團學長：棒球帽
    e3: { hair: 'neat', hairColor: 'k', hat: 'beret', hatColor: 'p', glasses: 'classic', glassesColor: 'e', topColor: 'e', bottomColor: 'k' }, // 資深樂評：貝雷帽＋眼鏡
    e4: { hair: 'bald', hairColor: 'd', facial: 'beard', facialColor: 'd', top: 'apron', topColor: 'w', top2Color: 'g', bottomColor: 'd' }, // 二手店老闆
    e5: { hair: 'long', hairColor: 'k', topColor: 'k', bottomColor: 'k' },                                                     // 地下廠牌主理人：長髮全黑
    e6: { hair: 'neat', hairColor: 'k', hat: 'fedora', hatColor: 'o', topColor: 'p', bottomColor: 'k' },                       // 品味行家：紳士帽
    e7: { hair: 'neat', hairColor: 'k', hat: 'crown', hatColor: 'y', topColor: 'p', bottomColor: 'p' },                        // 品味之神：皇冠
    boss: { head: 'boss', hair: 'neat', hairColor: 'k', top: 'suit', topColor: 'k', top2Color: 'r', bottomColor: 'k' },       // 傳說藏家
    guard: { hair: 'neat', hairColor: 'k', topColor: 'b', bottomColor: 'k' },
    digger: { hair: 'neat', hairColor: 'k', hat: 'capback', hatColor: 'n', topColor: 'n', bottomColor: 'd' },
    heretic: { hair: 'spike', hairColor: 'k', topColor: 'r', bottomColor: 'k' },
    owner: { hair: 'neat', hairColor: 'd', glasses: 'classic', glassesColor: 'e', facial: 'beard', facialColor: 'd', top: 'apron', topColor: 'w', top2Color: 'n', bottomColor: 'd' }, // 唱片行老闆
    // 店裡閒逛的客人（P2 原型 girl／cust2／dude 的配色，原版畫法）
    girl: { skin: 'v', hair: 'long', hairColor: 'choco', top: 'tee', topColor: 'moss', bottom: 'pants', bottomColor: 'char', bag: 'tote', bagColor: 'cream', bag2Color: 'r' },
    cust2: { skin: 's', hair: 'neat', hairColor: 'choco', hat: 'cap', hatColor: 'forest', top: 'tee', topColor: 'navy', bottom: 'pants', bottomColor: 'khaki', shoesColor: 'k' },
    dude: { skin: 'honey', hair: 'neat', hairColor: 'k', hat: 'beanie', hatColor: 'char', top: 'flannel', topColor: 'brick', top2Color: 'k', bottom: 'pants', bottomColor: 'denim', shoesColor: 'w' },
    student: { skin: 's', hair: 'bowl', hairColor: 'k', glasses: 'round', glassesColor: 'k', top: 'hoodie', topColor: 'mustard', bottom: 'pants', bottomColor: 'denim', shoesColor: 'w', bag: 'backpack', bagColor: 'forest' },   // v182 剛買唱盤的學生（送給學生）
    writer: { skin: 'honey', hair: 'curly', hairColor: 'auburn', glasses: 'classic', glassesColor: 'd', top: 'turtle', topColor: 'wine', bottom: 'pants', bottomColor: 'char', shoesColor: 'k', bag: 'satchel', bagColor: 'khaki' },   // v183 來借唱片寫一篇的樂評（不是客人「資深樂評」：他可能就是這一位對手、或還留在店裡，不能一次站兩個）
    regular: { skin: 'v', hair: 'bun', hairColor: 'k', glasses: 'round', glassesColor: 'auto', top: 'stripe', topColor: 'navy', top2Color: 'w', bottom: 'skirt', bottomColor: 'k', bag: 'recordbag' }
  };
  var NPC_ALIAS = { man: 'e0', copycat: 'e1', already: 'e2', needle: 'e6', skip: 'e4', label: 'e5', critic: 'e3', god: 'e7', you: null };
  var NPC_AV = { broke: { head: 'cap', hair: 'u', shirt: 'r', pants: 'd', skin: 's' }, buyer: { head: 'fedora', hair: 'k', shirt: 'g', pants: 'k', skin: 't' } };
  function npc(id) {
    if (NPC_AV[id]) return fromDipChar(NPC_AV[id]);
    var k = NPC_ALIAS[id] || id, d = NPCS[k];
    return d ? S(d) : normalize({});
  }
  function cast() { return ['owner', 'man', 'copycat', 'already', 'needle', 'skip', 'broke', 'buyer', 'label', 'critic', 'boss', 'e7', 'guard', 'digger', 'heretic', 'girl', 'cust2', 'dude', 'student', 'writer', 'regular']; }

  // ===================================================================== 顏色解析
  function resolver(s) {
    var tp = TOPS_[s.top] || TOPS_.tee, ht = HATS_[s.hat] || HATS_.none, gl = GLASSES_[s.glasses], nk = NECKS_[s.neck], bg = BAGS_[s.bag];
    function pick(v, dflt) { return colorHex(v === 'auto' ? dflt : v); }
    var C = {
      s: colorHex(s.skin) || LP.s,
      H: colorHex(s.hairColor) || LP.k,
      T: colorHex(s.topColor) || LP.b,
      L: colorHex(s.bottomColor) || LP.k,
      S: colorHex(s.shoesColor) || LP.k
    };
    C.X = mix(C.T, '#2a1838', lum(C.T) > 0.85 ? 0.2 : 0.3);   // 側面的袖子（手臂疊在身體上，比上衣暗一階才看得出來；正面不用）
    C.F = pick(s.facialColor, s.hairColor) || C.H;
    C.f = mix(C.s, C.F, 0.38);
    C.A = pick(s.hatColor, ht.dc || 'b') || LP.b;
    C.a = mix(C.A, '#2a1838', lum(C.A) > 0.85 ? 0.18 : 0.26);
    C.B = pick(s.hat2Color, ht.dc2 || 'w') || LP.w;
    C.G = pick(s.glassesColor, (gl && gl.dc) || 'k') || LP.k;
    var u = s.top2Color === 'auto' ? (tp.dc2 || '~') : s.top2Color;
    C.U = u === '~' ? mix(C.T, '#2a1838', lum(C.T) > 0.85 ? 0.16 : 0.26) : (colorHex(u) || LP.w);
    C.N = pick(s.neckColor, (nk && nk.dc) || 'r') || LP.r;
    C.M = pick(s.bagColor, (bg && bg.dc) || 'cream') || LP.w;
    C.Q = pick(s.bag2Color, (bg && bg.dc2) || 'k') || LP.k;
    function dk(h, t) { return mix(h, '#2a1838', lum(h) > 0.85 ? 0.2 : t || 0.3); }
    if (tp.arm) C.Y = dk(C[tp.arm] || hex6(LP[tp.arm]));       // 側面的袖子跟身體不同色（棒球外套）
    var er = EARS_[s.ear], wr = WRISTS_[s.wrist];
    C.h = colorHex(s.dyeColor) || hex6(LP.m); C.E = colorHex(s.eyeColor) || hex6(LP.k); C.P = colorHex(s.patColor) || hex6(LP.w); C.J = colorHex(s.bpatColor) || hex6(LP.k);
    C.V = pick(s.earColor || 'auto', (er && er.dc) || 'g') || LP.g; C.W = pick(s.wristColor || 'auto', (wr && wr.dc) || 'k') || LP.k;
    C.j = mix(C.s, '#5a2a48', 0.42); C.q = dk(C.T, 0.34); C.l = dk(C.L, 0.34); C.z = lum(C.S) < 0.2 ? mix(C.S, '#ffffff', 0.28) : dk(C.S, 0.4); C.x = dk(C.M);
    C['#'] = mix(C.s, '#e0405f', 0.42); C['$'] = mix(C.s, '#7a1d31', 0.6);
    return function (ch) { return C[ch] || (LP[ch] ? hex6(LP[ch]) : ch.length > 1 ? ch : null); };
  }
  // 陰影規則用的分類：0 不打陰影（深色、細節）、1 皮膚、2 頭髮、3 布料
  function clsOf(ch, hex) {
    if (!hex || lum(hex) < 0.13) return 0;
    if (ch === 's') return 1;
    if (ch === 'H' || ch === 'F' || ch === 'f' || ch === 'h') return 2;
    if (ch === 'G' || ch === 'e' && false) return 0;
    if ('TULASNMQBa'.indexOf(ch) >= 0) return 3;
    return ch === 'G' ? 0 : 4;   // 固定色小細節（皇冠、耳機、領帶、印花）：只在外緣打
  }

  // ===================================================================== 姿勢
  // 手（畫面右邊那隻＝前手；後手鏡射 c → 15−c）：從肩膀到手掌的格子。前 sl 格是袖子，其餘是皮膚，最後一格是手。
  var ARMS = {
    down: [[12, 8], [12, 9], [12, 10]],          // 原版
    swing: [[12, 8], [12, 9]],                   // 走路往前擺（手看起來縮短一格）
    out: [[12, 8], [13, 8], [14, 8]],            // 伸直（丟出、指）
    wind: [[12, 8], [13, 7], [13, 6], [13, 5]],  // 舉到臉旁蓄力（拿著唱片）
    up: [[12, 8], [13, 7], [13, 6], [14, 5]],    // 歡呼（往外上舉）
    flail: [[12, 8], [13, 9], [13, 10]],         // 被打中，手往外甩
    hold: [[12, 8], [12, 9], [11, 10]],          // 雙手拿在胸前
    dig: [[12, 8], [12, 9], [11, 10], [11, 11]], // 彎腰往前下伸
    digUp: [[12, 8], [12, 9], [11, 8]],          // 抽出一張舉起來
    gesture: [[12, 8], [13, 9], [13, 8]],        // 說話時比手勢（小臂舉起）
    wave: [[12, 8], [13, 7], [14, 6]]
  };
  var POSES = { idle: 2, walk: 2, throw: 2, hurt: 2, ko: 1, cheer: 2, dig: 2, hold: 1, point: 1, sit: 1, talk: 2 };
  var ARM = { wind: ['throw', 0], throw: ['throw', 1], show: ['hold', 0], up: ['cheer', 0], shield: ['hurt', 0], flag: ['point', 0], shrug: ['talk', 1], none: ['idle', 0] };
  var P2POSE = { stand: ['idle', 0], wind: ['throw', 0], throw: ['throw', 1], flag: ['point', 0], browse: ['dig', 0], hurt: ['hurt', 0] };
  function poseSetup(pose, frame) {
    var P = { R: 'down', Lf: 'down', legs: 'stand', up: [0, 0], head: [0, 0], hop: 0, ko: false, held: null };
    switch (pose) {
      case 'idle': if (frame === 1) P.up = [0, 1]; break;
      case 'walk': P.legs = frame ? 'stepR' : 'stepL'; if (frame) P.Lf = 'swing'; else P.R = 'swing'; break;
      case 'throw': P.R = frame ? 'out' : 'wind'; P.held = 'hand'; if (frame) P.up = [1, 0]; else P.up = [-1, 0]; break;
      case 'hurt': P.R = 'flail'; P.Lf = 'flail'; P.head = frame ? [-2, 0] : [-3, 0]; P.up = frame ? [-1, 0] : [-2, 0]; break;
      case 'ko': P.ko = true; break;
      case 'cheer': P.R = 'up'; P.Lf = 'up'; if (frame) P.hop = 3; break;
      case 'dig': P.head = [0, 3]; P.R = frame ? 'digUp' : 'dig'; P.Lf = 'dig'; P.held = frame ? 'hand' : null; break;
      case 'hold': P.R = 'hold'; P.Lf = 'hold'; P.held = 'chest'; break;
      case 'point': P.R = 'out'; P.held = 'hand'; break;
      case 'sit': P.up = [0, 3]; P.legs = 'sit'; break;
      case 'talk': P.R = frame ? 'wave' : 'gesture'; break;
    }
    return P;
  }

  // ===================================================================== 組合（小人格層）
  // op＝{ cells:[[c, r, ch]], dx, dy }（dx, dy 美術格）。回傳 { ops, pts:{ 名稱:[c+0.5, r+0.5] } }（pts 在小人格、未翻面）
  function layerCells(layer, out, filt) {
    if (!layer) return out;
    for (var i = 0; i < layer.rows.length; i++) {
      var row = layer.rows[i], r = layer.y + i;
      for (var c = 0; c < row.length; c++) { var ch = row[c]; if (ch !== '.' && ch !== ' ' && (!filt || filt(c, r, ch))) out.push([c, r, ch]); }
    }
    return out;
  }
  // ---- v20 細部圖：op.u＝1（格子是美術格）。mask(欄, 列)＝只畫在這幾格上
  function artPx(list, out, mask, up) {
    [].concat(list || []).forEach(function (l) {
      if (l) l.rows.forEach(function (row, j) { for (var i = 0; i < row.length; i++) { var ch = row[i], x = l.x + i, y = l.y + j; if (ch !== '.' && ch !== ' ' && (!mask || mask(Math.floor(x / 3), Math.floor(y / 3)))) out.push([x, y, ch]); } });
    });
    return out;
  }
  function flipK(k, c) { return { x: 2 * c - k.x - k.rows[0].length, y: k.y, rows: k.rows.map(function (r) { return (r + '.'.repeat(k.rows[0].length - r.length)).split('').reverse().join(''); }) }; }   // 對著 c 左右翻
  function eyeArt(E, side) {   // 左眼 x18、右眼 x27、側面 x30；列 4＝y12
    if (!E || !E.e) return []; var one = function (e, X) { return { x: X + e[0], y: 12 + e[1], rows: e[2].split('/') }; }, L0 = one(E.e, 18), R0 = E.r ? one(E.r, 27) : E.same ? one(E.e, 27) : flipK(L0, 24);
    if (side) { R0 = E.r ? one(E.r, 30) : E.same ? one(E.e, 30) : flipK(one(E.e, 30), 31.5); return [R0]; }
    return [L0, R0];
  }
  function runs3(cells, f) {   // 同一列連在一起的格子：[左欄, 列, 幾格]
    var o = [], s = cells.filter(f).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; }), l = null;
    s.forEach(function (x) { if (l && l[1] === x[1] && l[0] + l[2] === x[0]) l[2]++; else if (!(l && l[1] === x[1] && x[0] < l[0] + l[2])) { l = [x[0], x[1], 1]; o.push(l); } });
    return o;
  }
  // 鞋（cells 裡的 S 那幾格）：高筒的把小腿那一列也換成鞋，回傳要疊上去的細部
  function shoeFix(s, cells, side, flare, sit) {
    var K0 = SHOES_[s.shoes] || SHOES_.plain, o = [], rs = runs3(cells, function (x) { return x[2] === 'S'; });
    if (K0.hi && !sit) rs.forEach(function (r) { cells.forEach(function (x) { if (x[1] === r[1] - 1 && x[0] >= r[0] && x[0] < r[0] + r[2] && x[2] !== 'S') x[2] = 'S'; }); });
    rs.forEach(function (r) { if (r[2] > 1) o = o.concat(shoeArt(s.shoes || 'plain', r[0] * 3, r[2] * 3, r[1] * 3, side, flare)); });
    return o;
  }
  function hairRange(ls) { var lo = -99, hi = 99; ls.forEach(function (l) { if (l) l.rows.forEach(function (r, i) { if (r.indexOf('H') >= 0) { lo = Math.max(lo, l.y + i); hi = Math.min(hi, l.y + i); } }); }); return [lo, hi]; }
  var HOLDPOSE = { idle: 1, walk: 1, talk: 1, sit: 1, cheer: 1 };
  function cellMap(cells, letters) { var m = {}; cells.forEach(function (x) { m[x[0] + ',' + x[1]] = x[2]; }); return function (c, r) { var v = m[c + ',' + r]; return !!v && letters.indexOf(v) >= 0; }; }
  function patPx(P, letter, cells, letters, x0, y0, out) {   // 整件的圖案
    var mk = cellMap(cells, letters);
    cells.forEach(function (q) { if (!mk(q[0], q[1])) return; for (var j = 0; j < 3; j++) for (var i = 0; i < 3; i++) { var x = q[0] * 3 + i, y = q[1] * 3 + j, v = P.all(x - x0 + 60, y - y0 + 60); if (v) out.push([x, y, v === true ? letter : letter === 'J' ? 'l' : v]); } });
    return out;
  }
  function shirtArt(v) {   // 畫的、印的（正面 24×15，左上角 x12 y21）
    var out = [], i, p;
    if (v.charAt(0) === 'p') { for (i = 0; i < 360; i++) if (v[i + 2] !== '.') out.push([12 + i % AW, 21 + Math.floor(i / AW), v[i + 2]]); return out; }
    p = v.split(':'); for (var y = -1; y <= CW; y++) for (var x = -1; x <= CW; x++) { var e = x < 0 || y < 0 || x === CW || y === CW, k = e ? 0 : parseInt(p[3][y * CW + x], 16) * 6; out.push([17 + x + 1, 21 + y + 1, e ? 'k' : '#' + p[2].substr(k, 6)]); }
    return out;
  }
  // 鞋：x 左緣、w 寬（美術格）、y 上緣；up＝有沒有蓋到小腿
  function shoeArt(kind, x, w, y, side, flare) {
    var o = [], row = function (yy, ch, a, b) { for (var i = a || 0; i < (b == null ? w : b); i++) o.push([x + i, y + yy, ch]); }, dot = function (i, yy, ch) { o.push([x + i, y + yy, ch]); };
    if (kind === 'sneak') { row(2, 'w'); dot(side ? w - 5 : 3, 0, 'w'); dot(side ? w - 4 : 4, 1, 'w'); dot(side ? w - 6 : 5, 0, 'w'); }
    else if (kind === 'canvas') { row(2, 'w'); if (side) { row(1, 'w', w - 3); } else { row(1, 'w', 1, w - 1); dot(4, 0, 'w'); } }
    else if (kind === 'high') { row(2, 'w'); if (side) { row(1, 'w', w - 2); dot(w - 6, -2, 'w'); dot(w - 5, 0, 'w'); dot(w - 6, -1, 'z'); } else { [-3, -1].forEach(function (k) { row(k, 'w', 3, 6); }); dot(4, 0, 'w'); } }
    else if (kind === 'boots') { row(2, 'z'); row(1, 'y', 0, w); if (side) { dot(w - 6, -2, 'z'); dot(w - 6, 0, 'z'); } else [-3, -1].forEach(function (k) { row(k, 'z', 3, 6); }); }
    else if (kind === 'rain') { row(-3, 'z'); row(2, 'z'); dot(1, -1, 'w'); dot(1, 0, 'w'); }
    else if (kind === 'platform') { row(1, 'z'); row(2, 'z'); row(1, 'S', 0, 1); }
    else if (kind === 'sandal') { row(0, 's'); row(1, 's'); row(2, 'z'); row(0, 'S', side ? 1 : 0, side ? 3 : 2); if (!side) row(0, 'S', w - 2); row(1, 'S', side ? w - 5 : 2, side ? w - 3 : w - 2); }
    else if (kind === 'slip') { row(0, 's'); row(1, 's'); row(2, 'w'); row(0, 'b', side ? w - 6 : 1, side ? w - 2 : w - 1); row(1, 'b', side ? w - 7 : 0, side ? w - 2 : w); }
    else if (kind === 'mary') { row(0, 'w'); row(0, 'S', side ? w - 6 : 3, side ? w - 5 : 6); dot(side ? w - 3 : 2, 1, 'w'); }
    else if (kind === 'skate') { row(1, 'w'); row(2, null); o = o.filter(function (q) { return q[2]; }); [0, w - 3].forEach(function (k) { dot(k, 2, 'k'); dot(k + 1, 2, 'y'); dot(k + 2, 2, 'k'); }); for (var i = 3; i < w - 3; i++) dot(i, 2, 'e'); if (!side) row(-1, 'w', 3, 6); }
    if (flare) { row(0, 'L', -1, w + 1); row(1, 'L', -2, w + 2); }
    return o;
  }
  function wristArt(kind, cells, cv, out) {   // cells＝手臂那幾格；最後一格是手掌、前一格是手腕
    var h = cells[cells.length - 1], w = cells[cells.length - 2] || h, x = w[0] * 3, y = w[1] * 3, X = h[0] * 3, Y = h[1] * 3, i;
    if (kind === 'watch') { for (i = 0; i < 3; i++) { out.push([x + i, y + 1, 'W']); out.push([x + i, y + 2, 'W']); } out.push([x + 1, y + 1, 'y']); }
    else if (kind === 'band') for (i = 0; i < 9; i++) out.push([x + i % 3, y + (i / 3 | 0), i > 2 && i < 6 ? 'w' : 'W']);
    else if (kind === 'spike') { for (i = 0; i < 6; i++) out.push([x + i % 3, y + 1 + (i / 3 | 0), 'W']); out.push([x + (x > 22 ? 3 : -1), y + 1, 'e']); out.push([x + 1, y, 'e']); out.push([x + (x > 22 ? 3 : -1), y - 1, 'e']); }
    else if (kind === 'beads') for (i = 0; i < 3; i++) { out.push([x + i, y + 2, 'W']); out.push([x + i, y + 1, i % 2 ? 'y' : 'c']); }
    else if (kind === 'tattoo') cells.forEach(function (q) { if (q[2] === 's') { out.push([q[0] * 3 + 1, q[1] * 3, 'W']); out.push([q[0] * 3, q[1] * 3 + 1, 'W']); out.push([q[0] * 3 + 2, q[1] * 3 + 2, 'W']); } });
    void X; void Y; return out;
  }
  function build(s, pose, frame, back) {
    var P = poseSetup(pose, frame);
    var hair = HAIR_[s.hair] || HAIR_.neat, hat = HATS_[s.hat] || HATS_.none, top = TOPS_[s.top] || TOPS_.tee, bot = BOTTOMS_[s.bottom] || BOTTOMS_.pants;
    var gl = GLASSES_[s.glasses], fc = FACIAL_[s.facial], nk = NECKS_[s.neck], bg = BAGS_[s.bag], preset = s.head && HEADS[s.head];
    var cut = (hat && hat.f) ? hat.cut : -99, ops = [], pts = {};
    var up = P.up, hd = [P.up[0] + P.head[0], P.up[1] + P.head[1]];
    function op(cells, d) { if (cells.length) ops.push({ cells: cells, dx: d[0], dy: d[1] - P.hop }); }
    function art(cells, d) { if (cells && cells.length) ops.push({ u: 1, cells: cells, dx: d[0], dy: d[1] - P.hop }); }
    var noCut = function (c, r) { return r > cut; }, dir0 = back ? 'back' : 'front', HR = hairRange([hair.f, back ? null : hair.b]);
    if (back) HR = [Math.max(hair.bk, hairRange([hair.bb || hair.b])[0]), HR[1]];
    function dy(cells) { return dyed(cells, s.dye, dir0, HR[0], HR[1]); }
    // 1 頭髮後層（正面：在身體後面）＋帽 T 的帽子
    if (!back && bg && bg.fb) op(layerCells(bg.fb, []), up);
    if (!back && hair.b && !preset) op(dy(layerCells(hair.b, [], noCut)), hd);
    if (!back && top.hood) op(layerCells(top.hood, []), up);
    // 2 腿＋鞋
    var lo = [], shoeRow = 14;
    function shoe(cs, row) { for (var c = cs; c < cs + 3; c++) lo.push([c, row, 'S']); }
    if (P.legs === 'sit') {
      shoe(4, 14); shoe(9, 14);
      if (bot.skirt) layerCells(L(13, [bot.f.rows[1]]), lo); else lo.push.apply(lo, [4, 5, 6, 7, 8, 9, 10, 11].map(function (c) { return [c, 13, 'L']; }));
    } else {
      var liftL = P.legs === 'stepL', liftR = P.legs === 'stepR';
      shoe(4, liftL ? 13 : shoeRow); shoe(9, liftR ? 13 : shoeRow);
      var bc = layerCells(back && bot.back ? bot.back : bot.f, []);
      if (!bot.skirt && (liftL || liftR)) bc = bc.filter(function (x) { return !(x[1] === 13 && (liftL ? x[0] <= 7 : x[0] >= 8)); });
      lo = lo.concat(bot.skirt ? bc : bc);
      if (!bot.skirt) {   // 抬起來那隻：鞋子要在褲管前面（把那一列的鞋子再補一次在最上層）
        var lifted = lo.filter(function (x) { return x[2] === 'S' && x[1] === 13; }); lo = lo.filter(function (x) { return !(x[2] === 'S' && x[1] === 13); }).concat(lifted);
      }
    }
    // 鞋要在褲子後面（原版鞋在 14 列、褲子不到）；裙子長的會蓋過鞋（長裙自己畫鞋尖）
    var shoes = lo.filter(function (x) { return x[2] === 'S'; }), rest = lo.filter(function (x) { return x[2] !== 'S'; });
    var all0 = bot.skirt ? shoes.concat(rest) : rest.concat(shoes), sArt = shoeFix(s, all0, false, bot.flare, P.legs === 'sit');
    if (bot.skirt && sArt.length) { op(shoes, [0, 0]); art(sArt, [0, 0]); op(rest, [0, 0]); } else op(all0, [0, 0]);
    var legC = all0.filter(function (x) { return x[2] === 'L'; }), bpt = s.bpat && BPATS_[s.bpat];
    if (bpt && bpt.all) art(patPx(bpt, 'J', legC, 'L', 12, 36, []), [0, 0]);
    if (bot.a) art(artPx(back ? (bot.ab === '=' ? bot.a : bot.ab) : bot.a, [], cellMap(legC, 'L')), [0, 0]);
    if (!bot.skirt) art(sArt, [0, 0]);
    // 3 上衣
    var torso = layerCells(back && top.back && top.back !== 'plain' ? top.back : (back && top.back === 'plain' ? L(7, ['....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....', '....TTTTTTTT....']) : top.f), []);
    if (P.legs === 'sit') { /* 坐下：上衣原樣，整個上身往下一格 */ }
    op(torso, up);
    var inT = cellMap(torso, 'TUws'), pt = s.pat && PATS_[s.pat];
    if (pt && pt.all) art(patPx(pt, 'P', torso, 'T', 12, 21, []), up);
    if (pt && pt.a && top.pr) { var pr = pt.a.split('/'); art(artPx(K(24 - Math.round(pr[0].length / 2), 28 - Math.floor(pr.length / 2), pt.a), [], inT), up); }
    if (top.a) art(artPx(back ? (top.ab === '=' ? top.a : top.ab) : top.a, [], cellMap(torso, 'TUwsknpyg')), up);
    if (s.art && top.pr && !back) { var ia = cellMap(torso, 'TUws'); art(shirtArt(s.art).filter(function (q) { return ia(Math.floor(q[0] / 3), Math.floor(q[1] / 3)); }), up); }
    if (bot.over) op(layerCells(back && bot.overBack ? bot.overBack : bot.over, []), up);
    // 4 包、頸飾
    var bagL = bg && (back && bg.back ? bg.back : bg.f);
    var onBack = bg && (bg.id === 'backpack' || !!bg.fb);
    if (bagL && !(back && onBack)) op(layerCells(bagL, []), up);
    if (bg && !(back && onBack)) art(artPx(back ? bg.ab : bg.a, []), up);
    var nkL = nk && nk.f ? (!back ? nk.f : ('back' in nk ? nk.back : L(7, [nk.f.rows[0]]))) : null;
    if (nkL) op(layerCells(nkL, []), up);
    if (nk && nk.a) art(artPx(back ? nk.ab : nk.a, []), up);
    // 5 手
    function arm(name, mirror) {
      var chain = ARMS[name] || ARMS.down, cells = [];
      for (var i = 0; i < chain.length; i++) {
        var c = mirror ? 15 - chain[i][0] : chain[i][0], r = chain[i][1];
        cells.push([c, r, i < top.sl ? top.arm || 'T' : s.wrist === 'gloves' && i === chain.length - 1 ? 'W' : 's']);
      }
      var h = chain[chain.length - 1]; pts[mirror ? 'handB' : 'hand'] = [(mirror ? 15 - h[0] : h[0]) + 0.5, h[1] + 0.5, up];
      return cells;
    }
    [[P.Lf, true], [P.R, false]].forEach(function (q) {
      var ac = arm(q[0], q[1]); op(ac, up);
      if (pt && pt.all && !top.arm) art(patPx(pt, 'P', ac, 'T', 12, 21, []), up);
      if (s.wrist) art(wristArt(s.wrist, ac, null, []), up);
    });
    if (back && onBack) op(layerCells(bg.back, []), up);
    // 6 頭
    var headC = [];
    if (preset) layerCells(back ? preset.back : preset.f, headC);
    else {
      layerCells(HEAD_BASE, headC, back ? null : null);
      if (back) headC = headC.map(function (x) { return x[2] === 'k' ? [x[0], x[1], 's'] : x; });
      else if (s.eyeColor) headC.forEach(function (x) { if (x[2] === 'k') x[2] = 'E'; });
    }
    op(headC, hd);
    var eyes = s.eyes && EYES_[s.eyes], hairOn = {};
    function eyeOp() { if (eyes) { art([18, 27].reduce(function (o, x) { for (var i = 0; i < 9; i++) o.push([x + i % 3, 12 + (i / 3 | 0), 's']); return o; }, []), hd); art(artPx(eyeArt(eyes), []), hd); } }
    if (!preset) {
      if (back) {
        // 背面：頭髮蓋住後腦（光頭、龐克頭除外），長髮再往下蓋到背上
        var fill = [];
        if (hair.bk >= 0) {
          HEAD_BASE.rows.forEach(function (row, i) { var r = HEAD_BASE.y + i; if (r > hair.bk || r <= cut || r < (hair.bt || -9)) return; for (var c = 0; c < 16; c++) if (row[c] !== '.') fill.push([c, r, 'H']); });
          for (var r2 = 7; r2 <= hair.bk; r2++) for (var c2 = 4; c2 <= 11; c2++) fill.push([c2, r2, 'H']);
        }
        op(dy(fill), hd);
        if (hair.b && !hair.bb) op(dy(layerCells(hair.b, [], noCut)), hd);   // 馬尾：背面只畫正中那條（bb），不再兩條
        op(dy(layerCells(hair.f, [], noCut)), hd);
        if (hair.bb) op(dy(layerCells(hair.bb, [], noCut)), hd);
      } else {
        if (fc && fc.f) op(layerCells(fc.f, []), hd);
        if (fc && fc.a) art(artPx(fc.a, []), hd);
        if (s.mouth) art(artPx(MOUTHS_[s.mouth].a, []), hd);
        if (hair.cov) eyeOp();
        var hf = dy(layerCells(hair.f, [], noCut)); op(hf, hd);
        hf.forEach(function (x) { hairOn[x[0] + ',' + x[1]] = 1; });
        var onFace = function (c, r) { return !hairOn[c + ',' + r]; };
        marksOf(s.marks).forEach(function (m) { var M = MARKS[MARKN[m]]; art(artPx(M.a, [], m === 'sweat' ? null : onFace), hd); });
        if (!hair.cov && !(gl && gl.f && gl.eye)) eyeOp();
        if (gl && gl.f) op(layerCells(gl.f, []), hd);
        if (gl && gl.f && gl.eye) eyeOp();
        if (s.brow) art(artPx(eyeArt(BROWS_[s.brow]), [], hair.cov ? onFace : null), hd);
        if (gl && gl.a) art(artPx(gl.a, []), hd);
      }
      if (hat && hat.f) op(layerCells(back && hat.back ? hat.back : hat.f, []), hat.neck ? up : hd);
      if (hat && hat.f) art(artPx(back ? hat.ab : hat.a, []), hd);
      var er = s.ear && EARS_[s.ear]; if (er && er.a && (!back || /^(hoop|bighoop|cross|pearl|feather)$/.test(er.id))) art(artPx(er.a, []), hd);
    }
    if (s.hold && HOLDPOSE[pose] && P.R !== 'hold' && !(back && pose === 'cheer')) { var hp = pts.hand, hk = HOLDS_[s.hold].a; art(artPx(K(Math.round((hp[0] - 0.5) * 3) + hk.x, Math.round((hp[1] - 0.5) * 3) + hk.y, hk.rows.join('/')), []), up); }
    // 錨點（小人格中心、未翻面；第三個值＝那一層的美術格位移）
    pts.face = [8, 4.5, hd]; pts.chest = [8, 9.5, up]; pts.foot = [8, 15, [0, 0]];
    pts.seat = [8, P.legs === 'sit' ? 13 : 12, [0, 0]];
    pts.held = P.held === 'chest' ? [8, 10, up] : P.held === 'hand' ? pts.hand : null;
    return { ops: ops, pts: pts, P: P };
  }
  // 側面（朝右；只給 idle／walk）：idle 兩格＝呼吸（第 2 格上身沉 1 美術格）；walk 第 0 格＝站（兩腿併、手垂著）、第 1 格＝跨步（上身沉 1 格、近手往前、遠手往後）
  //   疊的順序（由後往前）：身後層 sdb（長髮、帽 T 的帽子、身後的包）→ 遠手 → 腿＋鞋 → 上衣 → 吊帶 → 包 → 近手 → 頸飾 → 頭（側臉）→ 鬍 → 頭髮 → 眼鏡 → 帽
  function hasSide(s) { return !s.head || !HEADS[s.head] || !!SIDE.head[s.head]; }
  function buildSide(s, pose, frame) {
    var stride = pose === 'walk' && frame === 1;
    var P = { R: stride ? 'fwd' : 'down', Lf: stride ? 'back' : null, legs: stride ? 'stride' : 'stand', up: frame === 1 ? [0, 1] : [0, 0], head: [0, 0], hop: 0, ko: false, held: null };
    var top = TOPS_[s.top] || TOPS_.tee, hatP = HATS_[s.hat] || HATS_.none, preset = s.head && HEADS[s.head];
    var hair = SIDE.hair[s.hair] || SIDE.hair.neat, hat = SIDE.hat[s.hat], tp = SIDE.top[s.top] || SIDE.top.tee, bot = SIDE.bottom[s.bottom] || SIDE.bottom.pants;
    var gl = SIDE.glasses[s.glasses], fc = SIDE.facial[s.facial], nk = SIDE.neck[s.neck], bg = SIDE.bag[s.bag];
    var cut = hat ? (hat.cut != null ? hat.cut : hatP.cut) : -99, ops = [], pts = {};
    var up = P.up, hd = up;
    function op(cells, d) { if (cells.length) ops.push({ cells: cells, dx: d[0], dy: d[1] }); }
    function art(cells, d) { if (cells && cells.length) ops.push({ u: 1, cells: cells, dx: d[0], dy: d[1] }); }
    var noCut = function (c, r) { return r > cut; }, HR = hairRange([hair.sd, hair.sdb]), pt = s.pat && PATS_[s.pat];
    function dy(cells) { return dyed(cells, s.dye, 'side', HR[0], HR[1]); }
    function arm(name, key) {
      var chain = SARMS[name], cells = [];
      var sl = top.sl ? top.sl + 1 : 0;
      for (var i = 0; i < chain.length; i++) cells.push([chain[i][0], chain[i][1], i < sl ? (top.arm ? 'Y' : 'X') : s.wrist === 'gloves' && i === chain.length - 1 ? 'W' : 's']);
      var h = chain[chain.length - 1]; pts[key] = [h[0] + 0.5, h[1] + 0.5, up];
      return cells;
    }
    // 1 身後
    if (!preset && hair.sdb) op(dy(layerCells(hair.sdb, [], noCut)), hd);
    if (tp.sdb) op(layerCells(tp.sdb, []), up);
    if (bg && bg.sdb) op(layerCells(bg.sdb, []), up);
    if (P.Lf) op(arm(P.Lf, 'handB'), up);
    // 2 腿＋鞋（站／跨步）
    var botP = BOTTOMS_[s.bottom] || BOTTOMS_.pants, lgC = layerCells(bot.legs[stride ? 1 : 0], []), sArt = s.bottom === 'longskirt' ? [] : shoeFix(s, lgC, true, botP.flare, botP.skirt), bpt = s.bpat && BPATS_[s.bpat];
    op(lgC, [0, 0]);
    if (bpt && bpt.all) art(patPx(bpt, 'J', lgC, 'L', 12, 36, []), [0, 0]);
    if (botP.as) art(artPx(botP.as, [], cellMap(lgC, 'L')), [0, 0]);
    art(sArt, [0, 0]);
    // 3 上衣、吊帶
    var tC = layerCells(tp.sd, []); op(tC, up);
    if (pt && pt.all) art(patPx(pt, 'P', tC, 'T', 12, 21, []), up);
    if (top.as) art(artPx(top.as, [], cellMap(tC, 'TUwsknpyg')), up);
    if (bot.over) op(layerCells(bot.over, []), up);
    // 4 包
    if (bg && bg.sd) op(layerCells(bg.sd, []), up);
    if (bg && bg.as) art(artPx(bg.as, []), up);
    // 5 近手、頸飾（圍巾繞過肩頭，蓋在手臂上面）
    var aC = arm(P.R, 'hand'); op(aC, up);
    if (s.wrist) art(wristArt(s.wrist, aC, null, []), up);
    if (!pts.handB) pts.handB = pts.hand;
    if (nk && nk.sd) op(layerCells(nk.sd, []), up);
    if (nk && nk.as) art(artPx(nk.as, []), up);
    // 6 頭
    var sH = layerCells(preset ? SIDE.head[s.head] : SIDE_HEAD, []);
    if (!preset && s.eyeColor) sH.forEach(function (x) { if (x[2] === 'k') x[2] = 'E'; });
    op(sH, hd);
    if (!preset) {
      var eyes = s.eyes && EYES_[s.eyes], hairOn = {}, glP = GLASSES_[s.glasses], cov = (HAIR_[s.hair] || {}).cov;
      var eyeOp = function () { if (eyes) { var o = []; for (var i = 0; i < 9; i++) o.push([30 + i % 3, 12 + (i / 3 | 0), 's']); art(o, hd); art(artPx(eyeArt(eyes, true), []), hd); } };
      if (fc && fc.sd) op(layerCells(fc.sd, []), hd);
      if (fc && fc.as) art(artPx(fc.as, []), hd);
      if (s.mouth) art(artPx(MOUTHS_[s.mouth].as, []), hd);
      if (cov) eyeOp();
      if (hair.sd) { var hf = dy(layerCells(hair.sd, [], noCut)); op(hf, hd); hf.forEach(function (x) { hairOn[x[0] + ',' + x[1]] = 1; }); }
      var onFace = function (c, r) { return !hairOn[c + ',' + r]; };
      marksOf(s.marks).forEach(function (m) { art(artPx(MARKS[MARKN[m]].as, [], m === 'sweat' ? null : onFace), hd); });
      var over = gl && gl.sd && glP && glP.eye;
      if (!cov && !over) eyeOp();
      if (gl && gl.sd) op(layerCells(gl.sd, []), hd);
      if (over) eyeOp();
      if (s.brow) art(artPx(eyeArt(BROWS_[s.brow], true), [], cov ? onFace : null), hd);
      if (gl && gl.as) art(artPx(gl.as, []), hd);
      if (hat && hat.sd) op(layerCells(hat.sd, []), hatP.neck ? up : hd);
      if (hat && hat.as) art(artPx(hat.as, []), hd);
      var er = s.ear && EARS_[s.ear]; if (er && er.as) art(artPx(er.as, []), hd);
    }
    if (s.hold) { var hk = HOLDS_[s.hold].a, hp = pts.hand; art(artPx(K(Math.round((hp[0] - 0.5) * 3) + hk.x, Math.round((hp[1] - 0.5) * 3) + hk.y, hk.rows.join('/')), []), up); }
    pts.face = [9.5, 4.5, hd]; pts.chest = [8, 9.5, up]; pts.foot = [8, 15, [0, 0]]; pts.seat = [8, 12, [0, 0]]; pts.held = null;
    return { ops: ops, pts: pts, P: P };
  }

  // ===================================================================== 光柵化（美術格：1 小人格＝3×3）
  var C0 = -6, R0 = -6, GC = 28, GR = 25;          // 格子範圍：欄 −6…21、列 −6…18
  var BW = GC * 3 + 2, BH = GR * 3 + 2;            // 外框留 1 格給描邊
  function ax0(c) { return 1 + (c - C0) * 3; }
  function ay0(r) { return 1 + (r - R0) * 3; }
  var memo = new Map(), MEMO_MAX = 60;   // v186：600 → 60。畫好的成品圖另外有快取（cvCache、shop.js charCache），這份只是原始格子，留最近用的就夠（以前打越多場越重）
  function keyOf(s, pose, frame, o) { return JSON.stringify(s) + '|' + pose + '|' + frame + '|' + (o.flip ? 1 : 0) + o.dir.charAt(0) + (o.outline ? 1 : 0) + (o.shade ? 1 : 0) + '|' + (o.tint || '') + '|' + (o.sil || '') + '|' + o.mode + (o.bare ? '!' : ''); }
  // 朝向：dir 'front'｜'back'｜'side'（DIRS 裡的才算）；沒給 dir 時讀舊的 back:true；倒地一律正面；
  //       側面只有站（idle）、走（walk），其他姿勢（對決、翻箱、丟牌、拿東西…）退回正面；沒有側面頭的 NPC 預設頭也退回正面
  var DIRS = ['front', 'back', 'side'], SIDE_POSES = { idle: 1, walk: 1 };
  function dirOf(opts, pose) {
    var d = DIRS.indexOf(opts.dir) >= 0 ? opts.dir : (opts.back ? 'back' : 'front');
    if (d === 'side' && !SIDE_POSES[pose]) return 'front';
    return pose === 'ko' ? 'front' : d;
  }
  function compose(spec, pose, frame, opts) {
    opts = opts || {};
    var s = normalize(opts.wear ? Object.assign({}, normalize(spec), opts.wear) : spec);
    pose = POSES[pose] ? pose : (ARM[pose] ? ARM[pose][0] : (P2POSE[pose] ? P2POSE[pose][0] : 'idle'));
    frame = ((frame | 0) % POSES[pose] + POSES[pose]) % POSES[pose];
    var plain = !!opts.plain, mode = opts.mode === 'sprite' ? 'sprite' : 'art';
    var tint = opts.tint ? (typeof opts.tint === 'string' ? opts.tint + '@0.45' : opts.tint.color + '@' + (opts.tint.a == null ? 0.45 : opts.tint.a)) : '';
    var o = { flip: !!opts.flip, dir: dirOf(opts, pose), outline: !plain && opts.outline !== false && mode === 'art', shade: !plain && opts.shade !== false && mode === 'art', tint: tint, sil: opts.sil || '', mode: mode, bare: !!opts.bare };
    if (o.dir === 'side' && !hasSide(s)) o.dir = 'front';
    var key = keyOf(s, pose, frame, o);
    var hit = memo.get(key); if (hit) { memo.delete(key); memo.set(key, hit); return hit; }
    var res = mode === 'sprite' ? composeSprite(s, pose, frame, o) : composeArt(s, pose, frame, o);
    memo.set(key, res); if (memo.size > MEMO_MAX) memo.delete(memo.keys().next().value);
    return res;
  }
  // 小人格層 → 一張格子圖（倒地＝整張轉 90°）
  function cellsOf(s, pose, frame, o) {
    var B = o.dir === 'side' ? buildSide(s, pose, frame) : build(s, pose === 'ko' ? 'idle' : pose, pose === 'ko' ? 0 : frame, o.dir === 'back'), col = resolver(s);
    var ops = B.ops.filter(function (op) { return !op.u || (o.mode === 'art' && !o.bare); }).map(function (op) { return { u: op.u, dx: op.dx, dy: op.dy, cells: op.cells.map(function (x) { return [x[0], x[1], x[2], col(x[2])]; }) }; });
    var pts = {}; Object.keys(B.pts).forEach(function (k) { var p = B.pts[k]; if (p) pts[k] = [p[0], p[1], p[2] ? p[2][0] : 0, (p[2] ? p[2][1] : 0) - B.P.hop]; });
    if (pose === 'ko') {
      // 倒地：往後倒（頭朝背後＝左），整張格子逆時針轉 90°，躺在地上（最低一列＝第 14 列）
      var rot = function (c, r) { return [r + 1, (15 - c) + 2]; };
      ops = ops.map(function (op) { return { u: op.u, dx: 0, dy: 0, cells: op.cells.map(function (x) { var q = op.u ? [x[1] + 3, 53 - x[0]] : rot(x[0], x[1]); return [q[0], q[1], x[2], x[3]]; }) }; });
      var P2 = {}; Object.keys(pts).forEach(function (k) { var q = rot(pts[k][0] - 0.5, pts[k][1] - 0.5); P2[k] = [q[0] + 0.5, q[1] + 0.5, 0, 0]; });
      P2.foot = [8, 15, 0, 0]; P2.seat = [8, 13, 0, 0]; pts = P2;
    }
    if (o.flip) {
      ops.forEach(function (op) { op.dx = -op.dx; op.cells.forEach(function (x) { x[0] = (op.u ? 47 : 15) - x[0]; }); });
      Object.keys(pts).forEach(function (k) { pts[k][0] = 16 - pts[k][0]; pts[k][2] = -pts[k][2]; });
    }
    return { ops: ops, pts: pts };
  }
  function finishColor(hex, o) {
    if (o.sil) return hex6(o.sil);
    if (o.tint) { var t = o.tint.split('@'); return mix(hex, t[0], +t[1]); }
    return hex;
  }
  function composeArt(s, pose, frame, o) {
    var G = cellsOf(s, pose, frame, o), N = BW * BH;
    var colr = new Array(N), cls = new Uint8Array(N), ox = new Int16Array(N), oy = new Int16Array(N), chs = new Array(N);
    G.ops.forEach(function (op) {
      if (op.u) { op.cells.forEach(function (x) { var X = 1 + x[0] - C0 * 3 + op.dx, Y = 1 + x[1] - R0 * 3 + op.dy, i = Y * BW + X; if (!x[3] || X < 0 || Y < 0 || X >= BW || Y >= BH) return; colr[i] = x[3]; cls[i] = 0; chs[i] = x[2]; }); return; }
      op.cells.forEach(function (x) {
        if (!x[3]) return;
        var X0 = ax0(x[0]) + op.dx, Y0 = ay0(x[1]) + op.dy, k = clsOf(x[2], x[3]);
        for (var yy = 0; yy < 3; yy++) for (var xx = 0; xx < 3; xx++) {
          var X = X0 + xx, Y = Y0 + yy; if (X < 0 || Y < 0 || X >= BW || Y >= BH) continue;
          var i = Y * BW + X; colr[i] = x[3]; cls[i] = k; ox[i] = X0; oy[i] = Y0; chs[i] = x[2];
        }
      });
    });
    var out = colr.slice();
    if (o.shade) {
      for (var Y = 0; Y < BH; Y++) for (var X = 0; X < BW; X++) {
        var i = Y * BW + X, c = colr[i], k = cls[i]; if (!c || !k) continue;
        var sx = X - ox[i], sy = Y - oy[i], hit = false;
        if (sx === 2) { var rc = X + 1 < BW ? colr[i + 1] : null; if (!rc) hit = true; }
        if (!hit && sy === 2) {
          var bi = i + BW, bc = Y + 1 < BH ? colr[bi] : null, bk = bc ? cls[bi] : 0;
          if (!bc) hit = k !== 4 || true;
          else if (bc !== c && bk !== 0) {
            if (k === 1) hit = bk === 3;                    // 下巴、手：只在落到衣服上時
            else if (k === 2) hit = bk === 1 || bk === 3;   // 頭髮：落到臉、衣服
            else if (k === 3) hit = bk !== 4 && !(chs[i] === 'T' && chs[bi] === 'U') && !(chs[i] === 'U' && chs[bi] === 'T'); // 布料：換塊的地方（同件衣服的花紋不打）
          }
        }
        if (hit) out[i] = shadeOf(c);
      }
    }
    if (o.outline) {
      var ol = out.slice();
      for (var Y2 = 0; Y2 < BH; Y2++) for (var X2 = 0; X2 < BW; X2++) {
        var j = Y2 * BW + X2; if (out[j]) continue;
        if ((X2 > 0 && out[j - 1]) || (X2 < BW - 1 && out[j + 1]) || (Y2 > 0 && out[j - BW]) || (Y2 < BH - 1 && out[j + BW])) ol[j] = OUTLINE;
      }
      out = ol;
    }
    // 裁到不透明的範圍
    var x0 = BW, y0 = BH, x1 = -1, y1 = -1;
    for (var q = 0; q < N; q++) if (out[q]) { var qx = q % BW, qy = (q / BW) | 0; if (qx < x0) x0 = qx; if (qx > x1) x1 = qx; if (qy < y0) y0 = qy; if (qy > y1) y1 = qy; }
    if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
    var w = x1 - x0 + 1, h = y1 - y0 + 1, data = new Uint8ClampedArray(w * h * 4), hexes = [];
    for (var yy2 = 0; yy2 < h; yy2++) for (var xx2 = 0; xx2 < w; xx2++) {
      var src = out[(yy2 + y0) * BW + xx2 + x0]; if (!src) continue;
      var fcol = finishColor(src, o), cc = rgb(fcol), d = (yy2 * w + xx2) * 4;
      data[d] = cc[0]; data[d + 1] = cc[1]; data[d + 2] = cc[2]; data[d + 3] = 255;
    }
    var AX = ax0(8) - x0, AY = ay0(15) - y0;   // 腳底中點在這張圖裡的位置
    var anchors = {};
    Object.keys(G.pts).forEach(function (k) { var p = G.pts[k]; anchors[k] = [(ax0(0) + p[0] * 3 + p[2]) - x0 - AX, (ay0(0) + p[1] * 3 + p[3]) - y0 - AY]; });
    anchors.head = [0, -AY];
    anchors.foot = [0, 0];
    return { w: w, h: h, data: data, ax: AX, ay: AY, anchors: anchors, unit: 'art', px: function (x, y) { var v = out[(y + y0) * BW + x + x0]; return v ? finishColor(v, o) : null; } };
  }
  // 原版平面：1 小人格＝1 px，沒有描邊、陰影；姿勢的美術格位移四捨五入到格
  function composeSprite(s, pose, frame, o) {
    var G = cellsOf(s, pose, frame, o), grid = {}, minC = 99, minR = 99, maxC = -99, maxR = -99;
    G.ops.forEach(function (op) {
      var dc = Math.round(op.dx / 3), dr = Math.round(op.dy / 3);
      op.cells.forEach(function (x) { if (!x[3]) return; var c = x[0] + dc, r = x[1] + dr; grid[c + ',' + r] = x[3]; if (c < minC) minC = c; if (c > maxC) maxC = c; if (r < minR) minR = r; if (r > maxR) maxR = r; });
    });
    if (maxC < minC) { minC = maxC = minR = maxR = 0; }
    var w = maxC - minC + 1, h = maxR - minR + 1, data = new Uint8ClampedArray(w * h * 4);
    for (var r = minR; r <= maxR; r++) for (var c = minC; c <= maxC; c++) {
      var v = grid[c + ',' + r]; if (!v) continue; var cc = rgb(finishColor(v, o)), d = ((r - minR) * w + c - minC) * 4;
      data[d] = cc[0]; data[d + 1] = cc[1]; data[d + 2] = cc[2]; data[d + 3] = 255;
    }
    var AX = 8 - minC, AY = 15 - minR, anchors = {};
    Object.keys(G.pts).forEach(function (k) { var p = G.pts[k]; anchors[k] = [p[0] - 8 + p[2] / 3, p[1] - 15 + p[3] / 3]; });
    anchors.head = [0, -AY]; anchors.foot = [0, 0];
    return { w: w, h: h, data: data, ax: AX, ay: AY, anchors: anchors, unit: 'sprite', grid: grid, minC: minC, minR: minR };
  }

  // 原版 16×16 字母圖（每格一個字、配色表）：給 HTML 頭像、舊 P.sprite
  function rows(spec, pose, frame, opts) {
    opts = opts || {};
    var R = compose(spec, pose || 'idle', frame || 0, { mode: 'sprite', flip: opts.flip, dir: opts.dir, back: opts.back, plain: true }), s = normalize(spec);
    var pal = {}, inv = {}, letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', n = 0, out = [];
    // 固定 16×16 框（原版的欄列），姿勢超出去的另外加寬
    var c0 = Math.min(0, R.minC), r0 = Math.min(0, R.minR), c1 = Math.max(15, R.minC + R.w - 1), r1 = Math.max(15, R.minR + R.h - 1);
    for (var r = r0; r <= r1; r++) {
      var line = '';
      for (var c = c0; c <= c1; c++) {
        var v = R.grid[c + ',' + r];
        if (!v) { line += '.'; continue; }
        if (!inv[v]) { var L0 = null; Object.keys(LP).some(function (k) { if (hex6(LP[k]) === v && !pal[k]) { L0 = k; return true; } return false; }); var ch = L0 || letters[n++]; while (pal[ch] && pal[ch] !== v) ch = letters[n++]; inv[v] = ch; pal[ch] = v; }
        line += inv[v];
      }
      out.push(line);
    }
    return { rows: out, pal: pal, ax: 8 - c0, ay: 15 - r0, spec: s };
  }
  // 這一身有沒有細部（表情、花紋、小東西）：有的話頭像也要用美術格畫，不然看不到
  function detailed(s, pose, frame, dir) { return build(s, pose || 'idle', frame || 0, dir === 'back').ops.some(function (o) { return o.u; }); }
  function svgArt(s, size, opts) {
    var pose = POSES[opts.pose] ? opts.pose : 'idle', R = compose(s, pose, opts.frame || 0, { flip: opts.flip, dir: opts.dir, back: opts.back, plain: true }), dx = 24 - R.ax, dy = 45 - R.ay;
    var bot = opts.crop === 'head' ? 30 : opts.crop === 'bust' ? 36 : Math.max(48, dy + R.h), top = Math.min(0, dy), w = 48;
    if (opts.crop === 'head' || opts.crop === 'bust') w = 48 * (bot - top) / bot; else w = Math.max(48, 2 * Math.max(R.ax, R.w - R.ax));
    var x0 = 24 - w / 2, by = {}, out = '';
    runsOf(R).forEach(function (r) { var y = r[0] + dy; if (y < top || y >= bot) return; (by[r[3]] = by[r[3]] || []).push('M' + (r[1] + dx) + ' ' + y + 'h' + (r[2] - r[1]) + 'v1h-' + (r[2] - r[1]) + 'z'); });
    Object.keys(by).forEach(function (k) { out += '<path fill="' + k + '" d="' + by[k].join('') + '"/>'; });
    return '<svg class="pixicon ' + (opts.cls || '') + '" width="' + size + '" height="' + Math.round(size * (bot - top) / w) + '" viewBox="' + [x0, top, w, bot - top].join(' ') + '" shape-rendering="crispEdges" aria-hidden="true">' + out + '</svg>';
  }
  function svg(spec, size, opts) {
    opts = opts || {};
    var ns = normalize(spec); if (detailed(ns, opts.pose, opts.frame, opts.dir)) return svgArt(ns, size || 32, opts);
    var R = rows(spec, opts.pose, opts.frame, opts), rs = R.rows;
    var top = opts.crop === 'head' ? 0 : 0, bot = opts.crop === 'head' ? 10 - (0) : (opts.crop === 'bust' ? 12 : rs.length);
    var r0 = Math.max(0, R.ay - 15 + top), r1 = Math.min(rs.length, R.ay - 15 + bot);
    if (opts.crop !== 'head' && opts.crop !== 'bust') { r0 = 0; r1 = rs.length; }
    var sub = rs.slice(r0, r1), w = sub[0] ? sub[0].length : 16, h = sub.length, rects = '';
    sub.forEach(function (row, y) {
      for (var x = 0; x < row.length;) {
        var ch = row[x]; if (ch === '.') { x++; continue; }
        var x2 = x; while (x2 < row.length && row[x2] === ch) x2++;
        rects += '<rect x="' + x + '" y="' + y + '" width="' + (x2 - x) + '" height="1" fill="' + R.pal[ch] + '"/>';
        x = x2;
      }
    });
    size = size || 32;
    return '<svg class="pixicon ' + (opts.cls || '') + '" width="' + size + '" height="' + Math.round(size * h / w) + '" viewBox="0 0 ' + w + ' ' + h + '" shape-rendering="crispEdges" aria-hidden="true">' + rects + '</svg>';
  }

  // ===================================================================== 畫到 canvas
  var hasDOM = typeof document !== 'undefined' && document.createElement;
  var cvCache = {}, cvN = 0, cvHeld = 0;   // cvHeld＝現在留著幾張（v185：以前拿一直往上加的編號判斷，過 900 之後每畫一張就整包清掉＝等於沒有快取）
  function toCanvas(spec, pose, frame, opts) {
    opts = opts || {};
    var R = compose(spec, pose, frame, opts);
    if (!hasDOM) return null;
    var key = R.__cvKey || (R.__cvKey = 'c' + (++cvN));
    var cv = cvCache[key];
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = R.w; cv.height = R.h;
      var g = cv.getContext('2d', { willReadFrequently: true }), id = g.createImageData(R.w, R.h); id.data.set(R.data); g.putImageData(id, 0, 0);
      cv.ax = R.ax; cv.ay = R.ay; cv.anchors = R.anchors;
      if (++cvHeld > 900) { cvCache = {}; cvHeld = 1; }
      cvCache[key] = cv;
    }
    var sc = opts.scale && opts.scale !== 1 ? opts.scale : 0;
    if (!sc) return cv;
    var big = document.createElement('canvas'); big.width = R.w * sc; big.height = R.h * sc;
    var g2 = big.getContext('2d'); g2.imageSmoothingEnabled = false; g2.drawImage(cv, 0, 0, big.width, big.height);
    big.ax = R.ax * sc; big.ay = R.ay * sc; return big;
  }
  // 同色連續的一段：[列, 起, 迄, 'rgb()']（快取在 compose 結果上）
  function runsOf(R) {
    if (R.__runs) return R.__runs;
    var out = [], d = R.data, w = R.w;
    for (var py = 0; py < R.h; py++) for (var px = 0; px < w;) {
      var i = (py * w + px) * 4; if (!d[i + 3]) { px++; continue; }
      var px2 = px + 1; while (px2 < w && d[(py * w + px2) * 4 + 3] && d[(py * w + px2) * 4] === d[i] && d[(py * w + px2) * 4 + 1] === d[i + 1] && d[(py * w + px2) * 4 + 2] === d[i + 2]) px2++;
      out.push([py, px, px2, 'rgb(' + d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ')']); px = px2;
    }
    return (R.__runs = out);
  }
  function toDataURL(spec, pose, frame, opts) { var cv = toCanvas(spec, pose, frame, opts); return cv ? cv.toDataURL('image/png') : null; }
  function modeFor(scale) { return (scale % 3 === 0 || scale >= 6) ? 'art' : 'sprite'; }
  function render(ctx, spec, pose, frame, x, y, opts) {
    opts = opts || {};
    var scale = opts.scale == null ? 3 : +opts.scale;
    var mode = opts.mode || modeFor(scale);
    var unit = mode === 'art' ? scale / 3 : scale;
    if (Math.abs(unit - Math.round(unit)) < 0.02 * unit && unit >= 1) unit = Math.round(unit);   // 4.007 → 4：每格一樣粗
    var o = Object.assign({}, opts, { mode: mode });
    var R = compose(spec, pose, frame, o);
    var sx = Math.round(x - R.ax * unit), sy = Math.round(y - R.ay * unit), w = R.w * unit, h = R.h * unit;
    var ga = ctx.globalAlpha;
    if (opts.alpha != null) ctx.globalAlpha = (ga == null ? 1 : ga) * opts.alpha;
    if (opts.shadow !== false && pose !== 'ko' && !opts.sil) {
      // 地上的影子：像素橢圓（寬約身體 1.4 倍、高 2 美術格）
      var su = mode === 'art' ? unit : unit / 3, rx = 11, ry = 2.5;
      var pa = ctx.globalAlpha; ctx.globalAlpha = (pa == null ? 1 : pa) * 0.32; ctx.fillStyle = '#140a04';
      for (var yy = -2; yy <= 2; yy++) { var dy = (yy + 0.5) / ry; if (Math.abs(dy) > 1) continue; var hw = Math.round(rx * Math.sqrt(1 - dy * dy)); ctx.fillRect(Math.round(x - hw * su), Math.round(y + (yy - 0.5) * su), Math.round(2 * hw * su), Math.max(1, Math.round(su))); }
      ctx.globalAlpha = pa;
    }
    var whole = unit === Math.round(unit);
    var cv = hasDOM && whole ? toCanvas(spec, pose, frame, o) : null;
    if (cv && ctx.drawImage) {
      var se = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cv, sx, sy, w, h);
      ctx.imageSmoothingEnabled = se;
    } else {
      // 沒有 DOM（Node、測試），或每格不是整數 px（P2 在 DPR 2 時 1 美術格≈2.67 px）：一段一段 fillRect，
      // 邊界跟 P2 的 P.r 一樣各自四捨五入，所以跟店景的像素格對齊、不會有一格粗一格細的糊
      var ox = x - R.ax * unit, oy = y - R.ay * unit, RU = runsOf(R);
      for (var q = 0; q < RU.length; q++) {
        var ru = RU[q], X0 = Math.round(ox + ru[1] * unit), Y0 = Math.round(oy + ru[0] * unit);
        ctx.fillStyle = ru[3];
        ctx.fillRect(X0, Y0, Math.round(ox + ru[2] * unit) - X0, Math.round(oy + (ru[0] + 1) * unit) - Y0);
      }
    }
    ctx.globalAlpha = ga;
    var an = {};
    Object.keys(R.anchors).forEach(function (k) { an[k] = { x: x + R.anchors[k][0] * unit, y: y + R.anchors[k][1] * unit }; });
    return { x: sx, y: sy, w: w, h: h, anchors: an };
  }
  function anchor(spec, pose, frame, name, opts) {
    opts = opts || {};
    var scale = opts.scale == null ? 3 : +opts.scale, mode = opts.mode || modeFor(scale), unit = mode === 'art' ? scale / 3 : scale;
    var R = compose(spec, pose, frame, Object.assign({}, opts, { mode: mode })), a = R.anchors[name] || R.anchors.foot;
    return [a[0] * unit, a[1] * unit];
  }

  // ===================================================================== 隨機
  function rng(seed) {
    var h = 1779033703 ^ String(seed).length;
    String(seed).split('').forEach(function (ch) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; });
    var a = h >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function random(seed, opt) {
    var R = rng(seed == null ? Date.now() + ':' + Math.random() : seed), base = (opt && opt.base) || {};
    function pick(a) { return a[Math.floor(R() * a.length)]; }
    function chance(p) { return R() < p; }
    function wpick(list) { var tot = 0; list.forEach(function (x) { tot += x[1]; }); var v = R() * tot; for (var i = 0; i < list.length; i++) { v -= list[i][1]; if (v < 0) return list[i][0]; } return list[0][0]; }
    function free(x) { var k = x.lock || x.cap; return !k || (opt && opt.got && opt.got[k]); }
    var natural = ['k', 'k', 'choco', 'choco', 'u', 'auburn', 'y', 'plat', 'ash', 'd', 'o'];
    var fun = ['r', 'm', 'p', 'lilac', 'b', 'c', 'n', 'w'];
    var s = { v: 2 };
    s.skin = pick(SKINS);
    s.hair = wpick(HAIR.map(function (h) { return [h.id, h.id === 'bald' ? 0.5 : h.id === 'mohawk' || h.id === 'afro' ? 0.7 : 1]; }));
    s.hairColor = chance(0.78) ? pick(natural) : pick(fun);
    s.hat = chance(0.42) ? pick(HATS.slice(1).filter(function (h) { return h.id !== 'crown' && free(h); })).id : 'none';
    var nice = ['w', 'cream', 'e', 'd', 'char', 'k', 'r', 'wine', 'brick', 'o', 'mustard', 'y', 'khaki', 'moss', 'n', 'forest', 'mint', 'c', 'sky', 'b', 'denim', 'navy', 'p', 'lavender', 'm', 'pink'];
    s.hatColor = chance(0.5) ? 'auto' : pick(nice);
    s.hat2Color = 'auto';
    s.glasses = chance(0.3) ? pick(GLASSES.slice(1).filter(free)).id : 'none';
    s.glassesColor = chance(0.6) ? 'auto' : pick(GLASSCOLS);
    s.facial = chance(0.22) ? pick(FACIAL.slice(1)).id : 'none';
    s.facialColor = 'auto';
    s.top = pick(TOPS.filter(free)).id;
    s.topColor = pick(nice);
    s.top2Color = chance(0.65) ? 'auto' : pick(nice);
    s.bottom = wpick(BOTTOMS.map(function (b) { return [b.id, b.id === 'pants' || b.id === 'jeans' || b.id === 'slim' ? 2 : 1]; }));
    var lows = ['k', 'denim', 'navy', 'char', 'khaki', 'd', 'u', 'moss', 'cream', 'wine', 'forest', 'brick'];
    s.bottomColor = pick(lows);
    var guard = 0; while (s.bottomColor === s.topColor && guard++ < 6) s.bottomColor = pick(lows);
    s.shoesColor = pick(SHOECOLS);
    s.neck = chance(0.18) ? pick(NECKS.slice(1).filter(free)).id : 'none';
    s.neckColor = chance(0.5) ? 'auto' : pick(nice);
    s.bag = chance(0.3) ? pick(BAGS.slice(1).filter(free)).id : 'none';
    s.bagColor = chance(0.6) ? 'auto' : pick(nice);
    s.bag2Color = 'auto';
    if (!(opt && opt.old)) {   // v20 的：表情、小東西、花紋、鞋
      // 臉照原本的樣子為主，最多一樣特別的（店主 2026-12-27「避免風格差異過大」）；愛心眼、泡泡糖這些自己去挑才有
      var f1 = R(); s.eyes = 'dot'; s.brow = 'none'; s.mouth = 'none'; if (chance(0.15)) s.eyeColor = pick(['b', 'n', 'u', 'choco']);
      if (f1 < 0.3) s.eyes = pick(['big', 'round', 'side', 'smile', 'shut', 'line', 'half', 'mad', 'sad']); else if (f1 < 0.42) s.brow = pick(BROWS.slice(1)).id; else if (f1 < 0.54) s.mouth = pick(['smile', 'grin', 'flat', 'lips']); else if (f1 < 0.7) s.marks = pick(['blush', 'freck', 'mole', 'aid', 'nose']);
      if (chance(0.18)) s.ear = pick(EARS.filter(free)).id;
      if (chance(0.12)) { s.dye = pick(DYES).id; s.dyeColor = pick(fun); }
      if (chance(0.3)) { var pp = pick(PATS); if (!pp.a || PRINT[s.top]) { s.pat = pp.id; s.patColor = pick(nice); if (s.patColor === s.topColor) s.patColor = s.topColor === 'w' ? 'k' : 'w'; } }
      if (chance(0.15)) { s.bpat = pick(BPATS).id; s.bpatColor = pick(nice); }
      s.shoes = pick(SHOES).id; if (chance(0.2)) s.wrist = pick(WRISTS).id; if (chance(0.22)) s.hold = pick(HOLDS).id;
    }
    Object.keys(base).forEach(function (k) { s[k] = base[k]; });
    return normalize(s);
  }

  // ===================================================================== 目錄（繁中 label）
  function plist(list) { return list.map(function (x) { return { id: x.id, label: x.label }; }); }
  function clist(ids, labels) { return ids.map(function (id) { return { id: id, label: (labels && labels[id]) || LABEL[id] || id, hex: colorHex(id) }; }); }
  var parts = {
    skin: clist(SKINS, SKIN_LABEL),
    hair: plist(HAIR), hairColor: clist(HAIRCOLS, HAIR_LABEL),
    hat: plist(HATS), glasses: plist(GLASSES), glassesColor: clist(GLASSCOLS), facial: plist(FACIAL),
    top: plist(TOPS), bottom: plist(BOTTOMS), neck: plist(NECKS), bag: plist(BAGS),
    color: clist(CLOTHS), shoesColor: clist(SHOECOLS),
    eyeColor: clist(['k', 'choco', 'u', 'n', 'forest', 'c', 'b', 'navy', 'p', 'm', 'r', 'g', 'd']), eyes: plist(EYES), brow: plist(BROWS), mouth: plist(MOUTHS), marks: plist(MARKS), ear: plist(EARS), dye: plist(DYES), pat: plist(PATS), bpat: plist(BPATS), shoes: plist(SHOES), wrist: plist(WRISTS), hold: plist(HOLDS)
  };
  // 打贏那一位才拿得到的：{ 對手: { slot, id, label } }；GOTS＝同一份反查 'slot:id' → 對手
  var LOCKS = {}, GOTS = {}, CAPS = {};   // CAPS＝扭蛋機才有的 { 編號: { slot, id, label } }
  [['hair', HAIR], ['hat', HATS], ['glasses', GLASSES], ['facial', FACIAL], ['top', TOPS], ['bottom', BOTTOMS], ['neck', NECKS], ['bag', BAGS], ['ear', EARS]].forEach(function (p) { p[1].forEach(function (x) { if (x.lock) { LOCKS[x.lock] = { slot: p[0], id: x.id, label: x.label }; GOTS[p[0] + ':' + x.id] = x.lock; } if (x.cap) { CAPS[x.cap] = { slot: p[0], id: x.id, label: x.label }; GOTS[p[0] + ':' + x.id] = x.cap; } }); });
  var PRINT = {}; TOPS.forEach(function (t) { if (t.pr) PRINT[t.id] = 1; });
  // 每一款的預設色（換款式時捏人畫面帶上招牌色用）
  var DEFAULTS = {};
  [['hat', HATS], ['top', TOPS], ['bottom', BOTTOMS], ['neck', NECKS], ['bag', BAGS], ['glasses', GLASSES], ['ear', EARS], ['wrist', WRISTS]].forEach(function (p) { DEFAULTS[p[0]] = {}; p[1].forEach(function (x) { DEFAULTS[p[0]][x.id] = { c: x.dc || null, c2: x.dc2 && x.dc2 !== '~' ? x.dc2 : null }; }); });
  function swatch(id) { return colorHex(id); }
  // 哪幾款有第二色（捏人畫面決定要不要出第二排色票）
  function uses(list, letter) { var o = {}; list.forEach(function (x) { var L0 = [x.f, x.b, x.back && x.back.rows ? x.back : null, x.hood, x.over, x.sd].concat(x.a || [], x.arm === letter ? [{ rows: [letter] }] : []).filter(Boolean); o[x.id] = L0.some(function (l) { return l.rows.some(function (r) { return r.indexOf(letter) >= 0; }); }); }); return o; }
  var SECOND = { hat: uses(HATS, 'B'), top: uses(TOPS, 'U'), bag: uses(BAGS, 'Q') };
  function legacyParity() {
    var out = { checked: false, ok: true, diffs: [] };
    try {
      /* global PIX_PAL, AVATAR_HEADS, SPR_BODY */
      if (typeof PIX_PAL === 'undefined' || typeof AVATAR_HEADS === 'undefined' || typeof SPR_BODY === 'undefined') return out;
      out.checked = true;
      Object.keys(PIX_PAL).forEach(function (k) { if (PIX_PAL[k] !== LP[k]) { out.ok = false; out.diffs.push('PIX_PAL.' + k); } });
      Object.keys(LP).forEach(function (k) { if (!(k in PIX_PAL)) { out.ok = false; out.diffs.push('extra ' + k); } });
      if (SPR_BODY.join('|') !== LBODY.join('|')) { out.ok = false; out.diffs.push('SPR_BODY'); }
      Object.keys(AVATAR_HEADS).forEach(function (k) { if (!LHEADS[k] || AVATAR_HEADS[k].rows.join('|') !== LHEADS[k].join('|')) { out.ok = false; out.diffs.push('AVATAR_HEADS.' + k); } });
    } catch (e) { out.ok = false; out.diffs.push(String(e)); }
    return out;
  }

  return {
    render: render, compose: compose, runs: function (spec, pose, frame, opts) { return runsOf(compose(spec, pose, frame, opts)); }, toCanvas: toCanvas, flush: function () { cvCache = {}; cvHeld = 0; }, toDataURL: toDataURL, rows: rows, svg: svg, anchor: anchor,
    npc: npc, cast: cast, fromDipChar: fromDipChar, toDipChar: toDipChar, random: random, normalize: normalize, isSpec: isSpec,
    parts: parts, DEFAULTS: DEFAULTS, SECOND: SECOND, DEFAULT: DEFAULT, DEF20: DEF20, LOCKS: LOCKS, GOTS: GOTS, CAPS: CAPS, PRINT: PRINT, marksOf: marksOf, artOK: artOK, MOTIF: PATS.reduce(function (o, p) { if (p.a) o[p.id] = 1; return o; }, {}), POSES: POSES, DIRS: DIRS.slice(), ARM: ARM, P2POSE: P2POSE, swatch: swatch, legacyParity: legacyParity,
    SCALE: { sprite: 16, art: 48, x: 3 }, OUTLINE: OUTLINE,
    _internal: { LP: LP, LHEADS: LHEADS, LBODY: LBODY, LSPR: LSPR, legacyRows: legacyRows, HAIR: HAIR, HATS: HATS, GLASSES: GLASSES, FACIAL: FACIAL, TOPS: TOPS, BOTTOMS: BOTTOMS, NECKS: NECKS, BAGS: BAGS, EYES: EYES, BROWS: BROWS, MOUTHS: MOUTHS, MARKS: MARKS, EARS: EARS, SHOES: SHOES, WRISTS: WRISTS, HOLDS: HOLDS, PATS: PATS, DYES: DYES, NPCS: NPCS, PAL: PAL, SIDE: SIDE, SIDE_HEAD: SIDE_HEAD, SARMS: SARMS, build: build, buildSide: buildSide, resolver: resolver, clear: function () { memo = {}; memoN = 0; cvCache = {}; } },
    version: '5.0'
  };
});

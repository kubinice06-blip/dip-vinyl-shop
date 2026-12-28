/**
 * title.js：起始畫面（店主 2026-12-28「起始畫面先設計」；dev/v22/SPEC.md）
 *   站在店門口：雨夜的巷子、老公寓一樓的唱片行，招牌就是遊戲標題，你捏的人站在門前；按「推門」＝轉身、開門、走進去（圓形收黑），再接原本的流程。
 *   這支只畫、只演進門；按鈕與流程在 ui.js SCREENS.title（t22 那幾段）。?title=0＝改版前的標題。
 *   一格＝跟店裡一樣（寬 292 格），人物用同一支 chars.js（×3），不另外畫風格。
 *   之後別家店：FACE[id]＝那家的門面（招牌字、門窗、牆的顏色、門口擺什麼）；巷子、雨、進門共用。
 *   api＝DipLabTitle.mount(host, { me, sil（還沒捏過人＝剪影）, foe（輪到的那位在窗邊等）, covers:[url…], best, ui:()=>面板高（CSS px）, still, onDoor }) → { enter(cb, speed), resize(), destroy(), state() }
 *   「品味對決」四個字的點陣取自 Fusion Pixel Font 12px（SIL OFL 1.1，© 2022 TakWolf，https://github.com/TakWolf/fusion-pixel-font）
 */
(function () {
  'use strict';
  var W = window, D = document, AW = 292;
  var GL = {
    '品': ['..#######..', '..#.....#..', '..#.....#..', '..#.....#..', '..#######..', '...........', '#####.#####', '#...#.#...#', '#...#.#...#', '#...#.#...#', '#####.#####'],
    '味': ['.......#...', '###....#...', '#.#.######.', '#.#....#...', '#.#....#...', '#.#########', '#.#....#...', '#.#...###..', '###..#.#.#.', '...##..#..#', '.......#...'],
    '對': ['#.#.#.#..#.', '.##.##...#.', '..#.#..####', '#######..#.', '..#.#....#.', '######.#.#.', '...#....##.', '.#####...#.', '...#.....#.', '...###...#.', '###.....##.'],
    '決': ['.#....#....', '..#...#....', '....######.', '#.....#..#.', '.#....#..#.', '......#..#.', '...########', '.#....#....', '.#...#.#...', '#...#...#..', '#.##.....##']
  };
  var FACE = { dip: { word: '品味對決', sub: 'DIP VINYL', wall: ['#46565a', '#3d4c51', '#52646a'], wood: ['#8a5a34', '#6b4224', '#a87443'], door: ['#3f9fa6', '#2c7a82', '#6cc3c6'] } };
  // 3×5 小字（OPEN、招牌英文）
  var L35 = { A: '010101111101101', D: '110101101101110', E: '111100110100111', I: '111010010010111', L: '100100100100111', N: '110101101101101', O: '111101101101111', P: '110101110100100', V: '101101101101010', Y: '101101010010010', ' ': '000000000000000' };

  function mount(host, o) {
    o = o || {};
    var F = FACE[o.shop || 'dip'], cv = D.createElement('canvas'), g = cv.getContext('2d'), st = D.createElement('canvas'), s = st.getContext('2d');
    cv.className = 't22-cv'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
    var board = D.createElement('div'); board.className = 't22-board'; host.appendChild(board);
    var H = 498, G = 346, K = 1, HT = 270, dead = false, iv = 0, tk = 0, imgs = [], ent = null, cat = 0, CH = W.DipLabChars;
    var RN = [], seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (var i = 0; i < 64; i++) RN.push([rnd() * 340, rnd() * 700, 5 + rnd() * 6, 7 + rnd() * 5]);
    var c = s;                                                    // r() 畫到哪一張
    function r(x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
    function txt(t, x, y, k, col) { for (var i = 0; i < t.length; i++) { var b = L35[t[i]] || L35[' ']; for (var j = 0; j < 15; j++) if (b[j] === '1') r(x + (j % 3) * k, y + (j / 3 | 0) * k, k, k, col); x += 4 * k; } }
    function glyph(ch, x, y, k, col) { GL[ch].forEach(function (row, j) { for (var i = 0; i < row.length; i++) if (row[i] === '#') r(x + i * k, y + j * k, k, k, col); }); }
    function glow(x, y, rx, ry, col, a) { c.save(); c.translate(x, y); c.scale(1, ry / rx); var q = c.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; c.fillStyle = q; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore(); }
    // 人：跟店裡同一支；沒有自訂的人＝預設
    function man(who, pose, fr, x, y, op, sil) { if (!CH || !CH.toCanvas) return; try { var m = CH.toCanvas(who || CH.DEFAULT, pose, fr, op || {}); c.fillStyle = 'rgba(8,8,18,.45)'; c.fillRect(Math.round(x - 14), Math.round(y - 2), 28, 4); if (sil) { var q = D.createElement('canvas'); q.width = m.width; q.height = m.height; var u = q.getContext('2d'); u.drawImage(m, 0, 0); u.globalCompositeOperation = 'source-in'; u.fillStyle = '#1b1a2c'; u.fillRect(0, 0, q.width, q.height); q.ax = m.ax; q.ay = m.ay; m = q; } c.drawImage(m, Math.round(x - m.ax), Math.round(y - m.ay)); } catch (e) { if (!man.err) { man.err = 1; console.error(e); } } }

    // ---------------------------------------------------------------- 不動的部分：天、遠處的樓、公寓、招牌、店面、地
    var DOOR = { x: 200, w: 44, h: 70 }, WIN = { x: 20, w: 164, h: 62 };
    function sky() {
      var B = ['#12142b', '#161933', '#1b1f3d', '#232748', '#2d3055'], hh = Math.max(40, G - HT), n = B.length, q = Math.ceil(hh / n);
      for (var i = 0; i < n; i++) r(0, i * q, AW, q + 1, B[i]);
      for (i = 0; i < n - 1; i++) for (var x = (i % 2) * 2; x < AW; x += 4) r(x, (i + 1) * q - 2, 2, 2, B[i + 1]);   // 換色的地方打網點
      var b = G - HT; r(0, 0, 0, 0, '#000');
      // 遠處：一般的樓＋台北 101 的輪廓
      [[0, 26, 30], [28, 40, 22], [66, 22, 36], [150, 34, 24], [182, 22, 40], [252, 40, 28]].forEach(function (z, k) { r(z[0], b - z[2], z[1], z[2] + 20, '#1a1c36'); for (var j = 0; j < 5; j++) if ((j * 7 + k * 3) % 4 < 2) r(z[0] + 4 + (j * 9) % Math.max(4, z[1] - 8), b - z[2] + 5 + (j * 6) % 18, 2, 3, j % 2 ? '#c99a4e' : '#5b6796'); });
      var tx = 222; r(tx + 7, b - 86, 2, 14, '#23264a'); r(tx + 5, b - 74, 6, 6, '#23264a'); for (i = 0; i < 6; i++) { var y = b - 68 + i * 10; r(tx + 2, y, 12, 9, '#23264a'); r(tx, y, 16, 3, '#2b2f58'); r(tx + 4, y + 5, 8, 1, '#7f8fd0'); } r(tx - 2, b - 8, 20, 30, '#23264a'); r(tx + 7, b - 88, 2, 2, '#ff6b5a');
    }
    function house() {
      var t = G - HT, a = F.wall, x, y, i;
      r(0, t, AW, HT, a[0]);
      for (y = t + 10; y < G - 88; y += 5) { r(0, y, AW, 1, a[1]); for (x = ((y / 5 | 0) % 2) * 6; x < AW; x += 12) { r(x, y, 1, 5, a[1]); if ((x * 7 + y * 13) % 31 < 3) r(x + 1, y + 1, 11, 4, a[2]); } }
      r(0, t, AW, 6, '#6b7a7c'); r(0, t + 6, AW, 3, '#2c383c');                       // 女兒牆
      // 二樓：兩扇窗（左邊亮著、鐵窗花；右邊暗的）、冷氣、水管、曬的衣服
      var wy = t + 20, win = function (x, w, lit) {
        r(x - 3, wy - 3, w + 6, 58, '#2a3337'); r(x, wy, w, 52, lit ? '#f2bf68' : '#232b45');
        if (lit) { r(x, wy, w, 14, '#e2a650'); r(x + 6, wy + 22, 12, 30, '#c98a42'); r(x + 9, wy + 16, 7, 7, '#c98a42'); r(x + w - 18, wy + 30, 14, 22, '#b87838'); r(x + w - 13, wy + 24, 4, 6, '#fff0b8'); }
        else { r(x + 4, wy + 4, 10, 40, '#2c3558'); r(x + w - 16, wy + 8, 5, 40, '#2c3558'); }
        r(x + w / 2 - 1, wy, 2, 52, '#39464a');
        for (var q = x - 4; q <= x + w + 2; q += 8) r(q, wy + 14, 2, 46, '#8d9a98'); r(x - 6, wy + 14, w + 12, 2, '#a7b3b0'); r(x - 6, wy + 34, w + 12, 2, '#8d9a98'); r(x - 6, wy + 58, w + 12, 3, '#6d7a79');   // 鐵窗
      };
      if (HT > 300) { win(28, 62, false); win(190, 58, true); r(100, wy + 4, 80, 2, '#aab4b4'); r(100, wy + 1, 2, 8, '#59656a'); r(178, wy + 1, 2, 8, '#59656a'); r(108, wy + 6, 16, 5, '#d9dfe6'); r(111, wy + 6, 10, 20, '#d9dfe6'); r(130, wy + 6, 18, 5, '#c1433a'); r(133, wy + 6, 12, 17, '#c1433a'); r(154, wy + 6, 14, 5, '#2f6fae'); r(154, wy + 11, 6, 20, '#2f6fae'); r(162, wy + 11, 6, 20, '#2f6fae'); wy += 92; }   // 三樓（高螢幕才有）：曬衣服
      win(28, 62, true); win(190, 58, false);
      r(32, wy + 50, 9, 7, '#a5542f'); r(31, wy + 48, 11, 3, '#c26a3c'); r(34, wy + 40, 2, 8, '#4f8a4a'); r(30, wy + 42, 5, 3, '#5fa257'); r(36, wy + 38, 6, 3, '#6fb463'); r(72, wy + 51, 8, 6, '#8a93a0'); r(72, wy + 45, 3, 6, '#5fa257'); r(76, wy + 43, 3, 8, '#6fb463');
      r(114, wy + 20, 42, 26, '#b9c1bd'); r(114, wy + 20, 42, 3, '#dde2dd'); r(118, wy + 26, 22, 16, '#8b9692'); for (i = 0; i < 4; i++) r(118, wy + 28 + i * 4, 22, 1, '#5e6a68'); r(144, wy + 27, 8, 5, '#5e6a68'); r(112, wy + 46, 46, 3, '#59656a'); r(150, wy + 49, 2, 14, '#6d7a79');   // 冷氣
      r(272, t + 9, 6, HT - 100, '#5b686c'); r(273, t + 9, 2, HT - 100, '#7c898b'); for (y = t + 40; y < G - 90; y += 46) r(270, y, 10, 4, '#3b474b');
      glow(59, wy + 26, 62, 44, '#ffb347', .22); if (HT > 300) glow(219, wy - 66, 60, 44, '#ffb347', .2);
    }
    function sign() {
      var y = G - 180, x = 20, w = 252, h = 74;
      r(x + 6, y + 6, w, h, 'rgba(6,8,16,.5)');
      r(x + 18, y - 8, 4, 10, '#20282b'); r(x + w - 22, y - 8, 4, 10, '#20282b');
      r(x, y, w, h, '#0d0b12'); r(x + 2, y + 2, w - 4, h - 4, F.wood[1]); r(x + 2, y + 2, w - 4, 2, F.wood[2]); r(x + 7, y + 7, w - 14, h - 14, '#120f1a'); r(x + 9, y + 9, w - 18, h - 18, '#1d1826');
      var k = 4, gx = x + 20, gy = y + 11;
      F.word.split('').forEach(function (ch, i) { var X = gx + i * 55; glyph(ch, X + 2, gy + 2, k, '#8c4a12'); glyph(ch, X, gy, k, '#fff1cc'); });
      // 字的下半截染金（一格一格換色，不是漸層）
      c.save(); c.globalCompositeOperation = 'source-atop'; c.restore();
      F.word.split('').forEach(function (ch, i) { var X = gx + i * 55; GL[ch].forEach(function (row, j) { if (j < 6) return; for (var q = 0; q < row.length; q++) if (row[q] === '#') r(X + q * k, gy + j * k, k, k, j < 8 ? '#ffdc8a' : '#f5b94a'); }); });
      var sw = F.sub.length * 8 - 2; r(x + w / 2 - sw / 2 - 8, y + h - 9, sw + 16, 18, '#0d0b12'); r(x + w / 2 - sw / 2 - 6, y + h - 7, sw + 12, 14, F.door[0]); r(x + w / 2 - sw / 2 - 6, y + h - 7, sw + 12, 2, F.door[2]); txt(F.sub, x + w / 2 - sw / 2 + 1, y + h - 5, 2, '#fff8e6');
      glow(AW / 2, y + h / 2, 160, 70, '#ffb347', .2);
    }
    function shopfront() {
      var y = G - 88, d = F.wood, i, x;
      r(0, y, AW, 88, d[1]); for (x = 0; x < AW; x += 18) r(x, y, 1, 88, '#573419'); r(0, y, AW, 3, d[2]); r(0, G - 12, AW, 12, '#4a2c16'); r(0, G - 12, AW, 2, d[0]);
      // 櫥窗
      var X = WIN.x, Y = G - 12 - WIN.h, w = WIN.w, h = WIN.h;
      r(X - 5, Y - 5, w + 10, h + 8, d[0]); r(X - 5, Y - 5, w + 10, 2, d[2]); r(X - 2, Y - 2, w + 4, h + 4, '#3a2212');
      r(X, Y, w, h, '#f0b861'); r(X, Y, w, 10, '#ffdf9a'); r(X, Y + 10, w, 6, '#f9cd7c'); r(X, Y + h - 16, w, 16, '#b87a3c');
      for (i = 0; i < 4; i++) { r(X + 20 + i * 41, Y, 1, 5, '#2b1a10'); r(X + 17 + i * 41, Y + 5, 7, 3, '#2b1a10'); r(X + 18 + i * 41, Y + 8, 5, 2, '#fffbe0'); }
      // 掛在窗裡的封面（你唱片櫃裡的；還沒有＝店裡的）
      for (i = 0; i < 5; i++) { x = X + 7 + i * 31; if (i === 2) continue; r(x - 1, Y + 13, 28, 28, '#1a120c'); if (imgs[i] && imgs[i].ok) { c.imageSmoothingEnabled = true; try { c.drawImage(imgs[i], x, Y + 14, 26, 26); } catch (_) {} c.imageSmoothingEnabled = false; } else { var z = ['#c1433a', '#2f6fae', '#6a3fa0', '#2e7d52', '#d59a2c'][i]; r(x, Y + 14, 26, 26, z); r(x + 7, Y + 21, 12, 12, '#111'); r(x + 11, Y + 25, 4, 4, '#f3e3bd'); } }
      // 窗台：唱片箱
      for (i = 0; i < 4; i++) { x = X + 4 + i * 40; r(x, Y + h - 15, 36, 15, d[1]); r(x, Y + h - 15, 36, 2, d[2]); for (var q = 0; q < 11; q++) r(x + 2 + q * 3, Y + h - 20 + (q * 5 + i) % 3, 2, 6, ['#f3e7cf', '#c1433a', '#2f6fae', '#111', '#d59a2c', '#5a9c8c'][(q + i * 2) % 6]); }
      c.fillStyle = 'rgba(255,255,255,.16)'; for (i = 0; i < 3; i++) { x = X + 26 + i * 54; c.beginPath(); c.moveTo(x, Y); c.lineTo(x + 9, Y); c.lineTo(x - 21, Y + h); c.lineTo(x - 30, Y + h); c.fill(); }
      // 門框（門本身會開，畫在會動的那層）
      r(DOOR.x - 6, G - DOOR.h - 6, DOOR.w + 12, DOOR.h + 6, d[0]); r(DOOR.x - 6, G - DOOR.h - 6, DOOR.w + 12, 2, d[2]); r(DOOR.x - 2, G - DOOR.h - 2, DOOR.w + 4, DOOR.h + 2, '#24140a');
      // 門牌、門鈴、信箱
      r(254, G - 62, 16, 10, '#2f6fae'); r(255, G - 61, 14, 8, '#e8eef5'); r(257, G - 58, 3, 3, '#2f6fae'); r(262, G - 58, 5, 3, '#2f6fae'); r(256, G - 44, 13, 16, '#b2392f'); r(256, G - 44, 13, 3, '#d5594d'); r(259, G - 37, 7, 2, '#3a0f0b');
      // 遮雨棚
      var ay = G - 92; r(0, ay - 2, AW, 3, '#0f0d14'); for (x = 0; x < AW; x += 14) { var e = (x / 14) % 2; r(x, ay + 1, 14, 10, e ? '#efe3c8' : F.door[1]); r(x, ay + 1, 14, 2, e ? '#fff6e0' : F.door[0]); r(x, ay + 11, 14, 2, e ? '#cdbf9f' : '#1f5b62'); r(x + 2, ay + 13, 10, 2, e ? '#cdbf9f' : '#1f5b62'); }
      r(0, ay + 15, AW, 4, 'rgba(20,10,5,.45)');
      glow(X + w / 2, Y + h / 2, 110, 60, '#ffb347', .25); glow(DOOR.x + DOOR.w / 2, G - 40, 50, 60, '#ffb347', .2);
    }
    function ground() {
      var y, x, i; r(0, G, AW, H - G, '#23263c');
      // 濕的路面＝店面倒過來、壓扁、一列一列錯開
      c.save(); c.globalAlpha = .5; for (i = 0; i < 74; i++) { var sy = G - 1 - Math.floor(i * 1.25), dx = Math.round(Math.sin(i * .9) * 2 + Math.sin(i * .31) * 2); c.globalAlpha = Math.max(0, .5 - i * .0058); c.drawImage(st, 0, sy, AW, 1, dx, G + 16 + i, AW, 1); } c.restore();
      for (y = G + 18; y < H; y += 7) for (x = (y * 5) % 23; x < AW; x += 23 + (y % 11)) r(x, y, 7 + (x + y) % 9, 1, 'rgba(12,14,30,.35)');
      r(0, G, AW, 13, '#77787f'); r(0, G, AW, 2, '#93949a'); for (x = 6; x < AW; x += 24) r(x, G + 2, 1, 9, '#5f6068'); r(0, G + 11, AW, 3, '#3f404c'); r(0, G + 14, AW, 2, '#15172a');
      c.fillStyle = 'rgba(255,196,104,.22)'; c.fillRect(WIN.x, G, WIN.w, 11); c.fillStyle = 'rgba(255,214,140,.3)'; c.fillRect(DOOR.x - 4, G, DOOR.w + 8, 11);
      // 門口的盆栽、傘桶
      var pot = function (x, k) { r(x, G - 6, 16, 12, '#a5542f'); r(x - 1, G - 8, 18, 4, '#c26a3c'); var L = k ? '#4f8a4a' : '#3f7a5a'; r(x + 7, G - 26, 2, 18, '#3b5a35'); [[1, -24], [9, -28], [3, -32], [10, -18], [-3, -16], [6, -38]].forEach(function (p, i) { r(x + p[0], G + p[1], 8, 5, i % 2 ? L : '#67ab5c'); r(x + p[0] + 1, G + p[1], 5, 1, '#92cf83'); }); };
      pot(272, 1);
      r(184, G - 12, 11, 18, '#6b7a86'); r(184, G - 12, 11, 2, '#a9b7c2'); r(186, G - 24, 2, 13, '#c1433a'); r(187, G - 27, 3, 3, '#8a5a34'); r(191, G - 22, 2, 11, '#2f6fae'); r(192, G - 25, 3, 3, '#1a1a1a');
    }
    function scooter() {   // 停在店門口的機車（貓坐在椅墊上，尾巴在會動的那層）
      var x = 12, y = G + 30, b = '#d8584a', k = '#a83c33'; r(x - 2, y - 1, 72, 4, 'rgba(6,8,18,.5)');
      [[4, 0], [52, 0]].forEach(function (z) { r(x + z[0], y - 14, 14, 14, '#14141c'); r(x + z[0] + 2, y - 16, 10, 18, '#14141c'); r(x + z[0] + 4, y - 10, 6, 6, '#8e95a3'); });
      r(x + 14, y - 12, 42, 6, k); r(x + 34, y - 24, 32, 14, b); r(x + 34, y - 24, 32, 3, '#ee7b6c'); r(x + 61, y - 20, 6, 5, '#ff9a4a'); r(x + 32, y - 30, 32, 6, '#1d1d28'); r(x + 32, y - 30, 32, 2, '#3a3a4c');
      r(x + 6, y - 34, 8, 26, b); r(x + 6, y - 34, 3, 26, '#ee7b6c'); r(x + 2, y - 14, 14, 4, b); r(x + 4, y - 42, 6, 9, '#1d1d28'); r(x - 2, y - 40, 10, 6, '#fff3c4'); r(x + 8, y - 44, 12, 3, '#1d1d28'); r(x + 13, y - 54, 2, 11, '#8e95a3'); r(x + 10, y - 60, 9, 8, '#8e95a3'); r(x + 11, y - 59, 7, 6, '#c9d3e6'); r(x + 26, y - 14, 10, 3, '#8e95a3');
    }
    function drawStatic() { c = s; st.width = AW; st.height = H; s.imageSmoothingEnabled = false; r(0, 0, AW, H, '#12142b'); sky(); house(); sign(); shopfront(); doorDraw(0); ground(); wires(); scooter(); dark(); }
    function wires() { c.strokeStyle = '#0e1022'; c.lineWidth = 1; [[G - 250, 12], [G - 243, 18], [G - 190, 9]].forEach(function (z) { for (var x = 0; x < AW; x += 1) { var q = (x - AW / 2) / (AW / 2); r(x, z[0] + z[1] * (1 - q * q), 1, 1, '#0e1022'); } }); }
    function dark() { var n = H - (G + 34); for (var i = 0; i < 6; i++) { c.fillStyle = 'rgba(10,11,24,' + (.12 * i) + ')'; c.fillRect(0, G + 34 + i * 10, AW, i === 5 ? n : 10); } }

    // ---------------------------------------------------------------- 會動的部分
    function doorDraw(op) {   // op 0 關、1 全開（門往裡開＝門片變窄、裡面的光出來）
      var x = DOOR.x, y = G - DOOR.h, w = DOOR.w, h = DOOR.h, d = F.door, lw = Math.round(w * (1 - op * .78));
      if (op > 0) { r(x, y, w, h, '#ffdf9a'); r(x, y + h - 16, w, 16, '#d99a50'); r(x + w - 18, y + 14, 14, 40, '#e8b265'); r(x + w - 16, y + 18, 10, 9, '#c1433a'); r(x + w - 16, y + 30, 10, 9, '#2f6fae'); glow(x + w / 2, G - 30, 70, 70, '#ffc86a', .35 * op); }
      r(x, y, lw, h, d[1]); r(x, y, lw, 2, d[2]); r(x + 1, y + 1, Math.max(1, lw - 3), h - 2, d[0]);
      if (lw > 16) { r(x + 6, y + 7, lw - 12, 40, '#1c3b40'); r(x + 7, y + 8, lw - 14, 38, op > 0 ? '#ffd68c' : '#f4c273'); if (lw > 34) { r(x + 10, y + 26, 12, 20, '#c98d48'); r(x + 26, y + 18, 9, 28, '#d79f58'); r(x + 9, y + 15, 26, 11, '#fffaf0'); r(x + 9, y + 15, 26, 1, '#c25700'); r(x + 9, y + 25, 26, 1, '#c25700'); txt('OPEN', x + 15, y + 18, 1, '#c25700'); r(x + 21, y + 8, 1, 7, '#5b4a3a'); } r(x + 8, y + 52, lw - 16, 12, d[1]); r(x + 9, y + 53, lw - 18, 10, d[0]); }
      if (lw > 8) { r(x + lw - 6, y + 40, 3, 10, '#f5d27a'); r(x + lw - 6, y + 40, 3, 1, '#fff6cf'); }
      var bl = op > 0 && op < 1 ? (tk % 2 ? 1 : -1) : 0; r(x + 6 + bl, y - 5, 5, 5, '#f0c14e'); r(x + 7 + bl, y, 3, 1, '#8a6212');   // 門上的鈴鐺
    }
    function disc(cx, cy, R, t) {   // 側招：會轉的唱片
      r(cx - 1, cy - R - 12, 3, 12, '#0f0d14'); for (var y = -R; y <= R; y++) { var w = Math.round(Math.sqrt(R * R - y * y)); r(cx - w, cy + y, w * 2 + 1, 1, '#15131b'); }
      var a = t * .22; for (var k = 0; k < 2; k++) for (var q = 7; q < R - 1; q += 1) { var A = a + k * Math.PI, X = Math.cos(A) * q, Y = Math.sin(A) * q; r(cx + X, cy + Y, 2, 2, '#5c5870'); }
      for (y = -5; y <= 5; y++) { w = Math.round(Math.sqrt(25 - y * y)); r(cx - w, cy + y, w * 2 + 1, 1, '#f0c14e'); } r(cx + Math.cos(a + .8) * 3, cy + Math.sin(a + .8) * 3, 2, 2, '#a8480c'); r(cx, cy, 1, 1, '#111');
    }
    function bulbs() { var y0 = G - 180, x0 = 20, w = 252, h = 74, n = 0, P = []; for (var x = x0 + 8; x < x0 + w - 6; x += 12) P.push([x, y0 + 3]); for (var y = y0 + 13; y < y0 + h - 8; y += 12) P.push([x0 + w - 6, y]); for (x = x0 + w - 12; x > x0 + 4; x -= 12) if (Math.abs(x - AW / 2) > 48) P.push([x, y0 + h - 6]); for (y = y0 + h - 14; y > y0 + 6; y -= 12) P.push([x0 + 3, y]);
      P.forEach(function (p, i) { var on = o.still || ((i - (tk >> 2)) % 3 + 3) % 3 !== 0; r(p[0], p[1], 3, 3, on ? '#ffe08a' : '#8a5a22'); if (on) r(p[0], p[1], 1, 1, '#fffbe6'); }); }
    function catDraw() { var x = 54, y = G, b = '#e0913f', k = '#b86a24', t = (tk >> 3) % 6, up = cat > 0 ? 3 : 0; y -= up; r(x, y - 11, 16, 11, b); r(x + 3, y - 11, 2, 6, k); r(x + 8, y - 11, 2, 5, k); r(x - 7, y - 18, 11, 9, b); r(x - 7, y - 21, 3, 4, b); r(x + 1, y - 21, 3, 4, b); r(x - 5, y - 15, 2, 2, cat > 0 ? k : '#1a120c'); r(x, y - 15, 2, 2, cat > 0 ? k : '#1a120c'); r(x - 3, y - 12, 3, 1, '#fff3e0'); r(x - 5, y - 3, 3, 3, '#fff3e0'); r(x, y - 3, 3, 3, '#fff3e0'); r(x + 15, y - 6 - (t < 3 ? t * 2 : (5 - t) * 2), 3, 7, k); if (cat > 0) { r(x + 6, y - 28, 2, 7, '#fff1cc'); r(x + 3, y - 22, 5, 3, '#fff1cc'); r(x + 6, y - 28, 5, 2, '#fff1cc'); cat--; } }
    function rain() { if (o.still) return; RN.forEach(function (d) { var y = (d[1] + tk * d[3] * 1.6) % (H + 40) - 20, x = d[0] - ((y + 20) * .22) % 340; if (x < -4) x += 340; for (var k = 0; k < d[2]; k += 2) r(x - k * .22, y + k, 1, 2, 'rgba(176,196,236,.42)'); });
      for (var i = 0; i < 9; i++) { var p = (tk + i * 5) % 18, X = (i * 67 + ((tk + i * 5) / 18 | 0) * 41) % AW, Y = G + 22 + (i * 23) % 44; if (p < 7) { r(X - p, Y, 1, 1, 'rgba(210,222,255,.5)'); r(X + p, Y, 1, 1, 'rgba(210,222,255,.5)'); r(X - p + 1, Y - 1, p * 2 - 1, 1, 'rgba(210,222,255,.22)'); r(X - p + 1, Y + 1, p * 2 - 1, 1, 'rgba(210,222,255,.22)'); } } }
    function owner() { var X = WIN.x + 82, Y = G - 12 - WIN.h; c.save(); c.beginPath(); c.rect(X - 24, Y + 8, 48, WIN.h - 28); c.clip(); man('owner', 'idle', (tk >> 4) % 2, X, Y + 62, {}); c.restore(); }
    function frame() {
      c = g; g.imageSmoothingEnabled = false; g.drawImage(st, 0, 0);
      bulbs(); disc(276, G - 206, 15, o.still ? 0 : tk); owner();
      var e = ent ? Math.min(1, ent.t) : 0, op = ent ? Math.min(1, ent.t / .3) : 0; doorDraw(op); catDraw();
      if (o.foe) man(o.foe, 'idle', ((tk + 9) >> 4) % 2, 124, G + 16, {});
      var px = DOOR.x + DOOR.w / 2 + 1, py = G + 20;
      if (!ent) man(o.me, 'idle', (tk >> 4) % 2, px, py, {}, o.sil);
      else if (e < .78) { var q = Math.max(0, Math.min(1, (e - .22) / .5)); g.globalAlpha = e > .66 ? Math.max(0, 1 - (e - .66) / .12) : 1; man(o.me, q > 0 ? 'walk' : 'idle', q > 0 ? (ent.n >> 1) % 2 : 0, px, py - q * 24, { dir: 'back' }, o.sil); g.globalAlpha = 1; }
      rain();
      if (ent && e > .62) { var R = Math.max(0, (1 - (e - .62) / .34)) * 420; g.fillStyle = '#0b0a12'; for (var y = 0; y < H; y += 2) { var dy = y - (G - 36), w = dy * dy < R * R ? Math.sqrt(R * R - dy * dy) : 0; w = Math.round(w / 2) * 2; if (!w) g.fillRect(0, y, AW, 2); else { g.fillRect(0, y, Math.max(0, px - w), 2); g.fillRect(px + w, y, AW, 2); } } }   // 圓形收黑（以門為中心）
    }
    function layout() {
      var b = host.getBoundingClientRect(); if (!b.width) return; K = b.width / AW; H = Math.ceil(b.height / K); var ui = Math.max(90, (o.ui ? o.ui() : 180) / K); G = Math.round(Math.max(200, Math.min(H - 60, H - ui - 34))); HT = G > 420 ? 362 : 270;
      cv.width = AW; cv.height = H; cv.style.width = b.width + 'px'; cv.style.height = H * K + 'px';
      // 門口的小黑板（最遠第幾位；還沒有紀錄＝不擺）：字用網頁的字，看得清楚
      board.hidden = !o.best; if (o.best) { board.innerHTML = '<span>最遠</span><b>第 ' + (o.best | 0) + ' 位</b>'; board.style.left = Math.round(150 * K - 4) + 'px'; board.style.top = Math.round((G + 20) * K - 48) + 'px'; }
      drawStatic(); frame();
    }
    (o.covers || []).slice(0, 5).forEach(function (u, i) { if (!u) return; var k = i >= 2 ? i + 1 : i, m = new Image(); imgs[k] = m; m.onload = function () { m.ok = true; if (!dead) { drawStatic(); if (!iv) frame(); } }; m.src = u; });
    layout();
    var loop = function () { if (dead) return; if (D.hidden) return; tk++; if (ent) return; frame(); };
    if (!o.still) iv = setInterval(loop, 80);
    cv.addEventListener('click', function (e) { if (ent) return; var b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / K, y = (e.clientY - b.top) / K; if (x > 34 && x < 82 && y > G - 34 && y < G + 6) { cat = 14; if (o.onCat) o.onCat(); if (o.still) frame(); } else if (x > DOOR.x - 8 && x < DOOR.x + DOOR.w + 8 && y > G - DOOR.h - 8 && y < G + 24 && o.onDoor) o.onDoor(e); });
    var ro = W.ResizeObserver ? new ResizeObserver(function () { if (!dead && !ent) layout(); }) : null; if (ro) ro.observe(host);
    return {
      enter: function (cb, sp) { if (ent) return; var ms = 1500 / (sp || 1), t0 = 0, done = false, fin = function () { if (done) return; done = true; cb(); }; if (o.still || ms < 300) { fin(); return; } ent = { t: 0, n: 0 }; board.hidden = true;
        var step = function (t) { if (dead || done) return; if (!t0) t0 = t; ent.t = (t - t0) / ms; ent.n = (t - t0) / 90 | 0; frame(); if (ent.t >= 1) fin(); else W.requestAnimationFrame(step); }; W.requestAnimationFrame(step); setTimeout(fin, ms + 700); },
      resize: layout, state: function () { return { G: G, H: H, K: K, ent: !!ent, door: [DOOR.x, G - DOOR.h, DOOR.w, DOOR.h] }; },
      destroy: function () { dead = true; clearInterval(iv); if (ro) ro.disconnect(); if (cv.parentNode) cv.remove(); if (board.parentNode) board.remove(); }
    };
  }
  W.DipLabTitle = { mount: mount, FACE: FACE };
})();

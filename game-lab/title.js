/**
 * title.js：起始畫面（店主 2026-12-28「起始畫面先設計」；dev/v22/SPEC.md）
 *   站在店門口：雨夜的台北老街、老公寓一樓的唱片行，招牌就是遊戲標題，你捏的人站在門前；按「推門」＝轉身、開門、走進去（圓形收黑），再接原本的流程。
 *   這支只畫、只演進門；按鈕與流程在 ui.js SCREENS.title（t22 那幾段）。?title=0＝改版前的標題。
 *   街景是一張底圖（FACE[id].img，寬 292 格、一格一個像素，跟店裡、人物同一種格子）；底圖從店主給的圖做出來，產生器在 dev/v22/sketch/photo/art.py。
 *   雨、燈、貓、人、開門都疊在底圖上面畫。看不到店裡：玻璃是霧面的，只透燈光。
 *   之後別家店：FACE[id]＝那家的底圖＋幾個位置（底圖的格子座標）；雨、人、進門共用。
 *   招牌大字是柑仔蜜（justfont；店主買的授權、店主自己打字截圖，這裡只有圖片、沒有字型檔），小字取自 Cubic 11（俐方體 11 號，SIL OFL 1.1）。底圖換了＝改 FACE 的 img 與 index.html 預載那行的 ?a=。
 *   api＝DipLabTitle.mount(host, { me, sil（還沒捏過人＝剪影）, foe（輪到的那位也在門口）, best, ui:()=>面板高（CSS px）, still, onDoor, onCat }) → { enter(cb, speed), resize(), destroy(), state() }
 */
(function () {
  'use strict';
  var W = window, D = document, AW = 292;
  // feet＝站在門前的人腳底那一列；door／sign／cat／lamps＝[x, y, 寬, 高]；tube＝日光燈；drip＝冷氣滴水 [x, 從, 到]
  var FACE = { dip: { img: 'title-dip.png?a=5', h: 700, feet: 466, me: 158, foe: 126, door: [140, 326, 37, 83], sign: [56, 238, 183, 48], cat: [80, 422], tube: [126, 286, 41, 2], glass: [[85, 309, 24, 12], [111, 309, 25, 12], [142, 309, 33, 12], [182, 309, 27, 12]], drip: [214, 287, 452], leaf: ['#7a4f28', '#a06c3c', '#4a2e18', '#1d140e'] } };

  function mount(host, o) {
    o = o || {};
    var F = FACE[o.shop || 'dip'] || FACE.dip, cv = D.createElement('canvas'), g = cv.getContext('2d'), im = new Image(), ok = false;
    cv.className = 't22-cv'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
    var board = D.createElement('div'); board.className = 't22-board'; host.appendChild(board);
    var H = 498, G = 346, OY = 0, K = 1, dead = false, iv = 0, tk = 0, ent = null, cat = 0, CH = W.DipLabChars, DR = { x: 0, y: 0, w: 0, h: 0 };
    var RN = [], seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (var i = 0; i < 90; i++) RN.push([rnd() * 340, rnd() * 700, 5 + rnd() * 6, 7 + rnd() * 5, rnd() < .35 ? 'rgba(184,206,240,.55)' : 'rgba(150,174,220,.34)']);
    function r(x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
    // 人：跟店裡同一支；沒有自訂的人＝預設。站在雨夜裡：整個人壓暗一點點
    function man(who, pose, fr, x, y, op, sil) {
      if (!CH || !CH.toCanvas) return;
      try {
        var m = CH.toCanvas(who || CH.DEFAULT, pose, fr, op || {}), q = D.createElement('canvas'), u = q.getContext('2d'); q.width = m.width; q.height = m.height; u.drawImage(m, 0, 0);
        u.globalCompositeOperation = sil ? 'source-in' : 'source-atop'; u.fillStyle = sil ? '#1b1a2c' : 'rgba(26,32,70,.18)'; u.fillRect(0, 0, q.width, q.height);
        r(x - 13, y - 2, 27, 3, 'rgba(8,8,20,.45)'); r(x - 10, y - 3, 21, 5, 'rgba(8,8,20,.3)'); g.drawImage(q, Math.round(x - m.ax), Math.round(y - m.ay));
      } catch (e) { if (!man.err) { man.err = 1; console.error(e); } }
    }
    function scene() {
      r(0, 0, AW, H, '#12142b');
      if (ok) { g.drawImage(im, 0, OY); return; }
      if (im.bad) { r(F.sign[0], F.sign[1] + OY, F.sign[2], F.sign[3], '#f7ecd0'); g.fillStyle = '#14513e'; g.font = '900 24px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('品味對決', F.sign[0] + F.sign[2] / 2, F.sign[1] + OY + F.sign[3] / 2); }   // 底圖抓不到：至少有招牌
    }
    // 燈：日光燈偶爾閃一下，窗上的光慢慢亮暗
    function lights() {
      if (!ok || o.still) return;
      var p = tk % 118, off = p > 108 && (p % 3 !== 0), t = F.tube; if (off) r(t[0], t[1] + OY, t[2], t[3], '#5a4a34');
      F.glass.forEach(function (q, i) { var a = .07 + .07 * Math.sin(tk * .09 + i * 1.7); r(q[0], q[1] + OY, q[2], q[3], off ? 'rgba(60,26,8,.3)' : 'rgba(255,240,170,' + a.toFixed(3) + ')'); });
      var d = F.drip, y = d[1] + ((tk * 9) % 420); if (y < d[2]) r(d[0], y + OY, 1, 3, 'rgba(200,218,246,.7)');   // 冷氣滴水
    }
    // 門：兩片對開，往裡推＝門片變窄、裡面的光出來（只有光，看不到店裡）
    function doorDraw(op) {
      if (!(op > 0)) return;
      var x = DR.x, y = DR.y, w = DR.w, h = DR.h, L = F.leaf, half = Math.floor(w / 2), lw = Math.max(3, Math.round(half * (1 - op * .8))), i;
      ['#fff6d2', '#ffeaa8', '#ffd97e', '#fbc35c', '#eda743'].forEach(function (c, k, A) { var q = Math.ceil(h / A.length); r(x, y + k * q, w, Math.min(q, h - k * q), c); });
      [0, 1].forEach(function (s) {
        var a = s ? x + w - lw : x; r(a, y, lw, h, L[3]); r(a + 1, y + 1, lw - 2, h - 2, L[0]); r(s ? a + lw - 2 : a + 1, y + 1, 1, h - 2, s ? L[2] : L[1]);
        if (lw > 7) { r(a + 3, y + 5, lw - 6, 50, L[3]); r(a + 4, y + 6, lw - 8, 48, '#fbcf72'); r(a + 3, y + 60, lw - 6, h - 66, L[2]); }
      });
      for (i = 0; i < 5; i++) r(x - 4 - i * 5, y + h + i * 11, w + 8 + i * 10, 11, 'rgba(255,206,120,' + (op * (.34 - i * .06)).toFixed(3) + ')');   // 光灑到門口
    }
    function catDraw() { var x = F.cat[0], y = F.cat[1] + OY, b = '#c9803a', k = '#9a5a22', t = (tk >> 3) % 6, up = cat > 0 ? 3 : 0; y -= up; r(x - 1, y - 11, 18, 11, '#17131c'); r(x - 8, y - 18, 13, 10, '#17131c'); r(x, y - 11, 16, 11, b); r(x + 3, y - 11, 2, 6, k); r(x + 8, y - 11, 2, 5, k); r(x - 7, y - 18, 11, 9, b); r(x - 7, y - 21, 3, 4, b); r(x + 1, y - 21, 3, 4, b); r(x - 5, y - 15, 2, 2, cat > 0 ? k : '#1a120c'); r(x, y - 15, 2, 2, cat > 0 ? k : '#1a120c'); r(x - 3, y - 12, 3, 1, '#efe0c8'); r(x - 5, y - 3, 3, 3, '#efe0c8'); r(x, y - 3, 3, 3, '#efe0c8'); r(x + 15, y - 6 - (t < 3 ? t * 2 : (5 - t) * 2), 3, 7, k); if (cat > 0) { r(x + 6, y - 28, 2, 7, '#fff1cc'); r(x + 3, y - 22, 5, 3, '#fff1cc'); r(x + 6, y - 28, 5, 2, '#fff1cc'); cat--; } }
    function rain() {
      if (o.still) return;
      RN.forEach(function (d) { var y = (d[1] + tk * d[3] * 1.6) % (H + 40) - 20, x = d[0] - ((y + 20) * .22) % 340; if (x < -4) x += 340; for (var k = 0; k < d[2]; k += 2) r(x - k * .22, y + k, 1, 2, d[4]); });
      for (var i = 0; i < 12; i++) { var p = (tk + i * 5) % 18, X = (i * 67 + ((tk + i * 5) / 18 | 0) * 41) % AW, Y = G + 14 + (i * 23) % 52; if (p < 7) { r(X - p, Y, 1, 1, 'rgba(210,222,255,.6)'); r(X + p, Y, 1, 1, 'rgba(210,222,255,.6)'); r(X - p + 1, Y - 1, p * 2 - 1, 1, 'rgba(210,222,255,.26)'); r(X - p + 1, Y + 1, p * 2 - 1, 1, 'rgba(210,222,255,.26)'); } }
    }
    function frame() {
      g.imageSmoothingEnabled = false; scene(); lights();
      var e = ent ? Math.min(1, ent.t) : 0, op = ent ? Math.min(1, ent.t / .3) : 0, py = G + 20, px = F.me; doorDraw(op); catDraw();
      if (o.foe) man(o.foe, 'idle', ((tk + 9) >> 4) % 2, F.foe, py - 6, {});
      if (!ent) man(o.me, 'idle', (tk >> 4) % 2, px, py, {}, o.sil);
      else if (e < .82) { var q = Math.max(0, Math.min(1, (e - .16) / .58)); g.globalAlpha = e > .72 ? Math.max(0, 1 - (e - .72) / .1) : 1; man(o.me, q > 0 ? 'walk' : 'idle', q > 0 ? (ent.n >> 1) % 2 : 0, px, py - q * (py - DR.y - DR.h + 3), { dir: 'back' }, o.sil); g.globalAlpha = 1; }
      rain();
      if (ent && e > .66) { var cy = DR.y + DR.h - 34, R = Math.max(0, (1 - (e - .66) / .31)) * 420; g.fillStyle = '#0b0a12'; for (var y = 0; y < H; y += 2) { var dy = y - cy, w = dy * dy < R * R ? Math.sqrt(R * R - dy * dy) : 0; w = Math.round(w / 2) * 2; if (!w) g.fillRect(0, y, AW, 2); else { g.fillRect(0, y, Math.max(0, px - w), 2); g.fillRect(px + w, y, AW, 2); } } }   // 圓形收黑（以門為中心）
    }
    function layout() {
      var b = host.getBoundingClientRect(); if (!b.width) return; K = b.width / AW; H = Math.ceil(b.height / K); var ui = Math.max(90, (o.ui ? o.ui() : 180) / K);
      G = Math.round(Math.max(190, Math.min(H - 60, H - ui - 27, F.feet - 20))); OY = G + 20 - F.feet;   // 底圖上緣不夠高的螢幕（很長的手機）＝人往上站一點，下面多一截馬路
      DR = { x: F.door[0], y: F.door[1] + OY, w: F.door[2], h: F.door[3] };
      cv.width = AW; cv.height = H; cv.style.width = b.width + 'px'; cv.style.height = H * K + 'px';
      // 門口的小黑板（最遠第幾位；還沒有紀錄＝不擺）：字用網頁的字，看得清楚
      board.hidden = !o.best; if (o.best) { board.innerHTML = '<span>最遠</span><b>第 ' + (o.best | 0) + ' 位</b>'; board.style.left = Math.round(182 * K) + 'px'; board.style.top = Math.round((G + 18) * K - 48) + 'px'; }
      frame();
    }
    im.onload = function () { ok = true; if (!dead) frame(); }; im.onerror = function () { im.bad = true; if (!dead) frame(); }; im.src = F.img;
    layout();
    var loop = function () { if (dead) return; if (D.hidden) return; tk++; if (ent) return; frame(); };
    if (!o.still) iv = setInterval(loop, 80);
    cv.addEventListener('click', function (e) { if (ent) return; var b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / K, y = (e.clientY - b.top) / K, cx = F.cat[0], cy = F.cat[1] + OY; if (x > cx - 14 && x < cx + 24 && y > cy - 28 && y < cy + 8) { cat = 14; if (o.onCat) o.onCat(); if (o.still) frame(); } else if (x > DR.x - 8 && x < DR.x + DR.w + 8 && y > DR.y - 8 && y < G + 24 && o.onDoor) o.onDoor(e); });
    var ro = W.ResizeObserver ? new ResizeObserver(function () { if (!dead && !ent) layout(); }) : null; if (ro) ro.observe(host);
    return {
      enter: function (cb, sp) { if (ent) return; var ms = 1500 / (sp || 1), t0 = 0, done = false, fin = function () { if (done) return; done = true; cb(); }; if (o.still || ms < 300) { fin(); return; } ent = { t: 0, n: 0 }; board.hidden = true;
        var step = function (t) { if (dead || done) return; if (!t0) t0 = t; ent.t = (t - t0) / ms; ent.n = (t - t0) / 90 | 0; frame(); if (ent.t >= 1) fin(); else W.requestAnimationFrame(step); }; W.requestAnimationFrame(step); setTimeout(fin, ms + 700); },
      resize: layout, state: function () { return { G: G, H: H, K: K, ok: ok, ent: !!ent, door: [DR.x, DR.y, DR.w, DR.h], sign: [F.sign[0], F.sign[1] + OY, F.sign[2], F.sign[3]] }; },
      destroy: function () { dead = true; clearInterval(iv); if (ro) ro.disconnect(); if (cv.parentNode) cv.remove(); if (board.parentNode) board.remove(); }
    };
  }
  W.DipLabTitle = { mount: mount, FACE: FACE };
})();

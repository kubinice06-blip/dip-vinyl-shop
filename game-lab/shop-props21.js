/* shop-props21.js：v162 店面重排（店主 2026-12-27「對戰台那邊 地上可以放地毯／整個因為多出來的空間 空間配置重新規劃」；dev/v21/SPEC.md）。畫法跟 shop-props17.js 同一套（DipShop.defO）
 *   x21rug 地毯（跟地板一起先畫好）｜x21sofa 三人沙發（留下來的人坐這裡）｜x21table 茶几｜x21bench 工作檯｜x21caps 扭蛋機｜x21rack 七吋單曲轉架
 *   點得到的三樣讀 S.state.x17（ui.js sync17 給）：{ bench:{label}, caps:{label}, rack:{label, L:[{k, a, st 0 還在｜1 買走了}]} }；沒有＝只是擺著
 */
(function () {
  'use strict';
  var DS = window.DipShop; if (!DS || !DS.defO) return;
  var defO = DS.defO, C = DS.O34.C, AX = { c: '#b8860b', o: '#0e6b74', h: '#a8232a' };
  function X(S) { return (S && S.state && S.state.x17) || null; }
  function sh(P, x, y, w, h) { P.a(0.42, function () { P.r(x, y, w, h, '#1b0e05'); }); }
  function key(k) { return function (o, S) { var v = X(S); return v && v[k] ? '1' : ''; }; }
  function hot(k, id, act, box) { return function (o, S) { var v = X(S); return v && v[k] ? [{ id: id, main: true, rect: box(o), label: v[k].label || '', noLabel: true, action: act, pri: 4, noSparkle: true }] : []; }; }

  // ================================================================ 地毯：o.x、o.y＝左上角，o.w、o.h；k 'deck' 唱盤台下面那張大的｜'lounge' 沙發前面那張
  defO('x21rug', {
    layer: 'bg',
    box: function (o) { return [o.x - 3, o.y, o.w + 6, o.h + 2]; },
    draw: function (P, o) {
      var x = o.x, y = o.y, w = o.w, h = o.h, i, j;
      var K = o.k === 'lounge' ? { a: '#8f3f2c', b: '#c9713a', l: '#f0d9a8', f: '#e9d6ae', m: '#6d2c20' } : { a: '#1f4a4d', b: '#2f6b68', l: '#e8cf94', f: '#e3d2a8', m: '#163739' };
      P.a(0.3, function () { P.r(x - 1, y + 1, w + 3, h + 1, '#1b0e05'); });
      for (i = y + 1; i < y + h - 1; i += 3) { P.r(x - 3, i, 3, 1, K.f); P.r(x + w, i, 3, 1, K.f); }                 // 兩邊的流蘇
      P.r(x, y, w, h, K.a); P.r(x, y, w, 1, K.b); P.r(x, y + h - 1, w, 1, K.m);
      P.r(x + 3, y + 3, w - 6, 1, K.l); P.r(x + 3, y + h - 4, w - 6, 1, K.l); P.r(x + 3, y + 3, 1, h - 6, K.l); P.r(x + w - 4, y + 3, 1, h - 6, K.l);
      P.r(x + 6, y + 6, w - 12, h - 12, K.b); P.r(x + 6, y + 6, w - 12, 1, K.m); P.r(x + 8, y + 8, w - 16, h - 16, K.a);
      // 四個角、上下邊的小菱形
      function dia(cx, cy, n, c) { for (j = -n; j <= n; j++) P.r(cx - (n - Math.abs(j)) * 2, cy + j, (n - Math.abs(j)) * 4 + 2, 1, c); }
      if (o.k === 'lounge') { for (i = x + 16; i < x + w - 12; i += 14) dia(i, y + (h >> 1), 3, K.b); return; }
      var cx = x + (w >> 1), cy = y + (h >> 1);
      [[x + 24, cy], [x + w - 26, cy]].forEach(function (p) { P.ell(p[0], p[1], 21, 12, K.m); P.ell(p[0], p[1], 19, 11, K.b); P.ell(p[0], p[1], 14, 8, K.a); P.ell(p[0], p[1], 6, 3, K.l); P.ell(p[0], p[1], 2, 1, K.m); });   // 兩位各站一張唱片
      for (i = cx - 44; i <= cx + 42; i += 12) { dia(i, y + 12, 1, K.l); dia(i, y + h - 13, 1, K.l); }
    }
  });

  // ================================================================ 三人沙發：98 寬 31 高；坐著的人 y 比它多 1＝畫在前面
  defO('x21sofa', {
    foot: function (o) { return [o.x, o.y - 8, 98, 8]; },
    box: function (o) { return [o.x - 1, o.y - 31, 101, 32]; },
    draw: function (P, o) {
      var x = o.x, y = o.y, t = y - 31, i;
      sh(P, x - 1, y - 1, 101, 3); [x + 4, x + 91].forEach(function (a) { P.r(a, y - 3, 3, 3, '#2b1a0e'); });
      P.r(x + 5, t, 88, 18, '#8f4a14'); P.r(x + 6, t, 86, 17, '#cf7426'); P.r(x + 6, t, 86, 1, '#f0a24e');
      for (i = 0; i < 3; i++) { var a = x + 6 + i * 29; P.r(a, t + 2, 28, 14, '#d9812f'); P.r(a, t + 2, 28, 1, '#eda055'); P.r(a + 28, t + 2, 1, 14, '#a95a18'); P.r(a + 13, t + 8, 2, 2, '#a95a18'); P.r(a, t + 17, 28, 5, '#e2892f'); P.r(a, t + 17, 28, 1, '#f3ab58'); P.r(a + 28, t + 17, 1, 5, '#a95a18'); }
      P.r(x + 6, t + 22, 86, 6, '#b7631c'); P.r(x + 6, t + 27, 86, 1, '#8f4a14');
      [x, x + 90].forEach(function (q) { P.r(q, t + 9, 8, 20, '#8f4a14'); P.r(q + 1, t + 9, 6, 18, '#d67c2a'); P.r(q + 1, t + 9, 6, 2, '#f0a24e'); });
    }
  });
  // 喇叭（店主 2026-12-28）：'big' 落地 17 寬 42 高｜'small' 架上 14 寬 34 高；唱盤在轉的時候振膜跟著跳
  defO('x21spk', {
    dyn: true, thru: true,
    foot: function (o) { return [o.x, o.y - 6, o.k === 'big' ? 17 : 14, 6]; },
    box: function (o) { return o.k === 'big' ? [o.x - 1, o.y - 43, 20, 44] : [o.x - 1, o.y - 35, 17, 36]; },
    draw: function (P, o, S) {
      var big = o.k === 'big', w = big ? 17 : 14, h = big ? 41 : 20, x = o.x, t = big ? o.y - 42 : o.y - 34, D = S && S.state && S.state.deck, cx = x + (w >> 1), beat = D && D.state === 'spin' && !(X(S) && X(S).rm) && Math.floor((S.rt || 0) * 4) % 2 ? 1 : 0;
      sh(P, x - 1, o.y - 1, w + 3, 3);
      if (!big) { P.r(cx - 2, t + h, 4, 12, '#2c2725'); P.r(cx - 1, t + h, 1, 12, '#6b625b'); P.r(x + 1, o.y - 2, w - 2, 2, '#1d1712'); }
      P.r(x, t, w, h, '#1d1712'); P.r(x + 1, t + 1, w - 2, h - 2, '#8a5230'); P.r(x + 1, t + 1, w - 2, 1, '#c98a55'); P.r(x + 2, t + 3, w - 4, h - 5, '#2c2725');
      P.ell(cx, t + (big ? 7 : 6), 2, 2, '#c9c9cf'); P.p(cx, t + (big ? 7 : 6), '#1d1712');
      function cone(cy, r) { P.ell(cx, cy, r, r, '#6b625b'); P.ell(cx, cy, r - 1, r - 1, '#14100c'); P.ell(cx, cy, 1 + beat, 1 + beat, '#d9a441'); }
      if (big) { cone(t + 17, 5); cone(t + 30, 5); } else cone(t + 13, 4);
    }
  });
  // 茶几：36 寬 13 高；兩個杯子、一本雜誌
  defO('x21table', {
    foot: function (o) { return [o.x, o.y - 5, 36, 5]; },
    box: function (o) { return [o.x - 1, o.y - 17, 38, 18]; },
    draw: function (P, o) {
      var x = o.x, y = o.y, t = y - 12;
      sh(P, x, y - 1, 37, 2); P.r(x + 2, t + 7, 2, 5, C.walnutDD); P.r(x + 32, t + 7, 2, 5, C.walnutDD);
      P.r(x, t, 36, 6, '#b07a48'); P.r(x, t, 36, 1, '#d8a670'); P.r(x, t + 6, 36, 2, C.walnutD); P.r(x + 6, t + 3, 10, 1, '#9c6a3c'); P.r(x + 22, t + 4, 9, 1, '#9c6a3c');
      P.r(x + 4, t - 3, 5, 5, '#efe8d6'); P.r(x + 4, t - 3, 5, 1, '#6b3d1e'); P.r(x + 9, t - 2, 1, 2, '#efe8d6');
      P.r(x + 27, t - 2, 5, 5, '#3f6fa6'); P.r(x + 27, t - 2, 5, 1, '#6b3d1e'); P.r(x + 26, t - 1, 1, 2, '#3f6fa6');
      P.r(x + 13, t, 10, 5, '#1d1712'); P.r(x + 13, t, 10, 4, '#e6cd7c'); P.r(x + 15, t + 1, 6, 1, '#c25700');
    }
  });

  // ================================================================ 工作檯：72 寬；左＝洗唱片機、中間＝一疊新內袋、右＝壓平的夾板；後面洞洞板掛工具
  defO('x21bench', {
    foot: function (o) { return [o.x, o.y - 9, 72, 9]; },
    box: function (o) { return [o.x - 1, o.y - 53, 74, 54]; },
    hkey: key('bench'),
    hots: hot('bench', 'x21-bench', 'x21:bench', function (o) { return [o.x - 1, o.y - 53, 74, 54]; }),
    draw: function (P, o) {
      var x = o.x, y = o.y, t = y - 24, b = y - 52, i, j;
      sh(P, x - 1, y - 1, 75, 3);
      // 洞洞板
      P.r(x + 3, b, 66, 24, C.walnutDD); P.r(x + 4, b + 1, 64, 22, '#c9a878'); for (j = 0; j < 4; j++) for (i = 0; i < 12; i++) P.p(x + 7 + i * 5, b + 4 + j * 5, '#a3814f');
      P.r(x + 9, b + 4, 3, 13, '#7a5230'); P.r(x + 7, b + 4, 7, 5, '#2c2725'); P.r(x + 7, b + 4, 7, 1, '#5b534d');                       // 毛刷
      P.r(x + 19, b + 4, 2, 6, '#c9c9cf'); P.r(x + 18, b + 10, 4, 8, '#a8443a');                                                     // 起子
      P.r(x + 28, b + 3, 14, 14, '#1d1712'); P.r(x + 29, b + 4, 12, 12, '#efe8d6'); P.ell(x + 34, b + 9, 4, 4, '#1d1712'); P.ell(x + 34, b + 9, 1, 1, '#c25700');   // 牆上一張圖
      P.r(x + 49, b + 4, 6, 12, '#3f6fa6'); P.r(x + 49, b + 4, 6, 2, '#efe8d6'); P.r(x + 51, b + 2, 2, 2, '#1d1712');                     // 清潔液
      P.r(x + 58, b + 6, 7, 10, '#e6cd7c'); P.r(x + 58, b + 6, 7, 2, '#ffffff'); P.r(x + 60, b + 4, 3, 2, '#1d1712');
      // 檯子
      P.r(x, t, 72, 8, '#b98350'); P.r(x, t, 72, 1, '#dcab74'); P.r(x, t + 8, 72, 2, C.walnutDD); P.r(x + 1, t + 10, 70, 13, C.walnut); P.r(x + 1, t + 10, 70, 1, C.walnutD);
      [3, 26, 49].forEach(function (d) { P.r(x + d, t + 12, 20, 9, C.walnutD); P.r(x + d + 1, t + 13, 18, 7, C.walnutL || '#8a5c38'); P.r(x + d + 7, t + 16, 6, 2, '#c9a24a'); });
      P.r(x, y - 1, 72, 1, C.walnutDD);
      // 洗唱片機
      P.r(x + 3, t - 6, 26, 11, '#2c2725'); P.r(x + 3, t - 6, 26, 1, '#6b625b'); P.ell(x + 15, t - 3, 10, 4, '#0f0a07'); P.ell(x + 15, t - 3, 3, 1, '#e8b23a'); P.r(x + 15, t - 9, 13, 2, '#c9c9cf'); P.r(x + 26, t - 9, 2, 7, '#c9c9cf'); P.r(x + 5, t + 2, 3, 2, '#7dff8a');
      // 一疊新內袋
      P.r(x + 34, t - 5, 14, 9, '#cfc4ab'); for (i = 0; i < 4; i++) P.r(x + 34, t - 5 + i * 2, 14, 1, '#fffaf0'); P.ell(x + 40, t - 6, 3, 1, '#a99c80');
      // 壓平的夾板
      P.r(x + 52, t - 2, 17, 5, '#8f8a84'); P.r(x + 52, t - 2, 17, 1, '#c4bfb8'); P.r(x + 53, t - 4, 15, 2, '#1d1712'); P.r(x + 52, t - 8, 17, 4, '#a7a29b'); P.r(x + 52, t - 8, 17, 1, '#e0dcd5'); P.r(x + 59, t - 13, 3, 5, '#5b534d'); P.r(x + 56, t - 14, 9, 2, '#a8443a');
    }
  });

  // ================================================================ 扭蛋機：22 寬 42 高
  var BALL = ['#d9783a', '#3f6fa6', '#e6cd7c', '#4a9a6a', '#d58aa8', '#efe8d6'];
  defO('x21caps', {
    dyn: true, thru: true,
    foot: function (o) { return [o.x, o.y - 7, 22, 7]; },
    box: function (o) { return [o.x - 1, o.y - 45, 25, 46]; },
    hkey: key('caps'),
    hots: hot('caps', 'x21-caps', 'x21:caps', function (o) { return [o.x - 3, o.y - 45, 28, 46]; }),
    draw: function (P, o) {
      var x = o.x, y = o.y, t = y - 43, i;
      sh(P, x - 1, y - 1, 25, 3); P.r(x + 1, y - 4, 4, 4, '#2b1a0e'); P.r(x + 17, y - 4, 4, 4, '#2b1a0e');
      P.r(x + 5, t - 2, 12, 2, '#8a6410'); P.r(x + 1, t, 20, 3, '#c98f1e'); P.r(x + 1, t, 20, 1, '#f3d98a');
      P.r(x + 1, t + 3, 20, 17, '#26313a'); P.r(x + 2, t + 3, 18, 17, '#cfe0e4');                                  // 玻璃罩
      for (i = 0; i < 9; i++) { var bx = x + 3 + (i % 3) * 5 + (i > 5 ? 1 : 0), by = t + 15 - Math.floor(i / 3) * 4; P.r(bx, by, 5, 4, BALL[i % 6]); P.r(bx, by, 5, 1, 'rgba(255,255,255,0.55)'); P.r(bx, by + 3, 5, 1, 'rgba(0,0,0,0.25)'); }
      P.a(0.5, function () { P.r(x + 4, t + 4, 2, 13, '#ffffff'); });
      P.r(x, t + 20, 22, 20, '#8a6410'); P.r(x + 1, t + 20, 20, 19, '#e8b23a'); P.r(x + 1, t + 20, 20, 1, '#ffe08a'); P.r(x + 19, t + 21, 2, 18, '#c98f1e');
      P.ell(x + 10, t + 26, 4, 4, '#1d1712'); P.ell(x + 10, t + 26, 3, 3, '#efe8d6'); P.r(x + 6, t + 25, 9, 2, '#5b534d');   // 轉鈕
      P.r(x + 5, t + 32, 11, 6, '#1d1712'); P.r(x + 6, t + 33, 9, 4, '#3a2a14'); P.r(x + 5, t + 31, 11, 1, '#fff0b8');      // 出口
    }
  });

  // ================================================================ 七吋單曲轉架：26 寬 50 高；上中下三張（這一輪的三張，買走的那格空著），兩側露出別面的邊
  defO('x21rack', {
    dyn: true, thru: true,
    foot: function (o) { return [o.x + 3, o.y - 6, 20, 6]; },
    box: function (o) { return [o.x - 1, o.y - 53, 29, 54]; },
    hkey: key('rack'),
    hots: hot('rack', 'x21-rack', 'x21:rack', function (o) { return [o.x - 1, o.y - 53, 29, 54]; }),
    draw: function (P, o, S) {
      var v = X(S), L = v && v.rack && v.rack.L || [{ a: 'c' }, { a: 'o' }, { a: 'h' }], x = o.x, y = o.y, t = y - 51, i;
      sh(P, x + 1, y - 1, 26, 3); P.r(x + 3, y - 3, 20, 3, '#2c2725'); P.r(x + 3, y - 3, 20, 1, '#6b625b'); P.r(x + 12, t, 3, 49, '#8f8a84'); P.r(x + 12, t, 1, 49, '#c4bfb8');
      P.r(x + 5, t - 1, 17, 6, '#1d1712'); P.r(x + 6, t, 15, 4, '#fffbe9'); P.ell(x + 13, t + 2, 1, 1, '#c25700'); P.r(x + 8, t + 1, 3, 2, '#1d1712'); P.r(x + 16, t + 1, 3, 2, '#1d1712');
      for (i = 0; i < 3; i++) {
        var e = L[i], yy = t + 7 + i * 14;
        P.r(x, yy, 5, 12, '#b9a47c'); P.r(x, yy, 5, 1, '#e9dcbb'); P.r(x + 2, yy, 1, 12, '#8d7a55'); P.r(x + 22, yy, 5, 12, '#a08c66'); P.r(x + 22, yy, 5, 1, '#d9c9a3'); P.r(x + 24, yy, 1, 12, '#776645');
        P.r(x + 6, yy - 1, 15, 14, '#1d1712');
        if (!e || e.st) { P.r(x + 7, yy, 13, 12, '#4a423c'); P.r(x + 7, yy + 11, 13, 1, '#8f8a84'); }
        else { P.r(x + 7, yy, 13, 12, AX[e.a] || '#8a6410'); P.r(x + 7, yy, 13, 1, 'rgba(255,255,255,0.45)'); P.ell(x + 13, yy + 6, 4, 4, '#14100c'); P.ell(x + 13, yy + 6, 2, 2, '#fff3d0'); P.p(x + 13, yy + 6, '#14100c'); }
        P.r(x + 5, yy + 12, 17, 1, '#c4bfb8');
      }
    }
  });
})();

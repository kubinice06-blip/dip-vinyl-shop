/* shop-props17.js：v17 店裡多的幾樣東西（dev/v17/SPEC.md）。畫法跟 shop-props.js 斜俯視那一段同一套（DipShop.defO；座標、比例見那邊）。
 *   x17cab 鎖起來的櫃子（左下角，對戰台旁邊看得到裡面那張）｜x17tri 三張換一張的木箱（右下角）｜x17sofa 沙發｜x17lamp 對戰台上的檯燈｜x17neon 櫃檯前面的霓虹燈
 *   全部讀 S.state.x17（stage.js x17Tick 每格填；ui.js x17Now 給）：{ rm, lock:{id,open,n 有幾個提示,label}, tri:{done,label}, sofa, lamp, neon, pet 店貓 1 坐著｜2 跳上桌 }；沒有＝一格都不畫、也點不到
 *   thru＝只是擺飾，不擋手指：後面的櫃檯、對戰台照樣點得到（shop.js propHots；櫃子、木箱自己有熱點的時候才接手指）
 */
(function () {
  'use strict';
  var DS = window.DipShop; if (!DS || !DS.defO) return;
  var defO = DS.defO, C = DS.O34.C;
  function X(S) { return (S && S.state && S.state.x17) || null; }
  function sh(P, x, y, w, h, a) { P.a(a == null ? 0.4 : a, function () { P.r(x, y, w, h, '#1b0e05'); }); }
  function key(k) { return function (o, S) { var v = X(S); return v && v[k] ? '1' + (v[k].label || '') : ''; }; }

  // ================================================================ 鎖起來的櫃子：28 寬 46 高。鎖著＝裡面那張壓暗、下面三個轉盤（有提示的那一格亮）；打開＝門往左掀開、裡面空的
  defO('x17cab', {
    dyn: true, thru: true,
    foot: function (o) { return [o.x, o.y - 8, 28, 8]; },
    box: function (o) { return [o.x - 1, o.y - 47, 30, 47]; },
    hkey: key('lock'),
    hots: function (o, S) { var v = X(S); return v && v.lock ? [{ id: 'x17-cab', main: true, rect: [o.x - 1, o.y - 48, 30, 49], label: v.lock.label || '', noLabel: true, action: 'x17:lock', pri: 4, noSparkle: true }] : []; },
    draw: function (P, o, S) {
      var v = X(S); if (!v || !v.lock) return; var L = v.lock, x = o.x, y = o.y, t = y - 46;
      sh(P, x - 2, y - 1, 33, 3, 0.45);
      P.r(x, t + 2, 28, 44, C.walnutDD); P.r(x + 1, t + 3, 26, 41, C.walnut); P.r(x - 1, t, 30, 3, '#9c6a42'); P.r(x - 1, t, 30, 1, '#c08a58'); P.r(x - 1, t + 3, 30, 1, C.walnutDD);
      P.r(x, y - 3, 28, 3, C.walnutDD); P.r(x + 3, y - 3, 22, 1, C.walnutD); P.r(x + 1, t + 4, 1, 38, C.walnutL);
      P.r(x + 3, t + 6, 22, 25, '#0f0a07');                              // 裡面
      if (L.open) {
        P.r(x + 4, t + 7, 20, 3, '#3a2a14'); P.r(x + 5, t + 27, 18, 2, '#2b1c10'); P.r(x + 8, t + 25, 12, 2, '#5a4022');   // 空的小架子
        P.r(x - 4, t + 5, 5, 28, '#b8860b'); P.r(x - 3, t + 6, 3, 26, '#26313a'); P.p(x - 2, t + 9, '#5d7484'); P.p(x - 2, t + 10, '#5d7484'); P.p(x - 1, t + 8, '#5d7484');   // 掀開的玻璃門（側面）
      } else {
        P.r(x + 5, t + 8, 18, 18, '#8a6410'); P.r(x + 6, t + 9, 16, 16, '#1d1712'); P.cover(L.id, x + 6, t + 9, 16, 16, { glare: false }); P.a(0.5, function () { P.r(x + 6, t + 9, 16, 16, '#0a0603'); });
        P.r(x + 7, t + 27, 14, 2, '#5a4022');
        P.a(0.16, function () { P.line(x + 5, t + 22, x + 17, t + 7, '#ffffff'); P.line(x + 6, t + 23, x + 19, t + 7, '#ffffff'); P.line(x + 14, t + 30, x + 24, t + 17, '#ffffff'); });
        P.r(x + 3, t + 5, 22, 1, '#c9a24a'); P.r(x + 3, t + 31, 22, 1, '#8a6410'); P.r(x + 2, t + 5, 1, 27, '#c9a24a'); P.r(x + 25, t + 5, 1, 27, '#8a6410');
      }
      // 三個轉盤
      P.r(x + 4, t + 34, 20, 8, '#b8860b'); P.r(x + 4, t + 34, 20, 1, '#e9c35a'); P.r(x + 4, t + 41, 20, 1, '#7a5a0c');
      for (var i = 0; i < 3; i++) { var on = L.open || i < (L.n | 0), dx = x + 6 + i * 6; P.r(dx, t + 35, 5, 6, '#14100c'); P.r(dx + 1, t + 37, 3, 2, on ? '#ffe27a' : '#4a4036'); if (on) { P.p(dx + 2, t + 36, '#ffe27a'); P.p(dx + 2, t + 39, '#ffe27a'); } }
    },
    glow: function (P, o, S) {
      var v = X(S); if (!v || !v.lock) return; var x = o.x, t = o.y - 46, q = v.rm ? 0.5 : 0.5 + 0.5 * Math.sin((S.rt || 0) * 1.7);
      if (!v.lock.open) { P.a(0.10 + 0.08 * q, function () { P.r(x + 5, t + 8, 18, 18, '#ffd97a'); }); P.a(0.5 + 0.4 * q, function () { P.p(x + 5, t + 8, '#fff3c4'); P.p(x + 22, t + 8, '#fff3c4'); P.p(x + 5, t + 25, '#ffe27a'); P.p(x + 22, t + 25, '#ffe27a'); }); }
      else P.a(0.14, function () { P.r(x + 4, t + 7, 20, 22, '#ffe6a8'); });
    }
  });

  // ================================================================ 三張換一張的木箱：28 寬，插著幾張封套；前面一塊牌子「3 → 1」。這一位換過了＝牌子暗掉
  defO('x17tri', {
    dyn: true, thru: true,
    foot: function (o) { return [o.x, o.y - 8, 28, 8]; },
    box: function (o) { return [o.x - 1, o.y - 26, 30, 26]; },
    hkey: key('tri'),
    hots: function (o, S) { var v = X(S); return v && v.tri ? [{ id: 'x17-tri', main: true, rect: [o.x - 2, o.y - 28, 32, 29], label: v.tri.label || '', noLabel: true, action: 'x17:tri', pri: 4, noSparkle: true }] : []; },
    draw: function (P, o, S) {
      var v = X(S); if (!v || !v.tri) return; var x = o.x, y = o.y, t = y - 15, dim = !!v.tri.done;
      sh(P, x - 2, y - 1, 32, 3, 0.45);
      P.r(x, t - 6, 28, 8, '#5a3a20'); P.r(x + 1, t - 5, 26, 6, '#2b1a0e');                                      // 箱口
      [['#3f6fa6', 2, 11], ['#efe8d6', 5, 12], ['#d9783a', 9, 10], ['#2c2725', 12, 12], ['#e6cd7c', 16, 11], ['#8b5aa0', 20, 12], ['#efe8d6', 23, 10]].forEach(function (s) { P.r(x + s[1], t + 1 - s[2], 3, s[2], s[0]); P.r(x + s[1], t + 1 - s[2], 3, 1, 'rgba(255,255,255,0.55)'); P.r(x + s[1] + 2, t + 2 - s[2], 1, s[2] - 1, 'rgba(0,0,0,0.25)'); });
      P.r(x, t, 28, 15, '#c08a52'); P.r(x, t, 28, 1, '#e0b07a'); P.r(x, t + 5, 28, 1, '#8a5a30'); P.r(x, t + 10, 28, 1, '#8a5a30'); P.r(x, y - 1, 28, 1, '#6d4524'); P.r(x, t, 2, 15, '#a8743f'); P.r(x + 26, t, 2, 15, '#a8743f');
      [[1, 2], [26, 2], [1, 7], [26, 7], [1, 12], [26, 12]].forEach(function (p) { P.p(x + p[0], t + p[1], '#5a3a20'); });
      P.r(x + 4, t + 3, 20, 9, '#1d1712'); P.r(x + 5, t + 4, 18, 7, dim ? '#a89c84' : '#f3ead6');
      var ink = dim ? '#6d6555' : '#1d1712'; P.ptext('3', x + 7, t + 5, ink); P.r(x + 11, t + 7, 5, 1, ink); P.p(x + 14, t + 6, ink); P.p(x + 14, t + 8, ink); P.ptext('1', x + 18, t + 5, dim ? ink : '#c25700');
    }
  });

  // ================================================================ 跟著你的店貓（只有傳說藏家那一場、夠熟）：o.x 腳底中間；坐著搖尾巴 → 你第一次被剋，跳上對戰台弓背 1.6 秒 → 跳回來坐好
  var PAL = { o: '#e08f3c', d: '#a35a1e', k: '#2a6a30', w: '#f6e4cf', n: '#3a2010' };
  var SIT = ['.o...o......', '.oo.oo......', '.oooooo.....', '.okook......', '.owwoo......', '..ooooo.....', '..wooooo....', '..wooodoo...', '..wooooodo..', '..ooooodoo..', '..ooooooood.', '.wwwwooooo..'];
  var UP = ['.............oo.', '.............oo.', '.....ooooo...oo.', 'o..oooddoooo.oo.', 'ooooodoodooooo..', 'okokodoodoooo...', 'oooooooooooo....', '.wwo.oooooo.....', '.....oo..oo.....', '.....oo..oo.....', '.....oo..oo.....', '....ooo.ooo.....'];
  function cat(P, G, x, y) {   // 先描一圈深色邊（跟人物一樣），木地板上才看得出來
    var on = function (i, j) { return G[j] && PAL[G[j][i]]; }, top = y - G.length;
    for (var j = -1; j <= G.length; j++) for (var i = -1; i <= 14; i++) { if (on(i, j)) P.p(x + i, top + j, PAL[G[j][i]]); else if (j < G.length && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) P.p(x + i, top + j, '#1d120a'); }
  }
  defO('x17pet', {
    dyn: true, thru: true,
    foot: function (o) { return [o.x - 6, o.y - 1, 12, 1]; },
    box: function (o) { return [o.tx - 12, o.top - 26, o.x + 14 - o.tx + 12, o.y - o.top + 28]; },
    draw: function (P, o, S) {
      var v = X(S); if (!v || !v.pet) return; var rt = S.rt || 0, t = v.pet === 2 ? rt - (v.petAt || 0) : -1, J = 0.26, HOLD = v.rm ? 1.9 : 1.9, x0 = o.x - 6, y0 = o.y, x1 = o.tx - 8, y1 = o.top;
      var k = t < 0 ? 0 : v.rm ? (t < HOLD ? 1 : 0) : t < J ? t / J : t < HOLD ? 1 : t < HOLD + J ? 1 - (t - HOLD) / J : 0;
      if (k > 0) { var x = Math.round(x0 + (x1 - x0) * k), y = Math.round(y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 10); cat(P, UP, x, y); return; }
      sh(P, x0, y0 - 1, 13, 2, 0.4); cat(P, SIT, x0, y0);
      if (!v.rm && Math.floor(rt * 1.6) % 4 === 0) { P.p(x0 + 10, y0 - 4, PAL.o); P.p(x0 + 11, y0 - 5, PAL.o); }
    }
  });

  // ================================================================ 店裡多擺一樣
  defO('x17sofa', {
    dyn: true, thru: true,
    foot: function (o) { return [o.x, o.y - 7, 40, 7]; },
    box: function (o) { return [o.x, o.y - 26, 40, 26]; },
    draw: function (P, o, S) {
      var v = X(S); if (!v || !v.sofa) return; var x = o.x, y = o.y, t = y - 26;
      sh(P, x - 1, y - 1, 43, 3, 0.45);
      P.r(x + 3, y - 3, 3, 3, '#2b1a0e'); P.r(x + 34, y - 3, 3, 3, '#2b1a0e');
      P.r(x + 4, t, 32, 14, '#8f4a14'); P.r(x + 5, t, 30, 13, '#cf7426'); P.r(x + 5, t, 30, 1, '#e89a4c'); P.r(x + 19, t + 2, 1, 11, '#a95a18'); P.p(x + 12, t + 6, '#a95a18'); P.p(x + 27, t + 6, '#a95a18');   // 靠背
      P.r(x + 5, t + 13, 30, 5, '#e2892f'); P.r(x + 5, t + 13, 30, 1, '#f3ab58'); P.r(x + 19, t + 14, 1, 4, '#a95a18'); P.r(x + 5, t + 18, 30, 5, '#b7631c'); P.r(x + 5, t + 22, 30, 1, '#8f4a14');   // 坐墊、前緣
      [[x, 1], [x + 33, 0]].forEach(function (a) { P.r(a[0], t + 7, 7, 17, '#8f4a14'); P.r(a[0] + 1, t + 7, 5, 15, '#d67c2a'); P.r(a[0] + 1, t + 7, 5, 2, '#f0a24e'); });   // 扶手
      P.r(x + 9, t + 9, 7, 7, '#efe3c6'); P.r(x + 9, t + 9, 7, 1, '#ffffff'); P.r(x + 10, t + 12, 5, 1, '#3f6fa6');                                                    // 靠枕
    }
  });
  defO('x17lamp', {   // 站在對戰台左後角：o.x 燈座中間、o.y＝排在對戰台前面畫；o.top＝台面
    dyn: true, thru: true,
    foot: function (o) { return [o.x - 3, o.y - 1, 7, 1]; },
    box: function (o) { return [o.x - 6, o.top - 22, 13, 22]; },
    draw: function (P, o, S) {
      var v = X(S); if (!v || !v.lamp) return; var x = o.x, b = o.top;
      P.r(x - 3, b - 2, 7, 2, '#3a2a12'); P.r(x - 2, b - 3, 5, 1, '#c9a24a'); P.r(x, b - 13, 1, 10, '#c9a24a'); P.p(x + 1, b - 12, '#8a6410');
      P.r(x - 3, b - 21, 7, 2, '#e8b23a'); P.r(x - 4, b - 19, 9, 3, '#f7cf5a'); P.r(x - 5, b - 16, 11, 3, '#ffe08a'); P.r(x - 5, b - 13, 11, 1, '#fff6d6'); P.r(x - 6, b - 14, 1, 1, '#c98f1e'); P.r(x + 6, b - 14, 1, 1, '#c98f1e'); P.r(x - 3, b - 21, 1, 7, '#fff0b8');
    },
    glow: function (P, o, S) {
      var v = X(S); if (!v || !v.lamp) return; var x = o.x, b = o.top;
      P.a(0.13, function () { P.ell(x + 0.5, b - 10, 19, 14, '#ffe08a'); }); P.a(0.18, function () { P.ell(x + 0.5, b - 4, 14, 6, '#ffe9ac'); }); P.a(0.75, function () { P.r(x - 4, b - 13, 9, 1, '#fffdf0'); });
    }
  });
  defO('x17neon', {   // 掛在櫃檯前面右半邊：24×17；唱片一圈藍、音符黃，慢慢亮暗
    dyn: true, thru: true,
    foot: function (o) { return [o.x, o.y - 1, 24, 1]; },
    box: function (o) { return [o.x, o.top, 24, 17]; },
    draw: function (P, o, S) {
      var v = X(S); if (!v || !v.neon) return; var x = o.x, t = o.top;
      P.r(x + 3, t - 2, 1, 2, '#c9c9cf'); P.r(x + 20, t - 2, 1, 2, '#c9c9cf'); P.r(x, t, 24, 17, '#0c0f16'); P.r(x + 1, t + 1, 22, 15, '#161c28');
    },
    glow: function (P, o, S) {
      var v = X(S); if (!v || !v.neon) return; var x = o.x, t = o.top, s = S.rt || 0, a = v.rm ? 1 : 0.82 + 0.18 * Math.sin(s * 3.1), flick = !v.rm && s % 7 > 6.86 ? 0.35 : 1;
      P.a(0.16 * a * flick, function () { P.ell(x + 12, t + 8.5, 19, 14, '#54d6e8'); });
      P.a(a * flick, function () {
        P.ell(x + 8.5, t + 8.5, 6.2, 6.2, '#54d6e8'); P.ell(x + 8.5, t + 8.5, 4.9, 4.9, '#161c28'); P.ell(x + 8.5, t + 8.5, 2.2, 2.2, '#9af0fb'); P.p(x + 8, t + 8, '#161c28');
        P.r(x + 19, t + 3, 1, 9, '#ffe27a'); P.r(x + 20, t + 3, 2, 1, '#ffe27a'); P.r(x + 21, t + 4, 1, 2, '#ffe27a'); P.r(x + 16, t + 11, 4, 3, '#ffe27a'); P.r(x + 17, t + 10, 2, 1, '#ffe27a');
      });
      P.a(0.8 * flick, function () { P.p(x + 8, t + 3, '#e8fdff'); P.p(x + 3, t + 8, '#e8fdff'); P.p(x + 17, t + 12, '#fffbe0'); });
    }
  });
  // ================================================================ v160（店主 2026-12-27）：店面往下加大多出來的東西
  // 唱盤台上面的唱片泡泡：點了去開打前畫面（跟點唱盤台一樣）
  defO('x20bub', {
    dyn: true, thru: true,
    foot: function (o) { return [o.x, o.y - 1, 22, 1]; },
    box: function (o) { return [o.x - 1, o.ty - 2, 24, 27]; },
    hkey: key('bub'),
    hots: function (o, S) { var v = X(S); return v && v.bub ? [{ id: 'x20-bub', main: true, rect: [o.x - 5, o.ty - 4, 32, 30], label: v.bub.label || '', noLabel: true, action: 'duel', pri: 5, noSparkle: true }] : []; },
    draw: function (P, o, S) {
      var v = X(S); if (!v || !v.bub) return; var x = o.x, y = o.ty + (v.rm ? 0 : Math.round(Math.sin((S.rt || 0) * 2.4))), a = v.rm ? 0 : Math.floor((S.rt || 0) * 4) % 4;
      P.r(x + 1, y, 20, 20, '#1d1712'); P.r(x, y + 1, 22, 18, '#1d1712'); P.r(x + 2, y + 2, 18, 16, '#fffbe9'); P.r(x + 9, y + 20, 4, 2, '#1d1712'); P.r(x + 10, y + 18, 2, 3, '#fffbe9'); P.r(x + 10, y + 22, 2, 1, '#1d1712');
      P.r(x + 2, y + 2, 18, 1, '#e8b23a'); P.r(x + 2, y + 17, 18, 1, '#e8b23a'); P.r(x + 2, y + 2, 1, 16, '#e8b23a'); P.r(x + 19, y + 2, 1, 16, '#e8b23a');
      P.ell(x + 10, y + 10, 6, 6, '#1d1712'); P.ell(x + 10, y + 10, 2, 2, '#c25700');
      [[7, 7], [13, 7], [13, 13], [7, 13]].slice(a, a + 1).forEach(function (q) { P.p(x + q[0], y + q[1], '#8a8078'); });   // 反光繞著轉
      P.r(x + 15, y + 4, 1, 7, '#7a7066'); P.r(x + 13, y + 11, 3, 1, '#7a7066');
    }
  });
  function mirHot(o, S, r) { return [{ id: o.id, main: true, rect: r, label: '穿衣鏡', action: 'x20:mirror', pri: 3 }]; }
  // 穿衣鏡：26 寬 54 高
  defO('x20mirror', {
    foot: function (o) { return [o.x, o.y - 6, 26, 6]; },
    box: function (o) { return [o.x - 1, o.y - 57, 28, 57]; },
    hots: function (o, S) { return mirHot(o, S, [o.x - 2, o.y - 57, 31, 58]); },
    draw: function (P, o) {
      var x = o.x, y = o.y, t = y - 53, W0 = '#3d2614', i;
      sh(P, x - 2, y - 1, 31, 3, 0.45); P.r(x + 1, y - 4, 3, 4, W0); P.r(x + 22, y - 4, 3, 4, W0);
      P.r(x + 1, t, 24, 50, '#8a6410'); P.r(x + 1, t, 24, 1, '#f3d98a'); P.r(x + 2, t + 1, 22, 48, '#c9a24a'); P.r(x + 4, t + 3, 18, 44, '#5d4710');
      P.r(x + 5, t + 4, 16, 42, '#b8d3d8'); P.r(x + 5, t + 30, 16, 16, '#a9845c'); P.r(x + 5, t + 30, 16, 1, '#7c5a38');
      P.a(0.55, function () { for (i = 0; i < 12; i++) P.r(x + 7 + i, t + 24 - i, 2, 1, '#ffffff'); for (i = 0; i < 8; i++) P.r(x + 12 + i, t + 26 - i, 1, 1, '#ffffff'); });
      P.r(x + 10, t - 3, 6, 3, '#c9a24a'); P.r(x + 11, t - 3, 4, 1, '#f3d98a');
    }
  });
  // 衣架：四件衣服、兩頂帽子、底下一雙鞋
  defO('x20rack', {
    foot: function (o) { return [o.x, o.y - 6, 40, 6]; },
    box: function (o) { return [o.x - 1, o.y - 49, 42, 49]; },
    hots: function (o, S) { return mirHot(o, S, [o.x - 1, o.y - 49, 43, 50]); },
    draw: function (P, o) {
      var x = o.x, y = o.y, t = y - 46;
      sh(P, x - 1, y - 1, 43, 3, 0.45); P.r(x + 2, t + 4, 2, 41, '#2c2725'); P.r(x + 36, t + 4, 2, 41, '#2c2725'); P.r(x, t + 5, 40, 2, '#4a423c'); P.r(x, t + 5, 40, 1, '#8a8078'); P.r(x, y - 3, 8, 2, '#2c2725'); P.r(x + 32, y - 3, 8, 2, '#2c2725'); P.r(x + 3, y - 9, 34, 2, '#4a423c');
      [['#1d1712', '#c9c9cf', 5], ['#a8443a', '#e4c98e', 13], ['#3f6fa6', '#ffffff', 21], ['#e8b23a', '#a8443a', 29]].forEach(function (c) { var a = x + c[2]; P.p(a + 3, t + 7, '#c9c9cf'); P.r(a + 1, t + 8, 5, 1, '#c9c9cf'); P.r(a, t + 9, 7, 20, c[0]); P.r(a - 1, t + 10, 1, 9, c[0]); P.r(a + 7, t + 10, 1, 9, c[0]); P.r(a + 3, t + 9, 1, 20, c[1]); P.r(a, t + 28, 7, 1, 'rgba(0,0,0,0.3)'); });
      P.r(x + 4, t + 1, 10, 3, '#5a3a20'); P.r(x + 6, t - 2, 6, 3, '#7a5230'); P.r(x + 24, t + 1, 9, 4, '#2e7d52'); P.r(x + 25, t, 6, 2, '#43a06c'); P.r(x + 11, y - 13, 8, 4, '#d86a4a'); P.r(x + 21, y - 12, 8, 3, '#efe8d6');
    }
  });
})();

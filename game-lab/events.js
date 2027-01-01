/**
 * events.js：店裡的「！」（店主 2026-12-26「場與場之間的互動太少了…可以更多有趣的 可以讓能互動的東西顯示一個提示泡泡框 用驚嘆號表示讓玩家想點」；規格 dev/v16/SPEC.md §2）
 *   兩位客人之間，店裡會有一兩件小事：有人來賣唱片、櫃檯電話要一張、想跟你換、試聽機跳針、封面只露一角、放錯箱、封套夾著東西、店貓、收音機在放歌、老闆問你一題。
 *   這支只畫那一張面板、收點擊；題目、結果、錢都在 engine（evOf／choose {type:'ev'}），「！」畫在 stage.js bang，點到哪一件、關掉重畫在 ui.js（evTap／evClose）。
 *   做到一半關掉＝留著，再點「！」接著做；下一位打完就換一批。沒有 run.v16.ev 的一趟＝沒有這些。
 *   ui.js 給 config({ content, run, choose(act, x)→結果, head(spr, px), cover(c, o), stars(c), cond(字母), tag(k), sfx, music:{ play(c)→Promise<boolean>, stop }, sound()→能不能放, rm()→減少動態, speed, fast })
 */
(function () {
  'use strict';
  var W = window, D = document, H = {}, S = null;
  var ZH = { c: '經典', o: '冷門', h: '硬蕊' };
  function C() { return (H.content && H.content()) || W.DipLabContent || {}; }
  function E() { return W.DipLabEngine; }
  function R() { return H.run ? H.run() : null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function mt(n) { return String(n == null ? '' : n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fill(t, o) { return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }
  function U() { var v = C().v16; return (v && v.ui && v.ui.ev) || {}; }
  function T(k, sub, o) { var x = U()[k]; if (x && typeof x === 'object' && !Array.isArray(x)) x = x[sub]; else o = sub; return typeof x === 'string' ? fill(x, o) : ''; }   // T('back')｜T('sell','buy',{n})
  function A(k, sub, i) { var L = (U()[k] || {})[sub]; return Array.isArray(L) && L.length ? L[((i | 0) % L.length + L.length) % L.length] : ''; }
  function card(id) { return (C().cards || {})[id] || null; }
  function sfx(n, o) { if (H.sfx) H.sfx(n, o); }
  function rm() { return !!(H.rm && H.rm()); }
  function ms(n) { return n / ((H.speed && H.speed()) || 1); }
  function ax(a) { return '<b class="ax" style="--bc:var(--' + esc(a) + ')">' + esc(ZH[a] || '') + '</b>'; }
  function binZh(b) { var x = (C().bins || {})[b]; return (x && x.zh) || ''; }
  function get(i) { var L = E().evOf(R(), C()); for (var j = 0; j < L.length; j++) if (L[j].i === i) return L[j]; return null; }

  // ---- 誰在說話 ----
  var PASS = 4;
  function who(e) { return (e.who | 0) % PASS; }
  function look(e) { var P = ((C().crowd || {}).passers) || []; return P[who(e) % (P.length || 1)] || 'e0'; }   // 站在店裡的那個人（ui.js 也用這一個）
  function says(pic, t, cls) { return '<div class="e16-s' + (cls ? ' ' + cls : '') + '">' + (pic ? '<span class="pc">' + pic + '</span>' : '') + '<p' + (pic ? ' class="q"' : '') + '>' + t + '</p></div>'; }
  function face(spr) { return H.head ? H.head(spr, 40) : ''; }
  function btn(act, label, o) { o = o || {}; return '<button type="button" class="lb-btn big key' + (o.pri ? ' pri' : '') + (o.cls ? ' ' + o.cls : '') + '" data-ev="' + act + '"' + (o.off ? ' disabled' : '') + '>' + esc(label) + '</button>'; }
  function foot(a) { return '<div class="e16-f">' + a.join('') + '</div>'; }
  function cover(id, o) { return H.cover ? H.cover(card(id), o || {}) : ''; }
  function tagTx(id) { var t = H.tagName ? H.tagName(card(id)) : ''; return t ? '・' + t : ''; }   // 帶的籤（讀屏字；封面左下角那一行是 aria-hidden）
  // 一張唱片：封面＋名字＋三個數字＋片況
  function rec(id, o) {
    var c = card(id); if (!c) return '';
    return '<div class="e16-r" data-cid="' + esc(id) + '">' + cover(id) + '<div class="x"><b>' + esc(c.album) + '</b><small>' + esc(c.artist) + '</small>' + (H.stars ? H.stars(c) : '') +
      '<div class="mt">' + (o.cnd && H.cond ? H.cond(o.cnd) : '') + (o.full ? '<span>' + esc(T('price', { n: mt(o.full) })) + '</span>' : '') + '</div></div></div>';
  }
  function prize(g, k) { return '<span class="wn">' + esc(T(k || 'if')) + chip(g) + '</span>'; }   // 「猜中 +$600」
  function pick(id, o) {   // 可以點的一張
    var c = card(id); if (!c) return ''; o = o || {};
    return '<button type="button" class="e16-p' + (o.on ? ' on' : '') + (o.cls ? ' ' + o.cls : '') + '" data-pick="' + esc(id) + '"' + (o.sel != null ? ' aria-pressed="' + !!o.on + '"' : '') + (o.off ? ' disabled' : '') + ' aria-label="' + esc(c.album + '，' + c.artist + tagTx(id)) + '">' + cover(id) +
      (o.name === false ? '' : '<b>' + esc(c.album) + '</b>' + (o.artist ? '<small>' + esc(c.artist) + '</small>' : '')) + (o.more || '') + '</button>';
  }

  // ---- 拿到什麼 ----
  function chip(g) {
    if (!g) return ''; var a = [];
    if (g.hp) a.push(['hp', T('hp', { n: g.hp })]);
    if (g.cash) a.push(['mo', T('cash', { n: mt(g.cash) })]);
    if (g.wash) a.push(['wa', T('wash')]);
    if (g.sign) a.push(['sg', T('slip', 'sign', { album: (card(g.sign) || {}).album || '' })]);
    return a.map(function (x) { return '<span class="e16-g ' + x[0] + '">' + esc(x[1]) + '</span>'; }).join('');
  }

  // ---- 手繪的小圖（一格一格的點陣，輸出 svg；跟店裡同一種畫法） ----
  function grid(w, h, fn) {
    var g = []; for (var j = 0; j < h; j++) g.push(new Array(w).fill(null));
    var P = { r: function (x, y, a, b, c) { for (var j = y; j < y + b; j++) for (var i = x; i < x + a; i++) if (j >= 0 && j < h && i >= 0 && i < w) g[j][i] = c; }, p: function (x, y, c) { P.r(x, y, 1, 1, c); },
      e: function (cx, cy, rx, ry, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { var a = (i + 0.5 - cx) / rx, b = (j + 0.5 - cy) / ry; if (a * a + b * b <= 1) g[j][i] = c; } } };
    fn(P); return g;
  }
  function runs(g) { var s = ''; g.forEach(function (row, y) { for (var x = 0; x < row.length;) { var c = row[x], x0 = x; while (x < row.length && row[x] === c) x++; if (c) s += '<rect x="' + x0 + '" y="' + y + '" width="' + (x - x0) + '" height="1" fill="' + c + '"/>'; } }); return s; }
  function svg(w, h, body, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" shape-rendering="crispEdges" aria-hidden="true">' + body + '</svg>'; }
  var ART = {};
  function art(k, w, h, fn) { return ART[k] || (ART[k] = runs(grid(w, h, fn))); }
  function phone() {
    return svg(26, 20, art('phone', 26, 20, function (P) {
      P.r(3, 1, 20, 4, '#111'); P.r(1, 2, 6, 6, '#111'); P.r(19, 2, 6, 6, '#111'); P.r(4, 1, 18, 1, '#55555e'); P.r(2, 3, 1, 3, '#3d3d44'); P.r(20, 3, 1, 3, '#3d3d44');
      P.r(6, 6, 14, 4, '#1d1d22'); P.r(3, 9, 20, 10, '#1d1d22'); P.r(4, 8, 18, 1, '#1d1d22'); P.r(3, 9, 20, 1, '#44444c'); P.r(3, 18, 20, 1, '#0b0b0d');
      P.e(13, 13, 5, 5, '#efe8d6'); P.e(13, 13, 2, 2, '#1d1d22'); [[13, 9], [16, 11], [16, 14], [13, 16], [9, 14], [9, 11]].forEach(function (q) { P.p(q[0], q[1], '#1d1d22'); });
    }), 'px-phone');
  }
  // 睡在唱片上的貓：身體一張、尾巴三個樣子（放下＝可以摸、左甩、右甩）、眼睛閉著／張開
  function cat(open) {
    var body = art('cat' + (open ? 1 : 0), 64, 40, function (P) {
      var o = '#e08a2c', d = '#b4631a', l = '#f7c98a', k = '#111';
      P.e(32, 29, 31, 10, k); P.e(32, 28, 30, 9, '#1c1c1f'); P.e(32, 28, 24, 7, '#2a2a2e'); P.e(32, 28, 23, 6.6, '#1c1c1f'); P.e(32, 28, 17, 5, '#2a2a2e'); P.e(32, 28, 16, 4.6, '#1c1c1f');
      P.e(35, 21, 20, 12, k); P.e(35, 21, 19, 11, o); P.e(37, 26, 15, 5.4, l);
      [[29, 11], [36, 10], [43, 12]].forEach(function (q) { P.r(q[0], q[1], 3, 6, d); P.r(q[0] + 1, q[1] + 6, 2, 2, d); });
      P.r(8, 6, 4, 6, k); P.r(20, 6, 4, 6, k); P.r(9, 8, 3, 4, o); P.r(20, 8, 3, 4, o); P.p(10, 9, '#f2a7a0'); P.p(21, 9, '#f2a7a0');
      P.e(16, 18, 11, 9.6, k); P.e(16, 18, 10, 8.6, o); P.e(16, 22, 7, 4, l); P.r(14, 10, 1, 3, d); P.r(16, 10, 1, 4, d); P.r(18, 10, 1, 3, d);
      if (open) { P.r(10, 16, 4, 4, '#fff'); P.r(19, 16, 4, 4, '#fff'); P.r(12, 16, 2, 4, k); P.r(20, 16, 2, 4, k); } else { P.r(10, 18, 4, 1, k); P.r(19, 18, 4, 1, k); P.p(9, 17, k); P.p(14, 17, k); P.p(18, 17, k); P.p(23, 17, k); }
      P.r(15, 20, 3, 1, '#d8675f'); P.p(16, 21, k); P.p(15, 22, k); P.p(17, 22, k);
      P.e(24, 29, 5, 2.6, k); P.e(24, 29, 4.2, 1.8, l);
    });
    var tail = function (k, q) { return '<g class="tl ' + k + '">' + art('tail-' + k, 64, 40, function (P) { q.forEach(function (a) { P.r(a[0] - 1, a[1] - 1, 6, 6, '#111'); }); q.forEach(function (a, i) { P.r(a[0], a[1], 4, 4, i > q.length - 3 ? '#b4631a' : '#e08a2c'); }); }) + '</g>'; };
    return svg(64, 40, tail('lo', [[50, 24], [52, 27], [51, 30], [47, 32], [43, 33], [39, 33], [35, 33]]) + '<g class="bd">' + body + '</g>' +
      tail('a', [[51, 22], [54, 19], [56, 15], [55, 11], [52, 8]]) + tail('b', [[51, 22], [55, 20], [58, 17], [60, 13], [59, 9]]), 'px-cat');
  }
  function bill() { return art('bill', 40, 40, function (P) { sleeve(P); [[9, 22, -1], [14, 25, 1]].forEach(function (q) { P.r(q[0], q[1], 22, 11, '#111'); P.r(q[0] + 1, q[1] + 1, 20, 9, '#7fa8d6'); P.r(q[0] + 1, q[1] + 1, 20, 1, '#b7d0ec'); P.r(q[0] + 3, q[1] + 3, 7, 5, '#4f7db0'); P.r(q[0] + 13, q[1] + 3, 5, 1, '#33577f'); P.r(q[0] + 13, q[1] + 6, 6, 1, '#33577f'); }); }); }
  function sleeve(P) { P.r(7, 2, 27, 27, '#111'); P.r(8, 3, 25, 25, '#d9c9a4'); P.r(8, 3, 25, 1, '#efe3c6'); P.r(10, 5, 21, 21, '#c9b78c'); P.e(20.5, 15.5, 8, 8, '#1c1c1f'); P.e(20.5, 15.5, 3, 3, '#c25700'); P.p(20, 15, '#fff'); P.r(7, 28, 27, 1, '#3a2414'); }
  function sign() { return art('sign', 40, 40, function (P) { sleeve(P); P.r(8, 20, 25, 17, '#111'); P.r(9, 21, 23, 15, '#fffdf4'); P.r(11, 23, 8, 8, '#cfd8dc'); P.e(15, 26, 2.4, 2.4, '#8a6a4a'); P.r(12, 29, 6, 2, '#33577f'); [[21, 30], [22, 28], [23, 26], [24, 28], [24, 30], [25, 31], [26, 29], [27, 27], [28, 29], [29, 30], [30, 29]].forEach(function (q) { P.r(q[0], q[1], 1, 2, '#1c2f6b'); }); P.r(21, 33, 9, 1, '#1c2f6b'); }); }
  function note() { return art('note', 40, 40, function (P) { sleeve(P); P.r(9, 19, 23, 18, '#111'); P.r(10, 20, 21, 16, '#fff3b0'); P.r(10, 20, 21, 1, '#fffbe0'); [[12, 23, 13], [12, 26, 16], [12, 29, 9]].forEach(function (q) { P.r(q[0], q[1], q[2], 1, '#3a2414'); }); P.e(27, 31, 3, 3, '#c25700'); P.p(26, 31, '#fff'); P.p(28, 31, '#fff'); }); }

  // ================================================================ 每一件
  var BODY = {
    sell: function (e) {
      var i = Math.floor((e.who | 0) / PASS), t = S.say || ((((U().sell || {}).say || [])[who(e)]) || [''])[i % 2];
      return says(face(look(e)), esc(t)) + rec(e.id, { cnd: e.cnd, full: e.full }) + '<div class="e16-m"><b class="big">$' + mt(e.p) + '</b><span>' + esc(A('sell', 'face', e.face)) + '</span></div>' +
        foot([btn('no', T('sell', 'no')), btn('cut', T('sell', 'cut')), btn('buy', e.can ? T('sell', 'buy', { n: mt(e.p) }) : T('poor'), { pri: true, off: !e.can || e.own })]);
    },
    call: function (e) {
      var u = U().call || {}, t = e.a ? esc(u.a || '').replace('{x}', ax(e.a)) : esc(fill(u.b, { x: binZh(e.b) }));
      if (S.sel && e.ids.indexOf(S.sel) < 0) S.sel = null;
      return says(phone(), t) + '<h4>' + esc(T('call', 'pick')) + '</h4><div class="e16-row sc">' + e.ids.map(function (id) { return pick(id, { sel: 1, on: S.sel === id, more: '<i class="pr">$' + mt(e.earn[id]) + '</i>' }); }).join('') + '</div>' +
        foot([btn('no', T('call', 'no')), btn('pick', S.sel ? T('call', 'go', { n: mt(e.earn[S.sel]) }) : T('call', 'pick'), { pri: true, off: !S.sel })]);
    },
    swap: function (e) {
      if (S.sel && e.m.indexOf(S.sel) < 0) S.sel = null;
      return says(face(look(e)), esc(A('swap', 'say', who(e)))) + rec(e.id, { cnd: e.cnd }) + '<h4>' + esc(T('swap', 'mine')) + '</h4><div class="e16-row n3">' +
        e.m.map(function (id) { return pick(id, { sel: 1, on: S.sel === id, more: H.stars ? H.stars(card(id)) : '' }); }).join('') + '</div>' + foot([btn('no', T('swap', 'no')), btn('pick', S.sel ? T('swap', 'go') : T('swap', 'pick'), { pri: true, off: !S.sel })]);
    },
    skip: function (e) {
      var z = zone(e);
      return says(face('owner'), esc(S.say || T('skip', 'say'))) + '<div class="e16-gr"><i class="zn" style="left:' + z[0] + '%;width:' + z[1] + '%"></i><i class="nd"></i></div><div class="e16-lf">' + esc(T('skip', 'left', { n: e.left })) + prize(e.win, 'ifSkip') + '</div>' +
        foot([btn('hit', T('skip', 'go'), { pri: true, cls: 'wide' })]);
    },
    corner: function (e) {
      var q = [6, 50, 94], c = card(e.show), z = e.z | 0;
      return says('', esc(T('corner', 'say'))) + '<div class="e16-cn"><span class="cr"><i style="background-position:' + q[z % 3] + '% ' + q[Math.floor(z / 3) % 3] + '%;background-image:url(&quot;' + esc((c && (c.localCover || c.coverUrl)) || '') + '&quot;)"></i></span>' + prize(e.win) + '</div>' +
        '<div class="e16-row n3">' + e.o.map(function (id) { return pick(id); }).join('') + '</div>';
    },
    odd: function (e) { return says('', esc(T('odd', 'say'))) + '<div class="e16-row n4">' + e.o.map(function (id) { return pick(id, { artist: true }); }).join('') + '</div><div class="e16-lf">' + prize(e.win) + '</div>'; },
    slip: function (e) {
      var g = e.v === 1 ? sign() : e.v === 2 ? note() : bill();
      return says('', esc(A('slip', 'say', e.v))) + '<div class="e16-sl">' + svg(40, 40, g, 'px-sl') + '</div><div class="e16-two">' + [['give', e.give], ['keep', e.keep]].map(function (x) { return '<button type="button" class="e16-c" data-ev="' + x[0] + '"><b>' + esc(T('slip', x[0])) + '</b>' + chip(x[1]) + '</button>'; }).join('') + '</div>';
    },
    cat: function (e) {
      return says('', esc(S.say || T('cat', 'say'))) + '<button type="button" class="e16-cat mv" data-ev="pet" aria-label="' + esc(T('cat', 'go')) + '">' + cat(false) + '</button><div class="e16-lf"><span class="dots">' + [0, 1, 2].slice(0, e.max).map(function (i) { return '<i class="' + (i < e.n ? 'on' : '') + '"></i>'; }).join('') + '</span>' + prize(e.win, 'ifCat') + '</div>' +
        foot([btn('pet', T('cat', 'go'), { pri: true, cls: 'wide' })]);
    },
    song: function (e) {
      return says('', esc(T('song', 'say'))) + '<div class="e16-eq' + (S.on ? ' on' : '') + '" aria-hidden="true">' + new Array(13).join('<i></i>') + '</div><div class="e16-lf"><button type="button" class="e16-ag" data-ev="again">▶ ' + esc(T('song', 'again')) + '</button>' + prize(e.win) + '</div><div class="e16-row n3">' + e.o.map(function (id) { return pick(id); }).join('') + '</div>';
    },
    quiz: function (e) {
      var M = W.DipLabStalls && W.DipLabStalls.mood ? W.DipLabStalls.mood() : null;
      if (e.id) {
        var p = M && M.bank && E().evPass ? E().evPass(R(), C(), M.bank, e.id, e.mood).replace(/——/g, '，') : '', m = M && M.quiz && M.quiz.moods && M.quiz.moods[e.mood] ? M.quiz.moods[e.mood].name : '';
        return (m ? says(face('owner'), esc(T('quiz', 'hear', { m: m }))) : '') + rec(e.id, { cnd: e.cnd, full: e.full }) + (p ? '<p class="e16-ps">' + esc(p) + '</p>' : '') +
          foot([btn('no', T('quiz', 'no')), btn('buy', e.can ? T('quiz', 'buy', { n: mt(e.p) }) : T('poor'), { pri: true, off: !e.can || e.own })]);
      }
      var q = M && M.quiz ? E().evAsk(R(), M.quiz) : null; S.q = q;
      if (!q || !M.bank) return says(face('owner'), esc(T('quiz', 'load')));
      return says(face('owner'), esc(q.q), 'ask') + '<div class="e16-op">' + q.o.map(function (o, i) { return '<button type="button" class="lb-btn key" data-op="' + i + '">' + (W.DipLabStalls._soft ? W.DipLabStalls._soft(o) : esc(o)) + '</button>'; }).join('') + '</div>';
    }
  };
  // 亮的那一段：每一次換地方、失手一次就寬一點
  function zone(e) { var w = [17, 23, 30][Math.min(2, e.n | 0)], r = R() || {}, at = [58, 24, 70, 38, 12][((r.pos | 0) * 3 + (e.n | 0) * 2 + (r.runNo | 0)) % 5]; return [Math.min(at, 98 - w), w]; }

  // ================================================================ 做完了：一句結果＋拿到什麼＋「回店裡」
  function done(e) {
    var k = e.k, res = e.res, g = e.got || {}, t = '', sub = '', pic = '', good = !!e.got && res !== 'no', ans = card(e.ans), al = { album: (ans || {}).album || '', n: '' };
    if (res === 'no') { t = T(k, 'noSub'); }
    else if (k === 'sell') { if (res === 'left') { t = '「' + T('sell', 'left') + '」'; sub = T('sell', 'leftSub'); } else { t = T('sell', 'got'); pic = cover(g.id); sub = T('bag'); } }
    else if (k === 'call') { t = T('call', 'got'); sub = T('call', 'gotSub'); pic = cover(g.id); }
    else if (k === 'swap') { t = T('swap', 'got'); sub = T('bag'); pic = cover(g.id); }
    else if (k === 'quiz') { t = T('quiz', 'got'); sub = T('bag'); pic = cover(g.id); }
    else if (k === 'slip') { t = T('slip', res === 'give' ? 'gave' : 'kept'); sub = T('slip', res === 'give' ? 'gaveSub' : 'keptSub'); if (g.sign) pic = cover(g.sign); }
    else if (k === 'odd') { t = T('odd', good ? 'got' : 'bad'); sub = T('odd', good ? 'gotSub' : 'badSub', { album: al.album, x: oddBin(e.ans) }); pic = cover(e.ans); }
    else if (k === 'corner' || k === 'song') { t = T(k, good ? 'got' : 'bad'); sub = T(k, good ? 'gotSub' : 'badSub', al); pic = cover(e.ans); }
    else { t = T(k, good ? 'got' : 'bad'); sub = T(k, good ? 'gotSub' : 'badSub'); if (k === 'cat') pic = '<span class="ct">' + cat(!good) + '</span>'; }
    if (k === 'cat' && !good && e.n > 0) sub = T('cat', 'badSub');
    var full = !!(g.cash && (k === 'odd' || k === 'cat' || (k === 'slip' && res === 'give')));
    return '<div class="e16-d' + (good ? ' ok' : '') + '">' + (pic ? '<div class="pi">' + pic + '</div>' : '') + '<b class="t">' + esc(t) + '</b>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + (good && k !== 'sell' && k !== 'swap' && k !== 'quiz' ? '<div class="gs">' + chip(g) + '</div>' + (full ? '<small>' + esc(T('full')) + '</small>' : '') : '') + '</div>' +
      foot([btn('back', T('back'), { pri: true, cls: 'wide' })]);
  }
  function oddBin(id) { var c = card(id), G = c && c.genres || [], g = c && c.region === 'tw' ? 'tw' : G[0] === 'electronic' ? 'elec' : G[0]; return binZh((C().bins || {})[c && c.bin] && (c.bin !== 'new' && c.bin !== 'feature' && c.bin !== 'picks') ? c.bin : g) || binZh(g); }

  // ================================================================ 面板
  function title(e) { return e.k === 'odd' ? T('odd', 't', { x: binZh(e.b) }) : T(e.k, 't'); }
  function html(e) { return '<div class="hd"><h3>' + esc(title(e)) + '</h3>' + (e.st === 2 ? '' : '<button type="button" class="x" data-a="close" aria-label="關閉">✕</button>') + '</div><div class="e16 k-' + e.k + (e.st === 2 ? ' end' : '') + '">' + (e.st === 2 ? done(e) : BODY[e.k](e)) + '</div>'; }
  function stop() { if (!S) return; clearTimeout(S.t1); cancelAnimationFrame(S.raf); S.raf = 0; }
  function draw() {
    if (!S || !S.el.isConnected) return; stop();
    var e = S.e = get(S.i); if (!e) { H.close && H.close(); return; }
    S.el.innerHTML = html(e); S.el.scrollTop = 0; S.busy = S.lock = false;
    if (e.st !== 2) { if (e.k === 'skip') needle(e); else if (e.k === 'cat') tail(e); }
    if (H.drawn) H.drawn(S.el, e);
  }
  // 結果算好了、正在演＝先不能關（✕ 收起來，點店裡也不收；ui.js evAway 問 busy），不然看不到結果
  function hold() { S.busy = S.lock = true; var x = S.el.querySelector('.hd .x'); if (x) { x.removeAttribute('data-a'); x.style.visibility = 'hidden'; } }
  function act(a, x) {
    if (!S || S.busy) return null; var r = H.choose(Object.assign({ type: 'ev', i: S.i, act: a }, x || {}));
    if (!r || !r.ok) { console.warn('[events]', a, r && r.error); if (S) draw(); return null; }
    return r;
  }
  function finish(ok) { sfx(ok ? 'win' : 'skip'); if (S.e && S.e.k === 'song' && H.music) H.music.stop(); draw(); }

  // 跳針：針左右來回走，按下去那一刻在亮的那一段＝接回去
  function needle(e) {
    var n = S.el.querySelector('.nd'), z = zone(e), t0 = performance.now(), T1 = rm() ? 2600 : [1500, 1700, 2000][Math.min(2, e.n | 0)]; S.nx = 0; S.z = z;
    var step = function (t) { if (!S || !n.isConnected) return; var q = ((t - t0) / T1) % 2; S.nx = (q < 1 ? q : 2 - q) * 100; n.style.left = S.nx + '%'; S.raf = requestAnimationFrame(step); };
    S.raf = requestAnimationFrame(step);
  }
  function hit() {
    if (!S || S.busy || !S.z) return; var x = S.nx, z = S.z, ok = x >= z[0] - 1.5 && x <= z[0] + z[1] + 1.5; cancelAnimationFrame(S.raf); S.raf = 0;
    var g = S.el.querySelector('.e16-gr'); if (g) g.classList.add(ok ? 'ok' : 'no'); sfx(ok ? 'readHit' : 'skip');
    var r = act(ok ? 'hit' : 'miss'); if (!r) return; S.say = ok ? '' : T('skip', 'miss'); hold();
    S.t1 = setTimeout(function () { if (!S) return; S.busy = false; if (get(S.i).st === 2) finish(ok); else draw(); }, ms(ok ? 520 : 480));
  }
  // 貓：尾巴甩一陣子、放下來一下子；放下來的時候摸才算
  function tail(e) {
    var b = S.el.querySelector('.e16-cat'), n = 0, r = R() || {}; S.still = false;
    var next = function () {
      if (!S || !b.isConnected) return; S.still = !S.still; b.classList.toggle('mv', !S.still);
      S.t1 = setTimeout(next, ms(S.still ? [1500, 1200, 1000][Math.min(2, e.n | 0)] : 900 + ((r.pos * 7 + n++ * 5 + e.n * 3) % 5) * 260));
    };
    S.t1 = setTimeout(next, ms(1300));
  }
  function pet() {
    if (!S || S.busy) return; var ok = S.still, n0 = S.e.n | 0; clearTimeout(S.t1); var b = S.el.querySelector('.e16-cat');
    var r = act(ok ? 'pet' : 'scare'); if (!r) return; hold();
    if (b) { b.classList.remove('mv'); b.classList.add(ok ? 'nice' : 'bad'); } sfx(ok ? 'pop' : 'hurt', ok ? { q: 1 + n0 * 0.15 } : undefined);
    if (ok) S.say = A('cat', 'pet', n0);
    S.t1 = setTimeout(function () { if (!S) return; S.busy = false; if (get(S.i).st === 2) finish(ok); else draw(); }, ms(ok ? 620 : 520));
  }
  // 收音機：放那一張的試聽；放不出來（沒開聲音、抓不到）＝換成看封面猜
  function play() {
    var e = S && S.e; if (!e || e.k !== 'song' || e.st === 2) return; var tok = S, c = card(e.play), alt = function () { if (S !== tok || !S.e || S.e.k !== 'song' || S.e.st === 2) return; if (act('alt')) draw(); };
    if (!H.sound || !H.sound() || !H.music) return alt();
    S.on = true; var p; try { p = H.music.play(c); } catch (_) { return alt(); }
    Promise.resolve(p).then(function (ok) { if (ok === false) alt(); }, alt);
    var q = S.el.querySelector('.e16-eq'); if (q) q.classList.add('on');
  }
  function choose(id) {
    var e = S.e, r;
    if (e.k === 'call' || e.k === 'swap') { if (S.sel === id && Date.now() - (S.selAt || 0) < 400) return; S.selAt = Date.now(); S.sel = S.sel === id ? null : id; sfx('select'); draw(); return; }
    r = act('pick', { cardId: id }); if (!r) return; var ok = !!get(S.i).got, b = S.el.querySelector('[data-pick="' + (W.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); hold();
    if (b) b.classList.add(ok ? 'yes' : 'bad'); sfx(ok ? 'readHit' : 'skip'); S.t1 = setTimeout(function () { if (S) { S.busy = false; finish(ok); } }, ms(560));
  }
  function answer(i) {
    var M = W.DipLabStalls.mood(), q = S.q; if (!q) return; var x = E().evMood(R(), C(), M.quiz, M.bank, { q: q.id, o: i });
    if (!x) { if (act('no')) draw(); return; }
    if (act('ans', { cardId: x.id, mood: x.mood, q: q.id })) { sfx('chime'); draw(); }
  }
  function onClick(ev) {
    var b = ev.target.closest && ev.target.closest('[data-ev],[data-pick],[data-op],.e16-r'); if (!b || !S || S.busy || b.disabled) return;
    if (b.classList.contains('e16-r')) { if (H.info) H.info(b.getAttribute('data-cid')); return; }
    if (b.hasAttribute('data-op')) return answer(+b.getAttribute('data-op'));
    if (b.hasAttribute('data-pick')) return choose(b.getAttribute('data-pick'));
    var a = b.getAttribute('data-ev'), e = S.e;
    if (a === 'back') return H.close && H.close();
    if (a === 'again') return play();
    if (a === 'hit') { if (S.dn && performance.now() - S.dn < 700) { S.dn = 0; return; } return hit(); }
    if (a === 'pet') return pet();
    if (a === 'cut') { if (!act('cut')) return; var n = get(S.i); if (n.st === 2) return finish(false); sfx('coin'); S.say = fill(A('sell', 'ok', n.n - 1), { n: mt(n.p) }); draw(); return; }
    if (a === 'pick') { if (act('pick', { cardId: S.sel })) finish(true); return; }
    if (a === 'no') { if (act('no')) { sfx('tick'); draw(); } return; }
    if (act(a)) finish(true);
  }

  W.DipLabEv = {
    config: function (o) { for (var k in o || {}) H[k] = o[k]; }, look: look, title: title,
    kit: { esc: esc, mt: mt, fill: fill, ax: ax, says: says, btn: btn, foot: foot, cover: cover, rec: rec, pick: pick, tagTx: tagTx },   // events17.js 共用的幾塊
    // el＝ui.js 開好的那張浮動面板（空的）；i＝第幾件
    open: function (el, i) {
      S = { el: el, i: i, sel: null, say: '', q: null, on: false, busy: false }; draw(); if (!S) return;
      el.addEventListener('click', onClick);
      el.addEventListener('pointerdown', function (ev) { if (S && ev.target.closest && ev.target.closest('[data-ev=hit]') && !S.busy && !el.classList.contains('arming')) { S.dn = performance.now(); hit(); } });   // 按下去那一刻就算（等手放開會慢半拍）
      if (S.e && S.e.k === 'song') play();
      if (S.e && S.e.k === 'quiz' && W.DipLabStalls && W.DipLabStalls.moodLoad) { var tok = S; W.DipLabStalls.moodLoad().then(function () { if (S === tok && !S.busy) draw(); }); }
    },
    close: function () { if (!S) return; stop(); if (S.e && S.e.k === 'song' && H.music) H.music.stop(); S = null; },
    busy: function () { return !!(S && S.lock); },
    state: function () { return S && S.e ? { i: S.i, k: S.e.k, st: S.e.st, still: !!S.still, nx: S.nx, z: S.z || null, sel: S.sel, busy: S.busy } : null; }
  };
})();

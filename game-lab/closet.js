/* closet.js — DipLabCloset：捏人畫面（charedit.js）的第 9 頁「衣櫃」。店主 2026-12-27：「捏人物我要 4、5、6、7、9、11／但不是全部都在捏人的時候」
 *   開頭玻璃倒影那次沒有這一頁；店裡的穿衣鏡、標題的「捏角色」才有。
 *   ① 打贏誰拿到的（第 11 項）：第一次打贏那一位，他身上的一件就掉下來，之後一直留著；還沒拿到的只看得到黑影
 *   ② 自己畫 T 恤（第 6 項）：24×15 格，手指畫；範本四種、擦、清空；最多留 6 件
 *   ③ 封面穿在身上（第 7 項）：背包裡的唱片，把封面縮成 13×13 格 16 色印在胸前
 * 圖存在 spec.art（格式見 chars.js artOK）；畫過的存 save.closet.arts。只掛 window.DipLabCloset；樣式在 charedit.css（.ce-m*）。
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DipLabCloset = api;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this), function (W) {
  'use strict';
  var AW = 24, AH = 15, CW = 13, KEEP = 6;
  var INK = ['k', 'w', 'r', 'o', 'y', 'n', 'c', 'b', 'p', 'm', 'u', 'e'];   // 畫筆的顏色（原版調色盤的字母）
  var EMPTY = new Array(AW * AH + 1).join('.');
  // 範本（畫在正中間；字母＝顏色）
  var TPL = [
    { id: 'smile', label: '笑臉', c: 'y', rows: ['...yyyyy...', '..yyyyyyy..', '.yyyyyyyyy.', 'yyykyyykyyy', 'yyykyyykyyy', 'yyyyyyyyyyy', 'ykyyyyyyyky', 'yykyyyyykyy', '.yykkkkkyy.', '..yyyyyyy..', '...yyyyy...'] },
    { id: 'disc', label: '唱片', c: 'k', rows: ['...kkkkk...', '..kkkkkkk..', '.kkwkkkkkk.', 'kkwkrrrkkkk', 'kkkrrrrrkkk', 'kkkrrwrrkkk', 'kkkrrrrrkkk', 'kkkkrrrkwkk', '.kkkkkkwkk.', '..kkkkkkk..', '...kkkkk...'] },
    { id: 'bolt', label: '閃電', c: 'y', rows: ['......yyy', '.....yyy.', '....yyy..', '...yyy...', '..yyyyyy.', '.....yyy.', '....yyy..', '...yyy...', '..yyy....', '.yy......', 'y........'] },
    { id: 'heart', label: '愛心', c: 'r', rows: ['.rrr...rrr.', 'rrrrr.rrrrr', 'rwrrrrrrrrr', 'rrrrrrrrrrr', 'rrrrrrrrrrr', '.rrrrrrrrr.', '..rrrrrrr..', '...rrrrr...', '....rrr....', '.....r.....'] }
  ];
  function stamp(rows) {
    var a = EMPTY.split(''), x0 = Math.round((AW - rows[0].length) / 2), y0 = Math.round((AH - rows.length) / 2);
    rows.forEach(function (r, j) { for (var i = 0; i < r.length; i++) if (r.charAt(i) !== '.') a[(y0 + j) * AW + x0 + i] = r.charAt(i); });
    return a.join('');
  }
  function hex2(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }
  // 一塊 RGBA（13×13 或更大的整數倍都先縮好）→ 16 色＋每格編號。中位切割：每次切顏色跨最寬的那一盒
  function quant(px) {
    var pts = [], i; for (i = 0; i < CW * CW; i++) pts.push([px[i * 4], px[i * 4 + 1], px[i * 4 + 2], i]);
    var boxes = [pts];
    function span(b) { var best = [0, 0]; for (var k = 0; k < 3; k++) { var lo = 255, hi = 0; b.forEach(function (p) { if (p[k] < lo) lo = p[k]; if (p[k] > hi) hi = p[k]; }); if (hi - lo > best[1]) best = [k, hi - lo]; } return best; }
    while (boxes.length < 16) {
      var bi = -1, bs = [0, 0]; boxes.forEach(function (b, n) { if (b.length < 2) return; var s = span(b); if (s[1] > bs[1]) { bs = s; bi = n; } });
      if (bi < 0 || !bs[1]) break;
      var b = boxes[bi].slice().sort(function (p, q) { return p[bs[0]] - q[bs[0]] || p[3] - q[3]; }), m = b.length >> 1;
      boxes.splice(bi, 1, b.slice(0, m), b.slice(m));
    }
    var pal = '', idx = [];
    for (i = 0; i < 16; i++) {
      var bx = boxes[i], c = [0, 0, 0]; if (bx) { bx.forEach(function (p) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; idx[p[3]] = i; }); c = c.map(function (v) { return v / bx.length; }); }
      pal += hex2(c[0]) + hex2(c[1]) + hex2(c[2]);
    }
    return pal + ':' + idx.map(function (v) { return v.toString(16); }).join('');
  }
  function coverArt(id, px) { return 'c:' + encodeURIComponent(id) + ':' + quant(px); }
  function artId(art) { var m = /^c:([^:]+):/.exec(art || ''); if (!m) return null; try { return decodeURIComponent(m[1]); } catch (e) { return null; } }   // 身上印的是哪一張（客人認得）
  // 讀封面（別的網站的圖要對方准許才讀得到像素；讀不到就叫玩家換一張）
  function readCover(src, done) {
    var im = new Image(), over = false, fin = function (px) { if (over) return; over = true; clearTimeout(tm); done(px); }, tm = setTimeout(function () { fin(null); }, 9000);
    im.crossOrigin = 'anonymous';
    im.onerror = function () { fin(null); };
    im.onload = function () {
      try {
        // 分兩段縮小：一次縮到 13 格會抽到零星的點
        var s = Math.min(im.naturalWidth, im.naturalHeight), a = document.createElement('canvas'); a.width = a.height = CW * 8;
        var g = a.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, CW * 8, CW * 8);
        var d = g.getImageData(0, 0, CW * 8, CW * 8).data, out = [];
        for (var y = 0; y < CW; y++) for (var x = 0; x < CW; x++) { var r = 0, gg = 0, b = 0; for (var j = 0; j < 8; j++) for (var i = 0; i < 8; i++) { var k = ((y * 8 + j) * CW * 8 + x * 8 + i) * 4; r += d[k]; gg += d[k + 1]; b += d[k + 2]; } out.push(r / 64, gg / 64, b / 64, 255); }
        fin(out);
      } catch (e) { fin(null); }
    };
    im.src = src;
  }

  // ===================================================================== 衣櫃那一頁
  function fill(body, A) {
    var EL = A.EL, CH = A.CH, esc = A.esc, C = A.closet, s = A.spec(), got = C.got || {}, arts = C.arts || (C.arts = []);
    function sec(t, note) { var x = EL('section', 'ce-sec'); x.appendChild(EL('div', 'ce-hd', '<b>' + esc(t) + '</b><span>' + esc(note || '') + '</span>')); body.appendChild(x); return x; }
    // ① 自己畫的
    var S1 = sec('自己畫 T 恤', s.art && s.art.charAt(0) === 'p' ? '穿著' : ''), g1 = EL('div', 'ce-grid ce-m3'); S1.appendChild(g1);
    var add = EL('button', 'ce-opt ce-new', '<i aria-hidden="true">＋</i><b>' + (arts.length ? '畫一件新的' : '畫一件') + '</b>'); add.type = 'button'; add.setAttribute('aria-label', '畫一件 T 恤'); add.onclick = function () { A.snd('tick'); draw(A, -1); }; g1.appendChild(add);
    arts.forEach(function (art, i) {
      var on = s.art === art, w = EL('div', 'ce-mw'), b = EL('button', 'ce-opt' + (on ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-label', '自己畫的第 ' + (i + 1) + ' 件' + (on ? '（穿著，再點一次脫掉）' : '')); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.appendChild(A.thumb(wear(A, art), 'torso', 64)); b.onclick = function () { A.snd('select'); A.set('art', on ? '' : art); A.refill(); };
      var e = EL('button', 'ce-ed', '改'); e.type = 'button'; e.setAttribute('aria-label', '改第 ' + (i + 1) + ' 件'); e.onclick = function () { A.snd('tick'); draw(A, i); };
      w.appendChild(b); w.appendChild(e); g1.appendChild(w);
    });
    // ② 封面
    if (C.covers) {
      var wid = artId(s.art), S2 = sec('把封面印在衣服上', wid ? '穿著' : '背包裡的唱片'), g2 = EL('div', 'ce-covers'); S2.appendChild(g2);
      if (!C.covers.length) S2.appendChild(EL('p', 'ce-p', '背包裡有唱片才印得出來。'));
      C.covers.forEach(function (c) {
        var on = wid === c.id, b = EL('button', 'ce-cover' + (on ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-label', '印《' + c.t + '》' + (on ? '（穿著，再點一次脫掉）' : '')); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.dataset.id = c.id;
        if (c.src) { var im = new Image(); im.crossOrigin = 'anonymous'; im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.remove(); }; im.src = c.src; b.appendChild(im); }
        b.appendChild(EL('span', '', esc(c.t)));
        b.onclick = function () {
          if (on) { A.snd('select'); A.set('art', ''); A.refill(); return; }
          if (b.classList.contains('wait')) return; b.classList.add('wait'); A.snd('tick');
          var no = function () { b.classList.remove('wait'); b.classList.add('bad'); var sp = b.querySelector('span'); sp.textContent = '讀不到，換一張'; };
          if (!c.src) return no();
          readCover(c.src, function (px) { if (!b.isConnected) return; if (!px) return no(); A.snd('stamp'); A.set('art', coverArt(c.id, px)); A.act(3); setTimeout(function () { A.act(0); }, 900); A.refill(); });
        };
        g2.appendChild(b);
      });
    }
    // ③ 打贏拿到的 ④ 扭蛋機轉到的（v162）：同一套畫法，沒拿到的是黑影
    gots('打贏拿到的', CH.LOCKS, function (id) { return C.who ? C.who(id) : id; }, '打贏');
    if (CH.CAPS && C.caps) gots('扭蛋機轉到的', CH.CAPS, function () { return '扭蛋機'; }, '');
    function gots(title, SRC, whoOf, pre) {
    var ids = Object.keys(SRC), n = ids.filter(function (id) { return got[id]; }).length;
    var S3 = sec(title, n + '／' + ids.length), g3 = EL('div', 'ce-grid ce-m3'); S3.appendChild(g3);
    ids.sort(function (a, b) { return (got[b] ? 1 : 0) - (got[a] ? 1 : 0); }).forEach(function (id) {
      var L = SRC[id], have = !!got[id], on = have && (s[L.slot] === L.id), who = whoOf(id);
      var b = EL('button', 'ce-opt ce-got' + (on ? ' on' : '') + (have ? '' : ' no')); b.type = 'button'; b.dataset.got = id; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', have ? L.label + (pre ? '（' + who + '的）' : '') : '還沒拿到：' + pre + who);
      var sp = Object.assign({}, s); delete sp.art; if (L.slot !== 'hat') sp.hat = 'none'; if (L.slot !== 'bag') sp.bag = 'none'; if (L.slot !== 'glasses') sp.glasses = 'none'; if (L.slot !== 'neck') sp.neck = 'none'; delete sp.hold; if (L.slot !== 'top') { sp.top = 'tee'; delete sp.pat; }
      sp[L.slot] = L.id; ({ hat: ['hatColor', 'hat2Color'], top: ['top2Color'], neck: ['neckColor'], bag: ['bagColor', 'bag2Color'], glasses: ['glassesColor'], ear: ['earColor'] }[L.slot] || []).forEach(function (k) { sp[k] = 'auto'; });
      var crop = L.slot === 'top' || L.slot === 'neck' || L.slot === 'bag' ? 'bag' : 'head', cv = A.thumb(CH.normalize(sp), crop, 64);
      if (!have) {   // 黑影：人是淡的，只有那一件是黑的（不然項鍊、相機都只看到一個黑人影）
        var no = Object.assign({}, sp); no[L.slot] = L.slot === 'top' ? 'tank' : 'none'; no = A.thumb(CH.normalize(no), crop, 64).getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
        var g = cv.getContext('2d'), im = g.getImageData(0, 0, cv.width, cv.height), D = im.data;
        for (var i = 0; i < D.length; i += 4) { var df = D[i] !== no[i] || D[i + 1] !== no[i + 1] || D[i + 2] !== no[i + 2] || D[i + 3] !== no[i + 3], v = df && D[i + 3] ? [27, 27, 27] : [205, 196, 178]; D[i] = v[0]; D[i + 1] = v[1]; D[i + 2] = v[2]; }
        g.putImageData(im, 0, 0);
      }
      b.appendChild(cv); b.appendChild(EL('b', '', have ? esc(L.label) : '？？？')); b.appendChild(EL('small', '', have ? esc(who) : pre + esc(who)));
      if (have) b.onclick = function () { A.snd('select'); A.set(L.slot, on ? (L.slot === 'top' ? 'tee' : 'none') : L.id); A.refill(); }; else b.disabled = true;
      g3.appendChild(b);
    });
    }
  }
  function wear(A, art) { var s = Object.assign({}, A.spec()); s.art = art; if (!A.CH.PRINT[s.top]) s.top = 'tee'; if (A.CH.MOTIF[s.pat]) delete s.pat; s.bag = 'none'; s.neck = 'none'; delete s.hold; return A.CH.normalize(s); }

  // ===================================================================== 畫 T 恤（蓋在分頁和選項上面，上面的人馬上穿給你看）
  function draw(A, idx) {
    var EL = A.EL, CH = A.CH, arts = A.closet.arts, orig = A.spec();
    var cells = (idx >= 0 && arts[idx] && arts[idx].slice(0, 2) === 'p:' ? arts[idx].slice(2) : EMPTY).split(''), pen = 'k', undo = [], done = false;
    if (idx < 0 && CH.PRINT[orig.top] && /^(k|navy|char|forest|wine|n)$/.test(orig.topColor)) pen = 'w';
    var P = EL('div', 'ce-draw'); P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', '畫 T 恤');
    var cv = EL('canvas', 'ce-pad'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '畫布 24×15 格，用手指畫');
    var tools = EL('div', 'ce-ink'), tpl = EL('div', 'ce-tpl'), foot = EL('div', 'ce-foot');
    P.appendChild(cv); P.appendChild(tools); P.appendChild(tpl); P.appendChild(foot);
    A.root.appendChild(P);
    var top = A.stage.getBoundingClientRect().bottom - A.root.getBoundingClientRect().top; P.style.top = top + 'px';
    var u = 10, dpr = Math.max(1, Math.min(3, W.devicePixelRatio || 1));
    function size() {
      var w = P.clientWidth - 20, h = P.clientHeight - tools.offsetHeight - tpl.offsetHeight - foot.offsetHeight - 16;
      u = Math.max(7, Math.floor(Math.min(w / AW, h / AH, 18))); cv.style.width = u * AW + 'px'; cv.style.height = u * AH + 'px'; cv.width = u * AW * dpr; cv.height = u * AH * dpr; paint();
    }
    function colorOf(c) { return CH._internal.LP[c] || '#000'; }
    function paint() {
      var g = cv.getContext('2d'), k = u * dpr, base = CH.PRINT[orig.top] || idx >= 0 ? CH.swatch(A.spec().topColor) : CH.swatch(orig.topColor);
      g.fillStyle = base || '#ddd'; g.fillRect(0, 0, cv.width, cv.height);
      for (var i = 0; i < cells.length; i++) if (cells[i] !== '.') { g.fillStyle = colorOf(cells[i]); g.fillRect(i % AW * k, Math.floor(i / AW) * k, k, k); }
      g.fillStyle = 'rgba(128,128,128,.32)';
      for (var x = 1; x < AW; x++) g.fillRect(x * k, 0, 1, cv.height); for (var y = 1; y < AH; y++) g.fillRect(0, y * k, cv.width, 1);
      g.fillStyle = 'rgba(184,134,11,.55)'; g.fillRect(AW / 2 * k - 1, 0, 2, cv.height);   // 正中線
    }
    function art() { var a = 'p:' + cells.join(''); return CH.artOK(a) ? a : ''; }
    function show() { var a = art(), s = Object.assign({}, orig); if (!CH.PRINT[s.top]) s.top = 'tee'; if (CH.MOTIF[s.pat]) delete s.pat; if (a) s.art = a; else delete s.art; A.preview(s); }
    var last = null;
    function put(e) {
      var r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / u), y = Math.floor((e.clientY - r.top) / u);
      if (last) { var n = Math.max(Math.abs(x - last[0]), Math.abs(y - last[1]), 1); for (var i = 1; i <= n; i++) dot(Math.round(last[0] + (x - last[0]) * i / n), Math.round(last[1] + (y - last[1]) * i / n)); } else dot(x, y);
      last = [x, y]; paint(); show();
    }
    function dot(x, y) { if (x >= 0 && y >= 0 && x < AW && y < AH) cells[y * AW + x] = pen; }
    function keep() { undo.push(cells.slice()); if (undo.length > 30) undo.shift(); bUndo.disabled = false; }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); keep(); last = null; try { cv.setPointerCapture(e.pointerId); } catch (_) {} put(e); });
    cv.addEventListener('pointermove', function (e) { if (last) { e.preventDefault(); put(e); } });
    ['pointerup', 'pointercancel'].forEach(function (t) { cv.addEventListener(t, function () { last = null; }); });
    function inks() {
      tools.innerHTML = '';
      INK.concat(['.']).forEach(function (c) {
        var b = EL('button', 'ce-c' + (pen === c ? ' on' : '') + (c === '.' ? ' ce-rub' : ''), c === '.' ? '<i>擦</i>' : '<i style="background:' + colorOf(c) + '"></i>'); b.type = 'button'; b.dataset.ink = c;
        var lab = (CH.parts.color.filter(function (x) { return x.id === c; })[0] || {}).label; b.setAttribute('aria-label', c === '.' ? '擦掉' : (lab || c) + '色'); b.setAttribute('aria-pressed', pen === c ? 'true' : 'false');
        b.onclick = function () { A.snd('tick'); pen = c; inks(); }; tools.appendChild(b);
      });
    }
    TPL.forEach(function (T) { var b = EL('button', 'ce-t', T.label); b.type = 'button'; b.dataset.tpl = T.id; b.onclick = function () { A.snd('select'); keep(); cells = stamp(T.rows).split(''); paint(); show(); }; tpl.appendChild(b); });
    var bUndo = EL('button', 'ce-t', '復原'); bUndo.type = 'button'; bUndo.disabled = true; bUndo.onclick = function () { if (!undo.length) return; A.snd('tick'); cells = undo.pop(); bUndo.disabled = !undo.length; paint(); show(); }; tpl.appendChild(bUndo);
    var bClr = EL('button', 'ce-t', '清空'); bClr.type = 'button'; bClr.onclick = function () { A.snd('tick'); keep(); cells = EMPTY.split(''); paint(); show(); }; tpl.appendChild(bClr);
    var bNo = EL('button', 'ce-btn', '<span>不畫了</span>'), bOk = EL('button', 'ce-btn ce-done', '<span>穿上</span>'); bNo.type = bOk.type = 'button'; foot.appendChild(bNo); foot.appendChild(bOk);
    function close() { if (done) return; done = true; W.removeEventListener('resize', size); document.removeEventListener('keydown', key, true); P.remove(); }
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); bNo.onclick(); } }
    bNo.onclick = function () { A.snd('tick'); close(); A.setAll(orig); };
    bOk.onclick = function () {
      var a = art(); close(); A.setAll(orig);
      if (!a) { if (idx >= 0) { if (orig.art === arts[idx]) A.set('art', ''); arts.splice(idx, 1); save(); } A.refill(); return; }   // 清空再按「穿上」＝不要這一件
      A.snd('stamp'); if (idx >= 0) arts[idx] = a; else { arts = A.closet.arts = arts.filter(function (x) { return x !== a; }); arts.unshift(a); if (arts.length > KEEP) arts.length = KEEP; }
      save(); A.set('art', a); A.act(3); setTimeout(function () { A.act(0); }, 900); A.refill();
    };
    function save() { if (A.closet.onArts) try { A.closet.onArts(A.closet.arts.slice()); } catch (e) { console.error(e); } }
    W.addEventListener('resize', size); document.addEventListener('keydown', key, true);
    inks(); size(); A.act(0);
  }

  return { fill: fill, draw: draw, stamp: stamp, quant: quant, coverArt: coverArt, artId: artId, readCover: readCover, TPL: TPL, INK: INK, version: '1.0' };
});

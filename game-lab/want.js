/**
 * want.js：「打贏他，你要哪一樣？」（店主 2026-12-24「讓對手與對手之間有一些互動獎勵 讓玩家會期待開啟下一場比賽」；規格 dev/v15/SPEC.md §2.1）
 *   來客畫面最下面：一句話＋兩顆黑鈕（左＝他的唱片、右＝店裡給的），點哪一顆＝講好那一樣、直接開打；對決頂欄一顆小籤寫講好的是哪一樣。
 *   抽哪兩樣、做到沒有都在 engine.js（run.want15；E.wantOf、E.wantGot）；字在 content.js 的 C.v15.ui；這支只畫。
 *   沒有這一套（舊的一趟、?v15=0、?v9=0、序章、切磋）＝E.wantOf 回 null＝每一支都回 ''、null＝呼叫的地方一個字都不變。
 *   ui.js 給：config({ run, content, cover(c, o)→封面 HTML, relic(px)→配件圖 HTML })
 */
(function () {
  'use strict';
  var W = window, CFG = { run: null, content: null, cover: null, relic: null };
  var ZH = { c: '經典', o: '冷門', h: '硬蕊' };
  function E() { return W.DipLabEngine || null; }
  function C() { var c = null; try { c = CFG.content ? CFG.content() : null; } catch (_) {} return c || W.DipLabContent || {}; }
  function run(r) { if (r !== undefined) return r; try { return CFG.run ? CFG.run() : null; } catch (_) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function U(k, o) { var t = ((C().v15 || {}).ui || {})[k]; return typeof t === 'string' ? t.replace(/\{(\w+)\}/g, function (m, q) { return o && o[q] != null ? o[q] : m; }) : ''; }
  function U16(k) { return ((C().v16 || {}).ui || {})[k] || ''; }
  function card(id) { return (C().cards || {})[id] || {}; }
  function num(n) { return U('num').charAt(n) || String(n); }                                    // 3 → 三（跟「四張挑一張」同一種寫法）

  // 這一位的兩樣（engine wantOf；沒有這一套＝null）
  function of(r) { var e = E(); r = run(r); if (!r || !e || typeof e.wantOf !== 'function') return null; try { return e.wantOf(r, C()); } catch (x) { console.error(x); return null; } }
  // 講好的那一格：挑過的（講好的還在、小籤）；沒挑過＝null
  function picked(w) { return !w || w.pick == null ? null : w.pick === 0 ? w.l : w.r; }
  // ---- 字 ----
  //   第 2 輪起「免費洗一張」升成「全部洗好」（engine wantOf 的 all:1，只有洗片會有）；多給多少錢引擎算好了（x.n）
  function mt(n) { return String(n == null ? '' : n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function key(x) { return x.k === 'wash' && x.all ? 'washAll' : x.k; }
  function name(x) { return !x ? '' : U(key(x), { a: ZH[x.a] || '', n: mt(x.n) }); }
  function sub(x) { return !x ? '' : x.k === 'gear' ? U(x.c === 'chain' ? 'gearChain' : 'gearClean') : U(key(x) + 'Sub', { album: card(x.id).album || '' }); }
  function kept(x) { return !x ? '' : x.k === 'his' && card(x.id).album ? sub(x) : name(x); }          // 「講好的還在：…」：離開兩顆鈕那一頁，「他手上這張」要寫是哪一張

  // ---- 圖：不讀字也分得出是哪一樣（48×48；都是現有的樣子重畫一次，沒有新的圖檔） ----
  function svg(h) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + h + '</svg>'; }
  function slv(x, y, s, f, st) { return '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="' + f + '" stroke="' + st + '" stroke-width="1.5"/>'; }
  function disc(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#111"/><circle cx="' + x + '" cy="' + y + '" r="' + (r * .36) + '" fill="#fff"/><circle cx="' + x + '" cy="' + y + '" r="1" fill="#111"/>'; }
  // 洗片：藍底一張黑膠、上面沾著水珠（洗片那一頁的樣子；不用水滴，店裡盆栽要澆水就是那一顆）。全部洗好＝後面多疊一張封套
  function wet(x, y, s) { var u = s / 38, P = function (a, b, c) { return '<path d="M' + (x + a * u) + ' ' + (y + b * u) + 'c' + [2.6, 3.6, 4.2, 5.8, 4.2, 8, 0, 2.7, -1.9, 4.4, -4.2, 4.4, -2.3, 0, -4.2, -1.7, -4.2, -4.4, 0, -2.200, 1.600, -4.400, 4.200, -8].map(function (v) { return +(v * c * u).toFixed(2); }).join(' ') + 'z" fill="#fff" stroke="#111" stroke-width="1.2"/>'; };
    return '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="#8fd0f5" stroke="#111" stroke-width="1.5"/>' + disc(x + 19 * u, y + 19 * u, 15.5 * u) + '<path d="M' + (x + 9.5 * u) + ' ' + (y + 15 * u) + 'a10.400 10.400 0 0 1 5.500 -5.800" fill="none" stroke="#bfe6ff" stroke-width="1.6"/>' + P(29, 3, 1) + P(8.5, 21.5, .92) + P(27.5, 24, .72); }
  function pic(x) {
    var k = x && x.k, h = '';
    if (k === 'more') {                                                                          // 四個錯開的封套：前三個暗的，多出來的第四個亮的、高一截
      h = '<svg viewBox="0 0 54 48" aria-hidden="true">' + [0, 1, 2].map(function (i) { return slv(2 + i * 8, 15 - i * 2, 26, ['#8a8a8a', '#a8a8a8', '#c6c6c6'][i], '#111'); }).join('') + slv(26, 4, 27, '#fff', '#111') + disc(39.5, 17.5, 9.5) + '</svg>';
    } else if (k === 'fresh') h = svg(slv(15, 4, 28, '#6a6a6a', '#111') + slv(9, 9, 28, '#9a9a9a', '#111') + slv(3, 14, 30, '#e9e9e9', '#111')) + '<b class="s new">NEW</b>';
    else if (k === 'same') h = svg('<g fill="var(--' + esc(x.a) + ')">' + '<rect x="15" y="4" width="28" height="28" stroke="#111" stroke-width="1.5" opacity=".55"/><rect x="9" y="9" width="28" height="28" stroke="#111" stroke-width="1.5" opacity=".78"/><rect x="3" y="14" width="30" height="30" stroke="#111" stroke-width="1.5"/></g>') + '<b class="s attr">' + esc(ZH[x.a] || '') + '</b>';
    else if (k === 'his') h = CFG.cover ? CFG.cover(card(x.id)) : '';
    else if (k === 'tag') h = svg(slv(4, 10, 32, '#e9e9e9', '#111') + disc(20, 26, 10)) + '<b class="s tag">籤</b>';
    else if (k === 'wash') h = svg(x.all ? slv(13, 3, 32, '#cfcfcf', '#111') + wet(3, 10, 35) : wet(5, 5, 38));
    else if (k === 'cash') h = svg('<path d="M17 11h14l-3 6h-8z" fill="#8a6508"/><path d="M19 17h10c8 5 13 13 13 19 0 6-4 9-9 9H15c-5 0-9-3-9-9 0-6 5-14 13-19z" fill="#e0a92a"/><path d="M6.3 38c.8 4.600 4.300 7 8.700 7h18c4.400 0 7.900-2.400 8.700-7-1.500 2.300-4.700 3.500-8.700 3.500H15c-4 0-7.200-1.200-8.700-3.500z" fill="#8a6508"/>') + '<b class="s cash">$</b>';
    else if (k === 'crate') h = svg('<g stroke="#3b2410" stroke-width="1.500"><rect x="14" y="4" width="20" height="20" fill="#e9e9e9"/><rect x="19" y="8" width="20" height="20" fill="#fff"/></g><g stroke="#3b2410" stroke-width="2"><rect x="4" y="20" width="40" height="25" fill="#9a6332"/></g><path d="M5 28h38M5 36.500h38" stroke="#7d4d22" stroke-width="2"/><rect x="20.500" y="21" width="7" height="23" fill="#c79a3a"/>');
    else if (k === 'gear') h = CFG.relic ? CFG.relic(36) : '';
    return '<span class="wt-p k-' + esc(k) + (x && x.all ? ' all' : '') + '" aria-hidden="true">' + h + '</span>';
  }

  // ---- 來客畫面最下面那一塊（ui.js SCREENS.night）。o：{ n 第幾位, name 他的名字, next「下一位：…▸」, again「再打一次：…▸」｜'', ask 委託細條 HTML｜'', ace 藏家那張王牌的 id（還沒有的才給）, fresh 這一位第一次看到（圖跳出來一次） } ----
  //   回 ''＝沒有這一套（照原本那顆「下一位」）
  function night(r, o) {
    var w = of(r); if (!w) return '';
    o = o || {}; var P = picked(w), one, ti = '', s2 = '', pc = '', bs = '';
    if (w.boss) {                                                                                // 傳說藏家：木箱就是獎勵，沒得選
      bs = U('bossSub', { n: num(w.n || 3) }).replace(/\s+/g, '') + (o.ace && card(o.ace).album ? '・' + U('bossAce', { album: card(o.ace).album }) : o.give ? '・' + o.give.tx : '');
      ti = o.again ? '' : U('boss'); s2 = bs; pc = o.ace || o.give ? pic({ k: 'his', id: o.ace || o.give.id }).replace('wt-p ', 'wt-p ace ') : pic({ k: 'crate' });   // 他那張王牌已經有了（ui.js 不給 ace）＝木箱；give { id, tx }＝打贏他會送的那張名盤
    }
    if (o.again && P) { s2 = U('keep', { t: kept(P) }); pc = pic(P); }                            // 說情後先回店裡：講好的還在，不能改
    one = w.boss || o.again || w.one || !w.l || !w.r;
    if (one && !w.boss && !o.again) { var X = w.r || w.l; ti = X && X.k === 'wash' && !w.l ? U('one') : U('ask', { name: o.name || '' }); s2 = X && X.k === 'wash' && !w.l ? '' : name(X); pc = pic(X);
      if (X && X.k === 'wash' && X.all && !w.l) { ti = U('ask', { name: o.name || '' }); s2 = name(X) + '・' + sub(X); } }                 // 第 2 輪起只剩這一樣時：寫的是全部洗好，不是洗一張
    var h = '';
    if (one) {
      h = '<button type="button" class="lb-btn pri big wide key wt-one' + (s2 ? ' s2' : '') + '" data-a="go" data-want="' + (w.l && !o.again ? 0 : 1) + '" data-tut="night-next">' + pc +
        '<span class="wt-x"><b>' + esc(o.again || o.next || '') + '</b>' + (s2 ? '<small>' + esc(s2) + '</small>' : '') + '</span></button>';
    } else {
      ti = U('ask', { name: o.name || '' });
      h = '<div class="wt-r">' + [w.l, w.r].map(function (x, i) {
        return '<button type="button" class="lb-btn pri key wt-b' + (x.k === 'gear' ? ' need' : '') + '" data-a="go" data-want="' + i + '"' + (i ? '' : ' data-tut="night-next"') + ' aria-label="' + esc(name(x) + '，' + sub(x) + '。' + U('go').replace(/[\s▸]+$/, '')) + '">' + pic(x) +
          '<span class="wt-x"><b>' + esc(name(x)) + '</b><small>' + esc(sub(x)) + '</small><i>' + esc(U('go')) + '</i></span></button>';
      }).join('') + '</div>';
    }
    var hint = !o.ask && !one ? '<span class="wt-hint">' + esc(U('hint')) + '</span>' : '';
    return '<div class="wt15' + (o.fresh ? ' in' : '') + (one ? ' one' : '') + (w.boss ? ' boss' : '') + '">' + (ti || o.ask ? '<div class="wt-h' + (o.ask ? ' ask' : '') + '"><b class="wt-q" data-s="' + esc(one ? '' : U('askS')) + '">' + esc(ti) + '</b>' + (o.ask || hint) + '</div>' : '') + h + '</div>';
  }
  // 字有沒有被切：scrollWidth、clientWidth 都是四捨五入過的整數，差不到 1 px 看不出來、畫面卻已經出「…」→ 兩個一樣時再量一次真的字寬
  function cut(e) {
    if (!e) return false; if (e.scrollWidth !== e.clientWidth || !e.clientWidth) return e.scrollWidth > e.clientWidth;
    var g = document.createRange(), cs = getComputedStyle(e), px = function (k) { return parseFloat(cs[k]) || 0; }; g.selectNodeContents(e);
    return g.getBoundingClientRect().width > e.getBoundingClientRect().width - px('paddingLeft') - px('paddingRight') - px('borderLeftWidth') - px('borderRightWidth') + .01;
  }
  // 放不放得下：ok()＝現在這個高度擺得下（ui.js 照鏡頭算）。先收標題（他的名字頭像底下就有）→ 小字（有條件的不收）→ 那一行的字距與第幾位 → 名字第二行
  function fit(box, ok) {
    var b = box && box.querySelector('.wt15'), n = box && box.querySelector('.lb-night'); if (!b || !n) return;
    var q = b.querySelector('.wt-q'), over = cut;
    if (q && q.getAttribute('data-s') && (over(q) || over(b.querySelector('.wt-h .v8ask .tx')))) q.textContent = q.getAttribute('data-s');   // 委託那個小框寫不完也收：他的名字頭像底下就有
    var tx = b.querySelector('.wt-h .v8ask .tx'); if (over(tx) && tx.textContent.indexOf('，') > 0) tx.textContent = tx.textContent.split('，')[0];   // 「找到大頭要的那張了，點這裡交。」：放不下只留前半句（整句在讀屏字）
    var hs = b.querySelector('.wt-hint'); if (q && over(q) && hs) hs.remove();
    var nb = b.querySelector('.wt-one .wt-x b'); if (over(nb)) nb.textContent = nb.textContent.replace(/第[^　]*　/, '');   // 「再打一次：第 14 位　地下廠牌主理人 ▸」有小圖時 360 寬寫不下：收掉第幾位（頂欄就有）
    ['t1', 't2', 't3'].some(function (k) { if (ok()) return true; n.classList.add(k); return false; });
  }
  // 點下去：那一顆亮著、另一顆退掉（走過去開打那一小段看得到自己講好哪一樣）
  function press(box, i) {
    var L = box ? box.querySelectorAll('.wt-b') : []; for (var j = 0; j < L.length; j++) L[j].classList.add(+L[j].getAttribute('data-want') === i ? 'on' : 'off');
  }

  // ---- 對決頂欄那顆小籤：講好的是哪一樣（有條件的配件寫進度；做不到＝灰的「差一點」，不響、不跳） ----
  function chipOf(duel, r) {
    var w = of(r), x = picked(w), e = E(), R = run(r), up = R && !(duel && duel.spar) && e && e.upLive ? e.upLive(R, R.pos) : null;
    if (up && w && duel) return { t: U16(w.boss ? 'chipBoss' : 'chip'), c: ' up' };                        // v16 挑戰開著：兩樣都算，沒有進度要看
    if (!x || !duel || duel.spar) return null;
    var g = null; if (x.k === 'gear') try { g = e.wantGot(duel, run(r)); } catch (er) { console.error(er); }
    if (!g) return { t: name(x), c: '' };
    return g.bad ? { t: U('chipNo'), c: ' no' } : g.ok ? { t: U('chipOk'), c: ' ok' } : { t: g.c === 'chain' ? U('chipChain', { k: g.n, n: g.need }) : U('chipClean'), c: '' };
  }
  function chip(duel, r) { var q = chipOf(duel, r); return q ? '<span class="wt-chip' + q.c + '" data-tut="want-chip">' + esc(q.t) + '</span>' : ''; }
  function chipSync(el, duel, r) { var q = el && chipOf(duel, r); if (!q) return; el.textContent = q.t; el.removeAttribute('data-t'); el.className = 'wt-chip' + q.c; topFit(el.parentNode); }
  // 頂欄同時有「第幾位、第幾手、破紀錄、小籤、紀錄」時（360 寬最擠）：放不下就先收「再贏 N 位破紀錄」（來客畫面那一行寫過了），再收「・達人」，最後小籤只留冒號後面。字一律完整，不切半個
  function topFit(top) {
    var c = top && top.querySelector('.wt-chip'), tt = c && top.querySelector('.tt'); if (!tt) return;
    if (c.getAttribute('data-t')) c.textContent = c.getAttribute('data-t');
    var rec = tt.querySelector('.rec'), sm = tt.querySelector('small'); if (rec) rec.style.display = '';
    var over = function () { return cut(tt) || cut(sm); };                                  // 「第幾手」那格自己會縮，外面那格永遠量不到超出 → 兩格都要看
    if (!over()) return;
    if (rec) rec.style.display = 'none';
    if (over() && sm && sm.textContent.indexOf('・') > 0) sm.textContent = sm.textContent.split('・')[0];
    if (over() && c.textContent.indexOf('：') > 0) { c.setAttribute('data-t', c.textContent); c.textContent = c.textContent.split('：')[1]; }
  }

  W.DipLabWant = { config: function (o) { for (var k in o || {}) CFG[k] = o[k]; }, of: of, picked: picked, name: name, sub: sub, kept: kept, pic: pic, cut: cut, night: night, fit: fit, press: press, chip: chip, chipSync: chipSync, topFit: topFit };
})();

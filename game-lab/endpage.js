/**
 * endpage.js：v15 一趟結束那一頁（店主 2026-12-24「最後死亡後也有一個結算頁面」；規格 dev/v15/SPEC.md §5）
 *   只有 run.v15 的一趟用（ui.js SCREENS.end → endPage15）；舊的一趟照 endPage10，一個字都不變。這支只組字、量高度，不碰存檔、不碰規則。
 *   由上到下：今晚走到第幾位（最大）＋一句比上次怎樣 → 最後一手怎麼輸的、台上哪張就贏 → 今晚的唱片（打贏每一位的那張，最後一格＝輸的那一手他那張）→ 今晚最得意的一手 → 帶一張回去（先挑好最強的）→ 三顆鈕。
 *   資料：run.set＝[{p 第幾位, e 客人, c 打贏他的那張, a? 1＝王牌, …}]、run.setN＝更早沒留的筆數（onDuelEnd 寫）；缺了哪一樣就不畫那一塊。
 *
 * window.DipLabEndPage = {
 *   configure(host)      // host：content(), engine(), save(), card(id), cover(c, o), head(key), album(c), color(s)（屬性三個詞上色）, ed(k, o)（結算頁舊的那組字）, best(r)＝先挑好的那張 id｜null, keepN(r)＝有幾張可以挑
 *   html(r, D0)          // 整頁；D0：sum, why（w1、w2 那兩行）, cxBtn, cpLine[], tier（「第 3 階」）, again（主鈕的字）, him（輸給誰）
 *   keepHTML(r)          // 帶一張回去那一條（還沒帶：封面＋「帶《X》回去」＋換一張；帶了：金框＋「收進唱片櫃了」；沒有可以帶的＝''）
 *   fit(box, max) → 高   // 放不下就照規格的順序收（k0 只有幾張的那排照七張的大小 → k1 台上哪張就贏 → k3 最得意的第三行 → k4 封面縮小 → k5 中繼點那行；「打贏每一位的那張」跟標題同一行、不佔高度，不用收）；回傳這一頁要多高（面板給剛剛好，其他都留給店裡）
 *   deal(r)              // 輸了的選單（SPEC §6）：「講好的還在：多翻一張」（他手上這張＝寫《專輯名》）；沒有講好的＝''
 *   second(r, sum)       // 標題底下那一句 { k, t }｜null（測試用）
 * }
 */
(function () {
  'use strict';
  var W = window, H = null;
  var ZH = { c: '經典', o: '冷門', h: '硬蕊' }, SHOW = 6, NEAR = 3, FOLDS = ['k0', 'k1', 'k3', 'k4', 'k5'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function fill(t, o) { return String(t == null ? '' : t).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }
  function V() { return (H && H.content().v15) || {}; }
  function U(k, o) { var t = (V().ui || {})[k]; return typeof t === 'string' ? fill(t, o) : ''; }
  function enemy(id) { return (H.content().enemies || {})[id] || null; }
  function qs(s, r) { return r.querySelector(s); }

  // ---- 標題底下那一句：只寫一種。破紀錄 → 差 1–3 位 → 跟上一趟比（多、一樣、少）→ 第一趟；一位都還沒打贏＝「再來一次，他還在等你」
  //   上一趟＝同一種開局（從同一位開始、同一階）的上一趟；放棄的那幾趟不算（沒有走到底）
  function past(r) { return (H.save().runs || []).filter(function (e) { return e && typeof e === 'object' && !(e.seedKey === r.seedKey && (e.runNo || 1) === (r.runNo || 1)); }); }
  function second(r, sum) {
    var at = sum.reached | 0, from = sum.from > 1 ? sum.from | 0 : 1, far = r.farBefore | 0, all = past(r), last = null, i, e;
    if (at <= from) return { k: 'one', t: U('endOne') };
    if (r.newRecord) return { k: 'rec', t: U('endRec', { n: far }) };
    var near = far > 0 ? far + 1 - at : 0;
    if (near >= 1 && near <= NEAR) return { k: 'near', t: U('endNear', { n: near }) };
    for (i = all.length - 1; i >= 0 && !last; i--) { e = all[i]; if (e.result !== 'abandon' && (e.from > 1 ? e.from | 0 : 1) === from && (e.tier | 0) === (r.tier | 0) && e.reached > 0) last = e; }
    if (last) { var d = at - (last.reached | 0); return d > 0 ? { k: 'more', t: U('endMore', { n: d }) } : d < 0 ? { k: 'less', t: U('endLess', { n: last.reached | 0 }) } : { k: 'same', t: U('endSame') }; }
    return all.length ? null : { k: 'first', t: U('endFirst') };
  }

  // ---- 今晚的唱片：最近 6 位打贏他的那張＋最後一格（橘框）輸的那一手他那張
  function lostCard(r) {
    var F = r.lastFight, g = F && F.over && !F.over.win && Array.isArray(F.log) ? F.log[F.log.length - 1] : null; if (!g || !g.eId) return null;
    return H.card(g.eId) || (F.cards && F.cards[g.eId]) || null;
  }
  function cell(cls, c, lab) { return '<li class="' + cls + ' ed-in">' + H.cover(c, { badge: false }) + '<span>' + esc(lab) + '</span></li>'; }
  function listHTML(r) {
    var set = (Array.isArray(r.set) ? r.set : []).filter(function (x) { return x && H.card(x.c); }); if (!set.length) return '';
    var show = set.slice(-SHOW), more = (r.setN | 0) + set.length - show.length, L = lostCard(r), n = show.length + (L ? 1 : 0);
    return '<section class="e-set"><div class="hd ed-in"><b>' + esc(U('list')) + '</b><span class="sb">' + esc(U('listSub')) + '</span>' + (more > 0 ? '<span class="mo">' + esc(U('listMore', { n: more })) + '</span>' : '') + '</div>' +
      '<ol class="' + (n > 5 ? 'full' : 'few') + '" style="--n:' + n + '">' + show.map(function (x) { return cell('c' + (x.a ? ' ace' : ''), H.card(x.c), U('listAt', { n: x.p | 0 })); }).join('') + (L ? cell('c lost', L, U('listLost')) : '') + '</ol></section>';
  }

  // ---- 今晚最得意的一手（run.proud；ui.js proudNote 挑的）：你的、他的兩張封面＋怎麼贏的＋第幾位
  function proudHTML(r) {
    var p = r.proud, a = p && H.card(p.p), b = p && H.card(p.e); if (!a || !b) return '';
    var o = { n: p.n, p: p.ps, e: p.es }, t = p.w === 'read' ? U('read', o) : p.w === 'up' ? U('up', o) : p.k === 'counter' ? U('hit', o) : p.k === 'mirrorWin' ? U('high', o) : H.ed('bestN', o);
    var s = (Array.isArray(r.set) ? r.set : []).filter(function (x) { return x && x.p === p.pos; })[0], F = r.lastFight, en = s && enemy(s.e), nm = en ? en.name : F && (p.pos | 0) === (r.pos | 0) ? F.name : '';
    var at = nm ? U('proudAt', { n: p.pos | 0, name: nm }) : '';
    return '<div class="e-proud ed-in"><span class="cvs">' + H.cover(a, { badge: false }) + H.cover(b, { badge: false }) + '</span><span class="tx"><small>' + esc(U('proud')) + '</small><b>' + esc(t) + '</b>' + (at ? '<small class="at">' + esc(at) + '</small>' : '') + '</span></div>';
  }

  // ---- 帶一張回去：先挑好最強的那張，按這一頁任何一顆離開的鈕就收進去（ui.js endKeep）
  function alb(pre, c, post) { return '<b class="nm">' + (pre ? '<span>' + esc(pre) + '</span>' : '') + '<span class="al">' + esc(H.album(c)) + '</span><span>' + esc(post) + '</span></b>'; }
  function keepHTML(r) {
    var kc = r.kept && H.card(r.kept);
    if (kc) return '<div class="lb-keep k15 done ed-in">' + H.cover(kc, { badge: false }) + '<span class="tx">' + alb('《', kc, '》') + '<small>' + esc(U('keepOk')) + '</small></span></div>';
    var c = H.card(H.best(r)); if (!c) return '';
    var t = U('keepIt', { album: '\u0001' }).split('\u0001');
    return '<div class="lb-keep k15 ed-in" data-keep="' + esc(c.id) + '">' + H.cover(c, { badge: false }) + '<span class="tx">' + alb(t[0], c, t[1] || '') + '<small>' + esc(U('keepSub')) + '</small></span>' +
      (H.keepN(r) > 1 ? '<button type="button" class="lb-btn key" data-a="keep">' + esc(U('keepSwap')) + '</button>' : '') + '</div>';
  }

  // ---- 整頁
  function html(r, D0) {
    var sum = D0.sum, s2 = second(r, sum), one = !!s2 && s2.k === 'one', him = one && D0.him ? D0.him : null, face = him ? H.head(D0.himSpr) : '';
    return '<div class="lb-scroll"><div class="lb-pad"><div class="e-hero"><div class="tt"><h2 class="e-at">' + (D0.tier ? '<span class="tp">' + esc(D0.tier) + '</span>' : '') + esc(U('endAt', { n: sum.reached | 0 })) + '</h2>' +
      '<div class="l2">' + (s2 ? '<p class="e-l2 ' + s2.k + ' ed-in"><span>' + esc(s2.t) + '</span></p>' : '') +
      (D0.cpLine && D0.cpLine.length ? '<p class="e-cps">' + D0.cpLine.map(function (t) { return '<span class="cp">' + esc(t) + '</span>'; }).join('<span class="dot" aria-hidden="true">・</span>') + '</p>' : '') + '</div></div>' + (D0.cxBtn || '') + '</div>' +
      (D0.why || face ? '<div class="e-why' + (face ? ' him' : '') + '">' + (face ? '<span class="fc ed-in" role="img" aria-label="' + esc(him.name) + '">' + face + '</span>' : '') + (D0.why || '') + '</div>' : '') +
      (one ? '' : listHTML(r) + proudHTML(r)) + keepHTML(r) + '</div></div>' +
      '<div class="foot lb-endbtns"><div class="row"><button type="button" class="lb-btn key" data-a="shelf">' + esc(D0.shelf) + '</button><button type="button" class="lb-btn key" data-a="taipei">' + esc(D0.out) + '</button></div>' +
      '<button type="button" class="lb-btn pri big wide key" data-a="again">' + esc(D0.again) + '</button></div>';
  }

  // ---- 高度：先量這一頁自己要多高；比面板能給的還高才一級一級收
  function tall(box) { var p = qs('.lb-pad', box), f = qs('.lb-endbtns', box); return Math.ceil((p ? p.offsetHeight : 0) + (f ? f.offsetHeight : 0)); }
  function fit(box, max) {
    box.classList.remove('roomy'); FOLDS.forEach(function (k) { box.classList.remove(k); });
    var h = tall(box);
    for (var i = 0; i < FOLDS.length && h > max; i++) { box.classList.add(FOLDS[i]); h = tall(box); }
    snug(box); return h;
  }
  // 「帶《很長的片名…》回去」：交給 CSS 截字，「…」和「》」中間會空一格 → 自己截到剛好放得下（轉方向重排時從整個片名重算）
  function snug(box) {
    [].forEach.call((box || document).querySelectorAll('.lb-keep.k15 .nm .al'), function (e) {
      var s = e.getAttribute('data-al') || e.textContent, w = function (n) { return n.getBoundingClientRect().width; }, a = 0, b = s.length, m, room = w(e.parentNode);
      var put = function (n) { e.textContent = n >= s.length ? s : s.slice(0, n).replace(/[\s\uD800-\uDBFF]+$/, '') + '…'; return w(e) <= room; };
      e.setAttribute('data-al', s); [].forEach.call(e.parentNode.children, function (x) { if (x !== e) room -= w(x); }); if (room <= 0) return;
      e.style.flex = 'none'; if (!put(b)) { while (a < b) { m = (a + b + 1) >> 1; if (put(m)) a = m; else b = m - 1; } put(a); } e.style.flex = '';
    });
  }

  // ---- 輸了的選單（SPEC §6）：講好的那一樣還在
  function deal(r) {
    var E = H.engine(), w = null; if (!E || typeof E.wantOf !== 'function') return '';
    try { w = E.wantOf(r, H.content()); } catch (e) { console.error(e); }
    var up = E.upLive && E.upLive(r, r.pos), u16 = (H.content().v16 || {}).ui || {}; if (up && w) return (w.boss ? u16.keepBoss : u16.keepUp) || '';   // v16 挑戰還開著
    var q = w && (w.pick === 0 ? w.l : w.pick === 1 ? w.r : null); if (!q || !q.k) return '';
    // 「他手上這張」寫是哪一張；第 2 輪起的洗片是「全部洗好」；多給多少錢引擎算好了（n）
    var c = q.k === 'his' ? H.card(q.id) : null, k = c && c.album ? 'hisSub' : q.k === 'wash' && q.all ? 'washAll' : q.k;
    var t = U(k, { a: ZH[q.a] || '', album: c ? c.album : '', n: String(q.n || (V().want || {}).cash || '').replace(/\B(?=(\d{3})+(?!\d))/g, ',') }); return t ? U('keep', { t: t }) : '';
  }

  W.DipLabEndPage = { configure: function (h) { H = h; }, html: html, keepHTML: keepHTML, fit: fit, snug: snug, tall: tall, second: second, deal: deal };
})();

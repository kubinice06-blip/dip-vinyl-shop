/**
 * cond.js：片況的畫面共用（店主 2026-12-23「只顯示片況」、12-24「就是 new nm+ 這個系統」；dev/v13/SPEC-cond.md）
 *   規則、數字都在 engine.js（run.cond、condOf、condOffer、condWashQuote…）；這支只把等級畫成貼紙、把 content C.cond 的字組好，給 duel／ui／econ／loot／stalls／cardinfo 一起用。
 *   這一趟沒有片況（舊的一趟、?v9=0、?cond=0、序章那一場）：每一支都回 ''、null 或 false＝呼叫的地方一個字都不變。
 *   藏起來的數字（還能放幾次）這支不拿、不寫。等級字串裡有「+」，不拿來當 class：樣式看 .vg（有雜音）、.fair（快壞了）、.fr（v15 剛洗好）三個，其他等級都是白底黑字。
 */
(function () {
  'use strict';
  var W = window, CFG = { run: null, content: null, v15: null };
  var ZH = { c: '經典', o: '冷門', h: '硬蕊' };

  function E() { return W.DipLabEngine || null; }
  function C() { var c = null; try { c = CFG.content ? CFG.content() : null; } catch (_) {} return c || W.DipLabContent || {}; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function fill(t, o) { return String(t == null ? '' : t).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }
  function run(r) { if (r !== undefined) return r; try { return CFG.run ? CFG.run() : null; } catch (_) { return null; } }
  function T() { return (C().cond || {}); }
  // v15（dev/v15/SPEC.md §1）：片況的新數字那一趟（run.cond.k.v15）有自己的幾句（C.cond.ui15／tip15），同名的先用它。舊的一趟、?v15=0＝原本那一套，一個字都不變。
  //   沒有進行中的一趟（標題畫面、打完了開規則頁）＝現在新開一趟會不會是；CFG.v15 false＝網址 ?v15=0（ui.js 給）
  function k15() { var e = E(), r = run(); if (r && !r.over) return !!(r.cond && r.cond.k && r.cond.k.v15); return CFG.v15 !== false && !!(e && typeof e.v15Live === 'function' && e.v15Live(C())); }
  function tx(g, k, o) { var n = (T()[g + '15'] || {})[k], t = typeof n === 'string' && k15() ? n : (T()[g] || {})[k]; return typeof t === 'string' ? fill(t, o) : ''; }
  function ui(k, o) { return tx('ui', k, o); }
  function ui0(k, o) { var t = (T().ui || {})[k]; return typeof t === 'string' ? fill(t, o) : ''; }                                         // 一律原本那一句：跟新字撞名的（fresh：醫生「新到」／剛洗好）
  function say(k, o) { return fill((T().say || {})[k] || '', o); }
  function tip(k, o) { return tx('tip', k, o); }
  function tryTx(k, o) { var n = ((T().ui15 || {}).try || {})[k]; return fill((typeof n === 'string' && k15() ? n : ((T().ui || {}).try || {})[k]) || '', o); }

  // ---- 這一趟有沒有片況 ----
  function on(r) { var e = E(); r = run(r); return !!(r && e && typeof e.condOn === 'function' && e.condOn(r) && r.prologue !== 'pending'); }   // 序章那一場（教學）不算、不寫
  function live() { var e = E(); return !!(e && typeof e.condLive === 'function' && e.condLive(C())); }                                       // 沒有一趟的時候（標題畫面開規則頁）：現在新開一趟會不會有
  function of(id, r) { r = run(r); return on(r) && id && Array.isArray(r.bag) && r.bag.indexOf(id) >= 0 ? E().condOf(r, id) : null; }          // 背包裡那張（王牌不在背包＝null）
  function g(id, r) { var q = of(id, r); return q ? q.g : ''; }
  function offer(where, id, r) { r = run(r); return on(r) ? E().condOffer(r, where, id) || '' : ''; }                                         // 擺在那裡的、還沒拿的：拿到時是哪一級
  function card(id) { return (C().cards || {})[id] || {}; }

  function tagMap(r) { return on(r) && ui('mint') ? { mint: ui('mint') } : null; }                                                       // 這場紀錄（recap.js）用的籤名：有片況的一趟「近全新」改叫「平整」
  // ---- 等級 → 樣式、字 ----
  function grades(r) { r = run(r); var k = r && r.cond && r.cond.k; return (k && k.grades) || ((T().num || {}).grades) || []; }
  function kind(x, r) { var G = grades(r), i = G.findIndex(function (q) { return q.k === x; }); return i < 0 ? '' : i === G.length - 1 ? 'fair' : (G[i].star | 0) > 0 ? 'vg' : ''; }
  function zh(x) { return ((T().ui || {}).zh || {})[x] || ''; }
  // 貼紙：<span class="cnd vg" data-g="VG">VG</span>；o.cls 多掛 class（in＝不是貼在封面上、跟著字走）。讀屏字另外接（aria／ariaOf），貼紙本身不念
  //   v15 剛洗好（o.fresh）：同一格換成黑底白字「剛洗好」（.fr；只有這一張是反過來的，不用任何屬性色），data-g 照舊是等級。.sh＝那道白光（平常看不到；duel.js freshShine 掃一次），.fa＝「剛」（台上七張擠到放不下時先收，duel.js layoutCond）
  function stk(x, o) {
    if (!x) return ''; var f = o && o.fresh ? ui('fresh') : '', k = f ? 'fr' : kind(x), c = o && o.cls;
    return '<span class="cnd' + (k ? ' ' + k : '') + (c ? ' ' + c : '') + '" data-g="' + esc(x) + '" aria-hidden="true">' + (f ? '<i class="fa">' + esc(f.slice(0, -2)) + '</i>' + esc(f.slice(-2)) + '<i class="sh"></i>' : esc(x)) + '</span>';
  }
  function isFresh(id, r) { var q = of(id, r); return !!(q && q.fresh); }                                                                    // 背包裡這張剛洗好、還沒播（舊的一趟永遠 false）
  function bag(id, r, o) { return stk(g(id, r), isFresh(id, r) ? Object.assign({}, o, { fresh: true }) : o); }
  function off(where, id, r, o) { return stk(offer(where, id, r), o); }
  function aria(x) { return x ? '・' + ui('aria', { g: x, zh: zh(x) }) : ''; }
  function ariaOf(id, r) { var x = aria(g(id, r)); return x && isFresh(id, r) ? x + '，' + ui('freshInfo') : x; }
  function ariaOff(where, id, r) { return aria(offer(where, id, r)); }
  function allAre(where, r) { var x = offer(where, null, r); return x ? ui('all', { g: x, zh: zh(x) }) : ''; }                               // 「都是 NM，很乾淨」：一整頁同一級的只寫一次
  function ladder(cur, r) { return '<span class="cndlad" aria-hidden="true">' + grades(r).map(function (q) { return stk(q.k, { cls: 'in' + (q.k === cur ? ' on' : '') }); }).join('<i>›</i>') + '</span>'; }
  // n＝只寫洗過幾次（唱片醫生那頁：整新還洗得乾淨，不能寫「洗不動了」）；full＝洗滿了：現在還乾淨也先講，不要等有雜音了才發現
  // 手上有「全部洗好」（run.cond.tk＝2）：洗不動的也洗得動＝不能寫「洗不動了」，掉到有雜音的都寫「找老闆洗」
  function allFree(r) { r = run(r); return on(r) && r.cond.tk === 2; }
  function washedTx(q, n) { return q && q.fin ? ((C().v17 || {}).ui || {}).fin || '' : !q || !(q.washed > 0) ? '' : !n && (q.spent || q.full) ? ui('washMax', { n: q.washed }) : q.washed === 1 ? ui('wash1') : ui('washN', { n: q.washed }); }

  // ---- 對決（duel.js）：卡上帶著引擎給的 c.cnd；沒有＝'' ----
  //   v15：cnd.fx＝這張剛洗好、這場還沒播（三種屬性已經各多 1 星）；播過了引擎就把 fx 拿掉＝換回普通的貼紙
  // 揭曉時中間那張封面上的（duel.js wearFlip）：出手前那一級（還沒播的剛洗好＝黑底那顆）→ 翻成 w.g；壞了＝整塊橘的「壞了」
  function wearStk(w) { return w && w.broke ? '<span class="cnd fair bz" data-g="' + esc(w.g) + '" aria-hidden="true">' + esc(ui('brokeStamp')) + '</span>' : w ? stk(w.g) : ''; }
  function tileStk(c, o) { return c && c.cnd ? stk(c.cnd.g, c.cnd.fx ? Object.assign({}, o, { fresh: true }) : o) : ''; }
  function tileAria(c) { return c && c.cnd && c.cnd.fx ? '・' + ui('freshHit') : c && c.cnd && (c.cnd.noisy || c.cnd.last) ? aria(c.cnd.g) : ''; }                                             // 台上只念有雜音、快壞的（不然每張都多一串）
  function openTx(c, o) { var q = c && c.cnd; if (!q) return ''; o = o || {}; return q.fx ? ui('freshOpen', { g: q.g }) : q.last && !o.spar ? ui(o.played ? 'openWon' : 'openLast', { g: q.g }) : ui('open', { g: q.g, zh: zh(q.g) }); }
  function openKind(c) { return c && c.cnd ? (c.cnd.fx ? 'fr' : kind(c.cnd.g)) : ''; }
  // 揭曉那一框多的一行（clash 事件、這場紀錄的 fx／fxKey）：播的是剛洗好的那張。fxKey＝少了這 1 星，這一手的結果就不一樣
  function hitTx(cl) { return cl && cl.fx ? ui(cl.fxKey ? 'freshKey' : 'freshHit') : ''; }
  // v15 每出一次降一級（SPEC §8；引擎 clash.wear＝log 的 wear）：結果框、這場紀錄多的那一行，一手最多一行。壞了 → 剛有雜音 → 再出就壞 → 剛洗好；其他降級不寫字（貼紙自己翻）
  //   靠剛洗好那 1 星才有的結果（fxKey）排在有雜音前面（SPEC §9.4-28）：洗滿的那張出一次就掉到 VG，兩件事一定撞在同一手；有雜音讓中間那顆貼紙自己翻成 VG 就看得懂。壞了、再出就壞跟剛洗好不會同一手
  //   n 0＝那張最高只有 1 星，沒星可少＝只寫前半句。al＝那張的專輯名。回 {t, k}（k＝樣式 broke｜vg｜fair｜fx）｜null
  function hitLine(cl, al) {
    var w = cl && cl.wear, t = !w ? '' : w.broke ? ui('wearBroke', { album: al || '' }) : w.noisy ? (w.n === 0 ? ui('wearNoisy').split('，')[0] : ui('wearNoisy')) : w.fair ? ui('wearFair') : '';
    var fx = hitTx(cl); if (fx && (!t || cl.fxKey && w.noisy)) return { t: fx, k: 'fx' };
    return t ? { t: t, k: w.broke ? 'broke' : w.noisy ? 'vg' : 'fair' } : null;
  }
  // 這場紀錄裡點那一張：那一手播的時候是加過星的（engine condFx 同一條：各多 k.fresh 星、夾在 7），現在背包裡那份已經換回來了
  function asFresh(c) {
    var r = run(), n = c && c.cnd && !c.cnd.fx && r && r.cond && r.cond.k && r.cond.k.v15 ? r.cond.k.fresh | 0 : 0; if (!(n > 0)) return c;
    var x = Object.assign({}, c, { cnd: Object.assign({}, c.cnd, { fx: {} }) });
    ['c', 'o', 'h'].forEach(function (a) { x.cnd.fx[a] = c[a] | 0; x[a] = Math.max(c[a] | 0, Math.min(7, (c[a] | 0) + n)); });
    return x;
  }
  function lowTx(c, attr) { var q = c && c.cnd; return q && q.noisy && q.n > 0 && q.ax ? ui(!attr || attr === q.ax ? 'low' : 'lowA', { a: ZH[q.ax], from: q.from, to: q.from - q.n }) : ''; }

  // ---- 唱片資訊那一行：「片況 [VG] 有雜音，經典少 1 星・洗過 1 次」 ----
  //   v15 剛洗好＝「片況 [NM+] 剛洗好，第一次播多 1 星・洗過 1 次」。fr（cardinfo.js：從對決裡打開）＝照台上那張：true 還沒播、false 這場播過了；沒給＝照背包現在的
  function line(id, r, fr) {
    var q = of(id, r); if (!q) return '';
    if (fr == null) fr = !!q.fresh;
    var e = E(), w = null, low = ''; try { w = e.effCard(C(), run(r), id); } catch (_) {}
    if (w && w.cnd && w.cnd.noisy && w.cnd.n > 0) low = '，' + ui('infoLow', { a: ZH[w.cnd.ax], n: w.cnd.n });
    if (q.broke) return '<div class="cndline" data-tut="info-cond"><b>' + esc(ui('k')) + '</b>' + stk(q.g, { cls: 'in' }) + '<span class="t">' + esc(ui('brokeStamp')) + '</span></div>';   // v15：這一場剛播壞的（還沒結帳，背包裡還在）
    var ws = washedTx(q, allFree(r));
    return '<div class="cndline" data-tut="info-cond"><b>' + esc(ui('k')) + '</b>' + stk(q.g, { cls: 'in' }) + '<span class="t">' + esc((fr ? ui('freshInfo') : zh(q.g) + low) + (ws ? '・' + ws : '')) + '</span></div>';
  }

  // ---- 背包裡要洗的 ----
  function dirty(r) {
    r = run(r); var L = on(r) ? E().condWashList(r, C()) : [];
    return { n: L.length, last: L.filter(function (x) { return x.last; }).length, can: L.filter(function (x) { return !x.spent; }).length, list: L };
  }
  function canWash(r) { r = run(r); return on(r) && !!E().canShop(r) && dirty(r).n > 0; }                                               // 有雜音的都洗滿了也算：點得進去，裡面每張寫「洗不動了」（鈕突然不見沒人知道為什麼）
  function washHere(r) { r = run(r); return on(r) && !!E().canShop(r); }                                                                // 點老闆的小選單用：逛得了店就一直有「洗片」（沒有要洗的也打得開）
  function washSub(r) {                                                                                                                      // 有雜音、快壞分開數（底下背包那顆寫「快壞 1 張」，這裡寫「1 張有雜音」會看成兩件事）
    var d = dirty(r), f = d.list.filter(function (x) { return x.last; }).length, v = d.n - f; if (!d.n) return ui('washSubN'); if (!(d.can > 0)) return ui('washSub0');
    return [v ? ui('washSub', { k: v }) : '', f ? ui('fairN', { n: f }) : ''].filter(Boolean).join('，');
  }                               // 「洗片」那顆底下的小字：3 張有雜音｜都洗不動了

  // ---- 還沒演給玩家看的（引擎放在 run.cond.news；演完、點過才 E.condSeen 拿掉＝演到一半重新整理會再演一次） ----
  function news(t, r) { r = run(r); return on(r) ? (r.cond.news || []).filter(function (x) { return x && x.t === t; })[0] || null : null; }
  function names(ids) { return ids.map(function (id) { return '《' + (card(id).album || '') + '》'; }).join(''); }
  // 領獎那頁標題旁邊的小字（引擎 finishFight／pending 的 cond.down）：掉到有雜音、快壞的先寫（兩種都有＝寫快壞的；洗得動＝後面接「找老闆洗」）；都沒有＝寫這一場哪幾張變舊了
  function downTx(down, r) {
    var A = (Array.isArray(down) ? down : []).filter(function (x) { return x && x.id && card(x.id).album; }), D = A.filter(function (x) { return kind(x.g, r); }), F = D.filter(function (x) { return kind(x.g, r) === 'fair'; }), V = F.length ? F : D;
    if (!V.length) return !A.length ? '' : ui(A.length > 1 ? 'gotDownN' : 'gotDown', { album: card(A[0].id).album, k: A.length, from: A[0].from, g: A[0].g });
    var can = V.some(function (x) { var q = of(x.id, r); return q && (q.to && !q.spent || allFree(r) && !q.fin); });
    return ui((F.length ? 'gotFAIR' : V.length === 1 && V[0].n === 0 ? 'gotVG0' : 'gotVG') + (V.length > 1 ? 'n' : ''), { album: card(V[0].id).album || '', k: V.length }) + (can ? '，' + ui('gotWash') : '');
  }
  // 那行小字放不下時由長到短：從最後一句開始收（片名裡的逗號不算），最後只剩張數
  function gotForms(t, k) {
    var q = t.lastIndexOf('》') + 1, h = t.slice(0, q), c = t.slice(q).split(/(?=[，：])/), L = [];
    for (var i = c.length; i > 0; i--) L.push(h + c.slice(0, i).join(''));
    return L.concat([k]);
  }
  // 裂成兩半的封面（播壞小卡、對決中間那一張同一個畫法；外面那層要有 .brk 或 .v9brk 的樣式）
  function crackHTML(cv) {
    return '<span class="h a">' + cv + '</span><span class="h b">' + cv + '</span>' +
        '<svg class="ck" viewBox="0 0 100 100" preserveAspectRatio="none"><path class="w" d="M62 0 52 20 63 33 45 52 56 66 38 82 44 100"/><path class="k" d="M62 0 52 20 63 33 45 52 56 66 38 82 44 100"/><path class="w s" d="M45 52 30 47 M56 66 72 71"/></svg>';
  }
  // 播壞了的小卡（ui.js 領獎前演）。n＝那則 news；o：{cover(id)→封面 HTML、owned(id)→唱片櫃有沒有、say 老闆換一句（v16 牆上買的頂點名盤：特價區找不到）、first 這一趟還沒找回來過（第一次一定找得到，話才不會講錯）、next 鈕上的字}
  //   封面疊兩份各剪一半（clip-path）錯開 2px＝裂成兩半；中間那條白線＝裂痕；「壞了」章。好幾張只畫最強那張，其他寫在字裡
  function brokeHTML(n, o) {
    if (!n || !n.ids || !n.ids.length) return '';
    o = o || {}; var id = n.ids[0], more = n.ids.slice(1), fl = n.fill || [], cv = o.cover ? o.cover(id) : '', P = function (cls, t) { return t ? '<p class="' + cls + '">' + esc(t) + '</p>' : ''; };
    return '<div class="cx-card brk" data-a="next" data-cid="' + esc(id) + '">' +
      '<div class="cx-hd"><b>' + esc(ui('broke', { album: card(id).album || '' })) + '</b></div>' +
      '<div class="bk-row"><span class="bk-cv" aria-hidden="true">' + crackHTML(cv) +
        '<b class="st">' + esc(ui('brokeStamp')) + '</b></span>' +
        '<div class="tx">' + P('pos', n.pos > 0 ? ui('brokePos', { pos: n.pos }) : '') +
          P('mo', !more.length ? '' : more.length < 3 ? ui('brokeMore', { t: names(more) }) : ui('brokeMoreN', { k: more.length })) +
          P('fl', !fl.length ? '' : fl.length < 3 ? ui('brokeFill', { t: names(fl) }) : ui('brokeFillN', { k: fl.length })) +
          P('sh', o.owned && o.owned(id) ? ui('brokeShelf') : '') + '</div></div>' +
      '<p class="bk-say"><b>老闆</b>' + esc(o.say || say(o.first ? 'broke1' : 'broke')) + '</p>' +
      '<div class="foot"><button type="button" class="lb-btn pri key" data-a="next">' + esc(o.next || '') + '</button></div></div>';
  }

  W.DipLabCond = {
    config: function (o) { for (var k in o || {}) CFG[k] = o[k]; },
    on: on, live: live, of: of, g: g, offer: offer, kind: kind, zh: zh, ui: ui, ui0: ui0, k15: k15, say: say, tip: tip, tryTx: tryTx,
    stk: stk, bag: bag, off: off, aria: aria, ariaOf: ariaOf, ariaOff: ariaOff, allAre: allAre, ladder: ladder, washedTx: washedTx,
    isFresh: isFresh, tileStk: tileStk, tileAria: tileAria, openTx: openTx, openKind: openKind, lowTx: lowTx, hitTx: hitTx, hitLine: hitLine, wearStk: wearStk, crackHTML: crackHTML, asFresh: asFresh,
    line: line, dirty: dirty, canWash: canWash, washHere: washHere, washSub: washSub, news: news, names: names, tagMap: tagMap, downTx: downTx, gotForms: gotForms, brokeHTML: brokeHTML
  };
})();

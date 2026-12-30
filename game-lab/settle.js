/**
 * settle.js：打完一位的小結算、打贏傳說藏家的結算（v15；dev/v15/SPEC.md §3、§4）
 *   店主 2026-12-24：「比完可以有一個小結算頁面 每五場打完傳說玩家後也有一個結算頁面」
 *   只有 run.v15 的一趟會用到（ui.js 的 v15(r) 把關）；沒有的一趟這支從頭到尾不會被叫到。
 *   資料：run.tally（這一場的結算，ui.js onDuelEnd 跟 lastFight 同一次存檔寫好；看過＝seen:1，下一場開打時刪）
 *         run.set（每打贏一位一筆 {p, r, e, c, w, n, v, a?, b?}；一趟結束那一頁也讀）
 *   畫面只讀 run.tally，不讀 run.pos（沒有唱片可收的時候，引擎已經走到下一位了）。
 *   字全部在 content.js C.v15.ui；洗片的規則、價錢問引擎（condWashList、condWashQuote、choose wash）。
 *   前綴 tl-；樣式在 settle.css。只掛 window.DipLabSettle；不碰 localStorage。
 */
(function () {
  'use strict';
  var W = window, D = document;
  var H = null;           // host（ui.js configSettle）
  var S = null;           // 開著的那一頁（同時只有一頁）
  var ZH = { c: '經典', o: '冷門', h: '硬蕊' };
  var CLOSE_HP = 2, SET_MAX = 60, KNOW = 3;   // 剩 1–2 聲望＝險勝；歌單最多留幾筆；看過幾次以後不再一行一行出
  // 一輪裡每一位的小詞：由上往下第一個符合、這一輪還沒用過的（C.v15.ui.w；again 另外判）
  var WORDS = ['close', 'up', 'read', 'ace', 'chain', 'clean', 'quick'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function fill(s, o) { return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }
  function C() { return H.content; }
  function E() { return H.engine; }
  function T() { return ((C().v15 || {}).ui) || {}; }
  function U(k, o) { var t = T()[k]; return typeof t === 'string' ? fill(t, o) : ''; }
  function card(id) { return (C().cards && C().cards[id]) || null; }
  function alb(id) { return ((card(id) || {}).album || ''); }
  function mt(n) { return E().moneyText ? E().moneyText(n) : String(n); }
  function money(n) { return fill((C().shopUi && C().shopUi.money) || '${n}', { n: mt(n) }); }
  function CN() { var K = W.DipLabCond, r = H.run(); return K && r && K.on(r) ? K : null; }
  function qs(sel, root) { return (root || D).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || D).querySelectorAll(sel)); }
  function sfx(n, o) { try { H.sfx(n, o); } catch (e) { console.error(e); } }
  function numZh(n) { var s = U('num'); return n >= 0 && n < s.length ? s.charAt(n) : String(n); }

  // ================================================================== 資料
  // 最漂亮的一手：只看這一場。跟 ui.js proudNote 同一個算法（剋中或比星贏、不是王牌；扣他越多越好，看穿他、星比他低還贏、收尾那一手多算一點）；
  //   一手都沒有＝最後一手（王牌收尾就是那張王牌）
  //   only＝'read'｜'up'：只在那一種裡面挑，一手都沒有＝null
  function bestOf(d, only) {
    var L = (d && d.log) || [], b = null, last = L[L.length - 1] || null;
    L.forEach(function (x, i) {
      if (!x || x.ace || !x.pId || !x.eId || !((x.toE | 0) > 0) || (x.kind !== 'counter' && x.kind !== 'mirrorWin') || !card(x.pId)) return;
      var read = x.kind === 'counter' && !!x.bluff, up = (x.eStar | 0) > (x.pStar | 0); if (only && !(only === 'read' ? read : up && x.kind === 'counter')) return;
      var v = (x.toE | 0) + (read ? 3 : 0) + (up ? 2 : 0) + (i === L.length - 1 ? 1 : 0);
      if (!b || v > b.v) b = { p: x.pId, e: x.eId, n: x.toE | 0, v: v, w: read ? 'read' : up ? 'up' : x.kind === 'counter' ? 'hit' : 'high', ps: x.pStar | 0, es: x.eStar | 0 };
    });
    if (!b && last && !only) { b = { p: last.pId || (last.ace && d.p && d.p.ace ? d.p.ace.id : null), e: last.eId || null, n: last.toE | 0, v: last.toE | 0, w: 'last' }; if (last.ace) b.a = 1; }
    return b;
  }
  function countsOf(d) {
    var run = 0, chain = 0, hurt = 0;
    ((d && d.log) || []).forEach(function (x) { if (!x) return; if (x.kind === 'counter') { run++; chain = Math.max(chain, run); } else run = 0; if (x.kind === 'countered') hurt++; });
    return { chain: chain, hurt: hurt };
  }
  function fits(k, d, t) {
    var L = d.log || [], last = L[L.length - 1] || {}, c = countsOf(d);
    if (k === 'close') return !!t.close;
    if (k === 'up') return L.some(function (x) { return x && !x.ace && x.kind === 'counter' && (x.toE | 0) > 0 && (x.eStar | 0) > (x.pStar | 0); });
    if (k === 'read') return L.some(function (x) { return x && x.kind === 'counter' && x.bluff && (x.toE | 0) > 0; });
    if (k === 'ace') return !!last.ace;
    if (k === 'chain') return c.chain >= 3;
    if (k === 'clean') return L.length > 0 && !c.hurt;
    if (k === 'quick') return L.length > 0 && L.length <= 5;
    return false;
  }
  // o：{duel, out, result, pos, round, streak, rec, again, line, xp, lv（王牌升級）, rack, deep, cash, boss} → run.tally
  function make(o) {
    var d = o.duel, out = o.out, hp = d.p ? d.p.hp | 0 : 0;
    var t = { pos: o.pos, round: o.round, eid: out.enemyId, cls: out.cls, st: o.streak | 0, best: bestOf(d), earn: out.earn | 0 };
    if (o.rec) t.rec = 1;
    if (hp >= 1 && hp <= CLOSE_HP) t.close = 1;
    if (d.over && d.over.by && d.over.by !== 'hp') t.by = d.over.by;
    if (o.xp) t.xp = o.xp;
    if (out.levelUps > 0) t.lv = o.level | 0;
    if (o.cash > 0) t.cash = o.cash | 0;
    if (out.heal > 0) t.heal = out.heal | 0;
    if (out.dareCash > 0) t.dare = out.dareCash | 0;      // 踢館帖撐完：這一頁不寫，掀木箱的時候才演（重新整理過也要演得出來）
    if (o.rack) t.rack = o.rack;
    if (o.deep) t.deep = o.deep;
    if (o.aceUp) t.aceUp = o.aceUp;
    if (out.want) t.want = out.want;
    if (out.want2) t.want2 = out.want2;                // v16 挑戰打贏：另一樣
    if (out.up16) t.up = out.up16;
    if (out.tag18 > 0) t.tag18 = out.tag18;              // v18 標價貼紙多賺的（已經算在上面的錢裡）
    if (out.look20 > 0) t.look20 = out.look20;           // v20 他喜歡你這一身，多給的（已經算在上面的錢裡）
    if (o.got20) t.got20 = o.got20;                    // v20 第一次打贏他：他的東西 {slot, id}
    if (out.loan > 0) { t.loan = out.loan | 0; t.lace = d.p && d.p.ace ? d.p.ace.id : null; }   // 名盤「十字路口」：打贏了，借的聲望還回去（已經算在上面的聲望裡）
    if (out.tr9) t.tr9 = out.tr9;                      // 天賦樹：再版、全身而退補回的（已經算在上面的聲望裡）、典藏加的上限、帶到下一位的
    if (out.x17) t.x17 = out.x17;                      // v17 霓虹燈多給的、海報扣的、沙發多回的、拿回來的唱片
    if (o.again) t.again = 1;
    if (o.line) t.say = o.line;
    if (o.boss) t.boss = o.boss;
    var bk = out.cond && Array.isArray(out.cond.broke) ? out.cond.broke : [];
    if (bk.length) t.broke = bk[0];                    // 播壞的（星數高的先）；兩張以上＝同一列寫完（brokeRow）
    return t;
  }
  // 歌單：打贏一位記一筆。c＝打贏他那一手播的那張（王牌收尾＝那張王牌）；w＝小詞；n、v＝最漂亮那一手扣多少、分數
  function note(r, t, d) {
    var L = Array.isArray(r.set) ? r.set : (r.set = []), log = d.log || [], last = log[log.length - 1] || {};
    var used = L.filter(function (x) { return x && x.r === t.round; }).map(function (x) { return x.w; });
    var w = t.again ? 'again' : WORDS.filter(function (k) { return used.indexOf(k) < 0 && fits(k, d, t); })[0] || 'ok';
    var x = { p: t.pos, r: t.round, e: t.eid, c: last.pId || (d.p && d.p.ace && last.ace ? d.p.ace.id : null) || (t.best && t.best.p) || null, w: w, n: t.best ? t.best.n | 0 : 0, v: t.best ? t.best.v | 0 : 0 };
    if (last.ace) x.a = 1;
    if (t.best && t.best.p && t.best.p !== x.c) x.b = t.best.p;   // 最漂亮那一手的那張（跟最後一手同一張就不寫）：傳說結算的封面用；一趟結束的歌單照舊看 c
    // 傳說結算的五格：「看穿他」「以小贏大」放那一手的那張（x.s）；貼「最漂亮」的那格封面是最漂亮那一手，小詞講的不是同一手就換成那一手自己的，再不然換一個講整場的（x.w2）
    var sw = w === 'read' || w === 'up' ? bestOf(d, w) : null;
    if (sw && sw.p !== x.c) x.s = sw.p;
    if (sw && t.best && t.best.p !== sw.p) x.w2 = t.best.w === 'read' || t.best.w === 'up' ? t.best.w : ['close', 'chain', 'clean', 'quick'].filter(function (k) { return fits(k, d, t); })[0] || 'ok';
    L.push(x);
    if (L.length > SET_MAX) { r.setN = (r.setN | 0) + (L.length - SET_MAX); L.splice(0, L.length - SET_MAX); }
    return x;
  }

  // ================================================================== 字
  function bigTx(b) {
    if (!b) return ['', ''];
    var s = U(b.w, { p: b.ps, e: b.es, n: b.n }), k = s.lastIndexOf('，');   // 「看穿他，扣 7」：兩段，後半（扣幾）不拆行
    return k < 0 ? [s, ''] : [s.slice(0, k + 1), s.slice(k + 1)];
  }
  // 他手上那張寫片名（這一頁的大封面是自己的那張，只寫「他手上這張」會看成講好的是那張）；第 2 輪起的洗片是「全部洗好」
  function wantName(w) {
    if (w.k === 'his' && alb(w.id)) return U('hisSub', { album: alb(w.id) });
    return U(w.k === 'wash' && w.all ? 'washAll' : w.k, { a: ZH[w.a] || '', n: mt(w.n || ((C().v15 || {}).want || {}).cash || 0) });
  }
  // 有《片名》的一行：片名可以「…」，後面那幾個字（有雜音了、✓）一定完整、不拆行；放不下就整組換到第二行（w1）或只切片名（講好的那一行）
  function cutHTML(t) { var i = t.lastIndexOf('》'); return i < 0 ? '<span class="tl-ce">' + esc(t) + '</span>' : '<span class="tl-ct">' + esc(t.slice(0, i + 1)) + '</span>' + (i < t.length - 1 ? '<span class="tl-ce">' + esc(t.slice(i + 1)) + '</span>' : ''); }
  // 到手的那幾樣（v16 挑戰打贏＝兩樣）裡有沒有這一種：有＝那一樣
  function gotW(t, k) { return [t.want, t.want2].filter(function (w) { return w && w.ok && w.k === k; })[0] || null; }
  function U16(k, o) { var s = ((C().v16 || {}).ui || {})[k]; return typeof s === 'string' ? s.replace(/\{(\w+)\}/g, function (m, q) { return o && o[q] != null ? o[q] : m; }) : ''; }
  // 講好的那一行：{t, ok}；沒有講好＝null。v16 挑戰打贏＝「挑戰贏了：《片名》、多給 $1,000 ✓」（片名放最後面會被切，一律先寫）
  function dealOf(t) {
    if (t.up) {
      var L = t.up.both ? [U16('wonBoss')] : t.up.cash ? [U16('wonCash', { n: mt(t.up.cash) })] : [t.want, t.want2].filter(function (x) { return x && x.ok; }).sort(function (x, y) { return (y.k === 'his') - (x.k === 'his'); }).map(wantName);
      return L.length ? { t: U16('won', { t: L.join('、') }), ok: true } : null;
    }
    var w = t.want; if (!w || !w.k) return null;
    if (!w.ok) return { t: U(w.c === 'chain' ? 'dealChain' : 'dealClean', { n: w.n | 0 }), no: true };
    if (w.k === 'wash' && !washedOf(t).length && rowKind(t) !== 'wash') return { t: U(w.all ? 'dealWashAll' : 'dealWash') };   // 這一頁沒有洗片列可按＝先記著，不打勾
    return { t: U('deal', { t: wantName(w) }), ok: true };
  }
  function goTx(o) {
    var p = o.p, n = p && p.type === 'reward' && p.cards ? p.cards.length : 0, t = (S && S.t) || {}, sm = gotW(t, 'same');
    if (!n) return U('back');
    if (p.kind === 'chest') return U('lid');
    if (gotW(t, 'fresh')) return U('flipNew', { n: numZh(n) });
    if (sm && sm.a) return U('flipSame', { n: numZh(n), a: ZH[sm.a] });
    return U('flip', { n: numZh(n) });
  }

  // ================================================================== 洗片那一列（一張＝洗這張；兩張以上＝疊在一起、一下全部洗好）
  function washList() {
    var r = H.run(); if (!CN() || !E().condWashList) return [];
    var L = []; try { L = E().condWashList(r, C()) || []; } catch (e) { console.error(e); }
    return L.filter(function (x) { return x && !x.spent && card(x.id); });      // 引擎排好：快壞的先，再來星數高的；洗不動的不列
  }
  function quote(ids) { try { return E().condWashQuote(H.run(), C(), ids) || {}; } catch (e) { console.error(e); return {}; } }
  // 手上有老闆欠的那一張（run.cond.tk 1）、要洗的不只一張＝先只列那一張「洗這張 免費」，洗好才換成其他要錢的（講好免費，鈕卻寫 $900 會以為被收錢）
  // 這一下洗哪幾張：全部；錢不夠＝洗得起的那幾張（照排好的順序）；一張都不夠＝k 0（鈕寫還差多少）。回 {L, n 有幾張要洗, k 這一下洗幾張, ids, q 報價}｜null
  function washPlan() {
    var L = washList(), r = H.run(); if (r && r.cond && (r.cond.tk | 0) === 1) L = L.slice(0, 1);
    var n = L.length, k = n, q = null; if (!n) return null;
    var ids = L.map(function (x) { return x.id; });
    for (; k > 0; k--) { q = quote(ids.slice(0, k)); if (q.ok) break; if (q.error !== 'noMoney') { k = 0; break; } }
    if (!k && (!q || q.error === 'noMoney')) q = quote(ids.slice(0, 1));
    return { L: L, n: n, k: k, ids: ids.slice(0, k), q: q || {} };
  }
  function washedOf(t) { return Array.isArray(t.washed) ? t.washed.filter(function (id) { return !!card(id); }) : []; }
  // 這一次洗完就洗不動了（洗滿）。「全部洗好」（q.all）那一次不講：之後還有沒有下一次說不準
  function lastWash(x, q) { var r = H.run(), P = r && r.cond && r.cond.k && r.cond.k.caps; return !(q && q.all) && Array.isArray(P) && (x.washed | 0) + 1 >= P.length - 1; }
  function eff(id) { try { return E().effCard(C(), H.run(), id) || card(id); } catch (_) { return card(id); } }
  function axOf(id) { var c = eff(id), q = c && c.cnd; return q && q.ax ? q.ax : topAx(c); }
  function topAx(c) { return ['c', 'o', 'h'].reduce(function (a, b) { return (c[b] | 0) > (c[a] | 0) ? b : a; }, 'c'); }
  function freshN() { var r = H.run(), k = r && r.cond && r.cond.k; return k && k.v15 ? (k.fresh | 0) || 1 : 0; }
  function plus(n, k) { var m = Math.min(7, n + k); return m > n ? n + '+' + (m - n) : String(n); }      // 剛洗好：「5+1」
  function starHTML(a, n) { return '<i class="ax ' + a + '">' + ZH[a] + ' <em>' + n + '</em></i>'; }
  function discHTML() { return '<span class="di" aria-hidden="true"><i></i></span>'; }
  // 一個封套：最上面那張點了看唱片資訊；疊在底下的只露邊、點不到
  function sleeveHTML(id, tag, cls, off) { return '<span class="sl' + (cls ? ' ' + cls : '') + '"' + (off ? ' aria-hidden="true"' : '') + '>' + H.coverHTML(card(id), { info: off ? false : undefined, badge: false }) + (tag || '') + '</span>'; }
  function stkHTML(g) { var K = CN(); return g && K ? K.stk(g) : ''; }
  // 疊著的：第一張在最上面，最多看得到三張
  function pileHTML(ids, tagOf, dust) { return ids.map(function (id, i) { return sleeveHTML(id, tagOf(id, i), 's' + Math.min(3, i) + (dust && i ? ' dt' : ''), i > 0); }).join(''); }
  function rowBox(cls, id, wc, w1, w2, btn) {
    return '<div class="tl-w' + cls + '" data-id="' + esc(id) + '"><span class="wc">' + wc + '</span><span class="wt"><b class="w1">' + w1 + '</b><small class="w2">' + w2 + '</small></span>' + (btn || '') + '</div>';
  }
  function washBtn(P) {
    var q = P.q;
    if (P.k) return '<button type="button" class="lb-btn tl-wb" data-a="wash">' + esc(P.n > 1 ? U('washGoN', { k: P.k }) : U('washGo')) + '<b>' + esc(q.price > 0 ? money(q.price) : U('washFree')) + '</b></button>';
    if (q.error !== 'noMoney') return '';
    var s = U('washPoor', { n: mt(Math.max(0, (q.price | 0) - (H.run().money | 0))) }), i = s.lastIndexOf(' ');      // 「還差 $200」＝跟洗得起的那顆一樣排兩行（一樣寬，左邊的字才放得下）
    return '<button type="button" class="lb-btn tl-wb" data-a="wash" disabled>' + (i > 0 ? esc(s.slice(0, i)) + '<b>' + esc(s.slice(i + 1)) + '</b>' : esc(s)) + '</button>';
  }
  function washRow(P) {
    var x = P.L[0], c = eff(x.id), a = axOf(x.id), chip = c && c[a] ? starHTML(a, c[a] | 0) : '', bad = P.L.filter(function (y) { return y.last; }).length, many = P.n > 1;
    var w1 = many ? U(!bad ? 'noisyN' : bad === P.n ? 'fairN' : 'mixN', { album: alb(x.id), k: P.n }) : U(x.last ? 'fair' : 'noisy', { album: alb(x.id) });
    var g = lastWash(x, P.q) && x.to, w2 = many && bad && bad < P.n ? U('mixSub', { n: bad }) : !many && g ? U('lastSub', { g: g }) : U(x.last ? 'fairSub' : 'noisySub');
    var g0 = {}; P.L.forEach(function (y) { g0[y.id] = y.g; });
    return rowBox((x.last ? ' fair' : '') + (many ? ' st' : ''), x.id,
      many ? discHTML() + pileHTML(P.L.map(function (y) { return y.id; }), function (id) { return stkHTML(g0[id]); }, true) : discHTML() + sleeveHTML(x.id, stkHTML(x.g)),
      cutHTML(w1), chip + '<span>' + esc(w2) + '</span>', washBtn(P));
  }
  // 洗好的那一列（這一次洗的那幾張：t.washed 最後 t.wk 張）
  function doneTx(t) {
    var W0 = washedOf(t), ids = W0.slice(-Math.max(1, t.wk | 0)), q = null; if (!ids.length) return null;
    if (ids.length > 1) return { ids: ids, w1: U('washedN', { k: ids.length }), w2: U('washedSub') };
    try { q = E().condOf(H.run(), ids[0]); } catch (_) {}
    return { ids: ids, w1: U('washed', { album: alb(ids[0]) }), w2: U(q && q.full && !t.wa ? 'washedLast' : 'washedSub') };
  }
  function doneRow(t) {
    var x = doneTx(t); if (!x) return '';
    var id = x.ids[0], c = eff(id), a = topAx(c || {});
    if (x.ids.length > 1) return rowBox(' ok st', id, x.ids.map(function (y) { return sleeveHTML(y, frHTML(y)); }).join(''), cutHTML(x.w1), '<span>' + esc(x.w2) + '</span>');
    return rowBox(' ok', id, discHTML() + sleeveHTML(id) + frHTML(id), cutHTML(x.w1), starHTML(a, plus((c && c[a]) | 0, freshN())) + '<span>' + esc(x.w2) + '</span>');
  }
  // 一次洗好的那幾張攤開排成一排（看得到洗了哪幾張，每一張都點得開）；放不下就疊著露左邊，「剛洗好」只留最後一張。位置照這一列現在多寬算（fit 最後叫一次）
  function spread(row) {
    if (!row || !row.classList.contains('ok') || !row.classList.contains('st')) return;
    var L = qsa('.sl', row), n = L.length, z = n && L[0].offsetWidth, d = n > 1 ? Math.max(8, Math.min(z + 5, Math.floor((row.clientWidth - 24 - 106 - z) / (n - 1)))) : 0;
    L.forEach(function (x, i) { x.style.transform = 'translateX(' + i * d + 'px)'; x.style.zIndex = 5 + i; });
    var lab = Math.max(z, 42);                                       // 「剛洗好」那張貼紙約 42 px 寬：封面縮小時（375×548 傳說那頁 30 px）貼紙比封面寬，照貼紙算
    qs('.wc', row).style.width = lab + (n - 1) * d + 'px'; row.classList.toggle('sq', d < lab - 2);
  }
  function frHTML(id) { var K = CN(); return K ? K.bag(id, H.run()) : ''; }                        // 「剛洗好」那張黑底貼紙跟台上、背包同一個（cond.js）
  // 播壞了：封面裂成兩半、變灰；沒有鈕
  //   壞兩張以上（每出一次降一級以後比較常見）：第二行換成「《B》也壞了」｜「另外 2 張也壞了」。專輯名太長切專輯名，「也壞了」一定看得到。對決裡每一張都看著它壞的，不再另外跳小卡
  function moreHTML(K, more) {
    var t = more.length > 1 ? K.ui('brokeMoreN', { k: more.length }) : K.ui('brokeMore', { t: '《' + alb(more[0]) + '》' }), i = more.length > 1 ? -1 : t.lastIndexOf('》');
    return i > 0 ? '<span class="mo"><i>' + esc(t.slice(0, i)) + '</i><i>' + esc(t.slice(i)) + '</i></span>' : '<span>' + esc(t) + '</span>';
  }
  function brokeRow(id, n) {
    var K = CN(), more = K && n && n.ids ? n.ids.slice(1) : [], cv = function (o) { return H.coverHTML(card(id), Object.assign({ badge: false }, o)); };
    return rowBox(' brk', id, '<span class="h a">' + cv() + '</span><span class="h b" aria-hidden="true">' + cv() + '</span>', cutHTML(K ? K.ui('broke', { album: alb(id) }) : ''),
      more.length ? moreHTML(K, more) : '<span>' + esc(K && n && n.pos > 0 ? K.ui('brokePos', { pos: n.pos }) : '') + '</span>');
  }
  // 現在那一列是哪一種：'broke'｜'wash'｜'done'｜''。壞了的先講；只有「講好的洗片到手、還沒洗、有東西洗」＝先給他洗，洗完再換成壞了那一列
  function brokeNews(t) { var K = CN(), n = K && K.news('broke', H.run()); return t.broke && n && n.ids && n.ids[0] === t.broke ? n : null; }
  function rowKind(t) {
    if (!CN()) return '';
    var own = gotW(t, 'wash') && !washedOf(t).length, L = washList().length;
    return brokeNews(t) && !(own && L) ? 'broke' : L ? 'wash' : washedOf(t).length ? 'done' : '';
  }
  function rowHTML(t) { var k = rowKind(t); return k === 'broke' ? brokeRow(t.broke, brokeNews(t)) : k === 'wash' ? washRow(washPlan()) : k === 'done' ? doneRow(t) : ''; }

  // ================================================================== 版面
  function stampTx(t) { return t.close ? U('close') : ((C().duelText || {}).koWin || ''); }
  function xpHTML(t) {
    var x = t.xp, hp = t.heal > 0 || t.rack ? '<span class="tl-hp"><b>' + esc(U('hp')) + '</b>' + (t.heal > 0 ? '<em>' + esc(U('hpUp', { n: t.heal })) + '</em>' : '') + '</span>' : '';
    if (!x && !hp) return '';
    return '<div class="tl-xp">' + (x ? '<b>' + esc(U('xp')) + '</b><span class="bar" aria-hidden="true"><i style="width:' + pct(x.from, x.need) + '%"></i></span>' + (t.lv ? '<span class="lv">' + esc(U('lv', { n: t.lv })) + '</span>' : '') : '<span class="bar no"></span>') + hp + '</div>';
  }
  function pct(a, b) { return b > 0 ? Math.max(0, Math.min(100, Math.round(a / b * 1000) / 10)) : 0; }
  // v17：錢、聲望都已經算進上面的數字，這裡只講多了、少了什麼（一行）；押著的、借給樂評的拿回來了＝另一行
  function x17Notes(t) {
    var U = ((C().v18 || {}).ui) || {}, c18 = t.tag18 > 0 && U.cash ? fill(U.cash, { n: mt(t.tag18) }) : '', U20 = ((C().v20 || {}).ui) || {}, l20 = t.look20 > 0 && U20.cash ? fill(U20.cash, { n: mt(t.look20) }) : '', x = t.x17, V = (((C().v17 || {}).ui) || {}).settle; if (l20) c18 = [l20, c18].filter(Boolean).join('・'); if (!x || !V) return c18 ? [{ t: c18 }] : [];
    var a = [c18, x.neon > 0 ? fill(V.neon, { n: mt(x.neon) }) : '', x.off > 0 ? fill(V.off, { n: mt(x.off) }) : '', x.sofa > 0 ? fill(V.sofa, { n: x.sofa }) : '', x.hit > 0 ? fill((((C().v21 || {}).ui) || {}).settle.hit, { n: mt(x.hit) }) : '', x.slow > 0 ? fill((((C().v21 || {}).ui) || {}).settle.slow, { n: x.slow }) : ''].filter(Boolean).join('・'), b = (x.back || []).filter(card).map(function (id) { return '《' + alb(id) + '》'; }).join('、');
    return [a && { t: a }, b && { t: fill(V.back, { album: b }), bk: 1 }].filter(Boolean);
  }
  // 天賦樹打贏那一刻做的（一行）：「再版 +4・典藏：聲望上限 +1・餘音：下一位先扣 5」
  function trNote(t) {
    var x = t.tr9, F = ((((C().v9 || {}).tal || {}).ui) || {}).fac, W = F && F.win, N = (F && F.node) || {}; if (!x || !W) return '';
    return [['last', 'heal', 'last'], ['left', 'heal', 'left'], ['grow', 'grow', 'grow'], ['over', 'over', 'over'], ['s', 'save', 'carry']].map(function (k) { return x[k[0]] > 0 ? fill(W[k[1]], { t: N[k[2]], n: x[k[0]] }) : ''; }).filter(Boolean).join('・');
  }
  function loanNote(t) { var A = ((((C().v9 || {}).ace) || {}).ui) || {}; return t.loan > 0 && A.loanPaid ? fill(A.loanPaid, { album: alb(t.lace), n: t.loan }) : ''; }
  function notesOf(t) { return [t.aceUp, t.rack, t.deep, loanNote(t), trNote(t)].filter(Boolean); }
  function dealHTML(t) {
    var q = dealOf(t), N = notesOf(t);
    return (q ? '<p class="tl-deal' + (q.no ? ' no' : '') + '">' + cutHTML(q.t) + (q.ok ? ' <i class="ok">✓</i>' : '') + '</p>' : '') + N.map(function (x) { return '<p class="tl-note">' + esc(x) + '</p>'; }).join('') + x17Notes(t).map(function (x) { return '<p class="tl-note x17' + (x.bk ? ' bk' : '') + '">' + esc(x.t) + '</p>'; }).join('');
  }
  // v20 第一次打贏他：他的東西（一直留著）。小人穿著的圖＋「穿上」
  function gotHTML(t) {
    var g = t.got20, U = ((C().v20 || {}).ui) || {}, x = g && H.got20 ? H.got20(g) : null; if (!x) return '';
    return '<div class="tl-got"><span class="pic" aria-hidden="true">' + x.pic + '</span><b>' + esc(fill(U.got, { t: x.label })) + '</b><button type="button" class="lb-btn key" data-a="wear20"' + (x.on ? ' disabled' : '') + '>' + esc(x.on ? U.worn : U.wear) + '</button></div>';
  }
  function peekHTML(p) {
    if (!p || p.type !== 'reward' || p.kind !== 'loot' || !(p.cards || []).length) return '';
    return '<div class="tl-pk n' + Math.max(3, Math.min(4, p.cards.length)) + '" aria-hidden="true">' + p.cards.map(function (id, i) { var s = p.src && p.src[i]; return '<span class="pk' + (s === 'gold' || s === 'apex' ? ' gold' : '') + '"><i class="rec"></i></span>'; }).join('') + '</div>';
  }
  function footHTML(o) { return (peekHTML(o.p) ? '' : '<i class="tl-sp" aria-hidden="true"></i>') + '<div class="foot"><button type="button" class="lb-btn pri wide tl-go key" data-a="next">' + esc(goTx(o)) + '</button></div>'; }
  // 錢：這一場拿到的＋小字「共 $n」＝身上現在有多少（跟著錢跑、洗片扣錢時跟著掉；放不下就收，fit）
  function cashHTML(t, cls) { var n = (t.earn | 0) + (t.cash | 0); return '<b class="tl-cash' + (cls || '') + '" data-n="' + n + '">+' + esc(money(n)) + '</b>'; }
  function totTx(n) { return U('total', { n: mt(Math.max(0, n)) }); }
  function totHTML() { return '<small class="tl-tot">' + esc(totTx((H.run() || {}).money | 0)) + '</small>'; }
  // 這一場的封面；一手都沒出就贏了（試玩面板的「直接打贏」）＝先放背包第一張，不留空框
  function cvOf(id) { var c = card(id) || card(((H.run() || {}).bag || [])[0]); return c ? H.coverHTML(c, { badge: false }) : '<span class="lb-cv empty"></span>'; }
  function smallHTML(t, o) {
    var b = t.best, en = (C().enemies || {})[t.eid] || {}, big = bigTx(b);
    return '<div class="tl-top"><span class="tl-cv">' + cvOf(b && b.p) + (t.rec ? '<b class="tl-rec">' + esc(U('record')) + '</b>' : '') + '<b class="tl-st' + (t.close ? ' cl' : '') + '">' + esc(stampTx(t)) + '</b></span>' +
      '<div class="tl-r"><h3 class="tl-h"><span>' + esc(U('won', { name: en.name || '' })) + '</span>' + (t.st >= 2 ? '<span class="dot">・</span><span>' + esc(U('streak', { n: t.st })) + '</span>' : '') + '</h3>' +
      (b ? '<small class="tl-b0">' + esc(b.a ? U('aceLast') : U('best')) + '</small>' : '') +
      '<b class="tl-big"><span>' + esc(big[0]) + '</span><span>' + esc(big[1]) + '</span></b>' +
      '<span class="tl-al">' + (b ? '《' + esc(alb(b.p)) + '》' : '') + '</span>' +
      '<span class="tl-cl">' + cashHTML(t) + totHTML() + '</span></div>' +
      '</div>' +
      xpHTML(t) + dealHTML(t) + gotHTML(t) + rowHTML(t) + peekHTML(o.p) + footHTML(o);
  }
  function roundOf(t) {
    var r = H.run(), L = (Array.isArray(r.set) ? r.set : []).filter(function (x) { return x && x.r === t.round && x.p <= t.pos; });
    return L.slice(-5);
  }
  function bossHTML(t, o) {
    var L = roundOf(t), top = L.reduce(function (a, x, i) { return a < 0 || (x.v | 0) > (L[a].v | 0) ? i : a; }, -1), B = t.boss || {}, W0 = T().w || {}, all = L.length >= 5, tp = L.length > 1 ? top : -1;
    var c5 = L.map(function (x, i) {
      var en = (C().enemies || {})[x.e] || {};
      return '<div class="c' + (i === top ? ' top' : '') + (x.p === t.pos ? ' gold' : '') + '"><span class="hd" aria-hidden="true">' + H.headHTML(en, 28) + '</span><span class="cv">' + cvOf(i === tp && card(x.b) ? x.b : i !== tp && card(x.s) ? x.s : x.c) +   // 「最漂亮」「看穿他」「以小贏大」講的是那一手＝放那一手的那張（note）；其他講整場的照舊放最後一手那張
        (i === top && L.length > 1 ? '<b class="tt">' + esc(U('top')) + '</b>' : '') + '</span><small>' + esc(W0[i === tp && x.w2 || x.w] || '') + '</small></div>';
    }).join('');
    var sub = B.fac ? U('unlock', { fac: B.fac }) : B.isNew ? U('giveNew') : '';
    return '<div class="tl-bt' + (t.rec ? ' rec' : '') + '"><b class="tl-st' + (t.close ? ' cl' : '') + '">' + esc(stampTx(t)) + '</b><h3>' + U(all ? 'round' : 'roundCut', { n: t.round }).split('，').map(function (x, i, a) { return '<span>' + esc(x + (i < a.length - 1 ? '，' : '')) + '</span>'; }).join('') + '</h3>' + cashHTML(t, ' c1') + (t.rec ? '<b class="tl-rec">' + esc(U('record')) + '</b>' : '') + '</div>' +
      '<div class="tl-b5 n' + L.length + '">' + c5 + '</div>' +
      (B.id && card(B.id) && !B.own ? '<div class="tl-gv"><span class="cv">' + H.coverHTML(card(B.id), { badge: false }) + '</span><span class="gt"><b>' + esc(U('give', { album: alb(B.id) })) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></div>' : '') +
      '<div class="tl-row">' + cashHTML(t) + totHTML() + xpHTML(t) + '</div>' +
      dealHTML(t) + gotHTML(t) + rowHTML(t) + footHTML(o);
  }

  // ------------------------------------------------------------------ 擺得下：店景最矮有底（鏡頭），面板最多就那麼高；照規格的順序一樣一樣收
  //   小結算：三張蓋著的（有剩才露）→《專輯名》→ 封面縮小 →「最漂亮的一手」小字 → 洗片那列第二行。傳說：三格數字 → 小詞 → 送的那張封面
  //   hold＝這一頁開著、只換了洗片那一列：照現在的高重排，鏡頭不動
  function fit(s, hold, ms) {
    var boss = s.classList.contains('boss'), own = boss && !qs('.tl-gv', s), ks = own ? ['k7', 'k1', 'k5', 'k2', 'k3', 'k4', 'k6'] : boss ? ['k1', 'k5', 'k2', 'k3', 'k4', 'k6', 'k8', 'k9'] : ['k1', 'k2', 'k3', 'k5', 'k4', 'k8', 'k9'], mx = hold ? Math.max(S.need, H.panelAt(S.need)) : (H.low && H.low(false), H.maxPanel());   // k5＝唱片架、深耕那幾句（只留上面的數字）
    ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8', 'k9', 'roomy', 'air', 'big', 'nt'].forEach(function (k) { s.classList.remove(k); }); s.style.removeProperty('--rg');
    var pk = qs('.tl-pk', s); if (pk) pk.classList.add('no');   // 先當作那一排不在，其他的排好再看放不放得下
    var nat = function () { return Math.ceil(H.naturalH(s)); }, h = nat(), high = function (n) { return hold ? mx : Math.max(n, H.panelAt(n)); };   // high＝要 n 這麼高，鏡頭停下來面板實際多高（高螢幕：鏡頭有上限，面板會比要的還高）
    for (var i = 0; i < ks.length && h > mx; i++) { s.classList.add(ks[i]); if (ks[i] === 'k1') s.classList.remove('k7'); h = nat(); }   // k7＝沒有「送你」那框：五格縮小、縫收緊，經驗那一列留著；還是放不下才照原本的順序收
    if (h > mx && !hold && H.low) { H.low(true); mx = H.maxPanel(); }   // v168 全收了還差一點（375×548：第 17 版那行小字、拿到他的東西、洗片都在）：這一頁的店景再讓一點
    s.classList.toggle('scr', h > mx + 2);                         // 比五種螢幕最矮的（548）還矮：全收了還是放不下＝可以捲，不要被黑鈕切掉（五種螢幕都不會）
    if (pk) {
      // 蓋著的那一排：放得下就整張露出來，放不下就整排不出現；不要只露上緣（店主 2026-12-26「下面三張被遮住」）。跟上面那一列的 8 px 間隔算在 .tl-pk 自己身上（settle.css）
      pk.classList.remove('no'); var one = qs('.pk', pk).offsetWidth; pk.style.height = one + 'px';
      var hf = nat(), ok = one > 0 && hf <= mx; if (!ok) pk.classList.add('no');
      h = Math.max(ok ? hf : h, Math.min(mx, H.lootH ? H.lootH(S.o.p) : 0));   // 跟等一下那一排唱片要的高對齊：按下去鏡頭才不會再動一次
    }
    // 高螢幕：面板比內容高一大截＝封面、「送你」那框放大，再有剩的平分給每一列中間（不要在黑鈕上面空一大塊）
    var gap = function () { return high(h) - nat(); };
    if (gap() > 60) {
      s.classList.add('roomy'); if (!pk) h = nat();
      if (own && gap() > 150) { s.classList.add('big'); h = nat(); }   // 傳說那頁沒有「送你」那框、也沒有洗片列：錢自己一行放大、經驗條占滿一行
      var n = qsa(':scope > *', s).filter(function (x) { return x.offsetHeight && !x.matches('.tl-sp,.tl-pk.no'); }).length - 1, g = n > 0 ? Math.min(!own ? (pk || boss ? 24 : 54) : s.classList.contains('big') ? 54 : 36, Math.floor((gap() - 6) / n)) : 0;   // 傳說那頁沒有「送你」那框（那張王牌已經有了）＝列數少，每一列中間多分一點
      if (g > 2) { s.style.setProperty('--rg', g + 'px'); if (!pk) h = nat(); }
    } else if ((pk && pk.classList.contains('no') && gap() > 6) || (boss && !own && gap() > 24)) {   // 那排唱片沒出現、只剩一點高：平分給每一列中間，黑鈕上面、下面都不要空一塊
      var n2 = qsa(':scope > *', s).filter(function (x) { return x.offsetHeight && !x.matches('.tl-pk,.tl-sp'); }).length - 1, g2 = n2 > 0 ? Math.floor(gap() / n2) : 0;
      if (g2 > 0) { s.classList.add('air'); s.style.setProperty('--rg', g2 + 'px'); }
    }
    // 「共 $n」放不下就收：小結算跟 +$n 同一行；傳說那頁跟經驗條同一行（條至少留 40 px）
    var ln = qs('.tl-cl', s), rw = qs('.tl-row', s), br = rw && qs('.bar', rw), xp = rw && qs('.tl-xp', rw);
    if ((ln && ln.scrollWidth > ln.clientWidth + 1) || (rw && rw.offsetHeight && ((br && br.offsetWidth < 40) || (xp && xp.scrollWidth > xp.clientWidth + 1)))) s.classList.add('nt');
    var hs = qsa('.tl-h span', s), dot = qs('.tl-h .dot', s);           // 「・連贏 3 位」折到第二行：那一點不要掛在行尾
    if (dot) { dot.parentNode.classList.remove('br'); if (hs[2] && hs[2].offsetTop > hs[0].offsetTop + 4) dot.parentNode.classList.add('br'); }
    spread(qs('.tl-w', s));
    if (hold) return;
    S.need = Math.min(mx, h);
    H.cam(S.need, ms != null ? ms : S.final ? 0 : 600);
  }

  // ================================================================== 演出
  // 一件一件來：q.push([第幾毫秒, fn(quick)])；點空白＝剩下的一次到齊（quick＝不等、只留最後的樣子）
  function plan(list) { S.q = list.map(function (x) { return { ms: x[0], fn: x[1], done: false }; }); }
  function play() { S.q.forEach(function (x) { H.after(function () { if (S && S.el && S.el.isConnected && !x.done) { x.done = true; x.fn(false); } }, x.ms); }); }
  function finishAll() { if (!S || !S.q) return; var any = false; S.q.forEach(function (x) { if (!x.done) { x.done = true; any = true; try { x.fn(true); } catch (e) { console.error(e); } } }); return any; }
  function show(node, cls) { if (!node) return; node.classList.remove('pre'); if (cls && !H.rm()) node.classList.add(cls); }
  function each(sel, f) { qsa(sel, S.el).forEach(f); }
  function cashEl() { return qsa('.tl-cash', S.el).filter(function (n) { return n.offsetParent !== null; })[0] || null; }   // 傳說那頁有兩個位置（三格數字收掉時寫在標題右邊）
  // 身上現在有多少（小字）：錢進來跟著往上、洗片扣錢往下掉
  function totPut(n) { if (S && !S.roll) each('.tl-tot', function (x) { x.textContent = totTx(n); }); }
  function totRoll(a, b) {
    var me = S, k = 0, n = 9; if (a === b) return totPut(b);
    if (H.rm() || H.fast()) return totPut(b);
    me.roll = true;
    (function tick() { if (S !== me) return; k++; var v = k >= n ? b : Math.round(a + (b - a) * (1 - Math.pow(1 - k / n, 2))); each('.tl-tot', function (x) { x.textContent = totTx(v); }); if (k < n) H.after(tick, 40); else me.roll = false; })();
  }
  // 錢跑上去（多給的那 $500 再跳一次）
  function cashRun(node, t, quick) {
    if (!node) return;
    var a = t.earn | 0, b = a + (t.cash | 0), put = function (n) { node.textContent = '+' + money(n); totPut(((H.run() || {}).money | 0) - (b - n)); };
    if (quick || H.rm()) { put(b); return; }
    var n = 10, k = 0, me = S;
    var tick = function () {
      if (S !== me || !node.isConnected) return;
      if (me.skip) { put(b); return; }
      k++; put(Math.round(a * (1 - Math.pow(1 - k / n, 2))));
      if (k % 3 === 0 || k === n) sfx('coin', { k: Math.min(4, Math.floor(k / 3)) });
      if (k < n) return H.after(tick, 40);
      if (b > a) H.after(function () { if (S !== me) return; put(b); node.classList.add('hit'); sfx('coin', { k: 6 }); }, 220);
    };
    node.classList.add('go'); put(0); H.after(tick, 30);
  }
  function xpRun(t, quick) {
    var x = t.xp, bar = qs('.tl-xp .bar i', S.el), box = qs('.tl-xp', S.el); if (!x || !bar) return;
    bar.style.width = pct(x.to, x.need) + '%';
    if (quick || !t.lv) { if (t.lv) box.classList.add('up'); return; }
    H.after(function () { if (S && box.isConnected && !box.classList.contains('up')) { box.classList.add('up', 'fl'); sfx('ding'); } }, 420);
  }
  function stampIn(quick) {
    var st = qs('.tl-st', S.el); show(st, quick ? '' : 'slam');
    if (quick) return;
    H.after(function () { if (!S) return; sfx('slam', { q: 1 }); H.shake(S.el, 5, 190); H.vibrate(25); }, 130);
  }
  function smallPlan(t, quick) {
    var el = S.el, L = [], k = 0;
    var line = function (at, sel, f) { L.push([at, function (q) { each(sel, function (n) { show(n, q ? '' : 'up'); }); if (f) f(q); }]); };
    if (quick) return [[90, stampIn], [250, function () { each('.pre', function (n) { show(n, 'up'); }); cashRun(cashEl(), t, true); xpRun(t, true); sfx('coin', { k: 3 }); if (t.lv) sfx('ding'); }]];
    L.push([260, stampIn]);
    line(420, '.tl-h');
    line(520, '.tl-b0,.tl-big,.tl-al');
    if (t.rec) L.push([700, function (q) { show(qs('.tl-rec', el), q ? '' : 'pop'); if (!q) sfx('pop', { k: 4 }); }]);
    line(640, '.tl-cl', function (q) { cashRun(cashEl(), t, q); });
    line(860, '.tl-xp', function (q) { xpRun(t, q); });
    line(1040, '.tl-deal,.tl-note', function (q) { if (!q && ((t.want && t.want.ok) || t.up)) sfx('tick'); });
    line(1160, '.tl-w');
    L.push([1280, function (q) { each('.tl-pk .pk', function (n, i) { n.style.transitionDelay = q ? '0s' : i * 60 + 'ms'; }); show(qs('.tl-pk', el)); }]);
    return L;
  }
  function bossPlan(t, quick) {
    var el = S.el, cs = qsa('.tl-b5 .c', el), L = [];
    var giveIn = function (q) { var gv = qs('.tl-gv', el); show(gv, q ? '' : 'gin'); if (!q && gv) sfx('chime'); if (t.boss && t.boss.id) H.playCard(t.boss.id); };
    if (quick) return [[90, stampIn], [200, function () { cs.forEach(function (n) { show(n, 'up'); }); qsa('.tl-b5 .c.top', el).forEach(function (n) { n.classList.add('on'); }); }], [250, function (q) { giveIn(q); each('.pre', function (n) { show(n, 'up'); }); cashRun(cashEl(), t, true); xpRun(t, true); }]];
    L.push([160, stampIn]);
    cs.forEach(function (n, i) { L.push([360 + i * 140, function (q) { show(n, q ? '' : 'drop'); if (!q) sfx('tick', { k: i }); }]); });
    L.push([1080, function (q) { var x = qs('.tl-b5 .c.top', el); if (x) x.classList.add('on'); if (!q) sfx('pop', { k: 4 }); if (t.rec) show(qs('.tl-rec', el), q ? '' : 'pop'); }]);
    L.push([1220, giveIn]);
    L.push([1420, function (q) { each('.tl-row,.c1,.tl-deal,.tl-note,.tl-w', function (n) { show(n, q ? '' : 'up'); }); cashRun(cashEl(), t, q); xpRun(t, q); }]);
    return L;
  }

  // ------------------------------------------------------------------ 洗：封套滑開 → 灰塵從左擦到右 → 星數跳回去再多 1 → 貼紙換成「剛洗好」
  //   一張：0.86 秒。兩張以上：第一張照樣擦完（0.8 秒），後面的一張接一張（每張最多 0.27 秒：上一張滑走、這一張擦掉、星數跳、啵一聲比一聲高），再全部攤開成一排；從按下去到寫「都洗好了」最多 2.2 秒，攤開 0.24 秒
  //   點空白＝直接到齊（S.wz）；按下去 0.35 秒內的不算（手指在鈕上多點到的那一下，不要把動畫吃掉）
  var STEP = 270, LAST = 2200;
  function wash() {
    if (!S || S.busy || S.leaving) return;
    var row = qs('.tl-w[data-id]', S.el), P = washPlan(); if (!row || row.classList.contains('ok') || row.classList.contains('brk') || !P || !P.k) return;
    var t = S.t, me = S, ids = P.ids, n = ids.length, m0 = H.run().money | 0;
    var A = ids.map(function (id) { var a = axOf(id); return { a: a, n0: ((eff(id) || {})[a]) | 0 }; }), res = H.choose({ type: 'wash', ids: ids });
    if (!res || !res.ok) return;
    A.forEach(function (x, i) { x.n1 = ((eff(ids[i]) || {})[x.a]) | 0; x.n2 = plus(x.n1, freshN()); });
    t.washed = washedOf(t).concat(ids); t.wk = n; if (P.q.all) t.wa = 1; else delete t.wa;
    H.persist();
    S.busy = true;
    totRoll(m0, H.run().money | 0);
    var ax = qs('.ax', row), w1 = qs('.w1', row), w2 = qs('.w2', row), btn = qs('.tl-wb', row), wc = qs('.wc', row), sl = qsa('.sl', row), over = false;
    var chip = function (i, v, hop) {
      if (!ax) return; if (!ax.classList.contains(A[i].a)) { ax.className = 'ax ' + A[i].a; ax.innerHTML = ZH[A[i].a] + ' <em></em>'; }
      var em = qs('em', ax); em.textContent = v; if (hop) { em.classList.remove('hop'); void em.offsetWidth; em.classList.add('hop'); }
    };
    // 那張的貼紙換成「剛洗好」（一張：貼在外面那一格；疊著的：貼在自己的封套上）
    var fresh = function (i) { var box = P.n > 1 ? sl[i] : wc, old = qs('.cnd:not(.fr)', box); if (old) old.remove(); if (!qs('.cnd.fr', box)) box.insertAdjacentHTML('beforeend', frHTML(ids[i])); };
    var pile = function (from) { sl.forEach(function (x, j) { x.classList.remove('s0', 's1', 's2', 's3', 'out'); x.classList.add(j < from ? 'out' : 's' + Math.min(3, j - from)); }); };
    var end = function (quick) {
      if (over) return; over = true; me.wz = null;
      var x = doneTx(t);
      for (var i = 0; i < n; i++) fresh(i);
      sl.splice(n).forEach(function (q) { q.remove(); });
      sl.forEach(function (q, i) { q.classList.remove('dt', 'wp', 's0', 's1', 's2', 's3', 'out'); q.removeAttribute('aria-hidden'); var c = qs('.lb-cv', q); if (c) { c.setAttribute('data-info', '1'); c.setAttribute('data-cid', ids[i]); } });
      row.className = 'tl-w ok' + (n > 1 ? ' st' : '') + (quick ? '' : ' shine');
      if (btn) btn.remove();
      if (w1 && x) w1.innerHTML = cutHTML(x.w1);
      if (n > 1) w2.innerHTML = '<span>' + esc(x.w2) + '</span>'; else { chip(0, A[0].n2, !quick); qs('span', w2).textContent = x.w2; }
      sfx('pop', { k: n > 1 ? Math.min(9, n + 3) : 5 }); if (n > 1) sfx('ding'); if (!quick) H.vibrate(n > 1 ? 25 : 15);
      me.busy = false; fit(me.el, true); after();
    };
    // 後面還有要講的（唱片壞了、錢不夠還沒洗的）：讓他看清楚一秒，再換那一列
    var after = function () {
      if (S !== me || !row.isConnected || me.leaving || rowKind(t) === 'done') return;
      H.after(function () {
        if (S !== me || !row.isConnected || me.leaving || me.busy) return;
        var d = D.createElement('div'); d.innerHTML = rowHTML(t); var nw = d.firstChild; if (!nw) return;
        row.replaceWith(nw); me.rowAt = Date.now(); if (!H.rm()) nw.classList.add('nxt'); fit(me.el, true);      // rowAt：同一個位置換成要花錢的鈕，手指還在原地接著點的不算
      }, 1000);
    };
    sfx('water');
    if (H.rm() || H.fast()) return end(true);
    me.wz = end; me.wzAt = Date.now();
    var at = function (ms, fn) { H.after(function () { if (S === me && !over && row.isConnected) fn(); }, ms); };
    if (btn) btn.classList.add('bye');
    row.classList.add('wash');                                        // settle.css：封套滑開、唱片轉、灰塵擦掉（0.16 秒起、半秒）
    at(660, function () { if (A[0].n1 !== A[0].n0) { chip(0, A[0].n1, true); sfx('pop', { k: 2 }); } });
    if (n < 2) return at(860, function () { end(false); });
    at(800, function () { chip(0, A[0].n2, true); fresh(0); qs('span', w2).textContent = U('washedSub'); sfx('pop', { k: 3 }); H.vibrate(10); });
    var step = Math.min(STEP, Math.floor((LAST - 1000) / (n - 1)));
    ids.forEach(function (id, i) {
      if (!i) return;
      var t0 = 1000 + (i - 1) * step;
      at(t0, function () { row.classList.remove('wash', 'fair'); row.classList.add('run'); pile(i); sl[i].classList.add('wp'); chip(i, A[i].n0); sfx('water', { q: .45, n: 1 }); });
      at(t0 + Math.round(step * .55), function () { fresh(i); chip(i, A[i].n2, true); sfx('pop', { k: Math.min(9, 3 + i) }); H.vibrate(10); });
    });
    at(1000 + (n - 1) * step, function () { end(false); });
  }

  // ------------------------------------------------------------------ 按黑鈕：看過了 → 交回 ui.js（客人轉身走、翻唱片）
  function next() {
    if (!S || S.leaving) return;
    S.leaving = true;
    var o = S.o, el = S.el, pk = qsa('.tl-pk .pk', el).map(function (n) { var b = n.getBoundingClientRect(); return { left: b.left, top: b.top, width: b.width, height: b.width }; }), shown = pk.length && (qs('.tl-pk', el).offsetHeight >= 20) ? pk : null;
    var w = qs('.tl-w[data-id]:not(.ok):not(.brk)', el); if (w) o.t.row = w.getAttribute('data-id');   // 這一頁講過要洗的那張（他沒洗）：回到來客畫面老闆不再講一次（ui.js flowItems）
    sfx('select');
    S = null;
    o.next({ el: el, peeks: shown });
  }
  function shake(n) { if (n && n.animate && !H.rm()) n.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 200 }); }
  function onClick(e) {
    if (!S) return;
    var b = e.target.closest && e.target.closest('[data-a]'), a = b && b.getAttribute('data-a'), real = e.isTrusted && !!e.detail;
    if (real && H.mash && H.mash(S.el)) { shake(S.el); return; }   // 從最後一手一路連點過來的：停一下再點才算
    if (a === 'next') return next();
    if (a === 'wear20') { if (b.disabled) return; H.wear20(S.t.got20); sfx('stamp'); b.disabled = true; b.textContent = (((C().v20 || {}).ui) || {}).worn || ''; return; }
    if (a === 'wash') {
      if (b.disabled) return;
      var hid = !!b.closest('.pre'); finishNow();                 // 還沒亮出來就點到＝只到齊
      if (hid) return; if (real && H.same && H.same(S.el, S.rowAt)) return H.stick(b);      // 從對決一路點同一個地方過來的（「點一下繼續 ▼」正好疊在洗片的鈕上）：不是要花錢
      return wash();
    }
    finishNow();
  }
  // 點空白：剩下的一次到齊，錢也不用再跑；正在洗的也直接洗好
  function finishNow() { if (!S) return; S.skip = true; finishAll(); if (S.wz && Date.now() - S.wzAt > 350) S.wz(true); }

  // o：{t: run.tally, p: run.pending（領獎｜升級｜null）, final：重新整理回來＝直接是最後的樣子, next(info)}
  function open(o) {
    var t = o.t, boss = !!t.boss || t.cls === 'boss';
    S = { t: t, o: o, el: null, final: !!o.final, busy: false, leaving: false, q: null, need: 0, wz: null, roll: false };
    var s = H.sheet(boss ? bossHTML(t, o) : smallHTML(t, o), 'tally' + (boss ? ' boss' : '') + (t.close ? ' cl' : ''));
    S.el = s;
    s.addEventListener('click', onClick);
    fit(s);
    // 開著的時候畫面變高變矮（網址列收放、轉向）：重排一次。這一頁不能捲，不重排會被黑鈕切掉
    var me0 = S, re = function () { if (S === me0 && s.isConnected) { fit(s, false, 0); if (H.tight) H.tight(); } else W.removeEventListener('resize', re); };
    W.addEventListener('resize', re);
    if (t.say) { H.say(t.say); if (H.tight) { H.tight(); [350, 900].forEach(function (ms) { H.after(function () { if (S === me0) H.tight(); }, ms); }); } }   // 泡泡縮到剛好：鏡頭停下來再量一次（人換了邊，折行會變）
    var known = (H.seenN() | 0) >= KNOW, quick = known || H.rm() || H.fast();
    if (S.final) { cashRun(cashEl(), t, true); if (t.lv) qs('.tl-xp', s) && qs('.tl-xp', s).classList.add('up'); var x = qs('.tl-xp .bar i', s); if (x && t.xp) x.style.width = pct(t.xp.to, t.xp.need) + '%'; qsa('.tl-b5 .c.top', s).forEach(function (n) { n.classList.add('on'); }); }
    else {
      qsa(boss ? '.tl-st,.tl-b5 .c,.tl-gv,.tl-row,.c1,.tl-deal,.tl-note,.tl-w,.tl-rec' : '.tl-st,.tl-h,.tl-b0,.tl-big,.tl-al,.tl-cl,.tl-xp,.tl-deal,.tl-note,.tl-w,.tl-rec,.tl-pk', s).forEach(function (n) { n.classList.add('pre'); });
      s.classList.add('rise');
      plan(boss ? bossPlan(t, quick) : smallPlan(t, quick)); play();
    }
    var me = S, g = qs('[data-a=next]', s); if (g) try { g.focus({ preventScroll: true }); } catch (_) {}
    H.auto(function () { if (S === me) next(); }, 500);
    return s;
  }

  W.DipLabSettle = {
    configure: function (host) { H = host || null; },
    make: make, note: note, bestOf: bestOf, countsOf: countsOf,
    // 還沒看過、而且真的是剛打完的那一位（在領獎／升級＝還是他；不然＝已經走到下一位）；試玩面板跳位之類留下來的舊資料不算
    due: function (r) { var t = r && r.tally, p = r && r.pending; return !!(t && !t.seen && (r.pos | 0) === (t.pos | 0) + (p && (p.type === 'reward' || p.type === 'level') ? 0 : 1)); },
    open: open,
    state: function () { return S ? { open: true, busy: S.busy, leaving: S.leaving, left: (S.q || []).filter(function (x) { return !x.done; }).length, need: S.need, boss: S.el.classList.contains('boss') } : null; }
  };
})();

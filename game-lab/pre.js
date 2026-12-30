/**
 * pre.js：開打前畫面（店主 2026-12-26「按唱盤台的時候 顯示開打前畫面 敵人資料 嗆聲台詞 還有這個選擇獎勵 還有挑戰…也可以選擇先不打」；規格 dev/v16/SPEC.md §1）
 *   點唱盤台、點站在那裡的客人、「就他了」、最下面「去唱盤台 ▸」都會先到這一頁：他是誰、兩個人的數字對照、他常出什麼、打贏要哪一樣、要不要挑戰，最下面「先不打」「開打 ▸」。
 *   這支只畫：數字從 engine preOf 拿、獎勵從 want.js（wantOf）拿、字在 content.js 的 C.v16.ui；進出、鏡頭、開打在 ui.js 的 SCREENS.pre。
 *   沒有 run.v16 的一趟（舊的、?v16=0、?v15=0、?v9=0）＝E.preOf 回 null＝這一頁不會出現，照原本的流程。
 *   v17（dev/v17/SPEC.md）：這一場多的（茶、海報、借來的、不能用的、他第一手放哪張）＝他的聲望旁邊「＋3」、數字下面一排小籤；P.x17 沒有＝一個字都不多
 *   ui.js 給：config({ content, head(spr, px)→HTML, relic(px)→HTML, axis(a)→'冷門', cover(id)→HTML })
 */
(function () {
  'use strict';
  var W = window, CFG = { content: null, head: null, relic: null };
  var ZH = { c: '經典', o: '冷門', h: '硬蕊' };
  function C() { var c = null; try { c = CFG.content ? CFG.content() : null; } catch (_) {} return c || W.DipLabContent || {}; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function V() { return C().v16 || {}; }
  function U(k, o) { var t = (V().ui || {})[k]; return typeof t === 'string' ? t.replace(/\{(\w+)\}/g, function (m, q) { return o && o[q] != null ? o[q] : m; }) : ''; }
  function WT() { return W.DipLabWant || null; }
  function mt(n) { return String(n == null ? '' : n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function ax(a) { return '<b class="ax" style="--bc:var(--' + esc(a) + ')">' + esc(ZH[a] || '') + '</b>'; }

  // ---- 嗆聲：同一趟裡同一個人第幾次來就換第幾句，每一趟從不同句開始（雜湊不用、一看就知道會輪） ----
  function taunt(r) {
    var o = r && r.order || [], id = o[r ? r.idx : 0], L = (V().taunt || {})[id]; if (!L || !L.length) return '';
    var k = 0; for (var i = 0; i < r.idx; i++) if (o[i] === id) k++;
    return L[(k + (r.runNo | 0)) % L.length];
  }
  function upSay(id) { return (V().upSay || {})[id] || ''; }
  function staySay(id) { return (V().staySay || {})[id] || ''; }

  // ---- 挑戰那一條的字 ----
  function upText(x) { return U({ hp: 'upHp', atk: 'upAtk', def: 'upDef' }[x.k], { n: x.n }); }
  function upGain(x) { return x.boss ? (x.cash ? U('bossCash', { n: mt(x.cash) }) : U('bossBoth')) : U('both'); }

  // ---- 獎勵那一塊：兩張小卡（點了只是選起來）／只有一樣＝一張寬的 ----
  //   up＝挑戰開著：配件不用再達成條件，那行小字改成「打贏就拿」
  function cell(x, i, on, up) {
    var w = WT(), sb = up && x.k === 'gear' ? U('gearSub') : w.sub(x);
    return '<button type="button" class="p16-c' + (on ? ' on' : '') + '" data-a="pick" data-want="' + i + '" aria-pressed="' + !!on + '" aria-label="' + esc(w.name(x) + '，' + sb) + '">' + w.pic(x) +
      '<span class="x"><b>' + esc(w.name(x)) + '</b><small>' + esc(sb) + '</small></span><i class="ck" aria-hidden="true"></i></button>';
  }
  function one(pic, t, s, gv) { return '<div class="p16-one' + (gv ? ' gv' : '') + '">' + pic + '<span class="x"><b>' + esc(t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + (gv ? '<small class="g">' + esc(gv.tx) + '</small>' : '') + '</span>' + (gv && CFG.cover ? CFG.cover(gv.id) : '') + '</div>'; }
  // 現在挑的是哪一張（沒挑過＝左邊；左邊沒有＝右邊）
  function pickOf(w) { return !w ? null : w.pick != null ? w.pick : w.l ? 0 : 1; }
  // o：{ ace 藏家那張王牌的 id（還沒有的才給；沒有送名盤的那一套）, give { id, tx } 打贏他會送的那張名盤（店主 2026-12-30：開打前看得到是哪張；封面點得到唱片資訊） }
  function prize(w, P, o) {
    var T = WT(); if (!T || !w) return '';
    var card = function (id) { return (C().cards || {})[id] || {}; };
    if (w.boss) {
      var up0 = P.up && P.up.on, ac = o.ace && card(o.ace).album ? U('bossAce', { album: card(o.ace).album }) : '', base = U(P.noGear ? 'bossSub0' : 'bossSub', { n: w.n || 3 });   // 挑戰開著：配件全有了的那一種＝照樣挑一樣，另外多給錢
      return '<div class="p16-ask one' + (up0 ? ' up' : '') + '"><h4>' + esc(U('boss')) + '</h4>' + one(T.pic({ k: 'crate' }), up0 && !P.up.cash ? U('bossBoth') : base, [up0 && P.up.cash ? upGain(P.up) : '', ac].filter(Boolean).join('，'), o.give) + '</div>';
    }
    if (!w.l || !w.r) { var x = w.l || w.r; if (!x) return ''; return '<div class="p16-ask one"><h4>' + esc(U('one')) + '</h4>' + one(T.pic(x), T.name(x), T.sub(x)) + '</div>'; }
    var pk = pickOf(w), up = !!(P.up && P.up.on);
    return '<div class="p16-ask' + (up ? ' up' : '') + (w.kept ? ' kept' : '') + '"><h4>' + esc(up ? U('both') : w.kept ? U('kept') : U('ask')) + '</h4><div class="p16-r">' +
      cell(w.l, 0, up || pk === 0, up) + '<i class="plus" aria-hidden="true">' + esc(U('plus')) + '</i>' + cell(w.r, 1, up || pk === 1, up) + '</div></div>';
  }

  // ---- 兩個人的數字：同一欄誰高誰粗 ----
  function vs(P) {
    var K = [['hp', U('hp'), ''], ['atk', U('atk'), U('atkSub')], ['def', U('def'), U('defSub')]], me = P.me, up = P.up && P.up.on ? P.up : null;
    var td = function (who, k) {
      var a = who === 'he' ? P[k] : me[k], b = who === 'he' ? me[k] : P[k], add = who !== 'he' ? 0 : (up && up.k === k ? up.n : 0) + (k === 'hp' && P.x17 && P.x17.up > 0 ? P.x17.up : 0), hot = add > 0;
      return '<span class="n' + (a < b ? ' lo' : '') + (hot ? ' hot' : '') + '" data-k="' + k + '">' + a + (who === 'me' && k === 'hp' ? '<small>/' + me.maxHp + '</small>' : '') + (hot ? '<em>＋' + add + '</em>' : '') + '</span>';
    };
    return '<div class="p16-vs"><i></i>' + K.map(function (q) { return '<span class="k">' + esc(q[1]) + (q[2] ? '<small>' + esc(q[2]) + '</small>' : '') + '</span>'; }).join('') +
      '<b class="w">' + esc(U('vs')) + '</b>' + K.map(function (q) { return td('he', q[0]); }).join('') +
      '<b class="w">' + esc(U('you')) + '</b>' + K.map(function (q) { return td('me', q[0]); }).join('') + '</div>';
  }
  function fillAx(t, a) { return esc(t).replace('{a}', ax(a)).replace('{b}', ax(a)); }
  function habit(P) {
    if (!P.main) return ''; var u = V().ui || {};
    return '<div class="p16-m"><span>' + fillAx(u.main || '', P.main) + '</span><span>' + fillAx((P.beat ? u.beat : u.beat0) || '', P.ctr).replace('{n}', P.beat) + '</span></div>';
  }
  // ---- v17 這一場多的：一樣一個小籤（最多就是上一站拿的那兩樣＋他第一手放哪張） ----
  function U7(k, o) { var t = ((C().v17 || {}).ui || {}).pre, s = t && t[k]; return typeof s === 'string' ? esc(s).replace(/\{(\w+)\}/g, function (m, q) { var v = o && o[q]; return v == null ? m : q === 'a' && ZH[v] ? ax(v) : esc(v); }) : ''; }
  function more(P) {
    var lk = P.look20 > 0 ? '<span class="c lk">' + esc((((C().v20 || {}).ui || {}).chip || '').replace('{n}', mt(P.look20))) + '</span>' : '', x = P.x17; if (!x) return lk ? '<div class="p16-x">' + lk + '</div>' : ''; var L = lk ? [lk] : [], cv = function (id) { return CFG.cover && (C().cards || {})[id] ? CFG.cover(id) : ''; }, al = function (id) { return ((C().cards || {})[id] || {}).album || ''; }, no = [];
    if (x.tip) L.push('<span class="c tp">' + cv(x.tip.id) + '<span>' + U7('tip', { album: al(x.tip.id) }) + '</span></span>');
    if (x.sg) { var W21 = ((C().v21 || {}).ui) || {}, f21 = ((W21.rack || {}).fx || {})[x.sg.k]; if (f21) L.push('<span class="c">' + esc(((W21.pre || {}).sg || '').replace('{x}', f21[0])).replace('{fx}', esc(f21[1]).replace('{n}', mt(x.sg.n)).replace('{a}', ax(x.sg.a))) + '</span>'); }
    if (x.star) Object.keys(x.star).forEach(function (a) { L.push('<span class="c">' + U7('star', { a: a, n: x.star[a] }) + '</span>'); });
    if (x.lend) { L.push('<span class="c">' + cv(x.lend.id) + '<span>' + U7('lend') + '</span></span>'); no.push(x.lend.dep); }
    (x.hold || []).forEach(function (id) { no.push(id); }); if (no.length) L.push('<span class="c no">' + no.map(cv).join('') + '<span>' + U7('no') + '</span></span>');
    if (x.star && x.pay < 1) L.push('<span class="c no">' + U7('pay') + '</span>');
    return L.length ? '<div class="p16-x">' + L.join('') + '</div>' : '';
  }
  function chal(P) {
    var x = P.up; if (!x) return '';
    return '<button type="button" class="p16-up' + (x.on ? ' on' : '') + '" data-a="up" role="switch" aria-checked="' + !!x.on + '"><i class="sw" aria-hidden="true"></i><span class="x"><b>' + esc(U('up')) + '<span class="g">' + esc(upGain(x)) + '</span></b><small>' + esc(upText(x)) + '</small></span></button>';
  }

  // ---- 整頁 ----  o：{ name, spr, tags [字…], line 名字下面那行, ace, give }
  function html(P, w, o) {
    return '<div class="p16-who"><span class="hd">' + (CFG.head ? CFG.head(o.spr, 48) : '') + '</span><div class="t"><b class="nm">' + esc(o.name) + '</b>' + (o.tags || []).map(function (t) { return '<span class="gtag">' + esc(t) + '</span>'; }).join('') +
      (o.line ? '<small>' + esc(o.line) + '</small>' : '') + '</div></div>' + vs(P) + habit(P) + more(P) + '<div class="p16-pz">' + prize(w, P, o) + '</div>' + chal(P) +
      '<div class="p16-f"><button type="button" class="lb-btn big key" data-a="stay">' + esc(U('stay')) + '</button><button type="button" class="lb-btn pri big key" data-a="fight" data-tut="pre-go">' + esc(U('fight')) + '</button></div>';
  }
  // 只換會變的那幾塊（開關挑戰、換一樣）：頭像、鈕不重畫
  function sync(box, P, w, o) {
    var put = function (sel, h) { var e = box.querySelector(sel); if (e && h) { var t = document.createElement('div'); t.innerHTML = h; e.parentNode.replaceChild(t.firstChild, e); } };
    put('.p16-vs', vs(P)); var z = box.querySelector('.p16-pz'); if (z) z.innerHTML = prize(w, P, o);
    var b = box.querySelector('.p16-up'); if (b && P.up) { b.classList.toggle('on', !!P.up.on); b.setAttribute('aria-checked', String(!!P.up.on)); }
  }
  // 矮螢幕放不下：先收說明小字，再收間距
  function fit(box, ok) { ['t1', 't2', 't3', 't4', 't5', 't6'].some(function (k) { if (ok()) return true; box.classList.add(k); return false; }); }

  // ---- 來客畫面最下面那一顆 ----  o：{ name, spr, again, late 他還沒走進來（傳說藏家） }
  function door(o) {
    return '<button type="button" class="lb-btn pri big wide key p16-go" data-a="go" data-tut="night-next"><span class="hd" aria-hidden="true">' + (CFG.head ? CFG.head(o.spr, 34) : '') + '</span><span class="x"><b>' + esc(U('go')) + '</b><small>' +
      esc(U(o.again ? 'again' : o.late ? 'late' : 'wait', { name: o.name })) + '</small></span></button>';
  }

  W.DipLabPre = { config: function (o) { for (var k in o || {}) CFG[k] = o[k]; }, U: U, html: html, sync: sync, fit: fit, door: door, taunt: taunt, upSay: upSay, staySay: staySay, upText: upText, upGain: upGain, pickOf: pickOf };
})();

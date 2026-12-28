/**
 * events17.js：每一場中間的補給、留下來的人、三張換一張、鎖起來的櫃子、店貓、調轉速、你來放（店主 2026-12-26 挑的十八樣；規格 dev/v17/SPEC.md）
 *   跟 events.js 同一張浮動面板（.ev16）：這支只畫、收手勢；拿到什麼、代價多少、對不對都在 engine（supOf／stayOf／triOf／lockOf／catOf／evOf，choose {type:'x17'}｜{type:'ev'}）。
 *   補給、留下來的人＝同一個版面：誰說了什麼 → 挑哪一張（或哪一樣）→「拿到」「代價」兩格 → 一顆鈕。做到一半關掉＝什麼都沒發生。
 *   ui.js 給 config：events.js 那一份以外多 person(id)→{ spr, name }、binName(b)、goBin(b)、sprite(spr, 姿勢, 第幾格)→圖的網址
 */
(function () {
  'use strict';
  var W = window, D = document, H = {}, S = null, MEM = {}, ZH = { c: '經典', o: '冷門', h: '硬蕊' }, ABC = ['c', 'o', 'h'];
  function K() { return W.DipLabEv.kit; }
  function C() { return (H.content && H.content()) || W.DipLabContent || {}; }
  function E() { return W.DipLabEngine; }
  function R() { return H.run ? H.run() : null; }
  function U() { return (C().v17 && C().v17.ui) || {}; }
  function esc(s) { return K().esc(s); }
  function mt(n) { return K().mt(n); }
  function card(id) { return (C().cards || {})[id] || null; }
  function sfx(n, o) { if (H.sfx) H.sfx(n, o); }
  function rm() { return !!(H.rm && H.rm()); }
  function ms(n) { return n / ((H.speed && H.speed()) || 1); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function at(p) { p = String(p); var o0 = U(); if (p.charAt(0) === '@') { p = p.slice(1); o0 = (C().v21 && C().v21.ui) || {}; } return p.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, o0); }   // '@…'＝v21 那一份字
  // T('sup.tea.get', {hp:4})：跳脫好的字；{a}＝那一派的色塊
  function T(p, o) { var s = at(p); return typeof s === 'string' ? F(s, o) : ''; }
  function F(s, o) { return esc(s).replace(/\{(\w+)\}/g, function (m, k) { var v = o && o[k]; return v == null ? m : k === 'a' && ZH[v] ? K().ax(v) : esc(typeof v === 'number' ? mt(v) : v); }); }
  function icon(k, cls) { return W.DipLabIcons ? W.DipLabIcons.svg(k, cls) : ''; }
  // 這一趟裡這張現在的樣子（加過的星、片況都算）：{ a 最高那一派, n 幾星 }
  function top(id) { var r = R(), c = (r && E().raw17 && r.bag.indexOf(id) >= 0 ? E().raw17(r, C(), id) : card(id)) || {}, a = ABC.reduce(function (x, y) { return (c[y] | 0) > (c[x] | 0) ? y : x; }, 'c'); return { a: a, n: c[a] | 0 }; }
  function by(L, k) { return L.slice().sort(function (x, y) { var a = top(x), b = top(y); return k * (b.n - a.n) || (a.a < b.a ? -1 : a.a > b.a ? 1 : 0) || (x < y ? -1 : 1); }); }

  // ================================================================ 共用的幾塊
  var V21W = { rack: 'singlesOf', bench: 'benchOf', caps: 'capsOf' };
  function get() {
    var q = S.q, r = R(), c = C(), L = q.w === 'sup' ? E().supOf(r, c) : q.w === 'stay' ? E().stayOf(r, c) : q.w === 'ev' ? E().evOf(r, c) : null;
    if (L) { for (var i = 0; i < L.length; i++) if (L[i].i === q.i) return L[i]; return null; }
    if (V21W[q.w]) return E()[V21W[q.w]](r, c);
    return q.w === 'tri' ? E().triOf(r, c) : q.w === 'lock' ? E().lockOf(r) : q.w === 'cat' ? E().catOf(r) : null;
  }
  function act(x, quiet) {
    if (!S) return null; var q = S.q, r = H.choose(Object.assign(V21W[q.w] ? { type: 'x21' } : q.w === 'ev' ? { type: 'ev', i: q.i } : q.i != null ? { type: 'x17', w: q.w, i: q.i } : { type: 'x17', w: q.w }, x || {}));
    if (!r || !r.ok) { if (!quiet) { console.warn('[events17]', q.w, x, r && r.error); draw(); } return null; }
    return r;
  }
  // 結果已經算好、正在演（拋、比一手、換、開鎖）：這時候關掉就看不到結果 → ✕ 先收起來，點店裡也不收（ui.js evAway 問 busy）；演完 draw() 會畫回來
  function hold() { S.busy = S.lock = true; var x = S.el.querySelector('.hd .x'); if (x) { x.removeAttribute('data-a'); x.style.visibility = 'hidden'; } }
  function memo(k) { var r = R() || {}, id = [r.seedKey, r.runNo, r.pos].join('#'), m = MEM[k]; return m && m.id === id ? m : (MEM[k] = { id: id, n: 0 }); }   // 關掉再打開也記得的（這一位客人為止）
  function btn(a, label, o) { return K().btn(a, label, o); }
  function foot(a) { return K().foot(a); }
  // 鈕上、選項上看不出來的才寫，一行就好（店主 2026-12-28「不用寫拿到跟代價吧 這種簡單的事情不用特別佔版面寫」）：g 會拿到什麼、p 要付什麼（橘字）；沒有要寫的給 ''
  function gp(g, p) { return '<p class="e17-gp">' + (g ? '<b>' + g + '</b>' : '') + (p ? '<b class="p">' + p + '</b>' : '') + '</p>'; }
  function row(ids, o) { o = o || {}; return '<div class="e16-row sc e17-pk">' + ids.map(function (id) { var c = card(id); return K().pick(id, { sel: 1, on: S.sel === id, off: o.off && o.off(id), more: (o.more ? o.more(id) : H.stars && c ? H.stars(c) : '') }); }).join('') + '</div>'; }
  // 三樣挑一樣：[{ v, pic, t, s }]
  function ops(L) { return '<div class="e17-op n' + L.length + '">' + L.map(function (x) { return '<button type="button" class="' + (S.sel === x.v ? 'on' : '') + '" data-sel="' + esc(x.v) + '" aria-pressed="' + (S.sel === x.v) + '">' + x.pic + '<b>' + x.t + '</b>' + (x.s ? '<small>' + x.s + '</small>' : '') + '</button>'; }).join('') + '</div>'; }
  function mini(id, more) { var c = card(id); return c ? '<span class="e17-mi">' + K().cover(id) + '<span class="tx"><span class="nm">' + esc(c.album) + '</span>' + (more ? '<em>' + more + '</em>' : '') + '</span></span>' : ''; }
  function end(pic, t, sub, chips) { return '<div class="e16-d ok">' + (pic ? '<div class="pi">' + pic + '</div>' : '') + '<b class="t">' + t + '</b>' + (sub ? '<p>' + sub + '</p>' : '') + (chips ? '<div class="gs">' + chips + '</div>' : '') + '</div>' + foot([btn('back', at('back'), { pri: true, cls: 'wide' })]); }
  function chip(cls, t) { return '<span class="e16-g ' + cls + '">' + t + '</span>'; }
  function alb(id) { return (card(id) || {}).album || ''; }
  function go(k, on, o) { return foot([btn('no', at('no')), btn('go', on ? K().fill(at(k), o) : at(S.one ? 'pickOne' : 'pick'), { pri: true, off: !on })]); }

  // ================================================================ 補給
  var WHO = { review: 'writer', give: 'student' };
  function face(k) { return H.head ? H.head(WHO[k] && W.DipLabChars ? W.DipLabChars.npc(WHO[k]) : 'owner', 40) : ''; }
  var SUP = {
    tea: function (e) { return gp(T('sup.tea.get', e), T('sup.tea.pay', e)) + foot([btn('no', at('no')), btn('go', at('sup.tea.go'), { pri: true })]); },
    pocket: function (e) {
      S.one = true; return ops(e.o.map(function (k) { return { v: k, pic: icon(k), t: esc(at('pk.' + k)[0]), s: F(at('pk.' + k)[1], { n: e.brush }).replace(/^(這一手|剛打完的)/, '$1<wbr>') }; })) +
        foot([btn('no', at('no')), btn('go', !e.can ? at('poor') : S.sel ? K().fill(at('sup.pocket.go'), { n: mt(e.price) }) : at('pickOne'), { pri: true, off: !S.sel || !e.can })]);
    },
    sleeve: function (e) { return list('sleeve', by(e.ids, 1)) + gp(T('sup.sleeve.get', { n: e.n }), T('sup.sleeve.pay')) + mini(e.d, cnd(e.from) + '<i class="ar">→</i>' + cnd(e.to)) + go('sup.sleeve.go', S.sel); },
    copy: function (e) {
      var p = S.sel ? e.p[S.sel] : 0, can = !!R() && R().money >= p; return list('copy', by(e.ids, 1), { more: function (id) { return stars(id) + '<i class="pr">$' + mt(e.p[id]) + '</i>'; } }) +
        foot([btn('no', at('no')), btn('go', !S.sel ? at('pick') : can ? K().fill(at('sup.copy.go'), { n: mt(p) }) : at('poor'), { pri: true, off: !S.sel || !can })]);
    },
    review: function (e) { var t = S.sel ? top(S.sel) : null; return list('review', by(e.ids, 1)) + gp(t ? T('sup.review.get', { a: t.a, n: t.n, m: Math.min(7, t.n + e.n) }) : T('sup.review.get0', { n: e.n }), T('sup.review.pay')) + go('sup.review.go', S.sel); },
    reissue: function (e) { var t = S.sel ? top(S.sel) : null; return list('reissue', by(e.ids, 1)) + gp(t ? T('sup.reissue.get', { n: t.n, m: Math.min(7, t.n + e.n) }) : T('sup.reissue.get0', { n: e.n }), T('sup.reissue.pay', e)) + go('sup.reissue.go', S.sel); },
    give: function (e) { return list('give', by(e.ids, -1)) + gp(T('sup.give.get', e)) + go('sup.give.go', S.sel); },
    polish: function (e) {
      if (!e.id) return list('polish', by(e.ids, 1)) + go('sup.polish.go', S.sel);
      var risk = at('sup.polish.risk') || [], c = card(e.id);
      return '<div class="e17-po"><span class="cv">' + K().cover(e.id) + '<i class="sh"></i></span><div class="x"><b>' + esc(c.album) + '</b><span class="nw">' + T('sup.polish.now', { n: e.add }) + '</span><span>' + cnd(e.g) + '</span></div></div>' +
        (e.more ? '<p class="e17-gp"><u class="rk r' + Math.min(2, e.n) + '">' + esc(risk[Math.min(risk.length - 1, e.n)] || '') + '</u></p>' : '') +
        foot([btn('stop', at('sup.polish.stop'), { pri: !e.more, cls: e.more ? '' : 'wide' })].concat(e.more ? [btn('toss', at('sup.polish.more'), { pri: true })] : []));
    },
    rescue: function (e) {
      if (!S.sel && e.ids.length === 1) S.sel = e.ids[0];
      return (e.ids.length > 1 ? '<h4>' + T('sup.rescue.pick') + '</h4>' : '') + '<div class="e16-row n3 e17-pk">' + e.ids.map(function (id) { var s = e.s[id], c = Object.assign({}, card(id), s); return K().pick(id, { sel: 1, on: S.sel === id, more: (H.stars ? H.stars(c) : '') + '<em class="cd">' + cnd(e.g) + '</em>' }); }).join('') + '</div>' + go('sup.rescue.go', S.sel);
    },
    poster: function (e) {
      S.one = true; return ops(ABC.filter(function (a) { return e.o[a] > 0; }).map(function (a) { return { v: a, pic: '<span class="po k-' + a + '">' + icon('poster') + '</span>', t: K().ax(a), s: T('sup.poster.have', { n: e.o[a] }) }; })) + gp(S.sel ? T('sup.poster.get', { a: S.sel, n: e.n }) : T('sup.poster.get0', { n: e.n }), T('sup.poster.pay')) + go('sup.poster.go', S.sel);
    },
    borrow: function (e) {
      return '<div class="e16-row n3 e17-pk">' + e.o.map(function (id) { return K().pick(id, { sel: 1, on: S.sel === id, more: st(id) }); }).join('') + '</div>' + gp('', T('sup.borrow.pay')) + mini(e.d, st(e.d)) + go('sup.borrow.go', S.sel);
    },
    decor: function (e) {
      S.one = true; return ops(e.o.map(function (k) { return { v: k, pic: icon(k), t: esc(at('decor.' + k)[0]), s: F(at('decor.' + k)[1], { n: e[k] }) }; })) + gp('', T('sup.decor.pay', { n: e.max })) + go('sup.decor.go', S.sel);
    }
  };
  function stars(id) { var c = card(id); return H.stars && c ? H.stars(c) : ''; }
  function st(id) { var t = top(id); return '<span class="e17-st">' + T('st', t) + '</span>'; }
  function cnd(g) { return H.cond ? H.cond(g) : ''; }
  function list(k, ids, o) { return '<h4>' + T('sup.' + k + '.pick') + '</h4>' + row(ids, o); }
  // 拿好了
  function supEnd(e) {
    var k = e.k, g = e.got || {}, p = 'sup.' + k + '.', t = T(p + 'got'), sub = '', pic = '', ch = '';
    if (k === 'tea') { pic = icon('tea', 'big'); sub = T(p + 'gotSub', g); ch = chip('hp', T('hp', { n: g.hp })); }
    else if (k === 'pocket') { pic = icon(g.pick, 'big'); t = T(p + 'got', { x: at('pk.' + g.pick)[0] }); sub = F(at('pk.' + g.pick)[1], { n: C().v17.sup.pocket.brush }); }
    else if (k === 'sleeve') { pic = K().cover(g.id); sub = T(p + 'gotSub', { album: alb(g.id), n: g.n }); }
    else if (k === 'copy') { pic = K().cover(g.id); sub = T(p + 'gotSub'); }
    else if (k === 'review') { pic = K().cover(g.id); sub = T(p + 'gotSub', { album: alb(g.id), a: g.a, m: top(g.id).n }); }
    else if (k === 'reissue') { pic = K().cover(g.id); sub = T(p + 'gotSub', { hp: -g.hp }); ch = chip('', T('st', { a: 'c', n: g.to })); }
    else if (k === 'give') { pic = K().cover(g.gave); sub = T(p + 'gotSub', { album: alb(g.gave) }); ch = T(p + 'get', { max: g.max, hp: g.hp }).split('，').slice(0, g.hp > 0 ? 2 : 1).map(function (x) { return chip('hp', x); }).join(''); }
    else if (k === 'polish') { pic = K().cover(g.id); var q = E().condOf && R().bag.indexOf(g.id) >= 0 ? E().condOf(R(), g.id) : null; if (g.bust) { t = T(p + 'bust'); sub = T(p + (g.lost ? 'bustSub' : 'bustSub0'), { g: q ? H.condZh(q.k) : '' }); } else { t = T(p + 'got', { n: g.add }); sub = T(p + 'gotSub', { album: alb(g.id), a: g.a, m: top(g.id).n }); } }
    else if (k === 'rescue') { pic = K().cover(g.id); sub = T(p + 'gotSub', { album: alb(g.id) }); }
    else if (k === 'poster') { pic = '<span class="po big k-' + g.a + '">' + icon('poster', 'big') + '</span>'; sub = T(p + 'gotSub', g); }
    else if (k === 'borrow') { pic = K().cover(g.id); sub = T(p + 'gotSub'); }
    else if (k === 'decor') { pic = icon(g.pick, 'big'); t = T(p + 'got', { x: at('decor.' + g.pick)[0] }); sub = T(p + 'gotSub', { fx: K().fill(at('decor.' + g.pick)[1], { n: mt(C().v17.sup.decor[g.pick]) }) }); }
    return end(pic, t, sub, ch);
  }
  function supBody(e) { if (e.st === 2) return supEnd(e); return K().says(face(e.k), T('sup.' + e.k + '.say')) + SUP[e.k](e); }
  function supGo() {
    var e = S.e, x = { tea: {}, pocket: { pick: S.sel }, decor: { pick: S.sel }, poster: { a: S.sel }, polish: { act: 'toss', id: S.sel } }[e.k] || { id: S.sel };
    if (e.k === 'polish') return toss(x);
    if (!act(x)) return; sfx({ tea: 'water', pocket: 'pocket', sleeve: 'pocket', copy: 'crate', review: 'ding', reissue: 'ding', give: 'pop', rescue: 'needle', poster: 'slam', borrow: 'crate', decor: 'slam' }[e.k] || 'ding'); draw();
  }
  // 拋一次：先演一下（唱片轉、灰飛起來），再看有沒有拋過頭
  function toss(x) {
    if (S.busy) return; var h0 = S.el.offsetHeight; if (!act(x || { act: 'toss' })) return; var n = get(), bad = n && n.st === 2 && n.got && n.got.bust; hold();
    if (!S.el.querySelector('.e17-po')) { var g = n && n.st === 2 ? { id: n.got.id, g: '', add: 0 } : n, k = S.el.querySelector('.e16'); k.innerHTML = K().says(face('polish'), T('sup.polish.say')) + '<div class="e17-po"><span class="cv">' + K().cover(g.id) + '<i class="sh"></i></span><div class="x"><b>' + esc(alb(g.id)) + '</b></div></div>'; }
    var p = S.el.querySelector('.e17-po'); S.el.style.minHeight = h0 + 'px'; p.classList.add('go'); sfx('water');
    later(function () { S.busy = false; sfx(bad ? 'hurt' : 'ding'); draw(); }, rm() ? 200 : 760);
  }

  // ================================================================ 手下敗將留下來
  function sayStay(e) { var L = at('stay.say.' + e.id) || [''], r = R() || {}; return L[((r.round | 0) + (e.pos | 0)) % L.length] || ''; }
  var STAY = {
    sell: function (e) { return K().rec(e.card, { cnd: e.cnd, full: e.full }) + foot([btn('no', at('no')), btn('go', e.own ? at('stay.sell.own') : e.can ? K().fill(at('stay.sell.go'), { n: mt(e.p) }) : at('poor'), { pri: true, off: !e.can || e.own })]); },
    tip: function (e) { return e.can ? foot([btn('no', at('no')), btn('go', at('stay.tip.go'), { pri: true })]) : '<p class="e17-nt">' + T('stay.tip.later') + '</p>' + foot([btn('no', at('back'), { pri: true, cls: 'wide' })]); },
    wash: function (e) { return foot([btn('no', at('no')), btn('go', at(e.win.wash ? 'stay.wash.go' : 'stay.wash.cash'), { pri: true })]); },
    dare: function (e) {
      if (e.own) return '<p class="e17-nt">' + T('stay.dare.own') + '</p>' + foot([btn('no', at('back'), { pri: true, cls: 'wide' })]);
      if (!e.can) return K().rec(e.card, {}) + '<p class="e17-nt">' + T('stay.dare.poor', { n: R().hp }) + '</p>' + foot([btn('no', at('back'), { pri: true, cls: 'wide' })]);
      return K().rec(e.card, {}) + '<div class="e17-ln"><span>' + T('stay.dare.hint', { a: e.a }) + '</span><span class="w">' + T('stay.dare.lose', { n: e.lose }) + '</span></div><div class="e17-3">' + ABC.map(function (a) { return '<button type="button" data-a3="' + a + '" style="--bc:var(--' + a + ')">' + ZH[a] + '</button>'; }).join('') + '</div>';
    },
    buy: function (e) { if (!e.ids.length) return '<p class="e17-nt">' + T('stay.buy.none') + '</p>' + foot([btn('no', at('back'), { pri: true, cls: 'wide' })]); return '<h4>' + T('stay.buy.pick') + (e.no && e.no.length ? '<small>' + T('stay.buy.mine') + '</small>' : '') + '</h4>' + row(by(e.ids, 1), { more: function (id) { return stars(id) + '<i class="pr">$' + mt(e.earn[id]) + '</i>'; } }) + foot([btn('no', at('no')), btn('go', S.sel ? K().fill(at('stay.buy.go'), { n: mt(e.earn[S.sel]) }) : at('pick'), { pri: true, off: !S.sel })]); },
    sign: function (e) { if (!e.ids.length) return '<p class="e17-nt">' + T('stay.sign.none') + '</p>' + foot([btn('no', at('back'), { pri: true, cls: 'wide' })]); return '<h4>' + T('stay.sign.pick') + '</h4>' + row(by(e.ids, 1)) + go('stay.sign.go', S.sel); }
  };
  function stayEnd(e) {
    var g = e.got || {}, k = e.k, p = 'stay.' + k + '.';
    if (k === 'sell') return end(K().cover(g.id), T(p + 'got'), T('bag'));
    if (k === 'tip') return end(K().cover(g.id), T(p + 'got'), '《' + esc(alb(g.id)) + '》');
    if (k === 'wash') return g.wash ? end(icon('wash', 'big'), T(p + 'got'), T(p + 'gotSub')) : end('', T(p + 'gotCash'), '', chip('mo', T('cash', { n: g.cash })));
    if (k === 'buy') return end(K().cover(g.sold), T(p + 'got'), '', chip('mo', T('cash', { n: g.cash })));
    if (k === 'sign') return end(K().cover(g.sign), T(p + 'got'), T(p + 'gotSub', { album: alb(g.sign) }));
    if (k === 'dare') return g.win ? end(K().cover(g.id), T(p + 'win', { a: g.a }), T(p + 'winSub', { album: alb(g.id) })) : g.tie ? end('', T(p + 'tie', { a: g.a }), T(p + 'tieSub')) : end('', T(p + 'bad', { a: g.a }), T(p + 'badSub', { n: -g.hp }));
    return end('', '', '');
  }
  function stayBody(e) {
    if (e.st === 2 && e.got) return stayEnd(e); var t = e.k === 'wash' && !e.win.wash ? at('stay.cashSay') : sayStay(e);
    return K().says(H.head ? H.head(H.person(e.id).spr, 40) : '', esc(t)) + STAY[e.k](e);
  }
  function stayGo() { var e = S.e, x = e.k === 'sell' ? { act: 'buy' } : e.k === 'buy' || e.k === 'sign' ? { id: S.sel } : {}; if (!act(x)) return; sfx({ sell: 'crate', tip: 'readHit', wash: 'water', buy: 'coin', sign: 'ding' }[e.k]); draw(); }
  function dare(a) {
    if (S.busy || !act({ a: a })) return; var g = (get() || {}).got || {}, b = S.el.querySelector('[data-a3="' + a + '"]'); hold(); if (b) b.classList.add('on'); sfx('slam');
    later(function () { S.busy = false; sfx(g.win ? 'win' : g.tie ? 'tick' : 'hurt'); draw(); }, 420);
  }

  // ================================================================ 三張換一張
  function triBody(e) {
    if (e.got) { if (S.fresh) { var t = top(e.got.id); return end(K().cover(e.got.id), T('tri.got'), '《' + esc(alb(e.got.id)) + '》', chip('', T('st', t))); } return K().says(H.head('owner', 40), T('tri.done')) + foot([btn('back', at('back'), { pri: true, cls: 'wide' })]); }
    var ns = Object.keys(e.by).filter(function (n) { return e.by[n].length >= 3; }).sort(function (a, b) { return b - a; });
    if (!e.can) return K().says(H.head('owner', 40), T(ns.length ? 'tri.room' : 'tri.none')) + foot([btn('back', at('back'), { pri: true, cls: 'wide' })]);
    S.ids = S.ids.filter(function (id) { return ns.some(function (n) { return e.by[n].indexOf(id) >= 0; }); });
    var n0 = S.ids.length ? ns.filter(function (n) { return e.by[n].indexOf(S.ids[0]) >= 0; })[0] : null, Q = S.ids.length === 3 ? E().triLook(R(), C(), S.ids) : null;
    var tip = Q ? T(Q.a ? 'tri.look' : 'tri.any', { n: Q.n, a: Q.a }) : n0 ? T('tri.left', { n: 3 - S.ids.length, s: +n0 }) : '';
    return (S.ids.length ? '' : '<p class="e17-nt l">' + T('tri.say') + '</p>') + '<div class="e17-tr">' + [0, 1, 2].map(function (i) { var id = S.ids[i]; return '<button type="button" class="sl" data-off="' + (id ? esc(id) : '') + '"' + (id ? '' : ' disabled') + '>' + (id ? K().cover(id) + bd(id) : '') + '</button>'; }).join('') + '<i class="ar">→</i><span class="out" style="--bc:var(--' + (Q && Q.a ? Q.a : 'ink') + ')">' + (n0 ? +n0 + 1 : '?') + '</span></div><div class="e17-ln mid"><span>' + tip + '</span></div>' +
      '<div class="e17-gd">' + ns.map(function (n) { return by(e.by[n], 1).map(function (id) { var on = S.ids.indexOf(id) >= 0; return '<button type="button" class="' + (on ? 'in' : n0 && n !== n0 ? 'dim' : '') + '" data-tri="' + esc(id) + '" aria-label="' + esc(alb(id) + K().tagTx(id)) + '" aria-pressed="' + on + '">' + K().cover(id) + bd(id) + '</button>'; }).join(''); }).join('') + '</div>' + foot([btn('no', at('no')), btn('go', at('tri.go'), { pri: true, off: !Q })]);
  }
  function bd(id) { var t = top(id); return '<em style="--bc:var(--' + t.a + ')">' + t.n + '</em>'; }
  function triTap(id) {
    var i = S.ids.indexOf(id), e = S.e, n = function (x) { return Object.keys(e.by).filter(function (k) { return e.by[k].indexOf(x) >= 0; })[0]; };
    if (i >= 0) { S.ids.splice(i, 1); sfx('tick'); return draw(); }
    if (S.ids.length && n(S.ids[0]) !== n(id)) S.ids = []; else if (S.ids.length >= 3) return; S.ids.push(id); sfx('select'); draw();
  }
  function triGo() {
    if (S.busy || !act({ ids: S.ids.slice() })) return; hold(); S.fresh = true; sfx('crate'); var p = S.el.querySelector('.e17-tr'); if (p) p.classList.add('go');
    later(function () { S.busy = false; sfx('ding'); draw(); }, rm() ? 120 : 480);
  }

  // ================================================================ 鎖起來的櫃子：三個數字轉對了就自己打開
  function lockBody(e) {
    if (e.open) return end(K().cover(e.id), T('lock.got'), T('lock.gotSub', { album: alb(e.id) }));
    var V = MEM.lk && MEM.lk.id === e.id ? MEM.lk.v : (MEM.lk = { id: e.id, v: [0, 0, 0] }).v; S.V = V;
    return '<div class="e17-lk"><div class="cab">' + K().cover(e.id) + '<i class="dr"></i></div><div class="r"><p>' + T('lock.say') + '</p><div class="dg">' + V.map(function (v, i) { return e.q[i] ? '<button type="button" data-dg="' + i + '" aria-label="' + T('lock.no', { i: i + 1 }) + '"><b>' + v + '</b></button>' : '<span class="no"><b>?</b></span>'; }).join('') + '</div></div></div><div class="e17-cl">' +
      e.q.map(function (q, i) {
        if (!q) return '<div class="no"><b>' + T('lock.no', { i: i + 1 }) + '</b><span>' + T('lock.wait', { i: i + 1 }) + '</span></div>';
        if (!q.id) return '<div><b>' + T('lock.no', { i: i + 1 }) + '</b><span class="yr">' + T('lock.digit', { d: q.d }) + '</span></div>';
        var c = card(q.id), y = c.year | 0, w = q.d != null ? '<span class="yr">' + String(y).slice(0, 3) + '<u>' + (y % 10) + '</u></span>' : '<span>' + (q.bag ? T('lock.own') : T('lock.bin', { bin: H.binName(q.b) })) + '</span>';
        return '<button type="button" data-cl="' + i + '"><b>' + T('lock.no', { i: i + 1 }) + '</b>' + K().cover(q.id) + w + '</button>';
      }).join('') + '</div>' + '<p class="e17-nt">' + T(e.q.some(function (q) { return q && q.id && q.d == null; }) ? 'lock.q' : 'lock.till') + '</p>';
  }
  function lockWire() {
    [].forEach.call(S.el.querySelectorAll('[data-dg]'), function (b) {
      var i = +b.getAttribute('data-dg'), v0 = 0, box = b.firstChild, set = function (v) { v = ((v % 10) + 10) % 10; if (v === S.V[i] || S.busy) return; S.V[i] = v; box.textContent = v; sfx('tick'); lockTry(); };
      drag(b, { down: function () { v0 = S.V[i]; }, move: function (q) { if (Math.abs(q.dy) > 8) set(v0 - Math.round(q.dy / 24)); }, up: function (q) { if (!q.cancel && Math.abs(q.dy) <= 8) { var r = b.getBoundingClientRect(); set(S.V[i] + (q.cy < r.top + r.height / 2 ? 1 : -1)); } } });
    });
  }
  function lockTry() {
    var e = S.e; if (!e || !e.q.every(Boolean) || !act({ act: 'open', code: S.V.slice() }, true)) return;
    hold(); sfx('ding'); var k = S.el.querySelector('.e17-lk'); if (k) k.classList.add('open'); later(function () { sfx('win'); }, 420); later(function () { S.busy = false; draw(); }, rm() ? 300 : 1250);
  }
  function clue(i) { var q = S.e.q[i]; if (!q || !q.id) return; if (q.bag || q.d != null) { H.info(q.id); return; } H.goBin(q.b, q.id); }

  // ================================================================ 把貓養熟：罐罐點一下、梳毛摸頭在牠身上慢慢滑；太快牠會生氣
  // 正面坐著的橘貓（40×32 格）：先把整隻往外擴一格畫成深色外框，再上色
  function paintCat(g, o) {
    var Q = { l: '#4a2509', o: '#e8963f', d: '#b9651f', w: '#fbeedb', p: '#f0a0a0', k: '#2c6e3a', b: '#191919' }, P = [];
    function put(x, y, w, h, c) { g.fillStyle = Q[c]; g.fillRect(x, y, w, h); }
    function oval(cx, cy, rx, ry, c) { for (var y = Math.floor(cy - ry); y <= cy + ry; y++) for (var x = Math.floor(cx - rx); x <= cx + rx; x++) { var u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry; if (u * u + v * v <= 1) P.push([x, y, c]); } }
    function box(x, y, w, h, c) { for (var b = y; b < y + h; b++) for (var a = x; a < x + w; a++) P.push([a, b, c]); }
    var t = o.tail ? 1 : 0; box(31, 27, 4, 3, 'o'); box(34, 23 - t, 3, 6, 'o'); box(35 + t, 18 - t, 3, 6, 'o'); box(35 + t, 17 - t, 3, 3, 'd');
    oval(20, 25, 12, 6.6, 'o'); oval(20, 26, 5, 5, 'w'); oval(15, 30, 3.4, 1.9, 'w'); oval(25, 30, 3.4, 1.9, 'w');
    for (var k = 0; k < 6; k++) { box(9 + (o.mad ? -1 : 0), 2 + k + (o.mad ? 3 : 0), k + 1, 1, 'o'); box(30 - k + (o.mad ? 1 : 0), 2 + k + (o.mad ? 3 : 0), k + 1, 1, 'o'); }
    oval(20, 13, 12, 8.6, 'o'); g.clearRect(0, 0, 40, 32); P.forEach(function (q) { put(q[0] - 1, q[1] - 1, 3, 3, 'l'); }); P.forEach(function (q) { put(q[0], q[1], 1, 1, q[2]); });
    if (!o.mad) { put(10, 5, 2, 2, 'p'); put(28, 5, 2, 2, 'p'); }
    [[17, 5, 1, 4], [19, 4, 2, 5], [22, 5, 1, 4], [9, 12, 2, 1], [9, 15, 2, 1], [29, 12, 2, 1], [29, 15, 2, 1], [10, 23, 3, 1], [27, 23, 3, 1], [9, 26, 3, 1], [28, 26, 3, 1]].forEach(function (r) { put(r[0], r[1], r[2], r[3], 'd'); });
    put(16, 16, 8, 3, 'w'); put(17, 19, 6, 1, 'w'); put(19, 15, 2, 2, 'p'); put(18, 18, 1, 1, 'l'); put(21, 18, 1, 1, 'l'); put(19, 17, 2, 1, 'l');
    [13, 24].forEach(function (x) {
      if (o.shut) { put(x, 13, 3, 1, 'l'); put(x - 1, 12, 1, 1, 'l'); put(x + 3, 12, 1, 1, 'l'); return; }
      put(x - 1, 11, 4, 4, 'k'); put(x, 11 + (o.mad ? 1 : 0), 2, 4 - (o.mad ? 1 : 0), 'b'); put(x, 11 + (o.mad ? 1 : 0), 1, 1, 'w'); if (o.mad) put(x - 1, 11, 4, 1, 'l');
    });
    [[3, 14], [3, 17], [33, 14], [33, 17]].forEach(function (r) { put(r[0], r[1], 4, 1, 'w'); });
  }
  var TOOLS = ['can', 'brush', 'pet'];
  function catBody(e) {
    if (e.gift) return '<p class="e17-nt l"><b>' + T('cat.gift') + '</b></p>' + K().rec(e.gift.id, { cnd: e.gift.cnd }) + foot([btn('leave', at('cat.leave')), btn('take', at('cat.take'), { pri: true })]);
    var lv = at('cat.lv') || [], free = TOOLS.filter(function (k) { return !e.did[k] && !e.mad && (k !== 'can' || e.ok); }); if (free.indexOf(S.tool) < 0) S.tool = free[0] || null;
    return '<div class="e17-lv"><span>' + esc(lv[e.lv] || '') + '</span><div class="ba"><i style="width:' + Math.min(100, e.n) + '%"></i>' + e.at.slice(0, 2).map(function (n) { return '<u style="left:' + n + '%"></u>'; }).join('') + '</div></div><div class="e17-cat"><canvas width="40" height="32"></canvas></div>' +
      '<p class="e17-nt">' + (e.mad ? T('cat.mad') : !free.length ? T('cat.full') : e.block ? T('cat.block') : '') + '</p><div class="e17-tl">' + TOOLS.map(function (k) { return '<button type="button" class="lb-btn key' + (S.tool === k ? ' on' : '') + '" data-tool="' + k + '"' + (free.indexOf(k) < 0 ? ' disabled' : '') + '>' + T('cat.' + k, { n: e.can }) + '</button>'; }).join('') + '</div>';
  }
  function catWire(e) {
    var box = S.el.querySelector('.e17-cat'); if (!box) return; var cv = box.firstChild, g = cv.getContext('2d'), n = 0, path = 0, need = 190, A = { shut: S.shut | 0, mad: e.mad ? 99 : 0 };
    var paint = function () { paintCat(g, { shut: A.shut > 0 && !A.mad, mad: A.mad > 0, tail: Math.floor(n / (A.mad ? 1 : 5)) % 2 }); }; S.cat = A; paint();
    every(function () { n++; if (A.mad && A.mad < 99) A.mad--; if (A.shut > 0) A.shut--; else if (n % 19 === 7) A.shut = 1; paint(); }, 170);
    var bob = function (c) { box.classList.remove('bob', 'bad'); void box.offsetWidth; box.classList.add(c); };
    var ok = function (k, x, y) { var lv = S.e.lv; if (!act({ act: k })) return; var v = get(); S.shut = 5; if (v.lv > lv) sfx('win'); else sfx(k === 'can' ? 'pop' : 'select'); if (k === 'can') fl(x, y, T('cat.eat')); else fl(x, y, '♥'); S.say = ''; draw(); };
    drag(box, {
      down: function () { path = 0; },
      move: function (q) {
        var t = S.tool; if (!t || t === 'can' || S.busy) return;
        if (Math.sqrt(q.vx * q.vx + q.vy * q.vy) > 1.9) {
          path = 0; if (S.hardAt && performance.now() - S.hardAt < 500) return; S.hardAt = performance.now(); var hd = memo('hard'); hd.n++; bob('bad'); sfx('feintHit'); fl(q.x, q.y, T('cat.hard'), true); A.mad = 6; paint();
          if (hd.n >= 2) { hd.n = 0; act({ act: 'mad' }, true); hold(); later(function () { S.busy = false; draw(); }, 420); } return;
        }
        path += Math.min(40, Math.sqrt(q.mx * q.mx + q.my * q.my)); if (t === 'brush' && Math.floor(path / 46) > Math.floor((path - Math.abs(q.mx) - Math.abs(q.my)) / 46)) { fur(q.x, q.y); sfx('tick'); } A.shut = 3;
        if (path >= need) { path = 0; ok(t, q.x, q.y); }
      },
      up: function (q) { if (S.tool === 'can' && !q.cancel && !S.busy && Math.sqrt(q.dx * q.dx + q.dy * q.dy) <= 14) { bob('bob'); ok('can', q.x, q.y); } }
    });
    function fur(x, y) { for (var i = 0; i < 3; i++) { var f = D.createElement('i'); f.className = 'fur'; f.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--dx:' + (i * 30 - 30) + 'px;--dy:' + (-20 - i * 12) + 'px'; box.appendChild(f); setTimeout(function (e) { e.remove(); }, 920, f); } }
  }
  // 從碰到的地方飄一句（貼在面板上：重畫也不會跟著消失）
  function fl(x, y, html, bad) { var b = S.el.querySelector('.e17-cat,.e17-dj'); if (!b) return; var r = b.getBoundingClientRect(), p = S.el.getBoundingClientRect(), f = D.createElement('div'); f.className = 'e17-fl' + (bad ? ' bad' : ''); f.innerHTML = html; f.style.left = r.left - p.left + x + 'px'; f.style.top = r.top - p.top + S.el.scrollTop + y - 24 + 'px'; (S.flo || (S.flo = [])).push(f); S.el.appendChild(f); setTimeout(function () { f.remove(); }, 1050); }

  // ================================================================ 調轉速：聲音跟盤邊的白點都對了，停住一秒＝好了
  function spinBody(e) {
    if (e.st === 2) return end(K().cover(e.id), T('spin.got'), T('spin.gotSub'), e.got ? chip('mo', T('cash', { n: e.got.cash })) : '');
    var d = ''; for (var i = 0; i < 60; i++) { var a = i * 6 * Math.PI / 180; d += '<rect x="-3" y="-4" width="6" height="8" fill="#f1e8d0" transform="translate(' + (108 + 97 * Math.cos(a)).toFixed(2) + ' ' + (108 + 97 * Math.sin(a)).toFixed(2) + ') rotate(' + i * 6 + ')"/>'; }
    return K().says(H.head('owner', 40), T('spin.say')) + '<div class="e17-sp"><div class="plat"><svg viewBox="0 0 216 216" aria-hidden="true"><g>' + d + '</g></svg><div class="disc">' + K().cover(e.id) + '</div></div><div class="lamp"><i></i><span>' + T('spin.lamp') + '</span></div></div><div class="e17-fd"><i class="ln"></i><i class="kb"></i><em>' + T('spin.slow') + '</em><em class="r">' + T('spin.fast') + '</em></div>';
  }
  function spinWire(e) {
    var fd = S.el.querySelector('.e17-fd'); if (!fd) return; var kb = fd.querySelector('.kb'), g = S.el.querySelector('.plat g'), disc = S.el.querySelector('.disc'), lamp = S.el.querySelector('.lamp'), f = 0, f0 = 0, near1 = 0, rot = 0, spin = 0, last = performance.now(), tm = memo('spin'), on = H.sound && H.sound();
    var wd = function () { return Math.max(60, fd.clientWidth - 28); }, put = function () { kb.style.left = 14 + (f + 14) / 28 * wd() + 'px'; }, rate = function () { return 1 + (e.need + f) / 100; }; put();
    if (on && H.music) { try { var c = card(e.id), p = H.music.play(c, { rate: rate(), loop: true }); Promise.resolve(p).then(function () { if (S && S.sp === fd) H.music.rate(S.done ? 1 : rate()); }); } catch (x) { console.error(x); } }
    S.sp = fd; S.spin = function () { return { need: e.need, f: f, ok: !!S.done }; };
    drag(fd, { down: function () { f0 = f; }, move: function (q) { if (S.done) return; f = clamp(f0 + q.dx / wd() * 28 * .8, -14, 14); put(); if (on && H.music) H.music.rate(rate()); } });
    frame(function (t) {
      var dt = Math.min(50, t - last), err = S.done ? 0 : e.need + f; last = t; spin += 200 * (1 + err / 100) * dt / 1000; rot += err * 8 * dt / 1000; if (disc) disc.style.transform = 'rotate(' + spin.toFixed(1) + 'deg)'; if (g) g.setAttribute('transform', 'rotate(' + rot.toFixed(2) + ' 108 108)');
      var near = Math.abs(err) < .7; lamp.classList.toggle('ok', near); if (H.still && H.still()) return;   // ⏸、規則、唱片資訊開著＝不計時；關掉面板再打開接著算（memo）
      near1 = near ? near1 + dt : 0; if (!S.done) tm.n += dt;
      if (near1 > 1000 && !S.done) { S.done = true; if (on && H.music) H.music.rate(1); sfx('ding'); var s = tm.n / 1000 - 1; hold(); later(function () { S.busy = false; if (act({ act: 'ok', t: Math.max(0, s) })) { sfx('coin'); draw(); } }, rm() ? 300 : 1100); }
    });
  }

  // ================================================================ 換你決定店裡放什麼：頭上是想聽的，格子是耐心；放一張，沒聽到想聽的都少一格
  var PPL = ['girl', 'cust2', 'dude', 'digger'];
  function djBody(e) {
    if (e.st === 2) { var n = e.P.filter(function (p) { return p.s === 1; }).length; return end('', esc((at('dj.got') || [])[n] || ''), n ? '' : T('dj.none'), e.got && e.got.cash ? chip('mo', T('cash', { n: e.got.cash })) : ''); }
    return '<p class="e17-nt l">' + T('dj.say') + '</p><div class="e17-dj"><div class="deck"><i></i></div>' + e.P.map(function (p, j) { return '<div class="ps p' + j + (p.s === 2 ? ' gone' : p.s === 1 ? ' ok' : '') + '" data-j="' + j + '"><span class="tst">' + (p.s ? '' : K().ax(p.a) + '<s>' + new Array(p.n + 1).join('<i></i>') + '</s>') + '</span><img alt="" src="' + esc(H.sprite(PPL[j % 4], p.s === 1 ? 'cheer' : 'idle', 0) || '') + '"></div>'; }).join('') + '</div><div class="e17-hd">' +
      e.L.map(function (id, i) { var t = top(id); return '<button type="button" data-dj="' + i + '" aria-label="' + esc(alb(id)) + '"' + (e.q.indexOf(i) >= 0 ? ' disabled' : '') + ' style="--bc:var(--' + t.a + ')">' + K().cover(id) + '<span>' + ZH[t.a] + ' ' + t.n + '</span></button>'; }).join('') + '</div>';
  }
  function djWire() {
    [].forEach.call(S.el.querySelectorAll('[data-dj]'), function (b) {
      var cv = b.firstChild; if (b.disabled) return;
      drag(b, { move: function (q) { if (!S.busy) { b.classList.add('up'); cv.style.transform = 'translate(' + q.dx + 'px,' + q.dy + 'px)'; } }, up: function (q) { cv.style.transform = ''; b.classList.remove('up'); var st = S.el.querySelector('.e17-dj'); if (!q.cancel && st && (Math.sqrt(q.dx * q.dx + q.dy * q.dy) < 10 || q.cy < st.getBoundingClientRect().bottom)) put(+b.getAttribute('data-dj')); } });
    });
    var n = 0; every(function () { n++; [].forEach.call(S.el.querySelectorAll('.e17-dj .ps:not(.gone) img'), function (im, j) { var p = im.parentNode; im.src = H.sprite(PPL[+p.getAttribute('data-j') % 4], p.classList.contains('ok') ? 'cheer' : 'idle', n + j) || im.src; }); }, 430);
  }
  function put(i) {
    if (S.busy) return; var was = S.e.P, id = S.e.L[i], b = S.el.querySelector('[data-dj="' + i + '"]'), deck = S.el.querySelector('.deck'); if (!b || b.disabled || !act({ act: 'play', n: i })) return; var now = get(); if (now.st === 2) hold(); else S.busy = true; b.disabled = true;
    deck.querySelector('i').innerHTML = K().cover(id); deck.classList.add('go'); sfx('needle'); if (H.sound && H.sound() && H.music) { try { H.music.play(card(id)); } catch (x) { console.error(x); } }
    later(function () {
      now.P.forEach(function (p, j) {
        var o = S.el.querySelector('.ps.p' + j), w = was[j]; if (!o || w.s) return;
        if (p.s === 1) { o.classList.add('ok', 'jump'); o.querySelector('.tst').innerHTML = ''; later(function () { sfx('coin'); fl(o.offsetLeft + 6, o.offsetTop + 14, '♪'); }, j * 140); }
        else if (p.s === 2) { o.querySelector('.tst').innerHTML = ''; o.classList.add('no'); later(function () { o.classList.add('gone'); }, 520); }
        else o.querySelector('.tst s').innerHTML = new Array(p.n + 1).join('<i></i>');
      });
    }, 560);
    later(function () { S.busy = false; if (now.st === 2) { sfx(now.got && now.got.cash ? 'win' : 'skip'); draw(); } else S.e = now; }, now.st === 2 ? 2100 : 1500);
  }

  // ================================================================ v21（店主 2026-12-27）：七吋單曲轉架、工作檯、扭蛋機。字在 C.v21.ui，規則在 engine singlesOf／benchOf／capsOf（choose {type:'x21'}）
  function sgFx(e) { var f = (at('@rack.fx') || {})[e.k] || ['', '']; return F(f[1], { n: e.n, a: e.a }); }
  function sgName(e) { return ((at('@rack.fx') || {})[e.k] || [''])[0]; }
  function disc7(a, cls) { return '<span class="e21-d' + (cls ? ' ' + cls : '') + '" style="color:var(--' + a + ')">' + icon('single') + '</span>'; }
  function rackBody(e) {
    if (S.done) { var g = e.L[S.done.i]; return end(disc7(g.a, 'big'), T('@rack.got'), esc(sgName(g)) + '：' + sgFx(g)); }
    var on = e.on != null ? e.L[e.on] : null, sel = S.sel != null && !on ? e.L[+S.sel] : null, m = R().money;
    return K().says(H.head ? H.head('owner', 40) : '', T(on ? '@rack.full' : '@rack.say')) + '<div class="e17-op n3 e21-rk">' + e.L.map(function (x) {
      var here = on && on.i === x.i; return '<button type="button" class="' + (String(S.sel) === String(x.i) && sel ? 'on' : '') + (here ? ' here' : '') + '" data-sel="' + x.i + '" aria-pressed="' + !!(sel && sel.i === x.i) + '"' + (x.st || on ? ' disabled' : '') + '>' + disc7(x.a, x.st ? 'gone' : '') + '<b>' + esc(sgName(x)) + '</b><small>' + sgFx(x) + '</small><em>' + (here ? T('@rack.on') : x.st ? T('@rack.gone') : '$' + mt(x.price)) + '</em></button>';
    }).join('') + '</div><p class="e17-nt">' + T('@rack.no') + '</p>' + (on ? foot([btn('back', at('back'), { pri: true, cls: 'wide' })]) : foot([btn('no', at('no')), btn('go', !sel ? at('pickOne') : m < sel.price ? at('poor') : K().fill(at('@rack.go'), { n: mt(sel.price) }), { pri: true, off: !sel || m < sel.price })]));
  }
  function mintFx() { try { return E().v8TagInfo(R(), C(), 'mint', { plain: true }).fx || ''; } catch (x) { return ''; } }
  function benchBody(e) {
    if (S.done && S.done.bust) return end(K().cover(S.done.id), T('@bench.bust'), T('@bench.bustSub', { album: alb(S.done.id), g: S.done.g }));
    if (S.done) { var k0 = S.done.k; return end(K().cover(S.done.id), T('@bench.got.' + k0), T('@bench.gotSub.' + k0, { album: alb(S.done.id), n: (e.sleeve || {}).n })); }
    var k = S.sub;
    if (k) {
      var x = e[k], ids = by(x.ids, 1); if (S.sel && ids.indexOf(S.sel) < 0) S.sel = null; var can = R().money >= x.price, rk = x.risk || {}, q = S.sel ? rk[S.sel] : null, any = k === 'flat' && Object.keys(rk).length;
      return '<h4>' + T('@bench.pick.' + k) + '</h4>' + row(ids, any ? { more: function (id) { return stars(id) + (rk[id] ? '<i class="e21-g0">' + cnd(rk[id].g) + '</i>' : ''); } } : null) + (k === 'flat' ? gp(T('@bench.get.flat', { fx: mintFx() }), T('@bench.pay.flat')) : '') +
        (any ? '<p class="e17-nt e21-rk0' + (q ? ' r' + q.lv : '') + '">' + (q ? '<b>' + esc((at('@bench.risk') || [])[q.lv] || '') + '</b>' + T('@bench.drop') + cnd(q.to) : T('@bench.rule')) + '</p>' : '') + foot([btn('up', at('@bench.back')), btn('go', !S.sel ? at('pick') : !can ? at('poor') : K().fill(at('@bench.go.' + k), { n: mt(x.price) }), { pri: true, off: !S.sel || !can })]);
    }
    var w = H.washN ? H.washN() : null, one = function (id, ic, t, s, off, pr) { return '<button type="button" data-bn="' + id + '"' + (off ? ' disabled' : '') + '>' + icon(ic) + '<b>' + t + '</b><small>' + s + '</small>' + (pr ? '<em>' + pr + '</em>' : '') + '</button>'; }, L = [];
    if (w != null) L.push(one('wash', 'wash', T('@bench.wash'), w ? T('@bench.washN', { n: w }) : T('@bench.washNo'), !w, ''));
    ['sleeve', 'flat'].forEach(function (q) { var y = e[q]; if (y) L.push(one(q, q, T('@bench.' + q), y.done ? T('@bench.done') : y.ids.length ? T('@bench.' + q + 'S', { n: y.n }) : T('@bench.none'), y.done || !y.ids.length, y.done ? '' : '$' + mt(y.price))); });
    return '<div class="e17-op n' + L.length + ' e21-bn">' + L.join('') + '</div>' + foot([btn('back', at('back'), { cls: 'wide' })]);
  }
  function capPic(cls) { return '<div class="e21-cp' + (cls ? ' ' + cls : '') + '">' + icon('capB', 'b') + icon('capT', 'a') + '</div>'; }
  function capsBody(e) {
    var N = H.capsHave ? H.capsHave() : { n: 0, m: 0 }, g = S.done, again = foot([btn('back', at('back')), btn('go', e.left < 1 ? at('@caps.out') : e.can ? K().fill(at(g ? '@caps.again' : '@caps.go'), { n: mt(e.price) }) : at('poor'), { pri: true, off: !e.can })]);
    var set = '<p class="e17-nt">' + T('@caps.set', N) + '<span class="sp"></span>' + (e.left > 0 ? T('@caps.left', { n: e.left }) : '') + '</p>';
    if (!g) return K().says(H.head ? H.head('owner', 40) : '', T('@caps.say')) + capPic() + set + again;
    var pic, t, sub, bt = '';
    if (g.wear) { var v = H.capView(g.wear) || { label: '', pic: '' }; pic = v.pic; t = esc(v.label); sub = T('@caps.gotSub'); bt = '<button type="button" class="lb-btn key e21-w" data-ev="wear21"' + (v.on ? ' disabled' : '') + '>' + T(v.on ? '@caps.worn' : '@caps.wear') + '</button>'; }
    else if (g.pk) { pic = icon(g.pk, 'big'); t = esc(at('pk.' + g.pk)[0]); sub = T('@caps.pk') + '：' + F(at('pk.' + g.pk)[1], { n: C().v17.sup.pocket.brush }); }
    else if (g.hp) { pic = capPic('open s'); t = T('@caps.hp'); sub = T('hp', { n: g.hp }); }
    else { pic = capPic('open s'); t = T('@caps.cash', { n: g.cash }); sub = T('@caps.cashSub'); }
    return '<div class="e21-g"><div class="pi">' + pic + '</div><div class="x"><b>' + t + '</b><span>' + sub + '</span>' + bt + '</div></div>' + set + again;
  }
  function go21() {
    var w = S.q.w, x, id = S.sel;
    if (w === 'rack') { x = +S.sel; if (!act({ w: 'single', i: x })) return; S.done = { i: x }; sfx('needle'); return draw(); }
    if (w === 'bench') {
      if (S.busy) return; var r0 = act({ w: S.sub, id: id }); if (!r0) return; var g0 = r0.effects.filter(function (q) { return q.x21 === S.sub; })[0] || {}; S.done = { k: S.sub, id: id, bust: !!g0.bust, g: g0.g };
      if (S.sub !== 'flat') { sfx('pocket'); return draw(); }
      // 壓平：先壓著，再看有沒有壓壞
      var h1 = S.el.offsetHeight, k1 = S.el.querySelector('.e16'); hold(); S.el.style.minHeight = h1 + 'px'; k1.innerHTML = '<div class="e17-po e21-ps go"><span class="cv">' + K().cover(id) + '</span><div class="x"><b>' + esc(alb(id)) + '</b><span>' + T('@bench.going') + '</span></div></div>'; sfx('slam');
      later(function () { S.busy = false; sfx(S.done.bust ? 'hurt' : 'ding'); draw(); }, rm() ? 200 : 1000); return;
    }
    // 扭蛋：先搖、掉下來、打開，再看是什麼
    if (S.busy) return; var r = act({ w: 'caps', have: H.capsHave ? H.capsHave().ids : [] }); if (!r) return; var g = (r.effects.filter(function (q) { return q.x21 === 'caps'; })[0] || {}).got; S.done = g; if (g && g.wear && H.capGot) H.capGot(g.wear);
    var h0 = S.el.offsetHeight, k = S.el.querySelector('.e16'); hold(); S.el.style.minHeight = h0 + 'px'; k.innerHTML = K().says(H.head ? H.head('owner', 40) : '', T('@caps.say')) + capPic('go'); sfx('crate');
    later(function () { sfx('pop'); var c = S.el.querySelector('.e21-cp'); if (c) c.classList.add('open'); }, rm() ? 60 : 900); later(function () { S.busy = false; sfx(g && g.wear ? 'win' : 'ding'); draw(); }, rm() ? 260 : 1300);
  }

  // ================================================================ 手勢、計時：全部掛在這一次打開上，關掉就一起收
  function later(fn, n) { var tok = S, t = setTimeout(function () { if (S === tok) fn(); }, ms(n)); S.t.push(t); return t; }
  function every(fn, n) { var tok = S, ep = S.ep, go1 = function () { if (S !== tok || S.ep !== ep) return; fn(); S.t.push(setTimeout(go1, n)); }; S.t.push(setTimeout(go1, n)); }
  function frame(fn) { var tok = S, ep = S.ep, go1 = function (t) { if (S !== tok || S.ep !== ep) return; fn(t); requestAnimationFrame(go1); }; requestAnimationFrame(go1); }
  // 拖：down／move／up 給 x,y（那一塊裡的座標）、cy（螢幕上的 y）、起手到現在 dx,dy、這一下 mx,my、速度 vx,vy（px/ms）
  function drag(node, h) {
    var id = null, x0 = 0, y0 = 0, lx = 0, ly = 0, lt = 0, vx = 0, vy = 0;
    var info = function (e) { var r = node.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, cy: e.clientY, dx: e.clientX - x0, dy: e.clientY - y0, vx: vx, vy: vy }; };
    node.addEventListener('pointerdown', function (e) { if (id != null || (S && S.el.classList.contains('arming'))) return; id = e.pointerId; try { node.setPointerCapture(id); } catch (_) {} x0 = lx = e.clientX; y0 = ly = e.clientY; lt = performance.now(); vx = vy = 0; if (h.down) h.down(info(e)); });
    node.addEventListener('pointermove', function (e) { if (e.pointerId !== id || !S) return; var n = performance.now(), dt = Math.max(1, n - lt); vx = vx * .5 + (e.clientX - lx) / dt * .5; vy = vy * .5 + (e.clientY - ly) / dt * .5; var q = info(e); q.mx = e.clientX - lx; q.my = e.clientY - ly; lx = e.clientX; ly = e.clientY; lt = n; if (h.move) h.move(q); });
    var up = function (c) { return function (e) { if (e.pointerId !== id) return; id = null; if (!S) return; var q = info(e); q.cancel = c; if (h.up) h.up(q); }; };
    node.addEventListener('pointerup', up(false)); node.addEventListener('pointercancel', up(true));
    node.addEventListener('touchmove', function (e) { if (id != null && e.cancelable) e.preventDefault(); }, { passive: false });   // 摸很快、沒停就放手：瀏覽器會當成「甩」，接著那一下點（右上 ✕）會被吃掉
  }

  // ================================================================ 面板
  function title(q, e) {
    q = q || S.q; e = e || S.e; if (q.w === 'sup') return at('sup.' + e.k + '.t') || ''; if (q.w === 'stay') return H.person(e.id).name; if (q.w === 'ev') return at(e.k + '.t') || ''; return at((V21W[q.w] ? '@' : '') + q.w + '.t') || '';
  }
  function ended(e) { return V21W[S.q.w] ? !!S.done && S.q.w !== 'caps' : S.q.w === 'tri' ? !!(e.got && S.fresh) : S.q.w === 'lock' ? e.open : e.st === 2; }
  function draw() {
    if (!S || !S.el.isConnected) return; S.ep++; var e = S.e = get(); if (!e) { if (H.close) H.close(); return; }
    S.el.style.minHeight = ''; S.lock = false; var w = S.q.w, sc = S.el.querySelector('.e17-pk'), x0 = sc ? sc.scrollLeft : 0, gd = S.el.querySelector('.e17-gd'), y0 = gd ? gd.scrollTop : 0, fin = ended(e), keep = S.flo || [];
    var body = w === 'sup' ? supBody(e) : w === 'stay' ? stayBody(e) : w === 'tri' ? triBody(e) : w === 'lock' ? lockBody(e) : w === 'cat' ? catBody(e) : w === 'rack' ? rackBody(e) : w === 'bench' ? benchBody(e) : w === 'caps' ? capsBody(e) : e.k === 'spin' ? spinBody(e) : djBody(e);
    S.el.innerHTML = '<div class="hd"><h3>' + esc(title()) + '</h3>' + (fin ? '' : '<button type="button" class="x" data-a="close" aria-label="關閉">✕</button>') + '</div><div class="e16 e17 w-' + w + ' k-' + (e.k || w) + (fin ? ' end' : '') + '">' + body + '</div>';
    keep.forEach(function (f) { if (f.parentNode !== S.el) S.el.appendChild(f); }); S.flo = keep.filter(function (f) { return f.isConnected; });
    sc = S.el.querySelector('.e17-pk'); if (sc && x0) sc.scrollLeft = x0; gd = S.el.querySelector('.e17-gd'); if (gd && y0) gd.scrollTop = y0;
    if (!fin) { if (w === 'lock') lockWire(); else if (w === 'cat') catWire(e); else if (e.k === 'spin') spinWire(e); else if (e.k === 'dj') djWire(); }
    if (H.drawn17) H.drawn17(S.el, S.q, e, fin);
  }
  function onClick(ev) {
    var b = ev.target.closest && ev.target.closest('[data-ev],[data-pick],[data-sel],[data-bn],[data-a3],[data-tri],[data-off],[data-cl],[data-tool],.e16-r'); if (!b || !S || S.busy || b.disabled) return;
    if (ev.detail && b.matches('[data-pick],[data-sel],[data-tri],[data-off]')) { var tp = S.tp, nw = Date.now(); if (tp && nw - tp.t < 400 && Math.abs(ev.clientX - tp.x) < 24 && Math.abs(ev.clientY - tp.y) < 24) return; S.tp = { t: nw, x: ev.clientX, y: ev.clientY }; }   // 同一個地方連點兩下＝算一次（不然選了又取消，看起來像點不到）
    if (b.hasAttribute('data-pick')) { var id = b.getAttribute('data-pick'); S.sel = S.sel === id ? null : id; sfx('select'); return draw(); }
    if (b.hasAttribute('data-sel')) { var v = b.getAttribute('data-sel'); S.sel = S.sel === v ? null : v; sfx('select'); return draw(); }
    if (b.hasAttribute('data-bn')) { var bn = b.getAttribute('data-bn'); if (bn === 'wash') { if (H.goWash) H.goWash(); return; } S.sub = bn; S.sel = null; sfx('select'); return draw(); }
    if (b.hasAttribute('data-a3')) return dare(b.getAttribute('data-a3'));
    if (b.hasAttribute('data-tri')) return triTap(b.getAttribute('data-tri'));
    if (b.hasAttribute('data-off')) return triTap(b.getAttribute('data-off'));
    if (b.hasAttribute('data-cl')) return clue(+b.getAttribute('data-cl'));
    if (b.hasAttribute('data-tool')) { S.tool = b.getAttribute('data-tool'); sfx('select'); return draw(); }
    if (b.classList.contains('e16-r')) { if (H.info) H.info(b.getAttribute('data-cid')); return; }
    var a = b.getAttribute('data-ev'), w = S.q.w;
    if (a === 'back' || a === 'no') { if (a === 'no') sfx('tick'); if (H.close) H.close(); return; }
    if (a === 'up') { S.sub = null; S.sel = null; sfx('tick'); return draw(); }
    if (a === 'wear21') { if (S.done && H.capWear) { H.capWear(S.done.wear); sfx('stamp'); draw(); } return; }
    if (a === 'go' && V21W[w]) return go21();
    if (a === 'stop') { if (act({ act: 'stop' })) { sfx('ding'); draw(); } return; }
    if (a === 'toss') return toss();
    if (a === 'take' || a === 'leave') { if (act({ act: a === 'take' ? 'gift' : 'no' })) { sfx(a === 'take' ? 'crate' : 'tick'); draw(); } return; }
    if (a === 'go') return w === 'sup' ? supGo() : w === 'stay' ? stayGo() : w === 'tri' ? triGo() : null;
  }
  W.DipLabEv17 = {
    config: function (o) { for (var k in o || {}) H[k] = o[k]; }, title: title, icon: icon,
    // el＝ui.js 開好的那張浮動面板（空的）；q＝{ w:'sup'|'stay'|'ev', i 第幾件 }｜{ w:'tri'|'lock'|'cat' }
    open: function (el, q) { S = { el: el, q: q, sel: null, ids: [], t: [], ep: 0, busy: false }; draw(); if (S) el.addEventListener('click', onClick); },
    close: function () { if (!S) return; S.t.forEach(clearTimeout); var k = S.e && S.e.k; S = null; if ((k === 'spin' || k === 'dj') && H.music) H.music.stop(); },
    draw: function () { draw(); }, busy: function () { return !!(S && S.lock); },
    state: function () { return S && S.e ? Object.assign({ w: S.q.w, i: S.q.i, k: S.e.k || S.q.w, st: S.e.st, sel: S.sel, ids: S.ids.slice(), busy: S.busy, V: S.V ? S.V.slice() : null, tool: S.tool || null }, S.spin ? S.spin() : {}) : null; }
  };
})();

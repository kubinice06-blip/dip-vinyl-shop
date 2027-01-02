/* 空的唱片櫃、訪客、抽卡紀錄、想要清單、分頁上的紅點。
 * 櫃子在這裡有三種身分：member 會員（原本的 100 張）｜guest 訪客（38、20、300 張）｜empty 第一次來，一張都沒有。收了第一張就變成 guest。
 * 換身分用 swap()，原本的樣子整份記著；按設計稿切換列就還原。收滿 300 張、第 20 張的提醒掛在 H.before／H.after，每個入口都算。 */
(function (H) {
  'use strict';
  const { $, $$, esc, px, wide } = H, CAP = 300, NUDGE = 20;
  px.add('ticket', 'kkkkkkkkkkkkkk|k........k...k|k..k.k.......k|.k.kkk...k..k.|.k..k.......k.|.k.kkk...k..k.|k..k.k.......k|k........k...k|kkkkkkkkkkkkkk');
  const DRAW = { quiz: 1, genre: 1, artist: 1, tune: 1, random: 1, special: 1 };      // 抽來的；其他是自己加的，不在抽卡紀錄裡
  const at = (m, d, h = 12, n = 0) => Date.UTC(2026, m - 1, d, h - 8, n), day = t => { const d = new Date(t + 288e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay(), hm: `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}` }; };
  const pool = [...H.want, ...H.next], of = name => pool.find(x => x.album === name);

  // ── 假資料：想要的 12 張（店裡有 2 張）、抽過的 ──
  const WANT = [['Love Trip', 12, 30], ['Laughing Stock', 12, 28], ['Aventure', 12, 22], ['Blue Train', 12, 16], ['Double Negative', 12, 12], ['Misslim', 12, 6], ['Red Clay', 12, 5], ['Time (The Revelator)', 11, 29], ['Water from an Ancient Well', 11, 21], ['Montage', 11, 9], ['I See a Darkness', 10, 30], ['Tous les garçons et les filles', 10, 18]]
    .map(([a, m, d]) => [of(a), at(m, d)]).filter(a => a[0]).map(([x, t]) => Object.assign(x, { wantAt: t }));
  H.want.splice(0, H.want.length, ...WANT);
  // 店裡現在有的：誰能線上訂、誰只在書店是示意，用字跟店內挖寶一樣
  const SHOP = ['Love Trip', 'Misslim', 'The Bridge', 'Cat Nap', 'You Must Believe in Spring'].map(of).filter(Boolean), net = new Set(['Love Trip', 'The Bridge'].map(of)), cart = new Set();
  const tag = x => `<span class="price-tag${net.has(x) ? ' is-online' : ''}">${H.nt(x.price)}</span>`, where = x => (net.has(x) ? '可線上訂' : '只在書店');
  const DRAWS = [...H.items.filter(x => DRAW[x.source] && x.no >= 77).map(x => ({ x, src: x.source, at: x.at })),
    ...[['Kaira', 'random', 12, 31, 21, 12], ['Time (The Revelator)', 'quiz', 12, 31, 21, 6], ['Jazz Samba', 'genre', 12, 28, 14, 22], ['Laughing Stock', 'tune', 12, 28, 14, 3], ['Cliché', 'artist', 12, 26, 11, 52], ['Red Clay', 'genre', 12, 20, 15, 31], ['Montage', 'random', 12, 16, 4, 40], ['Drive: Original Motion Picture Soundtrack', 'quiz', 12, 4, 7, 9]].map(([a, src, ...t]) => ({ x: of(a), src, at: at(...t) }))].filter(d => d.x).sort((a, b) => b.at - a.at);
  const draws = DRAWS.slice();

  // ── 換身分 ──
  let who = 'member', snap = null, busy = false, out = false, told = false, merged = null, pend = [], news = null, newly = null, only = 'all', stay = false, tickets = 0, gift = false;      // news：想要的那張店裡新到、還沒看過；newly：點進來看的這一次
  const be = k => { who = k; H.setWho(k === 'member' ? 'member' : 'guest'); }, BASE = H.items.slice();
  const face = x => ({ no: x.no, at: x.at, t: x.t, source: x.source, count: x.count, fresh: x.fresh });
  const mine = new Map(), log = x => { const m = snap ? snap.was : mine; if (!m.has(x)) m.set(x, face(x)); };      // 收之前長什麼樣子，還原時用
  const fill = a => { H.items.splice(0, H.items.length, ...a); }, still = f => { const b = busy; busy = true; f(); busy = b; };      // still：換到一半不要因為櫃子空了、滿了就跳頁
  function swap(kind, n) {
    still(() => {
      restore(); snap = { items: H.items.slice(), was: new Map() }; H.items.forEach(log); let a = H.items.slice(0, n);
      for (let no = n - a.length, k = 0; no > 0; no--, k++) { const x = snap.items[(k * 37 + 11) % 100], d = at(7 - (k / 29 | 0), 28 - k % 28); a.push({ ...x, id: String(no), at: d, t: day(d), lists: new Set(), memo: '', note: '', price: 0, count: 1 }); }      // 假櫃子只有 100 張，要 300 張就重複用
      a.forEach((x, i) => { x.no = a.length - i; x.fresh = false; }); fill(a); be(kind); told = n >= NUDGE; if (kind === 'empty') { H.want.length = 0; draws.length = 0; } H.emit('change');
    });
  }
  function restore() { if (!snap) return; still(() => { fill(snap.items); snap.was.forEach((v, x) => Object.assign(x, v)); snap = null; be('member'); H.emit('change'); }); }
  H.on('lab', () => {
    still(() => { restore(); mine.forEach((v, x) => Object.assign(x, v)); mine.clear(); if (H.items.length !== BASE.length || H.items.some((x, i) => x !== BASE[i])) { fill(BASE); H.emit('change'); } });
    H.want.splice(0, H.want.length, ...WANT); draws.splice(0, draws.length, ...DRAWS); cart.clear(); out = told = stay = gift = false; merged = news = newly = null; pend = []; only = 'all'; tickets = 0; H.dot('want', false);
  });

  // ── 收進唱片櫃：不管從哪一頁收，都先過這裡 ──
  H.before('add', (x, src) => {
    if (who === 'guest' && H.items.length >= CAP) { pend.push({ x, src }); if (pend.length === 1) setTimeout(full); return false; }
    log(x); if (who !== 'member') x.no = 0; if (who === 'empty') be('guest');
  });
  H.after('add', () => { if (who !== 'guest' || told || H.items.length < NUDGE) return; told = true; setTimeout(() => who === 'guest' && nudge(), 420); return false; });
  // 收完那顆鈕會換成「在唱片櫃」：焦點留在同一列，不要掉回頁首
  const near = (el, k, sel) => { const a = $$(sel, el), e = document.activeElement; if (a.length && (!e || e === document.body)) a[Math.min(k, a.length - 1)].focus({ preventScroll: true }); };
  const ACTS = '.mi-in,.mi-get,.mi-ok';
  H.action('mi-in', (x, b) => { const el = b.closest('.v'), k = $$(ACTS, el).indexOf(b); H.collect(x, b.dataset.src); near(el, k, ACTS); });

  // ── 訪客：工具表上面那一排、第 20 張的提醒、收滿、登入後併進來 ──
  function strip() {
    const s = H.slot('shelf-top'); if (!s) return; let g = $('.mi-g', s); if (who !== 'guest') return void (g && g.remove()); const n = H.items.length;
    if (!g) { s.insertAdjacentHTML('beforeend', '<div class="mi-g"><p></p><button type="button" data-act="login">登入帶著走</button></div>'); g = $('.mi-g', s); }
    $('p', g).innerHTML = `<span>訪客的唱片櫃・${n} 張</span><i>・</i><small>${n >= CAP ? '收滿了，' : ''}只存在這台裝置</small>`;
  }
  const big = (x, o) => `<div class="mi-big">${H.cover(x, 132, { eager: 1 })}${o ? H.obi(o) : ''}</div>`;
  const say = (x, o, t) => `<div class="mi-say">${big(x, o)}<div class="read">${t}</div></div>`;
  const two = a => H.btn(a, 'data-close') + H.btn('登入帶著走', 'data-act="login"', 'btn-k');
  function nudge() {
    const x = H.items[0], n = H.items.length;
    return H.sheet({ title: `第 ${n} 張了`, html: say(x, { text: '剛收的', no: x.no }, `<p>這 ${n} 張只存在這台裝置。清掉瀏覽器的資料、換一支手機，就看不到了。</p><p>登入就跟著帳號走。</p>`) + '<p class="mi-once">只提醒這一次。</p>', foot: two('先不用') });
  }
  function full() {
    if (!pend.length) return; const x = pend[0].x, n = pend.length;
    return H.sheet({ title: '訪客的唱片櫃滿了', html: say(x, null, `<p>沒登入最多收 ${CAP} 張，<br>${n > 1 ? `這 ${n} 張` : `《${esc(x.album)}》`}還沒收。</p><p>登入就不限張數，${n > 1 ? '這幾張' : '這一張'}也會一起收好。先拿掉幾張也可以。</p>`), foot: two('先不收'), onClose() { pend = []; } });
  }
  function login() {
    const g = H.items.slice(), n = g.length, dup = g.filter((x, i) => i % 7 === 3).slice(0, n < 30 ? 2 : 5), got = g.filter(x => snap && !snap.items.includes(x)).map(x => [x, x.source]).reverse(), late = pend.splice(0);
    still(() => { if (n < CAP) { restore(); got.forEach(([x, src]) => { x.no = 0; H.add(x, src); }); } else be('member'); late.forEach(p => H.add(p.x, p.src)); H.items.forEach(x => { x.fresh = false; }); H.emit('change'); });
    merged = { n, dup, late: late.map(p => p.x) };
  }
  const done = () => { const m = merged, all = H.items.length, d = m.dup.length, l = m.late; return {
    title: '登入好了', foot: H.btn('看唱片櫃', 'data-close', 'btn-k'),
    html: `<div class="mi-done"><p class="mi-h">新放進 ${m.n - d} 張${d ? `，<br>${d} 張本來就有` : ''}。</p>${l.length ? `<p class="mi-sub">${l.length > 1 ? `剛剛那 ${l.length} 張` : `《${esc(l[0].album)}》`}也收好了。</p>` : ''}<div class="mi-drop">${H.secLabel('現在一共', H.items.slice(0, 200), { pitch: 4, max: wide.matches ? 64 : innerWidth < 360 ? 32 : 48 }).replace(/(<span class="sec-n">)\d+/, `$1${all}`)}</div>${d ? `${H.secLabel('本來就有的')}<div class="mi-dup">${m.dup.map(x => H.cover(x, 64, { eager: 1 })).join('')}</div>` : ''}<p class="mi-sub">${d ? '本來就有的不會變兩張。<br>' : ''}換手機登入，一樣看得到。</p></div>` }; };
  const drop = h => $$('.mi-drop .sp g', h.box).forEach((g, i) => g.style.setProperty('--i', Math.min(i, 40)));
  H.action('login', () => {
    const h = H.layers[H.layers.length - 1]; login(); if (!h || H.here().base.id === 'shelf') return H.go('merge', { replace: !!h }); h.set(done()); drop(h); $('.btn-k', h.box).focus();
  });

  // ── 抽卡券、新手禮：同一條框，有才出現。抽到直接收進去，打開那一張看 ──
  const passBar = () => (gift || tickets ? `<div class="mi-g mi-tk">${px('ticket')}<p><span>${gift ? '新手禮：一張殿堂卡' : `你還有 ${tickets} 張抽卡券`}</span><i>・</i><small>${gift ? '只有這一次' : '一張換一張頂點卡'}</small></p><button type="button" data-act="mi-draw">去抽</button></div>` : '');
  H.action('mi-draw', () => {
    const x = (H.more || []).find(y => y.apex && !H.has(y)); if (!x) return; if (gift) gift = false; else tickets--;
    draws.unshift({ x, src: 'special', at: Date.now() }); const y = H.add(H.know(x), 'special'); if (y) H.go('open/' + y.no);
  });

  // ── 空的唱片櫃：一台安靜的唱盤機，三個空位 ──
  const ROADS = [['/', 'pick', '歌荒救星', '五種玩法，替你挑一張'], ['/records/', 'shopcrate', '店內挖寶', '看店裡現在有的黑膠'], ['', 'lens', '搜尋專輯', '已經知道要找哪一張']];
  function empty(el, a, o) {
    if (o.fresh || out) swap('empty', 0); out = false;      // 從切換列進來、剛登出的才清空；收過東西再按上一頁回來的，check() 會帶回唱片櫃
    if (!el.firstChild) {
      el.innerHTML = `<div class="mi-e"><div class="mi-m"><canvas></canvas><canvas></canvas><span class="mi-pl pxt">唱盤空著</span><p class="mi-wn">收進來的唱片，<br>點封面就在這裡放。</p></div><div class="mi-e2"><div class="mi-ps"></div><h2 class="mi-h">唱片櫃還是空的。</h2><p class="read">先找一張來聽，喜歡就收進來。</p><nav class="mi-ro" aria-label="去哪裡找唱片">${ROADS.map(([h, i, n, t]) => `<${h ? `a href="${h}"` : 'button type="button" data-act="find-out"'} class="mi-rd"><i>${px(i, 32)}${px(i, 64)}</i><span><b>${n}</b><small>${t}</small></span>${px('right')}</${h ? 'a' : 'button'}>`).join('')}</nav><p class="mi-old">以前收過？<button type="button" class="lnk" data-act="mi-back">登入拿回來</button></p></div></div>`;
      addEventListener('resize', () => { if (!el.hidden) deck(el); });
    }
    pass(el); deck(el);
  }
  const pass = el => { $('.mi-ps', el).innerHTML = passBar(); $('.mi-old', el).hidden = who === 'member'; };
  // 跟唱片櫃那台同一種畫法，唱臂收著、燈不亮。單位是格，一格 2px
  function deck(el) {
    const T = window.Turntable, box = $('.mi-m', el), W = box.clientWidth >> 1, [a, b] = $$('canvas', box), side = wide.matches; if (!W || box.dataset.w === String(W)) return; box.dataset.w = W;
    const Y = side ? 187 : 100, S = side ? 117 : Y, R = side ? 49 : 40, cx = side ? 62 : W > 240 ? (W >> 1) - 34 : W > 168 ? 62 : 56, cy = side ? 61 : 50, ax = cx + R + 16, r = ax + 13;
    const plate = side ? [8, 120, 36, 12] : W - r > 46 ? [W - 45, 11, 36, 12] : null, room = Math.min(12, Math.floor((W - r - 12) / 3));
    T.chassis(a, { W, H: Y, parts: [{ t: 'screw', x: 8, y: 8, rust: 1 }, ...(side ? [{ t: 'seam', y: 116 }, { t: 'screw', x: 133, y: 104 }, { t: 'win', x: 10, y: 136, w: W - 20, h: 43 }] : [{ t: 'screw', x: W - 15, y: Y - 16 }]), ...(plate ? [{ t: 'plate', x: plate[0], y: plate[1], w: 36, h: 12 }] : []), ...(!side && room > 2 ? [{ t: 'vents', x: W - 9 - room * 3, y: 34, n: room, h: 40 }] : [])] });
    new T(b, { W, H: S, cx, cy, R, ax, ay: side ? 26 : 24, L: side ? 72 : 61, lab: 15, rest: 0, key: { x: 8, y: S - (side ? 12 : 14) } }).draw({ rec: 0, drop: 0, arm: 0, lift: 0, prog: 0, spin: .4, lamp: 0 });
    const p = $('.mi-pl', box); p.hidden = !plate; if (plate) p.style.cssText = `left:${plate[0] * 2}px;top:${plate[1] * 2}px;width:72px;height:24px`;
  }
  H.action('mi-back', () => { restore(); H.go('shelf', { replace: true }); H.toast('登入好了，100 張都在。'); });
  H.action('logout', () => { H.stop(); out = true; H.go('empty'); H.toast('登出了。'); });
  // 拿到一張不剩就換成空的那一頁；按了復原、收了第一張，再換回唱片櫃
  const check = () => { const b = H.here().base; if (!b || busy) return; if (b.id === 'shelf' && !H.items.length) H.go('empty', { replace: true }); else if (b.id === 'empty' && H.items.length) H.go('shelf', { replace: true }); };

  // ── 一列：想要清單與抽卡紀錄共用左邊的封面 ──
  const cv = (x, w) => `<button type="button" class="mi-cv" data-play="${x.id}" aria-label="放 30 秒：${esc(x.album)}">${H.cover(x, w)}</button>`;
  const inBtn = (x, cls, src, t = '收進唱片櫃') => (H.has(x) ? `<a class="mi-ok" href="#open/${H.get(x).no}" aria-label="《${esc(x.album)}》在唱片櫃，打開看">${px('ok')}在唱片櫃</a>` : `<button type="button" class="${cls}" data-act="mi-in" data-arg="${x.id}" data-src="${src}" aria-label="收進唱片櫃：《${esc(x.album)}》"><span>${t}</span></button>`);

  // ── 想要清單 ──
  let wEl, hEl;
  const off = x => `<button type="button" class="mi-off" data-act="mi-off" data-arg="${x.id}" aria-label="從想要清單拿掉《${esc(x.album)}》">拿掉</button>`;
  // 能線上訂的直接放購物車，只在書店的去店內挖寶看：兩種說法跟店內挖寶同一組字
  const buy = x => (!net.has(x) ? '<a class="btn btn-w mi-go" href="/records/">去店內挖寶看</a>' : cart.has(x) ? '<a class="btn btn-w mi-go" href="/#cart">去結帳</a>' : `<button type="button" class="btn btn-w mi-go" data-act="mi-cart" data-arg="${x.id}" aria-label="放進購物車：《${esc(x.album)}》">放進購物車</button>`);
  const shopRow = x => `<article class="mi-s" data-id="${x.id}"><div class="mi-sc">${cv(x, 175)}${tag(x)}</div><div class="mi-st"><button type="button" class="mi-tx" data-open="${x.id}"><span class="mi-by"><span>${esc(x.artist)}</span><small>${x.year}</small></span><span class="mi-al">${esc(x.album)}${x === newly ? '<i class="dot" role="img" aria-label="，剛到的"></i>' : ''}</span><span class="mi-wh">${cart.has(x) ? '在購物車裡' : where(x)}</span></button>${buy(x)}<div class="mi-do">${inBtn(x, 'mi-in', 'want')}${off(x)}</div></div></article>`;
  const wantRow = x => { const d = day(x.wantAt || Date.now()); return `<article class="mi-r" data-id="${x.id}">${cv(x, 88)}<div class="mi-t"><button type="button" class="mi-tx" data-open="${x.id}"><span class="mi-al">${esc(x.album)}</span><span class="mi-by"><span>${esc(x.artist)}　${x.year}</span><small>${d.m}/${d.d} 加的</small></span></button><div class="mi-do">${inBtn(x, 'mi-in', 'want')}${off(x)}</div></div></article>`; };
  // 還沒有想要的：一句話說清楚，下面直接擺店裡現在有的，按「想要」就記下來。按的時候整頁不動，要看再過去
  const wantCard = x => { const y = H.want.includes(x); return H.card(x, { w: 200, eager: true, foot: `<button type="button" class="mi-wt" data-act="mi-want" data-arg="${x.id}" aria-pressed="${y}" aria-label="想要《${esc(x.album)}》">${px(y ? 'heart' : 'heart0')}<span>想要</span></button>` }).replace(/<span class="price-tag">[^<]*<\/span>/, tag(x)).replace('</h3>', `</h3><p class="mi-wh">${where(x)}</p>`); };
  const shopSec = (t, a, c = '') => (a.length ? `<section class="${c}mi-sh" data-queue>${H.secLabel(t, '<a class="lnk" href="/records/">去店內挖寶</a>')}<div class="grid">${a.map(wantCard).join('')}</div></section>` : '');
  const none = n => `<div class="mi-none"><div class="mi-slot${n ? ' is-in' : ''}">${px(n ? 'heart' : 'heart0', 4)}</div><div class="mi-nt"><h2 class="mi-h">${n ? `想要的有 ${n} 張。` : '還沒有想要的。'}</h2><p class="read">看到想買黑膠的，按「想要」先記在這裡。<br>店裡剛好有的時候，這個分頁會亮一個紅點。</p></div><div class="mi-two">${n ? H.btn('看想要清單', 'data-act="mi-see"', 'btn-k') : '<a class="btn btn-k" href="/">去歌荒救星</a>'}</div></div>${shopSec('店裡現在有', SHOP)}`;
  function want() {
    if (!wEl) return; if (news) { newly = news; news = null; } H.dot('want', false); const a = H.want.slice().sort((x, y) => (y.wantAt || 0) - (x.wantAt || 0)), s = a.filter(x => x.price), r = a.filter(x => !x.price);
    wEl.innerHTML = !a.length || stay ? none(a.length) : `<div class="mi-w"><section class="mi-wl" data-queue>${s.length ? `<h2 class="sec"><b><span>你想要的，店裡現在有 <em>${s.length} 張</em></span></b></h2><div class="mi-sg">${s.map(shopRow).join('')}</div>` : '<h2 class="sec"><b>你想要的，店裡現在都沒有</b></h2>'}</section>${r.length ? `<section class="mi-wr" data-queue>${H.secLabel('店裡現在沒有的', r)}<div class="mi-rg">${r.map(wantRow).join('')}</div></section>` : shopSec('店裡還有', SHOP.filter(x => !H.want.includes(x)), 'mi-wr ')}</div>`;      // 想要的店裡都有：另一欄不要空著，擺店裡其他的
    H.emit('painted', wEl);
  }
  H.action('mi-cart', x => { cart.add(x); want(); $(`.mi-s[data-id="${x.id}"] .mi-go`, wEl)?.focus({ preventScroll: true }); H.toast('放進購物車了。'); });
  let shut = null; const see = () => { stay = false; if (shut) shut(); want(); scrollTo(0, 0); $('.mi-cv', wEl)?.focus({ preventScroll: true }); };
  H.action('mi-see', see);
  H.action('mi-want', x => {
    const i = H.want.indexOf(x), e = !!$('.mi-none', wEl); stay = e; if (i < 0) { x.wantAt = Date.now(); H.want.unshift(x); } else H.want.splice(i, 1); H.keep(want); if (!e) near(wEl, 0, '.mi-wt, .mi-go');
    shut = i < 0 ? H.toast('放進想要清單了。', e ? { act: '去看', fn: see } : {}) : H.toast('從想要清單拿掉了。');
  });
  H.action('mi-off', x => { const i = H.want.indexOf(x); if (i < 0) return; H.want.splice(i, 1); const b = $$('.mi-off', wEl).findIndex(e => e.dataset.arg === x.id); want(); const n = $$('.mi-off', wEl); if (n.length) n[Math.min(b, n.length - 1)].focus({ preventScroll: true }); H.toast(`已從想要清單拿掉《${esc(H.cut(x.album))}》`, { act: '復原', ms: 8000, fn: () => { H.want.splice(i, 0, x); want(); } }); });

  // ── 抽卡紀錄 ──
  const days = () => { const o = [], now = day(Date.now()), key = d => d.y * 1e4 + d.m * 100 + d.d, y = day(Date.now() - 864e5); draws.filter(d => only === 'all' || !H.has(d.x)).forEach(d => { const t = day(d.at), k = key(t); let s = o[o.length - 1]; if (!s || s.k !== k) o.push(s = { k, name: k === key(now) ? '今天' : k === key(y) ? '昨天' : `${t.m} 月 ${t.d} 日`, a: [] }); s.a.push(d); }); return o; };
  const drawRow = d => { const x = d.x, t = day(d.at); return `<article class="mi-d" data-id="${x.id}">${cv(x, 64)}<button type="button" class="mi-tx" data-open="${x.id}"><span class="mi-al">${esc(x.album)}</span><span class="mi-by"><span>${esc(x.artist)}</span></span></button><span class="mi-src"><i>${d.src === 'special' ? px('ticket') : px(d.src, 28)}</i><span>${H.SRC[d.src][0]}</span><small>${t.hm}</small></span><span class="mi-yr">${x.year}</span><div class="mi-act">${inBtn(x, 'btn mi-get', d.src, '收進<u>唱片櫃</u><s>來</s>')}</div></article>`; };
  function history() {
    if (!hEl) return; const left = draws.filter(d => !H.has(d.x)).length, a = days(), tk = passBar();
    hEl.innerHTML = draws.length ? `<div class="mi-h2"><aside class="mi-hl"><nav class="idx" aria-label="哪一天">${a.map((s, i) => `<button type="button" data-day="${i}"><b>${s.name}</b><span class="sp-w">${H.spines(s.a.map(d => d.x), { pitch: 6 })}</span><small>${s.a.length}</small></button>`).join('')}</nav></aside><div class="mi-hr">${tk}${H.seg([['all', '全部', draws.length], ['no', '還沒收的', left]], only, k => `data-act="mi-f" data-arg="${k}"`)}<div data-queue>${a.map((s, i) => `<section data-k="${i}">${H.secLabel(s.name, s.a.map(d => d.x))}${s.a.map(drawRow).join('')}</section>`).join('') || '<div class="none"><p>抽到的都收進來了。</p></div>'}</div><p class="mi-end"><span>最多留 ${CAP} 筆，滿了從最舊的開始丟。</span><button type="button" class="lnk" data-act="mi-wipe">清掉紀錄</button></p></div></div>`
      : `${tk ? `<div class="mi-h2 is-no"><div class="mi-hr">${tk}</div></div>` : ''}<div class="mi-none"><div class="mi-slot">${px('random', 56)}</div><div class="mi-nt"><h2 class="mi-h">這裡還沒有紀錄。</h2><p class="read">在歌荒救星抽到的都會記在這裡，當時沒收的，之後還找得到。</p></div><div class="mi-two"><a class="btn btn-k" href="/">去歌荒救星</a></div></div>`;
    H.emit('painted', hEl); spy();
  }
  H.action('mi-f', k => { only = k; H.keep(history); });
  H.action('mi-wipe', () => { const a = draws.splice(0); history(); scrollTo(0, 0); H.toast('紀錄清掉了。', { act: '復原', ms: 8000, fn: () => { draws.push(...a); history(); } }); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (!b) return; const s = $(`[data-k="${b.dataset.day}"]`, hEl); scrollTo({ top: s.getBoundingClientRect().top + scrollY - stick() - 20 }); if (!e.detail) { const h = $('.sec', s); h.tabIndex = -1; h.focus({ preventScroll: true }); } });
  const stick = () => parseFloat(getComputedStyle($('.site-top')).height) + (H.bare ? 0 : 32);
  let tick = 0; function spy() { tick = 0; if (!hEl || hEl.hidden || !wide.matches) return; let k = 0; $$('section[data-k]', hEl).forEach(s => { if (s.getBoundingClientRect().top < stick() + 60) k = +s.dataset.k; }); $$('[data-day]', hEl).forEach((b, i) => (i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); }
  addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(spy); }, { passive: true });

  const here = id => H.here().base && H.here().base.id === id;
  H.on('change', o => { strip(); check(); if (o && o.quiet) return; if (here('want')) H.keep(want); if (here('history')) H.keep(history); });
  H.on('route', () => { strip(); if (!here('want')) { newly = null; stay = false; } check(); });
  wide.addEventListener('change', () => { if (here('empty')) deck($('.v-empty')); spy(); });

  // ── 登記畫面 ──
  const over = (o, f) => H.screen({ over: 'shelf', enter: (b, a, e) => f(e.fresh), ...o });
  H.screen({ id: 'empty', title: '空的唱片櫃', enter: empty });
  over({ id: 'gift', title: '空的唱片櫃：新會員的新手禮', over: 'empty' }, f => { if (f) { be('member'); gift = true; } pass($('.v-empty')); });
  over({ id: 'guest', title: '訪客的唱片櫃' }, f => { if (f) swap('guest', 38); });
  over({ id: 'guest-20', title: '訪客：第 20 張的提醒' }, f => { if (f) { swap('guest', NUDGE); H.items[0].fresh = true; H.emit('change'); } if (who === 'guest') nudge(); });
  over({ id: 'guest-full', title: '訪客：收滿 300 張' }, f => { if (f) { swap('guest', CAP); pend = [{ x: of('Kaira'), src: 'random' }]; } if (who === 'guest') full(); });
  over({ id: 'merge', title: '登入後併進來' }, f => { if (f) { swap('guest', 38); login(); } if (merged) drop(H.sheet(done())); });
  H.screen({ id: 'history', title: '抽卡紀錄', tab: 'history', enter(el) { hEl = el; history(); } });
  over({ id: 'ticket', title: '抽卡紀錄：手上有抽卡券', over: 'history' }, f => { if (f) { tickets = 2; history(); } });
  H.screen({ id: 'want', title: '想要清單', tab: 'want', enter(el) { wEl = el; want(); } });
  over({ id: 'want-empty', title: '想要清單：還是空的', over: 'want' }, f => { if (f) { H.want.length = 0; want(); } });
  over({ id: 'dot', title: '想要的店裡有了：紅點' }, f => { if (f) { news = of('Misslim'); H.dot('want', '店裡有貨'); } });
})(window.SHELF);

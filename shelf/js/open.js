/* 打開一張：封面左緣包一條寬側標，下面是這張唱片的全部。手機整頁、桌機大視窗（H.page）。
   底部只有一層：沒放歌是兩顆鈕，一放歌同一個位置換成唱盤機的一條，高度一樣，版面不跳。導覽與大台唱盤機都在這一頁後面，不會疊上來。
   唱片從封套抽出來、飛到那一條上；正在放的時候片名、外框、側標上那條書背色都變金色。

   資料不是一次到齊：介紹、直連、店裡有沒有、跟這張像的都是晚到的。一塊一塊分開畫（PART），到了哪一塊就只換那一塊，正在看的地方不會跳。
   專輯頁（album.js）也用得到的放在 H 上：
     H.pour(容器, { 名字: 值 => HTML })　把容器裡 data-p="名字" 的格子填滿，跟上次一樣的不動。回換了幾格
     H.still(捲動的那層, 頂端讓幾 px, fn)　做 fn 的時候，畫面上正在看的那一塊留在原地
     H.reach(捲動的那層, 位置)　回到上次看的地方，還沒長那麼長就邊長邊捲；H.topOf(捲動的那層) 現在該記的位置
     H.introOf(藝人) → Promise 那一筆 { name, intro }｜null 沒有介紹｜undefined 沒拿到，下次再問；H.rated(x) 星等齊不齊，不齊就整排不放；H.unsure() 櫃子裡有什麼是不是還沒問完
     H.sell：店裡那一筆怎麼寫（what 品相、where 在哪、btn 那顆鈕、near 店裡同曲風的、ask 去問店裡有沒有）、購物車（跟首頁同一個 dipCart_v1） */
(function (H) {
  'use strict';
  const { $, $$, esc, px, P, wide, calm } = H, L = H.live, T = window.Turntable, Shop = window.DipShop, Cover = window.DipCover, wait = (ms, v) => new Promise(ok => setTimeout(ok, ms, v));

  let h = null, x = null, want = '', fresh = false, tex = null, full = false, drew = '', order0 = null;      // x：現在這張；還在找的時候是 null，want 是網址上的代號
  const here = () => !!h && h.open, mine = y => here() && x === y;
  function hold(fn) { const e = document.activeElement, k = here() && h.box.contains(e) && e.dataset.keep; if (!k) return H.keep(fn); fn(); if (!e.isConnected) ($(`[data-keep="${k}"]`, h.box) || h.box).focus({ preventScroll: true }); }      // 「放 30 秒」換成「停」是同一個位置、不同一顆，H.keep 認不出來，這裡照 data-keep 找

  // ── 一塊一塊填 ──
  const box = (k, v) => `<span class="op-p" data-p="${k}"${v === undefined ? '' : ` data-v="${v}"`}></span>`;
  function pour(root, part) { let n = 0; $$('[data-p]', root).forEach(e => { if (!e.isConnected || !part[e.dataset.p]) return; const s = part[e.dataset.p](e.dataset.v); if (e.was === s) return; e.was = s; e.innerHTML = s; n += 1 + pour(e, part); }); return n; }
  // 重新整理、從別的網頁回來：下面幾塊還沒到，頁面太短捲不過去。先記著，每到一塊再捲一次，到客人自己動手、或過了 6 秒為止
  let aim = null, aimT = 0; const unaim = () => { aim = null; clearTimeout(aimT); }; ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(k => addEventListener(k, unaim, { capture: true, passive: true }));
  function reach(body, top) { unaim(); body.scrollTop = top; if (top > 0) { aim = { body, top }; aimT = setTimeout(unaim, 6000); } }
  const topOf = body => (aim && aim.body === body ? aim.top : body.scrollTop);
  function still(body, pad, fn) {
    if (aim && aim.body === body) { fn(); body.scrollTop = aim.top; return; }
    const top = (body === document.scrollingElement ? 0 : body.getBoundingClientRect().top) + pad, a = body.scrollTop < 8 ? null : $$('[data-at]', body).find(e => e.getClientRects().length && e.getBoundingClientRect().bottom > top + 8), y = a && a.getBoundingClientRect().top, key = a && a.dataset.at; fn();
    const b = a && (a.isConnected ? a : $(`[data-at="${key}"]`, body)), d = b ? b.getBoundingClientRect().top - y : 0; if (Math.abs(d) >= 1) body.scrollTop += d;
  }
  H.pour = pour; H.still = still; H.reach = reach; H.topOf = topOf;

  // ── 店裡與購物車 ──
  const CART = 'dipCart_v1'; let shopEnd = false;      // shopEnd：店裡的問完了（可能沒問到）
  const readCart = () => { try { const v = JSON.parse(localStorage.getItem(CART) || '[]'); return Array.isArray(v) ? v.filter(p => p && p.id && p.price) : []; } catch (e) { return []; } };
  const canBuy = y => !!(y.net && y.shop && y.shop.online && Shop.priceOf(y.shop.online)), inCart = y => canBuy(y) && readCart().some(p => p.id === y.shop.itemId);
  function toCart(y) {      // 欄位跟首頁 cartItemOf 一樣，少一個那邊的訂單信就會缺字
    if (!canBuy(y)) return false; const r = y.shop, p = r.online, a = readCart();
    if (!a.some(q => q.id === p.id)) { a.push({ id: p.id, name: r.album || p.name || '', artist: r.artist || p.artist || '', raw: `${p.artist || ''} ${p.name || ''}`.trim(), cond: [p.condition && `品相 ${p.condition}`, Shop.pressingZh(p.pressing), p.edition, p.obi && '有側標'].filter(Boolean).join('、'), price: Shop.priceOf(p), img: Cover.safe(p.imageUrl || (p.imageUrls || [])[0]) }); try { localStorage.setItem(CART, JSON.stringify(a)); } catch (e) { return false; } }
    badge(); return true;
  }
  function badge() {      // 頂欄右邊的「購物車 1」。跟 dip-nav.js 同一個樣子，那邊只在開頁時畫一次
    const bar = $('.site-top'), n = readCart().length; if (!bar) return; let b = $('.topbar-right', bar); if (!n) return b && b.remove(); if (!b) { b = document.createElement('div'); b.className = 'topbar-right'; bar.append(b); }
    b.innerHTML = `<a class="cart-btn" href="/#cart" aria-label="購物車，${n} 張">購物車 <span class="cart-count">${n}</span></a>`;
  }
  const near0 = new Map();
  const sell = H.sell = {
    toCart, inCart, ask: () => L.loadShop().catch(() => {}).then(() => { shopEnd = true; }),
    what(y) { const r = y.shop, zh = Shop.conditionZh(r.condition); return [r.condition && `品相 ${r.condition}${zh ? `（${zh}）` : ''}`, r.pressingYear && `${r.pressingYear} 年壓片`, Shop.pressingZh(r.pressing), r.edition, r.obi && '有側標', r.format].filter(Boolean).map(esc).join('・'); },
    where(y) { const r = y.shop; return inCart(y) ? '已經在購物車裡。' : r.online ? (r.inStore ? '可以線上訂，水星藝大書店架上也有。' : '可以線上訂。') : '在水星藝大書店架上' + (L.shopSure ? '，隨時可能先被買走。' : shopEnd ? '。現在查不到能不能線上訂。' : '，正在查能不能線上訂⋯'); },
    price: y => (y.price ? H.nt(y.price) : '價格請洽店員'),
    btn(y) { const r = y.shop; return inCart(y) ? `<a class="btn" href="/#cart" data-keep="cart">去結帳${px('right')}</a>` : canBuy(y) ? `<button type="button" class="btn" data-act="to-cart" data-arg="${y.id}" data-keep="cart">放進購物車</button>` : `<a class="btn" href="/?album=${Shop.albumCode(r.artist, r.album)}" target="_blank" rel="noopener" data-keep="cart">去店內挖寶看${px('right')}</a>`; },
    near(y) {      // 店裡跟這張接近的。挑一次就記住，晚到的資料說賣掉了的再拿掉，不然每到一次資料整排就換一批
      if (!near0.has(y.id)) { if (!L.shop.length || !(y.shop || y.genres.length)) return []; near0.set(y.id, Shop.similar(L.shop, y.shop ? y.shop.genres : y.genres, 6, y.shop ? y.shop.key : Shop.keyOf(y.artist, y.album), y.artist).map(r => [L.of({ artist: r.artist, album: r.album, cover: r.cover }), Cover.thumb(r.photos[0] || '', 300)])); }
      return near0.get(y.id).filter(([z]) => z.shop && z !== y);
    },
    row: a => `<div class="shelf-row shelf-near" data-scroll data-src="shop">${a.map(([y, pic]) => { const u = y.coverS || y.cover || pic; return `<a class="rc" href="#album/${y.id}" data-act="album" data-arg="${y.id}"><span class="rc-cover"><i class="rc-blank">${esc(y.album)}</i>${u ? `<img src="${esc(u)}" alt="" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()">` : ''}${y.price ? `<span class="price-tag">${H.nt(y.price)}</span>` : ''}</span><span class="rc-artist">${esc(y.artist)}</span><span class="rc-album">${esc(y.album)}</span></a>`; }).join('')}</div>`,
  };
  H.action('to-cart', y => { if (!toCart(y)) return H.toast('這個瀏覽器不讓存，放不進購物車。', { ms: 6000 }); H.emit('change', { cart: true }); });
  addEventListener('storage', e => { if (e.key === CART || e.key === null) { badge(); H.emit('change', { cart: true }); } }); addEventListener('pageshow', e => { if (e.persisted) { badge(); H.emit('change', { cart: true }); } });      // 別的分頁放的、從首頁按上一頁回來的

  // ── 側標。照日本盤的排法：頂端一條色帶（這張封面的書背色）印發行的店名，中間直排兩行（右邊小字是哪一天、左邊大字是怎麼遇到的），底下是第幾張。
  //    放歌的時候色帶變金色、改寫「正在放」。頂點卡的色帶是燙箔，印的是等級。很舊的沒記日期和來源，大字就寫「我的唱片櫃」 ──
  function words(o) {      // 「從店內挖寶加的」→ 從・店內挖寶・加的：地方寫大，其他寫小
    const s = H.SRC[o.source]; if (!s) return ''; const big = s[2] || s[0], i = s[1].indexOf(big);
    return i < 0 ? `<b>${s[1]}</b>` : `${i ? `<small>${s[1].slice(0, i)}</small>` : ''}<b>${big}</b><small>${s[1].slice(i + big.length)}</small>`;
  }
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), lum = a => { const v = a.map(u => u / 255).map(u => (u <= .03928 ? u / 12.92 : ((u + .055) / 1.055) ** 2.4)); return v[0] * .2126 + v[1] * .7152 + v[2] * .0722; };
  function hue(hex) {      // 色帶上要印字：墨色挑深或淺，再把底色推開一點，對比到 5.5 為止
    let c = rgb(H.tone(hex)[0]); const dark = lum(c) > .17, ink = lum(rgb(dark ? '#141210' : '#fff3c8')) + .05, far = dark ? [255, 250, 235] : [0, 0, 0], ok = () => { const a = lum(c) + .05; return Math.max(a, ink) / Math.min(a, ink) >= 5.5; };
    for (let n = 0; n < 12 && !ok(); n++) c = c.map((v, i) => v + (far[i] - v) * .08); return [`rgb(${c.map(Math.round).join(',')})`, dark ? '#141210' : '#fff3c8'];
  }
  const HEAD = o => (H.APEX[o.tier] ? H.TIER[o.tier] : '沾記唱片');
  function band(o) {
    const d = o.t ? H.zhDate(o.t) : '', w = words(o), c = hue(o.spine), i = d.indexOf('年') + 1, s = H.SRC[o.source], n = o.count > 1 ? `<i>×${o.count}</i>` : '', long = s ? s[1].length > 7 || (s[2] || s[0]).length > 4 || !s[1].startsWith(s[2] || s[0]) : !!d, tell = [o.no && `第 ${o.no} 張`, d, s && s[1], n && `收過 ${o.count} 次`, H.APEX[o.tier] && H.TIER[o.tier]].filter(Boolean).join('，');
    return `<div class="op-ob${H.APEX[o.tier] ? ' is-foil is-' + o.tier : ''}${long ? ' is-long' : ''}" role="img" aria-label="側標：${tell || '我的唱片櫃'}" style="--sp:${c[0]};--ink:${c[1]}"><b class="op-hd">${HEAD(o)}</b>
<div class="op-v"><p class="op-d"><span>${w ? d : d.slice(0, i)}</span>${n}</p><p class="op-w"><span>${w || `<b>${d.slice(i) || '我的唱片櫃'}</b>`}</span>${n}</p></div>${o.no ? `<b class="op-no is-${Math.min(4, String(o.no).length)}"><small>第</small>${o.no}<small>張</small></b>` : ''}</div>`;
  }
  const jacket = () => `<div class="op-jk${H.APEX[x.tier] ? ' is-ap is-' + x.tier : ''}" data-at="jk">${box('band')}${box('cv')}</div>`;
  const front = () => { const c = H.cover(x, 480, { eager: true }) + box('tag'); return x.preview ? `<button type="button" class="op-cv" data-play="${x.id}" data-keep="cv" aria-label="放 30 秒：${esc(x.album)}">${c}</button>` : `<div class="op-cv">${c}</div>`; };

  // ── 各段。沒有資料的整段不放 ──
  const told = new Set(), folk = new Map(), kin = new Map(), dud = new Set();      // 介紹問完的｜有介紹的藝人｜每張算過的「跟這張像的」｜沒拿到的
  const sec = (cls, name, body, n, o) => `<section class="op-s ${cls}" data-at="${cls}">${H.secLabel(name, n, o)}${body}</section>`;
  const head = () => `<h2 class="op-al" data-at="al">${esc(x.album)}</h2><p class="op-ar">${folk.get(x.artist) ? `<button type="button" class="lnk" data-act="artist" data-arg="${x.id}" data-keep="who" aria-haspopup="dialog"><span>${esc(x.artist)}</span>${px('right')}</button>` : `<span>${esc(x.artist)}</span>`}</p>`;
  const facts = () => { const a = [x.year && ['發行', x.year], x.genres.length && ['曲風', x.genres.map((g, i, all) => `<span>${H.GENRE[g]}${i < all.length - 1 ? '、' : ''}</span>`).join('')], x.cell && ['心情', `<i class="sw" style="--c:${H.CELL[x.cell]}"></i>${H.NAMES[x.cell]}`], x.tier && ['等級', `${H.sq(x.tier, 1)}<span class="${H.APEX[x.tier] ? 'op-sh is-' + x.tier : ''}">${H.TIER[x.tier]}</span>`]].filter(Boolean); return a.length ? `<div data-at="f">${H.fields(a, `op-f n-${a.length}`)}</div>` : ''; };
  const note = () => (x.note ? sec('op-note', `${x.t ? `${x.t.m}/${x.t.d} ` : ''}心情選歌寫給你的`, `<p class="read">${esc(x.note)}</p>`) : '');
  const intro = () => (x.desc ? sec('op-de', '介紹', `<div class="say"><p class="op-tx${full ? '' : ' is-cut'}" id="op-tx">${esc(x.desc)}</p><button type="button" class="op-mo" data-op="more" data-keep="more" aria-expanded="${full}" aria-controls="op-tx" hidden></button></div>`) : !told.has(x.id) && x.known ? sec('op-de', '介紹', '<div class="say" role="status" aria-label="正在拿介紹"><i class="op-wt"></i></div>') : '');      // 卡池裡的幾乎都有介紹：先把位置留好
  const rated = y => !!y.stars && y.stars.every((v, i) => v || ['hall', 'pearl', 'heresy'][i] === y.tier) && y.stars.some(Boolean); H.rated = rated;
  const stars = () => (rated(x) ? `<div class="op-st" data-at="st">${H.stars(x)}</div>` : '');
  const shop = () => { if (!x.shop) return ''; const a = sell.what(x); return sec('op-sp', '店裡現在有', `<div class="op-buy fr"><b>${sell.price(x)}</b>${sell.btn(x)}<small>${a ? `${a}<br>` : ''}<span role="status">${sell.where(x)}</span></small></div>`); };
  const mates = () => { const a = sell.near(x); return a.length ? sec('op-mt', '店裡同曲風的', sell.row(a), `${a.length} 張`) : ''; };
  // 跟這張像的：快捲到了才去問（要載整份卡池的名字），先照六張的高度留位置
  const got = y => H.has(y), take = y => (got(y) ? `<button type="button" class="btn op-tk is-got" data-open="${y.id}" data-keep="t${y.id}" aria-label="收進唱片櫃了，打開《${esc(y.album)}》">${px('ok')}<span>收進來了</span></button>` : `<button type="button" class="btn op-tk" data-op="take" data-k="${y.id}" data-keep="t${y.id}" aria-label="把《${esc(y.album)}》收進唱片櫃">${px('plus')}<span>收進唱片櫃</span></button>`);
  const linked = (y, c) => { const t = `<h3 class="lp-al">${esc(y.album)}`; return c.replace(t, () => `<h3 class="lp-al"><a href="#album/${y.id}" data-act="album" data-arg="${y.id}">${esc(y.album)}</a>`); };      // 桌機的卡片：點片名看那張的專輯頁（手機的一行本來就可以點）
  const blank = () => `<div class="op-nw ${wide.matches ? 'grid' : 'op-rows'}" role="status" aria-label="正在找跟這張像的">${(wide.matches ? '<div class="lp"><i class="cv"></i></div>' : '<div class="lr"><i class="cv"></i></div>').repeat(6)}</div>`;
  const nexts = () => { const a = kin.get(x.id); return !a ? (x.pos ? sec('op-nx', '跟這張像的', blank()) : '') : a.length ? sec('op-nx', '跟這張像的', `<div class="${wide.matches ? 'grid' : 'op-rows'}" data-queue data-src="next">${a.map(y => (wide.matches ? linked(y, H.card(y, { foot: box('take', y.id), obi: null, w: 162 })) : H.row(y, { foot: box('take', y.id) }))).join('')}</div>`, `你還沒收的 ${a.length} 張`) : ''; };
  // 其他平台：有直連的寫平台名，沒有的寫「在哪裡找」。Bandcamp 沒直連就不列（搜不到）
  const out = (u, t, cls = '', more = '') => `<a class="lnk ${cls}" href="${esc(u)}" target="_blank" rel="noopener" data-out ${more}><span>${t}</span></a>`;
  const other = () => { const a = Object.keys(H.APPS).filter(k => !H.state.picked || k !== H.state.app).map(k => [k, H.link(x, k)]).filter(([, l]) => l.direct || !(l.other || l.href.includes('bandcamp.com/search'))).sort((p, q) => q[1].direct - p[1].direct), ig = Cover.safe(x.reel);
    return `${a.length ? `<p class="op-s op-ot" data-at="ot"><span>其他平台</span>${a.map(([k, l]) => out(l.href, l.direct ? H.APPS[k] : l.short, l.direct ? '' : 'is-find', k === 'apple' && l.direct && !x.apple ? `data-apple-artist="${esc(x.artist)}" data-apple-album="${esc(x.album)}"` : '')).join('')}</p>` : ''}${ig ? `<p class="op-ot op-ig" data-at="ig">${out(ig, '看 Instagram 貼文')}</p>` : ''}`; };
  const bye = () => `<p class="op-s op-rm" data-at="rm"><button type="button" data-op="remove">${px('trash')}移出唱片櫃</button></p>`;
  const PART = { top: () => topIn(), jk: jacket, band: () => band(x), cv: front, tag: () => (x.price ? `<span class="price-tag">${H.nt(x.price)}</span>` : ''), head, facts, note, intro, stars, shop, mates, nexts, take: id => take(H.get(id)), other };

  // ── 上緣：回去、上一張、下一張、分享。左右照唱片櫃現在的篩選與排序 ──
  const order = () => { if (!order0) { const a = H.list(); order0 = a.includes(x) ? a : H.items.slice(); } return order0; };
  const step = d => { const a = order(), i = a.indexOf(x); return i < 0 ? null : a[i + d]; };
  const HOME = { shelf: '唱片櫃', history: '抽卡紀錄', sky: '星圖' };
  const way = () => { const b = H.here().base; return !b || HOME[b.id] ? `回${HOME[b ? b.id : 'shelf']}` : '返回'; };
  const leftBtn = () => `<button type="button" class="op-bk" data-close data-keep="bk">${px('back')}<span>${way()}</span></button>`;
  const topIn = () => { const nav = (y, k, t) => `<button type="button" data-op="${k}" data-keep="${k}" ${y ? '' : 'disabled'} aria-label="${t}${y ? '：' + esc(y.album) : ''}">${k === 'prev' ? px('left') : ''}<span>${t}</span>${k === 'next' ? px('right') : ''}</button>`;
    return `${leftBtn()}<div class="op-nv">${nav(step(-1), 'prev', '上一張')}${nav(step(1), 'next', '下一張')}</div><button type="button" class="op-sr" data-act="share" data-arg="${x.id}" aria-label="分享《${esc(x.album)}》">${px('share')}</button>`; };
  const top = () => `<header class="op-top${[...way()].length > 5 ? ' is-long' : ''}" data-p="top"></header>`;
  const act = '<div class="op-act"></div>';
  const html = () => (wide.matches
    ? `${top()}<div class="op-in"><div class="op-2"><div class="op-l">${box('jk')}${bye()}</div><div class="op-r">${box('head')}${act}${['facts', 'note', 'intro', 'stars', 'shop', 'other'].map(k => box(k)).join('')}</div></div>${box('mates')}${box('nexts')}</div>`
    : `${top()}<div class="op-in">${['jk', 'head', 'facts', 'note', 'intro', 'stars', 'shop', 'mates', 'nexts', 'other'].map(k => box(k)).join('')}${bye()}</div>`);

  function paint(o = {}) {      // 整頁重畫。top:true 換了一張，回到最上面
    const f = document.activeElement, k = h.box.contains(f) && f.dataset.keep; order0 = null; h.set({ html: html(), foot: wide.matches ? '' : act, label: x.album }); h.box.setAttribute('aria-label', `${x.artist}《${x.album}》`); drew = ''; pour(h.box, PART); act2(); mark(); clampText(); watch(); if (k) ($(`[data-keep="${k}"]:not(:disabled)`, h.box) || h.box).focus({ preventScroll: true }); else if (o.top && !h.box.contains(document.activeElement)) h.box.focus({ preventScroll: true });
    if (o.top) h.body.scrollTop = 0; const j = $('.op-jk', h.box); if (o.dir) j.classList.add(o.dir < 0 ? 'is-l' : 'is-r'); setTimeout(() => $$('.op-jk').forEach(e => { e.classList.remove('is-l', 'is-r'); e.classList.add('is-set'); }), 520);      // is-set：之後換字不再包一次側標
    H.emit('painted', h.box);
  }
  function refresh() {      // 有東西晚到了：只換不一樣的那幾塊
    if (!here() || !x) return; let n = 0; order0 = null; hold(() => { still(h.body, 54, () => { n = pour(h.box, PART); if (n) clampText(); }); act2(); }); if (!n) return; const j = $('.op-jk', h.box); if (j) j.classList.add('is-set'); mark(); watch(); H.emit('painted', h.box);
  }
  function clampText() { const t = $('#op-tx', h.box), b = $('.op-mo', h.box); if (!t) return; b.hidden = !full && t.scrollHeight <= t.clientHeight + 2; b.innerHTML = full ? `<span>收起來</span>${px('up')}` : `<span>看全部</span>${px('down')}`; }
  function mark() { const on = !!P.st && P.x === x; h.box.classList.toggle('is-on', on); const s = $('.op-hd', h.box); if (s) s.textContent = on ? (P.st === 'end' ? '放完了' : P.st === 'load' ? '載入中' : '正在放') : HEAD(x); const b = $('button.op-cv', h.box); if (b) b.setAttribute('aria-label', `${on && P.st !== 'end' ? '停' : '放 30 秒'}：${x.album}`); }

  // ── 放歌那一條：沒放歌兩顆鈕；放歌時換成唱盤機（同一家的機殼、窗、鍵） ──
  const st0 = { spin: .4, drop: 1 }; let raf = 0, last = 0, seen = '', g = null, flying = false;
  function geo(host) {
    if (wide.matches) { const W = host.clientWidth >> 1, HH = 30, go = W < 230 ? 58 : 78, sp = W < 230 ? 26 : 34; return { W, HH, dish: [17, 15, 11], win: [33, 6, W - 33 - 5 - sp - 5 - go - 6, 17], stop: [W - 6 - go - 5 - sp, 6, sp, 18], go: [W - 6 - go, 6, go, 18], open: false }; }
    const W = Math.ceil(innerWidth / 2), M = Math.min(W, 280), o = (W - M) >> 1, tiny = M < 176, HH = 39, r = tiny ? 11 : 14, wx = o + 8 + r * 2 + (tiny ? 5 : 6), ww = tiny ? 52 : M > 225 ? 96 : 66, sx = wx + ww + (tiny ? 4 : 5), sw = tiny ? 22 : 24, gx = sx + sw + 4;
    return { W, HH, dish: [o + 7 + r, 19, r], win: [wx, 8, ww, 22], stop: [sx, 8, sw, 23], go: [gx, 8, o + M - 7 - gx, 23], open: true, tiny };
  }
  const put = (e, a) => { e.style.cssText = `left:${a[0] * 2}px;top:${a[1] * 2}px;width:${a[2] * 2}px;height:${a[3] * 2}px`; };
  function act2() {
    if (!here() || !x) return; const host = $('.op-act', h.box); if (!host) return; const on = !!P.x && !!P.st, other = on && P.x !== x, l = H.link(x), short = l.long.replace('Apple Music', 'Apple').replace('YT Music', 'YT');
    const key = [on ? 'on' : 'off', innerWidth, H.state.app, l.long, x.id, on || x.preview].join();
    if (key !== drew) {
      drew = key; host.classList.toggle('is-on', on); seen = '';
      if (!on) host.innerHTML = (x.preview ? `<button type="button" class="btn" data-play="${x.id}" data-keep="play">${px('play')}<span>放 30 秒</span></button>` : '<button type="button" class="btn" disabled>沒有試聽</button>') + H.goBtn(x, { cls: 'btn btn-k op-go', long: true });
      else {
        host.innerHTML = `<section class="tt op-tt" aria-label="唱盤機"><canvas class="c0"></canvas><canvas class="c1"></canvas><div class="op-win"><p><span class="op-st1" role="status"></span><i class="pxt"></i></p><div class="tt-bar" role="img"><i></i></div></div><button type="button" class="tt-k k-stop" data-stop data-keep="play"></button>${H.goBtn(x, { cls: 'tt-k tt-go', long: true })}</section>`;
        const t = $('.op-tt', host); g = geo(host); t.style.width = g.open ? '' : g.W * 2 + 'px'; t.style.height = g.HH * 2 + 'px'; t.classList.toggle('is-tiny', !!g.tiny);
        T.chassis($('.c0', t), { W: g.W, H: g.HH, open: g.open, slim: true, parts: [{ t: 'dish', x: g.dish[0], y: g.dish[1], r: g.dish[2] }, { t: 'win', x: g.win[0], y: g.win[1], w: g.win[2], h: g.win[3] }, ...(g.open && g.W > 290 ? [{ t: 'bolt', x: 9, y: 9 }, { t: 'bolt', x: g.W - 13, y: 9 }] : [])] });
        put($('.op-win', t), [g.win[0] + 1, g.win[1] + 1, g.win[2] - 2, g.win[3] - 2]); put($('.k-stop', t), g.stop); put($('.tt-go', t), g.go);
        const room = (g.win[2] - 2) * 2 - 10, p = (room + 2) / 30 | 0, d = p < 6 ? p : Math.min(12, p & ~1); $('.tt-bar', t).style.cssText = `--p:${d}px;--d:${d - 2}px`;
      }
      const go = $('.op-go,.tt-go', host), s = $('span', go), c = getComputedStyle(go), fat = () => s.scrollWidth + (go.lastElementChild === s ? 0 : 24) > go.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);      // 放不下：先縮寫平台，再拿掉箭頭，再換小字，最後折成兩行
      if (fat()) s.textContent = short; if (fat() && go.lastElementChild !== s) go.lastElementChild.remove(); if (fat()) go.classList.add('is-sm'); if (fat()) { if (l.direct) s.textContent = '去聽'; else if (l.other) s.textContent = '別的平台'; else s.innerHTML = short.replace(/ 找$/, '<br>找'); }
    }
    const go = $('a.op-go,a.tt-go', host); if (go && go.getAttribute('href') !== l.href && (x[H.state.app] || !l.direct)) go.setAttribute('href', l.href);      // 直連晚一點才到：只換網址，不重畫
    if (!on) return stopSpin();
    const t = $('.op-tt', host), end = P.st === 'end', k = $('.k-stop', t), ask = P.ask && P.st === 'on', was = end ? 'again' : 'stop';
    if (k.dataset.was !== was) { k.dataset.was = was; if (end) { k.removeAttribute('data-stop'); k.dataset.again = ''; } else { k.removeAttribute('data-again'); k.dataset.stop = ''; } k.innerHTML = end ? `${g.open ? '' : px('play')}<span>再放</span>` : `${px('stop')}<span>停</span>`; }
    t.classList.toggle('is-wait', P.st === 'load'); t.classList.toggle('is-ask', ask);
    const w = $('.op-st1', t), say = ask ? '點一下開聲音' : P.st === 'load' ? '載入中' : end ? '放完了' : other ? P.x.album : '正在放'; if (w.textContent !== say) w.textContent = say;
    tick(); disc(); if (!raf && P.st !== 'end') { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  function tick() { const t = here() && $('.op-tt', h.box); if (!t || !P.x) return; const s = P.st === 'end' ? 30 : P.st === 'on' ? Math.min(30, Math.floor(H.time()) + 1) : 0, b = $('.tt-bar', t); b.style.setProperty('--s', s); b.setAttribute('aria-label', `第 ${s} 秒，共 30 秒`); $('.op-win p > i', t).innerHTML = P.st === 'load' || t.classList.contains('is-ask') ? '' : `<b>${s}</b>／30`; }
  const stopSpin = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  function disc() { const c = here() && $('.op-tt .c1', h.box); if (!c || !g) return; const [cx, cy, r] = g.dish, y = Math.round(st0.drop * 4); c.style.visibility = flying ? 'hidden' : ''; T.disc(c, tex, r - 1, st0.spin); c.style.left = (cx - r + 1) * 2 + 'px'; c.style.top = (cy - r + 1 - y) * 2 + 'px'; }
  function loop(t) {      // 33 又 1/3 轉，一圈 36 格，跟大台的一樣
    raf = 0; if (!here() || !P.x || (P.st !== 'on' && P.st !== 'load')) return; const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!calm.matches && !st0.drop) st0.spin = (st0.spin + dt * 3.49) % 6.2832;
    const k = (st0.spin * 5.73 | 0) + '|' + st0.drop; if (k !== seen) { seen = k; disc(); } raf = requestAnimationFrame(loop);
  }
  const tw = (ms, n, f, live) => new Promise(ok => { const t0 = performance.now(); let was = -1; const go = t => { if (!live()) return ok(); const k = Math.min(n, Math.floor((t - t0) / ms * n)); if (k !== was && k >= 0) { was = k; f(k / n); } if (k < n) requestAnimationFrame(go); else ok(); }; requestAnimationFrame(go); });
  const even = v => Math.round(v / 2) * 2;
  // 唱片從封套抽出來：手機從下緣、桌機從右緣（側標包在左邊，開口在右邊），沿弧線落到那一條的凹槽裡
  async function fly(from, live) {
    const r = from.getBoundingClientRect(), box = h.body.getBoundingClientRect(), c0 = $('.op-tt .c0', h.box), d = c0 && c0.getBoundingClientRect(); if (!d || r.width < 30 || r.bottom < box.top + 40 || r.top > box.bottom - 20) return;
    const side = wide.matches && r.width > 300, ra = Math.max(6, Math.round(r.width * .46 / 2)), to = { x: d.left + g.dish[0] * 2, y: d.top + g.dish[1] * 2, r: g.dish[2] - 1 }, cv = document.createElement('canvas'); cv.className = 'fly op-fly'; document.body.append(cv);
    const a0 = { x: r.left + r.width / 2, y: r.top + r.height / 2 }, a = side ? { x: r.right + ra * .9, y: a0.y } : { x: a0.x, y: r.bottom + ra * .5 }, c = side ? { x: Math.max(a.x, to.x) + 40, y: Math.min(a.y, to.y) - 60 } : { x: a.x + 30, y: (a.y + to.y) / 2 };
    await tw(540, 32, k => {
      let X, Y, R = ra, clip = '';
      if (k < .36) { const e = k / .36, q = 1 - (1 - e) * (1 - e); X = a0.x + (a.x - a0.x) * q; Y = a0.y + (a.y - a0.y) * q; clip = side ? `inset(0 0 0 ${Math.max(0, even(r.right + 3 - X + ra * 2))}px)` : `inset(${Math.max(0, even(r.bottom + 3 - Y + ra * 2))}px 0 0 0)`; }
      else { const e = (k - .36) / .64, q = e * e * (1.7 - .7 * e), i = 1 - q; X = i * i * a.x + 2 * i * q * c.x + q * q * to.x; Y = i * i * a.y + 2 * i * q * c.y + q * q * to.y; R = Math.round(ra + (to.r - ra) * q); }
      T.disc(cv, tex, R, k * 2.4); cv.style.clipPath = clip; cv.style.transform = `translate(${even(X - R * 2)}px,${even(Y - R * 2)}px)`;
    }, live); cv.remove();
  }
  const land = H.landing; let job = 0;
  H.landing = async (y, o) => {      // 這一頁開著的時候，唱片落在這一頁的那一條；後面大台的照樣擺好，關掉這一頁接得上
    if (!here() || !x) return land(y, o); const me = ++job, live = () => me === job && here() && P.x === y, big = land(y, { ...o, from: null }), src = o.from && (y === x ? $('.op-cv .cv', h.box) : o.from), from = src && src.isConnected && src;      // 按的是底下那顆鈕，唱片也是從封套抽出來
    st0.drop = 1; tex = null; flying = !!from && !calm.matches; disc();
    await Promise.race([T.texture(y.coverS || y.cover).then(t => { if (me === job) { tex = t; seen = ''; } }), wait(from ? 160 : 500)]);
    if (live() && flying) await fly(from, live); if (me === job) { flying = false; if (live() && !calm.matches) await tw(100, 2, k => { st0.drop = 1 - k; disc(); }, live); st0.drop = 0; seen = ''; disc(); }
    await big;
  };
  H.on('play', () => { if (!here() || !x) return; if (P.x && P.st !== 'load' && !tex) { const y = P.x; T.texture(y.coverS || y.cover).then(t => { if (P.x === y) { tex = t; seen = ''; disc(); } }); } hold(act2); mark(); });
  H.on('tick', tick);

  // ── 手快連點兩下 ──
  // 第一下已經換了鈕、關了這一頁，第二下會落在剛換上的那一顆（收好變「在你的唱片櫃」），或後面頁首的店名。同一個地方 350ms 內的第二下：換了一顆的不算，回去、移出這種只能做一次的也不算；同一顆「下一張」照算
  let tap = null; document.addEventListener('click', e => {
    if (!e.isTrusted) return; const b = e.target.closest('a,button,[data-close]'), k = b ? JSON.stringify([{ ...b.dataset, keep: 0 }, b.getAttribute('href')]) : '', t = performance.now();
    if (tap && t - tap.t < 350 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 24 && (k !== tap.k || tap.once)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    tap = b && b.closest('.lay.op,.v-album') ? { t, x: e.clientX, y: e.clientY, k, once: b.matches('[data-close],[data-op="remove"],[data-act="ed-back"],[data-act="ed-home"],[data-act="ed-go"]') } : null;
  }, true);

  // ── 晚到的資料 ──
  const links = y => ['apple', 'spotify', 'bandcamp'].forEach(k => void L.linkUp([y], k).then(n => { if (n) { L.saveFacts(); if (mine(y)) refresh(); } }).catch(() => {}));      // 補直連網址：到了才換字
  function fetchAll(y) {
    const late = () => { if (mine(y)) refresh(); }; L.desc(y).catch(() => '').then(() => { told.add(y.id); late(); }); void L.see([y]); links(y);
    if (!folk.has(y.artist)) who(y.artist).then(e => { if (e !== undefined) { folk.set(y.artist, e); late(); } }); if (!shopEnd) sell.ask().then(late);
  }
  const near = new IntersectionObserver(a => { if (a.some(e => e.isIntersecting) && x) like(x); }, { rootMargin: '700px 0px' });
  const watch = () => { near.disconnect(); const e = here() && $('.op-nw', h.box); if (e) near.observe(e); };
  const liking = new Set();
  async function like(y) { if (kin.has(y.id) || liking.has(y.id)) return; liking.add(y.id); const a = await L.like(y, 6).catch(() => null); liking.delete(y.id); kin.set(y.id, a || []); if (!a) dud.add(y.id); if (mine(y)) refresh(); }      // 沒拿到：這次不放，下次打開再問

  // ── 開、換一張、關 ──
  let settled = false; H.on('login', () => { settled = true; if (here()) check(); }); H.on('offline', () => { if (here()) check(); });
  const unsure = () => L.waiting || (H.mem('in') === '1' && !settled && !L.offline);      // 櫃子裡有什麼還沒問完，先不要說沒有
  H.unsure = unsure;
  function open(a, o = {}) {
    const again = here(); want = a || ''; fresh = !!o.fresh; if (!again) mount(); const y = H.get(want); if (y && H.has(y)) return show(y, { ...o, again }); if (x && again) { H.stop(); x = null; } look(true);
  }
  function mount() {
    x = null; h = H.page({ html: '<i></i>', foot: wide.matches ? '' : act, label: '打開一張', cls: 'op', onClose: () => { job++; stopSpin(); clearTimeout(nap); near.disconnect(); h = null; x = null; } }); const b = h.box;
    b.addEventListener('click', stay, true); b.addEventListener('scroll', () => { clearTimeout(nap); nap = setTimeout(stay, 400); }, true); b.addEventListener('click', click); b.addEventListener('keydown', keys); swipe(b);
  }
  function show(y, o) {
    const was = x, st = history.state && history.state.op; if (o.again && y === was) return; x = y; full = !!(st && st.full); lost = null; if (dud.delete(x.id)) kin.delete(x.id);      // st：這一筆上一頁以前看過，照記的捲回去（按上一頁、重新整理、去聽完回來）
    if (!st && kin.has(x.id) && kin.get(x.id).some(H.has)) kin.delete(x.id);      // 上次推的有幾張已經收了：重新挑。按上一頁回來的照舊，剛收的那顆還寫著「收進來了」
    if (P.x && P.x !== x) H.stop();      // 看哪一張就聽哪一張：別張還在放就停掉
    else if (P.x) { st0.drop = 0; T.texture(x.coverS || x.cover).then(t => { if (P.x === x) { tex = t; seen = ''; disc(); } }); }
    paint({ top: o.again, dir: o.dir || 0 }); if (st) reach(h.body, st.top || 0); stay(); fetchAll(x);
  }
  // 網址上那張櫃子裡還沒看到：先等櫃子讀完。真的沒有（別人貼的、拿掉的）就改開專輯頁
  function look(first) {
    const y = H.get(want); if (y && H.has(y)) return show(y, { fresh }); if (first) h.set({ html: `<header class="op-top">${leftBtn()}</header><div class="op-in"><p class="op-none" role="status">正在打開這張⋯</p></div>`, foot: '' });
    if (!unsure()) { const w = want; setTimeout(() => { if (here() && !x && want === w) H.go(w ? 'album/' + encodeURIComponent(w) : 'shelf', { replace: true }); }, 0); }
  }
  function check() { if (!x) return look(); if (H.has(x)) return refresh(); if (!unsure()) { const w = x.id; setTimeout(() => { if (here() && x && x.id === w && !H.has(x)) H.go('album/' + w, { replace: true }); }, 0); } }      // 開著的時候別台把它拿掉了
  // 捲到哪裡、介紹有沒有展開，記在這一筆上一頁裡：點去別張的專輯頁再按上一頁，停在原本看到的地方
  let nap = 0; const stay = () => { if (!here() || !x) return; try { history.replaceState({ ...(history.state || {}), op: { top: topOf(h.body), full, base: H.here().base.id } }, ''); } catch (e) { /* 換得太快，瀏覽器不收就算了 */ } };
  const to = d => { const y = x && step(d); if (y) { turn = d; H.go('open/' + y.id, { replace: true }); } }; let turn = 0;
  function swipe(box) {      // 手指在封面上左右撥，換上一張下一張
    let s = null, done = 0; box.addEventListener('touchstart', e => { s = e.touches.length === 1 && e.target.closest('.op-jk') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    box.addEventListener('touchend', e => { if (!s) return; const t = e.changedTouches[0], dx = t.clientX - s[0], dy = t.clientY - s[1]; s = null; if (Math.abs(dx) < 48 || Math.abs(dy) > Math.abs(dx) * .6) return; done = Date.now(); to(dx < 0 ? 1 : -1); });
    box.addEventListener('click', e => { if (Date.now() - done < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  function keys(e) { if (e.target.matches('input,textarea') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); to(d); } }
  function click(e) {
    const b = e.target.closest('[data-op]'); if (!b || !x) return; const k = b.dataset.op;
    if (k === 'prev' || k === 'next') return to(k === 'prev' ? -1 : 1);
    if (k === 'more') { full = !full; const t = $('#op-tx', h.box); t.classList.toggle('is-cut', !full); b.setAttribute('aria-expanded', full); clampText(); b.closest('[data-p]').was = intro(); if (!full) { const s = $('.op-de', h.box), y = s.getBoundingClientRect().top - h.body.getBoundingClientRect().top - 64; if (y < 0) h.body.scrollTop += y; } return; }
    if (k === 'take') return void H.collect(H.get(b.dataset.k), 'next', { undo: true });      // 收進去、復原、沒收成，鈕都跟著 change 換
    if (k === 'remove') return leave(e);
  }
  let lost = null, out1 = false;
  function leave(e) {      // 先回到唱片櫃，再拿掉：客人看得到它從哪裡不見的
    const y = x; let done = false; const go = () => { if (done) return; done = true; off(); lost = y; out1 = false; H.remove(y); const b = $('.tst button'); if (b && !e.detail) b.focus({ preventScroll: true }); }, off = H.on('route', go); H.home(true); setTimeout(go, 900);
  }
  // 復原：那張放回原位，側標寫一下「放回來了」
  function back(y) {
    const c = $(`.recs [data-id="${y.id}"]`); if (!c || !c.getClientRects().length) return; const r = c.getBoundingClientRect(); if (r.top < 120 || r.top > innerHeight - 160) scrollTo({ top: Math.max(0, r.top + scrollY - 200) });
    const s = $('.lp-obi', c), f = $('.lp-play,.lr-cv', c); if (f) f.focus({ preventScroll: true }); if (s && !s.firstChild) { s.innerHTML = H.obi({ text: '放回來了', no: y.no }); setTimeout(() => { if (s.textContent.includes('放回來了')) s.innerHTML = ''; }, 2400); }
  }
  H.on('change', () => { if (lost) { if (!H.has(lost)) out1 = true; else if (out1) { const y = lost; lost = null; back(y); } } if (here()) check(); });
  H.on('pool', () => { if (here() && x) links(x); });
  let vw = innerWidth; const fit = () => { if (!here() || !x) return; if (innerWidth !== vw) { vw = innerWidth; drew = ''; act2(); clampText(); } }; addEventListener('resize', fit); if (document.fonts) document.fonts.ready.then(() => { if (here() && x) { drew = ''; act2(); clampText(); } }); wide.addEventListener('change', () => { if (here() && x) paint(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-out]')) H.stop(); });      // 去別的平台聽，也把試聽停掉

  // ── 藝人介紹：站上現成的那一份（data/artist-intros），接在同一種小視窗裡。有介紹的藝人名才點得下去 ──
  const pages = new Map(); let man = null;
  const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return /json/.test(r.headers.get('content-type') || '') ? r.json() : {}; });      // 沒有那一片的時候，主機回的是首頁
  async function who(name) {      // 回那一筆 { name, intro }，沒有就 null，沒連上是 undefined。分片的算法跟 dip-artist-intro.js 同一條
    const k = String(name || '').normalize('NFC').trim().toLowerCase(); if (!k || k === 'various artists') return null;
    try { const m = await (man = man || json('/data/artist-intros/manifest.json')); let n = 0x811c9dc5; for (let i = 0; i < k.length; i++) { n ^= k.charCodeAt(i); n = Math.imul(n, 0x01000193) >>> 0; } const s = String(n % (m.shards || 64)).padStart(2, '0');
      if (!pages.has(s)) { const p = json(`/data/artist-intros/${s}.json?v=${encodeURIComponent(m.updatedAt || '')}`); p.catch(() => pages.delete(s)); pages.set(s, p); } const e = ((await pages.get(s)).entries || {})[k]; return e && e.intro ? e : null; } catch (e) { man = null; }
  }
  H.introOf = who;
  H.action('artist', async y => { const a = typeof y === 'string' ? y : y && y.artist, e = await who(a); if (!e) return H.toast('這位藝人還沒有介紹。'); H.sheet({ title: esc(e.name || a), cls: 'op-who', html: `<p class="read">${esc(e.intro)}</p>` }); });

  // ── 登記畫面。從哪一頁打開的，後面就留著哪一頁；從別張的專輯頁按上一頁回來，照這一筆記的那一頁 ──
  H.screen({ id: 'open', title: '打開一張', over: () => { const b = H.here().base, o = (history.state && history.state.op || {}).base; return HOME[o] ? o : b && b.id !== 'empty' ? b.id : 'shelf'; }, enter(b, a, e) { const d = turn; turn = 0; open(a, { dir: d, fresh: e.fresh }); } });
})(window.SHELF);

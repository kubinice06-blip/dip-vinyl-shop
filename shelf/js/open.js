/* 打開一張：封面左緣包一條寬側標，下面是這張唱片的全部。手機整頁、桌機大視窗（H.page）。
   底部只有一層：沒放歌是兩顆鈕，一放歌同一個位置換成唱盤機的一條，高度一樣，版面不跳。導覽與大台唱盤機都在這一頁後面，不會疊上來。
   唱片從封套抽出來、飛到那一條上；正在放的時候片名、外框、側標上那條書背色都變金色。 */
(function (H) {
  'use strict';
  const { $, esc, px, P, wide, calm } = H, T = window.Turntable, wait = (ms, v) => new Promise(ok => setTimeout(ok, ms, v));
  const crate = [...H.items, ...H.want].filter(x => x.price);      // 店裡現在有的

  let h = null, x = null, tex = null, full = false, naming = false, drew = '', seq = [];
  const here = () => !!h && h.open;
  function hold(fn) { const e = document.activeElement, k = here() && h.box.contains(e) && e.dataset.keep; if (!k) return H.keep(fn); fn(); if (!e.isConnected) ($(`[data-keep="${k}"]`, h.box) || h.box).focus({ preventScroll: true }); }      // 「放 30 秒」換成「停」是同一個位置、不同一顆，H.keep 認不出來，這裡照 data-keep 找

  // ── 側標。照日本盤的排法：頂端一條色帶（這張封面的書背色）印發行的店名，中間直排兩行（右邊小字是哪一天、左邊大字是怎麼遇到的），底下是第幾張。
  //    放歌的時候色帶變金色、改寫「正在放」。頂點卡的色帶是燙箔，印的是等級 ──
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
    const d = o.t ? H.zhDate(o.t) : '', w = words(o), c = hue(o.spine), i = d.indexOf('年') + 1, s = H.SRC[o.source], n = o.count > 1 ? `<i>×${o.count}</i>` : '';
    return `<div class="op-ob${H.APEX[o.tier] ? ' is-foil is-' + o.tier : ''}${s && s[1].length > 7 ? ' is-long' : ''}" role="img" aria-label="側標：第 ${o.no} 張${d ? '，' + d : ''}${s ? '，' + s[1] : ''}${n ? `，收過 ${o.count} 次` : ''}${H.APEX[o.tier] ? '，' + H.TIER[o.tier] : ''}" style="--sp:${c[0]};--ink:${c[1]}"><b class="op-hd">${HEAD(o)}</b>
<div class="op-v"><p class="op-d"><span>${w ? d : d.slice(0, i)}</span>${n}</p><p class="op-w"><span>${w || `<b>${d.slice(i)}</b>`}</span>${n}</p></div>${o.no ? `<b class="op-no is-${Math.min(4, String(o.no).length)}"><small>第</small>${o.no}<small>張</small></b>` : ''}</div>`;
  }
  const jacket = () => { const c = H.cover(x, 480, { eager: true }) + (x.price ? `<span class="price-tag">${H.nt(x.price)}</span>` : ''); return `<div class="op-jk${H.APEX[x.tier] ? ' is-ap is-' + x.tier : ''}">${band(x)}${x.preview ? `<button type="button" class="op-cv" data-play="${x.id}" data-keep="cv" aria-label="放 30 秒：${esc(x.album)}">${c}</button>` : `<div class="op-cv">${c}</div>`}</div>`; };

  // ── 各段 ──
  const sec = (cls, name, body, n, o) => `<section class="op-s ${cls}">${H.secLabel(name, n, o)}${body}</section>`;
  const head = () => `<h2 class="op-al">${esc(x.album)}</h2><p class="op-ar">${x.out ? `<span>${esc(x.artist)}</span>` : `<button type="button" class="lnk" data-act="artist" data-arg="${x.id}" aria-haspopup="dialog"><span>${esc(x.artist)}</span>${px('right')}</button>`}${x.out && x.year ? `<small>${x.year}</small>` : ''}</p>`;
  const facts = () => { const a = [x.year && ['發行', x.year], x.genres && x.genres.length && ['曲風', x.genres.map(g => H.GENRE[g]).join('、')], x.cell && ['心情', `<i class="sw" style="--c:${H.CELL[x.cell]}"></i>${H.NAMES[x.cell]}`], x.tier && ['等級', `${H.sq(x.tier, 1)}<span class="${H.APEX[x.tier] ? 'op-sh is-' + x.tier : ''}">${H.TIER[x.tier]}</span>`]].filter(Boolean); return a.length > 1 ? H.fields(a, 'op-f') : ''; };
  const note = () => (x.note ? sec('op-note', `${x.t.m}/${x.t.d} 心情選歌寫給你的`, `<p class="read">${esc(x.note)}</p>`) : '');
  const intro = () => sec('op-de', '介紹', x.desc ? `<div class="say"><p class="op-tx${full ? '' : ' is-cut'}" id="op-tx">${esc(x.desc)}</p><button type="button" class="op-mo" data-op="more" data-keep="more" aria-expanded="${full}" aria-controls="op-tx" hidden></button></div>` : '<p class="op-none">dip 還沒有這張的介紹。</p>');
  const stars = () => (x.stars ? `<div class="op-st">${H.stars(x)}</div>` : '');
  const lists = () => sec('op-li', '清單', `<div class="chs">${H.lists.map((n, i) => H.check(esc(n), x.lists.has(n), `data-op="list" data-k="${i}" data-keep="l${i}"`)).join('')}${naming ? '' : `<button type="button" class="ch is-new" data-op="new" data-keep="new">${px('plus')}新清單</button>`}</div>${naming ? `<div class="op-nl">${H.input({ id: 'op-nl', ph: '清單名稱', attr: 'maxlength="24" enterkeyhint="done" aria-label="新清單的名稱"' })}${H.btn('加進去', 'data-op="add"')}</div>` : ''}`);
  const memo = () => sec('op-me', '<label for="op-me">備註</label>', H.input({ id: 'op-me', area: true, ph: '寫給自己看的。', value: x.memo, attr: 'maxlength="300" rows="2" data-keep="memo"' }) + '<p class="op-n" aria-live="off"></p>', '只有你看得到');
  const shop = () => (x.price ? sec('op-sp', '店裡現在有', `<div class="op-buy fr"><b>${H.nt(x.price)}</b><a class="btn" href="${H.albumUrl(x).replace('https://dipvinyl.tw', '')}" target="_blank" rel="noopener">去店內挖寶看${px('right')}</a><small>架上的唱片隨時可能先被買走。</small></div>`) : '');
  // 店裡同曲風的：跟專輯頁同一排小卡
  const mate = () => crate.filter(y => y.id !== x.id && y.genres.some(g => x.genres.includes(g))).slice(0, 6);
  const mates = () => { const a = mate(); return a.length ? sec('op-mt', '店裡同曲風的', `<div class="shelf-row shelf-near" data-scroll>${a.map(y => `<a class="rc" href="#album/${y.id}"><span class="rc-cover"><i class="rc-blank">${esc(y.album)}</i><img src="${esc(y.coverS || y.cover)}" alt="" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()"><span class="price-tag">${H.nt(y.price)}</span></span><span class="rc-artist">${esc(y.artist)}</span><span class="rc-album">${esc(y.album)}</span></a>`).join('')}</div>`, `${a.length} 張`) : ''; };
  // 同曲風、心情座標最近、還沒收過的六張
  let six = []; const kin = new Map();
  function near() {
    if (!x.pos) return []; const d = y => Math.hypot(...y.pos.map((v, i) => v - x.pos[i])) + (y.genres.some(g => x.genres.includes(g)) ? 0 : 60);
    const no = mate(); return [...H.next, ...H.want].filter((y, i, a) => y.pos && y.id !== x.id && !H.has(y) && !no.includes(y) && a.findIndex(z => z.id === y.id) === i).sort((a, b) => d(a) - d(b)).slice(0, 6);
  }
  const got = y => H.has(y), take = y => (got(y) ? `<button type="button" class="btn op-tk is-got" data-open="${y.id}" data-keep="t${y.id}" aria-label="收進唱片櫃了，打開《${esc(y.album)}》">${px('ok')}<span>收進來了</span></button>` : `<button type="button" class="btn op-tk" data-op="take" data-k="${y.id}" data-keep="t${y.id}" aria-label="把《${esc(y.album)}》收進唱片櫃">${px('plus')}<span>收進唱片櫃</span></button>`);
  const linked = (y, c) => c.replace(`<h3 class="lp-al">${esc(y.album)}`, `<h3 class="lp-al"><a href="#album/${y.id}">${esc(y.album)}</a>`);      // 桌機的卡片：點片名看那張的專輯頁（手機的一行本來就可以點）
  const nexts = () => (six.length ? sec('op-nx', '跟這張像的', `<div class="${wide.matches ? 'grid' : 'op-rows'}" data-queue>${six.map(y => (wide.matches ? linked(y, H.card(y, { foot: take(y), obi: null, w: 162 })) : H.row(y, { foot: take(y) }))).join('')}</div>`, `你還沒收的 ${six.length} 張`) : '');
  const other = () => { const a = Object.keys(H.APPS).filter(k => k !== H.state.app && x[k]); return a.length ? `<p class="op-s op-ot"><span>其他平台</span>${a.map(k => `<a class="lnk" href="${esc(x[k])}" target="_blank" rel="noopener" data-out><span>${H.APPS[k]}</span></a>`).join('')}</p>` : ''; };
  const bye = () => `<p class="op-s op-rm"><button type="button" data-op="remove">${px('trash')}移出唱片櫃</button></p>`;

  // ── 上緣：回去、上一張、下一張、分享 ──
  // 從清單那一頁打開的，左上寫回那個清單，左右也照那個清單的順序；其他照唱片櫃現在的篩選與排序
  const pile = () => { const b = H.here().base, e = b && b.id === 'pile' && $('h1.ls-obi b', b.el); return e ? e.textContent : ''; };
  const order = () => { const p = pile(), a = p && H.LISTS ? H.LISTS.inside(p) : H.list(); return a.includes(x) ? a.slice() : H.items.slice(); };
  const step = d => { const a = seq.filter(H.has), i = a.indexOf(x); return i < 0 ? null : a[i + d]; };
  const HOME = { shelf: '唱片櫃', empty: '唱片櫃', want: '想要清單', history: '抽卡紀錄', sky: '星圖' };
  const way = () => { const b = H.here().base, p = pile(); return p ? `回${[...p].length > 6 ? '清單' : esc(p)}` : !b || HOME[b.id] ? `回${HOME[b ? b.id : 'shelf']}` : '返回'; };
  function top() {
    const w = way(), nav = (y, k, t) => `<button type="button" data-op="${k}" data-keep="${k}" ${y ? '' : 'disabled'} aria-label="${t}${y ? '：' + esc(y.album) : ''}">${k === 'prev' ? px('left') : ''}<span>${t}</span>${k === 'next' ? px('right') : ''}</button>`;
    return `<header class="op-top${[...w].length > 5 ? ' is-long' : ''}"><button type="button" class="op-bk" data-close>${px('back')}<span>${w}</span></button><div class="op-nv">${nav(step(-1), 'prev', '上一張')}${nav(step(1), 'next', '下一張')}</div><button type="button" class="op-sr" data-act="share" data-arg="${x.id}" aria-label="分享《${esc(x.album)}》">${px('share')}</button></header>`;
  }
  const act = () => '<div class="op-act"></div>';
  // 桌機：有介紹的，清單與備註放封套下面；還沒有介紹的右邊會空掉一大塊，清單與備註就搬過去接在後面，左邊只留封套
  const html = () => { const mine = lists() + memo(), L = wide.matches && !x.desc; return wide.matches
    ? `${top()}<div class="op-in"><div class="op-l">${jacket()}${L ? '' : mine}${bye()}</div><div class="op-r">${head()}${act()}${facts()}${note()}${intro()}${stars()}${L ? mine : ''}${shop()}${other()}</div>${mates()}${nexts()}</div>`
    : `${top()}<div class="op-in">${jacket()}${head()}${facts()}${note()}${intro()}${stars()}${mine}${shop()}${mates()}${nexts()}${other()}${bye()}</div>`; };

  function paint(o = {}) {      // 整頁重畫。top:true 換了一張，回到最上面
    h.set({ html: html(), foot: wide.matches ? '' : act(), label: x.album }); h.box.setAttribute('aria-label', `${x.artist}《${x.album}》`); drew = ''; act2(); mark(); clampText(); grow(); if (o.top && !h.box.contains(document.activeElement)) h.box.focus({ preventScroll: true });
    if (o.top) h.body.scrollTop = 0; if (o.dir !== undefined) { const j = $('.op-jk', h.box); j.classList.add('is-in'); if (o.dir) j.classList.add(o.dir < 0 ? 'is-l' : 'is-r'); }
    H.emit('painted', h.box);
  }
  function clampText() { const t = $('#op-tx', h.box), b = $('.op-mo', h.box); if (!t) return; b.hidden = !full && t.scrollHeight <= t.clientHeight + 2; b.innerHTML = full ? `<span>收起來</span>${px('up')}` : `<span>看全部</span>${px('down')}`; }
  function grow() { const t = $('#op-me', h.box); if (!t) return; t.style.height = 'auto'; t.style.height = Math.max(84, t.scrollHeight) + 'px'; const n = [...t.value].length, c = $('.op-n', h.box); c.textContent = n > 200 ? `${n}／300` : ''; }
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
    if (!here()) return; const host = $('.op-act', h.box); if (!host) return; const on = !!P.x && !!P.st, other = on && P.x !== x, l = H.link(x), short = l.long.replace('Apple Music', 'Apple').replace('YT Music', 'YT');
    const key = on ? 'on' + innerWidth + H.state.app : 'off' + H.state.app + innerWidth;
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
    if (!here()) return land(y, o); const me = ++job, live = () => me === job && here() && P.x === y, big = land(y, { ...o, from: null }), src = o.from && (y === x ? $('.op-cv .cv', h.box) : o.from), from = src && src.isConnected && src;      // 按的是底下那顆鈕，唱片也是從封套抽出來
    st0.drop = 1; tex = null; flying = !!from && !calm.matches; disc();
    await Promise.race([T.texture(y.coverS || y.cover).then(t => { if (me === job) { tex = t; seen = ''; } }), wait(from ? 160 : 500)]);
    if (live() && flying) await fly(from, live); if (me === job) { flying = false; if (live() && !calm.matches) await tw(100, 2, k => { st0.drop = 1 - k; disc(); }, live); st0.drop = 0; seen = ''; disc(); }
    await big;
  };
  H.on('play', () => { if (!here()) return; if (P.x && P.st !== 'load' && !tex) { const y = P.x; T.texture(y.coverS || y.cover).then(t => { if (P.x === y) { tex = t; seen = ''; disc(); } }); } hold(act2); mark(); });
  H.on('tick', tick);

  // ── 開、換一張、關 ──
  function open(y, o = {}) {
    y = H.get(y) || H.items[0]; const again = here(), was = x, st = !again && !o.fresh && history.state && history.state.op; if (again && y === was) return; x = y; full = !!(st && st.full); naming = false; if (!again) seq = order();
    six = (st && kin.get(x.id)) || near(); kin.set(x.id, six);
    if (P.x && P.x !== x) H.stop();      // 看哪一張就聽哪一張：別張還在放就停掉
    else if (P.x) { st0.drop = 0; T.texture(x.coverS || x.cover).then(t => { if (P.x === x) { tex = t; seen = ''; disc(); } }); }
    who(x.artist);      // 先拿好藝人介紹，點下去就有
    if (!again) {
      h = H.page({ html: '<i></i>', label: x.album, cls: 'op', onClose: () => { job++; stopSpin(); clearTimeout(nap); h = null; } }); const b = h.box; b.addEventListener('click', stay, true); b.addEventListener('scroll', () => { clearTimeout(nap); nap = setTimeout(stay, 400); }, true);
      b.addEventListener('click', click); b.addEventListener('input', typed); b.addEventListener('keydown', keys); swipe(b); b.addEventListener('mousedown', e => { if (e.target.closest('.op-nl .btn')) e.preventDefault(); });      // 按「加進去」的時候輸入框不先失焦：不然鍵盤收掉、底部那排跳回來，手指就按到別的
    }
    paint({ top: again, dir: o.dir || 0 }); if (st) h.body.scrollTop = st.top;
  }
  // 捲到哪裡、介紹有沒有展開，記在這一筆上一頁裡：點去別張的專輯頁再按上一頁，停在原本看到的地方
  let nap = 0; const stay = () => { if (!here()) return; try { history.replaceState({ ...(history.state || {}), op: { top: h.body.scrollTop, full } }, ''); } catch (e) { /* 換得太快，瀏覽器不收就算了 */ } };
  const to = d => { const y = step(d); if (y) { turn = d; H.go('open/' + y.no, { replace: true }); } }; let turn = 0;
  function swipe(box) {      // 手指在封面上左右撥，換上一張下一張
    let s = null, done = 0; box.addEventListener('touchstart', e => { s = e.touches.length === 1 && e.target.closest('.op-jk') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    box.addEventListener('touchend', e => { if (!s) return; const t = e.changedTouches[0], dx = t.clientX - s[0], dy = t.clientY - s[1]; s = null; if (Math.abs(dx) < 48 || Math.abs(dy) > Math.abs(dx) * .6) return; done = Date.now(); to(dx < 0 ? 1 : -1); });
    box.addEventListener('click', e => { if (Date.now() - done < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  function keys(e) {
    const t = e.target, field = t.matches('input,textarea');
    if (t.id === 'op-nl') { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(); } if (e.key === 'Escape' && !e.isComposing) { e.stopPropagation(); naming = false; relist('new'); } return; }
    if (field || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); to(d); }
  }
  function typed(e) { if (e.target.id === 'op-me') { x.memo = e.target.value; grow(); } }
  function relist(focus) { const o = $('.op-li', h.box); o.outerHTML = lists(); const f = naming ? $('#op-nl', h.box) : focus && $(`.op-li [data-keep="${focus}"]`, h.box); if (naming) H.nameBox(f); if (f) f.focus({ preventScroll: !naming }); }
  function add() { const i = $('#op-nl', h.box), v = i.value.trim(); if (!v) return i.focus(); const n = H.addList(v); H.inList(x, n, true); naming = false; relist('l' + H.lists.indexOf(n)); }
  function click(e) {
    const b = e.target.closest('[data-op]'); if (!b) return; const k = b.dataset.op;
    if (k === 'prev' || k === 'next') return to(k === 'prev' ? -1 : 1);
    if (k === 'more') { full = !full; const t = $('#op-tx', h.box); t.classList.toggle('is-cut', !full); b.setAttribute('aria-expanded', full); clampText(); if (!full) { const s = $('.op-de', h.box), y = s.getBoundingClientRect().top - h.body.getBoundingClientRect().top - 64; if (y < 0) h.body.scrollTop += y; } return; }
    if (k === 'list') return b.setAttribute('aria-pressed', H.inList(x, H.lists[+b.dataset.k]));
    if (k === 'new') { naming = true; return relist(); }
    if (k === 'add') return add();
    if (k === 'take') return take2(b);
    if (k === 'remove') return leave(e);
  }
  function take2(b) {
    const y = H.get(b.dataset.k), swap = () => { const o = here() && $(`[data-keep="t${y.id}"]`, h.box); if (o) { o.outerHTML = take(y); $(`[data-keep="t${y.id}"]`, h.box).focus({ preventScroll: true }); } }; if (H.collect(y, 'next', { undo: swap })) swap();
  }
  function leave(e) {      // 先回到唱片櫃，再拿掉：客人看得到它從哪裡不見的
    const y = x, off = H.on('route', () => { off(); H.remove(y); const b = $('.tst button'); if (b && !e.detail) b.focus({ preventScroll: true }); }); H.back();
  }
  // 復原：那張放回原位，側標寫一下「放回來了」
  H.on('change', o => {
    if (here()) { if (H.has(x)) act2(); return; } if (!o || !o.back) return; const c = $(`.recs [data-id="${o.back.id}"]`); if (!c) return; const r = c.getBoundingClientRect(); if (r.top < 120 || r.top > innerHeight - 160) scrollTo({ top: Math.max(0, r.top + scrollY - 200) });
    const s = $('.lp-obi', c), f = $('.lp-play,.lr-cv', c); if (f) f.focus({ preventScroll: true }); if (s && !s.firstChild) { s.innerHTML = H.obi({ text: '放回來了', no: o.back.no }); setTimeout(() => { if (s.textContent.includes('放回來了')) s.innerHTML = ''; }, 2400); }
  });
  let vw = innerWidth; const fit = () => { if (!here()) return; if (innerWidth !== vw) { vw = innerWidth; drew = ''; act2(); clampText(); grow(); } }; addEventListener('resize', fit); if (document.fonts) document.fonts.ready.then(() => { if (here()) { drew = ''; act2(); clampText(); grow(); } }); wide.addEventListener('change', () => { if (here()) paint(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-out]')) H.stop(); });      // 去別的平台聽，也把試聽停掉

  // ── 藝人介紹：站上現成的那一份（data/artist-intros），接在同一種小視窗裡 ──
  const shelf = new Map(); let man = null;
  async function who(name) {
    const k = String(name).normalize('NFC').trim().toLowerCase(); try { man = man || fetch('/data/artist-intros/manifest.json').then(r => r.json()); const m = await man; let n = 0x811c9dc5; for (let i = 0; i < k.length; i++) { n ^= k.charCodeAt(i); n = Math.imul(n, 0x01000193) >>> 0; } const s = String(n % (m.shards || 64)).padStart(2, '0');
      if (!shelf.has(s)) shelf.set(s, fetch(`/data/artist-intros/${s}.json`).then(r => r.json())); return (await shelf.get(s)).entries[k] || null; } catch (e) { man = null; return null; }
  }
  H.action('artist', async y => { const a = typeof y === 'string' ? y : y && y.artist, e = await who(a); if (!e) return H.toast('這位藝人還沒有介紹。'); H.sheet({ title: esc(e.name || a), cls: 'op-who', html: `<p class="read">${esc(e.intro)}</p>` }); });

  // ── 登記畫面。從哪一頁打開的，後面就留著哪一頁 ──
  let lab = false; H.on('lab', () => { lab = true; back(); });
  const scr = (o, f) => H.screen({ ...o, over: () => { const b = H.here().base; return lab || !b ? 'shelf' : b.id; }, enter(b, a, e) { lab = false; const d = turn; turn = 0; f(a, e, d); } });
  const ME = 96; H.get(ME).memo = H.get(ME).memo || '一個人開夜車的時候，從頭放到尾。';
  scr({ id: 'open', title: '打開一張' }, (a, e, d) => open(a || ME, { dir: d, fresh: e.fresh }));
  scr({ id: 'open-play', title: '打開一張：放歌中，收過兩次' }, (a, e) => { open(71, e); if (e.fresh) H.play(71, { at: 8, demo: true }); });
  scr({ id: 'open-more', title: '打開一張：往下捲，介紹看全部' }, (a, e) => { open(ME, e); if (e.fresh) { full = true; $('#op-tx', h.box).classList.remove('is-cut'); clampText(); h.body.scrollTop = $('.op-de', h.box).offsetTop - 66; } });
  scr({ id: 'open-shop', title: '打開一張：自己加的，店裡有在賣' }, (a, e) => open(99, e));
  scr({ id: 'open-apex', title: '打開一張：頂點卡' }, (a, e) => open(a || 93, e));
  // dip 卡池沒有的：名稱、年份、封面從 Apple Music 目錄帶進來，其他都沒有就照實空著
  const OUT = { id: 'out-cape7', artist: '群星', album: '海角七號 電影原聲帶', year: 2008, out: true, genres: [], stars: null, cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/eb/29/7d/eb297dfc-54d9-1b41-e390-30076dc01d10/4715202205912.jpg/500x500bb.jpg', coverS: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/eb/29/7d/eb297dfc-54d9-1b41-e390-30076dc01d10/4715202205912.jpg/300x300bb.jpg', apple: 'https://music.apple.com/tw/album/hai-jiao-qi-hao-dian-ying-yuan-sheng-dai/1854817468', spine: '#c9a867' };
  H.know(OUT);
  scr({ id: 'open-out', title: '打開一張：dip 沒有的唱片' }, (a, e) => { if (!H.has(OUT)) H.add(OUT, 'own'); OUT.fresh = false; open(OUT, e); });
  let gone = null;
  scr({ id: 'open-gone', title: '移出唱片櫃，可以復原' }, (a, e) => { if (!e.fresh) return; const y = H.get(94), i = H.items.indexOf(y); if (i < 0) return; if (!wide.matches) scrollTo(0, 560); H.remove(y); gone = { y, i }; });
  function back() { const i = H.items.indexOf(OUT); if (i >= 0) H.items.splice(i, 1); if (gone && !H.has(gone.y)) H.items.splice(gone.i, 0, gone.y); gone = null; }      // 切換列換畫面：櫃子還原
})(window.SHELF);

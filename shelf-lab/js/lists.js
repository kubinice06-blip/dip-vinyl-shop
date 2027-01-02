/* 整理：一次選好幾張、清單、備註、加一張這裡找不到的、匯入、匯出。
   清單的樣子是「盒裝」：封面是藝人的，側標是你的。正面四格封面、左邊套一條直排側標寫你取的名字，下緣一排書背，一張一條。
   給別的畫面用：H.run('put', 一張或好幾張) 放進清單　H.run('memo', 一張) 備註　H.run('add', 字或連結) 加一張這裡找不到的　H.run('import')　H.run('export', 清單名) */
(function (H) {
  'use strict';
  const { $, $$, esc, px, state: S, wide, calm, bare, items } = H;
  px.add('many', 'kkkkkkk....|k.....k....|k.....kkkkk|k..g..k...k|k.....k...k|k.....k...k|kkkkkkk...k|....k.....k|....k.....k|....kkkkkkk');
  px.add('grip', 'kkkkkkkkk|.........|.........|kkkkkkkkk|.........|.........|kkkkkkkkk'); px.add('file', 'kkkkkkk...|k.....kk..|k.....k.k.|k.....kkkk|k........k|k.kkkkkk.k|k........k|k.kkkkkk.k|k........k|kkkkkkkkkk');
  px.add('top', 'kkkkkkkkk|.........|....k....|...kkk...|..k.k.k..|....k....|....k....|....k....');
  const to = (h, n) => h + '/' + encodeURIComponent(n);
  const say = (n, t) => (n === 1 ? `《${esc(H.cut(t.album))}》` : `${n} 張`);

  // ── 清單裡的順序：自己排過的照排的，還沒排過或後來才放進去的在最前面 ──
  const ORD = {};
  function inside(name) { const o = new Map((ORD[name] || []).map((id, i) => [id, i])), at = x => (o.has(x.id) ? o.get(x.id) : -1); return items.filter(x => x.lists.has(name)).sort((a, b) => at(a) - at(b) || b.no - a.no); }
  const redraw = name => H.emit('change', S.list && (!name || S.list === name) ? undefined : { quiet: true });      // 唱片牆正在看這個清單才需要整面重畫

  // ── 盒裝：側標＋四格封面＋書背 ──
  const obi = (name, n, tag = 'span') => `<${tag} class="ls-obi"><b>${esc(name)}</b><i>${H.nth(n, '')}</i></${tag}>`;
  // 名字有長有短：一行放不下就排兩行，再放不下就換小字（英文先換小字，免得斷在字中間）。照畫面上真的量，不用猜
  const fit = root => $$('.ls-obi', root).forEach(e => { const b = $('b', e), en = /^[\x20-\u024f]*$/.test(b.textContent); for (const c of ['', en ? 'is-s' : 'is-2', en ? 'is-2' : 'is-2 is-s', en ? 'is-2 is-s' : 'is-3 is-s', 'is-3 is-s', 'is-4 is-s']) { e.className = 'ls-obi ' + c; if (b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1) break; } });
  addEventListener('load', () => fit(document));      // 直接開這一頁時樣式可能還沒到，到了再量一次
  const four = (a, w = 80, grid) => (a.length === 1 && !grid ? `<span class="ls-4 is-1">${H.cover(a[0], w * 2)}</span>` : `<span class="ls-4">${[0, 1, 2, 3].map(i => (a[i] ? H.cover(a[i], w) : '<i class="ls-0"></i>')).join('')}</span>`);
  const inner = (name, a) => `${obi(name, a.length)}${four(a)}<span class="ls-edge">${H.spines(a, { max: 24, pitch: a.length > 18 ? 4 : 6 })}</span>`, box = (name, a) => `<span class="ls-box">${inner(name, a)}</span>`;
  const line = (ico, t, attr, sub = '') => `<button type="button" class="ls-ln" ${attr}>${px(ico)}<span>${t}${sub ? `<small>${sub}</small>` : ''}</span>${px('right')}</button>`;

  // ── 清單面板：上面是你的清單，下面是整理的工具 ──
  let pan = null;
  const panelHtml = () => `<button type="button" class="ls-all" data-ls="all" ${S.list ? '' : 'aria-current="true"'}><b>整個唱片櫃</b><span class="sp-w">${H.spines(H.items, { max: 64, pitch: 4 })}</span><small>${H.items.length} 張</small></button>
<div class="ls-grid">${H.lists.map(n => { const a = inside(n); return `<button type="button" class="ls-go" data-ls="open" data-n="${esc(n)}" ${S.list === n ? 'aria-current="true"' : ''} aria-label="清單「${esc(n)}」，${a.length} 張">${box(n, a)}</button>`; }).join('')}<button type="button" class="ls-go ls-new" data-ls="new">${px('plus')}<span>新清單</span></button></div>
<div class="ls-do">${H.secLabel('整理')}${line('many', '一次選好幾張', 'data-ls="multi"')}${line('plus', '加一張這裡找不到的', 'data-ls="add"')}${line('import', '從別的地方匯入', 'data-ls="import"')}${line('export', '匯出成 CSV', 'data-ls="export"')}</div>`;
  const panel = () => { pan = H.sheet({ title: '清單', cls: 'ls-pan', at: wide.matches ? $('.v-shelf .tb-f [data-act="lists"]') : null, html: panelHtml() }); fit(pan.box); };
  H.on('change', () => { if (pan && pan.open) { pan.set({ html: panelHtml() }); fit(pan.box); } }); addEventListener('resize', () => { if (pan && pan.open) fit(pan.box); });
  const DO = {
    all() { if (S.list) { S.list = ''; H.emit('change'); } H.go('shelf'); }, open: b => H.go(to('pile', b.dataset.n)), new: () => H.go('list-new'), multi: () => H.run('multi'), add: () => H.go('add'), import: () => H.go('import'), export: () => H.go('export'),
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-ls]'); if (b && DO[b.dataset.ls]) DO[b.dataset.ls](b); });
  H.action('lists', () => H.go('lists'));
  H.screen({ id: 'lists', title: '清單', over: 'shelf', enter: panel });

  // ── 取名字：一邊打，側標一邊寫上去 ──
  const IDEA = ['睡前', '做菜', '下雨天', '朋友來家裡', '開工', '散步'];
  function naming(o) {      // o：{ old 改名才有, a 先放進去的唱片, fn(名字) }
    const a = o.a || (o.old ? inside(o.old) : []);
    const h = H.sheet({
      title: o.old ? '改名字' : a.length ? `新清單，先放這 ${a.length} 張` : '新清單', cls: 'ls-nm', focus: 'input',
      html: `<div class="ls-nb">${box(o.old || '', a)}<div><label class="ls-lb" for="ls-nm">清單名稱</label>${H.input({ id: 'ls-nm', ph: '取個名字', value: o.old || '', attr: 'maxlength="24" enterkeyhint="done"' })}<p class="ls-ct" aria-live="polite"></p></div></div>${o.old ? '' : `<div class="ls-id"><p>沒想法的話</p><div class="chs">${IDEA.filter(n => !H.lists.includes(n)).slice(0, 5).map(n => `<button type="button" class="ch" data-idea="${n}">${n}</button>`).join('')}</div></div>`}`,
      foot: H.btn('先不要', 'data-close') + H.btn(o.old ? '改好了' : '建好了', 'data-ok', 'btn-k'),
    });
    const i = $('input', h.box), c = $('.ls-ct', h.box), ok = $('[data-ok]', h.box);
    const look = () => { const n = i.value.trim(), dup = n !== o.old && H.lists.includes(n); $('.ls-obi b', h.box).textContent = n; fit(h.box); c.textContent = dup ? `已經有「${n}」了` : `${H.nameLen(n)}／12 個字`; c.classList.toggle('is-no', dup); ok.disabled = !n || dup || n === o.old; };
    const done = () => { look(); if (ok.disabled) return i.focus(); const n = i.value.trim(); if (!h.mine) return o.fn(n); h.after = () => o.fn(n); h.close(); };
    H.nameBox(i); ['input', 'compositionend'].forEach(k => i.addEventListener(k, look)); i.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); done(); } }); ok.onclick = done; look(); if (o.old) i.select();
    h.box.addEventListener('click', e => { const b = e.target.closest('[data-idea]'); if (b) { i.value = b.dataset.idea; look(); i.focus(); } });
    return h;
  }
  // 面板真的收掉以後才做下一步：上一頁還沒退完就換畫面，網址會亂
  const then = (h, fn) => { const t = setInterval(() => { if (h.open) return; clearInterval(t); if (h.after) { const f = h.after; h.after = null; f(); } else if (fn) fn(); }, 30); return h; };
  function make(a) { return then(naming({ a, fn: n => { H.addList(n); (a || []).forEach(x => x.lists.add(n)); redraw(n); H.go(to('pile', n), { replace: true }); if (!a || !a.length) H.toast(`「${esc(n)}」建好了。`); } })); }
  H.screen({ id: 'list-new', title: '建新清單', over: 'shelf', enter: (b, a, e) => { const h = make(); if (e.fresh) { const i = $('input', h.box); i.value = '朋友來家裡'; i.dispatchEvent(new Event('input')); } } });

  function rename(was, now) { H.lists[H.lists.indexOf(was)] = now; items.forEach(x => { if (x.lists.delete(was)) x.lists.add(now); }); if (ORD[was]) { ORD[now] = ORD[was]; delete ORD[was]; } if (S.list === was) S.list = now; H.emit('change'); }
  function drop(name) {      // 刪掉清單，唱片都還在；八秒內可以反悔
    const i = H.lists.indexOf(name), a = inside(name), o = ORD[name]; if (i < 0) return; H.lists.splice(i, 1); a.forEach(x => x.lists.delete(name)); delete ORD[name]; if (S.list === name) S.list = ''; H.emit('change');
    H.toast(`清單「${esc(name)}」刪掉了${a.length ? `，${a.length} 張唱片都還在` : ''}。`, { act: '復原', ms: 8000, fn: () => { H.lists.splice(i, 0, name); a.forEach(x => x.lists.add(name)); if (o) ORD[name] = o; H.emit('change'); } });
  }

  // ── 放進清單：點一個就放進去 ──
  function into(a, name) { const add = a.filter(x => !x.lists.has(name)); add.forEach(x => x.lists.add(name)); redraw(name); const had = a.length - add.length; return !add.length ? `${a.length === 1 ? '這張' : `這 ${a.length} 張`}本來就在「${esc(name)}」裡。` : `${say(add.length, add[0])}放進「${esc(name)}」了${had ? `，${had} 張本來就在` : ''}。`; }
  const see = (name, msg) => { const at = H.here().base; H.toast(msg, at && /^pile/.test(at.id) && now === name ? {} : { act: '去看', fn: () => H.go(to('pile', name)) }); };
  function put(a, done) {      // done：放好以後（多選的話離開多選）
    a = [].concat(a).map(H.get).filter(Boolean); if (!a.length) return;
    const h = H.sheet({
      title: a.length === 1 ? `把《${esc(H.cut(a[0].album, 18))}》放進` : `把這 ${a.length} 張放進`, label: '放進清單', cls: 'ls-put', html: `<div class="ls-rows">${H.lists.map(n => { const l = inside(n), k = a.filter(x => x.lists.has(n)).length; return `<button type="button" data-to="${esc(n)}"><span class="ls-mi">${four(l.slice(0, l.length > 1 ? 4 : 1), 22)}</span><span class="ls-tx"><b>${esc(n)}</b><small>${k === a.length ? (a.length === 1 ? '已經在裡面' : '都在裡面了') : `${l.length} 張${k ? `，${k} 張已經在裡面` : ''}`}</small></span>${k === a.length ? px('ok') : px('plus')}</button>`; }).join('')}<button type="button" class="ls-nw" data-to=""><span class="ls-mi">${px('plus')}</span><span class="ls-tx"><b>新清單</b><small>取個名字，直接放進去</small></span></button></div>`,
    });
    h.box.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (!b) return; const n = b.dataset.to; h.after = () => { if (!n) return make2(a, done); const msg = into(a, n); if (done) done(); see(n, msg); }; h.close(); });
    return then(h, done && done.off);
  }
  const make2 = (a, done) => then(naming({ a, fn: n => { H.addList(n); const msg = into(a, n); if (done) done(); see(n, msg); } }), done && done.off);
  H.action('put', a => { put(a); });

  // ── 一次選好幾張：唱片牆變成勾選，底下一排寫選了幾張、要做什麼 ──
  /* 那一排跟著畫面走：放在唱片牆（或換順序那一列）前後，鍵盤才走得到；位置還是貼著螢幕底。桌機跟右欄同寬、夠寬就排成一列 */
  const bar = Object.assign(document.createElement('section'), { className: 'ls-bar', hidden: true }); bar.setAttribute('aria-label', '選好的唱片'); const roomy = matchMedia('(min-width: 1180px)');
  let goal = '', stash = null;
  const sit = () => {
    const r = wide.matches && !bar.hidden && bar.parentNode.getBoundingClientRect(); bar.style.left = r ? Math.round(r.left) + 2 + 'px' : ''; bar.style.width = r ? Math.round(r.width) - 4 + 'px' : '';
    H.dock('lists', bar.hidden ? 0 : bar.offsetHeight + (wide.matches ? 32 : 2 - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tab-h') || 0)));
  };
  function multiBar() {
    const a = H.multi.items(), n = a.length, all = H.list(), full = n && all.every(x => H.multi.has(x)), one = roomy.matches, x = `<button type="button" class="ls-x" data-mb="off" aria-label="不選了">${px('x')}</button>`; bar.hidden = false; const box = $('.v-shelf .recs'); if (bar.nextElementSibling !== box) box.before(bar);
    H.keep(() => { bar.innerHTML = `<div class="ls-b1"><p aria-live="polite">${n ? `選了 <b>${n}</b> 張` : goal ? '點封面來挑' : '點封面來選'}</p><span class="sp-w">${H.spines(a, { max: 30, pitch: n > 16 ? 4 : 6 })}</span><button type="button" class="lnk" data-mb="all"><span>${full ? '都不選' : `全選 ${all.length} 張`}</span></button>${one ? '' : x}</div>
<div class="ls-b2">${goal ? H.btn(`放進「${esc(goal)}」`, `data-mb="goal" ${n ? '' : 'disabled'}`, 'btn-k') : H.btn('移出唱片櫃', `data-mb="out" ${n ? '' : 'disabled'}`) + H.btn('放進清單', `data-mb="put" ${n ? '' : 'disabled'}`, 'btn-k')}</div>${one ? x : ''}`; });
    sit();
  }
  const leave = () => { stash = null; if (H.here().screen.id === 'multi') { if (goal) H.back(); else H.home(true); } else if (H.multi.on) { H.multi.end(); bar.hidden = true; sit(); } };
  function out(a, key) {      // 整批移出：位置、號碼、清單、備註都留著，八秒內可以反悔。用鍵盤按的，焦點直接給「復原」
    const at = a.map(x => [items.indexOf(x), x]).sort((p, q) => p[0] - q[0]); if (a.includes(H.P.x)) H.stop(); at.slice().reverse().forEach(([i]) => items.splice(i, 1)); leave(); H.emit('change');
    H.toast(a.length === 1 ? `已拿掉${say(1, a[0])}` : `已拿掉 ${a.length} 張`, { act: '復原', ms: 8000, fn: () => { at.forEach(([i, x]) => items.splice(i, 0, x)); H.emit('change'); } }); if (key) $('.tst button').focus({ preventScroll: true });
  }
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-mb]'); if (!b) return; const a = H.multi.items();
    ({
      all() { const l = H.list(); if (l.every(x => H.multi.has(x))) H.multi.none(); else H.multi.all(l); }, off: leave, out: () => out(a, !e.detail),
      put: () => { const done = () => leave(); put(a, done); }, goal() { const g = goal, msg = into(a, g); leave(); setTimeout(() => see(g, msg), 60); },
    })[b.dataset.mb]();
  });
  H.on('multi', () => { if (H.multi.on && !bar.hidden) multiBar(); }); H.on('change', () => { if (H.multi.on && !bar.hidden) multiBar(); }); addEventListener('resize', () => { if (!bar.hidden) sit(); }); roomy.addEventListener('change', () => { if (H.multi.on && !bar.hidden) multiBar(); });
  document.addEventListener('click', e => { if (!H.multi.on || e.target.closest('button,a')) return; const a = e.target.closest('.v-shelf :is(.lp,.lr)[data-id]'); if (a) H.multi.toggle(a.dataset.id); });      // 整張卡都點得到，不是只有封面
  document.addEventListener('contextmenu', e => { if (e.pointerType === 'touch' && e.target.closest('.v-shelf :is(.lp,.lr)')) e.preventDefault(); });      // 長按是選唱片，不要跳出「儲存圖片」
  addEventListener('keydown', e => { if (e.key === 'Escape' && !H.layers.length && !bar.hidden && !e.isComposing) { e.preventDefault(); if (H.multi.on) leave(); else H.back(); } });
  H.action('multi', x => { if (H.multi.on) return false; stash = x ? [x.id] : []; goal = ''; H.go('multi'); });
  const SOME = [98, 93, 97];
  H.screen({
    id: 'multi', title: '一次選好幾張', over: 'shelf',
    enter(el, arg, o) { goal = arg && H.lists.includes(arg) ? arg : ''; if (o.fresh) stash = goal ? [] : SOME.map(n => H.get(n).id); H.multi.start(); H.multi.all((stash || []).map(H.get).filter(x => x && H.has(x))); multiBar(); if (!o.fresh && !(stash && stash[0] && H.refocus(null, `.v-shelf .recs [data-play="${stash[0]}"]`))) H.land(); },      // 焦點放到剛剛那張，沒有就放看得到的第一張
    leave() { stash = H.multi.items().map(x => x.id); H.multi.end(); bar.hidden = true; bar.innerHTML = ''; sit(); },      // 中途開篩選再回來，選好的還在
  });
  H.screen({ id: 'put', title: '放進清單', over: 'shelf', enter() { H.multi.start(); H.multi.all(SOME.map(H.get)); multiBar(); put(SOME); }, leave() { H.multi.end(); bar.hidden = true; sit(); } });

  // ── 看一個清單 ──
  let pEl, now = '', fill = false, busy = false;      // fill：剛建好還空著，最近收的就排在旁邊，點一下放進去；按「放好了」或離開才收掉
  const span = a => { const y = a.map(x => x.year).filter(Boolean), p = Math.min(...y), q = Math.max(...y); return !y.length ? `${a.length} 張` : p === q ? `${p} 年發行` : `${p} 到 ${q} 年發行`; };
  function side() {      // 左邊：清單的牌子、其他清單
    const a = inside(now), n = a.length, others = H.lists.filter(l => l !== now);
    return `<header class="ls-hd">${obi(now, n, 'h1')}${wide.matches ? four(a, 120, fill) : ''}<div class="ls-in"><p>${n ? span(a) : '還沒放唱片'}</p><span class="sp-w">${H.spines(a, { max: 60, pitch: n > (wide.matches ? 44 : 30) ? 4 : 6 })}</span><div class="ls-bt">${H.btn('換順序', `data-pl="order" ${n > 1 ? '' : 'disabled'}`)}${H.btn('改名', 'data-pl="name"')}<button type="button" class="btn ls-mr" data-pl="more" aria-haspopup="dialog" aria-label="這個清單還能做的事">${px('more')}</button></div></div></header>
${others.length ? `<nav class="ls-ot" aria-label="其他清單">${H.secLabel('其他清單')}${others.map(l => { const b = inside(l); return `<button type="button" data-pl="go" data-n="${esc(l)}"><b>${esc(l)}</b><span class="sp-w">${H.spines(b, { max: 24 })}</span><small>${b.length}</small></button>`; }).join('')}</nav>` : ''}`;
  }
  const trayHead = n => `<p class="read" role="status">${n ? `放了 ${n} 張。再點一次就拿掉。` : '還是空的。點下面的封面，就放進來。'}</p><div>${n ? H.btn('放好了', 'data-pl="done"', 'btn-k') : ''}${H.btn('去唱片櫃挑', 'data-pl="more-in"', n ? '' : 'btn-k')}</div>`;
  const tray = (n, w) => `<div class="ls-tr"><div class="ls-th">${trayHead(n)}</div>${H.secLabel('最近收的')}<div class="grid">${H.items.slice(0, wide.matches ? 10 : innerWidth > 560 ? 8 : 4).map(x => { const y = x.lists.has(now); return `<button type="button" class="lp${y ? ' is-sel' : ''}" data-pl="drop" data-k="${x.id}" aria-pressed="${y}"><span class="lp-cv">${H.cover(x, w, { eager: true })}<i class="lp-ck">${px('ok')}</i></span><span class="lp-by"><span>${esc(x.artist)}</span><small>${x.year || ''}</small></span><span class="lp-al">${esc(x.album)}</span></button>`; }).join('')}</div></div>`;
  function pile() {
    const a = inside(now), n = a.length, w = wide.matches ? 162 : 175; if (!n) fill = true;
    pEl.innerHTML = `<div class="ls-pl"><div class="ls-tp"><button type="button" class="ls-bk" data-pl="back">${px('back')}<span>返回</span></button>${!fill && a.some(x => x.preview) ? `<button type="button" class="mh-b" data-pl="run">${px('deck')}<span>從第一張放</span></button>` : ''}</div>
<aside class="ls-sd">${side()}</aside>
<div class="ls-mn">${fill ? tray(n, w) : `<div class="grid" data-queue>${a.map((x, i) => H.card(x, { w, eager: i < 8 })).join('')}<button type="button" class="lp-next" data-pl="more-in">${px('plus')}<span>再放幾張進來。</span><span class="go"><span>去唱片櫃挑</span></span></button></div>`}</div></div>`;
    fit(pEl); H.emit('painted', pEl);
  }
  function toggleIn(b) {      // 點一張：打勾，牌子上的四格封面、書背跟著長。整頁不重畫，封面才不會閃
    const x = H.get(b.dataset.k), y = !x.lists.has(now); if (y) x.lists.add(now); else x.lists.delete(now); busy = true; redraw(now); busy = false; b.classList.toggle('is-sel', y); b.setAttribute('aria-pressed', y);
    $('.ls-sd', pEl).innerHTML = side(); $('.ls-th', pEl).innerHTML = trayHead(inside(now).length); fit(pEl); H.emit('painted', pEl);
  }
  const PL = {
    back: () => H.back(), drop: toggleIn, done() { fill = false; pile(); scrollTo(0, 0); H.land(); }, run() { const a = inside(now).filter(x => x.preview); H.P.loop = true; H.play(a[0], { queue: a, from: $(`[data-id="${a[0].id}"] .cv`, pEl), again: true }); }, order: () => H.go(to('order', now)), name: () => then(naming({ old: now, fn: n => { rename(now, n); H.go(to('pile', n), { replace: true }); H.toast(`改成「${esc(n)}」了。`); } })),
    more: () => H.go('pile-more'), go(b) { H.go(to('pile', b.dataset.n), { replace: true }); scrollTo(0, 0); }, 'more-in': () => { stash = []; H.go(to('multi', now)); },
  };
  const inPile = el => el.addEventListener('click', e => { const b = e.target.closest('[data-pl]'); if (b && !b.disabled) PL[b.dataset.pl](b); });
  H.screen({
    id: 'pile', title: '看一個清單', tab: '',
    enter(el, arg) { if (!pEl) { pEl = el; inPile(el); } now = arg !== undefined ? arg : now; if (!H.lists.includes(now)) { if (arg && now) { now = ''; return setTimeout(() => H.go('lists', { replace: true })); } now = H.lists[0]; } fill = false; pile(); },
  });
  const live = () => { const h = H.here(); if (pEl && !pEl.hidden && h.base.id === 'pile' && !busy && H.lists.includes(now)) H.keep(pile); }; H.on('change', live); wide.addEventListener('change', live);
  H.screen({
    id: 'pile-more', title: '這個清單還能做的事', over: 'pile',
    enter() {
      const n = inside(now).length, h = H.sheet({ title: `清單「${esc(now)}」`, cls: 'ls-more', at: wide.matches ? $('.ls-mr', pEl) : null, html: `<div class="ls-do">${n ? line('search', '在唱片櫃裡只看這些', 'data-mo="only"', '可以再照曲風、年代篩') : ''}${n ? line('export', '匯出這個清單', 'data-mo="csv"') : ''}${line('trash', '刪掉清單', 'data-mo="del"', n ? '唱片都還在唱片櫃裡' : '')}</div>` });
      h.box.addEventListener('click', e => { const b = e.target.closest('[data-mo]'); if (!b) return; const k = b.dataset.mo, name = now; if (k === 'only') { S.list = name; H.emit('change'); return H.go('shelf'); } if (k === 'csv') return H.go(to('export', name)); h.after = () => { H.back(); setTimeout(() => drop(name), 80); }; then(h); h.close(); });
    },
  });
  H.screen({ id: 'pile-empty', title: '剛建好的清單：還是空的', over: 'pile', enter(el, a, o) { if (!o.fresh) return; now = '下雨天'; H.addList(now); items.forEach(x => x.lists.delete(now)); pile(); } });
  H.on('lab', () => { const i = H.lists.indexOf('下雨天'); if (i >= 0 && !items.some(x => x.lists.has('下雨天'))) H.lists.splice(i, 1); now = ''; });

  // ── 換順序：點一張，下面那排按上下（手指不用追著它跑）；或按住右邊的把手拖 ──
  /* 手機的按鈕貼在螢幕底。桌機左邊就是看清單那一頁的同一張牌子，按鈕收在牌子裡，跟著捲 */
  let oEl, oName = '', pick = null, drag = null;
  const row = (x, i) => `<li class="ls-or${x.id === pick ? ' is-on' : ''}" data-id="${x.id}"><button type="button" class="ls-ot2" data-pk="${x.id}" aria-pressed="${x.id === pick}"><i>${i + 1}</i>${H.cover(x, 60)}<span><b>${esc(x.album)}</b><small>${esc(x.artist)}</small></span></button><span class="ls-gr" aria-hidden="true">${px('grip')}</span></li>`;
  const keepOrd = a => { ORD[oName] = a.map(x => x.id); }, desk = () => wide.matches;
  function orderBar() {
    const a = inside(oName), i = a.findIndex(x => x.id === pick), x = a[i], w = desk(), host = w ? $('.ls-oc', oEl) : bar; bar.hidden = w; if (!w && bar.parentNode !== oEl) oEl.append(bar);
    const up = i > 0 ? '' : 'disabled', dn = x && i < a.length - 1 ? '' : 'disabled', ok = H.btn('排好了', 'data-ob="ok"', 'btn-k');
    H.keep(() => { host.innerHTML = w ? `<p class="ls-oc1" aria-live="polite">${x ? `<b>第 ${i + 1} 張</b><span>${esc(x.album)}</span>` : '<span>點右邊一張，再按上下。</span><small>按住右邊三條線也能拖。</small>'}</p>
<div class="ls-b2 is-d">${H.btn(px('up2') + '上移', `data-ob="up" ${up}`)}${H.btn(px('down2') + '下移', `data-ob="down" ${dn}`)}${H.btn('最前面', `data-ob="top" ${up}`)}${H.btn('拿出清單', `data-ob="out" ${x ? '' : 'disabled'}`)}${ok}</div>`
      : `<div class="ls-b1"><p class="is-t" aria-live="polite">${x ? `<b>第 ${i + 1} 張</b>${esc(x.album)}` : '點一張，再按上下。按住右邊三條線也能拖。'}</p>${x ? '<button type="button" class="lnk" data-ob="out"><span>拿出清單</span></button>' : ''}</div>
<div class="ls-b2 is-4">${H.btn(px('up2'), `data-ob="up" aria-label="往上一格" ${up}`)}${H.btn(px('down2'), `data-ob="down" aria-label="往下一格" ${dn}`)}${H.btn('最前面', `data-ob="top" ${up}`)}${ok}</div>`; });
    sit();
  }
  function order() {
    const a = inside(oName), w = desk(), box = $('.ls-ow', oEl);
    box.innerHTML = `<div class="ls-pl is-or"><div class="ls-tp"><button type="button" class="ls-bk" data-ob="ok">${px('back')}<span>返回</span></button></div>${w ? `<aside class="ls-sd"><header class="ls-hd">${obi(oName, a.length, 'h1')}${four(a, 120)}<div class="ls-in ls-oc"></div></header></aside>` : ''}<div class="ls-mn">${H.secLabel(w ? '照這個順序放' : `「${esc(oName)}」的順序`, a, { max: w ? 60 : 40 })}<ol class="ls-ol">${a.map(row).join('')}</ol></div></div>`; if (w) fit(box);
  }
  function reorder(a) {      // 只搬那幾列、改號碼，封面不重載
    const f = document.activeElement, ol = $('.ls-ol', oEl), m = new Map($$('.ls-or', ol).map(e => [e.dataset.id, e])); a.forEach((x, i) => { const e = m.get(x.id); if (ol.children[i] !== e) ol.insertBefore(e, ol.children[i] || null); $('i', e).textContent = i + 1; });
    if (f && f !== document.activeElement && f.isConnected) f.focus({ preventScroll: true }); const sp = $('.ls-mn .sec .sp-w', oEl); if (sp) sp.innerHTML = H.spines(a, { max: desk() ? 60 : 40 }); const q = $('.ls-hd .ls-4', oEl); if (q) q.outerHTML = four(a, 120);
  }
  function move(d) {      // 換一格：兩列互換位置，走四步
    const a = inside(oName), i = a.findIndex(x => x.id === pick), j = d === 'top' ? 0 : i + d; if (i < 0 || j < 0 || j >= a.length) return;
    const at = () => new Map($$('.ls-or', oEl).map(e => [e.dataset.id, e.getBoundingClientRect().top])), old = at(), far = d === 'top', ctl = desk() ? $('.ls-oc', oEl) : bar, had = ctl.contains(document.activeElement); a.splice(j, 0, a.splice(i, 1)[0]); keepOrd(a); reorder(a); orderBar();
    if (had && !ctl.contains(document.activeElement)) $('.ls-b2 [data-ob]:not(:disabled)', ctl).focus({ preventScroll: true });      // 走到頭，那顆鈕按不下去了，焦點交給下一顆
    if (!calm.matches && !far) { const neu = at(); $$('.ls-or', oEl).forEach(e => { const y = old.get(e.dataset.id) - neu.get(e.dataset.id); if (y) e.animate([{ transform: `translateY(${y}px)` }, { transform: 'none' }], { duration: 120, easing: 'steps(4,end)' }); }); }
    const r = $(`.ls-or[data-id="${pick}"]`, oEl).getBoundingClientRect(), lo = (desk() ? innerHeight : bar.getBoundingClientRect().top) - 24, hi = $('.site-top').getBoundingClientRect().bottom + 20; if (far) scrollTo(0, 0); else if (r.bottom > lo) scrollBy(0, r.bottom - lo); else if (r.top < hi) scrollBy(0, r.top - hi);
  }
  const OB = { up: () => move(-1), down: () => move(1), top: () => move('top'), ok: () => H.back(), out() { const x = H.get(pick), a = inside(oName), i = a.indexOf(x); x.lists.delete(oName); keepOrd(a.filter(y => y !== x)); const n = oName, all = () => H.keep(() => { order(); orderBar(); }), y = a[i + 1] || a[i - 1]; pick = y ? y.id : null; all(); if (!y) H.back();      // 接著選下一張，焦點留在同一顆鈕，可以一路拿
    H.toast(`《${esc(H.cut(x.album))}》拿出「${esc(n)}」了，還在唱片櫃裡。`, { act: '復原', ms: 8000, fn: () => { x.lists.add(n); ORD[n].splice(i, 0, x.id); if (!oEl.hidden) { pick = x.id; all(); } } }); } };
  document.addEventListener('click', e => { const b = e.target.closest('[data-ob]'); if (b && !b.disabled) return OB[b.dataset.ob](); const p = e.target.closest('[data-pk]'); if (p && oEl && !oEl.hidden) { pick = pick === p.dataset.pk ? null : p.dataset.pk; $$('.ls-or', oEl).forEach(r => { const y = r.dataset.id === pick; r.classList.toggle('is-on', y); $('[data-pk]', r).setAttribute('aria-pressed', y); }); orderBar(); } });
  function arrows(e) {      // 鍵盤：選好的那一列按上下鍵就換位置，沒選的只是移動焦點
    const b = e.target.closest('[data-pk]'), d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!b || !d || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault();
    if (b.dataset.pk === pick) { move(d); return $(`[data-pk="${pick}"]`, oEl).focus({ preventScroll: true }); } const all = $$('[data-pk]', oEl), t = all[all.indexOf(b) + d]; if (t) t.focus();
  }
  function grab(e) {
    const g = e.target.closest('.ls-gr'); if (!g || e.button) return; e.preventDefault(); const li = g.parentNode, all = $$('.ls-or', oEl), i = all.indexOf(li), h = li.offsetHeight; pick = li.dataset.id; all.forEach(r => r.classList.toggle('is-on', r === li)); li.classList.add('is-up'); g.setPointerCapture(e.pointerId); orderBar();
    drag = { g, li, all, i, j: i, h, y: e.clientY + scrollY, cy: e.clientY, t: setInterval(() => { const z = drag.cy < 130 ? -8 : drag.cy > innerHeight - bar.offsetHeight - 50 ? 8 : 0; if (z) { scrollBy(0, z); slide(); } }, 16) };
  }
  function slide() { const d = drag, y = Math.max(-d.i * d.h, Math.min((d.all.length - 1 - d.i) * d.h, d.cy + scrollY - d.y)); d.li.style.transform = `translateY(${Math.round(y / 2) * 2}px)`; d.j = Math.max(0, Math.min(d.all.length - 1, d.i + Math.round(y / d.h))); d.all.forEach((r, k) => { if (r !== d.li) r.style.transform = k > d.i && k <= d.j ? `translateY(${-d.h}px)` : k < d.i && k >= d.j ? `translateY(${d.h}px)` : ''; }); }
  function letGo() { const d = drag; if (!d) return; drag = null; clearInterval(d.t); const a = inside(oName); a.splice(d.j, 0, a.splice(d.i, 1)[0]); keepOrd(a); d.all.forEach(e => { e.style.transform = ''; }); d.li.classList.remove('is-up'); reorder(a); orderBar(); }
  wide.addEventListener('change', () => { if (oEl && !oEl.hidden) { order(); orderBar(); } });
  H.screen({
    id: 'order', title: '換順序', tab: '',
    enter(el, arg) {
      if (!oEl) { oEl = el; el.innerHTML = '<div class="ls-ow"></div>'; el.addEventListener('keydown', arrows); el.addEventListener('pointerdown', grab); el.addEventListener('pointermove', e => { if (drag) { drag.cy = e.clientY; slide(); } }); ['pointerup', 'pointercancel'].forEach(k => el.addEventListener(k, letGo)); }
      H.stop(); oName = arg && H.lists.includes(arg) ? arg : H.lists[0]; const a = inside(oName); pick = arg ? null : a[2] && a[2].id; order(); orderBar();
    }, leave() { bar.hidden = true; bar.innerHTML = ''; sit(); },
  });

  // ── 備註 ──
  function memo(x) {
    const h = H.sheet({ title: '備註', cls: 'ls-me', focus: 'textarea', html: `<div class="ls-pad"><div class="ls-wh">${H.cover(x, 60)}<p><b>${esc(x.album)}</b><small>${esc(x.artist)}</small></p></div>${H.input({ id: 'ls-me', area: true, ph: '哪裡買的、什麼時候聽、為什麼喜歡。', value: x.memo, attr: 'maxlength="300" aria-label="備註"' })}<p class="ls-ct"><span>只有你看得到，唱片櫃裡搜尋找得到。</span><b></b></p></div>`, foot: H.btn('清空', 'data-wipe') + H.btn('存起來', 'data-ok', 'btn-k') });
    const t = $('textarea', h.box), ok = $('[data-ok]', h.box), look = () => { $('.ls-ct b', h.box).textContent = `${t.value.length}／300`; $('[data-wipe]', h.box).disabled = !t.value; ok.disabled = t.value.trim() === x.memo; };
    t.addEventListener('input', look); $('[data-wipe]', h.box).onclick = () => { t.value = ''; look(); t.focus(); }; t.setSelectionRange(t.value.length, t.value.length); look();
    ok.onclick = () => { const was = x.memo; x.memo = t.value.trim(); h.after = () => { H.emit('change'); H.toast(x.memo ? '備註存好了。' : '備註清掉了。', { act: '復原', fn: () => { x.memo = was; H.emit('change'); } }); }; h.close(); }; return then(h);
  }
  H.action('memo', x => { memo(H.get(x)); });
  H.screen({ id: 'memo', title: '備註', over: 'shelf', enter(b, a, o) { const h = memo(H.get(a || 94)); if (o.fresh && !a) { const t = $('textarea', h.box); t.value += '想找一張黑膠。'; t.dispatchEvent(new Event('input')); } } });

  H.LISTS = { inside, box, fit };      // 別的畫面也要畫清單封面的話：box(名字, inside(名字)) 放進去以後呼叫一次 fit(那一塊)

  // ════ 加進來：這裡找不到的一張、從別的地方匯入 ════
  const AP = 'https://itunes.apple.com/', P1 = 'https://is1-ssl.mzstatic.com/image/thumb/', P2 = 'https://audio-ssl.itunes.apple.com/itunes-assets/', full = (u, p) => (!u ? '' : /^https?:/.test(u) ? u : p + u);
  const demo = () => (window.LAB_IMPORT ? Promise.resolve(window.LAB_IMPORT) : new Promise(ok => { const s = document.createElement('script'); s.src = 'js/lists-demo.js?v=1'; s.onload = s.onerror = () => ok(window.LAB_IMPORT || { found: [], lines: [], outs: { link: [], name: [] } }); document.head.append(s); }));
  const KIND = [[/爵士|jazz/i, 'jazz'], [/古典|classical/i, 'classical'], [/電子|electronic|dance|舞曲/i, 'electronic'], [/嘻哈|饒舌|hip/i, 'hiphop'], [/藍調|blues/i, 'blues'], [/靈魂|soul|r&b|節奏/i, 'soul'], [/民謠|folk|singer|創作/i, 'folk'], [/世界|world|拉丁|latin|雷鬼|reggae/i, 'world'], [/搖滾|rock|另類|alternative|金屬|metal|punk/i, 'rock'], [/流行|pop/i, 'pop']];
  const genreOf = s => { const k = KIND.find(([r]) => r.test(s || '')); return k ? [k[1]] : []; };
  // 短的那種寫法變成櫃子裡的一張。卡池裡有的帶曲風、星等、等級；沒有的標 out，這些都空著
  const dress = d => { const c = full(d.c, P1), o = { id: d.i ? 'ap' + d.i : 'im' + H.norm(d.a + d.b), artist: d.a, album: d.b, year: d.y || null, genres: d.g || genreOf(d.gn), cover: c && c + '500x500bb.jpg', coverS: c && c + '300x300bb.jpg', preview: full(d.p, P2), apple: d.ap || '', spotify: d.sp ? full(d.sp, 'https://open.spotify.com/album/') : '', bandcamp: d.bc || '', spine: d.h || '#8a7a55', desc: '', note: '' }; return d.s ? { ...o, stars: d.s, tier: d.t } : { ...o, stars: null, tier: '', out: true }; };
  H.sample = () => demo().then(d => d.found.map(dress));      // 匯入示範那 78 張，別的畫面也借得到（猜你喜歡接過去的結果）
  const same = (a, b) => items.find(x => x.key === H.norm(a + b));

  // 整個卡池：要比對才載。用「藝人＋專輯」和「只有專輯」兩種查法
  let pool = null;
  const RANK = s => s[8] || (t => (t >= 9 ? 'legendary' : t >= 8 ? 'epic' : t >= 7 ? 'uncommon' : t >= 6 ? 'rare' : 'common'))(s[2] + s[4] + (s[3] >= 5 ? 1 : 0)), lean = s => H.norm(String(s).replace(/[（([【].*?[）)\]】]/g, ''));
  const loadPool = () => (pool = pool || fetch('/seed_cards.json').then(r => r.json()).then(a => { const both = new Map(), alb = new Map(), put = (m, k, i) => { if (!k) return; const l = m.get(k); l ? l.includes(i) || l.push(i) : m.set(k, [i]); }; a.forEach((s, i) => { const x = H.norm(s[0]), y = H.norm(s[1]), z = lean(s[1]); put(both, x + y, i); put(alb, y, i); if (z !== y) { put(both, x + z, i); put(alb, z, i); } }); return { a, both, alb }; }).catch(() => { pool = null; return { a: [], both: new Map(), alb: new Map() }; }));
  const short = s => ({ a: s[0], b: s[1], y: s[6], g: s[5] || [], s: [s[2], s[3], s[4]], t: RANK(s) });
  // 一行字找到誰：對得上回一張，好幾張都像回好幾張，沒有就回空的
  function match(p, l) {
    const [a, b] = [l.a, l.b].map(H.norm), ok = i => i && i.map(k => p.a[k]); let r = ok(p.both.get(a + b) || p.both.get(b + a) || p.both.get(a + lean(l.b)) || p.both.get(b + lean(l.a))); if (r) return r;
    const near = (x, y) => { const c = p.alb.get(y) || p.alb.get(lean(y)); return c && x ? c.map(k => p.a[k]).filter(s => { const n = H.norm(s[0]); return n.includes(x) || x.includes(n); }) : []; };
    r = near(a, b); if (!r.length) r = near(b, a); if (r.length) return r; r = ok(p.alb.get(b || a)); return r && r.length <= 8 && (!a || !b) ? (r.length === 1 ? [r[0], null] : r) : [];      // 只寫專輯名稱的，就算只有一張也先問過
  }

  // ── 去 Apple Music 的目錄找 ──
  const get = (u, ms = 9000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(u, { signal: c.signal }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).finally(() => clearTimeout(t)); }, again = u => get(u).catch(() => new Promise(ok => setTimeout(ok, 700)).then(() => get(u)));
  const trim = a => ({ i: String(a.collectionId), a: a.artistName, b: a.collectionName.replace(/ - (EP|Single)$/, ''), y: +String(a.releaseDate || '').slice(0, 4) || null, n: a.trackCount, gn: a.primaryGenreName, c: String(a.artworkUrl100 || '').replace(/\d+x\d+bb\.\w+$/, ''), ap: String(a.collectionViewUrl || '').split('?')[0] });
  const albums = j => j.results.filter(a => a.collectionType === 'Album' && !/ - Single$/.test(a.collectionName)).map(trim);
  const first = async o => { if (o.p) return o; try { const s = (await get(`${AP}lookup?id=${o.i}&entity=song&country=tw&limit=3`)).results.find(x => x.previewUrl); return { ...o, p: s ? s.previewUrl : '' }; } catch (e) { return o; } };      // 收之前順便拿第一首的試聽
  /* 貼進來的是什麼：{ kind: text／apple／spotify／bandcamp／bad, name 說給人聽的, … } */
  function read(s) {
    s = s.trim(); const u = /https?:\/\/\S+/i.exec(s) || /^(?:[\w-]+\.)*(?:apple|spotify|bandcamp|youtube)\.com\/\S+/i.exec(s); if (!u) return { kind: 'text', q: s };
    let w; try { w = new URL(/^http/i.test(u[0]) ? u[0] : 'https://' + u[0]); } catch (e) { return { kind: 'text', q: s }; } const h = w.hostname, p = decodeURIComponent(w.pathname);
    if (/apple\.com$/.test(h)) { const m = /\/album\/.*?(\d{5,})\/?$/.exec(p); return m ? { kind: 'apple', name: 'Apple Music', id: m[1], cc: (/^\/(\w\w)\//.exec(p) || [])[1] || 'tw' } : { kind: 'bad', why: /playlist/.test(p) ? '這是播放清單的連結，要貼專輯的。' : '這個 Apple Music 連結不是專輯。' }; }
    if (/spotify\.com$/.test(h)) { const m = /\/album\/(\w+)/.exec(p); return m ? { kind: 'spotify', name: 'Spotify', url: 'https://open.spotify.com/album/' + m[1] } : { kind: 'bad', why: /playlist/.test(p) ? '這是播放清單的連結，要貼專輯的。' : /track/.test(p) ? '這是一首歌的連結，要貼專輯的。' : '這個 Spotify 連結不是專輯。' }; }
    if (/bandcamp\.com$/.test(h)) { const m = /\/album\/([^/]+)/.exec(p); return m ? { kind: 'bandcamp', name: 'Bandcamp', url: w.origin + w.pathname, q: m[1].replace(/-/g, ' '), by: h.split('.')[0] } : { kind: 'bad', why: '這個 Bandcamp 連結不是專輯，要貼裡面有 /album/ 的。' }; }
    return { kind: 'bad', why: '這個網站的連結我看不懂。貼 Apple Music、Spotify、Bandcamp 的，或直接打名稱。' };
  }
  const EX = { link: 'https://music.apple.com/tw/album/fam-fam/1115134179', name: '青葉市子' };
  async function look(s) {      // → { list, r }，或丟出錯誤
    const r = A.r = read(s), d = await demo(); if (r.kind === 'bad') return { r, list: [] };
    if (r.kind === 'apple' && r.id === d.outs.link[0]?.i) return { r, list: d.outs.link }; if (r.q === EX.name) return { r, list: d.outs.name };
    if (r.kind === 'apple') return { r, list: albums(await get(`${AP}lookup?id=${r.id}&country=${r.cc}`)) };
    if (r.kind === 'spotify') r.q = (await get('https://open.spotify.com/oembed?url=' + encodeURIComponent(r.url))).title;
    const find = q => again(`${AP}search?term=${encodeURIComponent(q)}&entity=album&country=tw&limit=12`).then(albums); let list = await find(r.by ? r.q + ' ' + r.by : r.q); if (!list.length && r.by) list = await find(r.q);
    if (r.url) list.forEach(o => { if (H.norm(o.b) === H.norm(r.q)) o[r.kind === 'spotify' ? 'sp' : 'bc'] = r.url; }); return { r, list: list.slice(0, 8) };
  }
  // 封面挑一個顏色給書背用；拿不到就用原本的土黃
  const tint = u => new Promise(ok => { if (!u) return ok(''); const i = new Image(); i.crossOrigin = 'anonymous'; i.onerror = () => ok(''); i.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let best = [-1]; for (let k = 0; k < 256; k += 4) { const v = [d[k], d[k + 1], d[k + 2]], M = Math.max(...v), s = (M - Math.min(...v)) * 1.4 + M * .4; if (s > best[0]) best = [s, v]; } ok('#' + best[1].map(v => v.toString(16).padStart(2, '0')).join('')); } catch (e) { ok(''); } }; i.src = u; });

  // ── 加一張這裡找不到的：貼上 → 找 → 是這張嗎 → 收進來 ──
  const A = { st: 'ask', q: '', list: [], one: null, r: null };
  let ah = null, job = 0;
  const known = o => { const x = same(o.a, o.b); return x ? 'have' : o.s ? 'dip' : ''; };
  const addView = {
    ask: () => [`<div class="ls-pad"><p class="read ls-ld">貼上專輯名稱，或是 Apple Music、Spotify、Bandcamp 的專輯連結。</p>${H.input({ id: 'ls-q', icon: 'search', ph: '專輯、藝人，或連結', value: A.q, type: 'text', attr: 'enterkeyhint="search" data-keep="q" aria-label="專輯名稱或連結"' })}<p class="ls-ct${A.why ? ' is-no' : ''}" role="status">${A.why || ''}</p>${A.down ? '<button type="button" class="lnk ls-byh" data-ad="form">先自己填</button>' : ''}<div class="ls-ex"><span>像這樣</span><button type="button" class="lnk" data-ad="ex" data-k="name">青葉市子</button><button type="button" class="lnk" data-ad="ex" data-k="link">music.apple.com/⋯</button></div></div>`, H.btn('找找看', 'data-ad="find"', 'btn-k')],
    busy: () => [`<div class="ls-pad ls-by"><div class="ls-dig" aria-hidden="true">${'<i></i>'.repeat(18)}</div><p role="status">正在 Apple Music 的目錄裡找⋯</p></div>`, H.btn('先停', 'data-ad="stop"')],
    list: () => [`<p class="ls-tl">「${esc(H.cut(A.q, 24))}」找到 ${A.list.length} 張，哪一張？</p><div class="ls-rows is-al">${A.list.map((o, i) => { const k = known(o), x = dress(o); return `<button type="button" data-ad="one" data-k="${i}" data-keep="o${i}"><span class="ls-mi">${H.cover(x, 46)}</span><span class="ls-tx"><b>${esc(o.b)}</b><small>${o.y ? o.y + '　' : ''}${esc(o.a)}${k === 'have' ? '　櫃子裡有了' : ''}</small></span>${px(k === 'have' ? 'ok' : 'right')}</button>`; }).join('')}</div>`, H.btn('都不是，自己填', 'data-ad="form"')],
    one() {
      const o = A.one, k = known(o), x = dress(o), has = same(o.a, o.b);
      return [`<div class="ls-pad"><div class="ls-one"><div class="ls-jk">${H.cover(x, 320, { eager: true })}<span class="lp-obi"></span></div><div><h3>${esc(o.b)}</h3><p>${esc(o.a)}</p><p class="is-y">${[o.y, o.n && o.n + ' 首'].filter(Boolean).join('　')}</p></div></div><p class="say">${k === 'have' ? `這張櫃子裡已經有了，第 ${has.no} 張收的。` : k === 'dip' ? '這張我們本來就有，收進來介紹和星等都會在。' : '我們還沒有這張的介紹和星等。收進來一樣能去聽、放進清單、寫備註。'}</p></div>`,
        k === 'have' ? H.btn('找別張', 'data-ad="again"') + H.btn('打開這張', `data-ad="open" data-k="${has.no}"`, 'btn-k') : H.btn('不是這張', 'data-ad="no"') + H.btn('收進唱片櫃', 'data-ad="in"', 'btn-k')];
    },
    form: () => [`<div class="ls-pad"><p class="read ls-ld">${A.q && !A.list.length ? A.down ? '先自己填，一樣能收。' : `Apple Music 的目錄裡找不到「${esc(H.cut(A.q, 24))}」。自己填也能收。` : '自己填，一樣能收。'}</p><div class="ls-fm">${[['b', '專輯名稱', A.f.b, ''], ['a', '藝人', A.f.a, ''], ['y', '哪一年發行（不知道就空著）', A.f.y, 'inputmode="numeric" maxlength="4"']].map(([k, t, v, at]) => `<label for="ls-f${k}">${t}</label>${H.input({ id: 'ls-f' + k, value: v, attr: `data-f="${k}" data-keep="f${k}" ${at}` })}`).join('')}</div></div>`, H.btn('重找', 'data-ad="again"') + H.btn('收進唱片櫃', 'data-ad="own"', 'btn-k')],
  };
  function addDraw(st, focus) {
    if (st) A.st = st; if (!ah || !ah.open) return; const [html, foot] = addView[A.st](); ah.set({ html, foot }); ah.body.scrollTop = 0; if (A.st === 'form') formOk();
    const f = focus || { ask: '#ls-q', form: '#ls-fb' }[A.st]; (f && $(f, ah.box) || ah.box).focus({ preventScroll: true }); if (A.st === 'ask') hint();
  }
  const hint = () => { const i = $('#ls-q', ah.box), c = $('.ls-ct', ah.box), v = i.value.trim(), r = v ? read(v) : {}; if (!A.why) c.textContent = r.name ? `${r.name} 的專輯連結` : ''; $('[data-ad="find"]', ah.box).disabled = !v; };
  const formOk = () => { $('[data-ad="own"]', ah.box).disabled = !($('#ls-fb', ah.box).value.trim() && $('#ls-fa', ah.box).value.trim()); };
  async function addFind() {
    A.q = $('#ls-q', ah.box).value.trim(); if (!A.q) return; const me = ++job, t0 = Date.now(); A.why = ''; A.down = false; const r = read(A.q); if (r.kind === 'bad') { A.why = r.why; return addDraw('ask'); } addDraw('busy'); let o;
    try { o = await look(A.q); } catch (e) { o = null; } await new Promise(ok => setTimeout(ok, Math.max(0, 500 - Date.now() + t0))); if (me !== job || !ah.open) return;
    if (!o) { A.why = '現在連不上 Apple Music 的目錄，等一下再試。'; A.down = true; return addDraw('ask'); }
    const p = await loadPool(); if (me !== job) return; o.list = o.list.map(d => { const m = match(p, { a: d.a, b: d.b }), s = m.length === 1 ? m[0] : null; return s ? { ...d, ...short(s), y: d.y || s[6] } : d; });      // 我們本來就有的，直接接上曲風、星等
    A.list = o.list; A.r = o.r; if (!o.list.length) { const l = o.r.q ? parse(o.r.q)[0] : { a: '', b: '' }; A.f = { b: l.b, a: l.a, y: '' }; return addDraw('form'); } if (o.list.length === 1) { A.one = o.list[0]; return addDraw('one'); } addDraw('list');
  }
  async function addIn(x) {      // 側標套上去，再回唱片櫃。收不收得進去、收好說什麼，都走共用的 collect
    const me = ++job, back = I.seek, y = H.collect(x, 'own', { quiet: !!back, wait: calm.matches ? 400 : 1000 }); if (!y) return $$('.lay-ft .btn', ah.box).forEach(b => { b.disabled = false; });
    const o = $('.ls-jk .lp-obi', ah.box); $$('.lay-ft .btn', ah.box).forEach(b => { b.disabled = true; }); if (o) { o.innerHTML = H.obi({ text: '剛收的', no: y.no }); await new Promise(ok => setTimeout(ok, calm.matches ? 300 : 800)); }
    if (me !== job) return; if (back) { Object.assign(back, { st: 'have', x: y }); I.seek = null; H.back(); return H.toast(`收進唱片櫃了，第 ${y.no} 張。`); } if (S.sort !== 'new' || H.filtered()) { S.sort = 'new'; H.clear(); } H.home();
  }
  const AD = {
    find: addFind, stop() { job++; addDraw('ask'); }, again() { A.why = ''; addDraw('ask'); }, ex(b) { A.why = ''; A.q = EX[b.dataset.k]; addDraw('ask'); }, one(b) { A.one = A.list[+b.dataset.k]; addDraw('one'); },
    no() { if (A.list.length > 1) return addDraw('list'); A.f = { b: '', a: '', y: '' }; A.q = ''; addDraw('form'); }, form() { const l = A.r && A.r.q ? parse(A.r.q)[0] : null; A.f = A.list.length ? { b: '', a: A.list[0].a, y: '' } : l ? { b: l.b, a: l.a, y: '' } : { b: '', a: '', y: '' }; addDraw('form'); }, open: b => H.go('open/' + b.dataset.k, { replace: true }),
    async in() { const o = A.one, x = dress(o); $('[data-ad="in"]', ah.box).disabled = true; if (!x.preview) x.preview = (await first(o)).p || ''; if (x.spine === '#8a7a55') x.spine = await tint(x.coverS) || x.spine; addIn(x); },
    own() { const v = k => $('#ls-f' + k, ah.box).value.trim(), y = +v('y'); if (!v('a') || !v('b')) return; const s = same(v('a'), v('b')); if (s) { H.go('open/' + s.no, { replace: true }); return H.toast('這張櫃子裡已經有了。'); } addIn(dress({ a: v('a'), b: v('b'), y: y > 1880 && y < 2100 ? y : null, bc: A.r && A.r.kind === 'bandcamp' ? A.r.url : '', sp: A.r && A.r.kind === 'spotify' ? A.r.url : '' })); },
  };
  function addOpen() {
    ah = H.sheet({ title: '加一張這裡找不到的', cls: 'ls-ad', html: '<i></i>', onClose: () => { job++; } });
    ah.box.addEventListener('click', e => { const b = e.target.closest('[data-ad]'); if (b && !b.disabled) AD[b.dataset.ad](b); });
    ah.box.addEventListener('input', e => { if (e.target.id === 'ls-q') { A.why = ''; $('.ls-ct', ah.box).classList.remove('is-no'); hint(); } else if (e.target.dataset.f) { A.f[e.target.dataset.f] = e.target.value; formOk(); } });
    ah.box.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing || e.target.tagName !== 'INPUT') return; e.preventDefault(); const b = $('.lay-ft .btn-k', ah.box); if (!b.disabled) b.click(); });
    return ah;
  }
  H.action('add', q => { H.go(q ? to('add', typeof q === 'string' ? q : q.album) : 'add'); });
  const ad = (id, title, f) => H.screen({ id, title, over: 'shelf', enter(el, arg, o) { addOpen(); f(arg, o); } });
  ad('add', '加一張這裡找不到的', (q, o) => { Object.assign(A, { q: q || (o.fresh ? EX.link : ''), why: '', down: false, list: [], r: null }); addDraw('ask'); });
  ad('add-list', '加一張：好幾張都像', async () => { const d = await demo(), x = (await loadPool()).a.find(s => s[0] === '青葉市子'); A.q = EX.name; A.r = read(EX.name); A.list = d.outs.name.map(o => (x && H.norm(x[1]) === H.norm(o.b) ? { ...o, ...short(x) } : o)); addDraw('list'); });
  ad('add-one', '加一張：找到了，確認', async () => { const d = await demo(); A.q = EX.link; A.r = read(EX.link); A.list = d.outs.link; A.one = A.list[0]; addDraw('one'); });
  ad('add-form', '加一張：找不到，自己填', () => { A.q = '阿明樂團 demo 2019'; A.list = []; A.r = read(A.q); A.f = { b: 'demo 2019', a: '阿明樂團', y: '2019' }; addDraw('form'); });

  // ════ 匯入 ════ 一行一張，逐張比對；對得上的一條一條變成書背
  const I = { text: '', rows: [], at: 0, run: 0, canned: false, seek: null };
  const HEAD = { a: /^(藝人|artists?|artist name.*|album artist.*)$/i, b: /^(專輯|albums?|title|album name|release)$/i, l: /^(清單|lists?)$/i, m: /^(備註|notes?)$/i };
  function cells(s) { const out = []; let v = '', q = false, r = []; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; } else if (c === '"') q = true; else if (c === ',') { r.push(v); v = ''; } else if (c === '\n') { r.push(v); out.push(r); r = []; v = ''; } else if (c !== '\r') v += c; } r.push(v); out.push(r); return out.filter(r => r.some(c => c.trim())); }
  function parse(t) {      // → [{ raw, a, b, l 清單, m 備註 }]
    t = t.replace(/^\uFEFF/, ''); const top = t.slice(0, t.indexOf('\n') < 0 ? t.length : t.indexOf('\n')), csv = top.includes(',') && cells(top)[0].map(c => c.trim()), col = csv && Object.fromEntries(Object.entries(HEAD).map(([k, r]) => [k, csv.findIndex(c => r.test(c))]));
    if (col && col.a >= 0 && col.b >= 0) return cells(t).slice(1).map(r => ({ a: (r[col.a] || '').trim(), b: (r[col.b] || '').trim(), l: col.l >= 0 ? (r[col.l] || '').split(/[、;]/).map(s => s.trim()).filter(Boolean) : [], m: col.m >= 0 ? (r[col.m] || '').trim() : '' })).filter(r => r.a || r.b).map(r => ({ ...r, raw: [r.a, r.b].filter(Boolean).join(' - ') }));
    return t.split(/\r?\n/).map(s => s.replace(/^\s*(?:\d{1,4}[.、)]\s+|[-•*]\s+)/, '').trim()).filter(Boolean).map(raw => { const m = raw.split(/\s+[-–—]\s+|\t+|\s*[|｜]\s*/); return m.length > 1 ? { raw, a: m[0], b: m.slice(1).join(' - ') } : { raw, a: '', b: raw }; });
  }
  const tally = () => { const c = { ok: 0, have: 0, maybe: 0, none: 0 }; I.rows.forEach(r => { if (r.st) c[r.st]++; }); return c; };
  // 一條一張，照原本的順序站著：對得上的是那張封面的顏色，不確定的是米白空框，沒找到的只剩一截
  const wall = () => `<div class="ls-wl${I.rows.length > 160 ? ' is-mini' : ''}" aria-hidden="true">${I.rows.map((r, i) => rack(r, i)).join('')}</div>`;
  const rack = (r, i) => { const t = (r.st === 'ok' || r.st === 'have') && H.tone(r.x.spine); return `<i class="${r.st ? 'ls-k-' + (r.st === 'have' ? 'ok' : r.st) : ''}" style="--h:${[30, 26, 28, 32, 26, 30, 28][(i * 5 + (r.raw.length * 3)) % 7]}px${t ? `;--c:${t[0]};--d:${t[1]}` : ''}"></i>`; };
  let ih = null;
  const page = (html, foot, label) => { if (ih && ih.open) { ih.set({ html, foot }); return ih; } ih = H.page({ html, foot, label, cls: 'ls-im', onClose: () => { I.run++; } }); ih.box.addEventListener('click', e => { const b = e.target.closest('[data-im]'); if (b && !b.disabled) IM[b.dataset.im](b); }); return ih; };
  const head = (t, back) => `<header class="ls-ih"><button type="button" class="ls-bk" aria-label="返回" ${back || 'data-close'}>${px('back')}<span>返回</span></button><h2>${t}</h2></header>`;

  function imAsk() {
    page(`${head('從別的地方匯入')}<div class="ls-ic"><p class="read ls-ld">一行一張，寫藝人和專輯名稱。比對完會先給你看，確認了才收。</p>${H.input({ id: 'ls-tx', area: true, ph: 'Fishmans - Long Season\n大貫妙子 - Grey Skies\nMiles Davis - Kind of Blue', value: I.text, attr: 'data-keep="tx" spellcheck="false" aria-label="要匯入的清單"' })}<p class="ls-ct is-2"><b role="status"></b><button type="button" class="lnk" data-im="demo"><span>看範例</span></button></p>
<label class="ls-dp">${px('file')}<span><b>${wide.matches ? '把 CSV 檔拖進來，或點這裡選' : '或選一個 CSV 檔'}</b><small>要有「藝人」「專輯」兩欄，英文欄名也可以。從這裡匯出的檔案直接就能用。</small></span><input type="file" accept=".csv,.txt,text/csv,text/plain"></label></div>`, H.btn('比對', 'data-im="go"', 'btn-k'), '從別的地方匯入');
    const t = $('textarea', ih.box), f = $('input[type=file]', ih.box), d = $('.ls-dp', ih.box), n = () => { const m = parse(I.text).length; $('.ls-ct b', ih.box).textContent = m ? `${m} 行` : ''; const b = $('[data-im="go"]', ih.box); b.textContent = m ? `比對 ${m} 張` : '比對'; b.disabled = !m; const l = $('.ls-ct .lnk', ih.box); l.firstChild.textContent = I.text ? '清掉' : '看範例'; l.dataset.im = I.text ? 'wipe' : 'demo'; };
    t.addEventListener('input', () => { I.text = t.value; I.canned = false; n(); });
    const take = async file => { if (!file) return; if (!/\.(csv|txt|tsv)$/i.test(file.name) && !/^text\//.test(file.type)) return H.toast('這個檔案讀不懂，要 CSV 或純文字。'); I.text = (await file.text()).replace(/^\uFEFF/, ''); I.canned = false; if (!ih.open) return; t.value = I.text; n(); const m = parse(I.text).length; H.toast(m ? `${esc(H.cut(file.name, 24))} 裡有 ${m} 張。` : '檔案裡找不到專輯。'); };
    f.onchange = () => { take(f.files[0]); f.value = ''; }; ['dragenter', 'dragover'].forEach(k => ih.body.addEventListener(k, e => { e.preventDefault(); d.classList.add('is-over'); })); ih.body.addEventListener('dragleave', e => { if (!ih.body.contains(e.relatedTarget)) d.classList.remove('is-over'); }); ih.body.addEventListener('drop', e => { e.preventDefault(); d.classList.remove('is-over'); take(e.dataTransfer.files[0]); }); n();
  }
  async function sample() { const d = await demo(); I.text = d.lines.map(l => l[0]).join('\n'); I.canned = true; }
  async function work(stop) {      // 逐張比對。stop：擺樣子用，走到第幾張停住
    const me = ++I.run, d = I.canned && await demo(); I.rows = d ? d.lines.map(l => ({ raw: l[0] })) : parse(I.text); I.at = 0; imRun(); const p = d ? null : await loadPool(); if (me !== I.run) return;
    const judge = (r, i) => {
      if (d) { const [, st, v] = d.lines[i]; r.st = st; if (st === 'ok') r.x = dress(d.found[v]); if (st === 'have') r.x = H.get(v); if (st === 'maybe') r.c = v.map(dress); if (r.x && st === 'ok') { const s = same(r.x.artist, r.x.album); if (s) { r.st = 'have'; r.x = s; } } return; }
      const m = match(p, r), x = m.length === 1 && dress(short(m[0])), s = x && same(x.artist, x.album); if (s) { r.st = 'have'; r.x = s; } else if (x) { r.st = 'ok'; r.x = x; x.spine = ['#ad5d50', '#5f8a8a', '#c9a867', '#6b6fa8', '#8a7a55', '#4f7a5b'][i % 6]; } else if (m.length) { r.st = 'maybe'; r.c = m.filter(Boolean).slice(0, 8).map(y => dress(short(y))); } else r.st = 'none';
    };
    const n = I.rows.length, few = !d && n <= 16, step = Math.max(1, Math.ceil(n / 110)), end = stop || n, hit = hits(me);
    while (I.at < end) {
      for (let k = 0; k < step && I.at < end; k++, I.at++) { const r = I.rows[I.at]; judge(r, I.at); if (r.x) hit(r); for (const x of few ? [r.st === 'ok' && r.x, ...(r.c || []).slice(0, 4)].filter(Boolean) : []) await dressUp(x); if (me !== I.run) return; const e = ih && ih.open && $$('.ls-wl i', ih.box)[I.at]; if (e) e.outerHTML = rack(r, I.at); }
      tell(); if (!stop) await new Promise(ok => setTimeout(ok, calm.matches ? 10 : 32)); if (me !== I.run) return;
    }
    if (!stop) { await new Promise(ok => setTimeout(ok, 620)); if (me === I.run && ih.open) H.go('import-done', { replace: true }); }
  }
  // 卡池檔裡沒有封面：張數少的時候順便去 Apple Music 拿
  async function dressUp(x) { try { const a = (await get(`${AP}search?term=${encodeURIComponent(x.artist + ' ' + x.album)}&entity=album&country=tw&limit=5`, 5000)).results.map(trim).find(o => lean(o.b) === lean(x.album)); if (a) Object.assign(x, { cover: a.c + '500x500bb.jpg', coverS: a.c + '300x300bb.jpg', apple: a.ap, spine: await tint(a.c + '300x300bb.jpg') || x.spine, preview: (await first(a)).p || '' }); } catch (e) { /* 沒拿到就用黑底片名 */ } }
  /* 剛對到的那幾張：新的從上面進來，舊的往下推，只留五列。封面載好了才排進去，不會看到一格一格空的；太快的跳過幾張，眼睛才跟得上 */
  const thumb = x => `<span class="ls-mi">${H.cover(x, 46, { eager: true })}</span>`;
  function hits(me) {
    let wait = [], t = 0, n = 0; const show = () => {
      t = 0; const ul = ih && ih.open && me === I.run && $('.ls-ht', ih.box), r = wait.pop(); if (!ul || !r) return; wait = wait.slice(-5); ul.insertAdjacentHTML('afterbegin', `<li>${thumb(r.x)}<span class="ls-tx"><b>${esc(r.x.album)}</b><small>${esc(r.x.artist)}</small></span>${r.st === 'have' ? '<small>櫃子裡有了</small>' : ''}</li>`); while (ul.children.length > 5) ul.lastChild.remove();
      if (n++ && !calm.matches) ul.animate([{ transform: 'translateY(-58px)' }, { transform: 'none' }], { duration: 160, easing: 'steps(5,end)' }); t = setTimeout(show, n < 5 ? 90 : 240);
    };
    return r => { const u = r.x.coverS || r.x.cover, go = () => { wait.push(r); if (!t) t = setTimeout(show, 0); }; if (!u) return go(); const i = new Image(); i.referrerPolicy = 'no-referrer'; i.onload = go; i.src = u; };
  }
  function tell() { if (!ih || !ih.open || !$('.ls-rn', ih.box)) return; const n = I.rows.length, r = I.rows[Math.min(I.at, n - 1)]; $('.ls-rn b', ih.box).textContent = I.at; $('.ls-rw', ih.box).textContent = r ? r.raw : ''; }
  function imRun() { page(`${head('正在比對', 'data-im="halt"')}<div class="ls-ic">${wall()}<p class="ls-rn" role="status"><b>${I.at}</b>／${I.rows.length} 張</p><p class="ls-rk">正在找</p><p class="ls-rw">${esc(I.rows[0] ? I.rows[0].raw : '')}</p><div class="ls-hb" aria-hidden="true"><ul class="ls-ht"></ul></div></div>`, H.btn('先停', 'data-im="halt"'), '正在比對'); }

  let open = '';
  const rowX = (r, x) => `<div class="ls-fr"><span class="ls-mi">${H.cover(x, 46)}</span><span class="ls-tx"><b>${esc(x.album)}</b><small>${x.year ? x.year + '　' : ''}${esc(x.artist)}</small></span>${r.st === 'have' ? '<small>櫃子裡有了</small>' : ''}</div>`;
  function imDone() {
    const c = tally(), ok = I.rows.filter(r => r.st === 'ok'), got = I.rows.filter(r => r.st === 'ok' || r.st === 'have'), may = I.rows.filter(r => r.st === 'maybe'), no = I.rows.filter(r => r.st === 'none'), ever = I.rows.some(r => r.c);      // 一開始就沒有不確定的，那一行整個不出現
    const sec = (k, name, n, sub, go) => `<button type="button" class="ls-rs ls-k-${k}" data-im="${go || 'show'}" data-k="${k}" ${go ? '' : `aria-expanded="${open === k}"`} ${n ? '' : 'disabled'}><i class="ls-key"></i><span><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</span><em>${n}<small>張</small></em>${n ? (go ? px('right') : px(open === k ? 'up' : 'down')) : '<u></u>'}</button>`;
    page(`${head('比對好了')}<div class="ls-ic">${wall()}<div class="ls-re fr">${sec('ok', '找到', got.length, c.have ? `其中 ${c.have} 張櫃子裡已經有，不會重複收` : '')}${open === 'ok' ? `<div class="ls-ls" data-scroll>${got.slice(0, 120).map(r => rowX(r, r.x)).join('')}</div>` : ''}
${ever ? sec('maybe', '不確定', may.length, may.length ? '好幾張都像，要你挑一下' : '都挑好了', may.length ? 'pick' : '') : ''}${sec('none', '沒找到', no.length, no.length ? '這裡沒有，或寫法不一樣' : '')}${open === 'none' ? `<div class="ls-ls" data-scroll>${no.map(r => `<div class="ls-fr is-no"><span>${esc(r.raw)}</span><button type="button" class="lnk" data-im="seek" data-k="${I.rows.indexOf(r)}">自己找</button></div>`).join('')}</div>` : ''}</div></div>`,
    may.length ? H.btn(`先收 ${ok.length} 張`, `data-im="take" ${ok.length ? '' : 'disabled'}`) + H.btn(`挑那 ${may.length} 張`, 'data-im="pick"', 'btn-k') : H.btn(ok.length ? `收進 ${ok.length} 張` : '沒有要收的', `data-im="take" ${ok.length ? '' : 'disabled'}`, 'btn-k'), '比對好了');
  }
  let pk = 0, asked = [];
  function imPick() {
    const q = asked, r = q[pk]; if (!r) return H.back();
    page(`${head(`第 ${pk + 1} 張，共 ${q.length} 張`, 'data-im="prev"')}<div class="ls-ic"><div class="ls-ps" aria-hidden="true">${q.map((y, i) => `<i class="${i === pk ? 'is-now' : y.st === 'none' ? 'is-no' : y.st !== 'maybe' ? 'ls-k-ok' : ''}"></i>`).join('')}</div><p class="ls-rk">你寫的是</p><p class="ls-rw">${esc(r.raw)}</p><div class="grid ls-cs" role="group" aria-label="是哪一張">${r.c.map((x, i) => `<button type="button" class="lp${r.x === x ? ' is-sel' : ''}" data-im="this" data-k="${i}"><span class="lp-cv">${H.cover(x, 175, { eager: true })}<span class="lp-obi"></span></span><span class="lp-by"><span>${esc(x.artist)}</span><small>${x.year || ''}</small></span><span class="lp-al">${esc(x.album)}</span></button>`).join('')}</div></div>`, H.btn('都不是', 'data-im="nope"') + H.btn('先跳過', 'data-im="skip"'), '挑一張'); ih.body.scrollTop = 0;
  }
  const nextPick = () => { pk++; if (pk >= asked.length) H.back(); else { imPick(); const b = $('[data-im="this"]', ih.box); if (b) b.focus({ preventScroll: true }); } };
  const IM = {
    async demo() { await sample(); if (ih.open) { imAsk(); $('textarea', ih.box).focus({ preventScroll: true }); } }, wipe() { I.text = ''; I.canned = false; imAsk(); $('textarea', ih.box).focus({ preventScroll: true }); }, go: () => H.go('import-run', { replace: false }), halt: () => { I.run++; H.back(); },
    show(b) { open = open === b.dataset.k ? '' : b.dataset.k; imDone(); const e = $(`.ls-rs[data-k="${b.dataset.k}"]`, ih.box); e.focus({ preventScroll: true }); if (open) e.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); }, pick: () => H.go('import-pick'), seek(b) { I.seek = I.rows[+b.dataset.k]; H.go(to('add', I.seek.raw)); },
    prev() { if (pk) { pk--; imPick(); } else H.back(); }, skip: () => nextPick(), nope() { const r = asked[pk]; r.st = 'none'; r.x = null; nextPick(); },
    this(b) { const r = asked[pk], x = r.c[+b.dataset.k], s = same(x.artist, x.album), me = ++I.run; r.x = s || x; r.st = s ? 'have' : 'ok'; $$('.ls-cs .lp', ih.box).forEach(e => e.classList.toggle('is-sel', e === b)); $('.lp-obi', b).innerHTML = H.obi({ text: '就這張' }); setTimeout(() => { if (me === I.run && ih.open) nextPick(); }, calm.matches ? 200 : 460); },
    take() {      // 一次收進來。櫃子滿了（訪客）收得進幾張算幾張
      const m = new Map(I.rows.filter(r => r.st === 'ok').map(r => [r.x.id, r])), xs = [...m.values()].reverse().map(r => r.x); I.run++; $$('.lay-ft .btn', ih.box).forEach(e => { e.disabled = true; });
      const got = H.addMany(xs, 'import'); if (!got.length) return imDone(); got.forEach(x => { const r = m.get(x.id); if (r.m) x.memo = r.m.slice(0, 300); (r.l || []).forEach(n => { n = H.addList(n); if (n) x.lists.add(n); }); });
      I.rows = []; I.text = ''; I.canned = false; open = ''; S.sort = 'new'; H.clear(); H.home(); const left = xs.length - got.length;
      H.toast(`收進 ${got.length} 張了。${left ? `櫃子滿了，${left} 張沒放進去。` : ''}`, { act: '全部退回', ms: 8000, fn: () => H.unadd(got) });
    },
  };
  H.action('import', () => H.go('import'));
  const im = (id, title, f) => H.screen({ id, title, over: 'shelf', enter(el, a, o) { page(head(title), '', title); return f(o.fresh); } });      // 先開好再去拿資料：晚一步開，骨架會多疊一筆上一頁
  const settle = async () => { await sample(); const d = await demo(); I.rows = d.lines.map(l => ({ raw: l[0] })); I.rows.forEach((r, i) => { const [, st, v] = d.lines[i]; r.st = st; if (st === 'ok') { r.x = dress(d.found[v]); const s = same(r.x.artist, r.x.album); if (s) { r.st = 'have'; r.x = s; } } if (st === 'have') r.x = H.get(v); if (st === 'maybe') r.c = v.map(dress); }); I.at = I.rows.length; open = ''; };
  im('import', '從別的地方匯入', async fresh => { if (fresh) await sample(); imAsk(); });
  im('import-run', '匯入：正在比對', async fresh => { if (fresh) await sample(); if (!fresh && !I.text) return H.go('import', { replace: true }); work(fresh && bare ? 64 : 0); });
  im('import-done', '匯入：比對好了', async fresh => { I.seek = null; if (fresh || !I.rows.length) await settle(); imDone(); });
  im('import-pick', '匯入：不確定的挑一下', async fresh => { if (fresh || !I.rows.length) await settle(); asked = I.rows.filter(r => r.st === 'maybe'); pk = 0; imPick(); });

  // ════ 匯出 ════ 真的會下載
  const COL = [['第幾張', x => x.no], ['專輯', x => x.album], ['藝人', x => x.artist], ['發行', x => x.year || ''], ['曲風', x => (x.genres || []).map(g => H.GENRE[g]).join('、')], ['等級', x => (x.tier && H.TIER[x.tier]) || ''], ['哪天收的', x => (x.t ? `${x.t.y}-${String(x.t.m).padStart(2, '0')}-${String(x.t.d).padStart(2, '0')}` : '')], ['怎麼收的', x => (H.SRC[x.source] ? H.SRC[x.source][1] : '')], ['收過幾次', x => x.count || 1], ['清單', x => H.lists.filter(n => x.lists.has(n)).join('、')], ['備註', x => x.memo], ['Apple Music', x => x.apple], ['Spotify', x => x.spotify], ['Bandcamp', x => x.bandcamp]];
  const cell = v => { v = String(v ?? ''); return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }, csvOf = a => '\uFEFF' + [COL.map(c => c[0]), ...a.map(x => COL.map(c => c[1](x)))].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
  function exportCsv(name) {
    const opts = [['', '整個唱片櫃', H.items], ...(H.filtered() && !name ? [['f', '現在篩出來的', H.list()]] : []), ...(name ? [[name, esc(name), inside(name)]] : [])]; let pickd = name || '';
    const d = new Date(), day = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`, cur = () => opts.find(o => o[0] === pickd), file = () => `我的唱片櫃${pickd && pickd !== 'f' ? '-' + pickd.replace(/[\\/:*?"<>|]/g, '') : ''}-${day}.csv`;
    const html = () => { const a = cur()[2], s = csvOf(a), kb = Math.max(1, Math.round(new Blob([s]).size / 1024)), show = [...new Set([...a.filter(x => x.memo).slice(0, 1), ...a.slice(0, 3)])].slice(0, 3).sort((x, y) => a.indexOf(x) - a.indexOf(y)), on = [0, 1, 2, 3, 4, 6, 7, 9, 10];
      return `<div class="ls-pad">${opts.length > 1 ? H.seg(opts.map(([k, n, l]) => [k, n, l.length]), pickd, k => `data-ex="${esc(k)}" data-keep="x${esc(k)}"`) : ''}<div class="ls-fl"><p>${px('file')}<span><b>${esc(file())}</b><small>${a.length} 張，一張一行，約 ${kb} KB</small></span></p><div class="ls-tb" data-scroll tabindex="0" role="group" aria-label="檔案長這樣"><table><thead><tr>${on.map(i => `<th>${COL[i][0]}</th>`).join('')}</tr></thead><tbody>${show.map(x => `<tr>${on.map(i => `<td>${esc(H.cut(COL[i][1](x), 28))}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
<p class="read">裡面還有等級、收過幾次，和 Apple Music、Spotify、Bandcamp 的連結。封面圖不在裡面。Excel、Numbers、Google 試算表都打得開。</p>${a.some(x => x.memo) ? '<p class="ls-ct">備註也會寫進去，傳給別人之前先看一下。</p>' : ''}</div>`; };
    const h = H.sheet({ title: '匯出成 CSV', cls: 'ls-xp', html: html(), foot: H.btn('下載', 'data-dl', 'btn-k') });
    h.box.addEventListener('click', e => {
      const b = e.target.closest('[data-ex]'); if (b) { pickd = b.dataset.ex; return h.set({ html: html() }); } if (!e.target.closest('[data-dl]')) return;
      const a = cur()[2], u = URL.createObjectURL(new Blob([csvOf(a)], { type: 'text/csv;charset=utf-8' })), l = Object.assign(document.createElement('a'), { href: u, download: file() }); document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); H.toast(`${a.length} 張，下載好了。`);
    });
  }
  H.action('export', n => H.go(n ? to('export', n) : 'export'));
  H.screen({ id: 'export', title: '匯出成 CSV', over: 'shelf', enter: (el, n) => exportCsv(H.lists.includes(n) ? n : '') });
})(window.SHELF);

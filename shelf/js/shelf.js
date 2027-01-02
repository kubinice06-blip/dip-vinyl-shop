/* 唱片櫃主頁：封面牆、清單檢視、換排序、換曲風、捲下去黏住的曲風列。桌機左欄的唱盤機由 deck.js 放進 .tt-side */
(function (H) {
  'use strict';
  const { $, $$, esc, state: S, px, GENRE, SORT, APPS, wide } = H, STEP = 24, GAP = 12;      // GAP：黏住的曲風列離頂欄多遠（框線 2px 在裡面，看起來是 8px）
  const roomy = matchMedia('(min-width: 1180px)');      // 夠寬才把四格併進第一排、清單才用八欄；平板橫放照手機那種排法
  let el, n = STEP, secs = [];
  const total = () => H.items.length, max = a => a.reduce((m, x) => Math.max(m, x.no || 0), 0);

  // ── 工具表 ──
  const cell = (k, name, val, set) => `<button type="button" data-act="${k}" aria-haspopup="dialog" class="${set ? 'is-set' : ''}"><span>${name}</span><b>${val}${px('down')}</b></button>`;
  const fieldsHtml = () => cell('sort', '排序', SORT[S.sort], S.sort !== 'new') + cell('filter', '篩選', H.nFilter() ? H.nFilter() + ' 項' : '全部', H.nFilter() > 0) + cell('app', '去聽', S.picked ? { apple: 'Apple', yt: 'YT' }[S.app] || APPS[S.app] : '選平台');
  function genreHtml() {      // 曲風照整個櫃子裡哪種最多排
    const all = {}; H.items.forEach(x => x.genres.forEach(g => { all[g] = (all[g] || 0) + 1; })); const c = H.count('genre', x => x.genres), a = H.items.filter(x => H.pass(x, 'genre')).length;
    return [['', '全部', a], ...Object.keys(GENRE).filter(g => all[g]).sort((p, q) => all[q] - all[p]).map(g => [g, GENRE[g], c[g] || 0])].map(([k, t, m]) => `<button type="button" data-g="${k}" aria-pressed="${S.genre === k}" ${m || !k || S.genre === k ? '' : 'disabled'}>${t}${total() ? `<small>${m}</small>` : ''}</button>`).join('');
  }
  function build() {
    el.innerHTML = `<div class="sh"><aside class="sh-l"><div class="tt-side"></div><nav class="idx" aria-label="目錄"></nav></aside><div class="sh-r" data-edge><div data-slot="shelf-top"></div>
<div class="tb-a"><label class="tb-q">${px('search')}<input type="search" enterkeyhint="search" autocomplete="off" aria-label="在唱片櫃裡找"><button type="button" data-q0 aria-label="清掉">${px('x')}</button></label><button type="button" class="tb-v" data-view="grid" aria-label="看封面">${px('grid')}</button><button type="button" class="tb-v" data-view="list" aria-label="看清單">${px('list')}</button></div>
<i class="tb-eye"></i><div class="tb-g"><div class="tb-gs" role="group" aria-label="曲風" data-scroll></div><button type="button" class="tb-nx is-l" data-gs="-1" tabindex="-1" aria-label="看左邊的曲風" hidden>${px('left')}</button><button type="button" class="tb-nx" data-gs="1" tabindex="-1" aria-label="看右邊的曲風" hidden>${px('right')}</button></div><div class="tb-f"></div>
<div class="recs"></div><i class="more"></i><div data-slot="shelf-end"></div></div></div>`;
    const q = $('.tb-q input', el); let t = 0;
    const look = () => { clearTimeout(t); t = setTimeout(() => { const v = q.value.trim(); if (v === S.q) return; S.q = v; n = STEP; H.emit('change'); }, 140); };
    q.addEventListener('input', e => { if (!e.isComposing) look(); });      // 注音還沒選字之前不找，不然每打一個音整面牆就清空一次
    q.addEventListener('compositionstart', () => clearTimeout(t)); q.addEventListener('compositionend', look);
    q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) q.blur(); });
    $('[data-q0]', el).onclick = () => { q.value = ''; S.q = ''; H.emit('change'); q.focus(); };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-view],[data-g],[data-sec],[data-gs]'); if (!b) return; const d = b.dataset;
      if (d.gs) { const g = $('.tb-gs', el); return g.scrollBy({ left: d.gs * Math.max(120, g.clientWidth - 140), behavior: H.calm.matches ? 'auto' : 'smooth' }); }
      if (d.view) { if (S.view === d.view) return; S.view = d.view; H.memo('view', S.view); n = STEP; H.emit('change'); top(); }
      else if (d.g !== undefined) { S.genre = S.genre === d.g ? '' : d.g; n = STEP; H.emit('change'); top(); const c = $(`[data-g="${S.genre}"]`, el); if (c) c.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
      else jump(+d.sec, !e.detail);
    });
    $('.tb-gs', el).addEventListener('scroll', ends, { passive: true });
    new IntersectionObserver(a => { if (a[0].isIntersecting) grow(); }, { rootMargin: '1200px 0px' }).observe($('.more', el));
    roomy.addEventListener('change', put); put(); addEventListener('resize', fit); if (document.fonts) { document.fonts.ready.then(fit); document.fonts.addEventListener('loadingdone', fit); }
    // 長按一張進多選（有人登記 multi 才有反應）
    // 放開手指那一下的 click 要擋掉，不然剛勾的又取消。但有的手機長按完不送 click，所以放開 350ms 內沒來就不等了，下一次按下去也不等
    let hold = 0, held = false; const free = () => { held = false; };
    el.addEventListener('pointerdown', e => { const a = e.target.closest('.lp[data-id],.lr[data-id]'); clearTimeout(hold); free(); if (a && e.pointerType !== 'mouse') hold = setTimeout(() => { held = !!H.run('multi', H.get(a.dataset.id)); }, 480); });
    el.addEventListener('click', e => { if (!held) return; free(); e.stopPropagation(); e.preventDefault(); }, true);
    ['pointerup', 'pointercancel', 'pointermove'].forEach(k => addEventListener(k, e => { if (k !== 'pointermove' || Math.hypot(e.movementX, e.movementY) > 3) clearTimeout(hold); if (k !== 'pointermove' && held) setTimeout(free, 350); }));
  }
  const put = () => { const f = $('.tb-f', el); if (roomy.matches) $('.tb-q', el).after(f); else $('.tb-g', el).after(f); };      // 桌機四格併進第一排

  // 曲風放不下的時候，右緣一定切在某個字的中間，看得出後面還有：每格左右留白在 7–13px 之間挑一個切得最剛好的。滑鼠的機器兩端加箭頭
  function fit() {
    const g = $('.tb-gs', el); if (!g || el.hidden) return; g.style.removeProperty('--gp'); const W = g.clientWidth, b = $$('button', g); if (!W) return ends();
    const R = document.createRange(), m = b.map((e, i) => { R.selectNodeContents(e); const c = R.getBoundingClientRect().width; R.selectNodeContents(e.firstChild); return { c, t: R.getBoundingClientRect().width, l: i ? 2 : 0 }; });
    const need = p => m.reduce((a, e) => a + e.l + e.c + p * 2, 0), set = p => g.style.setProperty('--gp', p + 'px');
    if (need(7) <= W) { let p = 12; while (p > 7 && need(p) > W) p--; set(p); return ends(); }
    let best = [9, 9]; for (let p = 7; p <= 13; p++) { let x = 0; for (const e of m) { const a = x + e.l + p, f = (W - a) / e.t; if (f > 0 && f < 1) { const d = Math.abs(f - .74) + (W - a < 20 ? 1 : 0) + Math.abs(p - 9) * .004; if (d < best[0]) best = [d, p]; } x += e.l + e.c + p * 2; } }
    set(best[1]); ends();
  }
  function ends() { const g = $('.tb-gs', el), far = g.scrollWidth - g.clientWidth; $$('.tb-nx', el).forEach(b => { b.hidden = !wide.matches || far < 4 || (b.dataset.gs < 0 ? g.scrollLeft < 4 : g.scrollLeft > far - 4); }); }

  // ── 唱片 ──
  const allBack = () => `看全部 ${total()} 張`;
  // 有搜尋、篩選、選清單的時候，最上面這一行說現在看的是什麼；照收藏先後排的就不用再加一行段頭
  const facetRow = () => { const a = [S.q && `找「${esc(S.q)}」`, S.list && `清單「${esc(S.list)}」`, H.nFilter() && H.nFilter() + ' 項篩選'].filter(Boolean); return a.length ? `<p class="now"><span class="now-t">${a.join('、')}</span><b>${secs.m} 張</b><span class="sp-w">${H.spines(secs.flatMap(s => s.items), { max: 60, flat: true })}</span><button type="button" class="lnk" data-clear>${allBack()}</button></p>` : ''; };
  function recs(more) {
    const box = $('.recs', el), list = S.view === 'list'; secs = H.sections(); secs.m = secs.reduce((a, s) => a + s.items.length, 0);
    box.className = 'recs' + (list ? ' is-list' : '');
    if (!total()) { box.innerHTML = H.live.waiting ? `<p class="say-w" role="status">正在打開唱片櫃⋯</p><div class="grid is-wait">${'<i class="cv"></i>'.repeat(wide.matches ? 12 : 6)}</div>` : ''; index(); return; }
    if (!secs.m) {      // 先分清楚是櫃子裡真的沒有，還是被曲風、篩選、清單擋住
      const k = S.q ? H.hits() : 0, only = S.genre && !S.list && !H.nFilter();
      box.innerHTML = `<div class="none"><p>${k ? `${esc(H.facet('q'))}裡沒有「${esc(S.q)}」，${only ? '別的曲風' : '整個唱片櫃'}有 ${k} 張。` : S.q ? `櫃子裡沒有「${esc(S.q)}」。` : '這樣篩一張都不剩。'}</p><div>${k ? H.btn(`看那 ${k} 張`, 'data-loosen', 'btn-k') : ''}${H.btn(allBack(), 'data-clear')}${S.q && !k ? H.btn('去搜尋專輯', 'data-act="find-out"') : ''}</div></div>`; index(); return;
    }
    // 正在放的側標、金邊由 deck.js 在畫好之後補上，這裡不寫進去，放歌時才不會整塊重做
    let left = n, i = 0; const w = wide.matches ? 162 : 175, now = facetRow(), parts = [], tag = x => (x.fresh ? { text: '剛收的', no: x.no } : null), calm = h => h.replace(' is-on', '');
    if (now) parts.push({ key: 'now', head: now });
    if (list) parts.push({ key: 'hd', head: `<div class="lr-hd"><span>第幾張</span><span></span><span>專輯</span><span>藝人</span><span>發行</span><span>曲風</span><span>等級</span><span>哪天收的</span><span></span><span></span></div>` });
    secs.forEach((s, k) => { if (left <= 0) return; const a = s.items.slice(0, left); left -= a.length; parts.push({ key: 's' + s.key, k, head: now && s.key === 'all' ? '<h2 class="sec" hidden></h2>' : H.secLabel(s.name, s.items, { tier: s.tier, max: 60, flat: true }), cards: a.map(x => [x.id, calm(list ? H.row(x) : H.card(x, { w, eager: i++ < 8, obi: tag(x) }))]), end: k === secs.length - 1 && n >= secs.m ? last() : '' }); });
    lay(box, parts, list); if (!more) index(); H.emit('painted', box); requestAnimationFrame(grow);
  }
  /* 只動有變的：同一張唱片沿用原本那塊，封面不會閃一下、正在按的鈕也還在。
     比的是上次寫進去的字串（記在 el._h），不是現在的 DOM：搜尋標的黃底、正在放的側標都是後來加上去的 */
  const make = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
  function fresh(old, html) {
    const h = S.q + '\n' + html; if (old && old._h === h) return old;
    const e = make(html); e._h = h; e._c = e.firstElementChild.outerHTML; if (!old) return e;
    if (e._c === old._c && old.classList.contains('lp')) e.replaceChild(old.firstElementChild, e.firstElementChild);      // 字變了、封面沒變：封面那塊搬過來用
    old.replaceWith(e); return e;
  }
  function lay(box, parts, list) {
    const had = new Map([...box.children].filter(e => e._k).map(e => [e._k, e])), pool = new Map($$('article[data-id]', box).map(a => [a.dataset.id, a]));
    // 用不到的先拿掉，留下來的就不用搬位置：搬一下，正按到那裡的鍵盤焦點就掉了
    const keys = new Set(parts.map(p => p.key)), ids = new Set(parts.flatMap(p => (p.cards || []).map(c => c[0]))); [...box.children].forEach(e => { if (!keys.has(e._k)) e.remove(); }); pool.forEach((e, id) => { if (!ids.has(id)) { e.remove(); pool.delete(id); } }); let at = box.firstChild;
    const put = (parent, e, ref) => { if (e === ref) return e.nextSibling; parent.insertBefore(e, ref); return ref; };
    parts.forEach(({ key, head, cards, k, end }) => {
      if (!cards) { let e = had.get(key); if (!e || e._h !== head) { const old = e; e = make(head); e._k = key; e._h = head; if (old) { if (at === old) at = e; old.replaceWith(e); } } at = put(box, e, at); return; }
      let s = had.get(key); if (!s || s._l !== list) { s = document.createElement('section'); s._k = key; s._l = list; s._box = list ? s : s.appendChild(Object.assign(document.createElement('div'), { className: 'grid' })); }
      s.dataset.k = k; if (s._head !== head) { const e = make(head); if (s._he) s._he.replaceWith(e); else s.prepend(e); s._he = e; s._head = head; }
      let ref = list ? s._he.nextSibling : s._box.firstChild;
      cards.forEach(([id, html]) => { const was = pool.get(id), e = fresh(was, html); if (was && ref === was) ref = e; pool.delete(id); ref = put(s._box, e, ref); });
      for (let x = ref; x;) { const nx = x.nextSibling; if (!pool.has(x.dataset && x.dataset.id)) x.remove(); x = nx; }      // 後面的段可能還要用的先留著，最後一起收
      if (end) s._box.append(make(end)); at = put(box, s, at);
    });
    while (at) { const nx = at.nextSibling; at.remove(); at = nx; } pool.forEach(e => e.remove());
  }
  // 快捲到底了就接下一批；一批畫完還不夠長（大螢幕）就再接
  function grow() { if (!el || el.hidden || n >= secs.m || $('.more', el).getBoundingClientRect().top > innerHeight + 1200) return; n += STEP; H.keep(() => recs(true)); }
  H.drawn = () => n >= secs.m;      // 符合的是不是都畫出來了
  const last = () => (H.filtered() ? '' : `<a class="lp-next" href="/" aria-label="第 ${max(H.items) + 1} 張還空著，去歌荒救星">${px('plus')}<span>第 ${max(H.items) + 1} 張${S.view === 'list' ? '' : '<br>'}還空著。</span><span class="go"><span>去歌荒救星</span></span></a>`);

  // ── 左欄目錄 ──
  // 藝人、年代、等級排序：一段一行，點了跳過去。照收藏先後排的沒有段，空著
  function index() {
    const line = (at, name, a, pitch) => `<button type="button" ${at}><b>${name}</b><span class="sp-w">${H.spines(a, { max: 42, pitch, flat: true })}</span><small>${a.length}</small></button>`, pitch = secs.some(s => s.items.length > 28) ? 4 : 6;
    $('.idx', el).innerHTML = secs.length > 1 ? secs.map((s, k) => line(`data-sec="${k}"`, (s.tier ? H.sq(s.tier, 1) : '') + s.name, s.items, pitch)).join('') : '';
    const ix = $('.idx', el); ix.style.setProperty('--nm', '0px'); ix.style.setProperty('--nm', Math.min(112, Math.max(54, ...$$('button b', ix).map(b => b.offsetWidth))) + 'px');      // 名字一樣寬，書背才會從同一條線開始
    spy(); H.emit('painted', ix);
  }
  function jump(k, byKey) { let a = 0; secs.slice(0, k + 1).forEach(s => { a += s.items.length; }); if (n < a) { n = Math.ceil(a / STEP) * STEP; recs(true); } const t = $(`.recs [data-k="${k}"]`, el); if (!t) return; scrollTo({ top: t.getBoundingClientRect().top + scrollY - stick() - 70 }); if (byKey) { const h = $('.sec', t); h.tabIndex = -1; h.focus({ preventScroll: true }); } }      // 用鍵盤跳的，焦點跟著過去，下一個 Tab 才會是那一段的第一張
  const stick = () => parseFloat(getComputedStyle($('.tb-g', el)).top) - GAP;
  // 換了曲風、排序、檢視：已經捲下去的，回到唱片開頭
  function top() { const y = $('.recs', el).getBoundingClientRect().top + scrollY - stick() - 66; if (scrollY > y) scrollTo({ top: Math.max(0, y) }); }
  H.toTop = () => { if (el && !el.hidden) top(); };
  // 回唱片櫃，捲到這一張（篩選擋住了就先放開）。剛收的在最上面，就回到最上面
  H.locate = x => {
    x = H.get(x); if (!H.has(x)) return; H.go('shelf'); if (!H.pass(x)) H.clear(); const i = H.list().indexOf(x); if (i >= n) { n = Math.ceil((i + 1) / STEP) * STEP; recs(true); }
    const c = $(`.recs [data-id="${x.id}"]`, el); if (!c) return; const y = c.getBoundingClientRect().top + scrollY; scrollTo({ top: y < innerHeight - 200 ? 0 : y - 180 }); $('.lp-play,.lr-cv', c).focus({ preventScroll: true });
  };
  let cur = -1;
  function spy() {
    if (!el || el.hidden) return; const g = $('.tb-g', el), y = stick();
    g.classList.toggle('is-stuck', $('.tb-eye', el).getBoundingClientRect().top < y + GAP);
    if (!wide.matches) return;
    const L = $('.sh-l', el), r = L.getBoundingClientRect(); L.style.setProperty('--side', Math.max(200, innerHeight - Math.max(r.top, y + GAP - 2) - 16) + 'px');      // 照黏住的位置算，不照當下的 top：捲到底時它會被往上推，拿那個數字算會越推越高
    const ix = $('.idx', el), row = ix.firstElementChild, rh = row ? row.offsetHeight : 44; ix.style.maxHeight = ''; if (ix.scrollHeight > ix.clientHeight + 2) ix.style.maxHeight = (Math.floor(ix.clientHeight / rh - .4) + .5) * rh + 'px';      // 目錄放不下時停在半行，看得出下面還有
    let k = 0; $$('.recs section', el).forEach(s => { if (s.getBoundingClientRect().top < y + 110) k = +s.dataset.k; }); if (k && scrollY + innerHeight > document.documentElement.scrollHeight - 4) k = secs.length - 1; const a = $$('.idx [data-sec]', el);
    if (a[k] && a[k].getAttribute('aria-current') === null) { a.forEach(b => b.removeAttribute('aria-current')); a[k].setAttribute('aria-current', 'true'); if (k !== cur) { cur = k; const bx = $('.idx', el); if (a[k].offsetTop - bx.offsetTop + 44 > bx.scrollTop + bx.clientHeight || a[k].offsetTop - bx.offsetTop < bx.scrollTop) bx.scrollTop = a[k].offsetTop - bx.offsetTop - 44; } }
  }
  let tick = 0; const later = () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; spy(); }); }; addEventListener('scroll', later, { passive: true }); addEventListener('resize', later);

  function tools() {
    const g = $('.tb-gs', el), x = g.scrollLeft; g.innerHTML = genreHtml(); fit(); g.scrollLeft = x; $('.tb-f', el).innerHTML = fieldsHtml();
    const q = $('.tb-q input', el); q.placeholder = total() ? `在 ${total()} 張裡找…` : '在唱片櫃裡找…'; if (document.activeElement !== q) q.value = S.q; $$('.tb-v', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.view === S.view));
  }
  H.on('change', o => { if (!el || (o && o.quiet)) return; if (o && o.reset) n = STEP; H.keep(() => { tools(); recs(); }); });
  H.on('multi', o => { if (!el) return; if (o.mode) { H.keep(() => { $('.tb-f', el).innerHTML = fieldsHtml(); }); return recs(true); } $$('.recs [data-id]', el).forEach(a => { const y = H.multi.has(a.dataset.id); a.classList.toggle('is-sel', y); const b = $('.lp-play', a); if (b) b.setAttribute('aria-pressed', y); }); });
  document.addEventListener('click', e => { if (e.target.closest('[data-clear]')) { H.clear(); top(); } if (e.target.closest('[data-loosen]')) { H.loosen(); top(); } });

  // ── 三格按下去：排序是這裡的；篩選、選平台在 find.js ──
  H.action('sort', (_, b) => { H.pick({ title: '排序', value: S.sort, at: wide.matches ? b : null, opts: Object.entries(SORT), fn: k => { S.sort = k; H.memo('sort', k); n = STEP; H.emit('change'); top(); } }); });

  // ── 登記畫面 ──
  const turn = () => `<button type="button" class="mh-b is-turn" data-any aria-label="隨便放一張">${px('deck')}<span>隨便放一張</span></button>`;
  H.screen({ id: 'shelf', title: '唱片櫃', actions: () => (wide.matches ? '' : turn()), enter(box) { if (!el) { el = box; build(); } tools(); recs(true); index(); requestAnimationFrame(spy); } });
  wide.addEventListener('change', () => { if (H.here().base && H.here().base.id === 'shelf') { $('.mh-a').innerHTML = wide.matches ? '' : turn(); tools(); recs(true); } });
})(window.SHELF);

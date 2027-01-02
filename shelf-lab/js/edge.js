/* 唱片櫃以外、但會碰到唱片櫃的地方：
   專輯頁與抽到的那一頁（收進唱片櫃、想要）、導覽上的到貨紅點、唱片櫃最下面那一段、照我的唱片櫃猜你喜歡、九宮格分享圖。
   專輯頁與結果頁的版面照站上原本的寫法（cd-*、quiz-* 這些 class 都是 site.css／dip-pixel.css 的），只動「收進唱片櫃」那一排。 */
(function (H) {
  'use strict';
  const { $, $$, esc, px, P, wide, calm, cut, GENRE } = H, body = document.body, S = H.state;
  px.add('nine', 'kkk.kkk.kkk|k.k.k.k.k.k|kkk.kkk.kkk|...........|kkk.kkk.kkk|k.k.k.k.k.k|kkk.kkk.kkk|...........|kkk.kkk.kkk|k.k.k.k.k.k|kkk.kkk.kkk');
  px.add('ask', 'kkkkkkkkkkk|k.........k|k...kkk...k|k..k...k..k|k......k..k|k.....k...k|k....k....k|k.........k|k....k....k|k.........k|kkkkkkkkkkk');
  /* 這張從哪裡點進來的：收進唱片櫃時側標寫的就是這個來源，不是從專輯頁收的都算「自己搜尋」。
     按鈕上有 data-src 的照它，不然看當時在哪一頁；抽卡紀錄照那一筆當初怎麼抽到的 */
  const via = new Map();
  function from(x, b) {
    if (typeof b === 'string') return b; const o = H.here().base, e = b && b.dataset ? b : null; if (e && e.dataset.src) return e.dataset.src; if (e && e.closest('.cd-similar')) return 'shop';
    if (o.id === 'history') { const f = document.activeElement, d = (f && f.closest(`.mi-d[data-id="${x.id}"]`)) || $(`.mi-d[data-id="${x.id}"]`, o.el), k = d && $('[data-src]', d); if (k) return k.dataset.src; }
    return o.id === 'want' ? 'want' : 'search';
  }

  // ══ 收進唱片櫃、想要 ══
  /* 一排兩顆：沒收過是米白主鈕，收過的變成「在你的唱片櫃」，右邊是櫃子裡那一段書背，這張露出頭一格。
     手機上先貼在螢幕底部，捲到它原本的位置（四顆串流鈕下面）就停在那裡。 */
  function slot(x) {      // 這張前後的書背。金色那條是它自己
    const i = H.items.indexOf(x), a = Math.max(0, i - 3), near = H.items.slice(a, a + 60).map(y => (y === x ? { ...y, no: 1e9 } : y));
    return `<span class="ed-slot" aria-hidden="true">${H.spines(near, { pitch: 6, max: 60 }).replace(`<g data-s="${x.id}"`, `<g class="me" data-s="${x.id}"`)}</span>`;
  }
  function act(x) {
    const in_ = H.has(x), w = H.want.includes(x);
    return `<div class="ed-act is-page" data-ed="${x.id}" data-from="${via.get(x.id) || 'search'}">
${in_ ? `<button type="button" class="btn ed-had" data-act="ed-go" data-arg="${x.id}" aria-label="在你的唱片櫃，第 ${x.no} 張，打開它">${px('ok')}<span>在你的唱片櫃</span>${slot(x)}</button>` : H.btn(`${px('plus')}<span>收進唱片櫃</span>`, `data-act="ed-in" data-arg="${x.id}"`, 'btn-k ed-in')}
<button type="button" class="btn ed-want" data-act="ed-want" data-arg="${x.id}" aria-pressed="${w}" aria-label="想要《${esc(x.album)}》">${px(w ? 'heart' : 'heart0')}<span>想要</span></button></div>`;
  }
  const acts = x => $$(`.ed-act[data-ed="${x.id}"]`);
  function redo(x) { acts(x).forEach(b => { const f = b.contains(document.activeElement), stuck = b.classList.contains('is-stuck'), t = document.createElement('div'); t.innerHTML = act(x); const n = t.firstChild; n.classList.toggle('is-stuck', stuck); b.replaceWith(n); if (f) n.firstElementChild.focus({ preventScroll: true }); }); hug(); }

  // 收的那一刻，約 400ms：唱片從封面下緣滑下來、沉進按鈕裡的櫃子，書背讓位，側標由上往下包上封面
  function take(x, b) {
    const box = b.closest('.ed-act'), host = b.closest('[data-host]'), cv = $('.cv', host), r = cv.getBoundingClientRect(), key = !!document.activeElement && box.contains(document.activeElement);
    if (!H.collect(x, box.dataset.from, { wait: calm.matches ? 0 : 420 })) return; redo(x);      // 收的規矩、那句話都走共用的；滿了會被擋下來
    const now = acts(x).find(e => host.contains(e)), to = now.firstElementChild, me = $('.me', now), obi = $('.lp-obi', host); if (key) to.focus({ preventScroll: true });
    now.classList.add('is-going'); setTimeout(() => now.classList.remove('is-going'), 700);
    obi.innerHTML = H.obi({ text: '剛收的', no: x.no });
    if (!calm.matches) {
      const R = to.getBoundingClientRect(), g = me && me.getBoundingClientRect(), z = 48, mid = g && g.width ? g.left + 3 : R.left + 40, end = R.bottom - 2, top = Math.round(Math.max(0, Math.min(R.top - 120, Math.max(r.bottom - z, R.top - 300)))), f = document.createElement('div');
      f.className = 'ed-fly'; f.style.cssText = `left:${Math.round(Math.max(R.left + 4, mid - z / 2))}px;top:${top}px;height:${Math.round(end - top)}px`; f.innerHTML = H.cover(x, 60, { eager: true }); body.append(f);
      f.firstChild.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${Math.round(end - top)}px)` }], { duration: 260, easing: 'steps(9, end)', fill: 'both' }).finished.then(() => f.remove(), () => f.remove());
    }
  }
  H.action('ed-in', (x, b) => { if (!H.has(x)) take(x, b); });
  H.action('ed-go', x => H.go('open/' + x.no));
  H.action('ed-want', x => {
    const i = H.want.indexOf(x); if (i < 0) { x.wantAt = Date.now(); H.want.unshift(x); } else H.want.splice(i, 1); redo(x); acts(x).forEach(e => { const b = $('.ed-want', e); if (i < 0) { b.classList.add('is-hot'); setTimeout(() => b.classList.remove('is-hot'), 400); } b.focus({ preventScroll: true }); });
    H.emit('change', { quiet: true }); H.toast(i < 0 ? (x.price ? '放進想要清單了，店裡現在就有。' : '放進想要清單了，店裡有貨會亮紅點。') : '從想要清單拿掉了。', i < 0 ? { act: '去看', fn: () => H.go('want') } : {});
  });
  // 手機：還沒捲到它原本的位置時貼著底，上面多一條線；提示條讓開它的高度
  let tail0 = null; const seen = new IntersectionObserver(a => a.forEach(e => { const b = e.target.previousElementSibling; if (b) b.classList.toggle('is-stuck', !e.isIntersecting && e.boundingClientRect.top > 0); hug(); }));
  const hug = () => { const b = solo() && $('.ed-act.is-page', H.here().base.el); H.dock('edge', b && !wide.matches && b.classList.contains('is-stuck') ? b.offsetHeight : 0); };
  const watch = el => { if (tail0) seen.unobserve(tail0); tail0 = $('.ed-end', el); if (tail0) seen.observe(tail0); };

  // ══ 專輯頁 ══
  const solo = () => !!(H.here().base || {}).solo;
  function streams(x) {      // 探索的地方四顆都在：沒有的灰色，YT Music 一律搜得到（跟站上現在一樣）
    const q = encodeURIComponent(`${x.artist} ${x.album}`);
    return `<div class="streaming-btns">${[['Apple Music', x.apple], ['Spotify', x.spotify], ['YT Music', x.yt || 'https://music.youtube.com/search?q=' + q], ['Bandcamp', x.bandcamp]].map(([n, u]) => (u ? `<a class="streaming-btn" href="${esc(u)}" target="_blank" rel="noopener" data-out>${n}</a>` : `<a class="streaming-btn" disabled aria-disabled="true">${n}</a>`)).join('')}</div>`;
  }
  const shop = [...H.items, ...H.want].filter(x => x.price);
  function inShop(x) {      // 店裡同曲風的：跟站上同一種小卡
    const a = shop.filter(y => y !== x && y.genres.some(g => x.genres.includes(g))).slice(0, 6); if (!a.length) return '';
    return `<div class="cd-similar"><h3 class="sec-label">店裡同曲風的</h3><div class="shelf-row shelf-near" data-scroll>${a.map(y => `<a class="rc" href="#album/${y.id}" data-act="album" data-arg="${y.id}"><span class="rc-cover"><i class="rc-blank">${esc(y.album)}</i><img src="${esc(y.coverS || y.cover)}" alt="" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()"><span class="price-tag">${H.nt(y.price)}</span></span><span class="rc-artist">${esc(y.artist)}</span><span class="rc-album">${esc(y.album)}</span></a>`).join('')}</div></div>`;
  }
  const who = (x, cls) => `<div class="${cls}"><button type="button" class="artist-intro-btn" data-act="artist" data-arg="${x.id}">${esc(x.artist)} ›</button></div>`;
  const spk = '<button type="button" class="ed-spk" data-spk aria-pressed="true" aria-label="打開專輯頁就放 30 秒：開"></button>';
  const listenBtn = x => (x.preview ? `<button type="button" class="ed-play" data-act="ed-play" data-arg="${x.id}"></button>` : '');
  const buy = x => (x.price ? `<div class="cd-buy"><div class="cd-price">${H.nt(x.price)}</div><div class="cd-where">在水星藝大書店架上</div></div>` : '');
  // 收過的那張，側標寫收的日子與號碼；剛收的寫「剛收的」
  const mine = x => (!H.has(x) ? '' : H.obi(x.fresh ? { text: '剛收的', no: x.no } : { text: `${H.zh(x.t.m)}月${H.zh(x.t.d)}日收的`, no: x.no }));
  const pic = (x, cls) => `<div class="${cls} ed-cv${H.APEX[x.tier] ? ' rarity-' + x.tier : ''}">${H.cover(x, 560, { eager: true })}<span class="lp-obi">${mine(x)}</span></div>`;

  const hush = x => { if (P.x && P.x !== x) H.stop(); };      // 打開另一張，正在放的就停：這一頁沒有唱盤機，不然聲音會找不到從哪來
  function album(el, x) {
    hush(x);
    el.innerHTML = `<div class="ed-al" data-host><div class="cd-bar"><button type="button" class="panel-back" data-act="ed-back">← 返回</button><span class="bar-slot"></span>${spk}<button type="button" class="cd-share" data-act="share">分享</button></div>
<div class="cd-body"><div class="cd-main"><div class="cd-gallery">${pic(x, 'cd-photos-wrap')}</div><div class="cd-info">
${who(x, 'cd-artist')}<h1 class="cd-album">${esc(x.album)}</h1><div class="cd-meta">${x.year}・${x.genres.map(g => GENRE[g]).join('、')}</div>${buy(x)}
<div class="cd-stars">${H.stars(x)}</div>${listenBtn(x)}${x.desc ? `<div class="cd-desc">${esc(x.desc)}</div>` : ''}<div class="cd-streaming">${streams(x)}</div>
${act(x)}<i class="ed-end"></i>${inShop(x)}</div></div></div></div>`; watch(el); tell();
  }
  function drawn(el, x, mine) {      // 抽到的那一頁：跟專輯頁同一排，只是下面多了分享結果、再一張。mine：從「照我的唱片櫃猜你喜歡」過來的
    hush(x); via.set(x.id, mine ? 'artist' : 'random');
    el.innerHTML = `<div class="ed-al ed-dr" data-host><div class="quiz-topbar"><button type="button" class="game-back-btn" data-act="ed-back">← ${mine ? '返回' : '歌荒救星'}</button><div class="game-top-slot">${spk}<button type="button" class="ed-log" data-act="ed-log">註冊 / 登入</button></div></div>
<div class="quiz-result"><div class="quiz-result-label">為你挖出的那張</div>${pic(x, 'ed-rc')}
${who(x, 'quiz-result-artist')}<h1 class="quiz-result-album">${esc(x.album)}</h1><div class="quiz-result-year">${x.year}</div>${H.stars(x)}${listenBtn(x)}
${x.desc ? `<div class="quiz-result-reason">${esc(x.desc)}</div>` : ''}${streams(x)}${act(x)}<i class="ed-end"></i>
<button type="button" class="quiz-share-btn" data-act="share">分享結果</button><button type="button" class="quiz-another-btn" data-act="ed-more">再一張（3）</button>${inShop(x)}</div></div>`; watch(el); tell();
  }
  H.action('ed-back', () => H.back()); H.action('ed-log', () => { H.toast('接到站上的登入。'); });
  H.action('ed-more', () => { const e = H.here().base.el, id = $('.ed-act', e).dataset.ed, g = G.out.length && H.here().arg, a = g ? G.out : H.next.filter(x => x.preview && !H.has(x)), i = a.findIndex(x => x.id === id); H.stop(); drawn(e, a[(i + 1) % a.length], !!g); scrollTo(0, 0); });
  H.action('album', (x, b) => { if (x && x.id) { via.set(x.id, from(x, b)); H.go('album/' + x.id); } });
  // 在這幾頁放歌：不叫唱盤機出來，按鈕自己走 30 格（跟站上專輯頁的試聽一樣就地放）
  H.action('ed-play', x => { if (P.x === x && P.st && P.st !== 'end') H.stop(); else H.play(x, { queue: [x] }); });
  function tell() {
    $$('.ed-play').forEach(b => { const on = P.x && P.x.id === b.dataset.arg && P.st && P.st !== 'end', s = on && P.st === 'on' ? Math.min(30, Math.floor(H.time()) + 1) : 0; b.classList.toggle('is-on', !!on);
      b.innerHTML = on ? `${px('stop')}<span>${P.ask ? '點一下開聲音' : P.st === 'load' ? '載入中' : '停'}</span><i class="ed-bar" style="--s:${s}"></i><small>${s}／30 秒</small>` : `${px('play')}<span>放 30 秒</span>`; });
  }
  H.on('play', tell); H.on('tick', tell);
  document.addEventListener('click', e => { if (e.target.closest('[data-out]')) H.stop(); const k = e.target.closest('[data-spk]'); if (k) { const y = k.getAttribute('aria-pressed') !== 'true'; k.setAttribute('aria-pressed', y); k.setAttribute('aria-label', '打開專輯頁就放 30 秒：' + (y ? '開' : '關')); } });
  H.on('route', hug);

  const TEEN = H.get('1mucjkh'), SEASON = H.get(96), WELCH = H.get('1mep9lb');
  const plain = () => { const i = H.want.indexOf(TEEN); if (i >= 0) H.want.splice(i, 1); };      // 示範「還沒收、也還沒想要」的樣子
  const one = o => H.screen({ tab: '', solo: true, leave: H.stop, ...o });      // 這幾頁不要頂欄、導覽、唱盤機
  one({ id: 'album', title: '專輯頁：還沒收', enter(el, a, o) { if (o.fresh && !a) plain(); album(el, H.get(a) || TEEN); } });
  one({ id: 'collect', title: '專輯頁：收進去那一刻', enter(el, a, o) { if (o.fresh) plain(); album(el, TEEN); if (o.fresh) setTimeout(() => { const b = $('.ed-in', el); if (b && !el.hidden) b.click(); }, 900); } });
  one({ id: 'had', title: '專輯頁：已經收了', enter(el) { album(el, SEASON); } });
  one({ id: 'drawn', title: '抽到的那一頁', enter(el, a) { drawn(el, H.get(a) || WELCH, !!a); } });

  // ══ 唱片櫃最下面那一段：接在「第 101 張還空著」後面 ══
  // 跟最上面的工具表同一個框，一頭一尾。唱片櫃重畫不會動到這一段，它自己跟著篩選換字。段頭寫的是現在看的是什麼
  const ROWS = { guess: ['ask', '照我的唱片櫃猜你喜歡'], nine: ['nine', '做成九宮格'], out: ['export', '匯出'] };
  function foot() {
    const host = H.slot('shelf-end'); if (!host) return; const a = H.list(), n = a.length;
    if (!n || !H.items.length) { host.innerHTML = ''; return; }
    const row = (k, sub) => `<button type="button" data-act="ed-${k}">${px(ROWS[k][0])}<span><b>${ROWS[k][1]}</b><small>${sub}</small></span>${px('right')}</button>`;
    H.keep(() => { host.innerHTML = `<section class="ed-tail">${H.secLabel(H.filtered() ? esc(cut(H.facet(), 28)) : '全部', a, { max: 200, pitch: 4 })}<div class="ed-tb">${row('guess', '照你收的，猜你還會喜歡什麼')}${row('nine', n < 9 ? '挑幾張封面，存成一張圖' : '挑九張封面，存成一張圖')}${row('out', '整櫃存成一個檔案帶走')}</div></section>`; }); H.emit('painted', host);
  }
  H.on('change', o => { if (!o || !o.quiet) foot(); }); H.on('route', o => { if (o.base.id === 'shelf') foot(); });
  H.action('ed-guess', () => { G.g = ''; H.go('guess'); }); H.action('ed-nine', () => { N.sel = null; H.go('nine'); }); H.action('ed-out', () => H.go('export'));
  H.screen({ id: 'tail', title: '唱片櫃最下面', over: 'shelf', enter(el, a, o) { if (!o.fresh) return; let n = 0; const R = document.documentElement, down = () => { if (H.here().screen.id !== 'tail') return; const ok = $('.recs .lp-next', el); scrollTo(0, n % 2 && !ok ? R.scrollHeight - 4200 : R.scrollHeight); if (n++ < 20 && !(ok && n > 8)) setTimeout(down, 70); }; down(); } });      // 一批一批接完才到得了底

  // ══ 照我的唱片櫃猜你喜歡 ══
  /* 接到站上現成的「猜你喜歡」：那邊本來就是選一類、選三位藝人。這一頁先照你的唱片櫃把三位填好，可以換；猜哪一張是那邊的事，這裡不猜也不寫理由。
     三位怎麼來：同一類裡，收過最多張的在前，一樣多的看誰最近收。那邊認得的人才帶得過去（data/guess-names.json），
     湊不滿三位就先填有的，剩下的自己選。一打開先停在哪一類：排第一的那位是哪一類就哪一類；唱片櫃正篩著曲風就照它。 */
  const G = { g: '', at: 2, set: [], from: 0, out: [], skip: null }, GS = Object.keys(GENRE), gName = g => (g === 'world' ? '世界音樂' : GENRE[g]); let names = null, gBox = null;
  const loadNames = () => (names ? Promise.resolve(names) : fetch('/data/guess-names.json').then(r => r.json()).then(j => (names = j)));
  const knows = (g, a) => !names || (names.names[g] || []).includes(a) || !!(names.same[g] || {})[a];      // 名單拿不到就當作都認得，還是能選
  function people(g) {
    const m = new Map(); H.items.forEach(x => { if (!x.genres.includes(g) || (G.skip && x.no === G.skip) || !knows(g, x.artist)) return; const p = m.get(x.artist) || { a: x.artist, xs: [], n: 0 }; p.xs.push(x); p.n += x.count || 1; m.set(x.artist, p); });
    return [...m.values()].sort((p, q) => q.n - p.n);
  }
  const also = g => { const ps = people(g), m = new Map(); H.items.forEach(x => { if (names && !(G.skip && x.no === G.skip) && !m.has(x.artist) && knows(g, x.artist) && !ps.some(p => p.a === x.artist)) m.set(x.artist, { a: x.artist, xs: [x], n: 1 }); }); return [...m.values()]; };      // 收的那張是別的曲風，但這一類的名單裡也有他：不自動帶，可以自己換進來
  const whose = a => H.items.filter(x => x.artist === a), lineOf = a => (names && (names.line[G.g] || {})[a]) || gName(G.g);
  function fill(g) { G.g = g; G.set = people(g).slice(0, 3).map(p => p.a); while (G.set.length < 3) G.set.push(''); const i = G.set.indexOf(''); G.at = i < 0 ? 2 : i; G.from = 0; }
  const NO = ['一', '兩', '三'], left = () => G.set.filter(a => !a).length;
  function slotOf(a, i) {
    const xs = a ? whose(a) : [], x = xs[0], on = G.at === i;
    return `<button type="button" class="ed-s${on ? ' is-on' : ''}" data-gs="${i}" aria-pressed="${on}" aria-label="第 ${i + 1} 位：${a ? esc(a) : '還沒選'}"><span class="ed-sc">${x ? H.cover(x, 180, { eager: true }) : `<i>${a ? px('artist', 56) : px('plus')}</i>`}</span><b>${a ? esc(a) : '再選一位'}</b>${a ? `<small>${xs.length > 1 ? `收了 ${xs.length} 張` : x ? esc(x.album) : esc(lineOf(a))}</small>` : ''}</button>`;
  }
  function paintGuess() {
    if (!gBox) return; const ps = people(G.g), rest = [...ps, ...also(G.g)].filter(p => !G.set.includes(p.a)), k = left(), top = ps.slice(0, 3).every((p, i) => p.a === G.set[i]), all = ((names && names.names[G.g]) || []).filter(a => !G.set.includes(a) && !whose(a).length), more = all.length > 12 ? Array.from({ length: 12 }, (_, i) => all[(G.from + i) % Math.min(all.length, 96)]) : all;
    H.keep(() => {
      $('.ed-gg', gBox).innerHTML = GS.map(g => [g, people(g).length]).filter(([, n]) => n).map(([g, n]) => `<button type="button" data-gg="${g}" aria-pressed="${g === G.g}">${GENRE[g]}<small>${n}</small></button>`).join('');
      $('.ed-gw', gBox).innerHTML = `${H.secLabel(k === 3 ? '選三位' : k ? `先填好${NO[2 - k]}位` : top ? '你最常收的三位' : '要帶去的三位')}<div class="ed-ss" role="group" aria-label="要帶進去的三位">${G.set.map(slotOf).join('')}</div><p class="ed-say" aria-live="polite"><span>${k ? `還差${NO[k - 1]}位，從${wide.matches ? '右' : '下'}面選。` : `點${wide.matches ? '右' : '下'}面的人，換掉第${'一二三'[G.at]}位。`}</span></p>`;
      $('.ed-nr', gBox).innerHTML = `${rest.length ? `${H.secLabel(`你收的其他${gName(G.g)}`, rest.length, { unit: '位' })}<div class="ed-ps">${rest.map(p => `<button type="button" class="ed-w" data-gp="${esc(p.a)}">${H.cover(p.xs[0], 90)}<b>${esc(p.a)}</b></button>`).join('')}</div>` : ''}${more.length ? `${H.secLabel('你還沒收過的')}<div class="ed-ns">${more.map(a => `<button type="button" data-gp="${esc(a)}"><b>${esc(a)}</b><small>${esc(lineOf(a))}</small></button>`).join('')}</div>${all.length > 12 ? `<button type="button" class="lnk ed-nm" data-gm><span>換一批</span></button>` : ''}` : ''}`;
    });
    const b = $('[data-act="ed-go-guess"]', gBox); b.disabled = k > 0; b.textContent = k ? `還差 ${k} 位` : '去猜你喜歡';
  }
  async function toGuess() {      // 設計稿沒有接真的演算法：同一類、年代近的挑一張給店主看接過去的樣子
    const g = G.g, ys = G.set.flatMap(whose).map(x => x.year).filter(Boolean), mid = ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 1980, all = [...H.next, ...H.want, ...(H.sample ? await H.sample() : [])].map(H.know), key = new Set();
    G.out = all.filter(x => !H.has(x) && !G.set.includes(x.artist) && x.genres.includes(g) && !key.has(x.id) && key.add(x.id)).map(x => ({ x, s: (x.genres[0] === g ? 0 : 30) + Math.abs(x.year - mid) + (x.desc ? 0 : 60) })).sort((a, b) => a.s - b.s).slice(0, 4).map(r => r.x); if (!G.out.length) G.out = H.next.slice(0, 4);
    H.go('drawn/' + G.out[0].id);
  }
  H.action('ed-go-guess', toGuess);
  function openGuess() {
    const h = H.page({ title: '照我的唱片櫃猜你喜歡', cls: 'ed-np ed-gp', html: '<div class="ed-nb"><div class="ed-gg" role="group" aria-label="從哪一類猜"></div><div class="ed-nl ed-gw"><i class="spinner"></i></div><div class="ed-nr"></div></div>', foot: H.btn('去猜你喜歡', 'data-act="ed-go-guess" disabled', 'btn-k'), onClose() { gBox = null; } }); gBox = h.box;
    gBox.addEventListener('click', e => {
      const t = k => e.target.closest(`[data-${k}]`), g = t('gg'), s = t('gs'), p = t('gp'); if (g) { fill(g.dataset.gg); gBox.querySelector('.ed-nr').scrollTop = 0; } else if (s) G.at = +s.dataset.gs; else if (t('gm')) G.from = (G.from + 12) % 96; else if (!p) return;
      if (p) { const i = G.at, key = gBox.contains(document.activeElement) && !e.detail; G.set[i] = p.dataset.gp; const n = G.set.indexOf(''); G.at = n < 0 ? i : n; paintGuess(); const c = $(`[data-gs="${i}"]`, gBox); c.classList.add('is-new'); setTimeout(() => c.classList.remove('is-new'), 400); if (key) c.focus(); } else paintGuess();
    });
    loadNames().catch(() => {}).then(() => { if (!gBox) return; if (!G.g) { const top = H.items.slice().sort((a, b) => (b.count || 1) - (a.count || 1)).find(x => knows(x.genres[0], x.artist)); fill(S.genre && people(S.genre).length ? S.genre : top ? top.genres[0] : 'rock'); } paintGuess(); });
  }
  H.screen({ id: 'guess', title: '照我的唱片櫃猜你喜歡', over: 'shelf', enter(el, a, o) { G.skip = null; if (o.fresh) G.g = ''; openGuess(); } });
  H.screen({ id: 'guess-one', title: '照我的唱片櫃猜：只對到一位', over: 'shelf', enter(el, a, o) { G.skip = 13; if (o.fresh) { G.g = 'classical'; loadNames().catch(() => {}).then(() => { fill('classical'); paintGuess(); }); } openGuess(); } });      // 示範：把第 13 張當作沒收，古典就只剩一位

  // ══ 九宮格 ══
  /* 九張封面加一條側標：封面是藝人的，側標是你的。排的時候是網頁，存的時候用畫布照同一個比例畫。
     不滿九張就排四張，不滿四張就一張，不留空格。限時動態那張上面多一排整櫃的書背（這九張露出頭）、下面多一份片名。 */
  const N = { sel: null, on: -1, kind: 'story', q: '', made: {} };
  const count = a => (a.length >= 9 ? 9 : a.length >= 4 ? 4 : 1), first = () => { const a = H.list().length ? H.list() : H.items; return a.slice(0, count(a)); };
  const most = () => { const c = {}; H.items.forEach(x => x.genres.forEach(g => { c[g] = (c[g] || 0) + 1; })); return GENRE[Object.keys(c).sort((a, b) => c[b] - c[a])[0]]; };
  const jacket = () => `<div class="ed-j" style="--n:${Math.sqrt(N.sel.length)}"><div class="ed-jo" aria-hidden="true"><b>我的唱片櫃</b><span>最常收${most()}</span><i>${H.items.length}<small>張</small></i></div><div class="ed-jg" role="group" aria-label="圖上的封面">${N.sel.map((x, i) => `<button type="button" class="ed-c${N.on === i ? ' is-on' : ''}" data-cell="${i}" aria-pressed="${N.on === i}" aria-label="第 ${i + 1} 格：${esc(x.album)}。按 Shift 加方向鍵換位置">${H.cover(x, 190, { eager: true })}</button>`).join('')}</div></div>`;
  const hitQ = x => { const k = H.norm(N.q); return !k || x.key.includes(k); };
  const pickSay = (x, i) => `${x.album}，${x.artist}${i >= 0 ? '，已經在第 ' + (i + 1) + ' 格' : ''}`;
  function shelfHtml() { const a = H.items.filter(hitQ); return a.length ? a.map(x => { const i = N.sel.indexOf(x); return `<button type="button" class="ed-p${i >= 0 ? ' is-in' : ''}" data-pick="${x.id}" aria-label="${esc(pickSay(x, i))}">${H.cover(x, 90)}<i>${i >= 0 ? i + 1 : ''}</i></button>`; }).join('') : `<p class="ed-no">唱片櫃裡沒有「${esc(N.q)}」。</p>`; }
  const marks = () => $$('[data-pick]', nine.box).forEach(b => { const x = H.get(b.dataset.pick), i = N.sel.indexOf(x), t = i >= 0 ? String(i + 1) : '', k = b.lastElementChild; if (k.textContent === t) return; k.textContent = t; b.classList.toggle('is-in', i >= 0); b.setAttribute('aria-label', pickSay(x, i)); });      // 只改號碼，封面不重載，焦點也留在剛按的那張
  const finder = () => `<div class="ed-fd">${H.input({ id: 'edq', icon: 'search', ph: `在 ${H.items.length} 張裡找…`, value: N.q, type: 'search', attr: 'enterkeyhint="search" aria-label="在唱片櫃裡找"' })}</div>`;
  let nine = null;
  function paintNine() { if (!nine) return; const f = document.activeElement && document.activeElement.dataset.cell; $('.ed-jw', nine.box).innerHTML = jacket(); if (f) $(`[data-cell="${f}"]`, nine.box)?.focus({ preventScroll: true }); const b = $('[data-act="ed-reset"]', nine.box); if (b) b.disabled = first().every((x, i) => x === N.sel[i]); if (!$('[data-pick]', nine.box) && !N.q) $('.ed-ps', nine.box).innerHTML = shelfHtml(); else marks(); say(); }
  function say() { $('.ed-say', nine.box).innerHTML = `<span>第 ${N.on + 1} 格《${esc(N.sel[N.on].album)}》</span><small>點${wide.matches ? '右' : '下'}面的封面換掉它，按住拖可以換位置。</small>`; }
  const swap = (i, j) => { if (i === j || j < 0 || j >= N.sel.length) return; [N.sel[i], N.sel[j]] = [N.sel[j], N.sel[i]]; N.made = {}; };
  function put(x) {      // 已經在圖上的就兩格對調：不想用拖的，也能換位置
    const i = N.on, j = N.sel.indexOf(x); if (j >= 0) swap(i, j); else { N.sel[i] = x; N.made = {}; }
    N.on = (i + 1) % N.sel.length; paintNine(); const c = $(`[data-cell="${i}"]`, nine.box); if (c) { c.classList.add('is-new'); setTimeout(() => c.classList.remove('is-new'), 400); }
  }
  function type(box) { const q = $('#edq', box); if (!q) return; let t = 0; const go = () => { clearTimeout(t); t = setTimeout(() => { N.q = q.value.trim(); $('.ed-ps', box).innerHTML = shelfHtml(); }, 120); }; q.addEventListener('input', e => { if (!e.isComposing) go(); }); q.addEventListener('compositionend', go);
    q.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); clearTimeout(t); N.q = q.value.trim(); $('.ed-ps', box).innerHTML = shelfHtml(); const b = $('[data-pick]', box); if (b) b.focus({ preventScroll: true }); }); }      // 按 Enter 就走到找到的第一張
  function openNine() {
    if (!N.sel || N.sel.some(x => !H.has(x))) N.sel = first(); N.on = Math.min(Math.max(N.on, 0), N.sel.length - 1); N.q = '';
    nine = H.page({ title: '做成九宮格', cls: 'ed-np', html: `<div class="ed-nb"><div class="ed-nl"><div class="ed-jw"></div><p class="ed-say" aria-live="polite"></p></div><div class="ed-nr">${finder()}<div class="ed-ps"></div></div></div>`, foot: H.btn(`放回最近${N.sel.length > 1 ? { 4: '四', 9: '九' }[N.sel.length] : '一'}張`, 'data-act="ed-reset"') + H.btn('做成圖', 'data-act="ed-make"', 'btn-k'), onClose() { nine = null; } });
    paintNine(); type(nine.box); drag(nine.box);
  }
  H.action('ed-reset', () => { N.sel = first(); N.made = {}; paintNine(); }); H.action('ed-make', () => H.go('nine-out'));
  document.addEventListener('click', e => {
    if (!nine) return; const c = e.target.closest('[data-cell]'), p = e.target.closest('[data-pick]');
    if (c) { N.on = +c.dataset.cell; paintNine(); } if (p) put(H.get(p.dataset.pick));
  });
  document.addEventListener('keydown', e => { const c = e.target.closest && e.target.closest('[data-cell]'), n = N.sel && Math.sqrt(N.sel.length), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key]; if (!c || !d) return; e.preventDefault(); const i = +c.dataset.cell, j = i + d; if (j < 0 || j >= N.sel.length || (Math.abs(d) === 1 && Math.floor(i / n) !== Math.floor(j / n))) return; if (e.shiftKey) { swap(i, j); N.on = j; paintNine(); } $(`[data-cell="${j}"]`, nine.box).focus(); });
  // 拖：按住一格拖到另一格，放開就對調；桌機也可以從右邊拖一張過來
  function drag(box) {
    let s = null; const over = e => { const t = document.elementsFromPoint(e.clientX, e.clientY).find(k => k.matches && k.matches('[data-cell]')); return t && box.contains(t) ? t : null; };
    box.addEventListener('pointerdown', e => { const b = e.target.closest('[data-cell]') || (e.pointerType === 'mouse' && e.target.closest('[data-pick]')); if (!b || e.button) return; s = { b, x: e.clientX, y: e.clientY, r: b.getBoundingClientRect(), g: null, to: null }; });
    box.addEventListener('dragstart', e => e.preventDefault());
    addEventListener('pointermove', e => {
      if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!s.g) { if (Math.hypot(dx, dy) < 8) return; s.g = document.createElement('div'); s.g.className = 'ed-gh'; const z = Math.max(72, Math.round(s.r.width * .86)); s.g.style.cssText = `width:${z}px;height:${z}px`; s.g.innerHTML = $('.cv', s.b).outerHTML; body.append(s.g); s.z = z; s.b.classList.add('is-up'); body.classList.add('ed-drag'); }
      s.g.style.transform = `translate(${Math.round((e.clientX - s.z / 2) / 2) * 2}px,${Math.round((e.clientY - s.z * .62) / 2) * 2}px)`; const t = over(e); if (t !== s.to) { if (s.to) s.to.classList.remove('is-to'); s.to = t && t !== s.b ? t : null; if (s.to) s.to.classList.add('is-to'); }
    });
    const end = e => { const d = s; s = null; if (!d) return; if (!d.g) { if (e.type === 'pointerup' && d.b.dataset.cell) { N.on = +d.b.dataset.cell; paintNine(); } return; } d.g.remove();      // 剛拖完一秒內，Chrome 不發 click，所以放開手指就算選
      body.classList.remove('ed-drag'); const no = k => { k.stopPropagation(); k.preventDefault(); }; addEventListener('click', no, { capture: true, once: true }); setTimeout(() => removeEventListener('click', no, true), 0);
      if (e.type === 'pointerup' && d.to) { const j = +d.to.dataset.cell; if (d.b.dataset.pick) { N.on = j; put(H.get(d.b.dataset.pick)); } else { swap(+d.b.dataset.cell, j); N.on = j; } } paintNine(); };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
  }

  // ── 畫成圖 ──
  // 字跟站上的內文同一套（思源黑體），只有招牌是原本的字樣
  const READ = getComputedStyle(document.documentElement).getPropertyValue('--read').trim() || "'Dip Sans', 'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei', sans-serif", F = n => `400 ${n}px ${READ}`, PAPER = '#e9e2c8', DARK = '#141210';
  const pull = u => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = u; setTimeout(no, 7000); });
  // Discogs、Bandcamp 的圖不准別的網站拿去畫，由本站的 /cover 代拿（跟現在的分享圖同一招）；都拿不到就畫黑底片名
  const face = x => { const u = x.cover || x.coverS; if (!u) return Promise.resolve(null); const a = /^https:\/\/(i\.discogs\.com|f4\.bcbits\.com)\//.test(u) ? ['/cover?u=' + encodeURIComponent(u)] : [u, u + (u.includes('?') ? '&' : '?') + 'px=1', x.coverS]; return a.filter(Boolean).reduce((p, v) => p.catch(() => pull(v)), Promise.reject()).catch(() => null); };
  const clip = (g, s, w) => { s = String(s); if (g.measureText(s).width <= w) return s; let a = [...s]; while (a.length > 1 && g.measureText(a.join('').trimEnd() + '⋯').width > w) a.pop(); return a.join('').trimEnd() + '⋯'; };
  function wrap(g, s, w, n) { const out = ['']; for (const t of String(s).split(/(?<=[\s\u3000-\u9fff])/)) { const l = out.length - 1; if (g.measureText(out[l] + t).width <= w || !out[l]) out[l] += t; else out.push(t); } return out.slice(0, n).map(l => clip(g, l.trim(), w)); }
  // 直排：一格一個字，字放在格子正中間（黑體的字身中線在基線上面 .38 個字高）
  const down = (g, s, x, y, size, step) => { g.font = F(size); [...s].forEach((c, i) => g.fillText(c, x, Math.round(y + (i + .5) * step + size * .38))); return y + [...s].length * step; };
  async function picture(kind) {
    const story = kind === 'story', W = 1080, Hh = story ? 1920 : 1080, sel = N.sel.slice(), n = Math.sqrt(sel.length), c = document.createElement('canvas'), g = c.getContext('2d'), all = sel.map(x => x.album + x.artist).join('') + '我的唱片櫃最常收張⋯0123456789 dipvinyl.tw' + most(); c.width = W; c.height = Hh;
    const [logo, ...im] = await Promise.all([pull('/logo-tc.png?v=4').catch(() => null), ...sel.map(face), document.fonts.load(F(36), all)]);      // 字型切成一百多塊，要先把用到的字都載進來才畫
    g.fillStyle = '#060609'; g.fillRect(0, 0, W, Hh);
    if (story) { let r = 7; const rnd = m => { r = (r * 16807) % 2147483647; return r % m; }; for (let i = 0; i < 150; i++) { const z = i % 3 ? 3 : 6, x = 150 + rnd(308) * 3, y = rnd(638) * 3; g.fillStyle = ['#7d7968', '#7d7968', '#86703a', '#4f5584', '#7f4a55'][rnd(5)]; if (y < 200 || (y > 1770 && x < 720)) g.fillRect(x, y, z, z); } }
    // 側標：整張圖的高度
    const O = 144, P0 = O - 12; g.fillStyle = PAPER; g.fillRect(0, 0, P0, Hh); g.fillStyle = '#b9ad85'; g.fillRect(P0, 0, 6, Hh); g.fillStyle = DARK; g.fillRect(P0 + 6, 0, 6, Hh);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const mid = P0 / 2, tag = '最常收' + most(); g.fillStyle = DARK;
    if (story) down(g, tag, mid, down(g, '我的唱片櫃', mid, 232, 96, 108) + 54, 48, 54); else down(g, tag, mid, down(g, '我的唱片櫃', mid, 42, 72, 84) + 42, 36, 42);
    const b = Hh - (story ? 300 : 252); g.fillRect(mid - 42, b, 84, 6); g.font = F(60); g.fillText(String(H.items.length), mid, b + 78); g.font = F(36); g.fillText('張', mid, b + 128);
    if (logo) { const t = document.createElement('canvas'), q = t.getContext('2d'); t.width = 108; t.height = 29; q.drawImage(logo, 0, 0, 108, 29); q.globalCompositeOperation = 'source-in'; q.fillStyle = DARK; q.fillRect(0, 0, 108, 29); g.drawImage(t, 12, Hh - (story ? 96 : 66)); }
    // 封面
    const gap = 6, z = (W - O - gap * (n - 1)) / n, y0 = story ? 350 : 0;
    sel.forEach((x, i) => {
      const px0 = O + (i % n) * (z + gap), py = y0 + Math.floor(i / n) * (z + gap), m = im[i]; g.save(); g.beginPath(); g.rect(px0, py, z, z); g.clip(); g.fillStyle = '#0d0f13'; g.fillRect(px0, py, z, z);
      if (m) { const k = Math.max(z / m.naturalWidth, z / m.naturalHeight), w = m.naturalWidth * k, h = m.naturalHeight * k; g.imageSmoothingQuality = 'high'; g.drawImage(m, px0 + (z - w) / 2, py + (z - h) / 2, w, h); }
      else { g.font = F(36); g.fillStyle = '#b5ab8a'; const l = wrap(g, x.album, z - 48, 5); l.forEach((t, k) => g.fillText(t, px0 + z / 2, py + z / 2 - l.length * 24 + k * 48 + 38)); g.strokeStyle = '#8a7a55'; g.lineWidth = 6; g.strokeRect(px0 + 3, py + 3, z - 6, z - 6); } g.restore();
    });
    // 整櫃的書背站成一排，圖上這幾張露出頭；後面虛線拉到底，跟站上的段頭一樣
    const L = O + 36, R = W - 36, rack = (base, r, tall) => {
      const a = H.items, p = Math.max(3, Math.min(18, Math.floor((r - L) / a.length))), m = Math.min(a.length, Math.floor((r - L) / p)), w = Math.max(2, p - 2), e = Math.max(1, Math.floor(w / 3));
      a.slice(0, m).forEach((x, i) => { const h = sel.includes(x) ? tall : Math.round(tall / 2) + [...x.id].reduce((k, q) => k + q.charCodeAt(0), 0) % 3 * 6, [f, d] = H.tone(x.spine); g.fillStyle = f; g.fillRect(L + i * p, base - h, w, h); g.fillStyle = d; g.fillRect(L + i * p + w - e, base - h, e, h); });
      g.fillStyle = '#5f5439'; for (let k = Math.ceil((L + m * p + 12) / 12) * 12; k < r - 5; k += 12) g.fillRect(k, base - 6, 6, 6);
    };
    if (story) {
      rack(y0 - 24, R, 96); const lh = 48, ly = y0 + (W - O) + 78; g.font = F(36);
      sel.forEach((x, i) => {      // 片名先放，藝人用剩下的寬度，兩邊站在同一條基線上
        const yy = ly + i * lh; g.fillStyle = H.tone(x.spine)[0]; g.fillRect(L, yy - 30, 12, 36); const room = R - L - 30 - 72, t = clip(g, x.album, room - Math.min(240, g.measureText(x.artist).width)), tw = g.measureText(t).width, who = clip(g, x.artist, room - tw), ww = g.measureText(who).width;
        g.textAlign = 'right'; g.fillStyle = '#b5ab8a'; g.fillText(who, R, yy); g.textAlign = 'left'; g.fillStyle = '#fff3c8'; g.fillText(t, L + 30, yy); g.fillStyle = '#5f5439'; for (let k = Math.ceil((L + 30 + tw + 18) / 12) * 12; k < R - ww - 24; k += 12) g.fillRect(k, yy - 6, 6, 6);
      });
      g.textAlign = 'right'; g.fillStyle = '#b5ab8a'; g.fillText('dipvinyl.tw', R, Hh - 72);
    } else { g.font = F(36); const w = g.measureText('dipvinyl.tw').width; rack(Hh - 36, R - w - 24, 78); g.textAlign = 'right'; g.fillStyle = '#b5ab8a'; g.fillText('dipvinyl.tw', R, Hh - 36); }
    const blob = await new Promise(ok => c.toBlob(ok, 'image/png')); return { blob, url: URL.createObjectURL(blob), w: W, h: Hh, miss: im.slice(0, sel.length).filter(v => !v).length };
  }
  const KIND = { story: ['限時動態', '1080×1920'], post: ['貼文', '1080×1080'] }, name = k => `我的唱片櫃-${KIND[k][0]}.png`;
  let outBox = null;
  async function openOut() {
    if (!N.sel) N.sel = first(); const two = wide.matches; outBox = H.page({ title: '做好了', cls: 'ed-op', html: `<div class="ed-ob">${two ? '' : H.seg(Object.entries(KIND).map(([k, v]) => [k, v[0]]), N.kind, k => `data-act="ed-kind" data-arg="${k}"`)}<div class="ed-os">${(two ? Object.keys(KIND) : [0]).map(k => `<figure class="ed-o" ${k ? `data-k="${k}"` : ''}><div class="ed-oi"></div><figcaption aria-live="polite"></figcaption></figure>`).join('')}</div></div>`, foot: H.btn(`${px('share')}傳出去`, 'data-act="ed-send"') + H.btn('存成圖', 'data-act="ed-save"', 'btn-k'), onClose() { outBox = null; } }); await show();
  }
  async function show() {
    const h = outBox, two = wide.matches; for (const f of $$('.ed-o', h.box)) { const k = f.dataset.k || N.kind, v = KIND[k], box = $('.ed-oi', f); f.classList.toggle('is-on', k === N.kind); box.className = 'ed-oi is-' + k; if (!N.made[k]) { box.innerHTML = '<i class="spinner"></i>'; N.made[k] = await picture(k); } if (outBox !== h) return; if (!two && k !== N.kind) return; const m = N.made[k];
      box.innerHTML = two ? `<button type="button" data-act="ed-kind" data-arg="${k}" aria-pressed="${k === N.kind}" aria-label="選${v[0]}這張"><img src="${m.url}" alt="${v[0]}：九張封面與你的側標"></button>` : `<img src="${m.url}" alt="${v[0]}：九張封面與你的側標">`; $('figcaption', f).innerHTML = (two ? `${v[0]}<small>${v[1]}</small>` : v[1]) + (m.miss ? `<span class="ed-miss">有 ${m.miss} 張的封面抓不到，先印片名。</span>` : ''); }
  }
  H.action('ed-kind', k => { N.kind = k; $$('[data-act="ed-kind"]', outBox.box).forEach(b => b.setAttribute('aria-pressed', b.dataset.arg === k)); show(); });
  const save = () => { const m = N.made[N.kind]; if (!m) return false; const a = document.createElement('a'); a.href = m.url; a.download = name(N.kind); a.click(); return true; };
  H.action('ed-save', () => { if (save()) H.toast(`${KIND[N.kind][0]}那張存好了。`); });
  H.action('ed-send', async () => { const m = N.made[N.kind]; if (!m) return; const f = new File([m.blob], name(N.kind), { type: 'image/png' }); try { if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); else if (save()) H.toast('這台不能直接傳，圖先存下來了。'); } catch (e) { if (e.name !== 'AbortError') H.toast('沒傳出去，先存成圖再傳。'); } });
  const over = o => H.screen({ over: 'shelf', ...o });
  over({ id: 'nine', title: '九宮格：挑九張', enter(el, a, o) { if (o.fresh) { N.sel = null; N.on = 0; N.made = {}; } openNine(); } });
  over({ id: 'nine-pick', title: '九宮格：換一張、拖著換位置', enter(el, a, o) { if (o.fresh) { N.sel = null; N.made = {}; N.on = 4; } openNine(); if (o.fresh) setTimeout(() => { const x = H.items[16]; if (!nine || !x) return; put(x); swap(0, 8); N.on = 5; paintNine(); }, 400); } });
  over({ id: 'nine-out', title: '九宮格：做好的圖', enter(el, a, o) { if (o.fresh) { N.sel = null; N.made = {}; N.kind = 'story'; } openOut(); } });

  // ══ 導覽上的到貨紅點 ══
  // 點本身、什麼時候熄，都是共用的 H.dot 在管
  // 紅點要在別的頁面看得到才有用，所以拿首頁示範。首頁照站上現在的樣子（白底），這裡只擺靜態的
  const WAYS = [['tune', '頻率<wbr>光譜', '不分類型，<wbr>以光譜的方式<wbr>探索音樂。'], ['quiz', '心情<wbr>選歌', '回答幾個問題，<br>讓心情帶你<br>找到一張專屬於你的唱片。'], ['genre', '類型<wbr>挑片', '從大類一路選到<wbr>細分類型，<wbr>挖出適合你的唱片。'], ['artist', '猜你<wbr>喜歡', '選個領域，<wbr>挑三位藝人<wbr>猜出你會喜歡的。'], ['random', '直接<wbr>來一張', '不想選？<wbr>隨機抽一張<wbr>你沒聽過的。']];
  const navOn = id => $$('.site-nav .nav-item').forEach(a => { const on = a.dataset.nav === id; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  let own = '';
  const battle = v => { const b = $('.site-nav [data-hubico="battle"]'); if (!b) return; if (v) { own = own || b.innerHTML; b.innerHTML = window.DipNav.icon('battle', 32); } else if (own) b.innerHTML = own; b.classList.toggle('is-own', !v); };
  H.screen({ id: 'arrive', title: '導覽：想要的到貨了', tab: '', enter(el, a, o) {
    const shop = [...new Set([...H.want, ...H.items, ...H.next])].filter(x => x.price).slice(0, 12);
    el.innerHTML = `<div class="ed-home"><div class="ways-wrap"><section class="rescue"><div class="rescue-top"><h1>歌荒救星</h1><p>找一張來聽吧</p></div><div class="ways ways-big">${WAYS.map(([k, n, t]) => `<a class="way" href="/${k === 'tune' ? 'tune/' : '#' + k}"><span class="way-ico">${window.DipNav.icon(k, 56)}</span><b>${n}</b><small>${t}</small></a>`).join('')}</div></section>
<form class="as-bar" id="homeSearch" role="search" onsubmit="return false"><select aria-label="搜尋範圍"><option>全部</option><option>專輯</option><option>藝人</option></select><input type="search" aria-label="專輯名、藝人名或作曲家" placeholder="專輯、藝人或作曲家…" autocomplete="off"><button type="submit" class="as-go">搜尋</button></form></div>
<section class="home-shop"><div class="sec-head"><h2>店內挖寶</h2><span class="sec-note">目前於水星藝大書店寄售中</span><a class="sec-more" href="/records/">看全部</a></div><div class="shelf-row" data-scroll>${shop.map(x => `<a class="rc" href="/records/"><span class="rc-cover"><img src="${esc(x.coverS || x.cover)}" alt="" onerror="this.remove()"><span class="price-tag">${H.nt(x.price)}</span></span><span class="rc-artist">${esc(x.artist)}</span><span class="rc-album">${esc(x.album)}</span></a>`).join('')}</div></section></div>`;
    navOn('home'); battle(true); if (o.fresh) H.dot('want', '店裡有貨');
  }, leave() { navOn('collection'); battle(false); } });
  document.addEventListener('click', e => { const a = e.target.closest('.site-nav [data-nav="collection"]'); if (a && H.here().base.id === 'arrive') { e.preventDefault(); H.go('shelf'); } });
})(window.SHELF);

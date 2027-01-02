/* 還沒收的那一張：專輯頁（網址 #album/代號）。版面照站上原本的專輯頁（cd-* 這些 class 是 site.css／dip-pixel.css 的），只多「收進唱片櫃」那一排。
   開它的三種寫法都可以：<a href="#album/代號" data-act="album" data-arg="代號">、data-open="代號"（沒收的會走到這裡）、H.run('album', x)。
   收進去要記「從哪裡收的」，看按的是哪一顆：
     data-rid="抽卡紀錄那一筆的 id"　寫在鈕上，或同一列（article）裡有就算。來源照那一筆的玩法，drawId 與心情選歌那段話一起帶
     data-src="shop"　　　　　　　　寫在鈕上或外面那層都可以，值是 H.SRC 裡的鍵
   都沒寫就是「自己搜尋」。記在這一筆上一頁裡（history.state.ed），重新整理、按上一頁回來都還在。
   介紹、直連、店裡有沒有都是晚到的：跟打開一張同一套（H.pour／H.still），到了哪一塊只換那一塊。 */
(function (H) {
  'use strict';
  const { $, $$, esc, px, P, wide, calm, GENRE } = H, L = H.live, ST = L.ST, DP = window.DipPlayer, Cover = window.DipCover, sell = H.sell, page = document.scrollingElement, wait = ms => new Promise(ok => setTimeout(ok, ms));
  let el = null, x = null, code = '', via = {}, miss = '', goal = null, settled = false, job = 0, soon = 0;      // x：現在這張；還在找是 null。soon：這張找到了，只差等一下卡池檔。miss：'none' 找不到｜'off' 連不上
  const on = () => { const b = H.here().base; return !!el && !!b && b.id === 'album'; };

  // ── 從哪裡點進來的 ──
  let hit = null, next = null; document.addEventListener('click', e => { stay(); hit = e.target.closest('a,button'); setTimeout(() => { hit = null; }); }, true);      // 按的那顆：只在這一下裡算數
  function from() {
    const a = hit && hit.closest('article'), b = hit && (hit.closest('[data-rid]') || (a && $('[data-rid]', a))), o = hit && hit.closest('[data-src]');
    if (b) { const r = ST.draws.list().find(d => String(d.id) === b.dataset.rid); return { s: b.dataset.src || (r && r.type) || '', d: b.dataset.rid, n: r && r.type === 'quiz' ? r.reason || '' : '' }; }
    return { s: (o && o.dataset.src) || 'search' };
  }
  H.action('album', y => { if (!y || !y.id) return; next = from(); H.go('album/' + y.id); next = null; });
  const note = o => { try { history.replaceState({ ...(history.state || {}), ed: { ...via, ...o } }, ''); } catch (e) { /* 換得太快，瀏覽器不收就算了 */ } };
  function stay() { const h = H.here(); if (on() && x && h.screen.id === 'album' && h.arg === code) note({ top: H.topOf(page) }); }      // 捲到哪裡也記著：點去別張再按上一頁，停在原本看到的地方
  let nap = 0; addEventListener('scroll', () => { if (!on()) return; clearTimeout(nap); nap = setTimeout(stay, 300); }, { passive: true });

  // ── 各塊。沒有資料的整塊不放 ──
  const folk = new Map(), told = new Set(), box = k => `<span class="op-p" data-p="${k}"></span>`;
  const face = () => (x.cover || x.coverS || !(x.shop && x.shop.photos[0]) ? x : { id: x.id, album: x.album, tier: x.tier, cover: Cover.thumb(Cover.safe(x.shop.photos[0]), 600) });      // 沒有封面、店裡有照片的先擺照片。只在這裡用，不寫進唱片裡
  const pic = () => `<div class="cd-photos-wrap ed-cv${H.APEX[x.tier] ? ' rarity-' + x.tier : ''}" data-at="pic">${H.cover(face(), 560, { eager: true })}<span class="lp-obi" data-p="obi"></span></div>`;
  const obi = () => (!H.has(x) ? '' : H.obi({ text: x.fresh ? '剛收的' : x.t ? `${H.zh(x.t.m)}月${H.zh(x.t.d)}日收的` : '我的唱片櫃', no: x.no }));
  const who = () => `<div class="cd-artist" data-at="ar">${folk.get(x.artist) ? `<button type="button" class="artist-intro-btn" data-act="artist" data-arg="${x.id}" aria-haspopup="dialog">${esc(x.artist)} ›</button>` : esc(x.artist)}</div>`;
  const meta = () => { const a = [x.year || '', x.genres.map(g => GENRE[g]).filter(Boolean).join('、')].filter(Boolean); return a.length ? `<div class="cd-meta">${a.join('・')}</div>` : ''; };
  const buy = () => { if (!x.shop) return ''; const a = sell.what(x); return `<div class="cd-buy" data-at="buy"><div class="ed-by"><div class="cd-price">${sell.price(x)}</div>${sell.btn(x)}</div><div class="cd-where">${a ? `${a}<br>` : ''}<span role="status">${sell.where(x)}</span></div></div>`; };
  const stars = () => (H.rated(x) ? `<div class="cd-stars" data-at="st">${H.stars(x)}</div>` : '');
  const listen = () => (x.preview ? `<button type="button" class="ed-play" data-act="ed-play" data-arg="${x.id}" data-at="play"></button>` : '');
  const desc = () => (x.desc ? `<div class="cd-desc" data-at="de">${esc(x.desc)}</div>` : !told.has(x.id) && x.known ? '<div class="cd-desc" data-at="de" role="status" aria-label="正在拿介紹"><i class="op-wt"></i></div>' : '');
  const streams = () => `<div class="cd-streaming" data-at="ss"><div class="streaming-btns">${Object.keys(H.APPS).map(k => { const l = H.link(x, k), ok = l.direct || k === 'yt' || (!x.known && !l.other);      // 四顆都在：確定沒有的灰色，YT Music 一律搜得到。卡池裡沒有的唱片不知道有沒有，就給搜尋
    return ok ? `<a class="streaming-btn" href="${esc(l.href)}" target="_blank" rel="noopener" data-out ${k === 'apple' && l.direct && !x.apple ? `data-apple-artist="${esc(x.artist)}" data-apple-album="${esc(x.album)}"` : ''}>${H.APPS[k]}</a>` : `<a class="streaming-btn" disabled aria-disabled="true">${H.APPS[k]}</a>`; }).join('')}</div></div>`;
  const near = () => { const a = sell.near(x); return a.length ? `<div class="cd-similar" data-at="near"><h3 class="sec-label">店裡同曲風的</h3>${sell.row(a)}</div>` : ''; };
  // 沒收過是米白主鈕，收過的變成「在你的唱片櫃」，右邊是櫃子裡那一段書背，這張露出頭一格。手機上先貼在螢幕底部，捲到它原本的位置就停在那裡
  function slot() { const i = H.items.indexOf(x), a = Math.max(0, i - 3), b = H.items.slice(a, a + 60).map(y => (y === x ? { ...y, no: 1e9 } : y)); return `<span class="ed-slot" aria-hidden="true">${H.spines(b, { pitch: 6, max: 60 }).replace(`<g data-s="${x.id}"`, `<g class="me" data-s="${x.id}"`)}</span>`; }
  const act = () => (H.has(x) ? `<button type="button" class="btn ed-had" data-act="ed-go" data-arg="${x.id}" aria-label="在你的唱片櫃${x.no ? `，第 ${x.no} 張` : ''}，打開它">${px('ok')}<span>在你的唱片櫃</span>${slot()}</button>` : H.btn(`${px('plus')}<span>收進唱片櫃</span>`, `data-act="ed-in" data-arg="${x.id}"`, 'btn-k ed-in'));
  const PART = { pic, obi, who, meta, buy, stars, listen, desc, streams, act, near };

  const bar = () => `<div class="cd-bar"><button type="button" class="panel-back" data-act="ed-back">← 返回</button><span class="bar-slot"></span>${x ? `<button type="button" class="ed-spk" data-act="ed-spk"></button><button type="button" class="cd-share" data-act="share" data-arg="${x.id}">分享</button>` : ''}</div>`;
  const empty = () => `<div class="ed-no">${miss ? `<h1>${miss === 'off' ? '現在連不上。' : '找不到這張。'}</h1>${miss === 'off' ? H.btn('再試一次', 'data-act="ed-again"') : ''}${H.btn('回唱片櫃', 'data-act="ed-home"', 'btn-k')}` : '<p role="status">正在打開這張⋯</p>'}</div>`;
  function paint() {
    el.innerHTML = `<div class="ed-al" data-host>${bar()}<div class="cd-body">${x ? `<div class="cd-main"><div class="cd-gallery">${box('pic')}</div><div class="cd-info">${box('who')}<h1 class="cd-album">${esc(x.album)}</h1>${['meta', 'buy', 'stars', 'listen', 'desc', 'streams'].map(box).join('')}<div class="ed-act is-page">${box('act')}</div><i class="ed-end"></i>${box('near')}</div></div>` : empty()}</div></div>`;
    if (x) H.pour(el, PART); spk(); tell(); watch(); hug();
  }
  function refresh() {      // 有東西晚到了，或收了、拿掉了
    if (!on()) return; if (!x) { const y = soon !== job && H.get(code); if (y && y.id === code) show(y, job); return; }
    const a = $('.ed-act', el), f = a.contains(document.activeElement); H.keep(() => H.still(page, 60, () => H.pour(el, PART))); if (f && !a.contains(document.activeElement)) $('button', a).focus({ preventScroll: true }); tell(); hug();
  }

  // ── 開 ──
  async function enter(e, a, o) {
    const again = el && x && a === code && !next && $('.ed-act', el), st = (history.state && history.state.ed) || null, auto = !!next; el = e; via = next || st || { s: 'link' }; goal = st && !next ? st.top || 0 : 0; settled = false; if (next) note({ top: 0 });
    if (again) { goal = null; return refresh(); }      // 從上面那一層（打開一張）回來的：還是同一張，不要重畫
    const me = ++job; code = a || ''; x = null; miss = ''; if (!code) return setTimeout(() => { if (me === job && on()) H.go('shelf', { replace: true }); });
    let y = H.get(code); if (y && y.id !== code) y = null; if (y && (y.known || L.bin)) return show(y, me, auto);
    if (auto && DP.autoplayPreference() === 'on') DP.unlock({ grant: true });      // 等一下才放得了：手機只准在點下去的當下開聲音，先開好
    paint(); const pool = L.pool().catch(() => {}); try { y = y || await find(code); } catch (err) { if (me === job && !x) { miss = 'off'; paint(); } return; } while (!y && !x && me === job && H.unsure()) await wait(200); if (me !== job || x) return; if (!y) { miss = 'none'; return paint(); }
    soon = me; await Promise.race([pool, wait(1500)]); if (me === job && !x) show(y, me, auto);      // 年份、曲風、星等在卡池檔裡：等它一下，版面才不會跳兩次
  }
  function show(y, me, auto) {
    x = y; miss = ''; if (!x.known && L.bin) L.fit(x); if (P.x && P.x !== x) H.stop();      // 打開另一張，正在放的就停：這一頁沒有唱盤機，不然聲音會找不到從哪來
    paint(); if (settled) land(); const late = () => { if (me === job && on()) refresh(); };
    L.pool().then(() => { if (!x || me !== job) return; if (!y.known) L.fit(y); late(); ['apple', 'spotify', 'bandcamp'].forEach(k => void L.linkUp([y], k).then(n => { if (n) late(); }).catch(() => {})); }).catch(() => {});
    L.desc(y).catch(() => '').then(() => { told.add(y.id); late(); }); void L.see([y]); if (!folk.has(y.artist)) H.introOf(y.artist).then(v => { if (v !== undefined) { folk.set(y.artist, v); late(); } }); void sell.ask().then(late);
    if (auto && y.preview && DP.autoplayPreference() === 'on' && !(P.x === y && P.st)) H.play(y, { queue: [y] });      // 點進來就放，跟站上的專輯頁一樣。直接開網址的不放：瀏覽器不准沒人按就出聲
  }
  // 這個代號是哪一張：抽卡紀錄 → 卡池 → 店裡。都沒有回 null；是連不上才丟錯
  async function find(c) {
    const r = ST.draws.list().find(d => d.artist && d.album && ST.codeOf(d.artist, d.album) === c); if (r) { const y = L.of({ artist: r.artist, album: r.album, cover: r.cover }); if (!y.reel) y.reel = Cover.safe(r.reelUrl); return y; }
    let err = null; const s = await L.nameOf(c).catch(e => { err = e; }); if (s) return L.of({ artist: s[0], album: s[1] });
    await Promise.race([L.loadShop().catch(() => {}), wait(4000)]); const k = L.shop.find(q => ST.codeOf(q.artist, q.album) === c); if (k) return L.of({ artist: k.artist, album: k.album, cover: k.cover }); if (err) throw err; return null;
  }
  const land = () => { settled = true; if (goal !== null && x) { H.reach(page, goal); goal = null; } };      // 換頁的時候 core 會把捲動接回這一頁上次的位置，可是這次是別張：等它擺完、也畫好了，再照這一筆記的擺
  H.on('route', () => { hug(); if (on()) land(); });

  // ── 收的那一刻，約 400ms：唱片從封面下緣滑下來、沉進按鈕裡的櫃子，書背讓位，側標由上往下包上封面 ──
  function take() {
    const r = $('.cv', el).getBoundingClientRect(), y = x; void H.collect(y, via.s, { ...(via.d ? { drawId: via.d } : {}), ...(via.n ? { note: via.n } : {}), wait: calm.matches ? 0 : 420 });      // 收的規矩、那句話都走共用的；訪客滿了會被擋下來
    if (!H.has(y) || calm.matches) return; const now = $('.ed-act', el), to = $('.btn', now), me = $('.me', now); now.classList.add('is-going'); setTimeout(() => now.classList.remove('is-going'), 700);
    const R = to.getBoundingClientRect(), g = me && me.getBoundingClientRect(), z = 48, mid = g && g.width ? g.left + 3 : R.left + 40, end = R.bottom - 2, top = Math.round(Math.max(0, Math.min(R.top - 120, Math.max(r.bottom - z, R.top - 300)))), f = document.createElement('div');
    f.className = 'ed-fly'; f.style.cssText = `left:${Math.round(Math.max(R.left + 4, mid - z / 2))}px;top:${top}px;height:${Math.round(end - top)}px`; f.innerHTML = H.cover(face(), 60, { eager: true }); document.body.append(f);
    f.firstChild.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${Math.round(end - top)}px)` }], { duration: 260, easing: 'steps(9, end)', fill: 'both' }).finished.then(() => f.remove(), () => f.remove());
  }
  H.action('ed-in', () => { if (x && !H.has(x)) take(); });
  H.action('ed-go', y => H.go('open/' + y.id));
  H.action('ed-back', () => H.back()); H.action('ed-home', () => H.home()); H.action('ed-again', () => { const c = code; code = ''; void enter(el, c); });
  // 手機：還沒捲到它原本的位置時貼著底，上面多一條線；提示條讓開它的高度
  const seen = new IntersectionObserver(a => a.forEach(e => { const b = e.target.previousElementSibling; if (b) b.classList.toggle('is-stuck', !e.isIntersecting && e.boundingClientRect.top > 0); hug(); }));
  const hug = () => { const b = on() && $('.ed-act', el); H.dock('edge', b && !wide.matches && b.classList.contains('is-stuck') ? b.offsetHeight : 0); };
  const watch = () => { seen.disconnect(); const e = $('.ed-end', el); if (e) seen.observe(e); };

  // ── 放 30 秒：不叫唱盤機出來，按鈕自己走 30 格（跟站上專輯頁的試聽一樣就地放）。上面的喇叭管「打開專輯頁就放」，跟全站同一個開關 ──
  const toggle = y => { if (P.x === y && P.st && P.st !== 'end') H.stop(); else H.play(y, { queue: [y] }); };
  H.action('ed-play', toggle);
  function tell() {
    if (!on()) return; $$('.ed-play', el).forEach(b => { const go = P.x && P.x.id === b.dataset.arg && P.st && P.st !== 'end', s = go && P.st === 'on' && !P.ask ? Math.min(30, Math.floor(H.time()) + 1) : 0; b.classList.toggle('is-on', !!go);
      const h = go ? `${px('stop')}<span>${P.ask ? '點一下開聲音' : P.st === 'load' ? '載入中' : '停'}</span><i class="ed-bar" style="--s:${s}"></i><small>${s}／30 秒</small>` : `${px('play')}<span>放 30 秒</span>`; if (b.now !== h) { b.now = h; b.innerHTML = h; } });
  }
  H.on('play', tell); H.on('tick', tell);
  const spk = () => { const b = el && $('.ed-spk', el), v = DP.autoplayPreference() === 'on'; if (b) { b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', '打開專輯頁就放 30 秒：' + (v ? '開' : '關')); } };
  H.action('ed-spk', () => { const v = DP.autoplayPreference() !== 'on'; if (!v) H.stop(); DP.setAutoplayPreference(v); spk(); if (v && x && x.preview && !(P.x === x && P.st)) toggle(x); });
  if (DP.onAutoplayRevoked) DP.onAutoplayRevoked(spk);      // 聲音被別的 App 搶走，全站那個開關會自己關

  H.on('change', refresh); wide.addEventListener('change', hug);
  H.screen({ id: 'album', title: '還沒收的專輯頁', tab: '', solo: true, leave: H.stop, enter });
})(window.SHELF);

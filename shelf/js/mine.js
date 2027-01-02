/* 空的唱片櫃、訪客、登入併進來、登出、連不上、抽卡紀錄、抽卡券與新手禮。
 * 是誰看 ST.who，有幾張看 H.items，都是真的；這一支只管「現在該擺哪一頁、該說哪句話」。
 * 工具表上面那一條輪著用：連不上 → 正在併進來 → 訪客的唱片櫃。收滿、第 20 張的提醒掛在 H.before／H.after，每個入口都算。 */
(function (H) {
  'use strict';
  const { $, $$, esc, px, wide } = H, L = H.live, ST = L.ST, CAP = ST.CAP, NUDGE = 20, PAGE = 60, URL1 = 'dipvinyl.tw/shelf/';
  px.add('ticket', 'kkkkkkkkkkkkkk|k........k...k|k..k.k.......k|.k.kkk...k..k.|.k..k.......k.|.k.kkk...k..k.|k..k.k.......k|k........k...k|kkkkkkkkkkkkkk');
  const on = id => { const b = H.here().base; return !!b && b.id === id; }, at = id => { const s = H.here().screen; return !!s && s.id === id; };      // on 底下是哪一頁，at 現在最上面是哪一頁
  const guest = () => ST.who === 'guest', once = () => !ST.known && H.mem('in') === '1';      // once：這台裝置登入過，現在還沒問到
  const lost = () => L.offline && !H.items.length && (!guest() || once());      // 是會員，連不上，這台裝置也沒有記得的：不能說是空的

  // ── 該擺空的那一頁還是唱片櫃。開著別的（打開一張、星圖）就不動，等客人自己回來 ──
  const bare = () => !H.items.length && !L.waiting && !lost();
  function check() { if (pulling || H.layers.length) return; if (at('shelf') && bare()) H.go('empty', { replace: true }); else if (at('empty') && !bare()) H.go('shelf', { replace: true }); }
  addEventListener('popstate', () => setTimeout(check));      // 面板關掉以後再看一次
  document.addEventListener('click', e => { if (at('empty') && !(e.ctrlKey || e.metaKey || e.shiftKey) && e.target.closest('a[href="#shelf"],[data-nav="collection"]')) { e.preventDefault(); e.stopPropagation(); scrollTo(0, 0); } }, true);      // 已經在這一頁了，不要多疊一筆上一頁

  // ── 登入：按下去到併好，每一顆登入的鈕都看得出在忙 ──
  let going = '', moving = 0, gt = 0, pend = [], merged = null, card = null;      // going：'ask' 登入的視窗開著｜'move' 登入了，正在併；moving 要併幾張；pend 收滿以後沒收到的；card 提醒或收滿的那個面板
  const was = new WeakMap(), mark = () => $$('[data-act="login"]').forEach(b => { if (going) { if (!was.has(b)) was.set(b, b.innerHTML); b.disabled = true; b.textContent = going === 'move' && moving ? '正在放進來⋯' : '登入中⋯'; } else if (was.has(b)) { b.disabled = false; b.innerHTML = was.get(b); was.delete(b); } });
  const busy = v => { going = v; clearTimeout(gt); if (v) gt = setTimeout(() => busy(''), 12e4); mark(); strip(); };      // 登入的視窗有時候關了也不回報，不能一直鎖著
  addEventListener('focus', () => { if (going === 'ask') { clearTimeout(gt); gt = setTimeout(() => busy(''), 15e3); } });
  async function login() {
    if (going || !guest()) return; if (L.offline && !ST.known && !L.inApp()) return H.toast('登入的程式沒載到，要重新整理。', { act: '重新整理', fn: () => location.reload() });      // 等了十五秒都沒來，再按也不會來
    const b = document.activeElement; busy('ask'); if (await L.login()) return; busy(''); if (!card) pend = []; if (b && b.isConnected && document.activeElement === document.body) b.focus({ preventScroll: true });      // 沒登入成：面板也關了的，那幾張就算了，不要下次又冒出來
  }
  H.action('login', () => { void login(); });
  H.on('who', k => { if (k !== 'member' || !ST.known) return; moving = ST.guestLeft; if (going || moving) busy('move'); });
  H.action('logout', () => { const p = L.logout(); if (H.filtered()) H.clear(); H.toast('登出了。'); void p; });      // 上一個人找的字、篩的曲風不留
  H.on('login', async r => {
    if (!r) { busy(''); return paint(); }
    const late = [], miss = [], off = L.offline; for (const p of pend.splice(0)) { const y = !off && await H.add(p.x, p.source, p.o); (y ? late : miss).push(y || p.x); }      // 收滿以後沒收到的，照原本的來源接著收
    busy(''); paint(); const n = r.added.length + r.dup.length, all = H.items.length, left = r.left ? `還有 ${r.left} 張沒併完，下次打開會接著放進來。` : '';
    if (r.asked && n) { merged = { r, late, left }; if (card) { card.set(done()); card.box.setAttribute('aria-label', '登入好了'); drop(card); $('.btn-k', card.box).focus({ preventScroll: true }); } else if (at('shelf') && !H.layers.length) H.go('merge'); else drop(H.sheet({ ...done(), onClose: forget })); return; }
    if (card) card.close(); const lack = miss.length ? `《${esc(H.cut(miss[0].album))}》還沒收，連線好了再按一次。` : '';
    if (r.asked) H.toast(off ? `登入好了，可是現在連不上。${lack || left}` : left ? `登入好了。${left}` : all ? `登入好了，${all} 張都在。` : '登入好了。', { ms: off || left ? 8000 : 0 }); else if (n || left) H.toast(n ? `這台裝置的 ${n} 張放進唱片櫃了。${left}` : left, { ms: left ? 8000 : 0 });
  });
  const forget = () => { merged = null; };
  const done = () => { const { r, late, left } = merged, a = r.added.length, d = r.dup.length, all = H.items.length, had = r.dup.map(k => H.items.find(x => x.doc === k)).filter(Boolean), home = at('shelf') || at('merge'); return {
    title: '登入好了', foot: home ? H.btn('看唱片櫃', 'data-close', 'btn-k') : '<a class="btn btn-k" href="#shelf">看唱片櫃</a>',
    html: `<div class="mi-done"><p class="mi-h">${a ? `新放進 ${a} 張${d ? `，<br>${d} 張本來就有` : ''}。` : `這 ${d} 張本來就有。`}</p>${late.length ? `<p class="mi-sub">${late.length > 1 ? `剛剛那 ${late.length} 張` : `《${esc(H.cut(late[0].album, 30))}》`}也收好了。</p>` : ''}${left ? `<p class="mi-sub">${left}</p>` : ''}<div class="mi-drop">${H.secLabel('現在一共', H.items.slice(0, 200), { pitch: 4, max: wide.matches ? 64 : innerWidth < 360 ? 32 : 48 }).replace(/(<span class="sec-n">)\d+/, `$1${all}`)}</div>${had.length ? `${H.secLabel('本來就有的', had.length > 5 ? d : undefined)}<div class="mi-dup">${had.slice(0, 5).map(x => H.cover(x, 64, { eager: 1 })).join('')}</div>` : ''}${d || !left ? `<p class="mi-sub">${[d && '本來就有的不會變兩張。', !left && '換手機登入，一樣看得到。'].filter(Boolean).join('<br>')}</p>` : ''}</div>` }; };
  const drop = h => $$('.mi-drop .sp g', h.box).forEach((g, i) => g.style.setProperty('--i', Math.min(i, 40)));

  // ── 在 LINE、Instagram 裡面開的：Google 不准在那裡登入，老實說 ──
  H.on('inapp', app => {
    const n = H.items.length, line = app === 'LINE', copy = k => H.btn('複製網址', 'data-act="mi-copy"', k);
    H.sheet({ title: `${app} 裡面不能登入`, html: `<div class="mi-app read"><p>Google 不讓人在 ${app} 裡面登入。用手機的瀏覽器打開這個網址，就能登入：</p><p class="mi-url">${URL1}</p>${n ? `<p>在這裡收的 ${n} 張只留在 ${app} 裡面，換到瀏覽器看不到。</p>` : ''}</div>`,
      foot: line ? copy('') + `<a class="btn btn-k" href="${location.origin}/shelf/?openExternalBrowser=1">用瀏覽器打開</a>` : H.btn('知道了', 'data-close') + copy('btn-k') });
  });
  H.action('mi-copy', async () => {
    const u = 'https://' + URL1; let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch (e) { const t = Object.assign(document.createElement('textarea'), { value: u, readOnly: true }), l = H.layers[H.layers.length - 1]; (l ? l.box : document.body).append(t); t.select(); try { ok = document.execCommand('copy'); } catch (x) { /* 這裡真的不讓複製 */ } t.remove(); }
    H.toast(ok ? '網址複製好了。' : '這裡不能自動複製，長按上面那行網址就可以。', { ms: ok ? 0 : 8000 });
  });

  // ── 工具表上面那一條 ──
  let trying = false;
  const bar = (cls, a, b, btn) => `<div class="mi-b ${cls}"><p>${a}${b}</p>${btn || ''}</div>`, again = k => `<button type="button" ${k} data-act="mi-again" ${trying ? 'disabled' : ''}>${trying ? '連線中⋯' : '再試一次'}</button>`;
  function strip() {
    const s = H.slot('shelf-top'); if (!s) return; const n = H.items.length; let h = '';
    if (lost()) h = `<div class="mi-lost"><h2 class="mi-h">現在連不上。</h2><p class="read">你的唱片都還在，連上就看得到。</p>${again('class="btn btn-k"')}</div>`;
    else if (L.offline && !guest()) h = bar('', '<span>現在連不上，</span>', '<small>先看這台裝置記得的。</small>', again(''));
    else if (going === 'move' && moving) h = bar(n ? '' : 'is-only', '<span role="status">正在放進唱片櫃⋯</span><i>・</i>', `<small>這台裝置的 ${moving} 張</small>`);
    else if (guest() && n && !once()) h = bar('mi-g', `<span>訪客的唱片櫃・${n} 張</span><i>・</i>`, `<small>${n >= CAP ? '收滿了，' : ''}只存在這台裝置</small>`, '<button type="button" data-act="login">登入帶著走</button>');
    else if (n) h = passBar(true);      // 有券、有新手禮的會員：不用跑去別頁才看得到
    if (s.dataset.h !== h) { s.dataset.h = h; H.keep(() => { s.innerHTML = h; }); } mark();
  }
  H.action('mi-again', async () => {
    if (trying) return; trying = true; strip(); let ok = await L.retry();
    if (ok === null && await fetch('/favicon.png?' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(r => r.ok, () => false)) return location.reload();      // 登入的程式一開始就沒載到：網路好了，整頁重開
    trying = false; strip(); check(); if (!ok) { H.toast('還是連不上，等一下再試。'); const b = $('[data-act="mi-again"]'); if (b && document.activeElement === document.body) b.focus({ preventScroll: true }); }
  });

  // ── 訪客：第 20 張提醒一次，300 張滿了 ──
  let told = H.mem('told') === '1';
  H.before('add', (x, source, o) => { if (!guest() || H.items.length < CAP) return; over(x, source, o); return false; });
  H.after('add', x => { if (!guest() || told || H.items.length < NUDGE || once()) return; told = true; H.memo('told', '1'); setTimeout(() => guest() && H.has(x) && nudge(x), 420); return false; });
  H.on('nosave', ({ x, source, o, why }) => {      // 沒收進去，三種原因
    if (why === 'full') return over(x, source, o); if (why === 'nosave') return H.toast('這個瀏覽器不讓網站存東西，登入才收得起來。', guest() ? { act: '登入', fn: login, ms: 8000 } : { ms: 8000 });
    H.toast('沒收進去，連線好了再按一次。', { ms: 6000 });
  });
  const say = (x, o, t) => `<div class="mi-say"><div class="mi-big">${H.cover(x, 132, { eager: 1 })}${o ? H.obi(o) : ''}</div><div class="read">${t}</div></div>`, two = a => H.btn(a, 'data-close') + H.btn('登入帶著走', 'data-act="login"', 'btn-k');
  const open = o => { card = H.sheet({ ...o, onClose() { card = null; forget(); if (!going) pend = []; } }); mark(); return card; };
  function nudge(x) {
    const n = H.items.length; open({ title: `第 ${x.no} 張了`, html: say(x, { text: '剛收的', no: x.no }, `<p>這 ${n} 張只存在這台裝置。清掉瀏覽器的資料、換一支手機，就看不到了。</p><p>登入就跟著帳號走。</p>`) + '<p class="mi-once">只提醒這一次。</p>', foot: two('先不用') });
  }
  let ot = 0; function over(x, source, o) { if (!pend.some(p => p.x === x)) pend.push({ x, source, o }); clearTimeout(ot); ot = setTimeout(() => { if (!pend.length) return; if (card) { card.set(full()); mark(); } else open(full()); }); }
  const full = () => { const x = pend[0].x, n = pend.length; return { title: '訪客的唱片櫃滿了', html: say(x, null, `<p>沒登入最多收 ${CAP} 張，<br>${n > 1 ? `這 ${n} 張` : `《${esc(H.cut(x.album, 40))}》`}還沒收。</p><p>登入就不限張數，${n > 1 ? '這幾張' : '這一張'}也會一起收好。先拿掉幾張也可以。</p>`), foot: two('先不收') }; };

  // ── 抽卡券、新手禮：同一條框，有才出現。抽到的直接收進去，打開那一張看 ──
  let pulling = false;
  const passBar = top => { const g = L.gift(), n = L.tickets().length; return g || n ? `<div class="mi-b ${top ? 'mi-tj' : 'mi-tk'}">${px('ticket')}<p><span>${g ? '新手禮：一張殿堂卡' : `你還有 ${n} 張抽卡券`}</span><i>・</i><small>${g ? '只有這一次' : '一張換一張頂點卡'}</small></p><button type="button" data-act="mi-draw" ${pulling ? 'disabled' : ''}>${pulling ? '抽卡中⋯' : '去抽'}</button></div>` : ''; };
  H.action('mi-draw', async () => {
    if (pulling) return; const k = L.gift() ? 'gift' : 'ticket', from = H.here().base, me = ST.uid; pulling = true; paint(); const x = await L.draw(k); pulling = false; if (hEl) load(); paint(); if (ST.uid !== me) return;      // 抽到一半登出、換人了
    if (!x) { H.toast(!(k === 'gift' ? L.gift() : L.tickets().length) ? '這張已經用掉了。' : k === 'gift' ? '沒抽成，新手禮還在，再試一次。' : '沒抽成，券還在，再試一次。'); const b = $$('[data-act="mi-draw"]').find(e => e.getClientRects().length); if (b && document.activeElement === document.body) b.focus({ preventScroll: true }); return; }
    const go = () => H.go('open/' + x.id); check(); if (H.here().base === from || (on('shelf') && from.id === 'empty')) go(); else H.toast(`抽到《${esc(H.cut(x.album))}》，收進唱片櫃了。`, { act: '去看', fn: go });      // 等的時候跑去別頁了，不要把人拉回來
  });

  // ── 空的唱片櫃：一台安靜的唱盤機，三條路 ──
  const ROADS = [['/', 'pick', '歌荒救星', '五種玩法，替你挑一張'], ['/records/', 'shopcrate', '店內挖寶', '看店裡現在有的黑膠'], ['/#album-search', 'lens', '搜尋專輯', '已經知道要找哪一張']];
  let eEl = null;
  function empty(el) {
    if (!eEl) {
      eEl = el; el.innerHTML = `<div class="mi-e"><div class="mi-m"><canvas></canvas><canvas></canvas><span class="mi-pl pxt">唱盤空著</span><p class="mi-wn">收進來的唱片，<br>點封面就在這裡放。</p></div><div class="mi-e2"><div class="mi-ps"></div><h2 class="mi-h">唱片櫃還是空的。</h2><p class="read">先找一張來聽，喜歡就收進來。</p><nav class="mi-ro" aria-label="去哪裡找唱片">${ROADS.map(([h, i, n, t]) => `<a href="${h}" class="mi-rd"><i>${px(i, 32)}${px(i, 64)}</i><span><b>${n}</b><small>${t}</small></span>${px('right')}</a>`).join('')}</nav><p class="mi-old">以前收過？<button type="button" class="lnk" data-act="login">登入拿回來</button></p></div></div>`;
      addEventListener('resize', () => { if (!el.hidden) deck(el); });
    }
    pass(); deck(el);
  }
  const pass = () => { const s = $('.mi-ps', eEl), h = passBar(); if (s.dataset.h !== h) { s.dataset.h = h; H.keep(() => { s.innerHTML = h; }); } $('.mi-old', eEl).hidden = !guest(); mark(); };
  // 跟唱片櫃那台同一種畫法，唱臂收著、燈不亮。單位是格，一格 2px
  function deck(el) {
    const T = window.Turntable, box = $('.mi-m', el), W = box.clientWidth >> 1, [a, b] = $$('canvas', box), side = wide.matches; if (!W || box.dataset.w === String(W)) return; box.dataset.w = W;
    const Y = side ? 187 : 100, S = side ? 117 : Y, R = side ? 49 : 40, cx = side ? 62 : W > 240 ? (W >> 1) - 34 : W > 168 ? 62 : 56, cy = side ? 61 : 50, ax = cx + R + 16, r = ax + 13;
    const plate = side ? [8, 120, 36, 12] : W - r > 46 ? [W - 45, 11, 36, 12] : null, room = Math.min(12, Math.floor((W - r - 12) / 3));
    T.chassis(a, { W, H: Y, parts: [{ t: 'screw', x: 8, y: 8, rust: 1 }, ...(side ? [{ t: 'seam', y: 116 }, { t: 'screw', x: 133, y: 104 }, { t: 'win', x: 10, y: 136, w: W - 20, h: 43 }] : [{ t: 'screw', x: W - 15, y: Y - 16 }]), ...(plate ? [{ t: 'plate', x: plate[0], y: plate[1], w: 36, h: 12 }] : []), ...(!side && room > 2 ? [{ t: 'vents', x: W - 9 - room * 3, y: 34, n: room, h: 40 }] : [])] });
    new T(b, { W, H: S, cx, cy, R, ax, ay: side ? 26 : 24, L: side ? 72 : 61, lab: 15, rest: 0, key: { x: 8, y: S - (side ? 12 : 14) } }).draw({ rec: 0, drop: 0, arm: 0, lift: 0, prog: 0, spin: .4, lamp: 0 });
    const p = $('.mi-pl', box); p.hidden = !plate; if (plate) p.style.cssText = `left:${plate[0] * 2}px;top:${plate[1] * 2}px;width:72px;height:24px`;
  }

  // ── 抽卡紀錄：只存在這台裝置，首頁抽的、這裡用券抽的都在 ──
  const ICON = { quiz: 1, genre: 1, artist: 1, tune: 1, random: 1 }, p2 = v => String(v).padStart(2, '0');
  const day = t => { const d = new Date(t + 288e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), hm: `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}` }; };
  const when = r => { const t = Number(r.at) || Number(r.id) || 0; return t > 15e11 && t < Date.now() + 864e5 ? t : 0; };      // 舊的沒有 at，編號就是時間；都不像時間的歸在「更早」
  let hEl = null, rows = [], shown = PAGE, only = 'all';
  function load() {
    rows = ST.draws.list().filter(r => r.artist).map(r => { const x = L.of({ artist: String(r.artist), album: String(r.album), cover: r.cover }); if (!x.reel && /^https:\/\//.test(r.reelUrl || '')) x.reel = r.reelUrl; return { r, x, id: r.id == null ? '' : String(r.id), at: when(r), pic: /^data:image\//.test(r.coverData || '') ? window.DipCover.clean(r.coverData) : '' }; }).sort((a, b) => b.at - a.at);
    if (rows.some(d => !d.x.known)) L.pool().then(() => { let n = 0; rows.forEach(({ x }) => { if (!x.known) { L.fit(x); n += x.known; } }); if (n && on('history')) H.keep(history); }).catch(() => {});      // 沒收過的年份、等級在卡池檔裡
  }
  // 舊紀錄存的是一張小圖：還沒問到真的封面之前先擺它。只在這一頁用，不寫進唱片裡，不然會把小圖當封面收進去
  const face = d => (d.x.cover || d.x.coverS || !d.pic ? d.x : { album: d.x.album, tier: d.x.tier, coverS: d.pic });
  const inBtn = ({ x, r, id }, own) => (own.has(x) ? `<a class="mi-ok" href="#open/${x.id}" aria-label="《${esc(x.album)}》在唱片櫃，打開看">${px('ok')}在唱片櫃</a>` : `<button type="button" class="btn mi-get" ${H.unsure() ? 'disabled' : ''} data-act="mi-in" data-arg="${x.id}" data-src="${esc(r.type || '')}" data-rid="${esc(id)}" aria-label="收進唱片櫃：《${esc(x.album)}》"><span>收進<u>唱片櫃</u><s>來</s></span></button>`);
  const drawRow = (d, own) => { const { x, r } = d, t = d.at ? day(d.at).hm : typeof r.date === 'string' ? esc(r.date) : ''; return `<article class="mi-d" data-id="${x.id}"><button type="button" class="mi-cv" data-play="${x.id}" aria-label="放 30 秒：${esc(x.album)}">${H.cover(face(d), 64)}</button><button type="button" class="mi-tx" data-open="${x.id}"><span class="mi-al">${esc(x.album)}</span><span class="mi-by"><span>${esc(x.artist)}</span></span></button><span class="mi-src"><i>${r.type === 'special' ? px('ticket') : px(ICON[r.type] ? r.type : 'random', 28)}</i><span>${H.SRC[r.type] ? H.SRC[r.type][0] : '抽到的'}</span>${t ? `<small>${t}</small>` : ''}</span><span class="mi-yr">${x.year || ''}</span><div class="mi-act">${inBtn(d, own)}</div></article>`; };
  function days(a) {
    const o = [], key = d => d.y * 1e4 + d.m * 100 + d.d, now = day(Date.now()), y = key(day(Date.now() - 864e5));
    a.forEach(d => { const t = d.at ? day(d.at) : null, k = t ? key(t) : 0; let s = o[o.length - 1]; if (!s || s.k !== k) o.push(s = { k, name: !t ? '更早' : k === key(now) ? '今天' : k === y ? '昨天' : `${t.y !== now.y && Date.now() - d.at > 180 * 864e5 ? t.y + ' 年 ' : ''}${t.m} 月 ${t.d} 日`, a: [] }); s.a.push(d); }); return o;
  }
  // 沒變就不動；有變的話封面沿用原本那幾個，收一張才不會整頁閃一下。比的是上次寫進去的字：抓不到圖的封面，後來會自己變樣子
  function pour(html) {
    if (hEl.h === html) return; const had = new Map(); $$('.mi-cv', hEl).forEach(b => had.set(b.h, [...(had.get(b.h) || []), b])); hEl.innerHTML = hEl.h = html;
    $$('.mi-cv', hEl).forEach(b => { b.h = b.dataset.play + b.innerHTML; const o = (had.get(b.h) || []).shift(); if (o) b.replaceChildren(...o.childNodes); });
  }
  let S = [], total = 0;
  function history() {
    if (!hEl) return; const own = new Set(H.items), no = rows.filter(d => !own.has(d.x)), a = only === 'all' ? rows : no, tk = passBar(), y = ($('.mi-hl', hEl) || {}).scrollTop; let room = shown; S = days(a); total = a.length; const xs = s => s.a.map(d => d.x);
    pour(rows.length ? `<div class="mi-h2"><aside class="mi-hl"><nav class="idx" aria-label="哪一天">${S.map((s, i) => `<button type="button" data-day="${i}"><b>${s.name}</b><span class="sp-w">${H.spines(xs(s), { pitch: 6 })}</span><small>${s.a.length}</small></button>`).join('')}</nav></aside><div class="mi-hr">${tk}${H.seg([['all', '全部', rows.length], ['no', '還沒收的', H.unsure() ? undefined : no.length]], only, k => `data-act="mi-f" data-arg="${k}"`)}<div data-queue>${S.map((s, i) => { if (room <= 0) return ''; const p = s.a.slice(0, room); room -= p.length; return `<section data-k="${i}">${H.secLabel(s.name, xs(s))}${p.map(d => drawRow(d, own)).join('')}</section>`; }).join('') || '<div class="none"><p>抽到的都收進來了。</p></div>'}</div>${total > shown ? '' : `<p class="mi-end"><span>最多留 ${ST.draws.MAX} 筆，滿了從最舊的開始丟。</span><button type="button" class="lnk" data-act="mi-wipe">清掉紀錄</button></p>`}</div></div>`
      : `${tk ? `<div class="mi-h2 is-no"><div class="mi-hr">${tk}</div></div>` : ''}<div class="mi-none"><div class="mi-slot">${px('random', 56)}</div><div class="mi-nt"><h2 class="mi-h">這裡還沒有紀錄。</h2><p class="read">在歌荒救星抽到的都會記在這裡，當時沒收的，之後還找得到。</p></div><div class="mi-two"><a class="btn btn-k" href="/">去歌荒救星</a></div></div>`);
    if (y) $('.mi-hl', hEl).scrollTop = y; H.emit('painted', hEl); spy();
  }
  // 收完那顆鈕會換成「在唱片櫃」：焦點留在同一列，不要掉回頁首
  const ACTS = '.mi-get,.mi-ok', near = k => { const a = $$(ACTS, hEl), e = document.activeElement, b = a[Math.min(k, a.length - 1)] || $('[data-act="mi-f"][aria-pressed="true"]', hEl); if (b && (!e || e === document.body)) b.focus({ preventScroll: true }); };
  H.action('mi-in', (x, b) => { const d = rows.find(y => y.x === x && y.id === b.dataset.rid); if (!d) return; const { r, id } = d, k = $$(ACTS, hEl).indexOf(b); void H.collect(x, r.type || 'random', { ...(id ? { drawId: id } : {}), ...(r.type === 'quiz' && r.reason ? { note: r.reason } : {}) }).then(y => { if (!y) near(k); }); near(k); });      // 沒收成的，鈕會換回來，焦點也要跟回來
  H.action('mi-f', k => { only = k; shown = PAGE; H.keep(history); });
  H.action('mi-wipe', () => { const a = ST.draws.clear(), redo = () => { load(); if (on('history')) history(); }; shown = PAGE; only = 'all'; redo(); scrollTo(0, 0); H.land(); H.toast('紀錄清掉了。', { act: '復原', ms: 8000, fn: () => { ST.draws.save([...ST.draws.list(), ...a]); redo(); } }); });
  const fresh = () => { if (!hEl) return; load(); if (on('history')) H.keep(history); };
  addEventListener('storage', e => { if (e.key === 'dip_history' || e.key === null) fresh(); });      // 別的分頁抽了新的
  addEventListener('pageshow', e => { if (e.persisted) fresh(); });      // 去首頁抽完按上一頁回來
  const stick = () => $('.site-top').offsetHeight;
  document.addEventListener('click', e => {      // 左欄點哪一天就捲到哪一天，還沒畫到的先畫出來
    const b = e.target.closest('[data-day]'); if (!b || !hEl) return; const k = +b.dataset.day, n = S.slice(0, k + 1).reduce((m, s) => m + s.a.length, 0); if (n > shown) { shown = Math.ceil(n / PAGE) * PAGE; H.keep(history); }
    const s = $(`[data-k="${k}"]`, hEl); if (!s) return; scrollTo({ top: s.getBoundingClientRect().top + scrollY - stick() - 20 }); if (!e.detail) { const h = $('.sec', s); h.tabIndex = -1; h.focus({ preventScroll: true }); }
  });
  let tick = 0;
  function spy() {
    tick = 0; if (!hEl || hEl.hidden) return; if (total > shown && scrollY + innerHeight > document.documentElement.scrollHeight - 1200) { shown += PAGE; return H.keep(history); }      // 快到底了再接 60 筆
    if (!wide.matches) return; let k = 0; $$('section[data-k]', hEl).forEach(s => { if (s.getBoundingClientRect().top < stick() + 60) k = +s.dataset.k; }); if (k && scrollY + innerHeight > document.documentElement.scrollHeight - 4) k = S.length - 1;
    const a = $$('[data-day]', hEl), b = a[k], L = $('.mi-hl', hEl); if (!b || b.hasAttribute('aria-current')) return; a.forEach(e => e.removeAttribute('aria-current')); b.setAttribute('aria-current', 'true');
    if (b.offsetTop + 48 > L.scrollTop + L.clientHeight || b.offsetTop < L.scrollTop) L.scrollTop = b.offsetTop - 48;      // 天數多、左欄自己會捲：現在這一天要看得到
  }
  addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(spy); }, { passive: true });

  // ── 哪裡變了就重畫 ──
  function paint() { strip(); check(); if (on('empty') && eEl) pass(); if (on('history')) H.keep(history); }
  H.on('change', o => { if (o && (o.links || o.shop)) return; if (o && o.quiet) return strip(); paint(); });
  H.on('route', () => { strip(); check(); }); ['offline', 'login'].forEach(k => H.on(k, paint)); ST.on(e => { if (e.type === 'user') paint(); });
  wide.addEventListener('change', () => { if (on('empty')) deck(eEl); spy(); });

  // ── 登記畫面 ──
  H.screen({ id: 'empty', title: '空的唱片櫃', enter: empty });
  H.screen({ id: 'merge', title: '登入後併進來', over: 'shelf', enter() { if (merged) drop(H.sheet({ ...done(), onClose: forget })); else setTimeout(() => at('merge') && H.go('shelf', { replace: true })); } });      // 直接打開網址、按下一頁回來的，沒有東西可說
  H.screen({ id: 'history', title: '抽卡紀錄', tab: 'history', enter(el) { hEl = el; load(); history(); } });
})(window.SHELF);

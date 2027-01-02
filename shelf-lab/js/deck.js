/* 放 30 秒的那台機器。同一台有三種擺法：手機坐在底部（dock）、捲下去縮成一條（mini）、桌機在左欄（side）。
   播放的狀態在 core.js（SHELF.P）；這裡管畫面：唱片從封套抽出來飛過去、唱臂落下、進度、卡片上的側標。 */
(function (H) {
  'use strict';
  const { $, $$, px, P, wide, calm } = H, T = window.Turntable, wait = (ms, v) => new Promise(ok => setTimeout(ok, ms, v));
  const LOW = 600;      // 螢幕比這個矮（小手機、橫放），手機先給一條，按了才展開。看的是轉向當下的高度：iPhone 的網址列收放會差 80px，不跟著它換樣子
  let low = innerHeight < LOW, vw = innerWidth;

  // ── 幾何：單位是格，一格 2px ──
  // 30 格進度，一格一秒。窗多寬就排多開：6、8、10、12px 一格；手機窄的放不下才用 5、4
  const pitch = room => { const p = (room + 2) / 30 | 0; return p < 6 ? p : Math.min(12, p & ~1); };
  // 手機的機殼一律畫到螢幕兩邊；寬的（平板直放）內容收在中間 600px，兩側補通風孔和螺絲
  const span = vw => { const W = Math.ceil(vw / 2), M = Math.min(W, 300), o = (W - M) >> 1; return { W, M, o }; };
  const wings = ({ W, o }, H) => (o < 14 ? [] : [o - 2, W - o + 1].map(x => ({ t: 'vseam', x, y: 6, h: H - 10 })).concat([0, W - o + 2].flatMap(x => [{ t: 'bolt', x: x + 9, y: 9 }, ...(H > 60 ? [{ t: 'bolt', x: x + 9, y: H - 14 }] : []), ...(o > 30 ? [{ t: 'vents', x: x + 18, y: H > 60 ? 24 : 9, n: Math.floor((o - 26) / 3), h: H > 60 ? 46 : 11 }] : [])])));
  function dockGeo(vw) {
    const s = span(vw), { W, M, o } = s, w = M - 97, room = (w - 9) * 2;
    return { W, H: 95, full: true, ox: o, tiny: M < 180, parts: [{ t: 'bolt', x: o + 9, y: 9 }, { t: 'plate', x: o + 86, y: 8, w: 36, h: 12 }, { t: 'win', x: o + 88, y: 23, w, h: 43 }, ...wings(s, 95)], tt: { W: 88, H: 70, cx: 37, cy: 39, R: 28, ax: 73, ay: 23, L: 42, lab: 10, rest: 0, key: { x: 8, y: 59 } },
      tag: [o + 86, 8, 36, 12], sec: [o + 124, 8, w - 36, 12], win: [o + 93, 25, w - 9, 38], keys: [[o + 9, 70, M - 18, 20]], pitch: pitch(room) };
  }
  function sideGeo(low) {      // 矮螢幕：唱盤小一號，整欄才放得進畫面
    const W = 148, S = low ? 90 : 117, tt = low ? { W, H: S, cx: 50, cy: 48, R: 35, ax: 101, ay: 26, L: 55, lab: 13, rest: 0, key: { x: 8, y: 78 } } : { W, H: S, cx: 62, cy: 61, R: 49, ax: 127, ay: 26, L: 72, lab: 18, rest: 0, key: { x: 8, y: 105 } };
    return { W, H: S + 116, full: false, ox: 0, tt, tag: [8, S + 3, 36, 12], sec: [48, S + 3, W - 57, 12], win: [15, S + 21, W - 29, 38], keys: [[9, S + 66, W - 18, 20], [9, S + 89, W - 18, 21]], pitch: pitch((W - 29) * 2),
      parts: [{ t: 'screw', x: 8, y: 8, rust: !low }, { t: 'seam', y: S - 1 }, { t: 'plate', x: 8, y: S + 3, w: 36, h: 12 }, { t: 'win', x: 10, y: S + 19, w: W - 20, h: 43 }, ...(low ? [{ t: 'ticks', x: 130, y: 40, n: 13 }, { t: 'vents', x: 119, y: 12, n: 7, h: 14 }] : [{ t: 'screw', x: 133, y: 104 }])] };
  }
  // 一條：框薄一號，唱片整張放得進凹槽
  const miniGeo = vw => { const s = wide.matches ? { W: 260, M: 260, o: 0 } : span(vw), { W, M, o } = s, w = M - 88; return { W, H: 28, full: !wide.matches, ox: o, slim: true, parts: [{ t: 'dish', x: o + 17, y: 14, r: 10 }, { t: 'win', x: o + 31, y: 6, w, h: 17 }, ...wings(s, 28)], win: [o + 36, 6, w - 10, 15], keys: [[o + M - 53, 5, 46, 18]], pitch: pitch((w - 10) * 2) }; };

  // ── 一台機器 ──
  const KEY = { stop: () => `<button type="button" class="tt-k k-stop" data-stop>${px('stop')}<span>停</span></button>`, next: () => `<button type="button" class="tt-k k-next" data-next aria-label="下一張">${px('next')}<span>下一張</span></button>`, loop: () => `<button type="button" class="tt-k k-loop" data-loop aria-pressed="false"><i class="ck">${px('ok')}</i><span>一直放</span></button>` };
  class Unit {
    constructor(kind, host) {
      this.kind = kind; const el = this.el = document.createElement('section'); el.className = `tt tt-${kind}`; el.setAttribute('aria-label', '唱盤機');
      const text = '<p class="tt-al"></p><p class="tt-ar"></p><div class="tt-bar" role="img"><i></i></div>';
      el.innerHTML = kind === 'mini' ? `<canvas class="c0"></canvas><canvas class="c1"></canvas><button type="button" class="tt-open" aria-label="展開唱盤機"><span class="tt-t">${text}</span>${px('up')}</button><div class="tt-keys"><button type="button" class="tt-k k-stop" data-stop aria-label="停">${px('stop')}</button><button type="button" class="tt-k k-next" data-next aria-label="下一張">${px('next')}</button></div>`
        : `<canvas class="c0"></canvas><canvas class="c1"></canvas><span class="tt-tag"></span><span class="tt-sec"><span></span><i class="tt-led"></i></span><div class="tt-win" aria-live="polite">${text}</div>${kind === 'dock' ? `<div class="tt-keys">${KEY.stop()}${KEY.next()}${KEY.loop()}<span class="go-in" style="display:contents"></span></div>` : `<div class="tt-keys">${KEY.stop()}${KEY.next()}${KEY.loop()}</div><div class="tt-keys"><span class="go-in" style="display:contents"></span></div>`}`;
      host.append(el); this.t = kind === 'mini' ? null : new T($('.c1', el), {}); this.fit(); this.text();
    }
    fit() {
      const g = this.g = this.kind === 'dock' ? dockGeo(innerWidth) : this.kind === 'mini' ? miniGeo(innerWidth) : sideGeo(innerHeight < 840), el = this.el, k = [g.W, g.H, g.pitch, g.full, innerWidth & 1].join();
      if (k === this.k) return; this.k = k; el.classList.toggle('is-tiny', !!g.tiny); el.style.width = g.full ? '100%' : g.W * 2 + 'px'; el.style.height = g.H * 2 + 'px'; if (this.kind === 'side') el.parentNode.style.setProperty('--h', g.H * 2 + 'px');
      T.chassis($('.c0', el), { W: g.W, H: g.H, parts: g.parts, open: g.full, slim: g.slim });
      const put = (e, a) => { e.style.left = a[0] * 2 + 'px'; e.style.top = a[1] * 2 + 'px'; e.style.width = a[2] * 2 + 'px'; e.style.height = a[3] * 2 + 'px'; };
      $$('.tt-keys', el).forEach((e, i) => put(e, g.keys[i])); put($(g.tt ? '.tt-win' : '.tt-t', el), g.win); if (!g.tt) put($('.tt-open', el), [0, 0, g.keys[0][0] - 2, g.H]);
      if (g.tt) { this.t.o = g.tt; $('.c1', el).style.left = g.ox * 2 + 'px'; put($('.tt-tag', el), g.tag); put($('.tt-sec', el), g.sec); }
      $('.tt-bar', el).style.cssText = `--p:${g.pitch}px;--d:${g.pitch - 2}px`; this.paint(); this.tick(); this.snug();
    }
    text() {
      const el = this.el, x = P.x, st = P.st, end = st === 'end'; el.classList.toggle('is-go', st === 'on'); el.classList.toggle('is-wait', st === 'load');
      const ask = !!x && P.ask && st === 'on', say = !x ? '' : ask ? '點一下開聲音' : P.slow ? '載入中' : end ? '放完了' : '';
      $('.tt-al', el).textContent = x ? x.album : ''; const ar = $('.tt-ar', el); ar.textContent = x ? (ask ? say : x.artist) : ''; ar.classList.toggle('is-ask', ask);
      if (this.kind === 'mini') { const al = $('.tt-al', el); if (say) al.textContent = say; al.classList.toggle('is-ask', !!say); $('.tt-open', el).setAttribute('aria-label', `${wide.matches ? '回唱片櫃看這張' : '展開唱盤機'}${x ? '：' + x.album : ''}`); } const bar = $('.tt-bar', el); bar.hidden = !x;
      if (this.kind !== 'mini') {
        $('.tt-tag', el).textContent = !x ? '唱盤空著' : end ? '放完了' : st === 'load' ? '載入中' : '正在放';
        const al = $('.tt-al', el); al.className = x ? 'tt-al' : 'tt-al tt-say'; $('.tt-win', el).classList.toggle('is-idle', !x); if (!x) al.textContent = '點一張封面，放 30 秒。';
        const loop = $('.k-loop', el); loop.setAttribute('aria-pressed', P.loop); $('.k-next', el).disabled = !x;
        const s = $('.k-stop', el); s.disabled = !x; const again = end ? '1' : ''; if (s.dataset.was !== again) { s.dataset.was = again; s.innerHTML = end ? `${px('play')}<span>再放</span>` : `${px('stop')}<span>停</span>`; if (end) { s.removeAttribute('data-stop'); s.dataset.again = ''; } else { s.dataset.stop = ''; s.removeAttribute('data-again'); } }
        const go = $('.go-in', el), key = x ? x.id + H.state.app : ''; if (go.dataset.k !== key) { go.dataset.k = key; go.innerHTML = x ? H.goBtn(x, { cls: 'tt-k tt-go', long: this.kind === 'side', txt: this.kind === 'side' ? '' : H.link(x).long.replace('Apple Music', 'Apple').replace('YT Music', 'YT') }) : `<button type="button" class="tt-k tt-go" data-any>${px('deck')}<span>隨便放一張</span></button>`; this.snug(); }
      }
      this.tick();
    }
    // 平台名字太長（Bandcamp）放不下：先換小字，再把「下一張」收成只有圖示
    snug() { const el = this.el, t = $('.go-in span', el); el.classList.remove('is-snug', 'is-snug2'); if (!t || this.kind !== 'dock') return; for (const c of ['is-snug', 'is-snug2']) if (t.scrollWidth > t.clientWidth) el.classList.add(c); }
    tick() {
      const s = P.st === 'end' ? 30 : P.st === 'on' ? Math.min(30, Math.floor(H.time()) + 1) : 0, el = this.el, b = $('.tt-bar', el); b.style.setProperty('--s', s); b.setAttribute('aria-label', `第 ${s} 秒，共 30 秒`);
      const t = $('.tt-sec span', el); if (t) t.innerHTML = !P.x || P.st === 'load' ? '' : `<b>${s}</b>／30${this.el.classList.contains('is-tiny') ? '' : ' 秒'}`;
    }
    paint() {
      if (this.kind === 'mini') { const c = $('.c1', this.el); T.disc(c, tex, 9, st.spin); c.style.left = (this.g.ox + 8) * 2 + 'px'; c.style.top = '10px'; c.style.visibility = P.x ? '' : 'hidden'; return; }
      this.t.tex = tex; this.t.draw(st);
    }
    spot() { const g = this.g, e = this.el, r = this.kind === 'side' ? e.getBoundingClientRect() : { left: e.offsetLeft, top: e.offsetTop }; return this.kind === 'mini' ? { x: r.left + (g.ox + 17) * 2, y: r.top + 28, r: 9 } : { x: r.left + (g.ox + g.tt.cx) * 2, y: r.top + g.tt.cy * 2, r: g.tt.R - 2 }; }      // 唱片要落在哪
  }

  // ── 狀態與動作 ──
  const st = { rec: 0, drop: 0, arm: 0, lift: 0, prog: 0, spin: .4, lamp: 0 }; let tex = null, job = 0, small = low, y0 = 0, side = null, raf = 0, last = 0, seen = '';
  const dock = new Unit('dock', document.body), mini = new Unit('mini', document.body);
  const home = () => { const b = H.here().base; return !b || b.id === 'shelf'; };
  const mode = () => (!P.x || document.body.classList.contains('is-solo') ? '' : wide.matches ? (home() && side ? 'side' : 'mini') : small ? 'mini' : 'dock');
  // 點的那張會被展開的機器蓋到剩不到三分之一：改用一條，側標和金框才看得到，也才點得到同一張來停。
  // 不用一半當界線：iPhone 在 Safari 裡高度只有 660 上下，第一排露得出 60–65px（看得到「正在」和金框），用一半的話一打開永遠看不到唱盤機
  const buried = e => { if (!e || !e.classList.contains('cv')) return false; const r = e.getBoundingClientRect(), top = innerHeight - parseFloat(getComputedStyle(dock.el).bottom) - dock.g.H * 2; return top - r.top < r.height / 3; };
  const unit = () => ({ dock, mini, side })[mode()] || side;
  function show() {
    const m = mode(); for (const u of [dock, mini]) { const y = u.kind === m; u.el.classList.toggle('on', y); u.el.inert = !y; }
    H.dock('deck', m === 'dock' ? dock.g.H * 2 + 2 : m === 'mini' ? 58 : 0);
  }
  const draw = () => { for (const u of [dock, mini, side]) if (u && (u === side || u.el.classList.contains('on'))) u.paint(); };
  // 轉盤：33 又 1/3 轉，一圈切 36 格，格子跳到下一格才重畫
  function loop(t) {
    raf = 0; const go = P.st === 'on' || P.st === 'load'; if (!go) return; const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!calm.matches) st.spin = (st.spin + dt * 3.49) % 6.2832;
    st.prog = P.st === 'on' ? H.time() / 30 : 0; const k = (st.spin * 5.73 | 0) + '|' + (st.prog * 60 | 0); if (k !== seen) { seen = k; draw(); } raf = requestAnimationFrame(loop);
  }
  const spin = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  // 補間：一格一格走，不做柔的
  const tw = (ms, n, f, live) => new Promise(ok => { if (calm.matches) { f(1); return ok(); } const t0 = performance.now(); let was = -1; const go = t => { if (live && !live()) return ok(); const k = Math.min(n, Math.floor((t - t0) / ms * n)); if (k !== was && k >= 0) { was = k; f(k / n); } if (k < n) requestAnimationFrame(go); else ok(); }; requestAnimationFrame(go); });
  const even = v => Math.round(v / 2) * 2;

  async function fly(from, to, me) {      // 從封套上緣抽出來，再沿弧線落到唱盤上
    const r = from.getBoundingClientRect(), ra = Math.max(6, Math.round(r.width * .46 / 2)), cv = document.createElement('canvas'); cv.className = 'fly'; document.body.append(cv);
    const cx = r.left + r.width / 2, a = { x: cx, y: r.top - ra * .4 }, c = { x: (a.x + to.x) / 2 + (to.x < a.x ? 30 : -10), y: Math.min(a.y, to.y) - 90 };
    await tw(560, 34, k => {
      let x, y, R = ra, clip = '';
      if (k < .3) { const e = k / .3; x = a.x; y = r.top + ra * 2 + 4 - (ra * 2.4 + 4) * (1 - (1 - e) * (1 - e)); clip = `inset(0 0 ${Math.max(0, even(y + ra * 2 - r.top))}px 0)`; }
      else { const e = (k - .3) / .7, q = e * e * (1.7 - .7 * e), i = 1 - q; x = i * i * a.x + 2 * i * q * c.x + q * q * to.x; y = i * i * a.y + 2 * i * q * c.y + q * q * to.y; R = Math.round(ra + (to.r - ra) * q); }
      T.disc(cv, tex, R, k * 2.4); cv.style.clipPath = clip; cv.style.transform = `translate(${even(x - R * 2)}px,${even(y - R * 2)}px)`;
    }, () => me === job);      // 飛到一半改點別張或停掉：馬上收，不要凍在半空中
    cv.remove();
  }
  H.landing = async (x, o) => {
    const me = ++job, was = st.rec; if (o.from) small = low || buried(o.from); y0 = scrollY; st.lamp = 0; H.emit('deck');
    const from = o.from && o.from.isConnected && (() => { const r = o.from.getBoundingClientRect(); return r.width > 30 && r.bottom > 40 && r.top < innerHeight && o.from; })();
    const pic = T.texture(x.coverS || x.cover).then(t => { if (me === job) { tex = t; seen = ''; } });
    if (calm.matches) { await Promise.race([pic, wait(900)]); if (me !== job) return; Object.assign(st, { rec: 1, drop: 0, arm: 1, lift: 0 }); seen = ''; draw(); return; }
    if (was) { st.lift = 1; await tw(150, 6, k => { st.arm = Math.min(st.arm, 1 - k); draw(); }); if (me !== job) return; await tw(90, 3, k => { st.drop = k; draw(); }); if (me !== job) return; st.rec = 0; draw(); }
    await Promise.race([pic, wait(from ? 120 : 500)]); if (me !== job) return;
    if (from) { await fly(from, unit().spot(), me); if (me !== job) return; }
    st.rec = 1; await tw(90, 4, k => { st.drop = 1 - k; draw(); }); if (me !== job) return;
    st.lift = 1; await tw(260, 9, k => { st.arm = k; draw(); });
  };
  async function rest() { const me = ++job; st.lamp = 0; st.lift = 1; await tw(220, 8, k => { if (me === job) { st.arm = Math.min(st.arm, 1 - k); draw(); } }); if (me !== job) return; st.lift = 0; if (!P.x) { st.rec = 0; tex = null; } st.prog = 0; draw(); }

  // ── 正在放的那張換金色（is-on）、有 .lp-obi 的套上側標；書背那條也變金色。認的是 <article data-id="編號">，不管是哪一組畫的 ──
  function marks() {
    const id = P.x && P.st ? P.x.id : ''; $$('article[data-id].is-on').forEach(e => { if (e.dataset.id !== id) { e.classList.remove('is-on'); const o = $('.lp-obi', e); if (o) o.innerHTML = ''; } }); $$('.sp .on').forEach(e => { if (e.dataset.s !== id) e.classList.remove('on'); });
    if (!id) return; $$(`article[data-id="${id}"]`).forEach(e => { e.classList.add('is-on'); const o = $('.lp-obi', e), t = H.tagOf(P.x), b = o && $('b', o); if (b) b.textContent = t.text; else if (o) o.innerHTML = H.obi(t); }); $$(`.sp [data-s="${id}"]`).forEach(e => e.classList.add('on'));
  }
  const units = f => [dock, mini, side].forEach(u => u && f(u));
  H.on('play', o => {
    units(u => u.text()); show(); marks();
    if (o.start) { st.lamp = 1; tw(110, 4, k => { st.lift = 1 - k; draw(); }); }
    if (!P.x || P.st === 'end') rest(); else spin();
  });
  H.on('tick', () => units(u => u.tick())); H.on('painted', marks); H.on('change', () => units(u => u.text()));
  function mount() { const h = $('.tt-side'); if (h && !h.firstChild) side = new Unit('side', h); }
  H.on('painted', mount); H.on('route', () => { mount(); show(); draw(); });
  document.addEventListener('click', e => { if (e.target.closest('.tt-open') && P.x) { if (!wide.matches) { small = false; y0 = scrollY; show(); draw(); $('.k-stop', dock.el).focus({ preventScroll: true }); } else H.locate(P.x); } if (e.target.closest('[data-again]') && P.x) H.play(P.x, { again: true }); });
  addEventListener('scroll', () => { if (!P.x || wide.matches) return; y0 = Math.min(y0, scrollY); if (!small && scrollY - y0 > 120) { small = true; show(); draw(); } }, { passive: true });
  const fit = () => { if (innerWidth !== vw) { vw = innerWidth; low = innerHeight < LOW; if (low) small = true; } units(u => u.fit()); show(); draw(); }; addEventListener('resize', fit); wide.addEventListener('change', fit);
  H.on('lab', () => { small = low; });

  // ── 登記畫面 ──
  const face = no => { const e = $(`.recs [data-id="${H.get(no).id}"] .cv`); return e; };
  const scr = (o, f) => H.screen({ over: 'shelf', enter: (b, a, e) => { if (e.fresh) f(a); }, ...o });
  scr({ id: 'play', title: '放歌中' }, a => { if (!wide.matches && !a) scrollTo(0, 290); y0 = scrollY; H.play(a || 97, { from: face(a || 97), at: 4, demo: true }); });
  scr({ id: 'play-bar', title: '往下捲，縮成一條' }, () => { H.play(97, { at: 11, demo: true }); small = true; scrollTo(0, wide.matches ? 520 : 620); });
  scr({ id: 'play-end', title: '放完了' }, () => { if (!wide.matches) scrollTo(0, 290); H.play(97, { at: 29.2, hold: true, demo: true }); });
})(window.SHELF);

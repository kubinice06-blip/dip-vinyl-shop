/* 兩位客人之間的互動提案：12 個能直接玩的小樣（給店主挑；店主 2026-12-26「規劃一系列可互動提案 我來選擇」）
 * 只是示意手感：規則、金額都還沒進遊戲。人物用 chars.js、音效用 fx.js、唱片用 ideas-data.js（從遊戲卡池抽）。不碰遊戲存檔。 */
(() => {
  'use strict';
  const D = document, CH = window.DipLabChars, FX = window.DipLabFx;
  const K = { c: ['經典', 'var(--c)'], o: ['冷門', 'var(--o)'], h: ['硬蕊', 'var(--h)'] }, BEAT = { c: 'h', h: 'o', o: 'c' };
  const REG = { xx: '歐美', jp: '日本', tw: '台灣', zh: '華語' };
  const GEN = { rock: '搖滾', electronic: '電子', jazz: '爵士', soul: '靈魂樂', hiphop: '嘻哈', pop: '流行', folk: '民謠', classical: '古典', world: '世界音樂', blues: '藍調' };
  const CARDS = (window.IDEA_CARDS || []).map((r, i) => {
    const c = { i, artist: r[0], album: r[1], year: r[2], gen: r[3].split('/'), reg: r[4], c: r[5], o: r[6], h: r[7], rar: r[8], price: r[9], cover: r[10], prev: r[11] };
    const m = Math.max(c.c, c.o, c.h), ks = ['c', 'o', 'h'].filter(k => c[k] === m); c.top = m; c.main = ks[0]; c.only = ks.length === 1; return c;
  });
  const NORM = CARDS.filter(c => c.rar !== 'apex');
  const by = (a, b) => CARDS.find(c => c.artist.startsWith(a) && c.album.startsWith(b));
  const rnd = n => Math.floor(Math.random() * n), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const esc = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const el = (t, c, h) => { const e = D.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const btn = (txt, c) => { const b = el('button', 'btn' + (c ? ' ' + c : ''), txt); b.type = 'button'; return b; };
  const pill = k => `<span class="pill" style="--kc:${K[k][1]}">${K[k][0]}</span>`;
  const SND = { on: true };
  const sfx = (n, o) => { if (SND.on && FX) FX.sfx(n, o); };
  function cover(c, cls) {
    const d = el('div', 'cv' + (cls ? ' ' + cls : '')), im = new Image(); d.style.setProperty('--ph', ['#46576a', '#6a4657', '#576a46', '#6a5a46', '#466a64'][c.i % 5]);
    im.alt = c.artist + '《' + c.album + '》'; im.draggable = false; im.decoding = 'async'; im.onerror = () => { im.remove(); d.append(el('span', 'cvt', esc(c.album))); }; im.src = c.cover; d.append(im); return d;
  }
  const SPR = {};
  const spr = (id, pose, f) => { const n = CH.POSES[pose] || 1, k = id + '|' + pose + '|' + f % n; return SPR[k] || (SPR[k] = CH.toDataURL(CH.npc(id), pose, f % n, { scale: 6 })); };

  // ---------------------------------------------------------------- 一次試玩＝一個 ctx：計時、手勢、音樂全部掛在上面，停掉就一起收
  function mk(box, poster) {
    const T = new Set(), offs = []; let dead = false, au = null;
    const c = {
      box, poster, get dead() { return dead; },
      after(ms, fn) { if (poster) return; const t = setTimeout(() => { T.delete(t); if (!dead) fn(); }, ms); T.add(t); return t; },
      cancel(t) { clearTimeout(t); T.delete(t); },
      every(ms, fn) { const g = () => { fn(); c.after(ms, g); }; c.after(ms, g); },
      loop(fn) { if (poster) return; let last = performance.now(); const f = n => { if (dead) return; const dt = clamp(n - last, 0, 50); last = n; if (fn(dt, n) !== false) requestAnimationFrame(f); }; requestAnimationFrame(f); },
      on(e, ev, fn, o) { if (poster) return; e.addEventListener(ev, fn, o); offs.push(() => e.removeEventListener(ev, fn, o)); },
      tap(e, fn) { c.on(e, 'click', x => { x.stopPropagation(); fn(x); }); },
      song(card, o) { c.hush(); if (poster || !SND.on) return null; o = o || {}; au = new Audio(card.prev); au.loop = !!o.loop; au.volume = o.vol || .7; au.preservesPitch = au.mozPreservesPitch = au.webkitPreservesPitch = false; if (o.rate) au.playbackRate = o.rate; const p = au.play(); if (p && p.catch) p.catch(() => {}); return au; },
      hush() { if (au) { try { au.pause(); } catch (_) {} au = null; } },
      stop() { dead = true; T.forEach(clearTimeout); T.clear(); offs.forEach(f => f()); c.hush(); }
    };
    return c;
  }
  // 拖：down／move／up 都給舞台裡的座標 x,y、起手到現在的 dx,dy、目前速度 vx（px/ms）
  function drag(ctx, node, h) {
    let id = null, x0 = 0, y0 = 0, t0 = 0, lx = 0, ly = 0, lt = 0, vx = 0, vy = 0;
    const info = e => { const r = ctx.box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, dx: e.clientX - x0, dy: e.clientY - y0, vx, vy, ms: performance.now() - t0 }; };
    ctx.on(node, 'pointerdown', e => { if (id != null || (e.target.closest && e.target.closest('button') && e.target.closest('button') !== node)) return; id = e.pointerId; try { node.setPointerCapture(id); } catch (_) {} x0 = lx = e.clientX; y0 = ly = e.clientY; t0 = lt = performance.now(); vx = vy = 0; if (h.down) h.down(info(e)); });
    ctx.on(node, 'pointermove', e => { if (e.pointerId !== id) return; const n = performance.now(), dt = Math.max(1, n - lt); vx = vx * .5 + (e.clientX - lx) / dt * .5; vy = vy * .5 + (e.clientY - ly) / dt * .5; const q = info(e); q.mx = e.clientX - lx; q.my = e.clientY - ly; lx = e.clientX; ly = e.clientY; lt = n; if (h.move) h.move(q); });
    const up = c => e => { if (e.pointerId !== id) return; id = null; const q = info(e); q.cancel = c; if (h.up) h.up(q); };
    ctx.on(node, 'pointerup', up(false)); ctx.on(node, 'pointercancel', up(true));
  }
  function clock(ctx, sec, done) {
    const t = el('div', 'tm', '<i></i>'), i = t.firstChild; ctx.box.append(t); let left = sec * 1000, off = false;
    ctx.loop(dt => { if (off) return false; left -= dt; const k = Math.max(0, left / (sec * 1000)); i.style.transform = `scaleX(${k})`; t.classList.toggle('low', k < .3); if (left <= 0) { off = true; done(); return false; } });
    return { stop() { off = true; }, cut(ms) { left -= ms; }, get left() { return left; } };
  }
  function float(ctx, x, y, txt, bad) { const f = el('div', 'fl' + (bad ? ' bad' : ''), txt); f.style.left = x + 'px'; f.style.top = y + 'px'; ctx.box.append(f); f.style.left = clamp(x, 6, ctx.box.clientWidth - f.offsetWidth - 6) + 'px'; setTimeout(() => f.remove(), 1050); }
  function actor(ctx, id, x, y) {
    const a = el('div', 'ac'), im = new Image(); im.alt = ''; a.append(im); a.style.left = x + 'px'; a.style.top = y + 'px'; let pose = 'idle', f = 0, tk = 0;
    const draw = () => { im.src = spr(id, pose, f); }; draw(); ctx.every(430, () => { f++; draw(); });
    a.pose = (p, ms) => { pose = p; f = 0; draw(); const me = ++tk; if (ms) ctx.after(ms, () => { if (me === tk) { pose = 'idle'; draw(); } }); return a; };
    a.act = c => { a.classList.remove('jump', 'no'); void a.offsetWidth; a.classList.add(c); return a; }; return a;
  }
  const say = (txt, st, up) => { const s = el('div', 'say' + (up ? ' up' : ''), txt); Object.assign(s.style, st); if (st.tail) s.style.setProperty('--tail', st.tail); return s; };
  const nums = c => ['c', 'o', 'h'].map(k => `<span class="k" style="--kc:${K[k][1]}">${K[k][0]} ${c[k]}</span>`).join('');

  // ================================================================ 1 翻箱撿漏
  function d1(ctx) {
    const b = ctx.box; b.classList.add('d1');
    const hi = shuf(NORM.filter(c => c.rar === 'epic' || c.rar === 'legendary')), lo = shuf(NORM.filter(c => c.rar === 'common')), mid = shuf(NORM.filter(c => c.rar === 'rare' || c.rar === 'uncommon'));
    let L = hi.slice(0, 2).map((c, i) => ({ c, tag: [300, 500][i], leak: 1 })).concat(hi.slice(2, 5).map(c => ({ c, tag: c.price })), lo.slice(0, 7).map((c, i) => ({ c, tag: 300 + (i % 4) * 100 })), mid.slice(0, 12).map(c => ({ c, tag: c.price })));
    do L = shuf(L); while (L.slice(0, 4).some(x => x.leak) || L.slice(-2).some(x => x.leak));
    const rail = el('div', 'rail'), inf = el('div', 'inf'), take = btn('就這張', 'take'), els = L.map(x => { const r = el('div', 'rc'); r.append(el('span', 'tag', money(x.tag))); rail.append(r); return r; });
    b.append(rail, el('div', 'box'), inf, take);
    let pos = 1, cur = -1, p0 = 0;
    const draw = () => {
      els.forEach((r, i) => {
        const d = i - pos, a = Math.abs(d), s = Math.sign(d); if (a > 4.4) { r.style.display = 'none'; return; } r.style.display = '';
        if (!r.dataset.f) { r.dataset.f = 1; r.prepend(cover(L[i].c)); r.firstChild.style.cssText += ';width:100%;height:100%'; }
        const m = a < .5; r.classList.toggle('mid', m); r.lastChild.style.opacity = m ? 1 : 0; r.style.zIndex = 60 - Math.round(a * 10);
        r.style.transform = m ? 'translateX(0) translateZ(0) rotateY(0deg)' : `translateX(${s * (66 + a * 27)}px) translateZ(${-50 - a * 26}px) rotateY(${-s * 58}deg)`;
      });
      const n = clamp(Math.round(pos), 0, L.length - 1);
      if (n !== cur) { if (cur >= 0) sfx('tick'); cur = n; const c = L[n].c; inf.innerHTML = `<b>${esc(c.artist)}《${esc(c.album)}》</b><div>${nums(c)}</div>`; }
    };
    draw();
    drag(ctx, b, { down() { p0 = pos; }, move(q) { pos = clamp(p0 - q.dx / 38, 0, L.length - 1); draw(); }, up(q) { pos = clamp(Math.round(pos - (q.cancel ? 0 : q.vx * 3)), 0, L.length - 1); draw(); } });
    const bad = L.filter(x => x.leak); ctx.dbg = () => ({ cur, leak: L.findIndex(x => x.leak), n: L.length });
    const t = clock(ctx, 20, () => ctx.end(false, '時間到，箱子收走了', `標太低的是《${esc(bad[0].c.album)}》跟《${esc(bad[1].c.album)}》。`, bad[0].c));
    ctx.tap(take, () => { t.stop(); const x = L[cur]; if (x.leak) ctx.end(true, '撿到了！', `行情 ${money(x.c.price)}，你只付 ${money(x.tag)}。`, x.c); else ctx.end(false, '它就值這個價', '沒虧，也沒賺。這箱有兩張標得太低，再找找看。', x.c); });
  }

  // ================================================================ 2 調轉速
  function d2(ctx) {
    const b = ctx.box; b.classList.add('d2');
    const card = shuf([by('Daft Punk', 'Random'), by('Michael Jackson', 'Thriller'), by('Stevie Wonder', 'Innervisions'), by('Miki Matsubara', 'Pocket'), by('五月天', '人生海海'), by('Janet Jackson', 'Control')].filter(Boolean))[0];
    let dots = ''; for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180; dots += `<rect x="-3" y="-4" width="6" height="8" fill="#f1e8d0" transform="translate(${(108 + 97 * Math.cos(a)).toFixed(2)} ${(108 + 97 * Math.sin(a)).toFixed(2)}) rotate(${i * 6})"/>`; }
    const pl = el('div', 'plat', `<svg viewBox="0 0 216 216"><g>${dots}</g></svg>`), g = pl.querySelector('g'), disc = el('div', 'disc'), lamp = el('div', 'lamp', '<i></i><span>轉速</span>'), fad = el('div', 'fad', '<div class="ln"></div><div class="kb"></div><em style="left:0">轉慢一點</em><em style="right:0">轉快一點</em>'), kb = fad.querySelector('.kb');
    disc.append(cover(card)); pl.append(disc); b.append(pl, lamp, fad);
    const need = (rnd(2) ? 1 : -1) * (6 + Math.random() * 5); let f = 0, f0 = 0, hold = 0, rot = 0, spin = 0, ok = false, t0 = performance.now();
    const W = () => fad.clientWidth - 28, put = () => { kb.style.left = 14 + (f + 14) / 28 * W() + 'px'; }; requestAnimationFrame(put); put();
    const au = ctx.song(card, { loop: true, rate: 1 + need / 100 }); ctx.dbg = () => ({ need, f, rate: au ? au.playbackRate : null, playing: !!au && !au.paused });
    drag(ctx, fad, { down(q) { f0 = f; }, move(q) { if (ok) return; f = clamp(f0 + q.dx / W() * 28 * .8, -14, 14); put(); if (au) au.playbackRate = 1 + (need + f) / 100; } });
    ctx.loop(dt => {
      const err = ok ? 0 : need + f; spin += 200 * (1 + err / 100) * dt / 1000; rot += err * 8 * dt / 1000; disc.style.transform = `rotate(${spin}deg)`; g.setAttribute('transform', `rotate(${rot} 108 108)`);
      const near = Math.abs(err) < .7; lamp.classList.toggle('ok', near); hold = near ? hold + dt : 0;
      if (hold > 1000 && !ok) { ok = true; if (au) au.playbackRate = 1; sfx('ding'); const s = (performance.now() - t0) / 1000, pay = s < 8 ? 500 : s < 16 ? 400 : 300; ctx.after(1700, () => ctx.end(true, '對了，就是這個速度', `工錢 ${money(pay)}。越快調好，拿越多。`, card)); }
    });
  }

  // ================================================================ 3 停電找片
  function d3(ctx) {
    const b = ctx.box; b.classList.add('d3'); const L = shuf(NORM).slice(0, 20), t = L[5 + rnd(10)], gr = el('div', 'gr'), ask = el('div', 'ask', `老闆：「幫我拿這張。」`), dark = el('div', 'dark');
    const cs = L.map(c => { const v = cover(c); gr.append(v); return v; }); b.append(gr, dark, ask);
    const lit = (x, y) => { dark.style.setProperty('--x', x + 'px'); dark.style.setProperty('--y', y + 'px'); };
    if (ctx.poster) { b.classList.add('off'); lit(120, 170); return; }
    const big = el('div', 'big'); big.append(cover(t), el('div', '', `《${esc(t.album)}》`)); b.append(big); let live = false, tm = null; ctx.dbg = () => ({ live, i: L.indexOf(t) });
    ctx.after(2000, () => { big.remove(); b.classList.add('off'); lit(180, 200); sfx('ko'); ask.innerHTML = `停電了。用手指照，找到就按它`; live = true; tm = clock(ctx, 15, () => { b.classList.remove('off'); cs[L.indexOf(t)].style.outline = '4px solid #ffd84a'; ctx.end(false, '電來了，還沒找到', `在這裡：《${esc(t.album)}》。`, t); }); });
    const at = (x, y) => { const r0 = b.getBoundingClientRect(); return cs.findIndex(v => { const r = v.getBoundingClientRect(); return x >= r.left - r0.left && x <= r.right - r0.left && y >= r.top - r0.top && y <= r.bottom - r0.top; }); };
    drag(ctx, b, { down(q) { if (live) lit(q.x, q.y); }, move(q) { if (live) lit(q.x, q.y); }, up(q) {
      if (!live || q.cancel || q.ms > 400 || Math.hypot(q.dx, q.dy) > 12) return; const i = at(q.x, q.y); if (i < 0) return;
      if (L[i] === t) { live = false; tm.stop(); b.classList.remove('off'); cs[i].style.outline = '4px solid #ffd84a'; sfx('readHit'); ctx.after(500, () => ctx.end(true, '摸黑也找得到', `《${esc(t.album)}》半價讓你帶走。`, t)); }
      else { sfx('hurt', { q: .4 }); tm.cut(2000); float(ctx, q.x - 24, q.y - 20, '少 2 秒', true); }
    } });
  }

  // ================================================================ 4 歸架
  function d4(ctx) {
    const b = ctx.box; b.classList.add('d4'); const P = k => shuf(NORM.filter(c => c.only && c.main === k)), L = shuf([].concat(P('c').slice(0, 4), P('o').slice(0, 3), P('h').slice(0, 3))), pile = el('div', 'pile'), n = { o: 0, c: 0, h: 0 }, bx = {};
    [['o', '1.5%', '← '], ['c', '34.5%', '↓ '], ['h', '67.5%', '→ ']].forEach(([k, x, a]) => { const e = bx[k] = el('div', 'bx', `${a}${K[k][0]}<small>0 張</small>`); e.style.left = x; e.style.setProperty('--kc', K[k][1]); b.append(e); ctx.tap(e, () => go(k)); });
    b.append(pile); let i = 0, ok = 0, top = null, busy = false;
    const next = () => {
      if (i >= L.length) { tm.stop(); fin(); return; } const c = L[i]; top = el('div', 'pc'); top.append(cover(c)); top.append(el('ul', '', ['c', 'o', 'h'].map(k => `<li style="--kc:${K[k][1]}"><b>${K[k][0]}</b><i style="width:${c[k] * 19}px"></i>${c[k]}</li>`).join(''))); pile.append(top); busy = false;
      if (L[i + 1]) new Image().src = L[i + 1].cover;
    };
    const fin = () => ctx.end(ok >= 8, ok === L.length ? '全部收對！' : `收對 ${ok} 張`, `工錢 ${money(ok * 30 + (ok === L.length ? 200 : 0))}${ok === L.length ? '，全對多 $200' : ''}。哪一派在哪邊，收過一次就記得了。`);
    function go(k) {
      if (busy || !top || ctx.dead) return; busy = true; const c = L[i++], me = top, hit = c.main === k; me.style.transition = 'transform .2s ease-in,opacity .2s'; me.style.transform = k === 'o' ? 'translate(-190px,120px) rotate(-20deg) scale(.4)' : k === 'h' ? 'translate(190px,120px) rotate(20deg) scale(.4)' : 'translate(0,170px) scale(.4)'; me.style.opacity = .2; ctx.after(200, () => me.remove());
      if (hit) { ok++; n[k]++; bx[k].lastChild.textContent = n[k] + ' 張'; bx[k].classList.add('hit'); ctx.after(140, () => bx[k].classList.remove('hit')); sfx('pocket'); }
      else { sfx('hurt', { q: .4 }); const r = bx[k]; float(ctx, r.offsetLeft + 20, r.offsetTop - 22, '放錯了', true); }
      ctx.after(130, next);
    }
    if (ctx.poster) { const c = L[0]; i = 0; top = null; next(); return; }
    const tm = clock(ctx, 18, fin); next(); ctx.dbg = () => ({ i, k: L[i] && L[i].main, busy, ok });
    drag(ctx, pile, { move(q) { if (top && !busy) { top.style.transition = 'none'; top.style.transform = `translate(${q.dx}px,${Math.max(-10, q.dy)}px) rotate(${q.dx / 12}deg)`; } }, up(q) {
      if (!top || busy) return; const k = Math.abs(q.dx) > 44 && Math.abs(q.dx) > q.dy * .8 ? (q.dx < 0 ? 'o' : 'h') : q.dy > 40 ? 'c' : null; if (k && !q.cancel) go(k); else { top.style.transition = 'transform .16s'; top.style.transform = ''; }
    } });
  }

  // ================================================================ 5 撕標籤
  function d5(ctx) {
    const b = ctx.box; b.classList.add('d5'); const c = shuf(NORM.filter(x => x.rar === 'uncommon'))[0], w = el('div', 'cvw'), stk = el('div', 'stk'), lab = el('div', 'lab', '$300<small>出清</small>'), curl = el('div', 'curl'), spd = el('div', 'spd', '<div class="ln"></div><i></i><em style="left:0">慢慢撕</em><em style="right:0">太快會破</em>'), nd = spd.querySelector('i');
    w.append(cover(c)); stk.append(lab, curl); w.append(stk); b.append(w, spd); let p = .1, p0 = 0, v = 0, moved = 0, hot = 0, done = false; const W = 150, LIM = .19;
    const draw = () => { const x = W * (1 - p), cw = Math.min(26, W * p * .7); lab.style.clipPath = `inset(0 ${(p * 100).toFixed(2)}% 0 0)`; curl.style.left = x - cw + 'px'; curl.style.width = cw + 'px'; }; draw();
    drag(ctx, stk, { down() { p0 = p; }, move(q) { if (done) return; const n = clamp(p0 - q.dx / W, p, 1); moved += (n - p) * W; if (n > p) { if (Math.floor(n * 12) !== Math.floor(p * 12)) sfx('scratch'); } p = n; draw(); if (p >= .985) win(); } });
    ctx.loop(dt => { if (done) return false; const now = moved / Math.max(1, dt); moved = 0; v = v * .8 + now * .2; nd.style.left = clamp(v / LIM * 62, 0, 100) + '%'; hot = v > LIM ? hot + dt : 0; if (hot > 70 && p < .97) rip(); });
    function rip() {
      done = true; sfx('scratch'); sfx('lose'); const gl = el('div', 'glue'), x = 100 * (1 - p); gl.style.clipPath = `polygon(${x}% 0,100% 0,100% 100%,${x}% 100%)`; w.append(gl);
      lab.style.clipPath = `polygon(0 0,${x}% 0,${x - 6}% 14%,${x + 3}% 28%,${x - 8}% 44%,${x + 2}% 60%,${x - 5}% 78%,${x + 1}% 100%,0 100%)`; curl.remove(); ctx.after(900, () => ctx.end(false, '撕破了', '封面留了一塊膠，賣相差一點，價錢照舊。', c));
    }
    function win() { done = true; stk.style.transition = 'transform .5s,opacity .5s'; stk.style.transform = 'translate(-120px,-60px) rotate(-30deg)'; stk.style.opacity = 0; sfx('ding'); ctx.after(800, () => ctx.end(true, '乾乾淨淨', '封面回來了，這張賣回去多 $400。', c)); }
  }

  // ================================================================ 6 顧店
  const ASK = [
    ['有日本的嗎？', c => c.reg === 'jp'], ['想找台灣的。', c => c.reg === 'tw'], ['80 年代的有嗎？', c => c.year >= 1980 && c.year < 1990], ['我要 70 年代的。', c => c.year >= 1970 && c.year < 1980],
    ['有沒有硬一點的？', c => c.only && c.main === 'h'], ['越少人聽過越好。', c => c.only && c.main === 'o'], ['來張爵士。', c => c.gen[0] === 'jazz'], ['2000 年以後的。', c => c.year >= 2000]
  ];
  function d6(ctx) {
    const b = ctx.box; b.classList.add('shop'); b.style.setProperty('--sx', '-52px'); b.style.setProperty('--sy', '-197px'); const who = shuf(['girl', 'cust2', 'dude', 'digger', 'e3']), Q = shuf(ASK).slice(0, 4), row = el('div', 'pickrow'), chip = el('div', 'chip', '小費 $0'); chip.style.cssText += ';left:10px;top:18px'; b.append(row, chip);
    let n = 0, sum = 0, good = 0;
    const deal = q => {
      const yes = shuf(NORM.filter(q[1]))[0], no = shuf(NORM.filter(c => !q[1](c) && c !== yes)).slice(0, 2), L = shuf([yes].concat(no)); row.innerHTML = '';
      return L.map(c => { const e = el('button'); e.type = 'button'; e.append(cover(c), el('div', '', `${c.year} ${REG[c.reg]}<br>${GEN[c.gen[0]] || ''}・<span class="k" style="--kc:${K[c.main][1]}">${K[c.main][0]} ${c.top}</span>`)); row.append(e); return [e, c === yes]; });
    };
    const one = () => {
      if (n >= Q.length) { ctx.end(good >= 3, `${Q.length} 位客人，${good} 位滿意`, `小費 ${money(sum)}。老闆回來：「還會顧店嘛。」`); return; }
      const q = Q[n], W = b.clientWidth, a = actor(ctx, who[n], W - 93, 118), s = say(q[0], { right: '22px', top: '66px', tail: '70%' }), pt = el('div', 'pat', '<i></i>'); n++; pt.style.cssText = `left:${W - 157}px;top:138px`; const opts = deal(q); ctx.dbg = () => ({ n, ok: opts.findIndex(x => x[1]), good });
      a.style.opacity = 0; a.style.transform = 'translateY(34px)'; b.append(a); requestAnimationFrame(() => requestAnimationFrame(() => { a.style.opacity = 1; a.style.transform = ''; })); sfx('pop'); b.append(s, pt); if (ctx.poster) { a.style.opacity = 1; a.style.transform = ''; return; }
      let left = 7000 - n * 600, all = left, over = false;
      const out = (ok, txt) => { over = true; s.innerHTML = txt; pt.remove(); a.pose(ok ? 'cheer' : 'hurt', 700).act(ok ? 'jump' : 'no'); ctx.after(900, () => { s.remove(); a.style.opacity = 0; a.style.transform = 'translateY(34px)'; ctx.after(320, () => { a.remove(); one(); }); }); };
      ctx.loop(dt => { if (over) return false; left -= dt; const k = Math.max(0, left / all); pt.firstChild.style.width = k * 100 + '%'; pt.classList.toggle('low', k < .35); if (left <= 0) { sfx('lose'); out(false, '算了，我改天再來。'); return false; } });
      opts.forEach(([e, ok]) => ctx.tap(e, () => { if (over) return; e.classList.add(ok ? 'ok' : 'no'); if (ok) { const tip = 100 + Math.round(left / all * 10) * 10; good++; sum += tip; chip.textContent = '小費 ' + money(sum); sfx('coin'); float(ctx, W - 134, 150, '+' + money(tip)); out(true, '就是這個！'); } else { sfx('hurt', { q: .4 }); out(false, '不是這種啦。'); } }));
    };
    one();
  }

  // ================================================================ 7 搶標
  function d7(ctx) {
    const b = ctx.box; b.classList.add('d7'); const c = shuf(NORM.filter(x => x.rar === 'epic'))[0], MK = 3000, CASH = 3500; let price = 800, lead = null, over = false, cnt = 0, tCnt = 0;
    const lot = el('div', 'lot'); lot.append(cover(c), el('small', '', `行情 ${money(MK)}`)); const now = el('div', 'now'), wal = el('div', 'wal', `你身上有 ${money(CASH)}`), ctl = el('div', 'ctl'), b1 = btn('加 $100'), b3 = btn('加 $300'), no = btn('不跟了'); ctl.append(b1, b3, no); b.append(lot, now, wal, ctl);
    const men = [['e1', '文青同好', 1500 + rnd(9) * 100, '12px'], ['e6', '音響發燒友', 1900 + rnd(13) * 100, null]].map(([id, nm, lim, left]) => { const e = el('div', 'bid', `<u></u>`), a = actor(ctx, id, 0, 0); if (left) e.style.left = left; else e.style.right = '12px'; e.append(a, el('b', '', nm)); b.append(e); return { e, a, nm, lim, u: e.firstChild, out: false }; });
    const show = () => { now.innerHTML = `${money(price)}<small>${lead ? (lead === 'me' ? '你最高' : lead.nm + '最高') : '起標價'}</small>`; b1.disabled = lead === 'me' || price + 100 > CASH; b3.disabled = lead === 'me' || price + 300 > CASH; }; show(); if (ctx.poster) { men[0].u.textContent = '$900！'; return; }
    const face = m => { const r = m.lim - price; if (r < 100) { m.out = true; m.u.textContent = '我不跟了'; m.a.pose('hurt'); m.e.classList.add('out'); } else if (r < 500) { m.u.textContent = '呃……'; m.a.act('no'); } };
    const reset = () => { cnt = 0; ctx.cancel(tCnt); tCnt = ctx.after(1500, count); };
    const count = () => { if (over || !lead) { if (!over) { tCnt = ctx.after(1200, count); if (men.every(m => m.out) && !lead) fin(); } return; } cnt++; sfx('slam', { q: .5 }); now.querySelector('small').textContent = ['', '一次', '兩次', '三次！'][cnt]; if (cnt >= 3) { over = true; ctx.after(500, fin); return; } tCnt = ctx.after(1000, count); };
    const bid = (who, add) => { if (over) return; price += add; lead = who; sfx('tick'); show(); reset(); men.forEach(m => { if (!m.out && m !== who) face(m); }); plan(); };
    const plan = () => { const ms = men.filter(m => !m.out && lead !== m && m.lim >= price + 100); if (!ms.length) return; const m = ms[rnd(ms.length)], at = price; ctx.after(700 + rnd(900), () => { if (over || at !== price || m.out || lead === m) return; const add = m.lim - price > 700 && rnd(2) ? 200 : 100; m.u.textContent = money(price + add) + '！'; m.a.pose('point', 500); bid(m, add); }); };
    const fin = () => { over = true; if (lead === 'me') { const g = MK - price; ctx.end(g > 0, `${money(price)} 成交，歸你`, g > 0 ? `行情 ${money(MK)}，等於賺 ${money(g)}。` : g === 0 ? '剛好是行情，沒賺沒賠。' : `比行情多付了 ${money(-g)}。喊到上頭就是這樣。`, c); } else ctx.end(false, `被${lead ? lead.nm : '別人'}標走了`, `他付了 ${money(price)}。${price < MK ? `離行情還有 ${money(MK - price)}，其實可以再跟。` : '這個價不跟是對的。'}`, c); };
    ctx.tap(b1, () => { if (!b1.disabled) bid('me', 100); }); ctx.tap(b3, () => { if (!b3.disabled) bid('me', 300); }); ctx.tap(no, () => { if (over) return; b1.disabled = b3.disabled = no.disabled = true; if (lead === 'me') { return; } ctx.after(300, () => { if (!lead) lead = men[0]; }); }); plan(); reset(); ctx.dbg = () => ({ price, lead: lead === 'me' ? 'me' : lead && lead.nm, lim: men.map(m => m.lim), out: men.map(m => m.out) });
  }

  // ================================================================ 8 手下敗將留下來
  function d8(ctx) {
    const b = ctx.box; b.classList.add('shop'); b.style.setProperty('--sx', '-35px'); b.style.setProperty('--sy', '-293px'); const chip = el('div', 'chip', '今晚贏了 0 位'), more = btn('再贏一場', 'go'); chip.style.cssText += ';left:10px;top:10px'; more.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);bottom:14px;z-index:15;min-width:150px'; b.append(chip, more);
    const half = shuf(NORM.filter(c => c.rar === 'epic'))[0], sig = shuf(NORM.filter(c => c.rar === 'uncommon'))[0], W = b.clientWidth, POS = [[26, 116], [W - 99, 112], [86, 168], [W - 70, 176]];
    const G = [
      { id: 'e1', nm: '文青同好', ic: '$', run(done) { sheet(`${this.nm}：「輸你了。這張我聽膩了，半價給你。」`, half, [['$1,500 買下', () => { sfx('coin'); done('+《' + esc(half.album) + '》'); }], ['先不用', () => done()]]); } },
      { id: 'e2', nm: '社團學長', ic: '?', run(done) { sheet(`${this.nm}：「下一位我認識，他開場一定先出冷門。」`, null, [['記下來', () => { sfx('readHit'); note(); done(); }]]); } },
      { id: 'e4', nm: '二手店老闆', ic: 'VS', run(done) { rematch(this.nm, done); } },
      { id: 'e6', nm: '音響發燒友', ic: '+', run(done) { sheet(`${this.nm}：「你的唱片灰塵好多，我幫你擦一張。」`, sig, [['交給他', () => { sfx('water'); done('片況 VG → NM'); }]]); } }
    ]; let n = 0, did = 0, open = null;
    const shut = () => { if (open) { open.remove(); open = null; } more.style.display = n < G.length ? '' : 'none'; };
    function sheet(txt, card, bs) { shut(); more.style.display = 'none'; open = el('div', 'sheet'); const rw = el('div', 'rw'); if (card) rw.append(cover(card)); bs.forEach(([t, fn], i) => { const x = btn(t, i ? '' : 'go'); rw.append(x); ctx.tap(x, fn); }); open.append(el('p', '', txt), rw); b.append(open); }
    function rematch(nm, done) {
      const his = Math.random() < .75 ? 'h' : 'o'; shut(); more.style.display = 'none'; open = el('div', 'sheet', `<p>${nm}：「不服。再比一手，輸了這張給你。」<br>他剛剛一直出硬蕊。你出？</p>`); const t = el('div', 'tri'); ['c', 'o', 'h'].forEach(k => { const x = el('button', '', K[k][0]); x.type = 'button'; x.style.setProperty('--kc', K[k][1]); t.append(x); ctx.tap(x, () => { const w = BEAT[k] === his ? 1 : k === his ? 0 : -1; sfx('slam'); sheet(`他出${K[his][0]}，你出${K[k][0]}。${w > 0 ? '你又贏了，這張歸你！' : w === 0 ? '平手，他說改天再來。' : '這次他贏了，舒服多了。'}`, w > 0 ? sig : null, [['好', () => done(w > 0 ? '+《' + esc(sig.album) + '》' : null)]]); if (w > 0) ctx.after(200, () => sfx('win')); }); }); open.append(t); b.append(open);
    }
    function note() { const x = el('div', 'chip', '下一位：開場出' + K.o[0]); x.style.cssText += ';right:10px;top:10px;color:#6a3fa0'; b.append(x); }
    const add = () => {
      const g = G[n], [x, y] = POS[n]; n++; const a = actor(ctx, g.id, x, y), bu = el('button', 'bub', g.ic); bu.type = 'button'; if (g.ic === 'VS') bu.style.width = '36px'; bu.style.left = x + 9 + 'px'; bu.style.top = y - 34 + 'px'; a.style.zIndex = 5 + n; a.style.opacity = 0; b.append(a, bu); requestAnimationFrame(() => { a.style.opacity = 1; }); chip.textContent = `今晚贏了 ${n} 位`; shut();
      const go = () => { if (open || !bu.isConnected) return; g.run(txt => { shut(); bu.remove(); a.pose('cheer', 900).act('jump'); if (txt) float(ctx, clamp(x - 30, 8, 230), y - 26, txt); if (++did >= G.length) ctx.after(1300, () => ctx.end(true, '這一晚沒有白贏', '贏一位，店裡就多一個人、多一件事。打到傳說藏家的時候，整間店都在看。')); }); }; ctx.tap(bu, go); ctx.tap(a, go);
    };
    add(); if (ctx.poster) { add(); add(); more.style.display = 'none'; return; } ctx.tap(more, () => { if (!open && n < G.length) { sfx('win'); add(); } });
  }

  // ================================================================ 9 店裡你來放
  function d9(ctx) {
    const b = ctx.box; b.classList.add('shop', 'd9'); b.style.setProperty('--sx', '-35px'); b.style.setProperty('--sy', '-322px'); const P = (k, n) => shuf(NORM.filter(c => c.only && c.main === k && c.top >= 4)).slice(0, n), L = shuf(P('c', 2).concat(P('o', 2), P('h', 1))), deck = el('div', 'deck', '<i></i>'), hand = el('div', 'hand'), chip = el('div', 'chip', '小費 $0'); chip.style.cssText += ';left:50%;transform:translateX(-50%);top:12px'; b.append(deck, hand, chip);
    const G = shuf([['o', 1], ['o', 2], ['c', 2], ['h', 3]]).map(([k, p], i) => { const W = b.clientWidth, [x, y] = [[18, 64], [66, 160], [W - 116, 160], [W - 68, 64]][i], a = actor(ctx, ['girl', 'cust2', 'dude', 'digger'][i], x, y), t = el('div', 'tst', pill(k) + '<s></s>'), g = { k, p, max: p, a, t, x, y, st: 0 }; t.style.left = x + 'px'; t.style.top = y - 34 + 'px'; b.append(a, t); g.draw = () => { t.lastChild.innerHTML = Array.from({ length: g.max }, (_, j) => `<i class="${j < g.p ? '' : 'e'}"></i>`).join(''); }; g.draw(); return g; });
    let busy = false, plays = 0, sum = 0;
    const put = (e, c) => {
      if (busy || e.classList.contains('used')) return; busy = true; plays++; const r = e.querySelector('.cv').getBoundingClientRect(), r0 = b.getBoundingClientRect(), f = cover(c, 'fly'); f.style.cssText += `;left:${r.left - r0.left}px;top:${r.top - r0.top}px;width:${r.width}px;height:${r.height}px`; b.append(f); e.classList.add('used'); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.left = deck.offsetLeft + 14 + 'px'; f.style.top = '116px'; f.style.width = f.style.height = '34px'; }));
      ctx.after(400, () => { f.remove(); const i = deck.firstChild; i.innerHTML = ''; i.append(cover(c)); deck.classList.add('go'); sfx('needle'); ctx.song(c, { vol: .75 }); });
      ctx.after(1100, () => { G.forEach((g, j) => { if (g.st) return; if (g.k === c.main) { g.st = 1; g.t.remove(); g.a.pose('cheer', 2600).act('jump'); const tip = c.top * 40; sum += tip; ctx.after(j * 160, () => { sfx('coin', { k: j }); float(ctx, g.x - 4, g.y - 24, '♪ ' + money(tip)); chip.textContent = '小費 ' + money(sum); }); } else { g.p--; g.draw(); if (g.p <= 0) { g.st = -1; g.t.remove(); g.a.pose('hurt').act('no'); ctx.after(700, () => { g.a.style.opacity = 0; float(ctx, g.x - 4, g.y, '走了', true); }); } } }); });
      ctx.after(4300, () => { busy = false; if (G.every(g => g.st) || plays >= 4) { const k = G.filter(g => g.st > 0).length; ctx.end(k >= 3, k === 4 ? '整間店都在點頭' : `${k} 位聽到想聽的`, `小費 ${money(sum)}。${k === 4 ? '順序排得剛剛好。' : '耐心少的先照顧，就留得住。'}`); } });
    };
    ctx.dbg = () => ({ busy, hand: L.map(c => c.main), who: G.map(g => [g.k, g.p, g.st]) });
    L.forEach(c => { const e = el('button', '', `<span class="k" style="--kc:${K[c.main][1]}">${K[c.main][0]} ${c.top}</span>`); e.type = 'button'; const v = cover(c); v.style.setProperty('--kc', K[c.main][1]); e.prepend(v); hand.append(e);
      drag(ctx, e, { down() { }, move(q) { if (!busy && !e.classList.contains('used')) { v.style.position = 'relative'; v.style.zIndex = 30; v.style.transform = `translate(${q.dx}px,${q.dy}px)`; } }, up(q) { const on = !q.cancel && (Math.hypot(q.dx, q.dy) < 10 || q.y < 190); if (on) put(e, c); v.style.transform = ''; } }); });
  }

  // ================================================================ 10 三張換一張
  function d10(ctx) {
    const b = ctx.box; b.classList.add('d10'); const P = n => NORM.filter(c => c.only && c.top === n), pk = (n, k, m) => shuf(P(n).filter(c => c.main === k)).slice(0, m);
    let bag = shuf(pk(3, 'c', 2).concat(pk(3, 'o', 1), pk(3, 'h', 2), pk(4, 'c', 2), pk(4, 'o', 2), pk(4, 'h', 1))); const tray = el('div', 'tray'), sl = [0, 1, 2].map(() => el('div', 'sl')), out = el('div', 'out', '?'), tip = el('div', 'tip'), grid = el('div', 'bag'), go = btn('換', 'do go'); tray.append(...sl, el('span', 'eq', '→'), out); b.append(tray, tip, grid, go);
    const S = []; let done = false; const els = bag.map(c => { const e = el('button', '', `<em style="--kc:${K[c.main][1]}">${c.top}</em>`); e.type = 'button'; const v = cover(c); v.style.setProperty('--kc', K[c.main][1]); e.append(v); grid.append(e); ctx.tap(e, () => { if (done || S.length >= 3 || S.includes(c) || (S[0] && S[0].top !== c.top)) { if (S[0] && S[0].top !== c.top) sfx('hurt', { q: .3 }); return; } S.push(c); sfx('select'); draw(); }); return e; });
    const kind = () => { const m = {}; S.forEach(c => { m[c.main] = (m[c.main] || 0) + 1; }); return Object.keys(m).find(k => m[k] >= 2) || null; };
    function draw() {
      sl.forEach((s, i) => { s.innerHTML = ''; const c = S[i]; if (c) { s.append(cover(c), el('em', '', c.top)); s.lastChild.style.setProperty('--kc', K[c.main][1]); } }); els.forEach((e, i) => { e.classList.toggle('in', S.includes(bag[i])); e.classList.toggle('dim', !!S[0] && S[0].top !== bag[i].top); });
      go.disabled = S.length < 3; const k = kind(); tip.innerHTML = !S.length ? '選三張一樣星數的' : S.length < 3 ? `再選 ${3 - S.length} 張 ${S[0].top} 星的` : `會換到 ${S[0].top + 1} 星・${k ? `<span class="k" style="--kc:${K[k][1]}">${K[k][0]}</span>` : '哪一派不一定'}`;
    }
    sl.forEach((s, i) => ctx.tap(s, () => { if (!done && S[i]) { S.splice(i, 1); sfx('tick'); draw(); } })); draw(); if (ctx.poster) { const t = bag.filter(c => c.top === 4).slice(0, 2); S.push(...t); draw(); return; }
    ctx.dbg = () => ({ top: bag.map(c => c.top), main: bag.map(c => c.main) });
    ctx.tap(go, () => { if (S.length < 3 || done) return; done = true; const k = kind() || ['c', 'o', 'h'][rnd(3)], n = S[0].top + 1, r = shuf(NORM.filter(c => c.top === n && c.main === k && c.only && !bag.includes(c)))[0]; sfx('crate'); sl.forEach((s, i) => { s.style.transition = 'transform .35s ease-in,opacity .35s'; s.style.transform = `translateX(${(3 - i) * 66}px) scale(.3)`; s.style.opacity = 0; });
      ctx.after(420, () => { out.innerHTML = ''; out.append(cover(r), el('em', '', n)); out.lastChild.style.setProperty('--kc', K[k][1]); sfx('ding'); }); ctx.after(1500, () => ctx.end(true, `換到 ${n} 星・${K[k][0]}`, `《${esc(r.album)}》。背包少了兩張，好牌會更常上台。`, r)); });
  }

  // ================================================================ 11 鎖起來的櫃子
  function d11(ctx) {
    const b = ctx.box; b.classList.add('d11'); const prize = shuf([by('Pink Floyd', 'The Dark'), by('Radiohead', 'OK'), by('The Beatles', 'Abbey'), by('Michael Jackson', 'Thriller')].filter(Boolean))[0];
    const C3 = shuf([by('John Coltrane', 'Blue Train'), by('Daft Punk', 'Random'), by('五月天', '人生海海'), by('Stevie Wonder', 'Innervisions'), by('張懸', '神的遊戲'), by('Massive Attack', 'Mezz'), by('宇多田', 'First'), by('Miles Davis', 'Sketches'), by('The Who', 'The Who Sell')].filter(Boolean)).slice(0, 3), key = C3.map(c => c.year % 10);
    const cab = el('div', 'cab'), dr = el('div', 'dr'), lock = el('div', 'lock', '<p>裡面是一張頂點名盤。<br>密碼三碼。</p>'), dg = el('div', 'dg'), cl = el('div', 'cl'); cab.append(cover(prize), dr); lock.append(dg); b.append(cab, lock, cl); const V = [0, 0, 0]; let done = false; ctx.dbg = () => ({ key, V });
    const chk = () => { if (!done && V.every((v, i) => v === key[i])) { done = true; sfx('ding'); b.classList.add('open'); ctx.after(500, () => sfx('win')); ctx.after(2100, () => ctx.end(true, '開了！', `頂點名盤《${esc(prize.album)}》是你的。`, prize)); } };
    V.forEach((_, i) => { const e = el('button', '', '<div>0</div>'); e.type = 'button'; e.setAttribute('aria-label', `第 ${i + 1} 碼`); const d = e.firstChild; dg.append(e); let v0 = 0; const set = v => { v = ((v % 10) + 10) % 10; if (v !== V[i]) { V[i] = v; d.textContent = v; sfx('tick'); chk(); } };
      drag(ctx, e, { down() { v0 = V[i]; }, move(q) { if (!done && Math.abs(q.dy) > 8) set(v0 - Math.round(q.dy / 24)); }, up(q) { if (!done && !q.cancel && Math.abs(q.dy) <= 8) { const r = e.getBoundingClientRect(), r0 = b.getBoundingClientRect(); set(V[i] + (q.y + r0.top < r.top + r.height / 2 ? 1 : -1)); } } }); });
    C3.forEach((c, i) => { const e = el('button', 'shut', `贏第 ${i + 1} 場<br>打開提示`); e.type = 'button'; cl.append(e); let s = 0; const open = () => { s++; if (s === 1) { e.className = ''; e.innerHTML = ''; e.append(cover(c), el('div', '', `第 ${i + 1} 碼：<br>它的年份尾數`)); sfx('pop', { k: i }); } else if (s === 2) { e.lastChild.innerHTML = `<b style="font:700 17px/1.3 var(--mono)">${c.year} 年</b><br>《${esc(c.album.length > 9 ? c.album.slice(0, 8) + '…' : c.album)}》`; sfx('select'); } }; if (ctx.poster && i < 2) { s = 0; open(); } ctx.tap(e, open); });
  }

  // ================================================================ 12 把貓養熟
  // 正面坐著的橘貓（40×32 格）：先把整隻往外擴一格畫成深色外框，再上色
  function paintCat(g, o) {
    const C = { l: '#4a2509', o: '#e8963f', d: '#b9651f', w: '#fbeedb', p: '#f0a0a0', k: '#2c6e3a', b: '#191919' }, S = [], put = (x, y, w, h, c) => { g.fillStyle = C[c]; g.fillRect(x, y, w, h); };
    const oval = (cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry; if (u * u + v * v <= 1) S.push([x, y, c]); } }, box = (x, y, w, h, c) => { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) S.push([a, b, c]); };
    const t = o.tail ? 1 : 0; [[31, 27, 4, 3], [34, 23 - t, 3, 6], [35 + t, 18 - t, 3, 6]].forEach(r => box(...r, 'o')); box(35 + t, 17 - t, 3, 3, 'd');
    oval(20, 25, 12, 6.6, 'o'); oval(20, 26, 5, 5, 'w'); oval(15, 30, 3.4, 1.9, 'w'); oval(25, 30, 3.4, 1.9, 'w');
    for (let k = 0; k < 6; k++) { box(9 + (o.mad ? -1 : 0), 2 + k + (o.mad ? 3 : 0), k + 1, 1, 'o'); box(30 - k + (o.mad ? 1 : 0), 2 + k + (o.mad ? 3 : 0), k + 1, 1, 'o'); }
    oval(20, 13, 12, 8.6, 'o'); g.clearRect(0, 0, 40, 32); S.forEach(([x, y]) => put(x - 1, y - 1, 3, 3, 'l')); S.forEach(([x, y, c]) => put(x, y, 1, 1, c));
    if (!o.mad) { put(10, 5, 2, 2, 'p'); put(28, 5, 2, 2, 'p'); } [[17, 5, 1, 4], [19, 4, 2, 5], [22, 5, 1, 4], [9, 12, 2, 1], [9, 15, 2, 1], [29, 12, 2, 1], [29, 15, 2, 1], [10, 23, 3, 1], [27, 23, 3, 1], [9, 26, 3, 1], [28, 26, 3, 1]].forEach(r => put(...r, 'd'));
    [[16, 16, 8, 3], [17, 19, 6, 1]].forEach(r => put(...r, 'w')); put(19, 15, 2, 2, 'p'); put(18, 18, 1, 1, 'l'); put(21, 18, 1, 1, 'l'); put(19, 17, 2, 1, 'l');
    if (o.shut) { [13, 24].forEach(x => { put(x, 13, 3, 1, 'l'); put(x - 1, 12, 1, 1, 'l'); put(x + 3, 12, 1, 1, 'l'); }); } else [13, 24].forEach(x => { put(x - 1, 11, 4, 4, 'k'); put(x, 11 + (o.mad ? 1 : 0), 2, 4 - (o.mad ? 1 : 0), 'b'); put(x, 11 + (o.mad ? 1 : 0), 1, 1, 'w'); if (o.mad) put(x - 1, 11, 4, 1, 'l'); });
    [[3, 14, 4, 1], [3, 17, 4, 1], [33, 14, 4, 1], [33, 17, 4, 1]].forEach(r => put(...r, 'w'));
  }
  function d12(ctx) {
    const b = ctx.box; b.classList.add('d12'); const cat = el('div', 'cat'), cv = D.createElement('canvas'), g = cv.getContext('2d'), lv = el('div', 'lv', '<span>不理你</span><div class="ba"><i></i></div>'), tl = el('div', 'tl'); cv.width = 40; cv.height = 32; cat.append(cv); b.append(lv, cat, tl); let shutEye = 0, mad = 0, tail = 0, tn = 0;
    const paint = () => paintCat(g, { shut: shutEye > 0 && !mad, mad: mad > 0, tail }); paint();
    ctx.every(170, () => { tn++; if (mad) mad--; if (shutEye > 0) shutEye--; else if (!rnd(20)) shutEye = 1; tail = Math.floor(tn / (mad ? 1 : 5)) % 2; paint(); });
    const V = { can: 0, comb: 0, pet: 0 }, MAX = { can: 30, comb: 40, pet: 30 }; let mode = 'can', path = 0, done = false;
    const sum = () => V.can + V.comb + V.pet, show = () => { const s = sum(); lv.firstChild.textContent = s >= 100 ? '跟你最好' : s >= 65 ? '會跟著你' : s >= 30 ? '肯讓你摸' : '不理你'; lv.querySelector('i').style.width = Math.min(100, s) + '%'; if (s >= 100 && !done) fin(); };
    const add = (m, n) => { const o = V[m]; V[m] = clamp(o + n, 0, MAX[m]); if (V[m] >= MAX[m] && o < MAX[m]) { const t = T3.find(x => x[0] === m)[2]; t.disabled = true; const nx = T3.find(x => V[x[0]] < MAX[x[0]]); if (nx) sel(nx[0]); } show(); };
    const T3 = [['can', '罐罐'], ['comb', '梳毛'], ['pet', '摸頭']].map(([m, t]) => { const e = btn(t); tl.append(e); ctx.tap(e, () => { if (!e.disabled) { sel(m); sfx('select'); } }); return [m, t, e]; }); function sel(m) { mode = m; path = 0; T3.forEach(x => x[2].classList.toggle('sel', x[0] === m)); } sel('can');
    const bob = () => { cat.classList.remove('bob', 'mad'); void cat.offsetWidth; cat.classList.add('bob'); }, fur = (x, y) => { for (let i = 0; i < 3; i++) { const f = el('i', 'fur'); f.style.cssText = `left:${x}px;top:${y}px;--dx:${rnd(80) - 40}px;--dy:${-20 - rnd(40)}px`; b.append(f); setTimeout(() => f.remove(), 920); } };
    drag(ctx, cat, { move(q) {
      if (done || mode === 'can') return; path += Math.hypot(q.mx, q.my); const v = Math.hypot(q.vx, q.vy); if (v > 1.9) { path = 0; cat.classList.remove('bob', 'mad'); void cat.offsetWidth; cat.classList.add('mad'); mad = 6; paint(); if (V[mode] > 0) add(mode, -3); float(ctx, q.x - 20, q.y - 30, '太用力了', true); sfx('feintHit'); return; }
      if (path > 46) { path = 0; add(mode, mode === 'comb' ? 6 : 5); if (mode === 'comb') { fur(q.x, q.y); sfx('tick'); } else { float(ctx, q.x - 6, q.y - 26, '♥'); sfx('select'); } shutEye = 4; paint(); }
    }, up(q) { if (done || mode !== 'can' || q.cancel || Math.hypot(q.dx, q.dy) > 14) return; add('can', 15); bob(); sfx('pop'); float(ctx, 150, 90, '嚼嚼嚼'); shutEye = 4; paint(); } });
    function fin() { done = true; const c = shuf(NORM.filter(x => x.rar === 'uncommon' || x.rar === 'epic'))[0]; sfx('ding'); ctx.after(700, () => { cat.style.transform = 'translateX(330px)'; }); ctx.after(1700, () => { const v = cover(c); v.style.cssText += ';position:absolute;left:84px;top:104px;width:72px;height:72px;transform:rotate(-7deg)'; cat.append(v); cat.style.transform = ''; }); ctx.after(2700, () => ctx.end(true, '牠叼了一張回來', `《${esc(c.album)}》。之後對決時，牠偶爾會跳上桌，幫你擋一次。`, c)); }
    show();
  }

  // ================================================================ 清單
  const GROUPS = [
    ['動手玩', '每個空檔輪一個'], ['跟人玩', '每個空檔來一個'], ['整趟慢慢完成', '會影響背包，打到傳說藏家都還在']
  ];
  const IDEAS = [
    { g: 0, n: 1, rk: 1, t: '翻箱撿漏', one: '老闆剛收一箱，標籤貼得很隨便。左右滑著翻，找出數字高、卻標得很便宜的，按「就這張」。', get: '用零頭買走好唱片', time: '20 秒', learn: '沒有', run: d1 },
    { g: 0, n: 2, t: '調轉速', one: '唱盤轉速跑掉了，音樂聽起來怪怪的。推桿慢慢推，推到聲音對了、盤邊的白點停住。', get: '工錢，越快越多', time: '10 秒', learn: '沒有', run: d2 },
    { g: 0, n: 3, t: '停電找片', one: '先看一眼要找哪張，接著停電。手指就是手電筒，摸黑把它找出來。', get: '找到的唱片半價', time: '15 秒', learn: '沒有', run: d3 },
    { g: 0, n: 4, t: '歸架', one: '客人翻過的唱片亂成一疊。哪一派最高，就往哪一派的箱子滑。', get: '工錢，全對多給', time: '18 秒', learn: '沒有，順便記熟三派', run: d4 },
    { g: 0, n: 5, t: '撕標籤', one: '封面黏著舊標籤。按住右邊慢慢往左撕，太快就破。', get: '撕乾淨的賣比較多錢', time: '5 秒', learn: '沒有', run: d5 },
    { g: 1, n: 6, rk: 1, t: '顧店', one: '老闆去倉庫，換你站櫃檯。客人說想找什麼，從三張裡挑一張給他，等太久他就走。', get: '小費，越快越多', time: '25 秒', learn: '沒有', run: d6 },
    { g: 1, n: 7, t: '搶標', one: '三個人搶同一張，喊到沒人跟為止。看他們的反應，快到極限會猶豫。', get: '低於行情就是賺到', time: '20 秒', learn: '沒有', run: d7 },
    { g: 1, n: 8, rk: 1, t: '手下敗將留下來', one: '被你打敗的人不走了。有人半價讓你一張，有人偷講下一位的習慣，有人不服要再比一手。', get: '每個人給的都不一樣', time: '一人 5 秒，贏越多人越多', learn: '沒有', run: d8 },
    { g: 1, n: 9, rk: 1, t: '店裡你來放', one: '換你決定店裡放什麼。每個客人想聽的不同，頭上的格子是耐心，先放哪張自己排。', get: '小費，全部滿意最多', time: '15 秒', learn: '看耐心格子', run: d9 },
    { g: 2, n: 10, t: '三張換一張', one: '三張一樣星數的，換一張多 1 星的。哪一派占多數，就換到哪一派。', get: '背包變少、變強', time: '10 秒', learn: '三張換一張', run: d10 },
    { g: 2, n: 11, rk: 1, t: '鎖起來的櫃子', one: '櫃子裡鎖著一張頂點名盤。每贏一場多一個提示，答案都在唱片的年份上，自己去店裡翻。傳說藏家來之前打開，就是你的。', get: '頂點名盤一張', time: '跨四場，每次幾秒', learn: '沒有', run: d11 },
    { g: 2, n: 12, t: '把貓養熟', one: '餵罐罐、梳毛、摸頭，太用力牠會生氣。熟了會叼東西給你，對決時還會幫你擋一次。', get: '不定時叼唱片來', time: '每次 10 秒', learn: '沒有', run: d12 }
  ];

  // ================================================================ 頁面
  const list = D.getElementById('list'), KEY = 'dipIdeas_v17'; let picks = new Set(), live = null;
  try { picks = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (_) {}
  const wake = () => { if (FX) FX.unlockFromGesture(SND.on); };
  IDEAS.forEach((d, i) => {
    if (!i || IDEAS[i - 1].g !== d.g) list.append(el('div', 'grp', `<h2>${GROUPS[d.g][0]}</h2><span>${GROUPS[d.g][1]}</span>`));
    const a = el('article', 'idea', `<div class="hd"><span class="idn">${d.n}</span><h3>${d.t}</h3>${d.rk ? '<span class="rk">我推薦</span>' : ''}</div><p class="one">${d.one}</p><div class="st"></div><div class="ft"><dl><div><dt>拿到</dt><dd>${d.get}</dd></div><div><dt>多久</dt><dd>${d.time}</dd></div><div><dt>要多學</dt><dd>${d.learn}</dd></div></dl></div>`); a.id = 'i' + d.n; a.dataset.n = d.n;
    const st = a.querySelector('.st'), w = btn('要這個', 'want'); a.querySelector('.ft').append(w); d.el = a; d.want = w; w.addEventListener('click', () => { wake(); picks.has(d.n) ? picks.delete(d.n) : picks.add(d.n); sfx('select'); sync(); });
    let ctx = null;
    const clear = () => { if (ctx) ctx.stop(); st.className = 'st'; st.removeAttribute('style'); st.innerHTML = ''; };
    d.poster = () => { clear(); ctx = mk(st, true); d.run(ctx); const o = el('div', 'ov po'), b = el('button', 'play', '玩玩看'); b.type = 'button'; b.addEventListener('click', d.start); o.append(b); st.append(o); d.on = true; };
    d.start = () => { wake(); if (live && live !== d) live.poster(); live = d; clear(); st.classList.add('run'); ctx = mk(st, false); ctx.end = (ok, big, small, card) => { if (ctx.over) return; ctx.over = true; ctx.stop(); sfx(ok ? 'win' : 'lose'); const o = el('div', 'ov res'), k = el('div', 'card ' + (ok ? 'good' : 'bad')); if (card) k.append(cover(card)); k.append(el('b', '', big), el('p', '', small)); const r = btn('再玩一次', 'go'); r.addEventListener('click', d.start); k.append(r); o.append(k); st.append(o); st.classList.remove('run'); d.last = { ok, big, small }; }; d.ctx = ctx; d.run(ctx); };
    list.append(a);
  });
  function sync() { const L = [...picks].sort((a, b) => a - b); IDEAS.forEach(d => { const on = picks.has(d.n); d.el.classList.toggle('on', on); d.want.textContent = on ? '✓ 要' : '要這個'; d.want.setAttribute('aria-pressed', on); }); barTx.textContent = L.length ? `選了 ${L.length} 個：${L.join('、')}` : '還沒選'; copy.disabled = !L.length; copy.textContent = '複製'; try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (_) {} }
  const barTx = D.getElementById('barTx'), copy = D.getElementById('copy'), snd = D.getElementById('snd');
  copy.addEventListener('click', async () => { const t = '我要 ' + [...picks].sort((a, b) => a - b).join('、'); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (_) { const x = D.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;left:-999px'; D.body.append(x); x.select(); try { ok = D.execCommand('copy'); } catch (_) {} x.remove(); } copy.textContent = ok ? '複製好了' : '請手動抄'; });
  snd.addEventListener('click', () => { SND.on = !SND.on; if (FX) FX.setSound(SND.on); if (!SND.on && live && live.ctx) live.ctx.hush(); snd.textContent = SND.on ? '聲音 開' : '聲音 關'; snd.setAttribute('aria-pressed', SND.on); });
  D.getElementById('recgo').addEventListener('click', () => { wake(); picks = new Set(IDEAS.filter(d => d.rk).map(d => d.n)); sfx('win'); sync(); });
  sync(); if (FX) FX.init();
  // 滑到附近才畫（封面都在別的網站上，不要一次抓完）；玩到一半滑走＝停下來
  const io = new IntersectionObserver(es => es.forEach(e => { const d = IDEAS.find(x => x.n === +e.target.dataset.n); if (e.isIntersecting) { if (!d.on) d.poster(); } else if (live === d) { live = null; d.poster(); } }), { rootMargin: '300px 0px' }); IDEAS.forEach(d => io.observe(d.el));
  D.addEventListener('visibilitychange', () => { if (D.hidden && live) { const d = live; live = null; d.poster(); } });
  // 最上面那條店景：站幾個人
  (() => { const s = D.getElementById('sky'), c = mk(s, false); [['girl', 58, 62], ['e1', 262, 84], ['e4', 306, 66]].forEach(([id, x, y]) => s.append(actor(c, id, x, y))); })();
  window.__ideas = { IDEAS, CARDS, get live() { return live; } };
})();

// 示範：同一片星圖，三種走法（類型挑片／猜你喜歡／心情選歌）。只在網址帶 ?sky= 時作用，正式站沒有這支
(() => {
  const qs = new URLSearchParams(location.search), BASE = new URL('.', document.currentScript.src).pathname; if (!qs.has('sky') && BASE !== '/play-lab/') return;
  if (qs.get('seed')) { let s = +qs.get('seed') || 1; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SKY = window.DIPSKY = { on: true, plain: true, idle: true, up: 0 }, HTML = document.documentElement; HTML.classList.add('sky-on', 'sky-ask');
  const wait = ms => new Promise(r => setTimeout(r, ms)), rnd = n => Math.floor(Math.random() * n), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), J = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
  const mk = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const shuffle = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }, idOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
  const SPK = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 4V5L7 9H3zm12.5 3a4 4 0 0 0-2-3.5v7a4 4 0 0 0 2-3.5zM13.500 4.500v2a6 6 0 0 1 0 11v2a8 8 0 0 0 0-15z"/></svg>';
  let E = null, C = null, D = null, mode = 'gate', play = null, trail = [];   // play：哪一個玩法；trail：左上返回要回到哪
  const heard = new Set(), ui = {}, T0 = performance.now(), LOG = SKY.log = [], note = (k, v) => LOG.push([Math.round(performance.now() - T0), k, v]);

  // ── 每往前一步記一筆瀏覽記錄：手機往回滑、按左上返回都只退一步 ──
  let steps = 0; const step = () => { try { history.pushState({ ...history.state, sky: ++steps }, ''); } catch (_) {} };
  addEventListener('popstate', e => { const n = e.state?.sky || 0; if (DOOR && e.state?.tuneCard) return; if (n >= steps || !ui.root || document.querySelector('#tuneResultWrap:not([hidden])')) return; steps = n; e.stopImmediatePropagation(); if (mode === 'gate') { if (steps) history.go(-steps); return; } ui.back.onclick(); if (mode === 'gate' && steps) history.go(-steps); }, true);
  const goBack = () => { if (steps && history.state?.sky) history.back(); else ui.back.onclick(); };

  // ── 畫面分配：星雲中心、中間那張放多高多大 ──
  const lay = { up: 0, mid: .36, unit: 1 }; let layT = 0;
  SKY.unit = (W, H) => Math.min(W / 15.6, H / 11.4, 46) * lay.unit; SKY.mid = (W, H, U) => Math.max(40 + U * 2.4, H * lay.mid);
  function layout(to, ms = 520) { const a = { ...lay }, t0 = performance.now(), k = ++layT; const go = () => { if (k !== layT) return; const u = ms ? clamp((performance.now() - t0) / ms, 0, 1) : 1, e = ease(u); for (const n in to) lay[n] = a[n] + (to[n] - a[n]) * e; SKY.up = lay.up * innerHeight; E.size(); if (u < 1) requestAnimationFrame(go); }; go(); }
  const OUTSIDE = { up: .205 }, STOP = { mid: .255, unit: .86 }, LAND = { mid: .43, unit: 1.18 };

  // ── 亮哪些星 ──
  let base = 0; function lit(mask, n, ms) { E.only(mask, n, ms); const m = E.mat; if (!m) return; const U = m.uniforms.uScale; base = base || U.value; const to = base * clamp(Math.pow(C.length / Math.max(60, n), .27), 1, 2.1), a = U.value, ms2 = to < a ? 160 : 700, _ = lit.to = to, t0 = performance.now(), k = lit.k = (lit.k || 0) + 1; const go = () => { if (k !== lit.k) return; const u = clamp((performance.now() - t0) / ms2, 0, 1); U.value = a + (to - a) * ease(u); if (u < 1) requestAnimationFrame(go); }; go(); }
  function dive(on) { const m = E.mat; if (!m || !base) return; const U = m.uniforms.uScale, a = U.value, to = on ? base * .5 : lit.to || base, t0 = performance.now(), k = lit.k = (lit.k || 0) + 1; const go = () => { if (k !== lit.k) return; const u = clamp((performance.now() - t0) / (on ? 140 : 500), 0, 1); U.value = a + (to - a) * ease(u); if (u < 1) requestAnimationFrame(go); }; go(); }
  const maskBy = f => { const m = new Uint8Array(C.length); let n = 0; for (let i = 0; i < m.length; i++) if (f(C[i], i)) { m[i] = 1; n++; } return { m, n }; };
  // 光點滑到那顆星上（像指針換台），不跳
  let glideT = 0; function glide(c, ms = 520) { const p = E.state.p, a = { ...p }, t0 = performance.now(), k = ++glideT; E.light(c); const go = () => { if (k !== glideT || E.fly.trip) return; const u = clamp((performance.now() - t0) / ms, 0, 1), e = ease(u); p.x = a.x + (c.px - a.x) * e; p.y = a.y + (c.py - a.y) * e; p.z = a.z + (c.pz - a.z) * e; if (u < 1) requestAnimationFrame(go); }; go(); }

  // ── 白底版（網址加 flat）：不進星圖，封面放上面輪流唱，選完接站上原本的翻牌動畫 ──
  const LAB = BASE === '/play-lab/', MIX = qs.has('mix'); let FLAT = MIX || qs.has('flat') || LAB && !qs.has('star'); if (FLAT) { HTML.classList.add('sky-flat'); SKY.still = true; }
  function flatFit() { if (!FLAT || !ui.flat) return; const top = 50, bot = ui.sheet.classList.contains('off') ? innerHeight - 40 : ui.ask.getBoundingClientRect().top, h = Math.max(150, bot - top), s = Math.round(clamp(h - 92, 130, Math.min(320, innerWidth - 60))); ui.flat.style.cssText = `top:${top}px;height:${Math.round(h)}px;--s:${s}px;--pt:${Math.round(Math.max(4, (h - s - 70) / 2))}px`; }
  function flatClear() { if (!FLAT) return; ui.flat.dataset.i = ''; for (const o of ui.flat.querySelectorAll('.f')) { o.classList.remove('in'); o.classList.add('out'); setTimeout(() => o.remove(), 320); } }
  function flatShow(c, tap) { flatFit(); const b = ui.flat; if (b.dataset.i === String(c.i)) return; b.dataset.i = c.i; const n = mk(`<div class="f in"><button type="button" aria-label="${esc(c.card.artist + '《' + c.card.album + '》')}"><img alt="" referrerpolicy="no-referrer"></button><b>${esc(c.card.artist)}</b><i>${c.song ? '♪ ' + esc(c.song) : esc(c.card.album)}</i></div>`); n.querySelector('img').src = c.pic || ''; if (tap) n.querySelector('button').onclick = () => tap(c); for (const o of b.querySelectorAll('.f')) { o.classList.remove('in'); o.classList.add('out'); setTimeout(() => o.remove(), 320); } b.appendChild(n); }
  function starDress() { if (DOOR) return; const R = document.querySelector('#tuneResultWrap:not([hidden]) .quiz-result'); if (!R || R.dataset.sky) return; R.dataset.sky = 1; const W = document.getElementById('tuneResultWrap'); W.querySelectorAll('.quiz-topbar [data-tune-back]').forEach(b => { b.textContent = FLAT ? '← 回到剛剛那頁' : '← 回到星圖'; }); R.querySelectorAll('.gt-back-top, .quiz-bring-btn, [data-tune-again], .quiz-retry-btn[data-tune-back], .gp-match-note').forEach(x => x.remove()); const c = FLAT ? walk8[walk8.length - 1]?.c : E.fly.at, r = R.querySelector('.quiz-result-reason'), w = c && SKY.long?.(c) && SKY.words?.(c); if (w && r) { const L = R.querySelector('.quiz-result-label'); if (L) L.textContent = '為你推薦'; const p = mk(`<div class="quiz-result-reason">${esc(w)}</div>`), b = mk('<button type="button" class="quiz-desc-btn">專輯介紹</button>'); r.style.display = 'none'; r.after(p, b); b.onclick = () => { r.style.display = r.style.display ? '' : 'none'; }; } }
  SKY.onReturn = () => { if (!FLAT || mode !== 'land') return false; const st = walk8[walk8.length - 1]; E.cfg.player?.stop?.(); if (st) setTimeout(() => { if (walk8[walk8.length - 1] === st) play8(st.c); }, 350); return true; };
  // 白底：先翻牌（店主調過的那套照舊），停下來以後下面接旁邊八張，點哪張換哪張
  const walk8 = [], shown8 = new Set(); let tok8 = 0;
  function near8(c0, o) {
    const mask = o.mask, L = [], out = [], cnt = new Map([[plain(c0.card.artist), 1]]); let quiet = 0; for (let i = 0; i < C.length; i++) if (i !== c0.i && (!mask || mask.m[i])) { const c = C[i]; L.push([(c.px - c0.px) ** 2 + (c.py - c0.py) ** 2 + (c.pz - c0.pz) ** 2, c]); } L.sort((a, b) => a[0] - b[0]);
    for (const [cap, fresh] of [[1, true], [2, true], [2, false], [99, true], [99, false]]) for (const [, c] of L) {
      if (out.length === 8) return out; const a = plain(c.card.artist), n = cnt.get(a) || 0; if (n >= cap || (cap < 9 && o.ban?.(c.card.artist)) || (shown8.has(c.i) || heard.has(c.i)) === fresh || out.includes(c) || c.card.tier) continue;
      if (E.mute(c) && ++quiet > 1) continue; cnt.set(a, n + 1); out.push(c);
    }
    return out;
  }
  async function play8(c) {   // 先唱前六秒（抓得快），整段抓好再原地接上
    const k = ++tok8; if (E.mute(c)) { hush(.6); return; } const head = await clipOf(c); if (k !== tok8 || !head || !sing(c, head)) return; const cur = CLIP.cur, t0 = cur.a.currentTime, raw = await E.clip(c.aud, 31, undefined, true).catch(() => null); if (!raw || k !== tok8) return; const buf = await CLIP.dec.decodeAudioData(raw).catch(() => null); if (!buf || k !== tok8 || CLIP.cur !== cur) return;
    const a = cur.a, s = a.createBufferSource(), g = a.createGain(), t = a.currentTime, at = t - t0; s.buffer = buf; s.connect(g).connect(a.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .25); s.start(t, at); hush(.25); const end = t + buf.duration - at; g.gain.setValueAtTime(.5, end - 1.5); g.gain.linearRampToValueAtTime(0, end - .02); CLIP.cur = { a, s, g, c, end, t0: t - at };
  }
  function fill8(st, from) {
    const el = ui.w8, $ = q => el.querySelector(q), c = st.c, k = c.card, big = String(c.pic || '').replace('/300x300bb', '/600x600bb').replace('ab67616d00001e02', 'ab67616d0000b273'), img = $('.w8-cover img'), words = st.o.words?.(c), r = shopOf(c), row = $('.w8-row'); el.hidden = false; el.scrollTop = 0; img.src = c.pic || ''; const sharp = new Image(); sharp.referrerPolicy = 'no-referrer'; sharp.onload = () => { if (walk8[walk8.length - 1] === st) img.src = big; }; sharp.src = big; SKY.words = st.o.words || null; SKY.long = st.o.long || null;
    $('.w8-artist').textContent = k.artist; $('.w8-album').textContent = k.album; $('.w8-meta').textContent = [k.year || '', c.song ? '♪ ' + c.song : E.mute(c) ? '這張沒有試聽' : ''].filter(Boolean).join('　'); $('.w8-text').textContent = words || c.hook || ''; el.classList.toggle('long', !!st.o.long?.(c)); $('.w8-shop').hidden = !r; if (r) $('.w8-shop').textContent = `店裡有這張・NT$${Number(r.priceNT).toLocaleString('en-US')}`; $('.w8-why').textContent = play === 'artist' && walk8.length === 1 ? st.o.line : ''; $('.w8-h').textContent = st.o.h8 || '旁邊還有';
    $('.w8-cover').onclick = $('.w8-open').onclick = $('.w8-shop').onclick = () => { tok8++; hush(.4); if (!window.DipTune.__w) { window.DipTune.__w = 1; window.DipTune.warpStart = () => ({ cancel() {}, setCover() {}, async reveal() {}, prepare() {}, async land(el) { if (el) el.style.opacity = ''; } }); } E.fly.at = null; E.open(c); }; $('.w8-again').onclick = () => { step(); st.o.again(); }; $('.w8-door').hidden = !E.three; $('.w8-door small').textContent = E.mute(c) ? '落在同一張' : '落在同一張，歌接著唱'; $('.w8-door').onclick = () => door(st); if (E.three) requestAnimationFrame(() => map8(c)); row.innerHTML = '';
    st.near.forEach((n, i) => { const b = mk(`<button type="button" class="nb" style="--d:${i * 35}ms"><img alt="" referrerpolicy="no-referrer"><span class="t">${esc(n.card.artist)}</span><span class="u">${esc(n.card.album)}</span></button>`); E.wait(n).then(x => { b.querySelector('img').src = x.pic || ''; }); b.onclick = () => { note('tap', n.card.artist); step(); go8(n, st.o, b.querySelector('img')); }; row.appendChild(b); });
    if (from) { const a = from, z = $('.w8-cover').getBoundingClientRect(); $('.w8-cover').animate([{ transform: `translate(${a.left - z.left}px,${a.top - z.top}px) scale(${a.width / z.width})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    ui.back.onclick = () => { if (walk8.length > 1) { walk8.pop(); const p = walk8[walk8.length - 1]; fill8(p); play8(p.c); return; } leave8(); st.o.back.fn(); }; ui.backT.textContent = walk8.length > 1 ? '上一張' : play === 'mood' ? '重新作答' : '回去選';
  }
  // 那顆鍵上畫的是真的星圖（每一點一張唱片），框起來的是這一張
  let sky8 = null; function map8(c) {
    const el = ui.w8.querySelector('.w8-door canvas'), W = el.clientWidth || 200, H = el.clientHeight || 76, D2 = 2; el.width = W * D2; el.height = H * D2; const g = el.getContext('2d'), X = v => (v / 100 * .75 + .21) * W * D2, Y = v => (1 - (v / 100 * .9 + .05)) * H * D2;
    if (!sky8 || sky8.width !== el.width || sky8.height !== el.height) { sky8 = document.createElement('canvas'); sky8.width = el.width; sky8.height = el.height; const q = sky8.getContext('2d'); q.globalAlpha = .62; for (const x of C) { q.fillStyle = E.colors[x.cell]; q.fillRect(X(x.px) | 0, Y(x.py) | 0, 2, 2); } }
    g.drawImage(sky8, 0, 0); const x = Math.round(X(c.px)), y = Math.round(Y(c.py)); g.fillStyle = '#060609'; g.fillRect(x - 11, y - 11, 22, 22); g.fillStyle = '#ffe08a'; g.fillRect(x - 3, y - 3, 6, 6); g.strokeStyle = '#ffe08a'; g.lineWidth = 3; g.strokeRect(x - 11, y - 11, 22, 22);
  }
  const HOOKS = ['unit', 'mid', 'ring', 'ringed', 'extra', 'air', 'onEnd', 'onArrive', 'frame', 'onReturn']; let DOOR = null;
  async function door(st) {
    if (DOOR) return; const c = st.c, v = CLIP.cur, b = ui.w8.querySelector('.w8-cover'), r = b.getBoundingClientRect(), src = b.querySelector('img').src; step(); note('door', c.card.artist); tok8++; DOOR = { st, keep: Object.fromEntries(HOOKS.map(k => [k, SKY[k]])) }; for (const k of HOOKS) SKY[k] = null;
    if (v && v.c === c && v.t0 !== undefined) { c.clip = v.s.buffer; c.onAir = v.t0; c.onAirCtx = v.a; }   // 歌接著唱：引擎從同一個位置接
    SKY.on = SKY.plain = SKY.idle = SKY.still = false; SKY.words = SKY.long = null; SKY.up = 0; SKY.ax = 1; ui.back.onclick = undoor; ui.gate.classList.add('off'); HTML.classList.remove('sky-on', 'sky-flat', 'sky-ask', 'sky-long', 'sky-small'); HTML.classList.add('sky-door');
    lit(null, C.length); dispatchEvent(new Event('resize')); E.size(); E.fly.g = 1; E.fly.over = true; E.aim(); E.sync(); night(r, src, c, 0); await wait(560); if (!DOOR || DOOR.st !== st) return; E.to(c, { far: true });
  }
  function undoor() {
    const d = DOOR; if (!d) return; DOOR = null; landing++; E.stopAll(); Object.assign(SKY, d.keep); SKY.on = SKY.plain = SKY.idle = SKY.still = true; d.st.c.clip = null; mode = 'land'; HTML.classList.remove('sky-door'); HTML.classList.add('sky-on', 'sky-flat', 'sky-ask'); E.fly.goal = null; E.fly.over = true; E.fly.g = 1; dispatchEvent(new Event('resize')); E.size(); E.aim(); E.sync(); fill8(d.st); play8(d.st.c); ui.root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  }
  document.addEventListener('click', e => { if (DOOR && e.target.closest?.('#tuneBack')) { e.preventDefault(); e.stopImmediatePropagation(); goBack(); } }, true);
  function leave8() { tok8++; hush(1.2); walk8.length = 0; if (ui.w8) ui.w8.hidden = true; }
  async function go8(c, o, img) { const from = img?.getBoundingClientRect(); await E.wait(c); heard.add(c.i); shown8.add(c.i); const st = { c, o, near: near8(c, o) }; for (const n of st.near) shown8.add(n.i); walk8.push(st); play8(c); fill8(st, from); note('land', c.card.artist); }
  async function flips(c0) {
    const g = main(c0), L = []; for (const c of C) if (c !== c0 && main(c) === g) L.push([(c.px - c0.px) ** 2 + (c.py - c0.py) ** 2 + (c.pz - c0.pz) ** 2, c]); const P = shuffle(L.sort((a, b) => a[0] - b[0]).slice(8, 60).map(x => x[1])); P.forEach(c => E.wait(c)); let R = [];
    for (let t = 0; t < 14; t++) { R = P.filter(c => c.pic); if (R.length >= 14) break; await wait(60); } return R.slice(0, 20).map(c => { const im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = c.pic; return c.pic; });
  }
  async function land8(c, o) {
    const k = ++landing; scanStop(); mode = 'land'; note('fly', c.card.artist + '《' + c.card.album + '》'); hush(1.4); sheetOff(); ui.flat.classList.add('off'); ui.w8.hidden = true; const ready = flips(c); await E.wait(c); if (k !== landing) return; play8(c); const L = await ready; if (k !== landing) return;
    const anim = await window.DipDrawAnim.start({ host: document.getElementById('tuneContent'), profile: 'front', covers: L, fullscreen: true }).catch(() => null); if (anim) { Object.assign(anim.state, { cover: String(c.pic || '').replace('/300x300bb', '/600x600bb').replace('ab67616d00001e02', 'ab67616d0000b273'), name: [c.card.artist, c.card.album], ready: true }); await anim.done; } if (k !== landing) return;
    heard.add(c.i); shown8.add(c.i); walk8.length = 0; const st = { c, o, near: near8(c, o) }; for (const n of st.near) shown8.add(n.i); walk8.push(st); fill8(st); note('land', c.card.artist); window.DipDrawAnim.finishHandoff({ target: '.w8-cover', fadeWrap: '.w8' });
  }

  // ── 星星上的封面 ──
  const pins = new Map(); let links = [];
  function pin(c, o = {}) {
    if (FLAT) { if (o.on) flatShow(c, o.tap); return {}; }
    let p = pins.get(c.i);
    if (!p || p.dead) { if (p) p.el.remove(); const el = mk(`<div class="pin in"><button type="button" aria-label="${esc(c.card.artist + '《' + c.card.album + '》')}"><img alt="" draggable="false" referrerpolicy="no-referrer"></button><div class="cap"></div></div>`); p = { c, el }; pins.set(c.i, p); ui.pins.appendChild(el); el.querySelector('img').src = c.pic || ''; el.querySelector('button').onclick = () => { if (p.tap) p.tap(c); }; }
    p.el.classList.toggle('on', !!o.on); p.el.classList.toggle('mini', !!o.mini); p.tap = o.tap || p.tap; p.keep = !!o.keep; if (o.cap !== undefined) { p.el.querySelector('.cap').innerHTML = o.cap; p.cw = 0; } p.s = o.mini ? 40 : 104; if (o.mini && !o.keep) { p.el.querySelector('.cap').innerHTML = ''; p.cw = 0; } return p;
  }
  function unpin(p) { if (!p || p.dead) return; p.dead = true; p.el.classList.remove('on', 'in'); p.el.classList.add('out'); setTimeout(() => { p.el.remove(); if (pins.get(p.c.i) === p) pins.delete(p.c.i); }, 340); }
  const unpinAll = f => { for (const p of [...pins.values()]) if (!f || f(p)) unpin(p); }, capOf = c => `<b>${esc(c.card.artist)}</b><i>${c.song ? '♪ ' + esc(c.song) : esc(c.card.album)}</i>`;
  SKY.frame = () => {
    if (!pins.size && !links.length) return; const W = E.vw.W, g = E.fly.g, bot = ui.sheet.offsetTop + 6, vis = clamp((g - .55) / .3, 0, 1);
    const P = [...pins.values()].filter(p => !p.dead && E.xy(p.c)); for (const p of P) { const v = E.xy(p.c); p.tx = v.x; p.ty = v.y; }
    const fit = p => { const h = p.s / 2, lo = p.s > 60 ? 46 : p.keep ? 26 : 8; p.tx = clamp(p.tx, h + 10, W - h - 10); p.ty = clamp(p.ty, 54 + h, bot - h - lo); }; P.forEach(fit);
    const rad = p => p.s > 60 ? 72 : p.keep ? 36 : 25, oy = p => p.s > 60 ? 16 : p.keep ? 8 : 0;
    for (let t = 0; t < 40; t++) { let any = 0; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; let dx = b.tx - a.tx, dy = b.ty + oy(b) - a.ty - oy(a), d = Math.hypot(dx, dy); const m = rad(a) + rad(b); if (d >= m) continue; any = 1; if (d < 2) { const g = (a.c.i * 7 + b.c.i * 13 + i * 2.4 + j) % 6.28; dx = Math.cos(g); dy = Math.sin(g); d = 1; } const f = (m - d) / d * .5, wa = a.s > 60 ? .1 : .5, wb = b.s > 60 ? .1 : .5, k = 1 / (wa + wb); a.tx -= dx * f * wa * k; a.ty -= dy * f * wa * k; b.tx += dx * f * wb * k; b.ty += dy * f * wb * k; } P.forEach(fit); if (!any) break; }
    for (const p of pins.values()) { if (p.tx === undefined) continue; const x = p.tx, y = p.ty; p.x = p.x === undefined ? x : p.x + (x - p.x) * .3; p.y = p.y === undefined ? y : p.y + (y - p.y) * .3; { const cap = p.el.lastElementChild, w = p.cw || (p.cw = cap.offsetWidth), m = w / 2 + 8, dx = p.x < m ? m - p.x : p.x > W - m ? W - m - p.x : 0; if (p.dx !== dx) { p.dx = dx; cap.style.marginLeft = dx.toFixed(0) + 'px'; } } p.el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`; p.el.style.opacity = vis.toFixed(2); p.el.style.zIndex = p.el.classList.contains('on') ? 5 : 1; }
    let h = ''; for (const [a, b] of links) { const p = pins.get(a.i), q = pins.get(b.i); if (p && q && p.x !== undefined && q.x !== undefined) h += `<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}"/>`; } if (ui.svg.dataset.h !== h) { ui.svg.dataset.h = h; ui.svg.innerHTML = h; } ui.svg.style.opacity = vis.toFixed(2);
  };

  // ── 短片段：一次只抓正在唱的和下一張，走站上同一個播放器的聲音出口 ──
  const CLIP = { got: new Map(), cur: null, dec: null };
  function clipOf(c) { if (!E.state.audioOn) return Promise.resolve(null); if (!CLIP.got.has(c.i)) { CLIP.got.set(c.i, (async () => { await E.wait(c); if (!c.aud || E.mute(c)) return null; const raw = await E.clip(c.aud, 6.4); CLIP.dec = CLIP.dec || new OfflineAudioContext(2, 1, 44100); return CLIP.dec.decodeAudioData(raw); })().catch(() => null)); if (CLIP.got.size > 24) CLIP.got.delete(CLIP.got.keys().next().value); } return CLIP.got.get(c.i); }
  function hush(sec = .35) { const v = CLIP.cur; CLIP.cur = null; if (!v) return; const t = v.a.currentTime; try { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, sec / 3); v.s.stop(t + sec * 1.6); } catch (_) {} }
  const watched = new WeakSet(); function watch(a) { if (watched.has(a)) return; watched.add(a); a.addEventListener?.('statechange', () => { if (!CLIP.cur || a.state === 'running' || a.state === 'closed') return; CLIP.cur = null; E.sound(false, true); ui.spk.setAttribute('aria-pressed', false); }); }
  function sing(c, buf) {
    hush(); if (!buf || !E.state.audioOn) return false; if (E.cfg.player.debugState?.().ctx !== 'running') { wantTap(true); return false; } wantTap(false); let a = null; try { a = E.cfg.player.audioContext(); } catch (_) {} if (!a || a.state !== 'running') return false; watch(a);
    const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime; s.buffer = buf; s.connect(g).connect(a.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .3); const end = t + buf.duration; g.gain.setValueAtTime(.5, end - .6); g.gain.linearRampToValueAtTime(0, end - .02); s.start(t); CLIP.cur = { a, s, g, c, end, t0: t }; note('sing', c.card.artist); return true;
  }

  // 要碰一下才能出聲（剛從別的 App 回來、直接打開這一頁）：喇叭旁邊寫出來
  function wantTap(on) { if (ui.spk && ui.spk.dataset.tap !== String(!!on)) { ui.spk.dataset.tap = !!on; ui.spkT.textContent = on ? '點一下開聲音' : ''; } }
  let nap = false, left = false, rest = false; const away = () => !E.cfg.host().getClientRects().length && !document.querySelector('#tuneResultWrap:not([hidden])');
  function sleepNow() { nap = nap || mode === 'ask' && scan.L.length > 0; scanStop(); hush(.05); }
  document.addEventListener('visibilitychange', () => { if (!ui.root) return; if (document.hidden) sleepNow(); else if (nap) wantTap(true); else if ((mode === 'land' || mode === 'stop') && E.fly.at && !E.mute(E.fly.at) && !E.cfg.player.debugState?.().playing) { rest = true; wantTap(true); } });
  addEventListener('pagehide', () => { if (ui.root) sleepNow(); });
  addEventListener('pointerup', () => { quiet = 0; if (rest && !document.hidden) { rest = false; const c = E.fly.at; setTimeout(() => { wantTap(false); if (c && E.fly.at === c && !E.fly.trip && !E.cfg.player.debugState?.().playing) E.play(c); }, 120); } if (nap && !document.hidden && mode === 'ask' && !scan.live) { nap = false; setTimeout(() => { if (mode === 'ask' && !scan.live && scan.L.length) scanGo(scan.L, { from: Math.max(0, scan.k), delay: 260 }); }, 60); } }, true);
  setInterval(() => { if (!ui.root) return; if (away()) { if (!left) { left = true; DOOR = null; sleepNow(); nap = false; HTML.classList.remove('sky-door', 'sky-on', 'sky-ask', 'sky-small', 'sky-fly', 'sky-long'); } } else if (left) { left = false; HTML.classList.add('sky-on'); gate(); } starDress(); }, 250);
  let quiet = 0;   // 連續幾張沒有人碰：放著不動就停，不要一直抓歌

  // ── 掃台：一格一格輪流亮、各唱幾秒；按了就停在那一格 ──
  const scan = { L: [], k: -1, tok: 0, ms: 5300, prev: null };
  function scanStop() { scan.tok++; scan.live = false; for (const x of scan.L) x.el?.classList.remove('on'); }
  function scanGo(L, { from = 0, delay = 0 } = {}) { scanStop(); scan.L = L.filter(x => x.rep); scan.k = from - 1; quiet = 0; if (scan.L.length) { scan.live = true; scanStep(scan.tok, delay); } }
  async function scanStep(tok, delay) {
    if (delay) await wait(delay);
    while (tok === scan.tok) {
      if (++quiet > 14) { scanStop(); hush(1.2); nap = true; return; }
      const n = scan.L.length; scan.k = (scan.k + 1) % n; const it = scan.L[scan.k], c = it.now = it.next || it.rep(); it.next = null; if (!c) { await wait(300); continue; }
      const [buf] = await Promise.all([Promise.race([clipOf(c), wait(2200)]), Promise.race([E.wait(c), wait(2200)])]); if (tok !== scan.tok) return;
      heard.add(c.i); for (const x of scan.L) x.el?.classList.toggle('on', x === it); it.el?.style.setProperty('--cc', E.colors[c.cell]); it.el?.style.setProperty('--ms', scan.ms + 'ms');
      it.show?.(c); setTimeout(() => { if (tok === scan.tok) sing(c, buf); }, 90); note('stop', it.name || c.card.artist);
      const nx = scan.L[(scan.k + 1) % n]; if (nx !== it) { nx.next = nx.next || nx.rep(); if (nx.next) { void clipOf(nx.next); void E.wait(nx.next).then(x => { const im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = x.pic || ''; }); } }
      await wait(scan.ms);
    }
  }

  // ── 下半部的題目與選項 ──
  let sheetT = 0;
  function sheet(o) {   // title、right:{t,fn}、cells:[{html,cls,fn,name}]、cols；from：剛按的那一格，字滑上去變標題
    const k = ++sheetT, from = o.from?.getBoundingClientRect?.(), fs = from ? parseFloat(getComputedStyle(o.from).fontSize) : 0, build = () => {
      if (k !== sheetT) return; ui.sheet.classList.remove('off'); ui.land.hidden = true; ui.ask.hidden = false; ui.h2.innerHTML = o.title; ui.right.hidden = !o.right; if (o.right) { ui.right.textContent = o.right.t; ui.right.onclick = o.right.fn; }
      ui.grid.className = 'sky-grid ' + (o.cols || ''); ui.grid.innerHTML = ''; const order = shuffle(o.cells.map((_, i) => i));
      o.cells.forEach((x, i) => { const b = x.el = mk(`<button type="button" class="cell drop ${x.cls || ''}" style="--d:${order.indexOf(i) * (o.cells.length > 6 ? 22 : 45)}ms">${x.html}</button>`); b.onclick = () => { if (b.dataset.done) return; step(); note('tap', x.name || ''); b.classList.add('hit'); for (const y of o.cells) { y.el.dataset.done = 1; if (y !== x) setTimeout(() => y.el.classList.add('gone'), rnd(110)); } x.fn(b); }; ui.grid.appendChild(b); });
      if (from) { const h = ui.h2.querySelector('.fly') || ui.h2, r = h.getBoundingClientRect(), s = fs / parseFloat(getComputedStyle(h).fontSize); h.style.display = h === ui.h2 ? '' : 'inline-block'; h.style.transformOrigin = '0 0'; h.animate([{ transform: `translate(${from.left - r.left}px,${from.top - r.top}px) scale(${s})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
      o.after?.(); if (FLAT) flatFit();
    }; if (o.from || o.swap) setTimeout(build, 190); else build();
  }
  const sheetOff = () => { sheetT++; ui.sheet.classList.add('off'); };
  // 落地後：左邊一行「從哪來」，右邊兩顆鍵（黑膠＝翻開這張、骰子＝再一張）
  function landUI(o) { landUI.c = E.fly.at; landUI.line = o.line || '點旁邊往下逛，也可以用手拖著飛'; sheetT++; ui.ask.hidden = true; ui.land.hidden = false; ui.crumb.innerHTML = ''; if (o.back) ui.crumb.append(mk(`<b>${o.back.t}</b>`), mk('<br>')); ui.crumb.append(mk(`<span>${o.mute ? '這張沒有試聽，旁邊的都有' : esc(landUI.line)}</span>`)); shopLine(); ui.dice.onclick = o.again; ui.sheet.classList.remove('off'); }

  // 停在哪一張，店裡有沒有賣（門市清單照站上那份）
  const nk = t => String(t || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ''); let SHOP = null; const shopOf = c => SHOP?.get(nk(c.card.artist) + '|' + nk(c.card.album));
  function shopLine() { const c = E.fly.at, r = c && shopOf(c); ui.shop.hidden = !r; if (r) ui.shop.textContent = `店裡有這張・NT$${Number(r.priceNT).toLocaleString('en-US')}`; }
  SKY.onArrive = c => { if (mode !== 'land') return; shopLine(); const t = ui.crumb.querySelector('span'); if (t && c && !ui.land.hidden) t.textContent = E.mute(c) ? '這張沒有試聽，旁邊的都有' : c === landUI.c ? landUI.line : '點旁邊往下逛，也可以用手拖著飛'; };

  // ── 旁邊那一圈：看過的退場，換同一範圍裡還沒看過的；回到同一張，還是原來那圈 ──
  const rings = new Map(), shown = new Set();
  SKY.ring = (c0, k) => { const old = rings.get(c0.i); if (old) return old; const p = [c0.px, c0.py, c0.pz]; const cnt = new Map([[plain(c0.card.artist), 1]]), few = i => { const a = plain(C[i].card.artist), n = cnt.get(a) || 0; cnt.set(a, n + 1); return n < 1; }; let H = E.near(...p, 48, i => i !== c0.i && (shown.has(i) || heard.has(i))).filter(o => o.i === c0.i || few(o.i)).slice(0, k); if (H.length < 9) { const has = new Set(H.map(o => o.i)); H = [...H, ...E.near(...p, k, i => has.has(i))].slice(0, k); } rings.set(c0.i, H); return H; };
  SKY.ringed = (c0, home) => { for (const i of home.keys()) shown.add(i); };
  SKY.extra = L => { const F = E.fly, H = F.home, t = F.trip?.c; if (!H && !t) return L; const has = new Set(L.map(o => o.i)), X = []; for (const i of [...(H ? H.keys() : []), ...(t && !F.trip.far ? [t.i] : [])]) if (!has.has(i)) { has.add(i); X.push({ i, d: E.dist(C[i]) }); } return X.length ? [...L, ...X] : L; };
  SKY.onEnd = () => { if (mode === 'land') { const t = ui.crumb.querySelector('span'); if (t) t.textContent = '唱完了，點旁邊的接著聽'; } };

  // 白底 → 星圖：封面留在原地，四周暗下來，它再縮進自己那顆星
  function night(r, src, at, hold) {
    const v = mk('<div class="sky-veil"></div>'); document.body.appendChild(v); v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 560, easing: 'ease-out', fill: 'forwards' }).onfinish = () => v.remove(); if (!r || !src) return;
    const z = at && E.xy(at), S = document.querySelector('.tune-stage')?.getBoundingClientRect() || { left: 0, top: 0 }, x = z ? z.x + S.left : innerWidth / 2, y = z ? z.y + S.top : innerHeight * .3, g = mk('<div class="sky-ghost"><img alt="" referrerpolicy="no-referrer"></div>'); g.firstChild.src = src; const top = clamp(r.top, 56, Math.max(56, innerHeight - r.height - 20)), dy = r.top - top; g.style.cssText = `left:${r.left}px;top:${top}px;width:${r.width}px;height:${r.height}px`; document.body.appendChild(g);
    g.animate([{ transform: `translateY(${dy.toFixed(1)}px)`, opacity: 1 }, { transform: 'none', opacity: 1, offset: .4 }, { transform: `translate(${(x - r.left - r.width / 2).toFixed(1)}px,${(y - top - r.height / 2).toFixed(1)}px) scale(.05)`, opacity: .2 }], { duration: 900, easing: 'cubic-bezier(.45,0,.7,.3)', fill: 'forwards' }).onfinish = () => g.remove();
  }
  function toNight() {
    const b = ui.flat.querySelector('.f.in button'), r = b?.getBoundingClientRect(), src = b?.querySelector('img')?.src, at = C[+ui.flat.dataset.i]; FLAT = SKY.still = false; HTML.classList.remove('sky-flat'); ui.flat.innerHTML = ''; ui.flat.dataset.i = ''; layout(OUTSIDE, 0);
    night(r, src, at);
  }

  // ── 飛進去 ──
  let landing = 0;
  async function land(c, o) {
    if (FLAT && !MIX) return land8(c, o);
    SKY.idle = false; const mixed = FLAT; if (mixed) toNight();
    const k = ++landing; scanStop(); mode = 'land'; sheetOff(); hush(1.6); SKY.words = o.words || null; SKY.long = o.long || (o.words ? x => x === c : null); HTML.classList.toggle('sky-long', !!o.words); HTML.classList.remove('sky-small'); if (o.mask) lit(o.mask.m, o.mask.n); else if (o.all) lit(null, C.length);
    setTimeout(() => { if (k === landing) unpinAll(o.keepPins ? p => !p.keep : null); }, 260); links = o.keepPins ? links : []; layout(o.words && innerHeight < 720 ? { mid: innerHeight < 600 ? .3 : .345, unit: innerHeight < 600 ? .9 : 1 } : LAND, 900); note('fly', c.card.artist + '《' + c.card.album + '》'); await Promise.all([E.wait(c), wait(mixed ? 620 : 0)]); if (k !== landing) return; heard.add(c.i); HTML.classList.add('sky-fly'); dive(true); setTimeout(() => dive(false), 2300); const done = E.to(c, { far: true }); setTimeout(() => { if (k === landing) HTML.classList.remove('sky-ask'); }, 1500); await done; if (k !== landing) return; HTML.classList.remove('sky-fly'); landUI({ ...o, mute: E.mute(c) }); note('land', c.card.artist);
  }
  function outside() { landing++; if (ui.w8 && !ui.w8.hidden) leave8(); if (MIX && !FLAT) { FLAT = SKY.still = true; HTML.classList.add('sky-flat'); ui.root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); } SKY.idle = true; E.fly.goal = null; ui.flat?.classList.remove('off'); HTML.classList.add('sky-ask'); HTML.classList.remove('sky-long', 'sky-small', 'sky-fly'); SKY.words = SKY.long = null; if (E.fly.at || E.fly.trip) E.stopAll(); E.aim(); E.fly.over = true; E.sync(); layout(OUTSIDE); mode = 'ask'; }

  // ── 一、類型挑片：掃台 ──
  const NODE = new Map(), main = c => c.card.genres[0], pathsOf = c => c.sub || (c.sub = D.subs[c.card.artist + '|' + c.card.album] || []);
  const inNode = (c, id) => main(c) === id.split('/')[0] && (!id.includes('/') || pathsOf(c).some(p => p === id || p.startsWith(id + '/')));
  const maskOf = id => { const n = NODE.get(id); return n.mask || (n.mask = maskBy(c => inNode(c, id))); };
  const repOf = id => { const L = (D.reps[id] || []).map(h => D.byH.get(h)).filter(Boolean), F = L.filter(c => !heard.has(c.i)), P = F.length ? F : L; return P[Math.floor(Math.pow(Math.random(), 1.7) * P.length)] || null; };
  const zh = n => esc(n.zh);
  function genre(id, from) {
    outside(); play = 'genre'; const node = NODE.get(id), kids = node.kids; if (!kids.length) return genreLand(id, from); const back = id ? id.split('/').slice(0, -1).join('/') : null;
    ui.back.onclick = () => id ? genre(back) : gate(); ui.backT.textContent = id ? (back ? NODE.get(back).zh : '全部類型') : '找一張來聽';
    const M = id ? maskOf(id) : { m: null, n: C.length }; lit(M.m, M.n);
    const cells = kids.map(k => ({ name: k.zh, html: `<span>${zh(k)}</span>`, fn: b => { const run = CLIP.cur && scan.L[scan.k]?.name === k.zh; if (!run) { const c = repOf(k.id); if (c) clipOf(c).then(buf => { if (mode !== 'ask' || scan.lock !== k.id || scan.k >= 0 && scan.L[scan.k]?.el?.classList.contains('on')) return; unpinAll(p => p.c !== c); glide(c); pin(c, { on: true, cap: capOf(c), tap: x => { step(); genreLand(k.id, null, x); } }); sing(c, buf); }); } scan.lock = k.id; scanStop(); unpinAll(p => !(run && p.el.classList.contains('on'))); genre(k.id, b.querySelector('span')); }, rep: () => repOf(k.id), show: c => { const m = maskOf(k.id); lit(m.m, m.n); glide(c); unpinAll(p => p.c !== c); pin(c, { on: true, cap: capOf(c), tap: x => { step(); genreLand(k.id, null, x); } }); } }));
    const dice = { name: '隨便', cls: 'wide dice', html: `<img src="/tune/key-rand.png" alt=""><span>${id ? '就聽這一類，隨便一張' : '都可以，隨便一張'}</span>`, fn: () => genreLand(id) };
    sheet({ title: id ? zh(node) : '想聽哪一種？', cells: id ? [...cells, dice] : cells, cols: kids.length > 14 || (innerHeight < (FLAT ? 700 : 640) && kids.length > 8) ? 'c3' : '', from, after: () => scanGo(cells, { from: rnd(cells.length), delay: from ? 2300 : 250 }) });
  }
  function genreLand(id, from, c) {
    const M = id ? maskOf(id) : null, draw = () => { const L = []; for (let i = 0; i < C.length; i++) if ((!M || M.m[i]) && !heard.has(i) && !C[i].card.tier) L.push(C[i]); return L.length ? L[rnd(L.length)] : repOf(id); }; c = c || draw(); if (!c) return; const names = id ? id.split('/').map((_, i, a) => NODE.get(a.slice(0, i + 1).join('/')).zh) : ['全部'];
    const up = id && !NODE.get(id).kids.length ? id.split('/').slice(0, -1).join('/') : id, o = { mask: M, all: !M, back: { t: names.map(esc).join(' › '), fn: () => genre(up) }, again: () => land(draw(), o) }; ui.back.onclick = () => genre(up); ui.backT.textContent = NODE.get(up).zh || '全部類型'; land(c, o);
  }

  // ── 二、猜你喜歡：從認識的人出發 ──
  const A = { g: '', got: [], hist: [], turn: 0 };
  const fame = k => k.classic - .8 * k.obscurity + (k.tier === 'hall' ? .6 : 0), repOfArtist = a => { const L = (A.B.by.get(a) || []).map(i => A.L[i]).filter(c => !E.mute(c)); return L.sort((x, y) => fame(y.card) - fame(x.card))[0] || null; };
  function artist() { outside(); play = 'artist'; A.got = []; A.hist = []; links = []; unpinAll(); ui.back.onclick = gate; ui.backT.textContent = '找一張來聽'; lit(null, C.length);
    const kids = NODE.get('').kids, cells = kids.map(k => ({ name: k.zh, html: `<span>${zh(k)}</span>`, rep: () => repOf(k.id), fn: b => { hush(.6); scanStop(); unpinAll(); flatClear(); artistSet(k.id); artistRound(b.querySelector('span'), k.zh); }, show: c => { const m = maskOf(k.id); lit(m.m, m.n); glide(c); unpinAll(p => p.c !== c); pin(c, { on: true, cap: capOf(c), tap: () => { step(); scanStop(); unpinAll(); artistSet(k.id); artistRound(); } }); } }));
    sheet({ title: '先選一種音樂', cells, after: () => scanGo(cells, { from: rnd(cells.length), delay: 250 }) }); }
  function artistSet(g) { A.g = g; A.L = C.filter(c => main(c) === g).map(c => Object.assign(c, { a: c.card.artist, p: pathsOf(c) })); A.B = SkyNear.build(A.L, g); A.top = (D.names[g] || []).filter(a => A.B.by.has(a)); A.got = []; A.shown = new Set(); }
  const subOf = a => { const m = new Map(); for (const i of A.B.by.get(a) || []) for (const n of A.B.nodes[i]) if (n.split('/').length === 2) m.set(n, (m.get(n) || 0) + 1); const t = [...m].sort((x, y) => y[1] - x[1])[0]; return t ? t[0] : ''; };
  const kindOf = a => { const m = new Map(); for (const i of A.B.by.get(a) || []) for (const n of A.B.nodes[i]) if (n.split('/').length > 2) m.set(n, (m.get(n) || 0) + 1); const t = [...m].sort((x, y) => y[1] - x[1])[0], z = NODE.get(t ? t[0] : subOf(a))?.zh || ''; return /^偏/.test(z) ? NODE.get(subOf(a))?.zh.split(' / ')[0] || z : z.split(' / ')[0]; };
  const plain = a => a.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), kin = a => { const p = plain(a); return A.got.some(x => { const q = plain(x.a); return p === q || (q.length > 4 && p.includes(q)) || (p.length > 4 && q.includes(p)); }); };
  function artistFour() {   // 第一輪：四個不同角落、都是認得的名字；之後：從上一位旁邊長出來，兩位認得、兩位比較少人知道
    const out = [], ok = a => !A.shown.has(a) && !kin(a) && !/^various artists$/i.test(a) && repOfArtist(a); if (!A.got.length) { const subs = new Set(); for (const a of A.top.map((a, i) => [a, Math.pow(Math.random(), 1 + i / 45)]).sort((x, y) => y[1] - x[1]).map(x => x[0])) { if (!ok(a)) continue; const s = subOf(a); if (subs.has(s)) continue; subs.add(s); out.push(a); if (out.length === 4) break; } }
    else { const w = SkyNear.around(A.B, A.got[A.got.length - 1].a), m = new Map(); A.L.forEach((c, i) => { if (w[i] > (m.get(c.a) || 0)) m.set(c.a, w[i]); }); const R = [...m].sort((x, y) => y[1] - x[1]).map(x => x[0]).filter(ok), T = new Set(A.top), f = R.slice(0, 120).filter(a => T.has(a)).slice(0, 7), l = R.filter(a => !T.has(a)).slice(0, 9); out.push(...shuffle(f).slice(0, 2)); out.push(...shuffle(l).slice(0, 4 - out.length)); }
    for (const a of A.top) { if (out.length >= 4) break; if (ok(a) && !out.includes(a)) out.push(a); } for (const a of out) A.shown.add(a); return shuffle(out);
  }
  const nearMask = L => { const w = new Float64Array(A.L.length); for (const x of L) { const v = SkyNear.around(A.B, x.a); let s = 0; for (const q of v) s += q; for (let i = 0; i < v.length; i++) w[i] += v[i] / (s || 1); } const o = [...w].map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, clamp(Math.round(A.L.length * .1), 60, 420)).filter(x => x[0] > 0), m = new Uint8Array(C.length); for (const [, i] of o) m[A.L[i].i] = 1; for (const x of L) m[x.c.i] = 1; return { m, n: o.length }; };
  function artistRound(from, zhName, same) {
    outside(); play = 'artist'; const n = A.got.length, last = A.got[n - 1], M = n ? nearMask([last]) : maskOf(A.g); lit(M.m, M.n); const four = same || artistFour(); A.now = four; ui.back.onclick = () => { scanStop(); if (!n) return artist(); A.got.pop(); links = links.slice(0, -1); unpinAll(p => !A.got.some(x => x.c === p.c)); artistRound(null, null, A.hist.pop()); }; ui.backT.textContent = n ? '上一位' : '換一種音樂';
    const cells = four.map(a => { const c = repOfArtist(a); return { name: a, cls: 'art', html: `<span class="im"><img alt="" referrerpolicy="no-referrer"></span><span><b>${esc(a)}</b><i>${esc(kindOf(a))}</i></span>`, c, rep: () => c, fn: b => { scanStop(); A.hist.push(four); A.got.push({ a, c }); unpinAll(p => p.c !== c && !p.keep); if (FLAT) flatShow(c); pin(c, { on: true, keep: true, cap: capOf(c) }); setTimeout(() => { if (A.got.some(g => g.c === c)) pin(c, { mini: true, keep: true, cap: `<b>${esc(a)}</b>` }); }, 1900); if (last) links = [...links, [last.c, c]]; if (CLIP.cur?.c !== c) clipOf(c).then(buf => { if (A.got[A.got.length - 1]?.c === c) sing(c, buf); }); glide(c); if (A.got.length < 3) artistRound(b.querySelector('b')); else setTimeout(artistLand, 1300); }, show: x => { glide(x); for (const y of cells) if (y.c !== x) pin(y.c, { mini: true, tap: () => y.el.click() }); pin(x, { on: true, cap: capOf(x), tap: () => cells.find(y => y.c === x).el.click() }); } }; });
    const T = n ? `<span class="fly">${esc(last.a)}</span><small>${n === 1 ? '往旁邊走，再選一位（2 / 3）' : '再選最後一位（3 / 3）'}</small>` : `${zhName ? `<span class="fly">${esc(zhName)}</span>` : esc(NODE.get(A.g).zh)}裡，你認得誰？`;
    sheet({ title: T, cells, cols: 'arts', right: { t: '換一批', fn: () => { scanStop(); unpinAll(p => !p.keep); artistRound(null, zhName); } }, from, after: () => { for (const x of cells) E.wait(x.c).then(c => { const im = x.el.querySelector('img'); if (im) im.src = c.pic || ''; if (A.now === four && mode === 'ask' && A.got.length === n && !pins.has(c.i)) pin(c, { mini: true, tap: () => x.el.click() }); }); scanGo(cells, { delay: !from ? 500 : n ? 2000 : 700 }); } });
  }
  function artistLand() { const M = nearMask(A.got), prev = () => { A.got.pop(); links = links.slice(0, -1); unpinAll(p => !A.got.some(x => x.c === p.c)); artistRound(null, null, A.hist.pop()); }; A.turn = 0; const draw = () => { const x = A.got[A.turn++ % 3], w = SkyNear.around(A.B, x.a), own = new Set(A.got.map(g => g.a)); ys = (A.B.by.get(x.a) || []).map(i => A.L[i].card.year).filter(Boolean).sort((a, b) => a - b), y0 = ys[ys.length >> 1] || 0, q = A.L.map((c, i) => [w[i] && !own.has(c.a) && !heard.has(c.i) && !c.card.tier && !kin(c.a) ? w[i] * (y0 && c.card.year ? Math.exp(-Math.abs(c.card.year - y0) / 12) : .5) : 0, i]).sort((a, b) => b[0] - a[0]).slice(0, 40).filter(r => r[0] > 0).map(([v, i]) => [v * (A.L[i].card.obscurity >= 3 ? 1.6 : 1), i]); let r = Math.random() * q.reduce((a, b) => a + b[0], 0), i = 0; for (; i < q.length - 1; i++) { r -= q[i][0]; if (r <= 0) break; } return { c: A.L[q[i]?.[1] ?? 0], x }; };
    const go = keep => { const { c, x } = draw(); land(c, { mask: M, keepPins: keep, back: { t: A.got.map(g => esc(g.a)).join('、'), fn: prev }, line: `依你所選 ${x.a} 挑出的`, ban: kin, again: () => go(false) }); }; ui.back.onclick = prev; ui.backT.textContent = '回去選'; go(true); }

  // ── 三、心情選歌：讓答案帶路 ──
  const Q = { ids: [], used: [], qs: [], path: [], seen: new Set() };
  async function mood() { outside(); play = 'mood'; Q.ids = []; Q.used = []; Q.qs = []; Q.path = []; await SkyMood.M.load(); const B = SkyMood.bank; if (!Q.by) { Q.by = new Map(); const ix = new Map(C.map(c => [idOf(c.card.artist, c.card.album), c])); for (const k of Object.keys(B.passages)) { const v = B.cards[k], c = v && ix.get(idOf(v.a, v.b)); if (c) Q.by.set(k, c); } Q.key = new Map([...Q.by].map(([k, c]) => [c, k])); Q.mask = maskBy(c => Q.key.has(c)); } lit(Q.mask.m, Q.mask.n); moodAsk(); const L = shuffle([...Q.by.values()].filter(c => !E.mute(c) && fame(c.card) > 2)); scanGo([{ name: '', rep: () => L[rnd(L.length)], show: c => { glide(c); unpinAll(p => p.c !== c); pin(c, { on: true, cap: capOf(c) }); } }], { delay: 200 }); }
  function moodAsk(from) {
    const n = Q.ids.length, q = Q.qs[n] || (Q.qs[n] = SkyMood.M.nextQuestion(Q.ids, Q.used)); if (!Q.used.includes(q.id)) Q.used.push(q.id); ui.back.onclick = () => { if (!n) { scanStop(); unpinAll(); return gate(); } Q.ids.pop(); Q.used.pop(); Q.qs.length = n; const c = Q.path[n - 2]; Q.path.length = Math.max(0, n - 1); if (c) { moodStop(c); moodAsk(); } else { outside(); lit(Q.mask.m, Q.mask.n); moodAsk(); } }; ui.backT.textContent = n ? '上一題' : '找一張來聽';
    sheet({ title: `<small class="n">${n + 1} / 5</small>${esc(q.q)}`, cols: 'c1 q', swap: n > 0, cells: q.o.map((t, i) => ({ name: t, html: `<span>${esc(t)}</span>`, fn: () => { scanStop(); Q.ids.push(q.id + '-' + i); if (Q.ids.length === 5) return moodLand(); const c = moodNext(); Q.path.push(c); moodStop(c); moodAsk(); } })) });
  }
  // 目前的答案最像哪種心情，就往那種心情的唱片飛（同樣用網站現成的判定，只是每答一題就先看一次）
  function moodNext() { const B = SkyMood.bank, T = SkyMood.quiz.targets, AX = ['E', 'M', 'X', 'O', 'S'], unit = o => { const m = Math.hypot(...AX.map(k => o[k])) || 1; return Object.fromEntries(AX.map(k => [k, o[k] / m])); }, all = unit(SkyMood.M.vectorOf(Q.ids)), one = unit(SkyMood.M.vectorOf(Q.ids.slice(-1))), v = Object.fromEntries(AX.map(k => [k, all[k] + 2 * one[k]])), m = Math.hypot(...AX.map(k => v[k])) || 1, R = Object.entries(T).filter(([k]) => !k.startsWith('_') && k !== 'balance').map(([k, t]) => [k, Math.hypot(...AX.map(a => v[a] * 2.4 / m - (t[a] || 0)))]).sort((a, b) => a[1] - b[1]).map(x => x[0]), L = [...Q.by].filter(([k, c]) => B.passages[k][R[0]] && !E.mute(c) && !Q.path.includes(c) && !heard.has(c.i)).map(x => x[1]), p = E.state.p, far = c => Math.hypot(c.px - p.x, c.py - p.y, c.pz - p.z); return shuffle(L).sort((a, b) => (fame(b.card) + (far(b) > 12 ? 1.5 : 0)) - (fame(a.card) + (far(a) > 12 ? 1.5 : 0)))[rnd(Math.min(26, L.length))]; }
  function moodStop(c) { if (FLAT) { landing++; mode = 'ask'; heard.add(c.i); note('fly', c.card.artist); const k = landing; E.wait(c).then(() => { if (k !== landing) return; flatShow(c); clipOf(c).then(b => { if (k !== landing) return; sing(c, b); const own = Q.path; setTimeout(() => { if (k === landing && mode === 'ask') scanGo([{ name: '', rep: () => moodNext() || c, show: x => flatShow(x) }]); }, 5300); }); }); return; } landing++; mode = 'stop'; unpinAll(); hush(1.2); lit(null, C.length); layout(STOP, 700); HTML.classList.add('sky-small'); SKY.words = () => ''; heard.add(c.i); note('fly', c.card.artist); const k = landing; HTML.classList.add('sky-fly'); const far = E.fly.g > .5 || Math.hypot(c.px - E.state.p.x, c.py - E.state.p.y, c.pz - E.state.p.z) > 26; if (far) { dive(true); setTimeout(() => dive(false), 2300); } E.to(c, { far }).then(() => { if (k === landing) HTML.classList.remove('sky-fly'); }); setTimeout(() => { if (mode === 'stop') HTML.classList.remove('sky-ask'); }, 500); }
  const moodMask = m => (Q.mm = Q.mm || {})[m] || (Q.mm[m] = maskBy(c => !!SkyMood.bank.passages[Q.key.get(c)]?.[m])), said = new Map();
  const sayOf = (c, m) => { const k = c.i + m; if (!said.has(k)) { const L = SkyMood.bank.passages[Q.key.get(c)]?.[m]; said.set(k, L ? L[rnd(L.length)] : ''); } return said.get(k); };
  function moodLand() {
    const v = SkyMood.M.vectorOf(Q.ids), md = SkyMood.M.classify(Q.ids), draw = () => { let r = null; for (let i = 0; i < 40; i++) { r = SkyMood.M.pickCard(md, Q.seen, v, new Set()); const c = Q.by.get(r.key); if (c && !Q.path.includes(c)) return { c, t: r.passage }; } return { c: Q.by.get(r.key), t: r.passage }; };
    const go = () => { const { c, t } = draw(); Q.seen.add(`${c.card.artist}||${c.card.album}`.toLowerCase()); const P = SkyMood.bank.passages[Q.key.get(c)] || {}, m = Object.keys(P).find(k => P[k].includes(t)) || md; said.set(c.i + m, t); const o = { mask: moodMask(m), words: x => sayOf(x, m) || x.hook, long: x => !!sayOf(x, m), h8: '寫給同一種心情的，還有這幾張', line: '旁邊每一張，都有一段話', back: { t: '五個答案，落在這一張', fn: () => { unpinAll(); mood(); } }, again: go }; land(c, o); }; ui.back.onclick = () => { unpinAll(); mood(); }; ui.backT.textContent = '重新作答'; go();
  }

  const ver = way => { const q = new URLSearchParams(location.search); for (const k of ['seed', 'flat', 'mix', 'star']) q.delete(k); if (LAB ? way === 'star' : way === 'flat') q.set(way, ''); const t = q.toString().replace(/=(?=&|$)/g, ''); return location.pathname + (t ? '?' + t : ''); };
  // ── 入口（白底，跟首頁一樣）──
  const PLAY = { genre: () => genre(''), artist, mood };
  function gate() { leave8(); scanStop(); hush(.5); outside(); unpinAll(); links = []; mode = 'gate'; lit(null, C.length); ui.gate.classList.remove('off'); ui.flat.innerHTML = ''; ui.flat.dataset.i = ''; sheetOff(); }
  const enter = k => { ui.gate.classList.add('off'); step(); note('enter', k); PLAY[k](); };
  SKY.voice = (c, on) => { note(on ? 'von' : 'voff', c.card.artist); if (on && DOOR && CLIP.cur?.c === c) hush(1.1); };
  SKY.air = () => mode === 'land' ? 9 : mode === 'stop' ? 1 : 0; SKY.landed = () => mode === 'land'; SKY.t0 = () => T0;
  SKY.boot = async () => {
    if (ui.root) return;
    if (!SKY.E.three && (!FLAT || MIX)) { location.replace(ver('flat')); return; }   // 開不了 3D 的手機：直接給白底版
    E = SKY.E; C = E.cards; SKY.idle = true; E.fly.goal = null; E.fly.path.length = 0; E.stopAll(); E.fly.g = 1; E.fly.over = true; E.aim(); E.sync(); lay.up = OUTSIDE.up; SKY.up = lay.up * innerHeight; const host = E.cfg.host();
    const root = mk(`<div class="sky"><div class="sky-top"><button type="button" class="sky-back"><span aria-hidden="true">↩</span><span class="t">找一張來聽</span></button><button type="button" class="sky-spk" aria-label="聲音" aria-pressed="true"><span class="t2"></span>${SPK}</button></div><div class="sky-pins"><svg aria-hidden="true"></svg></div>
      <div class="sky-flatbox"></div><div class="sky-sheet off"><div class="sky-askbox"><div class="sky-head"><h2></h2><button type="button" hidden></button></div><div class="sky-grid"></div></div><div class="sky-land" hidden><button type="button" class="shop" hidden></button><div class="crumb"></div><button type="button" class="key k1" aria-label="就這張，翻開專輯"><img src="/tune/key-draw.png" alt=""></button><button type="button" class="key k2" aria-label="再一張"><img src="/tune/key-rand.png" alt=""></button></div></div>
      <div class="w8" hidden><button type="button" class="w8-cover" aria-label="翻開整張"><img alt="" referrerpolicy="no-referrer"></button><b class="w8-artist"></b><span class="w8-album"></span><span class="w8-meta"></span><p class="w8-text"></p><p class="w8-why"></p><button type="button" class="w8-shop" hidden></button><button type="button" class="w8-door"><canvas aria-hidden="true"></canvas><span><b>飛進頻率光譜</b><small>落在同一張，歌接著唱</small></span></button><h3 class="w8-h"></h3><div class="w8-row"></div><p class="w8-note">星數、串流、收藏、分享，試玩版先收在「看整張」裡；正式版會接在這下面，一樣都不少。</p><div class="w8-bar"><button type="button" class="w8-open">看整張</button><button type="button" class="w8-again">再一張</button></div></div>
      <div class="sky-gate"><h1>找一張來聽吧</h1><p>試玩頁。選的時候就聽得到，請開聲音。</p><button type="button" data-k="genre">類型挑片<small>各類輪流唱給你聽，聽到對的就按</small></button><button type="button" data-k="artist">猜你喜歡<small>從你認得的人出發，往旁邊走</small></button><button type="button" data-k="mood">心情選歌<small>每答一題，換一張給你聽</small></button><div class="ver"><b>兩種做法，換著試</b>${[['flat', '白底選，抽到後旁邊有八張'], ['star', '整段都在星圖裡']].map(([w, t]) => (w === 'flat') === FLAT ? `<span aria-current="page">${t}</span>` : `<a href="${ver(w)}">${t}</a>`).join('')}<a class="home" href="/">回草稿首頁</a></div></div></div>`);
    host.appendChild(root); const $ = s => root.querySelector(s); Object.assign(ui, { root, back: $('.sky-back'), backT: $('.sky-back .t'), spk: $('.sky-spk'), spkT: $('.sky-spk .t2'), pins: $('.sky-pins'), flat: $('.sky-flatbox'), svg: $('.sky-pins svg'), sheet: $('.sky-sheet'), ask: $('.sky-askbox'), h2: $('.sky-head h2'), right: $('.sky-head button'), grid: $('.sky-grid'), land: $('.sky-land'), crumb: $('.crumb'), dice: $('.k2'), shop: $('.shop'), gate: $('.sky-gate'), w8: $('.w8') });
    ui.spk.setAttribute('aria-pressed', !!E.state.audioOn); $('.k1').onclick = ui.shop.onclick = () => E.el.draw.click(); void J('/data/shop/inventory.json').then(d => { SHOP = new Map(d.items.filter(x => x.status === 'in_stock' && x.priceNT).map(x => [nk(x.artist) + '|' + nk(x.album), x])); }).catch(() => {}); ui.spk.onclick = () => { const on = !E.state.audioOn; E.sound(on, true); ui.spk.setAttribute('aria-pressed', on); if (!on) hush(); }; root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => enter(b.dataset.k)); ui.back.addEventListener('click', e => { if (e.isTrusted && steps && history.state?.sky) { e.stopImmediatePropagation(); goBack(); } }, true);
    const [tree, subs, reps, names] = await Promise.all([J('/genre-tree.json'), J('/card-subgenres.json'), J(BASE + 'data/reps-auto.json'), J(BASE + 'data/names.json')]);
    const byH = new Map(C.map(c => [fnv(idOf(c.card.artist, c.card.album)).toString(36), c])); D = SKY.D = { tree, subs, reps, names, byH };
    const walk = (n, p) => { const id = [...p, n.id].join('/'), k = (n.children || []).map(c => walk(c, [...p, n.id])); const o = { id, zh: n.zh, kids: k }; NODE.set(id, o); return o; }; NODE.set('', { id: '', zh: '', kids: tree.genres.map(g => walk(g, [])) });
    E.fly.goal = null; E.stopAll(); E.fly.g = 1; E.fly.over = true; E.aim(); E.sync(); SKY.ready = true; const k = qs.get('sky'); if (PLAY[k] && qs.has('go')) enter(k);
  };
  SKY.lab = { scan, pins, A, Q, NODE, CLIP, get mode() { return mode; }, land, genre, artist, mood, gate, lit, layout, get links() { return links; } };
})();

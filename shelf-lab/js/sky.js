/* 我的星圖：整個卡池是暗的星塵，收進唱片櫃的那幾張亮起來。自己投影的 canvas 2D，一格一個像素，不用 3D 引擎。
   上下＝靜到躁、左右＝輕到重、前後＝冷到暖；三條軸交在八格的分界上，所以在軸的哪一邊，就是哪一格。
   手指：左右拖是轉（拖著不放再上下就是抬頭低頭），直著滑是捲頁面，兩指是放大縮小。減少動態的人看平面版。 */
(function (H) {
  'use strict';
  const { $, $$, esc, px, calm, wide, CELLS, NAMES, CELL, P } = H;
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, COL = CELLS.map(k => rgb(CELL[k]));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ── 位置。分數是名次（0–100），直接畫會是一顆方糖；拉成中間密、外圍疏的一團 ──
  const CUT = [46.3, 60.8, 35.8], lg = p => Math.log(p / (1 - p)) / 3.1, O = CUT.map(c => lg(c / 100));      // 八格的分界，從 pool.bin 量出來的，跟頻率光譜同一組
  const at = (p, r) => lg(p < .055 ? .01 + r * .045 : p > .945 ? .99 - r * .045 : p);      // 最兩頭拉開以後會很遠，有一大疊又同分；r 是固定的亂數，把它們撥散，不然會排成一條直線
  const rnd = (i, k) => { let h = Math.imul(i ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };      // 第 i 張的第 k 個亂數，每次都一樣
  const spot = (pos, n) => { const r = k => rnd(n, k); return { x: at(pos[1] / 100, r(1)), y: -at(pos[0] / 100, r(2)), z: at(pos[2] / 100, r(3)) }; };
  const BITS = { still: 0, crisp: 1, decay: 2, charge: 3, calm: 4, lift: 5, languid: 6, boil: 7 }, KEYS = Object.keys(BITS), SOFT = .32;      // 1 躁、2 重、4 暖
  let pool = null;
  fetch('/shelf-lab/pool.bin').then(r => r.arrayBuffer()).then(b => {
    const u = new Uint8Array(b), n = u.length >> 2, p = { n, q: new Float32Array(n * 3), k: new Uint8Array(n), c: new Uint8Array(n), r: new Uint8Array(n) };
    const one = (i, a, k) => at(clamp(u[i * 4 + a] / 255 + (rnd(i, k) + rnd(i, k + 20) - 1) * .09, .001, .999), rnd(i, k + 3));      // 同分的會排成一條一條，撥散一點；兩個亂數相加，中間多兩頭少，撥出來的邊才不會又是一條線
    for (let i = 0; i < n; i++) { p.q[i * 3] = one(i, 1, 2); p.q[i * 3 + 1] = -one(i, 0, 1); p.q[i * 3 + 2] = one(i, 2, 3); p.k[i] = u[i * 4 + 3]; p.r[i] = rnd(i, 9) * 256; }
    // 八格交界不切一刀：每顆塵埃照它離那條界線多近，決定要不要換成隔壁那一格的顏色。界線上一半一半，離開全寬的 12% 就是純色
    for (let i = 0; i < n; i++) { let b = BITS[CELLS[p.k[i]]]; for (let a = 0; a < 3; a++) { const d = Math.abs(a === 0 ? p.q[i * 3 + 1] + O[0] : a === 1 ? p.q[i * 3] - O[1] : p.q[i * 3 + 2] - O[2]); if (d < SOFT && rnd(i, 11 + a) < .5 * (1 - d / SOFT)) b ^= 1 << a; } p.c[i] = CELLS.indexOf(KEYS[b]); }
    pool = p; S.dirty = S.cold = true; wake();
  }).catch(() => { /* 星塵載不到：自己的星照亮 */ });

  // ── 狀態 ──
  const YAW = .58, PIT = .2;
  const S = { yaw: YAW, pit: PIT, zoom: 1, dx: 0, dy: 0, vy: 0, vp: 0, sel: null, tip: null, only: '', all: false, rep: -1, run: false, none: false, flat: false, dirty: true, cold: true, turn: null, idle: 0, fresh: null };
  const flat = () => S.flat || calm.matches, none = () => S.none || !H.items.length, lone = () => !none() && !stars.length;      // none 一張都沒收｜lone 有收，但都是 dip 沒有的，沒有位置可放
  let stars = [];      // 照收藏先後，舊的在前
  function gather() {
    const was = new Map(stars.map(s => [s.c.id, s])); stars = none() ? [] : H.items.filter(x => x.pos).sort((a, b) => a.no - b.no).map(c => Object.assign(was.get(c.id) || { c, k: CELLS.indexOf(c.cell), tw: (c.no * 7919) % 97, ...spot(c.pos, c.no) }, { f: S.all || H.pass(c) }));
    if (S.sel && !stars.includes(S.sel)) S.sel = null; S.dirty = true;
    const k = list().map(s => s.c.id).join(); if (k !== S.key) { S.key = k; if (S.rep >= 0) { clearTimeout(clock); S.run = false; S.rep = -1; trail = []; } }      // 換了篩選或多收一張，重播到一半的就不算了
  }
  const kept = () => stars.filter(s => s.f), lit = s => s.f && (!S.only || s.c.cell === S.only), list = () => stars.filter(lit), shown = () => { const a = list(); return S.rep < 0 ? a : a.slice(0, S.rep); };      // kept 篩選過的｜list 再加上只亮那一格｜shown 重播到現在為止
  const mid = a => { const m = [0, 0, 0]; a.forEach(s => { m[0] += s.x; m[1] += s.y; m[2] += s.z; }); return m.map(v => v / (a.length || 1)); };
  // 引力中心在哪一格、偏哪裡：跟八格同一組分界，話跟顏色不會打架
  const lean = m => [[-(m[1] + O[0]), '靜', '躁'], [m[0] - O[1], '輕', '重'], [m[2] - O[2], '冷', '暖']].map(([v, a, b]) => (v < 0 ? a : b));
  const cellAt = m => ({ 靜輕冷: 'still', 靜輕暖: 'calm', 靜重冷: 'decay', 靜重暖: 'languid', 躁輕冷: 'crisp', 躁輕暖: 'lift', 躁重冷: 'charge', 躁重暖: 'boil' }[lean(m).join('')]);
  function say(a) {
    if (a.length < 3) return a.length ? '再收幾張才看得出來' : ''; const m = mid(a), far = [Math.abs(m[1] + O[0]), Math.abs(m[0] - O[1]), Math.abs(m[2] - O[2])], w = lean(m).map((t, i) => (far[i] < .03 ? '' : (far[i] > .42 ? '很' : '偏') + t)).filter(Boolean);
    const c = cellAt(m); return `<b><i class="sw" style="--c:${CELL[c]}"></i>${NAMES[c]}那一邊</b><span>${w.join('、')}</span>`;
  }
  const ten = '零一兩三四五六七八九', part = (n, t) => { const v = n / t * 10, k = Math.floor(v), d = v - k; return n === t ? '全部' : v < 1 ? '不到一成' : Math.abs(v - 5) < .2 ? '一半' : d < .05 ? `${ten[k]}成` : d < .5 || k === 9 ? `${ten[k]}成多` : `不到${ten[k + 1]}成`; };      // 占幾成

  // ── 畫布 ──
  let el, st, cv, cx, im, buf, W = 0, Ht = 0, box = { x: 0, y: 0, w: 0, h: 0 }, G = null, cs, sn, cp, sp, R, ox, oy, per, lens = 4.2, pic = false, reach = 1.36, side = 0;      // pic 正在畫分享圖｜reach 方向字離中心多遠｜side 桌機左邊接著文字那一欄，星塵從這麼寬開始慢慢變少
  function size() {
    const b = st.getBoundingClientRect(), w = cv.offsetWidth, h = cv.offsetHeight, t = cv.getBoundingClientRect(); if (!w || !h) return false;
    box = { x: Math.round(b.left - t.left), y: Math.round(b.top - t.top), w: Math.round(b.width), h: Math.round(b.height) };
    if (w !== W || h !== Ht) { W = w; Ht = h; cv.width = W; cv.height = Ht; cx = cv.getContext('2d'); im = cx.createImageData(W, Ht); buf = new Uint32Array(im.data.buffer); G = null; }
    S.dirty = S.cold = true; return true;
  }
  function cam() {      // 桌機收一點：躁、靜兩個字離上下兩頭都要有空
    const f = flat(); const y = f ? Math.PI / 2 : S.yaw, p = f ? 0 : S.pit; cs = Math.cos(y); sn = Math.sin(y); cp = Math.cos(p); sp = Math.sin(p); per = f ? 1e6 : lens;
    const far = wide.matches && !pic; side = far ? 72 : 0; reach = far ? 1.2 : 1.36; R = Math.min(box.w * (f ? .34 : .44), box.h * (f ? .34 : far ? .385 : .42)) * S.zoom; ox = box.x + box.w / 2 + S.dx; oy = box.y + box.h / 2 + S.dy;
  }
  const proj = (x, y, z) => { const a = x * cs + z * sn, b = -x * sn + z * cs, c = y * cp - b * sp, d = y * sp + b * cp, f = per / (per + d) * R; return [ox + a * f, oy + c * f, d]; };
  const add = (x, y, r, g, b) => { if (x < 0 || y < 0 || x >= W || y >= Ht) return; const i = y * W + x, v = buf[i], p = (v & 255) + r, q = (v >> 8 & 255) + g, s = (v >> 16 & 255) + b; buf[i] = (0xff000000 | (s > 255 ? 255 : s) << 16 | (q > 255 ? 255 : q) << 8 | (p > 255 ? 255 : p)) >>> 0; };
  const set = (x, y, c, m = 1) => { if (x < 0 || y < 0 || x >= W || y >= Ht) return; buf[y * W + x] = (0xff000000 | (c[2] * m) << 16 | (c[1] * m) << 8 | c[0] * m) >>> 0; };
  const rect = (x, y, w, h, c, m) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c, m); };

  /* 星塵與星雲。先把兩萬多顆投影一次記下來：星雲是密度（算在 4px 的大格上，桌機 6px），用 2px 的網點畫三階，不是柔焦；星塵一張一點疊在上面。
     轉動時星雲隔一格重算一次（晚一格看不出來），手機才跑得動 */
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), LEV = [0, 46, 84, 128, 128];
  let PX = null, PY = null, PG = null;
  function cast() {
    const n = pool.n, q = pool.q; if (!PX) { PX = new Int16Array(n); PY = new Int16Array(n); PG = new Float32Array(n); }
    for (let i = 0, j = 0; i < n; i++, j += 3) { const x = q[j], y = q[j + 1], z = q[j + 2], e = z * cs - x * sn, g = per / (per + y * sp + e * cp), f = g * R; PX[i] = clamp(ox + (x * cs + z * sn) * f, -9, 9999); PY[i] = clamp(oy + (y * cp - e * sp) * f, -9, 9999); PG[i] = g; }
  }
  function cloud(oi) {
    const Q = R > 250 ? 6 : 4, gw = (W / Q | 0) + 5, gh = (Ht / Q | 0) + 5, n = gw * gh; if (!G || G.w !== gw || G.h !== gh) G = { w: gw, h: gh, a: new Float32Array(n * 3), b: new Float32Array(n * 3), px: new Uint32Array(W * Ht) };
    if (G.skip && !S.cold) { G.skip = false; return buf.set(G.px); } G.skip = true; S.cold = false;
    const a = G.a, b = G.b, k = pool.c, out = G.px, s3 = gw * 3; a.fill(0); b.fill(0); out.fill(0); let y0 = gh, y1 = 0;
    for (let i = 0; i < pool.n; i++) { const X = PX[i], Y = PY[i]; if (X < 0 || Y < 0 || X >= W || Y >= Ht) continue; const c = COL[k[i]], m = oi < 0 || oi === k[i] ? 1 : .12, gy = (Y / Q | 0) + 2, o = (gy * gw + (X / Q | 0) + 2) * 3; if (gy < y0) y0 = gy; if (gy > y1) y1 = gy; a[o] += c[0] * m; a[o + 1] += c[1] * m; a[o + 2] += c[2] * m; }
    for (let y = y0; y <= y1; y++) for (let o = (y * gw + 2) * 3, e = (y * gw + gw - 2) * 3; o < e; o++) b[o] = a[o - 6] + a[o + 6] + (a[o - 3] + a[o + 3]) * 4 + a[o] * 6;
    y0 = Math.max(2, y0 - 2); y1 = Math.min(gh - 3, y1 + 2); const s6 = s3 * 2; for (let y = y0; y <= y1; y++) for (let o = y * s3, e = o + s3; o < e; o++) a[o] = (b[o - s6] + b[o + s6] + (b[o - s3] + b[o + s3]) * 4 + b[o] * 6) / 256;
    const gain = .00042 / (pool.n / 23286) * (R * R) / 26000 * 16 / (Q * Q), h = Q >> 1, H2 = Ht >> 1, W2 = W >> 1;
    for (let y = Math.max(0, (y0 - 2) * h), ye = Math.min(H2, (y1 - 1) * h); y < ye; y++) {
      const edge = Math.min(1, y / 20, (H2 - y) / 20) * 3.4, row = ((y / h | 0) + 2) * gw, by = (y & 3) * 4;
      for (let x = 0; x < W2; x++) {
        const o = (row + (x / h | 0) + 2) * 3, r = a[o], g = a[o + 1], l = a[o + 2], s = r + g + l; if (s < 8) continue;
        const v = (1 - Math.exp(-s * gain)) * edge * (x * 2 < side ? x * 2 / side : 1), L = v | 0, u = L + (v - L > BAY[by + (x & 3)] ? 1 : 0); if (!u) continue;
        const m = LEV[u] / s, c = (0xff000000 | (l * m) << 16 | (g * m) << 8 | r * m) >>> 0, i = y * 2 * W + x * 2; out[i] = out[i + 1] = out[i + W] = out[i + W + 1] = c;
      }
    }
    buf.set(out);
  }
  function dust(oi) {
    const k = pool.c, rnd = pool.r, far = R > 250, big = far ? 1.02 : 1.16, base = far ? .46 : .3, top = far ? .66 : .44, F = 28, fit = R * R / 56;      // 近的那些大一格；上下兩邊慢慢變少，不切一刀；縮得很小的時候少畫幾顆（fit），不然疊成一團白
    for (let i = 0; i < pool.n; i++) {
      const X = PX[i], Y = PY[i]; if (X < 0 || Y < 0 || X >= W || Y >= Ht || (i * 157 & 255) > fit) continue; const q = rnd[i]; if (Y < F && q > Y * 256 / F || Y > Ht - F && q > (Ht - Y) * 256 / F || X < side && q > X * 256 / side) continue;
      const c = COL[k[i]], g = PG[i], m = Math.min(top, base * g * g * (.55 + (q & 63) / 90)) * (oi < 0 ? 1 : oi === k[i] ? 1.5 : .22), r = c[0] * m | 0, v = c[1] * m | 0, b = c[2] * m | 0;
      add(X, Y, r, v, b); if (g > big && q < 90) { add(X + 1, Y, r, v, b); add(X, Y + 1, r, v, b); add(X + 1, Y + 1, r, v, b); }
    }
  }
  // 一顆星：白心、色環、十字光。遠近分四級，頂點卡多四道斜光；旁邊的星塵先壓暗，自己的才跳得出來
  const WHITE = [255, 250, 232];
  function star(s, now, on, hot) {
    const p = s.p, x = Math.round(p[0]), y = Math.round(p[1]), c = COL[s.k], near = clamp((.95 - p[2]) / 1.9, 0, 1), up = R > 250 ? 2.5 : R > 140 ? .7 : 0; s.sx = x; s.sy = y;
    if (!on) { set(x, y, c, .5); set(x + 1, y, c, .34); set(x, y + 1, c, .34); return; }
    const t = s.born ? (now - s.born) / 760 : 1, pop = t < 1 ? 1 - t : 0, tw = flat() ? 0 : ((now / 260 | 0) + s.tw) % 23 < 3 ? 1 : 0, lv = hot ? (up > 2 ? 5 : 4) : Math.min(5, near * 2.6 + up | 0), ap = H.APEX[s.c.tier];
    const arm = [4, 5, 7, 9, 12, 15][lv] + (ap ? 2 : 0) - tw + Math.round(pop * 14), m = .66 + near * .34, rad = [3, 4, 6, 7, 9, 11][lv];
    for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) { const X = x + i, Y = y + j, d = Math.abs(i) + Math.abs(j); if (d > rad + 1 || X < 0 || Y < 0 || X >= W || Y >= Ht) continue; const o = Y * W + X, v = buf[o], h = d < rad - 1 ? .18 : .5; buf[o] = v ? (0xff000000 | ((v >> 16 & 255) * h) << 16 | ((v >> 8 & 255) * h) << 8 | (v & 255) * h) >>> 0 : 0; }
    for (let a = 2; a <= arm; a++) { const k = m * (a < arm * .45 ? 1 : a < arm * .75 ? .58 : .3); add(x + a, y, c[0] * k | 0, c[1] * k | 0, c[2] * k | 0); add(x - a, y, c[0] * k | 0, c[1] * k | 0, c[2] * k | 0); add(x, y + a, c[0] * k | 0, c[1] * k | 0, c[2] * k | 0); add(x, y - a, c[0] * k | 0, c[1] * k | 0, c[2] * k | 0); }
    if (ap || lv > 3) { const q = ap ? (lv > 1 ? 4 : 3) : 3; for (let a = 2; a <= q; a++) for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) set(x + i * a, y + j * a, c, a > 2 ? .4 : .7); }
    rect(x - 1, y - 1, 3, 3, c, m); set(x, y, WHITE); if (lv) { set(x - 1, y, WHITE, .94); set(x + 1, y, WHITE, .94); set(x, y - 1, WHITE, .94); set(x, y + 1, WHITE, .94); }
    if (lv > 1) { for (const [i, j] of [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2]]) set(x + i, y + j, c, .5 * m); }
    if (lv > 2) { rect(x - 1, y - 1, 3, 3, WHITE); rect(x - 2, y - 1, 1, 3, c); rect(x + 2, y - 1, 1, 3, c); rect(x - 1, y - 2, 3, 1, c); rect(x - 1, y + 2, 3, 1, c); }
    if (lv > 4) { rect(x - 2, y - 1, 5, 3, WHITE); rect(x - 1, y - 2, 3, 5, WHITE); for (const [i, j, w, h] of [[-3, -1, 1, 3], [3, -1, 1, 3], [-1, -3, 3, 1], [-1, 3, 3, 1]]) rect(x + i, y + j, w, h, c); for (const a of [4, 5, 6]) for (const q of [-1, 1]) { add(x + a * q, y + 1, c[0] * .4 | 0, c[1] * .4 | 0, c[2] * .4 | 0); add(x + a * q, y - 1, c[0] * .4 | 0, c[1] * .4 | 0, c[2] * .4 | 0); add(x + 1, y + a * q, c[0] * .4 | 0, c[1] * .4 | 0, c[2] * .4 | 0); add(x - 1, y + a * q, c[0] * .4 | 0, c[1] * .4 | 0, c[2] * .4 | 0); } }
    if (pop > .04) { const r = Math.round((1 - pop) * 20) + 4; for (let a = 0; a < r; a += 2) for (const [i, j] of [[a, a - r], [a, r - a], [-a, a - r], [-a, r - a]]) add(x + i, y + j, c[0] * pop | 0, c[1] * pop | 0, c[2] * pop | 0); }
  }
  function ring(s, now) {
    const c = COL[s.k], x = Math.round(s.p[0]), y = Math.round(s.p[1]); for (const q of [0, .5]) { const u = (now / 1500 + q) % 1, r = 18 + u * 34 | 0, m = u < .35 ? .9 : u < .7 ? .5 : .22; for (let a = 0; a < r; a += 3) for (const [i, j] of [[a, a - r], [r - a, a], [-a, r - a], [a - r, -a]]) rect(x + i, y + j, 2, 2, c, m); }
  }
  const AX = [['躁', 0, -1, 0], ['靜', 0, 1, 0], ['輕', -1, 0, 0], ['重', 1, 0, 0], ['冷', 0, 0, -1], ['暖', 0, 0, 1]], CREAM = [233, 226, 200];
  const axis = (a, t) => [O[1] + a[1] * t, -O[0] + a[2] * t, O[2] + a[3] * t];
  function render(now) {
    cam(); buf.fill(0); const oi = S.only ? CELLS.indexOf(S.only) : -1; if (pool) { cast(); cloud(oi); dust(oi); }
    AX.forEach((a, i) => { if (flat() && (i === 2 || i === 3)) return; for (let t = .04; t < reach - .08; t += .034) { const p = proj(...axis(a, t)); add(p[0] | 0, p[1] | 0, 74, 68, 52); } });
    const a = shown(), yes = new Set(a); stars.forEach(s => { s.p = proj(s.x, s.y, s.z); s.on = yes.has(s); });
    const v = stars.slice().sort((p, q) => q.p[2] - p.p[2]); v.forEach(s => { if (!s.on) star(s, now, false); }); v.forEach(s => { if (s.on && s !== S.sel) star(s, now, true); });
    const g = a.length > 2 ? proj(...mid(a)) : null;
    if (S.rep >= 0 && trail.length) trail.forEach((m, i) => { const p = proj(...m); rect(p[0] | 0, p[1] | 0, 2, 2, CREAM, .35 + .6 * i / trail.length); });
    if (g && !S.sel) mark(Math.round(g[0]), Math.round(g[1]), 9, 5, CREAM);
    if (S.fresh && S.sel && S.sel.on && !flat()) ring(S.sel, now); if (S.sel && S.sel.on) { star(S.sel, now, true, true); mark(S.sel.sx, S.sel.sy, 15, 6, [255, 209, 102]); lead(S.sel); }
    return g;
  }
  function draw(now) { if (!W) return; const g = render(now); cx.putImageData(im, 0, 0); tags(g); }
  // 準星：四個角。引力中心是米白的，點到的那顆是金色的
  function mark(x, y, r, l, c) { for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { rect(i < 0 ? x - r : x + r - l + 1, j < 0 ? y - r : y + r - 1, l, 2, c); rect(i < 0 ? x - r : x + r - 1, j < 0 ? y - r : y + r - l + 1, 2, l, c); } }
  // 虛線：從那顆星拉到下面（桌機是旁邊）那張卡
  function lead(s) {
    const b = $('.sky-card', el); if (!b) return; const t = cv.getBoundingClientRect(), r = b.getBoundingClientRect(), x0 = s.sx, y0 = s.sy, dot = (x, y) => rect(Math.round(x), Math.round(y), 2, 2, CREAM, .8);
    if (wide.matches) { const X = Math.round(r.right - t.left) + 4, Y = Math.round(clamp(y0, r.top - t.top + 20, r.bottom - t.top - 20)), bend = Math.abs(Y - y0) > 1, e = X + 14; for (let x = x0 - 20; x > (bend ? e : X); x -= 6) dot(x, y0); if (bend) { const d = Math.sign(Y - y0); for (let y = y0; (Y - y) * d > 0; y += 6 * d) dot(e, y); for (let x = e; x > X; x -= 6) dot(x, Y); } }
    else { const Y = Math.round(r.top - t.top) - 4, X = clamp(x0, r.left - t.left + 12, r.right - t.left - 12); for (let y = y0 + 20; y < Y; y += 6) dot(x0 + (X - x0) * (y - y0) / (Y - y0), y); }
  }
  let trail = [];
  function tags(g) {      // 方向字、引力中心、滑鼠停在哪一顆：都是真的字，不畫在畫布上
    const L = box.x, T = box.y, m = side ? 24 : 4, zx = box.w - 50, zy = box.h - (side ? 116 : 92), put = (e, x, y) => { const w = e.offsetWidth, h = e.offsetHeight; const ix = Math.min(x + w / 2, box.w - 4) - zx, iy = Math.min(y + h / 2, box.h - m) - zy - 2; if (ix > 0 && iy > 0 && !none()) { if (iy < ix) y -= iy; else x -= ix; }      // 右下角那兩顆放大縮小會蓋到字，讓開
      e.style.transform = `translate(${Math.round(clamp(x - w / 2, 4, box.w - w - 4))}px,${Math.round(clamp(y - h / 2, m, box.h - h - m))}px)`; };
    $$('.sky-ax', st).forEach((e, i) => { const a = AX[i], no = flat() && (i === 2 || i === 3); e.hidden = no; if (no) return; const p = proj(...axis(a, reach)); e.classList.toggle('is-far', p[2] > .35); const s = S.sel; if (s && Math.abs(p[0] - s.sx) < 30 && Math.abs(p[1] - s.sy) < 30) p[1] = s.sy + (p[1] > s.sy ? 30 : -30); put(e, p[0] - L, p[1] - T); });      // 選中的那顆不給字蓋到
    const c = $('.sky-ct', st); c.hidden = !g || !!S.sel; if (!c.hidden) put(c, g[0] - L + 12 + c.offsetWidth / 2, g[1] - T - 16);
    const t = $('.sky-tip', st), s = S.tip; t.hidden = !s || s === S.sel; if (!t.hidden) { if (t.dataset.k !== s.c.id) { t.dataset.k = s.c.id; t.textContent = s.c.album; } put(t, s.sx - L, s.sy - T - 24); }
  }

  // ── 下面那一塊：引力中心＋重播，點了星就換成那張唱片 ──
  const dm = x => `${x.t.m}/${x.t.d}`;
  function head() {
    const b = shown(), f = !S.all && H.filtered(), name = [f && esc(H.facet()), S.only && NAMES[S.only]].filter(Boolean).join('、');
    $('.sky-hd', el).innerHTML = none() || lone() ? '' : `<p class="is-n${S.fresh ? ' is-new' : ''}"><b>${b.length}</b>張</p>` + (name ? `<p class="is-o">只看：${name}</p><button type="button" class="lnk" data-sky="all">全部亮起來</button>` : '<p class="is-s">一張唱片，一顆星</p>');
  }
  function info() {
    const a = shown(), l = S.rep >= 0 && a[a.length - 1], x = S.sel && S.sel.c, b = $('.sky-a', el);
    if (none() || lone()) { const n = lost(); b.dataset.k = ''; b.innerHTML = `<div class="sky-0"><p>${n ? `${n > 1 ? `這 ${n} 張都` : '這 1 張'}是自己加的，<br>還不知道放哪裡。` : '還沒有星星。<br>收一張，亮一顆。'}</p><a class="btn btn-k btn-w" href="/">去歌荒救星</a>${H.btn('去搜尋專輯', 'data-act="find-out"', 'btn-w')}</div>`; return; }
    const k = x ? 'c' + x.id : 'g', f = !S.all && H.filtered(), all = kept().length, one = l ? [`${dm(l.c)} 收的`, `<p class="is-one">${esc(l.c.album)}</p>`] : S.rep === 0 ? ['從頭開始', '<p>還沒有星星</p>']
      : S.only ? [`${all} 張裡面`, `<p><b><i class="sw" style="--c:${CELL[S.only]}"></i>${NAMES[S.only]}</b><span>${a.length} 張${a.length ? '，' + part(a.length, all) : ''}</span></p>`] : [f && a.length ? `這 ${a.length} 張偏向` : '你的收藏偏向', `<p>${say(a) || '這裡還沒有星星'}</p>`], say1 = `<small>${one[0]}</small>${one[1]}`;
    if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = x ? card(x) : `<div class="sky-say"></div>${deck()}`; if (!x) strip(); }
    if (x) { const on = P.x === x && P.st && P.st !== 'end', e = $('.sky-pl', b); e.innerHTML = on ? `${px('stop')}<span>停</span>` : `${px('play')}<span>放 30 秒</span>`; const g = $('.sky-go', b), L = H.link(x); g.href = L.href; $('span', g).textContent = L.long; $('.px', g).hidden = !L.direct; g.classList.toggle('is-quiet', !!on); } else { $('.sky-say', b).innerHTML = say1; $('.sky-dk', b).hidden = !list().length; knob(); }
  }
  const card = x => `<article class="sky-card fr"><div class="sky-c1"><button type="button" class="sky-cv1" data-sky="play" aria-label="放 30 秒：${esc(x.album)}">${H.cover(x, 84, { eager: true })}</button><div class="sky-tx"><h3>${esc(x.album)}</h3><p>${esc(x.artist)}</p><p class="sky-m"><i class="sw" style="--c:${CELL[x.cell]}"></i><b>${NAMES[x.cell]}</b>${x.fresh || S.fresh === x ? '<em>剛收的</em>' : `<span>${dm(x)} 收的</span>`}</p></div><button type="button" class="sky-x" data-sky="off" aria-label="關掉">${px('x')}</button></div>
<div class="sky-c2"><button type="button" class="sky-pl" data-sky="play"></button><a class="sky-go" target="_blank" rel="noopener" data-listen="${x.id}"><span></span>${px('out')}</a><button type="button" class="sky-i" data-open="${x.id}" aria-label="打開《${esc(x.album)}》">${px('info')}</button></div></article>`;
  const deck = () => `<div class="sky-dk fr"><button type="button" class="sky-rp" data-sky="run"></button><div class="sky-sl"><span></span><em></em><canvas></canvas><i></i><input type="range" min="0" step="1" aria-label="拉到某一天"></div><p class="sky-at"></p></div>`;
  // 拉桿：一張一條，照收的先後排，顏色是它那一格
  let SL = null;
  function strip() {
    const b = $('.sky-sl', el); if (!b) return; const a = list(), w = b.clientWidth, n = a.length, p = [6, 4, 2].find(q => n * q <= w) || 2, m = Math.min(n, w / p | 0), c = $('canvas', b); SL = { a, n, p, m, w: m * p };
    b.style.setProperty('--w', SL.w + 'px'); c.width = SL.w || 1; c.height = 16; const g = c.getContext('2d');
    for (let i = 0; i < m; i++) { const s = a[i * n / m | 0], h = s === a[n - 1] ? 16 : 10 + (s.tw % 3) * 2, [r, v, l] = COL[s.k]; g.fillStyle = `rgb(${r},${v},${l})`; g.fillRect(i * p, 16 - h, p > 2 ? p - 2 : 2, h); g.fillStyle = `rgb(${r * .62 | 0},${v * .62 | 0},${l * .62 | 0})`; g.fillRect(i * p + (p > 4 ? 2 : 1), 16 - h, p > 4 ? 2 : 1, h); }
    const r = $('input', b); r.max = n; knob();
  }
  function knob() {
    if (!SL || !$('.sky-sl', el)) return; const v = S.rep < 0 ? SL.n : S.rep, b = $('.sky-sl', el), r = $('input', b), l = SL.a[v - 1]; b.style.setProperty('--k', Math.round(v / (SL.n || 1) * SL.m) * SL.p + 'px'); if (+r.value !== v) r.value = v; r.setAttribute('aria-valuetext', l ? `${dm(l.c)}，${v} 張` : '0 張');
    $('.sky-at', el).innerHTML = `<small>${l ? dm(l.c) : '—'}</small><b>${v} 張</b>`; const k = $('.sky-rp', el), on = S.run ? '1' : S.rep >= 0 ? '2' : '0'; if (k.dataset.on !== on) { k.dataset.on = on; k.innerHTML = px(S.run ? 'stop' : 'play'); const t = S.run ? '停' : S.rep >= 0 ? '接著重播' : '從第一張重播'; k.setAttribute('aria-label', t); $('span', b).textContent = S.run ? '一張一張亮起來' : t; }
    $('em', b).textContent = l ? `${dm(l.c)}　${v} 張` : '';
  }
  // 八格燈條：一張一顆。太多張就一顆抵好幾張
  function lamps() {
    const c = {}; shown().concat(S.only ? kept().filter(s => !lit(s)) : []).forEach(s => { c[s.c.cell] = (c[s.c.cell] || 0) + 1; }); const all = {}; kept().forEach(s => { all[s.c.cell] = (all[s.c.cell] || 0) + 1; }); const top = Math.max(1, ...Object.values(all)), per1 = Math.ceil(top / (wide.matches ? 33 : 36)), b = $('.sky-l', el), sum = kept().length; b.hidden = $('.sky-lh', el).hidden = none() || lone(); if (b.hidden) return;
    if (!b.firstChild) b.innerHTML = CELLS.map(k => `<button type="button" data-cell="${k}" style="--c:${CELL[k]}"><b></b><i class="lp-a"></i><span>${NAMES[k]}</span></button>`).join('');
    b.style.setProperty('--top', Math.ceil(top / per1)); b.style.setProperty('--tr', Math.ceil(top / per1 / 3)); b.classList.toggle('has-on', !!S.only);
    $$('button', b).forEach(e => { const k = e.dataset.cell, n = c[k] || 0, u = Math.ceil(n / per1); $('b', e).innerHTML = `${n}<em> 張</em>${S.rep < 0 && n * 10 >= sum && n ? `<small>${part(n, sum)}</small>` : ''}`; e.style.setProperty('--n', u); e.style.setProperty('--f', Math.floor(u / 3)); e.style.setProperty('--r', u % 3); e.setAttribute('aria-pressed', S.only === k); e.setAttribute('aria-label', `${NAMES[k]} ${n} 張${n ? '，' + part(n, sum) : ''}`); e.disabled = !all[k] && S.only !== k; });
  }
  const lost = () => (none() ? 0 : H.items.filter(x => !x.pos && (S.all || H.pass(x))).length);      // 卡池外的沒有座標：真的去數，沒有就不寫
  function foot() { const n = lost(), e = $('.sky-no', el); $('.sky-ft', el).hidden = none() || lone(); e.hidden = !n || !!S.only; e.innerHTML = `<span>另外 ${n} 張是自己加的，</span><span>還不知道放哪裡。</span>`; }
  function paint() { gather(); el.classList.toggle('is-empty', none() || lone()); head(); info(); strip(); lamps(); foot(); S.dirty = S.cold = true; wake(); }

  function build() {
    el.innerHTML = `<div class="sky"><canvas class="sky-cv" aria-hidden="true"></canvas><div class="sky-w"><div class="sky-hd"></div>
<div class="sky-st" tabindex="0" role="application" aria-label="我的星圖。方向鍵轉，加減鍵放大縮小，Enter 看最靠近中間的那一張，再按一次換下一張">${AX.map(a => `<span class="sky-ax">${a[0]}</span>`).join('')}<span class="sky-ct" hidden>中心</span><span class="sky-tip" hidden></span></div>
<div class="sky-zm"><button type="button" data-sky="in" aria-label="放大">${px('plus')}</button><button type="button" data-sky="out" aria-label="縮小">${px('minus')}</button></div>
<div class="sky-p" data-edge><div class="sky-a" aria-live="polite"></div>${H.secLabel('照心情分', null, { cls: 'sky-lh' })}<div class="sky-l" role="group" aria-label="只亮哪一格"></div><div class="sky-ft"><p class="sky-no" hidden></p>${H.btn(`${px('share')}<span>做成圖分享</span>`, 'href="#sky-share" data-sky="share"')}</div></div></div></div>`;
    cv = $('.sky-cv', el); st = $('.sky-st', el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-sky],[data-cell]'); if (!b) return; const d = b.dataset;
      if (d.cell) { halt(); S.rep = -1; S.only = S.only === d.cell ? '' : d.cell; if (S.sel && !lit(S.sel)) pick(null); H.keep(paint); return; }
      ({ all() { halt(); S.rep = -1; S.only = ''; S.all = true; paint(); st.focus({ preventScroll: true }); }, off() { pick(null); st.focus({ preventScroll: true }); }, in() { zoom(1.35); }, out() { zoom(1 / 1.35); }, run() { S.run ? halt() : replay(); }, share() { H.go('sky-share'); },
        play() { const x = S.sel && S.sel.c; if (x) H.play(x, { from: $('.sky-card .cv', el), queue: list().map(s => s.c).reverse() }); } })[d.sky]();
    });
    el.addEventListener('input', e => { if (e.target.type !== 'range') return; halt(); seek(+e.target.value); });
    hands(); new ResizeObserver(() => { if (el.hidden) return; if (size()) { strip(); wake(); } }).observe(cv.parentNode);
    new IntersectionObserver(a => { seen = a[0].isIntersecting; if (seen) wake(); }).observe(st);
  }

  // ── 重播 ──
  function seek(n, flash) {
    const a = list(); n = clamp(n, 0, a.length); const was = S.rep < 0 ? a.length : S.rep; if (flash) for (let i = was; i < n; i++) a[i].born = performance.now();
    S.rep = n >= a.length && !S.run ? -1 : n; trail = []; const q = Math.max(1, n / 60 | 0); for (let i = 3; i <= n; i += q) trail.push(mid(a.slice(0, i))); head(); info(); lamps(); S.dirty = true; wake();
  }
  let clock = 0;
  function replay() {
    const a = list(); if (!a.length) return; pick(null, true); S.run = true; if (S.rep < 0) { S.rep = 0; trail = []; stars.forEach(s => { s.born = 0; }); }
    const step = Math.max(1, Math.ceil(a.length / 140)), go = () => { const n = S.rep + (calm.matches ? 10 : step); if (n >= a.length) { S.run = false; seek(a.length, !calm.matches); return; } seek(n, !calm.matches); clock = setTimeout(go, calm.matches ? 700 : 92); }; clearTimeout(clock); go();
  }
  function halt() { clearTimeout(clock); if (S.run) { S.run = false; knob(); } }

  // ── 點一顆星。用找的（不是用點的）才把那顆轉到面前 ──
  function pick(s, quiet) { S.sel = s || null; S.tip = null; S.vy = S.vp = 0; if (!quiet) { info(); S.dirty = true; wake(); if (s) room(); } }
  function face(s) {      // 轉到面前：那顆的方位對著我們
    if (flat()) return; const y = Math.atan2(-s.x, -s.z), q = Math.hypot(s.x, s.z), p = clamp(Math.atan2(s.y, q) * -.5 + .1, -.7, .7); let d = (y - S.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; d -= Math.sign(d) * Math.min(Math.abs(d), .5);
    if (calm.matches) { S.yaw += d; S.pit = p; } else S.turn = { t: performance.now(), a: S.yaw, d, p0: S.pit, p1: p }; wake();
  }
  const near = () => { const X = box.x + box.w / 2, Y = box.y + box.h / 2; return stars.filter(s => s.on).sort((a, b) => Math.hypot(a.sx - X, a.sy - Y) - Math.hypot(b.sx - X, b.sy - Y)); };
  const hit = (x, y, r) => { let b = null, bd = r; stars.forEach(s => { if (!s.on) return; const d = Math.hypot(s.sx - box.x - x, s.sy - box.y - y) + s.p[2] * 2; if (d < bd) { bd = d; b = s; } }); return b; };
  function zoom(k, X, Y) {
    const z = clamp(S.zoom * k, .8, 3.4), r = z / S.zoom; X = X === undefined ? 0 : X - box.w / 2; Y = Y === undefined ? 0 : Y - box.h / 2; S.dx = X + (S.dx - X) * r; S.dy = Y + (S.dy - Y) * r; const m = Math.max(0, z - 1) * box.w * .5; S.dx = clamp(S.dx, -m, m); S.dy = clamp(S.dy, -m, m); S.zoom = z; S.idle = performance.now(); S.dirty = true; wake();
  }
  function hands() {
    const pts = new Map(); let d = null, pin = 0; const loc = e => { const r = st.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, gap = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    // touch-action 是 pan-y：直著滑歸頁面。兩根手指要自己擋，不然瀏覽器會拿去捲頁
    st.addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); st.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
    st.addEventListener('pointerdown', e => { if (e.button) return; pts.set(e.pointerId, loc(e)); S.vy = S.vp = 0; S.turn = null; S.idle = performance.now(); if (pts.size === 1) d = { m: 0, t: 0 }; else if (pts.size === 2) { pin = gap(); d = { m: 99 }; } try { st.setPointerCapture(e.pointerId); } catch (x) { /* 合成的事件沒有編號 */ } });
    st.addEventListener('pointermove', e => {
      const q = loc(e), o = pts.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse') { const s = hit(q[0], q[1], 16); if (s !== S.tip) { S.tip = s; st.style.cursor = s ? 'pointer' : ''; S.dirty = true; wake(); } } return; }
      pts.set(e.pointerId, q); const dx = q[0] - o[0], dy = q[1] - o[1];
      if (pts.size === 2) { const g = gap(); zoom(g[0] / (pin[0] || 1), g[1], g[2]); if (!flat()) { S.yaw -= (g[1] - pin[1]) * .008; S.pit = clamp(S.pit + (g[2] - pin[2]) * .007, -1.2, 1.2); } pin = g; return; }
      d.m += Math.abs(dx) + Math.abs(dy); d.x = (d.x || 0) + dx; d.y = (d.y || 0) + dy; if (d.m < 6) return; if (!d.go) { if (e.pointerType === 'touch' && Math.abs(d.y) > Math.abs(d.x)) return; d.go = 1; } if (flat()) { if (S.zoom > 1) { S.dx += dx; S.dy += dy; zoom(1); } return; } S.tip = null; st.classList.add('is-drag'); S.yaw -= dx * .0078; S.pit = clamp(S.pit + dy * .0062, -1.2, 1.2); const t = performance.now(), dt = Math.max(8, t - (d.t || t - 16)); d.t = t; S.vy = clamp(S.vy * .6 - dx * .0078 / dt * .4, -.004, .004); S.vp = clamp(S.vp * .6 + dy * .0062 / dt * .4, -.002, .002); S.dirty = true; wake();
    });
    const up = e => { if (!pts.delete(e.pointerId)) return; st.classList.remove('is-drag'); S.idle = performance.now(); if (pts.size) { S.vy = S.vp = 0; return; } const k = d; d = null; if (k.t && performance.now() - k.t > 60) S.vy = S.vp = 0; if (k.m < 6 && e.type === 'pointerup') { const q = loc(e), s = hit(q[0], q[1], e.pointerType === 'mouse' ? 16 : 26); if (S.run) halt(); S.fresh = null; pick(s === S.sel ? null : s); head(); } wake(); };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', e => { S.vy = S.vp = 0; up(e); }); st.addEventListener('pointerleave', () => { if (S.tip) { S.tip = null; S.dirty = true; wake(); } });
    st.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); const q = loc(e); zoom(Math.exp(-e.deltaY * .01), q[0], q[1]); }, { passive: false });      // 觸控板兩指開合；一般滾輪照樣捲頁
    st.addEventListener('keydown', e => {
      const k = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k && !flat()) { e.preventDefault(); S.yaw += k[0] * .14; S.pit = clamp(S.pit + k[1] * .1, -1.2, 1.2); S.idle = performance.now(); S.dirty = true; return wake(); }
      if (e.key === '+' || e.key === '=') return zoom(1.25); if (e.key === '-') return zoom(.8);
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const a = S.ring && S.ring.length && S.sel ? S.ring : (S.ring = near()); const i = a.indexOf(S.sel); pick(a[(i + 1) % a.length]); }
    });
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && el && !el.hidden && !H.layers.length && !e.isComposing) { if (S.run) halt(); else if (S.sel) { pick(null); st.focus({ preventScroll: true }); } else if (S.only) { S.only = ''; paint(); } } });

  // ── 一格一格畫。有在動才每一格都畫；放著的時候慢慢轉，四十秒沒碰就只剩星星在閃 ──
  let raf = 0, last = 0, drawn = 0, seen = true;
  const live = () => el && !el.hidden && seen && !document.hidden && H.here().base && H.here().base.id === 'sky' && (!H.layers.length || S.dirty);
  function wake() { if (!raf && live()) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0; if (!live()) return; const dt = Math.min(50, now - last); last = now; let hot = S.dirty || S.run; const f = flat();
    if (S.turn) { const k = clamp((now - S.turn.t) / 420, 0, 1), e = 1 - (1 - k) ** 3; S.yaw = S.turn.a + S.turn.d * e; S.pit = S.turn.p0 + (S.turn.p1 - S.turn.p0) * e; if (k === 1) S.turn = null; hot = true; }
    if (!st.classList.contains('is-drag') && (Math.abs(S.vy) > .00004 || Math.abs(S.vp) > .00004)) { S.yaw += S.vy * dt; S.pit = clamp(S.pit + S.vp * dt, -1.2, 1.2); const k = Math.pow(.91, dt / 16.7); S.vy *= k; S.vp *= k; hot = true; }
    const rest = now - S.idle, drift = !f && !S.sel && !S.turn && rest > 1400 && rest < 42e3 && !st.matches(':focus-visible'); if (drift) S.yaw += dt * .00009; if (S.fresh && S.sel && !f) hot = true;
    const pop = stars.some(s => s.born && now - s.born < 800); if (hot || pop || now - drawn > (drift ? 32 : 240)) { drawn = now; const t = performance.now(); draw(now); S.dirty = false; cost.push(performance.now() - t); if (cost.length > 240) cost.shift(); }
    if (!f || hot || pop) raf = requestAnimationFrame(loop);
  }
  const cost = []; H.sky = { S, cost, stars: () => stars, draw: () => draw(performance.now()), pick: no => { const s = stars.find(t => t.c.no === +no); if (s) { face(s); pick(s); } } };
  document.addEventListener('visibilitychange', wake); H.on('change', () => { if (el && !el.hidden) { S.all = false; if ($('.sky-a', el)) { const b = $('.sky-a', el); if (!S.sel) b.dataset.k = ''; paint(); } } }); H.on('play', () => { if (el && !el.hidden && S.sel) { info(); if (P.st === 'load') room(); } }); H.on('route', wake);
  // 手機：那張卡被底部導覽或唱盤機蓋到，頁面就往上讓一點（放歌時不超過 110px，不然唱盤機會縮成一條）
  function room() { if (wide.matches) return; requestAnimationFrame(() => { const c = $('.sky-card', el); if (!c) return; const css = getComputedStyle(document.documentElement), v = k => parseFloat(css.getPropertyValue(k)) || 0, over = c.getBoundingClientRect().bottom - (innerHeight - v('--tab-h') - v('--dock') - 12); if (over > 0) scrollBy({ top: P.x ? Math.min(110, over) : over, behavior: calm.matches ? 'auto' : 'smooth' }); }); }

  // ── 分享圖 1080×1920。星空用 360×640 畫好放大三倍，一格就是 3px；字不放大，在原尺寸上用黑體寫，跟頁面上同一種 ──
  // 方向字旁邊剛好有自己的星，就往外挪，不要蓋到
  const clear = (t, a) => { let p; for (let l = 1.24; l < 1.56; l += .04) { p = proj(...axis(t, l)); if (!a.some(s => Math.abs(s.sx - p[0]) < 17 && Math.abs(s.sy - p[1]) < 17)) break; } return p; };
  async function picture() {
    gather(); const w = 360, h = 640, keep = [W, Ht, im, buf, box, G, S.zoom, S.dx, S.dy, S.sel, S.rep], a = list(), m = mid(a), few = a.length < 3, near1 = few ? '' : cellAt(m), fam = getComputedStyle(document.documentElement).getPropertyValue('--read') || 'sans-serif', font = z => `400 ${z}px ${fam}`;
    const says = { top: '我的唱片櫃', one: '一張唱片，一顆星', to: few ? '' : '整體偏向', side: few ? '' : `${NAMES[near1]}那一邊`, lean: few ? '' : say(a).split('<span>')[1].replace(/<.*/, ''), url: 'dipvinyl.tw' };
    await Promise.all([document.fonts.load(font(48), `${Object.values(says).join('')}${a.length}張中心${AX.map(t => t[0]).join('')}沾記`), pool ? 0 : new Promise(ok => setTimeout(ok, 1500))]).catch(() => {});      // 黑體是切成很多份的，要把會用到的字先叫齊
    const small = document.createElement('canvas'); small.width = w; small.height = h; const sx = small.getContext('2d'); let ax, hub;
    try { W = w; Ht = h; im = sx.createImageData(w, h); buf = new Uint32Array(im.data.buffer); box = { x: 0, y: 108, w, h: 360 }; G = null; pic = true; S.zoom = flat() ? 1 : .94; lens = 9;      // 直式的圖兩頭有字，鏡頭拉平一點，近的那幾顆才不會飛出去
      S.dx = S.dy = 0; S.sel = null; S.rep = -1; S.cold = true; const at0 = render(performance.now()); hub = at0 && [Math.round(at0[0]) * 3, Math.round(at0[1]) * 3];
      ax = AX.map((t, i) => (flat() && (i === 2 || i === 3) ? null : [t[0], ...clear(t, a)])).filter(Boolean);
      for (let i = 0; i < 150; i++) { const v = Math.imul(i + 3, 2654435761) >>> 0, x = v % w, y = (v >>> 9) % h, c = [CREAM, [255, 209, 102], [143, 155, 255], [255, 143, 163]][i % 4]; if (!buf[y * w + x]) { const q = i % 3 ? 1 : 2; rect(x, y, q, q, c, .42); } }      // 底下那片星點，跟站上同一種
      sx.putImageData(im, 0, 0); } finally { lens = 4.2; pic = false; [W, Ht, im, buf, box, G, S.zoom, S.dx, S.dy, S.sel, S.rep] = keep; stars.forEach(s => { s.p = null; }); S.dirty = S.cold = true; }
    const c = document.createElement('canvas'); c.width = w * 3; c.height = h * 3; const g = c.getContext('2d'); g.fillStyle = '#060609'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, c.width, c.height);
    // 字：給基線的位置。後面墊黑，星點才不會落在字旁邊像標點
    const put = (t, x, y, z, col, al) => { if (!t) return 0; g.font = font(z); const l = g.measureText(t).width; x = al === 'right' ? x - l : x; g.fillStyle = '#060609'; g.fillRect(Math.floor(x) - 9, Math.round(y - z * .96), Math.ceil(l) + 18, Math.round(z * 1.3)); g.fillStyle = col; g.fillText(t, x, y); return l; };
    ax.forEach(([t, x, y, d]) => { const X = clamp(Math.round(x) * 3, 54, 1026), Y = Math.round(y) * 3; g.fillStyle = '#060609'; g.fillRect(X - 33, Y - 33, 66, 66); g.font = font(48); const b = g.measureText(t); g.fillStyle = d > .35 ? '#a3986f' : '#fff3c8'; g.fillText(t, X - b.width / 2, Y + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); });
    if (hub) put('中心', hub[0] + 39, hub[1] - 27, 36, '#fff3c8');
    const L = 84; put(says.top, L, 168, 48, '#e9e2c8'); const n = put(String(a.length), L - 6, 324, 144, '#fff3c8'); put('張', L + n + 12, 324, 60, '#b5ab8a'); put(says.one, L, 390, 36, '#b5ab8a');
    if (!few) { put(says.to, L, 1482, 36, '#b5ab8a'); put(says.side, L + 72, 1570, 72, '#fff3c8'); g.fillStyle = CELL[near1]; g.fillRect(L, 1520, 48, 48); put(says.lean, L, 1642, 44, '#e9e2c8'); }
    const logo = new Image(); logo.src = '/logo-tc.png?v=4'; try { await logo.decode(); g.imageSmoothingEnabled = true; g.drawImage(logo, L, 1728, 402, 402 * logo.height / logo.width); } catch (e) { put('沾記唱片', L, 1800, 72, '#fff3c8'); } put(says.url, 996, 1804, 40, '#b5ab8a', 'right');
    return c;
  }
  async function share() {
    const a = list().length; let url = ''; const h = H.sheet({ title: '做成圖分享', cls: 'is-skysh', html: `<div class="sky-sh"><span class="sky-ph"><i>正在畫⋯</i></span><p>圖上是你現在轉到的角度。</p></div>`, foot: H.btn('存這張圖', 'data-save disabled', 'btn-k'), onClose: () => setTimeout(() => URL.revokeObjectURL(url), 6e4) });
    const c = await picture(), blob = await new Promise(ok => c.toBlob(ok, 'image/png')); wake(); if (!h.open || !blob) return; url = URL.createObjectURL(blob);
    const im = Object.assign(new Image(), { src: url, alt: `星圖分享圖，${a} 張` }), file = new File([blob], 'dipvinyl-my-stars.png', { type: 'image/png' }), b = $('[data-save]', h.box); await im.decode().catch(() => {}); $('.sky-ph', h.box).replaceChildren(im); b.disabled = false;      // 放真的圖，手機長按也存得到
    b.onclick = () => { Object.assign(document.createElement('a'), { href: url, download: file.name }).click(); H.toast('圖存好了。'); };
    if (navigator.canShare && navigator.canShare({ files: [file] }) && !wide.matches) { b.insertAdjacentHTML('beforebegin', H.btn('傳出去', 'data-send')); $('[data-send]', h.box).onclick = () => navigator.share({ files: [file] }).catch(() => {}); }
  }

  // ── 登記畫面 ──
  let extra = null;
  function home() {      // 回到剛打開的樣子
    halt(); Object.assign(S, { yaw: YAW, pit: PIT, zoom: 1, dx: 0, dy: 0, vy: 0, vp: 0, sel: null, tip: null, only: '', all: false, rep: -1, none: false, flat: false, turn: null, idle: 0, fresh: null }); trail = []; stars.forEach(s => { s.born = 0; });
    if (extra) { H.unadd(extra); extra = null; }
  }
  H.on('lab', home);
  const again = () => { const b = $('.sky-a', el); if (b) b.dataset.k = ''; paint(); if (size()) { strip(); wake(); } };
  H.screen({ id: 'sky', title: '我的星圖', tab: 'sky', enter(b, a) {
    if (!el) { el = b; build(); } S.all = false; S.idle = performance.now(); gather(); const f = H.items.find(x => x.fresh && x.pos && !x.lit); again(); if (f && !none()) welcome(f); else if (a) H.sky.pick(a); }, leave() { halt(); } });
  function welcome(x) { x.lit = true; const s = stars.find(t => t.c === x); if (!s) return; S.fresh = x; s.born = performance.now() + 260; face(s); pick(s); head(); }
  const scr = (o, f) => H.screen({ tab: 'sky', over: 'sky', enter: (b, a, e) => { if (e.fresh) { f(a); again(); } }, ...o });
  scr({ id: 'sky-star', title: '點一顆星' }, a => { gather(); H.sky.pick(a || 97); });
  scr({ id: 'sky-cell', title: '只亮一格：恍惚' }, () => { S.only = 'languid'; });
  scr({ id: 'sky-replay', title: '重播：一張一張亮起來' }, () => { gather(); S.rep = 30; replay(); });
  scr({ id: 'sky-only', title: '從唱片櫃帶著篩選過來：只看爵士' }, () => { H.state.genre = 'jazz'; H.emit('change', { quiet: true }); });
  scr({ id: 'sky-new', title: '剛收進一張' }, () => { extra = H.next.find(x => !H.has(x) && x.cell === 'lift') || H.next[0]; extra.lit = false; H.add(extra, 'tune'); gather(); welcome(extra); });
  scr({ id: 'sky-empty', title: '一張都還沒收' }, () => { S.none = true; });
  scr({ id: 'sky-flat', title: '平面版：減少動態的時候' }, () => { S.flat = true; });
  scr({ id: 'sky-own', title: '有一張自己加的，還不知道放哪裡' }, () => { const y = H.get('out-cape7'); if (y && !H.has(y)) { H.add(y, 'own'); y.fresh = false; } setTimeout(() => { if (H.here().screen.id === 'sky-own') scrollTo(0, 9999); }, 60); });      // 離開時 open.js 會把這張拿掉
  H.screen({ id: 'sky-share', title: '星圖分享圖', tab: 'sky', over: 'sky', enter() { share(); } });
})(window.SHELF);

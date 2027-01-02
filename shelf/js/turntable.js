/* 像素唱盤機：跟頻率光譜同一家做的機器（顏色是從 tune/panel-all.png 取的：灰藍鐵殼、黃銅牌、橘燈、凹進去的窗）。
 * 一格＝2px，整台一格一格算，不用圖檔。這支只管畫；什麼時候轉、唱臂什麼時候落下在 deck.js。
 *   Turntable.chassis(canvas, { W, H, parts })   機殼，畫一次就好。parts 見下面
 *   const t = new Turntable(canvas, { W, H, cx, cy, R, ax, ay, L, lab, rest });
 *   t.draw({ rec 盤上有沒有唱片, drop 離盤面多高 0–1, arm 0 收著 → 1 在盤上, lift 唱臂抬多高 0–1, prog 放到哪 0–1, spin 轉了幾度, lamp 燈 })
 *   Turntable.texture(url, 顏色) 封面縮成小圖，給圓標取色，讀不到就整塊塗那個顏色；Turntable.disc(canvas, tex, r, spin) 一張離開封套的唱片 */
(function (g) {
  'use strict';
  const C = (h, a = 255) => { const n = parseInt(h.slice(1), 16); return ((a << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
  const P = {
    out: C('#07080d'), hi: C('#4e555b'), hi2: C('#5f676e'), fr: C('#353a40'), fr2: C('#2b2f35'), seam: C('#090911'), lip: C('#3c3f44'), body: C('#21262a'), bodyL: C('#262c30'), bodyD: C('#1d2125'),
    wellE: C('#05060b'), wellH: C('#41464c'), well: C('#050507'), wellT: C('#15141a'),
    br: C('#bda074'), brH: C('#d6ba8c'), brL: C('#967954'), brD: C('#5e4a33'), brO: C('#1a0b00'), rust: C('#5a3420'), rust2: C('#45302a'),
    scO: C('#0c0e14'), sc: C('#38383e'), scH: C('#45464d'), scX: C('#1e2026'),
    amb: C('#ffb753'), ambH: C('#fde583'), ambD: C('#7a4a12'), off: C('#5b5d4a'), offD: C('#33352b'),
    kn: [C('#e0c48f'), C('#bda074'), C('#8f7048'), C('#5e4a33'), C('#3a2d20')],
    mat: C('#1a1a1f'), mat2: C('#222228'), mat3: C('#121216'), pin: C('#e9e2c8'),
    v: [C('#08080a'), C('#111115'), C('#1c1c21'), C('#2e2e36'), C('#4b4d57'), C('#777b87')], rim: C('#2a2a31'),
    lab: C('#c8553a'), lab2: C('#a8402a'),
    a1: C('#fff3c8'), a2: C('#cfc4a0'), a3: C('#7d745a'), dk: C('#0b0c10'), dk2: C('#23262c'), dk3: C('#43484f'), red: C('#d8553f'), white: C('#ffffff'),
  };
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];      // 4×4 有序抖色：亮面的邊用它，才不會變成柔焦
  const dim = (c, k) => ((c & 0xff000000) | (((c >> 16 & 255) * k) << 16) | (((c >> 8 & 255) * k) << 8) | ((c & 255) * k)) >>> 0;

  function board(cv, W, H) {
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = W * 2 + 'px'; cv.style.height = H * 2 + 'px'; }
    const x = cv.getContext('2d'), im = x && x.createImageData(W, H), b = im ? new Uint32Array(im.data.buffer) : new Uint32Array(W * H);      // 沒有畫布的瀏覽器：照樣放歌，只是看不到唱盤
    const put = (i, j, v) => { if (i >= 0 && j >= 0 && i < W && j < H) b[j * W + i] = v; }, get = (i, j) => (i >= 0 && j >= 0 && i < W && j < H ? b[j * W + i] : 0);
    return { W, H, b, put, get, box: (i, j, w, h, v) => { for (let y = j; y < j + h; y++) for (let k = i; k < i + w; k++) put(k, y, v); }, flush: () => { if (x) x.putImageData(im, 0, 0); }, clear: () => b.fill(0) };
  }

  // ── 機殼 ──
  const SCREW = ['..###..', '.#hhh#.', '#hx.xh#', '#h.x.h#', '#hx.xh#', '.#hhh#.', '..###..'], BOLT = ['.##.', '#hh#', '#hh#', '.##.', '.oo.'];
  const art = (c, x, y, rows, map) => rows.forEach((r, j) => [...r].forEach((k, i) => { if (map[k]) c.put(x + i, y + j, map[k]); }));
  const PARTS = {
    // 凹進去的窗：上緣暗、下緣與右緣吃到光
    // 外面一圈兩格寬的凸框，跟頻率光譜 FREQUENCY 那個窗同一種：左上吃光、右下暗，貼著窗的下緣再亮一條
    win(c, { x, y, w, h }) {
      c.box(x - 2, y - 2, w + 4, h + 4, P.fr); c.box(x - 1, y - 2, w + 2, 1, P.hi); c.box(x - 2, y - 1, 1, h + 2, P.hi); c.box(x - 1, y + h + 1, w + 2, 1, P.fr2); c.box(x + w + 1, y - 1, 1, h + 2, P.fr2);
      for (const [i, j] of [[x - 2, y - 2], [x + w + 1, y - 2], [x - 2, y + h + 1], [x + w + 1, y + h + 1]]) c.put(i, j, P.body);
      c.box(x, y, w, h, P.wellE); c.box(x + 1, y + 1, w - 2, h - 2, P.well); c.box(x + 1, y + 1, w - 2, 1, P.wellT); c.box(x, y + h, w, 1, P.hi); c.box(x + w, y, 1, h, P.wellH);
    },
    // 黃銅牌，字由 HTML 疊上去
    plate(c, { x, y, w, h }) { c.box(x, y, w, h, P.brO); c.box(x + 1, y + 1, w - 2, h - 2, P.br); c.box(x + 1, y + 1, w - 3, 1, P.brH); c.box(x + 1, y + h - 2, w - 2, 1, P.brL); c.box(x + w - 2, y + 1, 1, h - 2, P.brL); c.put(x + 2, y + h - 3, P.brH); c.put(x + 3, y + h - 3, P.brH); c.put(x + w - 4, y + h - 3, P.brH); c.put(x + w - 3, y + h - 4, P.brH); },
    screw(c, { x, y, rust }) { if (rust) { c.box(x + 2, y + 7, 3, 2, P.rust2); c.box(x + 2, y + 7, 1, 4, P.rust); c.put(x + 3, y + 9, P.rust2); c.put(x + 2, y + 12, P.rust2); } art(c, x, y, SCREW, { '#': P.scO, h: P.scH, x: P.scX, '.': 0 }); c.put(x + 3, y + 3, P.scX); c.put(x + 3, y + 2, P.sc); c.put(x + 3, y + 4, P.sc); c.put(x + 2, y + 3, P.sc); c.put(x + 4, y + 3, P.sc); },
    dish(c, { x, y, r }) { for (let j = -r; j < r; j++) for (let i = -r; i < r; i++) { const d = Math.hypot(i + .5, j + .5); if (d <= r) c.put(x + i, y + j, d > r - 1 ? ((i + j) / d > .5 ? P.wellH : P.wellE) : P.well); } },
    bolt(c, { x, y }) { art(c, x, y, BOLT, { '#': P.scO, h: P.sc, o: P.hi }); },
    seam(c, { y, x = 6, w }) { c.box(x, y, w || c.W - 12, 1, P.seam); c.box(x, y + 1, w || c.W - 12, 1, P.lip); },
    vseam(c, { x, y, h }) { c.box(x, y, 1, h, P.seam); c.box(x + 1, y, 1, h, P.lip); },
    // 刻度：轉速旁邊那排
    ticks(c, { x, y, n, step = 3, w = 3 }) { for (let i = 0; i < n; i++) c.box(x, y + i * step, i % 4 ? w - 2 : w, 1, i % 4 ? P.brD : P.brL); },
    // 散熱孔
    vents(c, { x, y, n, h }) { for (let i = 0; i < n; i++) { c.box(x + i * 3, y, 1, h, P.seam); c.box(x + i * 3 + 1, y, 1, h, P.bodyL); } },
  };
  function chassis(cv, { W, H, parts = [], open, slim }) {      // open：貼著畫面左右與下緣，不畫圓角。slim：縮成一條那台，框薄兩格
    const c = board(cv, W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (x * 73 + y * 151 + (x * y) % 17) % 97; c.put(x, y, k === 0 ? P.bodyL : k === 41 ? P.bodyD : P.body); }
    const a = slim ? 3 : 5, b = slim ? 3 : 4;
    c.box(0, 0, W, a, P.fr); c.box(0, H - b, W, b, P.fr2); c.box(0, 0, a, H, P.fr); c.box(W - a, 0, a, H, P.fr);
    c.box(0, 0, W, 1, P.out); c.box(1, 1, W - 2, 1, P.hi); c.box(1, 2, W - 2, 1, P.fr);
    c.box(0, H - 1, W, 1, P.out); c.box(0, 0, 1, H, P.out); c.box(W - 1, 0, 1, H, P.out); c.box(1, 1, 1, H - 2, P.hi); c.box(W - 2, 2, 1, H - 3, P.fr2);
    c.box(a, a, W - a * 2, 1, P.seam); c.box(a, a, 1, H - a - b, P.seam); c.box(W - a - 1, a, 1, H - a - b, P.seam); c.box(a, H - b, W - a * 2, 1, P.hi); c.box(a + 1, a + 1, W - a * 2 - 2, 1, P.bodyL);
    for (const [x, y] of [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2]]) c.put(x, y, P.out);
    if (!open) for (const [x, y] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]]) c.put(x, y, 0);
    parts.forEach(p => PARTS[p.t](c, p)); c.flush(); return c;
  }

  // ── 唱片表面：溝紋一圈一圈、三道曲間、兩片反光。回傳這一格的顏色 ──
  function vinyl(dx, dy, r, R, L, spin, tex, px, py) {
    if (r <= L) {
      if (r < 1) return P.pin;
      if (tex) {
        const cs = Math.cos(-spin), sn = Math.sin(-spin), u = (dx * cs - dy * sn) / L, v = (dx * sn + dy * cs) / L, N = tex.n;
        const x = Math.min(N - 1, Math.max(0, ((u * .46 + .5) * N) | 0)), y = Math.min(N - 1, Math.max(0, ((v * .46 + .5) * N) | 0)), c = tex.d[y * N + x];
        return r > L - 1 ? dim(c, .66) : c;
      }
      const k = (((Math.atan2(dy, dx) - spin) % 6.283) + 6.283) % 6.283;
      return r > L - 1 || (k < 1.1 && r > L * .45) ? P.lab2 : P.lab;
    }
    if (r > R - 1) return P.rim;
    if (r < L + 1.6) return P.v[0];
    const t = (r - L) / (R - L), gap = Math.abs(t - .3) < .024 || Math.abs(t - .54) < .024 || Math.abs(t - .78) < .024;
    const a = Math.atan2(dy, dx), h = Math.pow(Math.abs(Math.cos(a - 2.25)), 14);      // 反光不跟著轉：燈沒動
    let lv = ((r | 0) & 1 ? 1 : .2) + h * 3.1 + (gap ? 1 : 0);
    lv += (B4[(py & 3) * 4 + (px & 3)] / 16 - .5) * (h > .05 ? 1 : 0);
    return P.v[Math.max(0, Math.min(5, Math.round(lv)))];
  }

  class Turntable {
    constructor(cv, o) { this.cv = cv; this.o = o; this.tex = null; }
    angle(rho) {      // 唱針要落在離圓心 rho 格的地方，唱臂該轉幾度（從正下方往左算）
      const o = this.o, d = Math.hypot(o.ax - o.cx, o.ay - o.cy), a = Math.acos(Math.max(-1, Math.min(1, (o.L * o.L + d * d - rho * rho) / (2 * o.L * d))));
      return Math.atan2(o.ax - o.cx, o.cy - o.ay) - a;
    }
    draw(st) {
      const o = this.o, c = this.c && this.c.W === o.W && this.c.H === o.H ? this.c : (this.c = board(this.cv, o.W, o.H)), { put, get, box } = c; c.clear();
      const disc = (cx, cy, r, f) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const dx = x + .5 - cx, dy = y + .5 - cy, d = Math.hypot(dx, dy); if (d <= r) { const v = f(dx, dy, d, x, y); if (v) put(x, y, v); } } };
      const { cx, cy, R } = o, N = Math.round(R * 6.283 / 2.9);
      // 機台上挖一個圓槽：左上暗、右下吃到光
      disc(cx, cy, R + 2, (dx, dy, d) => { if (d <= R) return 0; const t = (dx + dy) / d; return t > .9 ? P.wellH : t > .2 ? P.fr : P.wellE; });
      // 唱盤：銅圈滾花（跟頻率光譜那三個輪子同一種），裡面是橡膠墊
      disc(cx, cy, R, (dx, dy, d) => {
        const t = -(dx + dy) / (d * 1.414);
        if (d > R - 1) return t > .45 ? P.kn[1] : t > -.3 ? P.kn[2] : P.kn[3];
        if (d > R - 3) { const k = Math.floor((Math.atan2(dy, dx) + st.spin) / 6.283 * N) & 1, l = (k ? 0 : 2) + (t > .5 ? 0 : t > -.35 ? 1 : 2); return P.kn[Math.min(4, l)]; }
        if (d > R - 4) return P.dk;
        return d < 1 ? P.pin : (d | 0) % 5 === 0 ? P.mat3 : (d | 0) % 5 === 1 ? P.mat2 : P.mat;
      });
      if (st.rec) {
        const up = Math.round((st.drop || 0) * 5), r = R - 4 + up;
        if (up) disc(cx + up, cy + up, r, (dx, dy, d, x, y) => { const v = get(x, y); return v ? dim(v, .45) : 0x66000000; });
        disc(cx, cy, r, (dx, dy, d, x, y) => vinyl(dx, dy, d, r, o.lab + (up >> 1), st.spin, this.tex, x, y));
      }
      // 唱臂
      const out = R - 7, rho = out - (out - o.lab - 3) * (.04 + .62 * (st.prog || 0)), a = o.rest + (this.angle(rho) - o.rest) * st.arm, ux = -Math.sin(a), uy = Math.cos(a);
      const at = d => [o.ax + ux * d, o.ay + uy * d], lf = 1 + Math.round((st.lift || 0) * 2), L = o.L, seen = new Set();
      const shade = (x, y) => { const k = y * o.W + x; if (seen.has(k)) return; seen.add(k); const v = get(x, y); put(x, y, v ? dim(v, .5) : 0x80000000); };
      const B = o.base || 8;
      disc(o.ax, o.ay, B + 1, (dx, dy, d) => (d > B ? ((dx + dy) > 2 ? P.hi : P.wellE) : d > B - 1 ? P.scO : d > B - 2 ? ((dx + dy) < 0 ? P.hi2 : P.fr2) : d > B - 4 ? P.fr : P.fr2));
      { const d = L * .66, x = Math.round(o.ax - Math.sin(o.rest) * d), y = Math.round(o.ay + Math.cos(o.rest) * d); box(x - 4, y - 2, 9, 6, P.wellE); box(x - 3, y - 1, 7, 4, P.fr); box(x - 3, y - 1, 7, 1, P.hi); box(x - 1, y - 2, 3, 5, P.dk); box(x - 2, y, 1, 2, P.br); box(x + 2, y, 1, 2, P.brL); }      // 唱臂架
      for (let d = -12; d <= L; d += .5) { const [x, y] = at(d), w = d < -4 ? 3 : d > L - 8 ? 2 : 1; for (let i = -w; i <= w; i++) for (let j = -1; j <= 1; j++) shade(Math.round(x) + lf + i, Math.round(y) + lf + j); }
      const stamp = (d, n, v, ox = 0, oy = 0) => { const [x, y] = at(d); box(Math.round(x) - (n >> 1) + ox, Math.round(y) - (n >> 1) + oy, n, n, v); };
      for (let d = -12; d <= -5; d += .5) stamp(d, 7, P.dk);      // 平衡錘：黃銅
      for (let d = -11; d <= -6; d += .5) stamp(d, 5, d > -7.5 ? P.brL : d > -8.5 ? P.brD : P.br);
      for (let d = -11; d <= -6; d += .5) { const [x, y] = at(d); put(Math.round(x) - 2, Math.round(y) - 2, P.brH); }
      for (let d = -5; d <= L - 7; d += .5) stamp(d, 4, P.dk);
      for (let d = L - 8; d <= L; d += .5) stamp(d, 6, P.dk);      // 唱頭：黃銅的，黑片上、機殼上都看得清楚；黑框只有一格
      for (let d = L - 7; d <= L - 1; d += .5) stamp(d, 4, d > L - 3 ? P.brL : P.br);
      for (let d = L - 7; d <= L - 3; d += .5) { const [x, y] = at(d); put(Math.round(x) - 2, Math.round(y) - 2, P.brH); put(Math.round(x) + 1, Math.round(y) + 1, P.brL); }
      for (let d = -5; d <= L - 5; d += .5) stamp(d, 2, P.a2);      // 臂身伸進唱頭裡，中間沒有縫
      for (let d = -5; d <= L - 5; d += .5) { const [x, y] = at(d); put(Math.round(x) - 1, Math.round(y) - 1, P.a1); }
      disc(o.ax, o.ay, 4, (dx, dy, d) => (d > 3 ? P.dk : (dx + dy) < -1 ? P.a1 : (dx + dy) > 2 ? P.a3 : P.a2)); box(Math.round(o.ax) - 1, Math.round(o.ay) - 1, 2, 2, P.dk2);
      { const [x, y] = at(L - 1), i = Math.round(x), j = Math.round(y); box(i - 2, j - 1, 4, 3, P.dk2); box(i - 1, j, 2, 2, st.lamp ? P.ambH : P.red); }      // 唱針座與燈
      if (o.key) {      // 啟動鍵與燈
        const { x, y } = o.key; box(x, y, 11, 8, P.wellE); box(x + 1, y + 1, 9, 6, P.fr); box(x + 1, y + 1, 9, 1, P.hi); box(x + 1, y + 6, 9, 1, P.fr2);
        box(x + 4, y + 3, 3, 2, st.lamp ? P.ambH : P.off); if (st.lamp) { box(x + 3, y + 3, 1, 2, P.ambD); box(x + 7, y + 3, 1, 2, P.ambD); box(x + 4, y + 5, 3, 1, P.amb); } else box(x + 4, y + 4, 3, 1, P.offD);
      }
      c.flush();
    }
  }

  // 封面縮成小圖，給圓標一格一格取色。抓不到、或對方不給讀（Discogs 的圖一定不給）：用那張唱片書背的顏色，連顏色都沒有才是預設的紅標
  const cache = new Map(), flat = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? { n: 1, d: new Uint32Array([(0xff000000 | parseInt(c.slice(5), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0]) } : null);
  Turntable.texture = (url, color) => {
    if (!url || /^https?:\/\/i\.discogs\.com\//.test(url)) return Promise.resolve(flat(color));
    if (!cache.has(url)) cache.set(url, new Promise(ok => {
      const i = new Image(); i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer';
      i.onload = () => { try { const n = 32, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, n, n); ok({ n, d: new Uint32Array(x.getImageData(0, 0, n, n).data.buffer.slice(0)) }); } catch (e) { ok(null); } };
      i.onerror = () => ok(null); i.src = url;
    }));
    return cache.get(url).then(t => t || flat(color));
  };
  // 一張完整的唱片（正面），半徑 r 格
  Turntable.disc = (cv, tex, r, spin) => {
    const n = r * 2, c = board(cv, n, n), L = Math.round(r * .4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = i + .5 - r, dy = j + .5 - r, d = Math.hypot(dx, dy); if (d <= r) c.put(i, j, vinyl(dx, dy, d, r, L, spin || 0, tex, i, j)); }
    c.flush(); return cv;
  };
  Turntable.chassis = chassis;
  g.Turntable = Turntable;
})(window);

/* 名盤發動的演出：甩出唱片（店主 2026-12-31 定案「改回原本的5」「丟的方向應該是右到左」；v194 起每一張名盤都演這個）
 * 中間拉開一條白底 → 你捏的那個人衝進來、把唱片往左（對手那邊）甩出去 → 唱片繞一圈掃回來，掃過的地方就是歌名 → 停一下 → 唱片往左掃走、收起來。
 * 只畫在一張蓋在對決桌面上的 canvas：不碰引擎、不碰桌上的東西；50 ms 一格（8bit 的一格一格）。
 * 字型：fonts/dela-names.woff2（Dela Gothic One，SIL OFL 1.1，授權在 fonts/dela-OFL.txt；只留名盤名字用到的字；字型本來沒有「櫥」，用同一套字的「標」的木字旁＋「廚」拼的）。缺字／還沒載到＝退回畫面本來的粗體。
 *   ⚠ 名盤改名、加新名字：要重做這個子集（少一個字，那個名字整句就會退回粗體，不會混兩種字）。
 *
 * DipLabCutin.preload()；DipLabCutin.play({ host, top, bottom, name, spec, still, speed, paused, stop, cue }) → Promise（演完或 stop() 回 true 就結束，canvas 自己拿掉）
 *   host＝position:relative 的外框、top／bottom＝可以蓋的範圍（host 自己的座標）；still＝減少動態（只停住歌名）；cue(名字)＝音效時機 throw／sweep／land／out
 */
(function (W) {
  'use strict';
  const D = W.document, INK = '#111', G1 = '#8f8f8f', G2 = '#d4d4d4', FAM = 'DipLabNames', TOTAL = 2500, STILL = 1100;
  const q4 = v => Math.round(v / 4) * 4, rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  let face = null, ready = false;
  function preload() {
    if (face || !W.FontFace || !D.fonts) return face;
    try { const f = new W.FontFace(FAM, 'url(fonts/dela-names.woff2)', { display: 'block' }); face = f.load().then(x => { D.fonts.add(x); ready = true; return true; }, () => { face = null; return false; }); } catch (_) { face = null; }
    return face;
  }
  // 一行放得下：字越多字越小、但拉得越高（七個字照樣有份量）
  function lay(g, name, w, hh) {
    const ch = [...name], ok = ready && ch.every(c => c === ' ' || c === '|' || NAMES.has(c)), base = ok ? FAM : '"Noto Sans TC","PingFang TC",sans-serif';
    if (/^[ -~À-ÿ・]+$/.test(name)) return latin(g, name, w, hh, (ok ? '400 ' : '900 ') + '100px ' + base);
    const em = c => (/[ -~]/.test(c) ? (c === ' ' ? .35 : .68) : 1), n = ch.reduce((s, c) => s + em(c), 0);
    const size = Math.min(136, (w - 17) / Math.max(1, n)), sy = Math.max(1.1, Math.min(1.62, 1.12 + (94 - size) * .0124));
    g.font = (ok ? '400 ' : '900 ') + size + 'px ' + base;   // Dela Gothic One 本來就這麼粗：再寫 900 瀏覽器會自己加粗、筆畫糊在一起
    const m = g.measureText('力'), asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent, k = Math.min(sy, (hh * 2 - 24) / Math.max(1, asc + desc));
    let x = -n * size / 2; const at = ch.map(c => { const e = em(c) * size, o = x + e / 2; x += e; return o; });
    return { ch, at, font: g.font, dy: (asc - desc) / 2, sy: k, half: (asc + desc) * k / 2 };
  }
  // 原文歌名（店主 2026-12-31「經典歌用原文寫看看」→「好 開始」三派都寫）：14 個字母以上拆兩行，照真的墨跡撐滿左右、上下置中；名字裡寫了「|」＝照那裡斷行
  function latin(g, name, w, hh, font) {
    g.font = font;
    const p = name.split(' '), W1 = t => { const m = g.measureText(t); return m.actualBoundingBoxLeft + m.actualBoundingBoxRight; };
    let L = name.split('|'), best = Infinity;
    if (L.length < 2 && name.length > 13) for (let i = 1; i < p.length; i++) { const a = [p.slice(0, i).join(' '), p.slice(i).join(' ')], s = Math.max(...a.map(W1)); if (s < best * 1.08) { best = Math.min(best, s); L = a; } }
    const M = L.map(t => g.measureText(t)), gap = 10 * (L.length - 1), ink = M.reduce((s, m) => s + m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, 0);
    const sx = Math.min(1.36, (w - 20) / Math.max(...L.map(W1))), sy = Math.min(sx * 1.75, (hh * 2 - 24 - gap) / ink);
    let y = -(ink * sy + gap) / 2;
    const rows = L.map((t, i) => { const m = M[i], o = { t, x: (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y: y + m.actualBoundingBoxAscent * sy }; y += (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * sy + 10; return o; });
    return { rows, font, sx, sy, half: (ink * sy + gap) / 2 };
  }
  const NAMES = new Set([...`業力警察話真多天秤座侵蝕對還是錯那又怎樣口心非再見理想紐約支部人間煉獄無意識鋼鐵位移顫慄看你自己農村出事情十字路的藍調櫥窗假魔法儀式思起颱風眼阿迪斯我家地球磁場酥油和母鴨磔機關槍正負號發燒斷頭台幻影赤裸鋸腦ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz()'èéä+-/・0123456789.`]);
  // 皺眉：throw 兩格的臉中線差兩格（MID，相對腳底）。兩眼中間露出來才畫（墨鏡、面具、瀏海蓋住眼睛的就不畫）
  const BROW = [[-8, -35], [-6, -34], [-4, -33], [6, -35], [4, -34], [2, -33]], MID = [-1, 1];
  function canBrow(s, f) {
    try {
      const g = s.getContext('2d', { willReadFrequently: true }), at = y => g.getImageData(s.ax + MID[f] - 1, s.ay + y, 1, 1).data.join(), c = at(-32);
      return at(-33) === c && at(-31) === c;
    } catch (_) { return false; }
  }
  function play(o) {
    const host = o.host, w = host.offsetWidth, h = Math.round(o.bottom - o.top);
    if (!host || !(w > 100) || !(h > 90)) return Promise.resolve();
    const cv = D.createElement('canvas'), R = Math.min(3, Math.max(1, W.devicePixelRatio || 1));
    cv.className = 'a10cut'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', o.label || o.name);
    cv.width = Math.round(w * R); cv.height = Math.round(h * R); cv.style.cssText = `left:0;top:${o.top}px;width:${w}px;height:${h}px`;
    host.appendChild(cv);
    const g = cv.getContext('2d'); g.scale(R, R);
    const CH = W.DipLabChars, S = 5, HH = q4(Math.min(84, h / 2 - 14)), CX = w / 2, CY = q4(h / 2), MX = w - 118, MY = CY + 182;
    let T0 = null, T1 = null; try { T0 = CH.toCanvas(o.spec, 'throw', 0, { dir: 'front' }); T1 = CH.toCanvas(o.spec, 'throw', 1, { dir: 'front' }); } catch (_) {}
    const br = T0 ? [canBrow(T0, 0), canBrow(T1, 1)] : [0, 0];
    let L = null, Lr = null;
    const gray = {};
    function tint(s, col) { const k = (s === T0 ? 0 : 1) + col; if (!gray[k]) { const c = D.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); gray[k] = c; } return gray[k]; }
    function word() {
      g.save(); g.translate(CX, CY); g.fillStyle = INK; g.font = L.font; g.textBaseline = 'alphabetic';
      if (L.rows) { g.textAlign = 'left'; L.rows.forEach(r => { g.save(); g.translate(0, r.y); g.scale(L.sx, L.sy); g.fillText(r.t, r.x, 0); g.restore(); }); g.restore(); return; }
      g.scale(1, L.sy); g.textAlign = 'center';
      L.ch.forEach((c, i) => g.fillText(c, L.at[i], L.dy)); g.restore();
    }
    // 人：左右翻過來（面朝左丟）；ghost＝衝進來那兩格的灰影
    function man(s, x, ghost, brow) {
      if (!s) return;
      g.save(); g.imageSmoothingEnabled = false; g.translate(x, 0); g.scale(-1, 1);
      const X = -s.ax * S, Y = MY - s.ay * S, W2 = s.width * S, H2 = s.height * S;
      if (ghost) { g.drawImage(tint(s, G2), X - 56, Y, W2, H2); g.drawImage(tint(s, G1), X - 28, Y, W2, H2); }
      g.drawImage(s, X, Y, W2, H2);
      if (brow) { g.fillStyle = INK; BROW.forEach(b => g.fillRect((b[0] + MID[s === T0 ? 0 : 1]) * S, MY + b[1] * S, S * 2, S)); }
      g.restore();
    }
    function disc(cx, cy, r, rot, sx, sy) {
      sx = sx || 1; sy = sy || 1; cx = q4(cx); cy = q4(cy);
      for (let y = -r; y < r; y += 4) for (let x = -r; x < r; x += 4) {
        const X = x + 2, Y = y + 2, d = Math.hypot(X, Y); if (d > r) continue;
        let a = (Math.atan2(Y, X) - rot) % Math.PI; if (a < 0) a += Math.PI;
        g.fillStyle = d < r * .09 ? '#fff' : d < r * .36 ? (a < 1.57 ? '#e0a200' : '#f0c75e') : d < r * .42 ? INK : a < .38 && d < r * .94 ? '#7a7a7a' : Math.floor(d / 8) % 2 && d < r * .94 ? '#3a3a3a' : INK;
        g.fillRect(cx + x * sx, cy + y * sy, Math.ceil(4 * sx), Math.ceil(4 * sy));
      }
    }
    // 方塊速度線：字在的時候只留上下兩邊（gap 之內不畫）
    function bars(t, hh, gap, dir) {
      for (let i = 0; i < 46; i++) {
        const y = q4(CY - hh + 4 + rnd(i * 5 + 1) * (hh * 2 - 16)); if (Math.abs(y + 2 - CY) < gap) continue;
        const l = q4(24 + rnd(i * 7) * 150), p = (t * (.9 + rnd(i * 11) * 1.1) + rnd(i * 13) * 900) % (w + 90 + l), c = rnd(i * 17);
        g.fillStyle = c < .42 ? INK : c < .72 ? G1 : G2; g.fillRect(q4(dir < 0 ? w + 30 - p : p - l), y, l, rnd(i * 3) > .6 ? 8 : 4);
      }
    }
    function dim() { g.fillStyle = '#fff'; for (let y = 0, r = 0; y < h; y += 4, r++) for (let x = (r % 2) * 4; x < w; x += 8) g.fillRect(x, y, 4, 4); }
    function band(hh, fn) { g.fillStyle = '#fff'; g.fillRect(0, CY - hh, w, hh * 2); g.save(); g.beginPath(); g.rect(0, CY - hh, w, hh * 2); g.clip(); fn(); g.restore(); g.fillStyle = INK; g.fillRect(0, CY - hh - 8, w, 8); g.fillRect(0, CY + hh, w, 8); }
    const part = (x0, x1, fn) => { x0 = Math.max(0, x0); x1 = Math.min(w, x1); if (x1 <= x0) return; g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, h); g.clip(); fn(); g.restore(); };
    const st = (t, a) => Math.floor((t - a) / 50);
    function draw(t) {
      if (!L || Lr !== ready) { g.save(); g.textAlign = 'left'; L = lay(g, o.name, w, HH); Lr = ready; g.restore(); }
      g.clearRect(0, 0, w, h); dim();
      if (o.still) { band(HH, word); return; }
      const hh = t < 50 ? 4 : t < 100 ? 36 : t < 2350 ? HH : [q4(HH * .66), 24, 6][Math.min(2, st(t, 2350))];
      band(hh, () => {
        if (t < 2300) bars(t, hh, t < 900 ? 0 : L ? Math.max(58, L.half + 4) : 58, t < 500 ? 1 : -1);
        const step = (w + 180) / 6, sw = t < 900 ? -999 : t < 1250 ? -90 + st(t, 900) * step : 9999, bk = t >= 2050 ? w + 90 - st(t, 2050) * (w + 170) / 5 : 9999;
        if (t >= 50 && t < 1250) part(sw, w, () => {   // 人：掃回來的唱片經過就換成字
          const j = st(t, 100), x = MX + (j < 0 ? 260 : j === 0 ? 150 : j === 1 ? 30 : 0) - (t >= 500 && t < 600 ? 12 : 0), a = t < 500;
          man(a ? T0 : T1, x, j < 2, j >= 2 && br[a ? 0 : 1]);
          if (t >= 200 && a) disc(MX + 74, CY - 28, 24, t * .02);
          if (!a && t < 800) { const k = st(t, 500), X = MX - 90 - k * 60; [G2, G1, INK].forEach((c, i) => { g.fillStyle = c; g.fillRect(X + 60 - i * 34, CY - 16 + i * 8, 60, 4); }); disc(X, CY - 4, 28, -t * .05, 1.2, .7); }
        });
        if (t >= 900) { part(0, Math.min(sw, bk), word); if (sw < 9999) disc(sw, CY, 76, t * .03); if (bk < 9999) disc(bk, CY, 76, -t * .03); }
      });
    }
    const cues = o.still ? [] : [[500, 'throw'], [900, 'sweep'], [1200, 'land'], [2050, 'out']];
    return new Promise(res => {
      let t = 0, last = null, shown = -1; const end = () => { cv.remove(); res(); };
      const loop = now => {
        try {
          if (o.stop && o.stop()) return end();
          if (last != null && !(o.paused && o.paused())) t += Math.min(250, now - last) * ((o.speed && o.speed()) || 1);
          last = now;
          if (t >= (o.still ? STILL : TOTAL)) return end();
          while (cues.length && cues[0][0] <= t) { const c = cues.shift()[1]; if (o.cue) o.cue(c); }
          const f = Math.floor(t / 50); if (f !== shown || Lr !== ready) { shown = f; draw(f * 50); }
        } catch (e) { console.error(e); return end(); }   // 演出壞掉也不能卡住對決
        W.requestAnimationFrame(loop);
      };
      W.requestAnimationFrame(loop);
    });
  }
  W.DipLabCutin = { preload, play, has: s => [...String(s)].every(c => c === ' ' || c === '|' || NAMES.has(c)) };
})(window);

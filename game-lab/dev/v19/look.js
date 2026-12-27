/* 捏人物提案頁：12 個提案，點了直接改上面那個小人（店主 2026-12-27「一開始捏人物那邊 我覺得不夠豐富也不夠有趣 規劃一下什麼有趣的提案給我看」）
 * 只是示意：規則、數字、台詞都還沒進遊戲。小人用 chars.js 畫，新的眼睛、圖案、跟班是疊在上面的示意圖。不碰遊戲存檔。 */
(() => {
  'use strict';
  const D = document, CH = window.DipLabChars, FX = window.DipLabFx, COV = window.LOOK_COVERS || [], $ = id => D.getElementById(id);
  const el = (t, c, h) => { const e = D.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const btn = (txt, c) => { const b = el('button', c || 'ch', txt); b.type = 'button'; return b; };
  const pick = a => a[Math.floor(Math.random() * a.length)], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SND = { on: true }, sfx = n => { if (SND.on && FX) try { FX.sfx(n); } catch (_) {} }, wake = () => { if (FX) try { FX.unlockFromGesture(SND.on); } catch (_) {} };
  const C = { k: '#15110d', w: '#fffdf6', y: '#ffd54a', g: '#d4a93a', e: '#d8d8d8', d: '#8d8d8d', r: '#c11628', b: '#1f5fae', c: '#3fb6c9', n: '#2e7d52', p: '#6a3fa0', o: '#e0851c', m: '#e75480', u: '#8a5a34', t: '#c79a5b', q: '#efe3c2', l: '#8fc2e8', s: '#e8b48c', j: '#5d5249' };

  // ================================================================ 你
  const BASE = { skin: 's', hair: 'neat', hairColor: 'k', top: 'tee', topColor: 'b', bottom: 'pants', bottomColor: 'k' };
  const fresh = () => ({ spec: CH.normalize(BASE), eye: 'dot', face: {}, shirt: null, ex: [], pet: null, mood: null, won: {}, pose: 'idle' });
  let me = fresh(), act = null, T = 0, parts = [], guest = null, bubble = null;
  const dress = (o, keep) => { me.spec = CH.normalize(Object.assign(keep ? JSON.parse(JSON.stringify(me.spec)) : { skin: me.spec.skin }, o)); };
  const skinHex = s => (CH.parts.skin.find(x => x.id === s.skin) || {}).hex || C.s;

  // ================================================================ 疊上去的像素：X、Y＝腳底中點；欄列照小人格（一格＝3 美術格）
  const pen = (g, X, Y) => ({ c: (col, row, w, h, k) => { g.fillStyle = C[k] || k; g.fillRect(X + (col - 8) * 3, Y + (row - 15) * 3, w * 3, h * 3); }, p: (col, row, x, y, w, h, k) => { g.fillStyle = C[k] || k; g.fillRect(X + (col - 8) * 3 + x, Y + (row - 15) * 3 + y, w, h); } });
  const bits = (P, col, row, rows, k) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') P.p(col, row, x + (P.sh || 0), y + (P.sh || 0), 1, 1, ch === '#' ? k : ch); }));
  const EYES = [
    ['dot', '豆豆眼'],
    ['big', '大眼睛', ['kkk', 'kwk', 'kkk', 'kkk']],
    ['smile', '笑瞇瞇', ['.k.', 'k.k', '...']],
    ['shut', '閉眼聽', ['...', 'k.k', '.k.']],
    ['half', '半睜', ['jjj', 'kkk', '...']],
    ['mad', '不服氣', null],
    ['wink', '眨一隻', null],
    ['star', '眼睛發亮', ['.kkk.', 'kwwkk', 'kwkkk', 'kkkwk', '.kkk.']],
    ['love', '愛心眼', ['m.m', 'mmm', '.m.']],
    ['tired', '沒睡飽', null]
  ];
  const FACE = [['blush', '腮紅'], ['freck', '雀斑'], ['aid', 'OK 繃'], ['mole', '小痣'], ['paint', '臉上彩繪'], ['brow', '粗眉毛']];
  function drawFace(P, m, sk) {
    const e = m.eye, hid = m.spec.glasses !== 'none';
    if (e !== 'dot' && !hid) {
      [6, 9].forEach((c, i) => {
        P.c(c, 4, 1, 1, sk); const E = EYES.find(x => x[0] === e);
        if (e === 'mad') { P.p(c, 4, 0, 0, 3, 3, 'k'); bits(P, c, 3, i ? ['...k', '.kk.', 'k...'] : ['k...', '.kk.', '...k'], 'k'); }
        else if (e === 'wink') { if (i) P.p(c, 4, -1, 1, 5, 1, 'k'); else P.p(c, 4, 0, 0, 3, 3, 'k'); }
        else if (e === 'tired') { P.p(c, 4, 0, -1, 3, 1, 'j'); P.p(c, 4, 0, 1, 3, 2, 'k'); P.p(c, 5, -1, 1, 5, 1, '#9a6f8e'); }
        else { if (e === 'star') P.sh = -1; bits(P, c, 4, E[2], 'k'); P.sh = 0; }
      });
    }
    const f = m.face;
    if (f.blush) { P.p(5, 5, -1, 0, 4, 2, '#f08f8a'); P.p(10, 5, 0, 0, 4, 2, '#f08f8a'); }
    if (f.freck) [[4, 2], [6, 0], [8, 2]].forEach(([x, y]) => { P.p(4, 5, x, y, 1, 1, 'u'); P.p(9, 5, x - 1, y, 1, 1, 'u'); });
    if (f.aid) { P.p(9, 5, 2, 0, 6, 3, '#f3d9b8'); P.p(9, 5, 4, 0, 2, 3, '#d9a878'); }
    if (f.mole) P.p(9, 5, 4, 1, 1, 1, 'k');
    if (f.paint) { P.p(5, 3, 0, 0, 3, 1, 'c'); P.p(5, 5, -1, 0, 4, 1, 'c'); P.p(5, 5, -1, 2, 4, 1, 'm'); P.p(10, 5, 0, 0, 4, 1, 'c'); P.p(10, 5, 0, 2, 4, 1, 'm'); }
    if (f.brow && e !== 'mad') { P.p(6, 3, -1, 1, 5, 1, 'k'); P.p(9, 3, -1, 1, 5, 1, 'k'); }
  }
  // 音樂人造型與贏來的東西：現在零件拼不出來的部分
  const EX = {
    studs: P => { [[4, 7], [5, 7], [10, 7], [11, 7]].forEach(([c, r]) => { P.p(c, r, 1, 0, 1, 1, 'w'); P.p(c, r, 0, 2, 1, 1, 'e'); P.p(c, r, 2, 2, 1, 1, 'e'); }); P.p(9, 11, 0, 0, 1, 2, 'e'); P.p(9, 11, 1, 2, 2, 1, 'e'); P.p(9, 11, 3, 3, 3, 1, 'e'); P.p(9, 11, 6, 1, 1, 2, 'e'); },
    chain: P => { P.p(5, 7, 0, 0, 2, 3, 'g'); P.p(10, 7, 1, 0, 2, 3, 'g'); P.p(5, 8, 2, 0, 2, 2, 'g'); P.p(9, 8, 2, 0, 2, 2, 'g'); P.p(6, 8, 2, 1, 2, 2, 'g'); P.p(8, 8, 2, 1, 2, 2, 'g'); P.p(7, 9, 0, -1, 6, 6, 'k'); P.p(7, 9, 1, 0, 4, 4, 'y'); P.p(7, 9, 2, 1, 2, 2, 'g'); },
    baggy: (P, m) => { const L = hexOf(m.spec.bottomColor); P.c(3, 12, 10, 1, L); P.c(3, 13, 4, 1, L); P.c(9, 13, 4, 1, L); },
    bell: (P, m) => { const L = hexOf(m.spec.bottomColor); P.c(4, 12, 8, 1, L); P.c(4, 13, 3, 1, L); P.c(9, 13, 3, 1, L); P.p(3, 14, -1, 0, 13, 3, L); P.p(9, 14, -1, 0, 13, 3, L); P.p(3, 14, -1, 2, 13, 1, 'k'); P.p(9, 14, -1, 2, 13, 1, 'k'); },
    vneck: (P, m, sk) => { P.p(6, 7, 1, 0, 10, 2, sk); P.p(7, 7, 0, 2, 6, 2, sk); P.p(7, 7, 2, 4, 2, 2, sk); P.p(7, 7, 2, 1, 2, 1, 'y'); },
    glit: P => { const s = still ? 0 : Math.floor(T / 5); [[4, 8], [6, 9], [9, 8], [11, 10], [5, 11], [8, 11], [10, 9]].forEach(([c, r], i) => { if ((s + i) % 3) P.p(c, r, 1, 1, 1, 1, 'w'); }); },
    bolt: P => bits(P, 6, 8, ['....yyy.', '...yyy..', '..yyyyy.', '....yy..', '...yy...', '..yy....'], 'y'),
    spikes: (P, m, sk, A) => { [A.hand, A.handB].forEach(h => { P.g(h[0] - 2, h[1] - 3, 4, 2, 'k'); P.g(h[0] - 1, h[1] - 4, 1, 1, 'e'); P.g(h[0] + 1, h[1] - 4, 1, 1, 'e'); }); },
    pads: (P, m) => { const L = hexOf(m.spec.topColor); P.p(2, 7, 0, -1, 9, 4, 'k'); P.p(11, 7, 0, -1, 9, 4, 'k'); P.p(2, 7, 1, 0, 8, 3, L); P.p(11, 7, 0, 0, 8, 3, L); },
    visor: P => { P.p(4, 4, -1, -1, 26, 5, 'k'); const s = still ? 3 : Math.floor(T / 2) % 12; for (let i = 0; i < 12; i++) P.p(4, 4, i * 2, 0, 1, 3, Math.abs(i - s) < 3 ? 'w' : 'c'); },
    neon: P => { P.c(4, 9, 8, 0.34, 'c'); P.p(7, 9, 1, 0, 1, 9, 'c'); P.p(8, 9, 1, 0, 1, 9, 'm'); P.p(4, 11, 0, 1, 24, 1, 'm'); },
    horn: (P, m, sk, A) => { const [x, y] = A.hand; P.g(x - 9, y - 1, 12, 2, 'k'); P.g(x - 9, y, 12, 1, 'y'); P.g(x - 5, y - 3, 1, 3, 'g'); P.g(x - 3, y - 3, 1, 3, 'g'); P.g(x + 3, y - 4, 4, 8, 'k'); P.g(x + 3, y - 3, 3, 6, 'y'); P.g(x + 3, y - 1, 1, 2, 'g'); },
    guitar: P => { P.p(3, 9, 0, 0, 13, 11, 'k'); P.p(3, 9, 1, 1, 11, 9, 't'); P.p(7, 9, 0, 1, 8, 9, 'k'); P.p(7, 9, 0, 2, 7, 7, 't'); P.p(5, 10, 2, 0, 5, 5, 'k'); P.p(9, 10, 0, 0, 16, 3, 'k'); P.p(9, 10, 0, 1, 14, 1, 'u'); P.p(14, 10, 0, -1, 4, 5, 'u'); },
    pen: P => { P.p(11, 3, 1, -4, 2, 7, 'k'); P.p(11, 3, 1, -3, 2, 5, 'r'); P.p(11, 3, 1, 2, 1, 1, 'w'); },
    price: P => { P.p(9, 1, 2, -3, 11, 8, 'k'); P.p(9, 1, 3, -2, 9, 6, 'o'); bits(P, 9, 1, ['....w....', '...ww....', '....w....', '...www...'].map(r => '...' + r), 'w'); },
    varsity: P => { bits(P, 9, 8, ['yyyy.', 'y..yy', 'y..yy', 'yyyy.'], 'y'); P.p(4, 11, 0, 1, 24, 1, 'y'); },
label: P => { P.sh = 0; bits(P, 6, 8, ['..pppp..', '.pppppp.', 'pppppppp', 'pppwwppp', 'pppwwppp', 'pppppppp', '.pppppp.', '..pppp..'].map(r => '.....' + r), 'p'); },
helmet: P => { P.p(5, 0, -1, -3, 20, 3, 'k'); P.p(4, 0, 0, -1, 24, 3, 'k'); P.p(4, 0, -2, 1, 28, 11, 'k'); P.p(5, 0, -1, -2, 20, 2, 'w'); P.p(4, 0, 0, 0, 24, 2, 'w'); P.p(4, 0, -1, 2, 26, 8, 'w'); P.p(7, 0, 0, -2, 6, 12, 'c'); P.p(4, 3, -1, 2, 2, 8, 'k'); P.p(11, 3, 2, 2, 2, 8, 'k'); },
    pins: (P, m) => { P.p(9, 8, 0, 0, 4, 4, 'k'); P.p(9, 8, 1, 1, 2, 2, 'y'); P.p(10, 8, 2, 1, 3, 3, 'k'); P.p(10, 8, 3, 2, 1, 1, 'm'); },
towel: P => { P.p(4, 7, 2, -2, 20, 5, 'k'); P.p(4, 7, 2, -1, 20, 3, 'w'); P.p(5, 7, -1, 1, 6, 10, 'k'); P.p(5, 7, 0, 1, 4, 9, 'w'); P.p(5, 7, 0, 7, 4, 1, 'l'); P.p(9, 7, 1, 1, 6, 8, 'k'); P.p(9, 7, 2, 1, 4, 7, 'w'); P.p(9, 7, 2, 5, 4, 1, 'l'); }
  };
  const hexOf = id => (CH.parts.color.find(x => x.id === id) || {}).hex || CH.swatch(id) || C.k;
  const imgs = COV.map(c => { const i = new Image(); i.onload = () => { if (me.shirt) redraw(); }; i.src = c.px; return i; });

  /* 畫一個人（含疊上去的）；回傳錨點 */
  function drawMan(g, m, pose, fr, X, Y, o = {}) {
    const base = CH.compose(m.spec, 'idle', 0, {}).anchors, now = CH.compose(m.spec, pose, fr, {}).anchors, A = {}; CH.render(g, m.spec, pose, fr, X, Y, { scale: 3, shadow: o.shadow !== false }); Object.keys(now).forEach(k => { A[k] = [X + now[k][0], Y + now[k][1]]; });
    const df = Math.round(now.face[1] - base.face[1]), db = Math.round(now.chest[1] - base.chest[1]), sk = skinHex(m.spec);
    const body = pen(g, X, Y + db), head = pen(g, X, Y + df), G = (x, y, w, h, k) => { g.fillStyle = C[k] || k; g.fillRect(Math.round(x), Math.round(y), w, h); }; body.g = head.g = G;
    if (m.shirt && m.shirt.k === 'paint') m.shirt.g.forEach((k, i) => { if (k) body.c(4 + i % 8, 7 + (i >> 3), 1, 1, k); });
    if (m.shirt && m.shirt.k === 'cover' && imgs[m.shirt.i].complete) { g.fillStyle = C.k; g.fillRect(X - 8, Y + db - 24, 16, 15); g.imageSmoothingEnabled = false; g.drawImage(imgs[m.shirt.i], 0, 0, 15, 14, X - 7, Y + db - 23, 14, 13); }
    drawFace(head, m, sk);
    m.ex.concat(Object.keys(m.won).filter(k => m.won[k] === 2)).forEach(k => { if (EX[k]) EX[k](/^(pen|price|visor|helmet)$/.test(k) ? head : body, m, sk, A); });
    return A;
  }

  // ================================================================ 跟班：小圖
  const PETS = {
    dog: ['小柴犬', '客人進門會先叫一聲', ['..k....k........', '.kokkkkok.......', '.kooooook.......', 'kokookook......', 'kowkkwwok.....kk', '.kwwwwwk.....kok', '..kooookkkkkkook', '..kwoooooooooook', '..kwwoooooooook.', '..kwoooooooook..', '...kookkkkook...', '...kwk...kwk....']],
    pigeon: ['鴿子', '你播贏的時候會拍翅膀', ['....kkk.....', '...kdddk....', '..okdkdk....', '...kcppk....', '...kpcckkk..', '...kddddddk.', '...kdeeeedkk', '....kdeeddjk', '.....kkkkkk.', '......o.o...', '.....oo.oo..']],
    turtle: ['烏龜', '走很慢，但每一場都跟到', ['.....kkkkk......', '...kknnnnnkk....', '..knntnntnnnk.kk', '..kntnnntnnnkkqk', '.kknnntnnntnkqqk', '.kkkkkkkkkkkkqqk', '..kqqk..kqqkkkk.', '..kkkk..kkkk....']],
disc: ['長腳的唱片', '你播什麼牠就轉什麼', ['.....kkkkk.....', '...kkkkkkkkk...', '..kkjjjjjjjkk..', '.kkjkkkkkkkjkk.', '.kjkkwwkwwkkjk.', 'kkjkkwkkwkkkjkk', 'kkjkkkoookkkjkk', 'kkjkkoowookkjkk', 'kkjkkkoookkkjkk', '.kjkkkkkkkkkjk.', '.kkjkkkkkkkjkk.', '..kkjjjjjjjkk..', '...kkkkkkkkk...', '.....kkkkk.....', '.....o...o.....', '....oo...oo....']]
  };
  const petPix = (g, id, x, y, up) => PETS[id][2].forEach((r, j, a) => [...r].forEach((ch, i) => { if (ch !== '.') { g.fillStyle = C[ch] || C.k; g.fillRect(x + i, y - a.length + j - up, 1, 1); } }));

  // ================================================================ 舞台
  const cv = $('cv'), g = cv.getContext('2d'); let W = 130, H = 66, SC = 3, bg = null;
  function fit() {
    const vw = Math.min(D.documentElement.clientWidth, 520); SC = innerHeight >= 620 ? 3 : 2; W = Math.ceil(vw / SC); H = 64;
    cv.width = W; cv.height = H; cv.style.width = W * SC + 'px'; cv.style.height = H * SC + 'px'; bg = D.createElement('canvas'); bg.width = W; bg.height = H; const b = bg.getContext('2d'), f = (k, x, y, w, h) => { b.fillStyle = k; b.fillRect(x, y, w, h); };
    f('#cdbb95', 0, 0, W, 16); const cl = ['#c11628', '#1f5fae', '#efe3c2', '#2e7d52', '#d4a93a', '#6a3fa0', '#3fb6c9', '#15110d', '#e0851c'];
    for (let x = 3, i = 0; x < W; x += 13, i++) { f('#1d1712', x, 3, 12, 12); f(cl[i * 4 % 9], x + 1, 4, 10, 10); f(cl[(i * 4 + 3) % 9], x + 4, 7, 4, 4); } f('#5d3a21', 0, 15, W, 3); f('#3b2418', 0, 18, W, 1);
    for (let y = 19, r = 0; y < 50; y += 8, r++) for (let x = -(r % 2) * 14; x < W; x += 28) { f(['#8a5530', '#7f4d2a', '#935c36'][(x + r * 3 + 90) % 3], x, y, 28, 8); f('#6b3f22', x, y + 7, 28, 1); f('#6b3f22', x + 27, y, 1, 8); }
    f('#4a2c18', 0, 49, W, 2); f('#b98a55', 0, 51, W, H - 51); for (let x = 0; x < W; x += 22) f('#a0733f', x, 51, 1, H - 51); redraw();
  }
  const POSE = { idle: [2, 9], cheer: [2, 3], walk: [2, 3], throw: [2, 4], hold: [1, 9], talk: [2, 3], dig: [2, 4], hurt: [2, 2], point: [1, 9], sit: [1, 9] };
  function redraw() {
    if (!bg) return; g.imageSmoothingEnabled = false; g.drawImage(bg, 0, 0); let p = 'idle', x = guest ? Math.round(W * .3) : Math.round(W / 2);
    if (act) { p = act.p; if (T >= act.end) { act = null; p = 'idle'; } }
    if (me.mood === 'low' && p === 'idle') p = 'dig0'; const y = 60;
    if (me.mood === 'wet') { g.fillStyle = '#7f93a6'; g.fillRect(x - 15, y - 1, 30, 3); }
    if (me.pet) petPix(g, me.pet, x - 40, y + 1, still ? 0 : Math.floor(T / 5) % 2);
    const [n, sp] = POSE[p] || [1, 1], fr = still ? 0 : Math.floor(T / sp) % n;
    const A = drawMan(g, moodMan(), p === 'dig0' ? 'idle' : p, p === 'dig0' ? 1 : fr, x, y); moodFx(x, y, A);
    if (guest) { const gx = Math.round(guest.x), gm = CH.npc(guest.id); if (guest.top) drawMan(g, { spec: CH.normalize(Object.assign(gm, guest.top, { neck: 'none' })), eye: 'dot', face: {}, shirt: me.shirt, ex: me.ex.filter(k => /^(studs|chain|vneck|glit|bolt|pads|neon)$/.test(k)), won: { varsity: me.won.varsity, label: me.won.label } }, guest.walk ? 'walk' : 'talk', Math.floor(T / 3) % 2, gx, y); else CH.render(g, gm, guest.walk ? 'walk' : 'talk', Math.floor(T / 3) % 2, gx, y, { scale: 3, flip: true }); }
    parts.forEach(q => { g.fillStyle = q.k; g.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s); });
  }
  const boom = (n, ks) => { if (still) return; const x = guest ? W * .3 : W / 2; for (let i = 0; i < n; i++) parts.push({ x: x - 14 + Math.random() * 28, y: 14 + Math.random() * 26, vx: (Math.random() - .5) * 3, vy: -1.4 - Math.random() * 1.6, s: 1 + (i % 2), k: pick(ks || ['#ffd54a', '#fffdf6', '#e75480', '#3fb6c9']), t: 10 + Math.random() * 6 }); };
  const doo = (p, n) => { act = { p, end: T + (n || 9) }; };
  setInterval(() => { if (D.hidden) return; T++; parts = parts.filter(q => (q.t--, q.x += q.vx, q.y += q.vy, q.vy += .35, q.t > 0)); if (guest && guest.walk) { guest.x += guest.dir * 4; if (guest.dir < 0 && guest.x <= W * .72) { guest.walk = false; guest.here && guest.here(); } if (guest.dir > 0 && guest.x > W + 20) guest = null; } if (!still || guest || act || T < 3) redraw(); if (T % 3 === 0) cardDraw(); }, 90);
  // 心情：同一個你，跟著這一趟變
  const wetMan = m => Object.assign({}, m, { ex: m.ex.concat('towel') });
  function moodMan() { const m = me.mood; if (!m) return me; if (m === 'wet') return wetMan(me); const E = { hot: 'star', low: 'tired', boss: 'smile' }[m], o = Object.assign({}, me, { eye: E }); if (o.spec.glasses !== 'none') o.spec = Object.assign({}, o.spec, { glasses: 'none' }); if (m === 'boss') o.ex = o.ex.concat('pins'); return o; }
  function moodFx(x, y) {
    const t = still ? 2 : T, f = (k, a, b, w, h) => { g.fillStyle = k; g.fillRect(x + a, y + b, w, h); };
    if (me.mood === 'wet') [[-13, 0], [-4, 5], [6, 9], [12, 3]].forEach(([a, d]) => { const q = (t + d) % 12; f('#8fc2e8', a, -38 + q * 3, 1, 3); });
    if (me.mood === 'low') { const q = (t >> 1) % 8; f('#8fc2e8', 13, -36 + q, 2, 3); f('#fffdf6', 13, -36 + q, 1, 1); f('#5d5249', -17, -44, 1, 4); f('#5d5249', -14, -46, 1, 6); f('#5d5249', -11, -45, 1, 4); }
    if (me.mood === 'hot') [[-19, 0], [18, 6], [-14, 10], [15, 13]].forEach(([a, d]) => { const q = (t + d) % 16; if (q < 12) { const b = -30 - q; f('#1d1712', a, b, 3, 2); f('#1d1712', a + 2, b - 5, 1, 6); f('#1d1712', a + 3, b - 5, 2, 1); } });
    if (me.mood === 'boss' && t % 6 === 0 && !still) boom(3);
  }
  // 客人的泡泡（HTML，字才清楚）
  const shutUp = () => { if (bubble) { bubble.remove(); bubble = null; } };
  function sayG(t) { shutUp(); bubble = el('div', 'bb', t); $('stage').append(bubble); }

  // ================================================================ 訊息
  const msg = (t, p, s) => { $('msg').textContent = t; if (p !== false) { doo(p || 'cheer'); boom(8); } sfx(s || 'select'); thumbs(); };
  const syncs = []; const thumbs = () => { syncs.forEach(f => f()); cardDraw(); };
  /* 縮圖：同一個人換一樣 */
  function mini(m, crop, z = 1) { const c = D.createElement('canvas'), K = { head: [30, 26, 46], all: [44, 50, 48], torso: [34, 26, 27], low: [34, 22, 18], r0: [34, 28, 47], r1: [34, 28, 30], r2: [34, 28, 23] }[crop]; c.width = K[0]; c.height = K[1]; c.style.width = K[0] * z + 'px'; c.style.height = K[1] * z + 'px'; const q = c.getContext('2d'); q.imageSmoothingEnabled = false; drawMan(q, m, 'idle', 0, K[0] / 2, K[2], { shadow: false }); return c; }
  const cloneMe = o => Object.assign({}, me, o);
  function grid(host, cls, L, make, on, tap) { const w = el('div', cls); L.forEach((x, i) => { const b = btn('', 'th'); b.append(el('span', '', x[1])); b.addEventListener('click', () => { wake(); tap(x, i); }); w.append(b); syncs.push(() => { const o = b.querySelector('canvas'); if (o) o.remove(); b.prepend(make(x, i)); b.classList.toggle('on', !!on(x, i)); b.setAttribute('aria-pressed', !!on(x, i)); }); }); host.append(w); return w; }

  // ================================================================ 12 個提案
  const GROUPS = ['捏的時候就好玩', '長得真的不一樣', '捏完之後用得到'];
  const ID = [];
  ID.push({ g: 0, n: 1, rk: 1, t: '老闆問你三句，捏出一個你', d: '進門先聊天，不是先看一排格子。每回答一句，身上就多一樣東西。答完不滿意，照樣可以慢慢改。', w: '回答也可以順便決定開局小禮物（第 10 個）', run(h) {
    const Q = [
      ['「雨這麼大，你怎麼來的？」', [['走路，全濕了', { top: 'hoodie', topColor: 'd', bottom: 'shorts', bottomColor: 'khaki' }, ['towel'], '老闆丟了一條毛巾給你'], ['騎車', { top: 'jacket', topColor: 'moss', bottom: 'jeans', bottomColor: 'denim' }, ['helmet'], '安全帽還沒拿下來'], ['剛下班', { top: 'suit', topColor: 'char', bottom: 'pants', bottomColor: 'char', bag: 'crossbag' }, [], '領帶鬆了一半'], ['就住樓上', { top: 'tank', topColor: 'w', bottom: 'shorts', bottomColor: 'sky' }, [], '穿著短褲就下來了']]],
      ['「第一張唱片，哪來的？」', [['家裡留下來的', { hairColor: 'ash', neck: 'longscarf' }, [], '圍巾也是家裡的'], ['朋友硬塞給我的', { hairColor: 'o', neck: 'necklace' }, [], '項鍊跟朋友一人一條'], ['存錢買的', { hairColor: 'choco', bag: 'recordbag' }, [], '袋子一直捨不得換'], ['還沒有，今天來找', { hairColor: 'k', bag: 'tote' }, [], '帶了一個空袋子']]],
      ['「放歌的時候，你都在幹嘛？」', [['跟著跳', { hair: 'curly' }, 'star', '眼睛都亮了'], ['閉著眼睛聽', { hair: 'curtain' }, 'shut', '先別叫他'], ['看封面內頁', { hair: 'sidepart', glasses: 'round' }, 'dot', '連小字都看'], ['跟旁邊的人聊', { hair: 'ponytail' }, 'smile', '跟誰都聊得起來']]]
    ];
    let i = 0; const box = el('div', 'q'); h.append(box);
    const show = () => { box.innerHTML = ''; const d = el('div', 'dots'); Q.forEach((_, k) => d.append(el('i', k < i ? 'on' : ''))); box.append(d);
      if (i >= 3) { box.append(el('b', '', '「好，記得你了。」')); const b = btn('再答一次'); b.addEventListener('click', () => { wake(); i = 0; me = fresh(); msg('重新推門進來。', false); show(); }); box.append(b); return; }
      box.append(el('b', '', Q[i][0])); const c = el('div', 'col'); Q[i][1].forEach(a => { const b = btn(a[0]); b.addEventListener('click', () => { wake(); if (!i) me = Object.assign(fresh(), { pet: me.pet, won: off(me.won) }); dress(a[1], true); if (Array.isArray(a[2])) { if (a[2].length) me.ex = a[2]; } else { me.eye = a[2]; me.ex = me.ex.filter(x => x !== 'helmet'); } i++; msg(a[3], i === 3 ? 'cheer' : 'talk', i === 3 ? 'win' : 'select'); show(); }); c.append(b); }); box.append(c); };
    show();
  } });
  ID.push({ g: 0, n: 2, t: '拉桿抽一身', d: '現在的「隨機」一按就整個換掉。改成三格拉桿，喜歡哪一格就鎖住，其他再抽。', w: '取代現在那顆「隨機」', run(h) {
    const R = [['頭', 'head', ['hair', 'hairColor', 'hat', 'hatColor', 'hat2Color', 'glasses', 'glassesColor', 'facial', 'facialColor']], ['上衣', 'torso', ['top', 'topColor', 'top2Color', 'neck', 'neckColor', 'bag', 'bagColor', 'bag2Color']], ['下身', 'low', ['bottom', 'bottomColor', 'shoesColor']]], lock = [0, 0, 0], cs = []; let busy = false;
    const w = el('div', 'slot'); R.forEach((r, i) => { const d = el('div'), slot = el('span'), b = btn('鎖住' + r[0]); d.append(slot, b); w.append(d); cs.push(slot); b.addEventListener('click', () => { wake(); if (busy) return; lock[i] ^= 1; b.classList.toggle('on', !!lock[i]); b.textContent = (lock[i] ? '鎖好了：' : '鎖住') + r[0]; b.setAttribute('aria-pressed', !!lock[i]); sfx('tick'); }); });
    const draw = i => { cs[i].innerHTML = ''; const c = mini(cloneMe({ ex: [], won: {} }), 'r' + i); c.style.width = '100%'; c.style.height = 'auto'; cs[i].append(c); }; syncs.push(() => { if (!busy) R.forEach((_, i) => draw(i)); });
    const go = btn('拉！', 'btn pull'); go.addEventListener('click', () => { wake(); if (busy) return; if (lock.every(x => x)) { msg('三格都鎖住了，先放開一格。', false, 'tick'); return; } busy = true; me.ex = []; me.shirt = null; me.mood = null; me.won = off(me.won); me.fit = me.from = null; shutUp(); guest = null; if (!lock[0]) me.eye = 'dot'; let k = 0; sfx('scratch');
      const step = () => { k++; const r = CH.random((Math.random() * 1e9) | 0); R.forEach((x, i) => { if (!lock[i] && k <= 6 + i * 5) { const o = {}; x[2].forEach(f => { o[f] = r[f]; }); dress(o, true); draw(i); if (k === 6 + i * 5) sfx('tick'); } }); if (k < 17) setTimeout(step, still ? 0 : 70); else { busy = false; if (!lock[0]) me.eye = pick(EYES)[0]; if (me.spec.glasses !== 'none') me.eye = 'dot'; msg('抽到了。喜歡哪一格就鎖住，再拉一次。', 'cheer', 'win'); } }; step(); });
    h.append(w, go);
  } });
  const MC = { pose: 0, col: 0 }, MP = [['站好', 'idle'], ['歡呼', 'cheer'], ['抱著', 'hold'], ['丟出去', 'throw']], MK = [['墨綠', '#24583b'], ['藏青', '#25335c'], ['酒紅', '#7a1d31'], ['炭灰', '#3a3a43']]; let mcv = null, mcd = null;
  function cardDraw() { if (!mcv) return; const q = mcv.getContext('2d'); q.imageSmoothingEnabled = false; q.clearRect(0, 0, 48, 60); q.fillStyle = '#efe3c2'; q.fillRect(0, 0, 48, 60); q.fillStyle = MK[MC.col][1] + '55'; for (let y = 0; y < 60; y += 6) for (let x = (y / 6 % 2) * 6; x < 48; x += 12) q.fillRect(x, y, 6, 6); const A = drawMan(q, me, MP[MC.pose][1], 0, 24, 55); if (MP[MC.pose][1] === 'hold') { q.fillStyle = C.k; q.fillRect(16, 33, 16, 16); q.fillStyle = C.y; q.fillRect(17, 34, 14, 14); q.fillStyle = C.p; q.fillRect(21, 38, 6, 6); } }
  ID.push({ g: 0, n: 3, t: '捏完拍一張會員卡', d: '挑個動作、挑個底色，老闆蓋章。開打前跟對手的資料並排，一趟結束時也放在結算頁，可以存成圖傳給朋友。', w: '卡片上的紀錄每一趟會自己更新', run(h) {
    mcd = el('div', 'mc'); mcv = D.createElement('canvas'); mcv.width = 48; mcv.height = 60; mcd.append(mcv, el('div', 't', '<b>dip vinyl</b><strong>你</strong>會員 0001<br>最遠到第 12 位<br>最常播：經典'), el('span', 'st0', '老闆認證')); h.append(mcd);
    const a = el('div', 'row'), b = el('div', 'row'); MP.forEach((p, i) => { const x = btn(p[0]); x.addEventListener('click', () => { wake(); MC.pose = i; msg('拍好了。', p[1]); }); syncs.push(() => { x.classList.toggle('on', MC.pose === i); x.setAttribute('aria-pressed', MC.pose === i); }); a.append(x); }); MK.forEach((p, i) => { const x = btn(p[0]); x.addEventListener('click', () => { wake(); MC.col = i; msg('底色換成' + p[0] + '。', false); }); syncs.push(() => { x.classList.toggle('on', MC.col === i); x.setAttribute('aria-pressed', MC.col === i); }); b.append(x); }); syncs.push(() => { mcd.style.background = MK[MC.col][1]; }); h.append(a, b);
  } });
  ID.push({ g: 1, n: 4, rk: 1, t: '眼睛和表情', d: '現在每個人都是同一雙豆豆眼，臉那一頁只有膚色和鬍子。加 9 種眼睛、6 種臉上的小東西，可以一起用。', w: '對決時也會跟著變：被剋中會皺眉，贏了會笑', run(h) {
    h.append(el('p', 'lab', '眼睛')); const bare = o => { const s = Object.assign({}, me.spec, { glasses: 'none' }); return cloneMe(Object.assign({ spec: s, ex: me.ex.filter(x => x !== 'visor' && x !== 'helmet') }, o)); };
    grid(h, 'row g5', EYES, x => mini(bare({ eye: x[0] }), 'head', 1.6), x => me.eye === x[0], x => { me.eye = x[0]; me.mood = null; me.spec.glasses = 'none'; me.ex = me.ex.filter(k => k !== 'visor' && k !== 'helmet'); msg('換成' + x[1] + '。', x[0] === 'mad' ? 'point' : 'cheer'); });
    h.append(el('p', 'lab', '臉上（可以好幾個一起）')); grid(h, 'row g4', FACE, x => mini(bare({ face: { [x[0]]: 1 } }), 'head', 1.6), x => me.face[x[0]], x => { me.face = Object.assign({}, me.face); if (me.face[x[0]]) delete me.face[x[0]]; else me.face[x[0]] = 1; msg((me.face[x[0]] ? '加上' : '拿掉') + (x[0] === 'aid' ? ' ' : '') + x[1] + '。'); });
  } });
  const FIT = [
    ['punk', '龐克', { hair: 'mohawk', hairColor: 'm', top: 'jacket', topColor: 'k', top2Color: 'w', bottom: 'jeans', bottomColor: 'char', shoesColor: 'k' }, 'mad', ['studs'], '鉚釘皮衣、褲鍊'],
    ['jazz', '爵士樂手', { hair: 'buzz', hairColor: 'k', hat: 'fedora', hatColor: 'char', top: 'suit', topColor: 'navy', bottom: 'pants', bottomColor: 'navy' }, 'shut', ['horn'], '拿著小號'],
    ['hip', '嘻哈', { hair: 'buzz', hat: 'capback', hatColor: 'n', top: 'hoodie', topColor: 'forest', bottom: 'pants', bottomColor: 'khaki', shoesColor: 'w' }, 'half', ['baggy', 'chain'], '大金鍊、垮褲'],
    ['disco', '迪斯可', { hair: 'afro', hairColor: 'choco', glasses: 'sunglasses', glassesColor: 'm', top: 'sweater', topColor: 'lavender', top2Color: 'p', bottom: 'pants', bottomColor: 'w', shoesColor: 'w' }, 'dot', ['vneck', 'bell', 'glit'], '喇叭褲、會閃的上衣'],
    ['metal', '金屬', { hair: 'long', hairColor: 'choco', top: 'tee', topColor: 'k', bottom: 'slim', bottomColor: 'char' }, 'mad', ['bolt', 'spikes'], '閃電 T 恤、尖刺護腕'],
    ['city', '城市流行', { hair: 'wavy', hairColor: 'u', glasses: 'sunglasses', glassesColor: 'c', top: 'jacket', topColor: 'pink', top2Color: 'w', bottom: 'skirt', bottomColor: 'sky', shoesColor: 'w' }, 'dot', ['pads'], '有墊肩的外套'],
    ['folk', '民謠', { hair: 'curtain', hairColor: 'auburn', facial: 'beard', top: 'flannel', topColor: 'moss', bottom: 'jeans', bottomColor: 'denim', shoesColor: 'u' }, 'smile', ['guitar'], '背著木吉他'],
    ['elec', '電子', { hair: 'sidepart', hairColor: 'c', top: 'tee', topColor: 'k', bottom: 'slim', bottomColor: 'k', shoesColor: 'w' }, 'dot', ['visor', 'neon'], '會跑燈的面罩']
  ];
  ID.push({ g: 1, n: 5, rk: 1, t: '八種音樂人造型', d: '點一下，整個人換成那一種。裡面的皮衣、喇叭褲、小號、木吉他都是新畫的，換完可以拆開單件混搭。', w: '新畫約 20 件，拆開放進原本的分頁', run(h) {
    grid(h, 'row g4', FIT, x => mini({ spec: CH.normalize(Object.assign({ skin: me.spec.skin }, x[2])), eye: x[3], face: {}, shirt: null, ex: x[4], won: {} }, 'all', 1.5), x => me.fit === x[0], x => { me.spec = CH.normalize(Object.assign({ skin: me.spec.skin }, x[2])); me.eye = x[3]; me.ex = x[4].slice(); me.shirt = null; me.mood = null; me.won = off(me.won); me.fit = x[0]; msg(x[1] + '：' + x[5], x[0] === 'jazz' || x[0] === 'folk' ? 'talk' : 'cheer'); });
  } });
  const off = w => { const o = {}; Object.keys(w).forEach(k => { o[k] = 1; }); return o; };
  const tee = () => { if (me.spec.top !== 'tee' && me.spec.top !== 'tank') me.spec.top = 'tee'; me.spec.neck = 'none'; me.spec.bag = 'none'; if (me.spec.bottom === 'overalls') me.spec.bottom = 'jeans'; me.ex = me.ex.filter(x => /^(visor|helmet|bell|baggy|spikes|pen|price)$/.test(x)); me.won = Object.assign({}, me.won); ['varsity', 'label'].forEach(k => { if (me.won[k]) me.won[k] = 1; }); me.spec = CH.normalize(me.spec); };
  ID.push({ g: 1, n: 6, rk: 1, t: '自己畫 T 恤', d: '衣服正面剛好 8×5 格，用手指畫什麼都行。畫完整趟都穿著它，會員卡上也看得到。', w: '每個人的衣服都只有自己有', run(h) {
    const PC = ['w', 'k', 'y', 'o', 'm', 'c', 'n', 'p'], TP = [['笑臉', '..k..k....k..k..........k....k...kkkk...'.replace(/k/g, 'y')], ['唱片', '..kkkk...kkwwkk.kkwoowkk.kkwwkk...kkkk..'], ['閃電', '....yy.....yy.....yyyy.....yy.....yy....'], ['愛心', '.mm..mm.mmmmmmmmmmmmmmmm.mmmmmm...mmmm..']]; let col = 'y', dn = false; const cells = [], w = el('div', 'pt'), gr = el('div', 'gr'), pl = el('div', 'pl');
    const G = () => { if (!me.shirt || me.shirt.k !== 'paint') { tee(); me.shirt = { k: 'paint', g: Array(40).fill('') }; } return me.shirt.g; }, put = e => { const r = gr.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 5); if (x < 0 || y < 0 || x > 7 || y > 4) return; const q = G(), i = y * 8 + x; if (q[i] === col) return; q[i] = col; sfx('tick'); paint(); redraw(); };
    for (let i = 0; i < 40; i++) { const c = el('i'); cells.push(c); gr.append(c); }
    const paint = () => { const q = me.shirt && me.shirt.k === 'paint' ? me.shirt.g : [], b = hexOf(me.spec.topColor); cells.forEach((c, i) => { c.style.background = q[i] ? C[q[i]] : b; }); }; syncs.push(paint);
    gr.addEventListener('pointerdown', e => { wake(); dn = true; me.mood = null; try { gr.setPointerCapture(e.pointerId); } catch (_) {} put(e); }); gr.addEventListener('pointermove', e => { if (dn) put(e); }); ['pointerup', 'pointercancel'].forEach(t => gr.addEventListener(t, () => { if (dn) { dn = false; msg('你畫的，只有你有。'); } }));
    PC.concat('').forEach(k => { const b = btn(k ? '' : '擦', ''); b.setAttribute('aria-label', k ? '顏色' : '擦掉'); b.style.background = k ? C[k] : '#fff'; b.style.fontSize = '13px'; b.style.fontWeight = 700; b.addEventListener('click', () => { col = k; sfx('tick'); [...pl.children].forEach(x => x.classList.toggle('on', x === b)); }); if (k === col) b.className = 'on'; pl.append(b); });
    w.append(gr, pl); h.append(w); const r = el('div', 'row'); TP.forEach(([n, s]) => { const b = btn(n); b.addEventListener('click', () => { wake(); tee(); me.mood = null; me.shirt = { k: 'paint', g: [...s].map(c => c === '.' ? '' : c) }; msg('先借你一個' + n + '，再自己改。'); }); r.append(b); }); const z = btn('清空'); z.addEventListener('click', () => { wake(); me.shirt = null; msg('擦乾淨了。', false); }); r.append(z); r.style.marginTop = '10px'; h.append(r);
  } });
  ID.push({ g: 1, n: 7, t: '把唱片封面穿在身上', d: '背包裡有哪張唱片，就能印哪張封面。對手帶著同一張時，他會停下來跟你說話。', w: '用遊戲裡現有的封面自動縮成像素', run(h) {
    const w = el('div', 'g3'); COV.forEach((c, i) => { const b = btn('', 'cvb'), im = new Image(); im.alt = ''; im.src = c.img; b.append(im, el('span', '', c.t)); b.addEventListener('click', () => { wake(); tee(); me.mood = null; me.spec.topColor = 'w'; me.shirt = { k: 'cover', i }; msg(`穿上《${c.t}》。`); }); syncs.push(() => { const o = me.shirt && me.shirt.k === 'cover' && me.shirt.i === i; b.classList.toggle('on', !!o); b.setAttribute('aria-pressed', !!o); }); w.append(b); }); h.append(w);
  } });
  ID.push({ g: 1, n: 8, t: '帶一隻跟班', d: '挑一隻跟著你走進店裡，對決時坐在旁邊看。純粹陪你，不影響輸贏。', w: '先做 4 隻，之後可以靠打贏多收幾隻', run(h) {
    grid(h, 'row g4', Object.keys(PETS).map(k => [k, PETS[k][0]]), x => { const c = D.createElement('canvas'); c.width = 18; c.height = 17; c.style.width = '54px'; c.style.height = '51px'; petPix(c.getContext('2d'), x[0], 9 - (PETS[x[0]][2][0].length >> 1), 17, 0); return c; }, x => me.pet === x[0], x => { me.pet = me.pet === x[0] ? null : x[0]; msg(me.pet ? PETS[x[0]][0] + '：' + PETS[x[0]][1] + '。' : PETS[x[0]][0] + '先回家了。', me.pet ? 'cheer' : false); });
  } });
  const nm = id => ({ critic: '資深樂評', needle: '音響發燒友', boss: '傳說藏家', already: '社團學長', copycat: '文青同好' })[id];
  const LIKE = { critic: [s => s.hat === 'beret' || s.top === 'suit' || s.neck === 'bowtie', '「穿得像樣，我喜歡。」', '貝雷帽、西裝或領結'], needle: [s => /phones/.test(s.hat), '「耳機戴著進來？行家。」', '任何一種耳機'], boss: [s => s.hat === 'tophat', '「帽子不錯。哪裡買的？」', '高禮帽'], already: [s => /cap/.test(s.hat) || s.top === 'hoodie', '「學弟妹？來來來。」', '棒球帽或帽 T'], copycat: [() => true, '「你也穿這件？」', ''] };
  ID.push({ g: 2, n: 9, t: '客人認得你穿什麼', d: '走過來先看你一眼，再說話。穿到他喜歡的，打贏多給 $200。換衣服就有了理由。', w: '每位客人兩三句，不會每次都講', run(h) {
    const r = el('div', 'row'), tip = el('p', 'gift'); tip.hidden = true; ['critic', 'needle', 'boss', 'already', 'copycat'].forEach(id => { const b = btn(nm(id)); b.addEventListener('click', () => { wake(); shutUp(); me.mood = null; sfx('bell'); const s = me.spec; guest = { id, x: W + 16, dir: -1, walk: true, top: id === 'copycat' ? { top: s.top, topColor: s.topColor, top2Color: s.top2Color } : null, here() {
      const L = LIKE[id], ok = L[0](s); let t; if (id === 'copycat') t = L[1]; else if (ok) t = L[1]; else if (me.shirt && me.shirt.k === 'cover') t = `「《${COV[me.shirt.i].t}》？我今天也帶了。」`; else if (me.shirt) t = '「衣服自己畫的？」'; else if (me.ex.includes('guitar') || me.ex.includes('horn')) t = '「等一下吹一段？」'.replace('吹', me.ex.includes('horn') ? '吹' : '彈'); else if (s.hair === 'mohawk') t = '「頭髮梳多久？」'; else if (me.eye === 'tired') t = '「昨晚沒睡？」'; else if (me.eye === 'shut') t = '「醒醒，換你了。」'; else if (s.hair === 'afro') t = '「後面的人看得到嗎？」'; else if (me.pet) t = '「你的' + PETS[me.pet][0] + '在看我。」'; else t = '「普普通通。放唱片吧。」';
      sayG(t); doo('talk', 12); if (id !== 'copycat') { tip.hidden = false; tip.innerHTML = ok ? `${nm(id)}喜歡你這一身：打贏<b>多給 $200</b>。` : `${nm(id)}沒什麼感覺。他喜歡${L[2]}。`; } else { tip.hidden = false; tip.textContent = '文青同好每次都跟你穿一樣的上衣。'; } if (ok && id !== 'copycat') { boom(8); sfx('win'); } } }; $('msg').textContent = nm(id) + '走過來了。'; thumbs(); }); r.append(b); });
    const o = btn('先戴上耳機'); o.addEventListener('click', () => { wake(); me.spec = CH.normalize(Object.assign({}, me.spec, { hat: 'bigphones', hatColor: 'k' })); me.ex = me.ex.filter(x => x !== 'helmet'); msg('戴上耳機。再叫音響發燒友過來看看。'); }); const p = btn('先戴高禮帽'); p.addEventListener('click', () => { wake(); me.spec = CH.normalize(Object.assign({}, me.spec, { hat: 'tophat', hatColor: 'k' })); me.ex = me.ex.filter(x => x !== 'helmet'); msg('戴上高禮帽。再叫傳說藏家過來看看。'); }); const r2 = el('div', 'row'); r2.append(o, p); h.append(el('p', 'lab', '先換一樣'), r2, el('p', 'lab', '再叫誰過來'), r, tip); h.children[2].style.marginTop = '12px';
  } });
  const FROM = [
    ['學生', '開局多一包盲選唱片', { hair: 'curtain', top: 'hoodie', topColor: 'n', bottom: 'jeans', bottomColor: 'denim', bag: 'backpack', shoesColor: 'w' }, 'big'],
    ['上班族', '開局多 $800', { hair: 'neat', top: 'suit', topColor: 'char', bottom: 'pants', bottomColor: 'char', bag: 'crossbag' }, 'half'],
    ['夜班店員', '開局多 2 點聲望', { hair: 'ponytail', hairColor: 'choco', top: 'apron', topColor: 'w', top2Color: 'n', bottom: 'pants', bottomColor: 'k' }, 'tired'],
    ['樂團鼓手', '第一次洗片不用錢', { hair: 'mullet', hairColor: 'u', hat: 'bandana', hatColor: 'p', top: 'tank', topColor: 'k', bottom: 'shorts', bottomColor: 'denim', shoesColor: 'w' }, 'star'],
    ['收舊貨的', '背包裡有一張帶標籤', { hair: 'buzz', hairColor: 'd', hat: 'bucket', hatColor: 'khaki', facial: 'mustache', facialColor: 'd', top: 'jacket', topColor: 'moss', bottom: 'pants', bottomColor: 'u', bag: 'tote' }, 'smile']
  ];
  ID.push({ g: 2, n: 10, t: '你是做什麼的', d: '挑一個身分，帶一份小禮物開局。每一趟都能換，衣服不想換也可以只換身分。', w: '五種都是加分，沒有壞處；數字要再試算', run(h) {
    const gf = el('p', 'gift'); grid(h, 'row g5', FROM, x => mini({ spec: CH.normalize(Object.assign({ skin: me.spec.skin }, x[2])), eye: x[3], face: {}, shirt: null, ex: [], won: {} }, 'all', 1.25), x => me.from === x[0], x => { me.spec = CH.normalize(Object.assign({ skin: me.spec.skin }, x[2])); me.eye = x[3]; me.ex = []; me.shirt = null; me.mood = null; me.won = off(me.won); me.from = x[0]; me.fit = null; msg('你是' + x[0] + '。', 'cheer', 'win'); }); [...h.querySelectorAll('.th span')].forEach((s, i) => { s.textContent = FROM[i][0]; }); syncs.push(() => { const f = FROM.find(x => x[0] === me.from); gf.innerHTML = f ? `${f[0]}：<b>${f[1]}</b>` : '點一個看看他帶什麼進店。'; }); h.append(gf);
  } });
  const WON = [
    ['pen', 'critic', '樂評的紅筆', '夾在耳朵上', {}],
    ['gold', 'needle', '發燒友的金耳機', '沒插線也戴著', { hat: 'bigphones', hatColor: 'g', hat2Color: 'y' }],
    ['price', 'skip', '二手店的標價', '貼在頭上，$1', { hat: 'none' }],
    ['varsity', 'already', '社團外套', '左邊繡著 D', { top: 'jacket', topColor: 'forest', top2Color: 'w' }],
    ['label', 'label', '地下廠牌 T 恤', '沒幾個人有', { top: 'tee', topColor: 'k', neck: 'none' }],
    ['ghat', 'boss', '傳說藏家的金禮帽', '打贏他才拿得到', { hat: 'tophat', hatColor: 'g', hat2Color: 'k' }]
  ];
  ID.push({ g: 2, n: 11, rk: 1, t: '打贏誰，就拿到他的東西', d: '每位客人身上有一件只有他有的東西，第一次打贏就掉下來，之後一直留在你的衣櫃裡。沒拿到的只看得到黑影。', w: '現在有的衣服全部照舊，不會鎖起來', run(h) {
    const isOn = k => me.won[k] === 2, wear = x => { const s = Object.assign({}, me.spec, x[4]); me.spec = CH.normalize(s); me.won = Object.assign({}, me.won); if (/varsity|label/.test(x[0])) { me.shirt = null; ['varsity', 'label'].forEach(k => { if (me.won[k]) me.won[k] = 1; }); me.ex = me.ex.filter(e => /^(visor|bell|baggy|spikes)$/.test(e)); } if (/gold|price|ghat/.test(x[0])) { ['gold', 'price', 'ghat'].forEach(k => { if (me.won[k]) me.won[k] = 1; }); me.ex = me.ex.filter(e => e !== 'helmet'); } me.won[x[0]] = 2; me.mood = null; };
    const w = grid(h, 'row g3', WON, x => mini(cloneMe({ spec: CH.normalize(Object.assign({}, me.spec, x[4])), won: { [x[0]]: 2 }, shirt: null, ex: [], pet: null, eye: 'dot', face: {} }), 'all', 1.5), x => isOn(x[0]), x => { if (isOn(x[0])) { me.won = Object.assign({}, me.won, { [x[0]]: 1 }); if (x[4].hat) me.spec.hat = 'none'; if (x[0] === 'varsity') me.spec.top = 'tee'; msg('先收進衣櫃。', false); return; } const first = !me.won[x[0]]; wear(x); msg(first ? `打贏了！拿到${x[2]}。` : `穿上${x[2]}。`, 'cheer', first ? 'win' : 'select'); });
    [...w.children].forEach((b, i) => { const x = WON[i], sm = el('small'), sp = b.querySelector('span'); b.append(sm); syncs.push(() => { const got = !!me.won[x[0]]; b.classList.toggle('no', !got); sp.textContent = got ? x[2] : '？？？'; sm.textContent = got ? x[3] : '打贏' + CAST[x[1]]; }); });
  } });
  const CAST = { critic: '資深樂評', needle: '音響發燒友', skip: '二手店老闆', already: '社團學長', label: '廠牌主理人', boss: '傳說藏家' };
  ID.push({ g: 2, n: 12, t: '你會跟著這一趟變', d: '同一個你，樣子一直在變。不用看數字，看人就知道現在順不順。', w: '捏好的樣子不會被改掉，只是疊上去', run(h) {
    const M = [['wet', '剛推門進來', '全身都濕，脖子上掛著老闆給的毛巾。', 'talk'], ['hot', '連贏三場', '眼睛發亮，旁邊一直冒音符。', 'cheer'], ['low', '聲望只剩 3', '冒冷汗，眼睛快睜不開。', 'hurt'], ['boss', '打贏傳說藏家', '衣服上多了徽章，一直留著。', 'cheer']], r = el('div', 'row'); M.forEach(x => { const b = btn(x[1]); b.addEventListener('click', () => { wake(); me.mood = me.mood === x[0] ? null : x[0]; msg(me.mood ? x[2] : '回到平常的樣子。', me.mood ? x[3] : false, x[0] === 'low' ? 'hurt' : 'select'); }); syncs.push(() => { b.classList.toggle('on', me.mood === x[0]); b.setAttribute('aria-pressed', me.mood === x[0]); }); r.append(b); }); h.append(r);
  } });

  // ================================================================ 頁面
  const list = $('list'), KEY = 'dipLook_v19'; let picks = new Set(), tmr = 0;
  try { picks = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter(n => n > 0 && n < 13)); } catch (_) {}
  ID.forEach((d, i) => {
    if (!i || ID[i - 1].g !== d.g) list.append(el('div', 'grp', `<h2>${GROUPS[d.g]}</h2>`));
    const a = el('article', 'id', `<div class="hd"><span class="idn">${d.n}</span><h3>${d.t}</h3>${d.rk ? '<span class="rk">我推薦</span>' : ''}</div><p class="d">${d.d}</p><div class="p"></div><div class="w"><p>${d.w}</p></div>`); a.id = 'i' + d.n; d.run(a.querySelector('.p'));
    const w = btn('要這個', 'btn want'); a.querySelector('.w').append(w); w.addEventListener('click', () => { wake(); picks.has(d.n) ? picks.delete(d.n) : picks.add(d.n); sfx('select'); sync(); }); d.el = a; d.want = w; list.append(a);
  });
  const text = () => { const L = [...picks].sort((a, b) => a - b); return L.length ? '捏人物我要 ' + L.join('、') : ''; };
  function sync() { const L = [...picks].sort((a, b) => a - b); ID.forEach(d => { const on = picks.has(d.n); d.el.classList.toggle('on', on); d.want.textContent = on ? '✓ 要' : '要這個'; d.want.setAttribute('aria-pressed', on); }); $('barTx').textContent = L.length ? `選了 ${L.length} 個：${L.join('、')}` : '還沒選'; $('copy').disabled = !L.length; try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (_) {} }
  $('copy').addEventListener('click', async () => { const t = text(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (_) { const x = D.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;left:-999px'; D.body.append(x); x.select(); try { ok = D.execCommand('copy'); } catch (_) {} x.remove(); } sfx(ok ? 'win' : 'lose'); $('copy').textContent = ok ? '複製好了' : '沒複製到'; clearTimeout(tmr); tmr = setTimeout(() => { $('copy').textContent = '複製'; }, 1800); });
  $('snd').addEventListener('click', () => { SND.on = !SND.on; if (FX) try { FX.setSound(SND.on); } catch (_) {} $('snd').textContent = SND.on ? '聲音 開' : '聲音 關'; $('snd').setAttribute('aria-pressed', SND.on); });
  $('recgo').addEventListener('click', () => { wake(); picks = new Set(ID.filter(d => d.rk).map(d => d.n)); sfx('win'); sync(); });
  $('reset').addEventListener('click', () => { wake(); me = fresh(); guest = null; shutUp(); msg('變回一開始的樣子。', false); });
  $('list').addEventListener('click', e => { if (guest && !guest.walk && !e.target.closest('#i9')) { guest.dir = 1; guest.walk = true; shutUp(); } }, true);
  if (FX) try { FX.init(); } catch (_) {}
  addEventListener('resize', fit); fit(); sync(); thumbs(); $('msg').textContent = '這是現在的預設小人。往下捲，點什麼他就變什麼。';
  window.__look = { get me() { return me; }, ID, get guest() { return guest; } };
})();

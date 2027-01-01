/* ── 跳針版。三題 → 看他卡在哪一題 → 往那裡再問兩題 → 五題加起來算分數 → 解答。結算演成三疊唱片，可是「算兩倍」、計時、抓哪一題都不講；也不要震動、搖晃、閃、喀喀聲（店主 2027-01-01：「玩家不用知道」「不要做讓玩家緊張的效果」，後來又說「現在又太無聊 原本的評分結算還是可以保留 然後可以增加動畫更加趣味」）。怎麼算分數在 ../score.mjs，前三題各帶出一個心情，五題一起加分，最高分的就是解答，不像我就換第二高分的 ──
   試玩頁跟給朋友的那一頁共用這一份，build.mjs 會塞進去。外面要先有：$ esc store shuf、D.q（題目）、DG（追問跟解答）、SEEN（玩過的題目，排後面）、tab（現在在哪一頁）、show（換畫面）、
   tail（解答最下面的按鈕）、over（按完有中或不像我以後放什麼）、vote（把那一票記下來）、act（按到自己加的按鈕）、more（換新版的時候還要一起留著的東西） */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/*SCORE*/
const NTH = ['第一題', '第二題', '第三題', '第四題', '最後一題'], RING = ['#ff7fb0', '#7bc96f', '#7fa7c9'], HUE = [...RING, '#ffd166', '#b59be0'] /* 一題一個顏色，從選答案到結算都一樣 */, calm = matchMedia('(prefers-reduced-motion:reduce)');
const CN = n => n === 2 ? '兩' : (n > 19 ? '二' : '') + (n > 9 ? '十' : '') + (n % 10 ? NUM9[n % 10 - 1] : ''), NUM9 = '一二三四五六七八九';
let S = null, wait = 0, off = 0;      // S 這一局：qs 三題、pick 選了什麼、ms 想多久、chg 本來選什麼、k 卡在第幾題、why 怎麼看出來的、sum 五題加起來的分數、g 第幾次猜
let DQ = store.get('mt-dq', []).filter(id => DG.ids.includes(id)), LAST = store.get('mt-last', SEEN);      // 還沒出過的題目、上一局出的三題
function dealQ() {      // 一局抽三題，全部輪完才會再看到一樣的
  if (DQ.length < 3) { const L = shuf(DG.ids); DQ = [...L.filter(x => !LAST.includes(x)), ...L.filter(x => LAST.includes(x))]; }
  LAST = DQ.splice(0, 3); store.set('mt-dq', DQ); store.set('mt-last', LAST); return LAST.map(id => D.q.find(q => q.id === id));
}
/* 唱盤：三題是三圈，選一題亮一圈。照真的轉速轉，一分鐘三十三又三分之一圈 */
const DK = { f: 1.62, a: 0, on: [0, 0, 0], at: [0, 0, 0], spin: 0, raf: 0, t: 0 };
function vinyl(d, W, H, c0, R, a, on, grow) {
  const lab = R * .29; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + .5 - c0, dy = y + .5 - c0, r = Math.hypot(dx, dy); if (r > R) continue; const t = Math.atan2(dy, dx); let c;
    if (r < 1.6 || (r >= lab - 1 && r < lab)) c = [6, 6, 9]; else if (r < lab) c = r > lab * .42 && r < lab * .8 && Math.cos(t - a) > .75 ? [255, 243, 200] : [255, 138, 61];
    else c = r > R - 1.2 ? [62, 57, 76] : Math.pow(Math.abs(Math.cos(t + .7)), 16) > .5 ? [74, 68, 88] : Math.round(r) % 3 ? [30, 28, 36] : [12, 11, 16];
    on.forEach((h, i) => { if (h && Math.abs(r - R * (.87 - i * .215)) < 1 && (!grow || (t + 7.854) % 6.2832 <= grow[i] * 6.2832)) c = hex(h); }); const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
}
const swing = r => { for (let f = 1.62; f < 2.9; f += .008) if (Math.hypot(72 + Math.cos(f) * 72, Math.sin(f) * 72 - 36) <= r) return f; return 2.6; };      // 唱針要落在離圓心多遠的地方
const spot = now => {      // 唱針現在該在哪
  if (!S || S.at === 'end') return 99; if (S.at === 'ask' && S.n < 3) return 44 - S.n * 10 - (S.pick[S.n] === undefined ? Math.max(0, Math.min(7, (now - S.t0) / 1000)) : S.deep || 0);
  return 40 - S.k * 10; };      // 後面兩題：慢慢移回那一圈，停在那裡
/* 唱片的臉：眼睛、嘴巴，中間的洞剛好是鼻子 */
const SKIN = [43, 22, 10], dots = (px, x, y, c, s) => s.forEach(([a, b]) => px(x + a, y + b, c));
const EYE = { open: [[0, -1], [1, -1], [0, 0], [1, 0], [0, 1], [1, 1]], shut: [[-1, 1], [0, 1], [1, 1], [2, 1]], glad: [[-1, 1], [0, 0], [1, 0], [2, 1]] }, LIP = { smile: [[-2, 0], [-1, 1], [0, 1], [1, 1], [2, 0]], glad: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1]], oh: [[0, 0], [1, 0], [0, 1], [1, 1]], shut: [[-1, 0], [0, 0], [1, 0]] };
function phiz(px, x, y, eye, lip, lx = 0, ly = 0) { for (const s of [-1, 1]) { dots(px, x + s * 5 - (s > 0 ? 0 : 1) + lx, y - 3 + ly, SKIN, EYE[eye]); dots(px, x + s * 9 - (s > 0 ? 1 : 0), y + 2, [255, 105, 97], [[0, 0], [1, 0]]); } dots(px, x, y + 5, SKIN, LIP[lip]); }
function look(now) {      // 沒開始在睡覺；出題的時候看著選項，偶爾眨眼；選了就笑；選完五題在想
  const wink = now % 3900 < 140; if (!S) return ['shut', 'shut']; if (S.at === 'end') return [wink ? 'shut' : 'open', 'oh', now % 1000 < 500 ? -1 : 1, -1];
  if (S.at === 'ask' && S.pick[S.n] !== undefined) return ['glad', 'glad']; return [wink ? 'shut' : 'open', 'smile', S.at === 'skip' ? 0 : now % 6000 < 1400 ? 1 : 0, S.at === 'skip' ? 0 : 1];
}
const ZED = [[0, 0], [1, 0], [2, 0], [3, 0], [2, 1], [1, 2], [0, 3], [1, 3], [2, 3], [3, 3]];
function draw(now = performance.now()) {
  const g = $('deck').getContext('2d'), W = 136, H = 96, m = g.createImageData(W, H), d = m.data, px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  vinyl(d, W, H, 48, 46, DK.a, DK.on, DK.at.map(t => calm.matches ? 1 : Math.min(1, (now - t) / 650))); phiz(px, 48, 48 + (!calm.matches && S?.at === 'ask' && S.pick[S.n] !== undefined && now % 440 < 220 ? -1 : 0), ...look(calm.matches ? 2000 : now));
  if (!S) for (let i = 0; i < 2; i++) { const u = ((calm.matches ? 900 : now) / 3200 + i * .5) % 1; if (u < .85) dots(px, 92 + u * 10 + Math.sin(u * 9) * 2, 30 - u * 24, [181, 171, 138], ZED); }
  const c = Math.cos(DK.f), n = Math.sin(DK.f); for (let s = -9; s <= 72; s += .5) { const h = s > 61 || s < -3 ? 2.5 : 1; for (let w = -h; w <= h; w += .5) px(120 + c * s - n * w, 12 + n * s + c * w, s > 61 ? [255, 209, 102] : w > 0 ? [122, 114, 96] : [214, 205, 180]); }
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const r = Math.hypot(x, y); if (r < 6.4) px(120 + x, 12 + y, r < 2.4 ? [23, 19, 10] : [185, 154, 78]); }
  g.putImageData(m, 0, 0);
}
const tick = t => {
  DK.raf = requestAnimationFrame(tick); if (t - DK.t < 60) return; const dt = Math.min(.12, (t - DK.t) / 1000); DK.t = t; if (S?.at === 'end') DK.spin *= .9; DK.a += 3.49 * dt * DK.spin;
  DK.f += (swing(spot(t)) - DK.f) * (S?.at === 'skip' ? .1 : .4); draw(t); };
const roll = () => { cancelAnimationFrame(DK.raf); if ($('deck').hidden || tab !== 'play') return; if (!calm.matches) return DK.raf = requestAnimationFrame(tick); const t = performance.now(); DK.f = swing(spot(t)); draw(t); };
/* 聲音當場算，不用載檔案。雜音一圈 1.8 秒一直重複，跟真的唱片一樣，每轉一圈同一個地方會響一下 */
let AC = null, VOL = null, hiss = null, loud = store.get('mt-snd', true);
const wake = () => { if (!loud) return false; try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); if (!VOL) { VOL = AC.createGain(); VOL.gain.value = .6; const soft = AC.createBiquadFilter(); soft.frequency.value = 5000; VOL.connect(soft).connect(AC.destination); } AC.resume(); return true; } catch (e) { return false; } };
const puff = (d, at, amp, len) => { for (let j = 0; j < len * 6 && at + j < d.length; j++) d[at + j] += amp * (Math.random() * 2 - 1) * Math.exp(-j / len); };
const wave = (sec, f) => { const b = AC.createBuffer(1, Math.round(AC.sampleRate * sec), AC.sampleRate); f(b.getChannelData(0)); return b; };
const still = () => { try { hiss?.stop(); } catch (e) {} hiss = null; };
function down() {      // 唱針放下去
  if (!wake()) return; still(); const t = AC.currentTime + .03, o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .24); o.connect(g).connect(VOL); o.start(t); o.stop(t + .26);
  hiss = AC.createBufferSource(); hiss.vol = AC.createGain(); hiss.buffer = wave(1.8, d => { let z = 0; for (let i = 0; i < d.length; i++) { z = z * .96 + (Math.random() * 2 - 1) * .04; d[i] = z * .2; } for (let k = 0; k < 30; k++) puff(d, Math.random() * d.length | 0, .04 + Math.random() ** 5 * .5, 10 + Math.random() * 14); }); hiss.loop = true; hiss.connect(hiss.vol).connect(VOL); hiss.start(t + .05);
}
function slow() { if (!loud || !hiss) return; const t = AC.currentTime, me = hiss; hiss = null; me.playbackRate.setTargetAtTime(.02, t, .35); me.vol.gain.setTargetAtTime(0, t + .5, .25); me.stop(t + 2); }      // 唱片慢慢停
const sndText = () => { $('snd').textContent = '聲音：' + (loud ? '開' : '關'); $('snd').setAttribute('aria-pressed', String(loud)); };
$('snd').onclick = () => { loud = !loud; store.set('mt-snd', loud); sndText(); if (!loud) { still(); AC?.suspend(); } else if (S && (S.at === 'ask' || S.at === 'skip')) down(); };
const tone = (n, at = 0, v = .1) => {      // 一聲很輕的叮，n 越大越高，怎麼疊都和諧
  if (!loud || !AC || AC.state !== 'running') return; const t = AC.currentTime + .01 + at, o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = 262 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + Math.floor(n / 5)); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .42); o.connect(g).connect(VOL); o.start(t); o.stop(t + .45);
};
function notes(from, to, c, n) {      // 音符從 from 飛出去：有 to 就飛進唱片裡，沒有就往上散開
  if (calm.matches) return; const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width * (e.id === 'deck' ? 48 / 136 : .5), r.top + r.height / 2, r.width]; }, [x, y, w] = mid(from), z = to && mid(to);
  for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.className = 'note'; e.setAttribute('aria-hidden', 'true'); e.textContent = '♪'; e.style.color = c[i % c.length]; document.body.append(e); const u = n > 1 ? i / (n - 1) - .5 : 0, a = [x + u * w * .7, y], b = z || [x + u * w * 1.9, y - 130 - Math.random() * 130];
    const at = (p, s) => `translate(${p[0] - 11}px,${p[1] - 14}px) scale(${s})`; e.animate([{ transform: at(a, .6), opacity: 0 }, { transform: at([(a[0] + b[0]) / 2 + u * 90, Math.min(a[1], b[1]) + Math.abs(a[1] - b[1]) * .35], 1.2), opacity: 1, offset: .45 }, { transform: at(b, z ? .5 : 1), opacity: z ? .9 : 0 }], { duration: z ? 560 : 1100, delay: i * (z ? 70 : 35), easing: 'ease-in-out', fill: 'backwards' }).onfinish = () => e.remove(); }
}
const rest = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 200) : ms));

const front = () => { S = null; still(); DK.on = [0, 0, 0]; DK.spin = 0; $('step').textContent = ''; $('drop').disabled = false; show('open'); };
async function digStart(first) {
  clearTimeout(wait); const me = S = { n: 0, qs: dealQ(), pick: [], ms: [], chg: [], at: 'ask', t0: performance.now() + 9e5 }; DK.on = [0, 0, 0]; DK.spin = 1; $('drop').disabled = true; if (!first) show(''); scrollTo({ top: 0 });
  wake(); await rest(first ? 550 : 400); if (S !== me) return; down(); await rest(350); if (S === me) digAsk();
}
const nowq = () => S.n < 3 ? { q: S.qs[S.n].q, o: S.qs[S.n].o, s: S.qs[S.n].o.map((_, o) => DG.b[S.qs[S.n].id + '-' + o].s) } : { q: S.b.q[S.n - 3], o: S.b.o[S.n - 3], s: S.n < 4 ? S.b.a : [] };
function digAsk() {
  const c = nowq(), n = S.n; S.at = 'ask'; S.t0 = performance.now() + 250; S.away = 0; S.deep = 0; if (off) off = S.t0;
  $('step').textContent = NTH[n]; $('tag').hidden = n < 3; if (n > 2) $('tag').textContent = `你選的是「${S.qs[S.k].o[S.pick[S.k]]}」`;
  $('hear').textContent = ''; $('q').textContent = c.q; $('opts').className = 'dig';
  $('opts').innerHTML = shuf([0, 1, 2, 3]).map((i, j) => `<button type="button" data-o="${i}" aria-pressed="false" style="--j:${j}">${c.s[i] ? `<em aria-hidden="true">${esc(c.s[i])}</em>` : ''}<span>${esc(c.o[i])}</span></button>`).join(''); show('ask1');
}
function tap(b) {      // 選完先回他一句，這時候還可以改；同一個再按一次就直接往下
  if (S?.at !== 'ask') return; const o = +b.dataset.o, n = S.n, t = performance.now(), say = nowq().s[o] || '';
  if (S.pick[n] === o) { if (t - S.hit > 450) next(); return; }
  if (S.pick[n] === undefined) { S.ms[n] = Math.max(0, t - S.t0 - S.away); S.deep = Math.min(7, S.ms[n] / 1000); } else S.chg[n] ??= S.pick[n];
  if (n < 3 && S.pick[n] === undefined) DK.at[n] = t + 420; S.pick[n] = o; S.hit = t; if (n < 3) DK.on[n] = RING[n]; notes(b, $('deck'), [HUE[n]], 3); tone(n + 2); tone(n + 4, .12, .08); $('opts').classList.add('got'); for (const x of $('opts').children) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }
  $('hear').textContent = say; if (calm.matches) roll(); clearTimeout(wait); wait = setTimeout(next, say ? 1300 + 55 * say.length : 850);
}
function next() { clearTimeout(wait); if (S?.at !== 'ask') return; S.n++; S.n === 3 ? skip() : S.n === 5 ? fin() : digAsk(); }
const FAR = 9e4;
/* 五題加起來：三個心情，分數高的在前面。p 是每一題各加了幾分 */
const sum = () => S.sum ??= tally(DG.b, S.qs.map((q, i) => q.id + '-' + S.pick[i]), S.k, S.pick[3], S.pick[4], S.jump), cur = (g = S.g) => { const x = sum()[g - 1]; return DG.b[x.k].end[x.i]; };
function judge() {      // 改過答案的先算；不然看誰想得特別久（第一題要暖身、字多的要讀比較久，先扣掉；停超過一分半當作去忙別的了）
  const c = [2, 1, 0].find(i => S.chg[i] !== undefined), W = S.ms.map((t, i) => (t > FAR ? 0 : t) - (S.qs[i].q + S.qs[i].o.join('')).length * 55 - (i ? 0 : 1200)), L = [0, 1, 2].sort((a, b) => W[b] - W[a]), m = S.ms[L[0]], gone = Math.max(...S.ms) > FAR, top = [1, 2].every(i => m >= S.ms[i] || S.ms[i] > FAR);      // 講他停很久，就要真的比後面兩題都久
  return c !== undefined ? [c, 'chg'] : [L[0], top && m >= 2500 && W[L[0]] - W[L[1]] >= 900 ? 'slow' : gone ? 'gone' : Math.max(...S.ms) < 4000 ? 'fast' : 'even'];
}
function skip() {
  [S.k, S.why] = judge(); S.sum = null; S.key = S.qs[S.k].id + '-' + S.pick[S.k]; S.b = DG.b[S.key]; S.at = 'skip'; S.jump = S.why === 'chg' || S.why === 'slow'; S.qs.forEach((q, i) => new Image().src = `c/x-${q.id}-${S.pick[i]}.jpg`);
  const o = S.qs[S.k].o, a = S.chg[S.k], b = S.pick[S.k], L = [`想多聊一下${NTH[S.k]}。`, ...S.why === 'chg' ? [a === b ? '換過一次，又換回來了。' : `本來選「${o[a]}」，後來換成「${o[b]}」。`] : [], '慢慢選，沒有標準答案。'];
  $('step').textContent = ''; $('skip').className = 'seq'; $('skip').innerHTML = L.map((x, i) => `<p${i ? '' : ' class="big"'} style="--i:${.25 + i * .4}">${cut(x)}</p>`).join('') + `<button type="button" class="go" id="dig" style="--i:${.25 + L.length * .4}">再選兩題</button>`; show('skip'); $('skip').classList.remove('in');
}
async function fin() {      // 最後一題選完先不說話，唱片慢慢停下來
  const me = S, m = new Image(); S.at = 'end'; slow(); S.g = 1; S.sum = null; $('step').textContent = ''; $('hear').textContent = ''; show(''); m.src = `c/x-${cur().k}.jpg`;
  await Promise.all([rest(1100), Promise.race([m.decode().catch(() => 0), new Promise(r => setTimeout(r, 3000))])]); if (S === me) await piles(); if (S === me) digPut(1);
}
/* 結算：三個心情是三疊唱片，一題一題掉下來，一分一張，顏色就是那一題的顏色。小唱片站在最高的那一疊上面，換人領先就跳過去。點一下就直接看解答 */
const STEP = 820, LEAD = 450, FALL = 260, DONE = LEAD + STEP * 5, hopT = q => LEAD + STEP * q + 560;
function plan() {
  const L = [...sum()].sort((a, b) => a.q - b.q), at = L.map((x, c) => x.p.flatMap((n, q) => Array.from({ length: n }, (_, j) => ({ q, t: LEAD + STEP * q + c * 35 + j * 42 + FALL }))));
  let who = 0; const hops = []; for (let q = 0; q < 5; q++) { const h = L.map(x => x.p.slice(0, q + 1).reduce((a, b) => a + b, 0)), best = Math.max(...h); if (h[who] < best) { const to = h.indexOf(best); hops.push({ t: hopT(q), a: who, b: to }); who = to; } }
  return { L, at, hops, win: who };
}
function stack(P, t, again) {      // 畫一格。again：第二次猜，唱片都疊好了，小唱片搖搖頭，跳到第二高的那一疊
  const g = $('stack').getContext('2d'), W = 120, H = 124, m = g.createImageData(W, H), d = m.data, px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  const X = c => 20 + c * 40, B = H - 5, line = (x, y, w, c) => { for (let i = 0; i < w; i++) px(x - w / 2 + i, y, c); }, mul = (c, k) => c.map(v => Math.min(255, v * k)), up = P.at.map(A => again ? A.length : A.filter(r => r.t <= t).length), T = again ? 1e9 : t;
  P.at.forEach((A, c) => { line(X(c), B + 1, 34, [95, 84, 57]); line(X(c), B + 2, 30, [62, 55, 38]); const out = again && P.L[c] === sum()[0];
    A.forEach((r, i) => { if (T < r.t - FALL) return; const f = Math.min(1, (T - r.t + FALL) / FALL), y0 = B - 3 - i * 4, y = T >= r.t ? y0 - (T - r.t < 90 ? 1 : 0) : -6 + (y0 + 6) * f * f, k = mul(hex(HUE[r.q]), out ? .4 : 1); line(X(c), y, 24, mul(k, 1.25)); line(X(c), y + 1, 28, k); line(X(c), y + 2, 24, mul(k, .6)); }); });
  const top = c => B - up[c] * 4 - 9, H2 = again ? [{ t: 620, a: P.L.indexOf(sum()[0]), b: P.L.indexOf(sum()[1]) }] : P.hops; let x = X(H2[0]?.a ?? 0), y = top(H2[0]?.a ?? 0), air = false;
  for (const h of H2) { const u = (t - h.t) / 380; if (u >= 1) { x = X(h.b); y = top(h.b); } else if (u > 0) { const a = top(h.a), b = top(h.b); x = X(h.a) + (X(h.b) - X(h.a)) * u; y = a + (b - a) * u - Math.sin(u * Math.PI) * 15; air = true; } }
  const end = again ? 1100 : DONE, glad = t >= end, shake = again && t < 560 ? Math.round(Math.sin(t / 50) * 1.4) : 0; if (!again && t < 420) { const u = t / 420; x = -10 + (x + 10) * u; y -= Math.abs(Math.sin(u * Math.PI * 2)) * 9; air = true; } if (glad) y -= Math.abs(Math.sin((t - end) / 400 * Math.PI)) * 8; y = Math.max(8, y);
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const r = Math.hypot(i, j); if (r < 7.4) px(x + i, y + j, r > 5.6 ? [74, 68, 88] : r > 5 ? [30, 28, 36] : [255, 138, 61]); }
  for (const s of [-2, 2]) { if (glad || air) dots(px, x + s + shake, y - 1, SKIN, [[-1, 0], [0, -1], [1, 0]]); else dots(px, x + s + shake, y - 2, SKIN, t % 2600 < 130 ? [[0, 1]] : [[0, 0], [0, 1]]); px(x + s, y + 8, [214, 205, 180]); if (!air) px(x + s, y + 9, [214, 205, 180]); }
  dots(px, x + shake, y + 2, SKIN, glad || air ? [[-1, 0], [0, 0], [1, 0], [0, 1]] : again ? [[-1, 0], [0, 0], [1, 0]] : [[-1, 0], [0, 1], [1, 0]]);
  if (glad) for (let i = 0; i < 9; i++) { const u = (t - end) / 900 - i * .05; if (u < 0 || u > 1) continue; const a = -Math.PI * (i + .5) / 9, R = 12 + u * 26, c = hex(HUE[i % 5]), nx = x + Math.cos(a) * R, ny = y + Math.sin(a) * R * .8 + u * u * 14; dots(px, nx, ny, c, [[0, 0], [1, 0], [0, 1], [1, 1], [1, -1], [1, -2], [1, -3], [2, -2]]); }
  g.putImageData(m, 0, 0); return up;
}
let hurry = null;
function piles(again) {
  if (calm.matches || tab !== 'play') return Promise.resolve(); const me = S, P = plan(), end = again ? 2000 : DONE + 1000, li = P.L.map(x => { const e = document.createElement('li'); e.innerHTML = `<span>${again ? esc(DG.b[x.k].end[x.i].mood) : '？'}</span><b></b>`; return e; }); S.at = 'pile';
  $('names').replaceChildren(...li); $('names').className = again ? 'over' : ''; show('pile'); $('pile').classList.remove('in'); scrollTo({ top: 0 }); let t0 = 0, n = 0, last = 0, cheer = false; const first = P.L.indexOf(sum()[0]), now2 = P.L.indexOf(sum()[1]);
  return new Promise(ok => { hurry = () => { hurry = null; ok(); }; const go = now => { if (S !== me || !hurry) return ok(); t0 ||= now; const t = now - t0, up = stack(P, t, again), q = Math.max(0, Math.min(4, Math.floor((t - LEAD) / STEP))), all = t >= DONE;
    const say = again ? '那我再猜一次。' : all ? '五題加起來' : NTH[q]; if ($('beat').textContent !== say) { $('beat').textContent = say; $('beat').style.color = again || all ? '' : HUE[q]; }
    li.forEach((e, c) => { const s = up[c] + ' 分'; if (e.lastChild.textContent !== s) e.lastChild.textContent = s; if (!again && c <= q && t > LEAD && !e.className) { e.className = 'on'; e.firstChild.textContent = DG.b[P.L[c].k].end[P.L[c].i].mood; } });
    const k = up[0] + up[1] + up[2]; if (!again && k > n && t - last > 75) { last = t; tone(Math.min(14, 2 + Math.floor(Math.max(...up) / 2)), 0, .055); } n = k;
    if (!cheer && t >= (again ? 1100 : DONE)) { cheer = true; li[again ? now2 : first].className = 'on win'; [5, 7, 9].forEach((x, i) => tone(x, i * .09, .09)); } if (again && t > 300) li[first].className = 'no';
    if (t >= end) return hurry(); requestAnimationFrame(go); }; requestAnimationFrame(go); });
}
const board = () => {      // 結算完留在解答最下面的那一份
  const L = sum(), top = L[0].s; return `<p class="lead">五題加起來</p><ol>${[...L].sort((a, b) => a.q - b.q).map(x => { const n = L.indexOf(x) + 1; return `<li class="${n === S.g ? 'win' : n < S.g ? 'no' : ''}"><span>${esc(DG.b[x.k].end[x.i].mood)}</span><i>${x.p.map((v, q) => v ? `<u style="width:${(v / top * 100).toFixed(1)}%;background:${HUE[q]}"></u>` : '').join('')}</i><b>${x.s} 分</b></li>`; }).join('')}</ol>`;
};
const cut = t => esc(t).replace(/[^，。、？]+[，。、？]*」?/g, m => `<span class="cl">${m}</span>`);
const im2 = e => `<span class="im" role="img" aria-label="${esc(e.a)}《${esc(e.b)}》封面" style="background-image:url(c/x-${e.k}.jpg);background-size:200% 200%;background-position:${e.n % 2 * 100}% ${(e.n >> 1) * 100}%"></span>`;
function digPut(go) {
  const e = cur(), el = $('res2'), again = S.g > 1, also = sum().slice(S.g).map(x => esc(DG.b[x.k].end[x.i].mood)); S.at = 'done'; const at = i => go ? ` style="--i:${i}"` : ''; el.className = go ? 'seq' : '';
  el.innerHTML = `${again ? `<p id="oh"${at(0)}>那我再猜一次。</p>` : ''}<p class="lead"${at(.2)}>你現在的心情</p><h2 id="mood"${at(.35)}>${[...e.mood].map((c, i) => `<span style="--c:${i}">${esc(c)}</span>`).join('')}</h2><p class="lead" id="also"${at(.6)}>也有一點${also.join('、')}</p><p id="say2"${at(1)}>${cut(e.say)}</p><p id="txt2"${at(1.6)}>${esc(e.now)}</p>
<div id="rec2"${at(2.3)}><div class="slip"><canvas class="disc" width="96" height="96"></canvas>${im2(e)}</div><div><p id="who">${esc(e.a)}《${esc(e.b)}》 <small>${esc(e.y)}</small></p><p id="al2">${esc(e.al)}</p></div></div>
${S.said ? over() : `<div id="vote"${at(3)}><button type="button" data-v="1">有中</button><button type="button" data-v="0">${S.g > 1 ? '還是不像' : '不像我'}</button></div>`}<div id="sum"${at(3.2)}>${board()}</div>${tail(at(3.3))}`;
  const g = el.querySelector('.disc').getContext('2d'), m = g.createImageData(96, 96); vinyl(m.data, 96, 96, 48, 47, -.6, DK.on); g.putImageData(m, 0, 0); if (go) { show('res2'); el.classList.remove('in'); again ? $('oh').scrollIntoView() : scrollTo({ top: 0 }); }
}
$('res2').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (!e.target.closest('details')) $('res2').className = ''; return; } if (b.dataset.do) return b.dataset.do === 'more' ? digStart() : act(b); const ok = b.dataset.v === '1'; vote(ok);
  if (!ok && S.g === 1) { S.g = 2; if (calm.matches) return digPut(1); const me = S; return piles(1).then(() => { if (S === me) digPut(1); }); }      // 第二次猜分數第二高的
  if (ok) { notes(b, 0, HUE, 12); [4, 6, 8, 9].forEach((x, i) => tone(x, i * .08, .09)); }
  S.said = ok ? 'yes' : 'no'; $('vote').outerHTML = over(); const p = $('said').querySelector('[role=status]'), t = p.textContent; p.textContent = ''; p.textContent = t; $('said').querySelector('button')?.focus({ preventScroll: true });
});
$('drop').onclick = () => digStart(1); $('pile').onclick = () => hurry?.(); $('skip').addEventListener('click', e => { if (e.target.id === 'dig' && S?.at === 'skip') digAsk(); });
const pause = () => { AC?.suspend(); if (S && !off) off = performance.now(); }, resume = () => { if (loud) AC?.resume(); if (S && off) S.away += Math.max(0, performance.now() - off); off = 0; };      // 切到別頁的時間不算
document.addEventListener('visibilitychange', () => document.hidden ? pause() : tab === 'play' && resume());
/* 這一頁換新版的時候會重新載入，玩到一半的先收起來，載好再接回去 */
try { window.claude?.hot?.snapshot?.(() => ({ ...more(), s: S && S.at !== 'end' ? { ...S, qs: S.qs.map(q => q.id), b: 0 } : null })); } catch (e) {}
function backIn(d) {
  const s = d?.s, qs = s?.qs?.map(id => D.q.find(q => q.id === id)); if (!qs || !qs.every(Boolean) || s.n > 2 && !DG.b[s.key]) return false;
  S = { ...s, qs, b: DG.b[s.key], sum: null, ms: [...s.ms], pick: [...s.pick].map(x => x ?? undefined), chg: [...s.chg].map(x => x ?? undefined) }; DK.spin = 1; DK.on = RING.map((c, i) => S.pick[i] === undefined ? 0 : c);
  if (S.at === 'done' || S.at === 'pile') { digPut(0); show('res2'); } else if (S.at === 'skip') skip(); else { S.pick.length = S.n; S.ms.length = S.n; digAsk(); } return true;
}

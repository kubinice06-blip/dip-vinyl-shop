/* ── 跳針版。三題 → 看他卡在哪一題 → 往那裡再問兩題 → 五題加起來算分數 → 解答。怎麼算分數在 ../score.mjs，前三題各帶出一個心情，五題一起加分，最高分的就是解答，不像我就換第二高分的 ──
   試玩頁跟給朋友的那一頁共用這一份，build.mjs 會塞進去。外面要先有：$ esc store shuf、D.q（題目）、DG（追問跟解答）、SEEN（玩過的題目，排後面）、tab（現在在哪一頁）、show（換畫面）、
   tail（解答最下面的按鈕）、over（按完有中或不像我以後放什麼）、vote（把那一票記下來）、act（按到自己加的按鈕）、more（換新版的時候還要一起留著的東西） */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/*SCORE*/
const NTH = ['第一題', '第二題', '第三題', '追問', '最後一題'], RING = ['#ff7fb0', '#7bc96f', '#7fa7c9'], calm = matchMedia('(prefers-reduced-motion:reduce)');
const CN = n => n === 2 ? '兩' : (n > 19 ? '二' : '') + (n > 9 ? '十' : '') + (n % 10 ? NUM9[n % 10 - 1] : ''), NUM9 = '一二三四五六七八九';
let S = null, wait = 0, off = 0;      // S 這一局：qs 三題、pick 選了什麼、ms 想多久、chg 本來選什麼、k 卡在第幾題、why 怎麼看出來的、sum 五題加起來的分數、g 第幾次猜
let DQ = store.get('mt-dq', []).filter(id => DG.ids.includes(id)), LAST = store.get('mt-last', SEEN);      // 還沒出過的題目、上一局出的三題
function dealQ() {      // 一局抽三題，全部輪完才會再看到一樣的
  if (DQ.length < 3) { const L = shuf(DG.ids); DQ = [...L.filter(x => !LAST.includes(x)), ...L.filter(x => LAST.includes(x))]; }
  LAST = DQ.splice(0, 3); store.set('mt-dq', DQ); store.set('mt-last', LAST); return LAST.map(id => D.q.find(q => q.id === id));
}
/* 唱盤：三題是三圈，選一題亮一圈。照真的轉速轉，一分鐘三十三又三分之一圈，所以「轉了三圈」是真的三圈 */
const DK = { f: 1.62, a: 0, on: [0, 0, 0], spin: 0, raf: 0, t: 0, hop: 0 };
function vinyl(d, W, H, c0, R, a, on, hot) {
  const lab = R * .29; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + .5 - c0, dy = y + .5 - c0, r = Math.hypot(dx, dy); if (r > R) continue; const t = Math.atan2(dy, dx); let c;
    if (r < 1.6 || (r >= lab - 1 && r < lab)) c = [6, 6, 9]; else if (r < lab) c = r > lab * .42 && r < lab * .8 && Math.cos(t - a) > .75 ? [255, 243, 200] : [255, 138, 61];
    else c = r > R - 1.2 ? [62, 57, 76] : Math.pow(Math.abs(Math.cos(t + .7)), 16) > .5 ? [74, 68, 88] : Math.round(r) % 3 ? [30, 28, 36] : [12, 11, 16];
    on.forEach((h, i) => { if (h && i !== hot && Math.abs(r - R * (.87 - i * .215)) < 1) c = hex(h); }); const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
}
const swing = r => { for (let f = 1.62; f < 2.9; f += .008) if (Math.hypot(72 + Math.cos(f) * 72, Math.sin(f) * 72 - 36) <= r) return f; return 2.6; };      // 唱針要落在離圓心多遠的地方
const spot = now => {      // 唱針現在該在哪
  if (!S || S.at === 'end') return 99; const k = S.k; if (S.at === 'ask' && S.n < 3) return 44 - S.n * 10 - (S.pick[S.n] === undefined ? Math.max(0, Math.min(7, (now - S.t0) / 1000)) : S.deep || 0);
  const r = 40 - k * 10, t = (now - S.s0) / 1000; return S.at === 'skip' && t < 1.8 ? r + (S.jump && t % .45 < .2 ? 4 : 0) : r + (t % 1.8 < .12 ? 2 : 0); };
function draw(now) {
  const g = $('deck').getContext('2d'), W = 136, H = 96, m = g.createImageData(W, H), d = m.data, px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  vinyl(d, W, H, 48, 46, DK.a, DK.on, S && S.k !== undefined && S.at !== 'end' && now % 600 < 260 ? S.k : -1);
  const c = Math.cos(DK.f), n = Math.sin(DK.f); for (let s = -9; s <= 72; s += .5) { const h = s > 61 || s < -3 ? 2.5 : 1; for (let w = -h; w <= h; w += .5) px(120 + c * s - n * w, 12 + n * s + c * w, s > 61 ? [255, 209, 102] : w > 0 ? [122, 114, 96] : [214, 205, 180]); }
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const r = Math.hypot(x, y); if (r < 6.4) px(120 + x, 12 + y, r < 2.4 ? [23, 19, 10] : [185, 154, 78]); }
  g.putImageData(m, 0, 0);
}
const tick = t => {
  DK.raf = requestAnimationFrame(tick); if (t - DK.t < 60) return; const dt = Math.min(.12, (t - DK.t) / 1000); DK.t = t; if (S?.at === 'end') DK.spin *= .9; DK.a += 3.49 * dt * DK.spin;
  if (S?.at === 'skip' && S.jump) { const h = Math.floor((t - S.s0) / 450); if (h !== DK.hop && h < 4) DK.a -= 1.4; DK.hop = h; }      // 跳回去
  DK.f += (swing(spot(t)) - DK.f) * .4; draw(t); };
const roll = () => { cancelAnimationFrame(DK.raf); if ($('deck').hidden || tab !== 'play') return; if (!calm.matches) return DK.raf = requestAnimationFrame(tick); const t = performance.now(); DK.f = swing(spot(t)); draw(300); };
/* 聲音當場算，不用載檔案。雜音一圈 1.8 秒一直重複，跟真的唱片一樣，每轉一圈同一個地方會響一下；跳針就是同一小段卡著重來 */
let AC = null, VOL = null, hiss = null, loud = store.get('mt-snd', true);
const wake = () => { if (!loud) return false; try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); if (!VOL) { VOL = AC.createGain(); VOL.gain.value = .6; const soft = AC.createBiquadFilter(); soft.frequency.value = 5000; VOL.connect(soft).connect(AC.destination); } AC.resume(); return true; } catch (e) { return false; } };
const puff = (d, at, amp, len) => { for (let j = 0; j < len * 6 && at + j < d.length; j++) d[at + j] += amp * (Math.random() * 2 - 1) * Math.exp(-j / len); };
const wave = (sec, f) => { const b = AC.createBuffer(1, Math.round(AC.sampleRate * sec), AC.sampleRate); f(b.getChannelData(0)); return b; };
const still = () => { try { hiss?.stop(); } catch (e) {} hiss = null; };
function down() {      // 唱針放下去
  if (!wake()) return; still(); const t = AC.currentTime + .03, o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .24); o.connect(g).connect(VOL); o.start(t); o.stop(t + .26);
  hiss = AC.createBufferSource(); hiss.vol = AC.createGain(); hiss.buffer = wave(1.8, d => { let z = 0; for (let i = 0; i < d.length; i++) { z = z * .96 + (Math.random() * 2 - 1) * .04; d[i] = z * .2; } for (let k = 0; k < 30; k++) puff(d, Math.random() * d.length | 0, .04 + Math.random() ** 5 * .5, 10 + Math.random() * 14); }); hiss.loop = true; hiss.connect(hiss.vol).connect(VOL); hiss.start(t + .05);
}
function stuck() {      // 跳針：同一小段重來四次，每次喀一聲，手機也抖一下
  if (!calm.matches && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.([25, 425, 25, 425, 25, 425, 25]); } catch (e) {}
  if (!loud || !hiss) return; const me = hiss, b = wave(.05, d => puff(d, 0, .65, 60)); me.loopStart = .3; me.loopEnd = .75; for (let i = 0; i < 4; i++) { const k = AC.createBufferSource(); k.buffer = b; k.connect(VOL); k.start(AC.currentTime + i * .45); } setTimeout(() => { me.loopStart = 0; me.loopEnd = 0; }, 1800);
}
function slow() { if (!loud || !hiss) return; const t = AC.currentTime, me = hiss; hiss = null; me.playbackRate.setTargetAtTime(.02, t, .35); me.vol.gain.setTargetAtTime(0, t + .5, .25); me.stop(t + 2); }      // 唱片慢慢停
const sndText = () => { $('snd').textContent = '聲音：' + (loud ? '開' : '關'); $('snd').setAttribute('aria-pressed', String(loud)); };
$('snd').onclick = () => { loud = !loud; store.set('mt-snd', loud); sndText(); if (!loud) { still(); AC?.suspend(); } else if (S && (S.at === 'ask' || S.at === 'skip')) down(); };
const rest = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 200) : ms));

const front = () => { still(); DK.on = [0, 0, 0]; DK.spin = 0; $('step').textContent = ''; $('drop').disabled = false; show('open'); };
async function digStart(first) {
  clearTimeout(wait); const me = S = { n: 0, qs: dealQ(), pick: [], ms: [], chg: [], at: 'ask', t0: performance.now() + 9e5 }; DK.on = [0, 0, 0]; DK.spin = 1; $('drop').disabled = true; if (!first) show(''); scrollTo({ top: 0 });
  wake(); await rest(first ? 550 : 400); if (S !== me) return; down(); await rest(350); if (S === me) digAsk();
}
const nowq = () => S.n < 3 ? { q: S.qs[S.n].q, o: S.qs[S.n].o, s: S.qs[S.n].o.map((_, o) => DG.b[S.qs[S.n].id + '-' + o].s) } : { q: S.b.q[S.n - 3], o: S.b.o[S.n - 3], s: S.n < 4 ? S.b.a : [] };
function digAsk() {
  const c = nowq(), n = S.n; S.at = 'ask'; S.t0 = performance.now() + 250; S.away = 0; S.deep = 0; if (off) off = S.t0;
  $('step').textContent = n < 3 ? NTH[n] : n < 4 ? '追問' : '最後一題'; $('tag').hidden = n < 3; if (n > 2) $('tag').textContent = `你選的是「${S.qs[S.k].o[S.pick[S.k]]}」`;
  $('hear').textContent = ''; $('q').textContent = c.q; $('opts').className = 'dig';
  $('opts').innerHTML = shuf([0, 1, 2, 3]).map(i => `<button type="button" data-o="${i}" aria-pressed="false">${c.s[i] ? `<em aria-hidden="true">${esc(c.s[i])}</em>` : ''}<span>${esc(c.o[i])}</span></button>`).join(''); show('ask1');
}
function tap(b) {      // 選完先回他一句，這時候還可以改；同一個再按一次就直接往下
  if (S?.at !== 'ask') return; const o = +b.dataset.o, n = S.n, t = performance.now(), say = nowq().s[o] || '';
  if (S.pick[n] === o) { if (t - S.hit > 450) next(); return; }
  if (S.pick[n] === undefined) { S.ms[n] = Math.max(0, t - S.t0 - S.away); S.deep = Math.min(7, S.ms[n] / 1000); } else S.chg[n] ??= S.pick[n];
  S.pick[n] = o; S.hit = t; if (n < 3) DK.on[n] = RING[n]; $('opts').classList.add('got'); for (const x of $('opts').children) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }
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
  [S.k, S.why] = judge(); S.sum = null; S.key = S.qs[S.k].id + '-' + S.pick[S.k]; S.b = DG.b[S.key]; S.at = 'skip'; S.jump = S.why === 'chg' || S.why === 'slow'; S.s0 = performance.now(); DK.hop = 0; S.qs.forEach((q, i) => new Image().src = `c/x-${q.id}-${S.pick[i]}.jpg`);
  const N = NTH[S.k], o = S.qs[S.k].o, s = S.ms[S.k] / 1000, t = Math.floor(s / 1.8), a = S.chg[S.k], b = S.pick[S.k];
  const L = S.why === 'chg' ? ['跳針了。', ...a === b ? [`${N}，你換過一次，又換回來。`] : [`${N}，你改過答案。`, `本來選「${o[a]}」，後來換成「${o[b]}」。`]] : S.why === 'slow' ? ['跳針了。', s < 20 ? `${N}，你想了 ${Math.round(s)} 秒。` : `${N}，你停了很久。`, ...t > 1 ? [`唱片都轉了${CN(t)}圈。`] : []] : S.why === 'fast' ? ['三題都選得很快。', '快成這樣，有一點可疑。', `那就挑${N}來問。`] : S.why === 'gone' ? ['中間好像去忙別的了。', `那就從${N}問起。`] : ['沒有跳針。', '你藏得很好。', `那就從${N}問起。`]; L.push(S.jump ? '這題分數算兩倍，其他兩題也會算進去。' : '其他兩題也會算進去。');
  $('step').textContent = ''; $('skip').className = 'seq'; $('skip').innerHTML = L.map((x, i) => `<p${i ? '' : ' class="big"'} style="--i:${i ? .5 + i * .8 : .25}">${cut(x)}</p>`).join('') + `<button type="button" class="go" id="dig" style="--i:${.5 + L.length * .8}">再問你兩題</button>`; show('skip'); $('skip').classList.remove('in');
  $('deck').classList.remove('jolt'); if (S.jump) { void $('deck').offsetWidth; $('deck').classList.add('jolt'); stuck(); }
}
async function fin() {      // 最後一題選完先不說話，唱片慢慢停下來
  const me = S, m = new Image(); S.at = 'end'; slow(); S.g = 1; $('step').textContent = ''; $('hear').textContent = ''; show(''); m.src = `c/x-${cur().k}.jpg`;
  await Promise.all([rest(1700), Promise.race([m.decode().catch(() => 0), new Promise(r => setTimeout(r, 3000))])]); if (S === me) digPut(1);
}
const cut = t => esc(t).replace(/[^，。、？]+[，。、？]*」?/g, m => `<span class="cl">${m}</span>`);
const im2 = e => `<span class="im" role="img" aria-label="${esc(e.a)}《${esc(e.b)}》封面" style="background-image:url(c/x-${e.k}.jpg);background-size:200% 200%;background-position:${e.n % 2 * 100}% ${(e.n >> 1) * 100}%"></span>`;
const board = still => {      // 計分板：三個心情照題目的順序排，一題一題加上去
  const L = sum(), top = L[0].s, w = (x, n) => (x.p.slice(0, n).reduce((a, b) => a + b, 0) / top * 100).toFixed(1) + '%';
  return `<p class="lead" id="sumt"${still ? '' : ' style="--i:0"'}>${still ? '' : NTH.map((t, i) => `<span aria-hidden="true" style="--i:${i * .5}">${t}</span>`).join('')}<b>五題加起來</b></p><ol id="sum"${still ? ' class="still"' : ''}>${[...L].sort((a, b) => a.q - b.q).map(x => { const n = L.indexOf(x) + 1; return `<li class="${n === S.g ? 'win' : n < S.g ? 'no' : ''}"><span>${esc(DG.b[x.k].end[x.i].mood)}</span><i style="--a:${w(x, 1)};--b:${w(x, 2)};--c:${w(x, 3)};--d:${w(x, 4)};--w:${w(x, 5)}"></i><b>${x.s}<small>分</small></b></li>`; }).join('')}</ol>`;
};
const how = d => {
  const L = sum(), O = [...S.qs.map((q, i) => q.o[S.pick[i]]), ...[0, 1].map(n => S.b.o[n][S.pick[n + 3]])], sec = i => S.ms[i] > FAR ? '去忙別的了' : (S.ms[i] / 1000).toFixed(1) + ' 秒', N = NTH[S.k];
  return `<details id="how"${d}><summary>怎麼看出來的</summary><div>${O.map((o, i) => `<div class="bar${i === S.k ? ' hit' : ''}"><b>${NTH[i]}${i > 2 ? '' : '，' + sec(i)}${i === S.k && S.jump ? '，算兩倍' : ''}</b><span>${esc(o)}</span><em>${L.filter(x => x.p[i]).sort((a, b) => b.p[i] - a.p[i]).map(x => `<span class="cl">${esc(DG.b[x.k].end[x.i].mood)} +${x.p[i]}</span>`).join('　')}</em></div>`).join('')}
<p>前三題每一題帶出一個心情，五題再一起替這三個加分，最高分的就是你的。${S.why === 'chg' ? `${N}換過答案，所以往那裡問，分數也算兩倍。` : S.why === 'slow' ? `${N}停得特別久，所以往那裡問，分數也算兩倍。` : S.why === 'gone' ? `有一題放太久，時間沒有算，${N}是從剩下的挑來問的。` : `沒有哪一題停得特別久，${N}是從裡面挑來問的。`}</p><p>一百多年前榮格做過一個測驗，念一個字，請人說第一個想到的。停得特別久的，還有第二次說得不一樣的，他就往那裡問下去。這裡學的就是那一招。</p></div></details>`;
};
function digPut(go) {
  const e = cur(), el = $('res2'), again = S.g > 1, z = again ? 0 : 3; S.at = 'done'; const on = i => go ? ` style="--i:${i}"` : '', at = i => on(i + z); el.className = go ? 'seq' : ''; el.style.setProperty('--z', z);
  el.innerHTML = `${board(again || !go)}${again ? `<p id="oh"${at(0)}>那我再猜一次。</p>` : ''}<p class="lead"${at(.2)}>你現在的心情</p><h2 id="mood"${at(.35)}>${esc(e.mood)}</h2><p id="say2"${at(1)}>${cut(e.say)}</p><p id="txt2"${at(1.6)}>${esc(e.now)}</p>
<div id="rec2"${at(2.3)}><div class="slip"><canvas class="disc" width="96" height="96"></canvas>${im2(e)}</div><div><p id="who">${esc(e.a)}《${esc(e.b)}》 <small>${esc(e.y)}</small></p><p id="al2">${esc(e.al)}</p></div></div>
${S.said ? over() : `<div id="vote"${at(3)}><button type="button" data-v="1">有中</button><button type="button" data-v="0">${S.g > 1 ? '還是不像' : '不像我'}</button></div>`}${how(at(3.3))}${tail(at(3.3))}`;
  const g = el.querySelector('.disc').getContext('2d'), m = g.createImageData(96, 96); vinyl(m.data, 96, 96, 48, 47, -.6, DK.on, -1); g.putImageData(m, 0, 0); if (go) { show('res2'); el.classList.remove('in'); again ? $('oh').scrollIntoView() : scrollTo({ top: 0 }); }
}
$('res2').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (!e.target.closest('details')) $('res2').className = ''; return; } if (b.dataset.do) return b.dataset.do === 'more' ? digStart() : act(b); const ok = b.dataset.v === '1'; vote(ok);
  if (!ok && S.g === 1) { S.g = 2; return digPut(1); }      // 第二次猜分數第二高的
  S.said = ok ? 'yes' : 'no'; $('vote').outerHTML = over(); const p = $('said').querySelector('[role=status]'), t = p.textContent; p.textContent = ''; p.textContent = t; $('said').querySelector('button')?.focus({ preventScroll: true });
});
$('drop').onclick = () => digStart(1); $('skip').addEventListener('click', e => { if (e.target.id === 'dig' && S?.at === 'skip') digAsk(); });
const pause = () => { AC?.suspend(); if (S && !off) off = performance.now(); }, resume = () => { if (loud) AC?.resume(); if (S && off) S.away += Math.max(0, performance.now() - off); off = 0; };      // 切到別頁的時間不算
document.addEventListener('visibilitychange', () => document.hidden ? pause() : tab === 'play' && resume());
/* 這一頁換新版的時候會重新載入，玩到一半的先收起來，載好再接回去 */
try { window.claude?.hot?.snapshot?.(() => ({ ...more(), s: S && S.at !== 'end' ? { ...S, qs: S.qs.map(q => q.id), b: 0 } : null })); } catch (e) {}
function backIn(d) {
  const s = d?.s, qs = s?.qs?.map(id => D.q.find(q => q.id === id)); if (!qs || !qs.every(Boolean) || s.n > 2 && !DG.b[s.key]) return false;
  S = { ...s, qs, b: DG.b[s.key], sum: null, ms: [...s.ms], pick: [...s.pick].map(x => x ?? undefined), chg: [...s.chg].map(x => x ?? undefined) }; DK.spin = 1; DK.on = RING.map((c, i) => S.pick[i] === undefined ? 0 : c);
  if (S.at === 'done') { digPut(0); show('res2'); } else if (S.at === 'skip') skip(); else { S.pick.length = S.n; S.ms.length = S.n; digAsk(); } return true;
}

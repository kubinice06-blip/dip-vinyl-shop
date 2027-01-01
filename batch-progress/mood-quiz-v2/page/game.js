/* ── 跳針版。三題 → 看他卡在哪一題 → 往那裡再問兩題 → 五題加起來算分數 → 解答。算分數、計時、抓哪一題都在後面做，畫面上不講；也不要震動、搖晃、閃、喀喀聲（店主 2027-01-01：「玩家不用知道」「不要做讓玩家緊張的效果」）。怎麼算分數在 ../score.mjs，前三題各帶出一個心情，五題一起加分，最高分的就是解答，不像我就換第二高分的 ──
   試玩頁跟給朋友的那一頁共用這一份，build.mjs 會塞進去。外面要先有：$ esc store shuf、D.q（題目）、DG（追問跟解答）、SEEN（玩過的題目，排後面）、tab（現在在哪一頁）、show（換畫面）、
   tail（解答最下面的按鈕）、over（按完有中或不像我以後放什麼）、vote（把那一票記下來）、act（按到自己加的按鈕）、more（換新版的時候還要一起留著的東西） */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/*SCORE*/
const NTH = ['第一題', '第二題', '第三題', '第四題', '最後一題'], RING = ['#ff7fb0', '#7bc96f', '#7fa7c9'], calm = matchMedia('(prefers-reduced-motion:reduce)');
const CN = n => n === 2 ? '兩' : (n > 19 ? '二' : '') + (n > 9 ? '十' : '') + (n % 10 ? NUM9[n % 10 - 1] : ''), NUM9 = '一二三四五六七八九';
let S = null, wait = 0, off = 0;      // S 這一局：qs 三題、pick 選了什麼、ms 想多久、chg 本來選什麼、k 卡在第幾題、why 怎麼看出來的、sum 五題加起來的分數、g 第幾次猜
let DQ = store.get('mt-dq', []).filter(id => DG.ids.includes(id)), LAST = store.get('mt-last', SEEN);      // 還沒出過的題目、上一局出的三題
function dealQ() {      // 一局抽三題，全部輪完才會再看到一樣的
  if (DQ.length < 3) { const L = shuf(DG.ids); DQ = [...L.filter(x => !LAST.includes(x)), ...L.filter(x => LAST.includes(x))]; }
  LAST = DQ.splice(0, 3); store.set('mt-dq', DQ); store.set('mt-last', LAST); return LAST.map(id => D.q.find(q => q.id === id));
}
/* 唱盤：三題是三圈，選一題亮一圈。照真的轉速轉，一分鐘三十三又三分之一圈 */
const DK = { f: 1.62, a: 0, on: [0, 0, 0], spin: 0, raf: 0, t: 0 };
function vinyl(d, W, H, c0, R, a, on) {
  const lab = R * .29; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x + .5 - c0, dy = y + .5 - c0, r = Math.hypot(dx, dy); if (r > R) continue; const t = Math.atan2(dy, dx); let c;
    if (r < 1.6 || (r >= lab - 1 && r < lab)) c = [6, 6, 9]; else if (r < lab) c = r > lab * .42 && r < lab * .8 && Math.cos(t - a) > .75 ? [255, 243, 200] : [255, 138, 61];
    else c = r > R - 1.2 ? [62, 57, 76] : Math.pow(Math.abs(Math.cos(t + .7)), 16) > .5 ? [74, 68, 88] : Math.round(r) % 3 ? [30, 28, 36] : [12, 11, 16];
    on.forEach((h, i) => { if (h && Math.abs(r - R * (.87 - i * .215)) < 1) c = hex(h); }); const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
}
const swing = r => { for (let f = 1.62; f < 2.9; f += .008) if (Math.hypot(72 + Math.cos(f) * 72, Math.sin(f) * 72 - 36) <= r) return f; return 2.6; };      // 唱針要落在離圓心多遠的地方
const spot = now => {      // 唱針現在該在哪
  if (!S || S.at === 'end') return 99; if (S.at === 'ask' && S.n < 3) return 44 - S.n * 10 - (S.pick[S.n] === undefined ? Math.max(0, Math.min(7, (now - S.t0) / 1000)) : S.deep || 0);
  return 40 - S.k * 10; };      // 後面兩題：慢慢移回那一圈，停在那裡
function draw() {
  const g = $('deck').getContext('2d'), W = 136, H = 96, m = g.createImageData(W, H), d = m.data, px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  vinyl(d, W, H, 48, 46, DK.a, DK.on);
  const c = Math.cos(DK.f), n = Math.sin(DK.f); for (let s = -9; s <= 72; s += .5) { const h = s > 61 || s < -3 ? 2.5 : 1; for (let w = -h; w <= h; w += .5) px(120 + c * s - n * w, 12 + n * s + c * w, s > 61 ? [255, 209, 102] : w > 0 ? [122, 114, 96] : [214, 205, 180]); }
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const r = Math.hypot(x, y); if (r < 6.4) px(120 + x, 12 + y, r < 2.4 ? [23, 19, 10] : [185, 154, 78]); }
  g.putImageData(m, 0, 0);
}
const tick = t => {
  DK.raf = requestAnimationFrame(tick); if (t - DK.t < 60) return; const dt = Math.min(.12, (t - DK.t) / 1000); DK.t = t; if (S?.at === 'end') DK.spin *= .9; DK.a += 3.49 * dt * DK.spin;
  DK.f += (swing(spot(t)) - DK.f) * (S?.at === 'skip' ? .1 : .4); draw(); };
const roll = () => { cancelAnimationFrame(DK.raf); if ($('deck').hidden || tab !== 'play') return; if (!calm.matches) return DK.raf = requestAnimationFrame(tick); const t = performance.now(); DK.f = swing(spot(t)); draw(); };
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
const rest = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 200) : ms));

const front = () => { still(); DK.on = [0, 0, 0]; DK.spin = 0; $('step').textContent = ''; $('drop').disabled = false; show('open'); };
async function digStart(first) {
  clearTimeout(wait); const me = S = { n: 0, qs: dealQ(), pick: [], ms: [], chg: [], at: 'ask', t0: performance.now() + 9e5 }; DK.on = [0, 0, 0]; DK.spin = 1; $('drop').disabled = true; if (!first) show(''); scrollTo({ top: 0 });
  wake(); await rest(first ? 550 : 400); if (S !== me) return; down(); await rest(350); if (S === me) digAsk();
}
const nowq = () => S.n < 3 ? { q: S.qs[S.n].q, o: S.qs[S.n].o, s: S.qs[S.n].o.map((_, o) => DG.b[S.qs[S.n].id + '-' + o].s) } : { q: S.b.q[S.n - 3], o: S.b.o[S.n - 3], s: S.n < 4 ? S.b.a : [] };
function digAsk() {
  const c = nowq(), n = S.n; S.at = 'ask'; S.t0 = performance.now() + 250; S.away = 0; S.deep = 0; if (off) off = S.t0;
  $('step').textContent = NTH[n]; $('tag').hidden = n < 3; if (n > 2) $('tag').textContent = `你選的是「${S.qs[S.k].o[S.pick[S.k]]}」`;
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
  [S.k, S.why] = judge(); S.sum = null; S.key = S.qs[S.k].id + '-' + S.pick[S.k]; S.b = DG.b[S.key]; S.at = 'skip'; S.jump = S.why === 'chg' || S.why === 'slow'; S.qs.forEach((q, i) => new Image().src = `c/x-${q.id}-${S.pick[i]}.jpg`);
  const o = S.qs[S.k].o, a = S.chg[S.k], b = S.pick[S.k], L = [`想多聊一下${NTH[S.k]}。`, ...S.why === 'chg' ? [a === b ? '換過一次，又換回來了。' : `本來選「${o[a]}」，後來換成「${o[b]}」。`] : [], '慢慢選，沒有標準答案。'];
  $('step').textContent = ''; $('skip').className = 'seq'; $('skip').innerHTML = L.map((x, i) => `<p${i ? '' : ' class="big"'} style="--i:${.25 + i * .4}">${cut(x)}</p>`).join('') + `<button type="button" class="go" id="dig" style="--i:${.25 + L.length * .4}">再選兩題</button>`; show('skip'); $('skip').classList.remove('in');
}
async function fin() {      // 最後一題選完先不說話，唱片慢慢停下來
  const me = S, m = new Image(); S.at = 'end'; slow(); S.g = 1; $('step').textContent = ''; $('hear').textContent = ''; show(''); m.src = `c/x-${cur().k}.jpg`;
  await Promise.all([rest(1700), Promise.race([m.decode().catch(() => 0), new Promise(r => setTimeout(r, 3000))])]); if (S === me) digPut(1);
}
const cut = t => esc(t).replace(/[^，。、？]+[，。、？]*」?/g, m => `<span class="cl">${m}</span>`);
const im2 = e => `<span class="im" role="img" aria-label="${esc(e.a)}《${esc(e.b)}》封面" style="background-image:url(c/x-${e.k}.jpg);background-size:200% 200%;background-position:${e.n % 2 * 100}% ${(e.n >> 1) * 100}%"></span>`;
function digPut(go) {
  const e = cur(), el = $('res2'), again = S.g > 1, also = sum().slice(S.g).map(x => esc(DG.b[x.k].end[x.i].mood)); S.at = 'done'; const at = i => go ? ` style="--i:${i}"` : ''; el.className = go ? 'seq' : '';
  el.innerHTML = `${again ? `<p id="oh"${at(0)}>那我再猜一次。</p>` : ''}<p class="lead"${at(.2)}>你現在的心情</p><h2 id="mood"${at(.35)}>${esc(e.mood)}</h2><p class="lead" id="also"${at(.6)}>也有一點${also.join('、')}</p><p id="say2"${at(1)}>${cut(e.say)}</p><p id="txt2"${at(1.6)}>${esc(e.now)}</p>
<div id="rec2"${at(2.3)}><div class="slip"><canvas class="disc" width="96" height="96"></canvas>${im2(e)}</div><div><p id="who">${esc(e.a)}《${esc(e.b)}》 <small>${esc(e.y)}</small></p><p id="al2">${esc(e.al)}</p></div></div>
${S.said ? over() : `<div id="vote"${at(3)}><button type="button" data-v="1">有中</button><button type="button" data-v="0">${S.g > 1 ? '還是不像' : '不像我'}</button></div>`}${tail(at(3.3))}`;
  const g = el.querySelector('.disc').getContext('2d'), m = g.createImageData(96, 96); vinyl(m.data, 96, 96, 48, 47, -.6, DK.on); g.putImageData(m, 0, 0); if (go) { show('res2'); el.classList.remove('in'); again ? $('oh').scrollIntoView() : scrollTo({ top: 0 }); }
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

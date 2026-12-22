/* 頻率光譜 試用版（2026-12-22 店主：「現在不夠有趣　另外用副本製作一個試用版　讓這個選歌遊戲更好玩更多樂趣」）
 * 正式版 dip-tune.js 的副本，多了「修歌」玩法（撥桿最上面 FIX，一進來就是它）；SCAN／RADIO 跟正式版一樣。
 * 只給 /tune-lab/ 用（scripts/build-tune-lab-page.mjs 產生）。以下是正式版原本的說明：
 *
 * 調頻 —— 三顆輪子各轉一軸（能量／質地／色溫），轉過去的唱片一張張閃過，停下來鎖定一張。
 *
 * 資料：data/mood/card-moods.json（scripts/build-card-moods.mjs 產生，每張 [x, y, z, 把握] 加 id 雜湊 _h）；
 * 卡池物件用 id 的 FNV-1a 雜湊對上座標，不靠 seed 順序，舊快取的 seed 或還沒評分的新卡只是被跳過。面板外殼是店主的像素稿
 * tune/panel-all.png（scripts/build-tune-panel.py 從稿子拼成一整塊），搜尋框、滾筒、輪子、開關、按鍵是疊在上面的活件；輪子的滾花拿稿子裡的銅帶
 * （tune/tile-*.png）照圓柱投影取樣捲動。星圖用 Three.js（r128，與 starmap-lab 同版）。
 *
 * 用法（index.html 接線）：
 *   DipTune.configure({ host, loadCardPool, onResult, onBack, player, cardIdOf, onFirstGesture, onGesture, resolveCover, listCover, threeReady, audioPref, setAudioPref });
 *   audioPref() → true/false：站上「自動試聽」開關的現值；setAudioPref(on)：喇叭鈕按下時回寫那顆開關。
 *   DipTune.setAudio(on)：頂欄開關或系統撤銷時由頁面推進來，讓喇叭鈕跟著變。
 *   DipTune.start();     // 進入分頁時呼叫；再次呼叫只會重新顯示，不重建
 *   DipTune.stop();      // 離開分頁：停試聽、停音效
 *   DipTune.pickAgain(); // 結果頁「同頻率再抽一張」：在目前頻率附近加權隨機
 *   只看我的唱片櫃（v5 第六項第一期，2026-11-15）：configure 多 loadMine()（→ Map<cardId, 張數> 或 null；沒登入回 null）、signIn()、isSignedIn()；
 *   DipTune.setMine(ids | Map | null)：唱片櫃有變（收進、刪除、登出）時頁面推進來；測試與聆聽室也用它灌資料（cardId＝cardIdOf 的「藝人|專輯」小寫）。
 *
 * onResult 收到 { card, cell, cellName, coords, continuing }，由呼叫端沿用既有結果頁（showGpResult），本模組不碰那段。
 * continuing＝這張在星圖上正在試聽、沒有停掉，結果頁應接手而不是重播。
 * 抽卡層平均（MOOD_SCALE_PLAN §2.2）：掃描在百分位空間找卡（每一區密度一樣），不動任何卡的屬性。
 */
(function (global) {
  'use strict';

  // 資產（座標檔、面板圖）的根目錄＝這支檔案所在的資料夾（v5 第六項第三期：遊戲的聆聽室從 /game-lab/ 載 ../dip-tune.js，相對頁面的路徑會 404）。
  // 主站從根目錄載（index.html 有 <base href="/">）→ 就是站根，跟原本相對頁面的結果一樣；算不出來（例如被打包）就退回相對頁面
  const BASE = (() => { try { const s = document.currentScript; return s && s.src ? new URL('.', s.src).href : ''; } catch (_) { return ''; } })();

  let cfg = { host: null, loadCardPool: null, onResult: null, onBack: null, player: null, cardIdOf: null };
  const ORDER = ['calm', 'still', 'languid', 'decay', 'lift', 'crisp', 'boil', 'charge'];
  // 八格配色（2026-10-22 店主定稿，八個色相照色相環排）：暖半邊 放鬆金黃→雀躍橙→沸騰朱紅→恍惚洋紅；
  // 冷半邊 平靜青→冷冽冰藍白→暴躁電藍→頹靡紫。星圖、命中光暈、結果頁「頻率 ●」、就這張的線框都用這一套。
  const CELL_COLOR = { calm: '#f2cf5b', lift: '#ff9a3c', boil: '#ff4d3a', languid: '#e8578f', still: '#5ee6f0', crisp: '#bfe8ff', charge: '#4f8dff', decay: '#9b6bff' };
  const AX = { x: '#f2b341', y: '#8fe0a0', z: '#ff7a6b', cold: '#a08cff' };
  const SIGMA = [0.2, 0.2, 0.3], FLOOR = 0.02, SWEEP_R = 10;   // 距離權重與掃描半徑（MOOD_LAUNCH_PLAN §4.2，σ 0.35 太寬，實測改 0.2）
  const idOf = (a, b) => (cfg.cardIdOf ? cfg.cardIdOf(a, b) : ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim());

  function configure(next) { cfg = Object.assign(cfg, next); }

  // ══ 試用版：壞掉的歌（2026-12-22）══════════════════════════════════════
  // 試聽照舊交給 DipPlayer 播，這裡只在「喇叭」前面插一段效果鏈：把 AudioContext 的 destination 換成效果鏈的入口，
  // 再記住正在播的那個音源（調轉速用）。播放器一行都沒改——iPhone 解鎖、淡入淡出、被串流搶走就停、切背景就關，全部照原本的。
  // 沒在修歌（自由掃描、電台、結果頁）時走直通，跟正式版一樣。
  //   能量 x：太靜＝沒電，轉得慢又低；太躁＝轉太快，變花栗鼠
  //   質地 y：太輕＝只剩高音；太重＝悶住
  //   溫度 z：太冷＝沙沙聲蓋上來、音樂縮小；太暖＝燒過頭，破音
  const NativeAC = global.AudioContext || global.webkitAudioContext;
  const RIG = { ctx: null, n: null, src: null, alt: null, rms: .16, e: { x: 0, y: 0, z: 0 }, wet: false, rev: false, flip: 0, pos: 0, hold: 0, die: 0 };
  const RIG_N = new WeakMap(), RIG_OUT = new WeakMap();   // context → 效果鏈零件／真正的喇叭
  let rigCurve = null, rigNoise = null;
  const NativeSrc = a => NativeAC.prototype.createBufferSource.call(a);
  function rigBuild(a, out) {
    const G = v => { const g = a.createGain(); g.gain.value = v; return g; }, BQ = (t, f, q) => { const n = a.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n; };
    if (!rigCurve) { const n = 1025; rigCurve = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; rigCurve[i] = Math.max(-.7, Math.min(.7, Math.tanh(7 * x) * .8)); } }
    const n = { inp: G(1), dry: G(1), wet: G(0), l1: BQ('lowpass', 20000, .6), l2: BQ('lowpass', 20000, .8), h1: BQ('highpass', 10, .6), h2: BQ('highpass', 10, .7), tone: G(1), clean: G(1), pre: G(1), sh: a.createWaveShaper(), dirt: G(0), mus: G(1), ng: G(0), nb: BQ('bandpass', 2400, .4), lim: a.createDynamicsCompressor(), noise: null };
    try { n.tone.channelCount = 1; n.tone.channelCountMode = 'explicit'; } catch (_) {}   // 壞的時候擠成單聲道，修好那一下才張開成立體聲
    n.sh.curve = rigCurve; n.lim.threshold.value = -9; n.lim.knee.value = 4; n.lim.ratio.value = 16; n.lim.attack.value = .003; n.lim.release.value = .12;
    n.inp.connect(n.dry).connect(out);
    n.inp.connect(n.l1).connect(n.l2).connect(n.h1).connect(n.h2).connect(n.tone); n.tone.connect(n.clean).connect(n.mus); n.tone.connect(n.pre).connect(n.sh).connect(n.dirt).connect(n.mus);
    n.mus.connect(n.wet); n.nb.connect(n.ng).connect(n.wet); n.wet.connect(n.lim).connect(out);
    return n;
  }
  // 誤差（−1～+1）→ 每個零件的目標值。響度以這首歌自己的音量為準（rms）：安靜的歌破音時不會突然爆大聲，悶住、變薄時也不會整個不見
  function rigParams(e, rms) {
    const cold = Math.max(0, -e.z), hot = Math.max(0, e.z), lt = Math.max(0, -e.y), hv = Math.max(0, e.y), any = Math.max(cold, hot, lt, hv, Math.abs(e.x));
    const L = 20 * Math.log10(Math.max(.004, rms * .5)), dB = v => Math.pow(10, v / 20);
    return {
      rate: Math.pow(2, e.x >= 0 ? e.x * .72 : e.x * .82),
      lp: hv ? 15000 * Math.pow(520 / 15000, Math.pow(hv, .62)) : 20000, lq: .6 + hv * .5,
      hp: lt ? 70 * Math.pow(1500 / 70, Math.pow(lt, .62)) : 10, tone: 1 + hv * .2 + lt * lt * 2.2,
      clean: 1 - Math.min(1, hot * 1.5), pre: hot ? (.09 / Math.max(.012, rms * .5)) * (1 + 3 * hot) : 1, dirt: hot ? Math.min(1, hot * 2.2) * dB(Math.max(-27, Math.min(-15, L + 3)) + 2) : 0,
      mus: dB(-20 * Math.pow(cold, .8)), noise: any < .01 ? 0 : .012 + .035 * any * any + .4 * Math.pow(cold, .85),
    };
  }
  const RIG_WET = .5;   // 壞掉時整體壓低：限幅器自己會補 5 dB 左右，不壓的話壞的比好的還大聲，修好那一下就不爆了
  function rigApply(tc) {
    const n = RIG.n, a = RIG.ctx; if (!n || !a || a.state === 'closed') return;
    const t = a.currentTime, p = rigParams(RIG.e, RIG.rms), to = (k, v, c) => { try { k.cancelScheduledValues(t); k.setTargetAtTime(v, t, c || tc || .035); } catch (_) {} };
    to(n.l1.frequency, p.lp); to(n.l2.frequency, p.lp); to(n.l2.Q, p.lq); to(n.h1.frequency, p.hp); to(n.h2.frequency, p.hp); to(n.tone.gain, p.tone); to(n.clean.gain, p.clean); to(n.pre.gain, p.pre); to(n.dirt.gain, p.dirt); to(n.mus.gain, p.mus); to(n.ng.gain, p.noise);
    if (performance.now() >= RIG.hold) { to(n.wet.gain, RIG.wet ? RIG_WET : 0); to(n.dry.gain, RIG.wet ? 0 : 1); }
    rigRate(RIG.wet ? p.rate : 1, tc);
    // 沙沙聲的音源只在修歌時才開著，平常不留一個空轉的音源在 context 裡
    if (RIG.wet && !n.noise) { if (!rigNoise || rigNoise.sampleRate !== a.sampleRate) rigNoise = pinkBuffer(a); const s = NativeSrc(a); s.buffer = rigNoise; s.loop = true; s.connect(n.nb); s.start(); n.noise = s; }
    else if (!RIG.wet && n.noise) { try { n.noise.stop(t + .4); } catch (_) {} n.noise = null; }
  }
  function rigRate(v, tc) { const a = RIG.ctx; if (!a) return; const t = a.currentTime; for (const s of [RIG.src, RIG.alt]) if (s) { try { s.playbackRate.cancelScheduledValues(t); s.playbackRate.setTargetAtTime(v, t, tc || .05); } catch (_) {} } }
  // 修歌開關與誤差；tc＝多快到位（秒）
  function rigSet(wet, e, tc) { RIG.wet = !!wet; if (e) RIG.e = { x: e.x, y: e.y, z: e.z }; rigApply(tc); }
  // 開獎：先把聲音掐斷 gap 毫秒（最後一條滾筒正在煞車），再整個打開
  function rigDrop(gap) {
    const n = RIG.n, a = RIG.ctx; RIG.wet = false; RIG.e = { x: 0, y: 0, z: 0 }; if (!n || !a || a.state === 'closed') return;
    const t = a.currentTime, g = gap / 1000; RIG.hold = performance.now() + gap + 40;
    for (const [k, v] of [[n.wet.gain, 0], [n.dry.gain, 1]]) { try { const now = k.value; k.cancelScheduledValues(t); k.setValueAtTime(now, t); k.linearRampToValueAtTime(0, t + .014); k.setValueAtTime(0, t + g); if (v) k.linearRampToValueAtTime(v, t + g + .012); } catch (_) {} }
    setTimeout(() => { if (!RIG.wet) { rigApply(.01); } }, gap + 60); rigRate(1, g > .2 ? .05 : .09);
    if (RIG.rev) rigForward(g);
  }
  // 滑走：轉速在 sec 秒內掉到 to 倍（斷電）或飆上去（被甩開），聲音跟著收掉；做完呼叫 then，再把閘門打開等下一台
  function rigDie(sec, to, then) {
    const my = ++RIG.die; setTimeout(() => { if (my !== RIG.die) return; RIG.hold = 0; then?.(); rigSet(false, { x: 0, y: 0, z: 0 }, .01); }, sec * 1000 + 40);
    const n = RIG.n, a = RIG.ctx; if (!n || !a || a.state === 'closed') return; const t = a.currentTime; RIG.hold = performance.now() + sec * 1000 + 200;
    for (const s of [RIG.src, RIG.alt]) if (s) { try { const r = s.playbackRate, v = r.value; r.cancelScheduledValues(t); r.setValueAtTime(v, t); r.exponentialRampToValueAtTime(to, t + sec); } catch (_) {} }
    for (const k of [n.wet.gain, n.dry.gain]) { try { const v = k.value; k.cancelScheduledValues(t); k.setValueAtTime(v, t); k.linearRampToValueAtTime(v * .8, t + sec * .6); k.linearRampToValueAtTime(0, t + sec); } catch (_) {} }
  }
  const rigWake = () => { RIG.die++; RIG.hold = 0; };   // 新的一台要出聲：上一台還沒滑完的就不管了
  function pinkBuffer(a) {
    const buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = buf.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .12; }
    const f = Math.floor(a.sampleRate * .05); for (let i = 0; i < f; i++) { const k = i / f; d[i] *= k; d[d.length - 1 - i] *= k; }
    return buf;
  }
  function bufferRms(b) { try { const d = b.getChannelData(0); let e = 0, n = 0; for (let i = 0; i < d.length; i += 97) { e += d[i] * d[i]; n++; } return Math.sqrt(e / Math.max(1, n)) || .1; } catch (_) { return .16; } }
  // 倒著播的那一台：另外放一份反過來的音源，修好那一下換回正的（從鏡射的位置接著唱）
  function reversed(a, b) { const r = a.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = r.getChannelData(c); for (let i = 0, j = s.length - 1; j >= 0; i++, j--) d[i] = s[j]; } return r; }
  function rigForward(delay) {
    const a = RIG.ctx, s = RIG.src, m = s && s.rig; RIG.rev = false; if (!a || !m || !RIG.alt) return;
    const t = a.currentTime + delay, D = s.buffer.duration; m.g.gain.setValueAtTime(0, a.currentTime); try { RIG.alt.stop(t); } catch (_) {} RIG.alt = null;
    const f = NativeSrc(a); f.buffer = s.buffer; f.loop = true; f.connect(m.dest); f.start(t, Math.max(0, D - (RIG.pos % D))); m.extra.push(f); RIG.alt = f;
  }
  function rigAttach(a) {
    const out = a.destination, n = rigBuild(a, out);
    RIG_OUT.set(a, out); RIG_N.set(a, n);
    Object.defineProperty(a, 'destination', { configurable: true, get: () => n.inp });
    // 記住正在播的試聽（超過 3 秒的才算，解鎖用的無聲片段不算）；放慢時 30 秒播不完、放快時會提早播完，所以讓它繞回開頭，停由播放器的計時管
    a.createBufferSource = () => {
      const s = NativeSrc(a), go = s.start.bind(s), con = s.connect.bind(s), halt = s.stop.bind(s), m = s.rig = { g: a.createGain(), dest: null, extra: [] };
      s.connect = (d, ...r) => { if (d && d.connect && !m.dest) { m.dest = d; con(m.g); m.g.connect(d); return d; } return con(d, ...r); };
      s.start = (...x) => {
        if (s.buffer && s.buffer.duration > 3) {
          RIG.ctx = a; RIG.n = n; RIG.src = s; RIG.alt = null; RIG.pos = 0; RIG.rms = bufferRms(s.buffer);
          if (RIG.wet) { s.loop = true; try { s.playbackRate.value = rigParams(RIG.e, RIG.rms).rate; } catch (_) {}
            if (RIG.rev && m.dest) { try { const r = NativeSrc(a); r.buffer = reversed(a, s.buffer); r.loop = true; r.playbackRate.value = s.playbackRate.value; m.g.gain.value = 0; r.connect(m.dest); r.start(); m.extra.push(r); RIG.alt = r; } catch (_) { m.g.gain.value = 1; } } }
          rigApply(.01);
        }
        return go(...x); };
      s.stop = (...x) => { for (const r of m.extra) { try { r.stop(...x); } catch (_) {} } if (RIG.src === s) { RIG.src = null; RIG.alt = null; } return halt(...x); };
      return s; };
    if (!RIG.ctx || RIG.ctx.state === 'closed') { RIG.ctx = a; RIG.n = n; RIG.src = null; } rigApply(.01);
  }
  if (NativeAC) {
    const Wrapped = function (o) { const a = arguments.length ? new NativeAC(o) : new NativeAC(); try { rigAttach(a); } catch (e) { console.warn('[tune-lab] 效果鏈接不上，照原聲播', e); } return a; };
    Wrapped.prototype = NativeAC.prototype;
    if (global.AudioContext) global.AudioContext = Wrapped; if (global.webkitAudioContext) global.webkitAudioContext = Wrapped;
  }

  // ── 狀態 ──────────────────────────────────────────────────────────
  const state = { p: { x: 25, y: 50, z: 50 }, spin: { x: 0, y: 0, z: 0 }, radio: false, seen: [], audioOn: true, holo: true, built: false, visible: false };
  let DATA = null, CARDS = null, N = 0, T = null, BR = null, NAMES = null;
  let previewCard = null, litIdx = -1, idleTimer = 0, lastTurn = 0;
  let scene, camera, renderer, controls, geo, col, base, sizeAttr, pmat, marker, PX, PY, PZ, THREE_OK = false;
  let el = {}; // DOM refs
  let WHEELS = {}, raf = 0;

  // ── 資料 ──────────────────────────────────────────────────────────
  let dataPromise = null;
  function loadData() {
    if (!dataPromise) {
      dataPromise = Promise.all([
        fetch(BASE + 'data/mood/card-moods.json').then(r => { if (!r.ok) throw new Error('情緒座標載入失敗'); return r.json(); }),
        cfg.loadCardPool(),
      ]).then(([moods, pool]) => {
        if (!Array.isArray(moods._h) || moods._h.length !== moods.cards.length) throw new Error('情緒座標檔格式不對');
        const byHash = new Map();
        moods._h.forEach((h, i) => { const m = moods.cards[i]; if (m) byHash.set(h, m); });
        return { moods, byHash, pool };
      }).catch(e => { dataPromise = null; throw e; });
    }
    return dataPromise;
  }

  function pOf(axis, v) { const b = BR[axis]; let lo = 0, hi = 100; while (lo < hi) { const m = (lo + hi) >> 1; if (b[m] < v) lo = m + 1; else hi = m; } let hi2 = lo; while (hi2 < 100 && b[hi2 + 1] === b[lo]) hi2++; return (lo + hi2) / 2; }
  const rawOf = (axis, p) => { p = Math.max(0, Math.min(100, p)); const i = Math.floor(p), f = p - i; const b = BR[axis]; return i >= 100 ? b[100] : b[i] + (b[i + 1] - b[i]) * f; };
  // 同一個原始值在百分位表上是一段平台（例如能量 3.0 佔 p42–49）；把同值的卡依固定亂數均勻鋪在這段平台上，
  // 轉輪子時才會一張接一張掃過去，而不是幾百張疊在同一點
  function pSpread(axis, v, u) { const b = BR[axis]; let lo = 0, hi = 100; while (lo < hi) { const m = (lo + hi) >> 1; if (b[m] < v) lo = m + 1; else hi = m; } let hi2 = lo; while (hi2 < 100 && b[hi2 + 1] === b[lo]) hi2++; const w = Math.max(1, hi2 - lo); return lo - 0.5 + (w + 1) * u; }
  const hashU = (i, m, k) => ((i * m) % k) / k;
  const cellOf = (x, y, z) => (x >= T.x ? (y >= T.y ? (z >= T.z ? 'boil' : 'charge') : (z >= T.z ? 'lift' : 'crisp')) : (y >= T.y ? (z >= T.z ? 'languid' : 'decay') : (z >= T.z ? 'calm' : 'still')));
  const target = () => ({ x: rawOf('x', state.p.x), y: rawOf('y', state.p.y), z: rawOf('z', state.p.z) });

  const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function buildCards({ moods, byHash, pool }) {
    DATA = moods; T = moods.thresholds; BR = moods.breaks; NAMES = moods.names;
    CARDS = [];
    // 頂級牌（殿堂／遺珠／異端）在卡池裡另放在 pool.apex，一般抽卡不碰；頻率選歌要全部都在星圖上
    // （2026-10-23 店主：A Love Supreme 不見了——917 張頂級牌從頻率選歌上線起就沒進來）
    const rows = [...pool.cards], seenId = new Set();
    for (const t of ['hall', 'pearl', 'heresy']) for (const [artist, album, genres, year, classic, obscurity, accessibility] of (pool.apex?.[t] || [])) rows.push({ artist, album, genres: genres || [], year: year || 0, tier: t, classic, obscurity, accessibility });
    for (const c of rows) {
      const h = fnv(idOf(c.artist, c.album)); if (seenId.has(h)) continue; seenId.add(h);
      const m = byHash.get(h);
      if (!m) continue;
      const i = CARDS.length;
      CARDS.push({ i, card: c, h, x: m[0], y: m[1], z: m[2], conf: m[3], cell: cellOf(m[0], m[1], m[2]),
        px: pSpread('x', m[0], hashU(i, 7919, 997)), py: pSpread('y', m[1], hashU(i, 104729, 991)), pz: pSpread('z', m[2], hashU(i, 1299709, 983)) });
    }
    N = CARDS.length;
    // 彩蛋（2026-10-28 店主：沈伯洋競選歌《台北順起來》）：接在卡池後面當第 N 張，所有「i < N」的迴圈（掃描、最近、FINE、抽卡）都碰不到它，
    // 只有搜尋找得到；星圖上也畫一顆（幾何陣列用 CARDS.length）。投影改橘色、邊框換成繞著跑的洋流飄帶，按「就這張」開 Apple Music
    // 2026-11-27 00:00（台北）起自動下架（店主）：不再放進 CARDS，搜尋也找不到
    if (Date.now() < EGG.until) { CELL_COLOR.egg = EGG.color; NAMES = Object.assign({}, NAMES, { egg: '洋流' });
    CARDS.push(Object.assign({ i: N, card: EGG.card, conf: 3, cell: 'egg', egg: true }, EGG.pos)); }
    computePass();
  }

  const EGG = {
    color: '#ff7a1a', until: Date.parse('2026-11-27T00:00:00+08:00'),
    card: { artist: '沈伯洋', album: '台北順起來', sub: '沈伯洋 × 吳蓓雅、周自從', alias: 'puma shen 洋流 順起來 吳蓓雅 周自從',
      coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/e8/2b/6b/e82b6b0f-862a-8b45-25d4-f42886afb7b9/4711548170006.png/600x600bb.png',
      previewUrl: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b9/79/a7/b979a719-c219-eb16-e2da-f52716662c63/mzaf_3746502855888154192.plus.aac.p.m4a',
      appleUrl: 'https://music.apple.com/tw/album/6825287656?i=6825288172', link: 'https://puma.taipei/heart-island' },
    pos: { x: 3.6, y: 0.2, z: 0.9, px: 80, py: 38, pz: 86 },
  };

  // ── 畫面 ──────────────────────────────────────────────────────────
  // 面板圖片與輪廓表網址帶版本：正式站圖片快取 4 小時，換圖不換網址的話手機會拿舊圖套新版面（2026-11-06 店主實機：骰子跑位）。換任何 tune/ 圖就把這個數字加一
  const AV = 72;
  const CSS = `
.tune-app{--pix:'DotGothic16','Space Mono',monospace;position:relative;display:grid;grid-template-columns:1fr;grid-template-rows:minmax(200px,1fr) auto;width:100%;max-width:720px;margin:0 auto;height:var(--tvh,100dvh);padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);background:#0b0c10;color:#e9e2c8;font-family:var(--pix);font-size:11px;letter-spacing:.04em;overflow:hidden}
/* 主畫面 App（standalone）：iOS 在狀態列下緣多一條毛玻璃，蓋住讀數與正在播放卡；只有這個模式再往下讓一截，瀏覽器不受影響 */
@media (display-mode:standalone){.tune-app{padding-top:calc(env(safe-area-inset-top,0px) + 22px)}}
/* 轉成橫向（手機側放、矮視窗）才左右並排 */
@media (orientation:landscape) and (max-height:600px) and (min-width:560px){.tune-app{grid-template-columns:minmax(0,1fr) clamp(300px,calc((var(--tvh,100dvh) - 24px) / 0.86),48vw);grid-template-rows:minmax(0,1fr);max-width:none}}
.tune-stage{position:relative;min-width:0;min-height:0;background:#060609;overflow:hidden}
.tune-stage canvas{display:block;width:100%;height:100%;touch-action:none}
.tune-stage .tune-hint{position:absolute;left:12px;bottom:10px;font-size:9px;letter-spacing:.14em;color:#777;pointer-events:none}
.tune-hud{position:absolute;z-index:6;left:10px;top:10px;display:flex;flex-direction:column;gap:6px;align-items:flex-start;max-width:55%}
.tune-readout{display:flex;gap:6px;align-items:center;padding:2px 6px;border:1px solid rgba(233,226,200,.2);background:rgba(10,12,9,.16);font-size:10px;line-height:1.3;font-variant-numeric:tabular-nums;white-space:nowrap}
.tune-readout b{color:var(--c);text-shadow:0 0 5px var(--c);font-weight:400;display:inline-block;min-width:2.9em;text-align:right}
.tune-readout span+span{border-left:1px solid rgba(233,226,200,.18);padding-left:6px}
.tune-spk,.tune-back{height:24px;padding:2px 6px;border:1px solid rgba(233,226,200,.2);background:rgba(10,12,9,.16);color:#e9e2c8;font-family:var(--pix);font-size:10px;cursor:pointer;display:inline-flex;align-items:center;gap:4px}
.tune-spk{width:24px;padding:2px}
.tune-back{width:24px;padding:0;justify-content:center;font-size:14px;line-height:1}
.tune-spk svg{display:block}.tune-spk .b{fill:#e9e2c8}.tune-spk .w{fill:#ffd166}.tune-spk .o{fill:#ff6a3d;display:none}
.tune-spk[aria-pressed="false"] .w{display:none}.tune-spk[aria-pressed="false"] .o{display:block}.tune-spk[aria-pressed="false"] .b{fill:#8d9478}
.tune-now{position:absolute;right:10px;top:10px;display:flex;align-items:center;gap:8px;max-width:min(240px,calc(100% - 20px));padding:4px 8px 4px 4px;border:1px solid rgba(233,226,200,.2);background:rgba(10,12,9,.16);color:#e9e2c8;font-family:var(--pix);font-size:11px;text-align:left;cursor:pointer}
.tune-now:hover{border-color:#ffd166;background:rgba(10,12,9,.4)}
.tune-now img,.tune-now .ph{width:34px;height:34px;object-fit:cover;background:rgba(27,30,24,.4);flex:none;display:grid;place-items:center;color:#6a7058;font-size:11px;opacity:.85}
.tune-now .t{min-width:0;display:grid;gap:0}
.tune-now .a{font-size:9px;color:#b5bb9f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tune-now .b{font-size:11px;line-height:1.3;color:#fff3c8;text-shadow:0 0 6px rgba(255,220,150,.5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tune-now .c{display:inline-flex;align-items:center;gap:4px;font-size:9px;letter-spacing:.08em;color:var(--cc);text-shadow:0 0 5px var(--cc);white-space:nowrap;min-width:0}
.tune-now .c i{width:5px;height:5px;background:var(--cc);box-shadow:0 0 5px var(--cc)}
.tune-now .np{display:inline-flex;align-items:center;gap:3px;font-size:8px;color:#9aa088;margin-left:6px;text-shadow:none;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:110px}
.tune-now .np.on{color:#ffd166}
.tune-now .np i{display:inline-block;width:3px;height:8px;background:#ff6a3d;animation:tuneEq .6s steps(3) infinite alternate}
.tune-now .np i:nth-child(2){animation-delay:.2s}.tune-now .np i:nth-child(3){animation-delay:.4s}
@keyframes tuneEq{from{transform:scaleY(.3)}to{transform:scaleY(1)}}
.tune-now .dot{width:5px;height:5px;background:#ff4d3d;box-shadow:0 0 6px #ff4d3d;animation:tuneBlink .9s steps(2) infinite;flex:none;align-self:flex-start}
@keyframes tuneBlink{50%{opacity:.15}}
/* 懸浮封面（2026-10-26 店主）：停下來試聽時，封面投影成一片浮在星圖下緣、面板正上方的彩色全像玻璃板
   （店主附圖：發光細框、HUD 角標、玻璃反光），板上標頻率格與試聽狀態，盤名、藝人名在板子裡、封面下面。
   大小跟著星圖區（container query 的 cqh／cqw）一起縮放；直放時板子下緣只壓過面板上緣 6px（2026-10-26 店主截圖定的高度，原本壓 17% 星圖高），
   橫放（面板在右邊）就收在星圖裡。板子只有上半（標頭＋封面）吃指標事件、用來拖曳，下半壓在搜尋列上不擋點擊；搜尋框有焦點時板子收起來。
   投影源是星圖裡那顆專輯星（2026-10-26 店主）：板子從星星飛出來長大、轉動時縮回星星。投影光照店主附圖做成柔光，不畫硬邊：
   星星一團光暈＋一圈斷續光環、上百條極細光絲往板子方向扇開並伸出板子外緣、柔和光錐（不要噴發的光點，2026-10-26 店主）（.tune-holo-fx，2D canvas，
   lighter 疊加，跟著星圖 render loop 每格畫）。光在板子後面，同一套光連續變化：星星在旁邊是扇形光束，滑到板子後面就只剩板緣柔光與伸出板緣的短光絲（不噴到螢幕邊）。
   直放板子寬 52cqw，開機時貼到星星的另一側，星圖同時整片橫移讓星星落在板子旁的空位，光源與光束才露得出來。 */
.tune-stage{container-type:size}
.tune-holo.on:not(.lift) .tune-holo-hd,.tune-holo.on:not(.lift) .tune-holo-cv{pointer-events:auto;cursor:grab;touch-action:none}.tune-holo.dragging .tune-holo-hd,.tune-holo.dragging .tune-holo-cv{cursor:grabbing}
.tune-now,.tune-stage .tune-hint{transition:opacity .25s}.tune-now.is-tucked,.tune-stage .tune-hint.is-tucked{opacity:0;pointer-events:none}
.tune-holo{position:absolute;left:50%;bottom:6px;z-index:5;width:150px;width:min(calc(100cqh - 132px),66cqw);transform:translate(calc(-50% + var(--fx,0px)),var(--fy,0px));pointer-events:none;--rgb:94,230,240;--cc:rgb(var(--rgb))}
@media (orientation:portrait),(min-height:601px),(max-width:559px){.tune-stage{overflow:visible}.tune-holo{width:min(calc(73cqh - 32px),52cqw);bottom:-6px}}
.tune-holo.lift{visibility:hidden}
.tune-holo .fl{animation:tuneHoloFloat 5.2s ease-in-out infinite}
.tune-holo .pw{position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(var(--dx,0px),var(--dy,0px)) scale(.04);opacity:0;transition:transform .24s ease-in,opacity .2s ease-in .06s}
.tune-holo.on .pw{transform:none;opacity:1;transition:none;animation:tuneHoloOn .6s cubic-bezier(.16,1,.3,1) both}
/* 收起：拿掉 .on 的同時換上 .closing 跑縮回星星的動畫（2026-10-27 店主：有彈出、沒有縮回）。
   只靠 transition 不行：.on 的開機動畫一拿掉，瀏覽器就直接跳到隱藏狀態，不會從動畫的最後一格起算過渡 */
.tune-holo.closing .pw{animation:tuneHoloOff .32s cubic-bezier(.55,0,.9,.45) both}
.tune-holo-scr{position:relative;width:100%;padding:5px 6px 6px;border:1px solid rgba(var(--rgb),.75);border-radius:9px;background:linear-gradient(165deg,rgba(var(--rgb),.2),rgba(var(--rgb),.05) 55%,rgba(var(--rgb),.14)),rgba(6,8,10,.7);box-shadow:0 0 8px rgba(var(--rgb),.55),0 0 26px rgba(var(--rgb),.28),0 22px 34px rgba(0,0,0,.5),inset 0 0 14px rgba(var(--rgb),.22)}
.tune-holo-scr .cn{position:absolute;width:9px;height:9px;border:0 solid var(--cc);filter:drop-shadow(0 0 3px var(--cc))}
.tune-holo-scr .cn:nth-child(1){left:-4px;top:-4px;border-width:2px 0 0 2px}.tune-holo-scr .cn:nth-child(2){right:-4px;top:-4px;border-width:2px 2px 0 0}
.tune-holo-scr .cn:nth-child(3){left:-4px;bottom:-4px;border-width:0 0 2px 2px}.tune-holo-scr .cn:nth-child(4){right:-4px;bottom:-4px;border-width:0 2px 2px 0}
.tune-holo-hd,.tune-holo-ft{display:flex;align-items:center;justify-content:space-between;gap:6px;font-family:var(--pix);font-size:9px;line-height:1;letter-spacing:.06em;white-space:nowrap;color:#fff;text-shadow:0 0 1px #000,0 0 4px var(--cc)}
.tune-holo-hd{padding:0 1px 5px;margin-bottom:5px;border-bottom:1px solid rgba(var(--rgb),.35)}
.tune-holo-hd .c{display:inline-flex;align-items:center;gap:4px;font-size:10px;letter-spacing:.12em;color:var(--cc);text-shadow:0 0 1px #000,0 0 6px var(--cc)}
.tune-holo-hd .c em{font-style:normal}.tune-holo-hd .c i{width:6px;height:6px;background:var(--cc);box-shadow:0 0 6px var(--cc)}
.tune-holo-hd .np{display:inline-flex;align-items:center;gap:2px;min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:8px;color:rgba(255,255,255,.7);text-shadow:none}
.tune-holo-hd .np i{display:inline-block;width:3px;height:8px;background:var(--cc);box-shadow:0 0 4px var(--cc);animation:tuneEq .6s steps(3) infinite alternate}
.tune-holo-hd .np i:nth-child(2){animation-delay:.2s}.tune-holo-hd .np i:nth-child(3){animation-delay:.4s}
.tune-holo-cv{position:relative;aspect-ratio:1;border-radius:4px;overflow:hidden;box-shadow:0 0 0 1px rgba(var(--rgb),.45)}
/* 訊號不穩（2026-10-26 店主：拿掉斜向反光那一下閃，改成訊號不穩）：每 7 秒左右，封面突然橫向錯位、紅藍分色、
   一條雜訊帶跳過去，兩下抽動各約 0.07 秒就恢復；steps(1) 讓每一格是硬切，不做亮度變化（不閃） */
.tune-holo-cv img{display:block;width:100%;height:100%;object-fit:cover;opacity:.74;animation:tuneHoloGlitch 7s steps(1) infinite}
.tune-holo-cv img,.tune-holo-cv .ph{will-change:transform}
.tune-holo-cv .ph{position:absolute;inset:0;animation:tuneHoloGlitch 7s steps(1) infinite;display:grid;place-content:center;justify-items:center;gap:6px;font-family:var(--pix);font-size:11px;letter-spacing:.2em;color:var(--cc);text-shadow:0 0 10px var(--cc);background:rgba(var(--rgb),.08)}
.tune-holo-cv::before{content:"";position:absolute;inset:0;z-index:1;background:repeating-linear-gradient(180deg,rgba(var(--rgb),.13) 0 1px,transparent 1px 4px);mix-blend-mode:screen}
.tune-holo-cv::after{content:"";position:absolute;inset:0;z-index:2;box-shadow:inset 0 0 14px rgba(var(--rgb),.55);background:repeating-linear-gradient(90deg,rgba(255,255,255,.22) 0 2px,transparent 2px 5px,rgba(var(--rgb),.3) 5px 6px,transparent 6px 9px) 0 -50%/100% 9% no-repeat,repeating-linear-gradient(90deg,rgba(255,255,255,.14) 0 1px,transparent 1px 4px) 0 -50%/100% 4% no-repeat;animation:tuneHoloTear 7s steps(1) infinite}
.tune-holo-ft{padding:5px 1px 0;font-size:8px;color:rgba(255,255,255,.75)}
.tune-holo-ft .bars{display:inline-flex;align-items:flex-end;gap:1px;height:7px}
.tune-holo-ft .bars i{width:2px;background:var(--cc);box-shadow:0 0 3px var(--cc)}
.tune-holo-t{display:grid;justify-items:center;gap:2px;width:100%;margin-top:6px;text-align:center;font-family:var(--pix);line-height:1.25}
.tune-holo-t b,.tune-holo-t span{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tune-holo-t b{font-weight:400;font-size:14px;font-size:clamp(13px,4.6cqh,18px);color:#f4fbff;text-shadow:0 0 2px #000,0 0 4px #000,0 0 6px var(--cc),0 0 14px var(--cc)}
.tune-holo-t span{font-size:11px;font-size:clamp(11px,3.6cqh,14px);letter-spacing:.08em;color:var(--cc);text-shadow:0 0 2px #000,0 0 4px #000,0 0 7px var(--cc)}
.tune-stage canvas.tune-boat-front{position:absolute;left:0;top:0;width:160px;height:160px;z-index:5;pointer-events:none}
.tune-holo-fx{position:absolute;left:0;top:0;width:100%;height:calc(100% + 30cqh);z-index:4;pointer-events:none}
@keyframes tuneHoloFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
/* 彩蛋：洋流飄帶邊框（店主附實物與設計稿：5cm 寬橘帶，上下橘邊印一排小字，中間白條，粗黑「洋流」大字壓過白條、上下吃進橘邊），繞著板子一直跑 */
.tune-holo-rib{position:absolute;left:-14px;top:-14px;width:calc(100% + 28px);height:calc(100% + 28px);overflow:visible;pointer-events:none;display:none;z-index:3;filter:drop-shadow(0 0 6px rgba(var(--rgb),.55))}
.tune-holo.egg .tune-holo-rib{display:block}
.tune-holo.egg .tune-holo-scr{border-color:transparent}
.tune-holo.egg .tune-holo-scr .cn{display:none}
.tune-holo-rib path{fill:none}
.tune-holo-rib .band{stroke:#ff5a14;stroke-width:18}
.tune-holo-rib .tick{stroke:rgba(22,18,15,.62);stroke-width:17}
.tune-holo-rib .mask{stroke:#ff5a14;stroke-width:12.5}
.tune-holo-rib .core{stroke:#fbf7f0;stroke-width:7}
.tune-holo-rib text{font-family:'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;font-weight:800;font-size:11.5px;fill:#111;text-anchor:middle;dominant-baseline:central}
@keyframes tuneHoloOff{0%{transform:none;opacity:1}70%{opacity:1}100%{transform:translate(var(--dx,0px),var(--dy,0px)) scale(.04);opacity:0}}
@keyframes tuneHoloOn{0%{transform:translate(var(--dx,0px),var(--dy,0px)) scale(.04);opacity:0}18%{opacity:1}100%{transform:none}}
@keyframes tuneHoloGlitch{0%,100%{transform:none;filter:none}
86%{transform:translateX(-5px) skewX(-7deg);filter:drop-shadow(3px 0 rgba(255,40,90,.75)) drop-shadow(-3px 0 rgba(40,230,255,.75))}
87%{transform:translateX(6px) scaleY(1.02);filter:drop-shadow(-3px 0 rgba(255,40,90,.75)) drop-shadow(3px 0 rgba(40,230,255,.75))}
88%{transform:none;filter:none}
93%{transform:translate(-3px,1px) skewX(4deg);filter:drop-shadow(2px 0 rgba(255,40,90,.6)) drop-shadow(-2px 0 rgba(40,230,255,.6))}
94%{transform:none;filter:none}}
@keyframes tuneHoloTear{0%,100%{background-position:0 -50%,0 -50%}86%{background-position:0 28%,0 36%}87%{background-position:0 64%,0 58%}88%{background-position:0 -50%,0 -50%}93%{background-position:0 82%,0 79%}94%{background-position:0 -50%,0 -50%}}
@media (prefers-reduced-motion:reduce){.tune-holo .fl,.tune-holo-cv::after,.tune-holo-cv img,.tune-holo-cv .ph{animation:none}}
.tune-hbtn{width:24px;padding:2px;justify-content:center}
.tune-hbtn svg{display:block}.tune-hbtn .f{fill:#e9e2c8}.tune-hbtn .s{fill:#5ee6f0}.tune-hbtn .k{fill:#0b0c10}
.tune-hbtn[aria-pressed="false"] .f{fill:#8d9478}.tune-hbtn[aria-pressed="false"] .s{fill:#2b2f2a}
/* 只看我的唱片櫃（v5 第六項第一期）：唱片架＋三片唱片；開著唱片金色，讀唱片櫃中唱片閃 */
.tune-mine .m{fill:#ffd166}.tune-mine[aria-pressed="false"] .m{fill:#4a4f44}.tune-mine.busy .m{fill:#ffd166;animation:tuneBlink .9s steps(2) infinite}
.tune-msg{position:absolute;inset:0;display:grid;place-items:center;color:#9aa088;font-size:12px;text-align:center;padding:20px;line-height:1.8}
.tune-app [hidden],#tuneApp[hidden],#tuneResultWrap[hidden]{display:none!important}
.tune-panel{position:relative;min-width:0;min-height:0;display:grid;place-items:end center;padding:10px 10px 0;background:#2c3037 repeating-linear-gradient(135deg,rgba(255,255,255,.025) 0 2px,transparent 2px 9px);border-top:2px solid #14161a;overflow:hidden}
@media (orientation:landscape) and (max-height:600px) and (min-width:560px){.tune-panel{border-top:0;border-left:2px solid #14161a;padding:12px}}
/* 主機是一整塊像素面板（2026-10-23 店主：「下面的面板整合起來變成一個像素面板」，拿掉最下面的抽屜讓星圖長大）：
   tune/panel-all.png 由 scripts/build-tune-panel.py 從原稿拼成，下列活件位置都是那支腳本印出來的百分比。
   整台高 ≈ 0.98 倍寬，依視窗高度反推寬度，一定塞進一個畫面 */
.tune-console{position:relative;width:min(100%,600px,calc((var(--tvh,100dvh) - 340px) / 0.99));aspect-ratio:1438/1413;background:url(${BASE}tune/panel-all.png?v=${AV}) 0 0/100% 100% no-repeat;image-rendering:pixelated;container-type:inline-size;user-select:none}
@media (orientation:landscape) and (max-height:600px) and (min-width:560px){.tune-console{width:min(100%,calc((var(--tvh,100dvh) - 24px) / 0.99))}}
/* 手機直放：面板放大塞滿寬度（2026-10-23 店主：左右空位太多），星圖讓出高度。
   高度一律用 --tvh（JS 記下的視窗高，打字時鍵盤彈出不更新）：不然 100dvh 跟著鍵盤縮、直式被判成橫式，整台版面會跳成左右並排 */
@media (max-width:520px){.tune-console{width:min(100%,calc((var(--tvh,100dvh) - 220px) / 0.99))}.tune-panel{padding:6px 6px 0}}
.tune-console .abs{position:absolute}
/* 2026-11-06 面板第二版（店主：中間滾筒、下面轉輪各縮一半，挪出位置放類別／等級／分級篩選；就這張拆成「就這張」「隨機」兩顆）。
   全部是畫在 tune/panel-all.png 上的像素零件（scripts/tune-panel-v2/ 產生），HTML 只疊字與點擊範圍，不用 CSS 畫漸層、陰影、光暈 */
.tune-key{background:transparent center/100% 100% no-repeat;image-rendering:pixelated;border:0;padding:0;cursor:pointer;font-family:var(--pix);color:#2a1e07;display:grid;place-items:center}
.tune-key:active,.tune-key.is-pressed{transform:translateY(.385cqw)}
.tune-key[disabled]{opacity:.55;cursor:default}
.tune-key:focus-visible{outline:2px solid #ffd166;outline-offset:1px}
/* 兩顆鍵只有像素圖示、不疊字（2026-11-06 店主：「就這張」字溢出、「隨機只需要留骰子」「就這張也要有一個圖示」）：就這張＝黑膠、隨機＝骰子 */
.tune-draw{left:79.903%;top:12.597%;width:11.683%;height:11.323%;background-image:url(${BASE}tune/key-draw.png?v=${AV})}
.tune-rand{left:79.903%;top:24.699%;width:11.683%;height:11.323%;background-image:url(${BASE}tune/key-rand.png?v=${AV})}
.tune-drum{position:absolute;overflow:hidden;background:transparent;top:24.204%;width:7.789%;height:10.262%}
#tuneDx{left:14.951%}#tuneDy{left:23.992%}#tuneDz{left:33.032%}#tuneDcell{left:42.072%;width:18.776%}
.tune-drum .strip{transition:transform .5s cubic-bezier(.25,.9,.3,1.08)}
.tune-drum span{display:block;height:6.259cqw;line-height:6.259cqw;text-align:center;font-family:var(--pix);font-size:4.2cqw;color:var(--w,#e9e2c8);white-space:nowrap}
.tune-drum.wide span{font-size:3.5cqw;letter-spacing:.2em;padding-left:.2em}
.tune-drum::after{content:"";position:absolute;inset:0;background:url(${BASE}tune/drum-shade-145.png?v=${AV}) 0 0/100% 100% no-repeat;image-rendering:pixelated;pointer-events:none}
.tune-sw{left:64.047%;top:17.268%;width:14.117%;height:18.754%;background:transparent;border:0;cursor:pointer;padding:0}
.tune-sw:focus-visible{outline:2px solid #ffd166;outline-offset:-2px}
.tune-swlab{left:71.975%;width:6.189%;height:2.548%;display:flex;align-items:center;font-family:var(--pix);font-size:2.2cqw;color:#8d9478;pointer-events:none;white-space:nowrap}
.tune-swlab.top{top:17.268%}.tune-swlab.bot{top:33.475%}
.tune-swlab.on{color:#ffd34d}
.tune-led{left:69.611%;width:1.808%;height:1.132%;background:url(${BASE}tune/led-off.png?v=${AV}) 0 0/100% 100% no-repeat;image-rendering:pixelated;pointer-events:none}
.tune-led.top{top:17.976%}.tune-led.bot{top:34.183%}
.tune-led.on{background-image:url(${BASE}tune/led-on.png?v=${AV})}
/* SCAN／RADIO 撥桿：原稿槽位上疊三格（上｜中｜下），撥的時候走一格中間 */
.tune-lever{left:68.498%;top:21.798%;width:4.103%;height:9.696%;background:url(${BASE}tune/switch.png?v=${AV}) 0 0/300% 100% no-repeat;image-rendering:pixelated;pointer-events:none}
.tune-lever[data-pos="mid"]{background-position:50% 0}.tune-lever[data-pos="down"]{background-position:100% 0}
/* 篩選滾筒：上下拖、點上半／下半、滾輪、方向鍵切換，選項繞一圈；不開任何視窗 */
.tune-fplate{top:38.783%;height:4.317%;display:flex;align-items:center;justify-content:center;gap:.5em;font-family:var(--pix);font-size:2.2cqw;color:#2a1e07;white-space:nowrap;pointer-events:none}
.tune-fplate small{font-size:.9em;letter-spacing:.06em}
.tune-fplate[data-k="genre"]{left:12.517%;width:14.395%}.tune-fplate[data-k="sub"]{left:28.303%;width:19.333%}.tune-fplate[data-k="grade"]{left:49.096%;width:14.326%}
.tune-fled{top:44.232%;width:2.364%;height:1.557%;background:url(${BASE}tune/led-off.png?v=${AV}) 0 0/100% 100% no-repeat;image-rendering:pixelated;pointer-events:none}
.tune-fled.on{background-image:url(${BASE}tune/led-on.png?v=${AV})}
.tune-fled[data-k="genre"]{left:18.498%}.tune-fled[data-k="sub"]{left:36.787%}.tune-fled[data-k="grade"]{left:55.076%}
.tune-flt{top:38.783%;height:19.604%;cursor:ns-resize;touch-action:none;outline:0}
.tune-flt[data-k="genre"]{left:12.378%;width:14.673%}.tune-flt[data-k="sub"]{left:28.164%;width:19.611%}.tune-flt[data-k="grade"]{left:48.957%;width:14.604%}
.tune-flt:focus-visible .fdrum{outline:2px solid #ffd166;outline-offset:-2px}
.tune-flt .fdrum{position:absolute;left:0;right:0;top:40.793%;height:45.486%;overflow:hidden;pointer-events:none}
.tune-flt .fdrum::after{content:"";position:absolute;inset:0;background:url(${BASE}tune/drum-shade-126.png?v=${AV}) 0 0/100% 100% no-repeat;image-rendering:pixelated}
.tune-flt .strip{will-change:transform}
.tune-flt .strip.anim{transition:transform .22s cubic-bezier(.25,.9,.3,1.08)}
.tune-flt span{display:block;height:4.8cqw;line-height:4.8cqw;text-align:center;font-family:var(--pix);font-size:3.27cqw;color:#8d9478;white-space:nowrap}
.tune-flt[data-k="grade"] span{font-size:2.9cqw}   /* 等級搬到右邊窄滾筒：「經典4★+」要留邊 */
.tune-flt svg.st{display:inline-block;width:.78em;height:.78em;margin:0 .04em;vertical-align:-.04em}
.tune-flt span .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.tune-flt span.sel{color:#ffd34d}.tune-flt span.sel.all{color:#e9e2c8}
/* 符合張數：水表式五顆數字滾輪（2026-11-07 店主：不要中文，數字切換時滾輪快速轉到下一個數字）；滾筒與指標畫在 panel-all.png 上 */
.tune-lcd{left:68.15%;top:39.207%;width:21.558%;height:8.563%;pointer-events:none}
.tune-odo{position:absolute;top:9.097%;height:81.817%;width:16.128%;overflow:hidden}
.tune-odo:nth-child(1){left:5.483%}.tune-odo:nth-child(2){left:23.226%}.tune-odo:nth-child(3){left:41.29%;width:15.81%}.tune-odo:nth-child(4){left:59.031%}.tune-odo:nth-child(5){left:76.774%}
.tune-odo::after{content:"";position:absolute;inset:0;background:url(${BASE}tune/drum-shade-99.png?v=${AV}) 0 0/100% 100% no-repeat;image-rendering:pixelated}
/* 彩蛋拉霸（2026-11-20 店主）：轉到台北順起來，三組顯示器各蓋一條拉霸字條快轉，依序停在「回家 ▶ 投票／11/28／▶ 戒慎恐懼 ◀」；明暗罩（::after）照樣蓋在上面 */
.slotting>.strip{visibility:hidden}
.tune-slot{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.tune-slot .ss{position:absolute;left:0;right:0;top:50%;margin-top:calc(var(--rh) / -2)}
.tune-console .tune-slot .ss>span{display:block;height:var(--rh);line-height:var(--rh);text-align:center;white-space:nowrap;font-family:var(--pix);font-size:inherit;color:inherit;letter-spacing:inherit;padding:0 0 0 var(--pl,0)}
.tune-console .tune-slot .ss>span{opacity:.7}.tune-console .tune-slot .ss>span:nth-last-child(2){opacity:1}
.tune-odo .strip{will-change:transform}
.tune-odo span{display:block;height:5.2cqw;line-height:5.2cqw;text-align:center;font-family:var(--pix);font-size:4.4cqw;color:#e9e2c8}
.tune-lcd.zero span{color:#ff7a6b}
.tune-all{left:67.803%;top:49.328%;width:22.323%;height:9.059%;background-image:url(${BASE}tune/key-all.png?v=${AV});color:#8d9478;font-size:3.6cqw;line-height:1.15;text-align:center;padding-top:.6cqw}
.tune-all small{display:block;font-size:2.2cqw;letter-spacing:.08em}
.tune-all.on{color:#e9e2c8}
/* 轉輪：點擊範圍放大到整欄（含名牌與刻度），手指好抓。2026-11-07 店主：輪子往上擴充、篩選排縮小（輪子 190 → 288 列） */
.tune-wheel{background:transparent;overflow:hidden;top:67.516%;height:25.902%;pointer-events:none}
.tune-wheel canvas{display:block;width:100%;height:100%;image-rendering:pixelated}
.tune-wheel[data-axis="x"]{left:15.577%;width:12.656%}.tune-wheel[data-axis="y"]{left:44.784%;width:12.239%}.tune-wheel[data-axis="z"]{left:73.713%;width:12.239%}
.tune-wcol{top:66.171%;height:27.955%;cursor:ns-resize;touch-action:none;background:transparent}
.tune-wcol[data-axis="x"]{left:7.789%;width:27.538%}.tune-wcol[data-axis="y"]{left:36.231%;width:27.747%}.tune-wcol[data-axis="z"]{left:64.882%;width:27.33%}
.tune-wcol:focus-visible{outline:2px solid #ffd166;outline-offset:-2px}
/* 搜尋列：名牌、液晶、黃銅鍵畫在面板上，文字、輸入框、按鍵疊 HTML */
.tune-search-plate{left:8.971%;top:4.388%;width:16.481%;height:5.025%;display:flex;align-items:center;justify-content:center;gap:.35em;font-family:'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;font-weight:700;font-size:2.1cqw;letter-spacing:.04em;color:#2a1e07;white-space:nowrap;pointer-events:none}
.tune-search-plate small{font-family:system-ui,sans-serif;font-weight:500;font-size:.82em;letter-spacing:.06em}
.tune-search-in{left:27.051%;top:4.742%;width:54.59%;height:4.317%;margin:0;padding:0 1.4cqw;border:0;border-radius:0;outline:0;background:transparent;-webkit-appearance:none;appearance:none;font-family:var(--pix);font-size:16px;line-height:1;color:#ffd34d;text-shadow:0 0 6px rgba(255,211,77,.55);caret-color:#ffd34d}
.tune-search-in::placeholder{color:#6d6440;text-shadow:none;opacity:1}
.tune-search-in::-webkit-search-cancel-button{display:none}
.tune-search-in:focus{box-shadow:inset 0 0 0 2px rgba(255,211,77,.28)}
.tune-search-go{left:83.171%;top:3.963%;width:7.719%;height:5.874%;padding:0;border:0;background:transparent;cursor:pointer}
.tune-search-go:active{background:rgba(42,30,7,.22)}
.tune-search-go:focus-visible{outline:2px solid #ffd166;outline-offset:1px}
.tune-sugg{position:absolute;left:8px;right:8px;bottom:8px;z-index:6;max-height:min(62%,330px);overflow:auto;background:rgba(7,8,7,.95);border:1px solid rgba(233,226,200,.28);box-shadow:0 0 0 1px #000;font-family:var(--pix)}
.tune-sg{display:grid;grid-template-columns:30px minmax(0,1fr);gap:0 8px;align-items:center;width:100%;padding:5px 8px 5px 5px;border:0;border-bottom:1px solid rgba(233,226,200,.08);background:transparent;color:#e9e2c8;font-family:var(--pix);text-align:left;cursor:pointer}
.tune-sg img,.tune-sg .ph{grid-row:span 2;width:30px;height:30px;object-fit:cover;background:#15171a;border-left:3px solid var(--cc)}
.tune-sg .a{font-size:9px;color:#9aa088;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tune-sg .b{font-size:12px;color:#fff3c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tune-sg[aria-selected="true"],.tune-sg:hover{background:rgba(255,211,77,.12)}
.tune-sg[aria-selected="true"] .b{color:#ffd34d;text-shadow:0 0 5px rgba(255,211,77,.5)}
.tune-sugg .none{padding:10px;font-size:11px;color:#8d9478}
/* ══ 試用版：修歌（2026-12-22）══ */
.tune-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
/* 連按兩下不要放大畫面、長按不要選到面板上的字或叫出存圖選單（搜尋框照常可以選字） */
.tune-app{touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.tune-search-in{-webkit-user-select:text;user-select:text}.tune-sw{touch-action:none}
.tune-swlab.mid{left:74.35%;width:auto;top:25.38%;font-size:1.75cqw}.tune-swlab:not(.on){color:#b3baa0}
/* 液晶：11 個字在小手機也放得下、下緣不切掉；輸入的字維持 16px（再小 iPhone 會自己放大畫面） */
.tune-app.fix .tune-search-in{top:3.9%;height:6%}.tune-app.fix .tune-search-in:not(:focus){pointer-events:none}.tune-app.fix .tune-search-in::placeholder{color:#ffd34d;font-size:min(16px,4.15cqw);text-shadow:none}
.tune-app.fix #tuneHoloBtn,.tune-app.fix .tune-now{display:none}
/* 面板上的字與按鍵：不加光暈，只用硬切的明暗 */
.tune-console .tune-reel .ss>span,.tune-console .tune-reel .ss>span:nth-last-child(2){opacity:.6;color:#8d9478}
.tune-console .tune-reel.hit .ss>span.h{opacity:1;color:#ffd34d}
.tune-reel .ss{will-change:transform}
.tune-key.cue,.tune-app.fix .tune-all.cue{animation:tuneCue .84s steps(1) infinite}
.tune-rand.cue{animation-delay:.42s}
@keyframes tuneCue{0%,49%{filter:none}50%,100%{filter:brightness(1.3)}}
.tune-console.jack .tune-fled{animation:tuneJack .24s steps(1) 8}
.tune-console.jack .tune-fled[data-k="sub"]{animation-delay:.08s}.tune-console.jack .tune-fled[data-k="grade"]{animation-delay:.16s}
@keyframes tuneJack{0%,49%{background-image:url(${BASE}tune/led-on.png?v=${AV})}50%,100%{background-image:url(${BASE}tune/led-off.png?v=${AV})}}
/* 輪子旁邊那盞燈（箭頭＋刻度正中那格）：沒修好是熄的，修好一顆亮一顆。貼片是面板原圖同一塊去掉亮光（scripts/tune-panel-v2/lab-lamps.py），只有變掉的像素不透明 */
.tune-wlamp{display:none;top:76.433%;width:9.736%;height:7.360%;background-image:url(${BASE}tune/lab-lamps.png?v=${AV});background-size:300% 100%;image-rendering:pixelated;pointer-events:none}
.tune-app.fix .tune-wlamp{display:block}.tune-app.fix .tune-wlamp.on{display:none}
/* 撥輪子選方向時，把要去的那一頭（躁／靜、重／輕、暖／冷）框起來閃；扳到底閃得快、底也亮起來 */
.tune-end{display:none;width:6.4%;height:7.1%;border:.6cqw solid #ffb54d;pointer-events:none;animation:tuneBlink .36s steps(2) infinite}
.tune-app.fix .tune-end.hi,.tune-app.fix .tune-end.lo{display:block}.tune-end.hi{top:67.75%}.tune-end.lo{top:85.2%}.tune-end.far{animation-duration:.14s;background:rgba(255,181,77,.32)}
.tune-end[data-axis="x"]{left:9.1%}.tune-end[data-axis="y"]{left:37.6%}.tune-end[data-axis="z"]{left:66.1%}
.tune-end.lo[data-axis="x"]{border-color:#9ad0d0}.tune-end.lo.far[data-axis="x"]{background:rgba(154,208,208,.32)}
.tune-end[data-axis="y"]{border-color:#9be08a}.tune-end.far[data-axis="y"]{background:rgba(155,224,138,.3)}.tune-end[data-axis="z"]{border-color:#ff7a7a}.tune-end.far[data-axis="z"]{background:rgba(255,122,122,.3)}
.tune-wlamp[data-axis="x"]{left:25.591%;background-position:0 0}.tune-wlamp[data-axis="y"]{left:53.964%;background-position:50% 0}.tune-wlamp[data-axis="z"]{left:82.754%;background-position:100% 0}
/* 大牌出來前那一下：整台機器熄燈 */
.tune-app.hush::after{content:"";position:absolute;inset:0;z-index:50;background:#000;opacity:.74;pointer-events:none}
/* 右邊那一欄：三支真空管、五格袋子 */
.tune-bag{position:absolute;z-index:5;right:8px;top:8px;display:none;flex-direction:column;align-items:flex-end;gap:4px;transition:opacity .2s}
.tune-app.fix .tune-bag{display:flex}.tune-bag.hide{opacity:0;visibility:hidden;pointer-events:none}
.tune-tubes{display:flex;gap:4px;height:24px;margin-bottom:1px}
.tune-tubes svg{display:block;width:14px;height:22px}
.tune-tubes .g{fill:#a9b08f}.tune-tubes .f{fill:#ff8a2b}.tune-tubes .p{fill:#ffe08a}.tune-tubes .b{fill:#7a5f3c}.tune-tubes .s{fill:#c9b98c}
.tune-tubes .off .g{fill:#4a4f44}.tune-tubes .off .f{fill:#1d1f1a}.tune-tubes .off .p{fill:#2c2e27}.tune-tubes .off .b{fill:#3a3228}.tune-tubes .off .s{fill:#4a4438}
.tune-tubes .pop{animation:tunePop .5s steps(1)}
@keyframes tunePop{0%,30%,60%{filter:brightness(3)}15%,45%,75%{filter:none}}
.tune-bagc{position:relative;display:block;width:34px;width:min(34px,calc((100cqh - 66px) / 5));aspect-ratio:1;padding:0;border:1px solid rgba(233,226,200,.44);background:rgba(10,12,9,.6);cursor:pointer}
.tune-bagc::before{content:"";position:absolute;inset:0;margin:auto;width:4px;height:4px;background:rgba(233,226,200,.4)}
.tune-bagc img,.tune-bagc canvas{position:relative;display:block;width:100%;height:100%;object-fit:cover}
.tune-bagc[disabled]{cursor:default}
.tune-bagc.cue{border-color:#ffd34d;animation:tuneCue .5s steps(1) infinite}.tune-bagc.cue::after{content:"";position:absolute;inset:-2px -8px -2px -14px}   /* 換格時可以點的範圍往兩邊撐開 */
.tune-bagc.in{border-color:#fff}.tune-bagc.old img,.tune-bagc.old canvas{filter:grayscale(1) brightness(.42)}
.tune-bagc:focus-visible{outline:2px solid #ffd166;outline-offset:1px}
.tune-fly{position:fixed;z-index:60;object-fit:cover;transform-origin:0 0;transition:transform .42s cubic-bezier(.45,-.15,.7,1);pointer-events:none}
/* 板子：壞封面、剩多少歌、收工拼貼 */
.tune-bk{display:block;width:100%;height:100%;image-rendering:pixelated}
.tune-app.fix .tune-holo-cv img{animation:none;opacity:1}
.tune-app.fix .tune-holo-cv>img{position:absolute;inset:0}
.tune-app.fix .tune-holo-cv::after{animation:none;background:none}
.tune-app.fix .tune-holo-cv{cursor:pointer}
.tune-bar{display:none;gap:1px;width:100%;height:4px;margin-top:4px}
.tune-app.fix .tune-bar{display:flex}
.tune-bar i{flex:1;background:rgba(255,255,255,.1)}.tune-bar i.o{background:#ffd34d}.tune-bar i.r{background:#ff4d3d;animation:tuneBlink .4s steps(2) infinite}
.tune-app.fix .tune-holo-t{margin-top:4px}
.tune-holo.gone .tune-holo-cv{filter:grayscale(1) brightness(.55)}
.tune-holo.sum .tune-bar{visibility:hidden}
.tune-mos{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:2px;width:100%;height:100%;background:#05060a}
.tune-mos i{position:relative;display:grid;place-items:center;overflow:hidden;background:#14161a;font-style:normal;font-family:var(--pix);font-size:9px;color:#8d9478}
.tune-mos i:first-child{grid-area:1/1/3/3}
.tune-mos i img,.tune-mos i canvas{width:100%;height:100%;object-fit:cover;display:block}
.tune-mos i.d img,.tune-mos i.d canvas{filter:grayscale(1) brightness(.34)}
.tune-holo.fall .tune-mos i{transition:transform .3s steps(5),opacity .3s steps(5)}.tune-holo.fall .tune-mos i.d{transform:translateY(130%) rotate(14deg);opacity:0}
.tune-holo.fall .tune-mos i:not(.d):not(.on):not(.s):not(.x){animation:tuneShake .28s steps(1) infinite}.tune-mos i:nth-child(2n){animation-delay:.09s!important}.tune-mos i:nth-child(3n){animation-delay:.17s!important}
@keyframes tuneShake{0%{translate:0 0}25%{translate:1px 1px}50%{translate:-1px 0}75%{translate:0 -1px}}
.tune-mos i.on::after{content:"";position:absolute;inset:0;border:2px solid #ffd34d}
.tune-mos i.s{align-content:center;line-height:1.1;color:#ffd34d}.tune-mos i.s b{display:block;font-weight:400;font-size:20px;line-height:1}
@media (prefers-reduced-motion:reduce){.tune-holo.fall .tune-mos i{animation:none!important;transition:none}.tune-app.fix .tune-all.cue,.tune-key.cue,.tune-bagc.cue,.tune-console.jack .tune-fled,.tune-bar i.r{animation:none}.tune-key.cue{filter:brightness(1.2)}.tune-fly{transition:none}}
/* iOS 內建瀏覽器防誤關（見 inappLock）：主機畫面上方墊一段，頁面捲到這段下面就不在頂端 */
html.tune-inapp-lock body{padding-top:120px}
/* 頻率選歌開著時，頁面底色跟面板同色（不再露出白邊） */
#tuneModal.open:has(> #tuneApp:not([hidden])),body:has(#tuneModal.open > #tuneApp:not([hidden])){background:#2c3037}
`;
  const SPK = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" width="20" height="20"><path class="b" d="M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5z"/><path class="w" d="M8 4h1v4H8zM10 2h1v1h-1zM10 9h1v1h-1zM11 3h1v6h-1z"/><path class="o" d="M8 3h1v1H8zM9 4h1v1H9zM10 5h1v2h-1zM9 7h1v1H9zM8 8h1v1H8zM11 3h1v1h-1zM11 8h1v1h-1zM10 4h1v1h-1zM10 7h1v1h-1z"/></svg>';

  const HOLO = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" width="18" height="18"><path class="f" d="M1 2h10v7H1zM4 10h4v1H4z"/><path class="k" d="M2 3h8v5H2z"/><path class="s" d="M3 4h6v1H3zM3 6h6v1H3z"/></svg>';
  // 唱片架：兩側板＋底板，裡面立著三片唱片（最後一片斜靠）
  const SHELF = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" width="18" height="18"><path class="f" d="M1 1h1v10H1zM10 1h1v10h-1zM1 10h10v1H1z"/><path class="m" d="M3 3h1v7H3zM5 2h1v8H5zM7 5h1v5H7zM8 3h1v2H8z"/></svg>';
  function html() {
    return `
<div class="tune-app" id="tuneApp">
  <div class="tune-stage" id="tuneStage"><canvas id="tuneGl"></canvas>
    <div class="tune-hud">
      <div class="tune-readout" id="tuneReadout" title="能量 / 質地 / 溫度"><span style="--c:${AX.x}"><b>-.--</b></span><span style="--c:${AX.y}"><b>-.--</b></span><span style="--c:${AX.z}"><b>-.--</b></span></div>
      <button class="tune-spk" id="tuneSpk" type="button" aria-pressed="true" aria-label="聲音">${SPK}</button>
      <button class="tune-spk tune-hbtn" id="tuneHoloBtn" type="button" aria-pressed="true" aria-label="懸浮封面" title="懸浮封面">${HOLO}</button>
      <button class="tune-spk tune-hbtn tune-mine" id="tuneMineBtn" type="button" aria-pressed="false" aria-label="只看我的唱片櫃" title="只看我的唱片櫃">${SHELF}</button>
      <button class="tune-back" id="tuneBack" type="button" aria-label="回找一張來聽" title="找一張來聽">↩</button>
    </div>
    <button class="tune-now" id="tuneNow" type="button" hidden></button>
    <div class="tune-holo" id="tuneHolo" aria-hidden="true"><div class="fl"><div class="pw">
      <div class="tune-holo-scr"><svg class="tune-holo-rib" aria-hidden="true"><defs><path id="tuneRibPath"/></defs><use class="band" href="#tuneRibPath"/><use class="tick" href="#tuneRibPath"/><use class="mask" href="#tuneRibPath"/><use class="core" href="#tuneRibPath"/><g class="glyphs"></g></svg><i class="cn"></i><i class="cn"></i><i class="cn"></i><i class="cn"></i><div class="tune-holo-hd"><span class="c"><i></i><em></em></span><span class="np" id="tuneHoloNp"></span></div><div class="tune-holo-cv"></div><div class="tune-bar" aria-hidden="true">${'<i></i>'.repeat(15)}</div><div class="tune-holo-t"><b></b><span></span></div><div class="tune-holo-ft"><span class="xyz"></span><span class="bars"></span></div></div>
      </div></div></div>
    <canvas class="tune-holo-fx" id="tuneHoloFx" aria-hidden="true"></canvas>
    <div class="tune-hint" id="tuneHint">拖曳旋轉　滾輪縮放</div>
    <div class="tune-bag" id="tuneBag"><div class="tune-tubes" aria-hidden="true"></div>${'<button class="tune-bagc" type="button" disabled></button>'.repeat(5)}</div>
    <span class="tune-sr" id="tuneSay" role="status"></span>
    <div class="tune-sugg" id="tuneSugg" role="listbox" aria-label="搜尋結果" hidden></div>
    <div class="tune-msg" id="tuneMsg">載入中…</div>
  </div>
  <div class="tune-panel"><div class="tune-console" id="tuneConsole">
    <span class="abs tune-search-plate" id="tunePlate">搜尋<small>/ SEARCH</small></span>
    <input class="abs tune-search-in" id="tuneSearch" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="藝人或專輯" aria-label="搜尋專輯" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="tuneSugg">
    <button class="abs tune-search-go" id="tuneSearchGo" type="button" aria-label="搜尋"></button>
    <div class="tune-drum" id="tuneDx" style="--w:${AX.x}"><div class="strip"><span>靜</span><span>躁</span></div></div>
    <div class="tune-drum" id="tuneDy" style="--w:${AX.y}"><div class="strip"><span>輕</span><span>重</span></div></div>
    <div class="tune-drum" id="tuneDz"><div class="strip"><span style="color:${AX.cold}">冷</span><span style="color:${AX.z}">暖</span></div></div>
    <div class="tune-drum wide" id="tuneDcell"><div class="strip" id="tuneCellStrip"></div></div>
    <span class="abs tune-swlab top on" id="tuneSwTop">FIX</span><span class="abs tune-swlab mid" id="tuneSwMid">SCAN</span><span class="abs tune-swlab bot" id="tuneSwBot">RADIO</span>
    <i class="abs tune-lever" id="tuneLever" data-pos="up"></i>
    <button class="abs tune-sw" id="tuneMode" type="button" aria-label="FIX 修歌／SCAN 自己轉／RADIO 電台"></button>
    <i class="abs tune-led top on" id="tuneLedTop"></i><i class="abs tune-led bot" id="tuneLedBot"></i>
    <button class="abs tune-key tune-draw" id="tuneDraw" type="button" aria-label="就這張" title="就這張" disabled></button>
    <button class="abs tune-key tune-rand" id="tuneRand" type="button" aria-label="隨機選一張" title="隨機選一張（只抽符合篩選的卡）"></button>
    <span class="abs tune-fplate" data-k="genre">類別<small>GENRE</small></span>
    <span class="abs tune-fplate" data-k="sub">子類別<small>STYLE</small></span>
    <span class="abs tune-fplate" data-k="grade">等級<small>LEVEL</small></span>
    <i class="abs tune-fled" data-k="genre"></i><i class="abs tune-fled" data-k="sub"></i><i class="abs tune-fled" data-k="grade"></i>
    <div class="abs tune-flt" data-k="genre" role="spinbutton" tabindex="0" aria-label="類別篩選"><div class="fdrum"><div class="strip"></div></div></div>
    <div class="abs tune-flt" data-k="sub" role="spinbutton" tabindex="0" aria-label="子類別篩選"><div class="fdrum"><div class="strip"></div></div></div>
    <div class="abs tune-flt" data-k="grade" role="spinbutton" tabindex="0" aria-label="等級篩選"><div class="fdrum"><div class="strip"></div></div></div>
    <div class="abs tune-lcd" id="tuneLcd" role="status" aria-label="符合張數">${'<div class="tune-odo"><div class="strip"></div></div>'.repeat(5)}</div>
    <button class="abs tune-key tune-all" id="tuneAll" type="button" aria-label="篩選全部重設">全部<small>RESET</small></button>
    <i class="abs tune-wlamp" data-axis="x"></i><i class="abs tune-wlamp" data-axis="y"></i><i class="abs tune-wlamp" data-axis="z"></i>
    <i class="abs tune-end" data-axis="x"></i><i class="abs tune-end" data-axis="y"></i><i class="abs tune-end" data-axis="z"></i>
    <div class="abs tune-wheel" data-axis="x"><canvas></canvas></div>
    <div class="abs tune-wheel" data-axis="y"><canvas></canvas></div>
    <div class="abs tune-wheel" data-axis="z"><canvas></canvas></div>
    <div class="abs tune-wcol" data-axis="x" role="slider" tabindex="0" aria-label="能量" aria-valuemin="0" aria-valuemax="100" aria-valuenow="25"></div>
    <div class="abs tune-wcol" data-axis="y" role="slider" tabindex="0" aria-label="質地" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"></div>
    <div class="abs tune-wcol" data-axis="z" role="slider" tabindex="0" aria-label="溫度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"></div>
  </div></div>
</div>`;
  }

  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

  // ── 星圖 ──────────────────────────────────────────────────────────
  function buildScene() {
    const THREE = global.THREE;
    if (!THREE) return false;
    const stage = el.stage, glc = el.gl;
    renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(2, global.devicePixelRatio || 1)); renderer.setClearColor(0x060609, 1);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100); camera.position.set(2.4, 1.7, 2.6);
    if (THREE.OrbitControls) {
      controls = new THREE.OrbitControls(camera, glc); controls.enableDamping = true; controls.dampingFactor = .08; controls.autoRotate = true; controls.autoRotateSpeed = .6; controls.minDistance = 1.6; controls.maxDistance = 7; controls.enablePan = false;
      let idleT = 0; controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idleT); }); controls.addEventListener('end', () => { idleT = setTimeout(() => { controls.autoRotate = true; }, 6000); });
    }
    const S = S3;
    const NG = CARDS.length; const pos = new Float32Array(NG * 3); col = new Float32Array(NG * 3); base = new Float32Array(NG * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < NG; i++) { const c = CARDS[i]; tmp.set(CELL_COLOR[c.cell]); base[i * 3] = tmp.r; base[i * 3 + 1] = tmp.g; base[i * 3 + 2] = tmp.b; const [x, y, z] = S(c); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    sizeAttr = new Float32Array(NG); geo.setAttribute('psize', new THREE.BufferAttribute(sizeAttr, 1));
    pmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 1 }, uWave: { value: -1 }, uOrg: { value: new THREE.Vector3() }, uWC: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3() } },
      vertexShader: 'attribute float psize;attribute vec3 color;varying vec3 vC;uniform float uScale;uniform float uWave;uniform vec3 uOrg;uniform vec3 uWC;uniform vec3 uDir;void main(){float w=uWave<0.0?0.0:(1.0-smoothstep(0.0,0.17,abs(distance(position,uOrg)-uWave)))*max(0.0,1.0-uWave/2.6);if(dot(uDir,uDir)>0.5)w*=smoothstep(0.45,0.85,dot(normalize(position-uOrg+vec3(0.0001)),uDir));vC=color+uWC*w*0.9;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=psize*(1.0+w*1.4)*uScale*(1.0/-mv.z);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;float r=length(d);if(r>.5)discard;float a=smoothstep(.5,.15,r);gl_FragColor=vec4(vC,a);}' });
    scene.add(new THREE.Points(geo, pmat));
    scene.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)), new THREE.LineBasicMaterial({ color: 0x8a7a55, transparent: true, opacity: .22 })));
    const ax = (hex, a, b) => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]); scene.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(hex), transparent: true, opacity: .32 }))); };
    ax(AX.x, [-1.18, 0, 0], [1.18, 0, 0]); ax(AX.y, [0, -1.18, 0], [0, 1.18, 0]); ax(AX.z, [0, 0, -1.18], [0, 0, 1.18]);
    const faceGrid = (rx, rz, px, py, pz) => { const g = new THREE.GridHelper(2, 10, 0x8a7a55, 0x8a7a55); g.material.transparent = true; g.material.opacity = .16; g.material.depthWrite = false; g.rotation.x = rx; g.rotation.z = rz; g.position.set(px, py, pz); scene.add(g); };
    faceGrid(0, 0, 0, -1, 0); faceGrid(0, 0, 0, 1, 0); faceGrid(Math.PI / 2, 0, 0, 0, -1); faceGrid(Math.PI / 2, 0, 0, 0, 1); faceGrid(0, Math.PI / 2, -1, 0, 0); faceGrid(0, Math.PI / 2, 1, 0, 0);
    const label = (txt, color, p) => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
      g.font = '700 44px "Space Mono","PingFang TC","Microsoft JhengHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = '#060609'; g.shadowBlur = 14; g.fillStyle = '#060609'; for (let i = 0; i < 3; i++) g.fillText(txt, 64, 66);
      g.shadowBlur = 0; g.fillStyle = color; g.globalAlpha = .9; g.fillText(txt, 64, 66);
      const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(.34, .34, 1); s.renderOrder = 10; s.position.set(...p); scene.add(s); };
    label('靜', AX.x, [-1.3, 0, 0]); label('躁', AX.x, [1.3, 0, 0]); label('輕', AX.y, [0, 1.3, 0]); label('重', AX.y, [0, -1.3, 0]); label('冷', AX.cold, [0, 0, -1.3]); label('暖', AX.z, [0, 0, 1.3]);
    const plane = hex => { const c = new THREE.Color(hex); const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2, 2)), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: .55 }));
      const grid = new THREE.GridHelper(2, 10, c.getHex(), c.getHex()); grid.material.transparent = true; grid.material.opacity = .3; grid.material.depthWrite = false; grid.rotation.x = Math.PI / 2;
      const g = new THREE.Group(); g.add(mesh, edge, grid); scene.add(g); return g; };
    PX = plane(AX.x); PX.rotation.y = Math.PI / 2; PY = plane(AX.y); PY.rotation.x = Math.PI / 2; PZ = plane(AX.z);
    const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,220,150,.9)'); r.addColorStop(.4, 'rgba(255,200,120,.25)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthTest: false, color: 0xffffff })); marker.scale.set(0, 0, 1); scene.add(marker);
    const resize = () => { const r = stage.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); pmat.uniforms.uScale.value = r.height * renderer.getPixelRatio() / 160; };
    new ResizeObserver(resize).observe(stage); resize();
    (function loop() { if (state.visible) { if (controls) controls.update(); slideView(); stepBoat(performance.now()); renderer.render(scene, camera); renderBoatFront(); if (holoCard) followHolo(); if (holoCard || FX.level > 0) drawFx(); if (holoCard?.egg) stepRibbon(performance.now()); } requestAnimationFrame(loop); })();
    THREE_OK = true;
    return true;
  }
  // 星星在星圖上的位置用「原始分數」，不用百分位（2026-11-04 店主：「我沒有要平均分配，此起彼落的比較自然，現在好像每個都等距」）。
  // 能量 1–5、質地與色溫 −2～+2 線性映到立方體 −1～+1：大部分卡擠在中段、極端值稀稀落落，越靠外越極端。
  // 分數只到一位小數，同分的卡會疊成格點，所以每張加一點確定性的抖動（兩個均勻亂數相加，約 ±0.075，比一格 0.05 寬一點，格點才看不出來）打散。
  // 轉輪與掃描仍在百分位空間（每一段轉起來都有卡），只有畫面上的星點與定位線改用原始分數。
  const mix = h => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };   // fnv 的低位元對連號字串不夠亂（會排成條紋），再攪一次
  const jit = (c, k) => { const h = mix(fnv(c.i + ':' + k)); return (((h & 1023) + ((h >>> 10) & 1023)) / 2046 - .5) * .15; };
  const toG = (axis, v) => axis === 'x' ? (v - 3) / 2 : axis === 'y' ? -v / 2 : v / 2;
  const S3 = c => { if (!c.g) c.g = [toG('x', c.x) + jit(c, 'x'), toG('y', c.y) + jit(c, 'y'), toG('z', c.z) + jit(c, 'z')].map(v => Math.max(-1.04, Math.min(1.04, v))); return c.g; };
  // 一般星星 0.45 亮；篩選掉的壓到 0.06、縮小，只留一層微光看得出整體分布
  // 只看我的唱片櫃：自己的星拉亮一點（0.45 → 0.7，規劃書「收得越多，你的星空越亮」）
  function dimStar(i) { const out = !passes(i), mended = SAVED.has(CARDS[i].h), k = out ? 0.06 : mended ? 1 : (mineOn() ? 0.7 : 0.45) * (CARDS[i].conf === 0 ? 0.7 : 1);
    col[i * 3] = base[i * 3] * k; col[i * 3 + 1] = base[i * 3 + 1] * k; col[i * 3 + 2] = base[i * 3 + 2] * k; sizeAttr[i] = out ? 2.2 : mended ? 6 : 3.2; }
  function recolor() { if (!THREE_OK) return; for (let i = 0; i < CARDS.length; i++) if (i !== litIdx) dimStar(i); geo.attributes.color.needsUpdate = true; geo.attributes.psize.needsUpdate = true; }
  function light(c) {
    if (!THREE_OK) return;
    if (litIdx < 0) { for (let i = 0; i < CARDS.length; i++) dimStar(i); } else dimStar(litIdx);
    litIdx = c.i; col[c.i * 3] = base[c.i * 3]; col[c.i * 3 + 1] = base[c.i * 3 + 1]; col[c.i * 3 + 2] = base[c.i * 3 + 2]; sizeAttr[c.i] = 16;
    geo.attributes.color.needsUpdate = true; geo.attributes.psize.needsUpdate = true;
    const [mx, my, mz] = S3(c); marker.position.set(mx, my, mz); marker.scale.set(.34, .34, 1); marker.material.color.set(CELL_COLOR[c.cell]);
  }
  // 篩選後一張都不剩：熄掉正在亮的那顆
  function unlight() { if (!THREE_OK || litIdx < 0) return; const i = litIdx; litIdx = -1; dimStar(i); marker.scale.set(0, 0, 1); geo.attributes.color.needsUpdate = true; geo.attributes.psize.needsUpdate = true; }

  // 命中那顆星在頁面上的座標（給「就這張」特效當起點）；星圖沒畫或沒命中就回 null
  function litScreenPos() {
    if (!THREE_OK || litIdx < 0 || !state.visible || !el?.gl) return null;
    const r = el.gl.getBoundingClientRect(); if (r.width < 2) return null;
    const v = new THREE.Vector3(...S3(CARDS[litIdx])).project(camera);
    if (v.z > 1) return null;
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }

  // ── 「就這張」特效（2026-10-22 店主：復古向量電玩）──────────────────────
  // 該格顏色的線框從命中的星飛到眼前（拖磷光殘影），等專輯卡資料到了：貼到真卡的位置、
  // 把卡裡每個元素的骨架線畫出來、閃白、CRT 掃描線由上往下把卡掃出來，之後就是一般的專輯卡。
  // 用法：const w = warpStart({ color, from }) → 卡渲染好（還沒顯示）先 w.prepare(cardEl) →
  //       切到結果頁後 await w.land(cardEl)；中途又抽了一張就 w.cancel()。
  let warpCanvas = null, warpCtx = null;
  function warpCanvasEl() {
    if (!warpCanvas) { warpCanvas = document.createElement('canvas'); warpCanvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147483000;pointer-events:none;display:none'; document.body.appendChild(warpCanvas); warpCtx = warpCanvas.getContext('2d'); }
    const D = Math.min(2, global.devicePixelRatio || 1), W = global.innerWidth, H = global.innerHeight;
    if (warpCanvas.width !== W * D || warpCanvas.height !== H * D) { warpCanvas.width = W * D; warpCanvas.height = H * D; }
    warpCtx.setTransform(D, 0, 0, D, 0, 0); warpCanvas.style.display = 'block';
    return { W, H };
  }
  function warpSound(kind, dur) {
    if (!state.audioOn) return;
    let a = null; try { a = cfg.player?.audioContext?.() || AC; } catch (_) {}
    if (!a || a.state !== 'running') return;
    const t = a.currentTime;
    if (kind === 'sweep') {
      const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(1400, t + dur);
      f.type = 'lowpass'; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(5000, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
    } else {
      const o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.14);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.2);
    }
  }
  function warpStart({ color = '#5ee6f0', from = null, artist = '', album = '', year = '' } = {}) {
    const RM = global.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const { W, H } = warpCanvasEl(); const ctx = warpCtx;
    const FLY = 900, SKEL = 320, FLASH = 120, REVEAL = 520, HOLD = 160, MORPH = 520, FADE = 220;
    // 一、線框飛到「剛好一個螢幕」的大小
    const R = { x: 8, y: 8, w: W - 16, h: H - 16 };
    // 二、揭露的是一張剛好一螢幕的專輯畫面：大封面＋藝人／專輯／年份（黑底，與星圖同世界）
    const intro = document.createElement('div');
    intro.style.cssText = 'position:fixed;inset:0;z-index:2147482999;background:#060609;color:#e9e2c8;display:grid;place-content:center;justify-items:center;gap:10px;padding:24px;box-sizing:border-box;font-family:ui-monospace,"SF Mono",Menlo,Consolas,"Courier New",monospace;text-align:center;pointer-events:none;clip-path:inset(0 0 100% 0);-webkit-clip-path:inset(0 0 100% 0)';
    const side = Math.round(Math.min(W - 48, H * 0.56));
    const cover = document.createElement('img'); cover.alt = ''; cover.style.cssText = `width:${side}px;height:${side}px;object-fit:cover;display:block;border:1px solid rgba(233,226,200,.25);background:#111;transform-origin:0 0`;
    const ph = document.createElement('div'); ph.style.cssText = `width:${side}px;height:${side}px;display:none;place-items:center;border:1px solid rgba(233,226,200,.25);color:#6a7058;font-size:12px;transform-origin:0 0`; ph.textContent = '沒有封面';
    const mk = (txt, css) => { const d = document.createElement('div'); d.textContent = txt; d.style.cssText = css + ';transform-origin:0 0;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis'; return d; };
    const tArtist = mk(artist, `font-size:15px;letter-spacing:.06em;color:${color};margin-top:6px`), tAlbum = mk(album, 'font-size:22px;font-weight:700;line-height:1.4'), tYear = mk(year ? String(year) : '', 'font-size:13px;letter-spacing:.14em;color:#8d9478');
    intro.append(cover, ph, tArtist, tAlbum, tYear); document.body.appendChild(intro);
    let hasCover = false; cover.style.display = 'none'; ph.style.display = 'grid';
    // 懸浮封面模式（2026-10-26 店主）：按下去的正是浮著的那張，就不從星星飛線框，改成那片全像板直接放大、
    // 黑底漸入成一螢幕的專輯畫面，之後一樣飛到真卡的位置（land）
    const hz = (!RM && holoCard && el.holo?.classList.contains('on') && holoCard.card.artist === artist && holoCard.card.album === album) ? (() => {
      const tile = el.holo.querySelector('.tune-mos i.on'), img = (tile || el.holo.querySelector('.tune-holo-cv')).querySelector('img'), cv = tile || el.holo.querySelector('.tune-holo-cv'), scr = el.holo.querySelector('.tune-holo-scr');
      return { src: img?.complete && img.naturalWidth ? img.src : '', cv: cv.getBoundingClientRect(), scr: scr.getBoundingClientRect(), b: el.holo.querySelector('.tune-holo-t b').getBoundingClientRect(), a: el.holo.querySelector('.tune-holo-t span').getBoundingClientRect() };
    })() : null;
    let zoomDone = null;
    if (hz) {
      if (hz.src) { hasCover = true; cover.src = hz.src; cover.style.display = 'block'; ph.style.display = 'none'; }
      intro.style.clipPath = 'none'; intro.style.webkitClipPath = 'none'; intro.style.backgroundColor = 'rgba(6,6,9,0)';
      const ZOOM = 640, img0 = hasCover ? cover : ph;
      img0.style.boxShadow = `0 0 0 1px ${color},0 0 24px ${color},0 0 60px ${color}`;
      for (const n of [img0, tAlbum, tArtist, tYear]) n.style.visibility = 'hidden';   // 解碼等待期間不要先蓋一個黑框在板子上
      // 從板子的位置（文字從板下的盤名、藝人名）長到揭露畫面的位置
      const from = (n, r, text) => { const q = n.getBoundingClientRect(); if (q.width < 1) return; const k = text ? r.height / q.height : r.width / q.width;
        const dx = text ? (r.left + r.width / 2) - (q.left + q.width / 2 * k) : r.left - q.left; n.style.transform = `translate(${dx}px,${r.top - q.top}px) scale(${k})`; };
      from(img0, hz.cv); from(tAlbum, hz.b, true); from(tArtist, hz.a, true); tYear.style.opacity = '0';
      intro.getBoundingClientRect();
      const ez = `${ZOOM}ms cubic-bezier(.3,.7,.2,1)`;
      // 封面先解碼好再開始放大，不然頭幾格是一個黑框（最多等 250 毫秒）
      const ready = hasCover && cover.decode ? Promise.race([cover.decode().catch(() => {}), new Promise(r => setTimeout(r, 250))]) : Promise.resolve();
      zoomDone = ready.then(() => new Promise(r => setTimeout(r, ZOOM + 60)));
      ready.then(() => requestAnimationFrame(() => {
        el.holo.classList.add('lift'); FX.target = 0; boatStop(); for (const n of [img0, tAlbum, tArtist, tYear]) n.style.visibility = '';
        intro.style.transition = `background-color ${ZOOM}ms ease`; intro.style.backgroundColor = 'rgb(6,6,9)';
        for (const n of [img0, tAlbum, tArtist]) { n.style.transition = `transform ${ez}, box-shadow ${ZOOM}ms ease`; n.style.transform = ''; }
        img0.style.boxShadow = '0 0 0 1px rgba(233,226,200,.25)';
        tYear.style.transition = `opacity 300ms ease ${ZOOM - 200}ms`; tYear.style.opacity = '1';
        if (state.audioOn) warpSound('sweep', ZOOM / 1000);
      }));
    }
    let shapes = [], phase = 'fly', t0 = performance.now(), pt0 = 0, trails = [], raf = 0, cancelled = false, backdrop = from ? 0 : 1, revealDone = null;
    const origin = from || { x: W / 2, y: H / 2 };
    const quad = (p, tr, breathe) => {
      const cx = origin.x + (tr.x + tr.w / 2 - origin.x) * p, cy = origin.y + (tr.y + tr.h / 2 - origin.y) * p;
      const s = (0.06 + 0.94 * p) * (breathe || 1), w = tr.w * s, h = tr.h * s, ay = (1 - p) * 1.1, ax = (1 - p) * -0.45, f = 900;
      const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => { let z = 0, X = x * Math.cos(ay) - z * Math.sin(ay); z = x * Math.sin(ay) + z * Math.cos(ay); let Y = y * Math.cos(ax) - z * Math.sin(ax); z = y * Math.sin(ax) + z * Math.cos(ax); const k = f / (f + z); return [cx + X * k, cy + Y * k]; });
      return { pts };
    };
    const strokeQuad = (q, alpha, width, glow) => { ctx.save(); ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.strokeStyle = glow ? color : '#fff'; if (glow) { ctx.shadowColor = color; ctx.shadowBlur = 14; } ctx.beginPath(); q.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.stroke(); ctx.restore(); };
    // 骨架線＝揭露畫面裡那四個元素的實際位置（封面方框、三條文字線）
    const measureIntro = () => {
      const rel = n => { const q = n.getBoundingClientRect(); return { u0: (q.left - R.x) / R.w, v0: (q.top - R.y) / R.h, u1: (q.right - R.x) / R.w, v1: (q.bottom - R.y) / R.h, w: q.width, h: q.height }; };
      shapes = [];
      const c = hasCover ? cover : ph; const cq = rel(c); shapes.push({ t: 'rect', u0: cq.u0, v0: cq.v0, u1: cq.u1, v1: cq.v1 });
      for (const n of [tArtist, tAlbum, tYear]) { const q = rel(n); if (q.w < 4 || q.h < 4) continue; shapes.push({ t: 'line', u0: q.u0, u1: q.u1, v: (q.v0 + q.v1) / 2 }); }
    };
    const skeleton = (q, alpha, draw) => {
      if (!shapes.length) return; const [a, b, c, d] = q.pts;
      const P = (u, v) => { const top = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], bot = [d[0] + (c[0] - d[0]) * u, d[1] + (c[1] - d[1]) * u]; return [top[0] + (bot[0] - top[0]) * v, top[1] + (bot[1] - top[1]) * v]; };
      const segs = []; for (const sh of shapes) { if (sh.t === 'rect') segs.push([P(sh.u0, sh.v0), P(sh.u1, sh.v0)], [P(sh.u1, sh.v0), P(sh.u1, sh.v1)], [P(sh.u1, sh.v1), P(sh.u0, sh.v1)], [P(sh.u0, sh.v1), P(sh.u0, sh.v0)]); else segs.push([P(sh.u0, sh.v), P(sh.u1, sh.v)]); }
      const total = segs.length, upto = Math.floor(draw * total), frac = draw * total - upto;
      ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.shadowColor = color; ctx.shadowBlur = 8; ctx.beginPath();
      segs.forEach(([p, r], i) => { if (i < upto) { ctx.moveTo(p[0], p[1]); ctx.lineTo(r[0], r[1]); } else if (i === upto) { ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + (r[0] - p[0]) * frac, p[1] + (r[1] - p[1]) * frac); } });
      ctx.stroke(); ctx.restore();
    };
    const scanlines = (alpha) => { if (alpha <= 0) return; ctx.save(); ctx.globalAlpha = alpha * 0.28; ctx.fillStyle = '#000'; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1); ctx.restore(); };
    const clear = () => { ctx.clearRect(0, 0, W, H); if (backdrop > 0) { ctx.save(); ctx.globalAlpha = backdrop; ctx.fillStyle = '#060609'; ctx.fillRect(0, 0, W, H); ctx.restore(); } };
    const clipIntro = pct => { const v = `inset(0 0 ${pct.toFixed(2)}% 0)`; intro.style.clipPath = v; intro.style.webkitClipPath = v; };
    const teardown = () => { cancelAnimationFrame(raf); if (warpCanvas) { ctx.clearRect(0, 0, W, H); warpCanvas.style.display = 'none'; } intro.remove(); };
    if (!RM && !hz && state.audioOn) warpSound('sweep', FLY / 1000);
    function frame(now) {
      if (cancelled) return;
      const e = now - t0;
      if (phase === 'fly') { // 飛到整個螢幕，資料還沒到就在那裡呼吸等
        const p = easeOut(Math.min(1, e / FLY)); const breathe = e > FLY ? 1 + 0.006 * Math.sin((e - FLY) / 180) : 1;
        clear(); const q = quad(p, R, breathe); trails.push(q); if (trails.length > 7) trails.shift();
        trails.forEach((tq, i) => strokeQuad(tq, 0.08 + 0.12 * i / trails.length, 1, false)); strokeQuad(q, 1, 2, true);
      } else if (phase === 'skel') { // 黑底、畫骨架
        const p = Math.min(1, (now - pt0) / SKEL); backdrop = 1; clear(); const q = quad(1, R); strokeQuad(q, 1, 2, true); skeleton(q, 1, p);
        if (p >= 1) { phase = 'flash'; pt0 = now; warpSound('land'); }
      } else if (phase === 'flash') {
        const p = Math.min(1, (now - pt0) / FLASH); clear(); const q = quad(1, R); strokeQuad(q, 1, 2 + (1 - p) * 3, true); strokeQuad(q, 1 - p, 1, false); skeleton(q, 1 - p, 1); scanlines(p);
        if (p >= 1) { phase = 'reveal'; pt0 = now; backdrop = 0; }
      } else if (phase === 'reveal') { // 掃描線由上往下掃出一螢幕的專輯畫面（intro 自己是黑底，畫布不再蓋黑）
        const p = Math.min(1, (now - pt0) / REVEAL); clear(); clipIntro(100 - p * 100);
        const q = quad(1, R), y = R.y + R.h * p; strokeQuad(q, 1, 2, true); scanlines(1 - p);
        ctx.save(); ctx.strokeStyle = '#fff'; ctx.shadowColor = color; ctx.shadowBlur = 16; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(R.x - 6, y); ctx.lineTo(R.x + R.w + 6, y); ctx.stroke(); ctx.restore();
        if (p >= 1) { phase = 'hold'; pt0 = now; clipIntro(0); }
      } else if (phase === 'hold') {
        const p = Math.min(1, (now - pt0) / HOLD); clear(); strokeQuad(quad(1, R), 1 - p, 2, true);
        if (p >= 1) { phase = 'wait'; clear(); if (revealDone) revealDone(); }
      } else { return; }
      raf = requestAnimationFrame(frame);
    }
    if (!RM && !hz) raf = requestAnimationFrame(frame);
    const api = {
      // 封面網址到了就放進揭露畫面（可能比卡渲染早）
      setCover(url) { if (!url || (hz && hasCover)) return; hasCover = true; cover.src = url; cover.style.display = 'block'; ph.style.display = 'none'; },
      // 卡資料到了：等封面載好（最多 1.5 秒）→ 骨架 → 閃白 → 掃描揭露；回傳揭露完成的 Promise
      reveal() {
        return new Promise(res => {
          if (RM || cancelled) { res(); return; }
          if (hz) { zoomDone.then(res); return; }   // 放大完就是揭露完
          const go = () => { if (cancelled) { res(); return; } measureIntro(); revealDone = res; phase = 'skel'; pt0 = performance.now(); };
          if (hasCover && !cover.complete) { let done = false; const once = () => { if (!done) { done = true; go(); } }; cover.addEventListener('load', once, { once: true }); cover.addEventListener('error', once, { once: true }); setTimeout(once, 1500); } else go();
        });
      },
      // 三、結果頁已顯示（還沒看得到）：封面與三行文字各自飛到真卡的位置、黑底淡成白頁、其餘資訊淡入
      land(cardEl) {
        return new Promise(res => {
          if (RM || cancelled || !cardEl) { teardown(); if (cardEl) cardEl.style.opacity = ''; res(); return; }
          const pairs = [[hasCover ? cover : ph, cardEl.querySelector('.quiz-result-cover')], [tArtist, cardEl.querySelector('.quiz-result-artist')], [tAlbum, cardEl.querySelector('.quiz-result-album')], [tYear, cardEl.querySelector('.quiz-result-year')]];
          const moves = [];
          for (const [src, dst] of pairs) {
            const a = src.getBoundingClientRect(); if (a.width < 1) continue;
            if (!dst) { moves.push([src, null]); continue; }
            const b = dst.getBoundingClientRect(); if (b.width < 1 || b.height < 1) { moves.push([src, null]); continue; }
            const isImg = src === cover || src === ph;
            const sx = isImg ? b.width / a.width : b.height / a.height, sy = isImg ? b.height / a.height : b.height / a.height;
            // 文字等比縮放，水平對齊到目標的中心
            const dx = isImg ? b.left - a.left : (b.left + b.width / 2) - (a.left + a.width / 2 * sx), dy = b.top - a.top;
            moves.push([src, `translate(${dx}px,${dy}px) scale(${sx},${sy})`]);
          }
          cardEl.style.opacity = '0'; cardEl.style.transition = `opacity ${FADE}ms ease`;
          intro.style.transition = `background-color ${MORPH}ms ease`;
          requestAnimationFrame(() => {
            intro.style.backgroundColor = 'rgba(6,6,9,0)';
            for (const [src, tf] of moves) { src.style.transition = `transform ${MORPH}ms cubic-bezier(.2,.8,.2,1), opacity ${FADE}ms ease`; if (tf) src.style.transform = tf; else src.style.opacity = '0'; }
            setTimeout(() => { cardEl.style.opacity = '1'; for (const [src] of moves) src.style.opacity = '0'; }, MORPH - 60);
            setTimeout(() => { teardown(); cardEl.style.opacity = ''; cardEl.style.transition = ''; res(); }, MORPH + FADE);
          });
        });
      },
      cancel() { cancelled = true; teardown(); },
    };
    return api;
  }

  // ── 滾筒與讀數 ──────────────────────────────────────────────────────
  // 用小數高度：字條一長，整數高度的誤差會一格一格累積，字就偏離中線
  function roll(d, idx) { const st = d.querySelector('.strip'); const n = st.dataset.n | 0; const h = st.firstElementChild.getBoundingClientRect().height || 1; const mid = (d.getBoundingClientRect().height - h) / 2; st.style.transform = `translateY(${mid - (idx + n) * h}px)`; }
  const fmt = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  function readout(t) { const j = performance.now() - lastTurn < 160; const bs = el.readout.querySelectorAll('b'); const vals = [t.x, t.y, t.z]; bs.forEach((b, i) => { b.textContent = fmt(j ? vals[i] + (Math.random() - .5) * 0.04 : vals[i]); }); if (j) requestAnimationFrame(() => readout(target())); }
  function updateScene() {
    const p = state.p, t = target(); readout(t);
    if (THREE_OK) { PX.position.x = toG('x', rawOf('x', p.x)); PY.position.y = toG('y', rawOf('y', p.y)); PZ.position.z = toG('z', rawOf('z', p.z)); }   // 定位線跟著原始分數走（掃過密集的中段會走得比較慢）
    if (!previewCard && !G.on) { const n = nearest(); if (n) scan(n); }
    const cell = previewCard && previewCard === pinned ? previewCard.cell : cellOf(t.x, t.y, t.z);   // 搜尋找來的那張：滾筒照它的格（見 armPreview）
    roll(el.dx, t.x >= T.x ? 1 : 0); roll(el.dy, t.y >= T.y ? 1 : 0); roll(el.dz, t.z >= T.z ? 1 : 0); roll(el.dcell, ORDER.indexOf(cell));
    if (!G.on) el.draw.disabled = !previewCard;
  }
  function scheduleUpdate() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; updateScene(); }); }

  // ── 輪子：拿像素稿裡的銅帶當貼圖，每一列照圓柱投影取樣，轉動就是稿子本身的滾花在捲 ──
  let SPANS = null; const TILES = {};
  // 2026-11-06 面板第二版：輪子畫面縮成半高（wheel-spans.json 帶 ref＝原稿高 536，貼圖比例不變），
  // 點擊範圍改成整欄的 hit（含名牌與刻度）；明暗照原稿一格（1438/260 px）一階，不做連續漸層
  const ART = 1438 / 260;
  function wheel(node, hit) {
    hit = hit || node;
    const axis = node.dataset.axis, cv = node.querySelector('canvas'), g = cv.getContext('2d'); const tile = TILES[axis]; let W = 0, H = 0, D = 1, shade = null, K = 1;
    function size() { const r = node.getBoundingClientRect(); D = Math.min(2, global.devicePixelRatio || 1); W = Math.max(8, Math.round(r.width * D)); H = Math.max(8, Math.round(r.height * D)); cv.width = W; cv.height = H; shade = null; draw(); }
    function draw() {
      const sp = SPANS && SPANS[axis]; g.clearRect(0, 0, W, H); if (!sp || !tile || !tile.complete || !tile.naturalWidth) return; const v = state.p[axis];
      const sx = W / sp.w, sy = H / sp.h; const y0 = sp.y0 * sy, y1 = sp.y1 * sy, cy = (y0 + y1) / 2, R = (y1 - y0) / 2;
      const th = tile.naturalHeight; const scale = sy * ((sp.ref || sp.h) / 536); const off = (v * 4.2 + state.spin[axis]) * scale + (G.on ? G.pl[axis] * 5 * D : 0); K = D / scale;
      g.imageSmoothingEnabled = false;
      for (let y = Math.ceil(y0); y < Math.floor(y1); y++) { const k = (cy - y) / R; if (k <= -1 || k >= 1) continue;
        const row = sp.rows[Math.min(sp.rows.length - 1, Math.max(0, Math.floor(y / sy) - sp.y0))]; if (!row) continue;
        const u = R * Math.asin(k); let t = ((u + off) / scale) % th; if (t < 0) t += th;
        g.drawImage(tile, 0, Math.floor(t), tile.naturalWidth, 1, row[0] * sx, y, (row[1] - row[0]) * sx, 1); }
      if (!shade) { shade = document.createElement('canvas'); shade.width = W; shade.height = H; const sg = shade.getContext('2d'); const cell = ART * sy;
        for (let y = Math.ceil(y0); y < Math.floor(y1); y++) { const row = sp.rows[Math.min(sp.rows.length - 1, Math.max(0, Math.floor(y / sy) - sp.y0))]; if (!row) continue;
          const yc = y0 + (Math.floor((y - y0) / cell) + 0.5) * cell; const k = Math.max(-0.999, Math.min(0.999, (cy - yc) / R));   // 這一格中心的高度
          const c = Math.sqrt(1 - k * k); const dark = Math.round(Math.min(.85, Math.pow(1 - c, 1.2) * 0.95) * 10) / 10;
          if (dark > 0) { sg.fillStyle = `rgba(0,0,0,${dark})`; sg.fillRect(row[0] * sx, y, (row[1] - row[0]) * sx, 1); }
          const hl = c > 0.92 ? Math.round((c - 0.92) * 1.2 / 0.05) * 0.05 : 0;
          if (hl > 0) { sg.fillStyle = `rgba(255,240,200,${hl})`; sg.fillRect(row[0] * sx, y, (row[1] - row[0]) * sx, 1); } } }
      g.drawImage(shade, 0, 0);
    }
    if (tile) tile.addEventListener('load', draw);
    let drag = null;
    const sync = () => { hit.setAttribute('aria-valuenow', Math.round(state.p[axis])); draw(); };
    const setV = nv => { const v0 = state.p[axis]; state.p[axis] = Math.max(0, Math.min(100, nv)); sync(); sweep(axis, v0, state.p[axis]); scheduleUpdate(); };
    hit.addEventListener('pointerdown', e => { if (G.on) { try { hit.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); gGrab(axis, e); return; } cancelTravel(); drag = { t: e.timeStamp, s: 0, y: e.clientY, v: state.p[axis], ly: e.clientY, acc: 0 }; hit.setPointerCapture(e.pointerId); e.preventDefault(); ensureAudio(); cfg.onGesture?.(state.audioOn); });
    // 試用版：輪面貼著手指走（原本手指走 10 px 輪面只走 2 px），放手還會滑一段
    hit.addEventListener('pointermove', e => { if (G.on) { gMove(axis, e); return; } if (!drag) return; const now = e.timeStamp, p0 = state.p[axis], dy = e.clientY - drag.ly, nv = Math.max(0, Math.min(100, drag.v + (e.clientY - drag.y) * 0.2)); drag.s = drag.s * .6 + dy * .2 / Math.max(4, now - drag.t) * 400; drag.ly = e.clientY; drag.t = now; state.spin[axis] += dy * K - (nv - p0) * 4.2; setV(nv); });
    const end = e => { if (G.on) { drag = null; gRelease(axis, e); return; } const s = drag && e.timeStamp - drag.t < 70 ? drag.s : 0; if (Math.abs(s) > 16) coast(axis, s); if (drag) drag.v = state.p[axis]; drag = null; cfg.onGesture?.(state.audioOn); }; hit.addEventListener('pointerup', end); hit.addEventListener('pointercancel', () => { drag = null; if (G.on) gRelease(axis); });
    hit.addEventListener('wheel', e => { e.preventDefault(); if (G.on) { gWheel(axis, e); return; } ensureAudio(); cancelTravel(); setV(state.p[axis] - Math.sign(e.deltaY)); }, { passive: false });
    hit.addEventListener('keydown', e => { const up = e.key === 'ArrowUp' || e.key === 'ArrowRight', dn = e.key === 'ArrowDown' || e.key === 'ArrowLeft'; if (!up && !dn) return; e.preventDefault(); if (G.on) { gNudge(axis, (up ? 1 : -1) * (e.shiftKey ? 6 : 1.5)); return; } cancelTravel();
      setV(state.p[axis] + (up ? 1 : -1) * (e.shiftKey ? 10 : 1)); });
    new ResizeObserver(size).observe(node); size();
    // spin：輪面多轉 dy 像素；dp＝同一下已經由位置帶動的量，扣掉，輪面才會剛好貼著手指走
    return { draw, sync, set: setV, spin: (dy, dp) => { state.spin[axis] += dy * K - (dp || 0) * 4.2; } };
  }

  // ── 掃描：輪子從 v0 轉到 v1，這段路上（其他兩軸在半徑內）的卡依序閃過去 ──
  const queue = []; let qTimer = 0;
  // 只在滾筒顯示的那一格裡找最近的一張（2026-10-24 玩家回饋：滾筒停在沸騰，卻選到恍惚的盤）——
  // 百分位空間的最近點常常落在門檻另一側；這格一張都沒有才放寬到全部
  function targetCell() { const t = target(); return cellOf(t.x, t.y, t.z); }
  function nearest() { const p = state.p, tc = targetCell(); let best = -1, bd = Infinity, any = 0, ad = Infinity;
    for (let i = 0; i < N; i++) { if (!passes(i)) continue; const c = CARDS[i]; const d = (c.px - p.x) ** 2 + (c.py - p.y) ** 2 + (c.pz - p.z) ** 2; if (d < ad) { ad = d; any = i; } if (c.cell === tc && d < bd) { bd = d; best = i; } }
    if (ad === Infinity) return null;   // 篩選後一張都不剩
    return CARDS[best >= 0 ? best : any]; }
  function sweep(axis, v0, v1) {
    if (v0 === v1) return; lastTurn = performance.now(); stopPreview(); armPreview(); hideHolo(); sfxTurn(axis, v0, v1);
    const o = axis === 'x' ? ['py', 'pz'] : axis === 'y' ? ['px', 'pz'] : ['px', 'py']; const key = 'p' + axis;
    const R = SWEEP_R; const a = Math.min(v0, v1), b = Math.max(v0, v1), r2 = R * R; const p = { px: state.p.x, py: state.p.y, pz: state.p.z }; const hit = [];
    for (let i = 0; i < N; i++) { if (!passes(i)) continue; const c = CARDS[i]; const v = c[key]; if (v1 > v0) { if (v <= a || v > b) continue; } else { if (v < a || v >= b) continue; }
      const d = (c[o[0]] - p[o[0]]) ** 2 + (c[o[1]] - p[o[1]]) ** 2; if (d <= r2) hit.push(c); }
    hit.sort((u, w) => v1 > v0 ? u[key] - w[key] : w[key] - u[key]);
    for (const c of hit) queue.push(c); while (queue.length > 14) queue.shift();
    if (!qTimer) pump();
  }
  function pump() { qTimer = 0; const c = queue.shift(); if (!c) return; scan(c); qTimer = setTimeout(pump, queue.length > 8 ? 30 : 55); }
  const OTHER = { x: ['py', 'pz'], y: ['px', 'pz'], z: ['px', 'py'] };
  function clearQueue() { queue.length = 0; clearTimeout(qTimer); qTimer = 0; }
  // ── 搜尋：找到的那張，三顆輪子依序轉過去（能量→質地→色溫），轉的路上照樣掃過沿途的唱片 ──
  let travelTok = 0;
  let traveling = false;   // 轉台動畫走到一半（電台撥下去時不要先播路上那張，到站自己會播）
  let travelDest = null;   // 正在轉往哪一張（唱片櫃在轉往搜尋那張的路上讀回來：不取消，見 filterChanged）
  // 試用版：放手會滑一段，像飛輪；碰輪子、搜尋、換模式就停，撞到底也停
  let glide = 0;
  function coast(axis, s) {
    if (RM_FX) return; const my = ++glide, w = WHEELS[axis]; let last = performance.now(); s = clamp(s, -170, 170);
    const step = now => { if (my !== glide || G.on || !state.visible) return; const dt = Math.min(.05, Math.max(0, (now - last) / 1000)), p0 = state.p[axis], dv = s * dt; last = now; const nv = clamp(p0 + dv, 0, 100); w.spin(dv * 5, nv - p0); w.set(nv); s *= Math.exp(-dt * 2.6);
      if (Math.abs(s) < 3 || nv === 0 || nv === 100) return; requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function cancelTravel() { glide++; travelTok++; traveling = false; travelDest = null; }
  function travelTo(c, quiet) {
    const tok = ++travelTok; let k = 0, done; traveling = true; travelDest = c;
    const finished = new Promise(r => { done = r; });
    if (!quiet) ensureAudio(); stopPreview(); clearQueue();   // quiet：不是使用者手勢觸發（網址參數），不能拿來解鎖音訊
    const leg = () => {
      if (tok !== travelTok) { done(false); return; }
      if (k >= 3) { traveling = false; travelDest = null; clearQueue(); previewCard = null; scan(c); scheduleUpdate(); armPreview(); done(true); return; }
      const axis = ['x', 'y', 'z'][k++], from = state.p[axis], to = c['p' + axis], dist = Math.abs(to - from);
      if (dist < 0.05) { leg(); return; }
      const dur = Math.min(1000, 280 + dist * 10), t0 = performance.now();
      const tick = now => {
        if (tok !== travelTok) return;
        const u = Math.min(1, (now - t0) / dur), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        const v0 = state.p[axis]; state.p[axis] = from + (to - from) * e; WHEELS[axis]?.sync(); sweep(axis, v0, state.p[axis]); scheduleUpdate();
        if (u < 1) requestAnimationFrame(tick); else setTimeout(leg, 110);
      };
      requestAnimationFrame(tick);
    };
    leg();
    return finished;
  }
  // 英式拼法照美式比（favourite＝favorite、colour＝color）：兩邊都換，不會漏
  const norm = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/our/g, 'or').replace(/[\s\-_.,'’"!?:;()\[\]\/&+*~]+/g, '');
  let SEARCH = null;
  function findCards(q) {
    const toks = String(q).trim().split(/\s+/).map(norm).filter(Boolean); if (!toks.length) return [];
    if (!SEARCH) SEARCH = CARDS.map(c => ({ c, a: norm(c.card.artist + (c.card.alias || '')), b: norm(c.card.album) }));
    const all = toks.join(''), out = [];
    for (const r of SEARCH) { const hay = r.a + '|' + r.b; if (!toks.every(t => hay.includes(t))) continue;
      // 藝人＋專輯整串相符 +120（2026-11-15：遊戲「在頻率光譜找它」帶「藝人 專輯」進來，同名專輯（はっぴいえんど／Gal Costa）不會轉到別張）
      let sc = 0; if (r.a + r.b === all) sc += 120; if (r.b === all || r.a === all) sc += 100; if (r.b.startsWith(all)) sc += 40; if (r.a.startsWith(all)) sc += 30; if (hay.includes(all)) sc += 10; sc -= (r.a.length + r.b.length) * 0.01;
      out.push([sc, r.c]); }
    out.sort((u, w) => w[0] - u[0]); return out.slice(0, 50).map(x => x[1]);
  }
  let sugg = [], suggAt = -1, suggTimer = 0;
  function renderSugg(open) {
    const q = el.search.value.trim(); const show = open && !!q;
    el.sugg.hidden = !show; el.search.setAttribute('aria-expanded', String(show)); if (!show) return;
    if (!sugg.length) { el.sugg.innerHTML = '<div class="none">卡池裡找不到這張</div>'; return; }
    el.sugg.innerHTML = sugg.map((c, i) => { const cv = c.card.coverUrl;
      return `<button class="tune-sg" type="button" role="option" id="tuneSg${i}" data-i="${i}" aria-selected="${i === suggAt}" style="--cc:${CELL_COLOR[c.cell]}">${cv ? `<img src="${esc(cv)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : '<span class="ph"></span>'}<span class="a">${esc(c.card.artist)}</span><span class="b">${esc(c.card.album)}</span></button>`; }).join('');
    if (suggAt >= 0) { el.search.setAttribute('aria-activedescendant', 'tuneSg' + suggAt); el.sugg.querySelector(`[data-i="${suggAt}"]`)?.scrollIntoView({ block: 'nearest' }); } else el.search.removeAttribute('aria-activedescendant');
    watchSuggCovers();
  }
  // 卡池列不帶封面：清單捲到哪張才去查（同時最多 4 張），查到的記在卡上，下次直接用
  // （2026-10-24 店主：搜尋清單有幾張沒封面——其實只有預覽過的才有）
  let suggIO = null, coverBusy = 0; const coverQ = [];
  function pumpCovers() {
    while (coverBusy < 4 && coverQ.length) {
      const c = coverQ.shift(); if (c.card.coverUrl || c.listCoverTried) continue; c.listCoverTried = true; coverBusy++;
      Promise.resolve((cfg.listCover || cfg.resolveCover)(c.card)).then(url => {
        if (!url) return; c.card.coverUrl = url;
        const ph = el.sugg.querySelector(`[data-i="${sugg.indexOf(c)}"] .ph`); if (ph) ph.outerHTML = `<img src="${esc(url)}" alt="" referrerpolicy="no-referrer">`;
      }).catch(() => {}).finally(() => { coverBusy--; pumpCovers(); });
    }
  }
  function watchSuggCovers() {
    suggIO?.disconnect(); coverQ.length = 0;
    if (!(cfg.listCover || cfg.resolveCover) || typeof IntersectionObserver !== 'function') return;
    suggIO = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { suggIO.unobserve(e.target); const c = sugg[+e.target.dataset.i]; if (c) coverQ.push(c); } pumpCovers(); }, { root: el.sugg, rootMargin: '120px 0px' });
    el.sugg.querySelectorAll('.tune-sg').forEach(b => { if (b.querySelector('.ph')) suggIO.observe(b); });
  }
  function chooseSugg(i) {
    const c = sugg[i]; if (!c) return;
    el.search.value = `${c.card.artist} — ${c.card.album}`; sugg = []; suggAt = -1; renderSugg(false); el.search.blur();
    sfxClick(); if (G.on) gSetMode('scan'); pinned = c; travelTo(c);
  }
  function wireSearch() {
    el.search.addEventListener('input', () => { clearTimeout(suggTimer); suggTimer = setTimeout(() => { sugg = findCards(el.search.value); suggAt = sugg.length ? 0 : -1; renderSugg(true); }, 70); });
    el.search.addEventListener('focus', () => { if (G.on) gFocus(); hideHolo(); if (el.search.value.includes(' — ')) el.search.select(); else if (sugg.length) renderSugg(true); });
    el.search.addEventListener('blur', () => setTimeout(() => { renderSugg(false); if (G.on) { if (document.activeElement !== el.search) gBlur(); return; } if (previewCard && performance.now() - lastTurn > 700 && document.activeElement !== el.search) showHolo(previewCard); }, 160));
    el.search.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!sugg.length) return; e.preventDefault(); suggAt = (suggAt + (e.key === 'ArrowDown' ? 1 : -1) + sugg.length) % sugg.length; renderSugg(true); }
      else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(suggTimer); if (!sugg.length) { sugg = findCards(el.search.value); suggAt = sugg.length ? 0 : -1; } if (sugg.length) chooseSugg(Math.max(0, suggAt)); else renderSugg(true); }
      else if (e.key === 'Escape') { renderSugg(false); }
    });
    el.sugg.addEventListener('pointerdown', e => e.preventDefault());   // 點選項時不要先讓輸入框失焦把清單收掉
    el.sugg.addEventListener('click', e => { const b = e.target.closest('.tune-sg'); if (b) chooseSugg(+b.dataset.i); });
    el.searchGo.addEventListener('click', () => { const q = el.search.value.trim(); if (!q || q.includes(' — ')) { el.search.value = ''; el.search.focus(); return; } sugg = findCards(q); suggAt = sugg.length ? 0 : -1; if (sugg.length) chooseSugg(0); else { el.search.focus(); renderSugg(true); } });
  }
  // ── 彩蛋拉霸（2026-11-20 店主：「轉到台北順起來的時候，下面的顯示器快速旋轉，像拉霸台一樣，然後停下來顯示：11/28 回家投票 戒慎恐懼」；排法店主選 D）──
  // 每顆滾筒（頻率四顆、水表五顆、篩選三顆）蓋一條字條：前面一串隨機字、最後一格是目標字，由左而右依序減速停住、每停一顆喀一聲。
  // 原本的字條只是藏起來（照常更新），轉離彩蛋就把拉霸條拿掉、露出原本的顯示。
  let slotOn = false, slotT = [];
  function slotStart() {
    if (slotOn || !el.console) return; slotOn = true;
    const OR = EGG.color, CR = '#fbf7f0', AXC = ['靜', '躁', '輕', '重', '冷', '暖'], CELLS = ORDER.map(k => NAMES[k]), DIG = '0123456789'.split('');
    const reels = [];
    [el.dx, el.dy, el.dz, el.dcell].forEach((d, i) => reels.push({ d, t: ['回', '家', '▶', '投票'][i], pool: i === 3 ? CELLS : AXC, rh: '6.259cqw',
      st: `font-size:${i === 2 ? 3 : 4.2}cqw;color:${OR};${i === 3 ? 'letter-spacing:.1em;--pl:.1em' : ''}`, stop: 700 + i * 260 }));
    el.lcd.querySelectorAll('.tune-odo').forEach((d, i) => reels.push({ d, t: '11/28'[i], pool: DIG, rh: '5.2cqw', st: `font-size:4.4cqw;color:${OR}`, stop: 1800 + i * 150 }));
    el.console.querySelectorAll('.tune-flt .fdrum').forEach((d, i) => { const k = d.parentElement.dataset.k;
      reels.push({ d, t: ['▶', '戒慎恐懼', '◀'][i], pool: FILTER_OPTS[k].map(o => o[1]), rh: '4.8cqw', st: `font-size:${i === 1 ? 3.27 : 2.6}cqw;color:${CR}`, stop: 2700 + i * 300 }); });
    for (const r of reels) {
      const n = Math.round(r.stop / 45) + 6, items = [];
      for (let k = 0; k < n; k++) items.push(r.pool[Math.floor(Math.random() * r.pool.length)]);
      items.push(r.t, r.pool[Math.floor(Math.random() * r.pool.length)]);   // 目標字下面再墊一格，停住時上下都看得到鄰格（跟平常的滾筒一樣）
      const box = document.createElement('div'); box.className = 'tune-slot'; box.style.cssText = `--rh:${r.rh};${r.st}`;
      box.innerHTML = `<div class="ss">${items.map(x => `<span>${esc(x).replace(/★/g, STAR)}</span>`).join('')}</div>`;
      r.d.appendChild(box); r.d.classList.add('slotting');
      const ss = box.firstElementChild; ss.style.transform = 'translateY(0)'; ss.getBoundingClientRect();
      ss.style.transition = `transform ${r.stop}ms cubic-bezier(.3,.55,.35,1.05)`; ss.style.transform = `translateY(calc(var(--rh) * ${-n}))`;
      slotT.push(setTimeout(() => sfxClick(), r.stop));
    }
    const end = Math.max(...reels.map(r => r.stop)); let t0 = performance.now();
    slotT.push(setTimeout(() => el.console.querySelectorAll('.tune-fled').forEach(l => l.classList.add('on')), end + 60));   // 全部停住：三顆篩選燈一起亮
    const tick = () => { if (!slotOn || performance.now() - t0 > end - 120) return; sfxTick(); slotT.push(setTimeout(tick, 75)); }; tick();
  }
  function slotStop() {
    if (!slotOn) return; slotOn = false; slotT.forEach(clearTimeout); slotT = [];
    el.console.querySelectorAll('.tune-slot').forEach(n => n.remove()); el.console.querySelectorAll('.slotting').forEach(n => n.classList.remove('slotting'));
    syncFilterUI?.(false);   // 篩選燈回到實際狀態
  }
  function scan(c) {
    if (c === previewCard) return; previewCard = c; light(c); armPreview(); hideHolo();
    if (c.egg) slotStart(); else slotStop();
    const card = c.card; const cover = card.coverUrl || '';
    el.now.hidden = false;
    el.now.innerHTML = `${cover ? `<img src="${esc(cover)}" alt="" referrerpolicy="no-referrer">` : `<div class="ph">♪</div>`}<div class="t"><div class="a">${esc(card.artist)}</div><div class="b">${esc(card.album)}</div><span class="c" style="--cc:${CELL_COLOR[c.cell]}"><i></i>${NAMES[c.cell]}<span class="np" id="tuneNp"></span></span></div><i class="dot"></i>`;
  }
  // 封面：卡池裡沒帶，停下來那一張才交給呼叫端查（card_catalog／worker），查過就記住；掃過去的不查
  function settleCover(c) {
    const card = c.card; if (card.coverUrl || c.coverTried || !cfg.resolveCover) return; c.coverTried = true;
    cfg.resolveCover(card).then(url => { if (url && previewCard === c) { card.coverUrl = url; const ph = el.now.querySelector('.ph'); if (ph) ph.outerHTML = `<img src="${esc(url)}" alt="" referrerpolicy="no-referrer">`; if (holoCard === c) setHoloCover(url); } }).catch(() => {});
  }

  // ── 試聽：停下來 0.7 秒就播站上的固定試聽（電台式硬切，不淡入淡出；轉動就停） ──
  let playing = null;
  function stopPreview() { clearTimeout(idleTimer); if (!playing) return; playing = null; try { cfg.player?.stop?.(); } catch (_) {} setNowPlaying(false); }
  // 停下來那張跟滾筒的格對不上就換成這格最近的（2026-10-24）；搜尋找來的那張（pinned）不換：百分位平台邊緣停穩後可能差一格，
  // 不然 ?q= 帶進來的（遊戲「在頻率光譜找它」316 張有 5 張、全星圖 367 張）0.7 秒後會被換成別張（2026-11-15）
  function armPreview() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (previewCard && !previewCard.egg && previewCard !== pinned && previewCard.cell !== targetCell()) { const c = nearest(); if (c !== previewCard) { scan(c); return; } } if (previewCard) { settleCover(previewCard); showHolo(previewCard); } if (state.audioOn) playPreview(); }, 450); }
  // 懸浮封面：停穩（跟試聽同一個 0.7 秒）才開機，一轉動就關
  let holoCard = null;
  // 封面放大成螢幕要清楚一點、又不要抓原圖：CAA 取 500 px 縮圖，Apple 換 600×600
  const holoSrc = u => u.replace(/(coverartarchive\.org\/release(?:-group)?\/[^/]+\/front)$/, '$1-500').replace(/\/\d+x\d+bb\./, '/600x600bb.');
  // 封面載好才開機（不然先閃一個 ♪ 再換圖）；卡池沒帶封面就等 settleCover 查到，4 秒還沒有就用 ♪ 開
  let holoT = 0; const HOLO_PH = '<div class="ph"><b style="font-size:3em;font-weight:400;letter-spacing:0">♪</b>NO COVER</div>';
  function holoOn() { clearTimeout(holoT); if (!holoCard || el.holo.classList.contains('on')) return; placeHolo(); if (holoCard.egg) { drawRibbon(); boatStart(); } el.holo.classList.remove('closing'); el.holo.classList.add('on'); FX.target = 1; el.now.classList.add('is-tucked'); el.hint.classList.add('is-tucked'); }
  function holoFace(html) { el.holo.querySelector('.tune-holo-cv').innerHTML = html; }
  function setHoloCover(url) {
    const c = holoCard; if (!c) return;
    const load = (src, fallback) => { const im = new Image(); im.referrerPolicy = 'no-referrer';
      // 直接把載好的這個 Image 放進去：另建一個 <img> 在 iOS 會先空一格再解碼，看起來像閃一下；晚到（已先用 ♪ 開機）就淡入
      im.onload = () => { if (holoCard !== c) return; const cv = el.holo.querySelector('.tune-holo-cv'), late = el.holo.classList.contains('on'); im.alt = '';
        if (late) { im.style.opacity = '0'; im.style.transition = 'opacity .35s'; requestAnimationFrame(() => requestAnimationFrame(() => { im.style.opacity = ''; })); }
        cv.replaceChildren(im); holoOn(); };
      im.onerror = () => { if (holoCard !== c) return; if (fallback) load(fallback); else { holoFace(HOLO_PH); holoOn(); } };
      im.src = src; };
    const hi = holoSrc(url); load(hi, hi !== url ? url : '');
  }
  function showHolo(c) {
    if (!state.holo || !state.visible || !el.holo || holoCard === c || document.activeElement === el.search) return;
    holoCard = c; const col = CELL_COLOR[c.cell] || '#5ee6f0', n = parseInt(col.slice(1), 16);
    el.holo.classList.remove('on', 'lift'); clearTimeout(holoT);
    el.holo.style.setProperty('--rgb', `${n >> 16},${(n >> 8) & 255},${n & 255}`); FX.rgb = [n >> 16, (n >> 8) & 255, n & 255]; seedFx();
    el.holo.querySelector('.tune-holo-hd .c em').textContent = NAMES[c.cell] || '';
    el.holo.querySelector('.tune-holo-ft .xyz').textContent = `E${fmt(c.x)} T${fmt(c.y)} W${fmt(c.z)}`;
    el.holo.querySelector('.tune-holo-ft .bars').innerHTML = [c.x, c.y, c.z].map(v => `<i style="height:${Math.round(20 + 80 * Math.max(0, Math.min(1, (v + 1) / 2)))}%"></i>`).join('') + '<i style="height:35%"></i><i style="height:70%"></i>';
    { const np = document.getElementById('tuneNp'), hn = document.getElementById('tuneHoloNp'); if (np && hn) { hn.innerHTML = np.innerHTML; hn.className = np.className; } }
    el.holo.querySelector('.tune-holo-t b').textContent = c.card.album; el.holo.querySelector('.tune-holo-t span').textContent = c.card.sub || c.card.artist;
    el.holo.classList.toggle('egg', !!c.egg);
    holoT = setTimeout(() => { if (holoCard === c && !el.holo.classList.contains('on')) { holoFace(HOLO_PH); holoOn(); } }, 4000);
    if (c.card.coverUrl) setHoloCover(c.card.coverUrl);
  }
  // 投影光（柔光版，一體成形）：同一套光——每條光絲從星星射向板子上的某一點（落點散在板子範圍外擴 10%）再多伸 10–40px，
  // 底下墊一層「星星＋板子四角」凸包的柔光（radial gradient＋shadowBlur 讓邊緣化開）。星星在旁邊時看起來是扇形光束，
  // 星星滑到板子後面時，凸包收成板子本身、只剩板緣一圈柔光，光絲只有伸出板緣的那一小段看得到——同一束光連續變化，不換畫法
  const FX = { level: 0, target: 0, rgb: [94, 230, 240], rays: [], last: 0, ctx: null, W: 0, H: 0 };
  const RM_FX = !!global.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function seedFx() {
    const R = Math.random; FX.rays = [];
    for (let i = 0; i < 150; i++) FX.rays.push({ u: R() * 1.2 - .1, v: R() * 1.2 - .1, ext: 10 + R() * 30, a: .09 + R() * R() * .34, w: .5 + R() * 1.1, ph: R() * 6.28, sp: .6 + R() * 2.2 });
  }
  // 凸包（Andrew monotone chain），點數很少
  function hull(P) {
    P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = []; for (const p of P) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of P.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function drawFx() {
    const cv = el.fx, now = performance.now(), dt = Math.min(.05, (now - (FX.last || now)) / 1000); FX.last = now;
    FX.level += (FX.target - FX.level) * Math.min(1, dt * (FX.target ? 4 : 7)); if (FX.target === 0 && FX.level < .01) FX.level = 0;
    const D = Math.min(2, global.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if (!FX.ctx || FX.W !== W || FX.H !== H) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); FX.W = W; FX.H = H; FX.ctx = cv.getContext('2d'); }
    const g = FX.ctx; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    const sp = litScreenPos(); if (!sp || FX.level <= 0) return;
    const sr = el.stage.getBoundingClientRect(), q = el.holo.querySelector('.tune-holo-scr').getBoundingClientRect();
    const x = sp.x - sr.left, y = sp.y - sr.top, L = q.left - sr.left, T = q.top - sr.top, Rr = q.right - sr.left, B = q.bottom - sr.top, PW = Rr - L, PH = B - T;
    const C = [[L, T], [Rr, T], [Rr, B], [L, B]], far = Math.max(40, ...C.map(([u, v]) => Math.hypot(u - x, v - y)));
    const [r, gg, b] = FX.rgb, rgba = a => `rgba(${r},${gg},${b},${a})`, lv = FX.level, t = now / 1000;
    g.globalCompositeOperation = 'lighter';
    // 柔光：星星＋板子四角的凸包
    const hp = hull([[x, y], ...C]), gr0 = g.createRadialGradient(x, y, 0, x, y, far);
    gr0.addColorStop(0, rgba(.34 * lv)); gr0.addColorStop(.4, rgba(.12 * lv)); gr0.addColorStop(1, rgba(.05 * lv));
    g.save(); g.shadowColor = rgba(.5 * lv); g.shadowBlur = 22; g.fillStyle = gr0; g.beginPath(); hp.forEach(([u, v], k) => k ? g.lineTo(u, v) : g.moveTo(u, v)); g.closePath(); g.fill(); g.restore();
    // 細光絲：星星 → 板子上的落點，再多伸一小段
    for (const ry of FX.rays) {
      const px = L + (ry.u + Math.sin(t * .6 + ry.ph) * .006) * PW, py = T + ry.v * PH, dx = px - x, dy = py - y, d = Math.hypot(dx, dy) || 1, l = d + ry.ext;
      const ex = x + dx / d * l, ey = y + dy / d * l, al = ry.a * lv * (RM_FX ? 1 : .55 + .45 * Math.sin(t * ry.sp + ry.ph));
      const gr = g.createLinearGradient(x, y, ex, ey); gr.addColorStop(0, rgba(al)); gr.addColorStop(Math.min(.98, d / l), rgba(al * .6)); gr.addColorStop(1, rgba(0));
      g.strokeStyle = gr; g.lineWidth = ry.w; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
    }
    // 光源：光暈＋慢慢轉的斷續光環（在板子後面時自然被擋住）
    const gl = g.createRadialGradient(x, y, 0, x, y, 30); gl.addColorStop(0, `rgba(255,255,255,${.95 * lv})`); gl.addColorStop(.22, rgba(.85 * lv)); gl.addColorStop(.6, rgba(.22 * lv)); gl.addColorStop(1, rgba(0));
    g.fillStyle = gl; g.beginPath(); g.arc(x, y, 30, 0, 6.283); g.fill();
    g.strokeStyle = rgba(.75 * lv); g.lineWidth = 1.6; const rot = RM_FX ? 0 : t * .9;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x, y, 13, 13 * .55, 0, rot + k * 2.094, rot + k * 2.094 + 1.3); g.stroke(); }
    g.globalCompositeOperation = 'source-over';
  }
  // 星圖的橫移與縮放（camera.setViewOffset、camera.zoom）都在 render loop 裡緩動；板子收起、縮回星星之後才回到原位原大小。
  // --dx/--dy＝星星相對板子中心的位移：開機時板子從那裡飛出來、收起時縮回那裡
  // cur/target：橫移（正＝星圖往左）；y/ytarget：直移（目前維持 0）；z/ztarget：星圖縮放（板子開著時退後一點，0.86）
  const VIEW = { cur: 0, target: 0, y: 0, ytarget: 0, z: 1, ztarget: 1, last: 0, backT: 0, swayT: 0, zoomT: 0 };
  function slideView() {
    const now = performance.now(), dt = Math.min(.05, (now - (VIEW.last || now)) / 1000); VIEW.last = now;
    if (VIEW.cur === VIEW.target && VIEW.cur === 0 && VIEW.y === VIEW.ytarget && VIEW.y === 0 && VIEW.z === VIEW.ztarget && VIEW.z === 1) return;
    const k = Math.min(1, dt * (RM_FX ? 60 : 5)), kz = Math.min(1, dt * (RM_FX ? 60 : VIEW.ztarget < VIEW.z ? 6 : 3));   // 退後跟板子彈出一樣快（前段最快），回來慢一點
    VIEW.cur += (VIEW.target - VIEW.cur) * k; if (Math.abs(VIEW.target - VIEW.cur) < .3) VIEW.cur = VIEW.target;
    VIEW.y += (VIEW.ytarget - VIEW.y) * k; if (Math.abs(VIEW.ytarget - VIEW.y) < .3) VIEW.y = VIEW.ytarget;
    VIEW.z += (VIEW.ztarget - VIEW.z) * kz; if (Math.abs(VIEW.ztarget - VIEW.z) < .002) VIEW.z = VIEW.ztarget;
    const w = el.gl.clientWidth, h = el.gl.clientHeight; if (!w || !h) return;
    camera.zoom = VIEW.z;
    if (VIEW.cur === 0 && VIEW.y === 0) camera.clearViewOffset(); else camera.setViewOffset(w, h, VIEW.cur, VIEW.y, w, h);   // 兩者都會 updateProjectionMatrix
  }
  function placeHolo() {
    FOLLOW.x = FOLLOW.y = 0; el.holo.style.setProperty('--fx', '0px'); el.holo.style.setProperty('--fy', '0px');
    const sp = litScreenPos(), sr = el.stage.getBoundingClientRect(), W = el.holo.offsetWidth;
    FOLLOW.on = !!sp && THREE_OK;
    if (!sp) { el.holo.style.left = ''; el.holo.style.removeProperty('--dx'); el.holo.style.setProperty('--dy', '40%'); return; }
    // 開機順序（2026-10-26 店主）：板子直直彈到中間的同一刻星圖就往後退一點（縮小），接著板子從中間開始跟著轉角慢慢飄
    // （起點相位在 A、B 正中，不先拉到左右側），星圖從原地往反方向飄；第一步往星星的另一側。
    // 幅度只有到左右界的一半（店主：看得到光束、但不要飄到邊邊）
    const b = holoBounds(), cx = Math.max(b.lo, Math.min(b.hi, sr.width / 2)), starRight = sp.x - sr.left > sr.width / 2;
    const amp = Math.max(0, Math.min(cx - b.lo, b.hi - cx)) / 2, cxA = starRight ? cx - amp : cx + amp, cxB = starRight ? cx + amp : cx - amp;   // 左右對稱，中點＝中間
    el.holo.style.left = cx + 'px';
    const fzA = starZone(cxA, W, sr.width), fzB = starZone(cxB, W, sr.width);
    // 星星與板子反方向飄的比例（同拖曳）；星星起點＝開機時它所在的位置（s0 在搖擺開始那一格才記），板子起點＝中間
    Object.assign(FOLLOW, { base: cx, cxA, cxB, ratio: Math.max(-3, Math.min(-.3, (fzB - fzA) / (cxB - cxA || 1))), p0: cx, s0: null, az0: null, ph0: Math.PI / 2, drag: null });
    // 板子彈出的同一格星圖就開始往後退（2026-10-26 店主：要同時，不是彈完才退）
    clearTimeout(VIEW.backT); clearTimeout(VIEW.zoomT); VIEW.ztarget = .86;
    FOLLOW.t0 = performance.now() + 350;
    const hr = el.holo.getBoundingClientRect();
    el.holo.style.setProperty('--dx', (sp.x - hr.left - hr.width / 2).toFixed(1) + 'px'); el.holo.style.setProperty('--dy', (sp.y - hr.top - hr.height / 2).toFixed(1) + 'px');
  }
  // 星圖與板子跟著星圖的轉角慢慢互換位置（2026-10-26 店主：星圖在左、視窗在右時，星圖慢慢飄向右、視窗慢慢飄向左，反之亦然）：
  // 開機時記下兩端——A＝現在這樣（板子貼一邊、星星在另一邊空位正中）、B＝左右對調——之後依星圖自轉／拖曳轉過的方位角，
  // u＝(1−cos 2Δ)/2 在 A、B 之間來回（轉 90° 換一次邊），板子照 u 平移、整片星圖用 view offset 把星星推到對應位置。
  // 玩家可以拖曳板子（2026-10-26 店主）：抓板子上半（標頭＋封面；下半壓在搜尋列上，留給搜尋列點）拖到哪就停哪，
  // 拖的時候星圖照「左右相反方向飄」的同一套規則跟著動（店主）：板子往左拖，星圖緩緩往右飄，反之亦然，比例跟自動互換一樣
  // （星星位移＝板子位移 ×(fzB−fzA)/(cxB−cxA)，是負的）；上下拖星圖不動。放開後以現在的板子與星星位置當 A、左右鏡像當 B，照轉角繼續互換
  const FOLLOW = { on: false, az0: 0, ph0: 0, t0: 0, ratio: -1, p0: 0, s0: 0, base: 0, cxA: 0, cxB: 0, fzA: 0, fzB: 0, x: 0, y: 0, last: 0, drag: null };
  function holoBounds() {
    const sr = el.stage.getBoundingClientRect(), W = el.holo.offsetWidth, hud = el.stage.querySelector('.tune-hud').getBoundingClientRect();
    return { sr, W, lo: Math.max(8, Math.round(hud.left - sr.left + 34 + 8)) + W / 2, hi: sr.width - 8 - (G.on ? 40 : 0) - W / 2 };   // 板子中心的左右界（左邊讓開按鈕欄）
  }
  // 板子中心在 cx 時，星星該在的位置：板子另一側空位的正中
  const starZone = (cx, W, sw) => cx > sw / 2 ? (cx - W / 2) / 2 : (cx + W / 2 + sw) / 2;
  function followHolo() {
    const now = performance.now(), dt = Math.min(.05, (now - (FOLLOW.last || now)) / 1000); FOLLOW.last = now;
    if (!FOLLOW.on || FOLLOW.drag || !controls?.getAzimuthalAngle || !el.holo.classList.contains('on') || el.holo.classList.contains('lift')) return;
    if (now < FOLLOW.t0) return;   // 彈到中間那一下先做完
    const sp = litScreenPos(); if (!sp) return;
    const sr = el.stage.getBoundingClientRect(), raw = sp.x - sr.left + VIEW.cur;   // 星星不含橫移時的位置
    const az = controls.getAzimuthalAngle(); if (FOLLOW.az0 === null) FOLLOW.az0 = az; if (FOLLOW.s0 === null) FOLLOW.s0 = sp.x - sr.left;
    // 自轉方向是方位角遞減，ph0＝π/2 時 u 從 0.5 往 0（A）走
    const u = (1 - Math.cos(2 * (az - FOLLOW.az0) + FOLLOW.ph0)) / 2, pos = FOLLOW.cxA + (FOLLOW.cxB - FOLLOW.cxA) * u;
    const star = FOLLOW.s0 + FOLLOW.ratio * (pos - FOLLOW.p0);
    VIEW.target = Math.max(-sr.width * .6, Math.min(sr.width * .6, raw - star));
    FOLLOW.x += (pos - FOLLOW.base - FOLLOW.x) * (RM_FX ? 1 : Math.min(1, dt * 5));
    el.holo.style.setProperty('--fx', FOLLOW.x.toFixed(1) + 'px');
  }
  function wireHoloDrag() {
    const grab = e => {
      if (!el.holo.classList.contains('on') || el.holo.classList.contains('lift') || (e.button && e.button !== 0)) return;
      e.preventDefault(); e.stopPropagation();
      const hr = el.holo.getBoundingClientRect(), sr = el.stage.getBoundingClientRect();
      const sp = litScreenPos(), ratio = FOLLOW.ratio;
      FOLLOW.drag = { id: e.pointerId, px: e.clientX, py: e.clientY, x: FOLLOW.x, y: FOLLOW.y, top0: hr.top - sr.top - FOLLOW.y, vx: VIEW.target, star: sp ? sp.x - sr.left + VIEW.cur - VIEW.target : 0, ratio };
      e.currentTarget.setPointerCapture?.(e.pointerId); el.holo.classList.add('dragging');
    };
    const move = e => {
      const d = FOLLOW.drag; if (!d || e.pointerId !== d.id) return;
      const b = holoBounds(), rdB = el.readout.getBoundingClientRect().bottom - b.sr.top + 4;
      FOLLOW.x = Math.max(b.lo - FOLLOW.base, Math.min(b.hi - FOLLOW.base, d.x + e.clientX - d.px));
      FOLLOW.y = Math.max(rdB - d.top0, Math.min(b.sr.height * .2, d.y + e.clientY - d.py));
      el.holo.style.setProperty('--fx', FOLLOW.x.toFixed(1) + 'px'); el.holo.style.setProperty('--fy', FOLLOW.y.toFixed(1) + 'px');
      if (THREE_OK) VIEW.target = Math.max(-b.sr.width * .6, Math.min(b.sr.width * .6, d.vx - d.ratio * (FOLLOW.x - d.x)));   // 星圖往反方向緩緩飄（slideView 緩動）
    };
    const drop = e => {
      const d = FOLLOW.drag; if (!d || e.pointerId !== d.id) return; FOLLOW.drag = null; el.holo.classList.remove('dragging');
      if (G.on && e.type === 'pointerup' && Math.hypot(e.clientX - d.px, e.clientY - d.py) < 7) gTapBoard(e);
      const b = holoBounds(), cxA = FOLLOW.base + FOLLOW.x, cxB = Math.max(b.lo, Math.min(b.hi, b.sr.width - cxA));
      const fzA = d.star + d.ratio * (FOLLOW.x - d.x);   // 星星最後該停的位置（星圖可能還在飄），B 端左右鏡像
      Object.assign(FOLLOW, { cxA, cxB, ratio: d.ratio, p0: cxA, s0: fzA, az0: controls?.getAzimuthalAngle?.() || 0, ph0: 0, t0: 0 });
    };
    for (const n of [el.holo.querySelector('.tune-holo-hd'), el.holo.querySelector('.tune-holo-cv')]) {
      n.addEventListener('pointerdown', grab); n.addEventListener('pointermove', move); n.addEventListener('pointerup', drop); n.addEventListener('pointercancel', drop);
    }
  }
  // 洋流飄帶：一條帶子沿板子外圍的圓角矩形繞一圈。「洋流」照實物是直式：沿著帶子方向一字一字往下排（洋在前、流在後），
  // 每個字轉成「字的下方＝帶子前進方向」，每組後面留空。每格把所有字沿路徑往前推一點（getPointAtLength），兩側小字紋的 dashoffset 跟著推。
  // 每組間距撐到剛好整除一圈，繞回起點不會跳
  const RIB = { L: 0, off: 0, last: 0, glyphs: [], unit: 0 };
  function drawRibbon() {
    const scr = el.holo.querySelector('.tune-holo-scr'), svg = scr.querySelector('.tune-holo-rib');
    const W = scr.offsetWidth + 12, H = scr.offsetHeight + 12, r = 12; if (W < 20 || H < 20) return;
    svg.setAttribute('viewBox', `0 0 ${W + 16} ${H + 16}`);
    const x0 = 8, y0 = 8, x1 = x0 + W, y1 = y0 + H;
    const path = svg.querySelector('#tuneRibPath');
    path.setAttribute('d', `M${x0 + r} ${y0}L${x1 - r} ${y0}A${r} ${r} 0 0 1 ${x1} ${y0 + r}L${x1} ${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}L${x0 + r} ${y1}A${r} ${r} 0 0 1 ${x0} ${y1 - r}L${x0} ${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`);
    RIB.L = path.getTotalLength();
    const n = Math.max(4, Math.round(RIB.L / 34)); RIB.unit = RIB.L / n;   // 一組「洋流」約 34px：兩個字 2×14＋6px（店主：再緊湊一點，但不要擠成一團）
    const g = svg.querySelector('.glyphs'); g.textContent = ''; RIB.glyphs = [];
    for (let u = 0; u < n; u++) for (const [ch, d] of [['洋', 0], ['流', 14]]) {
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.textContent = ch; g.appendChild(t); RIB.glyphs.push({ t, s: u * RIB.unit + d }); }
    const per = RIB.L / Math.round(RIB.L / 9), k = per / 9;   // 兩側小字紋：長短不一的細段，週期撐到整除一圈
    svg.querySelector('.tick').style.strokeDasharray = [1.4, .7, .8, .6, 2, .7, 1, 1.8].map(v => (v * k).toFixed(3)).join(' ');
    RIB.path = path; placeGlyphs();
  }
  function placeGlyphs() {
    const P = RIB.path, L = RIB.L; if (!P || !L) return;
    for (const gl of RIB.glyphs) {
      const s = ((gl.s + RIB.off) % L + L) % L, a = P.getPointAtLength(s), b = P.getPointAtLength((s + 0.8) % L);
      const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI - 90;
      gl.t.setAttribute('transform', `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
    }
  }
  function stepRibbon(now) {
    if (!RIB.L || !el.holo.classList.contains('egg')) return;
    const dt = Math.min(.05, (now - (RIB.last || now)) / 1000); RIB.last = now;
    if (!RM_FX) RIB.off = (RIB.off + dt * 22) % RIB.L;
    placeGlyphs();
    el.holo.querySelector('.tune-holo-rib .tick').style.strokeDashoffset = (-RIB.off).toFixed(1);
  }
  // 洋流號 3D：方塊（voxel 玩具感）組成，貼圖用低解析 canvas＋NearestFilter 保持像素感，每個方塊描深色邊。
  // 單位：1 格。船頭朝 +x，長 14、寬 6。回傳 THREE.Group（原點在船底中央）。
  function makeYangliuBoat(THREE) {
    const C = { or: '#ff6a1a', orD: '#d9500d', red: '#e2321f', redD: '#a81e12', wh: '#fbf7f0', bk: '#17130f', glass: '#2a3138', skin: '#f0c8a0', navy: '#25304a' };
    const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
      const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; return t; };
    const mat = x => new THREE.MeshLambertMaterial(typeof x === 'string' ? { color: x } : { map: x });
    const grp = new THREE.Group();
    const box = (sx, sy, sz, x, y, z, m, edge = true) => {
      const geo = new THREE.BoxGeometry(sx, sy, sz), mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); grp.add(mesh);
      if (edge) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x17130f })); e.position.copy(mesh.position); grp.add(e); }
      return mesh; };
    // ── 貼圖 ──
    const hullSide = tex(56, 12, (g, w, h) => { g.fillStyle = C.or; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 1; y < h; y += 2) g.fillRect(0, y, w, 1);
      g.fillStyle = C.wh; for (let k = 0; k < 5; k++) for (let i = 0; i <= 10; i++) g.fillRect(3 + k * 10.5 + i, 1 + Math.round(Math.sin(Math.PI * i / 10) * 1.5), 1, 1);
      for (const x of [8, 18.5, 29, 39.5, 50]) { g.fillStyle = C.wh; g.beginPath(); g.arc(x, 7, 2.6, 0, 7); g.fill(); g.fillStyle = C.bk; g.beginPath(); g.arc(x, 7, 1.6, 0, 7); g.fill(); } });
    const sternTex = tex(48, 24, (g, w, h) => { g.fillStyle = C.or; g.fillRect(0, 0, w, h); g.fillStyle = C.bk; g.font = `900 8.5px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('台北', w / 2, 10); g.fillText('大洋流', w / 2, 19); });
    const bowTex = tex(24, 12, (g, w, h) => { g.fillStyle = C.or; g.fillRect(0, 0, w, h); });
    const deckTex = tex(112, 48, (g, w, h) => { g.fillStyle = C.wh; g.fillRect(0, 0, w, h); g.fillStyle = C.or; g.fillRect(3, 3, w - 6, h - 6);
      g.save(); g.translate(96, 24); g.rotate(-Math.PI / 2); g.fillStyle = C.wh; g.fillRect(-19, -11, 38, 22); g.fillStyle = C.bk; g.font = `900 16px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('洋流', 0, 1); g.restore(); });
    const cabFront = tex(20, 9, (g, w, h) => { g.fillStyle = C.wh; g.fillRect(0, 0, w, h); g.fillStyle = C.glass; g.fillRect(2, 1, 7, 5); g.fillRect(11, 1, 7, 5); g.fillStyle = '#7d8a94'; for (const x of [4, 6, 13, 15]) g.fillRect(x, 2 + (x % 3), 1, 1); });
    const cabBack = tex(20, 9, (g, w, h) => { g.fillStyle = C.or; g.fillRect(0, 0, w, h); g.fillStyle = C.bk; g.fillRect(2, 1, 8, 3); g.fillStyle = C.wh; for (let x = 3; x < 10; x += 2) g.fillRect(x, 1, 1, 3); g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 5; y < h; y += 2) g.fillRect(0, y, w, 1); });
    const windshield = tex(18, 9, (g, w, h) => { g.fillStyle = C.wh; g.fillRect(0, 0, w, h); g.fillStyle = C.glass; g.fillRect(1, 1, w - 2, h - 3); g.fillStyle = '#7d8a94'; for (let i = 0; i < 4; i++) g.fillRect(3 + i * 4, 3 + (i % 2), 2, 1); });
    const faceTex = tex(8, 8, (g) => { g.fillStyle = C.skin; g.fillRect(0, 0, 8, 8); g.fillStyle = C.bk; g.fillRect(0, 0, 8, 2); g.fillRect(1, 3, 6, 1); g.fillRect(1, 3, 1, 2); g.fillRect(3, 3, 1, 2); g.fillRect(4, 3, 1, 2); g.fillRect(6, 3, 1, 2); g.fillStyle = '#b07050'; g.fillRect(3, 6, 2, 1); });
    const bannerTex = tex(28, 64, (g, w, h) => { g.fillStyle = C.red; g.fillRect(0, 0, w, h); g.fillStyle = C.wh; g.fillRect(6, 4, 16, 56); g.fillStyle = C.bk; g.font = `900 17px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('洋', 14, 19); g.fillText('流', 14, 45); });
    const sailTex = tex(32, 32, (g, w, h) => { g.fillStyle = C.red; g.fillRect(0, 0, w, h); g.strokeStyle = C.wh; g.lineWidth = 1.2; g.beginPath(); g.arc(20, 21, 6.5, 0, 7); g.stroke();
      g.fillStyle = C.wh; g.font = `900 8px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('順', 20, 21.5); g.font = `700 3px ${FONT}`; g.fillText('SOON', 20, 15.5); });
    // ── 船體 ──
    box(12.4, 1.4, 5.2, -0.2, 0.7, 0, mat(C.bk));                                     // 黑船底
    const hullMats = [mat(bowTex), mat(sternTex), mat(deckTex), mat(C.bk), mat(hullSide), mat(hullSide)];   // +x 船頭、−x 船尾、+y 甲板、−y、+z、−z
    box(14, 3, 6, 0, 2.9, 0, hullMats);
    box(14.15, 0.4, 6.15, 0, 4.18, 0, mat(C.wh), false);                            // 上緣白邊（只露側面，頂面低於甲板）
    // 船艙：前段白（擋風玻璃朝船頭）、後段橘
    box(4.6, 2.2, 4.4, 1.6, 5.7, 0, [mat(windshield), mat(cabFront), mat(C.wh), mat(C.wh), mat(cabFront), mat(cabFront)]);
    box(4.6, 2.2, 4.4, -3.0, 5.7, 0, [mat(cabBack), mat(cabBack), mat(C.or), mat(C.or), mat(cabBack), mat(cabBack)]);
    box(9.6, 0.3, 4.8, -0.7, 6.95, 0, mat(C.wh));                                     // 艙頂
    // 救生圈（兩側）
    for (const zs of [1, -1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.28, 6, 12), mat(C.wh)); ring.position.set(-4.4, 5.8, zs * 2.32); grp.add(ring);
      for (let k = 0; k < 4; k++) { const seg = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.3, 6, 3, Math.PI / 6), mat(C.red)); seg.position.copy(ring.position); seg.rotation.z = k * Math.PI / 2 - Math.PI / 12; grp.add(seg); } }
    // 掌舵的人
    box(1.1, 1.1, 1.3, -1.4, 7.65, 0, mat(C.navy));                                   // 腿
    box(1.3, 1.5, 1.9, -1.4, 8.95, 0, mat(C.red));                                    // 身體
    box(0.5, 1.2, 0.5, -0.5, 8.9, 0.9, mat(C.red)); box(0.5, 1.2, 0.5, -0.5, 8.9, -0.9, mat(C.red));   // 手臂往前握舵
    box(1.5, 1.5, 1.5, -1.4, 10.45, 0, [mat(faceTex), mat(C.bk), mat(C.bk), mat(C.skin), mat(C.skin), mat(C.skin)]);   // 頭（臉朝船頭）
    box(1.6, 0.5, 1.6, -1.5, 11.3, 0, mat(C.bk));                                     // 頭髮
    // 舵輪
    const wheel = new THREE.Group(); wheel.position.set(0.1, 8.7, 0); wheel.rotation.y = Math.PI / 2;
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 5, 14), mat(C.red)));
    for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.14), mat(C.red)); s.rotation.z = k * Math.PI / 4; wheel.add(s); }
    grp.add(wheel); box(0.3, 1.6, 0.3, 0.1, 7.7, 0, mat(C.redD));
    // 帆（紅三角，直邊靠桅杆，在船頭這側）
    box(0.25, 6.2, 0.25, 3.6, 10.1, 0, mat(C.redD));
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(0, 5.4); tri.lineTo(4.6, 0); tri.lineTo(0, 0);
    const sailGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.25, bevelEnabled: false }); sailGeo.translate(0, 0, -0.125);
    const uv = sailGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4.6, uv.getY(i) / 5.4);
    const sail = new THREE.Mesh(sailGeo, mat(sailTex)); sail.position.set(3.75, 7.5, 0); grp.add(sail);
    const se = new THREE.LineSegments(new THREE.EdgesGeometry(sailGeo), new THREE.LineBasicMaterial({ color: 0x17130f })); se.position.copy(sail.position); grp.add(se);
    // 直式「洋流」旗（在人後面）
    box(0.25, 7.2, 0.25, -3.4, 10.6, 0, mat(C.redD));
    box(2.6, 5.6, 0.3, -4.85, 11.0, 0, [mat(C.red), mat(C.red), mat(C.red), mat(C.red), mat(bannerTex), mat(bannerTex)]);
    return grp;
  }

  // ── 洋流號（2026-10-28 店主：抽到彩蛋時，立體洋流號從星星飛出來，在星圖裡巡弋）──
  // 店主定稿：很小的星艦（長 0.15 格，立方體邊長 2）、一直飛不回去、真的有前後——飛近時在專輯板子「前面」而且變大，
  // 飛遠時在板子「後面」而且變小；第一次先從星星飛到前面再開始巡弋。
  // 做法：船放在星圖的 3D 場景（同一支相機、跟著自轉與透視）。航線用「螢幕位置＋沿視線的深度」定：螢幕 x 在
  // 「板子旁比較寬的空位」與板子中央之間來回、y 上下擺；深度沿相機→該點的射線前後移動（只改大小與前後，不改螢幕位置）。
  // 前後兩層：在後面時畫在星圖畫布（被 DOM 板子蓋住）；在前面時整組搬到另一個只有船的場景，畫在疊在板子上方的透明畫布。
  // 換層只在船不壓在板子上時才換，免得在板子上突然跳到前面。船頭沿速度方向（lookAt），船尾橘色引擎光，後面拖航跡點。
  const BOAT = { on: false, g: null, trail: null, tpos: null, tcol: null, t0: 0, from: null, front: false };
  const BOAT_TRAIL = 46, BOAT_LEN = 0.15 / 14, BOAT_OUT = 1.4, BOAT_EMERGE = 3;
  function boatSetup() {
    const THREE = global.THREE; if (!THREE || !THREE_OK) return false; if (BOAT.g) return true;
    const lights = () => { const L = new THREE.Group(); L.add(new THREE.HemisphereLight(0xffffff, 0x8888aa, 0.85)); const dl = new THREE.DirectionalLight(0xffffff, 0.5); dl.position.set(3, 6, 4); L.add(dl); return L; };
    scene.add(lights());   // 只照得到洋流號（星點與格線不吃光）
    BOAT.fscene = new THREE.Scene(); BOAT.fscene.add(lights());
    // 前層不再開第二個 WebGL（2026-10-29 有人回報 Android 上整片板子變黑：多一張全螢幕抗鋸齒 WebGL 吃光繪圖記憶體，
    // 板子那層畫不出來）。改用同一支 renderer 只畫船附近 160px 的小框到 render target，讀回貼到一張 160px 的 2D 小畫布。
    BOAT.fcv = document.createElement('canvas'); BOAT.fcv.className = 'tune-boat-front'; BOAT.fcv.style.display = 'none'; el.holo.insertAdjacentElement('afterend', BOAT.fcv);
    BOAT.fctx = BOAT.fcv.getContext('2d'); BOAT.fr = !!BOAT.fctx;
    const inner = makeYangliuBoat(THREE); inner.rotation.y = -Math.PI / 2; inner.position.set(0, -5.5, 0);   // 船頭 +x 轉成 +z，配合 lookAt
    const g = new THREE.Group(); g.add(inner); g.visible = false; scene.add(g); BOAT.g = g; BOAT.inner = inner;
    const gc = document.createElement('canvas'); gc.width = gc.height = 32; const gg = gc.getContext('2d'), rg = gg.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(255,240,210,1)'); rg.addColorStop(.3, 'rgba(255,140,40,.8)'); rg.addColorStop(1, 'rgba(255,90,20,0)'); gg.fillStyle = rg; gg.fillRect(0, 0, 32, 32);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(9, 9, 1); glow.position.set(0, 2.5, -7.5); g.add(glow); BOAT.glow = glow;   // 船尾（-z）引擎光，跟著船縮放
    BOAT.tpos = new Float32Array(BOAT_TRAIL * 3); BOAT.tcol = new Float32Array(BOAT_TRAIL * 3);
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(BOAT.tpos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(BOAT.tcol, 3));
    BOAT.trail = new THREE.Points(tg, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    BOAT.trail.visible = false; scene.add(BOAT.trail);
    return true;
  }
  // 航線（世界座標）：u＝巡弋時間。螢幕 x 在空位中央↔板子之間來回、y 上下擺；深度沿視線 −1.15（近）～+1.15（遠）。
  // 深度跟 x 綁在一起，一趟在前、一趟在後交替，前後只在回到空位時翻面（換層不會發生在板子上）。
  // 店主：「飛到視窗後面要趕快再飛到視線範圍」——在後面那趟只往板子邊緣探一下（.36）就折回空位；在前面那趟才橫越板子（.9）。
  function boatScreenToWorld(sx, sy) {
    const gr = el.gl.getBoundingClientRect(), zN = new global.THREE.Vector3(...BOAT.from).project(camera).z;
    return new global.THREE.Vector3((sx - gr.left) / gr.width * 2 - 1, -((sy - gr.top) / gr.height) * 2 + 1, zN).unproject(camera);
  }
  function boatFree() {
    const gr = el.gl.getBoundingClientRect(), h = el.holo.querySelector('.tune-holo-scr').getBoundingClientRect(), L = h.left - gr.left, Rw = gr.right - h.right;
    if (BOAT.side == null || (BOAT.side === 'L' ? Rw > L + 40 : L > Rw + 40)) BOAT.side = Rw >= L ? 'R' : 'L';
    return { gr, h, free: BOAT.side === 'R' ? (h.right + gr.right) / 2 : (gr.left + h.left) / 2, mid: (h.left + h.right) / 2 };
  }
  function boatPath(u) {
    const { gr, free, mid } = boatFree(), c = .29 * u + .6, fr = Math.sin(c / 2) > 0;   // c 從 .6 開始：起點在空位、在前面
    const sx = free + (mid - free) * (.5 - .5 * Math.cos(c)) * (fr ? .9 : .36), sy = gr.top + gr.height * (.4 + .2 * Math.sin(.37 * u + .5) + .05 * Math.sin(.91 * u));
    const p0 = boatScreenToWorld(sx, sy), depth = -1.15 * Math.tanh(2.2 * Math.sin(c / 2)) / Math.tanh(2.2);
    return { p: p0.addScaledVector(p0.clone().sub(camera.position).normalize(), depth), depth };
  }
  // 出場（店主：「從星星飛出來，被視窗擋住就繞過視窗往前飛」）：先在星星的深度橫向飛出板子、到旁邊空位（在後層，
  // 星星被板子蓋住時就是從板子後面鑽出來），再往鏡頭方向飛到前面、接上航線起點。
  function boatEmergePos(tt) {
    const THREE = global.THREE, star = new THREE.Vector3(...BOAT.from);
    const { gr, free } = boatFree();   // 空位那一點每格重算（螢幕座標固定），星圖自轉時才不會被拖著走
    if (BOAT.oy == null) { const v = star.clone().project(camera); BOAT.oy = Math.max(.22, Math.min(.7, (1 - v.y) / 2)); }
    const out = boatScreenToWorld(free, gr.top + gr.height * BOAT.oy);
    if (tt < BOAT_OUT) { const k = tt / BOAT_OUT, e = k * k * (3 - 2 * k); return { p: star.lerp(out, e), depth: 0 }; }
    const a = boatPath(0), k = (tt - BOAT_OUT) / (BOAT_EMERGE - BOAT_OUT), e = k * k * (3 - 2 * k);
    return { p: out.lerp(a.p, e), depth: a.depth * e };
  }
  function boatStart() {
    if (RM_FX || BOAT.on || !boatSetup() || litIdx < 0) return;
    BOAT.on = true; BOAT.t0 = performance.now(); BOAT.from = S3(CARDS[litIdx]); BOAT.hist = []; BOAT.side = null; BOAT.front = false; BOAT.oy = null; BOAT.shown = false;
    BOAT.g.visible = false; BOAT.trail.visible = false; BOAT.g.scale.setScalar(0.0001); boatLayer(false);
  }
  // 洋流號目前在頁面上的座標（測試與示範用）；沒在飛回 null
  function boatScreenPos() { if (!BOAT.on || !el?.gl) return null; const r = el.gl.getBoundingClientRect(), v = BOAT.g.position.clone().project(camera); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, front: BOAT.front }; }
  function boatLayer(front) {
    BOAT.front = front; const sc = front && BOAT.fr ? BOAT.fscene : scene; if (BOAT.g.parent !== sc) { sc.add(BOAT.g); sc.add(BOAT.trail); }
    if (BOAT.fcv) BOAT.fcv.style.display = front ? '' : 'none';
  }
  function boatOverHolo(sp, m) { const h = el.holo.querySelector('.tune-holo-scr').getBoundingClientRect(); return !!sp && sp.x > h.left - m && sp.x < h.right + m && sp.y > h.top - m && sp.y < h.bottom + m; }
  // 點洋流號開 current.puma.taipei（2026-10-28 店主）。船很小，點擊範圍取船中心 34px；在後面且被板子蓋住時點不到。
  // 掛在 stage 的 capture：搶在星圖旋轉與板子拖曳之前。手機上 OrbitControls 的 touchstart 會 preventDefault（click 因此不會來），
  // 所以點到船時連 touchstart 也攔下，並且觸控在 pointerup（算使用者手勢）就開；滑鼠照常等 click。
  const BOAT_URL = 'https://current.puma.taipei/';
  function boatHit(e) { if (!BOAT.on || !BOAT.shown) return false; const sp = boatScreenPos(); if (!sp || (!sp.front && boatOverHolo(sp, 0))) return false; return Math.hypot(e.clientX - sp.x, e.clientY - sp.y) < 34; }
  function wireBoatClick() {
    let armed = null; const go = () => { armed = null; global.open(BOAT_URL, '_blank', 'noopener'); };
    const eat = e => { if (armed) { e.preventDefault?.(); e.stopPropagation(); } };
    el.stage.addEventListener('pointerdown', e => { armed = boatHit(e) ? { x: e.clientX, y: e.clientY, m: e.pointerType === 'mouse' } : null; eat(e); }, true);
    el.stage.addEventListener('touchstart', e => { if (armed) e.stopPropagation(); }, { capture: true, passive: true });
    el.stage.addEventListener('pointerup', e => { if (!armed) return; e.stopPropagation(); if (!armed.m && Math.hypot(e.clientX - armed.x, e.clientY - armed.y) < 16) { go(); armed = { done: true }; } }, true);
    el.stage.addEventListener('click', e => { if (!armed) return; e.preventDefault(); e.stopPropagation(); if (armed.m) go(); else armed = null; }, true);
    el.stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') el.stage.style.cursor = boatHit(e) ? 'pointer' : ''; }, { passive: true });
  }
  function boatStop() { if (!BOAT.on) return; BOAT.on = false; BOAT.g.visible = false; BOAT.trail.visible = false; boatLayer(false); }
  function stepBoat(now) {
    if (!BOAT.on) return;
    // 店主：「前五秒船會飄移、後面的線也會飄移」——板子彈出時星圖還在往旁邊滑、退後縮小，等畫面停穩（最多 2.5 秒）才放船出來
    if (!BOAT.shown) {
      if (Math.abs(VIEW.target - VIEW.cur) > 1.5 || Math.abs(VIEW.ztarget - VIEW.z) > .004 || now < FOLLOW.t0 + 250) { if (now - BOAT.t0 < 2500) return; }
      BOAT.shown = true; BOAT.t0 = now; BOAT.g.visible = true; BOAT.trail.visible = true;
    }
    const t = (now - BOAT.t0) / 1000, u = Math.max(0, t - BOAT_EMERGE);
    const pos = tt => tt < BOAT_EMERGE ? boatEmergePos(tt) : boatPath(tt - BOAT_EMERGE);
    const A = pos(t), B = pos(t + .06), g = BOAT.g;
    g.position.copy(A.p); if (A.p.distanceToSquared(B.p) > 1e-10) g.lookAt(B.p);
    g.scale.setScalar(BOAT_LEN * Math.min(1, t / 1.2)); BOAT.inner.rotation.z = Math.sin(now / 380) * .06; BOAT.glow.material.opacity = .75 + .25 * Math.sin(now / 90);
    // 前後層：比星星近一點就到前面、遠一點就到後面；壓在板子上時不換
    const sp = boatScreenPos(), over = boatOverHolo(sp, 14);
    const want = A.depth < -.15 ? true : A.depth > .15 ? false : BOAT.front;
    if (want !== BOAT.front && !over) boatLayer(want);
    // 航跡
    // 航跡存在「相機座標」：星圖自轉時航跡跟著船在畫面上的路線走，不會被整片轉歪
    camera.updateMatrixWorld(); const hh = BOAT.hist; hh.push(A.p.clone().applyMatrix4(camera.matrixWorldInverse)); if (hh.length > BOAT_TRAIL) hh.shift();
    for (let k = 0; k < BOAT_TRAIL; k++) { const v = (hh[hh.length - 1 - k] || hh[0]).clone().applyMatrix4(camera.matrixWorld), a = Math.max(0, 1 - k / BOAT_TRAIL) * .9;
      BOAT.tpos.set(v.toArray(), k * 3); BOAT.tcol[k * 3] = a; BOAT.tcol[k * 3 + 1] = a * .48; BOAT.tcol[k * 3 + 2] = a * .1; }
    BOAT.trail.geometry.attributes.position.needsUpdate = true; BOAT.trail.geometry.attributes.color.needsUpdate = true;
  }
  // 船在前面時：同一支相機只取船周圍 FRONT_BOX px 的視窗（在既有的橫移 view offset 上再切一塊），畫進 render target，
  // 讀回像素（上下顛倒）貼到疊在板子上的小 2D 畫布，畫布擺在船的位置。在主畫面 render 之後呼叫。
  const FRONT_BOX = 160;
  function renderBoatFront() {
    if (!BOAT.on || !BOAT.front || !BOAT.fr) return;
    const THREE = global.THREE, w = el.gl.clientWidth, h = el.gl.clientHeight, pr = renderer.getPixelRatio(), S = FRONT_BOX, n = Math.round(S * pr);
    if (!w || !h) return;
    if (!BOAT.rt || BOAT.rtn !== n) {
      BOAT.rt?.dispose(); BOAT.rtn = n;
      const MS = THREE.WebGLMultisampleRenderTarget && renderer.capabilities.isWebGL2;
      BOAT.rt = MS ? new THREE.WebGLMultisampleRenderTarget(n, n, { samples: 4 }) : new THREE.WebGLRenderTarget(n, n);
      BOAT.px = new Uint8Array(n * n * 4); BOAT.img = BOAT.fctx.createImageData(n, n); BOAT.fcv.width = BOAT.fcv.height = n;
    }
    const v = camera.view && camera.view.enabled ? { ...camera.view } : null, gr = el.gl.getBoundingClientRect(), sp = boatScreenPos(); if (!sp) return;
    const rx = Math.round(sp.x - gr.left - S / 2), ry = Math.round(sp.y - gr.top - S / 2);
    camera.setViewOffset(w, h, (v ? v.offsetX : 0) + rx, (v ? v.offsetY : 0) + ry, S, S);
    const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
    renderer.setRenderTarget(BOAT.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(BOAT.fscene, camera);
    renderer.readRenderTargetPixels(BOAT.rt, 0, 0, n, n, BOAT.px);
    renderer.setRenderTarget(null); renderer.setClearColor(cc, ca);
    if (v) camera.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height); else camera.clearViewOffset();
    const d = BOAT.img.data, row = n * 4; for (let y = 0; y < n; y++) d.set(BOAT.px.subarray((n - 1 - y) * row, (n - y) * row), y * row);   // WebGL 由下往上
    BOAT.fctx.putImageData(BOAT.img, 0, 0);
    const st = el.stage.getBoundingClientRect(); BOAT.fcv.style.transform = `translate(${(gr.left - st.left + rx).toFixed(1)}px,${(gr.top - st.top + ry).toFixed(1)}px)`;
  }
  function hideHolo() {
    // 縮回「現在」星星的位置；縮完（0.25 秒）星圖才回到原位、原大小
    if (el.holo?.classList.contains('on')) { const sp = litScreenPos(), hr = el.holo.getBoundingClientRect(); if (sp) { el.holo.style.setProperty('--dx', (sp.x - hr.left - hr.width / 2).toFixed(1) + 'px'); el.holo.style.setProperty('--dy', (sp.y - hr.top - hr.height / 2).toFixed(1) + 'px'); } }
    if (holoCard || el.holo?.classList.contains('on')) { clearTimeout(VIEW.backT); clearTimeout(VIEW.zoomT); VIEW.backT = setTimeout(() => { if (!holoCard || !el.holo.classList.contains('on')) { VIEW.target = 0; VIEW.ytarget = 0; VIEW.ztarget = 1; } }, 250); }
    FOLLOW.on = false; FOLLOW.drag = null; holoCard = null; FX.target = 0; boatStop(); clearTimeout(holoT);
    if (el.holo?.classList.contains('on') && !el.holo.classList.contains('lift')) el.holo.classList.add('closing');   // 就這張放大時（lift）板子已藏起來，不用縮
    el.holo?.classList.remove('on', 'lift'); el.now?.classList.remove('is-tucked'); el.hint?.classList.remove('is-tucked'); }
  function setHoloUI() { el.holoBtn.setAttribute('aria-pressed', String(state.holo)); }
  // 還沒有手勢就停在某張（?egg=1／?q= 測試連結、或開場那張）時，瀏覽器不准自動出聲；之後在頻率光譜裡隨便點一下就補播這張
  // （2026-10-28 店主：「為何突然沒聲音」——用測試連結進來，彩蛋那張一直不出聲，原本要碰輪子、一碰又轉走了）
  let npBlocked = false;
  // 帶 ?egg=1／?q= 的連結一打開就先武裝播放器（2026-10-28 店主：「用 IG 瀏覽器，之前一進去就有聲音」）。
  // iOS／IG 內建瀏覽器會把「點連結那一下」的授權帶進新頁一小段時間（同 2026-10-19 random 分頁的教訓），要趁載入前就武裝；
  // 這裡不把 unlocked 設成 true——真的沒授權時，之後第一次點擊照樣解鎖並補播。
  function armBoot() { if (!state.audioOn) return; try { unlock.play().catch(() => {}); } catch (_) {} try { cfg.onGesture?.(true); } catch (_) {} }
  function replayBlocked() { if (G.on) { if (G.c && playing !== G.c && (G.st === 'fix' || npBlocked || audibleCard !== G.c)) { npBlocked = false; cfg.onGesture?.(state.audioOn); gSound(); } return; } if (!npBlocked || !previewCard || playing || !state.audioOn) return; npBlocked = false; cfg.onGesture?.(true); playPreview(); }
  // ── 電台（2026-11-04 店主：取代 FINE，撥桿下方 RADIO）：試聽播完自動轉到下一張，轉輪照樣能隨時換台 ──
  // 下一張：在目前頻率附近照「同頻率再抽一張」的高斯權重挑（同一格優先），跳過沒有試聽、彩蛋與最近 200 張播過的；
  // 用搜尋的轉台動畫轉過去（三顆輪子依序轉、沿途掃過），停穩後照常自動試聽。沒有試聽的那張停 2.5 秒就跳下一張。
  const RADIO_GAP_MS = 1200, RADIO_SKIP_MS = 2500, radioSeen = [];
  let radioT = 0;
  function radioPick() {
    if (mineOn()) return minePick();
    const skip = new Set(radioSeen);
    for (let k = 0; k < 30; k++) { const c = weightedPick(); if (c && c !== previewCard && !c.egg && !c.card.previewUnavailable && !skip.has(c.i)) return c; }
    return null;
  }
  // 收藏電台（只看我的唱片櫃開著時；v5 第六項第一期）：不走 weightedPick——它在「這一格還有沒看過的」時只在這格挑，
  // 收藏少的人這格三五張播完就 30 次都挑到播過的，電台靜靜停掉（map-site 坑 1）。改成：在唱片櫃的卡裡挑百分位空間離這張最近、
  // 這一圈還沒播過的（沿著自己的星空一顆一顆飛過去）；全部播過就清掉從頭繞；只剩這一張就再播它一次
  const mineSeen = new Set();
  function minePick() {
    const p = previewCard || { px: state.p.x, py: state.p.y, pz: state.p.z };
    const ok = i => passes(i) && !CARDS[i].egg && !CARDS[i].card.previewUnavailable;
    const near = skip => { let best = null, bd = Infinity;
      for (let i = 0; i < N; i++) { if (!ok(i) || skip(i)) continue; const c = CARDS[i], d = (c.px - p.px) ** 2 + (c.py - p.py) ** 2 + (c.pz - p.pz) ** 2; if (d < bd) { bd = d; best = c; } }
      return best; };
    let c = near(i => mineSeen.has(i) || CARDS[i] === previewCard);
    if (!c) { mineSeen.clear(); c = near(i => CARDS[i] === previewCard) || (previewCard && ok(previewCard.i) ? previewCard : null); }
    return c;
  }
  function radioNext(delay) {
    clearTimeout(radioT); if (!state.radio) return;
    radioT = setTimeout(() => { if (!state.radio || !state.visible || playing) return;
      if (mineOn() && previewCard) mineSeen.add(previewCard.i);
      const c = radioPick();
      // 挑不到：符合的是 0 張（唱片櫃空的、跟滾筒疊到 0）就留著 modeHint 那句（教怎麼辦）；有符合的、只是都沒有試聽才換這句
      if (!c) { if (mineOn() && el.hint && passN > 0) el.hint.textContent = filterActive() ? '收藏電台：唱片櫃裡符合的唱片都沒有試聽' : '收藏電台：唱片櫃裡星圖上的唱片都沒有試聽'; return; }
      if (mineOn()) mineSeen.add(c.i); else { radioSeen.push(c.i); if (radioSeen.length > 200) radioSeen.shift(); }
      travelTo(c, true); }, delay);
  }
  // 撥到 RADIO：這一下是手勢，順便授權自動試聽；目前這張還沒聽就先播它，聽過了（或沒有這張）就直接轉下一張
  function radioToggled() {
    clearTimeout(radioT); if (!state.radio) return;
    ensureAudio(); cfg.onGesture?.(true);
    if (playing || traveling) return;   // 正在轉台：到站的那張 armPreview 會播，播完照常換下一張（不然路上那張先播一次、到站又播一次）
    if (previewCard && audibleCard !== previewCard && !previewCard.card.previewUnavailable) playPreview(); else radioNext(300);
  }
  function playPreview() {
    const c = previewCard; if (!c || !state.audioOn || !cfg.player) return;
    const card = c.card;
    if (card.previewUnavailable) { setNowPlaying(false, '這張沒有試聽'); radioNext(RADIO_SKIP_MS); return; }
    playing = c; watchPlayer(); setNowPlaying(false, '找試聽中');
    Promise.resolve(cfg.player.playAlbum({ artist: card.artist, album: card.album, prefer: 'itunes', previewUrl: card.previewUrl || '', fixedOnly: !!card.previewUrl || !!card.previewUnavailable, cover: card.coverUrl || '', auto: true }))
      .then(ok => { if (playing !== c) return; if (ok) setNowPlaying(true); else { playing = null; const code = cfg.player.debugState?.().code || ''; npBlocked = code === 'NO-AUTOPLAY' || !unlocked; setNowPlaying(false, npBlocked ? '點一下開聲音' : '這張沒有試聽'); if (!npBlocked) radioNext(RADIO_SKIP_MS); } })
      .catch(() => { if (playing === c) { playing = null; setNowPlaying(false, '這張沒有試聽'); radioNext(RADIO_SKIP_MS); } });
  }
  function setNowPlaying(on, msg) { if (G.on) return; for (const id of ['tuneNp', 'tuneHoloNp']) { const n = document.getElementById(id); if (!n) continue; n.classList.toggle('on', !!on); n.innerHTML = on ? '<i></i><i></i><i></i>' : (msg ? (id === 'tuneNp' ? '· ' : '') + msg : ''); } }
  // 播放器的狀態回報：只看目前這張，把 loading／error 的原因寫在小卡上
  let unsubState = null, audibleCard = null;   // audibleCard：真的出聲的那張（示範劇本用來等試聽出來）
  function watchPlayer() {
    if (unsubState || !cfg.player?.onStateChange) return;
    unsubState = cfg.player.onStateChange(st => {
      const c = playing; if (!c) return;
      // 試聽自己播完：播放器回報 stopped、沒有錯誤碼，而這張已經出過聲（我們自己停會先把 playing 清掉，不會走到這裡）
      if (st?.status === 'stopped' && !st.code && audibleCard === c && (!st.artist || st.artist === c.card.artist)) { playing = null; setNowPlaying(false); if (G.on) gEnded(c); else radioNext(RADIO_GAP_MS); return; }
      const card = c.card; if (!st || st.artist !== card.artist || st.album !== card.album) return;
      if (st.status === 'loading') setNowPlaying(false, '找試聽中');
      else if (st.status === 'playing') { audibleCard = c; setNowPlaying(true); }
      else if (st.status === 'error') { playing = null; npBlocked = !unlocked; setNowPlaying(false, npBlocked ? '點一下開聲音' : '這張沒有試聽'); if (!npBlocked) radioNext(RADIO_SKIP_MS); }   // 還沒點過就失敗多半是瀏覽器擋自動播放
      else if (st.status === 'stopped' && st.code === 'NO-AUTOPLAY') { playing = null; npBlocked = true; setNowPlaying(false, '點一下開聲音'); }
    });
  }

  // ── 調頻音效：粉紅雜訊過帶通（轉越快越響、越亮）＋ 跟著位置滑的嘯聲，全部現場合成 ──
  let AC = null, bp = null, noiseGain = null, whistle = null, whistleGain = null, sfxTimer = 0, unlocked = false;
  const unlock = new Audio('data:audio/wav;base64,UklGRmQfAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YUAfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==');
  unlock.loop = false; unlock.volume = 0.01;
  function buildAudio() {
    if (AC) return; const Ctx = NativeAC; if (!Ctx) return; try { AC = new Ctx(); } catch (e) { return; }
    const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = buf.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.0990460; b1 = 0.96300 * b1 + w * 0.2965164; b2 = 0.57000 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.12; }
    const fadeN = Math.floor(AC.sampleRate * 0.05); for (let i = 0; i < fadeN; i++) { const k = i / fadeN; d[i] *= k; d[d.length - 1 - i] *= k; }
    const src = AC.createBufferSource(); src.buffer = buf; src.loop = true; bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 0.9;
    noiseGain = AC.createGain(); noiseGain.gain.value = 0; src.connect(bp).connect(noiseGain).connect(AC.destination); src.start();
    whistle = AC.createOscillator(); whistle.type = 'sine'; whistle.frequency.value = 800; whistleGain = AC.createGain(); whistleGain.gain.value = 0; whistle.connect(whistleGain).connect(AC.destination); whistle.start();
  }
  function ensureAudio() {
    if (!state.audioOn) return;
    // 第一次手勢：先讓站上的播放器武裝（同時授權這次造訪的自動試聽），再叫醒音效
    if (!unlocked) { unlocked = true; try { unlock.play().catch(() => {}); } catch (_) {} cfg.onFirstGesture?.(state.audioOn); }
    if (!AC) buildAudio(); if (AC && AC.state !== 'running') AC.resume().catch(() => {});
  }
  function sfxTurn(axis, v0, v1) {
    if (!state.audioOn || !AC) return; if (AC.state !== 'running') { ensureAudio(); return; } const t = AC.currentTime; const sp = Math.min(6, Math.abs(v1 - v0));
    noiseGain.gain.setTargetAtTime(0.09 + sp * 0.03, t, 0.05); bp.frequency.setTargetAtTime(600 + sp * 180 + Math.random() * 200, t, 0.06);
    whistle.frequency.setTargetAtTime(300 + state.p[axis] * 34 + Math.random() * 40, t, 0.05); whistleGain.gain.setTargetAtTime(0.006 + sp * 0.002, t, 0.05);
    clearTimeout(sfxTimer); sfxTimer = setTimeout(sfxStop, 140);
  }
  // 把調頻音效的 AudioContext 整個關掉（2026-11-03）。它開著兩個永不停止的音源（雜訊迴圈＋嘯聲振盪器，
  // 只是 gain 歸零），喇叭關掉後 context 照樣運轉；被串流搶走時 iOS 把它標成 interrupted，玩家切回分頁、
  // 解鎖手機時 WebKit 自動恢復它，串流又被停（店主回報：「已經把網頁的聲音關閉，串流卻還是會停止」）。
  // 關喇叭、離開頻率光譜、切到背景都收掉；下次手勢由 ensureAudio 重建。
  function releaseSfx() {
    clearTimeout(sfxTimer); const a = AC; if (!a) return;
    AC = null; bp = null; noiseGain = null; whistle = null; whistleGain = null;
    try { const r = a.close(); if (r && r.catch) r.catch(() => {}); } catch (_) {}
  }
  if (global.document) global.document.addEventListener('visibilitychange', () => { if (global.document.visibilityState === 'hidden') releaseSfx(); });
  function sfxStop() { if (!AC) return; const t = AC.currentTime; noiseGain.gain.setTargetAtTime(0, t, 0.08); whistleGain.gain.setTargetAtTime(0, t, 0.06); }
  function sfxTick() { if (!state.audioOn || !AC || AC.state !== 'running') return; const t = AC.currentTime; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = 1400; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.018, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.03); }
  function sfxClick() { if (!state.audioOn) return; ensureAudio(); if (!AC) return; const t = AC.currentTime; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = 180; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.06); }
  function sfxTick() { if (!state.audioOn) return; ensureAudio(); if (!AC || AC.state !== 'running') return; const t = AC.currentTime; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = 1100; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.018, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.03); }

  // ── 抽卡：同頻率再來一張（高斯加權隨機，看過 200 張內不重複；稀有度由呼叫端的結果頁處理） ──
  function weightedPick() {
    const t = (G.on && G.view) || target(); const [sx, sy, sz] = SIGMA; const seen = new Set(state.seen); const ws = new Float64Array(N); let g = 0, n = 0;
    const tc = cellOf(t.x, t.y, t.z); const only = CARDS.some((c, i) => i < N && passes(i) && c.cell === tc && !seen.has(i));   // 這格還有沒看過的才限定這格
    for (let i = 0; i < N; i++) { const c = CARDS[i]; if (!passes(i) || seen.has(i) || (only && c.cell !== tc)) continue; const d2 = ((c.x - t.x) / sx) ** 2 + ((c.y - t.y) / sy) ** 2 + ((c.z - t.z) / sz) ** 2; ws[i] = Math.exp(-d2 / 2); g += ws[i]; n++; }
    const fl = n ? FLOOR * g / n / (1 - FLOOR) : 0; let sum = 0;
    for (let i = 0; i < N; i++) { if (!passes(i) || seen.has(i) || (only && CARDS[i].cell !== tc)) continue; ws[i] += fl; sum += ws[i]; }
    if (sum <= 0) return null; let u = Math.random() * sum; for (let i = 0; i < N; i++) { u -= ws[i]; if (u <= 0) return CARDS[i]; } return CARDS[N - 1];
  }
  // ── 篩選（2026-11-06 店主：類別、等級＝星等；2026-12-22 店主：「類別 等級 分級 改成 類別 子類別 等級」）──────────────────
  // 三個條件同時成立才算符合；不符合的星星壓暗，掃描、最近一張、同頻率再抽、RADIO、隨機都只落在符合的卡。
  // 搜尋不受篩選限制（明確指名的就照找）。
  // 子類別跟著類別換：用「類型挑片」那棵樹的第二層（genre-tree.json＋card-subgenres.json），類別換了就歸零；類別是「全部」時沒得選。
  // 樹以卡片的主類型（曲風首欄）為根，還沒分到子類別的卡（2026-12-22 補過一輪，剩主類型待更正的約 110 張）只在子類別「全部」時出現。
  const SUB_ALL = [['all', '全部']];
  const FILTER_OPTS = {
    genre: [['all', '全部'], ['rock', '搖滾'], ['jazz', '爵士'], ['electronic', '電子'], ['pop', '流行'], ['soul', '靈魂'], ['folk', '民謠'], ['hiphop', '嘻哈'], ['world', '世界'], ['classical', '古典'], ['blues', '藍調']],
    sub: SUB_ALL,
    grade: [['all', '全部'], ['c4', '經典4★+'], ['c5', '經典5★'], ['o4', '冷門4★+'], ['o5', '冷門5★'], ['h4', '硬蕊4★+'], ['h5', '硬蕊5★'], ['s10', '總分10+'], ['s12', '總分12+']],
  };
  // 滾筒寬度只放得下約 5 個中文字：樹上名稱太長的換短名，其餘照樹；日後樹上多出來的新節點取「/」前面那段
  const SUB_SHORT = {
    'jazz/bop': '咆勃', 'jazz/fusion': '融合爵士', 'jazz/contemporary': '當代爵士', 'jazz/swing': '搖擺大樂團', 'jazz/soul-jazz': '靈魂爵士', 'jazz/modal': '調式與靈性', 'jazz/cool': '酷派西岸', 'jazz/ecm': 'ECM歐陸',
    'electronic/ambient': '氛圍', 'electronic/downtempo': 'Trip-hop', 'electronic/idm': 'IDM', 'electronic/synth': '合成器流行', 'electronic/bass': 'Dub/Bass', 'electronic/noise': '實驗噪音', 'electronic/industrial': '工業EBM', 'electronic/trance': 'Trance', 'electronic/nu-disco': 'Nu-Disco',
    'soul/classic-rnb': '經典R&B', 'soul/funk': 'Funk', 'soul/disco': 'Disco', 'soul/motown': 'Motown', 'soul/philly': 'Philly', 'soul/southern': '南方靈魂', 'soul/gospel': '福音',
    'soul/contemporary': '當代R&B',
    'hiphop/underground': '地下抽象', 'hiphop/east-coast': '東岸', 'hiphop/rnb': '當代R&B', 'hiphop/south': '南方Trap', 'hiphop/conscious': 'Jazz Rap', 'hiphop/gangsta': 'Gangsta', 'hiphop/west-coast': '西岸', 'hiphop/uk-euro': '英國歐陸',
    'classical/modern': '20世紀', 'classical/baroque': '巴洛克', 'classical/opera': '歌劇聲樂',
    'folk/psych-folk': '迷幻民謠', 'folk/americana': '美式根源', 'folk/indie-folk': '獨立民謠', 'folk/british': '英倫凱爾特', 'folk/world-folk': '各地民謠', 'folk/bluegrass': '藍草',
    'pop/jp-pop': '日本流行', 'pop/india': '寶萊塢',
    'world/reggae': '雷鬼Dub', 'world/latin': '拉丁古巴', 'world/med': '地中海', 'world/arabic': '中東土耳其', 'world/india': '印度南亞', 'world/brazil': '巴西',
    'blues/delta': '鄉村藍調', 'blues/chicago': '芝加哥', 'blues/piano': '鋼琴藍調', 'blues/soulblues': '靈魂藍調',
  };
  const FILT = { genre: 0, sub: 0, grade: 0, mine: 0 };   // mine：只看我的唱片櫃（不是滾筒，HUD 一顆開關；「全部」鍵不關它）
  let PASS = null, passN = 0;
  // 曲風樹約 0.4 MB（壓縮後）：開場不等它，星圖好了之後閒著才載；先轉了類別就當場載。失敗會在下次轉類別時重試
  let SUBS = null, subsP = null, subsErr = false;
  function loadSubs() {
    if (!subsP) { subsErr = false; const get = u => fetch(BASE + u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
      subsP = Promise.all([get('genre-tree.json'), get('card-subgenres.json')]).then(([tree, paths]) => {
        const opts = {}; for (const g of tree.genres) opts[g.id] = [SUB_ALL[0], ...(g.children || []).map(n => [n.id, SUB_SHORT[g.id + '/' + n.id] || String(n.zh).split(' / ')[0]])];
        for (let i = 0; i < N; i++) { const c = CARDS[i], ps = paths[c.card.artist + '|' + c.card.album]; if (ps) c.subs = [...new Set(ps.map(p => p.split('/').slice(0, 2).join('/')))]; }
        SUBS = opts; pickSubOpts(); syncFilterUI?.();
      }).catch(e => { subsP = null; subsErr = true; console.warn('[tune] 子類別載入失敗', e); }); }
    return subsP;
  }
  function pickSubOpts() { FILTER_OPTS.sub = (FILT.genre && SUBS?.[FILTER_OPTS.genre[FILT.genre][0]]) || SUB_ALL; }
  function gradeOk(card, k) {
    if (k === 'all') return true;
    const cl = +card.classic || 0, ob = +card.obscurity || 0, hd = +card.accessibility || 0;
    if (!cl && !ob && !hd) return false;
    switch (k) { case 'c4': return cl >= 4; case 'c5': return cl >= 5; case 'o4': return ob >= 4; case 'o5': return ob >= 5;
      case 'h4': return hd >= 4; case 'h5': return hd >= 5; case 's10': return cl + ob + hd >= 10; case 's12': return cl + ob + hd >= 12; }
    return true;
  }
  // 三顆滾筒有沒有轉（「全部」鍵亮不亮、按了歸零哪些）；只看我的唱片櫃另算（mineOn）
  function filterActive() { return FILT.genre || FILT.sub || FILT.grade; }
  const mineOn = () => !!(FILT.mine && MINE);
  function computePass() {
    if (!CARDS) return;
    const g = FILTER_OPTS.genre[FILT.genre][0], gr = FILTER_OPTS.grade[FILT.grade][0], sub = FILT.sub ? g + '/' + FILTER_OPTS.sub[FILT.sub][0] : '';
    if (!filterActive() && !mineOn()) { PASS = null; passN = N; return; }
    PASS = new Uint8Array(CARDS.length); passN = 0;
    for (let i = 0; i < N; i++) { const c = CARDS[i], card = c.card;
      if (mineOn() && !MINE.has(c.h)) continue;
      if (g !== 'all' && !(card.genres || []).includes(g)) continue;
      if (sub && !c.subs?.includes(sub)) continue;
      if (!gradeOk(card, gr)) continue;
      PASS[i] = 1; passN++; }
    if (CARDS.length > N) PASS[N] = 1;   // 彩蛋不受篩選（本來就只有搜尋得到）
  }
  const passes = i => !PASS || PASS[i] === 1;
  // 切換篩選：重算、重新上色；目前這張不符合就轉到最近一張符合的（輪子跟著轉過去）
  function setFilter(kind, idx) {
    const opts = FILTER_OPTS[kind]; if (!opts) return;
    idx = ((idx % opts.length) + opts.length) % opts.length; if (FILT[kind] === idx) { syncFilterUI?.(); return; }
    FILT[kind] = idx; if (kind === 'genre') { FILT.sub = 0; pickSubOpts(); if (idx && !SUBS) loadSubs(); }
    filterChanged();
  }
  // 「全部」鍵：三個條件一起歸零
  function resetFilters() { if (!filterActive()) { syncFilterUI?.(); return; } FILT.genre = FILT.sub = FILT.grade = 0; pickSubOpts(); filterChanged(); }
  // stay：不是玩家剛按的（唱片櫃讀回來、收進／刪掉一張）——停在搜尋找來的那張（pinned：?q= 或搜尋框挑的）就留著，只重新上色（遊戲「在頻率光譜找它」帶進來的不被轉走）
  //   轉往搜尋那張的路上（?q= 開機一秒後才轉、轉 1–3 秒）唱片櫃才讀回來：previewCard 是路上掃到的別張，照樣不取消、讓它轉到
  // 不在畫面（結果頁、別的分頁、登出）時變了：只重算、換撥桿字和提示，轉不轉走等回到畫面（start）再說——
  //   沒變就不檢查（搜尋找來的那張本來就不受篩選限制，回來不該被換走、試聽也不該被切掉）
  let pinned = null, pendFilt = null;
  function filterChanged(o) {
    computePass(); recolor(); syncFilterUI?.(); syncMineUI();
    if (!state.built) return;
    if (el.mode) setModeUI();
    if (G.on) { gFilter(); return; }
    if (!state.visible) { pendFilt = { stay: (pendFilt ? pendFilt.stay : true) && !!o?.stay }; return; }
    if (o?.stay && traveling && pinned && travelDest === pinned) return;
    if (previewCard && (previewCard.egg || passes(previewCard.i) || (o?.stay && previewCard === pinned))) return;
    cancelTravel(); stopPreview(); hideHolo(); clearQueue(); previewCard = null;
    const n = nearest(); if (n) { el.hint.textContent = modeHint(); travelTo(n, true); }
    else { unlight(); setNowPlaying(false); el.now.hidden = true; el.draw.disabled = true; el.hint.textContent = modeHint(); }
  }
  // ── 只看我的唱片櫃（v5 第六項第一期，2026-11-15 店主「六全做」）──────────────────
  // 唱片櫃在 Firestore collections/{uid}/cards（要登入、只有本人讀得到），頁面讀好交進來（cfg.loadMine）；這裡只存 FNV 雜湊 → 張數。
  // 開關記在這台裝置（localStorage dipTuneMine）；下次進來要等唱片櫃讀回來才真的套用，沒登入就安靜地維持關
  let MINE = null, mineBusy = false, mineTok = 0, mineWant = false;
  try { mineWant = global.localStorage.getItem('dipTuneLabMine') === '1'; } catch (_) {}
  function saveMineWant(on) { mineWant = !!on; try { global.localStorage.setItem('dipTuneLabMine', on ? '1' : '0'); } catch (_) {} }
  function toMineMap(x) {
    if (!x) return null;
    const out = new Map(), add = (id, n) => { if (typeof id !== 'string' || !id) return; const h = fnv(id); out.set(h, (out.get(h) || 0) + (Math.max(1, n | 0) || 1)); };
    if (x instanceof Map) x.forEach((n, id) => add(id, n));
    else if (Array.isArray(x) || x instanceof Set) for (const v of x) { if (Array.isArray(v)) add(v[0], v[1]); else if (v && typeof v === 'object') add(v.cardId || idOf(v.artist, v.album), v.count); else add(v, 1); }
    else if (typeof x === 'object') for (const id in x) add(id, typeof x[id] === 'number' ? x[id] : 1);
    return out;
  }
  // 唱片櫃有變（收進、刪掉、換人、登出）或測試灌資料：唱片櫃的 key 已經是 cardIdOf 的「藝人|專輯」小寫，直接 fnv，不再過 idOf。
  // null＝沒有資料（登出）：開關熄掉，但這台裝置「想開」的偏好留著，下次登入讀回來再開
  function setMine(x, o) {
    MINE = toMineMap(x);
    if (!MINE) FILT.mine = 0; else if (o?.on) FILT.mine = 1;
    mineSeen.clear();
    filterChanged({ stay: !o?.on });   // 不在畫面時 filterChanged 只重算、換撥桿字（登出後回來不會還寫「收藏」），轉不轉走等回到畫面
  }
  // 結果頁「已在唱片櫃 ×n」：手上有唱片櫃資料就回張數（沒有這張＝0），沒有資料回 null（頁面自己去讀）
  function mineCount(artist, album) { return MINE ? (MINE.get(fnv(idOf(artist, album))) || 0) : null; }
  function mineInMap() { if (!MINE || !CARDS) return 0; let n = 0; for (let i = 0; i < N; i++) if (MINE.has(CARDS[i].h)) n++; return n; }
  function syncMineUI() {
    const b = el?.mineBtn; if (!b) return;
    const on = mineOn();
    b.setAttribute('aria-pressed', String(on)); b.classList.toggle('busy', mineBusy && !on);
    b.title = on ? `只看我的唱片櫃：開（唱片櫃 ${MINE.size} 張・星圖上 ${mineInMap()} 張）` : mineBusy ? '只看我的唱片櫃：讀唱片櫃中…' : '只看我的唱片櫃';
  }
  function mineFlash(msg) { if (!el.hint) return; el.hint.textContent = msg; el.hint.classList.remove('is-tucked'); }
  // 開：有登入就跟頁面要唱片櫃（頁面讀過就直接給記憶體裡那份）；沒登入但已經有資料（測試、聆聽室灌的）也照開
  async function mineTurnOn(explicit) {
    const tok = ++mineTok; mineBusy = true; syncMineUI(); if (explicit) mineFlash('讀唱片櫃中…');
    let m = null;
    if (cfg.loadMine && (!explicit || cfg.isSignedIn?.())) { try { m = await cfg.loadMine(); } catch (_) { m = null; } }
    if (tok !== mineTok || !mineBusy) return;   // 讀的時候又按了一下（關掉）
    mineBusy = false;
    if (m) MINE = toMineMap(m);
    if (!MINE) { syncMineUI(); if (explicit) mineFlash(cfg.isSignedIn?.() ? '唱片櫃讀不到，等一下再試' : '登入後才看得到你的唱片櫃'); return; }
    FILT.mine = 1; mineSeen.clear();
    filterChanged({ stay: !explicit });
    if (explicit) mineFlash(modeHint());
  }
  function mineToggle() {
    sfxClick();
    if (FILT.mine || mineBusy) { mineBusy = false; mineTok++; FILT.mine = 0; saveMineWant(false); filterChanged(); el.hint.textContent = modeHint(); return; }
    // 沒登入、也沒有資料：跳 Google 登入（要在點擊當下叫，彈窗才不會被擋），開關不亮；登入成功就接著開
    if (!cfg.isSignedIn?.() && !MINE) {
      mineFlash('登入後才看得到你的唱片櫃');
      let p = null; try { p = cfg.signIn?.(); } catch (_) {}
      Promise.resolve(p).then(() => { if (cfg.isSignedIn?.() && state.visible && !FILT.mine && !mineBusy) { saveMineWant(true); mineTurnOn(true); } }).catch(() => {});
      return;
    }
    saveMineWant(true); mineTurnOn(true);
  }
  // 頁面在登入狀態改變時叫：這台裝置想開、唱片櫃讀得到就開（沒登入照舊關著）
  function refreshMine() { if (mineWant && state.built && !FILT.mine && !mineBusy) mineTurnOn(false); }
  // 隨機選一張（2026-11-06 店主：就這張旁邊多一顆「隨機」）：在符合篩選的卡裡均勻抽，最近 200 張不重複，轉過去停在它上面
  const randSeen = [];
  function randomPick() {
    const skip = new Set(randSeen); const ids = [];
    for (let i = 0; i < N; i++) if (passes(i) && !skip.has(i) && (!previewCard || previewCard.i !== i)) ids.push(i);
    if (!ids.length) { for (let i = 0; i < N; i++) if (passes(i)) ids.push(i); randSeen.length = 0; }
    if (!ids.length) return null;
    const c = CARDS[ids[Math.floor(Math.random() * ids.length)]]; randSeen.push(c.i); if (randSeen.length > 200) randSeen.shift();
    travelTo(c); return c;
  }
  let syncFilterUI = null;
  function emit(c) {
    if (!c) return;
    if (c.egg) { global.open(c.card.link, '_blank', 'noopener'); return; }   // 彩蛋不進結果頁，就這張直接開政策島（2026-10-28 店主）
    state.seen.push(c.i); if (state.seen.length > 200) state.seen.shift(); backFrom = c;
    // 星圖上正在試聽的就是這張：不停，交給結果頁接著播（2026-10-25 店主：按就這張後試聽不要從頭開始）
    const continuing = playing === c;
    if (continuing) { clearTimeout(idleTimer); playing = null; setNowPlaying(false); } else stopPreview();
    sfxStop();
    const t = target();
    cfg.onResult?.({ card: c.card, cell: c.cell, cellName: NAMES[c.cell], coords: { x: c.x, y: c.y, z: c.z }, target: t, targetCell: cellOf(t.x, t.y, t.z), targetCellName: NAMES[cellOf(t.x, t.y, t.z)], continuing });
  }
  // 從結果頁回到星圖（2026-11-06 店主：「從專輯卡退回上一頁時不要重播音樂，繼續播完」）：
  // 回來的是同一張就不重播——結果頁那段試聽還在播就接手播完（播完照常交給 RADIO 換下一張），已經播完或被停掉就保持安靜
  let backFrom = null;
  function playerState() { let v = null; try { const off = cfg.player?.onStateChange?.(st => { v = st; }); off?.(); } catch (_) {} return v; }
  function liveFor(c) { const st = playerState(); return st && c && st.artist === c.card.artist && st.album === c.card.album && (st.status === 'playing' || st.status === 'loading') ? st : null; }
  // 給站上的「回星圖」鍵問：要不要讓結果頁的試聽繼續（是就別停）
  function keepsPlaying() { return !!(previewCard && backFrom === previewCard && !previewCard.egg && liveFor(previewCard)); }
  function resumeAfterResult() {
    const c = previewCard, back = backFrom; backFrom = null;
    if (!c) return;
    if (back !== c || c.egg) { armPreview(); return; }
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (previewCard === c) { settleCover(c); showHolo(c); } }, 700);
    const st = liveFor(c);
    if (st) { playing = c; watchPlayer(); if (st.status === 'playing') { audibleCard = c; setNowPlaying(true); } else setNowPlaying(false, '找試聽中'); }
    else if (state.radio) radioNext(RADIO_GAP_MS);
  }
  // 篩選（尤其只看我的唱片櫃）剩沒幾張時，同頻率再抽會把符合的都抽成「看過的」，weightedPick 回 null、按鈕沒反應（map-site 坑 1 的另一半）：
  // 清掉看過的（留最後一張不馬上重複）再抽；只剩一張就還是它
  function pickAgain() {
    let c = weightedPick();
    if (!c && PASS) { const last = state.seen.slice(-1); state.seen.length = 0; state.seen.push(...last); c = weightedPick(); if (!c && previewCard && passes(previewCard.i) && !previewCard.egg) c = previewCard; }
    if (c) { previewCard = c; light(c); emit(c); }
  }

  // ── 篩選滾筒（2026-11-06 面板第二版）──────────────────────────────────
  // 上下拖：字跟著手指 1:1 走、每過一格喀一聲＋輕震；放手停在最近一格才真的套用（只重算一次）。
  // 點滾筒上半＝上一個、下半＝下一個；滑鼠滾輪、方向鍵也行；選項頭尾相接。全部在面板上操作，不開任何視窗。
  // 字條放三份一樣的選項，位置 P 可以是小數；跨過頭尾時悄悄平移整整一份（畫面完全一樣），轉起來永遠是最短方向
  // ── 符合張數的水表滾輪：五顆，每顆字條放三份 0–9，位置 P 可以是小數、取 10 的餘數畫在中間那份 ──
  // 數字變了：每顆從舊位置轉到新位置——張數變多往上捲、變少往下捲；越低位轉越多圈（像真的水表），快速、尾段減速停住
  let odoSet = () => {};
  function wireOdo() {
    const drums = [...el.lcd.querySelectorAll('.tune-odo')].map(d => {
      const st = d.querySelector('.strip'); let html = ''; for (let k = 0; k < 30; k++) html += `<span>${k % 10}</span>`; st.innerHTML = html;
      return { d, st, p: 0, raf: 0 };
    });
    const draw = o => { const h = o.st.firstElementChild.getBoundingClientRect().height || 1, H = o.d.getBoundingClientRect().height; const q = ((o.p % 10) + 10) % 10;
      o.st.style.transform = `translateY(${(H - h) / 2 - (q + 10) * h}px)`; };
    let shown = 0;
    odoSet = v => {
      v = Math.max(0, Math.min(99999, v | 0)); const from = shown; shown = v; if (from === v) { drums.forEach(draw); return; }
      const dir = v > from ? 1 : -1;
      drums.forEach((o, i) => {
        const k = 10 ** (drums.length - 1 - i), D = Math.floor(v / k) - Math.floor(from / k);
        cancelAnimationFrame(o.raf); const p0 = o.p, cur = ((Math.round(p0) % 10) + 10) % 10, to = Math.floor(v / k) % 10;
        if (!D && cur === to) { o.p = Math.round(p0); draw(o); return; }
        let step = dir > 0 ? (to - cur + 10) % 10 : -((cur - to + 10) % 10);
        if (!step) step = 10 * dir;                                   // 轉了整圈回到同一個數字
        const extra = Math.min(2, Math.floor(Math.log10(Math.abs(D) || 1)));   // 低位多轉幾圈
        const p1 = Math.round(p0) + step + 10 * extra * dir, dur = Math.min(700, 260 + Math.abs(p1 - p0) * 16), t0 = performance.now();
        const tick = now => { const u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 3); o.p = p0 + (p1 - p0) * e; draw(o);
          if (u < 1) o.raf = requestAnimationFrame(tick); else o.p = ((p1 % 10) + 10) % 10; };
        o.raf = requestAnimationFrame(tick);
      });
    };
    drums.forEach(draw);
    new ResizeObserver(() => drums.forEach(draw)).observe(el.lcd);
  }

  // 星號用像素圖（DotGothic16 沒有 ★，備用字型的星又小又糊）
  const STAR = '<svg class="st" viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h1v2H3zM0 2h7v1H0zM1 3h5v1H1zM2 4h3v1H2zM1 5h2v1H1zM4 5h2v1H4zM0 6h2v1H0zM5 6h2v1H5z"/></svg><span class="sr">星</span>';
  let stuckT = 0;
  function wireFilters(host) {
    const drums = {};
    host.querySelectorAll('.tune-flt').forEach(hit => {
      const k = hit.dataset.k, strip = hit.querySelector('.strip'), win = hit.querySelector('.fdrum');
      let opts = null, n = 1, spans = [], P = 0, drag = null, wheelT = 0;
      const wrap = i => ((i % n) + n) % n, rowH = () => spans[0].getBoundingClientRect().height || 1;
      // 換一組選項（子類別跟著類別換）；只剩「全部」時上下不墊鄰格，看得出來沒得轉
      const fill = () => { opts = FILTER_OPTS[k]; n = opts.length; drag = null; P = 0;
        const one = opts.map(o => `<span>${esc(o[1]).replace(/★/g, STAR)}</span>`).join(''), pad = n > 1 ? one : '<span></span>'; strip.innerHTML = pad + one + pad; spans = [...strip.children];
        hit.setAttribute('aria-valuemin', '0'); hit.setAttribute('aria-valuemax', String(n - 1)); };
      const stuck = () => { if (G.on) { gSay('撥到 SCAN 才能選類別'); SND.no(); return true; } if (n > 1) return false; clearTimeout(stuckT); if (FILT.genre && !SUBS) loadSubs();
        el.hint.textContent = !FILT.genre ? '子類別：先在左邊選類別' : subsErr ? '子類別載入失敗，再試一次' : '子類別載入中…';
        stuckT = setTimeout(() => { el.hint.textContent = modeHint(); }, 2500); return true; };
      fill();
      const at = (pos, anim) => {
        P = pos; strip.classList.toggle('anim', !!anim); const h = rowH();
        strip.style.transform = `translateY(${(win.getBoundingClientRect().height - h) / 2 - (pos + n) * h}px)`;
        const c = Math.round(pos) + n, all = wrap(Math.round(pos)) === 0; spans.forEach((sp, j) => { const on = j === c; sp.classList.toggle('sel', on); sp.classList.toggle('all', on && all); });
      };
      const settle = () => { const r = Math.round(P), w = wrap(r); strip.classList.remove('anim'); if (w !== r) at(w + (P - r), false); };
      strip.addEventListener('transitionend', settle);
      const show = (idx, anim) => { if (opts !== FILTER_OPTS[k]) { fill(); if (n > 1 && anim) { at(-2, false); strip.getBoundingClientRect(); } }   // 換了一組：轉兩格進來
        const r = Math.round(P); let d = idx - wrap(r); if (d > n / 2) d -= n; else if (d < -n / 2) d += n; at(r + d, anim && d !== 0 || anim && P !== r); if (!anim) settle();
        hit.setAttribute('aria-valuenow', String(idx)); hit.setAttribute('aria-valuetext', opts[idx][1]); };
      const tick = () => { sfxTick(); try { global.navigator.vibrate?.(6); } catch (_) {} };
      hit.addEventListener('pointerdown', e => { if (stuck()) return; settle(); drag = { y0: e.clientY, base: P, last: wrap(Math.round(P)), moved: false }; try { hit.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
      hit.addEventListener('pointermove', e => { if (!drag) return; const dy = e.clientY - drag.y0; if (!drag.moved && Math.abs(dy) < 6) return; drag.moved = true;
        let pos = drag.base - dy / rowH(); while (pos < -0.5) { drag.base += n; pos += n; } while (pos >= n - 0.5) { drag.base -= n; pos -= n; }
        at(pos, false); const w = wrap(Math.round(pos)); if (w !== drag.last) { drag.last = w; tick(); } });
      hit.addEventListener('pointerup', e => { if (!drag) return; const d = drag; drag = null;
        if (d.moved) { setFilter(k, wrap(Math.round(P))); return; }
        const r = hit.getBoundingClientRect(); tick(); setFilter(k, FILT[k] + ((e.clientY - r.top) / r.height < 0.635 ? -1 : 1)); });
      hit.addEventListener('pointercancel', () => { if (!drag) return; drag = null; show(FILT[k], true); });
      hit.addEventListener('wheel', e => { e.preventDefault(); const now = performance.now(); if (!e.deltaY || now - wheelT < 120) return; wheelT = now; if (stuck()) return; tick(); setFilter(k, FILT[k] + Math.sign(e.deltaY)); }, { passive: false });
      hit.addEventListener('keydown', e => { let to = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') to = FILT[k] + 1; else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') to = FILT[k] - 1;
        else if (e.key === 'Home') to = 0; else if (e.key === 'End') to = n - 1; if (to === null) return; e.preventDefault(); if (stuck()) return; tick(); setFilter(k, to); });
      drums[k] = { show };
      show(FILT[k], false);
    });
    wireOdo();
    syncFilterUI = (anim = true) => {
      for (const k in drums) drums[k].show(FILT[k], anim);
      if (G.on || G.boot) return;   // 修歌時滾筒、燈、水表都借去當拉霸用
      host.querySelectorAll('.tune-fled').forEach(l => l.classList.toggle('on', FILT[l.dataset.k] > 0));
      odoSet(N ? passN : 0); el.lcd.setAttribute('aria-label', `符合 ${N ? passN : 0} 張`); el.lcd.classList.toggle('zero', !!N && passN === 0);
      el.rand.disabled = !N || passN === 0; el.all.classList.toggle('on', !!filterActive());
    };
    el.rand.onclick = () => { if (!N) return; if (G.on) { gDice(); return; } sfxClick(); randomPick(); };
    el.all.onclick = () => { if (G.on) { gStop(); return; } sfxClick(); resetFilters(); };
    syncFilterUI(false);
  }

  // ── 前幾台一定是大家認得的 ────────────────────────────────────────────
  // 封面一眼認得、有試聽、幾乎不冷門的 153 張（華語日語約四成），封面跟試聽網址先寫好：一進來不用等 1.3 MB 的對照表，馬上開得出來。
  // 壞掉的時候隱約認得出來，修好那一下才會「啊，是這張」。網址失效就照常去查（見 gFetch、gSound）。
  // 每行：藝人、專輯、封面（24 碼的是 Spotify，~ 開頭的是 Apple）、試聽（Apple 的 AudioPreview 編號｜識別碼｜檔號｜副檔名）
  const STARS = `周杰倫	Jay	~Music125/v4/60/4c/f3/604cf3da-2be3-f55e-9b6d-cf0792d9d870/JAY.jpg	221|4297aae0-c997-12df-7d10-a14685cffcc6|7566330534609965171
周杰倫	葉惠美	~Music115/v4/45/8a/e4/458ae484-dc8b-5683-ce04-8d2948346462/JAY.jpg	221|20d0e7db-9c12-795a-d738-2fc3dde4ac9a|10317517925583301645
周杰倫	七里香	~Music115/v4/29/c1/2d/29c12de6-54b4-f549-9d9f-07d8a04221ea/JAY.jpg	221|994ee285-7c0d-73ab-85b7-8d3899a17242|12441330510018253101
蔡依林	舞孃	~Music116/v4/38/1a/41/381a413b-ece1-b8cf-60e1-a661c0b6124e/0094637170328.jpg	221|cabcb9e6-3d11-5b74-5698-420db485070c|14212037994139512200
蔡依林	Ugly Beauty	~Music114/v4/b6/60/9c/b6609c02-1c81-4a8d-05c0-a86deed086c4/886447475621.jpg	221|69b31ae4-d501-7a4e-fcbe-176b401f527b|1773036438364483271
S.H.E	不想長大	8ce506a6697a437701eaeeb8	211|58489459-9aa2-84b0-b198-8f973f48034e|12423410430624709656
五月天	後青春期的詩	~Music69/v4/fd/ba/9e/fdba9e89-6336-d3e4-ee00-94184f9a5c2c/BD0016-_-.jpg	221|80aaa2ca-171a-b74b-72de-81fcc8cdec0f|2062386005950218021
五月天	時光機	~Music125/v4/59/03/0a/59030ac6-3c18-c5f4-3770-ae08beaa2de2/dj.qlguzxkk.jpg	221|e2a67f07-9f22-90d6-f575-eeaf471f215d|1943213537184020724
五月天 Mayday	人生海海	6f8b3faa48284db02c55aa16	211|f22b3358-e1be-313f-f0da-06236a4b8451|8880154370705799559
五月天 Mayday	愛情萬歲	ecffec71478b28134ebc7fa5	211|2a9ad927-23fb-22cb-6b4c-3b3b71b1a88c|13780998646913755556
蘇打綠 sodagreen	小宇宙	f455f6b17df809e48fad7379	211|757ecc0d-d419-754e-be9a-5eb47e8f235f|8531890385184388935
陳綺貞 Cheer Chen	華麗的冒險	d8832d0133d9f6bf0aad2cce	211|5a4bc85e-96fe-cab2-2c0a-95dc18897dbe|141676754261518796
張懸 Deserts Chang	神的遊戲	1c6ac8225fdc5060d21b41fb	211|3514a900-5fb7-7157-8356-4fa260e522c8|7912937344913544925
張懸 Deserts Chang	My Life Will...	~Music/2c/65/a6/mzi.gfyizvei.jpg	211|d45b315b-6408-2a2d-edd5-9c19062ab52a|6045657347931644209
告五人 Accusefive	運氣來得若有似無	dea5f1d53c6450cde827daef	221|0169709b-b7c4-2b3b-c497-26ed0527e520|12422750865636199283
告五人 Accusefive	我肯定在幾百年前就說過愛你	7a2aff746e4093fecd950130	211|2f486aea-49ce-4bd8-0392-1b46b5b99c40|9473331430726024879
茄子蛋 EggPlantEgg	卡通人物	71feed027741391dba78fde7	221|19312e5e-3fcb-c59c-fe35-6fe431bfad67|14325981858551569708
魏如萱 waa wei	末路狂花	bb5cc550370c7c17a345a6e8	211|e533bb5c-ecdc-f79b-14c7-396e95caec91|10869841361505167476
王若琳 Joanna Wang	Start from Here	~Music124/v4/aa/a6/05/aaa605bf-bd12-47f0-6d18-06c06acae7ab/mzi.neacdubs.jpg	211|09954a85-2a26-8d25-0ae3-38a5221b96c9|10964950208470545491
楊乃文 Naiwen Yang	Silence	a7e3afbde798c17cedf716a8	221|3faaf1b6-713d-2264-c21a-eb0ad3749091|3165319451715954711
楊乃文 Naiwen Yang	One	efb89818d4651a50965ac1ba	221|494d1e7f-4caf-2b8c-25ff-ed0129ff90ad|15281578371797260925
王菲 Faye Wong	浮躁	~Music128/v4/f6/31/d6/f631d6d6-1fd0-272a-3feb-de30b4e69ace/00602517665095.rgb.jpg	211|bb1b03e2-de85-7890-9a50-1f08f0e53b66|2975080692529600667
王菲	唱遊	~Music125/v4/58/0e/51/580e517e-69a0-decc-96a4-b39fee54945c/Untitled.jpg	221|4dcb2622-1524-f937-05de-6baad0412d15|8182413927380279026
羅大佑	之乎者也	302f7d342e0580656ccc2c2d	221|5e16c835-df85-2183-6d8c-325cb3cc842e|2373174907656040679
羅大佑	未來的主人翁	f750e853571146b31e14674b	221|c6cc2b13-22db-5b67-54d3-1d2d43b1d60f|3956643673697248640
伍佰 & China Blue	愛情的盡頭	~Features125/v4/1d/21/74/1d2174c0-082b-f5ca-b10f-70eb2f2e2d6b/dj.elmpxlwy.jpg	211|ca78eb58-bdf3-9f7a-d126-1dab34b3f758|7386062404929800244
伍佰 & China Blue	白鴿	~Music116/v4/d8/4b/00/d84b0045-b9b9-cf19-dfd9-be9cae856b32/4710149706171_cover.jpg	221|7ea09b8d-3905-5215-1d61-44fb3cd7d9ed|7092918325327679953
伍佰 & China Blue	淚橋	~Music6/v4/50/bc/47/50bc4768-ebd1-7324-0faf-79897a18a22b/iTunes.jpg	211|80e6cf87-d3d3-2c9c-e559-4403760e3cd3|717621541580308500
陶喆	I'm OK	~Music115/v4/d0/77/fc/d077fcf8-6a17-e7ea-6c91-6cf40ad39d81/825646245383.jpg	221|4c028e61-72a8-2711-f0e2-9ebe4ae72f62|13507378831979637287
陶喆	黑色柳丁	~Music114/v4/05/7a/97/057a9723-2dbd-873b-81e0-5090879b2942/825646245352.jpg	211|12c8a5d7-4af8-0028-ebbc-a8554952330c|15810752807673167380
張學友	吻別	~Music118/v4/bf/c1/93/bfc19337-d44e-9bbc-2878-dec47d1c645d/00731451920820.rgb.jpg	211|12dbce07-47bc-dc49-05d7-eab7e057af57|3837636671161943771
陳奕迅	U87	~Music115/v4/62/52/5c/62525cbe-f9cd-90ee-820e-db3f75d29c80/00602498308905.rgb.jpg	211|74336fb6-4fb5-5018-c8f1-4b7cfcf53781|6444813244565180853
王力宏	蓋世英雄	~Music124/v4/f9/82/88/f98288eb-ea32-6c8c-7919-357c31a4b437/1400X1400.jpg	211|1d2bd340-2e7f-7eac-28d6-ef3badf5ea7f|16313711200530441356
光良	童話	~Music125/v4/e8/d1/46/e8d146b6-de00-8135-9eca-e9123635a4a9/mzm.vcrwixfk.jpg	211|cd6a0d51-bc88-01dc-f3ab-acc7e315f84b|12382882328959368849
梁靜茹	燕尾蝶	~Music124/v4/83/c1/66/83c1665d-af9a-ae17-769a-8995018e143f/dj.nbokcidv.jpg	221|b0202972-f972-816b-fcd0-a00a5ecc356d|6532015252834454213
周華健	花心	~Features/v4/1b/9a/b9/1b9ab984-b624-d41b-5ca1-eaf5c3f8901f/dj.zmujycuz.jpg	211|449a2a7e-9372-cc80-e4c0-ab7b86eba12a|10799847911115878161
王傑	一場遊戲一場夢	~Music115/v4/61/3f/6d/613f6df3-b5a6-2670-1828-011877fc8218/mzi.bmvmzpux.jpg	211|84596aab-986c-d025-2e40-ad2c131d0b9c|5979947135983612270
陳淑樺	跟你說 聽你說	~Music112/v4/69/1b/7a/691b7adc-1969-a285-63a5-053bad66a063/dj.jzfeljrh.jpg	221|278a66b3-5eac-00d0-6b6e-44405ce9220a|17448894148168668704
張惠妹	我可以抱你嗎？愛人	~Music221/v4/60/3f/19/603f19b6-2fd4-6505-c523-a60b5c542018/4715202200634.jpg	221|aed51546-8517-3768-cab1-8b226a4ac2eb|9314108219218685003
MC HotDog 熱狗	Wake Up	c7cc6baaff3cd8278f17b93d	211|ae8f31f0-e1be-0c62-5d46-fd8b44a258bc|7161050353895896903
宋冬野	安和橋北	~Music211/v4/9a/dd/6f/9add6fc1-12c4-45b9-3f1e-e2cb9ba00200/25UMGIM42190.rgb.jpg	221|ddd85bb4-0b82-6a8d-e10f-520f312ceb3e|8632276885888443117
鄧麗君 Teresa Teng	我只在乎你	83ce9f50a676383703ee4b2c	221|6cf1768e-346f-f5a2-20fd-13eefdeb0b92|1311531404540276212
譚詠麟	愛情陷阱	~Music115/v4/dd/3b/13/dd3b137b-221a-76ba-d47d-672a8009f7ea/00042282427922.rgb.jpg	221|5126bb7b-3c89-bcb7-3746-655baf929e1f|12210499946456320847
BTS	LOVE YOURSELF 轉 'Tear'	a274bd961be8afb88d0d5c54	221|836f0f3c-fb8d-a70e-5e77-5c87e2d37d62|1406277017641177283
宇多田ヒカル	First Love	4fa36b14a276fe560940baa0	221|d0b823d5-e55b-6ee8-c1ec-2c91fd43aba3|706648209162590351
宇多田ヒカル	DEEP RIVER	~Music124/v4/99/d0/75/99d0758c-cc9e-81e4-1fd0-cc1e1dabc8c7/00602577312663.rgb.jpg	221|c7a184bf-c2e5-f710-b660-f4d94f7fb84e|14656331264039734811
宇多田ヒカル	HEART STATION	~Music114/v4/6c/bc/52/6cbc526c-ce69-b94e-5f0e-c130ee0cbd0f/00602577312717.rgb.jpg	211|911c321b-0fd0-41a4-c8d7-e252f720e956|314301487467940157
大滝詠一	EACH TIME	60d27039a5a914372c646af8	221|ae67d804-cddb-7fcb-c0cd-0907dee76538|8640401089246446190
松田聖子	風立ちぬ	~Music124/v4/71/36/56/7136565f-c32c-04c0-2b86-075694866c1e/jacket_MHCL20149B00Z_550.jpg	211|6c9dd08c-f4c1-a599-3f64-96df463f7c73|12116145290242703586
米津玄師	BOOTLEG	~Music124/v4/1b/7a/5e/1b7a5e77-b0c4-6e32-f3ee-c09c70f8378e/jacket_SRCL09571B00Z_550.jpg	211|55c0aaf3-d74d-9b62-4126-63d9c0345561|6612008514607888435
星野源	POP VIRUS	~Music114/v4/ca/7d/9c/ca7d9ca5-8567-8ab7-19e0-960f47e55e05/VICL-65085.jpg	221|ae60c413-9480-bed5-9486-b813e0f1ef76|7736135511599968000
藤井風	HELP EVER HURT NEVER	~Music124/v4/96/4e/5b/964e5b6e-4766-63ba-7e50-9f8a5bd0569e/20UMGIM17280.rgb.jpg	221|b127a427-710b-e65f-e734-ead910b94cbc|692825803667967327
高中正義	虹伝説 The Rainbow Goblins	~Music118/v4/a2/33/3b/a2333b15-c21e-7979-cfd0-5e42c2fa362d/00602498911693.rgb.jpg	118|81d91a9d-04d3-eb03-5321-e9295257468b|7898347950324178508
荒井由実	Misslim	~Music118/v4/52/9c/a0/529ca062-8a63-d1d7-5e6b-6774ba415dc2/00602567988229.rgb.jpg	211|a08e1701-8fb4-5b09-564c-bb4556a521e2|6949895495558317230
小沢健二	LIFE	~Music211/v4/c5/39/80/c53980e2-d6d0-7034-4b00-22a024c2b189/17UM1IM55251.rgb.jpg	211|83f69654-39cd-f587-a608-5333f21037a5|14034724941606281830
Mr.Children	深海	abce05bcd22d137a52ba2f30	115|5540d128-097a-f528-60c9-b728d1c83f04|12841623240451278625
鷺巣詩郎	NEON GENESIS EVANGELION	~Music114/v4/77/65/fa/7765fa66-2af8-dce3-fb4c-18cc68d6ba77/886448179139.jpg	211|bc731b20-2b4a-aa0a-08e3-cdead8d612bf|2050640833676529854
Air	Moon Safari	f175f7e9aa80290164db00a3	221|e2446247-0497-4208-27b0-6fc94901fd9f|11967738546795294881
Daft Punk	Homework	8ac778cc7d88779f74d33311	221|4ca5d77c-d5d9-efeb-9838-600f5b60bde8|7271503176898847087
Daft Punk	Random Access Memories	9b9b36b0e22870b9f542d937	221|dc1ec21b-96a0-470c-ee89-2b09346fa847|7827098614541126525
Fatboy Slim	You've Come a Long Way, Baby	~Music114/v4/97/04/52/97045290-59ff-5f50-6cee-28594a376ae3/5025425551130.jpg	221|896dad1d-c721-430e-ae28-8142f8a2e70c|14620595002834114074
Kraftwerk	Autobahn	~Music211/v4/49/a6/b0/49a6b061-cbd8-ede5-446d-dae8b50e3b32/5099996601457.jpg	211|5976f0df-62c8-3c8b-d512-84dee6200c2e|13420799019023363204
Madonna	Ray of Light	~Music115/v4/dd/2b/8d/dd2b8d84-e032-94d2-473a-3f8efd18fe36/dj.rwfgroxa.jpg	221|857d5e80-5925-1acf-84f5-061b1d96bae6|603663357423777351
Massive Attack	Mezzanine	~Music115/v4/0a/98/55/0a98555b-8d9d-3b46-660a-b91261557d17/00724384559953.rgb.jpg	221|dbaf6e32-911f-be9d-e2b0-0e48189d14fe|14963447783895938076
Moby	Play	~Music211/v4/33/d0/df/33d0df83-1ebe-f791-cf78-0c8e77283883/0724347387159.jpg	221|7c5d9036-b721-34a2-5929-ef7d9297f403|14494042721602460647
The Chemical Brothers	Dig Your Own Hole	~Music125/v4/54/c6/e4/54c6e459-524b-790c-80d6-5dee6cde1633/00724384295059.jpg	221|33597bcb-8c82-6882-de18-7e2c28188c67|8665126214156159651
The Prodigy	The Fat of the Land	8688e410538bc27972791f4c	221|45936413-1ef6-988e-34ea-3e5ac6c727a0|2838928443270353189
The Avalanches	Since I Left You	~Music115/v4/a2/13/79/a2137927-8f49-fcb7-9cbf-09801fea7d26/06UMGIM72874.rgb.jpg	112|c30f294e-d514-7a09-37cd-f0fdea349625|7895888132801784491
Charli xcx	Brat	~Music221/v4/88/4e/63/884e6321-ad41-aab1-f6f0-20efcafcfd55/075679666130.jpg	221|3e663fc9-27f2-004b-af19-f9b2999af2b4|134464475060977142
Bob Dylan	The Freewheelin' Bob Dylan	c7f7596cd80cbd6436086f80	221|9b95d0dc-f521-97b5-0a5b-ef2d9061dea9|17554021081344363110
Bon Iver	For Emma, Forever Ago	bf7c317a63c4f128b8823406	221|c353ef07-9302-e169-0c7d-e9873f99c1db|15074454966550904398
Simon & Garfunkel	Bookends	e67cbc6061edcdaa6f0cf570	221|b98ff72a-a075-4110-0477-3734863a56ee|8876939635675186117
Taylor Swift	folklore	~Music125/v4/ca/f3/67/caf367a5-2cf6-6b2e-a891-97dc57b19f08/20UMGIM64216.rgb.jpg	211|05ad2bd6-f50a-2891-8f36-609b4d57096b|14325632043827142588
Taylor Swift	Red	~Music221/v4/25/0d/7e/250d7e42-3a2f-19ac-f865-f1e04a4a1f97/12UMDIM01007.rgb.jpg	211|c4bf0627-2238-8705-f712-167e1cc95a7d|2642564076851602245
Tracy Chapman	Tracy Chapman	~Music126/v4/b8/c4/31/b8c431e9-a67d-3917-72e5-be9f5a1ebc46/075596077460.jpg	221|6f5241a2-3e98-3c1f-3cda-11f34da680aa|3951335061988287211
Phoebe Bridgers	Punisher	~Music115/v4/39/91/4f/39914f60-e9aa-4ae9-3962-44b0a5e5d570/656605150062.jpg	221|d0d20fa1-4db6-ee5f-4cc5-d7dd8facb031|9220669649194573759
Sufjan Stevens	Illinois	712c76b4152918fb8d37c53d	211|433a9868-d74c-3c05-ffb9-13ae3aa5c706|6371164588810414149
Beastie Boys	Licensed to Ill	~Music114/v4/e4/d7/81/e4d781e8-bd3f-486a-cd18-e9b3a7d12b34/00731452735126.rgb.jpg	221|38f022c8-a187-a078-1c96-7e4bc2abe579|17812634625468836235
Frank Ocean	Channel Orange	7aede4855f6d0d738012e2e5	211|0bca75ed-4df1-d8db-3465-82c9a99e8992|6216326598107126064
Fugees	The Score	~Music115/v4/c3/66/3f/c3663fe2-5c90-f701-93f8-54d5b56bc1df/888880608932.jpg	211|6027c81f-435a-1bad-394e-74218557c448|3515772158661717973
Kanye West	The College Dropout	25b055377757b3cdd6f26b78	221|667b4062-31e1-7850-e327-c42fed72fd9d|3600379320864062213
Kendrick Lamar	good kid, m.A.A.d city	2cd55246d935a8a77cb4859e	211|6c8b6925-647d-db57-2846-8cff9d02d565|3261562986439060143
Lil Wayne	Tha Carter III	~Music221/v4/6c/f8/21/6cf8210e-4c82-2b9a-8213-0d3ce0df5bdb/08UMGIM10308.rgb.jpg	221|fd0dfe54-c072-ab69-69de-69f925c30297|9325826586491547348
Nujabes	Modal Soul	~Music125/v4/79/7e/a1/797ea11f-b90c-c4c5-f874-6a6ccd2c22a7/HPD5.jpg	211|b28ceb79-3577-bf0b-ff7b-f6a1336e29cf|16455029955323036412
OutKast	Stankonia	153b3d6495031cb813a7451c	221|d8830ff6-c347-08af-c6a9-42a22061b6c2|14860642198148606898
SZA	Ctrl	06d56b057cce5797538a16d5	211|80930e81-73a0-f495-5ce7-46013e73ab6b|10823851631334035424
TLC	CrazySexyCool	~Music115/v4/14/a8/69/14a86912-841d-3cb8-cf55-0439b15c6cab/dj.mjduepez.jpg	221|854d1ab6-85be-65d4-0c9a-6439800676be|784336923403827515
Rihanna	Anti	~Music113/v4/b9/d9/2a/b9d92a2d-4c5c-bc7f-eec3-6cad3e3ae009/16UMGIM03372.rgb.jpg	211|36afbcc1-7bdf-8a91-3619-a245adaa8ab8|8879924755544031946
John Coltrane	Blue Train	611ea3fb281f7956ffd33b77	211|4274bd86-1026-af36-de93-ba8ac03e9f8d|9135411222931316696
Norah Jones	Come Away with Me	~Music122/v4/80/7b/02/807b023b-fb9e-de08-4c62-dd45d7d2317e/22UMGIM10696.rgb.jpg	221|a65aa9fe-7eb7-70d4-d1a8-8757db1f0a89|3340636523536486480
Sade	Diamond Life	ad27e16c5f844ea1ad6797cd	125|30b24991-e873-53d6-e823-ba1907b4116b|14257358453064729220
Billie Eilish	WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?	~Music115/v4/1a/37/d1/1a37d1b1-8508-54f2-f541-bf4e437dda76/19UMGIM05028.rgb.jpg	221|1d8b6e95-d71a-e542-e43b-e820fdbd0504|10441316218194274283
Duran Duran	Rio	~Music221/v4/3d/42/36/3d42362f-2541-995b-db3b-f3b746af77a7/5021732387684.jpg	211|1a21ea76-c62a-50a8-2eff-198c292c1f88|7624527040927048081
Eurythmics	Sweet Dreams (Are Made of This)	~Music128/v4/e6/b7/c0/e6b7c046-af63-77ab-d227-7015d4bb7aeb/888880792679.jpg	221|084696fe-bc36-8669-9dfc-4cf046e3ac55|16321209338738959129
Kanye West	808s & Heartbreak	~Music115/v4/fb/5c/f2/fb5cf235-2ae9-34c3-1ddb-ef896fb14175/16UMGIM58688.rgb.jpg	221|f0aa0003-42a5-b79e-d524-f40bcd55f0b8|6312821299885041859
Lana Del Rey	Norman Fucking Rockwell!	~Music126/v4/c6/5f/b9/c65fb9eb-da2f-89a9-b640-2fff1fc3a660/19UMGIM61350.rgb.jpg	211|80616d56-8057-743f-b1d5-40c6926b1ad0|15310435543583230596
Lorde	Melodrama	~Music115/v4/8d/0d/15/8d0d1532-493b-52ec-6a29-a239ced6931b/17UMGIM81023.rgb.jpg	211|5298aa77-f5d0-e6b7-7f24-5d06409abfc8|4826261660034311199
Madonna	Like a Prayer	~Music114/v4/20/3c/f5/203cf53d-689e-528f-29d7-ba33758254aa/mzi.rotbotfl.jpg	211|0b238289-52e2-2107-5531-181836267ed2|6726729811402686020
Tame Impala	Currents	~Music115/v4/a8/2e/b4/a82eb490-f30a-a321-461a-0383c88fec95/15UMGIM23316.rgb.jpg	221|77681ffc-56e6-813c-e1bc-d94a9b5893c1|570579359857462588
Tame Impala	Lonerism	~Music115/v4/b7/40/9b/b7409bc6-24fa-b956-5613-4be8dc62be06/12UMGIM64219.rgb.jpg	211|a73a0d52-0e88-c5d0-051c-f93909a7d2f6|6138704619959495665
Taylor Swift	1989	~Music211/v4/32/1d/8e/321d8e9e-d806-b545-fd30-5c7aef575abc/14UMGIM34829.rgb.jpg	211|18cd5b49-a2e2-f5a9-2a14-063768d33308|10473831074441555801
Tears for Fears	Songs from the Big Chair	5e12c35cb4c848a927ef4b69	211|d8dca290-f445-0f78-f9d9-12104cf4ec3e|6118928587616054721
Bruce Springsteen	Born in the U.S.A.	a43a6482e327d623bb0c0f77	221|cf976e1c-1769-1747-5b30-13b2bf122f4d|2930450612609077309
Coldplay	A Rush of Blood to the Head	de09e02aa7febf30b7c02d82	221|aea62715-e6ae-9562-ba81-1f969a2ee2fa|9054259057357054559
Coldplay	Parachutes	9164bafe9aaa168d93f4816a	221|66f31a76-a6ed-cb4c-f353-23310a7ae9a8|10593596652344378873
Cyndi Lauper	She's So Unusual	ce023ce7dfdd5199bcdfd5a1	211|951ded3d-4e31-1452-42b6-cc36070a2204|10794841548233618528
David Bowie	Blackstar	edaa573d262bc9eddca6519b	211|a6390181-57ed-ffab-f674-b65fc72ec360|7192440292032142189
David Bowie	Hunky Dory	e464904cc3fed2b40fc55120	211|8521fdb8-4a46-2efa-8e9a-7a1e6474c1ae|15506151901672267484
Deftones	White Pony	5c53799f473fa3e1a48c00ed	221|86a3cd88-0036-3828-a67b-8174790c0355|17335092681325376243
Elvis Presley	Elvis Presley	e93d2246d92c8dd3e3edef7f	221|00208db7-4f5b-0350-1051-5f84e839b1df|14439384654385760245
Interpol	Turn On the Bright Lights	14f8df9fb9c2d3056a994390	211|1241bae8-75b4-81a6-a240-45e198811e6e|2150200519001203114
Korn	Korn	~Music114/v4/09/2b/e7/092be7d0-7697-220d-c000-97f366e723e4/mzi.anacpwuj.jpg	221|8e11d658-a045-6a72-ebb8-da95a2cc3d22|9626341967385658074
Led Zeppelin	Led Zeppelin	6f2f499c1df1f210c9b34b32	211|e4456b07-1f2d-9eed-66ec-0f2ef6bdfefd|8740498446766306940
MGMT	Oracular Spectacular	~Music115/v4/e5/06/cc/e506ccd5-56ec-3d4c-69f7-14900bea74f0/mzi.bbgsikee.jpg	221|5ed87fa5-68f7-f9e5-a5f6-73cb93e03a66|7498858739009811987
My Chemical Romance	The Black Parade	~Music124/v4/56/99/8a/56998a1c-efe7-fdf0-2b1d-e2da88d8df52/093624917724.jpg	211|43b7319f-a7d5-bf19-e84e-104dd8b1fff2|13858174737944209864
Nirvana	In Utero	c4f52ef8782f0e8ede4c1aaf	221|c8d2c14e-7628-66b5-69c0-49f99b3684bd|12296651630075683998
Nirvana	MTV Unplugged in New York	36c5417732e53e23cb219246	211|afdc0ded-e403-87f7-c36f-cc2d5986ff3d|14417859313674607225
Oasis	Definitely Maybe	820bf2b8036d5a2094daf3c6	211|ec8ea2ad-773c-af27-e5b4-fe229e5400b7|8436011174989032594
Pink Floyd	The Wall	b694e89ba937dd2631ff584c	211|8a214193-f9e0-fbeb-aad5-6ca8b8420dbb|2628810625325580575
Pink Floyd	Wish You Were Here	828e52cfb7bf22869349799e	221|ca73b075-9f43-5ba2-4a9c-494d2e2b1d6e|16835053037302358726
Radiohead	In Rainbows	de3c04b5fc750b68899b20a9	221|760b0415-ed76-cc02-b688-1a49789dbc34|10830186063789872228
Radiohead	Kid A	6c7112082b63beefffe40151	221|c5ebe37f-2f48-0daf-dfe3-2a138386925d|12219830978364632777
Radiohead	The Bends	9293c743fa542094336c5e12	221|a8c2e649-2a9d-8c7c-060b-7aced7644752|7424058486766692978
Santana	Abraxas	283cccda1ee115b8f44f1c8b	211|926d691a-5811-3500-1757-2553e0cc212b|12276019040190466737
Smashing Pumpkins	Mellon Collie and the Infinite Sadness	~Music115/v4/ca/ce/b2/caceb2ed-50f0-c666-e4d0-165a0a1541fc/13UABIM04008.rgb.jpg	211|fa34b886-904f-7f45-44e8-fb7487f016a0|2265496161501541934
Supertramp	Breakfast in America	a924b911ffbb6aab25c48a8a	221|ec5aaedf-7493-6df9-f18f-8c0388ad67d3|7892337859087768596
The Beatles	Revolver	28b8b9b46428896e6491e97a	211|99098388-9516-8d3b-df47-594bf758d1c2|1133000424273343422
The Beatles	Rubber Soul	ed801e58a9ababdea6ac7ce4	211|740ead5d-a518-3b89-42b7-18080c270872|18211500609417818063
The Beatles	Sgt. Pepper's Lonely Hearts Club Band	34ef8f7d06cf2fc2146f420a	221|2b5967b0-a5ee-bf1c-2898-180985b27caa|2648972463908296657
The Jimi Hendrix Experience	Electric Ladyland	522088789d49e216d9818292	221|8d654f57-f052-846a-9c29-504723061962|4356757738059144967
The Offspring	Smash	~Music116/v4/0a/a7/73/0aa773c6-b990-b2c8-6654-cc162501d0f3/0045778643264.png	221|2fda5110-d19a-7e7e-63e8-b9d6f6d4d59f|11131267856223947476
The Rolling Stones	Sticky Fingers	a1d9c9969f2a7ed27e449a3c	211|dc12632b-703c-2ca1-ae4e-8512b77e668f|16253787599170732766
The xx	xx	~Music221/v4/28/44/8e/28448e14-19be-438b-bc9b-8c1d3f68f578/609008295069.png	221|4a1de930-f0f2-484c-eea9-7d46bcd89de8|11582686532983847296
U2	Achtung Baby	~Music116/v4/fe/5e/4f/fe5e4f79-c74f-c39e-39dc-4c8a952b9665/17UMGIM98829.rgb.jpg	211|5805552a-bbb8-f2e3-8d76-f062b4be5874|16303709700552381316
Various Artists	Pulp Fiction: Music From the Motion Picture	e49c89a7fc51a391fdbda374	211|621f9315-692c-367b-fd5b-7e2fe28e5d10|9150088664166504743
Wings	Band on the Run	be7a3a1e2d663eea2918e5a3	221|4ecc646a-8a9c-cb9c-3d19-aa4e335563be|16725570726106470682
Mike Oldfield	Tubular Bells	631093c9071b1211de4be4c1	211|d0ad9ffc-9b15-847c-857f-c82546f4fe31|5838067582588501290
Jethro Tull	Aqualung	~Music115/v4/0a/a0/6f/0aa06f12-dcc9-1096-77cd-783af1bc393f/dj.kzxxwyvz.jpg	211|4910f435-9043-36c1-d43f-fabf6bc92ff9|2339058477304528151
Toto	Toto IV	ebd6d20c0082524244ef83df	211|bb3d07a3-b3af-2c99-5c9f-eb72796268c2|11871467005041854011
Metallica	Ride the Lightning	9ad3e9959f48d513886b8933	211|d2f814ed-a48d-becc-f4bd-489d1a89b104|6373597021972057819
Mitski	Be the Cowboy	c428f67b4a9b7e1114dfc117	221|ed8c5621-e18f-a134-c49e-81a66846c85f|12599772834971783225
LCD Soundsystem	Sound of Silver	e6272ad26e7a55bc342a6dd0	221|f029fd0f-209d-908c-f95a-18b30c54d768|3161069024874199241
Dua Lipa	Future Nostalgia	~Music116/v4/6c/11/d6/6c11d681-aa3a-d59e-4c2e-f77e181026ab/190295092665.jpg	211|59dc4dda-93ff-8f1c-c536-f005f6ea6af5|3066686759813252385
Michael Jackson	Off the Wall	2b74bf21c7e4f56758610949	211|7f8bbe6e-22e6-fd31-9592-7b0cdb72097b|6833962377729231084
Prince	1999	~Music20/v4/b7/f7/51/b7f75189-e6d0-21e0-caf2-c2b5acbb6f33/dj.rpyatgbj.jpg	211|9f61901a-ad1e-5d03-210d-a68e3ed8af98|1053844714447175007
Stevie Wonder	Innervisions	ea8ab1a548312b79ac955266	221|1e2143c3-df8b-0612-70af-f1957f6d75cc|10487360586205121425
Stevie Wonder	Talking Book	~Music114/v4/62/61/61/626161c0-f4d7-e6ff-8586-768340ef278f/00602537002382.rgb.jpg	211|594b880c-4744-0510-775c-73d8b06567e8|14855748840810986812
Whitney Houston	Whitney Houston	~Music221/v4/d4/e7/4b/d4e74b10-3476-3471-4b74-60a05103f876/196872754551.jpg	211|b185d26b-9276-33ee-c055-e467b46a55dd|4872726869982095832
George Michael	Faith	~Music125/v4/87/29/d2/8729d243-f06f-e588-3ddf-ffa87a2ce17e/mzi.yupygcca.jpg	211|3bbafcda-8454-2df5-300a-3a215beb4abb|17008812206809633065
Bad Bunny	Un Verano Sin Ti	~Music112/v4/3e/04/eb/3e04ebf6-370f-f59d-ec84-2c2643db92f1/196626945068.jpg	211|eec16130-2d09-e5a6-891e-21178c56436a|507894679185476986
Bob Marley & The Wailers	Legend	413a6c2c7b296d98171e5e21	211|0896b437-f975-f94d-52d5-06c5b0c4c937|16842992457304565935
Manu Chao	Clandestino	~Music211/v4/8b/46/05/8b4605ed-4f64-72c0-a618-e041b5b4270e/5060281616937_cover.jpg	221|9480e56b-d1bf-e6f8-af0a-5d3bb5a4b35c|916047728900147163
John Williams	Jaws: Music From the Original Motion Picture Soundtrack	ab20bec5a0973a0776f8f525	221|ab67f441-b14f-1902-f353-4100c6e932aa|4470349713199856556`;
  function starInit() {
    const by = new Map(STARS.split('\n').map(l => { const [a, b, u, v] = l.split('\t'), [n, id, mz, sx] = v.split('|'); return [a + '\t' + b, {
      u: u[0] === '~' ? `https://is1-ssl.mzstatic.com/image/thumb/${u.slice(1)}/600x600bb.jpg` : 'https://i.scdn.co/image/ab67616d0000b273' + u,
      v: `https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview${n}/v4/${id.slice(0, 2)}/${id.slice(2, 4)}/${id.slice(4, 6)}/${id}/mzaf_${mz}.${sx || 'plus.aac.p'}.m4a` }]; }));
    for (const c of CARDS) { const s = by.get(c.card.artist + '\t' + c.card.album); if (s && !c.card.tier) { c.star = true; c.pv = s.v; if (!c.card.coverUrl) c.card.coverUrl = s.u; } }
  }
  // ══ 試用版：修歌（2026-12-22 店主：「現在不夠有趣　另外用副本製作一個試用版　讓這個選歌遊戲更好玩更多樂趣」）══════════════
  // 一台歌壞掉了，三條滾筒狂轉。三顆輪子各管一種壞法，也就是三個煞車：轉對一顆，歌好一分、封面清楚一分、滾筒喀一聲停住一條；
  // 三條全停＝修好了，聲音掐斷半秒再整個打開、封面彈出來。
  //   修好以後輪子從煞車變成方向盤：往躁那邊扳，歌就跟著變躁，放手就往那個方向找下一台；扳到底＝直接去最躁的那一頭（見 gAim）。骰子鍵＝不挑方向。
  //   黑膠鍵＝收進袋子（還沒修好就按＝盲收，當場揭曉）。袋子只有五格，滿了要換掉一張；放掉的在下一台收訊的那一秒還撿得回來。
  //   輕輕撥只有撥的那顆會跑掉（近、快、好修），扳到底三顆全壞、怪台多，但也容易撞到大牌——每一下都自己決定要不要賭。
  //   時間到還沒修好＝溜走，燒掉一支真空管；修好大牌補回一支。按收工＝袋子全帶走；硬撐到三支燒光＝斷電，袋子裡的一張一張掉，只來得及救一張。
  //   越後面越趕、怪台越多（會飄／倒著播／沒畫面）。
  // 沒開聲音照樣玩得完：封面的六種壞法跟聲音一一對應（見 bkPaint）。
  // 零件全用現成的：類別／子類別／等級滾筒＝拉霸、三顆燈＝煞住幾條、水表＝訊號與年份、搜尋列的琥珀液晶＝機器講話、撥桿＝換模式。
  const AXES = ['x', 'y', 'z'], REEL_OF = { x: 'genre', y: 'sub', z: 'grade' };
  const AX_LO = { x: '靜', y: '輕', z: '冷' }, AX_HI = { x: '躁', y: '重', z: '暖' };   // 跟輪子旁邊印的字一樣
  const BAG_N = 5, TUBE_N = 3, G_SPAN = 34, G_BREAK = 8;
  const xyz = v => ({ x: v, y: v, z: v });
  const G = { on: false, st: 'off', paused: false, n: 0, tok: 0, c: null, img: null, twist: '', next: null, used: new Set(), seen: new Set(), artists: new Set(), bag: [], tubes: TUBE_N, hot: 0, log: [],
    tol: 5, t: xyz(50), base: xyz(50), lk: xyz(0), pl: xyz(0), dw: xyz(0), over: xyz(0), es: xyz(0), held: xyz(false), aims: {}, aim: null, steer: null, prev: null, wonAt: 0, ms: 0, left: 0, lim: 1, timed: false, run: false, touched: false, lastAx: 'x',
    msg: '', sayT: 0, hintAt: 0, raf: 0, last: 0, odoAt: 0, txtAt: 0, bkAt: 0, tickAt: 0, tickPos: xyz(0), swap: false, blind: false, wave: 0, sum: null, first: false };
  const LS = { get(k, d) { try { const v = JSON.parse(global.localStorage.getItem('dipTuneLab' + k)); return v === null ? d : v; } catch (_) { return d; } }, set(k, v) { try { global.localStorage.setItem('dipTuneLab' + k, JSON.stringify(v)); } catch (_) {} } };
  const SAVED = new Set(LS.get('Stars', []));   // 修好過的星（卡的雜湊），在星圖上一直亮著
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const vibe = p => { try { global.navigator.vibrate?.(p); } catch (_) {} };
  const gWait = ms => new Promise(r => setTimeout(r, ms));
  const gLater = (ms, fn) => { const tok = G.tok; setTimeout(() => { if (tok === G.tok && G.on) fn(); }, ms); };
  const lockedN = () => G.lk.x + G.lk.y + G.lk.z;

  // ── 機器講話：搜尋列的琥珀液晶（輸入框的提示字），最多 11 個全形字，只用 DotGothic16 有的字（沒有：甩、撿、跑、哪、溫、錄）；點進去搜尋時讓回「藝人或專輯」 ──
  function gSay(t, next, ms) { clearTimeout(G.sayT); G.msg = t; if (el.search && document.activeElement !== el.search) el.search.placeholder = t; if (el.say) el.say.textContent = t; G.hintAt = performance.now(); if (next) G.sayT = setTimeout(() => { if (G.on && G.msg === t) gSay(typeof next === 'function' ? next() : next); }, ms || 1500); }

  // ── 修歌的音效：全部現場合成，走原本的調頻音效那個 context，不經過效果鏈 ──
  let sfxNoise = null;
  function beep(type, f0, f1, dur, vol, at) {
    if (!state.audioOn || !AC || AC.state !== 'running') return; const t = AC.currentTime + (at || 0), o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  }
  function hiss(f, q, dur, vol, at, f1) {
    if (!state.audioOn || !AC || AC.state !== 'running') return; const t = AC.currentTime + (at || 0); if (!sfxNoise || sfxNoise.sampleRate !== AC.sampleRate) sfxNoise = pinkBuffer(AC);
    const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = sfxNoise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(AC.destination); s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  const SND = {
    tick(k, near) { beep('square', { x: 820, y: 980, z: 1160 }[k] * (1 + near * .7), 400, .016, .008 + near * .016); },
    lock(n) { const f = [150, 190, 240][n - 1]; hiss(2600, .8, .03, .5); beep('square', f * 2, f, .07, .07); beep('square', f * 5, f * 4, .03, .03, .045); },
    free() { hiss(1500, .8, .03, .25); beep('square', 210, 120, .06, .04); },
    pass() { beep('square', 1500, 1500, .03, .02); beep('square', 2000, 2000, .03, .016, .035); },
    clunk(far) { hiss(1800, .8, .03, .35); beep('square', far ? 300 : 230, 120, .06, .06); if (far) beep('square', 700, 700, .04, .03, .05); },
    gone(up) { hiss(up ? 700 : 3000, .6, .26, .4, 0, up ? 5200 : 260); },
    pull() { for (let i = 0; i < 7; i++) beep('square', 240 + i * 26, 160, .025, .035, i * .045); hiss(500, .7, .5, .22, .1, 2600); },
    win(big) { hiss(900, .5, .22, .6, 0, 5200); beep('square', 90, 48, .22, .1); (big ? [523, 659, 784, 1047, 1319] : [784, 1047]).forEach((f, i) => beep('square', f, f, .09, .03, .05 + i * .07)); },
    keep() { beep('square', 420, 880, .09, .035); hiss(1200, .8, .05, .4, .26); beep('square', 170, 110, .07, .07, .26); },
    drop() { hiss(2400, .7, .28, .25, 0, 500); },
    lost() { beep('sawtooth', 320, 46, .8, .035); hiss(1800, .5, .9, .35, 0, 300); },
    tube() { hiss(4200, .7, .07, .9); beep('square', 1900, 240, .12, .05); hiss(700, .6, .5, .2, .06, 200); },
    no() { beep('square', 150, 130, .08, .05); beep('square', 150, 130, .08, .05, .11); },
  };

  // ── 壞掉的封面：像一台沒調好的老電視 ─────────────────────────────────────────────────
  // 三個誤差各管一種毛病，往哪邊壞看得出來，跟聲音是同一件事：
  //   能量 太靜＝沒電：畫面慢慢往下滾、變暗（歌也變慢變低）；太躁＝電太強：往上狂滾、橫向撕裂（歌變快變尖）
  //   質地 太輕＝只剩幾條線（只剩高音）；太重＝大塊方塊（悶住）
  //   溫度 太冷＝泛藍、下雪花（沙沙聲）；太暖＝泛紅、熱氣晃動、過曝（破音）
  // 只用 drawImage 與色塊，不讀像素：跨網域的封面也能畫
  const BK_S = 72, BK_R = 288;
  const BK = { cv: null, g: null, tmp: null, cpy: null, img: null, snow: null, roll: 0, pop: 0, kick: 0, turn: false, dark: false };
  function bkInit() {
    if (BK.cv) return; const mk = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
    BK.cv = mk(BK_R); BK.cv.className = 'tune-bk'; BK.g = BK.cv.getContext('2d'); BK.tmp = mk(128); BK.cpy = mk(BK_R);
    BK.snow = [.05, .1, .17, .26, .36].map(d => [0, 1, 2].map(() => { const c = mk(BK_S), g = c.getContext('2d'); for (let y = 0; y < BK_S; y++) for (let x = 0; x < BK_S; x++) if (Math.random() < d) { const v = 90 + Math.random() * 150 | 0; g.fillStyle = `rgba(${v},${v},${v + 12},${(.4 + Math.random() * .5).toFixed(2)})`; g.fillRect(x, y, 1, 1); } return c; }));
  }
  // 沒有封面的：用卡的雜湊排一塊固定的色塊當底，照樣能修
  function bkStandIn(c) {
    const cv = document.createElement('canvas'); cv.width = cv.height = BK_S; const g = cv.getContext('2d'); let h = c.h || 7; const r = () => (h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) / 4294967296;
    const col = CELL_COLOR[c.cell] || '#8d9478'; g.fillStyle = '#14161a'; g.fillRect(0, 0, BK_S, BK_S);
    for (let i = 0; i < 26; i++) { g.globalAlpha = .25 + r() * .6; g.fillStyle = r() < .6 ? col : '#e9e2c8'; const w = 6 + Math.floor(r() * 5) * 6, hh = 6 + Math.floor(r() * 4) * 6; g.fillRect(Math.floor(r() * 12) * 6, Math.floor(r() * 12) * 6, w, hh); }
    return cv;
  }
  const POP_N = [5, 9, 16, 30, 56, 110], POP_MS = 50;
  function bkPaint(now, dt, e) {
    const { g, tmp, cpy, img } = BK, R = BK_R, S = BK_S; if (!g || !img) return; const px = n => n * R / S, rnd = Math.random;
    const slow = Math.max(0, -e.x), fast = Math.max(0, e.x), lt = Math.max(0, -e.y), hv = Math.max(0, e.y), cold = Math.max(0, -e.z), hot = Math.max(0, e.z);
    const t = tmp.getContext('2d'); let n = hv > 0 ? Math.max(4, Math.round(44 * Math.pow(5 / 44, Math.pow(hv, .75)))) : 44;
    if (BK.pop) n = POP_N[Math.min(5, Math.floor((now - BK.pop) / POP_MS))];   // 修好那一下：解析度一階一階衝上去
    t.imageSmoothingEnabled = true; t.imageSmoothingQuality = 'high'; t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, n, n);
    if (BK.turn && !BK.pop) t.setTransform(-1, 0, 0, -1, n, n);   // 倒著播的那台：封面也是倒的
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, sq = Math.min(iw, ih); t.drawImage(img, (iw - sq) / 2, (ih - sq) / 2, sq, sq, 0, 0, n, n);   // 不是正方形的封面：取中間那塊，跟修好後的原圖對得上
    // 上下滾：越不準滾越快；準了就往最近的一格歸位
    if (e.x) BK.roll += (slow ? 3 + 58 * slow : -(5 + 120 * fast)) * dt; else { const r = ((BK.roll % S) + S) % S, to = r > S / 2 ? S : 0; BK.roll = r + (to - r) * Math.min(1, dt * 14); if (Math.abs(BK.roll - to) < .6) BK.roll = 0; }
    if (RM_FX) BK.roll = e.x * S * .45; if (BK.pop) BK.roll = 0;
    const ry = px(Math.round(((BK.roll % S) + S) % S));
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.fillStyle = '#05060a'; g.fillRect(0, 0, R, R);
    g.drawImage(tmp, 0, 0, n, n, 0, ry, R, R); if (ry) g.drawImage(tmp, 0, 0, n, n, 0, ry - R, R, R);
    if (BK.pop) { const u = (now - BK.pop) / (POP_MS * 6); if (u < .3) { g.globalAlpha = 1 - u / .3; g.fillStyle = '#fff'; g.fillRect(0, 0, R, R); g.globalAlpha = 1; } return; }
    if (BK.dark) {   // 這台沒有畫面：整片雪花，只能用聽的
      g.fillStyle = '#05060a'; g.fillRect(0, 0, R, R); const d = BK.snow[3], v = RM_FX ? 0 : Math.floor(rnd() * 3), ox = RM_FX ? 0 : Math.floor(rnd() * S), oy = RM_FX ? 0 : Math.floor(rnd() * S);
      for (const [x, y] of [[ox, oy], [ox - S, oy], [ox, oy - S], [ox - S, oy - S]]) g.drawImage(d[v], px(x), px(y), R, R); return; }
    if (slow) { g.globalAlpha = slow * .5; g.fillStyle = '#05060a'; g.fillRect(0, 0, R, R); g.globalAlpha = 1; }
    if (hot || cold) { const k = Math.max(hot, cold); g.globalCompositeOperation = 'multiply'; g.globalAlpha = Math.min(1, .18 + k * .9); g.fillStyle = hot ? '#ff5a3c' : '#3f7bff'; g.fillRect(0, 0, R, R);
      g.globalCompositeOperation = 'screen'; g.globalAlpha = .22 * k; g.fillStyle = hot ? '#ff3a1a' : '#1a4cff'; g.fillRect(0, 0, R, R); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    if (hot) { const c = cpy.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(BK.cv, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = hot * .7; g.drawImage(cpy, 0, 0); g.globalAlpha = hot * .16; g.fillStyle = '#ffd9a0'; g.fillRect(0, 0, R, R); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      c.drawImage(BK.cv, 0, 0); const ph = RM_FX ? 0 : now / 110; for (let y = 0; y < S; y += 3) { const dx = Math.round(Math.sin(y * .32 + ph) * 5.5 * hot); if (dx) g.drawImage(cpy, 0, px(y), R, px(3), px(dx), px(y), R, px(3)); } }
    if (fast) { const c = cpy.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(BK.cv, 0, 0); const m = RM_FX ? 0 : Math.round(fast * 10); for (let i = 0; i < m; i++) { const y = Math.floor(rnd() * S), h = 1 + Math.floor(rnd() * 5), dx = Math.round((rnd() - .5) * 36 * fast); g.drawImage(cpy, 0, px(y), R, px(h), px(dx), px(y), R, px(h)); } }
    if (lt) { const gap = 1 + Math.round(lt * 3); g.fillStyle = '#05060a'; g.globalAlpha = .42 + .5 * lt; for (let y = -gap; y < S; y += gap + 1) g.fillRect(0, px(y + 1), R, px(gap)); g.globalAlpha = 1; }
    if (BK.kick) { const u = (now - BK.kick) / 130; if (u < 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - u) * .4; g.fillStyle = '#fff3c8'; g.fillRect(0, 0, R, R); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } else BK.kick = 0; }   // 鎖上一條：閃一下
    if (cold) { g.globalAlpha = cold * .46; g.fillStyle = '#05060a'; g.fillRect(0, 0, R, R); g.globalAlpha = 1;
      const d = BK.snow[Math.min(3, Math.floor(cold * 4))], v = RM_FX ? 0 : Math.floor(rnd() * 3), ox = RM_FX ? 0 : Math.floor(rnd() * S), oy = RM_FX ? 0 : Math.floor(rnd() * S);
      for (const [x, y] of [[ox, oy], [ox - S, oy], [ox, oy - S], [ox - S, oy - S]]) g.drawImage(d[v], px(x), px(y), R, R); }
    // 接縫那條黑帶最後畫：畫面再爛都看得到它往上還是往下滾（能量太躁還是太靜）
    if (ry && Math.abs(e.x) > .01) { const y = ry - px(3); g.fillStyle = '#05060a'; g.fillRect(0, y, R, px(6)); g.fillStyle = 'rgba(233,226,200,.5)'; g.fillRect(0, y, R, px(1)); g.fillRect(0, y + px(5), R, px(1)); }
  }
  // 壞掉的字：沒修好前盤名、藝人名是亂碼，煞住越多條、露出的字越多（位置固定，像慢慢解開）
  const isWide = ch => /[\u1100-\u115f\u2e80-\u9fff\uac00-\ud7a3\uf900-\ufaff\uff00-\uff60]/.test(ch);
  const NARROW = '0123456789#%&*+=<>/?', WIDE = 'アイウエオカキクケコサシスセソ';
  function garble(txt, k) { let o = '', i = 0; for (const ch of String(txt)) { i++; if (/\s/.test(ch) || (mix(fnv(txt + i)) % 1000) / 1000 < k) { o += ch; continue; } const s = isWide(ch) ? WIDE : NARROW; o += s[Math.floor(Math.random() * s.length)]; } return o; }

  // ── 拉霸滾筒：蓋在三顆篩選滾筒上（原本的字條只是藏起來）；離目標越遠轉越快，輪子就是煞車 ──
  const REELS = {};
  function reelBuild() {
    for (const k of AXES) { if (REELS[k]) continue; const f = REEL_OF[k], d = el.console.querySelector(`.tune-flt[data-k="${f}"] .fdrum`), box = document.createElement('div');
      box.className = 'tune-slot tune-reel'; box.style.cssText = `--rh:4.8cqw;font-size:${f === 'grade' ? '2.9' : '3.27'}cqw`; box.innerHTML = '<div class="ss"></div>';
      REELS[k] = { k, d, box, ss: box.firstElementChild, led: el.console.querySelector(`.tune-fled[data-k="${f}"]`), items: [], sp: [], pos: Math.random() * 5, v: 0, mode: 'idle', a: 0, b: 0, t0: 0, at: -1 }; }
  }
  const shuffled = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function reelPool(k, g) {
    if (k === 'x') return FILTER_OPTS.genre.slice(1).map(o => o[1]);
    if (k === 'y') return shuffled(SUBS && g && SUBS[g] ? SUBS[g].slice(1).map(x => x[1]) : Object.values(SUB_SHORT)).slice(0, 12);
    return ['經典5★', '冷門4★', '硬蕊3★', '經典4★', '冷門5★', '硬蕊5★', '經典3★', '冷門3★', '硬蕊4★', '殿堂', '異端', '流亡'];
  }
  const reelHtml = x => `<span>${esc(x).replace(/★/g, STAR)}</span>`;
  function reelFill(r, g) { r.items = shuffled(reelPool(r.k, g)); while (r.items.length < 8) r.items = r.items.concat(r.items); r.ss.innerHTML = r.items.concat(r.items, r.items.slice(0, 3)).map(reelHtml).join(''); r.sp = [...r.ss.children]; r.at = -1; r.pos = Math.floor(Math.random() * r.items.length); }
  const reelDraw = r => { const n = r.items.length || 1; r.ss.style.transform = `translateY(calc(var(--rh) * ${(-((((r.pos % n) + n) % n) + n)).toFixed(3)}))`; };
  function reelsOn() { reelBuild(); for (const k of AXES) { const r = REELS[k]; if (!r.box.isConnected) r.d.appendChild(r.box); r.d.classList.add('slotting'); r.box.classList.remove('hit', 'dead'); r.led.classList.remove('on'); reelFill(r); r.mode = 'spin'; r.v = 20 + Math.random() * 8; reelDraw(r); } }
  function reelsOff() { for (const k in REELS) { const r = REELS[k]; r.box.remove(); r.d.classList.remove('slotting'); r.mode = 'idle'; } }
  // 停在目標字：把字放到前面第 n 格，衝過頭一點再彈回來
  function reelStop(k, txt, ahead) {
    const r = REELS[k]; if (!r) return; const n = r.items.length, at = Math.floor(r.pos) + (ahead || 4), i = ((at % n) + n) % n; r.items[i] = txt;
    r.sp.forEach((s, j) => { if (j % n === i) { s.innerHTML = reelHtml(txt).slice(6, -7); s.className = 'h'; } else s.className = ''; });
    r.a = r.pos; r.b = at; r.t0 = performance.now(); r.mode = 'stop'; r.box.classList.add('hit'); r.led.classList.add('on');
  }
  function reelFree(k) { const r = REELS[k]; if (!r) return; r.mode = 'spin'; r.box.classList.remove('hit'); r.led.classList.remove('on'); }
  function reelsStep(dt, now) {
    for (const k of AXES) { const r = REELS[k]; if (!r || r.mode === 'idle' || r.mode === 'set') continue;
      if (r.mode === 'stop') { const u = Math.min(1, (now - r.t0) / 400), s = 1.9, e = 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); r.pos = r.a + (r.b - r.a) * e; if (u >= 1) { r.mode = 'set'; r.pos = r.b; } }
      else { const want = G.st === 'load' ? 27 : r.mode === 'fade' ? 0 : 1.6 + 25 * Math.pow(Math.min(1, Math.abs(G.es[k])), .75); r.v += (want - r.v) * Math.min(1, dt * (r.mode === 'fade' ? 2.4 : 8)); r.pos += r.v * dt * (RM_FX ? .15 : 1); if (r.mode === 'fade' && r.v < .3) r.mode = 'set'; }
      reelDraw(r); }
  }
  const TIER_ZH = { hall: '殿堂', pearl: '流亡', heresy: '異端' };
  const gLevel = c => { const d = c.card; if (d.tier) return TIER_ZH[d.tier] || '殿堂'; const s = [['經典', +d.classic || 0], ['冷門', +d.obscurity || 0], ['硬蕊', +d.accessibility || 0]].sort((a, b) => b[1] - a[1])[0]; return s[1] ? `${s[0]}${s[1]}★` : '未分級'; };
  const gGenre = c => (FILTER_OPTS.genre.find(o => o[0] === c.card.genres?.[0]) || [0, '未分類'])[1];
  function gSub(c) { const g = c.card.genres?.[0], p = (c.subs || []).find(s => s.startsWith(g + '/')) || c.subs?.[0]; if (!p) return NAMES[c.cell] || '其他'; const [gg, id] = p.split('/'); return (SUBS?.[gg]?.find(o => o[0] === id) || [0, SUB_SHORT[p] || NAMES[c.cell]])[1]; }
  const reelText = (k, c) => k === 'x' ? gGenre(c) : k === 'y' ? gSub(c) : gLevel(c);
  // ── 挑下一台：前面都是多半認得的盤，越後面越偏、也越容易遇到大牌（頂點牌）──
  const LVL = c => ({ cl: +c.card.classic || 0, ob: +c.card.obscurity || 0 });
  const KIND = {
    star: c => !!c.star,
    known: c => !c.card.tier && LVL(c).cl >= 5 && LVL(c).ob <= 2,
    near: c => !c.card.tier && LVL(c).cl >= 4 && LVL(c).ob <= 3,
    deep: c => !c.card.tier && LVL(c).ob >= 3 && LVL(c).cl >= 3,
    apex: c => !!c.card.tier,
  };
  function gKind(n, far) {
    if (far && Math.random() < .28) return 'apex'; if (n <= 3) return 'star';
    const u = Math.random(), a = Math.min(.18, .05 + n * .008); if (u < a) return 'apex';
    const v = (u - a) / (1 - a), d = Math.min(.55, .15 + n * .03); return v < d ? 'deep' : v < d + .3 ? 'near' : Math.random() < .5 ? 'star' : 'known';
  }
  // 連三首都修得很快：先去找一張大牌放著，找到了才說「骰子有大牌」——骰子就一定是它
  function gHot() { const p = gPrep('apex'); G.next = G.hotP = p; p.then(x => { if (G.next !== p || !x?.c.card.tier) return; G.lucky = true; G.hot = 0; if ((G.st === 'won' || G.st === 'kept') && performance.now() - G.wonAt > 1500) gSay(gIdle()); }); }
  const KIND_2 = { star: 'known', known: 'near', near: 'deep', deep: 'near', apex: 'known' };   // 找不到這種的，退而求其次
  // 在 SCAN 先設好的篩選（類別、等級、只看我的唱片櫃）照樣算數；這一輪出現過的、同一位藝人的不再出
  // s＝甩輪子指定的方向：從 s.c 這張往 s.k 軸的 s.dir 那邊走；近的＝同一種音樂、另外兩軸差不多、只往那邊多走一段（先放寬名氣，最後才放寬曲風），到底＝那一頭最極端的 8%
  function gToward(s) {
    const f = s.c, a = 'p' + s.k, room = s.dir > 0 ? 100 - f[a] : f[a], o = AXES.filter(k => k !== s.k);
    return (c, k) => { if (s.far) return s.dir > 0 ? c[a] >= 92 - k * 5 : c[a] <= 8 + k * 5; const d = (c[a] - f[a]) * s.dir; return (k > 2 || !f.card.genres?.length || f.card.genres.some(g => c.card.genres?.includes(g))) && d >= Math.min(9, room * .25) && d <= 42 && o.every(b => Math.abs(c['p' + b] - f['p' + b]) <= 22 + k * 11); };
  }
  // 沒有試聽的（站上那張表，將近兩成）：開著聲音時就不挑，免得備了貨才發現放不出來
  const gMute = c => { if (c.mute === undefined) c.mute = !!c.card.previewUnavailable || /^(unavailable|disabled)$/.test(global.DipPreviewStatus?.[idOf(c.card.artist, c.card.album)] || ''); return c.mute; };
  function gPick(kind, s) {
    const to = s && gToward(s), ok = (i, k) => { const c = CARDS[i]; return passes(i) && (!to || to(c, k)) && !G.used.has(i) && (k > 1 || !G.artists.has(c.card.artist)) && (k > 1 || KIND[k ? KIND_2[kind] : kind](c)) && !(state.audioOn && gMute(c)); };
    if (!PASS && !to) for (let t = 0; t < 600; t++) { const i = Math.floor(Math.random() * N); if (ok(i, 0)) return CARDS[i]; }
    for (let k = 0; k < 4; k++) { const a = []; for (let i = 0; i < N; i++) if (ok(i, k)) a.push(i); if (a.length) return CARDS[a[Math.floor(Math.random() * a.length)]]; }
    if (to) return gPick(kind);   // 那個方向沒有了（篩選太窄）：就近隨便挑
    // 篩選很窄（例如唱片櫃只有幾張）：放完就從頭輪；真的不夠，寧可重複也不放篩選以外的
    G.used.clear(); G.artists.clear(); G.seen.clear(); for (const b of G.bag) G.used.add(b.c.i); if (G.c) G.used.add(G.c.i);
    for (let t = 0; t < 3; t++) { const a = []; for (let i = 0; i < N; i++) if (passes(i) && (t > 1 || !G.used.has(i)) && (t || !(state.audioOn && gMute(CARDS[i])))) a.push(i); if (a.length) return CARDS[a[Math.floor(Math.random() * a.length)]]; }
    return null;
  }
  const within = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), gWait(ms).then(() => null)]);
  // 封面一律拿 500～600 見方的：Cover Art Archive 的原圖動輒好幾 MB，手機上會拖慢下一首
  const gUrl = u => holoSrc(u).replace(/(coverartarchive\.org\/release(?:-group)?\/[^/]+\/front)-\d+$/, '$1-500').replace(/(coverartarchive\.org\/release\/[^/]+\/\d+)(?:-\d+)?\.(?:jpg|png)$/i, '$1-500.jpg').replace(/(archive\.org\/download\/mbid-[^/]+\/mbid-[0-9a-f-]+-\d+)\.(?:jpg|png)$/i, '$1_thumb500.jpg');
  function gImg(url) {
    const one = u => new Promise(r => { const im = new Image(); im.referrerPolicy = 'no-referrer'; im.alt = ''; im.onload = () => r(im.naturalWidth ? im : null); im.onerror = () => r(null); im.src = u; });
    const hi = gUrl(url); return within(one(hi).then(im => im || (hi !== url ? one(url) : null)), 4500);
  }
  // 開場時試聽對照表（壓縮後 1.4 MB）先讓路：前幾首的試聽網址寫死在程式裡，不等它也有聲音。
  // 第一首開了、或真的有誰要查它（唱片櫃裡的、撥到 SCAN），才放它去抓；最多擋 8 秒
  let openGate = () => {};
  function gGate() {
    const raw = global.fetch, gate = new Promise(r => { openGate = r; setTimeout(r, 8000); });
    global.fetch = function (u) { return /apple-audio-runtime/.test(String(u?.url || u)) ? gate.then(() => raw.apply(global, arguments)) : raw.apply(global, arguments); };
  }
  // ── 備貨：一次找三台，誰的封面跟試聽先到就先上；晚到的放到架上，下次方向對得上就直接拿，不用再等 ──
  const STOCK = [], gHas = x => x.img && (x.url || !x.on);
  function gFetch(c) {
    const card = c.card, x = { c, img: null, url: '', on: !!(state.audioOn && cfg.player?.prefetch) }, look = () => (cfg.listCover || cfg.resolveCover)?.(card), show = u => { if (!u) return null; card.coverUrl = u; return gImg(u); }; if (x.on && !c.pv) openGate();
    x.p = Promise.all([
      x.on ? c.pv ? (x.url = c.pv) : within(cfg.player.prefetch({ artist: card.artist, album: card.album, spotify: false, youtube: false, itunes: true }), 5000).then(r => { x.url = r?.itunesData?.tracks?.find?.(t => t?.previewUrl)?.previewUrl || ''; }) : 0,
      within(card.coverUrl || look(), 5000).then(show).then(im => im || !c.star ? im : within(look(), 5000).then(show)).then(im => { x.img = im; }),
    ]).then(() => x, () => x);
    return x;
  }
  function gWarm(x) { if (x?.url) { if (unlocked && cfg.player.warmAlbum && !x.c.pv) cfg.player.warmAlbum({ artist: x.c.card.artist, album: x.c.card.album })?.catch?.(() => {}); else try { fetch(x.url, { mode: 'cors', cache: 'force-cache' }).catch(() => {}); } catch (_) {} } return x; }
  function gPrep(kind, s) {
    const to = s && gToward(s), i = STOCK.findIndex(x => x.c !== G.c && !G.seen.has(x.c.i) && passes(x.c.i) && (x.url || !state.audioOn) && (to ? to(x.c, 0) : KIND[kind](x.c)));
    const give = x => s ? x : gWarm(x);   // 扳著輪子只是在選方向：先備封面，放手（gGo）才下載試聽，來回扳著玩不會一直抓
    if (i >= 0) return Promise.resolve(give(STOCK.splice(i, 1)[0]));
    return new Promise(res => {
      let left = 0, tries = 0, best = null, done = false, out = null; const fin = x => { if (!done) { done = true; out = x; res(give(x)); } };
      const add = () => { const c = gPick(kind, s); if (!c) return; G.used.add(c.i); left++; tries++; const x = gFetch(c); best = best || x;
        x.p.then(() => { left--; if (gHas(x)) { if (done) { if (x !== out && STOCK.length < 6) STOCK.push(x); } else fin(x); return; } if (x.img && !best.img) best = x; if (!done && tries < 7) add(); if (!left) fin(best); }); };
      for (let k = 0; k < 3; k++) add(); if (!left) fin(null); setTimeout(() => fin(best), 5200);   // 太久就先開：封面晚到再補上（見 gOpen）
    });
  }

  // ── 全像板：修歌時封面換成壞掉的那張 canvas，板子跟光束先是沒顏色的灰，修好才染上這張的頻率顏色 ──
  const TINT_OFF = '#c9c2aa', TIER_COLOR = { hall: '#ffd34d', pearl: '#dfeaff', heresy: '#ff3b2f' };
  function gTint(hex) { const n = parseInt(hex.slice(1), 16), v = [n >> 16, (n >> 8) & 255, n & 255]; el.holo.style.setProperty('--rgb', v.join(',')); FX.rgb = v; }
  const gColor = c => TIER_COLOR[c.card.tier] || CELL_COLOR[c.cell] || '#5ee6f0';
  function gStar(c, on) {
    if (!THREE_OK) return; light(c); const i = c.i;
    if (!on) { for (let k = 0; k < 3; k++) col[i * 3 + k] = [.79, .76, .67][k]; sizeAttr[i] = 11; marker.scale.set(.2, .2, 1); marker.material.color.set(TINT_OFF); }
    geo.attributes.color.needsUpdate = true; geo.attributes.psize.needsUpdate = true;
  }
  const holoQ = s => el.holo.querySelector(s);
  function gBoard(anim) {
    const c = G.c; if (!c || !el.holo || document.activeElement === el.search) return; bkInit();
    const known = G.st === 'won' || G.st === 'kept'; clearTimeout(holoT); el.holo.classList.remove('on', 'lift', 'egg', 'closing', 'sum'); el.holo.classList.toggle('gone', G.st === 'lost');
    BK.img = G.img || bkStandIn(c); gTint(known ? gColor(c) : TINT_OFF); seedFx(); gStar(c, known);
    const cv = holoQ('.tune-holo-cv'); cv.replaceChildren(BK.cv); if (known && G.img) gHiRes();
    holoQ('.tune-holo-hd .c em').textContent = known ? NAMES[c.cell] || '' : `第 ${G.n} 首`; holoCard = c; gText(true); holoOn(); bkPaint(performance.now(), .016, G.es);
  }
  // 修好之後把低解析的 canvas 換成原圖；canvas 留在底下，之後轉輪子玩扭曲時再露出來
  function gHiRes() { const cv = holoQ('.tune-holo-cv'); if (!G.img || G.img.parentNode === cv) return; G.img.style.cssText = ''; cv.appendChild(G.img); }
  const TWIST = { drift: '會飄', rev: '倒著播', dark: '沒畫面' };
  function gText(force) {
    const c = G.c; if (!c) return; const known = G.st !== 'fix' && G.st !== 'load' && G.st !== 'open', n = lockedN(), k = known ? 1 : [0, .2, .5, .5][n];
    const put = (s, t) => { const e = holoQ(s); if (e && e.textContent !== t) e.textContent = t; };
    if (known && !force && G.shown === c) return; G.shown = known ? c : null;
    put('.tune-holo-t b', known ? c.card.album : garble(c.card.album, k)); put('.tune-holo-t span', known ? c.card.artist : garble(c.card.artist, k));
    put('.tune-holo-ft .xyz', AXES.map((a, i) => 'ETW'[i] + (known || G.lk[a] ? fmt(c[a]) : '?.??')).join(' '));
    put('.tune-holo-hd .np', known ? (G.st === 'lost' ? '溜走' : G.blind ? '盲收' : G.sec ? G.sec.toFixed(1) + ' 秒' : '') : TWIST[G.twist] || '');
  }
  // 剩多少歌：封面下面 15 格
  function gBar() {
    const b = G.bar; if (!b) return; const on = G.st === 'fix' && G.timed, n = on ? Math.ceil(G.left / G.lim * 15) : 0;
    if (b.n !== n) { b.n = n; b.el.style.visibility = on ? '' : 'hidden'; b.sp.forEach((s, i) => { s.className = i < n ? (n <= 4 ? 'r' : 'o') : ''; }); }
  }

  // 停掉一首之後馬上把靜音墊上：下一首要等 1～3 秒，中間完全沒有輸出的話 iPhone 會把聲音收走
  function gArm() { if (unlocked && state.audioOn && !G.away) { try { cfg.onGesture?.(true); } catch (_) {} } }
  function gHush() { stopPreview(); gArm(); }
  // 手指碰上來時喚醒聲音。歌正在播、墊底的靜音檔也在，就不用再叫（每叫一次播放器會把它停掉重放，iPhone 上可能頓一下）
  function gWake() { ensureAudio(); const d = cfg.player?.debugState?.(); if (!(d?.playing && d.ctx === 'running' && d.keepAlive === 'playing')) cfg.onGesture?.(state.audioOn); }
  // iPhone 要先點一下才准出聲：聲音還沒醒，第一首就先請人點一下，不然只看到壞掉的封面、聽不到壞在哪
  const TAP = '點一下　聽聽看怎麼壞的', HOW = '歌壞了　轉輪子修好它';
  const gQuiet = () => { try { return state.audioOn && !!cfg.player && cfg.player.audioContext?.()?.state !== 'running'; } catch (_) { return false; } };
  // ── 出聲：一定要在手勢之後、而且 AudioContext 真的跑起來才播（不然播放器會退到 <audio>，不經過效果鏈，等於把答案直接唱出來）──
  let gSndTok = 0;
  async function gSound() {
    const c = G.c, P = cfg.player; if (!G.on || G.away || !c || !P || !state.audioOn || !state.visible || playing === c || c.card.previewUnavailable || !['fix', 'won', 'kept', 'sum'].includes(G.st)) return;
    const tok = ++gSndTok; let a = null; try { a = P.audioContext?.(); } catch (_) {} if (!a) return;
    for (let i = 0; i < 100 && a.state !== 'running' && tok === gSndTok && G.c === c; i++) await gWait(50);   // 手機喚醒聲音有時要一兩秒
    if (a.state !== 'running' || tok !== gSndTok || G.c !== c || !G.on || G.away || !state.visible || !state.audioOn || playing === c) return;
    const broken = G.st === 'fix'; rigWake(); RIG.rev = broken && G.twist === 'rev'; rigSet(broken, broken ? G.es : xyz(0), .01);
    playing = c; watchPlayer(); let ok = false;
    try { ok = await P.playAlbum({ artist: c.card.artist, album: c.card.album, prefer: 'itunes', previewUrl: c.card.previewUrl || c.pv || '', fixedOnly: !!c.card.previewUrl, cover: c.card.coverUrl || '', auto: true }); } catch (_) {}
    if (!ok && playing === c) { playing = null; npBlocked = true; } if (G.msg === TAP) gSay(HOW);
  }

  // 試聽自己播完：還在修就從頭再放；收工時一張接一張放，五張放完一圈就安靜
  // 修好的時候試聽已經放掉大半：補放一次，修好的歌至少聽得到完整一段
  function gEnded(c) {
    if (!state.audioOn || cfg.audioPref?.() === false) return;   // 關了喇叭、或被串流搶走（播放器會先把開關寫成關）：不是播完，別自己接下去
    if (G.st === 'fix' && G.c === c) { gArm(); gSound(); return; } if ((G.st === 'won' || G.st === 'kept') && G.c === c && !G.again && performance.now() - G.wonAt < 21000) { G.again = 1; gArm(); gSound(); return; }
    if (G.st === 'sum' && G.sum.list.length > 1 && (G.loop = (G.loop || 0) + 1) < G.sum.list.length) gSelect((G.sel + 1) % G.sum.list.length); }

  // ── 一輪：拉台 → 修 → 開獎 → 收或放 → 下一台 ─────────────────────────────────────
  function gStart() {
    Object.assign(G, { st: 'load', n: 0, bag: [], tubes: TUBE_N, hot: 0, fixed: 0, fast: 0, log: [], sum: null, stopAt: 0, shown: null, next: null, lucky: false, due: false, first: !LS.get('Runs', 0), pace: +LS.get('Pace', 3.2) || 3.2 });
    G.dead = G.saved = false; G.used.clear(); G.artists.clear(); G.seen.clear(); gOld(); gBagUI(); gLine(); gSky(); if (el.hint) el.hint.textContent = modeHint(); gNext();
  }
  // 上次帶走的那幾張：灰灰的留在空格裡（點得開），收了新的就換掉
  function gOld() {
    const h = LS.get('Bag', []); G.old = h.length ? h.map(x => CARDS.find(c => c.h === x)).filter(Boolean).map(c => ({ c, img: null, old: true })) : [];
    setTimeout(() => { for (const o of G.old) within(o.c.card.coverUrl || (cfg.listCover || cfg.resolveCover)?.(o.c.card), 6000).then(u => u && gImg(u)).then(im => { if (im) { o.img = im; gBagUI(); } }); }, 2600);
  }
  async function gNext(s) {
    if (!G.on) return; const tok = ++G.tok, t0 = performance.now(), from = G.c, had = G.st === 'won' || G.st === 'kept', blind = G.due, up = s ? (s.k === 'y') !== (s.dir > 0) : Math.random() < .5; G.n++;
    gDueNow(); G.dead = false; G.prev = G.st === 'won' && from && !blind ? { c: from, img: G.img, blind: G.blind } : null;   // 沒收就走的：下一台收訊時還撿得回來
    if (had && playing === from && !G.paused) { SND.gone(up); rigDie(.26, up ? 2.6 : .2, () => { if (playing === from) gHush(); }); } else { gHush(); if (had) SND.gone(up); }
    for (const key in G.aims) if (key !== s?.key) G.aims[key].then(x => { if (x && gHas(x) && STOCK.length < 6) STOCK.push(x); });   // 扳過沒去的方向：備好的放回架上
    Object.assign(G, { st: 'load', steer: s || null, aim: null, aims: {}, swap: false, undo: null, blind: false, touched: false, sec: 0, skipAt: 0, shown: null, c: null, twist: '', auto: {}, mv: xyz(0), held: xyz(false) });
    hideHolo(); el.holo.classList.remove('gone', 'sum', 'fall'); unlight(); if (from) gPing(from, s); previewCard = null; pinned = null; RIG.rev = false; BK.pop = 0;
    for (const k of AXES) { G.lk[k] = 0; G.pl[k] = 0; G.dw[k] = 0; G.es[k] = 1; }
    reelsOn(); SND.pull(); vibe([8, 60, 8, 60, 8]); gKeys(); gBagUI(); gSay(s ? s.far ? `直奔最${s.end}的那頭` : `第 ${G.n} 首　往${s.end}找` : `第 ${G.n} 首　收訊中`); gKick();
    let nx = s ? s.p : G.next || gPrep(gKind(G.n)); if (!s) { if (G.next && G.next === G.hotP) G.hot = 0; G.next = null; G.lucky = false; } nx = await within(nx, 7000); if (tok !== G.tok || !G.on) return; loadSubs();   // 子類別表也等封面先到
    G.none = !passN; if (!nx) { const c = gPick('known') || CARDS[Math.floor(Math.random() * N)]; G.used.add(c.i); nx = { c, img: null, url: '' }; }
    if (passN && !passes(nx.c.i)) { const again = await within(gPrep(gKind(G.n)), 6000); if (tok !== G.tok || !G.on) return; if (again) nx = again; }
    await gWait(Math.max(0, (RM_FX ? 200 : 620) - (performance.now() - t0))); if (tok !== G.tok || !G.on) return;
    gOpen(nx);
  }
  function gOpen(x) {
    const { c, img } = x, now = performance.now(), n = G.n, first = G.first; G.prev = null; G.c = c; G.img = img; G.artists.add(c.card.artist); G.seen.add(c.i);
    // 壞幾顆看怎麼來的：輕輕撥過來的只壞撥的那一顆（後面偶爾再帶壞一顆），扳到底三顆全壞，骰子兩顆（後面三顆）；第一次玩的頭兩台不計時
    const s = G.steer, bad = first && n === 1 ? ['x'] : s ? s.far ? AXES : [s.k, ...(n > 8 && Math.random() < .45 ? [shuffled(AXES.filter(k => k !== s.k))[0]] : [])] : shuffled(AXES).slice(0, n <= 6 ? 2 : 3);
    G.twist = ''; if (n > (first ? 4 : 2) && Math.random() < (s ? s.far ? .5 : .16 : .3)) { const heard = state.audioOn && unlocked && !!x.url, pool = heard || !state.audioOn ? ['drift', 'rev'] : ['drift']; if (heard) pool.push('dark'); G.twist = pool[Math.floor(Math.random() * pool.length)]; } if (G.force) G.twist = G.force;
    G.timed = !(first && n <= 2); { const b = G.bad = bad.length; G.dwell = n <= 3 ? .07 : n <= 8 ? .16 : n <= 14 ? .2 : .25;   // 時限照自己最近修歌的手速給，越後面越緊；越後面也越要停得住，掃過去不算
      G.lim = clamp((1.5 + b * G.pace) * (n <= 4 ? 2.2 : n <= 7 ? 1.6 : n <= 12 ? 1.35 : n <= 18 ? 1.2 : 1.1), [0, 4, 6, 8][b], [0, 12, 20, 30][b]) * (G.twist ? 1.25 : 1) * (first && n <= 7 ? 1.2 : 1); } G.left = G.lim; G.run = false; G.again = 0; G.tol = n <= 3 ? 6 : n <= 8 ? 5 : n <= 14 ? 4 : n <= 22 ? 3.2 : 2.6;
    BK.turn = G.twist === 'rev'; BK.roll = Math.random() * BK_S; BK.dark = G.twist === 'dark'; G.ph = Math.random() * 6.28; G.t0 = now; G.ms = 0; G.st = 'fix'; G.near = 99999;
    for (const k of AXES) {
      const t = G.t[k] = G.base[k] = c['p' + k]; let to = t;
      if (bad.includes(k)) { const d = first && n === 1 ? 34 + Math.random() * 6 : 17 + Math.random() * 22; let s = (first && n === 1) || Math.random() < .5 ? 1 : -1; if (t + s * d < 1 || t + s * d > 99) s = -s; to = clamp(t + s * d, 1, 99); }
      G.auto[k] = { a: state.p[k], b: to, t0: now, ms: RM_FX ? 1 : 420 }; G.over[k] = to - t;
    }
    gErr(); gBoard(); gSound(); gKeys(); G.paused = document.activeElement === el.search; gKick();   // 正在打字：這台先停著，離開搜尋框再開始算時間
    if (!img && x.p) x.p.then(() => { if (!x.img) return; if (G.c === c && !G.img) { G.img = BK.img = x.img; if (G.st === 'won' || G.st === 'kept') gHiRes(); } const j = G.bag.findIndex(b => b.c === c && !b.img); if (j >= 0) { G.bag[j] = { ...G.bag[j], img: x.img }; gBagUI(); } });
    gSay(G.none ? '沒有符合的　先放別的' : n === 1 && gQuiet() ? TAP : first && n === 1 ? HOW : G.twist === 'drift' ? '這首會飄　邊轉邊追' : G.twist === 'rev' ? '這首倒著播' : G.twist === 'dark' ? '沒畫面　只能用聽的' : n === 1 ? HOW : ['', '只有一顆走音', '兩顆走音了', '三顆全走音'][bad.length]);
    AXES.filter(k => !bad.includes(k)).forEach((k, i) => gLater(260 + i * 130, () => { if (G.st === 'fix') gLock(k, true); }));
    gLater(900, () => { openGate(); G.next = G.next || gPrep(gKind(G.n + 1)); });
  }
  // 誤差：−1～+1，靠近時留一點（不會太早就聽起來是好的）；鎖住的是 0，被硬扳時照扳的量壞一點
  function gErr() { for (const k of AXES) { const d = G.lk[k] ? G.pl[k] : state.p[k] - G.t[k], a = Math.abs(d); G.es[k] = G.lk[k] ? clamp(d / 22, -1, 1) : a < .05 ? 0 : Math.sign(d) * Math.min(1, Math.pow(a / G_SPAN, .8)); } }
  // 水表：全站有幾張比這張更靠近你現在轉到的地方；三顆都對就歸零
  function gNear() { const p = state.p, t = G.t, r = (p.x - t.x) ** 2 + (p.y - t.y) ** 2 + (p.z - t.z) ** 2; if (r < .02) return 0; let n = 0; for (let i = 0; i < N; i++) { const c = CARDS[i]; if ((c.px - p.x) ** 2 + (c.py - p.y) ** 2 + (c.pz - p.z) ** 2 < r) n++; } return n; }

  // ── 輪子：拖（慢的時候細、快的時候粗，輪面貼著手指走）、放手會滑一段、經過正中會卡住 ──
  const gLive = () => G.st === 'fix' || G.st === 'won' || G.st === 'kept' || (G.st === 'lost' && G.tubes > 0);
  function gGrab(k, e) { gWake(); if (!gLive()) { G.pre = G.st === 'load' ? k : ''; return; } G.pre = ''; G.byKey = false; G.held[k] = true; G.mv[k] = 0; delete G.auto[k]; G.lastAx = k; if ((G.st === 'won' || G.st === 'lost') && performance.now() - G.wonAt < 420) { G.held[k] = false; return; } G.drag = G.drag || {}; G.drag[k] = { y: e.clientY, t: e.timeStamp, v: 0 };   // 速度一律用事件自己的時間算，畫面卡頓時也準
    if (G.st === 'fix' && !G.touched) { G.touched = true; G.ms = 0; } G.run = true; G.wigT = 0; }
  function gMove(k, e) {
    if (G.pre === k && G.st === 'fix') gGrab(k, e);   // 收訊時手指就先放上來了
    const d = G.drag?.[k]; if (!d || !G.held[k]) return; const now = e.timeStamp, dy = e.clientY - d.y, dt = Math.max(4, now - d.t); if (!dy) return; d.y = e.clientY; d.t = now;
    const sp = Math.abs(dy) / dt, dv = dy * (.16 + .12 * Math.min(1, sp / .9)); d.v = d.v * .6 + (dv / dt * 1000) * .4; const p0 = state.p[k]; gTurn(k, dv); if (!G.lk[k] && G.st === 'fix') WHEELS[k]?.spin(dy, state.p[k] - p0); WHEELS[k]?.sync();
  }
  function gRelease(k, e) { if (G.pre === k) G.pre = ''; if (e) { gWake(); }   // iPhone 要手指放開才算手勢，這裡再喚醒一次
    if (!G.held[k]) { if (e && playing !== G.c) { npBlocked = false; gSound(); } return; } G.held[k] = false; const d = G.drag?.[k], since = d && e ? e.timeStamp - d.t : 999;
    if (G.st !== 'fix') { const v = since < 70 && d.v * G.pl[k] > 0 ? Math.min(11, Math.abs(d.v) * .05) : 0; if (gGo(gAimed(k, v))) return; }
    if (!G.lk[k] && G.st === 'fix') { if (Math.abs(state.p[k] - G.t[k]) <= G.tol * 1.5) { gLock(k); return; } if (since < 70 && Math.abs(d.v) > 18) G.mv[k] = clamp(d.v, -170, 170); } if (npBlocked || (playing !== G.c && unlocked)) { npBlocked = false; gSound(); } }
  function gNudge(k, dv) { gWake(); if (!gLive()) return; if (G.st === 'fix' && !G.touched) G.touched = true; G.run = true; G.lastAx = k; delete G.auto[k]; G.nudge = performance.now(); G.byKey = true; const p0 = state.p[k]; gTurn(k, dv); if (!G.lk[k] && G.st === 'fix') WHEELS[k]?.spin(dv * 5, state.p[k] - p0); WHEELS[k]?.sync(); if (playing !== G.c) gSound(); gKick(); }
  // 滾輪、觸控板：照實際捲動量算；卡住或開獎以後，同一撥剩下的慣性不算（不然會把剛轉對的又扯鬆、或自己跳下一首）
  function gWheel(k, e) {
    if (!e.deltaY) return; const now = performance.now(), gap = now - (G.whAt || 0); G.whAt = now; if (G.st === 'open' || (G.st === 'won' && now - G.wonAt < 1000)) G.whMute = true; else if (gap > 260) G.whMute = false;
    if (!G.whMute) gNudge(k, -clamp((e.deltaMode ? e.deltaY * 30 : e.deltaY) * .03, -2.4, 2.4));
  }
  function gTurn(k, dv) {
    lastTurn = performance.now(); G.lastAx = k;
    if (G.st !== 'fix') { G.pl[k] = clamp(G.pl[k] + dv, -24, 24); gTick(k, G.pl[k]); gAim(k); return; }
    if (G.lk[k]) {   // 鎖住的：像橡皮筋，硬扳過頭才脫開
      const soft = G.first && G.n <= 2, m = soft ? G_BREAK - .5 : 24; G.pl[k] = clamp(G.pl[k] + dv * .4, -m, m); gTick(k, G.pl[k]);
      if (soft && Math.abs(G.pl[k]) > 4 && performance.now() - G.hintAt > 1400) gSay('這顆沒壞　轉別顆');   // 第一次玩的頭兩首：轉錯顆不會弄壞，只提醒
      if (Math.abs(G.pl[k]) > G_BREAK) { G.lk[k] = 0; state.p[k] = clamp(G.t[k] + G.pl[k], 0, 100); G.pl[k] = 0; G.dw[k] = -.25; SND.free(); vibe(20); reelFree(k); gSay('鬆掉了　再轉回來'); }
      return;
    }
    const d0 = state.p[k] - G.t[k]; state.p[k] = clamp(state.p[k] + dv, 0, 100); const d1 = state.p[k] - G.t[k]; gTick(k, state.p[k]);
    if (G.first && G.n <= 3) { G.astray = Math.max(0, (G.astray || 0) + Math.abs(d1) - Math.abs(d0)); if (G.astray > 9 && performance.now() - G.hintAt > 700) { G.astray = 0; gHint(k); } }   // 第一次玩：越轉越遠，當場說往哪轉
    if (d0 * d1 < 0 && Math.abs(dv) > .9 && performance.now() - (G.passAt || 0) > 160) { G.passAt = performance.now(); SND.pass(); vibe(8); const l = REELS[k]?.led; if (l) { l.classList.add('on'); setTimeout(() => { if (!G.lk[k]) l.classList.remove('on'); }, 120); } G.pass = (G.pass || 0) + 1; }   // 衝過頭：燈閃一下、嗶一聲
    scheduleUpdate();
  }
  // ── 甩輪子找下一台：修好以後，輪子從煞車變成方向盤 ──
  // 扳過第一段（喀一聲）放手＝往那個方向找一張近的；扳到底（再喀一聲）＝直奔那一頭最極端的，也比較容易撞到大牌；沒扳到就放手＝彈回來。快甩一下也算
  const PULL = [7, 16];
  function gAimed(k, boost) { const v = Math.abs(G.pl[k]) + (boost || 0), n = v >= PULL[1] ? 2 : v >= PULL[0] ? 1 : 0, dir = G.pl[k] < 0 ? -1 : 1; return n ? { k, dir, far: n === 2, key: k + dir * n, end: dir < 0 ? AX_LO[k] : AX_HI[k], c: G.c } : null; }
  function gAimPrep(a) { return G.aims[a.key] || (G.aims[a.key] = gPrep(gKind(G.n + 1, a.far), a)); }
  function gAim(k) {
    const a = gAimed(k), was = G.aim; if (a?.key === was?.key || (!a && was?.k !== k)) return; G.aim = a;
    if (a) { SND.clunk(a.far); vibe(a.far ? [12, 30, 18] : 14); gSay(a.far ? `放手　${a.end}到底！` : `放手　找更${a.end}的`); gAimPrep(a); } else gSay(gIdle());
  }
  function gGo(a) { if (!a || !G.c) return false; a.p = gAimPrep(a); a.p.then(gWarm); gNext(a); return true; }
  // 光波：從一顆星掃出去；有方向的只掃那一邊
  function gPing(c, s, hex) {
    const u = pmat?.uniforms; if (!u?.uOrg) return; const o = S3(c); u.uOrg.value.set(...o); u.uWC.value.set(hex || (s ? { x: '#ffb54d', y: '#9be08a', z: '#ff7a7a' }[s.k] : '#e9e2c8')); u.uDir.value.set(0, 0, 0);
    if (s) { const g = v => toG(s.k, s.k === 'x' ? 3 + v : v); u.uDir.value.setComponent(AXES.indexOf(s.k), Math.sign(g(1) - g(-1)) * s.dir); } G.wave = performance.now();
  }
  // 齒：每 2 格一聲，越靠近越亮越高
  function gTick(k, v) { const q = Math.floor(v / 2); if (q === G.tickPos[k]) return; G.tickPos[k] = q; const now = performance.now(); if (now - G.tickAt < 28) return; G.tickAt = now; SND.tick(k, G.lk[k] ? 0 : Math.max(0, 1 - Math.abs(state.p[k] - G.t[k]) / 22)); }
  function gLock(k, free) {
    if (G.lk[k] || G.st !== 'fix') return; const now = performance.now(); G.lk[k] = 1; G.pl[k] = 0; G.mv[k] = 0; G.auto[k] = { a: state.p[k], b: G.t[k], t0: now, ms: 90 }; if (!free) G.whMute = true; const n = lockedN();
    SND.lock(n); vibe(n === 3 ? [18, 40, 26] : 14); reelStop(k, reelText(k, G.c), n === 3 ? 7 : 4); BK.kick = now;
    if (k === 'x' && REELS.y?.mode === 'spin') reelFill(REELS.y, G.c.card.genres?.[0]);   // 曲風停了，子類別那條就只剩這個曲風的
    if (n === 3) { gWin(); return; }
    if (k === 'z' && G.c.card.tier) { gSay(`${TIER_ZH[G.c.card.tier]}！　別放走它`); SND.pass(); } else if (!free) gSay(n === 2 ? '再一顆' : '對了　還有兩顆');
  }

  // 輪子旁的燈：修好的亮著，沒修好的熄；還沒人碰時壞的那顆一明一滅
  const LAMP = {}, ENDS = {};
  function gLamps(now) { for (const k of AXES) { const n = LAMP[k]; if (!n) continue; const on = G.st === 'load' ? RM_FX ? false : Math.floor(now / 90 + AXES.indexOf(k)) % 3 === 0 : G.aim?.k === k ? Math.floor(now / (G.aim.far ? 60 : 130)) % 2 === 0 : G.st === 'lost' || G.st === 'save' || G.st === 'sum' ? false : G.st !== 'fix' || !!G.lk[k] || (!G.touched && Math.floor(now / 420) % 2 === 0); if (n._on !== on) { n._on = on; n.classList.toggle('on', on); } const e = ENDS[k], w = G.aim?.k === k ? `abs tune-end ${G.aim.dir > 0 ? 'hi' : 'lo'}${G.aim.far ? ' far' : ''}` : 'abs tune-end'; if (e && e.className !== w) e.className = w; } }

  // ── 開獎 ──
  function gReveal(gap, then, hush) {   // 先靜 gap 毫秒，再一次全開；大牌＝整台機器連燈都熄掉
    G.st = 'open'; G.whMute = true; gKeys(); el.app.classList.toggle('hush', !!hush); rigDrop(gap); for (const k of AXES) { G.es[k] = 0; G.pl[k] = 0; G.mv[k] = 0; G.held[k] = false; } gBar();
    gLater(gap, () => { G.st = 'won'; G.wonAt = performance.now(); G.aims = {}; G.aim = null; el.app.classList.remove('hush'); BK.turn = BK.dark = false; then(); gText(true); gKeys(); gKick(); if (playing !== G.c) gSound(); });
  }
  function gShow(c) {
    const now = performance.now(); BK.pop = now; gTint(gColor(c)); gStar(c, true); gPing(c, null, gColor(c)); previewCard = c; pinned = c; scheduleUpdate(); holoQ('.tune-holo-hd .c em').textContent = c.card.tier ? TIER_ZH[c.card.tier] : NAMES[c.cell] || '';
    odoSet(+c.card.year || 0); gLater(POP_MS * 6 + 30, () => { BK.pop = 0; gHiRes(); });
  }
  function gWin() {
    const c = G.c, big = !!c.card.tier; G.sec = G.ms / 1000; const quick = G.timed && G.sec > 0 && G.sec < G.lim * .45; if (G.sec > 0) { G.pace = G.pace * .65 + .35 * clamp(G.sec / Math.max(1, G.bad), .8, 6); LS.set('Pace', +G.pace.toFixed(2)); }
    gReveal(RM_FX ? 90 : big ? 820 : 380, () => {
      G.fixed++; if (G.first && G.fixed === 2) LS.set('Runs', LS.get('Runs', 0) + 1); G.hot = quick ? G.hot + 1 : 0; G.fast = G.sec && (!G.fast || G.sec < G.fast) ? G.sec : G.fast; if (G.hot >= 3 && !G.lucky) gHot(); G.log.push({ n: G.n, ok: 1, sec: G.sec, tier: c.card.tier || '' });
      SAVED.add(c.h); LS.set('Stars', [...SAVED].slice(-3000)); const more = big && G.tubes < TUBE_N; if (more) { G.tubes++; gBagUI(); } gShow(c); SND.win(big); vibe(big ? [30, 50, 30, 50, 80] : [30]); el.console.classList.toggle('jack', big);
      gSay(big ? `${TIER_ZH[c.card.tier]}！${more ? '　補回一支管' : ''}` : quick ? `修好了　只花 ${G.sec.toFixed(1)} 秒` : '修好了', gIdle, 1500); if (el.say) el.say.textContent = `修好了：${c.card.artist}《${c.card.album}》`;
    }, big);
  }
  // 修好之後機器問的那句：先教收，再教甩
  const gRisk = () => G.tubes === 1 && G.bag.length > 1, gFull = () => G.bag.length >= BAG_N, gIdle = () => G.lucky ? '手感正熱　骰子會出頂點' : gRisk() ? '剩一支管　收工還是賭' : G.st === 'kept' ? gFull() ? '五張到手　收工或再換' : '撥輪子　選個方向' : G.n <= 2 || !G.bag.length ? '黑膠＝收　撥輪＝下一首' : '收下？　還是撥輪再找';
  function gBlind() { const c = G.c; for (const [i, k] of AXES.entries()) if (!G.lk[k]) { G.lk[k] = 1; G.auto[k] = { a: state.p[k], b: G.t[k], t0: performance.now(), ms: 220 }; reelStop(k, reelText(k, c), 3 + i * 2); }
    G.blind = true; G.hot = 0; SND.lock(2); gSay('盲收　是誰？'); gReveal(RM_FX ? 90 : 420, () => { gShow(c); SND.win(!!c.card.tier); vibe(24); G.log.push({ n: G.n, ok: 2 }); G.due = true; gLater(RM_FX ? 60 : 700, gDue); }); }
  function gDue() { if (!G.due) return; G.due = false; if (G.st === 'won') gPut(G.bag.length); }
  // 揭曉後馬上就走（骰子、撥輪、收工）：一樣要收到
  function gDueNow() { if (!G.due) return; G.due = false; if (G.bag.length < BAG_N && !G.bag.some(b => b.c === G.c)) G.bag.push({ c: G.c, img: G.img, blind: true }); }
  function gLost(skip) {
    const c = G.c; G.st = 'lost'; G.hot = 0; if (!skip) G.pace = Math.min(6, G.pace * 1.15); G.tubes = Math.max(0, G.tubes - 1); G.log.push({ n: G.n, ok: 0 }); for (const k of AXES) { G.held[k] = false; G.mv[k] = 0; const r = REELS[k]; if (r && r.mode === 'spin') r.mode = 'fade'; }
    rigDie(.85, .12, () => { if (playing === c) gHush(); }); SND.lost(); vibe([60, 40, 120]);
    el.holo.classList.add('gone'); gText(true); gBar(); odoSet(0); gLater(260, () => { SND.tube(); gBagUI(true); gHiRes(); }); gKeys();
    const why = skip ? '放走了' : '溜走了'; G.wonAt = performance.now(); G.aims = {}; G.aim = null; gSay(G.tubes ? `${why}　剩 ${G.tubes} 支管` : `${why}　管子燒光了`);
    if (!G.tubes) gLater(2300, () => { if (state.visible) (G.bag.length > 1 ? gSave : gSum)(); }); else if (gRisk()) gLater(1700, () => gSay(gIdle())); else if (!G.touched && !skip) gSay('還在？　按骰子繼續'); else { const go = () => { if (!state.visible) return; if (G.held.x || G.held.y || G.held.z) gLater(300, go); else gNext(); }; gLater(2600, go); }   // 手指還扳著輪子選方向就等他放手
  }

  // ── 收、放、換 ──
  function gKeep() {
    if (G.st === 'fix') { if (performance.now() - G.t0 > 500) { if (gFull()) { SND.no(); gSay('袋子滿了　先修好它'); } else gBlind(); } return; }
    if (G.st === 'load') { gBack(); return; }
    if (G.st === 'kept' && performance.now() - (G.keptAt || 0) < 600) return;   // 連點兩下：第二下不算，不然剛收下就跳進專輯頁
    if (G.st === 'kept' || G.st === 'sum') { if (G.c) gPage(G.c); return; }
    if (G.st !== 'won') return;
    if (G.due) { gDue(); return; }
    if (G.swap) { G.swap = false; gBagUI(); gKeys(); gSay(gIdle()); return; }
    if (gFull()) { G.swap = true; gBagUI(); gKeys(); SND.no(); gSay('袋子滿了　點一格換掉'); return; }
    gPut(G.bag.length);
  }
  // 下一台還在收訊時按黑膠鍵：把剛剛放掉的那張撿回來
  function gBack() { const it = G.prev; if (!it || G.bag.length >= BAG_N) return; G.prev = null; G.bag.push(it); gBagUI(); gKeys(); gLine(); SND.keep(); const s = el.bag.querySelectorAll('.tune-bagc')[G.bag.length - 1]; s?.classList.add('in'); setTimeout(() => s?.classList.remove('in'), 400); gSay('收回來了'); }
  function gPut(i) {
    if (G.bag.some(b => b.c === G.c)) { G.st = 'kept'; G.swap = false; gBagUI(); gKeys(); SND.no(); gSay('袋子裡已經有這張', gIdle, 1700); return; } const c = G.c, old = G.bag[i], it = { c, img: G.img, blind: G.blind }; G.st = 'kept'; G.swap = false; G.bag[i] = it; G.undo = old ? { i, old, at: performance.now() } : null; gBagUI(); gKeys(); gLine(); SND.keep(); G.keptAt = performance.now();
    const slot = el.bag.querySelectorAll('.tune-bagc')[i], img = slot?.querySelector('img,canvas'), a = holoQ('.tune-holo-cv').getBoundingClientRect(), b = slot?.getBoundingClientRect();
    if (img && b && a.width > 4 && !RM_FX) { const f = img.cloneNode(); if (f.tagName === 'CANVAS') f.getContext('2d').drawImage(img, 0, 0); f.className = 'tune-fly'; f.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`; el.app.appendChild(f); img.style.visibility = 'hidden';
      f.getBoundingClientRect(); f.style.transform = `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width})`; const end = () => { f.remove(); img.style.visibility = ''; slot.classList.add('in'); setTimeout(() => slot.classList.remove('in'), 240); }; setTimeout(end, 440); }
    const left = BAG_N - G.bag.length; gSay(old ? '換掉了　再點一下換回' : left ? `收下了　還有 ${left} 格` : '五張到手　收工或再換', gIdle(), old ? 3800 : 1700);
  }
  // 要按兩次的：四秒內沒按第二下，字就換回原本那句（字還在，第二下就一定有效）
  const AGAIN = 4000;
  function gAgain(t) { const was = G.msg.startsWith('再按一次') ? G.wasMsg : G.msg; G.wasMsg = was; gSay(t, () => ['won', 'kept'].includes(G.st) ? gIdle() : was, AGAIN); }
  function gDice() {
    const now = performance.now();
    if (G.st === 'sum') { sfxClick(); gStart(); return; }
    if (G.st === 'fix') { if (now - G.t0 < 900) return; if (!G.timed) { sfxClick(); gNext(); return; } if (now - G.skipAt < AGAIN) { gLost(true); return; } G.skipAt = now; SND.no(); gAgain('再按一次　燒一支管跳過'); return; }
    if (G.st === 'lost') { if (G.tubes) gNext(); return; }
    if (G.st === 'won' || G.st === 'kept') { sfxClick(); gNext(); }
  }
  // 收工鍵：按兩下
  function gStop() { const now = performance.now(); if (G.st === 'sum') { gShare(); return; } if (['open', 'save'].includes(G.st) || (G.st === 'lost' && !G.tubes)) return; if (now - G.stopAt < AGAIN) { G.stopAt = 0; gSum(); return; } G.stopAt = now; sfxClick(); gAgain(G.bag.length ? `再按一次　帶走 ${G.bag.length} 張` : '再按一次　收工'); }
  function gPage(c) { if (G.st === 'open') return; G.paused = G.away = true; G.view = c; if (G.st === 'load') { ++G.tok; G.n--; G.st = 'idle'; } else if (G.st === 'lost') ++G.tok;   // 收訊中、剛溜走就去看別張：先停在這裡，回來再往下走
    if (playing && playing !== c) stopPreview(); for (const k of AXES) { G.held[k] = false; if (G.st !== 'fix') G.pl[k] = G.es[k] = 0; } G.aim = null; rigSet(false, xyz(0));   // 扳著輪子就點進專輯頁：歌要先還原
    const keep = previewCard; previewCard = c; emit(c); if (c !== G.c) previewCard = keep; }

  // ── 斷電：三支管都燒了，袋子裡的一張一張掉，只來得及救一張。點哪張救哪張；不點就留最後那張 ──
  function gSave() {
    ++G.tok; stopPreview(); rigWake(); rigSet(false, xyz(0)); G.st = 'save'; G.saved = false; G.paused = false; const B = G.bag, alive = B.map((_, i) => i); G.alive = alive; hideHolo(); gBagUI(); gKeys(); gKick(); SND.lost(); gSay('斷電！　點一張救回來');
    gLater(300, () => { gTint(TINT_OFF); gMosaic(B, () => false); for (const s of ['.tune-holo-t b', '.tune-holo-t span', '.tune-holo-ft .xyz', '.tune-holo-hd .np']) holoQ(s).textContent = ''; holoQ('.tune-holo-hd .c em').textContent = '只救得了一張'; holoOn(); el.holo.classList.add('fall'); });
    const drop = () => { if (alive.length <= 1) { gRescue(alive[0]); return; } const i = alive.splice(Math.floor(Math.random() * alive.length), 1)[0]; G.fell = { i, at: performance.now() }; holoQ(`[data-b="${i}"]`)?.classList.add('d'); SND.drop(); vibe(18); gLater(780, drop); };
    gLater(1900, drop);
  }
  function gRescue(i) {   // 才剛開始掉就點到的，也算救到
    if (G.st !== 'save' || G.saved || !(G.alive.includes(i) || (G.fell?.i === i && performance.now() - G.fell.at < 280))) return; G.saved = true; ++G.tok; const it = G.bag[i]; G.alive = [i]; el.holo.querySelectorAll('.tune-mos [data-b]').forEach((n, j) => { n.classList.toggle('d', j !== i); n.classList.toggle('on', j === i); });
    G.gone = G.bag.filter((_, j) => j !== i); G.bag = [it]; SND.keep(); vibe([16, 40, 30]); gSay('救到了'); gLine(); gLater(900, gSum);
  }

  // ── 收工：袋子裡的五張拼成一張，第一張最大；點一格就播那張，黑膠鍵看專輯 ──
  function gSum() {
    ++G.tok; gDueNow(); gHush(); rigWake(); rigSet(false, xyz(0)); el.app.classList.remove('hush'); G.st = 'sum'; G.aim = null; G.prev = null; G.swap = false; G.auto = {}; for (const k of AXES) { G.es[k] = 0; G.pl[k] = 0; G.held[k] = false; const r = REELS[k]; if (r && r.mode === 'spin') r.mode = 'fade'; }
    const best = LS.get('Best', 0), lost = G.gone || []; G.sum = { best: Math.max(best, G.fixed), rec: G.fixed > best && G.fixed > 0, list: [...G.bag, ...lost], keep: G.bag.length, n: G.fixed }; G.gone = null; G.loop = 0; LS.set('Best', G.sum.best); if (G.bag.length) LS.set('Bag', G.bag.map(b => b.c.h)); if (G.bag.length > 1) { SETS.push(G.bag.map(b => b.c.h)); SETS.splice(0, SETS.length - 12); LS.set('Sets', SETS); } LS.set('Runs', LS.get('Runs', 0) + 1); G.sel = 0;
    hideHolo(); el.holo.classList.remove('fall'); gBagUI(); gKeys(); if (el.hint) el.hint.textContent = modeHint(); odoSet(G.fixed); SND.win(G.sum.rec); gSay(lost.length ? `救回一張　修好 ${G.fixed} 首` : G.bag.length ? `全帶走　修好 ${G.fixed} 首` : `修好 ${G.fixed} 首`, G.sum.rec ? '新高！　骰子＝再來一輪' : `最高 ${G.sum.best} 首　骰子＝再來`, 2600); gLater(380, () => { gSumBoard(); gSelect(0); }); if (G.sum.list.length) { const S = G.sum; gLater(900, () => gArt(S).then(f => { S.file = f || null; }, () => { S.file = null; })); }
  }
  function gSumBoard() {
    const B = G.sum.list; if (!B.length) { unlight(); return; }
    G.c = B[Math.min(G.sel, B.length - 1)].c; gTint(gColor(G.c)); gStar(G.c, true); gMosaic(B, i => i >= G.sum.keep); holoQ('.tune-holo-hd .np').textContent = G.fast ? `最快 ${G.fast.toFixed(1)} 秒` : ''; holoOn();
  }
  function gMosaic(B, dead) {
    el.holo.classList.remove('on', 'lift', 'egg', 'closing', 'gone'); el.holo.classList.add('sum'); clearTimeout(holoT); seedFx(); holoCard = B[0].c;
    const g = document.createElement('div'); g.className = 'tune-mos'; g.innerHTML = B.map((b, i) => `<i data-b="${i}"${dead(i) ? ' class="d"' : ''}></i>`).join('') + '<i class="x"></i>'.repeat(Math.max(0, BAG_N - B.length)) + `<i class="s"><b>${G.fixed}</b>首</i>`;
    B.forEach((b, i) => { g.children[i].appendChild(gThumb(b)); }); holoQ('.tune-holo-cv').replaceChildren(g);
  }
  // ── 分享：收工的拼貼印成一張直式圖（1080×1350）。收工當下就先印好，按「分享」時才來得及在手勢裡叫出系統的分享選單 ──
  async function gArt(S) {
    const W = 1080, H = 1350, u = 5, X = 60, Y = 170, C = 320, cv = document.createElement('canvas'), g = cv.getContext('2d'), L = S.list; cv.width = W; cv.height = H; g.textBaseline = 'top';
    const pix = global.getComputedStyle(el.app).getPropertyValue('--pix'), names = L.map(b => [b.c.card.artist, b.c.card.album]), day = new Date(), date = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(n => String(n).padStart(2, '0')).join('.');
    const put = (t, x, y, s, c, max) => { g.font = `${s}px ${pix}`; g.fillStyle = c; let o = t; if (max) while (o && g.measureText(o + (o === t ? '' : '…')).width > max) o = [...o].slice(0, -1).join(''); g.fillText(o === t ? t : o.trimEnd() + '…', x, y); return g.measureText(o).width; };
    try { await Promise.all([64, 32].map(s => document.fonts.load(`${s}px DotGothic16`, `修好首帶走救回張頻率光譜0123456789.${names.flat().join('')}`))); } catch (_) {}
    const pics = await Promise.all(L.map(b => b.img ? within(new Promise(r => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => r(im); im.onerror = () => r(null); im.src = b.img.src; }), 6000) : null));
    g.fillStyle = '#0b0c0d'; g.fillRect(0, 0, W, H); for (let i = 0; i < 420; i++) { g.globalAlpha = .1 + Math.random() * .4; g.fillStyle = CELL_COLOR[ORDER[i % 8]]; g.fillRect(Math.floor(Math.random() * W / u) * u, Math.floor(Math.random() * H / u) * u, u, u); } g.globalAlpha = 1;
    put(`修好 ${S.n} 首`, X, 62, 72, '#ffd34d'); for (const [t, y, c] of [['dipvinyl.tw', 60, '#e9e2c8'], [date, 104, '#8d9478']]) { g.font = `32px ${pix}`; g.fillStyle = c; g.fillText(t, W - X - g.measureText(t).width, y); }
    g.fillStyle = '#05060a'; g.fillRect(X - u, Y - u, C * 3 + u * 2, C * 3 + u * 2);
    g.imageSmoothingQuality = 'high';
    MOS.forEach(([cx, cy, n], i) => { const x = X + cx * C, y = Y + cy * C, w = C * n - (cx + n < 3 ? u : 0), h = C * n - (cy + n < 3 ? u : 0); g.fillStyle = '#14161a'; g.fillRect(x, y, w, h); const b = L[i]; if (!b) return; const im = pics[i] || bkStandIn(b.c), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, s = Math.min(iw, ih); g.imageSmoothingEnabled = !!pics[i]; if (i >= S.keep) g.globalAlpha = .26; g.drawImage(im, (iw - s) / 2, (ih - s) / 2, s, s, x, y, w, h); g.globalAlpha = 1; });
    g.fillStyle = '#14161a'; g.fillRect(X + C * 2, Y + C * 2, C, C); { const t = String(S.n); g.font = `160px ${pix}`; g.fillStyle = '#ffd34d'; g.fillText(t, X + C * 2.5 - g.measureText(t).width / 2, Y + C * 2 + 54); g.font = `48px ${pix}`; g.fillText('首', X + C * 2.5 - 24, Y + C * 2 + 222); }
    g.fillStyle = gColor(L[0].c); for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const bx = sx ? X + C * 3 + u * 4 : X - u * 5, by = sy ? Y + C * 3 + u * 4 : Y - u * 5; g.fillRect(sx ? bx - 60 + u : bx, by, 60, u); g.fillRect(bx, sy ? by - 60 + u : by, u, 60); }
    names.forEach(([a, t], i) => { const y = 1164 + i * 34, dim = i >= S.keep, w = put(a, X, y, 28, dim ? '#4a4e44' : '#8d9478', 400); put(t, X + w + 22, y, 28, dim ? '#5c6055' : '#e9e2c8', W - X * 2 - w - 22); });
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .9)); return blob && new File([blob], 'tune-fix.jpg', { type: 'image/jpeg' });
  }
  async function gShare() {
    const S = G.sum; if (!S?.list.length) return; sfxClick(); const f = S.file; if (f === undefined) { gSay('圖還在印　再按一次'); return; }
    const url = 'https://dipvinyl.tw/tune-lab/', text = `修好 ${S.n} 首\n${S.list.slice(0, S.keep).map(b => `${b.c.card.artist} — ${b.c.card.album}`).join('\n')}`, nav = global.navigator;
    try {
      if (f && nav.canShare?.({ files: [f] })) await nav.share({ files: [f], text, url }); else if (nav.share) await nav.share({ text, url });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(f || new Blob([text])); a.download = f ? 'tune-fix.jpg' : 'tune-fix.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); gSay('存成圖了'); }
    } catch (e) { if (e?.name !== 'AbortError') { try { await nav.clipboard.writeText(`${text}\n${url}`); gSay('清單複製好了'); } catch (_) { gSay('分享不了　請截圖'); } } }
  }
  const gThumb = b => { let im; if (b.img) { im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = b.img.src; } else im = bkStandIn(b.c); im.alt = ''; return im; };
  function gSelect(i) {
    const b = G.sum?.list[i]; if (!b) return; const same = G.sel === i && playing === b.c; G.sel = i; G.c = b.c; previewCard = b.c; pinned = b.c; if (same) { gPage(b.c); return; }
    gHush(); gTint(gColor(b.c)); gStar(b.c, true); holoCard = b.c; el.holo.querySelectorAll('.tune-mos i').forEach((n, j) => n.classList.toggle('on', j === i));
    holoQ('.tune-holo-t b').textContent = b.c.card.album; holoQ('.tune-holo-t span').textContent = b.c.card.artist; holoQ('.tune-holo-hd .c em').textContent = b.c.card.tier ? TIER_ZH[b.c.card.tier] : NAMES[b.c.cell] || ''; holoQ('.tune-holo-ft .xyz').textContent = AXES.map((a, j) => 'ETW'[j] + fmt(b.c[a])).join(' ');
    for (const k of AXES) { G.auto[k] = { a: state.p[k], b: b.c['p' + k], t0: performance.now(), ms: 500 }; reelStop(k, reelText(k, b.c), 8); } gKeys(); gKick(); gSound();
  }
  // 點板子（沒拖動）：修好了＝看專輯；結果頁＝點到哪格選哪格
  const MOS = [[0, 0, 2], [2, 0, 1], [2, 1, 1], [0, 2, 1], [1, 2, 1]];   // 拼貼每一格的位置與大小（3×3）
  function gTapBoard(e) {
    if (G.st === 'sum' || G.st === 'save') { const r = holoQ('.tune-mos')?.getBoundingClientRect(); if (!r) return; const x = (e.clientX - r.left) / r.width * 3, y = (e.clientY - r.top) / r.height * 3, i = MOS.findIndex(([a, b, n]) => x >= a && x < a + n && y >= b && y < b + n); if (i >= 0) (G.st === 'sum' ? gSelect : gRescue)(i); return; }   // 用格子算，不看正在往下掉的圖
    if ((G.st === 'won' || G.st === 'kept') && G.c) gPage(G.c);
  }

  // ── 右邊那一欄：三支真空管＋五格袋子 ──
  const TUBE = on => `<svg viewBox="0 0 7 11" shape-rendering="crispEdges" class="${on ? 'on' : 'off'}"><path class="g" d="M2 0h3v1H2zM1 1h1v1H1zM5 1h1v1H5zM0 2h1v1H0zM6 2h1v1H6zM0 3h1v1H0zM6 3h1v1H6zM0 4h1v1H0zM6 4h1v1H6zM0 5h1v1H0zM6 5h1v1H6zM0 6h1v1H0zM6 6h1v1H6zM1 7h5v1H1z"/><path class="f" d="M3 2h1v1H3zM2 3h1v1H2zM4 3h1v1H4zM2 4h1v1H2zM4 4h1v1H4zM2 5h1v1H2zM4 5h1v1H4zM3 6h1v1H3z"/><path class="p" d="M3 3h1v1H3zM3 4h1v1H3zM3 5h1v1H3z"/><path class="b" d="M1 8h5v1H1zM1 9h5v1H1z"/><path class="s" d="M1 10h1v1H1zM3 10h1v1H3zM5 10h1v1H5z"/></svg>`;
  function gBagUI(burn) {
    const b = el.bag; if (!b) return; b.querySelector('.tune-tubes').innerHTML = Array.from({ length: TUBE_N }, (_, i) => TUBE(i < G.tubes)).join(''); if (burn) b.querySelectorAll('.tune-tubes svg')[G.tubes]?.classList.add('pop');
    b.classList.toggle('hide', G.st === 'sum' || G.st === 'save'); b.querySelectorAll('.tune-bagc').forEach((n, i) => { const it = G.bag[i] || (G.old?.[i]?.img ? G.old[i] : undefined); n.classList.toggle('old', !!it?.old); if (n._it !== it) { n._it = it; n.replaceChildren(...(it ? [gThumb(it)] : [])); } n.classList.toggle('cue', G.swap); n.disabled = !it; n.setAttribute('aria-label', it ? `${it.old ? '上次帶走的，' : ''}袋子第 ${i + 1} 格：${it.c.card.artist}《${it.c.card.album}》` : `袋子第 ${i + 1} 格：空的`); });
  }
  function gBagTap(i) {
    if (G.swap && G.st === 'won') { gPut(i); return; }
    const u = G.undo, dt = u ? performance.now() - u.at : 0; if (u && u.i === i && G.st === 'kept' && dt < AGAIN) { if (dt < 450) return; G.undo = null; G.bag[i] = u.old; G.st = 'won'; G.swap = true; gBagUI(); gKeys(); gLine(); SND.no(); gSay('袋子滿了　點一格換掉'); return; }   // 格子小，點錯可以換回來
    const it = G.bag[i] || (G.old?.[i]?.img ? G.old[i] : null); if (it) gPage(it.c); }
  // 收下的星連成一條線；收工帶走的那幾張，連線會一直淡淡留在天上（最近 12 次）
  let gLineObj = null, gSkyObj = null; const SETS = LS.get('Sets', []);
  function gSky() {
    if (!THREE_OK) return; const T3 = global.THREE, by = new Map(SETS.flat().map(h => [h, null])), v = []; if (gSkyObj) { scene.remove(gSkyObj); gSkyObj.geometry.dispose(); gSkyObj = null; } if (!by.size) return;
    for (const c of CARDS) if (by.has(c.h)) by.set(c.h, c);
    for (const s of SETS) { const a = s.map(h => by.get(h)).filter(Boolean); for (let i = 1; i < a.length; i++) v.push(new T3.Vector3(...S3(a[i - 1])), new T3.Vector3(...S3(a[i]))); }
    if (v.length) { gSkyObj = new T3.LineSegments(new T3.BufferGeometry().setFromPoints(v), new T3.LineBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: .2, depthWrite: false })); scene.add(gSkyObj); }
  }
  function gLine() { if (!THREE_OK) return; const T3 = global.THREE; if (gLineObj) { scene.remove(gLineObj); gLineObj.geometry.dispose(); gLineObj = null; } if (G.bag.length < 2) return; gLineObj = new T3.Line(new T3.BufferGeometry().setFromPoints(G.bag.map(b => new T3.Vector3(...S3(b.c)))), new T3.LineBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: .7 })); scene.add(gLineObj); }
  function gKeys() {
    const s = G.st, d = el.draw, r = el.rand; d.disabled = (s === 'load' && !(G.prev && G.bag.length < BAG_N)) || s === 'open' || s === 'lost' || s === 'save' || (s === 'sum' && !G.sum.list.length); r.disabled = s === 'load' || s === 'open' || s === 'save' || (s === 'lost' && !G.tubes); el.all.classList.toggle('cue', (gRisk() && ['won', 'kept', 'lost', 'load'].includes(s)) || (s === 'kept' && gFull())); el.all.classList.toggle('on', s !== 'save' && (s === 'sum' ? G.sum.list : G.bag).length > 0);
    d.classList.toggle('cue', (s === 'won' && !G.swap) || (s === 'load' && !!G.prev && !gFull())); r.classList.toggle('cue', s === 'kept' || s === 'lost' || s === 'sum');
    const al = s === 'sum' && G.sum.list.length ? '分享<small>SHARE</small>' : '收工<small>STOP</small>'; if (el.all._al !== al) { el.all._al = al; el.all.innerHTML = al; }
    const dl = s === 'fix' ? '盲收：還沒修好就先收下' : s === 'won' ? '收進袋子' : s === 'load' ? '把剛剛那張收回來' : '看這張專輯', rl = s === 'fix' ? '跳過這首' : s === 'sum' ? '再來一輪' : '下一首'; d.title = dl; d.setAttribute('aria-label', dl); r.title = rl; r.setAttribute('aria-label', rl); if (s !== 'won') el.console.classList.remove('jack');
  }

  // ── 每一格 ──
  function gKick() { if (!G.raf && G.on && state.visible && !G.paused) { G.last = 0; G.raf = requestAnimationFrame(gLoop); } }
  function gLoop(now) {
    G.raf = 0; if (!G.on || !state.visible || G.paused) return; const dt = Math.min(.05, (now - (G.last || now)) / 1000); G.last = now; let turned = false;
    reelsStep(dt, now); gLamps(now);
    if (G.st === 'load' && !RM_FX) for (const k of AXES) { state.spin[k] += (G.steer ? (k === G.steer.k ? G.steer.dir * 1500 : 90) : (k === 'y' ? -900 : 900)) * dt; WHEELS[k]?.draw(); }
    for (const k in G.auto) { const a = G.auto[k], u = Math.min(1, (now - a.t0) / a.ms), e = 1 - Math.pow(1 - u, 3), v = a.a + (a.b - a.a) * e; state.p[k] = v; if (a.ms > 200) state.spin[k] += (a.b - a.a > 0 ? 1 : -1) * (1 - u) * 30; WHEELS[k]?.sync(); turned = true; if (u >= 1) delete G.auto[k]; }
    if (G.st === 'fix') turned = gStep(dt, now) || turned; else if (G.st === 'won' || G.st === 'kept' || G.st === 'lost') turned = gToy(dt, now) || turned;
    if (turned) scheduleUpdate();
    if (!G.paused && BK.img && holoCard && G.st !== 'sum' && G.st !== 'save' && G.st !== 'lost') { const busy = turned || BK.pop || G.held.x || G.held.y || G.held.z || G.st === 'open'; if (now - G.bkAt > (busy ? 30 : 75)) { const t = Math.min(.1, (now - G.bkAt) / 1000); G.bkAt = now; bkPaint(now, t, G.es); } }
    if (G.st === 'fix' && now - G.txtAt > 110) { G.txtAt = now; gText(); }
    if (G.wave) { const u = (now - G.wave) / 950; if (pmat?.uniforms.uWave) pmat.uniforms.uWave.value = u >= 1 || RM_FX ? -1 : u * 2.6; if (u >= 1) G.wave = 0; }
    G.raf = requestAnimationFrame(gLoop);
  }
  function gStep(dt, now) {
    let turned = false; const idle = !G.touched && !G.held.x && !G.held.y && !G.held.z;
    for (const k of AXES) {
      if (G.twist === 'drift') { const b = G.t[k]; G.t[k] = clamp(G.base[k] + 10 * Math.sin(now / 1500 + G.ph + (k === 'y' ? 2 : k === 'z' ? 4 : 0)), 0, 100); if (G.lk[k] && !G.auto[k]) { state.p[k] += G.t[k] - b; WHEELS[k]?.sync(); turned = true; } }
      if (G.auto[k]) continue;
      if (G.lk[k]) { if (!G.held[k] && G.pl[k] && now - (G.nudge || 0) > 160) { G.pl[k] *= Math.exp(-dt * 16); if (Math.abs(G.pl[k]) < .05) G.pl[k] = 0; } if (G.pl[k]) { turned = true; WHEELS[k]?.sync(); } continue; }
      if (!G.held[k] && G.mv[k]) { const dv = G.mv[k] * dt; G.mv[k] *= Math.exp(-dt * 5.5); if (Math.abs(G.mv[k]) < 5) G.mv[k] = 0; const p0 = state.p[k]; gTurn(k, dv); WHEELS[k]?.spin(dv * 5, state.p[k] - p0); WHEELS[k]?.sync(); turned = true; }   // 放手後滑一段
      const d = Math.abs(state.p[k] - G.t[k]); if (d <= G.tol && !idle) { G.dw[k] += dt; if (G.dw[k] >= G.dwell && Math.abs(G.mv[k]) < 60) { gLock(k); turned = true; if (G.st !== 'fix') return true; } } else if (G.dw[k] > 0 || d > G.tol) G.dw[k] = Math.min(0, G.dw[k] + dt);
    }
    // 還沒人碰：壞掉的那顆自己往對的那邊拉一段、又滑回去，封面跟著快要好、又壞掉（不用讀說明就看得出來要轉它）
    if (idle && now - G.t0 > 1400) { const k = AXES.find(a => !G.lk[a]), c = (now - G.t0 - 1400) % 2700; if (k && c < 900) { const v = -Math.sign(G.over[k]) * Math.min(13, Math.abs(G.over[k]) * .7) * Math.sin(c / 900 * Math.PI); state.p[k] = clamp(G.t[k] + G.over[k] + v, 0, 100); WHEELS[k]?.sync(); turned = true; } }
    if (G.touched) G.ms += dt * 1000;
    if (G.timed && (G.run || audibleCard === G.c || now - G.t0 > (playing === G.c ? 6000 : 2500))) {   // 聽得到了才開始倒數（或已經動手轉了）；網路慢，最多等六秒
      const was = G.left; G.left -= dt; if (was > G.lim * .3 && G.left <= G.lim * .3) gSay(gFull() ? '快溜走了' : '快溜走了　黑膠先收下'); if (G.left <= 0) { gLost(); return true; }
    }
    gBar(); gErr();
    if (now - (G.rigAt || 0) > 36) { G.rigAt = now; if (RIG.wet) rigSet(true, G.es); }
    if (now - G.odoAt > 130) { G.odoAt = now; const n = gNear(); if (n !== G.near) { G.near = n; odoSet(n); } }
    if (G.touched && now - G.hintAt > 6500) { const k = !G.lk[G.lastAx] ? G.lastAx : AXES.find(a => !G.lk[a]); if (k) gHint(k); }
    return turned;
  }
  // 往哪轉：講手指的方向（字印在輪子上下兩頭，手指走的方向剛好相反）；用滾輪、方向鍵的講字
  function gHint(k) { const lo = state.p[k] < G.t[k]; gSay(`太${lo ? AX_LO[k] : AX_HI[k]}了　往${G.byKey ? (lo ? AX_HI[k] : AX_LO[k]) + '轉' : lo ? '下拉' : '上推'}`); }
  // 修好以後輪子變玩具：扳著歌就變形，放手彈回來
  function gToy(dt, now) {
    let any = false; for (const k of AXES) { if (!G.held[k] && G.pl[k] && now - (G.nudge || 0) > 420) { if (G.aim?.k === k && G.nudge) { G.nudge = 0; if (gGo(gAimed(k))) return true; } G.pl[k] *= Math.exp(-dt * 12); if (Math.abs(G.pl[k]) < .08) G.pl[k] = 0; if (G.aim?.k === k) gAim(k); } G.es[k] = clamp(G.pl[k] / 16, -1, 1); if (G.pl[k]) { any = true; WHEELS[k]?.sync(); } }
    if (any !== G.toy) { G.toy = any; if (G.img?.parentNode) G.img.style.visibility = any ? 'hidden' : ''; } if (G.st !== 'lost' && (any || RIG.wet)) rigSet(any && playing === G.c, G.es, .03); return any;
  }

  // ── 進出修歌模式（撥桿最上面那格）──
  function gEnter() {
    if (G.on) return; G.on = true; G.paused = G.away = false; G.last = 0; el.search.value = ''; sugg = []; renderSugg(false); el.app.classList.add('fix');   // 搜尋框要空著，機器才有地方講話
    clearTimeout(idleTimer); clearTimeout(radioT); cancelTravel(); clearQueue(); stopPreview(); hideHolo(); slotStop(); previewCard = null; pinned = null; unlight();
    if (G.st !== 'off') loadSubs(); el.plate.innerHTML = '收訊<small>/ SIGNAL</small>'; el.all._al = ''; el.lcd.classList.remove('zero'); el.lcd.setAttribute('aria-label', '離目標還有幾張'); el.all.setAttribute('aria-label', '收工，帶走袋子裡的'); if (G.st === 'off') gStart(); else if (G.dead) { G.dead = false; (G.bag.length > 1 && !G.saved ? gSave : gSum)(); } else gNext();
  }
  function gLeave() {
    if (!G.on) return; openGate(); const c = G.c, keep = (G.st === 'won' || G.st === 'kept' || G.st === 'sum') && c, live = keep && playing === c; ++G.tok; clearTimeout(G.sayT); G.on = false; cancelAnimationFrame(G.raf); G.raf = 0; G.wave = 0; if (pmat?.uniforms.uWave) pmat.uniforms.uWave.value = -1; G.dead = G.st === 'save' || (G.st === 'lost' && !G.tubes); if (G.st !== 'sum') G.st = 'idle'; else G.st = 'off'; G.swap = false; G.toy = false; if (G.next === undefined) G.next = null;
    rigWake(); rigSet(false, xyz(0)); if (!live) stopPreview(); hideHolo(); el.holo.classList.remove('gone', 'sum', 'fall'); reelsOff(); el.app.classList.remove('fix', 'hush'); el.console.classList.remove('jack'); el.draw.classList.remove('cue'); el.rand.classList.remove('cue');
    if (G.img) G.img.style.visibility = ''; el.search.placeholder = '藝人或專輯'; el.plate.innerHTML = '搜尋<small>/ SEARCH</small>'; el.all.innerHTML = '全部<small>RESET</small>'; el.all.setAttribute('aria-label', '篩選全部重設'); el.draw.title = '就這張'; el.draw.setAttribute('aria-label', '就這張'); el.rand.title = '隨機選一張（只抽符合篩選的卡）'; el.rand.setAttribute('aria-label', '隨機選一張'); el.lcd.setAttribute('aria-label', '符合張數');
    unlight(); previewCard = null; syncFilterUI(false); if (keep) { pinned = c; scan(c); if (live) { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (previewCard === c) { settleCover(c); showHolo(c); } }, 400); } } updateScene();
  }
  // 從專輯頁回來、或分頁切回來：接著剛才那台
  // 結果頁按過「同頻率再抽一張」：回來時接著那一張玩（正在播的是它，不重播）
  function gAdopt(c) {
    const now = performance.now(); Object.assign(G, { c, img: null, st: 'won', blind: false, sec: 0, wonAt: now, swap: false, aims: {}, aim: null, twist: '', again: 1 }); G.used.add(c.i); BK.turn = BK.dark = false; BK.pop = 0;
    for (const k of AXES) { G.t[k] = G.base[k] = c['p' + k]; G.lk[k] = 1; G.pl[k] = G.es[k] = 0; G.auto[k] = { a: state.p[k], b: G.t[k], t0: now, ms: 420 }; reelStop(k, reelText(k, c), 6); }
    gFetch(c).p.then(x => { if (G.c === c && x.img && !G.img) { G.img = BK.img = x.img; gHiRes(); } }); gSay(gIdle());
  }
  function gResume() {
    G.paused = G.away = false; G.view = null; G.last = 0; G.raf = 0; if ((G.st === 'won' || G.st === 'kept') && previewCard && previewCard !== G.c && liveFor(previewCard)) gAdopt(previewCard); if (G.st === 'load') { gKeys(); gBagUI(); gKick(); return; } if (!G.c || G.st === 'idle' || G.st === 'off') { if (G.st === 'off') gStart(); else gNext(); return; }
    const c = G.c, st = liveFor(c); previewCard = G.st === 'fix' || G.st === 'lost' ? null : c; if (st) { playing = c; watchPlayer(); if (st.status === 'playing') audibleCard = c; }
    if (G.st === 'sum') { gSumBoard(); const i = G.sel; el.holo.querySelectorAll('.tune-mos i').forEach((n, j) => n.classList.toggle('on', j === i)); const b = G.sum.list[i]; if (b) { holoQ('.tune-holo-t b').textContent = b.c.card.album; holoQ('.tune-holo-t span').textContent = b.c.card.artist; } }
    else if (G.st === 'save') { (G.saved ? gSum : gSave)(); return; }
    else { if (G.st === 'open') G.st = 'won'; gBoard(); if (G.st === 'fix') gSound(); if (G.st === 'lost') { if (G.tubes) gNext(); else (G.bag.length > 1 ? gSave : gSum)(); } }
    gDue(); gKeys(); gBagUI(); gKick();
  }
  function gPause() { G.paused = true; cancelAnimationFrame(G.raf); G.raf = 0; rigWake(); rigSet(false, xyz(0)); }
  // 搜尋框有焦點：先停一下（板子收起來、時間不走），失焦再接著玩
  function gFocus() { if (G.st === 'fix' || G.st === 'won' || G.st === 'kept' || G.st === 'sum') { G.paused = true; } el.search.placeholder = '藝人或專輯'; }
  function gBlur() { setTimeout(() => { if (G.on && document.activeElement !== el.search) el.search.value = ''; }, 900); el.search.placeholder = G.msg; if (G.away || !state.visible) return;   // 是從搜尋框直接點進專輯頁的：遊戲繼續停著
    G.paused = false; G.last = 0; if (!el.holo.classList.contains('on')) { if (G.st === 'sum') gSumBoard(); else if (G.st === 'save') { holoCard = G.bag[0].c; holoOn(); } else if (['fix', 'won', 'kept', 'lost'].includes(G.st)) gBoard(); } gKick(); }
  function gFilter() { const hot = G.lucky; G.next = null; G.lucky = false; if (['fix', 'won', 'kept'].includes(G.st)) { if (hot) gHot(); else G.next = gPrep(gKind(G.n + 1)); } if (!passN) mineFlash(modeHint()); }
  // ── 撥桿：上＝FIX 修歌、中＝SCAN 自己轉、下＝RADIO 電台。點上半往上一格、下半往下一格 ──
  const MODES = ['fix', 'scan', 'radio'], modeNow = () => G.on || G.boot ? 'fix' : state.radio ? 'radio' : 'scan';
  function gSetMode(m) {
    const was = modeNow(); if (m === was || !state.built) return; clearTimeout(radioT);
    if (m === 'fix') { state.radio = false; gEnter(); setModeUI(); return; }
    if (was === 'fix') gLeave(); state.radio = m === 'radio'; setModeUI(); if (state.radio) radioToggled();
  }
  function gLever(e) {
    const i = MODES.indexOf(modeNow()); let j; if (performance.now() - (G.levAt || 0) < 500) return;   // 剛剛是用撥的，後面跟著的那下點擊不算
    if (!e.detail || !e.clientY) j = (i + 1) % 3; else { const r = el.mode.getBoundingClientRect(), t = [el.swTop, el.swMid, el.swBot].findIndex(n => { const b = n.getBoundingClientRect(); return e.clientX >= b.left - 2 && e.clientY >= b.top - 6 && e.clientY <= b.bottom + 6; }); j = t >= 0 ? t : i !== 1 ? 1 : e.clientY < r.top + r.height / 2 ? 0 : 2; }
    sfxClick(); if (j !== i) gSetMode(MODES[j]);
  }
  function gLeverDrag(e) {   // 撥：往上撥一格、往下撥一格，撥長一點到底
    if (e.type === 'pointerdown') { G.lev = { id: e.pointerId, y: e.clientY, i: MODES.indexOf(modeNow()) }; try { el.mode.setPointerCapture(e.pointerId); } catch (_) {} return; }
    const L = G.lev; if (!L || L.id !== e.pointerId) return; G.lev = null; const dy = e.clientY - L.y; if (e.type !== 'pointerup' || Math.abs(dy) < 12) return;
    G.levAt = performance.now(); sfxClick(); gSetMode(MODES[clamp(L.i + Math.sign(dy) * (Math.abs(dy) > 44 ? 2 : 1), 0, 2)]);
  }

  // ── 進出 ──────────────────────────────────────────────────────────
  const modeHint = () => G.st === 'sum' && G.on ? '點封面聽那張　骰子＝再來一輪' : modeNow() === 'fix' && (passN || !N) ? 'FIX：轉輪子把歌修好' : passN === 0 && N ? (mineOn() && !filterActive() ? '唱片櫃裡還沒有星圖上的唱片：關掉唱片架鈕，挑一張收進唱片櫃' : '沒有符合的卡：換個篩選，或按「全部」')
    : state.radio ? (mineOn() ? '收藏電台：只播你唱片櫃裡的，試聽播完自動換下一張' : 'RADIO：試聽播完自動轉到下一張　轉輪隨時換台') : 'SCAN：轉輪連續掃過　拖曳旋轉　滾輪縮放';
  function setModeUI(animate) {
    const m = modeNow(), f = m === 'radio', pos = { fix: 'up', scan: 'mid', radio: 'down' }[m];
    el.ledTop.classList.toggle('on', m === 'fix'); el.ledBot.classList.toggle('on', f); el.swTop.classList.toggle('on', m === 'fix'); el.swMid.classList.toggle('on', m === 'scan'); el.swBot.classList.toggle('on', f);
    // 只看我的唱片櫃開著：RADIO 變「收藏電台」，撥桿下面的字換「收藏」（兩個全形字塞得進字框）
    el.swBot.textContent = mineOn() ? '收藏' : 'RADIO';
    el.mode.setAttribute('aria-label', `現在是 ${{ fix: 'FIX 修歌', scan: 'SCAN 自己轉', radio: mineOn() ? '收藏電台' : 'RADIO 電台' }[m]}，按一下換模式`);
    el.lever.dataset.pos = pos;
    el.hint.textContent = modeHint();
  }
  function setAudioUI() { el.spk.setAttribute('aria-pressed', String(state.audioOn)); }
  // on：開或關；fromSpk：是不是喇叭鈕按出來的（要回寫站上的開關、這一下手勢可以武裝音訊）
  function setAudio(on, fromSpk = false) {
    on = !!on;
    if (!on) releaseSfx();
    if (fromSpk) { if (!on) state.audioOn = false; try { cfg.setAudioPref?.(on); } catch (_) {} }   // 先記成關的：播放器一停就會回報，才分得出是關掉還是播完
    if (on === state.audioOn && !fromSpk) { if (el) setAudioUI(); return; }
    state.audioOn = on;
    if (el) setAudioUI();
    if (!on) { stopPreview(); sfxStop(); }
    else if (fromSpk) { ensureAudio(); if (G.on) gSound(); else armPreview(); }
  }
  // 進場時以站上的開關為準（沒表態過的裝置照舊預設開；第一次碰輪子才寫成開）
  function syncAudioFromPref() { try { const v = cfg.audioPref?.(); if (typeof v === 'boolean') state.audioOn = v; } catch (_) {} }

  // 主畫面 App（全螢幕）會延伸到狀態列底下：.tune-app 讓出 safe-area 四邊（2026-10-25 店主：主畫面版上面太上面）；
  // 瀏覽器裡這些值是 0，網頁版版面不變
  // 鍵盤彈出時視窗會變矮，版面不跟著動：搜尋框有焦點就不更新，收起鍵盤（失焦）後再量
  function trackViewport(host) {
    const set = () => { if (document.activeElement === el.search) return; host.style.setProperty('--tvh', global.innerHeight + 'px'); };
    set(); global.addEventListener('resize', set); global.addEventListener('orientationchange', () => setTimeout(set, 250));
    el.search.addEventListener('blur', () => setTimeout(set, 350));
  }
  async function build() {
    const host = cfg.host();
    if (!document.getElementById('tuneStyle')) { const st = document.createElement('style'); st.id = 'tuneStyle'; st.textContent = CSS; document.head.appendChild(st); }
    host.innerHTML = html();
    el = { stage: host.querySelector('#tuneStage'), gl: host.querySelector('#tuneGl'), readout: host.querySelector('#tuneReadout'), spk: host.querySelector('#tuneSpk'), back: host.querySelector('#tuneBack'), now: host.querySelector('#tuneNow'), msg: host.querySelector('#tuneMsg'),
      dx: host.querySelector('#tuneDx'), dy: host.querySelector('#tuneDy'), dz: host.querySelector('#tuneDz'), dcell: host.querySelector('#tuneDcell'), cellStrip: host.querySelector('#tuneCellStrip'),
      rand: host.querySelector('#tuneRand'), all: host.querySelector('#tuneAll'), lcd: host.querySelector('#tuneLcd'), mode: host.querySelector('#tuneMode'), lever: host.querySelector('#tuneLever'), hint: host.querySelector('#tuneHint'), search: host.querySelector('#tuneSearch'), searchGo: host.querySelector('#tuneSearchGo'), sugg: host.querySelector('#tuneSugg'), swTop: host.querySelector('#tuneSwTop'), swBot: host.querySelector('#tuneSwBot'), ledTop: host.querySelector('#tuneLedTop'), ledBot: host.querySelector('#tuneLedBot'), draw: host.querySelector('#tuneDraw'), console: host.querySelector('#tuneConsole'), holo: host.querySelector('#tuneHolo'), fx: host.querySelector('#tuneHoloFx'), holoBtn: host.querySelector('#tuneHoloBtn'),
      app: host.querySelector('.tune-app'), bag: host.querySelector('#tuneBag'), say: host.querySelector('#tuneSay'), plate: host.querySelector('#tunePlate'), swMid: host.querySelector('#tuneSwMid') };
    host.querySelectorAll('.tune-wlamp').forEach(n => { LAMP[n.dataset.axis] = n; }); host.querySelectorAll('.tune-end').forEach(n => { ENDS[n.dataset.axis] = n; });
    { const b = holoQ('.tune-bar'); G.bar = { el: b, sp: [...b.children], n: -1 }; el.bag.querySelectorAll('.tune-bagc').forEach((n, i) => { n.onclick = () => gBagTap(i); }); }
    // 打字時點別的地方就是要回來玩：輪子跟星圖會攔下點擊，搜尋框不會自己失焦
    el.app.addEventListener('pointerdown', e => { if (G.on && document.activeElement === el.search && e.target !== el.search && !e.target.closest('.tune-sugg,.tune-search-go')) el.search.blur(); }, true);
    { const qs = new URLSearchParams(global.location.search); G.boot = !(qs.get('q') || qs.get('egg') === '1' || qs.get('demo') === '1'); if (G.boot) { el.app.classList.add('fix'); el.search.placeholder = '開機中'; el.plate.innerHTML = '收訊<small>/ SIGNAL</small>'; el.all.innerHTML = '收工<small>STOP</small>'; } }
    trackViewport(host);
    wireHoloDrag(); wireBoatClick();
    el.back.onclick = () => cfg.onBack?.();
    // 喇叭鈕與站上頂欄的「自動試聽」開關是同一顆（2026-10-22 店主：切到串流後站上自動關掉網頁音源，
    // 頻率選歌就沒聲音，按喇叭也沒反應）。按下去先回寫站上的開關，再照新狀態開停。
    el.spk.onclick = () => { setAudio(!state.audioOn, true); };
    try { state.holo = global.localStorage.getItem('dipTuneLabHolo') !== '0'; } catch (_) {}
    el.holoBtn.onclick = () => { state.holo = !state.holo; try { global.localStorage.setItem('dipTuneLabHolo', state.holo ? '1' : '0'); } catch (_) {} setHoloUI(); sfxClick();
      if (!state.holo) hideHolo(); else if (previewCard && performance.now() - lastTurn > 700) showHolo(previewCard); };
    el.mode.onclick = gLever; for (const t of ['pointerdown', 'pointerup', 'pointercancel']) el.mode.addEventListener(t, gLeverDrag);
    el.mineBtn = host.querySelector('#tuneMineBtn'); el.mineBtn.onclick = mineToggle; syncMineUI();
    el.now.onclick = () => { if (previewCard) emit(previewCard); };
    el.draw.onclick = () => { if (G.on) { gKeep(); return; } if (!previewCard) return; if (!previewCard.egg && previewCard !== pinned && previewCard.cell !== targetCell()) { const n = nearest(); if (n) scan(n); } emit(previewCard); };
    setAudioUI(); setModeUI(); setHoloUI();
    wireFilters(host);
    let data;
    // 星圖程式庫（three.js，CDN）跟卡池資料一起等，但最多等 8 秒：等不到就只用面板。
    // 2026-10-24 店主錄影：加到主畫面的 App 點進來一片白——舊寫法在呼叫端先 await three 才開始畫面板，CDN 卡住就永遠白著
    const three = Promise.race([Promise.resolve(cfg.threeReady?.()).catch(() => {}), new Promise(r => setTimeout(r, 8000))]);
    try { [data] = await Promise.all([loadData(), three]); } catch (e) { el.msg.textContent = e.message || '載入失敗'; return; }
    buildCards(data);
    if (!N) { el.msg.textContent = '卡池裡沒有座標'; return; }
    syncFilterUI(false);
    // 上次開著「只看我的唱片櫃」：等登入狀態＋唱片櫃讀回來才套用（不擋開機；沒登入就安靜地維持關）
    if (mineWant) mineTurnOn(false);
    // 開場位置：三軸各在中段（百分位 30–70）隨機（2026-10-26 店主：每次進來都停在同一張）
    for (const k of ['x', 'y', 'z']) state.p[k] = 30 + Math.random() * 40;
    el.msg.hidden = true;
    // 滾筒：每個前後各接一圈
    { const items = ORDER.map(k => `<span style="color:${CELL_COLOR[k]}">${NAMES[k]}</span>`); el.cellStrip.dataset.n = items.length; el.cellStrip.innerHTML = items.join('') + items.join('') + items.join(''); }
    host.querySelectorAll('.tune-drum .strip').forEach(st => { if (st.id === 'tuneCellStrip') return; const items = [...st.children].map(e => e.outerHTML); st.dataset.n = items.length; st.innerHTML = items.join('') + items.join('') + items.join(''); });
    // 輪子素材
    try { SPANS = await fetch(`${BASE}tune/wheel-spans.json?v=${AV}`).then(r => r.json()); } catch (_) { SPANS = null; }
    for (const k of ['x', 'y', 'z']) { const im = new Image(); im.src = `${BASE}tune/tile-${k}.png?v=${AV}`; TILES[k] = im; }
    try { buildScene(); } catch (e) { console.warn('[tune] 星圖建不起來，只用面板', e); THREE_OK = false; }
    host.querySelectorAll('.tune-wheel').forEach(n => { WHEELS[n.dataset.axis] = wheel(n, host.querySelector(`.tune-wcol[data-axis="${n.dataset.axis}"]`)); });
    wireSearch();
    new ResizeObserver(() => scheduleUpdate()).observe(el.console);
    buildAudio();
    for (const ev of ['pointerdown', 'touchstart', 'keydown']) host.addEventListener(ev, () => ensureAudio(), { passive: true, capture: true });
    { let dn = null; host.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; }, { passive: true, capture: true });   // 只算「點」，拖輪子轉到別張不算
      host.addEventListener('pointerup', e => { if (dn && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 10) replayBlocked(); dn = null; }, { passive: true }); }
    state.built = true;
    starInit(); if (G.boot) { G.boot = false; gEnter(); }
    updateScene();
    setTimeout(loadSubs, 4000);   // 子類別的曲風樹：開場的封面、試聽先走
    if (new URLSearchParams(global.location.search).get('demo') === '1') runDemo(true);
    // 測試連結：?q=關鍵字 一進來就搜尋並轉到第一筆；?egg=1＝搜「台北順起來」（2026-10-28 店主：測試連結一進去就到彩蛋）
    { const qs = new URLSearchParams(global.location.search), q0 = qs.get('q') || (qs.get('egg') === '1' ? '台北順起來' : '');
      // 畫面真的出現後 1 秒才搜（店主：「大概等一秒鐘就搜尋」）；不走 ensureAudio——沒有手勢時解鎖音訊在手機上會失敗、還會把真正的第一次點擊用掉
      if (q0) { const t0 = performance.now(), go = () => { if (!state.visible || performance.now() - t0 < 1000) { setTimeout(go, 100); return; }
        try { const c = findCards(q0)[0]; if (c) { el.search.value = `${c.card.artist} — ${c.card.album}`; pinned = c; travelTo(c, true); } } catch (e) { console.warn('[tune] ?q 搜尋失敗', e); } }; go(); } }
    // 主畫面 App 帶不了網址參數：左上角讀數（本來就不能按）1.5 秒內連點三下也會開跑，這三下本身就是出聲要的手勢
    { let taps = []; el.readout.addEventListener('pointerdown', () => { const now = performance.now(); taps = taps.filter(t => now - t < 1500); taps.push(now); if (taps.length >= 3 && !G.on) { taps = []; runDemo(false); } }); }
  }

  // ── 示範影片劇本（2026-10-25 店主：錄一支示範影片，畫面要跟正式版一模一樣、像真的玩家在玩）──
  // 只有網址帶 ?demo=1 才會跑，一般玩家碰不到；全程用遊戲本身的轉輪動畫與按鈕，不加任何畫面元素。
  // 開法：網址帶 ?demo=1 時先點一下星圖（iOS 要一下手勢才准出聲）；或在左上角讀數 1.5 秒內連點三下。浮著的封面先縮回，5 秒後開始：
  //   宇多田ヒカル《First Love》→ Radiohead《Kid A》→ Linkin Park《Hybrid Theory》→ Miles Davis《Kind of Blue》，每張試聽出聲後停 5 秒
  //   → 按「就這張」→ 等結果頁出來 → 慢慢往下捲到串流按鈕停住。
  let demoRunning = false;
  async function runDemo(waitTap) {
    if (demoRunning) return; demoRunning = true;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    if (waitTap) await new Promise(r => el.stage.addEventListener('pointerdown', r, { once: true, capture: true }));   // capture：點在懸浮封面上（它會攔下拖曳事件）也算
    try { cfg.onFirstGesture?.(state.audioOn); } catch (_) {}
    ensureAudio();
    // 開頭先讓原本浮著的封面板縮回星星、停 5 秒才開始轉台（2026-10-26 店主）；stopPreview 也清掉待開機的計時，這 5 秒內不會再彈出來
    stopPreview(); hideHolo();
    await wait(5000);
    // 四站固定（2026-10-26 店主：第二張改 Radiohead《Kid A》、第三張改 Linkin Park《Hybrid Theory》，取代恍惚／沸騰隨機經典盤）
    const route = ['宇多田ヒカル first love', 'radiohead kid a', 'linkin park hybrid theory', 'miles davis kind of blue'].map(q => findCards(q)[0]).filter(Boolean);
    // 每一站：轉到位 → 等試聽真的出聲 → 再停 5 秒（2026-10-26 店主：試聽播放後 5 秒切換，原 3 秒）。
    // 回傳有沒有出聲；沒有試聽的卡 8 秒內等不到聲音就放棄
    const stop = async c => { if (!(await travelTo(c))) return null; const t0 = performance.now();
      while (audibleCard !== c && performance.now() - t0 < 8000 && !(performance.now() - t0 > 1500 && playing !== c)) await wait(100);
      const ok = audibleCard === c; await wait(ok ? 5000 : 600); return ok; };
    for (const c of route) if ((await stop(c)) === null) return;
    // 程式點擊不會出現 :active 的按下樣子，用同一組樣式按一下
    el.draw.classList.add('is-pressed'); await wait(140); el.draw.classList.remove('is-pressed');
    el.draw.click();
    // 結果頁（呼叫端的 #tuneResultWrap）出來、串流按鈕畫好之後再停 1.5 秒，用 1.4 秒慢慢捲到按鈕列
    let btns = null;
    for (let n = 0; n < 100 && !btns; n++) { await wait(200); const wrap = document.getElementById('tuneResultWrap'); if (wrap && !wrap.hidden) btns = wrap.querySelector('.streaming-btns'); }
    if (!btns) return;
    await wait(1500);
    const y0 = global.scrollY, y1 = Math.max(0, btns.getBoundingClientRect().top + global.scrollY - global.innerHeight * 0.55), t0 = performance.now();
    await new Promise(r => { const step = now => { const u = Math.min(1, (now - t0) / 1400), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; global.scrollTo(0, y0 + (y1 - y0) * e); if (u < 1) requestAnimationFrame(step); else r(); }; requestAnimationFrame(step); });
  }

  // ── IG／Threads／FB／LINE 的 iOS 內建瀏覽器（2026-10-27 店主：往下轉輪子會把內建瀏覽器整個關掉）──
  // 這些內建瀏覽器在「頁面捲在最頂端」時，往下拉的手勢會被當成「關閉」。頻率光譜整頁剛好一個螢幕高、不能捲，永遠在頂端，
  // 所以手指往下轉輪子就被關掉。解法：只在這些內建瀏覽器、且頻率光譜主機畫面開著時，頁面上方墊 120px 並捲到 120，
  // 讓頁面「不在頂端」；同時擋掉頁面本身的捲動（touchmove preventDefault，搜尋結果清單除外），手指拖曳只會轉輪子／轉星圖。
  // 結果頁（可捲的長頁）不鎖。
  const UA = global.navigator?.userAgent || '';
  const IOS_INAPP = /iPhone|iPad|iPod/.test(UA) && /Instagram|Barcelona|FBAN|FBAV|FB_IAB|Line\//i.test(UA);
  const LOCK_PAD = 120;
  let lockOn = false, lockWired = false;
  function inappLock(on) {
    if (!IOS_INAPP || on === lockOn) return; lockOn = on;
    document.documentElement.classList.toggle('tune-inapp-lock', on);
    if (on) requestAnimationFrame(() => global.scrollTo(0, LOCK_PAD));
  }
  function syncInappLock() {
    if (!IOS_INAPP) return; const host = cfg.host?.(); if (!host) return;
    if (!lockWired) {
      lockWired = true;
      new MutationObserver(syncInappLock).observe(host, { attributes: true, attributeFilter: ['hidden'] });
      document.addEventListener('touchmove', e => { if (lockOn && !e.target.closest?.('.tune-sugg')) e.preventDefault(); }, { passive: false });
      global.addEventListener('scroll', () => { if (lockOn && global.scrollY < LOCK_PAD - 2) global.scrollTo(0, LOCK_PAD); }, { passive: true });
    }
    inappLock(state.visible && !host.hidden);
  }
  async function start() {
    state.visible = true;
    syncInappLock();
    syncAudioFromPref();
    if (!state.built) { const qs = new URLSearchParams(global.location.search); if (qs.get('demo') !== '1') { if (!qs.get('q') && qs.get('egg') !== '1') gGate(); armBoot(); } }
    // 建不起來時把原因寫在畫面上（2026-10-24 店主：加到主畫面的 App 點進來一片空白，現場看不到錯誤）
    if (!state.built) { try { await build(); } catch (e) { console.error('[tune]', e); const host = cfg.host?.(), msg = host?.querySelector('#tuneMsg'), text = '頻率光譜載入失敗：' + (e?.message || e);
      if (msg) { msg.hidden = false; msg.textContent = text; } else if (host) host.innerHTML = `<p style="margin:0;padding:24px;min-height:50vh;background:#0b0c10;color:#e9e2c8">${esc(text)}</p>`; } }
    else if (G.on) { setAudioUI(); hideHolo(); backFrom = null; gResume(); }
    else { setAudioUI(); el.draw.disabled = !previewCard; hideHolo(); resumeAfterResult();   // 從結果頁回來：全像板重新開機（放大時藏起來了）；同一張不重播
      if (pendFilt) { const o = pendFilt; pendFilt = null; filterChanged(o); } }   // 不在畫面時唱片櫃變了（例如在唱片櫃頁刪了這張）；搜尋找來的那張照 stay 留著
  }
  function stop() { if (G.on) gPause(); clearTimeout(radioT); backFrom = null; slotStop(); state.visible = false; cancelTravel(); stopPreview(); sfxStop(); releaseSfx(); hideHolo(); inappLock(false); }

  global.DipTune = { configure, start, stop, pickAgain, keepsPlaying, setAudio, litScreenPos, boatScreenPos, warpStart, CELL_COLOR, setFilter, randomPick, FILTER_OPTS, setMine, refreshMine, mineCount,
    get filter() { return { ...FILT, mine: mineOn() ? 1 : 0, matched: passN }; }, get mine() { return { on: mineOn(), want: mineWant, busy: mineBusy, size: MINE ? MINE.size : 0, onMap: mineInMap() }; },
    get state() { return state; }, findCards: q => (CARDS ? findCards(q).map(c => c.card) : []), get previewCard() { return previewCard ? previewCard.card : null; },
    lab: { G, RIG, get el() { return el; }, rig: { rigBuild, rigParams, pinkBuffer, bufferRms, RIG_WET }, STOCK, go: gGo, solve: k => gLock(k), keep: gKeep, dice: gDice, prep: gPrep, pick: gPick, open: o => { ++G.tok; G.n++; G.auto = {}; for (const k of AXES) { G.lk[k] = G.pl[k] = G.dw[k] = 0; } stopPreview(); hideHolo(); reelsOn(); gOpen(o); }, find: q => findCards(q)[0], count: () => CARDS.filter(c => c.star).length, apex: (t, n) => CARDS.filter(c => c.card.tier === t)[n || 0], BK, REELS, SAVED, paint: bkPaint, setMode: gSetMode, next: gNext, sum: gSum, lost: gLost, get mode() { return modeNow(); }, get playing() { return playing ? playing.card : null; }, get audible() { return audibleCard ? audibleCard.card : null; } } };
})(window);

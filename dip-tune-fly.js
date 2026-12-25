/* 頻率光譜「在星圖裡飛」（2026-12-23 起的正式版；店主：「我是要探索新歌的時候有趣　不是讓他加入遊戲元素」「轉的時候飛出星雲　轉到的時候再飛進去」）
 * 你在星圖裡面：唱片浮在四周，轉輪子就飛出去看整片星雲、一路換過去，停下來再飛進那一張，它的歌從調頻聲裡浮出來；
 * 點旁邊一張飛過去，點中間那張（或黑膠鍵）翻開專輯；骰子把你丟到遠處；RADIO 自己一路飛下去。沒有限時、分數、命、關卡。
 * 封面縮圖、試聽網址、介紹第一句：scripts/build-tune-table.mjs 部署時切成 512 小檔（tune/t/），飛到哪載到哪。
 * 前一版（面板第二版，v77）是 dip-tune.js：遊戲「你家」的控制台還在用它，也是備份。要換回去：index.html 把這支的標籤改回 dip-tune.js（完整備份在分支 backup/tune-panel-v2）。
 */
(function (global) {
  'use strict';

  // 資產（座標檔、面板圖）的根目錄＝這支檔案所在的資料夾（v5 第六項第三期：遊戲的聆聽室從 /game-lab/ 載 ../dip-tune.js，相對頁面的路徑會 404）。
  // 主站從根目錄載（index.html 有 <base href="/">）→ 就是站根，跟原本相對頁面的結果一樣；算不出來（例如被打包）就退回相對頁面
  const BASE = (() => { try { const s = document.currentScript; return s && s.src ? new URL('.', s.src).href : ''; } catch (_) { return ''; } })();

  // 別的玩法借這張星圖時的掛鉤（類型挑片的星圖版 dip-sky.js）。沒人借＝null，底下每一處都照原本走
  let SKY = null;
  const RM_FX = !!global.matchMedia?.('(prefers-reduced-motion: reduce)').matches, vibe = p => { try { global.navigator.vibrate?.(p); } catch (_) {} };
  let cfg = { host: null, loadCardPool: null, onResult: null, onBack: null, player: null, cardIdOf: null };
  const ORDER = ['calm', 'still', 'languid', 'decay', 'lift', 'crisp', 'boil', 'charge'];
  // 八格配色（2026-10-22 店主定稿，八個色相照色相環排）：暖半邊 放鬆金黃→雀躍橙→沸騰朱紅→恍惚洋紅；
  // 冷半邊 平靜青→冷冽冰藍白→暴躁電藍→頹靡紫。星圖、命中光暈、結果頁「頻率 ●」、就這張的線框都用這一套。
  const CELL_COLOR = { calm: '#f2cf5b', lift: '#ff9a3c', boil: '#ff4d3a', languid: '#e8578f', still: '#5ee6f0', crisp: '#bfe8ff', charge: '#4f8dff', decay: '#9b6bff' };
  const AX = { x: '#f2b341', y: '#8fe0a0', z: '#ff7a6b', cold: '#a08cff' };
  const SIGMA = [0.2, 0.2, 0.3], FLOOR = 0.02, SWEEP_R = 10;   // 距離權重與掃描半徑（MOOD_LAUNCH_PLAN §4.2，σ 0.35 太寬，實測改 0.2）
  const idOf = (a, b) => (cfg.cardIdOf ? cfg.cardIdOf(a, b) : ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim());

  function configure(next) { cfg = Object.assign(cfg, next); }

  // ══ 在星圖裡飛（2026-12-22 店主：「我是要探索新歌的時候有趣　不是讓他加入遊戲元素」）══════════════
  // 你就在星圖裡面：唱片浮在四周，轉輪子（或直接拖畫面）就往那邊飛；靠近哪張，哪張變大、它的歌從雜訊裡浮出來，停下來就對準它、唱清楚。
  // 想聽旁邊那張就點它，直接飛過去。沒有限時、分數、命、關卡。
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, AXES = ['x', 'y', 'z'];
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mixv = (a, b, t) => a + (b - a) * t;

  // ── 小表：每張的封面縮圖、試聽網址、介紹第一句（scripts/build-tune-table.mjs 部署時切好的 512 小檔，飛到哪載到哪）──
  const TAB = { cut: null, np: null, yt: null, ver: '', got: new Map(), ft: 0, fn: 0 };
  function loadTable(n = 0) {
    return fetch(`${BASE}tune/t/i.json`, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => {
      TAB.cut = j.cut; TAB.ver = j.ver; const set = b => { const s = atob(b || ''), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Set(new Uint32Array(u.buffer)); }; TAB.np = set(j.np); TAB.yt = set(j.yt);
    }).catch(e => n < 2 ? wait(700 * (n + 1)).then(() => loadTable(n + 1)) : console.warn('[tune] 小表載不到，封面與試聽改照前一版的路查', e));
  }
  const tabKey = c => [c.x, c.y, c.z].reduce((s, v, k) => s * 8 + TAB.cut[k].filter(b => v >= b).length, 0);
  // 這張的那一列：手上有就掛到卡上，還沒有就去載那一檔（載不到就算了，封面與試聽會照前一版的路去查；bad＝過 15 秒再逛到，重載一次）
  function tabNeed(c) {
    const now = performance.now(), old = c.row; if (old !== undefined && !(old.bad < now)) return old; if (!TAB.cut) return null;
    const k = tabKey(c); let s = TAB.got.get(k); if (s && s.bad < now) s = null;
    if (!s) { s = { d: null, t: 0 }; TAB.got.set(k, s); const go = () => fetch(`${BASE}tune/t/${k}.json?v=${TAB.ver}`).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => { s.d = d; }).catch(() => { if (++s.t < 3) setTimeout(go, 1200 * s.t); else { s.d = {}; s.bad = performance.now() + 15e3; } }); const t = performance.now(); if (t - TAB.ft > 12) { TAB.ft = t; TAB.fn = 0; } TAB.fn++ < 2 ? go() : setTimeout(go, (TAB.fn >> 1) * 17); }
    if (!s.d) return null; const r = s.d[c.h.toString(36)] || ['', '', '']; if (s.bad) r.bad = s.bad; c.row = r; if (old) { if (s.bad) return r; c.coverTried = false; } c.pic = r[0] ? picOf(r[0]) : ''; c.aud = r[1] ? audOf(r[1]) : ''; c.hook = r[2] || ''; c.song = r[3] && (!c.card.previewUrl || c.card.previewUrl === c.aud) ? r[3] : ''; if (c === FLY.f) psDraw(c); return r;
  }
  async function tabWait(c) { for (let i = 0; i < 50 && TAB.cut && !tabNeed(c); i++) await wait(80); return c; }
  const unhex = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); let o = ''; for (let i = 0; i < b.length; i++) o += b.charCodeAt(i).toString(16).padStart(2, '0'); return o; };
  const unid = s => unhex(s).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'), dirs = u => `${u.slice(0, 2)}/${u.slice(2, 4)}/${u.slice(4, 6)}/${u}`;
  function picOf(code) {
    const k = code[0], s = code.slice(1), n = 1 + s.length % 5; let r;
    if (k === 's') return `https://i.scdn.co/image/ab67616d00001e02${unhex(s)}`;
    if (k === 'a') { r = s.split('.'); return `https://is${n}-ssl.mzstatic.com/image/thumb/Music${r[0]}/v4/${dirs(unid(r[1]))}/${r.slice(2).join('.')}/300x300bb.webp`; }
    if (k === 'A') return `https://is${n}-ssl.mzstatic.com/image/thumb/${s}/300x300bb.webp`;
    if (k === 'b') return `https://f4.bcbits.com/img/a${s}_9.jpg`;
    if (k === 'x') { r = unid(s.slice(0, 22)); return `https://archive.org/download/mbid-${r}/mbid-${r}-${parseInt(s.slice(22), 36)}_thumb250.jpg`; }
    if (k === 'r' || k === 'g') return `https://coverartarchive.org/release${k === 'g' ? '-group' : ''}/${unid(s)}/front-250`;
    return s;
  }
  const audOf = s => { const r = /^([am])(\d*)\.([\w-]{22})\.(\d+)$/.exec(s); return r ? `https://audio-ssl.itunes.apple.com/itunes-assets/${r[1] === 'm' ? 'Music' : 'AudioPreview'}${r[2]}/v4/${dirs(unid(r[3]))}/mzaf_${r[4]}.plus.aac.p.m4a` : s; };

  // ── 聲音：整片星圖像一台老收音機 ─────────────────────────────────────
  // 每張唱片是一個電台：靠近就從雜訊裡浮出來（左右照它在畫面上的位置），離開就沉回去；停下來對準了，雜訊退掉，
  // 換站上的播放器（DipPlayer）從同一個位置接著唱完——按「就這張」、回來、被串流搶走就停，全部照前一版。
  // 路過的電台只抓試聽的前 4 秒（整首約 1 MB，前 4 秒約 150 KB），不等播放器；抓過的壓縮檔留最近 60 首，轉回來不重抓。
  const NativeAC = global.AudioContext || global.webkitAudioContext, RIG = { src: null, end: 0 }, RIG_N = new WeakMap();
  const NativeSrc = a => NativeAC.prototype.createBufferSource.call(a);
  // DipPlayer 建的 AudioContext：喇叭前面插一段（悶住／音量／左右），再記住它什麼時候起播。播放器一行都沒改
  function rigAttach(a) {
    const out = a.destination, inp = a.createGain(), lp = a.createBiquadFilter(), g = a.createGain(), pan = a.createStereoPanner ? a.createStereoPanner() : null; lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = .5;
    inp.connect(lp).connect(g); if (pan) g.connect(pan).connect(out); else g.connect(out); RIG_N.set(a, { out, lp, g, pan });
    Object.defineProperty(a, 'destination', { configurable: true, get: () => inp });
    a.createBufferSource = () => { const s = NativeSrc(a), go = s.start.bind(s); s.start = (...x) => { let h = null; if (s.buffer && s.buffer.duration > 3) { try { h = airHand(a, s); } catch (e) { console.warn('[tune]', e); } } return h ? go(h[0], h[1]) : go(...x); }; return s; };
  }
  if (NativeAC) {
    const Wrapped = function (o) { const a = arguments.length ? new NativeAC(o) : new NativeAC(); try { rigAttach(a); } catch (e) { console.warn('[tune] 接不上，照原聲播', e); } return a; };
    Wrapped.prototype = NativeAC.prototype; if (global.AudioContext) global.AudioContext = Wrapped; if (global.webkitAudioContext) global.webkitAudioContext = Wrapped;
  }
  const AIR = { a: null, n: null, vo: new Map(), clips: [], load: new Map(), t: 0, pt: 0, tok: 0, lag: null, noise: null, dead: 0, sec: 4, said: null, raw: [], rgBad: 0 };   // said：整首唱過的那張，不再放它的前幾秒（飛遠了才算數重來）
  const wait = ms => new Promise(r => setTimeout(r, ms)), to = (k, v, t, c) => { try { k.setTargetAtTime(v, t, c); } catch (_) {} };
  function pinkBuffer(a) {
    const buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = buf.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .12; }
    const f = Math.floor(a.sampleRate * .05); for (let i = 0; i < f; i++) { const k = i / f; d[i] *= k; d[d.length - 1 - i] *= k; } return buf;
  }
  function airBuild(a) {
    const bus = a.createGain(), nb = a.createBiquadFilter(), ng = a.createGain(), wg = a.createGain(); nb.type = 'bandpass'; nb.frequency.value = 1500; nb.Q.value = .45; ng.gain.value = wg.gain.value = 0; nb.connect(ng).connect(bus); wg.connect(bus); bus.connect(RIG_N.get(a)?.out || a.destination);
    AIR.a = a; AIR.n = { bus, nb, ng, wg }; AIR.vo.clear(); AIR.noise = null;
  }
  // 能出聲了沒：只看播放器的 AudioContext 是不是真的在跑。不能用「碰過畫面」代替——切去別的 App 時播放器會把它關掉，
  // 這裡再去要一次就等於重建一個、搶走別人的串流（2026-11-03 那次事故）
  const canSound = () => cfg.player?.debugState?.().ctx === 'running';
  // 現在出得了聲嗎：喇叭開著、准出聲、播放器的 AudioContext 真的在跑
  function airCtx() { if (!state.audioOn || !canSound() || !cfg.player?.audioContext) return null; let a = null; try { a = cfg.player.audioContext(); } catch (_) {} if (!a || a.state !== 'running') return null; if (AIR.a !== a) airBuild(a); return a; }
  // 手指碰上來時喚醒聲音。歌正在播、墊底的靜音檔也在，就不用再叫（每叫一次播放器會把它停掉重放，iPhone 上可能頓一下）
  // 回傳 true＝這一下是把聲音叫出來的（同一下就不要再翻開專輯）
  function airWake() { const d = cfg.player?.debugState?.(); if (!((d?.playing || d?.guest) && d.ctx === 'running' && d.keepAlive === 'playing')) cfg.onGesture?.(state.audioOn); }
  function airGesture() { const ok = canSound(); airWake(); if (FLY.at && state.audioOn && !playing && !mute(FLY.at) && (npBlocked || (!AIR.ever && !ok))) { npBlocked = false; airArrive(FLY.at); return true; } return false; }
  // 沙沙聲與嘯聲的音源只在飛的時候開著，停穩兩秒就收掉，不留空轉的音源
  function airNoise(on) {
    const a = AIR.a; if (!a) return; if (on) { clearTimeout(AIR.nt); AIR.nt = 0; if (AIR.noise) return; if (!AIR.pink || AIR.pink.sampleRate !== a.sampleRate) AIR.pink = pinkBuffer(a); const s = NativeSrc(a), o = a.createOscillator(); s.buffer = AIR.pink; s.loop = true; s.connect(AIR.n.nb); o.type = 'sine'; o.frequency.value = 700; o.connect(AIR.n.wg); s.start(); o.start(); AIR.noise = { s, o }; }
    else if (AIR.noise && !AIR.nt) AIR.nt = setTimeout(() => { AIR.nt = 0; const n = AIR.noise; AIR.noise = null; try { n.s.stop(); n.o.stop(); } catch (_) {} }, 2000);
  }

  // ── 只抓前幾秒：蘋果的試聽檔表頭在最前面，讀到夠用就收線，把 AAC 重包成 ADTS 再解碼 ──
  const u32 = (b, o) => (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0, kind = (b, o) => String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7]);
  function box(b, from, end, path) { for (let o = from; o + 8 <= end;) { const s = u32(b, o); if (s < 8) return null; if (kind(b, o) === path[0]) return path.length === 1 ? [o, o + s] : box(b, o + 8, Math.min(end, o + s), path.slice(1)); o += s; } return null; }
  // 回傳 null＝資料還不夠、false＝看不懂（改抓整首）
  function mp4Head(b) {
    let o = 0, mv = null; for (; o + 8 <= b.length;) { const s = u32(b, o), k = kind(b, o); if (k === 'moov') { if (o + s > b.length) return null; mv = [o, o + s]; break; } if (k === 'mdat' || s < 8) return false; o += s; } if (!mv) return null;
    const get = k => box(b, mv[0] + 8, mv[1], ['trak', 'mdia', 'minf', 'stbl', k]), sd = get('stsd'), sz = get('stsz'), sc = get('stsc'), co = get('stco'); if (!sd || !sz || !sc || !co || u32(b, sz[0] + 12)) return false;
    let e = -1; for (let i = sd[0]; i < sd[1] - 8; i++) if (b[i] === 0x65 && b[i + 1] === 0x73 && b[i + 2] === 0x64 && b[i + 3] === 0x73) { e = i + 8; break; } if (e < 0) return false;
    let asc = -1; for (let i = e; i < Math.min(e + 60, sd[1] - 3); i++) if (b[i] === 5) { let j = i + 1; while (b[j] & 0x80) j++; if (b[j] >= 2 && b[j] <= 16 && b[j + 1] >> 3 === 2) { asc = j + 1; break; } } if (asc < 0) return false;
    const aot = b[asc] >> 3, fi = (b[asc] & 7) << 1 | b[asc + 1] >> 7, ch = b[asc + 1] >> 3 & 15; if (aot !== 2 || fi > 12 || !ch) return false;
    const n = u32(b, sz[0] + 16), chunks = u32(b, co[0] + 12), runs = u32(b, sc[0] + 12), S = []; let i = 0;
    for (let r = 0; r < runs && i < n; r++) { const first = u32(b, sc[0] + 16 + r * 12), per = u32(b, sc[0] + 20 + r * 12), last = r + 1 < runs ? u32(b, sc[0] + 28 + r * 12) : chunks + 1; for (let c = first; c < last && i < n; c++) { let at = u32(b, co[0] + 16 + (c - 1) * 4); for (let k = 0; k < per && i < n; k++, i++) { const s = u32(b, sz[0] + 20 + i * 4); S.push(at, s); at += s; } } }
    return { S, fi, ch, rate: [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350][fi] };
  }
  function toAdts(b, h, count) {
    let len = 0; for (let i = 0; i < count; i++) len += h.S[i * 2 + 1] + 7; const o = new Uint8Array(len); let p = 0;
    for (let i = 0; i < count; i++) { const at = h.S[i * 2], s = h.S[i * 2 + 1], n = s + 7; o[p] = 255; o[p + 1] = 241; o[p + 2] = 1 << 6 | h.fi << 2 | h.ch >> 2; o[p + 3] = (h.ch & 3) << 6 | n >> 11; o[p + 4] = n >> 3 & 255; o[p + 5] = (n & 7) << 5 | 31; o[p + 6] = 252; o.set(b.subarray(at, at + s), p + 7); p += n; } return o.buffer;
  }
  const BUF = [], giveBuf = (b, r) => { if (b.length === 280 * 1024 && BUF.length < 3) BUF.push(b); return r; };
  async function airFetch(url, sec, sig, whole) {
    const part = !whole && !AIR.noAdts && !AIR.noRange && /^https:\/\/audio-ssl\.itunes\.apple\.com\//.test(url); let r, rgOk = part;   // 只要前面 208 KB（95% 的歌裝得下檔頭＋4 秒；星圖選單一格要 6.4 秒，要 340 KB）；光是提早收線不夠，已經在路上的照算流量
    try { r = await fetch(url, { mode: 'cors', signal: sig, headers: part ? { Range: sec > 4 ? 'bytes=0-348159' : 'bytes=0-212991' } : {} }); } catch (e) { if (!part || e?.name === 'AbortError') throw e; r = await fetch(url, { mode: 'cors', signal: sig }); if (r.ok && ++AIR.rgBad > 2) AIR.noRange = true; rgOk = false; }
    if (!r.ok) throw new Error('HTTP ' + r.status); if (rgOk) AIR.rgBad = 0; const rd = !AIR.noAdts && r.body?.getReader?.(); if (!rd) return r.arrayBuffer();
    let b = BUF.pop() || new Uint8Array(280 * 1024), n = 0, h = null, want = Infinity, count = 0;
    for (;;) { const { done, value } = await rd.read(); if (value) { if (n + value.length > b.length) { const x = new Uint8Array(Math.max(b.length * 2, n + value.length)); x.set(b.subarray(0, n)); b = x; } b.set(value, n); n += value.length; }
      if (h === null) { h = mp4Head(b.subarray(0, n)); if (h) { count = Math.min(h.S.length / 2, Math.ceil(sec * h.rate / 1024)); want = h.S[count * 2 - 2] + h.S[count * 2 - 1]; if (part && r.status === 206 && h.S[78] > 200000) { rd.cancel().catch(() => {}); return airFar(url, h, count, sig); } } }
      if (h && (n >= want || (done && part))) { while (count > 1 && h.S[count * 2 - 2] + h.S[count * 2 - 1] > n) count--; rd.cancel().catch(() => {}); if (part && count < 40) return airFetch(url, sec, sig, true); return giveBuf(b, toAdts(b, h, count)); }   // 只要到一段、又短了一點：有多少用多少
      if (done) { if (part && r.status === 206) return airFetch(url, sec, sig, true); return b.slice(0, n).buffer; } }
  }
  // 有的檔案（約 1%）前面塞了幾百 KB 空白，音樂在後面：檔頭寫了在哪，只要那 4 秒
  async function airFar(url, h, count, sig) {
    const S = h.S, a = S[0], z = S[count * 2 - 2] + S[count * 2 - 1], r = await fetch(url, { mode: 'cors', signal: sig, headers: { Range: `bytes=${a}-${z - 1}` } }); if (r.status !== 206) { r.body?.cancel?.().catch(() => {}); return airFetch(url, AIR.sec, sig, true); }
    const b = new Uint8Array(await r.arrayBuffer()); for (let i = 0; i < count; i++) S[i * 2] -= a; return toAdts(b, h, count);
  }
  let decCtx = null;
  function airDecode(buf) {
    const O = global.OfflineAudioContext || global.webkitOfflineAudioContext; if (!decCtx) decCtx = new O(1, 1, 44100);
    return new Promise((ok, no) => { try { const p = decCtx.decodeAudioData(buf, ok, no); p?.then?.(ok, no); } catch (e) { no(e); } }).then(d => {
      const oc = new O(1, Math.min(d.length, Math.round(AIR.sec * d.sampleRate)), d.sampleRate), s = oc.createBufferSource(); s.buffer = d; s.connect(oc.destination); s.start(); return new Promise((k, no) => { oc.oncomplete = e => k(e.renderedBuffer); oc.startRendering()?.catch?.(no); });   // 混成單聲道交給瀏覽器在背景做，畫面不頓
    }).then(m => { const o = m.getChannelData(0), n = o.length, f = Math.min(1600, n >> 2); for (let i = 0; i < f; i++) { o[i] *= i / f; o[n - 1 - i] *= i / f; } return m; });
  }
  async function airLoad(c) {
    const ac = global.AbortController ? new AbortController() : null, job = { ac, t: performance.now() }; AIR.load.set(c.i, job);
    try { const raw = c.raw || await airFetch(c.aud, AIR.sec, ac?.signal); if (!c.raw) { const ms = AIR.ms = performance.now() - job.t; AIR.slow = ms > 1100 || (AIR.slow && ms > 600); } if (!c.raw && !AIR.noAdts) { c.raw = raw; AIR.raw.push(c); if (AIR.raw.length > 60) AIR.raw.shift().raw = null; } let b; try { b = await airDecode(raw.slice(0)); } catch (e) { c.raw = null; if (AIR.noAdts) throw e; AIR.noAdts = true; b = await airDecode(await airFetch(c.aud, AIR.sec, ac?.signal)); } c.clip = b; AIR.clips.push(c); while (AIR.clips.length > 16) { const o = AIR.clips.shift(); if (AIR.vo.has(o.i) || o === FLY.at) { AIR.clips.push(o); if (AIR.clips.length > 22) break; } else o.clip = null; } }
    catch (e) { if (e?.name !== 'AbortError') c.clipBad = (c.clipBad || 0) + 1; } finally { if (AIR.load.get(c.i) === job) AIR.load.delete(c.i); }
  }
  // 該先抓誰：停著（或要飛去）的那張還沒有就只抓它；停著時抓最近的六張；飛的時候只抓「半秒後會在旁邊」的三張；俯衝時抓終點那幾張。轉太快就不抓；飛過頭不到一秒的讓它抓完，轉回來就有
  function airPlan(now) {
    if (SKY?.air && !SKY.air()) return; if (now - AIR.pt < 130 || !state.audioOn || !TAB.cut) return; const live = canSound(); if (!live && AIR.clips.length) return; AIR.pt = now; const p = state.p, T = FLY.trip, eco = global.navigator?.connection?.saveData, to0 = T || (FLY.goal && distP(FLY.goal.c) > 2 * FLY.q ? FLY.goal : null), at = to0 ? posP(to0.c) : { x: p.x + FLY.dx * .45, y: p.y + FLY.dy * .45, z: p.z + FLY.dz * .45 };
    if (!to0 && FLY.sp > 95) return; const main = FLY.at && playing === FLY.at && audibleCard !== playing, slow = main && now - FLY.atT > 1400, to1 = FLY.at || to0?.c, one = to1 && !to1.clip && !mute(to1) && !(to1.clipBad > 1), max = !live || main || one || (AIR.slow && FLY.at && playing !== FLY.at && AIR.said !== FLY.at) ? 1 : eco ? 2 : FLY.at ? 6 : FLY.hold || FLY.sp > 4 ? 3 : 7, maxS = SKY?.air ? Math.min(max, SKY.air()) : max, L = (FLY.at && !FLY.sp ? FLY.near.slice(0, maxS) : flyNear(at.x, at.y, at.z, maxS)).map(o => CARDS[o.i]); if (FLY.f && !L.includes(FLY.f) && !to0) L.unshift(FLY.f);
    const ids = new Set(L.map(c => c.i)); for (const [i, j] of AIR.load) if (!ids.has(i) && now - j.t > 1000 && (!main || slow)) { if (now - j.t > 1100) { AIR.slow = true; AIR.ms = now - j.t; } j.ac?.abort(); AIR.load.delete(i); }
    let nl = FLY.sp > 4 || T ? 1 : 3; for (const c of L) { if (AIR.load.size >= (eco ? 1 : 3) + (one ? 1 : 0) || nl <= 0) break; tabNeed(c); if (c.card.previewUrl && c.aud && c.card.previewUrl !== c.aud) c.aud = ''; if (c.aud && !c.clip && !AIR.load.has(c.i) && !(c.clipBad > 1)) { nl--; airLoad(c); } }
  }
  function airVoice(c) {
    const a = AIR.a; if (!a || !c.clip) return null; const s = NativeSrc(a), lp = a.createBiquadFilter(), g = a.createGain(), pan = a.createStereoPanner ? a.createStereoPanner() : null; s.buffer = c.clip; s.loop = true; lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = .7; g.gain.value = 0;
    s.connect(lp).connect(g); if (pan) g.connect(pan).connect(AIR.n.bus); else g.connect(AIR.n.bus); const t = a.currentTime, L = c.clip.duration; if (c.onAir === undefined || c.onAirCtx !== a) { c.onAir = t; c.onAirCtx = a; } s.start(t, (t - c.onAir) % L); const v = { c, s, lp, g, pan, a, t0: c.onAir }; AIR.vo.set(c.i, v); return v;
  }
  function airKill(v, sec) { AIR.vo.delete(v.c.i); const t = v.a.currentTime; to(v.g.gain, 0, t, sec / 4); try { v.s.stop(t + sec); } catch (_) {} }
  const nearW = d => Math.pow(clamp(1 - d / 3.9, 0, 1), 1.6), openHz = w => 420 * Math.pow(38, w), panOf = c => clamp((c.px - state.p.x) / FLY.q / 7, -.85, .85);
  function airTick(now) {
    if (now - AIR.t < 36) return; AIR.t = now; airPlan(now); const a = airCtx(); if (!a) return; const t = a.currentTime, q = FLY.q, at = FLY.at, T = FLY.trip?.far ? FLY.trip : null, gate = FLY.over ? 0 : T ? smooth(.6, .82, T.u) : 1, keep = new Set(); let best = 0, nv = 1;   // 遠飛：俯衝到一半，那張的歌就開始浮出來
    // 主唱：離開它就跟著變小、變悶，遠了才真的停
    const m = RIG_N.get(a), P = playing; if (P && m) { const d = dialD(P) / q, w = at === P || FLY.over ? 1 : nearW(d) * (T && T.c !== P ? (T.duck = Math.min(T.duck ?? 1, 1 - smooth(.1, .7, FLY.g))) : 1); best = w; to(m.g.gain, w * (at !== P && now - TUNE.t < 170 && TUNE.lv > .5 ? .25 : 1), t, .05); to(m.lp.frequency, w >= .98 ? 20000 : openHz(w), t, .05); if (m.pan) to(m.pan.pan, at === P || FLY.over ? 0 : panOf(P), t, .06); if (d > 4.4 && at !== P && !FLY.over) { stopPreview(); airReset(a); } }
    if (AIR.said && at !== AIR.said && distP(AIR.said) / q > 4.4) AIR.said = null;
    const NR = FLY.f && dialing() ? [{ i: FLY.f.i, d: dialD(FLY.f) }, ...FLY.near.filter(o => o.i !== FLY.f.i).slice(0, 5)] : FLY.near.slice(0, 6), top = NR[0] ? nearW(NR[0].d / q) : 0; if (gate) for (const o of NR) { const c = CARDS[o.i], d = o.d / q; if (c === P && RIG.c === c) continue; const w = at ? (at === c ? 1 : 0) : T ? (c === T.c ? nearW(d) * gate : 0) : nearW(d); if (w < .015) continue; const v = AIR.vo.get(c.i) || (c.clip && AIR.said !== c && nv-- > 0 ? airVoice(c) : null); if (!v) continue; keep.add(c.i); best = Math.max(best, w); to(v.g.gain, .52 * w * (now - TUNE.t < 170 && TUNE.lv > .5 && FLY.hold ? .4 : 1) * (o === NR[0] ? 1 : 1 - .7 * top), t, at ? .12 : .05); to(v.lp.frequency, at === c ? 19000 : openHz(w), t, .06); if (v.pan) to(v.pan.pan, at === c ? 0 : panOf(c), t, .06); }
    for (const v of [...AIR.vo.values()]) if (!keep.has(v.c.i)) airKill(v, .35);
    // 雜訊：離得越遠、飛得越快越大聲；對準了就退掉。嘯聲＝快要對準時往下滑的那一聲
    const tuned = now - TUNE.t < 170 && TUNE.lv > .1, busy = !tuned && (passN && !at && !FLY.over && !OUT.snd || FLY.trip), lost = at && !best && now - FLY.atT < 4000 && !AIR.dead, lv = busy ? .06 + .24 * (1 - best) + Math.min(.13, FLY.sp / 480) : lost ? .1 : 0, fd = FLY.f ? dialD(FLY.f) / q : 9; if (lv || AIR.noise) airNoise(lv > 0); to(AIR.n.ng.gain, lv, t, lv ? .06 : .22); to(AIR.n.nb.frequency, lost ? 850 : 900 + 1700 * (1 - best) + FLY.sp * 14, t, .08);
    if (AIR.noise) { const f = AIR.noise.o.frequency; to(f, 140 + 620 * Math.min(3, fd), t, .05); to(AIR.n.wg.gain, busy && FLY.sp > .6 ? .014 * Math.exp(-(((fd - 1.1) / .7) ** 2)) : 0, t, .05); }
  }
  // ── 調頻聲：整套照前一版——粉紅雜訊過帶通（轉越快越響、越亮）＋ 跟著刻度位置滑的嘯聲 ──
  // 走音效自己的 AudioContext（也跟前一版一樣），播放器還沒準備好也聽得到。音源要轉才開，停兩秒收掉。sp＝這一格走了多少；nl、wl＝雜訊、嘯聲的比例
  const TUNE = { a: null, n: null, t: -9e9, lv: 0, off: 0, end: 0 };
  function tuneHiss(k, sp, nl = 1, wl = 1) {
    if (!state.audioOn || FLY.away || AC?.state !== 'running') return; const a = AC, t = a.currentTime; sp = Math.min(6, sp);
    if (!TUNE.n || TUNE.a !== a) { if (!AIR.pink || AIR.pink.sampleRate !== a.sampleRate) AIR.pink = pinkBuffer(a); const s = NativeSrc(a), f = a.createBiquadFilter(), g = a.createGain(), o = a.createOscillator(), w = a.createGain(); s.buffer = AIR.pink; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = .9; o.type = 'sine'; o.frequency.value = 300 + state.p[k] * 34; g.gain.value = w.gain.value = 0; s.connect(f).connect(g).connect(a.destination); o.connect(w).connect(a.destination); s.start(); o.start(); TUNE.a = a; TUNE.n = { s, f, g, o, w }; }
    const n = TUNE.n; TUNE.t = performance.now(); TUNE.lv = nl; to(n.g.gain, (.09 + sp * .03) * nl, t, .05); to(n.f.frequency, 600 + sp * 180 + Math.random() * 200, t, .06); to(n.o.frequency, 300 + state.p[k] * 34 + Math.random() * 40, t, .05); to(n.w.gain, (.006 + sp * .002) * wl, t, .05);
    clearTimeout(TUNE.off); clearTimeout(TUNE.end); TUNE.off = setTimeout(tuneQuiet, 140);
  }
  function tuneQuiet() {
    clearTimeout(TUNE.off); clearTimeout(TUNE.end); const n = TUNE.n, a = TUNE.a; if (!n) return; const t = a.currentTime; to(n.g.gain, 0, t, .08); to(n.w.gain, 0, t, .06);
    TUNE.end = setTimeout(() => { if (TUNE.n !== n) return; TUNE.n = null; try { n.s.stop(); n.o.stop(); n.g.disconnect(); n.w.disconnect(); } catch (_) {} }, 2000);
  }
  const airReset = a => { const m = RIG_N.get(a); if (!m) return; const t = a.currentTime; to(m.g.gain, 1, t + .12, .01); to(m.lp.frequency, 20000, t + .12, .01); if (m.pan) to(m.pan.pan, 0, t + .12, .01); };
  function airWhoosh(sec, vol = 1) { const a = airCtx(); if (!a) return; airNoise(true); const t = a.currentTime, g = a.createGain(), f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; const s = NativeSrc(a); s.buffer = AIR.pink; s.loop = true; s.connect(f).connect(g).connect(AIR.n.bus); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.26 * vol, t + sec * .3); g.gain.linearRampToValueAtTime(.16 * vol, t + sec * .6); g.gain.linearRampToValueAtTime(0, t + sec); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + sec * .45); f.frequency.exponentialRampToValueAtTime(260, t + sec); s.start(); s.stop(t + sec + .05); AIR.wh = { a, g, s, end: t + sec }; }
  function airWhooshOff() { const w = AIR.wh; AIR.wh = null; if (!w || w.a.currentTime >= w.end) return; const t = w.a.currentTime, g = w.g.gain; try { const v = g.value; g.cancelScheduledValues(0); g.setValueAtTime(v, t); g.setTargetAtTime(0, t, .06); w.s.stop(t + .4); } catch (_) {} }

  // ── 停穩：換播放器接手 ──
  function airArrive(c) {
    clearTimeout(AIR.mt); clearTimeout(radioT); FLY.atT = performance.now(); AIR.dead = 0; if (!state.audioOn) { radioNext(RADIO_MUTE_MS); return; } if (playing === c && liveFor(c)) return; if (playing) { stopPreview(); if (AIR.a) airReset(AIR.a); }
    if (mute(c)) { setNowPlaying(false, '這張沒有試聽'); AIR.dead = 1; radioNext(RADIO_SKIP_MS); return; } AIR.said = null;
    // 前幾秒在唱了：停滿一秒半才去抓整首（看一眼就走的不花那 1 MB；慢網路抓整首要好幾秒，就不等了）；前幾秒還在路上：先等它，不要讓整首跟它搶頻寬
    const go = () => { const n = performance.now() - FLY.atT, w = !canSound() ? 40 : AIR.vo.has(c.i) || c.clip ? (AIR.slow ? 250 : 1500) : n < 200 || (n < 2600 && AIR.load.has(c.i)) ? 0 : 40; AIR.mt = setTimeout(w ? () => airMain(c) : go, w || 50); }; go();
  }
  // 要等 AudioContext 真的跑起來才叫播放器（不然它會退到 <audio>，接不上前面那幾秒）；手機喚醒聲音有時要一兩秒。
  // 例外：剛進頁還沒碰過畫面的那一次——從 IG 點連結進來時 AudioContext 不准、<audio> 卻常常是准的，讓播放器自己試；被拒才請人點一下
  async function airMain(c) {
    const P = cfg.player; if (!P || !state.audioOn || !state.visible || FLY.at !== c || playing === c) return; const tok = ++AIR.tok; let a = null;
    if (!unlocked) { for (let i = 0; i < 24 && !canSound() && tok === AIR.tok; i++) await wait(50); if (tok !== AIR.tok || FLY.at !== c || playing === c) return; if (!canSound() && AIR.ever) { npBlocked = true; setNowPlaying(false, '點一下開聲音'); return; } } try { a = P.audioContext?.(); } catch (_) {}
    for (let i = 0; unlocked && a && i < 60 && a.state !== 'running' && tok === AIR.tok && FLY.at === c; i++) await wait(50); for (let i = 0; i < 40 && c.row === undefined && FLY.at === c; i++) await wait(50); if (tok !== AIR.tok || FLY.at !== c || !state.visible || !state.audioOn || playing === c) return;
    AIR.ever = true; if (AIR.a) airReset(AIR.a); playPreview(); settleCover(c);
  }
  // 播放器真的起播的那一刻：從路過時唱到的地方接下去，路過那條線同時淡出（播放器自己有 1.5 秒淡入，兩邊加起來音量不變）
  function airHand(a, s) {
    const c = playing || (FLY.away && backFrom) || null, v = c && AIR.vo.get(c.i); RIG.src = s; RIG.c = c; clearTimeout(RIG.end); if (!v || v.a !== a) return null; const L = v.s.buffer, lag = airLag(L, s.buffer), t = a.currentTime + .03, off = Math.max(0, (t - v.t0) % L.duration + lag), g = v.g.gain;
    AIR.vo.delete(c.i); try { const now = g.value; g.cancelScheduledValues(t); g.setValueAtTime(now, t); g.linearRampToValueAtTime(0, t + 1.5); v.s.stop(t + 1.55); } catch (_) {}
    RIG.end = setTimeout(() => { if (RIG.src === s && liveFor(c)) cfg.player.stop({ fade: true }); }, Math.max(0, s.buffer.duration - off - 1.7) * 1000); return [t, off];
  }
  // 兩邊解出來的起點差多少：Safari 會照檔頭去掉開頭那段空白（每首不一樣長），片段那邊去不掉。拿同一段比對，每首各量一次（幾毫秒）；對不出來就當沒差
  const dotE = (p, i0, q, j0, n, s, R) => { let a = 0, e = 0; for (let i = 0, u = i0, v = j0; i < n; i++, u += s, v += s) { const b = q[v]; a += p[u] * b; e += b * b; } R[0] = a; R[1] = e; }, LR = new Float64Array(2);
  function airLag(x, y) {
    const A0 = x.getChannelData(0), A1 = x.numberOfChannels > 1 ? x.getChannelData(1) : null, A = A1 ? Float32Array.from({ length: Math.min(A0.length, Math.round(x.sampleRate * .9) + 8800) }, (_, i) => (A0[i] + A1[i]) / 2) : A0, B0 = y.getChannelData(0), B1 = y.numberOfChannels > 1 ? y.getChannelData(1) : B0, r = y.sampleRate / x.sampleRate, i0 = Math.round(x.sampleRate * .9), n = 1200, st = 7, M = 4200, Y = new Float32Array(n * st + 2 * M);
    for (let i = 0; i < Y.length; i++) { const f = (i0 - M + i) * r, k = f | 0, u = f - k; Y[i] = ((B0[k] + B1[k]) * (1 - u) + (B0[k + 1] + B1[k + 1]) * u) / 2; }
    let ea = 0, bi = 0, bv = -1; for (let i = 0; i < n; i++) ea += A[i0 + i * st] ** 2; const cor = L => { dotE(A, i0, Y, M + L, n, st, LR); return LR[0] / Math.sqrt(ea * LR[1] || 1); };
    // 先用每 8 格合一的粗版找出最像的 6 個位置，再回原版在附近細找（跟整段硬掃結果一樣，快五倍）
    const K = 8, W = 600, C = [], ds = (S, o, c) => { const d = new Float32Array(c); for (let i = 0; i < c; i++) { let s = 0; for (let k = 0; k < K; k++) s += S[o + i * K + k]; d[i] = s; } return d; }, p0 = ds(A, i0, W), q0 = ds(Y, 0, W + 2 * M / K);
    for (let L = 0; L < 2 * M / K; L++) { dotE(p0, 0, q0, L, W, 1, LR); C.push([LR[0] / Math.sqrt(LR[1] || 1), L * K - M]); } C.sort((a, b) => b[0] - a[0]);
    for (const [, c] of C.slice(0, 6)) for (let L = c - 9; L <= c + 9; L++) if (Math.abs(L) < M) { const v = cor(L); if (v > bv) { bv = v; bi = L; } } AIR.cor = +bv.toFixed(3); AIR.lag = bv > .75 ? bi : 0; return AIR.lag / x.sampleRate;
  }
  // 離開畫面、關喇叭：路過的聲音跟雜訊全收掉。keep＝中間那首交給專輯頁繼續唱，音量音色回到原樣；
  // hold＝剛停穩就翻開、整首還沒接上的那張：前幾秒留著唱，專輯頁的試聽起播時從同一個位置接下去（airHand），十五秒還沒接上或被按停就收掉
  const airHush = c => { const v = c && AIR.vo.get(c.i); if (v) airKill(v, .5); };
  function airPark(keep, hold) {
    tuneQuiet(); airWhooshOff(); clearTimeout(AIR.mt); clearTimeout(AIR.ht); if (hold) AIR.ht = setTimeout(() => { if (FLY.away) airHush(hold); }, 15000); AIR.tok++; for (const j of AIR.load.values()) j.ac?.abort(); AIR.load.clear(); for (const v of [...AIR.vo.values()]) if (v.c !== hold) airKill(v, .25);
    const a = AIR.a; if (a) { const t = a.currentTime; to(AIR.n.ng.gain, 0, t, .05); to(AIR.n.wg.gain, 0, t, .05); airNoise(false); airReset(a); } if (!keep) clearTimeout(RIG.end);
  }
  // 換到下一張時很輕的一格聲，像收音機的刻度
  let passT = 0;
  function sfxLock() { const a = state.audioOn && airCtx(); if (!a) return; const t = a.currentTime; [[0, 1180], [.07, 1770]].forEach(([d, f]) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.02, t + d + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d + .055); o.connect(g).connect(AIR.n.bus); o.start(t + d); o.stop(t + d + .06); }); }
  function sfxPass() { const now = performance.now(), a = airCtx(); if (!a || now - passT < 60) return; passT = now; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = 900; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.012, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + .02); o.connect(g).connect(AIR.n.bus); o.start(t); o.stop(t + .03); }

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
  // 分數表有平台（好幾格同一個分數）：照著走，亮點會停好幾格再跳一步，飛的時候整片星也跟著抖。這張表把平台拉成斜的，只給鏡頭與亮點用
  const RS = {}; const rawS = (k, p) => { let t = RS[k]; if (!t) { const b = BR[k], X = [], V = []; for (let i = 0; i <= 100;) { let j = i; while (j < 100 && b[j + 1] === b[i]) j++; X.push(i === 0 ? 0 : j === 100 ? 100 : (i + j) / 2); V.push(b[i]); i = j + 1; } t = RS[k] = new Float32Array(1002); for (let n = 0, m = 0; n <= 1000; n++) { while (m < X.length - 2 && X[m + 1] < n / 10) m++; t[n] = X.length > 1 ? mixv(V[m], V[m + 1], clamp((n / 10 - X[m]) / Math.max(.001, X[m + 1] - X[m]), 0, 1)) : V[0]; } t[1001] = t[1000]; } const q = clamp(p, 0, 100) * 10, i = q | 0; return mixv(t[i], t[i + 1], q - i); };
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
    computePass();
  }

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
.tune-hbtn{width:24px;padding:2px;justify-content:center}
.tune-hbtn svg{display:block}.tune-hbtn .f{fill:#e9e2c8}.tune-hbtn .s{fill:#5ee6f0}.tune-hbtn .k{fill:#0b0c10}
.tune-hbtn[aria-pressed="false"] .f{fill:#8d9478}.tune-hbtn[aria-pressed="false"] .s{fill:#2b2f2a}
/* 只看我的唱片櫃（v5 第六項第一期）：唱片架＋三片唱片；開著唱片金色，讀唱片櫃中唱片閃 */
.tune-mine .m{fill:#ffd166}.tune-mine[aria-pressed="false"] .m{fill:#4a4f44}@keyframes tuneBlink{50%{opacity:.15}}
.tune-mine.busy .m{fill:#ffd166;animation:tuneBlink .9s steps(2) infinite}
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
/* ══ 在星圖裡飛 ══════════════════════════════════════════════
   字：俐方體 11 號（台灣字形的像素字，SIL OFL，tune/cubic11/）。封面是真的圖，浮在 three.js 星點前面，同一套透視（見 flyPaint／flyCam） */
@font-face{font-family:'Cubic 11';src:url(${BASE}tune/cubic11/Cubic_11.woff2) format('woff2');font-display:swap}
@font-face{font-family:'Dip Px';src:url(${BASE}tune/cubic11/dip-px.woff2?v=2) format('woff2');font-display:swap}      /* 俐方體沒有的符號與重音字母（scripts/build-px-font.py） */
@font-face{font-family:'Dip Px';src:url(${BASE}tune/cubic11/dip-px-kr.woff2) format('woff2');font-display:swap;unicode-range:U+3131-3163,U+AC00-D7A3}
.tune-app{--pix:'Cubic 11','Dip Px','Space Mono',monospace;letter-spacing:0}
.tune-stage{container-type:size;contain:strict}
.tune-hud{flex-direction:row;max-width:none;top:8px;left:8px;gap:4px}
.tune-readout{height:24px;box-sizing:border-box;padding:0 6px;background:rgba(6,6,9,.72)}.tune-readout b{text-shadow:none;min-width:0;width:3em;height:1.3em;contain:strict;overflow:hidden}.tune-readout span:first-child b{width:2.4em}
.tune-spk,.tune-back{background:rgba(6,6,9,.72)}
.tune-hud .tune-spk,.tune-hud .tune-back{position:relative}.tune-hud .tune-spk::after,.tune-hud .tune-back::after{content:"";position:absolute;inset:-9px -3px}
.tune-map .r{fill:#8d9478}.tune-map .d{fill:#e9e2c8}.tune-map .y{fill:#ffd166}.tune-map[aria-pressed="true"]{border-color:#ffd166}
.tune-stage canvas.tune-gl{position:absolute;inset:0}
.fly-lay{contain:strict;position:absolute;inset:0;z-index:2;overflow:hidden;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;--b:118px}
.fly-lay:active{cursor:grabbing}
.fly-n{position:absolute;left:calc(var(--b) / -2);top:calc(var(--b) / -2);width:var(--b);height:var(--b);background:#0d0f13;will-change:transform,opacity;contain:layout style}
.fly-n::before{content:"";position:absolute;inset:-3px;background:var(--cc)}
.fly-n img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;animation:flyIn .22s steps(4) both}
@keyframes flyIn{from{opacity:0}}
.fly-n.has .ph{display:none}.fly-n.has img{animation:none}.fly-lay.fast .ph{color:transparent}
.fly-n .ph{position:absolute;inset:0;padding:8%;background:#0d0f13;color:var(--cc);font-family:var(--pix);font-size:calc(var(--b) * .12);line-height:1.25;overflow:hidden;overflow-wrap:anywhere}
.fly-n .sh{position:absolute;inset:-3px;background:#060609;opacity:.5}
.fly-n.f::before{background:#e9e2c8}
.fly-w{position:absolute;left:0;top:0;z-index:3;box-sizing:border-box;padding:1px;background:var(--cc);will-change:transform,opacity;pointer-events:none}.fly-w img{display:block;width:100%;height:100%;object-fit:cover}
.fly-lay.lift .fly-n.f,.fly-lay.lift .fly-fr,.fly-lay.lift .fly-aim,.fly-lay.lift .fly-box{visibility:hidden}
.fly-aim,.fly-box{position:absolute;left:0;top:0;z-index:960;pointer-events:none;opacity:0;will-change:transform}
.fly-aim svg{position:absolute;left:-11px;top:-11px;width:22px;height:22px}.fly-aim .a{fill:var(--cc)}.fly-aim .w{fill:#fff}
.fly-aim u{position:absolute;left:-1px;bottom:13px;width:2px;height:1px;transform-origin:50% 100%;background:var(--cc)}
.fly-box{color:#ffd166}.fly-box.lk{color:#fff}
.fly-box i{filter:drop-shadow(1px 1px 0 #060609) drop-shadow(-1px -1px 0 #060609);position:absolute;width:9px;height:9px;box-sizing:border-box;border:0 solid currentColor}
.fly-box i{left:0;top:0;will-change:transform}.fly-box i:nth-child(1){border-width:2px 0 0 2px}.fly-box i:nth-child(2){border-width:2px 2px 0 0}.fly-box i:nth-child(3){border-width:0 0 2px 2px}.fly-box i:nth-child(4){border-width:0 2px 2px 0}
@media (prefers-reduced-motion:no-preference){.fly-aim.on .a{animation:aimT .28s steps(1) infinite}}
@keyframes aimT{50%{opacity:.45}}
.fly-fr{position:absolute;left:0;top:0;width:var(--b);height:var(--b);transform-origin:0 0;z-index:950;pointer-events:none;opacity:0;will-change:transform}
.tune-stage .fly-fr canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;opacity:0}
.fly-plate{position:absolute;left:50%;z-index:4;width:min(372px,96cqw);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:3px;pointer-events:none;text-align:center;font-family:var(--pix);opacity:0;transition:opacity .16s}
.fly-plate.by{opacity:1}.tune-stage.over .fly-plate{transition:none}
.fly-plate.out p{display:none}.fly-plate.out b,.fly-plate.out .s{background:none;text-shadow:1px 0 #060609,-1px 0 #060609,0 1px #060609,0 -1px #060609,1px 1px #060609,-1px -1px #060609,1px -1px #060609,-1px 1px #060609}
.fly-plate b,.fly-plate .s,.fly-plate .m,.fly-plate p{margin:0;max-width:100%;background:#060609;padding:1px 6px;font-weight:400}
.fly-plate b{font-size:20px;line-height:22px;color:#fff3c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fly-plate .s{font-size:12px;line-height:14px;color:var(--cc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fly-plate .s i{font-style:normal;color:#8d9478}.fly-plate .s em{font-style:normal;color:#e9e2c8}
.fly-plate p{margin-top:3px;font-size:16px;line-height:20px;color:#f1ebd6;min-height:20px;text-wrap:balance;opacity:0;font-family:var(--read,var(--pix))}
.fly-plate.on p{opacity:1}.fly-plate p{background:none}.fly-plate p span{background:#060609;padding:2px 0;box-shadow:6px 0 #060609,-6px 0 #060609;-webkit-box-decoration-break:clone;box-decoration-break:clone}.fly-plate p:empty,.tune-stage .tune-hint:empty{visibility:hidden}.fly-plate p u{visibility:hidden;text-decoration:none}.fly-plate p i{position:absolute;width:8px;height:16px;margin:2px 0 0 1px;background:#ffd166}
@media (min-resolution:1.9dppx) and (max-resolution:2.1dppx){.fly-plate b{font-size:18px}}
@container (max-height:262px){.fly-plate b{font-size:16px;line-height:18px}.fly-plate p{margin-top:0}}
.fly-ed{position:absolute;z-index:3;font-family:var(--pix);font-size:24px;line-height:1;color:var(--cc);background:#060609;padding:3px;opacity:0;pointer-events:none;transition:opacity .2s}
.fly-ed.on{opacity:1}
.fly-ed[data-k="l"]{left:8px;top:41.5%;margin-top:-15px}.fly-ed[data-k="r"]{right:8px;top:41.5%;margin-top:-15px}.fly-ed[data-k="u"]{left:50%;top:38px;margin-left:-15px}.fly-ed[data-k="d"]{left:50%;bottom:8px;margin-left:-15px}.fly-ed[data-k="f"]{right:8px;top:38px}.fly-ed[data-k="b"]{left:8px;bottom:8px}
.fly-hist{position:absolute;z-index:6;right:8px;top:8px;display:flex;flex-direction:row-reverse;align-items:flex-start;gap:4px}
.fly-hist button{width:30px;height:30px;padding:0;border:2px solid var(--cc);background:#0d0f13;cursor:pointer;display:block;overflow:hidden}
.fly-hist button:nth-child(2){opacity:.8}.fly-hist button:nth-child(3){opacity:.6}
.fly-hist img{display:block;width:100%;height:100%;object-fit:cover}
@container (max-width:349px){.fly-hist button:nth-child(3){display:none}}
.tune-stage .tune-hint{left:50%;top:38px;bottom:auto;transform:translateX(-50%);z-index:4;font-size:12px;letter-spacing:0;color:#ffd166;background:#060609;padding:1px 6px;white-space:nowrap;max-width:96cqw;overflow:hidden;text-overflow:ellipsis}
.tune-stage.over .fly-lay{cursor:grab}
.tune-stage.over .tune-hint{top:auto;bottom:8px}
/* iOS 內建瀏覽器防誤關（見 inappLock）：主機畫面上方墊一段，頁面捲到這段下面就不在頂端 */
html.tune-inapp-lock body{padding-top:120px}
/* 頻率選歌開著時，頁面底色跟面板同色（不再露出白邊） */
#tuneModal.open.tune-bg,body.tune-bg{background:#2c3037}
`;
  const SPK = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" width="20" height="20"><path class="b" d="M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5z"/><path class="w" d="M8 4h1v4H8zM10 2h1v1h-1zM10 9h1v1h-1zM11 3h1v6h-1z"/><path class="o" d="M8 3h1v1H8zM9 4h1v1H9zM10 5h1v2h-1zM9 7h1v1H9zM8 8h1v1H8zM11 3h1v1h-1zM11 8h1v1h-1zM10 4h1v1h-1zM10 7h1v1h-1z"/></svg>';

  // 全圖：方框裡幾顆星，黃的是你
  const MAP = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" width="18" height="18"><path class="r" d="M1 1h3v1H2v2H1zM8 1h3v3h-1V2H8zM1 8h1v2h2v1H1zM10 8h1v3H8v-1h2z"/><path class="d" d="M4 3h1v1H4zM8 4h1v1H8zM3 6h1v1H3zM5 8h1v1H5zM8 8h1v1H8z"/><path class="y" d="M5 5h2v2H5z"/></svg>';
  // 唱片架：兩側板＋底板，裡面立著三片唱片（最後一片斜靠）
  const SHELF = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" width="18" height="18"><path class="f" d="M1 1h1v10H1zM10 1h1v10h-1zM1 10h10v1H1z"/><path class="m" d="M3 3h1v7H3zM5 2h1v8H5zM7 5h1v5H7zM8 3h1v2H8z"/></svg>';
  function html() {
    return `
<div class="tune-app" id="tuneApp">
  <div class="tune-stage" id="tuneStage"><canvas class="tune-gl" id="tuneGl"></canvas>
    <div class="fly-lay" id="flyLay"><div class="fly-fr" id="flyFr"><canvas width="40" height="40"></canvas></div><div class="fly-box" id="flyBox"><i></i><i></i><i></i><i></i></div><div class="fly-aim" id="flyAim"><u></u><svg viewBox="0 0 11 11" shape-rendering="crispEdges"><path fill="#060609" d="M3 2h5v1h1v5H8v1H3V8H2V3h1z"/><path class="a" d="M5 0h1v3H5zM5 8h1v3H5zM0 5h3v1H0zM8 5h3v1H8z"/><path class="w" d="M4 3h3v1h1v3H7v1H4V7H3V4h1z"/></svg></div></div>
    ${[['l', '靜', AX.x], ['r', '躁', AX.x], ['u', '輕', AX.y], ['d', '重', AX.y], ['f', '冷', AX.cold], ['b', '暖', AX.z]].map(([k, t, c]) => `<i class="fly-ed" data-k="${k}" style="--cc:${c};font-style:normal">${t}</i>`).join('')}
    <div class="fly-plate" id="flyPlate" aria-live="polite"><b></b><span class="s"></span><p></p></div>
    <div class="fly-hist" id="flyHist"></div>
    <div class="tune-hud">
      <div class="tune-readout" id="tuneReadout" title="能量 / 質地 / 溫度"><span style="--c:${AX.x}"><b>-.--</b></span><span style="--c:${AX.y}"><b>-.--</b></span><span style="--c:${AX.z}"><b>-.--</b></span></div>
      <button class="tune-spk" id="tuneSpk" type="button" aria-pressed="true" aria-label="聲音">${SPK}</button>
      <button class="tune-spk tune-hbtn tune-map" id="tuneMap" type="button" aria-pressed="false" aria-label="看整張星圖" title="看整張星圖">${MAP}</button>
      <button class="tune-spk tune-hbtn tune-mine" id="tuneMineBtn" type="button" aria-pressed="false" aria-label="只看我的唱片櫃" title="只看我的唱片櫃">${SHELF}</button>
      <button class="tune-back" id="tuneBack" type="button" aria-label="回歌荒救星" title="歌荒救星">↩</button>
    </div>
    <div class="tune-hint is-tucked" id="tuneHint" role="status"></div>
    <div class="tune-sugg" id="tuneSugg" role="listbox" aria-label="搜尋結果" hidden></div>
    <div class="tune-msg" id="tuneMsg">載入中…</div>
  </div>
  <div class="tune-panel"><div class="tune-console" id="tuneConsole">
    <span class="abs tune-search-plate">搜尋<small>/ SEARCH</small></span>
    <input class="abs tune-search-in" id="tuneSearch" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="藝人或專輯" aria-label="搜尋專輯" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="tuneSugg">
    <button class="abs tune-search-go" id="tuneSearchGo" type="button" aria-label="搜尋"></button>
    <div class="tune-drum" id="tuneDx" style="--w:${AX.x}"><div class="strip"><span>靜</span><span>躁</span></div></div>
    <div class="tune-drum" id="tuneDy" style="--w:${AX.y}"><div class="strip"><span>輕</span><span>重</span></div></div>
    <div class="tune-drum" id="tuneDz"><div class="strip"><span style="color:${AX.cold}">冷</span><span style="color:${AX.z}">暖</span></div></div>
    <div class="tune-drum wide" id="tuneDcell"><div class="strip" id="tuneCellStrip"></div></div>
    <span class="abs tune-swlab top on" id="tuneSwTop">SCAN</span><span class="abs tune-swlab bot" id="tuneSwBot">RADIO</span>
    <i class="abs tune-lever" id="tuneLever" data-pos="up"></i>
    <button class="abs tune-sw" id="tuneMode" type="button" aria-label="SCAN 自己飛／RADIO 電台：播完自動飛到旁邊下一張" aria-pressed="false"></button>
    <i class="abs tune-led top on" id="tuneLedTop"></i><i class="abs tune-led bot" id="tuneLedBot"></i>
    <button class="abs tune-key tune-draw" id="tuneDraw" type="button" aria-label="就這張" title="就這張" disabled></button>
    <button class="abs tune-key tune-rand" id="tuneRand" type="button" aria-label="飛去遠處隨便一張" title="飛去遠處隨便一張（只挑符合篩選的）"></button>
    <span class="abs tune-fplate" data-k="genre">類別<small>GENRE</small></span>
    <span class="abs tune-fplate" data-k="sub">子類別<small>STYLE</small></span>
    <span class="abs tune-fplate" data-k="grade">等級<small>LEVEL</small></span>
    <i class="abs tune-fled" data-k="genre"></i><i class="abs tune-fled" data-k="sub"></i><i class="abs tune-fled" data-k="grade"></i>
    <div class="abs tune-flt" data-k="genre" role="spinbutton" tabindex="0" aria-label="類別篩選"><div class="fdrum"><div class="strip"></div></div></div>
    <div class="abs tune-flt" data-k="sub" role="spinbutton" tabindex="0" aria-label="子類別篩選"><div class="fdrum"><div class="strip"></div></div></div>
    <div class="abs tune-flt" data-k="grade" role="spinbutton" tabindex="0" aria-label="等級篩選"><div class="fdrum"><div class="strip"></div></div></div>
    <div class="abs tune-lcd" id="tuneLcd" role="status" aria-label="符合張數">${'<div class="tune-odo"><div class="strip"></div></div>'.repeat(5)}</div>
    <button class="abs tune-key tune-all" id="tuneAll" type="button" aria-label="篩選全部重設">全部<small>RESET</small></button>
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
  // ── 星圖（three.js）：同一批星點、兩種排法——人在裡面時照轉輪的百分位排（跟封面同一個位置），退到外面就換回原始分數的自然分布，
  //    也就是前一版那片星雲（方向、方框、六面格線、三片定位面、光暈、星點的大小與亮度都照前一版）──
  let world = null, trail = null, hotAt = null, starU = 1;
  function buildScene() {
    const THREE = global.THREE; if (!THREE) return false; const stage = el.stage;
    renderer = new THREE.WebGLRenderer({ canvas: el.gl, antialias: true, alpha: false }); renderer.setPixelRatio(Math.min(2, global.devicePixelRatio || 1)); renderer.setClearColor(0x060609, 1);
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(42, 1, .01, 100);
    const NG = CARDS.length, pos = new Float32Array(NG * 3), gal = new Float32Array(NG * 3), tmp = new THREE.Color(); col = new Float32Array(NG * 3); base = new Float32Array(NG * 3);
    for (let i = 0; i < NG; i++) { const c = CARDS[i], g = S3(c); tmp.set(CELL_COLOR[c.cell]); base.set([tmp.r, tmp.g, tmp.b], i * 3); pos.set([(c.px - 50) / 50, (50 - c.py) / 50, (c.pz - 50) / 50], i * 3); gal.set(g, i * 3); }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('gal', new THREE.BufferAttribute(gal, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    sizeAttr = new Float32Array(NG); geo.setAttribute('psize', new THREE.BufferAttribute(sizeAttr, 1)); hotAt = new Float32Array(NG).fill(-99); geo.setAttribute('hot', new THREE.BufferAttribute(hotAt, 1));
    const U = { uScale: { value: 1 }, uG: { value: 0 }, uNear: { value: .13 }, uT: { value: 0 }, uFar: { value: new THREE.Vector2(2, 3.6) }, uFold: { value: new THREE.Vector3(.72, .9, .1) }, uMe: { value: new THREE.Vector3() }, uGm: { value: new THREE.Vector3() }, uDim: { value: 1 } };
    // 停在裡面時的背景：遠的星照自然分布，前後兩半都收進眼前（uFold）、放大放亮一點（uFar），看得出自己在星雲的哪一區
    // hot：剛剛轉過的時間，那幾顆亮起來再慢慢暗回去
    pmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: U,
      vertexShader: `attribute float psize;attribute vec3 color;attribute vec3 gal;attribute float hot;varying vec3 vC;uniform float uScale;uniform float uG;uniform float uNear;uniform float uT;uniform vec2 uFar;uniform vec3 uFold;uniform vec3 uMe;uniform vec3 uGm;uniform float uDim;
void main(){vec3 dg=gal-uGm;vec3 inn=mix(position,uMe+vec3(dg.xy*uFold.x,-abs(dg.z)*uFold.y-uFold.z),smoothstep(uNear*2.5,uNear*7.0,distance(position,uMe)));vec4 mv=modelViewMatrix*vec4(mix(inn,gal,uG),1.0);float d=max(-mv.z,0.0001);
float f=smoothstep(uNear*0.3,uNear*0.8,d)*(uFar.x+(1.5-uFar.x)*smoothstep(uNear*9.0,uNear*1.5,d));float h=exp(-max(uT-hot,0.0)*1.5)*uG;vC=(color*mix(f,1.0,uG)*(1.0+1.9*h)+h*h*0.16)*uDim;
gl_PointSize=clamp((psize+6.0*h)*uScale*mix(uNear*0.36,1.0,uG)/d,mix(uFar.y,1.6,uG),90.0);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: 'varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;float r=length(d);if(r>.5)discard;gl_FragColor=vec4(vC,smoothstep(.5,.15,r));}' });
    const pts = new THREE.Points(geo, pmat); pts.frustumCulled = false; scene.add(pts);
    // 退到外面才看得到的東西：方框、格線、三軸的字、定位面
    world = new THREE.Group(); scene.add(world);
    world.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2)), new THREE.LineBasicMaterial({ color: 0x8a7a55, transparent: true, opacity: .22 })));
    const ax = (hex, a, b) => world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]), new THREE.LineBasicMaterial({ color: new THREE.Color(hex), transparent: true, opacity: .32 })));
    ax(AX.x, [-1.18, 0, 0], [1.18, 0, 0]); ax(AX.y, [0, -1.18, 0], [0, 1.18, 0]); ax(AX.z, [0, 0, -1.18], [0, 0, 1.18]);
    const grid = (hex, o) => { const g = new THREE.GridHelper(2, 10, hex, hex); g.material.transparent = true; g.material.opacity = o; g.material.depthWrite = false; return g; };
    const face = (rx, rz, p) => { const g = grid(0x8a7a55, .16); g.rotation.x = rx; g.rotation.z = rz; g.position.set(...p); world.add(g); };
    for (const s of [-1, 1]) { face(0, 0, [0, s, 0]); face(Math.PI / 2, 0, [0, 0, s]); face(0, Math.PI / 2, [s, 0, 0]); }
    const label = (txt, color, p) => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), put = () => { g.clearRect(0, 0, 96, 96); g.font = "72px 'Cubic 11','PingFang TC','Microsoft JhengHei',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(txt, 48, 50); };
      put(); const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.magFilter = THREE.NearestFilter; try { document.fonts?.load("72px 'Cubic 11'", txt).then(() => { put(); t.needsUpdate = true; }).catch(() => {}); } catch (_) {} const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(.26, .26, 1); s.renderOrder = 10; s.position.set(...p); s.userData.lab = true; world.add(s); };
    label('靜', AX.x, [-1.3, 0, 0]); label('躁', AX.x, [1.3, 0, 0]); label('輕', AX.y, [0, .94, 0]); label('重', AX.y, [0, -.94, 0]); label('冷', AX.cold, [0, 0, -1.3]); label('暖', AX.z, [0, 0, 1.3]);   // 輕、重往內收一點：不躲在按鈕列跟盤名後面
    const plane = hex => { const c = new THREE.Color(hex), g = new THREE.Group(), r = grid(c.getHex(), .3); r.rotation.x = Math.PI / 2; g.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false })), new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2, 2)), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: .55 })), r); world.add(g); return g; };
    PX = plane(AX.x); PX.rotation.y = Math.PI / 2; PY = plane(AX.y); PY.rotation.x = Math.PI / 2; PZ = plane(AX.z);
    // 走過的路：一張一張連起來，退到外面就看得到
    { const n = 300, g = new THREE.BufferGeometry(); for (const k of ['position', 'gal']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('age', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setDrawRange(0, 0);
      trail = new THREE.Line(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { uG: U.uG }, vertexShader: 'attribute vec3 gal;attribute float age;varying float vA;uniform float uG;void main(){vA=age;gl_Position=projectionMatrix*modelViewMatrix*vec4(mix(position,gal,uG),1.0);}', fragmentShader: 'varying float vA;uniform float uG;void main(){gl_FragColor=vec4(1.0,.82,.4,(.12+.7*vA)*(.35+.65*uG));}' })); trail.frustumCulled = false; trail.renderOrder = 5; scene.add(trail); }
    // 命中的光暈（照前一版）：退到外面時亮在定位點後面
    { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,220,150,.9)'); r.addColorStop(.4, 'rgba(255,200,120,.25)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, color: 0xffffff })); marker.scale.set(0, 0, 1); marker.renderOrder = 4; scene.add(marker); }
    // 訂位的三條軸線：從亮點往能量、質地、溫度三個方向拉到方框的邊，轉哪一顆、哪一條就亮
    for (const k of AXES) { const m = new THREE.Mesh(new THREE.BoxGeometry(k === 'x' ? 2 : .012, k === 'y' ? 2 : .012, k === 'z' ? 2 : .012), new THREE.MeshBasicMaterial({ color: new THREE.Color(AX[k]), transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); m.renderOrder = 6; m.visible = false; m.lv = 0; scene.add(m); AIM.ax[k] = m; }
    // 亮點走過的地方留下方形光點，一顆一顆暗掉
    { const n = AIM.n, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('born', new THREE.BufferAttribute(new Float32Array(n).fill(-99), 1));
      AIM.dots = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uP: { value: 1 }, uA: { value: 0 } }, vertexShader: 'attribute float born;uniform float uT;uniform float uP;varying float vA;void main(){float a=clamp(1.0-(uT-born)/1.3,0.0,1.0);vA=a;gl_Position=a>0.0?projectionMatrix*modelViewMatrix*vec4(position,1.0):vec4(2.0,2.0,2.0,1.0);gl_PointSize=uP*(1.5+3.0*a);}', fragmentShader: 'varying float vA;uniform float uA;void main(){gl_FragColor=vec4(1.0,.88,.55,floor(vA*5.0+.5)/5.0*.7*uA);}' })); AIM.dots.frustumCulled = false; AIM.dots.renderOrder = 7; AIM.dots.visible = false; scene.add(AIM.dots); }
    // 衝進去時的星軌（2026-12-23 店主：「很像星際大戰做時空跳躍的樣子」）：一根一根的星，從目的地往四周拉長
    { const n = WARP.n, P = new Float32Array(n * 12), A = new Float32Array(n * 16), E = new Float32Array(n * 8), C = new Float32Array(n * 12), I = new Uint16Array(n * 6); let h = 7; const R = () => (h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9 | 0, ((h >>> 0) % 100003) / 100003);
      for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, r = .1 + Math.pow(R(), .8) * 1.5, z = R(), w = .55 + R() * R() * 1.1; for (let j = 0; j < 4; j++) { A.set([a, r, z, w], (i * 4 + j) * 4); E.set([j >> 1, j & 1 ? 1 : -1], (i * 4 + j) * 2); } I.set([0, 1, 2, 1, 3, 2].map(v => v + i * 4), i * 6); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 4)); g.setAttribute('e', new THREE.BufferAttribute(E, 2)); g.setAttribute('c', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
      WARP.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Vector2() }, uV: { value: new THREE.Vector2(1, 1) }, uS: { value: 0 }, uL: { value: 0 }, uA: { value: 0 }, uB: { value: 0 } },
        vertexShader: `uniform float uB;attribute vec4 a;attribute vec2 e;attribute vec3 c;uniform vec2 uC;uniform vec2 uV;uniform float uS;uniform float uL;uniform float uA;varying vec4 vC;
void main(){float D=6.0,z=mod(a.z*D-uS,D)+.1,zt=z+uL;vec2 d=vec2(cos(a.x),sin(a.x));float F=length(uV)*.62,ph=a.y*F/z,pt=a.y*F/zt;ph=min(ph,F*4.0);
float w=a.w*(.4+.5*clamp(.8/z,0.0,1.6));vec2 q=d*mix(pt-w,ph+w,e.x)+vec2(-d.y,d.x)*e.y*w*mix(.45,1.0,e.x);
vC=vec4(c,uA*smoothstep(D,D*.55,z)*mix(.12,1.0,mix(e.x,1.0-e.x,uB)));gl_Position=vec4(uC+q/uV,0.0,1.0);}`,
        fragmentShader: 'varying vec4 vC;void main(){gl_FragColor=vC;}' })); WARP.m.frustumCulled = false; WARP.m.renderOrder = 8; WARP.m.visible = false; scene.add(WARP.m); }
    renderer.compile(scene, camera);
    const resize = () => { const r = stage.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; starU = r.height * renderer.getPixelRatio() / 160; U.uScale.value = starU * (SKY?.grow || 1); U.uFar.value.y = 1.8 * renderer.getPixelRatio(); };
    new ResizeObserver(resize).observe(stage); resize(); THREE_OK = true; recolor(); return true;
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
  function dimStar(i) { const out = !passes(i), k = out ? 0.06 : FLY.heard.has(i) ? 1 : (mineOn() ? 0.7 : 0.45) * (CARDS[i].conf === 0 ? 0.7 : 1);
    col[i * 3] = base[i * 3] * k; col[i * 3 + 1] = base[i * 3 + 1] * k; col[i * 3 + 2] = base[i * 3 + 2] * k; sizeAttr[i] = out ? 2.2 : FLY.heard.has(i) ? 6 : 3.2; }
  function recolor() { if (!THREE_OK) return; for (let i = 0; i < CARDS.length; i++) if (i !== litIdx) dimStar(i); geo.attributes.color.needsUpdate = true; geo.attributes.psize.needsUpdate = true; }
  // 借星圖的玩法用：只亮這幾張（mask 是 null＝全部亮）。打散順序一批一批換，像一陣風吹過去，不是整片一起閃
  let skyOrd = null, skyTok = 0;
  function skyOnly(mask, n, ms = 620) {
    if (!SKY) return; SKY.mask = mask; SKY.n = n; computePass(); if (!FLY.ok) return; flyMask(); if (!THREE_OK) return;
    if (!skyOrd) { skyOrd = new Uint32Array(CARDS.length); for (let i = 0; i < skyOrd.length; i++) skyOrd[i] = i; for (let i = skyOrd.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = skyOrd[i]; skyOrd[i] = skyOrd[j]; skyOrd[j] = t; } }
    const tok = ++skyTok, t0 = performance.now(), L = CARDS.length; let k = 0;
    const go = () => { if (tok !== skyTok) return; const u = ms ? Math.min(1, (performance.now() - t0) / ms) : 1, m = Math.floor(L * u * u * (3 - 2 * u)); for (; k < m; k++) { const i = skyOrd[k]; if (i !== litIdx) dimStar(i); } geo.attributes.color.needsUpdate = true; geo.attributes.psize.needsUpdate = true; if (k < L) requestAnimationFrame(go); }; go();
  }
  let skyV = null; const skyXY = c => { if (!THREE_OK) return null; const v = skyV || (skyV = new global.THREE.Vector3()), s = S3(c); v.set(s[0], s[1], s[2]).project(camera); return { x: (v.x + 1) / 2 * VW.W, y: (1 - v.y) / 2 * VW.H, z: v.z }; };
  function light(c) {
    if (!THREE_OK) return;
    if (litIdx < 0) { for (let i = 0; i < CARDS.length; i++) dimStar(i); } else dimStar(litIdx);
    litIdx = c.i; col[c.i * 3] = base[c.i * 3]; col[c.i * 3 + 1] = base[c.i * 3 + 1]; col[c.i * 3 + 2] = base[c.i * 3 + 2]; sizeAttr[c.i] = 7;
    geo.attributes.color.needsUpdate = true; geo.attributes.psize.needsUpdate = true;
    marker.material.color.set('#fff3c8');
  }
  // 篩選後一張都不剩：熄掉正在亮的那顆
  function unlight() { if (!THREE_OK || litIdx < 0) return; const i = litIdx; litIdx = -1; dimStar(i); geo.attributes.color.needsUpdate = true; geo.attributes.psize.needsUpdate = true; }

  // 命中那顆星在頁面上的座標（給「就這張」特效當起點）；星圖沒畫或沒命中就回 null
  function litScreenPos() {
    const m = FLY.f && NODES.get(FLY.f.i), r = el?.lay?.getBoundingClientRect(); return m && r?.width > 2 && state.visible ? { x: r.left + m.sx, y: r.top + m.sy } : null;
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
  let warpNow = null; function warpStart({ color = '#5ee6f0', from = null, artist = '', album = '', year = '' } = {}) {
    const RM = global.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const { W, H } = warpCanvasEl(); const ctx = warpCtx;
    const WARP_MS = 900, SKEL = 320, FLASH = 120, REVEAL = 520, HOLD = 160, MORPH = 520, FADE = 220;
    // 一、線框飛到「剛好一個螢幕」的大小
    const R = { x: 8, y: 8, w: W - 16, h: H - 16 };
    // 二、揭露的是一張剛好一螢幕的專輯畫面：大封面＋藝人／專輯／年份（黑底，與星圖同世界）
    const intro = document.createElement('div');
    intro.style.cssText = 'position:fixed;inset:0;z-index:2147482999;background:#060609;color:#e9e2c8;display:grid;place-content:center;justify-items:center;gap:10px;padding:24px;box-sizing:border-box;font-family:\'Cubic 11\',\'Dip Px\',\'Space Mono\',\'PingFang TC\',\'Microsoft JhengHei\',monospace;font-synthesis:none;text-align:center;pointer-events:none;clip-path:inset(0 0 100% 0);-webkit-clip-path:inset(0 0 100% 0)';
    const side = Math.round(Math.min(W - 48, H * 0.56));
    const cover = document.createElement('img'); cover.alt = ''; cover.style.cssText = `width:${side}px;height:${side}px;object-fit:cover;display:block;outline:3px solid #e9e2c8;background:#111;transform-origin:0 0`;
    const ph = document.createElement('div'); ph.style.cssText = `width:${side}px;height:${side}px;display:none;place-items:center;outline:3px solid #e9e2c8;color:#8d9478;font-size:12px;transform-origin:0 0`; ph.textContent = '沒有封面';
    const mk = (txt, css) => { const d = document.createElement('div'); d.textContent = txt; d.style.cssText = css + ';transform-origin:0 0;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis'; return d; };
    const tArtist = mk(artist, `font-size:16px;line-height:24px;color:${color};margin-top:6px`), tAlbum = mk(album, 'font-size:24px;line-height:32px;color:#fff3c8'), tYear = mk(year ? String(year) : '', 'font-size:16px;line-height:24px;color:#b5ab8a');
    intro.append(cover, ph, tArtist, tAlbum, tYear); document.body.appendChild(intro);
    let hasCover = false; cover.style.display = 'none'; ph.style.display = 'grid';
    // 懸浮封面模式（2026-10-26 店主）：按下去的正是浮著的那張，就不從星星飛線框，改成那片全像板直接放大、
    // 黑底漸入成一螢幕的專輯畫面，之後一樣飛到真卡的位置（land）
    const hz = !RM && FLY.f && FLY.g < .2 && FLY.f.card.artist === artist && FLY.f.card.album === album && NODES.get(FLY.f.i)?.d.isConnected && el.lay.getBoundingClientRect().width > 2 ? (() => {
      const m = NODES.get(FLY.f.i), img = m.d.querySelector('img'), cv = m.d.getBoundingClientRect();
      return { src: img?.complete && img.naturalWidth ? img.src : '', cv, scr: cv, b: el.pb.getBoundingClientRect(), a: el.ps.getBoundingClientRect() };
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
        if (dead || cancelled) return; el.lay.classList.add('lift'); setTimeout(() => el.lay.classList.remove('lift'), 2600); for (const n of [img0, tAlbum, tArtist, tYear]) n.style.visibility = '';
        intro.style.transition = `background-color ${ZOOM}ms ease`; intro.style.backgroundColor = 'rgb(6,6,9)';
        for (const n of [img0, tAlbum, tArtist]) { n.style.transition = `transform ${ez}, box-shadow ${ZOOM}ms ease`; n.style.transform = ''; }
        img0.style.boxShadow = '0 0 0 3px #e9e2c8';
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
    if (!RM && !hz && state.audioOn) warpSound('sweep', WARP_MS / 1000);
    function frame(now) {
      if (cancelled) return;
      const e = now - t0;
      if (phase === 'fly') { // 飛到整個螢幕，資料還沒到就在那裡呼吸等
        const p = easeOut(Math.min(1, e / WARP_MS)); const breathe = e > WARP_MS ? 1 + 0.006 * Math.sin((e - WARP_MS) / 180) : 1;
        clear(); const q = quad(p, R, breathe); trails.push(q); if (trails.length > 7) trails.shift();
        trails.forEach((tq, i) => strokeQuad(tq, 0.08 + 0.12 * i / trails.length, 1, false)); strokeQuad(q, 1, 2, true);
      } else if (phase === 'skel') { // 黑底、畫骨架
        const p = Math.min(1, (now - pt0) / SKEL); backdrop = 1; clear(); const q = quad(1, R); strokeQuad(q, 1, 2, true); skeleton(q, 1, p);
        if (p >= 1) { phase = 'flash'; pt0 = now; warpSound('land'); }
      } else if (phase === 'flash') {
        const p = Math.min(1, (now - pt0) / FLASH); clear(); const q = quad(1, R); strokeQuad(q, 1, 2 + (1 - p) * 3, true); strokeQuad(q, 1 - p, 1, false); skeleton(q, 1 - p, 1); scanlines(p);
        if (p >= 1) { phase = 'reveal'; pt0 = now; backdrop = 0; }
      } else if (phase === 'reveal') { // 掃描線由上往下掃出一螢幕的專輯畫面（intro 自己是黑底，畫布不再蓋黑）
        const p = Math.min(1, (now - pt0) / REVEAL); clear(); clipIntro(100 - p * 100); ctx.fillStyle = '#060609'; ctx.fillRect(0, H * p, W, H);   // 還沒掃到的地方是黑的（專輯頁這時還沒畫好，不補會露出一片白）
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
    let big = '', shown = null; cover.addEventListener('error', () => { if (big && cover.src !== big) cover.src = big; });
    let dead = false; const api = {
      // 封面網址到了就放進揭露畫面（可能比卡渲染早）
      setCover(url) { if (!url) return; if (hasCover) { big = url; if (cover.complete && !cover.naturalWidth && cover.src !== url) cover.src = url; return; } hasCover = true; cover.src = url; cover.style.display = 'block'; ph.style.display = 'none'; },
      // 卡資料到了：等封面載好（最多 1.5 秒）→ 骨架 → 閃白 → 掃描揭露；回傳揭露完成的 Promise
      reveal() {
        return shown || (shown = new Promise(res => {
          if (dead) return; if (RM || cancelled) { res(); return; }
          if (hz) { zoomDone.then(() => dead || res()); return; }   // 放大完就是揭露完
          const go = () => { if (dead) return; if (cancelled) { res(); return; } measureIntro(); revealDone = res; phase = 'skel'; pt0 = performance.now(); };
          if (hasCover && !cover.complete) { let done = false; const once = () => { if (!done) { done = true; go(); } }; cover.addEventListener('load', once, { once: true }); cover.addEventListener('error', once, { once: true }); setTimeout(once, 1500); } else go();
        }));
      },
      // 三、結果頁已顯示（還沒看得到）：封面與三行文字各自飛到真卡的位置、黑底淡成白頁、其餘資訊淡入
      land(cardEl) {
        return new Promise(res => {
          { const q = cardEl?.querySelector('.quiz-result-cover'), th = hasCover && cover.src; if (th && q?.tagName === 'IMG' && q.src !== th && !(q.complete && q.naturalWidth)) { const bad = () => { q.style.content = `url("${th}")`; }; q.style.background = `url("${th}") center/cover no-repeat`; if (q.complete) bad(); else q.addEventListener('error', bad, { once: true }); } }   // 專輯頁那張大圖還沒載完，先墊著手上這張，不閃空白；載不到就用這張（src 不動，收進唱片櫃記的是它）
          if (RM || cancelled || !cardEl) { teardown(); if (cardEl) cardEl.style.opacity = ''; res(); return; }
          const pairs = [[hasCover ? cover : ph, cardEl.querySelector('.quiz-result-cover')], [tArtist, cardEl.querySelector('.quiz-result-artist')], [tAlbum, cardEl.querySelector('.quiz-result-album')], [tYear, cardEl.querySelector('.quiz-result-year')]];
          const moves = [];
          for (const [src, dst] of pairs) {
            const a = src.getBoundingClientRect(); if (a.width < 1) continue;
            if (!dst) { moves.push([src, null]); continue; }
            const b = dst.getBoundingClientRect(); if (b.width < 1 || b.height < 1) { moves.push([src, null]); continue; }
            const isImg = src === cover || src === ph, lh = parseFloat(getComputedStyle(dst).lineHeight), one = b.height / Math.max(1, Math.round(b.height / lh) || 1);   // 專輯頁那行折成兩三行時，照一行的高度縮放，不要放大成兩三倍
            const sx = isImg ? b.width / a.width : one / a.height, sy = isImg ? b.height / a.height : one / a.height;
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
      drop() { dead = cancelled = true; teardown(); },   // 等太久、玩家不等了：收掉，晚到的專輯頁也不要再蓋上來
    };
    { const c = previewCard; if (!hz && c && c.card.artist === artist && c.card.album === album) tabWait(c).then(() => { if (dead || cancelled) return; if (!hasCover && c.pic) api.setCover(c.pic); if (!RM && hasCover) setTimeout(() => { if (dead || cancelled || shown) return; api.reveal(); singAhead(c); }, Math.max(0, t0 + WARP_MS + 40 - performance.now())); }); }   // 「同頻率再抽一張」：封面、歌名、試聽小表裡都有，線框一飛滿就揭曉、開始唱，不等專輯頁的資料
    return warpNow = api;
  }

  // ── 滾筒與讀數 ──────────────────────────────────────────────────────
  // 用小數高度：字條一長，整數高度的誤差會一格一格累積，字就偏離中線
  let drumV = 0;   // 面板換過大小就加一，滾筒才重量
  function roll(d, idx) { if (d._i === idx && d._v === drumV) return; const st = d.querySelector('.strip'); const n = st.dataset.n | 0; const h = st.firstElementChild.getBoundingClientRect().height || 1; const mid = (d.getBoundingClientRect().height - h) / 2; if (h > 2) { d._i = idx; d._v = drumV; } st.style.transform = `translateY(${mid - (idx + n) * h}px)`; }
  const fmt = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
  let rdT = 0; function readout(t) { const j = performance.now() - lastTurn < 160; if (j && performance.now() - rdT < 48) { if (!readQ) readQ = requestAnimationFrame(() => { readQ = 0; readout(target()); }); return; } rdT = performance.now(); const bs = el.readout.querySelectorAll('b'); const vals = [t.x, t.y, t.z]; bs.forEach((b, i) => { const v = fmt(j ? vals[i] + (Math.random() - .5) * 0.04 : vals[i]); if (b._v !== v) { b._v = v; (b.firstChild || b.appendChild(document.createTextNode(''))).data = v; } }); if (j && !readQ) readQ = requestAnimationFrame(() => { readQ = 0; readout(target()); }); }
  let readQ = 0;
  function updateScene() {
    const p = state.p, t = target(); readout(t);
    const c = FLY.at || t, cell = FLY.at ? FLY.at.cell : cellOf(t.x, t.y, t.z);   // 停在一張上：滾筒照那張的分數
    roll(el.dx, c.x >= T.x ? 1 : 0); roll(el.dy, c.y >= T.y ? 1 : 0); roll(el.dz, c.z >= T.z ? 1 : 0); roll(el.dcell, ORDER.indexOf(cell));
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
      const th = tile.naturalHeight; const scale = sy * ((sp.ref || sp.h) / 536); const off = (v * 4.2 + state.spin[axis]) * scale; K = D / scale;
      g.imageSmoothingEnabled = false; const st = D > 1 ? 2 : 1;
      for (let y = Math.ceil(y0); y < Math.floor(y1); y += st) { const k = (cy - y) / R; if (k <= -1 || k >= 1) continue;
        const row = sp.rows[Math.min(sp.rows.length - 1, Math.max(0, Math.floor(y / sy) - sp.y0))]; if (!row) continue;
        const u = R * Math.asin(k); let t = ((u + off) / scale) % th; if (t < 0) t += th;
        g.drawImage(tile, 0, Math.floor(t), tile.naturalWidth, 1, row[0] * sx, y, (row[1] - row[0]) * sx, st); }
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
    let dp0 = NaN, ds0 = NaN; const sync = () => { if (state.p[axis] === dp0 && state.spin[axis] === ds0) return; dp0 = state.p[axis]; ds0 = state.spin[axis]; hit.setAttribute('aria-valuenow', Math.round(dp0)); draw(); };
    // 輪面貼著手指走；轉到底就停住
    const turn = (dy, t) => { const [dp, px] = flyWheel(axis, dy, t); state.spin[axis] += px * K - dp * 4.2; sync(); };
    DROP.push(() => { drag = null; }); hit.addEventListener('pointerdown', e => { if (e.button) return; if (drag && !e.isPrimary) return; const T = FLY.trip, mv = !!FLY.goal || !!(T && !T.step), st = stepTo() || FLY.at; flyWake(); outKeep(); if (!drag) FLY.hold++; drag = { id: e.pointerId, y: e.clientY, y0: e.clientY, t: performance.now(), mv, st }; try { hit.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); ensureAudio(); airGesture(); wheelAhead(axis); });
    hit.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dy = e.clientY - drag.y; if (!dy) return; drag.y = e.clientY; turn(dy, e.timeStamp); });
    // 點輪子旁的字（躁、靜、重、輕、暖、冷）：往那邊飛一張。輪子還在滑時的一點只當煞車
    const end = e => { if (!drag || e.pointerId !== drag.id) return; const g = drag, tap = e.type === 'pointerup' && !g.mv && Math.abs(e.clientY - g.y0) < 6 && performance.now() - g.t < 400; drag = null; FLY.hold = Math.max(0, FLY.hold - 1); outKeep(); if (e.type === 'pointerup') { ensureAudio(); airGesture(); } if (tap) { const r = hit.getBoundingClientRect(), m = e.clientY - g.y0; flyStep(axis, Math.abs(m) >= 3 ? Math.sign(m) : e.clientY < r.top + r.height / 2 ? 1 : -1, g.st || undefined); } else if (!FLY.hold && !FLY.trip) flyLet(e.timeStamp); }; hit.addEventListener('pointerup', end); hit.addEventListener('pointercancel', end);
    let wt = 0; hit.addEventListener('wheel', e => { e.preventDefault(); if (!wt) flyWake(); turn(clamp(-e.deltaY, -60, 60) * DIAL.px / 60, e.timeStamp); clearTimeout(wt); wt = setTimeout(() => { wt = 0; if (!FLY.hold && !FLY.trip && !FLY.away) flyLet(performance.now(), true); }, 140); }, { passive: false });
    hit.addEventListener('keydown', e => { const up = e.key === 'ArrowUp' || e.key === 'ArrowRight', dn = e.key === 'ArrowDown' || e.key === 'ArrowLeft'; if (!up && !dn) return; e.preventDefault(); if (e.repeat && FLY.trip) return; ensureAudio(); flyStep(axis, up ? 1 : -1); });
    new ResizeObserver(size).observe(node); size();
    return { draw: sync };
  }

  let traveling = false, travelDest = null;   // 正在飛往哪一張
  function targetCell() { const t = target(); return cellOf(t.x, t.y, t.z); }
  // 英式拼法照美式比（favourite＝favorite、colour＝color）：兩邊都換，不會漏。cfg.fold：站上的新舊字體對照（由実＝由實），兩邊一起過
  const norm = s => (cfg.fold ? cfg.fold(String(s || '')) : String(s || '')).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/our/g, 'or').replace(/[\s\-_.,'’"!?:;()\[\]\/&+*~]+/g, '');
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
    el.sugg.innerHTML = sugg.map((c, i) => { const cv = c.pic || c.card.coverUrl;
      return `<button class="tune-sg" type="button" role="option" id="tuneSg${i}" data-i="${i}" aria-selected="${i === suggAt}" style="--cc:${CELL_COLOR[c.cell]}">${cv ? `<img src="${esc(cv)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : '<span class="ph"></span>'}<span class="a">${esc(c.card.artist)}</span><span class="b">${esc(c.card.album)}</span></button>`; }).join('');
    if (suggAt >= 0) { el.search.setAttribute('aria-activedescendant', 'tuneSg' + suggAt); el.sugg.querySelector(`[data-i="${suggAt}"]`)?.scrollIntoView({ block: 'nearest' }); } else el.search.removeAttribute('aria-activedescendant');
    watchSuggCovers();
  }
  // 卡池列不帶封面：清單捲到哪張才去查（同時最多 4 張），查到的記在卡上，下次直接用
  // （2026-10-24 店主：搜尋清單有幾張沒封面——其實只有預覽過的才有）
  let suggIO = null, coverBusy = 0; const coverQ = [];
  function pumpCovers() {
    while (coverBusy < 4 && coverQ.length) {
      const c = coverQ.shift(); if (c.pic || c.listCoverTried) continue; c.listCoverTried = true; coverBusy++;
      tabWait(c).then(() => c.pic || (cfg.listCover || cfg.resolveCover)(c.card)).then(url => {
        if (!url) return; c.pic = url;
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
    sfxClick(); pinned = c; flyTo(c);
  }
  function wireSearch() {
    el.search.addEventListener('input', () => { clearTimeout(suggTimer); suggTimer = setTimeout(() => { sugg = findCards(el.search.value); suggAt = sugg.length ? 0 : -1; renderSugg(true); }, 70); });
    el.search.addEventListener('focus', () => { if (el.search.value.includes(' — ')) el.search.select(); else if (sugg.length) renderSugg(true); });
    el.search.addEventListener('blur', () => setTimeout(() => { renderSugg(false); }, 160));
    el.search.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!sugg.length) return; e.preventDefault(); suggAt = (suggAt + (e.key === 'ArrowDown' ? 1 : -1) + sugg.length) % sugg.length; renderSugg(true); }
      else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(suggTimer); if (!sugg.length) { sugg = findCards(el.search.value); suggAt = sugg.length ? 0 : -1; } if (sugg.length) chooseSugg(Math.max(0, suggAt)); else renderSugg(true); }
      else if (e.key === 'Escape') { renderSugg(false); }
    });
    el.sugg.addEventListener('pointerdown', e => e.preventDefault());   // 點選項時不要先讓輸入框失焦把清單收掉
    el.sugg.addEventListener('click', e => { const b = e.target.closest('.tune-sg'); if (b) chooseSugg(+b.dataset.i); });
    el.searchGo.addEventListener('click', () => { const q = el.search.value.trim(); if (!q || q.includes(' — ')) { el.search.value = ''; el.search.focus(); return; } sugg = findCards(q); suggAt = sugg.length ? 0 : -1; if (sugg.length) chooseSugg(0); else { el.search.focus(); renderSugg(true); } });
  }
  // 小表裡沒有封面的（剛上架的新卡、縮圖抓不到）：停在它上面、或它離得很近時才去查
  let coverT = 0;
  function settleCover(c) {
    if (c.pic || c.coverTried || !cfg.resolveCover) return; c.coverTried = true;
    Promise.resolve((cfg.listCover || cfg.resolveCover)(c.card)).then(url => { if (url && !c.pic) { c.pic = url; PICS.delete(c.i); } }).catch(() => {});
  }

  // ── 試聽：停下來 0.7 秒就播站上的固定試聽（電台式硬切，不淡入淡出；轉動就停） ──
  let playing = null;
  function stopPreview(fade) { clearTimeout(idleTimer); if (!playing) return; playing = null; try { cfg.player?.stop?.(fade ? { fade: true } : undefined); } catch (_) {} setNowPlaying(false); }
  function armPreview() { if (FLY.at) airArrive(FLY.at); }
  // 還沒有手勢就停在某張（?egg=1／?q= 測試連結、或開場那張）時，瀏覽器不准自動出聲；之後在頻率光譜裡隨便點一下就補播這張
  // （2026-10-28 店主：「為何突然沒聲音」——用測試連結進來，彩蛋那張一直不出聲，原本要碰輪子、一碰又轉走了）
  let npBlocked = false;
  // 帶 ?egg=1／?q= 的連結一打開就先武裝播放器（2026-10-28 店主：「用 IG 瀏覽器，之前一進去就有聲音」）。
  // iOS／IG 內建瀏覽器會把「點連結那一下」的授權帶進新頁一小段時間（同 2026-10-19 random 分頁的教訓），要趁載入前就武裝；
  // 這裡不把 unlocked 設成 true——真的沒授權時，之後第一次點擊照樣解鎖並補播。
  function armBoot() { if (!state.audioOn) return; try { unlock.play().catch(() => {}); } catch (_) {} try { cfg.onGesture?.(true); } catch (_) {} }
  function replayBlocked() { if (!npBlocked || !FLY.at || playing || !state.audioOn) return; npBlocked = false; ensureAudio(); cfg.onGesture?.(true); airArrive(FLY.at); }
  // ── 電台（2026-11-04 店主：取代 FINE，撥桿下方 RADIO）：試聽播完自動轉到下一張，轉輪照樣能隨時換台 ──
  // 下一張：在目前頻率附近照「同頻率再抽一張」的高斯權重挑（同一格優先），跳過沒有試聽、彩蛋與最近 200 張播過的；
  // 用搜尋的轉台動畫轉過去（三顆輪子依序轉、沿途掃過），停穩後照常自動試聽。沒有試聽的那張停 2.5 秒就跳下一張。
  const RADIO_GAP_MS = 900, RADIO_SKIP_MS = 1500, RADIO_MUTE_MS = 6000;   // 喇叭關著也能開電台：安靜地一張一張飛，每張停六秒
  let radioT = 0;
  function radioPick() { return mineOn() ? minePick() : flyNext(); }
  // 收藏電台（只看我的唱片櫃開著時；v5 第六項第一期）：不走 weightedPick——它在「這一格還有沒看過的」時只在這格挑，
  // 收藏少的人這格三五張播完就 30 次都挑到播過的，電台靜靜停掉（map-site 坑 1）。改成：在唱片櫃的卡裡挑百分位空間離這張最近、
  // 這一圈還沒播過的（沿著自己的星空一顆一顆飛過去）；全部播過就清掉從頭繞；只剩這一張就再播它一次
  const mineSeen = new Set();
  function minePick() {
    const p = previewCard || { px: state.p.x, py: state.p.y, pz: state.p.z };
    const ok = i => FLY.ok[i] === 1;
    const near = skip => { let best = null, bd = Infinity;
      for (let i = 0; i < N; i++) { if (!ok(i) || skip(i)) continue; const c = CARDS[i], d = (c.px - p.px) ** 2 + (c.py - p.py) ** 2 + (c.pz - p.pz) ** 2; if (d < bd) { bd = d; best = c; } }
      return best; };
    let c = near(i => mineSeen.has(i) || CARDS[i] === previewCard);
    if (!c) { mineSeen.clear(); c = near(i => CARDS[i] === previewCard) || (previewCard && ok(previewCard.i) ? previewCard : null); }
    return c;
  }
  function radioNext(delay) {
    clearTimeout(radioT); if (!state.radio) return;
    radioT = setTimeout(() => { if (!state.radio || !state.visible || playing) return; if (FLY.over && delay === RADIO_MUTE_MS) { radioNext(delay); return; }   // 喇叭關著、正看著整張星圖：等看完再飛
      if (mineOn() && previewCard) mineSeen.add(previewCard.i);
      const c = radioPick();
      if (!c) return;
      if (mineOn()) mineSeen.add(c.i); flyTo(c, { far: true }); }, delay);
  }
  // 撥到 RADIO：這一下是手勢，順便授權自動試聽；目前這張還沒聽就先播它，聽過了（或沒有這張）就直接轉下一張
  function radioToggled() {
    clearTimeout(radioT); if (!state.radio) return;
    ensureAudio(); cfg.onGesture?.(true);
    if (playing || traveling) { if (playing) hintSay('聽完這首　就自己往前飛', 3500); return; }   // 正在轉台：到站的那張 armPreview 會播，播完照常換下一張（不然路上那張先播一次、到站又播一次）
    if (state.audioOn && FLY.at && audibleCard !== FLY.at && !mute(FLY.at)) airArrive(FLY.at); else radioNext(300);
  }
  function playPreview() {
    const c = previewCard; if (!c || !state.audioOn || !cfg.player) return;
    const card = c.card;
    if (card.previewUnavailable) { setNowPlaying(false, '這張沒有試聽'); radioNext(RADIO_SKIP_MS); return; }
    playing = c; watchPlayer(); setNowPlaying(false, '找試聽中');
    Promise.resolve(cfg.player.playAlbum({ artist: card.artist, album: card.album, prefer: 'itunes', previewUrl: card.previewUrl || c.aud || '', fixedOnly: !!(card.previewUrl || card.previewUnavailable || (!unlocked && c.aud)), cover: c.pic || card.coverUrl || '', auto: true }))
      .then(ok => { if (playing !== c) return; if (ok) setNowPlaying(true); else playFailed(c); })
      .catch(() => { if (playing === c) playFailed(c); });
  }
  function playFailed(c) {
    playing = null; npBlocked = !canSound(); if (npBlocked) { setNowPlaying(false, '點一下開聲音'); return; }
    if (cfg.player.debugState?.().code === 'S12' && FLY.at === c && (c.again = (c.again || 0) + 1) <= 2) { clearTimeout(AIR.mt); AIR.mt = setTimeout(() => airMain(c), 60); return; }   // 還在等瀏覽器放行時剛好被點開：馬上再來一次
    const v = AIR.vo.has(c.i); if (v && (c.again = (c.again || 0) + 1) <= 2) { clearTimeout(AIR.mt); AIR.mt = setTimeout(() => airMain(c), 3500); return; }   // 網路慢、整首載不下來：前幾秒還在唱，過一會再試
    if (!v) setNowPlaying(false, '這張沒有試聽'); radioNext(v ? 12000 : RADIO_SKIP_MS);
  }
  // 不急的東西（試聽總表、橫幅、客服、子類別，共 2.6 MB）什麼時候才載，見 build-tune-page.mjs：第一首出聲了、而且量到網路夠快（前幾秒那段半秒內抓完）；不夠快就等離開，不跟下一首搶。翻開專輯只放行試聽總表（map：Apple Music 直連要用），其他專輯頁也用不到
  const gateOpen = (must, map) => { if (!must && !(AIR.ms > 0 && AIR.ms < 500)) return; try { global.__tuneOpen?.(!!map); } catch (_) {} };
  let mapT = 0; const mapSoon = ms => { clearTimeout(mapT); mapT = setTimeout(() => gateOpen(true, true), ms); };   // 專輯頁那首唱起來了才載總表，不跟它搶
  // 專輯頁要放試聽時來問：小表裡就有這張的網址，不必等試聽總表（「同頻率再抽一張」也是）
  const previewOf = r => { const c = CARDS.find(x => x.card.artist === r.artist && x.card.album === r.album); if (!c || mute(c) || c.card.previewUrl) return ''; tabNeed(c); return c.aud || ''; };
  // 這張的試聽網址還在路上：專輯頁等一下再放（最多 ms），別自己去別處找
  const rowReady = (r, ms) => { const c = CARDS.find(x => x.card.artist === r.artist && x.card.album === r.album); return c && c.row === undefined && !mute(c) ? Promise.race([tabWait(c), wait(ms)]) : null; };
  // 專輯頁還沒好就先唱：開了以後它會認出是同一張、接著播（gpAdoptPreview）；載不下來它會自己再試一次
  function singAhead(c) {
    const k = c.card; if (!FLY.away || previewCard !== c || !state.audioOn || !canSound() || mute(c) || liveFor(c) || !(k.previewUrl || c.aud)) return;
    Promise.resolve(cfg.player?.playAlbum({ artist: k.artist, album: k.album, prefer: 'itunes', previewUrl: k.previewUrl || c.aud, fixedOnly: !!k.previewUrl || !unlocked, cover: c.pic || '', auto: true })).catch(() => {});
  }
  // 封面圖庫的原始檔有的十幾 MB：專輯頁改抓 1200 點版
  const fitCover = u => String(u || '').replace(/(coverartarchive\.org\/release(?:-group)?\/[\da-f-]{36}\/)(front|\d+)(?:\.\w+)?$/i, (m, a, b) => a + (b === 'front' ? 'front-1200' : b + '-1200.jpg'));
  // 專輯資料（後台校正、商品封面、串流連結）在資料庫，收訊差時可能十幾秒都不回：最多等 6 秒，先用手上的封面把專輯頁打開
  const bigPic = u => String(u || '').replace('/300x300bb.', '/600x600bb.').replace('ab67616d00001e02', 'ab67616d0000b273').replace(/_thumb250\.jpg$/, '_thumb500.jpg').replace(/\/front-250$/, '/front-500').replace(/_9\.jpg$/, '_16.jpg');
  const hurry = (p, r) => Promise.race([p, wait(6000).then(() => { const c = CARDS.find(x => x.card.artist === r.artist && x.card.album === r.album); return { ov: null, coverUrl: c?.card.coverUrl || bigPic(c?.pic), spotifyUrl: '', bandcampUrl: '', ytUrl: '', previewUrl: '', previewUnavailable: !!c && mute(c) }; })]);
  // 平常不說話；真的沒聲音才在畫面下緣講一句
  function setNowPlaying(on, msg) { if (on) { if (FLY.tip === TAP) hintSay(''); setTimeout(hintFirst, 1400); setTimeout(() => gateOpen(), 900); } else if (msg === '點一下開聲音') hintSay(TAP); else if (msg === '這張沒有試聽') hintSay('這張沒有試聽', 3000); }
  const TAP = '點一下畫面　開聲音';
  // 播放器的狀態回報：只看目前這張，把 loading／error 的原因寫在小卡上
  let unsubState = null, audibleCard = null;   // audibleCard：真的出聲的那張（示範劇本用來等試聽出來）
  function watchPlayer() {
    if (unsubState || !cfg.player?.onStateChange) return;
    unsubState = cfg.player.onStateChange(st => {
      const b = FLY.away && backFrom; if (b && st.artist === b.card.artist && st.album === b.card.album) { pageSang = st.status !== 'error'; if (!['loading', 'playing'].includes(st.status)) airHush(b); else if (st.status === 'playing') mapSoon(900); }   // 專輯頁按了停、或載不下來：留著的前幾秒也收掉
      const c = playing; if (!c) return;
      // 試聽自己播完：播放器回報 stopped、沒有錯誤碼，而這張已經出過聲（我們自己停會先把 playing 清掉，不會走到這裡）
      if (st?.status === 'stopped' && !st.code && audibleCard === c && (!st.artist || st.artist === c.card.artist)) { playing = null; setNowPlaying(false); if (state.audioOn) { SKY?.onEnd?.(c); if (!SKY?.on && !state.radio && FLY.at === c && !FLY.away) hintSay('唱完了　點旁邊的，或撥到 RADIO', 8000); radioNext(RADIO_GAP_MS); } else radioNext(RADIO_MUTE_MS); return; }
      const card = c.card; if (!st || st.artist !== card.artist || st.album !== card.album) return;
      if (st.status === 'loading') setNowPlaying(false, '找試聽中');
      else if (st.status === 'playing') { audibleCard = AIR.said = c; tapSound = true; npBlocked = false; setNowPlaying(true); }
      else if (st.status === 'error') playFailed(c);
      else if (st.status === 'stopped' && st.code === 'NO-AUTOPLAY') { playing = null; npBlocked = true; setNowPlaying(false, '點一下開聲音'); }
    });
  }

  // ── 按鍵聲（雜訊與嘯聲在 air 那一層）──
  let AC = null, unlocked = false;
  const unlock = new Audio('data:audio/wav;base64,UklGRmQfAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YUAfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==');
  unlock.loop = false; unlock.volume = 0.01;
  function buildAudio() {
    if (AC || !NativeAC) return; try { AC = new NativeAC(); } catch (e) { return; }
  }
  function ensureAudio() {
    if (!state.audioOn) return;
    // 第一次手勢：先讓站上的播放器武裝（同時授權這次造訪的自動試聽），再叫醒音效
    if (!unlocked) { unlocked = true; try { unlock.play().catch(() => {}); } catch (_) {} cfg.onFirstGesture?.(state.audioOn); }
    if (!AC) buildAudio(); if (AC && AC.state !== 'running') AC.resume().catch(() => {});
  }
  // 把調頻音效的 AudioContext 整個關掉（2026-11-03）。它開著兩個永不停止的音源（雜訊迴圈＋嘯聲振盪器，
  // 只是 gain 歸零），喇叭關掉後 context 照樣運轉；被串流搶走時 iOS 把它標成 interrupted，玩家切回分頁、
  // 解鎖手機時 WebKit 自動恢復它，串流又被停（店主回報：「已經把網頁的聲音關閉，串流卻還是會停止」）。
  // 關喇叭、離開頻率光譜、切到背景都收掉；下次手勢由 ensureAudio 重建。
  function releaseSfx() {
    const a = AC; if (!a) return;
    AC = null;
    try { const r = a.close(); if (r && r.catch) r.catch(() => {}); } catch (_) {}
  }
  if (global.document) global.document.addEventListener('visibilitychange', () => {    // 切去別的 App：整個放手，回來要再碰一下才出聲，不自己把別人的串流搶走
    if (global.document.visibilityState !== 'hidden') { if (state.visible && FLY.ready && !FLY.away && !SKY?.idle) flyRest(); return; } releaseSfx(); unlocked = false; AIR.ever = true; flyDrop(); airPark(true);
    if (!state.visible || cfg.host?.()?.hidden || cfg.player?.debugState?.().playing) return;   // 正在唱、在專輯頁、在別的分頁：照前一版
    stopPreview(); if (state.audioOn && FLY.at && AIR.said !== FLY.at && !mute(FLY.at)) { npBlocked = true; setNowPlaying(false, '點一下開聲音'); } cfg.player?.releaseAudio?.();
  });
  function sfxClick() { if (!state.audioOn) return; ensureAudio(); if (!AC) return; const t = AC.currentTime; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = 180; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.06); }
  function sfxTick() { if (!state.audioOn) return; ensureAudio(); if (!AC || AC.state !== 'running') return; const t = AC.currentTime; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = 1100; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.018, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 0.03); }

  // ── 抽卡：同頻率再來一張（高斯加權隨機，看過 200 張內不重複；稀有度由呼叫端的結果頁處理） ──
  function weightedPick() {
    const t = target(); const [sx, sy, sz] = SIGMA; const seen = new Set(state.seen); const ws = new Float64Array(N); let g = 0, n = 0;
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
  let SUBS = null, subsP = null, subsErr = false, treeP = null, pathsP = null;
  const getJ = u => fetch(BASE + u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
  // 類型挑片的星圖版也要這兩份：各抓一次就好，失敗下次再試。每張掛在哪幾格記在卡上（c.paths），原檔就放掉
  const getTree = () => treeP || (treeP = getJ('genre-tree.json').catch(e => { treeP = null; throw e; }));
  const getPaths = () => pathsP || (pathsP = getJ('card-subgenres.json').then(async j => { while (!CARDS) await wait(80); for (let i = 0; i < N; i++) { const k = CARDS[i].card; CARDS[i].paths = j[k.artist + '|' + k.album] || null; } }).catch(e => { pathsP = null; throw e; }));
  function loadSubs() {
    if (!subsP) { subsErr = false;
      subsP = Promise.all([getTree(), getPaths()]).then(([tree]) => {
        const opts = {}; for (const g of tree.genres) opts[g.id] = [SUB_ALL[0], ...(g.children || []).map(n => [n.id, SUB_SHORT[g.id + '/' + n.id] || String(n.zh).split(' / ')[0]])];
        for (let i = 0; i < N; i++) { const c = CARDS[i], ps = c.paths; if (ps) c.subs = [...new Set(ps.map(p => p.split('/').slice(0, 2).join('/')))]; }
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
  const mineOn = () => !SKY?.on && !!(FILT.mine && MINE);
  function computePass() {
    if (!CARDS) return; if (SKY && (SKY.on || SKY.mask)) { PASS = SKY.mask || null; passN = PASS ? SKY.n : N; return; }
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
  let pinned = null, pendFilt = null, skyDirty = null;      // skyDirty：星圖借出去的時候篩選條件變過，還回來再補
  function filterChanged(o) {
    if (SKY?.on) { skyDirty = { stay: (skyDirty ? skyDirty.stay : true) && !!o?.stay }; return; }
    computePass(); recolor(); syncFilterUI?.(); syncMineUI();
    if (!state.built) return;
    if (el.mode) setModeUI();
    if (!state.visible) { pendFilt = { stay: (pendFilt ? pendFilt.stay : true) && !!o?.stay }; return; }
    flyMask(); const cur = FLY.trip?.c || FLY.at; if (o?.stay && pinned && cur === pinned) { FLY.xtra = pinned.i; return; }
    if (!passN) { flyWake(); flyLeave(); stopPreview(); unlight(); hintSay(modeHint()); return; }
    if (FLY.tip) hintSay(''); if (cur && FLY.ok[cur.i]) return; FLY.xtra = -1;
    const n = flyNear(state.p.x, state.p.y, state.p.z, 1)[0]; if (n) flyTo(CARDS[n.i], { far: n.d > 45 });
  }
  // ── 只看我的唱片櫃（v5 第六項第一期，2026-11-15 店主「六全做」）──────────────────
  // 唱片櫃在 Firestore collections/{uid}/cards（要登入、只有本人讀得到），頁面讀好交進來（cfg.loadMine）；這裡只存 FNV 雜湊 → 張數。
  // 開關記在這台裝置（localStorage dipTuneMine）；下次進來要等唱片櫃讀回來才真的套用，沒登入就安靜地維持關
  let MINE = null, mineBusy = false, mineTok = 0, mineWant = false;
  try { mineWant = global.localStorage.getItem('dipTuneMine') === '1'; } catch (_) {}
  function saveMineWant(on) { mineWant = !!on; try { global.localStorage.setItem('dipTuneMine', on ? '1' : '0'); } catch (_) {} }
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
  function mineFlash(msg) { hintSay(msg, 3500); }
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
  }
  function mineToggle() {
    sfxClick();
    if (FILT.mine || mineBusy) { mineBusy = false; mineTok++; FILT.mine = 0; saveMineWant(false); filterChanged(); return; }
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
  // 骰子：拉遠、飛過整片星圖，掉到遠處一張沒聽過的（在符合篩選的裡面均勻抽；太近的重抽幾次）
  function randomPick() {
    let c = null; for (let t = 0; t < 400; t++) { const i = Math.floor(Math.random() * N); if (!FLY.ok[i] || (t < 300 && FLY.heard.has(i)) || CARDS[i] === FLY.at) continue; c = CARDS[i]; if (t > 200 || distP(c) > 34) break; }
    if (!c) { const L = []; for (let i = 0; i < N; i++) if (FLY.ok[i] && CARDS[i] !== FLY.at) L.push(i); c = CARDS[L[Math.floor(Math.random() * L.length)]]; } if (!c) return null; pinned = null; flyTo(c, { far: !RM_FX }); return c;
  }
  let syncFilterUI = null;
  function emit(c) {
    if (!c) return;
    state.seen.push(c.i); if (state.seen.length > 200) state.seen.shift(); backFrom = c;
    // 星圖上正在試聽的就是這張：不停，交給結果頁接著播（2026-10-25 店主：按就這張後試聽不要從頭開始）
    // 剛停穩就翻開、整首還沒去抓（或這首唱完了）：現在就去抓，當成「正在試聽」交給專輯頁接著播。不讓專輯頁自己查：它要等 1.3 MB 的試聽總表，收訊差時查不到就沒聲音
    tabNeed(c); if (playing !== c && FLY.at === c && state.audioOn && canSound() && c.row !== undefined && !mute(c)) playPreview();
    const continuing = playing === c;
    if (!continuing && state.audioOn && !mute(c) && AIR.ms < 500) tabWait(c).then(() => { if (FLY.away && previewCard === c && c.aud && !c.card.previewUrl) fetch(c.aud, { mode: 'cors', cache: 'force-cache' }).then(r => r.arrayBuffer()).catch(() => {}); });   // 再抽一張：網路夠快就先抓進快取，專輯頁一開就唱
    openDone(); if (!cfg.hostSteps && !global.history.state?.tuneCard) try { global.history.pushState({ tuneCard: 1 }, ''); } catch (_) {}   // 多記一頁：按手機的上一頁＝回星圖，不會離開網站
    clearTimeout(radioT); flyDrop(); FLY.goal = null; mapSoon(liveFor(c)?.status === 'playing' ? 900 : AIR.slow ? 15000 : 2500); FLY.away = true; FLY.awayT = performance.now(); AIR.said = c; pageSang = continuing; watchPlayer(); airPark(continuing, c); if (continuing) playing = null; else stopPreview();
    const t = target();
    cfg.onResult?.({ card: c.card, cell: c.cell, cellName: NAMES[c.cell], coords: { x: c.x, y: c.y, z: c.z }, target: t, targetCell: cellOf(t.x, t.y, t.z), targetCellName: NAMES[cellOf(t.x, t.y, t.z)], continuing });
  }
  // 從結果頁回到星圖（2026-11-06 店主：「從專輯卡退回上一頁時不要重播音樂，繼續播完」）：
  // 回來的是同一張就不重播——結果頁那段試聽還在播就接手播完（播完照常交給 RADIO 換下一張），已經播完或被停掉就保持安靜
  let backFrom = null;
  function playerState() { let v = null; try { const off = cfg.player?.onStateChange?.(st => { v = st; }); off?.(); } catch (_) {} return v; }
  function liveFor(c) { const st = playerState(); return st && c && st.artist === c.card.artist && st.album === c.card.album && (st.status === 'playing' || st.status === 'loading') ? st : null; }
  // 給站上的「回星圖」鍵問：要不要讓結果頁的試聽繼續（是就別停）
  function keepsPlaying() { return !!(previewCard && backFrom === previewCard && liveFor(previewCard)); }
  let ownBack = false, pageSang = false;   // ownBack：自己退掉多記的那一頁（按頁面上的「回去轉頻率」回來的）；pageSang：專輯頁真的放過這張
  // 封面還在放大就反悔（上一頁、離開鍵、等太久點一下）：走專輯頁那顆「回去」——晚到的專輯頁作廢，歌接著唱
  function backOut() { warpNow?.drop(); const b = global.document.querySelector('#tuneResultWrap [data-tune-back]'); if (b) b.click(); else resumeAfterResult(); }
  function onPop() {
    if (cfg.hostSteps) return;                   // 站上自己記「翻開專輯」那一步（index.html 的 stepIn），上一頁由它處理
    if (ownBack) { ownBack = false; return; } if (!FLY.away || global.history.state?.tuneCard) return;
    const b = [...global.document.querySelectorAll('[data-tune-back]')].find(n => n.getClientRects().length); if (b) b.click(); else if (state.visible) backOut();
  }
  function resumeAfterResult() {
    if (global.history.state?.tuneCard) { ownBack = true; global.history.back(); }
    const c = previewCard, back = backFrom; backFrom = null; FLY.away = false; el.lay.classList.remove('lift'); if (SKY?.onReturn?.()) return; if (SKY?.boot && !SKY.landed?.()) { SKY.boot(); return; } if (!FLY.path.length) { flyBoot(); return; } if (!c) return;   // 開場還沒落地就離開過：重新衝一次
    // 結果頁「同頻率再抽一張」換過卡：飛到那張的位置去
    if (FLY.at !== c) { if (!FLY.ok[c.i]) FLY.xtra = c.i; state.p.x = c.px; state.p.y = c.py; state.p.z = c.pz; FLY.first = true; for (const k of AXES) WHEELS[k]?.draw(); }
    const st = back === c && liveFor(c); if (st) { playing = c; watchPlayer(); if (st.status === 'playing') { audibleCard = c; setNowPlaying(true); } else AIR.said = null; }   // 整首還在路上：前幾秒接著唱
    const quiet = back === c && !st && pageSang; if (FLY.at !== c || back !== c) flyArrive(c, quiet); else if (!st && !quiet) airArrive(c); else if (!st && state.radio) radioNext(RADIO_GAP_MS);   // 專輯頁已經播完或按了停：回來保持安靜；還沒放到就回來：照常唱
  }
  // 篩選（尤其只看我的唱片櫃）剩沒幾張時，同頻率再抽會把符合的都抽成「看過的」，weightedPick 回 null、按鈕沒反應（map-site 坑 1 的另一半）：
  // 清掉看過的（留最後一張不馬上重複）再抽；只剩一張就還是它
  function pickAgain() {
    let c = weightedPick();
    if (!c && PASS) { const last = state.seen.slice(-1); state.seen.length = 0; state.seen.push(...last); c = weightedPick(); if (!c && previewCard) c = previewCard; }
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
      const stuck = () => { if (n > 1) return false; clearTimeout(stuckT); if (FILT.genre && !SUBS) loadSubs();
        hintSay(!FILT.genre ? '子類別：先在左邊選類別' : subsErr ? '子類別載入失敗，再試一次' : '子類別載入中…', 2500); return true; };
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
      drums[k] = { show }; new ResizeObserver(() => { if (!drag) at(P, false); }).observe(win);   // 轉向、換大小：重新對準（前一版沒有這條，字會跑掉）
      show(FILT[k], false);
    });
    wireOdo();
    syncFilterUI = (anim = true) => {
      for (const k in drums) drums[k].show(FILT[k], anim);
      host.querySelectorAll('.tune-fled').forEach(l => l.classList.toggle('on', FILT[l.dataset.k] > 0));
      odoSet(N ? passN : 0); el.lcd.setAttribute('aria-label', `符合 ${N ? passN : 0} 張`); el.lcd.classList.toggle('zero', !!N && passN === 0);
      el.rand.disabled = !N || passN === 0; el.all.classList.toggle('on', !!filterActive());
    };
    el.rand.onclick = () => { if (!N) return; sfxClick(); randomPick(); };
    el.all.onclick = () => { sfxClick(); resetFilters(); };
    syncFilterUI(false);
  }

  // ── 飛 ─────────────────────────────────────────────────────────────
  // 位置就是前一版的三顆輪子（百分位 0–100）：能量＝左右（右邊躁）、質地＝上下（下面重）、溫度＝前後（往前冷，跟前一版的星雲同一個方向）。
  // at＝停穩在哪一張；f＝現在離得最近、放在中間的那一張；trip＝正在飛過去；goal＝放手後要滑到的那一張
  const FLY = { ok: null, qx: null, qy: null, qz: null, xtra: -1, ft: 0, ta: 0, near: [], R: 6.4, q: 1, ox: 0, oy: 0, dt: .016, lift: 0, g: 1, over: false, az: .6, elv: .448, f: null, at: null, ready: false, away: false, hold: 0, still: 0, goal: null, trip: null, v: { x: 0, y: 0, z: 0 }, sp: 0, dx: 0, dy: 0, dz: 0, last: 0, path: [], push: 0, wall: false, heard: new Set(), noise: 0, first: true, calm: 0, idle: 0, home: null, homeOf: null, fs: 0, run: 0, rest: null, wk: 0, u: 0 };   // fs：中間那張上一格多大；run：手指停過之後又走了幾 px；rest：停的那張；wk：手指碰上來的時間；u：手指 1 px＝幾格
  const NEAR = 26, FOC = 7, FARL = 3.925, LENS = .4, VW = { W: 0, H: 0, cx: 0, cy: 0, U: 24, B: 118 };
  // 沒有固定試聽的約五千張：星圖上還是一顆星，搜尋找得到，但飛的時候不會停在上面（停下來沒聲音就沒意思了）
  const mute = c => c.mute ?? (c.mute = !c.card.previewUrl && (!!c.card.previewUnavailable || (TAB.np ? TAB.np.has(c.h) : ['unavailable', 'disabled'].includes(global.DipPreviewStatus?.[idOf(c.card.artist, c.card.album)]))));
  function flyMask() {
    if (!FLY.ok) { FLY.ok = new Uint8Array(N); FLY.qx = new Float32Array(N); FLY.qy = new Float32Array(N); FLY.qz = new Float32Array(N); for (let i = 0; i < N; i++) { const c = CARDS[i]; FLY.qx[i] = c.px; FLY.qy[i] = c.py; FLY.qz[i] = c.pz; } }
    let n = 0; for (let i = 0; i < N; i++) { const o = passes(i) && !mute(CARDS[i]) ? 1 : 0; FLY.ok[i] = o; n += o; }
    if (!n) for (let i = 0; i < N; i++) FLY.ok[i] = passes(i) ? 1 : 0;   // 篩選剩下的全都沒試聽：還是讓人看得到
    AT.i = -2; FLY.homeOf = null; FLY.ver = (FLY.ver | 0) + 1; DIAL.on = false;
  }
  // 離 (x,y,z) 最近的 k 張，近的在前
  const nI = new Int32Array(80), nD = new Float64Array(80);
  const GR = { n: 12, head: null, idx: null };
  function gridBuild() { const M = GR.n, C = new Int32Array(M * M * M + 1), at = i => { const f = v => Math.min(M - 1, Math.max(0, v * M / 100 | 0)); return (f(FLY.qx[i]) * M + f(FLY.qy[i])) * M + f(FLY.qz[i]); }; for (let i = 0; i < N; i++) C[at(i) + 1]++; for (let i = 0; i < M * M * M; i++) C[i + 1] += C[i]; const P = C.slice(), I = new Int32Array(N); for (let i = 0; i < N; i++) I[P[at(i)]++] = i; GR.head = C; GR.idx = I; }
  function flyNear(x, y, z, k, not) {
    if (passN > 3000) { const r = gridNear(x, y, z, k, not); if (r) return r; } const { ok, qx, qy, qz, xtra } = FLY; let n = 0, worst = Infinity;
    for (let i = 0; i < N; i++) { if (!ok[i] && i !== xtra) continue; const a = qx[i] - x, b = qy[i] - y, c = qz[i] - z, d = a * a + b * b + c * c; if (d >= worst || (not && not(i))) continue;
      let j = n < k ? n++ : k - 1; while (j > 0 && nD[j - 1] > d) { nD[j] = nD[j - 1]; nI[j] = nI[j - 1]; j--; } nD[j] = d; nI[j] = i; if (n === k) worst = nD[k - 1]; }
    const o = []; for (let j = 0; j < n; j++) o.push({ i: nI[j], d: Math.sqrt(nD[j]) }); return o;
  }
  // 從自己那一格往外一圈一圈找；外圈最近的也比手上第 k 張遠就停
  function gridNear(x, y, z, k, not) {
    if (!GR.head) gridBuild(); const { ok, qx, qy, qz, xtra } = FLY, M = GR.n, S = 100 / M, H = GR.head, I = GR.idx, f = v => Math.min(M - 1, Math.max(0, v / S | 0)), cx = f(x), cy = f(y), cz = f(z); let n = 0, worst = Infinity;
    const e = Math.min(x - cx * S, (cx + 1) * S - x, y - cy * S, (cy + 1) * S - y, z - cz * S, (cz + 1) * S - z);
    for (let r = 0; r < M; r++) { if (n === k) { const m = e + (r - 1) * S; if (m > 0 && m * m > worst) break; }
      for (let a = Math.max(0, cx - r); a <= Math.min(M - 1, cx + r); a++) for (let b = Math.max(0, cy - r); b <= Math.min(M - 1, cy + r); b++) { const edge = Math.abs(a - cx) === r || Math.abs(b - cy) === r; for (let c = Math.max(0, cz - r); c <= Math.min(M - 1, cz + r); c++) { if (!edge && Math.abs(c - cz) !== r) { c = Math.max(c, cz + r - 1); continue; }
        const g = (a * M + b) * M + c; for (let j = H[g]; j < H[g + 1]; j++) { const i = I[j]; if (!ok[i] && i !== xtra) continue; const u = qx[i] - x, v = qy[i] - y, w = qz[i] - z, d = u * u + v * v + w * w; if (d >= worst || (not && not(i))) continue; let q = n < k ? n++ : k - 1; while (q > 0 && nD[q - 1] > d) { nD[q] = nD[q - 1]; nI[q] = nI[q - 1]; q--; } nD[q] = d; nI[q] = i; if (n === k) worst = nD[k - 1]; } } } }
    const o = []; for (let j = 0; j < n; j++) o.push({ i: nI[j], d: Math.sqrt(nD[j]) }); return o;
  }
  // 我四周的 26 張：沒動、篩選沒變就用上一次的
  const AT = { x: 0, y: 0, z: 0, i: -2, L: [] }; function flyAround() { const p = state.p; if (AT.i !== FLY.xtra || AT.x !== p.x || AT.y !== p.y || AT.z !== p.z) { AT.L = flyNear(p.x, p.y, p.z, NEAR); AT.x = p.x; AT.y = p.y; AT.z = p.z; AT.i = FLY.xtra; } return AT.L; }
  const posP = c => ({ x: c.px, y: c.py, z: c.pz });
  // 正在撥（或剛放手還在靠過去）：中間那張只算轉的那一軸離多遠，別的軸差多少不算
  const dialing = () => DIAL.on || !!FLY.goal?.L, dialD = c => c === FLY.f && dialing() ? Math.abs(c['p' + DIAL.k] - state.p[DIAL.k]) : distP(c);
  const distP = c => Math.hypot(c.px - state.p.x, c.py - state.p.y, c.pz - state.p.z);

  // ── 進出星雲（2026-12-22 店主：「轉的時候飛出星雲　轉到的時候再飛進去」）──
  // g＝離多遠：0 在裡面、1 退到外面看得到整片。轉輪子就往外退（只動一兩格、手指不到 13 px 就留在裡面，過了就整段退出去，不停在半路）；停了、或滑到快對準了，再飛進去（手指還按著輪子就多等一下，慢慢微調時才不會一進一出）。
  // 換輪子（2026-12-25 店主：「我在轉　想要換另一個輪子　但畫面會往專輯飛　體驗不佳」）：在外面時手指還在輪子上就絕不飛進去；放開後留 stay 毫秒給人換手，瞄準框慢慢收小＝快要飛了，鎖定才走；剛起飛又按上輪子就退回去（outKeep）
  // 拖畫面、點旁邊的封面＝在附近走，不出去。外面的鏡頭（距離、高度、慢慢自轉）照前一版
  const OUT = { stay: 1200, on: false, far: false, snd: false, go: 0, hot: 0, v: 0, a: 0, D: 0, to: -1, t: -9e9, ax: 'x' };   // go：這一趟轉了多少；v：進出的速度；snd：調頻聲開著（放手後滑行也算）；ax：正在轉哪一顆；stay：放開輪子後在外面等多久才飛進去；far：轉得夠快，真的飛出去了；hot：最近轉得多快；a、D、to：進出曲線的加速度、還剩幾秒、要去哪
  function outAim() { if (FLY.g < .02) { FLY.az = .6; FLY.elv = .448; } }
  function outTurn(k, d, px = Math.abs(d) / .156) {
    const n = performance.now(), w = n - OUT.t; if (!OUT.on) { if (OUT.wh) { OUT.wh = false; airWhooshOff(); } OUT.on = true; OUT.go = FLY.g * 6; OUT.hot = 0; OUT.far = FLY.g > .35; outAim(); }
    OUT.go += Math.abs(d); OUT.hot = OUT.hot * Math.exp(-Math.min(w, 1000) / 220) + px; if (OUT.hot > 26) OUT.far = true; OUT.t = n; OUT.ax = k; OUT.snd = true;
  }
  // 手指碰到輪子、或剛離開：重新算起。已經起飛但還沒飛一半的，退回外面
  function outKeep() {
    if (FLY.over || !THREE_OK || !passN || !(OUT.on ? OUT.far : FLY.g > .5)) return; const n = performance.now(); if (!OUT.on) { OUT.on = OUT.far = true; OUT.go = FLY.g * 6; OUT.hot = 0; } OUT.t = n; AIM.lk = 0;
  }
  const outLeft = () => OUT.stay - (performance.now() - OUT.t);   // 還剩多久飛進去
  function outWant() {
    if (FLY.over) return 1; if (!OUT.on || !THREE_OK) return 0; const n = performance.now(), G = FLY.goal, run = G ? distP(G.c) > 5 * Math.max(1, FLY.q) : !FLY.at && FLY.sp > 12;
    if (OUT.far && FLY.hold && !FLY.grab && n - OUT.t < 2e4) return 1; if (!run && n - OUT.t > (OUT.far ? OUT.stay : FLY.hold ? 650 : 340) && (!OUT.far || RM_FX || FLY.g > .95)) { OUT.on = OUT.far = false; if (FLY.g > .5 && !RM_FX && !FLY.away && passN) { OUT.wh = true; airWhoosh(1.15, .55); } return 0; }
    return OUT.far ? 1 : 0;
  }
  // 像彈簧一樣進出：起步、收尾都是慢的，中途反悔也不會頓一下
  function outGo(w, dt, up = .72, dn = 1) {
    const O = OUT, g = FLY.g; if (O.to !== w) { O.to = w; O.D = (w > g ? up : dn) * (.55 + .45 * Math.abs(w - g)); } if (g === w && !O.v) return; if (w && O.on && g < .05 && !O.v) { O.v = .35; O.a = 14; } if (w && FLY.hold) O.D = Math.min(O.D, up - .28 * smooth(90, 200, O.hot));
    const D = Math.max(O.D, dt), h = dt / D, V = O.v * D, A = O.a * D * D, d = w - g, a = 10 * d - 6 * V - 1.5 * A, b = 8 * V + 1.5 * A - 15 * d, c = 6 * d - 3 * V - .5 * A, x = g + h * (V + h * (A / 2 + h * (a + h * (b + h * c))));
    O.v = (V + h * (A + h * (3 * a + h * (4 * b + h * 5 * c)))) / D; O.a = (A + h * (6 * a + h * (12 * b + h * 20 * c))) / (D * D); O.D = D - dt; FLY.g = clamp(x, 0, 1);
    if (O.D < .001) { FLY.g = w; O.v = O.a = 0; } else if (x !== FLY.g) { O.v = O.a = 0; O.to = -1; }
  }
  function outMove(dt) { const w = outWant(); if (RM_FX) { FLY.g = w; OUT.v = OUT.a = 0; return; } outGo(w, dt, FLY.over ? .95 : .72); }

  // ── 移動：手指帶著走，放手滑一段，最後一定剛好停在一張上 ──
  function flyWake() { FLY.push = FLY.run = 0; FLY.rest = null; FLY.wk = performance.now(); FLY.wall = OUT.snd = false; if (OUT.wh) { OUT.wh = false; airWhooshOff(); } if (FLY.trip) { const T = FLY.trip; if (T.far) airWhooshOff(); FLY.trip = null; FLY.lift = 0; traveling = false; travelDest = null; T.done(false); } FLY.goal = null; FLY.still = 0; FLY.over = DIAL.on = false; clearTimeout(radioT); syncMap(); hintOff(); }
  // 手指推了多少（單位＝百分位）
  function flyPush(dx, dy, dz, t, u = FLY.q / VW.U) { DIAL.own = false;
    const p = state.p, v = FLY.v, dt = Math.max(8, t - (FLY.pt || 0)); if (dt > 90 && (FLY.run || t - FLY.wk > 250)) { FLY.rest = FLY.at || FLY.f; FLY.run = 0; } FLY.u = u; FLY.run += Math.hypot(dx, dy, dz) / u; FLY.pt = t; FLY.goal = null; FLY.still = 0; FLY.push += Math.hypot(dx, dy, dz);
    const D = { x: dx, y: dy, z: dz }, m = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
    for (const k of AXES) { const d = D[k], was = p[k]; p[k] = clamp(was + d, 0, 100); v[k] = (dt > 90 ? 0 : v[k] * .55) + d / dt * 450; if (p[k] !== was + d && Math.abs(d) > m * .5) { FLY.wall = true; if (p[k] === was && Math.abs(d) === m) flyWall(k, d); } }
  }
  // 切去別的 App、來電：手指放開的通知有時收不到，按著的全部當作放開；回來時停在半路就近停穩
  const DROP = []; function flyDrop() { for (const f of DROP) f(); FLY.hold = 0; FLY.grab = false; }
  function flyRest() { if (!FLY.at && !FLY.trip && !FLY.goal && !FLY.hold && passN) { FLY.v.x = FLY.v.y = FLY.v.z = 0; flyLet(performance.now()); } }
  // 放手：照現在的速度會滑到哪，就停在那附近最近的一張；一路減速，收尾時自己對準。
  // 停著看、抬手時抖了幾 px（不到 6 px）：留在那張；慢慢轉（一秒不到 30 px）就放手：停在看到的那張。
  // 滑出去了（不是停住才放手）就一定換一張，往滑的那個方向挑，不彈回剛離開的那張；已經到星圖的邊、還往外推，就沿著邊挑沒聽過的，才不會一直卡在同一張
  function flyLet(t, wheel) {   // wheel：滑鼠滾輪，停了才會走到這裡，照樣算推出去
    if (DIAL.on) { dialLet(t, wheel); return; }
    const v = FLY.v, p = state.p, q = FLY.q, u = FLY.u || q / VW.U, jit = !wheel && !FLY.wall && FLY.rest && FLY.run < 6 ? FLY.rest : null, held = jit || t - (FLY.pt || 0) > 80, sp = held ? 0 : Math.hypot(v.x, v.y, v.z), lim = sp > 150 ? 150 / sp : 1, to = AXES.map(k => p[k] + v[k] * (held || RM_FX || (!wheel && sp < 30 * u) ? 0 : lim / 2.3)), top = Math.max(...AXES.map(k => Math.abs(v[k]))) * .5;
    const was = FLY.at || FLY.path[FLY.path.length - 1], D = was ? [to[0] - was.px, to[1] - was.py, to[2] - was.pz] : [9, 9, 9], far = Math.hypot(...D);
    const flick = (sp > 30 * u || wheel) && far > .6 * q, edge = FLY.wall || (flick && AXES.some((k, i) => (to[i] < 0 || to[i] > 100) && Math.abs(v[k]) > top)), shove = FLY.wall && FLY.push > 1.6 * q; FLY.push = 0; FLY.wall = false;
    if (FLY.at && !flick && !shove) { const d = distP(FLY.at); v.x = v.y = v.z = 0; if (d > .001) FLY.goal = { c: FLY.at, k: 8, d0: 1 }; if (state.radio && !playing && (AIR.said === FLY.at || AIR.dead || !state.audioOn)) radioNext(state.audioOn ? RADIO_GAP_MS : RADIO_MUTE_MS); return; }   // 播完、正要飛下一張時碰了一下又放開：電台照走
    const aim = not => flyNear(...to.map(s => clamp(s, 0, 100)), 1, not)[0], off = i => { const c = CARDS[i], x = c.px - was.px, y = c.py - was.py, z = c.pz - was.pz; return c === was || x * D[0] + y * D[1] + z * D[2] < .3 * far * Math.hypot(x, y, z); }; v.x = v.y = v.z = 0;
    const n = (jit && FLY.ok[jit.i] && jit) || (edge && aim(i => FLY.heard.has(i))) || (was && (flick || shove) && (aim(off) || aim(i => CARDS[i] === was))) || aim(); if (!n) return;
    const c = CARDS[n.i], d = Math.max(.01, distP(c)); setTimeout(() => { if (FLY.goal?.c === c) homePlan(c); }, 50); FLY.goal = { c, k: clamp((RM_FX ? 0 : sp * lim) / Math.max(.5, d), clamp(1.7 * Math.sqrt(FLY.q), 1.9, 4.4), 6), d0: d }; if (OUT.on) { tabWait(c).then(n => thumbGet(n, 24)); setTimeout(() => { if (FLY.goal?.c === c || FLY.at === c) picAhead(c); }, 220); }   // 連撥好幾下時不要每一下都抓一圈。唱片少的時候（篩選、唱片櫃）下一張離得遠，滑快一點
  }
  // 到星圖的邊了，再推也不會動：響一格、震一下、那一邊的字亮一下（同一次推到底只提醒一次；在外面看得到面板貼到邊，字就不用了）
  let wallT = 0; function flyWall(k, dy) { const now = performance.now(), again = now - wallT < 400; wallT = now; if (again) return; sfxTick(); vibe(20); if (FLY.g > .3) return; const n = el.ed[{ x: 'lr', y: 'ud', z: 'fb' }[k][dy > 0 ? 1 : 0]]; n.classList.add('on'); clearTimeout(n.wt); n.wt = setTimeout(() => { if (!n.on) n.classList.remove('on'); }, 600); }
  // ── 撥輪：一格一張（2026-12-23 店主：「不像以前可以轉到很細的地方　變成跳過很多格」）──
  // 轉哪一顆，就把那條線附近的唱片（約五十張）照順序排成一排，兩頭再一張接一張補到底。慢慢轉：手指每 12 px 剛好換一張，一張都不跳過；轉快了才加速。
  // 另外兩軸記著原來的位置（at），不會越轉越偏，往回轉就回到剛才那張。放手停在看到的那張，用力撥才會多滑幾張
  const DIAL = { px: 12, n: 48, k: '', L: [], at: null, ok: null, c: null, c0: null, i: 0, s: 0, rem: 0, h: [], cs: 0, sv: 0, t: -9e9, run: 0, over: 0, on: false };   // i：手指轉到第幾張（有小數）；s：畫面在第幾張（停手就靠到整張上）；rem：按著停下來時剩的零頭，接著轉要還；h：最近幾次的 [時間, i]；c：上次停的那張；c0：這一把從哪張開始；cs：一秒幾張；sv：手指一秒幾 px；over：到底了還推多少；keep：還沒停穩又接著轉，照剛才那張往下數
  function dialSet(k, from) {
    const D = DIAL, p = from ? posP(from) : state.p, c = from || FLY.at, O = AXES.filter(a => a !== k), off = a => Math.hypot(p[O[0]] - a[O[0]], p[O[1]] - a[O[1]]);
    if (!(D.k === k && D.ok === FLY.ok && D.ver === FLY.ver && D.L.length && (c ? D.c === c && D.L.includes(c) : D.own || off(D.at) < D.r + 1))) {
      const A = FLY['q' + O[0]], B = FLY['q' + O[1]], K = FLY['q' + k], a0 = p[O[0]], b0 = p[O[1]], ok = FLY.ok, x = FLY.xtra; let r = 2.4 * Math.max(1, FLY.q), I = [];
      for (; ; r *= 1.3) { I = []; const r2 = r * r; for (let i = 0; i < N; i++) if ((ok[i] || i === x) && (A[i] - a0) ** 2 + (B[i] - b0) ** 2 <= r2) I.push(i); if (I.length >= D.n || r > 150) break; }
      if (I.length > D.n * 1.4) { const d = i => (A[i] - a0) ** 2 + (B[i] - b0) ** 2; I.sort((u, v) => d(u) - d(v)); r = Math.sqrt(d(I[D.n])); I.length = D.n; }
      I.sort((u, v) => K[u] - K[v] || u - v); D.k = k; D.ok = ok; D.ver = FLY.ver; D.at = { ...p }; D.r = r; D.keep = false;
      // 三軸彼此相關，直線的兩頭常常沒有唱片：從最後一張往外一張一張接，接到真的沒有為止（不然會太早說「到底了」）；離原本那條線最多 25 格，別的軸不要被帶太遠
      const q = Math.max(1, FLY.q), lo = .8 * Math.min(q, 2), cap = 20 * q, has = new Set(I); for (const sg of [-1, 1]) for (let c = sg < 0 ? I[0] : I[I.length - 1], g = 0; c !== undefined && g < 60; g++) {
        let m = -1, w = 1e9, m2 = -1, w2 = 1e9; const k1 = K[c], a1 = A[c], b1 = B[c]; for (let i = 0; i < N; i++) { const da = (K[i] - k1) * sg; if (da < lo || da > cap || (!ok[i] && i !== x) || has.has(i)) continue; const u = A[i] - a1, v = B[i] - b1, s2 = u * u + v * v, d2 = da * da + s2; if (d2 > cap * cap) continue; const o = Math.hypot(A[i] - a0, B[i] - b0); if (o > 25 * Math.min(q, 3)) continue; const e = Math.sqrt(d2) + .5 * o; if (s2 <= da * da * 1.6) { if (e < w) { w = e; m = i; } } else if (e < w2) { w2 = e; m2 = i; } }
        c = m >= 0 ? m : m2; if (c < 0) break; has.add(c); sg < 0 ? I.unshift(c) : I.push(c); }
      // 中段的洞：主軸隔超過 3 的，把夾在中間、離兩張連線最近的補進去（一趟掃完所有的洞，最多四趟）
      for (let t = 0, C = null; t < 4 && I.length < 140; t++) {
        const n = I.length, X = I.map(i => K[i]), W = X.map((v, j) => j && v - X[j - 1] > 3 * q ? 9 * q + .3 * (v - X[j - 1]) : 0), M = new Int32Array(n).fill(-1); if (!W.some(Boolean)) break; let add = 0;
        const R = []; for (let y = 0, m = C ? C.length : N; y < m; y++) { const i = C ? C[y] : y, v = K[i]; if (v <= X[0] || v >= X[n - 1] || (!ok[i] && i !== x)) continue; let l = 1, h = n - 1; while (l < h) { const m = (l + h) >> 1; if (X[m] > v) h = m; else l = m + 1; } if (!W[l]) continue; R.push(i); const a = I[l - 1], b = I[l], g = X[l] - X[l - 1], u = v - X[l - 1]; if (u < .8 * q || g - u < .8 * q) continue; const f = u / g, e = Math.hypot(A[i] - A[a] - (A[b] - A[a]) * f, B[i] - B[a] - (B[b] - B[a]) * f) + .25 * Math.abs(u - g / 2); if (e < W[l]) { W[l] = e; M[l] = i; add++; } }
        C = R; if (!add) break; for (let j = n - 1; j > 0; j--) if (M[j] >= 0) I.splice(j, 0, M[j]);
      }
      D.L = I.map(i => CARDS[i]);
    }
    const L = D.L, j = c ? L.indexOf(c) : -1; if (j >= 0) D.i = j; else if (!(D.keep && D.L[D.i] && Math.abs(D.L[D.i]['p' + k] - p[k]) < 6 * Math.max(1, FLY.q))) { let u = 0; while (u < L.length - 1 && L[u + 1]['p' + k] <= p[k]) u++; const a = L[u], b = L[u + 1]; D.i = a && b ? u + clamp((p[k] - a['p' + k]) / Math.max(.01, b['p' + k] - a['p' + k]), 0, 1) : u; }
    D.cam = { ...state.p }; D.s = D.j = D.i; D.c = c || null; D.c0 = c || L[Math.round(D.i)] || null; D.run = D.over = D.cs = D.sv = D.rem = 0; D.h = []; return L.length;
  }
  const dialCard = () => DIAL.L[Math.round(DIAL.i)] || null;
  // 手指推了 dy px。回傳 [位置動了多少, 輪面走幾 px]：位置由 dialMove 一格一格跟上，輪面永遠貼著手指
  function flyWheel(k, dy, t) {
    const D = DIAL; if (!passN) { const d = dy * .2, p0 = state.p[k]; outTurn(k, 0); flyPush(k === 'x' ? d : 0, k === 'y' ? d : 0, k === 'z' ? d : 0, t, .2); if (state.p[k] !== p0) tuneHiss(k, Math.abs(d)); return [state.p[k] - p0, (state.p[k] - p0) / .2]; }
    if (FLY.trip || (D.on && D.k !== k && t - D.t < 200)) return [0, 0]; if (!D.on || D.k !== k) { const o = FLY.hold && D.k === k ? D.rem : 0; dialSet(k); if (o) D.i = clamp(D.i + o, 0, D.L.length - 1); D.on = true; D.t = -9e9; }
    const dt = Math.max(8, t - D.t), v = dt > 120 ? 0 : D.sv + (dy / dt * 1000 - D.sv) * (1 - Math.exp(-dt / 45)), i0 = D.i, w = Math.round(i0); if (dt > 250 && !FLY.goal) { D.c0 = dialCard(); D.run = 0; } D.t = t; D.sv = v; D.run += dy; FLY.goal = null; FLY.still = 0; FLY.pt = t;
    const to = i0 + dy * mixv(1 / D.px, 1 / 4.8, smooth(280, 900, Math.abs(v))); D.i = clamp(to, 0, D.L.length - 1); const m = D.i - i0, rest = to - D.i; if (dialCard() !== D.c0) D.c0 = null; outTurn(k, m, Math.abs(m) > 1e-6 ? Math.abs(dy) : 0);
    D.h.push([t, D.i]); if (D.h.length > 40) D.h.splice(0, 20); if (rest) { D.over += Math.abs(dy); flyWall(k, dy); } else D.over = 0; if (Math.round(D.i) !== w && D.cs < 24) { if (FLY.g >= .2) sfxPass(); vibe(4); } if (m) tuneHiss(k, Math.min(Math.abs(m) * .8, Math.abs(dy) * .2)); return [0, rest && !m ? 0 : dy];
  }
  // 每一格：位置跟著轉到第幾張走。慢的時候一張一張卡進去；快的時候走直線，不在一張張之間左右晃
  function dialMove(dt, now) {
    const D = DIAL, L = D.L, k = 'p' + D.k, p = state.p; D.s += ((now - D.t > 150 ? Math.round(D.i) : D.i) - D.s) * (1 - Math.exp(-dt * (now - D.t > 150 ? 14 : 60)));
    D.cs += (Math.abs(D.i - (D.j ?? D.i)) / dt - D.cs) * (1 - Math.exp(-dt * 10)); D.j = D.i; const u = Math.floor(D.s), a = L[u], b = L[Math.min(L.length - 1, u + 1)], f = D.s - u, s = smooth(0, 1, f), q = smooth(7, 20, D.cs), e = 1 - Math.exp(-dt * mixv(20, 32, q)), was = p[D.k];
    p[D.k] += (mixv(a[k], b[k], mixv(s, f, q)) - p[D.k]) * e; { const rs = now - D.t > 150, rc = L[Math.round(D.s)]; for (const o of AXES) if (o !== D.k) { if (rs) D.cam[o] = p[o] += (rc['p' + o] - p[o]) * (1 - Math.exp(-dt * 10)); else p[o] += (D.cam[o] - p[o]) * e; } } state.spin[D.k] -= (p[D.k] - was) * 4.2;
  }
  // 放手：停在看到的那張。手指還很快才多滑幾張；推了超過 6 px 就一定換一張，不彈回原地；到底了還往外推，就在旁邊挑一張沒聽過的
  function dialLet(t, wheel) {
    const D = DIAL, L = D.L, n = L.length - 1, p = state.p; { const at = T => { let v = null; for (const h of D.h) if (h[0] <= T) v = h[1]; return v; }, a = at(t - 200), b = at(t - 80); if (a !== null && Math.abs(b - a) * D.px < 2 && Math.abs(D.i - b) < .5) { D.run -= (D.i - b) * D.px; D.i = b; D.sv = 0; } }   // 停穩了才放手：手指離開時滾的那幾 px 不算
    const i0 = D.i, v = t - D.t > 70 ? 0 : D.sv, kick = RM_FX || Math.abs(v) < 420 ? 0 : clamp((Math.abs(v) - 420) / 150, 0, 6) * Math.sign(v); D.on = false; let j = clamp(Math.round(D.i + kick), 0, n), c = L[j];
    if (c === D.c0 && !FLY.hold && Math.abs(D.run) >= (wheel ? .5 : 6) && !D.over) c = L[j = clamp(j + Math.sign(D.run), 0, n)]; if (D.over > 30) { const o = flyNear(p.x, p.y, p.z, 1, i => FLY.heard.has(i))[0]; if (o) { c = CARDS[o.i]; const e = L.indexOf(c); if (e >= 0) j = e; else if (j) { L.push(c); j++; } else L.unshift(c); } }
    D.rem = FLY.hold && Math.abs(i0 - j) < 1 ? i0 - j : 0; D.i = D.s = j; D.c = c; D.own = true; D.keep = !kick && L[j] === c; D.run = D.over = D.cs = 0; const d = distP(c); if (FLY.at === c) { if (d > .001) FLY.goal = { c, k: 8, d0: 1 }; if (state.radio && !playing && (AIR.said === c || AIR.dead || !state.audioOn)) radioNext(state.audioOn ? RADIO_GAP_MS : RADIO_MUTE_MS); return; }
    setTimeout(() => { if (FLY.goal?.c === c || FLY.at === c) homePlan(c); }, 50); if (!FLY.ok[c.i]) FLY.xtra = c.i; FLY.goal = { c, k: kick ? 3.4 : 11, d0: Math.max(.01, d), a: i0, b: j, L }; if (OUT.on) { tabWait(c).then(n => thumbGet(n, 24)); setTimeout(() => { if (FLY.goal?.c === c || FLY.at === c) picAhead(c); }, 220); }
  }
  // 往那個方向的下一張（方向鍵、點輪子旁的字）；還沒飛到又按，就從正要去的那張接著往前
  const stepTo = () => FLY.trip?.step ? FLY.trip.c : null;
  function flyStep(k, s, from = stepTo()) { flyWake(); if (!passN) return; outKeep(); const out = OUT.on && OUT.far, go = c => { flyTo(c, { far: false }); FLY.trip.step = 1; if (out) { FLY.trip.stay = OUT.on = OUT.far = true; OUT.t = performance.now(); } }; if (from) DIAL.c = from; dialSet(k, from); const D = DIAL, i = clamp(Math.round(D.i), 0, D.L.length - 1), at = from || FLY.at, c = D.L[at && D.L[i] === at || (D.L[i]['p' + k] - state.p[k]) * s <= 0 ? i + s : i]; if (c) { D.c = c; go(c); } else { flyWall(k, s); if (from) go(from); else flyRest(); } }
  function flyMove(dt, now) {
    const p = state.p, o = FLY.lp || (FLY.lp = { ...p });
    if (FLY.trip) flyTrip(now);
    else {
      outMove(dt); if (DIAL.on) dialMove(dt, now);
      if (passN && !FLY.at && !FLY.goal && !FLY.away && FLY.path.length && !SKY?.idle) { FLY.still += dt; if (FLY.still > .32 && DIAL.on) dialLet(now); else if (FLY.still > .32) { const w = FLY.path[FLY.path.length - 1], D = [p.x - w.px, p.y - w.py, p.z - w.pz], far = Math.hypot(...D), n = (far > 5 * (FLY.u || 1) && flyNear(p.x, p.y, p.z, 1, i => { const c = CARDS[i], x = c.px - w.px, y = c.py - w.py, z = c.pz - w.pz; return c === w || x * D[0] + y * D[1] + z * D[2] < .3 * far * Math.hypot(x, y, z); })[0]) || flyNear(p.x, p.y, p.z, 1)[0]; if (n) FLY.goal = { c: CARDS[n.i], k: 4.5, d0: Math.max(n.d, .01) }; } }   // 停在半路 0.3 秒沒動（手指停著、或手勢沒算對）：對準最近的一張，不會卡在兩張中間；推了超過 5 px 就往推的方向挑，不彈回剛剛那張
      const G = FLY.goal; if (G) { const d = distP(G.c), e = 1 - Math.exp(-dt * (RM_FX ? 30 : G.k + 4.5 * (1 - Math.min(1, d / Math.min(G.d0, 6)))));
        const h = FLY.hold && OUT.snd && DIAL.k, w0 = h && p[h]; p.x += (G.c.px - p.x) * e; p.y += (G.c.py - p.y) * e; p.z += (G.c.pz - p.z) * e; if (h) state.spin[h] -= (p[h] - w0) * 4.2; if (d < .05) { p.x = G.c.px; p.y = G.c.py; p.z = G.c.pz; FLY.goal = null; if (FLY.at !== G.c) flyArrive(G.c); } }
    }
    const mx = p.x - o.x, my = p.y - o.y, mz = p.z - o.z, jump = Math.hypot(mx, my, mz) > 30 ? 0 : 1, k = 1 - Math.exp(-dt * 12), vx = mx / dt * jump, vy = my / dt * jump, vz = mz / dt * jump; o.x = p.x; o.y = p.y; o.z = p.z; FLY.dx += (vx - FLY.dx) * k; FLY.dy += (vy - FLY.dy) * k; FLY.dz += (vz - FLY.dz) * k; FLY.sp += (Math.hypot(vx, vy, vz) - FLY.sp) * k; if (FLY.sp < .05) FLY.sp = 0;
    if (mx || my || mz) { if (jump) flyHiss(mx, my, mz, dt); for (const k of AXES) WHEELS[k]?.draw(); lastTurn = now; scheduleUpdate(); } if (FLY.at && (distP(FLY.at) > .25 * Math.max(1, FLY.q) || (DIAL.on && dialCard() !== FLY.at))) flyLeave();
  }
  // 調頻聲：放手後滑行、遠飛都照轉輪子那樣響；拖畫面、點一張飛過去只有很輕的嘯聲（雜訊由 airTick 照遠近給）
  function flyHiss(mx, my, mz, dt) {
    const T = FLY.trip, d = [mx, my, mz].map(Math.abs), k = AXES[d.indexOf(Math.max(...d))], sp = Math.hypot(mx, my, mz) / dt / 60, G = FLY.goal; if (sp < .02 || (FLY.hold && OUT.snd && !G)) return;   // 手指還在輪子上：flyWheel 自己響
    if (T?.far) tuneHiss(k, sp); else if (OUT.snd && G) { const w = G.c.clip ? 1 - .85 * nearW(distP(G.c) / FLY.q) : 1; tuneHiss(OUT.ax, sp, w, w); } else if (T || FLY.hold || G) tuneHiss(k, sp, 0, .7);
  }
  // 起飛就先抓目的地那一圈的封面，落地時已經到齊
  const picAhead = c => { for (const o of SKY?.on && SKY.ring ? SKY.ring(c, NEAR) : flyNear(c.px, c.py, c.pz, 13)) tabWait(CARDS[o.i]).then(n => picGet(n, true)); };
  // 遠飛走哪條路，起飛時就知道：沿路會經過的那幾張，小縮圖先抓好，轉過去時才來得及亮
  function wayAhead(T) { if (AIR.slow || global.navigator?.connection?.saveData) return; const got = new Set([T.c.i]); let u = .2; const go = () => { if (FLY.trip !== T) return; const n = flyNear(...wayAt(T, u), 1)[0]; if (n && !got.has(n.i)) { got.add(n.i); tabWait(CARDS[n.i]).then(c => thumbGet(c, 24)); } if ((u += .026) < .7) setTimeout(go, 16); }; setTimeout(go, 50); }
  // 手指一碰到輪子：往兩邊會先轉到的那幾張，小縮圖先抓。飛出去的頭半秒看到的就是封面，不是雪花
  function wheelAhead(k) {
    if (!passN || AIR.slow || global.navigator?.connection?.saveData) return; dialSet(k); const D = DIAL, L = D.L, j = Math.round(D.i); let o = 1;
    const go = () => { if (D.L !== L) return; for (const s of [1, -1]) { const c = L[j + s * o]; if (c) tabWait(c).then(c => { thumbGet(c, 24); if (o < 4 && FLY.g < .3) picGet(c); }); } if (++o < 13) setTimeout(go, 16); }; setTimeout(go, 0);
  }
  const wayAt = (T, u) => AXES.map((k, j) => mixv(T.a[k], T.c['p' + k], ease2(clamp((u - T.leg[j][0]) / T.leg[j][1], 0, 1))));
  // 飛去某一張。近的直接過去；遠的（骰子、搜尋、RADIO 換台）先拉遠看到整片星圖，再俯衝下去。手機開不了 3D：外面沒有東西可看，遠近都直接過去
  function flyTo(c, o = {}) {
    SKY?.onGo?.(c, o);
    flyWake(); DIAL.own = false; OUT.on = OUT.far = false; const p = state.p, d = distP(c), far = !RM_FX && THREE_OK && (o.far ?? d > 26), g0 = FLY.g; if (!far || OUT.to !== 1) OUT.to = -1; FLY.v.x = FLY.v.y = FLY.v.z = 0; flyLeave(); if (!FLY.ok[c.i]) FLY.xtra = c.i; tabNeed(c); setTimeout(() => { if (FLY.trip?.c === c) picAhead(c); }, 60); setTimeout(() => { if (FLY.trip?.c === c) homePlan(c); }, 110);
    let done; const r = new Promise(x => { done = x; }), m = !far && FLY.g < .05 ? NODES.get(c.i) : null; FLY.trip = { u: 0, e: 0, from: m ? { x: m.sx - VW.cx, y: m.sy - VW.cy, s: m.sz } : null, c, a: { ...p }, t0: performance.now(), far, u0: far && g0 > .5 ? .3 : 0, ms: RM_FX ? 260 : far ? 2700 : clamp(560 + d / FLY.q * 48, 640, 1500), d, done, g0 }; traveling = true; travelDest = c;
    if (far) {   // 三顆輪子依序轉過去（能量→質地→溫度，照前一版），前後疊一點點；差不多的那一軸不佔時間
      const T = FLY.trip, D = AXES.map(k => Math.abs(c['p' + k] - p[k])), sum = D.reduce((s, v) => s + (v > 2 ? 14 + v : 0), 0); let at = T.u0 ? .32 : .17; const all = .57 - at;
      T.leg = D.map(v => { if (v <= 2) return [at, .2]; const w = all * (14 + v) / sum, s = at; at += w; return [s, w + (at < .56 ? .035 : 0)]; }); outAim(); airWhoosh(g0 > .5 ? 1.7 : 2.4); if (FLY.path.length) wayAhead(T);
    } return r;
  }
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, ease2 = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  function flyTrip(now) {
    const T = FLY.trip, u = clamp(T.u0 + (now - T.t0) / T.ms, 0, 1), p = state.p, e = ease(u), E = T.far && wayAt(T, u);
    T.u = u; T.e = e; AXES.forEach((k, j) => { p[k] = E ? E[j] : mixv(T.a[k], T.c['p' + k], e); });
    if (RM_FX) FLY.g = 0; else { outGo(T.stay || (T.far && u < .585) ? 1 : 0, clamp((now - (T.pt || T.t0)) / 1000, .001, 1), .9, T.far ? clamp((1 - u) * T.ms / 1000, .5, 1.12) : Math.min(.9, T.ms / 1000)); T.pt = now; } if (!T.far) FLY.lift = Math.sin(Math.PI * u) * Math.min(.55, T.d / FLY.q / 24);
    if (u >= 1 && (T.stay || FLY.g === 0)) { FLY.trip = null; FLY.lift = 0; p.x = T.c.px; p.y = T.c.py; p.z = T.c.pz; flyArrive(T.c); T.done(true); if (T.stay) OUT.t = now; }
  }
  // 停穩在一張上
  function flyArrive(c, quiet) {
    traveling = false; travelDest = null; FLY.at = c; if (FLY.psQ === c) psDraw(c); FLY.push = 0; FLY.wall = OUT.snd = false; if (FLY.f !== c) flyFocus(c); if (FLY.xtra >= 0 && FLY.xtra !== c.i) FLY.xtra = -1; previewCard = c; light(c); scheduleUpdate();
    const L = FLY.path; if (L[L.length - 1] !== c) { L.push(c); if (L.length > 300) L.shift(); pathDraw(); histDraw(); } FLY.heard.add(c.i); vibe(8); flyWords(c); if (quiet) { AIR.dead = 1; radioNext(RADIO_GAP_MS); } else airArrive(c);
    if (WARP.m) setTimeout(() => { if (FLY.at === c && !WARP.m.visible) { warpTint(); WARP.tc = 1; } }, 500);   // 飛出去的光軌先在停著的時候上好色，不擠在起飛那一格
    setTimeout(() => { if (FLY.at !== c) return; for (const x of [c, ...[...(FLY.home?.keys() || [])].map(i => CARDS[i])]) if (!TAB.cut || tabNeed(x)) settleCover(x);
      if (!SKY?.on && THREE_OK && !AIR.slow && !global.navigator?.connection?.saveData) for (const o of flyAround()) if (!PICS.has(o.i)) tabWait(CARDS[o.i]).then(x => thumbGet(x, 24)); }, 900);   // 四周還沒露臉的那幾張：小縮圖先抓好，一轉輪子就輪到它們
    SKY?.onArrive?.(c); if (SKY?.on) return;
    if (FLY.path.length > 1) { hintDone(); hintOpen(c); } else { setTimeout(hintFirst, 2600); if (!state.audioOn) setTimeout(() => gateOpen(true), 1500); }
  }
  function flyLeave() {
    const c = FLY.at; if (!c) return; FLY.at = null; clearTimeout(FLY.wt); el.plate.classList.remove('on');
    if (!state.audioOn && playing) { playing = null; setNowPlaying(false); try { cfg.player?.stop?.({ fade: true }); } catch (_) {} }   // 喇叭關著、在專輯頁自己按了播放才回來的：飛走就淡掉，不會跟到下一張
  }
  // 經過（離得最近的那張換了）：盤名先換上
  function flyFocus(c) {
    const was = FLY.f; FLY.f = c; if (!c) { previewCard = null; el.draw.disabled = true; return; } previewCard = c; el.draw.disabled = false; tabNeed(c); if (was && FLY.at !== c && !FLY.over && FLY.g < .2) sfxPass(c);
    el.pb.textContent = c.card.album; psDraw(c); el.plate.style.setProperty('--cc', CELL_COLOR[c.cell]);
  }
  // 藝人那一行：寫正在放的是哪一首（底下那句介紹提到的常常是別首），年份放得下才放；喇叭關著、查不到歌名就寫年份跟類別
  function psDraw(c) {
    const k = c.card, room = Math.min(372, VW.W * .96) - 13, yr = k.year ? '　' + k.year : '', gen = (k.genres || []).slice(0, 2).map(g => GEN[g] || '').filter(Boolean).join('／'); let s = (state.audioOn && c.song) || ''; if (FLY.g > .4 && FLY.sp > 10 && FLY.at !== c) { FLY.psQ = c; el.ps.innerHTML = `${esc(k.artist)}<i>${yr}</i>${s ? `　♪ <em>${esc(s)}</em>` : ''}`; return; } FLY.psQ = null;
    if (s && wid(`${k.artist}　♪ ${s}`, 12) > room) s = s.replace(/\s*[([（].*$/, '') || s;
    el.ps.innerHTML = `${esc(k.artist)}<i>${s && wid(`${k.artist}${yr}　♪ ${s}`, 12) > room ? '' : yr}${s || !gen ? '' : '　' + gen}</i>${s ? `　♪ <em>${esc(s)}</em>` : ''}`;
  }
  const GEN = Object.fromEntries([['rock', '搖滾'], ['jazz', '爵士'], ['electronic', '電子'], ['pop', '流行'], ['soul', '靈魂'], ['folk', '民謠'], ['hiphop', '嘻哈'], ['world', '世界'], ['classical', '古典'], ['blues', '藍調'], ['soundtrack', '原聲'], ['metal', '金屬'], ['ambient', '氛圍'], ['punk', '龐克'], ['experimental', '實驗']]);
  // 停穩之後：介紹的第一句（站上每張都有），一個字一個字打出來
  // 介紹排成兩行時，在標點處換行（量實際字寬；兩邊都放得下、又最接近一半的那個標點）
  let wcv = null; const wid = (t, px) => { wcv = wcv || document.createElement('canvas').getContext('2d'); if (px) wcv.font = `${px}px 'Cubic 11','Space Mono',monospace`; else { const f = getComputedStyle(el.ph); wcv.font = `${parseFloat(f.fontSize) || 16}px ${f.fontFamily}`; } return wcv.measureText(t).width; };
  function lineCut(s) {
    const max = Math.min(372, VW.W * .96) - 13, all = wid(s.join('')); if (all <= max) return -1; let best = -1, bd = Infinity, deep = 0;   // deep：書名號、引號還沒關，不在裡面切
    for (let i = 1; i < s.length - 3; i++) {
      const c = s[i - 1]; if (/[〈《「『（(]/.test(c)) deep++; else if (/[〉》」』）)]/.test(c) && deep) deep--; if (deep || i < 4 || !(/[，；：。！？、》」〉 ]/.test(c) || /[〈《「]/.test(s[i])) || /[，；：。！？、》」〉 ⋯]/.test(s[i])) continue;
      const a = wid(s.slice(0, i).join('')); if (a > max || all - a > max) continue; const d = Math.abs(all - a * 2) + (/[，；：。！？]/.test(c) ? 0 : 110); if (d < bd) { bd = d; best = i; }
    } return best;
  }
  function flyWords(c) {      // SKY.words：星圖借給選片玩法時，可以換成別段話（長的一次打三個字、不在中間硬切）；沒給就是介紹的第一句
    const say = SKY?.words?.(c); clearTimeout(FLY.wt); if (FLY.wc === c && FLY.wo === say && el.ph.textContent && !el.ph.querySelector('u')) { el.plate.classList.add('on'); return; } FLY.wc = c; FLY.wo = say; el.ph.textContent = ''; el.plate.setAttribute('aria-busy', 'true'); el.plate.classList.add('on'); const fin = () => el.plate.removeAttribute('aria-busy');
    const go = n => { if (FLY.at !== c) return; if ((!tabNeed(c) && n < 60) || (FLY.g > .3 && !FLY.over && n < 90)) { FLY.wt = setTimeout(() => go(n + 1), 80); return; } const own = SKY?.words?.(c), long = !!own && own !== c.hook, s = [...(own ?? c.hook ?? '')], cut = long ? -1 : lineCut(s), br = (a, b) => { const x = s.slice(a, b), i = cut - a; return cut > a && cut <= b ? esc(x.slice(0, i).join('')) + '<br>' + esc(x.slice(i).join('')) : esc(x.join('')); }; if (!s.length) { fin(); return; } if (RM_FX) { el.ph.innerHTML = `<span>${br(0, s.length)}</span>`; fin(); return; }
      let k = 0; const step = () => { if (FLY.at !== c) return; k = Math.min(s.length, k + (long ? 3 : 1)); el.ph.innerHTML = `<span>${br(0, k)}</span>` + (k < s.length ? `<i></i><u>${br(k, s.length)}</u>` : ''); if (k < s.length) FLY.wt = setTimeout(step, 32); else fin(); }; step(); }; FLY.wt = setTimeout(() => go(0), RM_FX ? 0 : 240);
  }
  // 畫面下緣那一行：只有真的要說話才出現（沒聲音要點一下、篩到沒有、第一次進來）
  let hintT = 0; function hintSay(t, ms) { clearTimeout(hintT); FLY.tip = t; if (SKY?.say) { SKY.say(t); if (t && ms) hintT = setTimeout(() => hintSay(''), ms); return; } el.hint.textContent = t; el.hint.classList.toggle('is-tucked', !t); if (t && ms) hintT = setTimeout(() => hintSay(''), ms); }
  function hintOff() { if (FLY.tip && passN) hintSay(''); }
  // 頭一次來：停穩、有聲音了，還沒動過才講這一句；飛過一次就不再出現
  let hintKnown = false; try { hintKnown = global.localStorage.getItem('dipTuneLabFlew') === '1'; } catch (_) {}
  function hintFirst() { if (SKY?.on || hintKnown || FLY.tip || FLY.path.length > 1 || !FLY.at || FLY.over || !state.visible || document.activeElement === el.search) return; hintSay('點旁邊的封面　或轉輪子', 9000); }
  function hintDone() { if (hintKnown) return; hintKnown = true; try { global.localStorage.setItem('dipTuneLabFlew', '1'); } catch (_) {} }

  // 飛到第三張、停穩了，講一次「中間這張可以點」（剛出現就被滑掉的不算，最多再講兩次）；翻開過專輯的人就不用講
  const OPEN = '點中間這張　看整張專輯'; let openN = 0, openKnown = false; try { openKnown = global.localStorage.getItem('dipTuneLabOpened') === '1'; } catch (_) {}
  function hintOpen(c) { if (openKnown || FLY.path.length < 3) return; setTimeout(() => { if (openKnown || FLY.at !== c || FLY.tip || FLY.away || FLY.over || !state.visible) return; hintSay(OPEN, 5000); if (++openN > 2) openDone(); else setTimeout(() => { if (FLY.tip === OPEN) openDone(); }, 2500); }, 2000); }
  function openDone() { if (openKnown) return; openKnown = true; try { global.localStorage.setItem('dipTuneLabOpened', '1'); } catch (_) {} }

  // ── 剛剛聽過的三張：點了就飛回去 ──
  function histDraw() {
    const L = [], cur = FLY.at; for (let i = FLY.path.length - 1; i >= 0 && L.length < 3; i--) { const c = FLY.path[i]; if (c !== cur && !L.includes(c)) L.push(c); }
    el.hist.innerHTML = L.map(c => `<button type="button" data-i="${c.i}" style="--cc:${CELL_COLOR[c.cell]}" aria-label="回到 ${esc(c.card.artist)}《${esc(c.card.album)}》">${c.pic ? `<img src="${esc(c.pic)}" alt="" referrerpolicy="no-referrer" draggable="false">` : ''}</button>`).join('');
  }

  // ── 畫面：近的唱片是真的封面（DOM），遠的是星點（three.js），兩邊用同一套透視 ──
  const NODES = new Map(), PICS = new Map(); let picBusy = 0;
  function flySize() {
    const W = el.stage.clientWidth, H = el.stage.clientHeight; if (W < 2 || H < 2) return; const U = SKY?.unit?.(W, H) ?? Math.min(W / 15.6, H / 11.4, 46), cy = SKY?.mid?.(W, H, U) ?? Math.max(36 + U * 2.4, H * .4); Object.assign(VW, { W, H, cx: W / 2, cy, U, B: Math.round(U * 4.8) }); VW.fov = 2 * Math.atan(H / 2 / U / FOC) * 180 / Math.PI;
    el.lay.style.setProperty('--b', VW.B + 'px'); el.plate.style.top = (cy + U * 2.4 + 9).toFixed(1) + 'px'; for (const m of NODES.values()) m.k = ''; FLY.homeOf = null;   // 轉向、換大小：圍著的那幾張重排
  }
  function picGet(c, urgent) {
    let r = PICS.get(c.i); if (r) { PICS.delete(c.i); PICS.set(c.i, r); return r.ok ? r.im : null; }
    if (!c.pic || (picBusy > 9 && !urgent)) return null; const im = new Image(); r = { im, ok: false, fin: false }; PICS.set(c.i, r); picBusy++; im.referrerPolicy = 'no-referrer'; im.alt = ''; im.decoding = 'async'; im.draggable = false;
    const end = ok => { r.ok = ok; r.bad = !ok; if (!r.fin) { r.fin = true; picBusy--; } }; im.onload = () => { (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => end(!!im.naturalWidth)); };
    im.onerror = () => { end(false); c.picBad = (c.picBad || 0) + 1; if (c.picBad === 1) setTimeout(() => PICS.delete(c.i), 900); else { const was = c.pic; c.pic = ''; PICS.delete(c.i); if (FLY.at === c || FLY.home?.has(c.i)) settleCover(c); if (c.picBad < 9 || navigator.onLine === false) setTimeout(() => { if (c.pic) return; c.pic = was; if (!THUMB.get(c.i)?.ok) THUMB.delete(c.i); }, 8e3); } }; im.src = c.pic; setTimeout(() => { if (!r.fin) { r.fin = true; picBusy--; } }, 6000);
    if (PICS.size > 120) for (const k of [...PICS.keys()]) { if (PICS.size <= 100) break; if (!NODES.has(k)) PICS.delete(k); }
    return null;
  }
  function nodeFor(c) {
    let m = NODES.get(c.i); if (m) return m; const d = document.createElement('div'); d.className = 'fly-n'; d.style.setProperty('--cc', CELL_COLOR[c.cell]);
    d.innerHTML = `<div class="ph">${esc([...c.card.album].slice(0, 26).join(''))}</div><i class="sh"></i>`; el.lay.appendChild(d); m = { c, d, sh: d.lastChild, pic: false, z: -1 }; NODES.set(c.i, m); return m;
  }
  // 停穩了：最近的八張圍過來（沒聽過的排前面，不夠才拿聽過的補），排在封面兩側（照原本的方向：右邊的還在右邊），不躲在字後面、也不貼在眼前；一動就散回原位
  // 同一張、同一圈鄰居排過就直接拿：homePlan 在放手時先排好，畫面那一格不用再排（一次約 3 毫秒）
  const HOMES = { k: '', m: null }; function flyHome(L, c0, q) { const k = [c0.i, VW.W, VW.H, VW.U, VW.cy, q.toFixed(3), ...L.map(o => o.i * 2 + FLY.heard.has(o.i))].join(); if (HOMES.k !== k) { HOMES.m = flyHome0(L, c0, q); HOMES.k = k; } return HOMES.m; }
  function homePlan(c) { if (SKY?.on) { SKY.plan?.(c); return; } const H = flyNear(c.px, c.py, c.pz, NEAR); if (H.length) flyHome(H, c, Math.max(1.5, H.length < NEAR ? 9 : 0, H[H.length - 1].d) / 6.9); }
  function flyHome0(L, c0, q) {
    const p = posP(c0), U = VW.U, half = U * 2.4 + 3, wx = clamp(VW.W / U / 15.6, 1, 1.7), A = L.filter(o => CARDS[o.i] !== c0).sort((a, b) => FLY.heard.has(a.i) - FLY.heard.has(b.i)).slice(0, VW.W / U > 21 ? 12 : 8).map((o, j) => {
      const c = CARDS[o.i], z = clamp((p.z - c.pz) / q, -1, 4), s = FOC / (FOC + z), r = U * 1.25 * s * (1.06 - j * .025); return { i: o.i, z, r, x: (c.px - p.x) / q * U * s * wx, y: (c.py - p.y) / q * U * s, k: ((c.h >>> 3) % 97) / 97 - .5 }; });
    const top = 38 - VW.cy, side = VW.W / 2, low = VW.H - VW.cy - 8, txt = Math.min(192, side), botOf = a => Math.abs(a.x) - a.r > txt ? low : half;   // 字的兩旁還有空位（寬畫面）就放到字旁邊
    { const mid = A.filter(a => Math.abs(a.x) <= U * 1.3), cnt = s => A.filter(a => a.x * s > U * 1.3).length; let l = cnt(-1), r = cnt(1); for (const a of mid) { const s = l < r || (l === r && a.x < 0) ? -1 : 1; if (s < 0) l++; else r++; a.x = s * Math.max(Math.abs(a.x), U * .8); }   // 正上方、正下方的，往人少的那邊讓
      for (const s of [-1, 1]) { const S = A.filter(a => a.x * s > 0).sort((a, b) => Math.abs(a.x) - Math.abs(b.x)); while (S.length > (A.length > 8 ? 7 : 5)) { const a = S.shift(); a.x = -a.x; } } }
    for (let t = 0; t < 70; t++) {
      for (const a of A) {
        const gx = half + a.r * .8 - Math.abs(a.x), above = -a.y - (half + a.r * .7), room = a.y < 0 && -half - a.r * 1.7 > top;   // 上面放得下才往上讓，放不下就往兩側
        if (gx > 0 && above < 0) { if (room && -above < gx) a.y += above * .5; else a.x += (a.x < 0 || (a.x === 0 && a.k < 0) ? -1 : 1) * gx * .5; }
        { const bot = botOf(a); if (a.y > bot - a.r) a.y += (bot - a.r - a.y) * .4; } if (a.y < top + a.r) a.y += (top + a.r - a.y) * .4; const e = side - a.r * .72; if (Math.abs(a.x) > e) a.x += (Math.sign(a.x) * e - a.x) * .5;
      }
      for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || .01, m = (a.r + b.r) * .92; if (d < m) { if (d < 1) { dx = a.k; dy = b.k; } const f = (m - d) / d * .22; a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f; } }
    }
    return new Map(A.map(a => [a.i, a]));
  }
  function flyPaint(dt, now) {
    const p = state.p, U = VW.U, L = FLY.near = flyAround(), n = L.length;
    if (!n) { for (const [k, o] of NODES) { o.d.remove(); NODES.delete(k); } if (FLY.f) flyFocus(null); el.fr.style.opacity = el.aim.style.opacity = el.box.style.opacity = 0; el.plate.classList.remove('on', 'by'); for (const i of [...WAKE.keys()]) wakeDrop(i); FLY.sx = FLY.sy = 0; if (THREE_OK) flyCam(now); return; }
    const R = Math.max(L[n - 1].d, n < NEAR ? 9 : 0, 1.5); FLY.R += (R - FLY.R) * (FLY.first || FLY.g > .5 ? 1 : 1 - Math.exp(-dt * 3)); FLY.first = false; FLY.q = FLY.R / 6.9;
    // 退到外面：中間那張縮小、跟著你在星雲裡的位置走；旁邊的收掉，把星雲讓出來
    const q = FLY.q * (1 + FLY.lift), lens = Math.pow(LENS, Math.pow(FLY.g, 1.4)), nbA = 1 - smooth(.12, .5, FLY.g);
    // 換焦點：新的那張要近一成多才換，免得兩張中間一直跳
    const T = FLY.trip && !FLY.trip.far ? FLY.trip : null, top = FLY.g > .4 && FLY.sp > 10 && !FLY.at && L.slice(0, 6).find(o => THUMB.get(o.i)?.ok || PICS.get(o.i)?.ok) || L[0], cur = FLY.f && L.find(o => o.i === FLY.f.i);
    if (T) { if (T.u > .3 && FLY.f !== T.c) flyFocus(T.c); } else if (!FLY.at && (DIAL.on || (DIAL.keep && FLY.goal?.c === DIAL.c))) { const D = DIAL, j = Math.round(D.i), c = D.cs < 20 ? D.L[j] : [0, 1, -1, 2, -2].map(o => D.L[j + o]).find(c => c && (THUMB.get(c.i)?.ok || PICS.get(c.i)?.ok)) || D.L[j]; if (c !== FLY.f && (D.cs < 20 || now - FLY.ft > 70)) { const was = FLY.f; FLY.ft = now; flyFocus(c); if (was && FLY.g > .4) wakeAdd(was, now); } if (FLY.f && !L.some(o => o.i === FLY.f.i)) L.push({ i: FLY.f.i, d: distP(FLY.f) }); }   // 撥輪：轉到第幾張就是哪一張
    else if (FLY.goal?.L && !FLY.at) { const o = FLY.goal, j = Math.round(mixv(o.b, o.a, Math.min(1, distP(o.c) / o.d0))), c = j === o.b ? o.c : o.L[j] || o.c; if (c !== FLY.f && (c === o.c || now - FLY.ft > 45)) { const was = FLY.f; FLY.ft = now; flyFocus(c); if (was && FLY.g > .4) wakeAdd(was, now); } if (FLY.f && !L.some(x => x.i === FLY.f.i)) L.push({ i: FLY.f.i, d: distP(FLY.f) }); }   // 放手後照那一排往前數
    else if (!FLY.at && !FLY.over && (FLY.g < .35 || FLY.path.length || !FLY.trip) && (!cur || top.d < cur.d * .87 || (FLY.g > .5 && FLY.sp > 10 && top.i !== FLY.f.i && now - FLY.ft > 60))) { const was = FLY.f; FLY.ft = now; flyFocus(CARDS[top.i]); if (was && FLY.g > .4) wakeAdd(was, now); }   // 在外面轉：經過一張換一張
    if (FLY.g > .2 && !FLY.at && FLY.sp > 3) { starHot(L, now); if (now - FLY.ta > 70) { FLY.ta = now; if (DIAL.on) { const D = DIAL, s = Math.sign(D.sv) || 1, j = Math.round(D.i + s * D.cs * .3); for (let o = 0; o < 4; o++) { const c = D.L[j + s * o]; if (c) tabWait(c).then(c => thumbGet(c, 14)); } } else for (const k of [.3, .55]) for (const o of flyNear(p.x + FLY.dx * k, p.y + FLY.dy * k, p.z + FLY.dz * k, 2)) tabWait(CARDS[o.i]).then(c => thumbGet(c, 14)); } }
    const F = FLY.f, fd = F ? dialD(F) / FLY.q : 9, wf = Math.exp(-((fd / 1.5) ** 2)), G = FLY.goal, Tf = FLY.trip?.far && FLY.trip.u > .68 && FLY.trip, dock = FLY.at || (Tf ? Tf.c : G && FLY.g > .05 && distP(G.c) < 1.3 * FLY.q ? G.c : null), still = dock && !FLY.over && FLY.g < .6;   // dock：停穩的那張；還在飛進來的路上，就先替要停的那張排好
    // calm：圍過來的程度（0 散開、1 圍好）；idle：停久了整片輕輕晃，看得出前後
    if (still && FLY.homeOf !== dock) { const H = SKY?.ring?.(dock, NEAR) || flyNear(dock.px, dock.py, dock.pz, NEAR); FLY.homeOf = dock; FLY.home = SKY?.place?.(dock, H) || flyHome(H, dock, Math.max(H[H.length - 1].d, H.length < NEAR ? 9 : 0, 1.5) / 6.9); SKY?.ringed?.(dock, FLY.home); }   // 照目的地那一圈的大小排一次就好，中途不重排（重排會有封面瞬間換邊）
    FLY.calm = still ? (RM_FX ? 1 : Math.min(1, FLY.calm + dt * 1.5)) : RM_FX ? 0 : Math.max(0, FLY.calm - dt * 3); FLY.idle = still && FLY.at && !RM_FX ? Math.min(1, FLY.idle + dt * .4) : Math.max(0, FLY.idle - dt * 2.5);
    FLY.sx = Math.sin(now / 2300) * .55 * FLY.idle; FLY.sy = Math.cos(now / 3100) * .36 * FLY.idle; const keep = new Set(), rest = smooth(0, 1, FLY.calm); if (THREE_OK) flyCam(now);
    let nNew = FLY.pver !== FLY.ver || (FLY.at && FLY.calm >= 1) ? 26 : 2, nImg = nNew, nTh = 2; FLY.pver = FLY.ver; const pre = !OUT.far && dock && FLY.g > .05 && FLY.g < .85 && !(FLY.trip && FLY.trip.u < .6);
    for (const o of SKY?.extra ? SKY.extra(L) : L) {
      const c = CARDS[o.i], isF = c === F, h = rest > 0 && !isF && FLY.home?.get(o.i), n0 = NODES.get(o.i), pin = isF && dialing() ? 1 : 0, pn = n0 ? (n0.pn = RM_FX ? pin : (n0.pn || 0) + (pin - (n0.pn || 0)) * (1 - Math.exp(-dt * 18))) : pin, pk = DIAL.k, od = pn > .01 ? mixv(o.d, Math.abs(p[pk] - c['p' + pk]), pn) : o.d, nr = isF && OUT.on ? mixv(1, Math.min(1, 1.2 * FLY.q / (od || 1)), OUT.far ? 1 : pn) : 1, Z = (p.z - c.pz) * nr / q * (pk === 'z' ? 1 : 1 - pn); if (Z < -FOC * .62 && !h) continue;
      const s = FOC / (FOC + Math.max(Z, -FOC * .62)), w = Math.exp(-((od * nr / FLY.q / 1.5) ** 2)), birth = smooth(0, .34, 1 - od * nr / R); let X = ((c.px - p.x) * nr / q + FLY.sx * Z / FOC) * U * s, Y = ((c.py - p.y) * nr / q + FLY.sy * Z / FOC) * U * s;
      if (pn > .01) { if (pk !== 'x') X *= 1 - pn; if (pk !== 'y') Y *= 1 - pn; } if (!isF || pn > .01) { const r = Math.hypot(X, Y) || 1, k = (1 - pn) * wf * 1.9 * U * Math.exp(-r / (3.4 * U)) / r; X += X * k; Y += Y * k * .8; }   // 中間那張變大，旁邊的讓開一點
      let size = U * 2.5 * s * (1 + .92 * w) * (.35 + .65 * birth), al = Math.min(1, birth * 2.5) * (Z < -2.2 ? 1 - smooth(2.2, 4.2, -Z) : 1), sh = isF ? 0 : clamp(.04 + Z * .06 + (1 - w) * .1 + (1 - birth) * .5, 0, .8);
      if (h) { X = mixv(X, h.x + FLY.sx * (h.z + 1.5) * U * .16, rest); Y = mixv(Y, h.y + FLY.sy * (h.z + 1.5) * U * .16, rest); size = mixv(size, h.r * 2, rest); al = mixv(al, 1, rest); sh = mixv(sh, .06 + Math.max(0, h.z) * .05, rest); }
      else if (!isF && rest > 0) { al *= 1 - rest * (SKY?.on || Z < 0 || (Y > U * 1.4 && Math.abs(X) < Math.min(186, VW.W * .48)) ? 1 : .45); sh = mixv(sh, Math.max(sh, .5), rest); }   // 其他的退到後面；字後面跟貼在眼前的整張讓開（借星圖的玩法自己排旁邊那圈，其他的全收）
      if (isF && FLY.g > .3) size = mixv(size, U * 4.8 * (.84 + .16 * w), smooth(.3, .7, FLY.g));   // 在外面：中間那張大小固定一點，不跟著忽大忽小
      const go = T?.from && T.c === c; if (go) { X = mixv(T.from.x, 0, T.e); Y = mixv(T.from.y, 0, T.e); size = mixv(T.from.s, U * 4.8, T.e); al = 1; sh = 0; }   // 點的那張：從你點的地方直接滑到中間
      { const k = lens * (isF ? 1 - smooth(.35, .8, FLY.g) : 1); X = X * k + FLY.ox; Y = Y * k + FLY.oy; } size *= lens;   // 在外面：中間那張就放在定位的光點上，換一張不會左右跳
      if (isF) { if (FLY.g > 0) { size = Math.min(size, (FLY.fs || 1e9) * (OUT.far ? 1 : 1 + 8 * dt)); if (THREE_OK) { const u = !OUT.far && !FLY.over && !(FLY.trip?.u < .6) ? smooth(.55, 1, FLY.g) : smooth(.3, .7, FLY.g); AIM.up += (u - AIM.up) * (RM_FX ? 1 : 1 - Math.exp(-dt * 40)); Y -= (size / 2 + 25) * AIM.up; } const y0 = Y; Y = Math.max(Y, mixv(Y, 38 + size / 2 - VW.cy, smooth(.05, .3, FLY.g))); { const k = smooth(0, size * .6, Y - y0); if (!k && AIM.sk < .02) AIM.side = X > 0 ? -1 : 1; AIM.sk += (k - AIM.sk) * (RM_FX ? 1 : 1 - Math.exp(-dt * 8)); X += AIM.side * (size / 2 + 18) * AIM.sk * smooth(0, .3, FLY.g); } } else AIM.up = AIM.sk = 0; FLY.fs = size; }   // 往外飛只會變小；小封面浮在亮點上面，也不躲到按鈕列後面（太靠上就讓到旁邊）
      if (!isF) al *= nbA; if ((al < .02 && !(pre && (FLY.home?.has(o.i) || !FLY.home))) || Math.abs(X) > VW.W / 2 + U * 3 || Y < -VW.cy - U * 3 || Y > VW.H - VW.cy + U * 3) continue;
      if (!isF && OUT.far && THREE_OK && FLY.sp > 25 && !NODES.has(o.i)) continue;   // 正要飛出去：原本圍著的縮回去就好，不再添新的
      if (!isF && !NODES.has(o.i) && nNew-- <= 0) continue; const m = nodeFor(c); if (!n0) m.pn = pn; keep.add(o.i); tabNeed(c);
      if (!m.pic && (isF || nImg > 0)) { const im = FLY.g > .45 && !PICS.get(o.i)?.ok ? null : FLY.sp < 70 || isF || PICS.has(o.i) ? picGet(c, isF) : null; if (im) { nImg--; m.pic = true; m.d.insertBefore(im, m.sh); setTimeout(() => m.d.classList.add('has'), 240); } else if (!m.th && (FLY.g > .12 || SKY?.on) && (isF || nTh > 0) && (FLY.path.length || !FLY.trip)) { if (!THUMB.has(c.i)) nTh--; const t = thumbGet(c, isF ? 10 : 7); if (t) { nImg--; m.th = true; m.d.insertBefore(t.cloneNode(), m.sh); m.d.classList.add('has'); } } }
      m.sx = VW.cx + X; m.sy = VW.cy + Y; m.sz = size; m.d.style.transform = `translate3d(${m.sx.toFixed(2)}px,${m.sy.toFixed(2)}px,0) scale(${(size / VW.B).toFixed(4)})`;
      const op = al.toFixed(2), sv = sh.toFixed(2), z = go ? 910 : isF ? 900 : Math.round(s * 100 + w * 200) + (h && rest > .5 ? 300 : 0); if (m.op !== op) m.d.style.opacity = m.op = op; if (m.sv !== sv) m.sh.style.opacity = m.sv = sv; if (Math.abs(m.z - z) > 3) m.d.style.zIndex = m.z = z; if (m.f !== isF) { m.f = isF; m.d.classList.toggle('f', isF); }
    }
    { let n = 3; for (const [k, m] of NODES) if (!keep.has(k)) { if (n-- > 0) { m.d.remove(); NODES.delete(k); } else if (m.op !== '0') m.d.style.opacity = m.op = '0'; } }
    if (WAKE.size) wakePaint(now);
    flyFrame(dt, now, fd); aimPaint(dt, now);
  }
  // 剛剛轉過的星：亮起來再暗回去（一路亮過去，看得到轉過多少張）
  function starHot(L, now) { if (!hotAt) return; let n = 0; const t = now / 1000, r = 4.6 * FLY.q; for (const o of L) if (o.d < r && t - hotAt[o.i] > .25) { hotAt[o.i] = t; n++; } hotN += n; if (hotN && now - hotT > 50) { hotT = now; hotN = 0; geo.attributes.hot.needsUpdate = true; } } let hotN = 0, hotT = 0;
  // 轉過的那幾張：封面在自己的星星上亮一下、再暗回去，一路此起彼落。小圖還在路上的等它一下，太慢就算了
  const WAKE = new Map(), WAKE_MS = 1150;
  function wakeAdd(c, now) {   // 離剛亮的那幾張太近就不再疊一張上去（那顆星一樣會亮）
    if (WAKE.has(c.i) || !FLY.pv) return; const a = S3(c), xy = s => { FLY.pv.set(s[0], s[1], s[2]).project(camera); return [FLY.pv.x * VW.W / 2, FLY.pv.y * VW.H / 2]; }, m = xy(a), gap = VW.U * .8; for (const w of WAKE.values()) { const o = xy(S3(w.c)); if (Math.hypot(o[0] - m[0], o[1] - m[1]) < gap) return; }
    WAKE.set(c.i, { c, t: now, d: null }); if (WAKE.size > 22) wakeDrop(WAKE.keys().next().value); }
  function wakeDrop(i) { WAKE.get(i)?.d?.remove(); WAKE.delete(i); }
  function wakePaint(now) {
    const v = FLY.pv, z = VW.U * .92, far = smooth(.3, .6, FLY.g); if (!v || !far) { for (const i of [...WAKE.keys()]) wakeDrop(i); return; }
    for (const [i, w] of [...WAKE]) {
      if (!w.d) { const im = thumbGet(w.c); if (!im) { if (now - w.t > 700) wakeDrop(i); continue; } const d = w.d = document.createElement('div'); d.className = 'fly-w'; d.style.cssText = `--cc:${CELL_COLOR[w.c.cell]};width:${z.toFixed(1)}px;height:${z.toFixed(1)}px`; d.appendChild(im.cloneNode()); el.lay.appendChild(d); w.t = now; }
      const u = (now - w.t) / WAKE_MS; if (u >= 1 || w.c === FLY.f) { wakeDrop(i); continue; } const s = S3(w.c); v.set(s[0], s[1], s[2]).project(camera);
      const k = Math.min(1, .5 + u * 9), op = far * (u < .45 ? 1 : 1 - Math.floor((u - .45) / .55 * 5) / 5); w.d.style.opacity = op.toFixed(2); w.d.style.transform = `translate3d(${((v.x + 1) / 2 * VW.W - z / 2).toFixed(1)}px,${((1 - v.y) / 2 * VW.H - z / 2).toFixed(1)}px,0) scale(${k.toFixed(3)})`;
    }
  }
  // 退到外面時封面只有二三十點大：用小縮圖（約 5 KB），轉多快都來得及換
  const THUMB = new Map(), thumbOf = u => u.replace('/300x300bb.webp', '/100x100bb.webp').replace('ab67616d00001e02', 'ab67616d00004851').replace(/(f4\.bcbits\.com\/img\/a\d+)_9\.jpg/, '$1_3.jpg'); let thBusy = 0;
  function thumbGet(c, lim = 7) {
    const r = THUMB.get(c.i); if (r) return r.ok ? r.im : null; if (!c.pic || thBusy >= (AIR.slow ? 2 : lim)) return null; const im = new Image(), q = { im, ok: false }; THUMB.set(c.i, q); thBusy++; im.referrerPolicy = 'no-referrer'; im.alt = ''; im.draggable = false;
    let fin = false; const end = () => { if (!fin) { fin = true; thBusy--; } }; im.onload = () => { q.ok = true; end(); }; im.onerror = end; setTimeout(end, 5000); im.src = thumbOf(c.pic); if (THUMB.size > 260) for (const k of [...THUMB.keys()].slice(0, 40)) THUMB.delete(k); return null;
  }
  // 中間那張的雜訊：沒對準時蓋一層雪花，對準就清掉（跟聲音同一個值）
  function flyFrame(dt, now, fd) {
    const m = FLY.f && NODES.get(FLY.f.i), F = el.fr; if (!m) { F.style.opacity = 0; el.plate.classList.remove('by'); return; }
    const want = FLY.at === FLY.f ? 0 : smooth(.15, 2.6, fd); FLY.noise += (want - FLY.noise) * (1 - Math.exp(-dt * (want < FLY.noise ? 5 : 14))); const h = m.sz / 2, nz = FLY.noise * (m.pic || m.th ? 1 - .75 * smooth(.2, .7, FLY.g) : 1);   // 在外面一張換一張很快：封面到了雪花就蓋淡一點，看得出轉過哪些
    F.style.opacity = m.op; F.style.transform = `translate3d(${(m.sx - h).toFixed(2)}px,${(m.sy - h).toFixed(2)}px,0) scale(${(m.sz / VW.B).toFixed(4)})`;
    el.snow.style.opacity = nz < .02 ? 0 : Math.min(.8, nz).toFixed(2); if (nz > .02 && now - (FLY.snowT || 0) > 62) { FLY.snowT = now; const g = FLY.sg || (FLY.sg = el.snow.getContext('2d')), im = FLY.si || (FLY.si = g.createImageData(40, 40)), b = im.data; for (let i = 0; i < b.length; i += 4) { const r = Math.random(), v = r < .5 ? 10 : r * 230 | 0; b[i] = b[i + 1] = v; b[i + 2] = v + 8; b[i + 3] = 30 + r * 225; } g.putImageData(im, 0, 0); }
    if (F.fast !== FLY.sp > 12) el.lay.classList.toggle('fast', F.fast = FLY.sp > 12);
    const gp = smooth(.12, .75, FLY.g); el.plate.classList.toggle('by', !FLY.over && (FLY.g > .3 ? FLY.path.length > 0 || !FLY.trip : FLY.at === FLY.f || (FLY.sp < 40 && fd < 2.6))); el.plate.classList.toggle('out', FLY.g > .3); { const dy = Math.round(gp * (VW.H - 46 - VW.cy - VW.U * 2.4 - 9)); if (el.plate.dy !== dy) { el.plate.dy = dy; el.plate.style.transform = `translate(-50%,${dy}px)`; } }
    // 往哪邊飛，那一邊的字亮起來
    const dk = dialing() && DIAL.k, v = { r: FLY.dx, l: -FLY.dx, d: FLY.dy, u: -FLY.dy, f: -FLY.dz, b: FLY.dz }; if (dk) for (const k in v) if (!({ x: 'rl', y: 'du', z: 'fb' })[dk].includes(k)) v[k] = 0; const big = Math.max(...Object.values(v)); for (const k in v) { const on = !FLY.trip?.far && FLY.g < .2 && v[k] > 5 && v[k] > big * .5; if (el.ed[k].on !== on) { el.ed[k].on = on; el.ed[k].classList.toggle('on', on); } }
  }

  // ── 訂位（2026-12-23 店主：「轉頻道的時候可以有個亮點座標移動　很像是飛船要訂位目標」）──
  // 在外面時：亮點＝現在轉到的座標，小封面浮在它上面；瞄準框跟著亮點找，目的地一決定（放手、骰子、搜尋）就跳到那顆星上，亮點滑進框裡＝鎖定，接著就衝進去
  // 順序一定是：找 → 鎖定 → 衝。手指還按著、還在一下一下找的時候不鎖（不會一直響），真的要飛進去那一刻才鎖
  const AIM = { n: 72, ax: {}, dots: null, k: 0, lx: 0, ly: 0, lz: 0, x: 0, y: 0, h: 22, on: false, to: null, lk: 0, side: 1, sk: 0, up: 0, o: 0 };   // x、y：框離亮點多遠；h：框的半寬；to：目的地；lk：鎖定的時間；up：小封面浮起來多少；side、sk：太靠上緣時往哪邊讓、讓了多少；o：框從亮點移到封面多少
  const aimXY = c => { const g = FLY.g, w = [(c.px - 50) / 50, (50 - c.py) / 50, (c.pz - 50) / 50], G = AXES.map(k => toG(k, rawS(k, c['p' + k]))); FLY.pv.set(...w.map((v, k) => mixv(v, G[k], g))).project(camera); return [(FLY.pv.x + 1) / 2 * VW.W, (1 - FLY.pv.y) / 2 * VW.H]; };
  function aimPaint(dt, now) {
    const A = AIM, g = FLY.g, T = FLY.trip, c = T ? (T.far && T.u < .5 && g < .85 ? null : T.c) : FLY.goal ? FLY.goal.c : FLY.at && (!OUT.on || A.to === FLY.at) ? FLY.at : null, m = FLY.f && NODES.get(FLY.f.i), show = THREE_OK && FLY.pv && g > .2 && (T || !SKY?.idle) && (T || c || FLY.f);   // 遠飛：看得到整片了，框才跳到目的地（太早的話那顆星還在鏡頭後面）
    if (!show) { if (A.on) { A.on = false; A.to = null; A.lk = A.o = 0; el.aim.classList.remove('on'); el.aim.style.opacity = el.box.style.opacity = 0; } return; }
    const dx = VW.cx + FLY.ox, dy = VW.cy + FLY.oy, to = c ? aimXY(c) : [dx, dy], X = clamp(to[0], 16, VW.W - 16) - dx, Y = clamp(to[1], 16, VW.H - 16) - dy, far = Math.hypot(X, Y), e = RM_FX ? 1 : 1 - Math.exp(-dt * 18);
    if (!A.on) { A.on = true; A.x = X; A.y = Y; A.h = 30; el.aim.classList.add('on'); } if (A.to !== c) { A.to = c; A.lk = 0; }
    if (c && !A.lk && !T?.stay && (T || RM_FX ? far < 4 && !(T?.far && T.u < .5) : g > .5 && (!OUT.on || (far < 12 && !FLY.hold && outLeft() < 260)))) { A.lk = now; if (!FLY.over && !FLY.away) sfxLock(); }
    const lk = A.lk ? now - A.lk : -1, hit = lk >= 0 && !T ? 0 : 1, h0 = lk >= 0 ? 14 : c ? (OUT.on && far < 12 ? 14 + 12 * (FLY.hold ? 1 : clamp(outLeft() / OUT.stay, 0, 1)) : clamp(16 + far * .3, 16, 30)) : 21 + (RM_FX ? 0 : (now / 150 | 0) % 2 * 2), st = el.aim.style, sb = el.box.style, u = el.aim.firstChild.style;
    A.x += (X * hit - A.x) * e; A.y += (Y * hit - A.y) * e; A.h += (h0 - A.h) * e; A.o += ((m && lk >= 0 ? 1 - smooth(.5, .85, g) : 0) - A.o) * e; const out = m ? A.o : 0, h = m ? mixv(A.h, m.sz / 2 + 6, out) : A.h, bx = mixv(dx + A.x, m ? m.sx : 0, out), by = mixv(dy + A.y, m ? m.sy : 0, out), low = by + h - (VW.cy + VW.U * 2.4 + 9 + (el.plate.dy || 0));   // low：框的下緣碰到盤名多少，碰到就不畫下面那兩個角
    st.opacity = (smooth(.48, .66, g) * (m ? smooth(.45, .8, A.up) : 1)).toFixed(2); st.setProperty('--cc', CELL_COLOR[(FLY.f || T?.c || c).cell]); st.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`; const gap = m ? dy - m.sy - m.sz / 2 - 13 : 0; u.transform = `scaleY(${Math.max(0, gap).toFixed(0)})`; u.opacity = gap > 0 && Math.abs(m.sx - dx) < 3 ? 1 : 0;
    sb.opacity = smooth(.22, .5, g).toFixed(2); sb.transform = `translate3d(${bx.toFixed(1)}px,${by.toFixed(1)}px,0)`; { const B = el.box.children, a = (-h).toFixed(1), b = (h - 9).toFixed(1), cut = low > 1 && (m || FLY.path.length) ? 0 : 1; if (A.bh !== b) { A.bh = b; B[0].style.transform = `translate(${a}px,${a}px)`; B[1].style.transform = `translate(${b}px,${a}px)`; B[2].style.transform = `translate(${a}px,${b}px)`; B[3].style.transform = `translate(${b}px,${b}px)`; } if (A.bc !== cut) { A.bc = cut; B[2].style.opacity = B[3].style.opacity = cut; } } el.box.classList.toggle('lk', lk >= 0 && (lk > 260 || (lk / 65 | 0) % 2 === 0));
  }
  function skyAx() { if (!SKY) return 1; const k = SKY.idle && !FLY.trip ? 0 : 1, v = SKY.ax ?? 0; SKY.ax = v + (k - v) * (1 - Math.exp(-FLY.dt * 9)); return SKY.ax < .02 ? 0 : SKY.ax; }
  function aimScene(now, G, g) {
    const A = AIM, vis = smooth(.35, .8, g) * skyAx(), sp = [FLY.dx, FLY.dy, FLY.dz].map(Math.abs), top = Math.max(...sp); AXES.forEach((k, j) => { const m = A.ax[k], hot = top > 4 && sp[j] > top * .6 ? 1 : 0; m.lv += (hot - m.lv) * (1 - Math.exp(-FLY.dt * 9)); m.visible = vis > 0; const th = Math.min(1, camera.position.distanceTo(m.position) / 3.9) || 1; for (const j of AXES) if (j !== k) m.scale[j] = th; m.position.set(k === 'x' ? 0 : G[0], k === 'y' ? 0 : G[1], k === 'z' ? 0 : G[2]); m.material.opacity = vis * (.22 + .7 * m.lv); });
    A.dots.visible = vis > 0; A.dots.material.uniforms.uA.value = vis; A.dots.material.uniforms.uP.value = renderer.getPixelRatio();
    if (vis > .2) { const d = Math.hypot(G[0] - A.lx, G[1] - A.ly, G[2] - A.lz); if (d > .035) { const t = A.dots.geometry.attributes, n = d > .5 ? 1 : Math.min(8, Math.ceil(d / .035)); for (let i = 1; i <= n; i++) { t.position.setXYZ(A.k, mixv(A.lx, G[0], i / n), mixv(A.ly, G[1], i / n), mixv(A.lz, G[2], i / n)); t.born.setX(A.k, now / 1000); A.k = (A.k + 1) % A.n; } t.position.needsUpdate = t.born.needsUpdate = true; [A.lx, A.ly, A.lz] = G; } } else [A.lx, A.ly, A.lz] = G;
  }

  // ── 星軌：往裡面衝得多快，星就拉得多長；停下來就縮回一點 ──
  // S＝走了多遠、T＝尾巴走到哪（追著 S 跑），兩個的差就是一根光軌的長度
  const WARP = { n: 460, m: null, g: 0, v: 0, S: 0, T: 0, L: 0, w: 0 };
  function warpTick(dt, g) {
    const W = WARP, T = FLY.trip, r = RM_FX || !passN ? 0 : clamp((W.g - g) / dt, -4, 4), k = T?.far ? 1.5 : .8 + .2 * smooth(5, 25, OUT.go), pre = !RM_FX && AIM.lk && g > .9 && Math.abs(r) < .15 && Math.abs(W.L) < .25 && (T ? T.far : OUT.on && OUT.far);   // r：正的往裡衝、負的往外退；k：飛得遠的衝得猛；pre：鎖定了、還沒衝，星星先拉長一點點
    W.g = g; W.v += (r * (r > 0 ? k : 1) - W.v) * (1 - Math.exp(-dt * 16)); if (Math.abs(W.v) < .002) W.v = 0; const out = W.v < 0 || (W.L < 0 && !W.v); if (r < -.05 && g < .5) { const n = performance.now(), d = n - (W.at || -9e9); if (d > 700) W.q = clamp(d / 8000, .55, 1); W.at = n; } W.S += (W.v * (out ? 3.4 : 5.5) + (pre ? 1.8 : 0)) * dt; W.T += (W.S - W.T) * (1 - Math.exp(-dt * (out ? 7 + 9 * smooth(.6, .95, g) : g < .36 ? 4 + 14 * smooth(.36, .08, g) : g > .7 ? 4 : 4 + 9 * (1 - smooth(.2, 1.4, W.v))))); W.L = W.S - W.T; if (Math.abs(W.L) < .004) { W.L = 0; W.T = W.S; }
    const l = Math.abs(W.L), on = l > 0, back = W.L < 0, fade = smooth(.02, .2, g); if (on && !W.m.visible && !(back && W.tc)) { warpTint(); W.tc = 0; } W.w = back ? 0 : smooth(.03, .7, l) * fade; W.m.visible = on; pmat.uniforms.uDim.value = 1 - (back ? .7 * smooth(.03, .7, l) * fade : .72 * W.w); if (!on) return; const u = W.m.material.uniforms; u.uC.value.set((VW.cx + FLY.ox) / VW.W * 2 - 1, 1 - (VW.cy + FLY.oy) / VW.H * 2); u.uV.value.set(VW.W / 2, VW.H / 2); u.uS.value = Math.max(W.S, W.T); u.uL.value = l; u.uB.value = +back; u.uA.value = (back ? .65 * (W.q || 1) : .95) * smooth(.02, .35, l) * fade;
  }
  // 光軌的顏色：藍白為主，帶一點那一帶星雲的顏色
  function warpTint() { const C = WARP.m.geometry.attributes.c, k = new global.THREE.Color(), L = FLY.near; for (let i = 0; i < WARP.n; i++) { k.set(L.length ? CELL_COLOR[CARDS[L[i % L.length].i].cell] : '#bfe8ff'); const w = .55 + ((i * 37) % 70) / 155; for (let j = 0; j < 4; j++) C.setXYZ(i * 4 + j, mixv(k.r, .8, w), mixv(k.g, .92, w), mixv(k.b, 1, w)); } C.needsUpdate = true; }

  // ── 鏡頭 ──
  function flyCam(now) {
    const THREE = global.THREE, p = state.p, g = FLY.g, q = FLY.q * (1 + FLY.lift), W = [(p.x - 50) / 50, (50 - p.y) / 50, (p.z - 50) / 50], G = [toG('x', rawS('x', p.x)), toG('y', rawS('y', p.y)), toG('z', rawS('z', p.z))], me = W.map((v, k) => mixv(v, G[k], g));
    if (g > .05 && !FLY.grab && !RM_FX) FLY.az -= .063 * FLY.dt; const e1 = smooth(0, 1, g), a = FLY.az * e1, e = FLY.elv * e1, len = Math.exp(mixv(Math.log(FOC * q / 50), Math.log(FARL * (SKY?.far || 1)), g)), dir = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], pull = 1 - smooth(.6, 1, g), sw = (1 - g) * q / 50, look = [me[0] * pull + FLY.sx * sw, me[1] * pull - FLY.sy * sw, me[2] * pull];
    camera.position.set(look[0] + dir[0] * len, look[1] + dir[1] * len, look[2] + dir[2] * len); camera.up.set(0, 1, 0); camera.lookAt(look[0], look[1], look[2]); camera.near = Math.max(.002, len * .03); camera.far = 14; camera.fov = mixv(VW.fov, 42, e1) + (RM_FX ? 0 : 12 * smooth(0, 2, Math.abs(OUT.v))); camera.aspect = VW.W / VW.H;
    camera.setViewOffset(VW.W, VW.H, (SKY?.side || 0) * g - FLY.sx * VW.U * (1 - g), (VW.H / 2 - VW.cy) * (1 - g) + (SKY?.up || 0) * g - FLY.sy * VW.U * (1 - g), VW.W, VW.H); camera.updateProjectionMatrix(); { const u = pmat.uniforms; if (SKY?.grow) u.uScale.value = starU * SKY.grow; u.uG.value = g; u.uNear.value = FOC * q / 50; u.uT.value = now / 1000; u.uMe.value.set(...W); u.uGm.value.set(...G); }
    if (g > 0) { camera.updateMatrixWorld(); const v = (FLY.pv = FLY.pv || new THREE.Vector3()).set(...me).project(camera); FLY.ox = (v.x + 1) / 2 * VW.W - VW.cx; FLY.oy = (1 - v.y) / 2 * VW.H - VW.cy; } else FLY.ox = FLY.oy = 0;
    world.visible = g > .3 && !SKY?.plain; if (world.visible) { const k = smooth(.3, .95, g), k2 = smooth(.88, .98, g); world.traverse(o => { const m = o.material; if (m) m.opacity = (o.userData.o ?? (o.userData.o = m.opacity)) * (o.userData.lab ? k2 : k); }); PX.position.x = G[0]; PY.position.y = G[1]; PZ.position.z = G[2]; }
    { const k = .42 * smooth(.25, .8, g) * (1 + (RM_FX ? 0 : .1 * Math.sin(now / 170))) * (SKY ? SKY.ax ?? 0 : 1); marker.position.set(...me); marker.scale.set(k, k, 1); if (FLY.f) marker.material.color.set(CELL_COLOR[FLY.f.cell]); }
    aimScene(now, G, g); warpTick(FLY.dt, g);
  }
  function pathDraw() {
    if (!THREE_OK || !trail) return; const L = FLY.path, t = trail.geometry.attributes; L.forEach((c, i) => { t.position.setXYZ(i, (c.px - 50) / 50, (50 - c.py) / 50, (c.pz - 50) / 50); const s = S3(c); t.gal.setXYZ(i, s[0], s[1], s[2]); t.age.setX(i, Math.max(0, 1 - (L.length - 1 - i) / 24)); }); for (const k in t) t[k].needsUpdate = true; trail.geometry.setDrawRange(0, L.length);
  }
  // 停穩、圍好之後只剩很慢的晃動：一秒畫二十格就夠，手機不燙；一碰就回到全速
  function flyLoop(now) { requestAnimationFrame(flyLoop); if (!state.visible || !FLY.ready || cfg.host().hidden || (FLY.at && !FLY.trip && !FLY.goal && !FLY.hold && !FLY.over && FLY.g === 0 && FLY.calm >= 1 && now - FLY.last < 45) || (now - FLY.last < 30 && SKY?.calm?.())) return; flyTick(now); }
  function flyTick(now) {
    const dt = FLY.dt = clamp((now - (FLY.last || now)) / 1000, .001, .05); FLY.last = now; if (!VW.W) { flySize(); if (!VW.W) return; }
    flyMove(dt, now); flyPaint(dt, now); if (!FLY.away) airTick(now); if (THREE_OK) renderer.render(scene, camera); SKY?.frame?.(now);
  }

  // ── 全圖 ──
  function syncMap() { el.mapBtn?.setAttribute('aria-pressed', String(FLY.over)); el.stage?.classList.toggle('over', FLY.over); }
  function mapToggle() { sfxClick(); const on = !FLY.over; if (on) { if (FLY.trip) flyWake(); outAim(); FLY.over = true; if (!FLY.at) { const n = flyNear(state.p.x, state.p.y, state.p.z, 1)[0]; if (n) FLY.goal = { c: CARDS[n.i], k: 4.5, d0: Math.max(n.d, .01) }; } if (passN) hintSay('點一顆星就飛過去', 4000); } else { FLY.over = false; hintOff(); } syncMap(); }
  // 全圖上點一下：離手指最近的那顆星（前面的優先）
  function mapPick(x, y) {
    const v = new global.THREE.Vector3(); let best = null, bs = 30; for (let i = 0; i < N; i++) { if (!FLY.ok[i]) continue; const s = S3(CARDS[i]); v.set(s[0], s[1], s[2]).project(camera); const d = Math.hypot((v.x + 1) / 2 * VW.W - x, (1 - v.y) / 2 * VW.H - y) + (v.z - .9) * 30; if (d < bs) { bs = d; best = CARDS[i]; } } return best;
  }

  // ── 手勢：拖畫面＝飛，兩指開合＝前後，點一張＝飛過去，點中間那張＝翻開專輯 ──
  function wireFly() {
    const P = new Map(), L = el.lay, SLOP = 10; let tap = null, pin = 0, held = false; DROP.push(() => { P.clear(); tap = null; pin = 0; held = false; });   // held：這根手指有沒有在推船（全圖上按的不算）
    const free = () => { FLY.grab = false; if (held) { held = false; FLY.hold = Math.max(0, FLY.hold - 1); } }, xy = e => { const r = L.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, grab = () => { if (FLY.grab) return; FLY.grab = true; if (FLY.over) return; flyWake(); held = true; FLY.hold++; };
    L.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (e.isPrimary && P.size) { P.clear(); if (FLY.grab) free(); } if (document.activeElement === el.search) el.search.blur(); const mum = airMum(); ensureAudio(); const woke = airGesture() || mum; try { L.setPointerCapture(e.pointerId); } catch (_) {} P.set(e.pointerId, xy(e)); tap = P.size === 1 ? { t: performance.now(), xy: xy(e), far: false, woke, max: 0 } : null; if (P.size === 2) { const [a, b] = [...P.values()]; pin = Math.hypot(a[0] - b[0], a[1] - b[1]); grab(); } });
    const move = e => { let o = P.get(e.pointerId); if (!o) return; const n = xy(e), k = FLY.q / VW.U; if (tap) { const x = n[0] - tap.xy[0], y = n[1] - tap.xy[1], m = Math.hypot(x, y); tap.max = Math.max(tap.max, m); if (!tap.far) { if (m < SLOP) return; tap.far = true; grab(); o = [tap.xy[0] + x / m * SLOP, tap.xy[1] + y / m * SLOP]; } } const dx = n[0] - o[0], dy = n[1] - o[1]; if (!dx && !dy) return; P.set(e.pointerId, n);
      if (FLY.over) { FLY.az -= dx * .008; FLY.elv = clamp(FLY.elv + dy * .006, -1.2, 1.2); return; } if (!held) return;
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin > 20 && d > 20) flyPush(-dx * k / 2, -dy * k / 2, -Math.log(d / pin) * FOC * FLY.q * 1.5, e.timeStamp); pin = d; return; } if (P.size === 1) flyPush(-dx * k, -dy * k, 0, e.timeStamp); }; L.addEventListener('pointermove', move);
    // 手指點下去難免滑一點點：半秒內、沒離開 16 px 都算點
    const up = e => { if (e.type === 'pointerup') move(e); if (!P.delete(e.pointerId)) return; pin = 0; if (e.type === 'pointerup') { ensureAudio(); const woke = airGesture(), ms = performance.now() - (tap?.t || 0); if (tap && (tap.far ? tap.max < 16 && ms < 350 : ms < 700)) { FLY.v.x = FLY.v.y = FLY.v.z = FLY.push = 0; flyTap(...tap.xy, tap.woke || woke); } } if (P.size) return; tap = null; if (FLY.grab) { free(); if (!FLY.over && !FLY.trip && !FLY.away && !FLY.hold) flyLet(e.timeStamp); } };
    L.addEventListener('pointerup', up); L.addEventListener('pointercancel', up);
    L.addEventListener('wheel', e => { e.preventDefault(); if (SKY?.notap) return; if (!FLY.wh) flyWake(); FLY.wh = 1; flyPush(0, 0, clamp(e.deltaY, -60, 60) * .035 * FLY.q, e.timeStamp); clearTimeout(FLY.whT); FLY.whT = setTimeout(() => { FLY.wh = 0; if (!FLY.hold && !FLY.trip && !FLY.away) flyLet(performance.now(), true); }, 140); }, { passive: false });
    el.hist.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sfxClick(); flyTo(CARDS[+b.dataset.i], { far: false }); } });
  }
  // 出過聲了沒：還沒有的話，點中間那張先開聲音，再點才翻開專輯
  let tapSound = false; const airMum = () => state.audioOn && !tapSound && !!FLY.at && !mute(FLY.at) && !AIR.vo.has(FLY.at.i);
  let lastTap = [0, 0, -9e9]; function flyTap(x, y, woke) {
    if (SKY?.notap) return;
    const t = performance.now(); if (t - lastTap[2] < 800 && Math.hypot(x - lastTap[0], y - lastTap[1]) < 24) return;   // 連點兩下：第一下已經起飛了，第二下別打到剛移過來的另一張
    if (FLY.over) { const m = FLY.f && NODES.get(FLY.f.i), r = m ? m.sz / 2 + 4 : 0; if (FLY.at && ((m && Math.abs(x - m.sx) < r && Math.abs(y - m.sy) < r) || Math.hypot(x - VW.cx - FLY.ox, y - VW.cy - FLY.oy) < 14)) { lastTap = [x, y, t]; mapToggle(); return; } const c = mapPick(x, y); if (c) { lastTap = [x, y, t]; sfxClick(); pinned = null; flyTo(c, { far: true }); } return; }
    let best = null; for (const m of NODES.values()) { const h = Math.max(m.sz / 2, 20) + 4; if (Math.abs(x - m.sx) < h && Math.abs(y - m.sy) < h && (!best || m.z > best.z) && +m.op > .3) best = m; }
    if (!best && FLY.at) { const r = el.lay.getBoundingClientRect(), X = x + r.left, Y = y + r.top; if ([...el.plate.children].some(n => { const b = n.getBoundingClientRect(); return n.textContent && X > b.left && X < b.right && Y > b.top - 2 && Y < b.bottom + 2; })) best = { c: FLY.at }; }   // 點到盤名、藝人、那句介紹：跟點中間那張一樣
    if (!best) { if (OUT.on && OUT.far && FLY.at) OUT.t = -9e9; return; } if (best.c === FLY.at) {   // 在外面點一下星空：不等了，現在就飛進去
      if (woke || airMum()) { tapSound = true; if (!playing) airArrive(best.c); return; } emit(best.c); return; } lastTap = [x, y, t]; sfxClick(); pinned = null; flyTo(best.c, { far: false });
  }
  // 自己飛（RADIO）：旁邊還沒聽過的，順著剛剛飛的方向挑，才會一路往前走，不會在原地打轉
  function flyNext() {
    const p = state.p, L = FLY.path, a = L[L.length - 2], b = L[L.length - 1]; let h = a && b ? [b.px - a.px, b.py - a.py, b.pz - a.pz] : [Math.random() - .5, Math.random() - .5, Math.random() - .5]; const hl = Math.hypot(...h) || 1; h = h.map(v => v / hl);
    const C = flyNear(p.x, p.y, p.z, 26, i => FLY.heard.has(i) || CARDS[i] === FLY.at); let best = null, bs = -Infinity; for (const o of C) { const c = CARDS[o.i], d = [(c.px - p.x), (c.py - p.y), (c.pz - p.z)], s = -o.d / FLY.q * .55 + (d[0] * h[0] + d[1] * h[1] + d[2] * h[2]) / (o.d || 1) * 1.1 + Math.random() * .9; if (s > bs) { bs = s; best = c; } }
    if (!best && FLY.heard.size > 1) { FLY.heard.clear(); if (FLY.at) FLY.heard.add(FLY.at.i); return flyNear(p.x, p.y, p.z, 2, i => CARDS[i] === FLY.at).map(o => CARDS[o.i])[0] || FLY.at; } return best;
  }
  // 開場落在哪：從認得的地方出發——大家多半聽過的（經典 4 以上、冷門 1 以下）；十次有三次從漢字名的藝人裡挑（周杰倫、伍佰、鄧麗君、松田聖子…）
  function flyOpen() {
    const A = [], B = []; for (let i = 0; i < N; i++) { const k = CARDS[i].card, ob = +k.obscurity || 0; if (!FLY.ok[i] || !(+k.classic >= 4) || ob > 2) continue; if (ob <= 1) A.push(CARDS[i]); if (/[一-鿿]/.test(k.artist)) B.push(CARDS[i]); }
    const L = B.length && Math.random() < .3 ? B : A.length ? A : CARDS.filter((c, i) => FLY.ok[i]); return L[Math.floor(Math.random() * L.length)] || CARDS[0];
  }
  // 進場：先看到整片星圖，兩秒內俯衝到那一張（網址帶 ?q=藝人或專輯 就衝到那張）
  function flyBoot() {
    if (SKY?.boot) { SKY.boot(); return; }
    const q = new URLSearchParams(global.location.search).get('q'), hit = q ? findCards(q)[0] : null; if (hit) pinned = hit;
    FLY.g = RM_FX || !THREE_OK ? 0 : 1; flyTo(hit || FLY.start, { far: true }); if (FLY.g) flyCam(performance.now());
  }

  // ── 進出 ──────────────────────────────────────────────────────────
  let leverT = 0;
  const modeHint = () => mineOn() && !filterActive() ? '唱片櫃裡還沒有星圖上的唱片' : '沒有符合的　換個篩選或按「全部」';
  function setModeUI(animate) {
    const f = state.radio, pos = f ? 'down' : 'up';
    el.ledTop.classList.toggle('on', !f); el.ledBot.classList.toggle('on', f); el.swTop.classList.toggle('on', !f); el.swBot.classList.toggle('on', f); el.mode.setAttribute('aria-pressed', String(f));
    // 只看我的唱片櫃開著：RADIO 變「收藏電台」，撥桿下面的字換「收藏」（兩個全形字塞得進字框）
    el.swBot.textContent = mineOn() ? '收藏' : 'RADIO';
    el.mode.setAttribute('aria-label', mineOn() ? 'SCAN 自己飛／收藏電台：在唱片櫃裡自動一張接一張' : 'SCAN 自己飛／RADIO 電台：播完自動飛到旁邊下一張');
    clearTimeout(leverT); if (animate) { el.lever.dataset.pos = 'mid'; leverT = setTimeout(() => { el.lever.dataset.pos = pos; }, 70); } else el.lever.dataset.pos = pos;
  }
  function setAudioUI() { el.spk.setAttribute('aria-pressed', String(state.audioOn)); if (FLY.f) psDraw(FLY.f); SKY?.onAudio?.(state.audioOn); }
  // on：開或關；fromSpk：是不是喇叭鈕按出來的（要回寫站上的開關、這一下手勢可以武裝音訊）
  function setAudio(on, fromSpk = false) {
    on = !!on;
    if (!on) releaseSfx();
    if (fromSpk) { if (!on) state.audioOn = false; try { cfg.setAudioPref?.(on); } catch (_) {} }   // 先記成關的：播放器一停就會回報，才分得出是關掉還是播完
    if (on === state.audioOn && !fromSpk) { if (el.spk) setAudioUI(); return; }
    state.audioOn = on;
    if (el.spk) setAudioUI(); else SKY?.onAudio?.(on);
    if (!on) { stopPreview(); airPark(false); if (FLY.tip === TAP) hintSay(''); if (FLY.at && !FLY.away) radioNext(RADIO_MUTE_MS); }
    else if (fromSpk) { ensureAudio(); armPreview(); }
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
    el = { stage: host.querySelector('#tuneStage'), gl: host.querySelector('#tuneGl'), readout: host.querySelector('#tuneReadout'), spk: host.querySelector('#tuneSpk'), back: host.querySelector('#tuneBack'), msg: host.querySelector('#tuneMsg'),
      dx: host.querySelector('#tuneDx'), dy: host.querySelector('#tuneDy'), dz: host.querySelector('#tuneDz'), dcell: host.querySelector('#tuneDcell'), cellStrip: host.querySelector('#tuneCellStrip'),
      rand: host.querySelector('#tuneRand'), all: host.querySelector('#tuneAll'), lcd: host.querySelector('#tuneLcd'), mode: host.querySelector('#tuneMode'), lever: host.querySelector('#tuneLever'), hint: host.querySelector('#tuneHint'), search: host.querySelector('#tuneSearch'), searchGo: host.querySelector('#tuneSearchGo'), sugg: host.querySelector('#tuneSugg'), swTop: host.querySelector('#tuneSwTop'), swBot: host.querySelector('#tuneSwBot'), ledTop: host.querySelector('#tuneLedTop'), ledBot: host.querySelector('#tuneLedBot'), draw: host.querySelector('#tuneDraw'), console: host.querySelector('#tuneConsole'), mapBtn: host.querySelector('#tuneMap'), lay: host.querySelector('#flyLay'), fr: host.querySelector('#flyFr'), snow: host.querySelector('#flyFr canvas'), aim: host.querySelector('#flyAim'), box: host.querySelector('#flyBox'), plate: host.querySelector('#flyPlate'), pb: host.querySelector('#flyPlate b'), ps: host.querySelector('#flyPlate .s'), ph: host.querySelector('#flyPlate p'), hist: host.querySelector('#flyHist'), ed: Object.fromEntries([...host.querySelectorAll('.fly-ed')].map(n => [n.dataset.k, n])) };
    trackViewport(host);
    { const m = host.closest('#tuneModal'), f = () => { const on = !!m && m.classList.contains('open') && !host.hidden; for (const x of [m, document.body]) if (x && x.classList.contains('tune-bg') !== on) x.classList.toggle('tune-bg', on); }; f(); if (m) { new MutationObserver(f).observe(m, { attributes: true, attributeFilter: ['class'] }); new MutationObserver(f).observe(host, { attributes: true, attributeFilter: ['hidden'] }); } }   // 底色：不用 :has()，封面每次增減整頁都要重算
    wireFly();
    el.back.onclick = () => { if (FLY.away) backOut(); else cfg.onBack?.(); };
    // 喇叭鈕與站上頂欄的「自動試聽」開關是同一顆（2026-10-22 店主：切到串流後站上自動關掉網頁音源，
    // 頻率選歌就沒聲音，按喇叭也沒反應）。按下去先回寫站上的開關，再照新狀態開停。
    el.spk.onclick = () => { if (state.audioOn && npBlocked) { replayBlocked(); return; } setAudio(!state.audioOn, true); };   // 瀏覽器還沒准出聲時，按喇叭＝開聲音，不是關掉
    el.mapBtn.onclick = mapToggle;
    el.mode.onclick = () => { state.radio = !state.radio; setModeUI(true); sfxClick(); radioToggled(); };
    el.mineBtn = host.querySelector('#tuneMineBtn'); el.mineBtn.onclick = mineToggle; syncMineUI();
    let dn0 = null; el.draw.addEventListener('pointerdown', () => { dn0 = { c: FLY.at || FLY.f, t: performance.now() }; });   // 還在滑的時候按：開按下去那一刻看到的那張
    el.draw.onclick = () => { const c = (dn0 && performance.now() - dn0.t < 1200 && dn0.c) || FLY.at || (SKY?.on && FLY.trip?.c) || FLY.f; dn0 = null; if (!c) return; if (FLY.at !== c) { flyWake(); state.p.x = c.px; state.p.y = c.py; state.p.z = c.pz; flyArrive(c); } emit(c); };
    setAudioUI(); setModeUI();
    wireFilters(host);
    let data;
    // 星圖程式庫（three.js，CDN）跟卡池資料一起等，但最多等 8 秒：等不到就只用面板。
    // 2026-10-24 店主錄影：加到主畫面的 App 點進來一片白——舊寫法在呼叫端先 await three 才開始畫面板，CDN 卡住就永遠白著
    let came = false; const three = Promise.race([Promise.resolve(cfg.threeReady?.()).catch(() => {}).then(() => { came = true; }), new Promise(r => { const t0 = performance.now(), f = () => came || performance.now() - t0 > (SKY?.on ? 25000 : 8000) ? r() : setTimeout(f, 250); f(); })]);   // 類型挑片沒有星圖就不成立、選單又已經能按了：網路慢就多等一下，別中途換掉
    try { [data] = await Promise.all([loadData(), three, Promise.race([loadTable(), wait(5000)])]); } catch (e) { console.warn('[tune]', e); el.msg.textContent = '沒載到，可能是網路不穩。退回上一頁，再進來一次'; return; }
    if (SKY?.on && !(global.THREE && global.THREE.OrbitControls)) { el.msg.textContent = '星圖沒載到'; return; }   // 類型挑片一定要有星圖：沒載到就不要建成「只有面板」，它改走原本那版，頻率光譜下次進來再重載
    buildCards(data);
    if (!N) { el.msg.textContent = '卡池裡沒有座標'; return; }
    syncFilterUI(false);
    // 上次開著「只看我的唱片櫃」：等登入狀態＋唱片櫃讀回來才套用（不擋開機；沒登入就安靜地維持關）
    if (mineWant) mineTurnOn(false);
    flyMask(); { const c = flyOpen(); FLY.start = c; tabNeed(c); }
    el.msg.hidden = true;
    // 滾筒：每個前後各接一圈
    { const items = ORDER.map(k => `<span style="color:${CELL_COLOR[k]}">${NAMES[k]}</span>`); el.cellStrip.dataset.n = items.length; el.cellStrip.innerHTML = items.join('') + items.join('') + items.join(''); }
    host.querySelectorAll('.tune-drum .strip').forEach(st => { if (st.id === 'tuneCellStrip') return; const items = [...st.children].map(e => e.outerHTML); st.dataset.n = items.length; st.innerHTML = items.join('') + items.join('') + items.join(''); });
    // 輪子素材
    try { SPANS = await fetch(`${BASE}tune/wheel-spans.json?v=${AV}`).then(r => r.json()); } catch (_) { SPANS = null; }
    for (const k of ['x', 'y', 'z']) { const im = new Image(); im.src = `${BASE}tune/tile-${k}.png?v=${AV}`; TILES[k] = im; }
    try { buildScene(); } catch (e) { console.warn('[tune] 星圖建不起來，只用面板', e); THREE_OK = false; }
    if (!THREE_OK) el.mapBtn.style.display = 'none';
    host.querySelectorAll('.tune-wheel').forEach(n => { WHEELS[n.dataset.axis] = wheel(n, host.querySelector(`.tune-wcol[data-axis="${n.dataset.axis}"]`)); });
    wireSearch();
    { const again = () => { drumV++; scheduleUpdate(); }; new ResizeObserver(again).observe(el.console); global.document.fonts?.ready?.then(again); }
    global.addEventListener('popstate', onPop);
    if (state.audioOn) buildAudio();   // 喇叭關著就不要先開 AudioContext
    // 封面正在放大、專輯頁還沒蓋上來：底下的星圖先不收手勢（只留離開鍵）；等超過 8 秒還沒來，點一下就不等了
    for (const ev of ['pointerdown', 'click', 'wheel', 'keydown']) host.addEventListener(ev, e => { if (!FLY.away || el.back?.contains(e.target) || SKY?.hit?.(e.target)) return; e.stopImmediatePropagation(); e.preventDefault(); if (ev === 'pointerdown' && performance.now() - FLY.awayT > 8000) backOut(); }, { passive: false, capture: true });
    for (const ev of ['pointerdown', 'touchstart', 'keydown']) host.addEventListener(ev, () => ensureAudio(), { passive: true, capture: true });
    { let dn = null; host.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; }, { passive: true, capture: true });   // 只算「點」，拖輪子轉到別張不算
      host.addEventListener('pointerup', e => { airWake(); if (dn && !el.spk.contains(e.target) && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 10) replayBlocked(); dn = null; }, { passive: true }); }
    state.built = true; flySize(); new ResizeObserver(flySize).observe(el.stage); FLY.ready = true; requestAnimationFrame(flyLoop);
    updateScene(); flyMask(); if (!FLY.ok[FLY.start.i]) FLY.start = flyOpen(); flyBoot();
    (global.__tuneWait || wait(3500)).then(() => { let q = 0; const w = () => { if (restful() || ++q > 60) loadSubs(); else setTimeout(w, 700); }; setTimeout(w, 500); });   // 子類別的曲風樹：開場的封面、試聽先走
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
      document.addEventListener('touchmove', e => { if (lockOn && !document.body.classList.contains('has-panel') && !e.target.closest?.('.tune-sugg, .sky-scroll')) e.preventDefault(); }, { passive: false });   // has-panel：上面蓋著店裡那張的詳情，要能捲
      global.addEventListener('scroll', () => { if (lockOn && global.scrollY < LOCK_PAD - 2) global.scrollTo(0, LOCK_PAD); }, { passive: true });
    }
    inappLock(state.visible && !host.hidden);
  }
  async function start() {
    state.visible = true; FLY.away = false;
    syncInappLock();
    syncAudioFromPref();
    if (!state.built) { const qs = new URLSearchParams(global.location.search); armBoot(); }
    // 建不起來時把原因寫在畫面上（2026-10-24 店主：加到主畫面的 App 點進來一片空白，現場看不到錯誤）
    if (!state.built) { try { await (state.making || (state.making = build())); } catch (e) { console.error('[tune]', e); const host = cfg.host?.(), msg = host?.querySelector('#tuneMsg'), text = '頻率光譜載入失敗：' + (e?.message || e);
      if (msg) { msg.hidden = false; msg.textContent = text; } else if (host) host.innerHTML = `<p style="margin:0;padding:24px;min-height:50vh;background:#0b0c10;color:#e9e2c8">${esc(text)}</p>`; }
      if (!state.built) state.making = null; }   // 這次沒載到：下次進來重新載，不要一直等那次失敗的
    else { setAudioUI(); el.draw.disabled = !previewCard; resumeAfterResult();   // 從結果頁回來：同一張還在播就接著播完，不重播
      if (pendFilt) { const o = pendFilt; pendFilt = null; filterChanged(o); } }   // 不在畫面時唱片櫃變了（例如在唱片櫃頁刪了這張）；搜尋找來的那張照 stay 留著
  }
  const restful = () => !state.visible || (!!FLY.at && !FLY.hold && FLY.g === 0 && performance.now() - lastTurn > 2500);   // 停穩、手離開兩秒半：大檔挑這時候載，不跟轉輪子搶
  function stop() { clearTimeout(radioT); backFrom = null; state.visible = false; FLY.away = true; gateOpen(true); flyWake(); airPark(false); stopPreview(); releaseSfx(); inappLock(false); }

  // ── 借星圖（類型挑片的星圖版，2026-12-23 店主：「我喜歡星圖的版本」）────────────────
  // 同一片星圖、同一個引擎，不另外開一個（手機開兩個會吃不消）。借走時先記住頻率光譜停在哪，還的時候原樣放回去；
  // 頻率光譜還沒開過就當沒這回事，之後第一次進去照常開場。掛鉤 h 的欄位見 dip-sky.js
  let KEPT = null;
  function skyReset(k) {
    flyWake(); flyDrop(); clearTimeout(FLY.wt); stopPreview(); airPark(false); skyTok++; hintSay('');
    for (const m of NODES.values()) m.d.remove(); NODES.clear(); for (const i of [...WAKE.keys()]) wakeDrop(i);
    Object.assign(state.p, k ? k.p : { x: 25, y: 50, z: 50 }); state.radio = !!k?.radio; state.seen = k ? k.seen : [];
    Object.assign(FLY, { path: k ? k.path : [], heard: k ? k.heard : new Set(), at: null, f: null, xtra: k ? k.xtra : -1, g: k ? k.g : 1, az: k ? k.az : .6, elv: k ? k.elv : .448, over: false, home: null, homeOf: null, wc: null, psQ: null, rest: null, lp: null, calm: 0, idle: 0, noise: 0, lift: 0, sx: 0, sy: 0, sp: 0, dx: 0, dy: 0, dz: 0, first: true, away: true }); FLY.v.x = FLY.v.y = FLY.v.z = 0;
    Object.assign(OUT, { on: false, far: false, snd: false, again: false, go: 0, hot: 0, v: 0, a: 0, to: -1 }); Object.assign(WARP, { v: 0, S: 0, T: 0, L: 0, g: FLY.g }); Object.assign(AIM, { on: false, to: null, lk: 0, o: 0, up: 0, sk: 0 }); Object.assign(DIAL, { on: false, own: false, keep: false, c: null });
    el.aim.classList.remove('on'); el.aim.style.opacity = el.box.style.opacity = el.fr.style.opacity = 0; el.plate.classList.remove('on', 'by', 'out'); previewCard = backFrom = null; pinned = k ? k.pinned : null; npBlocked = false; AIR.said = null;
    if (THREE_OK) pmat.uniforms.uScale.value = starU;
    computePass(); flyMask(); unlight(); recolor(); if (k?.f) { flyFocus(k.f); FLY.at = k.at; previewCard = k.pc; if (k.at) light(k.at); } else flyFocus(null);
    for (const a of AXES) WHEELS[a]?.draw(); pathDraw(); histDraw(); flySize(); setModeUI(); syncMap();
  }
  function skyOn(h) {
    if (SKY === h) return; const was = SKY; if (state.built) { if (!was) KEPT = FLY.path.length ? { p: { ...state.p }, radio: state.radio, seen: state.seen, path: FLY.path, heard: FLY.heard, xtra: FLY.xtra, g: FLY.over ? 0 : FLY.g, az: FLY.az, elv: FLY.elv, at: FLY.at, f: FLY.f, pc: previewCard, pinned } : null; hintSay(''); }
    SKY = h; if (state.built) skyReset(null);
  }
  function skyOff() {
    if (!SKY) return; SKY = null; if (!state.built) return; const k = KEPT, d = skyDirty; KEPT = skyDirty = null; skyReset(k); if (k) pendFilt = d; else if (!FLY.ok[FLY.start.i]) FLY.start = flyOpen();
    syncFilterUI?.(false); syncMineUI();
  }
  const skyKit = {
    only: skyOnly, xy: skyXY, near: flyNear, to: flyTo, wait: tabWait, row: tabNeed, pic: picGet, thumb: thumbGet, clip: airFetch, lag: airLag, src: NativeSrc, out: a => RIG_N.get(a)?.out || a.destination, mute, tube: c => !c.card.previewUrl && !!TAB.yt?.has(c.h), size: flySize, light, unlight, dist: distP, aim: outAim, map: syncMap, open: emit,
    play: airArrive, sound: setAudio, replay: replayBlocked, tree: getTree, paths: getPaths, colors: CELL_COLOR, starAt: mapPick, path: pathDraw, stopAll(fade) { flyWake(); flyLeave(); stopPreview(fade); unlight(); }, get blocked() { return npBlocked; },
    get whole() { return !!AIR.noAdts; }, set whole(v) { AIR.noAdts = v; }, get three() { return THREE_OK; }, get mat() { return pmat; }, get cards() { return CARDS; }, get count() { return N; }, get vw() { return VW; }, get state() { return state; }, get fly() { return FLY; }, get nodes() { return NODES; }, get el() { return el; }, get cfg() { return cfg; }, get playing() { return playing; }, get built() { return state.built; },
  };

  global.DipTune = { sky: { on: skyOn, off: skyOff, get used() { return !!SKY; }, E: skyKit }, configure, start, stop, pickAgain, keepsPlaying, setAudio, litScreenPos, previewOf, rowReady, fitCover, hurry, restful, warpStart, CELL_COLOR, setFilter, randomPick, FILTER_OPTS, setMine, refreshMine, mineCount,
    get filter() { return { ...FILT, mine: mineOn() ? 1 : 0, matched: passN }; }, get mine() { return { on: mineOn(), want: mineWant, busy: mineBusy, size: MINE ? MINE.size : 0, onMap: mineInMap() }; },
    get state() { return state; }, findCards: q => (CARDS ? findCards(q).map(c => c.card) : []), get previewCard() { return previewCard ? previewCard.card : null; },
    lab: { FLY, AIR, RIG, TAB, VW, NODES, PICS, get el() { return el; }, get cards() { return CARDS; }, get playing() { return playing; }, get audible() { return audibleCard; }, get unlocked() { return unlocked; }, to: flyTo, near: flyNear, find: q => findCards(q)[0], map: mapToggle, next: flyNext, dist: distP, tab: tabNeed, tick: flyTick, wheel: flyWheel, DIAL, dial: dialSet, step: flyStep, ahead: wheelAhead, let: flyLet, wake: flyWake, OUT, TUNE, WAKE, AIM, WARP, get mat() { return pmat; }, get ac() { return AC; }, cut: lineCut, rig: () => RIG_N.get(AIR.a) } };
})(window);

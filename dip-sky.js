// ══ 類型挑片、猜你喜歡、心情選歌的星圖版（2026-12-23 店主：「我喜歡星圖的版本」）═══════════════════
// 跟頻率光譜同一片星圖、同一個引擎（dip-tune-fly.js 的 DipTune.sky 把它借出來）。三個玩法共用這一支，各自的題目與抽法寫在 PLAY
// （類型挑片在這裡，另外兩個在 dip-sky-play.js）。這支管：
//   一、選單：每一格輪流亮、輪流唱；點一下停在那一類、只放那一類，再點一下才往下一層（2026-12-24 店主：「點一下也可以播放該類型音樂
//       輪播的時候同類型每次播出來都會換一張專輯」）；
//   二、落地：抽到的那張放大，旁邊圍一圈同一類的，點哪張飛哪張；
//   三、每往前一步都記進瀏覽記錄（index.html 的 stepIn），手機的上一頁一步一步退。
// 類型挑片的抽法照原本（dip-genre-tree.js）：整類平均抽、頂點牌不抽、這次看過的不重複、不管冷不冷門。
// 開不了 3D、開了「減少動態」、省流量模式、店內模式：index.html 會改走原本那一版（翻牌動畫），兩版並存。
(function (global) {
  'use strict';
  const T = global.DipTune, document = global.document; if (!T?.sky || !document) return;
  const E = T.sky.E, BASE = new URL('.', document.currentScript.src).href, HTML = document.documentElement;
  let cfg = {};
  const now = () => performance.now(), wait = ms => new Promise(r => setTimeout(r, ms)), rnd = n => Math.floor(Math.random() * n);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const mk = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const plain = a => String(a || '').toLowerCase().normalize('NFKC').replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]+/gu, '');
  const nf = n => Number(n).toLocaleString('en-US');
  const code = (a, b) => { const s = `${a || ''}|${b || ''}`.toLowerCase().replace(/\//g, '-').trim(); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };      // 唱片的代號：跟引擎、小表、data/ 底下那幾份同一套

  // mode：off 沒在用、ask 在選單、wait 選好了但星圖還在載、fly 第一次飛進去、land 停在一張上（或在旁邊逛）、open 翻開專輯頁
  // still：客人在專輯頁自己按停的，退回星圖也安靜；node：停在選單的哪一格；range：從哪一格裡抽；at：現在（或正要飛去）的那張；here：真的到了沒；trail：離開選單之後走了幾步
  const S = { live: false, mode: 'off', node: '', range: '', at: null, here: false, trail: 0, hold: false, again: false, sys: false, miss: null, nap: false, ended: false, still: false, dead: '', want: '', down: false, touch: 0, lands: 0, top: 0, bot: 112 };
  const ui = {}; let C = null, ready = false, tok = 0;      // C：星圖上的每一張；tok：換了畫面就加一，慢半拍的舊動作自己作廢
  const want = { up: 0, side: 0, grow: 1, dive: 0 };

  // ── 一、分類、代表唱片、抽哪一張 ─────────────────────────────────────
  const NODE = new Map(); let treeP = null, reps = {}, skip = {}, byH = null, subsOK = false;
  function loadTree() {
    return treeP || (treeP = Promise.all([E.tree(), fetch(BASE + 'data/genre-reps.json').then(r => r.ok ? r.json() : null).catch(() => null)]).then(([t, r]) => {
      reps = r?.reps || {}; skip = r?.skip || {}; const root = { id: '', zh: '', up: null, kids: [] }; NODE.clear(); NODE.set('', root);
      const walk = (n, up) => { const o = { id: up.id ? up.id + '/' + n.id : n.id, zh: n.zh, up, kids: [] }; NODE.set(o.id, o); o.kids = (n.children || []).map(k => walk(k, o)); return o; };
      root.kids = t.genres.map(g => walk(g, root));
    }).catch(e => { treeP = null; throw e; }));
  }
  // 每張掛在哪幾格（約 2 MB）：進場就在背後載；到之前先亮上一層的範圍
  const loadSubs = () => E.paths().then(() => { subsOK = true; });
  const main = c => c.card.genres[0], deep = id => id.includes('/');
  const isIn = (c, id) => !id || (main(c) === id.split('/')[0] && (!deep(id) || (c.paths || []).some(p => p === id || p.startsWith(id + '/'))));
  function maskOf(id) {
    if (!id) return { m: null, n: C.length };
    const node = NODE.get(id); if (node.mask) return node.mask; if (deep(id) && !subsOK) return maskOf(node.up.id);
    const m = new Uint8Array(C.length); let n = 0; for (let i = 0; i < m.length; i++) if (isIn(C[i], id)) { m[i] = 1; n++; }
    return n ? (node.mask = { m, n }) : maskOf(node.up.id);
  }
  // 最上面那行放不下就從前面省，最細的那一格一定看得到
  function crumb(id) { const L = Q.path(id, S.at); if (!L.length) { ui.path.textContent = ''; return; } for (let i = 0; i <= L.length; i++) { ui.path.textContent = i < L.length ? (i ? '… › ' : '') + L.slice(i).join(' › ') : L[L.length - 1]; if (ui.path.scrollWidth <= ui.path.clientWidth && ui.path.scrollHeight <= ui.path.clientHeight + 1) break; } }
  const pathOf = id => { const L = []; for (let n = NODE.get(id); n && n.id; n = n.up) L.unshift(n.zh); return L.join(' › '); };
  // 放過哪些：同一類每次輪到都要換一張，所以記在瀏覽器裡，離開再進來、重新整理也算數。照放的先後排（上限比全部唱片還多，等於不會忘；記滿也才 250 KB）
  const HEARD = 'dipSkyHeard', played = new Set(); let heardT = 0;
  try { for (const h of JSON.parse(global.localStorage.getItem(HEARD) || '[]')) if (Number.isInteger(h)) played.add(h); } catch (_) {}
  const heardSave = () => { clearTimeout(heardT); heardT = 0; try { global.localStorage.setItem(HEARD, JSON.stringify([...played])); } catch (_) {} };
  function heard(c) { played.delete(c.h); played.add(c.h); for (const h of played) { if (played.size <= 30000) break; played.delete(h); } heardT ||= setTimeout(heardSave, 800); }
  const late = () => new Set([...played].slice(-60));      // 剛剛聽過的那幾十首
  // 那一格放哪張：先放代表唱片（排前面的常被放到），代表都放過了就換同一類其他有試聽的，整類都放過才從最久沒放的那張重來。同一層別格正要放的先跳過
  function repOf(id, not) {
    const ok = c => c && !E.mute(c) && !not?.has(c.i), L = (reps[id] || []).map(h => byH.get(h)).filter(ok), P = L.filter(c => !played.has(c.h)); if (P.length) return P[Math.floor(Math.pow(Math.random(), 1.7) * P.length)];
    let A = L; if (!deep(id) || subsOK) { const M = maskOf(id).m, no = new Set([...(skip[id] || []), ...(skip['*'] || [])]); A = [...new Set([...L, ...C.filter((c, i) => (!M || M[i]) && ok(c) && !no.has(c.h.toString(36)))])]; }      // skip：分類有疑問的，不拿來當這一類的例子（抽還是抽得到）
    const Q = A.filter(c => !played.has(c.h)); if (Q.length) return Q[rnd(Q.length)]; const by = new Map(A.map(c => [c.h, c])); for (const h of played) if (by.has(h)) return by.get(h); return A[0] || (not ? repOf(id) : null);
  }
  const seen = new Set(), isSeen = c => seen.has(c.i) || !!cfg.seen?.(c.card), unsee = L => { for (const c of L) seen.delete(c.i); cfg.unsee?.(L.map(c => c.card)); };      // 這一趟停過的、抽過的
  function draw(id) {
    const all = C.filter(c => isIn(c, id)), L = all.filter(c => !c.card.tier), A = (L.length ? L : all).filter(c => c !== S.at);
    let P = A.filter(c => !isSeen(c)); if (!P.length) { unsee(A); P = A; }      // 這一類都看過了：從頭來
    // 先照常抽，抽到聽過的才換：先換沒聽過的，都聽過了就換不是剛剛才聽的，再不行至少不是正在放的那張。換上來的都要有試聽：
    // 沒試聽的永遠算沒聽過，只說「先抽沒聽過的」的話，玩久了會一直抽到它們
    const c = P[rnd(P.length)]; if (!c || !played.has(c.h)) return c || null;
    const just = late(), can = P.filter(x => !E.mute(x)), Q = [x => !played.has(x.h), x => !just.has(x.h), x => x !== scan.cur?.c].map(f => can.filter(f)).find(L => L.length) || can;
    return Q[rnd(Q.length)] || c;
  }

  // ── 一之二、玩法 ───────────────────────────────────────────────
  // 選單、唱歌、飛、落地、一步一步退都是同一套；每個玩法只說自己的：題目寫什麼、有哪幾格、亮哪一片、輪到時放哪張、最後怎麼抽。
  // id 用「/」分段，往下一步多一段：類型挑片 jazz/bop/hard-bop、猜你喜歡 jazz/選的藝人/選的藝人、心情選歌 q_12-1/q_33-0
  const PLAY = {
    genre: {
      type: 'genre', out: '回去選', why0: '分類載不到', slide: true,      // out：落地時左上角寫什麼；why0：第一層載不到時記的原因；slide：按的那幾個字滑上去變標題
      here: () => NODE.size > 0, load: loadTree, first: '想聽哪一種？',      // here：第一層畫得出來了沒，還沒就先寫 first、等 load
      open: () => true, ok: id => !deep(id) || subsOK, need: id => (deep(id) ? loadSubs() : Promise.resolve()),      // open：這一層畫得出來了沒；ok：這一格的範圍準了沒；還沒就等 need
      title: id => (id ? NODE.get(id).zh : '想聽哪一種？'), back: id => NODE.get(id).up.zh || '全部類型', home: id => id,      // home：落地以後按左上角，退回哪一層
      path: id => (pathOf(id) || '全部類型').split(' › '), where: c => pathOf(S.range) || NODE.get(main(c))?.zh || '',
      cells: id => NODE.get(id).kids.map(k => ({ id: k.id, zh: k.zh, kids: k.kids.length, go: k.kids.length ? '進去' : '抽一張' })),
      foot: id => ({ id, dice: true, zh: id ? '就這一類，隨便一張' : '都可以，隨便一張' }),
      hint(on) { const n = ready && NODE.size ? maskOf(S.node).n : 0; return scan.pin ? `再點一下${scan.pin.go}，點別的就換一種` : !S.node ? `點一下先${on ? '聽' : '看'}，再點一下進去。喜歡就點封面` : n && (!deep(S.node) || subsOK) ? `一共 ${nf(n)} 張，再選細一點` : '再選細一點'; },
      mask: maskOf, rep: (x, not) => repOf(x.id, not), draw, at: c => homeOf(c),      // at：從上一層帶下來的那張，在這一層是哪一格的
    },
  };
  let Q = PLAY.genre; const segs = id => (id ? id.split('/').length : 0), glow = x => (Q.glow ? Q.glow(x) : Q.mask(x.id));      // glow：輪到（或停在）這一格時亮哪一片

  // ── 二、版面：中間那張多大、旁邊圍在哪裡 ─────────────────────────────────
  // 直的手機：上面一排、兩側、字的下面一排；桌機：左右各三欄；手機橫放：左邊星圖、右邊按鍵
  let G = null; const jig = i => ((i * 37) % 11 - 5) / 5, TXT = 34;
  function geo(W, H) {
    const tw = Math.min(372, W * .96) - 14, talk = !Q.talk ? 0 : H < 600 ? Math.ceil(126 / Math.floor(tw / 12)) * 15 + 6 : Math.ceil(126 / Math.floor(tw / 16)) * 20 - 40, key = [W, H, S.top, S.bot, S.side, talk].join(); if (G?.key === key) return G;
    const side = !!S.side, wide = !side && (W > H ? W >= 760 : W >= 900 && H < W * 1.2), top = S.top + 50, slots = [], rim = (x, w) => { const m = Math.max(0, W / 2 - Math.max(56, w) / 2 - 6); return clamp(x, -m, m); }, add = (p, x, y, s, w, fix) => slots.push({ p, x: fix ? x : rim(x + jig(slots.length + 1) * Math.min(7, s * .09), w), y: y + jig(slots.length + 4) * Math.min(5, s * .07), s, w: Math.max(56, w), z: fix ? -1.2 : jig(slots.length + 2) * .4 - .5 }); let B, cy;      // z：這一圈會跟著星圖慢慢晃，數字越小晃得越少
    if (wide) {
      const bot = S.bot, s = clamp(Math.round(H * .118), 70, 104), pitch = s + TXT + 18, room = H - top - bot; B = clamp(Math.min(W * .22, room * .44), 150, 320); cy = top + Math.max(6, (room - B - 96 - talk) / 2) + B / 2;
      const shy = Math.max(0, 196 - (B / 2 + 62 - 17)); for (let j = 0; ; j++) { const x = B / 2 + 62 + s / 2 + j * (s + 48); if (x + s / 2 + 12 > W / 2) break; for (let r = 0; r < 3; r++) { const y = (r - 1) * pitch + 10, low = r === 2 ? shy : 0; if (x + low + s / 2 + 12 > W / 2 || cy + y - s / 2 < top || cy + y + s / 2 + TXT > H - bot + 20) continue; for (const k of [-1, 1]) add(Math.hypot(x * .8, y) + (r === 1 ? -40 : 0), k * (x + low), y, s, s + 34); } }
      slots.sort((a, b) => a.p - b.p); slots.length = Math.min(slots.length, 14);
    } else if (side) {
      H -= S.bot; const s = clamp((H - 54) / 3 - TXT - 8, 42, 72); B = clamp(Math.min(H * .58, W * .42), 120, 230); cy = 50 + (H - 58) / 2; const w = (W - B) / 2;
      for (let r = 0; r < 3; r++) for (const k of [-1, 1]) add(r === 1 ? 0 : 1, k * (B / 2 + w / 2), 50 + (r + .5) * (H - 54) / 3 - TXT / 2 - cy, s, w - 10, true);
      slots.sort((a, b) => a.p - b.p);
    } else {
      const room = H - top - S.bot, s = clamp(Math.round(room * .115), 50, 100), plate = (H < 600 ? 50 : 92) + talk, rows = clamp(Math.floor((room - plate - 140) / (s + TXT)), 0, 2); B = clamp(room - rows * (s + TXT) - plate - 34, 116, Math.min(W * .52, 300)); const slack = Math.max(0, room - rows * (s + TXT) - plate - 34 - B), y0 = top + slack * .1;      // rows：分割畫面那種很矮的，上下兩排放不下就不放
      cy = y0 + (rows ? s + TXT : 0) + 10 + slack * .26 + B / 2; const row = (n, y, p) => { for (let i = 0; i < n; i++) add(p + Math.abs(i - (n - 1) / 2) * -.1, ((i + .5) / n - .5) * W, y - cy, s, W / n - 8); };
      if (rows) row(clamp(Math.floor(W / 112), 3, 5), y0 + s / 2, 2); if (rows > 1) row(W >= 360 ? clamp(Math.floor(W / 94), 4, 6) : 3, cy + B / 2 + 9 + plate + 8 + slack * .3 + s / 2, 1);
      const w = (W - B) / 2, q = Math.min(s, w - 22); if (q >= 44) { const two = B + slack * .5 >= 2 * (q + TXT) + 8; for (const k of [-1, 1]) for (const y of two ? [-(q + TXT + 8) / 2, (q + TXT + 8) / 2] : [0]) add(0, k * (B / 2 + w / 2 + 1), y - TXT / 2 + 4, q, w - 10, true); }
      slots.sort((a, b) => a.p - b.p);
    }
    return G = { key, W, H, B, cy, slots, wide, side };
  }
  const lay = { k: 0, t: 0 };      // k：0 在外面看整片、1 停在一張上
  function toLay(k, ms) { const a = lay.k, t0 = now(), t = ++lay.t; const go = () => { if (t !== lay.t || !ready) return; const u = ms ? clamp((now() - t0) / ms, 0, 1) : 1; lay.k = mix(a, k, ease(u)); E.size(); if (u < 1) requestAnimationFrame(go); }; go(); }
  // 同一位樂手的三重奏、四重奏、合作算同一位：旁邊一圈才不會兩個 Bill Evans
  const artist = c => c.ak || (c.ak = plain(String(c.card.artist).split(/\s*(?:&|,|、|\/|\bfeat\b|\bfeaturing\b|\bwith\b|\band (?:his|the|friends)\b)\s*/i)[0].replace(/\s+(?:trio|quartet|quintet|sextet|septet|octet|orchestra|big band|group|ensemble)$/i, '')) || plain(c.card.artist)), RING = new Map(), shown = new Set();
  // 旁邊那一圈：同一類、有試聽、一位藝人一張、還沒看過的先；回到同一張，還是原來那一圈
  function ringOf(c) {      // 轉向、改視窗大小：原來那幾張留著，位子變多才補
    const n = geo(E.vw.W, E.vw.H).slots.length, key = S.range + '|' + c.i, out = RING.get(key) || []; if (out.length >= n || out.all) return out;
    const has = new Set([c.i, ...out.map(o => o.i)]), who = new Set([artist(c), ...out.map(o => artist(C[o.i])), ...(Q.ban?.() || []).map(a => artist({ card: { artist: a } }))]);
    const take = (skip, dup) => { if (out.length >= n) return; for (const o of E.near(c.px, c.py, c.pz, 64, i => has.has(i) || skip(C[i]))) { if (out.length >= n) return; const a = artist(C[o.i]); if (!dup && who.has(a)) continue; who.add(a); has.add(o.i); out.push(o); } };
    take(x => E.mute(x) || shown.has(x.i) || seen.has(x.i)); take(x => E.mute(x)); take(x => E.mute(x), true); if (out.length < 3) take(() => false, true);
    out.all = out.length < n; RING.set(key, out); return out;
  }
  // 在星圖上是右邊的就放右邊、上面的放上面：先照順序放，再兩兩對調到最順
  function placeOf(c, L) {
    const g = geo(E.vw.W, E.vw.H), N = L.filter(o => o.i !== c.i).slice(0, g.slots.length), Q = g.slots.slice(0, N.length), out = new Map(), PI2 = Math.PI * 2;
    const a = N.map(o => Math.atan2(C[o.i].py - c.py, C[o.i].px - c.px)), b = Q.map(s => Math.atan2(s.y, s.x)), who = Q.map((_, j) => j), off = (j, i) => { const d = Math.abs(b[j] - a[i]) % PI2; return d > Math.PI ? PI2 - d : d; };
    for (let t = 0, any = true; any && t < 8; t++) { any = false; for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) if (off(i, who[j]) + off(j, who[i]) + .001 < off(i, who[i]) + off(j, who[j])) { [who[i], who[j]] = [who[j], who[i]]; any = true; } }
    Q.forEach((s, j) => { const i = N[who[j]].i; out.set(i, { i, z: s.z, r: s.s / 2, x: s.x, y: s.y, k: ((C[i].h >>> 3) % 97) / 97 - .5, w: s.w }); }); return out;
  }

  // ── 三、給引擎的掛鉤 ─────────────────────────────────────────────
  const H = {
    on: true, plain: true, idle: true, notap: true, up: 0, side: 0, far: 1, grow: 1, ax: 0,
    unit: (W, h) => mix(Math.min(W / 15.6, h / 11.4, 46), geo(W, h).B / 4.8, lay.k), mid: (W, h) => geo(W, h).cy,
    boot, landed: () => S.mode === 'land', onReturn,
    onGo: c => { if (S.live) enter(c); }, onArrive: c => { if (S.live) arrive(c); },
    onEnd: c => { S.ended = true; if (S.mode === 'land' && c === S.at) tip(DONE); },
    onAudio: on => { ui.spk?.setAttribute('aria-pressed', String(!!on)); if (!on) { hush(.15); say(''); } sub(); },
    say: t => { if (/開聲音/.test(t)) say('點一下開聲音'); else if (/沒有試聽/.test(t)) { if (S.mode === 'land' && S.at && !E.mute(S.at)) { ui.tip.hidden = false; tip(DUD); } } else if (!t && !S.nap) say(''); },
    ring: ringOf, place: placeOf, ringed: (c, m) => { for (const i of m.keys()) shown.add(i); }, plan() {},
    extra: L => { const F = E.fly, t = F.trip && !F.trip.far ? F.trip.c.i : -1, add = [], has = new Set(L.map(o => o.i)); for (const i of [...(F.home?.keys() || []), t]) if (i >= 0 && !has.has(i)) { has.add(i); add.push({ i, d: E.dist(C[i]) }); } return add.length ? [...L, ...add] : L; },
    air: () => S.mode === 'land' && (E.fly.hold || E.fly.sp > 4) && !E.fly.trip ? 3 : S.mode === 'land' || S.mode === 'fly' ? 1 : 0,      // 在選單上不要抓旁邊的歌；停著只抓這一張
    words: c => glue(Q.words?.(c)),      // 中間那張底下寫什麼（沒有就是介紹的第一句）
    calm: () => S.mode === 'ask' && !E.fly.grab && now() - S.moved > 1100, hit: el => !!ui.root?.contains(el) && !!el.closest?.('.sky-top'), frame,
  };
  S.moved = 0;
  let fT = 0;
  function frame(t) {
    const dt = clamp((t - fT) / 1000, .001, .1), F = E.fly; fT = t;
    { const k = S.fresh ? 1 : 1 - Math.exp(-dt * 7); S.fresh = false; H.up += (want.up - H.up) * k; H.side += (want.side - H.side) * k; } { const g = want.grow * (now() < want.dive ? .5 : 1); H.grow += (g - H.grow) * (1 - Math.exp(-dt * (g < H.grow ? 16 : 4))); }
    if (S.mode === 'ask' && F.g > .5 && F.f) F.f = null;                          // 退到外面以後，剛剛那張的小封面收掉
    if (S.carry && S.off && CLIP.cur?.c === S.carry && (!F.trip || F.trip.u > .75)) hush(.6);      // 飛到了：引擎從同一個位置接著唱，這邊淡出。S.off＝已經起飛（還沒起飛的那一拍也沒有 trip，不能當成飛到）
    const far = !!F.trip?.far; if (far !== S.far) { S.far = far; ui.app?.classList.toggle('sky-far', far); H.notap = far || S.mode !== 'land'; }
    pinPaint(); markPaint(); namePaint(dt);
  }

  // ── 四、短片段：正在唱的跟下一格的，走站上同一個播放器的出口（音量一樣是 50%）────────────
  const CLIP = { got: new Map(), cur: null, dec: null, tok: 0, bad: 0, cut: 0 };      // bad：連續幾首載不下來；cut：連續幾首剪短的檔解不開
  function decode(raw, all) {      // 解出來只留要唱的那幾秒（all：整首都要）
    const O = global.OfflineAudioContext || global.webkitOfflineAudioContext, d = CLIP.dec || (CLIP.dec = new O(2, 1, 44100));
    return new Promise((ok, no) => { const p = d.decodeAudioData(raw, ok, no); p?.then?.(ok, no); }).then(b => { const n = Math.round(6.4 * b.sampleRate); if (all || b.length < n * 1.3) return b; const o = d.createBuffer(b.numberOfChannels, n, b.sampleRate); for (let i = 0; i < b.numberOfChannels; i++) o.copyToChannel(b.getChannelData(i).subarray(0, n), i); return o; });
  }
  async function clipGet(c, sig) {      // 剪短的檔解不開：這首改抓整個檔；連兩首都這樣，這趟就都抓整個
    const cut = !E.whole, raw = await E.clip(c.aud, 6.4, sig);
    try { const b = await decode(raw); if (cut) CLIP.cut = 0; return b; } catch (e) { if (!cut || sig.aborted) throw e; if (++CLIP.cut > 1) E.whole = true; const r = await fetch(c.aud, { mode: 'cors', signal: sig }); if (!r.ok) throw e; return decode(await r.arrayBuffer()); }
  }
  const P = () => E.cfg?.player || cfg.player, running = () => P()?.debugState?.().ctx === 'running';
  function clipOf(c) {
    if (!c || !E.state.audioOn) return Promise.resolve(null);
    let j = CLIP.got.get(c.i); if (j) return j.p;
    j = { ac: new AbortController(), done: false }; CLIP.got.set(c.i, j);
    j.p = (async () => { await E.wait(c); if (!c.aud || E.mute(c) || j.ac.signal.aborted) return null; return clipGet(c, j.ac.signal); })()
      .catch(() => null).then(b => { j.done = true; if (!b && CLIP.got.get(c.i) === j) CLIP.got.delete(c.i); if (b) CLIP.bad = 0; else if (!E.mute(c) && !j.ac.signal.aborted && ++CLIP.bad > 2 && S.live && S.mode === 'ask' && E.state.audioOn && !ui.say.textContent) say('聲音載不到'); return b; });
    if (CLIP.got.size > 6) for (const [i, o] of CLIP.got) { if (o.done && i !== c.i) { CLIP.got.delete(i); break; } }
    return j.p;
  }
  // 停在一類上的時候放整首（30 秒）：先唱手上那幾秒，整首抓到了從同一個位置接下去。一次只留一首在路上
  const LONG = { c: null, p: null, ac: null };
  function longOf(c) {
    if (LONG.c === c) return LONG.p; longDrop(); if (!c || !E.state.audioOn || E.mute(c)) return Promise.resolve(null); const ac = LONG.ac = new AbortController(); LONG.c = c;
    return LONG.p = (async () => { await E.wait(c); if (!c.aud || ac.signal.aborted) return null; const r = await fetch(c.aud, { mode: 'cors', signal: ac.signal }); return r.ok ? decode(await r.arrayBuffer(), true) : null; })().catch(() => null).then(b => { if (!b && LONG.ac === ac) LONG.c = LONG.p = null; return b; });
  }
  function longDrop() { LONG.ac?.abort(); LONG.c = LONG.p = LONG.ac = null; }
  function clipDrop(keep) { for (const [i, j] of CLIP.got) if (!j.done && i !== keep) { j.ac.abort(); CLIP.got.delete(i); } }      // 換地方了：還在路上的不要了
  function hush(sec = .35) { CLIP.tok++; const v = CLIP.cur; CLIP.cur = null; if (!v) return; const t = v.a.currentTime; try { const g = v.g.gain, x = g.value; g.cancelScheduledValues(t); g.setValueAtTime(x, t); g.setTargetAtTime(0, t, sec / 3); v.s.stop(t + sec * 1.7); } catch (_) {} }
  // 瀏覽器還沒准出聲（直接打開這一頁、剛從別的 App 回來）：寫出來請人碰一下，碰了就馬上唱現在這張
  function sing(c, buf, at = 0) {      // at：從第幾秒接（換成整首的時候）
    hush(); if (!buf || !E.state.audioOn || !S.live) return; const k = CLIP.tok, t0 = now();
    const go = () => {
      if (k !== CLIP.tok || !S.live || document.hidden) return; let a = null; if (running()) try { a = P().audioContext(); } catch (_) {}
      if (!a || a.state !== 'running') { if (now() - Math.max(t0, S.touch) < 1700 && (S.touch || global.navigator.userActivation?.hasBeenActive !== false)) { setTimeout(go, 60); return; } S.due = c; say('點一下開聲音'); return; }
      say(''); S.due = null; S.ate = false; const s = E.src(a), g = a.createGain(), t = a.currentTime, end = t + buf.duration - at, v = { a, s, g, c, buf, t0: t - at }; s.buffer = buf; s.connect(g).connect(E.out(a)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .3); g.gain.setValueAtTime(.5, Math.max(t + .31, end - .6)); g.gain.linearRampToValueAtTime(0, end - .02);
      s.onended = () => { if (CLIP.cur === v) { CLIP.cur = null; CLIP.done = c; } }; s.start(t, at); CLIP.cur = v; CLIP.sung = c; CLIP.done = null;
    }; go();
  }
  // 站上的播放器要知道「誰在唱」：別人要出聲、切去別的 App、被別的音樂搶走時，它會叫這裡閉嘴
  const guest = { playing: () => !!CLIP.cur, holding: () => S.live && S.mode === 'ask' && scan.live && E.state.audioOn, stop: why => hush(why === 'hidden' || why === 'close' ? .03 : .25) };
  function say(t) { if (ui.say && ui.say.textContent !== t) { ui.say.textContent = t; ui.spk.setAttribute('aria-label', '聲音' + (t ? '：' + t : '')); } }
  const asks = () => /點/.test(ui.say.textContent);      // 正請人「點一下」：這時按喇叭是照做，不是要關掉
  // 現在這一格從頭再唱一次（剛准出聲、剛從別的 App 回來、剛按開喇叭）
  function replay(delay = 0) { const u = scan.cur; if (u && CLIP.done !== u.c) { u.x.next = u.c; u.x.redo = true; } scanGo(scan.k, delay); }      // 整首放完的就接下一張
  // 手一碰：該接著唱的接著唱
  function touched() {
    S.touch = now(); scan.idle = 0; if (!S.live || document.hidden) return;
    if (asks()) { if (!S.ate) S.woke = now(); S.ate = true; }      // 請人點一下才出聲的那一下：最多算第一下（停在那一類），不會直接進去。只讓一次：聲音一直起不來的手機，再點就照算
    if (S.nap) { S.nap = false; say(''); if (S.mode === 'ask') replay(); else if (S.mode === 'land') { const c = S.at; setTimeout(() => { if (S.live && S.mode === 'land' && E.fly.at === c && !E.fly.trip && !P()?.debugState?.().playing) E.play(c); }, 140); } return; }
    if (S.due) { S.due = null; say(''); if (S.mode === 'ask' && !S.busy) replay(); }
  }
  function sleep() { if (!S.live) return; S.nap = S.mode === 'ask' ? scan.L.length > 0 : S.mode === 'land' && !S.ended && !S.still && !!S.at && !E.mute(S.at); scanStop(); hush(.03); }
  document.addEventListener('visibilitychange', () => {
    if (!S.live || S.mode === 'open') return; if (document.hidden) { sleep(); return; } if (!S.nap) return; if (S.mode === 'land' && S.ended) { S.nap = false; return; }
    setTimeout(() => { if (!S.nap || document.hidden || !S.live) return; if (!E.state.audioOn || (S.mode === 'ask' && running())) { S.nap = false; if (S.mode === 'ask') replay(300); } else if (P()?.debugState?.().playing) S.nap = false; else say('點一下繼續聽'); }, 350);
  });
  global.addEventListener('pagehide', sleep);

  // ── 五、星星上的封面（選單輪播時那一張）────────────────────────────────
  let pins = [];
  function pin(c, cell) {
    const p0 = pins.find(p => p.c === c && !p.dead); if (p0) { if (cell) p0.cell = cell; return; } const kb = pins.some(p => !p.dead && byKey(p.b)); pinDrop();
    const k = c.card, el = mk('<div class="sky-pin"><button type="button"></button><span class="cap"><b></b><i></i></span></div>'), b = el.firstChild, th = E.thumb(c, 30); b.setAttribute('aria-label', `就聽這張：${k.artist}《${k.album}》`); el.querySelector('b').textContent = k.artist; el.querySelector('i').textContent = c.song ? '♪ ' + c.song : k.album;
    const face = () => { if (th) b.appendChild(th.cloneNode()); if (c.pic) { const im = new Image(); im.alt = ''; im.draggable = false; im.referrerPolicy = 'no-referrer'; im.onload = () => im.classList.add('ok'); im.src = c.pic; b.appendChild(im); } }; face();
    el.onclick = e => { if (now() - (scan.air || -1e9) < 500) return; const o = lateAt(e, 280) || p; tapPin(o.c, o.cell); };      // scan.air：手指是在空白的地方放開的，封面剛好這時才冒到手指底下，不算按到它
    el.addEventListener('pointerdown', () => { scan.press = now(); }); ui.pins.appendChild(el); if (kb) b.focus({ preventScroll: true }); const p = { c, cell, el, b, cap: el.lastChild }; pins.push(p);
    if (!c.pic) void E.wait(c).then(() => { if (p.dead || !c.pic) return; face(); if (c.song) { el.querySelector('i').textContent = '♪ ' + c.song; p.w = p.W = 0; } });      // 封面跟歌名晚一點才到的，到了補上
    b.onpointermove = e => { if (e.pointerType === 'mouse' && S.mv) p.over = true; }; b.onpointerleave = () => { p.over = false; };      // 真的把滑鼠移上來才算，封面自己跳到滑鼠底下不算
  }
  // 看準了要按，封面卻剛好換走：半秒內點在原來那個位置，照樣算點到剛剛那張；新的那張剛好蓋在同一個地方，頭 0.28 秒也算舊的（來不及是看到新的才按）
  function lateAt(e, ms) { const at = e.timeStamp || now(), r = ui.pins.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return pins.find(p => p.dead && p.s && at - p.dead < ms && Math.abs(x - p.x) < p.s / 2 && Math.abs(y - p.y) < p.s / 2); }
  function lateTap(e) { if (S.mode !== 'ask' || S.busy || !ui.root) return false; const p = lateAt(e, 560); if (p) tapPin(p.c, p.cell); return !!p; }
  function pinDrop() { for (const p of pins) if (!p.dead) { p.dead = now(); p.el.classList.add('out'); setTimeout(() => p.el.remove(), 340); setTimeout(() => { pins = pins.filter(o => o !== p); }, 600); } }
  function pinPaint() {
    if (!pins.length) return; const A = S.area || { top: 52, bot: E.vw.H * .5, right: E.vw.W }, W = Math.min(E.vw.W, A.right), vis = clamp((E.fly.g - .55) / .3, 0, 1), s = clamp((A.bot - A.top) * .38, 78, W > 560 ? 168 : 136), h = s / 2;
    for (const p of pins) {
      const v = E.xy(p.c); if (!v) continue; const x = clamp(v.x, h + 14, W - h - 14), y = clamp(v.y, A.top + h + 2, Math.max(A.top + h + 2, A.bot - h - 46)); p.x = p.x === undefined ? x : p.x + (x - p.x) * .3; p.y = p.y === undefined ? y : p.y + (y - p.y) * .3;
      const w = p.w || (p.w = p.cap.offsetWidth), m = w / 2 + 8; if (p.W !== W) { p.W = W; p.side = p.x < m ? 'l' : p.x > W - m ? 'r' : ''; p.el.classList.toggle('l', p.side === 'l'); p.el.classList.toggle('r', p.side === 'r'); }
      const dx = Math.round(clamp(p.side === 'l' ? p.x - h : p.side === 'r' ? p.x + h - w : p.x - w / 2, 8, Math.max(8, W - 8 - w)) + w / 2 - p.x); if (p.dx !== dx) { p.dx = dx; p.cap.style.marginLeft = dx + 'px'; } if (p.s !== s) { p.s = s; p.el.style.setProperty('--s', s.toFixed(0) + 'px'); }
      p.el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`; p.el.style.opacity = vis.toFixed(2);
    }
  }
  // 選過的那幾張：小封面一直留在自己那顆星上，照順序用虛線連起來（猜你喜歡選過的藝人、心情選歌每一題選到的歌）
  let marked = [];
  function marks(L = []) {
    ui.marks.textContent = ''; marked = L.filter(Boolean).map((c, i) => {
      const o = { c, el: mk('<i></i>'), ln: i ? mk('<u></u>') : null }; if (o.ln) ui.marks.appendChild(o.ln); void E.wait(c).then(() => { const th = E.thumb(c, 30); if (th) o.el.appendChild(th.cloneNode()); else if (c.pic) { const im = new Image(); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.src = c.pic; o.el.appendChild(im); } }); return o;
    });
    for (const o of marked) ui.marks.appendChild(o.el);
  }
  function markPaint() {
    if (!marked.length) return; const vis = clamp((E.fly.g - .55) / .3, 0, 1), op = vis.toFixed(2); if (marked.op !== op) ui.marks.style.opacity = marked.op = op; if (!vis) return; let was = null;
    for (const o of marked) { const v = E.xy(o.c); if (!v) continue; o.el.style.transform = `translate(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px)`; if (o.ln && was) { const dx = v.x - was.x, dy = v.y - was.y; o.ln.style.width = Math.hypot(dx, dy).toFixed(1) + 'px'; o.ln.style.transform = `translate(${was.x.toFixed(1)}px,${was.y.toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(4)}rad)`; } was = { x: v.x, y: v.y }; }
  }
  // 光點滑到那顆星上，不用跳的
  let gT = 0; function glide(c, ms = 520) { const p = E.state.p, a = { ...p }, t0 = now(), k = ++gT; S.moved = t0 + ms; E.light(c); const go = () => { if (k !== gT || S.mode !== 'ask' || E.fly.trip) return; const e = ease(clamp((now() - t0) / ms, 0, 1)); p.x = mix(a.x, c.px, e); p.y = mix(a.y, c.py, e); p.z = mix(a.z, c.pz, e); if (e < 1) requestAnimationFrame(go); }; go(); }
  // 只亮這一類；亮得越少，每一顆放得越大
  function lit(M, ms) { S.moved = now() + 700; E.only(M.m, M.n, ms); want.grow = clamp(Math.pow(C.length / Math.max(60, M.n), .27), 1, 2.1); }

  // ── 六、選單：一格一格輪流亮、輪流唱；點一下停在那一類，再點一下才進去 ───────────────
  const scan = { L: [], k: -1, tok: 0, live: false, idle: 0, cur: null, pin: null, ms: 5300 };      // pin：客人點了一下、停在哪一格
  // 滑鼠停在（或鍵盤走到）哪一格，就先放那一格；一直停著就輪流放那一類的代表
  function dwell(x, on) { clearTimeout(scan.ht); scan.hover = on ? x : null; if (on) scan.ht = setTimeout(() => { if (!scan.pin && scan.hover === x && scan.cur?.x !== x && S.mode === 'ask' && !S.busy && ready && scan.L.includes(x)) { S.nap = false; say(''); hush(.4); scanGo(scan.L.indexOf(x), 0, true); } }, 260); }
  function scanStop() { scan.tok++; scan.live = false; longDrop(); for (const x of scan.L) x.el?.classList.remove('on'); }
  // 還不准出聲的時候只抓第一首，其餘等准了再抓，不要白抓一堆沒人聽到的歌
  const may = () => running() || !CLIP.got.size || now() - S.touch < 1800;
  function scanGo(from = 0, delay = 0, quick = false) { scanStop(); from = Math.max(0, from); if (!S.live || S.mode !== 'ask' || !scan.L.length) return; if (document.hidden) { S.nap = true; return; } S.nap = false; scan.k = from - 1; scan.idle = 0; scan.live = true; void scanRun(scan.tok, delay, quick); }
  const byKey = el => { try { return el.matches(':focus-visible'); } catch (_) { return false; } };      // 鍵盤走到的才算（滑鼠按過也會留著焦點；舊手機不認得這個選擇器）
  const holdPin = () => now() - (scan.press || -1e9) < 900 || (!scan.pin && pins.some(p => !p.dead && (p.over || byKey(p.b))));      // 停在一類的時候本來就放整首，放完照換，不因為滑鼠停在封面上就卡住
  // 下一格：格子要捲才看得完的時候（手機橫放），只輪看得到的那幾格
  const inView = x => { const g = ui.grid; if (!g.classList.contains('more')) return true; const t = x.el.offsetTop - g.offsetTop - g.scrollTop, h = x.el.offsetHeight / 2; return t > -h && t < g.clientHeight - (ui.dice?.offsetHeight || 0) - h; };
  // 下一格輪到誰。Q.rest：玩法說先跳過的（猜你喜歡：那位能放的都放過了）；別格都要跳過時，換最久沒輪到的那格，不要一直停在同一格
  const after = k => {
    const n = scan.L.length, L = []; for (let j = 1; j <= n; j++) { const i = (k + j) % n; if (i !== k && inView(scan.L[i])) L.push(i); }
    return L.find(i => !Q.rest?.(scan.L[i])) ?? L.sort((a, b) => (scan.L[a].off || 0) - (scan.L[b].off || 0))[0] ?? (scan.L[k] && inView(scan.L[k]) ? k : (k + 1) % n);
  };
  // 前奏太小聲的（開頭四秒，左右聲道都低於 -40 dB）：輪播時看著封面安靜好幾秒，像壞掉，這一趟換一張放。只有這張可放的照放
  const soft = new Set(), hushed = (c, b) => { if (soft.has(c.i)) return false; const n = Math.min(b.length, Math.round(b.sampleRate * 4)); for (let h = 0; h < b.numberOfChannels; h++) { const d = b.getChannelData(h); let s = 0; for (let i = 0; i < n; i += 16) s += d[i] * d[i]; if (s * 16 / n > 1e-4) return false; } soft.add(c.i); return true; };
  const others = x => { const s = new Set(soft); for (const y of scan.L) if (y !== x && y.next) s.add(y.next.i); if (scan.cur) s.add(scan.cur.c.i); return s; };
  function prep(x, full) { x.next = x.next || Q.rep(x, others(x)); const c = x.next; if (!c) return; if (!x.face) face(x, c); void E.wait(c).then(() => { if (!c.pic) return; E.thumb(c, 30); if (full) { const im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = c.pic; } }); if (full === true && may()) void clipOf(c).then(b => { if (b && x.next === c && hushed(c, b)) { x.next = null; const y = scan.live && !scan.pin && scan.hover !== x ? scan.L[after(scan.k)] : x; if (y) prep(y, true); } }); }      // full：'pic' 只抓大封面，true 連聲音
  async function scanRun(k, delay, quick) {      // quick：人挑的，封面先換，歌到了再唱
    if (delay) await wait(delay); let miss = 0;
    while (k === scan.tok) {
      if (++scan.idle > 14) { scanStop(); hush(1.2); S.nap = true; if (E.state.audioOn) say('點一下繼續聽'); return; }      // 放著沒人碰：停下來，不要一直抓歌
      const n = scan.L.length, at = scan.L.indexOf(scan.pin || scan.hover); scan.k = at >= 0 ? at : after(scan.k); const x = scan.L[scan.k], c = x.next || Q.rep(x, others(x)), was = x.last; x.next = null; x.redo = false; if (!c) { if (++miss >= n) return; continue; } miss = 0; x.last = c; x.off = now();
      const [buf] = await Promise.all([Promise.race([LONG.c === c ? LONG.p : may() && !quick ? clipOf(c) : null, wait(2200)]), Promise.race([E.wait(c), wait(2200)])]); if (k !== scan.tok) return; if (scan.pin && scan.pin !== x) continue;      // 還在載就被點到別格去了
      if (buf && !quick && !scan.pin && CLIP.cur?.c !== c && hushed(c, buf)) { x.last = was; scan.idle--; scan.k = (scan.k + n - 1) % n; continue; }
      const old = CLIP.cur?.c === c ? CLIP.cur : null, left = old ? (old.t0 + old.buf.duration - old.a.currentTime) * 1000 - 300 : 0, air = left > 1500 || (old && !buf) ? old : null, ms = Math.min(scan.ms, Math.max(2600, air ? left : buf ? buf.duration * 1000 - 200 : scan.ms));      // 從上一層帶下來的已經在唱了、比較短的歌：唱完就換，不留一段沒聲音的。同一首快唱完了：從頭再唱一次
      quick = false; heard(c); if (!air) CLIP.sung = CLIP.done = null; if (!air && !buf && CLIP.cur) hush(.4); const cur = scan.cur = { x, c, on: true }; for (const y of scan.L) y.el.classList.remove('on'); void x.el.offsetWidth; x.el.classList.add('on'); x.el.style.setProperty('--cc', E.colors[c.cell]); x.el.style.setProperty('--ms', (scan.pin === x && E.state.audioOn ? FULL : ms) + 'ms');
      face(x, c); lit(glow(x)); glide(c); pin(c, x); setTimeout(() => { if (k === scan.tok && (CLIP.cur?.c !== c || (!air && CLIP.cur === old))) { if (buf) sing(c, buf); else if (E.state.audioOn && !E.mute(c) && may()) void clipOf(c).then(b => { if (k === scan.tok && scan.cur?.c === c && b && CLIP.cur?.c !== c) sing(c, b); }); else if (E.state.audioOn && !E.mute(c) && !running() && !asks()) { S.due = c; say('點一下開聲音'); } } }, 90);      // 最後那個：切去別的 App 再按上一頁回來，瀏覽器又不准出聲了，要寫出來
      if (scan.pin === x) prep(x); else prep(!scan.pin && scan.hover === x ? x : scan.L[after(scan.k)], true); for (const end = now() + ms; k === scan.tok && scan.pin !== x && now() < end;) await wait(60);
      if (k === scan.tok && scan.pin === x) await stay(k, x, c);
      for (let i = 0; k === scan.tok && holdPin(); await wait(80)) if (!CLIP.cur && buf && i < 3) { i++; sing(c, buf); }      // 正按著、滑鼠停在上面、鍵盤走到：這張先不要換走，唱完就再唱一次
      cur.on = false; x.off = now();
    }
  }
  // 停在這一類：放完整首，再換同一類的下一張；快唱完時先把下一首抓好
  const FULL = 29700;
  async function stay(k, x, c) {
    const mine = () => k === scan.tok && scan.pin === x, of = () => CLIP.cur?.c === c ? CLIP.cur : null, t0 = now(); let idle = 0, got = of()?.buf.duration > 8, ahead = false, head = null;      // idle：從什麼時候開始沒聲音
    // 前幾秒到手了才去抓整首：同時抓會互搶頻寬，慢網路點下去要好幾秒才出聲
    if (!got) void Promise.resolve(of()?.buf || clipOf(c)).then(h => { head = h; return mine() && scan.cur?.c === c ? longOf(c) : null; }).then(b => {
      got = true; if (!b || !mine() || scan.cur?.c !== c) return; const v = of(), at = v ? v.a.currentTime - v.t0 : CLIP.sung === c ? 5.9 : 0; let lag = 0; try { if (at && head && head !== b) lag = E.lag(head, b); } catch (_) {}      // lag：iPhone 會把整首開頭那段空白去掉，前幾秒那段去不掉，接的時候補回來
      sing(c, b, Math.max(0, at + lag)); x.el.style.setProperty('--ms', Math.round(b.duration * 1000) + 'ms');
    });
    while (mine()) {
      await wait(90); const v = of();
      if (v) { idle = 0; if (!ahead && v.buf.duration > 8 && v.t0 + v.buf.duration - v.a.currentTime < 9) { ahead = true; prep(x, 'pic'); void longOf(x.next); } }
      else if (!got && head && CLIP.done === c && E.state.audioOn && now() - t0 < 25000) { CLIP.done = null; sing(c, head); }      // 前幾秒唱完、整首還沒到：再唱一次，不要空著
      else if ((got || now() - t0 > 15000) && now() - (idle ||= now()) > (CLIP.done === c && E.state.audioOn ? 300 : scan.ms)) return;      // 唱完了；聲音關著、載不下來的，看一下封面就換
    }
  }
  // 第一下：停在這一類、只放這一類。正好輪到它就接著唱，剛剛才輪走的（聽到喜歡的、手伸過去慢了半拍）接回剛剛那張，其餘換一張新的
  function hold(x) {
    const same = scan.pin === x; scan.pin = x; S.miss = null; for (const b of ui.grid.children) { b.classList.toggle('pin', b === x.el); if (b === x.el) b.setAttribute('aria-pressed', 'true'); else b.removeAttribute('aria-pressed'); }
    sub(); fitTag(); ui.live.textContent = `${ready && E.state?.audioOn ? '正在放' : '停在'}${x.say || x.zh}，再按一次${x.go}`; touched(); if (same || !ready) return;
    if (scan.live && scan.cur?.x === x && scan.cur.on) { if (E.state.audioOn) x.el.style.setProperty('--ms', FULL + 'ms'); return; } if (x.last && now() - x.off < 2600) x.next = x.last;
    for (const y of scan.L) if (y !== x && y.next && played.has(y.next.h)) y.next = null;      // 剛從上一層帶下來、已經聽過的那張，不要還排在它那一格等著再放一次
    hush(.4); scanGo(scan.L.indexOf(x), 0, true);
  }
  // 名字長的那一格：「進去 ›」縮成右下角的「›」，還是會蓋到字就放右上角，再不行就不放（亮框跟說明那句還在）
  function fitTag() {
    const x = scan.pin; if (!x) return; const K = x.el.classList, e = x.el.querySelector('em'), r = document.createRange(); r.selectNodeContents(x.el.querySelector(x.art ? '.tx b' : '.tx')); const L = [...r.getClientRects()];
    for (const k of [[], ['tight'], ['tight', 'up'], ['bare']]) { K.remove('tight', 'up', 'bare'); K.add(...k); const b = e.getBoundingClientRect(); if (!L.some(q => q.right > b.left - 3 && q.left < b.right && q.bottom - 3 > b.top && q.top + 3 < b.bottom)) break; }
  }
  const onSheet = e => { const r = ui.sheet.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };      // 標題那一塊本身不收點擊（會穿到星圖上），所以看位置
  // 點星圖空白的地方：不停在這一類了，接著輪
  function unpin() { const x = scan.pin; if (!x || S.busy || S.mode !== 'ask') return; scan.pin = null; x.el.classList.remove('pin'); x.el.removeAttribute('aria-pressed'); ui.live.textContent = ''; sub(); if (ready) { hush(.6); scanGo(after(scan.k)); } }

  // 一句話放不下一行時先在標點後面斷；一段還是太長，就斷在詞跟詞中間，不要把一個詞拆成兩半
  const cutter = window.Intl?.Segmenter ? new Intl.Segmenter('zh-Hant', { granularity: 'word' }) : null;
  function bits(s) {
    const box = t => { const i = document.createElement('i'); i.textContent = t; return i; };
    return (s.match(/[^，、。？！：；]+[，、。？！：；」』）]*/g) || [s]).map(t => {
      if (!cutter || t.length < 9 || !/[\u3400-\u9fff]/.test(t)) return box(t); const W = []; let glue = false;
      for (const { segment: w } of cutter.segment(t)) { if (W.length && (glue || /^(?:[，、。？！：；」』）\s的了著過嗎呢吧啊們裡上]|來的?|[起出下]來|樣的?)$/.test(w))) W[W.length - 1] += w; else W.push(w); glue = /[「『（]$|^[很讓把被不沒最更太還也都就在跟和對從]$/.test(w); }
      const i = document.createElement('i'); W.forEach(w => { i.append(box(w.trimEnd())); if (/\s$/.test(w)) i.append(' '); }); return i;
    });
  }
  // 藝人的名字：中文、日文也斷在詞跟詞中間（wbr），一個詞放不下就換小字（fit），不要拆成「チ／ャンプルーズ」
  function nameTo(n, s) {
    const jp = /[\u3040-\u30ff\u3400-\u9fff]{5}/.test(s); if (jp && cutter || /[\uac00-\ud7a3]/.test(s)) n.style.wordBreak = 'keep-all'; if (!jp || !cutter) { n.textContent = s; return; }
    const W = []; for (const { segment: w } of cutter.segment(s)) { const a = W[W.length - 1]; if (a && (w.length < 2 || a.length < 2 || /^[\s。、・！？」』）&＆ー]/.test(w) || /[「『（]$/.test(a))) W[W.length - 1] += w; else W.push(w); }      // 單一個字、助詞、標點都跟著前面
    W.forEach((w, i) => { if (i && !/\s$/.test(W[i - 1])) n.append(document.createElement('wbr')); n.append(w); });
  }
  // 一格：平常只有字；art＝左邊一張小封面、下面一行小字（猜你喜歡的藝人）
  function cellOf(x) {
    const b = mk(`<button type="button" class="cell"><span class="tx"></span><em aria-hidden="true"><u></u>›</em></button>`), t = b.firstChild; b.querySelector('u').textContent = x.go; if (x.cls) b.classList.add(...x.cls.split(' '));
    if (x.art) { b.classList.add('art'); b.prepend(mk('<span class="im"></span>')); const n = document.createElement('b'), i = document.createElement('i'); nameTo(n, x.zh); i.textContent = x.art; t.append(n, i); }
    else x.zh.split(' / ').forEach((s, j, A) => { if (j) t.append(' '); t.append(...bits(s + (j < A.length - 1 ? ' /' : ''))); });
    return b;
  }
  // 藝人那幾格的小封面：輪到哪張就換成哪張
  function face(x, c) {
    if (!x.art || !c || x.face === c) return; x.face = c;
    void E.wait(c).then(() => { if (x.face !== c) return; const b = x.el.querySelector('.im'), th = E.thumb(c, 30), L = th ? [th.cloneNode()] : []; if (c.pic) { const im = new Image(); im.alt = ''; im.draggable = false; im.referrerPolicy = 'no-referrer'; im.onload = () => im.classList.add('ok'); im.src = c.pic; L.push(im); } b.replaceChildren(...L); });
  }
  function sheet(id, from, keep) {
    const L = Q.cells(id, keep), foot = Q.foot?.(id), n = L.length; scan.pin = null; ui.sheet.classList.remove('off'); ui.ask.hidden = false; ui.land.hidden = true; ui.app.classList.add('sky-ask'); ui.app.classList.remove('sky-landed'); ui.root.dataset.play = Q.type;
    head(Q.title(id)); ui.backT.textContent = id ? Q.back(id) : '找一張來聽'; ui.path.textContent = Q.step?.(id) || ''; sub();
    const order = L.map((_, i) => i).sort(() => Math.random() - .5); ui.grid.innerHTML = ''; ui.grid.scrollTop = 0; ui.dice = null;
    L.forEach((x, i) => { const b = x.el = cellOf(x); b.style.setProperty('--d', order[i] * (n > 6 ? 20 : 40) + 'ms'); b.onclick = e => tap(x, e); b.onpointermove = e => { if (e.pointerType === 'mouse' && S.mv && scan.hover !== x) dwell(x, true); }; b.onpointerleave = b.onblur = () => dwell(x, false); b.onfocus = () => { if (byKey(b)) dwell(x, true); }; ui.grid.appendChild(b); });
    if (foot) { const b = foot.el = mk('<button type="button" class="cell dice"><img alt=""><span></span></button>'); b.firstChild.src = BASE + 'tune/key-rand.png'; b.lastChild.textContent = foot.zh; b.style.setProperty('--d', n * 20 + 'ms'); b.onclick = e => tap(foot, e); ui.grid.appendChild(ui.dice = b); }
    scan.L = L; scan.k = -1; scan.cur = scan.hover = scan.pin = null; clearTimeout(scan.ht); S.busy = false; S.far = false; ui.app.classList.remove('sky-far'); ui.live.textContent = ''; plateHide(true); marks(Q.marks?.(id)); S.drawn = now(); requestAnimationFrame(() => requestAnimationFrame(() => { S.drawn = now(); })); fit();
    if (from) { const r = ui.ttl.getBoundingClientRect(), f = from.size / parseFloat(getComputedStyle(ui.ttl).fontSize); ui.ttl.animate([{ transform: `translate(${from.x - r.left}px,${from.y - r.top}px) scale(${f})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); }      // 按的那幾個字滑上去變標題
  }
  function sub() { if (ui.sub && S.mode === 'ask') ui.sub.textContent = S.miss === S.node ? '剛剛沒載到，再按一次' : Q.hint(E.state?.audioOn); }
  // 格子排幾欄：封面跟名字至少要留 200 px，排不下就換三欄，再不行就讓格子自己捲
  function fit() {
    if (!ui.root) return; const R = ui.root, W = R.clientWidth, h = R.clientHeight; if (!W || !h) return; S.top = parseFloat(getComputedStyle(R).paddingTop) || 0; const size = x => { const b = x.el.querySelector('.tx b'), k = x.el.classList, wide = () => b.scrollWidth > b.clientWidth + 1; k.remove('long', 'any'); if (wide() || b.scrollHeight > b.clientHeight + 1) { k.add('long'); if (wide()) k.add('any'); } };      // 藝人的名字超過兩行、或有一個詞比一行長的，縮成小字；縮了還是太長才拆開
    const side = S.side = W > h && h <= 600 && W >= 560, desk = !side && W >= 900 && W > h, wide = !side && W >= 760, n = scan.L.length, g = ui.grid, d = ui.dice, end = () => { const z = g.lastElementChild; return z.offsetTop + z.offsetHeight - g.offsetTop; }; g.style.maxHeight = '';
    if (!ui.ask.hidden && n > 0) {
      for (const k of Q.cols?.({ side, desk, wide, n, h }) || (side ? [2, 3] : desk ? [2] : wide ? [n > 8 ? 4 : 3] : n < 3 ? [2] : [2, 3])) { const room = k - n % k; g.className = 'sky-grid sky-scroll c' + k + (scan.L.every(x => x.zh.length < 7) ? ' short' : ''); if (d) d.style.gridColumn = n % k && (room > 1 || k !== 3) ? 'span ' + room : '1/-1'; for (const x of scan.L) if (x.art) size(x); if (side || desk ? end() <= g.clientHeight + 1 : h - ui.sheet.offsetHeight >= (h < 600 ? 196 : 236) + S.top) break; }
      const over = side || desk ? 0 : 196 + S.top - (h - ui.sheet.offsetHeight); if (over > 0) ui.grid.style.maxHeight = Math.max(120, ui.grid.offsetHeight - over) + 'px';
      if (end() > g.clientHeight + 1) g.classList.add('more');      // 還是放不下：自己捲，「隨便一張」貼在底下，看得出上面還有
    }
    if (!ui.ask.hidden || !S.area) { const right = desk ? ui.sheet.offsetWidth : 0, y = side || desk ? h - 8 : ui.sheet.offsetTop + 14; S.area = { top: S.top + 50, bot: y, right: W - right }; want.up = side || desk ? -S.top / 2 - 12 : h / 2 - (S.area.top + y) / 2; want.side = right / 2; H.far = desk ? .85 : 1; } { const pb = parseFloat(getComputedStyle(ui.sheet).paddingBottom) || 0; S.bot = side ? Math.max(0, pb - 8) : 112 + (pb || 12) - 12; } ui.info.setAttribute('aria-hidden', String(!side)); fitTag(); snug();
  }
  // 焦點在這個畫面裡、沒有焦點、或停在剛收起來的東西上：可以把它移到新的標題或按鈕；停在別處就不搶
  const held = () => { const a = document.activeElement; return !a || a === document.body || ui.root.contains(a) || !a.getClientRects().length; };
  function ask(id, o = {}) {
    tok++; if (S.miss !== id) S.miss = null; Object.assign(S, { mode: 'ask', node: id, at: null, here: false, trail: 0, sys: false, ended: false, nap: false, due: null, ate: false }); say(''); const mine = held();
    sheet(id, o.from, o.keep); if (mine && !o.first) ui.h2.focus({ preventScroll: true }); if (ready) { outside(); dress(o); }
  }
  // 退到外面看整片；正在唱的那首慢慢收掉，下一首自己接上來
  function outside() { const F = E.fly; H.idle = H.notap = true; uncarry(); F.goal = null; E.stopAll(true); E.aim(); F.over = true; F.path.length = 0; E.path(); E.map(); toLay(0, 520); }
  const homeOf = c => { const h = c.h.toString(36); let j = scan.L.findIndex(x => (reps[x.id] || []).includes(h)); if (j < 0) j = scan.L.findIndex(x => isIn(c, x.id) && !(skip[x.id] || []).includes(h)); return j >= 0 && inView(scan.L[j]) ? j : -1; };
  function dress(o = {}) {      // o.keep：從上一層帶下來的那張
    const id = S.node; lit(Q.mask(id)); sub(); if (!o.keep) pinDrop(); if (!Q.ok(id)) Q.need(id).then(() => { if (!S.live || S.mode !== 'ask' || S.node !== id) return; if (scan.cur) sub(); else if (Q.late) dress(o); else { sub(); lit(Q.mask(id)); } }, () => {});      // late：歌要等資料到了才有得放（心情選歌）
    const j = o.keep && Q.at ? Q.at(o.keep) : -1; if (j >= 0) scan.L[j].next = o.keep; scan.L.forEach(x => prep(x));
    if (scan.pin) scanGo(scan.L.indexOf(scan.pin), 0, true); else if (j >= 0) scanGo(j, 900, true); else scanGo(rnd(scan.L.length), o.keep ? 2300 : E.fly.g < .9 ? 1000 : 250);
  }

  // 按了一格：第一下先聽（hold）；再按一下，還有下一層就往下走，沒有就飛進去。底下那一格（隨便一張、換一批）只要一下
  function tap(x, e) {
    if (S.busy || S.mode !== 'ask' || (e?.timeStamp || now()) - S.drawn < 340) return; if (x.swap) { touched(); hush(.5); pinDrop(); Q.renew(S.node); ask(S.node, { first: true }); return; } if (!x.dice && !(S.miss === S.node && S.missId === x.id) && (scan.pin !== x || now() - (S.woke || -1e9) < 700)) { hold(x); return; } S.busy = true; S.miss = null; const before = snap(), k = ++tok; cfg.step?.(() => put(before)); touched();      // 連按兩下，第二下會落在剛換上來的下一層：頭 0.34 秒不收（看手指碰到螢幕的時間，手機慢的時候那一下會晚很久才輪到）
    x.el.classList.add('hit'); for (const y of ui.grid.children) if (y !== x.el) setTimeout(() => y.classList.add('gone'), rnd(110));
    if (x.dice || !x.kids) { if (!x.dice) Q.pick?.(x, cardOf(x)); void go(x.id); return; }
    const c = cardOf(x), same = scan.cur?.x === x, r = x.el.querySelector('.tx').getBoundingClientRect(), from = Q.slide ? { x: r.left, y: r.top, size: parseFloat(getComputedStyle(x.el).fontSize) } : null; Q.pick?.(x, c); scanStop();      // x.last：聽到喜歡的、手伸過去時已經輪到下一格，按下去就是剛剛那張
    if (c) {      // 封面當場換成這一格的，聲音到了再唱
      clipDrop(c.i); if (!same) { hush(.5); pin(c); glide(c); heard(c); }
      if (CLIP.cur?.c !== c) void clipOf(c).then(b => { if (b && CLIP.cur?.c !== c && S.live && S.mode === 'ask' && (k === tok || S.node === x.id) && pins.some(p => p.c === c && !p.dead)) sing(c, b); });
    }
    if (Q.open(x.id)) setTimeout(() => { if (k === tok && S.live) ask(x.id, { from, keep: c }); }, 190); else void sink(x.id, { from, keep: c });
  }
  // 按下去的那一刻，這一格算在哪一張上（正在放的、剛輪走的、還是準備好要放的）
  const cardOf = x => (!ready ? null : scan.cur?.x === x ? scan.cur.c : x.last || x.next || Q.rep(x));
  // 星圖或下一步要用的資料還在載：寫出來等，不要按了沒反應。沒載到就把剛剛記的那一步退掉、請人再按一次
  async function hang(id, down) {
    const k = ++tok; Object.assign(S, { mode: 'wait', want: id, down }); ui.sub.textContent = '星圖還在載，馬上好'; let ok = true; try { await booted; await Q.need(id); } catch (_) { ok = false; } if (k !== tok || !S.live) return false;
    if (!ok) { S.miss = S.node; S.missId = id; cfg.back?.(1); } return ok;
  }
  const sink = async (id, o) => { if (await hang(id, true)) ask(id, o); };
  function tapPin(c, x) { if (S.busy || S.mode !== 'ask') return; S.busy = true; const before = snap(); ++tok; cfg.step?.(() => put(before)); touched(); void go(x ? x.id : S.node, c); }

  // ── 七、飛進去、停下來、旁邊逛 ──────────────────────────────────────
  const settled = id => ready && Q.ok(id);
  const head = s => ui.ttl.replaceChildren(...bits(s));
  async function go(range, card) {
    S.range = range; scanStop(); clipDrop(card?.i); if (!settled(range) && !card && !await hang(range, false)) return; const k = ++tok, show = card ? 0 : Q.show || 0;      // show：先亮出要去的那一片，停一下再飛（猜你喜歡選完三位、心情選歌答完五題）
    const c = card || Q.draw(range); if (!c) { cfg.back?.(1); return; } Object.assign(S, { mode: 'fly', at: c, here: false, trail: 1, sys: !card, ended: false, still: false });
    ui.sheet.classList.add('off'); say(''); ui.backT.textContent = Q.out; crumb(range); if (card) carry(c); else hush(show ? 2.6 : 1.4); if (show) { pinDrop(); marks(Q.marks?.(range)); lit(Q.mask(range), 500); }
    await Promise.all([Promise.race([E.wait(c), wait(700)]), show && wait(show)]); if (k !== tok || !S.live) return;
    lit(Q.mask(range)); if (!settled(range)) Promise.all([booted, Q.need(range)]).then(() => { if (S.live && S.range === range && (S.mode === 'fly' || S.mode === 'land')) lit(Q.mask(range)); }, () => {});      // 分類晚到：到了再收成這一格的
    setTimeout(() => { if (k === tok) pinDrop(); }, 260); H.idle = false; want.dive = now() + 2300; toLay(1, 900); setTimeout(() => { if (k === tok) ui.app.classList.remove('sky-ask'); }, 1500); void E.to(c, { far: true }); S.off = true;
  }
  // 正在唱的那張就是要去的那張：歌不要斷，引擎從同一個位置接下去
  function carry(c) { const v = CLIP.cur; uncarry(); if (v?.c === c && !c.clip && (v.buf.duration < 8 || v.t0 + v.buf.duration - v.a.currentTime > 13)) { c.clip = v.buf; c.onAir = v.t0; c.onAirCtx = v.a; S.carry = c; S.off = false; } else hush(1.2); }
  function uncarry() { if (S.carry) { S.carry.clip = null; S.carry = null; } }
  // 剛落在這張、歌正要唱（黃框打開店裡那張時問：接著唱，不要兩邊搶）
  const soon = () => S.live && S.mode === 'land' && S.here && !S.ended && !S.nap && !S.due && now() - S.got < 2500 && E.state.audioOn && !E.mute(S.at) ? S.at.card : null;
  // 往另一張去了（點的、抽的、用手拖過去的都算）：記一步。還沒到就又換的那張不算，免得上一頁退到沒看過的地方
  function enter(c) {      // 逛超過 30 張：不再多記，把最舊的那張讓出來（瀏覽器一共只記 50 筆，塞滿了會退不回選單）
    if (c === S.at || S.mode !== 'land') return; if (S.here) { const before = snap(), undo = () => put(before); if (S.trail < 30) { cfg.step?.(undo); S.trail++; } else cfg.slide?.(S.trail - 1, undo); } S.at = c; S.here = S.ended = S.still = S.nap = false; uncarry(); ui.shop.hidden = true; if (S.mode === 'land') tip('');
  }
  function arrive(c) {
    if (S.mode !== 'land' && S.mode !== 'fly') return; if (S.mode === 'fly') { S.at = c; S.mode = 'land'; } if (S.nap) { S.nap = false; say(''); } enter(c); S.here = true; S.got = now(); S.ended = false; H.notap = false; seen.add(c.i); if (!E.mute(c)) heard(c);
    if (S.sys) { S.sys = false; cfg.drew?.(c.card, c.pic || latePic(c), Q.type, Q.words?.(c) || ''); } landUI();
  }
  function next() {
    if (!settled(S.range)) { const k = tok, at = S.at; ui.tip.hidden = false; tip('還在載，馬上好'); Promise.all([booted, Q.need(S.range)]).then(() => { if (k === tok && S.live && S.mode === 'land' && S.at === at) { tip(''); next(); } }, () => { if (k === tok && S.at === at) tip('剛剛沒載到，再按一次'); }); return; }
    const c = Q.draw(S.range); if (!c) { tip('這一類目前就這一張'); return; } ui.shop.hidden = true; const k = ++tok; S.last = document.activeElement === ui.more ? ui.more : null; ui.keys.classList.add('busy'); setTimeout(() => ui.keys.classList.remove('busy'), 900);
    void Promise.race([E.wait(c), wait(500)]).then(() => { if (k !== tok || !S.live || S.mode !== 'land') return; void E.to(c, { far: true }); S.sys = true; });
  }
  const HOW = '點旁邊的接著逛，也可以用手拖著飛', DUD = '這首載不下來，先逛旁邊的', DONE = '唱完了，點旁邊的接著聽';
  // 真的唱起來了（網路好了、關掉聲音又打開）：「載不下來」「唱完了」那句就收掉
  let ear = null; function listen() { ear ||= P()?.onStateChange?.(s => { if (s?.status === 'playing' && S.live && S.mode === 'land' && [DUD, DONE].includes(ui.tip?.textContent)) tip(HOW); }); }
  function landUI() {
    const c = S.at, k = c.card, mine = held(); S.far = false; ui.app.classList.remove('sky-ask', 'sky-far'); ui.app.classList.add('sky-landed'); ui.ask.hidden = true; ui.land.hidden = false; ui.sheet.classList.remove('off'); plateHide(false);
    ui.backT.textContent = Q.out; crumb(S.range); ui.prev.hidden = S.trail < 2; shopLine(); { const [b, s, p] = ui.info.children; b.textContent = k.album; s.textContent = k.artist + (k.year ? '　' + k.year : '') + (c.song ? '　♪ ' + c.song : ''); p.textContent = glue(Q.words?.(c) || c.hook || ''); } { const w = Q.why?.(c) || '', yt = E.tube(c); tip(!E.mute(c) ? w || (++S.lands < 5 ? Q.how || HOW : '') : w ? w + (yt ? '（翻開才聽得到）' : '（這張沒有試聽）') : yt ? '這張翻開才聽得到，旁邊的直接聽' : '這張沒有試聽，旁邊的都有'); }
    ui.live.textContent = `現在這張：${k.artist}《${k.album}》${k.year ? '，' + k.year + ' 年' : ''}${E.mute(c) ? (E.tube(c) ? '，翻開才聽得到' : '，沒有試聽') : ''}`; if (mine && !ui.keys.contains(document.activeElement)) (S.last || ui.open).focus({ preventScroll: true }); S.last = null;
  }
  function tip(t) { if (ui.tip) { ui.tip.textContent = t; snug(); } }
  // 理由超過兩行的縮成小字：直的不要壓到上面那排唱片的名字，橫的不要把按鍵擠出去；橫的還是放不下，介紹也跟著縮
  const snug = () => { const t = ui.tip.classList, l = ui.land.classList; t.remove('sm'); l.remove('low'); if (ui.tip.offsetHeight > 46) t.add('sm'); if (S.side && !ui.land.hidden) { const a = ui.land.getBoundingClientRect(), b = ui.sheet.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom - 6) l.add('low'); } };
  const glue = s => (s ? s.replace(/[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]{4}$/, t => [...t].join('\u2060')) : s);      // 最後四個字不拆開：不要最後一行只剩一個字
  function shopLine() { const r = S.at && cfg.shopOf?.(S.at.card); ui.shop.hidden = !r; ui.tip.hidden = !!r && !E.mute(S.at) && !Q.why?.(S.at); if (r) { ui.shop.textContent = '店內在售' + (r.price ? '・' + r.price : ''); ui.shop.href = r.href; ui.shop.dataset.rec = r.id; } snug(); }      // 直接看店裡那張（站上的 a[data-rec] 會接手打開）
  // 旁邊每張的名字：真的按鈕（好按、鍵盤走得到、報讀念得出來），跟著封面走，一動就淡掉
  const names = { of: null, m: new Map(), a: 0 };
  function namePaint(dt) {
    const F = E.fly, on = S.mode === 'land' && F.at && F.at === S.at && !F.trip && !F.over && F.home && F.homeOf === F.at, a = on ? clamp((F.calm - .7) / .3, 0, 1) : 0; names.a = a > names.a ? Math.min(a, names.a + dt * 5) : Math.max(a, names.a - dt * 9);
    if (!on && names.a <= 0) { if (names.of) { ui.names.textContent = ''; names.m.clear(); names.of = null; ui.names.hidden = true; } return; }
    if (on && names.of !== F.at) {
      names.of = F.at; names.m.clear(); ui.names.textContent = ''; ui.names.hidden = false;
      for (const [i] of [...F.home].sort((a, b) => Math.round(a[1].y / 60) - Math.round(b[1].y / 60) || a[1].x - b[1].x)) { const c = C[i], b = mk('<button type="button" class="nm"><b></b><i></i></button>'); b.firstChild.textContent = c.card.artist; b.lastChild.textContent = c.card.album; b.setAttribute('aria-label', `去聽旁邊這張：${c.card.artist}《${c.card.album}》`); if (seen.has(i)) b.classList.add('seen'); b.onclick = () => { if (S.mode === 'land' && !E.fly.trip) void E.to(c, { far: false }); }; ui.names.appendChild(b); names.m.set(i, { b, x: -1, y: -1, w: 0 }); }
    }
    const op = names.a.toFixed(2); if (names.op !== op) { ui.names.style.opacity = names.op = op; ui.names.classList.toggle('dim', names.a < .5); }
    if (on) for (const [i, o] of names.m) { const m = E.nodes.get(i), h = F.home.get(i); if (!m || !h) { if (o.x !== -9) { o.x = -9; o.b.style.visibility = 'hidden'; } continue; } if (o.x === -9) o.b.style.visibility = ''; const x = Math.round((m.sx - h.w / 2) * 2) / 2, y = Math.round((m.sy + m.sz / 2) * 2) / 2; if (o.w !== h.w) { o.w = h.w; o.b.style.width = h.w.toFixed(0) + 'px'; } if (x !== o.x || y !== o.y) { o.x = x; o.y = y; o.b.style.transform = `translate(${x}px,${y}px)`; } }
  }

  // ── 八、一步一步退回去 ────────────────────────────────────────────
  // 每一步記的是「那時候的樣子」，不是「反過來做什麼」：一次退好幾步時，站上只叫最外面那一個
  const snap = () => S.at && S.mode !== 'ask' ? { at: S.at, node: S.node, range: S.range, trail: S.trail } : { node: S.node };
  function put(s) {
    const again = S.again, same = S.mode === 'open' && s.at && s.at === S.at; S.again = false; tok++; scanStop(); clipDrop(); if (!same) hush(.5);
    if (!S.live) wake(); S.hold = !same; if (S.mode === 'open' || !E.state.visible) cfg.show?.(!!same); S.hold = false; S.still = !!same && !E.playing;      // 不是退回同一張：專輯頁正在唱的那首要停
    if (!s.at) { ask(s.node); return; }
    Object.assign(S, { node: s.node, trail: cfg.depth ? Math.max(1, cfg.depth() - segs(s.node)) : s.trail, mode: 'land' }); if (S.range !== s.range) { S.range = s.range; lit(Q.mask(s.range)); }
    S.drawn = now(); requestAnimationFrame(() => requestAnimationFrame(() => { S.drawn = now(); })); if (same) { S.here = true; H.notap = false; landUI(); } else back2(s.at);
    if (again) next();
  }
  function back2(c) { H.idle = false; S.at = c; S.here = false; S.sys = false; S.mode = 'land'; uncarry(); if (lay.k < 1) toLay(1, 900); void E.to(c); }
  // 落地後的左上角（回去選、重選三位、重新作答）一次退回選單；瀏覽記錄太長被瀏覽器丟掉、退不動的時候，直接換過去
  function toMenu() {
    const k = tok, wait1 = S.mode === 'wait', to = wait1 ? S.node : Q.home(S.node); if (!wait1) Q.renew?.(to);      // 重選：換新的四位、新的題目（用手機的上一頁退回來的，還是原來那一組）
    cfg.back?.(wait1 ? 1 : Math.max(1, S.trail) + segs(S.node) - segs(to)); setTimeout(() => { if (k === tok && S.live && (S.mode === 'land' || S.mode === 'fly' || S.mode === 'wait')) ask(to); }, 1300);
  }
  // 剛退回來就按到的，是同一下連點（那時左上角已經換成上一層那顆，第一層就是離開；從專輯頁退回來也是）：跟格子一樣，頭 0.34 秒不收
  function goBack(e) { if ((e?.timeStamp || now()) - S.drawn < 340) return; if (S.mode === 'ask') { if (S.node) cfg.back?.(1); else cfg.leave?.(); } else if (S.mode === 'open') cfg.back?.(1); else toMenu(); }
  const latePic = async c => { for (let i = 0; i < 5 && !c.pic && c.row === undefined; i++) await E.wait(c); return c.pic || ''; };      // 飛到了、封面網址還在載：抽卡紀錄先記，縮圖晚點補
  const awake = () => S.live || (S.mode === 'open' && !!ui.app?.closest('.open'));      // 從別頁退回專輯頁：星圖還睡著，Esc 一樣退得回去
  document.addEventListener('keydown', e => { if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || !awake() || S.mode === 'off' || document.body.classList.contains('has-panel')) return; e.preventDefault(); if (!e.repeat) goBack(e); });      // 按住不放只退一層

  // ── 九、進場、離開、還星圖 ────────────────────────────────────────
  let bootOK, booted = new Promise(r => { bootOK = r; }), can = null;
  const dead = {};      // 哪個玩法不能用（all＝三個都不能）、為什麼：不能用的走原本那一版
  function usable(kind = 'genre') {
    if (!PLAY[kind] || dead.all || dead[kind]) return false; if (can !== null) return can; can = false;
    try { if (global.matchMedia?.('(prefers-reduced-motion: reduce)').matches || global.navigator?.connection?.saveData) return can; const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'); can = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (_) {} return can;
  }
  // 引擎建好了（或開機完又被叫一次）
  function boot() {
    if (!E.three) { fail('開不了 3D'); return; }
    if (!ready) { C = E.cards; byH = new Map(C.map(c => [c.h.toString(36), c])); ready = true; bootOK(); void loadSubs().catch(() => {}); }
    if (!S.live) return; E.fly.g = 1; if (S.mode === 'ask' || S.mode === 'wait') { outside(); lay.k = 0; E.size(); if (S.mode === 'ask' && Q.here()) dress(); }
  }
  function onReturn() {
    if (S.hold) return true; if (!S.live) return true;
    if (S.mode === 'wait') { E.fly.g = 1; return true; } if (S.mode === 'ask') { E.fly.g = 1; if (Q.here()) ask(S.node, { first: true }); return true; }
    if (S.mode === 'fly' || (S.mode === 'land' && !S.here)) { const c = S.at; setTimeout(() => { if (S.live && S.at === c && !S.here) { H.idle = false; void E.to(c, { far: true }); } }, 0); return true; }
    if (S.mode === 'open') { S.mode = 'land'; landUI(); } H.idle = false; return S.mode !== 'land';
  }
  function mount() {
    const app = cfg.host().firstElementChild; ui.app = app; app.classList.add('sky-host'); if (ui.root) { app.appendChild(ui.root); plateLive('off'); return; }
    const r = mk(`<div class="sky"><div class="sky-top"><button type="button" class="sky-back"><span aria-hidden="true">←</span><span class="t"></span></button><span class="sky-path"></span><button type="button" class="sky-spk" aria-label="聲音" aria-pressed="true"><span class="say"></span><svg viewBox="0 0 12 12" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5z"/><path class="w" d="M8 4h1v4H8zM10 2h1v1h-1zM10 9h1v1h-1zM11 3h1v6h-1z"/><path class="x" d="M7 4h1v1H7zM8 5h1v2H8zM9 5h1v2H9zM10 4h1v1h-1zM7 7h1v1H7zM10 7h1v1h-1z"/></svg></button></div>
      <div class="sky-marks" aria-hidden="true"></div><div class="sky-pins"></div><div class="sky-names" hidden></div>
      <div class="sky-sheet"><div class="sky-box"><h2 tabindex="-1"><span class="ttl"></span><small></small></h2><div class="sky-grid sky-scroll"></div></div>
      <div class="sky-land" hidden><div class="info" aria-hidden="true"><b></b><span></span><p></p></div><div class="line"><p class="tip"></p><a class="shop" hidden></a></div><div class="keys"><button type="button" class="prev" hidden>上一張</button><button type="button" class="open">翻開這張</button><button type="button" class="more">再抽一張</button></div></div></div>
      <div class="sky-live" role="status" aria-live="polite"></div></div>`), $ = s => r.querySelector(s);
    Object.assign(ui, { root: r, back: $('.sky-back'), backT: $('.sky-back .t'), path: $('.sky-path'), spk: $('.sky-spk'), say: $('.say'), marks: $('.sky-marks'), pins: $('.sky-pins'), names: $('.sky-names'), sheet: $('.sky-sheet'), ask: $('.sky-box'), h2: $('h2'), ttl: $('.ttl'), sub: $('h2 small'), grid: $('.sky-grid'), land: $('.sky-land'), info: $('.info'), tip: $('.tip'), shop: $('.shop'), keys: $('.keys'), prev: $('.prev'), open: $('.open'), more: $('.more'), live: $('.sky-live') });
    ui.grid.addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });      // 按住 Enter 不放會連按：不要第一下剛停住就跟著進去
    ui.back.onclick = goBack; ui.prev.onclick = () => { if (S.trail > 1) cfg.back?.(1); }; ui.more.onclick = next; ui.open.onclick = () => { if (S.mode === 'land') E.el.draw.click(); };
    let had = false; ui.spk.addEventListener('pointerdown', () => { had = asks(); }); ui.spk.onclick = e => { const told = e.detail ? had : asks(), mum = E.blocked && S.mode === 'land'; had = false; const on = E.state.audioOn; if (on && told) { touched(); if (mum) E.replay(); return; } if (on && mum) { E.replay(); return; } E.sound(!on, true); if (!on) { S.still = false; S.touch = now(); if (S.mode === 'ask' && !S.busy) replay(60); } };
    app.parentElement.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const k = e.clientX + ',' + e.clientY; S.mv = !!S.mk && S.mk !== k; S.mk = k; }, { capture: true, passive: true });      // 畫面在滑鼠底下換掉，瀏覽器也會說「滑鼠動了」：位置真的變了才算
    for (const ev of ['pointerup', 'keydown']) app.parentElement.addEventListener(ev, e => { if (!S.live || ui.spk.contains(e.target)) return; if (ev === 'pointerup') scan.air = e.target.closest('.sky-pin') ? 0 : now(); const rest = S.ate || !asks(); touched(); if (ev === 'pointerup' && !e.target.closest('button, .sky-pin') && !E.fly.grab && !lateTap(e) && rest && !onSheet(e)) unpin(); }, { capture: true, passive: true });
    app.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !S.live) return; const L = E.el.lay, b = L.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let on = false; if (S.mode === 'land') for (const m of E.nodes.values()) if (+m.op > .3 && Math.abs(x - m.sx) < m.sz / 2 && Math.abs(y - m.sy) < m.sz / 2) { on = true; break; } L.style.cursor = on ? 'pointer' : ''; }, { passive: true });
    app.appendChild(r); plateLive('off'); new ResizeObserver(() => { const w = ui.root.clientWidth, k = w + 'x' + ui.root.clientHeight; if (!w || k === S.box) return; S.box = k; fit(); if (S.mode === 'land' || S.mode === 'fly') crumb(S.range); if (ready && S.live) { E.size(); names.of = null; } }).observe(r); ui.spk.setAttribute('aria-pressed', String(!!E.state.audioOn));
  }
  const plateHide = on => { const p = ui.app?.querySelector('.fly-plate'); if (p) on ? p.setAttribute('aria-hidden', 'true') : p.removeAttribute('aria-hidden'); };      // 選單上看不到中間那塊字，報讀也不要念
  const plateLive = v => ui.app.querySelector('.fly-plate')?.setAttribute('aria-live', v);      // 中間那張由 .sky-live 念一次就好，不要逐字念
  function wake() { S.live = true; HTML.classList.add('sky-on'); P()?.setGuest?.(guest); }
  function open(kind = 'genre') {
    Q = PLAY[kind]; Q.start?.(); G = null; if (!document.getElementById('skyStyle')) { const s = document.createElement('style'); s.id = 'skyStyle'; s.textContent = CSS; document.head.appendChild(s); }
    tok++; S.miss = null; S.hold = S.fresh = true; S.mode = 'ask'; S.node = ''; S.at = null; wake(); listen(); T.sky.on(H); const p = T.start(); mount(); ui.app.classList.toggle('sky-talk', !!Q.talk); marks(); S.hold = false; shown.clear(); RING.clear(); void cfg.shop?.().then(() => { if (S.live && S.mode === 'land') shopLine(); }, () => {});
    if (E.built && !ready) { boot(); if (!S.live) return; }      // 先玩過頻率光譜，引擎早就建好了：不會有人來叫開機，自己來
    menu(); void p.then(() => { if (!E.built) fail('星圖載不到'); });
  }
  function menu() {
    if (Q.here()) { ask(S.node, { first: true }); return; }
    const k = tok, kind = Q.type; ui.ask.hidden = false; ui.land.hidden = true; ui.app.classList.add('sky-ask'); ui.app.classList.remove('sky-landed'); ui.sheet.classList.remove('off'); ui.root.dataset.play = kind; ui.grid.innerHTML = ''; scan.L = []; marks(); pinDrop();
    head(Q.first); ui.backT.textContent = '找一張來聽'; ui.path.textContent = ''; sub(); Q.load().then(() => { if (k === tok && S.live) ask('', { first: true }); }, e => fail(e?.sky || PLAY[kind].why0, kind));
  }
  function resume() { wake(); T.start(); if (S.mode === 'wait') void (S.down ? sink(S.want) : go(S.want)); else if (S.mode === 'ask' && !scan.L.length) menu(); }      // 還在載就離開過：回來接著等，或把選單畫出來
  function leave() { if (!S.live) return; S.live = false; tok++; scanStop(); hush(.3); clipDrop(); say(''); S.nap = false; S.due = null; HTML.classList.remove('sky-on'); P()?.setGuest?.(null); T.stop(); }
  function release() { if (!T.sky.used) return; leave(); pins.forEach(p => p.el.remove()); pins = []; uncarry(); if (ui.app) { plateLive('polite'); plateHide(false); if (E.el.lay) E.el.lay.style.cursor = ''; ui.root.remove(); ui.app.classList.remove('sky-host', 'sky-ask', 'sky-landed', 'sky-far', 'sky-talk'); } S.mode = 'off'; S.far = false; T.sky.off(); }
  function retry(kind) { for (const k of ['all', kind]) if (/載不到/.test(dead[k])) delete dead[k]; S.dead = dead.all || ''; }      // 上次只是網路斷了：下次從別頁進來再試一次（開不了 3D 的就不試）
  function fail(why, kind = 'all') { if (dead[kind]) return; S.dead = dead[kind] = why; console.warn('[sky] 星圖版不能用，改走原本那一版：' + why); const on = S.live && (kind === 'all' || kind === Q.type); if (on || kind === 'all') release(); if (on) cfg.fail?.(why, Q.type); }

  const CSS = `
html.sky-on,html.sky-on body,html.sky-on #tuneModal.open{background:#060609!important}
.tune-app.sky-host{display:block;max-width:none;padding:0;background:#060609}
.sky-host .tune-stage{height:100%;width:100%}
html.sky-on .tune-panel,.sky-host .tune-panel,.sky-host .tune-hud,.sky-host .tune-stage .tune-hint,.sky-host .fly-hist,.sky-host .fly-ed,.sky-host .tune-sugg{display:none!important}
.sky-host .tune-msg{bottom:auto;height:44%}
.sky-host .fly-plate{transition:opacity .25s}.sky-host.sky-ask .fly-plate,.sky-host.sky-far .fly-plate{opacity:0!important}
.sky{position:absolute;inset:0;z-index:20;padding-top:env(safe-area-inset-top,0px);pointer-events:none;color:#e9e2c8;font-family:'Cubic 11','Dip Px','Space Mono','PingFang TC','Microsoft JhengHei',monospace;font-synthesis:none;font-size:16px;line-height:1.35;letter-spacing:0;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
@media (display-mode:standalone){.sky{padding-top:calc(env(safe-area-inset-top,0px) + 14px)}}
.sky button{font:inherit;letter-spacing:inherit;color:inherit;background:none;border:0;border-radius:0;padding:0;margin:0;cursor:pointer;pointer-events:auto;touch-action:manipulation;-webkit-appearance:none;appearance:none}
.sky button:focus-visible{outline:2px solid #fff3c8;outline-offset:2px}
.sky h2:focus{outline:none}
.sky-top{position:relative;z-index:4;display:flex;align-items:center;gap:4px;height:50px;padding:0 6px}
.sky-back{flex:none;display:flex;align-items:center;gap:5px;height:44px;padding:0 8px!important;font-size:16px!important}
.sky-back .t,.sky-path:not(:empty){background:#060609c7;padding:1px 5px}
.sky-path{flex:0 1 auto;min-width:0;font-size:12px;line-height:14px;color:#cfc6a6;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}
.sky-spk{flex:none;display:flex;align-items:center;gap:7px;height:44px;min-width:44px;justify-content:flex-end;padding:0 10px!important;margin-left:auto!important}
.sky-spk svg{width:24px;height:24px;display:block}.sky-spk .w{fill:#ffd166}.sky-spk .x{display:none;fill:#ff6a3d}.sky-spk[aria-pressed="false"] .w{display:none}.sky-spk[aria-pressed="false"] .x{display:block}.sky-spk[aria-pressed="false"] svg{color:#8d8468}
.sky-spk .say{font-size:16px;line-height:20px;background:#e9e2c8;color:#141210;padding:3px 8px;box-shadow:0 -2px #e9e2c8,0 2px #e9e2c8,-2px 0 #e9e2c8,2px 0 #e9e2c8}.sky-spk .say:empty{display:none}
.sky-pins{position:absolute;inset:0;overflow:hidden;z-index:1}
.sky-marks{position:absolute;inset:0;overflow:hidden;z-index:1}
.sky-marks i{position:absolute;left:0;top:0;width:28px;height:28px;margin:-14px 0 0 -14px;background:#17161a;outline:2px solid #e9e2c8;box-shadow:0 0 0 3px #060609;animation:skyCap .3s both}
.sky-marks i img{width:100%;height:100%;object-fit:cover;display:block}
.sky-marks u{position:absolute;left:0;top:-1px;height:2px;transform-origin:0 50%;background:repeating-linear-gradient(90deg,#e9e2c8 0 5px,#e9e2c800 5px 11px)}
.sky-pin{position:absolute;left:0;top:0;width:0;height:0;will-change:transform;--s:104px}
.sky-pin>button{position:absolute;left:0;top:0;width:var(--s);height:var(--s);margin:calc(var(--s)/-2) 0 0 calc(var(--s)/-2)!important;background:#17161a;outline:2px solid #fff3c8;box-shadow:0 0 0 3px #060609,0 0 34px 4px #ffd9882e;animation:skyIn .34s cubic-bezier(.2,.9,.3,1.15);transition:width .3s cubic-bezier(.4,0,.7,.4),height .3s cubic-bezier(.4,0,.7,.4),margin .3s cubic-bezier(.4,0,.7,.4),opacity .3s}
.sky-pin img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.sky-pin img:nth-child(2),.sky-pin img:only-child{opacity:0;transition:opacity .16s}.sky-pin img.ok,.sky-pin img:first-child:not(:only-child){opacity:1!important}
.sky-pin.out>button{width:12px;height:12px;margin:-6px 0 0 -6px!important;opacity:0;pointer-events:none}.sky-pin .cap{transition:opacity .2s}.sky-pin.out .cap{opacity:0;pointer-events:none}
.sky-pin .cap{cursor:pointer;pointer-events:auto;position:absolute;top:calc(var(--s)/2 + 7px);left:0;transform:translateX(-50%);width:max-content;max-width:min(270px,86vw);text-align:center;line-height:1.4}
.sky-pin .cap{animation:skyCap .24s .1s both}.sky-pin.out .cap{animation:none}
.sky-pin b,.sky-pin i{display:block;width:fit-content;max-width:100%;margin:0 auto;font-weight:400;font-style:normal;background:#060609dc;padding:0 6px 1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sky-pin.l .cap{text-align:left}.sky-pin.l .cap>*{margin-left:0}.sky-pin.r .cap{text-align:right}.sky-pin.r .cap>*{margin-right:0}.sky-pin b{font-size:16px;line-height:21px;color:#fff3c8}.sky-pin i{font-size:12px;line-height:17px;color:#e0d7b6}
@keyframes skyIn{from{transform:scale(.2);opacity:0}}@keyframes skyCap{from{opacity:0}}
.sky-sheet{position:absolute;left:0;right:0;bottom:0;z-index:3;padding:30px 14px calc(env(safe-area-inset-bottom,0px) + 12px);transition:transform .4s cubic-bezier(.2,.8,.2,1),opacity .28s}
.sky-ask .sky-sheet{background:linear-gradient(#06060900,#060609dd 30px,#060609f4 84px)}
.sky-sheet.off,.sky-far .sky-sheet{transform:translateY(24px);opacity:0;visibility:hidden;transition:transform .4s,opacity .28s,visibility 0s .28s}
.sky h2{margin:0 2px 10px;font-weight:400;font-size:24px;line-height:29px;color:#fff3c8}
.sky h2 .ttl{display:inline-block;transform-origin:0 0;text-wrap:balance}.sky h2 .ttl i{display:inline-block;font-style:normal}.sky h2 small{display:block;font-size:16px;line-height:22px;color:#cfc6a6;margin-top:1px}
.sky-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px;overflow-y:auto;overscroll-behavior:contain;pointer-events:auto;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:#8a7a55 transparent}
.sky-grid{grid-auto-rows:max-content}.sky-grid:not(.more){scrollbar-width:none}.sky-grid:not(.more)::-webkit-scrollbar{display:none}.sky-grid.more{scroll-padding-bottom:62px}.sky-grid.more .dice{position:sticky;bottom:0;z-index:1;grid-column:1/-1!important;--pf:#0b0a0e;box-shadow:0 0 0 1px #060609,0 -14px 16px 2px #060609}
.sky-grid.c1{grid-template-columns:1fr}.sky-grid.c3{grid-template-columns:repeat(3,1fr)}.sky-grid.c4{grid-template-columns:repeat(4,1fr)}
.sky .cell,.sky .keys button,.sky .shop{--pl:#8a7a55;--pf:#0b0a0ee6;border:0;background:linear-gradient(var(--pl),var(--pl)) 2px 0/calc(100% - 4px) 2px no-repeat,linear-gradient(var(--pb,var(--pl)),var(--pb,var(--pl))) 2px 100%/calc(100% - 4px) var(--ph,2px) no-repeat,linear-gradient(var(--pl),var(--pl)) 0 2px/2px calc(100% - 4px) no-repeat,linear-gradient(var(--pl),var(--pl)) 100% 2px/2px calc(100% - 4px) no-repeat,linear-gradient(var(--pf),var(--pf)) 2px 2px/calc(100% - 4px) calc(100% - 4px) no-repeat}      /* 像素框：2px 的線、四角各缺一格，跟專輯頁（dip-pixel.css）同一種 */
.sky .cell{--pl:#5f5439;--pf:#0b0a0ed9;position:relative;min-height:46px;padding:6px 9px 6px 26px;display:flex;align-items:center;gap:9px;text-align:left;font-size:16px;line-height:1.24;overflow:hidden;touch-action:pan-y;animation:skyCell .28s both;animation-delay:var(--d,0ms);transition:color .18s,opacity .16s}
.cell span{overflow-wrap:anywhere;text-wrap:balance}.cell span i{display:inline-block;font-style:normal;max-width:100%}
.cell::before{content:'';position:absolute;left:10px;top:50%;width:6px;height:6px;margin-top:-3px;background:#5a5140;transition:background .15s,box-shadow .15s}
.sky .cell.on{--pl:#b9ae8b;color:#fff3c8}.cell.on::before{background:var(--cc,#ffd166);box-shadow:0 0 9px 2px var(--cc,#ffd166)}
.cell.on::after{content:'';position:absolute;left:2px;bottom:2px;height:4px;width:calc(100% - 4px);background:var(--cc,#ffd166);transform-origin:0 50%;animation:skyRun var(--ms,5300ms) steps(48) both}
.cell em{display:none;position:absolute;right:7px;top:50%;transform:translateY(-50%);padding:5px 7px 4px;background:#fff3c8;color:#141210;font-style:normal;font-size:12px;line-height:14px;white-space:nowrap}.cell em u{text-decoration:none;margin-right:3px}.sky .cell.pin em{display:block}.sky .cell.pin{--pf:#2a2414;--pl:#fff3c8;color:#fff3c8}.sky-grid.c3 .cell em{right:4px;padding:5px 5px 4px}.sky .cell.tight em{right:2px;top:auto;bottom:2px;transform:none;padding:0 6px 1px;font-size:12px;line-height:11px}.sky .cell.up em{top:2px;bottom:auto}.sky .cell.bare em{display:none}.sky-grid.c3 .cell em u,.cell.tight em u{display:none}
.sky .cell.art{min-height:60px;padding:6px 7px 6px 7px;gap:9px}.sky .cell.art::before{display:none}
.cell .im{flex:none;position:relative;width:46px;height:46px;background:#17161a;box-shadow:0 0 0 1px #5f5439}.cell .im img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.cell .im img:nth-child(2),.cell .im img:only-child{opacity:0;transition:opacity .16s}.cell .im img.ok,.cell .im img:first-child:not(:only-child){opacity:1!important}.sky .cell.on .im,.sky .cell.pin .im{box-shadow:0 0 0 2px #fff3c8}
.sky .cell.art .tx{flex:1;min-width:0}.sky .cell.art .tx b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-weight:400;line-height:19px;overflow-wrap:normal}.sky .cell.art.any .tx b{overflow-wrap:anywhere}.sky .cell.art .tx i{display:block;margin-top:2px;font-size:12px;line-height:14px;color:#b3a98a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sky .cell.art.long .tx b{font-size:12px;line-height:15px;-webkit-line-clamp:3}
.sky .cell.art em{top:auto;bottom:5px;right:5px;transform:none;padding:1px 6px 1px;line-height:13px}.sky .cell.art.pin .tx i{visibility:hidden}
.sky .cell.say{min-height:44px}.sky .cell.say em{padding:4px 6px 3px}
.sky .cell.hit em{display:none}.sky .cell.hit{--pf:#e9e2c8;--pl:#e9e2c8;color:#141210}.sky .cell.gone{opacity:0!important;animation:none}
@media (hover:hover){.sky .cell:hover,.sky .keys button:hover{--pl:#fff3c8}.sky .cell.hit:hover{--pl:#e9e2c8}.sky .keys .open:hover{--pf:#fff3c8}}
.sky .cell.dice{grid-column:1/-1;padding-left:12px}.cell.dice::before{display:none}.cell.dice img{width:26px;height:26px;object-fit:contain;image-rendering:pixelated}
.sky-grid.c3 .cell:not(.dice){font-size:14px;padding:4px 5px 4px 18px}.sky-grid.c3 .cell:not(.dice)::before{left:6px}
@keyframes skyCell{from{opacity:0;transform:translateY(8px)}}
@keyframes skyRun{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.sky-names{position:absolute;inset:0;z-index:2;overflow:hidden}.sky-names.dim{visibility:hidden}
.sky .nm{position:absolute;left:0;top:0;padding:4px 0 6px;min-height:40px;text-align:center;font-size:12px;line-height:15px}
.nm b,.nm i{display:block;width:fit-content;max-width:100%;margin:0 auto;padding:0 3px;font-weight:400;font-style:normal;background:#060609c7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nm b{color:#fff3c8}.nm i{color:#c6bd9f}.nm.seen b,.nm.seen i{opacity:.7}
@media (hover:hover){.sky .nm:hover b,.sky .nm:hover i{color:#fff;text-decoration:underline;text-underline-offset:2px}}
.sky-land{max-width:480px;margin:0 auto}.sky-land .info{display:none}.sky-land .line{min-height:40px;display:flex;align-items:center;justify-content:center;margin-bottom:6px}
.sky-land .tip{margin:0;font-size:16px;line-height:22px;color:#cfc6a6;text-align:center;text-wrap:balance}.sky-land .tip:not(:empty){background:#060609c7;padding:1px 7px}.sky-land .tip.sm{font-size:12px;line-height:16px}
.sky .shop{display:flex;align-items:center;justify-content:center;height:44px;width:100%;--pl:#ffd166;color:#ffd166;font-size:16px;text-decoration:none;pointer-events:auto}.sky .shop[hidden]{display:none}.sky .tip:not([hidden]):not(:empty)+.shop{width:auto;flex:none;white-space:nowrap;padding:0 12px;margin-left:8px}.sky .shop:focus-visible{outline:2px solid #fff3c8;outline-offset:2px}
.sky .keys{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr) minmax(0,1fr);gap:8px;transition:opacity .2s}.sky .prev[hidden]+.open{grid-column:1/3}.keys.busy{opacity:.55;pointer-events:none}.keys.busy button{pointer-events:none!important}
.sky .keys button{min-width:0;height:50px;font-size:16px;white-space:nowrap}.sky .keys .open{--pl:#e9e2c8;--pf:#e9e2c8;--pb:#b9ad85;--ph:5px;color:#141210}
.sky .keys button:active{transform:translateY(1px)}
.sky-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.sky-far .sky,.sky-ask .sky-pin.out{pointer-events:none}
@media (max-height:600px){.sky-host .fly-plate p{display:none}}
.sky-talk .fly-plate p{text-align:left;text-wrap:pretty}
@media (max-height:600px) and (orientation:portrait){.sky-talk .fly-plate p{display:block;font-size:12px;line-height:15px}}
@media (min-width:760px){.sky-sheet{left:50%;right:auto;width:760px;margin-left:-380px}.sky .cell{min-height:48px}.sky-grid.c3 .cell:not(.dice){font-size:16px;padding:5px 8px 5px 25px}.sky-grid.c3 .cell:not(.dice)::before{left:10px}.sky-host .fly-plate .s{font-size:14px;line-height:17px}}
@media (min-width:900px) and (orientation:landscape) and (min-height:601px){
.sky-ask .sky-sheet{left:auto;right:0;top:0;bottom:0;width:clamp(400px,38vw,540px);margin:0;padding:56px clamp(20px,2.5vw,40px) 24px 44px;display:flex;flex-direction:column;justify-content:center;background:linear-gradient(90deg,#06060900,#060609d9 70px,#060609f0)}
.sky-ask .sky-box{display:flex;flex-direction:column;min-height:0;max-height:100%}.sky-ask .sky-grid{min-height:0}.sky h2{margin-bottom:16px}.sky .cell{min-height:52px}.sky-grid{gap:8px}}
@media (max-width:374px){.sky .cell.art{padding:5px;gap:6px}.cell .im{width:38px;height:38px}.sky .cell.art .tx b{font-size:12px;line-height:15px}.sky h2{font-size:20px;line-height:25px}.sky-grid.c3 .cell:not(.dice){font-size:12px;padding-left:16px}.sky-grid.c3 .cell.dice{font-size:12px}.sky h2 small,.sky-land .tip,.sky-spk .say,.sky .tip:not([hidden]):not(:empty)+.shop{font-size:12px;line-height:18px}}
@media (max-height:620px){.sky-grid{gap:5px}.sky .cell{min-height:44px}.sky h2{margin-bottom:7px}.sky-sheet{padding-top:24px}}
@media (orientation:landscape) and (max-height:600px) and (min-width:560px){
.sky-host .tune-stage{margin-left:env(safe-area-inset-left,0px);width:calc(54% - env(safe-area-inset-left,0px))}.sky-host .tune-stage::after{content:'';position:absolute;top:0;bottom:0;right:0;width:22%;background:linear-gradient(90deg,#06060900,#060609);pointer-events:none}.sky-pins,.sky-names{left:env(safe-area-inset-left,0px);right:46%}.sky-host .tune-msg{height:100%}
.sky-sheet{left:54%;right:0;top:calc(env(safe-area-inset-top,0px) + 46px);width:auto;margin:0;padding:4px calc(env(safe-area-inset-right,0px) + 14px) calc(env(safe-area-inset-bottom,0px) + 8px) 12px;display:flex;flex-direction:column;justify-content:center;background:none!important}
.sky-box{display:flex;flex-direction:column;min-height:0;max-height:100%}.sky h2{margin-bottom:6px;font-size:18px;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 9px}.sky h2 small{flex-basis:100%;white-space:nowrap;margin:0;font-size:12px}.sky-grid.c3 .cell:not(.dice){font-size:12px;padding:3px 2px 3px 15px}.sky-grid.c3 .cell:not(.dice)::before{left:5px}.sky-grid.c3.short .cell:not(.dice){font-size:15px;padding-left:18px}.sky .cell.dice{font-size:14px;padding:4px 2px 4px 7px;gap:6px}.cell.dice img{width:22px;height:22px}.cell.dice span{word-break:keep-all}.sky-grid{min-height:0;gap:4px}.sky-host .fly-plate{display:none}.sky-land{width:100%}.sky-land .info{display:block;margin:0 2px 12px}.info b,.info span{display:block;font-weight:400}.info b{font-size:20px;line-height:1.25;color:#fff3c8;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.info span{font-size:13px;color:#cfc6a6;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.info p{margin:9px 0 0;font-size:15px;line-height:1.45}.sky-land .line{justify-content:flex-start;min-height:36px}.sky-land .tip{text-align:left}.sky-land .tip:not(:empty){padding:0 2px}.sky-land.low .info{margin-bottom:6px}.low .info b{-webkit-line-clamp:1}.low .info p{margin-top:5px;font-size:12px;line-height:17px}.sky-land.low .line{flex-wrap:wrap;gap:4px 0}.sky-land.low .keys{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) minmax(0,1fr);gap:6px}.sky-back{padding-left:calc(env(safe-area-inset-left,0px) + 8px)!important}}
`;

  global.DipSky = {
    configure: c => { cfg = Object.assign(cfg, c); }, usable, retry, open, resume, leave, release,
    get used() { return T.sky.used; },
    // 翻開專輯頁：記一步，退回來時停在同一張
    opened() { const before = snap(); hush(.3); tok++; cfg.step?.(() => put(before)); S.mode = 'open'; },
    // 專輯頁按「再抽一張」：退回星圖，再飛去下一張
    again() { S.again = true; cfg.back?.(1); },
    // 專輯頁底下那顆（換個類型、重選三位、重新作答）：一次退到那一層，題目換新的
    restart() { const to = Q.type === 'genre' ? '' : Q.home(S.node); Q.renew?.(to); cfg.back?.(Math.max(1, (cfg.depth?.() || 1) - segs(to))); },
    shown(on) { HTML.classList.toggle('sky-on', on && S.live); },
    // 專輯頁要問的（給的是卡池那一筆）：這張為什麼在這裡、心情選歌那段話、IG 哪一篇介紹過、底下那顆寫什麼
    soon, where: k => { const c = byH?.get(code(k.artist, k.album)); return c ? Q.where(c) : ''; }, words: k => Q.words?.(byH?.get(code(k.artist, k.album))) || '', reel: k => { const c = byH?.get(code(k.artist, k.album)); return (c && Q.reel?.(c)) || ''; }, get anew() { return Q.type === 'genre' ? '換個類型' : Q.out; }, get play() { return Q.type; }, state: S, dead,
    // 給 dip-sky-play.js：另外兩個玩法用同一套零件
    kit: { S, E, NODE, BASE, PLAY, scan, now, rnd, clamp, plain, repOf, maskOf, loadTree, loadSubs, isIn, main, fail, heard, played, late, soft, code, isSeen, unsee, get C() { return C; }, get byH() { return byH; }, get ready() { return ready; }, get subs() { return subsOK; }, get cfg() { return cfg; } }, _: { get Q() { return Q; }, PLAY, bits, nameTo, fit, scan, E, CLIP, LONG, NODE, geo, ringOf, draw, repOf, maskOf, played, hold, unpin, ui, want, H, lay, put, crumb, shopLine, get ready() { return ready; }, get subs() { return subsOK; }, get cards() { return C; } },
  };
})(window);

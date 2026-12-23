// 試玩版 /play-lab/：三個選片玩法改成邊選邊聽、再接進頻率光譜的樣子（2026-12-23 評估用）。
// 只有分支預覽會組這一頁（scripts/pages-build.sh），正式站不會有；站上沒有任何入口連過來。
// 網址不用 /tune 開頭：離線快取把 /tune 開頭的都當成頻率光譜那一頁存。
// 做法：拿組好的 /tune/ 那一頁，換成「加了掛鉤的星圖引擎副本」，再疊上 play-demo/ 的介面；
// 正式的 dip-tune-fly.js 一行不改。對不上（引擎改版了）就只印一行，不擋部署。
// 不想要了：刪掉 play-demo/、這支、和 pages-build.sh 裡叫它的那三行。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] || 'dist', TO = path.join(OUT, 'play-lab');
const STEPS = [
 [
  "  const RM_FX = ",
  "  const SKY = global.DIPSKY || (global.DIPSKY = {});\n  const RM_FX = "
 ],
 [
  "  function computePass() {\n    if (!CARDS) return;",
  "  function computePass() {\n    if (!CARDS) return;\n    if (SKY.mask) { PASS = SKY.mask; passN = SKY.n; return; }"
 ],
 [
  "const U = Math.min(W / 15.6, H / 11.4, 46), cy = Math.max(36 + U * 2.4, H * .4);",
  "const U = SKY.unit ? SKY.unit(W, H) : Math.min(W / 15.6, H / 11.4, 46), cy = SKY.mid ? SKY.mid(W, H, U) : Math.max(36 + U * 2.4, H * .4);"
 ],
 [
  "const s = [...(c.hook || '')], cut = lineCut(s)",
  "const s = [...(SKY.words?.(c) ?? c.hook ?? '')], cut = SKY.long?.(c) ? -1 : lineCut(s)"
 ],
 [
  "  function emit(c) {\n    if (!c) return;",
  "  function emit(c) {\n    if (!c) return;\n    if (SKY.onOpen) { SKY.onOpen(c); return; }"
 ],
 [
  "    if (FLY.path.length > 1) { hintDone(); hintOpen(c); }",
  "    SKY.onArrive?.(c);\n    if (SKY.on) return;\n    if (FLY.path.length > 1) { hintDone(); hintOpen(c); }"
 ],
 [
  "  function flyBoot() {",
  "  function flyBoot() {\n    if (SKY.boot) { SKY.boot(); return; }"
 ],
 [
  "if (!FLY.path.length) { flyBoot(); return; } if (!c) return;",
  "if (SKY.onReturn?.()) return; if (SKY.boot && !SKY.landed?.()) return; if (!FLY.path.length) { flyBoot(); return; } if (!c) return;"
 ],
 [
  "  function filterChanged(o) {",
  "  function filterChanged(o) { if (SKY.on) return;"
 ],
 [
  "world.visible = g > .3;",
  "world.visible = g > .3 && !SKY.plain;"
 ],
 [
  "  function flyTick(now) {\n",
  "  function flyTick(now) {\n    SKY.before?.(now);\n"
 ],
 [
  "if (THREE_OK) renderer.render(scene, camera);\n  }",
  "if (THREE_OK && !SKY.still) renderer.render(scene, camera);\n    SKY.frame?.(now);\n  }"
 ],
 [
  "  function hintFirst() { if (",
  "  function hintFirst() { if (SKY.on || "
 ],
 [
  "if (!state.radio && FLY.at === c && !FLY.away) hintSay('唱完了　點旁邊的，或撥到 RADIO', 8000);",
  "SKY.onEnd?.(c); if (!SKY.on && !state.radio && FLY.at === c && !FLY.away) hintSay('唱完了　點旁邊的，或撥到 RADIO', 8000);"
 ],
 [
  "if (passN && !FLY.at && !FLY.goal && !FLY.away && FLY.path.length) {",
  "if (passN && !FLY.at && !FLY.goal && !FLY.away && FLY.path.length && !SKY.idle) {"
 ],
 [
  "  function light(c) {\n    if (!THREE_OK) return;",
  "  let skyOrd = null, skyTok = 0;\n  function skyOnly(mask, n, ms = 620) {\n    SKY.mask = mask; SKY.n = n; computePass(); if (!FLY.ok) return; flyMask(); if (!THREE_OK) return;\n    if (!skyOrd) { skyOrd = new Uint32Array(CARDS.length); for (let i = 0; i < skyOrd.length; i++) skyOrd[i] = i; for (let i = skyOrd.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = skyOrd[i]; skyOrd[i] = skyOrd[j]; skyOrd[j] = t; } }\n    const tok = ++skyTok, t0 = performance.now(), L = CARDS.length; let k = 0;\n    const go = () => { if (tok !== skyTok) return; const u = ms ? Math.min(1, (performance.now() - t0) / ms) : 1, m = Math.floor(L * u * u * (3 - 2 * u)); for (; k < m; k++) { const i = skyOrd[k]; if (i !== litIdx) dimStar(i); } geo.attributes.color.needsUpdate = true; geo.attributes.psize.needsUpdate = true; if (k < L) requestAnimationFrame(go); }; go();\n  }\n  const skyXY = c => { if (!THREE_OK) return null; const v = (SKY.v3 = SKY.v3 || new global.THREE.Vector3()), s = S3(c); v.set(s[0], s[1], s[2]).project(camera); return { x: (v.x + 1) / 2 * VW.W, y: (1 - v.y) / 2 * VW.H, z: v.z }; };\n  function light(c) {\n    if (!THREE_OK) return;"
 ],
 [
  "  global.DipTune = { configure,",
  "  SKY.E = { only: skyOnly, xy: skyXY, thumb: thumbGet, pic: picGet, wait: tabWait, mute, size: flySize, say: hintSay, S3, near: flyNear, to: flyTo, wake: flyWake, leave: flyLeave, dist: distP, paint: flyPaint, words: flyWords, aim: outAim, stopAll: () => { flyWake(); flyLeave(); stopPreview(); unlight(); },\n    get three() { return THREE_OK; }, get mat() { return pmat; }, get cards() { return CARDS; }, get n() { return N; }, get playing() { return playing; }, get audible() { return audibleCard; }, get camera() { return camera; }, get path() { return FLY.path; }, redraw: recolor };\n  global.DipTune = { configure,"
 ],
 [
  "(VW.H / 2 - VW.cy) * (1 - g) - FLY.sy * VW.U * (1 - g)",
  "(VW.H / 2 - VW.cy) * (1 - g) + (SKY.up || 0) * g - FLY.sy * VW.U * (1 - g)"
 ],
 [
  "SKY.E = { only: skyOnly,",
  "SKY.E = { play: airArrive, clip: airFetch, hiss: tuneHiss, sfx: sfxClick, colors: CELL_COLOR, starAt: mapPick, get cfg() { return cfg; }, get vw() { return VW; }, get state() { return state; }, get fly() { return FLY; }, get out() { return OUT; }, get el() { return el; }, sound: setAudio, sync: syncMap, light, unlight, open: emit, only: skyOnly,"
 ],
 [
  "show = THREE_OK && FLY.pv && g > .2 && (T || c || FLY.f);",
  "show = THREE_OK && FLY.pv && g > .2 && (T || !SKY.idle) && (T || c || FLY.f);"
 ],
 [
  "const s = document.currentScript; return s && s.src ? new URL('.', s.src).href : '';",
  "return new URL('/', location.href).href;"
 ],
 [
  "const A = AIM, vis = smooth(.35, .8, g), sp =",
  "const A = AIM, qk = SKY.idle && !FLY.trip ? 0 : 1; SKY.ax = (SKY.ax ?? 0) + (qk - (SKY.ax ?? 0)) * (1 - Math.exp(-FLY.dt * 9)); const vis = smooth(.35, .8, g) * (SKY.ax < .02 ? 0 : SKY.ax), sp ="
 ],
 [
  "if (still && FLY.homeOf !== dock) { const H = flyNear(dock.px, dock.py, dock.pz, NEAR);",
  "if (still && FLY.homeOf !== dock) { const H = SKY.ring ? SKY.ring(dock, NEAR) : flyNear(dock.px, dock.py, dock.pz, NEAR);"
 ],
 [
  "H.length < NEAR ? 9 : 0, 1.5) / 6.9); }",
  "H.length < NEAR ? 9 : 0, 1.5) / 6.9); SKY.ringed?.(dock, FLY.home); }"
 ],
 [
  "    for (const o of L) {\n      const c = CARDS[o.i], isF = c === F, h = rest > 0",
  "    for (const o of SKY.extra ? SKY.extra(L) : L) {\n      const c = CARDS[o.i], isF = c === F, h = rest > 0"
 ],
 [
  "    if (now - AIR.pt < 130 || !state.audioOn || !TAB.cut) return;",
  "    if (SKY.air && !SKY.air()) return; if (now - AIR.pt < 130 || !state.audioOn || !TAB.cut) return;"
 ],
 [
  "FLY.hold || FLY.sp > 4 ? 3 : 7, L = (FLY.at && !FLY.sp ? FLY.near.slice(0, max)",
  "FLY.hold || FLY.sp > 4 ? 3 : 7, maxS = SKY.air ? Math.min(max, SKY.air()) : max, L = (FLY.at && !FLY.sp ? FLY.near.slice(0, maxS)"
 ],
 [
  "if (state.visible && FLY.ready && !FLY.away) flyRest(); return; }",
  "if (state.visible && FLY.ready && !FLY.away && !SKY.idle) flyRest(); return; }"
 ],
 [
  ": flyNear(at.x, at.y, at.z, max)).map(o => CARDS[o.i]); if (FLY.f",
  ": flyNear(at.x, at.y, at.z, maxS)).map(o => CARDS[o.i]); if (FLY.f"
 ],
 [
  "AIR.vo.set(c.i, v); return v;",
  "AIR.vo.set(c.i, v); SKY.voice?.(c, true); return v;"
 ],
 [
  "  function airKill(v, sec) { AIR.vo.delete(v.c.i);",
  "  function airKill(v, sec) { AIR.vo.delete(v.c.i); SKY.voice?.(v.c, false);"
 ],
 [
  "k = Math.min(s.length, k + 1); el.ph.innerHTML",
  "k = Math.min(s.length, k + (SKY.long?.(c) ? 3 : 1)); el.ph.innerHTML"
 ]
];
try {
  let s = fs.readFileSync(path.join(OUT, 'dip-tune-fly.js'), 'utf8');
  for (const [a, b] of STEPS) { if (s.split(a).length !== 2) throw new Error('引擎對不上：' + a.slice(0, 60)); s = s.replace(a, () => b); }
  let h = fs.readFileSync(path.join(OUT, 'tune/index.html'), 'utf8'); const tag = h.match(/<script src="dip-tune-fly\.js(\?v=\d+)?"><\/script>/)?.[0]; if (!tag) throw new Error('頁面裡找不到引擎的標籤');
  h = h.replace(tag, () => '<link rel="stylesheet" href="/play-lab/sky.css"><script src="/play-lab/near.js"></script><script src="/play-lab/mood-core.js"></script><script src="/play-lab/sky.js"></script><script src="/play-lab/engine.js"></script>')
    .replace(/<title>[^<]*<\/title>/, () => '<title>試玩：三個選片玩法</title>\n  <meta name="robots" content="noindex,nofollow">\n  <script>(() => { if (!location.hash) history.replaceState(history.state, "", location.pathname + location.search + "#tune"); for (const k of ["pushState", "replaceState"]) { const f = history[k].bind(history); history[k] = (s, t, u) => { if (u != null) { const x = new URL(u, location.origin); if (x.pathname === "/tune/" || x.pathname === "/tune") u = "/play-lab/" + location.search; } return f(s, t, u); }; } })();</script>')
    .replace(/<link rel="canonical"[^>]*>/, '');
  // 心情選歌的出題、判定、抽卡：照抄首頁現成那一段
  const i = h.indexOf('const DipMood = (() => {'), z = h.indexOf('  })();', i) + 7; if (i < 0 || z < 7) throw new Error('找不到心情選歌那一段');
  const core = 'window.SkyMood = (() => { let moodData = null, moodBank = null, moodPrep = null;\n  ' + h.slice(i, z) + '\n  return { M: DipMood, get quiz() { return moodData; }, get bank() { return moodBank; } }; })();\n';
  fs.mkdirSync(TO, { recursive: true }); fs.cpSync(path.join(ROOT, 'play-demo'), TO, { recursive: true });
  fs.writeFileSync(path.join(TO, 'engine.js'), s); fs.writeFileSync(path.join(TO, 'mood-core.js'), core); fs.writeFileSync(path.join(TO, 'index.html'), h);
  console.log('✓ 試玩版 /play-lab/');
} catch (e) { console.warn('⚠ 試玩版沒做出來：', e.message); }

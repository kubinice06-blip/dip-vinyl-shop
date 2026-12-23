// 試玩版 /play-lab/：三個選片玩法改成邊選邊聽、再接進頻率光譜的樣子（2026-12-23 評估用）。
// 只有分支預覽會組這一頁（scripts/pages-build.sh），正式站不會有；站上沒有任何入口連過來。
// 網址不用 /tune 開頭：離線快取把 /tune 開頭的都當成頻率光譜那一頁存。
// 做法：拿組好的 /tune/ 那一頁，星圖引擎抄一份、補上幾個只有試玩頁用得到的接口（正式引擎的接口見 dip-tune-fly.js 檔尾 skyKit），
// 再疊上 play-demo/ 的介面。對不上（引擎改版了）就只印一行，不擋部署。
// 不想要了：刪掉 play-demo/、這支、和 pages-build.sh 裡叫它的那三行。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] || 'dist', TO = path.join(OUT, 'play-lab');
const STEPS = [
 [
  "  let SKY = null;",
  "  let SKY = global.DIPSKY || (global.DIPSKY = {});"
 ],
 [
  "const s = document.currentScript; return s && s.src ? new URL('.', s.src).href : '';",
  "return new URL('/', location.href).href;"
 ],
 [
  "const s = [...(c.hook || '')], cut = lineCut(s)",
  "const s = [...(SKY.words?.(c) ?? c.hook ?? '')], cut = SKY.long?.(c) ? -1 : lineCut(s)"
 ],
 [
  "k = Math.min(s.length, k + 1); el.ph.innerHTML",
  "k = Math.min(s.length, k + (SKY.long?.(c) ? 3 : 1)); el.ph.innerHTML"
 ],
 [
  "  function emit(c) {\n    if (!c) return;",
  "  function emit(c) {\n    if (!c) return;\n    if (SKY.onOpen) { SKY.onOpen(c); return; }"
 ],
 [
  "  function flyTick(now) {\n",
  "  function flyTick(now) {\n    SKY.before?.(now);\n"
 ],
 [
  "if (THREE_OK) renderer.render(scene, camera); SKY?.frame?.(now);",
  "if (THREE_OK && !SKY.still) renderer.render(scene, camera); SKY.frame?.(now);"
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
  "  global.DipTune = { sky:",
  "  SKY.E = Object.defineProperties(Object.create(skyKit), Object.getOwnPropertyDescriptors({ say: hintSay, S3, wake: flyWake, leave: flyLeave, paint: flyPaint, words: flyWords, hiss: tuneHiss, sfx: sfxClick, sync: syncMap, redraw: recolor, get n() { return N; }, get audible() { return audibleCard; }, get camera() { return camera; }, get path() { return FLY.path; }, get out() { return OUT; } }));\n  global.DipTune = { sky:"
 ]
];
try {
  let s = fs.readFileSync(path.join(OUT, 'dip-tune-fly.js'), 'utf8');
  for (const [a, b] of STEPS) { if (s.split(a).length !== 2) throw new Error('引擎對不上：' + a.slice(0, 60)); s = s.replace(a, () => b); }
  let h = fs.readFileSync(path.join(OUT, 'tune/index.html'), 'utf8'); const tag = h.match(/<script src="dip-tune-fly\.js(\?v=\d+)?"><\/script>/)?.[0]; if (!tag) throw new Error('頁面裡找不到引擎的標籤');
  h = h.replace(tag, () => '<link rel="stylesheet" href="/play-lab/sky.css"><script src="/play-lab/near.js"></script><script src="/play-lab/mood-core.js"></script><script src="/play-lab/sky.js"></script><script src="/play-lab/engine.js"></script>')
    .replace(/<title>[^<]*<\/title>/, () => '<title>試玩：三個選片玩法</title>\n  <meta name="robots" content="noindex,nofollow">\n  <script>(() => { if (!location.hash) history.replaceState(history.state, "", location.pathname + location.search + "#tune"); for (const k of ["pushState", "replaceState"]) { const f = history[k].bind(history); history[k] = (s, t, u) => { if (u != null) { const x = new URL(u, location.origin); if (x.pathname === "/tune/" || x.pathname === "/tune") u = "/play-lab/" + location.search; } return f(s, t, u); }; } })();</script>')
    .replace(/<link rel="canonical"[^>]*>/, '')
    .replace(/<script src="dip-sky\.js[^>]*><\/script>\n?/, '')      // 正式的星圖版不要載：它會以為星圖被自己借走，一進來就收回去
    .replace("if (tab !== 'genre' || gameModal !== 'tuneModal') document.documentElement.classList.remove('sky-on');", '');      // 試玩頁也用這個記號，別讓首頁那行把它拿掉
  // 心情選歌的出題、判定、抽卡：照抄首頁現成那一段
  const i = h.indexOf('const DipMood = (() => {'), z = h.indexOf('  })();', i) + 7; if (i < 0 || z < 7) throw new Error('找不到心情選歌那一段');
  const core = 'window.SkyMood = (() => { let moodData = null, moodBank = null, moodPrep = null;\n  ' + h.slice(i, z) + '\n  return { M: DipMood, get quiz() { return moodData; }, get bank() { return moodBank; } }; })();\n';
  fs.mkdirSync(TO, { recursive: true }); fs.cpSync(path.join(ROOT, 'play-demo'), TO, { recursive: true });
  fs.writeFileSync(path.join(TO, 'engine.js'), s); fs.writeFileSync(path.join(TO, 'mood-core.js'), core); fs.writeFileSync(path.join(TO, 'index.html'), h);
  console.log('✓ 試玩版 /play-lab/');
} catch (e) { console.warn('⚠ 試玩版沒做出來：', e.message); }

// 代表唱片一覽 /play-lab/reps/：類型挑片星圖版每一格輪流放哪幾張，給店主點封面聽、挑掉不要的（一樣只有分支預覽有）
try {
  const J = f => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')), { reps } = J('data/genre-reps.json'), subs = J('card-subgenres.json'), T = new Map(), byH = new Map();
  const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  for (const f of fs.readdirSync(path.join(OUT, 'tune/t'))) if (/^\d+\.json$/.test(f)) for (const [h, v] of Object.entries(J('tune/t/' + f))) T.set(h, v);
  const n = new Map(), up = id => { n.set(id, (n.get(id) || 0) + 1); };
  for (const r of J('seed_cards.json')) { const [a, b] = r, id = `${a}|${b}`.toLowerCase().replace(/\//g, '-').trim(), g = (r[5] || [])[0]; byH.set(fnv(id), r); if (!g) continue; const s = new Set([g]); for (const p of subs[a + '|' + b] || []) if (p.split('/')[0] === g) p.split('/').forEach((_, i, L) => { if (i) s.add(L.slice(0, i + 1).join('/')); }); s.forEach(up); }
  // 小表裡的封面、試聽是縮寫，照引擎同一套還原（dip-tune-fly.js 的 picOf、audOf）
  const src = fs.readFileSync(path.join(OUT, 'dip-tune-fly.js'), 'utf8'), i = src.indexOf('  const unhex'), j = src.indexOf('\n', src.indexOf('  const audOf', i)); if (i < 0 || j < i) throw new Error('引擎裡找不到還原縮寫的那段');
  const { picOf, audOf } = new Function(src.slice(i, j) + '\nreturn { picOf, audOf };')();
  const cards = [], at = new Map(), num = h => { if (at.has(h)) return at.get(h); const r = byH.get(h), t = T.get(h); if (!r || !t || !t[0] || !t[1]) return -1; cards.push([r[0], r[1], r[6] || '', picOf(t[0]), audOf(t[1]), t[3] || '']); at.set(h, cards.length - 1); return cards.length - 1; };
  const walk = (o, up2) => { const id = up2 ? up2 + '/' + o.id : o.id; return { id, zh: o.zh, n: n.get(id) || 0, reps: (reps[id] || []).map(num).filter(i => i >= 0), kids: (o.children || []).map(c => walk(c, id)) }; };
  const tree = J('genre-tree.json').genres.map(g => walk(g, ''));
  fs.writeFileSync(path.join(TO, 'reps/list.json'), JSON.stringify({ cards, tree })); console.log(`✓ 代表唱片一覽 /play-lab/reps/：${cards.length} 張`);
} catch (e) { console.warn('⚠ 代表唱片一覽沒做出來：', e.message); }


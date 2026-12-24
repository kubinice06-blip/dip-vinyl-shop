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
    .replace(/<script src="dip-sky(-play)?\.js[^>]*><\/script>\n?/g, '')      // 正式的星圖版不要載：它會以為星圖被自己借走，一進來就收回去
    .replace("if (!SKY_TABS.has(tab) || gameModal !== 'tuneModal') document.documentElement.classList.remove('sky-on');", '');      // 試玩頁也用這個記號，別讓首頁那行把它拿掉
  // 心情選歌的出題、判定、抽卡：照抄首頁現成那一段
  const i = h.indexOf('const DipMood = (() => {'), z = h.indexOf('  })();', i) + 7; if (i < 0 || z < 7) throw new Error('找不到心情選歌那一段');
  const core = 'window.SkyMood = (() => { let moodData = null, moodBank = null, moodPrep = null;\n  ' + h.slice(i, z) + '\n  return { M: DipMood, get quiz() { return moodData; }, get bank() { return moodBank; } }; })();\n';
  fs.mkdirSync(TO, { recursive: true }); fs.cpSync(path.join(ROOT, 'play-demo'), TO, { recursive: true });
  fs.writeFileSync(path.join(TO, 'engine.js'), s); fs.writeFileSync(path.join(TO, 'mood-core.js'), core); fs.writeFileSync(path.join(TO, 'index.html'), h);
  console.log('✓ 試玩版 /play-lab/');
} catch (e) { console.warn('⚠ 試玩版沒做出來：', e.message); }

// 代表唱片一覽 /play-lab/reps/：類型挑片星圖版每一格點了會放哪幾張，給店主點封面聽、挑掉不要的（一樣只有分支預覽有）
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

// 封面換之前、換之後 /play-lab/covers/：正式站掛錯的封面換成了哪一張（2026-12-24 已經換上去；一樣只有分支預覽有）
try {
  const { rows } = JSON.parse(fs.readFileSync(path.join(ROOT, 'batch-progress/genre-reps/cover-fix.json'), 'utf8')), G = [
    ['錯', '掛成別張唱片', '圖是同名的別張、翻唱、混音單曲或別人的唱片，還有一張是圖已經不見了。多半是當初用名字去 Bandcamp 搜來的。'],
    ['再版', '再版、特別版', '豪華版、系列再版、合輯或別國版的封面，換成原版或一般認得的那一版。灰字是原本那張哪裡不對。'],
    ['實拍', '側標、貼紙、實拍', '日本側標、宣傳貼紙、CD 塑膠盒、光碟片一起拍進去的，換成乾淨的封面。']];
  const brief = s => { const t = s.split(/[，。；（]/)[0].trim(); return t.length > 34 ? t.slice(0, 33) + '…' : t; };   // 為什麼要換：只有再版那組要說，另外兩組看圖就知道
  const groups = G.map(([k, name, say]) => ({ name, say, rows: rows.filter(r => r.kind === k).map(r => [r.artist, r.album, r.year || '', r.from, r.to, ...(k === '再版' && r.wrong ? [brief(r.wrong)] : [])]) })).filter(g => g.rows.length);
  fs.writeFileSync(path.join(TO, 'covers/list.json'), JSON.stringify({ groups })); console.log(`✓ 封面換之前換之後 /play-lab/covers/：${rows.length} 張`);
} catch (e) { console.warn('⚠ 封面換之前換之後沒做出來：', e.message); }

// 還沒換、等店主決定的封面 /play-lab/covers-next/：版面跟上面那頁同一份，資料在 cover-next.json（2026-12-24 查出來的；一樣只有分支預覽有）
try {
  const { groups: G, rows, still = [] } = JSON.parse(fs.readFileSync(path.join(ROOT, 'batch-progress/genre-reps/cover-next.json'), 'utf8')), dir = path.join(TO, 'covers-next'); fs.mkdirSync(dir, { recursive: true });
  let h = fs.readFileSync(path.join(ROOT, 'play-demo/covers/index.html'), 'utf8');
  for (const [a, b] of [['<html lang="zh-Hant">', '<html lang="zh-Hant" data-next="1">'], ['<title>封面：換之前、換之後</title>', '<title>這些封面要不要換</title>'], ['<h1>封面：換之前、換之後</h1>', '<h1>這些封面要不要換</h1>'], [/<p class="lead">[^<]*<\/p>/, `<p class="lead">左邊是正式站現在掛的，右邊是要換上去的，都還沒換。不想換的點一下標起來，看完按下面的「複製清單」貼給我；全部都要換，直接跟我說「全部換」就好。${still.length ? `另外還有 ${still.length} 張是連側標一起拍、卡帶內頁攤開或實物照，還找不到乾淨的正面，先照舊。` : ''}</p>`]]) { const x = h.replace(a, () => b); if (x === h) throw new Error('版面對不上：' + a); h = x; }
  fs.writeFileSync(path.join(dir, 'index.html'), h);
  const groups = G.map(([name, say]) => ({ name, say, rows: rows.filter(r => r.kind === name).map(r => [r.artist, r.album, r.year || '', r.from, r.to || '', r.is || '']) })).filter(g => g.rows.length);
  fs.writeFileSync(path.join(dir, 'list.json'), JSON.stringify({ groups })); console.log(`✓ 等店主決定的封面 /play-lab/covers-next/：${rows.length} 張`);
} catch (e) { console.warn('⚠ 等店主決定的封面沒做出來：', e.message); }

// 猜你喜歡的藝人名單 /play-lab/names/：每一類第一輪會發的那幾位（人挑的，76～137 位），給店主點封面聽、挑掉不要的；其餘只列名字（一樣只有分支預覽有）
try {
  const J = f => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')), { names, top = {}, same = {}, line = {} } = J('data/guess-names.json'), T = new Map(), by = new Map();
  const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  for (const f of fs.readdirSync(path.join(OUT, 'tune/t'))) if (/^\d+\.json$/.test(f)) for (const [h, v] of Object.entries(J('tune/t/' + f))) T.set(h, v);
  const src = fs.readFileSync(path.join(OUT, 'dip-tune-fly.js'), 'utf8'), i = src.indexOf('  const unhex'), j = src.indexOf('\n', src.indexOf('  const audOf', i)); if (i < 0 || j < i) throw new Error('引擎裡找不到還原縮寫的那段');
  const { picOf, audOf } = new Function(src.slice(i, j) + '\nreturn { picOf, audOf };')();
  for (const r of J('seed_cards.json')) { const g = (r[5] || [])[0], k = g + '|' + (same[g]?.[r[0]] || r[0]); if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
  const fame = r => r[2] - .8 * r[3] + (r[7] === 'hall' ? .6 : 0), one = (g, a) => { const L = (by.get(g + '|' + a) || []).map(r => [r, T.get(fnv(`${r[0]}|${r[1]}`.toLowerCase().replace(/\//g, '-').trim()))]).filter(x => x[1]?.[1]).sort((x, y) => fame(y[0]) - fame(x[0])), x = L.find(x => x[1][0]) || L[0]; return x ? [a, line[g]?.[a] || '', x[1][0] ? picOf(x[1][0]) : '', audOf(x[1][1]), x[0][1], x[1][3] || ''] : null; };
  const genres = J('genre-tree.json').genres.filter(g => names[g.id]).map(g => ({ id: g.id, zh: g.zh, all: names[g.id].length, top: names[g.id].slice(0, top[g.id] || 60).map(a => one(g.id, a)).filter(Boolean), rest: names[g.id].slice(top[g.id] || 60) }));
  fs.writeFileSync(path.join(TO, 'names/list.json'), JSON.stringify({ genres })); console.log(`✓ 猜你喜歡的藝人名單 /play-lab/names/：${genres.map(g => g.top.length).join('、')} 位`);
} catch (e) { console.warn('⚠ 猜你喜歡的藝人名單沒做出來：', e.message); }

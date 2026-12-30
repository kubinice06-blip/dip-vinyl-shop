// 組兩頁：node --use-env-proxy batch-progress/mood-quiz-v2/page/build.mjs 輸出資料夾 [quick]
//   店主的試玩頁（template.html）→ index.html、px.woff2（標題的像素字）、read.woff2（內文的思源黑體）、c/（封面拼圖）
//   給朋友玩的那一頁（friend.html）→ friend/，自己一整個資料夾，只有跳針版，沒有改字的分頁
//   兩頁共用 game.css、game.html、game.js。後面加 quick 只重組兩個 index.html，字型跟封面不動
// 需要 python3 的 fonttools、brotli、Pillow；封面第一次會從網路抓（用 node --use-env-proxy 走代理）
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url'; import { sets, NO } from '../sets.mjs'; import { heart, ready } from '../heart.mjs'; import { dig } from '../dig.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, '../../..'), OUT = path.resolve(process.argv[2] || 'mood-quiz-v2-site'), PAL = path.join(OUT, 'friend'), quick = process.argv[3] === 'quick'; for (const d of ['c', 'raw', 'friend/c']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
for (const k in sets.read) for (const c of sets.read[k]) c.r = (k.length > 3 ? k[0] + '-' : '') + c.i;      // 封面檔名：第二組前面加組號
const all = Object.values(sets.read).flat(), END = Object.values(dig.b).flatMap(b => b.end), file = f => fs.readFileSync(path.join(here, f), 'utf8');
const D2 = { q: sets.q.filter(q => dig.ids.includes(q.id)), dig: { ...dig, b: Object.fromEntries(Object.entries(dig.b).map(([k, b]) => [k, { ...b, end: b.end.map(({ cover, r, ...e }) => e) }])) } };
const D = { ...sets, heart, ready, dig: D2.dig, no: NO, read: Object.fromEntries(Object.entries(sets.read).map(([k, L]) => [k, L.map(({ cover, r, ...x }) => x)])) };
const stars = fs.readFileSync(path.join(ROOT, 'dip-pixel.css'), 'utf8').match(/--stars: (url\("data:image\/svg\+xml,[\s\S]*?"\));/)[1];
function page(name, data, out) {
  let h = file(name); const put = (a, b) => { if (h.split(a).length !== 2) throw new Error(`${name} 的佔位 ${a} 有 ${h.split(a).length - 1} 個`); h = h.replace(a, () => b); };
  put('/*CSS*/', file('game.css').trim()); put('--hot:#ffd166;', '--hot:#ffd166;--stars:' + stars + ';'); put('<!--GAME-->', file('game.html').trimEnd()); put('/*GAME*/', file('game.js').trim()); put('/*SCORE*/', 'const tally = (() => {\n' + file('../score.mjs').replace(/^export /gm, '').trim() + '\nreturn tally; })();');
  if (data.sets) put('/*MIX*/', file('../mix.mjs').replace(/^export /gm, '')); put('/*DATA*/null', JSON.stringify(data).replace(/</g, '\\u003c'));
  fs.writeFileSync(path.join(out, 'index.html'), h); if (quick) return;
  const chars = path.join(out, 'chars.txt'), cubic = path.join(ROOT, 'tune/cubic11/Cubic_11.woff2'); fs.writeFileSync(chars, [...new Set(h.replace(/data:image[^"]*/g, ''))].join(''));
  if (out === OUT) fs.copyFileSync(cubic, path.join(out, 'px.woff2')); /* 店主會打新的字，像素字整套都放 */ else execFileSync('python3', ['-m', 'fontTools.subset', cubic, '--text-file=' + chars, '--flavor=woff2', '--no-hinting', '--output-file=' + path.join(out, 'px.woff2')]);
  execFileSync('python3', [path.join(here, 'read-font.py'), path.join(ROOT, 'fonts/read.css'), chars, path.join(out, 'read.woff2')], { stdio: 'inherit' }); fs.rmSync(chars);
}
page('template.html', D, OUT); page('friend.html', D2, PAL); if (quick) { console.log('兩頁重組好了', dig.ids.length, '題', END.length, '份解答'); process.exit(); }
const cover = async c => { const o = path.join(OUT, 'raw', c.r + '.jpg'); if (fs.existsSync(o)) return; const raw = o + '.raw', r = await fetch(c.cover); if (!r.ok) throw new Error('封面 ' + r.status + ' ' + c.b); fs.writeFileSync(raw, Buffer.from(await r.arrayBuffer())); execFileSync('python3', ['-c', 'import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert("RGB");w,h=i.size;s=min(w,h);i=i.crop(((w-s)//2,(h-s)//2,(w-s)//2+s,(h-s)//2+s)).resize((440,440),Image.LANCZOS);i.save(sys.argv[2],quality=80,optimize=True,progressive=True)', raw, o]); fs.rmSync(raw); };
const L = [...all, ...END.filter(e => e.r[0] === 'x')]; await Promise.all(Array.from({ length: 8 }, async () => { while (L.length) { const c = L.shift(); for (let t = 0; ; t++) try { await cover(c); break; } catch (e) { if (t > 2) { console.log('✗', c.b, e.message, c.cover); break; } } } }));
for (const ab of new Set(Object.keys(sets.read).map(k => k.slice(0, -1)))) execFileSync('python3', ['-c', 'import sys;from PIL import Image;s=Image.new("RGB",(1760,1320));[s.paste(Image.open(f),(n%4*440,n//4*440)) for n,f in enumerate(sys.argv[2:])];s.save(sys.argv[1],quality=80,optimize=True,progressive=True)', path.join(OUT, 'c', ab + '.jpg'), ...[0, 1, 2, 3].flatMap(d => sets.read[ab + d]).map(c => path.join(OUT, 'raw', c.r + '.jpg'))]);      // 以前的玩法：前兩題一樣的十二張拼成一張
for (const k in dig.b) { const f = path.join('c', 'x-' + k + '.jpg'); execFileSync('python3', ['-c', 'import sys;from PIL import Image;s=Image.new("RGB",(880,880));[s.paste(Image.open(f),(n%2*440,n//2*440)) for n,f in enumerate(sys.argv[2:])];s.save(sys.argv[1],quality=82,optimize=True,progressive=True)', path.join(OUT, f), ...dig.b[k].end.map(e => path.join(OUT, 'raw', e.r + '.jpg'))]); fs.copyFileSync(path.join(OUT, f), path.join(PAL, f)); }      // 跳針版：卡在同一個選項的四張拼一張
console.log('跳針版', END.length, '解答', all.length, '封面', [...all, ...END].filter(c => fs.existsSync(path.join(OUT, 'raw', c.r + '.jpg'))).length, '→', OUT);

// 頻率光譜的獨立網址 /tune/（2026-10-25 店主：「希望頻率光譜是一個獨立頁面，而不是分頁前有井字號的暫時分頁」）。
// 部署時由 scripts/pages-build.sh 呼叫：拿 dist/index.html 複製一份成 dist/tune/index.html，
//   ・index.html 本身就帶 <base href="/">（頁面在 /tune/ 底下，或從首頁點進頻率光譜網址改成 /tune/ 時，
//     所有相對路徑 data/…、tune/…、dip-tune.js 照樣指回網站根目錄；2026-10-25 少了它從首頁點進來全 404）；
//   ・標題、分享預覽（og:*）、主畫面名稱、manifest 換成頻率光譜的；
//   ・頻寬先給第一首歌：橫幅、店名大圖、客服、試聽總表等第一首出聲了再載（只有直接開 /tune/ 才這樣，從首頁點進來照舊）；
//   ・小表 dist/tune/t/（封面縮圖、試聽網址、介紹第一句，scripts/build-tune-table.mjs）也在這裡切。
// 開機路由讀 pathname（tune）直接進頻率光譜，setActiveTab 在頻率光譜時把網址寫成 /tune/（不帶 #）。
// repo 裡的 tune/index.html 是本機開發用的轉址頁（→ /#tune），正式站會被這支的輸出蓋掉。
//   用法：node scripts/build-tune-page.mjs dist/index.html dist/tune/index.html
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const [src, out] = process.argv.slice(2);
let h = fs.readFileSync(src, 'utf8');
const swap = (from, to) => { if (!h.includes(from)) throw new Error('index.html 找不到：' + from); h = h.replace(from, to); };
if (!h.includes('<base href="/">')) throw new Error('index.html 少了 <base href="/">：進頻率光譜網址改成 /tune/ 時相對路徑會全部 404');
swap('<title>dip vinyl shop</title>', [
  '<title>頻率光譜 — dip vinyl shop</title>',
  '  <meta name="description" content="不分類型，以光譜的方式探索音樂。">',
  '  <meta property="og:title" content="頻率光譜">',
  '  <meta property="og:description" content="不分類型，以光譜的方式探索音樂。">',
  '  <meta property="og:url" content="https://dipvinyl.tw/tune/">',
  '  <meta property="og:type" content="website">',
  '  <meta property="og:image" content="https://dipvinyl.tw/og-tune-v3.png">',
  '  <meta name="twitter:card" content="summary_large_image">',
  '  <meta name="twitter:image" content="https://dipvinyl.tw/og-tune-v3.png">',
  '  <link rel="canonical" href="https://dipvinyl.tw/tune/">',
].join('\n'));
swap('<link rel="manifest" href="/manifest.json">', '<link rel="manifest" href="/manifest-tune.json">');
swap('<meta name="apple-mobile-web-app-title" content="dip 選歌">', '<meta name="apple-mobile-web-app-title" content="頻率光譜">');
// ── 頻寬先給第一首歌（2026-12-22 量的：每秒 1.6 Mbps 時，開場那首要跟這些搶，四十幾秒還沒出聲）──
// __tuneOpen()＝第一首出聲了而且網路夠快、或離開頻率光譜、或過了 45 秒，後面這幾樣才開始載
// （網路不夠快就等離開：這 2.6 MB 會跟下一首搶，每秒 200 KB 時整首要二十秒才接上）；__tuneOpen(true)＝翻開專輯，只放行試聽總表：
//   ・播放器一掛上就抓的試聽總表（壓縮後 1.3 MB）——每張卡的試聽網址都在小表裡，專輯頁才要它；
//   ・商店頁的橫幅圖、上緣的店名大圖；・客服視窗。
// 這幾處是省流量，不是必要：首頁哪天改寫了對不上，就印一行、照原本的時機載，不擋部署
let g = h; const soft = (from, to, what) => { if (g.split(from).length === 2) g = g.replace(from, () => to); else console.warn('⚠ 首頁的' + what + '改過了，/tune/ 這次照原本的時機載'); };
const dp = h.match(/<script src="dip-player\.js\?v=\d+"><\/script>/)?.[0];
if (!/<script src="dip-tune-fly\.js/.test(h)) console.log('引擎不是 dip-tune-fly.js（換回前一版了）：全部照原本的時機載');   // 只有它會放行 __tuneOpen，換回前一版時晚載會變成 45 秒沒聲音
else if (!dp) console.warn('⚠ 首頁的播放器標籤改過了，/tune/ 這次照原本的時機載');
else {
  soft(dp, `<script>(function () { var f = window.fetch, go, map, m = new Promise(function (r) { map = r; }); window.__tuneWait = new Promise(function (r) { go = r; }); window.__tuneWait.then(function () { map(); document.querySelectorAll('[data-late-src]').forEach(function (i) { i.src = i.dataset.lateSrc; }); }); window.__tuneOpen = function (only) { only ? map() : go(); }; setTimeout(function w() { var L = window.DipTune && window.DipTune.lab; if (L && L.AIR && L.AIR.ms > 500) setTimeout(w, 15000); else go(); }, 45000);
  window.fetch = function (u) { var a = arguments, me = this; return /apple-audio-runtime/.test(String(u && u.url || u)) ? m.then(function () { return f.apply(me, a); }) : f.apply(me, a); }; })();</script>\n${dp}`, '播放器標籤');
  if (g !== h) {
    soft("  loadBannerSetting();\n\n", "  window.__tuneWait.then(() => loadBannerSetting());\n\n", '橫幅');
    soft('<img src="logo-tc.png?v=4"', '<img data-late-src="logo-tc.png?v=4"', '店名大圖');
    soft('s0.parentNode.insertBefore(s1,s0);', 'window.__tuneWait.then(function () { setTimeout(function () { s0.parentNode.insertBefore(s1,s0); }, 6000); });', '客服視窗');
  }
}
// 客服視窗那包（程式約 100 毫秒）再等到停穩、手離開兩秒半才載，不跟轉輪子搶
g = g.replace('setTimeout(function () { s0.parentNode.insertBefore(s1,s0); }, 6000);', () => 'var n = 0; setTimeout(function w() { var D = window.DipTune; if (D && D.restful && !D.restful() && ++n < 60) setTimeout(w, 1100); else s0.parentNode.insertBefore(s1,s0); }, 6000);');
// 上面動過的那幾段程式先檢查文法，壞了就用沒動過的那份
{ const js = t => [...t.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)].filter(m => !/type="(?!module|text\/javascript)/.test(m[1])).map(m => [/type="module"/.test(m[1]), m[2]]), old = new Set(js(h).map(x => x[1]));
  for (const [mod, code] of js(g)) { if (old.has(code)) continue; const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tune-page-')), f = path.join(d, mod ? 'a.mjs' : 'a.cjs'); fs.writeFileSync(f, code); try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { console.warn('⚠ 晚一點載的那幾段改壞了，/tune/ 這次照原本的時機載：', String(e.stderr || e.message).slice(0, 300)); g = h; break; } finally { fs.rmSync(d, { recursive: true, force: true }); } } }
// ── 小表 ──：來源在 batch-progress/ 等產線目錄，不進 dist，從 repo 根目錄讀；做不出來只印一行，星圖會自己去查封面與試聽
fs.mkdirSync(path.dirname(out), { recursive: true });
try { const { buildTable } = await import('./build-tune-table.mjs'), r = buildTable(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), path.join(path.dirname(out), 't')); console.log(`✓ 小表 ${r.files} 檔、${r.n} 張（有試聽 ${r.nv}、有封面 ${r.nc}），最大一檔 ${(r.big / 1024).toFixed(1)} KB`); }
catch (e) { console.warn('⚠ 小表沒做出來：', e.message); }
fs.writeFileSync(out, g);
console.log('✓ 頻率光譜獨立頁', out, g.length, 'bytes', g === h ? '（沒有晚載）' : '');

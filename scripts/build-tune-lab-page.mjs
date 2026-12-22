// 頻率光譜「試用版」頁 /tune-lab/（2026-12-22 店主：「現在不夠有趣　另外用副本製作一個試用版」）。
// 跟 build-tune-page.mjs 同一招：部署時（scripts/pages-build.sh）拿 dist/index.html 複製一份，
// 只換掉引擎（dip-tune.js → dip-tune-lab.js）、網址與標題，主站接線、結果頁、登入、唱片櫃全部沿用。
// 所以首頁怎麼改，試用版下次部署自動跟上；正式版 /tune/ 不受影響。
//   ・noindex：試用網址不給搜尋引擎收，站上也沒有任何地方連過去；
//   ・引擎網址帶內容雜湊當版號，改了 dip-tune-lab.js 不用手動加號；
//   ・本機試：node scripts/build-tune-lab-page.mjs index.html tune-lab/index.html（產物不進版控），開 /tune-lab/
//   用法：node scripts/build-tune-lab-page.mjs dist/index.html dist/tune-lab/index.html
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildTable } from './build-tune-lab-table.mjs';
const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('用法：node scripts/build-tune-lab-page.mjs <首頁> <輸出>'); process.exit(2); }
let h = fs.readFileSync(src, 'utf8'); const home = h;
const swap = (from, to) => { const n = h.split(from).length - 1; if (n !== 1) throw new Error(`index.html 裡「${from}」要剛好 1 處，現在 ${n} 處`); h = h.replace(from, () => to); };
const engine = path.join(path.dirname(src), 'dip-tune-lab.js');
const ver = crypto.createHash('sha1').update(fs.readFileSync(engine)).digest('hex').slice(0, 8);

const tag = h.match(/<script src="dip-tune\.js\?v=\d+"><\/script>/g) || [];
if (tag.length !== 1) throw new Error('index.html 找不到（或不只一個）dip-tune.js 的載入標籤');
// 小表（封面縮圖、試聽網址、介紹第一句，切成 512 小檔）：來源在 batch-progress/ 等產線目錄，不進 dist，所以從 repo 根目錄讀。
// 做不出來就印一行：頁面會照正式版的路自己去查封面與試聽，只是慢一點
let tab = '';
try { const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), r = buildTable(root, path.join(path.dirname(out), 't')); tab = r.ver; console.log(`✓ 小表 ${r.files} 檔、${r.n} 張（有試聽 ${r.nv}、有封面 ${r.nc}），最大一檔 ${(r.big / 1024).toFixed(1)} KB`); }
catch (e) { console.warn('⚠ 小表沒做出來：', e.message); }
swap(tag[0], `<script>window.__tuneTab=${JSON.stringify(tab)}</script>\n  <script src="dip-tune-lab.js?v=${ver}"></script>`);
swap('<title>dip vinyl shop</title>', [
  '<title>頻率光譜 試用版 — dip vinyl shop</title>',
  '  <meta name="robots" content="noindex,nofollow">',
  '  <meta name="description" content="頻率光譜試用版。">',
  '  <meta property="og:title" content="頻率光譜 試用版">',
  '  <meta property="og:description" content="在兩萬張唱片裡飛，靠近哪張就聽到哪張。">',
  '  <meta property="og:url" content="https://dipvinyl.tw/tune-lab/">',
  '  <meta property="og:type" content="website">',
  '  <meta property="og:image" content="https://dipvinyl.tw/og-tune-v3.png">',
  '  <meta name="twitter:card" content="summary_large_image">',
  '  <meta name="twitter:image" content="https://dipvinyl.tw/og-tune-v3.png">',
].join('\n'));
// 開機路由：/tune-lab/ 直接進頻率光譜；在頻率光譜時網址維持 /tune-lab/
swap("const target = hash || path;", "const target = hash || (path === 'tune-lab' ? 'tune' : path);");
swap("tab === 'tune' ? '/tune/' + location.search", "tab === 'tune' ? '/tune-lab/' + location.search");
swap("tab === 'tune' ? '頻率光譜 — dip vinyl shop'", "tab === 'tune' ? '頻率光譜 試用版 — dip vinyl shop'");
// 加到主畫面：拿掉首頁的 manifest（它的起始網址是首頁），記住的就是 /tune-lab/ 這一頁
swap('<link rel="manifest" href="/manifest.json">', '');
swap('<meta name="apple-mobile-web-app-title" content="dip 選歌">', '<meta name="apple-mobile-web-app-title" content="頻率光譜 試用版">');
// 首頁一進來會預載 60 張抽卡動畫的封面（多半是原尺寸，合計二、三十 MB），會跟第一首歌搶頻寬；試用頁用不到，要抽卡時再載。
// 只是省流量：首頁哪天改寫了對不上，就印一行、照常產生
{ const pre = "setTimeout(() => DipDrawAnim.preload('front'), 1500);"; if (h.includes(pre)) h = h.replace(pre, ''); else console.warn('⚠ 首頁的抽卡封面預載那行改過了，試用頁這次沒拿掉它'); }
// 按了「同頻率再抽一張」、新的那張還沒翻開就按「回去轉頻率」：晚到的那頁會蓋上來，遊戲卻在後面照跑。試用頁按回去就作廢它；對不上一樣只印一行
{ const back = "else if (e.target.closest('[data-tune-back]')) { "; if (h.split(back).length === 2 && h.includes('let _tuneSeq = 0, _tuneWarp = null;')) h = h.replace(back, () => back + 'if (_tuneWarp) { ++_tuneSeq; _tuneWarp.cancel(); _tuneWarp = null; } '); else console.warn('⚠ 首頁「回去轉頻率」那行改過了，試用頁這次沒加上作廢晚到的專輯頁'); }
// 專輯頁放試聽前先問星圖要網址（小表裡有），不必等試聽總表；「同頻率再抽一張」也是。對不上只印一行
{ const pv = "      previewUrl: r._previewUrl || '',\n"; if (h.split(pv).length === 2) h = h.replace(pv, () => "      previewUrl: r._previewUrl || (r._mode === 'tune' && DipTune.previewOf?.(r)) || '',\n"); else console.warn('⚠ 首頁的 gpPlayPreview 改過了，試用頁這次沒接上小表的試聽網址'); }
// 首頁翻開專輯時會先查來源、預抓試聽。試用頁不要：星圖正在唱（或正在抓）的那張已經交給專輯頁、再抽的那張小表有網址，
// 它在總表還沒載到時會查到另一個檔，白抓 800 多 KB 還跟真正要放的搶。對不上只印一行
{ const wm = "        void window.DipPlayer?.warmAlbum?.({ artist: card.artist, album: card.album });\n      }\n      // 跟封面一起查"; if (h.split(wm).length === 2) h = h.replace(wm, () => wm.replace(/^ *void window.*\n/, '')); else console.warn('⚠ 首頁翻開專輯時預抓試聽那行改過了，試用頁這次沒改它'); }
// 「同頻率再抽一張」抽到遠處的卡，小表那一檔可能還在路上：等它（最多 3 秒）再翻開，不然專輯頁會自己去別處找、收訊差就找不到；封面原始檔改抓 1200 點版
{ const w = 'const [mineN, gameId] = await Promise.all([mineP, gameP]);\n      if (seq !== _tuneSeq) { warp.cancel(); return; }   // 這段期間又抽了一張'; if (h.split(w).length === 2) h = h.replace(w, () => w.replace('gameP]);', 'gameP, DipTune.rowReady?.(card, 3000)]); assets.coverUrl = DipTune.fitCover?.(assets.coverUrl) || assets.coverUrl;')); else console.warn('⚠ 首頁翻開專輯那段改過了，試用頁這次沒加上等小表、封面改抓小一點的'); }
// 專輯資料要等資料庫；收訊差時可能十幾秒都不回：最多等 6 秒，先用手上的封面打開。對不上只印一行
{ const as = 'try { assets = await resolveCardAssets(card.artist, card.album); }'; if (h.split(as).length === 2) h = h.replace(as, () => 'try { const p = resolveCardAssets(card.artist, card.album); assets = await (DipTune.hurry ? DipTune.hurry(p, card) : p); }'); else console.warn('⚠ 首頁翻開專輯查資料那行改過了，試用頁這次沒加上「最多等 6 秒」'); }
// 再抽一張時星圖會先唱起來（singAhead）：專輯頁一律先認正在播的是不是這張，是就接著播（gpAdoptPreview 自己會核對藝人、專輯）
{ const cp = '_continuePreview: !!continuing,'; if (h.split(cp).length === 2) h = h.replace(cp, '_continuePreview: true,'); else console.warn('⚠ 首頁的 _continuePreview 改過了，試用頁再抽一張時會從頭再播一次'); }
// 歌改由 <audio> 播的時候（從 IG 點連結進來，AudioContext 還不准），再 unlock 一次會先把 <audio> 停掉重來，
// 播放器會當成被別的 App 搶走、整個關掉。那時只要叫醒 AudioContext；對不上只印一行
{ const un = 'window.DipPlayer.unlock?.({ grant, hold });'; if (h.split(un).length === 2) h = h.replace(un, () => 'if (window.DipPlayer.debugState?.().elem) window.DipPlayer.audioContext()?.resume()?.catch(() => {}); else ' + un); else console.warn('⚠ 首頁的 gpEnsurePlayer 改過了，試用頁這次沒加上「<audio> 正在播就不重新武裝」'); }
// 頻寬先給第一首歌（2026-12-22 量的：每秒 1.6 Mbps 時，開場那首要跟這些搶，四十幾秒還沒出聲）。
// __labOpen()＝第一首出聲了而且網路夠快、或離開頻率光譜、或過了 45 秒，後面這幾樣才開始載
// （網路不夠快就等離開：這 2.6 MB 會跟下一首搶，每秒 200 KB 時整首要二十秒才接上）；__labOpen(true)＝翻開專輯，只放行試聽總表：
//   ・播放器一掛上就抓的試聽總表（壓縮後 1.3 MB）——試用頁每張卡的試聽網址都在小表裡，用不到它，專輯頁才要；
//   ・商店頁的橫幅圖、上緣的店名大圖；・客服視窗。對不上的只印一行，照原本的時機載
{ const soft = (from, to, what) => { if (h.split(from).length === 2) h = h.replace(from, () => to); else console.warn('⚠ 首頁的' + what + '改過了，試用頁這次照原本的時機載'); };
  const dp = h.match(/<script src="dip-player\.js\?v=\d+"><\/script>/)?.[0];
  if (!dp) console.warn('⚠ 首頁的播放器標籤改過了，試用頁這次照原本的時機載'); else soft(dp, `<script>(function () { var f = window.fetch, go, map, m = new Promise(function (r) { map = r; }); window.__labWait = new Promise(function (r) { go = r; }); window.__labWait.then(function () { map(); document.querySelectorAll('[data-lab-src]').forEach(function (i) { i.src = i.dataset.labSrc; }); }); window.__labOpen = function (only) { only ? map() : go(); }; setTimeout(function w() { var L = window.DipTune && window.DipTune.lab; if (L && L.AIR && L.AIR.ms > 500) setTimeout(w, 15000); else go(); }, 45000);
  window.fetch = function (u) { var a = arguments, me = this; return /apple-audio-runtime/.test(String(u && u.url || u)) ? m.then(function () { return f.apply(me, a); }) : f.apply(me, a); }; })();</script>\n${dp}`, '播放器標籤');
  soft("  loadBannerSetting();\n\n", "  (window.__labWait || Promise.resolve()).then(() => loadBannerSetting());\n\n", '橫幅');
  // 商店頁上緣的店名大圖（380 KB）：開場蓋在星圖底下看不到
  if (h.includes('window.__labWait = new Promise')) soft('<img src="logo-tc.png?v=4"', '<img data-lab-src="logo-tc.png?v=4"', '店名大圖');
  soft('s0.parentNode.insertBefore(s1,s0);', '(window.__labWait || Promise.resolve()).then(function () { setTimeout(function () { s0.parentNode.insertBefore(s1,s0); }, 6000); });', '客服視窗'); }
// 上面動過的那幾段程式先檢查文法，壞了就不寫檔（丟錯；部署時只印一行，不擋正式站）
{ const js = t => [...t.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)].filter(m => !/type="(?!module|text\/javascript)/.test(m[1])).map(m => [/type="module"/.test(m[1]), m[2]]), old = new Set(js(home).map(x => x[1]));
  for (const [mod, code] of js(h)) { if (old.has(code)) continue; const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tune-lab-')), mod ? 'a.mjs' : 'a.cjs'); fs.writeFileSync(f, code); try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { throw new Error('改過的程式文法壞了，試用頁不寫檔：' + String(e.stderr || e.message).slice(0, 400)); } finally { fs.rmSync(path.dirname(f), { recursive: true, force: true }); } } }
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, h);
console.log('✓ 頻率光譜試用頁', out, h.length, 'bytes', 'engine', ver);

// 播放器 YouTube 索引路徑的無頭測試（Chromium＋假 YouTube iframe API＋路由假資料，不連外網）。
// 驗：Apple 有就播 Apple、沒有就播 YouTube 最紅那首 30 秒、對戰頁 itunes-only 不碰 YouTube、unavailable 卡也播 YouTube、
// YT 固定連結借索引的最紅那首／對不上就從第一首、兩份索引都沒有的卡照舊即時查、iPhone 未解鎖回 Y2、點一下解鎖後能播。
// 用法：node yt-player-test.mjs [--quick]（--quick 跳過 31 秒的 30 秒截止測試）
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright'); // 全域安裝的 playwright（ESM import 吃不到 NODE_PATH）
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const QUICK = process.argv.includes('--quick');
const playerSrc = fs.readFileSync(process.env.PLAYER_FILE || path.join(ROOT, 'dip-player.js'), 'utf8'); // PLAYER_FILE＝拿舊版跑，確認新測試抓得到舊問題
const norm = vm.runInNewContext(`(${playerSrc.match(/function normalizePreviewText\([\s\S]*?\n  \}/)[0]})`);
const key = (a, b) => norm(a) + '\u0000' + norm(b);
const ORIGIN = 'http://dip.test';
const WORKER = 'https://dip-vinyl-worker.kubinice06.workers.dev';

const appleMap = { version: 1, entries: { [key('Apple Artist', 'Apple Album')]: ['US', '111', 'https://audio.test/a1.m4a', 'apple-album'] } };
const ytMap = { version: 1, entries: {
  [key('Yt Artist', 'Yt Album')]: ['OLAK5uy_TESTLIST0001', 'HLVIDEO0001', 300, 'Big Song'],
  [key('Video Artist', 'Full Album Card')]: ['', 'FULLVIDEO01', 2400, 'Video Artist - Full Album Card (Full Album)'],
  [key('Pin Artist', 'Pin Album')]: ['OLAK5uy_PINLIST00001', 'PINHLVIDEO1', 200, 'Pinned Hit'],
  [key('Both Artist', 'Both Album')]: ['OLAK5uy_BOTHLIST0001', 'BOTHVIDEO01', 250, 'Should Not Play'],
  [key('List Artist', 'List Album')]: ['OLAK5uy_LISTONLY0001', '', 0, ''],
} };
appleMap.entries[key('Both Artist', 'Both Album')] = ['US', '222', 'https://audio.test/a1.m4a', 'both'];

// 1 秒靜音 WAV（副檔名是 .m4a，decodeAudioData 看內容）
function wav() {
  const n = 8000, b = Buffer.alloc(44 + n);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); b.fill(128, 44);
  return b;
}
const html = `<!doctype html><html><head><meta charset="utf-8"></head><body>
<div id="m"></div><button id="tap" style="width:200px;height:80px">tap</button><button id="tapNoYt" style="width:200px;height:80px">battle</button>
<script>
window.__yt = { calls: [], state: -1, video: '', list: '', volume: 100, muted: false, made: 0, stall: [] };
if (!location.search.includes('noyt')) window.YT = { Player: function (host, opts) {
  const y = window.__yt, self = this; y.made++;
  // 真的 YouTube API 會非同步送 onStateChange；stall 裡的影片停在待播（5）不會開始
  const set = st => { y.state = st; setTimeout(() => opts.events && opts.events.onStateChange && opts.events.onStateChange({ data: st, target: self }), 0); };
  const start = v => set(y.stall.includes(v) ? 5 : 1);
  y.externalPause = () => set(2);
  this.loadVideoById = o => { y.calls.push(['loadVideoById', o]); y.video = typeof o === 'string' ? o : o.videoId; y.list = ''; start(y.video); };
  this.loadPlaylist = o => { y.calls.push(['loadPlaylist', o]); y.list = o.list; y.video = 'PLFIRST0001'; start(y.video); };
  this.playVideo = () => { y.calls.push(['playVideo', y.video]); start(y.video); };
  this.pauseVideo = () => { y.calls.push(['pauseVideo']); set(2); };
  this.mute = () => { y.muted = true; }; this.unMute = () => { y.muted = false; };
  this.setVolume = v => { y.volume = v; }; this.getVolume = () => y.volume;
  this.getVideoData = () => ({ video_id: y.video }); this.getPlaylistId = () => y.list || null;
  this.getPlayerState = () => y.state; this.setShuffle = () => {}; this.setLoop = () => {};
  y.video = opts.videoId || '';
  setTimeout(() => opts.events && opts.events.onReady && opts.events.onReady({ target: self }), 30);
} };
window.__states = [];
window.DipPreviewStatus = { 'yt artist|yt album': 'youtube', 'ghost artist|ghost album': 'youtube' };
</script>
<script src="/dip-player.js"></script>
<script>
DipPlayer.mount(document.getElementById('m'), { hidden: true });
DipPlayer.onStateChange(s => window.__states.push({ status: s.status, provider: s.provider, code: s.code, artist: s.artist, album: s.album, trackName: s.trackName }));
window.__revoked = []; DipPlayer.onAutoplayRevoked(info => window.__revoked.push(info));
document.getElementById('tap').addEventListener('click', () => { window.__unlocked = DipPlayer.unlock({ grant: true }); });
document.getElementById('tapNoYt').addEventListener('click', () => { window.__unlocked = DipPlayer.unlock({ grant: true, youtube: false }); });
</script></body></html>`;

const workerHits = [];
async function setup(context) {
  await context.route('**/*', async route => {
    const u = new URL(route.request().url());
    if (u.origin === ORIGIN) {
      if (u.pathname === '/__test.html') return route.fulfill({ status: 200, contentType: 'text/html', body: html });
      if (u.pathname === '/dip-player.js') return route.fulfill({ status: 200, contentType: 'application/javascript', body: playerSrc });
      if (u.pathname === '/data/apple-audio-runtime-v1.json') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(appleMap) });
      if (u.pathname === '/data/youtube-preview-runtime-v1.json') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ytMap) });
      return route.fulfill({ status: 404, body: '' });
    }
    if (u.origin === 'https://audio.test') return route.fulfill({ status: 200, contentType: 'audio/wav', body: wav(), headers: { 'Access-Control-Allow-Origin': '*' } });
    if (u.origin === WORKER) { workerHits.push(u.pathname + u.search); return route.fulfill({ status: 200, contentType: 'application/json', body: '{}', headers: { 'Access-Control-Allow-Origin': '*' } }); }
    if (/(^|\.)itunes\.apple\.com$/.test(u.hostname)) workerHits.push(u.hostname + u.pathname); // 桌機即時查先走 Apple JSONP
    return route.fulfill({ status: 404, body: '' }); // 其餘一律不連外（含 YouTube）
  });
}
const play = (page, o) => page.evaluate(o => window.DipPlayer.playAlbum(o), o);
const yt = page => page.evaluate(() => JSON.parse(JSON.stringify(window.__yt)));
const lastState = page => page.evaluate(() => window.__states[window.__states.length - 1]);
const results = [];
const check = async (name, fn) => { try { await fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name, e.message.split('\n')[0]]); } };

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  // ── 桌機 ──
  const ctx = await browser.newContext();
  await setup(ctx);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(ORIGIN + '/__test.html');
  await page.waitForFunction(() => window.DipPlayer);

  await check('Apple 索引有的卡播 Apple、不碰 YouTube', async () => {
    const ok = await play(page, { artist: 'Apple Artist', album: 'Apple Album', prefer: 'itunes' });
    const s = await lastState(page);
    assert.equal(ok, true); assert.equal(s.provider, 'itunes');
    assert.equal((await yt(page)).calls.filter(c => c[0] === 'loadVideoById' || c[0] === 'loadPlaylist').length, 0);
  });
  await check('兩份索引都有：Apple 優先', async () => {
    const ok = await play(page, { artist: 'Both Artist', album: 'Both Album', prefer: 'itunes' });
    assert.equal(ok, true); assert.equal((await lastState(page)).provider, 'itunes');
    assert.ok(!(await yt(page)).calls.some(c => c[0] === 'loadVideoById' && c[1]?.videoId === 'BOTHVIDEO01'));
  });
  await check('Apple 沒有、YouTube 索引有：播最紅那首的 30 秒窗', async () => {
    const before = workerHits.length;
    const ok = await play(page, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' });
    const s = await lastState(page), y = await yt(page);
    const load = y.calls.filter(c => c[0] === 'loadVideoById').at(-1)?.[1];
    assert.equal(ok, true); assert.equal(s.status, 'playing'); assert.equal(s.provider, 'youtube'); assert.equal(s.trackName, 'Big Song');
    assert.equal(load.videoId, 'HLVIDEO0001');
    assert.ok(load.startSeconds >= 10 && load.startSeconds <= 300 - 40, 'start ' + load.startSeconds);
    assert.equal(load.endSeconds, load.startSeconds + 30);
    assert.equal(workerHits.length, before, '不該即時查 Apple：' + workerHits.slice(before).join(','));
    assert.equal(y.muted, false);
  });
  await check('對戰頁 itunes-only：不播 YouTube', async () => {
    const n = (await yt(page)).calls.length;
    const ok = await play(page, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes-only' });
    const y = await yt(page);
    assert.equal(ok, false);
    assert.equal(y.calls.slice(n).filter(c => c[0] === 'loadVideoById' || c[0] === 'loadPlaylist').length, 0);
  });
  await check('unavailable（fixedOnly）卡：播 YouTube 索引', async () => {
    const ok = await play(page, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes', fixedOnly: true });
    assert.equal(ok, true); assert.equal((await lastState(page)).provider, 'youtube');
  });
  await check('整張專輯影片（沒有清單）：在影片裡取 30 秒', async () => {
    const ok = await play(page, { artist: 'Video Artist', album: 'Full Album Card', prefer: 'itunes', fixedOnly: true });
    const load = (await yt(page)).calls.filter(c => c[0] === 'loadVideoById').at(-1)?.[1];
    assert.equal(ok, true); assert.equal(load.videoId, 'FULLVIDEO01'); assert.ok(load.startSeconds >= 10 && load.startSeconds <= 2400 - 40);
  });
  await check('YT 固定連結與索引同清單：借最紅那首', async () => {
    const ok = await play(page, { artist: 'Pin Artist', album: 'Pin Album', prefer: 'itunes', previewUrl: 'https://music.youtube.com/playlist?list=OLAK5uy_PINLIST00001', fixedOnly: true });
    const load = (await yt(page)).calls.filter(c => c[0] === 'loadVideoById').at(-1)?.[1];
    assert.equal(ok, true); assert.equal(load.videoId, 'PINHLVIDEO1');
  });
  await check('YT 固定連結與索引不同清單：照固定連結從第一首播', async () => {
    const ok = await play(page, { artist: 'Pin Artist', album: 'Pin Album', prefer: 'itunes', previewUrl: 'https://music.youtube.com/playlist?list=OLAK5uy_OTHERLIST001', fixedOnly: true });
    const lp = (await yt(page)).calls.filter(c => c[0] === 'loadPlaylist').at(-1)?.[1];
    assert.equal(ok, true); assert.equal(lp.list, 'OLAK5uy_OTHERLIST001'); assert.equal(lp.index, 0);
  });
  await check('YT 固定連結在 itunes-only：照舊靜音停下（YT-MUTED）', async () => {
    const ok = await play(page, { artist: 'Pin Artist', album: 'Pin Album', prefer: 'itunes-only', previewUrl: 'https://music.youtube.com/playlist?list=OLAK5uy_PINLIST00001', fixedOnly: true });
    const s = await lastState(page);
    assert.equal(ok, false); assert.equal(s.code, 'YT-MUTED');
  });
  await check('YT 固定連結但索引沒收（複驗退掉）：照舊靜音停下', async () => {
    const n = (await yt(page)).calls.length;
    const ok = await play(page, { artist: 'Rejected Pin', album: 'Wrong Album', prefer: 'itunes', previewUrl: 'https://music.youtube.com/playlist?list=OLAK5uy_REJECTED0001', fixedOnly: true });
    const s = await lastState(page);
    assert.equal(ok, false); assert.equal(s.code, 'YT-MUTED');
    assert.equal((await yt(page)).calls.slice(n).filter(c => c[0] === 'loadVideoById' || c[0] === 'loadPlaylist').length, 0);
  });
  await check('兩份索引都沒有：照舊即時查 Apple，不碰 YouTube', async () => {
    const before = workerHits.length, n = (await yt(page)).calls.length;
    const ok = await play(page, { artist: 'Nobody Artist', album: 'Nothing Album', prefer: 'itunes' });
    assert.equal(ok, false);
    assert.ok(workerHits.length > before, '沒有即時查 Apple');
    assert.equal((await yt(page)).calls.slice(n).filter(c => c[0] === 'loadVideoById' || c[0] === 'loadPlaylist').length, 0);
  });
  await check('狀態 youtube、索引沒收：視同固定來源，不即時查 Apple（S11）', async () => {
    const before = workerHits.length, n = (await yt(page)).calls.length;
    const ok = await play(page, { artist: 'Ghost Artist', album: 'Ghost Album', prefer: 'itunes' });
    const s = await lastState(page);
    assert.equal(ok, false); assert.equal(s.status, 'error'); assert.equal(s.code, 'S11');
    assert.equal(workerHits.length, before, '不該即時查：' + workerHits.slice(before).join(','));
    assert.equal((await yt(page)).calls.slice(n).filter(c => c[0] === 'loadVideoById' || c[0] === 'loadPlaylist').length, 0);
  });
  await check('狀態 youtube、索引有：播 YouTube', async () => {
    const ok = await play(page, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' });
    assert.equal(ok, true); assert.equal((await lastState(page)).provider, 'youtube');
  });
  await check('warmAlbum 遇到 YouTube 索引的卡：不做即時 Apple 查詢、不下載', async () => {
    const before = workerHits.length;
    await page.evaluate(() => window.DipPlayer.warmAlbum({ artist: 'Video Artist', album: 'Full Album Card' }));
    await page.waitForTimeout(300);
    assert.equal(workerHits.length, before, '預熱時即時查了：' + workerHits.slice(before).join(','));
  });
  await check('被取代的 YouTube 請求逾時：不會把新的試聽暫停', async () => {
    await page.evaluate(() => { window.__yt.stall = ['FULLVIDEO01']; });
    const pA = play(page, { artist: 'Video Artist', album: 'Full Album Card', prefer: 'itunes', fixedOnly: true }); // 卡在待播
    await page.waitForTimeout(300);
    const okB = await play(page, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' });
    assert.equal(okB, true);
    assert.equal(await pA, false);
    await page.waitForTimeout(300);
    const y = await yt(page);
    assert.equal(y.state, 1, '新的試聽被舊請求暫停了'); assert.equal(y.video, 'HLVIDEO0001');
    assert.equal((await lastState(page)).status, 'playing');
    await page.evaluate(() => { window.__yt.stall = []; });
  });
  await check('桌機 YouTube 播放中再點一下（unlock）：不會把正在播的停掉', async () => {
    const ok = await play(page, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' });
    assert.equal(ok, true);
    const n = (await yt(page)).calls.length;
    await page.click('#tap');
    await page.waitForTimeout(500);
    const y = await yt(page);
    assert.ok(!y.calls.slice(n).some(c => c[0] === 'pauseVideo'), 'unlock 把正在播的停了');
    assert.equal(y.state, 1);
  });
  await check('YouTube 被外部暫停（iframe 自己停了）：狀態收成 stopped、不撤回自動播放', async () => {
    const ok = await play(page, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' });
    assert.equal(ok, true);
    const r0 = await page.evaluate(() => window.__revoked.length);
    await page.evaluate(() => window.__yt.externalPause());
    await page.waitForTimeout(700);
    assert.equal((await lastState(page)).status, 'stopped');
    assert.equal(await page.evaluate(() => window.__revoked.length), r0, '頁面在前景時不該當成被中斷');
  });
  await check('頁面在背景時 YouTube 被停（別的 App 拿走焦點）：比照 Apple 撤回自動播放', async () => {
    const ok = await play(page, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' });
    assert.equal(ok, true);
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); window.__yt.externalPause(); });
    await page.waitForTimeout(700);
    const rv = await page.evaluate(() => window.__revoked.at(-1));
    await page.evaluate(() => { delete document.visibilityState; });
    assert.equal((await lastState(page)).status, 'stopped');
    assert.equal(rv?.reason, 'youtube-interrupted');
  });
  await check('淡出停止期間有新請求起播前就失敗（S11）：淡出結束照樣停', async () => {
    const ok = await play(page, { artist: 'List Artist', album: 'List Album', prefer: 'itunes' });
    assert.equal(ok, true);
    await page.evaluate(() => window.DipPlayer.stop({ fade: true }));
    const okB = await play(page, { artist: 'Ghost Artist', album: 'Ghost Album', prefer: 'itunes' });
    assert.equal(okB, false);
    await page.waitForTimeout(2200);
    assert.equal((await yt(page)).state, 2, '淡出後 iframe 還在播');
  });
  if (!QUICK) await check('沒有最紅那首的清單：之後的請求起播前就失敗，30 秒照樣停', async () => {
    const ok = await play(page, { artist: 'List Artist', album: 'List Album', prefer: 'itunes' });
    assert.equal(ok, true);
    assert.equal((await yt(page)).calls.filter(c => c[0] === 'loadPlaylist').at(-1)?.[1]?.list, 'OLAK5uy_LISTONLY0001');
    const okB = await play(page, { artist: 'Ghost Artist', album: 'Ghost Album', prefer: 'itunes' });
    assert.equal(okB, false);
    await page.waitForTimeout(31000);
    const y = await yt(page);
    assert.equal(y.state, 2, '清單一直播下去'); assert.equal(y.calls.at(-1)[0], 'pauseVideo');
  });
  if (!QUICK) await check('YouTube 試聽 30 秒後自己停（淡出）', async () => {
    const ok = await play(page, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' });
    assert.equal(ok, true);
    await page.waitForTimeout(31500);
    const s = await lastState(page), y = await yt(page);
    assert.equal(s.status, 'stopped'); assert.equal(y.calls.at(-1)[0], 'pauseVideo'); assert.ok(y.volume <= 5, 'volume ' + y.volume);
  });
  await check('桌機頁面沒有 JS 錯誤', async () => { assert.deepEqual(errors, []); });
  await ctx.close();

  // ── iPhone（UA 判 iOS）──
  const ictx = await browser.newContext({ ...devices['iPhone 13'] });
  await setup(ictx);
  const ip = await ictx.newPage();
  const ierrors = []; ip.on('pageerror', e => ierrors.push(e.message));
  await ip.goto(ORIGIN + '/__test.html');
  await ip.waitForFunction(() => window.DipPlayer);
  await check('iPhone 未解鎖：回 Y2（stopped，不跳找不到）且在背景建好播放器', async () => {
    const ok = await play(ip, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' });
    const s = await lastState(ip);
    assert.equal(ok, false); assert.equal(s.status, 'stopped'); assert.equal(s.code, 'Y2');
    await ip.waitForFunction(() => window.__yt.made === 1);
    assert.equal((await yt(ip)).calls.filter(c => c[0] === 'loadVideoById').length, 0);
  });
  await check('iPhone 手勢外呼叫 unlock：不解鎖 YouTube（之後的手勢才解）', async () => {
    // Playwright 的 evaluate 本身算一次使用者手勢（CDP userGesture），所以排 5.6 秒後、手勢過期才呼叫
    await ip.evaluate(() => setTimeout(() => { window.__act = navigator.userActivation?.isActive; window.__u = window.DipPlayer.unlock({ grant: true }); }, 5600));
    await ip.waitForTimeout(6200);
    assert.equal(await ip.evaluate(() => window.__act), false, '測試環境的手勢沒過期');
    assert.ok(!(await yt(ip)).calls.some(c => c[0] === 'playVideo'), '手勢外就起播解鎖了');
  });
  await check('iPhone 對戰頁手勢（unlock youtube:false）：播放器在也不碰 YouTube', async () => {
    const n = (await yt(ip)).calls.length;
    await ip.tap('#tapNoYt');
    assert.ok(!(await yt(ip)).calls.slice(n).some(c => c[0] === 'playVideo'), '對戰頁手勢解鎖了 YouTube');
  });
  await check('iPhone 點一下（unlock grant）解鎖後能播', async () => {
    await ip.tap('#tap');
    const y0 = await yt(ip);
    assert.ok(y0.calls.some(c => c[0] === 'playVideo'), '手勢裡沒有起播解鎖');
    const ok = await play(ip, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' });
    assert.equal(ok, true); assert.equal((await lastState(ip)).provider, 'youtube');
  });
  await check('iPhone 頁面沒有 JS 錯誤', async () => { assert.deepEqual(ierrors, []); });
  await ictx.close();

  // ── iPhone、YouTube API 載不到（被擋）──
  const nctx = await browser.newContext({ ...devices['iPhone 13'] });
  await setup(nctx);
  const np = await nctx.newPage();
  await np.goto(ORIGIN + '/__test.html?noyt');
  await np.waitForFunction(() => window.DipPlayer);
  await check('iPhone YouTube API 載不到：先 Y2，確定建不起來後回 Y0（不再一直叫人再點一次）', async () => {
    assert.equal(await play(np, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' }), false);
    assert.equal((await lastState(np)).code, 'Y2');
    await np.waitForTimeout(800);
    assert.equal(await play(np, { artist: 'Yt Artist', album: 'Yt Album', prefer: 'itunes' }), false);
    const s = await lastState(np);
    assert.equal(s.code, 'Y0'); assert.equal(s.status, 'error');
  });
  await nctx.close();
} finally { await browser.close(); }
for (const r of results) console.log(r.join('  '));
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

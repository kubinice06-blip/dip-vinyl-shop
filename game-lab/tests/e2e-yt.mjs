// 名盤名曲放 YouTube 的那幾首（店主 2027-01-01「沒有找到試聽片段的 去yt找」；fx.js「YouTube」）
//   YouTube 在測試機上會被擋，這裡把它的播放器換成假的（照真的會發的狀態），檢查的是遊戲這一邊：開始、換歌、停、靜音、切背景、30 秒收尾、被擋
//   node tests/e2e-yt.mjs（要先在 repo 根目錄開 python3 -m http.server 8910）
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = (process.env.LAB_BASE || 'http://localhost:8910') + '/game-lab/';
const SIX = ['takayanagi-erode', 'seikatsu-ny', 'zslo-zero', 'taike-revenge', 'hijokaidan-smash', 'brotzmann-spray'];
const STUB = `(()=>{const T=window.__yt={vol:0,state:-1,loads:[],delay:150,block:false,made:0};
window.YT={Player:function(el,o){T.made++;const f=document.createElement('iframe');f.width=o.width;f.height=o.height;el.replaceWith(f);const me=this,say=s=>{T.state=s;o.events.onStateChange({data:s})};T.end=()=>say(0);
me.unMute=()=>{T.mute=false};me.mute=()=>{T.mute=true};me.setVolume=v=>{T.vol=v};me.getPlayerState=()=>T.state;me.playVideo=()=>{if(T.state===2){T.state=3;T.h=setTimeout(()=>say(1),20)}};me.pauseVideo=()=>{clearTimeout(T.h);if(T.state===1||T.state===3)say(2)};
me.loadVideoById=x=>{T.loads.push(x);clearTimeout(T.h);T.state=3;T.h=setTimeout(()=>{if(T.block){T.state=-1;o.events.onError({data:150})}else say(1)},T.delay)};setTimeout(()=>o.events.onReady(),100)}};
setTimeout(()=>window.onYouTubeIframeAPIReady(),50)})()`;
let bad = 0; const ok = (c, t, x) => { console.log((c ? 'ok   ' : 'FAIL ') + t + (c ? '' : '  ' + JSON.stringify(x))); if (!c) bad++; };
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 393, height: 671 }, isMobile: true, hasTouch: true }), p = await ctx.newPage(), errs = [], hits = [];
p.on('pageerror', e => errs.push(e.message));
await ctx.route('https://www.youtube.com/**', r => { hits.push(r.request().url()); return r.fulfill({ contentType: 'text/javascript', body: STUB }); });
await p.goto(BASE); await p.waitForSelector('[data-a=push]');
await p.evaluate(() => { const s = document.querySelector('[data-a=snd]'); if (s && s.getAttribute('aria-pressed') === 'false') s.click(); });
await p.mouse.click(5, 300); await p.evaluate(() => { const f = window.DipLabFx; if (f.init) f.init(); f.setSound(true); }); await p.waitForTimeout(200);
ok(!hits.length, '一開遊戲不連 YouTube（要用才載入）', hits);
const ids = await p.evaluate(S => { const A = window.DipLabContent.v9.ace.abil, C = window.DipLabContent.cards; window.__k = {}; Object.keys(A).forEach(k => { if (S.includes(A[k].id)) window.__k[A[k].id] = k; }); return S.map(x => [x, C[window.__k[x]] && C[window.__k[x]].yt]); }, SIX);
ok(ids.every(x => x[1] && x[1].id), '六張都有影片', ids);
const play = (id, o) => p.evaluate(([id, o]) => window.DipLabFx.music.play(window.DipLabContent.cards[window.__k[id] || id], o || { fadeMs: 200 }), [id, o]);
const st = () => p.evaluate(() => { const m = window.DipLabFx.music, c = m.current(); return { on: m.playing(), cur: c && c.id, vol: window.__yt.vol, s: window.__yt.state, n: window.__yt.loads.length, last: window.__yt.loads.at(-1), made: window.__yt.made, load: m.loading() }; });
for (const id of SIX) {
  const r = await play(id); await p.waitForTimeout(350); const s = await st(), y = ids.find(x => x[0] === id)[1];
  ok(r === true && s.on && s.last.videoId === y.id && s.last.startSeconds === y.at && s.vol > 30, id + '：放對影片、從對的秒數、有音量', { r, s });
}
ok((await st()).made === 1, '從頭到尾只開一個播放器');
ok(await p.evaluate(() => { const r = document.querySelector('.lb-yt').getBoundingClientRect(), f = document.querySelector('.lb-yt iframe'); return r.right < 0 && +f.width === 200 && document.documentElement.scrollWidth <= innerWidth; }), '播放器藏在畫面外、不撐開版面');
await p.evaluate(() => window.DipLabFx.music.stop({ fadeMs: 200 })); await p.waitForTimeout(400); let s = await st();
ok(!s.on && !s.cur && s.s === 2 && s.vol === 0, '停：淡出後真的暫停', s);
const apple = await p.evaluate(() => Object.values(window.DipLabContent.cards).find(c => c.previewUrl && !c.yt && c.core !== false).id);
await ctx.route('https://audio-ssl.itunes.apple.com/**', async r => { const n = 44100 * 2, a = Buffer.alloc(44 + n * 2); a.write('RIFF', 0); a.writeUInt32LE(36 + n * 2, 4); a.write('WAVEfmt ', 8); a.writeUInt32LE(16, 16); a.writeUInt16LE(1, 20); a.writeUInt16LE(1, 22); a.writeUInt32LE(44100, 24); a.writeUInt32LE(88200, 28); a.writeUInt16LE(2, 32); a.writeUInt16LE(16, 34); a.write('data', 36); a.writeUInt32LE(n * 2, 40); await r.fulfill({ contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: a }); });
await play(SIX[0]); const a1 = await play(apple); await p.waitForTimeout(400); s = await st();
ok(a1 && s.cur === apple && s.s === 2, '換成一般試聽：影片停掉', s);
await play(SIX[1]); await p.waitForTimeout(300); s = await st(); ok(s.on && s.s === 1 && s.cur !== apple, '從一般試聽換成影片', s);
// 播到一半換：還沒開始的那次收掉
await p.evaluate(() => { window.__yt.delay = 800; }); const q = await p.evaluate(([a, b]) => { const C = window.DipLabContent.cards, m = window.DipLabFx.music, w = {}; return Promise.all([m.play(C[window.__k[a]], { why: w }), m.play(C[window.__k[b]], {})]).then(x => x.concat(w.r)); }, [SIX[2], SIX[3]]);
ok(q[0] === false && q[1] === true && q[2] === 'stale', '連點兩張：只放後面那張', q);
const c1 = p.evaluate(a => window.DipLabFx.music.play(window.DipLabContent.cards[window.__k[a]], {}), SIX[4]); await p.waitForTimeout(150); await p.evaluate(() => window.DipLabFx.music.stop({ fadeMs: 0 }));
ok(await c1 === false, '還在載入就停：收場'); await p.waitForTimeout(1000); s = await st(); ok(!s.on && s.s !== 1, '……之後也不會突然出聲', s);
await p.evaluate(() => { window.__yt.delay = 100; });
await play(SIX[5], { fadeMs: 100, maxMs: 2000 }); await p.waitForTimeout(2300); s = await st(); ok(!s.on && s.s === 2, 'maxMs：時間到收掉', s);
await play(SIX[5]); await p.evaluate(() => window.DipLabFx.music.mute()); await p.waitForTimeout(1000); s = await st(); ok(!s.on && s.s === 2, '關聲音：停', s);
await play(SIX[5]); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(150); s = await st(); ok(!s.on && s.s === 2, '切到背景：馬上停', s);
await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
await p.evaluate(() => { window.__end = []; window.DipLabFx.music.onEnded(c => window.__end.push(c.id)); window.DipLabFx.music.stop({ fadeMs: 0 }); });
await play(SIX[3]); await p.evaluate(() => window.__yt.end()); await p.waitForTimeout(600); ok((await p.evaluate(() => window.__end.length)) === 1 && !(await st()).on, '影片自己結束：當成放完'); await p.waitForTimeout(1200); await p.evaluate(() => window.DipLabFx.music.stop({ fadeMs: 0 }));   // 這個畫面放完會重播同一首（ui.js onMusicEnded）：等它播了再停
await p.evaluate(() => window.DipLabFx.music.setVolume(0.3)); await play(SIX[3]); await p.waitForTimeout(400); s = await st(); ok(s.vol === 30, '音樂音量調小：影片跟著', s); await p.evaluate(() => window.DipLabFx.music.setVolume(0.5)); await p.waitForTimeout(450); ok((await st()).vol === 50, '……放的時候調也跟著');
await p.evaluate(() => window.DipLabFx.music.stop({ fadeMs: 0 })); await p.waitForTimeout(200);
// 對決點開名盤那一頁：先靜音載好、停著，按下去不用再載
const n1 = (await st()).n; await p.evaluate(k => window.DipLabFx.music.preload([window.DipLabContent.cards[window.__k[k]]], { cue: true }), SIX[4]); await p.waitForTimeout(400); s = await st(); const mu = await p.evaluate(() => window.__yt.mute); ok(s.n === n1 + 1 && s.s === 2 && !s.on && mu, '先載好：靜音、停著', { s, mu });
const tq = Date.now(); await play(SIX[4]); await p.waitForTimeout(350); s = await st(); ok(s.on && s.n === n1 + 1 && s.vol > 30 && !(await p.evaluate(() => window.__yt.mute)), '……按下去直接接著播、有聲音、沒有重載', s);
await p.evaluate(k => window.DipLabFx.music.preload([window.DipLabContent.cards[window.__k[k]]], { cue: true }), SIX[0]); await p.waitForTimeout(300); s = await st(); ok(s.on && s.n === n1 + 1, '……別支影片正在放的時候不去動它', s);
await play(SIX[3]); await p.waitForTimeout(300);
const t30 = Date.now(), n0 = (await st()).n; await p.waitForFunction(() => window.__end.length === 2, null, { timeout: 31000 }); const sec = Math.round((Date.now() - t30) / 1000); await p.waitForTimeout(700); s = await st(); ok(sec >= 26 && sec <= 31 && s.n === n0 + 1 && s.last.startSeconds === 0, '放 30 秒收掉、跟其他試聽一樣從頭重播（等了 ' + sec + ' 秒）', s);
await p.evaluate(() => { window.__yt.block = true; }); const t0 = Date.now(), bl = await play(SIX[0]); ok(bl === false && Date.now() - t0 < 1500 && !(await st()).on, '影片被擋：安靜收場，不卡', { bl, ms: Date.now() - t0 });
ok(!errs.length, '沒有程式錯誤', errs);
await b.close(); console.log(bad ? `e2e-yt：${bad} 件沒過` : 'e2e-yt：全部通過'); process.exit(bad ? 1 : 0);

// game-lab/tests/e2e-cutin.mjs：名盤發動的「甩出唱片」（cutin.js；店主 2026-12-31 定案，往左甩）
//   C1 三張名盤各自真的點「播這張」：畫布蓋在桌面上、沒蓋到兩條聲望、念得出歌名、用的是那套字、沒有金底字條、約 2.5 秒演完、聲望照效果變、對決接著能打
//   C2 演到一半點一下＝直接看結果   C3 減少動態＝只停住歌名   C4 名單外的名盤照舊是金底字條、沒有畫布   C5 ?fast=1 不演
//   LAB_BASE=… LAB_SIZES=393x671,… C_ONLY=C1 node tests/e2e-cutin.mjs
import { launch, newPage, sleep, Q, jsClick, openTitle, tapAt } from './e2e-lib.mjs';
const SZ = (process.env.LAB_SIZES || '393x671').split(',').map(s => s.split('x').map(Number)), ONLY = (process.env.C_ONLY || '').split(',').filter(Boolean), J = JSON.stringify;
let n = 0, bad = 0; const say = (ok, t) => { n++; if (!ok) bad++; console.log((ok ? '✓ ' : '✗ ') + t); };
const b = await launch(), SHOT = process.env.C_SHOT;
const open = async (W, H, id, o = {}) => {
  const { ctx, page } = await newPage(b, W, H, { v9: '1' }), errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.emulateMedia({ reducedMotion: o.rm ? 'reduce' : 'no-preference' });
  await openTitle(page, Q('&try=1' + (o.q || ''))); await jsClick(page, '.lb-try-chip'); await sleep(400);
  await page.evaluate(id => { const C = window.DipLabContent, L = C.v9.ace.list, c = [].concat(L.hall, L.pearl, L.heresy).find(x => C.v9.ace.abil[x].id === id); [...document.querySelectorAll('[data-t^=a10]')].find(e => e.getAttribute('aria-label').includes('《' + C.cards[c].album + '》')).click(); }, id);
  await page.waitForFunction(() => document.querySelector('.dl .hand .tile[data-i="ace"]') && !document.querySelector('.dl .tile.dealing') && !window.DipLabDuel.api().busy(), null, { timeout: 20000 }); await sleep(900);
  for (let i = 0; i < 6; i++) { await page.evaluate(() => { const e = document.querySelector('.ds-say.owner,.lb-dq .nx.on'); if (e) e.click(); }); await sleep(120); }
  await page.evaluate(() => { const d = window.__lab.rawDuel(); d.p.hp = 5; const m = window.DipLabFx.music, p = m.play; window.__song = []; m.play = function (c) { window.__song.push(c && c.previewUrl); return p.apply(this, arguments); }; });
  await tapAt(page, '.dl .hand .tile[data-i="ace"] .cvw'); await page.waitForSelector('.dl .v9o .a10go', { timeout: 5000 }); await sleep(600);
  return { ctx, page, errs };
};
const now = p => p.evaluate(() => { const A = window.DipLabDuel.api(), v = A.view(), R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(x => Math.round(x)); }, c = document.querySelector('.a10cut'), g = document.querySelector('.a10ban');
  return { hp: v.pHp, busy: A.busy(), why: v.apex && v.apex.why, cv: c ? R(c) : null, nm: c && c.getAttribute('aria-label'), ban: !!g && !g.hidden, top: R(document.querySelector('.dl-t') || document.querySelector('.dl'))[1], mine: R(document.querySelector('.dl-p .hpn'))[1], his: R(document.querySelector('.dl-e .hp') || document.querySelector('.dl-e'))[3], font: document.fonts.check('20px DipLabNames', '業') && [...document.fonts].some(f => f.family === 'DipLabNames' && f.status === 'loaded'), song: window.__song.slice(-1)[0] }; });
const done = async p => { const t = Date.now(); await p.waitForFunction(() => !document.querySelector('.a10cut'), null, { timeout: 8000, polling: 20 }); const a = Date.now() - t; await p.waitForFunction(() => !window.DipLabDuel.api().busy(), null, { timeout: 8000 }); return a; };
const T = {
  C1: async (W, H) => { for (const [id, nm, hp] of [['okc-airbag', '業力警察', [8, 10]], ['thriller-no1', '顫慄', [5, 5]], ['delta-crossroads', '十字路口的藍調', [11, 11]]]) {
    const { ctx, page, errs } = await open(W, H, id); await tapAt(page, '.dl .v9o .a10go'); await page.waitForSelector('.a10cut', { state: 'attached', timeout: 3000 }); const t = Date.now(); await sleep(250);
    const a = await now(page), play = await page.evaluate(id => { const C = window.DipLabContent, x = Object.entries(C.v9.ace.abil).find(([, y]) => y.id === id); return x[1].play || C.cards[x[0]].previewUrl || null; }, id);
    if (SHOT) for (const k of [450, 700, 1080, 1700, 2200]) { await sleep(Math.max(0, k - (Date.now() - t))); await page.screenshot({ path: `${SHOT}/${id}-${W}x${H}-${k}.png` }); }
    await done(page); const ms = Date.now() - t, z = await now(page);
    say(a.nm === nm && a.cv[0] <= 0 && a.cv[2] >= W && a.cv[1] >= a.his && a.cv[3] <= a.mine && !a.ban && !z.ban && a.font && ms > 2200 && z.hp >= hp[0] && z.hp <= hp[1] && a.hp !== undefined && z.why && !z.busy && (!play || a.song === play) && !errs.length, `C1 ${W}×${H} ${nm}：畫布 ${J(a.cv)}、他的聲望到 ${a.his}、你的從 ${a.mine} 起、字型 ${a.font}、金底字條 ${a.ban || z.ban}、${ms} ms、聲望 5→${z.hp}、放的歌對 ${!play || a.song === play}、錯誤 ${errs.length}`); await ctx.close(); } },
  C2: async (W, H) => { const { ctx, page, errs } = await open(W, H, 'okc-airbag'); await tapAt(page, '.dl .v9o .a10go'); await page.waitForSelector('.a10cut', { state: 'attached' }); await sleep(700); await page.mouse.click(W / 2, H * .55); const t = Date.now(); const ms = await done(page), z = await now(page);
    say(ms < 400 && z.hp >= 8 && !z.cv && !z.busy && !errs.length, `C2 ${W}×${H} 演到一半點一下：${ms} ms 就收掉、聲望 5→${z.hp}、整段 ${Date.now() - t} ms`); await ctx.close(); },
  C3: async (W, H) => { const { ctx, page, errs } = await open(W, H, 'okc-airbag', { rm: 1 }); await tapAt(page, '.dl .v9o .a10go'); await page.waitForSelector('.a10cut', { state: 'attached' }); await sleep(200);
    const s = () => page.evaluate(() => { const c = document.querySelector('.a10cut'); return c ? c.toDataURL().length : 0; }), x = await s(); await sleep(400); const y = await s(); await done(page); const z = await now(page); say(x > 0 && x === y && z.hp >= 8 && !errs.length, `C3 ${W}×${H} 減少動態：畫面不動 ${x === y}、聲望 5→${z.hp}`); await ctx.close(); },
  C4: async (W, H) => { const { ctx, page, errs } = await open(W, H, 'exodus-lights-out'); await tapAt(page, '.dl .v9o .a10go'); await sleep(300); const a = await now(page); await page.waitForFunction(() => !window.DipLabDuel.api().busy(), null, { timeout: 8000 }); const z = await now(page); say(!a.cv && a.ban && !z.ban && z.why && !errs.length, `C4 ${W}×${H} 名單外的《Exodus》：畫布 ${!!a.cv}、金底字條 ${a.ban}→${z.ban}`); await ctx.close(); },
  C5: async (W, H) => { const { ctx, page, errs } = await open(W, H, 'okc-airbag', { q: '&fast=1' }); await tapAt(page, '.dl .v9o .a10go'); await sleep(60); const a = await now(page); await page.waitForFunction(() => !window.DipLabDuel.api().busy(), null, { timeout: 8000 }); const z = await now(page); say(!a.cv && z.hp >= 8 && !errs.length, `C5 ${W}×${H} 測試用的快轉不演：聲望 5→${z.hp}`); await ctx.close(); },
};
const jobs = SZ.flatMap(([w, h]) => Object.keys(T).filter(k => !ONLY.length || ONLY.includes(k)).map(k => [k, w, h]));
await Promise.all(Array.from({ length: +process.env.C_P || 3 }, async () => { while (jobs.length) { const [k, w, h] = jobs.shift(); try { await T[k](w, h); } catch (e) { say(false, `${k} ${w}×${h} 壞掉：${String(e.message).slice(0, 200)}`); } } }));
await b.close(); console.log(`${n - bad}/${n}`); process.exit(bad ? 1 : 0);

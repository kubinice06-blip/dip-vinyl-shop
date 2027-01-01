// v160（dev/v20/SPEC.md）：捏人頁 8＋1 頁、來客畫面收成一條、穿衣鏡、客人認得穿著、打贏拿到他的東西、對決表情
// LAB_BASE=… LAB_SIZES=393x671 node tests/e2e-v20.mjs　V20_ONLY=1,2…
import { launch, newPage, openTitle, Q, SEED, jsClick, waitScreen, seedRun, sleep, tapReady } from './e2e-lib.mjs';
const SZ = (process.env.LAB_SIZES || '390x664,375x548,430x932,360x640,393x671').split(',').map(s => s.split('x').map(Number)), ONLY = process.env.V20_ONLY ? process.env.V20_ONLY.split(',').map(Number) : null, want = n => !ONLY || ONLY.includes(n);
const R = []; const rec = (n, sz, ok, d) => { R.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + ` V20-${n} ${sz} ` + JSON.stringify(d).slice(0, 700)); };
const SEEN = { night: true, glass: true, guide: true, binHint: true, lotAll: true, lotHint: true, deckIn: true };
const b = await launch();
const hot = (page, id) => page.evaluate(id => { const S = window.__lab.stage.shop, h = S.hotspots().find(q => q.id === id), v = S.view(), c = S.canvas.getBoundingClientRect(); return h && [c.x + (h.rect[0] + h.rect[2] / 2 - v.x) * v.scale, c.y + (h.rect[1] + h.rect[3] / 2 - v.y) * v.scale]; }, id);
async function shop(W, H, o = {}) {
  const { ctx, page } = await newPage(b, W, H, { v9: '1', v16: '1', v17: '1', hints: '0' }); page.setDefaultTimeout(12000); const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await openTitle(page, Q('')); await seedRun(page, { v7: '1', v9: '1', ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED, pos: o.pos || 7, money: 9250, seen: SEEN });
  await page.evaluate(l => { const s = JSON.parse(localStorage.dipGameLab_v1); s.player = { name: '你', avatar: window.DipLabChars.normalize(Object.assign({ hair: 'bob', top: 'hoodie', topColor: 'g' }, l)) }; localStorage.dipGameLab_v1 = JSON.stringify(s); }, o.look || {});
  if (o.cover) await page.evaluate(() => { const s = JSON.parse(localStorage.dipGameLab_v1), E = window.DipLabEngine, C = window.DipLabContent, id = Object.keys(C.cards).find(k => E.carries(s.run, C, k)); Object.assign(s.player.avatar, { top: 'tee', art: window.DipLabCloset.coverArt(id, Array.from({ length: 676 }, (_, i) => i % 4 === 3 ? 255 : (i * 7 + (i % 4) * 60) % 256)) }); localStorage.dipGameLab_v1 = JSON.stringify(s); });
  await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(1800); return { ctx, page, errs };
}
const saved = page => page.evaluate(() => JSON.parse(localStorage.dipGameLab_v1));
for (const [W, H] of SZ) {
  const sz = W + 'x' + H, jobs = [];
  const item = (n, fn) => { if (want(n)) jobs.push(fn().catch(e => rec(n, sz, false, String(e).slice(0, 300)))); };
  // 1 一條：平常只有五個小頭像，看不到大鈕；點了拉開、點外面收起；店景到得了那一條上緣、頁面不捲
  item(1, async () => {
    const { ctx, page, errs } = await shop(W, H), g = () => page.evaluate(() => { const q = s => document.querySelector(s), r = e => { const b = e.getBoundingClientRect(); return [b.top, b.bottom].map(Math.round); }; return { n: document.querySelectorAll('.nmini .mh').length, hid: q('.nbox').hidden, mini: r(q('.nmini')), nc: document.querySelectorAll('.nbox .nc').length, big: [...document.querySelectorAll('.lb-night button')].filter(e => e.offsetHeight > 40 && /去唱盤台/.test(e.textContent)).length, ext: Math.round((window.__lab.stage.shop.view().ext || 0)), sc: [document.documentElement.scrollWidth, document.documentElement.scrollHeight], cv: r(q('#stage canvas') || q('.ds-canvas')) }; });
    const a = await g(); await page.locator('.nmini').click(); await sleep(350); const o = await g(); await page.mouse.click(60, 14); await sleep(300); const c = await g();
    rec(1, sz, a.n === 5 && a.hid && !a.big && a.nc === 5 && !o.hid && !o.big && c.hid && a.sc[0] <= W && a.sc[1] <= H && a.mini[1] - a.mini[0] <= 56 && a.cv[1] + a.ext >= a.mini[0] - 2 && !errs.length, { a, open: !o.hid, close: c.hid, errs }); await ctx.close();
  });
  // 2 穿衣鏡：開在衣櫃頁；印封面、完成後店裡的人換了；唱片泡泡→開打前
  item(2, async () => {
    const { ctx, page, errs } = await shop(W, H), p = await hot(page, 'x20-mirror'); await page.mouse.click(...p); await page.waitForSelector('.ce'); await sleep(300);
    const t = await page.evaluate(() => [document.querySelectorAll('.ce-tab').length, document.querySelector('.ce-tab[aria-selected=true], .ce-tab.on').textContent, document.querySelectorAll('.ce-cover').length, document.documentElement.scrollWidth]);
    let ok = false; for (let i = 0; i < 4 && !ok; i++) { await page.locator('.ce-cover').nth(i).click(); await sleep(900); ok = await page.locator('.ce-cover[aria-pressed=true]').count() > 0; }
    await page.locator('.ce-done').click(); await sleep(400); const s = await saved(page); await page.mouse.click(...await hot(page, 'x20-bub')); await waitScreen(page, 'pre');
    rec(2, sz, t[0] === 9 && /衣櫃/.test(t[1]) && t[2] >= 5 && t[3] <= W && ok && /^c:/.test(s.player.avatar.art || '') && !errs.length, { t, ok, art: (s.player.avatar.art || '').slice(0, 30), errs }); await ctx.close();
  });
  // 3 他喜歡你這一身：先講那句、金籤、打贏多 $200；第一次打贏＝拿到他的東西、穿上；第二次開打不再講
  item(3, async () => {
    const { ctx, page, errs } = await shop(W, H, { look: { glasses: 'threed' } }), who = await page.evaluate(() => window.__lab.run.order[window.__lab.run.idx]); await tapReady(page, '[data-a=go]'); await waitScreen(page, 'pre'); await sleep(900);
    const say = await page.evaluate(() => [...document.querySelectorAll('.ds-say')].map(x => x.innerText).join()), chip = await page.evaluate(() => (document.querySelector('.p16-x .lk') || {}).textContent), fit = await page.evaluate(() => { const f = document.querySelector('.p16-f').getBoundingClientRect(); return f.bottom <= innerHeight + 1; });
    await jsClick(page, '[data-a=stay]'); await waitScreen(page, 'night'); await sleep(900); await tapReady(page, '[data-a=go]'); await waitScreen(page, 'pre'); await sleep(900); const say2 = await page.evaluate(() => [...document.querySelectorAll('.ds-say')].map(x => x.innerText).join());
    await jsClick(page, '[data-a=fight]'); await waitScreen(page, 'duel'); await sleep(1500); const pic = async m => { await page.evaluate(m => window.__lab.stage.mood(m, 0), m); await sleep(220); const p = await page.evaluate(() => { const s = window.__lab.stage, q = s.pos('p'), h = s.host.getBoundingClientRect(), c = s.cssOf(q.x, q.y); return [h.left + (c.x != null ? c.x : c[0]), h.top + (c.y != null ? c.y : c[1])]; }); return (await page.screenshot({ clip: { x: p[0] - 14, y: p[1] - 52, width: 28, height: 26 } })).toString('base64'); }; const many = async m => { const s = new Set(); for (let i = 0; i < 6; i++) s.add(await pic(m)); return s; }, F0 = await many(null), F1 = await many('bad'), F2 = await many('good'), F3 = await many(null), mix = (a, b) => [...a].some(x => b.has(x)), face = !mix(F0, F1) && !mix(F1, F2) && !mix(F0, F2) && mix(F0, F3);   // 站著會呼吸：各拍幾張比
    await page.evaluate(() => window.__lab.forceWin()); await page.waitForSelector('.lb-sheet.tally'); await sleep(3200); const t = await page.evaluate(() => { const g = document.querySelector('.tl-got'), n = document.querySelector('.tl-go').getBoundingClientRect(); return { t: window.__lab.run.tally, got: g && g.innerText.replace(/\s+/g, ' '), gb: g && Math.round(g.getBoundingClientRect().bottom), nt: Math.round(n.top), nb: Math.round(n.bottom), tx: document.querySelector('.lb-sheet.tally').innerText }; });
    await page.locator('[data-a=wear20]').click(); await sleep(200); const s = await saved(page);
    rec(3, sz, who === 'buyer' && /夠怪/.test(say) && /多給 \$200/.test(chip) && fit && !/夠怪/.test(say2) && face && t.t.look20 === 200 && t.t.earn === 1700 && /半邊眼鏡/.test(t.got) && t.gb <= t.nt + 1 && t.nb <= H && /多給 \$200/.test(t.tx) && s.closet.got.buyer === 1 && s.player.avatar.glasses === 'half' && !errs.length, { who, say, chip, fit, say2, face, look: t.t.look20, earn: t.t.earn, got: t.got, gb: t.gb, nt: t.nt, errs }); await ctx.close();
  });
  // 4 沒穿到他喜歡的＝沒有金籤、不多給；印著他這一場帶的唱片＝他會提；文青同好跟你穿一樣的上衣
  item(4, async () => {
    const { ctx, page, errs } = await shop(W, H, { cover: true }), x = await page.evaluate(() => { const id = window.DipLabCloset.artId(JSON.parse(localStorage.dipGameLab_v1).player.avatar.art); return [id, window.DipLabContent.cards[id].album]; });
    await tapReady(page, '[data-a=go]'); await waitScreen(page, 'pre'); await sleep(900);
    const say = await page.evaluate(() => [...document.querySelectorAll('.ds-say')].map(x => x.innerText).join('').replace(/\s/g, '')), chip = await page.evaluate(() => !!document.querySelector('.p16-x .lk')), art = await page.evaluate(() => !!window.__lab.run && !!JSON.parse(localStorage.dipGameLab_v1).player.avatar.art);
    rec(4, sz, art && say.includes('《' + x[1].replace(/\s/g, '') + '》') && /我今天也帶了/.test(say) && !chip && !errs.length, { x, art, say, chip, errs }); await ctx.close();
  });
  await Promise.all(jobs);
}
await b.close(); console.log(`${R.filter(Boolean).length}/${R.length} ${R.every(Boolean) && R.length ? 'PASS' : 'FAIL'}`); process.exit(R.every(Boolean) && R.length ? 0 : 1);

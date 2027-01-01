// tests/e2e-v12-p.mjs — v12 P 線：序章與面板（剛講完話冒出來的選項、猜歌、挑王牌、特價區、升級、選配件、節奏、掉落頁）。字的登記：dev/v9/build/NEWTEXT-shop.md
// 跑法：LAB_BASE=http://localhost:8803 node tests/e2e-v12-p.mjs（五個尺寸；LAB_SIZES 換尺寸；P_ONLY=A,B 只跑幾段；P_P＝一次開幾頁，預設 2）。一律帶 v9，不看 LAB_V9。
//   五個尺寸全跑超過 110 秒：分段跑，例如 P_ONLY=A LAB_SIZES=390x664,375x548。點選項一律真手指（touchscreen.tap＝isTrusted）；字照 content C.v9.ace.ui.p 比，改字不用改這支
//   A 序章前半：猜歌（0.9 秒內不收、猜錯出聲、同一個位置寫播的是哪張）→ 人還在走 ▼ 就亮、點一下人直接到位 → 挑王牌（點封面＝選、小 i＝唱片資訊、點哪張放哪張）
//     → 特價區（提示、那張的一句、第四張）→ 收下之後 3 秒內演完，點一下直接做完
//   B 序章收尾：第一句音樂淡掉 → 撿起那張（「不用了」不在對白框的位置）→ 選配件要按「就帶這件」→ 最後一句有聲音
//   C 打贏第 1 位：掉落頁那行灰字、升級（先淡、跳一下、頭上飄字、叮、只出一次）、老闆第一次升級那句；第 4 位＝「挑一樣帶走」
//   D ?v9=0：這些全部照舊（沒有先淡、點一下就選配件、字一個都沒換）   E 捏人有聲音、⏩ 能跳老闆那六句   F ?fast=1 不擋、一路點得完
//   G 一秒點一下的人：面板打開（掉落頁＝鈕亮起來）後第一下跟上一下同一個地方＝不算、面板晃一下，只擋一次（猜歌、收這張、升級）；點別的地方照常   J 對白等點時點店裡也往下   K 對決開場點掉客人那句，不順便點到箱子   I 唱片資訊：字都 ≥12、不切字；猜歌那一步不露王牌
import { launch, newPage, SIZES, record, results, sleep, Q, jsClick, waitScreen, seededContinue, tapReady, lootReady, tapHot, duelReady, openTitle as openTitle0 } from './e2e-lib.mjs';
import { createRequire } from 'module';
const openTitle = (p, q) => openTitle0(p, q).catch(() => openTitle0(p, q));   // 機器很忙時標題 8 秒還沒好：再開一次
const C = createRequire(import.meta.url)('../content.js'), T = C.v9.ace.ui.p;
const ONLY = (process.env.P_ONLY || '').split(',').filter(Boolean), sizes = process.env.LAB_SIZES ? SIZES : [[390, 664], [375, 548], [430, 932], [360, 640], [393, 671]];
const b = await launch(), nm = c => `${c.artist}《${c.album}》`, fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));

// 記下：每一聲音效、每一次換歌、停歌、每一個真手指的點落下時面板是不是還淡著
const spy = page => page.evaluate(() => {
  if (window.__spy) return; const now = () => Math.round(performance.now()), S = window.__spy = { sfx: [], mus: [], clicks: [], shake: 0 }, F = window.DipLabFx, f = F.sfx, M = F.music, bt = () => { try { return window.__lab.beat; } catch (_) { return null; } };
  F.sfx = function (n, o) { S.sfx.push([bt(), n, now(), o && o.k]); return f.apply(this, arguments); };
  for (const m of ['play', 'stop']) { const g = M[m]; M[m] = function (x) { S.mus.push([bt(), m, m === 'play' ? x && x.id : x && x.fadeMs]); return g.apply(this, arguments); }; }
  // 面板晃一下（同一個地方那一下不算；ui.js spotHit）
  const an = Element.prototype.animate; Element.prototype.animate = function (k, o) { if (o && o.duration === 220 && this.matches('.lb-sheet, .menu') && /translateX/.test(JSON.stringify(k))) S.shake++; return an.apply(this, arguments); };
  // 還淡著的面板 pointer-events 是 none（.lb-sheet.arming），點會落到底下：看的是「這一下的時候面板是不是還淡著」
  document.addEventListener('click', e => { S.clicks.push({ t: now(), trusted: e.isTrusted, dim: !!document.querySelector('#panel > .lb-sheet.arming, .lb-dq .menu.arming, .ec-drawer.ec-wake') }); }, true);
});
const tap = async (page, sel, n = 0) => {
  const p = await page.evaluate(([s, n]) => { const e = document.querySelectorAll(s)[n]; if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [sel, n]);
  if (p) await page.touchscreen.tap(p[0], p[1]); return !!p;
};
const st = page => page.evaluate(() => { const L = window.__lab, q = x => document.querySelector(x), s = q('#panel > .lb-sheet');
  return { scr: L ? L.screen() : null, beat: L ? L.beat : null, sheet: s ? s.className : '', dim: !!q('#panel > .lb-sheet.arming, .lb-dq .menu.arming, .ec-drawer.ec-wake'), menu: !!q('.lb-dq.hasmenu .lb-dqopt'), nx: !!q('.lb-dq .nx.on'), ec: !!q('.ec-drawer') }; });
// 照劇本往下走到 stop(狀態)：讀者的節奏（▼ 一亮就點、面板亮了才選）；o.tier 挑哪一派、o.wrong 猜錯
const walk = async (page, stop, o = {}) => {
  for (let i = 0; i < 900; i++) {
    const s = await st(page); if (stop(s)) return s; if (s.dim) { await sleep(60); continue; }
    if (/ guess/.test(s.sheet)) await guess(page, o.wrong);
    else if (/acepick/.test(s.sheet)) { if (o.tier) await jsClick(page, `.lb-sheet.acepick .lb-ct[data-tier="${o.tier}"] .acex`); await sleep(80); await jsClick(page, '.lb-sheet.acepick [data-a=ok]'); }
    else if (/recs/.test(s.sheet)) await jsClick(page, '.lb-sheet.recs [data-a=ok]');
    else if (/relics/.test(s.sheet)) { await jsClick(page, '.lb-sheet [data-r]'); await sleep(80); await jsClick(page, '.lb-sheet [data-a=ok]'); }
    else if (/ one/.test(s.sheet)) await jsClick(page, '.lb-sheet [data-i="0"]');
    else if (/tutintro/.test(s.sheet)) await jsClick(page, '.lb-sheet.tutintro .say');
    else if (s.ec && s.scr === 'scene') await page.evaluate(() => { const q = [...document.querySelectorAll('.ec-drawer [data-a=tog]')], on = q.filter(x => x.getAttribute('aria-pressed') === 'true').length, t = q.find(x => x.getAttribute('aria-pressed') !== 'true'); if (on < 3 && t) t.click(); else { const g = document.querySelector('.ec-drawer [data-a=take]'); if (g) g.click(); } });
    else if (s.menu) await jsClick(page, `.lb-dq .lb-dqopt[data-i="${o.menu == null ? 0 : o.menu}"]`) || await jsClick(page, '.lb-dq .lb-dqopt');
    else if (s.nx && s.scr === 'scene') await (o.adv ? o.adv(page) : jsClick(page, '.lb-dq'));
    await sleep(80);
  }
  throw new Error('走不到：' + JSON.stringify(await st(page)));
};
const playing = page => page.evaluate(() => { const c = window.DipLabFx.music.current(); return c && c.id; });
const guess = async (page, wrong) => { const id = await playing(page); await page.evaluate(([id, wrong]) => { const L = [...document.querySelectorAll('.lb-sheet.guess .lb-ct')], t = L.find(x => wrong ? x.dataset.cid !== id : x.dataset.cid === id) || L[0], q = t && t.querySelector('.lb-pickb'); if (q) q.click(); }, [id, !!wrong]); };   // 選完那一下面板正在收：沒有就不點，外面的 walk 會再看一次
const open = async (W, H, v9 = '1', extra = '') => {
  const { ctx, page } = await newPage(b, W, H, { v9 }), errs = []; page.on('pageerror', e => errs.push(e.message)); await openTitle(page, Q(extra)); await sleep(400); await spy(page); return { ctx, page, errs };
};
const push = page => page.evaluate(() => { const x = [...document.querySelectorAll('button')].find(z => /推門/.test(z.textContent)); if (x) x.click(); });
// 真手指在「還淡著」的時候點下去：回 { hit：這一下落在還淡著的時候, op：那時候的不透明度 }（機器太忙、點到時已經亮了＝hit false，那一條算沒過，重跑）
const dimTap = async (page, sel, n = 0, tile = null) => {   // tile＝看不透明度的那個元素（鈕外面那一格先淡）
  await page.waitForFunction(s => { const e = document.querySelector(s); if (!e) return false; const y = e.getBoundingClientRect().top, k = window.__dy; window.__dy = y; return e.getBoundingClientRect().height > 0 && y < innerHeight - 20 && k != null && Math.abs(k - y) < .5; }, sel, { timeout: 15000, polling: 40 });   // 等面板滑到定位（約 0.33 秒），點的才是那一顆
  const op = await page.evaluate(s => { window.__dy = null; return +getComputedStyle(document.querySelector(s)).opacity; }, tile || sel), n0 = await page.evaluate(() => window.__spy.clicks.length);
  await tap(page, sel, n); await sleep(60); const c = await page.evaluate(n0 => window.__spy.clicks.slice(n0), n0);
  return { hit: c.some(x => x.trusted && x.dim) && op < .9, op: Math.round(op * 100) / 100, c: c.length };
};
const lit = (page, sel) => page.waitForFunction(s => { const p = document.querySelector('#panel > .lb-sheet, .lb-dq .menu, .ec-drawer'), e = document.querySelector(s); return !!e && !document.querySelector('.arming, .ec-wake') && +getComputedStyle(e).opacity > .98 && !!p; }, sel, { timeout: 5000 }).then(() => true, () => false);
const fits = page => page.evaluate(() => { const s = document.querySelector('#panel > .lb-sheet'), d = document.scrollingElement; return !!s && s.scrollHeight - s.clientHeight <= 1 && d.scrollHeight - innerHeight <= 1 && d.scrollWidth - innerWidth <= 1; });

// 面板打開之前那一下按在 (x,y)：只送按下、不送放開（真的 pointerdown，不會點到東西）
const press = async (page, [x, y]) => { const c = await page.context().newCDPSession(page); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); await c.detach(); };
const mid = (page, sel, n = 0) => page.evaluate(([s, n]) => { const e = document.querySelectorAll(s)[n]; if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; }, [sel, n]);
const spots = page => page.evaluate(() => window.__spy.shake);
// 這一塊裡看得見、小於 12 px 的字（總則 4）；.alt／.ec-alt＝封面底下、載不到圖才露出來的備用字，不算
const tiny = (page, root) => page.evaluate(root => { const R = document.querySelector(root), o = {}; if (!R) return { [root]: '沒有這一塊' }; const w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement, t = w.currentNode.textContent.trim(); if (!t || !e.getClientRects().length || e.closest('.alt, .ec-alt') || getComputedStyle(e).visibility === 'hidden') continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11.99) o[t.slice(0, 12)] = f; } return o; }, root);
const PAN = '#panel > .lb-sheet', none = L => L.every(o => !Object.keys(o).length);
const S = {};
S.A = async (W, H, ok) => {
  const { ctx, page, errs } = await open(W, H); await push(page);
  // ---- P-1、P-3 猜歌
  await walk(page, s => / guess/.test(s.sheet)); const g0 = await dimTap(page, '.lb-sheet.guess .lb-ct .lb-pickb', 1, '.lb-sheet.guess .lb-ct'), still = await page.evaluate(() => !!document.querySelector('.lb-sheet.guess'));
  ok('猜歌：剛出來先淡，真手指馬上點不算', g0.hit && still && await page.evaluate(() => !!document.querySelector('.lb-sheet.guess.talk')), g0);
  const l0 = await lit(page, '.lb-sheet.guess .lb-ct'), tonight = await playing(page), k = await page.evaluate(id => [...document.querySelectorAll('.lb-sheet.guess .lb-ct')].findIndex(x => x.dataset.cid !== id), tonight);
  const ty = [await tiny(page, PAN)];
  await tap(page, '.lb-sheet.guess .lb-ct .lb-pickb', k); await page.waitForSelector('.lb-toast', { timeout: 8000 }).catch(() => {}); await sleep(200);
  const a = await page.evaluate(() => { const t = document.querySelector('.lb-toast'), r = t && t.getBoundingClientRect(), sh = document.querySelector('.ds-host').getBoundingClientRect(); return { closed: !document.querySelector('.lb-sheet.guess'), toast: t && t.textContent, one: r ? r.height < 60 && r.left >= 0 && r.right <= innerWidth && r.top >= sh.top - 1 : false, sfx: window.__spy.sfx.map(x => x[1]), beat: window.__lab.beat, tx: document.querySelector('.lb-dq .tx').textContent }; });
  ok('亮了才收；猜錯有聲音；「可惜啊。」那一刻寫播的是哪張（就是正在放的那張）', l0 && a.closed && a.sfx.includes('scratch') && a.toast === fill(T.guessWas, { t: nm(C.cards[tonight]) }) && a.one && a.beat === 'O8w', { l0, a: [a.toast, a.beat, a.one], tonight });
  // ---- P-2 挑王牌
  await walk(page, s => /acepick/.test(s.sheet)); const p0 = await page.evaluate(() => document.querySelector('.lb-sheet.acepick .lb-ct.sel').dataset.tier), oth = p0 === 'heresy' ? 'hall' : 'heresy';
  const g1 = await dimTap(page, `.lb-sheet.acepick .lb-ct[data-tier="${oth}"] .lb-cv`, 0, '.lb-sheet.acepick [data-a=ok]'), s1 = await page.evaluate(() => document.querySelector('.lb-sheet.acepick .lb-ct.sel').dataset.tier); await lit(page, '.lb-sheet.acepick [data-a=ok]');
  ok('挑名盤：「就這張」還淡著就點封面＝選到那張（v143：不算的話，旁邊「就這張」亮著預設那派，一按就收到別派）', g1.hit && s1 === oth, { g1, p0, oth, s1 });
  const see = [];
  for (const t of ['hall', 'heresy', 'pearl']) {
    await tap(page, `.lb-sheet.acepick .lb-ct[data-tier="${t}"] .lb-cv`); await sleep(260);
    see.push(await page.evaluate(t => { const c = document.querySelector(`.lb-sheet.acepick .lb-ct[data-tier="${t}"]`), cut = [...document.querySelectorAll('.lb-sheet.acepick .ar1, .lb-sheet.acepick .al1, .lb-sheet.acepick .tt')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), cv = c.querySelector('.cvw').getBoundingClientRect(), nb = document.querySelector('.lb-sheet.acepick .nbtag'), n = nb && nb.getBoundingClientRect(), i = c.querySelector('.p12i').getBoundingClientRect();
      const m = window.__spy.mus.filter(x => x[1] === 'play').pop(); return { sel: document.querySelector('.lb-sheet.acepick .lb-ct.sel').dataset.tier, info: !!document.querySelector('#cardInfoMask'), mus: m && m[2], cid: c.dataset.cid, tx: c.querySelector('.acex').innerText.replace(/\s+/g, ' '), det: document.querySelector('.lb-sheet.acepick .detail').innerText, cut, nbOver: !!(n && [...document.querySelectorAll('.lb-sheet.acepick .cvw')].some(e => { const r = e.getBoundingClientRect(); return n.top < r.bottom - 1 && n.bottom > r.top + 1 && n.left < r.right && n.right > r.left; })), i: [Math.round(i.width), Math.round(i.height)], cv: Math.round(cv.width) }; }, t));
  }
  const names = see.every(x => { const c = C.cards[x.cid]; return x.tx.includes(c.artist) && x.tx.includes(`《${c.album}》`) && x.tx.includes(C.aceTitle[{ [C.aces.hall]: 'hall', [C.aces.pearl]: 'pearl', [C.aces.heresy]: 'heresy' }[x.cid]]); });
  ok('點封面＝選它（不開唱片資訊）、放的就是那張', see.every((x, i) => x.sel === ['hall', 'heresy', 'pearl'][i] && !x.info && x.mus === x.cid), see.map(x => [x.sel, x.info, x.mus]));
  ok('封面下面：流派名、藝人《專輯》都放得下；「新手推薦」沒蓋到封面；小 i ≥44', names && see.every(x => !x.cut.length && !x.nbOver && x.i[0] >= 44 && x.i[1] >= 44), see.map(x => [x.tx, x.cut, x.nbOver, x.i]));
  const E = createRequire(import.meta.url)('../engine.js'), ab = t => E.abilityOf(C, C.aces[t]), heal = ab('hall');
  ok('說明第一行是「名曲」＋歌名（封面下也有）、第二行是那張的（聲望的數字照引擎）', see.every((x, i) => { const A = ab(['hall', 'heresy', 'pearl'][i]); return x.det.startsWith(C.v9.ace.ui.pick) && x.det.includes(A.name) && x.det.includes(`〈${C.v9.ace.abil[A.card].src}〉`) && x.tx.includes(A.name) && !/一直有/.test(x.det); }) && new Set(see.map(x => x.det)).size === 3 && see[0].det.includes(fill(T.aceDoes.heal, { n: heal.n != null && !Array.isArray(heal.n) ? heal.n : fill(T.aceTo, { a: heal.params.n, b: heal.params.cap }) })) && see[1].det.includes(ab('heresy').text) && see[2].det.includes(ab('pearl').text), { det: see.map(x => x.det), heal });
  await tap(page, '.lb-sheet.acepick .lb-ct[data-tier="hall"] .p12i'); const inf = await page.waitForSelector('#cardInfoMask', { timeout: 3000 }).then(() => true, () => false); await jsClick(page, '#ciClose'); await sleep(500);
  ok('小 i 開唱片資訊，選好的那張不變；不捲', inf && await page.evaluate(() => document.querySelector('.lb-sheet.acepick .lb-ct.sel').dataset.tier) === 'pearl' && await fits(page), { inf });
  ty.push(await tiny(page, PAN)); await tap(page, '.lb-sheet.acepick [data-a=ok]');
  // ---- P-6 人還在走 ▼ 就亮，點一下直接到位
  await walk(page, s => s.beat === 'O11'); const w0 = await page.waitForFunction(() => document.querySelector('.lb-dq .nx.on') && window.__lab.beat === 'O11', null, { timeout: 6000 }).then(() => true, () => false);
  const mv = await page.evaluate(async () => { const g = () => { const s = window.DipLabStageInstance || window.__lab.stage, r = {}; for (const i of ['p', 'o']) { const e = s && s.pos && s.pos(i); r[i] = e ? [Math.round(e.x), Math.round(e.y)] : null; } return JSON.stringify(r); }; const a = g(); await new Promise(r => setTimeout(r, 160)); return { a, b: g() }; });
  await tap(page, '.lb-dq'); await sleep(120); const w1 = await page.evaluate(() => window.__lab.beat);
  ok('人還在走，字出完了 ▼ 就亮；點一下直接到下一句', w0 && w1 !== 'O11', { w0, w1, mv });
  // ---- P-4 特價區
  await walk(page, s => /recs/.test(s.sheet)); ty.push(await tiny(page, PAN));
  await walk(page, s => s.ec && s.scr === 'scene'); const g2 = await dimTap(page, '.ec-drawer .ec-tile'), n2 = await page.evaluate(() => document.querySelectorAll('.ec-tile.sel').length), hint = await page.evaluate(() => document.querySelector('.ec-line').innerText); await page.waitForFunction(() => !document.querySelector('.ec-wake'), null, { timeout: 4000 }); await sleep(260);
  ok('特價區：剛滑上來先淡，馬上點不算；還沒點＝教怎麼用', g2.hit && n2 === 0 && hint === T.saleHint, { g2, n2, hint });
  const ln = [];
  for (const i of [0, 1, 2]) { await tap(page, '.ec-drawer .ec-tile .ec-tcv', i); await sleep(170); ln.push(await page.evaluate(i => ({ id: document.querySelectorAll('.ec-tile')[i].dataset.cid, tx: document.querySelector('.ec-line').innerText, cut: document.querySelector('.ec-line').scrollHeight - document.querySelector('.ec-line').clientHeight, fs: getComputedStyle(document.querySelector('.ec-line .pt') || document.querySelector('.ec-line')).fontSize }), i)); }
  ok('點哪張，下面就是那張的名字和老闆那句', ln.every(x => { const c = C.cards[x.id]; return x.tx.includes(nm(c)) && (!c.pitch || x.tx.includes(c.pitch)) && x.cut <= 1 && parseFloat(x.fs) >= 12; }), ln);
  ty.push(await tiny(page, '.ec-drawer')); ok('猜歌、挑名盤、老闆送的、特價區：字都 12 px 以上', ty.length === 4 && none(ty), ty);
  const sel0 = await page.evaluate(() => [...document.querySelectorAll('.ec-tile.sel')].map(x => x.dataset.cid)); await tap(page, '.ec-drawer .ec-tile .ec-tcv', 3); await sleep(150);
  const four = await page.evaluate(() => { const l = document.querySelector('.ec-line'), d = document.querySelector('.ec-drawer'); return { sel: [...document.querySelectorAll('.ec-tile.sel')].map(x => x.dataset.cid), tx: l.innerText, col: getComputedStyle(l.querySelector('.n')).color, over: d.scrollHeight - d.clientHeight }; });
  const [r, g, bl] = four.col.match(/\d+/g).map(Number);
  ok('第四張：說最多三張，挑好的三張不動；不用紅色；不捲', JSON.stringify(four.sel) === JSON.stringify(sel0) && sel0.length === 3 && four.tx === T.saleMax && !(r > 180 && g < 60 && bl < 60) && four.over <= 1, four);
  await tap(page, '.ec-drawer .ec-tile .ec-tcv', 0); await sleep(120); await tap(page, '.ec-drawer .ec-tile .ec-tcv', 3); await sleep(120); const swp = await page.evaluate(() => [...document.querySelectorAll('.ec-tile.sel')].length); ok('拿掉一張就能換', swp === 3, { swp });
  // ---- P-4 收下之後：3 秒內演完
  await page.evaluate(() => { window.__o14 = { t: performance.now() }; const iv = setInterval(() => { const L = window.__lab, O = window.__o14, tl = L.timeline().filter(x => x.beat === 'O14' && x.ev === 'act'); if (L.beat === 'O14' && O.c0 == null && document.querySelector('.lb-dq .tx').textContent.length) O.c0 = performance.now() - O.t; if (tl.length) { O.act = performance.now() - O.t; clearInterval(iv); } }, 25); });
  await tap(page, '.ec-drawer [data-a=take]'); await page.waitForFunction(() => window.__o14.act, null, { timeout: 9000 }).catch(() => {}); const o14 = await page.evaluate(() => ({ c0: Math.round(window.__o14.c0), act: Math.round(window.__o14.act), bag: document.querySelectorAll('.lb-strip .slot.filled').length, pop: window.__spy.sfx.filter(x => x[0] === 'O14' && x[1] === 'pop').map(x => x[3]), last: (window.__spy.sfx.filter(x => x[0] === 'O14').pop() || [])[1] }));
  ok('收下這三張：對白框不空著、3 秒多一點就演完（機器慢放寬到 3.6）、收進紙袋一張比一張高、最後一張換一聲', o14.c0 < 700 && o14.act < 3600 && o14.pop.length >= 7 && o14.pop.every((x, i) => i === 0 || x > o14.pop[i - 1]) && o14.last === 'pocket' && o14.bag >= 9, o14);
  ok('主控台 0 錯誤', !errs.length && !page._errors.length, [errs, page._errors.slice(0, 2)]); await ctx.close();
};
S.A2 = async (W, H, ok) => {   // 點一下直接做完：O14 走到一半點一下，九張全部收好；整段沒有空著的對白框
  const { ctx, page, errs } = await open(W, H); await page.evaluate(() => { window.__gap = []; let k = null, t = 0; setInterval(() => { const L = window.__lab, q = document.querySelector('.lb-dq'); if (L.screen() !== 'scene' || !q || q.classList.contains('hasmenu') || document.querySelector('#panel > .lb-sheet, .ec-drawer')) { k = null; return; } const n = q.querySelector('.tx').textContent.length; if (L.beat !== k) { k = L.beat; t = performance.now(); } if (n > 0 && t) { window.__gap.push([k, Math.round(performance.now() - t)]); t = 0; } }, 20); });
  await push(page); await walk(page, s => s.beat === 'O14', { tier: 'hall' }); await page.waitForFunction(() => document.querySelector('.lb-dq .nx.on'), null, { timeout: 5000 }); const t0 = await page.evaluate(() => performance.now()); await tap(page, '.lb-dq'); await page.waitForFunction(() => window.__lab.beat !== 'O14', null, { timeout: 3000 }).catch(() => {});
  const x = await page.evaluate(t0 => ({ ms: Math.round(performance.now() - t0), beat: window.__lab.beat, bag: document.querySelectorAll('.lb-strip .slot.filled').length, fly: document.querySelectorAll('.fx-fly, .lb-fly').length }), t0); await sleep(500);
  ok('演到一半點一下：直接做完、到下一句，九張都在', x.ms < 900 && x.beat !== 'O14' && x.bag >= 9, x);
  await walk(page, s => s.beat === 'O19'); const gap = await page.evaluate(() => window.__gap); const bad = gap.filter(z => z[1] > 700);
  ok('整段序章每一句：對白框空著不超過 0.7 秒', gap.length >= 12 && !bad.length && !errs.length, { n: gap.length, max: Math.max(...gap.map(z => z[1])), bad }); await ctx.close();
};
S.B = async (W, H, ok) => {
  const { ctx, page, errs } = await open(W, H); await push(page); await walk(page, s => s.scr === 'duel', { menu: 1 }); await sleep(1400); await page.evaluate(() => window.__lab.forceWin());
  await walk(page, s => s.beat === 'E4' && s.nx); const e1 = await page.evaluate(() => window.__spy.mus.filter(x => x[0] === 'E1')), dq = await page.evaluate(() => { const r = document.querySelector('.lb-dq').getBoundingClientRect(), n = document.querySelector('.lb-dq .nx').getBoundingClientRect(); return { r: [r.left, r.top, r.right, r.bottom], c: [r.left + r.width / 2, r.top + r.height / 2], nx: [n.left + 6, n.top + 6] }; });
  ok('「對決結束。店裡安靜了幾秒。」音樂 1 秒內淡掉', e1.length >= 1 && e1[0][1] === 'stop' && e1[0][2] <= 1000, e1);
  await walk(page, s => / one/.test(s.sheet)); const g0 = await dimTap(page, '.lb-sheet.one [data-i="0"]'), bag0 = await page.evaluate(() => !!document.querySelector('.lb-sheet.one')); await lit(page, '.lb-sheet.one [data-i="0"]');
  const bt = await page.evaluate(() => [...document.querySelectorAll('.lb-sheet.one [data-i]')].map(e => { const r = e.getBoundingClientRect(); return { r: [r.left, r.top, r.right, r.bottom].map(Math.round), w: Math.round(r.width), h: Math.round(r.height) }; })), inR = (p, r) => p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3];
  ok('撿起那張：剛出來馬上點不算；「不用了」不在對白框中間、也不在 ▼ 上', g0.hit && bag0 && !inR(dq.c, bt[1].r) && !inR(dq.nx, bt[1].r) && bt[0].w > bt[1].w * 2 && bt[1].h >= 44 && await fits(page), { g0, dq, bt });
  ok('「新認識」不是紅底', await page.evaluate(() => { const e = document.querySelector('.lb-sheet.one .badge.new'); return !e || getComputedStyle(e).backgroundColor === 'rgb(17, 17, 17)'; }));
  const ty = [await tiny(page, PAN)];
  await tap(page, '.lb-sheet.one [data-i="0"]'); await page.touchscreen.tap(30, 16);   // 點頂欄的字：下一個面板量的不是「同一個地方」（那個在 G 段）
  await walk(page, s => /relics/.test(s.sheet)); const g1 = await dimTap(page, '.lb-sheet.relics [data-r]', 1), n1 = await page.evaluate(() => document.querySelectorAll('.lb-relic.sel').length); await lit(page, '.lb-sheet.relics [data-r]');
  const d0 = await page.evaluate(() => document.querySelector('.lb-sheet.relics [data-a=ok]').disabled); await tap(page, '.lb-sheet.relics [data-r]', 1); await sleep(200);
  const d1 = await page.evaluate(() => ({ on: document.querySelector('.lb-relic.sel') && document.querySelector('.lb-relic.sel').dataset.r, dis: document.querySelector('.lb-sheet.relics [data-a=ok]').disabled, tx: document.querySelector('.lb-sheet.relics [data-a=ok]').textContent, have: (window.__lab.run.relics || []).length }));
  ty.push(await tiny(page, PAN)); ok('撿起那張、選配件：字都 12 px 以上', none(ty), ty);
  await tap(page, '.lb-sheet.relics [data-r]', 2); await sleep(150); const pick = await page.evaluate(() => document.querySelector('.lb-relic.sel').dataset.r), f = await fits(page); await tap(page, '.lb-sheet.relics [data-a=ok]'); await sleep(300);
  const d2 = await page.evaluate(() => ({ open: !!document.querySelector('.lb-sheet.relics'), relics: window.__lab.run.relics }));
  ok('選配件：馬上點不算；點＝框起來、還沒拿；換一件也行；按「就帶這件」才拿', g1.hit && n1 === 0 && d0 && d1.on && !d1.dis && d1.tx === C.v7.ui.carryGo && d1.have === 0 && !d2.open && d2.relics.length === 1 && d2.relics[0] === pick && f, { g1, n1, d0, d1, pick, d2, f });
  await walk(page, s => s.beat === 'E11' && s.nx); ok('「無止盡的品味試煉，開始了。」有聲音', await page.evaluate(() => window.__spy.sfx.some(x => x[0] === 'E11' && x[1] === 'slam')));
  await tap(page, '.lb-dq'); ok('接得到來客；主控台 0 錯誤', await waitScreen(page, 'night', 15000).then(() => true, () => false) && !errs.length && !page._errors.length, [errs, page._errors.slice(0, 2)]); await ctx.close();
};
const seeded = async (W, H, pos, v9 = '1', seen, early) => {   // early＝掉落頁一打開就回來（唱片還蓋著）；種舊的一趟（v15 的一趟前面多一頁小結算，連點那一串從那一頁就開始算：e2e-settle 4、17）
  const { ctx, page } = await newPage(b, W, H, { v9 }), errs = []; page.on('pageerror', e => errs.push(e.message)); await seededContinue(page, { v9, v7: '1', pos, seedKey: '20261106', v15: early ? false : undefined, seen: Object.assign({ firstLoot: true }, seen || {}) }, Q('')); await waitScreen(page, 'night', 20000); await spy(page);
  await tapReady(page, '[data-a=go]', 15000); await waitScreen(page, 'duel', 20000); await sleep(1300); await page.evaluate(() => window.__lab.forceWin()); if (early) { await page.waitForSelector('.lb-sheet.reward .lt-c.down', { timeout: 20000 }); return { ctx, page, errs }; } await lootReady(page, 20000); await sleep(500); return { ctx, page, errs };
};
S.C = async (W, H, ok) => {
  const { ctx, page, errs } = await seeded(W, H, 1), L = await page.evaluate(() => { const s = document.querySelector('.lb-sheet.reward'), n = s.querySelector('.note'), r = n.getBoundingClientRect(); return { h3: s.querySelector('h3').textContent, note: n.textContent, h: r.height, fs: parseFloat(getComputedStyle(n).fontSize), up: s.querySelectorAll('.lt-up').length, pk: Math.min(...[...s.querySelectorAll('.lb-pickb')].map(e => e.getBoundingClientRect().height)), one: r.height < 24 }; });
  ok('掉落頁：灰字看得到、一行；有 ↑ 才解釋 ↑；不捲', L.h > 0 && L.one && L.fs >= 12 && L.note === (L.up ? T.lootUp : '') + T.lootNote && L.h3 !== T.lootTitle && await fits(page), L);
  const dm = await page.evaluate(async () => { const s = document.querySelector('.lb-sheet.reward'), q = [...s.querySelectorAll('.lb-pickb')], op = () => q.map(e => +getComputedStyle(e).opacity), w = () => new Promise(r => setTimeout(r, 400)); q[1].disabled = true; s.classList.add('arming'); await w(); const o = op(); q[1].disabled = false; s.classList.remove('arming'); await w(); return { o, back: op() }; });
  ok('掉落頁還淡著的時候：翻好的、還沒翻好的「收這張」都是淡的；時間到全亮', dm.o.length === 3 && dm.o.every(x => x < .5) && dm.back.every(x => x > .98), dm);
  const ty = [await tiny(page, PAN)];
  await tapReady(page, '.lb-sheet.reward [data-pick]'); await page.waitForSelector('.lb-sheet.level [data-lv]', { timeout: 12000 });
  const g0 = await dimTap(page, '.lb-sheet.level [data-lv]', 1), d0 = await page.evaluate(() => ({ open: !!document.querySelector('.lb-sheet.level'), def: window.__lab.run.def | 0 })); await lit(page, '.lb-sheet.level [data-lv]');
  ok('升級：剛出來先淡，馬上點不算', g0.hit && d0.open && d0.def === 0, { g0, d0 });
  const tx = await page.evaluate(() => { const P = window.__lab.run.pending, o = {}; P.offer.forEach(x => { o[x.pick] = x.n; }); return { n: o, ds: [...document.querySelectorAll('.lb-sheet.level [data-lv]')].map(e => [e.dataset.lv, e.querySelector('.ds').textContent]) }; });
  ty.push(await tiny(page, PAN)); ok('掉落頁、升級：字都 12 px 以上', none(ty), ty);
  ok('三格各一句好處，數字照引擎', tx.ds.length === 3 && tx.ds.every(([k, t]) => t === fill(T.levelSub[k], { n: tx.n[k] })) && await fits(page), tx);
  const say = await page.waitForSelector('.ds-say.owner.lv1', { timeout: 11000 }).then(() => page.evaluate(() => { const e = document.querySelector('.ds-say.owner.lv1'), r = e.getBoundingClientRect(), h = document.querySelector('.ds-host').getBoundingClientRect(); return { tx: e.textContent.replace(/\s/g, ''), n: Math.round(e.clientHeight / parseFloat(getComputedStyle(e).lineHeight)), in: r.left >= h.left - 1 && r.right <= h.right + 1 }; }), () => null);
  ok('老闆第一次升級那句：經驗滿了才升級；兩行、不出框', !!say && say.tx === T.levelFirst && !/打贏就/.test(say.tx) && say.n <= 2 && say.in, say);
  await page.evaluate(() => { window.__spy.sfx.length = 0; window.__fl = []; const iv = setInterval(() => { const f = document.querySelector('.ds-float.lvp'); if (f) { const r = f.getBoundingClientRect(), h = document.querySelector('.ds-host').getBoundingClientRect(); window.__fl.push([f.textContent, r.left >= h.left - 1 && r.right <= h.right + 1, Math.round(r.top - h.top)]); } if (window.__fl.length > 6) clearInterval(iv); }, 40); });
  await tap(page, '.lb-sheet.level [data-lv=atk]'); await sleep(500); const up = await page.evaluate(() => ({ fl: window.__fl[1] || window.__fl[0], sfx: window.__spy.sfx.map(x => x[1]), got: !!document.querySelector('.lb-lvl.got[data-lv=atk]') })); await tap(page, '.lb-sheet.level [data-lv=def]').catch(() => {});
  await waitScreen(page, 'night', 9000).catch(() => {}); await sleep(350); const af = await page.evaluate(() => ({ s: window.__lab.screen(), atk: window.__lab.run.atk | 0, def: window.__lab.run.def | 0, toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent) }));
  ok('選下去：頭上飄「品味 +1」、叮、那格框起來；再點別格不算；只出一次（沒有第二顆吐司）', !!up.fl && up.fl[0] === C.trial.levelUp.atk && up.fl[1] && up.sfx.includes('ding') && up.got && af.s === 'night' && af.atk === 1 && af.def === 0 && !af.toast.some(t => t === C.trial.levelUp.atk), { up, af });
  ok('主控台 0 錯誤', !errs.length && !page._errors.length, [errs, page._errors.slice(0, 2)]); await ctx.close();
};
S.C4 = async (W, H, ok) => {
  const { ctx, page, errs } = await seeded(W, H, 4), L = await page.evaluate(() => { const s = document.querySelector('.lb-sheet.reward'), n = s.querySelector('.note'); return { h3: s.querySelector('h3').textContent, note: n.textContent, h: n.getBoundingClientRect().height, up: s.querySelectorAll('.lt-up').length, rel: s.querySelectorAll('[data-r]').length, upn: (e => e && e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().height < 24 ? e.textContent : '')(s.querySelector('.hd .upn')) }; });
  // 矮螢幕（375×548）多一排配件：那行灰字收掉，「↑＝收進背包會變強」改寫在標題那一列（RULINGS 236）
  ok('有配件可以改拿的那一頁：標題「挑一樣帶走」；灰字（或標題那一列）解釋 ↑；不捲', L.rel > 0 && L.h3 === T.lootTitle && (L.h > 0 ? !L.upn : H < 600 && L.up > 0 && L.upn === T.lootUp.replace(/。$/, '')) && L.note === (L.up ? T.lootUp : '') + T.lootNote && await fits(page) && !errs.length, L);
  const t4 = await tiny(page, PAN); ok('掉落頁（可以改拿配件）：字都 12 px 以上', none([t4]), t4); await ctx.close();
};
S.G = async (W, H, ok) => {
  // 猜歌：先看「是這張」中間那顆在哪（P），重開一次、翻對話那一下就按在 P
  let z = await open(W, H); await push(z.page); await walk(z.page, s => / guess/.test(s.sheet)); await lit(z.page, '.lb-sheet.guess .lb-ct'); const P = await mid(z.page, '.lb-sheet.guess .lb-pickb', 1); await z.ctx.close();
  z = await open(W, H); const page = z.page; await push(page); await walk(page, s => s.beat === 'O7' && s.nx); await page.touchscreen.tap(P[0], P[1]); await sleep(60); if (!(await st(page)).sheet) await jsClick(page, '.lb-dq');
  await page.waitForSelector('.lb-sheet.guess', { timeout: 5000 }); await lit(page, '.lb-sheet.guess .lb-ct'); await sleep(120);
  const over = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest('.lb-sheet.guess .lb-pickb')); }, P); await page.touchscreen.tap(P[0], P[1]); await sleep(60);
  const s1 = await page.evaluate(() => ({ open: !!document.querySelector('.lb-sheet.guess') })), n1 = await spots(page); await sleep(400); await page.touchscreen.tap(P[0], P[1]);
  const s2 = await page.waitForFunction(() => !document.querySelector('.lb-sheet.guess'), null, { timeout: 4000 }).then(() => false, () => true);   // 選了會先亮對錯、一會兒才收
  ok('猜歌：一秒點一下、同一個地方，第一下不算、面板晃一下；再點一下就算', over && s1.open && n1 === 1 && !s2, { P, over, s1, n1, s2 });
  // 挑王牌：第一下點在別的地方＝照常，不擋
  await walk(page, s => /acepick/.test(s.sheet)); await lit(page, '.lb-sheet.acepick .lb-ct'); const oth = await page.evaluate(() => [...document.querySelectorAll('.lb-sheet.acepick .lb-ct:not(.sel)')].map(e => e.dataset.tier)), q = [await mid(page, `.lb-sheet.acepick .lb-ct[data-tier="${oth[0]}"] .lb-cv`), await mid(page, `.lb-sheet.acepick .lb-ct[data-tier="${oth[1]}"] .lb-cv`)], k = Math.abs(q[0][0] - P[0]) > 24 || Math.abs(q[0][1] - P[1]) > 24 ? 0 : 1;
  await page.touchscreen.tap(q[k][0], q[k][1]); await sleep(120); const got = await page.evaluate(() => document.querySelector('.lb-sheet.acepick .lb-ct.sel').dataset.tier); ok('第一下點在別的地方：照常算', got === oth[k] && (await spots(page)) === 1, { got, want: oth[k] }); await z.ctx.close();
  // 掉落頁 → 升級：打贏那一下按在哪、手指就一直在哪（＝第一張的「收這張」）。唱片還蓋著時量好位置，翻開、鈕亮起來才點
  const y = await seeded(W, H, 1, '1', null, true), p2 = y.page; await p2.waitForFunction(() => { const e = document.querySelector('.lb-sheet.reward .lb-pickb'); if (!e) return false; const t = e.getBoundingClientRect().top, k = window.__ly; window.__ly = t; return k != null && Math.abs(k - t) < .5; }, null, { timeout: 5000, polling: 60 }); const bag = () => p2.evaluate(() => window.__lab.run.bag.length), b0 = await bag(); let Q1 = await mid(p2, '.lb-sheet.reward .lb-pickb', 0);
  await press(p2, Q1); await p2.waitForFunction(() => document.querySelector('.lb-sheet.reward .lt-c.up [data-pick]') && !document.querySelector('.lb-sheet.reward.arming'), null, { timeout: 8000, polling: 30 }); const drift = await mid(p2, '.lb-sheet.reward .lb-pickb', 0), sb = await spots(p2); await p2.touchscreen.tap(Q1[0], Q1[1]); await sleep(250); const b1 = await bag(), sa = await spots(p2);
  await sleep(300); await p2.touchscreen.tap(Q1[0], Q1[1]); await p2.waitForSelector('.lb-sheet.level [data-lv]', { timeout: 9000 }); const b2 = await bag();
  ok('收這張：同一個地方第一下不算，再點一下才收', b1 === b0 && sa === sb + 1 && b2 === b0 + 1, { b0, b1, b2, sb, sa, Q1, drift });
  await lit(p2, '.lb-sheet.level [data-lv]'); await sleep(120); const at = await p2.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y), r = e && e.closest('.lb-sheet.level [data-lv]'); return r && r.dataset.lv; }, Q1), lv0 = await p2.evaluate(() => JSON.stringify([window.__lab.run.atk, window.__lab.run.def, window.__lab.run.maxHp]));
  await p2.touchscreen.tap(Q1[0], Q1[1]); await sleep(250); const m1 = await p2.evaluate(() => ({ open: !!document.querySelector('.lb-sheet.level'), v: JSON.stringify([window.__lab.run.atk, window.__lab.run.def, window.__lab.run.maxHp]), got: !!document.querySelector('.lb-lvl.got') })), sc = await spots(p2);
  if (at) { await p2.touchscreen.tap(Q1[0], Q1[1]); await waitScreen(p2, 'night', 9000).catch(() => {}); } const v2 = await p2.evaluate(() => JSON.stringify([window.__lab.run.atk, window.__lab.run.def, window.__lab.run.maxHp]));
  ok('升級：收完那張、手指沒動再點一下，不會替他選', m1.open && m1.v === lv0 && !m1.got && (!at || (sc === sa + 1 && v2 !== lv0)) && !y.errs.length && !p2._errors.length, { at, lv0, m1, sc, v2, errs: y.errs }); await y.ctx.close();
};
// 唱片資訊那一頁：每一段字的大小、切字、橫向溢出、「關閉」在畫面裡
const audit = page => page.evaluate(() => { const m = document.querySelector('#cardInfoMask'); if (!m) return null; const small = [], cut = [], w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const e = w.currentNode.parentElement, t = w.currentNode.textContent.trim(); if (!t || !e.getClientRects().length) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12) small.push([t.slice(0, 12), f]); }
  for (const e of m.querySelectorAll('.streaming-btn, .sl, .tn, .acebadge, .stream-attribution, .apxns')) if (e.scrollWidth > e.clientWidth + 1) cut.push(e.textContent);
  const c = m.querySelector('#ciClose').getBoundingClientRect(), sb = [...m.querySelectorAll('.streaming-btn')].map(e => Math.round(e.getBoundingClientRect().top)); return { cls: m.className, small, cut, x: m.scrollWidth - m.clientWidth, scroll: m.scrollHeight - m.clientHeight, close: c.bottom <= innerHeight + 1 && c.height >= 44, row: new Set(sb).size, ace: m.querySelectorAll('.apx, .apxns, .acebadge').length, stats: m.querySelectorAll('.stats').length }; });
S.I = async (W, H, ok) => {
  const { ctx, page, errs } = await open(W, H); await push(page); await walk(page, s => / guess/.test(s.sheet)); await lit(page, '.lb-sheet.guess .lb-ct'); await tap(page, '.lb-sheet.guess .lb-cv', 0); await page.waitForSelector('#cardInfoMask', { timeout: 4000 }); await sleep(400); const g = await audit(page);
  ok('猜歌那一步的唱片資訊：不露名盤（黃框、「名盤不比星。」、徽章、星數都沒有）；字 ≥12、不切字', g && !g.ace && !g.stats && !g.small.length && !g.cut.length && g.x <= 0 && g.close && g.row === 1, g); await jsClick(page, '#ciClose'); await sleep(200);
  await walk(page, s => /acepick/.test(s.sheet)); await lit(page, '.lb-sheet.acepick .lb-ct'); await tap(page, '.lb-sheet.acepick .lb-ct[data-tier="pearl"] .p12i'); await page.waitForSelector('#cardInfoMask', { timeout: 4000 }); await sleep(400); const a = await audit(page);
  ok('挑名盤的小 i：名盤黃框照出、不列星數；字 ≥12、不切字', a && a.ace >= 1 && a.stats === 0 && !a.small.length && !a.cut.length && a.x <= 0 && a.close && a.row === 1, a); await jsClick(page, '#ciClose'); await sleep(200);
  const id = Object.keys(C.cards).find(k => C.cards[k].pitch && !C.cards[k].tier && C.cards[k].tune && !C.cards[k].painted); await page.evaluate(id => { window.DipLabCardInfo.open(id, { attr: 'c' }); }, id); await sleep(400); const n = await audit(page);
  ok('一般的唱片：字 ≥12、不切字、四顆平台鈕一行', n && n.stats === 1 && !n.small.length && !n.cut.length && n.x <= 0 && n.close && n.row === 1 && !errs.length && !page._errors.length, { id, n, errs }); await ctx.close();
};
S.D = async (W, H, ok) => {
  const { ctx, page, errs } = await open(W, H, '0'); await push(page); await walk(page, s => / guess/.test(s.sheet)); const a = await page.evaluate(() => document.querySelector('.lb-sheet.guess').className); await sleep(500);
  await jsClick(page, '.lb-sheet.guess .lb-cv'); await sleep(400); const ci = await page.evaluate(() => { const m = document.querySelector('#cardInfoMask'), f = s => { const e = m.querySelector(s); return e && getComputedStyle(e).fontSize; }; return { cls: m.className, stats: m.querySelectorAll('.stats').length, f: [f('.lab'), f('.st .sl'), f('.streaming-btn'), f('.stream-attribution')].join() }; }); await jsClick(page, '#ciClose'); await sleep(200);
  ok('?v9=0：唱片資訊照舊（字的大小、猜歌那一步也有星數）', ci.cls === 'drawmask' && ci.stats === 1 && ci.f === '10px,9px,8px,7px', ci); await guess(page, true); await walk(page, s => s.beat === 'O8w' && s.nx); const t = await page.evaluate(() => [...document.querySelectorAll('.lb-toast')].map(e => e.textContent));
  await walk(page, s => /acepick/.test(s.sheet)); const p = await page.evaluate(() => { const s = document.querySelector('.lb-sheet.acepick'); return { cls: s.className, i: s.querySelectorAll('.p12i').length, nb: !!s.querySelector('.lb-cv .nbtag, .lb-ct > .nbtag'), al: s.querySelectorAll('.al1').length }; });
  await walk(page, s => s.ec); await sleep(500); const ln = await page.evaluate(() => { const l = document.querySelector('.ec-line'), o = l.className + '|' + l.innerText.trim(); for (const i of [0, 1, 2, 3]) document.querySelectorAll('.ec-tile')[i].click(); return [o, [...document.querySelectorAll('.ec-tile')].map(e => +e.classList.contains('sel')).join(''), document.querySelector('.ec-line').querySelectorAll('.pt').length]; });
  ok('?v9=0：猜歌、挑名盤、特價區照舊（沒有先淡、猜錯沒有那行、第四張照舊換掉最早那張）', !/talk/.test(a) && !t.some(x => /播的是/.test(x)) && !/p12/.test(p.cls) && !p.i && !p.al && ln[0] === 'ec-line|' && ln[1].startsWith('0111') && !ln[2], { a, t, p, ln });
  await walk(page, s => s.scr === 'duel', { menu: 1 }); await sleep(1400); await page.evaluate(() => window.__lab.forceWin()); await walk(page, s => /relics/.test(s.sheet)); await sleep(600); const r0 = await page.evaluate(() => [document.querySelector('.lb-sheet.relics').className, document.querySelectorAll('.lb-sheet.relics [data-a=ok]').length]); await jsClick(page, '.lb-sheet.relics [data-r]'); await sleep(300);
  const r1 = await page.evaluate(() => [!!document.querySelector('.lb-sheet.relics'), window.__lab.run.relics.length]), m = await page.evaluate(() => window.__spy.mus.filter(x => x[0] === 'E1').length);
  ok('?v9=0：選配件照舊點一下就定；第一句音樂照舊不停', !/p12r/.test(r0[0]) && r0[1] === 0 && !r1[0] && r1[1] === 1 && m === 0 && !errs.length, { r0, r1, m, errs }); await ctx.close();
  const z = await seeded(W, H, 1, '0'), L = await z.page.evaluate(() => { const s = document.querySelector('.lb-sheet.reward'); return [s.className, s.querySelector('.note').textContent]; }); await tapReady(z.page, '.lb-sheet.reward [data-pick]'); await z.page.waitForSelector('.lb-sheet.level [data-lv]', { timeout: 12000 }); await sleep(500);
  const lv = await z.page.evaluate(() => [document.querySelector('.lb-sheet.level').className, [...document.querySelectorAll('.lb-sheet.level .ds')].map(e => e.textContent).join('/')]);
  ok('?v9=0：掉落頁、升級照舊的字', !/p12/.test(L[0]) && L[1] === C.seeds.ui.rewardNote && !/p12|talk/.test(lv[0]) && lv[1].includes(C.trial.levelUp.atkSub.replace('{n}', '1')), { L, lv }); await z.ctx.close();
};
S.E = async (W, H, ok) => {
  const { ctx, page, errs } = await open(W, H, '1', '&intro=1'); await push(page); for (let i = 0; i < 160 && !(await page.$('.lb-intro.edit .ce .ce-opt')); i++) { if (i % 5 === 0) await tap(page, '.lb-intro'); await sleep(80); } await sleep(800);
  const snd = async (sel, n = 0) => { const k = await page.evaluate(() => window.__spy.sfx.length); await tap(page, sel, n); await sleep(140); return page.evaluate(k => window.__spy.sfx.slice(k).map(x => x[1]).join(), k); };
  await tap(page, '.ce .ce-tab', 2); await sleep(300);   // v160 第一頁是整身的「造型」，先切到頭髮
  const s = { opt: await snd('.ce .ce-opt', 3), tab: await snd('.ce .ce-tab', 1), col: await snd('.ce .ce-c', 2), rand: await snd('.ce .ce-rand'), done: await snd('.ce .ce-done') };
  ok('捏人：換一個、換顏色、隨機、完成都有聲音，而且不一樣', s.opt === 'select' && s.tab === 'tick' && s.col === 'select' && s.rand === 'flip' && s.done.split(',')[0] === 'ding', s);
  await walk(page, z => z.menu); const g = await dimTap(page, '.lb-dqopt', 0), m = await page.evaluate(() => document.querySelectorAll('.lb-dqopt').length); await lit(page, '.lb-dqopt'); ok('選單：剛講完話先淡，馬上點不算', g.hit && m >= 2, { g, m }); await tap(page, '.lb-dqopt', 0);
  await walk(page, z => /tutintro/.test(z.sheet)); await sleep(500); const l0 = await page.evaluate(() => document.querySelector('.lb-sheet.tutintro').getAttribute('data-line')); await tap(page, '.ti.skip'); const gone = await page.waitForFunction(() => !document.querySelector('.lb-sheet.tutintro'), null, { timeout: 2500 }).then(() => true, () => false), d = await waitScreen(page, 'duel', 15000).then(() => true, () => false);
  ok('老闆那六句按 ⏩ 直接到對決', l0 === 'T1' && gone && d && !errs.length && !page._errors.length, { l0, gone, d, errs, e: page._errors.slice(0, 2) }); await ctx.close();
};
S.F = async (W, H, ok) => {   // 自動測試與 ?fast=1：不加這一層、面板一出來就能點
  const { ctx, page, errs } = await open(W, H, '1', '&fast=1'); await page.evaluate(() => { let t = 0; const iv = setInterval(() => { const g = document.querySelector('#panel > .lb-sheet.guess'); if (!g) return; if (!t) t = performance.now(); if (!g.classList.contains('arming')) { window.__armMs = Math.round(performance.now() - t); clearInterval(iv); } }, 16); }); await push(page); await walk(page, s => / guess/.test(s.sheet)); await page.waitForFunction(() => window.__armMs != null, null, { timeout: 3000 }); const cls = await page.evaluate(() => ({ c: document.querySelector('.lb-sheet.guess').className, ms: window.__armMs }));
  await walk(page, s => s.ec); const w = await page.evaluate(() => document.querySelector('.ec-drawer').classList.contains('ec-wake')); await walk(page, s => s.scr === 'duel', { menu: 1 });
  ok('?fast=1：面板不先淡、照舊馬上能點，走得到對決', !/talk/.test(cls.c) && cls.ms != null && cls.ms < 700 && !w && !errs.length, { cls, w, errs }); await ctx.close();
};
S.J = async (W, H, ok) => {   // 對白等你點（▼ 亮著）的時候，點上面店裡也往下：箱子、地板、老闆、正在播的那張、特價箱都算；牆上的唱片照舊打開唱片資訊；?v9=0 照舊只有黑框點得動
  const at = [['箱子', .55, .45], ['地板', .12, .93], ['老闆', .83, .52], ['箱子', .4, .4], ['特價箱', .06, .4], ['對戰台前', .5, .9]], seen = [], bub = []; let n = 0, stuck = 0;
  const tapStage = async page => {
    const p = at[n++ % at.length], q = await page.evaluate(() => { const c = window.__lab.stage.canvas.getBoundingClientRect(); return { r: [c.left, c.top, c.width, c.height], t: document.querySelector('.lb-dq .tx').textContent, b: window.__lab.beat }; });
    await page.touchscreen.tap(q.r[0] + q.r[2] * p[1], Math.min(q.r[1] + q.r[3] * p[2], q.r[1] + q.r[3] - 6)); await sleep(60);
    const z = await page.evaluate(() => ({ t: document.querySelector('.lb-dq .tx') ? document.querySelector('.lb-dq .tx').textContent : null, b: window.__lab.beat, ds: [...document.querySelectorAll('.ds-say.owner')].map(x => x.textContent), nx: !!document.querySelector('.lb-dq .nx.on') }));
    if (z.t === q.t && z.b === q.b && z.nx) stuck++; seen.push(p[0]); if (z.ds.some(t => /打完再翻/.test(t))) bub.push(p[0]);
  };
  { const { ctx, page, errs } = await open(W, H); await push(page); await walk(page, s => s.nx && s.scr === 'scene');
    await walk(page, s => / guess/.test(s.sheet) && !s.dim, { adv: tapStage }); await sleep(300);
    const nw = await page.evaluate(async () => { const S0 = window.__lab.stage, h = S0.hotspots().find(x => x.id === 'now'); window.__lab.stageAction(h ? h.action : 'now', h); await new Promise(r => setTimeout(r, 400)); return { ci: window.DipLabCardInfo.isOpen(), g: !!document.querySelector('#panel > .lb-sheet.guess') }; });
    ok('正在猜的時候點櫃檯上「正在播的」：不會打開看到答案', !nw.ci && nw.g, nw);
    await walk(page, s => s.menu, { adv: tapStage });
    ok('只點店裡畫面，一路走到選單：每一下都往下，不會冒「打完再翻。」', n >= 8 && !stuck && !bub.length && !errs.length, { n, stuck, bub, at: [...new Set(seen)].length, errs }); await ctx.close(); }
  if (!(W === sizes[0][0] && H === sizes[0][1])) return;
  { const { ctx, page, errs } = await open(W, H, '0'); await push(page); await walk(page, s => s.nx && s.scr === 'scene'); n = 1; stuck = 0; await sleep(300); await tapStage(page); await sleep(400);
    ok('?v9=0 照舊：點地板不往下', stuck === 1 && !errs.length, { stuck, errs }); await ctx.close(); }
};

S.K = async (W, H, ok) => {   // 對決一開場、客人那句等你點的時候，點到後面的箱子：只收掉那句，不會順便冒「打完再翻。」（v12 主線；第二下點箱子照舊有那句）
  const seen = Object.fromEntries(['night', 'apexPick', 'lineup', 'wear', 'aceSwap', 'counterSell', 'unlockHint', 'lotAll', 'lotHint', 'hpCarry', 'hpLow', 'tip_atk', 'tip_may', 'tip_pool', 'tip_alt', 'tip_tell', 'tip_swap'].map(k => [k, true]));
  const go = async v9 => {
    const { ctx, page } = await newPage(b, W, H, { v9 }), errs = []; page.on('pageerror', e => errs.push(e.message));
    await seededContinue(page, { ace: 'hall', idx: 0, autoNext: false, v7: '1', v9, runNo: 2, pos: 2, seen }, Q('')); await waitScreen(page, 'night'); await sleep(1200);
    await jsClick(page, '[data-a=go]'); await duelReady(page, 40000);
    const says = () => page.evaluate(() => [...document.querySelectorAll('.ds-say')].filter(e => e.getBoundingClientRect().width).map(e => (e.classList.contains('owner') ? '老闆：' : '客人：') + e.textContent.trim()));
    await page.waitForFunction(() => document.querySelector('.ds-say.wait:not(.owner)'), null, { timeout: 15000 }).catch(() => 0); await sleep(750);
    const s0 = await says(), h1 = await tapHot(page, "h => /^bin:/.test(h.id)"); await sleep(350); const s1 = await says(); await sleep(700);
    const h2 = await tapHot(page, "h => /^bin:/.test(h.id)"); await sleep(350); const s2 = await says(); await ctx.close(); return { s0, h1: h1 && h1.id, s1, h2: h2 && h2.id, s2, errs };
  };
  const z = await go('1'), busy = L => L.some(t => /老闆：打完再翻/.test(t));
  ok('對決開場點箱子：第一下只收掉客人那句，第二下才是「打完再翻。」', z.s0.some(t => /^客人：/.test(t)) && !!z.h1 && !z.s1.length && !!z.h2 && busy(z.s2) && !z.errs.length, z);
  if (W === sizes[0][0] && H === sizes[0][1]) { const o = await go('0'); ok('?v9=0 照舊：第一下就有「打完再翻。」', !!o.h1 && busy(o.s1) && !o.errs.length, o); }
};

for (const [W, H] of sizes) {
  const sz = W + 'x' + H, first = W === sizes[0][0] && H === sizes[0][1], jobs = Object.keys(S).filter(k => (!ONLY.length || ONLY.includes(k)) && (first || !/^(D|F|A2)$/.test(k) || ONLY.length));   // D、F、A2 跟寬高無關：沒指定時只跑第一個尺寸
  await Promise.all(Array.from({ length: +(process.env.P_P || 2) }, async () => { while (jobs.length) { const k = jobs.shift(), ok = (t, c, d) => record(k, sz, !!c, t + '　' + JSON.stringify(d == null ? '' : d).slice(0, 700)); try { await S[k](W, H, ok); } catch (e) { ok('跑完', false, e.message.slice(0, 400)); } } }));
}
await b.close();
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length}/${results.length} PASS`); process.exit(bad.length ? 1 : 0);

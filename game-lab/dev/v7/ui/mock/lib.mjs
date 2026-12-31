// v7 畫面設計稿：共用進場（只讀 repo 的 e2e-lib；不改任何遊戲檔）。
//   用法：LAB_BASE 預設 http://localhost:8790（repo 根目錄的靜態伺服器）；截圖寫到 SHOTS（預設在 scratchpad，不進 repo）。
//   node game-lab/dev/v7/ui/mock/base.mjs      現行畫面當底（?v7=0）
//   node game-lab/dev/v7/ui/mock/shots.mjs [a|b|…|l]   十二個狀態的假畫面
process.env.LAB_BASE = process.env.LAB_BASE || 'http://localhost:8790';
import fs from 'fs';
const L = await import(new URL('../../../../tests/e2e-lib.mjs', import.meta.url).href);
export const { launch, newPage, openTitle, Q, sleep, jsClick, waitScreen, duelReady, seedRun, seededContinue, tapAt, hitPoint, screen, resolveHands, advanceUntil } = L;
export const SHOTS = process.env.V7_SHOTS || '/tmp/claude-0/s/913273823859/scratchpad/v7/ui/shots';
export const SIZES = [[375, 548], [390, 664]];
fs.mkdirSync(SHOTS, { recursive: true });
// 一次性老闆小提示全部記成看過（假畫面不要被泡泡蓋住；要拍提示的那一張自己叫）
export const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac'];
export const seenAll = extra => Object.assign({ night: true, apexPick: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true }, Object.fromEntries(TIPS.map(k => [k, true])), extra || {});
// 種一份存檔（照 tests/e2e-lib.mjs seedRun 的寫法，多一個 o.v7：'0'＝這一趟沒有 v7 快照＝舊規則；沒給＝照 C.v7）。
//   e2e-lib 的 seedRun 直接叫 E.newRun、不經過畫面的 createRun，所以網址的 ?v7=0 管不到它；這裡自己傳。
export async function seedV7(page, o = {}) {
  await page.evaluate(o => {
    const E = window.DipLabEngine, C = window.DipLabContent;
    const nro = { seedKey: o.seedKey || '20261106', runNo: o.runNo || 2, ace: o.ace || 'hall', prologue: false, relics: o.relics || [] };
    if (o.v7 != null) nro.v7 = o.v7;
    const r = E.newRun(C, nro);
    r.tut = false;
    const ch = E.bargainPolicy(r, C); if (ch) E.choose(r, C, ch);
    if (o.pos != null) E.jumpTo(r, C, o.pos);
    for (const k of ['maxHp', 'hp', 'atk', 'def', 'level', 'money']) if (o[k] != null) r[k] = o[k];
    if (o.handPlus) r.handPlus = o.handPlus;
    if (o.mixBag) {   // 包包換兩張別色的（預設那一包五張主打都是經典，看不出冷門／硬蕊的小標長什麼樣）：第 2 張換主打冷門、第 4 張換主打硬蕊，都是卡池裡真的牌
      const ids = Object.keys(C.cards), eff = id => (E.v7Card ? E.v7Card(C, r, id) : null) || C.cards[id];
      const pick = a => ids.find(id => { if (r.bag.includes(id) || !C.cards[id].coverUrl) return false; const c = eff(id), m = Math.max(c.c, c.o, c.h); return E.topAttr(c) === a && m >= 4 && m <= 5; });
      [[1, 'o'], [3, 'h']].forEach(([k, a]) => { const id = pick(a), old = r.bag[k]; if (!id || !old) return; r.bag[k] = id; if (Array.isArray(r.lineup)) r.lineup = r.lineup.map(x => (x === old ? id : x)); });
    }
    if (o.aceId) r.aceId = o.aceId;                         // 指定帶哪一張王牌（例：Exodus＝調暗燈光，拍封色那一手）
    if (o.forceRelics) r.relics = o.forceRelics.slice();   // v7 的一趟開局只帶一件（C3）；要拍「身上三件」時直接寫進這一趟
    const at = r.seedKey + '#1';
    const s = { v: 6, seen: o.seen || {}, learned: {}, settings: { fastAnim: false, sound: false, autoNext: o.autoNext === true }, player: null, run: r, runs: [],
      best: { far: 0, checkpoints: [], bestStreak: 0 }, shelf: {}, relics: (o.saveRelics || r.relics || []).slice(0, 3), tutorialDone: true, prologueDone: true, lastAce: nro.ace, lastBargain: null };
    [C.aces[r.ace]].concat(o.aceId ? [o.aceId] : []).concat(r.bag).forEach(id => { s.shelf[id] = { at, seen: true, own: true, src: 'gift' }; });
    localStorage.setItem('dipGameLab_v1', JSON.stringify(s));
  }, o);
}
// 種好、從標題「繼續試煉」進來客畫面。o.seed＝seedV7 的參數（pos、relics、hp…）；o.v7＝'0' 舊規則；o.q＝網址多帶的參數
export async function toNight(browser, w, h, o = {}) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
  const seed = Object.assign({ seen: seenAll(o.seen), ace: 'hall', pos: 7, relics: ['boost_c', 'dustcover', 'monitor'], hp: 9, maxHp: 13, atk: 2, def: 1, level: 4 }, o.seed || {});
  if (o.v7 != null) seed.v7 = o.v7;
  const q = Q((o.q == null ? '' : o.q) + (o.v7 != null ? '&v7=' + o.v7 : ''));
  await openTitle(page, q);
  if (o.restN) await page.evaluate(n => { window.DipLabContent.v7.rest.n = n; }, o.restN);
  await seedV7(page, seed);
  await openTitle(page, q);
  if (o.restN) await page.evaluate(n => { window.DipLabContent.v7.rest.n = n; }, o.restN);   // 重新載入後 content 回到預設，再蓋一次（對決開打時快照）
  await jsClick(page, '[data-a=cont]');
  await waitScreen(page, 'night', 20000); await sleep(900);
  return { ctx, page };
}
// 上場面板開著就按「就這五張」
export const luGo = async page => { if (await page.$('.lb-sheet.lineup [data-a=luGo]')) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(700); return true; } return false; };
export async function toDuel(browser, w, h, o = {}) {
  const { ctx, page } = await toNight(browser, w, h, o);
  await luGo(page);
  await jsClick(page, '[data-a=go]');
  const ok = await duelReady(page, 30000);
  await sleep(700);
  return { ctx, page, ok };
}
export const waitTip = async page => { await page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return !b || b.hidden; }, null, { timeout: 9000 }).catch(() => {}); await sleep(300); };
export const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}.png` });
export const rects = (page, map) => page.evaluate(map => {
  const out = {};
  for (const k in map) out[k] = [...document.querySelectorAll(map[k])].map(e => { const b = e.getBoundingClientRect(), cs = getComputedStyle(e); return { x: +b.left.toFixed(1), y: +b.top.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), fs: cs.fontSize, tx: (e.textContent || '').trim().slice(0, 24) }; });
  return out;
}, map);
// 丟出一手（照打開那張的最高屬性）→ 等結果框停住；go＝點一下繼續到下一手
export async function throwTop(page, i, attr) {
  await tapAt(page, 'dt:card-' + i); await sleep(450);
  const t = attr ? `chip-${i}-${attr}` : await page.evaluate(() => document.querySelector('.dl-p .pop .ab.top').dataset.tut);
  await tapAt(page, 'dt:' + t);
  await page.waitForFunction(() => window.DipLabDuel.api() && window.DipLabDuel.api().waiting(), null, { timeout: 8000 }).catch(() => {});
  await sleep(500);
}
export async function tapGo(page) {
  const vp = page.viewportSize();
  await page.touchscreen.tap(vp.width / 2, Math.round(vp.height * 0.45));
  await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && !D.api().busy() && D.debug().phase === 'choose'; }, null, { timeout: 8000 }).catch(() => {});
  await sleep(700);
}

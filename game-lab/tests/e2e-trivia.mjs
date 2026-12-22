// game-lab/tests/e2e-trivia.mjs：v6 第 4 段 熟客講唱片冷知識（C.trivia；店主 11-28 第 4 條「目前都沒有遇到熟客講唱片冷知識」）的畫面 e2e。設計 scratchpad v6/s4/design.md A。
//   網址帶 ?crowd=1（自動化瀏覽器預設關活店）。需要靜態伺服器：cd dip-vinyl-shop && python3 -m http.server 8765
//   LAB_BASE=http://localhost:8790 node game-lab/tests/e2e-trivia.mjs
//   環境變數（見 e2e-lib.mjs）：LAB_BASE／LAB_URL；LAB_SIZES（這支預設 390x664,375x548）；TV_ONLY＝只跑這幾項（例 1,3）；LAB_SHOTS＝截圖放哪（預設 系統暫存/e2e-trivia-shots）
//
//   1 第一次點熟客保證講：小魚 hello 第 1 泡 →「包包」開場（你王牌那張的專輯名）→ trivia.json 那張第 1 條（quote 泡、下緣「《專輯》・站名」）；講的時候她舉著那張（Stage.hold）、講完放下；
//     存檔 tv.first、said＝['王牌#0']；泡泡在舞台框內、不碰來客面板的鈕；之後點阿凱＝普通 hello（保證只一次）
//   2 trivia.json 載不到（擋掉）：第一次點＝照舊 hello 兩泡、不記 first、主控台 0 錯；
//   3 一趟裡的頻率：見過六位、保證講過了；連叫熟客各聊 1–3 段（共 ≥24 段）：冷知識 ≥1 段、≤maxTrip 段、兩段之間全店至少隔 gap 段、講過的條目不重複、每段的冷知識泡泡＝trivia.json 原文
//     v8.6 Y4／Y8（dev/v8/build/MAIN.md 第七輪；NOTES-U11b）：這一趟有 v8 快照（種的存檔預設有；快照 run.v8.ask.trivia）＝C.v8.ask.trivia 蓋過的數字（gap 2／maxTrip 5／w 30／wz 40）；
//     3b＝同一套、這一趟沒有 v8 快照（存檔拿掉 run.v8）＝C.trivia 原值（gap 3／maxTrip 3／w 15／wz 25）。兩條都先看 __lab.crowd.tvCfg() 用的是哪一組
//   4 退回開關 ?trivia=0：不抓 trivia.json、第一次點小魚＝hello 原句兩泡、存檔沒有 tv
//   5 試玩面板（?try=1）：乾淨存檔按「熟客講冷知識」→ 熟客進店直接講一段（有 quote 泡）；連按換下一位；「冷知識三種來源」連按三次＝包包（舉王牌那張）→ 架上（舉的那張在他停那箱）→ 他帶的（他口味）；
//     「第一次見面保證」＝小魚 hello 第 1 泡＋王牌那張
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { launch, newPage, openTitle, Q, SIZES, record, results, sleep, seedRun, jsClick, waitScreen, tapHot } from './e2e-lib.mjs';

const require = createRequire(import.meta.url);
const HERE = path.dirname(new URL(import.meta.url).pathname);
const LAB = path.resolve(HERE, '..');
const CT = require(path.join(LAB, 'content.js'));
const TV = JSON.parse(fs.readFileSync(path.join(LAB, 'trivia.json'), 'utf8'));
const ONLY = process.env.TV_ONLY ? new Set(process.env.TV_ONLY.split(',').map(s => s.trim())) : null;
const want = k => !ONLY || ONLY.has(String(k));
const SHOTS = process.env.LAB_SHOTS || path.join(os.tmpdir(), 'e2e-trivia-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const C = (page, fn, a) => page.evaluate(fn, a);
const errs = page => (page._errors || []).filter(e => !/favicon|Failed to load resource/.test(e));
const len = s => [...String(s)].length;
async function shot(page, name) { try { await page.screenshot({ path: path.join(SHOTS, name) }); } catch (_) {} }
const TVL = CT.triviaLines;
const tvInTexts = (who, src, album) => TVL.filter(l => l.who === who && l.cat === 'tvIn' && l.need.src === src).map(l => l.text.replace('{album}', album));
const hostOf = u => { try { return new URL(u).hostname; } catch (_) { return ''; } };
const srcText = (id, url) => {
  const c = CT.cards[id] || {}, a = [...String(c.album || '')], max = CT.trivia.maxAlbum, al = a.length > max ? a.slice(0, max).join('') + '…' : a.join('');
  const h = hostOf(url), k = Object.keys(CT.trivia.site).find(x => h.includes(x));
  return CT.trivia.srcFmt.replace('{album}', al).replace('{site}', k ? CT.trivia.site[k] : h.replace(/^www\./, ''));
};

// 來客畫面（?crowd=1、種好的存檔＝第 2 位、提示都看過）；o.regulars＝存檔 save.regulars；o.route＝擋請求；o.q＝網址多帶的
async function openNight(browser, w, h, o = {}) {
  const { ctx, page } = await newPage(browser, w, h);
  if (o.route) await o.route(page);
  const q = Q('&fast=1&crowd=1' + (o.q || ''));
  await openTitle(page, q);
  await seedRun(page, { idx: 1, seen: { crowdIntro: true, expertIntro: true } });
  if (o.regulars) await C(page, r => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.regulars = r; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, o.regulars);
  if (o.noV8) await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); delete s.run.v8; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); });   // v8.6 Y4：這一趟沒有 v8 快照
  await openTitle(page, q);
  await jsClick(page, '[data-a=cont]');
  const ok = await waitScreen(page, 'night', 20000);
  await sleep(900);
  // 舉唱片記錄（Stage.hold 包一層）
  await C(page, () => { const st = window.__lab.stage, h0 = st.hold; window.__holds = []; st.hold = function (id, w) { window.__holds.push([id, w && w.sleeve ? w.sleeve : null]); return h0.apply(this, arguments); }; });
  await C(page, () => { const c = window.__lab.crowd; c.close(); c.freezeAt([]); c.clear(); });
  await sleep(400);
  return { ctx, page, ok };
}
// 叫 who 進來站在 stop、點他（真點熱點）→ 一段的每一泡 [{text, quote, src, hold}]（點 ▼ 換下一句）
async function segOf(page, slot) {
  await tapHot(page, `h => h.id === 'cw-${slot}'`);
  let s = null; const t0 = Date.now();
  while (Date.now() - t0 < 4000) { s = await C(page, () => window.__lab.crowd.talk()); if (s && !s.pending && s.text) break; await sleep(120); }
  const out = [];
  for (let g = 0; g < 8 && s; g++) {
    const b = await C(page, () => { const e = document.querySelector('.ds-say.chat'); if (!e) return null; const r = e.getBoundingClientRect(), host = window.__lab.stage.host.getBoundingClientRect();
      const panel = [...document.querySelectorAll('.lb-night button, .lb-bagline')].map(x => x.getBoundingClientRect()).filter(q => q.width && q.height);
      return { quoteCls: e.classList.contains('quote'), srcDom: (e.querySelector('.src') || {}).textContent || null, inStage: r.top >= host.top - 0.5 && r.bottom <= host.bottom + 0.5 && r.left >= host.left - 0.5 && r.right <= host.right + 0.5,
        hitPanel: panel.some(q => !(q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom)) }; });
    out.push({ text: s.text, quote: !!s.quote, src: s.src || null, hold: s.hold || null, cat: s.cat, b });
    if (!s.more) break;
    await C(page, () => window.__lab.crowd.next()); await sleep(150);
    s = await C(page, () => window.__lab.crowd.talk());
  }
  await C(page, () => window.__lab.crowd.close()); await sleep(250);
  return out;
}
const spawn = (page, who, stop) => C(page, ([who, stop]) => window.__lab.crowd.spawn(who, stop, { ms: 120000 }), [who, stop]);

async function runSize(browser, w, h) {
  const size = `${w}x${h}`;

  // 1 保證段
  if (want(1)) {
    const { ctx, page } = await openNight(browser, w, h);
    try {
      const ace = await C(page, () => window.__lab.aceId ? window.__lab.aceId() : null) || await C(page, () => { const r = window.__lab.save.run; return window.DipLabContent.aces[r.ace]; });
      const slot = await spawn(page, 'xiaoyu', 'c-citypop'); await sleep(500);
      const seg = await segOf(page, slot);
      const q = seg.filter(x => x.quote), item = (TV.c[ace] || [])[0] || { t: [] };
      const reg = await C(page, () => window.__lab.crowd.regulars());
      const holds = await C(page, () => window.__holds.slice());
      const hello0 = [].concat(CT.chat.find(l => l.id === 'xiaoyu-hello-01').text)[0];
      const album = CT.cards[ace].album;
      const shotOk = q.length ? true : false;
      // 之後點阿凱：普通 hello（不是保證段）
      const s2 = await spawn(page, 'akai', 'c-rock'); await sleep(500);
      const seg2 = await segOf(page, s2);
      const ok = seg.length === 2 + item.t.length && seg[0].text === hello0 && tvInTexts('xiaoyu', 'bag', album).includes(seg[1].text) &&
        JSON.stringify(q.map(x => x.text)) === JSON.stringify(item.t) && q.every(x => x.src === srcText(ace, item.src) && x.b && x.b.quoteCls && x.b.srcDom === x.src && x.b.inStage && !x.b.hitPanel) &&
        seg.every(x => x.hold === ace) && holds.some(x => x[1] === ace) && holds[holds.length - 1][1] === null &&
        reg.tv && reg.tv.first === true && JSON.stringify(reg.tv.said) === JSON.stringify([ace + '#0']) &&
        seg2.length && seg2.every(x => !x.quote && !x.hold) && seg2[0].cat === 'hello' && !errs(page).length;
      record('T1 第一次點熟客保證講', size, ok, `王牌 ${ace}：${seg.map(x => (x.quote ? '「' + x.text + '」〔' + x.src + '〕' : x.text)).join('｜')}；舉 ${JSON.stringify(holds.slice(-3))}；存檔 ${JSON.stringify(reg.tv)}；` +
        `泡泡 ${JSON.stringify(q.map(x => x.b))}；之後阿凱 ${seg2.map(x => x.text).join('｜')}；錯誤 ${errs(page).length}` + (errs(page).length ? ' ' + errs(page).slice(0, 2).join(' | ') : ''));
    } catch (e) { record('T1 第一次點熟客保證講', size, false, 'error ' + e.message); }
    // 截圖：再叫一次（試玩鈕的強制段，停在冷知識那泡）
    try {
      await C(page, () => { window.__lab.crowd.close(); window.__lab.crowd.clear(); });
      const slot = await spawn(page, 'zhoujie', 'c-world'); await sleep(400);
      await C(page, () => { window.__lab.crowd.chat && 0; });
      await tapHot(page, `h => h.id === 'cw-${slot}'`); await sleep(700);
      for (let g = 0; g < 4; g++) { const s = await C(page, () => window.__lab.crowd.talk()); if (!s || s.quote || !s.more) break; await C(page, () => window.__lab.crowd.next()); await sleep(200); }
      await shot(page, `t1-${size}.png`);
    } catch (_) {}
    await ctx.close();
  }

  // 2 擋掉 trivia.json
  if (want(2)) {
    const { ctx, page } = await openNight(browser, w, h, { route: p => p.route(/\/trivia\.json(\?|$)/, r => r.abort()) });
    try {
      const slot = await spawn(page, 'xiaoyu', 'c-citypop'); await sleep(500);
      const seg = await segOf(page, slot);
      const reg = await C(page, () => window.__lab.crowd.regulars());
      const H = [].concat(CT.chat.find(l => l.id === 'xiaoyu-hello-01').text);
      record('T2 trivia.json 載不到', size, JSON.stringify(seg.map(x => x.text)) === JSON.stringify(H) && !seg.some(x => x.quote || x.hold) && !(reg.tv && reg.tv.first) && !errs(page).length,
        `${seg.map(x => x.text).join('｜')}；存檔 tv ${JSON.stringify(reg.tv || null)}；錯誤 ${errs(page).length}`);
    } catch (e) { record('T2 trivia.json 載不到', size, false, 'error ' + e.message); }
    await ctx.close();
  }

  // 3 一趟裡的頻率、不重複（3＝v8 開、3b＝v8 關）
  for (const v8 of [true, false]) {
    const T3 = v8 ? 'T3 頻率、不重複（v8 開）' : 'T3b 頻率、不重複（v8 關）';
    if (!want(v8 ? 3 : '3b')) continue;
    const CF = v8 ? Object.assign({}, CT.trivia, CT.v8.ask.trivia) : CT.trivia;
    const met = {}; Object.keys(CT.regulars).forEach(id => { met[id] = { talks: 4, againAt: '', seen: {} }; });
    const regs = { v: 1, n: 20, met, seen: { passer: [], owner: {} }, enc: { offered: 0, fought: 0, won: 0, lost: 0 }, tv: { first: true, said: [] } };
    const { ctx, page } = await openNight(browser, w, h, { regulars: regs, noV8: !v8 });
    try {
      const cfg = await C(page, () => window.__lab.crowd.tvCfg());
      const cfgOk = cfg.v8 === v8 && cfg.w === CF.w && cfg.wz === CF.wz && cfg.gap === CF.gap && cfg.maxTrip === CF.maxTrip && cfg.againP === CF.againP;
      const who = Object.keys(CT.regulars), stop = { xiaoyu: 'c-citypop', akai: 'c-rock', datou: 'c-elec', afang: 'c-world', laochen: 'c-classical', zhoujie: 'c-folk' };
      const log = []; let k = 0;
      for (let round = 0; round < 3; round++) for (const id of who) {
        await C(page, () => { window.__lab.crowd.close(); window.__lab.crowd.clear(); }); await sleep(200);
        const slot = await spawn(page, id, stop[id]); await sleep(350);
        const n = 1 + ((k++) % 3);
        for (let j = 0; j < n; j++) { const seg = await segOf(page, slot); log.push({ id, cat: seg[0] && seg[0].cat, q: seg.filter(x => x.quote && x.hold).map(x => x.text), hold: seg[0] && seg[0].hold, lore: seg.some(x => x.quote && !x.hold) }); }   // 周姐的藝人介紹摘句也是 quote 泡（沒舉唱片），不算冷知識
      }
      const reg = await C(page, () => window.__lab.crowd.regulars());
      const tv = log.map((x, i) => [i, x]).filter(([, x]) => x.q.length);
      const gaps = tv.slice(1).map(([i], j) => i - tv[j][0]);
      const okText = tv.every(([, x]) => (TV.c[x.hold] || []).some(it => JSON.stringify(it.t) === JSON.stringify(x.q)));
      const said = reg.tv.said;
      const ok = cfgOk && log.length >= 24 && tv.length >= 1 && tv.length <= CF.maxTrip && gaps.every(g => g >= CF.gap + 1) && okText && new Set(said).size === said.length && said.length === tv.length && !errs(page).length;
      record(T3, size, ok, `數字 ${JSON.stringify(cfg)}（要 ${JSON.stringify({ w: CF.w, wz: CF.wz, gap: CF.gap, maxTrip: CF.maxTrip, againP: CF.againP })}）；${log.length} 段裡冷知識 ${tv.length} 段（第 ${tv.map(([i]) => i + 1).join('、')} 段；間隔 ${JSON.stringify(gaps)}）；講的 ${JSON.stringify(tv.map(([, x]) => x.id + ':' + x.hold))}；said ${JSON.stringify(said)}；錯誤 ${errs(page).length}`);
    } catch (e) { record(T3, size, false, 'error ' + e.message); }
    await ctx.close();
  }

  // 4 ?trivia=0
  if (want(4)) {
    const { ctx, page } = await openNight(browser, w, h, { q: '&trivia=0' });
    try {
      const slot = await spawn(page, 'xiaoyu', 'c-citypop'); await sleep(500);
      const seg = await segOf(page, slot);
      await sleep(400);
      const req = await C(page, () => performance.getEntriesByType('resource').filter(e => /trivia\.json/.test(e.name)).length);
      const reg = await C(page, () => window.__lab.crowd.regulars());
      const H = [].concat(CT.chat.find(l => l.id === 'xiaoyu-hello-01').text);
      record('T4 ?trivia=0', size, req === 0 && JSON.stringify(seg.map(x => x.text)) === JSON.stringify(H) && !('tv' in reg) && !errs(page).length, `抓 trivia.json ${req} 次；${seg.map(x => x.text).join('｜')}；存檔有 tv ${'tv' in reg}；錯誤 ${errs(page).length}`);
    } catch (e) { record('T4 ?trivia=0', size, false, 'error ' + e.message); }
    await ctx.close();
  }

  // 5 試玩面板
  if (want(5)) {
    const press = async (page, t) => { await C(page, () => { const c = document.querySelector('.lb-try-chip'); if (c) c.click(); }); await sleep(300); return C(page, t => { const b = document.querySelector('.lb-try [data-t="' + t + '"]'); if (!b) return false; b.click(); return true; }, t); };
    // 等到有人在講（試玩鈕自己點他）→ 一段的每一泡
    const talkSeg = async page => {
      const t0 = Date.now(); let s = null;
      while (Date.now() - t0 < 30000) { try { s = await C(page, () => { const L = window.__lab; return L && L.screen && L.screen() === 'night' ? L.crowd.talk() : null; }); } catch (_) { s = null; } if (s && !s.pending && s.text && s.who !== 'owner') break; s = null; await sleep(300); }
      const out = [];
      for (let g = 0; g < 8 && s; g++) { out.push({ who: s.who, text: s.text, quote: !!s.quote, src: s.src || null, hold: s.hold || null, cat: s.cat }); if (!s.more) break; await C(page, () => window.__lab.crowd.next()); await sleep(150); s = await C(page, () => window.__lab.crowd.talk()); }
      try { await C(page, () => window.__lab.crowd.close()); } catch (_) {}
      await sleep(400);
      return out;
    };
    const qOk = seg => { const q = seg.filter(x => x.quote), id = seg[0] && seg[0].hold; return !!id && q.length >= 1 && (TV.c[id] || []).some(it => JSON.stringify(it.t) === JSON.stringify(q.map(x => x.text))) && q.every(x => x.src && x.src.startsWith('《')); };
    // 熟客講冷知識（乾淨存檔 → 連按換下一位）
    {
      const { ctx, page } = await newPage(browser, w, h);
      try {
        await page.goto(Q('&fast=1&crowd=1&try=1'), { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.lb-try-chip', { timeout: 15000 }); await sleep(900);
        const b1 = await press(page, 'tv'); const s1 = await talkSeg(page);
        const b2 = await press(page, 'tv'); const s2 = await talkSeg(page);
        await shot(page, `t5-try-${size}.png`);
        record('T5 試玩 熟客講冷知識', size, b1 && b2 && qOk(s1) && qOk(s2) && s1[0].who === 'xiaoyu' && s2[0].who === 'akai' && !errs(page).length,
          `第一下 ${JSON.stringify(s1.map(x => x.who + ':' + x.text))}；連按 ${JSON.stringify(s2.map(x => x.who + ':' + x.text))}；錯誤 ${errs(page).length}` + (errs(page).length ? ' ' + errs(page).slice(0, 2).join(' | ') : ''));
      } catch (e) { record('T5 試玩 熟客講冷知識', size, false, 'error ' + e.message); }
      await ctx.close();
    }
    // 三種來源（連按三次）
    {
      const { ctx, page } = await newPage(browser, w, h);
      try {
        await page.goto(Q('&fast=1&crowd=1&try=1'), { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.lb-try-chip', { timeout: 15000 }); await sleep(900);
        const segs = [];
        for (let k = 0; k < 3; k++) { await press(page, 'tvSrc'); segs.push(await talkSeg(page)); }
        const info = await C(page, () => { const r = window.__lab.save.run, C0 = window.DipLabContent; return { ace: window.__lab.aceId ? window.__lab.aceId() : C0.aces[r.ace], bins: r.shop.bins }; });
        const [a, b, c] = segs, inBin = id => Object.values(info.bins).some(x => Array.isArray(x) && x.includes(id));
        const ownOk = c && c[0] && c[0].hold && (() => { const cd = CT.cards[c[0].hold], R = CT.regulars[c[0].who]; return cd && ((R.likes || []).map(s => s.replace(/^c-/, '')).includes(cd.bin) || R.enc.deck.includes(c[0].hold)); })();
        record('T5 試玩 三種來源', size, qOk(a) && qOk(b) && qOk(c) && a[0].hold === info.ace && inBin(b[0].hold) && ownOk && !errs(page).length,
          `包包 ${a[0] && a[0].who}:${a[0] && a[0].hold}（王牌 ${info.ace}）；架上 ${b[0] && b[0].who}:${b[0] && b[0].hold}（在箱子裡 ${b[0] && inBin(b[0].hold)}）；他帶的 ${c[0] && c[0].who}:${c[0] && c[0].hold}（他口味 ${ownOk}）；錯誤 ${errs(page).length}`);
      } catch (e) { record('T5 試玩 三種來源', size, false, 'error ' + e.message); }
      await ctx.close();
    }
    // 第一次見面保證（在已經聊過的存檔上按：小魚又是第一次）
    {
      const { ctx, page } = await newPage(browser, w, h);
      try {
        await page.goto(Q('&fast=1&crowd=1&try=1'), { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.lb-try-chip', { timeout: 15000 }); await sleep(900);
        await press(page, 'tv'); await talkSeg(page);
        await press(page, 'tvFirst'); const s = await talkSeg(page);
        const ace = await C(page, () => window.__lab.aceId ? window.__lab.aceId() : window.DipLabContent.aces[window.__lab.save.run.ace]);
        const hello0 = [].concat(CT.chat.find(l => l.id === 'xiaoyu-hello-01').text)[0];
        record('T5 試玩 第一次見面保證', size, s[0] && s[0].who === 'xiaoyu' && s[0].text === hello0 && s[0].cat === 'hello' && qOk(s) && s[0].hold === ace && !errs(page).length,
          `${JSON.stringify(s.map(x => x.text))}（舉 ${s[0] && s[0].hold}、王牌 ${ace}）；錯誤 ${errs(page).length}`);
      } catch (e) { record('T5 試玩 第一次見面保證', size, false, 'error ' + e.message); }
      await ctx.close();
    }
  }
}

const browser = await launch();
const sizes = process.env.LAB_SIZES ? SIZES : [[390, 664], [375, 548]];
for (const [w, h] of sizes) await runSize(browser, w, h);
await browser.close();
const bad = results.filter(r => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} 過；截圖 ${SHOTS}`);
process.exit(bad.length ? 1 : 0);

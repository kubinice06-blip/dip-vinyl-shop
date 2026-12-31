// game-lab/tests/e2e-plant.mjs：v9 盆栽養成（dev/v9/SPEC.md §4；施工筆記 dev/v9/build/NOTES-PLANT.md）的端對端測試。真觸控；四個驗收尺寸。
//   需要靜態伺服器（repo 根）：python3 -m http.server 8765
//   node game-lab/tests/e2e-plant.mjs
//   環境變數（見 e2e-lib.mjs）：LAB_URL 或 LAB_BASE、LAB_SIZES（預設四個驗收尺寸）；
//     PLANT_PARTS＝只跑哪幾段（逗號分隔；預設 A,B,D,X,O,R,S,T,H,V,W,E）；PLANT_SHOTS＝資料夾：存截圖（deviceScaleFactor 2）；
//     PLANT_BASE_REV＝改版前的提交（預設自己找：HEAD 往回第一個 content.js 還沒有 C.v9.plant 的）；PLANT_HEAD＝改版前那一份已經開好的伺服器；
//     PLANT_HEAD_DIR＝改版前那一份解到哪個資料夾
//
// 每個尺寸：
//   A（加速；全新的人從這一趟第 1 位開始）
//   P1  第 1 位還沒開：標題、來客畫面都點不到（熱點清單裡只有擋點擊的那一塊）、畫法＝原本的、點下去什麼都不發生、存檔還沒有 plant 這個鍵
//   P2  對決、領獎畫面點不到；第 1 位打完：記了是哪一位（at）、聽了幾手，土乾的所以不長
//   P3  送走第 1 位之後水滴浮出來（還沒澆過＝大的）、熱點是兩塊小的（盆與葉、水滴）；重新整理後標題畫面點不到、沒有水滴，再進來水滴還在
//   P4  真觸控點水滴＝澆水：水夠 3 位、存檔馬上寫；特寫小卡在盆栽左邊、不出舞台、不蓋底部面板、整數倍放大、pixelated、不擋點擊、字 ≥12；
//       老闆講那一句（一輩子一次）；這一趟（錢、聲望、包包…）一個字都沒變
//   P5  自己點開的小卡：5 秒還在、點在卡上只收小卡（不穿到後面）；長大自己跳出來的那張照舊約 2.5 秒自己收（P8）
//   P6  土濕的時候點：小卡再跳、不多澆、沒有水滴熱點
//   P7  不搶別人的點擊：每個熱點自己的點點下去都是自己；櫃檯下緣與水滴之間那幾格（兩邊都在容錯半徑內）＝櫃檯；
//       結帳的客人站在櫃檯前：水滴讓到右牆邊、點他＝他、點他身上熱點下面那一段＝他；「下一位」那顆不在舞台上（最上層是它自己）
//   P8  一位只算一次：輸了請老闆說情再打（同一位兩場）只長一格、只耗一格水、只聽第一場；開了以後對決、領獎也點不到、畫的還是舊樣子；
//       長大等回到來客畫面才換、吐司只出一次
//   P9  再送走一位：同一階多一片葉、不出吐司；花苞的顏色＝那一位你出最多的屬性（一樣多照經典、冷門、硬蕊），小卡上五個色塊亮第一格
//   B（不加速＝真人的速度）
//   P10 標題（已經開了的人）點不到；澆水的演出：壺出現、葉子點、0.8 秒土變深、演完頭上三顆水珠、小卡全程在；老闆那一句等水澆完才講；
//       （修正 1）第 2 位客人等點的那一句在畫面上的時候，小卡一格都不蓋到它
//   P11 澆水中按「下一位」照常進對決（不擋），水照樣澆了、小卡收掉
//   P12 長大等回到來客畫面才演：領獎畫面還是舊樣子、沒有吐司 → 來客畫面先舊樣子 → 特寫（舊）→ 白閃 → 新樣子 → 吐司（等前面的吐司收了才出、不蓋小卡）→ 小卡自己收；「下一位」全程點得到
//   P12b 排好要演、還沒演就按「下一位」：留到下一次（對決、領獎畫舊樣子、不出吐司）→ 下一次回來客畫面一進來就演（≤1.5 秒換樣子）；連著第二次沒演到＝直接換成新樣子（不出聲、不出吐司）
//   P30 （修正 M1）澆水演到一半再點盆：不換成「抖一下」、水珠照出、小卡全程在；長大換了樣子冒亮點時點一下：亮點照冒、不抖
//   D   P13 序章不算：序章那一場打完，at 空的、一手都沒聽、點不到、存檔沒有 plant 這個鍵
//   X   P14 開關關掉（?v9=0）＝改版前的畫面：畫布逐像素相同（店裡的人、路人先收掉；遠端圖片擋掉，兩邊都畫色塊）、熱點清單相同；
//           對照組（開著）＝有差，而且只差在盆栽那一塊
//   O   P15 開關關掉：點不到、沒有小卡；打完一位存檔沒有 plant 這個鍵；存檔裡原本就有的 plant 一個字都不動
//   R   P16 減少動態（只跑第一個尺寸）：澆水不落水滴、葉子不點；長大不閃白；分株直接換（不一朵一朵點、不閃）
//   S（加速；分株 P11 簡化版）
//   P18 五朵全開：沒有水滴、只剩盆那一塊熱點；真點它＝小卡（多一行「開過的花」三格，都還沒亮）＋分株確認單（標題、兩行字、兩顆鈕；整張在畫面裡、照切磋邀請那一張蓋在底部面板上、不蓋小卡與盆、裡面不捲、字 ≥12、鈕與 ✕ ≥44）
//   P19 「先留著」、✕＝收掉，存檔一個字都沒變；開完花之後打完一位：不長、不耗水、不出盆栽的吐司
//   P20 真點「分株」：小盆回到小芽（乾的、水滴再出來）、分株 1 次、「開過的花」亮那一色、窗邊那盆＝原來那五朵（顏色照每一朵；畫布上五個花心都畫出來、最上面那一列 y 40 也在＝外框有重量）；
//       老闆講那一句一次；這一趟一個字都沒變；再澆＝水還是夠 3 位（不換大壺）；重新整理後窗邊的花還在、標題畫面也在
//   T（不加速）
//   P21 分株的演出：前 0.5 秒還是開花的那一盆 → 換成小芽（特寫白閃）、窗邊的花一朵一朵點出來、冒亮點 → 演完水滴出來；小卡全程在、演完留到點掉；老闆那一句按下去就講（不等點的泡泡），演出中沒有別的老闆話插進來；「下一位」全程點得到
//   H（不加速；老闆提醒澆水 P6）
//   P22 出水滴的那一位還沒送走＝不提醒；送走 1 位還沒澆 → 下一次來客畫面老闆講那一句（舞台上的泡泡）、存檔記著；泡泡不擋：「下一位」點得到、水滴照樣點得到（點了＝澆水、泡泡收掉）；
//       之後再乾、再進來客畫面＝不再講（一輩子一次）
//   V（加速；記帳的邊界）
//   P23 舊存檔（打過別趟、沒有 plant 鍵）：第 1 位的來客畫面就有水滴、階段 1；還沒澆＝存檔還是沒有 plant 鍵
//   P24 教學那一場不算：全新的人走序章、選「看向老闆」那條路（教學只在序章那一場），打到一半結算（run.tut 還是 true）：at 空的、一手都沒聽、存檔沒有 plant 這個鍵
//   P25 打完那一刻（領獎畫面）重新整理：回來不重算
//   P26 對決中點盆栽那一塊：直接點中盆身＝誰都不是（不吸到別的熱點）、沒有小卡、沒有面板、沒有規則卡與暫停選單（.lb-modal）、沒出牌；重看教學、試玩的測試對決打完都不算
//   W（加速；?crowd=1&enc=force）
//   P29 跟熟客切磋那一盤不算：土是濕的，打完回來客畫面 at、聽了幾手、水、格數一個都沒變
//   E（加速；一條龍）
//   P27 全新的人從這一趟第 1 位開始：送走第 1 位 → 水滴 → 澆水 → 真的打三位（長高、多一片葉、換大盆）→ 水用完、水滴再出來 →（存檔跳到差一朵全開）→ 澆水、記一位＝五朵全開 →
//       點它、分株 → 小芽、窗邊開花 → 澆水、再記一位＝新的一盆長高（分株次數、窗邊的花不變）；整段老闆沒提醒過澆水（都有澆）
//   P28 遊戲寫過的 localStorage 鍵都在白名單裡
//   P17 每一步 #app 與頁面不捲動；主控台 0 錯誤、本機檔案 0 個 404
// 每一項印 PASS／FAIL；任何 FAIL → exit 1。
import fs from 'fs';
import path from 'path';
import { execFileSync, spawn } from 'child_process';
import { launch, newPage as newPage0, openTitle, Q, SIZES, SEED, record, results, sleep, seedRun, jsClick, waitScreen, tapHot, tapAt, tapReady, retryDuel, tapSay, noScroll, scrollOk,
  duelReady, resolveHands, passLoot, prologueToDuel, clearStall, ALLOWED_LS } from './e2e-lib.mjs';
// 合進對決線（2026-12-14）：對決線的 e2e-lib 開頁預設補 &v9=0（LAB_V9；既有的 e2e 照「沒有 v9」的畫面寫），那會連盆栽、天賦一起關掉。
//   這一支是照「網址不帶 v9＝照 content」寫的（預覽分支的 e2e-lib 沒有這個預設），所以開頁預設 v9 '1'（＝不補網址）；個別測項自己給 opts.v9 或網址寫 &v9= 的照舊
// v162：盆栽搬到店裡下半間（沙發旁邊），只有現在的來客畫面照得到。這一支照舊的來客畫面寫（驗澆水、長大、開花、分株那一套規則），所以把小盆放回舊位置、拿掉後來擺的東西；
//   新位置真點、澆水、特寫小卡、分株確認單在 e2e-v21.mjs 第 7 項
const OLD_SHOP = (() => { const L = JSON.parse(fs.readFileSync(new URL('../shops/dip.json', import.meta.url), 'utf8')); L.props = L.props.filter(o => !/^x21/.test(o.type)); const p = L.props.find(o => o.id === 'plant'); p.x = 276; p.y = 258; return JSON.stringify(L); })();
const newPage = async (browser, w, h, opts) => { const r = await newPage0(browser, w, h, Object.assign({ v9: '1' }, opts || {})); if (!(opts && opts.head)) await r.ctx.route(/shops\/dip\.json/, (q, req) => /head|89\d\d\/head/.test(req.url()) ? q.continue() : q.fulfill({ contentType: 'application/json', body: OLD_SHOP })); return r; };

const PARTS = new Set((process.env.PLANT_PARTS || 'A,B,D,X,O,R,S,T,H,V,W,E').split(',').filter(Boolean));
const SHOTS = process.env.PLANT_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const shot = async (page, name, size) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `plant-${name}-${size}.png`) }).catch(() => {}); };
const C = (page, f, a) => page.evaluate(f, a);
const J = x => JSON.stringify(x);
const errsOf = page => page._errors.concat(page._badLocal);
const POT = [276, 248];                                   // 那一小盆的盆身（美術格）
const QOFF = Q('&fast=1&v9=0');

// ---- 頁面裡的小工具 ----------------------------------------------------------------
// 盆栽現在的樣子：開關、存檔那一塊（複本）、舞台現在畫的、小卡在不在、在演什麼
const PL = page => C(page, () => { const L = window.__lab.plant, p = L.save(); return { on: L.on(), p: p ? JSON.parse(JSON.stringify(p)) : null, now: L.now(), pop: !!L.pop(), fx: L.fx(), dom: document.querySelectorAll('.pl-pop').length }; });
// 盆栽的熱點（點得到的）與擋點擊的那一塊
const hotsOf = page => C(page, () => { const st = window.__lab.stage; return { hots: st.hotspots().filter(h => h.action === 'plant').map(h => ({ id: h.id, rect: h.rect.map(Math.round) })),
  occ: st.shop.hotList().filter(h => /plant/.test(String(h.id))).map(h => h.id + (h.occluder ? ':occ' : '')) }; });
const lsSave = page => C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1') || '{}'); return { has: 'plant' in s, plant: s.plant == null ? null : s.plant, raw: s.plant == null ? '' : JSON.stringify(s.plant) }; });
// 美術格 → 頁面座標；最上層是不是舞台的畫布
const artPt = (page, x, y) => C(page, ([x, y]) => { const st = window.__lab.stage, hb = st.host.getBoundingClientRect(), c = st.cssOf(x, y), X = hb.left + c.x, Y = hb.top + c.y;
  const e = X >= 0 && Y >= 0 && X < innerWidth && Y < innerHeight ? document.elementFromPoint(X, Y) : null; return { x: X, y: Y, canvas: !!e && e === st.shop.canvas }; }, [x, y]);
// 真觸控點美術格那一點（畫布被蓋住、在畫面外＝不點，回 false）
async function tapArt(page, x, y) { const p = await artPt(page, x, y); if (!p.canvas) return false; await page.touchscreen.tap(p.x, p.y); return true; }
// 記下舞台上說的話與吐司（照常講、照常出）
const watch = page => C(page, () => {
  const st = window.__lab.stage; window.__plSaid = window.__plSaid || []; window.__plToast = window.__plToast || [];
  if (st && !st.__plSay) { const o = st.say; st.say = function (id, t) { const el = o.apply(this, arguments); if (t) window.__plSaid.push({ id, t: String(t), at: Date.now(), cls: el && el.className ? String(el.className) : '' }); return el; }; st.__plSay = true; }
  if (!window.__plMo) {
    window.__plMo = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return;
      (n.classList && n.classList.contains('lb-toast') ? [n] : []).concat([...n.querySelectorAll('.lb-toast')]).forEach(e => window.__plToast.push({ at: Date.now(), tx: e.textContent })); })));
    window.__plMo.observe(document.body, { childList: true, subtree: true });
  }
});
const toastsOf = page => C(page, () => (window.__plToast || []).map(x => x.tx));
const saidOf = page => C(page, () => (window.__plSaid || []).slice());
// 只記不做的點擊紀錄（P7：點下去是誰；不真的開櫃檯、不真的聊天）
const recOn = page => C(page, () => { const st = window.__lab.stage; window.__plTaps = []; if (!st.__plOrig) st.__plOrig = st.onAction; st.onAction = (a, hot) => { window.__plTaps.push(hot ? hot.id : null); }; });
const recOff = page => C(page, () => { const st = window.__lab.stage; if (st.__plOrig) { st.onAction = st.__plOrig; st.__plOrig = null; } });
const recClear = page => C(page, () => { window.__plTaps = []; });
// 玩家自己點開的那張小卡留到點掉（最久 stayMs）：等演完，直接收掉（要驗「怎麼收」的在 P5）
const closePop = async page => { await page.waitForFunction(() => window.__lab.plant.fx() === null, null, { timeout: 6000 }).catch(() => {}); await C(page, () => { window.__lab.plant.close(); }); };
const recGet = async page => { await sleep(80); return C(page, () => window.__plTaps.slice()); };
// 這一場到現在你出了幾手、各出了幾次、最多的是哪一色（一樣多照經典、冷門、硬蕊取前面的）：測試自己算，不經過 plant-core
const handsOf = page => C(page, () => { const d = window.__lab.rawDuel(), n = { c: 0, o: 0, h: 0 }; ((d && d.log) || []).forEach(l => { if (l && n[l.pAttr] != null) n[l.pAttr]++; });
  let main = null; ['c', 'o', 'h'].forEach(a => { if (n[a] > 0 && (main == null || n[a] > n[main])) main = a; }); return { n: n.c + n.o + n.h, by: n, main }; });
// 特寫小卡量一遍
const cardInfo = page => C(page, () => {
  const e = window.__lab.plant.pop(); if (!e) return null;
  const st = window.__lab.stage, hb = st.host.getBoundingClientRect(), r = e.getBoundingClientRect(), cv = e.querySelector('.pl-cv'), cr = cv.getBoundingClientRect(), pn = document.getElementById('panel'), pb = pn ? pn.getBoundingClientRect() : null;
  const fonts = [...e.querySelectorAll('.pl-t, .pl-t i, .pl-row, .pl-row span')].filter(x => x.textContent.trim()).map(x => parseFloat(getComputedStyle(x).fontSize));
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let ink = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) ink++;
  const mid = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), pot = st.cssOf(268, 236);
  return { on: e.classList.contains('on'), rect: [r.left, r.top, r.right, r.bottom].map(Math.round), host: [hb.left, hb.top, hb.right, hb.bottom].map(Math.round), panelTop: pb && pb.height > 0 ? Math.round(pb.top) : null,
    cv: [cv.width, cv.height], cvCss: [Math.round(cr.width), Math.round(cr.height)], k3: e.classList.contains('k3'), render: getComputedStyle(cv).imageRendering, pe: getComputedStyle(e).pointerEvents,
    minFont: fonts.length ? Math.min.apply(null, fonts) : 0, ink, blocks: !!(mid && e.contains(mid)), potLeft: Math.round(hb.left + pot.x), z: getComputedStyle(e).zIndex,
    text: [...e.querySelectorAll('.pl-t, .pl-row:not(.pl-lg):not(.pl-gotn)')].map(x => x.textContent.trim()).filter(Boolean), sw: [...e.querySelectorAll('.pl-row:not(.pl-got) .pl-sw u')].map(u => u.className),
    // 修正 2、3：色塊底下的屬性名牌（lg＝[[屬性, 字, 底色]…]）、「開過的花」三個名牌（got 照原本的寫法：開過的＝'<屬性> open'、沒開過＝'no'；gotTx＝三個字；gotSr＝讀屏念得到的）
    lg: [...e.querySelectorAll('.pl-lg .pl-nm')].map(x => [(x.className.match(/\b([coh])\b/) || [])[1] || '', x.textContent, getComputedStyle(x).backgroundColor]),
    got: [...e.querySelectorAll('.pl-gotn .pl-nm')].map(x => { const a = (x.className.match(/\b([coh])\b/) || [])[1]; return a && /\bon\b/.test(x.className) ? a + ' open' : 'no'; }),
    gotTx: [...e.querySelectorAll('.pl-gotn .pl-nm')].map(x => x.textContent), gotSr: [...e.querySelectorAll('.pl-gotn .pl-nm:not([aria-hidden=true])')].map(x => x.textContent),
    nmFont: Math.min(99, ...[...e.querySelectorAll('.pl-nm')].map(x => parseFloat(getComputedStyle(x).fontSize))) };
});
const ZH = { c: '經典', o: '冷門', h: '硬蕊' };
// 屬性名牌：照經典、冷門、硬蕊的順序，這一盆有的顏色各一個、字是全名、底色跟色塊同一色
const lgWant = cols => ['c', 'o', 'h'].filter(a => cols.includes(a)).map(a => [a, ZH[a]]);
const lgOk = (c, cols) => !!c && J(c.lg.map(x => [x[0], x[1]])) === J(lgWant(cols)) && new Set(c.lg.map(x => x[2])).size === c.lg.length && c.nmFont >= 12;
// 小卡的位置、畫法對不對（k＝這個尺寸每格要幾點；null＝3 或 4 都收）
function cardOk(c, k) {
  if (!c || !c.on) return '沒有小卡';
  const bad = [];
  const wantCv = k ? [28 * k, 34 * k] : null;
  if (wantCv ? (c.cv[0] !== wantCv[0] || c.cv[1] !== wantCv[1]) : !((c.cv[0] === 84 && c.cv[1] === 102) || (c.cv[0] === 112 && c.cv[1] === 136))) bad.push('特寫畫布 ' + c.cv.join('×'));
  if (c.cvCss[0] !== c.cv[0] || c.cvCss[1] !== c.cv[1]) bad.push('特寫不是 1:1（' + c.cvCss.join('×') + '）');
  if (c.render !== 'pixelated') bad.push('image-rendering ' + c.render);
  if (c.pe !== 'none' || c.blocks) bad.push('擋點擊');
  if (!(c.minFont >= 12) || !(c.nmFont >= 12)) bad.push('字 ' + c.minFont + '／名牌 ' + c.nmFont);
  if (!(c.ink > 40)) bad.push('特寫是空的');
  if (c.rect[0] < c.host[0] || c.rect[2] > c.host[2] || c.rect[1] < c.host[1]) bad.push('出舞台 ' + J(c.rect));
  if (c.rect[3] > (c.panelTop != null ? Math.min(c.panelTop, c.host[3]) : c.host[3]) + 1) bad.push('蓋到底部面板 ' + c.rect[3] + '>' + c.panelTop);
  if (c.rect[2] > c.potLeft) bad.push('蓋到盆栽 ' + c.rect[2] + '>' + c.potLeft);
  return bad.join('、');
}
// 回到來客畫面、下一步是開打（有攤位就照預設收攤）
// 老闆的泡泡出來了就用手指點掉（keep＝要留著量的那一句不點）；ms 內沒出來＝這一位他沒有話要講
async function dropOwner(page, keep, ms) {
  const at = () => C(page, k => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => getComputedStyle(x).visibility !== 'hidden' && x.getBoundingClientRect().width > 0); if (!e) return null; if (k && e.textContent.includes(k)) return 'keep'; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, e.textContent]; }, keep);
  const t0 = Date.now(); let b = null;
  while (Date.now() - t0 < ms) { b = await at(); if (b) break; if (await C(page, () => !!window.__lab.plant.pop())) return null; await sleep(120); }
  if (!b || b === 'keep') return null;
  await sleep(700); await page.touchscreen.tap(b[0], b[1]); await sleep(150); if (Array.isArray(await at())) { await sleep(500); await page.touchscreen.tap(b[0], b[1]); }
  return b[2];
}
async function nightReady(page) {
  const ok = await waitScreen(page, 'night', 30000);
  for (let g = 0; g < 3; g++) {
    const step = await C(page, () => { const r = window.__lab.run; return r ? window.DipLabEngine.nextStep(r) : null; });
    if (step === 'fight') break;
    await clearStall(page); await sleep(300);
  }
  await page.waitForSelector('.lb-night [data-a=go]', { timeout: 8000 }).catch(() => {});
  return ok;
}
const GO = '.lb-night [data-a=go]';
const fillN = (s, n) => String(s || '').replace('{n}', n);
// ---- 第二段（分株、提醒）用的小工具 ------------------------------------------------
const REMOTE = /^https?:\/\/(?!localhost[:/]|127\.0\.0\.1[:/])/;      // 遠端的圖擋掉（店裡改畫色塊）：畫布才讀得出來
const ASK = '.lb-sheet.float.plsplit';
const BLOOM = { st: 5, g: 0, w: 0, buds: ['o', 'o', 'c', 'o', 'h'], col: 'o', wn: 5, said: true, hint: true };   // 五朵全開（冷門三朵、經典一朵、硬蕊一朵）
// 分株確認單量一遍：字、鈕、在不在畫面裡、蓋到什麼
const askInfo = page => C(page, ASK => {
  const s = document.querySelector(ASK); if (!s) return null;
  const R = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }, hit = (a, b) => !!a && !!b && !(a[2] <= b[0] || a[0] >= b[2] || a[3] <= b[1] || a[1] >= b[3]);
  const r = R(s), st = window.__lab.stage, hb = st.host.getBoundingClientRect(), pop = window.__lab.plant.pop(), pr = pop ? R(pop) : null, pot = st.cssOf(276, 240), px = hb.left + pot.x, py = hb.top + pot.y;
  const fonts = [...s.querySelectorAll('h3, p, button')].filter(x => x.textContent.trim()).map(x => parseFloat(getComputedStyle(x).fontSize));
  const btn = {}; [...s.querySelectorAll('button[data-a]')].forEach(b => { const q = b.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
    btn[b.getAttribute('data-a')] = { tx: b.textContent.trim(), w: Math.round(q.width), h: Math.round(q.height), in: q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight, top: !!e && (e === b || b.contains(e)) }; });
  return { rect: r, vw: innerWidth, vh: innerHeight, title: ((s.querySelector('h3') || {}).textContent || '').trim(), body: [...s.querySelectorAll('.pl-ask p')].map(p => p.textContent.trim()), btn, minFont: fonts.length ? Math.min.apply(null, fonts) : 0,
    inView: r[0] >= 0 && r[1] >= 0 && r[2] <= innerWidth && r[3] <= innerHeight, hitsPop: hit(r, pr), hitsPot: px >= r[0] && px <= r[2] && py >= r[1] && py <= r[3], scroll: s.scrollHeight - s.clientHeight };
}, ASK);
// 窗邊那一大盆的五朵：畫布上每一朵花心那一格、最上面那一列（美術格 y 40；原本的葉子頂在 y 41，花比它高一列）、再上面一列的顏色；看不看得到（在舞台裡、最上層是畫布）
//   店裡的光會染色，所以不比色碼：花心＝偏黃（紅綠都高、藍低）、花瓣＝照那一朵的屬性（經典偏藍、冷門偏紫、硬蕊偏紅），跟還沒開花時同一格比
// v166：對戰區搬到店最下面，舊版來客畫面（沒有收起來的那一條）看的是下半間 → 量窗邊之前先把鏡頭移到最上面，量完移回來
const winPix = async page => {
  const v0 = await C(page, () => { const s = window.__lab.stage.shop, v = s.view(); s.setView({ y: 0, h: v.h, dev: v.dev }); return { y: v.y, h: v.h, dev: v.dev }; }); await sleep(250);
  const r = await winPix0(page); await C(page, v => { window.__lab.stage.shop.setView(v); }, v0); await sleep(120); return r;
};
const winPix0 = page => C(page, () => {
  const st = window.__lab.stage, cv = st.shop.canvas, hb = st.host.getBoundingClientRect(), cb = cv.getBoundingClientRect(), k = cv.width / cb.width, T = window.DipPropsO.plant.PLANT.BIG_TIPS;
  let g = null; try { g = cv.getContext('2d'); g.getImageData(0, 0, 1, 1); } catch (_) { g = null; }
  const at = (x, y) => { const a = st.cssOf(x + 0.5, y + 0.5), X = hb.left + a.x, Y = hb.top + a.y, e = X >= 0 && Y >= 0 && X < innerWidth && Y < innerHeight ? document.elementFromPoint(X, Y) : null;
    // 畫布上那一格：照店景自己的換算（view：鏡頭 x／y、每格幾個裝置像素）取那一格正中間的裝置像素，不經過 CSS 位置換算（鏡頭拉遠、兩側留邊時差一個像素就讀到邊上混色的那一點）；
    //   每格 ≥2 個裝置像素（dpr 2）時，正中間那一點一定整個落在這一格裡
    const V = st.shop.view(), px = Math.floor((x + 0.5 - (V.x || 0)) * V.dev), py = Math.floor((y + 0.5 - V.y) * V.dev); let c = null;
    if (g && px >= 0 && py >= 0 && px < cv.width && py < cv.height) { const d = g.getImageData(px, py, 1, 1).data; c = [d[0], d[1], d[2]]; }
    return { c, vis: !!e && e === cv && Y >= hb.top && Y < hb.bottom && X >= hb.left && X < hb.right }; };
  return { read: !!g, cores: T.map(t => at(270 + t[0], 93 + t[1])), petals: T.map(t => at(270 + t[0], 93 + t[1] - 2)), top: at(269, 40), above: at(269, 39) };
});
const isCore = c => !!c && c[0] > 180 && c[1] > 150 && c[2] < 170 && c[0] - c[2] > 60;                                  // 花心：偏黃
const isPetal = (c, a) => !!c && (a === 'c' ? c[2] > c[0] + 40 && c[2] > 140 : a === 'o' ? c[2] > c[1] + 30 && c[0] > c[1] + 15 && c[2] > 140 : c[0] > c[1] + 80 && c[0] > c[2] + 60);   // 經典藍、冷門紫、硬蕊紅
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
// 一位：按「下一位」→ 對決（引擎算幾手、強制贏）→ 領獎 → 回來客畫面
async function playGuest(page, hands) {
  const went = await tapReady(page, GO, 8000), dr = await duelReady(page, 30000); await sleep(300);
  await resolveHands(page, hands || 2); const hd = await handsOf(page);
  await C(page, () => window.__lab.forceWin()); const rw = await waitScreen(page, 'reward', 20000); await sleep(500);
  await passLoot(page); const nt = await nightReady(page); await sleep(900);
  return { ok: went && dr && rw && nt, hands: hd };
}
const saidN = async (page, t) => (await saidOf(page)).filter(x => x.id === 'o' && x.t === t).length;

// ---- A：加速；全新的人從這一趟第 1 位開始 ---------------------------------------------
async function partA(browser, w, h, size, sink) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: SHOTS ? 2 : 1 });
  const chk = async tag => { const s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push(`${tag} ${J(s)}`); };
  const wantK = { '390x664': 4, '375x548': 3, '430x932': 4, '360x640': 4 }[size] || null;
  try {
    await openTitle(page, Q()); await seedRun(page, { idx: 0, money: 600 }); await openTitle(page, Q());
    const K = await C(page, () => JSON.parse(JSON.stringify(window.DipLabContent.v9.plant))), U = K.ui, PT = Object.keys(U.toast).map(k => U.toast[k]);
    const plantToasts = async () => (await toastsOf(page)).filter(t => PT.some(x => t.includes(x)));

    // ---------------- P1：第 1 位還沒開 ----------------
    try {
      const t0 = await hotsOf(page), n0 = await PL(page);
      await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1000); await watch(page);
      const h1 = await hotsOf(page), n1 = await PL(page), tp = await tapArt(page, POT[0], POT[1]); await sleep(350);
      const a1 = await PL(page), l1 = await lsSave(page); await chk('P1');
      const ok = n0.on && n0.now === null && !t0.hots.length && n1.now === null && !h1.hots.length && h1.occ.includes('~plant:occ') && tp && !a1.pop && !a1.dom && a1.p.wn === 0 && a1.p.w === 0 && !l1.has;
      record('P1', size, ok, `開關 ${n0.on}；標題：畫法 ${n0.now === null ? '原本的' : J(n0.now)}、熱點 ${t0.hots.length}；來客（第 1 位）：畫法 ${n1.now === null ? '原本的' : J(n1.now)}、熱點 ${h1.hots.length}、擋點擊 ${J(h1.occ)}；真點盆身 ${tp} → 小卡 ${a1.pop}、澆過 ${a1.p.wn} 次；還沒寫過＝存檔有 plant 鍵 ${l1.has}`);
    } catch (e) { record('P1', size, false, 'exception ' + e.stack); }
    const tag = await C(page, () => { const r = window.__lab.run; return r.seedKey + '#' + r.runNo; });

    // ---------------- P2：對決、領獎點不到；第 1 位打完記帳 ----------------
    let hands1 = { n: 0 };
    try {
      await tapReady(page, GO); const dr = await duelReady(page, 30000); await sleep(400);
      const hd = await hotsOf(page), tpd = await tapArt(page, POT[0], POT[1]); await sleep(300); const ad = await PL(page);
      await resolveHands(page, 2); hands1 = await handsOf(page);
      await C(page, () => window.__lab.forceWin()); const rw = await waitScreen(page, 'reward', 20000); await sleep(700);
      const hr = await hotsOf(page), tpr = await tapArt(page, POT[0], POT[1]); await sleep(300); const ar = await PL(page), l2 = await lsSave(page); await chk('P2');
      const p = ar.p;
      const ok = dr && rw && !hd.hots.length && hd.occ.includes('~plant:occ') && !ad.pop && !hr.hots.length && hr.occ.includes('~plant:occ') && !ar.pop && hands1.n > 0 &&
        p.at === `${tag}#1` && p.w === 0 && p.st === K.start && p.g === 0 && !p.pend && p.seen === 0 && p.heard === hands1.n && p.wn === 0 && J(p.ear) === J(hands1.by) && l2.has && l2.plant.at === p.at;
      record('P2', size, ok, `對決：熱點 ${hd.hots.length}、擋點擊 ${J(hd.occ)}、真點盆身 ${tpd}（畫面外＝沒點）→ 小卡 ${ad.pop}；領獎：熱點 ${hr.hots.length}、真點 ${tpr} → 小卡 ${ar.pop}；` +
        `打完第 1 位：at「${p.at}」（要 ${tag}#1）、水 ${p.w}、階段 ${p.st}／${p.g}、聽了 ${p.heard} 手（這一場 ${hands1.n}：${J(hands1.by)}／記的 ${J(p.ear)}）、看過乾的 ${p.seen}`);
    } catch (e) { record('P2', size, false, 'exception ' + e.stack); }

    // ---------------- P3：送走第 1 位之後水滴浮出來 ----------------
    try {
      await passLoot(page); await nightReady(page); await sleep(900);
      const pos = await C(page, () => window.__lab.run.pos);
      const h3 = await hotsOf(page), n3 = await PL(page); await chk('P3'); await shot(page, 'A-drop', size);
      await openTitle(page, Q()); const ht = await hotsOf(page), nt = await PL(page);
      await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1000); await watch(page);
      const h3b = await hotsOf(page), n3b = await PL(page);
      const pot = h3.hots.find(x => x.id === 'plant'), drop = h3.hots.find(x => x.id === 'plant-drop');
      const small = !!pot && !!drop && pot.rect[2] <= 20 && pot.rect[3] <= 34 && drop.rect[2] === 16 && drop.rect[3] <= 22 && drop.rect[1] + drop.rect[3] <= pot.rect[1] + 2;
      const ok = pos === 2 && !!n3.now && n3.now.st === K.start && n3.now.emote === 'drop' && n3.now.amp === 2 && n3.now.tap === true && h3.hots.length === 2 && small &&
        !ht.hots.length && !!nt.now && nt.now.tap === false && nt.now.emote === null && !!n3b.now && n3b.now.emote === 'drop' && h3b.hots.length === 2;
      record('P3', size, ok, `第 ${pos} 位：${n3.now ? `階段 ${n3.now.st}、頭上 ${n3.now.emote}（大小 ${n3.now.amp}）、點得到 ${n3.now.tap}` : '原本的畫法'}；熱點 ${J(h3.hots)}（兩塊小的 ${small}）；` +
        `重新整理後標題：熱點 ${ht.hots.length}、點得到 ${nt.now && nt.now.tap}、頭上 ${nt.now && nt.now.emote}；再進來：頭上 ${n3b.now && n3b.now.emote}、熱點 ${h3b.hots.length}`);
    } catch (e) { record('P3', size, false, 'exception ' + e.stack); }

    // ---------------- P4：真觸控點水滴＝澆水 ----------------
    let tWater = 0;
    try {
      const run0 = await C(page, () => JSON.stringify(window.__lab.run));
      const tp = await tapHot(page, x => x.id === 'plant-drop'); tWater = Date.now();
      await page.waitForFunction(() => { const p = window.__lab.plant.save(); return !!p && p.w > 0 && !!window.__lab.plant.pop(); }, null, { timeout: 3000 }).catch(() => {});
      await sleep(300);
      const a = await PL(page), c = await cardInfo(page), ls = await lsSave(page), run1 = await C(page, () => JSON.stringify(window.__lab.run)); await chk('P4'); await shot(page, 'A-card', size);
      await page.waitForFunction(t => (window.__plSaid || []).some(x => x.id === 'o' && x.t === t), U.ownerFirst, { timeout: 2500 }).catch(() => {});
      const said = (await saidOf(page)).filter(x => x.id === 'o' && x.t === U.ownerFirst).length, a2 = await PL(page);
      const want = [U.name + U.stages[K.start], fillN(U.left[K.start], K.need[K.start]), fillN(U.water, K.water)];
      const cbad = cardOk(c, wantK), txOk = !!c && J(c.text) === J(want);
      const ok = !!tp && a.p.w === K.water && a.p.wn === 1 && ls.has && ls.plant.w === K.water && ls.plant.wn === 1 && !cbad && txOk && said === 1 && a2.p.said === true && run0 === run1 && a.now.emote !== 'drop';
      record('P4', size, ok, `真點水滴 ${tp ? J([Math.round(tp.x), Math.round(tp.y)]) : '點不到'} → 水 ${a.p.w}、澆過 ${a.p.wn} 次、存檔 ${ls.has ? '水 ' + ls.plant.w : '沒寫'}；小卡 ${c ? J(c.rect) + ' 特寫 ' + c.cv.join('×') + ' 字 ' + c.minFont + 'px 面板頂 ' + c.panelTop : '沒有'}${cbad ? '（' + cbad + '）' : ''}；` +
        `字 ${c ? J(c.text) : ''}${txOk ? '' : '（要 ' + J(want) + '）'}；老闆「${U.ownerFirst}」${said} 次、記著講過 ${a2.p.said}；這一趟沒變 ${run0 === run1}`);
    } catch (e) { record('P4', size, false, 'exception ' + e.stack); }

    // ---------------- P5：自己點開的小卡留到點掉；點在卡上只收小卡，不會點到後面的東西 ----------------
    try {
      const left = tWater + 5200 - Date.now(); if (left > 0) await sleep(left);
      const s0 = await PL(page);                                                         // 澆完 5 秒了還在（以前 2.5 秒就自己不見）
      const at = await C(page, () => { const e = window.__lab.plant.pop(); if (!e) return null; const b = e.getBoundingClientRect(), st = window.__lab.stage, hb = st.host.getBoundingClientRect();
        // 挑卡上「後面有東西可以點」的一格：點在卡上不能穿過去
        for (let y = b.bottom - 6; y > b.top + 4; y -= 6) for (let x = b.left + 6; x < b.right - 4; x += 8) { const h = st.shop.pick && st.artOf ? null : null; const e2 = document.elementFromPoint(x, y); if (e2 && st.host.contains(e2)) { return { x, y, r: [b.left, b.top, b.right, b.bottom].map(Math.round) }; } }
        return null; });
      const under = at && await C(page, ({ x, y }) => { const st = window.__lab.stage, hb = st.host.getBoundingClientRect(); const c0 = st.cssOf(0, 0), c1 = st.cssOf(100, 100), sx = (c1.x - c0.x) / 100, sy = (c1.y - c0.y) / 100; const p = st.shop.pick((x - hb.left - c0.x) / sx, (y - hb.top - c0.y) / sy); return p ? p.id : null; }, at);
      if (at) await page.touchscreen.tap(at.x, at.y); await sleep(500);
      const a = await C(page, () => ({ scr: window.__lab.screen(), pop: !!window.__lab.plant.pop(), dom: document.querySelectorAll('.pl-pop.on').length, sheet: !!document.querySelector('.ec-drawer, #panel > .lb-sheet:not(.lb-night), .lb-sheet.float') }));
      await chk('P5');
      record('P5', size, s0.pop && !!at && !a.pop && !a.dom && a.scr === 'night', `澆完 5.2 秒小卡還在 ${s0.pop}；點卡上 ${at ? J([Math.round(at.x), Math.round(at.y)]) : '沒有卡'}（後面是 ${under || '沒有東西'}）→ 收掉 ${!a.pop}、還在來客畫面 ${a.scr}、沒開別的 ${!a.sheet}`);
    } catch (e) { record('P5', size, false, 'exception ' + e.stack); }

    // ---------------- P6：土濕的時候點 ----------------
    try {
      const h6 = await hotsOf(page);
      const tp = await tapHot(page, x => x.id === 'plant'); await sleep(350);
      const a = await PL(page), c = await cardInfo(page); await chk('P6');
      const cbad = cardOk(c, wantK), wtx = fillN(U.water, K.water);
      const ok = !!tp && h6.hots.length === 1 && h6.hots[0].id === 'plant' && a.pop && a.p.w === K.water && a.p.wn === 1 && !cbad && c.text.includes(wtx);
      record('P6', size, ok, `濕的時候熱點 ${J(h6.hots.map(x => x.id))}；真點盆身 → 小卡 ${a.pop}${cbad ? '（' + cbad + '）' : ''}、水 ${a.p.w}、澆過 ${a.p.wn} 次；字 ${c ? J(c.text) : ''}`);
    } catch (e) { record('P6', size, false, 'exception ' + e.stack); }

    // ---------------- P7：不搶別人的點擊 ----------------
    try {
      await closePop(page);
      await C(page, () => { window.__lab.plant.set({ w: 0 }); });                       // 土乾：水滴浮出來（澆過了＝小的）
      await page.waitForFunction(() => window.__lab.stage.hotspots().some(x => x.id === 'plant-drop'), null, { timeout: 3000 }).catch(() => {});
      await sleep(200);
      // 每個熱點自己的點
      const all = await C(page, () => { const sh = window.__lab.stage.shop, bad = []; let n = 0; for (const q of sh.hotPoints()) { n++; const p = sh.pick(q.art[0], q.art[1]); if (!p || p.id !== q.id) bad.push(q.id + '→' + (p ? p.id : 'null')); } return { n, bad }; });
      const geo = await C(page, () => { const hs = window.__lab.stage.hotspots(), f = id => (hs.find(x => x.id === id) || {}).rect || null; return { counter: f('counter'), drop: f('plant-drop'), pot: f('plant') }; });
      await recOn(page);
      await recClear(page); await tapHot(page, x => x.id === 'plant-drop'); const tDrop = await recGet(page);
      await recClear(page); await tapHot(page, x => x.id === 'plant'); const tPot = await recGet(page);
      // 櫃檯下緣與水滴之間（兩邊都不是直接點中、都在容錯半徑內）
      const gx = Math.round(geo.drop[0] + geo.drop[2] / 2), cb = geo.counter[1] + geo.counter[3], gy = Math.round((cb + geo.drop[1]) / 2);
      const pickGap = await C(page, ([x, y]) => { const p = window.__lab.stage.shop.pick(x, y); return p ? p.id : null; }, [gx, gy]);
      await recClear(page); const gTap = await tapArt(page, gx, gy); const tGap = await recGet(page);
      await recClear(page); const eTap = await tapArt(page, gx, cb - 2); const tEdge = await recGet(page);
      // 結帳的客人站在櫃檯前
      const slot = await C(page, () => window.__lab.crowd.spawn('akai', 'c-pay', { freeze: true }));
      await page.waitForFunction(s => window.__lab.stage.hotspots().some(x => x.id === 'cw-' + s), slot, { timeout: 5000 }).catch(() => {});
      await sleep(400);
      const geo2 = await C(page, s => { const hs = window.__lab.stage.hotspots(), f = id => (hs.find(x => x.id === id) || {}).rect || null; return { cw: f('cw-' + s), drop: f('plant-drop') }; }, slot);
      await recClear(page); const cwTap = await tapHot(page, new Function('x', `return x.id === 'cw-${slot}'`)); const tCw = await recGet(page);
      const bx = geo2.cw ? Math.round(geo2.cw[0] + geo2.cw[2] / 2) : 0, by = geo2.cw ? Math.round(geo2.cw[1] + geo2.cw[3] + 8) : 0;
      const pickBody = await C(page, ([x, y]) => { const p = window.__lab.stage.shop.pick(x, y); return p ? p.id : null; }, [bx, by]);
      await recClear(page); const bTap = await tapArt(page, bx, by); const tBody = await recGet(page);
      await recClear(page); await tapHot(page, x => x.id === 'plant-drop'); const tDrop2 = await recGet(page);
      await shot(page, 'A-pay', size);
      await C(page, () => { window.__lab.crowd.clear(); }); await recOff(page);
      // 「下一位」不在舞台上
      const go = await C(page, s => { const b = document.querySelector(s); if (!b) return null; const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { self: !!e && (e === b || b.contains(e)), off: b.disabled }; }, GO);
      const aft = await PL(page);
      await C(page, () => { window.__lab.plant.set({ w: 3 }); }); await sleep(250); await chk('P7');
      const cwId = 'cw-' + slot;
      const ok = all.n > 20 && !all.bad.length && J(tDrop) === J(['plant-drop']) && J(tPot) === J(['plant']) && pickGap === 'counter' && gTap && J(tGap) === J(['counter']) && eTap && J(tEdge) === J(['counter']) &&
        !!geo2.cw && !!geo2.drop && geo2.drop[0] > geo.drop[0] && !!cwTap && J(tCw) === J([cwId]) && pickBody === cwId && bTap && J(tBody) === J([cwId]) && J(tDrop2) === J(['plant-drop']) &&
        !!go && go.self && !go.off && aft.p.wn === 1 && aft.p.w === 0;
      record('P7', size, ok, `每個熱點自己的點 ${all.n - all.bad.length}/${all.n}${all.bad.length ? ' ' + all.bad.slice(0, 4).join('、') : ''}；點水滴 ${J(tDrop)}、點盆 ${J(tPot)}；` +
        `櫃檯下緣 ${cb} 與水滴 ${geo.drop[1]} 之間 (${gx},${gy})：pick ${pickGap}、真點 ${J(tGap)}；櫃檯邊上 ${J(tEdge)}；` +
        `結帳的客人 ${cwId} ${J(geo2.cw)}：水滴 x ${geo.drop[0]}→${geo2.drop && geo2.drop[0]}、點他 ${J(tCw)}、點他身上 (${bx},${by}) pick ${pickBody} 真點 ${J(tBody)}、點水滴 ${J(tDrop2)}；` +
        `「下一位」最上層是它自己 ${go && go.self}；整段沒澆到水（澆過 ${aft.p.wn} 次）`);
    } catch (e) { await recOff(page).catch(() => {}); record('P7', size, false, 'exception ' + e.stack); }

    // ---------------- P8：一位只算一次（輸了說情再打）；回來客畫面才長 ----------------
    let hands2 = { n: 0 };
    try {
      const t80 = (await plantToasts()).length;
      await tapReady(page, GO); const dr = await duelReady(page, 30000); await sleep(300);
      const hd = await hotsOf(page), nd = await PL(page), tpd = await tapArt(page, POT[0], POT[1]); await sleep(250); const ad = await PL(page);
      await resolveHands(page, 1); hands2 = await handsOf(page);
      await C(page, () => window.__lab.forceLose());
      const menu = await page.waitForSelector('.lb-dq.hasmenu .lb-dqopt[data-i="0"]', { timeout: 20000 }).then(() => true, () => false);
      const l8 = await PL(page);
      await sleep(450); await jsClick(page, '.lb-dq .lb-dqopt[data-i="0"]');
      const dr2 = await retryDuel(page, 30000); await sleep(300);
      await resolveHands(page, 2); const hands3 = await handsOf(page);
      await C(page, () => window.__lab.forceWin()); const rw = await waitScreen(page, 'reward', 20000); await sleep(600);
      const hr = await hotsOf(page), nr = await PL(page), tpr = await tapArt(page, POT[0], POT[1]); await sleep(250); const ar = await PL(page), t8r = (await plantToasts()).length;
      await chk('P8 reward');
      await passLoot(page); await nightReady(page); await sleep(900);
      const e8 = await PL(page), t8 = (await plantToasts()).slice(t80); await chk('P8'); await shot(page, 'A-grown', size);
      const st1 = K.start + 1;
      const lostOk = menu && l8.p.w === K.water - 1 && l8.p.at === `${tag}#2` && l8.p.st === st1 && l8.p.g === 0 && J(l8.p.pend) === J({ st: K.start, g: 0 }) && l8.p.heard === hands1.n + hands2.n;
      const onceOk = dr2 && rw && hands3.n > 0 && ar.p.w === K.water - 1 && ar.p.at === `${tag}#2` && ar.p.st === st1 && ar.p.g === 0 && ar.p.heard === hands1.n + hands2.n;
      const noTap = !hd.hots.length && nd.now.tap === false && nd.now.emote === null && !ad.pop && !hr.hots.length && nr.now.tap === false && !ar.pop && ad.p.wn === 1 && ar.p.wn === 1;
      // v171：輸了是先回店裡準備 → 新葉子在那時候就長出來、吐司就那一次；打贏領獎、再回來都不會再長一次
      const later = nr.now.st === st1 && t8r === t80 + 1 && e8.p.pend === null && e8.now.st === st1 && e8.now.wet === true && t8.length === 1 && t8[0].includes(U.toast.leaf);
      record('P8', size, dr && lostOk && onceOk && noTap && later, `輸了那一場（${hands2.n} 手）：說情選單 ${menu}、水 ${l8.p.w}、at「${l8.p.at}」、階段 ${l8.p.st}／${l8.p.g}、還沒演 ${J(l8.p.pend)}、聽了 ${l8.p.heard} 手；` +
        `同一位再打贏（${hands3.n} 手）：水 ${ar.p.w}、階段 ${ar.p.st}／${ar.p.g}、聽了 ${ar.p.heard} 手（要 ${hands1.n + hands2.n}）；` +
        `對決：熱點 ${hd.hots.length}、點得到 ${nd.now.tap}、真點 ${tpd} → 小卡 ${ad.pop}；領獎：熱點 ${hr.hots.length}、畫的階段 ${nr.now.st}（舊的 ${K.start}）、真點 ${tpr} → 小卡 ${ar.pop}、吐司 ${t8r - t80}；` +
        `回來客畫面：階段 ${e8.now.st}、還沒演 ${J(e8.p.pend)}、吐司 ${J(t8)}`);
    } catch (e) { record('P8', size, false, 'exception ' + e.stack); }

    // ---------------- P9：多一片葉不出吐司；花苞的顏色 ----------------
    try {
      const t90 = (await plantToasts()).length, b9 = await PL(page);
      await tapReady(page, GO); await duelReady(page, 30000); await sleep(300);
      await resolveHands(page, 3); const hands4 = await handsOf(page);
      await C(page, () => window.__lab.forceWin()); await waitScreen(page, 'reward', 20000); await sleep(500);
      await passLoot(page); await nightReady(page); await sleep(900);
      const e9 = await PL(page), t9 = (await plantToasts()).length; await chk('P9 leaf'); await shot(page, 'A-leaf', size);
      const leafOk = b9.p.st === 2 && K.need[2] === 2 && e9.p.st === 2 && e9.p.g === 1 && e9.now.st === 2 && e9.now.g === 1 && e9.p.w === b9.p.w - 1 && e9.p.at === `${tag}#3` && t9 === t90 && e9.p.heard === b9.p.heard + hands4.n;
      // 花苞：直接把它擺到換大盆之後（還沒有花苞），再送走一位
      await C(page, () => { window.__lab.plant.set({ st: 3, g: 0, w: 2, buds: [] }); }); await sleep(250);
      await tapReady(page, GO); await duelReady(page, 30000); await sleep(300);
      await resolveHands(page, 3); const hands5 = await handsOf(page);
      await C(page, () => window.__lab.forceWin()); await waitScreen(page, 'reward', 20000); await sleep(500);
      await passLoot(page); await nightReady(page); await sleep(900);
      const e9b = await PL(page), t9b = (await plantToasts()).slice(t9);
      await tapHot(page, x => x.id === 'plant'); await sleep(350);
      const c = await cardInfo(page); await chk('P9 bud'); await shot(page, 'A-bud', size);
      const main = hands5.main || 'c', btx = fillN(U.buds, 1), cbad = cardOk(c, wantK);
      const budOk = hands5.n > 0 && J(e9b.p.buds) === J([main]) && e9b.p.st === 3 && e9b.p.g === 1 && e9b.p.w === 1 && e9b.now.buds === main && t9b.length === 1 && t9b[0].includes(U.toast.bud) &&
        !cbad && c.text.includes(btx) && c.sw.length === 5 && c.sw[0] === main && c.sw.slice(1).every(x => x === 'no') && lgOk(c, [main]);
      const hintN = await saidN(page, U.ownerHint);        // 一路都有澆：老闆不提醒（P6）
      record('P9', size, leafOk && budOk && hintN === 0 && e9b.p.hint === false, `第 3 位：階段 ${e9.p.st}／${e9.p.g}（同一階多一片葉）、水 ${b9.p.w}→${e9.p.w}、吐司多 ${t9 - t90} 顆；老闆提醒澆水 ${hintN} 次；` +
        `花苞那一位出了 ${J(hands5.by)} → 要「${main}」：花苞 ${J(e9b.p.buds)}、階段 ${e9b.p.st}／${e9b.p.g}、吐司 ${J(t9b)}；小卡 ${c ? J(c.text) + ' 色塊 ' + J(c.sw) + ' 名牌 ' + J(c.lg) : '沒有'}${cbad ? '（' + cbad + '）' : ''}`);
    } catch (e) { record('P9', size, false, 'exception ' + e.stack); }
    sink.errs.push(...errsOf(page).map(x => 'A: ' + x));
  } catch (e) { record('A', size, false, 'threw: ' + (e && e.stack || e)); }
  finally { await ctx.close(); }
}

// ---- B：不加速（真人的速度） ------------------------------------------------------
async function partB(browser, w, h, size, sink) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: SHOTS ? 2 : 1 });
  const chk = async tag => { const s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push(`${tag} ${J(s)}`); };
  try {
    await openTitle(page, Q('')); await seedRun(page, { idx: 1, money: 600 }); await openTitle(page, Q(''));
    const K = await C(page, () => JSON.parse(JSON.stringify(window.DipLabContent.v9.plant))), U = K.ui;

    // ---------------- P10：標題點不到；澆水的演出 ----------------
    try {
      const ht = await hotsOf(page), nt = await PL(page);
      await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1500); await watch(page);
      const n0 = await PL(page);
      await C(page, () => { window.__plW = []; const t0 = Date.now(); window.__plWi = setInterval(() => { const L = window.__lab.plant, v = L.now(), p = L.save();
        // 修正 1：小卡跟客人等點的那一句（不是老闆的）疊了多少（CSS px²）；ws＝那一句在不在
        const e = L.pop(), host = window.__lab.stage.host, pr = e ? e.getBoundingClientRect() : null; let ov = 0, ws = 0;
        host.querySelectorAll('.ds-say.wait:not(.owner)').forEach(x => { const b = x.getBoundingClientRect(); if (!(b.width > 0)) return; ws++; if (pr) ov += Math.max(0, Math.min(pr.right, b.right) - Math.max(pr.left, b.left)) * Math.max(0, Math.min(pr.bottom, b.bottom) - Math.max(pr.top, b.top)); });
        window.__plW.push({ t: Date.now() - t0, fx: L.fx(), can: v ? v.can : null, bob: v ? v.bob : 0, wet: !!(v && v.wet), emote: v ? v.emote : null, pips: v ? v.pips : null, pop: !!L.pop(), w: p ? p.w : -1, wn: p ? p.wn : -1, ov: Math.round(ov), ws }); }, 30); });
      const tp = await C(page, () => { const s = window.__lab.stage, hb = s.host.getBoundingClientRect(), p = (s.shop.hotPoints() || []).find(x => x.id === 'plant-drop'); return p ? [hb.left + p.x, hb.top + p.y] : null; });
      await C(page, () => { const s = window.__lab.stage, e = s.host.querySelector('.ds-say.wait:not(.owner)'), t = e ? (e.querySelector('.tx') || e).textContent : '你這張是幾版？'; s.say('f', null); s.say('f', t, { ms: 1800 }); });   // 剛冒出來 0.6 秒內的點不收它：小卡跟這一句才會同時在（不靠機器快慢）
      if (tp) await page.touchscreen.tap(tp[0], tp[1]); const tTap = Date.now();
      await sleep(450); await shot(page, 'B-watering', size); await chk('P10 watering');
      await sleep(1100); await shot(page, 'B-pips', size); const c = await cardInfo(page); await chk('P10 pips');
      await sleep(2900);
      const rec = (await C(page, () => { clearInterval(window.__plWi); return window.__plW; })).filter(s => s.wn === 1);
      const said = (await saidOf(page)).filter(x => x.id === 'o' && x.t === U.ownerFirst), a = await PL(page);
      const t1 = rec.length ? rec[0].t : 0, T = s => s.t - t1;
      const can = rec.filter(s => s.fx === 'water' && typeof s.can === 'number' && s.can >= 0), bob = rec.filter(s => s.bob === 1), dryW = rec.filter(s => s.fx === 'water' && s.can != null && !s.wet), wetW = rec.filter(s => s.wet);
      const pips = rec.filter(s => s.emote === 'pips'), popOn = rec.filter(s => s.pop), last = rec[rec.length - 1] || {};
      const seq = can.length > 3 && bob.length > 0 && dryW.length > 0 && wetW.length > 0 && T(wetW[0]) >= 600 && T(wetW[0]) <= 1400 && pips.length > 5 && pips.every(s => s.pips === K.water) && T(pips[0]) >= 900 && T(pips[0]) <= 1800 &&
        rec.every(s => s.w === K.water && s.emote !== 'drop') && popOn.length > 0 && T(popOn[0]) <= 200 && T(popOn[popOn.length - 1]) >= 2800 && last.pop && last.emote === null && last.fx === null;   // 自己澆的＝小卡留到點掉（P5），錄到最後都還在
      // 老闆那一句：舞台上的泡泡、不等點（沒有 .wait）；沒人動也自己收（約 5 秒）
      const gone = await page.waitForFunction(t => ![...document.querySelectorAll('.ds-say.owner')].some(x => x.textContent.includes(t)), U.ownerFirst, { timeout: 8000 }).then(() => Date.now(), () => 0);
      const life = said.length && gone ? gone - said[0].at : -1;
      const saidOk = said.length === 1 && said[0].at - tTap >= 1000 && a.p.said === true && !/\bwait\b/.test(said[0].cls) && /\bowner\b/.test(said[0].cls) && life >= 4000 && life <= 7000;
      const cbad = cardOk(c, null);
      const both = rec.filter(s => s.pop && s.ws > 0), ovMax = Math.max(0, ...rec.map(s => s.ov));
      const ok = !ht.hots.length && !!nt.now && nt.now.tap === false && nt.now.emote === null && n0.now.emote === 'drop' && !!tp && seq && saidOk && !cbad && both.length > 5 && ovMax === 0;
      record('P10', size, ok, `標題（已經開了的人）：熱點 ${ht.hots.length}、點得到 ${nt.now && nt.now.tap}、頭上 ${nt.now && nt.now.emote}；澆水：壺 ${can.length} 格、葉子點 ${bob.length} 格、土 ${wetW.length ? T(wetW[0]) : '沒'} ms 變深、` +
        `水珠 ${pips.length ? T(pips[0]) : '沒'} ms 起 ${pips.length} 格、小卡 ${popOn.length ? T(popOn[0]) + '–' + T(popOn[popOn.length - 1]) : '沒'} ms、收尾 ${J({ pop: last.pop, emote: last.emote, fx: last.fx })}；` +
        `老闆那一句 ${said.length} 次（點下去之後 ${said.length ? said[0].at - tTap : '-'} ms、泡泡「${said.length ? said[0].cls : ''}」、沒人動 ${life} ms 自己收）；` +
        `客人等點的那一句跟小卡同時在 ${both.length} 格、疊到 ${ovMax} px²（要 0）${cbad ? '；小卡：' + cbad : ''}`);
    } catch (e) { record('P10', size, false, 'exception ' + e.stack); }

    // ---------------- P11：澆水中按「下一位」 ----------------
    try {
      await tapSay(page, '.ds-say.wait', 400).catch(() => {});                          // 客人那一句還等著點＝先點掉（真人會點；老闆那一句不等點，上面已經自己收了）
      await C(page, () => { window.__lab.plant.set({ w: 0 }); });
      await page.waitForFunction(() => window.__lab.stage.hotspots().some(x => x.id === 'plant-drop'), null, { timeout: 5000 }).catch(() => {});
      await sleep(200);
      const tp = await tapHot(page, x => x.id === 'plant-drop'); await sleep(300);
      const mid = await PL(page);
      const went = await tapReady(page, GO, 3000); const dr = await duelReady(page, 30000); await sleep(300);
      const a = await PL(page), ls = await lsSave(page); await chk('P11');
      const ok = !!tp && mid.fx === 'water' && mid.pop && went && dr && a.p.w === K.water && a.p.wn === 2 && ls.plant.w === K.water && !a.pop && !a.dom && a.fx === null;
      record('P11', size, ok, `點水滴 ${!!tp} → 0.3 秒後在演 ${mid.fx}、小卡 ${mid.pop}；真點「下一位」${went} → 對決 ${dr}；水 ${a.p.w}（存檔 ${ls.plant && ls.plant.w}）、小卡 ${a.pop}／${a.dom}、在演 ${a.fx}`);
    } catch (e) { record('P11', size, false, 'exception ' + e.stack); }

    // ---------------- P12：長大等回到來客畫面才演 ----------------
    try {
      await resolveHands(page, 2);
      await C(page, () => window.__lab.forceWin()); const rw = await waitScreen(page, 'reward', 20000); await sleep(600);
      const nr = await PL(page), tr = (await toastsOf(page)).filter(t => Object.keys(U.toast).some(k => t.includes(U.toast[k]))).length;
      await C(page, ([s, PT]) => { window.__plR = []; const t0 = Date.now(); window.__plRi = setInterval(() => { const L = window.__lab; if (L.screen() !== 'night') return;
        const p = L.plant.save(), v = L.plant.now(), e = L.plant.pop(), go = document.querySelector(s), r = go && go.getBoundingClientRect(), top = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
        let flash = false; const cv = e && e.querySelector('.pl-cv');
        if (cv) { const g = cv.getContext('2d'), a = g.getImageData(1, 1, 1, 1).data, b = g.getImageData(1, cv.height - 2, 1, 1).data; flash = a[0] > 240 && a[1] > 240 && a[2] > 240 && a[3] > 180 && b[0] > 240 && b[1] > 240 && b[2] > 240 && b[3] > 180; }
        let ovl = false, ovlAny = false; const pr = e ? e.getBoundingClientRect() : null, live = [...document.querySelectorAll('.lb-toast:not(.out)')];
        if (pr) live.forEach(x => { if (+getComputedStyle(x).opacity < .05) return; const b2 = x.getBoundingClientRect(); if (!(b2.left < pr.right && b2.right > pr.left && b2.top < pr.bottom && b2.bottom > pr.top)) return; ovlAny = true; if (PT.some(q => x.textContent.includes(q))) ovl = true; });
        window.__plR.push({ t: Date.now() - t0, pend: !!(p && p.pend), st: v ? v.st : -1, pop: !!e, fx: L.plant.fx(), spark: !!(v && v.spark), flash, ovl, ovlAny, tn: live.length, tx: e ? (e.querySelector('.pl-t') || {}).textContent || '' : '',
          go: !!go, goOk: !!go && !go.disabled && !!top && (top === go || go.contains(top)), own: !!document.querySelector('.ds-say.owner'), toast: [...document.querySelectorAll('.lb-toast')].map(x => x.textContent).join('|') }); }, 30); }, [GO, Object.keys(U.toast).map(k => U.toast[k])]);
      await passLoot(page); await nightReady(page);
      await dropOwner(page, null, 9000);                                               // v143 S-11 一次一件：老闆這一位有一句要講＝小卡等他講完；真人點掉
      if (SHOTS) { await page.waitForFunction(() => !!window.__lab.plant.pop(), null, { timeout: 9000 }).catch(() => {}); await shot(page, 'B-grow-old', size);
        await page.waitForFunction(() => { const p = window.__lab.plant.save(); return !!p && !p.pend; }, null, { timeout: 4000 }).catch(() => {}); await sleep(250); await shot(page, 'B-grow-new', size); }
      // 演完（換了樣子、小卡收了）再多看一下；打完那幾顆吐司收了才開演，所以等的時間跟吐司有幾顆有關（最多 0.6 + 6 秒才開演）
      await page.waitForFunction(() => { const L = window.__lab.plant, p = L.save(); return !!p && !p.pend && !L.pop() && L.fx() === null; }, null, { timeout: 16000 }).catch(() => {});
      await sleep(1200); await chk('P12');
      const rec = await C(page, () => { clearInterval(window.__plRi); return window.__plR; }), e = await PL(page);
      const old = K.start, neu = K.start + 1, first = rec[0] || {}, iPop = rec.findIndex(s => s.pop), iSwap = rec.findIndex(s => !s.pend), sw = rec[iSwap] || {}, iToast = rec.findIndex(s => s.toast.includes(U.toast.leaf));
      const oldCard = rec.some(s => s.pop && s.pend && s.st === old && s.tx.includes(U.stages[old])), newCard = rec.some(s => s.pop && !s.pend && s.st === neu && s.tx.includes(U.stages[neu]));
      const fl = rec.filter(s => s.flash), flashOk = fl.length > 0 && fl.every(s => !s.pend && s.t - sw.t <= 500);
      const iClose = rec.findIndex((s, i) => i > iSwap && !s.pop), gos = rec.filter(s => s.go), goOk = gos.length > rec.length * 0.8 && gos.every(s => s.goOk), last = rec[rec.length - 1] || {};
      const spark = rec.some(s => !s.pend && s.spark), ovl = rec.filter(s => s.ovl).length;
      // 打完那幾顆吐司（入帳、品味 +1…）收了才開演：特寫跳出來那一格畫面上沒有吐司；小卡開著的每一格都沒有任何吐司蓋在上面
      const before = rec.slice(0, Math.max(0, iPop)).filter(s => s.tn > 0).length, tnPop = iPop >= 0 ? rec[iPop].tn : -1, ovlAny = rec.filter(s => s.pop && s.ovlAny).length;
      // v143 S-11：小卡跟老闆的泡泡不同時在；老闆那句收掉（沒有老闆那句＝從進來算）到換樣子還是照舊的上限
      const both = rec.filter(s => s.pop && s.own).length, lastOwn = rec.slice(0, Math.max(0, iPop)).filter(s => s.own).pop(), wait0 = sw.t - (lastOwn ? lastOwn.t : first.t);
      const ok = rw && nr.now.st === old && nr.p.st === neu && !!nr.p.pend && tr === 0 && rec.length > 50 && first.pend === true && first.st === old && !first.pop && iPop > 0 && iSwap > iPop && oldCard && newCard && flashOk && spark &&
        iToast >= iSwap && !ovl && !ovlAny && before > 0 && tnPop === 0 && iClose > 0 && rec[iClose].t - sw.t >= 1800 && rec[iClose].t - sw.t <= 4200 && sw.t - first.t >= 400 && wait0 <= (lastOwn ? 2000 : 8000) && both === 0 && goOk && last.st === neu && !last.pop && !last.pend && e.fx === null;
      record('P12', size, ok, `領獎：畫的階段 ${nr.now.st}（存檔 ${nr.p.st}、還沒演 ${J(nr.p.pend)}）、吐司 ${tr}；來客 ${rec.length} 格：一開始 ${J({ pend: first.pend, st: first.st, pop: first.pop })}、` +
        `特寫 +${iPop >= 0 ? rec[iPop].t - first.t : '沒'} ms（舊樣子 ${oldCard}）、換樣子 +${iSwap >= 0 ? sw.t - first.t : '沒'} ms（新樣子 ${newCard}、白閃 ${fl.length} 格 ${flashOk}、亮點 ${spark}）、` +
        `開演前有吐司 ${before} 格、開演那一格吐司 ${tnPop} 顆、小卡開著時被任何吐司蓋到 ${ovlAny} 格；老闆那句${lastOwn ? '收掉之後 ' + wait0 + ' ms 換樣子' : '這次沒有'}、跟小卡同時在 ${both} 格；長大的吐司 ${iToast >= 0 ? '+' + (rec[iToast].t - first.t) : '沒'} ms（蓋到小卡 ${ovl} 格）、小卡換完 ${iClose > 0 ? rec[iClose].t - sw.t : '沒收'} ms 後收；「下一位」點得到 ${gos.filter(s => s.goOk).length}/${gos.length}；收尾 ${J({ st: last.st, pop: last.pop, pend: last.pend })}`);
    } catch (e) { record('P12', size, false, 'exception ' + e.stack); }
    // ---------------- P12b（修正 6）：排好要演、還沒演就按「下一位」＝留到下一次回來客畫面、一進來就演；連著第二次沒演到才直接換成新樣子 ----------------
    try {
      const t0 = (await toastsOf(page)).length, b0 = await PL(page);
      const ptx = () => toastsOf(page).then(a => a.slice(t0).filter(t => Object.keys(U.toast).some(k => t.includes(U.toast[k]))));
      await C(page, () => { const L = window.__lab; L.plant.tick(['c', 'o', 'c'], 'skip#1'); L.go('night'); });   // 記一位（土濕＝長一格、還沒演）、重進來客畫面（0.6 秒後才演）
      const m = await PL(page);
      const went = await jsClick(page, GO); const dr = await duelReady(page, 30000); await sleep(400);
      const a = await PL(page), t1 = await ptx();
      // 第一次沒演到：對決畫的還是長之前的樣子、還沒演的留著、沒出聲沒吐司
      const keepOk = b0.p.w > 0 && !!m.p.pend && m.now.st === b0.now.st && m.now.g === b0.now.g && went && dr && J(a.p.pend) === J(m.p.pend) && a.now.st === b0.now.st && a.now.g === b0.now.g && a.fx === null && !a.pop && !t1.length;
      // 下一次回來客畫面：一進來就演（不等站穩 0.6 秒、不等打完那幾顆吐司）：特寫（舊樣子）→ 新樣子
      await C(page, () => { window.__plQ = []; const t0 = Date.now(); window.__plQi = setInterval(() => { const L = window.__lab; if (L.screen() !== 'night') return; const p = L.plant.save(), v = L.plant.now(), e = L.plant.pop();
        window.__plQ.push({ t: Date.now() - t0, pend: !!(p && p.pend), st: v ? v.st : -1, g: v ? v.g : -1, pop: !!e, fx: L.plant.fx(), tx: e ? ((e.querySelector('.pl-t') || {}).textContent || '') : '',
          tn: document.querySelectorAll('.lb-toast:not(.out)').length, say: document.querySelectorAll('.ds-say').length }); }, 30); });
      await C(page, () => window.__lab.forceWin()); await waitScreen(page, 'reward', 20000); await sleep(400);
      const r1 = await PL(page);
      await passLoot(page); await nightReady(page);
      await page.waitForFunction(() => { const L = window.__lab.plant, p = L.save(); return !!p && !p.pend && L.fx() === null; }, null, { timeout: 8000 }).catch(() => {});
      const q = await C(page, () => { clearInterval(window.__plQi); return window.__plQ; }), e = await PL(page), t2 = await ptx();
      const q0 = q[0] || {}, iPop = q.findIndex(x => x.pop), iSwap = q.findIndex(x => !x.pend);
      // v143 S-11 一次一件：打完那幾顆吐司收了才演（那一格起 1.5 秒內換樣子）；排在客人、老闆那兩句前面（小卡出來以前沒有人講話）
      const qc = q.find(x => x.tn === 0) || q0, early = q.slice(0, Math.max(0, iPop)).filter(x => x.say > 0).length, swapIn = iSwap >= 0 ? q[iSwap].t - qc.t : -1;
      const lateOk = J(r1.p.pend) === J(m.p.pend) && r1.now.st === b0.now.st && q.length > 10 && q0.pend === true && iPop >= 0 && iSwap > iPop && swapIn <= 1500 && q[iPop].tn === 0 && !early &&
        q.some(x => x.pop && x.pend && x.tx.includes(U.stages[b0.now.st])) && !e.p.pend && e.now.st === e.p.st && e.now.g === e.p.g && (e.p.st > b0.p.st || e.p.g > b0.p.g);
      // 連著第二次沒演到（排好了、一進來就要演的那一下就離開）：直接換成新樣子、不出聲、不出吐司；之後回來沒有東西要演
      const t3 = (await ptx()).length;
      // 土要濕才會長（set w 2）
      const f = await C(page, () => { const L = window.__lab; L.plant.set({ w: 2 }); L.plant.tick(['h', 'h', 'c'], 'skip#2'); const p0 = JSON.parse(JSON.stringify(L.plant.save()));
        L.go('night'); L.go('title');                                    // 第一次：留著
        const p1 = JSON.parse(JSON.stringify(L.plant.save()));
        L.go('night'); L.go('title');                                    // 第二次：一進來就要演、還沒演就離開＝直接換
        const p2 = JSON.parse(JSON.stringify(L.plant.save())), ls = JSON.parse(localStorage.getItem('dipGameLab_v1') || '{}').plant;
        return { p0, p1, p2, ls: ls ? ls.pend : 'none', fx: L.plant.fx(), pop: !!L.plant.pop() }; });
      await sleep(900); await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1200);
      const g = await PL(page), t4 = (await ptx()).slice(t3); await chk('P12b');
      const fallOk = !!f.p0.pend && J(f.p1.pend) === J(f.p0.pend) && f.p2.pend === null && f.ls === null && f.fx === null && !f.pop && !g.p.pend && g.fx === null && !t4.length && g.now.st === g.p.st && g.now.g === g.p.g;
      record('P12b', size, keepOk && lateOk && fallOk, `記一位之後還沒演 ${J(m.p.pend)}；馬上按「下一位」${went} → 對決 ${dr}：還沒演的留著 ${J(a.p.pend)}、畫的 ${a.now.st}／${a.now.g}（存檔 ${a.p.st}／${a.p.g}）、吐司 ${t1.length}、在演 ${a.fx}；` +
        `領獎畫的 ${r1.now.st}／${r1.now.g}；再回來客畫面：特寫 +${iPop >= 0 ? q[iPop].t - q0.t : '沒'} ms、換樣子 +${iSwap >= 0 ? q[iSwap].t - q0.t : '沒'} ms（吐司收掉之後 ${swapIn} ms，要 ≤1500；小卡之前有人講話 ${early} 格）、現在 ${e.p.st}／${e.p.g}、吐司 ${J(t2)}；` +
        `連著第二次沒演到：第一次留著 ${J(f.p1.pend)}、第二次直接換 ${J(f.p2.pend)}（存檔 ${J(f.ls)}）、在演 ${f.fx}、小卡 ${f.pop}；再進來：還沒演 ${J(g.p.pend)}、吐司 ${t4.length}`);
    } catch (e) { record('P12b', size, false, 'exception ' + e.stack); }
    // ---------------- P30（修正 M1）：澆水、長大演到一半再點一下＝演出照演完（不換成「抖一下」）、小卡還開著 ----------------
    try {
      await tapSay(page, '.ds-say.wait', 400).catch(() => {});
      await C(page, () => { window.__lab.plant.set({ w: 0, pend: null }); });
      await page.waitForFunction(() => window.__lab.stage.hotspots().some(x => x.id === 'plant-drop'), null, { timeout: 5000 }).catch(() => {});
      await sleep(200);
      const wn0 = (await PL(page)).p.wn;
      const rec = async () => C(page, () => { window.__plM = []; const t0 = Date.now(); window.__plMi = setInterval(() => { const L = window.__lab.plant, v = L.now();
        window.__plM.push({ t: Date.now() - t0, fx: L.fx(), emote: v ? v.emote : null, pips: v ? v.pips : null, spark: !!(v && v.spark), pop: !!L.pop() }); }, 30); });
      const stop = () => C(page, () => { clearInterval(window.__plMi); return window.__plM; });
      await rec();
      const tp = await tapHot(page, x => x.id === 'plant-drop'); const tW = Date.now(); await sleep(450);
      const tp2 = await tapHot(page, x => x.id === 'plant'); const d2 = Date.now() - tW;
      await sleep(3400);
      const rw = await stop(), aw = await PL(page);
      const w1 = rw.findIndex(x => x.fx === 'water'), wr = rw.slice(Math.max(0, w1)), pips = wr.filter(x => x.emote === 'pips');
      const waterOk = !!tp && !!tp2 && d2 < 1000 && w1 >= 0 && !rw.some(x => x.fx === 'shake') && pips.length > 5 && pips.every(x => x.pips === K.water) &&
        wr.filter(x => x.t - wr[0].t <= 2800).every(x => x.pop) && aw.p.w === K.water && aw.p.wn === wn0 + 1;
      // 長大：換了樣子、冒亮點的那 0.7 秒裡點一下＝亮點照冒、不換成抖
      await closePop(page);
      await rec();
      await C(page, () => { const L = window.__lab.plant; L.tick(['o', 'o', 'c'], 'm1#g'); L.grow(); }); const tG = Date.now();
      await sleep(560);
      const tp3 = await tapHot(page, x => x.id === 'plant'); const d3 = Date.now() - tG;
      await sleep(1400);
      const rg = await stop(), ag = await PL(page);
      const after = rg.filter(x => x.t >= d3 + 30 && x.t <= 1150);
      const growOk = !!tp3 && d3 < 1100 && !rg.some(x => x.fx === 'shake') && after.length > 2 && after.some(x => x.fx === 'grow' && x.spark) && after.every(x => x.pop) && !ag.p.pend;
      await chk('P30');
      record('P30', size, waterOk && growOk, `澆水 ${!!tp} → +${d2} ms 再點盆 ${!!tp2}：抖 ${rw.filter(x => x.fx === 'shake').length} 格、水珠 ${pips.length} 格（${pips.length ? pips[0].pips : '-'} 位）、小卡全程 ${wr.filter(x => x.t - wr[0].t <= 2800).every(x => x.pop)}、水 ${aw.p.w}、澆過 ${wn0}→${aw.p.wn}；` +
        `長大 → +${d3} ms 點盆 ${!!tp3}：抖 ${rg.filter(x => x.fx === 'shake').length} 格、點了之後亮點 ${after.filter(x => x.spark).length}/${after.length} 格、小卡 ${after.every(x => x.pop)}、演完 ${!ag.p.pend}`);
    } catch (e) { record('P30', size, false, 'exception ' + e.stack); }
    sink.errs.push(...errsOf(page).map(x => 'B: ' + x));
  } catch (e) { record('B', size, false, 'threw: ' + (e && e.stack || e)); }
  finally { await ctx.close(); }
}

// ---- D：序章不算 ------------------------------------------------------------------
async function partD(browser, w, h, size, sink) {
  const { ctx, page } = await newPage(browser, w, h);
  try {
    await openTitle(page, Q());
    await page.click((await page.$('[data-a=quiet]')) ? '[data-a=quiet]' : '[data-a=push]');
    const got = await prologueToDuel(page, 'direct'); const dr = await duelReady(page, 30000); await sleep(300);
    const hd = await hotsOf(page), nd = await PL(page), pro = await C(page, () => { const r = window.__lab.run; return { pos: r.pos, pro: r.prologue, pend: !!(r.pending && r.pending.prologue) }; });
    await resolveHands(page, 2); const hands = await handsOf(page);
    await C(page, () => window.__lab.forceWin()); await sleep(1500);
    const a = await PL(page), ha = await hotsOf(page), ls = await lsSave(page), s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push('P13 ' + J(s));
    const ok = got && dr && hands.n > 0 && nd.now === null && !hd.hots.length && a.now === null && !ha.hots.length && !!a.p && a.p.at === '' && a.p.heard === 0 && a.p.w === 0 && a.p.g === 0 && !a.p.pend && !a.pop && !ls.has;
    record('P13', size, ok, `序章走到對決 ${got}／${dr}（這一趟 ${J(pro)}）；那一場出了 ${hands.n} 手、打完：at「${a.p && a.p.at}」、聽了 ${a.p && a.p.heard} 手、階段 ${a.p && a.p.st}／${a.p && a.p.g}、存檔有 plant 鍵 ${ls.has}；畫法 ${a.now === null ? '原本的' : J(a.now)}、熱點 ${ha.hots.length}`);
    sink.errs.push(...errsOf(page).map(x => 'D: ' + x));
  } catch (e) { record('P13', size, false, 'exception ' + e.stack); }
  finally { await ctx.close(); }
}

// ---- X：開關關掉＝改版前的畫面（畫布逐像素） -----------------------------------------
// 改版前的 game-lab：git archive 到暫存資料夾、其他頂層檔案用連結，另開一個本機伺服器（只關自己開的）；照 e2e-v8 U13 的做法
let HEAD_SRV = null;
async function headBase() {
  if (process.env.PLANT_HEAD) return process.env.PLANT_HEAD.replace(/\/+$/, '');
  if (HEAD_SRV) return HEAD_SRV.base;
  const root = new URL('../../', import.meta.url).pathname.replace(/\/+$/, '');
  const git = a => execFileSync('git', ['-C', root].concat(a), { maxBuffer: 256 * 1024 * 1024 }).toString();
  // 改版前＝HEAD 往回第一個 content.js 還沒有 C.v9.plant 的提交（還沒提交的時候就是 HEAD）；PLANT_BASE_REV 可指定
  let rev = process.env.PLANT_BASE_REV || null;
  if (!rev) for (const c of git(['rev-list', '--first-parent', '--max-count=400', 'HEAD']).trim().split('\n')) {
    let tx = ''; try { tx = git(['show', c + ':game-lab/content.js']); } catch (_) { continue; }
    if (!/\bC\.v9\.plant\b/.test(tx)) { rev = c; break; }
  }
  if (!rev) throw new Error('找不到改版前的提交（PLANT_BASE_REV 指定）');
  const sha = git(['rev-parse', rev]).trim().slice(0, 12);
  const dir = (process.env.PLANT_HEAD_DIR || '/tmp/claude-0/s/913273823859/scratchpad/v9/plant') + '/head-' + sha;
  if (!fs.existsSync(dir + '/game-lab/index.html')) {
    fs.mkdirSync(dir, { recursive: true });
    execFileSync('bash', ['-c', `git -C "${root}" archive ${sha} game-lab | tar -x -C "${dir}"`]);
    for (const f of fs.readdirSync(root)) if (f !== 'game-lab' && f !== '.git' && !fs.existsSync(dir + '/' + f)) fs.symlinkSync(root + '/' + f, dir + '/' + f);
  }
  const srv = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
  const port = await new Promise((res, rej) => { let b = ''; const on = d => { b += d; const m = /port (\d+)/.exec(b); if (m) res(+m[1]); }; srv.stdout.on('data', on); srv.stderr.on('data', on); setTimeout(() => rej(new Error('改版前的伺服器沒起來 ' + b)), 10000); });
  HEAD_SRV = { srv, base: `http://127.0.0.1:${port}`, sha, room: fs.readFileSync(dir + '/game-lab/shops/dip.json', 'utf8') };
  return HEAD_SRV.base;
}
// 固定亂數（mulberry32）：用 Math.random 的地方兩邊一樣
const RNG = () => { let a = 20261213; Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// 來客畫面（第 2 位）的畫布拍四格：店裡的人、路人先收掉（眨眼、呼吸照真時間走，兩頁對不齊）、動畫時間定在同一格；遠端的圖一律擋掉（兩邊都畫色塊，畫布才讀得出來）
//   回 { frames:[base64 PNG]、via:'canvas'|'shot'、hots（不跟著人走的熱點清單）、pot（盆栽那一塊在畫布上的框；改版前那一頁沒有 cssOf 就 null）、dom }
async function stills(browser, w, h, base, q, noPlant) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
  try {
    await ctx.route(/^https?:\/\/(?!localhost[:/]|127\.0\.0\.1[:/])/, r => r.abort());
    // 店面後來重排過好幾次（v162、v166）：跟改版前比的那兩頁都用改版前那一份店面，差的才只會是盆栽
    if (/v9=0/.test(q || '') && HEAD_SRV && HEAD_SRV.room) await ctx.route(/\/shops\/dip\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json; charset=utf-8', body: HEAD_SRV.room }));
    // noPlant＝同一版、只把盆栽關掉（content.js 讀完就把 C.v9.plant.on 關掉）：對照組用
    if (noPlant) await ctx.route(/\/content\.js/, async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()) + '\n;(function () { var C = window.DipLabContent; if (C && C.v9 && C.v9.plant) C.v9.plant.on = false; })();' }); });
    await page.addInitScript(RNG);
    const url = `${base}/game-lab/index.html?debug=1&seed=${SEED}&fast=1${q || ''}`;
    await openTitle(page, url); await seedRun(page, { idx: 1, money: 600 }); await openTitle(page, url);
    await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 8000 }).catch(() => {});
    await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(2000);
    const hots = await C(page, () => JSON.stringify(window.__lab.stage.shop.hotList().filter(x => !/^(owner$|cw-)/.test(String(x.id))).map(x => [/^~plant/.test(String(x.id)) ? '~plant' : x.id, x.occluder ? 1 : 0, x.action || '', x.enabled === false ? 0 : 1, (x.rect || []).map(Math.round).join(',')])));   // 兩盆在版面檔多了名字（擋點擊那一塊的代號跟著變，位置、大小、順序不變）
    const frames = []; let via = 'canvas';
    for (let i = 0; i < 4; i++) {
      if (i) await sleep(240);
      let f = await C(page, () => { const L = window.__lab, sh = L.stage.shop; try { L.crowd.clear(); } catch (_) { /* 沒有活店 */ } ['p', 'f', 'o'].forEach(id => { try { if (sh.pos(id)) sh.hide(id); } catch (_) { /* 沒這個人 */ } });
        sh.setTime(100); try { return sh.canvas.toDataURL('image/png').slice(22); } catch (_) { return null; } });
      if (!f) {                                             // 畫布讀不出來（被外面的圖弄髒）：退回拍畫布那一塊（上面的字、泡泡先藏起來）
        via = 'shot';
        await page.addStyleTag({ content: '.ds-overlay, .lb-toast, .pl-pop { visibility: hidden !important; }' }).catch(() => {});
        const r = await C(page, () => { const b = window.__lab.stage.shop.canvas.getBoundingClientRect(); return { x: Math.max(0, b.left), y: Math.max(0, b.top), width: Math.min(innerWidth, b.right) - Math.max(0, b.left), height: Math.min(innerHeight, b.bottom) - Math.max(0, b.top) }; });
        f = (await page.screenshot({ clip: r, animations: 'disabled' })).toString('base64');
      }
      frames.push(f);
    }
    const pot = await C(page, v => { const st = window.__lab.stage, cv = st.shop.canvas; if (typeof st.cssOf !== 'function') return null; const hb = st.host.getBoundingClientRect(), cb = cv.getBoundingClientRect(), k = v === 'canvas' ? cv.width / cb.width : 1;
      const a = st.cssOf(250, 198), b = st.cssOf(292, 266), ox = hb.left - Math.max(0, cb.left), oy = hb.top - Math.max(0, cb.top); return [Math.floor((a.x + ox) * k) - 2, Math.floor((a.y + oy) * k) - 2, Math.ceil((b.x + ox) * k) + 2, Math.ceil((b.y + oy) * k) + 2]; }, via);
    const dom = await C(page, () => ({ pop: document.querySelectorAll('.pl-pop').length, on: window.__lab.plant ? window.__lab.plant.on() : null, now: window.__lab.plant ? window.__lab.plant.now() : null }));
    return { frames, via, hots, pot, dom, errs: errsOf(page) };
  } finally { await ctx.close(); }
}
// 兩張 PNG 差幾個像素、差在哪一塊
async function pxDiff(browser, a, b) {
  const { ctx, page } = await newPage(browser, 100, 100, { dpr: 1 });
  try {
    await page.setContent('<html><body></body></html>');
    return await C(page, async ([a, b]) => {
      const load = s => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/png;base64,' + s; });
      const [ia, ib] = await Promise.all([a, b].map(load));
      const W = ia.width, H = ia.height;
      if (ib.width !== W || ib.height !== H) return { n: -1, size: [W, H, ib.width, ib.height] };
      const px = im => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, W, H).data; };
      const da = px(ia), db = px(ib); let n = 0, bb = null;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; if (da[k] === db[k] && da[k + 1] === db[k + 1] && da[k + 2] === db[k + 2] && da[k + 3] === db[k + 3]) continue; n++; bb = bb ? [Math.min(bb[0], x), Math.min(bb[1], y), Math.max(bb[2], x), Math.max(bb[3], y)] : [x, y, x, y]; }
      return { n, bb, size: [W, H] };
    }, [a, b]);
  } finally { await ctx.close(); }
}
async function partX(browser, w, h, size, sink) {
  try {
    const hb = await headBase();
    const cur = process.env.LAB_BASE ? process.env.LAB_BASE.replace(/\/+$/, '') : new URL(Q('')).origin;
    const best = async (as, bs) => { let m = null; for (const a of as) for (const b of bs) { const d = await pxDiff(browser, a, b); if (!m || (d.n >= 0 && d.n < m.n) || m.n < 0) m = d; if (d.n === 0) return d; } return m; };
    // 沒對上就兩頁整個重拍，最多三次（照 e2e-v8 U13：牆上會動的小東西照真時間走，四格裡對不到同一拍的時候）
    let H1, W1, d = null, att = 0; const miss = [];
    for (att = 1; att <= 3; att++) {
      H1 = await stills(browser, w, h, hb, '&v9=0'); W1 = await stills(browser, w, h, cur, '&v9=0');
      d = await best(H1.frames, W1.frames);
      if (d.n === 0) break;
      miss.push(`${d.n}${d.bb ? J(d.bb) : ''}`);
      if (SHOTS) { fs.writeFileSync(path.join(SHOTS, `plant-X-head-${size}-${att}.png`), Buffer.from(H1.frames[0], 'base64')); fs.writeFileSync(path.join(SHOTS, `plant-X-off-${size}-${att}.png`), Buffer.from(W1.frames[0], 'base64')); }
    }
    // 對照組：開著（沒帶 ?v9=0）＝有差、只差在盆栽那一塊。v143 起跟「同一版、只把盆栽關掉」比：新牌桌的來客那塊高一行，舞台比改版前矮，跟改版前那張尺寸不同
    const V = await stills(browser, w, h, cur, ''), V0 = await stills(browser, w, h, cur, '', true), dc = await best(V0.frames, V.frames);
    if (SHOTS) fs.writeFileSync(path.join(SHOTS, `plant-X-on-${size}.png`), Buffer.from(V.frames[0], 'base64'));
    const inPot = !!dc.bb && !!V.pot && dc.bb[0] >= V.pot[0] && dc.bb[1] >= V.pot[1] && dc.bb[2] <= V.pot[2] && dc.bb[3] <= V.pot[3];
    const ok = d.n === 0 && H1.hots === W1.hots && W1.dom.pop === 0 && W1.dom.on === false && W1.dom.now === null && dc.n > 0 && inPot && V.dom.on === true && !!V.dom.now && V0.dom.on === false && V0.dom.now === null && H1.via === W1.via && !H1.errs.length && !W1.errs.length && !V.errs.length;
    record('P14', size, ok, `改版前 ${HEAD_SRV ? HEAD_SRV.sha : 'PLANT_HEAD'} vs 現在 ?v9=0：畫布 ${J(d.size)}（${W1.via}）差 ${d.n} 個像素${d.bb ? ' ' + J(d.bb) : ''}（第 ${Math.min(att, 3)} 次${miss.length ? '；沒對上：' + miss.join('、') : ''}）；` +
      `熱點清單相同 ${H1.hots === W1.hots}（${JSON.parse(W1.hots).length} 個）；關著：開關 ${W1.dom.on}、畫法 ${W1.dom.now === null ? '原本的' : '新的'}；` +
      `對照組（開著）：差 ${dc.n} 個像素 ${J(dc.bb)}、盆栽那一塊 ${J(V.pot)}、只差在那一塊 ${inPot}` + ([H1, W1, V].some(x => x.errs.length) ? '；主控台錯誤：' + [H1, W1, V].map(x => x.errs.slice(0, 2).join(' | ')).join(' ／ ') : ''));
    sink.errs.push(...W1.errs.map(x => 'X: ' + x), ...V.errs.map(x => 'X: ' + x));
  } catch (e) { record('P14', size, false, 'exception ' + e.stack); }
}

// ---- O：開關關掉的行為與存檔 --------------------------------------------------------
async function partO(browser, w, h, size, sink) {
  const { ctx, page } = await newPage(browser, w, h);
  try {
    await openTitle(page, QOFF); await seedRun(page, { idx: 1, money: 600 }); await openTitle(page, QOFF);
    await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1200);
    const n0 = await PL(page), h0 = await hotsOf(page), tp = await tapArt(page, POT[0], POT[1]); await sleep(350);
    const a0 = await PL(page), l0 = await lsSave(page);
    await tapReady(page, GO); const dr = await duelReady(page, 30000); await sleep(300);
    await resolveHands(page, 2); await C(page, () => window.__lab.forceWin()); await waitScreen(page, 'reward', 20000); await sleep(500);
    await passLoot(page); await nightReady(page); await sleep(600);
    const l1 = await lsSave(page), m1 = await C(page, () => 'plant' in window.__lab.save), pos = await C(page, () => window.__lab.run.pos);
    // 存檔裡原本就有的（開著的時候養的）：關著一個字都不動（連不認得的欄位也留著）
    const blob = { v: 1, st: 3, g: 2, w: 1, buds: ['o', 'h'], ear: { c: 4, o: 9, h: 2 }, heard: 15, col: null, at: 'x#1#7', pend: { st: 3, g: 1 }, n: 0, got: { c: 0, o: 0, h: 0 }, last: null, wn: 4, seen: 0, hint: false, said: true, kind: 0, keep: '別動' };
    await C(page, b => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.plant = b; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, blob);
    await openTitle(page, QOFF); await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(800);
    const n2 = await PL(page), h2 = await hotsOf(page);
    await C(page, () => { window.__lab.money(777); }); await sleep(200);
    const l2 = await lsSave(page), s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push('P15 ' + J(s));
    const ok = n0.on === false && n0.now === null && !h0.hots.length && h0.occ.includes('~plant:occ') && tp && !a0.pop && !a0.dom && !l0.has && dr && pos === 3 && !l1.has && !m1 &&
      n2.on === false && n2.now === null && !h2.hots.length && l2.has && l2.raw === J(blob);
    record('P15', size, ok, `?v9=0：開關 ${n0.on}、畫法 ${n0.now === null ? '原本的' : '新的'}、熱點 ${h0.hots.length}、擋點擊 ${J(h0.occ)}；真點盆身 ${tp} → 小卡 ${a0.pop}／${a0.dom}；` +
      `打完一位（到第 ${pos} 位）：存檔有 plant ${l1.has}、記憶體有 ${m1}；原本就有的那一塊：關著重開＋存一次之後一樣 ${l2.raw === J(blob)}、畫法 ${n2.now === null ? '原本的' : '新的'}`);
    sink.errs.push(...errsOf(page).map(x => 'O: ' + x));
  } catch (e) { record('P15', size, false, 'exception ' + e.stack); }
  finally { await ctx.close(); }
}

// ---- R：減少動態 ------------------------------------------------------------------
async function partR(browser, w, h, size, sink) {
  const { ctx, page } = await newPage(browser, w, h);
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openTitle(page, Q('')); await seedRun(page, { idx: 1, money: 600 }); await openTitle(page, Q(''));
    const K = await C(page, () => JSON.parse(JSON.stringify(window.DipLabContent.v9.plant)));
    await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1500);
    const sampler = () => C(page, () => { window.__plW = []; const t0 = Date.now(); clearInterval(window.__plWi); window.__plWi = setInterval(() => { const L = window.__lab.plant, v = L.now(), p = L.save(), e = L.pop(), cv = e && e.querySelector('.pl-cv');
      let flash = false; if (cv) { const a = cv.getContext('2d').getImageData(1, 1, 1, 1).data; flash = a[0] > 240 && a[1] > 240 && a[2] > 240 && a[3] > 180; }
      window.__plW.push({ t: Date.now() - t0, can: v ? v.can : null, bob: v ? v.bob : 0, float: v ? v.float : 0, spark: !!(v && v.spark), emote: v ? v.emote : null, pips: v ? v.pips : null, pop: !!e, flash, pend: !!(p && p.pend), st: v ? v.st : -1, w: p ? p.w : -1 }); }, 30); });
    await sampler(); await sleep(700);
    const idle = await C(page, () => window.__plW.slice());
    const tp = await tapHot(page, x => x.id === 'plant-drop'); await sleep(1500);
    const rec = (await C(page, () => window.__plW.slice())).filter(s => s.w > 0);
    await C(page, () => { window.__lab.plant.tick(['c', 'o', 'c'], 'rm#1'); }); const pend0 = (await PL(page)).p.pend;
    await sampler(); await C(page, () => { window.__lab.plant.grow(); }); await sleep(1200);
    const gr = await C(page, () => { clearInterval(window.__plWi); return window.__plW; }), e = await PL(page);
    // 分株（減少動態）：確定的那一下直接換成小芽、窗邊五朵一次到位（不一朵一朵點、不閃、不冒亮點）
    await closePop(page);
    await C(page, o => { window.__lab.plant.set(o); }, BLOOM); await sleep(400);
    const tpS = await tapHot(page, x => x.id === 'plant'); const opS = await page.waitForSelector(ASK, { timeout: 3000 }).then(() => true, () => false); await sleep(700);
    await C(page, () => { window.__plS = []; const t0 = Date.now(); clearInterval(window.__plWi); window.__plWi = setInterval(() => { const L = window.__lab.plant, v = L.now(), p = L.save(), e = L.pop(), cv = e && e.querySelector('.pl-cv');
      let flash = false; if (cv) { const a = cv.getContext('2d').getImageData(1, 1, 1, 1).data; flash = a[0] > 240 && a[1] > 240 && a[2] > 240 && a[3] > 180; }
      window.__plS.push({ t: Date.now() - t0, n: p ? p.n : -1, st: v ? v.st : -1, win: v ? v.win : '', winN: v ? v.winN : null, spark: !!(v && v.spark), bob: v ? v.bob : 0, pop: !!e, flash }); }, 30); });
    const yesS = await tapReady(page, ASK + ' [data-a=plYes]', 3000); await sleep(1500);
    const sp = (await C(page, () => { clearInterval(window.__plWi); return window.__plS; })).filter(x => x.n === 1), eS = await PL(page);
    const splitOk = !!tpS && opS && yesS && sp.length > 10 && sp.every(x => x.st === 0 && x.win === BLOOM.buds.join('') && x.winN == null && !x.spark && !x.flash && x.bob === 0) && sp.some(x => x.pop) && eS.p.n === 1 && eS.p.st === 0 && eS.fx === null;
    const s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push('P16 ' + J(s));
    const still = idle.length > 5 && idle.every(x => x.emote === 'drop' && x.float === 0);
    const water = !!tp && rec.length > 10 && rec.some(x => x.can === -1) && rec.every(x => !(typeof x.can === 'number' && x.can >= 0) && x.bob === 0 && !x.spark) && rec.some(x => x.emote === 'pips' && x.pips === K.water);
    const iSwap = gr.findIndex(x => !x.pend), grow = !!pend0 && iSwap >= 0 && gr[iSwap].t <= 600 && gr.every(x => !x.flash && !x.spark && x.bob === 0) && gr.some(x => x.pop) && e.p.st === K.start + 1 && !e.p.pend;
    record('P16', size, still && water && grow && splitOk, `減少動態：水滴不浮 ${still}；澆水 ${rec.length} 格：壺只出現一下 ${rec.some(x => x.can === -1)}、落水滴 ${rec.filter(x => typeof x.can === 'number' && x.can >= 0).length} 格、葉子點 ${rec.filter(x => x.bob).length} 格、水珠 ${rec.some(x => x.emote === 'pips')}；` +
      `長大：${iSwap >= 0 ? gr[iSwap].t : '沒換'} ms 換樣子、白閃 ${gr.filter(x => x.flash).length} 格、亮點 ${gr.filter(x => x.spark).length} 格、階段 ${e.p.st}；` +
      `分株 ${yesS}：${sp.length} 格都是小芽 ${sp.every(x => x.st === 0)}、窗邊一次到位 ${sp.every(x => x.winN == null && x.win === BLOOM.buds.join(''))}、白閃 ${sp.filter(x => x.flash).length} 格、亮點 ${sp.filter(x => x.spark).length} 格、分過 ${eS.p.n} 次`);
    sink.errs.push(...errsOf(page).map(x => 'R: ' + x));
  } catch (e) { record('P16', size, false, 'exception ' + e.stack); }
  finally { await ctx.close(); }
}

// ---- S：分株（P11 簡化版；加速） ----------------------------------------------------
async function partS(browser, w, h, size, sink) {
  // dpr 2（跟手機一樣）：窗邊那五朵的花心各只有 1 格，dpr 1 時一格美術格只佔 1.3 個裝置像素，讀到的那一點常常混到花瓣的顏色（量不準，不是沒畫）
  const { ctx, page } = await newPage(browser, w, h, { dpr: 2 });
  const chk = async tag => { const s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push(`${tag} ${J(s)}`); };
  const wantK = { '390x664': 4, '375x548': 3, '430x932': 4, '360x640': 4 }[size] || null;
  const openAsk = async () => { const tp = await tapHot(page, x => x.id === 'plant'); const ok = await page.waitForSelector(ASK, { timeout: 3000 }).then(() => true, () => false); await sleep(450); return !!tp && ok; };
  const popGone = () => closePop(page);
  try {
    await ctx.route(REMOTE, r => r.abort());
    await openTitle(page, Q()); await seedRun(page, { idx: 1, money: 600 }); await openTitle(page, Q());
    const K = await C(page, () => JSON.parse(JSON.stringify(window.DipLabContent.v9.plant))), U = K.ui, SP = U.split;
    await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1000); await watch(page);
    const tag = await C(page, () => { const r = window.__lab.run; return r.seedKey + '#' + r.runNo; });
    let w0 = null;

    // ---------------- P18：五朵全開的樣子、小卡、確認單 ----------------
    try {
      await C(page, o => { window.__lab.plant.set(o); }, BLOOM); await sleep(450);
      const n0 = await PL(page), h0 = await hotsOf(page); w0 = await winPix(page); await shot(page, 'S-bloom', size);
      const opened = await openAsk();
      const c = await cardInfo(page), a = await askInfo(page), n1 = await PL(page); await chk('P18'); await shot(page, 'S-ask', size);
      const cbad = cardOk(c, wantK), want = [U.name + U.stages[5], fillN(U.flowers, 5), U.got];
      const txOk = !!c && J(c.text) === J(want) && J(c.sw) === J(['o open', 'o open', 'c open', 'o open', 'h open']) && J(c.got) === J(['no', 'no', 'no']) && lgOk(c, ['o', 'c', 'h']) &&
        J(c.gotTx) === J([ZH.c, ZH.o, ZH.h]) && J(c.gotSr) === '[]';
      const B = (a && a.btn) || {}, bOk = k => !!B[k] && B[k].in && B[k].top && B[k].h >= 44 && B[k].w >= 44;
      const askOk = !!a && a.title === SP.title && J(a.body) === J(SP.body) && bOk('plYes') && bOk('plNo') && bOk('close') && B.plYes.tx === SP.yes && B.plNo.tx === SP.no && a.minFont >= 12 && a.inView && !a.hitsPop && !a.hitsPot && a.scroll <= 1;
      const ok = n0.p.st === 5 && n0.now.st === 5 && n0.now.emote === null && n0.now.win === '' && h0.hots.length === 1 && h0.hots[0].id === 'plant' && opened && !cbad && txOk && askOk && n1.p.n === 0 && w0.read && w0.cores.every(x => !isCore(x.c));
      record('P18', size, ok, `五朵全開：頭上 ${n0.now.emote}、熱點 ${J(h0.hots.map(x => x.id))}、窗邊還沒有花 ${w0.cores.every(x => !isCore(x.c))}（畫布讀得到 ${w0.read}）；真點它 → 確認單 ${opened}；` +
        `小卡 ${c ? J(c.text) + ' 五朵 ' + J(c.sw) + ' 名牌 ' + J(c.lg.map(x => x[1])) + ' 開過的花 ' + J(c.got) + J(c.gotTx) + ' ' + J(c.rect) : '沒有'}${cbad ? '（' + cbad + '）' : ''}；` +
        `確認單 ${a ? `${J(a.rect)}（畫面 ${a.vw}×${a.vh}、整張在裡面 ${a.inView}）「${a.title}」${J(a.body)} 鈕 ${J(Object.keys(B).map(k => k + ':' + B[k].tx + ' ' + B[k].w + '×' + B[k].h))} 字 ${a.minFont}px、蓋到小卡 ${a.hitsPop}、蓋到盆 ${a.hitsPot}、裡面要捲 ${a.scroll}` : '沒有'}`);
    } catch (e) { record('P18', size, false, 'exception ' + e.stack); }

    // ---------------- P19：先留著、✕＝什麼都不變；開完花之後打完一位不長、不耗水 ----------------
    try {
      const raw0 = (await lsSave(page)).raw;
      const no = await tapReady(page, ASK + ' [data-a=plNo]', 3000); await sleep(350);
      const g1 = !(await page.$(ASK)), l1 = await lsSave(page), a1 = await PL(page); await popGone();
      const op2 = await openAsk();
      const x = await tapReady(page, ASK + ' [data-a=close]', 3000); await sleep(350);
      const g2 = !(await page.$(ASK)), l2 = await lsSave(page), a2 = await PL(page); await popGone(); await chk('P19');
      // 開完花之後打完一位
      const G = await playGuest(page, 2), a3 = await PL(page), h3 = await hotsOf(page), tb = (await toastsOf(page)).filter(t => Object.keys(U.toast).some(k => t.includes(U.toast[k]))).length;
      const keep = p => p.st === 5 && p.g === 0 && p.w === 0 && p.n === 0 && J(p.buds) === J(BLOOM.buds) && J(p.win) === '[]' && !p.pend;
      const ok = no && g1 && l1.raw === raw0 && keep(a1.p) && op2 && x && g2 && l2.raw === raw0 && keep(a2.p) && G.ok && keep(a3.p) && a3.p.at === `${tag}#2` && a3.p.heard === G.hands.n && a3.now.st === 5 && a3.now.emote === null && h3.hots.length === 1 && tb === 0;
      record('P19', size, ok, `「${SP.no}」${no} → 單收掉 ${g1}、存檔沒變 ${l1.raw === raw0}；再點它 ${op2}、✕ ${x} → 單收掉 ${g2}、存檔沒變 ${l2.raw === raw0}；` +
        `開完花再打完一位（${G.hands.n} 手）：階段 ${a3.p.st}／${a3.p.g}、水 ${a3.p.w}、at「${a3.p.at}」、聽了 ${a3.p.heard} 手、還沒演 ${J(a3.p.pend)}、盆栽的吐司 ${tb} 顆、熱點 ${J(h3.hots.map(x => x.id))}`);
    } catch (e) { record('P19', size, false, 'exception ' + e.stack); }

    // ---------------- P20：分株 ----------------
    try {
      const run0 = await C(page, () => JSON.stringify(window.__lab.run)), s0 = await saidN(page, U.ownerSplit), heard0 = (await PL(page)).p.heard;
      const op = await openAsk();
      const yes = await tapReady(page, ASK + ' [data-a=plYes]', 3000);
      await page.waitForFunction(() => { const p = window.__lab.plant.save(); return !!p && p.n === 1; }, null, { timeout: 3000 }).catch(() => {});
      await page.waitForFunction(t => (window.__plSaid || []).some(x => x.id === 'o' && x.t === t), U.ownerSplit, { timeout: 2500 }).catch(() => {});
      await sleep(450);
      const a = await PL(page), ls = await lsSave(page), c = await cardInfo(page), hs = await hotsOf(page), wp = await winPix(page), run1 = await C(page, () => JSON.stringify(window.__lab.run)), gone = !(await page.$(ASK));
      await chk('P20'); await shot(page, 'S-split', size);
      const said = (await saidN(page, U.ownerSplit)) - s0, p = a.p, cols = BLOOM.buds;
      const saveOk = p.st === 0 && p.g === 0 && p.w === 0 && J(p.buds) === '[]' && p.col === null && p.pend === null && p.n === 1 && J(p.got) === J({ c: 0, o: 1, h: 0 }) && p.last === 'o' && J(p.win) === J(cols) && p.heard === heard0 && p.wn === BLOOM.wn &&
        ls.has && ls.plant.n === 1 && ls.plant.st === 0 && J(ls.plant.win) === J(cols);
      const lookOk = !!a.now && a.now.st === 0 && a.now.win === cols.join('') && a.now.winN == null && a.now.emote === 'drop' && a.now.amp === 1 && a.fx === null && hs.hots.some(x => x.id === 'plant-drop') && hs.hots.some(x => x.id === 'plant');
      const cbad = cardOk(c, wantK), want = [U.name + U.stages[0], fillN(U.left[0], K.need[0]), U.dry, U.got];
      const cardOk2 = !cbad && J(c.text) === J(want) && J(c.got) === J(['no', 'o open', 'no']) && J(c.gotTx) === J([ZH.c, ZH.o, ZH.h]) && J(c.gotSr) === J([ZH.o]) && !c.lg.length;
      // 畫布：五個花心都畫出來、花瓣的顏色照每一朵、最上面那一列（y 40）是第三朵的花瓣（外框重量了，沒被裁掉）、再上面一列不是花
      const pixOk = wp.read && wp.cores.every(x => isCore(x.c)) && wp.petals.every((x, i) => isPetal(x.c, cols[i])) && isPetal(wp.top.c, cols[2]) && !!w0 && !same(wp.top.c, w0.top.c) && !isPetal(wp.above.c, cols[2]) && !isCore(wp.above.c);
      // 再澆：不換大壺
      await popGone();
      const tp = await tapHot(page, x => x.id === 'plant-drop'); await sleep(400); const aw = await PL(page); await popGone();
      // 重新整理：標題、來客畫面窗邊的花都還在
      await openTitle(page, Q()); await sleep(600); const nt = await PL(page), wt = await winPix(page);
      await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(900); await watch(page);
      const nn = await PL(page), wn2 = await winPix(page); await chk('P20 reload'); await shot(page, 'S-window', size);
      const reOk = !!nt.now && nt.now.win === cols.join('') && !!nn.now && nn.now.win === cols.join('') && nn.now.st === 0 && nn.p.w === K.water && wn2.cores.every(x => isCore(x.c)) && isPetal(wn2.top.c, cols[2]);
      const vis = wp.cores.filter(x => x.vis).length;
      record('P20', size, op && yes && gone && saveOk && lookOk && cardOk2 && pixOk && said === 1 && run0 === run1 && !!tp && aw.p.w === K.water && aw.p.wn === BLOOM.wn + 1 && reOk && vis === 5,
        `真點「${SP.yes}」${yes}、單收掉 ${gone}；存檔 ${J({ st: p.st, g: p.g, w: p.w, buds: p.buds, col: p.col, n: p.n, got: p.got, last: p.last, win: p.win })}（寫進去了 ${ls.has && ls.plant.n === 1}）；` +
        `畫的 ${a.now ? J({ st: a.now.st, win: a.now.win, emote: a.now.emote, amp: a.now.amp }) : '原本的'}、熱點 ${J(hs.hots.map(x => x.id))}；小卡 ${c ? J(c.text) + ' 開過的花 ' + J(c.got) + J(c.gotSr) : '沒有'}${cbad ? '（' + cbad + '）' : ''}；` +
        `窗邊：花心 ${J(wp.cores.map(x => x.c && x.c.join(',')))}（都偏黃 ${wp.cores.every(x => isCore(x.c))}、看得到 ${vis}/5）、花瓣照顏色 ${J(wp.petals.map((x, i) => cols[i] + ':' + isPetal(x.c, cols[i])))}、最上面那一列 ${J(wp.top.c)}（原本 ${J(w0 && w0.top.c)}）、再上面一列不是花 ${!isPetal(wp.above.c, cols[2]) && !isCore(wp.above.c)}（${J(wp.above.c)}）；` +
        `老闆「${U.ownerSplit}」${said} 次；這一趟沒變 ${run0 === run1}；再澆 ${!!tp}：水 ${aw.p.w}、澆過 ${aw.p.wn} 次；重新整理：標題窗邊 ${nt.now && nt.now.win}、來客畫面 ${nn.now && nn.now.win}（花心 ${wn2.cores.filter(x => isCore(x.c)).length}/5）`);
    } catch (e) { record('P20', size, false, 'exception ' + e.stack); }
    sink.errs.push(...errsOf(page).map(x => 'S: ' + x));
  } catch (e) { record('S', size, false, 'threw: ' + (e && e.stack || e)); }
  finally { await ctx.close(); }
}

// ---- T：分株的演出（不加速） ---------------------------------------------------------
async function partT(browser, w, h, size, sink) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: SHOTS ? 2 : 1 });
  const chk = async tag => { const s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push(`${tag} ${J(s)}`); };
  try {
    await openTitle(page, Q('')); await seedRun(page, { idx: 1, money: 600 }); await openTitle(page, Q(''));
    const K = await C(page, () => JSON.parse(JSON.stringify(window.DipLabContent.v9.plant))), U = K.ui;
    await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1500); await watch(page);
    await C(page, o => { window.__lab.plant.set(o); }, BLOOM); await sleep(450);
    const tp = await tapHot(page, x => x.id === 'plant'); const op = await page.waitForSelector(ASK, { timeout: 3000 }).then(() => true, () => false); await sleep(700);
    await C(page, () => { window.__plR = []; const t0 = Date.now(); window.__plRi = setInterval(() => { const L = window.__lab; if (L.screen() !== 'night') return;
      const p = L.plant.save(), v = L.plant.now(), e = L.plant.pop(), cv = e && e.querySelector('.pl-cv');
      let flash = false; if (cv) { const g = cv.getContext('2d'), a = g.getImageData(1, 1, 1, 1).data, b = g.getImageData(1, cv.height - 2, 1, 1).data; flash = a[0] > 240 && a[1] > 240 && a[2] > 240 && a[3] > 180 && b[0] > 240 && b[1] > 240 && b[2] > 240 && b[3] > 180; }
      window.__plR.push({ t: Date.now() - t0, n: p ? p.n : -1, st: v ? v.st : -1, win: v ? v.win : '', winN: v ? v.winN : null, spark: !!(v && v.spark), emote: v ? v.emote : null, pop: !!e, fx: L.plant.fx(), flash, tx: e ? (e.querySelector('.pl-t') || {}).textContent || '' : '' }); }, 30); });
    const yes = await tapReady(page, ASK + ' [data-a=plYes]', 3000), tY = Date.now();
    await sleep(700); await shot(page, 'T-split-700', size); await chk('P21 mid');
    // 演出中「下一位」點得到（確認單收掉之後）
    const goMid = await C(page, s => { const b = document.querySelector(s); if (!b) return false; const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !b.disabled && !!e && (e === b || b.contains(e)); }, GO);
    await sleep(1500); await shot(page, 'T-split-2200', size);
    await sleep(3000); await chk('P21');
    const all = await saidOf(page), rec = (await C(page, () => { clearInterval(window.__plRi); return window.__plR; })).filter(x => x.n === 1), said = all.filter(x => x.id === 'o' && x.t === U.ownerSplit), e = await PL(page);
    const other = all.filter(x => x.id === 'o' && x.t !== U.ownerSplit && x.at >= tY - 200 && x.at <= tY + 2200);   // 演出中（約 2 秒）老闆別的話
    const t1 = rec.length ? rec[0].t : 0, T = x => x.t - t1, cols = BLOOM.buds.join('');
    const old = rec.filter(x => x.st === 5), neu = rec.filter(x => x.st === 0), iSw = rec.findIndex(x => x.st === 0), sw = rec[iSw] || { t: 0 };
    const oldOk = old.length > 3 && old.every(x => x.fx === 'split' && x.win === '' && x.pop && T(x) < 700) && old.some(x => x.tx.includes(U.stages[5]));
    const ns = neu.filter(x => x.winN != null).map(x => x.winN), mono = ns.every((v, i) => i === 0 || v >= ns[i - 1]);
    const growOk = neu.length > 20 && neu.every(x => x.win === cols) && ns.length > 5 && ns[0] <= 2 && mono && new Set(ns).size >= 4 && Math.max.apply(null, ns) === 5 && neu.some(x => x.spark) && neu.some(x => x.tx.includes(U.stages[0]));
    const fl = rec.filter(x => x.flash), flashOk = fl.length > 0 && fl.every(x => x.st === 0 && x.t - sw.t <= 500);
    const last = rec[rec.length - 1] || {}, pops = rec.filter(x => x.pop), endOk = last.fx === null && last.winN == null && last.emote === 'drop' && last.pop && last.win === cols && pops.length > 0 && T(pops[pops.length - 1]) >= 2600;   // 自己分的＝小卡留到點掉（P5）
    const swT = iSw >= 0 ? T(sw) : -1, saidOk = said.length === 1 && Math.abs(said[0].at - tY) <= 600 && !/\bwait\b/.test(said[0].cls) && /\bowner\b/.test(said[0].cls) && other.length === 0;
    record('P21', size, !!tp && op && yes && goMid && oldOk && swT >= 350 && swT <= 900 && growOk && flashOk && endOk && saidOk && e.p.n === 1 && e.p.st === 0,
      `確定分株之後 ${rec.length} 格：還是開花的那一盆 ${old.length} 格（特寫也是舊的 ${old.some(x => x.tx.includes(U.stages[5]))}）→ +${swT} ms 換成小芽（特寫白閃 ${fl.length} 格 ${flashOk}）、窗邊一朵一朵點 ${J([...new Set(ns)])}、亮點 ${neu.filter(x => x.spark).length} 格；` +
      `小卡到 +${pops.length ? T(pops[pops.length - 1]) : '沒'} ms 還在（留到點掉）；收尾 ${J({ fx: last.fx, winN: last.winN, emote: last.emote, pop: last.pop })}；演出中「下一位」點得到 ${goMid}；老闆那一句 ${said.length} 次（按下去之後 ${said.length ? said[0].at - tY : '-'} ms、${said.length ? said[0].cls : '-'}）、演出中老闆別的話 ${J(other.map(x => x.t))}`);
    sink.errs.push(...errsOf(page).map(x => 'T: ' + x));
  } catch (e) { record('P21', size, false, 'exception ' + e.stack); }
  finally { await ctx.close(); }
}

// ---- H：老闆提醒澆水（P6；不加速＝真人的速度，泡泡等點） -------------------------------
async function partH(browser, w, h, size, sink) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: SHOTS ? 2 : 1 });
  const chk = async tag => { const s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push(`${tag} ${J(s)}`); };
  try {
    await openTitle(page, Q('')); await seedRun(page, { idx: 1, money: 600 }); await openTitle(page, Q(''));
    const K = await C(page, () => JSON.parse(JSON.stringify(window.DipLabContent.v9.plant))), U = K.ui;
    await jsClick(page, '[data-a=cont]'); await nightReady(page); await watch(page);
    // 水滴剛出來的這一位：還沒白送走任何一位＝不提醒
    await sleep(6500);
    const s0 = await saidN(page, U.ownerHint), p0 = await PL(page);
    // 送走這一位（沒澆）
    const G = await playGuest(page, 2), tN = Date.now(); await watch(page);
    const p1 = await PL(page);
    await dropOwner(page, U.ownerHint, 9000);                                            // v143 S-11 一次一件：老闆這一位先講的那句（盲選、委託…）等點；真人點掉，提醒澆水才輪得到
    const got = await page.waitForFunction(t => (window.__plSaid || []).some(x => x.id === 'o' && x.t === t), U.ownerHint, { timeout: 22000 }).then(() => true, () => false);
    const dt = Date.now() - tN + 900; await sleep(800);
    const b = await C(page, ([t, s]) => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => x.textContent.includes(t)), go = document.querySelector(s), r = go && go.getBoundingClientRect(), top = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
      const q = e && e.getBoundingClientRect(), hb = window.__lab.stage.host.getBoundingClientRect();
      return { on: !!e, wait: !!e && e.classList.contains('wait'), font: e ? parseFloat(getComputedStyle(e).fontSize) : 0, inStage: !!q && q.left >= hb.left - 1 && q.right <= hb.right + 1 && q.top >= hb.top - 1 && q.bottom <= hb.bottom + 1, goOk: !!go && !go.disabled && !!top && (top === go || go.contains(top)) }; }, [U.ownerHint, GO]);
    const p2 = await PL(page), ls = await lsSave(page); await chk('P22'); await shot(page, 'H-hint', size);
    // 泡泡在的時候點水滴：照樣澆、泡泡收掉
    const tp = await tapHot(page, x => x.id === 'plant-drop'); await sleep(600);
    const p3 = await PL(page), bub = await C(page, t => [...document.querySelectorAll('.ds-say.owner')].some(x => x.textContent.includes(t)), U.ownerHint);
    await closePop(page);
    await tapSay(page, '.ds-say.wait', 400).catch(() => {});
    // 一輩子一次：再乾、白送走過好幾位，重進來客畫面也不再講
    await C(page, () => { window.__lab.plant.set({ w: 0, seen: 4 }); window.__lab.go('night'); }); await nightReady(page); await watch(page); await sleep(7000);
    const s2 = await saidN(page, U.ownerHint), p4 = await PL(page); await chk('P22 again');
    const ok = s0 === 0 && p0.p.seen === 0 && p0.p.hint === false && p0.now.emote === 'drop' && G.ok && p1.p.seen === 1 && p1.p.w === 0 && got && dt >= 3000 && b.on && !b.wait && b.font >= 12 && b.inStage && b.goOk && p2.p.hint === true && ls.has && ls.plant.hint === true &&
      !!tp && p3.p.w === K.water && p3.p.wn === 1 && !bub && s2 === 1 && p4.p.hint === true && p4.now.emote === 'drop';
    record('P22', size, ok, `水滴剛出來的那一位（等 6.5 秒）：提醒 ${s0} 次、白送走 ${p0.p.seen} 位；送走他（沒澆）之後白送走 ${p1.p.seen} 位 → 進來客畫面約 ${dt} ms 老闆「${U.ownerHint}」${got}；` +
      `泡泡 ${J(b)}、存檔記著 ${p2.p.hint}／${ls.has && ls.plant.hint}；泡泡在的時候真點水滴 ${!!tp} → 水 ${p3.p.w}、泡泡還在 ${bub}；之後再乾、重進來客畫面等 7 秒：一共講了 ${s2} 次`);
    sink.errs.push(...errsOf(page).map(x => 'H: ' + x));
  } catch (e) { record('P22', size, false, 'exception ' + e.stack); }
  finally { await ctx.close(); }
}

// ---- V：記帳的邊界（加速） -----------------------------------------------------------
async function partV(browser, w, h, size, sink) {
  // P23：舊存檔（打過別趟、沒有 plant 鍵）
  { const { ctx, page } = await newPage(browser, w, h);
    try {
      await openTitle(page, Q()); await seedRun(page, { idx: 0, money: 600 });
      await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.runs = [{ seedKey: '20261105', runNo: 1, ace: 'pearl', reached: 6, why: 'lose' }]; delete s.plant; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); });
      await openTitle(page, Q()); const K = await C(page, () => JSON.parse(JSON.stringify(window.DipLabContent.v9.plant)));
      const l0 = await lsSave(page), runs = await C(page, () => (window.__lab.save.runs || []).length);
      await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1000);
      const n = await PL(page), hs = await hotsOf(page), l1 = await lsSave(page), pos = await C(page, () => window.__lab.run.pos), s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push('P23 ' + J(s));
      const ok = !l0.has && runs === 1 && pos === 1 && !!n.now && n.now.st === K.start && n.now.st === 1 && n.now.emote === 'drop' && n.now.amp === 2 && n.now.tap === true && hs.hots.some(x => x.id === 'plant-drop') && !l1.has;
      record('P23', size, ok, `打過 ${runs} 趟、存檔沒有 plant 鍵 ${!l0.has}：第 ${pos} 位的來客畫面 ${n.now ? `階段 ${n.now.st}、頭上 ${n.now.emote}（大小 ${n.now.amp}）` : '原本的畫法'}、熱點 ${J(hs.hots.map(x => x.id))}；還沒澆＝存檔有 plant 鍵 ${l1.has}`);
      sink.errs.push(...errsOf(page).map(x => 'V1: ' + x));
    } catch (e) { record('P23', size, false, 'exception ' + e.stack); }
    finally { await ctx.close(); } }
  // P24：教學那一場（老闆帶的那場）不算。教學只在序章那一場（序章最後「看向老闆」那一條路；ui.js beginFight：r.prologue 還是 pending 才開教學，
  //   一般的一位就算存檔種了 tut，按「下一位」開打時 r.tut 會換成 false）。所以走真的序章、選教學那條路，打到一半直接結算（r.tut 還是 true），盆栽什麼都不記
  { const { ctx, page } = await newPage(browser, w, h);
    try {
      await openTitle(page, Q());
      await page.click((await page.$('[data-a=quiet]')) ? '[data-a=quiet]' : '[data-a=push]');
      const got = await prologueToDuel(page, 'tut'); const dr = await duelReady(page, 30000); await sleep(400);
      const t0 = await C(page, () => { const r = window.__lab.run; return { tut: r.tut, pro: r.prologue }; }), hd0 = await hotsOf(page), n0 = await PL(page);
      await resolveHands(page, 2); const hd = await handsOf(page);
      const t1 = await C(page, () => window.__lab.run.tut);
      await C(page, () => window.__lab.forceWin()); await sleep(1500);
      const a = await PL(page), ha = await hotsOf(page), ls = await lsSave(page), s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push('P24 ' + J(s));
      const ok = got && dr && t0.tut === true && t0.pro === 'pending' && t1 === true && hd.n > 0 && n0.now === null && !hd0.hots.length && a.now === null && !ha.hots.length &&
        !!a.p && a.p.at === '' && a.p.heard === 0 && a.p.w === 0 && a.p.g === 0 && !a.p.pend && !a.pop && !ls.has;
      record('P24', size, ok, `序章選教學那條路 ${got}、進對決 ${dr}（run.tut ${t0.tut}、序章 ${t0.pro}；結算前 tut ${t1}）；那一場出了 ${hd.n} 手、打完：at「${a.p && a.p.at}」、聽了 ${a.p && a.p.heard} 手、階段 ${a.p && a.p.st}／${a.p && a.p.g}、存檔有 plant 鍵 ${ls.has}；畫法 ${a.now === null ? '原本的' : J(a.now)}、熱點 ${ha.hots.length}`);
      sink.errs.push(...errsOf(page).map(x => 'V2: ' + x));
    } catch (e) { record('P24', size, false, 'exception ' + e.stack); }
    finally { await ctx.close(); } }
  // P25–P26：重新整理、對決中點它、重看教學、試玩
  { const { ctx, page } = await newPage(browser, w, h);
    const snap = async () => { const p = (await PL(page)).p; return J({ at: p.at, heard: p.heard, ear: p.ear, w: p.w, st: p.st, g: p.g, pend: p.pend, buds: p.buds }); };
    try {
      await openTitle(page, Q()); await seedRun(page, { idx: 1, money: 600 }); await openTitle(page, Q());
      const K = await C(page, () => JSON.parse(JSON.stringify(window.DipLabContent.v9.plant)));
      await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1000);
      const tag = await C(page, () => { const r = window.__lab.run; return r.seedKey + '#' + r.runNo; });
      const tpW = await tapHot(page, x => x.id === 'plant-drop'); await sleep(400);                 // 先澆水（土濕＝這一位會算）
      // ---------------- P25：打完那一刻重新整理，回來不重算 ----------------
      try {
        await tapReady(page, GO, 8000); const dr = await duelReady(page, 30000); await sleep(300);
        await resolveHands(page, 2); const hd = await handsOf(page);
        await C(page, () => window.__lab.forceWin()); const rw = await waitScreen(page, 'reward', 20000); await sleep(500);
        const a = await snap(), ls1 = (await lsSave(page)).raw;
        await openTitle(page, Q()); const lt = (await lsSave(page)).raw;
        await jsClick(page, '[data-a=cont]'); const rw2 = await waitScreen(page, 'reward', 20000); await sleep(600);
        const b = await snap();
        await passLoot(page); await nightReady(page); await sleep(900);
        const c = JSON.parse(await snap()), A = JSON.parse(a);
        const ok = !!tpW && dr && rw && rw2 && hd.n > 0 && A.at === `${tag}#2` && A.w === K.water - 1 && A.st === K.start + 1 && !!A.pend && lt === ls1 && b === a && c.at === A.at && c.w === A.w && c.st === A.st && c.g === A.g && c.heard === A.heard && c.pend === null;
        record('P25', size, ok, `打完（領獎畫面）${a}；重新整理後存檔一樣 ${lt === ls1}、接回領獎 ${rw2}：${b}；回來客畫面 ${J(c)}`);
      } catch (e) { record('P25', size, false, 'exception ' + e.stack); }
      // ---------------- P26：對決中點盆栽那一塊；重看教學、試玩不算 ----------------
      try {
        await tapReady(page, GO, 8000); const dr = await duelReady(page, 30000); await sleep(400);
        const b = await snap(), n0 = await C(page, () => window.__lab.duel().n), wh = await C(page, () => { const st = window.__lab.stage, p = st.shop.pick(276, 248), q = st.shop.pick(276, 222); return [p ? p.id + ':' + (p.action || '') : null, q ? q.id + ':' + (q.action || '') : null]; });
        const pts = [[276, 248], [276, 238], [276, 222], [270, 232]]; let tapped = 0;
        for (const [x, y] of pts) { if (await tapArt(page, x, y)) tapped++; await sleep(180); }
        await C(page, () => { window.__lab.stageAction('plant'); }); await sleep(300);               // 就算有人直接送這個動作（畫面外點不到的尺寸也釘住）
        const st = await C(page, () => ({ scr: window.__lab.screen(), pop: !!window.__lab.plant.pop(), dom: document.querySelectorAll('.pl-pop').length, modal: !!document.querySelector('.lb-modal'), sheet: !!document.querySelector('.lb-sheet.float'), n: window.__lab.duel().n, hots: window.__lab.stage.hotspots().filter(x => x.action === 'plant').length }));
        const a = await snap();
        await C(page, () => window.__lab.forceWin()); await waitScreen(page, 'reward', 20000); await sleep(500); await passLoot(page); await nightReady(page); await sleep(900);
        // 重看教學：開起來、跳過、自動打完，回來客畫面
        const r0 = await snap();
        await C(page, () => { window.__lab.replayTutorial(); });
        const rp = await page.waitForFunction(() => window.__lab.screen() === 'duel' && window.DipLabTut.active(), null, { timeout: 15000 }).then(() => true, () => false);
        await sleep(500); await C(page, () => { const b2 = document.querySelector('.tut-skip'); if (b2 && !b2.hidden) b2.click(); else window.DipLabTut.skip(); }); await sleep(400);
        await C(page, () => { window.__lab.force({ kind: 'counter', toE: 99, toP: 0 }); if (window.DipLabDuel.autoplay) window.DipLabDuel.autoplay('thoughtful'); });
        const back = await waitScreen(page, 'night', 60000); await C(page, () => { window.__lab.force(null); }); await sleep(900);
        const r1 = await snap();
        // 試玩的測試對決：打完停在大章、不結算
        await C(page, () => { window.__lab.duelLab.start({}); }); const ld = await duelReady(page, 30000); await sleep(300);
        await resolveHands(page, 2); await C(page, () => window.__lab.forceWin()); await sleep(600);
        const ended = await C(page, () => !!window.__lab.duelLab.ended), l1 = await snap();
        const s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push('P26 ' + J(s));
        const ok = dr && st.scr === 'duel' && !st.pop && !st.dom && !st.modal && !st.sheet && st.n === n0 && st.hots === 0 && a === b && wh[0] === null && wh.every(x => x == null || !/:plant$/.test(x)) && rp && back && r1 === r0 && ld && ended && l1 === r0;
        record('P26', size, ok, `對決中：那一塊 pick ${J(wh)}、真點 ${tapped}/${pts.length} 下（畫面外＝沒點）＋直接送動作 → 畫面 ${st.scr}、小卡 ${st.pop}／${st.dom}、規則卡 ${st.modal}、面板 ${st.sheet}、手數 ${n0}→${st.n}、盆栽熱點 ${st.hots}、存檔沒變 ${a === b}；` +
          `重看教學 ${rp}、打完回來客 ${back}：沒變 ${r1 === r0}；試玩的測試對決 ${ld}、打完 ${ended}：沒變 ${l1 === r0}（${l1}）`);
      } catch (e) { record('P26', size, false, 'exception ' + e.stack); }
      sink.errs.push(...errsOf(page).map(x => 'V3: ' + x));
    } catch (e) { record('V', size, false, 'threw: ' + (e && e.stack || e)); }
    finally { await ctx.close(); } }
}

// ---- W：切磋那一盤不算（加速；?crowd=1&enc=force＝這一位一定有熟客邀你切磋） ---------------------------
async function partW(browser, w, h, size, sink) {
  const { ctx, page } = await newPage(browser, w, h);
  const snap = async () => { const p = (await PL(page)).p; return J({ at: p.at, heard: p.heard, ear: p.ear, w: p.w, st: p.st, g: p.g, pend: p.pend, buds: p.buds, seen: p.seen }); };
  try {
    const q = Q('&crowd=1&enc=force');
    await openTitle(page, q); await seedRun(page, { idx: 1, money: 600, seen: { crowdIntro: true, expertIntro: true, v8blind: true, v8ask: true } }); await openTitle(page, q);
    const K = await C(page, () => JSON.parse(JSON.stringify(window.DipLabContent.v9.plant)));
    await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(800);
    const tp = await tapHot(page, x => x.id === 'plant-drop'); await sleep(400);              // 土濕：真的算的話會長一格、耗一格水
    const b = await snap(), pos0 = await C(page, () => window.__lab.run.pos);
    // 小卡停到點掉才收（v143），蓋著半個舞台：先點小卡收掉它（倒水那 1.2 秒點了不算），熟客才看得到、點得到
    for (let k = 0; k < 12 && await page.$('.pl-pop.on'); k++) { await tapAt(page, '.pl-pop'); await sleep(350); }
    // 等他在店裡逛、站好，真點他 → 邀請面板 → 來一盤（每一手都照「他贏」：打輸了直接回來客畫面）
    let roam = null; const t0 = Date.now();
    while (!roam && Date.now() - t0 < 25000) {
      const e = await C(page, () => window.__lab.crowd.enc());
      if (e && e.ui && e.ui.phase === 'roam') { const sl = (await C(page, () => window.__lab.crowd.state())).slots.find(x => x.on && x.who === e.ui.who && !x.hidden && x.phase === 'stay' && !x.walking && x.y >= 150); if (sl) roam = { who: e.ui.who, slot: sl.slot }; }
      if (!roam) await sleep(150);
    }
    let sheet = false;
    for (let k = 0; k < 3 && roam && !sheet; k++) { await tapHot(page, new Function('x', `return x.id === 'cw-${roam.slot}'`)); sheet = await page.waitForSelector('.lb-sheet.float.enc', { timeout: 3000 }).then(() => true, () => false); }
    await C(page, () => window.__lab.force({ kind: 'counter', toE: 0, toP: 99 }));
    const yes = sheet && await tapReady(page, '.lb-sheet.float.enc [data-a=encYes]', 4000);
    const dr = yes && await duelReady(page, 30000); await sleep(400);
    const enc = await C(page, () => window.DipLabEngine.encPending(window.__lab.run));
    const mid = await snap();
    await C(page, () => window.DipLabDuel.autoplay && window.DipLabDuel.autoplay('thoughtful'));
    const back = await waitScreen(page, 'night', 60000); await C(page, () => window.__lab.force(null)); await sleep(900);
    const a = await snap(), st = await C(page, () => { const r = window.__lab.run; return { pos: r.pos, spar: r.spar ? r.spar.state : null }; }), ls = await lsSave(page);
    const s1 = await noScroll(page); if (!scrollOk(s1)) sink.scroll.push('P29 ' + J(s1));
    const ok = !!tp && JSON.parse(b).w === K.water && !!roam && sheet && !!yes && dr && enc === 'fighting' && back && st.pos === pos0 && a === b && mid === b && ls.has && J({ w: ls.plant.w, at: ls.plant.at, heard: ls.plant.heard, g: ls.plant.g }) === J({ w: K.water, at: JSON.parse(b).at, heard: JSON.parse(b).heard, g: JSON.parse(b).g });
    record('P29', size, ok, `澆了水 ${!!tp}；熟客 ${roam ? roam.who : '沒等到'} 邀請 ${sheet}、來一盤 ${!!yes} → 對決 ${dr}（引擎 ${enc}）、打完回來客畫面 ${back}（切磋 ${st.spar}、還在第 ${st.pos} 位）：打之前 ${b}、打完 ${a}`);
    sink.errs.push(...errsOf(page).map(x => 'W: ' + x));
  } catch (e) { record('P29', size, false, 'exception ' + e.stack); }
  finally { await ctx.close(); }
}

// ---- E：一條龍（加速）：小苗 → 澆水 → 真的打三位 → 水滴再出來 →（跳到差一朵）→ 全開 → 分株 → 新的一盆長高 ----
async function partE(browser, w, h, size, sink) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: 2, watchStorage: true });   // dpr 2：同 partS（窗邊花心那一格才讀得準）
  const chk = async tag => { const s = await noScroll(page); if (!scrollOk(s)) sink.scroll.push(`${tag} ${J(s)}`); };
  try {
    await ctx.route(REMOTE, r => r.abort());
    await openTitle(page, Q()); await seedRun(page, { idx: 0, money: 600 }); await openTitle(page, Q());
    const K = await C(page, () => JSON.parse(JSON.stringify(window.DipLabContent.v9.plant))), U = K.ui, PT = Object.keys(U.toast).map(k => U.toast[k]);
    const plantToasts = async () => (await toastsOf(page)).filter(t => PT.some(x => t.includes(x)));
    const water = async () => { const tp = await tapHot(page, x => x.id === 'plant-drop'); await sleep(400); await closePop(page); return !!tp; };
    const steps = []; let ok = true; const want = (name, cond, tx) => { steps.push(`${name} ${cond ? '✓' : '✗'}${tx ? '（' + tx + '）' : ''}`); if (!cond) ok = false; };
    try {
      await jsClick(page, '[data-a=cont]'); await nightReady(page); await sleep(1000); await watch(page);
      const run0 = await C(page, () => { const r = window.__lab.run; return { seed: r.seedKey, no: r.runNo }; });
      const n1 = await PL(page), l1 = await lsSave(page);
      want('第 1 位：還沒開', n1.now === null && !l1.has);
      const g1 = await playGuest(page, 2), n2 = await PL(page); await chk('E g1');
      want('送走第 1 位：水滴', g1.ok && !!n2.now && n2.now.emote === 'drop' && n2.now.amp === 2 && n2.p.st === K.start && n2.p.w === 0 && n2.p.seen === 0, `階段 ${n2.p.st}`);
      want('澆水', (await water()) && (await PL(page)).p.w === K.water);
      const g2 = await playGuest(page, 3), n3 = await PL(page), t3 = await plantToasts(); await chk('E g2');
      want('真的打完第 2 位：長高', g2.ok && n3.p.st === K.start + 1 && n3.p.g === 0 && n3.p.w === K.water - 1 && n3.now.st === K.start + 1 && n3.p.pend === null && t3.length === 1 && t3[0].includes(U.toast.leaf), `階段 ${n3.p.st}／${n3.p.g} 水 ${n3.p.w} 吐司 ${J(t3)}`);
      const g3 = await playGuest(page, 3), n4 = await PL(page); await chk('E g3');
      want('第 3 位：多一片葉', g3.ok && n4.p.st === 2 && n4.p.g === 1 && n4.p.w === K.water - 2 && n4.now.emote === null, `階段 ${n4.p.st}／${n4.p.g} 水 ${n4.p.w}`);
      const g4 = await playGuest(page, 3), n5 = await PL(page), t5 = await plantToasts(), h5 = await hotsOf(page); await chk('E g4'); await shot(page, 'E-dry-again', size);
      want('第 4 位：換大盆；澆完打了三位＝水用完、水滴再出來', g4.ok && n5.p.st === 3 && n5.p.g === 0 && n5.p.w === 0 && n5.now.emote === 'drop' && n5.now.amp === 1 && h5.hots.some(x => x.id === 'plant-drop') && t5.length === 2 && t5[1].includes(U.toast.pot), `階段 ${n5.p.st}／${n5.p.g} 水 ${n5.p.w} 頭上 ${n5.now.emote} 吐司 ${J(t5)}`);
      // 跳到差一朵全開（四朵開了、第五朵還是花苞）
      const buds = ['h', 'c', 'o', 'h', 'h'];
      await C(page, b => { window.__lab.plant.set({ st: 4, g: 4, w: 0, buds: b }); }, buds); await sleep(350);
      want('（存檔跳到第 4 階最後一格）澆水', (await water()) && (await PL(page)).p.w === K.water);
      await C(page, () => { const L = window.__lab; L.plant.tick(['h', 'h', 'c'], 'e2e#bloom'); L.go('night'); }); await nightReady(page); await sleep(1100); await watch(page);
      const n6 = await PL(page), t6 = await plantToasts(), h6 = await hotsOf(page); await chk('E bloom'); await shot(page, 'E-bloom', size);
      want('再送走一位：五朵全開', n6.p.st === 5 && n6.p.col === 'h' && J(n6.p.buds) === J(buds) && n6.now.st === 5 && n6.now.emote === null && h6.hots.length === 1 && t6.some(t => t.includes(U.toast.bloom)), `階段 ${n6.p.st} 整盆 ${n6.p.col} 吐司 ${J(t6.slice(-1))}`);
      await page.waitForFunction(() => !window.__lab.plant.pop() && !document.querySelector('.lb-toast:not(.out)'), null, { timeout: 8000 }).catch(() => {});
      const w0 = await winPix(page);
      const tp = await tapHot(page, x => x.id === 'plant'); const op = await page.waitForSelector(ASK, { timeout: 3000 }).then(() => true, () => false); await sleep(450);
      const yes = await tapReady(page, ASK + ' [data-a=plYes]', 3000); await sleep(700);
      const n7 = await PL(page), w7 = await winPix(page), c7 = await cardInfo(page); await chk('E split'); await shot(page, 'E-split', size);
      want('點它、分株：小芽、窗邊開花', !!tp && op && yes && n7.p.st === 0 && n7.p.n === 1 && J(n7.p.got) === J({ c: 0, o: 0, h: 1 }) && J(n7.p.win) === J(buds) && n7.now.win === buds.join('') && n7.now.emote === 'drop' &&
        w0.cores.every(x => !isCore(x.c)) && w7.cores.every(x => isCore(x.c)) && w7.petals.every((x, i) => isPetal(x.c, buds[i])) && !!c7 && J(c7.got) === J(['no', 'no', 'h open']) && J(c7.gotSr) === J([ZH.h]), `分過 ${n7.p.n} 次、開過的花 ${J(n7.p.got)}、窗邊 ${n7.now.win}、花心 ${w7.cores.filter(x => isCore(x.c)).length}/5 ${J(w7.cores.map(x => x.c && x.c.join(',')))}、花瓣照顏色 ${J(w7.petals.map((x, i) => buds[i] + ':' + isPetal(x.c, buds[i])))}、分之前沒有花心 ${w0.cores.every(x => !isCore(x.c))}、小卡 ${c7 ? J(c7.got) : '沒有'}`);
      await closePop(page);
      want('新的一盆：澆水（還是夠 3 位）', (await water()) && (await PL(page)).p.w === K.water);
      await C(page, () => { const L = window.__lab; L.plant.tick(['c', 'c', 'o'], 'e2e#next'); L.go('night'); }); await nightReady(page); await sleep(1100);
      const n8 = await PL(page); await chk('E next');
      want('再送走一位：新的一盆長高', n8.p.st === 1 && n8.p.g === 0 && n8.p.w === K.water - 1 && n8.p.n === 1 && J(n8.p.win) === J(buds) && n8.now.win === buds.join(''), `階段 ${n8.p.st}／${n8.p.g}`);
      const hintN = await saidN(page, U.ownerHint), run1 = await C(page, () => { const r = window.__lab.run; return { seed: r.seedKey, no: r.runNo, pos: r.pos }; });
      want('整段都有澆：老闆沒提醒過', hintN === 0 && n8.p.hint === false);
      record('P27', size, ok && run1.seed === run0.seed && run1.no === run0.no && run1.pos === 5, steps.join('；') + `；這一趟到第 ${run1.pos} 位、一共澆 ${n8.p.wn} 次`);
    } catch (e) { record('P27', size, false, steps.join('；') + '；exception ' + e.stack); }
    // ---------------- P28：寫過的 localStorage 鍵都在白名單裡 ----------------
    try {
      const ks = await C(page, () => ({ set: [...new Set(window.__lsKeys || [])], have: Object.keys(localStorage) })), bad = ks.set.concat(ks.have).filter(k => !ALLOWED_LS.has(k));
      record('P28', size, ks.set.includes('dipGameLab_v1') && !bad.length, `寫過的鍵 ${J(ks.set)}、現在有的 ${J(ks.have)}${bad.length ? '；白名單外：' + J([...new Set(bad)]) : '；都在白名單裡'}`);
    } catch (e) { record('P28', size, false, 'exception ' + e.stack); }
    sink.errs.push(...errsOf(page).map(x => 'E: ' + x));
  } catch (e) { record('E', size, false, 'threw: ' + (e && e.stack || e)); }
  finally { await ctx.close(); }
}

async function runSize(browser, w, h, first) {
  const size = `${w}x${h}`, sink = { scroll: [], errs: [] };
  if (PARTS.has('A')) await partA(browser, w, h, size, sink);
  if (PARTS.has('B')) await partB(browser, w, h, size, sink);
  if (PARTS.has('D')) await partD(browser, w, h, size, sink);
  if (PARTS.has('X')) await partX(browser, w, h, size, sink);
  if (PARTS.has('O')) await partO(browser, w, h, size, sink);
  if (PARTS.has('R') && first) await partR(browser, w, h, size, sink);
  if (PARTS.has('S')) await partS(browser, w, h, size, sink);
  if (PARTS.has('T')) await partT(browser, w, h, size, sink);
  if (PARTS.has('H')) await partH(browser, w, h, size, sink);
  if (PARTS.has('V')) await partV(browser, w, h, size, sink);
  if (PARTS.has('W')) await partW(browser, w, h, size, sink);
  if (PARTS.has('E')) await partE(browser, w, h, size, sink);
  record('P17', size, !sink.scroll.length && !sink.errs.length, (sink.scroll.length ? '捲動：' + sink.scroll.join('、') : '每一步都不捲動') + '；' + (sink.errs.length ? '主控台錯誤／本機 404：' + sink.errs.slice(0, 4).join(' | ') : '主控台 0 錯誤、本機 0 個 404'));
}

const browser = await launch();
try { let first = true; for (const [w, h] of SIZES) { await runSize(browser, w, h, first); first = false; } }
finally { await browser.close(); if (HEAD_SRV) { try { HEAD_SRV.srv.kill(); } catch (_) { /* 已經關了 */ } } }
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS` + (failed.length ? `，FAIL：${failed.map(r => '#' + r.n + '[' + r.size + ']').join(' ')}` : ''));
process.exit(failed.length ? 1 : 0);

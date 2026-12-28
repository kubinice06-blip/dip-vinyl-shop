// game-lab/tests/e2e-v8.mjs：v8「唱片行本身要好玩」的畫面（dev/v8/SPEC.md r2 §6；施工筆記 dev/v8/build/NOTES-U1.md）
// 跑法：LAB_BASE=http://localhost:8790 LAB_SIZES=390x664,375x548 node game-lab/tests/e2e-v8.mjs
//       V8_ONLY=U1,U2 只跑幾項；V8_SHOTS=<資料夾>＝截圖放哪（預設 scratchpad v8/shots/u1）；沒給 LAB_SIZES＝四個尺寸
//
// 第一部分（唱片籤；第 3 棒）：
//   U1  手牌的籤：帶籤的每一張封面左下角一行小字（字＝C.v8.ui.tag、class＝那一種、跟 view().tags／duel.pTag／run.tag 一致；沒籤的、王牌沒有）；
//       字級 ≥10、顏色照那一種（首版深紅、近全新青綠、簽名藍黑；不是金色）、白底；疊著時露出來的那一條整個看得到（左、中、右三點都點得到籤本身）；
//       讀屏字（封面鈕 aria-label 接「・籤名」）；打開一張：屬性鈕不蓋到任何籤、小標（.v7c）跟籤不相交、牌桌你那格也掛著那張的籤
//   U1b 休息中的牌（第 2 輪起）：籤疊在休息籤上面（橫籤、兩行籤兩種），兩個都整個看得到、不相交
//   U2  結果框：首版剋中＝數字後面一顆「首版 +n」（n＝clash 事件的 tag.n）、近全新被剋＝「近全新 −n」、簽名剋中＝另起一行「簽名：算你看穿」＋「看穿」的章照走；
//       小籤與那一行在結果框裡、不蓋數字；下一手：上一手那行一樣掛著、上一手小列你那張的專輯名前面掛籤（他那張沒有）；
//       簽名也算翻面的觸發（王牌出過、翻面等條件時，他照實出、你簽名剋中＝encore via 'sign'，簽名那句在翻面那句上面、都在框裡）
//   U3  唱片資訊：手牌長按＝三軸下面多一行「首版：剋中多扣 2，被剋多扣 1。」（數字照這一場的快照）；上一手小列你那張有、他那張沒有
//   U4  戰利品列（新的一趟第一次）：翻開前沒有籤、翻開後只有 pending.tags 那一張有（近全新）；等點的小提示（v8.1 R2：帶籤那張翻開就出，老闆第一次那句排在它後面；字＝C.v8.ui.tipTag、圈著那張的籤、
//       過 3 秒還在、那句還沒說）；點一下收掉、記成看過 → 那句接著說；收下那張＝包包裡帶著同一種籤
//   U5  包包、上場面板、賣給老闆：每一張的籤＝run.tag（沒籤的沒有）、字級 ≥9、在封面裡、讀屏字；包包點帶籤那張＝唱片資訊那一行
//   U6  對決裡的備援小提示：沒看過 tip_v8tag、手牌有帶籤的 → 圈著那張的籤、字＝tipTag、等點（過 3 秒還在）；點了收掉、記成看過（對決裡的小提示照 tutorial.js 現行：停滿 READ_MS 就算看過）；下一場不再出
//   U7  v8 關（沒有快照的一趟）：包包、對決、上場面板一個 .v8t／.v8c 都沒有；duel 沒有 v8／pTag；view() 沒有 tags
//
// 第二部分（盲選、委託、第一次；第 4 棒；施工筆記 dev/v8/build/NOTES-U2.md；截圖 V8_SHOTS2，預設 scratchpad v8/shots/u2）：
//   U8  盲選（第 9 位，那一包帶籤）：新進那箱上有牛皮紙小包（stage blindState）；真點箱子 → 抽屜第一格是那一包（三個手寫詞＝blindView.words、價錢、「買下拆開」、縮圖列第一格牛皮紙）；
//       買 → 拆紙（≤1.2 秒、拆的時候吐司還沒出）→ 那一格換成翻開那張（帶籤＝封面那顆籤）、進包包、吐司；關抽屜＝小包不在了。
//   U8b 點一下略過拆紙（點了 0.3 秒內就翻開、吐司出）；小包真的畫在舞台上（開／關那一塊的像素不一樣）。U8c 減少動態：小包不晃、買了直接翻開（沒有拆紙那一層）
//   U9  委託（活店 &crowd=1、有聲音〔假播放器〕、冷知識保證段講過了）：熟客頭上「！」→ 點他 → 三段（每段等點；▶ 放的是目標那張、按 ▶ 不換句）→ 第三段（名字開頭）出現＝「！」收掉、記成聽過
//       （v8.6 Y1：▶ 自己一格 ≥36×28、不碰字、不在泡泡中央三分之一；按完 ▶ 點泡泡正中間＝下一句）
//       （v8.5 X8：點熟客那一串改成第三段才記；第二段時「！」還在、存檔還沒有 told）
//       → 點那一箱（翻箱子不算）→ 買 → 確認（先留著／交給老闆）→ 換籤面板（只有 swap 裡的能點）→ 點一張＝換好籤、退錢、吐司；整件 ≤6 下；關抽屜＝細條、「！」都不在
//   U10 這份存檔第一次點熟客（v8.3 T5）：委託三段先講（第一句＝委託第一段、▶ 是目標那張、沒舉東西），冷知識保證段接在後面（第一泡起才舉著那張、有 quote 泡）；講完記成講過保證段
//   U11 細條（活店關）：在「下一位」正上方、不捲動；點它＝小泡泡三段（每段等點、▶）；聽過再點＝照樣三段（v8.2 S1：試聽＋年代 → 哪一箱 → 名字開頭；細條聽到哪一箱才換成有箱子那句）；點外面收。
//       買到還沒決定＝細條變色、按「下一位」先回到確認；先留著＝進包包、細條不在
//   U12 第一次的老闆泡泡：盲選那句先（v8.2 S3：盲選只擺這一位、委託整輪都在；不計時、不擋操作：點包包照開、泡泡收掉、記成看過）→ 下一次來客畫面委託那句 → 之後不再出；
//       靜音時細條第一段只講年代（openMute，沒有 ▶）
//   U12b 委託過期（這一輪打完沒交）：下一次來客畫面一則吐司「名字：那句」、細條不在、一件只講一次
//   U13 ?v8=0（沒有快照的一趟）＝畫面跟改版前（HEAD 往回第一個沒有 C.v8 的提交的 game-lab，另開一個本機伺服器）逐像素一樣：來客畫面、新進那箱的抽屜；假時鐘＋固定亂數，
//       店裡的人那幾框不比（眨眼、呼吸照店景時間走）；HEAD 連拍三張（選中框的虛線一明一暗）對到哪一張都算；沒對上整個重拍、最多三次（同 e2e-v7 V0）；第一個尺寸另外拍 v8 開著的一張當對照（一定要差）
//   U14 新帳號（沒有存檔）真的走：序章 → 第 1 位打完的戰利品有籤 → 一路到第 4 位的來客畫面（每個來客畫面先看一下店、最多 2.5 秒）；第 1–3 位出現的 v8 等點小提示（唱片籤那則）≤1 則；
//       老闆第一次那兩句（舞台泡泡、不擋操作，規格 §6-5 另列，不算等點小提示）另外列：每句最多一次、第 1 位不出
//
// 第三部分（v8.1 戰利品手感：MAIN.md 第二輪裁定 R2、R7、R8；施工筆記 dev/v8/build/NOTES-U3.md；截圖 V8_SHOTS3，預設 scratchpad v8/u3/shots/e2e）：
//   U15 R2 順序（不加速；老闆第一次那句、小提示都沒看過）：帶籤那張最後翻開，翻開後 1 秒內小提示就出（錢條那段還沒過、老闆那句還沒說）、圈著籤；
//       它還在時真點帶籤那張的「收這張」＝收不走（小提示照在、不算看過）；3 秒後還在、那句還沒說；點標題收掉、記成看過 → 那句接著說；再真點「收這張」＝收下、包包帶籤
//   U16 R2 ?fast=1（那句看過、小提示沒看過）：小提示出來 1.2 秒內真點帶籤那張「收這張」、再點「不收」＝都不算（小提示照在、沒記成看過、列還在）；
//       停滿 1.3 秒後點「收這張」＝收掉小提示、記成看過，那一下不收牌；再點一次才收下（包包帶籤）
//   U17 R7 戰利品列（不加速、都看過）：帶籤那張最後翻（跟前一張隔 ≥0.5 秒、比其他張之間長）、翻開時籤 pop（放大 >1.3 倍，只有它）；星數下面那一行效果
//       ＝點封面的唱片資訊那一行（同一句；字級 ≥10、在星數下面「收這張」上面、在格子裡；只有它有）；三顆「收這張」對齊；不捲動、鏡頭不收成對決那條；
//       減少動態（prefers-reduced-motion）＝沒有 pop、那一行照在
//   U18 R7 封面翻開後 0.3 秒內真點＝不開唱片資訊（翻完再點＝開）；藏家寶箱一樣：0.3 秒內點封面不開、帶籤那張最後翻、pop、那一行＝唱片資訊
//   U19 R8 這場紀錄：首版剋中、近全新被剋、簽名剋中三手 → 列表那三手扣分後面各一顆小籤（字＝結果框那顆；簽名寫籤名）、詳情數字後面那顆（字級、顏色、白底＝結果框那顆）、
//       簽名那手詳情多一行「簽名：…」（C.v8.ui.signLine）；都在面板裡、不橫向溢出。
//   U19b R8 序章戰利品兩顆鈕（新帳號真的走序章）：兩顆一樣寬、合起來佔滿那一列、在面板裡、不捲動
//
// 第四部分（v8.1 店內畫面：MAIN.md 第二輪裁定 R1、R4、R6；施工筆記 dev/v8/build/NOTES-U4.md；截圖 V8_SHOTS4，預設 scratchpad v8/u4/shots/e2e）：
//   U20 R1 唱片醫生「整新」（?fast=1、市集第 21 位、錢 $9,000）：清潔墊上方那一列＝聽膩＋新到＋包包裡能整新的（cur.mint；首版／簽名那幾張封面有籤）；三顆一排（第三顆＝docMintBtn 照 mintPrice）；
//       點新到那張照舊直接挑軸（M5 每攤 ≤7 下），軸下面多一列「整新」（R1 不能吃掉整新）；點沒籤那張 → 整新（不問）＝包包那張變近全新、錢扣 mintPrice、吐司 docMintDone（專輯、近全新、效果句照快照）、
//       面板那行 docMinted、那張留在列上（封面「近全新」）、還能做事＝不收攤；整新過一次＝第三顆灰寫 docMintMax、挑軸那頁不畫整新那列；下一場市集從挑軸那頁按整新＝做得了；
//       每一頁面板不捲、整頁不捲、鈕 ≥44、鈕字沒被截
//   U21 R1 換掉首版／簽名先問：點簽名那張 → 整新 ＝先問（askSwap：簽名→近全新；算了／換成近全新）→ 算了＝籤、錢都沒動、回到三顆鈕；點首版那張 → 整新 → 先問 → 換成近全新＝變近全新、錢扣對、吐司
//   U22 R1 沒錢／沒候選：錢 $2,700 洗完剩 $1,900（壓、整新都不夠）＝自動收攤、停住那頁只有「回攤位」（不停在三顆灰鈕那頁）；錢 $1,500＝第三顆灰寫錢不夠、洗完收攤；
//       包包全是近全新（cur.mint 空）＝第三顆灰寫 docMintHas、洗完收攤；?v8 關（沒有快照）＝兩顆那一版（沒有第三顆、封面沒有籤）
//   U23 R4（不加速、活店 &crowd=1）：客人／熟客等點的泡泡（.ds-say.wait）不點它：老闆第一次那句（ownerAsk）在它還在的時候就出、而且是它在畫面上滿 1.5 秒之後（熟客還在推門時照舊等他進門）；
//       老闆那句在老闆頭上、跟客人那句不相交、整個在舞台裡；記成看過；整頁不捲
//   U24 R6（活店 &crowd=1）：熟客頭上「！」跟老闆那句同時在：「！」那個錨點浮到泡泡上層（.cw-askon、z-index 比 .ds-say.v8s 高）；自然站位疊到＝「！」在上面；
//       把錨點搬到老闆那句正中間（同一格）＝點那一點打到的是「！」；老闆那句不蓋客人那句；整頁不捲
import fs from 'fs';
import { spawn, execFileSync } from 'child_process';
import { launch, newPage, SIZES as SIZES0, record, results, sleep, Q, SEED, jsClick, waitScreen, duelReady, seedRun, openTitle, resolveHands, longPress, infoOpen, closeInfo, tapHot, noScroll, scrollOk, prologueToDuel, tapReady } from './e2e-lib.mjs';

const SIZES = process.env.LAB_SIZES ? SIZES0 : [[390, 664], [375, 548], [430, 932], [360, 640]];
const ONLY = (process.env.V8_ONLY || '').split(',').filter(Boolean);
const want = n => !ONLY.length || ONLY.includes(n);
const SHOTS = process.env.V8_SHOTS || '/tmp/claude-0/s/913273823859/scratchpad/v8/shots/u1';
fs.mkdirSync(SHOTS, { recursive: true });
const C = (page, f, a) => page.evaluate(f, a);
const J = x => JSON.stringify(x);
const errs = page => (page._errors || []).filter(e => !/favicon/.test(e));
const errTxt = page => `錯誤 ${errs(page).length}${errs(page).length ? '：' + errs(page).slice(0, 2).join(' / ') : ''}`;
const shot = (page, name, w, h) => page.screenshot({ path: `${SHOTS}/u1-${name}-${w}x${h}.png` }).catch(() => {});

// 一次性老闆小提示全部記成看過（不要蓋住要量的東西）；要測的那一則再傳 false
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7color', 'tip_v7hint', 'tip_v7look', 'tip_v7tone', 'tip_v8tag'];
const seenAll = extra => Object.assign({ night: true, apexPick: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, encore: true, v7backs: true, firstLoot: true }, Object.fromEntries(TIPS.map(k => [k, true])), extra || {});
const MAIN = { v7: '1', runNo: 2, ace: 'hall', ownAces: ['hall'], pos: 3, seedKey: '20261107', hp: 13, maxHp: 13, atk: 2, def: 1, level: 4 };
const KS = ['first', 'mint', 'sign'];
// 籤的字色（duel.css／style.css .v8t）：不准是金色
const RGB = { first: 'rgb(163, 23, 31)', mint: 'rgb(10, 125, 112)', sign: 'rgb(28, 43, 82)' };

// 包包裡不是王牌的牌照順序輪流掛三種籤（E.tagSet：王牌、送的王牌那張會被擋掉）
const TAG_ALL = (run, s, Ct, E) => { let n = 0; for (const id of run.bag) { const r = E.tagSet(run, Ct, id, ['first', 'mint', 'sign'][n % 3]); if (r.ok) n++; } };

// 頁面裡共用的量法：一顆籤 t 在框 box 裡的樣子（三點都點得到籤本身＝整個看得到）
const M8 = `window.__v8m = function (t, box) {
  var r = t.getBoundingClientRect(), cs = getComputedStyle(t), y = r.top + r.height / 2, pe = t.style.pointerEvents, pe0 = cs.pointerEvents;
  t.style.pointerEvents = 'auto';   // 籤本身 pointer-events:none（不吃點擊）：量的時候暫時打開，elementFromPoint 才點得到它
  var hit = function (x, yy) { var e = document.elementFromPoint(x, yy); return !!e && (e === t || t.contains(e)); };
  var inV = r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
  var b = box ? box.getBoundingClientRect() : r;
  var out = { k: t.getAttribute('data-v8t'), cls: t.className, tx: t.textContent, fs: parseFloat(cs.fontSize), color: cs.color, bg: cs.backgroundColor,
    vis: inV && hit(r.left + 1.5, y) && hit(r.left + r.width / 2, y) && hit(r.right - 1.5, y) && hit(r.left + r.width / 2, r.top + 1.5) && hit(r.left + r.width / 2, r.bottom - 1.5),
    inBox: r.left >= b.left - 0.5 && r.right <= b.right + 0.5 && r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5,
    box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], v: t.classList.contains('v'), r: t.classList.contains('r'), pe: pe0 };
  t.style.pointerEvents = pe;
  return out;
};`;
async function page8(browser, w, h) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
  await page.addInitScript(M8);
  return { ctx, page };
}

// 種一趟 → 標題「繼續試煉」→ 來客畫面。o.seed＝seedRun 的參數；o.patch＝種好之後直接改存檔的 run（(run, save, C, E) => {…}，在頁面裡跑）；o.v8off＝種檔前把 content 的 v8 關掉（＝沒有快照的一趟）
async function start(page, o = {}) {
  const q = o.q || Q('&fast=1');
  await openTitle(page, q);
  if (o.v8off) await C(page, () => { window.DipLabContent.v8.on = false; });
  // 主線驗收把出貨數字挪回規格（盲選第 2 位、委託第 3 位起；TUNING §3）。這支的測項是照第 2 輪（6／8）的位置寫的（第 9 位那一件委託），
  //   種存檔那一刻照舊用 6／8 擺（重新整理後的頁面是出貨數字；已經擺好的委託不會重擲）。o.ship＝不改
  if (!o.ship) await C(page, () => { const V = window.DipLabContent.v8; if (V && V.blind) V.blind.from = 6; if (V && V.ask) V.ask.from = 8; });
  await seedRun(page, Object.assign({ seen: seenAll(o.seen) }, MAIN, o.seed || {}));
  if (o.patch) await C(page, src => {
    const s = JSON.parse(localStorage.getItem('dipGameLab_v1'));
    (0, eval)('(' + src + ')')(s.run, s, window.DipLabContent, window.DipLabEngine);
    localStorage.setItem('dipGameLab_v1', JSON.stringify(s));
  }, String(o.patch));
  // v8.6 Y7（VERIFY6 疑問 3／rev6 U；NOTES-U11b）：o.noDaily＝今天的每日留片先標成已收（ui.js DAILY_KEY：day＝今天、took＝true），老闆「今天幫你留了一張」不會在測項中途冒出來
  if (o.noDaily) await C(page, () => { const d = new Date(), day = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    localStorage.setItem('dipGameLab_v1.daily', JSON.stringify({ day, id: null, took: true, stamps: 1, claimed: 0, log: [] })); });
  await openTitle(page, q);
  await jsClick(page, '[data-a=cont]');
  await waitScreen(page, 'night', 20000);
  await sleep(o.wait || 800);
}
const luGo = async page => { if (await page.$('.lb-sheet.lineup [data-a=luGo]')) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(600); return true; } return false; };
async function toDuel(page, o = {}) {
  await start(page, o);
  await luGo(page);
  await jsClick(page, '[data-a=go]');
  const ok = await duelReady(page, 30000);
  await sleep(o.settle || 600);
  return ok;
}
// 對決裡直接改這一場手牌的籤（duel.pTag 與 run.tag 一起改；ks[i]＝第 i 張的籤，null＝拿掉）→ 重畫
const setHandTags = (page, ks) => C(page, ks => {
  const d = window.__lab.rawDuel(), r = window.__lab.run;
  if (!r.tag) r.tag = {};
  d.p.hand.forEach((c, i) => { if (!c) return; const k = ks[i]; if (k) { d.pTag[c.id] = k; r.tag[c.id] = k; } else if (i < ks.length) { delete d.pTag[c.id]; delete r.tag[c.id]; } });
  window.DipLabDuel.api().rerender();
  return d.p.hand.map(c => c && c.id);
}, ks);
// 手牌的籤現在的樣子（每一格：引擎那邊的籤、畫面上那顆、讀屏字、小標相不相交）
const handTags = page => C(page, () => {
  const D = window.DipLabDuel, v = D.api().view(), d = window.__lab.rawDuel(), r = window.__lab.run, U = window.DipLabContent.v8.ui;
  const R = e => e.getBoundingClientRect(), X = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const abs = [...document.querySelectorAll('.dl .ab')].filter(e => e.offsetParent).map(R);
  return { tags: Array.isArray(v.tags) ? v.tags.slice() : null, open: D.debug().open,
    tiles: [...document.querySelectorAll('.dl-p .tiles .tile')].map(t => {
      const i = t.dataset.i, c = i === 'ace' ? null : v.hand[+i], g = t.querySelector('.v8t'), ch = t.querySelector('.v7c'), rt = t.querySelector('.v7r'), b = t.querySelector('.cvw');
      const want = c && i !== 'ace' ? (v.tags || [])[+i] || null : null;
      return { i, id: c && c.id, want, pTag: c ? d.pTag[c.id] || null : null, runTag: c ? (r.tag || {})[c.id] || null : null, name: want ? U.tag[want] : '',
        m: g ? window.__v8m(g, t) : null, aria: b ? b.getAttribute('aria-label') : '', cls: t.classList.contains('v8tg'),
        chipHit: !!(g && ch && ch.offsetParent && X(R(g), R(ch))), restHit: !!(g && rt && rt.offsetParent && X(R(g), R(rt))), abHit: !!(g && abs.some(a => X(R(g), a))) };
    }) };
});
// 結果框（與上一手那行、上一手小列）現在的樣子
const callLook = page => C(page, () => {
  const D = window.DipLabDuel, c = document.querySelector('.dl .callout'), R = e => e.getBoundingClientRect(), r1 = n => Math.round(n * 10) / 10;
  const shown = e => !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const inBox = (e, box) => { const a = R(e), b = R(box); return a.width > 0 && a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
  const X = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const hd = D.debug().hands.slice(-1)[0], cl = hd && hd.evs.find(e => e.t === 'clash'), te = hd && hd.evs.find(e => e.t === 'tag');
  const g = c && c.querySelector('.v8c'), s = c && c.querySelector('.v8s'), v = c && c.querySelector('.l2 .v');
  const big = [...document.querySelectorAll('.dl-t .v7big')].map(e => e.textContent);
  const ll = document.querySelector('.dl .lastline'), lg = ll && ll.querySelector('.v8c'), ls = ll && ll.querySelector('.v8s');
  const lpP = document.querySelector('.dl .lastplay .lp.p'), lpE = document.querySelector('.dl .lastplay .lp.e'), lt = lpP && lpP.querySelector('.v8t');
  return { on: !!(c && c.classList.contains('on')), waiting: D.api().waiting(), tag: cl && cl.tag ? Object.assign({}, cl.tag) : null, tagEv: te ? { k: te.k, n: te.n, to: te.to } : null, kind: cl && cl.kind, toE: cl && cl.toE, toP: cl && cl.toP,
    chip: g && shown(g) ? { tx: g.textContent, k: g.className, in: inBox(g, c), overV: !!(v && X(R(g), R(v))), fs: parseFloat(getComputedStyle(g).fontSize), color: getComputedStyle(g).color } : null,
    sign: s && shown(s) ? { tx: s.textContent, in: inBox(s, c), fs: parseFloat(getComputedStyle(s).fontSize) } : null, big,
    last: ll && ll.textContent.trim() ? { chip: lg ? lg.textContent : null, sign: ls ? ls.textContent : null, tx: ll.textContent } : null,
    lp: lpP ? { tag: lt ? { tx: lt.textContent, k: lt.dataset.v8t, in: inBox(lt, lpP), fs: parseFloat(getComputedStyle(lt).fontSize) } : null, card: lpP.dataset.card, eTag: !!(lpE && lpE.querySelector('.v8t')) } : null };
});
// 他下一手照這樣出：讓第 i 張（出它最高的那一軸 X）剋中他（hit）或被他剋（hurt）；挑差最多的那一張（差 2 星剋不動）
const rigTag = (page, o) => C(page, o => {
  const E = window.DipLabEngine, d = window.__lab.rawDuel(), B = { o: 'c', c: 'h', h: 'o' }, CO = { c: 'o', o: 'h', h: 'c' };
  const pc = d.p.hand[o.i]; if (!pc) return null;
  const X = ['c', 'o', 'h'].reduce((a, k) => (pc[k] > pc[a] ? k : a), 'c');
  if (!E.legalActions(d).some(a => !a.ace && !a.apex && a.i === o.i && a.attr === X)) return null;
  let best = null;
  d.e.hand.forEach((c, j) => { if (!c || Math.max(c.c, c.o, c.h) >= 7) return;
    const Y = o.mode === 'hit' ? B[X] : CO[X], gap = o.mode === 'hit' ? pc[X] - c[Y] : c[Y] - pc[X];
    if (!best || gap > best.gap) best = { j, Y, i: o.i, X, gap }; });
  if (!best) return null;
  // 差 2 星剋不動：差不夠就把他那張（換成複本，不動卡池原卡）那一軸調到剛好剋得動（hit＝不比你高；hurt＝比你高 1）
  if (best.gap < 0) { const c = d.e.hand[best.j], v = o.mode === 'hit' ? Math.min(c[best.Y], pc[X]) : Math.max(c[best.Y], pc[X] + 1); d.e.hand[best.j] = Object.assign({}, c, { [best.Y]: v }); best.adj = v; }
  window.__lab.duelLab.setNext({ i: best.j, attr: best.Y });
  window.DipLabDuel.api().rerender();
  return best;
}, o);
// 丟一手、等到揭曉停住（autoNext:false、不加速）
async function throwHold(page, act) {
  C(page, a => { window.DipLabDuel.api().play(a); }, act).catch(() => {});
  const ok = await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && (D.api().waiting() || !!D.debug().endTx); }, null, { timeout: 15000 }).then(() => true, () => false);
  await sleep(800);
  return ok;
}
async function tapGo(page) {
  const r = await C(page, () => { const b = document.querySelector('.dl .dl-t').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * 0.3 }; });
  await page.touchscreen.tap(r.x, r.y);
  await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && !D.api().waiting() && ((!D.api().busy() && D.debug().phase === 'choose') || (D.api().view() || {}).over || D.debug().phase === 'over'); }, null, { timeout: 15000 }).catch(() => {});
  await sleep(700);
}
const infoLine = page => C(page, () => { const e = document.querySelector('#cardInfoMask .v8line'); return e ? { tx: e.textContent, k: e.className, b: (e.querySelector('b') || {}).textContent || '' } : null; });
// 這一趟／這一場快照的數字代進唱片資訊那一行（測試自己算）
const wantLine = (page, k, where) => C(page, ([k, where]) => {
  const U = window.DipLabContent.v8.ui, r = window.__lab.run, V = where === 'duel' ? r.duel.v8 : r.v8, T = (V.tag || {})[k] || {};
  const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, x) => (x in o ? o[x] : m));
  return f(U.infoLine, { name: U.tag[k], fx: f(U.fx[k], { hit: T.hit | 0, pen: T.pen | 0, cut: T.cut | 0 }) });
}, [k, where]);
const tagOk = (m, k, U, minFs = 10) => !!m && m.k === k && m.tx === U.tag[k] && m.cls.includes(k) && m.fs >= minFs && m.color === RGB[k] && m.bg === 'rgb(255, 255, 255)' && m.pe === 'none';
const softTip = page => C(page, () => {
  const b = document.querySelector('#tut .tut-bub'), t = document.getElementById('tut'), on = !!(t && t.classList.contains('on') && b && !b.hidden);
  const hole = [...document.querySelectorAll('#tut .tut-rings .tut-ring')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  const s = (JSON.parse(localStorage.getItem('dipGameLab_v1')).seen) || {};
  return { on, tx: on ? ((b.querySelector('.tx') || b).textContent || '') : '', hole, seen: !!s.tip_v8tag, mem: !!window.__lab.save.seen.tip_v8tag, mode: window.DipLabTutorial && window.DipLabTutorial.debug ? window.DipLabTutorial.debug().mode : null };
});
const duelTip = page => C(page, () => {
  const b = document.querySelector('#tutTip .tut-tip'), ring = document.querySelector('#tutTip .tip-ring'), on = !!(b && !b.hidden);
  const rr = ring && !ring.hidden ? ring.getBoundingClientRect() : null, r = b && b.getBoundingClientRect();
  const s = (JSON.parse(localStorage.getItem('dipGameLab_v1')).seen) || {};
  return { on, id: on ? b.getAttribute('data-tip') : null, tx: on ? ((b.querySelector('.tx') || {}).textContent || '') : '', tap: on && b.classList.contains('tap'), ring: rr ? [rr.left, rr.top, rr.right, rr.bottom] : null,
    x: r ? r.left + r.width / 2 : 0, y: r ? r.top + r.height / 2 : 0, fit: !!r && r.left >= -0.5 && r.right <= innerWidth + 0.5, seen: !!s.tip_v8tag, mem: !!window.__lab.save.seen.tip_v8tag };
});
const contains = (ring, box) => !!ring && !!box && ring[0] <= box[0] + 1 && ring[1] <= box[1] + 1 && ring[2] >= box[0] + box[2] - 1 && ring[3] >= box[1] + box[3] - 1;

async function runSize(browser, w, h) {
  const size = `${w}x${h}`;
  console.log(`\n=== ${size} ===`);

  // ---------------- U1–U3：對決（停住等點、不加速） ----------------
  if (want('U1') || want('U2') || want('U3')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40 }, patch: TAG_ALL });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const snap = await C(page, () => { const d = window.__lab.rawDuel(); return { v8: !!(d.v8 && d.v8.rules && d.v8.rules.tag), pTag: Object.keys(d.pTag || {}).length, n: d.p.hand.length }; });
      // 他的聲望拉高（這一場要打五手：三種籤＋王牌那一手＋簽名翻面）；第 0、1、2 張＝首版、近全新、簽名，其餘拿掉（同一場三種都在手上）
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 60; });
      await setHandTags(page, ['first', 'mint', 'sign', null, null, null]);
      await sleep(500);
      // ---- U1 疊著
      if (want('U1')) {
        const a = await handTags(page);
        await shot(page, 'hand', w, h);
        const tagged = a.tiles.filter(t => t.want);
        const okTiles = a.tiles.every(t => t.i === 'ace' ? !t.m : t.want ? (t.want === t.pTag && t.want === t.runTag && tagOk(t.m, t.want, U) && t.m.vis && t.m.inBox && t.aria.includes('・' + t.name) && t.cls && !t.chipHit && !t.restHit) : (!t.m && !t.cls));
        // 打開一張（第 0 張＝首版；再試簽名那張）：屬性鈕不蓋籤、牌桌你那格也掛著
        const opens = [];
        for (const i of [0, 2]) {
          await C(page, i => window.DipLabDuel.api().select(i), i); await sleep(450);
          const b = await handTags(page);
          const slot = await C(page, () => { const g = document.querySelector('.dl .slot.p .cvw .v8t'); return g ? { k: g.dataset.v8t, m: window.__v8m(g, g.closest('.cvw')) } : null; });
          if (i === 0) await shot(page, 'open', w, h);
          const t = b.tiles.find(x => x.i === String(i)), others = b.tiles.filter(x => x.m && x.i !== String(i));
          opens.push({ i, ok: b.open === i && !!t && tagOk(t.m, t.want, U) && t.m.vis && !t.abHit && !b.tiles.some(x => x.abHit) && others.every(x => x.m.vis && !x.chipHit) && !!slot && slot.k === t.want && slot.m.inBox,
            d: `第 ${i} 張「${t && t.m && t.m.tx}」${J(t && t.m && t.m.box)}、看得到 ${t && t.m && t.m.vis}、屬性鈕蓋到 ${b.tiles.filter(x => x.abHit).map(x => x.i)}、其他張看得到 ${others.filter(x => x.m.vis).length}/${others.length}${others.some(x => x.m.v) ? '（直排 ' + others.filter(x => x.m.v).map(x => x.i) + '）' : ''}${others.some(x => x.m.r) ? '（露右緣 ' + others.filter(x => x.m.r).map(x => x.i) + '）' : ''}、牌桌你那格「${slot && slot.m.tx}」` });
        }
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(300);
        record('U1', size, ok && snap.v8 && okTiles && tagged.length === 3 && opens.every(o => o.ok) && !errs(page).length,
          `快照 tag ${snap.v8}、種的籤 ${snap.pTag} 張；疊著：${a.tiles.filter(t => t.i !== 'ace').map(t => `${t.i}:${t.m ? `${t.m.tx}${t.m.v ? '(直)' : ''} ${t.m.fs}px ${t.m.vis ? '看得到' : '被蓋'}` : '—'}`).join('、')}；` +
          `顏色 ${J([...new Set(tagged.map(t => t.m && t.m.color))])}；讀屏 ${tagged.every(t => t.aria.includes('・' + t.name))}；名盤沒有 ${a.tiles.filter(t => t.i === 'ace').every(t => !t.m)}\n      ／打開：${opens.map(o => o.d).join('；')}；${errTxt(page)}`);
      }
      // ---- U2 結果框：首版剋中 → 近全新被剋 → 簽名剋中
      const res = [];
      if (want('U2') || want('U3')) {
        for (const [k, mode] of [['first', 'hit'], ['mint', 'hurt'], ['sign', 'hit']]) {
          const v = await C(page, () => window.DipLabDuel.api().view());
          const i = (v.tags || []).findIndex(x => x === k);
          if (i < 0) { res.push({ k, ok: false, d: `手上沒有${U.tag[k]}` }); continue; }
          const rig = await rigTag(page, { i, mode });
          if (!rig) { res.push({ k, ok: false, d: `${U.tag[k]}那張造不出${mode}` }); continue; }
          // v8.2 S6：簽名那手他照實出（提示明指他出的那一色）＝不是「看得出來的唬」：這手的「看穿」章只可能來自簽名（現在不該有）
          if (k === 'sign') await C(page, Y => { const p = window.__lab.rawDuel().plan; p.hint.attr = Y; p.hint.kind = 'one'; p.hint.not = null; }, rig.Y);
          await throwHold(page, { i, attr: rig.X });
          const m = await callLook(page);
          await shot(page, k, w, h);
          let ok1;
          const wantChip = m.tag && m.tag.n ? U.chip.replace('{name}', U.tag[k]).replace('{d}', (m.tag.n > 0 ? '+' : '−') + Math.abs(m.tag.n)) : null;
          // v8.2 S6（BUGS C）：王牌還沒丟（Q idle）的簽名剋中＝沒有翻面（tag 沒 flip）→ 不出簽名那一行、不蓋「看穿」的章、沒有小籤
          if (k === 'sign') ok1 = !!m.tag && m.tag.k === 'sign' && !m.tag.flip && !m.chip && !m.sign && !m.big.includes(await C(page, () => window.DipLabContent.v7.ui.bigSaw));
          else ok1 = !!m.tag && m.tag.k === k && m.tag.to === (mode === 'hit' ? 'e' : 'p') && !!m.chip && m.chip.tx === wantChip && m.chip.k.includes(k) && m.chip.in && !m.chip.overV && m.chip.fs >= 10 && !m.sign && !!m.tagEv && m.tagEv.n === m.tag.n;
          // 下一手：上一手那行與上一手小列
          await tapGo(page);
          const n2 = await callLook(page);
          const ok2 = !!n2.lp && !!n2.lp.tag && n2.lp.tag.k === k && n2.lp.tag.tx === U.tag[k] && n2.lp.tag.in && !n2.lp.eTag &&
            (!n2.last || (k === 'sign' ? !n2.last.sign : n2.last.chip === wantChip));   // v8.2 S6：沒翻面的簽名，上一手那行也不寫
          await shot(page, k + '-next', w, h);
          // U3：上一手小列點你那張＝唱片資訊有那一行；他那張沒有
          let ok3 = true, d3 = '';
          if (want('U3') && k === 'first') {
            await jsClick(page, '.dl .lastplay .lp.p'); const o1 = await infoOpen(page); await sleep(300); const lpP = await infoLine(page); await closeInfo(page);
            await jsClick(page, '.dl .lastplay .lp.e'); const o2 = await infoOpen(page); await sleep(300); const lpE = await infoLine(page); await closeInfo(page);
            const wl = await wantLine(page, 'first', 'duel');
            ok3 = o1 && o2 && !!lpP && lpP.tx === wl && lpP.b === U.tag.first && !lpE;
            d3 = `；唱片資訊：上一手你那張「${lpP && lpP.tx}」（要「${wl}」）、他那張 ${lpE ? '有' : '沒有'}`;
          }
          res.push({ k, ok: ok1 && ok2 && ok3, d: `${U.tag[k]}（第 ${i} 張出${rig.X}、他第 ${rig.j} 張出${rig.Y}、差 ${rig.gap}${rig.adj != null ? "→調成 " + rig.adj : ""}）：${m.kind} 扣他 ${m.toE}／扣你 ${m.toP}、事件 ${J(m.tag)}；` +
            (k === 'sign' ? `沒翻面（flip ${!!(m.tag && m.tag.flip)}）：那一行 ${m.sign ? '「' + m.sign.tx + '」' : '沒有'}、章 ${J(m.big)}` : `小籤「${m.chip && m.chip.tx}」（要「${wantChip}」）在框裡 ${m.chip && m.chip.in}、蓋數字 ${m.chip && m.chip.overV}`) +
            `；下一手：小列你那張「${n2.lp && n2.lp.tag && n2.lp.tag.tx}」他那張有籤 ${n2.lp && n2.lp.eTag}、上一手那行 ${n2.last ? `「${n2.last.chip || n2.last.sign}」` : '（沒顯示）'}${d3}` });
          await setHandTags(page, ['first', 'mint', 'sign', null, null, null]); await sleep(300);
        }
        // 簽名也是翻面的觸發來源（王牌丟出去之後、看穿→再一次）：先丟王牌，下一手簽名剋中＝encore 事件 via 'sign'、結果框那兩行（簽名那句在翻面那句前面）都在框裡
        if (want('U2')) {
          let okE = false, dE = '';
          const enc0 = await C(page, () => { const d = window.__lab.rawDuel(); return d.p.enc ? { when: d.p.enc.when, give: d.p.enc.give, state: d.p.enc.state } : null; });
          if (enc0 && enc0.when === 'caught') {
            // 王牌那一手當作已經出過（翻面開始等條件＝state 'wait'；丟王牌／發動那一手的畫面不是這裡要量的）
            await C(page, () => { const Q = window.__lab.rawDuel().p.enc; Q.state = 'wait'; Q.start = Q.from = 0; });
            // 挑一張出得了最高那一軸的（休息中、被封的那一色不算）掛簽名
            const si = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), L = E.legalActions(d);
              return d.p.hand.findIndex((c, k) => c && L.some(x => x.i === k && x.attr === ['c', 'o', 'h'].reduce((m, a) => (c[a] > c[m] ? a : m), 'c'))); });
            await setHandTags(page, Array.from({ length: 6 }, (_, k) => (k === si ? 'sign' : null))); await sleep(300);
            const rig = si >= 0 ? await rigTag(page, { i: si, mode: 'hit' }) : null;
            // 他照實出（提示明指他出的那一色）：不是「看得出來的唬」，看穿只能是簽名給的（via 'sign'）
            if (rig) await C(page, Y => { const p = window.__lab.rawDuel().plan; p.hint.attr = Y; p.hint.kind = 'one'; p.hint.not = null; }, rig.Y);
            if (rig) {
              await throwHold(page, { i: si, attr: rig.X });
              const m = await callLook(page);
              const ev = await C(page, () => { const hd = window.DipLabDuel.debug().hands.slice(-1)[0], e = hd && hd.evs.find(x => x.t === 'encore'); return e ? { via: e.via || null, give: e.give } : null; });
              const ln = await C(page, () => { const c = document.querySelector('.dl .callout'), R = e => e.getBoundingClientRect(), cr = R(c), s = c.querySelector('.v8s'), e = c.querySelector('.l2 .nt .enc');
                const inB = x => { const r = R(x); return r.width > 0 && r.left >= cr.left - 1 && r.right <= cr.right + 1 && r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1; };
                return { s: s ? s.textContent : null, e: e ? e.textContent : null, sIn: !!s && inB(s), eIn: !!e && inB(e), order: !!(s && e) && R(s).top < R(e).top }; });
              await shot(page, 'sign-enc', w, h);
              await tapGo(page);
              // v8.2 S6：真的因簽名翻面（tag.flip）＝那一行「簽名：王牌翻面」＋翻面那行；簽名不再蓋「看穿」的章（他照實出＝也不是看穿）
              okE = !!ev && ev.via === 'sign' && !!m.tag && m.tag.flip === true && ln.s === U.signLine && !!ln.e && ln.sIn && ln.eIn && ln.order && !m.big.includes(await C(page, () => window.DipLabContent.v7.ui.bigSaw));
              dE = `名盤出過之後簽名剋中（他照實出）：翻面 ${J(ev)}、結果框「${ln.s}」＋「${ln.e}」都在框裡 ${ln.sIn && ln.eIn}、簽名那句在上 ${ln.order}、章 ${J(m.big)}`;
            } else dE = '簽名那張造不出剋中' + J(await C(page, () => { const d = window.__lab.rawDuel(); return { over: d.over, n: d.n }; }));
          } else { okE = false; dE = `這一場名盤沒有「看穿」翻面：${J(enc0)}`; }
          res.push({ k: 'enc', ok: okE, d: dE });
          record('U2', size, res.length === 4 && res.every(r => r.ok) && !errs(page).length, res.map(r => (r.ok ? '' : '✗') + r.d).join('\n      ／') + '；' + errTxt(page));
        }
      }
      // ---- U3 手牌長按＝唱片資訊那一行；沒籤的那張沒有
      if (want('U3')) {
        await setHandTags(page, ['mint', null, null, null, null, null]); await sleep(400);
        const v = await C(page, () => window.DipLabDuel.api().view());
        const lp = await longPress(page, ctx, '.dl-p .tile[data-i="0"] .cvw'); const o1 = await infoOpen(page); await sleep(400);
        const l1 = await infoLine(page); await shot(page, 'info', w, h); await closeInfo(page);
        const j = (v.tags || []).findIndex((x, k) => !x && k > 0 && v.hand[k]);
        let l2 = 'skip';
        if (j > 0) { await longPress(page, ctx, `.dl-p .tile[data-i="${j}"] .cvw`); await infoOpen(page); await sleep(300); l2 = await infoLine(page); await closeInfo(page); }
        const wl = await wantLine(page, 'mint', 'duel');
        const u2 = res.find(r => r.k === 'first');
        record('U3', size, lp && o1 && !!l1 && l1.tx === wl && l1.b === U.tag.mint && l1.k.includes('mint') && !l2 && (!u2 || u2.ok) && !errs(page).length,
          `手牌長按近全新那張「${l1 && l1.tx}」（要「${wl}」）；沒籤的第 ${j} 張 ${l2 ? J(l2) : '沒有那一行'}${u2 ? u2.d.slice(u2.d.indexOf('；唱片資訊')) : ''}；${errTxt(page)}`);
      }
    } catch (e) { record('U1', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U1b：休息中的牌（第 2 輪起；v7 休息）：籤疊在休息籤上面、兩個都整個看得到 ----------------
  if (want('U1')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { pos: 7, autoNext: false, hp: 40, maxHp: 40 }, patch: TAG_ALL });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 60; });
      await setHandTags(page, ['first', 'mint', 'sign', 'first', 'mint', 'sign']); await sleep(400);
      // 出第 0 張（最高那一軸）→ 下一手它在休息
      const act = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), L = E.legalActions(d), c = d.p.hand[0], X = ['c', 'o', 'h'].reduce((m, a) => (c[a] > c[m] ? a : m), 'c');
        return L.find(x => x.i === 0 && x.attr === X) || L.find(x => !x.ace && !x.apex); });
      await throwHold(page, act); await tapGo(page);
      await setHandTags(page, ['first', 'mint', 'sign', 'first', 'mint', 'sign']); await sleep(500);
      const a = await handTags(page);
      const rest = await C(page, () => [...document.querySelectorAll('.dl-p .tiles .tile.v7rest')].map(t => { const r = t.querySelector('.v7r'), g = t.querySelector('.v8t'); if (!r) return { i: t.dataset.i, r: null };
        const pe = r.style.pointerEvents; r.style.pointerEvents = 'auto'; const b = r.getBoundingClientRect(), e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); r.style.pointerEvents = pe;
        return { i: t.dataset.i, r: !!(e && (e === r || r.contains(e))), h: r.classList.contains('h'), g: !!g }; }));
      await shot(page, 'rest', w, h);
      const tiles = a.tiles.filter(t => t.want), rs = tiles.filter(t => rest.some(x => x.i === t.i));
      record('U1b', size, ok && rest.length > 0 && rest.every(x => x.r && x.g) && rs.length === rest.length && rs.every(t => tagOk(t.m, t.want, U) && t.m.vis && !t.restHit) && tiles.every(t => t.m && t.m.vis) && !errs(page).length,
        `第 7 位、出過第 0 張之後：休息中 ${rest.length} 張（${rest.map(x => `${x.i}${x.h ? ' 橫籤' : ' 兩行籤'} 休息籤看得到 ${x.r}`).join('、')}）；它的籤「${rs.map(t => t.m && t.m.tx).join('、')}」看得到 ${rs.every(t => t.m && t.m.vis)}、跟休息籤相交 ${rs.some(t => t.restHit)}；整手 ${tiles.filter(t => t.m && t.m.vis).length}/${tiles.length} 顆籤看得到；${errTxt(page)}`);
    } catch (e) { record('U1b', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U4：戰利品列（新的一趟第一次）＋第一次的小提示 ----------------
  if (want('U4')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: null, idx: 0 }, seen: { firstLoot: false, tip_v8tag: false } });
      await jsClick(page, '[data-a=go]');
      await duelReady(page, 30000); await sleep(500);
      await resolveHands(page, 1, 'thoughtful'); await sleep(300);
      await C(page, () => window.__lab.forceWin());
      await waitScreen(page, 'reward', 20000);
      // 翻開前：沒有籤
      const pre = await C(page, () => ({ down: document.querySelectorAll('.lt-c:not(.up)').length, tags: document.querySelectorAll('.lt-c:not(.up) .v8t').length }));
      await page.waitForFunction(() => document.querySelectorAll('.lt-c').length && document.querySelectorAll('.lt-c:not(.up)').length === 0, null, { timeout: 15000 }).catch(() => {});
      await sleep(400);
      const up = await C(page, () => { const p = window.__lab.run.pending, U = window.DipLabContent.v8.ui;
        return { tags: p.tags || null, tiles: [...document.querySelectorAll('.lt-c')].map(t => { const id = (t.querySelector('[data-cid]') || t).dataset.cid || (t.querySelector('[data-pick]') || { dataset: {} }).dataset.pick, g = t.querySelector('.v8t'), cv = t.querySelector('.lb-cv');
          return { id, k: g ? g.dataset.v8t : null, m: g ? window.__v8m(g, cv || t) : null, aria: cv ? cv.getAttribute('aria-label') || '' : '' }; }), U: U.tag }; });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const tid = up.tags && Object.keys(up.tags)[0], tk = tid && up.tags[tid];
      const upOk = !!tid && tk === 'mint' && up.tiles.filter(t => t.k).length === 1 && up.tiles.every(t => (t.id === tid ? t.k === tk && tagOk(t.m, tk, U) && t.m.inBox && t.aria.includes('・' + U.tag[tk]) : !t.k));
      // v8.1 R2（NOTES-U3）：小提示在帶籤那張翻開的當下就出（上面等翻完時它已經在了），老闆第一次那句排在它後面（它還在＝那句還沒說）
      const t0 = Date.now();
      await page.waitForFunction(() => { const t = document.getElementById('tut'), b = t && t.querySelector('.tut-bub'); return !!(t && t.classList.contains('on') && b && !b.hidden && /來歷/.test(b.textContent)); }, null, { timeout: 15000 }).catch(() => {});
      const ms = Date.now() - t0;
      const fl = () => C(page, () => ({ fl: !!window.__lab.save.seen.firstLoot, say: !!document.querySelector('.lb-toast.say:not(.out)') }));
      const s1 = await softTip(page), f1 = await fl();
      const tagBox = await C(page, () => { const g = document.querySelector('.lt-c.up .v8t'); if (!g) return null; const r = g.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
      await sleep(3000);
      const s2 = await softTip(page), f2 = await fl();
      await shot(page, 'loot', w, h);
      // 點一下標題（不是任何按鈕）→ 收掉、記成看過 → 老闆第一次那句接著說
      const hd = await C(page, () => { const e = document.querySelector('.lt-sheet .hd h3'); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await page.touchscreen.tap(hd.x, hd.y); await sleep(600);
      const s3 = await softTip(page);
      const said = await page.waitForFunction(() => !!window.__lab.save.seen.firstLoot, null, { timeout: 6000 }).then(() => true, () => false);
      // 收下帶籤那張 → 包包裡帶著
      await jsClick(page, `.lt-c [data-pick="${tid}"]`); await sleep(1200);
      const kept = await C(page, id => ({ tag: (window.__lab.run.tag || {})[id] || null, bag: window.__lab.run.bag.includes(id) }), tid);
      const tipOk = s1.on && s1.tx === U.tipTag && s1.hole.some(r => contains(r, tagBox)) && !f1.fl && !f1.say && s2.on && s2.tx === U.tipTag && !s2.seen && !f2.fl && !s3.on && s3.seen && s3.mem && said;
      record('U4', size, pre.tags === 0 && upOk && tipOk && kept.bag && kept.tag === tk && !errs(page).length,
        `翻開前 ${pre.down} 張蓋著、籤 ${pre.tags}；翻開後 pending.tags ${J(up.tags)}、畫面上 ${up.tiles.map(t => t.k ? `${t.m.tx} ${t.m.fs}px` : '—').join('／')}；` +
        `翻完再等 ${ms} ms 小提示「${s1.tx}」圈著籤 ${s1.hole.some(r => contains(r, tagBox))}（老闆第一次那句還沒說 ${!f1.fl && !f1.say}）、3 秒後還在 ${s2.on}（還沒算看過 ${!s2.seen}、那句還沒說 ${!f2.fl}）、` +
        `點標題收掉 ${!s3.on} 記成看過 ${s3.seen} → 那句接著說 ${said}；收下 → 包包裡「${kept.tag}」；${errTxt(page)}`);
    } catch (e) { record('U4', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U5：包包、上場面板、賣給老闆 ----------------
  if (want('U5')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { seed: { pos: 6 }, patch: TAG_ALL });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      // 包包
      await jsClick(page, '.lb-bagline [data-a=bag]');
      await page.waitForSelector('.lb-sheet.float.bag', { timeout: 5000 }).catch(() => {}); await sleep(700);
      const look = sel => C(page, sel => { const r = window.__lab.run, s = document.querySelector(sel.root); if (!s) return null; const sr = s.getBoundingClientRect();
        return [...s.querySelectorAll(sel.tile)].map(t => { const id = t.getAttribute(sel.id), g = t.querySelector('.v8t'), cv = t.querySelector(sel.cv) || t, tr = t.getBoundingClientRect();
          // 這張的籤那一塊沒有被面板的底欄／捲動邊蓋住（籤本身不吃點擊：點下去是底下的封面＝在畫面上）；在畫面上的才要求整顆看得到
          const gr = g && g.getBoundingClientRect(), on = (x, y) => { const u = document.elementFromPoint(x, y); return !!u && t.contains(u); };
          const inView = !!gr && on(gr.left + 1.5, gr.top + 1.5) && on(gr.right - 1.5, gr.top + 1.5) && on(gr.left + 1.5, gr.bottom - 1.5) && on(gr.right - 1.5, gr.bottom - 1.5) && tr.top >= Math.max(0, sr.top);
          return { id, want: (r.tag || {})[id] || null, k: g ? g.dataset.v8t : null, m: g ? window.__v8m(g, cv) : null, inView, aria: (sel.aria ? (t.querySelector(sel.aria) || t) : t).getAttribute('aria-label') || '' }; }); }, sel);
      const chk = (L, minFs, aria) => !!L && L.length > 0 && L.every(t => t.want ? (t.k === t.want && tagOk(t.m, t.want, U, minFs) && t.m.inBox && (!t.inView || t.m.vis) && (!aria || t.aria.includes('・' + U.tag[t.want]))) : !t.k);
      const bag = await look({ root: '.lb-sheet.float.bag', tile: '.lb-ct[data-cid]', id: 'data-cid', cv: '.lb-cv', aria: '.lb-cv' });
      await shot(page, 'bag', w, h);
      // 包包點帶籤那張＝唱片資訊那一行
      const bt = bag && bag.find(t => t.want && t.inView);
      let bl = null, wl = '';
      if (bt) { await jsClick(page, `.lb-sheet.float.bag .lb-ct[data-cid="${bt.id}"] .lb-cv`); await infoOpen(page); await sleep(300); bl = await infoLine(page); wl = await wantLine(page, bt.want, 'run'); await closeInfo(page); }
      await jsClick(page, '.lb-sheet.float.bag [data-a=close]'); await sleep(500);
      if (await page.$('.lb-sheet.float.bag')) { await page.keyboard.press('Escape'); await sleep(400); }
      // 上場面板（第 6 位：點上場列「換」）
      await jsClick(page, '.lb-lurow'); await page.waitForSelector('#panel > .lb-sheet.lineup', { timeout: 5000 }).catch(() => {}); await sleep(700);
      const lbt = await look({ root: '.lb-sheet.lineup', tile: '.lu-bt[data-id]', id: 'data-id', cv: '.cv' });
      // 上場格的封面沒有 data-cid（info:false）：照封面的讀屏字「藝人《專輯》」對回包包裡那張
      const lsl = await C(page, () => { const r = window.__lab.run, Ct = window.DipLabContent; return [...document.querySelectorAll('.lb-sheet.lineup .lu-slot')].filter(t => t.querySelector('.lu-mini .lb-cv')).map(t => { const g = t.querySelector('.lu-mini .v8t'), mini = t.querySelector('.lu-mini'), cv = t.querySelector('.lu-mini .lb-cv');
        const lab = (cv.getAttribute('aria-label') || '').split('・')[0], id = r.bag.find(x => Ct.cards[x] && Ct.cards[x].artist + '《' + Ct.cards[x].album + '》' === lab) || null;
        return { id, want: id ? (r.tag || {})[id] || null : null, k: g ? g.dataset.v8t : null, m: g ? window.__v8m(g, mini) : null }; }); });
      await shot(page, 'lineup', w, h);
      await luGo(page);
      if (await page.$('#panel > .lb-sheet.lineup')) { await jsClick(page, '.lb-sheet.lineup [data-a=close]'); await sleep(400); }
      // 賣給老闆
      C(page, () => { window.DipLabEcon.openCounterSell(); }).catch(() => {});
      await page.waitForFunction(() => document.querySelector('.ec-drawer .ec-tile.ec-cs'), null, { timeout: 12000 }).catch(() => {}); await sleep(700);
      const sell = await look({ root: '.ec-drawer', tile: '.ec-tile.ec-cs[data-cid]', id: 'data-cid', cv: '.ec-tcv' });
      await shot(page, 'sell', w, h);
      const okBag = chk(bag, 10, true), okBt = chk(lbt, 9, true), okSell = chk(sell, 9, true);
      const bad = (L, minFs) => (L || []).filter(t => !(t.want ? (t.k === t.want && tagOk(t.m, t.want, U, minFs) && t.m.inBox && (!t.inView || t.m.vis)) : !t.k)).map(t => ({ id: t.id, want: t.want, k: t.k, m: t.m, inView: t.inView }));
      if (process.env.V8_DEBUG) console.log(J({ bag: bad(bag, 10), lbt: bad(lbt, 9), sell: bad(sell, 9), sellAria: (sell || []).map(t => t.aria) }));
      const okSl = lsl.length > 0 && lsl.every(t => t.want ? t.k === t.want && tagOk(t.m, t.want, U, 9) && t.m.inBox : !t.k) && lsl.some(t => t.k);
      const okInfo = !!bl && bl.tx === wl;
      const cnt = L => L ? `${L.filter(t => t.k).length}/${L.filter(t => t.want).length}${L.some(t => 'inView' in t) ? `（整顆在畫面上 ${L.filter(t => t.k && t.inView).length}）` : ''}` : '沒開';
      record('U5', size, okBag && okBt && okSl && okSell && okInfo && !errs(page).length,
        `包包 ${cnt(bag)} 張掛籤（${okBag}、看得到的都整個看得到）、點「${bt && U.tag[bt.want]}」那張＝「${bl && bl.tx}」（要「${wl}」）；上場面板 包包格 ${cnt(lbt)}（${okBt}）、上場格 ${cnt(lsl)}（${okSl}）；賣給老闆 ${cnt(sell)}（${okSell}）；` +
        `字級 ${J([...new Set([].concat(bag || [], lbt || [], lsl, sell || []).filter(t => t.m).map(t => t.m.fs))])}；${errTxt(page)}`);
    } catch (e) { record('U5', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U6：對決裡的備援小提示 ----------------
  if (want('U6')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      const U = await (async () => { await openTitle(page, Q('')); return C(page, () => window.DipLabContent.v8.ui); })();
      const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40 }, patch: TAG_ALL, seen: { tip_v8tag: false } });
      await page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return b && !b.hidden && b.getAttribute('data-tip') === 'tip_v8tag'; }, null, { timeout: 12000 }).catch(() => {});
      await sleep(400);
      const t1 = await duelTip(page);
      const v = await C(page, () => window.DipLabDuel.api().view()), ti = (v.tags || []).findIndex(Boolean);
      const gb = await C(page, ti => { const g = document.querySelector(`.dl-p .tile[data-i="${ti}"] .v8t`); if (!g) return null; const r = g.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, ti);
      await shot(page, 'tip', w, h);
      await sleep(3000);
      const t2 = await duelTip(page);
      await page.touchscreen.tap(t2.x || w / 2, t2.y || h / 2);
      await page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return !b || b.hidden || b.getAttribute('data-tip') !== 'tip_v8tag'; }, null, { timeout: 4000 }).catch(() => {});
      await sleep(400);
      const t3 = await duelTip(page);
      // 下一場不再出：重進同一場（重新整理回標題、繼續）
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]');
      await duelReady(page, 30000).catch(() => {}); await sleep(3500);
      const t4 = await C(page, () => document.querySelector('#tutTip .tut-tip:not([hidden])[data-tip="tip_v8tag"]') ? 1 : 0);
      const okT = ok && t1.on && t1.id === 'tip_v8tag' && t1.tx === U.tipTag && t1.tap && t1.fit && contains(t1.ring, gb) && t2.on && t2.id === 'tip_v8tag' && !(t3.on && t3.id === 'tip_v8tag') && t3.seen && t3.mem && t4 === 0;
      record('U6', size, okT && !errs(page).length,
        `${ok ? '' : '（進對決 duelReady 沒等到）'}手牌第 ${ti} 張有籤：小提示「${t1.tx}」（${t1.id}、等點 ${t1.tap}、圈著籤 ${contains(t1.ring, gb)}、在畫面裡 ${t1.fit}）；3 秒後還在 ${t2.on}；點了收掉 ${!(t3.on && t3.id === 'tip_v8tag')}、記成看過 ${t3.seen}；重進那一場不再出 ${t4 === 0}；${errTxt(page)}`);
    } catch (e) { record('U6', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U7：v8 關（沒有快照的一趟） ----------------
  if (want('U7')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      const STALE = (run, s, Ct) => { run.tag = {}; run.bag.forEach((id, k) => { run.tag[id] = ['first', 'mint', 'sign'][k % 3]; }); };
      await start(page, { seed: { pos: 6 }, v8off: true, patch: STALE });
      const r0 = await C(page, () => ({ v8: window.__lab.run.v8 == null, tag: Object.keys(window.__lab.run.tag || {}).length }));
      await jsClick(page, '.lb-bagline [data-a=bag]'); await page.waitForSelector('.lb-sheet.float.bag', { timeout: 5000 }).catch(() => {}); await sleep(500);
      const nBag = await C(page, () => document.querySelectorAll('.v8t').length);
      await jsClick(page, '.lb-sheet.float.bag [data-a=close]'); await sleep(400);
      await jsClick(page, '.lb-lurow'); await page.waitForSelector('#panel > .lb-sheet.lineup', { timeout: 5000 }).catch(() => {}); await sleep(500);
      const nLu = await C(page, () => document.querySelectorAll('.v8t').length);
      await luGo(page);
      await jsClick(page, '[data-a=go]'); const ok = await duelReady(page, 30000); await sleep(600);
      const d = await C(page, () => { const d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(); return { v8: 'v8' in d, pTag: 'pTag' in d, tags: 'tags' in v, n: document.querySelectorAll('.v8t, .v8c, .v8s, .v8tg').length }; });
      await C(page, () => window.DipLabDuel.api().play(window.DipLabEngine.legalActions(window.__lab.rawDuel()).find(a => !a.ace && !a.apex)));
      await sleep(2500);
      const n2 = await C(page, () => document.querySelectorAll('.v8t, .v8c, .v8s, .v8tg').length);
      record('U7', size, r0.v8 && r0.tag > 0 && nBag === 0 && nLu === 0 && ok && !d.v8 && !d.pTag && !d.tags && d.n === 0 && n2 === 0 && !errs(page).length,
        `run.v8 沒有 ${r0.v8}（存檔裡殘留 ${r0.tag} 個籤）：包包 ${nBag}、上場面板 ${nLu}、對決 ${d.n}（duel.v8 ${d.v8}、pTag ${d.pTag}、view().tags ${d.tags}）、出一手後 ${n2}；${errTxt(page)}`);
    } catch (e) { record('U7', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
}


// ===================================================================================== 第二部分（第 4 棒：盲選、委託、第一次）
const SHOTS2 = process.env.V8_SHOTS2 || '/tmp/claude-0/s/913273823859/scratchpad/v8/shots/u2';
try { fs.mkdirSync(SHOTS2, { recursive: true }); } catch (_) {}
const shot2 = (page, name, w, h) => page.screenshot({ path: `${SHOTS2}/u2-${name}-${w}x${h}.png` }).catch(() => {});
const SEEN2 = { v8blind: true, v8ask: true };
// 假播放器（e2e-bgm 那一套的精簡版）：試聽網址只回 64 bytes、記下每一次 play 的那張（fx.js 讀 window.__dipFakeAudio）
const FAKE = () => {
  window.__dipFakeAudio = { calls: [] };
  const of = window.fetch;
  window.fetch = function (u) { const s = String((u && u.url) || u); if (/itunes-assets\//.test(s)) return Promise.resolve(new Response(new ArrayBuffer(64), { status: 200 })); return of.apply(this, arguments); };
  try { Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' }, configurable: true }); } catch (_) {}
};
const audioIds = page => C(page, () => (window.__dipFakeAudio ? window.__dipFakeAudio.calls : []).map(c => c.id));
const box = (page, sel) => C(page, s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }, sel);
const tapBox = async (page, sel, dx, dy) => { const b = await box(page, sel); if (!b) return null; await page.touchscreen.tap(dx == null ? b.cx : b.x + dx, dy == null ? b.cy : b.y + dy); return b; };
const until = async (page, f, a, ms = 5000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const askV = page => C(page, () => window.DipLabEngine.askView(window.__lab.run, window.DipLabContent));
const ecDbg = page => C(page, () => window.DipLabEcon.debug());
// 抽屜放得下（e2e-econ 第 2 項的量法）：抽屜內容不溢出（或走格子自己捲的 .ec-scroll）、整個在畫面裡、整頁不捲（#app 本身 overflow hidden，不量它）
const drawerFit = page => C(page, () => { const el = document.querySelector('.ec-drawer'); if (!el) return null; const r = el.getBoundingClientRect(), de = document.documentElement;
  return { sh: el.scrollHeight, ch: el.clientHeight, top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, docY: de.scrollHeight - innerHeight, docX: de.scrollWidth - innerWidth, grid: el.classList.contains('ec-scroll') }; });
const drawerOk = m => !!m && (m.grid || m.sh <= m.ch + 1) && m.top >= -0.5 && m.bottom <= m.vh + 0.5 && m.docY <= 1 && m.docX <= 1;
const toasts = page => C(page, () => [...document.querySelectorAll('.lb-toast')].map(e => e.textContent));
// 截圖前等那個東西淡入完（泡泡、吐司都是淡入的；偵測到就截會截到透明的）
const opaque = (page, sel, ms = 1500) => until(page, s => { const e = [...document.querySelectorAll(s)].pop(); return !!e && getComputedStyle(e).opacity === '1'; }, sel, ms);
const saveV8 = page => C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); return { v8: s.v8 || null, seen: s.seen || {} }; });
// 抽屜開好、人走到了（走路中抽屜的鈕不收點擊）
const drawerReady = page => until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.open && !d.walking && document.querySelector('.ec-drawer .ec-one, .ec-drawer .ec-ask')); }, null, 10000);
// 抽屜翻到某一張（翻箱子：不算點擊）
const flipTo = async (page, id) => { const d = await ecDbg(page), i = d.ids.indexOf(id); if (i >= 0 && i !== d.idx) { await C(page, i => { const b = document.querySelector('.ec-drawer .ec-th[data-i="' + i + '"]'); if (b) b.click(); }, i); await sleep(700); } return i; };
// 等熟客進門、停下來（活店）：回他那一格
const waitRegular = async (page, who, ms = 25000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const cs = await C(page, () => window.__lab.crowd.state());
    const sl = cs && cs.ask && cs.ask.done && (cs.slots || []).find(x => x.on && x.who === who && !x.walking && !x.hidden);
    if (sl) return { cs, sl };
    await sleep(300);
  }
  return null;
};

// 改版前的 game-lab：git archive 到 scratchpad、其他頂層檔案用連結，另開一個本機伺服器（只關自己開的）
let HEAD_SRV = null;
async function headBase() {
  if (process.env.V8_HEAD) return process.env.V8_HEAD.replace(/\/+$/, '');
  if (HEAD_SRV) return HEAD_SRV.base;
  const root = new URL('../../', import.meta.url).pathname.replace(/\/+$/, '');
  // 改版前＝HEAD 往回第一個還沒有 C.v8 的提交（v8 提交之後 HEAD 本身就有 v8，不能拿來當基準）；V8_BASE_REV 可指定
  const git = a => execFileSync('git', ['-C', root].concat(a)).toString();
  let rev = process.env.V8_BASE_REV || null;
  if (!rev) for (const c of git(['rev-list', '--first-parent', '--max-count=400', 'HEAD']).trim().split('\n')) {
    let tx = ''; try { tx = git(['show', c + ':game-lab/content.js']); } catch (_) { continue; }
    if (!/\bC\.v8 = \{/.test(tx)) { rev = c; break; }
  }
  if (!rev) throw new Error('找不到改版前的提交（V8_BASE_REV 指定）');
  const sha = git(['rev-parse', rev]).trim().slice(0, 12);
  const dir = process.env.V8_HEAD_DIR || `/tmp/claude-0/s/913273823859/scratchpad/v8/head-${sha}`;
  if (!fs.existsSync(dir + '/game-lab/index.html')) {
    fs.mkdirSync(dir, { recursive: true });
    execFileSync('bash', ['-c', `git -C "${root}" archive ${sha} game-lab | tar -x -C "${dir}"`]);
    for (const f of fs.readdirSync(root)) if (f !== 'game-lab' && f !== '.git' && !fs.existsSync(dir + '/' + f)) fs.symlinkSync(root + '/' + f, dir + '/' + f);
  }
  const srv = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
  const port = await new Promise((res, rej) => { let b = ''; const on = d => { b += d; const m = /port (\d+)/.exec(b); if (m) res(+m[1]); }; srv.stdout.on('data', on); srv.stderr.on('data', on); setTimeout(() => rej(new Error('HEAD 伺服器沒起來 ' + b)), 10000); });
  HEAD_SRV = { srv, base: `http://127.0.0.1:${port}`, sha };
  return HEAD_SRV.base;
}
// 固定亂數（mulberry32）：人物的待機相位等用 Math.random 的地方兩邊一樣
const RNG = () => { let a = 20261210; Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// 假時鐘往前推（每 100 ms 讓頁面喘一下，載圖、字型照真的時間）
const clockUntil = async (page, f, ms) => { for (let t = 0; t < ms; t += 100) { if (await page.evaluate(f).catch(() => false)) return true; await page.clock.runFor(100); await sleep(15); } return false; };
const clockRun = async (page, ms) => { for (let t = 0; t < ms; t += 100) { await page.clock.runFor(100); await sleep(15); } };
// 店裡的人（老闆、你、客人）在畫面上的框：拿兩個熱點的場景格與畫面點換算；人＝腳底往上 56 格、左右各 15 格（頭上的表情符號也算進去）
const ACTOR_RECTS = () => {
  const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), pts = sh.hotPoints(); let a = null, b = null;
  for (const p of pts) { for (const q of pts) if (Math.abs(p.art[0] - q.art[0]) > 30 && Math.abs(p.art[1] - q.art[1]) > 30) { a = p; b = q; break; } if (a) break; }
  if (!a) return [];
  const sx = (b.x - a.x) / (b.art[0] - a.art[0]), sy = (b.y - a.y) / (b.art[1] - a.art[1]), X = x => hb.left + a.x + (x - a.art[0]) * sx, Y = y => hb.top + a.y + (y - a.art[1]) * sy;
  return ['p', 'f', 'o'].map(id => sh.pos(id)).filter(q => q && !q.hidden).map(q => [Math.floor(X(q.x - 18)), Math.floor(Y(q.y - 58)), Math.ceil(X(q.x + 18)), Math.ceil(Y(q.y + 4))]);   // ±18 格：手上拿著唱片、走路擺手的那幾格會多出 1–2 格（430×932 實測框外一條 1 點寬）
};
// 拍一份「?v8=0 的來客畫面＋新進那箱的抽屜」（base＝哪一個伺服器；v8off＝種檔前把 content 的 v8 關掉；v8on＝對照組，不帶 ?v8=0）
async function v0Shots(browser, w, h, base, o = {}) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
  try {
    // v162 店面重排、v160 店面加大：這一項比的是 v8 的開關，不是店面 → 現在這一頁也用改版前那一份店面資料
    if (HEAD_SRV && base !== HEAD_SRV.base) { const j = await (await fetch(`${HEAD_SRV.base}/game-lab/shops/dip.json`)).json(); j.cameras.night0 = j.cameras.night; const oldShop = JSON.stringify(j); await ctx.route(/shops\/dip\.json/, q => q.fulfill({ contentType: 'application/json', body: oldShop })); }
    await page.addInitScript(RNG);
    await page.clock.install({ time: new Date('2026-12-01T20:00:00+08:00') });
    // v9 盆栽養成開著的時候來客畫面多一顆水滴：這一項比的是 v8 的開關，v9 一律關著（?v9=0；改版前那一份不認得、沒差），對照組（v8 開著）也一樣
    const url = `${base}/game-lab/index.html?debug=1&seed=${SEED}&v9=0${o.v8on ? '' : '&v8=0'}`;
    const title = () => window.__lab && window.__lab.screen && window.__lab.screen() === 'title';
    // 假時鐘一律推固定的量（店景時間、選中框的虛線、眨眼都照它走：兩頁推得一樣多＝同一格）；推完還沒到才多推（照實記在 late）
    let late = 0;
    const fixed = async (ms, f) => { await clockRun(page, ms); if (f && !(await page.evaluate(f).catch(() => false))) { late++; await clockUntil(page, f, 20000); } };
    await page.goto(url); await fixed(3000, title);
    if (o.v8off) await C(page, () => { window.DipLabContent.v8.on = false; });
    await seedRun(page, Object.assign({ seen: seenAll() }, MAIN, { pos: 9, money: 6000 }));
    await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.player = { name: '你', avatar: { head: 'neat', hair: 'k', shirt: 'b', pants: 'k', skin: 's' } }; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); });
    await page.goto(url); await fixed(3000, title);
    await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 8000 }).catch(() => {});
    await clockRun(page, 1000);
    await C(page, () => document.querySelector('[data-a=cont]').click());
    await fixed(8000, () => window.__lab.screen() === 'night');
    // 一拍＝連拍三張（間隔 100 ms）：選中那一箱的虛線框一明一暗（每 1/6 秒換一次），兩頁對到同一相位的那一張就算
    const snap3 = async () => { const out = []; for (let i = 0; i < 3; i++) { if (i) await page.clock.runFor(100); await sleep(30); out.push((await page.screenshot({ animations: 'disabled' })).toString('base64')); } return out; };
    // 封面圖是真的網路載入（不吃假時鐘）：機器忙的時候 HEAD 那頁可能還有一張沒畫上去（390×664 實測一塊 14×12 的差三次都一樣）→ 先等網路靜下來、兩頁一樣再推 300 ms 讓舞台重畫
    const settle = async () => { await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {}); await clockRun(page, 300); };
    await settle();
    // 改版前那一份先換成現在的字（店主 2026-12-22：包包改叫背包、王牌也算一張＝9 張；那顆鈕的字外面多包一層 span）：這兩個字以外照舊逐像素比
    const words = async () => { if (!o.v8off && !o.v8on) await C(page, () => {
      const b = document.querySelector('.lb-bagline .bag'); if (b) b.innerHTML = '<span>' + b.innerHTML.replace('包包', '背包').replace(/\d+/, n => +n + 1) + '</span>';
      const d = document.querySelector('.ec-drawer'); if (!d) return; const w = document.createTreeWalker(d, 4); let n; while ((n = w.nextNode())) n.nodeValue = n.nodeValue.replace(/包包 (\d+) 張/, (_, k) => '背包 ' + (+k + 1) + ' 張'); }); };
    await words();
    const night = await snap3(), mN = await C(page, ACTOR_RECTS);
    const dom1 = await C(page, () => ({ v8: document.querySelectorAll('.v8ask, .v8askw, .v8pop, .cw-askmk, .ds-say.v8s, .v8t').length, blind: window.__lab.stage.blindState ? window.__lab.stage.blindState() : null }));
    await C(page, () => { window.DipLabEcon.openBin('new'); });
    await clockRun(page, 3000);
    await settle();
    // 抽屜那一張只比抽屜本身（上面的舞台在來客畫面那一張比過了；抽屜開著時選中那一箱的虛線框一明一暗，相位跟著開抽屜那一格走）
    await words();
    const drawer = await snap3(), mD = await C(page, () => { const d = document.querySelector('.ec-drawer'); return d ? [[0, 0, innerWidth, Math.floor(d.getBoundingClientRect().top) - 1]] : []; });
    const dom2 = await C(page, () => ({ v8: document.querySelectorAll('.ec-pk, .ec-thpk, .ec-unw, .ec-ask, .v8t').length, first: window.DipLabEcon.debug().ids[0] || null }));
    return { night, drawer, mN, mD, dom1, dom2, late, errs: errs(page) };
  } finally { await ctx.close(); }
}
// 兩張 PNG 的差；skip＝不比的框（[x0, y0, x1, y1]，畫面 px）：店裡的人（眨眼、呼吸、老闆的手照店景時間走，兩頁的時間點對不齊）
async function pxDiff(browser, a, b, skip) {
  const { ctx, page } = await newPage(browser, 100, 100, { dpr: 1 });
  try {
    await page.setContent('<html><body></body></html>');
    return await C(page, async ([a, b, skip]) => {
      const load = s => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/png;base64,' + s; });
      const [ia, ib] = await Promise.all([a, b].map(load));
      const W = ia.width, H = ia.height;
      if (ib.width !== W || ib.height !== H) return { n: -1 };
      const px = im => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, W, H).data; };
      const da = px(ia), db = px(ib), out = q => skip.some(r => q[0] >= r[0] && q[0] <= r[2] && q[1] >= r[1] && q[1] <= r[3]);
      let n = 0, masked = 0, bb = null;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; if (da[k] === db[k] && da[k + 1] === db[k + 1] && da[k + 2] === db[k + 2]) continue; if (out([x, y])) { masked++; continue; } n++; bb = bb ? [Math.min(bb[0], x), Math.min(bb[1], y), Math.max(bb[2], x), Math.max(bb[3], y)] : [x, y, x, y]; }
      return { n, masked, bb };
    }, [a, b, skip || []]);
  } finally { await ctx.close(); }
}

async function runSize2(browser, w, h, first) {
  const size = `${w}x${h}`;

  // ---------------- U8：盲選 ----------------
  if (want('U8')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 3000 }, seen: SEEN2 });       // 第 9 位那一包帶籤（近全新）：順便看翻開那張的籤
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const bv = await C(page, () => window.DipLabEngine.blindView(window.__lab.run, window.DipLabContent));
      const bs0 = await C(page, () => window.__lab.stage.blindState());
      await shot2(page, 'blind-stage', w, h);
      const hot = await tapHot(page, `h => h.id === 'bin:new'`);
      await page.waitForSelector('.ec-drawer .ec-one', { timeout: 8000 }).catch(() => {});
      await sleep(1500);
      const d0 = await ecDbg(page);
      const look = await C(page, () => {
        // v8.2 S2：兩包並排（.ec-two）；這裡量第一包（紙上價錢貼紙 .ec-pkpr；舊的單包是 .ec-bpv）
        const one = document.querySelector('.ec-drawer .ec-one'), pk = one && one.querySelector('.ec-pk'), wd = pk && pk.querySelector('.ec-pkw'), bt = one && one.querySelector('[data-a=blind]'), pv = one && one.querySelector('.ec-pkpr, .ec-bpv'), th = document.querySelector('.ec-drawer .ec-th[data-i="0"]');
        const R = e => e.getBoundingClientRect(), inside = (a, b) => a.left >= b.left - .5 && a.right <= b.right + .5 && a.top >= b.top - .5 && a.bottom <= b.bottom + .5;
        return { pk: !!pk, words: wd ? [...wd.children].map(e => e.textContent) : [], wordsTx: wd ? wd.textContent : '', wIn: !!(pk && wd && inside(R(wd), R(pk))), bt: bt ? bt.textContent : '', pv: pv ? pv.textContent : '', thpk: !!(th && th.classList.contains('ec-thpk')), cover: !!(one && one.querySelector('.ec-cv img, img.ec-cvimg')) };
      });
      const sc0 = await drawerFit(page);
      await shot2(page, 'blind-pack', w, h);
      // 買：拆紙（≤1.2 秒）、拆的時候吐司還沒出
      const t0 = Date.now();
      await tapBox(page, '.ec-drawer .ec-one [data-a=blind]');
      await sleep(120);
      const mid = await C(page, () => ({ unw: window.DipLabEcon.debug().unw, layer: !!document.querySelector('.ec-unw'), toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|') }));
      await sleep(250); await shot2(page, 'blind-unwrap', w, h);
      await until(page, () => !window.DipLabEcon.debug().unw, null, 4000);
      const ms = Date.now() - t0;
      await sleep(500);
      // v8.2 S2：存的是兩包的形狀 {pos, packs:[…], bought: 索引}（第一顆鈕＝第一包）
      const fin = await C(page, () => { const r = window.__lab.run, B0 = r.shop.blind, B = B0 && Array.isArray(B0.packs) ? B0.packs[B0.bought] : B0, one = document.querySelector('.ec-drawer .ec-one'), g = one && one.querySelector('.v8t');
        return { id: B && B.id, bought: !!(B0 && B0.bought === 0), tag: B && B.tag || null, bag: r.bag.includes(B && B.id), rtag: (r.tag || {})[B && B.id] || null, chip: g ? g.textContent : null, chipK: g ? g.dataset.v8t || g.className : null,
          album: B && window.DipLabContent.cards[B.id] ? window.DipLabContent.cards[B.id].album : '', toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|'), pk: !!document.querySelector('.ec-drawer .ec-one .ec-pk') }; });
      await opaque(page, '.lb-toast'); await shot2(page, 'blind-open', w, h);
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer'), null, 5000); await sleep(800);
      const bs1 = await C(page, () => window.__lab.stage.blindState());
      const wOk = bv && look.words.length === 3 && bv.words.every((x, i) => look.words[i] === x);
      const ok = !!bv && !!bs0 && bs0.bin === 'new' && !!hot && d0.ids[0] === '#blind0' && d0.ids[1] === '#blind1' && d0.idx === 0 && look.pk && wOk && look.wIn && look.bt === U.blindBuy && /1,500/.test(look.pv) && look.thpk && drawerOk(sc0) &&
        mid.unw && mid.layer && !mid.toast.includes(fin.album) && ms <= 1300 && fin.bought && fin.bag && !fin.pk && fin.toast.includes('《' + fin.album + '》') &&
        (fin.tag ? fin.rtag === fin.tag && fin.chip === U.tag[fin.tag] : !fin.rtag && !fin.chip) && bs1 === null && !errs(page).length;
      record('U8', size, ok, `舞台小包 ${J(bs0)}；真點箱子 ${hot ? hot.id : '沒點到'} → 抽屜第一格 ${d0.ids[0]}（idx ${d0.idx}）：牛皮紙 ${look.pk}、手寫詞 ${J(look.words)}（要 ${J(bv && bv.words)}、在紙上 ${look.wIn}）、` +
        `價錢「${look.pv}」、鈕「${look.bt}」、縮圖列第一格牛皮紙 ${look.thpk}、捲動 ${J(sc0)}；買了 0.12 秒：拆紙中 ${mid.unw}／那一層 ${mid.layer}、吐司「${mid.toast}」；拆完 ${ms} ms；` +
        `翻開《${fin.album}》進包包 ${fin.bag}、籤 ${fin.tag}（run.tag ${fin.rtag}、封面「${fin.chip}」）、吐司「${fin.toast}」；關抽屜後小包 ${J(bs1)}；${errTxt(page)}`);
    } catch (e) { record('U8', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
  // ---------------- U8b：點一下略過；小包真的畫在舞台上 ----------------
  if (want('U8b')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 6, money: 3000 }, seen: SEEN2 });
      // 小包那一塊（場景格 → 畫面座標：拿兩個熱點的場景格與畫面點換算）
      const rect = await C(page, () => {
        const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), B = st.blindState(); if (!B || !B.rect) return null;
        const pts = sh.hotPoints(); let a = null, b = null;
        for (const p of pts) for (const q of pts) if (Math.abs(p.art[0] - q.art[0]) > 30 && Math.abs(p.art[1] - q.art[1]) > 30) { a = p; b = q; break; }
        if (!a) return null;
        const sx = (b.x - a.x) / (b.art[0] - a.art[0]), sy = (b.y - a.y) / (b.art[1] - a.art[1]);
        const x = hb.left + a.x + (B.rect[0] - a.art[0] - 0.5) * sx, y = hb.top + a.y + (B.rect[1] - a.art[1] - 0.5) * sy;
        return { x: Math.round(x), y: Math.round(y), w: Math.round(B.rect[2] * sx), h: Math.round(B.rect[3] * sy) };
      });
      let px = null;
      if (rect) {
        const clip = { x: Math.max(0, rect.x), y: Math.max(0, rect.y), width: rect.w, height: rect.h };
        const on = (await page.screenshot({ clip })).toString('base64');
        await C(page, () => { window.__lab.stage.blind(null); }); await sleep(400);
        const off = (await page.screenshot({ clip })).toString('base64');
        await C(page, () => { window.__lab.stage.blind(function () { var r = window.__lab.run, v = r && window.DipLabEngine.blindView(r, window.DipLabContent); return window.__lab.screen() === 'night' && v && !v.bought && v.why !== 'notNow' ? { bin: 'new', n: (v.packs || []).length || 1 } : null; }); });
        const dd = await pxDiff(browser, on, off);
        px = { rect, n: dd.n, area: rect.w * rect.h };
      }
      await C(page, () => { window.DipLabEcon.openBin('new'); });
      await page.waitForSelector('.ec-drawer .ec-one [data-a=blind]', { timeout: 8000 }).catch(() => {});
      await sleep(1200);
      await tapBox(page, '.ec-drawer .ec-one [data-a=blind]');
      await sleep(150);
      const u1 = (await ecDbg(page)).unw;
      const t0 = Date.now();
      await tapBox(page, '.ec-drawer .ec-one');                      // 點一下＝略過
      await until(page, () => !window.DipLabEcon.debug().unw, null, 2000);
      const ms = Date.now() - t0;
      await sleep(200);
      const fin = await C(page, () => { const r = window.__lab.run, B0 = r.shop.blind, B = B0 && Array.isArray(B0.packs) ? B0.packs[B0.bought] : B0, c = B && window.DipLabContent.cards[B.id]; return { bag: r.bag.includes(B && B.id), album: c ? c.album : '', toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|') }; });
      await opaque(page, '.lb-toast'); await shot2(page, 'blind-skip', w, h);
      const ok = !!px && px.n >= px.area * 0.25 && u1 && ms <= 300 && fin.bag && fin.toast.includes('《' + fin.album + '》') && !errs(page).length;
      record('U8b', size, ok, `舞台小包那一塊 ${J(px && px.rect)}：畫／不畫差 ${px ? px.n : '?'} 點（面積 ${px ? px.area : '?'}）；拆紙中 ${u1} → 點一下 ${ms} ms 就翻開、進包包 ${fin.bag}、吐司「${fin.toast}」；${errTxt(page)}`);
    } catch (e) { record('U8b', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
  // ---------------- U8c：減少動態 ----------------
  if (want('U8c')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await start(page, { q: Q(''), seed: { pos: 6, money: 3000 }, seen: SEEN2 });
      const bs = await C(page, () => window.__lab.stage.blindState());
      await C(page, () => { window.DipLabEcon.openBin('new'); });
      await page.waitForSelector('.ec-drawer .ec-one [data-a=blind]', { timeout: 8000 }).catch(() => {});
      await sleep(1200);
      await tapBox(page, '.ec-drawer .ec-one [data-a=blind]');
      await sleep(100);
      const r = await C(page, () => { const run = window.__lab.run, B0 = run.shop.blind, B = B0 && Array.isArray(B0.packs) ? B0.packs[B0.bought] : B0, c = B && window.DipLabContent.cards[B.id];
        return { unw: window.DipLabEcon.debug().unw, layer: !!document.querySelector('.ec-unw'), pk: !!document.querySelector('.ec-drawer .ec-one .ec-pk'), bag: run.bag.includes(B && B.id), album: c ? c.album : '', toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|') }; });
      const ok = !!bs && bs.rm && !r.unw && !r.layer && !r.pk && r.bag && r.toast.includes('《' + r.album + '》') && !errs(page).length;
      record('U8c', size, ok, `減少動態：小包 ${J(bs)}（rm＝不晃）；買了 0.1 秒：拆紙中 ${r.unw}、那一層 ${r.layer}、還是牛皮紙 ${r.pk}、進包包 ${r.bag}、吐司「${r.toast}」；${errTxt(page)}`);
    } catch (e) { record('U8c', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U9：委託（活店；從「！」到換好籤，數點擊） ----------------
  if (want('U9')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500,
        patch: (run, s) => { s.settings.sound = true; s.regulars = Object.assign(s.regulars || {}, { tv: { first: true, said: [] } }); } });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const A = await askV(page), L = A.lines;
      const reg = await waitRegular(page, A.who);
      await sleep(1200);
      const hp = await C(page, who => { const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), byId = {}; (st.hotspots() || []).forEach(h => { byId[h.id] = h; });
        const q = sh.hotPoints().find(p => byId[p.id] && byId[p.id].action === 'talk:' + who); return q ? { x: hb.left + q.x, y: hb.top + q.y } : null; }, A.who);
      const mk = await box(page, '.cw-askmk');
      const mkN = await C(page, () => document.querySelectorAll('.cw-askmk').length);
      await shot2(page, 'ask-mark', w, h);
      let clicks = 0;
      const p1 = await tapHot(page, `h => h.action === 'talk:${A.who}'`); if (p1) clicks++;
      await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.open, 8000);
      const s1 = await C(page, () => window.__lab.crowd.talk());
      const pl1 = await box(page, '.ds-say.chat .pl');
      const plG = await C(page, PLGEO11);   // v8.6 Y1：▶ 自己一格（≥36×28）、不碰字、不在泡泡中央三分之一
      await opaque(page, '.ds-say.chat'); await shot2(page, 'ask-chat-1', w, h);
      await sleep(3000);
      const s1b = await C(page, () => window.__lab.crowd.talk());
      const mk1 = await C(page, () => document.querySelectorAll('.cw-askmk').length);
      // ▶（聽：不算）
      await tapBox(page, '.ds-say.chat .pl');
      await until(page, id => (window.__dipFakeAudio.calls || []).some(c => c.id === id), A.id, 4000);
      const au = await audioIds(page);
      const plOn = await C(page, () => !!document.querySelector('.ds-say.chat .pl.on'));
      const s1c = await C(page, () => window.__lab.crowd.talk());
      // 第二段（提示＋「還有呢？」）：v8.6 Y1 起點泡泡正中間＝下一句（▶ 在右上自己一格）
      await tapBox(page, '.ds-say.chat'); clicks++;
      await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.hint, 4000);
      await sleep(300);
      const s2 = await C(page, () => window.__lab.crowd.talk());
      const nx2 = await C(page, () => { const e = document.querySelector('.ds-say.chat .nx.tx2'); return e ? e.textContent : null; });
      const mk2 = await C(page, () => document.querySelectorAll('.cw-askmk').length);
      const sv = await saveV8(page);
      await opaque(page, '.ds-say.chat'); await shot2(page, 'ask-chat-2', w, h);
      await tapBox(page, '.ds-say.chat', 10, 8); clicks++;
      await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.ini, 4000);
      const s3 = await C(page, () => window.__lab.crowd.talk());
      await sleep(300);
      const mk3 = await C(page, () => document.querySelectorAll('.cw-askmk').length), sv3 = await saveV8(page);   // v8.5 X8：第三段出現才記 told、「！」收掉
      // 那一箱（翻箱子：不算）
      const bh = await tapHot(page, `h => h.id === 'bin:${A.bin}'`);
      await page.waitForSelector('.ec-drawer .ec-one', { timeout: 8000 }).catch(() => {});
      await sleep(1500);
      const ti = await flipTo(page, A.id);
      const m0 = await C(page, () => window.__lab.run.money);
      await tapBox(page, '.ec-drawer .ec-one [data-a=buy]'); clicks++;
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askGot'); }, null, 4000);
      await sleep(400);
      const got = await C(page, id => ({ sub: window.DipLabEcon.debug().sub, q: (document.querySelector('.ec-drawer .ec-askq') || {}).textContent || '', keep: (document.querySelector('.ec-drawer [data-a=askKeep]') || {}).textContent || '', give: (document.querySelector('.ec-drawer [data-a=askGive]') || {}).textContent || '',
        money: window.__lab.run.money, inBag: window.__lab.run.bag.includes(id), state: window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state }), A.id);
      const scG = await drawerFit(page);
      await shot2(page, 'ask-got', w, h);
      await tapBox(page, '.ec-drawer [data-a=askGive]'); clicks++;
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askSwap'); }, null, 4000);
      await sleep(400);
      const sw = await C(page, () => { const A = window.DipLabEngine.askView(window.__lab.run, window.DipLabContent), dr = document.querySelector('.ec-drawer');
        const t = [...dr.querySelectorAll('[data-a=apick]')]; return { swap: A.swap || [], all: t.length, on: t.filter(b => !b.disabled).map(b => b.dataset.cid || b.getAttribute('data-id')), hd: dr.textContent, askt: (dr.querySelector('.ec-askt') || {}).textContent || '', scroll: window.DipLabEcon.debug().scroll }; });
      const scS = await drawerFit(page);
      await shot2(page, 'ask-swap', w, h);
      const pick = await C(page, () => { const b = [...document.querySelectorAll('.ec-drawer [data-a=apick]')].find(b => !b.disabled && !b.querySelector('.v8t')); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, id: b.dataset.cid || b.getAttribute('data-id') }; });
      if (pick) { await page.touchscreen.tap(pick.x, pick.y); clicks++; }
      await until(page, () => window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state === 'done', null, 4000);
      await sleep(500);
      const done = await C(page, () => { const r = window.__lab.run; return { tag: r.tag || {}, money: r.money, toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|'), sub: window.DipLabEcon.debug().sub }; });
      const pickId = pick && (pick.id || null);
      const album = await C(page, id => { const c = id && window.DipLabContent.cards[id]; return c ? c.album : ''; }, pickId);
      // v8.2 S4：換好的吐司帶籤效果句（askDone 有 {fx}；字從 v8TagInfo 拿）；v8.3 T2：店裡的吐司＝通用效果句（{plain:true}＝C.v8.ui.fx）
      const fxA = await C(page, k => { const i = window.DipLabEngine.v8TagInfo(window.__lab.run, window.DipLabContent, k, { plain: true }); return i && i.fx ? i.fx : ''; }, A.k);
      const doneTx = U.askDone.replace('{album}', album).replace('{tag}', U.tag[A.k]).replace('{fx}', fxA).replace(/：。$/, '。');
      await shot2(page, 'ask-done', w, h);
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer') && window.__lab.screen() === 'night', null, 5000); await sleep(900);
      const after = await C(page, () => ({ bar: !!document.querySelector('.v8ask'), mk: document.querySelectorAll('.cw-askmk').length, ask: (window.__lab.crowd.state() || {}).ask || null }));
      const swapOk = sw.on.length === sw.swap.length && sw.on.every(id => sw.swap.includes(id));
      const markOk = mkN === 1 && !!mk && !!hp && Math.abs(mk.cx - hp.x) < 40 && mk.b < hp.y;
      const ok = !!reg && markOk && !!p1 && s1 && s1.cat === 'ask' && s1.play === A.id && s1.wait && !!pl1 && plOk11(plG) && s1b && s1b.i === s1.i && s1b.text === L.open && mk1 === 1 && au.includes(A.id) && plOn && s1c.i === s1.i &&
        s2 && s2.text === L.hint && nx2 && nx2.includes(L.more) && mk2 === 1 && !(sv.v8 && sv.v8.told) && s3 && s3.text === L.ini && !s3.more && mk3 === 0 && sv3.v8 && sv3.v8.told && !!bh && ti >= 0 &&
        got.sub && got.sub.kind === 'askGot' && got.q === L.got && got.keep === L.keep && got.give === L.give && got.money === m0 - A.price && !got.inBag && got.state === 'got' && drawerOk(scG) &&
        sw.askt.includes(A.name) && sw.askt.includes(L.thanks) && sw.hd.includes(L.pick) && swapOk && sw.all > 0 && drawerOk(scS) &&
        !!pickId && done.tag[pickId] === A.k && done.money === m0 && !!fxA && done.toast.includes(doneTx) && !done.sub &&
        !after.bar && after.mk === 0 && !after.ask && clicks <= 6 && !errs(page).length;
      record('U9', size, ok, `${A.name}（${A.who}）找《${A.id}》（${A.binZh}、${A.price}）：進門停下 ${!!reg}、頭上「！」${mkN} 個（在他頭上 ${markOk}）→ 點他 → 「${s1 && s1.text}」（▶ ${s1 && s1.play}、等點 ${s1 && s1.wait}；3 秒後還在 ${s1b && s1b.i === s1.i}；` +
        `▶ ${J(plG)}；按 ▶ 放了 ${J(au)}、鈕亮 ${plOn}、沒換句 ${s1c && s1c.i === s1.i}）→ 點泡泡正中間 →「${s2 && s2.text}」（鈕「${nx2}」、「！」還在 ${mk2}、記成聽過 ${!!(sv.v8 && sv.v8.told)}〔要 false〕）→「${s3 && s3.text}」（「！」剩 ${mk3}、記成聽過 ${!!(sv3.v8 && sv3.v8.told)}）→ 點${A.binZh}那箱、翻到第 ${ti} 張 → 買：` +
        `確認「${got.q}」［${got.keep}］［${got.give}］、錢 ${m0}→${got.money}、不在包包 ${!got.inBag}、捲動 ${J(scG)} → 交給老闆：換籤面板「${sw.askt}」、${sw.all} 格能點 ${sw.on.length}（swap ${sw.swap.length}、一致 ${swapOk}）、抽屜捲動 ${sw.scroll}／${J(scS)} → ` +
        `點《${album}》：籤 ${done.tag[pickId]}、錢回到 ${done.money}、吐司「${done.toast}」；關抽屜：細條 ${after.bar}、「！」${after.mk}、導演的委託 ${J(after.ask)}；點了 ${clicks} 下（≤6）；${errTxt(page)}`);
    } catch (e) { record('U9', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U10：v8.3 T5 委託三段先講、冷知識保證段接在後面 ----------------
  if (want('U10')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: (run, s) => { s.settings.sound = true; } });
      const A = await askV(page), L = A.lines;
      const tv0 = await C(page, () => { const r = window.__lab.crowd.regulars(); return !!(r && r.tv && r.tv.first); });
      const reg = await waitRegular(page, A.who);
      await sleep(800);
      await C(page, who => window.__lab.crowd.chat(who), A.who);
      await until(page, () => { const s = window.__lab.crowd.talk(); return !!(s && s.text && !s.pending); }, null, 8000);
      const seq = [];
      for (let g = 0; g < 16; g++) {
        const s = await C(page, () => window.__lab.crowd.talk()); if (!s || !s.text) break;
        seq.push({ i: s.i, cat: s.cat, text: s.text, quote: !!s.quote, hold: s.hold || null, play: s.play || null, more: !!s.more });
        if (seq.length === 4) { await opaque(page, '.ds-say.chat'); await shot2(page, 'ask-trivia', w, h); }   // 透過 API 叫他講（不是真點）：保證段第一泡（這時才舉起那張）
        if (!s.more) break;
        await C(page, () => window.__lab.crowd.next()); await sleep(150);
      }
      const tv1 = await C(page, () => { const r = window.__lab.crowd.regulars(); return !!(r && r.tv && r.tv.first); });
      await C(page, () => window.__lab.crowd.next()); await sleep(300);
      const end = await C(page, () => window.__lab.crowd.talk());
      const tvs = seq.slice(3), lift = tvs[0] && tvs[0].hold;
      // v8.3 T5：第一句就是委託第一段（▶ 目標那張、沒舉東西）→ 提示 → 名字開頭（後面還有：▼）→ 保證段（hello 第 1 泡起才舉著冷知識那張、有 quote 泡）→ 講完記成講過保證段
      const ok = !tv0 && !!reg && seq.length > 4 && seq[0].text === L.open && seq[0].play === A.id && seq[1].text === L.hint && seq[2].text === L.ini && seq[2].more && seq.slice(0, 3).every(x => !x.hold && !x.quote) &&
        !!lift && !tvs[0].quote && tvs.some(x => x.quote) && tvs.every(x => x.hold === lift && !x.play) && tv1 && !end && !errs(page).length;
      record('U10', size, ok, `保證段講過 ${tv0} → 點${A.name}：${J(seq.map(x => (x.quote ? '「' : '') + x.text.slice(0, 12) + (x.hold ? '〔舉 ' + x.hold + '〕' : '') + (x.play ? '▶' : '')))}；` +
        `委託三段先（第一句＝委託第一段 ${seq[0] && seq[0].text === L.open}）、保證段第 ${seq.length ? 4 : '?'} 泡起舉著 ${lift}；記成講過保證段 ${tv1}；講完收 ${!end}；${errTxt(page)}`);
    } catch (e) { record('U10', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U11：細條（活店關）、買到還沒決定、先留著 ----------------
  if (want('U11')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1200, patch: (run, s) => { s.settings.sound = true; } });
      const A = await askV(page), L = A.lines;
      const bar = await box(page, '.lb-night .v8askw .v8ask'), go = await box(page, '.lb-night [data-a=go]');
      const barTx = await C(page, () => (document.querySelector('.v8ask') || {}).textContent || '');
      // 矮螢幕（375×548）：細條收成「下一位」左邊一格（.v8askw.cmp）：同一排、等高、在左邊；字＝熟客名字，整段在 aria-label
      const cmp = await C(page, () => { const w = document.querySelector('.v8askw.cmp'), b = w && w.querySelector('.v8ask'); return w ? { aria: b.getAttribute('aria-label') || '', row: !!w.closest('.v8gorow') } : null; });
      const sc = await noScroll(page);
      await shot2(page, 'ask-bar', w, h);
      const popTx = () => C(page, () => { const e = document.querySelector('.v8pop'); return e ? { tx: (e.querySelector('.tx') || {}).textContent || '', pl: !!e.querySelector('.pl'), nx: (e.querySelector('.nx') || {}).textContent || '' } : null; });
      await tapBox(page, '.v8ask'); await sleep(350);
      const p1 = await popTx();
      await shot2(page, 'ask-pop', w, h);
      if (p1 && p1.pl) { await tapBox(page, '.v8pop .pl'); await until(page, id => (window.__dipFakeAudio.calls || []).some(c => c.id === id), A.id, 4000); }
      const au = await audioIds(page);
      await sleep(3000);
      const p1b = await popTx();
      await tapBox(page, '.v8pop', 12, 8); await sleep(300);
      const p2 = await popTx();
      const barNow = () => C(page, () => { const b = document.querySelector('.v8ask'); return b ? { tx: (b.querySelector('.tx') || b).textContent, aria: b.getAttribute('aria-label') || '' } : null; });
      // v8.6 Y3（rev6 K；NOTES-U11b）：細條也是第三段才記 told，細條換成有箱子那句的時機跟著到第三段（原本 v8.2 S1 是聽到哪一箱＝第二段當下換）
      const sv2 = await saveV8(page), bar2 = await barNow();
      await tapBox(page, '.v8pop', 12, 8); await sleep(300);
      const p3 = await popTx();
      const sv = await saveV8(page), bar3 = await barNow();
      await tapBox(page, '.v8pop', 12, 8); await sleep(300);
      const p4 = await popTx();
      // 聽過再點：v8.2 S1 年代在第一段，照樣三段（第一段帶 ▶）；點外面收
      await tapBox(page, '.v8ask'); await sleep(300);
      const q1 = await popTx();
      await tapBox(page, '.lb-night .nh'); await sleep(300);
      const q2 = await popTx();
      // 買到、還沒決定：關抽屜 → 細條變色；按「下一位」＝先回到確認；先留著（箱子照真的點：關抽屜才會重畫來客畫面）
      await tapHot(page, `h => h.id === 'bin:${A.bin}'`);
      await drawerReady(page); await sleep(600);
      await flipTo(page, A.id);
      await tapBox(page, '.ec-drawer .ec-one [data-a=buy]');
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askGot'); }, null, 4000);
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer') && !!document.querySelector('.v8ask'), null, 5000); await sleep(700);
      const g1 = await C(page, () => ({ got: !!document.querySelector('.v8ask.got'), st: window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state }));
      await shot2(page, 'ask-bar-got', w, h);
      await tapBox(page, '.lb-night [data-a=go]');
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.open && d.sub && d.sub.kind === 'askGot'); }, null, 6000);
      await drawerReady(page); await sleep(400);
      const g2 = await C(page, () => ({ scr: window.__lab.screen(), sub: (window.DipLabEcon.debug().sub || {}).kind || null }));
      await tapBox(page, '.ec-drawer [data-a=askKeep]'); await sleep(600);
      const k = await C(page, id => ({ st: window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state, bag: window.__lab.run.bag.includes(id), toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|') }), A.id);
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer') && window.__lab.screen() === 'night', null, 5000); await sleep(800);
      const gone = await C(page, () => !document.querySelector('.v8ask'));
      const barOk = cmp ? !!bar && !!go && cmp.row && Math.abs(bar.y - go.y) <= 1 && Math.abs(bar.h - go.h) <= 1 && bar.r <= go.x && go.x - bar.r <= 8 && bar.w <= 60 && barTx.includes(A.name) && cmp.aria.includes(L.bar0) && cmp.aria.includes(A.name)
        : !!bar && !!go && bar.b <= go.y + .5 && go.y - bar.b <= 12 && bar.h <= 32 && barTx.includes(L.bar0) && barTx.includes(A.name);   // v8.2 S1：還沒聽到哪一箱＝bar0（只有年代）
      const ok = barOk && (h < 600 || !cmp) && scrollOk(sc) &&
        p1 && p1.tx === L.open && p1.pl && p1.nx.includes(L.more) && au.includes(A.id) && p1b && p1b.tx === L.open && p2 && p2.tx === L.hint && p2.nx.includes(L.more) && !(sv2.v8 && sv2.v8.told) && bar2 && bar2.tx === L.bar0 && p3 && p3.tx === L.ini && sv.v8 && sv.v8.told && bar3 && bar3.tx === L.bar && bar3.aria.includes(L.bar) && !p4 &&
        q1 && q1.tx === L.open && q1.pl && !q2 && g1.got && g1.st === 'got' && g2.scr === 'night' && g2.sub === 'askGot' && k.st === 'kept' && k.bag && k.toast.includes(A.name + '：' + L.kept) && gone && !errs(page).length;
      record('U11', size, ok, `${cmp ? '矮螢幕收成一格「' + barTx + '」（aria「' + cmp.aria + '」）' + J(bar && { x: Math.round(bar.x), y: Math.round(bar.y), w: Math.round(bar.w), h: Math.round(bar.h) }) + '、「下一位」' + J(go && { x: Math.round(go.x), y: Math.round(go.y), h: Math.round(go.h) }) : '細條「' + barTx + '」' + J(bar && { y: Math.round(bar.y), h: Math.round(bar.h) }) + '、「下一位」上緣 ' + (go && Math.round(go.y)) + '（間距 ' + (bar && go ? Math.round(go.y - bar.b) : '?') + '）'}、捲動 ${J(sc)}；點它：「${p1 && p1.tx}」▶ ${p1 && p1.pl}（放了 ${J(au)}、3 秒後還在 ${p1b && p1b.tx === L.open}）［${p1 && p1.nx}］→「${p2 && p2.tx}」［${p2 && p2.nx}］（told ${!!(sv2.v8 && sv2.v8.told)}、細條照舊「${bar2 && bar2.tx}」）→「${p3 && p3.tx}」（told ${!!(sv.v8 && sv.v8.told)}、細條換成「${bar3 && bar3.tx}」）→ 收 ${!p4}；` +
        `聽過再點「${q1 && q1.tx}」▶ ${q1 && q1.pl}、點外面收 ${!q2}；買到沒決定：細條變色 ${g1.got}（${g1.st}）→ 按「下一位」＝${g2.scr} 畫面、抽屜 ${g2.sub} → 先留著：${k.st}、進包包 ${k.bag}、吐司「${k.toast}」→ 細條不在 ${gone}；${errTxt(page)}`);
    } catch (e) { record('U11', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U12：盲選、委託第一次的老闆泡泡 ----------------
  if (want('U12')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, wait: 300 });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const v8say = () => C(page, () => [...document.querySelectorAll('.ds-say.v8s')].map(e => e.textContent));
      // 等點的那一句（老闆今天留的那張、客人到對戰台的開場白）在的話先點掉：老闆第一次那句排在它們後面
      const waitSay = async ms => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await v8say(); if (v.length) return v; const ow = await box(page, '.ds-say.wait:not(.v8s)'); if (ow) { await sleep(700); await page.touchscreen.tap(ow.cx, ow.cy); } await sleep(300); } return []; };
      const a1 = await waitSay(15000);
      const sv1 = await saveV8(page);
      await opaque(page, '.ds-say.v8s'); await shot2(page, 'first-blind', w, h);   // v8.2 S3（NOTES-U6）：盲選先（盲選只擺這一位、委託整輪都在）
      await sleep(3000);
      const a2 = await v8say();
      // 不擋操作：點包包照開、泡泡收掉
      await tapBox(page, '.lb-bagline [data-a=bag]');
      const bagOpen = await until(page, () => !!document.querySelector('.lb-sheet.float.bag'), null, 4000);
      const a3 = await v8say();
      await jsClick(page, '.lb-sheet.float.bag [data-a=close]'); await sleep(500);
      // 委託那句：同一個來客畫面不出第二則；v8.3 T7（NOTES-U8）：同一位重新整理也不出（講過的那則存進存檔）；下一位才說
      let b1 = await waitSay(4000), via = 'same', b0 = null;
      if (!b1.length) { await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); b0 = await waitSay(6000); b1 = b0; via = 'reload'; }
      if (!b1.length) { await C(page, () => window.__lab.jump(10)); await waitScreen(page, 'night', 20000); b1 = await waitSay(15000); via = 'next'; }
      const sv2 = await saveV8(page);
      await opaque(page, '.ds-say.v8s'); await shot2(page, 'first-ask', w, h);
      await page.touchscreen.tap(Math.round(w / 2), 50); await sleep(400);
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000);
      const c1 = await waitSay(6000);
      // 靜音：細條第一段直接是提示
      await tapBox(page, '.v8ask'); await sleep(300);
      const p1 = await C(page, () => { const e = document.querySelector('.v8pop'); return e ? { tx: (e.querySelector('.tx') || {}).textContent || '', pl: !!e.querySelector('.pl') } : null; });
      const A = await askV(page);
      const ok = a1.length === 1 && a1[0] === U.ownerBlind && sv1.seen.v8blind && !sv1.seen.v8ask && a2.length === 1 && bagOpen && !a3.length && via === 'next' && b1.length === 1 && b1[0] === U.ownerAsk && sv2.seen.v8ask && !c1.length &&
        p1 && p1.tx === A.lines.openMute && !p1.pl && !errs(page).length;   // v8.2 S1：靜音＝第一段只剩年代（openMute，沒有 ▶）
      record('U12', size, ok, `盲選第一次：「${a1.join('｜')}」（記成看過 ${sv1.seen.v8blind}、委託還沒 ${!sv1.seen.v8ask}）、3 秒後還在 ${a2.length === 1}；點包包照開 ${bagOpen}、泡泡收掉 ${!a3.length}；` +
        `委託第一次（${via === 'same' ? '關包包重畫來客畫面就出（不該）' : via === 'reload' ? '同一位重新整理就出（不該，T7）' : '同一位重新整理不出 ' + J(b0) + '、下一位'}）：「${b1.join('｜')}」（記成看過 ${sv2.seen.v8ask}）；再進來：${c1.length ? '又出 ' + c1.join('｜') : '不再出'}；靜音的細條第一段「${p1 && p1.tx}」▶ ${p1 && p1.pl}；${errTxt(page)}`);
    } catch (e) { record('U12', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U12b：委託過期（這一輪打完沒交）＝下一次來客畫面他說一句（吐司，一件一次） ----------------
  if (want('U12b')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 300, patch: (run, s, Ct, E) => { E.jumpTo(run, Ct, 11); } });
      const A = await askV(page);
      const want0 = A ? A.name + '：' + A.lines.lapse : '';
      const t0 = Date.now(); let got = '';
      while (Date.now() - t0 < 15000) {
        const tx = (await toasts(page)).join('|'); if (want0 && tx.includes(want0)) { got = tx; break; }
        const ow = await box(page, '.ds-say.wait'); if (ow) { await sleep(600); await page.touchscreen.tap(ow.cx, ow.cy); }
        await sleep(300);
      }
      const bar = await C(page, () => !!document.querySelector('.v8ask'));
      const sv = await saveV8(page);
      await opaque(page, '.lb-toast'); await shot2(page, 'ask-lapse', w, h);
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000);
      let again = false; const t1 = Date.now();
      while (Date.now() - t1 < 8000) { if ((await toasts(page)).join('|').includes(want0)) { again = true; break; } const ow = await box(page, '.ds-say.wait'); if (ow) { await sleep(600); await page.touchscreen.tap(ow.cx, ow.cy); } await sleep(300); }
      const ok = !!A && A.state === 'gone' && !!got && !bar && sv.v8 && !!sv.v8.lapse && !again && !errs(page).length;
      record('U12b', size, ok, `第 9 位的委託沒交、跳到第 11 位：${A && A.state}；吐司「${got}」（要「${want0}」）、細條 ${bar}、記著講過 ${!!(sv.v8 && sv.v8.lapse)}；再進來又講 ${again}；${errTxt(page)}`);
    } catch (e) { record('U12b', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U13：?v8=0＝改版前的畫面（逐像素） ----------------
  if (want('U13')) {
    try {
      const hb = await headBase();
      const cur = process.env.LAB_BASE ? process.env.LAB_BASE.replace(/\/+$/, '') : new URL(Q('')).origin;
      // 逐像素：店裡的人那幾框不比（眨眼、呼吸照店景時間走）；其他全比。沒對上就整個重拍（HEAD、現在各一頁），最多三次（同 e2e-v7 V0：字的邊緣偶爾描粗）
      let H1, W1, dN, dD, att = 0;
      const best = async (hs, b, skip) => { let m = null; for (const a of hs) { const d = await pxDiff(browser, a, b, skip); if (!m || d.n < m.n) m = d; if (d.n === 0) break; } return m; };
      const STG = [0, 31, w, Math.round(h * 360 / 664)];   // 店面那一塊不比：v173 起鏡頭往上抬（店主「上面不能被切」），舊畫面也跟著抬，跟改版前本來就不同高
      const miss = [];
      for (att = 1; att <= 3; att++) {
        H1 = await v0Shots(browser, w, h, hb); W1 = await v0Shots(browser, w, h, cur, { v8off: true });
        dN = await best(H1.night, W1.night[0], H1.mN.concat(W1.mN, [STG])); dD = await best(H1.drawer, W1.drawer[0], H1.mD.concat(W1.mD));
        if (dN.n === 0 && dD.n === 0) break;
        miss.push(`來客 ${dN.n}${dN.bb ? J(dN.bb) : ''}／抽屜 ${dD.n}${dD.bb ? J(dD.bb) : ''}`);
        if (process.env.V8_PXDUMP) { const P = process.env.V8_PXDUMP; [['h1', H1], ['w1', W1]].forEach(([k, x]) => { fs.writeFileSync(`${P}/${k}-night-${size}-${att}.png`, Buffer.from(x.night[0], 'base64')); fs.writeFileSync(`${P}/${k}-drawer-${size}-${att}.png`, Buffer.from(x.drawer[0], 'base64')); }); }
      }
      let ctl = null;
      if (first) { const V = await v0Shots(browser, w, h, cur, { v8on: true }); ctl = { n: (await best(H1.night, V.night[0], H1.mN.concat(V.mN, [STG]))).n, d: (await best(H1.drawer, V.drawer[0], H1.mD.concat(V.mD))).n, dom: V.dom1.v8 + V.dom2.v8 }; }
      const ok = dN.n === 0 && dD.n === 0 && W1.dom1.v8 === 0 && W1.dom1.blind === null && W1.dom2.v8 === 0 && W1.dom2.first !== '#blind' && (!ctl || (ctl.dom > 0 && ctl.d > 0)) && !W1.errs.length && !H1.errs.length;
      record('U13', size, ok, `改版前 ${HEAD_SRV ? HEAD_SRV.sha : '(V8_HEAD)'} vs 現在 ?v8=0（第 ${Math.min(att, 3)} 次拍${miss.length ? '；前面沒對上：' + miss.join('、') : ''}）：來客畫面差 ${dN.n} 點（人那幾框不比 ${dN.masked} 點、框 ${J(H1.mN)}）、新進那箱抽屜差 ${dD.n}（不比 ${dD.masked}）；假時鐘多推 ${H1.late + W1.late} 次；` +
        `v8 的元素 ${W1.dom1.v8 + W1.dom2.v8} 個、舞台小包 ${J(W1.dom1.blind)}、抽屜第一格 ${W1.dom2.first}${ctl ? `；對照（v8 開著）來客畫面差 ${ctl.n}、抽屜差 ${ctl.d}、v8 元素 ${ctl.dom}` : ''}；錯誤 ${W1.errs.length + H1.errs.length}`);
    } catch (e) { record('U13', size, false, 'exception ' + e.stack); }
  }

  // ---------------- U14：新帳號真的走（第 1–3 位） ----------------
  if (want('U14')) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      await page.addInitScript(() => {
        // 等點小提示的紀錄：教學泡泡（#tut 開著的那一則）、對決裡的小提示（#tutTip）、老闆舞台泡泡（v8 第一次那兩句）；同一則連續出現只記一次
        window.__tips = []; let last = '';
        const look = () => {
          const out = [], t = document.getElementById('tut'), b = t && t.querySelector('.tut-bub'), tt = document.querySelector('#tutTip .tut-tip');
          if (t && t.classList.contains('on') && b && !b.hidden) out.push('tut:' + (b.getAttribute('data-tip') || '') + ':' + b.textContent.trim().slice(0, 40));
          if (tt && !tt.hidden && tt.offsetParent) out.push('tip:' + (tt.getAttribute('data-tip') || '') + ':' + tt.textContent.trim().slice(0, 40));
          document.querySelectorAll('.ds-say.v8s').forEach(e => out.push('say:' + e.textContent.trim().slice(0, 40)));
          const k = out.join('|');
          if (k && k !== last) { const L = window.__lab, r = L && L.run; out.forEach(x => { if (!last.includes(x)) window.__tips.push({ x, pos: r ? r.pos : 0, scr: L && L.screen ? L.screen() : '' }); }); }
          last = k;
        };
        setInterval(look, 120);
      });
      await openTitle(page, Q('&fast=1'));
      await page.click('[data-a=quiet]').catch(() => {});
      const pro = await prologueToDuel(page, 'direct');
      await duelReady(page, 30000);
      await C(page, () => window.__lab.forceWin());
      const U = await C(page, () => window.DipLabContent.v8.ui);
      let loot1 = null, reached = 0, stuck = '';
      const t0 = Date.now();
      while (Date.now() - t0 < 240000) {
        const s = await C(page, () => {
          const L = window.__lab, r = L.run, q = s => document.querySelector(s);
          return { scr: L.screen(), pos: r ? r.pos : 0, pro: r ? r.prologue : null, pend: r && r.pending ? r.pending.type : null, tags: r && r.pending && r.pending.tags ? r.pending.tags : null,
            one: !!q('#panel > .lb-sheet.one [data-i]'), rel: !!q('.lb-sheet.relics [data-r]'), cx: !!q('.lb-sheet.cxcard'), lv: !!q('.lb-sheet.level [data-lv]'), nx: !!q('.lb-dq .nx.on'), lu: !!q('.lb-sheet.lineup [data-a=luGo]'), apx: !!q('.lb-sheet.apxpick [data-a=ok]'),
            go: !!q('.lb-night [data-a=go]'), tut: !!(q('#tut') && q('#tut').classList.contains('on')), ow: !!q('.ds-say.wait'), tx: !!q('.lb-toast.tapx, .lb-toast.say:not(.out)'), reward: !!q('#panel .lb-sheet.reward'), sheet: (q('#panel > .lb-sheet') || {}).className || '' };
        });
        if (s.scr === 'night' && s.pos >= 4) { reached = s.pos; break; }
        stuck = J(s);
        // 對決：像真人一樣先看一下手牌（小提示有機會出來；出來了就點掉）再直接結算
        if (s.scr === 'duel') { for (let k = 0; k < 8; k++) { await sleep(400); const tb = await box(page, '#tutTip .tut-tip:not([hidden])'); if (tb && tb.w) { await sleep(600); await page.touchscreen.tap(tb.cx, tb.cy); } } await C(page, () => window.__lab.forceWin()); await sleep(800); continue; }
        if (s.scr === 'reward' && s.reward) {
          if (s.pos === 1 && !loot1) {
            await page.waitForFunction(() => { const L = window.DipLabLoot && window.DipLabLoot.state(); return !!L && L.open && L.flipped.every(Boolean) && !L.busy; }, null, { timeout: 10000 }).catch(() => {});
            // 像真人：等點的吐司點掉、等小提示出來看一下再點掉，最多 10 秒。
            //   v8.1 R2（NOTES-U3）：小提示在帶籤那張翻開就出、出現後 1.2 秒內的點擊不算（真的等點）：看到第 5 次（≥1.6 秒）才點
            for (let k = 0, seenTip = 0; k < 25 && seenTip < 5; k++) {
              await sleep(400);
              const tb = await box(page, '.lb-toast.tapx, .lb-toast.say:not(.out)'); if (tb) { await sleep(500); await page.touchscreen.tap(tb.cx, tb.cy); continue; }
              const on = await C(page, () => { const t = document.getElementById('tut'); return !!(t && t.classList.contains('on')); });
              if (on) { seenTip++; if (seenTip === 5) { const hd = await box(page, '.lt-sheet .hd h3, #panel .lb-sheet.reward h3'); if (hd) await page.touchscreen.tap(hd.cx, hd.cy); } }
            }
            loot1 = await C(page, () => { const p = window.__lab.run.pending; return { tags: p && p.tags ? p.tags : null, chips: [...document.querySelectorAll('.lt-c .v8t')].map(e => e.textContent) }; });
            await shot2(page, 'fresh-loot', w, h);
          }
          const tid = loot1 && loot1.tags && s.pos === 1 ? Object.keys(loot1.tags)[0] : null;
          const sel = tid ? `.lb-sheet.reward [data-pick="${tid.replace(/"/g, '\\"')}"]` : '.lb-sheet.reward [data-pick]';
          await sleep(600);
          if (await page.$(sel)) await jsClick(page, sel); else if (await page.$('.lb-sheet.reward [data-a=skip]')) await jsClick(page, '.lb-sheet.reward [data-a=skip]');
          await sleep(700); continue;
        }
        if (s.tut) { const b = await box(page, '#tut .tut-bub'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(400); continue; }
        if (s.ow) { const b = await box(page, '.ds-say.wait'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(300); continue; }
        if (s.tx) { const b = await box(page, '.lb-toast.tapx, .lb-toast.say:not(.out)'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(300); continue; }
        if (s.one) { await jsClick(page, '#panel > .lb-sheet.one [data-i="0"]'); await sleep(450); continue; }
        if (s.rel) { await jsClick(page, '.lb-sheet.relics [data-r]'); await sleep(450); continue; }
        if (s.cx) { await jsClick(page, '.lb-sheet.cxcard .lb-btn[data-a=next]'); await sleep(450); continue; }
        if (s.lv) { await jsClick(page, '.lb-sheet.level [data-lv]'); await sleep(450); continue; }
        if (s.lu) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(500); continue; }
        if (s.apx) { await sleep(400); await jsClick(page, '.lb-sheet.apxpick [data-a=ok]'); await sleep(600); continue; }   // 帶一件／挑王牌面板：照預設
        if (s.nx) { await jsClick(page, '.lb-dq'); await sleep(150); continue; }
        // 來客畫面：像真人先看一下店（老闆第一次那句〔盲選、委託〕安靜 0.6 秒才說）：最多等 2.5 秒，出來了看一下再按「下一位」（按下去＝下一個動作，泡泡收）
        if (s.scr === 'night' && s.go) { for (let k = 0; k < 10; k++) { await sleep(250); if (await page.$('.ds-say.v8s')) { await sleep(800); break; } } await jsClick(page, '.lb-night [data-a=go]'); await sleep(900); continue; }
        if (/float/.test(s.sheet)) { const c = await page.$('#panel > .lb-sheet.float [data-a=close]'); if (c) { await jsClick(page, '#panel > .lb-sheet.float [data-a=close]'); await sleep(400); continue; } }
        await sleep(250);
      }
      const tips = await C(page, () => window.__tips);
      // 規格 §6-5：「等點小提示」v8 ≤1 則（唱片籤那則）；老闆第一次那兩句是舞台泡泡、不擋操作（不算等點小提示），另外列：每句一輩子最多一次、第 1 位不出（盲選第 2 位起、委託第 3 位起）
      const v8re = new RegExp([U.tipTag].map(x => x.slice(0, 8).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + '|tip_v8tag');
      const in13 = tips.filter(t => t.pos >= 1 && t.pos <= 3), v8n = in13.filter(t => !/^say:/.test(t.x) && v8re.test(t.x));
      const says = tips.filter(t => /^say:/.test(t.x)), sayOk = says.every(t => t.pos >= 2 && [U.ownerAsk, U.ownerBlind].some(q => t.x.slice(4).startsWith(q.slice(0, 12)))) && new Set(says.map(t => t.x)).size === says.length;
      const lt = loot1 && loot1.tags ? Object.entries(loot1.tags) : [];
      const ok = pro && reached >= 4 && lt.length >= 1 && lt.every(([, k]) => !!U.tag[k]) && loot1.chips.length >= 1 && v8n.length <= 1 && sayOk && !errs(page).length;
      record('U14', size, ok, `新帳號：序章 ${pro} → 走到第 ${reached} 位${reached ? '' : '（停在 ' + stuck + '）'}；第 1 位的戰利品籤 ${J(loot1 && loot1.tags)}（封面 ${J(loot1 && loot1.chips)}）；第 1–3 位等點小提示 ${in13.length} 則，其中 v8 ${v8n.length} 則 ${J(v8n.map(t => t.pos + '@' + t.scr + ' ' + t.x.slice(0, 30)))}；` +
        `全部 ${J(in13.map(t => t.pos + ' ' + t.x.slice(0, 18)))}；老闆第一次那句（舞台泡泡、不擋操作、不算等點） ${J(says.map(t => t.pos + ' ' + t.x.slice(4)))}（各一次、第 2 位起 ${sayOk}）；${errTxt(page)}`);
    } catch (e) { record('U14', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
}

// ===================================================================================== 第三部分（v8.1 戰利品手感：R2、R7、R8；NOTES-U3）
const SHOTS3 = process.env.V8_SHOTS3 || '/tmp/claude-0/s/913273823859/scratchpad/v8/u3/shots/e2e';
try { fs.mkdirSync(SHOTS3, { recursive: true }); } catch (_) {}
const shot3 = (page, name, w, h) => page.screenshot({ path: `${SHOTS3}/u3-${name}-${w}x${h}.png` }).catch(() => {});
const GUARD = 300;   // loot.js：翻開後這麼久之內點封面不開唱片資訊
// 頁面裡的紀錄（performance.now）：每張翻開（.lt-c 加 up）、籤 pop（加 tagpop）與 pop 時籤放大到幾倍、小提示出現／收掉、老闆第一次那句記成說過、面板出現、每一下 click
const U3REC = () => {
  const R = window.__u3 = { up: {}, pop: {}, popMax: {}, tipAt: 0, tipOff: 0, flAt: 0, sheetAt: 0, clicks: [] };
  const now = () => performance.now();
  const tick = () => {
    try {
      const T = window.DipLabTut, L = window.__lab, on = !!(T && T.softOn && T.softOn('tip_v8tag'));
      if (on && !R.tipAt) R.tipAt = now();
      if (!on && R.tipAt && !R.tipOff) R.tipOff = now();
      if (!R.flAt && L && L.save && L.save.seen && L.save.seen.firstLoot) R.flAt = now();
      if (!R.sheetAt && document.querySelector('.lt-sheet')) R.sheetAt = now();
      document.querySelectorAll('.lt-c.tagpop').forEach(t => { const g = t.querySelector('.v8t'); if (!g) return; const m = getComputedStyle(g).transform, a = m && m !== 'none' ? parseFloat(m.slice(m.indexOf('(') + 1)) : 1, k = t.dataset.k; if (!(R.popMax[k] >= a)) R.popMax[k] = a; });
    } catch (_) {}
    requestAnimationFrame(tick);
  };
  const mo = new MutationObserver(ms => { for (const m of ms) { const e = m.target; if (!e || !e.classList || !e.classList.contains('lt-c')) continue; const k = e.dataset.k; if (e.classList.contains('up') && R.up[k] == null) R.up[k] = now(); if (e.classList.contains('tagpop') && R.pop[k] == null) R.pop[k] = now(); } });
  const go = () => { mo.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] }); requestAnimationFrame(tick); };
  if (document.documentElement) go(); else document.addEventListener('DOMContentLoaded', go);
  window.addEventListener('click', e => { R.clicks.push({ t: now(), tr: e.isTrusted }); }, true);
};
async function page3(browser, w, h, o = {}) {
  const { ctx, page } = await page8(browser, w, h);
  if (o.rm) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(U3REC);
  return { ctx, page };
}
// 打完第 1 位（這一趟第一次的戰利品列：引擎保證其中一張帶籤，近全新）→ 戰利品列出來
async function toLoot(page, o = {}) {
  await start(page, { q: o.q || Q(''), seed: { pos: null, idx: 0 }, seen: o.seen });
  await jsClick(page, '[data-a=go]');
  await duelReady(page, 30000); await sleep(400);
  await C(page, () => window.__lab.forceWin());
  return waitScreen(page, 'reward', 20000);
}
// 打完第 5 位（藏家；這一趟第一次的戰利品＝寶箱，保證一張帶籤）→ 送的那張收下 → 寶箱面板出來（掀蓋前）
async function toChest(page, q) {
  await openTitle(page, q);
  await seedRun(page, { ace: 'hall', idx: 4, seedKey: '20261107', seen: seenAll() });
  await openTitle(page, q); await jsClick(page, '[data-a=cont]');
  await waitScreen(page, 'night', 20000); await sleep(800);
  await luGo(page);
  await jsClick(page, '[data-a=go]');
  await waitScreen(page, 'scene', 20000);
  for (let g = 0; g < 200 && !(await page.$('.lb-dq.hasmenu .lb-dqopt')); g++) { if (await page.$('.lb-dq .nx.on')) await jsClick(page, '.lb-dq'); await sleep(200); }
  await sleep(450); await jsClick(page, '.lb-dq .lb-dqopt');
  await waitScreen(page, 'duel', 20000);
  await page.waitForFunction(() => window.__lab.rawDuel() && !window.__lab.going(), null, { timeout: 15000 }).catch(() => {});
  await sleep(600);
  await C(page, () => window.__lab.forceWin());
  for (let g = 0; g < 150; g++) {
    if (await C(page, () => window.__lab.screen() === 'reward' && !!document.querySelector('.lt-sheet.chest'))) return true;
    if (await page.$('#panel > .lb-sheet.one [data-i]')) await jsClick(page, '#panel > .lb-sheet.one [data-i="0"]');
    if (await page.$('.lb-dq .nx.on')) await jsClick(page, '.lb-dq');
    await sleep(250);
  }
  return false;
}
// 這一列：帶籤那張是第幾格、哪一種
const rowTag = page => C(page, () => { const p = window.__lab.run.pending, tid = p && p.tags ? Object.keys(p.tags)[0] : null; return { tid, ti: tid ? p.cards.indexOf(tid) : -1, k: tid ? p.tags[tid] : null, n: p && p.cards ? p.cards.length : 0 }; });
const lootUp = (page, ms = 12000) => until(page, () => { const L = window.DipLabLoot.state(); return !!L && L.open && L.flipped.every(Boolean) && !L.busy && document.querySelectorAll('.lt-c.up').length === L.flipped.length; }, null, ms);
// 翻牌順序、pop、星數下面那一行（每一格）
const lootLook = page => C(page, () => {
  const R = window.__u3, rc = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width }; };
  const sh = document.querySelector('.lb-sheet.reward');
  return { up: Object.assign({}, R.up), pop: Object.assign({}, R.pop), popMax: Object.assign({}, R.popMax), cam: window.__lab.cam(), sheetSc: sh ? sh.scrollHeight - sh.clientHeight : null, sheetCls: sh ? sh.className : '',
    tiles: [...document.querySelectorAll('.lt-c')].map(t => { const tx = t.querySelector('.lt-tx'), cs = tx && getComputedStyle(tx);
      return { k: t.dataset.k, tx: tx ? tx.textContent : null, cls: tx ? tx.className : '', fs: cs ? parseFloat(cs.fontSize) : 0, vis: cs ? cs.visibility : '', color: cs ? cs.color : '',
        txR: rc(tx), stR: rc(t.querySelector('.stars')), bR: rc(t.querySelector('.lb-pickb')), tR: rc(t), pop: t.classList.contains('tagpop') }; }) };
});
// 翻牌順序：帶籤那張最後翻、跟前一張隔多久、其他張之間最長隔多久
function flipOrder(up, ti) {
  const ks = Object.keys(up).sort((a, b) => up[a] - up[b]), oth = ks.filter(k => +k !== ti).map(k => up[k]);
  const gaps = oth.slice(1).map((t, i) => t - oth[i]);
  return { order: ks.map(Number), last: ks.length > 0 && +ks[ks.length - 1] === ti, tagGap: oth.length ? up[ti] - Math.max(...oth) : null, maxGap: gaps.length ? Math.max(...gaps) : 0 };
}
// 星數下面那一行：只有帶籤那張有、字級 ≥10、看得到、在星數下面「收這張」上面、在格子裡；三顆「收這張」對齊
function fxOk(L, ti) {
  const t = L.tiles.find(x => +x.k === ti), others = L.tiles.filter(x => +x.k !== ti);
  const tops = L.tiles.map(x => x.bR ? x.bR.t : NaN);
  return !!t && !!t.tx && t.fs >= 10 && t.vis === 'visible' && !!t.txR && !!t.stR && !!t.bR && t.txR.t >= t.stR.b - 0.5 && t.txR.b <= t.bR.t + 0.5 && t.txR.l >= t.tR.l - 0.5 && t.txR.r <= t.tR.r + 0.5 &&
    others.every(x => !x.tx) && tops.every(y => Math.abs(y - tops[0]) <= 1);
}
// 每張翻開的當下真點它的封面（.lb-cv）：記下翻開到點下去隔多久、有沒有開唱片資訊（GUARD 內的那一下才算數；最多試 n 張）
async function guardTaps(page, n = 3) {
  const done = [], tries = [];
  for (let g = 0; g < n; g++) {
    const k = await page.waitForFunction(d => { const ks = Object.keys(window.__u3.up).filter(x => !d.includes(x)); return ks.length ? ks[0] : null; }, done, { polling: 'raf', timeout: 8000 }).then(x => x.jsonValue(), () => null);
    if (k == null) break;
    done.push(k);
    const b = await box(page, `.lt-c[data-k="${k}"] .lb-cv`);
    if (!b) { tries.push({ k, why: 'no cover' }); continue; }
    await page.touchscreen.tap(b.cx, b.cy);
    const dt = await C(page, k => { const R = window.__u3, c = R.clicks.filter(x => x.tr).pop(); return c ? Math.round(c.t - R.up[k]) : null; }, k);
    await sleep(450);
    const opened = !!(await page.$('#cardInfoMask'));
    if (opened) await closeInfo(page);
    tries.push({ k, dt, opened });
  }
  const inG = tries.filter(x => x.dt != null && x.dt < GUARD - 20);
  return { tries, inG, ok: inG.length > 0 && inG.every(x => !x.opened) };
}
// 點封面開唱片資訊（翻完、過了 GUARD）：那一行的字
async function infoOf(page, ti) {
  const b = await box(page, `.lt-c[data-k="${ti}"] .lb-cv`);
  if (b) await page.touchscreen.tap(b.cx, b.cy);
  const o = await infoOpen(page); await sleep(300);
  const l = await infoLine(page);
  if (o) await closeInfo(page);
  return { open: o, tx: l ? l.tx : null };
}

async function runSize3(browser, w, h) {
  const size = `${w}x${h}`;
  console.log(`\n=== ${size}（第三部分：戰利品手感 R2／R7／R8） ===`);
  const tipNow = page => C(page, () => { const T = window.DipLabTut, R = window.__u3, s = JSON.parse(localStorage.getItem('dipGameLab_v1')).seen || {}, p = window.__lab.run.pending;
    return { on: !!(T && T.softOn && T.softOn('tip_v8tag')), seen: !!s.tip_v8tag, mem: !!window.__lab.save.seen.tip_v8tag, fl: !!window.__lab.save.seen.firstLoot, say: !!document.querySelector('.lb-toast.say:not(.out)'),
      since: R.tipAt ? Math.round(performance.now() - R.tipAt) : null, reward: !!(p && p.type === 'reward'), bag: window.__lab.run.bag.slice() }; });
  const tipBubble = (page, ms = 15000) => until(page, () => { const T = window.DipLabTut, t = document.getElementById('tut'), b = t && t.querySelector('.tut-bub'); return !!(T && T.softOn && T.softOn('tip_v8tag')) && !!(t && t.classList.contains('on') && b && !b.hidden); }, null, ms);

  // ---------------- U15：R2 順序（不加速） ----------------
  if (want('U15')) {
    const { ctx, page } = await page3(browser, w, h);
    try {
      const ok = await toLoot(page, { seen: { firstLoot: false, tip_v8tag: false } });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const T = await rowTag(page);
      const on = await tipBubble(page);
      const a = await C(page, () => { const R = window.__u3; return { up: Object.assign({}, R.up), tipAt: R.tipAt, sheetAt: R.sheetAt }; });
      const s1 = await softTip(page), n1 = await tipNow(page);
      const tagBox = await C(page, ti => { const g = document.querySelector(`.lt-c[data-k="${ti}"] .v8t`); if (!g) return null; const r = g.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, T.ti);
      const fo = flipOrder(a.up, T.ti), afterFlip = a.up[T.ti] != null ? Math.round(a.tipAt - a.up[T.ti]) : null, fromSheet = Math.round(a.tipAt - a.sheetAt);
      await shot3(page, 'tip', w, h);
      // 它還在（剛出來）時真點帶籤那張的「收這張」：收不走
      const pk = `.lt-c [data-pick="${T.tid}"]`;
      await tapBox(page, pk); await sleep(500);
      const n2 = await tipNow(page);
      // 3 秒後還在、那句還沒說
      await sleep(2500);
      const n3 = await tipNow(page);
      // 點標題 → 收掉、記成看過 → 老闆第一次那句接著說
      await tapBox(page, '.lt-sheet .hd h3'); await sleep(500);
      const n4 = await tipNow(page);
      const said = await until(page, () => !!window.__lab.save.seen.firstLoot, null, 6000);
      const b = await C(page, () => ({ off: window.__u3.tipOff, fl: window.__u3.flAt }));
      // 那句若是吐司（375 寬）：看一下再點掉；再真點「收這張」＝收下、包包帶籤
      await sleep(1200);
      const tb = await box(page, '.lb-toast.tapx, .lb-toast.say:not(.out)'); if (tb) { await page.touchscreen.tap(tb.cx, tb.cy); await sleep(500); }
      await tapReady(page, pk, 4000);
      await until(page, () => { const p = window.__lab.run.pending; return !p || p.type !== 'reward'; }, null, 5000);
      const kept = await C(page, id => ({ tag: (window.__lab.run.tag || {})[id] || null, bag: window.__lab.run.bag.includes(id) }), T.tid);
      const okOrder = T.ti >= 0 && fo.last && afterFlip != null && afterFlip >= 0 && afterFlip <= 1000 && fromSheet < 1350 + 3000;
      const okTip = on && s1.tx === U.tipTag && s1.hole.some(r => contains(r, tagBox)) && !n1.fl && !n1.say && !n1.seen;
      const okHold = n2.on && !n2.seen && n2.reward && !n2.bag.includes(T.tid) && n3.on && !n3.seen && !n3.fl;
      const okAfter = !n4.on && n4.seen && n4.mem && said && b.fl > b.off;
      record('U15', size, ok && okOrder && okTip && okHold && okAfter && kept.bag && kept.tag === T.k && !errs(page).length,
        `帶籤第 ${T.ti} 格（${T.k}）、翻開順序 ${J(fo.order)}；它翻開後 ${afterFlip} ms 小提示就出（面板出來後 ${fromSheet} ms；改版前要等錢條＋3 秒＝4350）「${s1.tx}」圈著籤 ${s1.hole.some(r => contains(r, tagBox))}、` +
        `那時老闆第一次那句還沒說 ${!n1.fl && !n1.say}；出來 ${n2.since} ms 時真點「收這張」＝小提示還在 ${n2.on}、沒算看過 ${!n2.seen}、沒收走 ${n2.reward && !n2.bag.includes(T.tid)}；` +
        `${n3.since} ms 還在 ${n3.on}、那句還沒說 ${!n3.fl}；點標題收掉 ${!n4.on} 記成看過 ${n4.seen} → 那句 ${said ? Math.round(b.fl - b.off) + ' ms 後說' : '沒說'}；再點收下 → 包包「${kept.tag}」；${errTxt(page)}`);
    } catch (e) { record('U15', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U16：R2 ?fast=1：出現後 1.2 秒內的點擊不算 ----------------
  if (want('U16')) {
    const { ctx, page } = await page3(browser, w, h);
    try {
      const ok = await toLoot(page, { q: Q('&fast=1'), seen: { tip_v8tag: false } });
      const T = await rowTag(page);
      const on = await tipBubble(page, 12000);
      const pk = `.lt-c [data-pick="${T.tid}"]`;
      // 手快：馬上點「收這張」、再點「不收」
      await tapBox(page, pk); await sleep(120);
      await tapBox(page, '.lb-sheet.reward [data-a=skip]');
      const fast = await C(page, () => { const R = window.__u3; return R.clicks.filter(c => c.tr && c.t >= R.tipAt).map(c => Math.round(c.t - R.tipAt)); });
      await sleep(250);
      const n1 = await tipNow(page);
      // 停滿 1.3 秒再點「收這張」：收掉小提示、記成看過，這一下不收牌
      await page.waitForFunction(() => performance.now() - window.__u3.tipAt > 1350, null, { timeout: 5000 }).catch(() => {});
      await tapBox(page, pk); await sleep(400);
      const n2 = await tipNow(page);
      // 再點一次＝收下
      await sleep(700);
      await tapReady(page, pk, 4000);
      await until(page, () => { const p = window.__lab.run.pending; return !p || p.type !== 'reward'; }, null, 5000);
      const kept = await C(page, id => ({ tag: (window.__lab.run.tag || {})[id] || null, bag: window.__lab.run.bag.includes(id) }), T.tid);
      const okFast = fast.length >= 2 && fast.every(t => t < 1200) && n1.on && !n1.seen && !n1.mem && n1.reward && !n1.bag.includes(T.tid);
      const okSlow = !n2.on && n2.seen && n2.mem && n2.reward && !n2.bag.includes(T.tid);
      record('U16', size, ok && on && okFast && okSlow && kept.bag && kept.tag === T.k && !errs(page).length,
        `?fast=1：小提示出來後 ${J(fast)} ms 真點「收這張」「不收」＝小提示還在 ${n1.on}、沒算看過 ${!n1.seen}、列還在 ${n1.reward}、沒收走 ${!n1.bag.includes(T.tid)}；` +
        `${n2.since != null ? '出來 >1.3 秒' : ''}點「收這張」＝收掉 ${!n2.on}、記成看過 ${n2.seen}、那一下沒收牌 ${n2.reward && !n2.bag.includes(T.tid)}；再點一次收下 → 包包「${kept.tag}」；${errTxt(page)}`);
    } catch (e) { record('U16', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U17：R7 戰利品列（翻牌順序、pop、星數下面那一行） ----------------
  if (want('U17')) {
    const { ctx, page } = await page3(browser, w, h);
    try {
      const ok = await toLoot(page, {});
      const T = await rowTag(page);
      const allUp = await lootUp(page); await sleep(700);
      const L = await lootLook(page), fo = flipOrder(L.up, T.ti);
      const sc = await noScroll(page);
      await shot3(page, 'loot', w, h);
      const inf = await infoOf(page, T.ti);
      const t = L.tiles.find(x => +x.k === T.ti) || {};
      const okOrder = T.ti >= 0 && fo.last && fo.tagGap >= 500 && fo.tagGap > fo.maxGap + 150;
      const popKs = Object.keys(L.pop), okPop = popKs.length === 1 && +popKs[0] === T.ti && (L.popMax[T.ti] || 0) > 1.3 && !L.tiles.some(x => x.pop);
      const okLine = fxOk(L, T.ti) && inf.open && !!inf.tx && t.tx === inf.tx && t.cls.includes(T.k) && /v8fx/.test(L.sheetCls);
      const okFit = scrollOk(sc) && L.sheetSc <= 1 && L.cam !== 'strip';
      // 減少動態：沒有 pop、那一行照在
      const p2 = await page3(browser, w, h, { rm: true });
      let rmOk = false, rmD = '';
      try {
        await toLoot(p2.page, {});
        const T2 = await rowTag(p2.page);
        await lootUp(p2.page); await sleep(1500);
        const L2 = await lootLook(p2.page);
        rmOk = Object.keys(L2.pop).length === 0 && !L2.tiles.some(x => x.pop) && fxOk(L2, T2.ti);
        rmD = `減少動態：pop ${Object.keys(L2.pop).length} 次、那一行「${(L2.tiles.find(x => +x.k === T2.ti) || {}).tx}」${fxOk(L2, T2.ti) ? '在' : '不對'}；${errTxt(p2.page)}`;
        if (errs(p2.page).length) rmOk = false;
      } catch (e) { rmD = '減少動態 exception ' + e.message; }
      await p2.ctx.close();
      record('U17', size, ok && allUp && okOrder && okPop && okLine && okFit && rmOk && !errs(page).length,
        `帶籤第 ${T.ti} 格（${T.k}）翻開順序 ${J(fo.order)}：跟前一張隔 ${Math.round(fo.tagGap)} ms（其他張之間最長 ${Math.round(fo.maxGap)}）；pop ${J(popKs)} 放大到 ${(L.popMax[T.ti] || 0).toFixed(2)} 倍；` +
        `那一行「${t.tx}」${t.fs}px（唱片資訊「${inf.tx}」一樣 ${t.tx === inf.tx}；在星數下面、收這張上面、格子裡、三顆鈕對齊 ${fxOk(L, T.ti)}）；捲動 ${J(sc)}、面板 ${L.sheetSc}、鏡頭 ${L.cam}；${rmD}；${errTxt(page)}`);
    } catch (e) { record('U17', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U18：R7 翻開後 0.3 秒內點封面不開唱片資訊；藏家寶箱 ----------------
  if (want('U18')) {
    const { ctx, page } = await page3(browser, w, h);
    try {
      const ok = await toLoot(page, {});
      const g = await guardTaps(page);
      await lootUp(page); await sleep(600);
      const k0 = (g.inG[0] || g.tries[0] || {}).k;
      const later = k0 != null ? await infoOf(page, k0) : { open: false };
      record('U18', size, ok && g.ok && later.open && !errs(page).length,
        `戰利品列：翻開當下真點封面 ${g.tries.map(x => `第 ${x.k} 格 ${x.dt} ms ${x.opened ? '開了' : '沒開'}`).join('、')}（0.3 秒內的 ${g.inG.length} 下都沒開 ${g.ok}）；翻完再點第 ${k0} 格＝開唱片資訊 ${later.open}；${errTxt(page)}`);
    } catch (e) { record('U18', size, false, 'exception ' + e.stack); }
    await ctx.close();
    const c = await page3(browser, w, h);
    try {
      const ok = await toChest(c.page, Q(''));
      const T = await rowTag(c.page);
      const g = await guardTaps(c.page);
      const allUp = await lootUp(c.page); await sleep(700);
      const L = await lootLook(c.page), fo = flipOrder(L.up, T.ti);
      const sc = await noScroll(c.page);
      await shot3(c.page, 'chest', w, h);
      const inf = await infoOf(c.page, T.ti);
      const t = L.tiles.find(x => +x.k === T.ti) || {};
      const popKs = Object.keys(L.pop);
      const okC = ok && allUp && T.ti >= 0 && fo.last && fo.tagGap >= 500 && fo.tagGap > fo.maxGap + 150 && popKs.length === 1 && +popKs[0] === T.ti && (L.popMax[T.ti] || 0) > 1.3 &&
        fxOk(L, T.ti) && inf.open && t.tx === inf.tx && g.ok && scrollOk(sc) && L.sheetSc <= 1;
      record('U18', size + ' 寶箱', okC && !errs(c.page).length,
        `寶箱：帶籤第 ${T.ti} 格（${T.k}）翻開順序 ${J(fo.order)}、跟前一張隔 ${Math.round(fo.tagGap)} ms（其他張之間最長 ${Math.round(fo.maxGap)}）、pop ${J(popKs)} ${(L.popMax[T.ti] || 0).toFixed(2)} 倍；` +
        `那一行「${t.tx}」＝唱片資訊「${inf.tx}」${t.tx === inf.tx}、位置 ${fxOk(L, T.ti)}；翻開當下真點封面 ${g.tries.map(x => `${x.k}:${x.dt}ms${x.opened ? '開了' : '沒開'}`).join('、')}；捲動 ${J(sc)}；${errTxt(c.page)}`);
    } catch (e) { record('U18', size + ' 寶箱', false, 'exception ' + e.stack); }
    await c.ctx.close();
  }

  // ---------------- U19：R8 這場紀錄的小籤與簽名那一行 ----------------
  if (want('U19')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40 }, patch: TAG_ALL });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 60; });
      await setHandTags(page, ['first', 'mint', 'sign', null, null, null]); await sleep(400);
      const hs = [];
      // v8.2 S6：簽名兩手＝第一手王牌在等翻面（Q wait）＝真的因簽名翻面（tag.flip）；第二手這場已經翻過＝沒翻（列表沒有那顆、詳情沒有那一行）。簽名那兩手他照實出（不是看穿）
      for (const [k, mode, fl] of [['first', 'hit'], ['mint', 'hurt'], ['sign', 'hit', 'flip'], ['sign', 'hit', 'again']]) {
        const v = await C(page, () => window.DipLabDuel.api().view());
        const i = (v.tags || []).findIndex(x => x === k);
        if (fl === 'flip') await C(page, () => { const Q = window.__lab.rawDuel().p.enc; if (Q) { Q.state = 'wait'; Q.start = Q.from = 0; } });
        const rig = i >= 0 ? await rigTag(page, { i, mode }) : null;
        if (!rig) { hs.push({ k, fl, n: null, why: `${U.tag[k]}造不出${mode}` }); continue; }
        if (k === 'sign') await C(page, Y => { const p = window.__lab.rawDuel().plan; p.hint.attr = Y; p.hint.kind = 'one'; p.hint.not = null; }, rig.Y);
        await throwHold(page, { i, attr: rig.X });
        const m = await callLook(page);
        const n = await C(page, () => { const d = window.__lab.rawDuel(); return d.log[d.log.length - 1].n; });
        hs.push({ k, fl, n, chip: m.chip, sign: m.sign, tag: m.tag });
        await tapGo(page);
        await setHandTags(page, ['first', 'mint', 'sign', null, null, null]); await sleep(300);
      }
      // 列表（頂欄「紀錄」）
      await jsClick(page, '#top [data-a=recap]');
      await page.waitForSelector('.dl .dl-rc', { timeout: 3000 }).catch(() => {}); await sleep(300);
      const chipOf = (e, box) => { if (!e) return null; const r = e.getBoundingClientRect(), b = box.getBoundingClientRect(), cs = getComputedStyle(e); return { tx: e.textContent, k: e.className, fs: parseFloat(cs.fontSize), color: cs.color, bg: cs.backgroundColor, in: r.width > 0 && r.left >= b.left - 0.5 && r.right <= b.right + 0.5 && r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5 }; };
      const rows = await C(page, src => { const chipOf = (0, eval)('(' + src + ')'), el = document.querySelector('.dl .dl-rc'); if (!el) return null;
        return [...el.querySelectorAll('.rc-row')].map(b => ({ n: +b.dataset.rcN, chip: chipOf(b.querySelector('.out .d .v8c'), b), sw: b.scrollWidth - b.clientWidth })); }, String(chipOf));
      await shot3(page, 'recap-list', w, h);
      // 每一手的詳情
      const det = [];
      for (const x of hs.filter(x => x.n)) {
        await C(page, n => window.DipLabDuel.recap('hand', n), x.n); await sleep(350);
        const d = await C(page, src => { const chipOf = (0, eval)('(' + src + ')'), el = document.querySelector('.dl .dl-rc'), bd = el && el.querySelector('.rc-bd'), s = el && el.querySelector('.rc-res .nts li.v8s');
          return el ? { view: el.dataset.view, n: +el.dataset.n, chip: chipOf(el.querySelector('.rc-res .v2 .v8c'), el), sign: s ? { tx: s.textContent, in: chipOf(s, el).in, color: getComputedStyle(s).color } : null, sw: bd ? bd.scrollWidth - bd.clientWidth : 0 } : null; }, String(chipOf));
        if (x.k !== 'mint') await shot3(page, 'recap-' + x.k + (x.fl ? '-' + x.fl : ''), w, h);
        det.push(Object.assign({ k: x.k, fl: x.fl }, d || {}));
      }
      await C(page, () => window.DipLabDuel.recap(false)); await sleep(200);
      const want1 = x => (x.k === 'sign' ? U.tag.sign : x.chip && x.chip.tx);
      // v8.2 S6：簽名沒翻面那手（again）＝列表沒有那顆、詳情沒有那一行、結果框也沒有；翻面那手（flip）照舊有
      const okRows = !!rows && hs.every(x => { if (!x.n) return false; const r = rows.find(y => y.n === x.n); if (!r || r.sw > 1) return false;
        if (x.fl === 'again') return !r.chip && !!x.tag && !x.tag.flip && !x.sign;
        return !!r.chip && r.chip.tx === want1(x) && r.chip.k.includes(x.k) && r.chip.in && r.chip.color === RGB[x.k] && r.chip.bg === 'rgb(255, 255, 255)' && r.chip.fs >= 10; });
      const okDet = det.length === 4 && det.every(d => { const x = hs.find(y => y.k === d.k && y.fl === d.fl); if (d.view !== 'hand' || d.n !== x.n || d.sw > 1) return false;
        if (d.fl === 'again') return !d.chip && !d.sign;
        if (d.k === 'sign') return !d.chip && !!d.sign && d.sign.tx === U.signLine && d.sign.in && d.sign.color === RGB.sign && !!x.sign && x.sign.tx === U.signLine && !!x.tag && x.tag.flip === true;
        return !!d.chip && !!x.chip && d.chip.tx === x.chip.tx && d.chip.fs === x.chip.fs && d.chip.color === x.chip.color && d.chip.bg === 'rgb(255, 255, 255)' && d.chip.in && !d.sign; });
      record('U19', size, ok && okRows && okDet && !errs(page).length,
        `四手：${hs.map(x => `第 ${x.n} 手 ${U.tag[x.k]}${x.fl === 'flip' ? '（翻面）' : x.fl === 'again' ? '（翻過了）' : ''}（結果框「${x.k === 'sign' ? x.sign && x.sign.tx : x.chip && x.chip.tx}」${x.chip ? ' ' + x.chip.fs + 'px' : ''}）`).join('、')}；` +
        `列表 ${rows ? rows.map(r => `${r.n}:${r.chip ? r.chip.tx : '—'}${r.sw > 1 ? '（溢出 ' + r.sw + '）' : ''}`).join('、') : '沒開'}；詳情 ${det.map(d => `${d.n}:${d.chip ? d.chip.tx + ' ' + d.chip.fs + 'px' : ''}${d.sign ? '「' + d.sign.tx + '」' : ''}`).join('、')}；${errTxt(page)}`);
    } catch (e) { record('U19', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U19b：R8 序章戰利品兩顆鈕（新帳號） ----------------
  if (want('U19') || want('U19b')) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      await openTitle(page, Q('&fast=1'));
      await page.click('[data-a=quiet]').catch(() => {});
      const pro = await prologueToDuel(page, 'direct');
      await duelReady(page, 30000);
      await C(page, () => window.__lab.forceWin());
      let got = false;
      for (let g = 0; g < 200; g++) { if (await page.$('#panel > .lb-sheet.one [data-i]')) { got = true; break; } if (await page.$('.lb-dq .nx.on')) await jsClick(page, '.lb-dq'); await sleep(200); }
      await sleep(900);
      const m = await C(page, () => { const s = document.querySelector('#panel > .lb-sheet.one'); if (!s) return null; const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width }; };
        const bt = s.querySelector('.btns'); return { sh: R(s), bt: bt ? R(bt) : null, bs: [...s.querySelectorAll('.btns [data-i]')].map(b => Object.assign(R(b), { tx: b.textContent.trim() })), sc: s.scrollHeight - s.clientHeight }; });
      const sc = await noScroll(page);
      await shot3(page, 'prologue-loot', w, h);
      const bs = m ? m.bs : [], inS = b => b.l >= m.sh.l - 0.5 && b.r <= m.sh.r + 0.5 && b.t >= m.sh.t - 0.5 && b.b <= m.sh.b + 0.5;
      const okB = !!m && !!m.bt && bs.length === 2 && Math.abs(bs[0].w - bs[1].w) <= 1 && Math.abs(bs[0].t - bs[1].t) <= 1 && Math.abs(bs[0].l - m.bt.l) <= 1 && Math.abs(bs[1].r - m.bt.r) <= 1 && bs.every(inS) && m.sc <= 1;
      record('U19b', size, pro && got && okB && scrollOk(sc) && !errs(page).length,
        `序章 ${pro} → 戰利品面板 ${got}：兩顆鈕 ${bs.map(b => `「${b.tx}」${Math.round(b.w)}px`).join('＋')}（那一列 ${m && m.bt ? Math.round(m.bt.w) : '?'}px；一樣寬、佔滿、在面板裡 ${okB}）；捲動 ${J(sc)}；${errTxt(page)}`);
    } catch (e) { record('U19b', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
}

// ===================================================================================== 第四部分（v8.1 店內畫面：R1 唱片醫生整新、R4 老闆第一次那句不被客人那句擋、R6 「！」浮到泡泡上層；NOTES-U4）
const SHOTS4 = process.env.V8_SHOTS4 || '/tmp/claude-0/s/913273823859/scratchpad/v8/u4/shots/e2e';
try { fs.mkdirSync(SHOTS4, { recursive: true }); } catch (_) {}
const shot4 = (page, name, w, h) => page.screenshot({ path: `${SHOTS4}/u4-${name}-${w}x${h}.png` }).catch(() => {});
// 吐司一出來就記（?fast=1 的吐司 0.6 秒就收）
const U4_TOASTW = () => {
  window.__u4t = [];
  const go = () => new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('lb-toast')) window.__u4t.push(n.textContent); }))).observe(document.documentElement, { childList: true, subtree: true });
  if (document.documentElement) go(); else document.addEventListener('DOMContentLoaded', go);
};
const u4Toasts = page => C(page, () => (window.__u4t || []).slice());
// 市集擺到「打完第 after 位」、攤位格有醫生（e2e-market marketAt 同一套）；prep(run, C, E, ids)＝擺好之後、存檔之前改 run（ids＝包包裡不是王牌的），回它的回傳
async function docMarket(page, o = {}) {
  const out = await C(page, ([o, prep]) => {
    const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent;
    E.jumpTo(r, Cn, (o.after || 20) + 1); E.stallSession(r, Cn);
    const p = r.pending; p.free = []; p.tiles = ['doctor', 'snack', 'gear', 'fortune', 'dig']; r.stats.c.leave = 1;
    r.wear = {}; r.lineupFresh = []; r.tag = {};
    const nb = () => r.bag.filter(id => !(E.tagAce && E.tagAce(r, Cn, id))).length;   // 包包（不是王牌的）至少 6 張：不夠就補（e2e-market start o.extra 同一套）
    if (nb() < 6) r.bag.push(...Object.keys(Cn.cards).filter(id => !Cn.cards[id].tier && !Cn.cards[id].pool && r.bag.indexOf(id) < 0).slice(30, 36 - nb()));
    const ids = r.bag.filter(id => !(E.tagAce && E.tagAce(r, Cn, id)));
    const x = prep ? (0, eval)('(' + prep + ')')(r, Cn, E, ids) : null;
    window.__lab.money(o.money != null ? o.money : 9000); window.__lab.go('night');
    return { ids, x, v8: !!r.v8 };
  }, [{ after: o.after, money: o.money }, o.prep ? String(o.prep) : null]);
  await until(page, () => { const s = window.DipLabStalls.state(); return !!s && s.mode === 'market' && s.phase === 'grid' && !!document.querySelector('.st-mk .st-mt[data-k="doctor"]') && !document.querySelector('.lb-sheet.stall'); }, null, 10000);
  await settle4(page, '.st-mk .st-mgrid');
  await sleep(300);
  return out;
}
async function docEnter(page) {
  await settle4(page, '.st-mk .st-mt[data-k="doctor"]');
  await tapBox(page, '.st-mk .st-mt[data-k="doctor"]');
  const ok = await until(page, () => { const s = window.DipLabStalls.state(), e = document.querySelector('.lb-sheet.stall.st-mk.st-k-doctor'); return !!s && (s.phase === 'station' || s.phase === 'hold') && !!e && !e.closest('.arming'); }, null, 8000);
  await settle4(page, '.lb-sheet.stall.st-k-doctor');
  await sleep(300);
  return ok;
}
// 真點面板裡的東西（上方那一列是橫捲的：先捲到看得到＝玩家用手指撥）
const docTap = async (page, sel) => {
  const s = '.lb-sheet.stall.st-k-doctor ' + sel;
  await C(page, s => { const e = document.querySelector(s); if (e && e.closest('.st-drow')) e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, s);
  const b = await tapBox(page, s); await sleep(650); return !!b;
};
// 位置連續 3 次（每 80 ms）沒動才算停好（e2e-market settle 同一套：鏡頭還在動時點會點到移位前那一格）
const settle4 = (page, sel, ms = 2500) => page.waitForFunction(([sel]) => {
  const e = document.querySelector(sel); if (!e) return false;
  const b = e.getBoundingClientRect(), k = [b.left, b.top, b.width, b.height].map(Math.round).join(','), W = window;
  if (W.__u4K !== k) { W.__u4K = k; W.__u4N = 0; return false; }
  return ++W.__u4N >= 3;
}, [sel], { timeout: ms, polling: 80 }).then(() => true, () => false);
// 醫生面板現在的樣子（引擎那攤＋畫面）
const docSt = page => C(page, () => {
  const r = window.__lab.run, p = r.pending, cur = p && p.cur && p.cur.kind === 'doctor' ? p.cur : null, s = window.DipLabStalls.state(), sh = document.querySelector('.lb-sheet.stall.st-k-doctor');
  const b = a => { const e = sh && sh.querySelector('[data-a=' + a + ']'); return e ? { dis: e.disabled, pri: e.classList.contains('pri'), b: (e.querySelector('b') || e).textContent, sub: (e.querySelector('small') || {}).textContent || '' } : null; };
  const q = s1 => (sh && sh.querySelector(s1)) || {};
  return { phase: s.phase, hold: !!s.hold, doc: s.doc || null, money: r.money, tag: Object.assign({}, r.tag || {}),
    cur: cur ? { n: cur.n, max: cur.max, mint: Array.isArray(cur.mint) ? cur.mint.slice() : null, mintN: cur.mintN, mintMax: cur.mintMax, price: cur.mintPrice, worn: (cur.worn || []).slice(), fresh: (cur.fresh || []).slice() } : null,
    row: sh ? [...sh.querySelectorAll('[data-doc]')].map(e => ({ id: e.getAttribute('data-doc'), on: e.classList.contains('on'), t: (e.querySelector('.v8t') || {}).textContent || '' })) : [],
    mat: sh && sh.querySelector('.st-mat') ? { t: (sh.querySelector('.st-mat .v8t') || {}).textContent || '', al: (sh.querySelector('.st-mat .tx b') || {}).textContent || '' } : null,
    wash: b('wash'), press: b('press'), mint: b('mint'), no: b('mintNo'), go: b('mintGo'), q: q('.st-dmq').textContent || '', msg: q('.st-dmsg').textContent || '',
    three: !!(sh && sh.querySelector('.st-dact.three')), nAct: sh ? sh.querySelectorAll('.st-dact .st-dbtn').length : 0, ax: !!(sh && sh.querySelector('[data-ax]')), noted: !!(sh && sh.querySelector('[data-a=noted],[data-a=notedLeave]')),
    v8t: sh ? sh.querySelectorAll('.v8t').length : 0 };
});
// 面板版面：自然高 ≤ 上限（round(可視高×0.55)；面板自己不捲）、整頁不捲、面板整個在畫面裡、鈕 ≥44、鈕上的字沒被截（標題一行、原因最多兩行）
const docLay = page => C(page, () => {
  const sh = [...document.querySelectorAll('.lb-sheet.stall')].pop(), a = document.getElementById('app'), de = document.documentElement;
  if (!sh) return null;
  const st = sh.style, k = [st.bottom, st.flex, st.height, st.maxHeight]; st.bottom = 'auto'; st.flex = 'none'; st.height = 'auto'; st.maxHeight = 'none'; const nat = sh.offsetHeight; st.bottom = k[0]; st.flex = k[1]; st.height = k[2]; st.maxHeight = k[3];
  const r = sh.getBoundingClientRect(), bs = [...sh.querySelectorAll('.st-dbtn, .st-dmini, .foot .lb-btn')].map(b => { const q = b.getBoundingClientRect(); return [b.getAttribute('data-a') || 'mini', Math.round(q.width), Math.round(q.height)]; });
  const clip = [...sh.querySelectorAll('.st-dbtn b, .st-dbtn small')].filter(e => { const q = e.getBoundingClientRect(), p = e.closest('.st-dbtn').getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 || q.left < p.left - 0.5 || q.right > p.right + 0.5 || q.top < p.top - 0.5 || q.bottom > p.bottom + 0.5; }).map(e => e.textContent);
  return { nat, lim: Math.round(innerHeight * 0.55), h: Math.round(r.height), sc: sh.scrollHeight - sh.clientHeight, app: a.scrollHeight - a.clientHeight, docY: de.scrollHeight - innerHeight, docX: de.scrollWidth - innerWidth,
    inView: r.top >= -0.5 && r.bottom <= innerHeight + 0.5, small: bs.filter(b => b[1] < 44 || b[2] < 44), clip };
});
const layOk = L => !!L && L.nat <= L.lim && L.sc <= 0 && L.app <= 0 && L.docY <= 0 && L.docX <= 0 && L.inView && !L.small.length && !L.clip.length;
const layTx = L => L ? `${L.nat}/${L.lim}${L.sc > 0 ? ' 面板捲 ' + L.sc : ''}${L.app > 0 || L.docY > 0 || L.docX > 0 ? ' 整頁捲 ' + J([L.app, L.docY, L.docX]) : ''}${L.small.length ? ' 小鈕 ' + J(L.small) : ''}${L.clip.length ? ' 截字 ' + J(L.clip) : ''}${L.inView ? '' : ' 出畫面'}` : '沒有面板';
const fillS = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
// 這一趟快照的近全新效果句（content fx.mint 代入 run.v8 的數字）
const mintFxOf = page => C(page, () => { const U = window.DipLabContent.v8.ui, T = (window.__lab.run.v8.tag || {}).mint || {}; return U.fx.mint.replace('{cut}', T.cut | 0).replace('{pen}', T.pen | 0); });
const U4_Q = '&fast=1&newstalls=1';

async function runSizeU4(browser, w, h) {
  const size = `${w}x${h}`;

  // ---------------- U20：整新整條（沒籤那張不問） ----------------
  if (want('U20')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(U4_TOASTW);
      await start(page, { q: Q(U4_Q), seed: { pos: 9, money: 9000 } });
      const U = await C(page, () => window.DipLabContent.v8.ui), mt = n => Number(n).toLocaleString('en-US');
      const m0 = await docMarket(page, { after: 20, prep: (r, Cn, E, ids) => { r.wear[ids[0]] = { g: 2, n: 1 }; r.lineupFresh = [ids[1]]; E.tagSet(r, Cn, ids[2], 'first'); E.tagSet(r, Cn, ids[3], 'sign'); return null; } });
      const [iW, iF, iFirst, iSign, iPlain] = m0.ids;
      const ent = await docEnter(page);
      const s0 = await docSt(page), L0 = await docLay(page);
      await shot4(page, 'doc-enter', w, h);
      const price = s0.cur && s0.cur.price, rowIds = s0.row.map(x => x.id), rowOk = !!s0.cur && [iW, iF].concat(s0.cur.mint).every(id => rowIds.includes(id)) && rowIds.indexOf(iW) < rowIds.indexOf(iPlain);
      const tagRow = (s0.row.find(x => x.id === iFirst) || {}).t === U.tag.first && (s0.row.find(x => x.id === iSign) || {}).t === U.tag.sign && !(s0.row.find(x => x.id === iPlain) || {}).t;
      const btnOk = s0.three && s0.nAct === 3 && !!s0.mint && !s0.mint.dis && s0.mint.b === fillS(U.docMintBtn, { n: mt(price) }) && s0.mint.sub === fillS(U.docMintSub, { tag: U.tag.mint }) && s0.wash && s0.wash.pri && !s0.mint.pri;
      // 點新到那張：照舊直接到挑軸那頁（M5：每攤 ≤7 下），軸下面多一列「整新」（R1：不能吃掉整新）→ 算了回三顆
      await docTap(page, `[data-doc="${iF}"]`);
      const s1 = await docSt(page), L1 = await docLay(page);
      await shot4(page, 'doc-axmint', w, h);
      const freshOk = s1.ax && !s1.three && !!s1.mint && !s1.mint.dis && s1.mint.b === fillS(U.docMintBtn, { n: mt(price) }) && s1.mint.sub === fillS(U.docMintSub, { tag: U.tag.mint });
      if (s1.ax) await docTap(page, '[data-a=axNo]');
      // 點沒籤那張 → 整新（不問）
      await docTap(page, `[data-doc="${iPlain}"]`);
      const s2a = await docSt(page);
      const tk0 = (await u4Toasts(page)).length;
      await docTap(page, '[data-a=mint]');
      await until(page, id => (window.__lab.run.tag || {})[id] === 'mint', iPlain, 4000);
      await sleep(500);
      const s2 = await docSt(page), L2 = await docLay(page), t2 = (await u4Toasts(page)).slice(tk0), fx = await mintFxOf(page);
      await shot4(page, 'doc-minted', w, h);
      const album = await C(page, id => window.DipLabContent.cards[id].album, iPlain);
      const wantT = fillS(U.docMintDone, { album, tag: U.tag.mint, fx });
      const mintOk = s2a.mat && s2a.mat.al === album && s2a.mint && s2a.mint.pri && !s2a.mint.dis && !s2a.q && s2.tag[iPlain] === 'mint' && s2.money === 9000 - price && t2.includes(wantT) &&
        s2.msg.startsWith(fillS(U.docMinted, { tag: U.tag.mint })) && (s2.row.find(x => x.id === iPlain) || {}).t === U.tag.mint && s2.phase === 'station' && s2.cur && s2.cur.mintN === 1 &&
        s2.mint && s2.mint.dis && s2.mint.sub === fillS(U.docMintMax, { n: s2.cur.mintMax }) && s2.wash && !s2.wash.dis;
      // 整新過了：新到那張點了一樣直接挑軸，那一列「整新」不畫（這一趟額度用完）
      await docTap(page, `[data-doc="${iF}"]`);
      const s3 = await docSt(page), L3 = await docLay(page);
      const pressOnly = s3.ax && !s3.mint;
      if (s3.ax) await docTap(page, '[data-a=axNo]');
      // 挑軸那頁的「整新」真的做得了：下一場市集，新到那張 → 挑軸那頁 → 整新（沒籤＝不問）
      await docTap(page, '[data-a=back]');
      const m1 = await docMarket(page, { after: 25, prep: (r, Cn, E, ids) => { r.wear[ids[0]] = { g: 2, n: 1 }; r.lineupFresh = [ids[1]]; return null; } });
      const iF2 = m1.ids[1];
      await docEnter(page);
      await docTap(page, `[data-doc="${iF2}"]`);
      const x0 = await docSt(page);
      const tk1 = (await u4Toasts(page)).length;
      await docTap(page, '[data-a=mint]');
      await until(page, id => (window.__lab.run.tag || {})[id] === 'mint', iF2, 4000);
      await sleep(500);
      const x1 = await docSt(page), t3 = (await u4Toasts(page)).slice(tk1), al2 = await C(page, id => window.DipLabContent.cards[id].album, iF2);
      const axMintOk = x0.ax && !!x0.mint && !x0.mint.dis && x1.tag[iF2] === 'mint' && x1.money === 9000 - price && !x1.ax && x1.three && x1.phase === 'station' && t3.includes(fillS(U.docMintDone, { album: al2, tag: U.tag.mint, fx })) &&
        (x1.row.find(x => x.id === iF2) || {}).t === U.tag.mint;
      const ok = ent && m0.v8 && rowOk && tagRow && btnOk && freshOk && mintOk && pressOnly && axMintOk && layOk(L0) && layOk(L1) && layOk(L2) && layOk(L3) && !errs(page).length;
      record('U20', size, ok, `進醫生 ${ent}：一列 ${s0.row.length} 張（聽膩＋新到＋能整新 ${s0.cur && s0.cur.mint.length}：${rowOk}；首版／簽名封面有籤 ${tagRow}）；三顆 ${s0.nAct}「${s0.mint && s0.mint.b}／${s0.mint && s0.mint.sub}」${btnOk}；` +
        `點新到那張：挑軸 ${s1.ax}、軸下面「${s1.mint && s1.mint.b}／${s1.mint && s1.mint.sub}」亮 ${!!(s1.mint && !s1.mint.dis)}（${freshOk}）；點沒籤那張 → 整新：籤 ${s2.tag[iPlain]}、錢 9000→${s2.money}（−${price}）、吐司 ${J(t2)}（要「${wantT}」）、面板「${s2.msg}」、` +
        `列上那張「${(s2.row.find(x => x.id === iPlain) || {}).t}」、還在攤上 ${s2.phase}、第三顆灰「${s2.mint && s2.mint.sub}」；整新過再點新到那張＝直接挑軸、沒有整新那列 ${pressOnly}；` +
        `下一場：挑軸那頁按整新 → 籤 ${x1.tag[iF2]}、$${x1.money}、回三顆 ${x1.three}、吐司 ${J(t3)}（${axMintOk}）；版面 進 ${layTx(L0)}、挑軸＋整新 ${layTx(L1)}、整新完 ${layTx(L2)}、挑軸 ${layTx(L3)}；${errTxt(page)}`);
    } catch (e) { record('U20', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U21：換掉首版／簽名先問 ----------------
  if (want('U21')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(U4_TOASTW);
      await start(page, { q: Q(U4_Q), seed: { pos: 9, money: 9000 } });
      const U = await C(page, () => window.DipLabContent.v8.ui), sellNo = await C(page, () => (window.DipLabContent.shopUi || {}).sellNo || '算了');
      const m0 = await docMarket(page, { after: 25, prep: (r, Cn, E, ids) => { r.wear[ids[0]] = { g: 2, n: 1 }; E.tagSet(r, Cn, ids[2], 'first'); E.tagSet(r, Cn, ids[3], 'sign'); return null; } });
      const [, , iFirst, iSign] = m0.ids;
      const ent = await docEnter(page);
      // 簽名：先問 → 算了
      await docTap(page, `[data-doc="${iSign}"]`);
      await docTap(page, '[data-a=mint]');
      const a1 = await docSt(page), La = await docLay(page);
      await shot4(page, 'doc-ask', w, h);
      const q1 = fillS(U.askSwap, { from: U.tag.sign, tag: U.tag.mint });
      const askOk = a1.q === q1 && a1.no && a1.no.b === sellNo && a1.go && a1.go.b === fillS(U.askSwapGo, { tag: U.tag.mint }) && a1.go.pri && !a1.mint && a1.mat && a1.mat.t === U.tag.sign && a1.doc && a1.doc.ask === iSign && a1.tag[iSign] === 'sign' && a1.money === 9000;
      await docTap(page, '[data-a=mintNo]');
      const a2 = await docSt(page);
      const noOk = !a2.q && a2.three && a2.nAct === 3 && a2.tag[iSign] === 'sign' && a2.money === 9000 && a2.cur && a2.cur.mintN === 0 && a2.cur.n === 0;
      // 首版：先問 → 換成近全新
      await docTap(page, `[data-doc="${iFirst}"]`);
      const tk0 = (await u4Toasts(page)).length;
      await docTap(page, '[data-a=mint]');
      const a3 = await docSt(page);
      await docTap(page, '[data-a=mintGo]');
      await until(page, id => (window.__lab.run.tag || {})[id] === 'mint', iFirst, 4000);
      await sleep(500);
      const a4 = await docSt(page), L4 = await docLay(page), t4 = (await u4Toasts(page)).slice(tk0), fx = await mintFxOf(page);
      const album = await C(page, id => window.DipLabContent.cards[id].album, iFirst);
      const goOk = a3.q === fillS(U.askSwap, { from: U.tag.first, tag: U.tag.mint }) && a4.tag[iFirst] === 'mint' && a4.money === 9000 - (a4.cur ? a4.cur.price : 0) && t4.includes(fillS(U.docMintDone, { album, tag: U.tag.mint, fx })) && !a4.q && a4.tag[iSign] === 'sign';
      const ok = ent && askOk && noOk && goOk && layOk(La) && layOk(L4) && !errs(page).length;
      record('U21', size, ok, `簽名那張 → 整新：「${a1.q}」［${a1.no && a1.no.b}］［${a1.go && a1.go.b}］、清潔墊籤「${a1.mat && a1.mat.t}」、還沒動 ${a1.tag[iSign]}／$${a1.money}（${askOk}）→ 算了：回三顆 ${a2.nAct}、籤 ${a2.tag[iSign]}、$${a2.money}、動作 ${a2.cur && a2.cur.n}（${noOk}）；` +
        `首版那張 → 「${a3.q}」→ 換成近全新：籤 ${a4.tag[iFirst]}、$${a4.money}、吐司 ${J(t4)}（${goOk}）；版面 先問 ${layTx(La)}、換完 ${layTx(L4)}；${errTxt(page)}`);
    } catch (e) { record('U21', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U22：沒錢／沒候選＝自動收攤；v8 關＝兩顆那一版 ----------------
  if (want('U22')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(U4_Q), seed: { pos: 9, money: 9000 } });
      const U = await C(page, () => window.DipLabContent.v8.ui), noM = await C(page, () => (window.DipLabContent.shopUi || {}).noMoney || '錢不夠');
      const out = [];
      // a 錢 $2,700：整新亮；洗完剩 $1,900（壓、整新都不夠）→ 收攤停住
      await docMarket(page, { after: 20, money: 2700, prep: (r, Cn, E, ids) => { r.wear[ids[0]] = { g: 2, n: 1 }; return null; } });
      await docEnter(page);
      const a0 = await docSt(page);
      await docTap(page, '[data-a=wash]'); await sleep(400);
      const a1 = await docSt(page), La = await docLay(page);
      await shot4(page, 'doc-poor-hold', w, h);
      const okA = a0.mint && !a0.mint.dis && a1.money === 1900 && a1.phase === 'hold' && a1.noted && a1.nAct === 0;
      out.push(`a $2,700：整新亮 ${!!(a0.mint && !a0.mint.dis)} → 洗 → $${a1.money}、${a1.phase}、只剩回攤位 ${a1.noted && a1.nAct === 0}（${okA}；${layTx(La)}）`);
      await docTap(page, '[data-a=noted],[data-a=notedLeave]'); await sleep(500);
      // b 錢 $1,500：整新灰寫錢不夠；洗完 $700 → 收攤
      await docMarket(page, { after: 25, money: 1500, prep: (r, Cn, E, ids) => { r.wear[ids[0]] = { g: 2, n: 1 }; return null; } });
      await docEnter(page);
      const b0 = await docSt(page), Lb = await docLay(page);
      await docTap(page, '[data-a=wash]'); await sleep(400);
      const b1 = await docSt(page);
      const okB = b0.mint && b0.mint.dis && b0.mint.sub === noM && b0.wash && !b0.wash.dis && b1.phase === 'hold' && b1.noted && b1.money === 700;
      out.push(`b $1,500：整新灰「${b0.mint && b0.mint.sub}」→ 洗 → ${b1.phase}（${okB}；${layTx(Lb)}）`);
      await docTap(page, '[data-a=noted],[data-a=notedLeave]'); await sleep(500);
      // c 沒候選：包包（不是王牌的）全是近全新 → 第三顆灰寫已經是近全新；洗完收攤
      await docMarket(page, { after: 30, money: 9000, prep: (r, Cn, E, ids) => { r.wear[ids[0]] = { g: 2, n: 1 }; ids.forEach(id => E.tagSet(r, Cn, id, 'mint')); return null; } });
      await docEnter(page);
      const c0 = await docSt(page), Lc = await docLay(page);
      await docTap(page, '[data-a=wash]'); await sleep(400);
      const c1 = await docSt(page);
      const okC = c0.cur && c0.cur.mint && c0.cur.mint.length === 0 && c0.mint && c0.mint.dis && c0.mint.sub === fillS(U.docMintHas, { tag: U.tag.mint }) && c1.phase === 'hold' && c1.noted;
      out.push(`c 沒候選（cur.mint ${c0.cur && c0.cur.mint && c0.cur.mint.length}）：整新灰「${c0.mint && c0.mint.sub}」→ 洗 → ${c1.phase}（${okC}；${layTx(Lc)}）`);
      // d v8 關（沒有快照的一趟）：兩顆那一版
      const p2 = await page8(browser, w, h);
      let okD = false;
      try {
        await start(p2.page, { q: Q(U4_Q), seed: { pos: 9, money: 9000 }, v8off: true });
        await docMarket(p2.page, { after: 20, prep: (r, Cn, E, ids) => { r.wear[ids[0]] = { g: 2, n: 1 }; r.lineupFresh = [ids[1]]; return null; } });
        await docEnter(p2.page);
        const d0 = await docSt(p2.page), Ld = await docLay(p2.page);
        await shot4(p2.page, 'doc-v8off', w, h);
        okD = !!d0.cur && d0.cur.mint === null && !d0.three && d0.nAct === 2 && !d0.mint && d0.v8t === 0 && layOk(Ld) && !errs(p2.page).length;
        out.push(`d v8 關：cur.mint ${J(d0.cur && d0.cur.mint)}、鈕 ${d0.nAct} 顆、三欄 ${d0.three}、籤 ${d0.v8t}（${okD}；${layTx(Ld)}）`);
      } finally { await p2.ctx.close(); }
      record('U22', size, okA && okB && okC && okD && layOk(La) && layOk(Lb) && layOk(Lc) && !errs(page).length, out.join('；') + '；' + errTxt(page));
    } catch (e) { record('U22', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U23：R4 客人等點那句 ≥1.5 秒後不擋老闆第一次那句 ----------------
  if (want('U23')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      // 泡泡出現的時間（頁面裡記：客人／熟客等點的那句、老闆第一次那句）
      await page.addInitScript(() => {
        window.__u4s = { guest: null, v8: null };
        const go = () => new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
          if (!n.classList || !n.classList.contains('ds-say')) return;
          if (n.classList.contains('v8s') && !window.__u4s.v8) window.__u4s.v8 = performance.now();
          else if (n.classList.contains('wait') && !n.classList.contains('owner')) { n.__u4at = performance.now(); if (!window.__u4s.guest) window.__u4s.guest = n.__u4at; }
        }))).observe(document.documentElement, { childList: true, subtree: true });
        if (document.documentElement) go(); else document.addEventListener('DOMContentLoaded', go);
      });
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: { v8blind: true }, wait: 300 });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      let got = null; const t0 = Date.now();
      while (Date.now() - t0 < 30000) {
        got = await C(page, () => {
          const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
          const v = [...document.querySelectorAll('.ds-say.v8s')].filter(vis)[0], g = [...document.querySelectorAll('.ds-say.wait:not(.owner)')].filter(vis);
          const ow = [...document.querySelectorAll('.ds-say.owner.wait:not(.v8s)')].filter(vis)[0];
          return { v8: v ? { tx: v.textContent, r: R(v), at: window.__u4s.v8 } : null, guest: g.map(e => ({ tx: e.textContent, r: R(e), at: e.__u4at })), ow: ow ? R(ow) : null };
        });
        if (got.v8) break;
        if (got.ow) { await sleep(600); await page.touchscreen.tap((got.ow[0] + got.ow[2]) / 2, (got.ow[1] + got.ow[3]) / 2); }   // 老闆自己等點的那句照舊擋：點掉它（客人那句不點）
        await sleep(250);
      }
      await opaque(page, '.ds-say.v8s');
      const geo = await C(page, () => {
        const st = window.__lab.stage, a = st.anchor('o'), ar = a.getBoundingClientRect(), v = document.querySelector('.ds-say.v8s'), vr = v.getBoundingClientRect(), sr = st.host.getBoundingClientRect(), de = document.documentElement, app = document.getElementById('app');
        return { o: [ar.left, ar.top, ar.right, ar.bottom], v: [vr.left, vr.top, vr.right, vr.bottom], s: [sr.left, sr.top, sr.right, sr.bottom], sc: [app.scrollHeight - app.clientHeight, de.scrollHeight - innerHeight, de.scrollWidth - innerWidth] };
      });
      await shot4(page, 'r4-owner-say', w, h);
      const sv = await saveV8(page);
      const X = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.5;
      // 老闆那句出來那一刻已經在的客人等點泡泡（不點、還在）：每一句都已經在畫面上滿 1.5 秒（改之前：它們在就永遠不說）。老闆那句什麼時候說另外受吐司、面板、熟客還沒進門…管，不設上限
      const pre = got && got.v8 ? got.guest.filter(g => g.at != null && g.at < got.v8.at).sort((a, b) => a.at - b.at) : [];
      const g0 = pre[0], dt = g0 ? Math.round(got.v8.at - pre[pre.length - 1].at) : null;
      const oCx = (geo.o[0] + geo.o[2]) / 2, overO = geo.v[3] <= geo.o[1] + 4 && geo.v[0] - 12 <= oCx && geo.v[2] + 12 >= oCx;   // 在老闆頭上（下緣不低於他頭頂、左右蓋得到他）
      const inS = geo.v[0] >= geo.s[0] - 0.5 && geo.v[2] <= geo.s[2] + 0.5 && geo.v[1] >= geo.s[1] - 0.5 && geo.v[3] <= geo.s[3] + 0.5;
      const ok = !!(got && got.v8) && got.v8.tx === U.ownerAsk && !!g0 && dt >= 1500 && got.guest.every(g => !X(g.r, got.v8.r)) && overO && inS && sv.seen.v8ask && geo.sc.every(x => x <= 0) && !errs(page).length;
      record('U23', size, ok, `客人等點那句「${g0 && g0.tx}」等 ${pre.length} 句（不點）→ 最晚那句出來 ${dt} ms 後老闆說「${got && got.v8 && got.v8.tx}」（要 ≥1500）、客人那句還在 ${got ? got.guest.length : 0} 句、不相交 ${!!got && got.guest.every(g => !X(g.r, (got.v8 || {}).r || [0, 0, 0, 0]))}；` +
        `在老闆頭上 ${overO}（泡泡 ${J(geo.v.map(Math.round))}、老闆 ${J(geo.o.map(Math.round))}）、在舞台裡 ${inS}；記成看過 ${sv.seen.v8ask}；捲動 ${J(geo.sc)}；${errTxt(page)}`);
    } catch (e) { record('U23', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U24：R6「！」浮到老闆那句上層 ----------------
  if (want('U24')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: { v8blind: true }, wait: 1500,
        patch: (run, s) => { s.regulars = Object.assign(s.regulars || {}, { tv: { first: true, said: [] } }); } });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      let m = null, over = [], natural = 0; const t0 = Date.now();
      const look = () => C(page, () => {
        const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const v = [...document.querySelectorAll('.ds-say.v8s')].filter(vis)[0], mk = [...document.querySelectorAll('.cw-askmk')].filter(vis)[0], ow = [...document.querySelectorAll('.ds-say.owner.wait:not(.v8s)')].filter(vis)[0];
        const out = { v8: v ? { tx: v.textContent, r: R(v), z: +getComputedStyle(v).zIndex } : null, mk: mk ? { r: R(mk), on: mk.parentNode.classList.contains('cw-askon'), z: +getComputedStyle(mk.parentNode).zIndex } : null, ow: ow ? R(ow) : null,
          guest: [...document.querySelectorAll('.ds-say:not(.owner)')].filter(vis).map(R) };
        if (v && mk) { const r = mk.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, vr = v.getBoundingClientRect();
          if (x >= vr.left && x <= vr.right && y >= vr.top && y <= vr.bottom) { mk.style.pointerEvents = 'auto'; const e = document.elementFromPoint(x, y); mk.style.pointerEvents = ''; out.hit = e === mk || mk.contains(e); } }
        return out;
      });
      while (Date.now() - t0 < 45000) {
        m = await look();
        if (m.v8 && m.mk) break;
        if (m.ow && !m.v8) { await sleep(600); await page.touchscreen.tap((m.ow[0] + m.ow[2]) / 2, (m.ow[1] + m.ow[3]) / 2); }
        await sleep(300);
      }
      // 自然站位：看 2.5 秒（他會走動），疊到的每一格「！」都要在上面
      if (m && m.v8 && m.mk) for (let i = 0; i < 10; i++) { const x = await look(); if (!x.v8 || !x.mk) break; natural++; if (x.hit != null) over.push(x.hit); await sleep(250); }
      await shot4(page, 'r6-natural', w, h);
      // 硬搬：錨點搬到老闆那句裡（「！」中心＝泡泡左起 30%、上下置中），同一格量點得到誰
      const forced = m && m.v8 && m.mk ? await C(page, () => {
        const v = document.querySelector('.ds-say.v8s'), mk = document.querySelector('.cw-askmk'); if (!v || !mk) return null;
        const a = mk.parentNode, vr = v.getBoundingClientRect(), mr = mk.getBoundingClientRect(), dx = (vr.left + vr.width * 0.3) - (mr.left + mr.width / 2), dy = (vr.top + vr.height / 2) - (mr.top + mr.height / 2);
        a.style.left = (parseFloat(a.style.left) + dx) + 'px'; a.style.top = (parseFloat(a.style.top) + dy) + 'px';
        const r = mk.getBoundingClientRect(); mk.style.pointerEvents = 'auto'; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); mk.style.pointerEvents = '';
        return { top: e === mk || mk.contains(e), on: e ? String(e.className) : null };
      }) : null;
      await shot4(page, 'r6-forced', w, h);
      const sc = await C(page, () => { const de = document.documentElement, app = document.getElementById('app'); return [app.scrollHeight - app.clientHeight, de.scrollHeight - innerHeight, de.scrollWidth - innerWidth]; });
      const X = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.5;
      const ok = !!(m && m.v8 && m.mk) && m.v8.tx === U.ownerAsk && m.mk.on && m.mk.z > m.v8.z && over.every(Boolean) && !!forced && forced.top && m.guest.every(g => !X(g, m.v8.r)) && sc.every(x => x <= 0) && !errs(page).length;
      record('U24', size, ok, `老闆「${m && m.v8 && m.v8.tx}」＋「！」同時在：錨點 .cw-askon ${m && m.mk && m.mk.on}、z ${m && m.mk && m.mk.z} > 泡泡 ${m && m.v8 && m.v8.z}；自然站位看 ${natural} 格、疊到 ${over.length} 格都在上面 ${over.every(Boolean)}；` +
        `硬搬進泡泡：點到「！」${forced && forced.top}（${forced && forced.on}）；不蓋客人那句 ${!!(m && m.v8) && m.guest.every(g => !X(g, m.v8.r))}；捲動 ${J(sc)}；${errTxt(page)}`);
    } catch (e) { record('U24', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
}

// ===================================================================================== 第五部分（v8.2 畫面棒 U5：MAIN.md 第三輪 S2、S4、S6；施工筆記 dev/v8/build/NOTES-U5.md；截圖 V8_SHOTS5，預設 scratchpad v8/u5/shots/e2e）
//   U25  S6 唱片資訊（對決裡長按簽名那張）：還沒丟王牌＝fx.sign；這場王牌不翻面（p.enc 拿掉）＝signNone；王牌丟過等條件＝fx.sign；簽名剋中翻面（via 'sign'）之後＝signDone（v8SignState 一致）
//   U25b S6 包包點簽名那張：上一場翻過留下來的（run.encCarry 對得上這張王牌）＝signDone；拿掉＝fx.sign
//   U26  S2 新進那箱兩包並排：舞台兩個小包（blindState n 2、後面那包真的畫了）；抽屜前兩格 #blind0／#blind1、兩張牛皮紙並排（同高同寬、不相交）、各自三個詞＝blindView.packs[i].words（在紙上、
//        不蓋價錢貼紙、字級 ≥10）、貼紙寫價錢、各自一顆「買下拆開」（≥44、字沒被截、在紙下面）、中間直寫「二選一」、縮圖列前兩格牛皮紙；不捲。點第二包的紙＝描框移過去；
//        買第二包＝當下一句吐司 blindBack（還在拆紙、還沒爆雷）→ 拆完：只剩 #blind1 那格（翻開那張）、進包包、第一包沒進包包、錢扣對、進包包那句（帶籤＝接效果那一行）；關抽屜＝小包不在了
//   U27  S4 拆開的吐司：帶籤那包（第一包改成簽名）＝「《專輯》進包包，−$1,500・簽名：…。」（通用效果句那一行＝engine v8TagInfo {plain:true}〔v8.3 T2〕；class long v8got；在畫面裡）；沒籤那包＝只有進包包那句
//   U28  S4 戰利品收下帶籤那張：吐司 tagGot（「《專輯》進包包・…」；那一行＝星數下面那一行同一句；class keep v8got；只出一次）；包包帶籤
//   U28b S4 委託換籤（換成簽名、上一場翻過留下來的）：吐司 askDone 的效果句＝v8.3 T2 通用效果句（v8TagInfo {plain:true}＝fx.sign，不接 signDone；v8SignState 照樣 done）
//   U29  錢不夠：兩包照樣並排、兩顆鈕都灰、寫錢不夠（字沒被截）、不捲；點灰的那顆＝什麼都沒動。U29b 減少動態：買了直接翻開（沒有拆紙那一層）、兩句吐司同時出
//   U29c 舊存檔（v8.1 一包、買過：{pos, id, price, tag, bought:true}）＝照舊單包畫法（翻開那張、封面帶籤、沒有買鈕、沒有兩包並排）；舞台沒有小包
const SHOTS5 = process.env.V8_SHOTS5 || '/tmp/claude-0/s/913273823859/scratchpad/v8/u5/shots/e2e';
try { fs.mkdirSync(SHOTS5, { recursive: true }); } catch (_) {}
const shot5 = (page, name, w, h) => page.screenshot({ path: `${SHOTS5}/u5-${name}-${w}x${h}.png` }).catch(() => {});
// 每一顆吐司出來的當下記下來（字、class）：計時收掉的也查得到
const U5T = () => {
  window.__u5t = [];
  const go = () => new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; const L = n.classList.contains('lb-toast') ? [n] : [...n.querySelectorAll('.lb-toast')];
    L.forEach(e => window.__u5t.push({ t: performance.now(), tx: e.textContent, cls: e.className })); } }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.documentElement) go(); else document.addEventListener('DOMContentLoaded', go);
};
async function page5(browser, w, h, o = {}) {
  const { ctx, page } = await page8(browser, w, h);
  if (o.rm) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(U5T);
  return { ctx, page };
}
const tlog = page => C(page, () => (window.__u5t || []).map(x => ({ tx: x.tx, cls: x.cls })));
const mtx = n => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// 簽名那一行的三種字（字從 content 拿）：on＝fx.sign、done＝signDone、none＝signNone
const signLines = page => C(page, () => { const U = window.DipLabContent.v8.ui, f = fx => U.infoLine.replace('{name}', U.tag.sign).replace('{fx}', fx); return { on: f(U.fx.sign), done: f(U.signDone), none: f(U.signNone) }; });
// 新進那箱的兩包並排（.ec-two）現在的樣子：每一包的紙、三個詞、價錢貼紙、鈕；中間「二選一」；縮圖列前兩格
const pairLook = page => C(page, () => {
  const dr = document.querySelector('.ec-drawer'), two = dr && dr.querySelector('.ec-one.ec-two'); if (!two) return null;
  const R = e => e.getBoundingClientRect(), A = r => [r.left, r.top, r.right, r.bottom].map(x => Math.round(x * 10) / 10);
  const inside = (a, b) => a.left >= b.left - .5 && a.right <= b.right + .5 && a.top >= b.top - .5 && a.bottom <= b.bottom + .5;
  const X = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const inV = r => r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5;
  const or = two.querySelector('.ec-or'), orR = or && R(or), orCs = or && getComputedStyle(or);
  const pcs = [...two.querySelectorAll('.ec-pc')].map(pc => {
    const pk = pc.querySelector('.ec-pk2'), wd = pk && pk.querySelector('.ec-pkw'), pr = pk && pk.querySelector('.ec-pkpr'), bt = pc.querySelector('[data-a=blind]');
    // 詞的範圍量字本身（Range：<i> 是 block、比字寬；轉角度也算進去）
    const pkR = pk && R(pk), prR = pr && R(pr), btR = bt && R(bt), ws = wd ? [...wd.children] : [], TR = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
    return { on: pc.classList.contains('on'), i: pk ? +pk.dataset.i : -1, words: ws.map(e => e.textContent), wIn: ws.length > 0 && ws.every(e => inside(TR(e), pkR)), wOver: !prR || ws.some(e => X(TR(e), prR)),
      fs: ws[0] ? parseFloat(getComputedStyle(ws[0]).fontSize) : 0, pr: pr ? pr.textContent : '', prIn: !!prR && inside(prR, pkR), pk: pkR ? A(pkR) : null, pkIn: !!pkR && inV(pkR),
      bt: bt ? bt.textContent : '', btW: bt ? +bt.dataset.w : -1, btDis: bt ? bt.disabled : null, btH: btR ? btR.height : 0, btIn: !!btR && inV(btR), poor: !!(bt && bt.querySelector('.ec-poor')),
      btClip: !!bt && (bt.scrollWidth > bt.clientWidth + 1 || bt.scrollHeight > bt.clientHeight + 1), btUnder: !!(btR && pkR) && btR.top >= pkR.bottom - 0.5 };
  });
  return { pcs, or: or ? or.textContent : null, orVis: !!or && orCs.display !== 'none' && orCs.visibility !== 'hidden' && orR.width > 0 && orR.height > 0, orR: orR ? A(orR) : null,
    bts: dr.querySelectorAll('[data-a=blind]').length, th: [...dr.querySelectorAll('.ec-th')].slice(0, 2).map(e => e.classList.contains('ec-thpk')) };
});
// 兩包並排的檢查（can＝買得起：鈕寫 blindBuy、能按；買不起：兩顆都灰、寫錢不夠）
const pairOk = (p, bv, U, can = true) => !!p && !!bv && Array.isArray(bv.packs) && p.pcs.length === 2 && p.pcs.every((c, i) => c.i === i && J(c.words) === J(bv.packs[i].words) && c.wIn && !c.wOver && c.fs >= 10 &&
    c.pr.includes(mtx(bv.packs[i].price)) && c.prIn && c.pkIn && c.btIn && c.btUnder && c.btH >= 44 && !c.btClip && c.btW === i && c.btDis === !can && (can ? c.bt === U.blindBuy : c.poor)) &&
  p.pcs[0].pk[2] <= p.pcs[1].pk[0] + 0.5 && Math.abs(p.pcs[0].pk[1] - p.pcs[1].pk[1]) <= 1 && Math.abs((p.pcs[0].pk[2] - p.pcs[0].pk[0]) - (p.pcs[1].pk[2] - p.pcs[1].pk[0])) <= 1 &&
  p.or === U.blindOr && p.orVis && p.orR[0] >= p.pcs[0].pk[2] - 0.5 && p.orR[2] <= p.pcs[1].pk[0] + 0.5 && p.th.length === 2 && p.th.every(Boolean) && p.bts === 2;
const pairTx = p => p ? p.pcs.map((c, i) => `第 ${i + 1} 包 ${J(c.words)} ${c.fs}px「${c.pr}」［${c.bt}］${Math.round(c.btH)}px${c.on ? '（選中）' : ''}${c.wOver ? '✗詞蓋到價錢' : ''}${c.btClip ? '✗鈕字被截' : ''}`).join('／') + `；中間「${p.or}」` : '沒有兩包並排';
// 舞台上兩個小包：後面那包（左邊 11 格只有它）畫兩包／一包的像素要差（場景格 → 畫面座標：同 U8b）
async function backPackPx(browser, page) {
  const rect = await C(page, () => {
    const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), B = st.blindState(); if (!B || !B.rect || B.n !== 2) return null;
    const pts = sh.hotPoints(); let a = null, b = null;
    for (const p of pts) for (const q of pts) if (Math.abs(p.art[0] - q.art[0]) > 30 && Math.abs(p.art[1] - q.art[1]) > 30) { a = p; b = q; break; }
    if (!a) return null;
    const sx = (b.x - a.x) / (b.art[0] - a.art[0]), sy = (b.y - a.y) / (b.art[1] - a.art[1]);
    return { x: Math.round(hb.left + a.x + (B.rect[0] - a.art[0] - 0.5) * sx), y: Math.round(hb.top + a.y + (B.rect[1] - a.art[1] - 0.5) * sy), w: Math.round(11 * sx), h: Math.round(B.rect[3] * sy) };
  });
  if (!rect) return null;
  const clip = { x: Math.max(0, rect.x), y: Math.max(0, rect.y), width: rect.w, height: rect.h };
  const two = (await page.screenshot({ clip })).toString('base64');
  await C(page, () => { window.__lab.stage.blind(() => ({ bin: 'new', n: 1 })); }); await sleep(400);
  const one = (await page.screenshot({ clip })).toString('base64');
  await C(page, () => { window.__lab.stage.blind(function () { var r = window.__lab.run, v = r && window.DipLabEngine.blindView(r, window.DipLabContent); return window.__lab.screen() === 'night' && v && !v.bought && v.why !== 'notNow' ? { bin: 'new', n: (v.packs || []).length || 1 } : null; }); });
  await sleep(300);
  const dd = await pxDiff(browser, two, one);
  return { rect, n: dd.n, area: rect.w * rect.h };
}
// 種好的那一個空檔：第一包掛 k（null＝不掛）、第二包不掛（存成兩包的形狀；只動 run.shop.blind）
const blindPatch = k => `(run, s, Ct, E) => { const B = E.blindCur(run, Ct); if (!B || !Array.isArray(B.packs)) return; run.shop = run.shop || {};
  run.shop.blind = { pos: B.pos, packs: B.packs.map((p, i) => { const q = { id: p.id, price: p.price }; if (i === 0 && ${J(k)}) q.tag = ${J(k)}; return q; }), bought: null }; }`;
// 進包包那句（shopUi.bought；錢照引擎 moneyText）＋帶籤時接通用效果句那一行（engine v8TagInfo {plain:true}；v8.3 T2：店裡的吐司不看王牌翻過沒）
const boughtTx = (page, id, price, k) => C(page, ([id, price, k]) => { const Ct = window.DipLabContent, E = window.DipLabEngine, c = Ct.cards[id], t = k ? E.v8TagInfo(window.__lab.run, Ct, k, { plain: true }) : null;
  const s = Ct.shopUi.bought.replace('{album}', c ? c.album : '').replace('{n}', E.moneyText(price)); return { s, line: t ? t.line : null, full: t ? s + '・' + t.line : s, album: c ? c.album : '' }; }, [id, price, k]);
const openNew = async page => { await C(page, () => { window.DipLabEcon.openBin('new'); }); await page.waitForSelector('.ec-drawer .ec-one', { timeout: 8000 }).catch(() => {}); await sleep(1300); };

async function runSizeU5(browser, w, h) {
  const size = `${w}x${h}`;

  // ---------------- U25：簽名那一行（S6）：唱片資訊照這場王牌翻過沒換字 ----------------
  if (want('U25')) {
    const { ctx, page } = await page5(browser, w, h);
    try {
      const okD = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40 }, patch: TAG_ALL });
      const U = await C(page, () => window.DipLabContent.v8.ui), SL = await signLines(page);
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 60; });
      const st = () => C(page, () => window.DipLabEngine.v8SignState(window.__lab.rawDuel(), window.DipLabContent));
      const look = async (i, name) => { const lp = await longPress(page, ctx, `.dl-p .tile[data-i="${i}"] .cvw`); const o = await infoOpen(page); await sleep(350); const l = await infoLine(page); if (name) await shot5(page, name, w, h); await closeInfo(page); await sleep(250); return lp && o ? l : null; };
      const enc0 = await C(page, () => { const Q = window.__lab.rawDuel().p.enc; return Q ? { when: Q.when, give: Q.give, state: Q.state } : null; });
      // 掛簽名的那一張＝出得了最高那一軸的第一張（休息中、被封的那一色不算）
      const si = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), L = E.legalActions(d);
        return d.p.hand.findIndex((c, k) => c && L.some(x => x.i === k && x.attr === ['c', 'o', 'h'].reduce((m, a) => (c[a] > c[m] ? a : m), 'c'))); });
      await setHandTags(page, Array.from({ length: 6 }, (_, k) => (k === si ? 'sign' : null))); await sleep(400);
      const s1 = await st(), l1 = await look(si, 'sign-on');
      // 這場王牌不翻面（p.enc 拿掉）＝signNone；量完放回去
      await C(page, () => { const d = window.__lab.rawDuel(); window.__u5enc = d.p.enc; d.p.enc = null; window.DipLabDuel.api().rerender(); }); await sleep(300);
      const s2 = await st(), l2 = await look(si, 'sign-none');
      await C(page, () => { const d = window.__lab.rawDuel(); d.p.enc = window.__u5enc; window.DipLabDuel.api().rerender(); }); await sleep(300);
      // 王牌丟過、等條件（wait）＝還沒翻＝照舊 fx.sign
      await C(page, () => { const Q = window.__lab.rawDuel().p.enc; if (Q) { Q.state = 'wait'; Q.start = Q.from = 0; } });
      const s3 = await st(), l3 = await look(si);
      // 簽名剋中（他照實出：看穿只能是簽名給的）＝翻面 via 'sign' → 之後再看簽名那張＝signDone
      const rig = si >= 0 && enc0 ? await rigTag(page, { i: si, mode: 'hit' }) : null;
      let ev = null;
      if (rig) {
        await C(page, Y => { const p = window.__lab.rawDuel().plan; p.hint.attr = Y; p.hint.kind = 'one'; p.hint.not = null; }, rig.Y);
        await throwHold(page, { i: si, attr: rig.X });
        ev = await C(page, () => { const hd = window.DipLabDuel.debug().hands.slice(-1)[0], e = hd && hd.evs.find(x => x.t === 'encore'); return e ? { via: e.via || null, give: e.give } : null; });
        await tapGo(page);
      }
      const j = await C(page, () => window.__lab.rawDuel().p.hand.findIndex(c => !!c));
      await setHandTags(page, Array.from({ length: 6 }, (_, k) => (k === j ? 'sign' : null))); await sleep(400);
      const s4 = await st(), l4 = await look(j, 'sign-done');
      const lk = (l, want) => !!l && l.tx === want && l.b === U.tag.sign && l.k.includes('sign');
      const ok = okD && !!enc0 && si >= 0 && s1 === 'on' && lk(l1, SL.on) && s2 === 'none' && lk(l2, SL.none) && s3 === 'on' && lk(l3, SL.on) && !!ev && ev.via === 'sign' && s4 === 'done' && lk(l4, SL.done) && !errs(page).length;
      record('U25', size, ok, `名盤翻面 ${J(enc0)}；第 ${si} 張掛簽名：還沒丟名盤（${s1}）「${l1 && l1.tx}」／這場名盤不翻面（${s2}）「${l2 && l2.tx}」／名盤丟過等條件（${s3}）「${l3 && l3.tx}」` +
        `→ 簽名剋中翻面 ${J(ev)} → 第 ${j} 張掛簽名（${s4}）「${l4 && l4.tx}」（要「${SL.done}」）；${errTxt(page)}`);
    } catch (e) { record('U25', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
  // ---------------- U25b：包包裡的簽名那張：上一場翻過留下來的（run.encCarry）＝signDone；沒有＝fx.sign ----------------
  if (want('U25b')) {
    const { ctx, page } = await page5(browser, w, h);
    try {
      await start(page, { patch: (run, s, Ct, E) => {
        let n = 0; for (const id of run.bag) { const r = E.tagSet(run, Ct, id, ['sign', 'first', 'mint'][n % 3]); if (r.ok) n++; }
        for (const g of ['again', 'star', 'hit']) { run.encCarry = { give: g }; if (E.v8SignState(run, Ct) === 'done') return; }
        run.encCarry = null;
      } });
      const U = await C(page, () => window.DipLabContent.v8.ui), SL = await signLines(page);
      const cy = await C(page, () => window.__lab.run.encCarry || null);
      await jsClick(page, '.lb-bagline [data-a=bag]');
      await page.waitForSelector('.lb-sheet.float.bag', { timeout: 5000 }).catch(() => {}); await sleep(700);
      const id = await C(page, () => { const r = window.__lab.run, s = document.querySelector('.lb-sheet.float.bag'), sr = s.getBoundingClientRect();
        const t = [...s.querySelectorAll('.lb-ct[data-cid]')].find(t => (r.tag || {})[t.dataset.cid] === 'sign' && t.getBoundingClientRect().top >= sr.top && t.getBoundingClientRect().bottom <= innerHeight); return t ? t.dataset.cid : null; });
      const tap = async name => { await jsClick(page, `.lb-sheet.float.bag .lb-ct[data-cid="${id}"] .lb-cv`); const o = await infoOpen(page); await sleep(350); const l = await infoLine(page); if (name) await shot5(page, name, w, h); await closeInfo(page); await sleep(300); return o ? l : null; };
      const l1 = id ? await tap('bag-done') : null;
      await C(page, () => { window.__lab.run.encCarry = null; });
      const l2 = id ? await tap() : null;
      const ok = !!cy && !!id && !!l1 && l1.tx === SL.done && l1.b === U.tag.sign && !!l2 && l2.tx === SL.on && !errs(page).length;
      record('U25b', size, ok, `上一場留下來的翻面 ${J(cy)}；包包《${id}》簽名：「${l1 && l1.tx}」（要「${SL.done}」）→ 沒留下來「${l2 && l2.tx}」（要「${SL.on}」）；${errTxt(page)}`);
    } catch (e) { record('U25b', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U26：新進那箱兩包並排（S2） ----------------
  if (want('U26')) {
    const { ctx, page } = await page5(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 3000 }, seen: SEEN2 });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const bv = await C(page, () => window.DipLabEngine.blindView(window.__lab.run, window.DipLabContent));
      const bs0 = await C(page, () => window.__lab.stage.blindState());
      const px = await backPackPx(browser, page);
      await shot5(page, 'stage', w, h);
      const hot = await tapHot(page, `h => h.id === 'bin:new'`);
      await page.waitForSelector('.ec-drawer .ec-two', { timeout: 8000 }).catch(() => {});
      await sleep(1500);
      const d0 = await ecDbg(page), p0 = await pairLook(page), sc0 = await drawerFit(page), m0 = await C(page, () => window.__lab.run.money);
      await shot5(page, 'pair', w, h);
      // 點第二包的紙＝選它（描框移過去；不翻走、還是兩包並排）
      await tapBox(page, '.ec-drawer .ec-two .ec-pk2[data-i="1"]'); await sleep(600);
      const d1 = await ecDbg(page), p1 = await pairLook(page);
      // 買第二包
      const n0 = (await tlog(page)).length;
      await tapBox(page, '.ec-drawer .ec-two [data-a=blind][data-w="1"]');
      await sleep(150);
      const mid = await C(page, () => ({ unw: window.DipLabEcon.debug().unw, layer: !!document.querySelector('.ec-unw') }));
      const tMid = (await tlog(page)).slice(n0);
      await until(page, () => !window.DipLabEcon.debug().unw, null, 4000); await sleep(500);
      const fin = await C(page, () => { const r = window.__lab.run, B = r.shop.blind, P = (B && B.packs) || [], d = window.DipLabEcon.debug(), g = document.querySelector('.ec-drawer .ec-one .v8t');
        return { bought: B ? B.bought : null, p0: P[0] && P[0].id, p1: P[1] && P[1].id, tag1: (P[1] && P[1].tag) || null, price1: P[1] ? P[1].price : 0, bag0: r.bag.includes(P[0] && P[0].id), bag1: r.bag.includes(P[1] && P[1].id),
          money: r.money, two: !!document.querySelector('.ec-drawer .ec-two'), ids: d.ids.slice(0, 3), idx: d.idx, chip: g ? g.textContent : null }; });
      const want1 = await boughtTx(page, fin.p1, fin.price1, fin.tag1);
      const tAll = (await tlog(page)).slice(n0), tx = tAll.map(t => t.tx);
      await opaque(page, '.lb-toast'); await shot5(page, 'pair-bought', w, h);
      const sc1 = await drawerFit(page);
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer'), null, 5000); await sleep(800);
      const bs1 = await C(page, () => window.__lab.stage.blindState());
      const stOk = !!bs0 && bs0.bin === 'new' && bs0.n === 2 && !!bs0.rect && bs0.rect[2] > 14 && !!px && px.n >= px.area * 0.2;
      const pickOk = d1.idx === 1 && !!p1 && pairOk(p1, bv, U) && !p1.pcs[0].on && p1.pcs[1].on && !!p0 && p0.pcs[0].on && !p0.pcs[1].on;
      const backOk = tMid.some(t => t.tx === U.blindBack) && !tMid.some(t => t.tx.includes('《' + want1.album + '》')) && mid.unw && mid.layer;
      const buyOk = fin.bought === 1 && fin.bag1 && !fin.bag0 && fin.money === m0 - fin.price1 && !fin.two && fin.ids[0] === '#blind1' && !fin.ids.includes('#blind0') && fin.idx === 0 &&
        tx.includes(want1.full) && (fin.tag1 ? fin.chip === U.tag[fin.tag1] : !fin.chip && !tx.some(s => s.startsWith(want1.s + '・')));
      const ok = stOk && !!hot && d0.ids[0] === '#blind0' && d0.ids[1] === '#blind1' && d0.idx === 0 && pairOk(p0, bv, U) && drawerOk(sc0) && pickOk && backOk && buyOk && drawerOk(sc1) && bs1 === null && !errs(page).length;
      record('U26', size, ok, `舞台 ${J(bs0)}、後面那包畫／不畫差 ${px ? px.n : '?'} 點（面積 ${px ? px.area : '?'}）；真點箱子 → 抽屜前兩格 ${J(d0.ids.slice(0, 2))}：${pairTx(p0)}、捲動 ${J(sc0)}；` +
        `點第二包的紙 → idx ${d1.idx}、描框在第 ${p1 ? p1.pcs.findIndex(c => c.on) + 1 : '?'} 包；買第二包 0.15 秒：拆紙中 ${mid.unw}、吐司 ${J(tMid.map(t => t.tx))}；拆完：bought ${fin.bought}、進包包 ${fin.bag1}（第一包 ${fin.bag0}）、` +
        `錢 ${m0}→${fin.money}、列 ${J(fin.ids)}、籤 ${fin.tag1}（封面「${fin.chip}」）、吐司 ${J(tx)}（要「${want1.full}」）；關抽屜後小包 ${J(bs1)}；${errTxt(page)}`);
    } catch (e) { record('U26', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U27：拆開的吐司（S4） ----------------
  if (want('U27')) {
    for (const v of [{ k: 'sign', buy: 0, nm: 'tag' }, { k: 'first', buy: 1, nm: 'plain' }]) {
      const { ctx, page } = await page5(browser, w, h);
      try {
        await start(page, { q: Q(''), seed: { pos: 9, money: 3000 }, seen: SEEN2, patch: blindPatch(v.k) });
        const U = await C(page, () => window.DipLabContent.v8.ui);
        const B = await C(page, () => JSON.parse(JSON.stringify(window.__lab.run.shop.blind)));
        await openNew(page);
        const n0 = (await tlog(page)).length;
        await tapBox(page, `.ec-drawer .ec-two [data-a=blind][data-w="${v.buy}"]`);
        await until(page, () => !window.DipLabEcon.debug().unw, null, 4000); await sleep(600);
        const P = B.packs[v.buy], tk = P.tag || null;
        const wt = await boughtTx(page, P.id, P.price, tk);
        const L = (await tlog(page)).slice(n0);
        const got = L.find(t => t.tx.startsWith(wt.s));
        const look = await C(page, s => { const e = [...document.querySelectorAll('.lb-toast')].find(x => x.textContent.startsWith(s)); if (!e) return null; const r = e.getBoundingClientRect();
          return { fit: r.left >= -0.5 && r.right <= innerWidth + 0.5 && e.scrollWidth <= e.clientWidth + 1 }; }, wt.s);
        const run = await C(page, id => ({ tag: (window.__lab.run.tag || {})[id] || null, bag: window.__lab.run.bag.includes(id) }), P.id);
        await opaque(page, '.lb-toast'); await shot5(page, 'unwrap-' + v.nm, w, h);
        const ok = !!got && L.some(t => t.tx === U.blindBack) && run.bag && (tk ? got.tx === wt.full && /(^| )v8got( |$)/.test(got.cls) && /(^| )long( |$)/.test(got.cls) && run.tag === tk && !!wt.line && wt.line.startsWith(U.tag[tk] + '：') : got.tx === wt.s && !run.tag) &&
          !!look && look.fit && !errs(page).length;
        record('U27', size, ok, `${tk ? U.tag[tk] + '那包' : '沒籤那包'}（第 ${v.buy + 1} 包）：吐司 ${J(L.map(t => t.tx))}（要「${wt.full}」、class ${got && got.cls}）、在畫面裡 ${look && look.fit}；包包 ${run.bag}、籤 ${run.tag}；${errTxt(page)}`);
      } catch (e) { record('U27', size, false, 'exception ' + e.stack); }
      await ctx.close();
    }
  }

  // ---------------- U28：戰利品收下帶籤那張（S4） ----------------
  if (want('U28')) {
    const { ctx, page } = await page5(browser, w, h);
    try {
      const sc = await toLoot(page);
      const U = await C(page, () => window.DipLabContent.v8.ui);
      await lootUp(page); await sleep(500);
      const rt = await rowTag(page);
      const under = await C(page, ti => { const t = document.querySelector(`.lt-c[data-k="${ti}"] .lt-tx`); return t ? t.textContent : null; }, rt.ti);
      const wt = await C(page, ([id, k]) => { const Ct = window.DipLabContent, E = window.DipLabEngine, c = Ct.cards[id], t = E.v8TagInfo(window.__lab.run, Ct, k, { plain: true }), U = Ct.v8.ui;   // v8.3 T2：通用效果句
        return { album: c ? c.album : '', line: t ? t.line : '', full: U.tagGot.replace('{album}', c ? c.album : '').replace('{line}', t ? t.line : '') }; }, [rt.tid, rt.k]);
      const n0 = (await tlog(page)).length;
      await jsClick(page, `.lt-c [data-pick="${rt.tid}"]`); await sleep(500);
      const L = (await tlog(page)).slice(n0), got = L.find(t => t.tx === wt.full);
      await opaque(page, '.lb-toast.v8got'); await shot5(page, 'loot-got', w, h);
      const look = await C(page, s => { const e = [...document.querySelectorAll('.lb-toast')].find(x => x.textContent === s); if (!e) return null; const r = e.getBoundingClientRect(); return { fit: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5 && e.scrollWidth <= e.clientWidth + 1 }; }, wt.full);
      const kept = await C(page, id => ({ tag: (window.__lab.run.tag || {})[id] || null, bag: window.__lab.run.bag.includes(id) }), rt.tid);
      // 換到來客畫面那句還在（.keep）；整段只有這一句講這張（不另外出一句「《…》進包包」）
      const night = await waitScreen(page, 'night', 8000);
      const stay = await C(page, s => [...document.querySelectorAll('.lb-toast')].some(x => x.textContent === s), wt.full);
      const L2 = (await tlog(page)).slice(n0), plain = '《' + wt.album + '》進背包';
      const ok = sc && !!rt.tid && !!got && /(^| )v8got( |$)/.test(got.cls) && /(^| )keep( |$)/.test(got.cls) && !!wt.line && under === wt.line && kept.bag && kept.tag === rt.k && !!look && look.fit &&
        L2.filter(t => t.tx.includes(plain)).length === 1 && night && stay && !errs(page).length;
      record('U28', size, ok, `戰利品列第 ${rt.ti} 張帶${U.tag[rt.k]}（星數下面「${under}」）→ 收下：吐司 ${J(L2.map(t => t.tx))}（要「${wt.full}」、只一句、class ${got && got.cls}）、在畫面裡 ${look && look.fit}；換到來客畫面還在 ${night && stay}；包包 ${kept.bag}、籤 ${kept.tag}；${errTxt(page)}`);
    } catch (e) { record('U28', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
  // ---------------- U28b：委託換籤（S4）：換成簽名、上一場翻過留下來的＝吐司的效果句是 signDone ----------------
  if (want('U28b')) {
    const { ctx, page } = await page5(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, seen: SEEN2 });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const A0 = await askV(page);
      // 這一件改成換簽名＋上一場留下來的翻面（v8SignState＝done）
      const cy = await C(page, () => { const r = window.__lab.run, Ct = window.DipLabContent, E = window.DipLabEngine; if (!r.ask) return null; r.ask.k = 'sign';
        for (const g of ['again', 'star', 'hit']) { r.encCarry = { give: g }; if (E.v8SignState(r, Ct) === 'done') return r.encCarry; } r.encCarry = null; return null; });
      const A = await askV(page);
      await C(page, b => { window.DipLabEcon.openBin(b); }, A.bin);
      await drawerReady(page); await sleep(600);
      const ti = await flipTo(page, A.id);
      await tapBox(page, '.ec-drawer .ec-one [data-a=buy]');
      // 買下之後抽屜擋連點 450 ms（econ LOCK_MS）：等過了再按
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askGot'); }, null, 4000); await sleep(700);
      await tapBox(page, '.ec-drawer [data-a=askGive]');
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askSwap'); }, null, 4000); await sleep(500);
      const pick = await C(page, () => { const b = [...document.querySelectorAll('.ec-drawer [data-a=apick]')].find(b => !b.disabled && !b.querySelector('.v8t')); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, id: b.dataset.cid || b.getAttribute('data-id') }; });
      const n0 = (await tlog(page)).length;
      if (pick) await page.touchscreen.tap(pick.x, pick.y);
      await until(page, () => window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state === 'done', null, 4000); await sleep(500);
      // v8.3 T2（MAIN 第四輪；NOTES-U7）：店裡的吐司一律通用效果句＝fx.sign（不看上一場翻過沒）；v8SignState 照樣是 done（長按唱片資訊才寫 signDone，U39 量）
      const wt = await C(page, id => { const Ct = window.DipLabContent, E = window.DipLabEngine, U = Ct.v8.ui, c = id && Ct.cards[id], t = E.v8TagInfo(window.__lab.run, Ct, 'sign', { plain: true });
        return { fx: t ? t.fx : '', sign: E.v8SignState(window.__lab.run, Ct), full: U.askDone.replace('{album}', c ? c.album : '').replace('{tag}', U.tag.sign).replace('{fx}', t ? t.fx : '').replace(/：。$/, '。') }; }, pick && pick.id);
      const L = (await tlog(page)).slice(n0), got = L.find(t => t.tx === wt.full);
      await opaque(page, '.lb-toast.v8got'); await shot5(page, 'ask-sign', w, h);
      const tg = await C(page, id => (window.__lab.run.tag || {})[id] || null, pick && pick.id);
      const ok = !!A0 && A0.state === 'open' && !!cy && ti >= 0 && !!pick && tg === 'sign' && wt.sign === 'done' && wt.fx === U.fx.sign && !!got && /(^| )v8got( |$)/.test(got.cls) &&
        !L.some(t => t.tx.includes(U.signDone) || t.tx.includes(U.signNone)) && !errs(page).length;
      record('U28b', size, ok, `委託 ${A0 && A0.name}《${A0 && A0.id}》改換簽名、上一場留下來的 ${J(cy)}；翻到第 ${ti} 張、買、交給老闆、點《${pick && pick.id}》→ 籤 ${tg}；吐司 ${J(L.map(t => t.tx))}（要「${wt.full}」＝通用效果句、v8SignState ${wt.sign}）；${errTxt(page)}`);
    } catch (e) { record('U28b', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U29：錢不夠；U29b 減少動態；U29c 舊存檔（一包、買過） ----------------
  if (want('U29')) {
    const { ctx, page } = await page5(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 500 }, seen: SEEN2 });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const bv = await C(page, () => window.DipLabEngine.blindView(window.__lab.run, window.DipLabContent));
      await openNew(page);
      const p = await pairLook(page), sc = await drawerFit(page);
      await shot5(page, 'poor', w, h);
      await tapBox(page, '.ec-drawer .ec-two [data-a=blind][data-w="0"]'); await sleep(500);
      const after = await C(page, () => { const r = window.__lab.run, B = r.shop && r.shop.blind; return { money: r.money, bought: B ? B.bought : null }; });
      const ok = !!bv && bv.why === 'noMoney' && pairOk(p, bv, U, false) && drawerOk(sc) && after.money === 500 && after.bought == null && !errs(page).length;
      record('U29', size, ok, `錢 $500（${bv && bv.why}）：${pairTx(p)}、兩顆灰 ${!!p && p.pcs.every(c => c.btDis)}、捲動 ${J(sc)}；點灰的那顆：錢 ${after.money}、bought ${after.bought}；${errTxt(page)}`);
    } catch (e) { record('U29', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
  if (want('U29b')) {
    const { ctx, page } = await page5(browser, w, h, { rm: true });
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 3000 }, seen: SEEN2, patch: blindPatch('mint') });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const B = await C(page, () => JSON.parse(JSON.stringify(window.__lab.run.shop.blind)));
      await openNew(page);
      const n0 = (await tlog(page)).length;
      await tapBox(page, '.ec-drawer .ec-two [data-a=blind][data-w="0"]'); await sleep(120);
      const m = await C(page, () => ({ unw: window.DipLabEcon.debug().unw, layer: !!document.querySelector('.ec-unw'), two: !!document.querySelector('.ec-drawer .ec-two'), chip: (document.querySelector('.ec-drawer .ec-one .v8t') || {}).textContent || null }));
      const L = (await tlog(page)).slice(n0);
      const wt = await boughtTx(page, B.packs[0].id, B.packs[0].price, 'mint');
      await opaque(page, '.lb-toast.v8got'); await shot5(page, 'rm-bought', w, h);
      const ok = !m.unw && !m.layer && !m.two && m.chip === U.tag.mint && L.some(t => t.tx === U.blindBack) && L.some(t => t.tx === wt.full) && !errs(page).length;
      record('U29b', size, ok, `減少動態：買第一包 0.12 秒：拆紙 ${m.unw}／那一層 ${m.layer}、還是兩包 ${m.two}、封面籤「${m.chip}」；吐司 ${J(L.map(t => t.tx))}（要「${wt.full}」）；${errTxt(page)}`);
    } catch (e) { record('U29b', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
  if (want('U29c')) {
    const { ctx, page } = await page5(browser, w, h);
    try {
      // 舊存檔（v8.1 一包的形狀）：{pos, id, price, tag, bought:true}＋那張已經在包包
      await start(page, { q: Q(''), seed: { pos: 9, money: 3000 }, seen: SEEN2, patch: `(run, s, Ct, E) => { const B = E.blindCur(run, Ct); if (!B) return; const id = B.packs[0].id; run.bag.push(id);
        if (!E.tagSet(run, Ct, id, 'first').ok) { run.tag = run.tag || {}; run.tag[id] = 'first'; } run.shop = run.shop || {}; run.shop.blind = { pos: run.pos, id, price: 1500, tag: 'first', bought: true }; }` });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const bv = await C(page, () => window.DipLabEngine.blindView(window.__lab.run, window.DipLabContent));
      const bs = await C(page, () => window.__lab.stage.blindState());
      await openNew(page);
      const d = await ecDbg(page), sc = await drawerFit(page);
      const look = await C(page, () => { const one = document.querySelector('.ec-drawer .ec-one'), g = one && one.querySelector('.v8t'); return { two: !!document.querySelector('.ec-drawer .ec-two'), pk: !!(one && one.querySelector('.ec-pk')), chip: g ? g.textContent : null, img: !!(one && one.querySelector('img')), buy: !!(one && one.querySelector('[data-a=blind]')) }; });
      await shot5(page, 'old-save', w, h);
      const ok = !!bv && bv.bought && bs === null && d.ids[0] === '#blind0' && d.ids[1] !== '#blind1' && !look.two && !look.pk && look.chip === U.tag.first && look.img && !look.buy && drawerOk(sc) && !errs(page).length;
      record('U29c', size, ok, `舊存檔一包買過：blindView bought ${bv && bv.bought}、舞台小包 ${J(bs)}；抽屜 ${J(d.ids.slice(0, 3))}：兩包並排 ${look.two}、牛皮紙 ${look.pk}、封面 ${look.img}、籤「${look.chip}」、還有買鈕 ${look.buy}、捲動 ${J(sc)}；${errTxt(page)}`);
    } catch (e) { record('U29c', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
}

// ===================================================================================== 第六部分（v8.2 畫面棒 U6：MAIN.md 第三輪 S1、S3、S5、S6；施工筆記 dev/v8/build/NOTES-U6.md；截圖 V8_SHOTS6，預設 scratchpad v8/u6/shots/e2e）
//   U30 S3（新的一趟從第 1 位走到第 8 位；&crowd=1&fast=1、存檔像新帳號：第一晚、櫃檯、新貨、熟客介紹、盲選、委託都沒看過；對決直接判贏、不買東西）：
//       每一位（來客畫面＋那一位之前的市集）「第一次」的話（第一晚教學、老闆盲選／委託那句、市集那句、上場那句、櫃檯／換王牌／流派鎖著／新貨吐司、熟客介紹、今天留的那張）≤1 則；
//       每則一趟最多一次；有盲選的第一位講的是盲選那句；第一次市集那一位講的是市集那句；總共講了 ≥4 則（順延不是吃掉）
//       v8.3 T3（NOTES-U8）：市集畫面自己一格（不佔來客畫面那一格）＝第一次市集那一位：市集畫面講市集那句、回到來客畫面講上場那句（每一格 ≤1 則）
//   U31 S5 第一次市集（第 5 位打完、?fast=1）：固定組那一格「店裡唱盤」換成唱片醫生（同一格）；畫面上有醫生、沒有店裡唱盤；進醫生：那一列＝引擎給的候選
//       （聽膩＋新到＋cur.mint；cur.mint ⊆ 上場五張＋聽膩＋新到），不多不少；醫生那句後面接「要上場的也能整新。」（矮螢幕那一行本來就收掉）；面板、整頁不捲；
//       ?v8 關（沒有快照）＝照舊店裡唱盤、沒有醫生
//   U32 S6（BUGS F）：新到那張已經近全新、這一趟壓滿、沒有聽膩的、錢 $9,000 → 進醫生：清潔墊預設那張＝cur.pick（不是新到那張）、三顆裡有亮的；按亮的那顆做得了；做完不停在三顆全灰那頁
//   U33 S1 委託：目標在那一箱不在第一格、也不在最後一格（引擎那一箱、抽屜那一列）；細條沒聽到哪一箱＝只有年代（bar0）；點細條三段＝試聽 ▶＋年代 → 哪一箱（細條當下換成 bar）→ 名字開頭，
//       每段只多講一樣（第一段沒有箱子、第二段才有）；靜音＝第一段 openMute（只有年代、沒有 ▶）；不捲動
//   U34 S3 同一位撞在一起（第 9 位：盲選、委託、櫃檯提示、新貨提示、今天留的那張都還沒講）：只講盲選那句，其他沒記成看過；?v8 關（沒有快照）＝照舊各講各的（櫃檯、新貨那兩則都出）
const SHOTS6 = process.env.V8_SHOTS6 || '/tmp/claude-0/s/913273823859/scratchpad/v8/u6/shots/e2e';
try { fs.mkdirSync(SHOTS6, { recursive: true }); } catch (_) {}
const shot6 = (page, name, w, h) => page.screenshot({ path: `${SHOTS6}/u6-${name}-${w}x${h}.png` }).catch(() => {});
// 頁面裡記每一則泡泡、吐司、教學泡泡（帶 run.pos 與畫面；同一個元素同一句只記一次）
const U6REC = () => {
  window.__f1 = []; const seen = new WeakMap();
  const ctx = () => { const L = window.__lab, r = L && L.run; return { pos: r ? r.pos : 0, scr: L && L.screen ? L.screen() : '', mk: !!(r && r.pending && r.pending.type === 'stall') }; };   // mk：市集／攤位畫面（v8.3 T3：自己一格）
  const look = () => {
    const push = (kind, el, tx) => { if (!tx || seen.get(el) === tx) return; seen.set(el, tx); window.__f1.push(Object.assign({ kind, tx }, ctx())); };
    document.querySelectorAll('.ds-say').forEach(e => push('say', e, e.textContent.trim()));
    document.querySelectorAll('.lb-toast').forEach(e => push('toast', e, e.textContent.trim()));
    const t = document.getElementById('tut'), b = t && t.querySelector('.tut-bub'); if (t && t.classList.contains('on') && b && !b.hidden) push('tut', b, b.textContent.trim());
  };
  setInterval(look, 100);
};
// 「第一次」那幾則的字（content 現在的字；流派鎖著那則只比 { 之前）
const f1Cat = page => C(page, () => {
  const Cn = window.DipLabContent, V = (Cn.v8 || {}).ui || {}, SL = Cn.shopLines || {}, TR = (Cn.trial || {}).ui || {}, cut = s => String(s || '').split('{')[0];
  return { night: (SL.nightIntro || []).slice(), mkHint: ((Cn.waveC || {}).ui || {}).mkHint, v8blind: V.ownerBlind, v8ask: V.ownerAsk, lineup: ((Cn.lineup || {}).ui || {}).first,
    counterSell: (Cn.shopUi || {}).bagSellHint, aceSwap: TR.aceHint, unlockHint: cut(TR.lockHint), lotHint: SL.lotHint, lotAll: SL.lotAll,
    crowdIntro: (Cn.crowdUi || {}).intro, expertIntro: (Cn.crowdUi || {}).expertIntro, dailyNew: SL.dailyNew };
});
const f1Key = (e, cat) => {
  if (e.scr !== 'night') return null;
  for (const k of Object.keys(cat)) { const t = cat[k]; if (Array.isArray(t) ? t.some(x => x && e.tx.includes(x.slice(0, 12))) : t && e.tx.includes(t.slice(0, 12))) return k; }
  return null;
};
// 每一位講了哪幾則：{ pos: [k…] }；v8.3 T3（NOTES-U8）：市集畫面自己一格＝鍵 'pos#mk'（o.mk＝分開算；沒給＝照舊整位一起算）
const f1Per = (ev, cat, o) => { const per = {}; for (const e of ev) { const k = f1Key(e, cat); if (!k) continue; const p = o && o.mk && e.mk ? e.pos + '#mk' : e.pos; const a = per[p] || (per[p] = []); if (!a.includes(k)) a.push(k); } return per; };

async function runSizeU6(browser, w, h) {
  const size = `${w}x${h}`;
  const { clearStall, lootReady } = await import('./e2e-lib.mjs');

  // ---------------- U30：新的一趟走到第 8 位，每一位第一次的話 ≤1 則 ----------------
  if (want('U30')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(U6REC);
      const q = Q('&crowd=1&fast=1', '20261211');
      await openTitle(page, q);
      await seedRun(page, { v7: '1', runNo: 1, ace: 'pearl', pos: 1, seedKey: '20261211', money: 1000, seen: { night: false } });
      await openTitle(page, q);
      await jsClick(page, '[data-a=cont]');
      await waitScreen(page, 'night', 20000);
      const cat = await f1Cat(page);
      const arr = {}, at = {}; let reached = 0, stuck = '';
      const t0 = Date.now();
      while (Date.now() - t0 < 240000) {
        const s = await C(page, () => {
          const L = window.__lab, r = L.run, q = s => document.querySelector(s), E = window.DipLabEngine, Cn = window.DipLabContent;
          const tut = !!(q('#tut') && q('#tut').classList.contains('on'));
          const B = r && E.blindView ? E.blindView(r, Cn) : null, A = r ? E.askView(r, Cn) : null, sv = L.save.seen || {};
          return { scr: L.screen(), pos: r ? r.pos : 0, over: !!(r && r.over), pend: r && r.pending ? r.pending.type : null, mode: r && r.pending ? r.pending.mode || null : null, first: !!(r && r.pending && r.pending.first),
            one: !!q('#panel > .lb-sheet.one [data-i]'), rel: !!q('.lb-sheet.relics [data-r]'), cx: !!q('.lb-sheet.cxcard'), lv: !!q('.lb-sheet.level [data-lv]'), nx: !!q('.lb-dq .nx.on'),
            menu: document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt').length, lu: !!q('.lb-sheet.lineup [data-a=luGo]'), apx: !!q('.lb-sheet.apxpick [data-a=ok]'),
            go: !!q('.lb-night [data-a=go]'), tut, ow: !!q('.ds-say.wait:not(.v8s)'), tx: !!q('.lb-toast.tapx:not(.out)'), reward: !!q('#panel .lb-sheet.reward'), sheet: (q('#panel > .lb-sheet') || {}).className || '',
            info: !!q('#cardInfoMask'), drawer: !!q('.ec-drawer'),
            quiet: !q('.ds-say:not(.chat):not(.v8s), .lb-toast:not(.out), .ds-say.chat.owner') && !tut,
            blind: !!(B && !B.bought && B.why !== 'notNow'), ask: !!(A && A.state === 'open' && A.live), seenBlind: !!sv.v8blind, seenAsk: !!sv.v8ask };
        });
        if (s.over || s.scr === 'end' || s.scr === 'title') { stuck = 'over ' + s.pos; break; }
        if (s.scr === 'night' && s.pos > 8 && !s.pend) { reached = s.pos; break; }
        stuck = J(s).slice(0, 300);
        if (s.info) { await jsClick(page, '#ciClose'); await sleep(300); continue; }
        if (s.drawer) { await jsClick(page, '.ec-drawer [data-a=close]'); await sleep(400); continue; }
        if (s.scr === 'duel') { await sleep(600); await C(page, () => window.__lab.forceWin()); await sleep(700); continue; }
        if (s.tut) { await sleep(500); const b = await box(page, '#tut .tut-bub'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(300); continue; }
        if (s.ow) { await sleep(500); const b = await box(page, '.ds-say.wait:not(.v8s)'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(250); continue; }
        if (s.tx) { await sleep(500); const b = await box(page, '.lb-toast.tapx:not(.out)'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(250); continue; }
        if (s.scr === 'reward' && s.reward) {
          await lootReady(page, 10000); await sleep(900);
          if (await page.$('.lb-sheet.reward [data-pick]')) await jsClick(page, '.lb-sheet.reward [data-pick]'); else if (await page.$('.lb-sheet.reward [data-a=skip]')) await jsClick(page, '.lb-sheet.reward [data-a=skip]');
          await sleep(600); continue;
        }
        if (s.one) { await jsClick(page, '#panel > .lb-sheet.one [data-i="0"]'); await sleep(400); continue; }
        if (s.rel) { await jsClick(page, '.lb-sheet.relics [data-r]'); await sleep(400); continue; }
        if (s.cx) { await jsClick(page, '.lb-sheet.cxcard .lb-btn[data-a=next]'); await sleep(400); continue; }
        if (s.lv) { await jsClick(page, '.lb-sheet.level [data-lv]'); await sleep(400); continue; }
        if (s.lu) { await sleep(500); await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(500); continue; }
        if (s.apx) { await jsClick(page, '.lb-sheet.apxpick [data-a=ok]'); await sleep(500); continue; }
        if (s.menu) { await jsClick(page, '.lb-dq .lb-dqopt[data-i="0"]'); await sleep(300); continue; }
        if (s.nx) { await jsClick(page, '.lb-dq'); await sleep(150); continue; }
        // 市集（第一次市集＝那一位之前）：看一下（≥2.5 秒、安靜 1 秒，最多 12 秒）再收攤
        if (s.scr === 'night' && s.pend === 'stall') {
          const k = 'm' + s.pos; if (!at[k]) { at[k] = Date.now(); arr[s.pos] = Object.assign(arr[s.pos] || {}, { mk: s.mode === 'market', mkFirst: s.first }); }
          if (!s.quiet) at[k + 'q'] = Date.now();
          const el = Date.now() - at[k];
          if (el > 12000 || (el > 2500 && Date.now() - (at[k + 'q'] || at[k]) > 1000)) { await clearStall(page, { keepLineup: true }); }
          else await sleep(250);
          continue;
        }
        // 來客畫面：看一下（≥3 秒、安靜 1.2 秒，最多 15 秒；老闆第一次那句〔不計時〕在不在都一樣）再按「下一位」
        if (s.scr === 'night' && s.go) {
          const k = 'n' + s.pos; if (!at[k]) { at[k] = Date.now(); arr[s.pos] = Object.assign(arr[s.pos] || {}, { blind: s.blind, ask: s.ask, seenBlind: s.seenBlind, seenAsk: s.seenAsk }); }
          if (!s.quiet) at[k + 'q'] = Date.now();
          const el = Date.now() - at[k];
          if (el > 15000 || (el > 3000 && Date.now() - (at[k + 'q'] || at[k]) > 1200)) { if (s.pos === 2 || s.pos === 6) await shot6(page, 'walk-p' + s.pos, w, h); await jsClick(page, '.lb-night [data-a=go]'); await sleep(800); }
          else await sleep(250);
          continue;
        }
        if (/float/.test(s.sheet)) { const c = await page.$('#panel > .lb-sheet.float [data-a=close]'); if (c) { await jsClick(page, '#panel > .lb-sheet.float [data-a=close]'); await sleep(400); continue; } }
        await sleep(250);
      }
      const ev = await C(page, () => window.__f1.slice());
      // v8.3 T3（NOTES-U8）：市集畫面自己一格（'pos#mk'）；每一格 ≤1 則
      const per = f1Per(ev, cat, { mk: true }), ps = Object.keys(per).sort((a, b) => parseFloat(a) - parseFloat(b) || a.length - b.length);
      const over = ps.filter(p => per[p].length > 1), said = ps.flatMap(p => per[p]);
      const once = new Set(said).size === said.length;
      const mkPos = Object.keys(arr).map(Number).sort((a, b) => a - b).find(p => arr[p].mk && arr[p].mkFirst);
      const blPos = Object.keys(arr).map(Number).sort((a, b) => a - b).find(p => p > 1 && arr[p].blind && !arr[p].seenBlind && p !== mkPos);
      const mkOk = mkPos != null && J(per[mkPos + '#mk']) === J(['mkHint']) && J(per[mkPos]) === J(['lineup']);   // T3：市集畫面講市集那句、回到來客畫面講上場那句
      const blOk = blPos != null && J(per[blPos]) === J(['v8blind']);
      const ok = reached > 8 && !over.length && once && said.length >= 4 && mkOk && blOk && !errs(page).length;
      record('U30', size, ok, `走到第 ${reached} 位${reached ? '' : '（停在 ' + stuck + '）'}；每一位第一次的話 ${J(ps.map(p => p + ':' + per[p].join('+')))}（超過一則 ${J(over)}；每則一次 ${once}；共 ${said.length} 則）；` +
        `第一次市集在第 ${mkPos} 位：市集畫面「${(per[mkPos + '#mk'] || []).join('+')}」、來客畫面「${(per[mkPos] || []).join('+')}」；有盲選的第一位＝第 ${blPos} 位講「${(per[blPos] || []).join('+')}」；各位擺了什麼 ${J(arr)}；${errTxt(page)}`);
    } catch (e) { record('U30', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U31：第一次市集有唱片醫生、候選那一列、醫生那句接半句 ----------------
  if (want('U31')) {
    const firstMk = async (page, prep) => {
      const out = await C(page, prep => {
        const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent;
        E.jumpTo(r, Cn, 6); E.stallSession(r, Cn);
        const ids = r.bag.filter(id => !(E.tagAce && E.tagAce(r, Cn, id)));
        if (prep) { r.wear = {}; r.tag = {}; r.wear[ids[0]] = { g: 2, n: 1 }; r.lineupFresh = [ids[1]]; }
        const p = r.pending, F = (((Cn.waveC || {}).stall || {}).fair || {}).first || [];
        window.__lab.money(9000); window.__lab.go('night');
        return { first: !!(p && p.first), mode: p && p.mode, tiles: p && p.tiles ? p.tiles.filter(k => !(p.free || []).includes(k)) : null, free: (p && p.free || []).slice(), F: F.slice(), v8: !!r.v8, ids };   // tiles＝要錢的那幾格（免費的錄音室另外）
      }, !!prep);
      await until(page, () => { const s = window.DipLabStalls.state(); return !!s && s.mode === 'market' && s.phase === 'grid' && !!document.querySelector('.st-mk .st-mgrid') && !document.querySelector('.lb-sheet.stall'); }, null, 10000);
      await settle4(page, '.st-mk .st-mgrid'); await sleep(300);
      out.dom = await C(page, () => [...document.querySelectorAll('.st-mk .st-mt[data-k]')].map(e => e.getAttribute('data-k')));
      return out;
    };
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(U4_Q), seed: { pos: 5, money: 9000 } });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const m = await firstMk(page, true);
      await shot6(page, 'mk-first', w, h);
      const hi = m.F.indexOf('home');
      const tileOk = m.first && m.mode === 'market' && m.v8 && hi >= 0 && !!m.tiles && m.tiles.length === m.F.length && m.tiles[hi] === 'doctor' && !m.tiles.includes('home') && m.tiles.filter((k, i) => i !== hi).every((k, i) => k === m.F.filter((x, j) => j !== hi)[i]) &&
        m.dom.includes('doctor') && !m.dom.includes('home');
      const ent = await docEnter(page);
      const s0 = await docSt(page), L0 = await docLay(page);
      const eng = await C(page, () => {
        const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent, cur = r.pending.cur;
        return { lu: E.v8DocLineup(r, Cn), fresh0: (r.lineupFresh || []).slice(), worn: (cur.worn || []).slice(), fresh: (cur.fresh || []).slice(), mint: (cur.mint || []).slice(), left: (cur.mintN | 0) < (cur.mintMax | 0),
          bag: r.bag.filter(id => !E.tagAce(r, Cn, id)).length, line: (((Cn.waveC || {}).fairLines) || {}).doctor || '' };
      });
      const hd = await C(page, () => { const e = document.querySelector('.lb-sheet.stall.st-k-doctor .st-mq'), sh = document.querySelector('.lb-sheet.stall.st-k-doctor'); if (!e) return null;
        const r = e.getBoundingClientRect(), b = sh.getBoundingClientRect(); return { tx: e.textContent, show: getComputedStyle(e).display !== 'none', inSh: r.left >= b.left - 0.5 && r.right <= b.right + 0.5 && r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5 }; });
      await shot6(page, 'doc-first', w, h);
      const cand = [...new Set([].concat(eng.worn, eng.fresh, eng.left ? eng.mint : []))], rowIds = s0.row.map(x => x.id);
      const rowOk = rowIds.length === cand.length && cand.every(id => rowIds.includes(id));
      const mintOk = eng.mint.every(id => eng.lu.includes(id) || eng.worn.includes(id) || eng.fresh0.includes(id)) && eng.mint.length < eng.bag;
      const lineWant = '「' + eng.line + U.docLine + '」';
      const lineOk = !!hd && hd.tx === lineWant && (!hd.show || hd.inSh);
      // ?v8 關（沒有快照的一趟）：照舊店裡唱盤
      const p2 = await page8(browser, w, h);
      let off = null;
      try { await start(p2.page, { q: Q(U4_Q), seed: { pos: 5, money: 9000 }, v8off: true }); off = await firstMk(p2.page, false); await shot6(p2.page, 'mk-first-v8off', w, h); }
      catch (e) { off = { err: String(e) }; }
      await p2.ctx.close();
      const offOk = !!off && !off.v8 && off.first && !!off.tiles && J(off.tiles) === J(off.F) && off.dom.includes('home') && !off.dom.includes('doctor');
      const ok = tileOk && ent && rowOk && mintOk && lineOk && layOk(L0) && offOk && !errs(page).length;
      record('U31', size, ok, `第一次市集 ${m.first}：固定組 ${J(m.F)} → 引擎 ${J(m.tiles)}、畫面 ${J(m.dom)}（醫生在店裡唱盤那一格 ${tileOk}）；進醫生 ${ent}：一列 ${J(rowIds.length)} 張＝候選 ${cand.length} 張 ${rowOk}` +
        `（聽膩 ${eng.worn.length}、新到 ${eng.fresh.length}、能整新 ${eng.mint.length}／包包 ${eng.bag}；都在上場五張＋聽膩＋新到裡 ${mintOk}）；那句「${hd && hd.tx}」${hd && hd.show ? '看得到、在面板裡 ' + hd.inSh : '（矮螢幕收掉）'}（${lineOk}）；` +
        `版面 ${layTx(L0)}；v8 關：${J(off && off.tiles)}、畫面 ${J(off && off.dom)}（${offOk}）；${errTxt(page)}`);
    } catch (e) { record('U31', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U32：BUGS F 預設那張有一顆亮的 ----------------
  if (want('U32')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(U4_Q), seed: { pos: 9, money: 9000 } });
      const m0 = await docMarket(page, { after: 20, prep: (r, Cn, E, ids) => { const D = E.fairCfg(Cn).doctor || {}, fr = ids.find(id => !E.plusOf(r, id)) || ids[1];
        r.lineupFresh = [fr]; E.tagSet(r, Cn, fr, 'mint'); r.pressN = D.pressMax | 0; return { fr, pm: D.pressMax | 0 }; } });
      const fr = m0.x && m0.x.fr;
      const ent = await docEnter(page);
      const s0 = await docSt(page), L0 = await docLay(page);
      const g = await C(page, () => { const r = window.__lab.run, cur = r.pending.cur, c = cur && cur.pick ? window.DipLabContent.cards[cur.pick] : null; return { pick: cur && cur.pick, al: c ? c.album : '', can: window.DipLabEngine.doctorCan(r, cur), pressLeft: cur && cur.pressLeft }; });
      await shot6(page, 'doc-bugsf', w, h);
      const lit = ['wash', 'press', 'mint'].filter(k => s0[k] && !s0[k].dis);
      const pickOk = !!g.pick && g.pick !== fr && s0.cur && s0.cur.fresh.includes(fr) && s0.cur.worn.length === 0 && g.pressLeft === 0 && !!s0.mat && s0.mat.al === g.al;
      const litOk = s0.three && lit.length >= 1;
      // 按亮的那顆（這個情境＝整新）：做得了；做完不停在三顆全灰那頁（還有事做＝有亮的；沒事做＝自動收攤，停住那頁只剩「回攤位」）
      let s1 = null, done = false;
      if (lit.length) {
        await docTap(page, `[data-a=${lit[0]}]`);
        done = await until(page, ([k, id]) => k === 'mint' ? (window.__lab.run.tag || {})[id] === 'mint' : true, [lit[0], g.pick], 4000);
        await sleep(500);
        s1 = await docSt(page);
      }
      const lit1 = s1 ? ['wash', 'press', 'mint'].filter(k => s1[k] && !s1[k].dis) : [];
      const afterOk = !!s1 && done && !(s1.three && !lit1.length);
      const ok = ent && !!fr && g.can && pickOk && litOk && afterOk && layOk(L0) && !errs(page).length;
      record('U32', size, ok, `新到那張《${fr}》近全新、壓滿（還能壓 ${g.pressLeft}）、沒有聽膩的：進醫生 ${ent}；清潔墊預設＝${g.pick}（不是新到那張 ${g.pick !== fr}；墊上「${s0.mat && s0.mat.al}」）；` +
        `三顆亮的 ${J(lit)}（${litOk}）；按「${lit[0]}」做得了 ${done}；做完 ${s1 ? (s1.three ? '三顆、亮的 ' + J(lit1) : '不是三顆那頁（' + s1.phase + (s1.hold ? '、收攤停住' : '') + '）') : '—'}（${afterOk}）；版面 ${layTx(L0)}；${errTxt(page)}`);
    } catch (e) { record('U32', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U33：委託目標不在最後一格、三段由寬到窄 ----------------
  if (want('U33')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1200, patch: (run, s) => { s.settings.sound = true; } });
      const A = await askV(page), L = A.lines;
      const sl = await C(page, A => { const B = ((window.__lab.run.shop || {}).bins || {})[A.bin] || []; return { i: B.indexOf(A.id), n: B.length }; }, A);
      const barTx = () => C(page, () => { const b = document.querySelector('.v8ask'); return b ? { tx: (b.querySelector('.tx') || b).textContent, aria: b.getAttribute('aria-label') || '' } : null; });
      const popTx = () => C(page, () => { const e = document.querySelector('.v8pop'); return e ? { tx: (e.querySelector('.tx') || {}).textContent || '', pl: !!e.querySelector('.pl'), nx: (e.querySelector('.nx') || {}).textContent || '' } : null; });
      const b0 = await barTx();
      await tapBox(page, '.v8ask'); await sleep(350);
      const p1 = await popTx(), sc1 = await noScroll(page);
      await opaque(page, '.v8pop'); await shot6(page, 'ask-pop1', w, h);
      await tapBox(page, '.v8pop', 12, 8); await sleep(350);
      const p2 = await popTx(), b2 = await barTx();
      await shot6(page, 'ask-pop2', w, h);
      await tapBox(page, '.v8pop', 12, 8); await sleep(350);
      const p3 = await popTx(), b1 = await barTx();   // v8.6 Y3（NOTES-U11b）：細條換成有箱子那句的時機＝第三段（原本第二段）
      await shot6(page, 'ask-pop3', w, h);
      await tapBox(page, '.v8pop', 12, 8); await sleep(350);
      const p4 = await popTx();
      // 抽屜那一列：目標不在第一格、也不在最後一格
      await tapHot(page, `h => h.id === 'bin:${A.bin}'`);
      await drawerReady(page); await sleep(500);
      const d = await ecDbg(page), di = (d.ids || []).indexOf(A.id), dn = (d.ids || []).length;
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer') && window.__lab.screen() === 'night', null, 5000); await sleep(600);
      // 靜音：第一段只講年代（openMute，沒有 ▶）
      await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.settings.sound = false; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); });
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(1200);
      await tapBox(page, '.v8ask'); await sleep(350);
      const m1 = await popTx(), bm = await barTx();
      await shot6(page, 'ask-mute', w, h);
      const ini = '「' + A.ini + '」';
      const slotOk = sl.n >= 3 && sl.i >= 1 && sl.i <= sl.n - 2 && dn >= 3 && di >= 1 && di <= dn - 2;
      const barOk = !!b0 && b0.tx === L.bar0 && b0.tx.includes(A.dec) && !b0.tx.includes(A.binZh) && !!b2 && b2.tx === L.bar0 && !!b1 && b1.tx === L.bar && b1.tx.includes(A.binZh) && b1.aria.includes(L.bar) && !!bm && bm.tx === L.bar;
      const segOk = !!p1 && p1.tx === L.open && p1.pl && p1.tx.includes(A.dec) && !p1.tx.includes(A.binZh) && !p1.tx.includes(ini) && p1.nx.includes(L.more) &&
        !!p2 && p2.tx === L.hint && !p2.pl && p2.tx.includes(A.binZh) && !p2.tx.includes(ini) && p2.nx.includes(L.more) &&
        !!p3 && p3.tx === L.ini && p3.tx.includes(ini) && !p3.nx.includes(L.more) && !p4;
      const muteOk = !!m1 && m1.tx === L.openMute && !m1.pl && m1.tx.includes(A.dec) && !m1.tx.includes(A.binZh);
      const ok = slotOk && barOk && segOk && muteOk && scrollOk(sc1) && !errs(page).length;
      record('U33', size, ok, `${A.name} 找《${A.id}》：${A.binZh}那箱第 ${sl.i + 1}／${sl.n} 格、抽屜第 ${di + 1}／${dn} 格（不在頭尾 ${slotOk}）；細條「${b0 && b0.tx}」→ 第二段照舊「${b2 && b2.tx}」→ 第三段換成「${b1 && b1.tx}」（${barOk}）；` +
        `三段「${p1 && p1.tx}」▶ ${p1 && p1.pl}［${p1 && p1.nx}］→「${p2 && p2.tx}」［${p2 && p2.nx}］→「${p3 && p3.tx}」→ 收 ${!p4}（${segOk}）；靜音第一段「${m1 && m1.tx}」▶ ${m1 && m1.pl}（${muteOk}）；捲動 ${J(sc1)}；${errTxt(page)}`);
    } catch (e) { record('U33', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U34：同一位撞在一起＝只講一則（v8 關＝照舊） ----------------
  if (want('U34')) {
    const runOne = async off => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(U6REC);
        await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, seen: { counterSell: false, lotHint: false }, v8off: off, wait: 300,
          patch: (run, s, Cn) => { const ex = Object.keys(Cn.cards).filter(id => !Cn.cards[id].tier && !Cn.cards[id].pool && run.bag.indexOf(id) < 0).slice(40, 60); while (run.bag.length < 12 && ex.length) run.bag.push(ex.shift()); } });
        const cat = await f1Cat(page);
        const t0 = Date.now();
        while (Date.now() - t0 < 12000) {
          const ow = await box(page, '.ds-say.wait:not(.v8s)'); if (ow) { await sleep(800); await page.touchscreen.tap(ow.cx, ow.cy); }
          await sleep(300);
        }
        if (!off) { await opaque(page, '.ds-say.v8s', 500); await shot6(page, 'f1-pos9', w, h); }
        const ev = await C(page, () => window.__f1.slice()), sv = await saveV8(page), v8 = await C(page, () => !!window.__lab.run.v8);
        const per = f1Per(ev, cat), said = Object.values(per).flat();
        return { said, sv: sv.seen, v8, err: errs(page).length, et: errTxt(page) };
      } catch (e) { return { ex: e.stack }; } finally { await ctx.close(); }
    };
    const on = await runOne(false), off = await runOne(true);
    const onOk = !on.ex && on.v8 && J(on.said) === J(['v8blind']) && on.sv.v8blind && !on.sv.v8ask && !on.sv.counterSell && !on.sv.lotHint && !on.err;
    const offOk = !off.ex && !off.v8 && off.said.includes('counterSell') && off.said.includes('lotHint') && !off.said.includes('v8blind') && off.sv.counterSell && off.sv.lotHint && !off.err;
    record('U34', size, onOk && offOk, `v8 開（第 9 位五件都還沒講）：講了 ${J(on.said)}（盲選記成看過 ${on.sv && on.sv.v8blind}；委託 ${on.sv && on.sv.v8ask}、櫃檯 ${on.sv && on.sv.counterSell}、新貨 ${on.sv && on.sv.lotHint} 沒記）${on.ex ? ' 例外 ' + on.ex : ''}；` +
      `v8 關：講了 ${J(off.said)}（櫃檯 ${off.sv && off.sv.counterSell}、新貨 ${off.sv && off.sv.lotHint}）${off.ex ? ' 例外 ' + off.ex : ''}；${on.et || ''}／${off.et || ''}`);
  }
}

// ===================================================================================== 第七部分（v8.3 畫面棒 U7：MAIN.md 第四輪 T2、T5、T6；施工筆記 dev/v8/build/NOTES-U7.md；截圖 V8_SHOTS7，預設 scratchpad v8/u7/shots/e2e）
//   U35 T2 盲選拆到簽名（上一場王牌翻過、v8SignState＝done）：拆開的吐司＝「《專輯》進包包，−$1,500・簽名：剋中直接讓王牌翻面。」（通用效果句；不接 signDone／signNone）、class long v8got；
//       拆紙中按 Esc 關抽屜（rev3 B1 那條路）也一樣
//   U36 T2 委託換到簽名：上一場沒翻（on）、翻過（done）兩種，換好的吐司都＝askDone 接 fx.sign（不接 signDone）；翻過那種＝包包點那張的唱片資訊照實寫 signDone
//   U37 T5 帶委託那位第一次被點（冷知識保證段還沒講）：真點熟客 → 第一句就是委託第一段（▶ 目標、沒舉東西）→ 提示 → 名字開頭（後面還有 ▼）→ 去點那一箱（聊天收了）＝保證段沒講到：
//       存檔沒記成講過、也還沒認識他；再點他（v8.4 V1：委託講過了）＝只講保證段（第一泡 hello、從第一泡就舉著冷知識那張、有 quote 泡、沒有委託那幾句）→ 記成講過、認識他；
//       第三次點＝只有委託三段（最後一段沒有 ▼）
//   U38 T6 委託那一箱：目標＋兩張像的（一張同年代不同開頭〔dec／near〕、一張同開頭不同年代〔ini〕；年代、開頭照卡的資料核）都在那一箱、三張都不在頭尾（引擎那一箱、抽屜那一列同順序）；
//       抽屜 6 格縮圖都在抽屜裡、不捲、整頁不捲；買像的那張＝普通貨（進包包、扣原價、吐司「進包包」、不跳交件確認、委託照樣開著）；之後目標照樣在抽屜、買目標＝交件確認（askGot）
//   U39 T2 長按唱片資訊照實：戰利品列帶簽名那張（保底那張改簽名、上一場翻過）星數下面那一行＝通用效果句、點封面的唱片資訊＝signDone；王牌不會翻面（encore 關）＝signNone；
//       收下的吐司＝tagGot 接通用效果句；來客畫面包包點那張＝signDone
const SHOTS7 = process.env.V8_SHOTS7 || '/tmp/claude-0/s/913273823859/scratchpad/v8/u7/shots/e2e';
try { fs.mkdirSync(SHOTS7, { recursive: true }); } catch (_) {}
const shot7 = (page, name, w, h) => page.screenshot({ path: `${SHOTS7}/u7-${name}-${w}x${h}.png` }).catch(() => {});
// 上一場留下來的翻面（run.encCarry）：試到 v8SignState＝done 為止（字串，給 start 的 patch 接在後面）
const CARRY = `for (const g of ['again', 'star', 'hit']) { run.encCarry = { give: g }; if (E.v8SignState(run, Ct) === 'done') break; } if (E.v8SignState(run, Ct) !== 'done') run.encCarry = null;`;
const signState = page => C(page, () => window.DipLabEngine.v8SignState(window.__lab.run, window.DipLabContent));
// 熟客聊天一泡一泡記下來（API 換下一句）：到最後一泡（沒有 ▼）或 n 泡為止
async function chatSeq(page, n = 16) {
  const seq = [];
  for (let g = 0; g < n; g++) {
    const s = await C(page, () => window.__lab.crowd.talk()); if (!s || !s.text) break;
    seq.push({ i: s.i, cat: s.cat, text: s.text, quote: !!s.quote, hold: s.hold || null, play: s.play || null, more: !!s.more });
    if (!s.more) break;
    await C(page, () => window.__lab.crowd.next()); await sleep(150);
  }
  return seq;
}
const talkNow = page => until(page, () => { const s = window.__lab.crowd.talk(); return !!(s && s.text && !s.pending); }, null, 8000);
const tvMet = (page, who) => C(page, who => { const r = window.__lab.crowd.regulars() || {}; return { first: !!(r.tv && r.tv.first), said: (r.tv && r.tv.said) || [], met: !!(r.met && r.met[who]) }; }, who);

async function runSizeU7(browser, w, h) {
  const size = `${w}x${h}`;

  // ---------------- U35：盲選拆到簽名＝通用效果句（上一場王牌翻過也一樣；拆紙中 Esc 關抽屜也一樣） ----------------
  if (want('U35')) {
    for (const v of [{ esc: false, nm: 'open' }, { esc: true, nm: 'esc' }]) {
      const { ctx, page } = await page5(browser, w, h);
      try {
        await start(page, { q: Q(''), seed: { pos: 9, money: 3000 }, seen: SEEN2, patch: `(run, s, Ct, E) => { (${blindPatch('sign')})(run, s, Ct, E); ${CARRY} }` });
        const U = await C(page, () => window.DipLabContent.v8.ui), SL = await signLines(page), st = await signState(page);
        const B = await C(page, () => JSON.parse(JSON.stringify(window.__lab.run.shop.blind)));
        await openNew(page);
        const n0 = (await tlog(page)).length;
        await tapBox(page, '.ec-drawer .ec-two [data-a=blind][data-w="0"]');
        let unw = null;
        if (v.esc) { await sleep(200); unw = !!(await ecDbg(page)).unw; await page.keyboard.press('Escape'); await until(page, () => !document.querySelector('.ec-drawer'), null, 4000); }
        else await until(page, () => !window.DipLabEcon.debug().unw, null, 4000);
        await sleep(600);
        const P = B.packs[0], wt = await boughtTx(page, P.id, P.price, 'sign');
        const L = (await tlog(page)).slice(n0), got = L.find(t => t.tx.startsWith(wt.s));
        const run = await C(page, id => ({ tag: (window.__lab.run.tag || {})[id] || null, bag: window.__lab.run.bag.includes(id) }), P.id);
        await opaque(page, '.lb-toast.v8got'); await shot7(page, 'blind-sign-' + v.nm, w, h);
        const look = await C(page, s => { const e = [...document.querySelectorAll('.lb-toast')].find(x => x.textContent.startsWith(s)); if (!e) return null; const r = e.getBoundingClientRect();
          return { fit: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5 && e.scrollWidth <= e.clientWidth + 1 }; }, wt.s);
        const ok = st === 'done' && P.tag === 'sign' && !!got && got.tx === wt.full && wt.line === SL.on && /(^| )v8got( |$)/.test(got.cls) && /(^| )long( |$)/.test(got.cls) &&
          !L.some(t => t.tx.includes(U.signDone) || t.tx.includes(U.signNone)) && run.bag && run.tag === 'sign' && (!v.esc || unw) && !!look && look.fit && !errs(page).length;
        record('U35', size, ok, `${v.esc ? '拆紙中按 Esc 關抽屜（拆紙中 ' + unw + '）' : '拆完'}：v8SignState ${st}；吐司 ${J(L.map(t => t.tx))}（要「${wt.full}」＝通用效果句、class ${got && got.cls}、在畫面裡 ${look && look.fit}）；包包 ${run.bag}、籤 ${run.tag}；${errTxt(page)}`);
      } catch (e) { record('U35', size, false, 'exception ' + e.stack); }
      await ctx.close();
    }
  }

  // ---------------- U36：委託換到簽名＝通用效果句（上一場王牌翻過也一樣）；包包裡那張的唱片資訊照實 ----------------
  if (want('U36')) {
    for (const v of [{ carry: false, nm: 'on' }, { carry: true, nm: 'done' }]) {
      const { ctx, page } = await page5(browser, w, h);
      try {
        await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, seen: SEEN2, patch: `(run, s, Ct, E) => { if (run.ask) run.ask.k = 'sign'; ${v.carry ? CARRY : 'run.encCarry = null;'} }` });
        const U = await C(page, () => window.DipLabContent.v8.ui), SL = await signLines(page), st = await signState(page);
        const A = await askV(page);
        await C(page, b => { window.DipLabEcon.openBin(b); }, A.bin);
        await drawerReady(page); await sleep(600);
        const ti = await flipTo(page, A.id);
        await tapBox(page, '.ec-drawer .ec-one [data-a=buy]');
        await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askGot'); }, null, 4000); await sleep(700);
        await tapBox(page, '.ec-drawer [data-a=askGive]');
        await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askSwap'); }, null, 4000); await sleep(500);
        const pick = await C(page, () => { const b = [...document.querySelectorAll('.ec-drawer [data-a=apick]')].find(b => !b.disabled && !b.querySelector('.v8t')); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, id: b.dataset.cid || b.getAttribute('data-id') }; });
        const n0 = (await tlog(page)).length;
        if (pick) await page.touchscreen.tap(pick.x, pick.y);
        await until(page, () => window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state === 'done', null, 4000); await sleep(500);
        const album = await C(page, id => { const c = id && window.DipLabContent.cards[id]; return c ? c.album : ''; }, pick && pick.id);
        const want1 = U.askDone.replace('{album}', album).replace('{tag}', U.tag.sign).replace('{fx}', U.fx.sign).replace(/：。$/, '。');
        const L = (await tlog(page)).slice(n0), got = L.find(t => t.tx === want1);
        await opaque(page, '.lb-toast.v8got'); await shot7(page, 'ask-sign-' + v.nm, w, h);
        const tg = await C(page, id => (window.__lab.run.tag || {})[id] || null, pick && pick.id);
        // 包包點那張（唱片資訊）＝照實（翻過＝signDone；沒翻＝fx.sign）
        await tapBox(page, '.ec-drawer [data-a=close]');
        await until(page, () => !document.querySelector('.ec-drawer') && window.__lab.screen() === 'night', null, 5000); await sleep(700);
        await jsClick(page, '.lb-bagline [data-a=bag]');
        await page.waitForSelector('.lb-sheet.float.bag', { timeout: 5000 }).catch(() => {}); await sleep(700);
        const inB = await C(page, id => !!document.querySelector(`.lb-sheet.float.bag .lb-ct[data-cid="${id}"] .lb-cv`), pick && pick.id);
        let info = null;
        if (inB) { await C(page, id => { const e = document.querySelector(`.lb-sheet.float.bag .lb-ct[data-cid="${id}"]`); if (e) e.scrollIntoView({ block: 'center' }); }, pick.id); await sleep(300);
          await jsClick(page, `.lb-sheet.float.bag .lb-ct[data-cid="${pick.id}"] .lb-cv`); const o = await infoOpen(page); await sleep(350); info = o ? await infoLine(page) : null; if (v.carry) await shot7(page, 'ask-sign-info-' + v.nm, w, h); await closeInfo(page); }
        const wantInfo = v.carry ? SL.done : SL.on;
        const ok = st === (v.carry ? 'done' : 'on') && A.k === 'sign' && ti >= 0 && !!pick && tg === 'sign' && !!got && /(^| )v8got( |$)/.test(got.cls) && !L.some(t => t.tx.includes(U.signDone) || t.tx.includes(U.signNone)) &&
          !!info && info.tx === wantInfo && !errs(page).length;
        record('U36', size, ok, `${A.name}找《${A.id}》改換簽名、v8SignState ${st}；翻到第 ${ti} 張、買、交、點《${pick && pick.id}》→ 籤 ${tg}；吐司 ${J(L.map(t => t.tx))}（要「${want1}」＝通用效果句）；` +
          `包包點那張的唱片資訊「${info && info.tx}」（要「${wantInfo}」）；${errTxt(page)}`);
      } catch (e) { record('U36', size, false, 'exception ' + e.stack); }
      await ctx.close();
    }
  }

  // ---------------- U37：點「！」熟客第一句就是委託第一段；保證段接在後面（沒講到＝不算講過） ----------------
  if (want('U37')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: (run, s) => { s.settings.sound = true; } });
      const A = await askV(page), L = A.lines;
      const tv0 = await tvMet(page, A.who);
      const reg = await waitRegular(page, A.who);
      await sleep(1000);
      const mk = await C(page, () => document.querySelectorAll('.cw-askmk').length);
      // 第一次真點他：第一句＝委託第一段
      const p1 = await tapHot(page, `h => h.action === 'talk:${A.who}'`);
      await talkNow(page);
      const a1 = await C(page, () => window.__lab.crowd.talk());
      await opaque(page, '.ds-say.chat'); await shot7(page, 'ask-first', w, h);
      await tapBox(page, '.ds-say.chat', 10, 8);
      await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.hint, 4000);
      await tapBox(page, '.ds-say.chat', 10, 8);
      await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.ini, 4000); await sleep(300);
      const a3 = await C(page, () => window.__lab.crowd.talk());
      const nx3 = await C(page, () => { const e = document.querySelector('.ds-say.chat .nx'); return e ? e.textContent : null; });
      await shot7(page, 'ask-ini-more', w, h);
      // 聽完三段直接去點那一箱（聊天收了）＝保證段沒講到
      const bh = await tapHot(page, `h => h.id === 'bin:${A.bin}'`);
      await drawerReady(page); await sleep(400);
      const tv1 = await tvMet(page, A.who), talk1 = await C(page, () => window.__lab.crowd.talk());
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer') && window.__lab.screen() === 'night', null, 5000); await sleep(900);
      // 再點他（v8.4 V1：委託講過了＝只講保證段，不再接委託三段）
      await tapHot(page, `h => h.action === 'talk:${A.who}'`);
      await talkNow(page);
      const seq = await chatSeq(page, 16);
      const tv2 = await tvMet(page, A.who);
      await C(page, () => window.__lab.crowd.next()); await sleep(400);
      // 第三次點他：只有委託三段（最後一段沒有 ▼）
      await tapHot(page, `h => h.action === 'talk:${A.who}'`);
      await talkNow(page);
      const seq3 = await chatSeq(page, 6);
      await C(page, () => window.__lab.crowd.close()); await sleep(300);
      const lift = seq[0] && seq[0].hold, askTx = [L.open, L.openMute, L.hint, L.ini];
      const firstOk = !!p1 && !!a1 && a1.text === L.open && a1.play === A.id && !a1.hold && a1.wait && !!a3 && a3.text === L.ini && a3.more && !a3.hold && nx3 != null;
      const undoOk = !!bh && !tv0.first && !tv0.met && !tv1.first && !tv1.met && J(tv1.said) === J(tv0.said) && !talk1;
      const seqOk = seq.length >= 2 && ['hello', 'trivia'].includes(seq[0].cat) && !seq.some(x => askTx.includes(x.text) || x.play) &&
        !!lift && seq.some(x => x.quote) && seq.every(x => x.hold === lift) && tv2.first && tv2.met;
      const thirdOk = seq3.length === 3 && seq3[0].text === L.open && seq3[2].text === L.ini && !seq3[2].more;
      const ok = !!reg && mk === 1 && firstOk && undoOk && seqOk && thirdOk && !errs(page).length;
      record('U37', size, ok, `${A.name}（頭上「！」${mk}）真點他：第一句「${a1 && a1.text}」（▶ ${a1 && a1.play}、舉著 ${a1 && a1.hold}）→ … →「${a3 && a3.text}」（還有 ▼ ${a3 && a3.more}「${nx3}」）；` +
        `直接點${A.binZh}那箱：聊天收了 ${!talk1}、保證段記成講過 ${tv1.first}／認識他 ${tv1.met}（點之前 ${tv0.first}／${tv0.met}）；` +
        `再點他（只講保證段）：${J(seq.map(x => (x.quote ? '「' : '') + x.text.slice(0, 10) + (x.hold ? '〔舉〕' : '') + (x.play ? '▶' : '')))}（第一泡起舉著 ${lift}、沒有委託那幾句 ${!seq.some(x => askTx.includes(x.text))}）→ 講過 ${tv2.first}／認識 ${tv2.met}；` +
        `第三次：${seq3.length} 泡、最後沒有 ▼ ${seq3[2] && !seq3[2].more}；${errTxt(page)}`);
    } catch (e) { record('U37', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U38：委託那一箱有兩張像的（同年代、同開頭），三張都不在頭尾；買像的那張＝普通貨 ----------------
  if (want('U38')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 9000 }, seen: SEEN2, wait: 1200 });
      const A = await askV(page), U = await C(page, () => window.DipLabContent.v8.ui);
      const facts = await C(page, A => { const Ct = window.DipLabContent, E = window.DipLabEngine, B = window.__lab.run.shop.bins[A.bin] || [];
        const f = id => { const c = Ct.cards[id]; return c ? { id, dec: (c.year | 0) - ((c.year | 0) % 10), ini: E.v8Ini(c.artist), at: B.indexOf(id), price: E.priceOf(Ct, c), album: c.album } : null; };
        return { n: B.length, bin: B.slice(), t: f(A.id), like: (A.like || []).map(x => Object.assign(f(x.id) || {}, { by: x.by, onShelf: x.onShelf })) }; }, A);
      const dL = facts.like.find(x => x.by === 'dec' || x.by === 'near'), iL = facts.like.find(x => x.by === 'ini');
      const mid = at => at >= 1 && at <= facts.n - 2;
      const likeOk = !!dL && !!iL && (dL.by === 'dec' ? dL.dec === facts.t.dec : Math.abs(dL.dec - facts.t.dec) === 10) && dL.ini !== facts.t.ini &&
        iL.ini === facts.t.ini && iL.dec !== facts.t.dec && [dL, iL].every(x => x.onShelf === A.bin) && dL.id !== iL.id;
      const posOk = facts.n >= 5 && [facts.t, dL || {}, iL || {}].every(x => mid(x.at));
      // 真點那一箱：抽屜那一列＝引擎那一箱（同順序）；6 格縮圖都在抽屜裡；不捲
      const hot = await tapHot(page, `h => h.id === 'bin:${A.bin}'`);
      await drawerReady(page); await sleep(700);
      const d0 = await ecDbg(page), sc0 = await drawerFit(page);
      const th = await C(page, () => { const dr = document.querySelector('.ec-drawer'), R = dr.getBoundingClientRect(); return [...dr.querySelectorAll('.ec-ths .ec-th')].map(b => { const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), in: r.left >= R.left - 0.5 && r.right <= R.right + 0.5 && r.top >= R.top - 0.5 && r.bottom <= R.bottom + 0.5 && r.left >= -0.5 && r.right <= innerWidth + 0.5 }; }); });
      await shot7(page, 'ask-bin', w, h);
      const rowOk = J(d0.ids) === J(facts.bin) && d0.ids.length === facts.n && th.length === facts.n && th.every(x => x.in && x.w >= 18 && x.h >= 18);
      // 買像的那張（同年代那張）：普通貨
      const ti = await flipTo(page, dL.id);
      const m0 = await C(page, () => window.__lab.run.money), n0 = await C(page, () => window.__lab.run.bag.length);
      await shot7(page, 'ask-like', w, h);
      await tapBox(page, '.ec-drawer .ec-one [data-a=buy]');
      await sleep(900);
      const b1 = await C(page, id => { const r = window.__lab.run, d = window.DipLabEcon.debug(), A = window.DipLabEngine.askView(r, window.DipLabContent);
        return { inBag: r.bag.includes(id), bag: r.bag.length, money: r.money, sub: d.sub ? d.sub.kind : null, state: A && A.state, ids: d.ids.slice(), toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|') }; }, dL.id);
      const likeBuyOk = b1.inBag && b1.bag === n0 + 1 && b1.money === m0 - dL.price && !b1.sub && b1.state === 'open' && b1.toast.includes('《' + dL.album + '》') && !b1.ids.includes(dL.id) && b1.ids.includes(A.id) && b1.ids.includes(iL.id);
      await sleep(500);
      // 之後找到目標：買＝交件確認
      const tj = await flipTo(page, A.id);
      await tapBox(page, '.ec-drawer .ec-one [data-a=buy]');
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askGot'); }, null, 4000); await sleep(400);
      const g1 = await C(page, id => ({ sub: (window.DipLabEcon.debug().sub || {}).kind || null, inBag: window.__lab.run.bag.includes(id), state: window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state }), A.id);
      const sc1 = await drawerFit(page);
      await shot7(page, 'ask-got-after-like', w, h);
      const gotOk = tj >= 0 && g1.sub === 'askGot' && !g1.inBag && g1.state === 'got';
      const ok = likeOk && posOk && !!hot && rowOk && drawerOk(sc0) && ti >= 0 && likeBuyOk && gotOk && drawerOk(sc1) && !errs(page).length;
      record('U38', size, ok, `${A.name}找《${A.id}》（${facts.t.dec} 年代、「${facts.t.ini}」開頭）：${A.binZh}那箱 ${facts.n} 張、目標第 ${facts.t.at + 1} 格；像的 ${J(facts.like.map(x => ({ id: x.id, by: x.by, dec: x.dec, ini: x.ini, 格: x.at + 1 })))}（${likeOk}、不在頭尾 ${posOk}）；` +
        `抽屜 ${J(d0.ids.map(id => facts.bin.indexOf(id) + 1))}（同順序 ${rowOk}）、縮圖 ${J(th.map(x => x.w))}、捲動 ${J(sc0)}；買像的那張（第 ${ti + 1} 張）：進包包 ${b1.inBag}、錢 ${m0}→${b1.money}（原價 ${dL.price}）、確認 ${b1.sub}、委託 ${b1.state}、吐司「${b1.toast}」；` +
        `再翻到目標（第 ${tj + 1} 張）買＝${g1.sub}（不在包包 ${!g1.inBag}、${g1.state}）；${errTxt(page)}`);
    } catch (e) { record('U38', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U39：長按唱片資訊照實（signDone／signNone）；星數下面那一行與吐司＝通用效果句 ----------------
  if (want('U39')) {
    const { ctx, page } = await page5(browser, w, h);
    try {
      // 打完第 1 位：保底那張改簽名（快照 run.v8.loot.firstK）
      await start(page, { q: Q(''), seed: { pos: null, idx: 0 }, patch: `(run) => { if (run.v8 && run.v8.loot) run.v8.loot.firstK = 'sign'; }` });
      await jsClick(page, '[data-a=go]');
      await duelReady(page, 30000); await sleep(400);
      await C(page, () => window.__lab.forceWin());
      const okR = await waitScreen(page, 'reward', 20000);
      await C(page, () => { const run = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent; for (const g of ['again', 'star', 'hit']) { run.encCarry = { give: g }; if (E.v8SignState(run, Ct) === 'done') return; } });
      await lootUp(page); await sleep(600);
      const U = await C(page, () => window.DipLabContent.v8.ui), SL = await signLines(page), st = await signState(page);
      const rt = await rowTag(page);
      const under = await C(page, ti => { const t = document.querySelector(`.lt-c[data-k="${ti}"] .lt-tx`); return t ? t.textContent : null; }, rt.ti);
      const i1 = await infoOf(page, rt.ti);
      await shot7(page, 'loot-sign', w, h);
      // 王牌不會翻面（encore 關；只在量的這一下）＝signNone；量完放回去
      await C(page, () => { window.__u7enc = window.DipLabContent.encore.on; window.DipLabContent.encore.on = false; });
      const stN = await signState(page), i2 = await infoOf(page, rt.ti);
      await C(page, () => { if (window.__u7enc === undefined) delete window.DipLabContent.encore.on; else window.DipLabContent.encore.on = window.__u7enc; });
      // 收下：吐司＝tagGot 接通用效果句
      const n0 = (await tlog(page)).length;
      const album = await C(page, id => (window.DipLabContent.cards[id] || {}).album || '', rt.tid);
      const wantGot = U.tagGot.replace('{album}', album).replace('{line}', SL.on);
      await jsClick(page, `.lt-c [data-pick="${rt.tid}"]`); await sleep(500);
      const L = (await tlog(page)).slice(n0), got = L.find(t => t.tx === wantGot);
      await opaque(page, '.lb-toast.v8got'); await shot7(page, 'loot-sign-got', w, h);
      // 來客畫面：包包點那張＝signDone
      const night = await waitScreen(page, 'night', 12000); await sleep(900);
      const st2 = await signState(page);
      await jsClick(page, '.lb-bagline [data-a=bag]');
      await page.waitForSelector('.lb-sheet.float.bag', { timeout: 5000 }).catch(() => {}); await sleep(700);
      await C(page, id => { const e = document.querySelector(`.lb-sheet.float.bag .lb-ct[data-cid="${id}"]`); if (e) e.scrollIntoView({ block: 'center' }); }, rt.tid); await sleep(300);
      let i3 = null;
      if (await page.$(`.lb-sheet.float.bag .lb-ct[data-cid="${rt.tid}"] .lb-cv`)) { await jsClick(page, `.lb-sheet.float.bag .lb-ct[data-cid="${rt.tid}"] .lb-cv`); const o = await infoOpen(page); await sleep(350); i3 = o ? await infoLine(page) : null; await shot7(page, 'bag-sign-done', w, h); await closeInfo(page); }
      const ok = okR && rt.k === 'sign' && st === 'done' && under === SL.on && i1.open && i1.tx === SL.done && stN === 'none' && i2.open && i2.tx === SL.none && !!got && /(^| )v8got( |$)/.test(got.cls) &&
        !L.some(t => t.tx.includes(U.signDone) || t.tx.includes(U.signNone)) && night && st2 === 'done' && !!i3 && i3.tx === SL.done && !errs(page).length;
      record('U39', size, ok, `戰利品列第 ${rt.ti} 張帶${U.tag[rt.k] || rt.k}（v8SignState ${st}）：星數下面「${under}」（要通用「${SL.on}」）、點封面唱片資訊「${i1.tx}」（要「${SL.done}」）；` +
        `名盤不會翻面（${stN}）＝「${i2.tx}」（要「${SL.none}」）；收下吐司 ${J(L.map(t => t.tx))}（要「${wantGot}」）；來客畫面（${st2}）包包點那張「${i3 && i3.tx}」；${errTxt(page)}`);
    } catch (e) { record('U39', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
}

// ===================================================================================== 第八部分（v8.3 畫面棒 U8：MAIN.md 第四輪 T3、T4、T7；施工筆記 dev/v8/build/NOTES-U8.md；截圖 V8_SHOTS8，預設 scratchpad v8/u8/shots/e2e）
//   U40 T3 第一次市集那一位（第 5 位打完跳到第 6 位、市集開著；上場、新貨那兩則沒看過；?fast=1）：市集畫面講市集那句（mkHint）、收攤回到來客畫面講上場那句（lineup），各一則；
//       新貨那則（lotAll；這一輪是全卡池那一批）這一位不講、沒記看過＝順延；存檔 v8.f1 這一位兩格＝{來客: lineup, #mk: mkHint}；下一位講新貨那則（存檔只剩那一位那一格）；兩個畫面都不捲
//   U41 T3（rev3 N1b）上場那句被順延的那一位不讓 lu7Say：換輪那一位（第 6 位、沒市集、不加速）第一晚教學還沒看過＝這一位講第一晚、上場那句順延 → 第一晚的泡泡 ≤3 秒就出
//       （不是 0.7＋4.65 秒）、上場那句沒講、沒記；下一位講上場那句。?v8 關（沒有快照）＝照舊：上場那句講、第一晚泡泡 ≥4.8 秒才出
//   U42 T4 流派還鎖著那則（只解鎖一派；第一晚、盲選、委託、櫃檯、新貨、流派都沒看過；出貨的盲選第 2 位、委託第 3 位起；?fast=1）：第 1 位講第一晚 → 一位一位往下（第 2–5 位）：
//       第 1 位不講、第 2–4 位講一次（吐司＝lockHint、記看過）；每一位 ≤1 則
//   U43 T7 一位一則存進存檔：第 9 位（盲選、委託、櫃檯、新貨都還沒講；存檔裡另放舊的一趟、這一趟前一位的鍵）講了盲選那句 → 存檔 v8.f1 只剩這一位那一格＝v8blind（舊鍵清掉）；
//       重新整理（回標題再繼續）同一位：不講第二則（委託、櫃檯、新貨都沒出、沒記）；下一位：講下一則（委託那句），存檔只剩那一位
//   U44 ?v8 關（沒有快照）排程一字不動：第一次市集那一位＝市集那句＋來客畫面上場、新貨兩則都講；流派那則照舊只在第 1 位開打前（第 2 位不講、第 1 位講）；存檔沒有 v8.f1
const SHOTS8 = process.env.V8_SHOTS8 || '/tmp/claude-0/s/913273823859/scratchpad/v8/u8/shots/e2e';
try { fs.mkdirSync(SHOTS8, { recursive: true }); } catch (_) {}
const shot8 = (page, name, w, h) => page.screenshot({ path: `${SHOTS8}/u8-${name}-${w}x${h}.png` }).catch(() => {});
// 一段時間內：等點的泡泡（老闆、客人；不是老闆第一次那句）、教學泡泡、等點的吐司都點掉（像玩家看完再點）；o.until＝提早結束的條件（頁面裡跑）
async function pump8(page, ms, o = {}) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (o.until && await C(page, o.until, o.arg).catch(() => false)) return true;
    const s = await C(page, () => { const q = s => document.querySelector(s), t = q('#tut'); return { tut: !!(t && t.classList.contains('on')), ow: !!q('.ds-say.wait:not(.v8s)'), tx: !!q('.lb-toast.tapx:not(.out)') }; });
    if (s.tut) { await sleep(500); const b = await box(page, '#tut .tut-bub'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(250); continue; }
    if (s.ow) { await sleep(600); const b = await box(page, '.ds-say.wait:not(.v8s)'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(250); continue; }
    if (s.tx) { await sleep(500); const b = await box(page, '.lb-toast.tapx:not(.out)'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(250); continue; }
    await sleep(250);
  }
  return false;
}
const runTag8 = page => C(page, () => { const r = window.__lab.run; return r.seedKey + '#' + (r.runNo || 1); });
const f1Of8 = sv => (sv && sv.v8 && sv.v8.f1) || null;
// 第一次市集（同 U31 firstMk）：跳到第 6 位、開這一位的市集（第一次）、畫出來
const firstMk8 = page => C(page, () => {
  const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent;
  E.jumpTo(r, Cn, 6); E.stallSession(r, Cn); window.__lab.go('night');
  const p = r.pending; return { first: !!(p && p.first), mode: p && p.mode, src: r.shop && r.shop.lot ? r.shop.lot.src : null, v8: !!r.v8 };
});
const mkGrid8 = page => until(page, () => { const s = window.DipLabStalls.state(); return !!s && s.mode === 'market' && s.phase === 'grid' && !!document.querySelector('.st-mk .st-mgrid'); }, null, 10000);

async function runSizeU8(browser, w, h) {
  const size = `${w}x${h}`;
  const { clearStall } = await import('./e2e-lib.mjs');

  // ---------------- U40：第一次市集那一位＝市集畫面市集那句、來客畫面上場那句 ----------------
  if (want('U40')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(U6REC);
      await start(page, { q: Q(U4_Q), seed: { pos: 5, money: 9000 }, seen: { lineup: false, lotAll: false, v8blind: true, v8ask: true } });
      const cat = await f1Cat(page), tag = await runTag8(page);
      const m = await firstMk8(page);
      const grid = await mkGrid8(page);
      const mkSaid = await until(page, t => [...document.querySelectorAll('.ds-say')].some(e => e.textContent.includes(t)), cat.mkHint, 6000);
      await sleep(400); const scM = await noScroll(page); await shot8(page, 'mk-first', w, h);
      await pump8(page, 1500);
      const cs = await clearStall(page, { keepLineup: true });
      const luSaid = await pump8(page, 8000, { until: t => [...document.querySelectorAll('.ds-say, .lb-toast')].some(e => e.textContent.includes(t)), arg: cat.lineup });
      await opaque(page, '.ds-say.owner', 800); const scN = await noScroll(page); await shot8(page, 'mk-back-lineup', w, h);
      await pump8(page, 6000);                                     // 其他提示（700＋4650 ms 之後）有機會出的話也看得到
      const sv6 = await saveV8(page);
      await C(page, () => window.__lab.jump(7)); await waitScreen(page, 'night', 20000);
      await pump8(page, 7000);
      const sv7 = await saveV8(page);
      const ev = await C(page, () => window.__f1.slice()), per = f1Per(ev, cat, { mk: true });
      const f6 = f1Of8(sv6), f7 = f1Of8(sv7);
      const slotOk = J(per['6#mk']) === J(['mkHint']) && J(per[6]) === J(['lineup']) && J(per[7]) === J(['lotAll']);
      const saveOk = !!f6 && J(Object.keys(f6).sort()) === J([tag + '#6', tag + '#6#mk']) && f6[tag + '#6'] === 'lineup' && f6[tag + '#6#mk'] === 'mkHint' && sv6.seen.lineup && !sv6.seen.lotAll &&
        !!f7 && J(f7) === J({ [tag + '#7']: 'lotAll' }) && sv7.seen.lotAll;
      const ok = m.first && m.mode === 'market' && m.src === 'all' && m.v8 && grid && mkSaid && cs.ok && luSaid && slotOk && saveOk && scrollOk(scM) && scrollOk(scN) && !errs(page).length;
      record('U40', size, ok, `第一次市集 ${m.first}（${m.mode}、這一輪 ${m.src}）：市集畫面「${(per['6#mk'] || []).join('+')}」、收攤 ${cs.ok} → 來客畫面「${(per[6] || []).join('+')}」（${slotOk}）；` +
        `存檔 v8.f1 ${J(f6)}、上場記看過 ${sv6.seen.lineup}、新貨沒記 ${!sv6.seen.lotAll}；下一位「${(per[7] || []).join('+')}」、存檔 ${J(f7)}（${saveOk}）；捲動 市集 ${J(scM)}、來客 ${J(scN)}；${errTxt(page)}`);
    } catch (e) { record('U40', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U41：上場那句被順延的那一位 lu7Say＝0 ----------------
  if (want('U41')) {
    const T41 = () => { window.__t41 = { night: null, tut: null }; setInterval(() => { const L = window.__lab; if (!L || !L.screen || !L.run) return; const now = performance.now(), T = window.__t41;
      if (T.night == null && L.screen() === 'night' && !L.run.pending) T.night = now; const t = document.getElementById('tut'); if (T.night != null && T.tut == null && t && t.classList.contains('on')) T.tut = now; }, 25); };
    const one = async off => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(U6REC); await page.addInitScript(T41);
        await start(page, { q: Q(''), seed: { pos: 5 }, seen: { night: false, lineup: false, v8blind: true, v8ask: true }, v8off: off, wait: 100, patch: (run, s, Cn, E) => { E.jumpTo(run, Cn, 6); } });
        const cat = await f1Cat(page);
        await until(page, () => window.__t41 && window.__t41.tut != null, null, 9000);
        const t = await C(page, () => Object.assign({}, window.__t41));
        const st = await C(page, () => { const r = window.__lab.run; return { pos: r.pos, due: r.lineupDue === true, row: !!document.querySelector('.lb-lurow'), v8: !!r.v8 }; });
        if (!off) await shot8(page, 'lu-bumped-night', w, h);
        await pump8(page, 9000);
        const sv6 = await saveV8(page);
        let sv7 = null;
        if (!off) { await C(page, () => window.__lab.jump(7)); await waitScreen(page, 'night', 20000); await pump8(page, 8000, { until: t => [...document.querySelectorAll('.ds-say, .lb-toast')].some(e => e.textContent.includes(t)), arg: cat.lineup }); await sleep(300); sv7 = await saveV8(page); }
        const ev = await C(page, () => window.__f1.slice()), per = f1Per(ev, cat, { mk: true });
        return { ms: t.tut != null && t.night != null ? Math.round(t.tut - t.night) : null, st, per, sv6: sv6.seen, f6: f1Of8(sv6), sv7: sv7 && sv7.seen, err: errs(page).length, et: errTxt(page) };
      } catch (e) { return { ex: e.stack }; } finally { await ctx.close(); }
    };
    const on = await one(false), off = await one(true);
    const onOk = !on.ex && on.st.v8 && on.st.row && on.ms != null && on.ms <= 3000 && J(on.per[6]) === J(['night']) && !on.sv6.lineup && on.sv6.night && J(on.per[7]) === J(['lineup']) && !!on.sv7 && on.sv7.lineup && !on.err;
    const offOk = !off.ex && !off.st.v8 && off.ms != null && off.ms >= 4800 && (off.per[6] || []).includes('lineup') && (off.per[6] || []).includes('night') && off.sv6.lineup && !off.f6 && !off.err;
    record('U41', size, onOk && offOk, `v8 開（第 6 位換輪、上場列 ${on.st && on.st.row}、第一晚沒看過）：第一晚泡泡 ${on.ms} ms 出（≤3000）、這一位講 ${J(on.per && on.per[6])}、上場記看過 ${on.sv6 && on.sv6.lineup}（不該）；下一位 ${J(on.per && on.per[7])}${on.ex ? ' 例外 ' + on.ex : ''}；` +
      `v8 關：第一晚泡泡 ${off.ms} ms（≥4800）、講 ${J(off.per && off.per[6])}、存檔 v8.f1 ${J(off.f6)}${off.ex ? ' 例外 ' + off.ex : ''}；${on.et || ''}／${off.et || ''}`);
  }

  // ---------------- U42：流派還鎖著那則第一趟第 2–4 位講一次 ----------------
  if (want('U42')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(U6REC);
      await start(page, { q: Q('&fast=1'), ship: true, seed: { pos: 1, money: 1000 }, wait: 300,
        seen: { night: false, aceSwap: false, unlockHint: false, counterSell: false, lotHint: false, lotAll: false, v8blind: false, v8ask: false } });
      const cat = await f1Cat(page);
      const pre = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent, s = window.__lab.save; return { pos: r.pos, round: r.round, v8: !!r.v8, nx: E.TIER_BEATS[r.ace], bag: r.bag.length }; });
      const lockTx = await C(page, nx => window.DipLabContent.trial.ui.lockHint.replace('{title}', window.DipLabContent.aceTitle[nx]), pre.nx);
      const atPos = {};
      await pump8(page, 9000);                                     // 第 1 位：第一晚教學四句（點完）
      atPos[1] = (await saveV8(page)).seen.unlockHint;
      for (const p of [2, 3, 4, 5]) {
        await C(page, p => window.__lab.jump(p), p); await waitScreen(page, 'night', 20000);
        const hit = await pump8(page, 4500, { until: tx => [...document.querySelectorAll('.lb-toast:not(.out)')].some(t => t.textContent.includes(tx)), arg: lockTx });
        if (hit && !atPos.shot) { atPos.shot = p; await sleep(700); await shot8(page, 'lock-p' + p, w, h); await pump8(page, 2500); }   // 吐司還在的那一刻拍
        const sv = await saveV8(page); atPos[p] = sv.seen.unlockHint;
      }
      const sv = await saveV8(page);
      const ev = await C(page, () => window.__f1.slice()), per = f1Per(ev, cat, { mk: true });
      const lockAt = Object.keys(per).filter(p => (per[p] || []).includes('unlockHint')).map(Number);
      const toastN = ev.filter(e => e.kind === 'toast' && e.tx === lockTx).length;
      const over = Object.keys(per).filter(p => per[p].length > 1);
      const ok = pre.v8 && pre.round === 1 && J(per[1]) === J(['night']) && lockAt.length === 1 && lockAt[0] >= 2 && lockAt[0] <= 4 && toastN === 1 && sv.seen.unlockHint && !atPos[1] && !over.length && !errs(page).length;
      record('U42', size, ok, `只解鎖一派（下一派 ${pre.nx}）、包包 ${pre.bag}：每一位講了 ${J(Object.keys(per).map(p => p + ':' + per[p].join('+')))}（超過一則 ${J(over)}）；流派那則在第 ${J(lockAt)} 位（要 2–4）、吐司「${lockTx}」${toastN} 次、記看過 ${sv.seen.unlockHint}；${errTxt(page)}`);
    } catch (e) { record('U42', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U43：重新整理同一位不再講第二則 ----------------
  if (want('U43')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(U6REC);
      await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, seen: { counterSell: false, lotHint: false }, wait: 300,
        patch: (run, s, Cn) => {
          const ex = Object.keys(Cn.cards).filter(id => !Cn.cards[id].tier && !Cn.cards[id].pool && run.bag.indexOf(id) < 0).slice(40, 60); while (run.bag.length < 12 && ex.length) run.bag.push(ex.shift());
          const tg = run.seedKey + '#' + (run.runNo || 1); s.v8 = { f1: { 'old#1#3': 'night', 'old#1#6#mk': 'mkHint', [tg + '#8']: 'lotHint' } };   // 舊的一趟、這一趟前一位的鍵
        } });
      const cat = await f1Cat(page), tag = await runTag8(page);
      await pump8(page, 9000);
      const sv1 = await saveV8(page);
      await opaque(page, '.ds-say.v8s', 500); await shot8(page, 'f1-pos9', w, h);
      // 重新整理同一位
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000);
      await pump8(page, 9000);
      const sv2 = await saveV8(page), ev2 = await C(page, () => window.__f1.slice());
      const per2 = f1Per(ev2, cat, { mk: true });
      // 下一位
      await C(page, () => window.__lab.jump(10)); await waitScreen(page, 'night', 20000);
      await pump8(page, 9000);
      const sv3 = await saveV8(page), ev3 = await C(page, () => window.__f1.slice()), per3 = f1Per(ev3, cat, { mk: true });
      const f1a = f1Of8(sv1), f1b = f1Of8(sv2), f1c = f1Of8(sv3);
      const firstOk = J(f1a) === J({ [tag + '#9']: 'v8blind' }) && sv1.seen.v8blind && !sv1.seen.v8ask && !sv1.seen.counterSell && !sv1.seen.lotHint;
      const reOk = !per2[9] && J(f1b) === J(f1a) && !sv2.seen.v8ask && !sv2.seen.counterSell && !sv2.seen.lotHint;
      const nextOk = J(per3[10]) === J(['v8ask']) && J(f1c) === J({ [tag + '#10']: 'v8ask' }) && sv3.seen.v8ask && !sv3.seen.counterSell;
      const ok = firstOk && reOk && nextOk && !errs(page).length;
      record('U43', size, ok, `第 9 位講了盲選那句：存檔 v8.f1 ${J(f1a)}（舊的一趟、前一位的鍵清掉；${firstOk}）；重新整理同一位：講了 ${J(per2[9] || [])}、存檔 ${J(f1b)}、委託 ${sv2.seen.v8ask}／櫃檯 ${sv2.seen.counterSell}／新貨 ${sv2.seen.lotHint} 記看過（${reOk}）；` +
        `下一位講 ${J(per3[10])}、存檔 ${J(f1c)}（${nextOk}）；${errTxt(page)}`);
    } catch (e) { record('U43', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U44：?v8 關＝排程照舊 ----------------
  if (want('U44')) {
    const out = {};
    // (a) 第一次市集那一位：市集那句＋來客畫面上場、新貨兩則都講
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(U6REC);
        await start(page, { q: Q(U4_Q), seed: { pos: 5, money: 9000 }, seen: { lineup: false, lotAll: false }, v8off: true });
        const cat = await f1Cat(page);
        const m = await firstMk8(page); const grid = await mkGrid8(page);
        await pump8(page, 3000);
        const cs = await clearStall(page, { keepLineup: true });
        await pump8(page, 10000, { until: t => window.__lab.save.seen.lotAll && window.__lab.save.seen.lineup });
        await pump8(page, 1500);
        const sv = await saveV8(page), ev = await C(page, () => window.__f1.slice()), per = f1Per(ev, cat, { mk: true });
        out.a = { m, grid, cs: cs.ok, mk: per['6#mk'] || [], n: per[6] || [], f1: f1Of8(sv), seen: { lineup: sv.seen.lineup, lotAll: sv.seen.lotAll }, err: errs(page).length, et: errTxt(page) };
        out.a.ok = !m.v8 && m.first && grid && cs.ok && J(out.a.mk) === J(['mkHint']) && out.a.n.includes('lineup') && out.a.n.includes('lotAll') && !out.a.f1 && sv.seen.lineup && sv.seen.lotAll && !out.a.err;
      } catch (e) { out.a = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    // (b) 流派那則：第 2 位不講、第 1 位講（照舊只在第 1 位開打前）
    for (const p of [2, 1]) {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&fast=1'), seed: { pos: p, money: 1000 }, seen: { unlockHint: false }, v8off: true, wait: 300 });
        const nx = await C(page, () => window.DipLabEngine.TIER_BEATS[window.__lab.run.ace]);
        const lockTx = await C(page, nx => window.DipLabContent.trial.ui.lockHint.replace('{title}', window.DipLabContent.aceTitle[nx]), nx);
        const got = await pump8(page, 5000, { until: t => [...document.querySelectorAll('.lb-toast')].some(e => e.textContent === t), arg: lockTx });
        const sv = await saveV8(page);
        out['b' + p] = { got, seen: !!sv.seen.unlockHint, f1: f1Of8(sv), v8: await C(page, () => !!window.__lab.run.v8), err: errs(page).length };
        out['b' + p].ok = !out['b' + p].v8 && (p === 1 ? got && out['b' + p].seen : !got && !out['b' + p].seen) && !out['b' + p].f1 && !out['b' + p].err;
      } catch (e) { out['b' + p] = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    const ok = out.a.ok && out.b2.ok && out.b1.ok;
    record('U44', size, ok, `v8 關 第一次市集：市集畫面 ${J(out.a.mk)}、來客畫面 ${J(out.a.n)}（上場、新貨都講；記看過 ${J(out.a.seen)}）、存檔 v8.f1 ${J(out.a.f1)}${out.a.ex ? ' 例外 ' + out.a.ex : ''}（${out.a.ok}）；` +
      `流派那則：第 2 位 ${J(out.b2)}、第 1 位 ${J(out.b1)}；${out.a.et || ''}`);
  }
}

// ===================================================================================== 第九部分（v8.4 施工棒 U9：MAIN.md 第五輪 V1–V6；施工筆記 dev/v8/build/NOTES-U9.md；截圖 V8_SHOTS9，預設 scratchpad v8/u9/shots/e2e）
//   U45 V1 委託講過了（細條聽到第二段＝told）、保證段還沒講：真點熟客＝只講保證段（第一泡 hello、從第一泡就舉著冷知識那張、有 quote 泡、沒有委託那幾句、▶ 沒有；
//       最後一泡等點〔.tapend〕）→ 點最後一泡收掉＝記成講過、認識他（記憶體與存檔）；細條再點＝照樣委託三段（試聽＋年代 → 哪一箱 → 名字開頭）；再點熟客＝委託三段（保證段講過了）
//   U46 V2 熟客介紹（crowdIntro）：已經認識一位熟客（regulars.met 有人）＝熟客進店停好也不講、記成看過；周姐那則（expertIntro）照講（老闆那句照舊計時：不是 .tapend、沒點自己收）；
//       沒認識任何熟客＝照講；?v8 關（沒有快照）＝認識了也照講
//   U47 V3 點熟客的一般聊天（沒有委託、保證段講過了；不加速）：最後一泡等點（.tapend、pointer-events auto、那一點最上層是泡泡；13 秒後還在、chatState.wait）；
//       點那一泡（底下有箱子／封面就點在那一點）＝收掉、那一下不穿到店裡（onAction 沒有、沒開唱片資訊、抽屜）；點路人一樣等點；?fast=1＝照舊計時（沒有 .tapend、自己收）
//   U48 V4 保證段沒聽到不進存檔：(a) 委託講到第三段（存檔寫了 told；v8.5 X8 起第三段才記）時存檔沒有 tv.first／認識他；重新整理後也沒有；再點他（只講保證段）第一泡一出現才記、講完存檔有；
//       (b) 委託三段聽完直接按「下一位」（換畫面）＝存檔沒有；(c) 一般熟客第一次點、冷知識還在載就收掉（trivia.json 卡住）＝挑過那段（regulars.n 加了）也沒寫；再點＝保證段照講、出現才記
//   U49 V5 流派還鎖著那則（第 1 輪、只解鎖一派）：面板擋著時開了經濟抽屜、面板收掉＝抽屜開著不出；抽屜收掉才出（記看過）；頁面裡的引擎 askLikeBuy：委託開著買像的＋1、交件後再買＝不加
//   U49b V6 委託換籤面板：這一輪上場的五張排最前面（照包包順序、都有「上場」小標），其餘照包包順序；四尺寸上場那五張都在抽屜裡看得到、不捲
const SHOTS9 = process.env.V8_SHOTS9 || '/tmp/claude-0/s/913273823859/scratchpad/v8/u9/shots/e2e';
try { fs.mkdirSync(SHOTS9, { recursive: true }); } catch (_) {}
const shot9 = (page, name, w, h) => page.screenshot({ path: `${SHOTS9}/u9-${name}-${w}x${h}.png` }).catch(() => {});
const lsTv = (page, who) => C(page, who => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); const r = s.regulars || {}; return { first: !!(r.tv && r.tv.first), said: (r.tv && r.tv.said) || [], met: !!(r.met && r.met[who]), told: !!(s.v8 && s.v8.told) }; }, who);
// 存檔的 save.regulars：認識小魚、冷知識保證段講過了（一般聊天）；字串給 start 的 patch
const REGS9 = (met, first) => `(run, s) => { s.regulars = { v: 1, n: 3, met: ${met ? "{ xiaoyu: { talks: 2, againAt: '', seen: {} } }" : '{}'}, seen: { passer: [], owner: {} }, enc: { offered: 0, fought: 0, won: 0, lost: 0 }, tv: { first: ${!!first}, said: [] } }; }`;
const clear9 = page => C(page, () => { const c = window.__lab.crowd; c.close(); c.freezeAt([]); c.clear(); return true; });
// 舞台的 onAction（點到哪個熱點）記下來
const acts9 = page => C(page, () => { const st = window.__lab.stage; if (!st.__u9) { st.__u9 = true; const oa = st.onAction; st.onAction = function (a, hot) { (window.__acts = window.__acts || []).push({ a, id: hot && hot.id }); return oa.apply(this, arguments); }; } window.__acts = []; return true; });
// 現在那顆聊天泡泡：等點（.tapend）、pointer-events、那一點最上層是它；底下有沒有箱子／封面熱點（有＝回那一點，點下去要被泡泡吃掉）
const bub9 = page => C(page, () => {
  const e = [...document.querySelectorAll('.ds-say.chat')].pop(); if (!e) return null;
  const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, top = document.elementFromPoint(cx, cy);
  const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), byId = {}; (st.hotspots() || []).forEach(x => { byId[x.id] = x; });
  const pts = sh.hotPoints().map(q => ({ id: q.id, x: hb.left + q.x, y: hb.top + q.y })).filter(q => byId[q.id] && !byId[q.id].gone && !/^cw-|^owner$/.test(q.id) && q.x > r.left + 3 && q.x < r.right - 3 && q.y > r.top + 3 && q.y < r.bottom - 3);
  const under = pts.find(q => /^(bin|rack|poster|wall-record|crate)/.test(q.id) || /^(feature|sale)$/.test(q.id)) || pts[0] || null;
  const uTop = under ? document.elementFromPoint(under.x, under.y) : null;
  return { tapend: e.classList.contains('tapend'), more: e.classList.contains('more'), pe: getComputedStyle(e).pointerEvents, top: !!(top && (top === e || e.contains(top))), cx, cy,
    under: under ? { id: under.id, x: under.x, y: under.y, onBub: !!(uTop && (uTop === e || e.contains(uTop))) } : null, tx: (e.querySelector('.tx') || e).textContent };
});
// 點 ▼ 泡泡（真點）走到最後一泡；回每一泡
async function walk9(page, n = 12) {
  const seq = [];
  for (let g = 0; g < n; g++) {
    const s = await C(page, () => window.__lab.crowd.talk()); if (!s || !s.text) break;
    seq.push({ i: s.i, cat: s.cat, text: s.text, quote: !!s.quote, hold: s.hold || null, play: s.play || null, more: !!s.more, wait: !!s.wait });
    if (!s.more) break;
    await tapBox(page, '.ds-say.chat', 10, 8);
    await until(page, i => { const t = window.__lab.crowd.talk(); return !!(t && t.i > i); }, s.i, 3000); await sleep(200);
  }
  return seq;
}
// 細條那顆泡泡：點細條、一段一段點完（回每一段的字、有沒有 ▶）
async function bar9(page) {
  const out = [];
  await tapBox(page, '.v8ask'); await sleep(350);
  for (let g = 0; g < 4; g++) {
    const p = await C(page, () => { const e = document.querySelector('.v8pop'); return e ? { tx: (e.querySelector('.tx') || {}).textContent || '', pl: !!e.querySelector('.pl') } : null; });
    if (!p) break; out.push(p);
    await tapBox(page, '.v8pop', 12, 8); await sleep(300);
  }
  return out;
}

async function runSizeU9(browser, w, h) {
  const size = `${w}x${h}`;

  // ---------------- U45：委託講過了＝點他只講保證段 ----------------
  if (want('U45')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: (run, s) => { s.settings.sound = true; } });
      const A = await askV(page), L = A.lines, askTx = [L.open, L.openMute, L.hint, L.ini];
      const tv0 = await lsTv(page, A.who);
      const bar1 = await bar9(page);                                   // 細條聽完三段（v8.6 Y3：第三段＝told；原本第二段）
      const told = (await lsTv(page, A.who)).told;
      const reg = await waitRegular(page, A.who);
      await sleep(800);
      const p1 = await tapHot(page, `h => h.action === 'talk:${A.who}'`);
      await talkNow(page);
      await opaque(page, '.ds-say.chat'); await shot9(page, 'v1-guar-first', w, h);
      const seq = await walk9(page);
      const lb = await bub9(page);
      await opaque(page, '.ds-say.chat'); await shot9(page, 'v1-guar-last', w, h);
      await tapBox(page, '.ds-say.chat', 10, 8); await sleep(500);
      const end1 = await C(page, () => window.__lab.crowd.talk());
      const tv1 = await tvMet(page, A.who), ls1 = await lsTv(page, A.who);
      const bar2 = await bar9(page);                                   // 細條再點：照樣委託三段
      await sleep(700);
      await tapHot(page, `h => h.action === 'talk:${A.who}'`);         // 保證段講過了＝委託三段
      await talkNow(page);
      const seq3 = await chatSeq(page, 6);
      await C(page, () => window.__lab.crowd.close()); await sleep(300);
      const lift = seq[0] && seq[0].hold;
      const barOk = b => b.length === 3 && b[0].tx === L.open && b[1].tx === L.hint && b[2].tx === L.ini;
      const guarOk = seq.length >= 2 && ['hello', 'trivia'].includes(seq[0].cat) && !!lift && seq.every(x => x.hold === lift && !x.play && !askTx.includes(x.text)) && seq.some(x => x.quote) &&
        !!lb && lb.tapend && lb.pe === 'auto' && lb.top && seq[seq.length - 1].wait && !end1;
      const ok = !tv0.first && !tv0.met && barOk(bar1) && told && !!reg && !!p1 && guarOk && tv1.first && tv1.met && ls1.first && ls1.met && barOk(bar2) &&
        seq3.length === 3 && seq3[0].text === L.open && seq3[1].text === L.hint && seq3[2].text === L.ini && !seq3[2].more && !errs(page).length;
      record('U45', size, ok, `${A.name}：細條三段 ${J(bar1.map(b => b.tx.slice(0, 8)))}（記 told ${told}）→ 真點他：${J(seq.map(x => (x.quote ? '「' : '') + x.text.slice(0, 10) + (x.hold ? '〔舉〕' : '') + (x.play ? '▶' : '')))}` +
        `（第一泡 ${seq[0] && seq[0].cat}、舉著 ${lift}、沒有委託那幾句 ${!seq.some(x => askTx.includes(x.text))}）；最後一泡 ${J(lb && { tapend: lb.tapend, pe: lb.pe, top: lb.top })}、點了收 ${!end1}；` +
        `記成講過 ${tv1.first}／認識 ${tv1.met}（存檔 ${ls1.first}／${ls1.met}）；細條再點 ${J(bar2.map(b => b.tx.slice(0, 8)))}；再點他 ${seq3.length} 泡（委託三段 ${seq3[0] && seq3[0].text === L.open}）；${errTxt(page)}`);
    } catch (e) { record('U45', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U46：認識熟客了＝熟客介紹不講 ----------------
  if (want('U46')) {
    const intro = page => C(page, () => window.DipLabContent.crowdUi);
    const ownerSaid = (page, tx, ms) => until(page, t => { const c = window.__lab.crowd.talk(); return !!(c && c.who === 'owner' && c.text === t); }, tx, ms);
    const one = async (o) => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&crowd=1' + (o.fast ? '&fast=1' : '')), seed: { pos: 3, money: 3000 }, seen: Object.assign({}, SEEN2, { crowdIntro: false, expertIntro: !o.expert }), v8off: !!o.v8off, wait: 800, patch: REGS9(o.met, true) });
        const U = await intro(page);
        // 開店那一位「今天幫你留了一張」可能先佔了這一位（一位一則）：跳下一位再讓熟客進店（同 e2e-crowd LC10）
        await C(page, () => window.__lab.jump(window.__lab.run.pos + 1)); await waitScreen(page, 'night', 20000); await sleep(1200);
        await clear9(page);
        await C(page, () => window.__lab.crowd.spawn('akai', 'c-rock', { freeze: true }));
        //   不加速＝老闆「今天幫你留了一張」、主線客人開場白都等點（.ds-say.wait）、擋著安靜＝熟客介紹永遠輪不到：邊等邊點掉（等於玩家點了它們）；
        //   講了或記成看過（＝ui.js 那則判斷跑過了）就停
        const hintRan = async (tx, key, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) {
          const v = await C(page, ([t, k]) => { const c = window.__lab.crowd.talk(); return { said: !!(c && c.who === 'owner' && c.text === t), seen: !!window.__lab.save.seen[k] }; }, [tx, key]); if (v.said || v.seen) return v.said;
          if (!o.fast) { const ow = await box(page, '.ds-say.wait:not(.chat)'); if (ow) { await sleep(500); await page.touchscreen.tap(ow.cx, ow.cy); } }
          await sleep(250); } return false; };
        const saidIntro = (await hintRan(U.intro, 'crowdIntro', 15000)) || await ownerSaid(page, U.intro, 1500);
        const seenIntro = await C(page, () => !!window.__lab.save.seen.crowdIntro);
        let ex = null;
        if (o.expert) {
          // 一位一則（S3）：不加速時這一位已經講過「今天幫你留了一張」＝這一位不再講別則 → 換下一位再讓周姐進門
          await C(page, () => window.__lab.crowd.close());
          await C(page, () => window.__lab.jump(window.__lab.run.pos + 1)); await waitScreen(page, 'night', 20000); await sleep(1200);
          await clear9(page);
          await C(page, () => window.__lab.crowd.spawn('zhoujie', 'c-world', { freeze: true }));
          const said = (await hintRan(U.expertIntro, 'expertIntro', 15000)) || await ownerSaid(page, U.expertIntro, 1500);
          await opaque(page, '.ds-say.chat'); await shot9(page, 'v2-expert', w, h);
          const b = await bub9(page), t0 = Date.now();
          const gone = await until(page, t => { const c = window.__lab.crowd.talk(); return !(c && c.text === t); }, U.expertIntro, 13500);
          ex = { said, tapend: b && b.tapend, pe: b && b.pe, gone, ms: Date.now() - t0, seen: await C(page, () => !!window.__lab.save.seen.expertIntro), f1: await C(page, () => JSON.stringify(((window.__lab.save.v8 || {}).f1) || null)) };
        }
        const v8 = await C(page, () => !!window.__lab.run.v8);
        return { saidIntro, seenIntro, ex, v8, err: errs(page).length, et: errTxt(page) };
      } catch (e) { return { ex0: e.stack }; } finally { await ctx.close(); }
    };
    const a = await one({ met: true, expert: true }), b = await one({ met: false, fast: true }), c = await one({ met: true, fast: true, v8off: true });
    const aOk = !a.ex0 && a.v8 && !a.saidIntro && a.seenIntro && !!a.ex && a.ex.said && !a.ex.tapend && a.ex.pe === 'none' && a.ex.gone && a.ex.seen && !a.err;
    const bOk = !b.ex0 && b.v8 && b.saidIntro && b.seenIntro && !b.err;
    const cOk = !c.ex0 && !c.v8 && c.saidIntro && c.seenIntro && !c.err;
    record('U46', size, aOk && bOk && cOk, `認識小魚（v8）：熟客介紹講了 ${a.saidIntro}（不該）、記成看過 ${a.seenIntro}；周姐那則 ${J(a.ex)}（照講、計時自己收）${a.ex0 ? ' 例外 ' + a.ex0 : ''}；` +
      `沒認識（v8）：講了 ${b.saidIntro}、記 ${b.seenIntro}${b.ex0 ? ' 例外 ' + b.ex0 : ''}；認識小魚（v8 關）：講了 ${c.saidIntro}、記 ${c.seenIntro}${c.ex0 ? ' 例外 ' + c.ex0 : ''}；${a.et || ''}／${b.et || ''}／${c.et || ''}`);
  }

  // ---------------- U47：點熟客的一般聊天最後一泡等點、點了不穿到店裡 ----------------
  if (want('U47')) {
    const one = async fast => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&crowd=1' + (fast ? '&fast=1' : '')), seed: { pos: 3, money: 3000 }, seen: SEEN2, wait: 1500, patch: REGS9(true, true) });
        await clear9(page); await acts9(page);
        const slot = await C(page, () => window.__lab.crowd.spawn('akai', 'c-rock', { freeze: true })); await sleep(600);
        await tapHot(page, `h => h.id === 'cw-${slot}'`);
        await talkNow(page);
        const seq = await walk9(page);
        await opaque(page, '.ds-say.chat');
        const b1 = await bub9(page);
        if (!fast) await shot9(page, 'v3-last', w, h);
        let r = { seq, b1 };
        if (!fast) {
          await sleep(12800);
          const b2 = await bub9(page), s2 = await C(page, () => window.__lab.crowd.talk());
          await C(page, () => { window.__acts = []; });
          const pt = b2 ? (b2.under && b2.under.onBub ? b2.under : { x: b2.cx, y: b2.cy }) : null;
          if (pt) await page.touchscreen.tap(pt.x, pt.y);
          await sleep(800);
          const after = await C(page, () => ({ acts: (window.__acts || []).map(x => x.id || x.a), chat: !!window.__lab.crowd.talk(), bub: !!document.querySelector('.ds-say.chat'), info: !!document.querySelector('#cardInfoMask'), drawer: !!document.querySelector('.ec-drawer'), scr: window.__lab.screen() }));
          // 路人：也等點
          await clear9(page);
          const ps = await C(page, () => window.__lab.crowd.spawn('passer1', 'c-soul', { freeze: true })); await sleep(600);
          const hp = await tapHot(page, `h => h.id === 'cw-${ps}'`);
          await talkNow(page); await sleep(300);
          const pb = await bub9(page), pc = await C(page, () => window.__lab.crowd.talk());
          await C(page, () => window.__lab.crowd.close());
          r = Object.assign(r, { b2, s2, under: b2 && b2.under, after, passer: { hot: !!hp, who: pc && pc.who, wait: !!(pc && pc.wait), tapend: !!(pb && pb.tapend) } });
        } else {
          const t0 = Date.now();
          const gone = await until(page, () => !window.__lab.crowd.talk(), null, 5000);
          r.gone = gone; r.ms = Date.now() - t0;
        }
        r.err = errs(page).length; r.et = errTxt(page);
        return r;
      } catch (e) { return { ex: e.stack }; } finally { await ctx.close(); }
    };
    const a = await one(false), f = await one(true);
    const last = a.seq && a.seq[a.seq.length - 1];
    const aOk = !a.ex && !!last && last.wait && !last.more && a.b1 && a.b1.tapend && a.b1.pe === 'auto' && a.b1.top && !!a.b2 && a.b2.tapend && !!a.s2 && a.s2.i === last.i &&
      !!a.after && !a.after.acts.length && !a.after.chat && !a.after.bub && !a.after.info && !a.after.drawer && a.after.scr === 'night' &&
      a.passer.hot && a.passer.who === 'passer' && a.passer.wait && a.passer.tapend && !a.err;
    const fl = f.seq && f.seq[f.seq.length - 1];
    const fOk = !f.ex && !!fl && !fl.wait && f.b1 && !f.b1.tapend && f.b1.pe === 'none' && f.gone && !f.err;
    record('U47', size, aOk && fOk, `不加速：阿凱 ${a.seq ? a.seq.length : '?'} 泡、最後一泡 ${J(a.b1 && { tapend: a.b1.tapend, pe: a.b1.pe, top: a.b1.top })}、12.8 秒後還在 ${!!(a.s2 && last && a.s2.i === last.i)}；` +
      `點那一泡（底下 ${a.under ? a.under.id + '、在泡泡下 ' + a.under.onBub : '沒有熱點'}）→ ${J(a.after)}；路人 ${J(a.passer)}${a.ex ? ' 例外 ' + a.ex : ''}；` +
      `?fast=1：最後一泡 ${J(f.b1 && { tapend: f.b1.tapend, pe: f.b1.pe })}、${f.ms} ms 自己收 ${f.gone}${f.ex ? ' 例外 ' + f.ex : ''}；${a.et || ''}／${f.et || ''}`);
  }

  // ---------------- U48：保證段沒聽到不進存檔 ----------------
  if (want('U48')) {
    const out = {};
    // (a) 委託講到第三段（v8.5 X8：第三段才記 told；原本第二段）→ 存檔；重新整理 → 再點他＝只講保證段，第一泡出現才記
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);
        await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: (run, s) => { s.settings.sound = true; } });
        const A = await askV(page), L = A.lines;
        const reg = await waitRegular(page, A.who); await sleep(800);
        await tapHot(page, `h => h.action === 'talk:${A.who}'`); await talkNow(page);
        await tapBox(page, '.ds-say.chat', 10, 8);
        await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.hint, 4000); await sleep(400);
        await tapBox(page, '.ds-say.chat', 10, 8);
        await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.ini, 4000); await sleep(400);
        const mid = await lsTv(page, A.who), midMem = await tvMet(page, A.who);
        await openTitle(page, Q('&crowd=1')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(1200);
        const re = await lsTv(page, A.who), reMem = await tvMet(page, A.who);
        // 重新整理後這一位他已經進過門（ask.done）＝不會再自己進來：導演直接把他擺進店裡（同 U45）；老闆等點那句先點掉
        for (let i = 0; i < 4; i++) { const ow = await box(page, '.ds-say.wait:not(.chat)'); if (!ow) break; await sleep(500); await page.touchscreen.tap(ow.cx, ow.cy); await sleep(400); }
        const slot2 = await C(page, who => { const c = window.__lab.crowd; c.freezeAt([]); return c.spawn(who, 'c-rock', { freeze: true }); }, A.who); await sleep(600);
        const reg2 = !!slot2;
        await tapHot(page, `h => h.id === 'cw-${slot2}'`); await talkNow(page);
        const s1 = await C(page, () => window.__lab.crowd.talk()), shown = await tvMet(page, A.who);
        const seq = await chatSeq(page, 12);
        await C(page, () => window.__lab.crowd.next()); await sleep(400);
        const done = await lsTv(page, A.who);
        out.a = { reg: !!reg && !!reg2, mid, midMem, re, reMem, s1: s1 && { cat: s1.cat, hold: s1.hold, tx: s1.text.slice(0, 10) }, shown, n: seq.length, done, askIn: seq.some(x => [L.open, L.openMute, L.hint, L.ini].includes(x.text)), err: errs(page).length, et: errTxt(page) };
        out.a.ok = out.a.reg && mid.told && !mid.first && !mid.met && !midMem.first && !midMem.met && !re.first && !re.met && re.told && !reMem.first && !reMem.met &&
          !!s1 && ['hello', 'trivia'].includes(s1.cat) && !!s1.hold && shown.first && shown.met && !out.a.askIn && done.first && done.met && !out.a.err;
      } catch (e) { out.a = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    // (b) 委託三段聽完直接按「下一位」
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);
        await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: (run, s) => { s.settings.sound = true; } });
        const A = await askV(page), L = A.lines;
        const reg = await waitRegular(page, A.who); await sleep(800);
        await tapHot(page, `h => h.action === 'talk:${A.who}'`); await talkNow(page);
        await tapBox(page, '.ds-say.chat', 10, 8); await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.hint, 4000);
        await tapBox(page, '.ds-say.chat', 10, 8); await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.ini, 4000); await sleep(300);
        const s3 = await C(page, () => window.__lab.crowd.talk());
        await jsClick(page, '.lb-night [data-a=go]');
        const duel = await duelReady(page, 30000);
        const ls = await lsTv(page, A.who);
        out.b = { reg: !!reg, s3: s3 && s3.text === L.ini && s3.more, duel, ls, err: errs(page).length, et: errTxt(page) };
        out.b.ok = out.b.reg && out.b.s3 && duel && ls.told && !ls.first && !ls.met && !ls.said.length && !out.b.err;
      } catch (e) { out.b = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    // (c) 一般熟客第一次點、冷知識還在載（trivia.json 卡住）就收掉
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        let release = null; const gate = new Promise(r => { release = r; });
        await page.route(/\/trivia\.json(\?|$)/, async r => { await gate; await r.continue().catch(() => {}); });
        await start(page, { q: Q('&crowd=1'), seed: { pos: 3, money: 3000 }, seen: SEEN2, wait: 200 });
        await clear9(page);
        const n0 = await C(page, () => (window.__lab.crowd.regulars() || {}).n | 0);
        const slot = await C(page, () => window.__lab.crowd.spawn('xiaoyu', 'c-citypop', { freeze: true })); await sleep(250);
        await tapHot(page, `h => h.id === 'cw-${slot}'`); await sleep(250);
        const pend = await C(page, () => { const t = window.__lab.crowd.talk(); return !!(t && t.pending); });
        await C(page, () => window.__lab.crowd.close()); await sleep(100);
        release(); await sleep(1500);
        const r1 = await C(page, () => { const r = window.__lab.crowd.regulars() || {}; return { n: r.n | 0, first: !!(r.tv && r.tv.first), said: ((r.tv && r.tv.said) || []).length, met: !!(r.met && r.met.xiaoyu) }; });
        const loaded = await C(page, () => performance.getEntriesByType('resource').some(e => /trivia\.json/.test(e.name) && e.responseEnd > 0));
        // 再點她：保證段照講、出現才記
        await sleep(2200);
        await tapHot(page, `h => h.id === 'cw-${slot}'`); await talkNow(page);
        const s1 = await C(page, () => window.__lab.crowd.talk()), r2 = await C(page, () => { const r = window.__lab.crowd.regulars() || {}; return { first: !!(r.tv && r.tv.first), met: !!(r.met && r.met.xiaoyu) }; });
        await C(page, () => window.__lab.crowd.close());
        out.c = { pend, n0, r1, loaded, s1: s1 && { cat: s1.cat, hold: s1.hold }, r2, err: errs(page).length, et: errTxt(page) };
        out.c.ok = pend && loaded && r1.n === n0 + 1 && !r1.first && !r1.said && !r1.met && !!s1 && !!s1.hold && r2.first && r2.met && !out.c.err;
      } catch (e) { out.c = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    record('U48', size, out.a.ok && out.b.ok && out.c.ok, `(a) 第三段時存檔 ${J(out.a.mid)}／記憶體 ${J(out.a.midMem)} → 重新整理 ${J(out.a.re)} → 再點他第一泡 ${J(out.a.s1)}、出現當下 ${J(out.a.shown)}、委託那幾句 ${out.a.askIn}、講完存檔 ${J(out.a.done)}${out.a.ex ? ' 例外 ' + out.a.ex : ''}（${out.a.ok}）；` +
      `(b) 三段聽完按下一位：開打 ${out.b.duel}、存檔 ${J(out.b.ls)}${out.b.ex ? ' 例外 ' + out.b.ex : ''}（${out.b.ok}）；` +
      `(c) 冷知識還在載就收：等中 ${out.c.pend}、載到 ${out.c.loaded}、regulars ${out.c.n0}→${J(out.c.r1)}；再點 ${J(out.c.s1)} → ${J(out.c.r2)}${out.c.ex ? ' 例外 ' + out.c.ex : ''}（${out.c.ok}）；${out.a.et || ''}`);
  }

  // ---------------- U49：流派那則等經濟抽屜收掉；askLikeBuy 只算開著的委託 ----------------
  if (want('U49')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 3, money: 1000 }, seen: { unlockHint: false }, wait: 50 });
      await C(page, () => { window.__u9t = []; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('lb-toast')) window.__u9t.push({ tx: n.textContent, drawer: !!document.querySelector('.ec-drawer') }); }))).observe(document.body, { childList: true, subtree: true }); });
      const pre = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine; return { v8: !!r.v8, round: r.round, nx: E.TIER_BEATS[r.ace] }; });
      const lockTx = await C(page, nx => window.DipLabContent.trial.ui.lockHint.replace('{title}', window.DipLabContent.aceTitle[nx]), pre.nx);
      await jsClick(page, '.lb-bagline [data-a=bag]');                // 面板擋著（流派那則輪詢等它）
      await page.waitForSelector('.lb-sheet.float', { timeout: 5000 }).catch(() => {});
      await C(page, () => { window.DipLabEcon.openBin('jazz'); });
      await drawerReady(page);
      await C(page, () => { const s = document.querySelector('.lb-sheet.float'); if (s) s.remove(); });   // 面板收掉、抽屜還開著（rev4 p2b 那條路）
      await sleep(2600);
      const inD = await C(page, () => ({ seen: !!window.__lab.save.seen.unlockHint, drawer: !!document.querySelector('.ec-drawer'), t: window.__u9t.slice() }));
      await shot9(page, 'v5-drawer', w, h);
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer'), null, 5000);
      const got = await until(page, t => [...document.querySelectorAll('.lb-toast')].some(e => e.textContent.includes(t)), lockTx, 4000);
      await sleep(300); await shot9(page, 'v5-after', w, h);
      const aft = await C(page, () => ({ seen: !!window.__lab.save.seen.unlockHint, t: window.__u9t.slice() }));
      const lockIn = inD.t.filter(x => x.tx.includes(lockTx));
      const lockAll = aft.t.filter(x => x.tx.includes(lockTx));
      // askLikeBuy（頁面裡的引擎、複本）：委託開著買像的＝＋1；交件之後再買另一張像的＝不加
      const lk = await C(page, () => {
        const E = window.DipLabEngine, Cn = window.DipLabContent, r0 = window.__lab.run;
        const r = JSON.parse(JSON.stringify(r0)); E.jumpTo(r, Cn, 9);
        const A = r.ask; if (!A || A.state !== 'open' || !Array.isArray(A.like) || A.like.length < 2) return { skip: true, ask: !!A };
        r.money += 99999; const [x1, x2] = A.like, bin = A.bin, n = () => (r.stats.v8 || {}).askLikeBuy | 0;
        const e1 = E.choose(r, Cn, { type: 'buy', key: bin, cardId: x1 }), n1 = n();
        E.choose(r, Cn, { type: 'buy', key: bin, cardId: A.id }); const sw = E.askView(r, Cn).swap[0]; E.choose(r, Cn, { type: 'askGive', cardId: sw });
        const on2 = (r.shop.bins[bin] || []).includes(x2), e2 = on2 ? E.choose(r, Cn, { type: 'buy', key: bin, cardId: x2 }) : null;
        return { n1, st: A.state, on2, ok2: !!(e2 && e2.ok), n2: n(), e1: e1.ok };
      });
      const lkOk = !lk.skip && lk.e1 && lk.n1 === 1 && lk.st === 'done' && lk.on2 && lk.ok2 && lk.n2 === 1;
      const ok = pre.v8 && pre.round === 1 && !inD.seen && inD.drawer && !lockIn.length && got && aft.seen && lockAll.length === 1 && !lockAll[0].drawer && lkOk && !errs(page).length;
      record('U49', size, ok, `第 1 輪（下一派 ${pre.nx}）：面板收掉、抽屜開著 2.6 秒＝流派那則 ${lockIn.length} 次、記看過 ${inD.seen}（都不該）；關抽屜＝出了 ${got}（${lockAll.length} 次、出的時候抽屜 ${lockAll[0] && lockAll[0].drawer}）、記看過 ${aft.seen}；` +
        `askLikeBuy：開著買像的 ${lk.n1}、交件（${lk.st}）後再買另一張（架上 ${lk.on2}、買到 ${lk.ok2}）＝${lk.n2}（要 1）${lk.skip ? ' 推不到委託 ' + J(lk) : ''}；${errTxt(page)}`);
    } catch (e) { record('U49', size, false, 'exception ' + e.stack); }
    await ctx.close();

    // ---------------- U49b：委託換籤面板：上場五張排最前面 ----------------
    const { ctx: c2, page: p2 } = await page8(browser, w, h);
    try {
      await start(p2, { q: Q(''), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1200, patch: (run, s, Cn, E) => {
        // 上場那五張挑包包後面的（不是王牌、不是頂點卡）：排序要看得出來
        const ac = new Set(Object.values(Cn.aces || {}).concat(run.aceId ? [run.aceId] : [])), cd = id => (Cn.cards || {})[id] || (Cn.cardsById || {})[id] || {};
        const pool = run.bag.filter(id => !ac.has(id) && !cd(id).tier);
        const lu = pool.slice(-5); run.lineup = lu; run.bench = []; run.lineupDue = false;
      } });
      const pre = await C(p2, () => { const r = window.__lab.run; return { lu: Array.isArray(r.lineup) ? r.lineup.slice() : null, bag: r.bag.slice() }; });
      const A = await askV(p2), sc0 = await noScroll(p2);
      await C(p2, b => { window.DipLabEcon.openBin(b); }, A.bin);
      await drawerReady(p2); await sleep(600);
      const ti = await flipTo(p2, A.id);
      await tapBox(p2, '.ec-drawer .ec-one [data-a=buy]');
      await until(p2, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askGot'); }, null, 4000); await sleep(700);
      await tapBox(p2, '.ec-drawer [data-a=askGive]');
      await until(p2, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askSwap'); }, null, 4000); await sleep(600);
      const pn = await C(p2, () => {
        const d = document.querySelector('.ec-drawer'), dr = d.getBoundingClientRect();
        const tiles = [...d.querySelectorAll('[data-a=apick]')].map(b => { const r = b.getBoundingClientRect(); return { id: b.getAttribute('data-cid'), lu: (b.querySelector('.ec-lu') || {}).textContent || '', vis: r.top >= dr.top - 0.5 && r.bottom <= dr.bottom + 0.5 && r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 }; });
        return { tiles, onTag: ((window.DipLabContent.lineup || {}).ui || {}).onTag || '' };
      });
      await opaque(p2, '.ec-drawer'); await shot9(p2, 'v6-swap', w, h);
      const sc = await noScroll(p2), fit = await drawerFit(p2);
      const ids = pn.tiles.map(t => t.id), lu = pre.lu || [];
      const bag2 = await C(p2, () => window.__lab.run.bag.slice());     // 買進委託那張之後的包包（面板照這個排）
      const wantOrder = bag2.filter(id => lu.includes(id)).concat(bag2.filter(id => !lu.includes(id)));
      const first5 = pn.tiles.slice(0, lu.length);
      const ok = lu.length === 5 && ti >= 0 && J(ids) === J(wantOrder) && first5.every(t => lu.includes(t.id) && t.lu === pn.onTag && t.vis) && pn.tiles.slice(lu.length).every(t => !lu.includes(t.id)) &&
        J(pre.bag.slice(0, 5)) !== J(first5.map(t => t.id)) && scrollOk(sc0) && sc.docY <= 1 && sc.docX <= 1 && drawerOk(fit) && !errs(p2).length;
      // 抽屜開著時 #app（overflow:hidden）本來就把底下包包那條擠出去（抽屜剛開就 51 px，跟 V6 排序無關）：量「頁面不捲＋抽屜裝得下」，開抽屜前的店面量 scrollOk
      record('U49b', size, ok, `上場 ${J(lu)}（包包 ${pre.bag.length} 張；前五張 ${J(pre.bag.slice(0, 5))}）；換籤面板順序 ${J(ids)}（要 ${J(wantOrder)}）；前五格 ${J(first5.map(t => t.lu + (t.vis ? '' : '〔看不到〕')))}；開抽屜前捲動 ${J(sc0)}、面板頁面 ${J({ docY: sc.docY, docX: sc.docX })}、抽屜 ${J(fit)}、翻到第 ${ti} 張；${errTxt(p2)}`);
    } catch (e) { record('U49b', size, false, 'exception ' + e.stack); }
    await c2.close();
  }
}

// ===================================================================================== 第十部分（v8.5 施工棒 U10：MAIN.md 第六輪 X1–X11；施工筆記 dev/v8/build/NOTES-U10.md；截圖 V8_SHOTS10，預設 scratchpad v8/u10/shots/e2e）
//   U50 X1「！」一定先講委託（出貨數字、seed 20261107 第 8 位＝第 2 輪委託那一位、一般客人那格〔切磋只開在一般那三格〕；帶委託那位＋__lab.crowd.enc 叫他同時想找你切磋）：
//       (a) 保證段沒講過：真點他＝第一泡委託第一段、邀請面板沒開，整串（委託三段＋保證段）講完都沒開；第三段出現＝「！」收、存檔 told；點最後一泡收掉 → 再點他＝切磋那句（encDare）＋面板
//       (b) 保證段講過了：委託三段（沒面板）→ 再點＝切磋；(c) 細條聽過（told）而保證段沒講：點他＝保證段（V1；沒有委託那幾句、沒面板）→ 再點＝切磋
//   U51 X2 泡泡擺放（第 9 位委託開著、&crowd=1；點不是委託那位的熟客，九個停留點、第一泡與最後一泡）：不蓋 ♪（.np-ic 外框＋點擊區上 4／右 12／下 5）、不蓋委託那一箱（中心或 >40%）、
//       不蓋說話的人（cw- 熱點 >25%）；在畫面裡、不捲、0.8 秒內不跳；__lab.crowd.bubAvoid() 回 ♪ 那一框＋委託那箱。v8 關（沒有快照）＝bubAvoid null（泡泡照現行擺）
//       （v8.6 Y2：♪ 是 .off 不用讓 → 這項開聲音〔假播放器〕量 ♪ 亮著的時候、每一格 ♪ 都要亮著；第一泡跟最後一泡同一側）
//   U52 X3（不加速）：點熟客聊天的最後一泡 20 秒（C.crowd.bubble.holdMore）沒點＝整段收，chatTill 跟著到；它在的時候沒有別的泡泡（老闆那句）、吐司；
//       委託第一段（等點、後面還有）過了 holdMore 照在
//   U53 X4：等點的最後一泡，Enter（焦點在頁面）、空白鍵（焦點在泡泡）都收得掉；收掉那一下沒點到店裡；v8 關也一樣（X6 防誤點例外）
//   U54 X5／X8：(a) ?fast=1、委託講過了而保證段沒講＝保證段最後一泡 .tapend、吃點、照計時自己收；
//       (b) 不加速、點他講到第二段：「！」還在、存檔沒 told → 重新整理 → 他在店裡照掛「！」、再點他＝委託三段重講，第三段出現才記 told、「！」收；(c) 細條：v8.6 Y3 起也是第三段才記 told（第二段沒記）
//   U55 X7／X9：(a) 認識周姐（regulars.met 有 zhoujie）＝v8 開著周姐進店不講 expertIntro、記成看過；v8 關＝照講；
//       (b) 不加速、點老闆 →「聊聊」：最後一泡等點（.tapend、吃點、■、12 秒後還在、點了收、沒點到店裡）；老闆第一次的提示（熟客介紹）照舊計時（沒有 .tapend、自己收）
//       v8.6 Y4：(b) 只在 v8 開著時；v8 關（存檔拿掉 run.v8）＝聊聊最後一泡照舊計時（沒有 .tapend、自己收）→ 新的 U60
//   U56 X10：等點的最後一泡右下角小方塊 ■（::before 5×5、深色、content 空字串、不進 textContent、不碰字），有 ▼ 的泡泡沒有；會閃（dsNx），減少動態＝不閃；
//       字級照 12px、不橫向溢出、泡泡在畫面裡（四尺寸）；路人那句最後一泡也有
const SHOTS10 = process.env.V8_SHOTS10 || '/tmp/claude-0/s/913273823859/scratchpad/v8/u10/shots/e2e';
try { fs.mkdirSync(SHOTS10, { recursive: true }); } catch (_) {}
const shot10 = (page, name, w, h) => page.screenshot({ path: `${SHOTS10}/u10-${name}-${w}x${h}.png` }).catch(() => {});
// 存檔的 save.regulars：met＝認識哪幾位、first＝保證段講過了；順便開聲音（假播放器）
const REGS10 = (met, first) => `(run, s) => { s.settings.sound = true; s.regulars = { v: 1, n: 3, met: ${J(Object.fromEntries((met || []).map(k => [k, { talks: 2, againAt: '', seen: {} }])))}, seen: { passer: [], owner: {} }, enc: { offered: 0, fought: 0, won: 0, lost: 0 }, tv: { first: ${!!first}, said: [] } }; }`;
const sheet10 = page => C(page, () => !!document.querySelector('.lb-sheet.float.enc'));
const mk10 = page => C(page, () => document.querySelectorAll('.cw-askmk').length);
const told10 = page => C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); return { ls: !!(s.v8 && s.v8.told), mem: !!(window.__lab.save.v8 && window.__lab.save.v8.told) }; });
// 老闆等點的那句（不是聊天）先點掉
const ownerOff10 = async page => { for (let i = 0; i < 4; i++) { const ow = await box(page, '.ds-say.wait:not(.chat)'); if (!ow) return; await sleep(500); await page.touchscreen.tap(ow.cx, ow.cy); await sleep(300); } };
// 等他變成邀請中（UI.enc roam）、站在店裡沒在走
async function roam10(page, who, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const v = await C(page, who => { const e = window.__lab.crowd.enc(), sl = (window.__lab.crowd.state().slots || []).find(x => x.on && x.who === who && !x.walking && !x.hidden); return { ph: e && e.ui && e.ui.phase, sl: sl ? sl.slot : null }; }, who);
    if (v.ph === 'roam' && v.sl) return v.sl;
    await ownerOff10(page); await sleep(250);
  }
  return null;
}
// 真點他（他在逛：點下去沒開聊就等他停下來再點，最多三次）
async function tapWho10(page, who) {
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 30; i++) { const ok = await C(page, who => !!(window.__lab.crowd.state().slots || []).find(x => x.on && x.who === who && !x.walking && !x.hidden), who); if (ok) break; await sleep(200); }
    const p = await tapHot(page, `h => h.action === 'talk:${who}'`);
    if (p && await until(page, who => { const t = window.__lab.crowd.talk(); return !!(t && t.who === who); }, who, 2500)) { await talkNow(page); return p; }
  }
  return null;
}
// 一泡一泡真點（點 ▼ 泡泡），每一泡記：分類、字、面板、「！」、told；停在最後一泡（不點它）
async function steps10(page, n = 14) {
  const seq = [];
  for (let g = 0; g < n; g++) {
    const s = await C(page, () => window.__lab.crowd.talk()); if (!s || !s.text) break;
    seq.push({ i: s.i, cat: s.cat, text: s.text, hold: s.hold || null, more: !!s.more, wait: !!s.wait, sheet: await sheet10(page), mk: await mk10(page), told: await told10(page) });
    if (!s.more) break;
    await tapBox(page, '.ds-say.chat', 10, 8);
    await until(page, i => { const t = window.__lab.crowd.talk(); return !!(t && t.i > i); }, s.i, 3000); await sleep(250);
  }
  return seq;
}
// 泡泡量尺（U51）：♪、委託那一箱、說話的人、出畫面、捲動
const MEAS10 = () => {
  const e = [...document.querySelectorAll('.ds-say.chat')].pop(); if (!e) return null;
  const r = e.getBoundingClientRect(), ov = q => Math.max(0, Math.min(r.right, q.r) - Math.max(r.left, q.l)) * Math.max(0, Math.min(r.bottom, q.b) - Math.max(r.top, q.t));
  const ic = document.querySelector('.np-ic'); let np = 0, npOn = false;
  // v8.6 Y2：♪ 是 .off（聲音或背景音樂關：灰、點不了）＝不用讓，不算
  if (ic && getComputedStyle(ic).display !== 'none' && !ic.classList.contains('off')) { const q = ic.getBoundingClientRect(); if (q.width > 0) { npOn = true; np = ov({ l: q.left, t: q.top - 4, r: q.right + 12, b: q.bottom + 5 }); } }
  const st = window.__lab.stage, sh = st.shop, hs = st.hotspots() || [], A = window.DipLabEngine.askView(window.__lab.run, window.DipLabContent);
  const css = id => { const h0 = hs.find(x => x.id === id); if (!h0 || h0.gone) return null; const q = sh.hotRect(id); return q && q.width > 0 ? { l: q.left, t: q.top, r: q.right, b: q.bottom } : null; };
  let ask = null;
  if (A && A.live && A.state === 'open') { const q = css('bin:' + A.bin); if (q) { const cx = (q.l + q.r) / 2, cy = (q.t + q.b) / 2; ask = { frac: +(ov(q) / ((q.r - q.l) * (q.b - q.t))).toFixed(2), center: cx > r.left && cx < r.right && cy > r.top && cy < r.bottom }; } }
  const ch = window.__lab.crowd.talk(), q = ch ? css('cw-' + ch.id) : null, self = q ? +(ov(q) / ((q.r - q.l) * (q.b - q.t))).toFixed(2) : null, de = document.documentElement;
  return { box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], np: Math.round(np), npOn, ask, self, side: e.classList.contains('side') ? (e.classList.contains('sl') ? 'L' : 'R') : 'top',
    inView: r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, scroll: Math.max(0, de.scrollHeight - innerHeight, de.scrollWidth - innerWidth) };
};
const bad10 = m => !m || m.np > 0 || !!(m.ask && (m.ask.center || m.ask.frac > 0.4)) || m.self == null || m.self > 0.25 || !m.inView || m.scroll > 1;
// v8.6 U11b（NOTES-U11b）：同一串最後一泡換了邊（Y2：第一泡那一側放不下、會蓋 ♪、會蓋說話的人或那一箱中心才准換）＝量「留在第一泡那一側」放不放得下：
//   把最後一泡複製一顆（拿掉 side／窄寬，照 shop.js 聊天泡泡的寬：泡泡層寬 ≤400＝150、摘句 220，其他 260），擺在第一泡那一側（頭頂＝第一泡下緣往上、水平夾在泡泡層裡；
//   身體右／左＝第一泡那一邊的外緣、垂直置中），出泡泡層（上下左右各留 2 px，同 shop.js）、蓋 ♪（含點擊區，同 MEAS10）、蓋說話的人 >25%、蓋那一箱中心＝放不下（換邊合理）；都沒有＝放得下（不該換）
const KEEP11B = ([fb, fs]) => {
  const e = [...document.querySelectorAll('.ds-say.chat')].pop(); if (!e || !fb) return null;
  const ovl = e.closest('.ds-overlay') || e.parentNode, S = ovl.getBoundingClientRect(), t0 = window.__lab.crowd.talk();
  const cw = ovl.clientWidth <= 400 ? (t0 && t0.quote ? 220 : 150) : 260;
  const c = e.cloneNode(true); c.classList.remove('side', 'sl', 'sr'); c.style.maxWidth = cw + 'px'; c.style.left = '0px'; c.style.top = '0px'; c.style.visibility = 'hidden'; c.style.transform = 'none';
  e.parentNode.appendChild(c); const cr = c.getBoundingClientRect(), w = cr.width, h = cr.height; c.remove();
  const st = window.__lab.stage;
  let b;
  if (fs === 'top') { let l = (fb[0] + fb[2]) / 2 - w / 2; l = Math.max(S.left + 2, Math.min(l, S.right - 2 - w)); b = [l, fb[3] - h, l + w, fb[3]]; }
  else { const cy = (fb[1] + fb[3]) / 2; b = fs === 'R' ? [fb[0], cy - h / 2, fb[0] + w, cy + h / 2] : [fb[2] - w, cy - h / 2, fb[2], cy + h / 2]; }
  const ov = q => Math.max(0, Math.min(b[2], q.r) - Math.max(b[0], q.l)) * Math.max(0, Math.min(b[3], q.b) - Math.max(b[1], q.t));
  const out = b[0] < S.left + 1.5 || b[2] > S.right - 1.5 || b[1] - 1 < S.top + 2 || b[3] > S.bottom - 1.5;
  const ic = document.querySelector('.np-ic'); let np = 0;
  if (ic && getComputedStyle(ic).display !== 'none' && !ic.classList.contains('off')) { const q = ic.getBoundingClientRect(); np = ov({ l: q.left, t: q.top - 4, r: q.right + 12, b: q.bottom + 5 }); }
  const sh = st.shop, hs = st.hotspots() || [], A = window.DipLabEngine.askView(window.__lab.run, window.DipLabContent);
  const css = id => { const h0 = hs.find(x => x.id === id); if (!h0 || h0.gone) return null; const q = sh.hotRect(id); return q && q.width > 0 ? { l: q.left, t: q.top, r: q.right, b: q.bottom } : null; };
  const ch = window.__lab.crowd.talk(), q = ch ? css('cw-' + ch.id) : null, self = q ? ov(q) / ((q.r - q.l) * (q.b - q.t)) : 0;
  let askC = false; if (A && A.live && A.state === 'open') { const k = css('bin:' + A.bin); if (k) { const cx = (k.l + k.r) / 2, cy = (k.t + k.b) / 2; askC = cx > b[0] && cx < b[2] && cy > b[1] && cy < b[3]; } }
  return { b: b.map(Math.round), wh: [Math.round(w), Math.round(h)], out, np: Math.round(np), self: +self.toFixed(2), askC, fits: !out && !np && self <= 0.25 && !askC };
};
// ■（U56）：最後一泡的 ::before 與字的外框
const SQ10 = () => {
  const e = [...document.querySelectorAll('.ds-say.chat')].pop(); if (!e) return null;
  const cs = getComputedStyle(e), b = getComputedStyle(e, '::before'), r = e.getBoundingClientRect();
  const pr = r.right - (parseFloat(cs.borderRightWidth) || 0), pb = r.bottom - (parseFloat(cs.borderBottomWidth) || 0);
  const W = parseFloat(b.width) || 0, H = parseFloat(b.height) || 0, R = parseFloat(b.right) || 0, B = parseFloat(b.bottom) || 0;
  const sq = { l: pr - R - W, t: pb - B - H, r: pr - R, b: pb - B };
  const rects = []; e.querySelectorAll('.who, .tx, .src').forEach(n => { const rg = document.createRange(); rg.selectNodeContents(n); [...rg.getClientRects()].forEach(q => { if (q.width > 0 && q.height > 0) rects.push({ l: q.left, t: q.top, r: q.right, b: q.bottom }); }); });
  e.querySelectorAll('.pl').forEach(n => { const q = n.getBoundingClientRect(); rects.push({ l: q.left, t: q.top, r: q.right, b: q.bottom }); });
  const near = rects.filter(q => q.l < sq.r + 2 && q.r > sq.l - 2 && q.t < sq.b + 2 && q.b > sq.t - 2).length;
  const tx = e.querySelector('.tx');
  return { tapend: e.classList.contains('tapend'), more: e.classList.contains('more'), content: b.content, w: W, h: H, bg: b.backgroundColor, anim: b.animationName, sq: [sq.l, sq.t, sq.r, sq.b].map(Math.round), near,
    inBub: sq.l >= r.left && sq.r <= r.right && sq.t >= r.top && sq.b <= r.bottom, fs: tx ? getComputedStyle(tx).fontSize : null, ovx: tx ? tx.scrollWidth - tx.clientWidth : 0,
    glyph: /[■▼]/.test(e.textContent), inView: r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] };
};
const sqOk10 = (m, anim) => !!m && m.tapend && !m.more && m.content === '""' && m.w === 5 && m.h === 5 && /rgb\(17, 17, 17\)/.test(m.bg) && m.anim === anim && !m.near && m.inBub && m.fs === '12px' && m.ovx <= 0 && !m.glyph && m.inView;

async function runSizeU10(browser, w, h) {
  const size = `${w}x${h}`;

  // ---------------- U50：X1「！」一定先講委託 ----------------
  if (want('U50')) {
    const one = async o => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);
        await start(page, { q: Q('&crowd=1'), ship: true, seed: { pos: 8, money: 6000 }, seen: SEEN2, wait: 1500, patch: REGS10([], o.guar) });
        const A = await askV(page), L = A.lines, askTx = [L.open, L.openMute, L.hint, L.ini];
        const pre = { pos: await C(page, () => window.__lab.run.pos), ask: !!A && A.state, apos: A && A.pos };
        const bar = o.bar ? await bar9(page) : null;
        await C(page, who => window.__lab.crowd.enc(who), A.who);
        const sl = await roam10(page, A.who);
        const mk0 = await mk10(page);
        const t1 = await tapWho10(page, A.who); await sleep(700);
        const sh1 = await sheet10(page);
        const seq = await steps10(page);
        await opaque(page, '.ds-say.chat'); if (o.shot) await shot10(page, `x1-${o.k}-last`, w, h);
        const lastSheet = await sheet10(page);
        await tapBox(page, '.ds-say.chat', 10, 8); await sleep(700);
        const end1 = await C(page, () => window.__lab.crowd.talk()), mk1 = await mk10(page), td = await told10(page), sh2 = await sheet10(page);
        await sleep(400);
        const t2 = await tapWho10(page, A.who);
        const s2 = await C(page, () => window.__lab.crowd.talk());
        const sh3 = await until(page, () => !!document.querySelector('.lb-sheet.float.enc'), null, 3000);
        if (o.shot) { await sleep(500); await shot10(page, `x1-${o.k}-spar`, w, h); }
        return { pre, bar: bar && bar.map(b => b.tx.slice(0, 6)), roam: !!sl, mk0, t1: !!t1, sh1, seq, lastSheet, end1: !!end1, mk1, td, sh2, t2: !!t2, s2: s2 && { cat: s2.cat, tx: s2.text.slice(0, 10) }, sh3, L, askTx, err: errs(page).length, et: errTxt(page) };
      } catch (e) { return { ex: e.stack }; } finally { await ctx.close(); }
    };
    const a = await one({ k: 'a', guar: false, shot: true }), b = await one({ k: 'b', guar: true }), c = await one({ k: 'c', guar: false, bar: true });
    const isAsk = (r, x) => r.askTx.includes(x.text);
    const base = r => !r.ex && r.roam && r.t1 && !r.sh1 && r.seq.length >= 1 && r.seq.every(x => !x.sheet) && !r.lastSheet && !r.end1 && r.mk1 === 0 && r.td.ls && r.td.mem && !r.sh2 &&
      r.t2 && !!r.s2 && r.s2.cat === 'encDare' && r.sh3 && !r.err;
    const askSeq = r => r.seq.length >= 3 && [r.L.open, r.L.openMute].includes(r.seq[0].text) && r.seq[1].text === r.L.hint && r.seq[2].text === r.L.ini && r.mk0 === 1 &&
      !r.seq[1].told.ls && r.seq[1].mk === 1 && r.seq[2].told.ls && r.seq[2].mk === 0;
    const aOk = base(a) && askSeq(a) && a.seq.length > 3 && a.seq.slice(3).every(x => !isAsk(a, x) && !!x.hold);
    const bOk = base(b) && askSeq(b) && b.seq.length === 3;
    const cOk = base(c) && !!c.bar && c.bar.length === 3 && c.mk0 === 0 && c.seq.length >= 2 && c.seq.every(x => !isAsk(c, x) && !!x.hold) && ['hello', 'trivia'].includes(c.seq[0].cat);
    const sq = r => r.ex ? '例外 ' + r.ex : `第 ${r.pre.pos} 位（委託 ${r.pre.ask}、第 ${r.pre.apos} 位出）、邀請中 ${r.roam}、「！」${r.mk0}；點他 ${J(r.seq.map(x => x.cat + ':' + x.text.slice(0, 6) + (x.sheet ? '〔面板〕' : '') + (x.told.ls ? '〔told〕' : '') + '！' + x.mk))}；` +
      `第一下面板 ${r.sh1}；點最後一泡收 ${!r.end1}、「！」${r.mk1}、told ${J(r.td)}；再點他 ${J(r.s2)}、面板 ${r.sh3}；${r.et}`;
    record('U50', size, aOk && bOk && cOk, `(a) 保證段沒講過：${sq(a)}｜(b) 保證段講過了：${sq(b)}｜(c) 細條先聽過 ${J(c.bar)}：${sq(c)}`);
  }

  // ---------------- U51：X2 泡泡擺放 ----------------
  if (want('U51')) {
    const { ctx, page } = await page8(browser, w, h);
    const rows = [];
    let av = null, stops = [], who = null, A = null;
    try {
      // v8.6 Y2：♪ 是 .off 不用讓＝開聲音（假播放器）量 ♪ 亮著的時候
      await page.addInitScript(FAKE);
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1200, patch: REGS11(true) });
      A = await askV(page); who = A && A.who === 'akai' ? 'datou' : 'akai';
      av = await C(page, () => window.__lab.crowd.bubAvoid());
      stops = await C(page, () => window.__lab.stage.crowdStops().map(s => s.id).filter(id => id !== 'c-pay'));
      for (const sp of stops) {
        await clear9(page); await sleep(200);
        const slot = await C(page, ([who, sp]) => window.__lab.crowd.spawn(who, sp, { freeze: true }), [who, sp]); await sleep(600);
        const hit = slot ? await tapHot(page, `h => h.id === 'cw-${slot}'`) : null;
        if (!hit) { rows.push({ sp, tap: false }); continue; }
        await talkNow(page); await sleep(400);
        const first = await C(page, MEAS10);
        for (let g = 0; g < 8; g++) { const s = await C(page, () => window.__lab.crowd.talk()); if (!s || !s.more) break; await C(page, () => window.__lab.crowd.next()); await sleep(200); }
        await sleep(400);
        const last = await C(page, MEAS10); await sleep(800);
        const last2 = await C(page, MEAS10);
        const keep = first && last && first.side !== last.side ? await C(page, KEEP11B, [first.box, first.side]) : null;   // v8.6 U11b：換邊了＝量留在原來那邊放不放得下
        if (sp === 'c-elec') { await opaque(page, '.ds-say.chat'); await shot10(page, 'x2-elec', w, h); }
        rows.push({ sp, first, last, still: !!last && !!last2 && J(last.box) === J(last2.box), keep });
        await C(page, () => window.__lab.crowd.close()); await sleep(200);
      }
    } catch (e) { rows.push({ ex: e.stack }); }
    const e1 = errs(page).length, et = errTxt(page);
    await ctx.close();
    // v8 關（沒有快照的一趟）＝bubAvoid null
    let off = null;
    {
      const { ctx: c2, page: p2 } = await page8(browser, w, h);
      try {
        await start(p2, { q: Q('&crowd=1'), seed: { pos: 3, money: 3000 }, seen: SEEN2, v8off: true, wait: 1200, patch: REGS9(true, true) });
        await clear9(p2);
        const slot = await C(p2, () => window.__lab.crowd.spawn('akai', 'c-elec', { freeze: true })); await sleep(600);
        const hit = await tapHot(p2, `h => h.id === 'cw-${slot}'`); await talkNow(p2); await sleep(400);
        off = { v8: await C(p2, () => !!window.__lab.run.v8), av: await C(p2, () => window.__lab.crowd.bubAvoid()), hit: !!hit, m: await C(p2, MEAS10), err: errs(p2).length };
      } catch (e) { off = { ex: e.stack }; } finally { await c2.close(); }
    }
    const avOk = Array.isArray(av) && av.length === 2 && !!av[0] && !!av[0].box && av[0].box.r > av[0].box.l && !!av[1] && av[1].hot === 'bin:' + (A && A.bin);
    // v8.6 Y2：♪ 亮著、同一串同一側（v8.6 U11b：換邊只在留在原來那邊放不下時算對〔KEEP11B〕；Y8 冷知識變多之後 375 c-citypop 那串最後一段摘句在頭頂放不下）
    const badRows = rows.filter(r => r.ex || r.tap === false || bad10(r.first) || bad10(r.last) || !r.still || !r.first.npOn || (r.first.side !== r.last.side && !(r.keep && !r.keep.fits)));
    const offOk = !!off && !off.ex && !off.v8 && off.av === null && off.hit && !!off.m && off.m.inView && !off.err;
    const f = m => m ? `${m.side}${m.np ? ' ♪' + m.np : ''}${m.npOn ? '' : ' ♪沒亮'}${m.ask && (m.ask.center || m.ask.frac > 0.4) ? ' 箱' + m.ask.frac : ''}${m.self > 0.25 ? ' 人' + m.self : ''}${m.inView ? '' : ' 出畫面'}` : '無';
    record('U51', size, stops.length === 9 && rows.length === 9 && !badRows.length && avOk && offOk && !e1,
      `${who}（委託那位 ${A && A.who}、那箱 ${A && A.bin}）九個停留點：${rows.map(r => r.ex ? '例外 ' + r.ex : r.tap === false ? r.sp + ' 點不到' : `${r.sp} ${f(r.first)}／${f(r.last)}${r.still ? '' : '〔跳〕'}${r.keep ? `〔換邊：留在原邊 ${J(r.keep)}〕` : ''}`).join('、')}；` +
      `bubAvoid ${J(av)}；v8 關：${off && off.ex ? '例外 ' + off.ex : J(off && { v8: off.v8, av: off.av, np: off.m && off.m.np, side: off.m && off.m.side })}；${et}`);
  }

  // ---------------- U52：X3 等點的最後一泡 20 秒整段收 ----------------
  if (want('U52')) {
    const out = {};
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&crowd=1'), seed: { pos: 3, money: 3000 }, seen: SEEN2, wait: 300, patch: REGS9(true, true), noDaily: true });   // v8.6 Y7：不跟每日留片那句賽跑
        const hold = await C(page, () => window.DipLabContent.crowd.bubble.holdMore);
        await clear9(page);
        const slot = await C(page, () => window.__lab.crowd.spawn('akai', 'c-rock', { freeze: true })); await sleep(500);
        await tapHot(page, `h => h.id === 'cw-${slot}'`); await talkNow(page);
        const seq = await walk9(page);
        const s0 = await C(page, () => { const t = window.__lab.crowd.talk(); return t && { i: t.i, wait: t.wait, more: t.more, until: t.until, left: t.until - Date.now(), till: window.__lab.crowd.sayTill() - Date.now() }; });
        const t0 = Date.now(), log = [];
        for (;;) {
          const v = await C(page, () => { const now = Date.now(), t = window.__lab.crowd.talk();
            return { now, chat: !!t, bub: !!document.querySelector('.ds-say.chat'), till: window.__lab.crowd.sayTill() - now, other: [...document.querySelectorAll('.ds-say:not(.chat)')].map(e => e.textContent.slice(0, 10)), toast: [...document.querySelectorAll('.lb-toast:not(.out)')].map(e => e.textContent.slice(0, 10)) }; });
          log.push(Object.assign({ t: Date.now() - t0 }, v));
          if (!v.chat && !v.bub && log.length > 1 && !log[log.length - 2].chat) break;   // 收掉之後多看一拍（接著出來的是誰）
          if (Date.now() - t0 > hold + 6000) break;
          await sleep(250);
        }
        const on = log.filter(x => x.chat), gone = log.find(x => !x.chat && !x.bub);
        // chatTill 跟著到：收掉那一刻（頁面時間）≈ 最後一泡的 until（±0.6 秒＝取樣間隔＋泡泡 10 fps）；在的時候 sayTill 沒過期（老闆那句、吐司等它）
        const after = log.filter(x => !x.chat).map(x => x.other.concat(x.toast)).find(x => x.length) || [];
        out.a = { hold, n: seq.length, s0: s0 && { wait: s0.wait, more: s0.more, left: s0.left }, closeAt: gone ? gone.t : null, lastOn: on.length ? on[on.length - 1].t : null, tillMin: on.length ? Math.min(...on.map(x => x.till)) : null,
          endVsUntil: gone && s0 ? gone.now - s0.until : null, other: on.filter(x => x.other.length || x.toast.length).slice(0, 2), after, err: errs(page).length, et: errTxt(page) };
        out.a.ok = !!s0 && s0.wait && !s0.more && Math.abs(s0.left - hold) < 1500 && !!gone && gone.t > hold - 1800 && gone.t < hold + 1500 && out.a.tillMin > -300 &&
          out.a.endVsUntil > -300 && out.a.endVsUntil < 600 && !out.a.other.length && !out.a.err;
      } catch (e) { out.a = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);
        await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: REGS10([], true) });
        const A = await askV(page), hold = await C(page, () => window.DipLabContent.crowd.bubble.holdMore);
        const reg = await waitRegular(page, A.who); await sleep(800);
        await tapHot(page, `h => h.action === 'talk:${A.who}'`); await talkNow(page);
        const s1 = await C(page, () => window.__lab.crowd.talk());
        await sleep(hold + 1500);
        const s2 = await C(page, () => window.__lab.crowd.talk());
        await C(page, () => window.__lab.crowd.close());
        out.b = { reg: !!reg, s1: s1 && { i: s1.i, wait: s1.wait, more: s1.more, tx: s1.text.slice(0, 8) }, s2: s2 && { i: s2.i, tx: s2.text.slice(0, 8) }, err: errs(page).length };
        out.b.ok = out.b.reg && !!s1 && s1.wait && s1.more && [A.lines.open, A.lines.openMute].includes(s1.text) && !!s2 && s2.i === s1.i && s2.text === s1.text && !out.b.err;
      } catch (e) { out.b = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    const a = out.a, b = out.b;
    record('U52', size, a.ok && b.ok, `(a) 阿凱 ${a.n} 泡、最後一泡 ${J(a.s0)}（holdMore ${a.hold}）→ ${a.closeAt} ms 整段收（最後看到還在 ${a.lastOn} ms；收的那一刻比 until 晚 ${a.endVsUntil} ms）、在的時候 sayTill 最少剩 ${a.tillMin} ms、` +
      `同時有別的泡泡／吐司 ${J(a.other)}、收掉之後接著出來 ${J(a.after)}${a.ex ? ' 例外 ' + a.ex : ''}｜(b) 委託第一段 ${J(b.s1)} 過了 holdMore＋1.5 秒 ${J(b.s2)}${b.ex ? ' 例外 ' + b.ex : ''}；${a.et || ''}`);
  }

  // ---------------- U53：X4 鍵盤收得掉等點的最後一泡 ----------------
  if (want('U53')) {
    const one = async v8off => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&crowd=1'), seed: { pos: 3, money: 3000 }, seen: SEEN2, v8off, wait: 1200, patch: REGS9(true, true) });
        await clear9(page); await acts9(page);
        const slot = await C(page, () => window.__lab.crowd.spawn('akai', 'c-rock', { freeze: true })); await sleep(600);
        const res = [];
        for (const k of ['Enter', ' ']) {
          await tapHot(page, `h => h.id === 'cw-${slot}'`); await talkNow(page);
          const seq = await walk9(page); await sleep(300);
          const b = await bub9(page), s = await C(page, () => window.__lab.crowd.talk());
          await C(page, k => { const e = [...document.querySelectorAll('.ds-say.chat')].pop(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (k === ' ' && e) e.focus(); window.__acts = []; }, k);
          const foc = await C(page, () => { const a = document.activeElement; return a === document.body ? 'body' : a && a.classList && a.classList.contains('ds-say') ? 'bubble' : (a && a.tagName) || null; });
          await page.keyboard.press(k === ' ' ? 'Space' : k);
          const gone = await until(page, () => !window.__lab.crowd.talk() && !document.querySelector('.ds-say.chat'), null, 1500);
          await sleep(400);
          const st = await C(page, () => ({ acts: (window.__acts || []).map(x => x.id || x.a), scr: window.__lab.screen(), drawer: !!document.querySelector('.ec-drawer'), sheet: !!document.querySelector('.lb-sheet.float') }));
          res.push({ k: k === ' ' ? 'Space' : k, n: seq.length, tapend: !!(b && b.tapend), wait: !!(s && s.wait && !s.more), foc, gone, st });
          await sleep(1800);
        }
        return { res, v8: await C(page, () => !!window.__lab.run.v8), err: errs(page).length, et: errTxt(page) };
      } catch (e) { return { ex: e.stack }; } finally { await ctx.close(); }
    };
    const on = await one(false), off = await one(true);
    const ok1 = r => !r.ex && r.res.length === 2 && r.res.every(x => x.tapend && x.wait && x.gone && !x.st.acts.length && x.st.scr === 'night' && !x.st.drawer && !x.st.sheet) &&
      r.res[0].foc === 'body' && r.res[1].foc === 'bubble' && !r.err;
    record('U53', size, ok1(on) && on.v8 && ok1(off) && !off.v8, `v8 開：${on.ex ? '例外 ' + on.ex : J(on.res)}｜v8 關：${off.ex ? '例外 ' + off.ex : J(off.res)}；${on.et || ''}／${off.et || ''}`);
  }

  // ---------------- U54：X5 ?fast=1 兩條保證段一致；X8 第三段才記 told ----------------
  if (want('U54')) {
    const out = {};
    { // (a) X5
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);
        await start(page, { q: Q('&crowd=1&fast=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: REGS10([], false) });
        const A = await askV(page);
        await C(page, A => { const r = window.__lab.run; window.__lab.save.v8 = window.__lab.save.v8 || {}; window.__lab.save.v8.told = [r.seedKey, r.runNo, A.round, A.id].join('#'); }, A);
        const reg = await waitRegular(page, A.who); await sleep(500);
        await tapHot(page, `h => h.action === 'talk:${A.who}'`); await talkNow(page);
        const seq = await chatSeq(page, 14); await sleep(250);
        const b = await bub9(page), t0 = Date.now();
        const gone = await until(page, () => !window.__lab.crowd.talk(), null, 14000);
        out.a = { reg: !!reg, seq: seq.map(x => x.cat + (x.hold ? '〔舉〕' : '') + ':' + x.text.slice(0, 6)), b: b && { tapend: b.tapend, pe: b.pe, top: b.top }, gone, ms: Date.now() - t0, askIn: seq.some(x => [A.lines.open, A.lines.openMute, A.lines.hint, A.lines.ini].includes(x.text)), err: errs(page).length, et: errTxt(page) };
        out.a.ok = out.a.reg && seq.length >= 2 && !out.a.askIn && seq.every(x => !!x.hold) && !!b && b.tapend && b.pe === 'auto' && b.top && gone && !out.a.err;
      } catch (e) { out.a = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    { // (b) X8
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);
        await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: REGS10([], true) });
        const A = await askV(page), L = A.lines;
        const reg = await waitRegular(page, A.who); await sleep(800);
        const mk0 = await mk10(page);
        await tapHot(page, `h => h.action === 'talk:${A.who}'`); await talkNow(page);
        await tapBox(page, '.ds-say.chat', 10, 8);
        await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.hint, 4000); await sleep(400);
        const s2 = await C(page, () => window.__lab.crowd.talk()), mk2 = await mk10(page), td2 = await told10(page);
        if (w === 390 || w === 375) await shot10(page, 'x8-seg2', w, h);
        await openTitle(page, Q('&crowd=1')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(1200);
        const td3 = await told10(page);
        await ownerOff10(page);
        // v8.6 Y9（VERIFY6 疑問 5；NOTES-U11b）：委託開著、還沒 told、重新整理＝這一位他再推門進來一次（原本 came＝不會再自己進來，要導演把他擺進店裡）：等他自己進來、真點他
        const reg3 = await waitRegular(page, A.who, 30000); await sleep(800);
        const slot2 = reg3 ? reg3.sl.slot : null;
        const mk3 = await mk10(page);
        await tapHot(page, `h => h.action === 'talk:${A.who}'`); await talkNow(page);
        const seq = await steps10(page, 6);
        await tapBox(page, '.ds-say.chat', 10, 8); await sleep(600);
        const mk4 = await mk10(page), td4 = await told10(page);
        out.b = { reg: !!reg, mk0, s2: s2 && s2.text === L.hint, mk2, td2, td3, mk3, seq: seq.map(x => x.text.slice(0, 6) + (x.told.ls ? '〔told〕' : '') + '！' + x.mk), mk4, td4, err: errs(page).length, et: errTxt(page) };
        out.b.ok = out.b.reg && mk0 === 1 && out.b.s2 && mk2 === 1 && !td2.ls && !td2.mem && !td3.ls && !td3.mem && !!slot2 && mk3 === 1 && seq.length === 3 &&
          [L.open, L.openMute].includes(seq[0].text) && seq[1].text === L.hint && seq[2].text === L.ini && !seq[0].told.ls && !seq[1].told.ls && seq[1].mk === 1 && seq[2].told.ls && seq[2].mk === 0 && mk4 === 0 && td4.ls && !out.b.err;
      } catch (e) { out.b = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    { // (c) 細條：v8.6 Y3（rev6 K；NOTES-U11b）起也是第三段才記 told（原本「細條照舊第二段就記」）
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);
        await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: REGS10([], true) });
        const A = await askV(page), L = A.lines;
        await tapBox(page, '.v8ask'); await sleep(400);
        const p1 = await C(page, () => (document.querySelector('.v8pop .tx') || {}).textContent || ''), td1 = await told10(page);
        await tapBox(page, '.v8pop', 12, 8); await sleep(400);
        const p2 = await C(page, () => (document.querySelector('.v8pop .tx') || {}).textContent || ''), td2 = await told10(page);
        await tapBox(page, '.v8pop', 12, 8); await sleep(400);
        const p3 = await C(page, () => (document.querySelector('.v8pop .tx') || {}).textContent || ''), td3 = await told10(page);
        out.c = { p1: p1.slice(0, 6), td1, p2: p2.slice(0, 6), td2, p3: p3.slice(0, 6), td3, err: errs(page).length };
        out.c.ok = p1 === L.open && !td1.ls && p2 === L.hint && !td2.ls && !td2.mem && p3 === L.ini && td3.ls && td3.mem && !out.c.err;
      } catch (e) { out.c = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    const { a, b, c } = out;
    record('U54', size, a.ok && b.ok && c.ok, `(a) ?fast=1 told、保證段：${a.ex ? '例外 ' + a.ex : `${J(a.seq)}、最後一泡 ${J(a.b)}、${a.ms} ms 自己收 ${a.gone}、委託那幾句 ${a.askIn}`}｜` +
      `(b) 點他講到第二段：${b.ex ? '例外 ' + b.ex : `「！」${b.mk0}→${b.mk2}、told ${J(b.td2)} → 重新整理 told ${J(b.td3)}、他在店裡「！」${b.mk3} → 再點 ${J(b.seq)} → 收掉「！」${b.mk4}、told ${J(b.td4)}`}｜` +
      `(c) 細條：${c.ex ? '例外 ' + c.ex : `第一段 ${c.p1} told ${J(c.td1)}、第二段 ${c.p2} told ${J(c.td2)}、第三段 ${c.p3} told ${J(c.td3)}`}；${a.et || ''}／${b.et || ''}`);
  }

  // ---------------- U55：X7 認識周姐＝周姐那則不講；X9 老闆聊聊最後一泡等點 ----------------
  if (want('U55')) {
    const intro = async (o) => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&crowd=1&fast=1'), seed: { pos: 3, money: 3000 }, seen: Object.assign({}, SEEN2, { crowdIntro: true, expertIntro: false }), v8off: !!o.v8off, wait: 800, patch: REGS10(o.met, true) });
        const U = await C(page, () => window.DipLabContent.crowdUi);
        // 一位一則（S3）：這一位可能已經講了開店那句＝跳下一位再讓周姐進門（同 U46）
        await C(page, () => window.__lab.jump(window.__lab.run.pos + 1)); await waitScreen(page, 'night', 20000); await sleep(1200);
        await clear9(page);
        await C(page, () => window.__lab.crowd.spawn('zhoujie', 'c-world', { freeze: true }));
        let said = false, seen = false; const t0 = Date.now();
        while (Date.now() - t0 < 15000) {
          const v = await C(page, t => { const c = window.__lab.crowd.talk(); return { said: !!(c && c.who === 'owner' && c.text === t), seen: !!window.__lab.save.seen.expertIntro }; }, U.expertIntro);
          if (v.said) said = true; if (v.seen) seen = true;
          if (said || (seen && Date.now() - t0 > 3000)) break;
          await sleep(200);
        }
        return { said, seen, v8: await C(page, () => !!window.__lab.run.v8), ls: await C(page, () => !!JSON.parse(localStorage.getItem('dipGameLab_v1')).seen.expertIntro), err: errs(page).length, et: errTxt(page) };
      } catch (e) { return { ex: e.stack }; } finally { await ctx.close(); }
    };
    const a1 = await intro({ met: ['zhoujie'] }), a2 = await intro({ met: ['zhoujie'], v8off: true });
    const aOk = !a1.ex && a1.v8 && !a1.said && a1.seen && a1.ls && !a1.err && !a2.ex && !a2.v8 && a2.said && a2.seen && !a2.err;
    // (b) 老闆聊聊
    let b = null;
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&crowd=1'), seed: { pos: 3, money: 3000 }, seen: SEEN2, wait: 1500, patch: REGS9(true, true) });
        await ownerOff10(page);
        await page.waitForFunction(() => window.__lab.crowd.sayTill() <= Date.now(), null, { timeout: 15000 }).catch(() => {});
        const oh = await tapHot(page, `h => h.id === 'owner'`);
        await page.waitForSelector('.lb-sheet.float.owner', { timeout: 3000 }).catch(() => {}); await sleep(400);
        await tapReady(page, '.lb-sheet.float.owner [data-a=talk]'); await talkNow(page);
        const seq = await walk9(page); await sleep(300);
        await opaque(page, '.ds-say.chat'); await shot10(page, 'x9-owner-last', w, h);
        const lb = await bub9(page), s1 = await C(page, () => window.__lab.crowd.talk()), sq = await C(page, SQ10);
        await sleep(12000);
        const s2 = await C(page, () => window.__lab.crowd.talk());
        await acts9(page);
        const b2 = await bub9(page);
        const pt = b2 ? (b2.under && b2.under.onBub ? b2.under : { x: b2.cx, y: b2.cy }) : null;
        if (pt) await page.touchscreen.tap(pt.x, pt.y);
        await sleep(800);
        const after = await C(page, () => ({ acts: (window.__acts || []).map(x => x.id || x.a), chat: !!window.__lab.crowd.talk(), bub: !!document.querySelector('.ds-say.chat'), menu: !!document.querySelector('.lb-sheet.float.owner'), drawer: !!document.querySelector('.ec-drawer'), scr: window.__lab.screen() }));
        b = { oh: !!oh, n: seq.length, who: s1 && s1.who, wait: !!(s1 && s1.wait && !s1.more), lb: lb && { tapend: lb.tapend, pe: lb.pe, top: lb.top }, sq: sq && sq.content, still: !!s2 && !!s1 && s2.i === s1.i, after, err: errs(page).length, et: errTxt(page) };
        b.ok = b.oh && b.who === 'owner' && b.wait && !!lb && lb.tapend && lb.pe === 'auto' && lb.top && b.sq === '""' && b.still && !after.acts.length && !after.chat && !after.bub && !after.menu && !after.drawer && after.scr === 'night' && !b.err;
      } catch (e) { b = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    // (b2) 老闆第一次的提示（熟客介紹，ownerTalk 帶 bubbles）照舊計時
    let c = null;
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&crowd=1'), seed: { pos: 3, money: 3000 }, seen: Object.assign({}, SEEN2, { crowdIntro: false }), wait: 800, patch: REGS9(false, true) });
        const U = await C(page, () => window.DipLabContent.crowdUi);
        // 一位一則（S3）：不加速時這一位先講「今天幫你留了一張」（等點）＝這一位不再講別則：等它出來、點掉，再跳下一位讓熟客進門
        //   （太早跳＝那句改在下一位講、又佔掉那一位；第 5 位是藏家，不跳到那裡）
        await until(page, () => !!document.querySelector('.ds-say.owner.wait') || Object.keys(((window.__lab.save.v8 || {}).f1) || {}).length > 0, null, 8000);
        for (let i = 0; i < 6; i++) { await ownerOff10(page); await sleep(250); }
        await C(page, () => { window.__lab.crowd.close(); window.__lab.jump(window.__lab.run.pos + 1); }); await waitScreen(page, 'night', 20000); await sleep(1200);
        await clear9(page);
        await C(page, () => { window.__lab.save.seen.crowdIntro = false; });   // 上一位客人時剛好有熟客在店裡＝老闆那時就講過了（機器忙的時候常這樣）：清掉再等
        await C(page, () => window.__lab.crowd.spawn('akai', 'c-rock', { freeze: true }));
        let said = false; const t0 = Date.now();
        while (Date.now() - t0 < 20000) {
          const v = await C(page, t => { const c = window.__lab.crowd.talk(); return !!(c && c.who === 'owner' && c.text === t); }, U.intro);
          if (v) { said = true; break; }
          const ow = await box(page, '.ds-say.wait:not(.chat)'); if (ow) { await sleep(500); await page.touchscreen.tap(ow.cx, ow.cy); }
          await sleep(250);
        }
        await sleep(300);
        const bb = await bub9(page), t1 = Date.now();
        const gone = said ? await until(page, t => { const c = window.__lab.crowd.talk(); return !(c && c.text === t); }, U.intro, 13500) : false;
        c = { said, tapend: bb && bb.tapend, pe: bb && bb.pe, gone, ms: Date.now() - t1, err: errs(page).length };
        c.ok = said && !!bb && !bb.tapend && bb.pe === 'none' && gone && !c.err;
      } catch (e) { c = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    record('U55', size, aOk && b.ok && c.ok, `(a) 認識周姐（v8）：expertIntro 講了 ${a1.said}（不該）、記成看過 ${a1.seen}／存檔 ${a1.ls}${a1.ex ? ' 例外 ' + a1.ex : ''}；v8 關：講了 ${a2.said}${a2.ex ? ' 例外 ' + a2.ex : ''}｜` +
      `(b) 老闆聊聊 ${b.ex ? '例外 ' + b.ex : `${b.n} 泡、最後一泡 ${J(b.lb)}、■ ${b.sq}、12 秒後還在 ${b.still}、點了 → ${J(b.after)}`}｜` +
      `(b2) 熟客介紹（老闆第一次的提示）：${c.ex ? '例外 ' + c.ex : `講了 ${c.said}、.tapend ${c.tapend}、pointer-events ${c.pe}、${c.ms} ms 自己收 ${c.gone}`}；${a1.et || ''}／${b.et || ''}`);
  }

  // ---------------- U56：X10 等點的最後一泡 ■ ----------------
  if (want('U56')) {
    const one = async rm => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        if (rm) await page.emulateMedia({ reducedMotion: 'reduce' });
        await start(page, { q: Q('&crowd=1'), seed: { pos: 3, money: 3000 }, seen: SEEN2, wait: 1200, patch: REGS9(true, true) });
        await clear9(page);
        const slot = await C(page, () => window.__lab.crowd.spawn('akai', 'c-rock', { freeze: true })); await sleep(600);
        await tapHot(page, `h => h.id === 'cw-${slot}'`); await talkNow(page); await sleep(300);
        const first = await C(page, SQ10);
        await walk9(page); await sleep(300);
        await opaque(page, '.ds-say.chat');
        const last = await C(page, SQ10);
        if (!rm) await shot10(page, 'x10-last', w, h);
        await C(page, () => window.__lab.crowd.close()); await sleep(300);
        // 路人那句（點人聊天、一泡）
        await clear9(page);
        const ps = await C(page, () => window.__lab.crowd.spawn('passer1', 'c-soul', { freeze: true })); await sleep(600);
        await tapHot(page, `h => h.id === 'cw-${ps}'`); await talkNow(page); await sleep(300); await opaque(page, '.ds-say.chat');
        const pas = await C(page, SQ10);
        await C(page, () => window.__lab.crowd.close());
        return { first, last, pas, err: errs(page).length, et: errTxt(page) };
      } catch (e) { return { ex: e.stack }; } finally { await ctx.close(); }
    };
    const n = await one(false), r = await one(true);
    const firstOk = m => !m || !m.more || (m.content === 'none' || m.content === 'normal');   // 有 ▼ 的泡泡：沒有 ■（::before 沒有內容）
    const ok = !n.ex && !r.ex && firstOk(n.first) && sqOk10(n.last, 'dsNx') && sqOk10(n.pas, 'dsNx') && sqOk10(r.last, 'none') && sqOk10(r.pas, 'none') && !n.err && !r.err;
    const f = m => m ? J({ tapend: m.tapend, more: m.more, content: m.content, wh: [m.w, m.h], bg: m.bg, anim: m.anim, near: m.near, inBub: m.inBub, fs: m.fs, ovx: m.ovx, glyph: m.glyph, box: m.box }) : '無';
    record('U56', size, ok, `第一泡 ${n.first ? `more ${n.first.more}、::before ${n.first.content}` : '無'}；最後一泡 ${f(n.last)}；路人 ${f(n.pas)}｜減少動態：最後一泡 ${f(r.last)}；路人 ${f(r.pas)}${n.ex ? ' 例外 ' + n.ex : ''}${r.ex ? ' 例外 ' + r.ex : ''}；${n.et || ''}`);
  }
}

// ===================================================================================== 第十一部分（v8.6 施工棒 U11a：MAIN.md 第七輪 Y1、Y2；施工筆記 dev/v8/build/NOTES-U11a.md；截圖 V8_SHOTS11，預設 scratchpad v8/u11a/shots/e2e）
//   U57 Y1 委託第一段的 ▶（第 9 位委託開著、&crowd=1、有聲音〔假播放器〕；點委託那位，c-rock、c-folk 兩個停留點）：▶ 自己一格（≥36×28、在泡泡裡、不碰字、不在泡泡中央三分之一、佔泡泡 ≤8%）；
//       字照原句；CDP 觸控把整顆泡泡每 4 px 點一下（觸控半徑 1／6／12／18，c-folk 只量 1／18）：落在 ▶ 的 ≤8%、都在 ▶ 那一格裡、泡泡中央三分之一沒有；▶ 中心＋四角內 4 px 都落在 ▶；
//       真點 ▶＝放那一張、不換句（c-rock）；真點泡泡正中間＝下一句；泡泡在畫面裡、不捲
//   U58 Y2 委託那位講話不蓋他自己（第 9 位委託開著、&crowd=1、有聲音；點委託那位，九個停留點、整串每一泡）：
//       (a) 保證段講過了（委託三段）：每一泡不蓋 ♪（外框＋點擊區）、不蓋委託那一箱（中心或 >40%）、不蓋他（cw- 熱點 >25%）、在畫面裡、不捲；
//           每一泡每 100 ms 量一次、量 2 秒只有一個位置（不抖）；同一串每一泡同一側（頭頂／身體右／身體左）
//       (b) 保證段沒講過（第一個停留點＝委託三段＋保證段，之後委託三段）：一樣，每一泡量 0.8 秒；(c) 聲音關（♪ 是 .off）＝bubAvoid 的 ♪ 那一項 null、委託那箱照在
const SHOTS11 = process.env.V8_SHOTS11 || '/tmp/claude-0/s/913273823859/scratchpad/v8/u11a/shots/e2e';
try { fs.mkdirSync(SHOTS11, { recursive: true }); } catch (_) {}
const shot11 = (page, name, w, h) => page.screenshot({ path: `${SHOTS11}/u11-${name}-${w}x${h}.png` }).catch(() => {});
// 有聲音＋save.regulars（REGS9）
const REGS11 = (first, sound = true) => `(run, s) => { (${REGS9(true, first)})(run, s); s.settings = Object.assign({}, s.settings, { sound: ${!!sound} }); }`;
// ▶ 的外形（U9、U57）：大小、在泡泡裡、碰不碰字（名字、字、出處、「還有呢？」）、碰不碰泡泡中央三分之一、佔泡泡多少
const PLGEO11 = () => {
  const e = [...document.querySelectorAll('.ds-say.chat')].pop(), p = e && e.querySelector('.pl'); if (!e || !p) return null;
  const a = e.getBoundingClientRect(), b = p.getBoundingClientRect(), W = a.width, H = a.height;
  const hit = (q, z) => q.l < z.r && q.r > z.l && q.t < z.b && q.b > z.t, pr = { l: b.left, t: b.top, r: b.right, b: b.bottom };
  const mid = { l: a.left + W / 3, t: a.top + H / 3, r: a.left + 2 * W / 3, b: a.top + 2 * H / 3 };
  let txt = 0;
  e.querySelectorAll('.who, .tx, .src, .nx').forEach(n => { const rg = document.createRange(); rg.selectNodeContents(n); [...rg.getClientRects()].forEach(q => { if (q.width > 0 && q.height > 0 && hit({ l: q.left, t: q.top, r: q.right, b: q.bottom }, pr)) txt++; }); });
  return { w: Math.round(b.width), h: Math.round(b.height), pl: [b.left, b.top, b.right, b.bottom].map(Math.round), bub: [a.left, a.top, a.right, a.bottom].map(Math.round),
    inBub: b.left >= a.left - 0.5 && b.right <= a.right + 0.5 && b.top >= a.top - 0.5 && b.bottom <= a.bottom + 0.5, mid: hit(pr, mid), txt, pct: +(100 * b.width * b.height / (W * H)).toFixed(1) };
};
const plOk11 = g => !!g && g.w >= 36 && g.h >= 28 && g.inBub && !g.mid && !g.txt && g.pct <= 8;
// CDP 觸控：攔下 pointerdown（記座標、落在不在 ▶），其他事件都擋掉（不換句、不放歌）
const pdOn11 = page => C(page, () => { window.__pd11 = []; if (window.__pd11off) return; const st = e => { e.stopImmediatePropagation(); e.preventDefault(); };
  const pd = e => { const t = e.target; window.__pd11.push({ x: e.clientX, y: e.clientY, pl: !!(t && t.closest && t.closest('button.pl')) }); st(e); };
  const ts = ['pointerup', 'click', 'touchstart', 'touchend', 'mousedown', 'mouseup'];
  window.addEventListener('pointerdown', pd, true); ts.forEach(t => window.addEventListener(t, st, true));
  window.__pd11off = () => { window.removeEventListener('pointerdown', pd, true); ts.forEach(t => window.removeEventListener(t, st, true)); window.__pd11off = null; }; });
const pdOff11 = page => C(page, () => { if (window.__pd11off) window.__pd11off(); });
const touch11 = async (cdp, x, y, R) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, radiusX: R, radiusY: R, force: 1 }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
// 委託那位在 sp 那一格、點他、等第一泡
async function askAt11(page, who, sp) {
  await clear9(page); await sleep(200);
  const slot = await C(page, ([who, sp]) => window.__lab.crowd.spawn(who, sp, { freeze: true }), [who, sp]); await sleep(600);
  const hit = slot ? await tapHot(page, `h => h.id === 'cw-${slot}'`) : null;
  if (!hit) return null;
  await talkNow(page); await sleep(300);
  return slot;
}

async function runSizeU11a(browser, w, h) {
  const size = `${w}x${h}`;

  // ---------------- U57：Y1 ▶ 自己一格 ----------------
  if (want('U57')) {
    const { ctx, page } = await page8(browser, w, h);
    const rows = [];
    let A = null;
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1200, patch: REGS11(true) });
      A = await askV(page);
      const cdp = await ctx.newCDPSession(page);
      for (const sp of ['c-rock', 'c-folk']) {
        const slot = await askAt11(page, A.who, sp);
        if (!slot) { rows.push({ sp, tap: false }); continue; }
        await sleep(600);
        const s0 = await C(page, () => window.__lab.crowd.talk());
        const g = await C(page, PLGEO11), tx = await C(page, () => { const e = [...document.querySelectorAll('.ds-say.chat')].pop(); return e ? (e.querySelector('.tx') || {}).textContent || '' : ''; });
        const fit = await C(page, MEAS10);
        if (sp === 'c-rock') { await opaque(page, '.ds-say.chat'); await shot11(page, 'y1-' + sp, w, h); }
        if (!g) { rows.push({ sp, g: null }); continue; }
        // 每 4 px 一點（半徑 1、18）
        await pdOn11(page);
        const [bx0, by0, bx1, by1] = g.bub, [px0, py0, px1, py1] = g.pl, grid = {};
        const mid = { l: bx0 + (bx1 - bx0) / 3, r: bx0 + 2 * (bx1 - bx0) / 3, t: by0 + (by1 - by0) / 3, b: by0 + 2 * (by1 - by0) / 3 };
        for (const R of sp === 'c-rock' ? [1, 6, 12, 18] : [1, 18]) {
          await C(page, () => { window.__pd11 = []; });
          for (let y = by0 + 2; y < by1 - 1; y += 4) for (let x = bx0 + 2; x < bx1 - 1; x += 4) await touch11(cdp, x, y, R);
          const log = await C(page, () => window.__pd11), toPl = log.filter(q => q.pl);
          grid['R' + R] = { n: log.length, pl: toPl.length, pct: +(100 * toPl.length / Math.max(1, log.length)).toFixed(1),
            out: toPl.filter(q => q.x < px0 - 1 || q.x > px1 + 1 || q.y < py0 - 1 || q.y > py1 + 1).length, mid: toPl.filter(q => q.x > mid.l && q.x < mid.r && q.y > mid.t && q.y < mid.b).length };
        }
        await C(page, () => { window.__pd11 = []; });
        for (const [x, y] of [[(px0 + px1) / 2, (py0 + py1) / 2], [px0 + 4, py0 + 4], [px1 - 4, py0 + 4], [px0 + 4, py1 - 4], [px1 - 4, py1 - 4]]) for (const R of [1, 18]) await touch11(cdp, x, y, R);
        const cn = await C(page, () => window.__pd11.map(q => q.pl));
        await pdOff11(page); await sleep(200);
        // 真點 ▶＝放那一張、不換句（只在第一格點：第二格同一張已經在放，再按＝停）；真點泡泡正中間＝下一句
        const au0 = (await audioIds(page)).length;
        if (sp === 'c-rock') { await page.touchscreen.tap((px0 + px1) / 2, (py0 + py1) / 2); await until(page, n => (window.__dipFakeAudio.calls || []).length > n, au0, 4000); await sleep(300); }
        const au = await audioIds(page), s1 = await C(page, () => window.__lab.crowd.talk());
        await page.touchscreen.tap((bx0 + bx1) / 2, (by0 + by1) / 2);
        await until(page, i => { const t = window.__lab.crowd.talk(); return !!(t && t.i > i); }, s0 && s0.i, 3000);
        const s2 = await C(page, () => window.__lab.crowd.talk());
        rows.push({ sp, g, tx, txOk: !!s0 && tx === s0.text && [A.lines.open, A.lines.openMute].includes(tx), fit: !!fit && fit.inView && fit.scroll <= 1, grid, cn,
          play: (sp !== 'c-rock' || (au.length === au0 + 1 && au[au.length - 1] === A.id)) && !!s1 && !!s0 && s1.i === s0.i, next: !!s2 && !!s0 && s2.i === s0.i + 1 && s2.text === A.lines.hint });
        await C(page, () => window.__lab.crowd.close()); await sleep(200);
      }
    } catch (e) { rows.push({ ex: e.stack }); }
    const e1 = errs(page).length, et = errTxt(page);
    await ctx.close();
    const rOk = r => !r.ex && r.tap !== false && plOk11(r.g) && r.txOk && r.fit && (r.sp === 'c-rock' ? ['R1', 'R6', 'R12', 'R18'] : ['R1', 'R18']).every(k => r.grid[k] && r.grid[k].n > 100 && r.grid[k].pct <= 8 && !r.grid[k].out && !r.grid[k].mid) &&
      r.cn && r.cn.length === 10 && r.cn.every(Boolean) && r.play && r.next;
    record('U57', size, !!A && A.state === 'open' && rows.length === 2 && rows.every(rOk) && !e1,
      `${A && A.name}（${A && A.who}）第一泡：${rows.map(r => r.ex ? '例外 ' + r.ex : r.tap === false ? r.sp + ' 點不到' : !r.g ? r.sp + ' 沒有 ▶' :
        `${r.sp} 泡泡 ${J(r.g.bub)} ▶ ${r.g.w}×${r.g.h} ${J(r.g.pl)}（佔 ${r.g.pct}%、碰字 ${r.g.txt}、中央 ${r.g.mid}）字照原句 ${r.txOk}、在畫面裡 ${r.fit}；` +
        `每 4 px 點：${Object.entries(r.grid).map(([k, v]) => `${k} 落 ▶ ${v.pl}/${v.n}＝${v.pct}%（▶ 框外 ${v.out}、中央 ${v.mid}）`).join('、')}；▶ 中心＋四角 ${r.cn.filter(Boolean).length}/10；` +
        `${r.sp === 'c-rock' ? '真點 ▶＝放那張不換句' : '沒換句'} ${r.play}、點正中間＝下一句 ${r.next}`).join('｜')}；${et}`);
  }

  // ---------------- U58：Y2 委託那位不被自己的泡泡蓋住 ----------------
  if (want('U58')) {
    const one = async (first, ms) => {
      const { ctx, page } = await page8(browser, w, h);
      const rows = [];
      let A = null;
      try {
        await page.addInitScript(FAKE);
        await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1200, patch: REGS11(first) });
        A = await askV(page);
        const stops = await C(page, () => window.__lab.stage.crowdStops().map(s => s.id).filter(id => id !== 'c-pay'));
        for (const sp of stops) {
          const slot = await askAt11(page, A.who, sp);
          if (!slot) { rows.push({ sp, tap: false }); continue; }
          const bs = [];
          for (let g = 0; g < 10; g++) {
            const m = await C(page, MEAS10), seen = new Set();
            for (let t = 0; t * 100 < ms; t++) { const x = await C(page, MEAS10); if (x) seen.add(x.box.join(',') + x.side); await sleep(100); }
            bs.push(Object.assign({ pos: seen.size }, m));
            if (first && sp === 'c-rock' && g === 0) { await opaque(page, '.ds-say.chat'); await shot11(page, 'y2-' + sp, w, h); }
            const s = await C(page, () => window.__lab.crowd.talk()); if (!s || !s.more) break;
            await C(page, () => window.__lab.crowd.next()); await sleep(300);
          }
          rows.push({ sp, bs, sides: bs.map(m => m ? m.side : '?').join(',') });
          await C(page, () => window.__lab.crowd.close()); await sleep(200);
        }
      } catch (e) { rows.push({ ex: e.stack }); }
      const r = { A, rows, err: errs(page).length, et: errTxt(page) };
      await ctx.close();
      return r;
    };
    const a = await one(true, 2000), b = await one(false, 800);
    // (c) 聲音關：♪ 是 .off＝bubAvoid 的 ♪ 那一項 null
    let c = null;
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: REGS11(true, false) });
        const A = await askV(page);
        c = { ic: await C(page, () => { const e = document.querySelector('.np-ic'); return e ? e.className + (getComputedStyle(e).display === 'none' ? ' 藏' : '') : null; }), av: await C(page, () => window.__lab.crowd.bubAvoid()), bin: A && A.bin, err: errs(page).length };
      } catch (e) { c = { ex: e.stack }; } finally { await ctx.close(); }
    }
    const rowOk = (r, n) => !r.ex && r.tap !== false && r.bs.length >= n && r.bs.every(m => !bad10(m) && m.pos === 1) && new Set(r.bs.map(m => m.side)).size === 1;
    // (b) 保證段只在第一個停留點講（講完就記成講過）：第一格 ≥4 泡、其他格委託三段
    const runOk = (x, n0, n) => !!x.A && x.A.state === 'open' && x.rows.length === 9 && x.rows.every((r, i) => rowOk(r, i ? n : n0)) && !x.err;
    const cOk = !!c && !c.ex && /\boff\b/.test(c.ic || '') && Array.isArray(c.av) && c.av[0] === null && !!c.av[1] && c.av[1].hot === 'bin:' + c.bin && !c.err;
    const f = m => m ? `${m.side}${m.np ? ' ♪' + m.np : ''}${m.ask && (m.ask.center || m.ask.frac > 0.4) ? ' 箱' + m.ask.frac : ''}${m.self > 0.25 ? ' 人' + m.self : ''}${m.inView ? '' : ' 出畫面'}${m.scroll > 1 ? ' 捲' : ''}${m.pos > 1 ? ' 抖' + m.pos : ''}` : '無';
    const sq = x => `${x.A && x.A.who}／${x.A && x.A.bin}：${x.rows.map(r => r.ex ? '例外 ' + r.ex : r.tap === false ? r.sp + ' 點不到' : `${r.sp} ${r.bs.map(f).join(' ')}`).join('、')}；${x.et}`;
    record('U58', size, runOk(a, 3, 3) && runOk(b, 4, 3) && cOk, `(a) 委託三段：${sq(a)}｜(b) 委託三段＋保證段：${sq(b)}｜(c) 聲音關：♪ ${c && c.ex ? '例外 ' + c.ex : `${c && c.ic}、bubAvoid ${J(c && c.av)}`}`);
  }
}

// ===================================================================================== 第十二部分（v8.6 施工棒 U11b：MAIN.md 第七輪 Y3–Y9；施工筆記 dev/v8/build/NOTES-U11b.md；截圖 V8_SHOTS11B，預設 scratchpad v8/u11b/shots/e2e）
//   U59 Y3 細條也是第三段才記 told（rev6 K；第 9 位委託開著、&crowd=1、有聲音、保證段沒講過）：
//       (a) 真點細條 → 第一段 → 真點泡泡 → 第二段（哪一箱）→ 點外面收：存檔、記憶體都沒有 told、「！」照掛、細條照 bar0；再真點他＝委託三段（第三段名字開頭）＋保證段（≥1 泡），第三段出現那一刻才 told
//       (b) 細條一路點到第三段：第二段時細條還是 bar0、「！」在；第三段出現＝told（存檔、記憶體）、細條換成 bar、「！」收掉
//   U60 Y4 v8 關（存檔沒有 run.v8）老闆「聊聊」照舊計時：最後一泡沒有 .tapend、pointer-events none、沒有 ■（::before 沒內容）、talk().wait false、
//       自己收（≤ 它的 until＋1 秒、遠短於 holdMore）；有聲音（假播放器、♪ 不是 .off）＝點 ♪ 中心打到的是 ♪（泡泡點得穿；390／360 泡泡照舊疊在 ♪ 上，改版前就是這個位置）；冷知識數字 tvCfg()＝C.trivia 原值（3／3、w 15、wz 25）、v8 false；
//       同一個尺寸另開 v8 開的一趟：tvCfg()＝C.trivia 被快照裡的 run.v8.ask.trivia（＝C.v8.ask.trivia）蓋過（有寫的鍵都照它、跟原值不同）、v8 true
//   U61 Y5 委託開著時冷知識不挑目標、不挑像的兩張（rev6 T；seedKey 20261108 第 9 位：像的那張有冷知識條目）：tvBan()＝目標＋像的兩張；
//       六位熟客 × 每一箱（＋沒停箱）tvSrc 三個來源都不含這三張；委託換成已收（記憶體 state kept）＝tvBan null、有條目的那張回到候選；放回 open＝又排掉
//   U62 Y6 第一次委託（seen.v8ask 沒記）聽委託時老闆不講「熟客有事找你，點他看看」（rev6 V；pV 的作法：先用藏起來的 .lb-sheet 擋住老闆那句，放掉的同一拍點委託那位）：
//       停第一段、停第二段各 6 秒：老闆那句（.ds-say.owner.v8s）一次都沒出、seen.v8ask 記成看過（這段時間裡記的）、這一位的 f1 沒記 v8ask、told 沒記
//   U63 Y7 老闆等點那句剛出來（WAIT_GUARD 600 ms 內）就點熟客：
//       (a) 記得原句的（每日留片「今天幫你留了一張」；擋住 shopNotes、放掉、那句一出來就點阿凱）：聊天開、老闆那句收起來；聊天收掉後老闆講一次同一句（等點）；
//           全程每 50 ms 量：兩個人的泡泡（不透明 >0.3）同時在畫面上 0 次；f1 沒多記；點的那一下離那句出來 <600 ms（不是就重來，最多三次）
//       (b) 記不得原句的（直接 stage.say 一句等點的）：聊天等 600 ms 過了才開、開的時候老闆那句已經收掉；同時在畫面上 0 次
//       (c) v8 關（存檔沒有 run.v8）＝照舊：(b) 那樣點，聊天馬上開（<450 ms）、老闆那句照在（Y7 只在 v8 開；釘住「v8 關照舊」，不是在認同兩個人同時講）
//   U64 Y9 委託開著、還沒 told、重新整理：(a) 第一次進來＝came 記這一件；重新整理＝導演的 ask.done 一開始是 false、他再推門進來一次（頭上「！」）、存檔記 re＝這一件#這一位；
//       (b) 再重新整理一次＝ask.done 一開始就是 true（這一位不再為這件推門）；(c) told 了再重新整理＝ask.done true
const SHOTS11B = process.env.V8_SHOTS11B || '/tmp/claude-0/s/913273823859/scratchpad/v8/u11b/shots/e2e';
try { fs.mkdirSync(SHOTS11B, { recursive: true }); } catch (_) {}
const shot11b = (page, name, w, h) => page.screenshot({ path: `${SHOTS11B}/u11b-${name}-${w}x${h}.png` }).catch(() => {});
// 藏起來的 .lb-sheet（老闆第一次那句、shopNotes 看到面板就等）：addInitScript 一直補，release 放掉
const HOLD11B = () => { const tick = () => { if (window.__release) return; const a = document.getElementById('app'); if (a && !a.querySelector('.lb-sheet.__hold')) { const d = document.createElement('div'); d.className = 'lb-sheet __hold'; d.style.display = 'none'; a.appendChild(d); } if (!window.__release) setTimeout(tick, 50); }; tick(); };
const release11b = page => C(page, () => { window.__release = true; document.querySelectorAll('.lb-sheet.__hold').forEach(e => e.remove()); return true; });
// 每 50 ms 量：老闆（不是聊天）的泡泡跟聊天泡泡同時在（兩個都不透明 >0.3）
const BOTH11B = () => {
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.3; };
  window.__y7 = { n: 0, both: 0, ex: [] };
  if (window.__y7iv) clearInterval(window.__y7iv);
  window.__y7iv = setInterval(() => {
    const o = [...document.querySelectorAll('.ds-say.owner:not(.chat)')].filter(vis), c = [...document.querySelectorAll('.ds-say.chat')].filter(vis);
    window.__y7.n++;
    if (o.length && c.length) { window.__y7.both++; if (window.__y7.ex.length < 3) window.__y7.ex.push({ t: Date.now(), o: o[0].textContent.slice(0, 10), c: c[0].textContent.slice(0, 10) }); }
  }, 50);
  return true;
};
const bothStop11b = page => C(page, () => { if (window.__y7iv) clearInterval(window.__y7iv); window.__y7iv = null; return window.__y7; });
const ownerWait11b = page => C(page, () => { const e = [...document.querySelectorAll('.ds-say.owner.wait:not(.chat)')].pop(); return e ? (e.querySelector('.tx') || e).textContent : null; });
// 點掉老闆以外、等點的泡泡（櫃檯客人那句之類；聊天泡泡不算）
const guestOff11b = async page => { const b = await box(page, '.ds-say.wait:not(.owner):not(.chat)'); if (!b) return false; await sleep(700); await page.touchscreen.tap(b.cx, b.cy); await sleep(300); return true; };
const f1Of11b = page => C(page, () => JSON.stringify(((window.__lab.save.v8 || {}).f1) || null));

async function runSizeU11b(browser, w, h) {
  const size = `${w}x${h}`;

  // ---------------- U59：Y3 細條第三段才記 told ----------------
  if (want('U59')) {
    const out = {};
    { // (a) rev6 K：細條聽到第二段走開
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);
        await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: REGS10([], false) });
        const A = await askV(page), L = A.lines;
        const reg = await waitRegular(page, A.who, 30000); await sleep(600);
        const mk0 = await mk10(page);
        await tapBox(page, '.v8ask'); await sleep(400);
        const p1 = await C(page, () => (document.querySelector('.v8pop .tx') || {}).textContent || '');
        await tapBox(page, '.v8pop', 12, 8); await sleep(400);
        const p2 = await C(page, () => (document.querySelector('.v8pop .tx') || {}).textContent || ''), td2 = await told10(page), mk2 = await mk10(page),
          bar2 = await C(page, () => (document.querySelector('[data-a=v8ask] .tx') || {}).textContent || '');
        await C(page, () => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await sleep(400);
        const pop = await C(page, () => !!document.querySelector('.v8pop')), tdOut = await told10(page), mkOut = await mk10(page);
        await ownerOff10(page);
        const reg2 = await waitRegular(page, A.who, 20000); await sleep(400);
        await tapHot(page, `h => h.action === 'talk:${A.who}'`); await talkNow(page);
        const seq = [];
        for (let g = 0; g < 14; g++) {
          const s = await C(page, () => window.__lab.crowd.talk()); if (!s || !s.text) break;
          const td = await told10(page);
          seq.push({ cat: s.cat, text: s.text, hold: !!s.hold, told: td.ls && td.mem });
          if (!s.more) break;
          await C(page, () => window.__lab.crowd.next()); await sleep(250);
        }
        out.a = { reg: !!reg && !!reg2, mk0, p1: p1 === L.open || p1 === L.openMute, p2: p2 === L.hint, td2, mk2, bar2: bar2 === (L.bar0 || L.bar), pop, tdOut, mkOut,
          seq: seq.map(x => x.cat + (x.hold ? '〔舉〕' : '') + (x.told ? '〔told〕' : '') + ':' + x.text.slice(0, 6)), err: errs(page).length, et: errTxt(page) };
        const iIni = seq.findIndex(x => x.text === L.ini);
        out.a.ok = out.a.reg && mk0 === 1 && out.a.p1 && out.a.p2 && !td2.ls && !td2.mem && mk2 === 1 && out.a.bar2 && !pop && !tdOut.ls && !tdOut.mem && mkOut === 1 &&
          seq.length >= 4 && [L.open, L.openMute].includes(seq[0].text) && seq[1].text === L.hint && iIni === 2 && !seq[0].told && !seq[1].told && seq[2].told && seq.slice(3).some(x => x.hold) && !out.a.err;
      } catch (e) { out.a = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    { // (b) 細條一路點到第三段：細條換字、「！」收在第三段
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);
        await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: REGS10([], true) });
        const A = await askV(page), L = A.lines;
        const reg = await waitRegular(page, A.who, 30000); await sleep(600);
        const bar = () => C(page, () => (document.querySelector('[data-a=v8ask] .tx') || {}).textContent || '');
        const row = [];
        await tapBox(page, '.v8ask'); await sleep(400);
        for (let i = 0; i < 3; i++) {
          const p = await C(page, () => (document.querySelector('.v8pop .tx') || {}).textContent || '');
          row.push({ p: p.slice(0, 8), seg: p === [L.open, L.hint, L.ini][i] || (i === 0 && p === L.openMute), told: await told10(page), mk: await mk10(page), bar: await bar() });
          if (i === 2 && (w === 390 || w === 375)) { await opaque(page, '.v8pop'); await shot11b(page, 'y3-bar-seg3', w, h); }
          if (i < 2) { await tapBox(page, '.v8pop', 12, 8); await sleep(400); }
        }
        out.b = { reg: !!reg, row: row.map(x => `${x.p}${x.seg ? '' : '〔字不對〕'} told ${x.told.ls}/${x.told.mem} ！${x.mk} 細條「${x.bar}」`), err: errs(page).length };
        const b0 = L.bar0 || L.bar;
        out.b.ok = out.b.reg && row.length === 3 && row.every(x => x.seg) && !row[0].told.ls && !row[1].told.ls && !row[1].told.mem && row[2].told.ls && row[2].told.mem &&
          row[0].mk === 1 && row[1].mk === 1 && row[2].mk === 0 && row[0].bar === b0 && row[1].bar === b0 && row[2].bar === L.bar && b0 !== L.bar && !out.b.err;
      } catch (e) { out.b = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    const a = out.a, b = out.b;
    record('U59', size, a.ok && b.ok, `(a) 細條第二段走開：「！」${a.mk0}→${a.mk2}→${a.mkOut}、told 第二段 ${J(a.td2)}／收掉 ${J(a.tdOut)}、細條照 bar0 ${a.bar2}、泡泡收 ${!a.pop}；再點他 ${J(a.seq)}${a.ex ? ' 例外 ' + a.ex : ''}｜` +
      `(b) 細條三段：${b.ex ? '例外 ' + b.ex : b.row.join('｜')}；${a.et || ''}`);
  }

  // ---------------- U60：Y4 v8 關老闆聊聊照舊計時、冷知識數字 ----------------
  if (want('U60')) {
    let off = null, on = null;
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);   // 有聲音＝♪ 點得到（.off 的 ♪ 本來就不吃點擊，量不出泡泡擋不擋）
        await start(page, { q: Q('&crowd=1'), seed: { pos: 3, money: 3000 }, seen: SEEN2, v8off: true, wait: 1500, patch: REGS11(true), noDaily: true });
        await ownerOff10(page);
        await page.waitForFunction(() => window.__lab.crowd.sayTill() <= Date.now(), null, { timeout: 15000 }).catch(() => {});
        const oh = await tapHot(page, `h => h.id === 'owner'`);
        await page.waitForSelector('.lb-sheet.float.owner', { timeout: 3000 }).catch(() => {}); await sleep(400);
        await tapReady(page, '.lb-sheet.float.owner [data-a=talk]'); await talkNow(page);
        const seq = await walk9(page); await sleep(300);
        const t0 = Date.now();
        const s1 = await C(page, () => { const t = window.__lab.crowd.talk(); return t && { who: t.who, wait: !!t.wait, more: !!t.more, left: t.until - Date.now() }; });
        const lb = await C(page, () => {
          const e = [...document.querySelectorAll('.ds-say.chat')].pop(); if (!e) return null;
          const bf = getComputedStyle(e, '::before'), ic = document.querySelector('.np-ic'), r = e.getBoundingClientRect();
          let np = null;
          if (ic && getComputedStyle(ic).display !== 'none') { const q = ic.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, t = document.elementFromPoint(x, y);
            np = { off: ic.classList.contains('off'), pe: getComputedStyle(ic).pointerEvents, over: !(r.right < q.left || r.left > q.right || r.bottom < q.top || r.top > q.bottom), hitIc: !!(t && (t === ic || ic.contains(t))) }; }
          return { tapend: e.classList.contains('tapend'), pe: getComputedStyle(e).pointerEvents, mark: bf.content, np };
        });
        if (w === 390 || w === 360) { await opaque(page, '.ds-say.chat'); await shot11b(page, 'y4-owner-v8off', w, h); }
        const hold = await C(page, () => window.DipLabContent.crowd.bubble.holdMore);
        const gone = await until(page, () => !window.__lab.crowd.talk() && !document.querySelector('.ds-say.chat'), null, hold);
        const ms = Date.now() - t0;
        off = { oh: !!oh, n: seq.length, s1, lb, gone, ms, hold, cfg: await C(page, () => window.__lab.crowd.tvCfg()), T: await C(page, () => window.DipLabContent.trivia), v8: await C(page, () => !!window.__lab.run.v8), err: errs(page).length, et: errTxt(page) };
        off.ok = off.oh && !off.v8 && !!s1 && s1.who === 'owner' && !s1.wait && !s1.more && !!lb && !lb.tapend && lb.pe === 'none' && (lb.mark === 'none' || lb.mark === 'normal') &&
          !!lb.np && !lb.np.off && lb.np.hitIc && gone && ms <= s1.left + 1000 && ms < hold - 5000 &&
          !off.cfg.v8 && off.cfg.w === off.T.w && off.cfg.wz === off.T.wz && off.cfg.gap === off.T.gap && off.cfg.maxTrip === off.T.maxTrip && off.cfg.gap === 3 && off.cfg.maxTrip === 3 && off.cfg.w === 15 && off.cfg.wz === 25 && !off.err;
      } catch (e) { off = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&fast=1'), seed: { pos: 3, money: 3000 }, seen: SEEN2, wait: 300 });
        on = { cfg: await C(page, () => window.__lab.crowd.tvCfg()), T: await C(page, () => window.DipLabContent.trivia), V: await C(page, () => window.DipLabContent.v8.ask.trivia), S: await C(page, () => JSON.stringify(((window.__lab.run.v8 || {}).ask || {}).trivia || null)), v8: await C(page, () => !!window.__lab.run.v8), err: errs(page).length };
        const ks = Object.keys(on.V || {});
        on.ok = on.v8 && on.cfg.v8 && on.S === J(on.V) && ks.length >= 4 && ks.every(k => on.cfg[k] === on.V[k]) && ['w', 'wz', 'gap', 'maxTrip'].every(k => on.V[k] !== on.T[k]) && !on.err;
      } catch (e) { on = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    }
    record('U60', size, off.ok && on.ok, `v8 關：${off.ex ? '例外 ' + off.ex : `老闆聊聊 ${off.n} 泡、最後一泡 ${J(off.s1)}、${J(off.lb)}、${off.ms} ms 自己收（holdMore ${off.hold}）、冷知識 ${J(off.cfg)}`}｜` +
      `v8 開：${on.ex ? '例外 ' + on.ex : `${J(on.cfg)}（C.v8.ask.trivia ${J(on.V)}、快照 ${on.S}）`}；${off.et || ''}`);
  }

  // ---------------- U61：Y5 委託開著時冷知識不挑那三張 ----------------
  if (want('U61')) {
    const { ctx, page } = await page8(browser, w, h);
    let r = null;
    try {
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000, seedKey: '20261108' }, seen: SEEN2, wait: 1200, patch: REGS9(true, true) });
      const A = await askV(page), ids = [A.id].concat((A.like || []).map(x => x && typeof x === 'object' ? x.id : x));
      const ld = await until(page, () => !!window.__lab.crowd.tvSrc('zhoujie'), null, 10000);
      const tv = await C(page, async ids => { const j = await (await fetch('trivia.json')).json(); return ids.filter(id => !!j.c[id]); }, ids);
      const scan = () => C(page, ids => {
        const run = window.__lab.run, bins = [null].concat(Object.keys((run.shop && run.shop.bins) || {})), who = Object.keys(window.DipLabContent.regulars), hit = {}; let n = 0;
        for (const w of who) for (const b of bins) { const s = window.__lab.crowd.tvSrc(w, b); n++; for (const k of ['bag', 'shelf', 'own']) for (const id of s[k]) if (ids.includes(id)) hit[id] = (hit[id] || 0) + 1; }
        return { n, hit };
      }, ids);
      const ban = await C(page, () => window.__lab.crowd.tvBan());
      const s0 = await scan();
      await C(page, () => { window.__lab.run.ask.state = 'kept'; });
      const ban1 = await C(page, () => window.__lab.crowd.tvBan()), s1 = await scan();
      await C(page, () => { window.__lab.run.ask.state = 'open'; });
      const ban2 = await C(page, () => window.__lab.crowd.tvBan()), s2 = await scan();
      r = { A: { who: A.who, bin: A.bin, state: A.state }, ids, ld, tv, ban, s0, ban1, s1, ban2, s2, err: errs(page).length, et: errTxt(page) };
      const same = b => Array.isArray(b) && b.length === ids.length && ids.every(id => b.includes(id));
      r.ok = A.state === 'open' && ids.length === 3 && ld && tv.length >= 1 && same(ban) && s0.n >= 6 && !Object.keys(s0.hit).length && ban1 === null && tv.every(id => s1.hit[id] > 0) &&
        same(ban2) && !Object.keys(s2.hit).length && !r.err;
    } catch (e) { r = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    record('U61', size, r.ok, r.ex ? '例外 ' + r.ex : `委託 ${J(r.A)}、三張 ${J(r.ids)}（有冷知識 ${J(r.tv)}）：tvBan ${J(r.ban)}、${r.s0.n} 組（熟客×箱）候選裡出現 ${J(r.s0.hit)}｜` +
      `換成已收：tvBan ${J(r.ban1)}、出現 ${J(r.s1.hit)}｜放回開著：tvBan ${J(r.ban2)}、出現 ${J(r.s2.hit)}；${r.et}`);
  }

  // ---------------- U62：Y6 聽委託時老闆不講「點他看看」 ----------------
  if (want('U62')) {
    const one = async stay => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(FAKE);
        await page.addInitScript(HOLD11B);
        await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: { v8blind: true }, wait: 1200, patch: REGS9(true, true) });
        const A = await askV(page), U = await C(page, () => window.DipLabContent.v8.ui);
        const seen0 = await C(page, () => !!window.__lab.save.seen.v8ask);
        const reg = await waitRegular(page, A.who, 30000);
        await C(page, who => { window.__release = true; document.querySelectorAll('.lb-sheet.__hold').forEach(e => e.remove()); return window.__lab.crowd.chat(who); }, A.who);
        await sleep(400);
        if (stay === 2) { await C(page, () => window.__lab.crowd.next()); await sleep(200); }
        const tl = [];
        for (let i = 0; i < 24; i++) {
          tl.push(await C(page, () => { const t = window.__lab.crowd.talk(), o = document.querySelector('.ds-say.owner.v8s'); return { seg: t ? t.i : null, txt: t ? t.text : null, owner: o ? o.textContent : null, seen: !!window.__lab.save.seen.v8ask }; }));
          await sleep(250);
        }
        const L = A.lines, f1 = await f1Of11b(page), td = await told10(page);
        const segTx = stay === 1 ? [L.open, L.openMute] : [L.hint];
        const r = { stay, who: A.who, reg: !!reg, seen0, segOk: tl.every(x => segTx.includes(x.txt)), owner: tl.filter(x => x.owner).length, ownerTx: (tl.find(x => x.owner) || {}).owner || null,
          seenAt: tl.findIndex(x => x.seen), f1, td, ask: U.ownerAsk, err: errs(page).length, et: errTxt(page) };
        r.ok = r.reg && !seen0 && r.segOk && !r.owner && r.seenAt >= 0 && !/v8ask/.test(f1) && !td.ls && !td.mem && !r.err;
        return r;
      } catch (e) { return { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    };
    const a = await one(1), b = await one(2);
    const f = r => r.ex ? '例外 ' + r.ex : `停第 ${r.stay} 段（${r.who}）6 秒：段落對 ${r.segOk}、老闆那句出現 ${r.owner} 次${r.ownerTx ? '「' + r.ownerTx + '」' : ''}、seen.v8ask 第 ${r.seenAt} 拍記、f1 ${r.f1}、told ${J(r.td)}`;
    record('U62', size, a.ok && b.ok, `${f(a)}｜${f(b)}；${a.et || ''}`);
  }

  // ---------------- U63：Y7 老闆剛開口就點熟客 ----------------
  if (want('U63')) {
    // (a) 記得原句的：每日留片那句
    const resay = async () => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await page.addInitScript(HOLD11B);
        await start(page, { q: Q('&crowd=1'), seed: { pos: 3, money: 3000 }, seen: SEEN2, wait: 800, patch: REGS9(true, true) });
        await clear9(page);
        const slot = await C(page, () => window.__lab.crowd.spawn('akai', 'c-rock', { freeze: true })); await sleep(600);
        await release11b(page);
        let got = false; for (let k = 0; k < 8 && !got; k++) { got = await page.waitForFunction(() => { const e = document.querySelector('.ds-say.owner.wait:not(.chat)'); if (e && !window.__lineAt) window.__lineAt = Date.now(); return !!e; }, null, { timeout: 1500, polling: 'raf' }).then(() => true, () => false); if (!got) await guestOff11b(page); }   // 客人那句先出來＝先點掉（老闆等他講完才講）
        const line = await ownerWait11b(page);
        await C(page, BOTH11B);
        await C(page, () => { window.__tapAt = Date.now(); });
        await tapHot(page, `h => h.id === 'cw-${slot}'`);
        const dt = await C(page, () => window.__tapAt - window.__lineAt);
        const chat = await talkNow(page); await sleep(300);
        const f1a = await f1Of11b(page);   // 原句講的那一刻記的（一位一則）；重講不再記
        const mid = await C(page, () => ({ owner: !!document.querySelector('.ds-say.owner:not(.chat)'), chat: !!window.__lab.crowd.talk() }));
        if (w === 390 || w === 430) { await opaque(page, '.ds-say.chat'); await shot11b(page, 'y7-chat', w, h); }
        await walk9(page);
        await sleep(300);
        const lb = await bub9(page); if (lb) await page.touchscreen.tap(lb.under && lb.under.onBub ? lb.under.x : lb.cx, lb.under && lb.under.onBub ? lb.under.y : lb.cy);
        const closed = await until(page, () => !window.__lab.crowd.talk() && !document.querySelector('.ds-say.chat'), null, 3000);
        let back = null; const t0 = Date.now();
        while (Date.now() - t0 < 12000) { back = await ownerWait11b(page); if (back) break; await guestOff11b(page); await sleep(200); }
        const backMs = Date.now() - t0;
        if (back && (w === 390 || w === 430)) { await opaque(page, '.ds-say.owner.wait'); await shot11b(page, 'y7-resay', w, h); }
        await sleep(600);
        const both = await bothStop11b(page), f1b = await f1Of11b(page);
        const r = { got, line, dt, chat, mid, closed, back, backMs, both, f1: f1a === f1b ? 'same' : f1a + '→' + f1b, err: errs(page).length, et: errTxt(page) };
        r.valid = got && dt >= 0 && dt < 600;
        r.ok = r.valid && !!line && chat && !mid.owner && mid.chat && closed && back === line && both.n > 20 && both.both === 0 && /今天幫你留了一張/.test(line) && r.f1 === 'same' && /dailyNew/.test(f1a) && !r.err;
        return r;
      } catch (e) { return { ok: false, valid: true, ex: e.stack }; } finally { await ctx.close(); }
    };
    let a = null, tries = 0;
    for (; tries < 3; tries++) { a = await resay(); if (a.valid) break; }
    // (b)(c) 記不得原句的：直接 stage.say 一句等點的
    const raw = async v8off => {
      const { ctx, page } = await page8(browser, w, h);
      try {
        await start(page, { q: Q('&crowd=1'), seed: { pos: 3, money: 3000 }, seen: SEEN2, v8off, wait: 1200, patch: REGS9(true, true), noDaily: true });
        await ownerOff10(page);
        await clear9(page);
        const slot = await C(page, () => window.__lab.crowd.spawn('akai', 'c-rock', { freeze: true })); await sleep(600);
        await C(page, BOTH11B);
        const sw = await C(page, () => { const e = window.__lab.stage.say('o', '老闆測試這一句', { tone: 'owner', ms: 2600 }); window.__sayAt = Date.now(); return !!(e && e.classList && e.classList.contains('wait')); });
        await tapHot(page, `h => h.id === 'cw-${slot}'`);
        const tapAt = await C(page, () => Date.now() - window.__sayAt);
        await page.waitForFunction(() => { const t = window.__lab.crowd.talk(); if (t && t.text && !window.__chatAt) window.__chatAt = { t: Date.now(), owner: !!document.querySelector('.ds-say.owner:not(.chat)') }; return !!window.__chatAt; }, null, { timeout: 5000, polling: 'raf' }).catch(() => {});
        const at = await C(page, () => window.__chatAt && { ms: window.__chatAt.t - window.__sayAt, owner: window.__chatAt.owner });
        await sleep(1500);
        const both = await bothStop11b(page);
        await C(page, () => window.__lab.crowd.close());
        return { v8: await C(page, () => !!window.__lab.run.v8), sw, tapAt, at, both, err: errs(page).length };
      } catch (e) { return { ex: e.stack }; } finally { await ctx.close(); }
    };
    const b = await raw(false), c = await raw(true);
    const bOk = !b.ex && b.v8 && b.sw && b.tapAt < 600 && !!b.at && b.at.ms >= 580 && b.at.ms < 1800 && !b.at.owner && b.both.both === 0 && !b.err;
    const cOk = !c.ex && !c.v8 && c.sw && c.tapAt < 600 && !!c.at && c.at.ms < 450 && c.at.owner && !c.err;
    record('U63', size, a.ok && bOk && cOk, `(a) 每日留片那句（第 ${tries + 1} 次）：${a.ex ? '例外 ' + a.ex : `那句出來 ${a.dt} ms 後點阿凱、聊天開 ${a.chat}、聊天時老闆那句在 ${a.mid.owner}、收掉 ${a.closed}、` +
      `${a.backMs} ms 後重講「${a.back}」（原句「${a.line}」）、同框 ${a.both.both}/${a.both.n} 拍${a.both.ex.length ? J(a.both.ex) : ''}、f1 ${a.f1}`}｜` +
      `(b) stage.say 那句：${b.ex ? '例外 ' + b.ex : `${b.tapAt} ms 點、聊天 ${J(b.at)}、同框 ${b.both.both}/${b.both.n}`}｜(c) v8 關：${c.ex ? '例外 ' + c.ex : `${c.tapAt} ms 點、聊天 ${J(c.at)}（照舊）`}；${a.et || ''}`);
  }

  // ---------------- U64：Y9 重新整理後委託那位再進來一次 ----------------
  if (want('U64')) {
    const { ctx, page } = await page8(browser, w, h);
    let r = null;
    const reload = async () => { await openTitle(page, Q('&crowd=1')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000);
      await until(page, () => { const s = window.__lab.crowd.state(); return !!(s && s.ask); }, null, 5000); return C(page, () => window.__lab.crowd.state().ask); };
    const v8ls = () => C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); return { came: (s.v8 || {}).came || null, re: (s.v8 || {}).re || null, told: (s.v8 || {}).told || null }; });
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1200, patch: REGS10([], true) });
      const A = await askV(page), k = await C(page, A => { const r = window.__lab.run; return [r.seedKey, r.runNo, A.round, A.id].join('#'); }, A);
      const w1 = await waitRegular(page, A.who, 30000), v1 = await v8ls();
      const a1 = await reload();
      await ownerOff10(page);
      const w2 = await waitRegular(page, A.who, 30000); await sleep(600);
      const mk2 = await mk10(page), v2 = await v8ls();
      const a2 = await reload(); await sleep(400);
      const v3 = await v8ls();
      await C(page, k => { window.__lab.save.v8.told = k; const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.v8 = Object.assign({}, s.v8, { told: k }); localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, k);
      const a3 = await reload();
      r = { who: A.who, k, w1: !!w1, v1, a1, w2: !!w2, mk2, v2, a2, v3, a3, err: errs(page).length, et: errTxt(page) };
      r.ok = A.state === 'open' && r.w1 && v1.came === k && !v1.re && !!a1 && a1.who === A.who && !a1.done && !a1.told && r.w2 && mk2 === 1 && v2.came === k && v2.re === k + '#9' &&
        !!a2 && a2.done && !a2.told && v3.re === k + '#9' && !!a3 && a3.done && a3.told && !r.err;
    } catch (e) { r = { ok: false, ex: e.stack }; } finally { await ctx.close(); }
    record('U64', size, r.ok, r.ex ? '例外 ' + r.ex : `${r.who}（${r.k}）：第一次進來 ${r.w1}、存檔 ${J(r.v1)}｜重新整理 ask ${J(r.a1)} → 再推門 ${r.w2}、「！」${r.mk2}、存檔 ${J(r.v2)}｜` +
      `再重新整理 ask ${J(r.a2)}｜told 後重新整理 ask ${J(r.a3)}；${r.et}`);
  }
}

const browser = await launch();
for (const [w, h] of SIZES) await runSize(browser, w, h);
for (let i = 0; i < SIZES.length; i++) await runSize2(browser, SIZES[i][0], SIZES[i][1], i === 0);
for (const [w, h] of SIZES) await runSize3(browser, w, h);
for (const [w, h] of SIZES) await runSizeU4(browser, w, h);
for (const [w, h] of SIZES) await runSizeU5(browser, w, h);   // v8.2 畫面棒 U5（U25–U29）
for (const [w, h] of SIZES) await runSizeU6(browser, w, h);   // v8.2 畫面棒 U6（U30–U34）
for (const [w, h] of SIZES) await runSizeU7(browser, w, h);   // v8.3 畫面棒 U7（U35–U39）
for (const [w, h] of SIZES) await runSizeU8(browser, w, h);   // v8.3 畫面棒 U8（U40–U44）
for (const [w, h] of SIZES) await runSizeU9(browser, w, h);   // v8.4 施工棒 U9（U45–U49）
for (const [w, h] of SIZES) await runSizeU10(browser, w, h);   // v8.5 施工棒 U10（U50–U56）
for (const [w, h] of SIZES) await runSizeU11a(browser, w, h);   // v8.6 施工棒 U11a（U57–U58）
for (const [w, h] of SIZES) await runSizeU11b(browser, w, h);   // v8.6 施工棒 U11b（U59–U64）
await browser.close();
if (HEAD_SRV) HEAD_SRV.srv.kill();
const fail = results.filter(r => !r.ok);
console.log(`\n${results.length - fail.length}/${results.length} 通過`);
process.exit(fail.length ? 1 : 0);

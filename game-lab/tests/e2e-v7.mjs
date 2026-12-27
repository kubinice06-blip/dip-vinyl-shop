// game-lab/tests/e2e-v7.mjs：v7「讓對決更好玩」的畫面（dev/v7/ui/PLAN.md §3、§1 各項（f）；實作紀錄 dev/v7/ui/BUILD.md）
// 跑法：LAB_BASE=http://localhost:8790 LAB_SIZES=390x664,375x548 node game-lab/tests/e2e-v7.mjs
//       V7_ONLY=V1,V2 只跑幾項；V7_BASE=<資料夾>＝V0 逐像素比對用的底圖（dev/v7/ui/mock/base.mjs 拍的 base-<尺寸>-duel-*.png；沒有就略過那一小項、照實寫）
//
// 第一段（對決：色背與手牌）：
//   V0   v7 全關＝舊畫面：整頁沒有 v7 開頭的 class、他那格是「？」＋「蓋著」、稱號籤／品底小籤／頻率圓點／相剋說明那行照舊、封面上的 −1 與「壓」照舊；有底圖就逐像素比（舞台以下）
//   V0b  v7 全關的其他畫面：來客、包包、配件、戰利品、挑王牌面板都沒有 v7 開頭的 class
//   V1   色背開場：三欄（亮著的全名、蓋著的那一格「？」排最後、只有 class 與 data-k）、王牌籤、「他・手上三張」、讀屏字、沒有封面與卡片 id、收掉的四樣、面積 ≥80%、字級 ≥11
//   V2   色背底下的詞：逐張打開，字與顏色＝測試自己用 E.preview 算的；「剋 −N」＝hitFloor；王牌跟同色的一般牌分開；收回＝清空；詞不相碰；點副色直接丟
//   V2b  封色那一手：那一色的欄 .seal、沒開牌就寫「封住」、開哪張都是、讀屏字（封住）、下一手收掉
//   V3   點名字小框：往上開、不蓋色背、整個在畫面裡、點擊區 ≥40×40、「▾」≥12px、點別處關、離開對決不留
//   V4   手牌小標：全名＝主打色、數字＝那一軸的星、點得到自己那張、字級 ≥11；打開一張後右邊那疊換到右上
//   V4b  聽膩、快膩、壓過併進小標：−1、黃點、「壓」；斜紋留在封面；封面上沒有舊的三個記號；v7 全關＝照舊
//   V6   王牌能力框：不蓋色背、不蓋他的聲望條、不蓋提示框（發動前要看得到提示那句）、「發動」≥44 高、打開王牌不寫詞
//   V6b  能力五行字的王牌（黃道借星，框更高）：一樣不蓋色背／聲望條／提示框；矮盤面收成精簡版（.v7s：註腳收掉，字與「發動」都在）
//   V10  他剩兩張、一張：空位從最右邊開始、三欄 x 不動、「手上兩張」「最後一張」、讀屏只念還在的
//   V11  手牌六張＋碳纖維刷拿掉的那張：六張都有小標而且點得到、拿掉那一欄（全名、顏色、沒有刪除線、「拿掉」）、詞不相碰、第 2 手起不畫
//   V12  六星（手牌那一半）：戰利品保留壓到 6 星的那張，小標星數格實心、不掛「壓」
// 第二段（對決：休息與結果）：
//   V5   休息：揭曉停住時丟出去那張 .v7out（不是 .gone）、其餘的牌 x 不動、休息表還沒套；點繼續＝原地變成休息（壓暗、休息籤的數字＝view().rest、讀屏字、小標不變淡）；
//        點休息中的那張＝抖一下不打開；每手數字 −1、到 0 恢復；第 4 手可出的張數、籤與小標都點得到自己那張、橫籤 ≥36×16；休息 3 手與 2 手各跑一遍；第 3 位不休息、照舊補牌
//   V5b  第一次休息的小提示：字＝tipRest 代入這一場休息幾手、不擋點擊、同一時間最多一則提示、看過就不再出現
//   V5c  打到一半回標題重進：休息表、休息籤、他手上兩張色背＋一個空位都照舊
//   V5d  只開一部分規則（v7 'b2,b3'）：有 .v7r 沒有 .v7；休息籤與壓暗都有樣式；沒有小標與色背；聽膩的牌照現行畫斜紋與「−1」
//   V7   結果句（直接餵 clashText 五組）：沒線索不加「讀對了。」、有線索照舊、readHonest 照舊「他照實出。」、read＋唬人兩種第三行；不帶 o 逐字照舊
//   V8   大場面的章：他唬人你看穿的一手一顆「看穿」、不蓋字、不擋點擊、停住等點、點了一起收；最擠的字（打穿王牌＋14 個字的第三行）不相交；收尾那一手不蓋小章
//   V9   結果框放得下：三句補充句＋翻面＋新句，矮盤面先壓成一行（.v7x1）、紀錄裡是全文
// 第三段（來客畫面與包包）：
//   V12b 六星與這一趟的星數（V12 的另一半）：包包裡保留成 6 星的那張實心格、不掛「壓」（保留後又給醫生壓過的才掛）、王牌那格沒有；戰利品列的實心格＝pending.kept 裡 6 星的張數、收了以後包包裡還是 6；
//        櫃檯箱子架上每一張畫的星＝E.v7Card、買一張 → 包包裡那張跟架上一樣
//   V13  來客畫面（第 6 位）：不自己跳上場面板；頭像下「主打○○」五顆（全名、屬性色底）；「這一輪上場」＋五張＝E.lineupPolicy＋「換」；「下一位」下緣 ≤ 底欄上緣、底欄下緣 ≤ 視窗高；沒有「櫃檯到貨」；
//        沒看過上場面板的人＝老闆說那一句、不跳面板
//   V13b 換與不換：點列 → 上場面板、頂排主打籤＝還沒打的客人；換一張、就這五張 → 列上是新的五張、右端「已定」；重種不開面板直接「下一位」→ run.lineup＝E.lineupPolicy 的五張
//   V13c 櫃檯到貨（裁定 33）：第 1 位、第 6 位沒有；打完第 6 位到第 7 位 → 在（字、讀屏字、≥40×40、整個在畫面裡）；點它 → 櫃檯抽屜（配件＝run.shop.relics，名字與說明＝E.relicInfo）；關掉就不亮、重進也不亮；第 11 位一進來就在
//   V13d v7 的一趟裡去切磋：舊畫面（.dl 沒有 .v7／.v7r、他那格「？」）；要挑上場時照列上五張送出、不跳面板
//   V13e 一輪中途（第 7 位）：右端「已定」（.lk0）跟第 6 位的「換」同一個位置；讀屏字；點整列＝開包包
//   V13f 資料卡：「主打：○○」（v7 全關＝照舊「常出：」）；規則卡上場那一段＝wearRule＋luRule＋restRule（v7 全關＝原本那兩句）
//   V13g 配件：配件面板的名字與說明＝E.relicInfo；撞主修（加星的配件一次一件）＝櫃檯與領獎都出「換主修」的單子、那句剛好一次；v7 全關＝兩件都帶、不出單子
//   V13h 攤位的配件：市集小物攤（買）與老闆的倉庫（免費）的名字與說明＝E.relicInfo；撞主修一樣出單子；錢要靠賣主修才夠時買鈕能按
// 第四段（開局、規則卡、試玩）：
//   V14  開局帶一件：存檔三件 → 挑王牌面板關掉之後才出帶一件面板（三列、第一列選著、列高 ≥56、名字與說明＝E.relicInfo、小字＝carryNote、沒有關閉鈕、放得下不捲）；
//        點第二列、「就帶這件」→ run.relics／save.relics 只剩那一件、櫃檯配件跟著重算、底欄配件出來；打完第 1 位回到來客畫面再讀存檔＝還是那一件
//   V14b 存檔一件、沒有：不問（一件＝直接帶、沒有＝空的）
//   V14c v7 全關（&v7=0）、存檔三件：不問、三件都帶、整頁沒有 v7 開頭的 class
//   V15  規則卡：六行逐字不動（跟 v7 全關那一趟一樣）、正下方 .rv7＝ruleBacksHide（出貨值＝蓋一張的一趟、一行；hide 0 的一趟＝ruleBacks，在 V20c）、上場那一段「第 2 輪起…休息 {n} 手」、375×548 放得下不捲（沒學小卡與學會的小卡全亮兩種都量）；v7 全關＝沒有 .rv7、原本那兩句
//   V15b 王牌的翻面三處（a4 的一趟 Lv1 就有）：規則卡翻面那一段、挑王牌面板（.apx-lv 不寫「學會翻面」、.apx-enc 看得到）、包包點王牌的資訊；v7 全關同樣 Lv1＝照舊（沒有、寫「下一級：學會翻面」）
//   V16  老闆第一次講色背那句：客人開場白之後出、字＝ownerBacksHide（出貨值＝蓋一張的一趟；hide 0 的一趟＝ownerBacks，在 V20c）、.v7s（z 7，名牌蓋不到）、色背金框（2px、閃三下、不吃點擊）；打開一張都還在；減少動態＝框照有不閃；
//        丟第一手＝一起收、記 save.seen.v7backs；下一場不再說；舊規則的一趟、序章那一場不說（切磋在 V13d 一起量）
//   V17  試玩面板「v7」那一段：沒帶 ?try=1 沒有小鈕；七顆（高 ≥44、字 ≥11）；色背開打（.dl.v7）；全關對照（同一位客人、舊畫面）；休息 3↔2 手（鈕上的字、content 那一組鍵、
//        開好的那一趟的快照與 view().restN、規則卡那句、重新整理回 3）；第 6 位上場列；舊的兩句在 v7 的一趟讀 C.v7.ui；帶配件開打（帶一件面板三列）；翻面（第 2 手、吐司寫的那一步真的會翻面）
//   V9b  結果框（獨立驗證補）：上一手留下 .v7x／.v7x1 時，這一手四句補充句照樣另起一行（.l2.wrap）、看得到的每一句都在框裡；跟框上沒有留 class 時一模一樣
//   V9c  結果框（獨立驗證補）：補充句跟數字同一行、收掉也不會變矮的那一手（「剋不動」三行字＋一句補充句），不掛 .v7x，補充句看得到、在框裡
//   V18  正式站保護（獨立驗證補）：把 hostname 換成 dipvinyl.tw／www.dipvinyl.tw（請求由本機伺服器回，程式同一份）＝帶 ?try=1 也沒有試玩小鈕、沒有試玩面板、沒有「v7」那一段的鈕、
//        沒有 __lab；sessionStorage 預先塞好試玩的接續指令（v7go:backs）也不會被執行（還在標題、沒有開出一趟、指令原封不動）。對照：<任何>.pages.dev 不帶 ?try 就有小鈕、點開有 v7 七顆
//   V19  新帳號真的走完序章（店主 12-10 試玩回饋一、五）：沒有存檔、不帶 &v7=0 → 這一趟開局就有 v7 快照（十一條）；序章那一場照舊（.dl 沒有 v7、他那格「？」、對決沒有快照、老闆不講色背）；
//        猜中＝吐司「猜中 +$500」剛好一次、在老闆「……你眼光真不錯。」（O8r）開口那一刻出；「猜中的有賞。」那一句拿掉了（店主 12-13，v9 回饋五）：劇本沒有 O8g、對白框沒念過、「眼光真不錯」下一句就是 O9；
//        run.money＝開局＋C.guessBonus.money、run.guess；猜錯（另一頁）＝吐司沒有、run 沒有 guess 這一欄；
//        打完領獎（這時已經是 v7）：掉的那張收進包包（pending 沒有 kept）、老闆送的配件名字與說明＝E.relicInfo、拿一件；第 1 位＝.dl.v7、他那格三張色背、老闆那句＝ownerBacks、丟第一手收掉；第 2 位色背照有、那句不再說（整趟一次）
// 第五段（蓋一張：店主 12-10 試玩回饋七；C.v7.backs.hide，預設 1。dev/v7/ui/BUILD-2.md C 段）：
//   V19w 老闆分句帶過、色背那行詞上面的說明字（店主 12-10「看不懂這個機制到底是怎樣？」；RULINGS 裁定 42；不帶 ?fast=1＝小提示等點）：
//        第 1 手三則照順序（這幾張是他手上的牌 → 封套寫的是屬性、「？」還蓋著 → 他這句話在暗示）、各自等點、圈著東西；點完才出舞台上那一句；
//        打開一張牌：說明字「他出這張，你會」亮在那行詞上面、再兩則；點提示牌不收；收回手牌說明字收；五則記成看過。hide 0 的一趟第二則換句；舊規則的一趟都沒有
//   V20  蓋著的那張：每一手他有拿牌就剛好一格 .bk.hid（深色、只寫「？」、沒有 data-a／屬性色的 class／屬性名）、沒拿牌的尾盤沒有；整個對決的 DOM（含 class、aria、data-*、style）跟蓋著那張是什麼顏色無關
//        （把蓋著那張換成別色的牌重畫、逐張打開手牌：outerHTML 逐字相同；E.view／E.backLook 也一樣）；打開一張牌時它底下寫「？」；「他・手上三張」那行照舊
//   V20b 翻面的時機：揭曉停住時還沒翻；下一手才翻（那一欄 .flip＋「？」那一面 .fq、動畫 dlBkOut／dlBkIn 360 ms、顏色＝上一手蓋著那張的主打色）；他把蓋著那張丟出去＝沒有翻面；演完重畫不重播；減少動態＝直接換
//   V21  櫃檯不列身上已經有的配件（獨立驗證二補；dev/v7/ui/VERIFY-2.md）：櫃檯是這一輪開頭擺的，之後領獎拿到同一件（新帳號序章老闆送的三選一最常見），
//        引擎不賣第二件。v7 的一趟：那一件不列、別件照買；只剩那一件＝「櫃檯的配件賣完了…」、底欄「櫃檯到貨」不亮。舊規則的一趟照舊列著（那條路的畫面不動）
//   V20c hide 0 的一趟＝照舊：三張都亮、沒有 .hid／.flip／「？」、詞三欄都算、規則卡與老闆那句是舊句；快照沒有 hide 那一欄（改版前開的一趟）也一樣
//   V20d 試玩面板第七顆「色背：剛拿的蓋著／全亮」：鈕上的字、小字、按了只換 content（已經開好的一趟不變）、之後新開的一趟照新的、重新整理回出貨值
import fs from 'fs';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { launch, newPage, SIZES as SIZES0, record, results, sleep, Q, jsClick, waitScreen, duelReady, seedRun, openTitle, tapAt, lootReady, passLoot, tapReady, tapHot, marketOpen, prologueToDuel, answerBargain, tapSay, passStamp, URL0 } from './e2e-lib.mjs';

const SIZES = process.env.LAB_SIZES ? SIZES0 : [[390, 664], [375, 548]];
const ONLY = (process.env.V7_ONLY || '').split(',').filter(Boolean);
const want = n => !ONLY.length || ONLY.includes(n);
const BASE_DIR = process.env.V7_BASE || '/tmp/claude-0/s/913273823859/scratchpad/v7/ui/shots';
const C = (page, f, a) => page.evaluate(f, a);
const J = x => JSON.stringify(x);
const errs = page => (page._errors || []).filter(e => !/favicon/.test(e));
const errTxt = page => `錯誤 ${errs(page).length}${errs(page).length ? '：' + errs(page).slice(0, 2).join(' / ') : ''}`;
const ZH = { c: '經典', o: '冷門', h: '硬蕊' };

// 一次性老闆小提示全部記成看過（不要蓋住要量的東西）
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7color', 'tip_v7hint', 'tip_v7look', 'tip_v7tone', 'tip_v8tag'];
const seenAll = extra => Object.assign({ night: true, apexPick: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, encore: true, v7backs: true }, Object.fromEntries(TIPS.map(k => [k, true])), extra || {});
// 種一趟（v7 的一趟：v7 '1'；舊規則：'0'）→ 標題「繼續試煉」→ 來客畫面。o.seed＝seedRun 的參數；o.patch＝種好之後直接蓋進存檔的 run（函式字串在頁面裡跑：(run, save, C, E) => {…}）
const MAIN = { runNo: 2, ace: 'hall', ownAces: ['hall'], pos: 7, seedKey: '20261107', hp: 13, maxHp: 13, atk: 2, def: 1, level: 4 };
async function start(page, o = {}) {
  const q = o.q || Q('&fast=1');
  await openTitle(page, q);
  if (o.gifts) await C(page, g => { Object.assign(window.DipLabContent.gifts, g); }, o.gifts);   // 老闆送的四張是開這一趟時放進包包的：種檔前先換 content（重新整理之後 content 回到出貨值，包包照存檔）。V0 的底圖用
  if (o.hide != null) await C(page, hd => { window.DipLabContent.v7.backs.hide = hd; }, o.hide);   // 蓋不蓋一張也是開這一趟時拍進快照的（重新整理之後 content 回到出貨值 1，這一趟照快照）
  if (o.restN) await C(page, n => { window.DipLabContent.v7.rest.n = n; }, o.restN);   // 休息幾手是開這一趟時拍進快照的：種檔前先改 content（重新整理之後 content 回到出貨值，這一趟照快照）
  await seedRun(page, Object.assign({ v7: '1', seen: seenAll(o.seen) }, MAIN, o.seed || {}));
  if (o.patch) await C(page, src => {
    const s = JSON.parse(localStorage.getItem('dipGameLab_v1'));
    (0, eval)('(' + src + ')')(s.run, s, window.DipLabContent, window.DipLabEngine);
    localStorage.setItem('dipGameLab_v1', JSON.stringify(s));
  }, String(o.patch));
  await openTitle(page, q);
  await jsClick(page, '[data-a=cont]');
  await waitScreen(page, 'night', 20000);
  await sleep(o.fastWait || 700);
}
const luGo = async page => { if (await page.$('.lb-sheet.lineup [data-a=luGo]')) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(600); return true; } return false; };
const patchSave = (page, fn) => C(page, src => {
  const s = JSON.parse(localStorage.getItem('dipGameLab_v1'));
  const r = (0, eval)('(' + src + ')')(s.run, s, window.DipLabContent, window.DipLabEngine);
  localStorage.setItem('dipGameLab_v1', JSON.stringify(s));
  return r === undefined ? null : r;
}, String(fn));
// o.patch2＝上場五張挑好（存檔裡有 run.lineup）之後再蓋存檔，回標題重進（要指定上場哪一張的測項用）
async function toDuel(page, o = {}) {
  await start(page, o);
  const went = await luGo(page);
  // 第三段起（b3 的一趟）：要挑上場時不自己跳面板（按「下一位」照列上那五張送）。要先把上場定下來再蓋存檔的測項（patch2）＝照玩家的路：點上場列的「換」→ 就這五張
  if (o.patch2 && !went && (await page.$('.lb-lurow.v7[data-a=luSwap]'))) {
    await jsClick(page, '.lb-lurow.v7');
    await page.waitForSelector('#panel > .lb-sheet.lineup [data-a=luGo]', { timeout: 5000 }).catch(() => {});
    await sleep(400);
    await luGo(page);
  }
  if (o.patch2) {
    const q = o.q || Q('&fast=1');
    await patchSave(page, o.patch2);
    await openTitle(page, q);
    await jsClick(page, '[data-a=cont]');
    await waitScreen(page, 'night', 20000);
    await sleep(700);
    await luGo(page);
  }
  await jsClick(page, '[data-a=go]');
  const ok = await duelReady(page, 30000);
  await sleep(o.settle || 500);
  return ok;
}
// ---- 第四段：照玩家的路開新的一趟（標題「再挑戰一趟」→ 種子 → 特價箱 → 挑王牌面板 → 帶一件面板）----
// o.relics＝上一趟留在存檔的配件；o.q＝網址（v7 全關＝加 &v7=0：畫面的 createRun 照網址）；o.acePanel＝挑王牌面板要出來（seen.apexPick 不記）；o.onAce(page)＝面板開著時量東西
// 走到「帶一件面板出來」或「來客畫面站穩、沒有面板」為止 → { carry, order（依序看到的面板）, ms }
async function newRunFlow(page, o = {}) {
  const q = o.q || Q('&fast=1');
  await openTitle(page, q);
  await seedRun(page, Object.assign({ v7: '1', seen: seenAll(Object.assign({ apexPick: !o.acePanel }, o.seen || {})) }, MAIN, { pos: 1 }));
  await C(page, rel => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.run = null; s.relics = rel; s.prologueDone = true;
    s.runs = [{ seedKey: 'e2e', runNo: 1, ace: 'hall', result: 'lose', reached: 12, bestStreak: 3, taken: 5, wins: 11 }]; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, o.relics || []);
  await openTitle(page, q);
  await jsClick(page, '[data-a=push]');
  const t0 = Date.now(), order = []; let carry = false, calm = 0, aceDone = false;
  while (Date.now() - t0 < 60000) {
    const st = await C(page, () => ({ scr: window.__lab.screen(), sheet: [...document.querySelectorAll('#panel > .lb-sheet')].map(x => x.className).join('|'), ec: !!document.querySelector('.ec-drawer'), run: !!window.__lab.run,
      picked: !!(window.__lab.run && window.__lab.run.shop && window.__lab.run.shop.bargainPicked), busy: !!document.querySelector('.lb-toast:not(.out), .ds-say.owner') }));
    const kind = /v7carry/.test(st.sheet) ? 'v7carry' : /apxpick/.test(st.sheet) ? 'apxpick' : /seeds/.test(st.sheet) ? 'seeds' : (st.ec || /bargain/.test(st.sheet)) ? 'bargain' : st.sheet ? 'other' : '';
    if (kind && order[order.length - 1] !== kind) order.push(kind);
    if (kind === 'v7carry') { carry = true; break; }
    if (kind === 'seeds') await jsClick(page, '.lb-sheet.seeds [data-a=ok]');
    else if (kind === 'apxpick') { if (!aceDone) { aceDone = true; await sleep(500); if (o.onAce) await o.onAce(page); } await jsClick(page, '.lb-sheet.apxpick [data-a=ok]'); await sleep(300); }
    else if (kind === 'bargain') await answerBargain(page);
    else if (st.scr === 'night' && st.run && st.picked && !st.busy) { if (++calm >= 8) break; }
    else { calm = 0; if (st.scr !== 'night') await page.mouse.click(page.viewportSize().width / 2, 120).catch(() => {}); }
    await sleep(350);
  }
  await sleep(700);
  return { carry, order, ms: Date.now() - t0 };
}
const waitTip = async page => { await page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return !b || b.hidden; }, null, { timeout: 9000 }).catch(() => {}); await sleep(250); };
// 整頁有沒有 class 以 v7 開頭的元素（回前幾個的 class）
const v7Classes = page => C(page, () => [...document.querySelectorAll('*')].filter(e => e.classList && [...e.classList].some(c => /^v7/.test(c))).slice(0, 5).map(e => e.className));
// 丟一手、等到下一手可以選牌（autoNext 預設開著＝自己換手）
async function playHand(page, act) {
  const ok = await C(page, a => window.DipLabDuel.api().play(a), act);
  await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && !D.api().busy() && (D.debug().phase === 'choose' || (D.api().view() || {}).over); }, null, { timeout: 15000 }).catch(() => {});
  await sleep(350);
  return ok;
}
// ---- 第二段：停住等點的檔（autoNext:false、不加速）----
// 丟一手、等到揭曉停住（「點一下繼續」）
async function throwHold(page, act) {
  C(page, a => { window.DipLabDuel.api().play(a); }, act).catch(() => {});
  const ok = await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && D.api().waiting(); }, null, { timeout: 15000 }).then(() => true, () => false);
  await sleep(700);   // 停住後 500 ms 內的點擊不算（HOLD_GUARD）
  return ok;
}
// 點一下繼續、等到下一手可以選牌（或這一場打完）
async function tapGo(page) {
  const r = await C(page, () => { const b = document.querySelector('.dl .dl-t').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * 0.3 }; });
  await page.touchscreen.tap(r.x, r.y);
  await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && !D.api().waiting() && ((!D.api().busy() && D.debug().phase === 'choose') || (D.api().view() || {}).over || D.debug().phase === 'over'); }, null, { timeout: 15000 }).catch(() => {});
  await sleep(600);
}
// 手牌現在的樣子（每張的 x、是不是休息／留空位、休息籤、小標、封面的 filter、讀屏字）＋引擎那邊真的休息表
const handLook = page => C(page, () => {
  const D = window.DipLabDuel, v = D.api().view(), raw = window.__lab.rawDuel(), R = e => e.getBoundingClientRect(), r1 = n => Math.round(n * 10) / 10;
  const own = (t, e) => { if (!e) return null; const r = R(e), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(hit && t.contains(hit)); };
  return { n: v.n, rest: Array.isArray(v.rest) ? v.rest.slice() : null, restN: v.restN || null, raw: raw && raw.p && Array.isArray(raw.p.rest) ? raw.p.rest.slice() : null, cls: document.querySelector('.dl').className, waiting: D.api().waiting(), open: D.debug().open, pop: !!document.querySelector('.dl-p .pop .ab'), over: !!v.over,
    tiles: [...document.querySelectorAll('.dl-p .tiles .tile')].map(t => { const tg = t.querySelector('.v7r'), ch = t.querySelector('.v7c'), cv = t.querySelector('.cv'), b = t.querySelector('.cvw'), tr = tg && R(tg), sk = t.querySelector('.sk');
      return { i: t.dataset.i, x: r1(R(t).left), rest: t.classList.contains('v7rest'), out: t.classList.contains('v7out'), gone: t.classList.contains('gone'), shk: t.classList.contains('v7shk'), vis: getComputedStyle(t).visibility,
        tag: tg ? { h: tg.classList.contains('h'), r: tg.classList.contains('r'), n: tg.querySelector('.n').textContent, tx: tg.textContent, box: [r1(tr.left), r1(tr.top), r1(tr.width), r1(tr.height)], bottom: r1(tr.bottom), fs: [...tg.children].map(e => parseFloat(getComputedStyle(e).fontSize)), own: own(t, tg), vis: !!tg.offsetParent } : null,
        chip: ch ? { op: getComputedStyle(ch).opacity, own: own(t, ch) } : null, filter: cv ? getComputedStyle(cv).filter : '', aria: b.getAttribute('aria-label'), dis: b.getAttribute('aria-disabled'), sk: !!(sk && sk.offsetParent), wn: !!(t.querySelector('.cvw .wn') && t.querySelector('.cvw .wn').offsetParent) }; }) };
});
const near = (a, b) => Math.abs(a - b) <= 0.5;
// 休息的一整輪（V5）：第 7 位、停住等點、打四手。回 { ok, msg }
async function restPass(browser, w, h, restN) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
  let out;
  try {
    const ok = await toDuel(page, { q: Q(''), restN, seed: { autoNext: false, hp: 40, maxHp: 40 } });
    await waitTip(page);
    await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; window.DipLabDuel.api().rerender(); }); await sleep(300);
    const U = await C(page, () => window.DipLabContent.v7.ui);
    const S = [await handLook(page)], H = [], bad = [];
    let tap = null, open4 = null, vh = null;
    for (let k = 1; k <= 4; k++) {
      const act = await anyAct(page);
      const held = await throwHold(page, act);
      const hk = await handLook(page); hk.act = act; hk.held = held; H.push(hk);
      await tapGo(page);
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = Math.max(d.e.hp, 60); d.p.hp = Math.max(d.p.hp, 30); });
      S.push(await handLook(page));
      if (k === 1) {   // 第 2 手：點休息中的那張
        const before = S[1], n0 = before.n;
        await tapAt(page, '.dl-p .tile.v7rest .cvw'); await sleep(90);
        const a = await handLook(page);
        tap = { shk: a.tiles.some(t => t.rest && t.shk), pop: a.pop, open: a.open, n: a.n === n0 };
        await sleep(520);
        tap.off = !(await handLook(page)).tiles.some(t => t.shk);
        // 另一張可以出的牌打開著，再點休息中的那張：打開的那張照樣開著
        const free = before.tiles.find(t => t.i !== 'ace' && !t.rest);
        await tapAt(page, `.dl-p .tile[data-i="${free.i}"] .cvw`); await sleep(350);
        await tapAt(page, '.dl-p .tile.v7rest .cvw'); await sleep(200);
        const b = await handLook(page); tap.keep = b.open === +free.i;
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(650);
      }
      if (k === 3) {   // 第 4 手（最擠）：打開一張可出的牌，右邊那疊的籤與小標換到右側，仍然點得到自己那張
        const free = S[3].tiles.find(t => t.i !== 'ace' && !t.rest);
        await C(page, i => window.DipLabDuel.api().select(i), +free.i); await sleep(350);
        const o = await handLook(page);
        open4 = { i: free.i, tags: o.tiles.filter(t => t.tag).map(t => [t.i, t.tag.r, t.tag.own]), chips: o.tiles.filter(t => t.chip && t.i !== free.i).map(t => t.chip.own) };
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(350);
        vh = await C(page, () => innerHeight);
      }
    }
    // ---- 揭曉停住（四次）：丟的那張 .v7out 不是 .gone；其餘每張 x 跟這一手開始時一樣；休息表還沒套（畫面上的休息＝這一手開始時的）而引擎那邊已經算完
    H.forEach((hk, k) => {
      const s0 = S[k], t = hk.tiles.find(x => x.i === String(hk.act.i));
      if (!hk.held || !hk.waiting) bad.push(`第 ${k + 1} 手沒停住`);
      if (!t || !t.out || t.gone || t.vis !== 'hidden') bad.push(`第 ${k + 1} 手丟的那張不是 .v7out（${J(t && [t.out, t.gone, t.vis])}）`);
      if (hk.tiles.length !== s0.tiles.length || !hk.tiles.every((x, j) => near(x.x, s0.tiles[j].x))) bad.push(`第 ${k + 1} 手揭曉停住時牌動了 ${J(s0.tiles.map(x => x.x))} → ${J(hk.tiles.map(x => x.x))}`);
      if (J(hk.tiles.map(x => x.rest)) !== J(s0.tiles.map(x => x.rest))) bad.push(`第 ${k + 1} 手休息表在點繼續之前就套了`);
      if (!hk.raw || !(hk.raw[hk.act.i] > 0)) bad.push(`第 ${k + 1} 手引擎那邊沒有休息 ${J(hk.raw)}`);
    });
    // ---- 每一手開始：休息中的格子＝view().rest > 0 的格子，籤的數字、讀屏字、壓暗、小標不變淡、張數不變
    S.forEach((sk, k) => {
      const non = sk.tiles.filter(t => t.i !== 'ace');
      if (non.length !== 5) bad.push(`第 ${k + 1} 手手牌 ${non.length} 張`);
      non.forEach(t => { const r = sk.rest[+t.i] | 0;
        if (t.rest !== (r > 0)) bad.push(`第 ${k + 1} 手第 ${t.i} 格 .v7rest ${t.rest}、rest ${r}`);
        if (r > 0) { const want = U.rest.replace('{n}', r);
          if (!t.tag || t.tag.n !== String(r) || !t.tag.tx.includes(U.restTag)) bad.push(`第 ${k + 1} 手第 ${t.i} 格籤「${t.tag && t.tag.tx}」要 ${r}`);
          if (!t.aria.includes(want) || t.dis !== 'true') bad.push(`第 ${k + 1} 手第 ${t.i} 格讀屏「${t.aria}」`);
          if (!/brightness/.test(t.filter) || !/grayscale/.test(t.filter)) bad.push(`第 ${k + 1} 手第 ${t.i} 格沒壓暗 ${t.filter}`);
          if (!t.chip || t.chip.op !== '1') bad.push(`第 ${k + 1} 手第 ${t.i} 格小標 opacity ${t.chip && t.chip.op}`);
          if (r > sk.restN) bad.push(`籤 ${r} 超過 ${sk.restN}`);
          if (t.sk) bad.push(`休息中的牌還畫斜紋`);
        } else if (t.tag || t.dis || /brightness/.test(t.filter)) bad.push(`第 ${k + 1} 手第 ${t.i} 格沒在休息卻有籤或壓暗`);
      });
      if (k >= 1) { const p = S[k - 1].rest, a = H[k - 1].act.i; sk.rest.forEach((r, i) => { const want = i === a ? sk.restN : Math.max(0, (p[i] | 0) - 1); if (r !== want) bad.push(`第 ${k + 1} 手第 ${i} 格 ${r}（上一手 ${p[i]}、丟的是 ${a}）`); }); }
      if (k >= 2 && !sk.tiles.every((x, j) => near(x.x, S[1].tiles[j].x))) bad.push(`第 ${k + 1} 手牌的位置跟第 2 手不一樣 ${J(sk.tiles.map(x => x.x))}`);
    });
    // 第 1 手換第 2 手：上一手小列第一次長出來、整個盤面縮一號（現成的行為，舊規則也一樣）：x 會變，但順序不變、丟的那張還在原來那一格
    const order = S[1].tiles.map(t => t.i).join() === S[0].tiles.map(t => t.i).join() && S[1].tiles.every((t, j) => j === 0 || t.x > S[1].tiles[j - 1].x);
    // ---- 第 4 手（最擠）：可出的張數、籤與小標的中心點都落在自己那張、橫籤 ≥36×16、最下面一顆籤在畫面裡
    const s4 = S[3], non4 = s4.tiles.filter(t => t.i !== 'ace'), rest4 = non4.filter(t => t.rest), free4 = non4.filter(t => !t.rest);
    const wantRest4 = Math.min(3, restN);
    const d4 = rest4.length === wantRest4 && free4.length === 5 - wantRest4 && free4.length >= 1 && rest4.every(t => t.tag.own && t.tag.h && t.tag.box[2] >= 36 && t.tag.box[3] === 16 && t.tag.fs.every(f => f >= 11) && t.tag.bottom <= vh) && non4.every(t => t.chip.own) &&
      !!open4 && open4.tags.every(x => x[2]) && open4.chips.every(Boolean) && open4.tags.some(x => x[1]) === open4.tags.some(x => +x[0] > +open4.i);
    // ---- 到 0 恢復：休息 3 手＝第 1 手丟的那格在第 5 手回來；2 手＝第 4 手就回來
    const first = H[0].act.i, backAt = S.findIndex((sk, k) => k >= 1 && (sk.rest[first] | 0) === 0), backOk = backAt === restN + 1 && !S[backAt].tiles.find(t => t.i === String(first)).rest;
    const maxTag = Math.max(...S.flatMap(sk => sk.tiles.filter(t => t.tag).map(t => +t.tag.n)));
    const tapOk = !!tap && tap.shk && !tap.pop && tap.open == null && tap.n && tap.off && tap.keep;
    const okAll = ok && !bad.length && order && d4 && backOk && maxTag === restN && tapOk && S[0].restN === restN && /\bv7r\b/.test(S[0].cls) && !errs(page).length;
    out = { ok: okAll, msg: `休息 ${restN} 手（restN ${S[0].restN}、.dl「${S[0].cls}」）：四次揭曉停住都 .v7out、其餘牌不動、休息表點繼續才套 ${!bad.length}${bad.length ? '（' + bad.slice(0, 3).join('；') + '）' : ''}；` +
      `x 第 1 手 ${J(S[0].tiles.map(t => t.x))} → 第 2 手起 ${J(S[1].tiles.map(t => t.x))}（盤面縮一號那一次，順序不變 ${order}）；休息表 ${S.map(sk => J(sk.rest)).join(' → ')}；` +
      `點休息中的牌：抖 ${tap && tap.shk}（收掉 ${tap && tap.off}）、沒有屬性鈕 ${tap && !tap.pop}、沒打開 ${tap && tap.open == null}、手數沒變 ${tap && tap.n}、別張開著時點它照樣開著 ${tap && tap.keep}；` +
      `第 4 手可出 ${free4.length} 張、休息 ${rest4.length} 張，橫籤 ${J(rest4.map(t => t.tag.box))}（字 ${J(rest4[0] && rest4[0].tag.fs)}px）、籤與小標都點得到自己那張 ${d4}、打開第 ${open4 && open4.i} 張後 ${J(open4 && open4.tags)}；第 1 手丟的那格第 ${backAt + 1} 手回來 ${backOk}；籤最大 ${maxTag}；${errTxt(page)}` };
  } catch (e) { out = { ok: false, msg: 'exception ' + e.message }; }
  await ctx.close();
  return out;
}
// 王牌能力框打開時量到的東西（V6、V6b）：框、色背右緣、他的聲望條下緣、提示框、精簡版（.v7s）、註腳看不看得到、框裡的字
const apxLook = page => C(page, () => { const bx = document.querySelector('.dl .apx-box'), R = e => e.getBoundingClientRect(); if (!bx || bx.hidden) return null;
  const r1 = n => Math.round(n * 10) / 10, b = R(bx), bk = R(document.querySelector('.v7bk')), e = R(document.querySelector('.dl-e')), hp = R(document.querySelector('.dl-e .hp')), hint = R(document.querySelector('.dl .hint')), go = bx.querySelector('.go'), sp = R(document.querySelector('.slot.p')), rr = R(document.querySelector('.dl')), v = window.DipLabDuel.api().view();
  const sm = [...bx.querySelectorAll('.ft small')];
  return { v7n: bx.classList.contains('v7n'), v7s: bx.classList.contains('v7s'), box: [b.left, b.top, b.width, b.height].map(r1), bottom: r1(b.bottom), bkRight: r1(bk.right), eBottom: r1(e.bottom), hpBottom: r1(hp.bottom), hintTop: r1(hint.top), hintH: r1(hint.height),
    go: go ? Math.round(R(go).height) : null, goW: go ? Math.round(R(go).width) : null, goIn: go ? R(go).bottom <= b.bottom + .5 && R(go).top >= b.top - .5 : false, goOff: go ? go.disabled : null,
    left: r1(b.left - sp.left), right: r1(rr.right - b.right), small: sm.filter(x => x.offsetParent).map(x => parseFloat(getComputedStyle(x).fontSize)), note: sm.map(x => [x.textContent, !!x.offsetParent, x.classList.contains('full')]),
    tx: (bx.querySelector('.tx') || {}).textContent || '', enc: (bx.querySelector('.enc') || {}).textContent || '',
    wd: [...document.querySelectorAll('.v7bk .bk[data-k]')].filter(k => !k.classList.contains('seal')).map(k => k.querySelector('.wd').textContent), seal: v.eSeal || null }; });
// 這一手隨便一個合法的出法（第一張可以出的牌的主打色）
const anyAct = page => C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(); const a = E.legalActions(d).find(x => !x.ace && !x.apex); return a ? { i: a.i, attr: a.attr } : null; });
// 兩張 PNG（base64）在 y ≥ y0 的區域差幾個像素（在頁面裡用 canvas 比；尺寸不同＝-1）
async function pngDiff(page, a64, b64, y0) {
  return C(page, async ([a, b, y0]) => {
    const load = s => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/png;base64,' + s; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return { n: -1 };
    const px = im => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, y0, im.width, im.height - y0).data; };
    const da = px(ia), db = px(ib); let n = 0, minY = null, maxY = null;
    for (let k = 0; k < da.length; k += 4) if (da[k] !== db[k] || da[k + 1] !== db[k + 1] || da[k + 2] !== db[k + 2]) { n++; const y = y0 + Math.floor(k / 4 / ia.width); if (minY == null) minY = y; maxY = y; }
    return { n, minY, maxY };
  }, [a64, b64, y0]);
}

// 逐張打開手牌：每張色背底下的詞（字、顏色）跟測試自己算的對照（V2 用；兩個種子共用）
// 蓋著的那張（V20）：他那格現在的樣子＋「換成別種牌畫面變不變」。換法＝蓋著那張換成他這副牌裡不同種（顏色或是不是王牌）的牌：牌堆裡有就兩張互換（整副牌的組成、張數都不變），
//   牌堆裡沒有那一種就拿他丟過的／手上亮著的那張頂替（只為了量畫面跟不跟著它變）。重畫後比整個對決的 outerHTML（class 的順序排過：重畫會把 .dl 上的 class 重掛、順序會變）與 view()，再換回來
const hidProbe = page => C(page, () => {
  const A = window.DipLabDuel.api(), d = window.__lab.rawDuel(), U = window.DipLabContent.v7.ui, ZH = { c: '經典', o: '冷門', h: '硬蕊' }, dl = document.querySelector('.dl'), se = dl.querySelector('.slot.e'), bk = se.querySelector('.v7bk');
  const v = A.view(), ent = c => v.eDeck.find(x => x.id === c.id) || {}, kind = c => ent(c).back + (ent(c).tier ? 'A' : ''), name = c => ZH[ent(c).back] + (ent(c).tier ? '（名盤）' : '');
  const hi = Number.isInteger(d.e.hid) ? d.e.hid : -1, hidEls = bk ? [...bk.querySelectorAll('.bk.hid')] : [], el = hidEls[0] || null, cols = bk ? [...bk.querySelectorAll('.bk[data-k]')] : [], aria = bk ? bk.getAttribute('aria-label') : '';
  const out = { n: v.n, pile: d.e.pile.length, hand: d.e.hand.filter(Boolean).length, hi, hidN: hidEls.length, hidV: (v.eBacks || []).filter(b => b.hid).length, lit: bk ? bk.querySelectorAll('.bk[data-a]:not(.cut)').length : 0, none: bk ? bk.querySelectorAll('.bk.none').length : 0,
    who: se.querySelector('.who').textContent, whoWant: '他・' + U['backs' + v.eBacks.length], aria, ariaLast: aria.split('：').pop().split('、').pop(), ariaN: aria.split('：').pop().split('、').length, q: (se.textContent.match(/[?？]/g) || []).length, open: window.DipLabDuel.debug().open,
    litWd: bk ? [...bk.querySelectorAll('.bk[data-a]:not(.cut) .wd')].map(e => e.textContent) : [], swaps: [] };
  if (hi < 0 || !el) return out;
  const truth = d.e.hand[hi], sq = el.querySelector('.sq'), qe = el.querySelector('.q'), wd = el.querySelector('.wd');
  out.truth = name(truth);
  out.attrs = [el, ...el.querySelectorAll('*')].map(e => e.tagName.toLowerCase() + '[' + [...e.attributes].map(x => x.name + '=' + x.value).join(' ') + ']').join('|');
  out.tx = el.textContent; out.wd = [wd.textContent, wd.className]; out.last = el === cols[cols.length - 1];
  out.look = [getComputedStyle(el).backgroundColor, getComputedStyle(sq).backgroundColor, getComputedStyle(qe).color].join(' '); out.qFs = parseFloat(getComputedStyle(qe).fontSize);
  const html = () => dl.outerHTML.replace(/class="([^"]*)"/g, (m, c) => 'class="' + c.split(/\s+/).filter(Boolean).sort().join(' ') + '"'), vj = () => JSON.stringify(A.view()), done = {};
  A.rerender(); const h0 = html(), v0 = vj();
  const cands = d.e.pile.map((c, j) => ({ c, j })).concat((d.e.thrown || []).map(c => ({ c })), d.e.hand.filter((c, i) => c && i !== hi).map(c => ({ c })));
  cands.forEach(({ c, j }) => { const k = kind(c); if (!ent(c).back || k === kind(truth) || done[k]) return; done[k] = 1;
    const put = () => { d.e.hand[hi] = c; if (j != null) d.e.pile[j] = truth; }, undo = () => { d.e.hand[hi] = truth; if (j != null) d.e.pile[j] = c; };
    put(); A.rerender(); const h1 = html(), v1 = vj(); undo(); A.rerender(); const h2 = html();
    let at = -1; if (h1 !== h0) { at = 0; while (at < h0.length && h0[at] === h1[at]) at++; }
    out.swaps.push({ to: name(c) + (j != null ? '' : '〔頂替〕'), same: h1 === h0, view: v1 === v0, back: h2 === h0, diff: at < 0 ? null : [h0.slice(Math.max(0, at - 60), at + 60), h1.slice(Math.max(0, at - 60), at + 60)] }); });
  return out;
});
async function wordRows(page) {
  const rows = [];
  const n = await C(page, () => window.DipLabDuel.api().view().hand.length);
  for (let i = 0; i < n; i++) {
    const sel = await C(page, i => { const v = window.DipLabDuel.api().view(); if (!v.hand[i]) return false; return window.DipLabDuel.api().select(i); }, i);
    if (!sel) continue;
    await sleep(260);
    rows.push(await C(page, i => {
      const E = window.DipLabEngine, U = window.DipLabContent.v7.ui, d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(), se = document.querySelector('.dl .slot.e');
      const x = document.querySelector('.dl-p .pop .ab.top').dataset.a, act = { i, attr: x };
      // 測試自己照 PLAN 裁定 34 算（只用公開的 view 欄位＋E.preview；不叫 E.backLook）
      const gone = (v.eThrownIds || []).concat(v.eCutIds || []), left = []; for (const c of v.eDeck) { const k = gone.indexOf(c.id); if (k >= 0) { gone.splice(k, 1); continue; } left.push(c); }
      const want = v.eBacks.map(b => {
        if (b.hid) return [U.backHidMark, ''];                                                     // 蓋著的那一格：不知道 →「？」（灰）
        if (v.eSeal === b.a) return [U.backSeal, ''];
        const ms = left.filter(c => c.back === b.a && !!c.tier === !!b.ace).map(c => { const r = E.preview(d, act, { attr: b.a, star: b.ace ? E.CFG.aceStar : c[b.a], ace: !!b.ace }); return { e: r.toE, p: r.toP }; });
        const g = ms.filter(m => m.e > m.p).length, bd = ms.filter(m => m.p > m.e).length, allG = g === ms.length, allB = bd === ms.length;
        if (E.BEATS[x] === b.a) return allG ? [U.backHit.replace('{n}', Math.min(...ms.map(m => m.e))), 'g'] : allB ? [U.backMiss, 'r'] : [U.backMaybe, ''];
        if (E.BEATS[b.a] === x) return bd > 0 ? [U.backLose, 'r'] : [U.backHold, allG ? 'g' : ''];
        return allG ? [U.backSameWin, 'g'] : allB ? [U.backSameLose, 'r'] : [U.backSame, ''];
      });
      const cols = [...se.querySelectorAll('.v7bk .bk[data-k]')], got = cols.map(c => { const wd = c.querySelector('.wd'); return [wd.textContent, wd.classList.contains('g') ? 'g' : wd.classList.contains('r') ? 'r' : '']; });
      const floor = v.eBacks.map((b, k) => (!b.hid && !b.ace && E.BEATS[x] === b.a && want[k][1] === 'g' ? [want[k][0], U.backHit.replace('{n}', E.hitFloor(d, act, { a: b.a, ace: false }, { detail: true }).n)] : null)).filter(Boolean);
      // 詞的字（不是欄）彼此的水平距離、有沒有超出他那格
      const sr = se.getBoundingClientRect(), tr = cols.map(c => { const t = c.querySelector('.wd').firstChild; if (!t) return null; const rg = document.createRange(); rg.selectNodeContents(t); return rg.getBoundingClientRect(); }).filter(Boolean);
      let gap = 99; for (let k = 0; k + 1 < tr.length; k++) gap = Math.min(gap, tr[k + 1].left - tr[k].right);
      const colors = cols.map(c => getComputedStyle(c.querySelector('.wd')).color);
      return { i, x, got, want, floor, gap: Math.round(gap * 10) / 10, inside: tr.every(r => r.left >= sr.left && r.right <= sr.right && r.bottom <= sr.bottom), fs: cols.map(c => parseFloat(getComputedStyle(c.querySelector('.wd')).fontSize)), colors, backs: v.eBacks };
    }, i));
  }
  return rows;
}

// ---- 第二段：結果句、大場面的章、結果框放不下 ----
// origin/main 的 duel.js（V7「不帶 o 逐字照舊」的對照；沒有 git 或沒有這個分支＝null，那一小項照實寫略過）
let OLD_DUEL = null;
try { OLD_DUEL = execFileSync('git', ['show', 'origin/main:game-lab/duel.js'], { cwd: fileURLToPath(new URL('.', import.meta.url)), encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { OLD_DUEL = null; }
// 造一手「你剋中」：他照 setNext 出第 j 張的 Y 色（Y 不是提示那一色＝他唬人），你出剋 Y 的 X 色裡星數差最大的那張。
//   o.kind＝這一手的提示改成明指 one／不露 none；o.why＝他這一手的理由（read＝想抓你上一手）；o.Y＝指定他出哪一色；o.pHp／o.eHp／o.eMax／o.eDef＝直接改聲望與底氣
const rigCounter = (page, o = {}) => C(page, o => {
  const E = window.DipLabEngine, d = window.__lab.rawDuel(), CO = { c: 'o', o: 'h', h: 'c' };
  if (o.why) d.plan.why = o.why;
  if (o.kind) { d.plan.hint.kind = o.kind; d.plan.hint.not = null; }
  if (o.Y && d.plan.hint.attr === o.Y) d.plan.hint.attr = CO[o.Y];
  for (const [k, f] of [['pHp', () => { d.p.hp = o.pHp; }], ['eHp', () => { d.e.hp = o.eHp; }], ['eMax', () => { d.e.max = o.eMax; }], ['eDef', () => { d.e.def = o.eDef; }]]) if (o[k] != null) f();
  const hintA = d.plan.hint.attr, acts = E.legalActions(d).filter(a => !a.ace && !a.apex);
  let best = null;
  d.e.hand.forEach((c, j) => { if (!c || Math.max(c.c, c.o, c.h) >= 7) return;   // 他的王牌不拿來造
    for (const Y of ['c', 'o', 'h']) { if (Y === hintA || (o.Y && Y !== o.Y)) continue; const X = CO[Y];
      for (const a of acts) { if (a.attr !== X) continue; const gap = d.p.hand[a.i][X] - c[Y]; if (!best || gap > best.gap) best = { j, Y, i: a.i, X, gap }; } } });
  if (best) window.__lab.duelLab.setNext({ i: best.j, attr: best.Y });
  window.DipLabDuel.api().rerender();
  return best;
}, o);
// 丟一手、等到揭曉停住；回結果框亮起來的那一格畫面章在不在（不延遲＝跟結果框同一格出現）
async function throwBig(page, act) {
  C(page, a => { window.DipLabDuel.api().play(a); }, act).catch(() => {});
  const first = await page.waitForFunction(() => { const c = document.querySelector('.dl .callout.on'); return c ? { big: document.querySelectorAll('.dl-t .v7big').length } : false; }, null, { timeout: 15000, polling: 'raf' }).then(x => x.jsonValue(), () => null);
  const held = await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && (D.api().waiting() || !!D.debug().endTx); }, null, { timeout: 15000 }).then(() => true, () => false);
  await sleep(700);
  return { first, held };
}
// 結果框與章現在的樣子：章的框跟框裡每一行字的範圍（Range）相交幾處、離「你」那一列多遠、補充句那一行
const callLook = page => C(page, () => {
  const D = window.DipLabDuel, c = document.querySelector('.dl .callout'), tb = document.querySelector('.dl-t'), bs = [...document.querySelectorAll('.dl-t .v7big')], b = bs[0], R = e => e.getBoundingClientRect(), r1 = n => Math.round(n * 10) / 10;
  const tw = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
  const shown = e => !!e && !e.hidden && e.offsetParent !== null && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const br = b && R(b), cr = R(c), hit = [];
  if (b) c.querySelectorAll('.l1, .l2 .v, .l2 .nt .ns, .l3, .l4').forEach(e => { if (!(e.textContent || '').trim() || !shown(e)) return; const r = tw(e), ox = Math.min(br.right, r.right) - Math.max(br.left, r.left), oy = Math.min(br.bottom, r.bottom) - Math.max(br.top, r.top); if (ox > 0.5 && oy > 0.5) hit.push(e.className.split(' ')[0] + ' ' + r1(ox) + '×' + r1(oy)); });
  const you = document.querySelector('.dl-p .nmrow'), youTop = you ? Math.min(...[...you.children].map(R).filter(r => r.width && r.height).map(r => r.top)) : null, you1 = you && you.firstElementChild ? R(you.firstElementChild).top : null;
  const nt = c.querySelector('.l2 .nt'), ns = nt ? [...nt.querySelectorAll('.ns:not(.enc)')] : [], enc = c.querySelector('.l2 .nt .enc'), l3 = c.querySelector('.l3'), inBox = e => { const r = R(e); return r.width > 0 && r.height > 0 && r.left >= cr.left - 1 && r.right <= cr.right + 1 && r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1; };
  const hd = D.debug().hands.slice(-1)[0], cl = hd && hd.evs.find(e => e.t === 'clash');
  return { on: c.classList.contains('on'), cls: c.className, x1: c.classList.contains('v7x1'), x: c.classList.contains('v7x'), box: [r1(cr.left), r1(cr.top), r1(cr.width), r1(cr.height)], over: r1(cr.bottom - R(tb).bottom), youGap: youTop == null ? null : r1(youTop - cr.bottom),
    n: bs.length, tx: b ? b.textContent : '', small: !!(b && b.classList.contains('s')), fs: b ? getComputedStyle(b).fontSize : '', pe: b ? getComputedStyle(b).pointerEvents : '', big: br ? [r1(br.left), r1(br.top), r1(br.width), r1(br.height)] : null, hit, rowGap: br && you1 != null ? r1(you1 - br.bottom) : null, rowGapAll: br && youTop != null ? r1(youTop - br.bottom) : null,
    sr: (c.querySelector('.v7sr') || {}).textContent || '', l1: (c.querySelector('.l1') || {}).textContent || '', l3: l3 && shown(l3) ? l3.textContent : '', l3in: !!(l3 && shown(l3) && inBox(l3)), l4: shown(c.querySelector('.l4')),
    nt: nt && shown(nt) ? { tops: [...new Set(ns.filter(shown).map(e => r1(R(e).top)))], shown: ns.filter(shown).length, lineH: enc && shown(enc) ? r1(R(enc).top - R(nt).top) : r1(R(nt).height), cut: nt.scrollWidth > nt.clientWidth + 1, in: inBox(nt), first: ns[0] && shown(ns[0]) ? r1(R(ns[0]).left - cr.left) : null, tx: ns.map(e => e.textContent).join('') } : null,
    enc: enc && shown(enc) ? { tx: enc.textContent, in: inBox(enc) } : null,
    cl: cl ? { n: cl.n, kind: cl.kind, why: cl.why, bluff: !!cl.bluff, hk: cl.hint && cl.hint.kind, eAce: !!cl.eAce, toE: cl.toE, toP: cl.toP, blocked: cl.blocked || null, notes: (cl.notes || []).map(x => (x && x.stat) || (x && x.relic) || 'x') } : null,
    ct: hd && hd.ct ? { l1: hd.ct.l1, l3: hd.ct.l3, saw: !!hd.ct.saw, caught: !!hd.ct.caught, big: hd.ct.big || '', notes: hd.ct.notes, encLine: hd.ct.encLine || '' } : null,
    waiting: D.api().waiting(), phase: D.debug().phase, bigLog: D.debug().log.filter(x => /^big:/.test(x)), hintLog: D.debug().log.filter(x => /^hint:/.test(x)), endTx: D.debug().endTx || null, vn: (D.api().view() || {}).n };
});
// 章擺對了沒：一顆、14px、高 ≥16、不擋點擊、不壓字、下緣不超過「你」那一列
const bigOk = (m, text) => !!m && m.n === 1 && m.tx === text && m.fs === '14px' && m.big[3] >= 16 && m.pe === 'none' && !m.hit.length && m.rowGap >= 0 && m.rowGapAll >= 0;
const bigTxt = m => (m ? `「${m.tx}」×${m.n} ${m.fs} ${J(m.big)}${m.small ? '（不轉的那一版）' : ''}、壓到字 ${J(m.hit)}、離「你」那一列 ${m.rowGap}` : '沒量到');


// ---- 第三段：來客畫面現在的樣子（主打籤、上場列、「下一位」、底欄、櫃檯到貨；框＝{x,y,w,h,b（下緣）,r（右緣）}）----
const nightLook = page => C(page, () => {
  const f = n => Math.round(n * 10) / 10, R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: f(r.left), y: f(r.top), w: f(r.width), h: f(r.height), b: f(r.bottom), r: f(r.right) }; };
  const Ct = window.DipLabContent, E = window.DipLabEngine, r = window.__lab.run, q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
  const gs = E.roundGuests(r, Ct), P = r.lineupDue ? E.lineupPolicy(r, Ct) : null;
  const probe = document.createElement('i'); document.body.appendChild(probe);
  const col = a => { probe.style.color = `var(--${a})`; return getComputedStyle(probe).color; };
  const cols = { c: col('c'), o: col('o'), h: col('h') }; probe.remove();
  const own = e => { if (!e) return null; const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!(t && (t === e || e.contains(t))); };
  const lab = id => { const c = Ct.cards[id]; return c ? c.artist + '《' + c.album + '》' : null; };
  const row = q('.lb-lurow'), sw = q('.lb-lurow .v7sw'), ct = q('.lb-bagline .v7ct'), go = q('.lb-night [data-a=go]'), lk = row && row.querySelector('.lk');
  const minis = row ? [...row.querySelectorAll('.cs:not(.bn) .lu-mini:not(.empty) .lb-cv')].map(e => e.getAttribute('aria-label')) : [];
  return {
    pos: r.pos, round: r.round, idx: r.idx, due: !!r.lineupDue, lineup: Array.isArray(r.lineup) ? r.lineup.slice() : null, policy: P ? P.ids.slice() : null,
    mains: gs.map(g => g.main), done: gs.map(g => !!g.done), sheets: qa('.lb-sheet').map(e => e.className), cols, vh: innerHeight, vw: innerWidth,
    nc: qa('.lb-night .nc').map(e => { const m = e.querySelector('.v7m'), nm = e.querySelector('.nm'), cs = m && getComputedStyle(m);
      return { box: R(e), aria: e.getAttribute('aria-label') || '', m: m && { tx: m.textContent, fs: parseFloat(cs.fontSize), bg: cs.backgroundColor, fg: cs.color, box: R(m) }, dt: !!e.querySelector('.dt'), nmH: nm ? f(nm.getBoundingClientRect().height) : 0, nmLH: nm ? parseFloat(getComputedStyle(nm).lineHeight) || 0 : 0 }; }),
    row: row && { cls: row.className, a: row.dataset.a, aria: row.getAttribute('aria-label') || '', box: R(row), lk: lk ? lk.textContent : null, lkFs: lk ? parseFloat(getComputedStyle(lk).fontSize) : null, minis: minis.length, ids: minis.map(lb => r.bag.find(id => lab(id) === lb) || null), own: own(row) },
    sw: sw && { tx: sw.textContent, cls: sw.className, box: R(sw), fs: parseFloat(getComputedStyle(sw).fontSize), border: getComputedStyle(sw).borderTopStyle },
    go: R(go), goOwn: own(go), bar: R(q('.lb-bagline')), barCls: (q('.lb-bagline') || {}).className || '',
    ct: ct && { tx: ct.textContent, aria: ct.getAttribute('aria-label'), box: R(ct), own: own(ct), fs: parseFloat(getComputedStyle(ct.querySelector('span')).fontSize) },
    rl: R(q('.lb-bagline .rl')), bagB: R(q('.lb-bagline .bag')),
    scroll: { app: (q('#app') || {}).scrollTop || 0, over: document.documentElement.scrollHeight - innerHeight }
  };
});
async function runSize(browser, w, h) {
  const size = `${w}x${h}`;

  // ---------------------------------------------------------------- V0 v7 全關＝舊畫面
  // 逐像素那一小項偶爾會差一千多個像素（375×548 固定 1214／1584、390×664 固定 1455／1837），差的全是字的邊緣：同一份 DOM、同樣的字型載入狀態，
  //   整頁的字有時候描得粗一點（原因沒查到底；不是外站字型沒抓到：那樣會差 5869）。畫面動工前的程式也一樣（BUILD.md 第二段裁定 19：567c9259f 跑 32 次中 3 次）。
  //   所以沒對上就重開一頁再拍，最多三次；有一次兩張都差 0＝畫面真的沒變（真的改到畫面會三次都差）。第幾次才對上照實寫
  if (want('V0')) {
   const missed = [];
   for (let attempt = 1; attempt <= 3; attempt++) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    let again = false;
    try {
      // 跟底圖同一份種法（dev/v7/ui/mock/lib.mjs toDuel：種子 20261106、第 7 位、三件配件、不加速、停住等點）
      //   底圖是 12-10 以前拍的：那時經典流老闆送的四張是 Low、RAM、Miles Davis《Cookin'》、Brian Eno《Ambient 1》（店主 12-10 回饋二換掉後兩張）。
      //   這一項比的是「v7 全關的畫面一個像素都沒變」，不是禮物是哪四張，所以種這一趟時把禮物換回底圖那四張（那兩張還在卡池裡）
      const ok = await toDuel(page, { q: Q('&v7=0'), gifts: { hall: ['david bowie|low', 'daft punk|random access memories', "miles davis|cookin' with the miles davis quintet", 'brian eno|ambient 1: music for airports'] },
        seed: { v7: '0', seedKey: '20261106', relics: ['boost_c', 'dustcover', 'monitor'], hp: 9, autoNext: false }, settle: 700 });
      // 底圖那時本機有封面的（art/covers 9 張，例《Low》）用本機那張 168 見方的；?v=138 起先用遠端大圖（店主 12-22「下面變成封面很小張」）。這一項比的不是封面從哪裡來，所以重畫成底圖那張
      await C(page, () => { const K = window.DipLabContent.cards; Object.keys(K).forEach(id => { if (K[id].localCover) K[id].coverUrl = ''; }); window.DipLabDuel.api().rerender(); }); await sleep(300);
      await waitTip(page);
      const cls0 = await v7Classes(page);
      const a = await C(page, () => { const dl = document.querySelector('.dl'), se = dl.querySelector('.slot.e'), v = window.DipLabDuel.api().view(), vis = e => !!(e && e.offsetParent);
        return { dl: dl.className, q: !!se.querySelector('.esl .q'), who: se.querySelector('.who').textContent, hasBacks: 'eBacks' in v, title: v.eTitle, ttl: vis(dl.querySelector('.dl-e .ttl')), st: dl.querySelectorAll('.dl-e .st > span').length, atk: v.eAtk, def: v.eDef,
          tn: !!dl.querySelector('.hint .tn'), tune: !!(window.DipLabContent.tunes && window.DipLabContent.tunes.colors), chips: dl.querySelectorAll('.v7c').length, nb: !!dl.querySelector('.v7nb'), pile: getComputedStyle(dl.querySelector('.pile small')).fontSize, top: Math.round(dl.getBoundingClientRect().top) }; });
      // 字型是外站的（Google Fonts，display=swap，用到哪一塊才抓哪一塊）：哪一塊晚到，那幾個字就先用替代字型畫、整頁的字邊緣跟底圖差一千多個像素。
      //   所以拍之前等字型都抓完（沒有任何一塊還在抓）、再多等一格重畫。等不到（8 秒）就照拍，差多少照實寫
      const fontsDone = async () => { const ok = await page.waitForFunction(() => document.fonts.status === 'loaded' && [...document.fonts].every(f => f.status !== 'loading'), null, { timeout: 8000 }).then(() => true, () => false); await sleep(200); return ok; };
      const fr1 = await fontsDone();
      // 底圖拍的時候這種牌還叫「王牌」（店主 12-27 改叫銘盤）：這一項比的是版面，拍之前把這兩個字換回去再比
      const oldName = () => C(page, () => { const w = document.createTreeWalker(document.querySelector('.dl'), NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.data.includes('名盤')) w.currentNode.data = w.currentNode.data.replace(/名盤/g, '王牌'); });
      await oldName();
      const shot1 = (await page.screenshot()).toString('base64');
      await tapAt(page, 'dt:card-1'); await sleep(500);
      const fr2 = await fontsDone();
      const fonts = await C(page, () => { const c = { all: 0, loaded: 0, error: 0, loading: 0 }; for (const f of document.fonts) { c.all++; if (c[f.status] != null) c[f.status]++; } return c; });
      const b = await C(page, () => { const dl = document.querySelector('.dl'), leg = dl.querySelector('.trileg'); return { leg: !leg.hidden && !!leg.offsetParent, legTx: leg.textContent, wd: dl.querySelectorAll('.wd').length }; });
      await oldName();
      const shot2 = (await page.screenshot()).toString('base64');
      const cls1 = await v7Classes(page);
      // 逐像素（舞台橫條有動畫：只比盤面上緣以下）
      let px = '底圖不在（V7_BASE），略過逐像素';
      let pxOk = true;
      const f1 = `${BASE_DIR}/base-${size}-duel-1-closed.png`, f2 = `${BASE_DIR}/base-${size}-duel-2-open.png`;
      if (fs.existsSync(f1) && fs.existsSync(f2)) {
        const d1 = await pngDiff(page, fs.readFileSync(f1).toString('base64'), shot1, a.top), d2 = await pngDiff(page, fs.readFileSync(f2).toString('base64'), shot2, a.top);
        pxOk = d1.n === 0 && d2.n === 0; px = `逐像素（y ≥ ${a.top}）沒開牌差 ${d1.n}、打開一張差 ${d2.n}${pxOk ? '' : ' ' + J([d1, d2]) + `（字型抓完了 ${fr1}／${fr2}）`}；字型 ${J(fonts)}`;
        if (!pxOk && process.env.V7_SHOT) { fs.writeFileSync(`${process.env.V7_SHOT}/v0-fail-${size}-1.png`, Buffer.from(shot1, 'base64')); fs.writeFileSync(`${process.env.V7_SHOT}/v0-fail-${size}-2.png`, Buffer.from(shot2, 'base64')); }   // 沒過時把這次拍到的存下來看（V7_SHOT＝資料夾）
      }
      if (!pxOk && attempt < 3) { missed.push(px.replace(/^逐像素（[^）]*）/, '').replace(/ \[.*$/, '')); again = true; }
      const okS = ok && !cls0.length && !cls1.length && !/\bv7/.test(a.dl) && a.q && a.who === '他・蓋著' && !a.hasBacks && (!a.title || a.ttl) && a.st === (a.atk > 0 ? 1 : 0) + (a.def > 0 ? 1 : 0) && a.tn === a.tune && !a.chips && !a.nb && a.pile === '10px' && b.leg && /剋/.test(b.legTx) && !b.wd;
      if (!again) record('V0', size, okS && pxOk && !errs(page).length, `v7 全關：v7 開頭的 class ${cls0.length + cls1.length} 個、.dl「${a.dl}」、他那格「？」${a.q}／「${a.who}」、view 沒有 eBacks ${!a.hasBacks}、稱號籤 ${a.ttl}（${a.title}）、品底小籤 ${a.st} 顆（品 ${a.atk} 底 ${a.def}）、頻率圓點 ${a.tn}、` +
        `「他還有 N 張」${a.pile}、打開牌相剋說明「${b.legTx}」${b.leg}；${px}${missed.length ? `（第 ${attempt} 次拍；前 ${missed.length} 次${missed.join('／')}，差在字的邊緣）` : ''}；${errTxt(page)}`);
    } catch (e) { record('V0', size, false, 'exception ' + e.message); }
    await ctx.close();
    if (!again) break;
   }
  }

  // ---------------------------------------------------------------- V0b v7 全關的其他畫面
  if (want('V0b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const got = {};
      await start(page, { q: Q('&fast=1&v7=0'), seed: { v7: '0', hp: 60, maxHp: 60, atk: 9 } });
      got.night = await v7Classes(page);
      const nc = await C(page, () => { const e = document.querySelector('.lb-night .nc'); return e ? Math.round(e.getBoundingClientRect().height * 10) / 10 : null; });
      const say = await C(page, () => document.querySelectorAll('.ds-say.v7s').length);
      await jsClick(page, '.lb-bagline [data-a=bag]'); await sleep(600);
      const bagOpen = await C(page, () => !!document.querySelector('.lb-sheet'));
      got.bag = await v7Classes(page);
      await C(page, () => { const x = document.querySelector('.lb-sheet [data-a=close], .lb-sheet .x, .lb-modal [data-a=close]'); if (x) x.click(); else { const m = document.querySelector('.lb-modal'); if (m) m.click(); } }); await sleep(400);
      await jsClick(page, '.lb-bagline [data-a=relics]'); await sleep(600);
      got.relics = await v7Classes(page);
      await C(page, () => { const x = document.querySelector('.lb-sheet [data-a=close], .lb-sheet .x, .lb-modal [data-a=close]'); if (x) x.click(); else { const m = document.querySelector('.lb-modal'); if (m) m.click(); } }); await sleep(400);
      // 打一場到戰利品
      await luGo(page); await jsClick(page, '[data-a=go]');
      const dOk = await duelReady(page, 30000);
      got.duel = await v7Classes(page);
      await C(page, () => { window.DipLabDuel.autoplay('thoughtful'); });
      const loot = await lootReady(page, 60000); await sleep(400);
      got.loot = await v7Classes(page);
      // 挑王牌面板（第 1 位開打前；seen.apexPick 沒看過）
      await start(page, { q: Q('&fast=1&v7=0'), seed: { v7: '0', pos: 1, hp: 14, maxHp: 14, atk: 0, def: 0, level: 1 }, seen: { apexPick: false } });
      const pick = await page.waitForSelector('.lb-sheet.apxpick', { timeout: 15000 }).then(() => true, () => false);
      got.acePick = await v7Classes(page);
      const bad = Object.entries(got).filter(([, v]) => v.length);
      record('V0b', size, !bad.length && bagOpen && dOk && loot && pick && say === 0 && nc > 0 && !errs(page).length,
        `v7 全關：來客／包包（開了 ${bagOpen}）／配件／對決（${dOk}）／戰利品（到了 ${loot}）／挑名盤面板（開了 ${pick}）都沒有 v7 開頭的 class（${bad.length ? J(bad) : '0 個'}）；來客一格高 ${nc}px；舞台沒有 .ds-say.v7s ${say === 0}；${errTxt(page)}`);
    } catch (e) { record('V0b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V1 色背開場、V3 點名字小框、V4 手牌小標、V6 王牌能力框（同一場：種子 20261107 第 7 位）
  if (want('V1') || want('V3') || want('V4') || want('V6')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q('') });
      await waitTip(page);
      if (want('V1')) {
        const a = await C(page, () => {
          const dl = document.querySelector('.dl'), se = dl.querySelector('.slot.e'), v = window.DipLabDuel.api().view(), U = window.DipLabContent.v7.ui, ZH = { c: '經典', o: '冷門', h: '硬蕊' };
          const R = e => e.getBoundingClientRect(), vis = e => !!(e && e.offsetParent), sr = R(se), bk = se.querySelector('.v7bk');
          const cols = [...bk.querySelectorAll('.bk:not(.none):not(.cut)')], none = [...bk.querySelectorAll('.bk.none')];
          const inside = [...bk.querySelectorAll('.bk')].every(e => { const r = R(e); return r.left >= sr.left - .5 && r.right <= sr.right + .5 && r.top >= sr.top - .5 && r.bottom <= sr.bottom + .5; });
          const area = cols.reduce((s, e) => s + R(e).width * R(e).height, 0) / (sr.width * sr.height);
          const fonts = [...se.querySelectorAll('.nm, .at, .wd, .who, .who .z, .bk.hid .q')].concat([dl.querySelector('.pile small')]).map(e => parseFloat(getComputedStyle(e).fontSize));
          const aria = U.backsAria.replace('{list}', v.eBacks.map(b => (b.hid ? U.backHid : (b.ace ? U.backAce : '') + ZH[b.a] + (v.eSeal === b.a ? '（' + U.backSeal + '）' : ''))).join('、'));
          const hid = cols.filter(e => e.classList.contains('hid'));
          return { dl: dl.className, n: cols.length, none: none.length, backs: v.eBacks, names: cols.map(e => (e.querySelector('.nm') || e.querySelector('.q')).textContent), want: v.eBacks.map(b => (b.hid ? U.backHidMark : ZH[b.a])), hidN: hid.length, hidWant: v.eBacks.filter(b => b.hid).length, hidLast: hid.every(e => e === cols[cols.length - 1]),
            hidAttr: hid.map(e => [...e.attributes].map(x => x.name).sort().join(',')), qN: (se.textContent.match(/[?？]/g) || []).length, aces: cols.filter(e => e.classList.contains('ace')).map(e => (e.querySelector('.at') || {}).textContent),
            who: se.querySelector('.who').textContent, whoWant: '他・' + U['backs' + v.eBacks.length], aria: bk.getAttribute('aria-label'), ariaWant: aria, img: se.querySelectorAll('img').length, card: se.dataset.card || null, tx: se.textContent,
            gone: ['.dl-e .ttl', '.dl-e .st', '.hint .tn', '.trileg'].map(s => vis(dl.querySelector(s))), inside, area: Math.round(area * 1000) / 10, minFont: Math.min(...fonts), pile: getComputedStyle(dl.querySelector('.pile small')).fontSize,
            col: cols.map(e => { const r = R(e); return [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10); }), slot: [sr.left, sr.top, sr.width, sr.height].map(x => Math.round(x * 10) / 10) };
        });
        await tapAt(page, 'dt:card-1'); await sleep(450);
        const leg = await C(page, () => { const l = document.querySelector('.dl .trileg'); return !!(l && l.offsetParent); });
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(250);
        const okA = ok && /\bv7\b/.test(a.dl) && a.n === a.backs.length && a.n + a.none === 3 && J(a.names) === J(a.want) && a.aces.length === a.backs.filter(b => b.ace).length && a.aces.every(t => t === '名盤') && a.who === a.whoWant && a.aria === a.ariaWant &&
          a.img === 0 && !a.card && !/蓋著/.test(a.tx) && a.hidN === 1 && a.hidWant === 1 && a.hidLast && a.qN === 1 && a.hidAttr.every(t => t === 'class,data-k') && a.gone.every(x => !x) && !leg && a.inside && a.area >= 80 && a.minFont >= 11 && a.pile === '11px';
        record('V1', size, okA && !errs(page).length, `色背 ${a.n} 欄＋空位 ${a.none}（view ${J(a.backs)}）、全名 ${J(a.names)}、名盤籤 ${J(a.aces)}、「${a.who}」、讀屏「${a.aria}」${a.aria === a.ariaWant}、他那格沒有封面／卡片 id／畫面上的「蓋著」 ${a.img === 0 && !a.card && !/蓋著/.test(a.tx)}、` +
          `蓋著的 ${a.hidN} 格（view ${a.hidWant}；排在最後 ${a.hidLast}、屬性只有 ${J(a.hidAttr)}、他那格的「？」${a.qN} 個）、` +
          `收掉的四樣看不到 ${a.gone.every(x => !x)}（打開牌也沒有相剋說明 ${!leg}）、都在格子裡 ${a.inside}、封套佔他那格 ${a.area}%、最小字 ${a.minFont}px、「他還有 N 張」${a.pile}；他那格 ${J(a.slot)}、三欄 ${J(a.col)}；${errTxt(page)}`);
      }
      if (want('V4')) {
        const m = await C(page, () => { const v = window.DipLabDuel.api().view(), E = window.DipLabEngine, ZH = { c: '經典', o: '冷門', h: '硬蕊' };
          const tiles = [...document.querySelectorAll('.dl-p .tiles .tile')].filter(t => t.dataset.i !== 'ace');
          return { n: tiles.length, hand: v.hand.filter(Boolean).length, ace: !!document.querySelector('.dl-p .tile[data-i=ace] .v7c'), rows: tiles.map(t => { const i = +t.dataset.i, c = v.hand[i], a = E.topAttr(c), ch = t.querySelector('.v7c'); if (!ch) return { i, miss: true };
            const r = ch.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return { i, a: ch.querySelector('.a').textContent, aw: ZH[a], n: ch.querySelector('.n').firstChild.textContent, nw: String(c[a]), own: !!(hit && t.contains(hit)), fs: [...ch.querySelectorAll('b')].map(e => parseFloat(getComputedStyle(e).fontSize)), box: [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10), r: ch.classList.contains('r'), hid: ch.getAttribute('aria-hidden') }; }) }; });
        await tapAt(page, 'dt:card-1'); await sleep(450);
        const o2 = await C(page, () => [...document.querySelectorAll('.dl-p .tiles .tile')].filter(t => t.dataset.i !== 'ace').map(t => { const ch = t.querySelector('.v7c'), r = ch.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { i: +t.dataset.i, r: ch.classList.contains('r'), own: !!(hit && t.contains(hit)), x: Math.round(r.left) }; }));
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(250);
        const okM = m.n === m.hand && m.n >= 5 && !m.ace && m.rows.every(r => !r.miss && r.a === r.aw && r.n === r.nw && r.own && r.fs.every(f => f >= 11) && !r.r && r.hid === 'true' && r.box[2] === 24) &&
          o2.every(r => r.own && r.r === (r.i > 1));
        record('V4', size, okM && !errs(page).length, `手牌 ${m.n} 張都有小標（名盤那格沒有 ${!m.ace}）：${m.rows.map(r => `${r.a}${r.n}`).join('／')}＝主打色全名＋那一軸的星 ${m.rows.every(r => r.a === r.aw && r.n === r.nw)}、中心點落在自己那張 ${m.rows.every(r => r.own)}、最小字 ${Math.min(...m.rows.flatMap(r => r.fs || [0]))}px、` +
          `小標 ${J(m.rows[0] && m.rows[0].box)}；打開第 2 張：右邊那疊換到右上 ${J(o2.map(r => r.r))}、都還點得到自己那張 ${o2.every(r => r.own)}、x ${J(o2.map(r => r.x))}；${errTxt(page)}`);
      }
      if (want('V3')) {
        const b0 = await C(page, () => { const nb = document.querySelector('.dl .v7nb'), nm = document.querySelector('.dl-e .nm'), r = nb.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + 30, r.top + r.height / 2);
          return { box: [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10), hit: hit === nb, arrow: getComputedStyle(nm, '::after').content, arrowFs: parseFloat(getComputedStyle(nm, '::after').fontSize), exp: nb.getAttribute('aria-expanded') }; });
        await tapAt(page, '.dl .v7nb'); await sleep(250);
        const p = await C(page, () => { const p = document.querySelector('.v7np'), v = window.DipLabDuel.api().view(); if (!p) return null; const r = p.getBoundingClientRect(), nm = document.querySelector('.dl-e .nm').getBoundingClientRect(), bk = document.querySelector('.v7bk').getBoundingClientRect();
          return { tx: p.innerText, box: [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10), inVp: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, above: r.bottom <= nm.top, noBack: r.bottom <= bk.top, title: v.eTitle, atk: v.eAtk, def: v.eDef, body: p.parentElement === document.body, exp: document.querySelector('.v7nb').getAttribute('aria-expanded') }; });
        await page.touchscreen.tap(Math.round(w * 0.75), Math.round(h * 0.6)); await sleep(250);
        const closed = await C(page, () => !document.querySelector('.v7np'));
        await tapAt(page, '.dl .v7nb'); await sleep(200);
        const reopened = await C(page, () => !!document.querySelector('.v7np'));
        await tapAt(page, '.dl .v7nb'); await sleep(200);
        const toggled = await C(page, () => !document.querySelector('.v7np'));
        if (!want('V6')) { await tapAt(page, '.dl .v7nb'); await sleep(200); await C(page, () => window.DipLabDuel.unmount()); }
        const okP = !!p && b0.box[2] >= 40 && b0.box[3] >= 40 && b0.hit && /▾/.test(b0.arrow) && b0.arrowFs >= 12 && b0.exp === 'false' && p.exp === 'true' && p.inVp && p.above && p.noBack && p.body &&
          (!p.title || p.tx.includes(p.title)) && (!(p.atk > 0) || p.tx.includes('品味 ' + p.atk)) && (!(p.def > 0) || p.tx.includes('底氣 ' + p.def)) && closed && reopened && toggled;
        record('V3', size, okP && !errs(page).length, `點擊區 ${J(b0.box)}（點得到 ${b0.hit}）、「▾」${b0.arrowFs}px；小框「${p && p.tx.replace(/\n/g, '｜')}」${J(p && p.box)}、整個在畫面裡 ${p && p.inVp}、下緣在名字上面 ${p && p.above}、不蓋色背 ${p && p.noBack}、掛在 body ${p && p.body}；點別處關 ${closed}、再點名字開 ${reopened}／再點收 ${toggled}；${errTxt(page)}`);
      }
      if (want('V6')) {
        await tapAt(page, 'dt:card-ace'); await sleep(450);
        const x = await apxLook(page);
        await C(page, () => window.DipLabDuel.api().apex(false)); await sleep(200);
        // 開著小框離開對決：body 底下不留（V3 的最後一條）
        let left = null;
        if (want('V3')) { await tapAt(page, '.dl .v7nb'); await sleep(200); const had = await C(page, () => !!document.querySelector('.v7np')); await C(page, () => window.DipLabDuel.unmount()); left = { had, gone: await C(page, () => !document.querySelector('.v7np')) }; }
        const okX = !!x && x.v7n && x.box[0] >= x.bkRight && x.box[1] >= x.hpBottom && x.hintH > 0 && x.bottom <= x.hintTop && x.go >= 44 && x.goIn && Math.abs(x.left) <= 1 && Math.abs(x.right - 12) <= 1 && x.small.every(f => f >= 11) && x.wd.every(t => t === '') && (!left || (left.had && left.gone));
        record('V6', size, okX && !errs(page).length, `能力框 .v7n ${x && x.v7n} ${J(x && x.box)}：左緣 ${x && x.box[0]} ≥ 色背右緣 ${x && x.bkRight}、上緣 ${x && x.box[1]} ≥ 他的聲望條下緣 ${x && x.hpBottom}（他那一列下緣 ${x && x.eBottom}）、下緣 ${x && x.bottom} ≤ 提示框上緣 ${x && x.hintTop}（不蓋提示）、精簡版 ${x && x.v7s}、左緣對齊你那格（差 ${x && x.left}）、右邊留 ${x && x.right}、「發動」${x && x.goW}×${x && x.go}、註腳 ${J(x && x.small)}px；` +
          `打開名盤時色背底下沒有詞 ${x && x.wd.every(t => t === '')}${left ? `；開著名字小框離開對決：body 不留 ${left.gone}` : ''}；${errTxt(page)}`);
      }
    } catch (e) { for (const n of ['V1', 'V3', 'V4', 'V6']) if (want(n) && !results.some(r => r.n === n && r.size === size)) record(n, size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V6b 能力五行字的王牌（黃道借星）：框更高，矮盤面的第 1 手也不能蓋住提示框
  if (want('V6b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      // 另一派的預設王牌（黃道借星：說明 25 個字，170 寬的框裡三行＋翻面兩行＝五行）；V2 第二個種子的同一場
      await toDuel(page, { q: Q(''), seed: { ace: 'pearl', ownAces: ['pearl'], seedKey: '20261106', pos: 9 } });
      await waitTip(page);
      const rows = [];
      for (let hand = 1; hand <= 2; hand++) {
        await tapAt(page, 'dt:card-ace'); await sleep(450);
        rows.push(await apxLook(page));
        await C(page, () => window.DipLabDuel.api().apex(false)); await sleep(200);
        if (hand === 1) await playHand(page, await anyAct(page));
      }
      const fit = x => !!x && x.v7n && x.box[0] >= x.bkRight && x.box[1] >= x.hpBottom && x.hintH > 0 && x.bottom <= x.hintTop && x.go >= 44 && x.goIn && x.goOff === false && Math.abs(x.left) <= 1 && Math.abs(x.right - 12) <= 1 &&
        x.tx.length > 0 && x.enc.length > 0 && x.small.every(f => f >= 11) && (x.v7s ? x.note.every(n => n[2] || !n[1]) : x.note.some(n => n[1]));
      const okB = rows.length === 2 && rows.every(fit) && rows[0].tx.length > 20;
      record('V6b', size, okB && !errs(page).length, `名盤「${rows[0] && rows[0].tx}｜${rows[0] && rows[0].enc}」（說明 ${rows[0] && rows[0].tx.length} 個字）：` + rows.map((x, k) => x ? `第 ${k + 1} 手 框 ${J(x.box)}、上緣 ${x.box[1]} ≥ 聲望條下緣 ${x.hpBottom}、下緣 ${x.bottom} ≤ 提示框上緣 ${x.hintTop}、不蓋色背 ${x.box[0] >= x.bkRight}、精簡版 ${x.v7s}（註腳 ${J(x.note.map(n => n[1]))}）、「發動」${x.goW}×${x.go} 在框裡 ${x.goIn}` : `第 ${k + 1} 手 沒開`).join('；') + `；${errTxt(page)}`);
    } catch (e) { record('V6b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V2 色背底下的詞（種子 20261107 第 7 位：一張王牌跟一張一般牌同色）
  if (want('V2')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      // 第一個種子用 hide 0 的一趟（三張都亮：王牌欄跟同色的一般欄要分開看；蓋一張時那張一般牌正好是蓋著的）；第二個種子照出貨值（蓋一張：那一格的詞＝「？」）
      const ok = await toDuel(page, { q: Q(''), hide: 0 });
      await waitTip(page);
      const rows = await wordRows(page);
      await C(page, () => window.DipLabDuel.api().select(null)); await sleep(250);
      const cleared = await C(page, () => [...document.querySelectorAll('.v7bk .bk[data-k] .wd')].every(e => e.textContent === ''));
      // 王牌那一欄跟同色的一般欄不一樣（這個種子：冷門／硬蕊／王牌硬蕊，開經典 4 → 被剋／剋 −6／剋不動）
      const bk = rows[0] ? rows[0].backs : [], ka = bk.findIndex(b => b.ace), kn = bk.findIndex(b => !b.ace && ka >= 0 && b.a === bk[ka].a);
      const split = ka >= 0 && kn >= 0 && rows.some(r => r.got[ka][0] !== r.got[kn][0]);
      // 點副色的屬性鈕：直接丟（中間沒有確認框）
      await tapAt(page, 'dt:card-0'); await sleep(400);
      const sub = await C(page, () => { const b = [...document.querySelectorAll('.dl-p .pop .ab')].find(e => !e.classList.contains('top')); return b ? b.dataset.tut : null; });
      await tapAt(page, 'dt:' + sub);
      const thrown = await page.waitForFunction(() => window.DipLabDuel.api().busy() || window.DipLabDuel.api().waiting() || window.DipLabDuel.debug().n > 1, null, { timeout: 4000 }).then(() => true, () => false);
      const modal = await C(page, () => !!document.querySelector('.lb-modal'));
      // 第二個種子（另一派、手牌不只一色）：同一套對照，多看幾種詞
      const ok2 = await toDuel(page, { q: Q(''), seed: { ace: 'pearl', ownAces: ['pearl'], seedKey: '20261106', pos: 9 } });
      await waitTip(page);
      const rows2 = await wordRows(page);
      rows.push(...rows2);
      const hidRows = rows2.filter(r => r.backs.some(b => b.hid)), hidOk = hidRows.length === rows2.length && hidRows.every(r => r.got.filter(g => g[0] === '？').length === 1 && r.got[r.got.length - 1][0] === '？' && r.got[r.got.length - 1][1] === '') && rows.slice(0, rows.length - rows2.length).every(r => r.got.every(g => g[0] !== '？'));
      const okR = ok && ok2 && hidOk && rows2.length >= 4 && rows.length >= 9 && rows.every(r => J(r.got) === J(r.want) && r.floor.every(f => f[0] === f[1]) && r.gap >= 2 && r.inside && r.fs.every(f => f >= 11)) && cleared && split && thrown && !modal;
      const kinds = [...new Set(rows.flatMap(r => r.got.map(g => g[0].replace(/\d+/, 'N') + (g[1] ? '(' + g[1] + ')' : ''))))];
      record('V2', size, okR && !errs(page).length, `兩個種子逐張打開 ${rows.length} 張：字與顏色＝測試自己用 E.preview 算的 ${rows.every(r => J(r.got) === J(r.want))}（${rows.map(r => ZH[r.x] + '→' + r.got.map(g => g[0]).join('／')).join('；')}）；出現過 ${kinds.join(' ')}；` +
        `「剋 −N」＝hitFloor ${rows.every(r => r.floor.every(f => f[0] === f[1]))}（${rows.reduce((s, r) => s + r.floor.length, 0)} 格）；名盤欄跟同色的一般欄不一樣 ${split}；相鄰的詞最近 ${Math.min(...rows.map(r => r.gap))}px、都在他那格裡 ${rows.every(r => r.inside)}、字級 ${J(rows[0] && rows[0].fs)}；收回＝清空 ${cleared}；點副色直接丟 ${thrown}（沒有確認框 ${!modal}）；第一個種子 hide 0（三欄都算）、第二個種子蓋一張：每一張打開都剛好一格「？」（最後一欄、灰） ${hidOk}；${errTxt(page)}`
        + (okR ? '' : ' ' + J(rows.filter(r => J(r.got) !== J(r.want)).slice(0, 2))));
    } catch (e) { record('V2', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V2b 封色那一手（王牌 Exodus＝調暗燈光：第 1 手發動、第 2 手封住）
  if (want('V2b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const EXO = 'bob marley & the wailers|exodus';
      const ok = await toDuel(page, { seed: { seedKey: '20261106', aceId: EXO, ownIds: [EXO] } });
      const ap = await C(page, () => { const v = window.DipLabDuel.api().view(); return v.apex ? { op: v.apex.op, name: v.apex.name, can: v.apex.can } : null; });
      await C(page, () => { window.DipLabDuel.api().apex(true); }); await sleep(250);
      const fired = await C(page, () => window.DipLabDuel.api().fireApex()); await sleep(300);
      const h1 = await C(page, () => { const v = window.DipLabDuel.api().view(); return { seal: v.eSeal || null, next: v.eSealNext || null, cols: document.querySelectorAll('.v7bk .bk.seal').length }; });
      await playHand(page, await anyAct(page));
      const h2 = await C(page, () => { const v = window.DipLabDuel.api().view(), U = window.DipLabContent.v7.ui, bk = document.querySelector('.v7bk'); if (!bk) return null;
        const cols = [...bk.querySelectorAll('.bk[data-k]')];
        return { n: v.n, seal: v.eSeal || null, backs: v.eBacks, sealCols: cols.map(c => c.classList.contains('seal')), words: cols.map(c => c.querySelector('.wd').textContent), sl: cols.filter(c => c.querySelector('.sl')).length, aria: bk.getAttribute('aria-label'), wordSeal: U.backSeal,
          op: cols.filter(c => c.classList.contains('seal')).map(c => getComputedStyle(c.querySelector('.sq')).opacity), stamp: !!document.querySelector('.dl .hint .sealst:not([hidden])') }; });
      // 逐張打開：那一欄永遠是「封住」，其他欄有別的詞
      const opens = [];
      if (h2) for (let i = 0; i < 6; i++) {
        const sel = await C(page, i => { const v = window.DipLabDuel.api().view(); return v.hand[i] ? window.DipLabDuel.api().select(i) : false; }, i); if (!sel) continue; await sleep(220);
        opens.push(await C(page, () => [...document.querySelectorAll('.v7bk .bk[data-k]')].map(c => [c.classList.contains('seal'), c.querySelector('.wd').textContent])));
      }
      await C(page, () => window.DipLabDuel.api().select(null)); await sleep(200);
      await playHand(page, await anyAct(page));
      const h3 = await C(page, () => { const v = window.DipLabDuel.api().view(); return { n: v.n, seal: v.eSeal || null, cols: document.querySelectorAll('.v7bk .bk.seal').length, over: !!v.over }; });
      const nSeal = h2 ? h2.backs.filter(b => b.a === h2.seal).length : 0;
      const okS = ok && fired && !!h2 && !!h2.seal && nSeal >= 1 && J(h2.sealCols) === J(h2.backs.map(b => b.a === h2.seal)) && h2.sl === nSeal && h2.words.every((t, k) => (h2.sealCols[k] ? t === h2.wordSeal : t === '')) && h2.aria.includes('（' + h2.wordSeal + '）') &&
        h2.op.every(o => +o < 0.5) && opens.length >= 3 && opens.every(o => o.every(([s, t]) => (s ? t === h2.wordSeal : t !== '' && t !== h2.wordSeal))) && !h3.seal && h3.cols === 0 && h1.cols === 0;
      record('V2b', size, okS && !errs(page).length, `名盤 ${ap && ap.name}（${ap && ap.op}）第 1 手發動 ${fired}（那一手還沒封：.seal ${h1.cols} 欄、下一手封 ${h1.next}）；第 ${h2 && h2.n} 手 eSeal ${h2 && h2.seal}、色背 ${J(h2 && h2.backs.map(b => (b.ace ? '名盤' : '') + ZH[b.a]))}：.seal 欄 ${J(h2 && h2.sealCols)}、沒開牌的詞 ${J(h2 && h2.words)}、斜線 ${h2 && h2.sl}、` +
        `色塊透明度 ${J(h2 && h2.op)}、讀屏「${h2 && h2.aria}」、提示框的章 ${h2 && h2.stamp}；逐張打開 ${opens.length} 張那一欄都是「封住」${opens.every(o => o.every(([s, t]) => !s || t === (h2 && h2.wordSeal)))}（例 ${J(opens[0] && opens[0].map(x => x[1]))}）；第 ${h3.n} 手 eSeal ${h3.seal}、.seal ${h3.cols} 欄；${errTxt(page)}`);
    } catch (e) { record('V2b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V4b 聽膩、快膩、壓過併進小標
  if (want('V4b')) {
    const patch = (run, s, C) => { const A = run.lineup[0], B = run.lineup[1]; run.wear = run.wear || {}; run.wear[A] = { n: 1, g: 0 }; run.wear[B] = { n: 0, g: C.wear.grooves - 1 }; run.plus = run.plus || {}; run.plus[A] = { c: 1, o: 0, h: 0 }; s.__ab = [A, B]; };
    const read = () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')), [A, B] = s.__ab || [], v = window.DipLabDuel.api().view(), q = id => document.querySelector(`.dl-p .tile[data-card="${CSS.escape(id)}"]`);
      const tA = q(A), tB = q(B), own = (t, e) => { if (!e) return null; const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(hit && t.contains(hit)); }, vis = e => !!(e && e.offsetParent);
      const cA = v.hand.find(c => c && c.id === A), cB = v.hand.find(c => c && c.id === B);
      if (!tA || !tB) return { miss: true, A, B, hand: v.hand.map(c => c && c.id) };
      const ch = t => t.querySelector('.v7c');
      return { view: { A: cA && { worn: cA.worn, ear: cA.ear, pressed: cA.pressed || null, wornAxis: cA.wornAxis || null }, B: cB && { worn: cB.worn, ear: cB.ear } },
        chipA: ch(tA) ? { tx: ch(tA).textContent, w: (ch(tA).querySelector('.w') || {}).textContent || null, pz: (ch(tA).querySelector('.pz') || {}).textContent || null, own: [own(tA, ch(tA).querySelector('.w')), own(tA, ch(tA).querySelector('.pz'))], h: Math.round(ch(tA).getBoundingClientRect().height),
          fs: [...ch(tA).querySelectorAll('b, i.w')].map(e => parseFloat(getComputedStyle(e).fontSize)) } : null,
        chipB: ch(tB) ? { tx: ch(tB).textContent, al: !!ch(tB).querySelector('.al'), own: own(tB, ch(tB).querySelector('.al')), alBox: ch(tB).querySelector('.al') ? Math.round(ch(tB).querySelector('.al').getBoundingClientRect().width) : null } : null,
        skA: vis(tA.querySelector('.cvw .sk')), old: { wn: vis(tA.querySelector('.cvw .wn')), al: vis(tB.querySelector('.cvw .al')), pz: vis(tA.querySelector('.cvw .pz')) }, ariaA: tA.querySelector('.cvw').getAttribute('aria-label'), ariaB: tB.querySelector('.cvw').getAttribute('aria-label') }; };
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), patch2: patch });
      await waitTip(page);
      const a = await C(page, read);
      // v7 全關、同樣的資料（舊規則的上場五張從第 16 位起：種在第 16 位）
      const ok0 = await toDuel(page, { q: Q('&v7=0'), seed: { v7: '0', pos: 16 }, patch2: patch });
      await waitTip(page);
      const z = await C(page, read), z7 = await v7Classes(page);
      const okA = ok && !a.miss && a.view.A.worn === 1 && a.view.A.pressed === 'c' && a.view.B.ear === 1 && a.chipA && a.chipA.w === '−1' && a.chipA.pz === '壓' && a.chipA.own.every(Boolean) && a.chipA.fs.every(f => f >= 11) && a.chipB && a.chipB.al && a.chipB.own && a.skA && !a.old.wn && !a.old.al && !a.old.pz && /聽膩/.test(a.ariaA) && /壓/.test(a.ariaA);
      const okZ = ok0 && !z.miss && !z.chipA && !z.chipB && !z7.length && (z.view.A.worn === 1 ? z.old.wn && z.skA : true) && z.old.pz;
      record('V4b', size, okA && okZ && !errs(page).length, `v7：A（聽膩 ${a.view && a.view.A.worn} 層、壓過 ${a.view && a.view.A.pressed}）小標「${a.chipA && a.chipA.tx}」有「${a.chipA && a.chipA.w}」與「${a.chipA && a.chipA.pz}」（${a.chipA && a.chipA.h}px 高、點得到自己那張 ${J(a.chipA && a.chipA.own)}、字級 ${J(a.chipA && a.chipA.fs)}）；` +
        `B（只剩 ${a.view && a.view.B.ear} 格）小標「${a.chipB && a.chipB.tx}」有黃點 ${a.chipB && a.chipB.al}（${a.chipB && a.chipB.alBox}px、點得到 ${a.chipB && a.chipB.own}）；A 的封面斜紋還在 ${a.skA}、封面上舊的 −1／黃點／壓 看不到 ${J(a.old)}；讀屏「${a.ariaA}」；` +
        `v7 全關同樣的資料：沒有小標 ${!z.chipA && !z.chipB}、封面上 −1 ${z.old && z.old.wn}／壓 ${z.old && z.old.pz}／斜紋 ${z.skA}（照舊）、v7 開頭的 class ${z7.length}；${errTxt(page)}${a.miss ? ' ' + J(a) : ''}`);
    } catch (e) { record('V4b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V10 他剩兩張、一張（把他的牌堆直接清空：手上三張 → 兩張 → 一張；數字都是引擎的 view）
  if (want('V10')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, {});
      const snap = () => C(page, () => { const v = window.DipLabDuel.api().view(), U = window.DipLabContent.v7.ui, bk = document.querySelector('.v7bk'); if (!bk) return { none: true, n: v.n, over: !!v.over };
        const all = [...bk.children].filter(e => e.classList.contains('bk')), X = e => Math.round(e.getBoundingClientRect().left * 10) / 10;
        return { n: v.n, backs: v.eBacks.length, cols: all.map(e => (e.classList.contains('none') ? 'none' : e.classList.contains('cut') ? 'cut' : 'bk')), x: all.map(X), w: Math.round(all[0].getBoundingClientRect().width * 10) / 10, who: document.querySelector('.slot.e .who').textContent, want: '他・' + U['backs' + v.eBacks.length],
          aria: bk.getAttribute('aria-label'), hid: all.filter(e => e.classList.contains('none')).every(e => e.getAttribute('aria-hidden') === 'true'), pile: v.pile, hand: v.eHandN, hidN: bk.querySelectorAll('.bk.hid').length, hidV: v.eBacks.filter(b => b.hid).length }; });
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; d.p.hp = d.p.max = 90; });
      await playHand(page, await anyAct(page));
      // 第 2 手：他的牌堆清空（搬進丟過的那一疊）→ 手上三張不再補
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = 90; d.p.hp = 90; d.e.thrown.push(...d.e.pile.splice(0)); window.DipLabDuel.api().rerender(); }); await sleep(300);
      const s3 = await snap();
      await playHand(page, await anyAct(page)); await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = Math.max(d.e.hp, 50); d.p.hp = Math.max(d.p.hp, 50); });
      const s2 = await snap();
      const act2 = await anyAct(page);
      const sel2 = await C(page, i => [i, window.DipLabDuel.api().select(i)], act2.i); await sleep(300);
      const w2 = await C(page, () => [...document.querySelectorAll('.v7bk .bk[data-k] .wd')].map(e => e.textContent));
      await C(page, () => window.DipLabDuel.api().select(null));
      await playHand(page, await anyAct(page));
      const s1 = await snap();
      const near = (a, b) => Math.abs(a - b) <= 0.5;
      const okT = ok && s3.backs === 3 && J(s3.cols) === J(['bk', 'bk', 'bk']) && s2.backs === 2 && J(s2.cols) === J(['bk', 'bk', 'none']) && s2.who === s2.want && /手上兩張/.test(s2.who) && s2.x.every((x, k) => near(x, s3.x[k])) && s2.w === s3.w && s2.hid &&
        s1.backs === 1 && J(s1.cols) === J(['bk', 'none', 'none']) && /最後一張/.test(s1.who) && s1.x.every((x, k) => near(x, s3.x[k])) && s1.hid && s2.aria.split('、').length === 2 && s1.aria.split('、').length === 1 && w2.length === 2 && w2.every(t => t !== '' && t !== '？') &&
        s3.hidN === 1 && s3.hidV === 1 && s2.hidN === 0 && s2.hidV === 0 && s1.hidN === 0 && s1.hidV === 0 && !/蓋著/.test(s2.aria + s1.aria);   // 蓋一張：第 2 手他還有拿牌＝一格蓋著；牌堆空了之後沒拿牌＝都亮
      record('V10', size, okT && !errs(page).length, `第 ${s3.n} 手三張 ${J(s3.cols)} x ${J(s3.x)}（每欄 ${s3.w}）；第 ${s2.n} 手 ${s2.backs} 張 ${J(s2.cols)} x ${J(s2.x)}「${s2.who}」讀屏「${s2.aria}」、打開牌（${J(sel2)}）兩欄都有詞 ${J(w2)}；第 ${s1.n} 手 ${s1.backs} 張 ${J(s1.cols)} x ${J(s1.x)}「${s1.who}」讀屏「${s1.aria}」；` +
        `留下的欄 x 不動 ${s2.x.every((x, k) => near(x, s3.x[k])) && s1.x.every((x, k) => near(x, s3.x[k]))}、空位都 aria-hidden ${s2.hid && s1.hid}；蓋著的格數 第 ${s3.n} 手 ${s3.hidN}（還有拿牌）／第 ${s2.n} 手 ${s2.hidN}／第 ${s1.n} 手 ${s1.hidN}（沒拿牌＝都亮）；${errTxt(page)}`);
    } catch (e) { record('V10', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V11 手牌六張（樂歷加手牌那條路 run.handPlus；側袋這一版不改效果）＋碳纖維刷拿掉的那張
  if (want('V11')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { pos: 4, relics: ['brush'], seedKey: '20261106' }, patch: (run) => { run.handPlus = 1; } });
      await waitTip(page); await sleep(1600);   // 開場拿牌的演出（封面蓋章飛走）演完
      const a = await C(page, () => { const v = window.DipLabDuel.api().view(), ZH = { c: '經典', o: '冷門', h: '硬蕊' }, U = window.DipLabContent.v7.ui, R = e => e.getBoundingClientRect();
        const tiles = [...document.querySelectorAll('.dl-p .tiles .tile')], non = tiles.filter(t => t.dataset.i !== 'ace'), ace = tiles.find(t => t.dataset.i === 'ace');
        const own = non.map(t => { const ch = t.querySelector('.v7c'); if (!ch) return false; const r = R(ch), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(hit && t.contains(hit)); });
        const cut = [...document.querySelectorAll('.v7bk .bk.cut')], g = (v.g2Start || []).find(x => Array.isArray(x.backs)), c0 = cut[0], nm = c0 && c0.querySelector('.nm'), cs = nm && getComputedStyle(nm), sr = R(document.querySelector('.slot.e'));
        return { hand: v.hand.filter(Boolean).length, non: non.length, aceRight: !!ace && non.every(t => R(t).left < R(ace).left), own, xs: non.map(t => Math.round(R(t).left)), relics: (v.relics || []).map(r => r.id), g2: g || null,
          cut: cut.length, cutNm: nm && nm.textContent, cutWant: g && ZH[g.backs[0]], deco: cs && cs.textDecorationLine, color: cs && cs.color, border: c0 && getComputedStyle(c0).borderTopColor, bStyle: c0 && getComputedStyle(c0).borderTopStyle, cutWd: c0 && c0.querySelector('.wd').textContent, wdWant: U.backCut,
          cutBox: c0 && [R(c0).left, R(c0).top, R(c0).width, R(c0).height].map(x => Math.round(x * 10) / 10), cols: [...document.querySelectorAll('.v7bk .bk[data-k]')].map(e => [Math.round(R(e).left * 10) / 10, Math.round(R(e).width * 10) / 10]), inside: !c0 || (R(c0).right <= sr.right + .5 && R(c0).left >= sr.left - .5),
          fs: [...document.querySelectorAll('.v7bk .nm, .v7bk .wd')].map(e => parseFloat(getComputedStyle(e).fontSize)), n3: document.querySelectorAll('.v7bk .bk[data-k]').length + document.querySelectorAll('.v7bk .bk.none').length }; });
      // 逐張打開：所有詞（含「拿掉」）兩兩相隔 ≥2px
      let gap = 99, widest = '';
      for (let i = 0; i < 6; i++) {
        const sel = await C(page, i => { const v = window.DipLabDuel.api().view(); return v.hand[i] ? window.DipLabDuel.api().select(i) : false; }, i); if (!sel) continue; await sleep(220);
        const g = await C(page, () => { const tr = [...document.querySelectorAll('.v7bk .bk .wd')].map(e => { const t = e.firstChild; if (!t) return null; const rg = document.createRange(); rg.selectNodeContents(t); const r = rg.getBoundingClientRect(); return { l: r.left, r: r.right, t: e.textContent }; }).filter(Boolean);
          let gap = 99; for (let k = 0; k + 1 < tr.length; k++) gap = Math.min(gap, tr[k + 1].l - tr[k].r); return { gap: Math.round(gap * 10) / 10, tx: tr.map(x => x.t).join('／') }; });
        if (g.gap < gap) { gap = g.gap; widest = g.tx; }
      }
      const o3 = await C(page, () => { window.DipLabDuel.api().select(2); const non = [...document.querySelectorAll('.dl-p .tiles .tile')].filter(t => t.dataset.i !== 'ace'); return non.map(t => { const ch = t.querySelector('.v7c'), r = ch.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(hit && t.contains(hit)); }); });
      await C(page, () => window.DipLabDuel.api().select(null)); await sleep(200);
      await playHand(page, await anyAct(page));
      const after = await C(page, () => ({ n: window.DipLabDuel.api().view().n, cut: document.querySelectorAll('.v7bk .bk.cut').length, cols: document.querySelectorAll('.v7bk .bk[data-k]').length }));
      const gray = c => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return !m || (Math.abs(m[1] - m[2]) < 12 && Math.abs(m[2] - m[3]) < 12); };
      const okC = ok && a.hand === 6 && a.non === 6 && a.aceRight && a.own.every(Boolean) && o3.every(Boolean) && a.cut === 1 && a.cutNm === a.cutWant && a.deco === 'none' && !gray(a.color) && a.color === a.border && a.bStyle === 'dashed' && a.cutWd === a.wdWant && a.n3 === 3 && a.inside && a.fs.every(f => f >= 11) && gap >= 2 && after.cut === 0;
      record('V11', size, okC && !errs(page).length, `第 4 位、handPlus 1、帶 ${J(a.relics)}：手牌 ${a.non} 張（x ${J(a.xs)}）、名盤在最右 ${a.aceRight}、每顆小標點得到自己那張 ${a.own.every(Boolean)}（打開第 3 張後 ${o3.every(Boolean)}）；` +
        `拿掉那一欄 ${a.cut} 條 ${J(a.cutBox)}「${a.cutNm}」（g2Start ${J(a.g2 && a.g2.backs)}）字色 ${a.color}＝框色 ${a.border === a.color}（${a.bStyle}）、沒有刪除線 ${a.deco === 'none'}、底下「${a.cutWd}」；三欄 ${J(a.cols)}、最小字 ${Math.min(...a.fs)}px；詞最近相隔 ${gap}px（${widest}）；第 ${after.n} 手拿掉那一欄 ${after.cut} 條；${errTxt(page)}`);
    } catch (e) { record('V11', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V12 六星（手牌那一半；包包、戰利品、櫃檯箱子在第三段）
  if (want('V12')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      // 上場五張裡找一張經典 5 星的：run.plus 記成戰利品保留、經典 +1（＝6 星，不掛「壓」）
      const patch = (run, s, C, E) => { const id = run.lineup.find(id => { const c = E.v7Card(C, run, id) || C.cards[id]; return c.c === 5 && c.o < 5 && c.h < 5; }); if (id) { run.plus = run.plus || {}; run.plus[id] = Object.assign({ c: 0, o: 0, h: 0 }, run.plus[id] || {}, { keep: 1 }); run.plus[id].c = (run.plus[id].c | 0) + 1; } s.__six = id || null; };
      const ok = await toDuel(page, { q: Q(''), patch2: patch });
      await waitTip(page);
      const a = await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')), id = s.__six, v = window.DipLabDuel.api().view(), c = v.hand.find(x => x && x.id === id), t = id && document.querySelector(`.dl-p .tile[data-card="${CSS.escape(id)}"]`), ch = t && t.querySelector('.v7c'), n = ch && ch.querySelector('.n');
        const cs = n && getComputedStyle(n), others = [...document.querySelectorAll('.dl-p .tile .v7c .n')].filter(e => e !== n);
        return { id, card: c && { c: c.c, o: c.o, h: c.h, kept: !!c.kept, pressed: c.pressed || null }, n: n && n.textContent, s6: !!(n && n.classList.contains('s6')), bg: cs && cs.backgroundColor, fg: cs && cs.color, nameBg: ch && getComputedStyle(ch.querySelector('.a')).backgroundColor, pz: !!(ch && ch.querySelector('.pz')),
          others: others.map(e => [e.textContent, e.classList.contains('s6'), getComputedStyle(e).backgroundColor]), aceS6: !!document.querySelector('.dl-p .tile[data-i=ace] .s6') }; });
      const okA = ok && !!a.id && a.card && a.card.c === 6 && a.n === '6' && a.s6 && a.bg === a.nameBg && a.fg === 'rgb(255, 255, 255)' && !a.pz && a.others.every(o => !o[1] && o[2] === 'rgb(255, 255, 255)') && !a.aceS6;
      record('V12', size, okA && !errs(page).length, `戰利品保留壓到 6 星的那張（${a.id}；view ${J(a.card)}）：小標星數「${a.n}」.s6 ${a.s6}、底色 ${a.bg}＝屬性色 ${a.bg === a.nameBg}、白字 ${a.fg === 'rgb(255, 255, 255)'}、沒有「壓」${!a.pz}；其他張照舊白底 ${a.others.every(o => !o[1])}；（包包、戰利品、櫃檯箱子在第三段）；${errTxt(page)}`);
    } catch (e) { record('V12', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V5 休息（休息 3 手、2 手各一遍；第 3 位不休息）
  if (want('V5')) {
    const a3 = await restPass(browser, w, h, 3), a2 = await restPass(browser, w, h, 2);
    let c3 = { ok: false, msg: '' };
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { seed: { pos: 3, hp: 40, maxHp: 40 } });
      const a = await handLook(page);
      await playHand(page, await anyAct(page)); const b = await handLook(page);
      await playHand(page, await anyAct(page)); const c = await handLook(page);
      const ev = await C(page, () => window.DipLabDuel.debug().hands.map(x => x.evs.map(e => e.t)));
      const none = [a, b, c].every(x => x.rest === null && !/\bv7r\b/.test(x.cls) && /\bv7\b/.test(x.cls) && x.tiles.every(t => !t.rest && !t.out && !t.tag));
      const cls = await C(page, () => document.querySelectorAll('.v7rest, .v7out, .dl .tile .v7r').length);
      c3 = { ok: ok && none && !cls && ev.length === 2 && ev.every(e => e.includes('draw') && !e.includes('rest')) && !errs(page).length, msg: `第 3 位（不是上場五張的場）：.dl「${a.cls}」、view 沒有 rest ${a.rest === null}、兩手都沒有 .v7rest／.v7out／休息籤 ${none && !cls}、照舊補牌（事件 ${J(ev.map(e => e.filter(t => t === 'draw' || t === 'rest')))}）；${errTxt(page)}` };
    } catch (e) { c3 = { ok: false, msg: 'exception ' + e.message }; }
    await ctx.close();
    record('V5', size, a3.ok && a2.ok && c3.ok, `${a3.msg}\n      ／${a2.msg}\n      ／${c3.msg}`);
  }

  // ---------------------------------------------------------------- V5b 第一次休息的小提示
  if (want('V5b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { pos: 6, autoNext: false, hp: 40, maxHp: 40 }, seen: { tip_rest: false } });
      await sleep(600);
      const tipNow = () => C(page, () => { const b = document.querySelector('#tutTip .tut-tip'), vis = e => !!e && !e.hidden && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05;
        const ring = document.querySelector('#tutTip .tip-ring'), rr = ring && !ring.hidden ? ring.getBoundingClientRect() : null;
        return { on: vis(b), id: b ? b.getAttribute('data-tip') : null, tx: b ? b.querySelector('.tx').textContent : '', pe: b ? getComputedStyle(b).pointerEvents : '', ring: rr ? [Math.round(rr.left), Math.round(rr.top), Math.round(rr.width), Math.round(rr.height)] : null,
          owner: [...document.querySelectorAll('.ds-say.owner')].filter(vis).length, enc: [...document.querySelectorAll('.lb-toast.enc')].filter(vis).length, seen: !!(JSON.parse(localStorage.getItem('dipGameLab_v1')).seen || {}).tip_rest, log: window.DipLabDuel.debug().log.filter(x => /^hint:/.test(x)) }; });
      const t0 = await tipNow();
      const act = await anyAct(page);
      await throwHold(page, act);
      const tHeld = await tipNow();
      await tapGo(page);
      await page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return b && !b.hidden && b.getAttribute('data-tip') === 'tip_rest'; }, null, { timeout: 6000 }).catch(() => {});
      await sleep(300);
      const t1 = await tipNow(), v = await handLook(page);
      const want = await C(page, () => window.DipLabContent.v7.ui.tipRest.replace('{n}', window.DipLabDuel.api().view().restN));
      // 不擋點擊：提示還在的時候直接點另一張可以出的牌，打得開
      const free = v.tiles.find(t => t.i !== 'ace' && !t.rest);
      await tapAt(page, `.dl-p .tile[data-i="${free.i}"] .cvw`); await sleep(350);
      const opened = await C(page, () => window.DipLabDuel.debug().open);
      const t2 = await tipNow();
      await C(page, () => window.DipLabDuel.api().select(null));
      await sleep(1500);   // 至少看 1.2 秒才算看過
      const t3 = await tipNow();
      // 再進一次對決（回標題重進同一場，休息中的牌還在）：不再出現
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'duel', 20000); await duelReady(page, 20000); await sleep(1800);
      const t4 = await tipNow(), v4 = await handLook(page);
      const restI = v.tiles.find(t => t.rest), cover = await C(page, i => { const e = document.querySelector(`.dl-p .tile[data-i="${i}"]`); return e ? e.getBoundingClientRect().left : null; }, restI ? restI.i : '0');
      const one = x => (x.on ? 1 : 0) + x.owner + x.enc <= 1;
      const okB = ok && !t0.on && !tHeld.on && t1.on && t1.id === 'tip_rest' && t1.tx === want && [...want].length <= 20 && !/\{/.test(want) && opened === +free.i && [t0, tHeld, t1, t2].every(one) && t3.seen && !t4.on && t4.log.includes('hint:tip_rest') && v4.tiles.some(t => t.rest) && !!t1.ring;
      record('V5b', size, okB && !errs(page).length, `第 6 位、seen.tip_rest 沒記：開場沒有提示 ${!t0.on}、揭曉停住時沒有 ${!tHeld.on}、點繼續之後出現 ${t1.on}（${t1.id}）「${t1.tx}」＝tipRest 代入 ${v.restN} ${t1.tx === want}（${[...want].length} 字）、圈住休息中的那張 ${J(t1.ring)}（那張 x ${cover == null ? '?' : Math.round(cover)}）；` +
        `不擋點擊：提示在的時候點第 ${free.i} 張打得開 ${opened === +free.i}；同一時間提示數（小提示＋老闆泡泡＋翻面吐司）${J([t0, tHeld, t1, t2].map(x => (x.on ? 1 : 0) + x.owner + x.enc))} 都 ≤1；看過記進存檔 ${t3.seen}；重進同一場（休息中的牌還在 ${v4.tiles.some(t => t.rest)}、對決有送 ${t4.log.includes('hint:tip_rest')}）不再出現 ${!t4.on}；${errTxt(page)}`);
    } catch (e) { record('V5b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V5c 打到一半回標題重進
  if (want('V5c')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { seed: { hp: 40, maxHp: 40 } });
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; });
      await playHand(page, await anyAct(page));
      // 他的牌堆清空（搬進丟過的那一疊）：再打一手之後他手上只剩兩張
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = 90; d.e.thrown.push(...d.e.pile.splice(0)); window.DipLabDuel.api().rerender(); }); await sleep(250);
      await playHand(page, await anyAct(page));
      const look = async () => Object.assign(await handLook(page), await C(page, () => { const bk = document.querySelector('.v7bk'), all = bk ? [...bk.children].filter(e => e.classList.contains('bk')) : []; return { cols: all.map(e => (e.classList.contains('none') ? 'none' : 'bk')), who: (document.querySelector('.slot.e .who') || {}).textContent, backs: (window.DipLabDuel.api().view().eBacks || []).length }; }));
      const a = await look();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await openTitle(page, Q('&fast=1')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'duel', 20000); await duelReady(page, 20000); await sleep(700);
      const b = await look();
      const U = await C(page, () => window.DipLabContent.v7.ui);
      const tg = x => x.tiles.filter(t => t.tag).map(t => [t.i, t.tag.n, t.tag.h]);
      const okC = ok && a.n === 3 && b.n === 3 && J(a.rest) === J(b.rest) && a.rest.filter(n => n > 0).length === 2 && J(tg(a)) === J(tg(b)) && tg(b).length === 2 && tg(b).every(x => x[1] === String(b.rest[+x[0]])) && b.tiles.filter(t => t.rest).length === 2 &&
        J(b.cols) === J(['bk', 'bk', 'none']) && b.who === '他・' + U.backs2 && /\bv7\b/.test(b.cls) && /\bv7r\b/.test(b.cls) && b.tiles.every((t, j) => near(t.x, a.tiles[j].x)) && b.tiles.every(t => !t.out && !t.gone);
      record('V5c', size, okC && !errs(page).length, `第 7 位打完兩手（第 ${a.n} 手）休息表 ${J(a.rest)}、籤 ${J(tg(a))}、色背 ${J(a.cols)}「${a.who}」→ 重新整理、回標題重進 → 第 ${b.n} 手休息表 ${J(b.rest)}、籤 ${J(tg(b))}、色背 ${J(b.cols)}「${b.who}」、.dl「${b.cls}」、牌的位置一樣 ${b.tiles.every((t, j) => near(t.x, a.tiles[j].x))}；${errTxt(page)}`);
    } catch (e) { record('V5c', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V5d 只開一部分規則（v7 'b2,b3'：有休息、沒有色背與小標）
  if (want('V5d')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      // 上場五張裡第 2 張記成聽膩一層（舊記號：封面斜紋＋「−1」）
      const patch = (run, s, C) => { const A = run.lineup[1]; run.wear = run.wear || {}; run.wear[A] = { n: 1, g: 0 }; s.__worn = A; };
      const ok = await toDuel(page, { q: Q(''), seed: { v7: 'b2,b3', autoNext: false, hp: 40, maxHp: 40 }, patch2: patch });
      await waitTip(page);
      const a = await handLook(page);
      const rules = await C(page, () => Object.keys((window.__lab.run.v7 || {}).rules || {}));   // 這一趟的快照（對決那一份只留對決層的 b2）
      await throwHold(page, { i: 0, attr: await C(page, () => { const c = window.DipLabDuel.api().view().hand[0]; return ['c', 'o', 'h'].sort((x, y) => c[y] - c[x])[0]; }) });
      const hd = await handLook(page);
      await tapGo(page);
      const b = await handLook(page);
      const x = await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')), t = document.querySelector(`.dl-p .tile[data-card="${CSS.escape(s.__worn)}"]`), vis = e => !!(e && e.offsetParent), se = document.querySelector('.dl .slot.e');
        return { chips: document.querySelectorAll('.dl .v7c').length, bk: document.querySelectorAll('.dl .v7bk').length, q: !!se.querySelector('.esl .q') || /蓋著/.test(se.textContent), worn: t ? { sk: vis(t.querySelector('.cvw .sk')), wn: vis(t.querySelector('.cvw .wn')), wnTx: (t.querySelector('.cvw .wn') || {}).textContent || '', rest: t.classList.contains('v7rest') } : null }; });
      const t0 = b.tiles.find(t => t.i === '0');
      const okD = ok && /\bv7r\b/.test(a.cls) && !/\bv7\b/.test(a.cls) && J(rules.sort()) === J(['b2', 'b3']) && hd.tiles.find(t => t.i === '0').out && !hd.tiles.find(t => t.i === '0').gone && hd.tiles.every((t, j) => near(t.x, a.tiles[j].x)) &&
        t0 && t0.rest && t0.tag && t0.tag.vis && t0.tag.fs.every(f => f >= 11) && t0.tag.n === String(b.rest[0]) && /brightness/.test(t0.filter) && !x.chips && !x.bk && x.q && x.worn && x.worn.sk && x.worn.wn && x.worn.wnTx === '−1' && !x.worn.rest;
      record('V5d', size, okD && !errs(page).length, `v7 'b2,b3'（快照 ${J(rules)}）第 7 位：.dl「${a.cls}」有 .v7r 沒有 .v7；揭曉停住時丟的那張 .v7out、其餘不動；點繼續後休息籤看得到 ${t0 && t0.tag && t0.tag.vis}「${t0 && t0.tag && t0.tag.tx}」${J(t0 && t0.tag && t0.tag.box)} 字 ${J(t0 && t0.tag && t0.tag.fs)}px、封面壓暗 ${t0 && /brightness/.test(t0.filter)}；` +
        `沒有小標（${x.chips}）、沒有色背（${x.bk}）、他那格照舊蓋著 ${x.q}；聽膩的那張照現行畫斜紋 ${x.worn && x.worn.sk} 與「${x.worn && x.worn.wnTx}」${x.worn && x.worn.wn}；${errTxt(page)}`);
    } catch (e) { record('V5d', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V7 結果句（直接餵 clashText）
  if (want('V7')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      await openTitle(page, Q('&fast=1'));
      const r = await C(page, src => {
        const Cn = window.DipLabContent, D = window.DipLabDuel, T = D._fmt.text(Cn), U = Cn.v7.ui, DT = Cn.duelText;
        const base = { n: 2, pAttr: 'c', eAttr: 'h', pStar: 5, eStar: 5, kind: 'counter', toE: 6, toP: 0, blocked: null, notes: [] };
        const G = [
          ['1 沒線索', Object.assign({}, base, { bluff: false, why: 'honest', hint: { attr: 'h', line: 'x', kind: 'none', not: null } })],
          ['2 明指照實', Object.assign({}, base, { bluff: false, why: 'honest', hint: { attr: 'h', line: 'x', kind: 'one', not: null } })],
          ['3 readHonest', Object.assign({}, base, { bluff: false, why: 'readHonest', rel: 'counter', hint: { attr: 'h', line: 'x', kind: 'one', not: null } })],
          ['4 read＋明指唬人', Object.assign({}, base, { bluff: true, why: 'read', rel: 'counter', hint: { attr: 'o', line: 'x', kind: 'one', not: null } })],
          ['5 read＋不露', Object.assign({}, base, { bluff: true, why: 'read', rel: 'counter', hint: { attr: 'o', line: 'x', kind: 'none', not: null } })],
          ['6 半指', Object.assign({}, base, { bluff: false, why: 'honest', hint: { attr: 'h', line: 'x', kind: 'half', not: 'o' } })],
          ['7 他讀到你', Object.assign({}, base, { pAttr: 'o', eAttr: 'h', kind: 'countered', toE: 0, toP: 5, bluff: true, why: 'read', rel: 'mirror', hint: { attr: 'c', line: 'x', kind: 'one', not: null } })],
          ['8 看穿但剋不動', Object.assign({}, base, { kind: 'tie', toE: 0, blocked: 'gap', by: 'p', eStar: 7, bluff: true, why: 'read', rel: 'counter', hint: { attr: 'o', line: 'x', kind: 'one', not: null } })]
        ];
        let old = null, oldErr = '';
        if (src) { const cur = window.DipLabDuel; try { (0, eval)(src); old = window.DipLabDuel._fmt.clashText; } catch (e) { oldErr = e.message; } window.DipLabDuel = cur; }
        const cnt = t => (String(t).match(/看穿/g) || []).length;
        return { U: { readWhy: U.readWhy, readDodge: U.readDodge }, readRight: DT.readRight, honest: DT.honestPlain, saw: T('seeThroughPlain', { e: '硬蕊' }), oldErr, hasOld: !!old,
          rows: G.map(([name, cl]) => { const a = D._fmt.clashText(cl, T, Cn.hints, undefined, { v7: true }), a2 = D._fmt.clashText(cl, T, Cn.hints, undefined, { v7: true, ui: U }), b = D._fmt.clashText(cl, T, Cn.hints), o = old ? old(cl, T, Cn.hints) : null;
            const noC = Object.assign({}, a); delete noC.caught;
            return { name, l1: a.l1, l3: a.l3, caught: a.caught, n: cnt(a.l1 + a.l3), same2: JSON.stringify(a) === JSON.stringify(a2), b1: b.l1, b3: b.l3, bKey: 'caught' in b, vsOld: o ? JSON.stringify(b) === JSON.stringify(o) : null, asOld: JSON.stringify(noC) === JSON.stringify(b) }; }) };
      }, OLD_DUEL);
      const [g1, g2, g3, g4, g5, g6, g7, g8] = r.rows, RR = r.readRight;
      const okNew = !g1.l1.includes(RR) && g1.l3 === '' && g1.caught === false &&
        g2.l1.startsWith(RR) && g2.l3 === r.honest &&
        g3.l1.startsWith(RR) && g3.l3 === r.honest && g3.n === 0 && g3.caught === false &&
        g4.l1 === r.saw && g4.l3 === r.U.readWhy && g4.n === 1 && g4.caught === true &&
        !g5.l1.includes(RR) && g5.l3 === r.U.readDodge && g5.n === 1 && g5.caught === true &&
        g6.l1.startsWith(RR) && g7.asOld && g8.asOld && r.rows.every(x => x.same2);
      // 不帶 o＝舊算法：剋中一律加「讀對了。」、沒有新句、回傳值沒有 caught 這把鍵；有 origin/main 的檔就整個回傳值逐字比
      const okOld = g1.b1.startsWith(RR) && g5.b1.startsWith(RR) && g4.b3 === '' && g5.b3 === '' && r.rows.every(x => !x.bKey) && (r.hasOld ? r.rows.every(x => x.vsOld === true) : true);
      const words = [r.U.readWhy, r.U.readDodge].every(t => !/閃掉|櫃台|——|—/.test(t)) && [...r.U.readDodge].length === 14;
      record('V7', size, okNew && okOld && words && !errs(page).length, `帶 {v7:true}：(1) 提示沒指顏色、你剋中「${g1.l1}」不加「${RR}」；(2) 明指照實「${g2.l1}」／「${g2.l3}」；(3) readHonest「${g3.l3}」、看穿 ${g3.n} 次；(4) read＋明指唬人「${g4.l1}」／「${g4.l3}」＝readWhy ${g4.l3 === r.U.readWhy}、看穿 ${g4.n} 次；` +
        `(5) read＋不露「${g5.l1}」／「${g5.l3}」＝readDodge ${g5.l3 === r.U.readDodge}（${[...r.U.readDodge].length} 字）、看穿 ${g5.n} 次；(6) 半指也算有線索 ${g6.l1.startsWith(RR)}；(7) 他讀到你、(8) 看穿但剋不動＝跟舊算法一樣 ${g7.asOld && g8.asOld}；ui 給不給都一樣 ${r.rows.every(x => x.same2)}。` +
        `不帶 o：(1)(5) 照舊加「${RR}」${g1.b1.startsWith(RR) && g5.b1.startsWith(RR)}、(4)(5) 沒有新句 ${g4.b3 === '' && g5.b3 === ''}、沒有 caught 鍵 ${r.rows.every(x => !x.bKey)}；` +
        (r.hasOld ? `八組整個回傳值跟 origin/main 的 duel.js 逐字相同 ${r.rows.every(x => x.vsOld === true)}` : `（origin/main 的 duel.js 讀不到${r.oldErr ? '：' + r.oldErr : ''}，逐字比略過）`) + `；${errTxt(page)}`);
    } catch (e) { record('V7', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V8 大場面的章
  if (want('V8')) {
    const out = [], oks = [];
    const feedCl = { n: 2, pAttr: 'c', eAttr: 'h', pStar: 5, eStar: 5, kind: 'counter', toE: 6, toP: 0, why: 'read', bluff: true, hint: { attr: 'o', line: 'x', kind: 'none', not: null }, notes: [] };
    // ---- (a) 真的一手「他唬人、你看穿」→ (b) 最擠的字直接餵 → (c) 翻盤那一手 → (d) 收尾那一手
    {
      const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
      try {
        const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40 } });
        await waitTip(page);
        const U = await C(page, () => window.DipLabContent.v7.ui), DT = await C(page, () => window.DipLabContent.duelText);
        const p1 = await rigCounter(page, { kind: 'one' });
        const f1 = await throwBig(page, { i: p1.i, attr: p1.X });
        const a = await callLook(page);
        await sleep(3000);
        const a3 = await callLook(page);
        await tapGo(page);
        const aGone = await callLook(page);
        const okA = ok && !!p1 && a.cl.kind === 'counter' && a.cl.bluff && a.ct.saw && bigOk(a, U.bigSaw) && f1.first && f1.first.big === 1 && a.waiting && a.l4 && a.sr === U.bigSaw && a3.waiting && bigOk(a3, U.bigSaw) && J(a3.big) === J(a.big) && aGone.n === 0 && aGone.phase === 'choose' && aGone.vn === 2 && J(a.bigLog) === J(['big:' + U.bigSaw]);
        oks.push(okA);
        out.push(`(a) 第 1 手他唬人你看穿（他出第 ${p1 && p1.j} 張的${ZH[p1 && p1.Y]}、你出${ZH[p1 && p1.X]}；${a.cl.kind}、唬人 ${a.cl.bluff}）「${a.l1}」：章 ${bigTxt(a)}；結果框亮的那一格章就在 ${!!(f1.first && f1.first.big === 1)}；停住等點 ${a.waiting}、過 3 秒還在 ${bigOk(a3, U.bigSaw)}、仍等點 ${a3.waiting}；讀屏字接「${a.sr}」；點一下 → 第 ${aGone.vn} 手選牌、章 ${aGone.n} 顆`);
        // (b) 最擠的字：「打穿王牌」＋14 個字的第三行（第 2 手：上一手小列在、盤面最小）
        const feed = async o => { const ct = await C(page, ([cl, o]) => { const t = window.DipLabDuel.api()._callout(cl, o); return { l3: t.l3 }; }, [feedCl, o]); await sleep(700); const m = await callLook(page); await C(page, () => { window.DipLabDuel.api()._callout(null); }); await sleep(400); return Object.assign(m, { l3fed: ct.l3 }); };
        const b1 = await feed({ wait: true, big: U.bigAce }), b2 = await feed({ big: U.bigAce }), b3 = await callLook(page);
        const okB = [b1, b2].every(m => bigOk(m, U.bigAce) && [...m.l3fed].length === 14 && m.l3 === U.readDodge) && b1.l4 && !b2.l4 && b3.n === 0;
        oks.push(okB);
        out.push(`(b) 直接餵「${U.bigAce}」＋第三行「${b1.l3fed}」（${[...b1.l3fed].length} 字）：有「點一下繼續」那一行 ${bigTxt(b1)}；沒有那一行 ${bigTxt(b2)}；收掉後章 ${b3.n} 顆`);
        // (c) 翻盤：你落後（20/40 對 10/19）→ 這一手剋中之後領先；同一手也是看穿＝只蓋「翻盤」一顆
        const p2 = await rigCounter(page, { kind: 'one', pHp: 20, eHp: 10 });
        const f2 = await throwBig(page, { i: p2.i, attr: p2.X });
        const c = await callLook(page);
        await tapGo(page);
        const okC = !!p2 && c.cl.kind === 'counter' && c.ct.saw && c.cl.toE > 0 && c.cl.toP === 0 && bigOk(c, U.bigTurn) && f2.first && f2.first.big === 1 && c.bigLog.length === b3.bigLog.length + 1 && c.bigLog[c.bigLog.length - 1] === 'big:' + U.bigTurn;
        oks.push(okC);
        out.push(`(c) 第 2 手落後變領先（你 20/40、他 10/19，剋中扣他 ${c.cl.toE}）而且也是看穿 ${c.ct.saw}：只蓋一顆 ${bigTxt(c)}`);
        // (d) 收尾那一手（他剩 1、你看穿而且剋中）：不蓋小章，收尾的大章照舊
        const p3 = await rigCounter(page, { kind: 'one', eHp: 1 });
        C(page, a => { window.DipLabDuel.api().play(a); }, { i: p3.i, attr: p3.X }).catch(() => {});
        let seenBig = 0;
        for (let k = 0; k < 60; k++) { const x = await C(page, () => ({ big: document.querySelectorAll('.dl-t .v7big').length, end: !!window.DipLabDuel.debug().endTx, wait: window.DipLabDuel.api().waiting() })); seenBig = Math.max(seenBig, x.big); if (x.end) break; if (x.wait) { await sleep(600); await tapGo(page); } else await sleep(150); }
        await sleep(500);
        const d = await callLook(page);
        const okD = !!p3 && d.cl.kind === 'counter' && d.ct.saw && d.ct.big === '' && seenBig === 0 && d.n === 0 && J(d.bigLog) === J(c.bigLog) && d.endTx && d.endTx.title === DT.koWin;
        oks.push(okD && !errs(page).length);
        out.push(`(d) 第 3 手把他打到 0（${d.cl.kind}、看穿 ${d.ct.saw}）：小章 ${seenBig} 顆、紀錄沒多 ${J(d.bigLog) === J(c.bigLog)}、收尾大章「${d.endTx && d.endTx.title}」＝koWin ${!!(d.endTx && d.endTx.title === DT.koWin)}；${errTxt(page)}`);
      } catch (e) { oks.push(false); out.push('(a–d) exception ' + e.message); }
      await ctx.close();
    }
    // ---- (e) 打穿王牌（真的一手：他照實丟王牌、你剋中）→ (f) v7 的場不送 tip_hit
    {
      const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
      try {
        const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40, relics: ['boost_c'] }, seen: { tip_hit: false } });
        await waitTip(page);
        const U = await C(page, () => window.DipLabContent.v7.ui);
        const pl = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), CO = { c: 'o', o: 'h', h: 'c' }, X = CO[d.plan.attr];
          const a = E.legalActions(d).filter(x => !x.ace && !x.apex && x.attr === X).sort((x, y) => d.p.hand[y.i][X] - d.p.hand[x.i][X])[0]; return { why: d.plan.why, attr: d.plan.attr, hint: d.plan.hint.attr, hk: d.plan.hint.kind, i: a.i, X }; });
        const f = await throwBig(page, { i: pl.i, attr: pl.X });
        const e = await callLook(page);
        await tapGo(page);
        const okE = ok && pl.why === 'ace' && e.cl.eAce && e.cl.kind === 'counter' && !e.ct.saw && !e.ct.caught && bigOk(e, U.bigAce) && f.first && f.first.big === 1;
        oks.push(okE);
        out.push(`(e) 第 1 手他照實丟名盤（${ZH[pl.attr]}，提示${ZH[pl.hint]}）、你出${ZH[pl.X]}剋中（${e.cl.kind}、eAce ${e.cl.eAce}、扣他 ${e.cl.toE}）：章 ${bigTxt(e)}`);
        // (f) 被唬到多扣那句小字硬塞進來（v7 的場本來是 0）：他唬人而且剋中你 → 小字在、對決不送 tip_hit
        const pf = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), CO = { c: 'o', o: 'h', h: 'c' };
          d.e.hit = 2; d.plan.hint.kind = 'one'; d.plan.hint.not = null; d.p.hp = 40;
          const hintA = d.plan.hint.attr, acts = E.legalActions(d).filter(a => !a.ace && !a.apex); let best = null;
          d.e.hand.forEach((c, j) => { if (!c || Math.max(c.c, c.o, c.h) >= 7) return; for (const a of acts) { const Y = CO[a.attr]; if (Y === hintA) continue; const gap = c[Y] - d.p.hand[a.i][a.attr]; if (!best || gap > best.gap) best = { j, Y, i: a.i, X: a.attr, gap }; } });
          window.__lab.duelLab.setNext({ i: best.j, attr: best.Y }); window.DipLabDuel.api().rerender(); return best; });
        await throwBig(page, { i: pf.i, attr: pf.X });
        const g = await callLook(page), tip = await C(page, () => { const b = document.querySelector('#tutTip .tut-tip'); return b && !b.hidden ? b.getAttribute('data-tip') : null; });
        const okF = g.cl.kind === 'countered' && g.cl.notes.includes('feint') && !g.hintLog.includes('hint:tip_hit') && tip !== 'tip_hit' && g.n === 0;
        oks.push(okF && !errs(page).length);
        out.push(`(f) v7 的場第 2 手被唬到（${g.cl.kind}、小字 ${J(g.cl.notes)}，feint 是測試硬塞的）：對決送出的提示 ${J(g.hintLog)} 沒有 tip_hit ${!g.hintLog.includes('hint:tip_hit')}、這一手也沒有章 ${g.n === 0}；${errTxt(page)}`);
      } catch (e) { oks.push(false); out.push('(e–f) exception ' + e.message); }
      await ctx.close();
    }
    // ---- (g) 對照：舊規則的場同樣的一手照舊送 tip_hit、沒有章
    {
      const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
      try {
        await toDuel(page, { q: Q('&v7=0'), seed: { v7: '0', autoNext: false, hp: 40, maxHp: 40 }, seen: { tip_hit: false } });
        await waitTip(page);
        const pf = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), CO = { c: 'o', o: 'h', h: 'c' };
          d.e.hit = 2; d.plan.hint.kind = 'one'; d.plan.hint.not = null;
          const hintA = d.plan.hint.attr, acts = E.legalActions(d).filter(a => !a.ace && !a.apex); let best = null;
          d.e.hand.forEach((c, j) => { if (!c || Math.max(c.c, c.o, c.h) >= 7) return; for (const a of acts) { const Y = CO[a.attr]; if (Y === hintA) continue; const gap = c[Y] - d.p.hand[a.i][a.attr]; if (!best || gap > best.gap) best = { j, Y, i: a.i, X: a.attr, gap }; } });
          window.__lab.duelLab.setNext({ i: best.j, attr: best.Y }); window.DipLabDuel.api().rerender(); return best; });
        await throwBig(page, { i: pf.i, attr: pf.X });
        const g = await callLook(page), cls = await v7Classes(page);
        const okG = g.cl.kind === 'countered' && g.cl.notes.includes('feint') && g.hintLog.includes('hint:tip_hit') && g.n === 0 && !cls.length && !('caught' in (await C(page, () => window.DipLabDuel.debug().hands.slice(-1)[0].ct)));
        oks.push(okG && !errs(page).length);
        out.push(`(g) 對照，舊規則的場同樣被唬到（小字 ${J(g.cl.notes)}）：照舊送 ${J(g.hintLog.filter(x => /tip_hit/.test(x)))}、沒有章 ${g.n === 0}、整頁沒有 v7 開頭的 class ${!cls.length}；${errTxt(page)}`);
      } catch (e) { oks.push(false); out.push('(g) exception ' + e.message); }
      await ctx.close();
    }
    // ---- (h) 六手打完比聲望條贏的那一場：收尾大章的標題照舊（RULINGS 18：不改）
    {
      const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
      try {
        await toDuel(page, { seed: { hp: 40, maxHp: 40 } });
        const DT = await C(page, () => window.DipLabContent.duelText);
        // 打完對決馬上會收掉（加速檔）：收尾大章一出來就先記下來
        await C(page, () => { window.__end = null; const t = setInterval(() => { const D = window.DipLabDuel, g = D && D.debug && D.debug(); if (!g || !g.endTx || !D.api()) return; const v = D.api().view() || {};
          window.__end = { endTx: g.endTx, n: v.n, over: v.over || null, big: document.querySelectorAll('.dl-t .v7big').length }; clearInterval(t); }, 25); });
        for (let k = 0; k < 6; k++) {
          await C(page, k => { const d = window.__lab.rawDuel(); d.p.hp = d.p.max; d.e.max = 300; d.e.hp = k === 5 ? 150 : 300; window.DipLabDuel.api().rerender(); }, k);
          const act = await anyAct(page);
          if (k < 5) await playHand(page, act); else C(page, a => { window.DipLabDuel.api().play(a); }, act).catch(() => {});
        }
        await page.waitForFunction(() => !!window.__end, null, { timeout: 20000 }).catch(() => {});
        const x = (await C(page, () => window.__end)) || {};
        const okH = !!x.endTx && x.over && x.over.by === 'rounds' && x.over.win === true && x.endTx.title === DT.roundsOut && x.endTx.title !== DT.koWin && !x.big;
        oks.push(okH && !errs(page).length);
        out.push(`(h) 六手打完比聲望條贏（${J(x.over)}）：大章標題「${x.endTx && x.endTx.title}」＝現行的 roundsOut ${!!(x.endTx && x.endTx.title === DT.roundsOut)}（RULINGS 18：不改）、副標「${x.endTx && x.endTx.sub}」、沒有小章 ${!x.big}；${errTxt(page)}`);
      } catch (e) { oks.push(false); out.push('(h) exception ' + e.message); }
      await ctx.close();
    }
    record('V8', size, oks.length === 8 && oks.every(Boolean), out.join('\n      ／') + (oks.every(Boolean) ? '' : `\n      小項 ${J(oks)}`));
  }

  // ---------------------------------------------------------------- V9 結果框放得下（三句補充句＋翻面＋新句）
  // ---------------------------------------------------------------- V9b 結果框：上一手留下 .v7x／.v7x1，這一手的補充句照樣量得到「放不下」（獨立驗證補）
  if (want('V9b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 30, maxHp: 40 } });
      await waitTip(page);
      await throwHold(page, await anyAct(page)); await tapGo(page); await waitTip(page);          // 到第 2 手：上一手小列在、盤面最小
      const NOTES = ['內圈刻字：+1 星', '品味：多扣 2', '他的底氣：少扣 2', '名盤：回 2 聲望'];   // 藏家場真的打出來過的四句（整趟自動走第 5 位）
      const base = { n: 2, pAttr: 'h', eAttr: 'o', pStar: 4, eStar: 4, kind: 'counter', toE: 4, toP: 0, why: 'honest', bluff: false, hint: { attr: 'o', line: 'x', kind: 'one', not: null } };
      const look = () => C(page, () => { const c = document.querySelector('.dl .callout'), l2 = c.querySelector('.l2'), R = e => e.getBoundingClientRect(), cb = R(c), tb = R(document.querySelector('.dl .dl-t'));
        const shown = e => e.offsetParent !== null && getComputedStyle(e).display !== 'none';
        const ns = [...c.querySelectorAll('.l2 .nt .ns')].filter(shown).map(e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return { t: e.textContent, l: Math.round(r.left * 10) / 10, r: Math.round(r.right * 10) / 10, b: Math.round(r.bottom * 10) / 10 }; });
        return { cls: c.className, l2: l2.className, ns, box: [Math.round(cb.left * 10) / 10, Math.round(cb.right * 10) / 10, Math.round(cb.bottom * 10) / 10], tableB: Math.round(tb.bottom * 10) / 10,
          out: ns.filter(x => x.r > cb.right - 1 || x.l < cb.left + 1).map(x => x.t), dots: getComputedStyle(c.querySelector('.l2 .nt')).textOverflow === 'ellipsis' }; });
      const feed = async (stale, notes) => {
        await C(page, () => { window.DipLabDuel.api()._callout(null); }); await sleep(350);
        await C(page, ([cl, st]) => { const c = document.querySelector('.dl .callout'); c.classList.remove('v7x', 'v7x1'); if (st) c.classList.add(st); window.DipLabDuel.api()._callout(cl, { wait: true }); }, [Object.assign({}, base, { notes }), stale]);
        await sleep(700); return look();
      };
      const clean = await feed('', NOTES), afterX = await feed('v7x', NOTES), afterX1 = await feed('v7x1', NOTES), one = await feed('v7x', NOTES.slice(0, 1));
      await C(page, () => { window.DipLabDuel.api()._callout(null); });
      // 四句：一定要另起一行（.l2.wrap）；照規矩收（折行／.v7x1 省略號／.v7x 整行收掉）之後，看得到的每一句都在框裡，或那一行是省略號收尾；上一手留什麼 class 都跟乾淨的時候一樣
      const good = m => /\bwrap\b/.test(m.l2) && (m.out.length === 0 || (/\bv7x1\b/.test(m.cls) && m.dots));
      const same = (a, b) => a.cls.replace(/\s+/g, ' ') === b.cls.replace(/\s+/g, ' ') && a.l2 === b.l2 && J(a.ns) === J(b.ns) && J(a.box) === J(b.box);
      const okAll = ok && good(clean) && good(afterX) && good(afterX1) && same(clean, afterX) && same(clean, afterX1) && one.out.length === 0 && one.ns.length === 1;
      record('V9b', size, okAll && !errs(page).length,
        `第 2 手餵四句補充句（${NOTES.join('・')}）：乾淨的框「${clean.cls}」.l2「${clean.l2}」、看得到 ${clean.ns.length} 句、跑出框 ${J(clean.out)}；` +
        `上一手留著 .v7x：「${afterX.cls}」.l2「${afterX.l2}」、看得到 ${afterX.ns.length} 句、跑出框 ${J(afterX.out)}、跟乾淨的一樣 ${same(clean, afterX)}；留著 .v7x1：.l2「${afterX1.l2}」、跑出框 ${J(afterX1.out)}、一樣 ${same(clean, afterX1)}；` +
        `留著 .v7x 餵一句：看得到 ${one.ns.length} 句、跑出框 ${J(one.out)}；框 x ${clean.box[0]}–${clean.box[1]}、下緣 ${clean.box[2]}（牌桌下緣 ${clean.tableB}）；${errTxt(page)}`);
    } catch (e) { record('V9b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V9c 結果框：收掉也不會變矮的補充句不收（獨立驗證補）
  if (want('V9c')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 30, maxHp: 40 } });
      await waitTip(page);
      await throwHold(page, await anyAct(page)); await tapGo(page); await waitTip(page);          // 到第 2 手：上一手小列在、盤面最小
      // 真的打出來過的一手（375×548 第 4 位第 4 手）：你出冷門 1 星、他出經典 5 星，「剋不動」那一句折成三行；補充句只有一句，跟數字同一行
      const cl = { n: 2, pAttr: 'o', eAttr: 'c', pStar: 1, eStar: 5, kind: 'mirrorLose', toE: 0, toP: 6, blocked: 'gap', by: 'p', why: 'honest', bluff: false, rel: 'third', hint: { attr: 'c', line: 'x', kind: 'half', not: 'h' }, notes: [{ stat: 'eAtk', n: 2, text: '他的品味：多扣 2' }] };
      await C(page, () => { window.DipLabDuel.api()._callout(null); }); await sleep(350);
      const ct = await C(page, c => window.DipLabDuel.api()._callout(c, { wait: true }), cl);
      await sleep(700);
      const m = await C(page, () => { const c = document.querySelector('.dl .callout'), R = e => e.getBoundingClientRect(), cb = R(c), tb = R(document.querySelector('.dl .dl-t'));
        const ns = [...c.querySelectorAll('.l2 .nt .ns')].filter(e => e.offsetParent !== null && getComputedStyle(e).display !== 'none').map(e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return { t: e.textContent, in: r.left >= cb.left - 0.5 && r.right <= cb.right + 0.5 && r.top >= cb.top - 0.5 && r.bottom <= cb.bottom + 0.5 }; });
        const cls = c.className, had = ['v7x', 'v7x1'].filter(x => c.classList.contains(x)), h = c.offsetHeight;
        had.forEach(x => c.classList.remove(x)); const hOpen = c.offsetHeight; c.classList.add('v7x'); const hShut = c.offsetHeight; c.classList.remove('v7x'); had.forEach(x => c.classList.add(x));
        return { cls, l2: c.querySelector('.l2').className, ns, h, hOpen, hShut, over: Math.round((cb.bottom - tb.bottom) * 10) / 10 }; });
      await C(page, () => { window.DipLabDuel.api()._callout(null); });
      // 這一手收掉補充句並不會變矮（hShut＝hOpen）：不能掛 .v7x，補充句要看得到、在框裡。通則：掛著 .v7x 就一定要比不收矮
      const x = /(^|\s)v7x(\s|$)/.test(m.cls);
      const good = ok && ct && ct.notes.length === 1 && m.hShut >= m.hOpen - 0.5 && !x && m.ns.length === 1 && m.ns[0].t.includes('他的品味：多扣 2') && m.ns[0].in && (!x || m.h < m.hOpen - 0.5);
      record('V9c', size, good && !errs(page).length,
        `第 2 手餵「${ct && ct.l1}／${ct && ct.l2}／${ct && ct.l3}」＋一句補充句：框「${m.cls}」.l2「${m.l2}」高 ${m.h}（不收 ${m.hOpen}、整行收掉 ${m.hShut}：收了沒有變矮 ${m.hShut >= m.hOpen - 0.5}）、超出牌桌 ${m.over}px；` +
        `沒有掛 .v7x ${!x}、補充句看得到 ${J(m.ns.map(n => n.t))}、在框裡 ${m.ns.every(n => n.in)}；${errTxt(page)}`);
    } catch (e) { record('V9c', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  if (want('V9')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 30, maxHp: 40, relics: ['boost_c'] } });
      await waitTip(page);
      const U = await C(page, () => window.DipLabContent.v7.ui);
      // 第 1 手：先發動王牌（之後才等得到翻面），隨便出一張
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; window.DipLabDuel.api().rerender(); window.DipLabDuel.api().apex(true); });
      await sleep(450);
      const fired = await C(page, () => window.DipLabDuel.api().fireApex());
      await sleep(500);
      await throwHold(page, await anyAct(page));
      await tapGo(page);
      // 第 2 手：他想抓你上一手（why read）、提示不露、出硬蕊；你出經典剋中（重量盤 +1 星、品味多扣、他的底氣少扣）→ 翻面成立
      const p2 = await rigCounter(page, { why: 'read', kind: 'none', Y: 'h', eDef: 1 });
      await throwBig(page, { i: p2.i, attr: p2.X });
      const m = await callLook(page);
      const shot = process.env.V7_SHOT ? await page.screenshot({ path: `${process.env.V7_SHOT}/v9-${size}.png` }).then(() => true, () => false) : false;
      await tapGo(page);
      // 本場紀錄裡那一手：補充句是全文
      const rc = await C(page, n => { const D = window.DipLabDuel; D.recap('hand', n); const el = document.querySelector('.dl .dl-rc'); const li = el ? [...el.querySelectorAll('.rc-res .nts li')].map(x => x.textContent) : null, cut = el ? [...el.querySelectorAll('.rc-res .nts li')].some(x => x.scrollWidth > x.clientWidth + 1) : null, v3 = el ? (el.querySelector('.rc-res .v3') || {}).textContent || '' : ''; const row = D.api().recapRows().find(r => r.n === n); D.recap(false); return { li, cut, v3, row: row && row.ct ? row.ct.notes : null }; }, m.cl ? m.cl.n : 2);
      const real = ok && fired && !!p2 && m.cl.kind === 'counter' && m.cl.why === 'read' && m.cl.hk === 'none' && J(m.cl.notes) === J(['boost_c', 'atk', 'eDef']) && m.ct.notes.length === 4 && !!m.ct.encLine && m.ct.l3 === U.readDodge && m.ct.caught;
      const fits = m.over <= 4 && m.youGap >= 0 && !!m.enc && m.enc.in && m.enc.tx === m.ct.encLine && m.l3 === U.readDodge && m.l3in && m.l4 && m.waiting && !m.x;
      const small = h <= 548;
      const line = small
        ? m.x1 && m.nt && m.nt.shown === 3 && m.nt.tops.length === 1 && m.nt.lineH <= 13 && m.nt.in && m.nt.cut && m.nt.first != null && m.nt.first >= 0
        : !m.x1 && m.nt && m.nt.shown === 3 && m.nt.in && !m.nt.cut;
      const full = rc.li && J(rc.li) === J(m.ct.notes) && rc.cut === false && J(rc.row) === J(m.ct.notes) && rc.v3 === U.readDodge;
      record('V9', size, real && fits && line && full && bigOk(m, U.bigSaw) && !errs(page).length, `第 2 手真的打出三句補充句＋翻面＋新句（${J(m.cl.notes)}、「${m.ct.encLine}」、「${m.ct.l3}」）：結果框「${m.cls}」${J(m.box)}、超出牌桌 ${m.over}px（≤4）、離「你」那一列 ${m.youGap}px；` +
        (small ? `壓成一行 .v7x1 ${m.x1}（沒有整行收 ${!m.x}）：補充句三句同一行 ${m.nt && m.nt.tops.length === 1}、行高 ${m.nt && m.nt.lineH}px（≤13）、尾端省略 ${m.nt && m.nt.cut}、在框裡 ${m.nt && m.nt.in}` : `不需要壓（沒有 .v7x1 ${!m.x1}、.v7x ${!m.x}）：補充句三句都在、沒被切 ${m.nt && !m.nt.cut}`) +
        `；翻面金字「${m.enc && m.enc.tx}」與第三行都在框裡 ${!!(m.enc && m.enc.in && m.l3in)}；章 ${bigTxt(m)}；紀錄第 ${m.cl.n} 手的補充句 ${J(rc.li)}＝全文 ${!!full}、第三行「${rc.v3}」；${errTxt(page)}`);
    } catch (e) { record('V9', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ================================================================ 第三段：來客畫面與包包（PLAN §1-h、§1-i、§1-j（c）；BUILD「第三段」）
  // ---------------------------------------------------------------- V13 來客畫面（第 6 位＝第 2 輪第一位，要挑上場）
  if (want('V13')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      await start(page, { seed: { pos: 6 } });
      const m = await nightLook(page);
      const U = await C(page, () => window.DipLabContent.v7.ui);
      const noPanel = !m.sheets.some(s => /lineup/.test(s));
      const tags = m.nc.length === 5 && m.nc.every((n, k) => n.m && n.m.tx === '主打' + ZH[m.mains[k]] && n.m.fs >= 11 && n.m.bg === m.cols[m.mains[k]] && n.m.fg === 'rgb(255, 255, 255)' && !n.dt && n.aria.includes('主打' + ZH[m.mains[k]]) && n.m.box.x >= n.box.x - 0.5 && n.m.box.r <= n.box.r + 0.5);
      const rowOk = !!m.row && /\bv7\b/.test(m.row.cls) && m.row.a === 'luSwap' && m.row.lk === U.luRow && m.row.lkFs >= 11 && m.row.minis === 5 && J(m.row.ids) === J(m.policy) && m.row.aria.startsWith(U.luRow + '：') && m.row.aria.endsWith(U.luSwapAria) && m.row.own && m.row.box.h >= 44 && m.row.box.r <= m.vw + 0.5;
      const swOk = !!m.sw && m.sw.tx === U.luSwap && !/lk0/.test(m.sw.cls) && m.sw.fs >= 11 && m.sw.box.r <= m.row.box.r + 0.5 && m.sw.box.y >= m.row.box.y - 0.5 && m.sw.box.b <= m.row.box.b + 0.5;
      const fit = !!m.go && !!m.bar && m.go.h >= 44 && m.go.b <= m.bar.y + 0.05 && m.bar.b <= m.vh + 0.05 && m.goOwn && m.row.box.b <= m.go.y + 0.05 && m.scroll.over <= 1 && m.scroll.app <= 1;
      const two = m.nc.filter(n => n.nmH > n.nmLH * 1.5).length;
      const noCt = !m.ct && !/v7new/.test(m.barCls);
      // 老闆那一句：沒看過上場面板的人（seen.lineup 沒記）第一次看到這一列時說；不跳面板
      //   v8.2 S3（dev/v8/build/MAIN.md 第三輪；NOTES-U6）：一位只講一則「第一次」的話，盲選／委託排在上場前（有盲選的那位先講盲選）；
      //   這一項量的是上場那句，所以盲選、委託先記成看過（順延本身 e2e-v8 U30／U34 量）。v8 關時這兩個 seen 沒人讀
      await start(page, { q: Q(''), seed: { pos: 6 }, seen: { lineup: false, v8blind: true, v8ask: true }, fastWait: 200 });   // 不加速：泡泡照真的停 4.2 秒
      const first = await C(page, () => window.DipLabContent.lineup.ui.first || null);
      const sayNow = () => C(page, () => [...document.querySelectorAll('.ds-say, .lb-toast:not(.out)')].map(e => (e.textContent || '').trim()).filter(Boolean));
      let said = null;
      for (let k = 0; k < 40 && !said; k++) { const b = await sayNow(); if (b.some(t => t.includes(first))) said = b; else await sleep(120); }
      await sleep(1800);                                  // 講到一半不被別句（今天幫你留了一張…、客人的開場白）蓋掉
      const still = (await sayNow()).some(t => t.includes(first));
      const m2 = await nightLook(page);
      const seenNow = await C(page, () => JSON.parse(localStorage.getItem('dipGameLab_v1')).seen.lineup === true);
      const firstOk = !m2.sheets.some(s => /lineup/.test(s)) && seenNow && !!first && !!said && still;
      record('V13', size, noPanel && tags && rowOk && swOk && fit && noCt && firstOk && !errs(page).length,
        `第 ${m.pos} 位（第 ${m.round} 輪第 ${m.idx + 1} 位、要挑上場 ${m.due}）：沒有自己跳上場面板 ${noPanel}；主打籤 ${J(m.nc.map(n => n.m && n.m.tx))}＝「主打」＋roundGuests 的 main ${tags}（字級 ${m.nc[0].m && m.nc[0].m.fs}px、底色＝屬性色、白字、舊的色點沒有）；` +
        `上場列「${m.row && m.row.lk}」${J(m.row && [m.row.box.x, m.row.box.y, m.row.box.w, m.row.box.h])}、小封面 ${m.row && m.row.minis} 張＝E.lineupPolicy 的五張 ${m.row && J(m.row.ids) === J(m.policy)}、「${m.sw && m.sw.tx}」${J(m.sw && [m.sw.box.x, m.sw.box.y, m.sw.box.w, m.sw.box.h])}、讀屏「${m.row && m.row.aria.slice(-8)}」${rowOk && swOk}；` +
        `一格 ${m.nc[0].box.w}×${m.nc[0].box.h}（名字折成兩行的 ${two} 位）；「下一位」${J([m.go.x, m.go.y, m.go.w, m.go.h])} 下緣 ${m.go.b} ≤ 底欄上緣 ${m.bar.y}（餘 ${Math.round((m.bar.y - m.go.b) * 10) / 10}px）、底欄下緣 ${m.bar.b} ≤ 視窗 ${m.vh} ${fit}；這一位沒有「櫃檯到貨」${noCt}；` +
        `沒看過上場面板的人：老闆說「${said ? said.join(' / ').slice(0, 40) : '（沒說）'}」、1.8 秒後還在（沒被別句蓋掉）${still}、不跳面板、記成看過 ${firstOk}；${errTxt(page)}`);
    } catch (e) { record('V13', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V13b 換與不換
  if (want('V13b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      await start(page, { seed: { pos: 6 } });
      const m0 = await nightLook(page);
      await tapAt(page, '.lb-lurow.v7');
      const opened = await page.waitForSelector('#panel > .lb-sheet.lineup [data-a=luGo]', { timeout: 5000 }).then(() => true, () => false);
      await sleep(500);
      const p = await C(page, () => { const s = document.querySelector('.lb-sheet.lineup'), g = [...s.querySelectorAll('.lu-gs .lu-g')];
        return { g: g.length, m: g.map(e => { const x = e.querySelector('.v7m'); return x ? { tx: x.textContent, fs: parseFloat(getComputedStyle(x).fontSize), bg: getComputedStyle(x).backgroundColor } : null; }), dt: s.querySelectorAll('.lu-gs .dt').length, aria: g.map(e => e.getAttribute('aria-label')),
          slots: [...s.querySelectorAll('.lu-slot:not(.bn)')].length, off: [...s.querySelectorAll('.lu-bag .lu-bt:not(.on):not(.onb)')].map(e => e.dataset.id) }; });
      const left = m0.done.filter(d => !d).length;
      const topOk = opened && p.g === left && p.m.every((x, k) => x && x.tx === ZH[m0.mains.filter((_, i) => !m0.done[i])[k]] && x.fs >= 11 && x.bg === m0.cols[m0.mains.filter((_, i) => !m0.done[i])[k]]) && p.dt === 0 && p.aria.every(a => /主打：/.test(a) && !/常出/.test(a));
      // 換一張（點包包裡一張沒上場的）→ 就這五張
      const pick = p.off[0];
      if (pick) { await tapAt(page, `.lb-sheet.lineup .lu-bt[data-id="${pick}"]`); await sleep(350); }
      await tapReady(page, '#panel > .lb-sheet.lineup [data-a=luGo]');
      await page.waitForFunction(() => !document.querySelector('#panel > .lb-sheet.lineup'), null, { timeout: 5000 }).catch(() => {});
      await sleep(600);
      const m1 = await nightLook(page);
      const swapped = !!pick && !m1.sheets.some(s => /lineup/.test(s)) && !m1.due && Array.isArray(m1.lineup) && m1.lineup.includes(pick) && J(m1.lineup) !== J(m0.policy) && m1.lineup.filter(id => !m0.policy.includes(id)).length === 1 &&
        J(m1.row.ids) === J(m1.lineup) && m1.row.a === 'lineup' && !!m1.sw && /lk0/.test(m1.sw.cls) && m1.sw.tx === '已定';
      // 重種一次：不開面板、直接按「下一位」
      await start(page, { seed: { pos: 6 } });
      const m2 = await nightLook(page);
      await C(page, () => { window.__luSeen = 0; new MutationObserver(() => { if (document.querySelector('.lb-sheet.lineup')) window.__luSeen++; }).observe(document.getElementById('app') || document.body, { childList: true, subtree: true }); });
      await tapReady(page, '.lb-night [data-a=go]');
      const dOk = await duelReady(page, 30000); await sleep(400);
      const d = await C(page, () => { const r = window.__lab.run, v = window.DipLabDuel.api().view(); return { lineup: r.lineup, due: !!r.lineupDue, luSeen: window.__luSeen, hand: v.hand.filter(Boolean).map(c => c.id), toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent) }; });
      const direct = dOk && m2.due && J(d.lineup) === J(m2.policy) && !d.due && d.luSeen === 0 && d.hand.every(id => d.lineup.includes(id));
      record('V13b', size, topOk && swapped && direct && !errs(page).length,
        `點上場列 → 上場面板開 ${opened}；頂排主打籤 ${J(p.m.map(x => x && x.tx))}＝還沒打的 ${left} 位（全名、不寫「主打」、字級 ${p.m[0] && p.m[0].fs}px、沒有舊色點 ${p.dt === 0}、讀屏用「主打：」）${topOk}；` +
        `換一張（${pick}）→ 就這五張：面板關、列上＝run.lineup ${m1.row && J(m1.row.ids) === J(m1.lineup)}、跟預設差一張 ${Array.isArray(m1.lineup) && m1.lineup.filter(id => !m0.policy.includes(id)).length === 1}、右端「${m1.sw && m1.sw.tx}」${swapped}；` +
        `重種、不開面板直接「下一位」→ 進對決 ${dOk}、run.lineup＝先前 E.lineupPolicy 的五張 ${J(d.lineup) === J(m2.policy)}、上場面板出現 ${d.luSeen} 次、手牌都在上場五張裡 ${d.hand.every(id => (d.lineup || []).includes(id))} ${direct}；${errTxt(page)}`);
    } catch (e) { record('V13b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V13c 櫃檯到貨（裁定 33）；V13e 一輪中途「已定」（同一趟：第 6 位打完到第 7 位）
  if (want('V13c') || want('V13e')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const U = await (async () => { await start(page, { seed: { pos: 1, hp: 14, maxHp: 14, atk: 0, def: 0, level: 1 } }); return C(page, () => window.DipLabContent.v7.ui); })();
      const a1 = await nightLook(page);
      await start(page, { seed: { pos: 6, hp: 60, maxHp: 60, atk: 9 } });
      const a6 = await nightLook(page);
      // 真的打完第 6 位（forceWin＝直接結算）→ 戰利品不收 → 第 7 位的來客畫面
      await tapReady(page, '.lb-night [data-a=go]');
      const dOk = await duelReady(page, 30000); await sleep(300);
      await C(page, () => window.__lab.forceWin());
      const lt = await passLoot(page, {});
      await waitScreen(page, 'night', 20000); await sleep(900);
      const a7 = await nightLook(page);
      if (want('V13e')) {
        const same = !!a6.sw && !!a7.sw && Math.abs(a6.sw.box.x - a7.sw.box.x) <= 0.5 && Math.abs(a6.sw.box.y - a7.sw.box.y) <= 0.5 && a6.sw.box.w === a7.sw.box.w && a6.sw.box.h === a7.sw.box.h;
        const lk = dOk && a7.pos === 7 && !a7.due && !!a7.row && a7.row.a === 'lineup' && !!a7.sw && /lk0/.test(a7.sw.cls) && a7.sw.tx === U.luLocked && a7.sw.border === 'dashed' && a7.row.aria.endsWith(U.luLockedAria) && J(a7.row.ids) === J(a7.lineup) && a7.row.lk === U.luRow;
        const n0 = await C(page, () => document.querySelectorAll('.lb-lurow .v7sw').length);
        await tapAt(page, '.lb-lurow.v7'); await sleep(700);
        const op = await C(page, () => ({ bag: !!document.querySelector('.lb-sheet.bag'), lu: !!document.querySelector('.lb-sheet.lineup') }));
        await C(page, () => { const x = document.querySelector('.lb-sheet.bag [data-a=close]'); if (x) x.click(); }); await sleep(400);
        const fit7 = a7.go.b <= a7.bar.y + 0.05 && a7.bar.b <= a7.vh + 0.05;
        record('V13e', size, !!lk && same && n0 === 1 && op.bag && !op.lu && fit7 && !errs(page).length,
          `打完第 6 位到第 ${a7.pos} 位（要挑上場 ${a7.due}）：右端「${a7.sw && a7.sw.tx}」（.lk0、虛線框 ${a7.sw && a7.sw.border}）一顆 ${n0 === 1}、框 ${J(a7.sw && [a7.sw.box.x, a7.sw.box.y, a7.sw.box.w, a7.sw.box.h])} 跟第 6 位的「換」${J(a6.sw && [a6.sw.box.x, a6.sw.box.y, a6.sw.box.w, a6.sw.box.h])} 同一個位置 ${same}；` +
          `列上＝run.lineup ${a7.row && J(a7.row.ids) === J(a7.lineup)}、讀屏結尾「${a7.row && a7.row.aria.slice(-9)}」；點整列 → 開的是包包 ${op.bag}、不是上場面板 ${!op.lu}；「下一位」下緣 ${a7.go.b} ≤ 底欄上緣 ${a7.bar.y}、底欄下緣 ${a7.bar.b} ≤ ${a7.vh} ${fit7}；${errTxt(page)}`);
      }
      if (want('V13c')) {
        const none1 = a1.pos === 1 && !a1.ct, none6 = a6.pos === 6 && !a6.ct;
        // 第 1 位（第 1 輪：沒有上場列、主打籤照有）也放得下
        const fit1 = a1.nc.length === 5 && a1.nc.every(n => n.m && /^主打/.test(n.m.tx)) && !a1.row && a1.go.b <= a1.bar.y + 0.05 && a1.bar.b <= a1.vh + 0.05;
        const c = a7.ct, chip = dOk && a7.pos === 7 && !!c && c.tx === U.counterNew && c.aria === U.counterNewAria && c.box.w >= 40 && c.box.h >= 40 && c.box.x >= 0 && c.box.y >= 0 && c.box.r <= a7.vw + 0.05 && c.box.b <= a7.vh + 0.05 && c.own && c.fs >= 11 && /v7new/.test(a7.barCls) &&
          (!a7.rl || a7.rl.r <= c.box.x + 0.5) && (!a7.bagB || a7.bagB.r <= c.box.x + 0.5);
        await tapAt(page, '.lb-bagline .v7ct');
        const open = await page.waitForFunction(() => window.DipLabEcon.debug().open && document.querySelector('.ec-drawer .ec-row'), null, { timeout: 12000 }).then(() => true, () => false);
        await sleep(450);
        const dr = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent; const rows = [...document.querySelectorAll('.ec-drawer .ec-rows .ec-row')];
          return { want: (r.shop.relics || []).map(id => { const x = E.relicInfo(Ct, id, r.v7); return x.name + '｜' + x.desc; }), got: rows.map(e => e.querySelector('.ec-tx b').firstChild.textContent + '｜' + e.querySelector('.ec-tx small').textContent), ids: rows.map(e => (e.querySelector('[data-r]') || {}).dataset ? e.querySelector('[data-r]').dataset.r : null), shop: (r.shop.relics || []).slice() }; });
        const drawer = open && dr.got.length === dr.shop.length && dr.shop.length >= 1 && J(dr.got) === J(dr.want) && J(dr.ids) === J(dr.shop);
        await jsClick(page, '.ec-drawer [data-a=close]');
        await page.waitForFunction(() => !window.DipLabEcon.isOpen() && !document.querySelector('.ec-drawer'), null, { timeout: 8000 }).catch(() => {});
        await sleep(700);
        const b7 = await nightLook(page);
        const key = await C(page, () => JSON.parse(localStorage.getItem('dipGameLab_v1')).seen.counterAt || null);
        // 回標題重進：這一輪看過了，不再亮
        await openTitle(page, Q('&fast=1')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(700);
        const c7 = await nightLook(page);
        const gone = !b7.ct && !/v7new/.test(b7.barCls) && !!key && !c7.ct;
        // 第 11 位（第 3 輪第一位）：一進來就亮
        await start(page, { seed: { pos: 11, hp: 60, maxHp: 60, atk: 9 } });
        const a11 = await nightLook(page);
        const at11 = a11.pos === 11 && a11.idx === 0 && !!a11.ct && a11.ct.tx === U.counterNew && a11.go.b <= a11.bar.y + 0.05 && a11.bar.b <= a11.vh + 0.05 && a11.ct.box.b <= a11.vh + 0.05;
        record('V13c', size, none1 && fit1 && none6 && chip && drawer && gone && at11 && !errs(page).length,
          `第 1 位沒有 ${none1}（第 1 輪沒有上場列、主打籤五顆、一格 ${a1.nc[0].box.w}×${a1.nc[0].box.h}、「下一位」下緣 ${a1.go.b} ≤ 底欄上緣 ${a1.bar.y} ${fit1}）、第 6 位（第 2 輪第一位）沒有 ${none6}；打完第 6 位到第 7 位 → 「${c && c.tx}」在（讀屏「${c && c.aria}」、框 ${J(c && [c.box.x, c.box.y, c.box.w, c.box.h])} ≥40×40、整個在畫面裡、點得到自己 ${c && c.own}、字級 ${c && c.fs}px、不壓到包包與配件那兩格）${chip}；` +
          `點它 → 櫃檯抽屜開 ${open}、裡面 ${dr.got.length} 件＝run.shop.relics（名字與說明＝E.relicInfo：${J(dr.got.map(s => s.split('｜')[0]))}）${drawer}；關掉回來不在了（seen.counterAt＝${key}）、回標題重進也不亮 ${gone}；第 11 位（第 3 輪第一位）一進來就在 ${at11}；${errTxt(page)}`);
      }
    } catch (e) { for (const n of ['V13c', 'V13e']) if (want(n) && !results.some(r => r.n === n && r.size === size)) record(n, size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V13d v7 的一趟裡去切磋（舊規則、舊畫面；照列上五張送出、不跳上場面板）
  if (want('V13d')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const who = 'akai';
      await start(page, { q: Q('&fast=1&crowd=1'), seed: { pos: 6, hp: 60, maxHp: 60, atk: 9 }, seen: { crowdIntro: true, expertIntro: true, v7backs: false }, fastWait: 2500 });
      const m0 = await nightLook(page);
      await C(page, () => { window.__luSeen = 0; new MutationObserver(() => { if (document.querySelector('.lb-sheet.lineup')) window.__luSeen++; }).observe(document.getElementById('app') || document.body, { childList: true, subtree: true }); });
      await C(page, a => { const c = window.__lab.crowd; c.close(); c.freezeAt([]); c.spawn(a, 'c-elec', { ms: 120000 }); }, who); await sleep(600);
      await C(page, a => window.__lab.crowd.enc(a), who);
      // 等他站在某一格 → 點他 → 邀請面板
      let sheet = false, hot = null;
      for (let k = 0; k < 4 && !sheet; k++) {
        let slot = null; const t0 = Date.now();
        while (Date.now() - t0 < 20000 && !slot) {
          slot = await C(page, a => { const s = window.__lab.crowd.enc(); if (!(s && s.ui && s.ui.phase === 'roam' && s.ui.who === a)) return null; const x = window.__lab.crowd.state().slots.find(x => x.on && x.who === a && !x.hidden && x.phase === 'stay' && !x.walking && x.y >= 150); return x ? x.slot : null; }, who);
          if (!slot) await sleep(150);
        }
        if (!slot) break;
        hot = await tapHot(page, `h => h.id === 'cw-${slot}'`);
        sheet = await page.waitForSelector('.lb-sheet.float.enc', { timeout: 3000 }).then(() => true, () => false);
      }
      await sleep(500);
      const mid = await C(page, () => ({ due: !!window.__lab.run.lineupDue, luSeen: window.__luSeen, lineup: window.__lab.run.lineup }));
      const yes = sheet && await tapReady(page, '.lb-sheet.float.enc [data-a=encYes]');
      const dOk = await duelReady(page, 40000); await sleep(2600);   // 2.6 秒：老闆講色背那句（V16）在有色背的場這時早就出來了；切磋是舊規則＝不該出
      const d = await C(page, () => { const r = window.__lab.run, dl = document.querySelector('.dl'), se = document.querySelector('.dl .slot.e'), v = window.DipLabDuel.api().view();
        return { cls: dl ? dl.className : null, slotE: se ? se.innerText.replace(/\s+/g, ' ').trim() : null, backs: document.querySelectorAll('.dl .v7bk, .dl .v7backs').length, lineup: r.lineup, due: !!r.lineupDue, luSeen: window.__luSeen, enc: !!(r.enc || r.spar || (window.__lab.crowd.enc() || {}).ui), hand: v.hand.filter(Boolean).map(c => c.id), rest: v.rest || null, top: (document.getElementById('top') || {}).innerText || '', say7: document.querySelectorAll('.ds-say.v7s, .v7bk.pt').length, seenB: !!(JSON.parse(localStorage.getItem('dipGameLab_v1')).seen || {}).v7backs }; });
      const v7c = await v7Classes(page);
      const old = dOk && d.cls != null && !/(^|\s)v7r?(\s|$)/.test(d.cls) && !v7c.length && d.say7 === 0 && !d.seenB && /[?？]/.test(d.slotE || '') && /蓋著/.test(d.slotE || '') && d.backs === 0 && !(d.rest && d.rest.length);
      const sent = !!yes && mid.due && mid.luSeen === 0 && d.luSeen === 0 && J(d.lineup) === J(m0.policy) && !d.due;
      record('V13d', size, sheet && old && sent && !errs(page).length,
        `v7 的一趟第 ${m0.pos} 位（要挑上場 ${m0.due}）叫 ${who} 來切磋：點他（${hot && hot.id}）→ 邀請面板 ${sheet}（這時還沒送上場 ${mid.due}、上場面板出現 ${mid.luSeen} 次）；來一盤 → 進對決 ${dOk}：.dl「${d.cls}」沒有 .v7／.v7r、整頁 v7 開頭的 class ${v7c.length} 個、他那格「${(d.slotE || '').slice(0, 12)}」、沒有色背、沒有休息表、老闆不講色背那句（還沒聽過的人；.v7s／金框 ${d.say7} 個、seen.v7backs ${d.seenB}） ${old}；` +
        `上場面板全程出現 ${d.luSeen} 次、run.lineup＝列上那五張（E.lineupPolicy）${J(d.lineup) === J(m0.policy)} ${sent}；${errTxt(page)}`);
    } catch (e) { record('V13d', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V13f 資料卡「主打：」（v7 全關＝照舊「常出：」）
  if (want('V13f')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const card = async () => { await tapAt(page, '.lb-night .nc.cur'); await sleep(700); return C(page, () => { const e = document.querySelector('.lb-sheet .bl.ma'), r = window.__lab.run, g = window.DipLabEngine.roundGuests(r, window.DipLabContent).find(x => x.cur); return { tx: e ? e.textContent : null, main: g && g.main, data: e && e.dataset.main, col: e && e.querySelector('b, span, i') ? getComputedStyle(e.querySelector('b, span, i')).color : null, all: (document.querySelector('.lb-sheet') || {}).innerText || '' }; }); };
      // 規則卡的上場那一段（.rlu）：v7 的一趟＝wearRule＋luRule＋restRule（{n}＝這一趟休息幾手）；v7 全關＝原本那兩句
      const rule = async () => {
        await C(page, () => { const x = document.querySelector('.lb-sheet [data-a=close], .lb-sheet .x'); if (x) x.click(); }); await sleep(350);
        await C(page, () => window.__lab.rules()); await sleep(500);
        const r = await C(page, () => { const m = document.querySelector('.lb-modal .lb-help'), e = m && m.querySelector('.rlu'), Ct = window.DipLabContent, U = Ct.v7.ui, V = window.__lab.run.v7;
          return { tx: e ? e.textContent : null, v7: U.wearRule + U.luRule + U.restRule.replace('{n}', V && V.rest ? V.rest.n : '?'), old: [Ct.lineup.ui.rule, Ct.wear.ui.rule], sc: m ? m.scrollHeight - m.clientHeight : null, bottom: m ? Math.round(m.getBoundingClientRect().bottom * 10) / 10 : null }; });
        await C(page, () => { const m = document.querySelector('.lb-modal'), x = m && m.querySelector('[data-a=close], .x'); if (x) x.click(); else if (m) m.click(); }); await sleep(300);
        return r;
      };
      await start(page, { seed: { pos: 7 } });
      const U = await C(page, () => window.DipLabContent.v7.ui);
      const a = await card();
      const ra = await rule();
      await start(page, { q: Q('&fast=1&v7=0'), seed: { v7: '0', pos: 7 } });
      const b = await card();
      const rb = await rule();
      const v7c = await v7Classes(page);
      const ruleOk = ra.tx === ra.v7 && /休息 \d 手/.test(ra.tx) && rb.tx !== rb.v7 && rb.tx.includes(rb.old[0]) && rb.tx.includes(rb.old[1]) && rb.tx.length === rb.old[0].length + rb.old[1].length;
      const okA = a.tx === U.guestMain.replace('{attr}', ZH[a.main]) && !/常出/.test(a.all) && a.data === a.main;
      const okB = b.tx === '常出：' + ZH[b.main] && !/主打：/.test(b.all) && !v7c.length;
      record('V13f', size, okA && okB && ruleOk && !errs(page).length, `v7 的一趟點來客一格：資料卡那一行「${a.tx}」＝guestMain 代入全名 ${okA}（整張卡沒有「常出」${!/常出/.test(a.all)}）；v7 全關的檔：「${b.tx}」照舊、沒有 v7 開頭的 class ${okB}；` +
        `規則卡上場那一段：v7 的一趟「${ra.tx}」＝wearRule＋luRule＋restRule（規則卡下緣 ${ra.bottom}、可捲 ${ra.sc}px）、v7 全關「${rb.tx}」＝原本那兩句 ${ruleOk}；${errTxt(page)}`);
    } catch (e) { record('V13f', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V13g 配件：名字與說明讀 E.relicInfo；撞主修出「換主修」（領獎、櫃檯）；v7 全關照舊
  if (want('V13g')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const U = await (async () => { await start(page, { seed: { pos: 7 }, patch: (run) => { run.relics = ['boost_c', 'cleaner']; run.money = 9000; run.shop.relics = ['boost_o', 'monitor', 'mat']; } }); return C(page, () => window.DipLabContent.v7.ui); })();
      // 配件面板：名字與說明＝E.relicInfo（洗碟水在 v7 的說明跟舊的不一樣）
      await jsClick(page, '.lb-bagline [data-a=relics]'); await sleep(600);
      const rs = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent; return { got: [...document.querySelectorAll('.lb-sheet .lb-relic')].map(e => e.querySelector('.nm').textContent + '｜' + e.querySelector('.ds').textContent), want: r.relics.map(id => { const x = E.relicInfo(Ct, id, r.v7); return x.name + '｜' + x.desc; }), old: r.relics.map(id => Ct.relics[id].name + '｜' + Ct.relics[id].desc) }; });
      await C(page, () => { const x = document.querySelector('.lb-sheet [data-a=close]'); if (x) x.click(); }); await sleep(400);
      const sheetOk = rs.got.length === 2 && J(rs.got) === J(rs.want) && J(rs.want) !== J(rs.old);
      // 櫃檯：買另一件主修 → 鈕底下小字「換主修」→ 單子只列身上那件主修、掛「換主修」、說明＝relicMajorNote → 賣了再買
      C(page, () => { window.DipLabEcon.openRelicShop(); }).catch(() => {});
      await page.waitForFunction(() => window.DipLabEcon.debug().open && document.querySelector('.ec-drawer .ec-row'), null, { timeout: 12000 }).catch(() => {});
      await sleep(450);
      const c0 = await C(page, () => { const b = document.querySelector('.ec-drawer [data-a=rbuy][data-r=boost_o]'), o = document.querySelector('.ec-drawer [data-a=rbuy][data-r=monitor]'); return { tx: b ? b.innerText.replace(/\s+/g, ' ').trim() : null, small: b && b.querySelector('small') ? b.querySelector('small').textContent : null, dis: b ? b.disabled : null, other: o ? o.innerText.replace(/\s+/g, ' ').trim() : null, otherMj: !!(o && o.querySelector('.v7mj')) }; });
      await jsClick(page, '.ec-drawer [data-a=rbuy][data-r=boost_o]'); await sleep(500);
      const c1 = await C(page, () => { const d = document.querySelector('.ec-drawer'), rows = [...d.querySelectorAll('.ec-spick')]; return { msg: (d.querySelector('.ec-msg') || {}).textContent || null, rows: rows.map(e => ({ id: e.dataset.r, tag: (e.querySelector('.v7mj') || {}).textContent || null, sel: e.classList.contains('sel') })), note: (d.innerText.match(/加星的配件一次只能帶一件。/g) || []).length, btns: [...d.querySelectorAll('.ec-foot button')].map(b => ({ a: b.dataset.a, tx: b.innerText.replace(/\s+/g, ' ').trim(), dis: b.disabled })) }; });
      const okBtn = c1.btns.find(b => b.a !== 'back');
      if (okBtn) await jsClick(page, `.ec-drawer .ec-foot [data-a=${okBtn.a}]`);
      await sleep(700);
      const c2 = await C(page, () => ({ relics: window.__lab.run.relics.slice(), money: window.__lab.run.money }));
      await jsClick(page, '.ec-drawer [data-a=close]');
      await page.waitForFunction(() => !window.DipLabEcon.isOpen() && !document.querySelector('.ec-drawer'), null, { timeout: 8000 }).catch(() => {});
      const counter = c0.small === U.majorSwap && c0.dis === false && /3,?000/.test(c0.tx) && !c0.otherMj && c1.msg === U.relicMajorNote && c1.note === 1 && c1.rows.length === 1 && c1.rows[0].id === 'boost_c' && c1.rows[0].tag === U.majorSwap && c1.rows[0].sel &&
        J(c2.relics.slice().sort()) === J(['boost_o', 'cleaner']) && c2.money === 9000 + 1500 - 3000;
      // 領獎：格子沒滿（標題＝relicMajorNote）、格子也滿了（標題照舊「先放一件回去」、小字＝relicMajorNote）；兩種都只列那一件主修、掛「換主修」、那句剛好一次
      const loot = async (relics) => {
        await start(page, { seed: { pos: 7, hp: 60, maxHp: 60, atk: 9 }, patch: `(run) => { run.relics = ${J(relics)}; }` });
        await tapReady(page, '.lb-night [data-a=go]'); await duelReady(page, 30000); await sleep(300);
        await C(page, () => window.__lab.forceWin());
        await page.waitForFunction(() => window.__lab.screen() === 'reward' && window.__lab.run.pending && window.__lab.run.pending.type === 'reward', null, { timeout: 20000 }).catch(() => {});
        await sleep(300);
        await patchSave(page, (run) => { run.pending.relics = ['boost_h', 'monitor']; run.pending.relicDone = false; });
        await openTitle(page, Q('&fast=1')); await jsClick(page, '[data-a=cont]');
        await page.waitForFunction(() => window.__lab && window.__lab.screen() === 'reward' && document.querySelector('#panel .lb-sheet.reward [data-r]'), null, { timeout: 20000 }).catch(() => {});
        await lootReady(page, 12000); await sleep(300);
        const names = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent; return { got: [...document.querySelectorAll('#panel .lb-sheet.reward [data-r]')].map(e => e.dataset.r + '｜' + (e.querySelector('.nm') ? e.querySelector('.nm').textContent : '') + '｜' + (e.querySelector('.ds') ? e.querySelector('.ds').textContent : '')), want: ['boost_h', 'monitor'].map(id => { const x = E.relicInfo(Ct, id, r.v7); return id + '｜' + x.name + '｜' + x.desc; }) }; });
        await tapReady(page, '#panel .lb-sheet.reward [data-r=boost_h]');
        const up = await page.waitForSelector('.lb-sheet.relics [data-r]', { timeout: 6000 }).then(() => true, () => false);
        await sleep(500);
        const s = up ? await C(page, () => { const d = document.querySelector('.lb-sheet.relics'); return { title: d.querySelector('h3').textContent, note: d.querySelector('.note').textContent, noteCls: d.querySelector('.note').className, rows: [...d.querySelectorAll('[data-r]')].map(e => ({ id: e.dataset.r, tag: (e.querySelector('.v7mj') || {}).textContent || null })), n: (d.innerText.match(/加星的配件一次只能帶一件。/g) || []).length, cancel: (d.querySelector('[data-a=cancel]') || {}).textContent || null, bottom: Math.round(d.getBoundingClientRect().bottom * 10) / 10, top: Math.round(d.getBoundingClientRect().top * 10) / 10 }; }) : null;
        if (up) await tapReady(page, '.lb-sheet.relics [data-r=boost_c]');
        await sleep(900);
        const after = await C(page, () => window.__lab.run.relics.slice());
        return { names, up, s, after };
      };
      const L1 = await loot(['boost_c']);
      const L2 = await loot(['boost_c', 'cleaner', 'mat']);
      const full = await C(page, () => (window.DipLabContent.lines.owner || {}).relicFull || null);
      const lootOk = [L1, L2].every(L => L.up && L.s && L.s.rows.length === 1 && L.s.rows[0].id === 'boost_c' && L.s.rows[0].tag === U.majorSwap && L.s.n === 1 && !!L.s.cancel && L.s.bottom <= h + 0.5 && L.s.top >= 0 && J(L.names.got) === J(L.names.want)) &&
        L1.s.title === U.relicMajorNote && J(L1.after) === J(['boost_h']) && L2.s.title === full && L2.s.note === U.relicMajorNote && J(L2.after.slice().sort()) === J(['boost_h', 'cleaner', 'mat']);
      // v7 全關的檔：兩件加星的照舊都帶得了（不出單子）
      await start(page, { q: Q('&fast=1&v7=0'), seed: { v7: '0', pos: 7, hp: 60, maxHp: 60, atk: 9 }, patch: (run) => { run.relics = ['boost_c']; } });
      await luGo(page); await tapReady(page, '.lb-night [data-a=go]'); await duelReady(page, 30000); await sleep(300);
      await C(page, () => window.__lab.forceWin());
      await page.waitForFunction(() => window.__lab.screen() === 'reward' && window.__lab.run.pending && window.__lab.run.pending.type === 'reward', null, { timeout: 20000 }).catch(() => {});
      await sleep(300);
      await patchSave(page, (run) => { run.pending.relics = ['boost_h', 'monitor']; run.pending.relicDone = false; });
      await openTitle(page, Q('&fast=1&v7=0')); await jsClick(page, '[data-a=cont]');
      await page.waitForFunction(() => window.__lab && window.__lab.screen() === 'reward' && document.querySelector('#panel .lb-sheet.reward [data-r]'), null, { timeout: 20000 }).catch(() => {});
      await lootReady(page, 12000); await sleep(300);
      await tapReady(page, '#panel .lb-sheet.reward [data-r=boost_h]'); await sleep(1200);
      const off = await C(page, () => ({ relics: window.__lab.run.relics.slice(), sheet: !!document.querySelector('.lb-sheet.relics') }));
      const v7c = await v7Classes(page);
      const offOk = J(off.relics) === J(['boost_c', 'boost_h']) && !off.sheet && !v7c.length;
      record('V13g', size, sheetOk && counter && lootOk && offOk && !errs(page).length,
        `配件面板的名字與說明＝E.relicInfo（${J(rs.got)}，跟卡池原文不同 ${J(rs.want) !== J(rs.old)}）${sheetOk}；櫃檯買另一件主修：鈕「${c0.tx}」小字「${c0.small}」、單子說明「${c1.msg}」只列 ${J(c1.rows)}、那句出現 ${c1.note} 次 → 賣了再買：身上 ${J(c2.relics)}、錢 ${c2.money}（9000＋1500−3000）${counter}；` +
        `領獎拿另一件主修：格子沒滿＝標題「${L1.s && L1.s.title}」只列 ${J(L1.s && L1.s.rows)}、那句 ${L1.s && L1.s.n} 次 → ${J(L1.after)}；格子也滿＝標題「${L2.s && L2.s.title}」小字「${L2.s && L2.s.note}」只列 ${J(L2.s && L2.s.rows)}、那句 ${L2.s && L2.s.n} 次、面板 ${L2.s && L2.s.top}–${L2.s && L2.s.bottom} 在畫面裡 → ${J(L2.after)} ${lootOk}；v7 全關：兩件加星的都帶 ${J(off.relics)}、不出單子 ${offOk}；${errTxt(page)}`);
    } catch (e) { record('V13g', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V13h 攤位的配件（市集的小物攤＝買、老闆的倉庫＝免費）：名字與說明讀 E.relicInfo；撞主修一樣出「換主修」的單子
  if (want('V13h')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      await start(page, { seed: { pos: 7, hp: 60, maxHp: 60, atk: 9 } });
      const U = await C(page, () => window.DipLabContent.v7.ui);
      const reopen = async sel => { await openTitle(page, Q('&fast=1')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); return page.waitForFunction(s => { const e = document.querySelector(s); return !!e && !e.closest('.arming'); }, sel, { timeout: 15000 }).then(() => true, () => false); };
      const panel = async () => { const up = await page.waitForSelector('.lb-sheet.relics [data-r]', { timeout: 6000 }).then(() => true, () => false); await sleep(500);
        return up ? C(page, () => { const d = document.querySelector('.lb-sheet.relics'), b = d.getBoundingClientRect(); return { title: d.querySelector('h3').textContent, rows: [...d.querySelectorAll('[data-r]')].map(e => ({ id: e.dataset.r, tag: (e.querySelector('.v7mj') || {}).textContent || null })), n: (d.innerText.match(/加星的配件一次只能帶一件。/g) || []).length, cancel: !!d.querySelector('[data-a=cancel]'), top: Math.round(b.top * 10) / 10, bottom: Math.round(b.bottom * 10) / 10 }; }) : null; };
      // 市集：小物攤、老闆的倉庫各一攤；身上先帶一件主修
      await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent; E.jumpTo(r, Cn, 11); E.stallSession(r, Cn); const p = r.pending; p.free = []; p.tiles = ['gear', 'warehouse', 'snack', 'dig', 'home']; r.stats.c.leave = 1; r.relics = ['boost_c']; window.__lab.money(20000); window.__lab.go('night'); });
      await sleep(1200);
      const g0 = await marketOpen(page, 'gear');
      await C(page, () => { window.__lab.run.pending.cur.relics = ['boost_o', 'monitor']; window.__lab.money(2000); });   // 錢 2000：要靠賣掉身上那件主修（+1500）才夠 3000（格子沒滿）
      const g1 = await reopen('.lb-sheet.stall.st-k-gear [data-relic=boost_o]'); await sleep(700);
      const short = g1 ? await C(page, () => ({ mj: document.querySelector('.lb-sheet.stall.st-k-gear [data-relic=boost_o]').disabled, other: document.querySelector('.lb-sheet.stall.st-k-gear [data-relic=monitor]').disabled })) : null;
      const shortOk = !!short && short.mj === false && short.other === true;
      const gear = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent; return { got: [...document.querySelectorAll('.lb-sheet.stall.st-k-gear .st-rrow')].map(e => e.querySelector('.nm').textContent + '｜' + e.querySelector('.ds').textContent), want: r.pending.cur.relics.map(id => { const x = E.relicInfo(Cn, id, r.v7); return x.name + '｜' + x.desc; }) }; });
      await tapReady(page, '.lb-sheet.stall.st-k-gear [data-relic=boost_o]');
      const p1 = await panel();
      if (p1) await tapReady(page, '.lb-sheet.relics [data-r=boost_c]');
      await sleep(900);
      const a1 = await C(page, () => ({ relics: window.__lab.run.relics.slice(), money: window.__lab.run.money, cur: window.__lab.run.pending && window.__lab.run.pending.cur ? window.__lab.run.pending.cur.kind : null, phase: (window.DipLabStalls.state() || {}).phase }));
      const gearOk = g0 && g1 && J(gear.got) === J(gear.want) && !!p1 && p1.title === U.relicMajorNote && p1.n === 1 && p1.rows.length === 1 && p1.rows[0].id === 'boost_c' && p1.rows[0].tag === U.majorSwap && p1.cancel && p1.top >= 0 && p1.bottom <= h + 0.5 && J(a1.relics) === J(['boost_o']) && a1.money === 2000 + 1500 - 3000;
      // 老闆的倉庫（免費）：撞主修＝先出單子、直接換、不算錢
      if (await page.$('.lb-sheet.stall.st-mk [data-a=back]')) { await tapReady(page, '.lb-sheet.stall.st-mk [data-a=back]'); await sleep(600); }
      const w0 = await marketOpen(page, 'warehouse');
      await C(page, () => { const r = window.__lab.run, c = r.pending.cur; if (c && c.kind === 'warehouse') { c.relics = ['boost_c', 'mat']; c.cards = []; } window.__lab.money(500); });
      const w1 = await reopen('.lb-sheet.stall.st-k-warehouse [data-wrelic=boost_c]'); await sleep(700);
      await tapReady(page, '.lb-sheet.stall.st-k-warehouse [data-wrelic=boost_c]');
      const p2 = await panel();
      if (p2) await tapReady(page, `.lb-sheet.relics [data-r=${p2.rows[0] ? p2.rows[0].id : 'x'}]`);
      await sleep(900);
      const a2 = await C(page, () => ({ relics: window.__lab.run.relics.slice(), money: window.__lab.run.money }));
      const held = a1.relics.find(id => /^boost_/.test(id));
      const wareOk = w0 && w1 && !!p2 && p2.title === U.relicMajorNote && p2.n === 1 && p2.rows.length === 1 && p2.rows[0].id === held && p2.rows[0].tag === U.majorSwap && J(a2.relics) === J(['boost_c']) && a2.money === 500;
      record('V13h', size, gearOk && shortOk && wareOk && !errs(page).length,
        `市集小物攤（v7 的一趟、身上一件主修）：兩件的名字與說明＝E.relicInfo ${J(gear.got) === J(gear.want)}；買另一件主修 → 單子標題「${p1 && p1.title}」只列 ${J(p1 && p1.rows)}、那句 ${p1 && p1.n} 次、面板 ${p1 && p1.top}–${p1 && p1.bottom} 在畫面裡 → 身上 ${J(a1.relics)}、錢 ${a1.money}（2000＋1500−3000）${gearOk}；` +
        `錢 2000（賣主修 1500 才夠 3000）：撞主修那件的買鈕能按 ${short && !short.mj}、另一件（不撞）照舊不能按 ${short && short.other} ${shortOk}；老闆的倉庫（免費）拿另一件主修 → 單子「${p2 && p2.title}」只列 ${J(p2 && p2.rows)} → 身上 ${J(a2.relics)}、錢沒動 ${a2.money} ${wareOk}；${errTxt(page)}`);
    } catch (e) { record('V13h', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V12b 六星與這一趟的星數（包包、上場列、戰利品、櫃檯箱子那一半；手牌那一半在 V12）
  if (want('V12b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      // (1) 包包：經典 5 星的那張記成戰利品保留＋經典 +1（＝6 星實心、不掛「壓」）；另一張保留之後再讓醫生壓過（掛「壓」）；再一張只有醫生壓過（照舊掛「壓」）
      const patch = (run, s, C, E) => { const orig = id => C.cards[id], L = run.lineup || E.lineupPolicy(run, C).ids;
        const six = run.bag.find(id => orig(id).c === 5 && orig(id).o < 5 && orig(id).h < 5), kp = L.find(id => id !== six && orig(id).o <= 4), pz = L.find(id => id !== six && id !== kp && orig(id).h <= 4);
        run.plus = run.plus || {};
        if (six) run.plus[six] = { c: 1, o: 0, h: 0, keep: 1 };
        if (kp) run.plus[kp] = { c: 0, o: 1, h: 0, keep: 1, press: 'o' };
        if (pz) run.plus[pz] = { c: 0, o: 0, h: 1 };
        s.__t = { six: six || null, kp: kp || null, pz: pz || null }; };
      await start(page, { seed: { pos: 7 }, patch });
      await jsClick(page, '.lb-bagline [data-a=bag]'); await sleep(700);
      const bag = await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')), t = s.__t, r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent, sh = document.querySelector('.lb-sheet.bag');
        const tile = id => { const e = id && sh.querySelector(`.lb-ct[data-cid="${CSS.escape(id)}"]`); if (!e) return null; const b = [...e.querySelectorAll('.stars b')], s6 = e.querySelectorAll('.stars b.s6'); const x = s6[0], cs = x && getComputedStyle(x);
          return { stars: b.map(x => x.textContent), s6: [...s6].map(x => x.textContent), bg: cs && cs.backgroundColor, fg: cs && cs.color, ptag: e.querySelectorAll('.ptag').length, pz: [...e.querySelectorAll('.stars b.pz')].map(x => x.textContent), want: (c => ['經' + c.c, '冷' + c.o, '硬' + c.h])(E.v7Card(Ct, r, id)), orig: (c => ['經' + c.c, '冷' + c.o, '硬' + c.h])(Ct.cards[id]) }; };
        const probe = document.createElement('i'); document.body.appendChild(probe); probe.style.color = 'var(--c)'; const cc = getComputedStyle(probe).color; probe.remove();
        const ace = sh.querySelector('.lb-ct'), row = document.querySelector('.lb-lurow');
        return { t, six: tile(t.six), kp: tile(t.kp), pz: tile(t.pz), cc, aceS6: ace.querySelectorAll('.s6').length, aceId: ace.dataset.cid, isAce: ace.dataset.cid === (r.aceId || Ct.aces[r.ace]), allS6: sh.querySelectorAll('.stars b.s6').length,
          rowPtag: row ? row.querySelectorAll('.lu-mini .ptag').length : null, rowWant: (r.lineup || E.lineupPolicy(r, Ct).ids).filter(id => { const p = E.plusOf(r, id); return p && (!p.keep || ['c', 'o', 'h'].includes(p.press)); }).length, rowKeep: (r.lineup || E.lineupPolicy(r, Ct).ids).filter(id => { const p = E.plusOf(r, id); return p && p.keep && !['c', 'o', 'h'].includes(p.press); }).length }; });
      // (1b) 點那張的封面開唱片資訊：經典那一軸亮 6 格（跟包包同一個版本，不是卡池原星 5）
      const ci6 = await C(page, async id => { const t = id && document.querySelector(`.lb-sheet.bag .lb-ct[data-cid="${CSS.escape(id)}"] [data-info]`); if (!t) return { found: false };
        t.click(); await new Promise(r => setTimeout(r, 700)); const ci = window.DipLabCardInfo, open = !!(ci && ci.isOpen()), on = document.querySelectorAll('.st[data-axis="c"] .pip.on').length;
        if (open) ci.close(); await new Promise(r => setTimeout(r, 500)); return { found: true, open, on }; }, bag.t.six);
      await C(page, () => { const x = document.querySelector('.lb-sheet.bag [data-a=close]'); if (x) x.click(); }); await sleep(400);
      const bagOk = !!ci6.found && ci6.open && ci6.on === 6 && !!bag.six && bag.six.s6.length === 1 && bag.six.s6[0] === '經6' && bag.six.bg === bag.cc && bag.six.fg === 'rgb(255, 255, 255)' && bag.six.ptag === 0 && J(bag.six.stars) === J(bag.six.want) && J(bag.six.want) !== J(bag.six.orig) &&
        !!bag.kp && bag.kp.ptag === 1 && J(bag.kp.stars) === J(bag.kp.want) && !!bag.pz && bag.pz.ptag === 1 && bag.isAce && bag.aceS6 === 0 && bag.allS6 === 1 && bag.rowPtag === bag.rowWant && bag.rowWant >= 1;
      // (2) 戰利品：第 17 位（主打星一定 6）打贏 → 戰利品列的實心格＝pending.kept 裡 6 星的張數；收那張 → 包包裡還是 6
      await start(page, { seed: { pos: 17, hp: 90, maxHp: 90, atk: 12, def: 4, level: 9 } });
      await tapReady(page, '.lb-night [data-a=go]'); const dOk = await duelReady(page, 30000); await sleep(300);
      await C(page, () => window.__lab.forceWin());
      await page.waitForFunction(() => window.__lab.screen() === 'reward' && !!document.querySelector('#panel .lb-sheet.reward'), null, { timeout: 20000 }).catch(() => {});
      await lootReady(page, 12000); await sleep(400);
      const lt = await C(page, () => { const r = window.__lab.run, p = r.pending, E = window.DipLabEngine, Ct = window.DipLabContent, mx = k => Math.max(k.c | 0, k.o | 0, k.h | 0);
        const cards = (p.cards || []).map(id => { const e = document.querySelector(`#panel .lb-sheet.reward [data-pick="${CSS.escape(id)}"]`), box = e && (e.closest('.lt-c') || e.closest('.lb-ct')), k = E.v7Card(Ct, r, id); return { id, kept: !!k.kept, want: ['經' + k.c, '冷' + k.o, '硬' + k.h], got: box ? [...box.querySelectorAll('.stars b')].map(x => x.textContent) : null, s6: box ? box.querySelectorAll('.stars b.s6').length : null }; });
        return { type: p.type, lt: !!document.querySelector('#panel .lb-sheet.reward.lt-sheet'), kept: p.kept || null, want6: Object.values(p.kept || {}).filter(k => mx(k) >= 6).length, s6: document.querySelectorAll('#panel .lb-sheet.reward .stars b.s6').length, ltc: document.querySelectorAll('#panel .lb-sheet.reward .lt-c .stars b.s6').length, cards }; });
      const take = (lt.cards.find(c => c.kept && c.want.some(s => /6$/.test(s))) || {}).id || null;
      const lr = take ? await passLoot(page, { take: true, cardId: take }) : { ok: false };
      await waitScreen(page, 'night', 20000); await sleep(800);
      await jsClick(page, '.lb-bagline [data-a=bag]'); await sleep(700);
      const b2 = await C(page, id => { const e = id && document.querySelector(`.lb-sheet.bag .lb-ct[data-cid="${CSS.escape(id)}"]`), r = window.__lab.run; return { in: r.bag.includes(id), plus: (r.plus || {})[id] || null, stars: e ? [...e.querySelectorAll('.stars b')].map(x => x.textContent) : null, s6: e ? e.querySelectorAll('.stars b.s6').length : null, ptag: e ? e.querySelectorAll('.ptag').length : null }; }, take);
      await C(page, () => { const x = document.querySelector('.lb-sheet.bag [data-a=close]'); if (x) x.click(); }); await sleep(400);
      const tk = lt.cards.find(c => c.id === take);
      const lootOk = dOk && lt.type === 'reward' && lt.want6 >= 1 && lt.s6 === lt.want6 && (!lt.lt || lt.ltc === lt.want6) && lt.cards.every(c => c.got && J(c.got) === J(c.want)) && !!take && b2.in && !!b2.plus && b2.plus.keep === 1 && J(b2.stars) === J(tk.want) && b2.s6 >= 1 && b2.ptag === 0;
      // (3) 櫃檯箱子（第 6 位、shopKeep 開著）：架上每一張畫的星＝E.v7Card；買一張壓過的 → 包包裡那張跟架上一樣
      await start(page, { seed: { pos: 6 }, patch: (run) => { run.money = 99999; } });
      const pickBin = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent, bins = r.shop.bins, out = [];
        for (const k of Object.keys(bins)) { const ids = (bins[k] || []).filter(id => Ct.cards[id] && !r.bag.includes(id)); const diff = ids.filter(id => { const a = E.v7Card(Ct, r, id), b = Ct.cards[id]; return a.kept && (a.c !== b.c || a.o !== b.o || a.h !== b.h); }); out.push({ k, n: ids.length, diff: diff.length }); }
        out.sort((a, b) => b.diff - a.diff); return { best: out[0], keep: (r.v7.decks || {}).shopKeep || null, total: out.reduce((s, x) => s + x.diff, 0) }; });
      C(page, k => { window.DipLabEcon.openBin(k); }, pickBin.best.k).catch(() => {});
      const bOpen = await page.waitForFunction(() => window.DipLabEcon.debug().open && document.querySelector('.ec-drawer .ec-meta .ec-stars'), null, { timeout: 15000 }).then(() => true, () => false);
      await sleep(500);
      const nTh = await C(page, () => document.querySelectorAll('.ec-drawer .ec-th').length);
      const shelf = [];
      for (let i = 0; i < nTh; i++) {
        await jsClick(page, `.ec-drawer .ec-th[data-i="${i}"]`); await sleep(260);
        shelf.push(await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent, id = document.querySelector('.ec-drawer .ec-cv').dataset.cid, k = E.v7Card(Ct, r, id), o = Ct.cards[id];
          return { id, got: [...document.querySelectorAll('.ec-drawer .ec-meta .ec-stars b')].map(x => x.textContent), want: ['經' + k.c, '冷' + k.o, '硬' + k.h], orig: ['經' + o.c, '冷' + o.o, '硬' + o.h], kept: !!k.kept, s6: document.querySelectorAll('.ec-drawer .ec-meta .ec-stars b.s6').length, six: [k.c, k.o, k.h].filter(n => n === 6).length, can: !!document.querySelector('.ec-drawer [data-a=buy]:not([disabled])') }; }));
      }
      const buy = shelf.findIndex(x => x.kept && J(x.want) !== J(x.orig) && x.can);
      let bought = null;
      if (buy >= 0) {
        await jsClick(page, `.ec-drawer .ec-th[data-i="${buy}"]`); await sleep(260);
        await jsClick(page, '.ec-drawer [data-a=buy]'); await sleep(900);
        bought = await C(page, id => ({ in: window.__lab.run.bag.includes(id), plus: (window.__lab.run.plus || {})[id] || null }), shelf[buy].id);
      }
      await jsClick(page, '.ec-drawer [data-a=close]');
      await page.waitForFunction(() => !window.DipLabEcon.isOpen() && !document.querySelector('.ec-drawer'), null, { timeout: 8000 }).catch(() => {});
      await sleep(500);
      await jsClick(page, '.lb-bagline [data-a=bag]'); await sleep(700);
      const b3 = buy >= 0 ? await C(page, id => { const e = document.querySelector(`.lb-sheet.bag .lb-ct[data-cid="${CSS.escape(id)}"]`); return { stars: e ? [...e.querySelectorAll('.stars b')].map(x => x.textContent) : null, ptag: e ? e.querySelectorAll('.ptag').length : null }; }, shelf[buy].id) : null;
      const binOk = bOpen && shelf.length >= 2 && shelf.every(x => J(x.got) === J(x.want) && x.s6 === x.six) && shelf.some(x => J(x.want) !== J(x.orig)) && buy >= 0 && !!bought && bought.in && !!bought.plus && bought.plus.keep === 1 && !!b3 && J(b3.stars) === J(shelf[buy].want) && b3.ptag === 0;
      record('V12b', size, bagOk && lootOk && binOk && !errs(page).length,
        `唱片資訊 ${JSON.stringify(ci6)}；包包：保留成 6 星的那張（${bag.t.six}）${J(bag.six && bag.six.stars)}（原卡 ${J(bag.six && bag.six.orig)}）實心格 ${J(bag.six && bag.six.s6)}、底色＝經典色 ${bag.six && bag.six.bg === bag.cc}、白字、沒有「壓」${bag.six && bag.six.ptag === 0}；保留後又給醫生壓過的 ${J(bag.kp && bag.kp.stars)} 掛「壓」${bag.kp && bag.kp.ptag}；只有醫生壓過的掛「壓」${bag.pz && bag.pz.ptag}；名盤那格沒有實心格 ${bag.aceS6 === 0}、整個包包實心格 ${bag.allS6} 顆；上場列的「壓」${bag.rowPtag} 顆＝該掛的 ${bag.rowWant}（列上只保留沒壓過的 ${bag.rowKeep} 張不掛）${bagOk}；` +
        `戰利品（第 17 位，${lt.lt ? '戰利品列' : '舊面板'}）：實心格 ${lt.s6} 顆＝pending.kept 裡 6 星的 ${lt.want6} 張、三張畫的星＝E.v7Card ${lt.cards.every(c => c.got && J(c.got) === J(c.want))}（${J(lt.cards.map(c => c.got))}）；收 ${take} → 包包裡 ${J(b2.stars)}、實心格 ${b2.s6}、沒有「壓」${b2.ptag === 0} ${lootOk}；` +
        `櫃檯箱子（第 6 位「${pickBin.best.k}」${shelf.length} 張、壓過跟原卡不同的 ${shelf.filter(x => J(x.want) !== J(x.orig)).length} 張）：架上每張的星＝E.v7Card ${shelf.every(x => J(x.got) === J(x.want))}、實心格對得上 ${shelf.every(x => x.s6 === x.six)}；買 ${buy >= 0 ? shelf[buy].id : '（沒有能買的）'}（架上 ${buy >= 0 ? J(shelf[buy].want) : ''}、原卡 ${buy >= 0 ? J(shelf[buy].orig) : ''}）→ 包包裡 ${J(b3 && b3.stars)} ${binOk}；${errTxt(page)}`);
    } catch (e) { record('V12b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V14 開局帶一件（畫面第四段 j）：三件 → 面板；一件、沒有 → 不問；v7 全關 → 不問、三件都帶
  if (want('V14')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const REL = ['monitor', 'boost_c', 'tube'];
      let ace = null;
      const fl = await newRunFlow(page, { relics: REL, acePanel: true, onAce: async pg => { ace = await C(pg, () => ({ carry: !!document.querySelector('.lb-sheet.v7carry'), ask: (window.__lab.run.carryAsk || []).slice(), hold: !!document.querySelector('.lb-bagline .rl.v7hold') })); } });
      const look = () => C(page, () => { const R = e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, b: Math.round(r.bottom * 10) / 10, r: Math.round(r.right * 10) / 10 }; };
        const s = document.querySelector('#panel > .lb-sheet.v7carry'), r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent, U = Ct.v7.ui; if (!s) return null;
        const rows = [...s.querySelectorAll('[data-r]')].map(b => { const x = E.relicInfo(Ct, b.dataset.r, r.v7), ck = b.querySelector('.ck'), hit = document.elementFromPoint(R(b).x + R(b).w / 2, R(b).y + R(b).h / 2);
          return { id: b.dataset.r, box: R(b), sel: b.classList.contains('sel'), nm: b.querySelector('.nm').textContent, ds: b.querySelector('.ds').textContent, wn: x.name, wd: x.desc, ck: ck ? getComputedStyle(ck).display : null, own: !!hit && b.contains(hit), fs: [parseFloat(getComputedStyle(b.querySelector('.nm')).fontSize), parseFloat(getComputedStyle(b.querySelector('.ds')).fontSize)], aria: b.getAttribute('aria-selected') }; });
        const ok = s.querySelector('[data-a=ok]'), note = s.querySelector('.note'), sc = [s, ...s.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)).length, rl = document.querySelector('.lb-bagline .rl');
        return { sheet: R(s), vh: innerHeight, vw: innerWidth, h3: s.querySelector('h3').textContent, ask: U.relicCarryAsk, rows, note: note ? note.textContent : null, noteWant: U.carryNote, btn: ok ? ok.textContent.trim() : null, btnWant: U.carryGo, btnBox: ok ? R(ok) : null, sc, x: !!s.querySelector('[data-a=close], .x'),
          rlVis: rl ? getComputedStyle(rl).visibility : null, run: r.relics.slice(), counter: (r.shop.relics || []).slice(), save: JSON.parse(localStorage.getItem('dipGameLab_v1')).relics, c3: E.v7On(r, 'c3') }; });
      const a = await look();
      await page.touchscreen.tap(a.rows[1].box.x + a.rows[1].box.w / 2, a.rows[1].box.y + a.rows[1].box.h / 2); await sleep(300);
      const b = await look();
      await tapReady(page, '.lb-sheet.v7carry [data-a=ok]');
      await page.waitForFunction(() => !document.querySelector('.lb-sheet.v7carry') && window.__lab.run && !window.__lab.run.carryAsk, null, { timeout: 8000 }).catch(() => {});
      await sleep(900);
      const c = await C(page, () => { const r = window.__lab.run, rl = document.querySelector('.lb-bagline .rl'); return { scr: window.__lab.screen(), run: r.relics.slice(), counter: (r.shop.relics || []).slice(), save: JSON.parse(localStorage.getItem('dipGameLab_v1')).relics, ask: r.carryAsk || null, sheet: !!document.querySelector('#panel > .lb-sheet'),
        rl: rl ? { vis: getComputedStyle(rl).visibility, hold: rl.classList.contains('v7hold'), n: rl.querySelectorAll('svg, canvas, img, .pix, i').length, html: rl.innerHTML.length, aria: rl.getAttribute('aria-hidden') } : null, pos: r.pos,
        fresh: (() => { const E = window.DipLabEngine, Ct = window.DipLabContent; try { const x = E.carryOffer(Ct, ['monitor', 'boost_c', 'tube'], { v7: undefined }); return x ? x.n : null; } catch (_) { return null; } })() }; });
      // 打完第 1 位、回到來客畫面再讀存檔
      await tapReady(page, '.lb-night [data-a=go]');
      const dOk = await duelReady(page, 30000); await sleep(300);
      const mid = await C(page, () => window.__lab.run.relics.slice());
      await C(page, () => window.__lab.forceWin());
      await passLoot(page, {});
      await waitScreen(page, 'night', 20000); await sleep(900);
      const e = await C(page, () => ({ pos: window.__lab.run.pos, run: window.__lab.run.relics.slice(), save: JSON.parse(localStorage.getItem('dipGameLab_v1')).relics, sheet: !!document.querySelector('#panel > .lb-sheet.v7carry') }));
      const orderOk = fl.carry && fl.order.indexOf('apxpick') >= 0 && fl.order.indexOf('apxpick') < fl.order.indexOf('v7carry') && !!ace && !ace.carry && J(ace.ask) === J(REL);
      const panelOk = !!a && a.c3 && a.rows.length === 3 && J(a.rows.map(r => r.id)) === J(REL) && a.rows[0].sel && !a.rows[1].sel && !a.rows[2].sel && a.rows.every(r => r.box.h >= 56 && r.nm === r.wn && r.ds === r.wd && r.own && r.fs[0] >= 11 && r.fs[1] >= 11) && a.rows[0].ck !== 'none' && a.rows[1].ck === 'none' &&
        a.h3.includes(a.ask) && a.note === a.noteWant && a.btn === a.btnWant && a.btnBox.h >= 44 && a.sheet.b <= a.vh + 0.05 && a.sheet.y >= 0 && a.sc === 0 && !a.x && a.rlVis === 'hidden' && J(a.run) === J([REL[0]]);
      const pickOk = !!b && b.rows[1].sel && !b.rows[0].sel && b.rows[1].ck !== 'none' && J(b.run) === J([REL[0]]);
      const setOk = c.scr === 'night' && J(c.run) === J([REL[1]]) && J(c.save) === J([REL[1]]) && !c.ask && !c.sheet && !!c.rl && c.rl.vis === 'visible' && !c.rl.hold && c.pos === 1;
      const keepOk = dOk && J(mid) === J([REL[1]]) && e.pos === 2 && J(e.run) === J([REL[1]]) && J(e.save) === J([REL[1]]) && !e.sheet;
      record('V14', size, orderOk && panelOk && pickOk && setOk && keepOk && !errs(page).length,
        `存檔三件 ${J(REL)}、開新的一趟：面板依序 ${J(fl.order)}（挑名盤面板開著時還沒有帶一件面板 ${!!ace && !ace.carry}、run.carryAsk ${J(ace && ace.ask)}） ${orderOk}；帶一件面板 ${a && J([a.sheet.x, a.sheet.y, a.sheet.w, a.sheet.h])}（下緣 ${a && a.sheet.b} ≤ ${a && a.vh}、會捲的 ${a && a.sc} 個、沒有關閉鈕 ${a && !a.x}）「${a && a.h3}」、三列高 ${J(a && a.rows.map(r => r.box.h))}（≥56）、第一列選著、名字與說明＝E.relicInfo ${a && a.rows.every(r => r.nm === r.wn && r.ds === r.wd)}、小字「${a && a.note}」＝carryNote、鈕「${a && a.btn}」${a && J([a.btnBox.w, a.btnBox.h])}、底欄配件先藏著 ${a && a.rlVis}、這時先帶 ${J(a && a.run)} ${panelOk}；` +
        `點第二列 → 選的那一列換過去 ${pickOk}；「${a && a.btn}」→ run.relics ${J(c.run)}、save.relics ${J(c.save)}、櫃檯配件 ${J(a && a.counter)} → ${J(c.counter)}、底欄配件 ${c.rl && c.rl.vis} ${setOk}；` +
        `開打時 ${J(mid)}、打完第 1 位回到第 ${e.pos} 位的來客畫面：run.relics ${J(e.run)}、save.relics ${J(e.save)}（沒挑的不留）、面板沒有再出來 ${!e.sheet} ${keepOk}；${errTxt(page)}`);
    } catch (e) { record('V14', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('V14b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const out = [];
      for (const rel of [['tube'], []]) {
        await C(page, () => { window.__c7 = 0; }).catch(() => {});
        const fl = await newRunFlow(page, { relics: rel });
        out.push(Object.assign({ rel, carry: fl.carry, order: fl.order }, await C(page, () => { const r = window.__lab.run; return { scr: window.__lab.screen(), run: r.relics.slice(), ask: r.carryAsk || null, v7: !!r.v7, sheet: !!document.querySelector('#panel > .lb-sheet'), hold: !!document.querySelector('.lb-bagline .rl.v7hold'), save: JSON.parse(localStorage.getItem('dipGameLab_v1')).relics }; })));
      }
      const ok = out.every(x => !x.carry && x.order.indexOf('v7carry') < 0 && x.scr === 'night' && x.v7 && !x.ask && !x.sheet && !x.hold && J(x.run) === J(x.rel));
      record('V14b', size, ok && !errs(page).length, out.map(x => `存檔 ${J(x.rel)}：面板 ${J(x.order)}、帶一件面板 ${x.carry}、run.relics ${J(x.run)}、run.carryAsk ${J(x.ask)}`).join('；') + ` ${ok}；${errTxt(page)}`);
    } catch (e) { record('V14b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('V14c')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const REL = ['monitor', 'boost_c', 'tube'];
      const fl = await newRunFlow(page, { relics: REL, q: Q('&fast=1&v7=0') });
      const x = await C(page, () => { const r = window.__lab.run; return { scr: window.__lab.screen(), run: r.relics.slice(), ask: r.carryAsk || null, v7: !!r.v7, sheet: !!document.querySelector('#panel > .lb-sheet'), hold: !!document.querySelector('.lb-bagline .rl.v7hold') }; });
      const v7c = await v7Classes(page);
      const ok = !fl.carry && fl.order.indexOf('v7carry') < 0 && x.scr === 'night' && !x.v7 && !x.ask && !x.sheet && J(x.run) === J(REL) && !v7c.length;
      record('V14c', size, ok && !errs(page).length, `v7 全關（&v7=0）、存檔三件：面板 ${J(fl.order)}、帶一件面板 ${fl.carry}、這一趟沒有 v7 快照 ${!x.v7}、三件都帶 ${J(x.run)}、整頁 v7 開頭的 class ${v7c.length} 個 ${ok}；${errTxt(page)}`);
    } catch (e) { record('V14c', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V15 規則卡（畫面第四段 k）：六行不動、補色背那一句、上場那一段、翻面那一段；V15b 王牌的翻面三處
  if (want('V15') || want('V15b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      // all＝先把教學的小卡全部標成學會（玩過序章的玩家都是這樣；規則卡最長的樣子），量完還原
      const rules = async all => {
        const prev = all ? await C(page, () => { const s = window.__lab.save, p = JSON.stringify(s.learned || {}), L = {}; Object.keys((window.DipLabContent.tutorial || {}).learned || {}).forEach(k => { L[k] = true; }); s.learned = L; return p; }) : null;
        await jsClick(page, '#top [data-a=help]'); await page.waitForSelector('.lb-help .lb-rules', { timeout: 5000 }).catch(() => {}); await sleep(400);
        const out = await C(page, () => { const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, b: Math.round(r.bottom * 10) / 10 }; };
          const m = document.querySelector('.lb-help'), r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent; if (!m) return null;
          const sc = [m, ...m.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)).length, q = k => m.querySelector(k), tx = k => (q(k) ? q(k).textContent : null);
          const aid = E.apexAceId ? E.apexAceId(r, Ct) : Ct.aces[r.ace]; let enc = null, line = null;
          try { enc = r.v7 ? (E.v7AbilityOf(Ct, aid, 1, r.v7) || {}).encore || null : null; line = enc ? E.encoreLine(Ct, enc) : null; } catch (_) {}
          const mo = m.closest('.lb-modal');
          return { help: R(m), vh: innerHeight, msc: mo ? mo.scrollHeight - mo.clientHeight : 0, learned: m.querySelectorAll('.lb-learned span').length, li: [...m.querySelectorAll('ol.rl li div')].map(x => x.textContent), lines: (Ct.rules.lines || []).slice(), rv7: tx('.rv7'), rv7Box: R(q('.rv7')), rv7Fs: q('.rv7') ? parseFloat(getComputedStyle(q('.rv7')).fontSize) : null, want: r.v7 && r.v7.backs && r.v7.backs.hide === 1 ? Ct.v7.ui.ruleBacksHide : Ct.v7.ui.ruleBacks, hide: r.v7 && r.v7.backs ? r.v7.backs.hide : null, rv7Lines: q('.rv7') ? Math.round(q('.rv7').getBoundingClientRect().height / parseFloat(getComputedStyle(q('.rv7')).lineHeight)) : 0, rlu: tx('.rlu'), renc: tx('.renc'), sc, n: r.v7 && r.v7.rest ? r.v7.rest.n : null, from: r.v7 ? r.v7.lineupFrom : null, aid, line, lvs: r.aceLvs || null,
            order: [...m.querySelectorAll('ol.rl, .rv7, .renc, .rlu')].map(e => e.className.split(' ').pop()) }; });
        await C(page, () => { const b = document.querySelector('.lb-help [data-a=close], .lb-help .x, .lb-modal [data-a=close]'); if (b) b.click(); }); await sleep(350);
        if (await page.$('.lb-help')) { await page.keyboard.press('Escape').catch(() => {}); await sleep(300); }
        if (prev != null) await C(page, p0 => { window.__lab.save.learned = JSON.parse(p0); }, prev);
        return out;
      };
      await start(page, { seed: { pos: 7 } });
      const on = await rules(), onL = await rules(true);
      // 王牌資訊（包包裡點王牌）
      const info = async () => { await jsClick(page, '.lb-bagline [data-a=bag]'); await page.waitForSelector('.lb-sheet.bag', { timeout: 5000 }).catch(() => {}); await sleep(500);
        const aid = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine; return E.apexAceId ? E.apexAceId(r, window.DipLabContent) : window.DipLabContent.aces[r.ace]; });
        const sel = `.lb-sheet.bag .lb-ct[data-cid="${aid.replace(/"/g, '\\"')}"]`;
        const pt = await C(page, s0 => { const e = document.querySelector(s0 + ' .cv') || document.querySelector(s0); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
        if (pt) await page.touchscreen.tap(pt.x, pt.y);
        const open = await page.waitForSelector('#cardInfoMask', { timeout: 5000 }).then(() => true, () => false); await sleep(400);
        const t = await C(page, () => { const e = document.querySelector('#cardInfoMask [data-tut=info-enc]'), g = document.querySelector('#cardInfoMask'); return { enc: e ? e.textContent : null, all: g ? g.innerText.replace(/\s+/g, ' ').slice(0, 400) : '' }; });
        await C(page, () => { const b = document.getElementById('ciClose'); if (b) b.click(); }); await sleep(350);
        await C(page, () => { const x = document.querySelector('.lb-sheet.bag [data-a=close]'); if (x) x.click(); }); await sleep(400);
        return Object.assign({ open, tile: !!pt }, t); };
      const ciOn = want('V15b') ? await info() : null;
      await start(page, { q: Q('&fast=1&v7=0'), seed: { v7: '0', pos: 7 } });
      const off = await rules(), offL = await rules(true);
      const ciOff = want('V15b') ? await info() : null;
      if (want('V15')) {
        const six = on.li.length === 6 && J(on.li) === J(off.li) && on.li.slice(0, 5).every((t, i) => t === on.lines[i]) && (on.li[5] === on.lines[5] || on.li[5].length > 0);
        const rv7 = on.rv7 === on.want && on.hide === 1 && /蓋著/.test(on.rv7) && on.rv7Lines === 1 && on.rv7Fs >= 11 && on.order.indexOf('rl') === 0 && on.order.indexOf('rv7') === 1 && off.rv7 === null;
        const rlu = !!on.rlu && on.rlu.includes('第 2 輪起挑五張上場') && on.rlu.includes(`休息 ${on.n} 手`) && on.n === 3 && !!off.rlu && !/休息/.test(off.rlu) && off.rlu.includes('第 4 輪起挑五張上場');
        const fits = x => !!x && x.help.b <= x.vh + 0.05 && x.help.y >= 0 && x.sc === 0 && x.msc <= 0;
        const fit = fits(on) && fits(off) && fits(onL) && fits(offL) && onL.learned >= 6 && offL.learned === onL.learned && onL.rv7 === on.rv7 && onL.rlu === on.rlu && J(onL.li) === J(on.li);
        record('V15', size, six && rv7 && rlu && fit && !errs(page).length,
          `v7 的一趟第 7 位的規則卡：六行 ${on.li.length} 行、前五行逐字＝C.rules.lines ${on.li.slice(0, 5).every((t, i) => t === on.lines[i])}、六行跟 v7 全關那一趟逐字相同 ${J(on.li) === J(off.li)} ${six}；六行正下方 .rv7「${on.rv7}」＝ruleBacksHide（這一趟的快照 backs.hide ${on.hide}） ${on.rv7 === on.want}（${on.rv7Fs}px、${on.rv7Lines} 行、順序 ${J(on.order)}）、v7 全關沒有 ${off.rv7 === null} ${rv7}；` +
          `上場那一段「${on.rlu}」（休息 ${on.n} 手＝run.v7.rest.n）、v7 全關「${off.rlu}」 ${rlu}；規則卡 ${J([on.help.x, on.help.y, on.help.w, on.help.h])}（下緣 ${on.help.b} ≤ ${on.vh}）、會捲的元素 ${on.sc} 個、整張多出 ${on.msc}px；` +
          `最長的樣子（學會的小卡 ${onL.learned} 張全亮）${J([onL.help.w, onL.help.h])}（下緣 ${onL.help.b} ≤ ${onL.vh}、還剩 ${Math.round((onL.vh - onL.help.b) * 10) / 10}px）、會捲的 ${onL.sc} 個、整張多出 ${onL.msc}px；v7 全關 ${J([off.help.w, off.help.h])}、會捲的 ${off.sc} 個，最長 ${J([offL.help.w, offL.help.h])}（下緣 ${offL.help.b}、小卡 ${offL.learned} 張、整張多出 ${offL.msc}px） ${fit}；${errTxt(page)}`);
      }
      if (want('V15b')) {
        // 挑王牌面板（v7 的一趟與 v7 全關各開一次新的一趟）
        const aceLook = async q => { let a = null; await newRunFlow(page, { relics: [], acePanel: true, q, onAce: async pg => { a = await C(pg, () => ({ lv: (document.querySelector('.lb-sheet.apxpick .apx-lv') || {}).textContent || null, enc: (document.querySelector('.lb-sheet.apxpick .apx-enc') || {}).textContent || null, encVis: !!(document.querySelector('.lb-sheet.apxpick .apx-enc') && document.querySelector('.lb-sheet.apxpick .apx-enc').offsetParent && !document.querySelector('.lb-sheet.apxpick .apx-enc').hidden), v7: !!window.__lab.run.v7, lvs: window.__lab.run.aceLvs || null })); } }); return a; };
        const aOn = await aceLook(Q('&fast=1')), aOff = await aceLook(Q('&fast=1&v7=0'));
        const core = on.line ? on.line.slice(on.line.indexOf('：') + 1) : null;
        const rOk = !!core && !!on.renc && on.renc.includes(core) && off.renc === null && !on.lvs;
        const pOk = !!aOn && aOn.v7 && !!aOn.lv && !/學會翻面/.test(aOn.lv) && aOn.encVis && !!aOn.enc && aOn.enc.includes(core) && !!aOff && !aOff.v7 && !!aOff.lv && /下一級：學會翻面/.test(aOff.lv) && !(aOff.encVis && aOff.enc && aOff.enc.includes(core));
        const iOk = !!ciOn && ciOn.open && !!ciOn.enc && ciOn.enc.includes(core) && !!ciOff && ciOff.open && !ciOff.enc;
        record('V15b', size, rOk && pOk && iOk && !errs(page).length,
          `v7 的一趟（a4）、名盤 ${on.aid} Lv1：E.encoreLine(v7AbilityOf(…, 1).encore)＝「${on.line}」；規則卡翻面那一段「${on.renc}」含那一句 ${!!core && !!on.renc && on.renc.includes(core)}、v7 全關同樣 Lv1 沒有那一段 ${off.renc === null} ${rOk}；` +
          `挑名盤面板：v7「${aOn && aOn.lv}」（沒有「學會翻面」）、翻面那行「${aOn && aOn.enc}」看得到 ${aOn && aOn.encVis}；v7 全關「${aOff && aOff.lv}」、翻面那行「${aOff && aOff.enc}」 ${pOk}；` +
          `名盤資訊（包包點名盤）：v7「${ciOn && ciOn.enc}」、v7 全關 ${ciOff && (ciOff.enc === null ? '沒有翻面那一行' : '「' + ciOff.enc + '」')}（開得起來 ${ciOn && ciOn.open}／${ciOff && ciOff.open}） ${iOk}；${errTxt(page)}`);
      }
    } catch (e) { for (const n of ['V15', 'V15b']) if (want(n) && !results.some(r => r.n === n && r.size === size)) record(n, size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V16 老闆第一次講色背那句（畫面第四段 k；一輩子一次）
  if (want('V16')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40 }, seen: { v7backs: false } });
      // 12-10 回饋六：客人開場白等玩家點了才收，老闆這一句排在它後面（真人玩不再 2.6 秒蓋過去）→ 先確認它還沒出、點掉客人那一句
      const gOn = await page.waitForSelector('.ds-say.wait:not(.owner)', { timeout: 9000 }).then(() => true, () => false);
      await sleep(3000);
      const early = await C(page, () => document.querySelectorAll('.ds-say.owner.v7s').length);
      const gTap = gOn && await tapSay(page, '.ds-say.wait:not(.owner)', 2000);
      const sayOn = await page.waitForSelector('.ds-say.owner.v7s', { timeout: 9000 }).then(() => true, () => false);
      await sleep(400);
      const look = () => C(page, () => {
        const R = e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, r: Math.round(r.right * 10) / 10, b: Math.round(r.bottom * 10) / 10 }; };
        const say = document.querySelector('.ds-say.owner.v7s'), bk = document.querySelector('.dl .v7bk'), pt = document.querySelector('.dl .v7bk.pt');
        const all = [...document.querySelectorAll('.ds-say, .ds-tag')]; all.forEach(e => { e.style.pointerEvents = 'auto'; });
        const sr = say && say.getBoundingClientRect();
        const hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!(e && say && (e === say || say.contains(e))); };
        const own = say ? { mid: hit(sr.left + sr.width / 2, sr.top + sr.height / 2), right: hit(sr.right - 3, sr.top + sr.height / 2), left: hit(sr.left + 3, sr.top + sr.height / 2) } : null;
        all.forEach(e => { e.style.pointerEvents = ''; });
        const bf = pt ? getComputedStyle(pt, '::before') : null, br = bk && bk.getBoundingClientRect(), slot = document.querySelector('.dl .slot.e'), sl = slot && slot.getBoundingClientRect();
        const tip = document.querySelector('#tutTip .tut-tip');
        return { say: say ? { tx: say.textContent, cls: say.className, z: getComputedStyle(say).zIndex, box: R(say), fs: parseFloat(getComputedStyle(say).fontSize), vw: innerWidth } : null, own,
          others: [...document.querySelectorAll('.ds-say:not(.v7s)')].map(e => e.textContent), tags: [...document.querySelectorAll('.ds-tag')].map(e => ({ z: getComputedStyle(e).zIndex, box: R(e) })),
          tip: !!(tip && !tip.hidden), pt: !!pt, bf: bf ? { c: bf.content, bw: bf.borderTopWidth, bc: bf.borderTopColor, an: bf.animationName, it: bf.animationIterationCount, du: bf.animationDuration, pe: bf.pointerEvents, l: bf.left, t: bf.top } : null,
          bk: br ? R(bk) : null, slot: sl ? R(slot) : null, slotOv: slot ? getComputedStyle(slot).overflow : null, open: window.DipLabDuel.debug().open, n: window.DipLabDuel.api().view().n,
          seen: !!(JSON.parse(localStorage.getItem('dipGameLab_v1')).seen || {}).v7backs, want: window.DipLabContent.v7.ui.ownerBacksHide };   // 出貨值＝蓋一張的一趟：講「…蓋著的要猜。」（hide 0 的一趟照舊句：V20c）
      });
      const a = await look();
      await sleep(4200);                                  // 閃完三下（3.6 秒）還在
      const a2 = await look();
      // 打開一張 → 泡泡與框都還在
      const act = await anyAct(page);
      await tapAt(page, `.dl-p .tiles .tile[data-i="${act.i}"] .cvw`); await sleep(500);
      const b = await look();
      // 減少動態：框照有、不閃
      await page.emulateMedia({ reducedMotion: 'reduce' }); await sleep(120);
      const rm = await look();
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      // 丟第一手 → 泡泡收掉、框收掉、記成看過
      await throwHold(page, act);
      const c = await look();
      await tapGo(page);
      const c2 = await look();
      // 下一場（打完這位 → 戰利品不收 → 下一位）：不再說
      await C(page, () => window.__lab.forceWin());
      await passLoot(page, {});
      await waitScreen(page, 'night', 20000); await sleep(900);
      await luGo(page);
      await tapReady(page, '.lb-night [data-a=go]');
      const d2ok = await duelReady(page, 30000);
      await sleep(5200);
      const d2 = await look();
      const pos2 = await C(page, () => window.__lab.run.idx + 1 + ((window.__lab.run.round || 1) - 1) * 5);
      const sayOk = ok && gOn && early === 0 && gTap && sayOn && !!a.say && a.say.tx === a.want && /(^|\s)owner(\s|$)/.test(a.say.cls) && a.say.z === '7' && a.own.mid && a.own.right && a.own.left && a.say.box.x >= 0 && a.say.box.r <= a.say.vw + 0.05 && a.say.box.y >= 0 && a.say.fs >= 11 && !a.others.length && !a.tip && a.tags.every(t => +t.z < 7);
      const ptOk = a.pt && !!a.bf && a.bf.bw === '2px' && a.bf.bc === 'rgb(240, 199, 94)' && a.bf.an === 'dlBlink' && a.bf.it === '3' && a.bf.du === '1.2s' && a.bf.pe === 'none' && a2.pt && !!a2.say && !a2.seen;
      const openOk = b.open != null && !!b.say && b.pt && !b.seen;
      const rmOk = rm.pt && !!rm.bf && rm.bf.an === 'none' && rm.bf.bw === '2px' && !!rm.say;
      const thrownOk = !c.say && !c.pt && c.seen && !c2.say && !c2.pt;
      const nextOk = d2ok && !d2.say && !d2.pt && d2.seen && !!d2.bk;
      // 舊規則的一趟（v7 全關）、序章那一場：不說，老闆泡泡的 z-index 照舊
      const off = await (async () => {
        await toDuel(page, { q: Q('&v7=0'), seed: { v7: '0', autoNext: false, hp: 40, maxHp: 40 }, seen: { v7backs: false } });
        await sleep(5200);
        return C(page, () => { const host = document.querySelector('.ds-say, .ds-tag'), box = host ? host.parentNode : document.body, t = document.createElement('div'); t.className = 'ds-say owner'; t.textContent = 'x'; box.appendChild(t);
          const z = getComputedStyle(t).zIndex; t.className = 'ds-say owner v7s'; const z7 = getComputedStyle(t).zIndex; t.remove();
          return { say: document.querySelectorAll('.ds-say.v7s').length, pt: document.querySelectorAll('.v7bk.pt').length, cls: document.querySelector('.dl').className, z, z7, seen: !!(JSON.parse(localStorage.getItem('dipGameLab_v1')).seen || {}).v7backs }; });
      })();
      const offOk = off.say === 0 && off.pt === 0 && !/(^|\s)v7r?(\s|$)/.test(off.cls) && off.z === '5' && off.z7 === '7' && !off.seen;
      await ctx.close();
      const p2 = await newPage(browser, w, h, { dpr: 1 });
      let pro = null;
      try {
        await openTitle(p2.page, Q('&fast=1'));
        await jsClick(p2.page, '[data-a=push]');
        const pd = await prologueToDuel(p2.page, 'direct');
        await duelReady(p2.page, 30000); await sleep(5200);
        pro = await C(p2.page, () => ({ say: document.querySelectorAll('.ds-say.v7s').length, pt: document.querySelectorAll('.v7bk.pt').length, cls: (document.querySelector('.dl') || {}).className || null, v7: !!(window.__lab.run && window.__lab.run.v7), pro: !!(window.__lab.run && window.__lab.run.prologue), seen: !!((JSON.parse(localStorage.getItem('dipGameLab_v1')).seen || {}).v7backs) }));
        pro.ok = !!pd && pro.cls != null && pro.say === 0 && pro.pt === 0 && !/(^|\s)v7r?(\s|$)/.test(pro.cls) && !pro.seen;
      } catch (e) { pro = { ok: false, err: e.message }; }
      const perr = errs(p2.page).length;
      await p2.ctx.close();
      record('V16', size, sayOk && ptOk && openOk && rmOk && thrownOk && nextOk && offOk && pro.ok && !errs(page).length && !perr,
        `第 7 位（還沒聽過）：客人開場白等點 ${gOn}（3 秒不點、老闆那句 ${early} 個）、點掉 ${gTap} 之後老闆泡泡 ${sayOn}「${a.say && a.say.tx}」＝ownerBacksHide（蓋一張的一趟） ${!!a.say && a.say.tx === a.want}、class「${a.say && a.say.cls}」z ${a.say && a.say.z}（名牌 z ${J(a.tags.map(t => t.z))}）、${a.say && J([a.say.box.x, a.say.box.y, a.say.box.w, a.say.box.h])}、${a.say && a.say.fs}px、中心／左緣／右緣點到的是它自己 ${J(a.own)}、這時沒有別的泡泡與小提示 ${!a.others.length && !a.tip} ${sayOk}；` +
        `色背金框 .v7bk.pt ${a.pt}：::before 框 ${a.bf && a.bf.bw} ${a.bf && a.bf.bc}、${a.bf && a.bf.an} ${a.bf && a.bf.du}×${a.bf && a.bf.it}、不吃點擊 ${a.bf && a.bf.pe}；色背 ${a.bk && J([a.bk.x, a.bk.y, a.bk.w, a.bk.h])}（他那格 ${a.slot && J([a.slot.x, a.slot.y, a.slot.w, a.slot.h])} overflow ${a.slotOv}）；4.2 秒後泡泡與框都還在、還沒記 seen ${a2.pt && !!a2.say && !a2.seen} ${ptOk}；` +
        `打開一張（${b.open}）→ 泡泡與框都在 ${openOk}；減少動態 → 框照有（${rm.bf && rm.bf.bw}）、不閃（${rm.bf && rm.bf.an}） ${rmOk}；丟第一手 → 泡泡 ${!!c.say}、框 ${c.pt}、save.seen.v7backs ${c.seen}（點繼續之後一樣沒有 ${!c2.say && !c2.pt}） ${thrownOk}；` +
        `下一場（第 ${pos2} 位、有色背 ${!!d2.bk}）等 5.2 秒：泡泡 ${!!d2.say}、框 ${d2.pt} ${nextOk}；舊規則的一趟（v7 全關、還沒聽過）：.v7s ${off.say}、金框 ${off.pt}、seen ${off.seen}、老闆泡泡的 z-index ${off.z}（加 .v7s 才是 ${off.z7}） ${offOk}；` +
        `序章那一場：${pro.err ? 'exception ' + pro.err : `.dl「${pro.cls}」、.v7s ${pro.say}、金框 ${pro.pt}、seen ${pro.seen}`} ${pro.ok}；${errTxt(page)}`);
    } catch (e) { record('V16', size, false, 'exception ' + e.message); await ctx.close().catch(() => {}); }
  }

  // ---------------------------------------------------------------- V17 試玩面板「v7」那一段（畫面第四段 l；只有預覽站／?try=1 有）
  if (want('V17')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const q = Q('&fast=1&try=1');
      const openTry = async () => { if (!(await page.$('.lb-try'))) await jsClick(page, '.lb-try-chip'); await page.waitForSelector('.lb-try [data-t]', { timeout: 5000 }).catch(() => {}); await sleep(200); };
      const tryLook = () => C(page, () => { const P = document.querySelector('.lb-try'), U = window.DipLabContent.v7.ui, T = window.DipLabContent.tryKit.ui;
        const bs = [...document.querySelectorAll('.lb-try [data-t^="v7_"]')].map(b => { const r = b.getBoundingClientRect(), sub = b.querySelector('.sub'); return { t: b.dataset.t, h: Math.round(r.height * 10) / 10, w: Math.round(r.width * 10) / 10, fs: parseFloat(getComputedStyle(b).fontSize), sfs: sub ? parseFloat(getComputedStyle(sub).fontSize) : 0, big: b.firstChild.textContent, sub: sub ? sub.textContent : '', ow: b.scrollWidth > b.clientWidth + 1 }; });
        const first = P ? P.querySelector('.sec') : null, back = P ? P.querySelector('[data-t=back] .sub') : null, r = window.__lab.run;
        return { bs, sec: first ? first.textContent : null, secWant: U.trySec, firstBtn: P && P.querySelector('[data-t]:not(.x)') ? [...P.querySelectorAll('[data-t]')].filter(b => !b.classList.contains('x'))[0].dataset.t : null, backSub: back ? back.textContent : null, v7Back: U.backSub, oldBack: T.backSub, v7Hands: U.handsLu, oldHands: T.handsLu,
          restN: window.DipLabContent.v7.rest.n, main: JSON.stringify(window.DipLabContent.v7.decks.main), off: window.DipLabContent.v7.decks.off, late: JSON.stringify(window.DipLabContent.v7.arc.late), run: r ? { v7: !!r.v7, pos: r.pos, rest: r.v7 && r.v7.rest ? r.v7.rest.n : null, main: r.v7 && r.v7.decks ? JSON.stringify(r.v7.decks.main) : null, off: r.v7 && r.v7.decks ? r.v7.decks.off : null, late: r.v7 && r.v7.arc ? JSON.stringify(r.v7.arc.late) : null, seed: r.seedKey } : null }; });
      const duelLook = () => C(page, () => { const dl = document.querySelector('.dl'), se = document.querySelector('.dl .slot.e'), r = window.__lab.run, v = window.DipLabDuel.api().view();
        return { cls: dl ? dl.className : null, slotE: se ? se.innerText.replace(/\s+/g, ' ').trim() : '', backs: document.querySelectorAll('.dl .v7bk .bk[data-a]').length, pos: r.pos, v7: !!r.v7, foe: r.duelEnemy, seed: r.seedKey, n: v.n, restN: v.restN || null, rest: v.rest || null }; });
      // 沒帶 ?try=1：沒有試玩小鈕
      await openTitle(page, Q('&fast=1'));
      const noChip = await C(page, () => document.querySelectorAll('.lb-try-chip').length);
      await openTitle(page, q);
      await page.waitForSelector('.lb-try-chip', { timeout: 8000 }).catch(() => {});
      await openTry();
      const p0 = await tryLook();
      const KEYS = ['v7_backs', 'v7_lu', 'v7_relic', 'v7_flip', 'v7_off', 'v7_rest', 'v7_hide'];   // 第七顆「色背：剛拿的蓋著／全亮」（12-10 回饋七；細節在 V20d）
      const U = await C(page, () => window.DipLabContent.v7.ui);
      const panelOk = J(p0.bs.map(b => b.t)) === J(KEYS) && p0.bs.every(b => b.h >= 44 && b.fs >= 11 && b.sfs >= 11 && !b.ow && b.big && b.sub) && p0.sec === p0.secWant && p0.firstBtn === 'v7_backs' && /休息 3 手/.test(p0.bs[5].big) && p0.bs[0].big === U.tryBacks && p0.bs[0].sub === U.tryBacksSub && p0.restN === 3;
      // 色背直接開打（新帳號、標題畫面：不用重新整理）
      await jsClick(page, '.lb-try [data-t=v7_backs]');
      const d1ok = await duelReady(page, 40000); await sleep(700);
      const d1 = await duelLook();
      const backsOk = d1ok && /(^|\s)v7(\s|$)/.test(d1.cls) && d1.v7 && d1.pos === 3 && d1.backs >= 1;
      // v7 全關對照（對決中按＝先開好新的一趟再重新整理）：同一個種子、同一位客人、舊畫面
      await openTry(); await jsClick(page, '.lb-try [data-t=v7_off]');
      await page.waitForFunction(() => window.__lab && window.__lab.screen() === 'duel' && window.__lab.run && !window.__lab.run.v7 && window.DipLabDuel && window.DipLabDuel.api() && document.querySelector('.dl .slot.e'), null, { timeout: 40000 }).catch(() => {});
      await duelReady(page, 20000); await sleep(700);
      const d2 = await duelLook();
      await openTry(); const p2 = await tryLook();
      const offOk = d2.cls != null && !/(^|\s)v7r?(\s|$)/.test(d2.cls) && !d2.v7 && /[?？]/.test(d2.slotE) && d2.backs === 0 && d2.pos === 3 && d2.foe === d1.foe && d2.seed === d1.seed && p2.backSub === p2.oldBack;
      // 休息 3 手 → 2 手（面板重開、字跟著換；TUNING §5c 那一組鍵一起換）
      await jsClick(page, '.lb-try [data-t=v7_rest]'); await sleep(300);
      const p3 = await tryLook();
      const restOk = /休息 2 手/.test((p3.bs[5] || {}).big || '') && /換 3 手/.test((p3.bs[5] || {}).big || '') && p3.restN === 2 && p3.main === '[[5,4,5],[0,6,6]]' && p3.off === 2 && /"atkAdd":3/.test(p3.late) && /"feintStep":0.04/.test(p3.late);
      // 第 6 位：挑五張上場（對決中按＝重新整理）→ 這一趟的快照是休息 2 手那一組；重新整理後面板回到 3 手
      await jsClick(page, '.lb-try [data-t=v7_lu]');
      await page.waitForFunction(() => window.__lab && window.__lab.screen() === 'night' && window.__lab.run && window.__lab.run.v7 && window.__lab.run.pos === 6 && document.querySelector('.lb-lurow.v7'), null, { timeout: 40000 }).catch(() => {});
      await sleep(900);
      await openTry(); const p4 = await tryLook();
      const lu = await C(page, () => { const row = document.querySelector('.lb-lurow.v7'); return { row: !!row, n: row ? row.querySelectorAll('.lb-ct, .cv, img').length : 0, sw: !!document.querySelector('.lb-lurow.v7[data-a=luSwap]'), sheet: !!document.querySelector('#panel > .lb-sheet') }; });
      const luOk = lu.row && lu.sw && !lu.sheet && p4.run && p4.run.v7 && p4.run.pos === 6 && p4.run.rest === 2 && p4.run.main === '[[5,4,5],[0,6,6]]' && p4.run.off === 2 && /"atkAdd":3/.test(p4.run.late || '') && p4.restN === 3 && /休息 3 手/.test(p4.bs[5].big) && p4.backSub === p4.v7Back;
      // v7 的一趟（b3、第 2 輪）：舊的「手牌張數」那一顆出的那句＝C.v7.ui.handsLu
      await jsClick(page, '.lb-try [data-t=hands]');
      const hToast = await page.waitForFunction(t => [...document.querySelectorAll('.lb-toast')].some(e => e.textContent.includes(t)), p4.v7Hands, { timeout: 8000 }).then(() => true, () => false);
      await sleep(400);
      // 開打：這一場休息 2 手；規則卡那句也是 2 手
      await page.waitForFunction(() => !document.querySelector('.lb-toast:not(.out)'), null, { timeout: 8000 }).catch(() => {});
      await tapReady(page, '.lb-night [data-a=go]');
      const d3ok = await duelReady(page, 40000); await sleep(600);
      const d3 = await duelLook();
      await jsClick(page, '#top [data-a=help]'); await page.waitForSelector('.lb-rules .rlu', { timeout: 5000 }).catch(() => {}); await sleep(300);
      const rlu = await C(page, () => { const e = document.querySelector('.lb-rules .rlu'); return e ? e.textContent : ''; });
      await C(page, () => { const b = document.querySelector('.lb-help [data-a=close], .lb-modal [data-a=close], .lb-help .x'); if (b) b.click(); }); await sleep(300);
      const rest2Ok = d3ok && d3.restN === 2 && /(^|\s)v7(\s|$)/.test(d3.cls) && /休息 2 手/.test(rlu);
      // 帶配件開打（對決中按＝重新整理）→ 第 1 位、帶一件面板三列
      await page.keyboard.press('Escape').catch(() => {});
      await openTry(); await jsClick(page, '.lb-try [data-t=v7_relic]');
      const carry = await page.waitForSelector('#panel > .lb-sheet.v7carry [data-r]', { timeout: 40000 }).then(() => true, () => false);
      await sleep(500);
      const cr = await C(page, () => { const r = window.__lab.run; return { rows: [...document.querySelectorAll('.lb-sheet.v7carry [data-r]')].map(b => b.dataset.r), pos: r.pos, relics: r.relics.slice(), ask: (r.carryAsk || []).slice(), restRun: r.v7 && r.v7.rest ? r.v7.rest.n : null }; });
      await jsClick(page, '.lb-sheet.v7carry [data-r]:nth-of-type(3)'); await sleep(200);
      await jsClick(page, '.lb-sheet.v7carry [data-a=ok]');
      await page.waitForFunction(() => !document.querySelector('.lb-sheet.v7carry') && window.__lab.run && !window.__lab.run.carryAsk, null, { timeout: 8000 }).catch(() => {});
      await sleep(700);
      const cr2 = await C(page, () => window.__lab.run.relics.slice());
      const relicOk = carry && cr.rows.length === 3 && cr.pos === 1 && cr.relics.length === 1 && J(cr.ask) === J(cr.rows) && cr2.length === 1 && cr2[0] === cr.rows[2] && cr.restRun === 3;
      // 翻面直接看一次（來客畫面按＝不用重新整理）→ 第 2 手、吐司寫這一手丟哪一張；照著丟＝翻面成立
      await openTry(); await jsClick(page, '.lb-try [data-t=v7_flip]');
      await page.waitForFunction(() => window.__lab && window.__lab.screen() === 'duel' && window.DipLabDuel && window.DipLabDuel.api() && (window.DipLabDuel.api().view() || {}).n === 2, null, { timeout: 40000 }).catch(() => {});
      await duelReady(page, 20000);
      const fToast = await page.waitForFunction(() => [...document.querySelectorAll('.lb-toast')].some(e => /翻面/.test(e.textContent)), null, { timeout: 8000 }).then(() => true, () => false);
      const f1 = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(), t = [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).find(x => /翻面/.test(x)) || '';
        let act = null; for (const a of E.legalActions(d).filter(x => !x.ace && !x.apex)) { const d2 = JSON.parse(JSON.stringify(d)); const evs = E.resolveTurn(d2, { i: a.i, attr: a.attr }, {}) || []; if (evs.some(e => e.t === 'encore')) { act = { i: a.i, attr: a.attr }; break; } }
        const c = act ? window.DipLabContent.cards[v.hand[act.i].id] : null;
        return { n: v.n, why: d.plan ? d.plan.why : null, enc: d.p.enc ? d.p.enc.state : null, used: !!d.p.aceUsed, act, toast: t, album: c ? c.album : null, attr: act ? { c: '經典', o: '冷門', h: '硬蕊' }[act.attr] : null, cls: document.querySelector('.dl').className, pos: window.__lab.run.pos, hp: [d.p.hp, d.p.max] }; });
      let f2 = null;
      if (f1.act) { await playHand(page, f1.act); f2 = await C(page, () => { const d = window.__lab.rawDuel(); return { enc: d.p.enc ? d.p.enc.state : null, used: !!d.p.aceUsed, log: (d.log || []).map(x => x.enc ? x.enc.src : null) }; }); }
      const flipOk = f1.n === 2 && f1.why === 'read' && f1.enc === 'wait' && f1.used && !!f1.act && fToast && f1.toast.includes('《' + f1.album + '》') && f1.toast.includes(f1.attr) && /(^|\s)v7(\s|$)/.test(f1.cls) && !!f2 && f2.enc === 'hit' && !f2.used;
      record('V17', size, noChip === 0 && panelOk && backsOk && offOk && restOk && luOk && hToast && rest2Ok && relicOk && flipOk && !errs(page).length,
        `不帶 ?try=1：試玩小鈕 ${noChip} 個；面板最上面一段「${p0.sec}」七顆 ${J(p0.bs.map(b => b.t))}：高 ${J(p0.bs.map(b => b.h))}（≥44）、寬 ${p0.bs[0] && p0.bs[0].w}、字 ${J(p0.bs.map(b => b.fs))}／小字 ${J(p0.bs.map(b => b.sfs))}（≥11）、沒有超出 ${p0.bs.every(b => !b.ow)}、休息那一顆「${p0.bs[5] && p0.bs[5].big}」 ${panelOk}；` +
        `色背直接開打：第 ${d1.pos} 位、.dl「${d1.cls}」、色背 ${d1.backs} 張 ${backsOk}；v7 全關對照（對決中按、重新整理後接著做）：第 ${d2.pos} 位、同一位客人 ${d2.foe === d1.foe}（${d2.foe}）、.dl「${d2.cls}」、他那格「${d2.slotE.slice(0, 8)}」、舊的一趟面板「換輪回耐聽」小字＝C.tryKit.ui ${p2.backSub === p2.oldBack} ${offOk}；` +
        `按休息那一顆：「${p3.bs[5] && p3.bs[5].big}」、content rest.n ${p3.restN}、decks.main ${p3.main}、decks.off ${p3.off}、arc.late ${p3.late} ${restOk}；` +
        `第 6 位挑五張上場（重新整理後）：上場列 ${lu.row}（「換」${lu.sw}、沒自己跳面板 ${!lu.sheet}）、這一趟的快照 rest ${p4.run && p4.run.rest}／main ${p4.run && p4.run.main}／off ${p4.run && p4.run.off}、面板回到「${p4.bs[5] && p4.bs[5].big}」（content ${p4.restN}）、「換輪回耐聽」小字＝C.v7.ui.backSub ${p4.backSub === p4.v7Back} ${luOk}；` +
        `「手牌張數」那一顆出的那句＝C.v7.ui.handsLu「${p4.v7Hands}」 ${hToast}；開打：view().restN ${d3.restN}、規則卡「${rlu.slice(-12)}」 ${rest2Ok}；` +
        `帶配件開打（重新整理後）：第 ${cr.pos} 位帶一件面板 ${carry}、三列 ${J(cr.rows)}＝run.carryAsk ${J(cr.ask) === J(cr.rows)}、先帶 ${J(cr.relics)}、挑第三列 → ${J(cr2)}、這一趟休息 ${cr.restRun} 手（重新整理回出貨值） ${relicOk}；` +
        `翻面直接看一次：第 ${f1.pos} 位第 ${f1.n} 手、他這一手 ${f1.why}、名盤用過 ${f1.used}（翻面在等 ${f1.enc}）、聲望 ${J(f1.hp)}、吐司「${f1.toast}」寫的＝會翻面的那一步（${f1.album}／${f1.attr}） ${fToast}；照著丟 → 翻面 ${f2 && f2.enc}、名盤又能用 ${f2 && !f2.used} ${flipOk}；${errTxt(page)}`);
    } catch (e) { record('V17', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V18 正式站保護：hostname 是 dipvinyl.tw 時試玩面板與「v7」那一段不會出現
  if (want('V18')) {
    try {
      const local = new URL(URL0).origin, pathQ = new URL(URL0).pathname;
      // 開一頁、把 host 的請求改由本機伺服器回（只換 hostname，程式是同一份）；pre＝頁面程式跑之前先在那個網域塞 sessionStorage
      const probe = async (host, qs, o = {}) => {
        const { ctx, page } = await newPage(browser, w, h);
        await ctx.route(u => u.hostname === host, async route => {
          const u = new URL(route.request().url());
          try { const r = await ctx.request.get(local + u.pathname + u.search); await route.fulfill({ status: r.status(), headers: r.headers(), body: await r.body() }); } catch (_) { await route.abort().catch(() => {}); }
        });
        if (o.ss) await page.addInitScript(v => { try { if (!sessionStorage.getItem('__v18')) { sessionStorage.setItem('__v18', '1'); sessionStorage.setItem('dipGameLab_try', v); } } catch (_) {} }, o.ss);
        let out = null;
        try {
          await page.goto(`https://${host}${pathQ}${qs}`, { waitUntil: 'domcontentloaded' });
          await page.waitForSelector('[data-a=push],[data-a=cont]', { state: 'visible', timeout: 15000 });
          await page.waitForFunction(() => !document.body.classList.contains('stage-wait'), null, { timeout: 8000 }).catch(() => {});
          await sleep(o.wait || 2500);
          if (o.open && (await page.$('.lb-try-chip'))) { await jsClick(page, '.lb-try-chip'); await page.waitForSelector('.lb-try [data-t]', { timeout: 5000 }).catch(() => {}); await sleep(200); }
          out = await C(page, () => { const U = window.DipLabContent.v7.ui; return { host: location.hostname, chip: document.querySelectorAll('.lb-try-chip').length, panel: document.querySelectorAll('.lb-try').length, v7btn: document.querySelectorAll('[data-t^="v7_"]').length,
            lab: typeof window.__lab, ss: (() => { try { return sessionStorage.getItem('dipGameLab_try'); } catch (_) { return 'x'; } })(), run: !!JSON.parse(localStorage.getItem('dipGameLab_v1') || '{}').run,
            title: !!document.querySelector('[data-a=push],[data-a=cont]'), duel: !!document.querySelector('.dl'), sec: (document.body.innerText || '').includes(U.trySec), v7cls: [...document.querySelectorAll('*')].filter(e => e.classList && [...e.classList].some(c => /^v7/.test(c))).length }; });
          out.errs = errs(page).length;
        } catch (e) { out = { err: e.message }; }
        await ctx.close();
        return out;
      };
      const clean = x => !!x && !x.err && x.chip === 0 && x.panel === 0 && x.v7btn === 0 && !x.sec && x.title && !x.duel && !x.run && x.v7cls === 0 && x.errs === 0;
      const a = await probe('dipvinyl.tw', '?try=1');                                           // 正式站帶 ?try=1
      const b = await probe('www.dipvinyl.tw', '?try=1');                                       // www 也一樣
      const c = await probe('dipvinyl.tw', '?try=1', { ss: 'v7go:backs', wait: 6000 });         // 預先塞好試玩的接續指令：不會被執行
      const d = await probe('dipvinyl.tw', '');                                                 // 什麼都不帶
      const e = await probe('v7-fun.dip-vinyl-shop.pages.dev', '', { open: true });             // 對照：預覽站不帶 ?try 就有小鈕、點開有 v7 七顆
      const prodOk = clean(a) && a.host === 'dipvinyl.tw' && a.lab === 'undefined' && clean(b) && b.host === 'www.dipvinyl.tw' && b.lab === 'undefined' && clean(d) && d.lab === 'undefined';
      const ssOk = clean(c) && c.ss === 'v7go:backs' && c.lab === 'undefined';
      const ctlOk = !!e && !e.err && e.chip === 1 && e.panel === 1 && e.v7btn === 7 && e.sec && e.lab === 'object';
      record('V18', size, prodOk && ssOk && ctlOk,
        `dipvinyl.tw?try=1：小鈕 ${a && a.chip}、面板 ${a && a.panel}、v7 的鈕 ${a && a.v7btn}、__lab ${a && a.lab}、v7 的 class ${a && a.v7cls}、錯誤 ${a && a.errs}${a && a.err ? '（' + a.err + '）' : ''}；www.dipvinyl.tw?try=1：小鈕 ${b && b.chip}、v7 的鈕 ${b && b.v7btn}、__lab ${b && b.lab}；` +
        `不帶參數：小鈕 ${d && d.chip}、__lab ${d && d.lab} ${prodOk}；預先塞 sessionStorage「v7go:backs」再開（等 6 秒）：還在標題 ${c && c.title}、沒進對決 ${c && !c.duel}、沒開出一趟 ${c && !c.run}、指令原封不動「${c && c.ss}」 ${ssOk}；` +
        `對照 ${e && e.host}（不帶 ?try）：小鈕 ${e && e.chip}、點開面板 ${e && e.panel}、v7 的鈕 ${e && e.v7btn}、段名看得到 ${e && e.sec}、__lab ${e && e.lab} ${ctlOk}${e && e.err ? '（' + e.err + '）' : ''}`);
    } catch (e) { record('V18', size, false, 'exception ' + e.message); }
  }

  // ---------------------------------------------------------------- V19 新帳號真的走完序章（店主 12-10 試玩回饋一、五；dev/v7/ui/FEEDBACK-1.md）
  //   一：序章那一趟開局就有 v7 快照；序章那一場照舊（對決沒有快照、舊畫面）；打完領獎（掉的那張、老闆送的配件＝E.relicInfo）；第 1 位＝色背、老闆那句剛好一次
  //   五：猜中＝吐司（O8r「……你眼光真不錯。」開口那一刻）、這一趟開局多 C.guessBonus.money；猜錯＝什麼都沒有。12-13（v9 回饋五）：老闆另外那一句「猜中的有賞。」拿掉，兩邊都不准念
  if (want('V19')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    const p2 = await newPage(browser, w, h, { dpr: 1 });
    try {
      // 收集器：對白框念過的每一句（逐句最後的樣子）、出現過的吐司、老闆講色背那個泡泡出現幾次
      const collect = pg => C(pg, () => {
        const E = window.DipLabEngine, K = window.DipLabContent, T = ['hall', 'pearl', 'heresy'], seed = new URLSearchParams(location.search).get('seed');
        const g = window.__g = { lines: [], toasts: [], toastAt: [], backs: 0 }, seenT = new Set(), seenB = new Set();
        new MutationObserver(() => {
          document.querySelectorAll('.lb-toast').forEach(t => { if (!seenT.has(t)) { seenT.add(t); g.toasts.push(t.textContent); g.toastAt.push([window.__lab.beat || null, ((document.querySelector('.lb-dq .tx') || {}).textContent || '').length]); } });   // toastAt：吐司出現那一刻對白框在哪一句、已經打了幾個字
          document.querySelectorAll('.ds-say.owner.v7s').forEach(t => { if (!seenB.has(t)) { seenB.add(t); g.backs++; } });
          const tx = document.querySelector('.lb-dq .tx'), s = tx ? tx.textContent : '';
          if (s) { const L = g.lines, last = L[L.length - 1]; if (last != null && s.startsWith(last)) L[L.length - 1] = s; else if (last == null || !last.startsWith(s)) L.push(s); }
        }).observe(document.body, { childList: true, subtree: true, characterData: true });
        const tier = T[E.fnv1a32(seed + '#tonight') % 3], n = E.guessBonusOf(K);
        const PB = K.script.prologue, byId = id => PB.find(b => b.id === id) || {};
        return { tier, wrong: T.find(t => t !== tier), start: K.economy.start, bonus: n, gone: '「猜中的有賞。」', hasO8g: PB.some(b => b.id === 'O8g' || /猜中的有賞/.test(typeof b.text === 'string' ? b.text : '')), o8r: byId('O8r').text, o9: byId('O9').text,
          toast: K.guessBonus.toast.replace('{n}', E.moneyText(n)), ownerBacks: K.v7.ui.ownerBacksHide,                                    // 出貨值＝蓋一張的一趟：老闆講「…蓋著的要猜。」
          rulesOn: Object.keys(K.v7.rules).filter(k => K.v7.rules[k] === true).length, save: !!JSON.parse(localStorage.getItem('dipGameLab_v1') || '{}').run };
      });
      const runLook = pg => C(pg, () => { const r = window.__lab.run, g = window.__g; return r ? { money: r.money, guess: 'guess' in r ? r.guess : null, pro: r.prologue, v7: !!r.v7, rules: r.v7 ? Object.keys(r.v7.rules).filter(k => r.v7.rules[k]).length : 0,
        lines: g.lines.slice(), toasts: g.toasts.slice(), toastAt: g.toastAt.slice() } : null; });
      // ---- 猜錯的那一位（另一頁；到挑完王牌為止）----
      await openTitle(p2.page, Q('&fast=1'));
      const K2 = await collect(p2.page);
      await jsClick(p2.page, '[data-a=push]');
      const w0 = await prologueToDuel(p2.page, 'direct', K2.wrong, { until: 'acePicked' });
      await sleep(400);
      const W = await runLook(p2.page);
      const wrongOk = !!w0 && !!W && W.money === K2.start && W.guess === null && !W.lines.some(s => /猜中的有賞/.test(s)) && !W.toasts.some(s => s === K2.toast) && W.v7 && W.pro === 'pending';
      const perr = errs(p2.page).length;
      await p2.ctx.close();
      // ---- 猜中的那一位：新帳號（沒有存檔、不帶 &v7=0）----
      await openTitle(page, Q('&fast=1'));
      const K = await collect(page);
      await jsClick(page, '[data-a=push]');
      const a0 = await prologueToDuel(page, 'direct', K.tier, { until: 'acePicked' });
      await sleep(400);
      const A = await runLook(page);
      // 12-13（v9 回饋五）：「猜中的有賞。」拿掉（劇本沒有、對白框沒念過）；吐司剛好一次、出現那一刻對白框正在 O8r（字還沒打完）；「眼光真不錯」的下一句就是 O9
      const nLine = A ? A.lines.filter(s => /猜中的有賞/.test(s)).length : -1, nToast = A ? A.toasts.filter(s => s === K.toast).length : -1;
      const iR = A ? A.lines.indexOf(K.o8r) : -1, iT = A ? A.toasts.indexOf(K.toast) : -1, tAt = iT >= 0 ? A.toastAt[iT] : null;
      const guessOk = !!a0 && !!A && K.bonus === 500 && !K.hasO8g && K.toast === '猜中 +$500' && nLine === 0 && nToast === 1 && iR >= 0 && A.lines[iR + 1] === K.o9
        && !!tAt && tAt[0] === 'O8r' && tAt[1] < K.o8r.length && A.money === K.start + K.bonus && A.guess === K.bonus;
      const snapOk = !K.save && !!A && A.v7 && A.rules === K.rulesOn && A.rules === 11 && A.pro === 'pending';
      // ---- 序章那一場：舊規則、舊畫面 ----
      const d0 = await prologueToDuel(page, 'direct', K.tier);
      const dr0 = await duelReady(page, 30000); await sleep(1500);
      const cls0 = await v7Classes(page);
      const P = await C(page, () => { const dl = document.querySelector('.dl'), se = dl && dl.querySelector('.slot.e'), r = window.__lab.run, A = window.DipLabDuel.api(), v = (A && A.view()) || {};
        return { dl: dl ? dl.className : null, q: !!(se && se.querySelector('.esl .q')), bk: document.querySelectorAll('.dl .v7bk').length, dv7: !!(r.duel && r.duel.v7), hasBacks: 'eBacks' in v, pro: r.prologue, money: r.money, backs: window.__g.backs, scr: window.__lab.screen() }; });
      const proOk = !!d0 && dr0 && P.dl != null && !/(^|\s)v7r?(\s|$)/.test(P.dl) && !cls0.length && P.q && P.bk === 0 && !P.dv7 && !P.hasBacks && P.pro === 'pending' && P.backs === 0 && P.money === K.start + K.bonus;
      // ---- 打完：他走了、撿那張、老闆送配件（這時這一趟已經是 v7：配件的名字與說明＝E.relicInfo）----
      await C(page, () => window.__lab.forceWin());
      let RP = null, drop = null, night = false;
      for (let g = 0, t0 = Date.now(); g < 600 && Date.now() - t0 < 120000; g++) {
        const st = await C(page, () => ({ scr: window.__lab.screen(), sheet: [...document.querySelectorAll('#panel > .lb-sheet')].map(x => x.className).join('|'), arming: !!document.querySelector('#panel > .lb-sheet.arming, .lb-dq .menu.arming'),
          menu: document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt').length, nx: !!document.querySelector('.lb-dq .nx.on'), go: !!document.querySelector('.lb-night [data-a=go]'), pend: (window.__lab.run && window.__lab.run.pending && window.__lab.run.pending.type) || null }));
        if (st.scr === 'night' && st.go && !st.pend && !st.sheet) { night = true; break; }
        if (st.arming) { await sleep(120); continue; }
        if (/(^| )one( |$)/.test(st.sheet)) {
          if (!drop) drop = await C(page, () => { const r = window.__lab.run, p = r.pending || {}; return { id: (p.cards || [])[0] || null, kept: 'kept' in p, pro: r.prologue, bag0: r.bag.length, cls: [...document.querySelectorAll('#panel *')].filter(e => e.classList && [...e.classList].some(c => /^v7/.test(c))).length }; });
          await sleep(300); await tapReady(page, '#panel > .lb-sheet.one [data-i="0"]', 4000); await sleep(500); continue;
        }
        if (/(^| )relics( |$)/.test(st.sheet)) {
          if (!RP) RP = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent, ids = [...document.querySelectorAll('#panel > .lb-sheet.relics [data-r]')].map(b => b.dataset.r);
            return { ids, pend: ((r.pending || {}).relics || []).slice(), got: [...document.querySelectorAll('#panel > .lb-sheet.relics .lb-relic')].map(e => e.querySelector('.nm').firstChild.textContent + '｜' + e.querySelector('.ds').textContent),
              want: ids.map(id => { const x = E.relicInfo(Ct, id, r.v7); return x.name + '｜' + x.desc; }), old: ids.map(id => Ct.relics[id].name + '｜' + Ct.relics[id].desc), pro: r.prologue, have: r.relics.slice() }; });
          await sleep(300); await tapReady(page, '#panel > .lb-sheet.relics [data-r]', 4000); await sleep(600); continue;
        }
        if (st.menu) { await tapReady(page, '.lb-dq .lb-dqopt[data-i="0"]', 3000); await sleep(300); continue; }
        if (st.nx && st.scr !== 'night') { await jsClick(page, '.lb-dq'); await sleep(200); continue; }
        await sleep(200);
      }
      // 第 1 位開打前：老闆那句＋挑王牌面板（每份存檔一次；v6 第 3 段既有的）→ 照真玩家按「就帶這張」；只有一件配件＝不跳帶一件面板
      const ap = await page.waitForSelector('#panel > .lb-sheet.apxpick [data-a=ok]', { timeout: 10000 }).then(() => true, () => false);
      await sleep(500);
      const AP = ap ? await C(page, () => { const s = document.querySelector('#panel > .lb-sheet.apxpick'); return { cls: s.className, carry: /v7carry/.test(s.className) }; }) : null;
      if (ap) { await tapReady(page, '#panel > .lb-sheet.apxpick [data-a=ok]'); await page.waitForFunction(() => !document.querySelector('#panel > .lb-sheet.apxpick'), null, { timeout: 6000 }).catch(() => {}); }
      await sleep(1200);
      const sheetAfter = await C(page, () => [...document.querySelectorAll('#panel > .lb-sheet')].map(x => x.className).join('|'));
      const N = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent, S = JSON.parse(localStorage.getItem('dipGameLab_v1'));
        return { pos: r.pos, pro: r.prologue, bag: r.bag.slice(), relics: r.relics.slice(), major: r.relics.filter(id => E.relicInfo(Ct, id, r.v7) && /^boost_/.test(id)).length, seen: !!(S.seen || {}).v7backs, saved: !!(S.run && S.run.v7), hp: r.hp, maxHp: r.maxHp }; });
      const rewardOk = night && !!drop && !!drop.id && !drop.kept && drop.pro === 'done' && N.bag.includes(drop.id) && N.bag.length === drop.bag0 + 1 &&
        !!RP && RP.ids.length > 0 && J(RP.ids) === J(RP.pend) && J(RP.got) === J(RP.want) && RP.pro === 'done' && !RP.have.length && N.relics.length === 1 && N.relics[0] === RP.ids[0] && N.major <= 1 && N.pos === 1 && N.pro === 'done' && N.saved && N.hp === N.maxHp && ap && !!AP && !AP.carry && !sheetAfter;
      // ---- 第 1 位：色背、老闆那一句 ----
      await tapReady(page, '.lb-night [data-a=go]');
      const d1 = await duelReady(page, 30000);
      // 裁定 42：這支帶 ?fast=1，老闆分句帶過的三則小提示是計時的（各 5 秒、不吃點擊），舞台上那一句等它們走完才出來 → 等久一點。等點的版本在 V19w 量
      const sayOn = await page.waitForSelector('.ds-say.owner.v7s', { timeout: 30000 }).then(() => true, () => false);
      await sleep(500);
      const look = () => C(page, () => { const dl = document.querySelector('.dl'), r = window.__lab.run, A = window.DipLabDuel.api(), v = (A && A.view()) || {}, say = document.querySelector('.ds-say.owner.v7s'), bks = [...document.querySelectorAll('.dl .slot.e .v7bk .bk[data-k]')];
        return { dl: dl ? dl.className : null, bk: bks.length, bkTx: bks.map(e => (e.querySelector('.nm') || e).textContent.trim()), q: !!document.querySelector('.dl .slot.e .esl .q'), dv7: !!(r.duel && r.duel.v7), eBacks: (v.eBacks || []).length, say: say ? say.textContent : null, backs: window.__g.backs,
          pt: document.querySelectorAll('.dl .v7bk.pt').length, pos: r.pos, n: v.n, seen: !!((JSON.parse(localStorage.getItem('dipGameLab_v1')).seen || {}).v7backs) }; });
      const F = await look();
      const act = await anyAct(page);
      await throwHold(page, act);
      const F2 = await look();
      await tapGo(page);
      const firstOk = d1 && sayOn && /(^|\s)v7(\s|$)/.test(F.dl || '') && F.bk === 3 && F.eBacks === 3 && !F.q && F.dv7 && F.say === K.ownerBacks && F.backs === 1 && F.pt >= 1 && !F.seen && F.pos === 1 && F.bkTx.filter(t => /經典|冷門|硬蕊/.test(t)).length === 2 && F.bkTx.filter(t => t === '？').length === 1 && !F2.say && F2.seen;
      // ---- 第 2 位：色背照有、老闆那句不再說（整趟剛好一次）----
      await C(page, () => window.__lab.forceWin());
      await passLoot(page, {});
      await waitScreen(page, 'night', 20000); await sleep(900);
      await luGo(page);
      await tapReady(page, '.lb-night [data-a=go]');
      const d2 = await duelReady(page, 30000);
      await sleep(4000);
      const G = await look();
      const secondOk = d2 && G.pos === 2 && /(^|\s)v7(\s|$)/.test(G.dl || '') && G.bk === 3 && !G.say && G.backs === 1 && G.pt === 0;
      record('V19', size, guessOk && wrongOk && snapOk && proOk && rewardOk && firstOk && secondOk && !errs(page).length && !perr,
        `新帳號（沒有存檔 ${!K.save}、不帶 &v7=0）猜中（今晚＝${K.tier}）：劇本沒有 O8g ${!K.hasO8g}、念過「${K.gone}」${nLine} 次（要 0）、「眼光真不錯」下一句就是 O9 ${iR >= 0 && A.lines[iR + 1] === K.o9}、吐司「${K.toast}」${nToast} 次（出現那一刻對白框在 ${tAt ? tAt[0] + '、已打 ' + tAt[1] + ' 字' : '?'}）、挑完名盤 run.money ${A && A.money}＝${K.start}＋${K.bonus}、run.guess ${A && A.guess} ${guessOk}；` +
        `猜錯（另一頁、猜 ${K2.wrong}）：「${K2.gone}」${W ? W.lines.filter(s => /猜中的有賞/.test(s)).length : '?'} 次、吐司 ${W ? W.toasts.filter(s => s === K2.toast).length : '?'} 次、run.money ${W && W.money}、run 沒有 guess 這一欄 ${W && W.guess === null} ${wrongOk}；` +
        `這一趟開局就有 v7 快照 ${A && A.v7}（${A && A.rules} 條＝content 開著的 ${K.rulesOn} 條）、prologue ${A && A.pro} ${snapOk}；` +
        `序章那一場（開打 ${!!d0}、站穩 ${dr0}、scr ${P.scr}）：.dl「${P.dl}」、v7 開頭的 class ${cls0.length}、他那格「？」${P.q}、色背 ${P.bk}、對決有快照 ${P.dv7}、view 有 eBacks ${P.hasBacks}、老闆講色背 ${P.backs} 次 ${proOk}；` +
        `打完領獎：掉的那張 ${drop && drop.id}（pending.kept ${drop && drop.kept}、這時 prologue＝${drop && drop.pro}）收進包包 ${!!drop && N.bag.includes(drop.id)}；老闆送配件 ${RP && J(RP.ids)}＝pending.relics ${RP && J(RP.ids) === J(RP.pend)}、名字與說明＝E.relicInfo ${RP && J(RP.got) === J(RP.want)}（跟舊的說明${RP && J(RP.want) === J(RP.old) ? '一樣' : '不一樣'}）、` +
        `拿第一件 → run.relics ${J(N.relics)}（加星的 ${N.major} 件）；到第 ${N.pos} 位、聲望 ${N.hp}/${N.maxHp}、存檔裡有快照 ${N.saved}；開打前挑名盤面板 ${ap}（按「就帶這張」）、只有一件配件不跳帶一件面板 ${!!AP && !AP.carry && !sheetAfter} ${rewardOk}；` +
        `第 1 位：.dl「${F.dl}」、他那格色背 ${F.bk} 張 ${J(F.bkTx)}（沒有「？」${!F.q}）、對決有快照 ${F.dv7}、老闆泡泡「${F.say}」＝ownerBacksHide ${F.say === K.ownerBacks}、金框 ${F.pt}；丟第一手 → 泡泡收掉 ${!F2.say}、seen.v7backs ${F2.seen} ${firstOk}；` +
        `第 2 位：色背 ${G.bk} 張、等 4 秒泡泡 ${!!G.say}、整趟老闆講色背 ${G.backs} 次 ${secondOk}；${errTxt(page)}${perr ? '；猜錯那一頁錯誤 ' + perr : ''}`);
    } catch (e) { record('V19', size, false, 'exception ' + e.message); await p2.ctx.close().catch(() => {}); }
    await ctx.close().catch(() => {});
  }

  // ---------------------------------------------------------------- V20 蓋著的那張（店主 12-10 試玩回饋七；C.v7.backs.hide 1＝出貨值）
  //   每一手：打開前量一次、打開兩張手牌各量一次。「拿不到顏色」的量法＝把蓋著那張跟牌堆裡別色（或王牌）的牌對調、重畫，整個對決的 outerHTML 與 view() 逐字不變（對調回來也一樣）
  if (want('V20')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { hp: 40, maxHp: 40 } });
      await waitTip(page);
      const U = await C(page, () => window.DipLabContent.v7.ui);
      const rows = [];
      for (let k = 0; k < 5; k++) {
        await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; d.p.hp = d.p.max = 90; window.DipLabDuel.api().rerender(); });
        await sleep(750);                                  // 翻面（360 ms）演完再量：之後重畫不再帶 .flip
        const closed = await hidProbe(page);
        const act = await anyAct(page);
        const idx = await C(page, () => window.DipLabDuel.api().view().hand.map((c, i) => (c ? i : -1)).filter(i => i >= 0));
        const opens = [];
        for (const i of [act.i].concat(idx.slice().reverse().filter(i => i !== act.i))) {
          if (opens.length >= 2) break;
          const sel = await C(page, i => window.DipLabDuel.api().select(i), i); if (!sel) continue;
          await sleep(380); opens.push(await hidProbe(page));
        }
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(250);
        rows.push({ closed, opens });
        if (k === 2) await C(page, () => { const d = window.__lab.rawDuel(); d.e.thrown.push(...d.e.pile.splice(0)); });   // 第 3 手量完：他的牌堆清空（搬進丟過的那一疊）→ 第 4 手起沒拿牌
        await playHand(page, act);
        if (await C(page, () => { const A = window.DipLabDuel && window.DipLabDuel.api(); return !A || !!(A.view() || {}).over; })) break;   // 他的牌丟完＝這一場打完（對決收掉）
      }
      const all = rows.flatMap(r => [r.closed].concat(r.opens)), hidRows = rows.filter(r => r.closed.hi >= 0), tail = rows.filter(r => r.closed.hi < 0);
      const want4 = /^span\[class=bk hid data-k=\d\]\|span\[class=sq\]\|b\[class=q aria-hidden=true\]\|span\[class=wd\]$/;
      const perHand = rows.length >= 4 && rows.every((r, k) => (k <= 2 ? r.closed.hi >= 0 : r.closed.hi < 0)) && all.every(x => x.hidN === (x.hi >= 0 ? 1 : 0) && x.hidV === x.hidN && x.lit === x.hand - x.hidN && x.lit + x.hidN + x.none === 3);
      const shape = hidRows.length >= 3 && hidRows.every(r => want4.test(r.closed.attrs) && r.closed.tx === '？' && r.closed.wd[0] === '' && r.closed.q === 1 && r.closed.ariaLast === U.backHid && r.closed.ariaN === r.closed.hand && r.closed.last &&
        r.opens.length === 2 && r.opens.every(o => want4.test(o.attrs) && o.tx === '？？' && o.wd[0] === U.backHidMark && o.wd[1] === 'wd' && o.litWd.every(t => t !== '' && t !== '？') && o.open != null)) && new Set(hidRows.map(r => r.closed.look)).size === 1 && hidRows.every(r => r.closed.qFs >= 11);
      const swaps = all.flatMap(x => x.swaps), leak = swaps.filter(s => !(s.same && s.view && s.back));
      const noLeak = swaps.length >= 9 && leak.length === 0 && new Set(swaps.map(s => s.to.replace('〔頂替〕', ''))).size >= 3;   // 三種別的牌都換過（別的兩色＋王牌／一般牌）
      const whoOk = all.every(x => x.who === x.whoWant) && /手上三張/.test(rows[0].closed.who);
      const tailOk = tail.length >= 1 && tail.every(r => [r.closed].concat(r.opens).every(x => x.hidN === 0 && x.q === 0 && !/蓋著/.test(x.aria)));
      record('V20', size, ok && perHand && shape && noLeak && whoOk && tailOk && !errs(page).length,
        `打 ${rows.length} 手（第 3 手量完把他的牌堆清空）：每手蓋著的格數 ${J(rows.map(r => r.closed.hidN))}＝view ${J(rows.map(r => r.closed.hidV))}（前三手他有拿牌＝各一格、之後沒拿牌＝沒有） ${perHand}；` +
        `蓋著那一格的屬性「${hidRows[0] && hidRows[0].closed.attrs}」（沒有 data-a、沒有屬性色的 class）、字「${hidRows[0] && hidRows[0].closed.tx}」、樣子每一手都一樣 ${new Set(hidRows.map(r => r.closed.look)).size === 1}（${hidRows[0] && hidRows[0].closed.look}、「？」${hidRows[0] && hidRows[0].closed.qFs}px）、` +
        `讀屏最後一項「${hidRows[0] && hidRows[0].closed.ariaLast}」（整句「${hidRows[0] && hidRows[0].closed.aria}」）、排在最後一欄 ${hidRows.every(r => r.closed.last)}；打開一張牌：它底下「${hidRows[0] && hidRows[0].opens[0] && hidRows[0].opens[0].wd[0]}」（灰）、亮著的欄照寫 ${J(hidRows[0] && hidRows[0].opens[0] && hidRows[0].opens[0].litWd)} ${shape}；` +
        `真的是 ${J(hidRows.map(r => r.closed.truth))}，跟牌堆裡別種牌對調重畫 ${swaps.length} 次（換成 ${J([...new Set(swaps.map(s => s.to))])}；沒開牌與打開兩張各做）：整個對決的 outerHTML 逐字相同 ${swaps.every(s => s.same)}、view() 逐字相同 ${swaps.every(s => s.view)}、換回來也相同 ${swaps.every(s => s.back)} ${noLeak}${leak.length ? ' ' + J(leak.slice(0, 2)) : ''}；` +
        `「${rows[0].closed.who}」那行照舊 ${whoOk}；沒拿牌的 ${tail.length} 手：沒有蓋著的格、他那格沒有「？」、讀屏沒有「蓋著」（「${tail[0] && tail[0].closed.aria}」） ${tailOk}；${errTxt(page)}`);
    } catch (e) { record('V20', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V20b 翻面的時機（停住等點的檔；同一個種子、同樣的走法跑兩遍：一般、減少動態）
  if (want('V20b')) {
    // force＝第 2 手把他的打算改成「丟蓋著的那張」（照它的主打色出）：下一手不該有翻面（它已經在牌桌上亮過了）
    const pass = async (reduce, force) => {
      const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
      const T = []; let err = null, ok = false;
      try {
        if (reduce) await page.emulateMedia({ reducedMotion: 'reduce' });
        ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40 } });
        await waitTip(page);
        // 盯著整個對決：只要畫面上出現 .bk.flip 就記一筆（哪一手、哪一色、動畫）
        await C(page, () => { window.__fl = []; const dl = document.querySelector('.dl');
          const see = () => { const els = [...dl.querySelectorAll('.v7bk .bk.flip')]; if (!els.length) return; const n = (window.DipLabDuel.api().view() || {}).n;
            els.forEach(el => { const sq = el.querySelector('.sq'), fq = el.querySelector('.fq'), cs = sq && getComputedStyle(sq), cf = fq && getComputedStyle(fq);
              window.__fl.push({ n, cnt: els.length, a: el.dataset.a, ace: el.classList.contains('ace'), fq: !!fq, fqTx: fq ? fq.textContent : null, fqHid: fq ? fq.getAttribute('aria-hidden') : null, an: cs ? cs.animationName : null, du: cs ? cs.animationDuration : null, fan: cf ? cf.animationName : null, fdu: cf ? cf.animationDuration : null }); }); };
          new MutationObserver(see).observe(dl, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); });
        for (let k = 0; k < 5; k++) {
          await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; d.p.hp = d.p.max = 90; });
          const before = await C(page, () => { const d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(), hi = Number.isInteger(d.e.hid) ? d.e.hid : -1, c = hi >= 0 ? d.e.hand[hi] : null, ent = c ? v.eDeck.find(x => x.id === c.id) || {} : {};
            return { n: v.n, id: c ? c.id : null, a: ent.back || null, ace: !!ent.tier, hidN: document.querySelectorAll('.dl .v7bk .bk.hid').length }; });
          const act = await anyAct(page);
          if (force && k === 1) await C(page, () => { const d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(), c = d.e.hand[d.e.hid]; d.plan.idx = d.e.hid; d.plan.attr = (v.eDeck.find(x => x.id === c.id) || {}).back; });
          const held = await throwHold(page, act);
          const hold = await C(page, () => ({ flip: document.querySelectorAll('.dl .v7bk .bk.flip').length, fl: window.__fl.length, bk: document.querySelectorAll('.dl .v7bk').length }));
          await tapGo(page);
          const after = await C(page, b => { const d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view() || {}, rev = (v.eBacks || []).find(x => x.rev) || null;
            return { n: v.n, over: !!v.over, kept: !!b.id && d.e.hand.some(c => c && c.id === b.id), rev, fl: window.__fl.slice(), lit: [...document.querySelectorAll('.dl .v7bk .bk[data-a]:not(.cut)')].map(e => e.dataset.a + (e.classList.contains('ace') ? 'A' : '')), hidN: document.querySelectorAll('.dl .v7bk .bk.hid').length }; }, before);
          const re = after.over ? 0 : await C(page, () => { window.DipLabDuel.api().rerender(); return document.querySelectorAll('.dl .v7bk .bk.flip').length; });   // 演完（tapGo 等了 600 ms）之後重畫：不重播
          await C(page, () => { window.__fl = []; });
          T.push({ before, held, hold, after, re });
          if (after.over || (force && k === 1)) break;
        }
      } catch (e) { err = e.message; }
      const perr = errs(page).length;
      await ctx.close();
      return { T, err, ok, perr };
    };
    try {
      const N = await pass(false), R = await pass(true), F = await pass(false, true);
      const tr = x => x.T.filter(t => t.before.id && !t.after.over);
      const kept = tr(N).filter(t => t.after.kept), gone = tr(N).filter(t => !t.after.kept);
      const holdOk = N.T.length >= 3 && N.T.every(t => t.held && t.hold.flip === 0 && t.hold.fl === 0);
      const flipOk = kept.length >= 1 && kept.every(t => !!t.after.rev && t.after.rev.a === t.before.a && !!t.after.rev.ace === t.before.ace && t.after.fl.length >= 1 &&
        t.after.fl.every(f => f.n === t.after.n && f.cnt === 1 && f.a === t.before.a && f.ace === t.before.ace && f.fq && f.fqTx === '？' && f.fqHid === 'true' && f.an === 'dlBkIn' && f.du === '0.36s' && f.fan === 'dlBkOut' && f.fdu === '0.36s') && t.re === 0);
      const fT = F.T[1] || null;
      const goneOk = gone.every(t => !t.after.rev && t.after.fl.length === 0) && F.ok && !F.err && !F.perr && !!fT && !!fT.before.id && !fT.after.kept && !fT.after.rev && fT.after.fl.length === 0 && fT.hold.flip === 0 && (fT.after.over || fT.after.hidN === 1);
      const sameWalk = J(N.T.map(t => [t.before.id, t.after.kept, t.after.n])) === J(R.T.map(t => [t.before.id, t.after.kept, t.after.n]));
      const rmOk = sameWalk && R.T.every(t => t.after.fl.length === 0 && t.hold.flip === 0 && t.re === 0) && tr(R).filter(t => t.after.kept).every(t => !!t.after.rev && t.after.rev.a === t.before.a && t.after.lit.includes(t.before.a + (t.before.ace ? 'A' : '')));
      const each = N.T.every(t => t.after.over || t.after.hidN === 1) && N.T.every(t => t.before.hidN === 1);
      record('V20b', size, N.ok && R.ok && !N.err && !R.err && holdOk && flipOk && goneOk && rmOk && each && !N.perr && !R.perr,
        `停住等點、打 ${N.T.length} 手：揭曉停住時沒有 .flip ${holdOk}；蓋著那張他留著的 ${kept.length} 次（${J(kept.map(t => `第 ${t.before.n} 手蓋著 ${ZH[t.before.a]}${t.before.ace ? '名盤' : ''} → 第 ${t.after.n} 手翻面 ${t.after.fl.length} 筆`))}）：下一手那一色的欄 .flip＋「？」那一面（.fq、aria-hidden）、` +
        `動畫 ${kept[0] && kept[0].after.fl[0] ? kept[0].after.fl[0].an + ' ' + kept[0].after.fl[0].du + '／' + kept[0].after.fl[0].fan + ' ' + kept[0].after.fl[0].fdu : '—'}、view 那一格 rev、演完重畫不重播 ${flipOk}；他把蓋著那張丟出去的 ${gone.length} 次＋另開一場第 2 手硬改成丟蓋著那張（${fT ? ZH[fT.before.a] + (fT.before.ace ? '名盤' : '') + '、留著 ' + fT.after.kept + '、翻面 ' + fT.after.fl.length + ' 筆、view 的 rev ' + J(fT.after.rev) : '沒跑到'}）：沒有翻面、view 沒有 rev ${goneOk}；每一手都剛好一格蓋著 ${each}；` +
        `減少動態（同一個種子同樣走法 ${sameWalk}）：.flip 出現 ${R.T.reduce((s, t) => s + t.after.fl.length, 0)} 筆、留著的 ${tr(R).filter(t => t.after.kept).length} 次都直接是亮的那一色 ${rmOk}；錯誤 ${N.perr + R.perr}${N.err || R.err ? '（' + (N.err || R.err) + '）' : ''}`);
    } catch (e) { record('V20b', size, false, 'exception ' + e.message); }
  }

  // ---------------------------------------------------------------- V20c hide 0 的一趟＝照舊（三張都亮、舊句）；快照沒有 hide 那一欄（改版前開的一趟）也一樣
  if (want('V20c')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const litLook = () => C(page, () => { const d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(), se = document.querySelector('.dl .slot.e'), bk = se.querySelector('.v7bk'), ZH = { c: '經典', o: '冷門', h: '硬蕊' };
        return { snap: d.v7 && d.v7.backs ? JSON.stringify(d.v7.backs) : null, run: JSON.stringify(window.__lab.run.v7.backs), hid: 'hid' in d.e, rev: 'rev' in d.e, n: v.n, eBacks: JSON.stringify(v.eBacks), keys: [...new Set(v.eBacks.flatMap(b => Object.keys(b)))].sort().join(','), hidN: bk.querySelectorAll('.bk.hid').length, flipN: bk.querySelectorAll('.bk.flip, .fq').length,
          lit: [...bk.querySelectorAll('.bk[data-a]:not(.cut)')].map(e => e.querySelector('.nm').textContent), want: d.e.hand.filter(Boolean).map(c => (v.eDeck.find(x => x.id === c.id) || {}).back).sort((a, b) => 'coh'.indexOf(a) - 'coh'.indexOf(b)).map(a => ZH[a]), q: (se.textContent.match(/[?？]/g) || []).length, aria: bk.getAttribute('aria-label'),
          wd: [...bk.querySelectorAll('.bk[data-k] .wd')].map(e => e.textContent) }; });
      const ruleLook = async () => { await jsClick(page, '#top [data-a=help]'); await page.waitForSelector('.lb-help .lb-rules', { timeout: 5000 }).catch(() => {}); await sleep(350);
        const t = await C(page, () => { const e = document.querySelector('.lb-help .rv7'); return e ? e.textContent : null; });
        await C(page, () => { const b = document.querySelector('.lb-help [data-a=close], .lb-help .x, .lb-modal [data-a=close]'); if (b) b.click(); }); await sleep(350);
        if (await page.$('.lb-help')) { await page.keyboard.press('Escape').catch(() => {}); await sleep(300); }
        return t; };
      // (1) content hide 0 開的一趟；老闆還沒講過色背那一句
      const ok = await toDuel(page, { q: Q(''), hide: 0, seed: { autoNext: false, hp: 40, maxHp: 40 }, seen: { v7backs: false } });
      const U = await C(page, () => window.DipLabContent.v7.ui);
      const gOn = await page.waitForSelector('.ds-say.wait:not(.owner)', { timeout: 9000 }).then(() => true, () => false);
      if (gOn) await tapSay(page, '.ds-say.wait:not(.owner)', 2000);
      const sayOn = await page.waitForSelector('.ds-say.owner.v7s', { timeout: 9000 }).then(() => true, () => false);
      await sleep(400);
      const say = await C(page, () => { const e = document.querySelector('.ds-say.owner.v7s'); return e ? e.textContent : null; });
      await waitTip(page);
      await C(page, () => { window.__fl = 0; const dl = document.querySelector('.dl'); new MutationObserver(() => { if (dl.querySelector('.v7bk .bk.flip, .v7bk .fq, .v7bk .bk.hid')) window.__fl++; }).observe(dl, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); });
      const a1 = await litLook();
      const act = await anyAct(page);
      await C(page, i => window.DipLabDuel.api().select(i), act.i); await sleep(380);
      const a1o = await litLook();
      await C(page, () => window.DipLabDuel.api().select(null)); await sleep(200);
      await throwHold(page, act); await tapGo(page);
      const a2 = await litLook();
      await throwHold(page, await anyAct(page)); await tapGo(page);
      const a3 = await litLook(), fl = await C(page, () => window.__fl);
      const rule0 = await ruleLook();
      const lit3 = [a1, a1o, a2, a3].every(x => x.hidN === 0 && x.flipN === 0 && x.q === 0 && !/蓋著/.test(x.aria) && J(x.lit) === J(x.want) && x.lit.length === 3 && x.keys === 'a,ace' && !x.hid && !x.rev) && a1.snap === '{"max":3,"hide":0}' && fl === 0 && a1o.wd.length === 3 && a1o.wd.every(t => t !== '' && t !== '？');
      const oldOk = sayOn && say === U.ownerBacks && rule0 === U.ruleBacks && say !== U.ownerBacksHide && rule0 !== U.ruleBacksHide;
      // (2) 改版前開的一趟：快照沒有 hide 那一欄
      const ok2 = await toDuel(page, { q: Q(''), seed: { hp: 40, maxHp: 40 }, patch: run => { delete run.v7.backs.hide; } });
      await waitTip(page);
      const b1 = await litLook();
      await playHand(page, await anyAct(page));
      const b2 = await litLook(), rule1 = await ruleLook();
      const preOk = ok2 && b1.snap === '{"max":3}' && [b1, b2].every(x => x.hidN === 0 && x.flipN === 0 && x.q === 0 && J(x.lit) === J(x.want) && x.keys === 'a,ace' && !x.hid && !x.rev) && rule1 === U.ruleBacks;
      record('V20c', size, ok && lit3 && oldOk && preOk && !errs(page).length,
        `content hide 0 開的一趟（對決快照 backs ${a1.snap}）：三手的色背 ${J([a1, a2, a3].map(x => x.lit))}＝他手上真的那幾張 ${[a1, a2, a3].every(x => J(x.lit) === J(x.want))}、蓋著的 ${J([a1, a2, a3].map(x => x.hidN))} 格、翻面 ${fl} 次、他那格的「？」${a1.q} 個、view 每格只有 ${a1.keys}、打開一張三欄都有詞 ${J(a1o.wd)}、讀屏「${a1.aria}」 ${lit3}；` +
        `老闆那句「${say}」＝ownerBacks（舊句） ${say === U.ownerBacks}、規則卡那句「${rule0}」＝ruleBacks（舊句） ${rule0 === U.ruleBacks} ${oldOk}；快照沒有 hide 那一欄的一趟（backs ${b1.snap}）：色背 ${J([b1, b2].map(x => x.lit))}、蓋著的 ${J([b1, b2].map(x => x.hidN))} 格、規則卡「${rule1}」 ${preOk}；${errTxt(page)}`);
    } catch (e) { record('V20c', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V19w 老闆分句帶過、色背那行詞上面的說明字（店主 12-10「看不懂這個機制到底是怎樣？」；RULINGS 裁定 42）
  // 不帶 ?fast=1（真玩家：小提示等點）。種一趟 v7、六則 tip_v7* 與 seen.v7backs 都沒看過：第 1 手三則照順序、各自等點、圈著該圈的東西；點完才輪到舞台上那一句；
  //   打開一張牌 → 說明字亮、再兩則；點提示不會把牌收回去；收回手牌說明字收；五則都記成看過。hide 0 的一趟第二則換成 tip_v7color；舊規則的一趟一則都沒有、沒有說明字
  if (want('V19w')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const NEWTIP = { tip_v7hand: false, tip_v7hid: false, tip_v7color: false, tip_v7hint: false, tip_v7look: false, tip_v7tone: false, v7backs: false };
      const enter = async o => { await start(page, Object.assign({ q: Q(''), seen: NEWTIP }, o || {})); await luGo(page); await jsClick(page, '[data-a=go]'); const ok = await duelReady(page, 30000); return ok; };
      const d1 = await enter();
      const tipAt = () => C(page, () => { const b = document.querySelector('#tutTip .tut-tip'); if (!b || b.hidden) return null; const r = b.getBoundingClientRect(), ring = document.querySelector('#tutTip .tip-ring');
        return { id: b.getAttribute('data-tip'), tx: (b.querySelector('.tx') || {}).textContent || '', tap: b.classList.contains('tap'), ring: !!ring && !ring.hidden, x: r.left + r.width / 2, y: r.top + r.height / 2, fit: r.left >= -0.5 && r.right <= innerWidth + 0.5 }; });
      const tapTips = async (max, first) => { const out = [];
        for (let k = 0; k < max; k++) {
          const on = await page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return b && !b.hidden; }, null, { timeout: k ? 3000 : first }).then(() => true, () => false);
          if (!on) break;
          await sleep(450);
          const t = await tipAt(); if (!t) break;
          out.push(t);
          await page.touchscreen.tap(t.x, t.y);
          await page.waitForFunction(id => { const b = document.querySelector('#tutTip .tut-tip'); return !b || b.hidden || b.getAttribute('data-tip') !== id; }, t.id, { timeout: 3000 }).catch(() => {});
        }
        return out; };
      const U7c = await C(page, () => { const U = window.DipLabContent.v7.ui; return { hand: U.tipHand, hid: U.tipHid, hint: U.tipHint, look: U.tipLook, tone: U.tipTone, cap: U.backCap }; });
      const walk = await tapTips(4, 12000);
      const walkOk = J(walk.map(t => [t.id, t.tx])) === J([['tip_v7hand', U7c.hand], ['tip_v7hid', U7c.hid], ['tip_v7hint', U7c.hint]]) && walk.every(t => t.tap && t.fit && t.ring);
      const sayTx = await page.waitForSelector('.ds-say.owner.v7s', { timeout: 8000 }).then(() => C(page, () => (document.querySelector('.ds-say.owner.v7s') || {}).textContent || ''), () => null);
      const U7s = await C(page, () => { const U = window.DipLabContent.v7.ui; return { hide: U.ownerBacksHide, color: U.tipColor }; });
      const capAt = () => C(page, () => { const bk = document.querySelector('.dl .slot.e .v7bk'), cap = bk && bk.querySelector('.cap'); if (!cap) return null; const r = cap.getBoundingClientRect(), br = bk.getBoundingClientRect(), wd = [...bk.querySelectorAll('.bk[data-k] .wd')];
        return { on: getComputedStyle(cap).display !== 'none', tx: cap.textContent, in: r.left >= br.left - 0.5 && r.right <= br.right + 0.5, fit: cap.scrollWidth <= cap.clientWidth + 0.5, above: wd.every(e => r.bottom <= e.getBoundingClientRect().top + 0.5), words: wd.map(e => e.textContent) }; });
      const cap0 = await capAt();
      await C(page, () => { const A = window.DipLabDuel.api(), E = window.DipLabEngine, d = window.__lab.rawDuel(), a = E.legalActions(d).find(x => !x.ace && !x.apex); A.select(a.i, a.attr); });
      await sleep(350);
      const cap1 = await capAt();
      const walk2 = await tapTips(3, 6000);
      const selOn = await C(page, () => window.DipLabDuel.debug().sel != null);
      await C(page, () => window.DipLabDuel.api().select(null)); await sleep(250);
      const cap2 = await capAt();
      const lookOk = !!cap0 && !cap0.on && !!cap1 && cap1.on && cap1.tx === U7c.cap && cap1.in && cap1.fit && cap1.above && cap1.words.some(Boolean) && !!cap2 && !cap2.on &&
        J(walk2.map(t => [t.id, t.tx])) === J([['tip_v7look', U7c.look], ['tip_v7tone', U7c.tone]]) && walk2.every(t => t.tap && t.fit);
      const seen5 = await C(page, () => { const s = (JSON.parse(localStorage.getItem('dipGameLab_v1')).seen) || {}; return ['tip_v7hand', 'tip_v7hid', 'tip_v7hint', 'tip_v7look', 'tip_v7tone'].filter(k => s[k]).length; });
      // hide 0 的一趟：第二則換成「封套寫的就是那張的屬性。」
      await enter({ hide: 0 });
      const walkC = await tapTips(4, 12000);
      const colorOk = J(walkC.map(t => [t.id, t.tx])) === J([['tip_v7hand', U7c.hand], ['tip_v7color', U7s.color], ['tip_v7hint', U7c.hint]]);
      // 舊規則的一趟：一則都沒有、沒有說明字
      await enter({ seed: { v7: '0' } });
      await sleep(2500);
      const old = await C(page, () => { const b = document.querySelector('#tutTip .tut-tip'); return { tip: b && !b.hidden ? b.getAttribute('data-tip') : null, cap: document.querySelectorAll('.dl .cap').length, bk: document.querySelectorAll('.dl .v7bk').length }; });
      const oldOk = !/^tip_v7/.test(old.tip || '') && old.cap === 0 && old.bk === 0;
      record('V19w', size, d1 && walkOk && sayTx === U7s.hide && lookOk && selOn && seen5 === 5 && colorOk && oldOk && !errs(page).length,
        `第 1 手老闆分句帶過：${walk.map(t => t.id + '「' + t.tx + '」' + (t.ring ? '（圈）' : '')).join(' → ') || '（沒有）'}＝三則照順序、等點、不出框 ${walkOk}；沒開牌沒有說明字 ${!!cap0 && !cap0.on}；打開一張牌：說明字「${cap1 && cap1.tx}」亮 ${!!cap1 && cap1.on}、在色背框裡 ${!!cap1 && cap1.in}、沒被切 ${!!cap1 && cap1.fit}、在那行詞上面 ${!!cap1 && cap1.above}、詞 ${J(cap1 && cap1.words)}；` +
        `老闆再講 ${walk2.map(t => t.id + '「' + t.tx + '」').join(' → ') || '（沒有）'}；點提示牌還開著 ${selOn}、收回手牌說明字收 ${!!cap2 && !cap2.on}；五則都記成看過 ${seen5}/5；點完才出舞台上那一句「${sayTx}」；` +
        `hide 0 的一趟：${walkC.map(t => t.id).join(' → ')} ${colorOk}；舊規則的一趟：小提示 ${old.tip}、說明字 ${old.cap}、色背 ${old.bk} ${oldOk}；${errTxt(page)}`);
    } catch (e) { record('V19w', size, false, '例外：' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); }
    finally { await ctx.close(); }
  }

  // ---------------------------------------------------------------- V20d 試玩面板第七顆「色背：剛拿的蓋著／全亮」（預覽站才有：正式站沒有任何 v7 的鈕＝V18）
  if (want('V20d')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const q = Q('&fast=1&try=1');
      const openTry = async () => { if (!(await page.$('.lb-try'))) await jsClick(page, '.lb-try-chip'); await page.waitForSelector('.lb-try [data-t]', { timeout: 5000 }).catch(() => {}); await sleep(200); };
      const btn = () => C(page, () => { const b = document.querySelector('.lb-try [data-t=v7_hide]'), U = window.DipLabContent.v7.ui, r = window.__lab.run, d = window.__lab.rawDuel && window.__lab.rawDuel(); if (!b) return null; const rc = b.getBoundingClientRect(), sub = b.querySelector('.sub');
        const fill = (now, to) => U.tryHide.replace('{now}', U[now]).replace('{to}', U[to]);
        return { big: b.firstChild.textContent, sub: sub ? sub.textContent : '', on: fill('tryHideOn', 'tryHideOff'), off: fill('tryHideOff', 'tryHideOn'), subWant: U.tryHideSub, h: Math.round(rc.height * 10) / 10, fs: parseFloat(getComputedStyle(b).fontSize), sfs: sub ? parseFloat(getComputedStyle(sub).fontSize) : 0, ow: b.scrollWidth > b.clientWidth + 1,
          last: [...document.querySelectorAll('.lb-try [data-t^="v7_"]')].pop() === b, n: document.querySelectorAll('.lb-try [data-t^="v7_"]').length, content: window.DipLabContent.v7.backs.hide, run: r && r.v7 && r.v7.backs ? r.v7.backs.hide : null, duel: d && d.v7 && d.v7.backs ? d.v7.backs.hide : null,
          scr: window.__lab.screen(), hidN: document.querySelectorAll('.dl .v7bk .bk.hid').length, lit: document.querySelectorAll('.dl .v7bk .bk[data-a]:not(.cut)').length }; });
      await openTitle(page, q);
      await page.waitForSelector('.lb-try-chip', { timeout: 8000 }).catch(() => {});
      await openTry();
      const p0 = await btn();
      // 先照出貨值開一趟（色背開打：新帳號在標題畫面＝不用重新整理）→ 蓋一張
      await jsClick(page, '.lb-try [data-t=v7_backs]');
      const d1ok = await duelReady(page, 40000); await sleep(700);
      await openTry(); const p1 = await btn();
      // 對決中按切換：只換 content、面板的字跟著換；這一趟（已經開好的）不變、不重新整理
      await jsClick(page, '.lb-try [data-t=v7_hide]'); await sleep(350);
      await openTry(); const p2 = await btn();
      // 再按「色背開打」（對決中按＝先照現在的 content 開好新的一趟再重新整理）→ 新的一趟三張都亮；重新整理之後 content 回到出貨值
      await jsClick(page, '.lb-try [data-t=v7_backs]');
      for (let i = 0; i < 80; i++) { const st = await C(page, () => !!(window.__lab && window.__lab.screen() === 'duel' && window.__lab.run && window.__lab.run.v7 && window.__lab.run.v7.backs.hide === 0 && window.DipLabDuel && window.DipLabDuel.api() && document.querySelector('.dl .v7bk'))).catch(() => false); if (st) break; await sleep(500); }
      const d2ok = await duelReady(page, 20000); await sleep(700);
      await openTry(); const p3 = await btn();
      const btnOk = !!p0 && p0.n === 7 && p0.last && p0.big === p0.on && p0.sub === p0.subWant && p0.content === 1 && p0.h >= 44 && p0.fs >= 11 && p0.sfs >= 11 && !p0.ow && [...p0.on].length <= 16 && [...p0.off].length <= 16;
      const runOk = d1ok && !!p1 && p1.run === 1 && p1.duel === 1 && p1.hidN === 1 && p1.lit === 2 && p1.scr === 'duel';
      const togOk = !!p2 && p2.big === p2.off && p2.content === 0 && p2.run === 1 && p2.duel === 1 && p2.hidN === 1 && p2.scr === 'duel' && !p2.ow;
      const newOk = d2ok && !!p3 && p3.run === 0 && p3.duel === 0 && p3.hidN === 0 && p3.lit === 3 && p3.content === 1 && p3.big === p3.on;
      record('V20d', size, btnOk && runOk && togOk && newOk && !errs(page).length,
        `試玩面板 v7 那一段 ${p0 && p0.n} 顆、最後一顆「${p0 && p0.big}」小字「${p0 && p0.sub}」（高 ${p0 && p0.h}、字 ${p0 && p0.fs}／${p0 && p0.sfs}px、沒有超出 ${p0 && !p0.ow}、content hide ${p0 && p0.content}） ${btnOk}；色背開打：這一趟快照 hide ${p1 && p1.run}、蓋著 ${p1 && p1.hidN} 格＋亮 ${p1 && p1.lit} 格 ${runOk}；` +
        `對決中按那一顆 →「${p2 && p2.big}」、content hide ${p2 && p2.content}、這一趟照舊（快照 ${p2 && p2.run}、蓋著 ${p2 && p2.hidN} 格、還在對決 ${p2 && p2.scr === 'duel'}） ${togOk}；再按色背開打 → 新的一趟快照 hide ${p3 && p3.run}、蓋著 ${p3 && p3.hidN} 格、亮 ${p3 && p3.lit} 格；重新整理之後 content 回到 ${p3 && p3.content}、鈕回到「${p3 && p3.big}」 ${newOk}；${errTxt(page)}`);
    } catch (e) { record('V20d', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  // ---------------------------------------------------------------- V21 櫃檯不列身上已經有的配件（獨立驗證二補；v7 的一趟才收，舊規則照舊）
  if (want('V21')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const openCounter = async () => { C(page, () => { window.DipLabEcon.openRelicShop(); }).catch(() => {}); await page.waitForFunction(() => window.DipLabEcon.debug().open && document.querySelector('.ec-drawer .ec-row, .ec-drawer .ec-empty'), null, { timeout: 12000 }).catch(() => {}); await sleep(450); };
      const look = () => C(page, () => { const r = window.__lab.run, d = document.querySelector('.ec-drawer'); return { rows: d ? [...d.querySelectorAll('[data-a=rbuy]')].map(b => b.dataset.r + (b.disabled ? '(x)' : '')) : null, empty: d ? (d.querySelector('.ec-empty') || {}).textContent || '' : null,
        chip: !!document.querySelector('.lb-bagline .v7ct'), relics: r.relics.slice(), shop: r.shop.relics.slice(), money: r.money, emptyWant: window.DipLabContent.econUI ? window.DipLabContent.econUI.relicEmpty : null, v7: !!r.v7 }; });
      const closeCounter = async () => { await jsClick(page, '.ec-drawer [data-a=close]'); await page.waitForFunction(() => !document.querySelector('.ec-drawer'), null, { timeout: 4000 }).catch(() => {}); await sleep(300); };
      // (a) v7 的一趟：身上有防塵套、櫃檯擺著防塵套＋黑膠唱針 → 只列黑膠唱針、買得到；底欄「櫃檯到貨」亮著
      await start(page, { seed: { pos: 7 }, patch: (run) => { run.relics = ['dustcover']; run.money = 9000; run.shop.relics = ['dustcover', 'stylus']; } });
      const a0 = await look();
      await openCounter();
      const a1 = await look();
      await jsClick(page, '.ec-drawer [data-a=rbuy][data-r=stylus]'); await sleep(700);
      const a2 = await look();
      await closeCounter();
      const aOk = a0.v7 && a0.chip && J(a1.rows) === J(['stylus']) && a2.relics.includes('stylus') && a2.money < a1.money;
      // (b) v7 的一趟：櫃檯只剩身上有的那一件 → 「賣完了」那一句、沒有買的鈕；底欄「櫃檯到貨」不亮
      await start(page, { seed: { pos: 7 }, patch: (run) => { run.relics = ['dustcover']; run.money = 9000; run.shop.relics = ['dustcover']; } });
      const b0 = await look();
      await openCounter();
      const b1 = await look();
      await closeCounter();
      const bOk = b0.v7 && !b0.chip && J(b1.rows) === '[]' && b1.empty.length > 0 && J(b1.shop) === J(['dustcover']);
      // (c) 舊規則的一趟（沒有快照）：照舊列著（那條路的畫面一行不動）
      await start(page, { seed: { pos: 7, v7: '0' }, patch: (run) => { run.relics = ['dustcover']; run.money = 9000; run.shop.relics = ['dustcover', 'stylus']; } });
      await openCounter();
      const c1 = await look();
      await closeCounter();
      const cOk = !c1.v7 && J(c1.rows) === J(['dustcover', 'stylus']);
      record('V21', size, aOk && bOk && cOk && !errs(page).length,
        `櫃檯不列身上已經有的：(a) 身上 ${J(a0.relics)}、櫃檯擺 ${J(a0.shop)} → 列 ${J(a1.rows)}、買黑膠唱針之後身上 ${J(a2.relics)}（錢 ${a1.money}→${a2.money}）、「櫃檯到貨」${a0.chip ? '亮' : '不亮'}；(b) 只剩身上有的 → 列 ${J(b1.rows)}、「${b1.empty}」、「櫃檯到貨」${b0.chip ? '亮' : '不亮'}；(c) 舊規則照舊列 ${J(c1.rows)}；console ${errs(page).length}`);
    } catch (e) { record('V21', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
}

const browser = await launch();
for (const [w, h] of SIZES) await runSize(browser, w, h);
await browser.close();
const fail = results.filter(r => !r.ok);
console.log(`\n${results.length - fail.length}/${results.length} 通過`);
process.exit(fail.length ? 1 : 0);

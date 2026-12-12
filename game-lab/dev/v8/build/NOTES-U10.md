# v8.5 施工棒 U10 筆記（NOTES-U10.md）

權威：`MAIN.md` 第六輪（v8.5）X1–X11 → 第五輪 V1–V6 → 第四輪 T1–T7 → 第三輪 S1–S6 → `SPEC.md` r2。依據：`VERIFY5.md` 第 4–5 段、scratchpad `v8/rev5/BUGS.md`（B、C、D、E、H）、NOTES-U9。
範圍：ui.js（crowdChat 的 sparChat／askChat 順序、askChat 的 V1 那條、crowdHint 的 expertIntro、askToldMark 記 told 的時機）、crowd.js（chatShow 等點最後一泡的 ms、onKey、ownerTalk 沒帶 bubbles 那條、.tapend 記號）、shop.js（bubbleFor／coverOf／sideIfCover 泡泡擺放）、shop.css（■ 記號）、content.js（只動 C.trivia 的 maxTrip／gap）、tests/e2e-v8.mjs（U50–U56）、tests/e2e-crowd.mjs 與受影響的 e2e。

開工：HEAD 6b619341b（主線第六輪裁定），工作區乾淨（2026-12-12）。

## 進度（容器重啟後從這裡接；先看 git diff 確認現況）

- [x] 讀 MAIN X1–X11／V1–V6、VERIFY5、rev5 BUGS、NOTES-U9
- [x] 修前量（rev5 pE.mjs 原樣，四尺寸 × 9 停留點、最後一泡）：蓋到 .np-ic 11/36（390x664 c-elec、c-folk；375x548 c-rock、c-elec、c-hiphop、c-classical、c-folk；430x932 c-elec、c-classical；360x640 c-rock、c-elec）。
  輸出 scratchpad v8/u10/base/pE.out
- [x] X11 量池子：dev/v8/build/tv-pool.mjs（照 ui.js tvSources／tvPick 的挑法在 node 重跑；包包每趟重來、每位兩位熟客、每位點 3 下）。
  池子 238 張、437 條；熟客口味（own）最少阿凱 54 條、最多周姐 287 條；卡池 5045 張只有 238 張有冷知識（包包、架上多半挑不到，主要靠 own）。
  結果（60 位玩家 × 150 趟）：3／3＝每趟 3.0 段、三趟窗口重講 0、第一次重講（某位口味講完、said 砍半）第 57／72 趟（1%／中位）、said 超過 400＝0 次（砍半會先把它縮短）；
  5／2＝每趟 5.0 段、三趟窗口重講 0、第一次重講第 35／43 趟、said 超過 400＝0 次。＝夠用，改 5／2（sim.mjs、engine.js 不讀 C.trivia，t8 不受影響）
- [x] X2 修前量（我的探針 scratchpad v8/u10/pX2.mjs：第 9 位委託開著、&crowd=1，四尺寸 × 9 停留點，點熟客〔不是委託那位〕量第一泡與最後一泡；
  np＝蓋到 ♪ 外框＋點擊區〔::before 上 4／右 12／下 5〕面積 >0；ask＝蓋到 run.ask.bin 那一箱熱點的中心或 >40%；self＝蓋到說話的人〔cw-槽熱點〕>25%；
  另外把 run.ask.bin 輪流換成每一箱〔只改記憶體〕量最後一泡會蓋到幾箱）：
  修前 72 泡：np 24、ask 8、self 2（375x548 c-elec 兩邊放不下、夾回框內蓋在他身上）、出畫面 0、蓋鈕 0、捲動 0、錯誤 0；每一箱輪流當委託那箱 612 組蓋到 131 組。輸出 scratchpad v8/u10/base/pX2.out
- [x] 程式改完：
  - shop.js bubbleFor：avoidList／avoidHit／avoidScore（X2）；現行位置蓋到 ♪／委託那箱／說話的人才換：頭頂（含左右滑開清掉那一樣，尾巴離泡泡邊 ≥14px）、身體右、身體左、
    以及「那一邊差一點放不下＝貼著舞台框放」兩個；挑蓋到的最輕（♪＞那一箱＞說話的人，位元加權），一樣的照 coverOf；沒有比現行輕的＝照現行
  - ui.js：crowdBubAvoid（host.bubAvoid；只在這一趟有 v8 快照時回值）、askChat（X1 沒 told＝委託先、crowdChatNow defer 不叫 sparChat；told 且保證段講過才讓切磋先；X5 told 那條最後一泡 wait）、__lab.crowd.bubAvoid 測試鉤子、askSegs(A, told, {chat})（X8 點熟客那串第三段才記 told；細條照舊第二段）、crowdHint（X7）
  - crowd.js：chatShow 等點最後一泡 ms＝holdMore（X3）、avoid 傳給 say（X2）、onKey（X4）、ownerTalk 沒帶 bubbles＝tap（X9）
  - shop.css：.tapend 右邊 14px＋::before 5×5 方塊（X10；dsNx 閃、減少動態不閃）
  - content.js：C.trivia gap 2、maxTrip 5（X11）
- 375x548 c-elec（舞台只有 262 寬、他站右上）：頭頂放不下、兩邊都差一點放不下＝現行夾回框內蓋在他身上＋蓋 ♪；加了「貼框放」那兩個候選後改到左邊貼框（不蓋人、不蓋 ♪）
- [x] X2 修後量（同一支探針，四尺寸全跑）：72 泡 np 0、ask 0、self 0（修前 24／8／2）、出畫面 0、蓋鈕 0、捲動 0、錯誤 0；
  每一箱輪流當委託那箱 612 組蓋到 31 組（修前 131；剩下的多半是 375x548 c-elec 那顆摘句泡泡 220 寬、舞台 262 寬，放哪都蓋得到幾箱）。輸出 scratchpad v8/u10/after/pX2.out
- [x] X11 改了：content.js C.trivia gap 3→2、maxTrip 3→5（TUNING.md §7）。
- [x] X1 重現（VERIFY5 那一局的存檔拿不到〔verify5-play 只存到第 5 位〕；同一個機制重現）：430x932、出貨數字（委託第 3 位起）seed 20261107 第 8 位
  （第 2 輪委託落在第 8 位＝一般客人那格；第 9 位是菁英、切磋只開在一般那三格〔engine sparCfg slots 只留 normal〕，所以不能用第 9 位）、老陳帶委託＋__lab.crowd.enc('laochen')：
  修前（HEAD 那份另開 127.0.0.1:8797）：第一下＝切磋那句＋邀請面板，「！」照掛、told 沒記；第二下＝保證段（委託三段整個被跳過）。
  修後：第一下＝委託三段（保證段沒講過＝接著保證段），面板沒開；第三段出現記 told、「！」收；收掉再點＝切磋那句＋面板。
  另外兩種：保證段講過了＝委託三段 → 切磋；委託已 told（細條聽過）而保證段沒講＝保證段先（V1）→ 下一下切磋。探針 scratchpad v8/u10/pX1.mjs（x1-head.out／x1-after.out）
  修的時候多抓到一個洞：askChat 先問保證段用 crowdChatNow(defer)，而 crowdChatNow 一開頭就 sparChat（會設 E0.dare、排 sparSheet）＝沒 told 那條也會把面板叫出來。
  改成 defer 時不叫 sparChat（defer 只有 askChat 用）。
- [x] rev5 探針修後：pB（X3）20 秒那一刻聊天收、之後老闆那句才出，沒有「聊天還在＋chatTill 到期／老闆那句／吐司」的時刻；pC（X4）Enter／空白鍵收得掉；
  pH（X5）?fast=1 told 那條最後一泡 .tapend、pointer-events auto（沒 told 那條本來就是）。輸出 scratchpad v8/u10/pB-after.out、pC-after.out、pH-after.out
- [x] 測試寫好（390x664 先跑過）：e2e-v8 runSizeU10（U50–U56，V8_ONLY 篩得到；截圖 V8_SHOTS10，預設 scratchpad v8/u10/shots/e2e）、e2e-crowd LC22（LAB_LC=22）。
  寫測試時踩到的（記給下一棒）：切磋只開在一般客人那三格（第 9 位是菁英，enc(who) 回 null）＝U50 用出貨數字第 8 位；
  不加速時「今天幫你留了一張」佔一位一則：太早跳下一位＝那句改在下一位講（U55 b2 先等它出來點掉再跳）；sayTill 是全店最晚那個人（聊天收掉後老闆那句等點＝+1 天），量 chatTill 要看 talk().until。
- [x] 非瀏覽器：check-content 過、lint-copy 過（LINES-REVIEW.md 沒差）、check-covers OK、tutorial.test 509,837／0、ENGINE_ONLY=6 engine.test 107,319／0、t8.sh 過（--v8 off 逐位元相同）；
  另跑 crowd.test 53,564／0、shop.test 3,652／0、hit.test 447／0

## X6 記錄：v8 關（?v8=0、沒有快照的一趟）也生效的（純防誤點）

| 項目 | 在哪 | v8 關 | 說明 |
|---|---|---|---|
| V3 點人聊天最後一泡等點（.tapend） | crowd.js chatShow `tapLast` | 生效 | MAIN X6 列名 |
| X3 等點的最後一泡 20 秒（holdMore）整段收、chatTill 同時到 | crowd.js chatShow `ms` | 生效 | MAIN X6 列名 |
| X4 Enter／空白鍵收等點的最後一泡 | crowd.js onKey（c.tw） | 生效 | MAIN X6 列名；U53 v8 關也驗 |
| VERIFY5 B1 泡泡出現 600 ms 內的穿透 click 不算 | shop.js fillChat（WAIT_GUARD） | 生效 | MAIN X6 列名（主線收件已修） |
| X9 老闆「聊聊」最後一泡等點 | crowd.js ownerTalk（沒帶 bubbles＝tap） | 生效 | **我的裁定**：MAIN 寫「同 V3」，同一個 c.tap 機制、純防誤點，跟 V3 一起在 v8 關也生效（X6 沒列名，主線要改成 v8 才有就在 ownerTalk 加 v8 判斷，一行） |
| X10 ■ 記號 | shop.css `.ds-say.chat.tapend::before` | 生效 | **我的裁定**：■ 是 .tapend 那個狀態的樣子，.tapend 在 v8 關也有（V3），不另外分 |
| X11 冷知識一趟 5 段、間隔 2 段 | content.js C.trivia | 生效 | C.trivia 是 v6 的值、sim／engine 不讀（t8 照過）；MAIN 共同規則「sim 有讀才只在 v8 開著時用新值」＝這裡不分。主線要 v8 關維持 3／3：tvGate 讀 v8r 再挑值，一行 |

只在 v8 開著時（有快照）：X1（委託是 v8）、X2（crowdBubAvoid 沒快照回 null＝shop.js 照現行擺；U51 驗 v8 關 bubAvoid null）、X5（askChat）、X7（f1On，同 V2）、X8（委託）。

## 裁定（我自己定的，主線可改）

1. **X1 的「委託講過了、保證段還沒講」那條（細條聽過再點他、同時想切磋）**：保證段先（V1），切磋在下一下。理由：MAIN「切磋邀請排在委託（與保證段）之後那一下」；「！」已經收了，誰先都不違反「！＝委託」，照字面排保證段在前。
2. **X1 順手修的洞**：askChat 先問保證段用 crowdChatNow(defer)，原本 crowdChatNow 一開頭就 sparChat（設 E0.dare、排 sparSheet）＝沒 told 那條也會把面板叫出來、嗆那句用掉。defer 只有 askChat 用，改成 defer 不叫 sparChat。修前（HEAD）重現：第一下切磋＋面板、第二下保證段、委託三段整個被跳過。
3. **X2 的「說話的人」**：用身體框（腳底到頭頂、x±5 格＝錨點那一框）蓋過 25% 才算（量尺同 cw- 熱點 >25%）；♪ 用外框＋::before 延伸（上 4／右 12／下 5），碰到就算；委託那箱用中心或 >40%（跟 coverOf 的「蓋過半」同級）。
   候選：頭頂（含左右滑開清掉那一樣，尾巴離泡泡邊 ≥14px）、身體右、身體左、兩邊差一點放不下時「貼框放」；三樣位元加權（♪ 4、那箱 2、人 1），同分照 coverOf。現行位置沒蓋到任何一樣＝一行都不動（舊的擺法完全照舊）。
4. **X2 只在 v8 開著時**：X6 沒列它，泡泡擺放改了＝畫面行為改變，照共同規則走快照（crowdBubAvoid 沒快照回 null）。
5. **X8 細條**：照舊第二段記 told（MAIN「細條那顆照舊」）；askSegs 多一個 o.chat 參數，點熟客那串第三段才記。
6. **X10 ■ 的位置與大小**：▼ 在 right 4／bottom 3、9px 字；■ 放 right 5／bottom 5、5×5（#111，跟 ▼ 同色），泡泡右邊留 14px（▼ 那種留 16px）。閃法同 ▼（dsNx），減少動態不閃。
7. **U51／LC22 的量法**：只量委託那一箱（真的 run.ask.bin）；探針另外把每一箱輪流當委託那箱量（612 組蓋到 31 組），那是「避不開＝照現行」的範圍，不進測試。

## 既有測試改了什麼（照真的預期改，沒放寬）

- e2e-v8 U9（第二部分委託）：原本「第二段出現＝「！」收、存檔 told」→ X8 後點熟客那串是第三段才記：第二段時「！」還在（1）、存檔沒有 told；第三段出現才 0／told。多量一次第三段（mk3、sv3）。
- e2e-v8 U48(a)：原本講到第二段就存檔、重新整理 → X8 後要講到第三段才有 told，改成點到第三段（L.ini）再量 mid、重新整理；說明字改「第三段」。其他條件一字不動。
- e2e-crowd：新增 LC22（泡泡擺放；LAB_LC=22），表頭補一行。LC4、LC19 不用改（LC4 不加速那段 13.5 秒內量完，X3 是 20 秒；LC19 在 ?fast=1、自己 close）。
- U37（第三段才記 told 的路線本來就走到第三段）、U45（細條照舊第二段）、U46（沒認識周姐）、U47（12.8 秒 < 20 秒）不用改。
- [x] X1 照 VERIFY5 那一局原樣重現到了：seed 20261254、runNo 1、出貨數字、第 7 位＝周姐帶委託（第 2 輪委託落在第 7 位），430x932，enc('zhoujie')：
  修前（HEAD）第一下＝「年輕人，陪我玩一盤…」＋邀請面板、「！」照掛、told 沒記；修後第一下＝委託第一段（「幫我留意一張 2000 年代…」），三段＋保證段講完 told、「！」收，再點＝切磋＋面板。
  輸出 scratchpad v8/u10/x1v5-head.out、x1v5-after.out（探針 pX1.mjs，SEEDKEY=20261254 RUNNO=1 POS=7）

## 驗收（2026-12-12，全部 PASS）

- 非瀏覽器：check-content、lint-copy、check-covers、tutorial.test 509,837／0、ENGINE_ONLY=6 engine.test 107,319／0、t8.sh 過（另 crowd.test 53,564／0、shop.test 3,652／0、hit.test 447／0）
- e2e-v8 四尺寸全部：390x664＋375x548 140／140、430x932＋360x640 140／140（含 U50–U56 各 4 尺寸 28 項）
- e2e-crowd（390、375）75／75（含 LC22）；e2e-trivia 14／14；e2e-econ 54／54；e2e-fb1 26／26；e2e-v7 92／92；e2e-taps 14／14
- e2e-prologue 四尺寸各 58／0（390x664 第一次跟 e2e-v8 同時跑，P7 B「瞬移」24.0 對上限 23.8 一次＝掉格；單獨重跑 58／0）
- 截圖（自己看過）：scratchpad v8/u10/shots/e2e/u10-*（x1 委託最後一泡／切磋、x2 c-elec、x8 第二段、x9 老闆聊聊、x10 ■；四尺寸，x8 只拍 390／375）；
  修前修後 X1：scratchpad v8/u10/shots/x1-*。■ 在泡泡右下、不碰字；c-elec 摘句泡泡四尺寸都沒蓋 ♪、沒蓋阿凱。
- 順帶看到（不在這一棒範圍、沒動）：375x548 點老闆聊聊時，老闆頭上的名牌「老闆」跟 ♪ 疊在一起（名牌畫在 ♪ 上面）。

## 留給主線

- PROJECT_MEMORY.md 這一棒沒寫（照前幾棒，主線收件提交時寫）；index.html ?v= 沒動。
- X9、X10、X11 在 v8 關也生效（上面 X6 表）：是我照「同 V3」與 MAIN 共同規則的裁定，要改成只在 v8 開著時各一行。
- __lab.crowd.bubAvoid() 是新加的測試用鉤子（U51 用）。
- 探針與 HEAD 那份（scratchpad v8/u10/head，8797 埠已關）可以刪。

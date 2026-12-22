# v8.3 畫面棒 U8（第一次的話排程＋兩支舊測項）施工筆記（NOTES-U8.md）

權威：`MAIN.md` 第四輪 T1–T7（本棒 T3、T4、T7）→ 第三輪 S1–S6 → 第二輪 R1–R8 → `SPEC.md` r2。依據：`VERIFY3.md` 第 3–5 段（Q2、Q3、好玩度 5；spec #13、crowd LC4）、scratchpad `v8/rev3/BUGS.md` N1。
範圍：ui.js F1_PRI／f1On／f1Want／f1Can／f1Take、lu7Say、unlockHint／lockHint、stallNight 的 mkHint、save 欄位；stalls.js host.first('mkHint')；tests/e2e.spec.mjs、e2e-crowd（LC4）、e2e-lineup、e2e-stall、e2e-apex 因排程改的期待；e2e-v8 U40–U44。
不碰（U7）：econ.js、v8Info／gotText／askChat、loot.js、stalls.js 的整新吐司。

開工：HEAD 8a2bf43ec；工作區有 E5 未提交（engine、content、test、check-content、sim、rulers、TUNING）。

## 進度（容器重啟後從這裡接；先看 git diff 確認現況）

- [x] 讀 MAIN T1–T7／S1–S6、VERIFY3 第 3–5 段、BUGS N1、NOTES-E5、NOTES-U6
- [x] 1 程式：ui.js F1_PRI 新順序、f1Rank（傳說藏家那一位流派那則加權）、f1Of 兩格（來客／市集 mk）、f1Mem（save.v8.f1）、f1Can 同一則可再講、f1Take 存檔；lu7Say 輪不到＝0（第一晚先報名）；lockWin（v8＝第 1 輪都能講）、lockHint 佔位後輪詢；f1Want unlockHint 不再看 sellHintNow
  - stalls.js 不用改：host.first('mkHint') → f1Take(save.run,'mkHint') 自動走市集那一格
- [x] 2 舊測項改期待：e2e.spec #13（v7 C3：兩件以上＝帶第一件、carryAsk＝上一趟那幾件）；e2e-crowd LC4（第二次點小魚前等她 phase stay、沒在走）；e2e-apex #8（回標題再進第 1 位不出〔T7〕、記盲選／委託看過後跳第 2 位出一次〔T4〕）；e2e-v8 U12（委託那句：同一位重新整理不出〔T7〕、下一位才說）、U30（市集畫面自己一格：第一次市集那一位市集畫面 mkHint、來客畫面 lineup）
- [x] 4a 新帳號走到第 9 位 390x664（scratchpad v8/u8/probe-first.mjs、first-390-after.json、probe-390.out）：見第 1 段
- [x] 4b 新帳號走到第 9 位 375x548（first-375-after.json、probe-375.out）：跟 390 同一張表
- [x] 3 e2e-v8 U40–U44（runSizeU8；390x664 5/5）
- [x] 1b 上場那句在換輪那一位現在就講：收攤的錢／demo 吐司還在＝先等它們收掉（最多 4 秒），390 截圖原本老闆泡泡被 demo 吐司蓋住（u8-mk-back-lineup 改前），改後乾淨
- [x] 5 全部要跑的都跑完（見測試紀錄）；截圖兩個以上尺寸看過（市集、收攤回來上場那句、流派那則吐司第 3 位、第 9 位盲選泡泡、第一晚教學）

## 1 新帳號走到第 9 位（v8 開、&crowd=1、不加速、對決 forceWin、不買東西、每位看到安靜 4 秒才按「下一位」；探針 scratchpad v8/u8/probe-first.mjs＝U6 那支加市集截圖與字表）

種子 20261211，390x664 與 375x548 兩趟一模一樣（first-390-after.json、first-375-after.json；摘要 `node v8/u8/sum.mjs <json>`）：

| 位 | 改後（v8.3，本棒） | 則數 | v8.2（NOTES-U6 第 2 段） |
|---|---|---|---|
| 1 | 第一晚教學四句（night） | 1 | night |
| 2 | 老闆盲選那句（v8blind） | 1 | v8blind |
| 3 | 吐司「其他流派還鎖著：打倒傳說藏家，解鎖冷門流。」（unlockHint） | 1 | counterSell |
| 4 | 老闆「熟客有事找你，點他看看。」（v8ask） | 1 | v8ask |
| 5 | 吐司「包包越塞越滿？…」（counterSell） | 1 | lotHint |
| 6 市集畫面 | 老闆「今晚的市集都在中間，慢慢逛。」（mkHint） | 1 | mkHint（佔了整位） |
| 6 來客畫面 | 老闆「包包越來越厚了，這一輪挑五張上場…」（lineup） | 1 | —（順延到第 7 位） |
| 7 | 吐司「每位客人走了…」（lotHint） | 1 | lineup |
| 8 | 老闆「新的一批到了…」（lotAll） | 1 | lotAll |
| 9 | 老闆「今天幫你留了一張…」（dailyNew） | 1 | （沒量） |

- 每一格（來客畫面、市集畫面各一格）都是 1 則、每則一趟一次；存檔 v8.f1 最後只剩 `{"20261211#1#9":"dailyNew"}`（前面幾位的鍵都清掉了）。
- 跟 v8.2 比：流派那則從「新玩家第一趟聽不到」變第 3 位（T4）；上場那句回到換輪那一位（T3）；櫃檯、新貨提示各晚一位（照優先序順延，不是吃掉）。
- 熟客介紹兩則（crowdIntro／expertIntro）到第 9 位還輪不到（F1_PRI 最後面，跟 v8.2 一樣）。
- 老陳的過期吐司（askLapse）第 6 位照出（不是第一次的話，不排）。

## 裁定（自己定的；可逆）

1. **F1_PRI 新順序**：night → mkHint → lineup → v8blind → v8ask → unlockHint → counterSell → aceSwap → lotHint → lotAll → crowdIntro → expertIntro → dailyNew（ui.js）。
   - lineup 排到盲選、委託前面（T3「第 2 輪的新規則在用到之前講」）：換輪那一位盲選、委託那兩句平常早就講過了；沒講過（玩家太快按下一位）的順延到下一位，上場那句不能再晚。
   - unlockHint 排到櫃檯提示前面（T4）：它有期限（只在第 1 輪），櫃檯提示沒有。新帳號兩趟量都在第 3 位講（第 2 位盲選）。
   - lotHint 照舊在 lotAll 前面（T3「lotAll 照優先序順延」）：新帳號第 7 位 lotHint（它講「打完傳說藏家，整批貨換新」）、第 8 位 lotAll。要提前 lotAll＝F1_PRI 對調兩格。
2. **T4 最後一次機會**（f1Rank）：第 1 輪最後一位（傳說藏家那一位，r.round 1、r.idx 4）流派那則的排名升到第一晚之後（0.5），盲選、委託、櫃檯都讓它。
   為什麼：委託那句要熟客推門進來才講，熟客沒進門那一位整位就空著（U6 已記）；連續幾位都這樣的話流派那則會被擠出第 1 輪，T4 要「一定聽得到」。
3. **T4 講得出來**：佔了位的流派那則，700 ms 那一刻有面板／教學泡泡擋著＝每 0.4 秒再看一次（原本一次沒出就整位白佔）。只在排程開著時；?v8=0 照舊一次。
   流派那則成立的條件：排程開著＝`r.round === 1`（第 1–5 位的來客畫面）；排程沒開＝照舊 `E.canSwitchAce`（第 1 位開打前）。字一個沒動。
   f1Want unlockHint 不再看 sellHintNow（兩則都報名，照 F1_PRI 挑；排程沒開 f1Want 本來就不做事＝v8 關不變）。
4. **T3 市集那一格**：照那則的鍵分（k === 'mkHint' 走 `runTag#pos#mk`），不是照畫面分。市集畫面上只有 mkHint 會講（熟客介紹 crowd.js hintCheck 只在 live 模式跑，市集是 market 模式）；stalls.js 一行不用改（host.first('mkHint') → f1Take 自動走市集那一格）。
5. **N1b lu7Say**：上場那句報名後 `lu7Say = f1Can(r,'lineup') ? 4650 : 0`；第一晚那則（排名在它前面）在算之前先報名（只在 luF1 時、排程開著；後面原本那行照留，重報名不改結果）。
6. **上場那句等吐司收掉**：換輪那一位現在就講（市集收攤回來），收攤的錢、demo 那幾顆吐司還在＝每 0.2 秒看一次、等它們收掉（最多 4 秒）。
   改前 390x664 截圖老闆那句被「收攤前順手錄了一段 demo」吐司蓋住（v8.1 以前也是，只是 v8.2 把那句順延掉了才看不到）。只在排程開著時；v8 關照舊 450 ms 就講。
7. **T7 存檔欄位**：`save.v8.f1 = { 格的鍵: 那則 }`（格的鍵＝`seedKey#runNo#pos`、市集那格再加 `#mk`）。只存講出來的（佔位不存：重新整理後照當下重報名）；
   一換位（第一次用到這一位）就把別的鍵清掉＝最多兩個鍵（舊的一趟、前面幾位都清掉）；舊存檔沒有這欄＝空；值不是 F1_PRI 裡的字＝當沒有。排程沒開（v8 關）不寫。
   **同一則可以再講**：f1Can 的「這一格講過的就是 k」＝可以（重新整理時第一晚四句沒看完、市集那句重開市集）；各則自己的看過記號擋重複（firstTime 有排隊去重）。T7 擋的是「另一則」。
8. **e2e-econ #31**（不在必跑清單，但排程一改就碰到）：這一趟有 v8 快照（s3）時 (b) 先把流派那則記成看過（量櫃檯提示本身，同 U6 裁定 11）、(c) 只量櫃檯提示不再出；
   兩則撞在一起改在新的 (g)：同一位只講流派那則（櫃檯提示不出、不記）→ 再進來同一位兩則都不出（T7）→ 下一位輪到櫃檯提示。沒有快照照舊。
9. **e2e-apex #8**：回標題再進第 1 位＝流派那則不出（T7）；把盲選、委託記成看過後跳第 2 位＝出一次、記看過（T4）。排程本身 U42 量（不記看過、真的排）。
10. **e2e-v8 U12**：委託那句同一位重新整理不出（T7）、跳下一位（第 10 位）才講；U30：市集畫面另算一格，第一次市集那一位＝市集畫面 mkHint、來客畫面 lineup。
11. **e2e.spec #13**：上一趟兩件以上且這一趟有 v7 c3＝比「帶第一件、carryAsk＝上一趟那幾件」；一件以下照舊比全部。**e2e-crowd LC4**：第二次點小魚前等她 slot phase stay、沒在走（最多 15 秒）。

## 測試紀錄（跑到哪記到哪）

- check-content 過；lint-copy 過（句子 2834、原句 45、店主 71 逐字一致；LINES-REVIEW.md 照常重寫）；tutorial.test 509,837／0；t8.sh 過（T8_DIR＝scratchpad v8/u8/t8）。
- e2e-v8 390x664：U40–U44 5/5（e2e-u8-390.log）；改上場那句等吐司之後 U30、U40、U41 3/3（e2e-u8-390b.log）。
- e2e-econ #31（不在必跑清單；排程改了一定碰到）：改前 390 掛（流派那則排到櫃檯提示前面＋T7 同一位再進來不講）→ 改期待（見裁定 8）後 390＋375 2/2。
- e2e-v8 U12、U40–U44 375x548／430x932／360x640：18/18（e2e-u8-3sz.log）。U41 第一晚泡泡 v8 開 700–720 ms、v8 關 5354 ms；U42 三個尺寸流派那則都在第 3 位。
- U42 截圖改成吐司還在那一刻拍（原本 4.5 秒後拍、吐司已收）。
- e2e.spec 390＋375：82/82（#13 照 v7 C3 期待過）。e2e-v8 390x664 全部測項：57/57（U1–U44，含 U7 的 U35–U39）。
- e2e-crowd 390＋375：73/73（LC4 過）；e2e-lineup 28/28；e2e-stall 14/14。
- e2e-v8 375x548／430x932／360x640 全部測項：171/171（e2e-v8-full-3sz.log）＝四尺寸合計 228/228。
- e2e-apex 390＋375：45/45（#8 改後的期待過）。
- e2e-market 390＋375：第一輪 50/51（#15e [375] mood0 #app 溢出 18 px；當時另有兩支瀏覽器在跑，同 NOTES-U4「#15e snackSwap 溢出 16 px、四支並行時」那個偶發）→ 單獨重跑 MK_ONLY=15 [375] 10/10。
- e2e-prologue（LAB_SIZE）：375／430／360 各 58/58；390 第一輪 57/58（P7 B 瞬移 27.0 > 24.7，當時另一支在跑）→ 單獨重跑見下。
- e2e-v7 390＋375：92/92；e2e-unlock 390＋375：12/12；e2e-prologue 390 單獨重跑 58/58（四尺寸都過）。
- 收尾：check-content 過、lint-copy 過（句子 2834、原句 45、店主 71；LINES-REVIEW.md 內容沒變）、tutorial.test 509,837／0、t8.sh 過（T8 基準逐位元相同）。
- U42 改拍照時機後 390＋375 重跑 2/2；截圖 u8-lock-p3 兩個尺寸都看得到「其他流派還鎖著：打倒傳說藏家，解鎖異端流。」吐司＋老闆頭上「！」、不捲。

## 給主線

- ui.js 改了＝index.html 的 ?v= 要主線換（本棒不碰）。
- content.js trial.ui.lockHint 旁的註解還寫「第 1 位開打前」：v8 開時改成第 1 輪任何空位（字沒動）；content.js 不在本棒範圍，留給主線順手改註解。
- 新帳號 lotAll 自然走在第 8 位（lotHint 第 7 位講「整批貨換新」、下一位才講整批換新的那句）；要提前就是 F1_PRI 對調 lotHint／lotAll 兩格。
- 熟客介紹（crowdIntro／expertIntro）排在最後，新帳號第 1–9 位每位都有更高的那則＝第 10 位以後才講（跟 v8.2 一樣晚）；要提前得往前挪，會擠掉櫃檯／新貨那幾則。
- e2e-econ #31 不在必跑清單但改了（裁定 8）；主線全跑時一起驗。e2e-market #15e、e2e-prologue P7 B 兩個偶發都是兩支以上瀏覽器並行時，單跑過。

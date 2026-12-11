# v8 第 2 棒：引擎（二）施工筆記（NOTES-E2.md）

規格 `dev/v8/SPEC.md`（r2）。範圍：§4 委託引擎、§6 精神的模擬策略、engine.test 委託節、check-content ask、§7 W1–W6 量尺。

## 進度（容器重啟後從這裡接）

- [x] 讀 SPEC、NOTES-E1
- [x] 讀 engine v8 段、content C.v8、sim、policies、熟客（C.regulars 6 位、likes 停留點 c-<箱>）
- [x] content：C.v8.ask.by、ui 委託字（askMore／askBar／askGive／askKeep／askPick／askSwap／askDone／ownerAsk＋askBy 每位熟客 open／hint／ini／got／thanks／kept／lapse）、rules.ask 開
- [x] engine：委託（v8Ini／v8AskPool／v8AskPos／v8AskPick／v8AskRoll／v8AskShelf／askView／askLines／askSwapIds／askKeepCore／askSync、buy 目標→got、choose askGive／askKeep、startFight 自動留著、讀檔修正 fixWaveC、統計 stats.v8.ask*）；冒煙 20 趟 39 件（scratchpad v8e2/smoke.mjs）
- [x] check-content ask（V8_UI 改、V8_UI_HOLES、V8_ASKBY、perRound 只准 1）、lint-copy 每位熟客的字（askBy；場景名加「熟客委託」）：兩支都過
- [x] engine.test #62 委託（45 條過）；#61 改四處：V8_IMPL 五條都接上、擋「打開沒接上的規則」改用假 V8_IMPL、v8Of 預設清單多 ask、同一個種子 v8 開關架上比較扣掉委託目標那一格（step 的 cPolicy 帶 v8pol:false＝策略不做 v8 的事）
- [x] 策略（engine：V8_POL／v8Pol／v8Plays／v8TagTarget／v8AskPolicy／v8BlindPolicy／v8MintPick；shopPolicy 開頭委託、買完配件後盲選、一般買的候選跳過委託目標；runPolicy 同分拿帶籤；doctorPick 洗壓之後整新、doctorValue 加整新的價值；finishFight 記 stats.v8.plays）。#61、#62、T8 照過
- [x] sim 新統計：--v8stats、--v8pol、每格 v8x（W2／W4／W5／W6＋run.stats.v8 每趟平均）；play() 第 7 個參數 VS（W5 拷貝對照）。T8 照過。冒煙 n20（v7readerH）：委託 5.9 件／趟全交、盲選 20.4 包／趟、整新 0.75、第 11／16 位牌堆帶籤 1.39／1.76、W5 15–23%
- [x] engine.test #63 v8 策略（31 條過；engine 多匯出 mkMains、doctorPick 給測試用）
- [x] 量尺 `dev/v8/build/rulers.mjs`（吃開／關 JSON，或 --run 自己叫 sim：每批每支策略開關各一支、--jobs 4、關那一組放 --offdir 重用）
- [x] 試跑 cap 30（第 0 批）→ W2 +5.6、W5 16.5% 不過；起點三批：W1 −1.5、W2 +5.2、W5 15.6% 不過
- [x] 拆解（cap 16、v7readerH＋novice、第 0 批，一次動一個旋鈕）＋W1 拆解（cap 5、新手、三批）
- [x] 第 1 輪（近全新 3／2、種類 3:5:2）：W2 +4.0 過、W5 18.4%、W1 −1.2 不過
- [x] 第 2 輪（＋W1 回退：loot.from 6、保底固定近全新 loot.firstK、盲選 from 6、委託 from 8；策略：會讀的把簽名算進期望值 signV 2）：W1 −0.7、W2 +1.6、W4 1.00／1.88、W5 19.7%、W6 過 → 定案，寫進 content.js
- [x] engine 多兩個鍵 loot.from／loot.firstK（v8RowTag；沒給＝起點行為）＋check-content 白名單；engine.test：#61／#62 改用規格起點值的拷貝 C0V8S（驗機制），#63 末段驗出貨的數字與簽名估值（34 條）
- [x] 正式跑（cap 300、七支、三批 --i0 0／200／400；出貨 content 直接跑）＋TUNING.md 定案節：W1 −0.7、W2 +1.6、W3 中位 35 對 33、W4 1.00／1.88、W5 19.7%（差 0.3，報告尺）、W6 過；第 1–30 位跟第 2 輪逐值相同
- [x] 全套測試：engine.test 3,078,346 過 0 敗；tutorial.test 509,837 過 0 敗；check-content 過；lint-copy 過（2812 句，LINES-REVIEW.md 重寫）；check-covers OK；t8.sh「T8 過」

## 委託設計（施工前定的；實作照這個）

- 狀態 `run.ask = {round, pos, who, id, bin, k, state, paid?, kv?}`；state：`open`（架上有、可以找）→ `got`（在架上買到了、還沒決定交不交：那張先不進包包，錢已扣）→ `done`（交了：退實付、換好籤）｜`kept`（留著＝進包包，委託結束）｜`gone`（這一輪過完沒交，過期）。
- 什麼時候出：每輪一件。這一輪第 g 位打完之後的空檔（g＝1–3，即第 1–4 位之間），而且那一位 ≥ ask.from（第 1 輪 from 3＝只有第 3、4 位之間）。g 用 hash01(v8#ask#gap#輪…) 在合格的空檔裡挑。advance／jumpTo／draftDone 叫 v8AskRoll。
- 哪位熟客：C.regulars 照 weight 用 hash 挑，跟上一件不同人（能換就換）。籤＝C.v8.ask.by[who]。
- 目標：先挑箱（那位熟客 likes 的停留點 c-<箱>，有候選才算；沒有就全部分類箱），再在那一箱挑一張：卡的 bin＝那一箱（分類箱：不收 new／feature／picks）、C.bins 有中文全名、一般稀有度（SHELF_RARITY）、非頂點、非特價箱、非王牌、有年代、有藝人名、有試聽 previewUrl；
  不在包包、不在這一輪這一檔（lot.bins 全部）、不在現在架上、不在特價箱、不是現在那包盲選。hash 定（wcPick）。
- 放架上：每位上架（shelve）之後 v8AskShelf 把它補在那一箱最後（只在 open、架上沒有同一張時）；不動補貨 rng。
- 買到：choose buy 目標那張 → state got、扣錢、從架上拿掉、lot.gone 記；**不進包包**；effects {askGot, who, spend}。
- 交：choose {type:'askGive', cardId}（cardId＝要換籤的那張；不能王牌；同一種籤不收；包包裡沒有能換的才可以不給）→ 退 paid、tagSet、state done；effects {askGive, who, refund}＋{tagCard, k, from}。
- 留著：choose {type:'askKeep'} → 照 buy 的記帳進包包（v7 A3 架上那份照 got 時存的 kv）、state kept。got 狀態沒決定就開打（startFight）＝自動留著。
- 其他方式拿到目標（戰利品、收音機）＝那張進了包包＝委託結束（kept）。
- 過期：換輪時 open／got 的（got 不會留到換輪：開打前已自動留著）→ gone；物件留著給畫面講那句，到下一件蓋掉。
- 委託要 tag 也開著（籤是報酬；跟 E1 裁定 15 同一套）。

## 策略（第 2 棒；engine 的 v8 策略段，`bargainPolicy` 前面）

- 一律 `v8Pol(run, o)`：這一趟有 run.v8、而且 o.v8pol 不是 false。v8 關＝run.v8 不在＝一行都不走（T8 照過）。engine.test #61 的「同一個種子 v8 開／關架上一樣」那條拿 `{v8pol:false}` 讓策略不做 v8 的事。
- 委託（v8AskPolicy，shopPolicy 最先做）：目標在架上、錢夠＝買；買到（got）＝交，換籤那張＝v8TagTarget。錢會退，不用留底。shopPolicy 一般買的候選跳過委託目標（不然會先被當普通唱片買走、還沒交就變 kept）。
- 換籤／整新放哪張（v8TagTarget）：沒籤的優先 → 現在上場的那幾張（lineupOf）優先 → 這一趟出過最多次（finishFight 記 run.stats.v8.plays：主線客人場、tag 開著、每手 pId、王牌不算）→ 主力分數 luScoreOf → id。
- 盲選（v8BlindPolicy，買完唱片、配件之後、瘦身之前）：能買、扣掉之後還有 V8_POL.blindKeep（4000＝市集門票的 reserve 同一個數）才買。
- 戰利品（runPolicy）：照舊挑 bagGain 最大的；那張沒籤、列裡有帶籤的而且 gain > BAG_EPS、差在 V8_POL.tie（0.05）以內＝改拿帶籤的。
- 醫生（doctorPick）：洗（聽膩的主力）、重壓照舊優先；都不做＝整新：主力（mkMains）裡沒籤、能整新的，挑 v8TagTarget；扣掉還留得下 reserve。doctorValue 加整新價值 V8_POL.mintV（已經值得去＝只加三成）。
- 出牌：不另外寫。會讀的那幾支（thoughtful／humanRead／v7readerH／v7reader）走 evPick，evPick 的 preview 已經含籤（outcome 的 tagStep），讀得準＝剋中機率高＝首版的期望值高；沒把握＝近全新少輸。新手／formula／v7safe／v7back 走 onAxis（同軸最大星），不看籤（W5 冒煙：新手 0%）。
- 簽名（evPick 的 v8SignV；第 2 輪加的）：王牌已經丟出去、等「看穿」翻面（enc when 'caught'、state 'wait'）時，簽名那張剋中、他沒倒、而且不是本來就看得出來的唬＝多 V8_POL.signV（2，跟 evPick 王牌成本同一個尺度；give 不是 again 給一半）。沒有 st.pTag＝0＝逐字舊算法。
- 數字開在 `EN._v8Pol`（tie 0.05、blindKeep 4000、mintV 0.8、signV 2；sim `--v8pol k=v,…` 調著量；出貨不動）。

## sim 的 v8 統計（v8x；欄位見 sim.mjs 檔頭 v8 那段）

- `--v8stats`：v8 關著也記（量「關」那一組的 W2／W6 用；不給＋--v8 off＝JSON 一個欄位都不多＝T8）。
- W5 的定義：這一手「主打色（backOf）相同、可出（legalActions、不含王牌）的有兩張以上，而且其中有帶籤的」；在兩份 EN.clone 上各問一次同一支策略（null 亂數、這手之前 mem 的 structuredClone），一份帶籤、一份 pTag 清空，出的那張（卡 id）不一樣＝籤改變了出牌。另記 w5any（有籤的可出、可出 ≥2 張就算）。

## 裁定（第 2 棒）

1. **委託的 got 狀態**：買到目標那張先不進包包（規格「交出去的那張從頭到尾沒進包包」），交／留著二選一；沒決定就開打＝自動留著（不讓一張唱片卡在半空）。
2. **委託要 tag 也開著**（籤是報酬；跟 E1 裁定 15 同一套）。
3. **目標排除整個這一檔（lot.bins 全部）**，不只現在架上：不然同一張可能在別箱冒出來，「只在它原本那一箱」就不成立。
4. **熟客常帶的籤**：小魚、阿芳＝近全新；阿凱、老陳＝首版；大頭、周姐＝簽名（照 C.regulars 的人設；註解寫在 content）。
5. **三批種子**：任務寫「--i0 0/1/2」，照「第 0／1／2 批」解＝--i0 0／200／400（--i0 是趟號起點，0／1／2 會重疊 199 趟；v7 TUNING 的先例）。
6. **調整輪用 cap 30、定案用 cap 300**（v7 先例）：W1、W2、W4、W5、W6 只看第 1–16 位，同一個種子第 30 位以前逐手相同；W3 的深度要 cap 300。兩組都加 --v7lite（逐手相同、只是快）。
7. **W5 的「同色」＝主打色（backOf）相同**、可出（legalActions、不含王牌）≥2 張、其中有籤；另列 w5any（有籤的可出、可出 ≥2 張就算）。量法：同一局面兩份拷貝（帶籤／清掉籤）各問一次同一支策略，出的那張不一樣才算。
8. **W1 的回退照 SPEC §7 字面整包做**（保底以外的第 1 輪來源延後到第 2 輪＋委託延後一輪）；拆解量到盲選、委託在第 1 輪本來就不影響新手第 1–3 位（新手錢不夠買盲選、委託最早影響第 4 位），真正讓新手變好打的是保底那張與第 2、3 位的戰利品籤。保底那張規格說必有，所以多一個 loot.firstK 把它固定成近全新（近全新 3／2 之後是取捨、不是白送；新手照提示剋、剋中多，近全新反而少扣）。主線若想讓盲選回到第 2 位起、委託回到第 3、4 位之間，量尺上 W1 不受影響（拆解 noloot＝7.0% 對關 6.8%），可以自己決定。
9. **W5 只到 19.7%（門檻「≥20% 算有效」是報告尺，不是硬門檻）**：拆解裡所有在 check-content 範圍內的旋鈕都把它推不過 20%（首版 hit 3 也只 +0.2、W2 卻 +2 點），定案不再為它多犧牲 W2。理由寫在 TUNING.md。
10. **第 3 輪沒用**：第 2 輪的 W1、W2、W4、W6 都過，W5 卡在天花板，W3 要看 cap 300 那一組；三輪的額度留一輪沒用。

## 留給畫面棒（第 3 棒）

- **委託的資料**：`EN.askView(run, content)`。
  - 回 null＝沒有委託。
  - `live`＝這一輪、還沒結束（open／got）。
  - `who`／`name`：哪位熟客。`C.regulars[who]` 是他在店裡的那個人，「！」掛在他頭上。
  - `onShelf`：目標在哪一箱，null＝不在架上。
  - `dec`／`binZh`／`ini`：三個描述。
  - `lines.{open, hint, ini, got, thanks, kept, lapse, bar}`：字已經代好。bar＝來客畫面那條細條「委託：70 年代的爵士」。
  - `state` 'got' 時多 `paid`，還有 `swap`＝能換籤的那幾張（askSwapIds：不是王牌、不是同一種籤）。
- **流程**：
  1. 點熟客：**存檔第一次點熟客的冷知識保證段照舊先講**，委託接在後面。三段照順序：
     - open＋▶，試聽就用那張的 previewUrl；靜音或沒有試聽就跳過 ▶。
     - hint。
     - 「還有呢？」（ui.askMore）之後出 ini。
  2. 在箱子裡買到目標：choose buy 照舊，effects 會多 `{askGot, who, spend}`，而且那張不進包包。接著跳確認：`lines.got`，兩個鈕是 `ui.askGive`／`ui.askKeep`。
  3. 交：`lines.thanks`。換籤面板用包包格子（跟賣給老闆那頁同一個樣子），只能點 `swap` 裡的那幾張。點了已經有籤的那張，要先問 `ui.askSwap`。
     - 送 `choose {type:'askGive', cardId}`。effects 是 `{askGive, who, refund}`＋`{tagCard, k, from}`；完成那句是 `ui.askDone`。
     - 包包裡沒有能換的：不給 cardId 也收（只退錢）。
  4. 留著：送 `choose {type:'askKeep'}`，effects 是 `{gainCard, askKeep}`，講 `lines.kept`。
  5. got 狀態沒決定就按開打：引擎自動留著（startFight）。畫面最好在開打前就逼他選。
  6. 過期：state 'gone'（換輪時）。下一輪開頭讓熟客講 `lines.lapse` 一次就好（畫面自己記講過了沒）。
- **第一次有委託**：舞台上老闆那句泡泡 `ui.ownerAsk`，不擋操作，做下一個動作才收，同 v7BacksSay 的做法。
- **出貨的時機**（第 2 棒調過）：
  - 第一件委託在第 8、9 位之間（以前是第 3、4 位）。
  - 盲選第 6 位起。
  - 這一趟第一次戰利品必有一張近全新，其他戰利品籤第 6 位起才有。
  - 所以新帳號第 1–3 位只會看到第 1 位那張近全新（跟第一句小提示 tipTag 一起），W7「第 1–3 位 v8 小提示 ≤1 則」比較好守。
- **錯誤碼**：
  - askGive：off／noAsk／notNow／noCard／notInBag／ace／sameTag。
  - askKeep：off／noAsk／notNow／owned／bagFull。

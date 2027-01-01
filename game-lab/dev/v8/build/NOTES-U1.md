# v8 第 3 棒：畫面（一）施工筆記（NOTES-U1.md）

規格 `dev/v8/SPEC.md`（r2）。範圍：§6 第 1 點（唱片籤在各處）、第 2 點（對決裡生效）、第 5 點第一則小提示（tipTag）；e2e-v8 第一部分（籤）。

## 進度（容器重啟後從這裡接）

- [x] 讀 SPEC、NOTES-E1、NOTES-E2、TUNING
- [x] 讀 ui.js（v7TipWalk／V7_TIPS、coverHTML／tileHTML、包包 bagSheet、上場面板 luPanelHTML、loot host）、duel.js（tileHTML、chipHTML、restTag、layoutHand、clashText、showCallout、bigOf、lpItem）、loot.js、econ.js counterSellHTML、cardinfo.js、tutorial.js（queueTip 只在對決裡；firstTime 的 soft 佇列在對決外也能出）

## 設計（施工前定的）

- 籤的樣子：共用 class `.v8t`（style.css），`data-k`／class first｜mint｜sign；白底一行小字，首版深紅 #a3171f、近全新青綠 #0a7d70、簽名藍黑 #1c2b52＋楷書（手寫感）。不用金色。
- 小提示 tip_v8tag：字＝C.v8.ui.tipTag，ui.js 執行時併進 C.coachTips（V8_TIPS／v8TipWalk，照 v7TipWalk）。兩個出口共用同一個 seen 鍵：
  (1) 戰利品列（對決外；tutorial.js queueTip 只在對決裡）：loot.js 翻開帶籤那張、第一次那句（firstLoot）說完之後，host.v8Tip → ui.js → T.firstTime('tip_v8tag', [籤], {soft:true})（tutorial.js 多一個 o.soft：coachTips 的 id 也能走 soft 佇列＝等點、點哪裡都收、算看過）
  (2) 對決：手牌第一次有帶籤的牌（handStart）→ hint('tip_v8tag', ['v8t-i'])（萬一戰利品列那則沒出到，例如很快就按了收這張）
- [x] 程式第一版（還沒開瀏覽器看）：style.css .v8t／.v8line；ui.js v8r／V8U／v8TagName／v8TagOf／v8TagHTML、coverHTML o.tag、包包 tag、上場面板（lu-bt 封面、lu-slot 的 luMini {tag:true}）、v8InfoTag（唱片資訊）、V8_TIPS／v8TipWalk／v8TipSoft、loot host v8Tip；
      duel.js V8T／U8／tagK／tagSpan／v8Ct、手牌 .v8t（data-tut v8t-i）＋layoutTags（露出寬不夠＝直排 .v、露右緣＝.r）、牌桌你那格、上一手小列（專輯名前）、結果框 .v8c／.v8s、上一手那行、bigOf 簽名＝看穿、handStart tip_v8tag；
      duel.css v8 段；loot.js tagAt／coverHTML tag／whenAllUp→tagTip；econ.js 賣給老闆格子；cardinfo.js v8HTML；tutorial.js firstTime o.soft
- [x] 瀏覽器看過：手牌 390x664／375x548／360x640（窄條自動直排）、翻開那張＋牌桌你那格、屬性鈕不擋；戰利品列第一次＝近全新、firstLoot 那句後約 5.3 秒出 tipTag（soft，框在籤上）— 截圖 shots/u1/x-*.png
- [x] 三支 e2e 的 TIPS 清單加 tip_v8tag（e2e-fb1／e2e-v7／e2e-v7-run）
- [x] tests/e2e-v8.mjs 第一版（U1 手牌、U2 結果框、U3 唱片資訊、U4 戰利品列＋第一次小提示、U5 包包／上場面板／賣給老闆、U6 對決備援小提示、U7 v8 關）— 還沒跑
- [x] style.css：「店內取得」那條（.badge.store／.lexp 貼下緣）＝籤站到它上面（bottom 14px）
- [x] e2e-v8 四個尺寸 28/28（U1–U7；log 在 scratchpad v8/u1/e2e-v8-4.log）。修過：量「看得到」時籤本身 pointer-events:none → 量的時候暫時打開；近全新被剋的造法（差 2 星剋不動）→ 他那張換複本調星
- [x] e2e-duel 121/121；e2e-loot 13/14（#7 375×548 寶箱：第一次的小提示泡泡 auto 放到下面、蓋住三顆「收這張」，tapReady 點不到）→ 修：tutorial.js firstTime soft 多 o.bubble，ui.js 戰利品列那則固定放上面（'above'）；截圖 x-chest-*.png 看過，鈕空出來了
- [x] e2e-v8 U2 加「簽名也是翻面的觸發」小項（翻面等條件時他照實出、簽名剋中＝encore via 'sign'）；375×548 結果框壓成一行（.v7x1）時簽名那句被省略號吃掉 → duel.css 簽名那句跟翻面金字一樣留著自己一行（選擇器加重）

## 裁定（第 3 棒自己定的）

1. 第一次看到籤的小提示兩個出口、同一個 seen 鍵 tip_v8tag：(1) 戰利品列／寶箱翻開帶籤那張、第一次那句（firstLoot）說完（3.8 秒）才出，soft 佇列（等點、點哪裡都收、算看過；泡泡固定放上面，不蓋「收這張」）；(2) 對決裡手牌第一次有帶籤的牌（handStart hint，queueTip 那條；停滿 READ_MS 算看過＝tutorial.js 現行）。只在真的一趟（v8TipSoft／v8TipWalk 擋掉 auto、教學重看、切磋、序章、duelLab、試聽重播）。
2. 牌桌你那格（預覽與出手後）也掛籤（規格沒列，跟手牌接得上）；上一手小列的籤放在專輯名前面（28px 小封面放不下）。來客畫面上場列的小封面（30px）不畫籤；上場面板與換上場的單子有。
3. 結果框小籤的正負號照「扣的那一邊」的實際加減：首版剋中 +2、首版被剋 +1、近全新被剋 −3、近全新剋中 −2（chip '{name} {d}'）。簽名剋中不出小籤，另起一行 signLine，「看穿」的章照走（bigOf 多一個條件）；翻面 via 'sign' 的金字照現行。
4. 結果框放不下（v7x1／v7x）時簽名那句跟翻面金字一樣留著一行（它是這一手算看穿的理由）。
5. 手牌疊著時露出的那條不夠寬＝籤改直排（.v）；打開一張後右邊那疊露右緣＝籤換到右下（.r），跟 v7 小標 .r 同一個條件。休息中的牌籤疊在休息籤上面。
6. 包包「店內取得」那條貼封面下緣：籤站到它上面（bottom 14px）。
- [x] e2e-v8 加 U1b（第 7 位休息中的牌：籤疊在休息籤上面）— 等 loot／econ 跑完再跑四個尺寸
- [x] 離線檢查（改完 tutorial.js bubble 之後重跑）：tutorial.test 509837/0、lint-copy 通過、check-content 通過；engine.test 3078346/0、check-covers OK、t8.sh 過（逐位元相同）
- [x] e2e-loot 14/14（修過寶箱泡泡之後）、e2e-econ 54/54（兩個尺寸）；e2e-duel 121/121（先前）。e2e-fb1、e2e-v7 跑中
- [x] 戰利品列小提示：375 寬第一次那句是等點的吐司（12-10 回饋六），之前小提示會跟它同時在 → loot.js tagTip 等吐司被點掉才出（每 400 ms 看一次、最多 30 秒；一直不點＝這一列不出、留給對決那一則）。U4 跟著測「吐司還在時沒出、點掉之後才出」，四個尺寸過
- [x] e2e-fb1 26/26（兩個尺寸）
7. 第一次的小提示在戰利品列：375 寬第一次那句是等點吐司，吐司點掉才出（同一時間只有一則等點的）；泡泡固定放上面（不蓋「收這張」）。
8. 簽名翻面那一小項（U2）用「翻面已在等條件」（enc.state 'wait'）＋他照實出來造，不經丟王牌／發動那一手（頂點卡的一場 API play({apex:true}) 沒有走到發動，這條路留給之後要測發動的人）。

## 交件時的測試（全部在 2026-12-10 最後一版程式上）

- check-content 通過、lint-copy 通過（LINES-REVIEW.md 照例重寫）、tutorial.test 509837/0、engine.test 3078346/0、check-covers OK、t8.sh 過（v8 關＝基準逐位元相同）
- e2e-v8 四個尺寸 32/32（U1、U1b、U2、U3、U4、U5、U6、U7 × 4；截圖 /tmp/claude-0/s/913273823859/scratchpad/v8/shots/u1/u1-*.png）
- 兩個尺寸（390×664、375×548）：e2e-v7 92/92、e2e-duel 121/121、e2e-loot 14/14、e2e-econ 54/54、e2e-fb1 26/26

## 留給下一棒

- §6-1「盲選拆開」那一處的籤（盲選畫面不在這一棒）；e2e-v8 第二部分：盲選、委託、`?v8=0` 從網址開新的一趟、新帳號走完序章後第 1 位戰利品有籤＋第 1–3 位 v8 等點小提示 ≤1 則
- 這場紀錄（recap.js 的逐手列表）沒有接 v8 小籤／簽名那句（recap 用 clashText，沒有經過 duel.js v8Ct）；規格只列到上一手那條，要不要補由主線定
- index.html 的 ?v=122 沒動（照往例主線驗收時一起加）
- e2e-crowd 的 TIPS_SEEN 從靜態 C.coachTips 拿，不含執行時併進去的 tip_v8tag（那支不進對決、不領獎，沒加）

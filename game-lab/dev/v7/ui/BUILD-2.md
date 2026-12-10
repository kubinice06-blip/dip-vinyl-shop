# v7 店主第一次試玩回饋：實作紀錄（2026-12-10）

依據：`FEEDBACK-1.md`（七點與主線裁定）、`RULINGS.md`。這份照段落記：每一段的進度表、自己定的裁定、實測。

## A 段「引擎與教學」＝回饋一、二、五

### 進度

- [x] 0　開工前 `t8.sh` 是過的（n=60，基準 `6ea4269af1f4`）
- [x] 二-1　`C.gifts`／`TUT_HANDS`／`C.tutorial.expect` 改成每一手出最高軸；`check-content` 加規則；三張新禮物補老闆介紹句（`pitches.json` → `cards.js`）
- [x] 二-2　新的 T8（`sim.mjs --t8base`＋`t8.sh`）；`build/NOTES.md` 最後一節
- [x] 二-3　`tutorial.test`（505,196 過）、`check-content`、`check-covers`、`lint-copy` 過
- [x] 二-4　`engine.test`（3,078,115 過、0 沒過）
- [x] 一　新帳號序章那一趟帶 v7 快照（`createRun` 給 `v7Prologue`、`v7r` 在序章進行中回 false）；`V19`、`R0n`（兩個尺寸都過）
- [x] 五　猜中 +$500（`C.guessBonus`、引擎入口、老闆那一句、吐司、測試）
- [x] 全部既有 e2e 兩個尺寸（23 支全綠；`e2e-v7` 80/80；另外加跑 `e2e.spec` 82/82）
- [x] 截圖（`/tmp/claude-0/s/913273823859/scratchpad/v7/fb1/`，375×548）
- [x] `index.html` 的 `?v=` 116 → 117（店主的瀏覽器才會抓到新的 `content.js`／`engine.js`／`ui.js`…；主線之後要再加就再加）

### 裁定（規格沒寫到、自己定的）

**A1　禮物換的三張，有兩張跟 FEEDBACK 的表不一樣（同星數的替代）。**

FEEDBACK 定的三張新卡各撞到一條既有的檢查：

| FEEDBACK 定的 | 撞到什麼 | 這一版用的 | 星數 |
|---|---|---|---|
| Bonobo《Dial 'M' for Monkey》冷門 4（殿堂第 2 手） | 熟客「大頭」的牌組（`regulars.datou.enc.deck`；`check-content` LD4 擋「熟客牌組跟老闆四張重複」）＋ELEC 箱 | **陳建年《大地》冷門 4** | c3 o4 h2（跟 Bonobo 那張一模一樣） |
| Ornette Coleman《This Is Our Music》硬蕊 4（殿堂第 4 手） | 只在 JAZZ 箱 | 照用 | c3 o2 h4 |
| 閃靈《失竊千年》硬蕊 4（流亡第 4 手） | 客人「地下樂團吉他手」的牌組（`enemies.broke.deck`；`check-content` 擋「牌組／禮物／特價箱彼此不重複」） | **Ryoji Ikeda《1000 Fragments》硬蕊 4** | c3 o4 h4（冷門硬蕊並列最高，可以挑） |

為什麼換禮物、不換客人的牌：客人牌組是調過的（主屬性、峰值、唬人色張數都有檢查，TUNING 的數字也是照這些牌量的），而且照 FEEDBACK 的張數走會變成「你拿閃靈那張當禮物、吉他手也出同一張」。換一張同星數的禮物只動內容、可逆。核心卡裡「硬蕊嚴格最高、不在任何牌組」的只有 Ornette 那一張（已經給殿堂），所以流亡那一張只能挑並列的（冷門 4＝硬蕊 4）；三組前四手他扣的照 FEEDBACK 都是 16。

主線若要照原表用 Bonobo／閃靈：要另外替大頭、吉他手各補一張牌（並過那兩條檢查），這一版沒做。

**A2　禮物可以同時在箱子裡。** 核心卡裡冷門最高、硬蕊最高的都在箱子（TW／JAZZ／ELEC）。`engine.drawLot` 本來就不上包包裡的，所以拿那一派開局的那一趟架上不會出現自己的禮物，別派照樣買得到。`bake-cards.mjs` 的 `BIN-OVERLAP` 與 `check-covers.mjs` 第 4 項改成不算禮物（牌組、特價箱、王牌、掉牌照舊互斥）。沒有把三張從箱子拿掉：拿掉會動到每一趟的進貨亂數（v7 全關的 sim 也會變），T8 要換回去的範圍就不只禮物與課表。

**A3　換下來的三張**（Miles Davis《Cookin'》、Brian Eno《Ambient 1》、Magma《MDK》）留在卡池：`deck-lists.json` 的 `keep_pool`（跟 11-13 那次同一個做法）。唱片櫃裡已經有的人照樣有。

**A4　推薦語不用整份重烘。** `bake-cards.mjs --covers-only --no-verify`（完全不打網路）多做一件事：照 `pitches.json` 重套推薦語。這次 `cards.js` 的差異只有那三張的 `pitch` 與檔頭兩行。

**A5　第 5 手（剋不動那一課）照舊**：出的是特價箱挑的那張的冷門，那張的最高軸不一定是冷門（FEEDBACK：「照舊找最左邊特價箱的」）。`check-content` 的新規則只管他的六手與你的第 1–4 手。

**A6　T8 換回去的只有 `C.gifts` 與 `C.tutorial`**（`sim.mjs --t8base`，不寫進 report）。驗過不是空轉：不給 `--t8base` 時 JSON 跟基準不同，給了相同（n=60、n=200）。

**A7　「序章那一場進行中當成沒有快照」不只 `v7r`。** 畫面上讀快照的還有四個地方，一起加同一個判斷（`run.prologue !== 'pending'`）：`ui.js` 的 `v7RuleRun`（規則卡）、`relicOf`（配件名字與說明）、`econ.js` 的 `v7run`／`relicOf`、`cardinfo.js` 查王牌翻面那一段。不加的話序章那一場的規則卡會多出 v7 的那幾行、王牌資訊會寫翻面。引擎不用動：`fightSetup` 在序章不傳 v7，那一場的對決沒有快照。

**A8　序章打完的領獎走 v7 的路，畫面與引擎一致（實測，`V19`）。** 打贏那一刻引擎就把 `run.prologue` 改成 `'done'`，所以領獎已經是 v7：
- 掉的那張（Eminem）：`pending` 沒有 `kept`（戰利品保留星數只記非序章的場），收進包包是卡池原星。
- 老闆送的三件（防塵套、黑膠唱針、洗碟水）：面板上的名字與說明＝`E.relicInfo(C, id, run.v7)`（洗碟水是 v7 的說明「同色沒輸，多扣他 3。」），跟引擎這一趟用的同一份。三件裡沒有加星的配件，主修只帶一件那條碰不到。
- 第 1 位開打前的挑王牌面板照舊跳（v6 既有的，每份存檔一次）；身上只有一件配件，不跳帶一件面板。
- 第 1 位：`.dl.v7`、他那格三張色背、老闆那句「封套寫什麼，他才出得了什麼。」出現一次，丟第一手收掉；第 2 位不再說。

**A9　猜中有賞怎麼接的。**
- 數字：`content.js` `C.guessBonus = { money: 500, toast: '猜中 +${n}' }`（`money` 設 0＝整件事不發生，那一句也不播）。
- 引擎入口：`E.guessBonusOf(content)`、`E.newRun(content, { prologue: true, guessRight: true })` → `run.money += 500`、記 `run.guess = 500`。只有序章那一趟、只在開局加一次；沒猜中不加這一欄（run 逐字不變）；不取亂數。畫面不直接改 `run.money`。
- 為什麼在開局加、不在老闆開口那一刻加：猜歌的時候這一趟還沒建（挑完王牌才 `createRun`）。老闆說那一句時出吐司，錢在幾句之後挑完王牌的那一刻進帳。
- 劇本：`script.prologue` 在 `O8r` 後面加一步 `O8g`（`if: 'guessBonus'`、`bonus: 'guess'`）。旗標 `guessBonus`＝猜中而且 `money > 0`。吐司掛在逐句執行器新加的 `ctx.onBeat`（每一句開始前叫一次；只有序章用）。`O8r` 原句一個字沒動。
- sim 不猜歌（不給 `guessRight`），v7 全關的 sim 不變（T8 過）。

**A10　`engine.test` 的舊段落釘在 12-10 以前的禮物與課表**（`GIFT0`，跟 `ASOFF`／`V7OFF` 同一個做法）：#29–#35 的黃金雜湊是照舊禮物算的，重算等於丟掉對照。出貨的禮物另外在 #14 查（`check-content` 的新規則）。另外兩處跟著現況改：#47 的字（「丟過的唱片休息 {n} 手。」，RULINGS 22 改過字、測試沒跟上，開工前就是紅的）、#41 比的禮物改成那一段自己用的那一份。新增 #59（猜中有賞＋序章那一趟的快照）。

**A11　既有 e2e 怎麼處理新帳號那一趟變成 v7。** 23 支既有的 e2e 原樣跑就全綠，沒有一支要加 `&v7=0`（會真的走新帳號序章再往下打的 `e2e-career`、`e2e-crowd`、`e2e-apex`、`e2e-fac`、`e2e-pool`、`e2e.spec` 量的東西在 v7 的一趟一樣成立）。動到的只有四處：
- `e2e-v7.mjs` `V0`（v7 全關的逐像素比對）：底圖是 12-10 以前拍的，手牌裡有 Miles Davis、Brian Eno 的封面。種那一趟時把經典流的禮物換回底圖那四張（`start()` 多一個 `o.gifts`），兩個尺寸差 0 個像素＝v7 全關的畫面沒變。
- `e2e-v7.mjs` 新增 `V19`；`e2e-v7-run.mjs` 的 `R0n` 改成「序章那一場舊畫面、打完換成 v7 那一套檢查」。
- `e2e-prologue.mjs`：劇本逐字比對（P13）的展開加 `guessBonus` 旗標；新增 P14（猜中 `run.guess` 500、猜錯沒有這一欄）。

**A12　`?v=` 116 → 117。** 店主說「我點開沒有新東西還是長一樣」，原因是 A 段修的那個（新帳號那一趟沒有快照），但換了 `content.js`／`engine.js`／`ui.js`／`cards.js` 之後不換 `?v=`，瀏覽器會拿舊檔。這一段先加一號；主線驗收時要再加就再加。

### 新字（給店主看）

| 鍵 | 句子 |
|---|---|
| `cards.js` 陳建年《大地》`pitch` | 「他白天是警察，下了班才寫歌。第一張就拿了金曲歌王，這是第二張。」 |
| `cards.js` Ornette Coleman《This Is Our Music》`pitch` | 「封面四個人直直盯著你，唱片名字就是回答：這是我們的音樂。整張只有一首不是他寫的。」 |
| `cards.js` Ryoji Ikeda《1000 Fragments》`pitch` | 「他的第一張。聲音切得很碎，拼不回一首歌，他就是要你聽那些碎片。」 |
| `content.js` `C.script.prologue` `O8g`（老闆，只在猜中時，接在「……你眼光真不錯。」後面） | 「猜中的有賞。」 |
| `content.js` `C.guessBonus.toast`（吐司） | 猜中 +${n}（畫面上是「猜中 +$500」） |

### 實測

- 教學三組（`tutorial.test`：三王牌 × 特價箱 C(12,3) 種挑法 × 四種點法）：每手＝`expect`、前四手他扣 16、第 6 手王牌才倒。
  - 殿堂：經典 5（−3）、**冷門 4（−4）**、經典 5（−5）、**硬蕊 4（−4）**、剋不動、王牌 −5。
  - 流亡：經典 5（−3）、冷門 5（−5）、經典 4（−4）、**硬蕊 4（−4）**、剋不動、王牌 −7。
  - 異端：經典 5（−3）、**冷門 4（−4）**、經典 4（−4）、硬蕊 5（−5）、剋不動、王牌 −5。
- T8（新）：n=60、n=200 都過；一、五做完之後再跑 n=60 一樣過。
- `engine.test`：3,078,115 過、0 沒過。`tutorial.test`：505,196 過。`check-content`、`check-covers`、`lint-copy`（2731 句）過。
- e2e（`LAB_SIZES=390x664,375x548`，逐支寫檔）：apex 45/45、bgm 86/86、career 48/48、checkpoint 8/8、crowd 73/73、duel 121/121、econ 54/54、encore 30/30、fac 22/22、gear 28/28、intro 25/25、lineup 28/28、loot 14/14、market 51/51、pool 84/84、prologue 58/58（這支只吃 `LAB_SIZE`，預設 390×664；`LAB_SIZE=375x548` 另外跑一次也是 58/58）、recap 25/25、room 21/21、stall 14/14、taps 14/14、trial 14/14、trivia 14/14、unlock 12/12；`e2e-v7` 80/80；`e2e.spec` 82/82（加跑）。
- `?v=` 改成 117 之後：`V0`、`V18`、`V19` 兩個尺寸再跑一次 6/6；`engine.test` 最後再整支跑一次 3,078,115 過。
- `e2e-v7-run`：只跑 `V7RUN_ONLY=fresh`（R0n）兩個尺寸，2/2 過；整支留給驗證那一棒。
- `V19`（兩個尺寸都過）量到的：
  - 猜中（今晚＝經典那張）：「猜中的有賞。」念 1 次、緊接在「……你眼光真不錯。」後面；吐司「猜中 +$500」1 次；挑完王牌 `run.money` 1500＝1000＋500、`run.guess` 500。
  - 猜錯（另一頁）：那一句 0 次、吐司 0 次、`run.money` 1000、`run` 沒有 `guess` 這一欄。
  - 開局就有快照（11 條）、`prologue` `pending`。序章那一場：`.dl` 沒有 v7、整頁沒有 v7 開頭的 class、他那格「？」、對決沒有快照、老闆不講色背。
  - 領獎：Eminem 收進包包（`pending` 沒有 `kept`）；防塵套、黑膠唱針、洗碟水＝`pending.relics`，名字與說明＝`E.relicInfo`；拿防塵套。
  - 第 1 位：`.dl.v7`、色背三張（冷門、冷門、硬蕊）、老闆「封套寫什麼，他才出得了什麼。」、金框；丟第一手收掉、記 `seen.v7backs`。第 2 位：色背三張、那句不再說（整趟 1 次）。
- `R0n`（兩個尺寸）：序章開打時 `{prologue:'pending', v7:true, rules:11, dv7:false, cls:''}`；序章那一場打完才換成 v7 的檢查、之前 v7 的 class 出現 0 次；之後色背逐手對了 9 手；問題 0、console 錯誤 0。

### 截圖（375×548、dpr 1；`/tmp/claude-0/s/913273823859/scratchpad/v7/fb1/`）

| 檔 | 畫面 |
|---|---|
| `tut-hall-hand2-open.png` | 教學第 2 手打開：陳建年《大地》經 3／冷 4／硬 2，手指指著「冷 4」 |
| `tut-hall-hand2-reveal.png` | 教學第 2 手揭曉：「你・冷門 4」、冷門剋經典，他 −4 |
| `tut-hall-hand4-open.png` | 教學第 4 手打開：Ornette Coleman《This Is Our Music》經 3／冷 2／硬 4，手指指著「硬 4」 |
| `tut-hall-hand4-reveal.png` | 教學第 4 手揭曉：「你・硬蕊 4」、硬蕊剋冷門，他 −4 |
| `guess-right-line.png` | 猜中之後：老闆「猜中的有賞。」＋吐司「猜中 +$500」 |
| `prologue-duel-old-ui.png` | 新帳號序章那一場：舊畫面（他那格「？」「他・蓋著」） |
| `prologue-reward-relics.png` | 序章打完老闆送配件（洗碟水是 v7 的說明） |
| `first-guest-night.png` | 新帳號第 1 位來客畫面 |
| `first-guest-duel-backs.png` | 新帳號第 1 位開打：他那格三張色背（冷門、冷門、硬蕊）、老闆「封套寫什麼，他才出得了什麼。」 |

## B 段「畫面」＝回饋三、四的上色、六

### 進度

- [x] 三　上一手小列點一下＝那一邊那張的唱片資訊（`duel.js` `onClick`）；既有 e2e 跟著改（`e2e-duel` 16b／16d／16e／16f、`e2e-recap` R6／R11、`e2e.spec` #18）；新增 `tests/e2e-fb1.mjs` F3a／F3b／F3c
- [ ] 四的上色　唱盤前老闆那三句（T3–T5）的屬性色
- [ ] 六-0　盤點（表在下面）
- [ ] 六-1　開頭旁白、劇本對白框、唱盤前那六句：不點不往下
- [ ] 六-2　老闆小提示（`coachTips`）：點它才收，或這一手打完按了繼續才收
- [ ] 六-3　舞台上老闆／客人的泡泡：點了才收
- [ ] 六-4　每一類一個 e2e（`e2e-fb1` F6*）
- [ ] 必過的測試整輪
- [ ] 截圖

### 裁定（規格沒寫到、自己定的）

**B1　上一手小列：什麼時候點都是唱片資訊。** 選牌時、揭曉中（小列淡掉）、揭曉停住等點、打完都一樣：左邊＝他那張（`last-e`）、右邊＝你那張（`last-p`）。停住時點它不算「繼續」，結算動畫中點它不算 4 倍速（開著時盤面本來就停住，關掉接著走）。11-17 那條「揭曉中點小列＝跟點牌桌一樣」只留給教學那一場（教學照舊：選牌時點一下＝唱片資訊、揭曉中點它＝點牌桌，不打斷教學步驟）。長按照舊也是唱片資訊。

**B2　上一手詳情只剩一個入口：頂欄「紀錄」→ 列表裡點那一手。** `recap.js` 的面板沒動；`api.recap('hand', n)` 還在（`e2e-encore`、`e2e-v7` 直接叫它）。

**B3　字沒有動。** 小提示 `tip_lastplay`「上一手留在上面，點開看細節。」點開的現在是那張唱片的資訊，句子還講得通，沒改（不確定它算不算店主鎖的老闆那幾句）。主線要改的話建議：「上一手留在上面，點一下看那張唱片。」。讀屏字一律改用既有的 `lpAriaInfo`（「…點一下看唱片資訊」）；`lpAria`（「…點一下看這手細節，按住看唱片資訊」）不再用，鍵留在 content（`check-content` 的鍵表不用動）。

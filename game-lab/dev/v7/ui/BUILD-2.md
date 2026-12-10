# v7 店主第一次試玩回饋：實作紀錄（2026-12-10）

依據：`FEEDBACK-1.md`（七點與主線裁定）、`RULINGS.md`。這份照段落記：每一段的進度表、自己定的裁定、實測。

## A 段「引擎與教學」＝回饋一、二、五

### 進度

- [x] 0　開工前 `t8.sh` 是過的（n=60，基準 `6ea4269af1f4`）
- [x] 二-1　`C.gifts`／`TUT_HANDS`／`C.tutorial.expect` 改成每一手出最高軸；`check-content` 加規則；三張新禮物補老闆介紹句（`pitches.json` → `cards.js`）
- [x] 二-2　新的 T8（`sim.mjs --t8base`＋`t8.sh`）；`build/NOTES.md` 最後一節
- [x] 二-3　`tutorial.test`（505,196 過）、`check-content`、`check-covers`、`lint-copy` 過
- [ ] 二-4　`engine.test`
- [ ] 一　新帳號序章那一趟帶 v7 快照（`createRun` 給 `v7Prologue`、`v7r` 在序章進行中回 false）；`V19`、`R0n`
- [ ] 五　猜中 +$500（`C.guessBonus`、引擎入口、老闆那一句、吐司、測試）
- [ ] 全部既有 e2e 兩個尺寸
- [ ] 截圖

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

### 新字（給店主看）

| 鍵 | 句子 |
|---|---|
| `cards.js` 陳建年《大地》`pitch` | 「他白天是警察，下了班才寫歌。第一張就拿了金曲歌王，這是第二張。」 |
| `cards.js` Ornette Coleman《This Is Our Music》`pitch` | 「封面四個人直直盯著你，唱片名字就是回答：這是我們的音樂。整張只有一首不是他寫的。」 |
| `cards.js` Ryoji Ikeda《1000 Fragments》`pitch` | 「他的第一張。聲音切得很碎，拼不回一首歌，他就是要你聽那些碎片。」 |

### 實測

- 教學三組（`tutorial.test`：三王牌 × 特價箱 C(12,3) 種挑法 × 四種點法）：每手＝`expect`、前四手他扣 16、第 6 手王牌才倒。
  - 殿堂：經典 5（−3）、**冷門 4（−4）**、經典 5（−5）、**硬蕊 4（−4）**、剋不動、王牌 −5。
  - 流亡：經典 5（−3）、冷門 5（−5）、經典 4（−4）、**硬蕊 4（−4）**、剋不動、王牌 −7。
  - 異端：經典 5（−3）、**冷門 4（−4）**、經典 4（−4）、硬蕊 5（−5）、剋不動、王牌 −5。
- T8（新）：n=60、n=200 都過。

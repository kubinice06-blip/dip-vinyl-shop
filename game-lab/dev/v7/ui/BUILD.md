# v7 畫面實作紀錄（BUILD）

依據：`RULINGS.md`（主線裁定）→ `CRITIQUE.md` 的修法 → `PLAN.md` r2。四段照 `PLAN.md` §3。
容器會重啟：每做完一小步就在這裡打勾、提交、推送。接手的人照表接續，不要從頭重做。

## 進度

### 第一段　對決：色背與手牌（PLAN §1 a、b、f、g、h 的手牌部分、m）

引擎小補（RULINGS 1、2、3）：

- [x] `C.v7.relics.swap.sleeve` 設 `false`（側袋退回「多一張替補」）；engine.test #54 改成「出貨＝不改效果、開著的那條路用 KT 驗」
- [x] `E.backLook(duel, act, back)`（純函式）＋ engine.test #57
- [x] `C.v7.ui.restRule` 改 `{n}` 樣板「放過的唱片休息 {n} 手。」；`check-content` 改成對樣板（不准寫死數字）；engine.test #47 那一條跟著改
- [x] 第一段的新字 17 把進 `C.v7.ui`、`check-content` 白名單同步

畫面：

- [ ] `e2e-lib.mjs` `seedRun` 加 `o.v7`；`e2e-v7.mjs` 開檔＋`V0`
- [ ] a 他那格三欄色背＋「他・手上三張」＋王牌籤＋封色那一欄
- [ ] a 收掉：頻率圓點、稱號籤、品底小籤、「？」／「蓋著」、相剋說明那一行；`他還有 N 張` 升 11px
- [ ] a 點名字的小框（往上開）
- [ ] b 打開一張牌時每張色背底下的詞（`E.backLook`；王牌分開算）
- [ ] b 王牌能力框縮窄
- [ ] f 他剩兩張、一張（空位不動）
- [ ] g 碳纖維刷拿掉的那張
- [ ] a／h／m 手牌小標（兩行全名＋星、6 星實心、聽膩／快膩／壓過併進小標、斜紋留著）
- [ ] e2e：`V0`、`V0b`、`V1`、`V2`、`V2b`、`V3`、`V4`、`V4b`、`V6`、`V10`、`V11`、`V12`（手牌那一半）
- [ ] 收尾：必跑驗證全過、真畫面截圖

### 第二段　對決：休息與結果（PLAN §1 c、d、e）

（還沒開始）

### 第三段　來客畫面與包包（PLAN §1 i、h 其餘）

（還沒開始）

### 第四段　開局、規則卡、試玩（PLAN §1 j、k、l）

（還沒開始）

## 第一段的裁定（規格沒寫到、這裡定）

1. **`E.backLook` 回什麼**：`{ of, good, bad, even, minE, maxP, best, worst, rel }`。
   `of`＝那一色算了幾張；`good`／`bad`／`even`＝你佔便宜（`toE > toP`）／吃虧／平手各幾張；`minE`＝佔便宜的那幾張裡最少扣他多少（沒有＝`null`）；
   `maxP`＝吃虧的那幾張裡最多扣你多少；`best`／`worst`＝對你最好／最壞那一張的 `{kind, toE, toP, blocked}`；`rel`＝`'beat'`（你剋他）｜`'lose'`（他剋你）｜`'same'`。
   PLAN §1-b 寫的六個欄位照留，多 `best`／`worst`／`rel`（RULINGS 2「回最好與最壞的結果」；`rel` 讓畫面不用自己再查一次誰剋誰）。
   牌單那一圈跟 `hitFloor` 同一套（公開牌單扣掉丟過的、被拿掉的；王牌看 `back.ace`），每一張都是現成的 `preview`。`hitFloor` 一行沒動。
2. **engine.test #57 釘的事**：手排牌組九項（三種相剋關係、王牌分開、丟過的與拿掉的不算、不合法、不改狀態、每張＝preview）；
   整趟逐手 × 每個合法的一步（四支策略各三個種子，QUICK 時三支）：實際結算落在範圍裡、都佔便宜＝真的佔便宜而且扣他 ≥ `minE`、都吃虧＝真的吃虧而且扣你 ≤ `maxP`、那色只剩一張＝一模一樣；
   不讀隱藏真值＝把他這手真正出的那張換掉、手牌與牌堆換順序對調，每張色背的結果一字不差。
3. **`restRule` 的檢查**：`check-content` 改成「要有『休息 {n} 手』而且整句沒有阿拉伯數字」。`rest.n` 維持 3；畫面第四段套數字。
4. **`check-content` 對色背的詞多兩條**：九個詞不能有兩個一樣（不只靠顏色）、除了「剋 −{n}」每個 ≤3 個字（最窄 34px 的欄）。

## 第一段的實測

（做到再填）

## 驗證紀錄

| 時間 | 跑了什麼 | 結果 |
|---|---|---|
| 引擎小補後 | `node game-lab/test/engine.test.mjs`（全部 57 節） | 3078001 passed, 0 failed |
| 引擎小補後 | `node game-lab/test/tutorial.test.mjs` | 505169 passed, 0 failed |
| 引擎小補後 | `node game-lab/tools/check-content.mjs`、`node game-lab/tools/lint-copy.mjs` | 都過（新句 2572） |
| 引擎小補後 | `bash game-lab/dev/v7/build/t8.sh` | 過（n=60，sha256 53bc66ec…） |

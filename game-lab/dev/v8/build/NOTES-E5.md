# v8.3 引擎棒（E5）施工筆記（NOTES-E5.md）

權威：`MAIN.md` 第四輪（v8.3）T1–T7 → 第三輪 S1–S6 → 第二輪 R1–R8 → `SPEC.md` r2。依據：`VERIFY3.md` 第 3–5 段（Q5、Q6、好玩度 1、3）、scratchpad `v8/rev3/BUGS.md`（N1、N2）。
範圍：engine.js、content.js 的 C.v8、sim.mjs、test/engine.test.mjs、tools/check-content.mjs、dev/v8/build/rulers.mjs、TUNING.md。不改畫面檔。

開工：HEAD 8a2bf43ec、工作區乾淨（2026-12-11）。

## 進度（容器重啟後從這裡接；先看 git diff 確認現況）

- [x] 讀 MAIN（T1–T7、S1–S6、R1–R8）、VERIFY3 第 3–5 段、BUGS N1／N2、NOTES-E4、TUNING
- [x] 1 T2 v8TagInfo {plain:true}（程式好了；測試在 #65）
- [x] 2 T6 委託那一箱放像的（content ask.like、v8AskPick 三層挑目標、v8AskLike、v8AskShelf＋v8AskLay 一起插、讀檔修補、askView.like、統計 askLike／askLikeBuy、check-content ask.like）
  - 探針（scratchpad v8/e5rul/e5probe.mjs，出貨 content、jumpTo 到出題那一位、2,000 件）：只看年代 ≥2 張 100.0%、只看開頭 ≥2 張 100.0%、年代＋開頭唯一 100.0%；那一箱都是 3＋3＝6 張；目標與像的都不在頭尾
- [x] 2b engine.test：#61、#62 的「v8 開／關架上只差委託那一格」改成連像的一起拿掉；新 #65（T2＋T6，31 條）；ENGINE_ONLY=6 107,319／0
- [x] 2c check-content（ask.like 要是布林）
- [x] 3 量尺 W1 W2 W4 W5 W6 三批 → TUNING §6（scratchpad v8/e5rul：e5＝出貨、e5nolike＝ask.like 關對照、off＝新跑）：W1 −0.5／+0.3、W2 +2.8（手數 3.82）、W4 1.00／2.09、W6 $5,987／$6,595 對 $12,403／$13,314 都過；W5 19.4%＝報告（跟 §5、like 關一樣）。像的每趟放 6.44 張、策略買走 0.01 張＝不理（照一般貨，裁定 11）
- [x] 4 全套：engine.test 3,078,518／0；tutorial.test 509,837／0；check-content 過；lint-copy 過（重寫 LINES-REVIEW.md）；check-covers OK；t8.sh 過（T8_DIR＝scratchpad v8/e5rul/t8）
- [x] 5 自己拍：scratchpad v8/e5rul/shot-ask.mjs（seed 20261107、第 4 位、世界那一箱）→ shots/e5/ask-drawer-{390x664,375x548}.png、ask-drawer-target-*.png：抽屜 6 張縮圖（1／6…6／6）、不捲、整個在畫面裡；目標 Shaggy 在第 3 格、像的在第 4、5 格（Steel Pulse＝同開頭 S、1978；りんけんバンド＝同 90 年代）。目標封面那格是字（coverartarchive.org 在這台機器連不到，不是缺封面）

## 裁定（自己定的；可逆）

1. **T2 選項名**：`v8TagInfo(src, content, k, { plain: true })`。plain 只影響簽名（不問 v8SignState、一律 `ui.fx.sign`，回的物件沒有 `sign` 鍵）；首版／近全新本來就沒有狀態，plain 跟不帶一模一樣（數字照快照代）。`plain` 不是 `true`（沒給、false）＝照舊。可以跟 `o.v8` 一起給。
2. **T6 開關**：`C.v8.ask.like: true`（進快照 run.v8.ask.like）。快照沒有 like 的 run（v8.3 以前開的那一趟、`--patch ask.like false`）＝整趟照 v8.2（只插目標、v8AskSlot），所以舊存檔不只「做到一半那件不補插」，那一趟後面的委託也不放像的（沒有快照＝沒有新規則，跟 v8 其他開關同一個原則）。
3. **T6「年代」「開頭」**：年代＝`(year − year % 10)`（askLines 第一段 {dec} 那個年代；1950–1990 寫兩位、其他四位只是字，比對用十年那個數）；開頭＝`v8Ini(artist)`（askLines 第三段 {ini}：藝人名第一個字母大寫或第一個字）。
4. **T6 像的怎麼挑（v8AskLike）**：候選池＝`v8AskPool(content, 那一箱)`（跟目標同一套：分類箱、卡的 bin 就是那一箱、一般稀有度、有年代／藝人名／試聽、不是頂點／特價箱／各派王牌；出貨卡池每張都有 coverUrl＝「有封面」照現在上架的條件）。扣掉跟目標同一份 skip（包包、現在架上每一箱、這一檔每一箱的清單、特價箱、盲選、這一趟的王牌、收音機那張）＋目標。
   ① 同年代、不同開頭（找不到＝相鄰年代 ±10、不同開頭；再找不到＝不放）；② 同開頭、不同年代（找不到＝不放）。各用 `wcPick(…, v8Key('ask#likeD#輪'／'ask#likeI#輪'))`（hash01，不取補貨 rng）。兩條互斥＝不會挑到同一張。存在 `run.ask.like = [①, ②]`（挑得到的才放；出題時挑一次，之後不換）。
5. **T6 目標也跟著挑（v8AskPick，like 開著才有）**：同一條 hash 鍵、三層：① 年代＋開頭不跟「這一輪會上這一箱的貨」撞（這一檔那一箱的清單＋現在架上那一箱），而且兩張像的都挑得到 → ② 只要不撞 → ③ 原本的抽法。
   - 為什麼要 ①：「年代＋開頭唯一」要 100%，那一箱原本那 3 張是這一檔輪流上架的（每位換一批），所以要對整份清單避開；不加的話（v8.2 的挑法，scratchpad v8/e5rul/e5coll.mjs 量 2,000 件）9.1% 的目標會在這一輪某一位跟那一箱的別張撞（出題那一位當下就撞 5.0%）。對照 v8.2 那一箱（3＋1 張）：年代唯一 47.3%、開頭唯一 83.4%、兩條都唯一 39.9%＝VERIFY3 說的「一條線索就定案」。
   - 為什麼 ① 還要「兩張像的都挑得到」：不加的話只看開頭兩選一只有 85.5%（城市流行那一箱只有 46 張，一半的卡找不到同開頭、不同年代的，那一箱的委託六成沒有②）。加了＝2,000 件三個比例都 100%，相鄰年代那條退路實際用不到（0 張）。代價：城市流行能出題的少一半（46→約 23 張），其他箱 87–97% 的卡照樣能出。
   - 同一條鍵、只是多扣幾張：原本那張合格＝跟 v8.2 同一張（不合格才往下換）。
6. **T6 插哪裡（v8AskLay；S1 小箱規則的延伸）**：原本 n 張、插 m 張（目標＋像的）。插的先坐中間（第 1…N−2 格，hash01(v8Key('ask#lay#輪#位#格')) 排的順序：目標先挑、像的接著），坐不下才最後一格、再來才第一格；原本的貨照原順序補剩下的格子。
   - n ≥ 2（出貨每箱上架 3 張＝一般情況）：三張全在中間、頭尾一定是原本的貨。3＋3＝6 張時目標在第 2–5 格均勻。
   - 小箱：n＝1＝原本那張第一格、目標在中間（N ≥ 3）；n＝0＝目標在中間（3 張）或最後一格（2 張）。**目標在那一箱有別張時永遠不在第一格**（舞台把第一張的封面畫在正面；順手把 rev3 N2 在新委託上修掉）。沒有 like 的舊委託照舊走 v8AskSlot（N2 那條留著，舊存檔才會碰到）。
7. **T6 每位怎麼補**：shelve 每位重建架子之後，v8AskShelf 只在「目標不在架上」時補；像的跟著一起補（同一次排）。像的這一次不放的條件：卡池沒有、在包包、進過包包（run.entered：買走後賣回老闆也不再補）、已經在任何架上（每一箱、特價箱、盲選、收音機）。目標已經在架上（同一位叫第二次）＝整組都不動。
8. **T6 委託結束後**：交件／留著／過期之後不再補（照一般貨：這一位的架上照留著、不特別收回；下一位上架就自然換掉）。下一輪的一檔可能自然抽到它們（普通貨，不擋）。
9. **T6 像的是普通貨**：`choose buy` 照一般唱片（原價、進包包、算買的、記 lot.gone、委託照樣開著）。統計多兩欄：`run.stats.v8.askLike`（放了幾張）、`askLikeBuy`（被買走幾張；sim 的 v8x.run、rulers 每趟那張表「像的 放／買走」）。
10. **T6 讀檔**：`fixWaveC` 對 `run.ask.like`：不是陣列＝拿掉（＝照 v8.2）；陣列＝只留字串、在卡池、不是目標的。
11. **T6 策略不理像的（照一般貨）**：量尺跟 like 關逐值相同（W5、W6 只差 2 手、$2），策略每趟買走 0.01 張。像的在畫面上就是普通唱片，玩家也照星數決定買不買；叫策略避開＝讀了畫面看不到的資訊。v8AskPolicy／shopPolicy 一行沒改（TUNING §6）。
12. **N2 只修在新委託上**：有 like 的委託走 v8AskLay（有別張時目標永遠不在第一格）；沒有 like 的（舊存檔、like 關）照舊 v8AskSlot（n＝1 時仍可能第一格），不改它＝#64 那條測試與 v8.2 的存檔行為不動。

## 給 U7／U8（畫面接口）

**T2 店裡吐司的通用效果句**
- 函式：`E.v8TagInfo(run, C, k, { plain: true })` → `{k, name, fx, line}`（沒有 sign 鍵）。簽名一律 `C.v8.ui.fx.sign`「剋中直接讓王牌翻面」、line＝「簽名：剋中直接讓王牌翻面。」；首版／近全新跟不帶選項一樣（數字照 run.v8 代）。
- 該帶 plain 的路：盲選拆開（blindToast）、委託換籤（askDone 的 {fx}）、整新完成（docMintDone 的 {fx}）、戰利品收下（tagGot 的 {line}）、戰利品列星數下面那一行。
- 不帶（照舊 signNone／signDone）：長按唱片資訊、對決裡。
- 沒改任何字鍵（fx／signNone／signDone 都原樣）。

**T6 委託那一箱放像的**
- 委託開著（state 'open'、這一輪）時，`run.shop.bins[ask.bin]` 那一箱＝原本那 3 張＋目標＋兩張像的＝**6 張**（出貨卡池 2,000 件都是 6 張；小箱或挑不到才 4–5 張）。抽屜要排得下 6 張、四尺寸不捲（特價箱本來就 6 張，econ.js 的抽屜應該接得住；請量）。
- 目標與兩張像的都在中間（第 2–5 格），頭尾都是原本的貨；畫面照 `askView.onShelf`＋`id` 認目標那一格（不要假設位置）。
- `askView(run, C).like`（新；舊存檔／like 關＝沒有這個鍵）＝`[{id, by, onShelf}]`：by＝'dec'（同年代、不同開頭）｜'near'（相鄰年代、不同開頭；出貨幾乎不出）｜'ini'（同開頭、不同年代）；onShelf＝現在在哪一箱｜null。**畫面不要標它們**（抽屜不貼「委託」籤）；給 e2e 認、給測項算點擊數。
- 像的是普通貨：抽屜裡照一般唱片顯示、原價、`choose({type:'buy', key, cardId})` 照一般買（effects 是一般的 `{gainCard, spend}`，不是 askGot）。
- 線索的字一個沒動（askLines 照舊）。三段線索合起來：只看年代＝那一箱有 2 張、只看開頭＝2 張、年代＋開頭（或 ▶ 試聽）＝唯一。e2e-v8 U9「≤6 下」若是照「聽完直接點目標」數，點擊數不變；若測項是點箱子裡第幾張，請改用 askView.id 找。
- 沒有新字鍵；content 只多 `C.v8.ask.like: true`（數字節，不是畫面字）。

## 改了哪些檔

- `game-lab/engine.js`：v8TagInfo 多 `{plain:true}`（T2）；v8AskPick 三層挑目標＋出題時挑像的（`v8AskLike`，新）；v8AskShelf 有 like＝目標＋像的一起插（`v8AskLay`，新；沒有 like＝照 v8.2 v8AskSlot）；askView 多 `like`；v8Stats 多 askLike／askLikeBuy（choose buy 記買走像的）；fixWaveC 修 ask.like；檔頭註解；匯出 v8AskLike、v8AskLay。
- `game-lab/content.js`（只動 C.v8）：`ask.like: true`＋註解。
- `game-lab/tools/check-content.mjs`：ask 准 like 鍵、要是布林；檔頭註解。
- `game-lab/test/engine.test.mjs`：#61、#62 v8 開／關架上比對連像的一起拿掉；新 #65（T2、T6）。
- `game-lab/sim.mjs`：只改檔頭註解（v8x.run 多 askLike／askLikeBuy；sim 自動加總 run.stats.v8 的數字欄，不用改程式）。
- `game-lab/dev/v8/build/rulers.mjs`：每趟那張表多一欄「像的 放／買走」。
- `game-lab/dev/v8/build/TUNING.md`（新 §6）、本檔（新）。`game-lab/LINES-REVIEW.md`：lint-copy 照例重寫（副產品）。
- 沒改：畫面檔（ui.js、econ.js、stalls.js、duel.js…）、e2e、字（C.v8.ui 一個字沒動）。

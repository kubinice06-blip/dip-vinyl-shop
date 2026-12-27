# 白話重查線（desc-plain-20261224）

店主 2026-12-24 看到輕修過的 Seefeel《Quique》：「主事者是什麼意思？」→「**避免這種看不懂的 AI 寫法，重寫這張，並且再檢查所有輕修的專輯**」。

> ## 結果（2026-12-24）
> - 《Quique》上網查過、重寫上線。
> - 輕修線 3,530 張全部重讀：合格 32、改字句就行 1,967、要上網補資料 1,531。
> - 改字句的寫好 1,950 張、退回 17 張；1,950 張主線逐張審過、全部上線，KV 回讀與前台都一致，CURATED 覆蓋 0。
> - 要上網查的 1,548 張（`research-list.json`）店主同日說「直接開始做」：**全部查完、重寫、上線**，KV 回讀 1,548/1,548、前台 1,548/1,548，CURATED 覆蓋 0。輕修線到此全部處理完。
> - **還沒做**：另外兩條線（重寫、嚴重，共 8,539 張）抽查也有用詞問題，數字在 `rulings.md`，等店主決定。
> - 現行稿以 `rows/*.json` 為準，同一張卡在 `word-panming.json`、`word-banjo.json` 有的以那兩份為準；`desc-tools/batches/output/pl-*` 是舊稿。

- 規則：`desc-tools/prompts/general-desc-base.md` 新增第零節「先看得懂」（檢查、寫作、審稿都先過）。
- 範圍：輕修線 3,530 張全部重讀（`work/cNN.json`，71 份，藝人打散）。

## 做法

1. **重查**：每份一支代理逐張讀 → `audit/cNN-m.json`（ok／wording／research）。c12、c33、c50 由兩支各讀一遍，150 張有 132 張判定相同；不同的當 wording 先試寫。`tools/audit.mjs check` 驗張數與引文。
2. **改寫**（只做 wording）：寫作層照 `prompt-write.md` 用原稿與輕修前舊稿的事實重講；資料不夠就退回（`need`）。
3. **把關**：另一支代理先只看新稿當客人讀，再對原稿查有沒有加料；改動記在 `review/cNN.json`。
4. **上線**：`tools/rows.mjs` → `fix-spacing` → `tools/pub.mjs put／verify／manifest`；舊值在 `kv-before-*.json`，退回的卡累計在 `need.json`。

還原：把 `kv-before-<name>.json` 的值寫回 KV。

## 補資料重寫（1,548 張）

`r/index.json` 切成 170 份（r01–r98 經典度 4、5 分 927 張；r99–r170 三分以下 621 張）。工具 `tools/r.mjs`。

1. **維基底稿**：`tools/wiki/kit.sh` 抓英文與原文維基，放 `r/work/`（不進 git，可重建）。
2. **研究**：照 `prompt-r-research.md` 交 `r/facts/rNN.json`，每條附出處，分成「是什麼／故事／聽起來怎樣」。難查的由 9 個子工作階段分做（`r/CHILD.md`），因為上網搜尋的額度是每個工作階段 200 次。
3. **寫作**：照 `prompt-r-write.md` 交 `r/out/rNN.json`，只准用 facts 裡的事。
4. **讀者把關**：另一支代理先當客人讀，再對 facts 查有沒有加料，改動記在 `r/review/rNN.json`。
5. **主線逐張讀過**，改動記在 `r/review/main.json`，再上線。

## 聽感要確定（2026-12-26 起）

店主：「所以只有確定聽感才寫，不確定不寫。告訴我你會微調的專輯，給我範例，還有前後差異。」規則寫在 `general-desc-base.md` 第零節第 9 條與第二節「聽感要確定」。

- 給店主看的頁：https://claude.ai/artifact/A1CK5EPysUec5E4TFJ8mAk （51 張前後對照＋待確認清單，只有店主看得到）。
- **還沒上線**：45 張改好的稿在 `sound/pending-rows.json`（`from` 是 2026-12-26 的現行稿）。店主點頭後：
  `node …/pub.mjs put sound1 …/sound/pending-rows.json` → 1–2 分鐘後 `verify` → `manifest … --write`，再把檔案搬進 `rows/sound1.json`。
- `sound/examples.json`：51 張的現行稿、改稿、拿掉哪些字、理由、來源網址。
- **待確認 2,330 張**：聽感只靠一個網站的 382 張（`node …/tools/sound.mjs list`），加上只改字句的 1,948 張（`rows/p*`、`rows/q*`，原本 1,950，兩張已不在卡池；其中只有 10 張留有研究稿，997 張的 onboarding manifest 有來源網址但沒對到句子）。其餘 1,166 張有兩個以上網站，排在後面。
- **試查 20 張**（`sound.mjs draw 10 sound-check-20261226`）：14 張要動，6 張是寫錯或寫過頭，6 張不用動。
- **建議做法**（等店主決定）：先只用手上的資料，沒有第二個來源的聽感直接拿掉；經典度 5 分的 264 張再上網補第二個來源。每張都上網查太貴，這次 18 張就用掉兩支代理各四十幾萬 token。

### 100 張試做（2026-12-27）

店主：「做 100 張感覺一下」。從 2,330 張扣掉已做過的，隨機抽 100 張（種子 `trial-100-20261227`）。

- 給店主看的頁：https://claude.ai/artifact/7ZAtxSG8RvFUC3YhjVa8Ki
- **動 76 張**：寫錯 5、改成有根據的寫法 14、拿掉沒把握的 56、改錯字 1。**不用動 24 張**。要動的平均 222 → 211 字，最短 150 字。
- **還沒上線**：76 張在 `sound/pending-rows-100.json`，逐張理由與來源在 `sound/trial100.json`。上線步驟同上面的 45 張（名稱用 `sound2`），兩份沒有重複的卡。
- 做法：經典度 5 分的 11 張由一支代理讀樂評原頁（約 24 萬 token）；其他 89 張主線自己改，只對手上資料與英文維基（`tools/sound-wiki.mjs`）。維基的樂評段常引兩位以上的樂評，不必逐張開網頁就能補回一部分聽感，全面做的時候照用。

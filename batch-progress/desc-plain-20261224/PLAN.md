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

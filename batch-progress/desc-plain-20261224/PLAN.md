# 白話重查線（desc-plain-20261224）

店主 2026-12-24 看到輕修過的 Seefeel《Quique》：「主事者是什麼意思？」→「**避免這種看不懂的 AI 寫法，重寫這張，並且再檢查所有輕修的專輯**」。

> ## 結果（2026-12-24）
> - 《Quique》上網查過、重寫上線。
> - 輕修線 3,530 張全部重讀：合格 32、改字句就行 1,967、要上網補資料 1,531。
> - 改字句的寫好 1,950 張、退回 17 張；1,950 張主線逐張審過、全部上線，KV 回讀與前台都一致，CURATED 覆蓋 0。
> - **還沒做**：要上網查的 1,548 張（`research-list.json`），等店主決定。另外兩條線（重寫、嚴重）抽查也有用詞問題，數字在 `rulings.md`。
> - 這 1,950 張的現行稿以 `rows/*.json` 為準，`desc-tools/batches/output/pl-*` 是舊稿。

- 規則：`desc-tools/prompts/general-desc-base.md` 新增第零節「先看得懂」（檢查、寫作、審稿都先過）。
- 範圍：輕修線 3,530 張全部重讀（`work/cNN.json`，71 份，藝人打散）。

## 做法

1. **重查**：每份一支代理逐張讀 → `audit/cNN-m.json`（ok／wording／research）。c12、c33、c50 由兩支各讀一遍，150 張有 132 張判定相同；不同的當 wording 先試寫。`tools/audit.mjs check` 驗張數與引文。
2. **改寫**（只做 wording）：寫作層照 `prompt-write.md` 用原稿與輕修前舊稿的事實重講；資料不夠就退回（`need`）。
3. **把關**：另一支代理先只看新稿當客人讀，再對原稿查有沒有加料；改動記在 `review/cNN.json`。
4. **上線**：`tools/rows.mjs` → `fix-spacing` → `tools/pub.mjs put／verify／manifest`；舊值在 `kv-before-*.json`，退回的卡累計在 `need.json`。

還原：把 `kv-before-<name>.json` 的值寫回 KV。

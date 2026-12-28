# 簡介白話重寫第二線（desc-plain2-20261228）

店主 2026-12-28：「改剩下的簡介」。接 `desc-plain-20261224`（輕修線 3,530 張已做完）。

- **範圍**：重寫線＋嚴重線還在卡池、沒有 tier 的 8,500 張（`work/cards.json` 由 `tools/prep.mjs` 產生，不進 git），照經典度 5→1 切成 170 份，每份 50 張。做完再做 12-24 補過資料的 1,166 張（只核對聽感）。
- **不含**：重判時就沒寫聲音、經典度 3 分以下的 4,349 張（要重新上網查，店主還沒點頭）。
- **做法**：每張都有當時的研究稿和出處，不上網。代理照 `prompt.md` 整張重寫 → `tools/w.mjs check` → 主線 `w.mjs show` 逐張讀 → `w.mjs rows` → `desc-plain-20261224/tools/pub.mjs put／verify／manifest`（舊值存 `desc-plain-20261224/kv-before-<名稱>.json`）。
- **⚠ prep.mjs 重跑會重新編號**（現行稿改掉之後 `desc` 也不同）。`out/` 的編號對應第一次產生的 `work/cards.json`；容器重開後要接著做，用 `out/` 已完成的份跳過，並確認順序沒變（`tools/order.json`）。

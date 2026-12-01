# desc-rewrite-20261201 裁定與主線審稿紀錄

## 建線（2026-12-01，s1）

- 範圍：`retriage.json` severe＋rewrite 且經典度 ≥4 → 5576 張（severe 21、rewrite 5555），全數仍在 seed、無 tier，無排除。186 批，中日韓台 575 張排前。
- 不重新產 triage；卡單的 currentDesc 改取 KV desc2 即時值（rw-001／rw-002 與 11-18 快照逐字相同）。
- 派工詞：研究層強調「舊簡介不是全錯，可沿用但要查出處；重點補這張專輯是什麼與聲音，sound 至少 3 條具體」，加 Discogs API notes 用法；寫作層允許沿用舊稿好句（facts 有出處者），加原聲帶節。
- QA 工具 `rw.mjs qa` 對每批都跑鉤子檢查（severe 線只在補鉤子批跑），盤號另抓「品番」。

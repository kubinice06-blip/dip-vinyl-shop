# preview-lead-20261225：試聽改播主打／最多人聽的那首（進行中）

店主 12-25：Mal Waldron《Left Alone》介紹講〈Left Alone〉，試聽卻放〈Minor Pulsation〉；全卡池檢查，最好播主打歌、播放次數最高的那首。

- 起因：地圖記的是 `deezer-rank:54837`，當時只看 Deezer 熱度、選到〈Minor Pulsation〉。12-25 重抓同一張，標題曲（Apple／Deezer 都寫〈I'm Left Alone〉）是 141,801、
  〈Minor Pulsation〉21,831。當時為什麼排成那樣，11-05 的原始快取不在 repo，查不到。Deezer 數字會隨時間大幅變動，不能單獨當依據。
- 新規則在 `scripts/popular-preview.mjs`（`songGroups`／`songScore`／`choose`）。權重以有 Spotify 播放次數的卡校準。
- 抓取暫存在工作階段的 scratchpad（`pp/`），容器重啟就要重抓：`apple`、`deezer`（子命令）、`top.mjs`（Spotify 藝人頁熱門 5 首）、
  `fill.mjs cover6:`（從已接的專輯連結補藝人編號）、`loop.sh`（難判的卡抓 Apple 星號）。
- ListenBrainz 現在要登入權杖並表明擋自動抓取，不用。
- 還沒做：`pick` 接上新線索 → 複核 → `apply` → 重建 runtime → 驗證 → 上線。

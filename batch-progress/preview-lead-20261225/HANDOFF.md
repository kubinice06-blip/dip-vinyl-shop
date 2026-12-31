# preview-lead-20261225 HANDOFF
- 已完成，結論與規則見 `rulings.md`。
- 待店主：後台匯入 `album_overrides-repaste-preview-lead-20261225.json`（61 張）。
- 要重跑：`apple` → `deezer` → `top.mjs`／`fill.mjs cover6:` → `need.mjs` → `amp --only` → `itop.mjs` → `ext.mjs`（產 extras.json）→ `pick` → `head.mjs` → `apply` →
  `build-apple-audio-runtime-map.mjs`；`fly-songs.json` 裡換了曲的鍵要刪；遊戲試聽跟著換。腳本裡的暫存路徑要改成當次的目錄。
- 起因：當初只看 Deezer 熱度選到〈Minor Pulsation〉（54,837）；12-25 重抓標題曲 141,801、〈Minor Pulsation〉21,831。當時為何那樣排，原始快取不在 repo，查不到。

# v7 畫面設計稿（S2 前置；只出圖與計畫，不改遊戲程式）

依據：`../SPEC.md` §4、§5；`../build/NOTES.md`「給畫面的接口」；`../review/REVIEW-ux.md`；`../map/OWNER-HISTORY.md`。
這一棒只新增 `game-lab/dev/v7/ui/` 底下的檔。假畫面＝Playwright 在真的頁面上注入 DOM／CSS 做出來的（腳本在 `mock/`）。

## 進度

- [x] 功課：SPEC §4／§5、NOTES 接口、REVIEW-ux、OWNER-HISTORY、duel.js／duel.css／ui.js 相關段
- [x] 現行畫面底圖（真的舊規則：種檔時 `E.newRun(C,{v7:'0'})`，不是只帶網址）：`mock/base.mjs`，兩個尺寸各 11 張
- [ ] 假畫面 a–l（兩個尺寸）
- [ ] 逐項計畫（a）–（f）
- [ ] 第一次遇到 v7 的玩家怎麼學會
- [ ] 實作順序
- [ ] 截圖清單

## 裁定

（做到哪寫到哪；規格沒寫到的細節在這裡定。）

1. **底圖怎麼種**：`tests/e2e-lib.mjs` 的 `seedRun` 直接叫 `E.newRun`、不經過 `ui.js createRun`，網址 `?v7=0` 管不到它；`mock/lib.mjs` 另寫 `seedV7`（多一個 `o.v7`）。S3 的 e2e 要種 v7 全關的檔時也要這樣種（或在 `seedRun` 加 `o.v7`）。
2. **存檔的王牌要寫成擁有**（`shelf[id].own = true`）：否則 `ui.js:401` 當成舊存檔搬家，舞台上方會留一條「流派改成打倒傳說藏家才解鎖…」的吐司蓋住畫面。

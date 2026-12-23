# media-gaps-20261223 交接

店主 12-23：「Spotify還是有遺漏 比如伍佰的單程車票 有些試聽還是沒掛到 顯示沒試聽 盡你所能把所有缺失補齊」。
裁定與踩坑細節在 `rulings.md`；這份只寫「現在在哪、怎麼接著做」。

## 現況（12-23 04:15 UTC）

### Spotify（寫 KV，寫完即生效，不必部署）
- 缺口 11,934 張 → 已寫 4,362 張（w1–w7，每波寫完 ≥60 秒整批讀回，全數到位）。伍佰《單程車票》《讓水倒流》在 w2。
- 古典 retro 被 reject 的 7 張已處理（4 張換正確錄音、3 張拿掉連結，見 rulings.md）。
- 剩下的大宗：1,901 張有 UPC、從沒用 Spotify 搜尋查過 → 只能靠每日 Spotify 搜尋（下節）；其餘多半 Spotify 也沒有，或要等辨識／MusicBrainz 曲名跑完再反查。
- 下一波要手動收：F.U.S.E.《Dimension Intrusion》→ 30 週年版 `1uxzaoVDhJ2V88RpGMo0hm`（13 軌與原版同序，見 rulings.md）。

### 試聽（改 repo 檔，要合併 PR、Pages 部署才生效）
- 「沒試聽」（`card-preview-status.js` 的 unavailable）3,866 → 3,045；地圖 matched 18,837 → 19,746；暫扣 0。
- 每次套用後跑 `node pv-check.mjs`（一致性檢查，全過才提交）。

## 背景程序（容器重啟後跑 `./resume.sh`，已在跑的不會重開）
- `identify-preview`：試聽缺口辨識（同時記 Spotify 需要的 Deezer／Apple 資料），約每分鐘 20 張。跑完後：`rv-items pv`、`rv-stale`、v4 審核；`sp-lb.mjs`（新 log 名 sp-lb4）。
- `sp-mbtracks`：MusicBrainz 錄音搜尋補曲名（2,535 張，約 7 小時）。跑完後再跑一輪 `sp-lb.mjs`（sp-lb5），再 `sp-apply.mjs w<N>`。
- 跑完的：`sp-crawl4`（藝人頁第四輪，命中 142）、`sp-lb3`（命中 31）、`sp-lb2`、`sp-wd-artists`。

## 每一輪的固定步驟
1. 審核回來：`node rv-collect.mjs <pv|sp> [--rules=v4] <journal.jsonl>`——**試聽用 v4 腳本審的一定要帶 `--rules=v4`**，古典卡只認 v4 的 accept。
2. 試聽：`node pv-plan.mjs` → `node pv-apply.mjs --dry`（看 retracted／applied／drop）→ `node pv-apply.mjs`。
   pv-apply 每次都從分岔點（`git merge-base HEAD origin/main`）重建狀態檔；**合併 main 進分支後分岔點會變**，結果仍正確（起點換成新的 main）。
3. Spotify：`node sp-apply.mjs w<N> --dry` → 抽查 → `node sp-apply.mjs w<N>` → 等 60 秒以上再讀回。
4. 出新題：`node rv-items.mjs pv`、`node rv-stale.mjs`、`node rv-items.mjs sp`、`node sp-classical-retro.mjs`、`node rv-enrich-sp.mjs`；
   試聽用 `media-gaps-review-v4.js`、Spotify 用 `media-gaps-review-sp3.js`（workflow 腳本在工作階段目錄，內容與規則見 rulings.md）。

## 每日 Spotify 搜尋（12-24 UTC 起，每天 ≤600 次）
- 這個 Spotify app 和正式站共用（店主：一個帳號只能一組 client id），每日約千次，正式站也在用。11 月起的做法是每天一批 395 次；本批上限 600。
- **先列藝人目錄**（12-23 發現：Spotify 公開藝人頁只帶最新 8 張專輯／8 張合輯／8 張單曲＋5 張熱門，2,016 位藝人被截斷；
  剩下的缺口卡有 2,420 張屬於 1,362 位被截斷的藝人，公開頁與「更多專輯」都看不到它們，只能用 API 列目錄）：
  `node sp-albums.mjs --ids=sp-artist-ids-trunc.json --max-pages=4 --budget=400`（缺口卡多的藝人先列；前 200 位藝人涵蓋 991 張卡）。
- 再用剩下的額度：`node sp-search.mjs --budget=<600 減去上一步用掉的>`：先查有 UPC 的（`upc:` 命中即同一個發行），其餘文字搜尋；遇長 429（>120 秒）自己停。
- 之後 `node sp-apply.mjs w<N>`。1,901 張 UPC 約 4 天查完。
- `/v1/artists/{id}/albums` 被鎖到約 12-24 01:00 UTC；`/v1/albums?ids=` 回 403，不要用。

## 待辦（需要店主的）
- **sp-fix-dead**：w1 的 167 條舊 Spotify ID 修正（換現行版 97、還原 2、刪新建鍵 7、轉連結保留 61）。含 KV 刪鍵，被自動模式擋下，要店主核可：
  `node sp-fix-dead.mjs sp-w1-zero-markets.json`（`--dry` 可先看；`sp-fix-dead-log.json` 記每個鍵的現值，可還原）。
- **Worker 部署**：dip-vinyl-worker PR #4～#6 已合併、還沒部署（#6＝Spotify 搜尋吃到 429 就記鎖、鎖住期間不再打）。本機 `npx wrangler deploy`。
- PR #673 合併（自動模式擋下，要店主按核可；試聽修正要合併後才上線）。

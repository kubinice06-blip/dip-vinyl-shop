# media-gaps-20261223 交接

店主 12-23：「Spotify還是有遺漏 比如伍佰的單程車票 有些試聽還是沒掛到 顯示沒試聽 盡你所能把所有缺失補齊」。
裁定與踩坑細節在 `rulings.md`；這份只寫「現在在哪、怎麼接著做」。

## 現況（12-23 03:50 UTC）

### Spotify（寫 KV，寫完即生效，不必部署）
- 缺口 11,934 張 → 已寫 3,928 張（w1–w5，每波寫完 ≥60 秒整批讀回，全數到位）。伍佰《單程車票》《讓水倒流》在 w2。
- 剩 8,006 張：
  - 2,028 張還沒辨識（同時缺試聽的卡，`identify.mjs --only=preview` 還在跑）→ 跑完後再跑 `sp-lb.mjs`（第三輪）與 `sp-apply.mjs w<N>`。
  - 2,001 張 Deezer／Apple 有嚴格命中，其中 **1,901 張有 UPC、從沒用 Spotify 搜尋查過** → 只能靠每日 Spotify 搜尋（下節）。
  - 1,059 張辨識只到 review 級；2,811 張 Deezer／Apple 都查無（多半 Spotify 也沒有）；107 張合輯卡（不配）。
- 待審：sp-024（高風險 37）、sp-025～026（古典 retro 47）、sp-021～023（已上線古典連結補審 90）。古典 retro 被 reject 的已上線連結要還原（見下節「待辦」）。

### 試聽（改 repo 檔，要合併 PR、Pages 部署才生效）
- 「沒試聽」（`card-preview-status.js` 的 unavailable）3,866 → 3,153；YT 固定卡改播 Apple 試聽 263 張；地圖 matched 18,837 → 19,493。
- 待審：pv-034～044（v4，401 題）、pv-045～050（古典 accept 用 v4 重審，205 題）。

## 背景程序（容器重啟後跑 `./resume.sh`，已在跑的不會重開）
- `identify-preview`：試聽缺口辨識（同時記 Spotify 需要的 Deezer／Apple 資料），約每分鐘 20 張。
- `sp-crawl3`：用 3,039 位藝人的 Spotify 公開頁找專輯。
- 跑完的：`sp-lb2`（ListenBrainz 第二輪）、`sp-wd-artists`（Wikidata 藝人 ID，1,146 位有 ID）。

## 每一輪的固定步驟
1. 審核回來：`node rv-collect.mjs <pv|sp> [--rules=v4] <journal.jsonl>`——**試聽用 v4 腳本審的一定要帶 `--rules=v4`**，古典卡只認 v4 的 accept。
2. 試聽：`node pv-plan.mjs` → `node pv-apply.mjs --dry`（看 retracted／applied／drop）→ `node pv-apply.mjs`。
   pv-apply 每次都從分岔點（`git merge-base HEAD origin/main`）重建狀態檔；**合併 main 進分支後分岔點會變**，結果仍正確（起點換成新的 main）。
3. Spotify：`node sp-apply.mjs w<N> --dry` → 抽查 → `node sp-apply.mjs w<N>` → 等 60 秒以上再讀回。
4. 出新題：`node rv-items.mjs pv`、`node rv-stale.mjs`、`node rv-items.mjs sp`、`node sp-classical-retro.mjs`、`node rv-enrich-sp.mjs`；
   試聽用 `media-gaps-review-v4.js`、Spotify 用 `media-gaps-review-sp3.js`（workflow 腳本在工作階段目錄，內容與規則見 rulings.md）。

## 每日 Spotify 搜尋（12-24 UTC 起，每天 ≤600 次）
- 這個 Spotify app 和正式站共用（店主：一個帳號只能一組 client id），每日約千次，正式站也在用。11 月起的做法是每天一批 395 次；本批上限 600。
- `node sp-search.mjs --budget=600`：先查有 UPC 的（`upc:` 命中即同一個發行），其餘文字搜尋；遇長 429（>120 秒）自己停。
- 之後 `node sp-apply.mjs w<N>`。1,901 張 UPC 約 4 天查完。
- `/v1/artists/{id}/albums` 被鎖到約 12-24 01:00 UTC；`/v1/albums?ids=` 回 403，不要用。

## 待辦（需要店主的）
- **sp-fix-dead**：w1 的 167 條舊 Spotify ID 修正（換現行版 97、還原 2、刪新建鍵 7、轉連結保留 61）。含 KV 刪鍵，被自動模式擋下，要店主核可：
  `node sp-fix-dead.mjs sp-w1-zero-markets.json`（`--dry` 可先看；`sp-fix-dead-log.json` 記每個鍵的現值，可還原）。
- **Worker 部署**：dip-vinyl-worker PR #4～#6 已合併、還沒部署（#6＝Spotify 搜尋吃到 429 就記鎖、鎖住期間不再打）。本機 `npx wrangler deploy`。
- 古典 retro 被 reject 的已上線 Spotify 連結：還原寫入前的值（`sp-before-w*.json`）；寫入前本來沒有鍵的，要刪鍵（同樣需要核可）或改寫成不含 spotifyUrl 的值。

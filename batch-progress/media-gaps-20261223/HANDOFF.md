# media-gaps-20261223 交接

店主 12-23：「Spotify還是有遺漏 比如伍佰的單程車票 有些試聽還是沒掛到 顯示沒試聽 盡你所能把所有缺失補齊」。
裁定與踩坑細節在 `rulings.md`；這份只寫「現在在哪、怎麼接著做」。

## 現況（12-23 約 08:30 UTC）

### Spotify（寫 KV，寫完即生效，不必部署）
- 缺口 11,934 張 → 已寫 4,399 張（w1–w10，每波寫完 ≥60 秒讀回，全數到位）。伍佰《單程車票》《讓水倒流》在 w2；F.U.S.E.《Dimension Intrusion》已手動收（sp-manual）。
- w9、w10 的計畫裡多數鍵正式站已自己補上同一個 ID（w10：15 條中 14 條），實寫只有正式站還沒有的。
- 待審：sp-038（Galliano 合輯、Dropdead 2020 重製 34 軌）、sp-039（Cicada《散落的時光》→〈Pieces〉古典旗標），workflow `media-gaps-review-sp3.js` 在跑。
- 剩下的大宗要等 12-24 01:00 UTC 之後的 Spotify API 額度（下節）。

### 試聽（改 repo 檔，要合併 PR、Pages 部署才生效）
- 「沒試聽」3,866 → **2,735**；地圖 matched 18,837 → **20,077**；暫扣 0；`pv-check` 每次全過。
- 路徑：iTunes 搜尋（identify）→ Deezer UPC → Apple 藝人目錄第一輪（US／TW 等）→ 第二輪（日本店等其他店面＋模糊比對）→ Wikidata P2281。
  試過不做：中國店（0 筆）、MusicBrainz 的 Apple 連結（0/30）、MusicBrainz 實體條碼（淨增 0/25）。
- 審核：pv-111（23 題）在跑。

## 背景程序（容器重啟後跑 `./resume.sh`，已在跑的不會重開）
- `identify-artist2`（第二輪 v2）：1,674 組、2,139 張，約 3 小時（12-23 08:20 起）。跑完：`node identify-artist2.mjs --merge` → `node rv-items.mjs pv --start=<下一號>` → v4 審核。
  跑的途中也可以先 `--merge` 出一批題（merge-rows 會跳過在審的卡）。
- `sp-mbtracks`：MusicBrainz 錄音搜尋補曲名（2,477 張；08:20 約 1,700）。跑完：`node sp-lb.mjs > sp-lb6.log` → `rv-items sp` → sp3 審核 → `sp-apply.mjs w<N>`。
- 跑完的：identify-preview、identify-artist 第一輪（1,831 位藝人＋`--only-new` 344 位）、identify-artist2 舊版（718 位）、identify-wd、sp-crawl4、sp-lb2～3、sp-wd-artists。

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

# media-gaps-20261223 交接

店主 12-23：「Spotify還是有遺漏 比如伍佰的單程車票 有些試聽還是沒掛到 顯示沒試聽 盡你所能把所有缺失補齊」。
裁定與踩坑細節在 `rulings.md`；這份只寫「現在在哪、怎麼接著做」。

## 現況（12-23 約 09:31 UTC）

### Spotify（寫 KV，寫完即生效，不必部署）
- 起點缺口 11,934 張，已寫入 4,407 張（w1–w12）。每波寫完都等 60 秒以上讀回，全數到位。
  - 伍佰《單程車票》《讓水倒流》在 w2；F.U.S.E.《Dimension Intrusion》已手動收（sp-manual）。
- 還缺 7,527 張：KV 有記錄沒連結 1,477、KV 沒記錄 6,050。
  - API 搜尋只試過其中 47 張；全數試過 Wikidata，六成以上試過 ListenBrainz。
- w10–w12 的計畫裡，多數鍵正式站已經自己補上同一個 ID，實際寫入的只有正式站還沒有的。
- 剩下的大宗要等 12-24 01:00 UTC 之後的 Spotify API 額度（見下節）。
  - **先跑 KV 有記錄沒連結的 1,477 張**：正式站找過、沒找到，使用者看到的就是灰色。

### 試聽（改 repo 檔，要合併 PR、Pages 部署才生效）
- 「沒試聽」3,865 → **2,701**；地圖 matched 18,837 → **20,112**；暫扣 0；`pv-check` 每次全過。
- 已用的路徑，依序：
  1. iTunes 搜尋（identify）
  2. Deezer UPC
  3. Apple 藝人目錄第一輪
  4. Apple 藝人目錄第二輪：其他店面＋模糊比對；v3 起用中日韓原名搜藝人
  5. Wikidata P2281
  6. 羅馬拼音橋接（`identify-romaji.mjs`）：iTunes API 回羅馬拼音，改抓專輯頁取在地盤名
  7. Apple Music 網頁版搜尋（`identify-amsearch.mjs`）
- 試過、不做：
  - 中國店：0/12
  - MusicBrainz 的 Apple 連結：0/30
  - MusicBrainz 實體條碼：0/25（淨增）
  - album.link：0/12
  - 拉丁字盤名的網頁搜尋：0/30
- 審核：目前沒有在跑的。

## 背景程序（容器重啟後跑 `./resume.sh`，已在跑的不會重開）
- `identify-artist2`（第二輪 v3）：1,480 組、1,833 張。12-23 08:42 開始，09:31 約跑到 425 組。
  - 途中可以先 `node identify-artist2.mjs --merge` 出一批題（merge-rows 會跳過在審的卡）。
  - 跑完後：
    1. `--merge`
    2. `node rv-items.mjs pv --start=<下一號>`
    3. v4 審核
    4. 再跑一次 `node identify-romaji.mjs`，新找到藝人 ID 的卡會被撿起來
- `identify-amsearch`：非拉丁字 584 張，12-23 09:24 開始，約 1.5 小時。
  - 跑完後：`node identify-amsearch.mjs --merge` → rv-items → v4 審核。
- `sp-mb`：MusicBrainz 的 Spotify 連結，7,267 張。12-23 08:56 開始，KV 沒記錄的拉丁字卡先跑。MusicBrainz 大量回 503，進度很慢。
  - 隨時可以用 `node sp-apply.mjs w<N> --dry` 收它目前的命中。
  - `sp-mbtracks` 暫停在 2,150/2,477；sp-mb 跑完後 resume.sh 會接上。之後：
    1. `node sp-lb.mjs > sp-lb6.log`
    2. `rv-items sp`
    3. sp3 審核
    4. sp-apply
- 跑完的：
  - identify-preview、identify-wd
  - identify-artist 第一輪：1,831 位＋`--only-new` 344 位
  - identify-artist2 舊版與 v2（v2 跑到 200/1,674 時改用 v3）
  - identify-romaji 兩段
  - sp-crawl 第五次：只多出 7 張新卡
  - sp-lb2～3、sp-wd-artists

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
- 12-23 09:32 起，兩支腳本出手前都會先整批讀 KV（`kv-bulk.mjs`，不花 Spotify 額度），正式站已補上的卡跳過。
  - KV 有記錄沒連結的卡（正式站找過、沒找到，使用者看到灰的；09:32 時 1,496 張）排最前。
  - `sp-albums` 計算藝人排序時，這種卡算兩張。
  - 可以先用 `node sp-search.mjs --budget=0` 看待查數，這樣不會打 Spotify，也不會寫檔。

## 待辦（需要店主的）
- **sp-fix-dead**：w1 的 167 條舊 Spotify ID 修正（換現行版 97、還原 2、刪新建鍵 7、轉連結保留 61）。含 KV 刪鍵，被自動模式擋下，要店主核可：
  `node sp-fix-dead.mjs sp-w1-zero-markets.json`（`--dry` 可先看；`sp-fix-dead-log.json` 記每個鍵的現值，可還原）。
- **Worker 部署**：dip-vinyl-worker PR #4～#6 已合併、還沒部署（#6＝Spotify 搜尋吃到 429 就記鎖、鎖住期間不再打）。本機 `npx wrangler deploy`。
- PR #673 合併（自動模式擋下，要店主按核可；試聽修正要合併後才上線）。

# media-gaps-20261223 交接

店主 12-23：「Spotify還是有遺漏 比如伍佰的單程車票 有些試聽還是沒掛到 顯示沒試聽 盡你所能把所有缺失補齊」。
裁定與踩坑細節在 `rulings.md`；這份只寫「現在在哪、怎麼接著做」。

## 現況（12-23 13:31 UTC 記）

### Spotify（寫 KV，寫完即生效，不必部署）
- 起點缺口 11,934 張，本批寫入 **4,904 張**（w1–w26），每波都等 60 秒以上讀回，全數到位。
  - 伍佰 18 張中 14 張已接上：《單程車票》《讓水倒流》在 w2，《詩情搖滾》在 w16。
  - 伍佰剩 4 張：《愛上別人是快樂的事》《伍佰的Live》《順流逆流》《夢的河流》。
    - 公開藝人頁只列 8 張專輯，所以要用 API 列目錄。
    - 已排在 12-24 花額度的第一步：`sp-artist-ids-priority.json`、`--max-pages=8`。
    - 《愛上別人是快樂的事》卡片藝人只寫「伍佰」，截斷名單沒有這個鍵，所以另放在優先清單裡。
- 正式站期間自己補上、ID 與我們相同的，記在 `sp-applied-kvfilled.json`，目前 15 張；累計寫入數不含這些。
- 12-23 中午的大宗新來源是 **MusicBrainz 藝人 url-rels**（`sp-mb-artists.mjs`）：
  - 查到的藝人約四成有 Spotify ID。
  - 中日文藝人在 Spotify 常用英文名或羅馬拼音，例如孫燕姿＝Stefanie Sun、傷心欲絕＝Wayne's so Sad、ゆらゆら帝国＝Yura Yura Teikoku。名字對不上，原本爬不到。
  - 每多幾百位藝人就跑一次 `node sp-crawl.mjs > sp-crawl7X.log` → `node sp-apply.mjs w<N> --dry` → 實跑 → 讀回。
  - 名字只差語言的候選走 `rv-items sp` 審核。
- 剩下的大宗要等 12-24 01:00 UTC 之後的 API 額度（見下節）。已排 01:10 UTC 的自我提醒：`trig_01JkCHkqerkEYRahQ3MUznET`。

### 試聽（改 repo 檔，要合併 PR、Pages 部署才生效）
- 「沒試聽」狀態行 3,865 → **2,659**；地圖 matched 18,837 → **20,236**；暫扣 0；`pv-check` 每次全過。
- 已用的路徑，依序：
  1. iTunes 搜尋（identify）
  2. Deezer UPC
  3. Apple 藝人目錄第一輪
  4. 第二輪：其他店面＋模糊比對；v3 中日韓原名；v4 處理 The／括號／Jazz Orchestra。v4 這輪產出最好，350 組找到 91 張。
  5. Wikidata P2281
  6. 羅馬拼音橋接
  7. Apple Music 網頁搜尋（非拉丁字）
  8. 候選遞補（`identify-alts.mjs`）
  9. 審核點名的 Apple ID（`identify-named.mjs`）
- 試過、不做：
  - 中國店：0/12
  - MusicBrainz 的 Apple 連結：0/30
  - MusicBrainz 實體條碼：0/25
  - album.link：0/12
  - 拉丁字盤名的網頁搜尋：0/30
  - 其他 11 國店面的藝人目錄：0/25
  - Deezer 試聽：缺口卡 Deezer 也找不到
- **12-23 11:53 上限抽查**（`audit-nearmiss.mjs`）：藝人在 Apple、專輯沒對到的卡抽 30 張，0 張是比對漏抓。剩下的是 Apple 台灣店真的沒有。
- 審核（13:31 時在跑）：pv-131～133（49 題，第二輪藝人目錄第三次＋網頁搜尋＋候選遞補）、sp-066～067（21 題）。
- 上線：PR #673 已在 13:18 前合併；之後的提交在 PR #676（草稿）。

## 背景程序（容器重啟後跑 `./resume.sh`，已在跑的不會重開）
- 容器在 13:18 前重啟過一次，已用 resume.sh 重開下面兩支。
- `sp-lb.mjs --deep`：重啟前跑到 2,900/3,321。重開後待辦重算為 1,267 張，13:29 時 600 張、命中 0，產出已很低。
- `sp-mb-artists`：重啟前 730/3,423 位、命中 283，約四成。重開後剩 2,706 位，13:29 時 40 位、命中 17。缺口卡多的藝人先查。
  - 跑完後 resume.sh 會接 `sp-crawl7`；之後才接 `sp-mb`（暫停在 500/7,267）。
- 跑完的：
  - identify-artist2-r2（722 組找到 148 張），以及被否決卡的重試一輪：r3 124 組找到 53 張、網頁搜尋 4、候選遞補 1、羅馬拼音 0
  - identify 全部、identify-wd、identify-romaji、identify-amsearch、identify-alts（各兩次）
  - identify-artist 第一輪（含 gapset 重跑）、identify-artist2 v1～v3
  - sp-crawl 第六次、7a～7f（命中 4／37／7／3／35／9）
  - sp-mbtracks（167 張，120 張有曲名）、sp-lb2～6、sp-wd-artists

## 每一輪的固定步驟
1. 審核回來：`node rv-collect.mjs <pv|sp> [--rules=v4] <journal.jsonl>`——**試聽用 v4 腳本審的一定要帶 `--rules=v4`**，古典卡只認 v4 的 accept。
2. 試聽：`node pv-plan.mjs` → `node pv-apply.mjs --dry`（看 retracted／applied／drop）→ `node pv-apply.mjs`。
   pv-apply 每次都從分岔點（`git merge-base HEAD origin/main`）重建狀態檔；**合併 main 進分支後分岔點會變**，結果仍正確（起點換成新的 main）。
3. Spotify：`node sp-apply.mjs w<N> --dry` → 抽查 → `node sp-apply.mjs w<N>` → 等 60 秒以上再讀回。
4. 出新題：`node rv-items.mjs pv`、`node rv-stale.mjs`、`node rv-items.mjs sp`、`node sp-classical-retro.mjs`、`node rv-enrich-sp.mjs`；
   試聽用 `media-gaps-review-v4.js`、Spotify 用 `media-gaps-review-sp3.js`（workflow 腳本在工作階段目錄，內容與規則見 rulings.md）。

## 每日 Spotify 搜尋（12-24 UTC 起，每天 ≤600 次）
- 這個 Spotify app 和正式站共用（店主：一個帳號只能一組 client id），每日約千次，正式站也在用。11 月起的做法是每天一批 395 次；本批上限 600。
- **花額度的第一步是伍佰**（12-23 13:31 記）：`node sp-albums.mjs --ids=sp-artist-ids-priority.json --max-pages=8`，約 3～8 次。
- **先重建截斷清單**（12-23 12:18 記）：`node sp-crawl.mjs`（快取新藝人 ID 的公開頁）→ `node sp-trunc-ids.mjs`（把公開頁碰到 8 張上限的新藝人併進 `sp-artist-ids-trunc.json`；12-23 12:18 時 1,362 → 1,476 位，涵蓋 2,526 張缺口卡）。
- **先列藝人目錄**（12-23 發現：Spotify 公開藝人頁只帶最新 8 張專輯／8 張合輯／8 張單曲＋5 張熱門，2,016 位藝人被截斷；
  剩下的缺口卡有 2,420 張屬於 1,362 位被截斷的藝人，公開頁與「更多專輯」都看不到它們，只能用 API 列目錄）：
  `node sp-albums.mjs --ids=sp-artist-ids-trunc.json --max-pages=4 --budget=400`（缺口卡多的藝人先列；前 200 位藝人涵蓋 991 張卡）。
  - 每頁 10 筆（`limit=10`），一位藝人最多 4 次。
  - 截斷名單 12-23 13:31 時 1,507 位，一天 400 次只列得完一部分，要分好幾天。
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
- PR #676 合併：試聽 pv-128 起的修正要合併後才上線。#673 已合併。

# media-gaps-20261223 交接

店主 12-23：「Spotify還是有遺漏 比如伍佰的單程車票 有些試聽還是沒掛到 顯示沒試聽 盡你所能把所有缺失補齊」。
裁定與踩坑細節在 `rulings.md`；這份只寫「現在在哪、怎麼接著做」。

## 2027-01-02 第二次更新（先看這段）
- w94、w95 寫完 126 張；下一波 **w96**，審稿批次下一號 **sp-216**。Spotify 缺口 **3,272**。
- 純文字還沒搜的 2,551 張：有曲目秒數的 1,154、其他 1,207、Apple 有但台灣不能播的 190。有秒數的這批今天命中約 3%，一天 600 次估計 20 張上下。
- 步驟照下面兩段（含 `sp-cache-match.mjs`）。一天不到 20 張就停。
- API 用量：01-02 05:41～05:57 UTC 共 565 次，另 06:13 UTC 前後 1 次。下次要晚於 **01-03 06:20 UTC**。

## 2027-01-02 更新
- w93 寫完 50 張；下一波 **w94**，審稿批次下一號 **sp-215**。Spotify 缺口 **3,398**。
- `sp-plain-check.mjs` 改成秒數也計分（原因見 `rulings.md` w93）；`--redo` 會把還缺連結的卡重新核對。
- 每輪多一步，在 `sp-plain-check` 之後、審稿之前：`node sp-cache-match.mjs <暫存資料夾> --write`，印出的 Apple「待查」不是 0 就再跑一次。
- API 用量：01-02 04:33～04:36 UTC 手動用了 29 次。其餘照 01-01 那段。

## 2027-01-01 更新
- w92 寫完 82 張；下一波 **w93**，審稿批次下一號 **sp-214**。Spotify 缺口 **3,448**，沒有試聽 **1,628**。
- **一律改用純文字搜尋**（欄位式會漏，見 `rulings.md` w92）。全部缺口重搜，待搜 3,146 張：Apple 有的 390、有曲目秒數的 1,352、其他 1,207、台灣不能播的 197。
- 每天一輪：`inventory-refresh` → `sp-plain.mjs --budget=<600 減 24 小時內用量>` → `sp-plain-check.mjs <簡介檔>` → `sp-plain-review.mjs <NNN>`（逐張看）→ 帶決定檔 `--write` → `sp-recheck.mjs` → `sp-apply.mjs w<N> --dry` → KV 檢查 → 寫 → 90 秒後 `kv-readback.mjs`。
- 試聽（Apple／YouTube 索引）有動就跑 `node game-lab/tools/bake-cards.mjs --previews-only`，遊戲才會跟上；`yt-manual.json` 01-01 加了 15 張。
- 簡介檔是 mapKey → 簡介文字的 JSON，放在暫存區，容器重建後要重做。
- API 用量：01-01 05:10～05:24 UTC 共 424 次。下次要晚於 **01-02 05:25 UTC**，才有整份 600 次。

## 12-31 更新
- w90、w91 寫完，共 50 張；下一波 **w92**，審稿批次下一號 **sp-213**。卡池 23,283 張，Spotify 缺口 **3,530**，沒有試聽 **1,628**。
- **Apple 有的專輯，正式盤名和條碼幾乎都查過了**，沒有再排自動接續。沒用 API 搜過的 2,324 張（12-30 的數）估計命中率 1.7%，沒做。
- 試聽審稿多一步：`node pv-song-desccheck.mjs <簡介檔>`。
- API 用量：12-31 06:49～06:58 UTC 共 169 次。

## 12-30 第二次更新
- 沒有試聽的卡 2,075 → **1,625**（Apple 434、YouTube 16）。細節見 `rulings.md`「補試聽：同一段錄音」。
- 重跑順序：`pv-song-tracks.mjs` → `MBX=<匯出檔目錄> pv-song-mb.mjs` → `pv-song-artists.mjs`、`pv-song-mbids.mjs` → `pv-song.mjs`（可續跑，再跑 `--titles`）→ `pv-song-review.mjs` 審稿、退件寫 `pv-song-reject.json` → `pv-song-apply.mjs` → `scripts/fetch-apple-album-urls.mjs` → `scripts/build-apple-audio-runtime-map.mjs` → `yt-build.mjs`。
- `previewOnly` 的卡：試聽借自別張，沒有 Apple 專輯連結；`popular-preview`、`fetch-apple-album-urls`、`apple-official` 都會跳過。
- MusicBrainz 匯出檔（約 7.9 GB）用完已刪，要重跑得重新下載。

## 12-30 更新

- w89 寫完，下一波 **w90**，審稿批次下一號 **sp-211**。卡池 23,286 張，缺口 **3,580**（06:42 UTC）。
- **Apple 正式盤名的文字搜尋做完了**，只剩條碼 130 張，排在 12-31 做（w90）。剩下的分類用 `node sp-gapstat.mjs` 看，`--list=類別` 列卡。
- 還沒用 API 搜過的有 2,324 張（`sp-search.mjs`），但 Apple 沒有的卡過去命中率只有 1.7%，估計多約 40 張、花約 4 天額度。
- 條碼：`node sp-official-search.mjs --mode=upc --only=other --budget=140`，這次 60 次中 14 張。
- `sp-durrev.mjs` 的裁定日期改成自動帶當天。
- API 用量：12-30 06:19～06:40 UTC 共 557 次。下次要晚於 **12-31 06:45 UTC**。

## 12-29 更新

- w88 寫完，下一波 **w89**，審稿批次下一號 **sp-210**。卡池 23,286 張，缺口 **3,702**（06:16 UTC）。
- **古典的正式盤名都搜過了**，非古典還有 **496 張**可搜。一輪的順序：
  1. `node apple-official.mjs`
  2. `node sp-official-search.mjs --mode=text --only=other --budget=580`
  3. `sp-dur.mjs 0 3`、`1 3`、`2 3` 同時跑
  4. `node sp-durrev.mjs 210` 看清單，人工決定寫 `sp-dec-210.json`（格式看 `sp-dec-209.json`），再 `node sp-durrev.mjs 210 sp-dec-210.json --write`
  5. `node sp-recheck.mjs 210`（可加簡介檔），改完才 `sp-apply w89 --dry` → 寫入 → 隔 90 秒以上 `kv-readback w89`
- API 用量：12-29 05:53～06:11 UTC 共 567 次。**下次要晚於 12-30 06:15 UTC**。

## 12-28 第三次更新

- w87 寫完，下一波 **w88**，審稿批次下一號 **sp-209**。卡池 23,286 張，缺口 **4,034**（05:53 UTC）。
- **還可以搜的 1,262 張**（有 Apple 配對、還沒用正式盤名搜過；其中台灣不能播的會自動略過）。做法：
  1. `node apple-official.mjs`（刪過期、補新的）
  2. `node sp-official-search.mjs --mode=text --budget=580`（可分 `--only=classical`／`--only=other`）
  3. `sp-dur.mjs 0 3`、`1 3`、`2 3` 同時跑，用每軌秒數對 Apple 版
  4. 審稿寫 `sp-verdicts.json` 和 `rv-batches/sp-209.json` → **`sp-recheck.mjs 209`** → `sp-apply w88 --dry` → 寫入 → 隔 90 秒以上 `kv-readback w88`
- 只收全集裡的一集、專輯裡的一軌，一律不接。以前接過又撤掉的卡，`sp-apply` 會略過，要用 `kv-fix.mjs` 寫。
- API 用量：12-28 05:2x～05:45 UTC 約 586 次。**下次要晚於 12-29 05:50 UTC**。

## 12-28 第二次更新

- 下一波 **w87**。卡池 23,286 張，缺口 **4,347**（這次拿掉 33 條錯連結，補回 14 條）。
- 全池已接連結的歌手名／盤名／曲數稽核做完了（`aud-linked.mjs`），更正 83 張，清單在 `rulings.md`。
- 花額度搜的時候，**優先搜剛拿掉的那批**（`rv-batches/sp-203.json`，扣掉已補回的 Christine、FATHERS），正式盤名與條碼已在 `apple-official.json`／`dz-official.jsonl`（有 Apple 配對的才有）。
- 下面那段的 w85 改成 w87，其他照做。

## 12-28 更新

- w80～w84 寫入 **146 張**，下一波 **w85**。卡池 23,087 張（含 Newtone 新卡 234 張），缺口 **4,147**（01:52 UTC）。
- `sp-linked-pages.mjs` 在背景抓已接連結的專輯頁（可續跑）。抓完：① 查有沒有整張接到單曲；② 重跑 `sp-official-artists.mjs --fetch=0`，候選池會變大。
- **還有一批值得花額度的**：`sp-official-search.mjs`，用 Apple 正式盤名加條碼搜，1,525 張可搜，其中 686 張條碼與曲數都對得上（排最前面）。
  做法：`node sp-official-search.mjs --budget=400`（可續跑；Newtone 那條線 12-28 00:48～01:35 也用過額度，次數沒有紀錄）→ `sp-apply w85 --dry` → `rv-items sp`、`sp-classical-retro` → 審 → 寫 → 隔 90 秒以上讀回。
  卡片盤名與 Spotify 不同的一律標 `official-title` 送審。
- API 用量：12-27 04:36～05:17 581 次、12-28 00:15～00:17 13 次。下次要晚於 12-28 05:20 UTC。
- 容器換掉的話，先跑 `inventory.mjs`、`inventory-refresh.mjs`。

## 12-27 更新

- w79 寫入 **170 張**，下一波 **w80**。卡池 22,853 張，缺口 **4,178**（12-26 又上架約 550 張，其中 464 張沒連結，所以總數沒降）。
- **先辨識再搜，不要盲搜**：命中率取決於有沒有在 Deezer／Apple 確認過身分，不是藝人清單有沒有被截斷（12-26 的 27% 是兩者混在一起算的）。
  沒確認過的 75 張只中 1 張；新卡先跑 `identify.mjs --redo=<新卡鍵清單>`（464 張約 22 分鐘，不花額度）再搜。
- **待審卡用條碼搜**：`sp-upc-plausible.mjs` 挑出歌手與盤名都合理的 Deezer 候選，`sp-search` 只用 UPC 查一次；272 張裡 93 張有結果，全部進人工審。還剩 45 張可搜。
- 審稿工具：`sp-dump.mjs`（版權、演出者、曲目）。
- API 用量：12-27 04:36～05:17 約 580 次。下次要晚於 12-28 05:20 UTC。
- 盲搜約 1～4%，不值得每天花額度；高命中的來源見上面 12-28 那段。

## 12-26 更新

- 接上 w75～w78 共 **145 張**，下一波編號 **w79**。正式站實際缺口（`node inventory-refresh.mjs`，約 20 秒）：開工時 4,035 張，w78 後 **3,890 張**。
- 12-26 API 用量：01:01～01:02 62 次（撞 429）、04:06～04:19 535 次。下次要晚於 12-27 04:20 UTC。
- **盤點基準換成現行卡池**：12-26 main 把古典卡整批改名，12-23 的 `inventory.json` 有 73 個舊鍵。main 有改卡名時先重跑 `inventory-refresh.mjs`（inventory.json 不進 git，換容器要先跑 `inventory.mjs`）。
- 每次順序：`inventory-refresh` → `sp-crawl` → `gap-why` → `gap-class` → `sp-search --budget=N` → `sp-apply w<N> --dry` → 審 → 寫 → 隔 90 秒以上讀回。
- **API 額度是滾動計算，不是 01:00 重置**：12-25 03:33～03:55 用了約 590 次，12-26 01:01 起再搜 62 次就收到 429、要等 5,886 秒。隔天要晚於前一天用完的時間才跑。
- `sp-search` 排序改過：先搜 Apple／Deezer 嚴格確認過的，再搜藝人清單被截斷的；審退、台灣不能播、舊編號失效的排最後。

## 12-25 下午更新（下面是舊數字）

- 缺口剩 **4,063 張**（22,302 張卡；盤點基準 12-23）。下一波編號 **w75**。
- 缺口卡都用網路搜尋逐張找過一輪了（ws-001～053），再派代理重搜產出會更低；接下來靠每天的 API 額度（做法見下一段）。
- 寫入前先列「自動命中、年份差 3 年以上」的卡看曲目（12-25 靠這個抓到 6 張掛錯，見 `rulings.md`）。
- 「張璐」《繁星點點》名字是對的，**不要改成張露**（串流平台掛錯，見 `rulings.md` 最後一節）。
- `sp-fix-dead.mjs sp-w1-zero-markets.json` 12-25 已跑完，不用再跑。

## 12-25 上午更新

- 缺口剩 **5,312 張**（22,302 張卡；盤點基準 12-23）。下一波編號 **w66**。
- 還沒用 API 逐張搜過的 4,746 張（`node sp-search.mjs --budget=0`）。照 12-25 的速度一天約 350 張、命中約 5%。
- 每天的做法：`node sp-albums.mjs --ids=sp-artist-ids-trunc.json --max-pages=4 --budget=85 --gap=6000`（12-25 這樣跑滿 85 次沒被鎖）
  → `node sp-search.mjs --budget=<600 減已用>` → `sp-apply w66 --dry` → 審 → 先寫、再 `rv-items` → 讀回。
- 網路搜尋查藝人 ID：非拉丁字名的已查完；剩 1,082 位拉丁字名（`sp-web-targets-rest.json`）命中太低，不派代理。

## 現況（12-23 16:45 UTC 記；YouTube 段 12-24 01:04 UTC、Spotify 段 12-24 02:15 UTC 更新）

### Spotify（寫 KV，寫完即生效，不必部署）
- 起點缺口 11,934 張，本批寫入 **5,472 張**（w1–w52，w52 於 12-24 02:14 UTC 讀回）。每波都讀回，全數到位。
  - 另有 18 張是正式站自己補上、ID 與我們相同，記在 `sp-applied-kvfilled.json`，不計入寫入數；4 張人工。
  - **還沒接上 6,440 張**（盤點缺口扣掉上面三類）。其中還沒被 sp-search 搜過的 **6,181 張**（`node sp-search.mjs --budget=0`，12-24 02:12 UTC）：
    - KV 有記錄、沒連結：1,113
    - 舊 ID 已下架：51
    - 有 UPC：1,022
- **伍佰**：18 張**全部**已接上（《單程車票》在 w2；12-24 w50 補《愛上別人是快樂的事》《夢的河流》、w51 補《伍佰的Live》＝《伍佰的LIVE-枉費青春 (Live)》）。
  - 《順流逆流》12-24 06:52 UTC 接上：Spotify 沒單出，整張在《伍佰電影歌曲典藏》第 17～26 首，連結用 highlight 停在第 17 首。**伍佰 18 張全部接上**。
- **近似盤名**（`sp-nearmiss.mjs`，12-23 下午新增）：
  - 做法：藝人公開頁、專輯頁 More by、API 目錄快取（`sp-listings/`）的專輯，用字元 bigram Dice 和卡名比。卷號不同、單曲、非拉丁字標題正規化後是空的，都不比。
  - 每張卡取前三名，由 `rv-items sp` 出題（旗標 `nearmiss-title <相似度>`）。
  - 通過率：0.6 以上 46%；0.50～0.65 只有 12%。
  - 12-24：API 列目錄後重跑（MIN=0.5：≥0.5 共 394 張、≥0.8 58 張；已有裁定的不再出題）。sp-112～117 共 138 題已審完、收 85，套在 w51／w52；**目前沒有待審的題**。
- **自動寫入稽核**（12-23 13:47 起）：w9 之後沒經過審核的 270 張全審，3 張不過（1.1%）。
  - Django Reinhardt：換成只收原盤 8 首的版本
  - Jerry Butler：精選撤連結，封面回 CAA 原版
  - Abdel Halim Hafez：主線改判保留，因為與卡片的 Apple 試聽是同一張
  - 檔案：`sp-audit-fix2.json`／`-log.json`
- 下午的新來源仍是 **MusicBrainz 藝人 url-rels**（`sp-mb-artists.mjs`），每多一兩百位藝人就跑一輪：
  `node sp-crawl.mjs > sp-crawl7X.log` → `node sp-apply.mjs w<N> --dry` → 逐張看曲目 → 實跑 → 讀回。7h～7n 命中 17／7／3／5／5／6／7。
- 剩下的大宗要等 12-24 01:00 UTC 之後的 API 額度（見下節）。已排 01:10 UTC 的自我提醒：`trig_01JkCHkqerkEYRahQ3MUznET`，內容含 API 列完目錄後再跑一輪近似盤名。

### 試聽（改 repo 檔，要合併 PR、Pages 部署才生效）
- 「沒試聽」狀態行 3,865 → **2,057**（unavailable 2,027＋disabled 30；另有 691 行是 "youtube"，20:07 UTC）；地圖 matched 18,837 → **20,284**（17:50 UTC 套上近似盤名第一輪 31 張；19:11 UTC 蘇芮《蘇芮專輯》主線改判；20:07 UTC 前近似盤名第二輪 5 張）；暫扣 0；`pv-check` 每次全過。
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
  10. 被否決卡的重試輪：r3 通過 3、r4 通過 5、r5 通過 3（32 題）；r6 不跑（r5 產出只剩 9%）
  11. **近似盤名**（`identify-dice.mjs`，12-23 16:43 UTC 前開跑）：藝人在 Apple 有 ID 的 2,556 張缺口卡，抓藝人全部專輯用 bigram Dice 比。
     - 濾掉：卷號不同、二合一、合輯／混音／伴唱字樣、單曲、同名專輯、問過的、被否決的。
     - 第一輪每個藝人 ID 只查一個店面（TW→US→JP→GB），約 3,200 次，16:45 時 150 張、命中 22。
     - 第一輪跑完 resume.sh 會接第二輪（所有店面、只跑第一輪沒命中的卡，約 10,000 次）。
     - 跑完：`node identify-dice.mjs --merge --dry` → `--merge` → `node rv-items.mjs pv` → 用 v4 審 → 照常 pv-plan／pv-apply。
     - 試跑 40 張命中 5 張，約一半像樣。例：Charlie Parker《Jazz at Massey Hall》→ The Quintet 版；同時也有 Gary Bartz《Harlem Bush Music - Taifa》→《- Uhuru》這種姊妹作，要靠審核擋。
- 試過、不做：
  - 中國店：0/12
  - MusicBrainz 的 Apple 連結：0/30
  - MusicBrainz 實體條碼：0/25
  - album.link：0/12
  - 拉丁字盤名的網頁搜尋：0/30
  - 其他 11 國店面的藝人目錄：0/25
  - Deezer 試聽：缺口卡 Deezer 也找不到
- **12-23 11:53 上限抽查**（`audit-nearmiss.mjs`）：藝人在 Apple、專輯沒對到的卡抽 30 張，0 張是比對漏抓（那次用的是結構化比對）。16:40 前用字元相似度重抽 60 張，約 5% 有像樣的候選，所以才開 identify-dice。
- ~~播放器只用 Apple 試聽~~（2026-07-23 的決定）→ **12-23 店主改要「確保所有專輯都能試聽 可以掛上yt音樂連結」**，見下一節。Spotify 仍不播。

### YouTube 試聽（12-23 17:14 UTC 起；改 repo 檔，合併 PR 才上線）
- 目標：Apple 沒有的卡改播 YouTube Music 官方專輯清單裡觀看數最高那首的 30 秒（沒有清單才用 Full Album 影片，取隨機 30 秒）。
  範圍 3,046 張（含三盲鼠 33 張，一律送審）。播放器、頁面、狀態值的設計與理由見 rulings.md「YouTube 試聽」節。
  卡片狀態改成 `"youtube"` 前的原值存在 `yt-status-prev.json`（null／unavailable／disabled）：還原時照它回填，
  Apple 管線（gapset、pv-apply）也照它把三盲鼠這類店主 disabled 的卡仍當 disabled——**這個檔不能刪**。
- 流程：
  1. `node yt-resolve.mjs --conc=2`（背景；resume.sh 會續跑）。每張問正式站 Worker `/yt-music-link`（間隔 2.5 秒），本機只打 oEmbed，
     輸出 `yt-resolve.jsonl`（同一張卡以最後一列為準）。**19:22 UTC 跑完**：3,046 張找到 1,143、自動 123。
     卡片清單後段（古典歷史錄音、任天堂遊戲原聲、演歌）命中率只有兩三成，官方多半不上 YouTube Music。
  2. 跑完隔 15 分鐘以上：`node yt-resolve.mjs --retry-none --conc=2`（Worker 對「找不到」只快取 15 分鐘）——**19:55 UTC 主線停掉**：重問 418 張只多 1 張，
     log 最後一行 `retry-none stopped`（resume.sh 當作跑完）；
     接著 `--alias`（用羅馬字藝人名再問一次）→ `--spname`（改用 Spotify 上的藝人名／盤名寫法再問一次）→ `--short`（盤名去掉尾端括號／副標再問一次；
     spname 與 short 找到的一律送審），
     另有 `--redo=yt-redo-slash.json`（含斜線的卡重解，19:25 UTC 前跑完：12 張都找到、全數送審）。**resume.sh 都已接好，但要有人跑它**（每跑一次接下一道）。
     alias（73 張找到 30）→ spname（33 張找到 16）→ short（219 張找到 32）**20:09 UTC 前全部跑完**，找到的一律送審（yt-022～023）。
     **12-24 加 `--alt=<檔>`**：手動指定查詢寫法（kvKey → [{artist, album}, …]，依序問到有結果為止；換過寫法找到的一律送審，旗標 `alt-query`）。
     `yt-alt-tbm.json`＝仍靜音的三盲鼠 15 張（領隊名、日文盤名羅馬字）；`yt-alt-leader.json`＝藝人名帶編制字樣的 103 張改用領隊名
     （對照表 `yt-alt-leader-map.json` 是手挑的：編制字樣就是團名的不拆；店主釘了 YouTube 固定連結的卡排除，解析器對它們一律用固定連結）。
  3. `node yt-classify.mjs` 看分布（auto／reject／review／none）；`--show=auto --n=40` 抽看。
  4. 送審：`node yt-rv.mjs items --per=56`（只出「同一張卡、同一個來源」還沒問過的 review 列，`rv-batches/yt-NNN.json`）→ workflow 腳本
     `media-gaps-review-yt3-*.js`（judge＋反方，加了「以作品命名的卡要播那首作品」與替代寫法查詢兩條；args `{files:[...]}`，每個 workflow 4 檔＝8 支代理）
     → `node yt-rv.mjs collect <journal.jsonl>` → `yt-verdicts.json`。
     批 1 yt-001～004（121 題）收 100；批 2 yt-005～008（224 題）收 107；批 3 yt-009～012（224 題）收 169；yt-013（7 題）收 6；
     yt-018～021（198 題）收 169；yt-014～017（224 題）收 179；yt-022～023（74 題，三道重問找到的）收 52；
     12-24：yt-024（改名三盲鼠 2 題）收 2；yt-025（三盲鼠換寫法 4 題）收 3；yt-026（領隊名 17 題）收 17（含 Cohran 主線改判＋cap）；yt-027（分類誤退救回 13 題）收 8。**目前沒有待審的題。**
     主線複核規則：二合一要有資料證明最紅那首在卡片那半張（本機 identify.jsonl 的 Apple 曲序、hlInSp、或同名曲）；
     擴充版整張影片在 yt-verdicts 標 `cap`（預設 0.55；隨機 30 秒只在前段取，避開排在最後的加收曲）；
     擴充版清單的最紅那首是加收曲時標 `hl:'first'`（不存那首，從第 1 首播）。兩個標記都由 `yt-build` 讀。
  5. `node yt-build.mjs --dry` → `node yt-build.mjs`：寫 `data/youtube-preview-runtime-v1.json`＋把 `card-preview-status.js` 那些卡標 `"youtube"`。
     Apple 索引已有的卡不收（Apple 優先）；pv-apply 之後也會自動重套狀態（`applyYoutubeStatuses`）。
  6. `node --check ../../card-preview-status.js`；`node yt-player-test.mjs`（無頭瀏覽器＋假 YouTube API，28 項；`--quick` 跳過兩項 30 秒的；18:29 UTC 前全套 28/28）。
     **索引 12-24 01:03 UTC 前：880 張**（狀態行 youtube 776 行，其餘是固定連結卡）；pv-check 不變量全 0；完整測試 28/28（01:03）。
     22,302 張卡裡 Apple 沒有試聽的 2,976 張（不含三盲鼠現行鍵），YouTube 補上 857 張，**仍靜音 2,119 張**（YouTube Music 也找不到為主）。
     **三盲鼠：店主 12-24「三盲鼠要」**——27 張播 YouTube（原值 disabled 23＋改名成日文名的 4 張），13 張仍靜音（現行鍵 10＋細川綾子、New Direction Unit、戸谷重子）。
     狀態檔 disabled 17 行裡 7 行是改名前的舊羅馬字鍵，對不到任何卡（seed 藝人欄已是日文名），不影響播放。
     `PLAYER_FILE=<舊版 dip-player.js> node yt-player-test.mjs --quick` 可拿舊播放器對照（修正前的版本有 6 項失敗）。
- 前台限制（要讓店主知道）：iPhone 上 YouTube 沒有淡入淡出（iframe 音量控不了），每次造訪第一次點 YouTube 卡可能要點兩下（代碼 Y2）；
  對戰／Roguelike 照舊不播 YouTube；頻率光譜的飛行（dip-tune-fly）YouTube 卡照舊當沒有試聽，星圖電台（dip-tune）會播。
- 上線：PR #673、#676、**#677 已合併**（#677 merge commit 6e9663409，12-24 00:06 UTC 查正式站 Pages 部署成功）；之後的提交開新 PR。

## 背景程序（容器重啟後跑 `./resume.sh`，已在跑的不會重開）
- **12-24 曲名重查（店主：「搜不到通常是關鍵字寫錯」）——已跑完**：`sp-mbrel`（1,159 張抓到 MB 原盤曲目）＋`sp-mbrel-chain.sh`（交給 `sp-lb --mbrel`），08:15:04 UTC 結束；resume.sh 看到 log 的完成字樣就不會重開。
  結果：接上 22 張（審核收 21＋盤名完全相符 1），寫 KV 讀回 22/22（w53 6＋w54 16；細節見 rulings 12-24 那段）。
  **待辦**：Luc Ferrari《Music Promenade》古典補審題 sp-119 未裁定（2019 兩軌重發 markets 0，要先確認台灣可播）；28 張真的收在別張裡的（`sp-contains-pending.json`）已排進 `sp-search-priority.json`，額度日先找單出版，找不到才審「連那張＋highlight 首曲」。
  新曲名來源的卡（之後新增、有 CAA／rgMbid 的）要重查時：`node sp-mbrel.mjs` 再 `node sp-lb.mjs --mbrel`。
- **12-24 網路搜尋補藝人 ID（已跑完）**：150 位沒有 Spotify 藝人 ID 的藝人 → 驗證收 143 位（`sp-artists-web.json`，sp-crawl 已讀）→ 爬取 w55 98 張、跨語言配對 w56 21 張。
  **下個工作階段可接著做**（網路搜尋額度每工作階段約 200 次，本工作階段已用約 180 次）：
  - `sp-web-targets-3.json`：27 位泰、緬、高棉、波斯文藝人（沒有 ID、這次沒查）；照 rulings「12-24 外部方法搜尋」那段的代理派工方式跑，結果寫 `sp-web-artists-3.jsonl`，再 `node sp-web-artists.mjs` → `node sp-crawl.mjs` → `node sp-apply.mjs w<N>`。
  - 沒有 ID 的藝人還有約 2,300 位（多數只有 1 張缺口卡），照缺口卡數往下排、每次 150 位。
  - 跨語言配對：新藝人進來後，用同樣方式把缺口卡和藝人頁專輯並列給代理配對（`sp-xlang.jsonl`，how=xlang 一律交審核）。
- `sp-mb-artists`：12-24 容器重啟後由 resume.sh 接回，00:07:47 UTC 起跑（02:02:31 的 `date` 減行程已跑 1:54:44），這輪待查 813 位。
  **02:17 UTC 主線停掉**：停在 340/813 位、命中 64（MusicBrainz 3,789 次中 3,184 次回 503）；`sp-artists-mb.json` 已提交（2,900 筆，最後寫入 02:13:32）。
  停的理由：它一直改已提交的快取檔，PR 合併後每次收尾都得另開分支才能提交；當時八成以上的請求也被拒。
  **下個工作階段開頭跑 `./resume.sh` 就會接續**（已查過的藝人會跳過）。剩 473 位，照每分鐘約 2.7 位**估計**約三小時。
  新 ID 累積一批就跑一輪 `node sp-crawl.mjs > sp-crawlN.log`（公開頁，不吃 API 額度）→ sp-apply；12-24 已跑 sp-crawl8（57 位、命中 11）、sp-crawl9（20 位、命中 10）。
- `identify-dice`：第一輪 17:34 UTC 跑完（2,556 張，命中 230，合併 235 組、出題 pv-137～142 共 224 題，v4 審核收 31、17:50 套上）；
  第二輪 19:48 UTC 跑完（2,361 張，命中 23，併入 23 組、出題 pv-143 共 21 題，v4 審核收 5、20:07 UTC 前套上）。兩輪都跑完，resume.sh 不會再開。
- `yt-resolve`：見上節 YouTube 試聽。
  - 跑完後 resume.sh 會接 `sp-crawl7`；之後才接 `sp-mb`（暫停在 500/7,267）。
- 跑完的：
  - `sp-lb --deep`：1,267 張，對到 132，命中 31
  - identify-artist2 r2～r5、identify-amsearch r3～r5、identify 全部、identify-wd、identify-romaji、identify-alts（各兩次）
  - identify-artist 第一輪（含 gapset 重跑）、identify-artist2 v1～v3
  - sp-crawl 第六次、7a～7n（命中 4／37／7／3／35／9／2／17／7／3／5／5／6／7）
  - sp-mbtracks（167 張，120 張有曲名）、sp-lb2～6、sp-wd-artists

## 12-24 下午「繼續把連結補齊」之後的狀態（先看這段；下面 sp-mb／sp-mb-artists／sp-lb 的續跑說明已過時）
- `sp-mb`、`sp-mb-artists` 不用再跑：已改用 MusicBrainz 整包傾印離線比對（`sp-mbdump.mjs`，方法見 rulings 最後一節）。`sp-lb --spname` 因 ListenBrainz 一直斷線停掉，不排。
- 藝人頁爬取已收斂（sp-crawl14 命中 0）。剩下的缺口只有兩條路：
  1. **Spotify API**（12-25 01:13 UTC 之後）：`node sp-albums.mjs --ids=sp-artist-ids-trunc.json --max-pages=4 --budget=85`（截斷名單已重建為 1,902 位）→
     `node sp-search.mjs --budget=<600 減 calls>`（`sp-search-priority.json` 128 張排最前）→ `node sp-apply.mjs w<N> --dry`。
  2. **網路搜尋找藝人 ID**（每工作階段約 200 次）：`sp-web-targets-4.json`（沒有 ID 的藝人中缺口最多的 150 位，276 張）＋`sp-web-targets-3.json` 沒查完的；
     搜尋結果寫 `sp-web-artists-<n>.jsonl` → `sp-web-artists.mjs` 驗證 → `sp-crawl.mjs`。
- 寫入後用 `node kv-readback.mjs w<N>` 讀回（隔 90 秒以上）。

## 每一輪的固定步驟
1. 審核回來：`node rv-collect.mjs <pv|sp> [--rules=v4] <journal.jsonl>`——**試聽用 v4 腳本審的一定要帶 `--rules=v4`**，古典卡只認 v4 的 accept。
2. 試聽：`node pv-plan.mjs` → `node pv-apply.mjs --dry`（看 retracted／applied／drop）→ `node pv-apply.mjs`。
   pv-apply 每次都從分岔點（`git merge-base HEAD origin/main`）重建狀態檔；**合併 main 進分支後分岔點會變**，結果仍正確（起點換成新的 main）。
3. Spotify：`node sp-apply.mjs w<N> --dry` → 抽查 → `node sp-apply.mjs w<N>` → 等 60 秒以上再讀回。
4. 出新題：`node rv-items.mjs pv`、`node rv-stale.mjs`、`node rv-items.mjs sp`、`node sp-classical-retro.mjs`、`node rv-enrich-sp.mjs`；
   試聽用 `media-gaps-review-v4.js`、Spotify 用 `media-gaps-review-sp3.js`（workflow 腳本在工作階段目錄，內容與規則見 rulings.md）。

## 每日 Spotify 搜尋（12-24 UTC 起，每天 ≤600 次）
- 這個 Spotify app 和正式站共用（店主：一個帳號只能一組 client id），每日約千次，正式站也在用。11 月起的做法是每天一批 395 次；本批上限 600。
- **伍佰已做（12-24 01:13 UTC，6 次）**：2 張 exact、《伍佰的Live》走近似盤名送審、《順流逆流》API 完整目錄沒有（見 rulings「12-24 Spotify API 額度」）。
- **先重建截斷清單**（12-23 12:18 記）：`node sp-crawl.mjs`（快取新藝人 ID 的公開頁）→ `node sp-trunc-ids.mjs`（把公開頁碰到 8 張上限的新藝人併進 `sp-artist-ids-trunc.json`；12-23 12:18 時 1,362 → 1,476 位，涵蓋 2,526 張缺口卡）。
- **先列藝人目錄**（12-23 發現：Spotify 公開藝人頁只帶最新 8 張專輯／8 張合輯／8 張單曲＋5 張熱門，2,016 位藝人被截斷；
  剩下的缺口卡有 2,420 張屬於 1,362 位被截斷的藝人，公開頁與「更多專輯」都看不到它們，只能用 API 列目錄）：
  `node sp-albums.mjs --ids=sp-artist-ids-trunc.json --max-pages=4 --budget=85`（缺口卡多的藝人先列）。
  - **這個端點每天只能用約 90～100 次**（12-23 約 90 次、12-24 約 99 次就吃 24 小時鎖；12-24 是 01:16 UTC 鎖、retry-after 86,212 秒，約到 12-25 01:13 UTC）。
    分不出是每日上限還是打太密：下次可加 `--gap=20000`（每 20 秒一次，12-24 新增的選項）試慢速能不能多列；鎖了腳本會自停（exit 3）。
  - 每頁 10 筆（`limit=10`），一位藝人最多 4 次。
  - 截斷名單 12-24 重建後 1,806 位（涵蓋 2,703 張缺口卡），12-24 列到第 205 張卡；照每天約 90 次要好幾週。
- 再用剩下的額度：`node sp-search.mjs --budget=<600 減去上一步用掉的>`（**用 sp-albums 結尾印的 `calls N` 算**，不要用中途進度列印；12-24 照進度列印算成 508，當天合計約 607 次、超出約 7 次）；`sp-search-priority.json` 列的卡排最前（12-24 新增；《順流逆流》已接上，現列 28 張「收在別張裡」的卡）：先查有 UPC 的（`upc:` 命中即同一個發行），其餘文字搜尋；遇長 429（>120 秒）自己停。
- 之後 `node sp-apply.mjs w<N>`。1,901 張 UPC 約 4 天查完。
- `/v1/artists/{id}/albums` 被鎖到約 12-25 01:13 UTC；`/v1/albums?ids=` 回 403，不要用。
- 12-23 09:32 起，兩支腳本出手前都會先整批讀 KV（`kv-bulk.mjs`，不花 Spotify 額度），正式站已補上的卡跳過。
  - KV 有記錄沒連結的卡（正式站找過、沒找到，使用者看到灰的；09:32 時 1,496 張）排最前。
  - `sp-albums` 計算藝人排序時，這種卡算兩張。
  - 可以先用 `node sp-search.mjs --budget=0` 看待查數，這樣不會打 Spotify，也不會寫檔。

## 待辦（需要店主的）
- **sp-fix-dead（12-25 已跑完，下面是舊記錄）**：w1 的 167 條舊 Spotify ID 修正（換現行版 97、還原 2、刪新建鍵 7、轉連結保留 61）。含 KV 刪鍵，被自動模式擋下，要店主核可：
  `node sp-fix-dead.mjs sp-w1-zero-markets.json`（`--dry` 可先看；`sp-fix-dead-log.json` 記每個鍵的現值，可還原）。
- **Worker 部署**：dip-vinyl-worker PR #4～#6 已合併、還沒部署（#6＝Spotify 搜尋吃到 429 就記鎖、鎖住期間不再打）。本機 `npx wrangler deploy`。
- **Worker 覆核層的缺口（雲端不能部署 Worker）**：`/cover` 的 MusicBrainz 覆核拿卡片原名查 MB，CJK 藝人名對不到 MB 的羅馬字掛名就覆核不到，
  模糊命中的別張專輯（封面＋Spotify 連結）就這樣存進 KV。12-24 抓到秋吉敏子トリオ《Time Stream》一張，已用 `kv-fix.mjs` 修正（見 rulings）；
  要根治得在 Worker 覆核時也試 `data/artist-romanization.json` 的羅馬字。
- **YouTube 固定連結（album_overrides）有 5 張是錯的**（雲端寫不了 album_overrides）：審核退掉、照舊靜音，店主有空改掉或清空即可——
  Claudio Arrau《Beethoven: Piano Sonatas》（2020 Urania 六首選輯）、George Lewis（同名不同人）、Jean-Claude Vannier（2025 曼陀林新專輯）、
  Steve Lacy《Dreams》（套裝盒）、Zoot Sims《Zoot Sims in Paris》（無法確認）。之後各批審核退掉的固定連結也會列在 rulings.md。
- **Bola Sete《Ocean》（1975）的 KV 封面是別張**（12-24 曲名重查時發現，不急）：KV 的 CAA 封面取自 MB 發行《Ocean Memories》（1999，19 軌、含〈Dindi〉〈Rosa Morena〉），不是 1975 原盤。
  Spotify 連結已退件不寫；封面要換得先找到 1975 原盤的 CAA 或可靠封面，雲端可用 `kv-fix.mjs` 單卡改。

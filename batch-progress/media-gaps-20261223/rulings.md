# media-gaps-20261223：Spotify 灰鈕＋「沒試聽」全池補洞——規則與裁定

店主 12-23：「Spotify 還是有遺漏，比如伍佰的單程車票；有些試聽還是沒掛到、顯示沒試聽。盡你所能把所有缺失補齊。」

## 盤點（inventory.mjs，22,302 張）
- **Spotify**：KV 有連結 10,368；有鍵沒連結（nourl）1,719；**從沒查過（nokey）10,215**——缺口 11,934 張／7,731 位藝人。
- **試聽**：ready 16,895；缺口 5,320 ＝ 狀態檔 unavailable 3,702（含店主手動 disabled 40，不動）＋地圖 unavailable 900＋YouTube 固定 714（播放器一律靜音）＋地圖 review 3＋無資料 1。固定音檔 94 條、地圖 18,837 條試聽網址全數抽驗可播（HTTP 206）。

## 根因
- **伍佰《單程車票》**：nokey 卡要等前台第一次瀏覽才由 Worker 即時查 Spotify；當下 Spotify 搜尋 429 QUOTA_EXCEEDED（retry-after 2,282 秒），Worker 不存失敗結果 → 每次瀏覽都白打一次，按鈕一直灰。
- **Worker 修正（dip-vinyl-worker PR #6，已合併、待店主 `npx wrangler deploy`）**：第一次 429 就把解鎖時間寫進 KV `spotify-search-lock`，鎖住期間不打 Spotify；沒封面的失敗結果暫存 3 小時。
- **試聽**：狀態檔是上架當下的判定（Apple 查無就標 unavailable），之後 Apple 上架或地圖 10 月全池重建配上的，前台仍被狀態檔擋住；YouTube 固定卡依 07-23 店主決定靜音，但其中 312 張地圖早有覆核過的 Apple 試聽。

## Spotify 配額（裁定）
- 這組 client（「修正全通」環境）與 Worker 是同一個 app（店主：「一個帳號只能一組 client id」），**每日約千次、與正式站共用**（10-21 實測）。11 月慣例每日批次 395 次。
- 本日用到約 470 次即暫停，上限定 **600 次／日**，其餘留給正式站即時查。剩下的缺口靠免配額來源＋每日批次。
- `/v1/artists/{id}/albums` 打約 90 次就吃 24 小時鎖（retry-after 85,351）——本日不再碰。

## Spotify 比對規則（沿用 spotify-fill-20261106 的防錯表，再補）
- **UPC 查詢**：Spotify 的 `upc:` 欄位是 13 碼 EAN，Deezer 給 12 碼 UPC-A 時補前導 0（Daft Punk《Discovery》724384960650 查無、0724384960650 命中）。
- **中日韓卡**：依卡名語系送 Accept-Language；多一組「只用盤名」查詢（Spotify 常用羅馬拼音藝人名：伍佰 & China Blue → Wu Bai）。
- **藝人前綴關係**（Wu Bai ↔ Wu Bai & China Blue、Bob Seger ↔ Bob Seger & The Silver Bullet Band）：只在盤名**完全相同**且年份差 ≤1 時自動收；其餘近似交審核。
- 其餘沿用：藝人正規化後相同、盤名只收 exact／版本後綴、早於原盤 1 年以上不收、single（<4 軌）不收、台灣不可播不收、另一種作品（live／remix／EP…）不收。

## Spotify 免配額來源
| 來源 | 做法 |
|---|---|
| Wikidata | WDQS 依 Spotify ID 首字分段抓 P2205（39,240 筆），表演者∈藝人別名＋盤名 titleMatch → 專輯公開頁驗證 |
| 藝人公開頁 | 已知藝人 ID（KV 既有連結的專輯頁 `music:musician`）→ 藝人頁 initialState 的熱門／專輯／合輯／單曲＋專輯頁「更多專輯」 |
| ListenBrainz | labs `spotify-id-from-metadata`（藝人＋專輯＋曲名 → Spotify 單曲 ID；曲名取 Apple 試聽索引已覆核的試聽曲）→ 單曲公開頁 albumOfTrack → 專輯頁驗證；盤名對不上的多半是精選收錄，只有中日韓盤留作審核候選 |
| MusicBrainz | release url-rels（1 秒 1 次、共用 IP 常 503，太慢，暫停） |
| 已排除 | Odesli（401 PUBLIC_API_ACCESS_DEPRECATED）、QLever（共用 IP 額度用盡）、Last.fm（頁面無 Spotify 連結） |

## 試聽辨識（identify.mjs）
- 每張卡：Deezer 搜尋（欄位查詢／一般查詢／去版本後綴／別名／拉丁段／中日韓只用盤名）→ 候選前 4 → Deezer 專輯 UPC → iTunes `lookup?upc=` 依語系逐店面（ja：JP,TW,US；ko：KR,TW,US；zh：TW,HK,US；其餘 TW,US,GB,JP）→ 有試聽的曲目。後備 iTunes 搜尋。
- **auto**：Deezer 藝人完全相同＋盤名吻合，或 Apple 藝人完全相同＋盤名吻合；且非早於原盤、非單曲、店名無「另一種作品」字樣。其餘 review。
- Apple 台灣店面把西洋藝人在地化（尼諾・羅塔、巴布席格 銀彈合唱團、史萊德合唱團）——以前因此被標 unavailable；改用 UPC 綁定就不受名稱影響。
- 試聽曲照 11-05「最紅那首」規則（popular-preview.mjs：Deezer rank → Apple 星號 → 跳過前奏）。

## 審核（workflow：判定＋反方挑錯兩關）
- 判定代理 accept 且反方代理 refuted=false 才收；其餘一律不收。
- **第一波 228 張**：收 129、不收 99（反方推翻 7）。不收者多為同藝人別張（DJ Krush《Meiso》→《Jaku》、Quasimoto《The Unseen》→《Yessir, Whatever》、The KLF → 同名別團）。
- **出題前濾掉明顯配錯**：卡名與 Apple／Deezer 盤名都對不上、都是拉丁字、沒有共同詞（2 字以上，去冠詞）→ 不出題。自題專輯、符號盤名（Sigur Rós《( )》、Justice《†》）、Apple 盤名＝藝人名者不濾。用第一波裁定回測：濾掉 35 張、其中被收的 0 張。

## 播放器（dip-player.js）
- **YouTube 固定卡**：07-23 店主決定是因為 YouTube iframe 無法淡入淡出才靜音；本輪改成先查靜態 Apple 索引，有覆核過的試聽就播那條（Web Audio，可淡入淡出），沒有才照舊靜音、不做即時搜尋。對戰、Roguelike 頁同步放行（原本遇 YouTube 固定直接停）。
- 312 張 YouTube 固定卡的既有地圖條目、552 張「狀態檔 unavailable 但地圖已配上」的卡，都要**獨立再確認**才放行：本輪辨識 auto 選到同一個 collection，或地圖盤名與卡名完全相同且本輪辨識沒選到別張；其餘交審核，審核不收的地圖條目降為 review（runtime 不收）。

## 不做（記給店主）
- **Deezer 試聽**：Deezer 試聽網址帶約 15 分鐘就過期的簽章（hdnea exp），不能寫死在靜態索引；要用得另做 Worker 即時端點，且違反「只播 Apple」的現行決定，沒做。

## 寫入與驗證（12-23 02:00 前後）
- **KV 讀後寫延遲**：sp-apply w1 寫入 1,428 筆後立刻讀回，全數「沒寫到」；隔 90 秒重讀 1,428/1,428 到位。Cloudflare KV 寫入約 60 秒才全球可讀（讀回還會被邊緣快取 60 秒）。sp-apply 改成同時檢查 `unsuccessful_keys`，讀回驗證一律隔 90 秒以上。
- 舊值是「查無」快取（沒封面）的 8 筆，補上 Spotify 封面（`sp-before-w1-img.json` 有原值）。前台只有拿到封面才會把結果存本機。
- **審核收集器分錯種類**（已修）：同一張卡可能同時有試聽題與 Spotify 題，原本靠鍵去猜種類，把 12 筆試聽裁定記成 Spotify 裁定。`rv-collect.mjs` 改成一定要寫明 `pv|sp`，只收該種類批次出過的題。
- **pv-apply 重複處理**（已修）：本輪計畫剛寫進地圖的卡，又被「舊條目複查」迴圈當舊條目處理——計數灌水，YT 固定卡還會被誤扣。改成計畫寫過的卡不進複查迴圈。

## 試聽：再收緊
- **auto 也看風險旗標**（pv-risk.mjs）：辨識 auto 但店名只有版本後綴相符（沒有完全相同）、自題／短名且年份差 >2、1940 年前的卡、店名有另一種作品字樣、Apple 藝人是群星 → 不自動上，送審核。主線複查抓到的錯例：The Alarm《Declaration》→ 2014 重錄版、Ravel《Bolero》→ 2024 電影原聲、Bruno Walter 1936《大地之歌》→ 1960 另一場錄音、Philip Glass《Koyaanisqatsi》1998 重錄 → 2009 電影原錄音。`OTHER_WORK` 加上 re-recording。
- **YT 固定卡的舊配對先暫扣**：播放器已改成 YT 固定卡先播地圖條目，沒審過的條目不扣住就會直接上線。待審的 36 條改 status review＋`hold`（runtime 不收），審核 accept 還原、reject 照常降級。
- **舊條目「盤名完全相同」那條路加藝人複查**：Apple 藝人名要對得上卡片藝人（別名、拆開的合作名、去 The／Trio 的部分包含且較短者 ≥4 字），或文字系統不同（Apple 台灣店面把藝人譯成中文，無從比對）。合輯卡配到具名藝人、藝人欄空白的一律送審。抓到的例子：卡「AKA — Reflection」原本因 Nordton a.k.a Nomad 含 aka 被當成同一人。
- 新寫入的地圖條目補 `artistName`／`score`（嚴格自動 95、審核通過 88）／`previewTrackCount`，對齊既有欄位。註：`scripts/verify-apple-audio-map.mjs` 在本輪動手前就不過（12,119 條 matched 沒 score、2,648 條非 TW／US 店面，都是 10 月以後的產線寫的），不是本輪造成。
- 50 張舊條目缺 Apple 正式專輯網址，跑 `scripts/fetch-apple-album-urls.mjs` 補齊。

## Spotify：再補來源
- **Wikidata 藝人 ID**（sp-wd-artists.mjs）：還沒有 Spotify 藝人 ID 的 5,610 位缺口藝人 → wbsearchentities → 實體的 P1902，標籤／別名要對得上卡片藝人 → 交給 sp-crawl 抓藝人公開頁比盤名（同名異人靠盤名＋專輯頁驗證擋）。前 100 位命中約五成。
- **ListenBrainz 偶發整段掛掉**（12-23 02:00 掛數分鐘，第一輪在 1,100 張處停下）：sp-lb 改成等 1–6 分鐘重試，仍失敗就跳過該批（下次續跑補）。第二輪在 identify-spotify 跑完後開跑（多了 Deezer 曲名來源）。
- **identify 省 iTunes 次數**：iTunes 後備搜尋已有候選時，review 級的命中不再逐張查曲目（實測每張卡平均 7 次 iTunes、403 約一成，Apple 公開上限約每分鐘 20 次）。

## Spotify 舊 ID（可播市場 0）——12-23 審核抓到
- 第一波審核的反方代理推翻 45 筆，多數理由是「這個 ID 可播市場是 0」。實測：專輯頁 `availableMarkets` 是空的，多半是被取代的舊 ID（Wikidata、ListenBrainz 最常給），曲目通常會「轉連結」到現行版而照常能播（例：Sam Cooke《Night Beat》），但也有整張死掉的（Godspeed You! Black Emperor 三張、Henry Cow《Legend》、Ana Moura、Mono《Under the Pipal Tree》）。
- 原規則只擋「台灣不可播＝false」，空清單（null）放行 → 已寫入的 w1 有 167 條是舊 ID：轉連結可播 157、部分可播 4、死連結 6。
- **新規則**（sp-live.mjs，sp-apply 已接上）：舊 ID 一律先到同藝人公開頁＋專輯頁「更多專輯」找**同名（exact）、台灣可播**的現行版換掉；找不到時，曲目在本機市場 ≥80% 可播才沿用舊 ID（轉連結），否則不寫。審核只因舊 ID 退回、但身分沒問題的 54 筆，同樣找現行版。
- **w1 修正（sp-fix-dead.mjs）**：換成現行版 97、還原寫入前的值 2、刪除新建的鍵 7（死連結，之後由 Worker 即時查）、轉連結保留 61。**這一步執行時被 Claude Code 自動模式的安全判定擋下（含 KV 刪鍵），待店主核可後再跑**；`sp-fix-dead-log.json` 已記下每個鍵的現值，可還原。
- 審核規則同步更新：「台灣可播 null」只判專輯身分，不因空市場清單退回（管線會自動換現行版）。

## 第二波（w2）
- 計畫 1,117、寫入 1,112（5 筆期間已被正式站補上）、讀回 1,112/1,112。其中換成現行版 50、轉連結沿用 11；高風險送審 103；舊 ID 且死掉而不寫 27。伍佰《單程車票》《讓水倒流》都在這一波（審核：Wu Bai＝伍佰 & China Blue）。
- 抽查 45 筆自動命中全對；非 exact 的條目逐筆確認都有審核 accept（或審核只因舊 ID 退回、且現行版與審過的盤名完全相同）。

## 古典錄音（12-23 主線複查，試聽與 Spotify 都適用）
- **抓到的問題**：古典卡的盤名幾乎都是「作曲家: 曲名」，同一位演奏家／指揮常錄同一曲目好幾次，自動比對只看藝人＋盤名，配到別次錄音：
  Gilels《Brahms: Piano Concerto no. 2》（卡＝1972 Jochum／柏林愛樂 DG）→ 拿坡里 Scaglia 現場版；Karajan《Puccini: La Bohème》→ 另一場；
  I Musici《四季》有 1955／1959／1969／1982／1988／1995 六次錄音；Schwarzkopf《Wolf: Lieder》→ 三位歌手混收的合輯。
- **規則**（pv-risk.mjs `isClassical`：seed 類型含 classical 的 1,730 張）：
  - 試聽：古典卡的自動命中一律不上，要審核 accept；而且只認 **v4 規則**（rv-collect `--rules=v4`，提示要求核對樂團／指揮／獨奏者／年份／曲目搭配）的 accept。
    v4 以前的 205 筆古典 accept（含 70 筆舊條目覆核）全部重審（rv-classical-recheck.mjs → pv-045～050）。
  - 舊條目（狀態檔過期 B、YT 固定卡 C）的「盤名完全相同」「本輪辨識選到同一張」兩條捷徑，對古典卡不算數。
  - **收回機制**（pv-apply）：本輪寫進地圖、但目前裁定不是 accept 的條目（古典自動命中、或審核通過後被重審推翻）還原成分岔點（`git merge-base HEAD origin/main`）的值；
    狀態檔改成每次都從分岔點重建（起點 unavailable 行 − 這次判定可放行的卡），收回的卡自動恢復原本那行。這輪收回 84 筆（81 筆等 v4 重審、3 筆古典自動）。
  - Spotify：古典卡的候選（含已寫進 KV 的 90 筆自動命中、11 筆舊規則審過的）一律出 `retro:<key>` 題，用 sp3 規則（演奏者卡要是那一次錄音；作曲家卡才接受任一正常完整錄音）。
    還沒寫的要 retro accept 才寫；已寫的被 reject 就還原寫入前的值。
- **審核打架的裁定**：Komeda《Knife in the Water》辨識審核 accept、舊條目覆核 reject（理由是「版本不明」），同一個 collection。
  採 accept：1962 年電影配樂只有一份原始錄音，5 軌／10 軌／18 軌各版都出自同一批，試聽曲就是那份錄音（pv-apply `ACCEPT_OVERRIDE`）。

## 第三～五波（Spotify）
- w3：計畫 783、寫入 777；w4：522 → 510；w5：114 → 101。都在寫入 ≥60 秒後整批讀回，全數到位。累計寫入 3,928 張。
- w3、w4 各抽 40／45 筆自動命中，全部同一張（多為 ListenBrainz 精確命中，少數是重發年份）。
- w5 起：古典候選改走 retro 題（36 筆待審），高風險 29 筆送審。

## 試聽：截至 03:45 UTC 的數字（工作區，尚未上線）
- 狀態檔「沒試聽」：3,866 行 → 3,153 行（拿掉 713 行＝712 張，逐張確認都有 matched 地圖條目）。
- 地圖 matched：18,837 → 19,493（本輪條目 764）；YT 固定卡改播 Apple 試聽 263 張（main 上這類卡全部靜音），另 94 條暫扣待審。
- 地圖原本標 unavailable、狀態檔沒列的卡（前台會即時搜尋）新配到 467 張。

## identify：iTunes 403 全體冷卻
- 重啟後 iTunes 403 一度三成：一次 403 是整個 IP 被擋約一分鐘，各請求各自退避只會一直撞牆。改成任一請求吃到 403 就全體暫停 45 秒；之後 403 降到 3% 以下，速度約每分鐘 20 張。

## 第六～七波（Spotify，12-23 03:40–04:05 UTC）
- w6：計畫 196、寫入 183（藝人頁 184 筆為主）；w7：265 → 251（藝人頁 147、ListenBrainz 66、審核通過 47）。都在 ≥60 秒後整批讀回，全數到位。累計 4,362 張。
- w6 抽 40、w7 抽 45：全部同一張；非精確命中都有 accept（w7 唯一看起來沒 verdict 的 Mark Korven《The Lighthouse》是古典類，accept 記在 `retro:` 題）。
- **第四輪藝人頁**（sp-crawl4）：已寫進 KV 的連結反推藝人 ID（專輯頁上名字對得上卡片藝人的），4,076 位藝人、316 張待查、命中 142。
- **ListenBrainz 第三輪**（sp-lb3）：辨識 review 級的候選也借曲名（只借曲名，不借盤名與藝人別名——候選可能是別張，找到的 Spotify 專輯仍要對得上卡片自己的盤名與藝人）。911 張、命中 31。
- **MusicBrainz 曲名**（sp-mbtracks.mjs）：Deezer／Apple 都查無的卡，已上線連結裡有 378 張屬於這類（Spotify 有、它們沒有），值得補曲名再丟 ListenBrainz。
  這台出口打 MB 約六成回 503（server busy，疑為共用出口 IP）：改成每張只打一次「錄音搜尋」（release＋artist）、固定 2 秒重試，約每張 10 秒、2,535 張約 7 小時。
  不在 UA 放聯絡方式（店主資料不外送），因此限流較兇是預期中的。

## 古典 retro 審核的結果與處置
- sp-021～023（已上線古典連結補審 90）：通過 83；sp-025～026（古典新候選 47）：通過 44。
- 已上線而被 reject 的 7 張，主線逐張以**上架時 UPC-first 釘選的 Apple 版**（發行日、曲目數、曲名順序）去比 Spotify 藝人頁上的同曲錄音（`sp-classical-manual.json`、`sp-classical-fix.mjs`，log 有 before 可還原）：
  - 換成正確那一版（4）：Celibidache《Bruckner 8》→ 2024 慕尼黑愛樂自家發行（2024-08-30、4 軌、1890 版，與 Apple 釘選同日同軌數）；
    del Monaco《Otello》→ 1961 Karajan／維也納愛樂 Decca（1961-01-01、曲名逐軌對上）；Stockhausen《Stimmung》→ 1987 Hyperion Singcircle 版（1987-03-01，曲名標 Singcircle Version）；
    Tudor《Rainforest》→ 同一張 Mode 1998 的現行 ID（審核 unsure 只因卡片年份寫 1981；上架時 UPC-first 釘的就是這張，照釘選先例收）。
  - 拿掉 spotifyUrl、保留鍵與封面（3）：Krása《Brundibár》（卡片是 Joža Karas 1993 捷克文版，Spotify 只有別的錄音）、Stockhausen《Mantra》（Spotify 只有 2021 別的二重奏）、
    Preisner《藍》（Spotify 只有三部曲合輯）。**不刪鍵**：沒鍵時正式站第一次被看到就會現場搜尋，多半又配回同一張錯的。
- 還沒上線而被 reject 的（冨田勲《The Planets》→ 2011 重錄 Ultimate Edition、Ravel《Bolero》→ 2025 電影原聲、Rózsa《Ben-Hur》→ 88 軌擴充版）：維持灰色。
  冨田勲 1976 原版不在 Spotify（藝人頁只有 2011 重錄與精選）。
- 非古典：F.U.S.E.《Dimension Intrusion》審核指出 25 週年版改了曲目，另有 30 週年版逐軌相符；主線讀專輯頁確認 13 軌與 1993 原版完全同序 → 下一波手動收。

## 試聽：v4 審核收回（12-23 04:05 UTC）
- pv-034～044（v4，401 題）：通過 255；pv-045～050（v4 以前的古典 accept 重審，205 題）：通過 202（3 筆被推翻，維持收回）。
- 套用後：地圖 matched 19,493 → 19,746（本輪條目 764 → 954），暫扣 94 → 0（放行 69、降級 31），「沒試聽」3,153 → 3,045 行（分岔點 3,865 張，拿掉 820 張，逐張都有 matched 條目；沒有新增的沒試聽行）。
- 抽查 50 筆新條目（古典 25、其他 25）：都是同一張或同一錄音的再發／擴充版，試聽曲是卡片那張的曲目。
- 一致性檢查寫成 `pv-check.mjs`（runtime＝map matched、古典都有 v4 accept、review-accepted 都有 accept、拿掉的行都有 matched、沒有新增沒試聽行、隨機 40 個網址 HEAD）：全過，HEAD 40/40。

## 手動收的非古典連結（sp-manual*.json，log 有 before）
- F.U.S.E.《Dimension Intrusion》→ 30 週年版（13 軌與 1993 原版同序）。
- 審過的舊 ID 可播市場空白、現行版只差版本後綴（sp-apply 列為 relive-edition 不自動換）：U2《War》→ War (Remastered)（10 軌＝原版）；
  CCR 同名專輯 → Expanded Edition（原 8 軌＋4 首附加曲，原版已無現行 ID）；Wink《Especially For You》→ Original Remastered 2018（10 軌同序）。三筆皆讀回確認。
- 其餘 18 筆「審過的舊 ID 可播市場空白、找不到現行版」（Queen《A Kind of Magic》、Metallica 黑專輯、Iron Maiden 等）：多半是藝人頁被截斷（只列最新 8 張）才找不到，
  明天用 API 列藝人目錄（sp-albums）就會進候選。

## 第八波＋ListenBrainz 第四輪（12-23 04:20 UTC）
- w8：計畫 33、寫入 19（另 14 張 KV 已有同一張的連結——正式站使用者瀏覽時 worker 現場搜尋補上，與我們的候選一致，0 張衝突），讀回 19/19。
- 每波都有一批「計畫了但 KV 已有連結」的卡（盤點快照之後被正式站補上），寫入時跳過、不覆蓋；w8 逐張比對 KV 現值與候選，ID 全同。
- sp-lb4（MusicBrainz 曲名＋辨識 review 級曲名，327 張）：ListenBrainz 對到 Spotify 曲目 63 張，但**命中 0**——對到的都是精選／合輯（Delta 5 → Singles and Sessions、Vaselines → Enter The Vaselines），
  原專輯本身不在 Spotify。這類卡是真的沒有，驗證層照規則擋掉（title-other 98、近似 1）。sp-mbtracks 繼續背景跑（免費），但預期產出低。
- Spotify 審核 sp-029～030（31 題）：通過 19；退回的包括 4 筆候選欄位殘缺、盤名完全不同的（E SENS《저금통》→ THE STRANGER 等），審核把關有效。

## 已上線試聽抽查（pv-060～062，120 張，v4）與修正（12-23 04:45 UTC）
- 通過 117／120。退回 3 張都是真問題，主線逐張查 Apple 後改正（`pv-audit-fix.mjs` ＋ `pv-audit-fix.json`，log 有 before 可還原；地圖條目 note＝`audit-fix`）：
  - A.R. Rahman《Roja》：原配到馬拉雅拉姆語配音版（586988586）。卡片簡介寫明 1992 坦米爾語原聲、點名〈Chinna Chinna Aasai〉→ 改 6811092315（℗1992 Pyramid Audio）〈Chinna Chinna Asai〉。
  - The Rolling Stones《Aftermath》：原配美版、試聽〈Paint It, Black〉英版沒有。簡介寫英國榜 8 週冠軍、同時點名兩版各自獨有的歌 → 改 1966-04-15 英國原版 1440769047，試聽選兩版都有、簡介也點名的〈Under My Thumb〉。
  - The Damned《Anything》：專輯對，但試聽〈Eloise (Extravagant Mix)〉是加收曲 → 同一個 collection 改播原盤第 2 軌單曲〈Alone Again Or〉。
- 抽查錯誤率 2.5%，類型集中在「版本」與「加收曲」→ 另開全面的試聽曲稽核（下一段）。

## 試聽套用流程的三個漏洞（12-23 04:50 UTC 發現、修正）
新一批審核（pv-051～059，343 題通過 153）套用時發現：
1. **重跑時誤降級本輪條目**：B/C 迴圈（舊條目覆核）沒有排除本輪自己寫的條目；前次寫入的條目重跑時被當成「已 matched」跳過、不在 fromPlan，
   B/C 迴圈再拿「舊條目覆核」的 reject 去降級它。誤降 Komeda《Knife in the Water》（主線 ACCEPT_OVERRIDE）、Harnoncourt《Beethoven: The Symphonies》、
   Scott Ross《D. Scarlatti: Sonatas》三張 → 已從 `pv-demoted-run-0450.json` 的 before 還原；B/C 迴圈改成跳過 source＝media-gaps-20261223 的條目。
   - Harnoncourt：卡片簡介明寫「盤名叫《The Symphonies》，其實只有第四、五號」（2016 Sony、Concentus Musicus Wien）＝Apple 1077755890，舊條目覆核的 reject（以為是全集）是錯的。
   - Scott Ross：卡片簡介是 Erato 555 首全集（1984–85 錄、1988 發行）＝Apple 1481861728（全集第 1 冊，℗1988 Erato），比照拆冊先例。
2. **舊條目擋住正確候選**：起點就有的錯條目（Mr. Bungle 的 3 張套裝盒、Električni Orgazam 的 2005 重編版）還是 matched 時，本輪正確候選
   （Mr. Bungle 1991 原專輯 217612520、Električni Orgazam Remaster 2021 1548926506）被當成 already-matched 跳過，同一輪 B/C 迴圈再把舊條目降級 → 兩頭落空。
   改成：舊條目覆核 reject、本輪候選是別的 collection → 直接換成本輪候選。
3. **古典卡審核通過也被擋**：計畫迴圈的古典閘門只認 `how==='review-accepted'`，辨識 auto 又經 v4 審核 accept 的（古典重審 pv-045～050）全被擋，66 張。
   改成 accepted()（v4）也放行、標 review-accepted。另 `pv-plan` 的 box-untouched（套裝盒沒熱度就不挑歌）對審核 accept 的卡（卡本身就是歌劇全曲／全集）
   改取第一首 ≥90 秒正曲（box-first-real，10 張：Semiramide 序曲、Ring 萊茵黃金前奏、Webern Op.1、Goldberg Aria…）。
- 結果：地圖 matched 19,746 → 19,887；狀態檔 unavailable 3,045 → 2,902（起點 3,865）；pv-check 全過、HEAD 40/40。
- 仍擋著的 2 張（Coloured Balls《Ball Power》、Desmond Dekker《This Is Desmond Dekker》）：專輯對，但自動挑歌又挑到加收曲 → 交給試聽曲稽核處理（限原盤曲目）。

## Spotify 已上線連結抽查（sp-031～035，200 張，sp3）（12-23 05:00 UTC）
- 通過 196／200（judge 197、反方推翻 1）。主線處置（`sp-audit-fix.json`，sp-classical-fix.mjs 的 unlink 加了 fix 標記與封面覆寫）：
  - Orhan Gencebay《Batsın Bu Dünya》（1976）：Spotify 2025 Remastered 10 首只有 2 首與 1976 Kervan 原盤（MB 5d78d1d1）重疊，同名不同選曲 → 撤連結。
    KV 原本無鍵、封面是 w2 順手寫的 Spotify 圖 → 改成封面登記冊（edition-20261114，reviewed ok）的 1976 原版 Discogs 圖。
  - Big Bill Broonzy《Sings Country Blues》（1957 Folkways）：連到的是另一張 8 首《Big Bill Broonzy Sings》（1956）→ 撤連結（封面原本就是 CAA 正確版，保留）。明天 API 搜尋重找。
  - 左小祖咒《你知道東方在哪一邊》：原版雙 CD 18 首，Spotify 拆成上集／下集，連的是上集 → **保留**（同一張、發行商拆兩半，上集是最好的入口）。
  - Silicon Scally《Crushed》：Spotify 只有 20/20 Vision 2021 年 6 首版（同錄音、卡片 2020 自發 15 首）→ **保留**（同名同錄音的正式廠牌版，比灰按鈕好）。
- 抽查錯誤率 1%（2／200）。KV 讀回 2/2。
- 封面順帶確認：前台 `resolveCardAssets` 是 `card_catalog.coverUrl || KV imageUrl`，店家校正過的封面優先，Spotify 連結換了不會改到卡面。

## 試聽曲稽核：試聽曲是不是原盤的歌（12-23 04:55 UTC 起）
- 起因：擴充版 collection 尾端的加收曲（單曲、session、demo）常在 Deezer 熱度勝出。抽查與上面兩張都是這型；Siouxsie《The Scream (Deluxe)》播的是〈Hong Kong Garden (John Peel Session)〉。
- 範圍：本分支讓它上線的試聽 1,881 張（本輪寫的 1,064＋狀態檔過期放行 537＋YT 固定卡改播地圖 280）。
- 機器層 `pv-trackcheck.mjs`：Deezer 找同名最短版本，Apple 前 S 首與它逐首同名（≥75%）→ 原盤範圍確定，試聽在範圍內＝in-original，不在＝replace（範圍內熱度最高）。
- 判不出來（Deezer 沒有更短版本／找不到／曲序對不上）又有風險旗標（ed／var／late／rm-late）的 → `rv-trackitems.py` 出題 → workflow `media-gaps-track-audit.js`（judge＋反方，回 ok／replace＋位置／unsure）。

### 試聽曲稽核結果（12-23 05:35 UTC）
- 機器層 1,881 張：in-original 71、replace 4、no-shorter 1,039、no-deezer 718、order-mismatch 46、no-apple 3。送審 354 題（tk-001～010）。
- 審核（judge＋反方）：ok 320、replace 26、unsure 2、反方不同意 6。**換曲 26 張**全部照審核（`pv-track-fix.json`，note＝track-audit），例：
  Siouxsie〈Hong Kong Garden (John Peel Session)〉→〈Jigsaw Feeling〉、ABBA〈Gimme! Gimme! Gimme!〉→〈Chiquitita〉、Blondie〈Call Me〉→〈The Tide Is High〉、
  Dinosaur Jr.〈Just Like Heaven〉→〈Little Fury Things〉、Miles Davis〈Yesternow (take 16)〉→ 專輯版〈Right Off〉、Sinatra〈Lush Life (Session Takes)〉→〈One for My Baby〉。
- 爭議／不確定 8 張，主線逐張查（`pv-track-manual.json`）：
  - Dexter Gordon《Cry Me a River》：舊條目是同名 1945–55 公版合輯（33 軌），靠盤名完全相同捷徑放行 → 換 161505959（1962-11-28 Montmartre，℗1990 SteepleChase，卡片簡介的 Radioland Vol. 1）〈Cry Me a River〉。
  - Louis Armstrong《Hot Five & Hot Seven Vol. 1》：自動比對配到 Vol. 3 → 換 293785408（Vol. 1，US 店面）〈Heebie Jeebies〉。全部上線條目掃過卷號不符，只有這張。
  - Flatt & Scruggs《At Carnegie Hall!》：MB 原 LP（CL 2045，13 首）沒有〈Reuben〉→〈Salty Dog Blues〉。
  - Selda Bağcan《Yuh Yuh》：〈Dostum Dostum〉無法確認在原盤 → 同名曲。
  - Pekka Streng《Magneettimiehen kuolema》：加收的〈Makea Sandra〉另一版 → 取反方的〈Sisältäni portin löysin〉（原盤、最知名）。
  - Kenny Dorham《Cafe Bohemia》：反方查到原盤 6 首含 Set 1〈Autumn in New York〉、全集只有這一版 → 保留。
  - Delroy Wilson《Worth Your Weight in Gold》：〈Is It Because I'm Black〉是原盤曲，只是版長不同（原盤 7:08 延長版、這裡 5:25）→ 保留（同一首同一錄音，30 秒片段聽不出差別）。
  - **Earl Hooker《Sweet Black Angel》**：舊條目是 ℗2017 AP Digital 同名早期單曲合輯（17 軌），辨識的嚴格搜尋也選到同一張（identify-agrees 放行）。Apple TW／US／GB 都沒有 1969 Blue Thumb 原盤 → **撤下**（地圖 status review、pv-verdicts 本鍵與 stale: 都記 main reject，log `pv-retract-manual-log.json`）。
- 修正後又發現一個收回迴圈的漏洞：主線修正把舊條目改成本輪來源後，古典判定（John Zorn 被當古典）會因辨識 accept 不存在而收回、還原成舊條目，
  B 迴圈再用舊條目覆核 accept 放回加收曲試聽。→ 收回迴圈跳過 note＝audit-fix／track-audit（主線查證過的）。
- 結果：地圖 matched 19,888；狀態檔 unavailable 2,902（Earl Hooker 那行恢復）；pv-check 全過。

## 全面身分稽核（12-23 05:30 UTC 起）
- Earl Hooker 證明「辨識也選到同一張」不等於對：辨識的嚴格搜尋只看盤名＋藝人，同名合輯兩邊都會選中。抽查（120 張錯 3）以外、沒有人審過身分的已上線試聽全部出題：
  - 盤名完全相同捷徑放行的 110 張（pv-063～065，`rv-audit-exact.py`）。
  - 本輪自動寫入、沒被抽到的 429 張＋舊條目 identify-agrees 放行的 492 張（pv-066～089，`rv-audit-all.py`，附 Apple 發行日與版權行）。

## 捷徑放行稽核結果（pv-063～065，110 張，v4）（12-23 約 05:50 UTC）
- 接受 102、不接受 8（7%，比自動條目抽查的 2.5% 高——盤名完全相同的捷徑最容易撞到同名廉價合輯與重錄版）。
- 撤下 7（`pv-retract.py pv-retract-exact.json`：地圖降回 review、pv-verdicts 本鍵與 stale: 記主線 reject，log `pv-retract-manual-log.json`）：
  Bukka White《Mississippi Blues》（℗2011 Kings Road 24 軌廉價合輯）、Fats Waller《The Joint Is Jumpin'》（℗2006 Horgi 雜牌合輯）、
  Mildred Bailey《The Rockin' Chair Lady》（Record Vault 8 軌版；卡片是 2019 雙碟結集）、Gombloh《Kebyar Kebyar》（1984 版、掛名多一人、無法排除重錄）、
  Nadja《Bliss Torn From Emptiness》（2008 重錄）、Don Carlos & Gold《Never Run Away》（混入他人曲目）、濱瀬元彦《Reminiscence》（2018 重錄）。
  每張都在 Apple 搜過正確版本：都沒有（Mildred Bailey 另一張 1994 Decca 同名結集也不是同一張）。
- 改曲 1（`pv-audit-fix2.json`）：Bootsy's Rubber Band《Player of the Year》——Apple 1067445623 是 Rhino 五張套裝，第 3 碟就是本專輯 → 留這張、改播〈Bootzilla〉。

## 辨識跑完後的補套用（12-23 約 05:52 UTC）
- 試聽辨識 3,514 張全部跑完（auto 646、review 1,186）。上次 pv-plan 之後才寫進來的 auto 列有 55 張 → 重跑 pv-plan／pv-apply：「沒試聽」2,902 → 2,847。
  這 55 張同樣是沒人審過身分就上線的自動條目，排進下一輪全面身分稽核。
- 新的 review 列 353 張＋覆核 3 張 → pv-090～099（v4 審核中）。

## Spotify 第九波（12-23 約 05:48 UTC）
- sp-lb 第五輪（辨識跑完後的曲名）：lb-mapped 158、命中 27。sp-036（6 題 sp3）接受 1。
- w9 計畫 31：KV 已有同一個 ID 14（正式環境已補上）、寫入 17，90 秒後讀回 17/17。本輪累計 4,398。

## 試聽第三條路：Apple 藝人目錄比對（12-23 約 05:53 UTC 起）
- 「沒試聽」裡 1,651 張在 identify 的兩條路（Deezer UPC → Apple、iTunes「藝人＋盤名」搜尋）都沒有候選。抽查發現盤名帶副標的會漏：
  Parliament《Gloryhallastoopid (or, Pin the Tail on the Funky)》在 Apple 叫《Gloryhallastoopid》，搜尋長字串找不到。
- `identify-artist.mjs`：Apple 藝人搜尋 → 該藝人全部專輯（最多 200）→ 盤名比對（exact／edition，再放寬到「括號副標拿掉後相同」與「≥8 字的開頭相同」，
  放寬級別遇到 remix／live 等字樣或泛稱盤名不收）→ 曲目與試聽。對象：沒試聽、且 identify 沒有可用候選（none、審核 reject、明顯別張）的 2,327 張／1,831 位藝人。
- **找到的一律進審核**（Earl Hooker 的教訓），題目附 Apple 發行日與版權行。跑完 `--merge` 追加到 identify.jsonl → rv-items pv → v4 審核 → pv-plan／pv-apply。

## 斜線卡的鍵錯位（12-23 約 06:00 UTC 發現、修正）
- 前台、狀態檔、album_overrides 的鍵是 `cardIdOf`（斜線換連字號；Firestore 文件 ID 不能有斜線），inventory.mjs 卻用「artist|album」原樣小寫查。
  盤名或藝人含斜線的 320 張卡讀不到自己的狀態行與固定試聽：被標成 ready／map-*，pv-apply 的 B／C 迴圈不看、identify 也只跑了 Spotify 那半。
- 後果：AC/DC《Dirty Deeds Done Dirt Cheap》、Tony Bennett & Bill Evans、Oliver Nelson《Afro/American Sketches》、Keith Jarrett《Bremen/Lausanne》等
  地圖早有配對、前台卻一直「沒試聽」；5 張 YT 固定卡（Lipatti、Francescatti、Kopatchinskaja 等古典）的舊地圖條目會在新播放器下未經覆核直接播。
- 修正：`inv-slash-fix.mjs` 用起點檔案＋正確鍵重算這 320 張的 preview 欄位（改動 143：→status-unavail 120、→pinned-yt 23），inventory.mjs 改用 cardIdOf；
  identify 加 `--redo=<鍵清單>` 把只跑過 Spotify 半邊的 7 張重跑試聽。
- 結果：辨識同意放行 4 張（AC/DC、Tony Bennett & Bill Evans、Oliver Nelson、Roscoe Mitchell）；其餘 7 張出覆核題（pv-102），4 張 YT 固定卡的舊條目先暫扣。

## 辨識 review 列審核（pv-090～099，355 題，v4）（12-23 約 06:03 UTC）
- 接受 75（反方推翻 4）。重跑 pv-plan／pv-apply：「沒試聽」2,851 → 2,792；地圖 matched 19,990；pv-check 全過（held 4＝上面的 YT 固定卡）。

## 全面身分稽核（一）pv-066～077（480 張，v4）（12-23 約 06:10 UTC）
- 接受 471、不接受 9（1.9%）。主線逐張查：
  - **改曲 2**（`pv-audit-fix3.json`）：T. Rex《T·Rex》2014 豪華版前 15 首＝原盤，試聽〈Ride a White Swan〉是加收單曲 → 原盤熱度最高的〈Jewel〉（Deezer rank 96,897）；
    Auto-Mod《Requiem》Apple 12 軌＝1991 再版（MB 63e71825），試聽〈Messina〉是加收 → 原版就有的同名曲。
  - **撤下 2**（`pv-retract-audit.json`）：Julio Sosa《El varón del tango》（℗2016 同名精選，不是 1994 El Bandoneón 版；Sosa 有 RCA／Columbia 兩期錄音，重疊曲是否同一次錄音無法確認）、
    The Three Sounds《The 3 Sounds》（內容是 1958 首張，不是 1971 BST 84378；Apple 沒有 1971 那張）。
  - **主線保留 5**（pv-verdicts 的 audit: 鍵改記主線 accept、保留原裁定在 was）：Siouxsie《The Scream》與 Miles Davis《Jack Johnson》（身分對、被挑的試聽曲已由試聽曲稽核改掉）、
    Toots《Funky Kingston》與 Franco《Mario》（Apple 是重編版／合輯，但試聽的同名曲就是原版那一份錄音）、
    劉文正《三月裡的小雨》（2026 重製版各曲標 feat. 東尼大樂隊＝原錄音伴奏樂隊，是原錄音重新母帶，不是重唱）。
- 判準（新增）：**Apple 那張與卡片不是同一張、但試聽曲本身就是卡片原盤那一份錄音** → 保留（試聽是對的）；試聽曲不在原盤 → 改原盤曲；換不到才撤。
- 套用後：「沒試聽」2,794；地圖 matched 19,988；pv-check 全過。

## 全面身分稽核（二）pv-078～089（441 張，v4）＋套裝口徑修正（12-23 約 06:23 UTC）
- 接受 421、不接受 20（4.5%）。主線查證時翻到既有口徑：**第 129 條「二合一套裝一律不釘」、EXPANSION-PLAN-c52plus「二合一／三合一套裝身分不釘、封面不用、試聽不採，三層口徑一致」**
  （c86 補充：禁的是「把兩張專輯併成一片」；單一專輯的雙 LP 不在此限）。c70 也已依此剔除 Asylum《Crystal Days》48 軌那筆。
  → 06:10 那段「Apple 不是同一張、但試聽曲是原版錄音就保留」的判準**收回**，改成：
  **Apple 那張必須是同一張專輯的某個版本（再版、豪華版、加收曲、地區版、同場次全集）；二合一／多張套裝、合輯、重錄一律不採**——能找到單張原版就改指，找不到才撤。
- **改指單張原版 5**（`pv-audit-fix4.json`）：Bootsy《Player of the Year》（Rhino 五合一 → 287826273）、Miles Davis《A Tribute to Jack Johnson》（5CD 場次全集 → 394930066）、
  Asylum《Crystal Days》（48 軌 → 1987 原版 379571701）、Toots《Funky Kingston》（1975 美國重編版 → 1973 原版曲目的 1443788863）、
  Gene Ammons & Sonny Stitt《Boss Tenors》（Stardust 公版合輯 → Verve 原版 1444222412）。**改曲 1**：Murple（加收曲 → 組曲 Pt. 1）。
- **撤下 16**（`pv-retract-audit2.json`）：套裝／二合一 4（Abbey Lincoln、León Gieco、Red Clay Ramblers、Nocturnal Emissions）、合輯 5（MJQ《Django》、Trouble Funk、Franco《Mario》、
  Jah Stitch、Atahualpa Yupanqui）、重錄／改編 3（Chrisye、Keenan Nasution、Selda Bağcan 同名重編數位版）、先例已判不是這張 3（Mystic Eyes c85、Bridget St John c117、John Lewis & Hank Jones c194）、
  John Zorn《Cobra》（另一場演出）。06:10 主線保留的 Franco 一併改撤。
- **主線保留 4**：Siouxsie、劉文正（同一張的版本）、Clifford Brown & Max Roach《At Basin Street》（公版重發 7 首只換 1 首）、Silicon Scally《Crushed》（與 Spotify 層同口徑）。
- 全池再掃一次本分支放行條目的盤名（「/」「+」「Plus」「Complete … Sessions」「Box Set」等）：21 筆全是同一張的版本或雙語盤名；
  Gerry Mulligan《Meets Ben Webster》留 Verve 官方場次全集（美國店面只上架這個版本，台灣那幾筆 6 軌多為公版重發）。
- pv-102（斜線卡 7 張覆核）全數接受。套用後：「沒試聽」2,806；地圖 matched 19,976；暫扣 0；pv-check 全過。

## 全面身分稽核（三）pv-100～101＋覆核 pv-102／sp-037（12-23 約 06:37 UTC）
- pv-100～101（辨識跑完後新進的 56 張自動條目）：接受 55；**Extreme Noise Terror《A Holocaust in Your Head》反方推翻 → 撤**
  （`pv-retract-audit3.json`）：Apple 是 2011 Candlelight 21 軌；MusicBrainz 把 1991 日版／1999／2011 版另立 release group，
  與 1989 原版 13 軌分開——少〈Statement〉、多〈Fucked Up System〉〈No Threat〉、曲序不同，是重錄版。
- pv-102（斜線卡 7 張覆核）全數接受；sp-037（Nino Rota《8½》古典規則補審）接受、連結保留。
- **全面身分稽核收齊**：1,031＋56＝1,087 張全部審過。套用後「沒試聽」2,807、地圖 matched 19,975，`pv-check` 全過。

## 試聽第四條路（Wikidata）＋候選換張的兩個流程漏洞＋藝人目錄第二輪（12-23 約 06:51 UTC）
- **Wikidata P2281**（`wd-fetch.py` → `identify-wd.mjs`）：整批抓 42,537 筆帶 Spotify／Apple Music ID 的專輯條目（Apple 13,223）。
  缺口 2,966 張只命中 7 張、Apple 查得到 3 張（笠井紀美子《Butterfly》、Καλδάρας《Μικρά Ασία》、山岡晃《Silent Hill》1999 原聲）——
  GY!BE 三張的 ID 已失效（Apple 根本沒上架）。結論：缺口卡多半是 Apple 本來就沒有的盤，Wikidata 只能補零星。
  Spotify 那半邊（P2205）上午已跑過（`sp-wd.mjs`），不重做。
- **漏洞一：裁定只按卡片記、不記 collectionId**（`pv-verdicts.json`）。卡片審過別張被 reject，新路徑找到的另一張會被 rv-items 當成已審、
  pv-plan 也沿用舊 reject → 永遠不上線；若舊裁定是 accept，新候選會**沒審就上線**。→ `merge-rows.mjs`：合併新候選時，collectionId 不同就把舊裁定移到
  `prev:<鍵>:<舊 collectionId>`；已有試聽在線上的卡（runtime 有鍵）、題目還在審的卡不換候選（前者會被收回迴圈拿掉已審過的試聽，後者舊題答案會套到新候選）。
- **漏洞二：rv-items 只要卡片出過題就不再出**。→ 新路徑（artist-browse／wikidata）改按「鍵＋collectionId」判斷；題目從此帶 `cid`。
- 合併：藝人目錄第一輪已找到的 69 張＋Wikidata 3 張（移開舊裁定 46 筆）→ rv-items 出 78 題（pv-103～104），v4 審核中。
- **藝人目錄第二輪**（`identify-artist2.mjs`）：第一輪找得到藝人、盤名沒對上的 1,048 張。直接用第一輪的藝人 ID，加查 JP、GB 與依卡名字元判斷的本地店面
  （TR／GR／BR／ES／MX／AR／SE…），盤名加模糊比對（實詞八成重疊、數字一致）與古典作品編號比對，藝人名去 The／Trio／Orchestra 再拆名搜尋。
  試跑 30 位找到 5 張，4 張來自日本店（Leroy Hutson、Tyrone Davis、Joe Tex、Antipop Consortium——冷門盤常只有日本重發）。一律送審。

## 新路徑第一批審核 pv-103～104（78 題）（12-23 約 07:05 UTC）
- 接受 37、否決 41。否決多半是藝人目錄第一輪「盤名開頭相同（prefix）」撈到的別張：同名首張 vs 精選（Kenny Rogers、The Coasters）、
  Vol. 1 vs Vol. 2（Bud Powell、Clams Casino）、百老匯原卡司 vs 電影版／復排版（Into the Woods、Rent、Sweeney Todd、Oklahoma!、She Loves Me、Evita 2006）、
  古典同演奏者別次錄音（Karajan 蕭士塔高維契 10 號 1981 數位重錄、Fischer-Dieskau 與 Brendel 版、Leister 與萊比錫四重奏）、
  二合一（Irène Schweizer、Chrome、Karajan 普羅高菲夫 5 號＋春之祭——與第 129 條同口徑）。
- 挑歌逐張看過都在原盤範圍（含加收曲的版本：Casadesus 挑 K.488 第一樂章、Klemperer《Fidelio》挑第二幕序奏而非附錄序曲、Slum Village〈Players〉在原 23 首內）。
- 套用：新上 33 張（另 4 張是本來就有試聽的斜線卡，確認同一張）。「沒試聽」2,774、地圖 matched 20,008，`pv-check` 全過。
- 進度：藝人目錄第一輪 975／1,831 位（找到 79 張）；第二輪 100／718 位已找到 25 張（多數來自日本店）。

## 新路徑第二批審核 pv-105～106（42 題）（12-23 約 07:27 UTC）
- 接受 24（反方推翻 1：Giovanni Fusco《L'Avventura》2013 版選曲與 2016 黑膠只重疊一半）、否決 18。
  通過的多半來自**日本店**（第一輪只查 US／TW）：細野晴臣《泰安洋行》、Mory Kanté《Akwaba Beach》、Horace Parlan《No Blues》、Andrew Hill《Blue Black》、
  川崎燎《Prism》、Al Haig、Great Jazz Trio、Joe Tex、Freddie King、Lowell Fulson、Tyrone Davis、Leroy Hutson（日本重發常是冷門盤唯一的數位版）。
  否決：二合一（Naná Vasconcelos＋Africadeus、Fred McDowell、John Holt）、同名另一張（Erkin Koray、God Bless、Krakatau、Магомаев）、古典別份錄音（Kurtág、Lara St. John、Lefébure）。
- 挑歌逐張看過；Horace Parlan 挑〈My Foolish Heart〉，查 MusicBrainz 1976 丹麥原版 LP（ee9bca05）第 2 首，確認在原盤。
- 套用後「沒試聽」2,751、地圖 matched 20,032，`pv-check` 全過。
- 發現：只有漢字的日本藝人（山下達郎、角松敏生、安全地帯）被語系判成中文，第一輪只查台灣／香港店；第二輪的 zh 加查 JP，補上這個洞。CN 店抽 12 張全 0 筆或 403，不用。

## YT 固定卡＋斜線卡＋第二輪：pv-107～110（129 題）（12-23 約 08:06 UTC）
- 第一輪舊版沒選到的兩類卡用 `identify-artist.mjs --only-new` 另跑（344 位藝人、找到 96 張，其中 94 張是 YT 固定卡），與第二輪 25 張合併送審。
- 129 題：接受 45（反方推翻 2）、否決 84。92 題是古典，否決主因是「同曲別份錄音」（同指揮不同年、同曲不同演奏者）與只收部分曲目的選輯。
  通過的古典逐張對過錄音身分：Richter 1961 B 小調彌撒、Gardiner 1985、Harnoncourt 1986《創世記》、Szell 貝九、Schnabel 1932–35 全集、Gould 1981 郭德堡、
  Fischer-Dieskau／Moore 1961《美麗的磨坊少女》、Karajan 1956《玫瑰騎士》、Leinsdorf 1959《杜蘭朵》、Bernstein 1972《大地之歌》、Argerich／Abbado 1967 等。
- 挑歌逐張看過，全落在原盤曲目內（Argerich 選第 3 軌，在原 LP 前六軌；Bud Powell 選第 2 軌〈Blue Pearl〉正式版，不是第 9 軌替代版；Petula Clark、Barbara Acklin 都在原盤段）。
  Dave Van Ronk 是改名改序的公版重發，查 MusicBrainz 1962 原版（a2d634a0）13 首與 Apple 13 首完全相同（只差 Stackalee／Stackerlee 等拼法），照收。
- 套用後地圖 matched 20,077（+45）、「沒試聽」2,735（−16；另 29 張是 YT 固定卡，原本就不算沒試聽，現在多了 Apple 試聽可放）。`pv-check` 全過。
- 第一輪跑完：1,831 位藝人、找到 98 張；尾段 10 張已合併。第二輪改成按卡片鍵續跑、審核否決的卡再找一次、`prev:` 封存的否決專輯不再選。

## 試聽：再試兩條路（都不做）＋第二輪 v2（12-23 約 08:25 UTC）
- **MusicBrainz 的 Apple Music 連結**：隨機抽 30 張缺口卡，查到 release group 的 19 張底下所有發行版的 url-rels，Apple 連結 0 筆（只有 Discogs／Amazon）。不做。
- **MusicBrainz 實體版條碼 → iTunes `lookup?upc=`**（Deezer 條碼前面做過，實體版條碼沒做過）：抽 25 張，有條碼 7 張，命中 1 張（Sarcófago《I.N.R.I.》），
  但那張第一輪藝人目錄已經找到、只是還沒出題。淨增 0/25，不做。
- 第二輪原本對「第一輪找不到藝人 ID」的組只在原店面搜拆開的名字；單一名字拆不出變體，等於沒搜。漢字日本藝人（安全地帯、角松敏生）被判成中文，第一輪只搜台灣／香港店，所以一直找不到。
  v2 改成：其他店面（中文名加日本／美國／新加坡店，其餘依字元加在地店）連原名一起搜；舊輸出 `apple` 空的組重跑；審核否決的卡重找（排除被否決的那張）。輸出加 `v:2`，跑過的不再跑。
  v2 待跑 1,674 組、2,139 張（含第一輪後段與 YT／斜線卡的新組），iTunes 間隔 0.9 秒，約 3 小時。
- pv-111（23 題：第一輪尾段＋第二輪舊版尾段）送審。

## Spotify 第十波（12-23 約 08:28 UTC）
- w10 計畫 15：KV 已有同一個 ID 14（正式站自己補上）、實寫 1（Nino Rota《8½》→ 33ZzeL3uvUDiE13XkPnlye，sp-037 已審過），約 2 分鐘後讀回到位。本輪累計 4,399。
- 留審 3：Galliano《A Joyful Noise Unto the Creator》（Spotify 標合輯）、Dropdead 同名（2020 重製 34 軌對 1993 原版）→ sp-038；
  Cicada《散落的時光》→〈Pieces〉（古典旗標）→ sp-039。sp3 審核在跑。
- `resume.sh`：第二輪 v2 接在舊版的「finished」後面寫，改看 log 最後一行，容器重啟後才會接續。

## Spotify：MusicBrainz 發行版上的 Spotify 連結（sp-mb）重啟全量跑（12-23 約 08:38 UTC）
- sp-038／039 審核 3 題全收：Galliano（Spotify 把 Talkin' Loud 錄音室專輯都標成合輯，12 首就是原專輯）、Dropdead（2020 重製保留原混音，34 首約 24 分與 1993 原版相符）、
  Cicada《散落的時光》＝《Pieces》（同日發行、9 軌一致，原創器樂團不適用古典多版本疑慮）。下一波寫入。
- **sp-mb 抽樣**：隨機 30 張 Spotify 缺口卡，6 張在 MusicBrainz 的發行版上掛著 Spotify 專輯連結（Art Ensemble of Chicago、Sons of Truth、Barry Guy／Marilyn Crispell、
  Bluetech、Adriano Celentano、Ronnie Laws），命中全在拉丁字母的卡；日文卡 8 張全無。sp-mb.mjs 之前只跑了 12 張就因「太慢」停掉，其實值得全量跑。
- 改動：已寫入（sp-applied-w*）與 KV 已有連結（正式站補上，40 張）的跳過；有 KV rgMbid 的先跑，再跑拉丁字母，中日韓泰俄希最後；UA 換成跟其他 MusicBrainz 腳本一樣的
  `dip-vinyl-tools/1.0 ( media-gaps audit )`（舊 UA 帶網站網址，wd-chunks.mjs 也一併換掉）。
- 7,481 張、1,304 張免搜尋；MusicBrainz 每 1.2 秒一次，約 4～5 小時。命中只是候選：sp-apply 照常用公開頁驗證盤名、藝人、年份、台灣可播、古典與風險旗標。
- 已加進 `resume.sh`。

## pv-111 套用＋漢字／韓文名藝人的羅馬拼音洞（第二輪 v3）（12-23 約 08:42 UTC）
- pv-111（23 題）接受 14、否決 9（同名另一樂團 Blue Notes〔丹麥流行團〕、二合一 Marine Girls、系列另一章 Mad Professor、Karajan 別份錄音×2、DG 混收合輯等）。
  挑歌逐張看過都在原盤（Sarcófago 選〈Satanic Lust〉是原 LP 第 1 首）。套用後「沒試聽」2,722、matched 20,091，`pv-check` 全過。
- **洞**：iTunes Search API 的藝人名一律回羅馬拼音（日本店搜「中島みゆき」回 Miyuki Nakajima、「角松敏生」回 Toshiki Kadomatsu、韓國店「양희은」回 Yang Hee Eun；
  加 `lang=ja_jp` 也一樣）。第一、二輪的藝人名比對只認原名與 `artist-romanization.json` 的別名，沒登錄的全被擋掉。
  第一輪 2,175 組裡有 126 組漢字／假名／韓文名沒找到藝人 ID：井上陽水、松任谷由実、中島みゆき、山口百恵、沢田研二、美空ひばり、石川さゆり、八代亜紀、武満徹、平沢進、安全地帯、양희은⋯⋯
- **v3**：這類名字用原名在本地店面（漢字名加日本店）搜藝人，第一名就算是羅馬拼音也暫收（用原名搜時本人都排第一；藝人不在 Apple 時第一名會是 YOASOBI 之類的熱門墊檔）。
  暫收的藝人底下，盤名必須 exact／edition／paren／catalog 才收（不收 prefix／fuzzy），`why` 帶 `artist-romanized`，一律送審。
  v2 跑過、但這類名字沒找到 ID 的組用 v3 重跑。v2 程序停掉（pid 5675，200/1674 組），v3 接續：1,480 組、1,833 張。
- 角松敏生本人不受影響：Apple 上只有《Sea Breeze》與 2016／2017 重錄版，卡片的《Weekend Fly to the Sun》《On the City Shore》《Gold Digger》《Sea Is a Lady》（1987）都沒有。

## 試聽第五條路：羅馬拼音橋接（identify-romaji）＋sp-mb 換順序（12-23 約 09:00 UTC）
- v3 一跑就發現第二層洞：iTunes API 對日韓藝人**連盤名都回羅馬拼音**（日本店也一樣，`lang=ja_jp`／`ja`／`en_us` 結果相同）：
  井上陽水《氷の世界》＝「Koorino Sekai (Remastered 2018)」、《断絶》＝「Danzetsu」、安全地帯《安全地帯II》＝「Anzenchitai 2」、松任谷由実《流線形'80》＝「Streamline '80 / Ryusenkei'80」。
  藝人找到了，盤名永遠對不上。music.apple.com 專輯頁的 `<title>` 是在地盤名（「‎氷の世界 (Remastered 2018) - 井上陽水のアルバム - Apple Music」）；藝人「全部專輯」頁一頁 20 張、伺服器端不能翻頁，不用。
- `identify-romaji.mjs`：盤名含漢字／假名／韓文的缺口卡，藝人已有 Apple ID 的 → API 列本地店面（假名→JP、韓文→KR、其餘漢字 TW→JP→HK）專輯 →
  發行年或版權欄 ℗ 年與卡片相差 ≤1 的先挑（最多 6 張；安全地帯Ⅱ的 API 發行日是 2007 重發，℗ 1984 才對得上）→ 抓專輯頁在地盤名（快取 am-titles.json，1.5 秒一頁）
  → exact／edition／paren 才收 → 一律送審（why 帶 `romaji-bridge`）。166 張；先測 5 張全中（安全地帯Ⅱ／Ⅳ、氷の世界、断絶、流線形 '80）。
  有些專輯 Apple 有兩個條目（羅馬拼音版與日文版，如「Anzenchitai 2」與「安全地帯Ⅱ」），網頁標題各自不同，取得到日文的那個。
- `--cands` 模式（藝人目錄段跑完再跑）：identify 第一輪的候選專輯當時因盤名羅馬拼音被丟掉（RCサクセション《ラプソディー》→ 同 Deezer 條碼的 Apple「Rhapsody」、高田渡《石》→「Ishi」），
  抓專輯頁在地盤名再比對。CJK 盤名缺口卡 275 張裡 102 張有這類候選。
- **sp-mb 換順序**：前 230 張（KV 帶 rgMbid 的「查無」卡）0 命中——那些是正式站查過的；抽樣命中的 6 張有 5 張是 KV 沒有鍵的（nokey）。改成拉丁字母 nokey → 拉丁其他 → 非拉丁。
- **sp-mbtracks 暫停**（2,150/2,477）：兩支同時打 MusicBrainz 一直撞 503，sp-mb 3 分鐘只跑 13 張。sp-mb 產出高得多，讓它獨用；`resume.sh` 改成 sp-mb 跑完才續 sp-mbtracks。

## 羅馬拼音橋接結果＋pv-112～113 送審（12-23 約 09:09 UTC）
- 藝人目錄段 166 張命中 9：安全地帯Ⅱ／Ⅳ、井上陽水《氷の世界》《断絶》、松任谷由実《流線形 '80》、芸能山城組《恐山/銅之剣舞》、高田渡《石》、チューリップ《TAKE OFF 離陸》、羅文《小李飛刀》。
  其餘多半是 Apple 真的沒有（山口百恵、角松敏生的 80 年代原盤等）。
- `--cands` 段 100 張「命中」19，但 18 張是同名不同藝人（Kiryu《曼珠沙華》、ARK BRASS《展覧会の絵》、OLEDICKFOGGY《グッド・バイ》、歌っちゃ王卡拉 OK⋯），作廢。
  留 小林幸子《おもいで酒》（藝人相同），以及 The Mystery Kindaichi Band《金田一耕助の冒険》→ Apple 署名センチメンタル・シティ・ロマンス & 村岡雄治（Deezer 同條碼同署名），
  是不是同一組人要查證，帶 `artist-alias-check` 交審核。腳本已補上藝人檢查（藝人名吻合，或條碼來源且 Deezer 端藝人吻合），之後重跑不會再出這種候選。
- 合併：橋接 11（封存舊裁定 4）、第二輪 v3 到目前 33（封存 31，多半是否決後重找的卡）。pv-112～113 共 44 題送審。

## Spotify 第十一波＋Spotify 端「裁定只按卡片鍵」漏洞（12-23 約 09:14 UTC）
- w11 實寫 6（sp-mb 命中 Young Jeezy、Future、Merle Haggard＋sp-038／039 的 Galliano、Dropdead、Cicada），約 70 秒後讀回 6/6。本輪累計 4,405。
  Merle Haggard《Sing Me Back Home》Spotify 是 2001 年版：公開頁 12 首就是 1968 原專輯的重製（不是二合一），照收。Rufus Wainwright《Want Two》台灣不能播，驗證層擋下。
- **漏洞**：試聽端修過的「裁定按卡片鍵存、換了候選也被舊裁定擋住」，Spotify 端也有。sp-apply 本身只認同一個 ID 的裁定（沒問題），擋住的是 rv-items：卡片有任何舊裁定就不出題。
  例：Iron Maiden《Seventh Son of a Seventh Son》舊題否決的是已死的 1998 版 ID，理由還寫著「藝人頁改列 2015 Remaster」；sp-mb 找到 2015 Remaster（1rG6IgNdwE1IGFuIKuYosz）卻一直出不了題。
  修正：rv-items 的 Spotify 高風險段改看「卡片＋ID」；換 ID 時舊裁定移到 `prev:<鍵>:<舊ID>`。目前只卡到這 1 張。
- sp-040（Rammstein 特別版 16 軌）、sp-041（Iron Maiden 2015 Remaster）送審。
- MusicBrainz 現況：直接打 8 次 7 次 503、1 次連線失敗（代理出口 IP 共用，每 IP 限流被吃掉），sp-mb 每分鐘只跑約 6 張、錯誤列下一輪重試。照跑。

## pv-112～113 套用、Spotify 第十二波、第六條試聽路：Apple Music 網頁版搜尋（12-23 約 09:28 UTC）
- **pv-112～113：44 題通過 21、否決 23**
  - 通過的：
    - 安全地帯Ⅱ／Ⅳ、井上陽水《氷の世界》《断絶》、松任谷由実《流線形'80》、中島みゆき《予感》、沢田研二《TOKIO》
    - 河合奈保子《DAYDREAM COAST》、プリンセス プリンセス《HERE WE ARE》、羅文《小李飛刀》、小林幸子《おもいで酒》
    - 芸能山城組《恐山/銅之剣舞》、高田渡《石》、チューリップ《TAKE OFF》
    - 音樂劇原卡司：Les Misérables（1985 倫敦）、Sweeney Todd（1979 百老匯）、Oklahoma!（1943 原卡司 75 週年版）
    - 古典：Fischer-Dieskau／Moore《天鵝之歌》、Karajan 蕭士塔高維契第十（1966）
    - 其他：Sonny Boy Williamson & The Yardbirds、The J.B.'s Reunion
  - 試聽曲逐張對過，都在原專輯上：
    - Oklahoma! 取第 2 軌，不是後面的 alternate take。
    - 《天鵝之歌》取 D957 第一首，不是加收的 9 首歌曲。
    - Yardbirds 取〈Bye Bye Bird〉，是原盤第 1 軌，不是 Oldays 加收曲。
  - 否決的：
    - 同名公版合輯：Django Vogue、Bud Powell（Isis）、Sonny Rollins、Mina（Ri-Fi）、Juan Gabriel、God Bless 精選。
    - 音樂劇電影版或新卡司版：Into the Woods 2014、Rent 2005、Evita 1996、Guys and Dolls 2023、She Loves Me 1994。
    - 別次古典錄音：Leister／Vermeer、Rubinstein 1930 年代錄音。
    - 二合一：Mountain Goats。
    - 同名不同作品：《金田一耕助の冒険》Apple 那張是 1979 年電影原聲，卡片是 1977 年爵士融合概念專輯。
  - 套用後：
    - 沒試聽 2,722 → **2,701**，matched 20,112。
    - pv-check 全過，地圖檔與 Node 格式相同。
- **Spotify 第十二波**：寫入 2 張審過的，95 秒後讀回 2/2，累計 4,407。
  - Rammstein《Liebe ist für alle da》特別版：前 11 軌就是原盤。
  - Iron Maiden《Seventh Son of a Seventh Son》：2015 Remaster。
- **sp-apply 修了兩個漏洞**
  - 審過的 ID 如果某個來源先提過，`reviewed` 那筆會被去重吃掉，排序落到已死的 1998 版後面。改成升級同一筆。
  - rv-items 換 ID 時封存到 `prev:` 的舊否決，sp-apply 要繼續遵守。新增 `prevRej`。
- **不做的路**
  - album.link 公開頁：song.link API 已停止公開存取（401 `PUBLIC_API_ACCESS_DEPRECATED`）。
    頁面伺服器端資料只帶部分平台。拿 12 張兩邊都已知的卡測，Spotify→Apple 0/12、Apple→Spotify 0/12。
  - KV 標記「spotify-cover」的 146 張：KV 值是空的 `{}`，沒有可用的 ID。
- **sp-crawl 重跑**：已知藝人 ID 4,118 位，但新出現可跑的卡只有 7 張，命中 3。
- **第六條試聽路 `identify-amsearch.mjs`**：Apple Music 網頁版搜尋。頁面是伺服器端渲染，帶在地盤名和在地藝人名。
  - 測試：
    - 山口百恵《曼珠沙華》→「二十才の記念碑 曼珠沙華」：是 1978 年原盤的全名，iTunes API 一直找不到。
    - 角松敏生《Sea Is a Lady》→「SEA IS A LADY 2017」：是重錄版，送審會被擋下。
  - 規則：
    - 藝人要對得上：在地名、別名表，或合作名拆開後任一相符。
    - 盤名要 exact／edition／paren，或 contains（卡名是 Apple 盤名的一段；中日韓至少 2 字、拉丁字至少 6 字）。
    - 三軌以下的單曲不收。
    - 一律送審。
  - 先跑非拉丁字 584 張。
- **Spotify 缺口盤點**：扣掉本輪已寫入的，還剩 7,527 張。
  - KV 有記錄但沒連結 1,477 張：正式站找過、沒找到，使用者看到的是灰色。
  - KV 沒有記錄 6,050 張：正式站在卡片被看到時才會去找。
  - 這些卡只有 47 張試過 API 搜尋。全部試過 Wikidata，多數試過 ListenBrainz。
  - 剩下最有效的是 API 搜尋，12-24 01:00 UTC 後額度恢復再用，先跑那 1,477 張。

## 拼字差一兩字母的候選被當成「明顯是別張」丟掉；pv-114～115 送審（12-23 約 09:35 UTC）
- **漏洞**：rv-items 會把「卡名跟 Apple、Deezer 盤名都對不上、全是拉丁字、而且沒有任何 3 字以上的共同詞」的候選直接略過，等於否決，不出題。
  - 盤名拼字只差一兩個字母時，也會被這樣丟掉：
    - Mr. Fingers《Ammnesia》（卡片拼錯）對 Apple《Amnesia》
    - Pan Sonic《Aaltopiiri》對 Apple《Aaltopiri》（Apple 拼錯）
    - 渡辺香津美《Kilowatt》對《Kirowatt》
  - 修正：去掉括號後的盤名，編輯距離在 max(1, 長度×15%) 以內、而且卡名至少 4 字的，照樣出題。這樣多出 7 題（pv-114）。
- **剩下沒試聽的組成**（狀態檔 2,624 行；pv-check 的 2,701 口徑不同）：
  - 拉丁字 1,944：沒有任何候選 1,348、審過被否決 385、有候選卻沒出題 211。
  - 中日韓 459：否決 206、沒候選 171、有候選 82。
  - 古典 221：沒候選 137、否決 69、有候選 15。
  - 「有候選卻沒出題」的大多是條碼查到的別張專輯，或 Apple 那張沒有試聽。
- **網頁搜尋用在拉丁字盤名：0/30，不跑。**
  - Ofra Haza《Shaday》、The Dells《Love Is Blue》等在 Apple 美國店就是沒有，只有精選。
  - Cecil Taylor《Solo》的 Apple 版本之前審過了。
- pv-114（7 題，拼字近似）＋pv-115（25 題）送 v4 審核。pv-115 的來源：第二輪 v3 合併 15（封存舊裁定 12）、網頁搜尋前 120 張合併 10（封存 10）。
- 網頁搜尋用在拉丁字古典卡：抽 20 張，命中 0，不跑。
  - 卡片藝人常是作曲家（Arvo Pärt《Alina》），Apple 列的是演奏者（Malter、Spivakov），藝人對不上。
  - 同一首作品又有很多版錄音，就算放寬藝人比對，也要靠審核逐張確認是不是「那一次錄音」，產量不值得。

## Spotify：免費來源「找到」卻沒寫成的卡，永遠輪不到 API 搜尋（12-23 約 09:39 UTC）
- **漏洞**：sp-search 把 Wikidata、ListenBrainz、藝人頁「找到」的卡一律當已解決。可是其中有些 sp-apply 沒寫成，卡片一直是灰的，又永遠輪不到 API 搜尋：
  - 那個 ID 已下架（可播市場 0），又找不到現行版（w12 時 55 張）。
  - 審核否決。
  - 台灣不能播。
- **修正**：最新一波 sp-skipped 裡、沒寫成的卡，放回搜尋佇列，共 74 張。審核中的卡和主線手動處理過的卡不動。
  - 已下架 ID 的 55 張排第二：專輯確定在 Spotify 上過，文字搜尋命中率高。
  - 第一順位仍是 KV 有記錄沒連結的卡（目前 1,510 張）。
- `node sp-search.mjs --budget=0` 確認：待查 7,431 張，其中有 UPC 的 1,602 張；沒打 Spotify，也沒寫檔。

## pv-114～115 套用（12-23 約 10:07 UTC）
- 32 題：judge 通過 14，反方推翻 2，最後通過 12。
  - 拼字近似 7 題通過 5：
    - Mr. Fingers《Ammnesia》＝Apple《Amnesia》：卡片本身就是那張 Jack Trax 未授權彙編，12 軌相同。
    - Pan Sonic《Aaltopiiri》：17 軌與原盤相同。
    - Abdel Halim Hafez《Mawoud》：兩段音樂會錄音，各佔原黑膠一面。
    - 渡辺香津美《Kilowatt》＝《Kirowatt》。
    - Sweet Charity《Pelarian》：1980 WEA 原盤曲序。
    - 否決：Binary Star《Water World 3》是續作；Spiros Soukis《Transblues》是別人的作品。
  - 其他通過：
    - Oliver Nelson《Stolen Moments》（1975 East Wind）
    - 富樫雅彦《Eternal Duo》
    - Grumiaux 莫札特小提琴協奏曲第 3、5 號（1962 LSO／Davis 單聲道版，與立體聲版是同一錄音）
    - 小澤征爾《November Steps》（RCA 首錄）
    - 山口百恵《二十才の記念碑 曼珠沙華》
    - 四人囃子《一触即発》豪華版
    - 傅聰 1978 夜曲全集
  - 反方推翻 2 張：
    - Grumiaux 巴哈小提琴協奏曲：2008 Universal 合輯，無法確認是同一場錄音。
    - Fusco《L'Avventura》：2012 年 18 軌版和卡片 2016 Doxy 黑膠的選曲不同。
  - 其他否決的，多是別次錄音、選粹、重錄（角松敏生 2017、喜納昌吉 2016 版）或精選。
- 試聽曲逐張核對：
  - 山口百恵選〈いい日旅立ち〉：查 MusicBrainz 1978-12-21 原版黑膠（a50c65bb），12 軌與 Apple 完全相同，第 1 軌就是這首。
  - 四人囃子選〈空と雲〉：原盤第 2 軌，不是豪華版加收的單聲道版或現場錄音。
  - 小澤選〈Asterism〉：原 RCA 盤就有收。
- 套用後：沒試聽 2,701 → **2,693**，matched 20,112 → 20,124；pv-check 全過，Node 格式相同。
  - 多出的 4 張是 YT 固定卡，原本沒有「沒試聽」狀態行，所以這個數字只降了 8。

## 網頁搜尋跑完、第二輪 v3 大批合併、pv-116～118 與 sp-042～043 送審（12-23 約 10:09 UTC）
- **`identify-amsearch` 非拉丁字跑完**：584 張命中 16，網頁請求 1,233 次，錯誤 0。
  - 多數中日韓缺口卡是 Apple 真的沒有，像角松敏生 80 年代原盤、森田童子。
- **第二輪 v3 跑到 800/1,480**：找到 106 張，大宗是古典作曲家卡。
  - 卡片藝人是作曲家，Apple 列的是演奏者，盤名多是 fuzzy／prefix 比對。
  - 一律交 v4 審核，判斷是不是卡片那一次錄音，不自動上。
  - 合併 83 張（封存舊裁定 72）＋網頁搜尋後段 8 張 → pv-116～118，共 91 題。
- **Spotify w13 試跑**：sp-crawl 第五次與 sp-mb 的新命中帶出 2 張高風險、6 張古典。
  - 高風險：Galliano 兩張被 Spotify 標為合輯。
  - 古典：Pierrot Lunaire、Rubinstein《蕭邦敘事曲與詼諧曲》、Bream《20th Century Guitar》、Bernstein 馬勒第二（1987 DG）、Einaudi《Seven Days Walking》、Caroline Shaw。
  - 出題 sp-042（高風險 2）、sp-043（古典 6），送 sp3 審核。

## Spotify 第十三波（12-23 約 10:24 UTC）
- sp-042～043 共 8 題，通過 7，反方推翻 1。
  - **Galliano 兩張**：Spotify 標成合輯，但前 12 軌都是原盤曲序，後面是 B 面和加收曲。Galliano 在 Talkin' Loud 的專輯，Spotify 都標成合輯。
  - **Pierrot Lunaire**：是 1974 年的義大利前衛搖滾樂團，被標成古典只是因為團名和荀貝格的作品同名。
  - **Bream《20th Century Guitar》**：1967 RCA 原盤 14 軌。
  - **Bernstein 馬勒第二**：1987 DG 現場錄音。
  - **Einaudi《Seven Days Walking》**：80 軌的完整版。
  - **Caroline Shaw & Sō Percussion**：2021 Nonesuch。
  - **推翻的是 Rubinstein《蕭邦敘事曲與詼諧曲》**：Spotify 只列作曲家，年份標 2004。他在 1930 年代、1949、1959 年都錄過，無法確認是卡片的 1959 RCA 版。
- 實寫 7 張，95 秒後讀回 7/7，累計 **4,414**。

## pv-116～118 套用（12-23 約 10:29 UTC）
- 91 題：judge 通過 24，反方推翻 1，最後通過 23。沒有漏答。
- 大宗是第二輪藝人目錄找到的古典卡。卡片藝人是作曲家或指揮，Apple 列演奏者，靠盤名 fuzzy 比對找到，審核逐張確認是同一次錄音：
  - 指揮：Kleiber 舒伯特 3／8（DG 1979）、Gilels／Szell 貝多芬（1996 重製分冊，比照拆冊先例）、Mitropoulos 馬勒一（1940 明尼亞波利斯首錄）、小澤聖桑三、Jochum《布蘭詩歌》（1952 單聲道）、Blomstedt《畫家馬蒂斯》、Handley Bax 全集、Hickox《海洋交響曲》
  - 協奏曲：Rostropovich／Ormandy 蕭士塔高維契、陳銀淑小提琴協奏曲、張永宙、諏訪內晶子
  - 其他：Lili Kraus 莫札特奏鳴曲（CBS 1967–68）、細川俊夫《Landscapes》、Turnage《Blood on the Floor》
- 其他通過：
  - 俄文：Арсенал、Лундстрем（Melodiya 原盤數位版）
  - 日文：美狂乱、森進一《輪廻》、柴野さつき（2023 復刻改名的同一份錄音）、カリオカ《Pale Moon》（8 軌與 Kitty 原盤相同）
  - Lee Ritenour《Friendship》：1978 JVC 直刻盤，逐軌時長相符，不是 1979 年 Elektra 那張同名樂團盤。
  - Jean-Luc Ponty《Live at Donte's》：前四軌就是 1981 Blue Note 原盤。
- 試聽曲逐張核對都是卡片那首作品：
  - Rostropovich 選大提琴協奏曲，不選同碟的第一號交響曲。
  - Hickox 選《海洋交響曲》，不選《胡蜂》序曲。
  - 陳銀淑選小提琴協奏曲，不選《Rocaná》。
  - Ponty 選第 1 軌，在原盤的四軌內。
- 套用後：沒試聽 2,693 → **2,684**，matched 20,124 → 20,147；pv-check 全過。
  - 23 張裡 14 張是 YT 固定卡（本來就沒有狀態行，已查 inventory 確認），所以這個數字只降了 9。

## 漏洞稽核：缺口卡在哪一步默默掉出所有路徑（12-23 約 10:42 UTC）
- 開了 workflow `wf_ec349845-33a`：四個角度各派一支 finder，各配一支反方驗證。
  - 四個角度：試聽選卡、試聽套用、Spotify 流程、跨檔狀態。
  - 報出 18 項，反方確認 16 項、推翻 2 項。
  - 推翻的兩項：
    - Spotify 已寫入後被拿掉連結的卡永遠被當成已解決。機制屬實，但 Broonzy、Gencebay 兩張都沒有可用候選，現況下不影響結果。
    - 孤兒題這項另一支報的是同一張（Nadja）。
  - 完整結果在 `/tmp/claude-0/s/856414664573/scratchpad/leakhunt/final.json`（暫存）。重點如下，已全部動手修。
- **試聽**
  1. **缺口判定只認狀態檔（249 張）**：地圖標 unavailable、狀態檔沒有行、runtime 也沒有條目的卡，只被 identify.mjs 搜過一次。之後每條路都不選，「沒試聽」數字也不算它們。
     - 新增 `gapset.mjs`：依卡片現況判定。原因分四種：status、yt、override、map。狀態檔的鍵把 U+2010 等連字號折成 `-`。
     - 不替這些卡新增狀態行：那會關掉前台的即時搜尋，反方意見。
     - 第一輪 `identify-artist.mjs` 改用它，現在重跑：448 張（地圖 246、狀態檔 198、YT 3、override 1）。
  2. **第一輪只在 06:01 選過一次卡（133 張拉丁字卡）**：那時在審的卡、之後才被稽核撤下的卡、名字有引號的卡，藝人在第一輪沒有分組，第二輪也就不會碰。
     - 由上一項的重跑一併涵蓋。
  3. **merge-rows 每張卡只收第一列（19 張）**：第二輪 v2／v3 為被否決的卡重找到的新那張永遠合不進來。
     - 改成取來源檔裡最後一列。那張若是 prev: 封存的否決，也不收。
     - 合併出 23 張（第二輪）＋5 張（第一輪）→ pv-119，27 題。
  4. **最佳候選被否決後，cands 裡對的那張沒人問（實測 61 張可遞補）**：例如 Beach Boys《Today!》的最佳候選是聖誕專輯，cands 裡就有《The Beach Boys Today!》。
     - 新增 `identify-alts.mjs`（候選遞補）。
       - 藝人要對得上。試跑時古典作曲家卡的同名盤會錯掛，例如同一張柴可夫斯基一號掛在 Argerich 和 Van Cliburn 兩張卡上。
       - 盤名比對：exact／edition／去掉藝人名後相同／括號副標拿掉後相同／拼字近似／前綴。
       - 羅馬數字當阿拉伯數字。數字不同不算，否則 bigbang2↔BIGBANG、Instrumentals 2↔3 會混進來。
       - 二合一、同名專輯的前綴不收。
       - 查曲目時換店面：Franz Ferdinand《Tonight》只有 GB 有試聽。
     - 10-24 主線因專輯層藝人是 Various Artists 而退回的地圖 review 條目也當候選，例如 Mackerras《Glagolitic Mass》，每軌都列演出者。
     - 結果：61 張找到 35 張，連同第一輪重跑的 22 張 → pv-120～121，57 題。
  5. **Nadja《Sky Burial》在 pv-097 漏答、永遠卡在「審核中」**：主線補判否決。唯一候選 600128685 是 Inter Arma 的同名專輯，藝人不同。
- **Spotify**
  1. **sp-crawl 把「爬過」都算完成（57 張）**：候選池（藝人頁＋已快取專輯頁的「更多專輯」）會變大，但沒找到的卡永遠不再比。
     - 改成只有找到的才算完成。沒找到的用現在的池重比，只驗沒驗過的 ID。
     - `sp-crawl6`：82 列、命中 59。
     - **第十四波寫入 46 張**，95 秒後讀回 46/46，累計 **4,460**。
     - 計畫 60 張裡另外 14 張，KV 期間已被正式站補上（w13 也是這 14 張），照規則不覆蓋。
  2. **近似候選按卡片鍵擋＋只問四種 bad＋取第一個（約 80 張）**：rv-items 的 Spotify 近似路徑改寫。
     - 擋題改按 kvKey|id。換 ID 時舊裁定移到 prev:。
     - 多收這幾種：合輯、early、title,artist，以及括號副標拿掉後相同、或拼字近似的 title-other。
     - 台灣可播的優先。
     - 審核理由裡點名的 ID 也出題，例如 Allman Brothers「改用可播的 Deluxe」。
     - 免費來源「找到」但沒寫成的卡不算已解決。
     - 另修：同一張卡已有題在審時不出第二題（裁定只按卡片鍵存，會互蓋）。
     - 另修：專輯頁 date 是物件，舊版題目印成 `[object Object]`。
     - 結果：sp-044～048 共 195 題；sp-049（高風險 8）、sp-050（古典 7）也已送審。
  3. 另修 `rv-items.mjs --dry`：真的不寫批次檔了，舊版照寫。

## pv-119 套用＋其餘搜尋路徑也改用 gapset（12-23 10:51 UTC）
- **pv-119**（merge-rows 改取最後一列後合併出的 27 題）：審 27、通過 9、反方推翻 0。
  - 9 張：Ash Ra Tempel 同名、Au Pairs、Bobby Womack《Across 110th Street》、The Alarm《Declaration》、Theodorakis《Axion Esti》、Allen Toussaint《Toussaint》、Richter／鮑羅定四重奏《Franck: Piano Quintet》、Léo Ferré《Amour Anarchie》、The Pastels《Up for a Bit》。
  - 選曲逐張核對都在原盤上：
    - Au Pairs〈It's Obvious〉：Apple 16 軌，前 10 軌＝原 LP，它是第 10 軌。
    - The Alarm〈The Stand (Prophecy)〉、The Pastels〈Ride〉：用 MusicBrainz 最早發行版的曲目核對。
  - pv-check 全過。matched＝runtime＝**20,156**；沒試聽（狀態行）**2,680**。
  - pv-apply 印的「applied 796」是從起點重算的累計數，不是這次新增的。比對 runtime，新增的正好 9 張，地圖 diff 也只有這 9 個 collectionId。
- **其餘四條試聽搜尋路徑的選卡改用 gapset.mjs，並允許「找到但被否決」的卡重找**（被否決的 collectionId 已在 exclude）：
  - 第二輪藝人目錄 `identify-artist2.mjs`：
    - 舊版 triedV2 讓找到後被否決的卡永遠不再找。每張卡只收第一個有曲目的命中，第二、三個命中從沒機會。
    - 試算：地圖缺口 221、狀態檔 439、重找 122（狀態 41、YT 81）、override 1。
    - 等目前這輪（v3）和第一輪重跑都結束才開（resume.sh 已排）。
  - 網頁搜尋 `identify-amsearch.mjs`：
    - otherHit 只算候選還沒被否決的。舊版只要羅馬拼音或第二輪有列就跳過。
    - done 也允許否決後重找。
    - 藝人比對加編制字尾（トリオ／カルテット／Orchestra…）、異體字（濱→浜、邊→辺、齋→斎…）。
    - 查曲目時換店面：搜到的店面 0 軌或沒試聽，就換 JP／TW／KR／US。
    - 非拉丁字卡重跑 37 張，命中 12 → pv-122。
  - 羅馬拼音橋接 `identify-romaji.mjs`：hitKeys／done 改成只算候選沒被否決的。重跑藝人目錄段 63 張、--cands 段 4 張。
  - Wikidata `identify-wd.mjs`：
    - 被否決的 collectionId 一律排除（舊版只排現行 best）。
    - byArtistBrowse／done 也不算被否決的。
    - 試算只有 4 張有 Wikidata 命中，接在羅馬拼音後面跑。
- **rv-items pv 的「明顯是別張」過濾**：比對詞彙時把複數去掉 s。Muzsikás《The Prisoner's Song》↔ Deezer《Prisoners' Songs …》，條碼連到 Apple 的匈牙利文盤名。
  - 多放出 10 題，多半會被審掉，例如 Danielle Dax《Pop-Eyes》→ 精選《Dark Adapted Eye》。過濾條件只放寬這一點，其餘照舊。
  - 連同網頁搜尋重跑的 12 張 → **pv-122，22 題**。題目包括細野晴臣《Hosono House》、矢野顕子《Japanese Girl》、張惠妹《姊妹》、百合花《燒金蕉》。
- **MusicBrainz 兩支 Spotify 任務對調順序**：
  - sp-mb 實測 500 張只中 12（2.4%，09:00 抽樣時是 6/30），全跑完要約 27 小時。
  - 先讓 sp-mbtracks 跑完（剩 167 張），sp-lb 用新曲名再跑一輪（sp-lb6），sp-mb 之後再續。sp-mb 可續跑。

## Spotify 第十五波＋正式站已補的卡＋缺藝人 ID 的新來源（12-23 10:58 UTC）
- **sp-049～050 審核**：審 15、通過 12（高風險 8、古典 4）。
  - 否決 3：Terry Riley《In C》（2012 年 Ictus 版，不是 1968 年 Columbia 原錄音）、Badalamenti《Mulholland Drive》（5 軌節選 EP）、Cleobury《Nine Lessons and Carols》（2012 年的另一份錄音）。三張都還沒寫過，不用撤。
  - **第十五波寫入 12 張**，讀回 12/12，累計 **4,472**。
- **正式站已補上的卡**：w13～w15 每波都有同一批 14 張進計畫但不寫（KV 期間被正式站現場搜尋補上了）。
  - 比對過，正式站給的 ID 和我們找到的完全相同。
  - sp-apply 改成把這種卡記進 `sp-applied-kvfilled.json`。檔名符合各腳本讀「已寫入」的規則，讓它們當成已解決。累計寫入數不含這個檔。
- **缺 Spotify 卡的藝人 ID 盤點**：缺 7,474 張，其中 4,434 張（3,479 位藝人）沒有任何 Spotify 藝人 ID，sp-crawl 完全碰不到。
  - 這 3,479 位裡 3,473 位 Wikidata 查過沒有 P1902。
  - 新增 `sp-mb-artists.mjs`：MusicBrainz 藝人搜尋，名字或別名要在 nameVariants 裡 → 藝人 url-rels 的 open.spotify.com/artist。輸出 `sp-artists-mb.json`，sp-crawl 已改成讀它。
  - 排在 sp-mbtracks 之後，兩支搶 MusicBrainz 的每秒 1 次。這個代理出口常吃 503，sp-mbtracks 一路 5,000 多次。
  - 跑完接 sp-crawl 第七輪，resume.sh 已排。
- **試聽：藝人「找不到」的 313 張卡**：拉丁 241、中日韓 72，另有 157 張是 Apple 有藝人但 0 張專輯，例如 Godspeed You! Black Emperor，那是真的不在 Apple。
  - 抽查：「找不到」多半是藝人名比對擋掉的。
    - Apple 名字多了開頭的 The：The Art Ensemble of Chicago、The Jimmy Giuffre 3。
    - 卡片帶消歧括號：Air (US jazz trio)。
    - 「Jazz Orchestra」只去掉了 Orchestra：Maria Schneider Jazz Orchestra。
  - 第二輪 `identify-artist2.mjs` 升 v4：
    - Apple 端開頭的 The 當成同名。
    - 卡片端的消歧括號去掉再比。
    - 編制字尾加 jazz orchestra、arkestra、尾端數字。
    - v3 以前沒找到任何藝人的組重跑一次。
  - 試算：r2 會選 1,072 張，其中 225 張是這種「找不到藝人」的重跑。
- **第一輪重跑（gapset）跑完**：412 位藝人、找到 61 張。合併 23 張（另 5 張在審、88 張是否決過的那張）→ **pv-123，23 題**。
- 羅馬拼音、Wikidata 重跑：分別命中 1、0。

## pv-122 套用＋ListenBrainz 深挖＋審核點名的 Apple ID（12-23 11:02 UTC）
- **pv-122**（網頁搜尋重跑＋複數去 s 放出的題）：審 22、通過 6。
  - 6 張：細野晴臣《Hosono House》、矢野顕子《Japanese Girl》、百合花《燒金蕉》、가리온 同名、Muzsikás《The Prisoner's Song》、張惠妹《姊妹》。
  - 選曲都在原盤上：가리온 Special Edition 29 軌，選的〈옛 이야기〉是第一碟第 6 軌，在原 12 軌內，不是 Video Edit 或伴奏版。
  - 複數去 s 放出的 10 題只過了 Muzsikás 1 張，其餘 9 張如預期審掉（精選、別張、現場版）。
  - pv-check 全過。matched＝runtime＝**20,162**；沒試聽（狀態行）**2,679**。6 張裡 5 張是地圖缺口卡，本來就沒有狀態行。
- **ListenBrainz 深挖**（`sp-lb.mjs --deep`）：
  - 一般模式每張只問前兩首：試聽曲、Deezer 熱門度最高的。最紅的歌最常被收進精選，對到的 Spotify 單曲就落在別張上。
  - 未命中 5,812 張裡 1,035 張是 ListenBrainz 對到了、但專輯是別張（title-other 1,725 次）。
  - 深挖改問第 3～6 首（Deezer 熱門度由低往高），每張最多查 6 個 Spotify 單曲。待辦 3,321 張，resume.sh 已排。
- **審核理由點名的 Apple ID**：新增 `identify-named.mjs`，掃 pv 否決理由裡的 9～10 位數字。條件是沒當題問過、沒被否決過。查到有試聽就寫成候選遞補列（why 帶 reviewer-named）。
  - 這次只有 Магомаев 同名卡：審核寫「那張 LP 的再版應是 Apple 1536974403」，即《"Чёртово колесо" и другие песни》（1970，12 軌）。已合併，下一批出題。

## Spotify 第十六波 151 張＋試聽 pv-120～123 套用 34 張（12-23 11:13 UTC）
- **sp-044～048**（Spotify 近似候選改按 ID 出題後的 195 題）：審 195、通過 157、反方推翻 2 → 155。
  - 147 張進第十六波計畫，另 8 張沒進：古典轉 retro 審 6 張，專輯頁已下架或台灣不能播 2 張。
  - 主線抽查幾張看起來意外的：
    - The Cosmic Jokers 同名 → Spotify《Galactic Joke》：首張只有兩面兩首，Spotify 拿第一首當盤名。
    - Dom Salvador《Som, Sangue e Raça》→《Série Samba Soul》：再發系列名，12 軌同原盤。
    - 神話同名卡 → 《해결사 - The 1st Album》：卡片簡介就是這張出道專輯。
    - Junior《Ji》、Cirkus《One》：前段就是原盤全曲，後段是加收曲。
  - 理由都有曲目或簡介佐證，照收。
  - **第十六波寫入 151 張**，90 秒後讀回 151/151，累計 **4,623**。
  - 其中有伍佰 & China Blue《詩情搖滾》、張國榮《Salute》、羅文《小李飛刀》、久石譲《天空の城ラピュタ》、達明一派《我等著你回來》、Кино《Ночь》、Fela Kuti 三張、Allman Brothers 首張（改用可播的 Deluxe）。
- **pv-120～121**（候選遞補 35＋第一輪重跑 22）：審 57、通過 28。**pv-123**（第一輪重跑合併 23）：審 23、通過 7、反方推翻 1 → 6。
  - 34 張新試聽，選曲逐張看過都在原盤上。主線再核了三張：
    - Beach Boys《Today!》：Apple 12 軌＝原曲序，〈Help Me, Rhonda〉第 5 軌是專輯版。
    - Horowitz《Scarlatti》：卡片是 1964 年 Columbia 錄音的 1987 年擴編重發，Apple 這 18 首就是那批錄音。
    - Vital Signs《Vital Signs 2》：Apple 盤名和年份標錯，曲目是二專，℗1991，以〈Sanwali Saloni〉開頭，沒有〈Dil Dil Pakistan〉。
  - pv-check 全過。matched＝runtime＝**20,196**；沒試聽（狀態行）**2,669**。
  - 地圖 diff 的 collectionId 行是 33 個，因為 Mackerras《Glagolitic Mass》的 review 條目原本就是同一個 collectionId，只改了狀態。
- **其他店面抽樣**：藝人在 Apple 上、專輯沒找到的拉丁字卡抽 25 張。用藝人 ID 查 DE／FR／BR／IT／ES／NL／SE／PL／AU／CA／MX 的目錄，0 張命中，不做。
- **ListenBrainz 深挖**：前 110 張 0 命中，對到的多是同名曲收在別張（title-other 97 次）。先讓它跑完，近似候選會流進 rv-items sp 的近似路徑。
- 新出題：sp-051（18 題，近似候選＋高風險 1）、sp-052（古典 retro 11），已送審。

## Spotify 第十七波＋MusicBrainz 藝人查詢改節奏＋Deezer 試聽替代源不可行（12-23 11:30 UTC）
- **sp-lb6**：用 sp-mbtracks 補到的曲名跑 ListenBrainz 一般模式，1,013 張，命中 25；深挖跑到 950 張時命中 17。
  - 第十七波計畫 21 張，全是 exact 盤名，主線再核兩張：
    - Celentano《Azzurro / Una carezza in un pugno》→ Spotify《Azzurro (2011 Remaster)》：12 軌曲序與 1968 年原盤相同，以〈Una carezza in un pugno〉開頭。
    - Nino Bravo 1971 同名 → 《Nino Bravo (Remastered 2016)》：Spotify 標 1971-03-21，12 軌。
  - 寫入 21 張，讀回 21/21，**累計 4,644**。
  - 高風險 3 張走審核：George Lewis 1978 同名對 2000 年 8 軌、Horace Silver RVG 版、D'Agaro／Schlippenbach／Bennink。
- **sp-mb-artists 改節奏**：第一版遇 503 用指數退避，一個請求最久等 105 秒，12 分鐘跑不到 10 位藝人。
  - 改成跟 sp-mbtracks 一樣隔 2 秒重試，最多 15 次，重開後約每分鐘 5 位。
  - 前 10 位命中 4 位：山下達郎、Zoviet France、山中千尋、Umm Kulthum。3,423 位全跑完約 11 小時。
  - 中途可以先跑 `node sp-crawl.mjs > sp-crawl7a.log`：sp-crawl 每次都重比所有沒找到的卡，不怕重跑。
- **Deezer 試聽當替代源：不做。** gapset 的 3,064 張缺口卡，identify 階段的 Deezer 搜尋 **0 張**有對到專輯（`dz` 全空）。
  - 缺 Apple 試聽的卡，Deezer 也沒有；加 Deezer 播放器要改前端、改 Worker，換不到東西。
- **地圖缺口 216 張**全是 `unavailable`：曾經有 Apple 版本，後來台灣店下架或改版，例如 Dead Kennedys、Comsat Angels、Delta 5。
  - 10:31 起 gapset 已把這些卡併進藝人目錄、iTunes 搜尋、網頁搜尋各路徑重找。

## Spotify 第十八波 22 張＋冒號尾段交審核＋pv-124 套用 3 張（12-23 11:35 UTC）
- **sp-051～052**（近似候選 18＋古典 retro 11）：審 29、通過 16。否決 13：
  - 選輯對原盤：Dixie Hummingbirds、美黛、青山 ×2、Lucho Bermúdez、Piazzolla 2021 公版合輯。
  - 別張專輯：Ellington Indigos、Clams Casino 一集對二集、Epik High、莫西子詩。
  - 單曲對專輯：Artie Shaw。二合一：Ray Charles 第一、二輯合併版。
  - 同名不同人：George Lewis，對到紐奧良單簧管手。
- **第十八波**：計畫 23 → 主線撤 1 → 寫入 **22**，讀回 22/22，**累計 4,666**。
  - 撤下的是 Esplendor Geométrico《Comisario de la luz》→ Spotify《Comisario De La Luz: Blanco De Fuerza》。
    - 12 軌＝Comisario I–IV＋Blanco de Fuerza I–IV＋Noising in the Rain I–IV，是三卷合輯。
    - ListenBrainz 深挖的 titleMatch 把冒號後面當副標，算成 exact。
    - sp3 規則「二合一不收」，主線記成 `prev:` 否決（sp-verdicts.json），以後不再出題。
  - **sp-apply 加防線**：Spotify 盤名＝卡片盤名＋「: 其他字」或「 / 其他字」、而且尾段不是版本字樣（remaster／edition／年份…）時，標 `title-tail-after-colon-or-slash (twofer?)` 交審核。
    - 回測：Comisario → 交審；Boss Tenors 全名、KPM 系列前綴、True: Special Edition → 不交審。
  - 本波主線另核兩張：
    - Josey Wales《The Outlaw Josey Wales》→《The Outlaw》：深挖時卡片 MB 發行的 6 首都對到這張 1983 年 10 軌。
    - Keith Mansfield《Contempo》→《Kpm 1000 Series: Contempo》：1976 年 KPM 圖庫盤，系列前綴。
- **pv-124**（候選遞補 3＋第二輪 v3 合併 5＋審核點名 1）：審 9、通過 3。
  - Savall《Marais: Pièces de viole》：Alia Vox 再版的 1983 年 Astrée 同一份錄音。
  - Магомаев 1970 同名：Мелодия 改名再版，12 軌同原盤。
  - Jah Lion《Colombia Colly》：Island 原盤 10 軌＋1 首加收。
  - 否決 6：Abbado 別份錄音、Sterling Void 2018 新混音單曲、Nancarrow 改編重錄、Tony Oxley 三人合作盤、Jimmy Riley 二合一、Maxfield 三人合輯。
  - pv-check 全過。matched＝runtime＝**20,199**；沒試聽（狀態行）**2,667**。
- **背景進度（11:35）**：
  - identify-artist2-r2（v4）：100/722 組找到 25 張，已先合併出 pv-125（25 題）送審。
  - sp-lb 深挖：1,450/3,321，命中 36。
  - sp-mb-artists：40/3,423 位，命中 13 位。
- 新出題：sp-053（16：近似 12＋高風險 4）、sp-054（古典 retro 1），已送審。

## Spotify 第十九波 21 張＋「 | 」也交審核（12-23 11:49 UTC）
- **sp-053～054**：審 17、通過 9。
  - 通過的有：Ponty《Live at Donte's》擴充版、Sopor Aeternus《Inexperienced Spiral Traveller》、Namlook & Mixmaster Morris《Dreamfish》、Песняры《Гусляр》、Horace Silver《Finger Poppin'》RVG 版。
  - 另有 D'Agaro 三重奏《Fingerprints》（只掛領銜者）、Livaneli《Ada》全集第 7 輯、Hawkshaw《Beat Incidental》KPM 原盤、Cacciapaglia《Sei Note in Logica》重製擴充版。
  - 否決 8：選輯 ×5（Dixie Hummingbirds、Ellington RCA 重錄、美黛、Lucho Bermúdez、Mildred Bailey 另一套）、Oasis 現場卡對錄音室盤、Mina 1974 對 2009 合輯、George Lewis 同名不同人（第二次）。
- **sp-crawl7a**（12-23 11:35～11:39 UTC 之間跑）：MusicBrainz 藝人 ID 前 40 位加上新寫入卡的藝人 ID，藝人數 4,119 → 4,183。新比對 53 張，命中 4（Heron、Chris Minh Doky、Moth Equals、Circular）。
- **第十九波**：計畫 21，寫入 **21**，讀回 21/21，**累計 4,687**。主線再核：
  - Dick Griffin《The Eighth Wonder》→《The Eight Wonder and More》（2011）：開頭就是 1974 年 Strata-East 原盤曲目，後面是加收曲，屬擴充版。
  - Genocide Organ《Leichenlinie》→《Leichenlinie - 1989 / 2009》：1989 年原盤的 20 週年重製，11 首同一批曲目。
  - **Farmers Manual《fsck》→《Fsck | Less》撤下改審**：fsck 的 Pass 363–372 十段，加上另一批五首（Frog Dies in Sunlight…），疑似二合一。
    - sp-apply 的尾段防線加上「 | 」分隔，它改走審核（sp-055）。
- 新出題：sp-055（14：近似 12＋高風險 2）、sp-056（古典 retro 1），已送審。

## 試聽上限抽查：藝人在 Apple、專輯沒對到的卡（12-23 11:53 UTC）
- 抽查對象：拉丁字的狀態行缺口卡，藝人在 Apple 上有專輯，共 1,738 張。
  - 隨機抽 30 張（`audit-nearmiss.mjs`，種子 7、99 各 15 張）。
  - 逐張用 iTunes lookup 拉藝人在台灣店的完整目錄，列出和卡片盤名有共同字的專輯。
- **結果：0/30 是比對器漏抓的同一張。** 對到的共同字專輯全是別張，例如：
  - Jimmy Smith 只有〈On the Sunny Side of the Street〉單曲。
  - Franco 台灣店只有《Francophonic, Vol. 2》、沒有 Vol. 1。
  - Pavel Haas Quartet 台灣店有 Janáček 第 1 號、沒有第 2 號。
  - Sasha & Digweed 只有 2026 年的《Northern Exposure Redux》。
- 結論：這一類剩下的缺口，是 Apple 台灣店真的沒上架，不是盤名比對寫錯。
  - 其他 11 國店面的抽查先前也是 0/25，Deezer 也沒有。
  - 試聽這條線在 Apple 來源上已接近天花板，剩下的產出靠：
    - identify-artist2-r2：處理名字寫法不同的藝人。
    - 候選遞補：處理被否決後的同名替代版本。

## Spotify 第二十波 29 張＋pv-125 套用 8 張（12-23 12:01 UTC）
- **pv-125**（第二輪 v4 合併 25 題）：審 25、通過 8。
  - 通過：Rubinstein《Chopin: Ballades & Scherzos》《Polonaises》、傅聰《Chopin: Mazurkas》、Klemperer《Brahms 1》、Piazzolla《Adiós Nonino》、Bud Powell《The Amazing Bud Powell Vol. 1》、Sondheim《Into the Woods》、Mina《Mina®》。
  - 否決 17：古典別份錄音 ×8、作品卡不挑錄音 ×2（Bach）、選輯／合輯 ×4、2026 新卡司 Evita、1996 錄音室卡司 Guys and Dolls、Moğollar 對到另一張。
  - 主線查選曲：
    - Piazzolla 選第 1 軌〈Adiós Nonino〉482 秒，是 1969 原版；第 2 軌是 1984 現場版，沒選到。
    - Into the Woods 選第 13 軌〈Agony (Reprise)〉，在原卡司 19 軌內，不是 bonus。
    - Mina 選第 6 軌〈Penombra〉。
  - pv-check 全過。matched＝runtime＝**20,207**；沒試聽（狀態行）**2,662**。
- **identify-artist2-r2**：11:57 時 350/722 組、找到 91 張，再合併 60 題 → pv-126（40）、pv-127（20），已送審。
- **sp-mb-artists**：180/3,423 位命中 74 位（41%）。
  - **sp-crawl7b**：用這些 ID 再爬一次，新比對 261 張，命中 37 張。
  - 新命中有 Big Ass（泰國團）4 張、Experimental Audio Research 6 張、Rothko 2 張、Dolorian 3 張、Bass Communion 2 張、脫拉庫《歡迎脫拉庫》、Abdel Halim Hafez、Rachelle Ferrell。
- **第二十波**：計畫 29（藝人頁 exact 28＋ListenBrainz 1），寫入 **29**，讀回 29/29，**累計 4,716**。
  - 年份差 3 年以上的 11 張逐張看過，都是同名同人的數位再發日期，例如 EAR 1994→2009、High Rise《Dispersion》1992→2023 年再發（同名、同藝人頁）。
- 新出題：sp-057（22：近似 17＋高風險 5）、sp-058（古典 retro 6），已送審。sp-055～056 還在審。

## Spotify 第二十一、二十二波 40 張：中日文藝人的英文名（12-23 12:13 UTC）
- **sp-055～056**：審 15、通過 11。
  - 通過：山中千尋 ×3、Giovanni Fusco《L'Avventura》（之後轉古典 retro）、Miles Davis《Volume 2》BLP 1502 原曲序、Vital Signs 2（Spotify 盤名漏了「2」，和 Apple 的情況一樣）、Loretta Lynn、Bar-Kays、Bluetech 2020 重製、Sopor Aeternus。
  - **Farmers Manual《fsck》→《Fsck | Less》通過**：兩位審核都查到這是團員 2018 年自己數位重發、改名的 fsck，15 首正式曲目就是原 CD 內容。主線的二合一疑慮不成立，照收。
  - 否決 4：Dixie Hummingbirds 選輯（第三次）、Ellington 1927–34 RCA 選輯、黃小楨二專對首張、Braxton 2003 年 Delmark 同名不同作品。
- **第二十一波**：寫入 13，讀回 13/13。
- **sp-057～058**：審 28、通過 27，否決 Casals 2022 單曲。大宗是**中日文藝人在 Spotify 用英文名或羅馬拼音上架**：
  - 孫燕姿＝Stefanie Sun、傷心欲絕＝Wayne's so Sad（×5）、ゆらゆら帝国＝Yura Yura Teikoku、豬頭皮＝Pig Head Skin。
  - 黒田卓也＝Takuya Kuroda、挾間美帆＝Miho Hazama、坂田明＝Akira Sakata、喜納昌吉＝Shokichi Kina。
  - 這正是店主說的「語言用錯」那一類：藝人 ID 由 MusicBrainz url-rels 補上後，藝人頁爬得到，只差名字寫法要人審。
- **第二十二波**：寫入 27，讀回 27/27，**累計 4,756**。
- 新出題 sp-059（2）、sp-060（古典 retro 1：Fusco）先壓著，等下一批一起送。

## 截斷藝人清單重建＋第二十三波（12-23 12:18 UTC）
- **sp-crawl7c**：MusicBrainz 藝人 ID 到 340 位時再爬，新比對 130 張，命中 7。
  - 第二十三波計畫 4（Kerri Chandler、The Ethiopians ×2、Bob Andy），寫入 4，讀回 4/4，**累計 4,760**。
- **`sp-trunc-ids.mjs`（新）**：重建「藝人頁被截斷」清單，明天 sp-albums 用 API 列完整目錄時吃這份。
  - 判斷方式：公開藝人頁 albums／compilations／singles 任一區碰到 8 張上限。
  - 藝人 ID 來源和 sp-crawl 相同。舊清單全數保留：sp-albums 只列還有缺口卡的藝人，多列的不花額度。
  - 結果：1,362 → **1,476 位**（新增 114），還有缺口卡的 1,372 位，涵蓋 2,526 張。
  - 新增的有角松敏生、日向敏文、日野皓正、冨田勲、Ricardo Villalobos、Joe Tex，以及一批古典演奏家（Toscanini、Lipatti、Casals、Wunderlich…）。古典卡照例先走 retro 審核。
  - 18 個 ID 還沒有快取的公開頁，下一次 sp-crawl 會補。
  - 01:10 的自我提醒已改成先跑 sp-crawl、sp-trunc-ids 兩步，再動 API 額度。

## 本輪寫入卡的藝人 ID 也不比名字（12-23 12:21 UTC）
- **漏洞**：164 位藝人（303 張缺口卡）的別張專輯已經接上 Spotify，卻沒有因此得到藝人 ID。
  - 原因：sp-crawl 從各波寫入的專輯頁收藝人 ID 時要求「名字對得上」，中日韓藝人在 Spotify 常用英文名或羅馬拼音，比對就落空。
  - 例子：渡辺貞夫＝Sadao Watanabe、日野皓正＝Terumasa Hino。
  - 正式站原本就連上的那批卡，sp-artists.mjs 已全數解出（1,637/1,637），沒有這個問題。
- **改法**（sp-crawl.mjs、sp-trunc-ids.mjs）：專輯頁只有一位藝人時不比名字。這張專輯已經對過卡片（審核或 exact），那位就是卡片藝人。多位藝人時照舊比名字。
- **結果**：
  - 有藝人 ID 的藝人 4,183 → 4,501；sp-crawl7d 新比對 115 張，exact 命中 3。
  - 截斷清單再加 31 位 → 1,507 位，涵蓋 2,597 張。
  - 名字只差語言的同名專輯湧進近似候選，**sp-061 出 40 題**。例如陳百強＝Danny Chan、葉蒨文＝Sally Yeh、蔡健雅＝Tanya Chua、大橋純子＝Junko Ohashi、빛과 소금＝Light & Salt、들국화＝Deul Guk Hwa、이문세＝Lee Moon Sae、糯米糰＝Sticky Rice、好樂團＝Good Band。
  - 連同 sp-059、060、062、063 共 46 題一起送審。

## pv-126～127 套用 15 張（12-23 12:30 UTC）
- **pv-126～127**（第二輪 v4 合併 60 題）：審 60、通過 15。大宗是古典，v4 規則要同一份錄音，審核比對逐軌時長：
  - Landowska《Goldberg》1945 RCA、Karl Richter《聖誕神劇》1965 Archiv、Giulini《Don Giovanni》1970 RAI 現場
  - Sviatoslav Richter《Schumann: Fantasie》1959 布拉格現場、Van Cliburn《Tchaikovsky 1》1958
  - Reiner《Pines/Fountains of Rome》1959、Reiner《Scheherazade》1960、Shostakovich 1958 巴黎自演
  - Stravinsky《詩篇／三樂章》、Furtwängler《Bruckner 8》1944、Vasks《Distant Light》Kremer
  - 非古典：Comsat Angels《Sleep No More》、Air《Air Mail》《Air Song》、Jimmy Giuffre 3《1961》（卡片本身就是 ECM 合併版）。
  - 選曲都在卡片那部作品上。Stravinsky 那張多收一首《C 大調交響曲》，選曲是《三樂章》第一樂章，沒選到它。
  - pv-check 全過。matched＝runtime＝**20,222**；沒試聽（狀態行）**2,661**。
  - 這批多是地圖 `unavailable`／YT 缺口，所以狀態行只少 1。
- **identify-artist2-r2**：12:29 時 625/722 組、找到 143 張，再合併 45 題 → pv-128（40）、pv-129（5），已送審。
- **sp-lb 深挖**：2,150 張附近 ListenBrainz 連續回錯，程式照設計每批等 1～6 分鐘、試滿就跳過。
  - 端點本身正常：單筆查詢 200、約 0.5 秒。疑似某批查詢內容觸發伺服器錯誤，放著讓它自己跳過。

## Spotify 第二十四、二十五波 97 張＋第二輪藝人目錄跑完（12-23 12:42 UTC）
- **sp-059～063**（46 題，大宗是中日韓藝人英文名）：審 46、通過 42。
  - 通過：陳百強／Danny Chan、葉蒨文／Sally Yeh、蔡健雅／Tanya Chua、大橋純子／Junko Ohashi、빛과 소금／Light & Salt、들국화／Deul Guk Hwa、이문세／Lee Moon Sae、糯米糰／Sticky Rice、好樂團／Good Band、珂拉琪／Collage、阿爆、李英宏／DJ Didilong 等。
  - 否決 4：
    - Casals 2022 單曲（第二個 ID，同理由）
    - Rozhdestvensky／Schnittke 1 號只掛作曲家的單軌，看不出錄音（unsure）
    - Chavela Vargas《La Llorona》2019 同名另編：只有兩首相同
    - Alban Berg Quartett 晚期四重奏 2005 版是 1989 現場，卡片是 1982–83 錄音室版
- **第二十四波**：計畫 60（審核通過 38＋ListenBrainz 深挖 exact 19＋藝人頁 3），寫入 **60**，讀回 60/60。
  - ListenBrainz 深挖這批是大名盤：Bill Evans《Interplay》、Monk《Big Band and Quartet in Concert》、The Who《A Quick One》、James Brown《Slaughter's Big Rip-Off》、Kool & the Gang《Live at the Sex Machine》、Leo Sayer、Loreena McKennitt《The Visit》。
- **sp-crawl7e**（MusicBrainz 藝人 ID 到 540 位）：新比對 89 張，命中 35。
  - **第二十五波**：計畫 38，寫入 **37**（另 1 張正式站已補），讀回 37/37，**累計 4,857**。
  - 年份差大的主線看過：
    - Steve Spacek《Space Shift》→ 2024《Spaceshift》：17 軌就是 2005 年原盤，含 J Dilla 合作的〈Dollar〉。
    - Louis & Bebe Barron《Forbidden Planet》→ 2015 再發：原聲 cue 同。
    - Neşet Ertaş《Zahidem》→ 1999 版：ListenBrainz 從卡片 MB 發行的曲目對過來。
- **identify-artist2-r2（v4）跑完**：722 組找到 148 張，分四次合併出 135 題（pv-125～130）。
- **剩下可重試的**：先前候選被審核否決的卡，各路徑重找一次。
  - 數量：候選遞補 27 張、羅馬拼音 10、網頁搜尋 6、第二輪藝人目錄 124 組（143 張）。
  - 一支背景 Bash 依序跑完這四支，跑完會叫醒工作階段。
- **剩餘缺口**：Spotify 約 7,061 張（不含審核中）；試聽 gapset 3,038 張（狀態行 2,586、YT 238、地圖 213、override 1）。

## PR #673 合併＋容器重啟＋pv-128～129 套用 14 張＋Spotify 第二十六波 47 張（12-23 13:25 UTC）
- **PR #673**：在 13:18 前合併成功（main＝f9222038e）。本分支已快轉到 main，後續提交另開新 PR。
- **容器重啟**：13:18 前發生。
  - 用 resume.sh 重開了 sp-mb-artists（730/3,423）和 sp-lb 深挖（2,900/3,321）。
  - 三件重啟前跑完的事，結果都還在：sp-064～065 審核、pv-128～129 審核、四支重試搜尋。
- **pv-128～129**：審 45、通過 14。13:18～13:25 UTC 之間套用 14 張。
  - 套用前主線查 Apple 曲序，確認擴充版的選曲在原盤範圍內：
    - Moroder《E=MC²》：〈I Wanna Rock You〉是第 4 軌，原盤 6 軌，加收曲在第 7、8 軌。
    - Carlos Garnett《Black Love》：同名曲是第 1 軌，替代版在第 6、7 軌。
    - Bobby Bland《Here's the Man!!!》：〈Turn On Your Love Light〉是第 3 軌。
    - Sun Ra《Cosmic Tones》：〈Moon Dance〉是第 4 軌，加收〈Twilight〉在第 6 軌。
    - Max Richter：選曲是標「(2012)」的〈Spring 1〉，混音在第 20 軌以後。
    - Riz Ortolani《Sound of Christmas》：〈Holiday on Skis〉是 12 軌中的第 7 軌。
  - Moroder 與 Garnett 這兩張只在德、英、法、義區上架，台、美、日區查不到。試聽檔 HEAD 回 200，照既有做法收。
  - pv-check 全過。matched＝runtime＝**20,236**；沒試聽狀態行 **2,659**。
- **sp-064～065**（24 題）：通過 20。
  - 主要是中日韓藝人英文名：鈴木茂、喜多嶋修、方大同、徐佳瑩、Clazziquai。
  - 也有 Weezer 綠專輯，以及 Hybrid《Wider Angle》：前 12 軌就是《Wide Angle》原序。
  - 否決 4：Casals、Chavela Vargas 的單曲版，Dixie Hummingbirds 另一張，Ellington 另一套精選。
- **第二十六波**：計畫 47（ListenBrainz exact 28＋審核通過 19），寫入 **47**，讀回 47/47，**累計 4,904**。
  - 年份差大的都是 ListenBrainz 從卡片 MB 曲目對到的再發版：Three Sounds、George Russell、Don Ellis、Guadalcanal Diary、Soulja Slim、Bernard Fevre 等。
  - 另有 10 張盤名帶版本字樣或同名短名，轉審核（sp-066）；3 張古典轉 retro（sp-067）。
- **重試搜尋**（被否決過的卡重找）：
  - 第二輪藝人目錄第三次：124 組找到 53 張，合併 46 題。
  - 網頁搜尋 4 張命中，候選遞補 1 張，羅馬拼音 0 張。
  - 合併後出 pv-131～133（49 題），已送審。

## 伍佰剩 4 張排進明天 API 第一步＋第二十七波 19 張（12-23 13:34 UTC）
- **伍佰**（店主舉例）：13:30 時讀 KV，18 張中 14 張已有連結，《單程車票》在內。
  - 缺的是《愛上別人是快樂的事》（1992）、《伍佰的Live》、《順流逆流》、《夢的河流》。
  - 公開藝人頁（Wu Bai，5H8TJITZE1sPjVR2ACzXNS）只列最新 8 張專輯，加 5 張熱門、1 張合輯。這 4 張都不在上面。
  - 公開的 discography/all 頁也只有藝人簡介，沒有專輯清單，所以只能等 API 列目錄。
  - 新增 `sp-artist-ids-priority.json`。《愛上別人是快樂的事》的卡片藝人只寫「伍佰」，截斷名單沒有這個鍵，一併放進去。
  - 12-24 01:10 UTC 排程改為：花額度的第一步先跑這個，`--max-pages=8`。
- **sp-crawl7f**：新比對 138 張，命中 9。
- **第二十七波**：計畫 19，全是 exact（藝人頁 9＋ListenBrainz 10），寫入 **19**，讀回 19/19，**累計 4,923**。
  - 年份差大的只有明田川荘之《アローン・イン・徳山》：1981 → 2019 再發，同名、單一藝人頁。
- **試聽「yt」238 張**：店主固定的 YouTube 試聽卡（gapset 的 pinned-yt），前台照常能播，不是「沒試聽」。只是沒有 Apple 條目而已，不追。

## PR #676 合併＋pv-131～133 套用 3 張（12-23 13:42 UTC）
- **PR #676**：店主核可後在 13:35 前後合併（main＝5c5c71ad2，13:35 的 `date` 讀數），本分支已快轉。之後的提交另開 PR。
  - 開 PR 時系統自動訂了 PR 動態，照店主規則已退訂。
- **pv-131～133**（被否決卡重試，49 題）：通過 3、否決 46。
  - Menuhin《Beethoven: Violin Concerto (Furtwängler)》：卡片 1953。Apple 是 BnF 轉錄的 1953 Philharmonia 錄音室版，不是 1947 琉森版。之前另外四個候選（合輯、Masur、Silvestri、只掛名 Menuhin）都已否決。
  - Menuhin《Elgar: Violin Concerto (1932)》：作曲家親自指揮的那份，公版轉錄，各樂章時長比例一致。
  - 《Evita》1976 概念專輯：Apple 標 1976 Concept Album，收〈Dangerous Jade〉等只在概念專輯的曲目。選曲〈Rainbow High〉。
  - 否決的大宗：同名精選、別次錄音、二合一。這輪重試命中率約 6%（53 張候選、通過 3），已接近見底。
  - pv-check 全過。matched＝runtime＝**20,239**；沒試聽狀態行 **2,658**。

## Spotify 第二十八波 33 張＋ListenBrainz 深挖跑完（12-23 13:46 UTC）
- **sp-066～067**（21 題）：通過 16。
  - 擴充、重製版：Amália Rodrigues《Com que Voz》2019 重製版（前 12 軌即原盤）、Zior、Bold、Stan Getz Plays Expanded、Earthling《Radar》30 週年、Jill Scott Vol. 3 Deluxe。
  - 年份或名字有出入的：Junior Delgado（盤名多一個冠詞 A）、艾福杰尼／AfterJourney、Antonio Loureiro《Só》2018 自行再發、dZihan & Kamien（2000 歐洲首發）。
  - 原聲帶：A.R. Rahman《Taal》、Preisner《雙面薇若妮卡》。
  - 否決 5：
    - Chavela Vargas 另一位歌手的同名單曲（這張卡第三個 ID）
    - Dixie Hummingbirds 精選
    - Lucho Bermúdez 另一張曲集
    - 1976 樂團《方向感》不是不插電現場
    - Jerry Lee Lewis 1979 Elektra 同名專輯：不是 1958 Sun 首張
- **第二十八波**：計畫 33（ListenBrainz exact 18＋審核通過 13＋藝人頁 2），寫入 **33**，讀回 33/33，**累計 4,956**。
- **sp-lb 深挖跑完**：重開後 1,267 張，ListenBrainz 對到 132 張、命中 31（多已在第二十四～二十八波寫入）。
- **sp-crawl7g**：新比對 24 張，命中 2。近似題 26 題出 sp-068，已送審。
- sp-mb-artists 13:45 時 130/2,706、命中 39，繼續跑。

## Spotify 自動寫入連結全面稽核（w9 起，270 張）（12-23 13:47 UTC）
- 05:00 那次抽查（sp-031～035，200 張，錯 1%）只涵蓋 w1～w8。
- w9 以後沒經審核、自動寫入的連結有 270 張，排除審核通過、古典、人工三類。這次全部出題，不抽樣。
  - 年份差大的 48 張、中日韓 11 張、其他 211 張。
- 新增 `rv-audit-sp2.py`，是 `rv-audit-sp.py` 的變體：加最小波次參數，全部出題。出 sp-069～075，走同一套 sp3 judge＋反方。
- 題目鍵是 `audit:`，sp-apply 不讀。否決的由主線照 05:00 那次的處置撤連結：`sp-audit-fix.json`＋`sp-classical-fix.mjs` 的 unlink。

## Spotify 第二十九波 20 張＋試聽第四輪重找（12-23 14:00 UTC）
- **sp-068**（26 題）：通過 21。
  - 大宗是中日韓藝人英文名或舊名：大支／Dwagie 4 張、本田竹広／本田竹曠 3 張（舊藝名；5 軌的兩張 Spotify 標成單曲）、阿川泰子 2 張、比屋定篤子 2 張、森園勝敏、人間椅子。
  - 英文名寫法不同的：Big John Patton、Tha Alkaholiks、GZA。
  - 古典轉 retro：Caroline Shaw《Orange》、John Luther Adams《Become Ocean》（單軌全曲）。
  - 否決 5：
    - Jorge Bolet Liszt 2001 選粹（unsure）
    - Dixie Hummingbirds 2006 另一張
    - Lucho Bermúdez 2019 選輯
    - 1976 樂團《愛的鼓勵》錄音室專輯
    - Layton Wu 同名單曲
- **第二十九波**：計畫 20（審核通過 19＋藝人頁 exact 1），寫入 **20**，讀回 20/20，**累計 4,976**。
  - 藝人頁那張是 Optic Nerve《Children of the Universe》：卡片 1997，Spotify 標 2012。
  - 主線查 Apple（卡片試聽來源，℗1997 Technosis）：10 軌曲名、曲序與 Spotify 逐首相同，2012 是數位上架日。
- **試聽第四輪重找**：第二輪藝人目錄 155 組找到 59 張，網頁搜尋 2 張。合併出 pv-134～135（57 題），已送審。
- Spotify sp-076（1 題）、sp-077（古典 retro 3 題）已送審。

## Spotify 第三十波 3 張（12-23 14:06 UTC）
- **sp-076～077**（4 題）：通過 3，都是古典 retro，判定為同一錄音。
  - George Benjamin《Written on Skin》：作曲家自己指揮的 2013 Nimbus 版，16 軌。
  - Attacca Quartet《Orange》：專輯層掛作曲家名。
  - Morlot《Become Ocean》：單軌全曲。
  - 否決：Lucho Bermúdez 2019《Por Siempre, Vol. 4》精選。這張卡四個 Spotify 候選都已否決，等 API 重找。
- **第三十波**：寫入 **3**，讀回 3/3，**累計 4,979**。
- sp-mb-artists：14:06 時 260/2,706、命中 87。

## Spotify 自動連結全面稽核結果（w9 起 270 張）與處置（12-23 14:14 UTC）
- **結果**：judge 接受 269，反方推翻 2，最後通過 267，不通過 3（1.1%）。與 05:00 抽查的 1% 同一水準。
- **處置**：記在 `sp-audit-fix2.json`，執行紀錄 `sp-audit-fix2-log.json` 含寫入前的值、可還原。寫入後隔 90 秒讀回，三張都對。
  - **Django Reinhardt《The Great Artistry of Django Reinhardt》（1953）→ 換連結**
    - w26 經 ListenBrainz 連到 2006 版 17 軌：1953 Clef 原盤 8 首，後面混入 9 首 1937–49 舊錄音。是公版合輯，同 MJQ《Django》前例。
    - 主線抓 ListenBrainz 對到的另外 6 個曲目 ID 的公開曲目頁，追到 2010 版 `1MVDnoyB7FvuxoVW0raJkU`：恰好原盤 8 首（Nuages … Manoir de mes rêves），台灣可播。已改連。
  - **Jerry Butler《He Will Break Your Heart》（1960）→ 撤連結**
    - w14 從藝人頁連到的同名 15 軌標 1960，但收〈Moon River〉〈Make It Easy on Yourself〉〈I Stand Accused〉等 1961–65 年歌，是精選。
    - KV 原本無鍵，封面是 w14 寫的精選封面 → 改回上架時的 CAA 原版封面（`batch-progress/c96/covers.json`）。
    - 他在截斷名單上，12-24 起 API 列目錄時再找原盤。
  - **Abdel Halim Hafez《Ya Malekan Kalby》（1973）→ 主線改判保留**
    - 反方說原 LP 只有一首，這張是 5 軌拼盤。
    - 但卡片自己的 Apple 試聽來源（843513496，℗1991 Sout El Phan）就是同一張 5 軌版：30.3 分鐘的〈Ya Malekan Kalbi〉＝原 LP 全部內容，另 4 首是同一官方廠牌 CD 的加收曲。屬規則 129 的擴充版，不是公版合輯。
    - 與 Django 案不同：那張另有只收原盤的版本。撤掉的話，連結會和店內試聽不一致。
- 兩個撤下的 ID 都記成 `prev:` 主線否決。w31 試跑計畫 0 張，確認不會被配回。
- **累計**：寫入 4,979 次。稽核撤回共 3 張（05:00 那次撤 2：Orhan Gencebay、Big Bill Broonzy；這次撤 1：Jerry Butler），換連結 1 張（Django）。

## pv-134～135 套用 5 張（12-23 14:24 UTC）
- **pv-134～135**（第四輪重找，57 題）：通過 5、否決 52。主線查 Apple 曲序，選曲都在原盤範圍內：
  - J.J. Johnson《The Eminent Jay Jay Johnson, Vol. 1》：公版重發 9 軌，1953 年與 Clifford Brown 那場。選曲〈Capri〉是第 1 軌正式版，替代版在第 7 軌。
  - Szeryng／Monteux／倫敦交響《Brahms: Violin Concerto》：1958 錄音的公版重發。第一樂章 22:00，與 Doráti、Haitink 版都不同。
  - Boulez／Pilarczyk《Pierrot lunaire》：1961–62 Domaine Musical 那份錄音的 BnF 轉錄。
  - Extreme Noise Terror《A Holocaust in Your Head》：2022 Back on Black「Original Holocaust」，1989 原錄音、不是 2011 改版。選曲〈Raping the Earth〉是第 4 軌，在原盤範圍內。
  - Django Reinhardt《on Vogue – Complete Edition》：卡片本身就是 Sony 2012 8 碟 139 軌箱盒，同一產品，所以不算規則 129 的箱盒例外。
  - pv-check 全過。matched＝runtime＝**20,244**；沒試聽狀態行比 main 少 3。
- **第五輪重找**已在背景跑：151 組、171 張，網頁搜尋 3 張。每輪都換到下一個沒被否決的候選，命中率 r3 6%、r4 9%，跑到某一輪 0 通過為止。

## Spotify 第三十一波 14 張（12-23 14:29 UTC）
- **sp-crawl7h**：sp-mb-artists 到 370/2,706（命中 138）。新比對 98 張，命中 17。
- **第三十一波**：計畫 14，全部是藝人頁 exact。主線逐張看 Spotify 曲目，都是原盤：
  - Ian & Sylvia《Four Strong Winds》：2006 Vanguard 再發，原 LP 曲序在前、多 2 首。
  - George Coleman《Amsterdam After Dark》：1989 Timeless CD，原盤 6 首。
  - Crown Heights Affair《Dreaming a Dream》：擴充版，多收 disco／12 吋版。
  - Brenda Holloway、Freda Payne、Jones Girls：原盤曲目。
  - 寫入 **14**，讀回 14/14，**累計 4,993**。
- 近似題 15 題出 sp-078、古典 retro 1 題出 sp-079，已送審。

## sp-078～079 審核＋第三十二波（12-23 14:42 UTC）
- **sp-078～079**：16 題，通過 13、否決 3。
  - 否決：
    - Kudsi Erguner《Sufi Music of Turkey》：Spotify 那張是 Süleyman 名下 1988 年 16 軌，另一張。
    - Santa Esmeralda：2000 年 3 軌單曲。
    - David Lang《the little match girl passion》：2023 合輯版，搭了 just／let me come in／Shelter，不是 2009 Harmonia Mundi 原盤。
  - 通過的多是改名或拼法不同：
    - T. P. Orchestre Poly-Rythmo、Joyce Moreno、Alim Qasımov、Garnet Silk
    - the Garifuna Collective、The Halluci Nation、REBECCA
    - Zhao Chuan＝趙傳、Bobby Chen＝陳昇、Cheer Chen＝陳綺貞
  - 也有原盤擴充再發：Steve Goodman 1999 版前 12 軌＝1971 原盤；Meat Beat Manifesto 2010 重製。
- **ALICE《ALICE VII》主線改連原版**：審核通過的是 2024「+6 / Remastered」，反方提到 Spotify 另有 1979-06-05 原版「アリス VII」`5HrJsHRstoLwH5q2TlYTTD`。主線抓公開頁核對：11 軌、台灣可播、184 區，曲目對得上。改連原版（`sp-manual-w32.json`），+6 版記成 `prev:` 否決。
- **第三十二波**：寫入 12，再加 ALICE 原版 1，讀回 **13/13**。**累計 5,005**（12＋w1–w31；ALICE 那筆走 fix 腳本，不計入 applied）。

## Spotify 第三十三波 5 張（12-23 14:47 UTC）
- **sp-crawl7i**：比對 56 張，命中 7。
- **第三十三波**：計畫 5 張，全寫入，讀回 5/5，**累計 5,010**。
- **年份差 7 年的一張**：Soweto Gospel Choir《Blessed》，卡片 2005，Spotify 標 2012、21 軌。主線比對過曲目：
  - 卡片的 Apple 試聽來源是 1565474661（℗2005 Shanachie，18 軌）。
  - 18 首裡有 16 首也在 Spotify 這張。Spotify 少〈Shewane〉〈A Place In Heaven〉〈Oh Happy Day〉，多〈Thula Mama〉〈Halleluja Hosanna〉〈Celebrate〉〈Ngingowakho〉〈La Palome〉，曲序也不同。
  - **裁定：收。** 同團、同名、核心曲目相同，看起來是同一張專輯的另一個地區版，不是合輯。Spotify 上也只有這一張《Blessed》。
- **Frank Loesser《Guys and Dolls》**：Spotify 那張是 2026 年 57 軌合輯，標成 compilation-type，已送審。
- **古典回審**：1 題，累積到下一批再一起送。

## pv-136（第五輪重找）套用 3 張＋Spotify 近似盤名稽核開跑（12-23 14:57 UTC）
- **pv-136**：第五輪重找 151 組找到 32 張，網頁搜尋 1。出 32 題，通過 3：
  - Philip Glass《Einstein on the Beach》：℗1979 Sony，Riesman 版 14 段全本。
  - Gucci Mane《The State vs. Radric Davis II》：Apple 盤名漏了 II，但 2013-12-25 發行、17 軌、曲目吻合。
  - John Williams《Rodrigo: Concierto de Aranjuez》：1965 Ormandy＋1967 Groves 併錄。
    - 選曲是〈Fantasia para un gentilhombre〉，不是〈Adagio〉。依店主「播該專輯最紅那首」的規則照 Apple 熱門星號走，不另改。
  - pv-check 全過，matched＝runtime＝**20,247**。三張都不在狀態行裡，「沒試聽」行數仍是 2,656。
- 第五輪產出只剩 9%，第六輪大概只剩個位數。藝人目錄這條路先停，改做下面的 Spotify 近似盤名。
- **Spotify 近似盤名稽核**（新工具 `sp-nearmiss.mjs`）：
  - **為什麼做**：有 3,525 張缺口卡的藝人有 Spotify ID、藝人頁也抓了，但盤名寫法不同，`titleMatch` 不放行、爬蟲也不驗。例如 Whisky／Whiskey、Calendar／Calender、Revisited／Revisted、詞序顛倒、作曲家前綴。
  - **怎麼找**：用字元 bigram Dice 相似度 ≥0.6 篩出 **301 張**。先濾掉兩類：
    - 卷號或續集號不同：Vol. 1／2、II／無、No. 5／6、Water World 3。年份數字不算；「1」與「沒標號」視為相容。
    - 泰文、希伯來文：正規化後是空字串，無從比。
  - **怎麼上線**：`rv-items.mjs sp` 新增一段，把這些出成審核題（flags `nearmiss-title <相似度>`、via `nearmiss`）。審核通過後 sp-apply 以 `review-nearmiss` 寫入，**不自動寫**。
  - 為此 `sp-crawl.mjs` 每次執行會多存一份 `sp-artist-ids-all.json`（藝人→ID 對照），流程本身不變。
- 公開專輯頁的「More by」：同一位藝人每個專輯頁都是同一組 10 張熱門（伍佰五頁實測相同），沿著它往下爬也展不開目錄。

## 近似盤名審核 sp-080～088 結果＋第三十四波 101 張（12-23 15:33 UTC）
- **sp-080～088**：297 題。judge 接受 148，反方推翻 7，最後通過 141。
  - 近似盤名 284 題：通過 130（46%）、否決 154。
  - 藝人名 10 題：通過 9。
  - 審核點名 1 題：通過。
  - 古典回審 1 題（Wicked 十週年豪華版，前 19 軌＝2003 原卡司錄音）：通過。
  - Frank Loesser《Guys and Dolls》2026 年 57 軌合輯：否決。
- **近似盤名通過的典型**：
  - 拼字差：Whisky／Whiskey、Calendar／Calender、Revisited／Revisted、Midnite／Midnight、Stricly、Women's／Woman's、VITAMIN／Vitamine
  - 詞序或前綴：Omara Portuondo、Hollie Cook、Cowboy Junkies Nomad Series Vol.4、Bud Powell Vol. 3: Bud!、Tony Scott〈…And Other Joys〉全名
  - 原盤加收再發：ザ・モップス＋2、四人囃子 一触即発＋2、Aril Brikha Revisited（前 12 軌＝原盤）、Kenny Burrell Five Spot Complete Masters（前 5 軌＝原 LP）、The Coup《Steal This Double Album》（前 16 軌＝原盤，第二碟一段現場）
  - 原文或譯名：Syrius《Az ördög álarcosbálja》、강태환《소리》＝Sorefa
- **主線抽查**：逐張看了年份差 ≥3 的 28 張，以及合輯、EP、標「Mixed Tracks」的幾張的曲目，都對得上審核理由。
  - Jimmy Witherspoon：原盤本來就是 5 首，Spotify 因長度標成 EP。
  - Ash Ra Tempel：同一錄音切段上架。
  - 笠井紀美子：卡片本身就是ヤマハホール現場盤。
  - Franco 週年第二冊：卡片就是 Vol. 2。
  - 同一個 Spotify ID 沒有對到兩張卡。
- **第三十四波**：計畫 102 張。
  - 組成：近似盤名 89、藝人名 6、藝人頁 exact 6、審核點名 1（ALICE VII 原版，與 14:41 手寫的同一個 ID，重寫一次無害）。
  - 寫入 101。另 1 張正式站已補同一個 ID，不計入。讀回 101/101，**累計 5,111**。
- **古典卡 44 張**：近似盤名審核通過，但古典卡只認「同一次錄音」的古典規則回審，`sp-classical-retro` 已出題（sp-092～093）。
- **下一批**（sp-089～093）：重跑 `sp-nearmiss`（加入專輯頁 More-by 池、每卡前三名）出近似盤名第二輪 90 題、古典回審 44、版本後綴 2（Dragon、Gregory Isaacs），共 138 題，已送審。

## sp-089～093 審核＋第三十五波 70 張（12-23 16:07 UTC）
- **sp-089～093**：138 題。judge 接受 74，反方推翻 1，最後通過 73。
  - 古典回審 44 題全過。都是作曲家卡、演奏者卡的同一份錄音或其再發，例如：
    - Furtwängler 1951 拜魯特貝九（盤名註明 1951）
    - Lipatti 1950 日內瓦圓舞曲
    - Schnabel 舒伯特全集
    - Quartetto Italiano 1966 德布西／拉威爾
  - 近似盤名第二輪 90 題：通過 26。
  - 版本後綴 2 題：Dragon《Universal Radio》Extended 通過，Gregory Isaacs《Cool Ruler》Deluxe 否決。
- **作曲家卡**（例如 J.S. Bach《The Goldberg Variations》1741、Caccini、Lili Boulanger）：依 sp3 規則，接受任一正常完整錄音。
  - Bach 藝人頁上的郭德堡只有一張 2026 年大鍵琴全曲，照收。
  - 這張卡的 Apple 試聽本來就是 unavailable，不會出現連結與試聽不同錄音的問題。
- **主線抽查**：
  - 費玉清《長江水》對到 2026 環球「台版」重製：12 首、同一批錄音，審核理由與曲目相符。
  - Thomas Köner《Nunatak》：11 首無題曲＝《Nunatak Gongamur》。
  - フランク永井「第１集」：12 首與 1964 年 SJV-1 原盤同序。
  - 沒有重複的 ID。
- **第三十五波**：計畫 70 張，全寫入，讀回 70/70，**累計 5,181**。
  - 組成：近似盤名 61、藝人名 5、藝人頁 exact 4。
- **下一批**：近似盤名門檻放到 0.5（`MIN=0.5 node sp-nearmiss.mjs`），出 247 題，多是 0.50～0.65 段。加上古典回審 7、藝人名 3、其他 2，共 259 題（sp-094～101），已送審。
  - 預期通過率比 0.6 以上那段低。審核是 judge＋反方兩道，錯放率照稽核約 1%。

## sp-094～101 審核＋第三十六波 38 張（12-23 16:33 UTC）
- **sp-094～101**：259 題。judge 接受 43，反方推翻 2，最後通過 41。
  - 近似盤名（0.50～0.65 段為主）247 題：通過 30（12%），比 0.6 以上那段（46%）低很多，照預期。
  - 古典回審 7 題全過。
  - 藝人名 3 題：通過 2。
- **主線抽查**：
  - Shape of the Rain 豪華版 61 軌：前 10 首＝1971 Neon 原盤曲序，後面是加收曲。依規則 129「同一張的擴充版」收。
  - つのだひろと体力バンド《サマー・サンバ》：Spotify 標成單曲，但兩軌各 27～30 分鐘，就是 1979 年 Aketa's Disk 原盤一面一首。收。
  - Ronnie Foster 與 Bobbi Humphrey 的《Live at Montreux》：各自對到 Blue Note 1973 蒙特勒系列中自己那張，ID 不同。
  - The Meditations《Message from》：盤名被截，9 首＝首張原盤曲序。
- **第三十六波**：計畫 38，全寫入，讀回 38/38，**累計 5,219**。
- **下一批 sp-102～104**：84 題，已送審。
  - 近似盤名第三輪：前兩名被否決的卡改問第三名，另加 sp-listings 新來的候選。
  - 古典回審 8、藝人名 4、自題年份差 1（初山博《スマイル》）。
  - 近似盤名池已經快見底。這輪通過率如果再降到個位數，就停在這裡，等 12-24 API 列完被截斷藝人的完整目錄再跑一次。

## sp-102～104 審核＋第三十七波 25 張（12-23 16:59 UTC）
- **sp-102～104**：84 題。judge 接受 23，反方推翻 2，最後通過 21。
  - 近似盤名第三輪 70 題只過 7（10%）。照 16:33 的約定，近似盤名到此停，等 12-24 API 列完被截斷藝人的完整目錄再跑。
  - 古典回審 8、藝人名 4、審核點名 1、自題年份差 1（初山博《スマイル》2019 復刻）全過。
- **主線抽查**：
  - Queen《Queen》→《Queen I (2024 Mix)》：2024 年用原始多軌重新混音的官方版，原 10 首同序，另補回〈Mad the Swine〉。反方查到 2011 舊版 ID 已沒有可播市場，收。
  - Kleiber《費加洛》33 軌：曲目註明 Basilio 由 Murray Dickie 演唱，與 1955 Decca 卡司相符，是全劇不是選段，收。
  - Furtwängler《指環》RAI 1953：Warner 2022 版 310 軌，與試聽已核可的版本同一張，收。
- **第三十七波**：計畫 26，寫入 25，正式站已補 1，讀回 25/25，**累計 5,244**。

## Spotify 第三十八～四十波 26 張（12-23 18:31 UTC 前）

- w38（18:00 UTC 前）：公開頁第 7o 輪 8 張，逐張核對曲目後寫入，讀回 8/8。
- w39（18:13 UTC）：公開頁第 7p 輪 6 張（Captain Beefheart《Doc at the Radar Station》、Bob Dorough《Too Much Coffee Man》、George Robert《Wingspan》、
  Arturo O'Farrill《Legacies》、Blue Lab Beats《Blue Eclipse》、Sunaga t Experience《STE》），曲目逐張對過，讀回 6/6。
- w40（18:29 UTC）：sp-105／106 審核 23 題（judge＋反方）收 12、反方推翻 2。主線逐張過目，12 張都留：
  小林幸子《おもいで酒》、Nina Hagen Band 同名作（Spotify 掛名 Nina Hagen）、柴田聡子《Your Favorite Things》、石橋英子《Antigone》、黃宇寒《有時有日》
  （數位版 2019-12、卡片寫 CD 年 2020）、煙雨飄渺《霧島》、Vast & Hazy《求救訊號》、しばたはつみ《Singer Lady》（2025 重製）、
  Donald Byrd《At the Half Note Cafe, Vol. 1》（2015 重製、單獨的第一集）、Parris Mitchell《Life in the Underground》（2012 數位重發被標成合輯，曲序同原盤）、
  Tiao Phün Muang《Laos》、Charles Munch《Saint-Saëns: Symphony no. 3》（古典，四軌單曲版＝1959 RCA）。
  擋得好的：蘇打綠《蘇打綠》→ Spotify 那張是 2024《夏／狂熱（蘇打綠版）》重錄；Art Blakey《Meet You at the Jazz Corner》→ 第一、二集合併版（二合一）。
  讀回第一次 11/12（Donald Byrd 還沒到），45 秒後 12/12。**累計 5,270 張（w1–w40）**。

## Apple 試聽：骰子比對第二輪（identify-dice --pass=2，12-23 19:48 UTC 跑完）

- 2,361 張跑完中 23 張（iTunes 查 8,815 次、403 零次）。`--merge` 併入 23 列（17 列取代舊列、舊列封存）。
- `rv-items pv` 出 21 題（pv-143；這次掃描另略過 309 列明顯不符的候選，不出題），照 v4 規則送審（wf_cb1403b8-ef6）。
- **pv-143 審完（20:06 UTC 收）**：收 5、反方推翻 0、退 16。主線逐張看過，5 張都留：
  Maynard Ferguson《M.F. Horn》＝Apple《M.F. Horn, Volume 1》（6 軌，後來出續作才補編號）；Pierre Akendengué《Africa Obota》＝Apple JP《Afrika obota》單張 9 軌；
  T-Bone Walker《I Get So Weary》＝Oldays 復刻《I Get So Warry》（盤名錯字；16 軌＝原盤 12＋加收 4，pv-plan 挑的〈Here in the Dark〉是第 1 軌、在原盤段）；
  Lee Konitz《Plays With the Gerry Mulligan Quartet》＝同批 1953 錄音的公版重發；The Great Jazz Trio《Direct From L.A.》＝Apple 標成 EP 的 4 首直刻盤。
  退的 16 張以「作品卡不替它挑錄音」（Bolero、平均律、Dohnányi）與「不同錄音／不同作品」為主，都該退。
- pv-plan → pv-apply（20:07 UTC 前）：Apple 索引 20,279 → **20,284**；狀態行再拿掉 3 行（共 23）；YouTube 索引裡 2 張改由 Apple 播（pruned 2）→ **795 張**、狀態行 youtube 691。
  pv-check 不變量全 0、previewHead 40/40、youtubeWithApple 0。

## Spotify 第四十一～四十四波 17 張（12-23 19:29 UTC 前）

- w41（18:34 UTC）：公開頁第 7q 輪只多 1 張：Integrity《In Contrast of Sin》（1990、8 軌，含兩首 demo 加收曲，同一張的擴充版）。
- w42（19:09 UTC）：蘇芮《蘇芮專輯》→《搭錯車(電影原聲大碟)》，主線審核題 sp-107（理由見 YouTube 節第三批）。
- w43（19:26 UTC）：公開頁第 7r 輪（MusicBrainz 藝人 ID 查到 1,750/2,706 時跑，這輪查了 41 張卡）中 15 張，14 張盤名、年份完全相同，曲目逐張對過。
- w44（19:28 UTC）：剩下 1 張 Pata Negra《Blues de la frontera》→《Blues de la Frontera (Remasterizada)》被規則送審，主線看曲目：
  9 軌（〈Bodas de Sangre〉〈Pasa la Vida〉〈Camarón〉〈Lunático〉…）就是 1987 原盤，Remasterizada 只是重新母帶，收（sp-108）。
- 四波讀回 1/1、1/1、14/14、1/1。**累計 5,287 張（w1–w44）**。
- w45（20:14 UTC）：`sp-crawl`（log 7s，MusicBrainz 藝人 ID 又多了一批）做完 28 張、命中 8；sp-apply 寫 6 張
  （Motherjane《Maktub》、BrandNew Sunset《Welcome Home》、Lomosonic《Anti-Gravity》、Silent Scream《Lost and Found》、The Caulfield Cult《Cult》、Jazzyfact《Lifes Like》，曲目逐張看過），
  讀回 6/6，累計 5,293 張（w1–w45）。另 2 張 Spotify 標「合輯」類型的（José Mercé《Aire》、Exists《Exist》）送審，
  和 `rv-items sp` 同時撈出的 13 張藝人名寫法不同的（鳴瀬喜博＝Yoshihiro Naruse 之類）一起出 sp-109（15 題，wf_2e9a319a-b0e）。
- **sp-109 審完（20:29 UTC 收）**：收 15、反方推翻 0。主線逐張看過都成立：藝人名只差語言或舊團名（Rock Machine＝Indus Creed 改名前）、
  Spotify 類型標錯（松風鉱一 6 首整張 LP 標 SINGLE、Cecil Taylor 整場切兩段標 SINGLE、José Mercé／Exists 原盤數位重發標合輯——曲序與原盤相同）；
  Fat Jon《Wave Motion》數位版 12 首（反方說原盤 14 首中對上 12 首，是同一張少兩首）、Melingo 多一首 remix，都還是那張。
- w46（20:29 UTC）：sp-109 的 15 張寫入 KV，讀回 15/15，累計 5,308 張（w1–w46）。
- w47（20:32 UTC）：`sp-crawl`（log 7t）做完 16 張、命中 8；寫 6 張（Rita Marley《Who Feels It Knows It》、Tarnation《Gentle Creatures》、Faru《Through Darkness Comes Light》、
  Psyche《Unveiling the Secret》、Eric Lau《New Territories》、Dirty Beaches《Stateless》），20:33 第一次讀回 Dirty Beaches 還沒到（寫入後不到一分鐘），20:34 再讀 6/6。
- w48（20:33 UTC）：Gabriels《Angels & Queens》（2022）被規則送審的是 2023 年 26 軌《(Deluxe)》；卡片 Apple 對應是《Angels & Queens – Part I》，
  主線改接 Spotify 的《Angels & Queens - Part I》（2022-09-30、7 軌；sp-110，via main-line）。先前 sp-018 退的同名 1 軌單曲封存成 prev。讀回 1/1。
  累計 5,315 張（w1–w48）。
- w49（20:45 UTC）：`sp-crawl`（log 7u）做完 10 張、命中 3；寫 Damon Wild《Colortheory》、Monophonics《Sage Motel》，
  加 Jim Williams《Possessor》（規則送審的「(Original Motion Picture Soundtrack)」後綴；卡片 Apple 對應就是同名原聲帶，主線收，sp-111 via main-line）。
  讀回 3/3。**累計 5,318 張（w1–w49）**。

## YouTube 試聽：沒有 Apple 試聽的卡改掛 YouTube Music（12-23 17:29 UTC 起）

店主：「然後確保所有專輯都能試聽 可以掛上yt音樂連結（照之前的方式 避免掛到live版之類的）」。

**範圍**：3,046 張（狀態 unavailable 2,581＋地圖未配上 197＋YT 固定連結但沒有 Apple 試聽 234＋三盲鼠 disabled 33＋override 1）。
三盲鼠 2026-07-22 店主曾指示「維持不處理試聽」；這次「所有專輯」優先，但三盲鼠一律送審（tbm-disabled 旗標），不直接收。

**來源＝之前的方式本身**：正式站 Worker `/yt-music-link`（07-18 起：OLAK 官方專輯清單 → ≥20 分鐘 Full Album 影片；最紅那首＝Data API 依觀看數）。
- 17:03～17:07 UTC 實測：這台容器（GCP 美國出口）直接搜 music.youtube.com，五次重試同一查詢都拿到沒有專輯列的降級頁；
  watch 頁回 LOGIN_REQUIRED（「確認你不是機器人」）；播放清單頁時而整張藏起（同一清單同一分鐘內一次 6 首一次 0 首）。
  ＝被 YouTube 當機器人。**不繞過**，改打 Worker（從 Cloudflare 搜，結果快取 30 天，也順便替前台預熱）。
- 更正 12-23 稍早的判斷：「播放清單頁不帶 gl=TW 會把整張藏起來、帶了就看得到」是錯的，是上面那個機器人降級的隨機結果，跟 gl 無關。
- Worker 間隔 2.5 秒、併發 2；每找到一張清單用 1 單位 Data API（videos.list），全跑約 1,500 單位，佔每日 10,000 的 15%，不影響正式站。
- 本機只另打 oEmbed（官方公開端點）確認最紅那首存在、可嵌入、頻道名；Spotify 對照組讀 KV 現值＋公開專輯頁，不花 Spotify API 額度。

**Worker 的比對太寬，收不收由本機 yt-classify.mjs 決定**（試跑 217 張看到的錯配）：
自我同名卡配到 Best Of（Supertramp、Caravan、Jacques Dutronc）、別張（Björk→Post、Panda Bear→A ? of WHEN、Drunks with Guns→Second Verses）；
「Songs by Sinatra」→「Christmas Songs by Sinatra」；Spinetta《Artaud》→「Presentación ARTAUD (En Vivo…)」現場版；
KLF《The White Room》→ 2021「Director's Cut」；Adam F《Colours》→「Colours Revisited」；二合一清單的最紅那首來自另一張（Dead Kennedys 的 Nazi Punks Fuck Off）。
- 直接退：候選標題比卡名多出 live／en vivo／ao vivo／concert／sessions、精選字樣（best of／hits／collection／selection…）、
  重錄／Revisited／Director's Cut、remix／instrumental、Christmas 等；類型是 Single 而卡不是；二合一而最紅那首不在 Spotify 那張的曲目裡；
  整張影片標題拿掉一次藝人名後找不到盤名（擋自我同名配錯）。
- 直接收：Worker 專輯清單、盤名同名或只差版本字樣、藝人對上（含 artist-romanization 別名與「X - Topic」頻道）、類型 Album、
  沒有其他旗標、年份差 ≤1——年份差較大時要「最紅那首確實在 Spotify 那張的曲目裡」才放行（重發版）。
  7 月店主覆核過的固定連結：只要不是自我同名、沒有標題對不上或版本字樣就收（年份差視為重發）。
- 其餘送審（judge＋反方，40 題一批，不用網搜）。最紅那首的曲名對 Spotify 曲目時，文字系統不同（Spotify 公開頁給片假名）就不算數，
  古典曲名的「作曲家：」前綴先拿掉（Pärt: Spiegel im Spiegel）。

**播放器（dip-player.js v=59）**：
- 新索引 `data/youtube-preview-runtime-v1.json`（鍵同 Apple 索引；值＝[清單 ID, 最紅那首 ID, 秒數, 曲名]，整張影片第 1 欄空）。
- 順序：固定 Apple 檔 → Apple 索引 → YouTube 索引（不再即時搜 Apple；這些卡都查過）→ 兩份都沒有的舊卡照舊即時查 Apple。
  YT 固定連結的卡：Apple 索引有就播 Apple，沒有就播 YouTube（同清單借索引的最紅那首，不同清單照固定連結從第一首播）。
- 7 月 23 日「YT 卡一律靜音」的原因是 iframe 音量控不了、沒有淡入淡出（07-21 iPhone 實機）。店主這次明說要掛 YT，所以恢復播放；
  桌機有淡入淡出，iPhone 沒有、而且每次造訪第一次要點一下解鎖（代碼 Y2，提示「再點一次」）。對戰／Roguelike（itunes-only）照舊不播。
- 一律只播 30 秒（沒有最紅那首的清單也是 30 秒就停），與 Apple 試聽同長。
- 狀態檔新值 `"youtube"`：前台照常顯示試聽鈕；對戰／Roguelike 跳過；唱片櫃預抓不做即時查。pv-apply 每次重建狀態檔後會重新套上，
  Apple 之後配上的卡自動拿掉（Apple 優先）。verify-album-onboarding 把 youtube 視同已處理 unavailable／disabled。
- 無頭測試 yt-player-test.mjs（Chromium＋假 YouTube API）15/15。
- **17:30～17:38 UTC 主線自查補的**：
  - YT 固定連結卡只在 YouTube 索引收錄（複驗通過）時才播；複驗退掉的固定連結照舊靜音（YT-MUTED）。
    例：Claudio Arrau《Beethoven: Piano Sonatas》的固定清單是 2020 年 Urania 六首選輯（審核員指出）——這種不能因為「店主 7 月釘過」就放行。
  - `unlock()` 沒指定 youtube 時才順手解鎖 YouTube；對戰／Roguelike 明寫 `youtube:false`，一律不碰（測試覆蓋）。
  - 唱片櫃預抓遇到 "youtube" 卡：不做即時查詢，只在背景建 YouTube 播放器（iPhone 第一下就解鎖得到）。選歌結果頁補 Y2「再按一次」提示。
  - 頻率光譜頁（dip-tune-fly）不改：它靠小表裡的 Apple 直連網址即時出聲，YouTube 卡照舊當沒有試聽。星圖電台（dip-tune）會播 YouTube（桌機有淡入淡出）。
  - Apple 管線的檢查同步改：`gapset` 把 "youtube" 當成仍缺 Apple（之後配上 Apple 就換回 Apple）；`pv-check` 的 dropped 不把
    unavailable→youtube 算成誤刪，另加 `youtubeWithApple`（必須 0）；`inventory` 把 youtube 算進 status-unavail。
  - 找不到的卡：第一輪跑完 15 分鐘以上補問一次（`--retry-none`），再用 artist-romanization 的羅馬字藝人名問一次（`--alias`；17:38 時 188 張找不到裡 32 張有別名）。
    比對規則不變，只換查詢字串。
    18:21 UTC 再加一道 `--spname`：還是找不到、卡片已連上 Spotify、而 Spotify 上的藝人名或盤名寫法不同的，改用 Spotify 的寫法問
    （YouTube Music 與 Spotify 多半吃同一份發行商資料；例：Charlie Parker → Charlie Parker Quintet、Fela Ransome-Kuti and the Africa '70 → Fela Kuti、
    今田勝カルテット《Now!!》→ 今田　勝四重奏団《ナウ!!》）。18:20 時找不到的 835 張裡只有 45 張連上 Spotify、32 張寫法不同——缺口卡多半 Spotify 也沒有。
- **批 1 審核（yt-001～004，121 題，wf_eb1d6ea1-fbf）**：收 100、退 21、反方推翻 0。主線逐題看過 100 個收的，都留：
  - Terry Riley《In C》《Cadenza on the Night Plain》最紅那首來自「Garrett Mendelow - Topic」頻道——曲長、曲名都對得上，收。
  - Ed Sheeran《+》是樂迷上傳的整張影片（50:00）；Coil《ANS》是標「bootleg」的同一份錄音上傳；
    Flipper's Guitar 是樂迷自製的重製版音檔；Coil《The Angelic Conversation》是店主 7 月釘的使用者清單——都是同一份錄音，收。
  - 退的 21 張裡有 5 張是**店主 7 月釘的 YouTube 固定連結本身就錯**（album_overrides，雲端寫不了，留給店主改）：
    Claudio Arrau《Beethoven: Piano Sonatas》（Urania 2020 六首選輯）、George Lewis（同名不同人）、Jean-Claude Vannier（2025 年曼陀林新專輯）、
    Steve Lacy《Dreams》（套裝盒）、Zoot Sims《Zoot Sims in Paris》（審核員無法確認）。這五張照舊 YT-MUTED。
- **程式碼審查（wf_a6d0d630-f00，資料管線＋頁面整合兩組，反方複驗）抓到、18:10 UTC 前已修的**：
  - 固定連結鍵：album_overrides 的文件 ID 斜線換連字號，`yt-resolve`／`yt-build`／`gapset` 原本直接拼 `artist|album`，
    23 張含斜線的固定卡（Pat Metheny《80/81》、Kempff《Schumann: Kreisleriana / Fantasie》…）被當成沒釘。改鍵後這 23 張用固定連結重解（`--redo=yt-redo-slash.json`，resume.sh 已接）。
  - 狀態退回：轉成 "youtube" 前的原值記在 `yt-status-prev.json`，退回時照原樣（三盲鼠回 disabled、原本沒有狀態行的就刪行），不再一律寫 unavailable。
    三盲鼠重解時沿用 disabled 原因（狀態改成 youtube 後 gapset 會當一般缺口，tbm-disabled 旗標不能因此掉）。
  - 分類規則收緊：固定連結的標題只要不是「完全相同／只差版本字樣」就送審（`pinned-adds-live` 等版本字樣、`pinned-title-unknown`），不再因為店主釘過就直接收；
    古典卡（seed 類型含 classical）一律送審（同 pv-risk：同一位演奏家同曲目常有好幾次錄音）；年份差只放行「YouTube 那張比卡片晚」且非古典；
    「(2010 Version)」這種年份與卡片差兩年以上的版本字樣、「New Version」算重錄（同年的「(1985 Version)」不算，Cadenza 那張照收）；
    二合一另認分號「A; B」；現場字樣補 ライヴ／実況／现场／演唱会／实况；藝人層級只認「頻道名完全相符」，部分相符（Beyond→「Beyond Bps」）要審。
  - 審核退過的列，規則改了變成 auto 也不收；審核結論綁定當時審的來源（`u`），來源換了（重解、固定鍵修正）就重審。
  - 18:20 UTC 前再收緊（反方複驗指出 18:02 那版仍漏）：重錄版的曲名照舊，「最紅那首在 Spotify 那張的曲目裡」擋不住——
    Chrisye《Badai Pasti Berlalu》1977 卡配到 1999 年同名專輯（應是 Erwin Gutawa 重錄版）就這樣成了 auto。
    改為：年份差只在 **1～10 年**內放行（再久一律送審，審核員認得出知名重錄）；最紅那首曲名帶「(Re-Recorded)」「Re-recording」「(Taylor's Version)」「(New Version)」也送審。
    auto 49 → 38，索引 148 → 137 張（退出的 11 張轉送審，不是退件）；狀態行照 `yt-status-prev.json` 還原（unavailable 7 張、刪行 4 張）。
  - 播放器：`unlock()` 只在真的手勢裡解鎖 YouTube（index 的抽卡流程會在 await 之後、手勢外呼叫，那時起播既解不了 iOS 的鎖、又會搶桌機音訊焦點）；
    解鎖沒真的起播就允許下次手勢再試。對戰／Roguelike 的出牌 `unlock({youtube:false})`、預熱 `warmAlbum({prefer:'itunes-only'})`，完全不碰 YouTube。
  - 狀態 "youtube" 的卡在播放器端視同固定來源：YouTube 索引一時載不到也不退回即時 Apple 搜尋（只會配到別張），回 S11；`warmAlbum` 遇到這類卡不做即時 Apple 查詢與下載
    （index 抽卡時的預熱原本只排除 unavailable／disabled）。
  - Apple 優先的保證：播放器的 Apple 索引 1.2 秒內沒載完時會先查 YouTube 索引，所以 **YouTube 索引本身不收 Apple 有的卡**——`yt-build` 建檔時排除，
    `pv-apply` 每次套用後再 `pruneYoutubeMap()` 拿掉 Apple 新配上的卡。
  - 改藝人名的六處連動清單（scripts/apply-pub-fix-cards.mjs）補第 7 處：YouTube 索引（改名後重跑 yt-build）。
  - 無頭測試加到 20 題（狀態 youtube 索引沒收→S11 不即時查、youtube 卡預熱不查 Apple、iPhone 手勢外 unlock 不解鎖），20/20 通過。
  - 播放器第三組（18:17 UTC 前修）：
    - 被取代的 YouTube 請求 6 秒逾時後會對共用的 iframe 送暫停，把新請求正在播的那首停掉 → 失敗收尾只在仍是當前請求時才動 iframe。
    - 桌機／Android 不必解鎖就能播；播放中再點任何東西（unlock）會被當成「解鎖」：起播 160 ms 後暫停，把正在播的試聽停掉
      → iframe 已在播就只記成已解鎖、不動它；試聽真的起播也記成已解鎖。
    - 沒有最紅那首的清單（從第一首播）和 YT 固定連結唯一的 30 秒截止綁在請求編號上，之後的請求若在起播前就失敗（S11、YT-MUTED）會一路播下去
      → 30 秒收尾改綁 YouTube 換曲代號（youtubeGeneration）。
    - iframe 被外部停掉（別的 App 拿走音訊焦點、按了 iframe 的暫停、播到結尾）狀態仍顯示播放中 → 監聽 onStateChange，400 ms 後確認仍停著就收成 stopped；
      **頁面在背景時被停＝被系統中斷，比照 Apple 試聽撤回自動播放**（11-05 店主「換回網頁時串流就停了」那條規則，YouTube 也要守）。前景被停只收狀態、不撤回。
    - iPhone 上 YouTube API／播放器建不起來時會永遠回 Y2「再點一次」→ 確定建不起來就回 Y0；API 逾時每個呼叫端都有（原本只有第一個）；
      索引載入失敗 60 秒內不重抓（原本每次預熱都重抓）。
    - 不修（既有行為）：Apple 索引載入失敗不重試、1.2 秒逾時當成沒有——YouTube 索引已不收 Apple 有的卡，最壞只是退回原本的即時 Apple 查詢。
    - 淡出停止（stop fade）期間若有新請求在起播前就失敗，綁請求編號的收尾不會跑，iframe 一直播（iPhone 上連音量都降不下來）→ 淡出結束的暫停也改綁換曲代號。
      被取代的舊請求不再把 Y0／Y2 寫進新請求的失敗代碼。
- **第三批審核（yt-009～012，wf_3097421f-2b1，19:05 UTC 收）**：224 題，judge 收 172、反方推翻 3 → 收 169。主線逐張過目：
  - 推翻的 3 張照反方：RCサクセション《ラプソディー》→《ラプソディー ネイキッド》是 2005 年拿掉疊錄的完整版混音，不是 1980 原 LP；
    David Murray《Flowers for Albert》93 分鐘影片（原盤 4 首約 40 多分鐘）；The Trees《The Christ Tree》→ 2014《The Trees perform…》曲長不符。
  - **蘇芮《蘇芮專輯》主線查證後收，而且連帶修了 Apple 與 Spotify**：審核收的是《搭錯車(電影原聲大碟)》，跟 10 月連結稽核、v4 審核「兩張不同」的判法衝突。
    查證：卡片上線簡介寫明《蘇芮專輯》就是電影《搭錯車》原聲大碟（蘇芮首張，1983 飛碟），英文維基《Su Rui (album)》同；
    Apple（1442650434）與 Spotify（2AQ337ErV5A0XgMXcYoVwO）那張都是 1983、10 軌，〈一樣的月光〉I／II、〈是否〉、〈請跟我來〉都在。
    → 先前兩次判錯，原因是把「通稱」與「發行名」當成兩張。pv-verdicts 改 accept（原理由保留在後面），Apple 試聽恢復（挑歌〈一樣的月光 I〉，Apple 星號）；
    Spotify 以主線審核題 sp-107 寫入（第 42 波，讀回 1/1）。11 月 Spotify 補洞用「蘇芮 蘇芮專輯」搜尋，盤名對不上才漏掉。
  - Lula Côrtes e Zé Ramalho《Paêbirú》→《Paêbirú (Produção 1976)》2019：最紅那首是「土」面整面（Trilha de Sumé／Culto à Terra／Bailado das Muscarias），
    三段曲名就是已連 Spotify（2003，拆成 14 軌）的前三軌，盤名、藝人相同，收（2019 這版把「土」面三段合成一軌）。
  - 其餘收的看過沒有疑點；二合一（William Bell、Joe Tex、The Emotions、Swans、Chrome、Irène Schweizer、Ruhi Su ×2、Maitreya Kali、Clark Sisters、Karajan、de Peyer）
    最紅那首都在卡片那半張。
- **第二批審核（yt-005～008，wf_9a028160-952，19:19 UTC 收）**：224 題，judge 收 114、反方推翻 7 → 收 107；退 80、存疑 30。主線逐張過目，107 張都留。
  - 推翻的 7 張照反方，其中 4 張是同一個道理：**專輯對、但最紅那首不是卡片那首曲子**（Vengerov 卡是蕭士塔高維契、最紅的是普羅高菲夫；
    Capuçon 卡是大提琴協奏曲、清單從小提琴協奏曲第一首播；Järvi 卡是第二號交響曲、最紅的是序曲《Excelsior!》；Nott 卡是《安魂曲》、清單第一首是別人指揮的《漢堡協奏曲》）。
    比照二合一的規則（試聽要落在卡片那半張）：古典卡以作品命名的，試聽要落在那首作品。
    另 3 張：Alessandrini 是 1997 年先出的第八冊單張、不是 2006 三碟全集；Barbirolli 馬勒九看不出是 1964 EMI 錄音室版；Arditti《Scelsi Collection, Vol. 5》看不出演奏者。
  - 收的以店主 7 月釘的古典清單為主（作曲家卡照 v4 規則收任何完整錄音），其餘是整張影片與重發版，沒有疑點。
- **「找不到」重問（--retry-none）19:55 UTC 主線停掉**：19:38 起跑，重問 418/1,872 張只多找到 1 張（Ananda Shankar《Ananda Shankar and His Music》整張影片，送審）、錯誤 0、被擋 0。
  Worker 正常回應，「找不到」是真的找不到，不是暫時性失敗；剩下 1,454 張照這比例估計約再中 3～4 張、約 60 分鐘（17 分鐘 418 張），不值得佔住 Worker。
  直接接 `--alias`（羅馬字藝人名，73 張）→ `--spname` → `--short`。retry log 最後一行寫 `retry-none stopped`，resume.sh 認這行當作跑完（不會重開）。
  要補跑剩下的：把那行刪掉再跑 resume.sh，或直接 `node yt-resolve.mjs --retry-none --conc=2`。
- **主解析跑完（19:22 UTC）**：3,046 張找到 1,143、自動 123，127 分鐘。卡名帶斜線的 12 張另外重問（12 張都找到，全數送審）。
  新題 422 題切成 yt-014～021；yt-013（7 題）一併送。審核提示加兩條（wf 腳本 media-gaps-review-yt3）：
  (1) **以作品命名的卡，最紅那首（沒有就第一首）要是那首作品的樂章**，不是同張別曲；(2) short-query／spotify-name-query 是用替代寫法查到的，要確認不是只是同名短標題的別張。
- **yt-013（7 題，wf_07495485-f1a，19:33 UTC 收）**：收 6、反方推翻 0、退 1（St. Christopher《Bacharach》配到 Christopher Scott 1969 年的 Moog 翻奏碟）。主線逐張看過，6 張都留：
  Stan Tracey《The Return of Captain Adventure》——兩關審核都說是同一場 1975 年 100 Club 錄音的 2006 擴充版，最紅那首〈Captain Adventure〉10:42 對上原盤 B2；
  Social Tension《It Reminds Me of Macbethia》——兩關都說是 Musea 的二合一、前五軌是完整原盤，最紅那首〈Go On My Way〉是原盤 A1；
  其餘 4 張是標題寫明藝人與盤名的整張影片（審核代理比對的原盤長度都對得上）。
- **yt-018～021（198 題，wf_bc139128-f90，19:52 UTC 收）**：judge 收 174、反方推翻 5 → 收 169；退 22、存疑 2。主線逐張過目，169 張都留。
  - 推翻的 5 張照反方，4 張是**影片長度對不上原盤**（反方的理由）：Nadja《Corrasion》78 分鐘，反方說是 2007 年重錄的擴充版（原盤 4 首約 52 分鐘）；
    Nadja《Bliss Torn From Emptiness》影片自標 PFL-031，反方說是 2008 年重錄版；Welle: Erdball《Der Sinn des Lebens》76 分鐘，反方說原盤約 62 分鐘、多出的來源不明；
    Russolo《Die Kunst der Geräusche》影片 24 分鐘，反方說原 CD 約 40 分鐘。另 1 張 Bergendy《Jazz》，反方說最紅那首〈At Last〉是數位版加收曲、不在原盤。
    整張影片是隨機播 30 秒，長度對不上就可能播到別的東西，照反方退。
  - 收的以整張影片為主（雷鬼 showcase、羅馬尼亞 Electrecord 爵士系列、東德與波蘭爵士、噪音、氛圍、毀滅金屬），標題都寫明藝人與盤名，長度沒有明顯對不上；
    另有官方清單 Mohn、24HERBS（廿四味）、AUX 88《Counterparts LP》、Matthew Shipp《Circular Temple》2023 上架版（掛名 William Parker、Whit Dickey）、Braxton《Series F》法文盤名重發等。
  - 退的 22 張主線看過標題，都該退（例：Grouper 同名首作配到與 Inca Ore 的分輯、Sissy Spacek 同名首作配到與 K2 的分軌盤、Mantra 配到 Mikhashoff 與 Bevan 的另一演出）。
- **yt-014～017（224 題，wf_2b2675d5-ab5，19:57 UTC 收）**：judge 收 180、反方推翻 1 → 收 179；退 39、存疑 5。主線逐張過目，179 張都留。
  - 推翻的 1 張：Paul Jackson《Black Octopus》影片 47 分鐘，反方說原盤直刻 LP 約 27 分鐘、多出的是 2000 年 CD 加收的他處錄音（後來用限縮取段收回，見下條）。
  - **二合一清單逐張用資料核對最紅那首屬哪半張**（Ruhi Su《Pir Sultan Abdal》的審核理由說「22 軌、第 13 軌」，存的解析列沒有曲目，我先改判退，
    再查到本機 `identify.jsonl` 有同一張二合一的 Apple 22 軌曲序：前 11 首是 Karacaoğlan 的情詩（〈Ela Gözlerini Sevdiğim Dilber〉…）、
    後 11 首是 Pir Sultan Abdal（〈Gelin Canlar Bir Olalım〉〈Yürü Bire Hızır Paşa〉），最紅那首第 13 軌——審核是對的，撤回改判、收）。
    同法核對歷來收的二合一：Clark Sisters〈A Praying Spirit〉、Maitreya Kali〈Ice and Snow〉都是第 1 軌（前半＝卡片那張）、
    Ruhi Su《Seferberlik…》〈Kiziroğlu〉第 7 軌（前 10 首是戰爭歌謠、後半是 Yunus Emre）；The Dicks〈Cities Are Burning〉本機沒有曲目，
    網搜 Wikipedia《These People》曲目第 7 首就是它。其餘二合一的最紅那首在卡片的 Spotify 曲目裡（hlInSp）或就是卡片同名曲。全數成立。
  - Schwarzkopf《Lehár: Die lustige Witwe》（卡片 1966，沒有 Spotify、沒有 KV）：最紅那首是 Eberhard Wächter 唱 Danilo；
    兩關審核都說她 1953 年 Ackermann 版的 Danilo 是 Erich Kunz、這是 1962–63 年 Matačić 版。卡片年份 1966 不會是 1953 版的首發年，留。
- **整張影片是擴充版（加收曲）的，限縮隨機取段範圍（主線，20:01 UTC 前定）**：播放器在影片 [10 秒, 長度−40 秒) 隨機起播 30 秒，
  加收曲（demo、單曲、同場另錄）照慣例排在最後，擴充版影片隨機取段就可能播到原盤以外的東西。
  → 審核理由寫明「原盤＋加收曲」的整張影片 15 張（Rapeman、Horace Silver《6 Pieces of Silver》、Lombard、Modern Jazz Playboys《Show Case》、
  The Willard、Z.O.A、Muslimgauze、Kyle Creed、Evan Parker《Six of One》、Steel Mill、Midas、Agape、Denise LaSalle、パパイヤ・パラノイア、
  Lightyears Away / Thundermother），在 `yt-verdicts.json` 標 `cap: 0.55`；`yt-build` 把索引的秒數存成「影片長度×0.55」，
  30 秒只會落在前 55%（審核估的加收比例最高約四成）。不用改播放器。審核理由說影片長度就等於原盤的（Pablo Picasso、Company、GZA 等）不標。
  - **20:19 UTC 前回頭掃歷來被退的「加收曲」案**（理由提到加收／擴充／bonus 的 11 張）：清單類的最紅那首本身是加收曲，限縮取段幫不上；
    整張影片 6 張裡，Nadja（2007 重錄版）、David Murray（93 分鐘的整場演出，原盤 4 首不一定在前段）、High Rise（'84–'87 加收版）、Madball（併輯 CD，原 EP 只佔約三分之一）、
    Krzak（無法確認內容）維持退；**Paul Jackson《Black Octopus》收回**：反方推翻的是加收比例不是身分，標 `cap: 0.5`（2,818 秒存 1,409 秒，隨機 30 秒最晚第 23 分鐘前結束，
    在反方說的約 27 分鐘原盤內）。
  - 清單類同法掃「最紅那首不在原輯」的 9 張：只有 **Sonic Youth《Confusion Is Sex》收回**——YouTube Music 那張就叫《Confusion Is Sex (Plus Kill Yr. Idols)》，
    原輯後面接 EP 的重發版，清單本身對、只是最紅那首是加收的 EP 曲。`yt-build` 加 `hl:'first'`（yt-verdicts 標）：不存那首，播放器從第 1 首（原輯開頭）播 30 秒。
    Neeme Järvi《Stenhammar 2》（最紅的是同張的〈Excelsior!〉序曲）、Hilliard《Ockeghem》（加收〈Ave Maria〉）第 1 首是不是卡片那部作品沒資料可證，維持退；
    Bergendy 的加收曲排在最前面，第 1 首就是它，也維持退；其餘是身分不對。
- **三道重問（alias 30、spname 16、short 32 張找到）→ yt-022～023（74 題，wf_3e7ff963-de1，20:40 UTC 收）**：judge 收 53、反方推翻 1 → 收 52；退 19、存疑 2。
  - 推翻的照反方：Budapest SQ《Mozart: Haydn Quartets》（1953）配到 2014 年 Sony 合輯，反方說這團不只錄過一次、無法確認是 1953 年那次。
  - 存疑 2 張不收：Rostropovich《Pathétique》（2018 那張沒列樂團，無法確認是 1977 EMI）、峰厚介《2nd Album》（影片標 1977、卡片 1971，三盲鼠卡要年份一致）。
  - 退的 19 張主線看過都該退（別張同名、重錄、電影版原聲、三部曲合輯的最紅那首在別部、擴充 CD 的加收曲等）。
  - 收的 52 張主線逐張看過。改名／舊名（A Tribe Called Red＝The Halluci Nation、《Sit Down Young Stranger》＝《If You Could Read My Mind》、
    Transsylvania Phoenix《Cantofabule》＝《Cantafabule》）、數位重發（宮下富実夫、伊藤詳、강태환）、整張影片長度對得上原盤的（渡辺貞夫《Pastoral》《Round Trip》、
    非常階段《Modern》《Windom》、山下洋輔《Hot Menu》）都成立。**主線補三個標記（20:42 UTC 前）**：
    - Jacques Brel《N°2》：最紅那首是 2004 重發加收的〈Quand on n'a que l'amour (Arrangements différents)〉，不是原盤那版 → `hl:'first'`，從第 1 首播。
    - 山下達郎《Spacy》：兩關都說 54 分鐘含重發加收曲 → `cap: 0.55`。
    - 渡辺貞夫《Open Road》：影片 112 分鐘、反方引 MusicBrainz 原盤約 103 分鐘，多出約 9 分鐘說不出來源 → 保守 `cap: 0.9`。
  - **三盲鼠**：這批又收 9 張 tbm-disabled 卡（今田勝《Now!!》、峰厚介《Mine》、横内章次、福村博、辛島文雄《Gathering》、金井英人《Q》、鈴木勲《Orang-Utan》、
    高柳昌行、ジョージ川口《The Big 4》）。照 17:29 的裁定（店主 07-22「三盲鼠維持不處理試聽」，這次「所有專輯」優先、一律送審）收；
    目前 **19 張三盲鼠卡播 YouTube**，另 21 行 disabled 照舊。店主要撤就把這 19 張從 YouTube 索引拿掉、狀態改回 disabled（`yt-status-prev.json` 有原值）。
- **索引 20:42 UTC：849 張**（自動 77＋審核收 784－Apple 已有 12）；狀態行 youtube 745 行；pv-check 不變量全 0、previewHead 40/40；
  播放器快速測試 26/26（20:43），完整測試 28/28（20:18，之後只改資料、沒改播放器）。
  22,302 張卡裡 Apple 沒有試聽的 2,976 張（不含 disabled），YouTube 補上 830 張，**仍靜音 2,146 張**；全數至少用原名問過 YouTube Music 一次；沒找到、又有羅馬字名／Spotify 寫法／可去的副標的，再各問一次（三道合計 325 張次）。
- **索引 20:04 UTC：797 張**（自動 77＋審核收 730－Apple 已有 10）；狀態行 youtube 693 行，另 104 張是固定連結卡。pv-check 不變量全 0；快速測試 26/26（20:02）。
- **索引 19:53 UTC：619 張**（自動 77＋審核收 551－Apple 已有 9）；狀態行 youtube 521 行，另 98 張是固定連結卡。pv-check 不變量全 0、previewHead 40/40；快速測試 26/26。
- **索引 19:20 UTC：435 張**（自動 68＋審核收 376－Apple 已有 9）；狀態行 youtube 337 行，另 98 張是固定連結卡。新增 4 張自動配對看過沒問題。
- **索引 19:12 UTC：330 張**（自動 64＋審核收 269－Apple 已有 3）；狀態行 youtube 309 行（另 21 張是 YouTube 固定卡，不需要狀態行）。
  新增的 26 張自動配對主線逐張看過：盤名、藝人完全相同、年份差 ≤1，沒有疑點。快速測試 26/26。
- **去括號／副標補查（--short，18:36 UTC 加）**：找不到的 1,074 張裡，尾端括號 38 張、副標（冒號、破折號）106 張。spname 那輪跑完後，
  去掉括號或副標再問 Worker 一次（「作曲家: 作品」取作品、「主標: 副標」取主標）。這種列（和 spname 的列）一律送審：
  例如「不失者 (Double Live)」查成「不失者」，找到的會是同名錄音室專輯。
- 命中率從 17:10 的 61% 掉到 18:20 的 25%：卡片清單後段是古典歷史錄音、任天堂遊戲原聲、演歌（官方不上 YouTube Music），不是 Worker 被限流——
  同一時間問 Fleetwood Mac《Tusk》、Pink Floyd《Animals》都照常回專輯清單。
- **程式碼審查最終結果（wf_a6d0d630-f00，6 支代理）**：三組共 21 項，反方確認 20 項、駁回 1 項（player-12「索引載入失敗沒有退避」：索引與播放器同一個提交上線，
  缺檔情境不存在；我加的 60 秒退避無害，保留）。確認的 20 項全數修掉，其中兩項是複驗時才補完的：
  - consumers-6：三盲鼠 10 張轉成 "youtube" 後，**PR 合併後分岔點的狀態檔也是 youtube**，pv-apply 只認字面上的 disabled，
    pv-plan.json 裡已有 9 張三盲鼠的 Apple 候選（deezer-strict／審核收）就會被寫進去——店主 07-22 關掉的 Apple 試聽悄悄打開。
    → pv-apply 與 gapset 讀 `yt-status-prev.json`：轉換前是 disabled 的，對 Apple 管線仍是 disabled（gapset 現在對這 10 張回「不是缺口」）。
    三盲鼠的 YouTube 試聽照 17:29 的裁定（「所有專輯」優先、一律送審）保留。
  - consumers-7：改名清單原本寫「重跑 yt-build 就好」是錯的——索引鍵出自 yt-resolve 的解析列（舊名）。改為 inventory → `yt-resolve --only=新名` → yt-build，
    yt-build 也只收 inventory 現有的卡（舊名的列略過，`staleRows` 計數）。
  - 無頭測試 28 題（快速模式 26 題，拿修正前的播放器跑有 6 題失敗——都是這次修的問題）。
  - 無頭測試加到 27 題（含上列 5 個情境＋清單 30 秒截止；快速模式跳過兩題 30 秒的），快速模式 25/25；**拿修正前的播放器跑，新加的 5 題全部失敗**（確認測試抓得到）。
    註：Playwright 的 `page.evaluate` 本身算一次使用者手勢（`navigator.userActivation.isActive` 為 true），手勢外的測試要等約 5 秒過期才呼叫。
- **既有問題（不是這次造成）**：repo 原本的 `scripts/verify-playback.mjs` 早就跑不起來（假 window 沒有 addEventListener、斷言還停在舊版 `primePreviewFromGesture()` 字串），這次不修，播放行為改以 yt-player-test 驗證。

## 店主確認三盲鼠要 YouTube 試聽＋#677 合併（12-24 00:10 UTC 前）
- **#677 已合併**（merge commit 6e9663409，店主核准合併指令），正式站 Cloudflare Pages 部署成功（00:06 UTC 查）。
- **店主 12-24：「三盲鼠要」**——回覆 12-23 收尾時提的三盲鼠決定。17:29 那條裁定（店主 07-22「三盲鼠維持不處理試聽」→ 這次「所有專輯」優先、一律送審）
  改由店主確認，19 張保留，不撤。
- 接著重看剩下 disabled 的三盲鼠：
  - 狀態檔 21 行 disabled 裡，**7 行用的是舊的羅馬字鍵**（ayako hosokawa、koji moriyama、sunao wada quartet、sunao wada quintet + 1、naosuke miyamoto sextet、
    new direction unit、今田勝トリオ|toya…）：卡片後來改成日文名（細川綾子、森山浩二 + 山本剛トリオ、和田直カルテット、和田直、宮本直介セクステット、
    高柳昌行ニュー・ディレクション・ユニット、戸谷重子 with 今田勝トリオ），狀態行對不到卡，這 7 張在 gapset 是一般缺口（map），本來就在 YouTube 解析範圍。
    其中森山浩二《Smile》、和田直《Coco's Blues》早已審過收進索引（不在 19 張裡，所以三盲鼠播 YouTube 的其實是 21 張，加峰厚介《2nd Album》＝22）。
    舊鍵那 7 行對不到任何卡、不影響播放（`seed_cards.json` 的藝人欄是日文名，播放器 `dip-player.js:1062` 用「藝人|盤名」查狀態；改名卡的新鍵狀態檔另有一行），先不動。
  - 剩 5 張改名卡只用日文名問過：把卡片改名前的羅馬字寫法補進 `data/artist-romanization.json`（工具用的對照表，前台不讀；5 筆都是卡片原本的名字），
    跑 `yt-resolve --alias`（00:11 UTC）：和田直カルテット《Blues Blues Blues》、宮本直介セクステット《STEP!》找到整張影片，出 yt-024（2 題）送審；
    細川綾子、New Direction Unit、戸谷重子仍找不到。
  - 在 inventory 用現行鍵的 14 張，都用原名問過 YouTube Music 兩次；第三次 13 張改用羅馬字藝人名（alias），Albert Mangelsdorff 那張（藝人名本來就是英文）改用去掉副標的盤名《Diggin'》
    （00:21 UTC 前從 yt-resolve.jsonl 核對）：11 張什麼都沒找到；宮間利之《New Herd》、日野皓正五重奏《Live!》找到的是別張，照退；峰厚介《2nd Album》是第三次（Kosuke Mine Quintet）找到的。
  - **峰厚介五重奏《2nd Album》收**：審核存疑只因三盲鼠卡要年份一致（影片標 1977、卡片 1971）。盤名「2nd Album」就是這個五重奏的第二張，不會有同名的別張；
    影片 45 分鐘是單張 LP 長度；同一上傳者（Blue Bamboo Music）另外 5 支影片（高柳昌行《Lonely Woman》1982、渡辺貞夫《Pastoral》1969、Ottottrio 兩張 1988、Clifford Jordan 1978）
    標的年份都和卡片一致（00:17 UTC 前從 yt-resolve.jsonl 查），這張的 1977 可能標的是再版年。店主說要，主線收。
  - 在 inventory 用原鍵的 14 張裡，收了《2nd Album》後剩 13 張找不到可靠來源，照舊沒有試聽。
- **yt-024 審核（2 題）**：和田直カルテット《Blues Blues Blues》（DIG IT! Deeper Roots 上傳、標 1977、43:08）、宮本直介セクステット《STEP!》（Thomas Red 上傳、標 1973、48:18），
  兩關都收（反方另查過《Blues Blues Blues》和已收的《Coco's Blues》是不同影片）。主線看過：藝人羅馬字、盤名、年份都和卡片一致，照收。
- **計數（資料核對）**：狀態檔 disabled 20 行（現行鍵 13＋舊鍵 7）；`yt-status-prev.json` 原值 disabled 的 20 張現在都是 "youtube"；
  改名卡 4 張（和田直《Coco's Blues》、森山浩二《Smile》、和田直カルテット、宮本直介セクステット）也是 "youtube"。
  **三盲鼠播 YouTube 共 24 張**；仍靜音 16 張（現行鍵 13＋改名的細川綾子、New Direction Unit、戸谷重子）。
- 索引 **852 張**、狀態行 youtube 748；pv-check 不變量全 0、previewHead 40/40；快速測試 26/26（00:18 UTC）。
- 容器 00:05 UTC 前後重啟過（00:06 查 uptime 1 分鐘），背景的 sp-mb-artists 被砍；跑 `resume.sh` 接回（identify-preview 也被叫起來，0 列就結束）。
- 分支照規則從合併後的 main 重開同名分支，接著開新 PR。

## 仍靜音的卡換寫法再問 YouTube Music（12-24 00:21～00:31 UTC）＋分類規則兩處誤退
- **新選項 `yt-resolve --alt=<檔>`**：手動指定查詢寫法（kvKey → [{artist, album}, …]，依序問 Worker、問到有結果為止）。分類照舊拿卡片原名比，
  換過寫法找到的一律送審（旗標 `alt-query`；審核提示同步補了說明）。整張影片「標題要有盤名」那條也認那個寫法（日文盤名改羅馬字才找得到的情形）。
- **三盲鼠 15 張（`yt-alt-tbm.json`，00:21 UTC）**：領隊名（山本剛、今田勝、宮間利之…）、日文盤名改羅馬字（銀巴里セッション → Ginparis Session）。
  中山英二《North Plain》沒有新寫法可試，略過。找到 6 張：
  - 宮間利之《New Herd》→《Blues Up and Down》（1975）、日野皓正《Live!》→《Hi-Nology》（同一個來源，之前審核已退）：別張，分類／舊審核照退。
  - 送審 yt-025（4 題）：Albert Mangelsdorff《Diggin'》（Blue Bamboo Music、1971、73:59）、金井英人《Concierto de Aranjuez》（Blue Bamboo Music、標 1978、卡片 1979）、
    山本剛《Live at the Misty》（影片標「Live at Misty」）、戸谷重子 with 今田勝トリオ（影片標題是《My Funny Valentine》(1972)）。
  - 戸谷重子那張主線用一次 WebSearch 查（mion.music 盤目頁）：三盲鼠這張 1972 年盤的正式盤名就是「Toya, Shigeko With The Imada, Masaru Trio」，
    1972 年 10 月 17、18 日錄音，〈My Funny Valentine〉是 B 面第 2 首。影片是拿這首歌當標題的整張上傳。
- **領隊名 103 張（`yt-alt-leader.json`，00:25～00:31 UTC）**：藝人名帶編制字樣（Quartet、& His Orchestra、トリオ…）而前幾輪都找不到的卡。
  對照表 `yt-alt-leader-map.json` 手挑：編制字樣就是團名的不拆（Arditti／Borodin／Busch 等弦樂四重奏只改正式全名、Spontaneous Music Ensemble、
  Siouxsie and the Banshees、The Great Jazz Trio 改用領隊 Hank Jones 等）；店主釘了 YouTube 固定連結的 5 張排除（解析器一律用固定連結，換寫法沒用）。
  找到 23 張：3 張是之前審核退過的同一個來源（Magic Slim《Grand Slam》、Karl Leister《Brahms: Clarinet Quintet》、Klaus Renft《Renft》），不重問；
  3 張被分類器退（見下）；**17 張送審 yt-026**。
- **分類規則兩處誤退（12-24 修）**，修完拿修改前的分級快照逐張比對：只有 13 張由「退」改「送審」，沒有其他變動（自動收仍 77）。13 張送審 yt-027。
  1. 「翻唱」字樣含 `plays`／`sings`：秋吉敏子《Time Stream》的 YouTube Music 專輯全名是《Toshiko Plays Toshiko -Time Stream》（演奏自己的作品），被當翻唱擋掉；
     最紅那首〈Long Yellow Road〉其實在卡片的 Spotify 曲目裡（inSp=true）。改成「X plays X」「X sings X」前後同一個名字時不算。
  2. 整張影片「扣掉一次藝人名後標題還要有盤名」（擋「Björk - Post」配給同名首張）：盤名本身含藝人名時會把盤名一起扣光
     （Clifford Brown《Clifford Brown Quartet》、Scientist《Scientist Meets the Space Invaders》、Sidney Bechet《Sidney Bechet with "Wild Bill" Davison》…）。
     改成：藝人名每個寫法（另加去掉編制字樣的領隊名）、每個出現位置都試扣一次，有一種扣法盤名還在就過；盤名比卡片藝人名長、整串出現在標題也算過。
     盤名＝藝人名的自題盤仍要標題提到兩次才過（Baroque Jazz Trio、Lyubomir Denev Jazz Trio 照退；第一版用領隊名比讓這兩張也過了，改成只拿卡片藝人名比）。
     這只會多送審，不會多自動收（整張影片一律送審）。Kenny Rogers、The Coasters 那兩支是網友混的「Greatest Hits Mix」，靠審核退。
- **審核結果（00:23～01:00 UTC）**：
  - yt-025（三盲鼠 4 題）：收 3（Mangelsdorff《Diggin'》、金井英人《Concierto de Aranjuez》、山本剛《Live at the Misty》），兩關都收。
    **戸谷重子 with 今田勝トリオ 退**：反方說她在三盲鼠另有 1973《Fine and Mellow》、與今田勝三重奏的現場盤《Yokohama Concert》，影片標題《My Funny Valentine》對不上盤名。
    主線再查：WebSearch 摘要說〈My Funny Valentine〉是 TBM-11（1972）B 面第 2 首，但讀 mion.music 盤目頁本身只看得到 TBM-11、1972、LP，沒有曲目表；
    反方說的另兩張也查不到曲目。三盲鼠卡要同一張，證據不足，**維持退**（verdict 理由已附；能確認影片就是 TBM-11 就改 accept）。
  - yt-026（領隊名 17 題）：兩關收 16。**Philip Cohran《On the Beach》主線改判收＋`cap 0.55`**：審核唯一疑慮是隨機片段落到加收曲；
    審核說原盤三首、以同名曲收尾、約 35 分；本機 identify.jsonl 的 Apple 六首版前三首正是 The Minstrel、Unity、On the Beach（累計 35.18 分），後三首累計到 60.96 分。
    影片 61.37 分、標題寫 1968，**沒有章節資料**，曲序是按總長吻合推定與 Apple 版相同（推錯的最壞情況：播到同一團同期的加收曲，不是現場／翻唱）。
    cap 0.55 → 存 2025 秒；播放器在 [10, 長度−40) 秒隨機起播，30 秒最晚約 33.6 分（2015 秒）結束（擴充版標 cap 的先例：Paul Jackson《Black Octopus》cap 0.5）。卡片年份 2013 早在藝人介紹批次就註記「疑為再版」，原盤三首兩種解讀都屬這張。
    Ganelin《Con Anima》是二合一清單，最紅那首就是 41 分鐘的〈Con Anima〉本身（卡片那張）；GJT《N.Y. Sophisticate》、菊地雅章《Hairpin Circus》的斜線是人名／副題，不是二合一。
  - yt-027（救回的 13 題）：收 8（McDuff、Suicide、Demarczyk、Scientist 兩張、生活向上委員会、Clifford Brown、Marion Brown），退 5
    （Kenny Rogers、The Coasters 是網友混的精選；Sidney Bechet 標題多了 Art Hodes 與 vol2，可能是另一冊；Casiopea 97 分鐘疑為演唱會影像；秋吉敏子《Time Stream》見下）。
    **生活向上委員会主線加 `cap 0.9`**：影片 49.95 分，反方說原盤三首約 47 分，多出的可能是再版加收；30 秒最晚約 44.8 分（2687 秒）結束。
- **秋吉敏子トリオ《Time Stream》的 Spotify 連結與封面配錯（主線修正）**：yt-027 反方引用 c131 研究（研究層當時就警告同名陷阱）：
  卡片是 1985 EASTWORLD 6 軌（MB RG 2d6b449e），YouTube Music 那張《Toshiko Plays Toshiko -Time Stream》是 1997 Nippon Crown 另一張 10 軌。
  但 KV `cover6:秋吉敏子トリオ|time stream` 存的 Spotify 連結（0ap1USek0f2kcxlDavzP2X）與封面（i.scdn.co …32f1d2df…，sp-pages 快取確認是那張的封面）正是 1997 那張。
  不是本線哪一波寫的（sp-applied 全無此 ID）：是正式站 Worker `/cover` 模糊命中寫的——Worker 的 MusicBrainz 覆核層拿日文藝人名「秋吉敏子トリオ」查 MB，
  對不到 MB 的「Toshiko Akiyoshi Trio」，沒覆核到。
  - 修正：新工具 `kv-fix.mjs`（先備份現值再寫，`kv-fix-before-*.json` 可還原），照 Worker 覆核層同一格式寫 CAA 正面封面（release 1dccc684 的 1200 縮圖，HTTP 200 image/jpeg）、
    `spotifyUrl: null`（MB 兩筆 1985 發行都沒登錄 Spotify；Spotify 藝人頁快取只有 1997 那張）、`coverSource: coverartarchive`、`rgMbid`、`replacedSpotifyAlbum`。
    01:00:11 UTC 寫入，01:01:49 讀回相符。
  - 卡面封面其實一直是對的：Firestore `card_catalog` 這張的 `coverUrl` 本來就是 CAA RG 2d6b449e（`updateTime` 12-22），前台先讀它；
    錯的是 KV 的 Spotify 連結（按鈕會導到 1997 那張）和 KV 的後備封面（資料庫沒讀到時才用）。Firestore 不用改。
    另一個工作階段 12-24 的 PR #679（404 張封面）改的是同藝人另一張《Rikuzentakata》，沒碰這個鍵。
  - `sp-verdicts.json` 加 `prev:cover6:秋吉敏子トリオ|time stream:0ap1USek0f2kcxlDavzP2X` reject：sp-apply 之後不會再把這個 ID 配給這張。
  - 線索（沒做）：Worker 模糊命中、MB 覆核又因 CJK 藝人名查不到的卡，可能還有別張配錯；可拿 sp-pages 快取比對 KV 連結的 Spotify 盤名與卡片盤名找出來。
- **計數（01:03 UTC 前，資料核對）**：索引 **880 張**（清單＋最紅那首 257、只有清單 51、只有影片 572）；狀態行 youtube 776、unavailable 1,969、disabled 17（三盲鼠現行鍵 10＋舊鍵 7）。
  沒有 Apple 試聽的 2,976 張（不含三盲鼠現行鍵）中 YouTube 補上 857 張，**仍靜音 2,119 張**（12-23 收尾 2,146）。
  **三盲鼠 27 張播 YouTube**（原值 disabled 23＋改名卡 4），仍靜音 13 張（現行鍵 10＋細川綾子、New Direction Unit、戸谷重子）。
  pv-check 不變量全 0、previewHead 40/40；`node --check` 通過；無頭測試完整 28/28（01:03 UTC）。

## 12-24 Spotify API 額度（01:10 UTC 排程；01:13～ UTC 跑）
- **伍佰（店主舉例）**：`sp-albums --ids=sp-artist-ids-priority.json --max-pages=8` 花 **6 次**，API 列出 Wu Bai（5H8TJITZE1sPjVR2ACzXNS）完整目錄：
  專輯＋合輯列出 31 筆（API 回報 total 32，少的 1 筆原因不明）、單曲 13 筆。4 張結果：
  - 《愛上別人是快樂的事》（1992）→ 同名 1992-08-13、11 軌，exact。
  - 《夢的河流》（2001）→ 同名 2001-12-18、12 軌，exact。
  - 《伍佰的Live》（1995）→ 目錄有《伍佰的LIVE-枉費青春 (Live)》1995-07-11、13 軌，副標讓自動比對沒放行，走近似盤名送審。
  - 《順流逆流》（2000）→ **完整目錄裡沒有**（11-06 那輪文字搜尋也只回兩張演唱會盤，已退）；交給今天的 sp-search 再搜一次。
- **`/v1/artists/{id}/albums` 又吃 24 小時鎖**：截斷名單（`sp-trunc-ids` 重建後 1,806 位、涵蓋 2,703 張缺口卡）列到約第 93 次（加伍佰約 99 次；鎖前寫完 36 個目錄檔推算 92 頁＋回 429 的那一次——進度列印的 86 是更早一次列印的值）回 429 retry-after 86,212 秒，腳本自停。
  與 12-23 的「約 90 次就鎖」（retry-after 85,351）一致：這個端點**每天只能用約 90～100 次**，HANDOFF 原寫的 `--budget=400` 用不到；
  截斷名單 1,806 位照每天 90 次要好幾週。今天伍佰 6 次在 01:13:20、截斷名單約 93 次在 01:15:29～01:16:30（約一分鐘，log 最後寫入時間）就鎖（12-23 那次沒記時間），
  是「每日上限」還是「短時間太密」分不出來（解鎖前無法試），下次可試把呼叫間隔拉長。正式站 Worker 只用搜尋端點，不受這個鎖影響。今天列出 205 張卡的藝人目錄，exact／edition 找到 31 張（加伍佰 2 張共 33）。
- 免配額：`sp-crawl8` 新藝人 ID 57 位，命中 11。
- **sp-search**（`--budget=508`，01:17:51 UTC 開跑，01:32:51 時已跑完）：272 張、命中 56（exact 53、edition 3），508 次。今天合計**約 607 次**（6＋約 93＋508），**比自訂上限 600 多約 7 次**：搜尋預算 508 是拿目錄那段最後一次進度列印的 86 算的，實際已多打幾次。
  已改 `sp-albums` 停下時印出呼叫數（`calls N`），下次照它算。
  排序是「KV 有記錄沒連結」1,376 張優先，今天只排到 272 張，**《順流逆流》還沒輪到**（下次搜尋會排在前面）。
- **第五十波**（w50）：計畫 67 張全是 exact——API 藝人目錄 31（含伍佰 2）、文字搜尋 19、UPC 9、藝人公開頁 8；另有 29 張帶風險旗標轉審核、4 張古典卡轉古典規則審核、116 張跳過。
  逐張看過：年份差的是 Lou Donaldson《Good Gracious!》（卡 1964、Spotify 1963）、《Pretty Things》（卡 1971、Spotify 1970），
  Spotify 給的是錄音／首發年，同名同藝人單一張；Jimmy Smith《Softly as a Summer Breeze》是 2006 再發（10 軌，比原盤多加收曲）。
  01:33:56 UTC 寫入 **67**（正式站期間補上 0），01:35:13 讀回 **67/67**（寫入後約 77 秒，比慣例的 90 秒早，但值已全部是新的）。
  **累計寫入 5,385 張**（w1–w50）；盤點缺口 11,934 張中還沒接上 **6,527 張**（另 18 張正式站自己補上、4 張人工）。
- **審核 sp-112～115**（120 題：近似盤名 43、搜尋 64、藝人頁 8、API 目錄 1；古典規則 4；`media-gaps-review-sp3`，判定＋反方）：收 **74**、退 46（反方推翻 3）。
  - **《伍佰的Live》收**：兩關都說就是 1995 年《伍佰的LIVE—枉費青春》（反方說 13 軌曲序與原盤相符）。
  - 反方推翻 3 張，主線維持退：Lowlife《Permanent Sleep》、Crown of Thornz《Train Yard Blues》是二合一重發（照第 704 行先例「二合一不收」）；
    Артемьев《Картины-настроения》Spotify 是 2010 年 18 軌、前 12 首是 Siberiada、Fox Hunting 等配樂，反方說的 1984 原盤曲目不在前 12 首，無法確認同一張。
  - 主線逐張看過 74 張收的：宮川泰《交響組曲 宇宙戦艦ヤマト》連到「2024mix」——規則寫明「同曲目的週年重混算同一張」，反方也引 Queen 2024 Mix 先例，
    12 個樂章同序，照收；專輯頁「More by」只有這張與 1972《Yashi No Mi》，沒看到 1977 原混音版，之後搜尋若找到可改指。
    Charlie Parker《South of the Border》連到 1995 Verve 14 軌——兩關都說和卡片自己的 Apple 試聽是同一個產品，照收。其餘沒有疑點。
- **第五十一波**（w51）：計畫 76（審核通過 66、exact 9、edition 1）；古典卡 4 張收了但要古典規則審核，連同 sp-crawl9 的 1 張進 sp-117（5 題）；sp-116（13 題）＝藝人公開頁 6 張（sp-crawl9 帶風險旗標的 3 張＋藝人名寫法不同的 3 張：南佳孝《Montage》、James Brown《Papa's Got a Brand New Bag》、古川豪《羅針盤で星占いはできない》）＋前一名被退的卡改問近似盤名下一名 7 張。
  01:59:27 UTC 寫入 **76**；01:59:42 讀回 0/76（寫入後 14 秒，太早、讀到舊值），02:01:29 再讀 **76/76**。**累計 5,461 張**（w1–w51）。
- 免配額 `sp-crawl9`（01:37～01:38 UTC）：新藝人 ID 20 位，命中 10——6 張在 w51，3 張帶風險旗標（James Brown《It's a Man's Man's Man's World》、Helén Eriksen《Standards》、Dettinger《Oasis》）進 sp-116，1 張古典（Clarice Jensen）進 sp-117。
- **審核 sp-116～117**（18 題）：收 **11**、退 7，反方推翻 0。主線逐張看過收的 11 張（南佳孝《Montage》、James Brown 兩張、古川豪、Helén Eriksen《Standards》、
  Dettinger《Oasis》2024 重新母帶、Clarice Jensen、Richard Skelton《Landings》→《The Complete Landings》（兩關都說第 2～13 軌照原曲序收齊原盤 12 首、頭尾各加一首）、
  Milton Babbitt《Philomel》、Arditti《Gerhard》、大島ミチル《鋼の錬金術師 OST 1》），沒有疑點。退的 7 張是精選／另一張專輯／作曲家不同（Jimmy Smith 兩張、Arditti 兩張、Scientist、
  Alfredo Marceneiro、The Del-Vikings）。
- **第五十二波**（w52）：計畫 11（審核通過 10、exact 1），02:12:04 UTC 寫入 **11**；02:12:26 讀回 0/11（寫入後 22 秒，太早），02:14:44 再讀 **11/11**。
- **今天合計（12-24）**：API 約 607 次（見上，超出自訂上限約 7 次）；寫入 **154 張**（w50 67＋w51 76＋w52 11），**累計 5,472 張**（w1–w52）；盤點缺口 11,934 張中還沒接上 **6,440 張**。
  **伍佰 18 張接上 17 張**（12-24 補《愛上別人是快樂的事》《夢的河流》《伍佰的Live》，KV 讀回相符）；剩《順流逆流》：API 完整目錄沒有，排進 `sp-search-priority.json`，下次搜尋第一張。

## 12-24 店主：「Spotify 搜不到通常是因為搜尋關鍵字寫錯，再試一次」（06:46 UTC 起）

- **伍佰《順流逆流》接上**（06:52:42 UTC 寫 KV，06:54:28 讀回相符，正式站 Worker `/spotify-search` 回新連結）。
  - 卡片這張是 2000-09-28 魔岩 MSD-088-4 的電影原聲帶，10 軌（MusicBrainz 發行 385206b2，就是卡片 CAA 封面那張）。
  - **之前找不到的原因是曲名用錯**：曲名反查（sp-lb）借的是辨識候選 Apple《愛你伍佰年: 3》的〈真世界〉〈白鴿〉，深挖又借〈上帝救救我〉等，全是別張的歌。
  - 改用 MB 原盤曲名搜（`track` 搜尋、market=TW，API 4 次：2 次 limit=20 回 400、2 次成功）：
    〈殺手驪歌〉〈Cockroach City Drive〉只出現在《伍佰電影歌曲典藏》（2000-09-28 魔岩，26 軌，台灣可播）。網路搜尋（open.spotify.com）也只找到這張。
  - 公開頁核對：第 17～26 首＝原聲帶 10 首，曲序相同、秒數逐首相符（31／203／323／29／280／23／352／64／38／200）。
  - **主線裁定**：Spotify 沒有單出的原聲帶 → 連到這張，網址加 `?highlight=spotify:track:0qyipJc46BvusuAjLDNMLh`，打開就停在第 17 首（原聲帶第一首）。封面維持 CAA 原盤。
    - 這和「二合一不收」（第 704 行）不衝突的理由：那條擋的是「連過去聽到的是別張」；這裡整張都在、按 highlight 直接落在卡片那段，比照 YouTube「試聽要落在卡片那半張」（第 1245 行）。
    - 前台各頁都把 KV 的 spotifyUrl 原樣當連結（`href`），工具抓 ID 用 `album\/([A-Za-z0-9]+)`，帶查詢字串不受影響；highlight 若不被支援，也只是退回打開整張。
  - 記錄：`kv-fix-20261224-shunliu.json`（＋before／applied）、`sp-manual-3.json`（讓各腳本把這張算成已接上）。
  - 這 4 次是店主要求重試加打的；12-24 UTC 合計約 611 次（自訂上限 600）。
- **全面重查：曲名來源改成 MB 原盤**（免 Spotify 額度）。
  - 未接上的約 6,440 張中，1,575 張的曲名是從「未確認的辨識候選」借的（像《順流逆流》這樣可能整組借錯）；1,159 張 KV 封面來自 CAA 或有 rgMbid，能拿到原盤曲目。
  - `sp-mbrel.mjs`：抓這 1,159 張的 MB 原盤曲目 → `sp-mbrel.json`（06:53:10 UTC 起跑，可續跑）。
  - `sp-lb.mjs --mbrel`：用原盤曲名（每張 3 首，取最長、沒問過的）問 ListenBrainz → Spotify 單曲 → 專輯公開頁驗證；盤名可比對卡片盤名或 MB 發行名。
    盤名對不上的，比對原盤曲目是否依序整張收在那張裡（`title-contains`，至少 60% 且 ≥3 首，秒數差 3 秒內）——交審核，不自動收。
  - `sp-mbrel-chain.sh`：sp-mbrel 抓到的卡每兩分鐘交給 sp-lb 一輪，兩邊都做完才結束。兩支都加進 `resume.sh`。
  - 試跑 10 張（06:56 UTC）：命中 0；`title-contains` 3 張（Sham 69《Tell Us the Truth》在套裝《The Albums》、The Vaselines《Dum-Dum》在《Enter The Vaselines (Deluxe)》、
    Talulah Gosh《Backwash》在《Was It Just a Dream?》）。
  - **`title-contains` 的處理**：下一個額度日先用搜尋確認 Spotify 沒有單出的版本，再送審，通過的比照《順流逆流》連 highlight。
- **重查結果**（sp-mbrel 1,159 張全有原盤曲目；MB 呼叫 2,577 次、503 有 1,418 次，都重試成功；chain 08:15:04 UTC 結束）：
  - sp-lb mbrel 列 1,060；ListenBrainz 對到 Spotify 單曲的 277 張；盤名對上 13 張、`title-contains` 44 張。
  - 盤名對上的 13 張：7 張是 Spotify 已下架的 ID（markets 0），照舊不收；其餘 6 張進 w53（見下）。
- **只靠 MB 發行名對上的要交審核**（主線發現的漏洞，已修）：
  - Bola Sete《Ocean》（1975）是靠 MB 發行名《Ocean Memories》對上 1999 年那張 19 軌——卡片的 CAA 封面和 MB 曲目本身就取自 1999 那張，不是原盤，等於拿錯的東西驗錯的東西。
  - 修法：`sp-lb --mbrel` 盤名只對上 MB 發行名（卡片盤名對不上）的標 `how +mbtitle`；`sp-apply` 看到就標 `title-via-mb-release-name` 交審核。舊列補標 3 張（Bola Sete、Luc Ferrari、Lamp）。
- **同一張換了盤名的，改成「找到、交審核」**：`title-contains` 裡「從第 1 首開始、Spotify 曲數只比原盤多 4 首以內、八成以上逐首對上」的，
  其實是英文名／再版名／加收曲版（Lamp《恋人へ》→《For Lovers》就是店主說的語言用錯），不是收在別張裡。
  `sp-lb` 改標 `found`＋`how=tracklist`，`sp-apply` 一律標 `title-differs-same-tracklist` 交審核；舊列補標 16 張。
- **主線審核**（逐首比對 MB 原盤曲目與 Spotify 公開頁曲名、秒數；sp-118～121，裁定寫進 `sp-verdicts.json`）：
  - 接上 22（審核收 21＋Tadd Dameron 盤名完全相符自動收 1）：Lamp《恋人へ》→《For Lovers》（8 首 7 首相符）、Tadd Dameron《The Magic Touch》（2000 年再發，原 LP 10 首）、
    Martin Carthy & Dave Swarbrick《But Two Came By》、John Scofield & Pat Metheny《I Can See Your House From Here》（都 11/11）、
    Charles Lloyd《Soundtrack》（4/4）、《The Rocky Horror Picture Show》1975 原聲（前 13 首逐首相符；被系統歸成古典，補一題 retro 再收），
    以及盤名不同、曲目相同的 16 張（含 Otis Rush——MB 原名就是《The Essential Otis Rush: …》；Talulah Gosh《Backwash》→2013 擴充版、Goblin《Zombi》、Elizabeth Cotten→Smithsonian Folkways 再版、
    The Originals《Green Grow the Lilacs》→《Baby, I'm For Real》、Big Youth《Dreadlocks Dread》→《Big Youth Special》等，逐張理由在 verdicts）。
  - 退 9：Bola Sete（上述）、Oasis 曼徹斯特現場→錄音室版、Armin van Buuren Part 1–3 合集→Part 2／Part 3 單曲（兩題）、
    Santa Esmeralda 1977 專輯→2011 單曲、Beyond《再見理想》→2017 選輯、崔健《解決》→《新长征路上的摇滚》、Alfredo Marceneiro、Del-Vikings 精選。
    其中 Beyond、Oasis、Santa Esmeralda、Armin（Part 2 那題）原本就有退件理由，這次換成新候選的退件理由（舊裁定由 rv-items 搬到 `prev:` 鍵）。
  - Luc Ferrari《Music Promenade》→ 2019 兩軌重發（markets 0、台灣可播不明）：古典補審題已出（sp-119），**未裁定、未寫**，留待台灣可播性確認。
- **寫 KV**：w53 6 張（08:19:35 UTC 寫，08:20:54 讀回 6/6）、w54 16 張（08:21:46 寫，08:23:30 讀回 16/16；08:22:00 那次 0/16 是寫完才 14 秒、還沒同步）。
  正式站 Worker `/spotify-search` 抽查 Lamp、Talulah Gosh 皆 `X-Cache: KV-HIT`。
- **剩下 28 張真的收在別張裡**（套裝、精選、卡片那張在中段，例：Sham 69 在《The Albums》第 2～13 首、The Vaselines《Dum-Dum》在 Deluxe 第 8～16 首）：
  寫進 `sp-contains-pending.json`，並排進 `sp-search-priority.json`——下一個額度日 sp-search 先找單出版，找不到才審「連到那張＋highlight 首曲」。

## 12-24 店主：「你不是有方法可以靠外部方法搜尋嗎」（Spotify API 當日額度用完後，09:30 UTC 起）

- **判斷**：Wikidata、MusicBrainz、ListenBrainz、藝人公開頁先前都跑過；還沒大量用的是網路搜尋（WebSearch，每工作階段共用約 200 次，開工前已用 4 次）。
  逐張查不划算（6,417 張），改查**藝人 ID**：還沒接上的卡裡 2,449 位藝人（2,948 張）沒有任何 Spotify 藝人 ID，藝人頁爬取和 API 目錄都碰不到他們；
  一次搜尋找到一位，就能順著藝人頁比他名下所有缺口卡。
- **做法**：缺口卡最多的 150 位（483 張；不含 Various Artists）分兩支代理（Sonnet）各 75 位，只用網路搜尋、只抄結果網址裡的 ID（`sp-web-artists-1/2.jsonl`）。
  實際用 176 次（一支自述超出上限 8 次），工作階段累計約 180 次。
- **驗證**（`sp-web-artists.mjs`，Spotify 公開頁，免 API 額度）：名字在別名變體裡 93 位、藝人頁作品對上卡片盤名 23 位、主線人工判定 27 位（`sp-web-artists-manual.json`），共 143 位；不收 7 位：
  Арсенал（搜到的是比利時電子團 Arsenal）、Ensemble Organum（搜到 Anonymous）、零與聲音解放組織（搜到的「零」是另一個 2025 年的團）、
  吉沢元治、Cassiber、Каданс、Fred Cockerham/Tommy Jarrell/Oscar Jenkins（沒有結果）。
  人工判定的例子：浅川マキ＝Maki Asakawa、不失者＝Fushitsusha、阿飛西雅只收《The Crocodile Society of Aphasia》那個 Aphasia（另三個同名外國團不收）、
  ไมโคร 只收樂團 Micro（不收主唱 กบ ไมโคร 個人頁）、團名卡（日野皓正クインテット、鈴木勲クァルテット、菊地雅章セクステット）收團長個人頁——逐張盤名、年份仍要對上才收。
- **系統漏洞（已修）**：`match.mjs` 的 normalize 只留拉丁、希臘、西里爾、假名、中文、韓文，**泰、緬甸、波斯、高棉、亞美尼亞文整串被刪成空字串**，
  這些語言的 49 張缺口卡沒有一張接上過（盤名永遠比不到）。加入這些字元範圍（另含希伯來、印度諸文、寮、喬治亞、衣索比亞），測過：同名相符、異名不相符。
- **爬取**（`sp-crawl.mjs` 讀 `sp-artists-web.json`，驗證過的 Spotify 名字加進名字變體）：命中 98 張（網路搜尋補到的藝人 92 張）。
  - 年份差大的逐張看過：泰國 Caravan 三張 2022／2025 版是同一批錄音換曲序（บ้านนาสะเทือน 412／409 秒、คาราวาน 638／630 秒…），收；其餘是同名再版。
  - 審核 15 題（sp-122、sp-123）：收 9（Charles Lloyd《Dream Weaver》秒數加總相符、Revolutionary Ensemble《Vietnam》與 Robert Henke《Piercing Music》原作就是 2 軌／1 軌長曲、
    Thad Jones & Mel Lewis 2005 版、Muzsikás、Martin Carthy《Byker Hill》、The Rollies、《West Meets East》、Die Verbannten Kinder Evas），
    退 6（陳必先 Goldberg 看不出是哪次錄音、XPDC 兩張年份對不上、Collage 2000 精選、Lerner & Loewe《Camelot》《My Fair Lady》是別的卡司錄音）。
- **寫 KV**：w55 98 張（11:19:27 UTC 寫，11:21:03 讀回 98/98）。
- 截斷名單重建：`sp-trunc-ids.mjs` 新增 30 位（其中 21 位是這次網路搜尋補到的），明天 API 列完整目錄時一起列。
- **沒查到的**：第三份名單 `sp-web-targets-3.json`（27 位泰、緬、高棉、波斯文藝人，沒有 ID、也不在這次 150 位裡），本工作階段搜尋額度不夠，留給下個工作階段。
- **跨語言盤名配對**（程式只比得到同一種寫法，Boomerang↔ブーメラン 這類比不到）：網路搜尋補到的藝人中，還有缺口卡的 112 位，把缺口卡和藝人頁專輯並列，
  一支代理（不上網，只憑知識）提出 22 組；主線逐張核對年份、曲目後收 21、退 1（鈴木良雄《Wings》卡片 1981、Spotify 1987，可能是另一張）。
  - 例：本多俊之《Burnin' Waves》《Opa Com Deus》《Boomerang》→ 日文片假名盤名；阿飛西雅《失語的鱷魚社會》→《The Crocodile Society of Aphasia》、《知覺的礁岩》→《Known Rocks》；
    登川誠仁《スピリチュアル ユニティ》→《Spiritual Unity》；김현식 2집→《사랑했어요, Vol. 2》（MB 原盤 11 首秒數相符）；어떤날 I／II→《oneday》。
  - 古典兩張另走 retro 題：冨田勲《展覧会の絵》（列在冨田勲藝人頁、1975、14 軌，專輯頁只掛 Mussorgsky）、Busch Quartet D.810＋D.887，收。
  - 同批另一題 Lerner & Loewe《My Fair Lady》→ 1961 德語卡司，退。
  - 流程：`sp-xlang.jsonl`（how=xlang）→ `sp-apply` 新來源 `xlang-manual`，一律標 `title-other-language` 交審核（sp-124、sp-125）。
  - **w56 21 張**（11:24:16 UTC 寫，11:27:37 讀回 21/21——含下面重寫的那張）。正式站抽查本多俊之《Boomerang》、ネーネーズ《あしび》皆回新連結（KV-HIT）。
  - **w56 讀回 20/21，1 張被我自己弄壞又修好**：寫入（11:24:16）後未滿 90 秒就從正式站 `/spotify-search` 抽查本多俊之《Boomerang》，邊緣節點還讀不到這個新鍵（MISS），
    正式站 Worker（舊版，#6 未部署）當場搜 Spotify、把空結果 `{}` 寫回 KV，蓋掉了 w56 的值（11:25:51 讀回時是 `{}`）。
    11:26:10 用 `kv-fix-20261224-boomerang.json` 照同批格式重寫。**規則：正式站抽查一律等 KV 讀回相符之後才打**（新鍵 MISS 會觸發 Worker 現場搜尋並覆寫）。

## 12-24 店主：「繼續把連結補齊」（12:22 UTC 起；當日 Spotify API 額度已用完，全程只用公開頁、KV 與離線資料）

- **本地快取挖藝人 ID**（`sp-artists-local.mjs`）：從已快取的 Spotify 專輯頁、藝人頁認出缺口卡藝人的 ID。
  `exact` 是名字相同；`component` 是從團名／合作名拆出的團長或團員，命中一律標 `artist-is-leader-or-member` 交審核。
- **跨語言盤名配對擴到全部**（`sp-xlang-items.mjs` → `xl-batches/` → `sp-xlang-apply.mjs`）：所有有藝人 ID 的缺口卡 1,657 張，代理只憑知識配對、不上網；
  提出 282 組，機器檢查後送審。最後一小批（xl-029，44 張）由主線自己配 16 組，一樣送審。
- **MusicBrainz 整包資料庫離線比對**（`sp-mbdump.mjs`，取代每秒 1 次的 `sp-mb`／`sp-mb-artists`）：
  - 用 20261216-002810 完整傾印（`mbdump.tar.bz2` 7.9 GB，校驗碼已核對），只解出 artist、alias、release_group、release、url 等表，在本機比盤名＋藝人（含別名、譯名）。
  - 缺口 5,951 張：4,631 張在 MB 有同名作品，其中 457 張帶 Spotify 專輯連結；開公開頁核對，301 張直接相符，112 張只差盤名／掛名寫法（`--soft`，標 `mb+mbtitle` 送審）。
  - 另外補到 273 位藝人的新 Spotify ID，再爬藝人頁（sp-crawl12 命中 101、sp-crawl13 命中 27、sp-crawl14 命中 0，已收斂）。
  - 傾印檔很大，沒放進 repo；要重跑就重新下載最新一期，解出上述表後用 `MBX=<目錄> node sp-mbdump.mjs`。
- **ListenBrainz `--spname`**（改用 Spotify 頁面上的藝人寫法去問）：伺服器一直斷線，1,059 組只問到約 42 組，中 1；已停，不再排。
- **審核**（sp-126…146）：兩道（判斷＋反方），主線看過每一組收下的配對。主線改判 1 張：鈴木良雄《Wings》（1981 對 1987，維持不收）。
- 收下的特例：Metallica 黑色專輯連到 2021 重製套裝（原盤 12 首在最前面，目前手上的單張版 ID 都沒有市場）；林生祥《大地書房》連到 2025 重新混音版（審核認定是同一批錄音再混音；有沒有 2010 原版上架沒有另外查）。
- **已下架的舊 ID**：MB 只給得出沒有市場的編號、還沒補上的卡，併進 `sp-search-priority.json`，等有 API 額度那天優先查。

## 12-25 店主點名：The Mystery Kindaichi Band《金田一耕助の冒険》（1977）「很確定 Spotify Apple Music 有」

- **查到的**：兩個平台上叫《金田一耕助の冒険》的，是 1979 年同名電影的原聲帶（センチメンタル・シティ・ロマンス＋村岡雄治，9 首，
  Spotify `5IZS399gDp5NR05L1HhaWM`、Apple `1701377706`），跟這張 1977 年 King Records 的爵士放克專輯沒有關係，**不接**。
- **1977 這張沒查到**：
  - Spotify API（`sp-q.mjs`，TW／JP／US／GB／FR，團名、英日文盤名、曲名、羽田健太郎、WEWANTSOUNDS 廠牌）全部沒有。
  - Spotify 上有兩份以這張命名的公開播放清單（`3C8JIsrZoCCYNjmXmyT2GE` 有 522 人收藏、`3UshqhNCtksTtAQ28h7QsP`），
    API 顯示裡面的歌全是使用者自己的本機檔案（`is_local`，沒有曲目 ID），別人點了不能播。
  - Apple Music 網頁搜尋 JP／TW／US／GB／FR、Deezer 都沒有。
- **處理**：掛 YouTube 整張上傳當試聽（`F8HgoZboml4`，42:55，1977 原盤長度；不用 73 分鐘那支，那是 2000 年增曲版）。索引 880 → 881 張。
- 店主 12-25 補充：這張原本有上串流，最近下架了（我們這邊只查得到現在不在架上，看不到下架紀錄）。重新上架時店主會說，再接。

## 12-25 店主：「繼續把連結補齊」（03:33 UTC 起）

- **結果**：w64 164 張、w65 49 張，共 **213 張**，讀回全數一致。缺口 5,525 → **5,312**。
- **來源**
  - 網路搜尋（代理，限定 open.spotify.com）查 545 位沒有 Spotify 藝人 ID 的藝人（第 4～10 批）。ID 用公開頁驗證，程式沒過的由主線逐一看樣本專輯，收進 `sp-web-artists-manual.json`（119 位）。
  - 爬這些藝人的公開頁（sp-crawl15）；另列跨語言盤名題（xl-030～032），主線配對。
  - Spotify API：列目錄 85 次、逐張搜尋 470 次（348 張卡，命中 17）。加上稍早手動約 35 次，當天約 590 次。
- **命中率**：第 4、5 批（中日韓俄等在地名、一位多張缺卡）每 75 位爬到 22～26 張；第 10 批（拉丁字名）80 位只有 7 張。
  剩下 1,082 位（`sp-web-targets-rest.json`）都是拉丁字名，**不再派代理查**，留給每天的 API 搜尋。
- **不收的藝人頁**：作曲家頁（Bach、Mozart、Brahms、Beethoven、Scarlatti、Paganini、Rachmaninoff、Ustvolskaya、Berlioz）、樂團頁（Boston Symphony）、
  同名他人（Севиль、Tri-O、Gedo、Elision、Wester、Arkhangelsk 混頁）、Various Artists。
- **主線審稿**：近似盤名、高風險、跨語言、古典題由主線讀專輯頁（曲目、版權、演出者）判定，**沒有另派反方代理**；裁定標 `rules: main-1225`。
  - 退回例：Gregory Isaacs《Cool Ruler Come Again》（另一張）、あぶらだこ ADK 合輯、Mengelberg 馬勒四號（實為 Berlin Phil Media 2020）、
    Rubinstein 蕭邦夜曲（實為 Stephen Hough）、Bruno Walter 馬勒九號（實為 Jonathan Nott）、Accardo 帕格尼尼（1999 重錄）、ゴダイゴ《西遊記》2021 重混。
  - 收、但盤名不同：김수철 1집＝《못다핀 꽃한송이》、시나위《Down and Up》＝《Two(Dawn and Up)》、古澤良治郎とリー・オスカー《あのころ》＝Lee Oskar《Free (feat. Furusawa)》
    （同年、同組合、收錄〈Ano Koro〉；這張把握最低，有人回報再撤）。
  - 《Live in Masuda》《Parallax》原盤就是三首長曲，Spotify 標成單曲，照收。
- **踩坑**
  - 第 9 批代理寫檔時索引錯位，藝人掛到別人的 ID；代理自行修正後，用「藝人名 vs 查詢字」逐行核過。驗證檔每次整份重建，錯位的結果沒有流進寫入。
  - `rv-items.mjs` 換題會把已收的裁定移到 `prev:`；同一天先收再換題會漏寫（Blue Effect《Nová syntéza》、Dark《Round the Edges》，已補回，題在 sp-156）。**收了就先寫，再重新出題。**
- **卡片疑似誤字**：「張璐」《繁星點點》（1977）在 Spotify 是「張露」（1973）；連結已接，卡片名字沒動，要店主定。


## 12-25 下午，店主：「繼續把連結補齊」（網路搜尋逐張找專輯頁）

- **結果**：w66～w74 淨增 **1,229 張**，讀回全數一致（w66 119、w67 311、w68 123、w69 36、w70 126、w71 150、w72 193、w73 170、w74 1；w66／w67 已扣掉下面撤回的 5 張）。另撤回前幾波掛錯的 1 張。缺口 5,312 → **4,063**（中間差的是寫入前正式站已自己補上的卡）。
- **做法**：`sp-websearch-cut.mjs` 切單（ws-001～053）→ 代理用網路搜尋找 open.spotify.com 專輯頁、只交 ID → `sp-ws.mjs` 開公開頁核盤名與藝人 → `sp-apply`。四個池（trunc、noid、classical、full）的卡都搜過一輪。
- **命中**（含近似盤名，每 90 張上下）：trunc 約 13～43；noid 約 19～26；古典 14～25；full 第一批 12。
- **審稿**：近似、高風險、古典由主線看專輯頁判定，沒有另派反方代理，標 `rules: main-1225`。
  - 二合一、全集只要完整收進這張就收；只收一部分、伴奏版、重錄、別年份的錄音不收；版本查不出來不收。
  - 古典：卡片是作曲家的，完整的正常錄音就收；卡片是演奏者的，一定要那一次錄音。
- **掛錯的 6 張已撤**（自動命中只比盤名＋藝人，同一位藝人有兩張同名專輯就會錯）：
  - w66／w67：Kenny Rogers《Greatest Hits》、The Three Sounds《The 3 Sounds》、Kenny Burrell《K.B. Blues》（撤後改接 2018 年 5 軌版，曲目與 1979 年 GXF-3052 相同，w74）、Peter Brötzmann《Solo》、Giorgio Moroder《E=MC²》（混音 EP）。
  - w1：Mississippi John Hurt《Worried Blues》（1964 年 Piedmont PLP 13161 是另外 10 首；曲目出自 Jazz Music Archives）。
  - 怎麼找到的：w1～w73 沒經過審核的自動命中裡，Spotify 年份與卡片差 3 年以上的列出來（w1～w65 449 張、w66～w73 150 張），主線看前幾首曲名。年份差不到 3 年的沒有看。
  - **以後寫入前要先看這份年份差清單**，`sp-apply` 目前只對同名專輯、短名擋年份差。
- **踩坑**
  - 11:41 把 Stockhausen《Stimmung》清掉是錯的：w1 的錯 ID 早已由古典複審換成 Singcircle 版（`4MruSUdU…`），只看 `sp-applied-w1.json` 會看到舊值。11:42 用備份還原，讀回一致。**撤連結前先比對 KV 現值是不是那個錯 ID。**
  - `sp-classical-retro.mjs` 一次可能產生好幾個題檔，w68 只判了最後一個，漏 40 張，補成 w69。
- 工具修正檔：`kv-fix-20261225-yeargap.json`、`-yeargap2.json`、`-stimmung-restore.json`（各有 before／applied）。
- 撤連結時把整筆值清空，會讓卡片一直沒封面（Worker 讀到有鍵就直接回，不再找圖）：Three Sounds、Brötzmann、Moroder、John Hurt 四張補上 Cover Art Archive 原盤封面（`kv-fix-20261225-covers.json`，四張圖都看過）。**撤連結要同時給對的封面。**

## 12-25 店主裁定兩件（「1對 2好」）

- **舊 Spotify 編號清理（`sp-fix-dead.mjs sp-w1-zero-markets.json`）已跑**，12:17 UTC 寫入，讀回 167／167 正確：換成現行版 96、還原 2、刪鍵重建 7、不動 61、略過 1（David Tudor《Rainforest》先前已換好）。
  - 跑之前修了腳本三處：`bulk/get` 一次最多 100 鍵，舊版一次讀 167 個、失敗後默默當空值，**照跑會把封面洗掉**（12-23 的 log 裡 167 筆現值全是 null，當時寫的「可還原」不成立）；現值已不是那個舊 ID 就略過；還原舊值不再重複編碼。
  - 換上的 96 張：同藝人、同名、台灣可播；其中 18 張（曲目重疊不到八成、年份差 3 年以上，或快取沒有曲目）另外看過盤名、年份、曲數，沒看到掛錯；有 5 張新頁沒有曲目可比（Tony Bennett、Crusaders、Ozzy Osbourne、M83、Beta Band），只核到盤名、年份、曲數。
  - 刪掉的 7 張由正式站重建：Jill Scott、Ana Moura 找到台灣市場的現行版；Lunatic 只有封面；竹内まりや《Beginning》、Godspeed You! Black Emperor 三張查無，回空值，把原本的封面放回去、不放死連結（`kv-fix-20261225-deadcovers.json`，圖看過）。
  - 還原用：`sp-fix-dead-before-20261225.json`（`oldValues` 是跑之前的 167 筆現值）。
- **「張璐」沒有改名，前面寫的「疑似張露誤字」是錯的。** 2026-11-17 sd-fix-1 已查清（`batch-progress/desc-severe-20261117/rulings.md`）：Discogs 33707097，台灣環球唱片 1977 年 LP（ULP-5125），封面印「張璐」；她是台灣歌手，跟上海時代曲的張露是兩個人，掛錯的是串流平台。店主回「對」是照著我寫錯的提問回的，所以沒有照改，已在回報中說明。Spotify 連結是同一批錄音，留著。


## 12-26，店主：「繼續把Spotify連結補齊」

- **結果**：w75 31 張、w76 9 張、w77 1 張，共 41 張。
- **新方法（不花額度）**：藝人頁每區最多列 8 張，經典盤常沒列到，但「熱門歌所屬的專輯」會露出來。`sp-toptracks.mjs` 補抓 920 位藝人，`sp-crawl` 照舊比對。
  直接命中不多，因為這條路找到的多半台灣不能播；同時查出十幾張只因 Spotify 署名寫法不同被擋的（The Staples、好客樂隊、N.EX.T、上田力等），看曲目與版權後收。
- **為什麼還有這麼多接不上**（`gap-why.mjs`、`gap-class.mjs`，寫入後的分類）：台灣沒授權 103、舊編號失效又找不到現行版 389、審過不是同一張 494、
  藝人頁清單完整卻沒有這張 812（多半沒上架）、清單被截斷還有機會 1,453、不知道藝人 ID 732。
  - 台灣沒授權的例子：B-52's 首張、Stray Cats《Built for Speed》、高橋幸宏《Saravah!》、岡林信康《見るまえに跳べ》。不接，點了不能播。
- **主線審稿**（sp-173～178，標 `rules: main-1226`，沒有另派反方代理）
  - 收：Berman《旅行歲月》（DG 1977 全集）、Klemperer《漂泊的荷蘭人》、Holliger Zelenka（ECM 1999）、Szell《斯拉夫舞曲》、Désormière《佩利亞與梅麗桑》（1941 全劇）、
    Miles Davis Vol. 2（前六首就是 BLP 5022）、Philippe Petit（單軌 43.5 分鐘，兩段併一軌）等。
  - 退：Fischer-Dieskau《冬之旅》（Moore 伴奏，卡片是 Brendel 版）、Giulini《唐喬望尼》（1961 EMI，卡片是 1970 羅馬現場）、浜瀬元彦《Reminiscence》（2018 重錄）、Larrocha《Iberia》（EMI 早期錄音，卡片是 Decca）等。
  - Taj Mahal Travellers《August 1974》11-05 因「雙張合輯」撤過；依 12-25 定的「整張完整收錄就收」改收。
- `sp-classical-retro.mjs` 遇到沒有計畫檔的手動波次會當掉，已修。

- **w78（04:06 UTC 起，額度恢復後）**：新排序搜 280 張、命中 103 張（450 次呼叫）；另外 `sp-nearmiss` 用新專輯頁多找出二十幾張只差署名或譯名的（Gerard《虚実の城》、Pageant《夢の報酬》、
  渡辺貞夫、寺下誠、Звуки Му、정태춘、Slot Machine、Ijahman、Elmo Hope 等）。寫入 104 張，讀回 104／104。
  - 年份差 3 年以上的 15 張逐張比過曲目、版權與卡片簡介，都是同一張的再版。
  - 退：Abbado《塞維亞理髮師》（維也納現場，卡片是倫敦交響 DG 1971）、Cziffra《匈牙利狂想曲》（10 首選集）、Synopsis 與 French Toast（同名別團）、Nadja《Bliss Torn from Emptiness》（2008 重錄版，卡片是 2005）、
    Rubinstein 夜曲（只有 11 首）、Boulez／Klemperer 的別人指揮版、Golden Gate Quartet（1955–60 另一批錄音）等。
  - 收：Edip Akbayram 1974（兩人合輯收齊原盤十首）、Mike Westbrook《Live》（同場現場加曲版）。
  - w78 後分類：台灣不能播 98、舊編號失效 389、審退 491、清單完整卻沒有 808、清單被截斷 1,403、沒有藝人 ID 689（含已搜過的）。


## 12-27，續跑「繼續把Spotify連結補齊」：w79 170 張

- 盲搜 90 張中 1 張（Brigitte Fontaine & Areski《Le Bonheur》）就停，改成先辨識新卡 464 張（auto 123、review 284），再搜 381 張。
- 主線審 211 張：收 169、退 42（標 `rules: main-1227`，沒有另派反方代理）。
  - 其中 89 張是上架清單記的「℗ 年份＋廠牌」、演出者、盤名都與 Spotify 一致，程式先分出來、主線逐行看過；其餘 122 張逐張看曲目、演出者、版權與卡片簡介。
  - 退的主要原因：同曲不同錄音（Stravinsky《浪子的歷程》1953 不是 1964、Previn 蓋希文 1971 不是 1960、梁祝是群馬交響版不是 Kenneth Jean 版、Fischer 匈牙利舞曲是 Hungaroton 舊錄音）、
    只有第一集（Podger《La Stravaganza》、Gigli《Andrea Chénier》）、同名不同盤（山本剛《Misty》不是 Live at the Misty）、混音或單曲。
  - 收而曲目不完全相同的：Steve Lacy《Dreams》（盒裝收齊整張）、Collard 佛瑞（整套含這張）、Barbirolli《傑隆修斯之夢》（主曲同錄音，少了附收的《音樂創造者》）、Thủy Triều Đỏ《Nắng mới》（十首歌齊，少兩首器樂版）。
- **發現**：`ALBUM_ONBOARDING.md` 沒有「接 Spotify 連結」這一步，新卡上架後多半是灰的。要不要加，等店主決定。

- 2026-12-28 店主：「要 加進新增專輯的固定流程」→ `scripts/spotify-link.mjs`、驗證器與 `ALBUM_ONBOARDING.md` §5.8。
  真資料試跑（副本，沒讓它看 KV 答案）：自動接上 7 張，全部跟 KV 相同。古典漏一張、配錯候選一張，原因都是 Spotify 用唱片公司正式盤名、
  歌手掛作曲家；改用 `preview.appleCollectionName` 查之後，配錯那張找到對的，漏掉那張在 Deezer 查到條碼，Spotify 額度用完還沒實搜。

## 12-28，「繼續找連結」：改用 Apple 正式盤名找（w80／w81 55 張）

- **原因**：以前拿卡片上的盤名去搜，Spotify 掛的是唱片公司的正式盤名（陳明章《幻之光》→《電影《幻之光》原聲帶》、부활《부활 Vol.1》→《Rock Will Never Die》、
  六喩、Ekki enn），所以找不到。缺口卡有 1,655 張已配好 Apple 專輯，正式盤名和曲數用 iTunes lookup 查得到（`apple-official.mjs`，不花 Spotify 額度）。
- `sp-official-pages.mjs`：拿正式盤名重比本機存過的 Spotify 歌手頁，197 張有對到，大多早已因台灣不能播或審退擋下；剩 75 張主線逐張看（sp-190／191，沒有另派反方代理），收 55、退 20。
  - 退的多半是 Apple 本來就配到別張：Joe Tex《I Gotcha》（精選）、北島三郎／森進一／石原裕次郎的全曲集（別的年份）；或同曲別的錄音：大地之歌（Klemperer）、《浪子的歷程》（1953）、《艾格蒙》、Kullervo（2020）、布魯克納五號（皇家大會堂）。
  - 貝多芬三重協奏曲（Barenboim／Perlman／馬友友）：2026 年盒裝裡的三重協奏曲是對的，但《合唱幻想曲》換成 Aimard／Harnoncourt 版，退。
  - Marcelle Meyer 拉威爾、Rozhdestvensky 施尼特克一號：以前因看不到演奏者判「無法確認」，這次逐軌演出者確認是本人，改判收（舊裁定留在 `prev-unsure:`）。
- `dz-official.mjs`：同樣用正式盤名在 Deezer 查條碼，1,655 張裡 788 張曲數與 Apple 相同、118 張曲數不同，留給 `sp-official-search.mjs`（花額度）。
- **試聽配錯 4 張，撤掉**：The Gap Band 1977（播的是 1982 年的 IV）、Mandrill《Mandrilland》（1970 首張）、杜麗莎《The Magic of Teresa Carpio》（1975 同名盤）、柳田ヒロ《Hirocosmos》（1972《HIRO》）。
  Apple 都沒有正確的那張，YouTube 也只找到精選或找不到，所以改成「沒有試聽」。找法：非古典、Apple 正式盤名與卡名沒有共同字的 78 張列出來看，其餘大多是譯名或拼法不同；
  外道、坂本九、Erroll Garner、The Consolers 等播的是精選或再版裡的歌，沒動，也沒有逐首核對。
- **Spotify 接錯 2 張，修正**（`kv-fix-20261228.json`）：Ultima Thule 1988 接到 Brian May 的混音單曲，連結拿掉、封面換回原盤；Tokimeki Records《透明なガール》接到單曲，換成十軌專輯。
  - 查法：已接連結中有頁面快取的 11,578 條，挑「只有 1 軌且盤名對不上」或「盤名帶 mix」的逐條看。沒有快取的 7,152 條隨機抽 60 條，沒有發現錯的。
- 봄여름가을겨울 的同名首張與《항상 기뻐하는 사람들》兩張卡配到同一張 Apple 專輯，可能是重複卡，未處理。

## 12-28，第二次「繼續找連結」：不花額度再補 80 張（w82 72／w83 8）

- **做法**：`sp-official-artists.mjs` 把 Apple 正式歌手名對到本機存過的 Spotify 歌手頁（缺的抓公開頁），再用 Apple 正式盤名比專輯。580 張有候選，出題 123 張（sp-192～195）。
  主線逐張看，沒有另派反方代理：w82 寫入 72 張；其中 1 張（Wire《The First Letter》）是程式自動配、看過 12 軌曲目，其餘是審過收下的。
- **程式漏洞（都在 `sp-apply.mjs`，已改）**：
  - 收下的裁定用的是題目檔的 ID，不是裁定上的 ID，改判成另一張時會寫進被退的那張。乾跑時發現（草蜢 III 被排成 IV），沒有寫進 KV；回查 633 條帶 ID 的裁定，已接的連結沒有一條等於被退的 ID。
  - 古典卡第一個候選被退，後面的就不看。改掉後多出 28 個候選，收 7 張（Abbado《塞維亞理髮師》、Terry Riley《In C》、David Lang、Silvestrov、張永宙、Dusapin、三大男高音 1990）。
    再加 Pollini 蕭邦練習曲（DG），共 8 張寫成 w83。其後幾輪候選（sp-197～200）都是別張，全退。
  - 只有 1–3 軌的單曲現在一律送審（以前盤名相同就自動接）。
- **古典的判斷依據**：逐軌秒數對 Apple 已配好的版本，Apple 有列演出者。Navarra／Barbirolli 艾爾加、Richter 拉赫曼尼諾夫二號＋柴可夫斯基一號都是每軌相同，收。
  退而可能有爭議的：Mravinsky 蕭八（看不出是不是 1982 年那場）、三重協奏曲（合唱幻想曲秒數不同）、費雪迪斯考《冬之旅》（標 1985，但秒數和 Brendel 版不同）。
- **整張專輯接到同名單曲，修正 11 張**（`kv-fix-20261228b.json`，讀回 11/11）：
  - 換成整張：Barbara Lynn、iri《Shade》、Linear Movement、Jessie Montgomery《Strum》、Stockhausen《Kontakte》、Frankie Knuckles《Your Love》（換成 1987 年 Trax 版，不是 2020 混音）。
  - Spotify 沒找到整張，連結拿掉：Gombloh、Bong Peñera、John Holt 兩張、張清芳《激情過後》。Bong Peñera 已在 Deezer 查到整張的條碼，下次用額度搜。
  - 查法：有頁面快取、3 軌以內、標成單曲或只有 1 軌的 49 條逐條看。長曲一首就是整張的（Fela Kuti、Kevin Drumm 等）沒動。沒快取的 7,093 條正在用 `sp-linked-pages.mjs` 抓頁面，抓完要再查一次。
- **試聽配到別次錄音，修 3 撤 1**：Pollini 蕭邦練習曲（原配早年錄音 → DG）、Joshua Bell《The Red Violin》（原配 1998 電影原聲 → 2007 協奏曲）、
  de Larrocha《Iberia》（原配 1961 → 1973 Decca）；James Moody 1951 巴黎那張 Apple 沒有、YouTube 沒找到，撤掉 1961 年的錯試聽。這幾張是審稿時順手看到的，沒有全面查古典試聽。
- **w84 11 張**：Newtone 新上架 234 張裡有 109 張沒連結（那條線遇到額度不夠）。同一套免費方法配到 11 張，每軌秒數都與 Apple 版相同，寫入並讀回 11/11。
  其餘的留給 `sp-official-search.mjs`；正式盤名與條碼已補查 93 張（86 張曲數相同）。

## 12-28（三）全池已接連結對頁面稽核、更正 83 張；w85、w86

- **做法**：`aud-linked.mjs` 把已接的 18,958 條連結對本機快取的專輯頁（18,815 頁有快取，143 頁沒有）比三件事：歌手名、盤名、曲數過少。
  人工看過沒審過的 39＋525＋592 條。歌手名不合的多半只是中日韓文與羅馬字寫法不同。這三項都合、但其實是別的錄音的，這次查不出來。
- **換成正確專輯 50 張**（`kv-fix-20261228c.json`，讀回 83/83）：
  - `ennio morricone|per un pugno di dollari`：兩首的單曲 → 整張原聲帶
  - `art blakey and the jazz messengers|moanin'`：單曲 → 整張
  - `abdullah ibrahim|mindif`：單曲 → 整張八首
  - `ultravox|vienna`：單曲 → 整張
  - `interpol|this mirror weighs a ton`：先行單曲 → 整張十二首
  - `brian eno|ambient 1: music for airports`：兩分鐘的單曲 → 整張四首
  - `thelonious monk|thelonious monk with john coltrane`：單曲 → 整張七首
  - `arcade fire|everything now`：單曲 → 整張十三首
  - `kraftwerk|autobahn`：單曲版 → 整張五首
  - `小柳ルミ子|京のにわか雨`：單曲 → 整張十二首
  - `the lemonheads|it's a shame about ray`：四首的 EP → 整張
  - `museo rosenbach|zarathustra`：只有五首的 EP → 整張八首
  - `rhythim is rhythim|strings of life`：縮短版單曲 → 三首的 12 吋
  - `love|love`：接到 Love Spells 的新專輯 → 正確的 1966 年首張（十六軌秒數與 Apple 相同）
  - `westside gunn|pray for paris`：舊頁已空 → 正確版本
  - `goblin|phenomena`：2007 合輯版 → 卡片寫的 1997 版
  - `jule styne|gypsy`：2015 倫敦卡司 → 1959 原百老匯卡司
  - `conan gray|kid krow`：Decomposed 重編版 → 原專輯
  - `jpegmafia|lp!`：OFFLINE 版 → 《LP!》（秒數與 Apple 相同）
  - `clifford brown & max roach|at basin street`：另一張現場錄音 → 正確的錄音室專輯
  - `roni size / reprazent|new forms`：2008 重做版 New Forms2 → 原專輯
  - `ultravox|lament`：2024 重混 → 2009 重製（含原專輯）
  - `refused|the shape of punk to come`：2024 別人翻唱的致敬輯 → 原專輯
  - `crystal castles|crystal castles`：接到第二張 → 2008 首張
  - `rancid|rancid`：接到 2000 年第五張 → 1993 首張（秒數與 Apple 相同）
  - `mylène farmer|ainsi soit je...`：伴奏版 → 原專輯
  - `gary burton & chick corea|crystal silence: the ecm recordings 1972–79`：只有第一張 → 整套二十八首
  - `grateful dead|workingman's dead`：2023 重混 → 原專輯
  - `marvin gaye|what's going on`：2026 新編輯版 → 原專輯
  - `蘇打綠 sodagreen|冬 未了`：2025 重錄的蘇打綠版 → 2015 原版
  - `stone temple pilots|stone temple pilots`：接到 2018 同名專輯 → 2010 這張
  - `philip glass|einstein on the beach`：1993 重錄 → 1979 原錄音
  - `harry partch|delusion of the fury`：2022 別團重錄 → Innova 版（秒數與 Apple 相同）
  - `dimmu borgir|enthrone darkness triumphant`：2008 重混 → 原專輯
  - `gennady rozhdestvensky|schnittke: symphony no. 1`：不明單軌版 → Melodiya 版（四樂章秒數與 Apple 相同）
  - `the weeknd|dawn fm`：Alternate World 版 → 原專輯
  - `andrew lloyd webber|the phantom of the opera`：2004 電影版 → 1986 原倫敦卡司
  - `eminem|the eminem show`：消音版 → 原版
  - `slim thug|already platinum`：2015 Reloaded → 2005 原專輯（秒數與 Apple 相同）
  - `florence + the machine|everybody scream`：Chamber Version → 原專輯
  - `eddie gale|eddie gale's ghetto music`：2017 重錄 → 1968 原專輯（秒數與 Apple 相同）
  - `otto klemperer|beethoven: fidelio`：匈牙利語選段 → 1962 錄音室全曲（秒數與 Apple 相同）
  - `caetano veloso|caetano veloso`：接到 1986 同名專輯 → 1968 這張
  - `aaron neville|tell it like it is`：2009 選輯 → 1966 原專輯（秒數與 Apple 相同）
  - `diana ross|diana ross`：接到 1976 同名專輯 → 1970 首張
  - `lykke li|eyeye`：整張倒放的版本 → 原專輯（秒數與 Apple 相同）
  - `intrusion|the seduction of silence`：2025 另一張選曲 → 原專輯（秒數與 Apple 相同）
  - `ligabue|buon compleanno elvis`：別人翻唱的致敬輯 → 原專輯（秒數與 Apple 相同）
  - `chen qigang 陳其鋼|iris dévoilée`：2026 西雅圖現場 → 卡片寫的巴黎錄音（秒數與 Apple 相同）
  - `lee konitz|lee konitz plays with the gerry mulligan quartet`：四首的 EP → 收齊那幾場的十二首
- **連結拿掉 33 張**（目前這條是錯的，本機快取裡沒有正確的）；錯的 ID 記進 `sp-verdicts.json`（`rv-batches/sp-203.json`），不會再被提名：
  - `bobby womack|across 110th street`：新混音單曲，不是原聲帶
  - `ennio morricone|once upon a time in america`：單曲
  - `abdullah ibrahim|water from an ancient well`：單曲
  - `astor piazzolla|libertango`：單曲
  - `ちあきなおみ|四つのお願い あなたに呼びかけるちあきなおみ`：單曲
  - `john carpenter|christine`：2017 重錄單曲
  - `john barry|goldfinger`：別的選輯，曲目不同
  - `松田聖子|風立ちぬ`：四首的單曲
  - `yuja wang 王羽佳|the berlin recital`：只有安可曲的 EP
  - `smack|smack`：同名別人
  - `ladysmith black mambazo|shaka zulu`：2017 重錄版
  - `james brown|live at the apollo`：接到第二集
  - `jonathan larson|rent`：2005 電影版，卡片是 1996 原百老匯卡司
  - `vincent peirani|living being`：接到第二集
  - `paolo fresu quintet|thinking`：接到另一張《Think》
  - `jerry bock & sheldon harnick|fiddler on the roof`：2016 重演卡司，卡片是 1964 原卡司
  - `social tension|macbethia`：2014 重錄專輯（找不到原版封面，圖先不動）
  - `fathers|fathers`：接到 2005 年別的樂團
  - `yehudi menuhin & ravi shankar|west meets east, volume 2`：接到第一集
  - `peter brötzmann|nipples`：接到《More Nipples》
  - `phương dung|sơn ca 11 - tiếng hát phương dung`：另一張選輯，曲目不同
  - `sidney bechet|sidney bechet and his blue note jazz men`：另一張選輯，曲目不同
  - `elmore james|the sky is crying`：另一張選輯，曲目不同
  - `györgy kurtág|kafka-fragmente`：2022 別人錄的版本
  - `pj harvey|dry`：接到 Demo 版；原專輯在 Spotify 台灣不能播
  - `average white band|awb`：接到 2016 別張；原專輯在 Spotify 台灣不能播
  - `patsy cline|patsy cline`：1998 選輯；1957 原專輯在 Spotify 台灣不能播
  - `mica levi|monos`：單曲；整張原聲帶在 Spotify 台灣不能播
  - `osvaldo golijov|la pasión según san marcos`：2025 新錄現場，卡片是 2000 首演錄音
  - `julius eastman|femenine`：別團錄音，卡片是 Apartment House
  - `istván kertész|dvořák: symphony no. 9 from the new world`：2015 出版的 SWR 現場，卡片是倫敦交響 Decca
  - `vitorino|semear salsa ao reguinho`：2025 找來賓重錄的紀念版
  - `various artists|music of indonesia, vol. 2: indonesian popular music: kroncong, dangdut, and langgam jawa`：接到 1961 年別的專輯
  - 其中《Christine》和《FATHERS》隨後在歌手頁找到整張（每軌秒數與 Apple 相同），寫成 w86。
  - 台灣不能播的四張（PJ Harvey、Average White Band、Patsy Cline、Mica Levi）照 sp-apply 既有規則不接。
- **看過、留著不動**：Tetrack《Trouble》接的《Trouble Backstage》標 Mighty Diamonds，但 Tetrack 六首都在裡面；
  左小祖咒接的是上集（Apple 也是分上下集）；Harry Partch、Schnittke 一號依 Apple 秒數換版。
- **w85 12 張**：Teebs、Carlos Niño、Red Snapper、Actress 等，每軌秒數與 Apple 相同；Horace Silver Trio Vol. 2 接收齊 1953 年錄音的十六首合編版。讀回 12/12。
- **試聽修 2 張**（`pv-fix-1228c.json`）：Hank Mobley Quartet 原配《Hank Mobley》→ 1955 年四重奏那張；Kertész《新世界》原來的西南廣播現場版已撤下 → 倫敦交響樂團 Decca 錄音。
- **工具**：群星頁（Various Artists、Original Soundtrack）不再做「盤名差一點」比對，那只會提出別部電影的原聲帶。

## 12-28（第三輪）：Apple 正式盤名搜尋，w87

- **結果**：寫入 317 張，複核後撤 8 張，另補 4 張被 `sp-apply` 舊紀錄略過的，**淨增 313 張**。讀回 317/317，修正 12/12。缺口 4,347 → **4,034**（05:53 UTC）。
- **審法**：`sp-dur.mjs` 拿 Spotify 公開頁的每軌秒數對 Apple 版，不吃 API。裁定在 `rv-batches/sp-208.json`（收 313、退 29）。
- **古典搜法改了**：只用盤名搜，43 張有 24 張是同曲別人的錄音；改成「盤名＋演出者」、不加欄位，重搜 19 張對 18 張，新搜 140 張中 132 張。同曲數的結果全留在 `cands`，用秒數挑。
- **秒數相同不等於配對正確**：只證明 Spotify 和 Apple 是同一張，Apple 配錯就一起錯。寫入後才回頭查到，已撤：
  - `irish coffee|irish coffee`：2004 年復出後的新專輯，不是 1971 年那張（試聽一起撤）
  - `mississippi john hurt|worried blues`：MusicBrainz 的 1964 年 Piedmont 歌單是另外十首（試聽一起撤；**卡片簡介點名的〈Louis Collins〉〈Monday Mornin' Blues〉也不在那十首裡，簡介待查**）
  - `miklós rózsa|ben-hur`：88 軌電影配樂，卡片是 1959 年唱片版
  - `this heat|repeat`、`adonis|no way back`：只有其中一軌
  - `scott ross|d. scarlatti: sonatas`、`rachel podger|vivaldi: la stravaganza`、`salvatore accardo|paganini: violin concertos`：只有全集裡的一集
  - 這八張裡 Irish Coffee、Adonis、Podger、Ben-Hur 的封面改成 Cover Art Archive 的原盤封面（看過圖）。
  - `orhan gencebay|batsın bu dünya` 沒寫入：1976 年 Kervan 原盤十首裡只有三首在這版上。
- **以前退過、這次改收的**：XPDC（MusicBrainz 1990 年歌單十首全中）；Mravinsky 蕭八（Philips 1982 年版秒數 1473/367/377/577/778，本版 1516/381/385/592/799，各樂章都長 2–4%；推測是 Philips 版音高偏高的同一場錄音）；
  二合一、擴充版（Hutcherson、Blakey、Curren$y、Preisner）照「完整包含可接」的規則收。
- **補了 `sp-recheck.mjs`**：列出「以前退過又收下」和「簡介點名的歌一首都沒有」的卡，**之後寫入 KV 前先跑**。
- **試聽**：換 5 張（`pv-fix-1228d.json`：The Persuaders 改錄音室版、Santa Esmeralda 改沒標重錄的版本、Mehta《Il trovatore》改 1969 年那套、Art Hodes 與 Lou Donaldson 改播卡片那場的曲子）；
  撤 6 張（`pv-withdraw-1228*.json`：Karajan《Boris Godunov》、Jochum 布魯克納五號、Big Bill Broonzy、The New Blockaders、Irish Coffee、Mississippi John Hurt），都是別的錄音，沒找到對的版本。
- `apple-official.mjs` 每次先刪掉試聽已撤或已換的舊盤名（這次刪 14 筆）。

## 12-29：Apple 正式盤名搜尋第二輪，w88

- **結果**：寫入 332 張，讀回 332/332。缺口 4,034 → **3,702**（06:16 UTC）。裁定在 `rv-batches/sp-209.json`（收 332、退 53），人工決定在 `sp-dec-209.json`。
- **命中**：古典 347 次中 230 張有候選；非古典 220 次中 151 張。API 用量 567 次（05:53～06:11 UTC）。
- **寫入前先跑了 `sp-recheck.mjs`**，因此擋下兩張：Peter Brötzmann《Solo》1976（接到 2011 年現場的三首，MusicBrainz 的 FMP 原盤是另外十二首）、Era 1996（接到 2002 年重編版）。
- **以前退過、這次有證據改收的**：
  - Mravinsky 蕭五：與 1992 年 Erato（1984-04-04 現場）每軌差 2–4 秒，和 1973、1978 年現場差較多。
  - Elision《Barrett: Chamber Works》1993：NMC 2012 年版有 Etcetera 原盤八軌，多一首〈Codex I〉。
  - Kaaos、Hipnosis、High Tide、Lowlife、Alpha & Omega：原專輯整張都在擴充版或二合一裡。
- **只收全集一部分、不接**：Koopman 清唱劇全集（只有第六集）、Kirkpatrick 六十首（只找到二十一首的選輯）。
- **試聽撤 2 張**（`pv-withdraw-1229.json`）：Peter Brötzmann《Solo》、Shuko & F. of Audiotreats《Cookies & Cream》（配到 2021 年第五集，卡片是 2011 年第一集）。
- **新工具 `sp-durrev.mjs`**：把秒數比對結果分成「合」和「待看」，套用人工決定後寫裁定檔。

## 12-30：Apple 正式盤名搜尋第三輪（文字搜尋做完），w89

- **結果**：寫入 122 張，讀回 122/122。缺口 3,702 → **3,580**（06:42 UTC）。裁定在 `rv-batches/sp-210.json`，人工決定在 `sp-dec-210.json`。
- **API 用量**：557 次（文字 496 次中 122 張有候選，條碼 60 次中 14 張，補查 1 次）。
- **寫入前改退**：
  - Exos《Strength》：2025 年版缺〈In Front Of〉〈Reds〉。
  - The Stalin《Fish Inn》：秒數和 1984 年原盤最多差 36 秒，可能是重混版。
  - 青山《淚的小花》：精選輯，沒有原盤曲目可核對。
  - Little Richard 1958：同一個 ID 以前退過（2010 年混合精選），維持。
- **試聽改 2 張**（`pv-fix-1230.json`）：
  - Dfalt《Dfalt》：2011 年 EP → 2015 年 Plug Research 專輯。
  - Вагиф Мустафазаде《Джазовые Композиции》：1975 年《Севиль》→《В ожидании Азизы》，後者收有簡介點名的〈Чернобровая〉。Spotify 用這個盤名搜不到。
- **剩下的缺口**（`node sp-gapstat.mjs`，每張只算一類）：
  - Apple 沒配到、也沒有候選 2,273
  - Apple 有、正式盤名在 Spotify 搜不到 696
  - Apple 沒配到、找過的候選都不對 309
  - 台灣不能播 197
  - 找到的是別張，審掉 81
  - 其他 24
- **再搜划不划算**：以前用盤名＋藝人搜過的卡，Apple 有的 857 張中 260 張有命中，Apple 沒有的 358 張只中 6 張（1.7%）。還有 2,324 張從沒用 API 搜過，照這個比率估計只會多約 40 張，要花約 4 天額度。

## 補試聽：同一段錄音（12-30）
- **起點**：沒有試聽的卡 2,075 張（店主同意改補這批）。結果 **1,625**，補了 450 張：Apple 434、YouTube 16。
- **做法**：專輯不在 Apple，但同一段錄音常收在精選輯、套裝或別的版本。曲目與秒數取自 Spotify 頁或 MusicBrainz 12-30 匯出檔（有曲目 1,722 張、有秒數 1,524 張）→ 同一位藝人、同曲名、秒數差 2.5 秒內 → 播那一首（note `same-recording`）。
- **收件門檻**（`pv-song.mjs`）：
  - 秒數差 1.2 秒內；或同一張 Apple 專輯裡有 3 首以上秒數都合。
  - 古典要同一張至少兩軌都合。
  - 盤名／曲名帶 live、remix 等字樣的，要過半曲目都在那一張才收。
  - 來源沒有秒數的（`--titles`），要同一張裡 4 首以上且過半曲名都合。
  - 挑哪首：照 Apple 回傳的順序取最前面的。沒有官方文件說明這個順序，抽看 10 位藝人，知名藝人的代表作都排在前面。
- **借來的試聽不給 Apple 連結**：340 張標 `previewOnly`（Apple 那張不是卡片這張，執行索引的網址段留空）；94 張 Apple 專輯收齊九成以上曲目，照常給連結。
- **二合一**：Spotify 接的是二合一／擴充版時，先用 MusicBrainz 原盤曲目剪掉別張的歌再比。
- **主線審稿**：看過腳本標出來的可疑列，退 16 張（`pv-song-reject.json`，每張有理由；多半是現場盤配到錄音室版）；《Fame》原聲帶改播 Irene Cara 的主題曲（`pv-song-pick.json`）。沒被標出來的沒有逐張看。
- **YouTube**：70 張從沒查過的卡查完，自動收 4、審稿收 4、退 4。MusicBrainz 掛的 YouTube 連結看過標題與頻道，列 18 張進 `yt-manual.json`，12 張用上（其他 6 張 Apple 已有）。
- **還沒有試聽的 1,625 張**：有秒數但 Apple 找不到同一段錄音 1,127；查不到曲目 324；只有曲名、沒配到 139；曲目太少 20；配到但退件 15。其中 10 張是店主自己關掉的。
- **Apple 額度**：搜尋約每 2 秒一次，再快就 403；`lookup` 可以一次帶 8 個藝人或專輯 ID，不吃搜尋額度。

## w90、w91：條碼與新配到的專輯（12-31）
- **w90 30 張**（sp-211）：131 張用條碼查，中 33；連同上一輪沒裁定的列，收 30、退 14。多半是 King／Denon 的日本爵士，Spotify 用片假名盤名，文字搜不到，條碼才找得到。
- **w91 20 張**（sp-212）：昨天補試聽時多配到的 Apple 專輯拿去搜 Spotify（23 張），另用條碼查 15 張。收的有不少是把原盤收齊的套裝或二合一。
- **讀回** 30/30、20/20。缺口 3,580 → **3,530**（卡池 23,283）。
- 高橋悠治那張《Distant Voices》是二合一，前三軌的演奏者就是 Lacy、高橋、小杉三人，收。
- **昨天的試聽撤下 3 張**（`pv-withdraw-1231.json`、`pv-withdraw-1231b.json`）：
  - Warzone：配到 1996 年重錄版。
  - Ghostdance：2013 年同名的別團。
  - Jazz Orkestar Radio-Televizije Beograd：曲目取自 2005 年精選，無法確認是 1963 年首張。
- **《Silent Hill 2》（2024）** 改播簡介點名的〈Theme Of Laura II〉。
- **新工具 `pv-song-desccheck.mjs`**：拿簡介點名的歌核對曲目表。核對時的 432 張裡，197 張有對到、195 張簡介沒點名、40 張點名的都不在；這 40 張逐張看過，只有 Ghostdance 配錯。Jazz Orkestar 是另外看年份差太多的卡時發現的。以後跑同一段錄音比對，審稿要加這一步。
- 沒有試聽的卡 1,625 → **1,628**。

## w92：關鍵字寫法錯了，改純文字重搜（2027-01-01）
- **以前的搜尋寫法漏很多**。拿 20 張已知有連結的卡比：欄位式 `album:"盤名" artist:"藝人"` 找到 5 張，純文字「藝人 盤名」找到 19 張。之前「Apple 沒有的卡命中率 1.7%、不值得搜」是用欄位式得到的數字，**作廢**；用欄位式搜過的也要全部重搜。
- **新工具**：`sp-plain.mjs`（一張 1 次額度，專輯與單曲結果都存前 10 名）→ `sp-plain-check.mjs <簡介檔>`（抓公開頁曲目，逐軌比歌名與秒數）→ `sp-plain-review.mjs <NNN> [決定.json] [--write]` 審稿。
- **第一批 384 張**（都是 Apple 有的卡）：收 83、退 64（sp-213），寫入 **82 張**，讀回 82/82。這 82 張裡 79 張以前用欄位式搜過沒中。Derek Bailey《Ballads》曲目全合，但 Spotify 上已不能播，沒寫。
- **`rejected.json` 改成可解封**：那份是整張卡不再配，但退的其實是某一張錯的；主線逐軌核過收下別張的，`sp-apply` 放行（這次解封 Koyaanisqatsi、Les Demoiselles de Rochefort、Cats 三張）。
- **Landowska《郭德堡》**：Spotify 盤名寫 1933 年錄音，但每軌秒數與 BMG 1992 版（1945 年錄音）幾乎相同，與 EMI 的 1933 年版差很多，判定盤名標錯，收。
- **The Persuaders**：以前兩方意見不一而退；這次 12 軌秒數與 Apple 版全合，前十首是原專輯，收。
- **Orhan Gencebay《Batsın Bu Dünya》**：維持以前三次的裁定，不收。
- **Nat King Cole《Love Is the Thing》**：只有 10 軌，原盤 12 軌，但 10 首都與 Apple 版同一段錄音，收。
- **試聽放錯版本 2 張，已換**（`pv-fix-0101.json`）：あがた森魚《日本少年》原本放 1999 年重製版，換成 1976 年原盤的〈ヂパング・ボーイ〉；Prêtre《Werther》原本放別的指揮與歌手，換成 1969 年巴黎管弦樂團那套的〈Pourquoi me réveiller〉。
- 缺口 3,530 → **3,448**。

## 2027-01-01 遊戲試聽對齊主站、YouTube 手動補 15 張

- 收的條件：影片標題寫明藝人、盤名，年份或廠號對得上，不是別場現場。1976《Late Summer of 1976》、Abbado 馬勒第六號（遊戲用）本來就是現場專輯，收現場。
- Zorn《Cobra》收標 1987 的〈Allegro〉，不收 2002 年 Tzadik 那一場。
- 不收：Schwarzkopf 與 Moore 1967 年的 Wolf 單曲影片（分不出是專輯還是那年的告別音樂會）；Boult 與倫敦愛樂的〈Nimrod〉（沒寫年份，他錄過不只一次）；Brötzmann《Solo》沒找到。
- 遊戲名盤有指定名曲片段的，以那一段為準，主站的 YouTube 不蓋過去。

## w93：核對程式漏掉真正那張；用秒數重比（2027-01-02）
- 店主：「碧玉也一定有 但主站卻沒有」。查了她 8 張卡：7 張有連結，缺的是 1977 年同名專輯（冰島 Fálkinn 發行）。用專輯名、本名、10 首歌名在台灣、冰島市場搜，都沒有這張，維持空白。
- 同一批被問的 3 張：竹内まりや《Beginning》只有日本市場有（36BRn0ckMgu8ePVx2wnun8），台灣搜尋結果沒有，不掛；浅川マキ《Cat Nap》兩個市場都搜不到，只有〈こころ隠して〉收在精選輯；**Rubinstein《Nocturnes》台灣有，是漏掉的**。
- **漏掉的原因**：`sp-plain-check.mjs` 每張卡只留一張候選進審稿，而且用「歌名命中」排。古典曲目每個版本歌名都一樣，別次錄音排到第一，被退之後真正那張就沒人看到。改成秒數也計分，另收「藝人名對不上、但歌名與秒數都合」的候選；302 張還缺的重新核對。
- **新工具 `sp-cache-match.mjs`**：缺連結的卡，拿曲目秒數照順序比對以前抓過的 20,879 張 Spotify 專輯頁，不花搜尋額度。盤名寫法不同的（ハット・トリック↔Hat Trick、？↔陳奕迅2011 "?" 國語專輯）靠這個才對得出來。
- 收 50、退 30（sp-214），寫入 **50 張**，讀回 50／50。缺口 3,448 → **3,398**。
- Bola Sete《Ocean》：12-24 因為沒有原盤曲目而不收；這次查到 MusicBrainz 的 1975 年 Takoma 版 11 首，全在《Ocean Memories》裡，改收。
- Fred Cockerham 等《Stay All Night》：維持先前裁定，2004 年 CD 只有六首出自 1973 年原盤，不收。
- The Contemporary Jazz Quintet《Multidirection》：只有兩張合一的版本，不收。

## w94、w95：純文字搜尋第二天（2027-01-02）
- 搜 565 張（Apple 有的 376、MusicBrainz 有秒數的 189），再做一次秒數比對。審稿 209 張（sp-215）：收 126、退 83，寫入 **126 張**（w94 125、w95 1），讀回全數相符。缺口 3,398 → **3,272**。
- 命中：Apple 有的 376 張收 119；有秒數的 189 張只收 6（約 3%）。Apple 有的那批搜完了。
- 第二類（曲目只對上一部分）幾乎都是精選輯、合併盤或別張，只收 9 張。
- Count Basie《Basie Rides Again》：十二首曲名與順序相同，盤名也寫明；MusicBrainz 的秒數多數對不上，以曲目表為準收下。
- 不收：Mike Patton《Adult Themes for Voice》、Fid Mella《Tatas Plottn》（台灣不能播）；raison d'être 的 Sublime Edition（重新錄音）；Bobby Hutcherson《Inner Glow》（只有 2011 年三十首合輯）；Earl Cunningham（2019 年合輯，無法確認是 1983 年那張）；Hans Zimmer《Diamond in the Desert》（一軌單曲）。
- **NHK'Koyxeи《Dance Classics Vol. II》的試聽原本掛成第一集**，改成第二集〈112〉（Apple 1501440664）；Spotify 也改掛第二集。掃過試聽索引裡卡名與 Apple 盤名都寫集數的卡，集數不符的只有這張要改（另兩張是合併盤、原名寫法不同）。
- **`sp-apply.mjs` 修正**：以前掛過又撤下的卡會永遠略過，改成只擋同一個 ID。Big Bill Broonzy《Sings Country Blues》12-23 那波掛錯 1956 年 Period 那張，撤下後就卡住；這次找到正確的，十二首相同。

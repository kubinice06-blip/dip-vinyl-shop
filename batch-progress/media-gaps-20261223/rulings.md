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

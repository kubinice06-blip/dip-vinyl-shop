# Newtone downtempo 線：主線裁定

店主 2026-12-28：「先上架」（Newtone 名單 506 張，恍惚 356＋頹靡 150）；先前已定「506張全上」。

## 名單
- 刪 34 張：DJ 混音輯、別人歌曲的選輯（Late Night Tales 三張）、池裡已有的（Kruder & Dorfmeister《DJ-Kicks》、cLOUDDEAD、The Orb、Boards of Canada《Inferno》、NoW、Tosca、Boozoo Bajou 兩張、Actress《Karma & Desire》）、同名單換顏色的重複。逐張理由在 `curate.txt`。
- README 原本寫「嘻哈／dub 盤也汰」；店主講的是全上，所以**嘻哈和 dub 留著**，只刪上架規則不收的。剩 472 張，分 10 批（`batches.json`，同一位藝人放同一批）。
- EP 走 `electronic` 例外（`ALBUM_ONBOARDING.md`「曲風 release type 例外」），店主核可的名單，逐張附兩個以上來源。

## 流程（給下一批、下一個工作階段）
1. `01-list.py`（名單、去重）→ 背景抓 `02-mb.py`（MusicBrainz）、`03-bc.py`（Bandcamp）、`04-src.py 1-506`（樂評）、`05-apple.py`＋`05b-apple2.py`（Apple）。中間檔不入版控，重開容器要重抓（樂評約 20 分、Bandcamp 約 15 分、Apple 約 15 分）。
2. `06-packet.py <批>` 產研究包 → 4 組 Sonnet 照 `dispatch-research.md` 查 → 2 組 Opus 照 `dispatch-write.md` 寫（鉤子、簡介、藝人介紹一起寫）。
3. 主線：`07-rows.py <批>` 逐張審 → `08-ident.py <批>` 定身分（人工補 `ident-pick.json`）→ `11-covers.py <批>`（要 python3.13＋Pillow）看封面 → `09-manifest.mjs <批>` → prepare gate。
4. `scripts/popular-preview.mjs manifest` → `10-publish.mjs <批>`（card_catalog＋KV）→ `publish-manifest --write-preview` → `--write-pool` → `--published` gate。

## 第 1 批主線審稿
- 465《GISEKE》刪掉封面設計那句；46《Be Thankful》改掉「這位蘇黎世製作人是瑞士人」這種繞口的寫法。
- 名字統一：quickly, quickly、HNNY、bar italia、Nourished by Time、Silent Poets 照官方寫法。
- 18《A Louder Silence》最後一句主詞不清，改成「他偶爾也開口唱」。
- MusicBrainz 12-28 一整個上午忙線（503），身分改查 Lidarr 的 MusicBrainz 鏡像（`02b-lidarr.py`，同一組 release-group MBID）。
- 17 MusicBrainz 盤名寫成符號 ▲；49 掛名 Herb Pilhofer（素材的作曲家）；53 掛名 Steve Huerta：都是同一張，用原卡片寫法。
- 19《Madvillainy Demos》年份取首次正式發行（2008 年卡帶），不取 2024 年黑膠。

## 第 2 批主線審稿
- 名字照官方：FloFilz、《Cenário》、RIP Swirl、ABUNAI、《Rivington Não Rio》、《Every Color of Darkness》。
- 450、452 是 Budgie 與 The Alchemist《The Good Book》裡 Budgie 的那一半，簡介照實寫，年份用當年首發（2017、2014）。
- 114 媒體稱 EP、MusicBrainz 建檔為 Album（8 首），照 Album 上架，簡介寫 EP。
- 58《Only Mountain》不寫「首張」（2007 年的《Earthtones & Concrete》更早）。
- 52《Chrysalis》MusicBrainz 查無，走人工身分；同名的波士頓老團 Abunai! 是別人。

## 第 3 批主線審稿
- 刪 88 Fishmans《Night Cruising 2018》：6 首的精選黑膠，原曲所在的專輯池裡已有。
- 98《Total Sellout》是舊作精選，但 MusicBrainz 建檔為 Album，當第一張實體長篇收；110《Children of Alice》同理。
- 95《Without You》是混音輯：客人重寫詞重唱，等於新的一張，照 Album＋Remix 收。
- 216《A Cosmic Serenade》MusicBrainz 查無，走人工身分。

## 第 4 批主線審稿
- Spotify：12 Summers Sons《Undertones》只找到器樂版 EP，退回再找；30 ASC、47 Jon Hassell（加長版，含原專輯）照收。
- 刪 181 Alsy、198 C.Tappin：EP 且 MusicBrainz 查無。

## 第 5 批主線審稿
- 刪 205 Teal《Original Watercolour》（6 首 EP，MusicBrainz 查無；Teal 的介紹仍掛 267）、222 Kaman Leung（查不到材料）。

## 第 6 批主線審稿
- 刪 226（單曲）、237 Chief（查不到材料）、239（同一首歌的各版本）、240 Ad Bourke《Mirage》與 251 Haramia Tapes《PFUNK》（EP 且 MusicBrainz 查無）。
- 252、272 MusicBrainz 建檔類型是 Other，視同專輯；235《Roots》是自己歷年錄音的集結，照 MusicBrainz 收 Album。
- 264 盤名改《2nd》。

## 第 7 批主線審稿
- 刪 290 Karriem Riggins《Alone》（池裡《Alone Together》的其中一張）、296 Knxwledge（Newtone 拼成 Kauliflower，池裡已有《Kauliflowr》）、300 Riow Arai（查不到材料）、304 Black Pocket（沒有可靠封面、年份只有店家頁）、322 Kae（EP 且 MusicBrainz 查無）。
- 因為 296 這種拼錯字漏掉的重複，把剩下各批用模糊比對重掃一次：多抓到 394 Smith & Mighty《Bass Is Maternal》、449 URBS《Geheimland》，一起刪。
- 287 Combat! 封面抓到同名鞭擊金屬團，改 Apple 1136300776；291 是實體照片，改 Apple 523439259。
- 288 改掉「故意借用流行語 lit 當縮寫」的繞口開頭。311 本人稱專輯、MusicBrainz 建檔 EP，照 EP 例外收。

## 第 8 批主線審稿
- 刪 341（10 首裡 7 首是別人的混音）、357（EP 且 MusicBrainz 查無）、367（連續混音卡帶）、369（首發年份查不到）、374《Luvraw》（整張收在 423《Completo》裡）。
- 336 Leslie Winer 是首套生涯精選，MusicBrainz 建檔 Album＋Compilation，照 Album 收；345、347、349 是同一人自己的作品集結或 dub 版，照 Album 收。
- 名字照官方：Borngräber & Strüver、Move D & Thomas Meinecke、NICKELMAN、《It's Ok, B U》。
- 365 Ogiyy《Duality》查不到材料，刪。
- 試聽：iTunes 搜尋 API 中途開始回 403，`05b-apple2.py` 把失敗記成「查無」；改用 Apple Music 網頁重搜（`05c-apple3.py`），第 8 批補回 5 張，第 2 批 502 Paul White 也補回。

## 第 9 批主線審稿
- 刪 375（只有兩首歌加 dub 版）、426（接別人曲子的混音 CD）、425（CD 單曲）、409（曲子都是別人重組的，沒有本人）、416（EP 且 MusicBrainz 查無）、441（只有一個網站有資料、年份查不到）。
- 418 Anji 是未成年人：簡介與介紹不寫年齡、學校、健康資訊。
- 432《Kheper Wax》是 2012 年《Kheper》的 dub 版，身分掛 MusicBrainz 的《Kheper Dub》（2014）。
- 380 Jesse Rae 是未發表電影配樂的首次發行，照 Album 收。
- 名字照官方：Petr YAC、P-Sol、BBH、ind_fris、TRjj、Daylight Robbery!、こだま和文（卡池既有寫法）、《Small Moments》、《We're New Again: A Reimagining by Makaya McCraven》。

## 第 10 批
- 刪 480（6 首 EP，只有店家一個來源）、484、487（年份只有店家頁更新日、沒有第二個來源）。
- 盤名照官方：《Voodoo of the Godsent》《A Way to Find the Day》《Dive Reflex Service 01》。
- 458 E Ruscha V《Thinking A View》找不到可靠封面，刪（簡介已寫好在 `write/b10-w1.json`）；488 Gebo 盤名與封面無法確認，刪。
- 第 7 批漏研究的 6 張與第 10 批最後 10 張由主線自己寫（`write/b7-w3.json`、`write/b10-w2.json`）。

## 收尾
- 472 張 → 上架 433 張，刪 39 張（逐張理由在 `drop.json`）。
- 子曲風：Spotify／Last.fm 查不到標籤的 369 位藝人照研究稿寫進 `genre-artist-map.json`（`18-genre-map.py`），只在標籤落空時生效。
- Spotify：額度用完的標 deferred，另一個工作階段的 `media-gaps` 線會掃全池缺口，這裡不重複補。

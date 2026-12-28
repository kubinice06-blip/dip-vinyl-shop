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

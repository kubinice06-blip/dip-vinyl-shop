# 裁定（desc-plain-20261224）

1. **店主原話**（2026-12-24，看 Seefeel《Quique》）：「主事者是什麼意思？」「避免這種看不懂的 AI 寫法，重寫這張，並且再檢查所有輕修的專輯」。寫成 `general-desc-base.md` 第零節，之後檢查、寫作、審稿都先過這節。
2. **《Quique》舊稿有事實錯誤**：「沒有一首適合上電台」是 Too Pure 老闆 Richard Roberts 聽**簽約前的試聽帶**時的感想，不是講這張專輯（維基引 2013 年再版黑膠內頁）。「承認」「照發不誤」是加油添醋。輕修線規定不上網，所以沒抓到。
3. **重查結果**：3,530 張＝合格 32、改字句就行 1,967、要上網補資料 1,531。判定標準是「店主讀到會不會停下來問這是什麼意思、或這到底是什麼音樂」。150 張由兩支代理各讀一遍，判定相同 132 張。
4. **為什麼輕修線會漏**：11-18 重判只問「聲音有沒有寫」，沒問「一般人看不看得懂」；輕修線又只准刪改舊句、不准上網，缺的內容補不回來。
5. **「改字句就行」直接改寫上線**，不另外請示（店主要的就是避免這種寫法，且可用 `kv-before-*.json` 還原）。**要上網查的 1,548 張（1,531＋寫作層退回 17）沒動**，清單 `research-list.json`，照經典度排：5 分 125、4 分 802、3 分 580、2 分 41。
6. **名詞解釋不算新事實**，曲風名可以用卡片的 `genres` 補；國籍、年份、聽感原稿沒寫的一律不補。
7. **一篇最多解釋兩個詞**，大家知道的不解釋；不要像在跟小孩講話（試寫三份後補的規則）。

8. **要上網查的 1,548 張**：店主「直接開始做」。原本只問先做經典度 4、5 分的 927 張，做完接著把其餘 621 張做完——店主要的是「再檢查所有輕修的專輯」，停在一半等於沒做完。
9. **查不到聽起來怎樣的卡**：再搜一次；還是沒有，就只寫有出處的曲風、編制、故事，照樣上線。不編、不從樂器名單猜聽感、也不留舊稿。
10. **「盤名」是收藏圈的話**，一般人不講。改成專輯名／名字，170 張線上稿一起換掉，加進第零節的用詞表和 `tools/plain.mjs` 的禁用詞。
11. **拒絕自動抓取的網站**（Pitchfork、NME、AllMusic、Discogs 網頁等）不繞路，改用別的來源。

12. **聽感確定才寫，不確定不寫**（店主 2026-12-26）。怎樣算確定由協調端訂：感覺類要兩個互不相干的來源講得一樣；樂器、有沒有人唱、快慢、曲風、怎麼錄的，一個可靠來源就可以；說法相反兩邊都不寫。全文在 `general-desc-base.md`「聽感要確定」。

## 主線審稿

1,950 張由主線逐張讀過才上線（讀者代理先改過 2,612 處，記在 `review/cNN.json`）。主線改 2 處，另外換掉 8 張卡裡的「主事者」：

- 1350 Nadja《Truth Becomes Death》：「Baker 彈吉他……Buckareff 彈貝斯」→ 補「團員」「另一位」，兩個姓氏沒交代是誰。
- 373 blink-182《Blink-182》：原稿說〈All of This〉向〈The Love Cats〉致敬，查維基是〈I Miss You〉，張冠李戴，改正。
- 「主事者」：Quique 以外還有 8 張在用（Alizarin、Éthiopiques 30、Majak、So, What Do You Think?、Kamaal the Abstract、Heavenly vs. Satan、Blood Robots、Release Yourself），換成老闆／負責人／團長等，只換詞。

### 補資料重寫的 1,548 張

1,548 張由主線逐張讀過才上線（讀者代理先改過，記在 `r/review/rNN.json`）。主線動的：

- 1833 The Pilgrim Travelers《Look Up!》：來源沒說〈Come Home〉收在這張，改成「同一時期錄的〈Come Home〉」。
- 530 Dan Mîndrilă、664 Elek Bacsik：寫作層退回，再查一次後主線自己寫。
- 主線薄寫 8 張（寫作層退回、查不到聽感）：2111、2112 中村八大兩張、2122 北村英治、2144 村岡建、2266 Antti Sarpila & Severi Pyysalo、2326 Béla Szakcsi Lakatos、2584 Ensemble Studio 4、2732 Ion Baciu Jr.。
- 2341、2412、2413、3290：爵士用的是電風琴，不是「管風琴」。3129 Planning for Burial：補清楚團名和人的關係。
- 樂器名統一成「斑鳩琴」（班鳩琴／班卓琴混用），前一批 6 張線上稿一起換（`rows/word-banjo.json`）。
- Graham Central Station《Release Yourself》第一次上線被擋下：現行稿是同一天換「主事者」那版，跟卡單的舊稿不同。比對後確認沒有別線改過，補寫。

## 留給店主或本機（seed 欄位沒動）

補資料時查到、跟卡片對不上的：

| 編號 | 卡 | 卡片寫 | 查到的 |
|---|---|---|---|
| 123 | Good News From Africa | 1990 | 1973 錄音、1974 發行 |
| 282 | The Poll Winners | 1974 | 1957 |
| 579 | Tarik | 1970 | 1969 錄音 |
| 795 | Nice Mover | 1978 | 可能是 1979 |
| 814 | Idle Moments | 1964 | 1965 |
| 1003 | Joey Ayala | 1991 | 1980 年代做的 |
| 1600 | Sarah Vaughan with Clifford Brown | 1990 | 1954 錄音 |
| 2243 | Raga Darbari | 1979 | 可能是 1975 |
| 2423 | Caedmon | 1994 | 1978 |
| 2836 | Blackmarket Seminar | 2014 | 1996 錄音 |
| 3100 | The Empty Foxhole | 1967 | 1966 錄音 |
| 3179 | The Will Come, Is Now | 2002 | 1975 |
| 987 | The Harder They Come | 1971 | 1972 |
| 1472 | Philip Cohran《On the Beach》 | 2013 | 1967 左右錄音，2013 是再版 |
| 1520 | Standing in Silence | 2008 | 2009 |
| 1960 | Molam: Thai Country Groove From Isan | 2005 | 可能是 2004 |
| 2215 | Pocket Symphony | 2006 | 2007 |
| 2435 | Charles Pasi《Zebra》 | 2020 | 2021 年 2 月正式發行 |
| 2597 | Errollyn Wallen《Photography》 | 2006 | 2016 |
| 2708 | Horațiu Rădulescu《Piano Sonatas》 | 2003 | 2016 |
| 2796 | 12 Conversations with Thilo Heinzmann | 2016 | 2019（2016 是首演） |
| 112 | Seven Songs（曲風） | jazz／rock | 後龐克 |
| 1220 | Divine Love（曲風） | electronic | 爵士 |

- 1098 Szymanowski 第三號：查不出是誰演奏的。
- 疑似重複的卡：Isaac Hayes《Shaft》兩張、《Dictionary of Soul》兩張、Thorvaldsdottir《Aerial》、OMD《Architecture & Morality》《Dazzle Ships》。

先前記的：


- 856 Hercules & Love Affair《Hercules & Love Affair》：卡片年份 2007，兩版簡介都寫 2008。
- 1948 Underworld《Dubnobasswithmyheadman》：卡片年份 1993，簡介寫 1994。
- 1470 Pharoah Sanders《Black Unity》：卡片年份 1972，簡介寫 1971 年錄音。

## 另外兩條線的抽查（只抽查，沒改）

| 線 | 抽 | 合格 | 改字句就行 | 要補資料 |
|---|---|---|---|---|
| 重寫線（5,576 張） | 50 | 4 | 39 | 7 |
| 嚴重線（2,963 張） | 50 | 5 | 27 | 18 |

這兩條線有上網研究，內容比輕修線齊，主要毛病是用詞（沒解釋的術語、評論腔、開頭藏主詞）。各抽 50 張，比例只能當大概。

## 2026-12-26 聽感查證

抽查 100 張裡判「換幾個詞」的 29 張，加上隨機抽的 20 張、另外查的 2 張，逐句對樂評原文。逐張結果在 `sound/examples.json`。

- **29 張裡 20 張的聽感也要動**，不是換詞就好；其中 5 張寫錯。
- **隨機 20 張**：只靠一個網站的 10 張動 8 張，只改字句的 10 張動 6 張。
- **寫錯的樣子**：
  - 翻譯加重或轉彎：whinnying → 「像在嘶喊」；haunting melodies → 「像幽魂一樣飄著」；each one more dangerous → 「一首比一首重」；oriental brass → 「東方色彩的銅管」（其實是薩克斯風）。
  - 拿錯專輯：Turk 用了評下一張專輯的話；Fred Wesley 用了同一年另一張《Breakin' Bread》的描述。
  - 把講他這個人的話當成這一張：Keith Hudson、Jimmy Dawkins。
  - 只抄到其中一邊：Don Byron、Ronnie Boykins、Mighty Ryeders、Brigitte Fontaine，別的樂評說的剛好相反。
- **搜尋摘要不可靠**：這次自己也差點中招，摘要把兩家唱片行的話安到別人頭上，打開原頁才發現。之後聽感一律以原頁為準。
- The Three Sounds《Black Orchid》：「Harris 開口唱」只來自內頁一句「Gene vocalizes beautifully」，樂手名單沒有人唱，MusicBrainz 標成純演奏，拿掉。

## 2026-12-27 100 張試做

- 寫錯 5 張：
  - Opeth《Morningrise》「大部分時間都很沉重」，AllMusic 說可能是他們最不重的一張。
  - Manic Street Preachers《The Holy Bible》「厚厚一大片吉他聲」，樂評說編曲比前一張簡單。
  - The KLF《Chill Out》「聲音幾乎都是剪來的」，其實有自己的合成器和請人彈的鋼棒吉他。
  - Zodiac《Disco Alliance》「鼓機」，專輯列的是真人鼓手。
  - Grachan Moncur III《Evolution》「長號不負責帶動節奏」，找不到出處，像是從他另一張專輯的說明搞混來的。
- 拿掉開頭那句之後，一律用原稿裡已有的事補新的第一句，不另外編。
- 只有一位樂評說的感覺，即使看起來很像真的（Ella 的嗓子像絲綢），照樣拿掉。
- 解釋曲風用的「陰暗」（dark ambient、drone）是在講這種音樂叫什麼，留著。
- 89 張沒有逐張開樂評原頁；「不用動」的意思是裡面沒有感覺類的句子，故事與年份沒有重查。維基引的樂評沒有再開原文。
- 年份待店主看（沒動）：Eliane Elias《Solos and Duets》卡 1995、維基 1994；Amadou & Mariam《Sou Ni Tilé》卡 1998、維基 1999。

## 2026-12-27 其餘 2,208 張

- **寫錯的 125 張**多半不是形容詞，是查得到的事：真鼓寫成鼓機（Zodiac、Idoli）、「全由一個人包辦」（JPEGMAFIA、Airto Moreira、Kula Shaker 的樂器）、只有一首卻寫成整張（Foals、Lamb of God、Justin Timberlake）、評價寫反（Moby《Play》剛出時評價很好、授權是拒絕的比答應的多）。
- 有維基條目的卡，樂手名單一定要對；這是這一輪抓到最多錯的地方。
- 代理很容易把「附的資料沒寫」和「寫錯」分清楚，但「兩家意思接近、用字不同」要主線看；這次接受意思相同、輕重相同的，不接受一家講人、一家講專輯。
- 第一句靠聽感的，換成卡片裡原有的故事；因此有些第一句比較平，沒有另外找新鉤子。
- 卡片欄位沒動：年份對不上 62 張、標籤疑似掛錯數張，清單在 `sound/notes.md`。
- 主線自己查證改掉的：Airto Moreira《Fingers》（鼓有兩個人打）、Jawbox（DeSoto 不是「原本的公司」）、Betty Wright（「第六張才開始唱自己寫的歌」沒根據）、Alex Somers、《The Mission》合唱團。

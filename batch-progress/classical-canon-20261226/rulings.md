# 古典名曲名家補齊（548 張、14 批）主線裁定

店主 2026-12-26：「古典擴充再多一點 每個名家 名曲 都列出來」→ 看過名單頁 →「全補上 用補充卡池skill」。
14 批都在同一個工作階段跑（2026-10-12 店主裁定，不每兩批換新）。

## 通則
- **作曲家欄**：藝人欄放演出者，第 8 欄放作曲家（用 `data/composers.txt` 短名）。十二位以內列出表裡有的；十三位以上留空。
  表裡沒有的作曲家，只有佔全碟一成五以上曲目、寫在盤名、或本身是大家，才加進表。
- **三軸**：照 `ALBUM_ONBOARDING.md` §0.7 人工錨點，評的是這份錄音。經典 5 要有可查證依據：
  名盤再版系列（Living Stereo、Living Presence、Decca Legends、The Originals、EMI Great Recordings…）用 `run/series_match.py` 對，
  TAS Super LP List 用 `run/tas_match.py` 對，其餘看研究稿的 stature。名單只有榜名沒有首選說法的，最多 4。
- **年份**：填這份錄音的首發年；查不到首發就填錄音年；把好幾個年代的錄音收在一起的合輯，填合輯發行年（`run/year-fix.json` 是主線改過的）。簡介只寫查得到的那一個。
- **身分**：能對到 MusicBrainz 就釘 release-group。對到的是別的版次（盒裝、再版）時，在 aliasReview 寫明。
  完全沒有的走人工身分（`run/ident-pick.json` 的 `none`，附兩次以上查詢字串）。
- **封面**：每張由主線在聯絡表上目視，比對盤名、演出者、廠牌（`run/covers.py`）。
- **盤名**：以實體唱片的盤名為準，開頭放作曲家；Apple 的盤名跟內容對不起來就換碟或改名。
- 派工範本與維基預抓腳本的 UA 原本帶 GitHub 帳號，改成 `dip-vinyl-shop/1.0 (+https://dipvinyl.tw)`。

## 換碟、改名、特別處理
| 編號 | 處理 |
|---|---|
| 11 | 盤名改《Bizet: Symphony in C / L'Arlésienne Suites》：這張一半是 C 大調交響曲，樂團也不同 |
| 33 | Apple 封面是別的設計，改用 Cover Art Archive 的原版封面 |
| 37 | 封面印 1960–61 樂季的 Copland 六十歲紀念（Columbia MS 6175），年份 1960 |
| 52 | 換成 Paillard 1968 年 Erato 成名版（Apple 79671620），盤名改《Pachelbel: Canon & Suites / Fasch: Trumpet Concerto》；研究稿由主線重寫 |
| 55 | 保留 169 軌的大合輯，簡介講清楚是合輯，主角是 1976 年〈瑪麗王后葬禮音樂〉與《亞瑟王》 |
| 60 | 保留，主角是《榮耀頌》1978 年 7 月的錄音 |
| 70 | 換碟（原本那張是重組合輯） |
| 81 | 改名，照實體盤名 |
| 96、116 | DG《Piano Lessons》教材系列的單片，MusicBrainz 只有 2021 年全集盒裝，走人工身分 |
| 104 | Biddulph 1994 年的 Myra Hess 選輯，封面盤名是「The Complete 1938–42 HMV Recordings」，MusicBrainz 沒有，走人工身分 |
| 118 | 換成 Pletnev 的雙 CD（Apple 696620004：《悲愴》他指揮、《四季》他彈琴），原本那張 Apple 查不到資料 |
| 129 | 盤名改《Duets for Two Violins》，照封面與 Apple |
| 135 | 盤名改《Lalo: Symphonie espagnole / Sarasate: Carmen Fantasy》：這張是 Ricci Decca 全集第 6 集，比 1960 年原版多收拉羅 |
| 137 | 換成 Sony 2022 年《The Art of David Oistrakh》（Apple 1648302658，20 軌，含孟許／波士頓的蕭頌《音詩》與聖桑《序奏與輪旋隨想曲》），原本那張是雜牌再版 |
| 143 | 盤名改《Sarasate: The Complete Music for Violin & Orchestra》 |
| 154 | 盤名改《Sibelius / Nielsen: Violin Concertos》 |
| 168 | 盤名改《Lakatos》，照封面與 MusicBrainz |
| 198 | MusicBrainz 登的是 Arkadia 版，同一份 1941 年錄音，釘那個 release-group；這張是 Naxos 轉製 |
| 204 | Apple 封面是外國再版公司自製的，改用 Cover Art Archive 的 Decca 封面 |
| 211 | 盤名改《Arie antiche: Se tu m'ami》，照封面與 Apple |
| 217 | 盤名改《Schubert: Songs for Gretchen, Ellen & Suleika》 |
| 221 | 盤名改《R. Strauss: Four Last Songs / Wagner: Arias》 |
| 228 | 盤名改《Mussorgsky: The Nursery / Sunless / Songs and Dances of Death》：這張是全集的選輯，不是全集 |
| 232 | 盤名改《Verdi & Puccini Arias》；MusicBrainz 是 1983 年原版 10 軌，Apple 是多 5 軌的再版 |
| 234 | 盤名改《Tauber & Lehár》 |
| 240 | 封面改用 Cover Art Archive 的 Erato 原版 |
| 250 | 換成 Apple 1452218929（Prey／Engel，Philips 1974，10 軌）；原本那張有一半是 Quasthoff 唱的 |
| 251 | 作曲家欄清空（原本只列貝多芬，會誤導） |
| 255 | 盤名改《Mozart: Symphonies nos. 25 & 29 / Serenata notturna》 |
| 257 | 換成 Apple 6771990903《Beethoven: Egmont》（Szell／維也納愛樂／Lorengar，Decca 1970） |
| 259 | 換成 Apple 688389025（Beecham，EMI／Warner）；原本那張是雜牌再版 |
| 260 | 盤名改《Schubert: The Schubert Recordings》 |
| 264 | 盤名改《Liszt: Tasso / Les Préludes / Orpheus / Mazeppa》 |
| 265 | 自動身分對到 1976 年波士頓那次（DG），改釘紐約愛樂 1960 年代的錄音 |
| 266 | 盤名改《Wagner: The Legendary 1947/1956 London Records》 |
| 268 | 盤名改《Bruckner: Symphonies nos. 5 & 6》 |
| 277 | 自動身分對錯，改釘 |
| 279 | MusicBrainz 的 release-group 只有《傑隆修斯之夢》，這張多收 Boult 指揮的《音樂創造者》 |
| 286 | 盤名改《Shostakovich: The Execution of Stepan Razin / Symphonies nos. 4 & 9》 |
人工身分：11、25、43、47、96、104、116、133、135、136、149、158、166、206、218、219、234、260、264、266、275、282、286、287。

**自動身分對照會對錯**（對到同曲目的別的樂團、同一人的別次錄音：265、277、295、312、319）：`run/idlist.py` 標「auto」的也要逐筆核對演出者與樂團，不能只看盤名。

## 主線審稿
### 第 1 批（1–44）
- 6：「連一些新錄音都比不上」改成「比一些新錄音還清楚」（來源原意是清楚，不是贏過）。
- 9：「掌門人」改「總監」。
- 12：不點名雜誌，改「那個年代…他被看成頭號指揮」。
- 23：補〈清晨〉〈山魔王的宮殿〉兩首大家聽過的曲名與名盤單，刪掉不熟的《Sigurd Jorsalfar》。
- 24：順句。25：刪掉只有一家說的「音質最好」。26：刪結尾流水帳。
- 29：鉤子改成「獨奏的不是外請名家，是樂團首席 Iona Brown」。
- 35：調句序，讓打賭的故事收尾。
- 37：重寫（封面印的六十歲樂季當主線）。39：重寫（《弦樂慢板》聽起來怎樣、愛因斯坦葬禮、名盤單）。
- 40：「首席指揮」改「音樂總監」。

### 第 2 批（45–85）
- 45–65：逐張對研究稿，沒有要改的。
- 67：「原本常常只用管樂和鼓」改「常見的演法只有管樂和鼓」（1749 年首演的編制說法不一，不寫成「原本」）。
- 70：「到 2000 年還被選為首選版本」改「過了三十多年，還是被列為首選」（只有一家評過，不寫死年份）。
- 69「兩段自由發揮」、78「其中一首加古大提琴」：用 Apple 逐軌演出者核對，正確，不改。

### 第 3 批（86–128，鋼琴名曲）
- 89、98、106：拿掉「古典樂網站列為參考錄音」這類句子（評論站的評等不寫進簡介，第 4 批起派工寫明）。106 另把開頭改短，一度超過 240 字，重跑機檢才過。
- 104：「同一段時間」改「和音樂會有一段時間重疊」（來源只說兩件事時間相近）。
- 126：研究稿漏了第 10 軌就是〈望春風〉，主線對 Apple 逐軌補上，加作曲家鄧雨賢；「獨奏多半是郎朗自己改編」只有一家說，不寫。
- 128：開頭改用台灣垃圾車放的〈少女的祈禱〉（來源補一條中文維基「垃圾車」）；這張有二十幾位作曲家，照規則應該留空，但盤名就是巴達捷芙絲卡的曲子，也是她在池裡唯一的入口，作曲家欄只填她。
- 103：原版是 1974 年法國 EMI《Album à la jeunesse》，年份用 1974，不用 Apple 的 2021 再版年。125：Apple 標的「Ton San」就是桑桐。
- 單一來源但屬快慢、做法比較的句子保留（87 夜曲較慢、92 慢樂章照譜、98 對 Frith、102 對李雲迪、107 對 Ullman、118 第三樂章的速度）。

## 獨奏會、選輯卡補作曲家欄（店主：「把演奏者 作曲家 分開介紹」）
- 池裡 108 張歌手／演奏家獨奏會卡沒填作曲家，補了 78 張（`recital/fill.txt`，依據是 Apple 每軌作曲家、MusicBrainz 每軌掛名，或卡片固定簡介寫明的曲目），
  新加 35 位作曲家（`recital/new-composers.txt`）。
- 留空 30 張：十三位以上的合輯（Sutherland《The Art of the Prima Donna》、Caruso 全集、三大男高音、Kreisler 1926–27、Ysaÿe 全集、Motherland 等）、
  全是民謠的《Wood Works》、電影主題合輯《Cinema Serenade》，以及曲目對不上的
  （Gary Karr、Kubelík、Suggia、Harrison、曹秀美、Cortot Victor、Sollberger、Byron Janis 盒裝、朱宗慶《璀璨時刻》）。

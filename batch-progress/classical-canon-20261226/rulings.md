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
| 298 | 盤名改《Kreutzer: Grand Septet / Beethoven: Septet》，順序照封面 |
| 303 | 第二首是莫札特，不是舒曼，盤名改《Schumann: Piano Quintet / Mozart: Piano Quartet no. 1》 |
| 306 | 掛名拿掉「& others」，只留 Yehudi Menuhin |
| 324 | 換成 Apple 1452538167（Melos Ensemble，Decca／L'Oiseau-Lyre 1962）；封面用 Cover Art Archive 的原版 |
| 343 | 作曲家欄填表裡有的五位 |
| 345 | 換成 Apple 1437424995（Munch／拉穆勒樂團，Erato 1965） |
| 349 | 換成 Apple 1452373650（Rogé 第一集，Decca 1987） |
| 406 | 盤名改《Bach to the Future》；封面用 Cover Art Archive 的原版 |
| 409 | 換成 Apple 403180741，九首全的那套；盤名照實體寫《Beethoven: The Symphonies (transcr. Liszt)》 |
| 429 | 換成 Apple 1517914414（Barbirolli／哈雷），盤名《Elgar: Symphony no. 1 / Cello Concerto》，掛名加指揮 |
| 438 | 盤名加舒伯特《弦樂五重奏》；封面用 Cover Art Archive 的原版 |
| 453 | 作曲家填封面與曲目裡有名字的五位（Malvezzi、G. Caccini、Marenzio、Gagliano、Peri） |
| 454 | 盤名照封面《Galli-Curci: Prima Voce》；471 同一系列，《Schipa: Prima Voce》 |
| 465 | 盤名改《He Hui Sings Verdi & Puccini》 |
| 469 | 盤名改《Mother's Songs: Japanese Popular Songs》 |
| 472 | 封面用 Cover Art Archive 的原版 |
| 473 | 封面用 Deezer 同一張的（標 manual） |
| 478 | 盤名改《Dark Eyes: Russian Folk Songs》 |
| 480 | 換成真正的《Music for a While》（Apple 818797900，普賽爾）；原本那張是蒙台威爾第 |
| 481 | 盤名改《La Tarantella: Antidotum Tarantulae》 |
| 485 | 盤名改《Chansons traditionnelles de France et d'ailleurs》 |
| 487 | 盤名《Jazz Sebastian Bach》、掛名 The Swingle Singers，照封面 |
| 489 | 保留這份 IDIS 轉製，盤名照內容改《Charpentier: Médée (excerpts) / Monteverdi: Madrigals》 |
| 492 | 盤名與掛名照封面加 Jay Ungar & Molly Mason |
| 499 | 盤名改《Mozart: Horn Concertos & Quintet》 |
| 500 | 盤名改《Music for Trumpet》 |
| 501 | 盤名改《Sound the Trumpet: Royal Music of Purcell & Handel》，作曲家加 Purcell |
| 505 | 盤名改《Bach: Complete Suites for Solo Cello (Guitar Version), Vol. 1》 |
| 508 | 盤名改《Baroque Harp》 |
| 511 | 盤名補人名《Great Conductors of the 20th Century: Nikolai Golovanov》 |
| 514 | MusicBrainz 的同名選集只有六首、曲目不同，不釘，走人工身分 |
| 517 | 自動身分對到另一次錄音，改釘 2005 年 RCA 那張（第三、第八號）；521 改釘 2015 年 BR-Klassik |
| 534 | 盤名改《Schumann: Kinderszenen / Waldszenen / Bunte Blätter》 |
| 535 | 盤名加作曲家《Bruckner: Motets》 |
| 536 | 這是三張一套，盤名改《Brahms: Piano Concerto no. 1 / Piano Sonata no. 3 / Piano Pieces》 |
| 539 | 封面改用 Cover Art Archive 的黑膠版；MusicBrainz 是 1958 年 Everest 原版 |
| 541 | 盤名改《Mahler: Kindertotenlieder / 5 Rückert-Lieder / Lieder eines fahrenden Gesellen》 |
| 542 | 盤名加柴可夫斯基第一號 |
| 548 | 作曲家填曲目裡表上有的七位 |
人工身分（MusicBrainz 查過兩種以上寫法都沒有對應，共 75 張）：11、25、43、47、96、104、116、133、135、136、149、158、166、206、218、219、234、260、264、266、275、282、286、287、291、293、294、298、307、311、314、319、333、337、346、355、370、371、372、380、381、391、392、394、396、401、405、413、414、416、422、426、427、430、437、442、450、463、465、467、469、471、485、488、489、495、499、505、511、513、514、524、525、526、548。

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
- 上線後補修 28、32：研究來源是評論網站的滿分／參考錄音，照「評論網站評等不寫」的規則拿掉，改成講錄音本身（28 補 Allegri 四重奏，32 補從接任那年錄到 1989 年的第一、二號）。KV 與 manifest 已同步。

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

### 第 4 批（129–169，小提琴與大提琴）
- 逐張對研究稿，沒有寫錯的事實。改 143（順句）、159（「琴聲偏暗厚實」回查原文只有 ClassicsToday 一家講過，拿掉，改寫爸爸改編的《抒情圓舞曲》與錄音帶裡的喬治亞歌手）、167（《四首海的間奏曲》用台灣慣用譯名）。
- 132：寫作代理對回原文，改正研究稿兩處：Rostropovich 1956 年錄的是〈序奏與波蘭舞曲〉不是奏鳴曲；「最後一場公開音樂會」改「在巴黎的最後一場音樂會」（蕭邦同年後來還在英國演出）。
- 150：「沒有一首原本是寫給小提琴的」改「沒有一首原本是寫給小提琴獨奏的」（鮑羅定〈夜曲〉出自弦樂四重奏）。
- 147：作曲家達維多夫（Karl Davydov，封面拼 Davidoff）加進 `data/composers.txt`；同時補上第 7、10 批要用的陳其鋼、羅耶（Royer）。
- 156：盤名照曲目改成《Schubert: Arpeggione Sonata / Schumann: 5 Stücke im Volkston / Debussy: Cello Sonata》，年份用三首合成一張的 1987。
- 身分：`ident2.json` 自動比對到、已核對過的 118 張（第 4–14 批）寫進 `ident-pick.json`。
- 沒有聽感來源的 13 張（129、137、138、139、145–148、151、153、156、158、167–169）只寫編制、場合和故事。
- 上線後補修 164：Shafran 那張「鋼琴跟在旁邊」把伴奏寫輕了，改成只交代鋼琴家是誰；KV 已更新並回讀一致。

### 第 5 批（170–210，歌劇）
- 第 1 組（170–190）逐張對研究稿，沒有寫錯的事實。改 187（反串親王的評語收斂成一句）、190（補〈花之二重唱〉被英國航空拿去做廣告音樂，維基 Lakmé 條目）。
- 寫作代理對回原文，改準 171（進行曲快到合唱團追不上，圓舞曲只是快）、176（被救走的是已故國王的妻子，不是現任王后）。
- 178：盤名加 Bayreuth 1953，和 177 Kempe 版分開；Culshaw「再也不想回拜魯特錄音」查不到原因，只放在結尾。
- 189：錄音年兩說（1960／1961），正文寫「1960 年代初」，年份欄用 1961。
- 身分補查：第 11–13 批原本走人工身分的 28 張再查一輪 MusicBrainz，437（歐陽娜娜《15》）、469（米良美一）逐軌相同，改成釘選；430、463、514 查到的是別次錄音或別張選輯，不採用，其餘維持人工。
- 第 2 組（191–210）逐張對研究稿，沒有寫錯的事實。改 201（「男人由…唱」讀起來怪，改成「她們爭的那個人」）。`qa.mjs` 放行「皇后／夜后／王后」的后字，不再報簡體。
- 197、198 查不到原版發行年，年份欄填錄音年（1958、1941）。195「Decca 本來不想錄、沒暖氣、不拿酬勞」查無來源，不寫。

### 第 6 批（211–252，歌曲、合唱與跨界）
- 第 1 組（211–231）逐張對研究稿，改 214（〈讚美我主〉補原文、刪「合唱團和四位獨唱都上場」）、218（人名「二ノ宮知子」）、219（德勒斯登十字架合唱團）、222（開頭改成整張都是捷克和俄國歌劇）、223（刪「歌曲錄音第一次得這個獎」，查無來源）。
- 第 2 組（232–252）改 234（全店統一譯名〈我心全屬於你〉）、243（布瑞頓稱讚童聲那句順句）。
- 241「賣出約七十萬張」：寫作代理在本機快取找不到，主線回查英文維基 André Rieu 條目的銷量表，《Strauß & Co》荷蘭 700,000，保留。
- 254 起第 7 批的年份：260 用合輯發行年 2017（MusicWeb、Europadisc 兩源）；282、286 用合輯年；289 用錄完那年。

### 第 7 批（253–290，交響曲與交響詩）
- 第 1 組（253–271）主線自己寫、自己對研究稿核過，機檢改 6 處字數與用詞；這樣省一輪派工與回讀。
- 303（第 8 批）：研究稿說兩首「2018 年才湊成一張」不對，封面就是 Columbia MS 6929 原版，年份 1966。
- 第 2 組（272–290）逐張對研究稿，沒有寫錯的事實。改 282（「平價廠牌」研究稿與來源都沒寫，改成「Vox 的 Turnabout」）、283（「聽起來很自然」只有一家說，只留強弱差很多）；277 照寫作代理的回原文結果寫「一聲鼓」。
- 281 機檢報「陳其鋼→陳其鋼」是誤報（作曲家欄本來就是中文），放行。
- 年份：268＝1967、272＝1952（《亞斯列》錄音年）、275＝1950（《查拉圖斯特拉》錄音年），都是查不到原版發行年。

### 第 8 批（291–333，室內樂與管樂協奏曲）
- 兩組簡介都是主線讀完研究直接寫、自己對研究稿核過，機檢 0。
- 年份：316＝1963（MusicBrainz 記 1962-11 錄音）、317＝2000（Chandos 合成一套的年份，錄音在 1960 年代）、319＝1962（五重奏的錄音年，四重奏是 1951 年單聲道）、331＝1965（錄完那年）。
- 作曲家欄補漏列：321 加 Frank Martin、324 加 Ropartz。
- 不寫：325「得 Gramophone 獎」（得獎的是同團的舒曼）、326「得室內樂獎」（得獎的是首張）、330 她用的琴、333 錄音年（來源沒寫）、324 企鵝帶花（沒查到）。
- 299、321（BIS）iTunes lookup 只回專輯、不回曲目，沒有試聽：`04-manifest.mjs` 加備援，改讀 Apple Music 網頁的曲目與試聽，再用 `run/track-pick.json` 指定哪一首（韋伯第一號協奏曲終樂章、《恰爾達什舞曲》）。後面各批同樣適用。
- 297＝1946（四重奏協奏曲的錄音年，查不到原版發行年）。

### 第 9 批（334–369，二十世紀、吉他與管風琴）先定的事
- 337：研究說錄音年無法確認。主線看 Apple 封面，是 L'Oiseau-Lyre 原版（印著聖母院管風琴），對上英、法維基唱片目錄的 1955 年聖母院錄音，年份定 1955，1956 年法國唱片大獎可以寫。
- 344＝1956、345＝1965、355＝1967，都用錄音年。
- 351 是 Kocsis 指揮，不是彈琴。349「1986 錄音」「得 Gramophone 獎」查不到，不寫。
- 簡介兩組都是主線讀完研究直接寫、自己對研究稿核過，機檢 0。
- 年份：339＝1989（DG 選輯發行年）、361＝1960（柯普蘭 1957、葛羅菲 1960，用錄完那年）、363＝1953（布瑞頓兩首的錄音年）、366＝1969（兩首協奏曲錄完那年）。
- 355 盤裡有兩位指揮，簡介寫清楚哪首是誰；「禁演」寫「一度叫停」。340 病況、336 用哪台琴、347 Pinnock 用什麼琴、352 首發廠牌都不寫。

### 第 10 批（370–412，鋼琴與鍵盤名家）
- 兩組簡介都是主線讀完研究直接寫、自己對研究稿核過，機檢 0。
- 年份：370＝1995（The Piano Library 選輯發行年）、371＝1939（拉威爾、丹第、貝多芬三次錄音錄完那年）、372＝1950（Vox PL6750，二手商頁單源；貝多芬之家目錄記 1959 年前）、376＝1965、381＝1991、391＝2019、401＝1995（合輯年）、404＝1936（倫敦 1935、史特拉斯堡 1936，錄完那年）、409＝1989（分冊 1982–1989 出齊那年）、412＝1981（《Visions fugitives》錄音年；Apple 2023 是合輯）。
- 不寫：376 指揮 Galliera、386「在拉赫曼尼諾夫別墅錄音」（查無來源）、395「TAS 名單」（查無出處）、400「最後一次錄音」（只寫錄完幾天後過世）、404「這批錄音替醫院籌款」（來源只說他平常演出多為籌款）、409「第一位錄完全套」（維基兩語言打架）、411 錄音時地、412 左手受傷。
- 371 協奏曲的指揮：唱片掛拉威爾，實際上台的是 Freitas Branco，照查到的寫。393 生年兩說，不寫年齡。406 複音清不清楚兩家說法相反，不寫。

### 後面幾批先定的作曲家欄
- 照第 1 批起的規則（十三位以上的合輯、全是民歌或流行混搭的留空）：339、340、424、428、462、469、478、481、482、483、485、504、506、546、547 作曲家欄留空。529（Lislevand《Nuove Musiche》）Apple 逐軌都只標 Traditional，等研究查 ECM 頁再補。

### 演出者介紹
- ar-d-948（第 5 批 25 位）：逐位對研究稿，沒有寫錯的事實；《三聯劇》裡的一齣改用全店統一譯名《強尼．史基基》。Tebaldi「天使之聲」查義大利百科是誤傳，合掛名篇不寫，舊的單人篇（ar-d-112）一併更正。Rothenberger 生年採檔案館查證的 1919。Lenya 少年一節只有一個來源又敏感，不寫。
- ar-d-949（第 6 批 34 位）：逐位對研究稿，改 2 處（Rita Streich 篇〈我親愛的爸爸〉、Perlman 與 Domingo 篇〈丹尼男孩〉，都是全店統一譯名）。
- ar-d-950（第 7 批 11 位）：研究剛讀完，主線自己寫、自己核；`qa-artist.mjs out` 0 處。Tintner 只寫 1999 年過世，不寫死因。
- ar-d-951（第 8 批 30 位）、ar-d-952（第 9 批 18 位）：主線讀完補洞稿直接寫、自己逐位核；`qa-artist.mjs out` 0 處。Galway 與 Argerich 的錄音月份以專輯研究為準，寫「同一年」。
- ar-d-953（第 10 批 40 位鋼琴、大鍵琴、管風琴家）：主線讀完補洞稿直接寫、自己逐位核；`qa-artist.mjs out` 0 處。
  反田恭平 2025 年超速案只有日文維基一個來源，不寫；Matsuev 連署與 2022 年換人兩源，用平述寫。Haebler、Fuzjko Hemming 生年兩說，不寫；Kovacevich 2026-10 過世有三源，寫。
  《Shine》卡是兩位合掛：以電影主角 Helfgott 為主，配樂的 Hirschfelder 一句帶過；診斷名稱不寫，只寫精神崩潰住院（兩源）。
- ar-d-954（第 11 批 33 位弦樂與室內樂名家）：主線讀完補洞稿直接寫、自己逐位核；`qa-artist.mjs out` 0 處。
  不寫：Schneiderhan 1940 年入黨（單源）、庄司「最年少／首位日本人」（只有維基）、姜珠美手傷（單源）、上海四重奏 2020 年團員離團爭議（單一來源家族）、Artemis「站著演奏」與中提琴手過世（查無第二源）、Melos 首席過世與解散經過（單源）。
  歐陽娜娜只寫兩源都有的 2020 年〈我的祖國〉爭議，用平述。Lindsay 摔琴故事單源，寫「據說」。
  魏靖儀補一句 2026 年 5 月起任長榮交響樂團首席（聯合新聞網 2026-04-29）；搜尋時另見 2023 年媒體的爭議報導標題，沒有查證，介紹不寫。
- 病況只有一個來源的不寫（村治佳織、Miloš、Milhaud 坐輪椅）；Graffman（第 10 批）Curtis 訃告裡那一段只有單一來源，也不寫。
- 作曲家缺介紹 313 位切成 ar-d-958～965（`run/09-composer-roster.py`，照池裡張數多到少），內文等店主看過試寫稿。
- 其中 4 位站上早有介紹、只是名字帶中文（陳銀淑、周龍、尹伊桑、陳其鋼）：把 `data/composers.txt` 的全名改成和介紹鍵一致（同蕭泰然、許常惠的寫法），移出名冊，不重寫；剩 309 位。

## 獨奏會、選輯卡補作曲家欄（店主：「把演奏者 作曲家 分開介紹」）
- 池裡 108 張歌手／演奏家獨奏會卡沒填作曲家，補了 78 張（`recital/fill.txt`，依據是 Apple 每軌作曲家、MusicBrainz 每軌掛名，或卡片固定簡介寫明的曲目），
  新加 35 位作曲家（`recital/new-composers.txt`）。
- 留空 30 張：十三位以上的合輯（Sutherland《The Art of the Prima Donna》、Caruso 全集、三大男高音、Kreisler 1926–27、Ysaÿe 全集、Motherland 等）、
  全是民謠的《Wood Works》、電影主題合輯《Cinema Serenade》，以及曲目對不上的
  （Gary Karr、Kubelík、Suggia、Harrison、曹秀美、Cortot Victor、Sollberger、Byron Janis 盒裝、朱宗慶《璀璨時刻》）。

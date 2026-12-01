# desc-polish-20261201 裁定與主線審稿

## 建線（s1，2026-12-01）

- **順序**：店主指示「經典度≥4 先、CJK 先」，兩者交集最先，切成四層：CJK∩經典≥4（110）→ 經典≥4（1983）→ CJK∩經典≤3（95）→ 其餘（1342）。層內依藝人、年份排，同藝人同批。
- **每批 50 張、2 支 Opus 各 25 張**：輕修不上網，單張工作量約為 severe 寫作的一半；50 張一批讓一個工作階段 4 批＝200 張。
- **防新增事實**：派工詞鐵則「不得新增 currentDesc 裡沒有的事實」，QA 機器擋「新稿的數字／原文詞（≥3 字母）在舊稿找不到」，主線審稿逐張再看。
- **未改的卡不寫 KV**：寫作層判重判誤判可輸出原文加 `unchanged`；`bulk` 只放有改動的卡。
- **防撞別線**：卡單與 `before` 各讀一次 KV，現行稿若在兩次之間被別線改過，`bulk` 跳過該張。
- **字數**：180–240；原稿本來 <180 的可維持原長，不准湊字數。
- **QA 調整**（pl-002 審完後）：刪雜項後 150–179 字一律算軟提示（polish 的本質就是刪，不准湊字）；「A 面／B 面」改軟提示——村岡実《Bamboo》、石川晶《エレクトラム》這類兩面兩種編制／一面一曲本身就是概念，不算軌序雜項。「第 N 軌」「N 軌」仍是硬傷。
- **KV 寫入注意**：`wrangler kv bulk put` 回 Success 後，API bulk get 要 **60–90 秒**才讀得到新值（pl-003／004 實測：前三次 0/50，第四次 50/50；pl-001 當時誤以為寫失敗而重跑了一次 put，無害）。**verify 不一致先等一分半再驗，不要急著重寫。**

## pl-001（s1）

寫作 2 組 Opus 各 25；字數 154–240；unchanged 0；寫作層 flag 3。主線審稿改 8 處（`review-pl-001.json`）：
- Far Out《日本人》：刪「加起來約 38 分鐘」曲長。
- じゃがたら《南蛮渡来》：新鉤子「評價從江戸アケミ的極端表演，轉到了音樂本身」脫離上下文看不懂，改用聲音鉤子（funk／afrobeat 骨架上疊管樂與合唱），原句移到結尾；刪單曲發行經過壓回 218 字。「近所のガキ」譯成「一群鄰居小孩」照收（是翻譯不是新事實）。
- にせんねんもんだい《Destination Tokyo》：正文與鉤子重複的「鎖住一段律動不放」刪。
- 今田勝トリオ《Planets》（flag）：盤名 Trio、現行稿寫四人；不上網查證，拿掉人數。
- 土取利行・坂本龍一（flag）：現行稿「素材清單連地下鐵都算一項」與列出的來源自相矛盾，刪。
- 二手玫瑰（flag）：現行稿無年份，照收；曲名簡體是原題，QA 簡體提示屬正常。
- 結果：50 張改稿上線（100 鍵，含 desc4），回讀 100/100，前台 50/50，CURATED 0，manifest 同步 37 處。

## pl-002（s1）

寫作 2 組 Opus 各 25；字數 138–238；unchanged 0；寫作層 flag 2。主線審稿改 13 處（`review-pl-002.json`）：
- 山下洋輔トリオ《Chiasma》：新鉤子「…是他 1970 年代在歐洲最受注目的陣容」主詞不清，改回原稿場景鉤子（本來就合格）。
- 山本邦山 & Chris Hinze《去来》：鉤子後半「B 面整面就一首曲子」是軌序雜項，改成聲音（尺八與長笛對答）。
- 川秋沙《人造沙洲》：與笠井紀美子撞前四字「九首歌全」，鉤子改語序；再刪曲長與串流曲名（153 字）。
- 拍謝少年《歹勢好勢》（flag，138 字）：留回現行稿的母帶工程師一句到 178 字，低於下限時寧可留一條 credit 也不准加料。
- 木魚《幸福の条件》：刪 A 面末尾卡拉 OK 版的軌序句。
- 李竺芯《Suí 水》：「一首借一種曲調」與句末重複，改「風格」。
- 林強《向前走》：寫作層指出金曲獎年度歌曲獎是單曲獎，掛在專輯名下易誤讀，刪。
- 森は生きている《グッド・ナイト》：鉤子「第七首長達 17 分鐘」是軌序＋曲長，改用組曲概念。
- 渡辺貞夫：刪曲長與〈Ritmo〉分置兩面句。
- 石川さゆり《天城越え》：作詞作曲與鉤子重複，刪。
- 菊池桃子《Adventure》（flag）：「三部曲」只交代兩張，改成不提三部曲。
- 結果：50 張改稿上線（100 鍵），回讀 100/100，前台 50/50，CURATED 0，manifest 同步 40 處。

## pl-003（s1）

寫作 2 組 Opus 各 25；字數 140–240；unchanged 0；flag 0。主線審稿改 1 處（`review-pl-003.json`）：
- 静香《天界のペルソナ》：刪曲長後只剩 140 字，留回現行稿已有的最長曲〈６グラムの星〉（不寫秒數）到 155。
- 其餘看過照收：A Perfect Circle 鉤子改成「首週賣得最快」的地位句、刪銷量與週數；Ayler《In Greenwich Village》刪 DownBeat 五星出處與 Coltrane 促成錄音一段以壓到 240；Ahmed Abdul-Malik 學者名改「也有考證指」。QA「盤號」是 2814 的廠牌名 Dream Catalogue 誤報，「八軌機」是器材不是軌序。
- 結果：50 張上線（60 鍵），回讀 60/60，前台 50/50，CURATED 0，manifest 同步 29 處。

## pl-004（s1）

寫作 2 組 Opus 各 25；字數 182–240；unchanged 0；flag 0。主線審稿改 3 處（`review-pl-004.json`）：
- Amazing Blondel《Evensong》：鉤子只是「盤名＋編制圍繞古樂器」，不成鉤子；改成聲音句。封套照片句留在正文（現行稿沒有故事材料，寫作層已說明）。
- Andy Kirk《Mary's Idea》：「戰前爵士唯一以編曲家身分立足的女性」沒出處，改「常被視為」。
- Alvvays《Blue Rev》：「兩人少年時」稿裡沒交代是誰，改「團員」。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 30 處。
- 寫作層兩組共用 scratchpad 的 `d.json` 互相覆蓋過一次（不影響輸出檔）；之後派工詞加一句「暫存檔放 scratchpad/<批><組>/」。

## pl-005（s2）

寫作 2 組 Opus 各 25；字數 172–240；unchanged 0；寫作層 flag 2（Aerial 重複卡）。主線審稿改 8 處（`review-pl-005.json`）：
- Anthony Adverse《The Red Shoes》：鉤子「封面左下角印著另一個人的名字」是封套印刷，改用概念（Philippe 寫一整張 bossa nova 致敬 Pressburger）。
- Anna Thorvaldsdottir／Anna Þorvaldsdóttir《Aerial》（flag）：兩張疑似重複卡，現行稿一寫「六種編制」一寫「五組編制」；不上網查，兩張都拿掉數字。重複卡本身留給本機判斷（不在本線範圍）。
- Archie Shepp & Horace Parlan《Goin' Home》：與 Anna von Hausswolff《Ceremony》撞前四字「第一次錄」，改「整張只錄靈歌」。
- Archie Shepp《Mama Too Tight》：刪「B 面收進其餘三首」軌序（178 字，軟提示）。
- Art Blakey《Orgy in Rhythm》：鉤子「只在其中三軌插話」改「只偶爾插話」。
- Aphex Twin《Richard D. James Album》：第二句只講封面，改成講是什麼；刪與鉤子重複的 Macintosh 句壓回 235。
- 照收：Indestructible 的「1964／1966」是舊稿國字「一九六四／一九六六」轉寫，QA 新數字硬傷屬誤報；「Blue Note 最後一次錄音」照舊稿保留。Scelsi 卡加「由 Arditti 四重奏演奏」取自卡單 artist 欄。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 30 處。

## pl-006（s2）

寫作 2 組 Opus 各 25；字數 182–240；unchanged 0；寫作層 flag 1（AWB「同名單曲」與盤名不同名，寫作層改「單曲」，照收）。主線審稿改 5 處（`review-pl-006.json`）：
- Barry White《Can't Get Enough》：鉤子「全長僅約三十一分鐘」是曲長，改用聲音鉤子（弦樂與大鍵琴疊在口白唱腔上）。
- Batsumi：刪「B 面開頭的〈Itumeleng〉長達 16 分鐘」軌序＋曲長。
- Barry White《I've Got So Much to Give》：刪「一唱就是 8 分鐘」。
- Bardo Pond《Amanita》：刪 LP 加收曲的版本差異後只剩 129 字，照拍謝少年先例留回「CD／卡帶歸 Matador、雙黑膠歸 Drunken Fish」一句到 173 字，不列加收曲。
- 照收：Bebe & Cece Winans 鉤子是榜位（地位），Asia 鉤子是「當年全美最暢銷」（地位）。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 25 處。

## pl-007（s2）

寫作 2 組 Opus 各 25；字數 182–239；unchanged 0；flag 0。主線審稿改 10 處（`review-pl-007.json`）：
- Betty Carter《The Audience with Betty Carter》：鉤子是自創廠牌沿革（還帶設問殘影），改用聲音（即興擬聲撐起開場曲）；刪「長達 25 分鐘」；「被視為」改「常被視為」。
- Big Moe《City of Syrup》：鉤子「〈Maan!〉回應 Black Rob 的〈Whoa!〉」是單曲冷知識，改人物定調＋盤名概念；後再改語序避開與 Big Mama Thornton 撞前四字「BigM」。
- Bibio《Ambivalence Avenue》：鉤子是簽約 Warp 的廠牌經過，改用聲音；正文重複句刪。
- Bebo Valdés：刪「中間隔了一年七個月」與重複的編制句。
- Bent：刪〈Blue〉10 秒短曲（161 字，軟提示）。Besombes-Rizet：刪廠牌經營者。Bill Evans & Jim Hall《Undercurrent》：刪封面照片來歷。
- 照收：寫作層把 Pitchfork 滿分改「樂評的滿分評價」、Bell Witch 留開場曲超過二十分鐘（doom 的篇幅本身是聲音特徵）、Keyboard Fantasies 壓量 200／500 兩說寫成「幾百捲」。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 25 處。

## pl-008（s2）

寫作 2 組 Opus 各 25；字數 182–240；unchanged 0；flag 0。主線審稿改 5 處（`review-pl-008.json`）：
- Bola Sete《Ocean》：鉤子是藝名由來，改用聲音（一人一把吉他、獨奏堆疊殘響），藝名一句移到正文。
- Black Moth Super Rainbow：正文與鉤子重複的聲音句壓短；刮香封面留著（和盤名 Dandelion Gum 是同一個概念）。
- blink-182《Enema of the State》：刪封面護士與書名諧音（封套雜項）。
- Blue in Green：刪黑膠再版與重新母帶的版本差異，只剩 147 字，留回「黑膠版 2015 年才問世」到 161。
- 照收：Billy Hart 寫作層發現舊鉤子「全是前輩曲子」與正文「另有團員原創」矛盾，改用「本人一首也沒掛名」；Bobby Hutcherson 的 A／B 面分屬兩位作曲者是概念，不算軌序。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 26 處。

## pl-009（s2）

寫作 2 組 Opus 各 25；字數 179–239；unchanged 0；flag 0。主線審稿改 6 處（`review-pl-009.json`）：
- Canned Heat & John Lee Hooker《Hooker 'n Heat》：鉤子是封面拍攝（掛遺照），改用聲音＋故事（Wilson 一件件疊上樂器、沒等到發行）；封面句移正文後再刪以壓回 224。
- Budka Suflera《Cień wielkiej góry》：鉤子「B 面是十九分鐘長曲」改成「佔滿整面的長曲」；刪「A 面另有四首」。
- Café Tacvba：刪商標改字經過，只剩 149 字，留一句團名來源到 183。
- 照收：Brainticket 內袋警語「一天只聽一次」當鉤子——這句警語本身是這張唱片的聆聽概念與名聲來源，不算單純封套印刷；Brown Eyed Soul 179 字（刪榜位後，不湊字）。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 22 處。

## pl-010（s2）

寫作 2 組 Opus 各 25；字數 173–240；unchanged 0；flag 0。主線審稿改 3 處（`review-pl-010.json`）：
- Casiopea《Photographs》：鉤子是吉他手在印度留鬍子的軼事，改用聲音（西塔琴、首度 Emulator 取樣）。
- Charles Lloyd & The Marvels：鉤子是客座名單（Willie Nelson），改用概念＋編制；「各唱一軌」改「各唱一首」。
- Circuit des Yeux：「題獻給 2016 年 1 月 22 日」是日期到日，改「題獻給那一天」（前句已有 2016 年初）。
- 照收：Cecil Taylor《Solo》寫作層刪掉舊稿自相矛盾的「大編制」；Chet Baker & Paul Bley 173、Cem Karaca／Charlotte Day Wilson／Clarence Carter 176（刪雜項後，不湊字）；Collegium Musicum「四首各佔一面」是雙碟概念。
- 結果：50 張上線（50 鍵），回讀 50/50；前台第一次 0/50（Worker 快取），等約兩分鐘後 50/50，CURATED 0，manifest 同步 32 處。

## pl-011（s2）

寫作 2 組 Opus 各 25；字數 182–240；unchanged 0；flag 0。主線審稿改 9 處（`review-pl-011.json`）：
- Corbin《Mourn》：鉤子是舊藝名 Spooky Black 的推特發言，改用專輯概念（隱居林中、死於空難的男人）。
- Daniel Viglietti：鉤子是錄音地點與時程，改成聲音＋概念（一把吉他一個聲音唱 Guillén、Lorca）；「只有兩首在蒙特維多補錄」改「大半在哈瓦那錄成」壓回 231。
- Crystal Castles：封面官司壓成一句（主體偏離）。Cranes：刪黑膠無限溝槽版本差異。Niemen《Enigmatic》：「佔滿 A 面，B 面另收三首」改「佔滿一面」。Dark：刪 2022 年復刻。Darren Korb《Transistor》：刪遊戲 EQ 機制。
- 照收（QA 硬傷誤報）：Constance Demby「Tascam 16 軌錄音機」是器材不是軌序（同 pl-003「八軌機」）；Current 93「1983 年 11 月 25 日」是三島切腹 13 週年，就是鉤子的故事；Curtis Fuller 1959／1960 是舊稿國字轉寫。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 32 處。

## pl-012（s2）

寫作 2 組 Opus 各 25；字數 165–240；unchanged 0；flag 0。主線審稿改 4 處（`review-pl-012.json`）：
- Deepchord《Lanterns》：鉤子「四首長曲各占十五分鐘以上」改「四首長曲分在兩種燈色底下」。
- Demon Fuzz《Afreaka!》：刪「整張只有五軌」。
- Diaframma《Siberia》：再發加歌的版本差異壓成一句；第一次壓過頭只剩 146 字就寫進 KV，立刻補回「原盤八首、約三十分鐘」到 160 重寫（`before` 沒重跑，舊值快照仍是改前原稿）。
- 照收：Die Verbannten Kinder Evas 165、Digable Planets《Blowout Comb》173（刪雜項後不湊字）；Dettinger 曲名從 Untitled 改 Oasis 的經過就是盤名來由，不算版本雜項。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 26 處。

## pl-013（s3）

寫作 2 組 Opus 各 25；字數 155–239；unchanged 0；寫作層 flag 2。主線審稿改 5 處（`review-pl-013.json`）：
- Don Caballero《What Burns Never Returns》：鉤子「整張最強的樂器本來就是他的鼓」是沒出處的評價，改「整張的重心仍是他的鼓」。
- Don Cherry《Eternal Rhythm》：刪兩段組曲的分鐘數（刪後 175 仍 ≥150）。**裁定**：刪曲長後仍 ≥150 就刪；會掉到 150 以下才留（Don Pullen《Evidence of Things Unseen》留「最長一首鋪了十八分鐘」，155 字）。
- Donna Summer《Once Upon a Time…》：刪榜位後殘留「單曲面則相對克制」沒內容，刪。
- Drakkar《Drakkar 74》（flag）：現行稿「首發只賣 100 張」與「1000 卷賣光再壓 20000 卷」矛盾，寫作層已刪前者；第二句補「《Drakkar 74》是柬埔寨樂團 Drakkar 重組後的錄音」。
- Drugdealer《The End of Comedy》：「像沉重的眼皮」被改成「聽來沉重」意思走樣，改「帶著睏意」。
- Dom & Roland《Industry》（flag）：現行稿無年份、曲風，第二句用「以 Dom & Roland 名義的作品」帶過，不補料，照收。
- QA 硬傷「盤號」是 Dream Theater「續篇編號」（故事本身）誤報。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 29 處。

## pl-014（s3）

寫作 2 組 Opus 各 25；字數 164–239；unchanged 0；flag 0。主線審稿 0 處：
- 看過照收：Edmond Hall「第一次以領班身分」現行稿指涉不清，寫作層改成「兩場裡有他第一次以領班身分進行的錄音」，不上網查證、照收；ELP 首作刪〈The Barbarian〉作曲掛錯名一段、Costello《King of America》刪 Columbia 另錄單曲一句，都是為壓字數刪次要細節。
- QA 硬傷「鉤子禁詞 我」是 Ensemble Organum「額我略」誤報。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 29 處。

## pl-015（s3）

寫作 2 組 Opus 各 25；字數 160–240；unchanged 0；flag 0。主線審稿改 2 處（`review-pl-015.json`）：
- Fairuz《Maarifti Feek》：刪 Joseph Harb 時「Ziad Rahbani以及」黏掉半形空格，補上；補完 241 字，「被安置在」改「放在」壓回 240。
- 其餘看過照收：Flipper's Guitar「澀谷系的起點」、Flume「future bass 原型聲響」、Petrowsky「東德自由爵士之父」、Eurythmics「指標聲響」改「常被視為」；Fiona Apple《Tidal》舊鉤子把出道與領獎混成同一年，寫作層換鉤子已避開；Forhill 現行稿 151 字，維持短稿 160。

## pl-016（s3）

寫作 2 組 Opus 各 25；字數 169–240；unchanged 0；寫作層 flag 2。主線審稿改 5 處（`review-pl-016.json`）：
- Gerry Mulligan《Night Lights》（flag）：現行稿「整場只彈鋼琴、招牌樂器擱著」與一般認知不符（多數曲目仍吹上低音），不上網查證，**只收窄不加料**：改成「招牌是上低音薩克斯風，在這張唱片裡他也坐到了鋼琴前」。
- Gabby Pahinui《Gabby》（flag）：現行稿把 kī hōʻalu 譯成「夏威夷滑鍵吉他」（實為 slack key），寫作層只留原文 kī hōʻalu，照收。
- Freddie Gibbs《Alfredo》：鉤子語序拗口改直述，再避開與 Freddie Jackson 撞前四字。
- God Bless《Cermin》：鉤子「12 分 02 秒」是故事核心（對抗三分鐘情歌），留「長達 12 分鐘」刪秒數。
- Giorgio Moroder《From Here to Eternity》：QA「發行日到日」照留——鉤子就是〈I Feel Love〉7 月 2 日與專輯 7 月 22 日相隔二十天，日期是故事本身。
- QA「軌數」是 Garbage「14 軌類比磁帶」（器材，故事本身）；Mulligan & Webster「1959 11 12」是把「一九五九年十一到十二月」改成阿拉伯數字。
- 結果（pl-015）：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 27 處。
- 結果（pl-016）：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 24 處。

## pl-017（s3）

寫作 2 組 Opus 各 25；字數 183–240；unchanged 0；flag 0。主線審稿 0 處：
- 看過照收：Graham Central Station《Ain't No 'Bout-a-Doubt It》與 H.O.T.《Wolf and Sheep》現行稿沒寫年份，不用卡單 year 欄補（卡面另有年份欄）；「大拇指打進了 Hot 100」指涉不清，寫作層刪；Grizzly Bear 刪無出處的「五百大單曲」；Guruh Gipsy 的 Rolling Stone Indonesia 排名去掉出處；Hariprasad Chaurasia 鉤子「一段吹了約 51 分鐘」是一曲一面的概念，曲長照留。
- 結果（pl-017）：50 張上線（50 鍵）。第一次 put 後等了十幾分鐘回讀仍 0/50，重送一次 put 後 50/50（原因不明，疑似第一次 put 實際沒落地；之後 verify 久等不到就重送，put 是冪等的）。

## pl-018（s3）

寫作 2 組 Opus 各 25；字數 174–240；unchanged 0；flag 0。主線審稿改 2 處（`review-pl-018.json`）：
- Il Rovescio della Medaglia《Contaminazione》：刪雜項後殘留孤句「〈La grande fuga〉是這樣的例子」，刪。
- Idir《Ay Arrac Nneɣ...》：鉤子「給我們的孩子」觸禁詞「我」，改「獻給孩子們」。
- 看過照收：Hype Williams《One Nation》首壓 1000 張手寫編號一句是封套雜項，但刪掉會掉到 150 以下，照 pl-013 裁定留著（QA「盤號」即此）；Howlin' Wolf 搖椅封面移進正文、Mojo 排名改「常被視為」；Il Paese dei Balocchi「只壓 1800 張試探市場」是發行故事，留。
- 結果（pl-018）：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 30 處。

## pl-019（s3）

寫作 2 組 Opus 各 25；字數 159–240；unchanged 0；寫作層 flag 1。主線審稿改 4 處（`review-pl-019.json`）：
- Inade《Aldebaran》：刪全長 63 分鐘與開場段 11 分鐘兩處曲長。
- Inspiral Carpets《Life》：刪自家廠牌 Cow Records 靠 T 恤營運一句（廠牌瑣事，161 字仍 ≥150）。
- J.D. Emmanuel《Wizards》：刪 2007 年再版 300 張兩週售罄（再版壓片數）。
- Ivo Papasov（flag）：現行稿中文數字年份改阿拉伯數字，同一事實，照收；正文沿用現行稿 Papazov 拼法。
- 看過照收：James Brown《Cold Sweat》「第一首放克」與 James Ferraro「vaporwave 先驅」由「公認」改「常被視為」；《Sex Machine》兩個排名改「常被列入史上最佳專輯的榜單」；Jade〈Don't Walk Away〉第 4 名刪了會掉到 180 下，留；Instant Funk「8 軌小品拉進 24 軌重製」是故事本身（QA 軌數誤報）。
- 結果（pl-019）：50 張上線（50 鍵）。同 pl-017，第一次 put 後久等回讀 0/50，重送後 50/50。前台 50/50，CURATED 0，manifest 同步 23 處。

## pl-020（s3）

寫作 2 組 Opus 各 25；字數 174–240；unchanged 0；寫作層 flag 2。主線審稿改 2 處（`review-pl-020.json`）：
- Jimmy Smith《A New Sound, a New Star》（flag）：現行稿「七首標準曲配兩首原創，其中〈The Preacher〉借自 Horace Silver」歸類對不上，刪計數只留〈The Preacher〉出自 Silver。
- Jim O'Rourke《Bad Timing》：刪「每首 9 到 14 分鐘」曲長。
- Jim Hall《Jazz Guitar》（flag）：現行稿「剪短半數曲目」與「只有一首留原長」數目對不上，寫作層只留前一句，照收。
- 看過照收：Janelle Monáe 兩張的「第幾章」說法前後不一，寫作層在《The Electric Lady》避開章數；Jim Hall《Concierto》「長約 19 分鐘」、Joanna Newsom「三張碟 18 首、超過兩小時」是概念本身，曲長照留。
- 結果（pl-020）：50 張上線（50 鍵），回讀 50/50（中途一度 28/50→0/50，等候後一致），前台 50/50，CURATED 0，manifest 同步 28 處。
## pl-021（p4，2026-12-01）

寫作 2 組 Opus 各 25；字數 159–239；unchanged 0；flag 0。主線審稿改 11 處（`review-pl-021.json`，含二次壓字數）：
- Coltrane《Traneing In》：舊稿的 block chords 長句講的是標題曲，鉤子別擴成全張；刪掉無承接的「則」，壓回 237。
- John Lee Hooker《I'm John Lee Hooker》、José Mercé《Aire》：正文末句與鉤子重複，刪。
- Bluesbreakers、Johnny Cash《American Recordings》、Burnette Trio：「他」指代不清，補主詞；Burnette 留回舊稿「他彈電吉他」並壓字數。
- 寫作層提的 John Cage 鉤子「三小時」改「兩到三小時」（舊稿正文本身的說法）照收；Goldfinger 刪 Vic Flick 出處照收；John Cale《Fear》刪日期與錄音室後 159 字照收（原 202，不湊字）。
- QA「盤號」是 Jónsi & Alex「手工編號的圖畫書」誤報。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 23 處。

## pl-022（p4）

寫作 2 組 Opus 各 25；字數 161–240；unchanged 0；flag 0。主線審稿改 7 處（`review-pl-022.json`）：
- Josefus《Dead Man》：正文又講一次 riff 拉開收回，且留 B 面與曲長，改成一句點出標題曲。
- Joy Division《Closer》、Ka《The Night's Gambit》：正文與鉤子重複，刪。
- Jukka Perko《Avara》：「八軌裡有七軌」「詩集編號」是軌數雜項，刪；末句沒有人聲與鉤子重複，刪（183 字）。
- Julie Tippetts：刪「八軌裡」；「B 面兩首只有她一人」是編制概念，留。
- Scelsi（Wyttenbach）：鉤子把首演與首錄兩件事塞進一句，與正文重複，縮成首錄開工兩個月作曲家過世。
- 寫作層提的 Szymanowski 刪「無詞」（同段又講譜了譯詩，自相矛盾）照收；Judee Sill「新廠牌開業第一號歌手」與「同批推出」不衝突，留。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 29 處。

## pl-023（p4）

寫作 2 組 Opus 各 25；字數 158–240；unchanged 0；寫作層 flag 2。主線審稿改 4 處（`review-pl-023.json`）：
- Kenny Burrell《Introducing》：鉤子「兩天錄九首、放七首」是場次數字雜項，改用編制（Flanagan 鋼琴外加康加）。
- Khan Jamal：刪結尾 CD／LP 再版沿革。Klaus Lenz Big Band《Aufbruch》：刪前兩張同名盤沿革。
- Kiss《Destroyer》：末句與鉤子重複，縮成〈Beth〉單曲榜一句。
- flag：KENSO《Kenso II》片假名引文改寫成 Steve Hackett／Robert Fripp、中文數字改阿拉伯數字——同一事實，照收；King Oliver 盤名太長不寫《》，照收。QA「新數字」三張都是中文數字轉寫。King Sunny Adé「同名曲成為 1983 年國際版專輯骨幹」解讀正確。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 24 處。

## pl-024（p4）

寫作 2 組 Opus 各 25；字數 181–239；unchanged 0；flag 0。主線審稿改 4 處（`review-pl-024.json`）：
- Knxwledge《Hud Dreems》：刪黑膠版限定曲（版本雜項）。Labradford 同名作：刪「七首長約 40 分鐘」。
- Kode9 & The Spaceape、Krzysztof Sadowski：末句與鉤子重複，刪。
- QA「軌序」是 Schulze《Moondawn》「16 軌錄音」（器材，即故事），照收。Laboratorium「19 分 55 秒」改「將近二十分鐘」、Lalgudi 刪伴奏者姓名、Kurt Elling 不補「爵士」，皆照收。Komintern 留一句 credit 冷知識（打嗝與叫喊），上限一句。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 25 處。

## pl-025（p4）

寫作 2 組 Opus 各 25；字數 142–240；unchanged 0；寫作層 flag 2。主線審稿改 4 處（`review-pl-025.json`）：
- Luomo《Vocalcity》：新鉤子「六首歌接近七十七分鐘」的總長不在舊稿（舊稿只有單曲長度範圍），算新增數字，換掉；正文去重，170 字（原 217）。
- Léo Ferré：「第一軌的人聲」改「開場曲的人聲」。lovesliescrushing：刪總長。
- Lawrence English《Kiri No Oto》142 字（原 158，低於 150）：刪掉的是比喻鉤子與「八首、43 分鐘」，剩下的都是聲音與錄音地，**照收不湊字**（同 pl-002 拍謝少年的判準：不加料；這張沒有可留回的 credit）。
- flag：LCD Soundsystem「碟鼓」、Lee Moses「the Diciples」疑誤，不上網查證，照舊稿保留。QA「軌序」是 Led Zeppelin II「8 軌小屋」「Plant 那軌人聲」（器材／錄音故事），照收。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 26 處。

## pl-026（p4）

寫作 2 組 Opus 各 25；字數 126–240；unchanged 0；寫作層 flag 1。主線審稿改 4 處（`review-pl-026.json`）：
- Method Man《Tical》（flag）：葛萊美得獎的 Mary J. Blige 合唱版是單曲 remix、不在原碟，舊稿「全碟只有一首與 Mary J. Blige 的合唱例外」有誤；不上網補新事實，鉤子改用 RZA 製作的聲音，合唱改寫成「同期與 Mary J. Blige 合唱的……」，不宣稱收在碟上。
- Manic Street Preachers《The Holy Bible》：刪到 135 字，留回舊稿已有的三支單曲名（不寫榜位）到 177。
- Memphis Jug Band：正文樂器與鉤子重複，刪。Meshuggah《ObZen》：鉤子補「鼓手」。
- Maeror Tri《Myein》126 字（原 123），照收。QA 硬傷：Mark Fry「編號的詩節」、Mel Tormé「迷你」、Mercury Rev「2001 年 9 月 11 日上市」（日期本身就是故事）皆照收。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 25 處。

## pl-027（p4）

寫作 2 組 Opus 各 25；字數 165–240；unchanged 0；flag 0。主線審稿改 2 處（`review-pl-027.json`）：
- Miles Davis《Miles Ahead》：刪原版封面照與換封面經過（封套／版本雜項），182 字。
- Mystic Siva：刪 2013 年找回混音母帶、重製版沿革（版本雜項）。
- QA「軌序」是 Tubular Bells「疊錄約 274 軌」（錄音故事），照收。Mirthrandir 留一句刻紋冷知識（上限一句）照收；Weinberg 鉤子「從遺忘裡拉出來」是舊稿原句，照收。Nadja《Corrasion》165（原 176）照收。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 27 處。

## pl-028（p4）

寫作 2 組 Opus 各 25；字數 147–240；unchanged 0；寫作層 flag 1。主線審稿改 5 處（`review-pl-028.json`）：
- Ngọt《Gieo》：鉤子「唱片包裝入圍葛萊美」是封套類雜項，改用舊稿已有的弦樂疊吉他聲音句；包裝入圍留在正文（148 字）。
- Northaunt《Horizons》：正文與鉤子重複的疊加句刪，147 字。兩張略低於 150，刪的都是重複或曲長，照收不湊字。
- Nortt《Ligfærd》：刪 418 卷與三家 CD 再版（版本雜項），正文鼓的描述與鉤子重複，刪。
- flag：Nurse With Wound《Homotopy to Marie》卡單年 1981、舊稿 1982，簡介照舊稿 1982（不上網）。QA：Noriki「国分友里恵」是日文人名；NIN「36 軌」與 Rothenberg「雙軌數位」是概念與器材，照收。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 36 處。

> **p4（2026-12-01）**：pl-021～028 八批上線 400 張（KV 400 鍵、回讀 400/400、前台 400/400、CURATED 0），主線審稿共改 41 處。

## pl-029（p5，2026-12-01）

寫作 2 組 Opus 各 25；字數 145–240；unchanged 0；寫作層 flag 3。主線審稿改 2 處（`review-pl-029.json`）：
- Ott《Mir》：新鉤子「Ott 說自己從不想講故事」脫離上下文看不懂，改用舊稿已有的聲音句（慢速 dub 鋪底、罩 ambient），原句挪回正文；156 字（原 185，刪的是曲長與盤號，不湊字）。
- flag：OMD／Orchestral Manoeuvres in the Dark 兩組重複卡（《Architecture & Morality》《Dazzle Ships》各兩張），銷量數字三方矛盾（單曲八百萬、專輯四百萬、前作三百萬），寫作層兩張都刪掉數字，照收；`omd|architecture & morality` 現行稿無發行年，第二句只寫「OMD 的專輯」，不補料。重複卡本身留給本機判斷（同 pl-005 Aerial）。Orchestra Baobab《Mouhamadou Bamba》現行稿無年份，照收。
- OFFONOFF《boy.》145 字（原 179，刪曲數曲長與發行日），照收不湊字。
- 照收：OMD 首作「1981 年 5 月 30 日、聖女貞德殉難 550 週年」日期就是故事（QA 日到日誤報）；「OMD」是 artist 欄與舊稿全名的縮寫（QA 新詞誤報）；Odetta 兩張的 folk revival／work song 取自舊稿尾巴的曲風標籤；St. Matthew Passion 為壓字數刪 Fischer-Dieskau、Siroco 刪 Clapton／Chapman 點名，照收。
- 結果：50 張上線（50 鍵），回讀 50/50（第一次 0/50，等一分鐘後一致），前台 50/50，CURATED 0，manifest 同步 19 處。

## pl-030（p5）

寫作 2 組 Opus 各 25；字數 127–240；unchanged 0；flag 0。主線審稿改 2 處（`review-pl-030.json`）：
- Prúdy《Zvoňte zvonky》：新鉤子以「一般被視為」起句、缺主詞，改「beat 與民謠在此交會，這張唱片一般被視為現代斯洛伐克流行音樂的基礎之一」。
- R.D. Burman《Amar Prem》：寫作層自己提的「同名電影」是推論（舊稿只說片中出現兩次），改成只說「電影配樂」。
- 照收：Portishead 127（原 124）；Metheny & Mays「1980 年 9 月 15 日」是 Bill Evans 辭世日、曲名來由（QA 日到日誤報）；McCartney II「16 軌機器」是器材；Boulez「作品編號 21」是概念、Kirkpatrick K 編號是故事（QA 盤號誤報）；Peter Grudzien 鉤子改成「壓 500 張寄賣沒賣掉」——私壓落空是這張的地位，不算銷量雜項。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 25 處。

## pl-031（p5）

寫作 2 組 Opus 各 25；字數 154–238；unchanged 0；flag 0。主線審稿改 11 處（`review-pl-031.json`）：
- Ras Michael & the Sons of Negus《Rastafari》：新稿通篇沒出現盤名、沒講這張是什麼；第二句改成「《Rastafari》是《Nyahbinghi》銷路不佳後，Tommy Cowan 替樂團加料的一張」（舊稿已有的因果），刪電台節目生平壓回 223。
- 補盤名（新稿第二句只寫「這是 X 的第 N 張」「唱片 19XX 年」）：Thompson《Pour Down Like Silver》、Rico、Ride 兩張、Rino Gaetano、Robert Hood 兩張、Wyatt、Rick Ross。Nighttime World 補名後 251，刪 M-Plant 錄音室名壓回 229。
- 照收：Ride《Nowhere》162（原 213，刪日期、錄音室、封面壓紋；封面攝影一句留著，刪了掉到 150 下）；Robert Turman 156、Rino Gaetano 189；Rhian Sheehan 鉤子「紅酒杯也拿來製造雜音」是聲音素材，QA「盤號」是 Part 1–14 曲名體例（正文一句帶過，是這張的形式本身）；Leibowitz 舊稿沒有聲音描述，不補。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 32 處。

## pl-032（p5）

寫作 2 組 Opus 各 25；字數 174–240；unchanged 0；寫作層 flag 2。主線審稿改 29 處（`review-pl-032.json`，多數是補盤名）：
- Roy Ayers Ubiquity《Mystic Voyage》（flag）：鉤子「取樣機裡最常出現的兩段律動」沒交代是哪兩首，改用舊稿已有的聲音句（電顫琴＋早期合成器弦樂），取樣地位挪到結尾。
- Rubén Blades《Maestra Vida》上下集（flag）：上集說母親 Anoland Díaz 只唱 Manuela 年輕時期、下集說整個角色由她唱，不上網查，下集收窄成「也為 Manuela 一角獻聲」。
- 補盤名（第二句只寫「這是 X 的專輯」）：Fuchsia Swing Song、RTJ2、Raising Hell、Permanent Waves、Glass Swords、Heartbreaker、0°C、Ya Habib、Promise、Night Beat、Galo Negro、Waves、Guzo、Golem、Caravanserai、Surfacing、The Quest、Brahmavidya、Want One。補名後 5 張超過 240，各刪一處與鉤子重複或次要的細節（RTJ2 上架經過、D.M.C. 反對、Bloodshot 長銷、Hugo & Luigi、「隨即」）。
- 格式：Roni Size「Spice Girls ，」、Blades 下集「長號與 鼓組」刪人名殘留空白。
- 照收：Sam Rivers《Fuchsia Swing Song》設問鉤子（懸疑型，正文有交代）；Roland Kirk 175、Roy Ayers 178、Ryoji Ikeda 178、Sam Rivers《The Quest》174、Sand 174（刪雜項後，不湊字）；Sandy Denny、Ry Cooder、Sarah Vaughan 盤名過長或同名，不補。
- 從 pl-034 起派工詞加一句「第二句一定要出現盤名《》」。

## pl-033（p5）

寫作 2 組 Opus 各 25；字數 161–240；unchanged 0；寫作層 flag 1。主線審稿改 9 處（`review-pl-033.json`）：
- Prokofiev《Prokofiev Plays Prokofiev》（flag）：「世上唯一一份作曲家親自演奏自己協奏曲的錄音」不成立（Rachmaninoff 等也錄過自己的協奏曲），不上網查，收窄成「他唯一一份」。
- SBB《Ze słowem biegnę do ciebie》、Sequentia：正文與鉤子重複的聲音句刪。
- 補盤名：Three EPs、Who's to Know、Sheila、Yol Bolsin、ISON、Portrait of Sheila。
- 照收：Selda Bağcan 國字年份轉阿拉伯數字（QA 新數字誤報）；Shackleton《Music for the Quiet Hour》161（刪限量小冊，留美術設計一句）、SAULT 173；Shai「以成名曲為名」取自舊稿「同名專輯」。
- 結果（pl-032）：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 21 處。
- 結果（pl-033）：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 30 處。

## pl-034（p5）

寫作 2 組 Opus 各 25（派工詞加「第二句一定要出現盤名」，這批補盤名 0 處）；字數 167–240；unchanged 0；寫作層 flag 2。主線審稿改 6 處（`review-pl-034.json`）：
- Snapline《Party Is Over, Pornostar》（flag）：舊稿幾乎只有版本、曲長與風格標籤，沒有故事也沒有年份；本線只能刪曲長（189 字）。**建議日後改判 rewrite 走研究重寫**（記在這裡，不進「待店主處理」——不是店主要決定的事）。
- 曲長刪除：Snowy Red（150，刪後仍 ≥150）、Songs: Ohia、Stan Tracey & Keith Tippett《TNT》。
- Spirit《Twelve Dreams of Dr. Sardonicus》：正文與鉤子重複「鼓法與吉他互扣」，改成只交代人名與爵士鼓法。
- Stanley Jordan《Magic Touch》（flag）：舊稿「五軌」「六軌」矛盾，寫作層改「多數曲目」，照收；「1985 年 2 月重啟首波的新片」沒講誰重啟，刪。
- 照收：Slayyyter 167（刪豪華版）；Stevie Wonder《Innervisions》車禍日期是故事本身（QA 日到日誤報）；Snapline QA「盤號」是「兩軌只用編號當曲名」；Spiritualized《Pure Phase》舊稿無年份，不補。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 29 處。

## pl-035（p5）

寫作 2 組 Opus 各 25；字數 144–238；unchanged 0；寫作層 flag 2。主線審稿改 2 處（`review-pl-035.json`）：
- Thad Jones & Mel Lewis《Live at the Village Vanguard》（flag）：1967 年錄音卻寫「1967 年葛萊美提名」，屆次年份可疑，不上網查，拿掉年份只留提名。
- SUPERCAR《Three Out Change》：寫作層把舊稿「仍有樂評形容」改成「常被視為」說太滿，收窄成「仍有人把它形容成」。
- Terry Callier《What Color Is Love》（flag）：舊稿「絕版近二十年」與「2010 年代才重發」時間對不上，寫作層刪前者，照收。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 20 處。
- 照收：Tangerine Dream《Rubycon》144（原 185，刪的是兩面各 17 分多的曲長；同 pl-025 Lawrence English 判準，不加料）；Swans《Cop》171、Swervedriver 172、Tenhi 160；Sufjan《Michigan》鉤子改用「五十州計畫的第一部」（地位），內頁玩笑移正文；Supersilent QA「盤號」是 6.1–6.6 曲名編號，就是盤名的來由。

## pl-036（p5）

寫作 2 組 Opus 各 25；字數 180–240；unchanged 0；寫作層 flag 1。主線審稿改 4 處（`review-pl-036.json`）：
- The Comsat Angels《Sleep No More》（flag）：U2 首張早於本作，「影響 U2」可疑，刪 U2，留 Editors 與 Interpol。
- The Dave Pike Set《Noisy Silence - Gentle Noise》：鉤子「為紅色 Citroën 寫的曲子」舊稿沒說是哪首，改用舊稿已有的聲音（震音琴接擴大器、吉他在電／原音／西塔琴間切換）。原句先挪回正文，超到 249 且已寫進 KV，隨即刪掉那句重送（put 冪等，`before` 快照仍是原稿）。
- 照收：Carter Family 盤名 64 字不寫《》，第二句改「Rounder 1993 年整理的 Victor 錄音全集第一卷」；Heptones、Human Instinct 鉤子是團名由來與鼓手軼事，重判沒標 code 1，照舊稿留；Doors「8 軌設備」是器材（QA 軌序誤報）。
## pl-037（p6，2026-12-01）

寫作 2 組 Opus 各 25；字數 178–240；unchanged 0；寫作層 flag 1。主線審稿改 6 處（`review-pl-037.json`，含一次二次壓字數）：
- The Mars Volta《Frances the Mute》：刪「全長 77 分鐘」（終曲組曲逾 30 分鐘是概念，留）。
- The Microphones《The Glow Pt. 2》：刪 Pitchfork 後「被選為當年度最佳專輯」讀成普遍共識，補「樂評」；「16 軌類比磁帶」是器材（QA 軌數誤報），照收。
- The Plastic Cloud：刪封套上客壓廠流水號（封套雜項）；鉤子改成兩面曲風對比，188 字。
- The Originals：第二句主詞從 Soul 廠牌改回樂團。
- Paul Butterfield Blues Band：第二句補主語，超出 240 後刪開場曲一句，224。
- The Radio Dept.《Pet Grief》（flag）：鉤子「貝斯手離團」與正文「前鼓手」不一定矛盾（可能兩人都已離團），不上網查證，照舊稿。
- 照收：Rolling Stones《Between the Buttons》留「這是美版」一句——卡片就是美版，曲目差異是身分說明；Oscar Peterson《Hello Herbie》178（刪日期與封面掛名後，不湊字）。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 22 處。

## pl-038（p6）

寫作 2 組 Opus 各 25；字數 171–240；unchanged 0；flag 0。主線審稿改 5 處（`review-pl-038.json`）：
- Monk《Big Band and Quartet in Concert》：刪「12 月 30 日」到日與重複的場地名，改「1963 年底那場音樂會」；「這張…一張」改語序。
- Theo Parrish《First Floor》：末句「招牌拼貼的起點」與鉤子重複，刪。
- Tim Hecker《Radio Amor》：寫作層把「有樂評稱」改「常被視為」，誇大成共識，改回「有樂評稱」（不具名，不算寫出處）。
- Thee Michelle Gun Elephant《Chicken Zombies》：正文重講一次「吉他不靠效果器」，刪。
- 照收：Theo Parrish《American Intelligence》171（刪黑膠／CD 版本差異後，不湊字）；Unthanks 留「《Mojo》選為年度民謠專輯」（獎項事實，同既有先例）；Temptations《Sky's the Limit》「前五名熱門曲」改「才走紅」是去榜位。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 26 處。

## pl-039（p6）

寫作 2 組 Opus 各 25；字數 156–240；unchanged 0；寫作層 flag 1。主線審稿改 3 處（`review-pl-039.json`）：
- Underworld《Dubnobasswithmyheadman》：第二句刪改後留下殘句（「引入…Darren Emerson 後。」），補成完整句。
- Trio《Trio》：刪「頭尾各一段半分鐘短曲」（曲長）與封面印住址電話（封套印刷），156 字，刪的都是雜項，不湊字。
- Ultravox《Rage in Eden》：刪第二句的英國榜位。
- Tower of Power《Back to Oakland》（flag）：舊稿「號組被 Modern Drummer 選為鼓手值得反覆聆聽的錄音」主詞錯置，寫作層改以專輯為主詞、「常被視為」，照收。
- 照收：Toro y Moi「2010 年」由舊稿「2009 年…隔年」推出（QA 新數字誤報）；Trinity Roots 163、Troum 173、Transparent Man 160（原稿就短或刪雜項後，不湊字）；Trüby Trio 留 BPM 數字——「電梯音樂卻能跳舞」就是盤名概念。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 27 處。

## pl-040（p6）

寫作 2 組 Opus 各 25；字數 162–240；unchanged 0；寫作層 flag 1。主線審稿改 2 處（`review-pl-040.json`）：
- Wagon Christ《Throbbing Pouch》：寫作層把「也有評論認為」改成「常被拿來…相提並論」，誇大成共識，改回「也有評論」。
- Way Out West《Intensify》：末句「四四拍直拍」與新鉤子重複，刪。
- Washed Out《Within and Without》（flag）：刪榜位與銷量後 162 字，照收不湊字、不留榜位。
- 照收：合輯長盤名（《Traveling Through the Jungle》《Thai? Dai!》《Theppabutr Productions》《Pop Yeh Yeh》）只寫主標，卡面另有完整盤名；Venetian Snares「RA 稱 breakcore 史上最重要」改「常被視為」（同既有先例）；Venom「二手 24 軌盤帶」是錄音故事（QA 軌數誤報）；Walter Bishop Jr.「A、B 面各換一位鼓手」是編制。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 28 處。

## pl-041（p6）

寫作 2 組 Opus 各 25；字數 164–240；unchanged 0；flag 0。主線審稿改 7 處（`review-pl-041.json`）：
- Windrunner《MAI》：寫作層把「越南報紙稱」改「常被稱為」、把一位樂評的「前半不如後半」寫成定論，兩處都改回舊稿的具名程度（「越南報紙稱」「國外樂評…也指出」）。**裁定**：單一來源的評價，寫作層只能刪，不能升格成「常被視為」；「常被視為」只用在舊稿已是公認評價或封號時。
- Wojciech Karolak《Easy!》：刪「八首各 4 到 7 分鐘」曲長。
- Yabby You：Vivian Jackson 全名移到首次出現處。
- XXXTENTACION《17》：刪 RIAA 認證，留榜位一句當地位。
- Young Flowers《Blomsterpistolen》：刪 2021 年授權復刻（版本雜項）；「Stk. 編號」對應影集段落是概念（QA 盤號誤報）。
- 照收：YMO 首作鉤子「這場惡作劇美國人真的買單」是舊稿原句、講地位，留；Yoshi Wada 164（原 169）；Willie Nelson《Shotgun Willie》榜位改「排行成績不高」，是為了襯托「外圍鄉村革命起點」。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 20 處。

## pl-042（p6）

寫作 2 組 Opus 各 25；字數 166–239；unchanged 0；flag 0。主線審稿改 6 處（`review-pl-042.json`，含一次壓字數）：
- Zainal Abidin、Ακρίτας、Звуки Му：寫作層把單一來源（The Vibes、progrocks.gr、評論）升格成「常被視為／常被以…概括」，照 pl-041 裁定改回「有媒體稱／有樂評把它列為／評論用」。Ακρίτας 改後 241 字已先寫進 KV，立刻刪「全片」兩字到 239 重寫（`before` 未重跑，舊值快照仍是改前原稿）。
- Zoviet France：刪雙黑膠後兩面長曲的分鐘數；コスモス・ファクトリー：刪「2 到 5 分鐘」。
- 照收：Аравт「被稱為第一支…」→「常被視為」、Мустафазаде「被視為奠基者」→「常被視為」，舊稿本來就是泛稱；ジョージ大塚クインテット 166（刪日期、錄音室、品番、曲長後，不湊字）；Zia Mohiuddin Dagar 的 A／B 面各一個 raga 是內容本身；Окуджава、王健兩張聲音描述偏薄，舊稿沒有材料，不加料。
- 本批 7 張 CJK／非拉丁卡原有 desc4，bulk 共 57 鍵。
- 結果：50 張上線（57 鍵），回讀 57/57，前台 50/50，CURATED 0，manifest 同步 45 處。

## pl-043（p6）

寫作 2 組 Opus 各 25；字數 154–234；unchanged 0；寫作層 flag 1。主線審稿改 6 處（`review-pl-043.json`）：
- ちあきなおみ、メトロファルス：假名名稱與中文之間的半形空格刪掉（第二組已統一不留，第一組漏兩張）。
- 佐藤允彦 & Dauner《Pianology》：刪「長 12 分 23 秒」；原信夫《Operation Glenn Miller》：刪 SDS 企劃編號與「約 38 分鐘」（盤號、總長）。
- 大野雄二《Lifetide》：「第一軌／第十軌」改「開場／最後一首」——主題首尾呼應是概念，軌號寫法是雜項（QA 軌序）。
- 本多俊之《Saxophone Music》（flag）：刪編號、黑膠規格、家世後 155 字，照收，不把父親反對一句加回來（家世正是重判要刪的）。
- 照收：ゆらゆら帝国《しびれ》留「九分多鐘、七分多鐘」——「這張把更長的空間留給演奏」是本張與對盤的差別，篇幅就是概念；QA「簡體 国」是日文原題；北村英治《Because of You》163、三上寛 154、中村八大 169 等短稿是刪雜項後的結果，不湊字；北村昌士「A 面四段變奏、B 面一首長曲」照 pl-002 先例算概念。
- 本批 CJK 卡全數寫 desc4，bulk 100 鍵。
- 結果：50 張上線（100 鍵），回讀 100/100，前台 50/50，CURATED 0，manifest 同步 49 處。

## pl-044（p6）

寫作 2 組 Opus 各 25；字數 152–239；unchanged 0；flag 0（派工詞加了 pl-041 的「單一來源不升格」一句，兩組都照做：桑原あい「被雜誌稱為天才電子琴少女」、鈴木宏昌「昭和ジャズ最後の秘宝」直接刪）。主線審稿改 9 處（`review-pl-044.json`）：
- 8 處假名名稱（日本コロムビア、ソウル・メディア 等）與中文之間的半形空格刪掉，與 pl-043 一致。
- 笠井紀美子《This Is My Love》：刪「十軌將近五十九分鐘」（「篇幅最長」已交代）。
- 照收：渡辺貞夫《Sadao Plays Bacharach and Beatles》留〈Blue Jay Way〉十四分鐘——九首八首不到三分半，一首佔三分之一是結構本身；照屋林助兩面各一段二十五分鐘以上的漫談、稲垣次郎《Wandering Birds》的對稱結構都是概念；石川晶「1975 年」是舊稿「Ⓟ'75」轉寫（QA 新數字誤報）；高中正義「来生」是日文人名（QA 簡體誤報）；青葉市子 152、鈴木宏昌 161、Ab Intra 158、非／密閉空間 156，刪雜項後不湊字，鈴木宏昌留「2008 年復刻」一句是因為刪了會掉到 150 以下（pl-013 裁定）。
- 董事長樂團：刪「華語金曲獎不是官方金曲獎」說明段，照收（壓字數，入圍事實仍在）。
- 結果：50 張上線（88 鍵），回讀 88/88，前台 50/50，CURATED 0，manifest 同步 36 處。

> **p6（2026-12-01）**：pl-037～044 八批上線 400 張（回讀全數一致、前台 400/400、CURATED 0），主線審稿共改 44 處。
## pl-045（p7，2026-12-01）

寫作 2 組 Opus 各 25；字數 157–240；unchanged 0；寫作層 flag 2。主線審稿改 8 處（`review-pl-045.json`，含一次前四字去重）：
- Acetone《Cindy》：刪「專輯收 10 首」軌數。Aidan Baker《Ice Against My Skin》：鉤子與正文重複「預置手法」「credits 三樣」，鉤子改成編制、刪正文 credits 句；與《Noise of Silence》撞「電吉他、」，改「人聲、電吉他」開頭。
- Air《10 000 Hz Legend》：正文「機器人式的人聲」與鉤子重複，改「人聲路線」；刪銷量後 159（原 206），照收不湊字。
- Al Green《Have a Good Time》（flag）：「Hodges 四兄弟」可疑（Hi Rhythm 的 Hodges 是三兄弟），不上網補事實，只刪「四」。「西塔琴」照舊稿。
- Amos Milburn：同一首〈One Scotch…〉出現兩次，前一處改「等曲」。ANARCHY《The KING》：鉤子「13 首對 13 位客座」與正文「同名曲以外幾乎每首」矛盾，鉤子改三代饒舌人。
- flag：Ahmad Jamal《at the Blackhawk》「最後一次錄音、幾個月後 Crosby 過世」不上網查證，照舊稿。QA「盤號」是 Aidan Baker「手工編號的 CDr」誤報；Andrew Cyrille「照他的說法」保留本人說法，照收。
- 結果：50 張上線（50 鍵），回讀 50/50（首次 0/50，等候後一致），前台 50/50，CURATED 0，manifest 同步 34 處。

## pl-046（p7）

寫作 2 組 Opus 各 25；字數 173–240；unchanged 0；寫作層 flag 1。主線審稿改 5 處（`review-pl-046.json`）：
- Kurylewicz《10+8》：刪〈Rondo〉曲長。Anthony Hamilton：刪「首週賣得比以往都好」銷量句（183）。Aretha《Aretha Arrives》：刪金唱片認證。ASURA《Life²》：刪 2015 年重新母帶（再版雜項，173）。
- Ann Peebles《This Is Ann Peebles》：Willie Mitchell 前後講兩次，併成一句。
- 看過照收：Archie Bell 的雙料冠軍與五百大是地位；Braxton《Composition 98》「每遍將近 48 分鐘」、Aube《Spindrift》兩面各 23 分鐘是概念；Dusapin「二十四個時區」同。flag：Asturias《Brilliant Streams》舊稿無年份，不補。QA「盤號」是 Braxton「編號作品」誤報。
- 結果：50 張上線（50 鍵），回讀 50/50（首次 0/50，等候後一致），前台 50/50，CURATED 0，manifest 同步 28 處。

## pl-047（p7）

寫作 2 組 Opus 各 25；字數 152–237；unchanged 0；寫作層 flag 2。主線審稿改 4 處（`review-pl-047.json`）：
- Betty Wright《Hard to Stop》：鉤子是單曲榜位，改用舊稿的聲音句（放克與絃樂慢歌交替），單曲移到末句。
- Bananarama：正文「三人的齊唱」與鉤子重複。Bhundu Boys：「發行後，樂團隨後」贅字。Big John Patton《Oh Baby!》：「這是這位」拗口。
- flag：Betty Wright《This Time for Real》舊稿「唱了六張之後」與「這張就是第六張」矛盾，寫作層改「到了第六張」，照收。Bill Laswell《Silent Recoil》「Low」是發行廠牌，照收。Bell Witch「76 分 40 秒起」改「曲子後段」照收；Bhundu Boys 出處改「也有評論認為」照收。
- 低於 180 照收不湊字：Band of Horses 152、Barry White 155、Behemoth 162、SILVA 163、Beastie Boys 173（刪的都是榜位、銷量、曲長）。QA「盤號」「曲長」是 Aware「I 到 IV 編號」與 Biig Piig「11:11」盤名誤報。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 36 處。

## pl-048（p7）

寫作 2 組 Opus 各 25；字數 180–239；unchanged 0；flag 0。主線審稿改 4 處（`review-pl-048.json`）：
- Bill Laswell《Dub Chamber 3》：ROIR 廠牌沿革壓成半句（174）。blink-182《Buddha》：版稅糾紛與重發經過壓成一句。
- Bloc Party《Intimacy》：刪英國榜位。Błoto《Erozje》：「8 月 3 日深夜」日期到日改「8 月某天深夜」。
- 看過照收：Björk《Gling-Gló》白金與廠牌最暢銷是地位；Blue Sky Black Death《Glaciers》「13 分鐘長曲發展成整張」是故事。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 39 處。

## pl-049（p7）

寫作 2 組 Opus 各 25；字數 157–240；unchanged 0；flag 0。主線審稿改 13 處（`review-pl-049.json`）：
- Chet Baker《The Trumpet Artistry》：鉤子是「十吋併十二吋」的規格雜項，改用舊稿的編制聲音句（Brookmeyer、Shank 疊管樂厚度），刪 Pacific Jazz 目錄整併。
- Butthole Surfers：鉤子用金唱片，改成同稿的 Modern Rock Tracks 冠軍（地位），正文刪重複。Cameo：刪金唱片與 Billboard 200 名次，留 R&B 榜冠軍。
- 雜項刪除：Brock Berrigan 最短曲〈Prologue〉27 秒（總長與曲數留，短曲就是形式；154）、BTS〈Skit〉三分鐘、Buffalo Nichols 的 Fat Possum 沿革（163）、Butcher Brown 封面設計者（150）、CALM 總長與附贈繪本、Charli XCX 單曲榜位、Chaseiro 2018 年 CD 再版、CIRCULAR《Moon Pool》總長。
- 看過照收：Caedmon 壓 500 張、二手價 1500 英鎊是故事（私壓到被藏家發掘）；Hannibal「三首超過 15 分鐘的長篇構成主體」是形式。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 26 處。

## pl-050（p7）

寫作 2 組 Opus 各 25；字數 152–240；unchanged 0；寫作層 flag 1。主線審稿改 8 處（`review-pl-050.json`）：
- Clairo《Charm》：刪同日多版本（黑膠、卡帶、SHM-CD、盒裝）與重複的現場合奏句。Comus：刪曲長與 23 秒過場（168）。concrete concrete：刪曲長與致謝名單（163）。
- Commodores、Crown Heights Affair：刪榜位。Dälek：刪 2024 年重發。Deepchord《Functional Designs》：刪限量版冊子。
- flag：concrete concrete 舊稿鉤子「混音送東京」與正文「母帶在東京」矛盾，寫作層只留母帶，照收。Kawka 鉤子改成生日禮物、2006 年才聽全曲留在正文，照收。Dark Matter「出自廠方的描述」是聲音描述的依據，不是樂評封號，照收（152）。Deepchord《Functional Designs》鉤子「電線雜訊」與正文矛盾，寫作層改「環境聲」照收。
- QA「盤號」是 Deathprod《Compositions》曲目編號誤報。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 32 處。

## pl-051（p7）

寫作 2 組 Opus 各 25；字數 119–238；unchanged 0；flag 0。主線審稿改 8 處（`review-pl-051.json`）：
- 雜項刪除：Doctor Nerve〈Keine Jazz Platte〉10 秒、Donna Summer 金唱片、Doug E. Fresh「至今未發行 CD」、Dream Theater 多榜冠軍壓成一處、Dronny Darko《Outer Tehom》曲長（166）、Durand Jones《Private Space》軌數（163）與《Flowers》先行單曲日期（169）、Don Cherry《Orient》再版定名經過（174）。
- Dillard《Empress LP》119（原 150）：舊稿就是一段廠方簡介加日期、曲長、標籤；刪雜項後只剩聲音兩句，**照收不湊字**（同 pl-026 Maeror Tri 的判準）。
- 看過照收：Doves《Kingdom of Rust》的榜位起落是這張的故事（158）；Donald Byrd《Ethiopian Knights》兩首十五、十七分鐘是長 groove 的形式。QA「新數字」Gillespie 1967 年 5 月、Ethiopian Knights 1971 是中文數字轉寫。
- 結果：50 張上線（50 鍵），回讀 50/50（首次 5/50，等候後一致），前台 50/50，CURATED 0，manifest 同步 31 處。

## pl-052（p7）

寫作 2 組 Opus 各 25；字數 150–240；unchanged 0；寫作層 flag 1。主線審稿改 11 處（`review-pl-052.json`）：
- 雜項刪除：Earth《Phase 3》軌數曲長、Ed Sheeran 榜位、Edamame 軌數總長、Egisto Macchi 與 Eleven Pond 再版、Eluvium 總長、Enrico Rava《Italian Ballads》北美版、Eros Ramazzotti 榜位數字（鉤子已交代歐陸策略）。
- 主體偏離：Emilíana Torrini 刪四年後替 Kylie 合寫的冠軍；Truffaz 刪前一張的金唱片；Erroll Garner 刪匹茲堡工會榮譽會員。
- flag：Edanticonf「2012 年出道作」與「自 2010 年起推出作品」（現場演出）不衝突，照收。Echo & the Bunnymen 鉤子是廠牌退貨重錄的故事，名次是地位，照收。ELpH vs Coil 150 照收。QA「盤號」是 Elizabeth Cotten「三張編號專輯」誤報。
- 結果：50 張上線（50 鍵），回讀 50/50（首次 5/50，等候後一致），前台 50/50，CURATED 0，manifest 同步 32 處。

> **p7（2026-12-01）**：pl-045～052 八批上線 400 張（KV 400 鍵、回讀 400/400、前台 400/400、CURATED 0），主線審稿共改 61 處。
## pl-053（p8，2026-12-01）

寫作 2 組 Opus 各 25；字數 168–240；unchanged 0；flag 0。主線審稿改 6 處（`review-pl-053.json`）：
- Svetlanov《Rachmaninoff 2》：改寫多出「接掌錄音的這支樂團」，語意走樣，改回「接掌這支蘇聯樂團」。
- Ewa Bem：credits 一句與第二句「二重奏」重複，刪。Gábor Lázár：正文「切分」與鉤子重複（179）。Ghostface《Apollo Kids》：刪榜位後殘留「商業面偏冷」，刪。
- 雜項：Fear Falls Burning「每張貼著編號」（172，原稿 155）；Fila Brazillia 總長。
- 看過照收：Fresh Blueberry Pancake「只壓 54 張」當鉤子＝私壓地位（同 pl-049 Caedmon 先例）；Gerald Clayton「A 面與 B 面可同時播放」是概念；Extradition、Fennesz《Bécs》、Ewa Bem 的「常被視為／常被稱為」舊稿本來就是泛稱；Café OTO、INDEX:Records、樂評保留具名不升格；Future《Honest》174、Gas Lab 168 刪銷量曲長後不湊字。
- 結果：50 張上線（50 鍵），回讀 50/50（首次 0/50，等候後一致），前台 50/50，CURATED 0，manifest 同步 29 處。

## pl-054（p8）

寫作 2 組 Opus 各 25；字數 130–240；unchanged 0；寫作層 flag 1。主線審稿改 5 處（`review-pl-054.json`）：
- Grant Green《Nigeria》：正文「Blakey 推得很兇」與鉤子重複，改成「沒有管樂的小編制」；刪「七個 take 只有五個上盤」（172）。
- Greg Osby《Black Book》：刪「最後三首標了組曲名」軌序。Hazard《Lech》：名義一句重複、語序亂，整理。GoGo Penguin、Hidden Rivers：贅字與鉤子重複人名。
- flag：Herbie Hancock《Sunlight》舊稿稱〈Come Running to Me〉「最接近傳統爵士」可疑，寫作層刪掉，照收（不補事實）。
- HashFinger《Elsewhere》130（原 154）：刪曲數與曲名後只剩鉤子＋是什麼，照 pl-051 Dillard 先例照收不湊字。QA「新數字」1978／1980 是舊稿國字年份轉寫。
- 看過照收：Götz Alsmann 隱藏曲移到末句當一句冷知識；Helene Fischer 首週 30 萬張留作地位；Holliger 盤名過長只能全寫；Zender／Scelsi 刪抄譜著作權爭議（主體偏離）。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 39 處。

## pl-055（p8）

寫作 2 組 Opus 各 25；字數 167–240；unchanged 0；flag 0。主線審稿改 5 處（`review-pl-055.json`）：
- 榜位／認證：IAM 法國與瓦隆區冠軍、Isaac Hayes《Joy》Billboard 名次、《Chocolate Chip》金唱片（留 R&B 冠軍當地位，同 pl-049 Cameo）、J. Cole 首週冠軍。
- Jacky Terrasson《À Paris》：刪末軌一分半與美國版晚一年上架，改成「最多一首擠了七個人同台」。
- 看過照收：Hurd「被稱為第一個」→「常被視為」（舊稿泛稱，同 pl-042 Аравт）；《Joy》《洛杉磯時報》、Jackie McLean《Action》Scott Yanow、Biret《Boulez》「樂評」都保留具名不升格；Hüsker Dü 總長 19 分鐘、DeJohnette 長曲分鐘數是概念（撐不到兩分鐘的歌、對電台太長）；Macka Fat 舊稿無年份，不用卡單 year 欄補；IDLES 葛萊美提名留作地位。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0。

## pl-056（p8）

寫作 2 組 Opus 各 25；字數 147–240；unchanged 0；寫作層 flag 1。主線審稿改 17 處（`review-pl-056.json`）：
- Jimmy Smith 九張 Blue Note 卡舊稿以場次、面別、曲長堆成：《A Date With…》兩卷、《Baby Grand Vol. 2》、《At the Organ Vol. 2》四個鉤子是曲長或單曲版本，改成編制／場次概念；正文刪「八分半」「十六分鐘」「近七分鐘」等曲長、「2 月 11 至 13 日」改「連續三天」。保留「每首四到六分鐘／九到十二分鐘」這類整張篇幅概括（是這系列互相區分的形式）。
- 雜項：Coltrane《Tenor Conclave》曲長、《Dakar》前身 LP、Nilović 改名重發新增曲、Léandre／Lenoci 錄音室名（170）、Jogging House《Rendezvous》曲數總長（147，原 213；刪限量花色與曲數後只剩鉤子、是什麼、扉頁一句，照 pl-051 Dillard 先例不湊字）。
- flag：Jaheim 卡名「[Ghetto Love]」方括號是資料庫寫法，正文用《Ghetto Love》照收。
- 看過照收：Muniak「常被視為自由爵士先驅」舊稿已有；Magnetic Eyes 刪「神作」改具名 Dâm-Funk 等音樂人；James Brown《Prisoner of Love》流行榜前二十是地位。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0。

## pl-057（p8）

寫作 2 組 Opus 各 25；字數 156–240；unchanged 0；flag 0。主線審稿改 8 處（`review-pl-057.json`）：
- KAYTRANADA《TIMELESS》：鉤子是客座名單（同 pl-010 Charles Lloyd 先例），與末句聲音描述對調（175）。
- 雜項：Fahey 同名曲「長逾二十三分鐘」（留「獨占一整面」）、Julia Holter 總長、Jungle 2021 年改自營廠牌（偏離本張）、Kalpataru Tree 舊合約上架經過（156）、Kelela 最長曲分鐘數、Burrell《Generation》與鉤子重複的「輪流接話」與〈Mark I〉曲長（181）。
- 看過照收：Karriem Riggins「53 分鐘剪成 34 段、最短 14 秒」是形式（同 pl-049 Brock Berrigan）；Zorn《Pool》私壓 1000 張、Just Mustard 獎項提名當鉤子＝地位；Kendrick《Section.80》寫作層把首週銷量鉤子換成創作契機，留 2026 年白金認證作後續；Burrell《Pieces of Blue》「同期樂評說」保留具名。短稿 Ganryu Island 167、Ka 161、Zing-Zong 169 不湊字。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0。

## pl-058（p8）

寫作 2 組 Opus 各 25；字數 115–240；unchanged 0；寫作層 flag 1。主線審稿改 14 處（`review-pl-058.json`）：
- flag：Khruangbin《A LA SALA》舊稿「編制拉回純器樂」與「人聲比重降到最低」矛盾，刪前者（不上網查證）。
- 軌序／曲長／版本：Eubanks 組曲總長、Khanate 實體版上架日、KGLW 500 張手工編號（QA 盤號）、Kombi／Kyoto Jazz Sextet 兩張／KUSO GVKI／Lau Nau 的「N 軌、第一首、末軌、後三首」、Kurt Vile 曲長（167）、Lau Nau 芬蘭授權版。
- 重複：Kenny Drew Trio《Morning》、Korn《Path of Totality》正文與鉤子重複。Kool & the Gang 首張：榜位只留同名曲一條（171）。
- Klimeks《Overnites》115（原 131）：EP 舊稿本來就薄，刪曲數總長日期後照 pl-051 Dillard 先例不湊字。Kool & the Gang《Open Sesame》舊稿主體是同名單曲、沒有整張的聲音材料，照收。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0。

## pl-059（p8）

寫作 2 組 Opus 各 25；字數 141–240；unchanged 0；flag 0。主線審稿改 9 處（`review-pl-059.json`）：
- 榜位／認證：Branigan 白金（鉤子的多國冠軍留作地位）、Możdżer OLiS 名次與雙白金（176）、Linkin Park 破百萬單曲與 17 國登頂（只留 Billboard 200 冠軍，167）、Lorde 名次（161）。
- 曲長：Laura Jurd「各長 8 到 12 分鐘」、Loop Guru 鉤子「近 22 分鐘」改「長篇終曲」、less.people 總長（141，原 142：舊稿本來就薄，照 pl-051 Dillard 先例）。
- Lisa O'Neill：曲名一串沒有動詞，補「等曲，都以」；超過 240，刪出生地（218）。
- 看過照收：Lycia《Wake》只壓 50 卷、Maeror Tri 腦形紙盒是概念／私壓地位；Tabackin「A、B 面換小號手」是編制；Tabackin、Lonnie Liston Smith 舊稿無年份不補；Led Zeppelin 刪 Bonham 辭世一句壓字數。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 40 處。

## pl-060（p8）

寫作 2 組 Opus 各 25；字數 166–240；unchanged 0；寫作層 flag 3。主線審稿改 11 處（`review-pl-060.json`）：
- Megadeth《Youthanasia》：鉤子是封面畫面（封套），改用盤名雙關概念，封面移到正文當圖像說明；刪白金認證。
- 榜位：Malia & Boris Blank 瑞士榜（173）、MGMT 亞軍。曲長／總長：Grechuta 鉤子「B 面十四分半」、Mater Suspiria Vision、Halsall（178）。版本：Milton Wright 同貨號兩版（166）、Mndsgn 黑膠再版。Michael Rother「編號樂曲」改「樂曲」。
- flag：Mannheim Steamroller 舊稿「1976 年得獎之後才做 1975 年的這張」時序矛盾，寫作層刪該句，照收；Makeba 舊鉤子「從此再沒能回家」與史實不合，寫作層改寫避開，照收；Missy Elliott 兩座葛萊美的獎項歸屬可疑，不上網查證，照舊稿。
- QA「新數字」Mercan Dede、Michael Burks 是舊稿國字年份轉寫。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 26 處。

> **p8（2026-12-01）**：pl-053～060 八批上線 400 張（KV 400 鍵、回讀 400/400、前台 400/400、CURATED 0），主線審稿共改 75 處。


## pl-061（p9，2026-12-01）

寫作 2 組 Opus 各 25；字數 155–240；unchanged 0；flag 0。主線審稿改 3 處（`review-pl-061.json`）：
- 雜項刪除：Mr. Scruff《Trouser Jazz》總長與 BPI 銀唱片（鉤子已改成聲音，「六小時 vs 63 分鐘」的對照不在了，總長成了孤立雜項）、Muse《The 2nd Law》榜位壓成英國冠軍一處、Nat King Cole《Tell Me All About Yourself》全長 28 分鐘。
- 看過照收：Moby《18》留英國榜冠軍（地位）；My Morning Jacket Billboard 第 9 名是「生涯最高」的地位句；竹村延和《Scope》五軌近六十分鐘、開場二十二分鐘是長篇形式（同 pl-049 判準）；Moss《Cthonic Rites》兩首 66 分鐘同理。Netherworld 155（原 162）照收。QA「盤號」是 Nik Bärtsch 曲名 Modul 加編號誤報。
- 結果：50 張上線（50 鍵），回讀 50/50（首次 0/50，等候後一致），前台 50/50，CURATED 0，manifest 同步 32 處。

## pl-062（p9）

寫作 2 組 Opus 各 25；字數 176–239；unchanged 0；flag 0。主線審稿改 1 處（`review-pl-062.json`）：
- Oliver Nelson《Afro/American Sketches》：寫作層把「Down Beat 樂評 Richard B. Hadlock 認為」只刪人名留刊名；出處不寫進簡介，改「有樂評認為」（照 pl-041 裁定不升格）。
- 看過照收：One Direction「美國史上首支前三張皆空降冠軍的團體」是地位；Opeth《Morningrise》「六首填滿 66 分鐘」是長篇形式；of Montreal「8 軌盤式錄音機」是器材（QA 軌序誤報）；Onra《Nosthaigia》176 刪曲長後照收。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 29 處。

## pl-063（p9）

寫作 2 組 Opus 各 25；字數 168–239；unchanged 0；寫作層 flag 1。主線審稿改 3 處（`review-pl-063.json`）：
- 雜項刪除：Radare《Der Endless Dream》總長、Purrple Cat《Adventure Island》總長、Ready for the World 白金與三首 R&B 前十（留〈Oh Sheila〉三榜冠軍一處當地位；原稿 259 超長，刪後 159，不湊字）。
- flag：Phelios《Spirits of Rhea》現行稿沒有曲風定位，第二句缺「什麼樣的音樂」；本線不上網，照收 168（同舊稿長度），列入日後研究線。
- 看過照收：Parquet Courts 單一樂評改「當時有樂評形容」（不升格）；Red Garland《When There Are Grey Skies》刪 Pekar、Yanow 兩處具名評價；Random Rab 刪「代表人物」封號；Perfume 留 Oricon 冠軍（第 7 張登頂是地位，172）；Tavernier《Panpipe in Jazz》169、Pole《3》180 照收。Protomartyr「團裡那位夜店看門人」舊稿就沒寫名字，不補。
- 結果：50 張上線（50 鍵），回讀 50/50（首次 0/50，等候約三分鐘後一致），前台 50/50，CURATED 0，manifest 同步 31 處。

## pl-064（p9）

寫作 2 組 Opus 各 25；字數 130–240；unchanged 0；寫作層 flag 1。主線審稿改 5 處（`review-pl-064.json`）：
- Rob Zombie《Educated Horses》：鉤子「木吉他鋪滿整張，Rob Zombie 最偏離早期 industrial 路線」缺述語，補成「是…的一次」；補完 242 字，榜位句壓短回 236（**241／242 字那版已先寫進 KV，立刻改稿重寫**，`before` 快照仍是改前原稿）。
- Roberto Goyeneche：「Goyeneche1991」補空格後 241，Garello 兩句併一句回 232（同上，已重寫 KV）。
- Ronny Jordan《A Brighter Day》：刪「五十二秒」曲長。
- 短稿照收（不湊字，同 pl-051 Dillard 判準）：Richard Hawley《Lowedges》130（原 160，刪發行日與曲長後只剩樂器與家鄉）、Rose Kallal《Perseus》145（原 169，比喻「像墨汁」改直述、刪曲長總長）。
- flag：Ruhi Su《Yunus Emre》舊稿「死於十三世紀」與一般記載（約 1320 年）不合；寫作層改「古代詩人」不提卒年，照收（162）。
- 看過照收：Rick Margitza《Hope》留「進了當代爵士專輯榜」不寫名次；Rubén González 鉤子改成〈La lluvia〉漏水錄音的故事。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 32 處。

## pl-065（p9）

寫作 2 組 Opus 各 25；字數 167–240；unchanged 0；flag 0。主線審稿改 3 處（`review-pl-065.json`）：
- Seals & Crofts《Summer Breeze》：寫作層鉤子「曼陀林撐起的 soft rock，把二人組送上專輯榜的最高名次」拿榜位繞句，整段改成聲音鉤子＋「是兩人在專輯榜上的最高名次」，榜位只留同名曲 Hot 100 第 6 名；鼓手 Jim Gordon、Jim Keltner 取自舊稿。
- Sam Rivers《Dimensions & Extensions》：刪「編號當年就排好」（盤號殘影）。Shawn Mendes《Illuminate》：刪單曲榜位，留專輯美加登頂。
- 看過照收：Shakatak《Night Birds》英國第 4 名、Simple Minds《Once Upon a Time》英國冠軍美國第 10 名、Shawn Mendes《Handwritten》18 歲前空降冠軍都是地位句；Science Of Sleeping 173、Scott Campbell 167、Shabazz Palaces 170、Shedir 176 照收（原稿就短）。
- 結果：50 張上線（50 鍵），回讀 50/50（等候數分鐘後一致），前台 50/50，CURATED 0，manifest 同步 26 處。

## pl-066（p9）

寫作 2 組 Opus 各 25；字數 152–240；unchanged 0；flag 0。主線審稿改 3 處（`review-pl-066.json`）：
- 雜項刪除：Sinepearl 總長、Sonny Sharrock《Monkey-Pockie-Boo》開場曲 17 分鐘、Stanley Turrentine《Another Story》盤面與錄音順序相反（軌序）。
- 看過照收：Soulive「那張賣掉 6.5 萬張才換來合約」是簽約故事；Soundgarden「頭一回擠進 Billboard 200」是地位鉤子；Steeleye Span 鉤子改 Hutchings 退團理由（舊稿故事）、刪封套成本；Spock's Beard「奥本亮」照舊稿日文字形；Slave《Slave 88》166、Beresford／Bennink 152 照收（原稿 180／164）。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 34 處。

## pl-067（p9）

寫作 2 組 Opus 各 25；字數 144–240；unchanged 0；flag 0。主線審稿改 3 處（`review-pl-067.json`）：
- Steve Roach《Quiet Music 2》：版本沿革（1988 CD、2020 黑膠刪節）壓成 2011 年三 CD 合集一句（184）。Talib Kweli & Madlib《Liberation》：「12 月 31 日」改「年底」（160，原 161）。Syl Johnson：〈前多餘空格。
- 短稿照收：Submersion《Egress》144（原 170；CD-R 45 張手工印刷是私發故事，留）、Taint 157、The Caretaker 177。QA「盤號」是 Suzanne Ciani「227 張＝Buchla 227 模組」的命名由來，是概念不是盤號。
- 看過照收：Teddy Pendergrass《Truly Blessed》「11 首裡 10 首製作欄掛他名字」改「幾乎參與每首製作」（同義改寫）；Al-Salaam 鉤子「四人兼唱」改「四道嗓音」（Parker 是專職人聲，修正舊稿內部不一致）；Decemberists、Black Keys、Bluetones 冠軍是地位。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 24 處。

## pl-068（p9）

寫作 2 組 Opus 各 25；字數 172–240；unchanged 0；flag 0。主線審稿改 5 處（`review-pl-068.json`）：
- The Three Sounds《Soul Symphony》：刪爵士榜第 15 名。A 面一首 26 分鐘的鉤子是組曲形式（同 pl-049 判準），照收。
- THE SQUARE 三張（《Midnight Lover》《Stars and the Moon》《Yes, No.》）：舊稿日文人名前後夾著空格（「鍵盤手 宮城純子」「伊東たけし 從」），中日文之間不該留空，全數拿掉。
- 看過照收：Three Sounds《Bottoms Up!》鉤子改成 Blue Note 整版廣告與 Silver、Blakey、Rollins 同頁（地位）；Temptations《Masterpiece》單曲 Hot 100 第 7 名、R&B 冠軍是地位；Observatory「化成流動而神祕的怪獸」是樂團自述（以「他們說」引出），保留；Hare and the Moon 172 照收。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 30 處。

> **p9（2026-12-01）**：pl-061～068 八批上線 400 張（KV 400 鍵、回讀 400/400、前台 400/400、CURATED 0），主線審稿共改 26 處。新增注意：舊稿日文人名前後夾空格（THE SQUARE 系列）要拿掉；補空格或補述語後要重量字數，超過 240 再壓（pl-064 兩張先寫進 KV 才發現，已重寫）。

## pl-069（p10）

寫作 2 組 Opus 各 25；字數 158–240；unchanged 0；flag 0。主線審稿改 9 處（`review-pl-069.json`）：
- 榜位：The xx《I See You》刪美國 Billboard 第 2（英國冠軍留作地位）；Thompson Twins《Into the Gap》刪美國第 10（鉤子的三首前五與英國三週冠軍是地位，照收）。
- Thomas Dutronc《Frenchy》：「六首以英文曲名搭配括號法文原題」是曲名體例雜項，刪（170）。
- TOKYO No.1 SOUL SET《Triple Barrel》：舊稿日文名詞後多餘空格四處清掉。
- Tom Rainey《Camino Cielo Echo》：寫作層加的「三種寫法輪流出現」舊稿沒有，刪。Tommy Flanagan《Ballads & Blues》：「同一天兩人還以不同編制」——舊稿沒說是兩人，拿掉「兩人」。
- 看過照收：Spassov《The Long Road》A 面兩種伴奏是概念；Todd Seelye 盤名只寫《Sheer Pluck》（全名過長）；Tinariwen《Imidiwan》、Tom Jones 舊稿無年份不補；Thomas Köner 174、Brinkmann 158、Tribes of Neurot《Grace》173 不湊字。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 29 處。

## pl-070（p10）

寫作 2 組 Opus 各 25；字數 161–240；unchanged 0；寫作層 flag 5。主線審稿改 7 處（`review-pl-070.json`）：
- flag：Viagra Boys《viagr aboys》舊鉤子「字母被拆開重排」不準（字母順序沒變，只挪了空格），改「團名的空格挪了一個位置」。Washed Out《Mister Mellow》鉤子「十首」與舊稿「12 軌」對不上，拿掉數字。Venetian Snares《My Love Is a Bulldozer》「第二十張」與《My So-Called Life》「第十八張」之間沒有第十九張，寫作層刪序數，照收。William Bell《Wow...》《Relating》舊稿無年份，不補。
- 雜項：Radio Myanmar 刪最短 5 秒台呼；Violent Onsen Geisha 刪 15 分鐘曲長；Wham!《Fantastic》刪三白金與美國第 83 名（英國冠軍留在鉤子）。
- Veryan《One Universal Breath》：第二句語法斷裂，重組。Welle: Erdball：末句 SID 音源與鉤子重複，只留人聲編制。
- 看過照收：Waxahatchee「8 軌機」是器材（QA 誤報）；Tycho《Awake》166、Don Juan 161、Isoviha 179、Voice Crack 172 不湊字。
- 結果：50 張上線（50 鍵），回讀 50/50，前台 50/50，CURATED 0，manifest 同步 22 處。

## pl-071（p10）

寫作 2 組 Opus 各 15；字數 164–240；unchanged 0；flag 0。主線審稿改 3 處（`review-pl-071.json`）：
- 前田憲男《Wind-Breakers》：第二句把唱片寫成樂團，改「同名大編制團的唱片」；日文人名前後多餘空格清掉。Yung Lean《Psykos》：「從第一軌到最後一軌」改「從頭到尾」。
- 看過照收：Menuhin & Shankar《West Meets East, Volume 2》QA「新數字」1968／1967／12 是舊稿國字轉寫；Yazz Ahmed「十年後」改「十多年後」（2014→2025）照收；Yo La Tengo《Fade》保留「美國專輯榜最高的一張」（地位，刪名次）；Wynton Marsalis 葛萊美保留、單一樂評一句刪。
- 結果：30 張上線（30 鍵），回讀 30/30，前台 30/30，CURATED 0，manifest 同步 18 處。

> **p10（2026-12-01）**：pl-069～071 三批上線 130 張（KV 130 鍵、回讀 130/130、前台 130/130、CURATED 0），主線審稿共改 19 處。

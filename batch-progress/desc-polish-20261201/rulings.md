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

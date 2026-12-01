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

# desc-rewrite-20261201 裁定與主線審稿紀錄

## 建線（2026-12-01，s1）

- 範圍：`retriage.json` severe＋rewrite 且經典度 ≥4 → 5576 張（severe 21、rewrite 5555），全數仍在 seed、無 tier，無排除。186 批，中日韓台 575 張排前。
- 不重新產 triage；卡單的 currentDesc 改取 KV desc2 即時值（rw-001／rw-002 與 11-18 快照逐字相同）。
- 派工詞：研究層強調「舊簡介不是全錯，可沿用但要查出處；重點補這張專輯是什麼與聲音，sound 至少 3 條具體」，加 Discogs API notes 用法；寫作層允許沿用舊稿好句（facts 有出處者），加原聲帶節。
- QA 工具 `rw.mjs qa` 對每批都跑鉤子檢查（severe 線只在補鉤子批跑），盤號另抓「品番」。

## rw-001（30 張，中日韓台：2814、Britten、Beyond 4、FRICTION、江文也、鄭京和、LMF、內田光子、RCサクセション 2、RHYMESTER 2、Verbal Jint、Furtwängler、Lutosławski、馬友友 2、俞麗拿、キングギドラ 2、ザ・スターリン、中村一義、久石譲 5）— s1

- 研究：3 支 Sonnet，WebSearch 15＋15＋15＝45 次；none 只有 RHYMESTER《リスペクト》sound。Gramophone、AllMusic、Naxos 403。
- **主線補查**（WebSearch 4 次＋WebFetch／維基 raw，facts 標【主線補查】）：中村一義《金字塔》（Real Sound 黑田隆憲樂曲分析：Rickenbacker／Höfner／Ludwig、貝斯避根音、卡農進行變形；KORG：宅錄先驅）→ sound 升 ok；ハウル（英文維基 Music of Howl's Moving Castle：新日本愛樂、首次用主導動機、「國際感」、捷克愛樂意象專輯、洛杉磯影評人協會獎；日文維基：墨田 Triphony、Kejmar 小號）→ story／sound 升 ok；トトロ（日文維基：公車站場景高畑建議極簡音樂、灰塵精靈取樣俾格米人聲音）；Beyond《命運派對》、LMF（中文維基）；RHYMESTER《リスペクト》搜尋與日文維基只有曲目與發行資料，**薄寫上線**（無聲音段）。
- 事實裁定：Furtwängler 只寫「1943 年 6 月」（27–30 日哪一場無據）；俞麗拿 1993 錄音陣容查不到，以作品與她首演獨奏為主；江文也卡上錄音版本不明，以作品為主、不寫原住民素材（來源互斥）；Britten 這版是立體聲（舊稿「單聲道」錯）；RC 成員「小林和生」（舊稿誤「林小和生」）；馬友友巴赫不寫錄於紐約、「第一座葛萊美」；キングギドラ不寫 1996 年 4 月停止（多源 1997）；STOP JAP タム是吉他；Verbal Jint 不寫廠牌與發行日；鄭京和不寫頂替、送譜軼事。

### 主線審稿（2026-12-01，逐張 30 張，改 9 處，改動檔 `review-rw-001.json`）

| key | 改動 | 依據 |
|---|---|---|
| Furtwängler 貝五 | 「比他戰前的錄音更寬廣」→「比他 1939 年的錄音更長、更寬廣」 | 研究稿 Mundo Clásico 比較的是 1939 年版 |
| 馬友友《Soul of the Tango》 | 「疊上他 1987 年錄音裡的班多鈕」→「疊上 Piazzolla 1987 年錄音裡的班多鈕」；刪「為了帶出粗獷的質地，」壓回 238 字 | 指代不明；Gramophone 原述 |
| 俞麗拿《梁祝》 | 鉤子「本身就是寫這首曲子的學生之一」→「本身就是催生這首曲子的學生小組成員」 | 作曲是何占豪、陳鋼；她是「小提琴民族化實驗小組」成員 |
| 2814 | 「整張不用取樣」→「音樂本身不靠取樣」 | 與後句「開場取用《2046》對白」矛盾 |
| Beyond《猶豫》 | 刪〈不再猶豫〉合成器、吉他獨奏的描述，改「偏向主流」 | 只有搜尋摘要轉述的個人評論，原頁 403 |
| FRICTION、RC《シングル・マン》 | 假名與漢字間多餘空格刪除（3 處） | 格式 |

其餘逐張四問無改：鉤子都取自故事／概念／聲音／地位（虛構東亞都會、漁夫沉船、剪髮換西裝、寫曼德拉、非洲構想、移居日本＋喜多郎、紐約 no wave、柏林奧運、Franck 結婚賀禮、大雜燴同台、分批錄完全集、私下錄成被擋、拒絕錄音室加工、〈B-BOYイズム〉走紅、為什麼是嘻哈、混音盤變史詩、最刺激的貝五、民歌重配對位、首錄即葛萊美、與班多鈕合奏、首演獨奏、教科書、點名時事、拒絕消音重錄、升學金改錄音室、民族樂器取樣、高畑三條件、公車站不放音樂、圓舞曲首尾、音樂半途斷掉）。30 張前四字互異。QA 殘留：古典 4 張（鄭京和、內田、Furtwängler、馬友友巴赫）全文無《》——盤名是曲目名，照實不硬加；2814「盤號」是 Dream Catalogue 的 catalog 字樣誤判。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-001.json`；30 張 60 鍵（全為 CJK 卡，desc2＋desc4）`wrangler@4 kv bulk put --remote` Success；回讀頭兩次 0/60（傳播延遲約 1–2 分鐘），之後 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 15 處（11 檔）。

## rw-002（30 張，中日韓台：久石譲 5、五月天 2、佐藤允彦トリオ 2、佐野元春 3、光田康典 2、吉村弘、大貫妙子 2、宮間利之とニューハード 2、寺尾聰、山下達郎 2、山本剛トリオ 2、岡部啓一、張學友 2、張懸 2、朴樹）— s1

- 研究：3 支 Sonnet，WebSearch 14＋13＋14＝41 次；none 0。AllMusic、HMV、Tower、Prog Archives、jazzmusicarchives、關鍵評論網、PTT、天下雜誌 403。
- **主線補查**（WebSearch 3 次＋維基 raw）：光田康典《Chrono Cross》（英文維基 Music of Chrono Cross：兩個世界明暗相反、《Radical Dreamers》主題移入、山崎良轉 PS 音源、PlayStation Awards 金賞）→ sound 升 ok；五月天《愛情萬歲》（中文維基：日本錄音、35 萬張、第 12 屆金曲最佳樂團、〈憨人〉香港首支上榜台語歌）；《人生海海》《吻別》《神的遊戲》搜尋無專輯層級聲音資料，**薄寫上線**。
- 事實裁定：《Chrono Cross》台灣名《超時空之輪》（writer-base 原聲帶節）；五月天兵役只寫「面臨兵役」（中英維基互斥）；《Mignonne》製作人小倉エージ、牧村憲一 director（舊稿寫反）；《Canto of Aries》不寫富樫打鼓（1970 意外後癱瘓）；《Yamataifu》不寫魏志倭人伝；《Reflections》不寫發行日與銷量數字；《Misty》不寫俱樂部老闆改企劃、Swing Journal 獎項歸屬不明兩張都不寫；《Ride on Time》《Go Ahead!》不寫 Oricon 名次；ナウシカ不寫王蟲童聲；魔女不寫〈中央フリーウェイ〉、40 萬張；《SOMEDAY》不寫 RS Japan 第 11 名；《ナポレオンフィッシュ》不寫樂手人名；張懸兩張不寫製作人；朴樹〈白樺林〉翻唱與錄音名單不寫。

### 主線審稿（2026-12-01，逐張 30 張，改 4 處，改動檔 `review-rw-002.json`）

| key | 改動 | 依據 |
|---|---|---|
| 五月天《愛情萬歲》 | 「第一首登上香港 903 榜的台語歌」→「第一首登上香港電子傳媒排行榜的台語歌」 | 中文維基：903 專業推介，香港四大電子傳媒第一首上榜台語歌 |
| 山本剛トリオ《Midnight Sugar》 | 第二句原為 Steinway 軼事，移到人員句之後，第二句改為唱片是什麼 | general-desc-base 第三節骨架 |
| 張懸《神的遊戲》 | 鉤子「遊戲是我們」→「玩遊戲的是人」 | 鉤子禁你我 |

其餘逐張四問無改，研究稿逐條對過：波妞主題擱兩三個月、紅豬暫貼〈Madness〉、風之谷細野換人、風起西伯利亞鐵路與巴拉萊卡、魔女北歐街道地中海空氣、暫別巡迴、日本錄音、Berklee 歸國、富樫打擊樂的宇宙聲響、背水一戰、I 變 We、反泡沫、兩個平行世界、41 人保加利亞合唱、光暖氣空氣、事務所解散、宣傳沒賣、邪馬台國、星座詩第二作、邊拍西部警察邊錄、廣告曲有預算、可能最後一張、live house 駐場、只彈過 Yamaha、無意義語言、粵語舊曲改國語、試音碟、緣份是神、十三歲離家、蹭王菲的棚。30 張前四字互異。QA 0 問題（〈4:00A.M.〉是曲名，非曲長）。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-002.json`；30 張 60 鍵（全為 CJK 卡）`wrangler@4 kv bulk put --remote` Success；回讀前三次 0/60（傳播延遲），之後 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 20 處。
- 本工作階段 WebSearch 合計約 95 次（研究層 rw-001 45、rw-002 41，主線 9）。

## rw-005（30 張，中日韓台：Copland 自指、Ado、伊福部昭、Khachaturian 自指、ASIAN KUNG-FU GENERATION、betcover!!、BUDDHA BRAND、郭芝苑、周文中、呂泉生、cicada、Deepflow、Double X、杜韻、傅聰、Géza Anda、hello nico、許常惠、黃秉冀、Stravinsky 自指、INU、Leo王、LU1、Mariah、MC HotDog 2、葛仲珊、鄭明勳 2、胡乃元）— s3

- 研究：3 支 Sonnet，WebSearch 15＋15＋14＝44 次；none：BUDDHA BRAND sound、呂泉生 sound、許常惠 sound、LU1 sound。Gramophone、KKBOX、AllMusic、Tower 403。
- **主線補查**（WebSearch 12 次＋商品頁／Bandcamp／維基 raw，facts 標【主線補查】）：
  - LU1《男孩》：Bandcamp 官方文案（14？×白天不亮、cool jazz＋Bossa Nova、五年四城）、左邊頻道樂評 → 三塊升 ok。
  - Leo王：Apple Music 編輯介紹（爵士、Funk、配器、生活小事各曲）→ sound 升 ok。
  - hello nico：Bitetone 專訪（合成器＋電子鼓＋電吉他偏冷、人聲與真鼓帶溫度；台北異化）→ story／sound 升 ok。
  - Double X：天人之際部落格（任將達製作、翻唱 Ramones／Talking Heads、〈阿伯的蚵仔麵線和肉圓〉是不知在錄的試唱）→ sound 仍 thin。
  - BUDDHA BRAND《黒船》：90s-hiphop 盤評（收紐約 1992 年舊曲、freestyle 在〈Broken Language〉beat 上、粗糙消音聲）→ sound thin。
  - 郭芝苑《樂典06》：PAR 商品頁（2011 兩廳院、NSO、簡文彬／洪毅全、許惠品；《回憶》四樂章等、徐頌仁兩首）→ 三塊升 ok。
  - 呂泉生：中文維基新格條目＋Apple Music（榮星兒童合唱團、曲目數首）→ 仍薄。
  - 許常惠《鄉愁三調》：中研院典藏（1961 樂譜出版）；聲音仍查不到 → **薄寫上線**（作品、編制、三樂章、留法、首演、演出者）。
  - 葛仲珊：世界日報（回歸饒舌本色）；Marie Claire 專訪講的是第二張，不用。
- 事實裁定：BUDDHA BRAND《黒船》是 1996 年 12 月的單曲／EP 形式作品，稱「唱片」不稱專輯，不寫「借培里黑船」；郭芝苑卡單 year 1973 不是 CD 年（2011），不寫；伊福部昭照卡名與 1989 年 4 月小松一彥／東響現場寫「第 1 番」（法國目錄單數標題、舊稿同；聲音描述取自同曲別版評論，只描述作品）；Géza Anda 不寫 27 首、全集 1961–1969；Stravinsky 不寫「組曲」；黃秉冀不寫年份（韓文維基 1974 與卡單 1978 互斥）；傅聰不寫「細膩內斂」（Classics Today 相反）；杜韻錄音 2017；周文中不寫 Yale、Varèse；呂泉生不寫〈杯底不可飼金魚〉（作詞爭議）；Mariah 寫「亞美尼亞語與日語交替」；胡乃元不寫 1985 大賽與十年後才錄音。Double X 卡單 genres 標 hiphop／electronic 與實際（龐克）不符——seed 的事，本線不動，列給店主參考。

### 主線審稿（2026-12-01，逐張 30 張，改 4 處，改動檔 `review-rw-005.json`）

| key | 改動 | 依據 |
|---|---|---|
| LU1《男孩》 | 刪「〈男孩〉這個題目拆成好幾段變奏反覆出現」 | 曲名體例屬雜項 |
| 葛仲珊《皇后區的皇后》 | 「由前兩張的 beatmaker 剃刀蔣操刀」→「交給前兩張的 beatmaker」 | 人名只來自 KKBOX 轉述，主線搜尋摘要未見，保守不點名 |
| Ado《狂言》 | 鉤子「有了新版本」→「換了新的形式」；「ボカロP」→「ボカロ P」 | QA 誤判版本雜項；fix-spacing |

其餘逐張四問無改，研究稿逐條對過：作曲家自指、ボカロP 與歌謡曲分工、怪獸配樂改管絃樂、作曲家來西方指揮、第二張要是名盤、同場錄十天、紐約舊曲＋新錄、失聲的一代、書法是哲學基礎、從兒童唱歌開始、兩百六十座高山、楊花大橋、不知在錄的試唱、天使翅膀寓言、最佳馬厝卡獎、彈奏兼指揮、人像齒輪、留法取名三樂章、沈香煙氣、雙調性和弦、史上最好龐克但發片三月解散、找貓寫出台語歌、五年四城、亞美尼亞語與日語、叫大家重新注意饒舌、光華商場盜版、回歸饒舌本色、Messiaen 在場、《真理報》、Bruch 第二號。30 張前四字互異。QA 殘留：傅聰、Anda 全文無《》（盤名是曲目名，照 rw-001 前例）。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-005.json`；30 張 60 鍵（desc2＋desc4）`wrangler@4 kv bulk put --remote` Success；回讀第一次 0/60（傳播延遲），之後 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 11 處。

## rw-006（30 張，中日韓台：OGRE YOU ASSHOLE、Pizzicato Five、S.E.N.S.、Tablo、杉本拓、THE BACK HORN、近藤等則／DJ Krush、蕭泰然、陳銀淑、中国火Ⅰ、Vast & Hazy、馬友友＆Silkroad、林尹燦、李雲迪、あがた森魚 2、かぐや姫 2、きのこ帝国、こだま和文、たま、アリス、オフコース 2、カルメン・マキ&OZ、コスモス・ファクトリー、ゴダイゴ、サザン、ザ・ピーナッツ、ジョージ大塚クインテット）— s3

- 研究：3 支 Sonnet，WebSearch 14＋15＋15＝44 次；none：THE BACK HORN sound、中国火Ⅰ sound。Tower、Progarchives、AllMusic、Roomie 403。
- **主線補查**（WebSearch 6 次＋商品頁／Apple／維基 raw，facts 標【主線補查】）：
  - 蕭泰然：PAR《樂典05》商品頁（張巧縈、國家交響樂團、林望傑／簡文彬，鋼協為現場錄音；引用〈心酸酸〉、浪漫語法）→ what／sound 升 ok。
  - THE BACK HORN：Apple Music 編輯介紹（grunge／另類搖滾、山田代彈貝斯、生命主題、〈夕焼けマーチ〉大人數合奏）→ story／sound 升 ok。
  - 中国火Ⅰ：中文維基（魔岩、賈敏恕製作、第一批作品）＋虎嗅（張楚〈姐姐〉）→ story 升 ok；聲音仍無專文，**只寫陣容不形容音色**；「兩千萬張」無引註不寫。
  - あがた森魚《日本少年》：Sound Finder 商品頁（細野製作、參與名單）。
  - かぐや姫《三階建の詩》：名盤部落格（原聲樂器、拉丁打擊與小提琴、石川鷹彦三指與滑音）→ sound 升 ok。
  - ジョージ大塚《Sea Breeze》：Le Très Jazz Club Bandcamp（電鋼琴是市川秀男，不是舊稿的大徳俊幸；jazz-funk 長曲、〈Fool on the Hill〉）。
- 事實裁定：蕭泰然不寫黑名單年數、大動脈瘤、錄音年；〈22才の別れ〉編曲者來源互斥（部落格寫瀬尾一三、研究稿說是 1984 單曲版）不寫；ピーナッツ精選查不到本盤曲目，不寫「本盤收了 X」；コスモス・ファクトリー不寫 Moog、中平卓馬封面；Le Très Jazz Club 國別（Paris／英國）與再發年互斥，不寫；李雲迪不寫確切發行日；OGRE 不寫出戸自彈貝斯鼓；杉本拓不寫「三天」。

### 主線審稿（2026-12-01，逐張 30 張，改 11 處，改動檔 `review-rw-006.json`）

| key | 改動 | 依據 |
|---|---|---|
| S.E.N.S.《悲情城市》 | 刪「有三個版本」「最後一首」 | 版本、軌序雜項 |
| あがた森魚《噫無情》 | 刪「中段」；鉤子「曲名一路排過…」→「從蒲田、上海到下雨的電影院，…把昭和的電影與老歌謠寫成一張唱片」 | 軌序；鉤子以曲名體例起頭（QA 標雜項） |
| OGRE YOU ASSHOLE《100年後》 | 刪「也是在大廠牌的第三張」 | 廠牌張數雜項 |
| あがた森魚《日本少年》 | 刪「在民謠搖滾與流暢的 AOR 之間移動，串起各種風格的是他的歌聲」 | Soundohm 原文講的是他早期作品整體 |
| こだま和文《クワイエット・レゲエ》 | 「請 Perry 唱了兩首」→「找來 Perry 在兩首裡獻聲」；刪〈 前空格 | 措辭超出 facts；格式 |
| たま《さんだる》 | 「重錄了《しおしお》的 5 首」→「部分曲子重錄自《しおしお》」 | 曲數雜項 |
| アリス《ALICE VII》 | 刪結尾「Oricon 週榜連續三週第一」 | 鉤子已用榜位，重複雜項 |
| ジョージ大塚《Sea Breeze》 | 「2020 年代英國 Le Très Jazz Club」→「後來由 Le Très Jazz Club」 | 國別、年份來源互斥 |

其餘逐張四問無改：靜與反覆、像雜誌一樣發片、侯孝賢找新團配樂、熱疹退燒、從噪音轉內省、生命主題、前衛小號遇器樂嘻哈、改最多的一首、四條弦、魔岩第一批、黑暗裡找光、家在哪裡、較短華彩、觸鍵乾淨少踏瓣、三位大咖在名單上、〈神田川〉點播、伊勢一晚寫歌、不是 shoegaze、Perry 獻聲、選秀奪冠帶原聲樂器、第一首冠軍單曲、五人自己來、找 Boz Scaggs 的工程師、錄到一半全員退團、四段組曲、全英文電視劇歌、父親引揚、姊妹和聲分工、第一次五重奏。30 張前四字互異。QA 殘留：《中国火Ⅰ》、きのこ帝国、天国、〈来いなジャマイカ〉為原文標題（簡體誤判）；林尹燦、李雲迪無《》（盤名是曲目名）。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-006.json`；30 張 60 鍵（desc2＋desc4）`wrangler@4 kv bulk put --remote` Success；回讀 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 25 處。
- 本工作階段（s3）WebSearch 合計約 104 次（研究層 rw-005 44、rw-006 44，主線 16）。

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

## rw-003（30 張，中日韓台：松田聖子 5、林憶蓮 3、椎名林檎、沈文程、潘越雲、王傑、王菲 3、矢沢永吉 2、福居良 2、竹内まりや 4、紀曉君、羅大佑 2、胡德夫、荒井由実 3）— s2（claude/desc-rewrite-r2）

- 研究：3 支 Sonnet，WebSearch 5＋12＋14＝31 次；none 0。Pitchfork、thenewslens、Overblown、Michigan Daily 抓不到。
- **主線補查**（WebSearch 8 次，facts 標【主線補查】）：椎名林檎《勝訴ストリップ》（CDJournal：與前作配色全換、龜田誠治編曲讓人聲突出；樂評：龜田貝斯存在感、歪斜噪音吉他、打入程式）→ sound 升 ok；王菲《唱遊》（中文維基：周廣斌編多數曲、張亞東只編〈醒不來〉；豆瓣：〈感情生活〉電子音效開場、〈臉〉美聲唱法）→ sound 升 ok；紀曉君（魔岩頁：製作鄭捷任、〈神話〉編曲、〈故鄉普悠瑪〉民謠吉他）；胡德夫《匆匆》（豆瓣、百度：淡江中學小教堂錄、鋼琴伴奏）；松田聖子《SUPREME》《Squall》、林憶蓮《都市觸覺 Part I》、羅大佑《未來的主人翁》搜尋無專輯層級聲音描述，**聲音段薄寫上線**（只寫編制、樂手、風格範圍）。
- 事實裁定：《Pineapple》是第五張（舊稿「第六張」錯）；沈文程「上百萬捲」不寫；《I LOVE YOU,OK》製作／編曲歸屬日文維基兩頁互斥，不寫；紀曉君〈美麗的稻穗〉是陸森寶作品、父親族別來源衝突不寫；胡德夫不寫「斷兩根弦」與製作人；《愛人同志》不寫成為《棋王》而寫；《未來的主人翁》「百張第 9 名」書名有疑不寫；荒井由実維基標出典不足的軼事（封面、吉他來歷）不用；王菲《浮躁》兩張卡（`王菲|浮躁`、`王菲 faye wong|浮躁`）同一張專輯，分別從自己作曲／無常概念、與張亞東和 Cocteau Twins 的合作切入。

### 主線審稿（2026-12-01，逐張 30 張，改 6 處，改動檔 `review-rw-003.json`）

| key | 改動 | 依據 |
|---|---|---|
| 林憶蓮《逃離鋼筋森林》 | 鉤子「七位編曲分頭替林憶蓮做歌……由此拼成」→「許願替林憶蓮設計的形象，是一個有品味、感性又低調的都市女性。」；編曲人數「等七人」移回正文 | 原鉤子是 credit 雜項，「拼成」是修辭；改概念鉤子 |
| 沈文程《心事誰人知》 | 「專輯在上媒體宣傳之前就在夜市熱賣」→「專輯靠夜市與店家播放走紅」 | 研究稿無「上媒體之前」 |
| 松田聖子《SUPREME》 | 第二句補《SUPREME》；刪「並主導整張主題」壓回 238 字 | 全文無《》 |
| 松田聖子《Pineapple》 | 第二句「這是」→「《Pineapple》是」 | 全文無《》 |

其餘逐張四問無改，研究稿逐條對過：大瀧當場寫歌、據說倒水收音、沒單曲卻最暢銷、單一作曲家、唱不出土地的氣氛、香港歌手打進台灣、都會職業女性概念、曲序打掉重排、禁歌後改寫台語、小提琴獨奏開頭、託人轉歌給李壽全、三首無詞歌、五種唱法、非張亞東不可、巡演中發片、Carol 解散 20 天後、美國無人注意後翻紅、自寫曲從一首變三首、山下改主意、洛杉磯與日本分頭錄、五年單曲收攏、自我翻唱、恨流行轉魔岩、避審查加副標、首次用 MIDI、小教堂錄音、Procol Harum 衝擊、山下編合聲、細野對調拍子。30 張前四字互異。QA 殘留：《Pineapple》「来生たかお」、《ユートピア》〈天国のキッス〉是日文原文，照實不改。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-003.json`；30 張 60 鍵（全為 CJK 卡，desc2＋desc4）`wrangler@4 kv bulk put --remote` Success；回讀 **60/60 一致**；`front-check` 頭一次 0/30（Worker 快取），數分鐘後 **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 23 處。

## rw-004（30 張，中日韓台：蔡琴 2、藤圭子、許冠傑 5、謝銘祐、趙傳、近藤浩治 3、鈴木勲、陳奕迅 4、陳淑樺、陳達、高柳昌行、시나위、언니네 이발관、이상은、조용필 2、1976 3、9m88）— s2（claude/desc-rewrite-r2）

- 研究：3 支 Sonnet，WebSearch 12＋15＋13＝40 次；none：蔡琴兩張 sound。Iwata Asks、Zelda Dungeon、NME、Pitchfork、新頭殼、thenewslens、PTT 403／封鎖。
- **主線補查**（WebSearch 11 次，facts 標【主線補查】）：1976《不合時宜》（樂評：大舉電氣化、合成器與俐落電子節拍、配唱製作陣容）、《耳機裡的新浪潮》（KKBOX、Apple Music、豆瓣：北京錄音、Britpop＋新浪潮、三人分工）→ story／sound 升 ok；9m88《平庸之上》（Blow、Marie Claire、BIOS：統籌製作、beat 加真樂器、三地樂手、scat）→ sound 升 ok；鈴木勲《Blow Up》（錄音、〈Aqua Marine〉刮擦大提琴、Swing Journal 大賞）→ sound 升 ok；陳達（聯合、誠品：1967 採集、1971 北上錄音、月琴自彈自唱）；蔡琴《此情可待》（中文維基、放言：陳志遠編曲彈鋼琴鍵盤吉他、〈蝶衣〉口琴）；이상은（京鄉：民謠、氛圍、藝術流行）。**薄寫上線**：《蔡琴老歌》（聲音 none，151 字，只講它是什麼）、1976《方向感》、許冠傑 5 張（只寫他一貫的編制與唱法）、언니네 이발관、시나위。
- 事實裁定：近藤三張台灣通行名《薩爾達傳說 時之笛》《超級瑪利歐64》《薩爾達傳說 穆修拉的假面》；不寫「時之門」、〈無限階段〉秒數；《U87》不寫 903 冠軍；陳奕迅不寫「搖滾」類型；趙傳不寫製作人（兩說）；謝銘祐年份照卡單 2012（鏡報 2013）；藤圭子不寫連續第一週數；陳達不寫再版年份與金鼎獎屆次；高柳昌行不寫內田修、Sony 錄音機、每週五午後，只寫 1963 錄音（研究層指發行年應為 1972，卡單 year 1971 未改，記此待查）；조용필 10집不寫作詞者與奧運轉播；언니네 이발관 不寫「謊稱有團」、百大以第 34 名為準；陳淑樺不寫「整張不用和聲」。

### 主線審稿（2026-12-01，逐張 30 張，改 4 處，改動檔 `review-rw-004.json`）

| key | 改動 | 依據 |
|---|---|---|
| 蔡琴《蔡琴老歌》 | 原稿列出全部十首曲名 → 改舉六首帶出「整張只唱上一代國語老歌」 | 曲目表雜項 |
| 藤圭子《女のブルース》 | 刪「猪俣要求石坂把四行詩的上半四行寫成同一句」 | 歌詞結構雜項 |
| 1976《不合時宜》 | 「離開水晶唱片、與主流廠牌合作後」→「樂團與主流廠牌合作」 | 研究稿無「離開水晶」 |
| 陳淑樺《跟你說 聽你說》 | 刪「結尾的〈快樂女郎〉是純演奏曲」 | 軌序雜項，且只有舊稿說法 |

其餘逐張四問無改，研究稿逐條對過：摘眼鏡轉型、怨歌、粵語原創起點、結他加鼓與粵曲腔、街知巷聞、六首 Elvis、首屆十大金曲、回鄉寫台南、回收桶撿回歌詞、五個音十二段旋律、走進 3D、月亮三天墜落、放下貝斯拉大提琴、合約卡住隔年回來、一碟多種唱腔、首次參與製作、粵語改國語重編、首張破百萬、自學月琴、第一首完整自由即興、重金屬首次成唱片、吉他流行、失傳古詩、浪聲汽笛、領先十年、大舉電氣化、合成器手加入、北京錄音、救火同名曲。30 張前四字互異。QA 0 問題；fix-spacing 對《超級瑪利歐64》括號內日文原名「スーパーマリオ64」提示補空格，原文標題照實不改。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-004.json`；30 張 60 鍵（全為 CJK 卡）`wrangler@4 kv bulk put --remote` Success；回讀頭兩次 0/60（傳播延遲），之後 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 25 處。
- 本工作階段 WebSearch 合計約 90 次（研究層 rw-003 31、rw-004 40，主線 19）。
## rw-007（30 張，中日韓台：ジョージ大塚トリオ、ジョージ川口とビッグ4、スピッツ、ゼロ戦、チューリップ、ネーネーズ 2、ピンク・レディー、三上寛、三浦大知、下村陽子 3、中島みゆき 3、中森明菜 2、久保田利伸 3、亂彈阿翔、五つの赤い風船、五月天、五木ひろし、井上陽水 2、亜蘭知子、人間椅子、仙杜拉）— s4（claude/desc-rewrite-r4）

- 研究：3 支 Sonnet，WebSearch 15＋8＋12＝35 次；none 2（ジョージ大塚《Page 1》sound、亂彈阿翔 sound）。Tower／HMV／Joshin／Natalie 403。
- **主線補查**（WebSearch 7 次＋curl 商品頁／部落格，facts 標【主線補查】）：ジョージ大塚《Page 1》（日本コロムビア再發頁：1967-10-14 テイチク錄音室請觀眾現場錄、原版 1968 LP、曲目取材）→ what／story 升 ok、sound 升 thin；ネーネーズ《コザ dabasa》（パライソレコード：流行／雷鬼／非洲／嘻哈節奏、Cooder／Lindley 低調滑音、Keltner；dabasa 語意）→ sound 升 ok；三上寛（2024 再發商品介紹經搜尋摘要：一把木吉他自彈自唱、怒吼與耳語、怨歌フォーク）；久保田《Such A Funky Thang!》（部落格逐曲：Synclavier 程式編排、重型吉他、貝斯線、薩克斯風）→ sound 升 ok；亂彈阿翔（好青年的音樂清單轉載官方文案：十年影視主題曲出處、盤名由來）→ story 升 ok。ジョージ川口《The Original Big Four》、ネーネーズ《YUNTA》、チューリップ《TAKE OFF》、五木ひろし《全曲集》、五月天 sound 搜尋無專輯層級資料，**薄寫上線**。
- 事實裁定：《Page 1》只寫 1967 年錄音（原版發行 1967／1968 兩說）；Takt 不寫テイチク系；三上寛是第 3 回全日本フォークジャンボリー（舊稿「民謠嘉年華」錯，本稿未寫）；ピンク・レディー不寫「1978 年間冠軍」「連續百萬」；チューリップ不寫洛杉磯 Sunset 錄音、Wings；《予感》Gary Olazabal 是錄音師、編曲是中島本人；《LA・LA・LA》不寫認證與在榜週數；《Shake It Paradise》不寫 Oricon 名次（日英維基互斥）；《二色の独楽》不寫銷量；亂彈阿翔不寫發行日（2011-11-25 首賣／2012-02-03 通路兩說）；仙杜拉不寫「不諳中文」「首張粵語專輯」，聲音只寫主題曲；五木《全曲集》照 2015 年版（2014-11-26 發行）。

### 主線審稿（2026-12-01，逐張 30 張，改 4 處＋壓字數 5 處，改動檔 `review-rw-007.json`）

| key | 改動 | 依據 |
|---|---|---|
| 中島みゆき《生きていてもいいですか》 | 鉤子「中島みゆき自己形容這張是「真っ暗けの極致」。」→「「真っ暗けの極致」，中島みゆき這樣形容這張唱片。」；刪「收的多是〈うらみ・ます〉〈エレーン〉這類暗色的歌」改「暗色的歌佔了多數」 | 與《予感》前四字撞；壓回 240 |
| 中森明菜《D404ME》 | 「倉庫的編號」→「倉庫的代號」 | 盤號檢查誤判，改用概念用語 |
| ピンク・レディー《ベスト・ヒット・アルバム》 | 鉤子「飯田久彦一句提議，把這對二人組從民謠轉向了迪斯可」→「飯田久彦提議從民謠轉向迪斯可，定下了這對二人組的方向」；「幾乎都出自」→「多出自」、「最暢銷」→「賣得最好」 | 「一句」是加戲；壓字數 |
| 久保田利伸《LA・LA・LA LOVE THANG》 | 刪「其餘交給美方編曲家」 | 研究稿只有人名，沒說是美方 |

其餘逐張四問無改，研究稿逐條對過：鉤子取材都屬故事／概念／聲音／地位（組團前沒合奏過、Krupa 來日、混音說不出口、試聽盤變 rare groove、甩掉偶像形象、四人進主流、Cooder／Lindley 收著彈、轉向迪斯可、一把木吉他、從哪首聽起都成立、Square 配迪士尼、每個時代一種音樂、飛瑞典錄歌、頭一回自己編曲、〈世情〉讓專輯回榜、真っ暗け、六間錄音室、倉庫代號、超模耳語饒舌、試聽帶、new jack swing、不再用自己看自己、URC 第一張對分盤、只剩生存、新舊曲並排、洛杉磯美國樂手、改用本名、新浪潮混城市流行、歇業電影院、顧嘉煇找仙杜拉）。30 張前四字互異。QA 殘留：三上寛「会」是日文場館名（厚生年金会館、高円寺会館），照原文。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-007.json`；30 張 60 鍵（全為 CJK 卡，desc2＋desc4）`wrangler@4 kv bulk put --remote` Success；回讀起初 0/60（傳播延遲），之後 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 26 處。

## rw-008（30 張，中日韓台：以莉·高露、伊藤君子、伍佰 & China Blue 3、佐藤允彦 2、何欣穗、倒車入庫、傷心欲絕、光良、八代亜紀、八神純子、内山田洋とクール・ファイブ、冠宇、冨田勲、刺蝟、前田憲男トリオ、割礼、加川良、南西肯恩、友川かずき 2、吉沢元治、向井滋春、吳鶯音、告五人、周杰倫、周璇、周華健）— s4

- 研究：3 支 Sonnet，WebSearch 15＋15＋14＝44 次；none 5（伍佰《白鴿》、何欣穗《完美小姐》、八代亜紀《舟唄》、冠宇《單飛》、吉沢元治 sound）。Discogs 網頁、Tower、AllMusic、Progarchives 403，五大 503。
- **主線補查**（WebSearch 8 次＋curl 商品頁／維基 raw，facts 標【主線補查】）：冠宇《單飛》（好有感覺音樂商品頁轉載角頭文案：早期錄音與練團錄音、十組樂團義務重編、逝世三週年發行；Hit Fm 專輯資料庫）→ 三塊升 ok；八代亜紀《舟唄》（日文維基：兩片裝、第二片翻唱同期熱門歌、男歌、ダンチョネ節本歌取、原錄音 A 小調偏快）→ story ok、sound thin；伍佰《白鴿》（伍佰官網轉載樂評訪談：北京子曰／崔健、拿掉炫麗聲音、陽春麵、〈上癮了〉電話鈴取樣、Red House Painters、拉丁編曲）→ 三塊升 ok；何欣穗《完美小姐》（豆瓣兩篇 200 大評：李欣芸全碟編曲、雷鬼／迷幻吉他水聲／銅管龐克／藍調鋼琴）→ 三塊升 ok；吉沢元治（唱片行與 HMV 搜尋摘要：一把低音提琴獨奏即興、輕井澤高原教會、間章製作）→ sound thin。周華健《花心》、割礼、加川良搜尋無新料，照研究稿薄寫。
- 事實裁定：以莉不寫廠牌（海岸／風潮兩說）；伍佰《愛情的盡頭》不寫發行日、銷量，〈挪威的森林〉歌名由來不寫；伊藤君子寫「紐約與東京錄成」；《三昧》不寫 Moog、作曲歸屬；《Amalgamation》不寫段數；倒車入庫不寫確切發行日；冨田勲寫「英國禁售」（禁制令），不寫回收、英版稀有；内山田洋照維基「吉田孝穂粗稿、彩木雅夫改寫譜曲」；加川良不寫油印文集；割礼不寫電大提琴與早川岳晴；友川不寫 J.A. Seazer 編曲、大島渚；向井滋春不寫十一人、Nascimento；周華健不寫「三強鼎立」（只有搜尋摘要）、〈家〉〈只有你〉來歷；吳鶯音、周璇寫成後來編選的精選，不寫張數、軌數與編曲者。

### 主線審稿（2026-12-01，逐張 30 張，改 7 處＋壓字數 5 處，改動檔 `review-rw-008.json`）

| key | 改動 | 依據 |
|---|---|---|
| 伊藤君子《Follow Me》 | 鉤子補「這張唱片讓」；刪「其餘多是老歌新詮」「動畫」 | 鉤子要扣回專輯（Radio & Records contemporary jazz 榜第 16 名）；「老歌新詮」研究稿無出處；壓字數 |
| 佐藤允彦 & Peacock《三昧》 | 鉤子「《三昧》錄在他離日返美前後」→「停下演奏、轉向東方哲學的 Gary Peacock，在日本重新拿起了貝斯」；第二句補《三昧》 | 「離日返美前後」研究稿無據 |
| 八代亜紀《舟唄》 | 「竜崎孝路的編曲用 A 小調與偏快的速度」→「竜崎孝路編曲，1979 年的原錄音用 A 小調與偏快的速度」；刪第一片描述與「金賞」 | 調性與速度是原錄音特徵（對比 2000 年後重錄）；壓字數 |
| 内山田洋とクール・ファイブ | 第二句改「同名專輯《内山田洋とクール・ファイブ》是他們…」 | 第二句要有盤名 |
| 伍佰《白鴿》 | 鉤子「〈真世界〉〈白鴿〉〈上帝救救我〉」→「〈真世界〉〈白鴿〉這類有社會主題的歌」 | 鉤子禁「我」（曲名誤觸）；官網訪談原意 |
| 冨田勲《The Planets》 | 鉤子「一軌一軌」→「逐層」 | 鉤子雜項檢查 |
| 周璇 | 刪多餘空格 | 格式 |

其餘逐張四問無改，研究稿逐條對過：左手種稻右手寫歌、北京看子曰崔健、不打算靠台語歌、改用循環樂段、三種聲音放同一張、數學系、Grunge 聽成 Garage、都市視線外的小事件、愛犬撿球、〈舟唄〉原是給美空ひばり、編曲幅度打開、銀馬車專屬樂隊、樂團朋友替他做唱片、一個人疊出管弦樂團、迷 Nirvana、七支麥克風進鋼琴、又慢又重的轉折、寧可當活下來的傻子、疫情中的逃離、大號進場、尖叫的哲學家、一把低音提琴在教堂、紐約一年、鼻音歌后三十多首、半小時錄完、照例一首中國風、近麥克風收下氣聲、喜納昌吉改填詞。30 張前四字互異。QA 0 問題。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-008.json`；30 張 60 鍵（全為 CJK 卡）`wrangler@4 kv bulk put --remote` Success；回讀 **60/60 一致**；`front-check` 起初 0/30（worker 邊緣快取，KV-HIT 舊值），數分鐘後 **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 27 處。
- 本工作階段 WebSearch 合計約 94 次（研究層 rw-007 35、rw-008 44，主線 15）。

## rw-009（30 張，中日韓台：周雲蓬、喜納昌吉、嘉手苅林昌 2、回聲樂團 2、土岐英史、坂元輝、坂本冬美、坂田明 4、声音玩具、夕陽武士、夜貓組、夢幻、大友義雄、大城美佐子、大島ミチル、大支、大村憲司、大西順子 2、大象體操、大野雄二 3、姚莉、姫神）— r5

- 研究：3 支 Sonnet，WebSearch 14＋11＋13＝38 次；none 只有《祝い酒》《唄ウムイ》sound。jazzmusicarchives、KKBOX、45worlds 403／被擋，Tower／HMV／disk union／博客來／豆瓣這輪多半沒取到。
- **主線補查**（WebSearch 9 次＋curl 商品頁／專訪）：大城美佐子《唄ウムイ》（EL SUR 商品頁：上原キコウ製作、三年構想、知名定男／名護良一／八木政男編制、簡單編排）→ sound 升 ok；夕陽武士《風》（Blow 吹音樂專訪：休團一年、楊大正配唱製作修台語聲韻、鄭宇辰把 gain 轉小、兔寶 keep simple、36 小節 solo、方宥心對唱、小歐口琴）→ story／sound 升 ok；坂本冬美《祝い酒》（昭和音樂圖鑑：作者陣容、猪俣內弟子）聲音仍無，**薄寫上線**；声音玩具、坂田明トリオ《Peking》、大象體操《水底》、大村憲司、姫神搜尋無新聲音資料，照研究稿薄寫。
- 事實裁定：〈花〉主唱喜納知子（舊稿「友子」錯），Ry Cooder 只在部分曲目；《語やびら島うた 彈》是 1974 年 8 月大阪 Festival Hall「琉球フェスティバル」實況；《祝い酒》是第三張專輯不是出道作；《Peking》1977 年秋錄於東京 Freedom Studio，不寫北京巡演；周雲蓬年份照卡單 2004（錄音始於 2003 年愚人節）；夜貓組金曲入圍／金音得獎分寫，不寫「唯一一張」；大西 Vanguard 盤不寫「六首全是別人的曲」；姫神不寫盛岡／東京版本差異與宮城出身；大支不寫達賴喇嘛 MV 與廠牌；《鋼之鍊金術師》只寫 Mosfilm 錄音；声音玩具主唱名轉繁體「歐珈源」（人名繁簡轉寫，樂團名「声音玩具」照原文）。

### 主線審稿（2026-12-01，逐張 30 張，改 9 處，改動檔 `review-rw-009.json`）

| key | 改動 | 依據 |
|---|---|---|
| 回聲樂團《處女空氣》 | 刪「母帶交給 Masterdisk 的 Scott Hull 處理」 | credit 雜項 |
| 坂本冬美《祝い酒》 | 刪「生涯第二暢銷的單曲」與五首曲目清單，改「也入圍了大賞」 | 銷量、曲目清單是雜項；聲音無來源薄寫（185 字） |
| 声音玩具《最美妙的旅行》 | 鉤子「隔了十二年才再出下一張」→「主唱歐珈源，原本是教畫畫的老師」 | 發行間隔是雜項且與結尾重複；與大支前四字撞 |
| 夢幻《レダと白鳥》 | 鉤子「曲名一路取自」→「題材一路取自」 | 實為概念，避曲名體例 |
| 大西順子 Vanguard | 第二句補盤名；刪「同一批錄音另出了第二集」 | 第二句講是什麼唱片；續集是版本雜項、壓回 238 字 |
| 姚莉 | 「1951 年的英文版」→「1951 年由 Frankie Laine 唱的英文版」；刪生年 | 原句易讀成姚莉唱；壓字數 |
| 回聲樂團《感官駕馭》 | 「常被拿來與 Radiohead、Suede 比較」→「曾被」 | 出處是 PTT 轉載，二手 |

其餘逐張四問無改，鉤子都取自故事／概念／聲音／地位：愚人節細雨開錄、〈花〉首收、77 歲只帶一把三線、Festival Hall 一整場、放棄紐約大學、徐千秀接手重錄、四人編制、陸前高田的ジョニー、內弟子到紅白、一人演 20 種人、首次巡演現場、鋼琴換貝斯、一人三樣、畫畫老師、風比喻性格、取暖空間、象徵主義題材、淡出三年回錄音室、十年再進錄音室、莫斯科錄動畫配樂、碰台獨等九年、Toto 節奏組、換美國節奏組、Vanguard 首張日本現場盤、輪流當製作人、魯邦隔年的巴西味、Electone 重新收音、先是爵士鋼琴手、銀嗓子、芭蕉紀行。QA 殘留：「国」出自日文原題（〈国頭大福〉、《勝ち抜き歌謡天国》），照原文。
- 薄寫（聲音只到研究稿程度）：嘉手苅林昌 2、坂元輝、坂田明 3、回聲《處女空氣》、坂本冬美（無聲音段）、大支、大野雄二 2、姚莉、姫神、鋼之鍊金術師、大村憲司、大象體操。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-009.json`（55 鍵非 null）；30 張 60 鍵（全為 CJK 卡，desc2＋desc4）`wrangler@4 kv bulk put --remote` Success；回讀頭幾次 0/60（傳播延遲；單鍵 GET 比 bulk get 更晚更新），之後 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。

## rw-010（30 張，中日韓台：孫燕姿、宇多田ヒカル 5、宇宙人 2、安室奈美恵、安田南 2、宮川泰、宮間利之とニューハード 3、富樫雅彦 3、小坂忠、小林幸子、小澤征爾 3、少年ナイフ、尾島由郎、尾崎豊 2、山下洋輔トリオ 3）— r5

- 研究：3 支 Sonnet，WebSearch 9＋15＋14＝38 次；none 只有《おもいで酒》sound。Tower 403、last.fm 402、ototoy 503、Pitchfork 被擋。
- **主線補查**（WebSearch 4 次＋維基 raw、商品頁）：宇宙人同名（中文維基：建中同學、Beat-box＋funk 吉他起家、Freshmusic 十年百大）→ story 升 ok，聲音仍薄；孫燕姿《我要的幸福》（英文維基發行資料；maigoo 百科：製作群、曲風、五六五拍錄音哭、〈零缺點〉band sound——百科屬輔助來源）；尾崎《回帰線》、山下《Hot Menu》搜尋無新聲音資料，照研究稿薄寫。
- **身分裁定**：宮間利之とニューハード《New Herd》卡單年 1969，但 Discogs master 477095、MusicBrainz 都只有 Three Blind Mice 1974 年的《New Herd》，c133 選卡紀錄也寫池中《New Herd》(1974)；定為 TBM 1974 盤，正文寫 1974 年 9 月錄音。**seed 年份 1969 疑誤，列待店主處理**（不在本線改 seed）。
- 事實裁定：《BADモード》通算第 8 張；《HEART STATION》不寫 EMI 最後一張；安室不寫「Hip-Pop 是她造的詞」；安田南《Some Feeling》不寫林光、加藤直／佐藤信、Onkio Haus、松岡直也編曲；小坂忠《モーニング》不寫坂本龍一、佐藤博；宮川泰不寫「西崎要求管弦樂」，總譜照日文維基寫長年下落不明、宮川彬良監修復元後 2024 年演出；富樫《Speed and Space》1969 年 11 月錄，不寫妻子刺傷與 1973 年回舞台，《アル・アラーフ》約 17 人；尾島「冰箱音量」是發行說明的建議、不寫 Newsic；尾崎不寫「十代の代弁者／教祖」；山下《Frozen Days》不寫沒有再版、《Hot Menu》不寫白秋與麻糬童謠；小澤 Ravel 不寫錄音年、第一座葛萊美、天皇皇后；少年ナイフ不寫卡帶曲數。

### 主線審稿（2026-12-01，逐張 30 張，改 7 處，改動檔 `review-rw-010.json`）

| key | 改動 | 依據 |
|---|---|---|
| 小林幸子《おもいで酒》 | 第二句改為「同名專輯以這首歌為主打、其餘翻唱近三年演歌熱門曲」，刪 200 萬張銷量、曲目清單縮短 | 以專輯為主；銷量雜項；聲音無來源薄寫 |
| 尾島由郎 Music for Spiral | 第二句補盤名、刪「常與吉村弘、芦川聡並提」；刪建築命名由來；聲音段刪「羞怯的」「地底般的」「詭異」 | QA 無《》、壓回 227 字；去修辭 |
| 尾崎豊《十七歳の地図》 | 刪 1991 年再發 Oricon 第 2 名、累計三百萬張 | 榜位銷量雜項 |
| 尾崎豊《回帰線》 | 刪巡演 39 場、大阪球場 2.6 萬人 | 雜項 |
| 山下洋輔トリオとブラス12 | 刪「1978 年再發時改以〈Gugan〉為盤名」 | 版本雜項 |

其餘逐張四問無改，鉤子都取自故事／概念／聲音／地位：五六五拍唱到哭、挖掘和自己的關係、DISTANCE 抽掉節拍、人與人的距離、獻給母親、最穩定的一年、建中 Beat-box 與 funk 吉他、物理學的理想狀態、Hip-Pop 的定義、日語唱爵士第一人、〈赤とんぼ〉串〈Fly Me to the Moon〉、總譜下落不明、蒙特利後回錄音室重現、玩具打擊進大樂團、四位編曲者、Time Law、雙腿不能踩鼓後的大樂團、銀座二重奏、小坂忠版 HOSONO HOUSE、副曲靠有線翻身、DG 第一張、古典首進日榜前十、術後回指揮台、Cobain 買卡帶、為建築寫音樂、停學中錄出道作、北回歸線、fusion 年代彈輕、Newport 童謠即興、點名森山威男。QA 殘留：「国」出自日文原曲名〈北国の春〉，照原文。
- 薄寫：孫燕姿、宇宙人同名、安田南 2、宮間 2（故事薄）、小林幸子（無聲音段）、富樫《津波》《アル・アラーフ》、山下 2、尾崎《回帰線》。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-010.json`（52 鍵非 null）；30 張 60 鍵（全為 CJK 卡）`wrangler@4 kv bulk put --remote` Success；回讀頭兩次 0/60（傳播延遲），之後 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- 本工作階段（r5）WebSearch 合計約 89 次（研究層 rw-009 38、rw-010 38，主線 13）。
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

## rw-011（30 張，中日韓台：山口百恵 2、山口真文、山屋清、山崎ハコ、峰厚介 2、崎元仁、崔萍、左小祖咒、巨大的轟鳴、巴奈、平井堅 2、康士坦的變化球、廿四味、張亞東、張國榮 2、張惠妹、張楚、張清芳、張露、彭羚、徐佳瑩、想い出波止場、拍謝少年、指南針、斉藤哲夫、新褲子）— r6

- 研究：3 支 Sonnet，WebSearch 15＋15＋15＝45 次；none：廿四味 story／sound、張亞東 story／sound、《為妳鍾情》sound、崔萍 sound、張露 sound、指南針 sound。Tower、JazzMusicArchives、關鍵評論網 403。
- **主線補查**（WebSearch 6 次＋curl 直取，facts 標【主線補查】）：張亞東《Ya Tung》（中文百科：二十天趕完、只在香港發行、迷幻偏電子、填詞林夕／李格弟／張淺潛）→ sound thin 薄寫；廿四味（豆瓣樂評：中英 rap 並存、〈Superstar〉取樣許冠傑、〈西人〉reggae）→ sound 升 ok；康士坦的變化球（BIOS monthly、豆瓣樂評：七首只同名曲有人聲、後搖／emo、金屬聲線）→ 升 ok；左小祖咒（QQ 音樂專輯介紹、百科、豆瓣樂評：北京錄台北混、弦樂組、李延亮吉他、陳珊妮合唱、電子／民謠／跳大神／後龐克）→ 三塊升 ok，研究層原判「陳珊妮合唱查不到」推翻；拍謝少年、張楚各搜 1 次無新料，照研究稿。崔萍、張露、指南針、《為妳鍾情》聲音查不到，**薄寫上線**。
- 事實裁定：巨大的轟鳴是第二張（2014《登鸛雀樓》為首張，LINE TODAY 報導），不寫金音獎入圍；峰厚介《Mine》不寫「曲目多為峰自作」（Discogs：市川秀男 2 首、Joe Henderson 1 首）；〈曼珠沙華〉不寫 Oricon 名次；FF XII 不寫崎元與植松有無交談（英日維基互斥）；張楚那張照中文維基寫合輯式作品、不寫錄音年份；張清芳寫「最佳演唱獎」；彭羚不寫改編來源；指南針照豆瓣寫 1993；拍謝少年不寫柯智豪製作、封面設計者；《Salute》不寫捐款與白金；張惠妹寫張雨生製作與最後深度參與。

### 主線審稿（2026-12-01，逐張 30 張，改 8 處，改動檔 `review-rw-011.json`）

| key | 改動 | 依據 |
|---|---|---|
| 張亞東《Ya Tung》 | 鉤子「是在唱片公司催促下約二十天趕出來的」→「據說是在……」 | 出處（中文百科）原文為「據說」 |
| 彭羚《如夢初醒》 | 鉤子「唱紅〈讓我跟你走〉之後」→「接連唱紅兩首情歌之後」 | 鉤子禁你我（曲名），歌名第二句已有 |
| 張露（百代精選） | 鉤子「變成國語時代曲〈給我一個吻〉」→「變成張露的招牌國語時代曲」 | 同上 |
| 拍謝少年《兄弟沒夢不應該》 | 刪「成員是吉他維尼、貝斯薑薑與鼓手宗翰」 | 243 字超限 |
| 峰厚介《Out Of Chaos》 | 「出道前後的樂團領袖」→「他出道前後的老闆、鋼琴手菊地雅章」；「在東京飯野ホール現場錄音，由他本人彈鋼琴重錄」→「由他本人彈鋼琴，在東京飯野ホール現場錄音」 | Light in the Attic、organicmusic；原句「重錄」與「現場」矛盾；壓回 240 |
| 廿四味《24Herbs》 | 「這張同名首作」→「同名首作《24Herbs》」；刪「從一開始就有完整的形象與商業規劃」 | 補盤名；後者是個人樂評觀察、非專輯內容 |

其餘逐張四問無改，研究稿逐條對過：二十歲紀念碑、親點宇崎阿木、flanger 電鋼琴、尺八琵琶三味線入爵士、歌是降下來的、Coltrane 後改次中音、薩克斯長號並排、系列首次非植松主配樂、〈上海灘〉借〈南屏晚鐘〉、走音唱腔、暫別巡演、八樣物件寫農村女性、Amiri Baraka 與歌謠曲、自任製作人、只有同名曲有人聲、只有兩人粵語饒舌、二十天趕完、向原唱致敬、拉回情歌、卑南唱法、六人分唱、大專歌謠高音、美國寂寞情歌變時代曲、轉向台灣創作人、星光大道原創歌、Studio Voice 第二、五年第二張、羅琦十六歲、早川義夫提議、買不起金屬器材。30 張前四字互異。QA 殘留：張露盤名是系列名不加《》（rw-001 前例）；指南針薄寫 150。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-011.json`；30 張 60 鍵（全為 CJK 卡）`wrangler@4 kv bulk put --remote` Success；回讀第一次 0/60（傳播延遲），約兩分鐘後 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 26 處。

## rw-012（30 張，中日韓台：方大同、日向敏文、日野元彦、日野皓正 2、本田竹広、杉本喜代志 3、李克勤、李志、李雙澤、杏里 2、松任谷由実 4、松山千春、板橋文夫、林子祥、林強 4、桑布伊 2、梁靜茹 2、梅艷芳）— r6

- 研究：3 支 Sonnet，WebSearch 15＋12＋15＝42 次；none：梁靜茹兩張 sound、梅艷芳 sound。JazzMusicArchives、AllMusic、Tower、PTT、關鍵評論網、天下、誠品 403。
- **主線補查**（WebSearch 4 次＋curl 直取維基 raw／部落格，facts 標【主線補查】）：梅艷芳《似水流年》（中文維基：這張條目名《梅艷芳》又名《似水流年》，收《香江花月夜》主題曲與插曲、同名電影主題曲；〈似水流年〉改編喜多郎〈Delight〉經過；各曲編曲者）→ story 升 ok、sound thin 薄寫；梁靜茹《勇氣》《燕尾蝶》（維基曲目表：製作／編曲分工）→ sound thin 薄寫；林強《地球最後的夜晚》（臺大電影節訪談：與畢贛第二次合作辛苦）；桑布伊《dalan 路》（維基：鍾興民入圍最佳編曲人；視聽發燒網：鼻笛、口簧、弦樂）→ sound 升 ok；松任谷由実《SURF&SNOW》《流線形'80》《悲しいほどお天気》（日文部落格 Music Avenue、note、Re:minder：樂手、夏冬兩半概念、大鍵琴、藍眼靈魂樂編法）→ sound 升 ok。
- 事實裁定：《Into Eternity》不寫「七人編制」（逐首不同）；《Our Time》不寫錄音天數（舊稿兩天、實為三天）；《Salaam Salaam》不寫「節奏組推得較重」；《Country Dream》不寫曲長；《紅日》不寫獎項有無（維基兩條目互斥），停車場填詞用「據報導」；李雙澤那張是歷史錄音、同輩版本與後輩新錄混編的紀念選輯，不寫舊稿軌數與未證實曲目；李志不斷言「第一張」；板橋文夫《Nature》照 1979 原作，不寫 2018／2019 再發行細節與廠牌；《起承転結》寫到 2024 第十五集；林子祥寫作曲不寫填詞；《聶隱娘》金馬寫入圍；梁靜茹《勇氣》製作照維基曲目表三人分做；桑布伊《dalan 路》不寫發行公司。

### 主線審稿（2026-12-01，逐張 30 張，改 5 處，改動檔 `review-rw-012.json`）

| key | 改動 | 依據 |
|---|---|---|
| 梁靜茹《勇氣》 | 鉤子「後來才改成梁靜茹的版本」→「後來才轉給梁靜茹」 | QA 雜項詞誤判；語意不變（天下雜誌：詞最初為梁詠琪寫） |
| 李雙澤紀念輯 | 第二句原為「這一問被視為『唱自己的歌』的起點」，併進唱片介紹句：「……紀念選輯，輯名取自那一問開啟的『唱自己的歌』」 | 第二句要講這是什麼唱片；報導者原述 |
| 同上 | 「前人版本」→「同輩的版本」 | 研究稿：1977 年楊祖珺、胡德夫版本 |
| 杏里《Heaven Beach》 | 刪「2023 年首度推出黑膠復刻」 | 版本雜項 |
| 板橋文夫《Nature》 | 刪「在日本コロンビア旗下 Better Days 發行」 | 廠牌只出自 403 頁的搜尋摘要；以專輯為主 |

其餘逐張四問無改，研究稿逐條對過：橙月是夕陽、日出前的凌晨、鼓手領銜曲全出團員、移居美國前的雙 LP、根室現場等四年、Salaam 是和平、留美歸來的爵士放克、四位吉他手各帶節奏組、入行近十年首張、勵志新詞、自費自錄、可口可樂質問、兩種夏天、只賣三千多張、沒剪單曲的冬季定番、美大同學個展、連續十七張冠軍起點、《紅雀》失利後轉身、第二張破百萬、對大自然的憧憬、〈Let It Whip〉改粵語、不懂唐朝古樂、俱樂部時期、與畢贛第二次合作、侯孝賢首次錄唱、六年學族語古調、騎車哼進手機、詞原為梁詠琪寫、西吉縣支教、喜多郎沒空寫主題曲。30 張前四字互異。QA 殘留：簡體誤判 3 處皆為日文原文（根室市民会館、サーフ天国、お会い）。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-012.json`；30 張 60 鍵（全為 CJK 卡）`wrangler@4 kv bulk put --remote` Success；回讀頭兩次 0/60（傳播延遲），之後 **60/60 一致**；`front-check` 前台起初 0→5/30（worker 邊緣快取），數分鐘後 **30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 30 處。
- 本工作階段 WebSearch 合計約 98 次（研究層 rw-011 45、rw-012 42，主線 11）。
## rw-013（30 張，中日韓台：梅艷芳 3、梶浦由記 3、森進一、椅子樂團、楊乃文 2、武蔵野タンポポ団、比屋定篤子、江蕙 2、沢田研二、河合奈保子、洪佩瑜、浅川マキ、清水靖晃、渋谷毅 2、渡辺真知子、渡辺貞夫 7、渡辺貞夫 & チャーリー・マリアーノ）— r7

- 研究：3 支 Sonnet，WebSearch 13＋11＋15＝39 次；none 只有渋谷毅《Shibuyan》sound。AllMusic、jazzmusicarchives、All About Jazz、Tower、博客來、誠品、關鍵評論網、VGMdb、ANN 403；disk-union.jp 本環境連不上（ENOTFOUND）。
- **主線補查**（WebSearch 9 次＋curl 商品頁，facts 標【主線補查】）：渋谷毅《Shibuyan》（Hoy-Hoy Records 再發文案：鋼琴獨奏、1982 年アケタの店錄、明田川荘之錄 26 小時帶子、停琴與復出經過、標準曲取向）→ story ok；楊乃文《Silence》（中文維基編曲分工、Apple Music 編輯介紹電吉他掃弦）→ sound ok；洪佩瑜《明室》（Blow 發片稿：陳建騏低限製作、聲子蟲同步錄音、陳君豪電子編曲、羅蘭．巴特）→ sound ok；比屋定篤子（otonano 鳥居真道：MPB／Minas／soft rock／Stereolab）→ sound ok；沢田研二（Apple Music、note 樂迷逐曲：小調抒情、女聲對答、井上堯之樂團 riff）→ sound ok；梅艷芳《飛躍舞台》（網易、香港維基：黎小田原創過半、〈不信愛有罪〉林哲司原曲）；浅川マキ（樂迷逐曲：坂本龍一風琴、つのだ☆ひろ、萩原信義木吉他）；江蕙兩張（KISS 電台文案、樂評轉載）。
- 事實裁定：「烈焰紅唇」卡＝1987 粵語碟，不混 1988 國語碟；森進一《全曲集》不寫總首數；武蔵野タンポポ団不寫發行月日（三說互斥）、寫成現場拼貼盤；江蕙《紅線》不寫廠牌；河合奈保子 David Foster 不是製作人；清水靖晃 Vian 盤名由來、Power Station、坂本參與無據不寫；浅川マキ不寫錄音地點天數；渡辺貞夫 Round Trip 不寫 Newport 年份、My Dear Life 不寫廠牌第一號、Iberian Waltz 不寫作曲人、My Romance 編制兩說不寫；渋谷毅《ドリーム》不寫廠牌（兩說）。

### 主線審稿（2026-12-01，逐張 30 張，改 7 處，改動檔 `review-rw-013.json`）

| key | 改動 | 依據 |
|---|---|---|
| 河合奈保子《Daydream Coast》 | 鉤子「第一次把整張專輯搬到洛杉磯錄」→「第一張海外錄音專輯，整張在洛杉磯錄成」；刪 Oricon 榜位，改「日本コロムビア海外錄音系列第一彈」 | 研究稿原述是コロムビア海外錄音第 1 彈；榜位不佔篇幅 |
| 清水靖晃《L'Automne à Pékin》 | 「Cole Porter 的〈Night and Day〉、〈As Time Goes By〉」→ 補「Herman Hupfeld 的」；刪「替它們」壓回 239 字 | 〈As Time Goes By〉非 Porter 作品 |
| 渋谷毅《Shibuyan》 | 「Monk 的〈Misterioso〉與〈Old Folks〉」→ 調序，〈Old Folks〉不掛 Monk | 原句讀成 Monk 作品 |
| 渡辺貞夫《Dedicated to Charlie Parker》 | 刪「沒有巴西曲也沒有弦樂」 | 寫作層推論，研究稿無此句 |
| 渡辺貞夫《My Dear Life》 | 鉤子「播了十六年半的廣播節目」→「資生堂贊助的 FM 東京節目《渡辺貞夫マイ・ディア・ライフ》，把名字借給了這張唱片」；末句改「班底從前一年的東京樂手換成西岸樂手」壓回 232 字 | 節目 1972–1989，1977 年尚未播滿十六年半 |

其餘逐張四問無改，研究稿逐條對過：性感形象與百變、《血疑》赤色、原創比例提高、劇情與音樂反差、七章組曲、虛構語言吟唱、經紀人要他磨嗓、休團復團拿金曲、雪梨念遺傳學 pub rock、電吉他掃弦、一次性的團、MPB 與 Stereolab、重感冒延後錄音、首次男女對唱、黃金組合第一張、海外錄音、羅蘭．巴特、萩原信義木吉他、好萊塢諷刺與讚美、26 小時帶子、鹿兒島 Pannonica、第一次自由寫〈ブルー〉、慶應學生主辦、十三回忌、日本爵士 LP 第一張暢銷、FM 東京節目、歌本抒情、芸術祭大賞、單槍匹馬到紐約、Mariano 寄住。30 張前四字互異。QA 殘留：沢田研二〈再会〉「会」是日文原題，照實不改。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-013.json`；30 張 60 鍵 `wrangler@4 kv bulk put --remote` Success；回讀 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 28 處。

## rw-014（30 張，中日韓台：渡辺香津美 7、滅火器 2、澤野弘之 2、濁水溪公社 2、濱瀬元彦、濱田金吾、煙雨飄渺、熊仔、爆風スランプ、犬神サーカス団、王心凌 2、王若琳、玖壹壹、珂拉琪、理想混蛋、瑪啡因、甜約翰 2、生活向上委員会大管弦楽団、生祥樂隊）— r7

- 研究：3 支 Sonnet，WebSearch 15＋15＋15＝45 次；none：煙雨飄渺《霧島》三塊、瑪啡因《紡織人》三塊、犬神サーカス団／理想混蛋／生活向上委員会 sound。AllMusic、jazzmusicarchives、Progarchives、allaboutjazz、新聞鏡、Dcard、KKBOX、關鍵評論網、Discogs 403。
- **主線補查**（WebSearch 11 次＋curl 商品頁與報導，facts 標【主線補查】）：煙雨飄渺（五大唱片商品頁：高雄 emo rock、第二張、畢業前的迷惘與霧島意象、四人編制）→ what／story ok，sound thin；瑪啡因（Hit Fm 專輯資料庫文案：紡織機比喻命運、時鐘聲時間感、合成器電吉他變拍豎笛）→ 三塊 ok；理想混蛋（Blow 發片稿：塔羅「愚者」、建廷被放鳥、電木混合；專訪摘要：Bling Bling 饒舌合成器、騎士墜鬼馬弦樂 2-step）→ ok；生活向上委員会（nobuoo note、K's Jazz Days：13 人、雙鼓雙貝斯、A列車改造、四分之一偽惡一半求怪四分之一正統）→ ok；犬神サーカス団（bokusatsu 全曲評：見世物小屋口上、口白與歌聲兩極、昭和歌謡、三拍子）→ sound ok；《進擊的巨人》（澤野粉絲站 credits：鼓、貝斯、兩吉他、弦樂、六支法國號、[nZk] 管弦、各曲歌手）→ sound ok；Ganaesia（アドリブログ：山木秀夫高亢小鼓、失真吉他、Bruford 式變拍）；滅火器兩張（小白兔唱片文案、BIOS monthly 專訪：一氣呵成的概念作、退伍後一年的痛苦、驚嘆號、開場小號重現入伍）。
- 事實裁定：Endless Way 不寫「第一張全收原創」、不寫原盤月日；KYLYN 團名由來、Ganaesia 借人與 Miles 邀約、Spice of Life「節奏組重聚」無據不寫；滅火器《海上的人》不寫「詞曲全出自楊大正」（曲有共同作曲）；《再會！青春》〈心內話〉合作者兩說（瑪莎／十九兩）不寫；鋼彈 UC 不寫永井一郎、〈EGO〉；珂拉琪〈萬千花蕊慈母悲哀〉屬前作不寫；生祥《我庄》不寫「入圍五項」與嗩吶；甜約翰、理想混蛋、瑪啡因不寫發行日與募資數字；濁水溪公社《臭死了》查無專輯層級聲音，**薄寫上線**（以 2001 年人事轉折與樂團整體聲音交代，明寫「樂團整體」）。

### 主線審稿（2026-12-01，逐張 30 張，改 3 處＋fix-spacing 1 處，改動檔 `review-rw-014.json`）

| key | 改動 | 依據 |
|---|---|---|
| 濁水溪公社《鄉土．人民．勃魯斯》 | 「得獎報導列出最佳專輯、最佳樂團與評審團獎」→「最後拿下最佳專輯、最佳樂團與評審團獎」 | 【主線補查】WebSearch 1 次＋Blow 吹音樂第六屆金音完整獲獎名單，三項皆為得獎 |
| 澤野弘之《進擊的巨人》 | 鉤子「澤野弘之用銅管寫出巨人的尺度」→「六支法國號、一整個管弦樂團，再加上鼓、貝斯與兩把吉他」 | 原鉤子只來自搜尋摘要的英文部落格，改用 credits 事實 |
| 渡辺香津美《The Spice of Life》 | 「常被拿來和《Discipline》時期的 King Crimson 相比」→「被樂迷拿來……」 | 出處是 Progarchives 使用者評論 |
| 澤野弘之《鋼彈 UC》 | fix-spacing 補「ガンダム UC」空格 | 卡池格式 |

其餘逐張四問無改，研究稿逐條對過：管樂加進樂團、高亢小鼓、17 歲天才、PIT INN 每週 session、單身飛紐約、無鍵盤三重奏、Mainieri 看現場、飄蕩的迷惘、驚嘆號、旋律先立、法國號、團長離團（薄寫）、入圍五項當屆最多、貝斯居中、數原晉短號、霧與島、BOWZ 豹子膽、強力節奏組、口白與歌聲、十個戀愛階段、ABBA 當參考、不喜歡被叫爵士歌手、六千塊破電腦、阿嬤與奶奶、塔羅愚者、經線緯線、Dear John、城市旁觀者、雙鼓雙貝斯、離庄回不了家。30 張前四字互異。QA 殘留：生活向上委員会「会」是日文團名，照實不改。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-014.json`；30 張 60 鍵 `wrangler@4 kv bulk put --remote` Success；回讀前幾次 0/60（傳播延遲約 5 分鐘），之後 **60/60 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 25 處。
- 本工作階段（r7）WebSearch 合計約 104 次（研究層 rw-013 39、rw-014 45，主線 20）。

## rw-021（30 張：Aesop Rock、Ahmad Jamal 2、山岡晃《沉默之丘》2／3／4、Al Green 6、Alain Bashung 2、Alanis Morissette、Alcest、Alexander Robotnick、Schlippenbach 2、Cortot、Ali Farka Touré & Ry Cooder、Alice Cooper 4、Almendra、Amebix、Amália Rodrigues 2、Anderson .Paak《Malibu》）— r11

- 研究：3 支 Sonnet，WebSearch 11＋13＋12＝36 次；none 0。thin：Jamal 兩張 story／sound、SH3／SH4 story、Al Green 三張 story、《Let's Stay Together》sound、Alcest sound、Robotnick／Pakistani Pomade story、Cortot story／sound、Billion Dollar Babies／Amália 兩張 sound、Amebix story。AllMusic、Pitchfork、Rolling Stone、Soultracks、sputnik 多為 403／付費牆。
- **主線補查**（WebSearch 0 次，維基 raw，facts 標【主線補查】）：Jamal《At the Pershing》（當晚全錄 43 首、他挑 8 首、第一張現場專輯、DownBeat「平滑輕盈有彈性的律動」）→ story ok；Alcest（Pitchfork 50 大 shoegaze 描述：透明木吉他、失真雷雲、輕柔和聲；Neige 獨奏全部樂器的最後一張）→ sound ok；Talking Timbuktu 葛萊美最佳世界音樂專輯確認。其餘 thin 卡 sound 都已有 3 條以上具體事實，照寫。
- 事實裁定：SH2 不寫 McGlynn；SH4 不寫雅樂曲名；Al Green《Let's Stay Together》不寫「僵持八天」（與 Mitchell「一百多個小時」衝突）、《Is Love》不寫燙傷事件、不把 Al Jackson 過世寫成換聲音的原因（時序疑晚於發行）；Jamal 不寫 Miles Davis 說法與取樣名單；Aesop Rock 不寫「住了一年」；Robotnick 不寫「一萬張」「芝加哥 DJ」；Globe Unity 不寫 Mangelsdorff（1966 錄音無他）；Cortot 不寫「錯音多到數不完」「無人企及」與政治段；Malibu 只入圍最佳城市當代專輯（舊稿「年度專輯」錯），不寫 Dre「未來的聲音」與明信片封面；Almendra 封面非「被退回」、不寫 Vik 與三部曲；Fado português 不寫「十四行詩」、〈Gaivota〉是 O'Neill 為既有旋律填詞；Com que voz 不寫 Oulman「全部」作曲；Billion Dollar Babies 不寫行動錄音車；Amebix 不寫合成器與 Killing Joke／Venom。

### 主線審稿（2026-12-01，逐張 30 張，改 9 處，改動檔 `review-rw-021.json`）

| key | 改動 | 依據 |
|---|---|---|
| Jamal《At the Pershing》 | 第二句補盤名《》；刪末句 Billboard 107 週 | QA 無《》；榜位雜項 |
| Cortot 蕭邦前奏曲 | 「蕭邦 24 首前奏曲」→「蕭邦《24 首前奏曲》」 | QA 無《》 |
| SH4 | 「比系列前作更重旋律」→「旋律被認為比前作更突出」 | 只有單一樂評此說 |
| Robotnick | 〈Problèmes d'amour〉補「唱片之一」 | 義大利維基原述為之一 |
| Globe Unity | 「常被視為……最早」→「被視為」 | 只有一名評論者 |
| Pakistani Pomade | 「1973 年由 FMP 發行」→「1972 年底錄於不萊梅」、「早期錄音」→「三重奏的第一張錄音」；刪 Lovens 鈴鼓磨擦半句壓回 232 字 | 研究稿只確定 1972 年 11 月錄音，發行年有出入 |

其餘逐張四問無改，研究稿逐條對過：穀倉與 Camu Tao、DownBeat 雞尾酒樂評、Linatti 解構標準曲、山岡晃「安靜的時刻」與五十種音效、SH3 首次大量人聲、SH4 五天困在公寓、鄉村老歌翻唱、鼓前奏取樣兩百次、Mitchell 要他別吼、Buried Grooves 死角說、Christgau 最接近 Stax、Mojo 迪斯可弦樂、Bashung 療養院與 Fauque、阿爾薩斯姑姑與 Landreth／Leadon、Glen Ballard demo 即成品與最年輕年度專輯得主、Neige 童年遠方國度、柏林報紙「Brötzmann 扮演撒旦」與 14 人編制、Parker 最愛三重奏、Cortot 四度錄音與 MusicWeb「最一貫」、Ocean Way 三天錄成、Warner 單曲條件與數百通點播電話、麥克風穿過房間與溫室、Halo of Flies 與 Desperado、西城故事與龐德、Clarín 1985 調查、Largactyl 與 Sepultura／Neurosis、1969 年 1 月兩晚與八位詩人、國家圖書館找詩、衝浪隱喻與 Al Green 等老靈魂。30 張前四字互異。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-021.json`；30 張 30 鍵（desc2；無 desc4、非 CJK）`wrangler@4 kv bulk put --remote` Success；首次回讀 0/30（傳播延遲），之後 **30/30 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 11 處。

## rw-022（30 張：Anderson .Paak《Ventura》、Andrew Hill 4、Andrew Lloyd Webber 3、Cluytens 2、Badalamenti《雙峰》2、Anita Baker 3、Ann Peebles 2、Doráti 2、Jobim & Bonfá《黑人奧菲斯》、Jobim 2、Aphex Twin 2、Aphrodite's Child《666》、Archie Shepp《Fire Music》、Aretha Franklin 4）— r11

- 研究：3 支 Sonnet，WebSearch 10＋11＋11＝32 次；none 只有 Cluytens 佛瑞《安魂曲》story。thin：Hill 四張、Phantom、《浮士德》、Compositions、Giving You the Best、Straight From the Heart、Doráti 兩張、《Black Orpheus》sound、《與火同行》、Wave、Aretha 四張 story。AllMusic、Pitchfork、Guardian、Rolling Stone、Jazz Journal 403／429。
- **主線補查**：不另查（sound 全數 ok 或 ≥3 條具體；story thin 的卡照薄寫，Cluytens《安魂曲》無故事段、以錄音與兩極評價寫成）。
- 事實裁定：Ventura 不寫「一粗一精」原話與 Nate Dogg 片段；Black Fire 是「Blue Note 首張」、不寫 Hines／Hindemith；Time Lines 不寫錄音室、DownBeat、十音低音型；Phantom 不寫英國榜冠軍；JCS 英國榜位兩說不寫；Cluytens《安魂曲》好評（歷史標準）與批評（偏慢、合唱）並寫；《浮士德》不寫「演出次數最多」；《雙峰》不寫主題曲幾分鐘成形、低音 hook 功勞歸屬；Anita Baker 不寫銷量與「連續兩屆葛萊美」；Peebles 是電子 timbale、不寫 Lennon，RZA 取的是開頭一句；Doráti 不寫麥克風型號與 Reiner 比較（原文講《夜鶯之歌》）、海頓不寫 1974 套裝；Spirit in the Dark 的 Duane Allman 在〈Pullin'〉；Young, Gifted and Black 原創只有四首；Wave 不寫 CTI／A&M 再版說；666 不寫 σαλέπι 與參考電影。

### 主線審稿（2026-12-01，逐張 30 張，改 3 處，改動檔 `review-rw-022.json`）

| key | 改動 | 依據 |
|---|---|---|
| Andrew Hill《Black Fire》 | 鉤子「常被認為只有 Monk」→「被認為」；「常被視為現代爵士的經典」→「被視為」 | 各只有 uDiscover、AllMusic 一篇 |
| Andrew Hill《Shades》 | 「常被形容為難以歸類」→「被形容為」 | 只有 AllMusic（Yanow） |

其餘逐張四問無改，研究稿逐條對過：Dre 直播洩漏「Oxnard Ventura」、〈Cadaver〉送葬行進、Iverson 最 inside、癌症後回 Blue Note 與 11/8、劇中劇不協和與最暢銷卡司錄音、每隻貓一種曲風與賦格、找不到投資先出雙唱片與 Grease Band、1900 年全管弦版與兩極評價、Christoff「terrifying villain」與四大必備、Lynch 口述樹林即興 Rhodes、判決隔天發行、「又更投入了一點」、唯一 Billboard 200 冠軍、電子 timbale、RZA 取樣、Stravinsky「浪費地大」與三軌錄音、匈牙利流亡樂手與第一套全集、導演不想用〈Manhã de Carnaval〉、十首全是 Jobim 作品與 Ogerman 弦樂、Stone Flower「像水下錄的」、清醒夢與 Pitchfork 環境第二名、Caustic Window 集資與 138 件器材、Ferris 概念與 Irene Papas、Malcolm X 輓詩、〈Chain of Fools〉轉手與 Clapton、〈I Say a Little Prayer〉排練錄下、Dixie Flyers 與〈Pullin'〉、Nina Simone 翻唱與 1972 葛萊美。30 張前四字互異。

### 上線

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-022.json`；30 張 30 鍵（desc2）`wrangler@4 kv bulk put --remote` Success；傳播延遲後回讀 **30/30 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 11 處。
- 本工作階段（r11）WebSearch 合計 68 次（研究層 rw-021 36、rw-022 32，主線 0）。

## rw-023（30 張，經典度≥4：Art Blakey 6、Art Pepper 3、Rubinstein 3、Michelangeli 2、Toscanini 3、Ash Ra Tempel、ATΩMEGA、Augustus Pablo 3、Aunt Sally、Autopsy、B.B. King 4、Bad Brains、Bad Bunny）— r12

- 研究：3 支 Sonnet，WebSearch 11＋15＋15＝41 次；無 none。thin：Blakey 多張 story、Rubinstein story、Michelangeli 馬祖卡 story／sound、Toscanini《英雄》1953 story／sound、《曼弗雷德》what／sound、Pablo 兩張 sound、B.B. King Regal／Lucille sound、Bad Brains sound。AllMusic、Gramophone、Stereophile、Qobuz、Progarchives 403。
- **主線補查**（WebSearch 4 次＋curl 原頁，facts 標【主線補查】）：Bad Brains（fastnbulbous 長評：刻意混濁的錄音、H.R. 唱與尖叫切換、〈Jah Calling〉dub 低音、Mind Power 爵士融合出身）→ sound ok；Pablo《This Is》（reggae.be：Barrett 兄弟等節奏組、Far East sound；英維基樂手）→ sound ok；Toscanini《英雄》1953（MusicWeb 兩頁）→ 仍查無 1953 版專評，薄寫，只寫 Carnegie Hall 現場與 8H 乾聲、他一貫的快速度與力度對比；B.B. King Regal（Louder：假音與低吼切換，已在研究稿）。
- 事實裁定：Rubinstein 夜曲錄音時 78 歲（1887 年 1 月生、1965 年 8 月錄），研究稿 79 歲有誤，刪年齡；1967 補錄屬版本雜項不寫；ATΩMEGA 年份三說（1995／96／97）只寫「九〇年代中期」，〈Bụi hồng〉不寫成原創；Pablo dub 盤不寫年份；Aunt Sally 不寫鋤田正義封面、Sounds Creation、阿木譲製作；B.B. King 不編 Lucille 彈法；Bad Brains 不寫兄弟關係（兩說）；Bad Bunny 不寫「A 面派對 B 面憂鬱」；Blakey《Ugetsu》不寫現場比錄音室旺。

### 主線審稿（2026-12-01，逐張 30 張，改 63 處，改動檔 `review-rw-023.json`）

主要問題：**寫作層 22 張全文沒有《》盤名**（第二句都寫「這是……」「這張……」），QA 擋下；逐張把盤名放進第二句當主詞，英文盤名吃掉 15–40 字，19 張因此超過 240，逐張刪次要句壓回。之後 rw-024 寫作層派工詞加「全文一定要有《》盤名、連盤名 ≤240」。

| key | 改動 | 依據 |
|---|---|---|
| 22 張 | 第二句補《原文盤名》 | QA 無《》；卡池格式 |
| Rubinstein《Nocturnes》 | 鉤子刪「79 歲」；刪「其中一首 1967 年補錄」 | 年齡算錯；版本雜項 |
| Rubinstein《Polonaises》 | 「〈英雄〉在當年引起轟動」→「〈英雄〉的尾聲一路推進」；三版年份改「與 1930 年代那套」 | 轟動只出自搜尋摘要；壓字數 |
| Toscanini《英雄》 | 鉤子「RCA 全集改用這份現場」→「Toscanini 留下三份《英雄》錄音，1953 年這份是在音樂廳裡的現場」 | 原鉤子只出自搜尋摘要；三版（1939／49／53）有維基 |
| Blakey《Birdland Vol. 1》、B.B. King《Indianola》《Lucille》 | 刪「開場」 | 軌序 |
| Blakey《Jazz Corner》 | 刪「錄音室專輯擱到 2020 年才發行」 | 發行史雜項、壓字數 |
| Bad Brains | 鉤子改「原是學 Mahavishnu Orchestra 的爵士融合團，後來才轉向 hardcore 與 reggae」 | 鉤子加權 55.5 |
| Bad Bunny | 刪製作人名單句 | 非聲音、壓字數 |
| 其餘 | 壓字數刪次要子句（Pepper 原創曲、Rubinstein 偏好錄音室、Pablo Black Ark 經過等） | ≤240 |

其餘逐張四問無改，研究稿逐條對過：Brown 與 Silver 同台、五週前錄好的新曲、三動機開場、錄音室像現場、童謠改調式、日本巡演後、當天早上才知道、出獄後冷而乾、拉丁與 R&B 之外選弦樂、第三套夜曲、不著痕跡的 rubato、三錄波蘭舞曲、蕭邦非最拿手、德布西從一開始、首演羅馬三部曲、刪 118 小節、不彈藍調、團名與母土、最好的起點、十四五歲的 Mundell、兒時朋友 Clive Chin、Sex Pistols 不該坐著看、意外的魔法、國家錄音登記、藝術上最好、致詞被噓、火場搶琴、Mahavishnu 出身、海邊播放清單。30 張前四字互異。

### 上線（rw-023）

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-023.json`；30 鍵（全為非 CJK、原無 desc4）`wrangler@4 kv bulk put --remote` Success；回讀第一次 0/30（傳播延遲），約一分鐘後 **30/30 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 18 處。

## rw-024（30 張，經典度≥4：Bad Bunny、Bad Religion 2、Baden Powell、Bark Psychosis、Barry Guy／LJCO、Bathory、Bauhaus、BBC Radiophonic Workshop、Beastie Boys 2、Bessie Smith、Big Black 2、Big Daddy Kane 2、Big L 2、Big Pun、Big Star 3、Bijelo Dugme 2、Bill Evans 6）— r12

- 研究：3 支 Sonnet，WebSearch 8＋7＋10＝25 次；無 none。thin：Bad Bunny story、Bathory sound、Kane《Big Daddy Thing》story／sound、Big L 兩張 sound、Big Pun story、Bijelo Dugme 兩張 sound、Paris Concert sound。Pitchfork、AllMusic、Treble、Progarchives、Sputnik 403。
- **主線補查**（WebSearch 3 次＋curl Albumism、hiphopgoldenage，facts 標【主線補查】）：《It's a Big Daddy Thing》（Albumism 30 週年：Kane 自製為主、Prince Paul／Easy Mo Bee／Teddy Riley、〈Smooth Operator〉取樣拼法、Albert King 取樣）→ story／sound ok；《Lifestylez》（Albumism：D.I.T.C. 製作、〈M.V.P.〉DeBarge 取樣、Harlem 街頭陰沉語調）→ sound ok；《The Big Picture》（錄音地點、製作與客串陣容）→ sound 仍 thin，薄寫。
- 事實裁定：《Waltz for Debby》卡單 1964 是 Monica Zetterlund 合作盤年份，寫 1961 錄、1962 初發行；《Third/Sister Lovers》寫 1974 錄、1978 發行，不寫卡單 1987；Sister Lovers 名稱由來、Bitanga 改詞與封面被拒、Know What I Mean?「評論一致正面」不寫；Beastie Boys 808 只屬單曲不寫成整張、銷量與 Slayer 客串不寫；Baden Powell 不寫「五重奏」；Bark Psychosis 寫「post-rock 一詞在評論它時被用上、隨後流行」，不寫首創；BBC Radiophonic 製法寫成工作室慣用手法；Bessie Smith 不寫 Louis Armstrong 與封號；Bathory 不寫 clean vocals。
- 本批寫作層派工詞加「全文一定要有《》原文盤名、連盤名 ≤240」（rw-023 教訓），兩支交件都已含盤名。

### 主線審稿（2026-12-01，逐張 30 張，改 4 處，改動檔 `review-rw-024.json`）

| key | 改動 | 依據 |
|---|---|---|
| Bad Religion《No Control》 | 鉤子「每一軌」→「每個聲部」 | QA 雜項詞誤判；語意不變 |
| Bad Bunny《X 100PRE》 | 刪「開場是」 | 軌序 |
| Baden Powell《Tristeza on Guitar》 | 刪「十首裡六首自作」 | 軌數雜項 |
| Big Black《Atomizer》 | 「開場曲」→「有一首」 | 軌序 |

其餘逐張四問無改，研究稿逐條對過：trap 繞到 bachata、八天錄完、拆壓縮、標題憂傷彈得歡快、教堂 PA、圖形總譜由老師指揮、放慢加合唱、哥德刻板印象、軟木塞與收銀機、Zeppelin 鼓剪進饒舌、Mix Master Mike 入團、只有一架鋼琴、未錄先散、虛構的美國陰暗面、替 Biz 捉刀、快嘴與情聖、Harlem 139 街、a cappella 拼成、首張白金拉丁饒舌、仿 Lennon–McCartney、三人把吉他推前、只剩兩人、最後一張硬搖滾、國家英雄唱革命歌、LaFaro 十天後車禍、兩和弦〈Peace Piece〉、歌唱的聲音、Cannonball 想擺脫靈魂爵士、最後一組三重奏、輓歌與春天。30 張前四字互異。

### 上線（rw-024）

- KV：`kv-token-check` exit 0；舊值 `kv-before-rw-024.json`；30 鍵 `wrangler@4 kv bulk put --remote` Success；回讀 **30/30 一致**；`front-check` **前台 30/30 新稿**（CURATED 0）。
- onboarding manifest 同步 8 處。
- 本工作階段（r12）WebSearch 合計約 73 次（研究層 rw-023 41、rw-024 25，主線 7）。

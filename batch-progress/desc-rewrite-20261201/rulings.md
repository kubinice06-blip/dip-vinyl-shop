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

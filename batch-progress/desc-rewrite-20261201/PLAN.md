# 一般卡簡介重寫（desc-rewrite-20261201，批名 rw-XXX）

11-18 重判（`batch-progress/desc-retriage-20261118/`，`summary.md`、`retriage.json`）把 11-17 第 0 步的 rewrite 級 13711 張重新分成 **severe 51／rewrite 9874／polish 3530／keep 256**。
rewrite 的主因是**沒寫聲音**（codes 含 3，9815 張）與**主體不是專輯**（codes 含 8，4684 張：講廠牌、人員、單曲、銷量）。
本線做 severe＋rewrite（9925 張），**先做經典度 ≥4 的 5576 張**（severe 21＋rewrite 5555），經典度 ≤3 的 4349 張之後再定；polish 另案（不上網，寫作層直接改稿）。

做法完全照剛收尾的嚴重簡介線（`batch-progress/desc-severe-20261117/`，2963 張已上線）：研究 → 寫作（鉤子開頭）→ 主線審 → 上 KV。
**規則以 `desc-tools/prompts/general-desc-base.md` 為準**（含 11-18「以專輯為主，不是廠牌」）；語氣、格式、審稿四問沿用 `apex-desc-base.md`；鉤子形式照 `hook-base.md`「對每張」第 2 點；原聲帶照 `writer-base.md` 原聲帶節。


## 全線小結（2026-12-04 15:10 台北，r103 收尾）

- **經典度≥4 全線完成**：rw-001～rw-186 共 186 批全部 ✅，**上線 5576 張**（前台抽驗 5576/5576 新稿；無留置）。
- **薄寫**：約 740 張（依分批表各批「薄寫」註記粗計，含單塊薄寫與無聲音／故事段；逐批明細見 `rulings.md`）。
- **CURATED 覆蓋**：0 張（186 批 front-check 都沒有被 CURATED_DESCS 蓋住的卡）。
- **待店主處理**（全是 seed 欄位，本線不動 seed）：
  - 年份疑誤 15 張：宮間《New Herd》1969→1974？（rw-010）、鈴木良雄《Touch of Rain》1985→1986？（rw-017）、陳小雲《舞女》1984→1985？（rw-018）、Chirping Crickets 1962→1957？（rw-026）、Kubišová《Songy a balady》1970→1969？（rw-048）、Summer Babe 1993 實為 1991 單曲（rw-053）、Mravinsky 蕭五 1992 是發行年／錄音 1983–84（rw-068）、Byron Janis《The Mercury Masters》1962 實為 2023 盒裝（rw-086）、Cecil Taylor《Olu Iwa》1994→1986／87？（rw-088）、de Peyer & Amadeus《Mozart: Clarinet Quintet》1968→1975／76？（rw-108）、Hank Williams《Hank Williams Sings》1952→1951？（rw-111）、Kim Jung Mi《Now》1968 實為 1973（rw-125）、Mazhar ve Fuat 1971→1973？（rw-135）、Four Tops《Reach Out》1971→1967？與 Great Jazz Trio《At the Village Vanguard》1978→1977？（rw-168）。
  - 重複卡 2 組：Isaac Hayes《Shaft》＝《Shaft: Music From the Soundtrack》（rw-040）；《Dictionary of Soul》兩張（rw-053）。
- **經典度≤3 尚未處理**：`retriage.json` 裡 severe／rewrite 且經典度≤3 的 **4349 張**（severe 30＋rewrite 4319；全部仍在 seed、無 tier），待店主決定是否開線。polish 3530 張另由 `desc-polish-20261201` 做完，2026-12-24 起改由 `desc-plain-20261224` 重查。

## 和 severe 線的差別

- 舊簡介**不是全錯**：已有的好鉤子、好句子與事實，研究層查到出處就可以沿用；研究重點補「**這張專輯是什麼**」與「**聽起來怎樣**」（sound 至少 3 條具體的）。
- 廠牌沿革、品番、人員異動、單曲榜位、銷量、發行日到日不再佔篇幅；整篇以這張專輯為主。
- 查不到專輯層級資料的卡**拿掉雜項薄寫上線、不留置**（severe 線 delayde 前例）。
- Discogs API（`api.discogs.com/masters/<id>`、`/releases/<id>` 的 notes 欄）不吃搜尋額度、不會 403，是冷門盤的主要突破口（sd-hold-6 前例）。

## 範圍與切批

`retriage.json` 裡 grade ∈ {severe, rewrite}、經典度 ≥4、2026-12-01 仍在 seed 且無 tier 的一般卡：**5576 張 → 186 批**（每批 30，最後一批 26）。
順序：**中日韓台**（藝人或盤名有 CJK 字，575 張，rw-001～rw-020 前段）→ 其餘（5001 張）；同類內同一藝人聚在一起（藝人以其最高經典度排前，再依藝人名）。
各批 key 在 `batches.json`；11-18 當下的現行簡介與重判理由在 `rewrite-descs.json`（卡單產生時改取 KV desc2 即時值）。切批工具 `tools/cut.mjs`。

## 每一批（30 張）

1. **卡單**：`node batch-progress/desc-rewrite-20261201/tools/rw.mjs cards rw-XXX` → `desc-tools/batches/cards/rw-XXX-cards.json`（含現行簡介、`triageReason`）。
2. **研究層** 3 支 Sonnet 各 10 張（a＝1–10、b＝11–20、c＝21–30），派工詞 `prompt-research.md`（代入 {BATCH}{FROM}{TO}{G}，另加本組特注）→ `desc-tools/batches/research/rw-XXX-{a,b,c}.json`。
   每做完 3 張寫進輸出檔；已有內容就接續。每支 WebSearch 上限 15 次。
3. **主線補查**：研究稿 story 或 sound 標 thin／none 的卡，主線再補查一次（extended 搜尋、商品頁、Discogs API），facts 標【主線補查】。
4. **寫作層** 2 支 Opus 各 15 張，派工詞 `prompt-writer.md`（{EXTRA} 放本批特注）→ `desc-tools/batches/output/rw-XXX-out-{1,2}.json`。每寫完 5 張寫進輸出檔；已有內容就接續。
5. **機器 QA**：`rw.mjs qa rw-XXX`（字數 180–240／薄寫 150、簡體、半形標點、軌序／曲長／盤號、鉤子加權 ≤50、前四字互異、鉤子禁詞與雜項、fix-spacing）。0 問題才往下。
6. **主線逐張審稿**（不派子代理），照 general-desc-base 第四節；改動檔 `review-rw-XXX.json`，`node …/tools/apply-review.mjs rw-XXX …/review-rw-XXX.json`；紀錄寫進本目錄 `rulings.md` 的該批「主線審稿」段。
7. **上 KV**：`node scripts/kv-token-check.mjs` exit 0 才寫。`rw.mjs before` → `rw.mjs bulk` → `npx -y wrangler@4 kv bulk put publish-stage/kv-rw-XXX-20261201.json --namespace-id 5f65e74b17d644b68a3f542b08a5c105 --remote`（親眼看到 Success）→ `rw.mjs verify`（逐字一致）→ `node …/tools/front-check.mjs rw-XXX`（前台；CURATED_DESCS 蓋住的列「待店主處理」）→ `rw.mjs manifest rw-XXX --write`。
   一律寫 desc2；原本有 desc4 或 CJK 卡同步寫 desc4。

## 工作階段分配

- 第一個工作階段（s1）：建線＋rw-001、rw-002。
- 之後協調端一次開 4 個工作階段，各領兩批（批號寫在派工詞），從分批表第一個沒標工作階段的批往下領。
- 每個工作階段做 2 批就收工：本檔分批表標結果、`PROJECT_MEMORY.md` 最上方追加一筆、逐一 git add、merge origin/main（衝突兩邊都留）、開 PR、自己合併。不訂閱 PR、不排 check-in。
- 併行：同時最多兩批在飛（前一批寫作時才開下一批研究），尖峰 6 支。WebSearch 整個工作階段共用 200 次（研究層每批約 45，主線補查約 10–15）。
- 容器會重啟：派子代理一律加「每做完 N 筆寫進輸出檔」「輸出檔已有內容就接續」。
- 硬規則：UA 一律 `dip-vinyl-shop/1.0 (+https://dipvinyl.tw)`，不放 email；子代理不碰 git、KV、seed、PROJECT_MEMORY。

## 分批表

| 批 | 範圍 | 張數 | 工作階段 | 狀態 |
|---|---|---:|---|---|
| rw-001 | 中日韓台（2814 … 久石譲） | 30 | s1 | ✅ 上線 30（前台 30；無留置；主線補查 金字塔、ハウル、トトロ 等；リスペクト 薄寫；CURATED 0） |
| rw-002 | 中日韓台（久石譲 … 朴樹） | 30 | s1 | ✅ 上線 30（前台 30；無留置；主線補查 Chrono Cross、愛情萬歲；人生海海、吻別、神的遊戲 薄寫；CURATED 0） |
| rw-003 | 中日韓台（松田聖子 … 荒井由実） | 30 | s2 | ✅ 上線 30（前台 30；無留置；主線補查 勝訴ストリップ、唱遊、紀曉君、匆匆；SUPREME、Squall、都市觸覺 I、未來的主人翁 聲音薄寫；CURATED 0） |
| rw-004 | 中日韓台（蔡琴 … 9m88） | 30 | s2 | ✅ 上線 30（前台 30；無留置；主線補查 1976、9m88、Blow Up、陳達、此情可待；蔡琴老歌、方向感、許冠傑 5 張 薄寫；CURATED 0） |
| rw-005 | 中日韓台（Aaron Copland … Nai-Yuan Hu 胡乃元） | 30 | s3 | ✅ 上線 30（前台 30；無留置；主線補查 LU1、Leo王、hello nico、樂典06、黒船 等；鄉愁三調、中華兒童歌謠 薄寫；CURATED 0） |
| rw-006 | 中日韓台（OGRE YOU ASSHOLE … ジョージ大塚クインテット） | 30 | s3 | ✅ 上線 30（前台 30；無留置；主線補查 蕭泰然、THE BACK HORN、中国火Ⅰ、三階建の詩、Sea Breeze；中国火Ⅰ 薄寫；CURATED 0） |
| rw-007 | 中日韓台（ジョージ大塚トリオ … 仙杜拉） | 30 | s4 | ✅ 上線 30（前台 30；無留置；主線補查 Page 1、コザ dabasa、三上寛、Such A Funky Thang!、把我換成你；Big Four、YUNTA、TAKE OFF、全曲集 薄寫；CURATED 0） |
| rw-008 | 中日韓台（以莉·高露 … 周華健） | 30 | s4 | ✅ 上線 30（前台 30；無留置；主線補查 單飛、舟唄、白鴿、完美小姐、割れた鏡；花心、割礼、加川良 薄寫；CURATED 0） |
| rw-009 | 中日韓台（周雲蓬 … 姫神） | 30 | r5 | ✅ 上線 30（前台 30；無留置；主線補查 唄ウムイ、夕陽武士《風》；祝い酒 無聲音段、嘉手苅 2／坂田明 3 等薄寫；CURATED 0） |
| rw-010 | 中日韓台（孫燕姿 … 山下洋輔トリオとブラス12） | 30 | r5 | ✅ 上線 30（前台 30；無留置；主線補查 宇宙人同名、我要的幸福；おもいで酒 無聲音段；**待店主處理：宮間《New Herd》seed 年份 1969 疑為 1974**；CURATED 0） |
| rw-011 | 中日韓台（山口百恵 … 新褲子） | 30 | r6 | ✅ 上線 30（前台 30；無留置；主線補查 張亞東、廿四味、康士坦、左小祖咒；崔萍、張露、指南針、為妳鍾情 薄寫；CURATED 0） |
| rw-012 | 中日韓台（方大同 … 梅艷芳） | 30 | r6 | ✅ 上線 30（前台 30；無留置；主線補查 梅艷芳、梁靜茹 2、桑布伊、林強、ユーミン 3；梁靜茹 2、梅艷芳 聲音薄寫；CURATED 0） |
| rw-013 | 中日韓台（梅艷芳 … 渡辺貞夫 & チャーリー・マリアーノ） | 30 | r7 | ✅ 上線 30（前台 30；無留置；主線補查 Shibuyan、Silence、明室、比屋定、沢田 等；CURATED 0） |
| rw-014 | 中日韓台（渡辺香津美 … 生祥樂隊） | 30 | r7 | ✅ 上線 30（前台 30；無留置；主線補查 霧島、紡織人、愚者、生活向上、進擊 等；臭死了 薄寫；CURATED 0） |
| rw-015 | 中日韓台（田中フミヤ … 老王樂隊） | 30 | r8 | ✅ 上線 30（前台 30；無留置；主線補查 艷陽天、Satin Doll、赤花、化物語、Trace、眼鏡蛇、Pacific、青春鳥王；美黛 無聲音段、紫薇、白虹、田中 Vol. 1、羅文 2 薄寫；CURATED 0） |
| rw-016 | 中日韓台（聲子蟲 … 蛋堡 Soft Lipa） | 30 | r8 | ✅ 上線 30（前台 30；無留置；主線補查 小宇宙、Winter Sweet、踩腳踏車、脫拉庫、上海灘；脫拉庫、葉啟田、葉蒨文 2、蕭亞軒、蘇芮 等聲音薄寫；CURATED 0） |
| rw-017 | 中日韓台（裝咖人 … 鈴木良雄） | 30 | r9 | ✅ 上線 30（前台 30；無留置；主線補查 趙一豪、生命之環、Gold Digger、Sea Breeze、咒語 等；長江水 薄寫；**待店主處理：鈴木良雄《Touch of Rain》seed 年份 1985 疑為 1986**；CURATED 0） |
| rw-018 | 中日韓台（閃靈 … 頭脳警察） | 30 | r9 | ✅ 上線 30（前台 30；無留置；主線補查 東邪西毒、Sunglow、華盛頓砍倒櫻桃樹、我是雷光夏 等；天蠶變、陳慧嫻 2 等聲音薄寫；**待店主處理：陳小雲《舞女》seed 年份 1984 疑為 1985**；CURATED 0） |
| rw-019 | 中日韓台（顧媚 … 산울림） | 30 | r10 | ✅ 上線 30（前台 30；無留置；主線補查 黃小楨、黃鶯鶯、黃乙玲、불림소리；黃乙玲、黃鶯鶯、불림소리 聲音薄寫；CURATED 0） |
| rw-020 | 中日韓台＋經典度≥4（신해경 … Aesop Rock） | 30 | r10 | ✅ 上線 30（前台 30；無留置；主線補查 Lagaan、Black Secret Technology；한영애、이승환 聲音薄寫；CURATED 0） |
| rw-021 | 經典度≥4（Aesop Rock … Anderson .Paak） | 30 | r11 | ✅ 上線 30（前台 30；無留置；主線補查 Jamal《At the Pershing》、Alcest、Talking Timbuktu；Cortot、Amália 2、Billion Dollar Babies 聲音薄寫；CURATED 0） |
| rw-022 | 經典度≥4（Anderson .Paak … Aretha Franklin） | 30 | r11 | ✅ 上線 30（前台 30；無留置；Cluytens《安魂曲》無故事段、Straight From the Heart／Doráti 2 薄寫；CURATED 0） |
| rw-023 | 經典度≥4（Art Blakey and the Jazz Messengers … Bad Bunny） | 30 | r12 | ✅ 上線 30（前台 30；無留置；主線補查 Bad Brains、This Is Augustus Pablo、Toscanini 英雄；英雄 1953、Michelangeli 馬祖卡 薄寫；寫作層 22 張漏《》盤名，主線補；CURATED 0） |
| rw-024 | 經典度≥4（Bad Bunny … Bill Evans） | 30 | r12 | ✅ 上線 30（前台 30；無留置；主線補查 Big Daddy Thing、Lifestylez、Big Picture；Big Picture、Pljuni、Paris Concert 聲音薄寫；Waltz for Debby 卡單 year 1964 實為 1962、Third 1987 為再發年（未改年份欄）；CURATED 0） |
| rw-025 | 經典度≥4（Bill Withers … Bob Marley & The Wailers） | 30 | r13 | ✅ 上線 30（前台 30；無留置；主線補查 Red、Piano Man、McTell 2、Legend；CURATED 0） |
| rw-026 | 經典度≥4（Bob Marley & The Wailers … Bunny Wailer） | 30 | r13 | ✅ 上線 30（前台 30；無留置；主線補查 Brygada Kryzys、Buffalo Springfield、Blackheart Man；Brygada Kryzys、Genius of Bud Powell、Buldožer 聲音薄寫；**待店主處理：Chirping Crickets seed 年份 1962 疑為 1957**；CURATED 0） |
| rw-027 | 經典度≥4（Bunny Wailer … Cerrone） | 30 | r14 | ✅ 上線 30（前台 30；無留置；《Protest》聲音薄寫；Figaro、Kleiber Schubert、Super Flight 等依研究稿薄寫單塊；CURATED 0） |
| rw-028 | 經典度≥4（Cerrone … Chick Corea） | 30 | r14 | ✅ 上線 30（前台 30；無留置；Munch 3、Christian、Risqué 故事薄寫，Haden、In Color、CTA 聲音薄寫；CURATED 0） |
| rw-029 | 經典度≥4（Chris McGregor's Brotherhood of Breath … Creedence Clearwater Revival） | 30 | r15 | ✅ 上線 30（前台 30；無留置；主線補查 A Rush of Blood、Be；Sabda Alam、City、Les Misérables、Les Troyens 聲音薄寫；CURATED 0） |
| rw-030 | 經典度≥4（Creedence Clearwater Revival … David Bowie） | 30 | r15 | ✅ 上線 30（前台 30；無留置；主線補查 Two Sevens Clash、Enter、Conference of the Birds；Sukces、CCR 同名首作 聲音薄寫；Blackstar 卡單年 2015 實為 2016 發行（未改 seed）；CURATED 0） |
| rw-031 | 經典度≥4（David Bowie … Dick Lee） | 30 | r16 | ✅ 上線 30（前台 30；無留置；主線補查 Dick Lee；Murray Octet 2、Deicide、Innovator、Go 故事薄寫；CURATED 0） |
| rw-032 | 經典度≥4（Dinosaur Jr. … Dusko Goykovich） | 30 | r16 | ✅ 上線 30（前台 30；無留置；主線補查 Ellington & Coltrane、Belgrade Blues、Jolene、Kakusei；Kakusei 無故事段、Belgrade Blues、Jolene 薄寫；CURATED 0） |
| rw-033 | 經典度≥4（Duster … Eminem） | 30 | r17 | ✅ 上線 30（前台 30；無留置；主線補查 Emerson 巴爾托克、Falso Brilhante；Emerson 巴爾托克、Ella in Berlin 聲音薄寫、Wolf: Lieder 身分釘不到寫成泛稱；CURATED 0） |
| rw-034 | 經典度≥4（Enrico Caruso … Fela Kuti） | 30 | r17 | ✅ 上線 30（前台 30；無留置；主線補查 Failure、Exodus、At Last!、Zombie、Cutterpillow；Chicago Solo、Our Latin Thing 聲音薄寫；Caruso 兩張廠牌釘不到泛稱全集；CURATED 0） |
| rw-035 | 經典度≥4（Fela Kuti … Fritz Reiner） | 30 | r18 | ✅ 上線 30（前台 30；無留置；主線補查 Un homme et une femme、Getting Ready、Beasts；Beasts、I.T.T.、Freddy King Sings 聲音薄寫；CURATED 0） |
| rw-036 | 經典度≥4（Fritz Reiner … Gentle Giant） | 30 | r18 | ✅ 上線 30（前台 30；無留置；主線補查 13 Songs、Ropin' the Wind；Wunderlich《詩人之戀》聲音薄寫；CURATED 0） |
| rw-037 | 經典度≥4（Gentle Giant … Ginette Neveu） | 30 | r19 | ✅ 上線 30（前台 30；無留置；Great Jazz Standards、Delerue《Le Mépris》、Szell 貝九 薄寫；CURATED 0） |
| rw-038 | 經典度≥4（Goblin … Helloween） | 30 | r19 | ✅ 上線 30（前台 30；無留置；主線補查 Haris Alexiou；Alexiou、Guy Clark、Anda、Aerial Ballet 聲音薄寫；CURATED 0） |
| rw-039 | 經典度≥4（Henryk Górecki … Horace Silver） | 30 | r20 | ✅ 上線 30（前台 30；無留置；主線補查 Rosenkavalier、Jody Grind；卡拉揚 7 張故事、Serenades、Silver 4 張、The Piano 聲音薄寫；New Faces New Sounds 卡單年 1953 實為 1952 錄（未改 seed）；CURATED 0） |
| rw-040 | 經典度≥4（Hugh Mundell … Jacques Brel） | 30 | r20 | ✅ 上線 30（前台 30；無留置；主線補查 Time and Place、AmeriKKKa's Most Wanted；Paganini、Berg、Les Marquises、Truck Turner 薄寫；**待店主處理：Isaac Hayes《Shaft》與《Shaft: Music From the Soundtrack》是同一張原聲、卡池重複**；CURATED 0） |
| rw-041 | 經典度≥4（Jacques Brel … Jerry Lee Lewis） | 30 | r21 | ✅ 上線 30（前台 30；無留置；主線補查 Surrealistic Pillow、Volunteers、Fiddler、Brel；The Pearls、She Loves Me、Brel、Carr 聲音薄寫；CURATED 0） |
| rw-042 | 經典度≥4（Jerry Lee Lewis … John Coltrane） | 30 | r21 | ✅ 上線 30（前台 30；無留置；主線補查 Crescent；Operatic Arias、Mediterráneo、Bach《Concerti》聲音薄寫；CURATED 0） |
| rw-043 | 經典度≥4（John Coltrane … Jule Styne） | 30 | r22 | ✅ 上線 30（前台 30；無留置；主線補查 Screaming for Vengeance、Stained Class、Tábua de Esmeralda、At San Quentin；Bitter Tears、Juan Gabriel 2 張、Himig Natin、Venham mais cinco 聲音薄寫；CURATED 0） |
| rw-044 | 經典度≥4（Julius Eastman … Keith Jarrett, Gary Peacock, Jack DeJohnette） | 30 | r22 | ✅ 上線 30（前台 30；無留置；主線補查 Standards Vol. 1、Kantata Takwa、Cabaret；Kryl 3 張、Dogon A.D.、Starwheel 聲音精簡；CURATED 0） |
| rw-045 | 經典度≥4（Keith Jarrett, Gary Peacock, Jack DeJohnette … Laurie Anderson） | 30 | r23 | ✅ 上線 30（前台 30；無留置；主線補查 GKMC、DAMN.、GNX；Koffi、Koes 3 張、Zimerman、"Them"、Alive! 薄寫；CURATED 0） |
| rw-046 | 經典度≥4（LCD Soundsystem … Ludovic Morlot） | 30 | r23 | ✅ 上線 30（前台 30；無留置；主線補查 Carter III、Simple Dreams、Heart Like a Wheel；Konitz、Loso、三大男高音、Swiss Movement 薄寫；Brigadoon／Camelot 中文名查不到只用原名；CURATED 0） |
| rw-047 | 經典度≥4（Ludwig van Beethoven … Maná） | 30 | r24 | ✅ 上線 30（前台 30；無留置；主線補查 Paêbirú；Fidelio、貝三協、Nocny patrol、Street Survivors、Mahmoud Ahmed 2、Sueños Líquidos 薄寫；貝多芬 5 張作品卡只寫作品；CURATED 0） |
| rw-048 | 經典度≥4（Marc-André Hamelin … Maurizio Pollini） | 30 | r24 | ✅ 上線 30（前台 30；無留置；主線補查 Kubišová；Kubišová、Lisbon Traviata、Ballo、Schoenberg 聲音薄寫；**待店主處理：Kubišová《Songy a balady》seed 年份 1970 疑為 1969**；CURATED 0） |
| rw-049 | 經典度≥4（Maurizio Pollini … Michael Jackson） | 30 | r25 | ✅ 上線 30（前台 30；無留置；主線補查 Rust in Peace、Pollini；Pollini、Sing Me Back Home、Homenaje、Traigo、Cinquième As 聲音薄寫；CURATED 0） |
| rw-050 | 經典度≥4（Michael Jackson … MISIA） | 30 | r25 | ✅ 上線 30（前台 30；無留置；主線補查 EndSerenading、Got to Be There；Got to Be There 聲音薄寫；CURATED 0） |
| rw-051 | 經典度≥4（MISIA … Nick Cave and the Bad Seeds） | 30 | r26 | ✅ 上線 30（前台 30；無留置；主線補查 MISIA、Black Star；Moderndog 首張聲音薄寫，Signals、Perahia、Freire 故事薄寫；CURATED 0） |
| rw-052 | 經典度≥4（Nick Drake … Oscar Peterson） | 30 | r26 | ✅ 上線 30（前台 30；無留置；主線補查 Contradiction、Skin Tight；Omega《10000 lépés》聲音薄寫；Nujabes 本名更正瀬葉淳；Harnoncourt「The Symphonies」實為第四、五號；CURATED 0） |
| rw-053 | 經典度≥4（Otis Redding … Pet Shop Boys） | 30 | r27 | ✅ 上線 30（前台 30；無留置；主線補查 Pankrti、Pata Negra；Immortal、Klemperer Mahler 2／Brahms 1、Casals、Summer Babe、Pentagram 2 薄寫；**待店主處理：《Dictionary of Soul》重複卡兩張；Summer Babe seed 年份 1993 實為 1991 單曲**；CURATED 0） |
| rw-054 | 經典度≥4（Pharoahe Monch … Randy Newman） | 30 | r27 | ✅ 上線 30（前台 30；無留置；主線補查 Longhair、Possessed、Webern；Webern 聲音薄寫、Fournier／Kempff、Little Criminals 薄寫；Webern seed 年 1970 疑為 1978 發行（未改）；CURATED 0） |
| rw-055 | 經典度≥4（Randy Travis … Rush） | 30 | r28 | ✅ 上線 30（前台 30；無留置；主線補查 Shleep、First Take、Every Picture、南太平洋、Siren、Country Life、Lifeline、真善美、Alcachofa；Always & Forever、真善美 聲音薄寫，Vibrations 故事薄寫；CURATED 0） |
| rw-056 | 經典度≥4（Ryuichi Sakamoto, David Byrne and Cong Su … Selena） | 30 | r28 | ✅ 上線 30（前台 30；無留置；主線補查 Scott 3、Scott 4、Amen、Soul Men、Search；Search 2 張、Portrait of a Legend、Twistin'、Mr. Scarface Is Back 聲音薄寫；CURATED 0） |
| rw-057 | 經典度≥4（Selena … Sonny Clark） | 30 | r29 | ✅ 上線 30（前台 30；無留置；主線補查 Beneath the Remains、Sounds of Silence、S&G 精選輯、Go-Go、Make It Happen、Cindai；Rattle《Mahler 2》聲音薄寫；Canción Animal 製作人更正 Cerati／Bosio；CURATED 0） |
| rw-058 | 經典度≥4（Sonny Clark … Supertramp） | 30 | r29 | ✅ 上線 30（前台 30；無留置；主線補查 Hotter than July、Signed Sealed & Delivered、Herbman Hustling；Bitter Sweet、Live Loving 聲音薄寫；Space Is the Place 非原聲帶；Heliocentric Vol. 1 卡單 1992 為再發年（未改 seed）；CURATED 0） |
| rw-059 | 經典度≥4（Supertramp … The Bats） | 30 | r30 | ✅ 上線 30（前台 30；無留置；主線補查 Speaking in Tongues、folklore、Embalo；Appassionata 不釘錄音、Prokofiev 7、Schumann Fantasie、Takács、NTM《1993》、Stop Making Sense 聲音薄寫；Schumann Fantasie 舊稿「布拉格之春」改為 1959 布拉格 Rudolfinum；CURATED 0） |
| rw-060 | 經典度≥4（The Beatles … The Go-Betweens） | 30 | r30 | ✅ 上線 30（前台 30；無留置；A Hard Day's Night 聲音薄寫；Magical Mystery Tour 寫成美版 LP＋英國雙 EP 一句；CURATED 0） |
| rw-061 | 經典度≥4（The Hilliard Ensemble … The Pretty Things） | 30 | r31 | ✅ 上線 30（前台 30；無留置；主線補查 Labcabincalifornia、Muswell Hillbillies、Zenyatta；Zenyatta 聲音薄寫，Pérotin、Ockeghem、Liar 故事薄寫；Ockeghem 實為 EMI Reflexe 非 ECM；CURATED 0） |
| rw-062 | 經典度≥4（The Prodigy … Thelonious Monk） | 30 | r31 | ✅ 上線 30（前台 30；無留置；主線補查 After Hours、Tim、Let It Be、Things Fall Apart、Mighty Love、Soul Folk、It's Monk's Time；Let It Be、Tim 聲音薄寫，Out of Our Heads、Mighty Love、Soul Folk、It's Monk's Time 故事薄寫；CURATED 0） |
| rw-063 | 經典度≥4（Thelonious Monk … Tracy Chapman） | 30 | r32 | ✅ 上線 30（前台 30；無留置；主線補查 D.o.A、In Extremis、Tracy Chapman、Millions、Todos os Olhos；TLC 首作、Tom Zé 首作 聲音薄寫；CURATED 0） |
| rw-064 | 經典度≥4（Transsylvania Phoenix … Various Artists） | 30 | r32 | ✅ 上線 30（前台 30；無留置；主線補查 Replicas、War、Pre-Millennium Tension、Indestructible Beat；Tighten Up 2、Natty Rebel、Lifun、Hazehi Laylaty、House Sound 薄寫；CURATED 0） |
| rw-065 | 經典度≥4（Various Artists … Various Artists） | 30 | r33 | ✅ 上線 30（前台 30；無留置；主線補查 Éthiopiques 1、Easy Rider、午夜牛郎、霸道橫行、Grease、Tresor II、Laos；Tresor II、Laos、Iron Muse、Matrix、Grease 聲音薄寫；12 張補《》；Éthiopiques 1 卡單年 1997 實為 1998（未改 seed）；CURATED 0） |
| rw-066 | 經典度≥4（Various Artists … Wayne Shorter） | 30 | r33 | ✅ 上線 30（前台 30；無留置；主線補查 Parra《Canciones reencontradas》；Vasco 2、Parra、Horowitz 1965／柴可夫斯基、Honky Tonk Heroes 聲音薄寫；Éthiopiques 10 卡單年 2001 實為 2002（未改 seed）；CURATED 0） |
| rw-067 | 經典度≥4（Wayne Shorter … XTC） | 30 | r34 | ✅ 上線 30（前台 30；無留置；主線補查 Chairs Missing、Black Sea、All Seeing Eye、綠專輯、Whitney 首張、Wiley、Kempff 全集；Bruckner 1944、Kempff 舒曼、Médée、Indes galantes 薄寫；CURATED 0） |
| rw-068 | 經典度≥4（Yazoo … 2NE1） | 30 | r34 | ✅ 上線 30（前台 30；無留置；主線補查 Οδός Ονείρων、Pop Mechanics、ไมโคร；1000 Eyes《Duality》薄寫 172、Μικρούτσικος、Mravinsky 5、Пугачёва、ไมโคร 2 等聲音薄寫；**待店主處理：Mravinsky 蕭五 seed 年份 1992 是發行年、錄音 1983–84**；CURATED 0） |
| rw-069 | 經典度≥4（311 … Academy of St Martin in the Fields Chamber Ensemble） | 30 | r35 | ✅ 上線 30（前台 30；無留置；主線補查 Abbey Lincoln、Ab-Soul；702、A Filetta、Ibrahim《Africa》、Abdel Halim、ASMF Mendelssohn 薄寫；A Silver Mt. Zion 盤名 86 字無《》留殘；Discogs API 本日 401；CURATED 0） |
| rw-070 | 經典度≥4（Accept … Alan Hawkshaw / Keith Mansfield） | 30 | r35 | ✅ 上線 30（前台 30；無留置；主線補查 Picking Up the Pieces；Aisha、AKLO、Picking Up the Pieces 薄寫，Boult Enigma／After 7 聲音薄寫；Boult Enigma 是 1962 World Record Club 版非 EMI；CURATED 0） |
| rw-071 | 經典度≥4（Alan Hovhaness … Alkaline Trio） | 30 | r36 | ✅ 上線 30（前台 30；無留置；主線補查 Goyescas、Iberia、Love's Deep Ocean、Ghosts、Brendel Schubert、Más、Witches' Brew、Shree Rag；Deller《Dido》、Brendel Diabelli 聲音薄寫；CURATED 0） |
| rw-072 | 經典度≥4（All Saved Freak Band … Anathema） | 30 | r36 | ✅ 上線 30（前台 30；無留置；主線補查 Mind Transplant、Essence of Mystery、Altan Urag；Altan Urag、Amadeus 五重奏、ANARCHY 聲音薄寫；Éthiopiques 9 seed 年 2000 疑為 2001（未改）；CURATED 0） |
| rw-073 | 經典度≥4（Anathema … Anthony Braxton） | 30 | r37 | ✅ 上線 30（前台 30；無留置；主線補查 Answer to Remember、Andy Stott、Black Diamond、Anathema；Parghel 薄寫，Cyrille、Kurylewicz、Andy Williams、Mutter 聲音薄寫；Parghel 卡年 1993 疑為 1994、Cyrille 1983 疑為 1982（未改 seed）；CURATED 0） |
| rw-074 | 經典度≥4（Anthony Braxton … Arditti Quartet） | 30 | r37 | ✅ 上線 30（前台 30；無留置；主線補查 Guia、Venditti、Popkiller；Arditti 三塊、Arcana、Zambujo、Archive、Mairena 薄寫；寫作層前半漏《》主線補 14 張；CURATED 0） |
| rw-075 | 經典度≥4（Arditti Quartet … Astral Projection） | 30 | r38 | ✅ 上線 30（前台 30；無留置；主線補查 Hopes and Fears、Libertango、Dancing Galaxy；Guerrero、Arecibo、Fiedler、Asin《Himig》、ASKII、Adiós Nonino 薄寫；CURATED 0） |
| rw-076 | 經典度≥4（Astrud Gilberto … Baby Face Willette） | 30 | r38 | ✅ 上線 30（前台 30；無留置；主線補查 Astrud Gilberto、Aya RL、Memleketim；B.P. Convention、Memleketim 無聲音段，Hulet、En Trance、Aura、Auto-Mod、Attica Blues 薄寫；CURATED 0） |
| rw-077 | 經典度≥4（Baby Huey … Barry White） | 30 | r39 | ✅ 上線 30（前台 30；無留置；主線補查 Improvisations、Not Fragile、Icon Is Love；Choirboys Gas、Far East 薄寫，Banyen、Streisand 2、Utility 聲音薄寫，Barbecue Bob、Blue Record、Ithaca 故事薄寫；CURATED 0） |
| rw-078 | 經典度≥4（Barış Manço … Bert Jansch） | 30 | r39 | ✅ 上線 30（前台 30；無留置；主線補查 Jamboree、Human Patterns、B.G. in Hi-Fi、Don't Play That Song!、Soul Stirrin'；Bergendy 薄寫 180，Bersarin、Bennie Green 故事、Zimmermann、Berlin 聲音薄寫；Herrmann《北西北》是 1979 Laurie Johnson 重錄；CURATED 0） |
| rw-079 | 經典度≥4（Betty Davis … Bilal） | 30 | r40 | ✅ 上線 30（前台 30；無留置；主線補查 Big Ass 2、Betty Wright 3；Bhaskara、Bhimsen Joshi、Broonzy Folk Songs 薄寫，Big Ass 2、Return of 4Eva、Danger High Voltage 聲音薄寫；Betty Wright Live 觀眾聲疑疊錄、寫「標為現場」；CURATED 0） |
| rw-080 | 經典度≥4（Bill Callahan … Bismillah Khan） | 30 | r40 | ✅ 上線 30（前台 30；無留置；主線補查 Black Saint、Billy Paul、Fourth World、Bim Sherman 2、Bill Fay、LaBounty；Bismillah Khan、Binder Quintet 薄寫，Bill Monroe 聲音薄寫；Nilsson 兩張非 Decca（RCA／EMI）；KV 首送未生效、重送後一致；CURATED 0） |
| rw-081 | 經典度≥4（Björk … Bloodstone） | 30 | r41 | ✅ 上線 30（前台 30；無留置；主線補查 BS&T、Bloodstone、Blind Guardian、Blackstreet、Black Roots、Black Infinity；Black Infinity、Black Kray、Black Roots 薄寫，Blind Guardian 聲音薄寫；CURATED 0） |
| rw-082 | 經典度≥4（Blossom Dearie … Bobby Womack） | 30 | r41 | ✅ 上線 30（前台 30；無留置；主線補查 BoA、Blue Magic、Secret Treaties、Dreamer、Across 110th Street；Dreamer、Post-Motown Bop、Across 110th Street 聲音薄寫；His California Album 卡單 genres 疑誤（未改）；CURATED 0） |
| rw-083 | 經典度≥4（bodyslam … Boyz II Men） | 30 | r42 | ✅ 上線 30（前台 30；無留置；主線補查 Boney M.、Sunset Mission、Bola、bohemianvoodoo；Bonanza Banzai 2 張、bohemianvoodoo、Bong Peñera、Bootsy 3 張 薄寫；Martinů 6 錄音版本釘不到只寫作品；CURATED 0） |
| rw-084 | 經典度≥4（BOØWY … Brown Eyed Soul） | 30 | r42 | ✅ 上線 30（前台 30；無留置；主線補查 Breakbot、Science Fiction、Brides of Funkenstein、Fontaine、Brown Eyed Soul；BrandNew Sunset 薄寫，Brandy、Fassie 2、Wasteland、Brides、Brown Eyed Soul 聲音薄寫；CURATED 0） |
| rw-085 | 經典度≥4（Bruno Mars … Burning Spear） | 30 | r43 | ✅ 上線 30（前台 30；無留置；主線補查 jupiter、There's Nothing Wrong With Love、M 144；Budapest《Haydn Quartets》薄寫 173，Buddy Rich、Bun B、Bunk Johnson、Burnin Red Ivanhoe 聲音薄寫；CURATED 0） |
| rw-086 | 經典度≥4（Burzum … Camila Cabello） | 30 | r43 | ✅ 上線 30（前台 30；無留置；主線補查 Bartók at the Piano、Tâm hồn của đá、Calle Real、Navrang、Calibre；Bartók、Bức Tường、Butterfingers、Navrang、Calibre 聲音薄寫；**待店主處理：Byron Janis《The Mercury Masters》seed 年份 1962 實為 2023 盒裝**；CURATED 0） |
| rw-087 | 經典度≥4（Camilla George … Cassandra Wilson） | 30 | r44 | ✅ 上線 30（前台 30；無留置；主線補查 Alone Live at the Dug、I'm Just a Prisoner、Landcruising；Case、Prisoner 聲音、Gardel 合輯、Carminho 聲音、Cara Dillon／Hydroponic Garden／Cardi B 故事 薄寫；CURATED 0） |
| rw-088 | 經典度≥4（Cassandra Wilson … Chambao） | 30 | r44 | ✅ 上線 30（前台 30；無留置；主線補查 All Change；Legaspi、Cem Karaca、La reina、Boomers、Chambao、Chabuca 聲音薄寫；**待店主處理：Cecil Taylor《Olu Iwa》seed 年份 1994 疑為 1986／87**；CURATED 0） |
| rw-089 | 經典度≥4（Chamillionaire … Cher） | 30 | r45 | ✅ 上線 30（前台 30；無留置；主線補查 Aznavour；Aznavour 聲音薄寫，Chamillionaire、This Moment Is Mine、The Ringer、Now's the Time、Chavez、Chaweewan、Carmichael 單塊薄寫；CURATED 0） |
| rw-090 | 經典度≥4（Cheryl Lynn … Cirkus） | 30 | r45 | ✅ 上線 30（前台 30；無留置；主線補查 A.R.C.、Chico Buarque；Connor、Ludwig《大地之歌》、Rousset、Lulu 聲音薄寫，Christine and the Queens、Chuck Brown 故事薄寫；CURATED 0） |
| rw-091 | 經典度≥4（Cities Last Broadcast … Conflict） | 30 | r46 | ✅ 上線 30（前台 30；無留置；主線補查 Alvorecer、Canto das Três Raças、Commodores 2、Collective Soul；Comme d'habitude、Alvorecer、Memorial Album 聲音薄寫；Clara Schumann、Franck／Debussy、《海》作品卡只寫作品；CURATED 0） |
| rw-092 | 經典度≥4（Connie Converse … Curren$y x The Alchemist） | 30 | r46 | ✅ 上線 30（前台 30；無留置；主線補查 Space Between Us、Crystal Castles II、Somewhere Along the Highway；Cro-Magnon、Csaba Deseő、Crying Nut 薄寫；Wolpe 任職年與編制、Deseő 廠牌更正；CURATED 0） |
| rw-093 | 經典度≥4（Current Joys … Daryl Hall & John Oates） | 30 | r47 | ✅ 上線 30（前台 30；無留置；主線補查 Drums Dream、First Conversation、Wood Works、A Go Go、Ipséité；Czerwone Gitary、Norby 同名、Katanga、Balavoine 聲音、Danzig 聲音、Dargaard 2、North 薄寫；Curve 年份 1992、Trifonov 第 60 屆更正；CURATED 0） |
| rw-094 | 經典度≥4（Daryl Hall & John Oates … Death in June） | 30 | r47 | ✅ 上線 30（前台 30；無留置；主線補查 Leprosy、Chicago '85、Natty Chase；David Jahson、Tarras、Oistrakh 2、Munrow、Cryptology、Dead Boys、Death in June 2 薄寫；Oistrakh 三張版本鎖定；CURATED 0） |
| rw-095 | 經典度≥4（Deathprod … Devendra Banhart） | 30 | r48 | ✅ 上線 30（前台 30；無留置；主線補查 Halcyon Digest、Better Must Come、Yankees、All、Words of Wisdom、Denise Jannah；Jannah、Words of Wisdom 薄寫，Delroy Wilson、LaSalle、No Man Is an Island、Descendents 2、Dekker 聲音薄寫；CURATED 0） |
| rw-096 | 經典度≥4（Dewa 19 … DIIV） | 30 | r48 | ✅ 上線 30（前台 30；無留置；主線補查 Fya、Diana Ross 1970、Die Verbannten Kinder Evas、Ránki；Dezerter、Dezarie、Diam's、Diamantes、Ránki 聲音薄寫；Diana Ross 1970 舊稿誤寫 1976 同名專輯，全改；CURATED 0） |
| rw-097 | 經典度≥4（DIIV … DJ Pierre） | 30 | r49 | ✅ 上線 30（前台 30；無留置；主線補查 Settle、CB 200、Dimenzió、Dire Straits 首張、DJ Jubilee；Dimenzió、CB 200、DJ Jubilee 聲音薄寫；dip 舊稿聲音描述與本人自述相反已改、Discus 出身 Jakarta；CURATED 0） |
| rw-098 | 經典度≥4（DJ Quik … Doug Carn） | 30 | r49 | ✅ 上線 30（前台 30；無留置；主線補查 DJ Vadim、Dntel、Black Byrd、Ten Percent、Dreamin' Wild；DMX、New Ideas、Ode to Life、Doris Duke、Caymmi 聲音薄寫；Jazz Epistles 錄音年 1960、Black Byrd 榜位更正；CURATED 0） |
| rw-099 | 經典度≥4（Doug Carn … Eagles） | 30 | r50 | ✅ 上線 30（前台 30；無留置；主線補查 Decoration Day、The Dirty South、Dru Hill、Autumn Aurora、Stoned Immaculate、Diamond Express；Dru Hill 同名、Stoned Immaculate、Flight to Denmark、Duo Kribo、Dynamic Duo、Eagles 精選 聲音薄寫；Desperado 送書方向更正；CURATED 0） |
| rw-100 | 經典度≥4（Earl Klugh … Electric Youth） | 30 | r50 | ✅ 上線 30（前台 30；無留置；主線補查 Eddie Taylor、Eddie Floyd、Água e Vinho、Efek Rumah Kaca、East；Água e Vinho 薄寫 179，Earl Sixteen、East、Elecktroids 聲音薄寫；Heaven Up Here 獎項更正為 NME 年度最佳；CURATED 0） |
| rw-101 | 經典度≥4（Electrico … Enno Poppe） | 30 | r51 | ✅ 上線 30（前台 30；無留置；主線補查 Eluvium 2、En Vogue、Kirkby & Rooley、Eliane Elias；Kirkby、Eliane Elias、Schumann、Eluvium 2 薄寫；CURATED 0） |
| rw-102 | 經典度≥4（Enrique Iglesias … Estrella Morente） | 30 | r51 | ✅ 上線 30（前台 30；無留置；主線補查 Furrer、Epik High；Furrer、Morente、Royal Ballet Gala、Essential Logic 薄寫；Korngold 禁演年、Enslaved 年齡更正；CURATED 0） |
| rw-103 | 經典度≥4（Ethel Smyth … Fantastic Negrito） | 30 | r52 | ✅ 上線 30（前台 30；無留置；主線補查 Fall Out Boy 2、Falco 3、Jochum 第七號；Etnica、Jochum 第五號／Te Deum、Ysaÿe、Olmerová、Demarczyk、EXO 等薄寫；Smyth、Fanny Mendelssohn 作品卡只寫作品；CURATED 0） |
| rw-104 | 經典度≥4（Fantastic Plastic Machine … FKJ） | 30 | r52 | ✅ 上線 30（前台 30；無留置；主線補查 Elizium；FPM、Fates Warning、Navarro、Fenin、Fricsay、Utrera 姊妹、Fila Brazillia 薄寫；Weingartner 改寫為 1924–40 分次累積；CURATED 0） |
| rw-105 | 經典度≥4（Fleetwood Mac … Frank Loesser） | 30 | r53 | ✅ 上線 30（前台 30；無留置；主線補查 Skin、Los Angeles、Flux、FSA、BUTTERFLY、Omona Wapi、Four Tops 同名、Torches、Foreigner 同名；Second Album 故事、Guys and Dolls／Corelli《Turandot》聲音薄寫；Fortisakharof 非首次共同名義、Caccini 只寫作品；CURATED 0） |
| rw-106 | 經典度≥4（Frank Lowe … Front Line Assembly） | 30 | r53 | ✅ 上線 30（前台 30；無留置；主線補查 Where Are You?、One Size Fits All、Stay All Night、FreeTEMPO、Choice；McComb、Choice、Anak、Olympic 聲音薄寫；Frank Wright 是四人無貝斯、Fennell 只寫證實曲目、Brüggen 首發廠牌釘不到；CURATED 0） |
| rw-107 | 經典度≥4（Frànçois & The Atlas Mountains … Gary Burton & Chick Corea） | 30 | r54 | ✅ 上線 30（前台 30；無留置；主線補查 Saagar、56 Nights、Shapes of Rhythm、Music Is My Sanctuary；Heartbreaker 聲音薄寫，Funeral Moth、Gaiser、Galliano、Gabin、Taifa 等故事薄寫；Step in the Arena 卡單 1990 實為 1991（未改 seed）；CURATED 0） |
| rw-108 | 經典度≥4（Gary Clark Jr. … Gladys Knight & the Pips） | 30 | r54 | ✅ 上線 30（前台 30；無留置；主線補查 New Direction、Claudine、Neither One of Us；Brassens 2 張、Levert、Gryce／Brown、de Peyer、Oh!、Gisela João 聲音薄寫；Jeru 卡單 1963 實為 1962 錄（未改 seed）；**待店主處理：de Peyer & Amadeus《Mozart: Clarinet Quintet》seed 年份 1968 疑為 1975／76**；CURATED 0） |
| rw-109 | 經典度≥4（GLAY … Gregory Isaacs） | 30 | r55 | ✅ 上線 30（前台 30；無留置；主線補查 Semut Hitam、Gloria Scott、Graciela Susana、Gorguts、Soon Forward、The Earth Beater；Graciela Susana、Greasy Cafe、God Bless 2 聲音薄寫，Glenn Lewis、Lightfoot 故事薄寫；Greasy Cafe 是泰國唱作人（派工特注誤寫台灣）；CURATED 0） |
| rw-110 | 經典度≥4（Gregory Isaacs … Gạt Tàn Đầy） | 30 | r55 | ✅ 上線 30（前台 30；無留置；主線補查 Winelight、Novaes、Souzay；Grupo Niche、Guadalcanal、Guarneri、Herbert、Szabados、Wand 聲音薄寫，Trap House、Brom、GusGus 故事薄寫；Novaes 卡單年 1957 無法證實（未改 seed）；CURATED 0） |
| rw-111 | 經典度≥4（H.O.T. … Haustor） | 30 | r56 | ✅ 上線 30（前台 30；無留置；主線補查 Reach Out!、Ebu、Wake Up Everybody、Belafonte／Makeba、Verities & Balderdash；Haranga 三塊、H.O.T. 聲音、Bluiett、Black & Blue、I Miss You 薄寫；**待店主處理：Hank Williams《Hank Williams Sings》seed 年份 1952 疑為 1951**；CURATED 0） |
| rw-112 | 經典度≥4（Haustor … Herbert Grönemeyer） | 30 | r56 | ✅ 上線 30（前台 30；無留置；主線補查 Electric Hush、Charade、Mensch；Hello Meteor 三塊、Haustor 同名、Hemant Kumar 聲音、Dreamboat Annie 故事薄寫；Central Heating 主打與 Walcha 失明年齡更正；CURATED 0） |
| rw-113 | 經典度≥4（Herbert Henck … Humpback Oak） | 30 | r57 | ✅ 上線 30（前台 30；無留置；主線補查 True Colours、Handmade、Promise of a Future、Salgán Tango、Pure Ranking；HKE《2047》、Hujan、Hotdog、Salgán 聲音薄寫，Hoody、High Contrast 故事薄寫；Alfvén 卡池未釘錄音只寫作品；CURATED 0） |
| rw-114 | 經典度≥4（Hunters & Collectors … Immanuel Wilkins） | 30 | r57 | ✅ 上線 30（前台 30；無留置；主線補查 Hurd 2、Ida Cox、Markevitch、Ijahman；Hurd 2、Hux Flux、Ida Cox、Ijahman 聲音薄寫，Ferrer 2 故事薄寫；Friedman 卡年 1936 無出處（實為 1923–31 錄音，未改 seed）；CURATED 0） |
| rw-115 | 經典度≥4（Immortal Technique … Isis） | 30 | r58 | ✅ 上線 30（前台 30；無留置；主線補查 Iris DeMent、Inner City、Incubus、Indochine《3》、100° and Rising、Iron Maiden 2、Cage 2；Imrat Khan、Indra Lesmana、Ingrid Michaelson、Indus Creed、Ini Kamoze 薄寫；Irma Thomas 寫作層自補「颶風後停擺」已刪；Indochine《3》舊稿銷量更正；CURATED 0） |
| rw-116 | 經典度≥4（Israel Vibration … James Booker） | 30 | r58 | ✅ 上線 30（前台 30；無留置；主線補查 Overgrown、Jah Lion、Keep On Dancing、Have You Heard?、Izrael；IU、Papasov、Opini、Vibras、Energía、J.J. Johnson、Dutronc、Jade Warrior 薄寫；In Between Dreams 舊稿「Billboard 冠軍」錯；審稿 0 改；CURATED 0） |
| rw-117 | 經典度≥4（James Booker … Jeff Mills） | 30 | r59 | ✅ 上線 30（前台 30；無留置；主線補查 Junco Partner、Places、Rides Again、Gentlemen Take Polaroids、Metropolis；Booker 2、There It Is、Ehnes 故事、Snowtown／Caussimon 聲音薄寫；審稿 17 處（補《》壓字數）；CURATED 0） |
| rw-118 | 經典度≥4（Jefre Cantu-Ledesma … Joe Pass） | 30 | r59 | ✅ 上線 30（前台 30；無留置；主線補查 Rabbit Fur Coat、Ice Man Cometh、Landscapes、Farewell Angelina、For Django；Jim Spencer 薄寫 163、Carter／jinsang／Rogers 薄寫；審稿 8 處；CURATED 0） |
| rw-119 | 經典度≥4（Joe Sample / Ray Brown / Shelly Manne … John Michael Talbot） | 30 | r60 | ✅ 上線 30（前台 30；無留置；主線補查 Talbot、Digweed、Solomon、Fairy Queen、Jogja；Jogja 聲音薄寫（團體層級）、Hartford、McLaughlin 故事薄；CURATED 0） |
| rw-120 | 經典度≥4（John Patton … Jorge Bolet） | 30 | r60 | ✅ 上線 30（前台 30；無留置；主線補查 Villemonte、Who's Making Love、Jazz în trio、Gang、Greenwood；Villemonte 故事、Răducanu 2 與 Osbourne 2 聲音、Hodges 故事、Bolet（不指明冊別）薄寫；CURATED 0） |
| rw-121 | 經典度≥4（Jorja Smith … Jungle） | 30 | r61 | ✅ 上線 30（前台 30；無留置；主線補查 Suk & Katchen、Secretos、Feminina、Juj；Hofmann、Krips、Lhévinne、Suk & Katchen、José James、Juj、June Tabor 等薄寫；Secretos 卡單 1984 實為 1983（未改 seed）；Julian Cope 錄音地是劍橋；CURATED 0） |
| rw-122 | 經典度≥4（Junior Byles … Karen Dalton） | 30 | r61 | ✅ 上線 30（前台 30；無留置；主線補查 Kalpataru Tree、Kamasi Washington；Junior Delgado、Kalacakra、Kanda Bongo Man、Don、Kandace Springs 2、Home Sweet Home 薄寫；Ka《Grief Pedigree》只 7 首有影片；CURATED 0） |
| rw-123 | 經典度≥4（Karen Dalton … Kem） | 30 | r62 | ✅ 上線 30（前台 30；無留置；主線補查 Leister／Amadeus Brahms；Karimata、KaS Product、Richter 2、Kay Hoffman、Keenan、Hudson、灰野、Keith Washington、Keke Wyatt、Kelly Price 2 薄寫；Breakaway 卡單年 2003 實為 2004（未改 seed）；CURATED 0） |
| rw-124 | 經典度≥4（Kemistry & Storm … Kiasmos） | 30 | r62 | ✅ 上線 30（前台 30；無留置；主線補查 Gilbert Couperin、Kendrick Scott、Khundi Panda；Khundi Panda、Rogers 2、Matador、Khánh Ly 聲音薄寫，Lattimore、Chandler、Khan Jamal、Khotin 故事薄寫；CURATED 0） |
| rw-125 | 經典度≥4（Kikagaku Moyo … Kraftklub） | 30 | r63 | ✅ 上線 30（前台 30；無留置；主線補查 UNTITLED、Nihil、Klouds、Babi Yar；Renft 無聲音段、Klouds 無故事段，Kim Jung Mi、Flagstad、Emergency、Dirt、Wanted 聲音薄寫；Kondrashin 鎖 1980 Philips 慕尼黑版；**待店主處理：Kim Jung Mi《Now》seed 年份 1968 實為 1973**；CURATED 0） |
| rw-126 | 經典度≥4（Krakatau … Laibach） | 30 | r63 | ✅ 上線 30（前台 30；無留置；主線補查 Extreme Aggression、KRS-One、Masur；Masur 無聲音段，Krakatau、Ballet Etudes、Déczi、La Paquera、La Rumeur、Labelle、Shaka Zulu 聲音薄寫；Elling 葛萊美為入圍；CURATED 0） |
| rw-127 | 經典度≥4（Laika … Lee Morgan） | 30 | r64 | ✅ 上線 30（前台 30；無留置；主線補查 Lauge、Lakeside；Lauge 薄寫 195、Larry Graham、Norman 聲音薄寫；Melchior 釘不到版本以整體寫；CURATED 0） |
| rw-128 | 經典度≥4（Lee Morgan … Lilys） | 30 | r64 | ✅ 上線 30（前台 30；無留置；主線補查 Lenine、Lilys、Lefthanded、Frizzell；Lefthanded、Frizzell 聲音薄寫，Stokowski 無故事段；Lena Horne 是 1994 Supper Club 實況；CURATED 0） |
| rw-129 | 經典度≥4（Lindisfarne … Loreena McKennitt） | 30 | r65 | ✅ 上線 30（前台 30；無留置；主線補查 LINION、Lindisfarne、Lokua Kanza、Lombard、Lloyd；Lloyd、Kitchener、Lip Cream 薄寫；寫作層第二句漏《盤名》24 張審稿補齊；CURATED 0） |
| rw-130 | 經典度≥4（Lorraine Ellison … Luedji Luna） | 30 | r65 | ✅ 上線 30（前台 30；無留置；主線補查 Lucky Thompson、Word of Mouf、Lucky Dube、Ellison、Los Tigres；Ellison、Los Tigres、Louis Smith、High C's 薄寫；Lehmann 釘 1946 Town Hall、Farrenc 只寫作品；CURATED 0） |
| rw-131 | 經典度≥4（Luiz Bonfá … Maddy Prior & June Tabor） | 30 | r66 | ✅ 上線 30（前台 30；無留置；主線補查 Lull、Maceo《Us》、Mera Saaya、Mac DeMarco《2》、Verlaine et Rimbaud、Apoorva Raagangal；Maceo《Us》故事、Subbulakshmi 與 Apoorva Raagangal 聲音、Machinedrum 故事薄寫；Maceo《Us》品番實為 PE 6601；CURATED 0） |
| rw-132 | 經典度≥4（Madlib … Marc Anthony） | 30 | r66 | ✅ 上線 30（前台 30；無留置；主線補查 寺下誠、Hadjidakis、MJQ、Left Alone、Madredeus；Magnolian、Madredeus、Mahalia 2、Hadjidakis、Tokyo Reverie、Manowar、MJQ 薄寫；Discogs API 現需 token；CURATED 0） |
| rw-133 | 經典度≥4（Marc Houle … Marj Snyder） | 30 | r67 | ✅ 上線 30（前台 30；無留置；主線補查 Bliziński、Marden Hill、Marius Popp；Yudina 薄寫 199，Anderson、Horne、Snyder、del Monaco、Sumner 等薄寫；CURATED 0） |
| rw-134 | 經典度≥4（Mark Dresser … Mavis Staples） | 30 | r67 | ✅ 上線 30（前台 30；無留置；主線補查 Pollini／Quartetto Italiano、Shipp《EPR》；Dresser、Marlena Shaw、Dietrich、Gaye & Terrell、Mary Lou Williams 2 聲音薄寫；Ravel 只寫作品；CURATED 0） |
| rw-135 | 經典度≥4（Max Romeo … Meshell Ndegeocello） | 30 | r68 | ✅ 上線 30（前台 30；無留置；主線補查 mei ehara、Melvin Sparks、Peace Beyond Passion、Max Romeo、Golden Time of Day；Maze《Inspiration》《Joy and Pain》、Maxine Brown、Mazhar ve Fuat 聲音薄寫，Medhane、Memphis Minnie 故事薄寫；**待店主處理：Mazhar ve Fuat seed 年份 1971 疑為 1973**；CURATED 0） |
| rw-136 | 經典度≥4（Meshell Ndegeocello … Mieczysław Kosz） | 30 | r68 | ✅ 上線 30（前台 30；無留置；主線補查 Kosz、Petrucciani 2、Midnight Star、Stearns、McDonald、Microwave 2、Prophet 2、Starmania；Mia X、Prophet 2、Lối thoát、Prokop、Starmania 薄寫，Midnight Star 無故事段；Yonkers 1969 錄 1974 私壓；CURATED 0） |
| rw-137 | 經典度≥4（Mieczysław Weinberg … Mississippi John Hurt） | 30 | r69 | ✅ 上線 30（前台 30；無留置；主線補查 Bags' Opus、Impromptus、Maisky、Don Carlo；MindSpring Memories 無故事段，Mighty Ryeders 故事、Bosé／Dresch／Wildheart／Maisky／Mina 聲音薄寫；Weinberg 釘不到錄音以作品寫；CURATED 0） |
| rw-138 | 經典度≥4（Mistress Mary … Moodymann） | 30 | r69 | ✅ 上線 30（前台 30；無留置；主線補查 Mahogany Brown、My Diary、Saudade；MJB65 薄寫，Circus Maximus 聲音、Cinemascope／Gravity／You Are There 故事薄寫；Lenderman severe 重寫；CURATED 0） |
| rw-139 | 經典度≥4（Mor Thiam … Muse） | 30 | r70 | ✅ 上線 30（前台 30；無留置；主線補查 Mother Earth、Barren Dream、Abrams 2 張；Rosenthal 泛稱、Mott 聲音、Velcro Fastener、mt. fujitive、Dirge 故事、Muluken 聲音薄寫；CURATED 0） |
| rw-140 | 經典度≥4（Music Emporium … Nat King Cole） | 30 | r70 | ✅ 上線 30（前台 30；無留置；主線補查 Dub Wise、Musical Offering、Apocrypha、Senar；Dub Wise、Muzsikás 聲音、Senar（年份不寫）、M’bilia Bel 2、Nat King Cole 聲音薄寫；CURATED 0） |
| rw-141 | 經典度≥4（Natacha Atlas … Ngũ Cung） | 30 | r71 | ✅ 上線 30（前台 30；無留置；主線補查 Milstein、Nazareth、Natural Snow Buildings、Natalie Cole；Lafourcade、Ne-Yo、NELL、Nena、Ngũ Cung、Ertaş 聲音，Doheny、Marriner、Melba 故事 薄寫；CURATED 0） |
| rw-142 | 經典度≥4（Ngọt … Norman Connors） | 30 | r71 | ✅ 上線 30（前台 30；無留置；主線補查 Night Lovell、Nocturnal Emissions、Noori、Nisvanis 2、Banerjee；Night Lovell、Banerjee 故事，Nisvanis 2006／2016 聲音，Nick Ingman、Noname、Nitty Gritty 薄寫；CURATED 0） |
| rw-143 | 經典度≥4（Norman Connors … Oliver Mtukudzi） | 30 | r72 | ✅ 上線 30（前台 30；無留置；主線補查 Ola Belle Reed、Oleta Adams、Tuku Music、N’Dambi、C.I.D.；Nosaj Thing、NxWorries、O.V. Wright 2、Objekt、ODESZA、Of Monsters and Men、Triple Concerto 故事薄寫；CURATED 0） |
| rw-144 | 經典度≥4（Olivia Dean … Otis Rush） | 30 | r72 | ✅ 上線 30（前台 30；無留置；主線補查 Destrucción masiva、Woyaya、Right Place Wrong Time、Ordo Equilibrio、Bir Teselli Ver；Omara、Omar-S、Opal 故事、Orpheus、Osibisa 同名、Gencebay 聲音薄寫；CURATED 0） |
| rw-145 | 經典度≥4（Otis Spann … Patrice Rushen） | 30 | r73 | ✅ 上線 30（前台 30；無留置；主線補查 Blizzard of Ozz、No More Tears、Padres、Parokya、Parliament；Padres 故事聲音、Mobilizmo 聲音、O.T.B.、Pale Saints、Panocha 故事、Paramore、Parokya 聲音薄寫；Heartland 是 Czech Symphony Strings、80/81 錄於奧斯陸；CURATED 0） |
| rw-146 | 經典度≥4（Patrice Rushen … Perfect） | 30 | r73 | ✅ 上線 30（前台 30；無留置；主線補查 Menergy、Tranceport、Pepe Romero；Pepe Romero 只寫曲子與編制、Percy Sledge、Perfect、Tranceport、Wave 聲音薄寫；Kopatchinskaja 改正 Ligeti scordatura 對象；CURATED 0） |
| rw-147 | 經典度≥4（Perfume Genius … Phyllis Hyman） | 30 | r74 | ✅ 上線 30（前台 30；無留置；主線補查 Living All Alone、A Black Box；Periphery、Soul Survivor、Legalize It、Downtown、pH-1、Hyman 1981 聲音，Main Ingredient、Nipples、Pears & Bream、Phelios、Peverelist、Tauhid 故事薄寫；Tauhid 改正為第二張領銜作；CURATED 0） |
| rw-148 | 經典度≥4（Piano Magic … Porter Robinson） | 30 | r74 | ✅ 上線 30（前台 30；無留置；主線補查 ORIGATO PLASTICO、Union；Schaeffer 收錄曲兩說不一致→不點名；Akendengué、Port Blue、Pop Shuvit、Poll、Plavi Orkestar、Pino Daniele 薄寫；Placebo 首作錄音兩週；CURATED 0） |
| rw-149 | 經典度≥4（Potato … Queen） | 30 | r75 | ✅ 上線 30（前台 30；無留置；主線補查 Propellerheads、It's Almost Dry、Prince Far I；Potato、Prince Alla、Prism、Pru、Pure Saturday 薄寫，Psychic TV、Pylon、Q and Not U、Quantic 故事、Quazar 聲音薄寫；Prism 是日本團、Pru 是泰國團（派工特注猜錯，照卡單）；CURATED 0） |
| rw-150 | 經典度≥4（Queen … Rahsaan Roland Kirk） | 30 | r75 | ✅ 上線 30（前台 30；無留置；主線補查 Sholay、Raekwon、Volunteered Slavery；Greatest Hits、1942 聲音，All Hail the Queen、Yaadon、Shalimar、Podger、Lupu、Má vlast 故事，Ferrell、Rae & Christian 薄寫；Burman 五部只用原片名；CURATED 0） |
| rw-151 | 經典度≥4（Rainbow … Redman） | 30 | r76 | ✅ 上線 30（前台 30；無留置；主線補查 Sundown；V、Long Live Rock 'n' Roll、Sehnsucht、Sounds of India、Nangadeef、Reba 薄寫；Clarke《Viola Sonata》作品卡只寫作品；CURATED 0） |
| rw-152 | 經典度≥4（Regina Spektor … Rivermaya） | 30 | r76 | ✅ 上線 30（前台 30；無留置；主線補查 Ripple、Rita Marley、Trip；lust、Rheingold、Gurre-Lieder、Cherubini、Hoffmann、Ringo、Rivermaya 2 等聲音薄寫；Ripple 是 GRC 非 Salsoul；CURATED 0） |
| rw-153 | 經典度≥4（Rob Zombie … Rose Royce） | 30 | r77 | ✅ 上線 30（前台 30；無留置；主線補查 Rohff、Casadesus 23 & 24、Rome、King's Record Shop；Casadesus 23 & 24、Dúrcal、Kühn 2 張、Rome、Tureck 薄寫；Ron Trent〈Altered States〉實為十二吋上的曲子；Ponselle 卡單年 1939 實為 1928–29 錄音（未改 seed）；CURATED 0） |
| rw-154 | 經典度≥4（Rosemary Clooney … Sade） | 30 | r77 | ✅ 上線 30（前台 30；無留置；主線補查 Dašek《Dialogy》、Rags to Rufus、WHALABOUT?、Archduke；Dašek、Archduke、Ruhi Su、Barsaat Ki Raat、Mystery Girl 薄寫；SAB 非渡辺貞夫；Mystery Girl 卡單年 1988 實為 1989 發行（未改 seed）；CURATED 0） |
| rw-155 | 經典度≥4（Sadistics … Scolohofo） | 30 | r78 | ✅ 上線 30（前台 30；無留置；主線補查 Sadistics、Accardo、Mangwana、Samara Joy；Sandy Harless 三塊、Blacks' Magic、Very Necessary 聲音、Accardo／Rivers／Samara Joy／Brugnolini／Fabio／SBB 2／Scolohofo 故事薄寫；Sadistics 不寫灰田勝彥、McCoy 是替 Jarvis Cocker 開場；CURATED 0） |
| rw-156 | 經典度≥4（Scorpions … Sharon Jones & The Dap-Kings） | 30 | r78 | ✅ 上線 30（前台 30；無留置；主線補查 Shakkazombie；Shakkazombie、Seringai、Seke Molenga、Shalamar、Shai Maestro 聲音、Celibidache 2 薄寫；Joplin 定為 2011 Benjamin 版、Koussevitzky 定為 1943／44 廣播合輯、Gainsbourg 是彙編；CURATED 0） |
| rw-157 | 經典度≥4（She & Him … Singers & Players） | 30 | r79 | ✅ 上線 30（前台 30；無留置；主線補查 Cherkassky、Shironamhin、SIANspheric、Sheila on 7、Silent Scream；Silent Scream 薄寫 150、Shironamhin／SIANspheric／Victor Sessions／Silly Fools 3 張 聲音薄寫；CURATED 0） |
| rw-158 | 經典度≥4（Sinke Dûs … Sneaker Pimps） | 30 | r79 | ✅ 上線 30（前台 30；無留置；主線補查 Skepticism、Deep Frieze、Slot Machine《Cell》；Slam 薄寫 176、Sinke Dûs 聲音薄寫；CURATED 0） |
| rw-159 | 經典度≥4（Snoh Aalegra … Spice Girls） | 30 | r80 | ✅ 上線 30（前台 30；無留置；主線補查 Saturday Morning、Magic Fly；Sofa Surfers 薄寫 200 字，Solomon、Rock 'n' Soul、Soulja Slim 等薄寫；Spectrum 是日本團；CURATED 0） |
| rw-160 | 經典度≥4（Spin Doctors … Steve Lacy） | 30 | r80 | ✅ 上線 30（前台 30；無留置；主線補查 Word Gets Around、True Colours；Spin Doctors、Spliff、Torossi、Transient 等薄寫；Sugar 卡單年 1971 實為 1970（未改 seed）；CURATED 0） |
| rw-161 | 經典度≥4（Steve Lacy … Super Besse） | 30 | r81 | ✅ 上線 30（前台 30；無留置；主線補查 Straight Horn、Joker、Gemini Rights、Melt、Styx 2、sugar plant、Super Besse、Substantial；Straight Horn 故事、Duur／Paradise Theatre／Substantial／Gin Diaries 聲音薄寫；CURATED 0） |
| rw-162 | 經典度≥4（Super Cat … Syrius） | 30 | r81 | ✅ 上線 30（前台 30；無留置；主線補查 Sylvester、Cadogan；Pelarian、Synopsis 薄寫，Cadogan、Syleena 等聲音薄寫；寫作層 12 張漏《》主線補；CURATED 0） |
| rw-163 | 經典度≥4（System of a Down … Tatevik Oganesyan） | 30 | r82 | ✅ 上線 30（前台 30；無留置；主線補查 Tashi、Tatevik、Tanzmuzik；SPA、T.S.O.L.、Tammy 2、Tank、Tappa Zukie in Dub、Tatevik 等薄寫；CURATED 0） |
| rw-164 | 經典度≥4（Tavares … The Alan Parsons Project） | 30 | r82 | ✅ 上線 30（前台 30；無留置；主線補查 Eye in the Sky、The Adverts；Pendergrass 3 張故事、Testament 2 張聲音、Tete、Tha Blue Herb 薄寫；Adverts 製作人更正 John Leckie；CURATED 0） |
| rw-165 | 經典度≥4（The Alan Skidmore Quintet … The Brothers Johnson） | 30 | r83 | ✅ 上線 30（前台 30；無留置；主線補查 Flying Start；Skidmore 聲音、Flying High／Lemon of Pink／Light Up the Night／Right on Time 故事、Look Out for #1 聲音薄寫；CURATED 0） |
| rw-166 | 經典度≥4（The Budos Band … The Crusaders） | 30 | r83 | ✅ 上線 30（前台 30；無留置；主線補查 Budos、Candy-O、Carpenters、Party Music、Clovers；Budos／Carpenters／Charlottes／Surrender／A Lonely Man／CJQ／Crusaders 故事、Cadillacs 聲音、Clovers 薄寫；長盤名 3 張補《》壓字數；Caravans 卡單 genre 疑誤（rock→gospel，未改）；CURATED 0） |
| rw-167 | 經典度≥4（The Crystals … The Everly Brothers） | 30 | r94 | ✅ 上線 30（前台 30；無留置；主線補查 Seventeen Seconds；MGE 故事、Dawn／Descendants／LC／Hawkins／Everly 聲音、Deli、Dramatics／Emotions 故事薄寫；CURATED 0） |
| rw-168 | 經典度≥4（The Evpatoria Report … The Intruders） | 30 | r94 | ✅ 上線 30（前台 30；無留置；主線補查 The fin.、Gabby Pahinui；Great Jazz Trio、Intruders、Impressions 2、HIA、Internet、Five Satins 等薄寫；**待店主處理：Four Tops《Reach Out》seed 年份 1971 疑為 1967、Great Jazz Trio《At the Village Vanguard》1978 疑為 1977**；CURATED 0） |
| rw-169 | 經典度≥4（The Isley Brothers … The Kingston Trio） | 30 | r95 | ✅ 上線 30（前台 30；無留置；主線補查 The Jerks、In the City、Itals；Jazz Butcher 聲音、Kingston Trio／Clarke-Boland 故事、Food for Thought／Diana Ross Presents／Third Album 聲音薄寫；3+3 卡單年 1972 實為 1973（未改 seed）；CURATED 0） |
| rw-170 | 經典度≥4（The Klezmatics … The Move） | 30 | r95 | ✅ 上線 30（前台 30；無留置；主線補查 Meditations、Manhattans；Melodians、Fire on the Bayou、Marvelettes、Mob、Chant、Lemons 2、Local Train 聲音薄寫，Struttin'、Strange Boutique 故事薄寫；13 張補《》壓字數；Lightmen 年份 1972／1973 兩說（未改 seed）；CURATED 0） |
| rw-171 | 經典度≥4（The Move … The Raincoats） | 30 | r96 | ✅ 上線 30（前台 30；無留置；主線補查 Questing、LITTLE BUSTERS；Hearinga 聲音、Names／Natural Four／So Full of Love／Family Reunion 故事、Observatory 2 張與 Oddfellows 聲音、Persuaders、the pillows 聲音、Platters 聲音 薄寫；Platters 卡單 genres 標 hiphop 疑誤（未改 seed）；CURATED 0） |
| rw-172 | 經典度≥4（The Residents … The Supremes） | 30 | r96 | ✅ 上線 30（前台 30；無留置；主線補查 Silver Bullets、Genesis、Adventures；Richman Toy／SIGIT／Shirelles 聲音、S.O.S. 1980、Stranglers、Style Council、Supremes 2、TRUTH 故事薄寫；Search Party 卡單 1969、錄音 1968（未改 seed）；CURATED 0） |
| rw-173 | 經典度≥4（The Supremes … The White Stripes） | 30 | r97 | ✅ 上線 30（前台 30；無留置；主線補查 UMC's、Whispers、The Times、Sing Smokey；Nite Flights 聲音、Swan Silvertones／WCPAEB 2 故事薄寫；研究 c 組暫存檔與 rw-174 交錯、依 key 歸位；CURATED 0） |
| rw-174 | 經典度≥4（The Yardbirds … Tinariwen） | 30 | r97 | ✅ 上線 30（前台 30；無留置；主線補查 Tim Berne 2、Play Sun Ra；Berne 2、Play Sun Ra、Chapter 2、Precious Lord、Françafrique、Everywhere 薄寫；CURATED 0） |
| rw-175 | 經典度≥4（Tinariwen … Toni Braxton） | 30 | r98 | ✅ 上線 30（前台 30；無留置；主線補查 Doa Ibu、tomppabeats；Doa Ibu、Arcade 薄寫，Paxton、Hard Promises、Flanagan 2 聲音薄寫；CURATED 0） |
| rw-176 | 經典度≥4（Toni Braxton … Tracey Thorn） | 30 | r98 | ✅ 上線 30（前台 30；無留置；主線補查 The Mandé Variations；Tosca《Opera》、Mandé Variations 薄寫，Oxley、Bennett 聲音薄寫；CURATED 0） |
| rw-177 | 經典度≥4（Traffic … Téléphone） | 30 | r99 | ✅ 上線 30（前台 30；無留置；主線補查 Tyler Childers、Dure Limite、Stay Hungry、Pinnock《Bach》、Trina；Trina、Turk、Tsutchie、TSA、Trick Daddy、Twinkie Clark、Tyrone Davis 2 張 薄寫；Pinnock《Bach》卡單年 2002 為再發行、錄音 1979–1981（未改 seed）；CURATED 0） |
| rw-178 | 經典度≥4（Téléphone … Van Morrison） | 30 | r99 | ✅ 上線 30（前台 30；無留置；主線補查 Unsane、Disco Baby、Pärt 葛萊美；Disco Baby、UTFO、UFO、UK Subs、Still Feel Gone、Interstellar Fugitives 薄寫；CURATED 0） |
| rw-179 | 經典度≥4（Van Morrison … Vince Guaraldi Trio） | 30 | r100 | ✅ 上線 30（前台 30；無留置；主線補查 Vermilion Sands、Blood Sutra、Volver Volver、Spanish Songs；Volver Volver 無聲音段、Spanish Songs 無故事段、Vilayat Khan 2、Blood Sutra、Making Orange Things 薄寫；Vi Redd 卡單年 1963 實為 1962 錄（未改 seed）；CURATED 0） |
| rw-180 | 經典度≥4（Visage … Wayne Jarrett） | 30 | r100 | ✅ 上線 30（前台 30；無留置；主線補查 Inchpinchers、Wade Ward、Waveshaper、Washboard Sam、VST、Sanson；Washboard Sam 無故事段、VST、Amoureuse、Waldjinah、Way Out West 薄寫；CURATED 0） |
| rw-181 | 經典度≥4（Wayne Shorter Quartet … Willie Dixon） | 30 | r101 | ✅ 上線 30（前台 30；無留置；前一工作階段未推、重做；主線補查 Willie Dixon；Primrose、Bell《Bound to Happen》、Whitehouse《Great White Death》聲音薄寫；CURATED 0） |
| rw-182 | 經典度≥4（Willie Hutch … Wyclef Jean） | 30 | r101 | ✅ 上線 30（前台 30；無留置；前一工作階段未推、重做；主線補查 Wings《Belenggu Irama》、Wink；Wings 2、Wink、Smith、Jarrett、Wun Two 2、Worship 聲音薄寫；CURATED 0） |
| rw-183 | 經典度≥4（Wynton Kelly … Yiruma） | 30 | r102 | ✅ 上線 30（前台 30；無留置；主線補查 Xavier Wulf、Yellowman《Nobody Move》、Yen Pox；Körössy 2、Yiruma 等薄寫；CURATED 0） |
| rw-184 | 經典度≥4（Yo La Tengo … Zhané） | 30 | r102 | ✅ 上線 30（前台 30；無留置；Montand、Zane Alexander、Z-Ro 等薄寫；CURATED 0） |
| rw-185 | 經典度≥4（Zino Francescatti … Анатолий Вапиров） | 30 | r103 | ✅ 上線 30（前台 30；無留置；主線補查 Θητεία、Lunatic Harness、Sfumato、Red Light、Zoot Sims、Ρεμπέτικο；Zouk Machine、Piaf、Růžičková、希臘 rebetiko 6 張 聲音薄寫，Zounds、Zoviet、Mehta 故事薄寫；CURATED 0） |
| rw-186 | 經典度≥4（Архангельск … ไททศมิตร） | 26 | r103 | ✅ 上線 26（前台 26；無留置；主線補查 Архангельск、Чижик、Рыба-кит、ม็อบ、รุ้งกินน้ำ；Севиль、Бриль、Магомаев、СОЮЗ、Технология、Щурците、泰國 5 張 聲音薄寫；CURATED 0） |

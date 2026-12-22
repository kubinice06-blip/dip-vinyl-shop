# v8.2 畫面棒 U6（第一次的話排程＋醫生＋委託聊天）施工筆記（NOTES-U6.md）

權威：`MAIN.md` 第三輪 S1–S6 → 第二輪 R1–R8 → `SPEC.md` r2。依據：`VERIFY2.md` 第 5 段、scratchpad `v8/rev2/BUGS.md`（C、D、F、L）、`NOTES-E4.md`「給 U5／U6」。
範圍：ui.js（shopNotes、v8FirstSay、市集進場那幾句、小提示排程）、stalls.js／stalls.css（醫生）、crowd.js 與委託聊天面板、content.js 的字、e2e-v8 U30–U34。
不碰（U5）：盲選抽屜（econ.js）、吐司、duel.js、recap.js。

開工：HEAD 229a1c20c；工作區有 E4 未提交（engine、content、test、check-content、TUNING、LINES-REVIEW）＋ U5 已開工（NOTES-U5.md）。

## 進度（容器重啟後從這裡接）

- [x] 讀 MAIN S1–S6、NOTES-E4、VERIFY2 §5、BUGS
- [x] 1 S3 盤點每位第一次的話（出處、鎖不鎖）（見下方第 1 段）
- [x] 2a S3 排程程式（ui.js F1_PRI／f1On／f1Want／f1Can／f1Take；接到 lu7 上場那句、aceHint、sellHint、lockHint、第一晚教學、shopNotes lotAll／lotHint／dailyNew、v8FirstSay、crowdHint、stallNight＋stalls host.first→mkHint）
- [x] 2b 用新帳號再量一次（改後；見第 2 段）
- [x] 3a S5 醫生那句接 docLine（stalls.js mkHeadHTML→docLineV8）；S6 L mkSheetClick `var ms`→`mid`；F 預設那張＝引擎 cur.pick（docSel 照讀，不用改）；醫生那一列＝docIds（worn＋fresh＋cur.mint，全是引擎給的）不用改
- [x] 3b 醫生畫面截圖、四尺寸不捲（docLine 多 9 字；390／360／430 那句一行半內放得下，375x548 矮螢幕照舊整句藏起來；U31 版面四尺寸過；截圖 scratchpad v8/u6/shots/e2e/u6-doc-*）
- [x] 4a S1 ui.js askSegs 三段新順序（open▶＋年代｜openMute → hint 箱子 → ini；前兩段 moreText「還有呢？」；told 照樣三段）；細條 askBarTx（沒聽過 bar0、told／got＝bar；told 當下換字）
- [x] 4b U9／U11／U12 期待改（U11 聽過再點第一段＝open▶、細條換成 bar；U12 靜音第一段＝openMute、盲選先）（檔頭註解已改）
- [x] 5 e2e-v8 U30–U34（runSizeU6；四尺寸 20/20）
- [x] 6 其他 e2e 改期待（e2e-crowd LC10 跳到下一位再讓周姐進門；e2e-market #13 第一次市集固定組換醫生；#15a 壓滿那段先點新到那張再看重壓原因〔BUGS F 預設那張改了〕；e2e-v7 V13、e2e-pool P5 先記 v8blind／v8ask 看過；e2e-apex #8 流派那則順延〔裁定 10〕）
- [x] 7 全套測試＋截圖（數字見「測試紀錄」；交件）

## 1 S3 盤點（改之前；新帳號、&crowd=1、不加速、對決 forceWin、不買東西、每位看到安靜 4 秒才按「下一位」）

探針：scratchpad `v8/u6/probe-first.mjs`（記每一則老闆／客人泡泡、吐司、教學泡泡、對決小提示，帶 run.pos）。改之前 390x664 種子 20261211：`v8/u6/first-390-base.json`、`probe-390-base.out`。

範圍（自己定）：「到一位」＝來客畫面＋那一位之前的攤位／市集畫面（市集時 run.pos 已經是下一位，量到 pos 6）。戰利品、升級、對決裡的第一次在別的畫面，不算；
客人走到對戰台那句開場白（每位都有）不是第一次的話。

| 位 | 改之前出的第一次的話（出處） | 則數 |
|---|---|---|
| 1 | 老闆「教學那張王牌是直接上場的…」＋挑王牌面板（ui.js apexIntroOnNight，seen.apexPick）；第一晚教學四句（ui.js T.firstTime('night')＝C.shopLines.nightIntro，seen.night） | 2（挑王牌算面板） |
| 2 | 吐司「包包越塞越滿？…」（sellHint，C.shopUi.bagSellHint，seen.counterSell）；吐司「每位客人走了…」（shopNotes lotHint，C.shopLines.lotHint）；老闆「今天幫你留了一張…」（shopNotes dailyNew，每次開遊戲一次）；老闆盲選那句（v8FirstSay ownerBlind，seen.v8blind） | 4 |
| 3 | 老闆聊天「熟客都會來翻，想聊就點他們。」（crowd.js hintCheck→ui.js crowdHint，C.crowdUi.intro，seen.crowdIntro）；老闆聊天「周姐來了，她懂很多…」（C.crowdUi.expertIntro，seen.expertIntro） | 2 |
| 4 | （這一趟委託那位沒在 13 秒內推門，「熟客有事找你」沒講；VERIFY2 那幾趟在第 4 位講） | 0（平常 1） |
| 5 | — | 0 |
| 6 | 市集：老闆「今晚的市集都在中間，慢慢逛。」（stalls.js mkHint，C.waveC.ui.mkHint，這一趟第一個市集）；來客畫面：老闆「包包越來越厚了，這一輪挑五張上場…」（ui.js lu7，C.lineup.ui.first，seen.lineup）；老闆「新的一批到了…」（shopNotes lotAll，C.shopLines.lotAll） | 3 |
| 7、8 | — | 0 |

其他會出、這一趟沒碰到的：吐司「想換王牌，點老闆。」（aceHint，C.trial.ui.aceHint，seen.aceSwap）、吐司「其他流派還鎖著…」（lockHint，seen.unlockHint）、老闆「熟客有事找你，點他看看。」（v8FirstSay ownerAsk）。
鎖不鎖：以上全部標「新」（C.shopLines L(…,'新')、C.shopUiTag／C.waveCTag／C.trialTag／C.v8Tag＝新；lineup.ui、crowdUi 也是新），lint-copy 沒有鎖（鎖的是序章原句、規則卡六行、tonightLines、hintKeywords、稀有度）。
所以照 S3「沒鎖的同場多句可以合成一句」可以合；但排程做完同場就只剩一句，**一句都沒合、字一個都沒改**。

## 2 S3 改後（同一套探針、同一個種子 20261211、390x664；`v8/u6/first-390-after.json`、`probe-390-after.out`）

| 位 | 改後講的那一則 | 則數 |
|---|---|---|
| 1 | 第一晚教學四句（night）；挑王牌那句＋面板照舊（不算） | 1 |
| 2 | 老闆盲選那句（v8blind；櫃檯、新貨、今天留的那張順延） | 1 |
| 3 | 吐司「包包越塞越滿？…」（counterSell） | 1 |
| 4 | 老闆「熟客有事找你，點他看看。」（v8ask） | 1 |
| 5 | 吐司「每位客人走了…」（lotHint） | 1 |
| 6 | 市集「今晚的市集都在中間，慢慢逛。」（mkHint）；來客畫面不再講 | 1 |
| 7 | 老闆「包包越來越厚了，這一輪挑五張上場…」（lineup，上場列還在＝順延到這一位照講） | 1 |
| 8 | 老闆「新的一批到了…」（lotAll） | 1 |

熟客介紹兩則、今天留的那張：第 8 位以前都被排掉（順延到第 9 位以後；不是吃掉，沒記看過）。
委託那位（老陳）第 6 位照舊過期吐司「老陳：不急…」（不是第一次的話，不排）。

## 裁定（自己定，寫在這裡）

1. **範圍**：「到一位」＝來客畫面＋那一位之前的市集（UI.f1 以 runTag#run.pos 當鍵；市集時 run.pos 已是下一位）。挑王牌（apexPick 那句＋面板）、帶一件（carryFlow）是要你選的面板，不算；
   戰利品、升級、對決裡的第一次（唱片籤小提示、對決小提示、v7 封套那句）在別的畫面，不算（對決小提示 tutorial.js 本來一場一則，屬 duel／tutorial，不在本棒）。
2. **優先序** F1_PRI：night → mkHint → v8blind → v8ask → lineup → counterSell → aceSwap → unlockHint → lotHint → lotAll → crowdIntro → expertIntro → dailyNew。
   盲選排在委託前（改了 v8FirstSay 原本「委託先」）：盲選那兩包只擺這一位，委託整輪都在；MAIN S3 明寫「有盲選的那位先講盲選」。e2e-v8 U12 期待跟著改成盲選先、重新整理後委託。
3. 熟客介紹（crowd.js hintCheck）不事先報名：只在這一位沒人排、也還沒講時才講（f1Can／f1Take）。
4. 上場那句（lineup）輪不到時順延：之後哪一位上場列還在畫面上（v7 b3 那一列）就照講；luDue 只在換輪那一位，所以順延條件另外寫（luF1）。
5. 字：盤點的那幾則全是「新」（沒鎖）。排程做完同一位只剩一則，**一句都沒合、一個字沒改**。
6. v8 關（?v8=0、沒有快照）＝f1On false，排程一字不動（照舊各講各的；U34 驗）。
7. f1Can：比佔位那則優先的也排得進（熟客介紹沒事先報名，原本會被「今天留的那張」佔住永遠講不到）。
8. e2e-market #13 第一次市集固定組：v8 整新開著（doc＋tag、doc.mint、newStalls）＝doc.first 那格換成 doctor 再比（v8 關照舊）。
9. e2e-market #15a（「壓滿 3 張」那段）：E4 的 BUGS F 修法讓預設那張換成能整新的那張（新到那張已無事可做），原本讀「預設那張」的重壓原因變成「只能壓新到的」；
   改成先點新到那張再讀（測的仍是「新到那張壓滿＝灰、寫壓滿」），不是放寬。

10. 流派還鎖著那則（unlockHint）只在第 1 位開打前成立：新玩家第一趟第 1 位已講老闆四句（night）＝這一趟輪不到，順延到「下一次在第 1 位開打前」（回標題再進、或下一趟第 1 位）。
   先例：原本櫃檯提示出了它也是「下一趟第 1 位再出」；序章挑王牌那行已寫「其他兩派，打倒傳說藏家解鎖。」，資訊沒斷。e2e-apex #8 改期待（四句看完不出、不記；回標題再進第 1 位出一次、記看過）。
11. 為了量某一則字本身（不是量排程）的舊測項：先把排在它前面的 v8 那兩則（v8blind／v8ask）記成看過，不放寬要量的那一則（e2e-v7 V13、e2e-pool P5）。

## 測試紀錄（跑到哪記到哪）

- check-content 過、lint-copy 過（LINES-REVIEW 照常重寫）、tutorial.test 509837/0、engine.test 3078486/0、t8.sh 過（v7 off、v8 off 逐位元相同）。
- e2e-v8 U30–U34＋U9／U11／U12：390x664 全過（U30 那一趟：1 night、2 v8blind、3 counterSell、5 v8ask、6 mkHint、7 lineup、8 lotHint；第 4 位委託那位還沒進門＝那一位沒講）；375x548、430x932、360x640 24/24。
- e2e-market 390＋375：第一輪 48/51（#15a 兩尺寸＝BUGS F 預設那張改了，已改期待；#10 390 dig 店捲 13＝三支同時跑時的偶發）；#10、#15 單獨重跑 22/22。#13（第一次市集換醫生）過。
- e2e-stall 14/0、e2e-lineup 28/0。
- e2e-crowd 第一輪 LC10「第一次進門」390 掛（周姐那句沒講）＝S3 照設計：開店那一位「今天留的那張」／新貨提示先佔了，她那句順延。改期待：店內一般提示先記看過、
  等「今天留的那張」講完（沒有就不等）、__lab.jump 跳到下一位再讓她進門（順延本身 U30／U34 驗）。LC10 單獨重跑 390＋375 6/6。
- e2e-trivia 14/0、e2e-fb1 26/0（兩尺寸）。
- e2e-crowd 第一輪 70/73：LC10 兩尺寸（已改期待、單獨重跑過）；LC21「不自己上對戰台」375 掛（點小魚沒開邀請面板）——單獨重跑照掛；
  另開一個把 S3 排程整個關掉（f1On 回 false）的 ui.js 複本（scratchpad v8/u6/off-root，埠 8791）跑同一項照樣掛＝不是本棒排程造成；390 過。留給主線（可能是 E4／U5 改動或負載）。
- e2e-v8 全部測項四尺寸（scratchpad v8/u6/runs/e2e-v8-full.log）：174/180。六項沒過全是 U5 的（U26@390、U28b 四尺寸、U29@390；NOTES-U5 第 8 項已記、已修、他自己重跑 20/20——我這趟開跑時他還沒修好）。
  U1–U24 全過；U30–U34 四尺寸 20/20（U30 每一趟都是一位最多一則）。
- LC21@375 等 e2e-v8 跑完、負載降下來後單獨重跑：兩項都過（＝負載偶發，不是 S3）。埠 8791 的關排程複本已停。
- e2e-crowd 全套第二趟（LC10 改期待後）跑中：v8/u6/runs/e2e-crowd2.log；chainB（e2e-v7 兩尺寸、e2e-prologue 四尺寸）跑中：v8/u6/runs/chainB.sum。
- e2e-v7 V13@390 掛：第 6 位（seen.lineup 沒記）講的是盲選那句（v8blind 第 2 位起、seenAll 沒記）＝S3 照設計（盲選排在上場前）。改期待：那一項先把 v8blind／v8ask 記成看過（量的是上場那句；順延 U30／U34 量）。
- 不在必跑清單、但也會被 S3 影響的：e2e-pool P5-1（lotHint 第 2 位被盲選佔、順延到第 3 位）→ 同法改期待（P5 那一趟 seen 加 v8blind／v8ask），390 重跑 2/2。其他引用第一次提示的（econ #31、unlock、apex、e2e.spec aceHint、v7-run）逐項查。
- e2e-v7 兩尺寸第一輪：84 過、V13 兩尺寸掛（S3，見上）；改期待後 V13 單獨重跑 390＋375 2/2。
- 不在必跑清單、順手查的（S3 可能碰到）：e2e-pool P5 2/2（改期待後）、e2e-econ #31 過、e2e-unlock #1 過、e2e-apex #8 過（改期待，裁定 10）、e2e.spec #54／#55 過（皆 390）。
  e2e-v7-run（整趟自動走、點等點泡泡，不認哪一則在哪一位）沒跑，留給主線全套。
- e2e-crowd 全套第二趟（LC10 改期待後、兩尺寸）：77/77。
- e2e-prologue（LAB_SIZE 逐一）：390 58/0、375 58/0、360 58/0；430 第一趟 57/1（P7 B「沒有瞬移」：f 在來客畫面一格跳 33 > 上限 27，速度×取樣間隔的計時項）→
  單獨重跑一次 over 0.66px 又掛、關排程複本（8791）58/0、再單獨重跑一次 58/0＝計時偶發（另一棒同時在跑 e2e-fb1），不是 S3。埠 8791 已停。
- 收尾重跑（只動了測試檔之後）：check-content 過、lint-copy 過（LINES-REVIEW 照常重寫）、tutorial.test 509837/0、t8.sh 過；改過的 js／mjs 都 node --check 過。

## 給主線／下一棒

- index.html 的 ?v= 快取號（ui.js、stalls.js；stalls.css 沒動）留給主線一起加。
- 挑王牌（apexPick）那句＋面板、帶一件不算「第一次的話」（裁定 1）——主線若要算進來，F1_PRI 加一格、apexPick 那段改走 f1Take 即可。
- 熟客介紹（crowdIntro／expertIntro）、今天留的那張（dailyNew）排最後：新帳號走到第 8 位都還輪不到（U30），之後空的那一位才講。要提前就調 F1_PRI。
- 流派還鎖著那則：新玩家第一趟輪不到（第 1 位被老闆四句佔），下一次在第 1 位開打前才出（裁定 10）。
- U12 期待改成盲選先（MAIN S3）；U30 的第 4 位常常空著：委託那位熟客還沒進門，委託那句佔了位置但沒講出來，這一位其他的話就不講（合規：一位最多一則）。
- UI.f1 只在記憶體：重新整理／回標題再進同一位＝重新算（e2e-apex #8 就是這樣驗流派那則沒丟）。
- e2e-v8 全套四尺寸那趟 174/180：沒過的六項全是 U5 的（U26／U28b／U29，NOTES-U5 已記已修）。
- 沒跑：e2e-v7-run（整趟自動走）、e2e-unlock／apex／econ／e2e.spec 的其他項（只跑了會碰到第一次提示的那幾項）。

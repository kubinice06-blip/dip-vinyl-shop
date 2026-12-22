# v8.1 店內畫面棒（U4）施工筆記（NOTES-U4.md）

權威：MAIN.md「第二輪（v8.1）主線裁定」R1、R4、R6；其次 SPEC r2；VERIFY B3／Q3／Q5；NOTES-E3「給 U4」。
範圍：stalls.js、econ.js／econ.css、ui.js 的 v8FirstSay 與舞台泡泡、crowd.js、stage.js、style.css 相關、content.js C.v8.ui 的字；e2e-v8 U20–U24。
不碰 loot／recap／小提示（U3 棒）。

## 進度（容器重啟後從這裡接）

- [x] 讀 MAIN、SPEC、VERIFY、NOTES-E3、NOTES-U3
- [x] 讀程式：stalls.js 醫生（docIds／docPressOnly／doctorBody／mkEffects／mkSheetClick）、stalls.css .st-dact、engine doctorGoods／mint／mintQuote／mintCan、ui.js v8FirstSay／stageSay／fSayTill、crowd.js chatShow／askMark、shop.js bubbleFor、shop.css .ds-say z 層
- [x] 量（改之前，醫生面板、洗／壓兩顆）：面板高 390 318／375×548 277（上限 301）／430 485／360 317；.st-dact 寬 366／351／406／336
- [x] R4 程式（ui.js v8FirstSay）：V8_WAIT_OK 1500；busy() 不再一律看 `.ds-say.wait`／fSayTill／chatTill：客人／熟客等點的泡泡（.ds-say.wait:not(.owner)、fSayOpen 那句、熟客聊天 wait 那句）從第一次看到起滿 1.5 秒＝不擋；
      老闆自己別的話（含等點的）照舊擋（.ds-say.owner:not(.v8s)）；UI.fSayTill（計時的挑戰者開場白）照舊擋。B1（做過就不說）那段沒動。
      探針 probe-say.mjs（scratchpad v8/u4；pos 9、crowd=1、真玩家、不點客人那句）：四尺寸都在約 9.7 秒出（客人那句出來後 1.5＋0.6 秒）；老闆那句在老闆頭上，跟客人那句不相交（390 [174,106,341,130] vs [69,248,208,272]；375 [150,92,317,116] vs [68,218,208,242]；430、360 同樣分開）
- [x] R6 程式：選「！」浮到泡泡上層。crowd.js askMark 給掛「！」的錨點加 .cw-askon（拿掉「！」時一起拿掉）；style.css `.ds-anc.cw-askon{z-index:8}`（泡泡 z 5–7）。錨點透明、pointer-events 照舊 none（點得到底下的泡泡）。
      探針：把錨點硬搬到老闆那句上 → elementFromPoint 打到「！」（375、360）；截圖 shots/say-ask-r6-375x548.png
- [x] R1 程式（stalls.js 醫生那段）：V8()／mintOn／mintLeft／mintCanNow（E.mintCan）／v8tag／mintFx；docIds 接 cur.mint（這一攤還能整新才接）＋剛整新那張（S.docMint）；docPressOnly 多一條（那張也能整新＝不直接挑軸）；
      docMini／matHTML 封面帶籤；doctorBody 第三顆 dbtn('mint')（.st-dact.three）、灰的原因（已經是近全新／王牌不帶籤／這次只能整新 1 張／錢不夠）、S.docAsk 先問頁（E.mintQuote from；askSwap／askSwapGo；算了／換成近全新＋回攤位）；
      mkSheetClick mint／mintNo／mintGo；mkEffects f.mint（面板那行 docMinted、吐司 docMintDone 'gold long v8mint'、島台照「洗」演、S.doc 回預設那張＝不停在三顆灰那頁）；mkAct 音效排掉 mint；openMk 重設 docAsk／docMint；state().doc.ask
- [x] content C.v8.ui：docMintSub 改「這張變成{tag}」；新 docMintBtn／docMintHas／docMintAce／docMintMax／docMinted／docMintDone；check-content V8_UI 加六個鍵＋V8_DOC_HOLES（空格）。check-content 過
- [x] stalls.css：.st-dact.three（三欄、標題 13px 不斷、原因 10px 兩行 text-wrap:balance、字距 0）、.st-dmsg.m3、mintNo／mintGo ≥46、.st-dmini .v8t 9px、.lb-toast.v8mint（keep-all＋balance）
- [x] 量（probe-doc.mjs；面板自然高 vs 上限 round(vh×0.55)）：洗完那頁 375×548 297／301、360 336／352、390 336／365、430 336／513；先問那頁 375 241；整新完 375 297。不捲（nat＝client）。
      截圖 shots/doc-{b,w,ask,go}-*.png 看過：三顆一排、原因兩行平分、首版／簽名封面小字、先問那句、吐司兩行不拆「近全新」
- [x] e2e-v8 U20–U24 寫進去（runSizeU4，第四部分；V8_ONLY 篩得到）：docMarket／docEnter／docTap／settle4／docSt／docLay（自然高 ≤ round(vh×0.55)、不捲、鈕 ≥44、鈕上字不截）；截圖 V8_SHOTS4（scratchpad v8/u4/shots/e2e）
- [x] U20–U22 375×548 過；U23／U24 375、360 過（U23 原本設「≤6 秒」上限：實際 6.4–7.9 秒＝熟客還在推門〔askAway〕，不是客人那句擋；拿掉上限，改「老闆那句出來時已在的客人等點泡泡每一句都滿 1.5 秒、還在、不相交」）
      時間線探針 probe-r4t.mjs（375）：老闆自己那句 0.9 秒（點掉）→ 客人等點那句 1.7 秒 → 熟客進門 8.8 秒 → 老闆第一次那句 9.7 秒（客人那句還在）
- [x] check-content、lint-copy、tutorial.test（509837）、engine.test（3078420）、check-covers、t8.sh 全過
- [x] U20–U24 四尺寸 20/20 過（scratchpad v8/u4/logs/u20-24-4sz.log）；截圖 shots/e2e 看過（醫生進攤／整新完／先問／收攤停住、R4、R6）
- [x] e2e-v8 全部四尺寸：116／120（logs/v8-all.log；沒過的 4 個全是 U20：跑到一半改了醫生設計，舊測項配新畫面），U20–U22 用定版重跑四尺寸 12／12（logs/u20-22-final.log）；
      e2e-v8 其他測項（U1–U19b 等）不碰醫生／newstalls，結果照算
- e2e-stall 14/14。e2e-market 第一輪 #16 [390] 沒過：M5 全點的策略點擊（policyTaps 'press'）假設「點上面那一列只能壓的那張＝直接挑軸」；R1 之後那張也能整新時不跳（docPressOnly 規定不吃掉整新）。
      改 tests/e2e-market.mjs policyTaps 一行（mintNow：那張在 cur.mint 且 E.mintCan＝照舊先點「重壓」），不改遊戲。重跑 MK_ONLY=16 待驗
- e2e-market #16 改了 policyTaps 之後重跑：還是不過：市集 17 下（≤16）、醫生單攤 8 下（≤7）。「新到那張不直接挑軸」每壓一次多一下（點那張→重壓→軸），撞 11-27 主線 M5 判準（每攤 ≤7、一般輪 ≤16）。
      **改設計（裁定 10）**：docPressOnly 回到原樣（點新到那張照舊直接挑軸），挑軸那頁在那張也能整新時，軸下面多一列「整新（$2,000）這張變成近全新」（.st-dact.one，一行排、44 高）。
      整新一下就按得到＝沒被吃掉；M5 不多一下。e2e-market policyTaps 那一行改回原樣（git diff 空）。
      量：挑軸＋整新那頁 375×548 297／301（max-height:620 內 .st-dq.m1 2px、.st-dact.one margin 4px）、360 335／352、390 335／365、430 335／513。截圖 shots/doc-axm-*.png 看過（標題、原因置中一行）
      U20 跟著改：點新到那張＝挑軸＋整新那列（亮）→ 算了；整新過＝挑軸那頁沒有整新那列；下一場市集從挑軸那頁按整新做得了（籤、錢、吐司、回三顆）。375、360 過
- [x] 六支 e2e 兩尺寸（390×664、375×548）：e2e-stall 14／14、e2e-crowd 73／73、e2e-econ 54／54、e2e-v7 92／92、e2e-fb1 26／26（logs/fb1-sep.log）；
      e2e-market 定版重跑 50／51（#16 兩尺寸都過；#15e [390] snackSwap #app 溢出 16 px，四支瀏覽器並行時；單獨重跑 MK_ONLY=15 [390] 10／10 過，飲料攤不是這一棒改的）
- [x] 定版後 check-content、lint-copy 重跑過；stalls.js node --check 過


## 裁定（U4 自己定的；判準：有先例／可逆）

1. R6 選「！」浮上來（錨點 .cw-askon z-index 8 ＞ 泡泡 5–7），不讓泡泡讓位：熟客會走動，泡泡跟著讓會跳來跳去；「！」本身 pointer-events none，點泡泡照舊點得到。代價：「！」站到泡泡左緣時會壓到泡泡邊框（375 截圖 u4-r6-natural），字沒被蓋。
2. R4 的 1.5 秒從 v8FirstSay 第一次看到那個泡泡算起（每 300 ms 看一次；實際比泡泡出來晚 0–300 ms，只會更保守）。老闆自己別的話（等點的也算）照舊擋；計時的挑戰者開場白（UI.fSayTill）照舊擋；熟客還在推門（askAway）照舊擋：「點他看看」要他進門才說。
3. 整新先問那頁沿用 C.v8.ui.askSwap／askSwapGo（委託換籤那一句同一套），「算了」沿用 shopUi.sellNo；不另開新字。
4. 整新的島台清潔墊動畫沿用「洗」那一下（S.docFx kind 'wash'）。
5. 能整新的候選只在這一攤還能整新時接在上方那一列（整新過就不接，免得一列全是灰的）；剛整新的那張留在列上（封面「近全新」看得到）。
6. 整新完清潔墊回到預設那張（S.doc＝null）：不停在三顆都灰的那頁。
7. 整新完的吐司帶近全新的效果句（docMintDone：「《專輯》變成近全新：被剋少扣 3，剋中少扣 2。」），'long'＋keep-all＋balance（不拆「近全新」）。
8. 進攤時就沒錢（三顆全灰）照舊讓它開：進醫生不花錢，玩家看得到價錢；做完動作後沒事可做＝引擎 doctorCan → 收攤停住（U22 a／b／c 驗）。
9. U23 不設「老闆那句幾秒內要出來」的上限：實測客人那句出來後 6.4–7.9 秒才說，是熟客還在推門（askAway），時間線探針確認不是客人那句擋。
10. R1「docPressOnly 不能吃掉整新」照 M5（每攤 ≤7 下）解：點新到那張照舊直接挑軸，挑軸那頁加一列「整新」（那張能整新時）。不採「點了不跳、回三顆」：M5 全點醫生壓兩次＝8 下，超過主線判準。

## 交件（給主線）

- 改的檔：stalls.js（醫生那段）、stalls.css、ui.js（v8FirstSay）、crowd.js（askMark）、style.css（.ds-anc.cw-askon）、content.js（C.v8.ui docMint*）、tools/check-content.mjs（V8_UI＋V8_DOC_HOLES）、tests/e2e-v8.mjs（第四部分 U20–U24）、本檔
- index.html 的 ?v=124 沒動（stalls.js／stalls.css／ui.js／crowd.js／style.css／content.js 都改了，主線收件時一起換號）
- 醫生面板最上面那句 fairLines.doctor「膩了就洗，新到的可以重壓。」沒提整新（改那句屬攤位招呼語，不在 C.v8.ui，留主線定）
- R6 代價：「！」浮在泡泡上，熟客站到泡泡邊上時「！」會壓到泡泡框（字沒被蓋）

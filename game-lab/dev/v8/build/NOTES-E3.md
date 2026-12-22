# v8.1 引擎棒（E3）施工筆記（NOTES-E3.md）

權威：`MAIN.md` 第二輪（v8.1）R1–R8 → `SPEC.md` r2 → `VERIFY.md`。範圍：engine.js、content.js 的 C.v8、sim.mjs、test/engine.test.mjs、tools/check-content.mjs、dev/v8/build/rulers.mjs、TUNING.md。不改畫面檔。

## 進度（容器重啟後從這裡接）

- [x] 讀 MAIN（R1–R8）、SPEC、VERIFY、NOTES-E1／E2、TUNING
- [x] 1 R5 程式：encWhen 四種條件都吃 'sign'；v8SignState／v8TagInfo（engine）；content fx.sign「剋中直接讓王牌翻面」＋signNone／signDone；check-content V8_UI 加三個鍵＋兩條擋；evPick v8SignV 一般化（v8SignFree）
- [x] 1b R5 測試 #61（四種條件各一格＋沒籤不成立＋一場一次＋王牌五種狀態不翻＋本來就成立不記 via＋v8SignState／v8TagInfo）、#63（簽名估值四種條件、done 不算）、check-content 擋四格
- [x] 2 R3 程式：v8BinWord（曲風那一箱；找不到＝ui.blindPop「流行」）、blindView 改用它、v8BlindPool 多一條（寫不出詞的不收：出貨卡池 0 張被濾，池子不變）
- [x] 2b R3 測試 #61（抽 2,000 包＋v8BinWord 單張順序；舊的那格 words[1]／bin 改成 v8BinWord）
- [x] 3 R1 程式：mintQuote（整新先問；同錯誤碼）。doctorGoods／doctorCan 讀過：本來就對（候選＝非王牌非近全新；doctorCan 只在候選非空、額度、錢夠時算整新）
- [x] 3b R1 程式補 mintCan（亮不亮）、doctorCan 匯出（同一條）；測試 #61（候選、mintQuote 同錯誤碼、洗完留不留／收攤四種）
- [x] 3c 筆記「給 U4」一段（下面）
- [x] 4a 量尺第一次跑完（scratchpad v8/e3rulers/out-first.txt）：W1 −0.5／+0.5 過、W2 +3.1／3.85 過、W4 1.07／1.91 過、W5 20.0%。開那 6 支 JSON 跟 §3（w1chk/early）除了 meta.patch 逐值相同；關那 6 支逐位元相同
- [x] 4b sim／rulers 加「靠簽名翻面每場幾次」（v8x signFlip）→ 重跑開那一組（表除了新欄逐值相同；看色背的 0.045、新手 0.055；頂點卡試做 --apex 第 0 批 0.046）→ TUNING §4 v8.1 寫好（沒回退）
- [x] 中途：check-content、lint-copy（exit 0、2,816 句）、check-covers OK、tutorial.test 509,837／0、T8 過（T8_DIR＝scratchpad v8/e3t8）、ENGINE_ONLY 61（176／0）、63（40／0）
- [x] 5 全套測試（最後一次改檔之後）：engine.test 3,078,420／0；tutorial.test 509,837／0；check-content 通過；lint-copy exit 0（2,816 句；LINES-REVIEW.md 重寫，多 signNone／signDone／blindPop 三列、fx.sign 換字）；check-covers OK（67 張、16 區）；T8 過（n=60、基準 6ea4269af1f4）

全部做完，等主線收件。

## 改了哪些檔（全部用 Edit／小段 python 換字，沒有整檔覆寫）

- `engine.js`：encWhen（四種條件吃 'sign'）、v8SignState／v8TagInfo（tagStep 後面）、v8BinWord（v8Dec 後面）、v8BlindPool 多一條、blindView 用 v8BinWord、mintCan＋doctorCan 重寫成同一條（邏輯等價）＋mintQuote（doctorCan 後面）、v8SignV／v8SignFree（evPick 前面）、檔頭 v8 那段、匯出多 v8SignState v8TagInfo v8BinWord mintQuote mintCan doctorCan。
- `content.js` C.v8.ui：fx.sign 改「剋中直接讓王牌翻面」、新 signNone／signDone／blindPop；C.v8 檔頭註解兩行。
- `tools/check-content.mjs`：V8_UI 加 signNone 14、signDone 14、blindPop 6；signNone／signDone 不准數字與樣板；fx.sign 不准再寫「看穿」。
- `dev/v8/build/TUNING.md`：最後加「## 4. v8.1」一節。
- `LINES-REVIEW.md`：lint-copy 自動重寫（不是手改）。
- `sim.mjs`：v8x 每段多 `signFlip`（log 的 enc.via 'sign' 幾次）；檔頭兩處註解。
- `dev/v8/build/rulers.mjs`：每支策略多 signFlip（每場），每趟那張表多一欄「靠簽名翻面（每場）」；舊 JSON 沒有＝—。
- `test/engine.test.mjs`：#61（R5 一格、R3 一格、R1 一段、check-content 擋四格、盲選三個詞那格改用 v8BinWord）、#63（簽名估值四種條件、done 不算）。

## 裁定（自己定的；可逆）

1. **簽名＝條件直接成立，但只在「等翻面」那段時間**（Q.state 'wait'、這手 ≥ Q.from）。王牌還沒丟出去（idle）簽名剋中不做事、不預存；已經翻過（hit／next／carry／done）也不做事。理由：四種條件本來就只在丟出王牌之後才看，「翻面」字面就是「丟出去的王牌翻回來」；預存一次等於新機制。主線不同意就改 encoreStep（idle 時記一筆）。
2. **條件本來就成立的那一手**（看得出來的唬、上一手也剋中、聲望已經在線下）照舊回 true、不記 via 'sign'（跟原本看穿那條一樣：簽名沒多給什麼）。
3. **唱片資訊那一行三種寫法**（v8TagInfo 照 v8SignState）：
   - on（王牌還沒丟、或丟了在等）：「簽名：剋中直接讓王牌翻面。」（主線給的例句）
   - done（這場翻過了；含上一場留下來的 carry）：「簽名：這場王牌翻過了，剋中不再翻。」
   - none（這張王牌不會翻面：例 ?v7=0 的輔助牌 Lv1）：「簽名：你的王牌不會翻面，沒有作用。」
   - 包包、戰利品這些不在對決裡的地方：照「下一場開打會怎麼建」判 on／none（fightSetup 同一條；畫面開打帶的 apex 旗標要傳 {apex: !!UI.apex}）；run.duel 在＝照那一場。carry 在對決外不算 done（那是下一場的事、「這場」兩字對不上）。
4. **結果框那行 signLine「簽名：算你看穿」沒改**：R8 點名接這句；出貨的六張輔助牌翻面條件全是看穿（v7 flip），字是對的。建議（給畫面／主線）：duel.js v8Ct 只在同一手有 `{t:'encore', via:'sign'}` 時出那一行，沒翻（還沒丟王牌、已經翻過）就只留籤的生效記號，不然「算你看穿」會在什麼都沒發生時出現。
5. **盲選第二個詞（v8BinWord）**：原本在曲風箱（V8_ASK_BINS 那 13 箱）照寫；策展箱（新進、店長推薦、店長推薦精選＝bins 裡不在那 13 箱的）改寫曲風箱：先子曲風（城市流行、獨立搖滾、獨立流行的 rule.sub 對 card.subs；精選新卡沒有 subs，只有核心卡會走到），再地區台灣＝台灣、否則第一個曲風對 rule.cat（electronic＝elec），再其他曲風；都沒有＝「流行」（ui.blindPop；出貨卡池只有標 pop 的走到，店長推薦裡 59 張）。不看稀有度（精選箱的史詩／傳奇也寫得出曲風）。不用地區寫「日本」之類：資料裡有 K-pop 標成 jp，會誤導。
   - 盲選池多一條「寫得出詞」：出貨卡池 0 張被濾，池子、抽法、sim 逐位元不變。
   - blindView 的 `bin` 改成曲風箱的鍵（「流行」那種是 null）、`binZh`＝紙上那個詞；不再給原本那一箱（拆開前不給 id 照舊）。畫面只用 words，沒有影響。
   - 抽 2,000 包：1,313 包原本會寫策展箱（65%），現在 0。
6. **整新（R1 引擎面）**：doctorGoods 的候選本來就是「包包裡非王牌、非近全新」（有首版／簽名的也列：換掉要先問），doctorCan 本來就只在候選非空、額度、錢夠時才算整新——讀過確認、沒改邏輯；為了畫面好用另外匯出 mintCan（亮不亮）、doctorCan、mintQuote（先問）。
7. **evPick 簽名估值一般化**：不再只看 when 'caught'；「這手本來就會成立」照條件判（v8SignFree）；另外加「這手 ≥ Q.from」（頂點卡發動那一手簽名翻不了，舊算法會多算）。

## 給 U4（唱片醫生整新畫面）

- 攤上的資料（`run.pending.cur`，kind 'doctor'；v8 doc＋tag 開著才有這幾個鍵）：
  - `cur.mint`：能整新的卡 id（包包裡非王牌、非近全新；有首版／簽名的也在裡面）。清潔墊上方那一列＝原本的 worn／fresh 再加這些。
  - `cur.mintN`／`cur.mintMax`（這一攤整新過幾張／一次市集最多幾張，出貨 1）、`cur.mintPrice`（$2,000＝重壓的價）。
  - 醫生動作照舊 `cur.n`／`cur.max`（2；整新也算一個動作）。
- 第三顆鈕亮不亮：`E.mintCan(run, cur)`（醫生還有動作、有候選、這一攤還有額度、錢夠）。錢不夠或沒候選＝灰。
- 醫生還有沒有事做：`E.doctorCan(run, cur)`（洗／壓／整新任一）。做完一個動作後引擎自己判：false＝自動收攤（`p.cur` 變 null、effects 多 `{close:'doctor'}`），不會停在全部灰鈕那頁。進攤時就全灰的情況畫面自己用 doctorCan 決定。
- 先問：`E.mintQuote(run, C, cardId)` → `{ok:true, id, from, price}`；`from` 是 'first'／'sign' 就先問一句再做（現成的字：`C.v8.ui.askSwap`「這張已經是{from}，要換成{tag}嗎？」＋`askSwapGo`「換成{tag}」，{from}＝籤名、{tag}＝「近全新」）。不成＝`{ok:false, error}`，錯誤碼跟下面 choose 一樣。不改 run。
- 做：`E.choose(run, C, {type:'stallAct', act:'mint', cardId})` → effects `{mint: id, from, spend}`、`{tagCard: id, k:'mint'}`（＋第一次動作的 `{slot}`、收攤時 `{close:'doctor'}`）。
  - 錯誤碼：noStation（不在攤上）／noSlot（時段用完）／doctorMax（醫生兩個動作用完）／badAct（v8 關）／mintMax（這一攤整新過了）／notInBag／ace／minted（已經近全新）／money。
- 整新完的吐司：現成的 `C.v8.ui.askDone`「《{album}》換成{tag}了。」可以直接用（{tag}＝近全新）；要另一句就在 C.v8.ui 加一個鍵（check-content V8_UI 白名單要一起加）。

## 給畫面（cardinfo 的 v8InfoTag；誰接都可以）

- 唱片資訊那一行改叫 `E.v8TagInfo(src, C, k, {apex: !!UI.apex})` → `{k, name, fx, line, sign?}`：對決裡 src＝`d`（duel），其他 src＝`r`（run）。數字照 src.v8 的快照代入（跟現在 v8InfoTag 一樣）。現在 ui.js 自己拼 `fx[k]`：不改也會出「簽名：剋中直接讓王牌翻面。」（content 的 fx.sign 換了），只是沒有 done／none 兩種。
- `E.v8SignState(src, C, {apex})` → 'on'／'done'／'none'（畫面要另外標的話用）。

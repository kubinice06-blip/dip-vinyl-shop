# v8 第 1 棒：引擎（一）施工筆記（NOTES-E1.md）

規格 `dev/v8/SPEC.md`（r2）。範圍：§1、§2、§3、§5 的引擎與資料（不做畫面、不做委託）。

## 進度（容器重啟後從這裡接）

- [x] 讀規格、讀現行 v7 開關做法
- [x] content.js `C.v8`（C.v7Tag 後面；rules.ask 先關）
- [x] engine 核心段（v7Held 後面）：V8_RULES/V8_SEC/V8_DUEL/V8_IMPL/TAG_KINDS、v8Parse/v8Snap/v8Of/v8Duel/v8On/v8Key/v8TagRoll/v8Stats、tagOf/tagAce/tagSet/tagDrop/tagSync/tagsOf、v8RowTag、tagStep、盲選 v8BlindPool/v8BlindPick/v8BlindRoll/blindCur/v8Dec/blindView
- [x] engine 接線：newRun run.v8、fightSetup/startDuel st.v8＋st.pTag（encStart 切磋 v8:false）
- [x] 唱片籤：outcome 最後一步 tagStep（hyp 'off' 不算）、encWhen 'caught' 回 'sign'、resolveTurn sum.tag／log.tag／stats.tag／事件 {t:'tag'}、preview.tag、view.tags/pTag/lastTag、debugOutcome.tag
- [x] 籤跟著唱片走：sellCore 回 tag、applySell effect 帶 tag＋tagDrop；choose 包裝層成功後 tagSync；switchAce 後 tagSync；fixWaveC 清
- [x] 戰利品／寶箱帶籤：finishFight 有 extra（loot／chest）才 v8RowTag → pending.tags；choose take 拿了 tagSet＋effects {tagCard, k}
- [x] 盲選：advance 尾、jumpTo、draftDone 叫 v8BlindRoll（run.shop.blind）；blindView；choose {type:'blindBuy'}
- [x] 唱片醫生「整新」：doctorGoods 多 cur.mint／mintN／mintMax／mintPrice；marketAct doctor act 'mint'；doctorCan 算進去
- [x] sim --v8 off|all|清單（report.v8）、ui ?v8=（V8Q → newRun o.v8）、t8.sh 加 --v8 off（T8 過，n=60）
- [x] check-content v8Problems（contentProblems 也叫）、lint-copy C.v8.ui 那一節（過）
- [x] engine.test：C0V8／V8OFF 包好（#1–#60 用 v8 關的拷貝）；#61 寫好
- [x] 全套測試（數字見最後一節）
- [x] 第二輪（容器重啟後接手複核）：全套重跑全過；#61 三種籤的扣法補「疊翻面」四格（下一手剋中多扣、+1 星、v7 A4 下一手再多扣、翻面＋品味＋配件），規格 §8 要的「含翻面」原本少這一格
- [x] e2e 冒煙（v8 預設開著、畫面還沒接：e2e-market 26/26、e2e-loot 7/7、e2e-v7 46/46，390x664）

## 確認過的現行事實：翻面（看穿）的觸發與「一場一次」

規格 §2.1 要先確認現行翻面，簽名只是多一個觸發來源。讀 engine 確認：

1. 翻面狀態在 `duel.p.enc`（startDuel 建；要 `opts.encore`、`pDef.ace`、`pDef.encNum`，而且 `encOk(ec)`、頂點卡模式或 `give 'again'`）。序章、切磋（`encore:false`）沒有。
2. 狀態機：`idle` →（王牌丟出去／頂點卡發動，`encFire`）→ `wait`（`from`＝7 星王牌那一手、頂點卡下一手起）→ 條件成立 → `hit`（give 'again'）或 `next`（'star'／'hit'）或當場回聲望 → `done`。
   **條件只在 `state === 'wait'` 而且 `n >= from` 時看**（encoreStep）；一成立狀態就離開 `wait`，所以一場只成立一次：這就是「一場一次」的實際條件。
3. `when 'caught'` 的條件（encWhen）：`r.kind === 'counter' && r.toE > 0`（剋不動、同色不算）→ 有 `dbg.caught` 就照它 → `lieOf(hint, 他出的色)`（看得出來的唬：明指說謊、半指出他說不出的那色）→ v7 `flip.readCaught`（`Q.read`）：他這手 `why === 'read'` 也算（回 'read'）。
4. v7 A4 出貨：六張輔助牌一律 `when 'caught'`（v7Flip）。v7 關或 `?fac=1` 時翻面條件照各張原本的 `when`（combo2／sameWin／lowhp）。

**v8 簽名接法**：outcome 最後一步把 `r.tag = {k:'sign', to:'e', n:0}` 掛上（只在剋中而且 toE>0）；encWhen 'caught' 在 lieOf 之後、read 之前多一句 `if (r.tag && r.tag.k === 'sign') return 'sign'`；encoreStep 把 'sign' 跟 'read' 一樣記成 `via`（事件 `{t:'encore', via:'sign'}`、log 那手 `enc.via`、view().enc.via〔v7 a4 開著才給 via〕）。
其他什麼都不動：一場一次照第 2 條；翻面條件不是 'caught' 的王牌（v7 關時的某些張）簽名不觸發任何東西。

## 裁定（自己定的；可逆，主線看了不同意就改）

1. **run.v8 序章那一趟也寫**（規格 §1「序章那一趟打完進第 1 位起才有」）；序章那一場 fightSetup 不給（prologue）。跟 v7 不同（v7 要 v7Prologue），所以 ui.js 不用另外給旗標。
2. **切磋（encStart）不帶籤**：fightSetup 多收 `o.v8 === false`，encStart 傳 `v8:false`（跟 v7 一樣）。
3. **籤最後才加減，而且在頂點卡 apexInfo 之後**：outcome 的 `hyp === 'off'`（apexInfo 比的 base）不算籤，所以「輔助牌這手多扣幾」不會把籤的 +2 算進去。回聲望（吸血等）照籤之前的 toE 算，不重算。
4. **近全新的「最少扣 1」**：被剋 `toP = min(toP, max(min, toP − cut))`、剋中 `toE = min(toE, max(min, toE − pen))`：本來就 ≤min 的不會因為 min 反而變多；被剋 toP 已經是 0（例：防塵套擋光）就不動。**首版被剋**照加 pen（就算 toP 是 0；跟現行鑽石唱針「被剋多扣」同一個做法：防塵套減完之後才加）。
5. **簽名只觸發翻面**：不算監聽喇叭的 caughtHit、不算異端拆穿（那些照「看得出來的唬」）。簽名剋中沒翻面可觸發時（翻面已用過、還沒發動王牌），結果框只有「簽名」這個生效記號（r.tag n 0），不另外做事。
6. **r.tag 只在真的有加減時才有**（近全新碰到最少 1 那條＝沒變＝沒有 r.tag、沒有事件）；簽名剋中一定有（n 0）。
7. **王牌不帶籤**的判斷（tagAce）：卡有 tier（頂點卡）、`C.aces[run.ace]`、`run.aceId`、`apexAceId(run)` 都算。startDuel 也把 pDef.ace 從 pTag 濾掉。
8. **籤跟著走**：離開包包的路全走 choose（sell／stall 的寄賣與賣一張）或 switchAce，所以只在 choose 包裝層成功後、switchAce 之後叫 tagSync；applySell 另外 tagDrop（effect 帶 tag）。籤的價錢：**賣回價不因籤改**（既有價格不動）。
9. **戰利品「這一趟第一次必有」**：第一個「列」（戰利品或寶箱，哪個先來算哪個；中繼點開局第一列就算）；序章那場的掉落不算、不帶。run.tagLoot＝這一趟擲過幾列。籤落在哪一張＝hash（三張裡任一張，含金邊／鎮店盤）。
10. **盲選內容**：`wcPool(wcTh(pos,'good'))`（好貨那一階）再濾：有 year、`C.bins[bin].zh` 有字、**原本那一箱不是「新進」**（那一包就擺在新進：提示等於沒說）、**最高那一色唯一**（兩色同星＝「最高那一色」說不準）。不重複：包包、所有箱子架上、特價箱（skip.hard＝永遠不放回）。
11. **盲選年代詞**：1950–1990 年代寫兩位（「70 年代」），其他寫四位（「2000 年代」「1940 年代」）。樣板 `C.v8.ui.blindDec`。
12. **盲選時機**：advance（每位之間）、jumpTo、draftDone 換一包；沒買的被下一包蓋掉＝收回。存在 `run.shop.blind`；blindCur 讀存的（不對就重算，舊存檔沒有也有）。買了算 `stats.bought`（一趟留一張不算它，跟櫃檯買的一樣）。
13. **整新**算醫生的一個動作（cur.n＋1，醫生一次兩個動作 acts 2）；一次市集最多 doc.max（1）張（cur.mintN）；價錢＝doc.price＝重壓 $2,000（check-content 擋不一樣）。換掉首版／簽名＝effects 的 `from`（畫面先問）。王牌、已經近全新的不列。
14. **doctorCan 算整新**：還能整新就不自動關攤。副作用：v8 開時，現行策略在醫生攤洗／壓完之後多一步「done」（只有 stats.c.mk.back 多 1；run 其他欄位一樣，#61「同一個種子 v8 開關」那條驗過）。策略要不要整新＝第 2 棒。
15. **tag 沒開但 blind 開**：盲選照樣有、不帶籤；**tag 開但 loot 關**：戰利品不帶籤。籤的來源都要「tag＋自己那條」兩條都開。
16. **v8 統計**：`run.stats.v8 = {rowTag, takeTag, blind, blindSpend, blindTag, mint}`（v8 關不建）；`duel.stats.tag = {first, mint, sign, n（實際加減合計）}`。

## 給第 2 棒的介面（策略、委託、畫面都從這裡接）

引擎全部匯出（engine.js 尾巴）；檔頭 `// v8` 那一段有摘要。

- 開關：`v8On(run｜duel, 'tag'|'blind'|'ask'|'doc'|'loot')`；`run.v8`（快照）、`duel.v8`／`duel.pTag`。委託要在 `V8_IMPL` 加 'ask'、content `rules.ask` 打開（check-content 會擋「沒接上就打開」）。`C.v8.ask = {from:3, perRound:1, by:{}}` 已留空殼，`by` 要補六位熟客（xiaoyu akai datou laochen zhoujie afang）；ask 打開時 check-content 會要求每位都有、`ui.askHint` 有 `{dec}{bin}`、`ui.askIni` 有 `{ini}`。
- 籤：`tagOf(run, id)`、`tagSet(run, content, id, k)`（委託換籤直接用；回 from＝原本的籤，畫面先問）、`tagDrop`、`tagSync`、`tagsOf(run, content, ids)`、`tagAce(run, content, id)`（能不能帶籤）、`TAG_KINDS`。種類抽法 `v8TagRoll(run.v8, key, p)`（hash01(key#p) < p，種類照 tag.w）。雜湊鍵用 `v8Key(run, '標籤#…')`。
- 對決：`preview(st, act, e).tag`、clash 事件／`st.last`／`st.log[].tag`＝`{k, to:'e'|'p', n}`、事件 `{t:'tag', k, n, to, id, hand}`、`view(st).tags`（對齊 hand）／`pTag`／`lastTag`。策略看籤：`view().tags[i]`；算剋中扣多少直接用 preview／hitFloor（已含籤）。
- 戰利品：`run.pending.tags = {id: k}`（翻開才給玩家看＝畫面管）；choose take 自動帶。
- 盲選：`blindView(run, content)` → `null｜{pos, price, words:[年代, 箱子中文, 屬性全名], dec, decade, bin, binZh, attr, attrZh, bought, can, why, id?, tag?}`；`choose(run, content, {type:'blindBuy'})` → effects `{gainCard, spend, blind:true}`＋`{tagCard, k}`；錯誤 off／notNow／noBlind／sold／owned／bagFull／noMoney。策略值得買不買：看 words 裡的屬性、價錢、包包缺哪一軸（拆開前不能看 id）。
- 整新：市集唱片醫生 `pending.cur.mint`（可整新的 id）／`mintN`／`mintMax`／`mintPrice`；`choose {type:'stallAct', act:'mint', cardId}` → effects `{mint, from, spend}`＋`{tagCard, k:'mint'}`；錯誤 badAct（v8 關）／mintMax／notInBag／ace／minted／money。現行 doctorPick／doctorValue 不會整新。
- 統計：`run.stats.v8`、`duel.stats.tag`（sim 量 W4／W5 用；W4 要另外數上場五張帶籤幾張＝`tagsOf(run, content, lineupOf…)`）。
- sim：`--v8 off|all|清單`、`report.v8`。策略還沒接（第 2 棒）。
- 畫面字：`C.v8.ui`（tag 籤名、fx 效果句 {hit}{pen}{cut} 樣板、chip、signLine、tipTag、infoLine、blind、blindBuy、blindDec、ownerBlind、docMint、docMintSub）；lint-copy／check-content 已掃。委託的字（askHint 等）白名單在 check-content `V8_UI`，可以直接加。

## 沒做／留著的

- 委託（§4）整條：第 2 棒。`V8_IMPL` 不含 'ask'；`C.v8.ask.by` 空。
- 策略（買盲選、整新、看籤出牌、拿戰利品挑帶籤的）：第 2 棒。現行策略完全不看 v8（cPolicy 拿戰利品照舊、不買盲選、不整新）。
- 畫面：沒動（ui.js 只加 `?v8=` 傳進 newRun）。注意：v8 預設開著，畫面還沒畫盲選、籤、整新按鈕；唱片醫生洗／壓完若還能整新，攤位不會自動關（玩家要按「好了」）。
- 量尺（§7 W1–W7）：沒跑（策略還沒接，量了也不準）。

## 測試（第 1 棒交件時）

- `node game-lab/test/engine.test.mjs`：3,078,266 passed、0 failed（#1–#60 用 V8OFF 拷貝、黃金一條都沒改；#61 新，ENGINE_ONLY=61 單跑 107 條）
- `node game-lab/test/tutorial.test.mjs`：509,837 passed、0 failed；chars／crowd／hit／shop：全過（第一輪跑的）
- `node game-lab/tools/check-content.mjs`：過；`node game-lab/tools/lint-copy.mjs`：過（LINES-REVIEW.md 重寫，多一節「v8・畫面字」）；`check-covers`：過
- `bash game-lab/dev/v7/build/t8.sh`：過（加了 `--v8 off`）（基準 6ea4269af1f4、n=60、sha256 53bc66ec…）
- e2e 冒煙（v8 預設開著、畫面還沒接，只看引擎改動有沒有弄壞現有畫面；390x664 一個尺寸）：e2e-market 26/26、e2e-loot 7/7、e2e-v7 46/46（另三個尺寸沒跑：畫面沒動，留給畫面那一棒的 e2e-v8）

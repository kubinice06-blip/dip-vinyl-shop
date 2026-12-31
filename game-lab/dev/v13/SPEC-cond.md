# 片況（?v=144）規格

店主 2026-12-23：「讓每一張專輯分成不同的片況 每次出牌都會減損耐久直 可以靠找老闆洗片恢復一些 但最大值每次都會永久下降（這個數值隱藏 只顯示片況…）最後壞了就不能播放了 如果想要就得碰運氣再從店裡買回來」
店主 2026-12-24：「片況就是我說的new nm+這個系統」＝六級英文照他寫的：**NEW → NM+ → NM → VG+ → VG → FAIR → 壞了**。

## 0. 規則（engine.js「片況」那一段；數字在 content.js `C.cond.num`；裁定 RULINGS 279 起；實測 MEASURE-cond.md）
- 主線對決**打贏**之後，這場出過幾次就耗幾格；一場再多也只掉到 FAIR；開打時已經是 FAIR 又出過＝打贏後壞掉（離開背包）。打輸、說情重打前那場、切磋、序章都不算。整場照開打時的等級，貼紙不會在對決中途變。
- VG、FAIR＝有雜音，最高的那個屬性少 1 星（最低 1 星）。其他四級沒有差別。
- 洗片（一張 $400，兩位客人之間）：第一次回到 NM、第二次只到 VG+、之後洗不動。只收有雜音的。有洗碟機（`relic: 'washer'`）＝每一輪前兩張免費（`E.condFree(run)`）；它原本「聽膩的唱片剋中多扣 3」在片況的一趟不算。
- 背包最少留 8 張（`E.bagKeep(run)`；賣給老闆、攤位、寄賣、買的時候一起賣，四個地方同一支；沒有片況的一趟＝5 張）。
- 起始：老闆送的五張照那一派由強到弱＝VG+、NM、NM、NM+、NEW（`start.gifts`，engine `condGift`；同一派每次都一樣、換派照新的）；從唱片櫃帶來的、箱子、盲選、電台、委託買到、攤位買的＝NEW；藏家木箱＝NM+；打贏挑的＝NM；特價區（開局免費挑的三張也是）、挖到的＝VG+。
- 壞了：老闆下一輪起找找看（這一趟第一次一定找到，之後每輪一半），找到＝特價區第一格、照原價、NEW。背包剩不到五張＝老闆補到五張（算他送的）。
- 賣掉、寄賣出去、播壞的，這一趟不再進貨（箱子、想要清單、特價區、盲選、電台、委託、攤位、補位都扣，`E.condOut(run)`）；播壞的只有老闆找得到。客人自己帶來的那張照掉。剛播壞的，這位客人的領獎頁不會又給。
- 委託「換一張同樣的」：至少變 NM，洗過幾次照留。重壓的那顆星跟著那張走。↑（收了會變強）把背包裡的雜音算進去。
- 有雜音或洗過的：最多賣 $200；寄賣不收。唱片醫生：沒有洗，只剩重壓、整新（整新會洗到現在能到的最好，一張一趟一次）。冬瓜茶只補聲望。
- 「近全新」這個籤在有片況的一趟叫「平整」（代號、效果、顏色 `.mint` 都不變）。
- **沒有片況的一趟（舊存檔、`?v9=0`、`?cond=0`）與序章那一場：畫面一個字、一個元素都不能變。** 這是紅線。判斷一律用 `DipLabCond.on(run)`（對決裡看卡上有沒有 `c.cnd`），不要自己看 `run.v9`、網址、`C.cond.on`。

### 引擎給的（畫面只讀，不自己推）
- 卡上（對決裡你的每一張、`E.effCard(C, run, id)`）：`c.cnd = {g 等級字串, i 0–5, noisy?1, ax? 少星的屬性 c|o|h, from? 原本幾星, n? 少幾星(0|1), last?1 快壞}`，星數已經扣好；`c.wornAxis = ax`（現成的橘字 `.stars b.wn` 直接能用）；**沒有 `worn`、`ear`**，所以聽膩的斜紋、黃點、−n 自然不出。對手的卡與王牌沒有 `cnd`。`duel.condOn===true` 只有主線（切磋＝undefined，但卡上照樣有 cnd）。`duel.p.plays[id]`＝這場出過幾次。
- `E.condWashList(run, C)` → `[{id, g, to|null, last, spent, washed, main}]`（洗得動的在前、快壞的在前、星高的在前）；`E.condWashQuote(run, C, ids)` → `{ok, price, each, free, list, error: 'noMoney'|'notNow'|'spent'|'clean'|…}`；`choose({type:'wash', ids:[…]})` → `effects:[{washed:id, from, to, spend}]`。
- 打贏那一下：`out.cond`＝`pending.cond`＝`{down:[{id, from, g, n?}], broke:[ids], fill:[ids]}`（n:0＝那張最高只有 1 星，沒少）；還沒演的壞掉記在 `run.cond.news` `{t:'broke', ids(強的在前), fill, pos}`、找回來 `{t:'found', id, round}`；演完、玩家點過才 `E.condSeen(run, 'broke'|'found')`＋存檔（＝演到一半重新整理會再演一次）。
- `E.condOf(run, id)` → `{g, i, star, last, washed, to, spent, full}`（full＝洗滿了，還乾淨也算）。`E.condOffer(run, where, id)`（where：gift bin blind ask trade market loot spar chest draft consignGet bargain dig warehouse gear）→ 等級字串；`E.condFind(run)`＝老闆找回來、擺在特價區第一格的那張 id。`E.condFree(run)`＝這一輪洗碟機還能免費洗幾張。`E.bagKeep(run)`＝背包最少留幾張。
- `E.sellQuote` 多 `low:true`（被壓到 $200）與 `cond`；寄賣擋掉的 `error:'badCond'`；整新 `effects` 的那筆 `{mint, …, cond:{from,to}}`；委託換籤 `{tagCard, …, cond:{from,to}}`；`E.mintQuote` 的 error 多 `'minted'`（整新過，或已平整又沒雜音）。
- `E.tagZh(run或duel, C, k)`＝籤的名字（mint 在片況的一趟＝「平整」）。各檔自己的 `v8TagName`／`tagName` 都改成先叫它。

### 共用畫面程式 `cond.js`（`window.DipLabCond`，我已寫好；`cond.css` 樣式）
`on(run?) live() g(id) of(id) offer(where,id) stk(g,{cls}) bag(id) off(where,id) aria(g) ariaOf(id) ariaOff(where,id) allAre(where) ladder(g) line(id) dirty()→{n,last,can,list} canWash() news(t) names(ids) downTx(down) gotForms(字,只剩張數) brokeHTML(news,{cover,owned,first,next}) tileStk(c) tileAria(c) openTx(c,{spar,played}) openKind(c) lowTx(c,attr) washedTx(q) ui(k,o) say(k,o) tip(k,o) tryTx(k,o) zh(g) kind(g) tagMap(run)`。run 省略＝照 `config({run})`（ui.js 開機時設）。沒有片況一律回 ''／null／false。
- 貼紙：`<span class="cnd vg" data-g="VG" aria-hidden="true">VG</span>`，**永遠貼在封面左下角**（老闆教的那句寫左下角）；`.cnd ~ .v8t{bottom:17px}`：貼紙排在籤前面，籤自動往上站。等級字串有「+」，不拿來當 class。
- 字都在 `content.js` 的 `C.cond.ui／say／tip`。**不要改原本任何一句**（聽膩、耐聽、近全新那些舊句子舊的一趟還在用）；缺字就加在 `C.cond` 裡，並在交件時列出來。

## 1. 每一頁長怎樣
1. **對決台上**：每張左下一顆貼紙，六級都貼；讀屏只多念 VG、FAIR。露右緣的那一疊（切磋）貼紙換右下。王牌、對手的不貼；揭曉、上一手、底下小封面、紀錄都不貼。背包那一疊點開的小封面要貼。
2. **打開一張（大封面）**：「老闆送的」同一排多一顆小標，字＝`openTx`（NEW 全新…VG 有雜音、FAIR 再出就壞；這場已經出過、又抽回來＝打贏就壞）；屬性標旁邊原本「5→4 聽膩」的位置＝`lowTx`（「5→4 雜音」）。
3. **箱子大封面**：左下貼紙＝`off('bin', id)`；盲選拆開同 blind。
4. **特價區格子**：左下貼紙＝`off('bargain', id)`，價錢讓到右邊不重疊；老闆找回來那格多一條「幫你找到的」（窄格「找到的」）。
5. **背包頁、賣給老闆、委託換籤**：左下貼紙；星數照扣過的、少的那個橘字。背包頁那句說明＝`ui('bag')`；**最上面一顆「洗片　n 張有雜音」**（`canWash()`＝背包裡有一張有雜音就出；都洗滿了寫「都洗不動了」）。底下那一列「背包 n 張」有 FAIR 時變橘字「快壞 n 張」，點了照舊開背包。「下面還有 n 張」放在標題那一列（370）。 市集裡從自己背包挑的三頁（賣給他、寄賣、店裡唱盤）也有貼紙（324）。
6. **打贏挑的那一列、木箱、挖寶、特賣**：一整頁同一級，只在標題列（或說明行）寫一次 `allAre(where)`，不逐張貼。這一格的星數照原卡（還沒拿到的，不扣背包那張的雜音）。
7. **唱片資訊**：星數下面一行 `line(id)`；星數照現在的（少一顆）。只有你背包裡的那張寫；對手的（from 結尾 `-e`）、王牌、猜歌不寫。
8. **點老闆**：片況的一趟、逛得了店＝小選單一直有「洗片」（`washHere()`；裁定 316）：小字＝有雜音幾張、快壞幾張（分開數，330）｜還不用洗｜都洗不動了；沒有要洗的點進去是空白頁（階梯、一張多少錢、能洗幾次）。三條開選單的路都一樣。點櫃檯照舊。剛播壞一張的那一晚，第一次「聊聊」先講它（332）。
9. **洗片頁**（econ.js 抽屜，`DipLabEcon.openWash()` 回 Promise，跟 `openCounterSell` 同一套）：自己一頁，標題「洗片」；只列有雜音的（`condWashList`）；一開先勾好洗得動的（照順序勾到錢用完為止）；每格：貼紙、`VG → NM`；洗不動的灰、寫「洗不動了」排後面；底下一顆整寬的「洗 2 張・$800」（免費的那幾張不算錢，全免費＝「洗 2 張・免費」；沒勾＝「先點要洗的」、錢不夠＝「還差 $n」）；一次 `choose` 全洗；洗完留在這一頁：那幾格轉一下、換成新等級、寫「洗好了」、不能再勾；聲音 water→pop；老闆說 `say.washed`（剛用掉最後一次洗的機會＝`say.washedLast`，兩張以上＝`washedLastN`）。開頁後 700 ms 內的點擊不算（手指還停在同一個位置）。
10. **播壞了**：打贏、進領獎頁時先演小卡 `brokeHTML`（`.lb-sheet.float.cxcard`，class 加 `go` 播裂開動畫），點「繼續」才收、才接原本的領獎。跳針聲 `skip`。收掉才 `condSeen`＋存檔。錢、聲望的吐司等小卡收掉再出。
11. **領獎頁標題旁小字**：`downTx(pending.cond.down)`（原本寫「《…》聽膩了」那格）：快壞、有雜音的先寫（洗得動就接「找老闆洗」）；都沒有＝寫這一場哪幾張變舊了（364）；一張都沒掉級＝不加這行。放不下照 `gotForms` 由長到短；矮手機寫在標題列右邊那格，最短是「背包 n 張變舊／雜音／快壞」（369）。
12. **第一次**：第一次有掉到 VG 的、第一次有 FAIR 的，回到店裡老闆各說一句（`say.noisy`、`say.fair`；`save.seen.condNoise`、`condLast`；快壞又洗不動的＝`say.fairSpent`，另外記 `condSpent`）；「點我，我幫你洗」那顆泡泡點下去就開洗片頁（340）；這一趟第一次播壞（還沒找回來過）小卡上寫「下一輪我幫你找找看」，之後寫「我再找找看，不一定有」。找回來那張：新的一輪第一個來客畫面老闆說 `say.found`＋旁邊小封面，點封面開特價區；講完才 `condSeen(run,'found')`；同一位客人有好幾句想講時，這句最先（341）。熟客切磋的邀請單寫「唱片也不會變舊」（348）。
13. **規則頁**：「聽膩」那行換「片況」（`ui.k`＋`ladder()`＋`ui.rule`）；沒有一趟（標題畫面）照 `live()`。
14. **攤位**：唱片醫生兩顆（重壓、整新），整新按之前就寫「VG → NM」；飲料攤只講聲望；寄賣、賣給他：灰掉／$200 並寫原因。
15. **結束頁**：「今晚放最多次」那一格不印放了幾次：還在背包＝寫現在的等級（VG 有雜音）、壞了＝「陪你打到第 n 位」、賣掉了＝空著；不貼貼紙。
16. **試玩面板**（只有預覽站）：最上面新的一段「這次加的：片況」四顆：六種片況／找老闆洗片／播壞一張／找回來了；手上是片況的一趟時，聽膩、換輪回耐聽那幾顆收掉。「播壞一張」的提示等客人開場那句點掉才出，老闆的小提示已經講了就不出（373）。

## 2. 接線
### 交接的名字（照這個寫，兩邊才接得起來）
- `coverHTML(c, {cnd: 'VG+'})`：多貼一顆 `DipLabCond.stk`、aria-label 接 `DipLabCond.aria`；`tileHTML` 照傳。loot.js／stalls.js 用的 `H.coverHTML` 就是這支。
- `econCall('openWash')`（背包頁、點老闆、試玩面板都叫這支）。抽屜開著時 `.ec-drawer` 裡有 `.ec-wash`。
- `FX().sfx('skip')`（播壞的小卡）。洗片的 water、pop 現成。
- 對決小提示：duel.js `firsts()` 送 `put('tip_cond', …)`（第 2 場起、台上貼紙不是同一級的第一次）、`put('tip_fair', …)`（台上第一次有 FAIR，主線才送）；字在 ui.js `v12TipText`：`cond`→`DipLabCond.tip('look')`、`fair`→`tip('fair')`、有片況時 `six`→`tip('six')`、`v8tag`→`tip('v8tag')`。`tip_worn` 在有 `cnd` 時不送。
- recap：`o.tag = DipLabCond.tagMap(run)`（`{mint:'平整'}` 或 null）；recap.js 的籤名先看它。duel.js 與 ui.js 的 openFightRecap 兩個呼叫端都給。

## 3. 一定要守的
- 五種手機都不能捲動、不能切字：390×664、375×548、430×932、360×640、393×671。字 ≥12px。紅色只給硬蕊；片況的橘＝`#c25700`。畫面上不寫還剩幾次、不寫百分比。
- 禁用詞與寫法照 `tools/lint-copy.mjs`（破折號、櫃台、手牌、牌組、出牌…；提到「配件」的那一行原始碼要有 relic）。老闆講話短、像店裡的人。
- 不自動跳過：小卡、老闆的話都等玩家點。連點不能誤觸（新開的面板頭 700 ms 不收點擊；照現成的 `talkGuard`／`guardClicks`／`lockUntil`）。
- `save` 的新欄位只有 `save.seen.condNoise／condLast／condSpent／tip_cond／tip_fair`。不碰 Firestore、KV。
- 註解用台灣繁體中文、寫為什麼，跟檔案原本的寫法一致。

## 4. 測試
- 引擎：`ENGINE_ONLY=76, node game-lab/test/engine.test.mjs`。畫面：`tests/e2e-cond.mjs`（`COND_ONLY=1…40`）。舊的一趟一個字都沒變：把 v143 跟這一版同一個局面的每一頁整份 HTML 比過。
- 聽膩那幾條舊測試照留（`seedRun(page, {cond:false})`＝開一趟舊規則的）。

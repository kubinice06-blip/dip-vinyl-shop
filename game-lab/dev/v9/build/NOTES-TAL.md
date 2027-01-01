# v9 天賦線・第一段（甲：底座與引擎）施工筆記

工作樹 `/home/user/wt/tal`（分支 `claude/v9-tal`，底座＝`2ba3da8f3`）。這一段不做 git 寫入，改動都留在工作區。
依據：`dev/v9/SPEC.md` 第 3 節、`dev/v9/design/REVIEW-AUX-J-impl.md` 4.3 到 4.7、`REVIEW-AUX-J-fun.md` 5-6、`dev/v9/build/NOTES-BASE.md`「給各線」。

**如果這個檔已經有內容＝之前做到一半被重啟：看下面的勾選表與 `git diff` 接著做，不要從頭重來。**

## 進度

- [x] 1 設定（`C.v9.tal`：rules、排與格、數字、ui；check-content 白名單與範圍；lint-copy 掃 ui）
  - content.js 最後一節 `C.v9.tal`（六條規則都開）、`C.v9TalTag='新'`；`tools/check-content.mjs` 的 `talProblems`（`v9Problems` 叫它；主程式帶 `{ship:true}`）；`tools/lint-copy.mjs` 多掃 `C.v9.tal.ui`。兩支工具都過。
- [x] 2 存檔（`save.career.board`、讀檔整理、舊七條退點、備用說情單獨算）：engine `careerFix`／`boardFix`／`careerPoints`。
- [x] 3 四條規矩：engine `boardBuy`／`boardUse`／`boardFav`／`careerRespec`／`boardArgs`（`talentArgs` 多回 `board`）。
- [x] 4 六格的引擎掛法：`favHit`、`drawLot`＋`shelve`（老闆幫你留）、`favLoot`（多看一張；`lootRow` 原文不動，#34 LE5 釘它的雜湊）、`v8BlindPick`（盲選有底）、`talStart`（預支）、`choose 'relicSwap'`（換一批）。
- [x] 5 履歷：`runSummary().board`、`boardRecord`（畫面段要在結算時叫，見「給畫面那一段」）。
- [x] 6 開關與黃金比對（engine.test #67 第 11 段；sim 層 `dev/v9/build/t9-tal.sh`；t9.sh 的 (c) 拿掉）。交件前整套再跑一次
- [x] 7 sim.mjs／career.mjs 帶板子跑、初量（`--board`／`--favbot`；sim 的 `talx` 多記 `favShop`）。量完 → 「多看一張」改從好貨那一級挑（第 20 條）→ 重量。數字見「量到的數字」
- [x] 8 測試（engine.test #67 共 248 條；整套 3078884 全過）
- [x] 交件前整套檢查（見「交件前的檢查」）
- [x] 筆記：「量到的數字」「給畫面那一段」「給下一批（乙）」

**重啟紀錄**：12-14 早上容器重啟過一次（12-13 23:00 前後的量測停在 lane B 一半、career 那一條還沒開）。接著做：量測接續（`/tmp/claude-0/s/913273823859/scratchpad/v9/tal/meas/`；`lane.sh` 已經有 JSON 的會跳過）。
另外發現並復原一個不小心改到的字：`engine.js` 的 `const noteOf = (st, id)` 被改成少一個空格（對決那一段，會跟對決線撞），已改回原樣，`git diff` 裡不再有這一行。

## 我自己定的事

1. **規則名＝一格一條**：`fav`（本命那一排）、`keep`、`peek`、`blind`、`cash`、`swap`。板子開著＝`C.v9.on` 而且 `talCfg(content)` 不是 null（至少一排成立）。
   一格的規則關掉＝那一格不畫、不能買、開局不套用（存檔裡買過的那一格讀檔時丟掉＝點數自動回來）。`fav` 關掉＝本命那一排與要本命的排都不畫，隨身照常。
2. **這一趟的板子拍在 `run.v9.tal.board = { fav?, find?, kit? }`**（只有真的生效的鍵；板子是空的＝不寫這個鍵＝`run` 一個欄位都不多）。數字照快照 `run.v9.tal.nodes.*`。
3. **content 那一塊另外寫成 `C.v9.tal = {…}`**（放在 content.js 最後、`return C` 前面），骨架那一行不動：對決線、盆栽線會改骨架的上下兩行，分開寫合併才不會撞。
4. **新字的 tag＝`C.v9TalTag`**（不用 `C.v9Tag`，免得跟對決線撞名）。
5. **舊七條怎麼退**：板子開著時 `careerPoints` 不把它們算進已花（回 `{level,total,spent,left,board,old}`；`old`＝舊七條原本花的點＝退回來的）、`talentArgs` 不給、`talentBuy`／`talentSell` 回 `locked`。
   存檔裡的 `spent` 原樣留著不刪（設定也沒刪）：關掉開關就是原本的樣子，重複讀檔不會重複退，因為根本沒有動存檔的數字。
   「全部重配」在板子開著時只清板子買的格與備用說情，舊七條的 `spent` 照留。
6. **備用說情**（`TAL_KEEP = ['plea']`）跟板子共用同一包點數、單獨算：讀檔時先看備用說情自己付不付得起（付不起只退它），再看板子（付不起＝板子買的格整份退回；本命與履歷留著）。
7. **擁有過的箱**：`boardFav`／`boardArgs`／`boardView`／`talentArgs(…, {owned})` 都收 `owned`（函式、陣列、Set、`{id: 值}` 都可以）。沒給＝用畫面開機時 `E.setCtx({owned})` 給的那一個；
   兩個都沒有（模擬、單元測試）＝不檢查。引擎不碰唱片櫃。開局（`boardArgs`）會再檢查一次：本命那一箱現在一張都沒擁有＝這一趟不帶本命（要本命的排也不帶），存檔不改。
   王牌、頂點卡不屬於任何箱（`favIndex` 用盲選紙上第二個詞那一套 `v8BinWord` 分箱）。
8. **`nodes.<格>.n`＝玩家看得到的那個數字**（`keep.n` 每位客人多擺幾張、`peek.n` 多幾張、`cash.n` 多帶多少錢、`swap.n` 每輪幾次）；`keep.add`＝老闆每一輪另外多留幾張（看不到的數字）。
9. **老闆幫你留**：不動 `lotQuota`（配額表合計 100 不變），改成「每一箱照原本抽完之後，本命箱另外多留 `add`（4）張」：照 `hash01(…#lot#輪#fav#id)` 排、先補這一輪那一箱缺的顏色、排在那一箱最前面。
   這樣別的箱抽到哪幾張、`#lot#` 亂數的消耗跟沒帶這一格逐字相同。第 1 輪策展池很小（一箱 12 張上下）：策展池剩下的先留，不夠、或缺的顏色策展池沒有，就從那一箱的全卡池接著找。
   櫃檯上本命箱每位客人擺 3＋2＝5 張（`shelve`）。那一檔 9＋4＝13 張，一輪 5 位客人 25 個位置，會輪到重複的（跟原本 9 張輪 15 個位置同一個性質）。
10. **多看一張、盲選有底：那一級沒有本命唱片就往下一級找**（`favPick`）。理由是資料：第 13 位起好貨池要總星 12 以上，13 箱裡有 7 箱一張都沒有（靈魂放克、嘻哈、城市流行、世界、獨立搖滾是 0，台灣 1、獨立流行 1）；
    戰利品池第 13 位起要 11 星，城市流行 0、靈魂放克 1、獨立流行 2、獨立搖滾 3。不往下找的話，「一定有一包是你的本命」「多一張本命唱片」在小箱就是空話。
    往下找＝挑那一箱還能出的最高那一級，所以小箱在深處拿到的本命唱片星數比同位的一般戰利品低（這是箱子本身的事，見「量到的數字」N3）。那一級有本命唱片的時候，跟「先篩本命再照原本那條抽法」是同一張。
    多看一張另外先挑這一趟路上還沒出現過的，整箱輪完才重複。
11. **多看一張掛在 `favLoot`，不改 `lootRow`**：engine.test #34 LE5 釘了 `lootRow` 原文的雜湊。`finishFight` 在 `lootRow` 之後叫 `favLoot`，多的那一張排最後、來源記 `fav`、`run.pending.fav` 記是哪一張。藏家的寶箱不多。
12. **換一批**：`choose {type:'relicSwap'}`，整排換成池子裡現在架上沒有、身上沒有的另外三件（`counterPick` 同一條抽法，鍵多一段 `#swap<第幾次>`；雜湊定、不取亂數）。
    次數記在 `run.swapLeft`（帶了這一格才有這個鍵；每輪 `restock`、帶配件開局 `carrySet` 回滿）。沒有別的配件可以換＝`empty`、不扣次數。時機照 `canShop`（特價箱還沒挑＝`notNow`）。
13. **履歷只記箱**：`save.career.board.best = { 箱: 最遠第幾位 }`。SPEC 3-3 的形狀就是這樣；下一批如果要記「哪一塊招牌」，在 `boardRecord` 多寫一個鍵（見「給下一批」）。
14. **「只出一次」那一句（`ui.moved`）的旗標不放在 `board` 裡**：留給畫面段用 `save.seen` 之類現成的地方存。`boardView().refund`＝舊七條退回來幾點（>0 才需要講）。
15. **check-content**：`talProblems` 只在那一塊有 `rows`／`nodes`／`bins` 時才檢查板子的形狀；主程式用 `{ship: true}` 多擋一條「有規則卻沒有板子」。
    這樣 engine.test #66 用的假規則拷貝（只有 `rules`、沒有板子）不用改，也不會跟對決線在 #66 撞行。
16. **t9.sh 只刪標「暫時」的那兩處**（`JOBS` 的 `now-c`、最下面的註解與 `check c`），檔頭說明 (c) 的文字沒動（對決線會刪同一段，刪一樣的行合併才乾淨；檔頭留給主線收）。
    天賦自己的 sim 層黃金另寫 `dev/v9/build/t9-tal.sh`（`--v9 tal`、板子空的，拿掉 `report.v9` 之後跟 `--v9 off` 逐位元相同；兩組）。
17. **t8.sh 多給 `--v9 off`**（一行指令＋上面一行註解）。理由：`C.v9` 一有規則開著，sim 的 report 就多 `v9` 這個鍵，T8 一定不過；v8 上線時 t8.sh 也是這樣加 `--v8 off` 的。
    比的東西沒變（還是跟同一份基準逐位元比）。**對決線很可能也會改同一行**，合併時留一份就好。
18. **ui.js 沒動**。開局不用接：`createRun` 本來就 `Object.assign(nro, careerArgs())`，`talentArgs` 多回的 `board` 會自己帶進 `newRun`，擁有的清單用開機時 `setCtx` 給的。
    結算記履歷（`boardRecord`）與整個樂歷頁要畫面段接。**現在這個分支的中間狀態**：舊樂歷頁還在畫舊七條，但按「＋」會沒反應（`locked`），點數顯示全部退回；新板子沒有入口。
    `tests/e2e-career.mjs` 這類點舊天賦的 e2e 在畫面段接好之前不會過（這一段沒跑 e2e；交件清單也沒有）。
19. **sim 的「會湊的機器人」只在 `sim.mjs` 接**（`--favbot`），引擎的 `shopPolicy`／`cPolicy` 沒動。「換一批」也是：引擎的策略不知道有這一格，sim 在每輪買完之後換一次再買一次。
20. **「多看一張」改從好貨那一級挑**（`nodes.peek.pool: 'good'`；引擎 `TAL_PEEK_POOL = ['power','good','gold']`，沒寫＝`power`；check-content 擋別的值、別格不准有 `pool`）。
    理由（初量，SPEC「數字都是起點」）：照戰利品的底（`power`）那一級抽，會讀的機器人收下的比例 0.6%、新手 1.2%（n=200、jazz）。他那副牌的三張平常就比底那一級高一兩星，多的那一張幾乎永遠是四張裡最弱的，等於沒有這一格。
    好貨那一級（第 1–8 位 9 星、第 10 位 11 星、第 13 位起 12 星）跟他那副牌差不多強，才是真的「多一張可以挑」。小箱在深處沒有那麼高星的，照第 10 條往下一級找。
21. **`talentArgs(C, career, { v9 })`：這一趟的快照不會有板子＝舊七條照給**。`?v9=0`、`?v9=duel`、天賦那一塊一排都不成立（例 `?v9=tal.keep`：沒有本命那一排，怎麼找那一排就不成立）的那一趟要照改版前的規則打（SPEC 總則 4、README），
    但舊七條是照 content 的開關退點的，不看網址就會變成「舊的不給、新的也不套」。改成：`opt.v9`（＝要給 `newRun` 的 `o.v9`）有給的時候先用 `v9Of` 看這一趟會不會有板子，不會有就照舊七條給、不給 `board`。
    存檔裡的 `spent` 本來就沒動過，所以舊七條原樣回來；樂歷頁的點數照 content 算（畫面類，不管網址）。沒給 `opt.v9`＝照 content（sim、career.mjs、測試都是這樣）。**畫面要接一個參數**，見「給畫面那一段」的開局。
22. **N1 拿包包算、不拿上場算**：「上場」從第 6 位起是 `lineupPolicy` 挑最強的 5 張，這一批本命唱片上場沒有任何好處（「怎麼放」是乙），會湊的機器人只湊包包、不改上場的挑法，所以上場的本命張數量出來偏低是挑法的事。
    兩個都記在 `talx`（`at6.bag3`／`at6.lu3`）；乙接「怎麼放」時要讓機器人上場也偏本命再量 N1。

## 量到的數字（初量：對決還在改，主線在新對決上重量）

量法：`sim.mjs --mode runs --flows smart --v7lite`（`--v7lite` 不改任何一手，只是不跑對照策略）。「一格單獨開」n=200、會讀的＋新手、本命 jazz；會湊的機器人（`--favbot`）n=50（jazz、rock 另跑 n=200）、只跑會讀的。
`career.mjs` 會讀的 24 個帳號 × 30 趟、新手 48 × 30。原始 JSON 與表在 `/tmp/claude-0/s/913273823859/scratchpad/v9/tal/meas/`（`table.mjs`、`n3.mjs` 印表）。
n=200 的平均走到第幾位，誤差大約 ±0.5 位（會讀的）；n=50 大約 ±1.1 位。

### 每一格單獨開，對「板子空的」（本命 jazz，沒有會湊的機器人）

| 板子 | 會讀的：中位／平均（差）／勝率 | 新手：中位／平均（差）／勝率／第 1–3 位死亡 |
|---|---|---|
| 空的 | 35／35.83／91.7% | 8／9.66／77.8%／7.0% |
| 只挑本命 | **逐位元一樣**（35／35.83／91.7%） | 逐位元一樣 |
| 老闆幫你留 | 35／35.61（−0.22）／91.7% | 7／9.48（−0.18）／77.5%／8.0% |
| 多看一張（好貨那一級） | 35／35.28（−0.54）／91.6% | 8／9.83（+0.17）／78.1%／6.5% |
| 多看一張（舊：戰利品的底） | 35／35.29（−0.54）／91.6% | 8／9.66（0）／77.9%／6.5% |
| 盲選有底 | 35／36.03（+0.20）／91.7% | 8／9.65（−0.01）／77.8%／7.0% |
| 預支 | 35／36.05（+0.22）／91.9% | 8／10.03（+0.37）／78.2%／6.5% |
| 換一批 | 35／34.87（−0.96）／91.9% | 8／9.72（+0.06）／77.8%／6.5% |
| 老闆幫你留＋預支（Lv3 兩點全花） | 35／35.60（−0.23）／92.0% | 8／9.81（+0.15）／78.0%／7.0% |

六格都在誤差裡。這一批的格本來就不加星、不加聲望（「找得到」不是「打得贏」），走得遠不遠要等乙的「怎麼放」。沒有哪一格「明顯太強」；「明顯沒用」的只有舊的多看一張（見 N7），已調。

### 量尺（AUX-impl 4.7）

| 尺 | 門檻（起點） | 量到 | 判 |
|---|---|---|---|
| N1 會湊的機器人，第 6 位開打時本命 ≥3 張 | 60–80% | **包包**：12 箱 100%、城市流行 88–92%（老闆幫你留、多看一張、盲選有底都一樣；連一格都不開也是 88–100%）。**上場**：0–24%（上場照最強的挑，這一批本命上場沒有好處；第 22 條） | 包包太容易（每位客人本來就擺 3 張本命箱）。上場要等乙讓機器人上場偏本命再量 |
| N2 同樣的點數，開本命卡比不開多走幾位 | +2 到 +4 | Lv3 兩點（老闆幫你留＋預支）：會讀的中位 0、平均 −0.23；新手 0／+0.15。會湊的機器人＋一格：jazz −0.7 到 +0.6、rock −1 到 +1.7 | 這一批沒有加強的格，量出來是 0；乙之後重量 |
| N3 13 箱各當一次本命，N2 的最大減最小 | ≤2 位 | 老闆幫你留：13 箱中位 34–36（差 2）、平均 33.7–37.3；多看一張（n=50）中位 34–39（差 5），rock 與 jazz 用 n=200 重量：中位 37 對 35、平均 35.9 對 34.2；盲選有底（4 箱）中位 34–36 | 在誤差邊上，沒有看到某一箱穩定吃虧；乙之後用 n≥200 重量 |
| N5 v7 的 T5a、T1、T4（天賦全開） | 照原門檻 | `rulers.mjs`（六支策略、n=100、不帶 `--v7lite`），板子空的 → 全開（本命 jazz＋老闆幫你留＋預支）：T1 +7.2 → +7.2 點；T4 19.1%／21.8% → 20.3%／21.7%；T5a 6.0% → 7.0%（n=200 那一組：空的 7.0%、各格 6.5–8.0%）；T2、T3、T6、T9、T11、T12、耐聽都一樣過 | T1、T4 過；T5a 兩邊都在 8% 以下（基準本來就沒過，不是天賦弄的）；T7 兩邊都沒過（同上） |
| N7 一趟買幾張本命唱片 | 2.5–4 張 | 會湊的機器人＋老闆幫你留：大箱 2.8–2.9（jazz、rock、elec）、小箱 4–7（小箱的戰利品、盲選給得少，就多在櫃檯買）。一般策略：jazz 0.57 → 0.83（＋老闆幫你留）、tw 0.46 → 0.71 | 過（多擺 2 張就夠，不用加到 3） |
| N7 多看的那一張被收下 | ≥40% | 一般策略：舊（戰利品的底）0.6%／1.2% → 好貨那一級 1.7%／2.7%（會讀的／新手）；會湊的機器人 5–12%（湊滿 5 張就不再要） | 不過。一般策略本來就有六成多的列整列不拿（怕稀釋包包），那一張就算總星最高（好貨那一級時 104 列裡 78 列）也很少被拿。這一批本命唱片沒有用處，這一條要等乙 |
| N7 結束時剩的錢 | 不比現在多 | 空的 $7,791／$4,278；預支 $7,869／$4,386（多帶的 $1,500 幾乎都花掉）；其他格 $7,361–$7,989 | 過 |
| career G2（會讀的；有天賦 ÷ 對照組） | 第 10 趟 ≥1.05、第 30 趟 ≥1.15 | 新板子（本命 auto＋老闆幫你留＋預支）0.94／1.11；舊七條（`--v9 off`）1.09／1.11；板子留空（只剩階梯）1.01／0.99 | 新舊都沒過第 30 趟那一條（舊的在這個樣本也沒過）。第 2–30 趟平均：對照 28.2、只有階梯 29.0、新板子 28.3、舊七條 30.4 |
| career G3（不失控） | 第 10 趟 ≤×1.4、第 30 趟 ≤×1.8、中位 ≤70 | 新板子 ×0.78／×0.87／32；舊七條 ×0.90／×0.87／29 | 過 |
| career G4（新手第 30 趟到第 10 位，有天賦 − 對照） | ≥+3 點 | 新板子 +10.4 點（47.9% 對 37.5%）；舊七條 +31.3 點（68.8%） | 過 |

**要主線知道的一件事**：舊七條是「每一趟都多一點數字」，換成這一批的板子之後，長期的成長幾乎都沒了（會讀的第 10–30 趟平均：舊七條 31.5、新板子 28.5、只有階梯 29.3、對照 28.3；新手第 30 趟到第 10 位：68.8% → 47.9%）。
這是 SPEC 3-0 的方向本身（不是哪一格的數字），這一批的六格都不加強，調數字補不回來；乙的「怎麼放」「招牌」上來之後再量 G2。如果主線要這一批單獨上線，這一點要先跟店主講。

## 交件前的檢查（12-14 早上，最後一次改程式之後；紀錄 `/tmp/claude-0/s/913273823859/scratchpad/v9/tal/logs/final-*.log`）

| 檢查 | 結果 |
|---|---|
| `node --check` 7 支（engine.js、content.js、sim.mjs、career.mjs、check-content、lint-copy、engine.test）＋`bash -n` 3 支（t9.sh、t9-tal.sh、t8.sh） | 10 支都過 |
| `node tools/check-content.mjs` | 過（卡 5045 張），exit 0 |
| `node tools/lint-copy.mjs` | 過（句子 2897：原句 45、店主 71、新 2781；原句、店主句逐字一致），exit 0 |
| `node test/engine.test.mjs`（整套） | 3078884 passed, 0 failed |
| `test/` 其他五支（chars、crowd、hit、shop、tutorial） | 38037／53564／447／3652／509837 passed，0 failed |
| `bash dev/v7/build/t8.sh` | T8 過（n=60，基準 6ea4269af1f4，sha256 53bc66ec…） |
| `bash dev/v9/build/t9.sh`（`T9_SEQ=1`） | (a)(b) 都跟基準 e5798c6899d0 逐位元相同 |
| `bash dev/v9/build/t9-tal.sh`（`T9_SEQ=1`） | (a)(b) 板子空的＝拿掉 report.v9 之後跟 `--v9 off` 逐位元相同 |
| `career.mjs` 現有的檢查（G2／G3／G4，見上面的表） | G3、G4 過；G2 第 30 趟那一條新板子、舊七條都沒過（24 個帳號；舊的也沒過＝不是這一批弄壞的，但新板子第 10 趟也掉到 0.94） |
| e2e | 這一段沒有跑（交件清單沒有；樂歷頁還在畫舊七條，`tests/e2e-career.mjs` 的 #3、#4、#7 在畫面段接好之前不會過，見「中間狀態」） |

## 給畫面那一段

引擎這一段只做規則與資料。下面是畫面要用的全部入口（都掛在 `DipLabEngine` 上；`C`＝content、`save.career`＝存檔裡的樂歷那一包）。
板子沒開（`E.talOn(C)` 是 false：總開關關掉，或網址／content 把天賦那一塊關了）時，每一個入口都回 `null`／`{ok:false, error:'off'}`，樂歷頁照舊畫舊七條。

### 讀板子（樂歷頁「天賦」分頁）

`E.boardView(C, save.career, owned?)` → `null`（沒開）或：

```js
{ level, points: { level, total, spent, left, board, old },   // spent＝板子＋備用說情；board＝板子花的；old＝舊七條原本花的（已經退回）
  refund,                // ＝points.old。>0＝這個存檔有舊天賦被退點（「只出一次」那一句 ui.moved 用；出過沒有要畫面自己記，建議放 save.seen）
  fav, favOk,            // 現在挑的箱｜null；favOk＝本命成立（等級到了、挑了、唱片櫃那一箱有擁有）
  rows: [
    { id:'fav', open, lv, bin, zh, ok, why: null|'lv'|'none'|'own',          // why：'lv' 等級沒到、'none' 還沒挑、'own' 挑了但現在一張都沒擁有
      bins: [{ id, zh, own, can, on, best, n, mix:{c,o,h} }…] },             // 13 箱：own 擁有幾張（沒有 owned＝null）、can 可以挑、on 現在挑的、best 履歷、n 那一箱幾張、mix 三色各幾張
    { id:'find', open, lv, needFav:true, on, active, why: null|'lv'|'fav',   // on 在用的格｜null；active＝下一趟真的會生效；why：'fav'＝先挑本命
      nodes: [{ id, cost, n?, own, on, can: null|'buy'|'use', why: null|'lv'|'fav'|'points' }…] },
    { id:'kit', … 同上，needFav:false } ],
  next,                  // 下一趟開局帶的板子 { fav?, find?, kit? }｜null
  sum, lines,            // 「下一趟」摘要：sum＝一排一筆的資料、lines＝寫好的句子（一排一行）
  best: [{ bin, zh, n }…],   // 本命履歷（打過的本命箱，照箱子的順序）
  plea: { own, cost, open, lv, can: null|'buy' } }   // 備用說情那一格（照舊：Lv20、15 點）
```

- 排與格完全照設定畫：`rows` 有幾排畫幾排、`nodes` 有幾格畫幾格（下一批加排、加格，畫面不用改）。沒開的格不會出現在裡面，所以**不會有灰色的佔位格**。
- 每一格的狀態字：`on`＝`ui.using`；`own && !on`＝`ui.bought`；`why==='fav'`＝`ui.needFav`；`why==='lv'`＝等級（沿用 `C.career.ui` 現成的「Lv{n} 開」那一類）；`why==='points'`＝點數不夠（鈕不能按）。
- `owned`：畫面通常不用給（開機時 `E.setCtx({owned})` 已經有）。要給的話收函式、陣列、Set、`{id: 值}`。
- 字都在 `C.v9.tal.ui`（鍵與出現的地方見 `NEWTEXT-tal.md`）。`{n}` 代入 `nodes[格].n`（錢要千分位）、`{bin}` 代入箱的中文名。

### 改板子（都回 `{ ok:true, career }` 或 `{ ok:false, error }`；不改傳進來的物件，成功就把 `save.career = res.career` 存檔）

| 呼叫 | 做什麼 | 錯誤 |
|---|---|---|
| `E.boardFav(C, career, 箱或 null, owned?)` | 挑本命（不花點；`null`＝先不挑） | `off`／`locked`（等級沒到）／`badBin`／`notOwned`（那一箱一張都沒擁有） |
| `E.boardBuy(C, career, 格)` | 買一格。買了直接在用（那一排換成它） | `off`／`locked`（沒有這一格、等級沒到）／`fav`（先挑本命）／`owned`／`points` |
| `E.boardUse(C, career, 排, 格或 null)` | 換這一排用哪一格（不用錢；`null`＝這一排先不開） | `off`／`locked`／`none`（還沒買） |
| `E.careerRespec(C, career)` | 全部重配（免費）：板子買的格與備用說情退回；本命、履歷留著 | 照舊 |
| `E.talentBuy(C, career, 'plea')`／`talentSell` | 備用說情照舊。舊七條回 `locked` | 照舊 |

改了都是下一趟開局才算：進行中的那一趟照它開局時拍的 `run.v9.tal.board`。

### 開局與結算

- 開局只要多帶一個參數：`createRun` 的 `Object.assign(nro, careerArgs())` 會把 `talentArgs` 多回的 `board` 帶進 `newRun`（序章那一趟照舊不給）；
  **`careerArgs` 要把這一趟的 `nro.v9` 傳下去**：`E.talentArgs(C, save.career, { v9: nro.v9 })`（`nro.v9` 在上面幾行已經照 `o.v9`／`?v9=` 定好；沒有＝`undefined`＝照 content）。
  不傳的話 `?v9=0` 那一趟舊七條不會回來（第 21 條）。`seedMaxNow()` 這類只看階梯的不用傳。
- **結算要接一行**（`careerRecord` 裡，`sum = E.runSummary(r)` 之後）：`var br = E.boardRecord(C, save.career, sum); if (br.up) save.career = br.career;`
  回 `{ career, bin, pos, up }`：`up`＝這一趟破了那一箱的紀錄（結算頁要不要講一句由畫面定；字還沒寫）。`sum.board`＝這一趟帶的板子（沒帶＝沒有這個鍵）。

### 局內

| 要畫什麼 | 讀哪裡 |
|---|---|
| 封面上的「本」字 | `E.favHit(run, C, id)`（王牌、頂點卡一律 false）。字 `ui.mark`、讀屏 `ui.markAria` |
| 這一趟我帶了什麼（暫停頁） | `E.boardRun(run, C)` → `{ board, sum, lines }`｜`null`（沒帶＝`ui.runNone`）。數字照這一趟的快照 |
| 這一趟的本命箱、帶了哪一格 | `E.favBin(run)`、`E.talHas(run, 'keep')`、`E.talBoard(run)` |
| 老闆幫你留 | 不用特別畫：本命箱架上自己會多 2 張（`run.shop.bins[箱]` 3 張變 5 張）。**櫃檯本命箱那一排要排得下 5 張**。`run.shop.lot.keep`＝這一輪老闆多留的那幾張（想標出來可以用） |
| 多看一張 | `run.pending.fav`＝多看的那一張（陣列；也在 `pending.cards` 最後、`pending.src` 是 `'fav'`）。**戰利品那一列會從 3 張變 4 張**。小字 `ui.lootFav` |
| 盲選有底 | 不用改：第一包就是本命（紙上第二個詞就是本命箱）。想加強可以用 `E.blindView(run, C).packs[i].bin === E.favBin(run)` |
| 預支 | 不用畫（開局的錢已經加了） |
| 換一批的鈕 | `E.swapInfo(run, C)` → `{ has, left, per, ok, why: null|'off'|'notNow'|'used'|'empty' }`。`has` 才畫鈕；`ok` 才能按；`why==='used'`＝`ui.swapUsed`、`'empty'`＝`ui.swapEmpty`、剩幾次 `ui.swapLeft` |
| 按換一批 | `E.choose(run, C, { type:'relicSwap' })` → `effects: [{ relicSwap: [新的三件], from: [原本的三件] }]`；錯誤同 `why`。提示 `ui.swapDone` |

### 現在這個分支的中間狀態（畫面段接手前要知道）

**（第二段已接好：樂歷頁換成天賦分頁、`careerArgs(nro.v9)` 已帶、`e2e-career` 52/52。下面四條是第一段交件時的樣子，留著備查。）**

- 出貨 content 的六條規則都開著，所以舊樂歷頁的舊七條按了沒反應（`locked`）、點數顯示全部退回，新板子還沒有入口。玩家的板子是空的＝每一趟跟沒有天賦一樣。
- 點舊天賦的 e2e（`tests/e2e-career.mjs` 這一類）在畫面接好之前不會過。這一段交件前沒有跑 e2e（12-13 晚上試跑過一次 `e2e-career`：#3、#4、#7 沒過，都是舊七條按不動、開局不套用，跟上面同一件事）。
- `?v9=0` 那一趟：`careerArgs` 還沒帶 `{ v9: nro.v9 }`（第 21 條），所以現在 `?v9=0` 的一趟舊七條也不會回來；畫面段接上那一個參數就好。
- 四個尺寸要特別看的三個地方：櫃檯本命箱 5 張、戰利品 4 張、配件那一排多一顆「換一批」。

## 給下一批（乙）

要加「試聽」「怎麼放」那一排與「招牌」那一排，或在「隨身」加第三格，動這幾個地方：

| 要做的事 | 動哪裡 |
|---|---|
| 加一格 | content `C.v9.tal`：`rules.<格>: true`、`nodes.<格>: { cost, n? }`、放進某一排的 `rows[].nodes`、`ui.node／short／fx／sum` 各一句（`NEWTEXT-tal.md` 登記） |
| 加一排 | content `rows` 多一筆 `{ id, open, fav?: true, nodes: [...] }`、`ui.row.<排>`、`ui.sumRow.<排>`（要有 `{line}`）。存檔 `board.on.<排>` 自己會有，不用改存檔 |
| 引擎認得這一格 | engine `TAL_NODES` 加名字（check-content 只准這個清單裡的格）；check-content `TAL_N` 加這一格 `n` 的範圍（沒有 `n` 的格不用） |
| 引擎掛法 | 讀 `talHas(run, '<格>')`、數字 `v9Num(run, 'tal.nodes.<格>.n', 預設)`。只在 run 層的照這一批的寫法掛就好 |
| **要進對決的格**（怎麼放、招牌、試聽） | 現在 `V9_DUEL = ['duel']`，對決裡讀不到 `run.v9.tal`。兩條路：(a) 把 `'tal'` 加進 `V9_DUEL`（`duel.v9.tal` 就有整塊數字與 `board`）；(b) 走 `playerDef` 把效果算進 `pDef`（像配件那樣）。這是跟對決線要先講好的地方，這一批沒碰 |
| 哪些牌是本命 | 對決裡要「這張是不是本命」：`favBinOf(content, id) === 這一趟的本命箱`（`favIndex` 有快取）。要帶進 `view()` 的話記得 #12 的不洩漏那一組測試各加一筆（AUX-impl 4.5 第 5 條） |
| 履歷要記「哪一塊招牌」 | `boardRecord` 現在只寫 `best[箱]`。要多記就在 `board` 加一個鍵（例 `bestBy: { 箱: { pos, sign } }`），`boardFix` 的整理、`boardView().best` 跟著加 |
| 測試 | engine.test #67 開頭的「content 形狀」那幾條（規則清單、排、格的數字、`TAL_NODES`）跟著加；黃金那一段不用動 |
| 模擬 | `sim.mjs --board` 自己照 `talCfg` 認排與格，不用改；量尺 `talx` 要多量什麼加在 `talStatsOf`。`career.mjs --board` 同樣照設定認 |
| lint／新字 | `tools/lint-copy.mjs` 已經掃整個 `C.v9.tal.ui`（格名 6 字、短效果 10 字〔代入後 12〕、其他 30 字） |
| 格自己的設定鍵 | 像 `peek.pool` 這種只有一格有的鍵：check-content `talProblems` 裡「不認得的鍵」那一行照 `keep.add`、`peek.pool` 的寫法加 |

注意：
- 「隨身」那一排這一批兩格、下一批三格：畫面是照 `rows[].nodes` 畫的，加了自己會多一格；`ui.rowPick` 的 `{n}` 是那一排的格數。
- `--v9 all`／`?v9=all` 會把 content 裡寫 `false` 的規則也打開：還沒做完的格不要先放進 `rules`（NOTES-BASE 同一條）。
- 這一批的「本命」本身不改任何數字（只是標記，engine.test #67 有一條釘住「只挑本命的一趟＝沒有 v9 的一趟」）。乙的「怎麼放」一接上，這一條要跟著改寫。


## 第二段（畫面）

工作樹同上（`/home/user/wt/tal`，分支 `claude/v9-tal`，底座＝`2ba3da8f3`）。不做 git 寫入。伺服器 8803（自己開、自己關）。暫存與截圖在 `/tmp/claude-0/s/913273823859/scratchpad/v9/tal/`（`shots/`、`logs/`）。

### 進度

- [x] 1 樂歷頁兩個分頁（天賦｜階梯與熟練度；開關關著＝跟原本一樣）
- [x] 2 天賦分頁：照 `boardView().rows` 一排一排畫；下一趟摘要、本命履歷、備用說情、全部重配
- [x] 3 每一格：名字＋短效果；在用黑底；等級沒到整排一行「Lv N 開放」；沒挑本命「先挑本命」
- [x] 4 說明卡（買／改用這個／點數不夠還差幾點）
- [x] 5 挑本命選單（13 箱；沒擁有過的寫明）
- [x] 6 履歷（結算時 `boardRecord`）
- [x] 7 「本」字（櫃檯、戰利品、包包、上場面板）：共用函式／class
- [x] 8 暫停頁「這一趟我帶了什麼」
- [x] 9 舊七條退點那一句（只出一次）
- [x] 10 開局帶 `{ v9: nro.v9 }`；換一批的鈕；戰利品多看的一張
- [x] 11 測試：`tests/e2e-talent.mjs`（新）、`tests/e2e-career.mjs`（跟著改）
- [x] 12 四個尺寸實拍、自己看圖、修
- [x] 13 交件前整套檢查（數字見下面「交件前檢查」）

### 交件前檢查（第二段，12-14）

- `node --check`：ui.js、econ.js、loot.js、engine.js、content.js、tools/check-content.mjs、tests/e2e-talent.mjs、tests/e2e-career.mjs 全過。
- check-content 通過（卡 5045）；lint-copy 通過（句子 2900、新 2784；LINES-REVIEW.md 照產）。
- engine.test 整套 3078884 passed／0 failed；t9 全過（a 9de5954a…、b fa9be767…）；t8 過（53bc66ec…）。這三樣跑在 engine.js／content.js 最後一次改動之後（之後只改了 ui.js、style.css，它們不讀）。
- e2e-talent 四個尺寸各 14/14（390×664 第一輪 #1／#1b 因 11px 小字沒過 → 加 `.cx-page.tl-on` 12px 後重跑 14/14；其他三個尺寸那一輪就是 14/14）。
- e2e-career 52/52（390×664＋375×548）。
- e2e-taps 7/7、e2e-loot 7/7、e2e-lineup 14/14（390×664）。
- e2e-market 390×664：整支 25/26，#15e 沒過（`#app` 溢出 16px，量到的那一刻市集面板還在 `lbSheetIn` 滑上來，translateY 24→0；跟 NOTES-U4／U8 記的偶發同一個）。`MK_ONLY=15` 重跑：9/10（同一條，mood0 18px）→ 加 rAF 取樣的拷貝 10/10（取樣只抓到面板滑入動畫）→ 原檔再跑 10/10。底座（2ba3da8f3 的檔案、同一支測試）跑一次 10/10。這一批沒動市集、面板、動畫。

### 我自己定的事（畫面）

1. **開關＝content**：樂歷頁走哪一頁看 `E.talOn(C)`（`C.v9.on`＋`C.v9.tal` 至少一排成立）。網址 `?v9=0` 不換樂歷頁（點數、買賣也照 content；引擎 careerPoints／talentBuy 本來就照 content），只影響那一趟：`careerArgs(nro.v9)` → `talentArgs` 照那一趟給（`?v9=0`＝舊七條照給、不給 board）。關著（`C.v9.tal.rules` 全 false）＝`renderCareer` 原本那條路，字串跟底座一個字都一樣（e2e-talent #9 拿底座頁面比 DOM）。
2. **原本那一頁拆成幾段 helper**（`cxHeadHTML`／`cxGroupsHTML(lv,P,only)`／`cxRespecHTML`／`cxLowerHTML`／`cxAct`），輸出的字串跟拆之前一樣；板子開著的兩個分頁各拿要的那幾段：
   天賦分頁＝退點那句 → 頭 → 「下一趟開局照這一頁」→ 每一排 → 下一趟摘要 → 本命履歷 → 備用說情（原本的 safe 那組：＋／－、新手保底）→ 全部重配；
   階梯與熟練度分頁＝頭 → 上一趟樂歷 → 關掉樂歷（Lv10 起）→ 解鎖階梯 → 流派與攤位 → 熟練度。`?fac=1` 再多「派樹」分頁（照原本）。
3. **「Lv8 戰力天賦」那一格只在畫面藏**（`ladOk`／`ladNext`：樂歷頁階梯、標題第二行「下一個」、升級過場卡「開了：…」）；engine 的 `ladderList`／`ladderNext`／`ladderAt` 沒動（engine.test 照過）。
4. **格子狀態字**：沒買＝「n 點」（橘 `#b35900`）、買了沒在用＝「買了」、在用＝黑底白字「在用」。等級沒到的排只有小標＋「🔒 Lv N 開放」一行（不畫格子、不畫灰格）。要本命、還沒挑的排：小標旁「先挑本命」、格子照畫（點了說明卡給「挑一箱 ›」直接開挑本命）。
5. **說明卡**主鈕：先挑本命＝「挑一箱 ›」；能買＝「買（n 點）」；點數不夠＝同一顆按不下去＋上面一行橘字「還差 n 點」；買過沒在用＝「改用這個」；在用＝「在用」按不下去。買了直接在用（engine boardBuy）。
6. **挑本命**：13 箱三欄、每箱名字＋「擁有 n 張｜還沒有」＋三色比例條（不寫數字）；還沒有的按不下去。挑了的時候提示那一行右邊多一顆「先不挑本命」（放在同一行，375×548 不會多一行把卡撐出畫面）。
7. **點數與小圓點用金色**（不用紅：紅只給硬蕊）。分頁的小圓點＝有格子現在買得下去、或本命開了還沒挑（有箱可挑）、或備用說情買得下去。
8. **退點那一句**：板子開著、`BV.refund > 0`、`save.seen.talMoved` 沒記過 → 第一次畫天賦分頁就記 seen（存檔），那一頁開著的期間一直在，點了才收；關掉再開、重新整理都不再出。
9. **「本」字**：共用一顆 `.lb-fav`（`favTagHTML()`，封面右下角 12px 黑底白字；econ 大封面放右上，因為右下是播放鈕）。誰是本命＝`talFav(run, id)`（`E.favHit` 讀開局快照）；`coverHTML(c, { fav: true })` 掛字＋讀屏字接「・本命唱片」。
   接的地方：上場面板格子（`luMini` 有 `o.tag` 的那幾處）、上場面板的包包、包包面板（`bagSheet` tileHTML）、戰利品列（loot.js 經 host `coverHTML`）、櫃檯（econ.js configure `favTag(id)`／`favAria(id)`：箱子縮圖、大封面、格子、要不要換、賣給老闆）。來客畫面的上場列太小不畫（跟唱片籤同一條）。對決畫面不在這一批。
10. **戰利品多看的一張**：loot.js 照 `pending.src[i] === 'fav'` 給 `coverHTML(c, { favLoot: true })` → 封面下緣一條「多看的一張」（12px）＋「本」字。
11. **換一批**：櫃檯配件那一頁（`relicHTML`，空的那一頁也一樣）最後多一列 `.ec-swap`：說明＋「換一批」鈕（44 高）；`E.swapInfo` 的 `has` 才畫、`ok` 才能按、用掉＝「這一輪換過了」。按了走 `choose({type:'relicSwap'})`、吐司「配件換了一批。」／沒得換「沒有別的配件可以換。」。
12. **暫停頁「這一趟我帶了什麼」**：照開局快照（`E.boardRun(run).lines`），樂歷頁之後改板子不影響；快照有板子＝照寫（之後 content 關掉也一樣，跟「本」字同一條：這一趟照開局那一刻的規則）。快照有天賦那一塊但沒帶＝「這一趟沒帶天賦。」（content 開著、樂歷到第一排的等級才寫；序章、新帳號不出）。沒有快照（開關關著時開的、舊存檔那一趟）＝整段不出。標題畫面不出。
13. **履歷**：`careerRecord`（一趟結束記樂歷那裡，放棄也算）呼叫 `E.boardRecord`，有變才換 `save.career`。樂歷頁「本命履歷」照 `BV.best` 一箱一行；沒紀錄＝「挑了本命打一趟，這裡就記一行。」（本命那一排在設定裡才有這一段）。
14. 「關掉樂歷」那顆在「階梯與熟練度」分頁（它在原本那一頁就跟階梯同一段 `cxLowerHTML`）。
15. 第一段的 `tools/check-content.mjs` 我動了一處：天賦 `ui` 必填字串、`{n}` 樣板、不准樣板的清單加上 `cost`／`lack`／`rowLock`（新字三句）。
16. **暫停頁擠得下**：原本暫停頁在 375×548 已經貼底（`.lb-bgmnote` 那句本來就 11px，不是我加的）。多了「這一趟我帶了什麼」那段後：那段做成一行標題接內文（`.tl-run` 行內排、多行用「・」接）；有那一段時「繼續」跟「回標題（存檔）」／「結束重看」併成一列（`.lb-menu .row.go2`，各半寬）。沒有那段＝跟原本一樣兩顆各一列。四個尺寸都量過：卡在畫面裡、按鈕 44 高、字 ≥12。
17. **11px 小字**：板子開著的樂歷頁（`.cx-page.tl-on`）把原本 11px 的幾處（`.sub` 點數那行、`.cx-row .now/.st`、`.cx-off .tx small`、`.cx-ladder .s`）提到 12px。關著的那一頁不動（要跟底座一個字、一個樣式都一樣）。
18. **上場面板**：存檔跳到第 16 位只會把 `lineupDue` 立起來，面板要點上場那一列（`[data-a=luSwap]`）才開；包包 ≤6 張、沒新卡沒穿戴＝安靜規則不開面板。e2e-talent #7a 照這條走。

### 給對決那一棒（「本」字要放對決畫面時）

- 判斷：`talFav(run, id)`（ui.js 內部）或直接 `E.favHit(run, C, id)`；對決裡沒有 run 的地方用 `E.favBinOf(C, id) === E.favBin(run)`。
- 樣子：`favTagHTML()` 回 `<span class="lb-fav" aria-hidden="true">本</span>`；class `.lb-fav` 在 style.css（`position:absolute; right:0; bottom:0`，父層要 `position:relative`）。用 `coverHTML(c, { fav: true })` 的話讀屏字自己會接「・本命唱片」；自己畫封面的要自己接 `'・' + C.v9.tal.ui.markAria`。
- 跟其他角標疊的時候（店內取得、樂歷抽到、切磋、多看的一張）style.css 有 `.lb-cv .badge.store ~ .lb-fav` 這一類把「本」往上推的規則，照著加。

### 給下一批（乙）：試聽、怎麼放、招牌要動哪些畫面

- **排與格子不用改畫面程式**：`talRowsHTML(BV)`（ui.js「天賦分頁」那一塊）照 `E.boardView(...).rows` 一排一排畫，格子照 `R.nodes`；說明卡 `talCard` 也照同一份。content 的 `rows` 加一排、`rules` 開那一條、engine `boardView` 回得出來，畫面就有。**要補的是字**（`C.v9.tal.ui`，check-content 會擋缺字）：
  - `row[排 id]`（排名）、`node[格 id]`（格名）、`short[格 id]`（格子第二行，≤10 字左右；四個尺寸三欄放得下）、`fx[格 id]`（說明卡整句，`{n}`＝`nodes[格].n` 千分位）、`sum[格 id]`（下一趟摘要／暫停頁那一句）、`sumRow[排 id]`（摘要「怎麼放：沒開」那種前綴）。
  - 一排幾格 `--n` 自動（`.tl-seg` grid `repeat(var(--n),1fr)`）；四格一排在 360 寬會擠，三格以內不用動 CSS。
  - 要本命的排（`fav: true`）自動畫「先挑本命」＋虛線格；等級沒到自動一行「Lv N 開放」。
- **暫停頁那段**：`talRunHTML()` 照 `E.boardRun(run).lines`，新格有 `sum` 字就自動多一句；那段在 375×548 已經用到 537／548，再多一行要量（e2e-talent #6 會擋）。
- **局內效果的畫面接點**（甲這一批的樣子，乙照抄）：
  - 櫃檯：econ.js `configure` 收 host 的函式（`favTag`／`favAria`／`swapInfo`→`swapRowHTML`），配件頁最下一列 `.ec-swap`。試聽若要在櫃檯放按鈕，照 `swapRowHTML` 那樣一列、host 給狀態、`choose({type:…})` 走 engine。
  - 戰利品：loot.js 經 host `coverHTML(c, {favLoot:true})`；新來源（`pending.src[i]`）照 `fv` 那一行加。
  - 「本」字：`favTagHTML()`／`.lb-fav`；對決畫面不在甲（見上一節）。
- **測試**：`tests/e2e-talent.mjs`（`seedTal(page, {lv, board, run})` 種存檔、`view()` 讀 `boardView`、`TU` 帶 content 字；每項一個 `#n`，四個尺寸 `LAB_SIZES`）。新排加一項：格子字、說明卡、摘要、局內效果各一條；#9（開關關著跟底座逐字一樣）不要動。`tests/e2e-career.mjs` 的 `TALON`／`LADN`／`talOff`／`ladTab` 已經照開關分兩條。

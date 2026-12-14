# v9 快修輪 A1 施工筆記（第五點、第六點）

權威：`dev/v9/FEEDBACK-2.md`。這一棒只做五（拿掉「猜中的有賞。」）與六（相剋教學：牌撞牌）。
暫存、截圖、探針：`/tmp/claude-0/s/913273823859/scratchpad/v9/a1/`。

## 進度（容器重啟後從這裡接）

- [x] 五：content.js 拿掉 O8g、bonus:'guess' 搬到 O8r；ui.js 註解；check-content／lint-copy／e2e-prologue（P14b）／e2e-v7（V19）／e2e-v7-run（R0n）跟著改；engine.test 第 59 段沒有提到 O8g，不用動
  - 已驗：check-content 通過、lint-copy 通過（LINES-REVIEW.md 重出，少一列）、e2e-prologue A（390×664）26／0
- [x] 六-2 程式：tutorial.js（bumpPair／bumpSeq／stepBump／clashRect／onCatchTap／debug().bump／API bump、bumpSeq）＋ tutorial.css（#tutHits、.tut-hit）＋ duel.js triMarkup 每顆包 `<g class="nd" data-nd>`＋ content.js steps 的 bump 欄＋ check-content 驗 bump
- [x] 六-1 程式：ui.js tutIntroPanel（startBump／stopBump／ready；點＝先收動畫）＋ style.css（.nx 要 .on 才看得到）
- [x] 六：瀏覽器探針（暫存夾 probe1.mjs，390×664、375×548 都跑過、沒有 console 錯誤）＋ e2e-lib waitStep（等 debug().bump 變 false）／prologueToDuel（唱盤前等 ▼ 亮才點）、e2e-fb1 F4 迴圈等 ▼
  - 量到：T3／T5 剋人的那張滑 37–43 px、T4 滑 153–164 px（越過中間那張）；單次 ▼ 在換句後約 0.9 秒亮；T6 約 2.28 秒；k3／c3／h3 約 0.93 秒；h4 三連撞約 2.33 秒；b3 對方位移 0
  - 截圖自己看過（暫存夾 shots/p1-390x664-*、p1-375x548-*：T3／T4／T5／k3／b3 撞到那一刻）：看得出誰撞誰（剋人的那張壓過去、接觸點一顆星芒、被撞的歪掉變暗）
  - 調整：連撞三次每次 680 ms（單次 720）；牌桌那塊亮區左右各多 10 px（被撞的那張歪出去的角不被遮罩壓暗）
- [x] 六-4：e2e 新開 `tests/e2e-bump.mjs`（BU1–BU10；每個尺寸四趟 A 看完整段／B 演到一半點一下／C 減少動態／D ?fast=1；一個尺寸 29 項、約 5 分鐘）
  - 390×664 29／0、375×548 29／0、430×932 29／0；360×640 第一次 27／2（T5「有捲動 17」，A 與 C 都掉）→ 查出是改之前就有的毛病（見下「360 寬 T5」），修了之後 29／0
- [x] 六-5：截圖自己看過（暫存夾 shots/p1-*；慢動作重播同一支動畫、停在撞到那一刻）
- [x] 交件前整套測試（全過，見最下面「交件前測試」）
- [x] 收工：自己開的兩支伺服器（8791、對照用的 8792）都關了；暫存夾的 HEAD 對照副本刪了

注意：8790 那支伺服器開工時就不在（curl 000），我自己在 8791 開了一支，e2e 一律 `LAB_BASE=http://localhost:8791`；收工已關。
截圖是「慢動作重播同一支動畫（時間放大 8 倍）停在撞到那一刻」截的，不是正常速度下搶拍的；正常速度的位移與時間由 e2e-bump 逐格量。

## 盤點（開工時讀到的）

- 序章逐句執行器 `ui.js Dialogue.run`：每一句開口前叫 `ctx.onBeat(b)`；`guessBonusBeat(b, ctx)` 看 `b.bonus === 'guess'` 而且 `ctx.flags.guessBonus` 才出吐司。
  → 最小接法：`bonus: 'guess'` 從 O8g 搬到 O8r，O8g 整句拿掉；`flags.guessBonus` 照舊由 guessPanel 設（猜中而且獎金 > 0）。
- 唱盤前面板 `ui.js tutIntroPanel`：`.lb-sheet.tutintro` 裡 `.lb-trio` 三張（順序 hall 經典／pearl 冷門／heresy 硬蕊，由左到右）、`.tri3` 相剋圖、`.say` 對白鈕；
  原本 `.nx`（▼）一直閃、點面板任何地方＝下一句（280 ms 防連點）。
- 教學六手 `tutorial.js`：結算時講的步驟（`atResolve`：target 含 `result`）在浮框出現時 `holdDuel` 住盤面再講；牌桌上有 `slot-e`（他丟的）／`slot-p`（你丟的）兩張大封面、中間 `tri` 相剋圖。

## 做法與自己下的裁定

### 第五點（拿掉「猜中的有賞。」）
- `content.js`：O8g 整句拿掉；`bonus: 'guess'` 搬到 O8r（「……你眼光真不錯。」一字未動，只多一個欄位）。`C.guessBonus`（500、吐司「猜中 +$500」）與引擎 `guessBonusOf`／`newRun o.guessRight` 沒動。
- 吐司時機：逐句執行器本來就在「這一句開口前」叫 `guessBonusBeat`，所以吐司在 O8r 開始打字那一刻出（e2e 量到：吐司出現時對白框在 O8r、已打 0／24 字）。猜錯或獎金 0 不出（`flags.guessBonus` 照舊）。
- `test/engine.test.mjs` 第 59 段沒有提到 O8g（它只測引擎的 guessBonusOf／newRun），不用改。
- `tools/check-content.mjs`：劇本順序去掉 O8g；新增「全劇本沒有 O8g、沒有『猜中的有賞』、只有 O8r 帶 bonus、沒有句子用 if:'guessBonus'」。
- `LINES-REVIEW.md` 由 lint-copy 重出（少一列，新句 2718 → 2717）。

### 第六點（牌撞牌）
- **共用一支**：`tutorial.js` 的 `bumpPair(att, vic, o)`／`bumpSeq(list)`，對外是 `DipLabTut.bump`／`DipLabTut.bumpSeq`（tutorial.js 比 ui.js 先載入）。Web Animations，不留 fill，做完兩張回原位；`finish()`＝直接做完。
- **動畫語彙**（一次 720 ms；撞到的那一刻在 36%）：剋人的那張先往後收一點 → 衝過去（放大一點）→ 撞到：接觸點一顆星芒閃光（`.tut-hit`）＋ fx.js `sparks` 火花＋ `sfx('slam')` → 頂住一下 → 退回原位（82% 時到家）；被撞的那張從撞到那一刻起往外退、歪、先亮一下再暗到 0.45，晃幾下，跟整段一起結束才回正（比剋人的晚）。
- **唱盤前 T3–T6**：動的是那張封面（`.lb-cv`），底下的藝人／專輯／屬性字不動；剋人的那一格（`.lb-ct`）墊高，滑過去蓋在別張上面。撞哪兩張從那一句的 `tri` 推（`oc`＝冷門撞經典…），**T1–T6 沒有加任何欄位、字沒動**。T4 經典（左）撞硬蕊（右）要越過中間淡掉的冷門：照做，看起來是「飛過去」。箭頭在換句那一格就亮，牌 140 ms 後才起跑。
- **T6**：三條依序各撞一次，每次 680 ms（單句 720），整段量到 2.27–2.29 秒（上限 2.4）。
- **教學六手**：`content.js` 步驟加 `bump` 欄（文字沒動）：k3／c3／h3 `'hit'`、b3 `'bounce'`、h4 `'tri'`。
  - k3／c3／h3：撞的是牌桌上揭曉的兩張大封面（`.slot .cvw`）：你那張（右）撞他那張（左）。這幾步把兩張封面連同底下「他・經典 3／你・冷門 4」那一行從遮罩挖亮（look `'clash'`，只給看、不框金框），才看得出誰撞誰。誰撞誰看這一手引擎的 clash 事件（扣到對方的那一邊去撞），對不上就不演。
  - b3「戳不動」：你那張撞上去、彈回來（退到比原位還後面、歪、暗一下），他那張一動也不動（只亮一下）；接觸點是一圈白環（`.tut-hit.blk`），沒有火花；聲音用 `sfx('mirror')`。
  - h4（指相剋圖那一步）：相剋圖上三顆圓照 冷→經、經→硬、硬→冷 依序撞（跟 T6 同一個順序）。為了讓圓和字一起動，`duel.js triMarkup` 把每顆圓＋字包成 `<g class="nd" data-nd>`（畫出來一樣）。
  - a3（王牌）、m4（同色比星數）不演：店主說的是「教相剋的時候」，這兩步不是相剋。
- **▼ 與點擊**：
  - 唱盤前：`.say .nx` 改成要有 `.on` 才看得到；沒有動畫的句子（T1、T2）一出來就亮，有動畫的等演完才亮。演到一半點一下＝只把動畫做完（▼ 亮），再點才下一句。`?fast=1` 與自動遊玩到時間自己 `next()`：先把還在演的收掉再換句，不卡。
  - 教學六手：泡泡加 `.anim` 時 ▼ 藏起來；`onCatchTap` 在原本的防連點條件裡多一段「還在演＝這一下只做完動畫」。原本 RV11-4 的規則沒動（揭曉時連點的那串在這一句要等滿 1 秒才算，那時動畫已經演完）。
  - `DipLabTut.debug().bump`＝還在演；`e2e-lib waitStep` 等它變 false 才回（不然 walkTutorial 的一下只會把動畫做完、不換步）。`prologueToDuel` 的唱盤前改成等 ▼ 亮才點；`e2e-fb1` F4 的迴圈同樣等 ▼。
- **減少動態**：不滑、不歪、沒有閃光與火花；剋人的亮一下、被剋的暗下去再回來（戳不動＝你那張暗一下）。時間長度一樣，▼ 一樣等演完。
- **加速**：`?fast=1` 四倍、設定「加速動畫」兩倍（跟 ui.js `speed()` 同一個算法；教學這邊自己讀 `save.settings.fastAnim`）。
- **只在教學**：一般對決完全沒碰（`stepBump` 只在教學步驟帶 `bump` 時跑；`triMarkup` 的 `<g>` 只是包一層）。
- 牌桌那塊亮區左右各多留 10 px（被撞的那張會歪出去）。

### 伺服器
- 開工時 8790 那支不在（curl 回 000、沒有 python http.server 行程），沒有去動它；自己在 repo 根目錄開 `python3 -m http.server 8791 --bind 127.0.0.1`（pid 1724），e2e 全部 `LAB_BASE=http://localhost:8791`，收工關掉。
- 跑 e2e 期間機器上還有另一條線的 `career.mjs` 模擬（兩支 node，吃 CPU，不是我的、沒有動）。

### 360 寬 T5（改之前就有，順手修）
- e2e-bump 在 360×640 量到唱盤前 T5 面板可以捲 17 px（減少動態那一趟也一樣，所以跟牌撞牌無關）。拿 HEAD 那一份另開一支伺服器對照（暫存夾 base/，8792 埠，用完關）：一模一樣。
- 原因：T5 第一段「「硬蕊剋冷門：只是沒幾個人聽過，」16 個字要 230.3 px，360 寬時對白框內文只有 228 px，折成三行、面板被撐高。舊的 `e2e-fb1` F4 預設只跑 390／375，沒照到。
- 修法（`style.css`，只動 374 px 以下）：`.row` 的間隔 10 → 6、`.say` 左右內距 12 → 9，內文變 238 px，T5 回到兩行、捲動 0。字沒動。375 以上完全不變。

## 交件前測試（都在最後的程式上跑；e2e 一次一支，`LAB_BASE=http://localhost:8791`）

| 測試 | 結果 |
|---|---|
| `node game-lab/tools/check-content.mjs` | 通過 |
| `node game-lab/tools/lint-copy.mjs` | 通過（句子 2833、新 2717；LINES-REVIEW.md 重出） |
| `node game-lab/tools/check-covers.mjs` | OK（封面 67 張、16 區） |
| `node --check`（content／ui／duel／tutorial、5 支 e2e＋e2e-lib、check-content、lint-copy，共 12 檔） | 全過 |
| `node game-lab/test/tutorial.test.mjs` | 509837 過／0 掉 |
| `ENGINE_ONLY=59 node game-lab/test/engine.test.mjs` | 50 過／0 掉 |
| `bash game-lab/dev/v7/build/t8.sh` | 過（JSON 與基準逐位元相同，n=60） |
| `e2e-prologue.mjs` 390×664／375×548／430×932／360×640 | 各 60／0（含新的 P14b） |
| `e2e-bump.mjs`（新）四個尺寸 | 116／0（每個尺寸 29／0） |
| `e2e-v7.mjs` `V7_ONLY=V19`（390×664、375×548） | 2／2 |
| `e2e-v7-run.mjs` `V7RUN_ONLY=fresh`（R0n；390×664、375×548） | 2／2 |
| `e2e-taps.mjs` `LAB_SIZES=390x664` | 7／7 |
| `e2e-fb1.mjs` `FB1_ONLY=F4,F6b,F6c,F6x`（390×664、375×548、360×640） | 12／12 |
| `e2e.spec.mjs` `LAB_ONLY=19,20 LAB_FULL=1`（390×664；教學六手照手指走、點錯） | 4／4 |

沒跑的：e2e-v7／e2e-v7-run 的其他項目、e2e.spec 其他項目、e2e-duel／e2e-econ 等跟這一棒無關的（一般對決沒有碰）。

## 沒做完的／留給下一棒的
- 沒有。第一到第四點不在這一棒。
- 給整合的人：沒有 commit、沒有改 index.html 的 `?v=`（style.css／tutorial.css／tutorial.js／ui.js／duel.js／content.js 都改了，上線前要換）、沒有寫 PROJECT_MEMORY.md。
- 可以再想的（沒做，不是缺）：a3（王牌那一手）、m4（同色比星數）目前不撞，店主要的話同一支 `bumpPair` 接得上；320 寬（不在驗收尺寸）T5 還是會折三行。

## A1b

依據 `dev/v9/build/A1B.md`（11 條）。暫存、探針、截圖、測試輸出：`/tmp/claude-0/s/913273823859/scratchpad/v9/a1b/`（`probes/`、`shots/`、`logs/`）。
A1 做完當下的快照＝git 物件 `445c1a4`（`git diff 445c1a4 -- game-lab/` 看 A1b 改了什麼）。
伺服器：這一棒全程用主線開的 `http://localhost:8790`（開工 curl 200），我沒有另外開伺服器，收工沒有留下自己開的程式。

### 進度（重啟後從這裡接）

- [x] 1 h4 不演（content.js、tutorial.js、duel.js triMarkup 還原、check-content 已改；check-content 通過）
- [x] 2 T3–T5 慢一拍才撞（ui.js INTRO_BUMP.lead 140 → 450；T6 第一撞同樣）
- [x] 3 撞完留痕跡（tutorial.js bumpPair o.stay／release()；ui.js clearBump）
- [x] 4 T6 一次只亮一條箭頭（ui.js triShow）
- [x] 5 被剋的那張縮＋去色（tutorial.js vK；減少動態只做暗與去色）
- [x] 6 撞的時候兩邊屬性字亮起來（style.css `.lb-cv[data-bump]~.axl b`）
- [x] 7 b3 浮框讓開星數那一行（duel.js S.callLow／placeCall0；tutorial.js duelHooks().calloutLow）
- [x] 8 k3／c3／h3 歪下來的角不擦到字（LESSON_ROT 4 度＋第一下同時縮到 0.95）
- [x] 9 開 ⏸／？ 視窗時把撞牌直接做完、不出聲（tutorial.js LIVE／settleBumps；ui.js modal）
- [x] 10 撞到那一刻先看元素還在不在（isConnected）
- [x] 11 註解修正（火花一起收：前後各數一次 .dlfx-spark，多出來的記下來一起收）
- [x] e2e-bump 跟著改（改寫成 BU1–BU14、每個尺寸五趟 A／B／C／D／E；四個尺寸各 34 項全過）
- [x] 探針（暫存夾 probes/probeA.mjs；程式定稿後四個尺寸重跑，console 錯誤 0）
- [x] 9、10、11 的檢查（併進 e2e-bump 的 E 趟：BU11–BU14）
- [x] 四個尺寸實拍（程式定稿後重拍；自己看過拼圖 sheet-T3-stay／T4-stay／T5-stay／T6-hit2／k3-tilt／b3）
- [x] 交件前整套測試（見下面「交件前測試（A1b）」）

### 每一條怎麼做的

1. **h4 不演**
   - `content.js`：h4 的 `bump: 'tri'` 拿掉（那一句的字、`target`、`tri` 三條箭頭都沒動）；steps 上面那段註解改成只有 `hit`／`bounce`。
   - `tutorial.js`：`stepBump` 的 tri 分支與 `EDGE_OF` 拿掉；`bumpPair` 裡只給相剋圖（SVG）用的 `unit／shape／plain` 一起拿掉（沒有別人用）。
   - `duel.js`：`triMarkup` 的 `<g class="nd">` 包裝與註解還原；還原當下 `git diff HEAD -- game-lab/duel.js` 是 0 行（之後第 7 條才又動 duel.js 別的地方）。
   - `tools/check-content.mjs`：bump 只能是 `hit／bounce`；帶 bump 的步驟要剛好是 `k3:hit c3:hit h3:hit b3:bounce`；h4 三條箭頭照舊而且不能帶 bump。
   - `tests/e2e-bump.mjs`：h4 改驗「沒有動畫、▼ 第一格就亮、三條箭頭都亮、相剋圖三顆圓不動、沒有 `.nd` 包裝、沒有 `data-bump` 與閃光」；B 趟驗「點一下就換步」。
2. **唱盤前慢一拍**：`ui.js INTRO_BUMP.lead` 140 → 450（T3／T4／T5 與 T6 第一撞共用這一個數字；T6 三撞的間隔 `seqMs` 680 沒動）。`bumpPair` 本來就把 `delay` 除以倍速，所以 `?fast=1`（四倍）是 112 ms、「加速動畫」（兩倍）是 225 ms。教學六手那幾步的 180 ms 沒動。
3. **撞完留痕跡**
   - `tutorial.js bumpPair` 新增 `o.stay`：被剋那張的動畫最後一格＝歪 4 度（往被撞的方向）、縮 0.94、暗 0.55、去色 0.6，那支動畫 `fill: 'forwards'` 停在那裡；剋人的那張照舊回原位。`finish()`（點一下收掉、開視窗收掉）＝直接跳到停住的樣子。
   - 新增 `release()`：把停住的樣子收掉。已經停住的＝接一小段 160 ms、沒有 fill 的動畫滑回正，做完自己消失；還在演的＝當場整段收掉，不先跳到停住的樣子（不然 `?fast=1` 自動換句時會閃一下）。
   - `ui.js tutIntroPanel`：多一個 `mark`（留在牌上的痕跡）；`clearBump()` 在換句、面板收掉時叫 `release()`；`stopBump()`（點一下）只 `finish()`，痕跡留著。T6 傳 `stay: false`，三撞各自回正。
   - 教學 k3／c3／h3／b3 不傳 `stay`，照舊回正。
   - 元素上不寫 inline style：停住的樣子是動畫給的，收掉之後 `style` 屬性是 null（探針與 e2e 都有看）。
4. **T6 箭頭一次一條**：`ui.js` 新增 `triShow(on)`，相剋圖改由 `startBump` 畫：T6 先只亮第一條，輪到第二、第三撞時各自換成那一條；整串演完（或點一下收掉、開視窗收掉）走 `my.after()` 才三條全亮、▼ 亮。T3／T4／T5 照舊就是那一條。三張封面的亮暗（lit／dim）沒動。
5. **被剋的那張縮＋去色**：`bumpPair` 的 filter 一律寫成 `brightness() grayscale()`；被撞那張從第一下就縮（歪最大的那一格 0.95，之後 0.94）、亮一下之後暗到 0.45、去色 0.6。減少動態只做暗與去色（不位移、不歪、不縮）。
6. **撞的那一段屬性字亮起來**：`style.css` 加兩條，靠封面上的 `data-bump`（剋人、被剋都有）接兄弟選擇器 `.lb-cv[data-bump]~.axl b`：屬性字變「該屬性色的底、白字」（左右各 4 px 內距，用負邊距吃回去，字的位置不動）。只動樣式、沒動字；行高量到前後都是 19.5 px。`data-bump` 從句子出現（等的那 450 ms）掛到撞完，所以「接下來誰撞誰」在起跑前就看得出來。
7. **b3 結果框讓開星數那一行**
   - `duel.js`：結果框 `placeCall0` 原本「放不下就 `marginTop` 往上挪」，b3 四行字的框會往上蓋住兩張封面底下「他・經典 5」「你・冷門」幾星那一行。新增 `S.callLow`：這一手如果是教學裡帶牌撞牌的那一手，就不往上挪，放不下的那一段往下長。只改位置：框裡的字、行數、行距（375×548 的 `tight`）都照舊算。
   - `tutorial.js duelHooks().calloutLow()`：這一手結算時講的步驟裡有 `bump` 就回 true。結果框出現時問一次、鎖住（之後重擺都照這個答案）。
   - 實際只影響 b3／b4 那一手（k3／c3／h3 三行字的框本來就放得下，位置量到沒變）；一般對決與重看教學以外的地方沒有 `calloutLow`，完全照舊。
   - 沒有用到「貼舞台下緣」那個後備案。
8. **歪下來的角不擦到字**：教學六手被撞那張最大角度 6 → 4 度（`LESSON_ROT`），而且歪最大的那一格同時縮到 0.95，歪出去的角不超出原本的框。剋人的那張衝過去的放大加上限 `grow = min(4%, 3.8 px ÷ 邊長)`（大封面底下 2–3 px 就是那一行字）。b3 你那張彈回來歪的那幾格同樣 4 度＋縮 0.95。唱盤前照舊最大晃 6 度、停在 4 度（底下的字離得遠，量過不壓）。
9. **開視窗＝當場做完、不出聲**：`tutorial.js` 加一張「還在演的」登記表 `LIVE`，`settleBumps()` 把登記表裡的全部 `finish()`（`finish` 本來就不出聲、連計時器一起清，撞擊聲不會再響）；對外 `DipLabTut.settleBump()`。`ui.js modal()`（⏸、?、紀錄、設定都走這一支）開的時候叫一次。唱盤前面板同一條路：T3–T5 收成停住的樣子、T6 三條全亮，▼ 亮。
10. **元素不在就不演**：撞到那一刻的計時器先看 `att.isConnected`／`vic.isConnected`，有一張不在就直接 `end()`：不出聲、不生閃光與火花。
11. **火花一起收**：`fx.js sparks` 不回傳節點（沒有改 fx.js）。`bumpPair` 在叫它的前後各取一次 `.dlfx-spark`，多出來的那幾顆記進自己的 `nodes`，收的時候一起拿掉；註解照實改寫。

### 自己下的裁定

- 停住的樣子用 `fill: 'forwards'` 的動畫，不寫 inline style：收掉就乾淨，不會跟面板自己的 class（lit／dim）打架。
- 換句時痕跡用 160 ms 滑回正，不是瞬間跳回；「換句 250 ms 之後三張都是正的」寫進 e2e。
- 第 6 條選「反白色塊」而不是放大或加粗：不動行高、不動字寬，窄螢幕不會折行。
- 第 7 條選「不往上挪、往下長」：b3 的結果框底下多蓋到牌桌下緣那條線與「你／聲望」那列的上緣（390×664 約 9 px、375×548 約 17 px、430×932 約 9 px、360×640 約 9 px），老闆那句話接在更下面，兩者不疊。k3 那幾手老闆的泡泡本來就蓋著那一列，b3 只是低一點。這是「封面下那一行整行看得到」換來的，請店主看 `shots/sheet-b3.jpg` 決定要不要再調。
- 第 7 條的範圍訂成「這一手結算的步驟帶 bump」而不是寫死 b3：以後別的步驟加 bump 會自動跟著。
- 第 8 條教學六手 4 度、唱盤前 6 度：兩邊封面底下的空隙不一樣（教學 2–3 px、唱盤前字離得遠）。
- 第 11 條不改 fx.js（別的畫面也在用），用前後各數一次的方式。
- T6 的 2.4 秒上限不再成立：照 A1B 第 2 條「T6 第一撞同樣延後、三撞間隔不變」，整段量到約 2.6 秒。
- e2e-bump 的時間範圍照起跑晚的 310 ms 整段平移（唱盤前單次 550–1250 → 860–1560、T6 1500–2450 → 1810–2760），寬度沒有放寬；另外新增「起跑不能早於 430 ms」。教學六手的 450–1250 沒動。
- 測試沒有放寬、沒有跳過。h4 從「驗三連撞」改成「驗不演」是照第 1 條的行為改；其餘都是加嚴（多驗縮、去色、停住的樣子、換句回正、箭頭一次一條、屬性字反白、不壓字、結果框不壓那一行、開視窗、被拆掉）。

### 量到的數字（四個尺寸，程式定稿後；暫存夾 logs/bump-*-r1.log、probeA-all-2.log）

- 唱盤前 T3／T4／T5：起跑在句子出現後 472–497 ms（設定 450，加一兩格畫面）；▼ 在 1.20–1.22 秒亮。
  - 停住的樣子：`matrix(0.93771, ∓0.0655711, …)`＝歪 4 度、縮 0.94；`brightness(0.55) grayscale(0.6)`；外框 96 → 96.32 px。
  - 面板與整頁可捲量都是 0；停住的那張跟封套底下的字、對白框重疊 0；`data-bump`、閃光、火花、inline style 都是 0。
  - 減少動態：停住時 `transform: none`、`brightness(0.55) grayscale(0.6)`。
- 換句：下一句出現 +120 ms 還在回正途中，+320 ms 三張都是 `none`。
- T6：▼ 在 2.58–2.60 秒亮；第二撞凍住那一格只亮「經典→硬蕊」一條、經典與硬蕊兩格屬性字反白、冷門那格不變；演完三條全亮、三張 `transform／filter` 都是 none。
- 屬性字：撞的那一段底色＝屬性色（經典 `rgb(31,95,174)`、冷門 `rgb(106,63,160)`、硬蕊 `rgb(193,22,40)`）、字白；`.axl` 高 19.5 px 前後不變。
- 教學 k3／c3／h3：約 0.93–0.95 秒演完。封面下緣離底下那一行上緣（正＝沒碰到）：

  | 尺寸 | 被撞的那張（他） | 剋人的那張（你） | 封面到那一行原本的空隙 |
  |---|---|---|---|
  | 390×664 | 1.99 px | 1.33 px | 3 px |
  | 375×548 | 1.17 px | 0.32 px | 2 px |
  | 430×932 | 1.75 px | 1.33 px | 3 px |
  | 360×640 | 1.99 px | 1.33 px | 3 px |

  375×548 剋人的那張只剩 0.32 px（那一行的行框上緣，字本身還在更下面）；沒有碰到，但是最緊的一格。
- 教學 b3：四個尺寸結果框的 `marginTop` 都是空的（沒有往上挪），跟兩邊那一行的重疊面積 0／0；你那張彈回來的下緣離那一行 1.12–1.93 px；他那張位移 0。
- h4：`bump` 一直是 false，▼ 第 0 ms 就亮。
- `?fast=1`：唱盤前六句不點約 6.7 秒自己走完，T3／T4／T5 都留過痕跡、換句 150 ms 後沒有殘留，面板收掉後 `data-bump`／閃光 0。
- 開視窗：T3 在 530–545 ms（剛起跑）開規則視窗，下一格 ▼ 亮、被剋那張停在 -4 度，之後 0.9 秒沒有 `slam`／`mirror`；k3 按 ⏸、c3 按 ? 同樣當場回原位、沒有聲音，關掉還是同一步。
- h3 撞到那一刻點一下：點之前閃光 1、火花 8，點之後 0／0。
- T6 起跑後約 0.5 秒回標題：之後 1.8 秒閃光 0、火花 0、沒有撞擊聲、console 沒有錯誤。

### 實拍（暫存夾 shots/，自己看過）

- 每個尺寸：`{尺寸}-T3-stay.png`、`-T4-stay.png`、`-T5-stay.png`（演完停住）、`-T6-hit2.png`（第二撞凍住）、`-T6-done.png`、`-k3-tilt.png`（撞到那一刻凍住）、`-b3.png`，另有 `-m4／k3／c3／h3／h4／b4／a3.png`。
- 四個尺寸拼在一起：`sheet-T3-stay.jpg`、`sheet-T4-stay.jpg`、`sheet-T5-stay.jpg`、`sheet-T6-hit2.jpg`、`sheet-T6-done.jpg`、`sheet-k3-tilt.jpg`、`sheet-b3.jpg`、`sheet-h4.jpg`；減少動態一張 `rm-390x664-T3-stay.png`。
- 看到的：T3／T4／T5 停住的那張明顯歪、小一圈、灰暗，另外兩張正常；T6 第二撞只有「經典→硬蕊」一條箭頭是亮的，兩格屬性字是色塊；k3 歪下來的角沒碰到「他・經典 3」；b3「他・經典 5」「你・冷門 2」兩邊整行都看得到，結果框在它下面。
- 凍住的那幾張是把動畫與計時器暫停下來截的（不是搶拍）；正常速度的位移與時間由 e2e-bump 逐格量。

### 交件前測試（A1b；都在最後的程式上跑，e2e 一次一支，`LAB_BASE=http://localhost:8790`）

| 測試 | 結果 |
|---|---|
| `node --check`（content.js、duel.js、tutorial.js、ui.js、tools/check-content.mjs、tests/e2e-bump.mjs） | 全過 |
| `node game-lab/tools/check-content.mjs` | 通過 |
| `node game-lab/tools/lint-copy.mjs` | 通過（句子 2833、新 2717，跟 A1 一樣；LINES-REVIEW.md 重出後內容沒變） |
| `node game-lab/tools/check-covers.mjs` | OK（封面 67 張、16 區） |
| `node game-lab/test/tutorial.test.mjs` | 509837 過／0 掉 |
| `bash game-lab/dev/v7/build/t8.sh` | 過（JSON 與基準逐位元相同，n=60） |
| `e2e-bump.mjs` 390×664／375×548／430×932／360×640 | 各 34／0（共 136／0） |
| `e2e-prologue.mjs` 390×664／375×548／430×932／360×640 | 各 60／0 |
| `e2e-fb1.mjs` 整支（390×664、375×548） | 各 13／13 |
| `e2e-fb1.mjs` `FB1_ONLY=F4`（430×932、360×640） | 2／2 |
| `e2e-taps.mjs`（四個尺寸） | 28／28 |
| `e2e.spec.mjs` `LAB_ONLY=19,20 LAB_FULL=1`（四個尺寸） | 16／16（每個尺寸：#19 三種王牌各走完六手＋#20 點錯） |

補充：e2e 全部跑完之後只再動過三處註解（content.js、duel.js、tutorial.js 裡的星數舉例），之後重跑了 `node --check`、check-content、lint-copy、check-covers、tutorial.test、t8，以及 e2e-bump 375×548 的 A、E 兩趟（14／0）。

沒跑的：e2e-v7、e2e-v7-run、e2e.spec 其他項目、e2e-duel／e2e-econ（A1B 驗收沒有列；一般對決只多了「沒有 `calloutLow` 就照舊」這一個分支）。

### 沒做完的／留給下一棒的

- 11 條都做完，沒有碰到「不能動的」。
- 給整合的人：沒有 commit、沒有任何 git 寫入；沒有改 index.html 的 `?v=`（這一棒動了 style.css、tutorial.js、ui.js、duel.js、content.js，上線前要換）；沒有寫 PROJECT_MEMORY.md。
- 鎖住的字沒有動：`git diff 445c1a4 -- game-lab/content.js` 只有 h4 少一個 `bump` 欄位與上面那段註解；沒有新增玩家看得到的字。
- 請店主看一眼的兩件事（都不是缺）：
  1. b3 的結果框現在往下長，會蓋到「你／聲望」那一列的上緣（見上面裁定與 `shots/sheet-b3.jpg`）。
  2. 375×548 教學六手剋人的那張放大時，離底下那一行只剩 0.32 px（沒碰到；要更鬆可以把 `grow` 的 3.8 再調小）。

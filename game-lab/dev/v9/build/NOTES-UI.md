# v9 對決線・新牌桌畫面 施工筆記（NOTES-UI）

工作樹 `/home/user/wt/duel`（分支 claude/v9-duel；底 da923c2b4）。畫面那一棒分四段：Board（出牌前）→ Open（打開一張牌）→ Reveal（揭曉）→ Tutorial（教學搬家）。
依據：`dev/v9/SPEC.md` 第 0、1、2 節 ＞ `build/NOTES-DUEL.md`（引擎事實）＞ `design/REVIEW-J-ux.md` 第 5 節 ＞ `design/REVIEW-J-owner.md` 第 4 節 ＞ `design/D1.md`。
暫存、探針、截圖：`/tmp/claude-0/s/913273823859/scratchpad/v9/ui/`（不進 repo）。

**重啟後接著做：看這張表與 `git diff`，不要從頭重來。**

## 總進度

| 段 | 子項 | 內容 | 狀態 |
|---|---|---|---|
| Board | B1 | content `rules.board`、`C.v9.duel.ui` 新字；新牌桌開關（`v9Raise` ＋ `board`；序章那一場看 run.v9） | ☑ |
| Board | B2 | 他的三張封套：舉牌、也可能、淡掉、蓋著「？」、不舉牌的手；相剋圖一條箭頭；提示句放泡泡 | ☑ |
| Board | B3 | 手牌上的詞（實線對舉的、虛線對也可能、「？」、王牌 aceWord）；「本」字留位 | ☑ |
| Board | B4 | 版面：手牌 5 張照 J-ux 5-3；6、7 張四尺寸實拍不捲 | ☑（6、7 張實拍見 e2e W5） |
| Board | B5 | v9 場次拿掉 D13 列的東西；小提示只留 D14 三則 | ☑ |
| Board | B6 | D19 大圖預抓 | ☑ |
| Board | B7 | 新帳號第一趟 `v9demo`；試煉階級改用 `trialTiers` | ☑ |
| Board | B8 | `tests/e2e-v9duel.mjs`（出牌前那一段）；舊畫面 e2e-duel／e2e-v7 照舊全過 | ☑ |
| Open | | 打開一張牌（大封面、頁籤、右欄、預告、大圖） | ☐ |
| Reveal | | 揭曉（掉回去／彈出來、撞牌、結果框、停住） | ☐ |
| Tutorial | | 序章教學搬到新牌桌 | ☐ |

## 合併預覽分支

2026-12-14：把 `origin/claude/v7-fun`（`962f3fcda`：盆栽養成、天賦甲、撞牌教學 A1／A1b、`?v=133`）合進對決線（底 `9f747639c`＝底座＋對決引擎＋Board 段），後面 Open／Reveal／Tutorial 三段在合好的版本上做。
兩邊共同的祖先有兩個（`f045a7b6a` 與底座 `2ba3da8f3`，交叉合併）。原則：兩邊的功能都留；衝突 10 個檔，其餘自動合（`ui.js`、`index.html` 等；`?v=` 全部是 133）。暫存在 `/tmp/claude-0/s/913273823859/scratchpad/v9/ui/merge/`。

| 檔 | 怎麼解 |
|---|---|
| `content.js` | 骨架 `C.v9 = {...}`（對決線那份：duel 的 rules／數字／ui，tal `{rules:{}}`、plant `{on:false}`）在最前，接 `C.v9Tag`，再接預覽的 `C.v9.plant = {...}`＋`C.v9PlantTag`；`C.v9.tal = {...}`＋`C.v9TalTag` 在檔尾那一段（自動合進來，沒動）。跟 `962f3fcda` 同一招：後面那兩段蓋掉骨架裡的 tal、plant 那兩行 |
| `engine.js` | 三塊都兩邊留：檔頭說明（對決線那段＋天賦那段）、`newRun`（`run.v9demo` 在前、`talStart` 在後）、匯出（`v9Raise`／`v9Word`／`v9Peek`／`v9StepAt` 接天賦那一串）。v9 輔助函式（`v9Of`／`v9On`／`v9Get`／`v9Num`／`v9Parse`）兩邊都沒改、只有一份；檢查過頂層沒有重複宣告、匯出沒有重複的鍵 |
| `test/engine.test.mjs` | 對決線的共用輔助＋#67 照舊；天賦那一節改號 **#68**（`section('68 …')`，`ENGINE_ONLY=68` 單跑）。#68 第 11 段黃金（板子空的＝關著）改用 `KT`＝把 `C.v9.duel.rules` 清空的拷貝跑「開著」那幾份：出貨的對決規則也開著，照出貨跑每一場本來就跟關著不同（那是 #67 的事）；比照 `t9-tal.sh` 用 `--v9 tal`。合完第一次跑就是這兩條沒過（#68 共 248 條，其他原樣過） |
| `dev/v7/build/t8.sh` | 對決線那版（已經給 `--v9 off`、mktemp 輸出資料夾）＋預覽那一行註解 |
| `dev/v9/build/t9.sh` | (a)(b) 逐位元比對不動；(c) 留對決線那一版（照 content 跑：跑得完、有舉牌、鐵則 0、跟基準不同）。預覽那邊把底座的 (c)（`--v9 all` 要跟基準一樣）拿掉、天賦的黃金另開 `t9-tal.sh`（`--v9 tal`，不受對決線影響）；檔頭多兩行講這件事。輸出資料夾 mktemp |
| `dev/v9/build/RULINGS.md` | 取預覽那份（對決線 1–7 條逐字相同，加 8–10 條） |
| `tools/check-content.mjs` | `v9DuelProblems` 那一行與 `talProblems` 那一行都留 |
| `tools/lint-copy.mjs` | 對決線的通用 v9 畫面字掃描（每一塊的 ui、≤30、tag `v9Tag`）與預覽的盆栽段（`v9PlantTag`）、天賦段（`v9TalTag`）都留，大括號各自收好。通用那段照樣掃 plant／tal 的字，但**只在各自那一段登記進 LINES-REVIEW**（`OWN9`），不然每句會登記兩次 |
| `sim.mjs` | 檔頭兩邊說明都留（底座那一行用對決線的寫法）、`--v9demo` 與 `--board` 兩行都留 |
| `LINES-REVIEW.md` | 不手解：其他檔解完跑 `node game-lab/tools/lint-copy.mjs` 重產。新句 2821＝基準 2717＋對決線 11＋預覽 93（沒有重複登記） |

合併造成、跟著修的（不是衝突檔）：對決線的 `tests/e2e-lib.mjs` 開頁預設補 `&v9=0`（既有 e2e 照「沒有 v9」的畫面寫），會連盆栽、天賦一起關掉；預覽的測試是照「網址不帶 v9＝照 content」寫的。
`tests/e2e-plant.mjs`、`tests/e2e-talent.mjs` 開頁預設 `v9: '1'`（＝不補網址；`newPage` 包一層），`tests/e2e-career.mjs` 只有 #4／#9 那一頁給 `{ v9: '1' }`（真的推門開一趟、照板子給天賦的那一項）。其他測項照舊。

檢查（都在合好的工作樹；伺服器 8801；Playwright 390x664，一次一支）：

| 項 | 結果 |
|---|---|
| node --check | engine／ui／duel／content／plant-core／sim／tutorial 都過 |
| check-content | 過 |
| lint-copy | 過；2,937 句（原句 45、店主 71、新 2,821），212 個場景 |
| t8.sh | 過（sha256 53bc66ec…） |
| t9.sh | (a)(b) 逐位元相同；(c) 有舉牌的手 10,919、沒照舉的出 0.24、掛也可能 0.536、鐵則例外 0 |
| t9-tal.sh | (a)(b) 過 |
| engine.test 整套 | 3,079,002／0（合完第一次 3,079,000／2＝#68 黃金那兩條，改用 KT 之後過） |
| tutorial.test／plant.test／shop.test | 509,837／0、186／0、3,652／0 |
| e2e-v9duel（LAB_V9=1） | 12／12 |
| e2e-duel／e2e-talent／e2e-career | 78／78、14／14、26／26（第一次 25／26：#4 那一趟照舊七條開＝e2e-lib 的 `&v9=0`；那一頁給 `{ v9: '1' }` 之後 #4／#9／#4o 過、整支重跑 26／26） |
| e2e-plant | 31／31（第一次 30／31：P10 小卡跟客人那一句疊到 1,571 px²，當時 engine.test 整套在背景跑；只跑 B 段兩次都 0 px²，整支重跑 31／31） |
| e2e-bump／e2e-prologue／e2e-taps | 34／0、60／0、7／7 |

有疑慮的地方：`?v=133` 沒升（對決線的 duel.js／duel.css 有改，下一次放預覽要升 134）；e2e-lib 的 `&v9=0` 預設現在同時關掉盆栽與天賦（不只對決），畫面三段做完翻預設時一起看。

## Board：做了什麼（給下一段看的對照）

開關：`duel.js` createDuel 裡 `V9B`＝有 duel、不是教學那一場（`!tut`）、`E.v9Raise(duel)`，而且 board 開著：
`duel.v9` 有快照就看 `E.v9On(duel,'duel.board')`；序章那一場（`duel.v9show === true`、沒有 duel.v9）看 `E.v9On(run,'duel.board')`。
V9B 為假＝一行都沒動（所有新東西都包在 `if (V9B)`／`.dl.v9b` 底下）。根節點多一個 class `v9b`，api 多 `v9b`、`bigSrc(c)`。

| 子項 | 檔 | 做法 |
|---|---|---|
| B1 | content.js | `C.v9.duel.rules.board: true`；`C.v9.duel.ui` 加 raise／may／word.win／tie／lose 與四句讀屏（NEWTEXT-duel.md「畫面那一棒・Board」）。`ui` 不進快照（引擎 v9Of 本來就略過 ui），字永遠讀 content。 |
| B2 | duel.js `v9BacksHTML`／`renderV9Backs`／`placeV9Pointer`；duel.css `.v9s` | 牌桌上方一排三張封套（`.v9s`，`data-tut="v9-backs"`，`role=group` 加讀屏句）。舉的那張 `.up`：往上推 16、3px 黑框、上方小旗「他說要出」，小旗底色＝`view().hint.attr` 那一色、黑框白字。也可能 `.may`：虛線外框、白底虛線小旗「也可能」。`eOut` `.out`：淡（.35）、縮小。蓋著的 `.hid`：「？」（借 `C.v7.ui.backHidMark`）。不舉牌的手：三張一樣大、沒有旗、沒有虛線、沒有淡。相剋圖：舉牌的手只有「剋 hint.attr」那條亮綠、另兩條淡；不舉牌的手三條照常、也不跟著選牌亮。提示句放進泡泡（`.hint` 外框、尖角 `--ptx` 指著舉的那張）。出牌前兩個牌位（他丟的／你丟的）在新牌桌不畫。 |
| B3 | duel.js `tileHTML`／`chipHTML`／`v9WordsHTML`；duel.css `.v9w` | 每張手牌小標下加詞：`words[i].raise` 實線、`words[i].may` 虛線；`win`＝剋他（綠底白字）、`tie`＝比星（灰底黑字）、`lose`＝被剋（白底橘框橘字）、`unk`＝「？」。王牌（不是頂點卡時）讀 `aceWord`。每張留一格 `.v9h`（「本」字，Open 段才顯示）。讀屏：卡的 aria 後面接「他說要出：剋他」「也可能：被剋」。 |
| B4 | duel.js `sizeBoardV9`／`v9Geom`；duel.css | 照 J-ux 5-3：封套 100／80／128／96（基本／矮／高／中）＋推高 16＋小旗 12；相剋圖＋泡泡帶 60／48／68／54；手牌封面 150／126／176／144、王牌格 72／64／80／64；上一手小列 32／28／36／30；剩下的高度平均分給間距（第 1 手 4 段、有上一手小列 5 段）。手牌放在名字列上面（`.hand{order:-1}`）。6、7 張：每張露出至少 30、王牌格貼右下；露不到 30 就縮封面（360 寬 5 張＝140，不是 144）。 |
| B5 | duel.js `hint()`、`renderLeg`、`renderRounds`；ui.js `mountBoard`；duel.css | 新牌桌不畫：「他還有 N 張」那條（`.rec`）、黑底「提示」籤（`.hint .tn`）、相剋圖下的圖例（`.trileg`）、「第 R 輪」那一行（`.rounds`；改到頂欄「第 n／6 手」）、出牌前的空牌位、舞台上老闆講封套那句（`UI.v7b`＝null）。小提示只送 `tip_rounds`、`tip_ace`／`tip_apex`（頂點卡那一版的「第一次用王牌」）、`tip_rest`，其餘不送（字留在檔裡）。 |
| B6 | duel.js `bigUrl`／`prefetchBig`／`bigSrc` | 每一手開始（`handStart`）把手牌＋王牌的大圖用 `new Image()` 先抓；最多記 300 張。換法：mzstatic `/NNNxNNNbb.jpg`→`/600x600bb.jpg`；Spotify `ab67616d00001e02`→`ab67616d0000b273`；封面檔案館 `front-250`→`front-500`、`-250.jpg`→`-500.jpg`；其他網址照原樣（不抓第二次）。Open 段的大封面用 `api.bigSrc(c)`。 |
| B7 | ui.js `createRun`／`acePickAndCreate`／`trialTiersNow` | 新帳號第一趟（序章那條路、存檔沒有上一趟）`nro.v9demo = true`；試玩、挖箱、市集、重來、跳過開場那幾條不給。試煉階級那一行改用 `E.trialTiers(C, E.v9Of(C, …))`（下一趟會拿到的快照）。 |
| B8 | tests/e2e-v9duel.mjs | W1–W10，見下面「交件」。 |

頂欄：新牌桌時「第 R 輪」換成「第 n／6 手」（`hooks.rounds`，一手換一次）；精英／藏家與試煉階級的小字照舊；序章那一場在小字後面接手數。

## 自己定的

- 小旗底色＝`hint.attr` 那一色（經典藍／冷門紫／硬蕊紅）＋黑框白字；只有硬蕊那色是紅（D12 紅只給硬蕊）。
- 橘色 `#c25700`（白底 4.51:1）。新牌桌裡 `--red` 整個換成橘：被扣、被剋、他唬你、聲望條掉的那段、結果數字、上一手面板都跟著換；寫死紅色的兩處（聽膩的 −n、大場面的章）另外蓋。硬蕊用 `--h`，不受影響。
- 教學那一場（`tut`）先留舊牌桌，Tutorial 段再搬。
- 頂欄用「第 n／6 手」取代「第 R 輪」；不加客人名牌（避免變成客人副標）。
- 大圖：封面檔案館用 500（250 的兩倍；1200 太大）。
- 看得見的「他手上」標籤沒做（版面已經講得清楚；字也不在可用清單裡）。
- 打開一張牌、出牌、揭曉暫時沿用舊的彈出鈕與牌位（Open、Reveal 段換）。
- 王牌格與手牌間距 12、每張露出至少 30，不夠就縮封面（360 寬 5 張＝140；7 張時 390＝102、360＝80）。
- 新牌桌裡出牌前看得見的小字一律放到 12 級（聲望兩字、品／底籤、王牌籤、王牌格下緣那條籤、上一手小列）；王牌格下緣那條籤放不下就在「→」後面換行（兩行）。舊畫面不動。
- `v9demo` 只走序章那條路（`acePickAndCreate`）而且存檔沒有上一趟。
- 試煉階級那一行用下一趟的快照算。

## 想多加的字

- 「他手上」：封套一排上方的小標（目前沒有，版面靠位置與小旗自己講）。

## 動到引擎

沒有。engine.js 一行都沒改；新牌桌只讀既有的 view 欄位（eBacks、raise、may、eOut、words、aceWord、hint.attr、pHand、pCards）。

## Board 交件

**做了什麼**：B1–B8 全做完（上面那張表）。新牌桌只在 `E.v9Raise(duel)` 而且 board 開著時出現；`?v9=0`、舊存檔、切磋、試玩、教學那一場走舊牌桌，一個元素都不多（W10 驗）。

**數字（四尺寸，第 3 位第 1 手，手牌 5 張＋王牌）**

| 尺寸 | 封套一排高（封套邊長） | 相剋圖＋泡泡帶 | 手牌區高（封面） | 王牌格 | 間距 | 捲動 |
|---|---|---|---|---|---|---|
| 390×664 | 128（封套 100＋推高 16＋小旗 12） | 60 | 156（150） | 72 | 平分 | 0 |
| 375×548 | 108（封套 80） | 48 | 132（126） | 64 | 平分 | 0 |
| 430×932 | 156（封套 128） | 68 | 182（176） | 80 | 平分 | 0 |
| 360×640 | 124（封套 96） | 54 | 146（140；露出 30 把 144 縮到 140） | 64 | 平分 | 0 |

手牌 6／7 張（W5，包包補到 8 張、`run.handPlus` 1／2）：封面 390＝132／102、375＝125／95、430＝164／134、360＝110／80；每張露出最窄 30；都在手牌區；王牌在最右；四尺寸都不捲。
第 2 手（W8，真的用手指點牌、點屬性鈕出牌）：上一手小列出現，手牌封面跟第 1 手一樣大（150→150、126→126、176→176、140→140），頂欄「第 3 位第 2／6 手」，大圖預抓 5 張。

**測試**
- `tests/e2e-v9duel.mjs`：45／45 過（四尺寸；W9 只跑 390）。
- 舊畫面：e2e-duel、e2e-v7、e2e-prologue、e2e-trial（不帶 v9）：見下面「驗證」。
- `node test/engine.test.mjs` 3078754 過、0 不過；tutorial／chars／crowd／hit／shop 全過。
- `bash dev/v9/build/t9.sh`：（a）（b）逐位元相同、（c）照 content 跑得完、鐵則例外 0。
- `tools/check-content.mjs`、`tools/lint-copy.mjs` 過（lint 重寫了 `LINES-REVIEW.md`，多了新字那幾行）。

**截圖**（`/tmp/claude-0/s/913273823859/scratchpad/v9/ui/shots/`）
- `b2-{390x664,375x548,430x932,360x640}.png`：第 3 位第 1 手（舉、也可能、淡掉、手牌的詞）。
- `b2h2-{390x664,375x548}.png`：第 11 位第 2 手（上一手小列、蓋著「？」淡掉、休息籤）。
- `b2hid-{390x664,375x548}.png`：第 13 位，蓋著那張掛也可能（手牌虛線詞＝「？」）。
- `b2none-{390x664,360x640}.png`：第 16 位不舉牌的手（三張照常）。
- `w5-{6,7}-{390x664,375x548,430x932,360x640}.png`：手牌 6、7 張。
- `bfin-*.png`、`bfin2-*.png`：最後一版（12 級字、橘色）第 1 手與第 2 手。

**三秒看懂嗎**：第 1 手一眼看到的是「他說要出 經典」那張推高的封套、旁邊虛線「也可能 硬蕊」，手牌每張底下直接寫「比星／剋他」，泡泡尖角指著舉的那張。不舉牌的手就是三張平的封套、手牌沒有詞，跟有舉的手一眼分得出來。

**留給下一段**
- Open：打開一張牌現在還是舊的彈出鈕（`.pop .ab`）；大封面用 `api.bigSrc(c)`；「本」字那一格（`.v9h`）已經留位、還沒顯示；手牌 7 張時封面縮到 80–134，手牌區上方空出來的高度可以給打開那張用。
- Reveal：揭曉暫時用舊的兩個牌位（新牌桌把它們放在封套一排的位置，`--scv`）；結果框、上一手面板裡的 10–11 級小字還沒放大；`.dl .tri` 揭曉時的紅箭頭（tone 'r'，svg）還是紅，揭曉那一段要換橘。
- Tutorial：教學那一場（`hooks.tut`）還是舊牌桌（`V9B` 的 `!tut`）；搬過來時要拿掉這個條件、補教學遮罩對新元素的 `data-tut`（`v9-backs` 已經有）。

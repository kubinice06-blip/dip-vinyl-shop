# v9 底座 獨立驗收（VERIFY-BASE）

2026-12-13｜驗的是工作樹 `/home/user/wt/duel`（分支 `claude/v9-duel`）還沒提交的改動，基準 `e5798c689`。
驗收的人不改程式，只讀、重跑、另外寫探針。探針與紀錄檔都在 `/tmp/claude-0/s/913273823859/scratchpad/v9/base/verify/`（不進 repo）。

## 進度

- [x] 1 讀完 `git status`、`git diff`，逐條對規格
- [x] 2 重跑：node --check、check-content、lint-copy、t8.sh、t9.sh、引擎測試整套、tutorial 測試（另加 chars／hit／crowd／shop）
- [x] 3a 引擎層探針（基準對現在；假規則；舊存檔）
- [x] 3b sim 探針（--v9 all／off／不帶，自己 cmp）
- [x] 3c check-content 壞形狀探針
- [x] 3d 瀏覽器探針（?v9=0／?v9=all／不帶；基準存檔結構；假規則；舊存檔；試玩）
- [x] 3e tests/e2e-taps.mjs（390x664）
- [x] 4 程式品質（清單解析邊界、沒有 C.v9、check-content 會不會擋、#66 抓不抓得到壞掉的引擎、t9.sh 會不會擋）
- [x] 5 這一份寫完；8801 那一支伺服器關掉了

## 結論

**底座的程式本身全部過**：開關與快照管線照規格、沒有改到玩法與畫面、沒有規則時 run／對決／存檔／sim 輸出跟基準逐位元相同。

**擋路的有一條，在 `t9.sh`**（不在引擎）：兩個工作樹同時跑 T9 會互相蓋掉輸出，好的那一份會被判沒過、壞的那一份有一組會被判過。重現過了，見下面「擋路」。改法兩行。

## 擋路

### B1　`t9.sh` 的輸出資料夾是全機共用的，兩條線同時跑會互相蓋

- 哪裡：`game-lab/dev/v9/build/t9.sh` 第 33 行 `DIR="${T9_DIR:-${TMPDIR:-/tmp}/dip-v9-t9}"`、第 41 行 `OUT="$DIR/out"`，輸出檔名寫死 `a-off-n60.json`／`b-off-n60.json`／`c-all-n60.json`。這台機器 `TMPDIR=/tmp`，所以每個工作樹預設都寫同一個 `/tmp/dip-v9-t9/out/`。
- 為什麼擋路：SPEC 5-1 的對決線、盆栽線（`/home/user/wt/plant` 已經開了）、天賦線是同時做的，T9 又是每一棒結束前必過的那一把尺。一跑一到三分鐘，撞在一起時讀到的是別人的 JSON。
- 重現（紀錄 `race-broken.log`、`race-good.log`，腳本 `race-demo.sh`）：一份故意改壞的拷貝（content `heal: 3` 改 2；單獨跑時 a、b、c 三組都沒過＝`t9-neg2.log`）與這個工作樹同時跑、給同一個 `T9_DIR`：
  - 壞的那一份印出「T9 過（a）」（讀到好的那一份的輸出），(b)(c) 沒過。
  - 好的這一份 (a)(c) 過、印出「T9 沒過（b）」、exit 1（讀到壞的那一份的輸出，差在 `"heal": 2`，這個工作樹根本沒有那個值）。
- 怎麼改（擇一）：
  1. 每次跑用自己的輸出資料夾：`OUT="$(mktemp -d "$DIR/out.XXXXXX")"`，過了就刪、沒過留著並印出路徑。
  2. 或至少一個工作樹一個：`OUT="$DIR/out-$(printf '%s' "$LAB" | cksum | cut -d' ' -f1)"`。
  - 順手：基準 JSON 先寫到暫存檔名再 `mv`（兩邊第一次同時跑時不會讀到寫到一半的；現在有 n=60 的 sha256 釘住，只會誤報「基準壞了」）。
- 不改程式的暫時做法：規定每條線、每位驗收一律帶自己的 `T9_DIR`（這次底座與驗收都有帶，所以沒撞到）。
- 附註：`dev/v7/build/t8.sh` 是同一個寫法（第 29 行 `DIR`、第 59 行 `$DIR/out/off-n$N.json`，預設 `/tmp/dip-v7-t8/out/`），幾條線同時跑一樣會撞。那一支不是這次的改動，列給主線。底座是照規格「比照 t8.sh」做的，這一條不是底座做錯，是照抄過來的寫法碰到三條線並行才出事。

## 逐條對規格

| # | 規格 | 結果 | 證據 |
|---|---|---|---|
| 1 | content.js：`C.v9` 骨架，放在 C.v8 後面，註解講清楚兩種 | 過 | `C.v9`＝`{on:true, duel:{rules:{}}, tal:{rules:{}}, plant:{on:false}}`，逐字等於規格；頂層鍵的位置緊接 `v8Tag`（第 125、126 個）；content 其他 127 個頂層鍵的 JSON 跟基準逐字相同（probe-engine 第 0 段） |
| 2 | engine：`v9Of` 語意（on 不是 true＝null；off／all／清單；命名空間；只寫塊名＝整塊；兩塊都沒開＝null；深拷貝；plant 不進去） | 過 | probe-engine 第 2、4 段；#66 |
| 2 | engine：`v9On`、`v9Num`、`v9Parse`，從快照取、沒有快照＝false／預設值 | 過 | probe-engine 第 4 段（壞的 run 與壞的名字交叉試，都不丟錯） |
| 2 | newRun 吃 `o.v9`、有才存；開一場對決帶 duel 那一塊；序章那一場、有劇本、切磋照 v7／v8 的規矩 | 過 | probe-engine 第 2 段：三種場次 v7／v8／v9 三個鍵同進同出；瀏覽器探針 C、E |
| 2 | 存檔讀檔來回、舊存檔＝v9 全關照舊能玩、版號不升 | 過 | `RUN_V` 5、`SAVE_V` 8 都沒動；probe-engine 第 3 段；瀏覽器探針 C、D |
| 2 | 匯出 | 過 | 引擎對外只多 8 個：`V9_NS`、`V9_DUEL`、`v9Parse`、`v9Of`、`v9Duel`、`v9On`、`v9Get`、`v9Num`；沒有少 |
| 3 | ui.js 讀 `?v9=`、開新的一趟傳進 newRun | 過 | diff 只有 3 處（`V9Q`、`v9r`、`nro.v9`）；瀏覽器探針 C（`?v9=0`、`?v9=Duel`、`?v9=tal.K,zz` 都照預期） |
| 4 | sim.mjs `--v9`，`--patch` 之後套，說明文字 | 過 | probe-sim |
| 5 | t9.sh：(a)(b)(c) 三組、n 預設 60、`T9_N`、(c) 標暫時 | 過（另有 B1） | 我自己的 `T9_DIR` 從頭跑一份基準：三組都逐位元相同 |
| 6 | check-content 認得 `C.v9` | 過 | probe-check：44 種壞形狀全部擋到；命令列在改壞的拷貝上 exit 1 |
| 7 | 測試 | 過 | #66 共 119 條；16 種故意改壞的引擎 16 種都抓到 |
| 8 | README | 過 | 除錯旗標那一節 3 行、檢查那一節 1 行 |

沒有漏做的。多做的（都不碰玩法與畫面，列在「小事」）：`v9Get`／`v9Duel`／`V9_NS`／`V9_DUEL`、ui.js 的 `v9r`、那一塊的 `ui` 不進快照的約定、規則名的格式檢查、測試檔頭 `C0V8` 改成 v9 關掉的拷貝。

沒有動的：`index.html` 的 `?v=`、`PROJECT_MEMORY.md`、game-lab 以外的檔、鎖住的字（lint-copy 原句 45、店主 71 逐字一致）。沒有 git 寫入（HEAD 還是 `e5798c689`、沒有暫存的改動、沒有 stash）。新增的字裡沒有破折號與禁用字。

## 重跑的數字

| 檢查 | 結果 |
|---|---|
| `node --check` 6 支＋`bash -n t9.sh` | 7 支都過 |
| `node tools/check-content.mjs` | 過，卡 5045 張，exit 0 |
| `node tools/lint-copy.mjs` | 過，句子 2834（原句 45、店主 71、新 2718），exit 0；`LINES-REVIEW.md` 的 sha256 前後一樣 |
| `bash dev/v7/build/t8.sh`（自己的 `T8_DIR`，基準從頭跑） | 過，n=60，sha256 53bc66ec… |
| `bash dev/v9/build/t9.sh`（自己的 `T9_DIR`，基準從頭跑） | (a)(b)(c) 都過，n=60；a＝9de5954a…（141570 bytes）、b＝fa9be767…（66453 bytes）；另外自己 `cmp` 三次都相同；兩份基準彼此不同（比對不是空的） |
| t9.sh 會不會擋 | 塞一條開著的假規則：只有 (c) 沒過、exit 1。改一個玩法數字：a、b、c 都沒過、exit 1 |
| `node test/engine.test.mjs` 整套 | 3078637 passed, 0 failed，66 節都 ok |
| 基準那一份的引擎測試整套 | 3078518 passed, 0 failed。差 119＝#66 的條數，所以 #1 到 #65 的條數一條沒少（沒有放寬、沒有跳過） |
| `node test/tutorial.test.mjs` | 509837 passed, 0 failed |
| chars／hit／crowd／shop 測試 | 38037／447／53564／3652 passed，都 0 failed |
| `diffplay.mjs --n 40`、`career.mjs --careers 5 --runs 6` | 輸出跟基準那一份相同（只差最後一行花了幾秒） |
| `tests/e2e-taps.mjs`（390x664，title＋night，包在共用鎖裡） | 15/15 PASS |

## 探針

### 引擎層（`probe-engine.cjs`，40 過、0 沒過）

同一個 node 行程裡載入基準與現在兩份 engine.js／content.js。

- 預設開新的一趟 30 組（新帳號、畫面的新帳號、第二趟、帶配件、v7 與 v8 全關）：run 沒有 `v9` 這個鍵，JSON 與鍵的集合跟基準逐字相同。
- 同樣 30 趟照策略打到第 12 位（324 場、2926 步）：每一步 run、對決、`view()` 的雜湊都跟基準一樣，全程沒有任何 v9 鍵。
- 骨架 content 下 `o.v9` 給 22 種值（all、off、清單、怪值）× 3 種開局：run 都跟基準逐字相同。
- 假規則：`run.v9` 的形狀對；跟 content 沒有共用任何一層物件；開局之後改 content 的數字、規則、總開關、把整塊刪掉，`run.v9` 與 `v9On`／`v9Num` 都不變；對決拿得到 duel 那一塊（沒有 tal），也是拷貝；對決進行中存檔來回一樣，讀回來接著打（resumed）快照還在。
- 序章那一趟有 `run.v9`、序章那一場沒有 `duel.v9`、打完接第 1 位就有；有劇本的那一場不寫；切磋那一場不寫、同一趟的主線場照樣帶。這三種場次 v7／v8／v9 三個鍵同進同出。
- 假規則開著的整趟 16 趟（139 場，主線 131 場都帶 `duel.v9`、序章場不帶）：把 v9 鍵拿掉之後每一步跟基準逐字相同（管線不改任何規則、不多取亂數）。
- 舊存檔 12 份（基準的引擎做的，沒有 `run.v9`；一半停在對決打到一半）：拿到現在的引擎上接著打到第 9 位（168 場），每場打完的 run 跟基準引擎接著打逐字相同，全程沒有 v9 鍵。content 是骨架或有假規則都一樣（不會半路補快照）。
- 清單解析 55 例都照預期，82 種怪輸入都不丟錯：
  - 空字串、`1`、`on`、`true`＝照 content；`0`、`off`、`none`、`false`＝全關；`all`、`ALL`＝全開。
  - `duel`、`DUEL`、` Duel `＝那一整塊（content 寫 false 的也開）；`duel.X`＝那一條（快照裡的名字照 content 的大小寫）。
  - 未知的名字、`plant`、`plant.on`、`on`（當塊名）、`rules`、`duel.rules`、`duel.ui`、`duel.may`（數字節）、`duel..x`、`duel.x.y`、`duel.`、`.x`、`__proto__`、`constructor`、`duel.constructor`、`tal.toString`＝丟掉；一條認得的都沒有＝全關。
  - `all,duel.x`＝只開 `duel.x`（清單裡的 all／off 當成不認得的名字丟掉）。
- content 沒有 `C.v9`、`C.v9` 是 null／數字／字串／陣列、`on` 是 `'true'` 或 1、少 `on`、塊是 null／陣列／字串、`rules` 是 null／陣列／字串，共 16 種：`v9Of`＝null、newRun 不寫、不丟錯。

### sim（`probe-sim.sh`，n=24，自己 `cmp`）

- 不帶、`--v9 off`、`--v9 all`、`--v9 duel,tal` 四份 JSON 跟基準那一份 sim 的 JSON 逐位元相同（137428 bytes，sha256 1f087795a0e1…）；文字報表也一樣（只差「花了幾秒」那一行）。
- `--v7 off --v8 off` 加 `--v9 off`／`--v9 all` 兩份跟基準的 `--v7 off --v8 off` 逐位元相同（65104 bytes，8acd5452ef7b…）。
- `--patch` 塞假規則：不帶＝`report.v9.rules` 是 `["duel.x"]`；`--v9 off`＝沒有 `v9`、report 的鍵與順序跟基準一樣；`--v9 all`＝三條都生效；`--v9 DUEL.off1,tal`＝不分大小寫、只寫塊名＝整塊。四份把 `patch`、`v9` 兩個鍵拿掉之後都跟基準逐字相同。
- 參數錯：`foo`、`plant`、`duel.raise`（content 沒有）、空字串、`,`、`duel,zz` 都 exit 2；總開關關著給 `all`／`duel` exit 2、給 `off` 不報錯。
- 探針自己的失誤：`probe-sim.log` 的總計是 28 過、3 沒過。那 3 條是文字報表的比對，探針把「花了幾秒」那一行也拿去比；去掉那一行重比是相同的。JSON 的比對沒有沒過的。

### check-content（`probe-check.mjs`，55 過、0 沒過）

- 該過的 6 種都過（出貨、骨架、有規則與數字、on false、plant 多別的鍵、那一塊有 `ui`）。
- 該擋的 44 種都擋到：不認得的頂層鍵、頂層多 `rules`／`ui`、少任何一個頂層鍵、`on` 不是布林、塊不是物件、沒有 `rules`、`rules` 不是物件、規則的值不是布林、規則名有「.」／空白／逗號／中文／數字開頭／空字串、只差大小寫的兩條、`plant` 不是物件、`plant.on` 不是布林、`ui` 不是物件、`C.v9` 不是物件。
- 主檢查真的有叫：壞形狀會出現在 `contentProblems` 的總表。
- 命令列：把整個 game-lab 拷到暫存資料夾、把 `C.v9` 改壞（多一個 `extra`、`plant.on` 寫成字串）→「content 自檢沒過（2）」、exit 1；改回來 exit 0。
- `C.v9` 整個拿掉＝不檢查（`C.v7`、`C.v8` 拿掉也是 0 條，同一個規矩）。

### 瀏覽器（`probe-browser.mjs`，390x664，包在共用鎖裡；116 過、0 沒過，紀錄 `probe-browser3.log`）

每一趟都是新帳號從首頁真的點進去：序章 → 序章那一場 → 掉落、木箱、挑王牌 → 來客畫面 → 第 1 位開打。

- A　出貨 content，`不帶`、`?v9=0`、`?v9=all` 三種網址：首頁、來客畫面、第 1 位開打，主控台 0 錯誤、本機檔案都載得到；run、兩場對決、localStorage 整份存檔都沒有 v9 鍵；三種網址在來客畫面的 run 與第 1 位那一場的對決 JSON 逐字相同。
- B　同一條路，但 game-lab 底下的檔案全部換成基準那一份（Playwright 攔下來從暫存資料夾回）：來客畫面的存檔 481 條鍵路徑、第 1 位開打的存檔 845 條鍵路徑，現在的程式沒有多、沒有少；run JSON 逐字相同；頂層鍵的順序一樣。
- C　content.js 尾巴多塞假規則（開機前就在）：
  - 不帶＝序章那一趟就有 `run.v9`；序章那一場對決沒有 v7／v8／v9；第 1 位那一場 `duel.v9` 只有 duel 那一塊；把 v9 鍵拿掉之後 run 跟沒有規則時逐字相同。
  - 開打之後在頁面上改 content（數字、規則、總開關）：`v9On`／`v9Num` 對 run 與對決都照快照。
  - 重新整理並把網址改成 `?v9=0`：`run.v9`、`duel.v9` 都還在，按「繼續」回到那一場、打完，0 錯誤。
  - `?v9=0`＝不拍快照，run 與對決跟出貨逐字相同；`?v9=Duel`＝只有 duel 那一整塊；`?v9=tal.K,zz`＝只有 `tal.k`、對決沒有 v9。
- D　基準那一份程式做的舊存檔（一份停在第 3 位開打前、一份停在第 1 位對決中），放進現在的程式（content 有假規則／出貨各試）：讀得進來、進到對決、自動打完一場（真的一手一手打），run、對決、存檔都沒有 v9，0 錯誤。
- E　試玩（`?try=1` 面板「直接開打」）：有假規則時那一趟有 `run.v9`、對決有 duel 那一塊（跟 `run.v8` 一樣走 createRun）；`?v9=0` 沒有。0 錯誤。
- 探針自己的失誤：前兩次各有 1 條、3 條沒過，都是「兩趟的 run 逐字相同」那一類。查出來是探針沒指定王牌，猜唱片那一步每次挑到的派別不一定一樣（`run.ace` hall 對 pearl），跟 v9 無關。指定 `hall` 之後 116 條全過。

### #66 抓不抓得到壞掉的引擎（`mutate.py`，在暫存資料夾的拷貝上，紀錄 `mutate.log`）

16 種故意改壞，`ENGINE_ONLY=66` 16 種都有斷言沒過（每種 1 到 23 條）：快照淺拷貝、有劇本的那場也寫、切磋照樣帶、序章那場也帶、newRun 一律寫、不看總開關、plant 進快照、all 只開 true 的、只寫塊名不算整塊、清單分大小寫、沒有快照時 `v9On` 回 true、`v9Num` 回不是數字的值、`duel.v9` 帶 tal、兩塊都沒開回空物件、`ui` 進快照、off 當成照 content。

### 合回主工作樹會不會撞（只讀主工作樹，拷到暫存資料夾試）

主工作樹現在有還沒提交的 A1／A1b（content.js、ui.js、check-content.mjs 等 15 個檔）。把主工作樹的 game-lab 拷一份、套上底座的 diff：7 個檔都套得上（只有位移，沒有衝突）；`node --check` 過；check-content 過；`t9.sh` 三組都過。主工作樹之後再改就要重看。

## 小事（不擋路）

1. `ui.js` 第 96 行 `v9r` 現在沒有人呼叫。筆記寫了是先放著給三條線用。
2. `test/engine.test.mjs` 第 23 行 `C0V8 = V9OFF(C0V9)`：#1 到 #65 從此跑在 v9 總開關關掉的拷貝上（比照 v8 的做法）。現在條數與結果都沒變；之後各線打開規則，舊段落不會測到 v9 開著的情況，要靠 #66 以後的新段落。主線知道就好。
3. 那一塊的 `ui` 鍵不進快照（`engine.js` 第 630 行）是底座自己定的，SPEC 1-3 的形狀沒有這一條。各線不要拿 `ui` 這個名字放數字。
4. 網址的清單裡不認得的名字直接丟掉，一條認得的都沒有＝全關。所以 `?v9=duel.rais` 打錯字會安靜地變成 v9 全關（v7、v8 也是這樣）。sim 會報錯。
5. `sim.mjs --v9 OFF`、`--v9 0` 會 exit 2（只收小寫的 off／all；`--v7`、`--v8` 一樣），網址兩種都收。`--v9` 放最後面沒給值會被當成沒帶（`--v7`、`--v8` 一樣）。
6. `sim.mjs` 第 148 行註解寫「off、all、沒給三種…t9.sh 三組都比」：t9.sh 沒有比「沒給」那一份（我比了，相同）。
7. `tests/e2e-lib.mjs` 的 `seedRun`（第 200 行）只有 v7 預設關，沒有 v9 的參數。對決線在 content 打開規則之後，用 `seedRun` 種的存檔都會帶 v9 快照；照舊規則寫的 e2e 要對決線在那裡補 `nro.v9`（比照第 192 到 200 行 v7 的做法）。
8. 有劇本的那一場不寫 `duel.v9`（照 v7／v8），但 SPEC D15 要把教學搬到新牌桌；`?v9=0` 管不到盆栽，README 那一行寫「照改版前的規則與畫面」。這兩件筆記都寫了，要主線與那兩條線定。
9. `v9Snap` 把那一塊 `rules`、`ui` 以外的鍵全部 JSON 拷貝：放函式會讓 newRun 丟錯（check-content 有擋）、`NaN`／`Infinity` 會變 null（筆記有寫）。

## 驗收的人自己留下的東西

- repo 裡只多這一份 `VERIFY-BASE.md`。`git status` 還是底座那 7 個檔加 `dev/v9/build/`。
- 跑 lint-copy 會重寫 `LINES-REVIEW.md`：前後 sha256 一樣。
- 示範 B1 的第一次指令寫錯變數，在檔案系統根目錄多了 `/t9race/` 與 `/race-good.log`（不在 repo、不在主工作樹），當場搬進暫存資料夾了。
- 8801 的伺服器是我開的（python 那一支 pid 30427），已經關掉；8790、8802 沒碰。

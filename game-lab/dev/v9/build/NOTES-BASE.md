# v9 底座施工筆記（NOTES-BASE）

工作樹 `/home/user/wt/duel`（分支 `claude/v9-duel`）；基準＝開工時的 HEAD `e5798c689`。
這一步不改玩法與畫面，只鋪 `C.v9` 的開關與快照管線。規則一條都還沒有（`rules` 是空的），所以 `run.v9` 現在一定不存在。

## 進度

- [x] 1 content.js：`C.v9` 骨架
- [x] 2 engine.js：`v9Parse`／`v9Of`／`v9Duel`／`v9On`／`v9Get`／`v9Num`、newRun 快照、fightSetup → startDuel、encStart 不帶、匯出、檔頭索引
- [x] 3 ui.js：`?v9=`、createRun 傳進 newRun、`v9r`
- [x] 4 sim.mjs：`--v9 off|all|清單`、說明文字
- [x] 5 t9.sh
- [x] 6 check-content：`v9Problems`
- [x] 7 engine.test：#66（v9 底座）＋舊段落改用 `V9OFF` 拷貝
- [x] 8 README
- [x] 9 交件前整套檢查（結果寫在最下面）

修正輪（獨立驗收 `VERIFY-BASE.md` 之後；細節在最下面「修正」一節）：

- [x] F1 t9.sh：每次跑用自己的輸出資料夾、基準整份好了才搬到位（擋路 B1）
- [x] F2 t8.sh：同一個毛病照樣修（小事 1）
- [x] F3 sim.mjs 註解、README 的 `?v9=0` 那一行（小事 7、9）
- [x] F4 筆記補寫（小事 3、4、5、6、8、10）
- [x] F5 同時跑的示範重做、交件前整套檢查重跑

（重啟後接著做：看這張表與 `git diff`，不要從頭重來。）

## 改了哪些檔

| 檔 | 做了什麼 |
|---|---|
| `content.js` | `C.v9`（放在 `C.v8Tag` 後面）＋註解 |
| `engine.js` | v9 那一段（放在 v7 純函式與 v8 那一段中間）：`V9_NS`、`V9_DUEL`、`v9Parse`、`v9Snap`、`v9Of`、`v9Duel`、`v9On`、`v9Get`、`v9Num`；`newRun` 寫 `run.v9`；`fightSetup` 給 `opts.v9`；`startDuel` 寫 `duel.v9`；`encStart` 傳 `v9: false`；匯出；檔頭索引 |
| `ui.js` | `V9Q`（讀 `?v9=`）、`createRun` 傳 `nro.v9`、`v9r(r, id)` |
| `sim.mjs` | `--v9`、`report.v9`、檔頭說明 |
| `tools/check-content.mjs` | `v9Problems(C, E)`（匯出；主檢查有叫） |
| `test/engine.test.mjs` | #66；檔頭 `C0V9`／`V9OFF`，`C0V8` 改成 `V9OFF(C0V9)` |
| `dev/v9/build/t9.sh` | T9（修正輪：每次跑的輸出放自己的資料夾、基準整份好了才搬到位） |
| `dev/v7/build/t8.sh` | 修正輪才動：跟 t9.sh 同一個改法（比的東西一個字沒動） |
| `README.md` | 除錯旗標那一節補 v9 三行、檢查那一節補 t9.sh（修正輪：`?v9=0` 那一行改寫、補打錯字與同時跑兩句） |

## 給各線

### content：`C.v9` 的形狀

```js
C.v9 = {
  on: true,                                   // 總開關：false＝網址與 sim 也開不了
  duel:  { rules: { raise: true, … }, may: {…}, honest: {…}, …, ui: {…} },   // 對決線
  tal:   { rules: { … }, …數字, ui: {…} },                                    // 天賦線
  plant: { on: false, … }                                                     // 盆栽線（畫面類）
};
```

- **規則類**（`duel`、`tal`）：`rules`＝`{規則名: 布林}`。同一塊其他的鍵＝那一塊的數字。
  規則名只准英數字、字母開頭、不能有「.」；同一塊裡不分大小寫不能重複（`check-content` 擋）。
- **`ui`**（可省）：那一塊的畫面字放 `C.v9.duel.ui`／`C.v9.tal.ui`。`ui` **不進快照**，畫面直接讀 content（比照 `C.v7.ui`／`C.v8.ui`）。
  這一條是底座自己定的（SPEC 1-3 的形狀沒有）。所以 **`ui` 這個名字不要拿來當數字節**：放在 `ui` 底下的數字進不了快照，`v9Num(x, 'duel.ui.…', 預設值)` 永遠回預設值，也不會有人報錯。
  新字要標 tag「新」並登記 `NEWTEXT.md`（SPEC 總則 3）；`lint-copy` 要掃哪幾個鍵、要不要加 `C.v9Tag`，由加字的那一線接。
- **畫面類**（`plant`）：不進快照、不進引擎、不進模擬。畫面直接看 `C.v9.plant.on`。底座只檢查 `on` 是布林，其他鍵盆栽線自己加。
- 頂層只准 `on`／`duel`／`tal`／`plant`（不准多、不准少）。要新的東西放進自己那一塊，不要開新的頂層鍵。
- 數字要能存成 JSON（快照是 `JSON.parse(JSON.stringify())` 的深拷貝，`rules`、`ui` 以外的鍵全部拷）：
  - `Infinity`／`NaN` 會變 `null`（`v9Num` 遇到 `null` 回預設值）；包在物件裡面的函式、`undefined` 會掉。
  - **直接放在那一塊頂層的函式**（例 `C.v9.duel.f = function…`）會讓 `v9Of` 丟錯，`newRun` 跟著丟錯、開不了新的一趟。`check-content` 的 `v9Problems` 有擋，交件前一定要跑。

### 快照

- 開新的一趟：`newRun(content, o)` → `v9Of(content, o)` → 有規則開著才寫 `run.v9`。**序章那一趟也寫**（照 v8；序章那一場本身沒有）。
- 形狀：`run.v9 = { duel?: { rules: {開著的: true}, …那一塊全部的數字 }, tal?: {…} }`。
  - 一塊裡一條都沒開＝沒有那一塊（連數字都不帶）；兩塊都沒有＝`null`＝不寫，`run` 一個欄位都不多。
  - **數字是整塊帶**（不像 v7 一條規則對一節）：那一塊只要有一條規則開著，整塊的數字都在快照裡。
  - `rules` 只列開著的，鍵序與大小寫照 content。
- 開一場對決：`fightSetup` → `startDuel` 寫 `duel.v9 = { duel: {…} }`（**形狀跟 `run.v9` 一樣**，只留 `V9_DUEL` 那幾塊，現在只有 `duel`）。
  序章那一場、有劇本的那一場（`opts.script`）、切磋（`encStart` 傳 `v9: false`）不寫。
  天賦之後要在對決裡讀自己的數字：把 `'tal'` 加進 engine 的 `V9_DUEL`（或走 `playerDef` 把效果算進 `pDef`，像配件那樣）。
- 之後一律讀快照，不回頭讀 `C.v9`：改 content 不影響進行中的那一趟；舊存檔（沒有 `run.v9`）＝每一條都是 false。
- 存檔：`run.v9` 跟著 `run` 一起存（`JSON`），讀檔整理（`fixWaveC` 等）不碰它。SAVE 版號、`RUN_V` 都沒升。

### engine API（都掛在 `DipLabEngine` 上）

| 呼叫 | 回什麼 |
|---|---|
| `v9On(x, 'duel.raise')` | `x`＝run 或 duel。那條規則在不在快照裡（布林）。沒有快照＝`false`。名字一定是「塊.規則」，大小寫照 content 的鍵 |
| `v9Num(x, 'duel.read.start', 0.3)` | 從快照照路徑取數字；沒有快照、少一段、不是有限的數字＝第三個參數 |
| `v9Get(x, 'duel.may.decoy', null)` | 同上，但什麼型別都回（表、陣列、布林）；回的是快照裡的物件本身，不要改它 |
| `v9Of(content, o)` | 這一趟的快照或 `null`。`o`＝newRun 的參數物件（讀 `o.v9`），或直接給字串／陣列／布林 |
| `v9Duel(V)` | 從 `run.v9` 切出帶進對決的那幾塊，或 `null` |
| `v9Parse(x)` | `undefined`（照 content）｜`false`（全關）｜`'all'`｜`[名字…]` |
| `V9_NS`、`V9_DUEL` | `['duel', 'tal']`、`['duel']` |

- 路徑用「.」接，第一段是塊名。數字鍵也寫成字串：`v9Num(duel, 'duel.honest.3', 0.62)`、`v9Num(duel, 'duel.may.decoy.6', 0)`。
  「位數起點 → 值」那種表（`may.decoy: {1: 1.0, 6: 0.5}`）整張拿：`v9Get(duel, 'duel.may.decoy')`，再自己照位數查（engine 現成的 `v7Step` 是給 `[[到第幾位, 值]…]` 用的，形狀不一樣）。
- 對決裡問「這一場」：`v9On(duel, 'duel.may')`。run 層問「這一趟」：`v9On(run, 'tal.fav')`。`tal` 的規則在 run 上、不在 duel 上。
- 引擎裡沒有規則登記表（沒有 `V9_RULES`／`V9_IMPL`）：有哪些規則照 content 那一塊 `rules` 的鍵。
  **各線請在 `check-content` 的 `v9Problems` 自己那一塊加規則名白名單與數字範圍**，免得 content 打錯字變成一條沒人讀的規則。
- `newRun` 裡 `const V9 = v9Of(content, o)` 現在在 v8 快照後面算。開局就要用到的（例：天賦「預支」開局多帶錢）可以把這一行往上搬，
  但 `if (V9) run.v9 = V9;` 留在原位（鍵的順序不變）。

### 清單名字（網址 `?v9=`、`sim.mjs --v9`、`newRun` 的 `o.v9`）

| 寫法 | 意思 |
|---|---|
| `0`／`off`／`none`／`false` | 全關（`run.v9` 不存在） |
| `all` | 每一塊每一條都開（**content 裡寫 `false` 的也開**） |
| `duel.raise,tal.fav` | 只開列出的（content 寫 `false` 的也開得了） |
| `duel`、`tal` | 那一整塊全開 |
| 沒帶／空字串／`1`／`on` | 照 content 各塊 `rules` 裡是 `true` 的 |

- 不分大小寫（`duel.nohalf`＝`duel.noHalf`）。
- 網址與 `newRun`：不認得的名字丟掉（一條認得的都沒有＝全關）。`sim.mjs --v9`：不認得的名字直接報錯 exit 2（規則要是 `--patch` 之後 content 那一塊 `rules` 裡有的鍵）。
  - **打錯字不會報錯**：`?v9=duel.rais` 會安靜地變成 v9 全關（`?v7=`、`?v8=` 也是這樣）。用網址驗某一條規則時，先在主控台看 `run.v9` 有沒有那一條。
  - `sim.mjs --v9` 只收小寫的 `off`／`all`：`--v9 OFF`、`--v9 0` 會 exit 2（網址兩種都收；`--v7`、`--v8` 一樣）。`--v9` 放在最後面沒給值＝當成沒帶＝照 content，不報錯（`--v7`、`--v8` 一樣）。
- `newRun` 的 `o.v9` 也收陣列與物件：`['duel.raise']`、`{ duel: true }`、`{ duel: { raise: true } }`。
- 還沒做完的規則：先不要放進 content 的 `rules`。放了寫 `false`，`?v9=all` 與 `--v9 all` 照樣會把它打開。

### 畫面（ui.js）

- `V9Q`＝網址的 `?v9=`（沒帶＝`null`）。只在 `createRun` 開新的一趟時傳進 `newRun`；進行中的那一趟照它自己的快照。
- `v9r(r, 'duel.raise')`＝這一趟有沒有開這一條（照快照）。序章那一場進行中（`run.prologue === 'pending'`）照 `v7r`／`v8r` 回 `false`。
  對決畫面裡問「這一場」直接用 `E.v9On(duel, id)`。
- **對決線注意**：SPEC D15 要把教學那一場搬到新牌桌，但那一場有劇本，`startDuel` 不寫 `duel.v9`、`v9r` 在序章進行中回 `false`。
  要嘛畫面對教學那一場另外判斷（不靠快照），要嘛改 `startDuel` 對有劇本的那一場另外帶；這是對決線的決定，底座照 v7／v8 現在的規矩沒動。
- **盆栽線注意**：`?v9=0` 現在只管規則類。盆栽不進快照，`?v9=0` 要不要連盆栽一起關（SPEC 第 6 節「舊畫面留 `?v9=0`」）由盆栽線與主線定；
  要一起關的話畫面可以看 `C.v9.on && C.v9.plant.on` 再加 `V9Q` 是不是全關。

### 模擬（sim.mjs）

- `--v9 off|all|duel.raise,tal`，`--patch` 之後套。有規則生效時 `report.v9 = { arg, rules: ['duel.raise'…], cfg: 快照 }`，結尾多印一行；一條都沒生效＝JSON 不多任何欄位。
- sim 每一趟都先打序章那一場。v9 不用像 v7 那樣另外給 `v7Prologue`：序章那一趟本來就寫 `run.v9`，序章那一場本身照現在的規則。
- **天賦線注意**（AUX-impl 4.6 第 2 條「開著但板子是空的，要跟沒有樂歷的一趟逐位元相同」）：`tal` 的規則一開，`run.v9.tal` 與 `report.v9` 就在，
  所以這一條黃金要比的是「拿掉 `run.v9`／`report.v9` 之後一樣」（#66 的 `noV9` 就是這樣比），或是拿 `--v9 duel`（只開對決那一塊）那一份當對照。
- `career.mjs`、`diffplay.mjs` 沒有 `--v9`（它們本來也沒有 `--v7`／`--v8`）；它們的 `newRun` 沒給 `o.v9`＝照 content。對決線打開規則之後，這兩支的數字會跟著變。

### T9（`bash game-lab/dev/v9/build/t9.sh`）

- 基準 `e5798c689` 的 game-lab（`git archive` 解到暫存資料夾），用基準自己的 `sim.mjs` 跑；現在的工作區跑同一行多加 `--v9 off`；`cmp`。
  - (a) 預設（v7、v8 照 content 開著）對基準的預設
  - (b) `--v7 off --v8 off --v9 off` 對基準的 `--v7 off --v8 off`
  - (c) **暫時**：`--v9 all` 對基準的預設（現在一條規則都沒有）
- `T9_N`（預設 60）、`T9_DIR`（暫存放哪）、`T9_REF`、`T9_SEQ=1`（一次跑一支）。n=60 兩份基準的 sha256 釘在腳本裡。幾支 sim 預設一起跑，約 2 到 3 分鐘。
- **幾條線可以同時跑，不用各帶各的 `T9_DIR`**（修正輪改的；`t8.sh` 同一個改法，變數是 `T8_DIR`）：
  - 基準（`$T9_DIR/base-<commit 前 12 碼>/`）共用、只做一次。先在自己的資料夾解好、跑好，整份好了才搬到位，別人不會讀到做到一半的。
  - 每一次跑的輸出放自己的資料夾 `$T9_DIR/t9-out.XXXXXX/`。全過就收掉；**沒過或中途出錯會留著，最後一行印出路徑**（要看差在哪就看那裡，看完可以刪）。留超過一天的，下次有人跑的時候順手清掉。
  - 修正前的腳本留下來的 `$T9_DIR/out/` 不會再用到，可以刪。
- **哪一條線先在 `C.v9` 加了規則，(c) 就一定不過**：把腳本裡標「暫時」的那兩行（`JOBS` 的 `now-c`、最下面的 `check c`）拿掉（或改成自己要比的）。(a)、(b) 永遠留著。
- 「不帶 `--v9`」那一份 T9 不比（規則打開之後它本來就該跟基準不一樣）。現在一條規則都沒有，它跟基準也是逐位元相同（驗收自己比過）。
- 之後有人動了 v9 以外的內容（卡池、客人、老闆送的牌、教學課表）：`--v9 off` 也會跟基準不一樣，那是內容改動。照 `t8.sh` 的做法（`--t8base` 把那幾塊換回基準）處理，不要改比法。

### 測試（test/engine.test.mjs）

- 檔頭：`C0V9`＝出貨 content；`V9OFF(c)`＝v9 總開關關掉的拷貝；`C0V8 = V9OFF(C0V9)`。
  所以 **#1 到 #65 全部跑在 v9 關掉的拷貝上**：各線在 `C.v9` 打開規則，舊段落的黃金與斷言不用改。v9 的新測試從 #66 起用 `C0V9`。
  反過來說，**舊段落從此測不到 v9 開著的情況**：規則開著時的行為（包含「開著的時候舊的東西沒壞」）要靠各線自己在 #66 之後加的新段落。
- #66（底座，119 條）用一份塞了假規則的 content（`duel.rules.x／Yy`、`tal.rules.fav／kit`＋假數字）驗管線。
  裡面寫「出貨」的那幾條是照 content 現況算的（有沒有規則都對）。
  「假規則全開的整趟只多 `run.v9`／`duel.v9`」那一條：假規則沒有人讀所以成立，各線加了真規則不影響它（它用的是假 content，不是出貨的規則）。
- `test/tutorial.test.mjs`、`test/shop.test.mjs`、e2e 用的是出貨 content：規則打開之後要跟著行為改的是這幾支。
- **對決線注意**：`tests/e2e-lib.mjs` 的 `seedRun`（第 190 到 200 行）直接叫 `E.newRun`、不經過畫面的 `createRun`，網址的 `?v9=0` 管不到它。它現在只有 v7 預設關，沒有 v9 的參數。
  在 content 打開規則之後，用 `seedRun` 種的存檔都會帶 v9 快照，照舊規則寫的 e2e 會跟著變。要在那裡補 `nro.v9`（比照它對 v7 的做法：預設種舊規則的一趟，要測 v9 的那幾支明說）。
  底座沒有先補：主工作樹的 `e2e-lib.mjs` 正在改（A1／A1b 還沒提交），這裡動了合回時會撞；預設值要關還是照 content，也該由對決線定。

## 底座自己定的（主線可以改）

1. **序章那一趟照 v8 寫快照**（不是照 v7 的「序章那一趟不寫、要另外給 `v7Prologue`」）。理由：SPEC D11「新帳號第一趟的第 1 位第 2 手示範偷換」需要新帳號第一趟就有 v9；v8 已經是這樣。
2. **數字整塊帶**、**`ui` 不進快照**（上面寫了）。
3. **規則名由 content 決定**，引擎沒有登記表。任務指定測試要用「塞假規則的 content」驗管線，有登記表就驗不了；代價是打錯字不會被引擎擋，所以請各線在 `v9Problems` 加白名單。
4. **`duel.v9` 的形狀跟 `run.v9` 一樣**（`{ duel: {…} }`，不是把那一塊直接攤平）。這樣 `v9On(run, id)` 與 `v9On(duel, id)` 同一種問法。
5. **ui.js 多一個 `v9r`**（現在沒有人呼叫）。三條線都會要，先放一份免得合回時撞名。
6. **engine.test 舊段落改用 `V9OFF` 拷貝**（改了檔頭一行 `C0V8` 的定義）。現在開著關著都一樣（119 條以外的數字沒變）。

## 交件前檢查

2026-12-13，全部在最後一次改程式之後跑的。紀錄檔在 `/tmp/claude-0/s/913273823859/scratchpad/v9/base/logs/`。

| 檢查 | 結果 |
|---|---|
| `node --check`：content.js、engine.js、ui.js、sim.mjs、tools/check-content.mjs、test/engine.test.mjs；`bash -n t9.sh` | 7 支都過 |
| `node tools/check-content.mjs` | 過（卡 5045 張），exit 0 |
| `node tools/lint-copy.mjs` | 過（句子 2834：原句 45、店主 71、新 2718），exit 0；`LINES-REVIEW.md` 沒有變 |
| `bash dev/v7/build/t8.sh` | T8 過（n=60，基準 6ea4269af1f4，sha256 53bc66ec…） |
| `bash dev/v9/build/t9.sh` | (a)(b)(c) 三組都逐位元相同（n=60，基準 e5798c6899d0；a＝9de5954a…、b＝fa9be767…） |
| t9.sh 會不會擋：`T9_REF=6ea4269af1f4 T9_N=6` 換一份不一樣的基準 | (a)(b) 都報「沒過」並印出差在哪，exit 1（確認腳本不是永遠過） |
| `node test/engine.test.mjs`（整套） | 3078637 passed, 0 failed（約 3 分鐘）；其中 #66 是 119 條 |
| `node test/tutorial.test.mjs` | 509837 passed, 0 failed |
| `tests/e2e-taps.mjs`（`LAB_SIZES=390x664 LAB_SCREENS=title,night`，包在共用鎖裡） | 15/15 PASS |
| 小探針（390x664，包在共用鎖裡；腳本在暫存資料夾，不進 repo） | 37 過、0 沒過：`?v9=0`／`?v9=all`／沒帶三種網址首頁都進得去、主控台 0 錯誤、真的打序章到挑完王牌、`run.v9` 不存在；塞假規則時 `?v9=all`／`?v9=duel.X`／沒帶的 `run.v9` 都對；存檔之後用 `?v9=0` 重開，`run.v9` 還在 |
| `sim.mjs --v9` 的參數 | 不認得的名字（`foo`、`plant`、空的）exit 2；`--patch v9.on=false --v9 all` exit 2；`--v9 duel,tal` 的 JSON 與沒帶旗標那一份相同；JSON 沒有 `v9` 欄位 |
| #66 抓不抓得到壞掉的引擎（在暫存資料夾的拷貝上故意改壞 14 處） | 14／14 都有斷言沒過 |

沒有做 git 寫入；`index.html` 的 `?v=`、`PROJECT_MEMORY.md` 沒動；repo 裡沒有留暫存檔（`git status` 只有上面那張表的 7 個檔與 `dev/v9/build/`）。8801 那一支伺服器收工時關掉了。

## 修正

2026-12-13，獨立驗收（`VERIFY-BASE.md`）之後的修正輪。擋路的一條、不擋路的十二條，逐條寫。
這一輪動到的檔：`dev/v9/build/t9.sh`、`dev/v7/build/t8.sh`、`sim.mjs`（只有一行註解）、`README.md`、這一份筆記。
引擎、content、ui、check-content、測試檔一個字都沒動，所以驗收對那幾塊的結論照舊。
示範用的腳本與紀錄在 `/tmp/claude-0/s/913273823859/scratchpad/v9/base/fix/`（不進 repo）。

### 擋路 B1：`t9.sh` 的輸出資料夾全機共用（修了）

毛病：輸出寫死在 `$T9_DIR/out/{a-off,b-off,c-all}-n60.json`，`T9_DIR` 預設是全機共用的 `/tmp/dip-v9-t9`。兩個工作樹同時跑，會拿別人的 JSON 來比。

怎麼修：

1. **每一次跑一個自己的輸出資料夾**：`OUT="$(mktemp -d "$DIR/t9-out.XXXXXX")"`。全過＝收掉；沒過或中途出錯＝留著，結束時印「這一次的輸出留在 …」（`trap … EXIT`）。
   同一個工作樹自己跑兩次也不會撞（所以沒有選「一個工作樹一個資料夾」那個改法）。
2. **基準的 JSON 先寫進自己的資料夾，整份寫完才 `mv` 進共用的基準資料夾**（rename，同一個檔案系統，別人不會讀到寫到一半的）。
3. **基準的 game-lab 也一樣**：`git archive` 先解到自己的資料夾，整份解完才 `mv -T` 到位。驗收沒有列這一條，是同一類的毛病一起收：
   原本直接解進共用資料夾，兩邊第一次同時跑的時候，一邊可能在另一邊還沒解完就拿那一份的 `sim.mjs` 去跑。別人先搬好了就用那一份（同一個 commit，內容一樣）。
4. 留下來超過一天的 `t9-out.*`（之前沒過留下的、被中斷的）開跑時順手清掉。只清這個名字開頭的資料夾，別的不碰。
5. 比的東西（哪兩份、哪幾個旗標、`cmp`、釘住的 sha256）一個字沒動。檔頭補了一段說明；最下面那行註解原本提到的 `rm` 已經沒有了，一起改掉。

驗證（都帶自己的 `T9_DIR`，沒有寫到 `/tmp/dip-v9-t9`）：

| 做什麼 | 結果 |
|---|---|
| 修之前（舊的 `t9.sh`）：好的一份與改壞的一份（content `heal: 3` 改 2）同時開跑、同一個全新的 `T9_DIR`、n=12 | 撞了：好的那一份 (c) 被判沒過、exit 1；壞的那一份 (b) 被判過（`logs/race-before/`） |
| 修之後：好的兩份（同一個工作樹跑兩次）＋壞的一份，三份同時開跑、同一個全新的 `T9_DIR`、n=12 | 好的兩份 (a)(b)(c) 都過、exit 0；壞的那一份三組都沒過、exit 1，差在 `"heal": 2`，輸出留在它自己的 `t9-out.*`。基準資料夾只有一份、沒有疊出第二層（`logs/race-after/`） |
| 照驗收 `race-demo.sh` 同一個排法重做（n=60、基準已經有、壞的那一份 `T9_SEQ=1` 先跑、10 秒後好的那一份跟上、同一個 `T9_DIR`） | 壞的三組都沒過、exit 1；好的三組都過、exit 0（`logs/race-v60-*.log`）。修之前同一個排法是壞的 (a) 過、好的 (b) 沒過 |
| 找不到基準的 commit | exit 2，沒有留下輸出資料夾 |
| 資料夾裡放一個兩天前的 `t9-out.stale`、一個今天的 `t9-out.fresh`、一個兩天前但名字不對的 `other.stale` | 只清掉 `t9-out.stale` |
| 基準資料夾裡有以前解到一半的（沒有 `sim.mjs`） | exit 2，印「放不進…刪掉重跑」，沒有動那個資料夾，沒有留下輸出資料夾 |
| 基準的 `sim.mjs` 壞掉（寫不出 JSON） | exit 2，印出要看哪個 `.txt`，輸出留著並印路徑 |
| `T9_SEQ=1`、n=6、全新的資料夾 | 三組都過、exit 0，輸出資料夾收掉了 |
| 全新的資料夾、n=60（基準當場做） | 三組都過；兩份基準的 sha256 跟釘住的一樣（a＝9de5954a…、b＝fa9be767…） |

沒有測到的：`mv -T` 是 GNU 的寫法，這台（Linux）與 Git Bash 都有。腳本本來就要 `sha256sum` 與 bash 4，環境的要求沒有變寬也沒有變窄。

### 不擋路的小事

1. **`t8.sh` 同一個共用輸出資料夾（修了）**。跟 `t9.sh` 同一個改法：`t8-out.XXXXXX`、基準 JSON 與 `t8base.json` 先寫自己的資料夾再搬、基準的 game-lab 整份解完才搬到位。比的東西一個字沒動。
   - 動它的理由：T8 也是每一條線交件前必跑的尺，三條線同時做一樣會撞；主工作樹那一份 `t8.sh` 沒有人在改（只讀地看過 `git status`），合回不會撞。
   - 修之後：好的兩份＋壞的一份同時跑（n=12、全新的資料夾），好的兩份過、exit 0，壞的沒過、exit 1、輸出留著。全新的資料夾 n=60：過，sha256 53bc66ec…（跟釘住的一樣）。
   - 老實講：舊的 `t8.sh` 用同一個排法（兩份同時開跑）這一次**沒有撞出來**（好的過、壞的沒過）。T8 只跑一支 sim、寫完馬上比，會撞的時間只有幾毫秒，不像 T9 是幾支一起跑完才比。毛病是同一個（同一個檔名），只是比較難碰到。
   - `t8.sh` 第 39 行「找不到基準就 `git fetch`」是原本就有的，沒動。這一輪跑的時候基準都在，沒有走到那一行。
2. **`ui.js` 的 `v9r` 沒有人呼叫（沒動）**。三條線都會用到，先放著。
3. **`engine.test.mjs` 的 #1 到 #65 跑在 v9 關掉的拷貝上（沒動，補了筆記）**。「給各線」的「測試」那一節加了一句：舊段落從此測不到 v9 開著的情況，要靠新段落。
4. **那一塊的 `ui` 不進快照（沒動，補了筆記）**。「給各線」的「content」那一節寫明不要拿 `ui` 當數字節的名字。實際試過：放在 `ui` 底下的數字 `v9Num` 永遠回預設值。
5. **網址清單打錯字會安靜地變成全關（沒動，補了筆記與 README）**。規格寫比照 v8，v7、v8 也是這樣；只改 v9 會變成三套不一樣。
6. **`sim.mjs --v9` 只收小寫、放最後沒給值＝沒帶（沒動，補了筆記與 README）**。跟 `--v7`、`--v8` 同一個解析，理由同上一條。
7. **`sim.mjs` 第 148 行註解寫錯（修了）**。改成「t9.sh 比的是 off 兩組與 all 一組；『沒給』那一份它不比」。只動註解。沒有在 `t9.sh` 多加一組：規格只要 (a)(b) 與暫時的 (c)。
8. **`tests/e2e-lib.mjs` 的 `seedRun` 沒有 v9 的參數（沒動，補了筆記）**。主工作樹的 `e2e-lib.mjs` 正在改，這裡動了合回會撞；預設值該關還是照 content 也是對決線的決定。「給各線」的「測試」那一節寫了要補在哪。
9. **留給主線與兩條線定的（沒動程式，README 改了一行）**。README 原本寫 `?v9=0`「照改版前的規則與畫面」，但它管不到盆栽：改成「規則類全關」，並寫明盆栽看 `C.v9.plant.on`。
   有劇本的那一場不寫 `duel.v9`、天賦要進對決得把 `'tal'` 加進 `V9_DUEL`，這兩件照舊留給對決線、天賦線與主線（「給各線」已經有）。
10. **`v9Snap` 的 JSON 拷貝（沒動程式，筆記改對了）**。原本筆記寫「函式會掉」不夠準：包在物件裡的函式會掉，直接放在那一塊頂層的函式會讓 `newRun` 丟錯（實際試過）。「給各線」的「content」那一節照實改寫。
    沒有改引擎的理由：`check-content` 已經擋住；動引擎就要整套重驗，換來的只是把「大聲出錯」改成「安靜丟掉」，不值得。
11. **T9 的基準是 `e5798c689`（沒動）**。主工作樹之後再改，要重看套不套得上。這一輪多了一個檔（`t8.sh`），主工作樹那一份目前沒有改動。
12. **驗收自己留下的東西（沒有要做的）**。看過檔案系統根目錄，沒有 `/t9race`、`/race-good.log`。

### 修正之後重跑的檢查

紀錄檔在 `/tmp/claude-0/s/913273823859/scratchpad/v9/base/logs/`，檔名都是 `fix-` 開頭。

| 檢查 | 結果 |
|---|---|
| `node --check` 6 支（content.js、engine.js、ui.js、sim.mjs、tools/check-content.mjs、test/engine.test.mjs）＋`bash -n` 2 支（t9.sh、t8.sh） | 8 支都過 |
| `node tools/check-content.mjs` | 過（卡 5045 張），exit 0 |
| `node tools/lint-copy.mjs` | 過（句子 2834：原句 45、店主 71、新 2718），exit 0；`LINES-REVIEW.md` 的 sha256 前後一樣 |
| `bash dev/v7/build/t8.sh`（全新的資料夾，基準當場做；改完最後一個字之後又跑一次） | 兩次都過，n=60，基準 6ea4269af1f4，sha256 53bc66ec… |
| `bash dev/v9/build/t9.sh`（全新的資料夾，基準當場做；改完最後一個字之後又跑一次） | 兩次 (a)(b)(c) 都逐位元相同，n=60，基準 e5798c6899d0 |
| `node test/engine.test.mjs`（整套） | 3078637 passed, 0 failed（跟修正前同一個數字） |
| `node test/tutorial.test.mjs` | 509837 passed, 0 failed |
| `tests/e2e-taps.mjs`（`LAB_SIZES=390x664 LAB_SCREENS=title,night`，包在共用鎖裡） | 15/15 PASS |
| 小探針（`?v9=0`、`?v9=all`、沒帶各開一次首頁；390x664，包在共用鎖裡） | 37 過、0 沒過，主控台 0 錯誤 |

順序說明：引擎測試、tutorial 測試、check-content、lint-copy、e2e、探針是在 `sim.mjs`、`README.md`、兩支腳本的程式都改完之後跑的。
之後只再改了 `t9.sh` 最下面一行註解，那之後重跑的是 `bash -n`、`node --check`、T8、T9。

沒有做 git 寫入；`index.html` 的 `?v=`、`PROJECT_MEMORY.md` 沒動；主工作樹沒有寫任何東西（只讀地看過 `git status`，帶 `GIT_OPTIONAL_LOCKS=0`）。
repo 裡沒有留暫存檔（`git status` 是 8 個改過的檔與 `dev/v9/build/`）。8801 那一支伺服器收工時關掉了（只關自己開的那個 pid）。

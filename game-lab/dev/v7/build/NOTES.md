# game-lab v7 施工筆記（build/NOTES.md）

規格 `dev/v7/SPEC.md`（r2）。每一棒在這裡追加自己的段落：做了什麼、裁定、量到的數字、給下一棒的接口。
不要重寫別人的段落；數字的調整另記 `build/TUNING.md`（S1 起）。

---

## S0 骨架＋量具（2026-12-06）

這一棒不改任何玩法：`C.v7` 的十一條子開關全部關著，總開關開著。開著總開關、一條都沒開＝`v7Of` 回 `null`＝沒有快照＝舊規則。

進度（容器重啟後從這裡接）：

- [x] 基準 JSON（S0-1）
- [x] `C.v7`＋check-content `v7Problems`（S0-2）
- [x] engine `v7Of`／快照／色背純函式／四支新策略骨架（S0-3、S0-6）
- [x] sim `--v7`、`v7h` 手型統計、`--returning prev`（S0-5）
- [x] `t8.sh`（n=60 過）
- [x] ui.js `?v7` 兩行（S0-4）
- [x] `test/engine.test.mjs` 的 V7OFF 拷貝與 #43（S0-10）
- [x] `rulers.mjs`（S0-9）
- [x] 必跑驗證全過（S0-11）

### S0-1 基準（之後 T8 都跟它比）

- 基準 commit：`origin/main`＝`6ea4269af1f4ada9528ed22e7f36da972a1145c6`（v7 分支的起點；分支上在它之後只有兩筆文件提交）。
- 指令（`$B`＝暫存資料夾，不放 repo；這一棒用 `/tmp/claude-0/s/913273823859/scratchpad/v7/build`）：

```
mkdir -p $B/base $B/out
git archive origin/main game-lab | tar -x -C $B/base
node $B/base/game-lab/sim.mjs --n 60  --mode runs --flows smart --policies thoughtful,novice --json $B/out/base-n60.json  > $B/out/base-n60.txt
node $B/base/game-lab/sim.mjs --n 200 --mode runs --flows smart --policies thoughtful,novice --json $B/out/base-n200.json > $B/out/base-n200.txt
```

- 檔名與指紋（sim 的 JSON 沒有時間戳，同一份程式重跑逐位元相同；已重跑驗過）：

| 檔 | 秒 | sha256 |
|---|---|---|
| `base-n60.json` | 7.3 | `53bc66ecedd098f459e6c00e9f4175804baf7a9395e139b1dbab0cdd4730a52c` |
| `base-n200.json` | 19.3 | `04ce7244318eb56a9fb9ffbe43708075b5582d3485a0ee4c8efcf2cb86520fcf` |

- 暫存資料夾被清掉時：`bash game-lab/dev/v7/build/t8.sh`（n=60）或 `T8_N=200 bash …/t8.sh` 會照上面的指令重跑基準，並比對釘在腳本裡的 sha256。
- 基準數字（smart 流程、新帳號、每格 n 趟、最多打到第 300 位）：

| n | 策略 | 深度中位 | 平均 | 到第 5／10／20／50／100 位 | 第 1–3 位死亡 | 平均手數 | 比聲望條結束 | 每場勝率 |
|---|---|---|---|---|---|---|---|---|
| 200 | 會讀的 thoughtful | 33 | 33.9 | 98.5／93.5／75.0／20.0／0.0 | 1.0% | 3.25 | 3.8% | 90.7% |
| 200 | 新手 novice | 5 | 7.8 | 76.5／29.5／4.5／0.0／0.0 | 14.0% | 3.64 | 5.3% | 74.4% |

（n=60 的同一張表用 `node game-lab/dev/v7/build/rulers.mjs --base $B/out/base-n60.json` 印。sim 自己的門檻 n=60 是 12/15、n=200 是 15/16，沒過的都是樣本數不夠的那幾條，跟 v7 無關。）

### S0-2 `C.v7`（content.js 最後一節之前）與形狀檢查

`C.v7 = { on, rules, backs, held, decks, flip, arc, rest, wearBack, lineupFrom, major, counter, carry, relics }`。每個鍵誰讀、怎麼退回寫在 content.js 那一節的註解；這裡只列對照。

| 規則（`rules.<鍵>`） | 帶進快照的數字節 | 起點值 | 來源 |
|---|---|---|---|
| a1 色背 | `backs` | `{max: 3}` | SPEC §2 A1（暗手上限 3） |
| a2 手上有才出得了 | `held` | `{fb: 'honest'}` | SPEC §2 A2；fb 見裁定 3 |
| a3 客人牌偏科 | `decks` | `star [[5,4,5],[15,5,5],[0,5,6]]`、`off 3`、`shapes`（六位一般＋兩位菁英）、`boss [2,2,2]`、`floor false`、`lootKeep true` | SPEC §2 A3；形狀見裁定 4、5 |
| a4 翻面 | `flip` | `lv1 true`、`give`（出貨六張）、`hit 2`、`lvHit [0,1,2]`、`readCaught true`、`readHit 0` | SPEC §2 A4 |
| b1 一場三下 | `arc` | `hp.normal [[5,12],[15,16],[25,19],[0,20]]`、`hp.boss [[5,14],[10,15],[15,17],[20,19],[0,20]]`、`atk {cap 3, capTo 15, every 10}`、`heal {normal 1, elite 3, boss 2}` | SPEC §2 B1；REVIEW-theory §4.2（品味 3→4→5、藏家各 +1）；heal 見裁定 6 |
| b2 放過休息 | `rest`、`wearBack` | `{n: 2}`、`3` | SPEC §2 B2 |
| b3 上場五張從第 6 位 | `lineupFrom` | `6` | SPEC §2 B3 |
| c1 主修色 | `major` | `{max: 1}` | SPEC §2 C1 |
| c2 櫃檯三件 | `counter` | `{n: 3, pool: 'all', skip: []}` | SPEC §2 C2 |
| c3 開局帶一件 | `carry` | `1` | SPEC §2 C3 |
| c4 配件數字 | `relics` | `fx`＝規格那張表（十件；見 content.js） | SPEC §2 C4 |

- 分段表的寫法：`[到第幾位, 值…]`，位數嚴格遞增，最後一段的位數寫 `0`＝之後。
- `tools/check-content.mjs` 新增 `v7Problems(C, E)`（已接進 `contentProblems`）：鍵白名單（不准多、不准少）、布林、範圍、分段表、`shapes` 加起來＝那位的牌組張數而且同一輪至少三種形狀、`flip.give` 的鍵＝`C.assist.list` 六張、`relics.fx` 的配件存在＋效果鍵白名單 `V7_FX`、`lineupFrom` 是某一輪的第一位、engine `v7Of` 照開關。**S1 加新的數字鍵時要一起改這個函式**（白名單會擋）。
- 這一棒沒有任何玩家看得到的新字（`C.v7` 裡沒有字串句子）；之後的新字照 SPEC §4 走 `tools/lint-copy.mjs`。

### S0-3 engine：開關與快照

新增在 `eStarOf` 後面的一節（`engine.js` 搜「v7「讓對決更好玩」」），全部從 API 匯出：

| 名字 | 做什麼 |
|---|---|
| `V7_RULES` | 十一條規則的代號（順序＝快照裡的順序） |
| `V7_SEC` | 每條規則帶哪幾節數字（`b2 → ['rest','wearBack']`…） |
| `V7_DUEL` | 對決層讀的那幾條：`a1 a2 a4 b2`（S1 發現別條也要在對決裡讀，就加進這張表） |
| `V7_IMPL` | **已經接上引擎的規則**。這一棒是空的。S1 每做完一條就把代號加進來；沒加進來的規則 content 不准打開（check-content 會擋、測試 #43 也驗），sim 的 `report.v7.impl` 與 `rulers.mjs` 的「待 S1」都看這張表 |
| `v7Parse(x)` | `undefined`（照 content）／`false`（全關）／`'all'`／`[規則…]`。`'0'`、`'off'`、`false`、`0`＝全關；`''`、`'1'`、`true`、沒給＝照 content；`'a1,a2'`、陣列、`{a1:true}`＝清單（不認得的丟掉、照 `V7_RULES` 排序） |
| `v7Of(content, o)` | **唯一讀 `content.v7` 的地方**。回 `null`（舊規則）或快照 `{ rules: {a2:true…}, <開著那幾條的數字節，深拷貝> }`。`content.v7.on !== true`＝`null`（總開關，`o.v7` 也開不了）；一條都沒開＝`null` |
| `v7Duel(V)` | 從快照切出對決層那幾條（沒有任何一條＝`null`） |
| `v7On(x, id)` | `x`＝run 或 duel；那條規則在不在快照裡 |
| `backOf(card)` | 色背：王牌＝它那一軸；牌上有 `back` 照寫的；否則最高軸，並列用 `hash01('back#'+id)` |
| `v7Backs(hand)` | `[{a, ace}]`，照 經典→冷門→硬蕊 排（不照手牌位置） |
| `v7Colors(backs)` | 他出得了的顏色 `S` |
| `v7Safe(S)` | 不會被剋的顏色（一色＝兩種、兩色＝一種、三色＝沒有） |

快照寫在哪：

- `newRun(content, o)`：`run.v7 = v7Of(content, o)`（有才寫）。**序章那一趟不寫**（`prologue` 為真；照規格「序章那趟不寫快照」）。`o.v7`＝`v7Parse` 吃的值（畫面傳網址的字串、sim 傳 `--v7`）。`o.v7Prologue === true`＝只給 sim 用，見裁定 1。
- `fightSetup(run, content, o)`：`opts.v7 = v7Duel(run.v7)`（有才給）。序章那場（`o.prologue`）不給；`o.v7 === false` 不給（`encStart` 切磋固定傳 `v7:false`）。
- `startDuel(pDef, eDef, opts)`：`st.v7 = v7Duel(opts.v7)`（有才寫；有劇本的那場不寫）。直接叫 `startDuel` 的地方（測試、試玩面板）可以傳 `{ v7: E.v7Of(C, 'a1,a2') }`。
- 沒有快照＝舊規則：`run`、`duel`、`view()` 一個欄位都不多。讀檔不用遷移（舊存檔沒有 `run.v7`＝那一趟照舊規則打完）。
- `view()` 這一棒沒動：`eBacks` 是 A1（S1a）的事，`v7Backs(st.e.hand)` 已經備好。

### S0-4 畫面入口（ui.js 只多兩行）

- `var V7Q = QS.v7 != null ? QS.v7 : null;`（網址 `?v7=0` 全關、`?v7=a1,a2` 只開列出的、`?v7=all` 全開；解析在 engine `v7Parse`）。
- `createRun` 裡 `if (V7Q != null) nro.v7 = V7Q;`。沒帶參數＝不加這欄＝照 `C.v7`。序章那一趟引擎自己不寫快照。
- 沒動的地方（給 S2 留意）：試玩面板的對決實驗室 `ui.js` 的 `E.newRun(C, { seedKey: 'duel-lab', … prologue: false })` 與它後面的 `E.startDuel(pDef, eDef, opts)`——`C.v7` 有規則開著之後，這個 run 會有 `run.v7`，但它自己組 `opts`，不會帶 `opts.v7`，所以那個面板的對決仍是舊規則，要 v7 就得自己加。

### S0-5 sim.mjs

- `--v7 off|all|<清單>`：沒給＝照 content。`off`＝`newRun` 收到 `v7:false`；JSON 跟沒有 v7 之前逐位元相同（T8）。有規則生效時 `report.v7 = { arg, rules, impl, cfg }`（`impl`＝生效的規則裡引擎已經接上的，照 engine `V7_IMPL`）、每格多 `v7h`、`report.v7stats = { bands, probes, t7 }`。
- `--v7stats`：舊規則下也記 `v7h`（量「現況」的手型）。
- `--v7t7 <策略>`：T7 用哪支策略（預設 `v7reader`）。
- `--returning prev[:k]`（C3 對照）：每一趟先照新帳號打一趟（同策略、同趟號、不記），再開第二趟（`runNo 2`、不打序章），從上一趟結束時身上的配件用 `relicPref` 挑 k 件帶。k 沒給＝c3 開著照 `C.v7.carry`、否則 3（現行畫面是帶最多三件）。`report.returning = {prev: k}`。舊的 `--returning a,b,c` 照舊。
- `v7h` 的欄位寫在 sim.mjs 檔頭（搜「v7h＝」）。都是原始次數，分五個位數段（1-5／6-10／11-15／16-25／26+）；只記主線客人場。量具不取亂數、不改狀態（對照策略拿 `null` 亂數、T7 在拷貝上算）。
- 同場對打 `v7h.<段>.same`：每一場開打前把局面拷貝一份，六支對照策略（`report.v7stats.probes`）各自把這一場打完，記 `{fights, wins, hands, bar}`。同一位客人、同一副牌、同一個種子，只差出法；T1 用它（裁定 11）。拷貝上打，不動真的那一場。
- 新策略不在預設的 `--policies` 清單裡（預設輸出不變），要點名：`--policies v7readerH,v7safe,v7back,formula,novice`。
- 內部小重構：`runCell` 開頭那段累計物件搬成 `accZero(flow)`（`--returning prev` 的暖身趟要一份丟棄用的）；`runOnce` 多第五個參數 `X`；`play` 多第六個參數 `HS`。T8 驗過輸出沒變。

### S0-6 新策略骨架（engine `policies`）

| 策略 | 現在（沒有色背） | 有 `view().eBacks` 之後（S1a 接） |
|---|---|---|
| `v7readerH` | ＝`humanRead` | 人做得到的：看色背、算牌、記他丟過什麼、規劃休息；不讀隱藏真值 |
| `v7reader` | ＝`thoughtful`（頂點卡分支也照 `thoughtful`：`APEX_AS`） | 讀真值的上限 |
| `v7safe` | ＝`novice` | 出「他出得了的顏色都剋不到」的那色（可選兩色時先取剋得到他的、再取你那軸星高的）；他三色都有＝`novice`。**已經寫好，等 `eBacks`** |
| `v7back` | ＝`formula` | 一色＝剋它；兩色＝出兩色裡剋另一色的那個；三色＝`formula`。**已經寫好，等 `eBacks`** |

舊規則下四支逐手等於退回的那一支（sim `--v7 all` 的 `v7h.probe.diff`：`v7safe|novice`、`v7back|formula`、`v7reader` 對會讀的全是 0；測試 #43 也驗）。

### S0-7 裁定

1. **sim 量 v7 時，序章那一趟也寫快照（`o.v7Prologue`）。** 規格說序章那一趟 v7 全關；但 sim 的標準流程每一趟都是「序章那一場＋無限試煉」，現有門檻（T5a 新手第 1–3 位死亡、T5b「現況」）全是用這個流程量的。照字面走，sim 一條 v7 都量不到。做法：`newRun` 多一個只給 sim 的參數，序章那一場本身仍然照舊規則（`fightSetup` 不傳），之後的客人照 v7。畫面永遠不傳這個參數。真的「老玩家第二趟」用 `--returning prev` 量。
2. **總開關關掉就是硬關。** `C.v7.on:false` 時 `?v7=all`、`--v7 all` 也開不了（sim 會直接報錯）。理由：退回開關要能一行關死；網址只能在「開著的範圍內」挑。
3. **`held.fb` 起點放 `'honest'`。** 規格寫「預設由量測決定（T1、T5 兩邊都要過）」；REVIEW-theory §3.3 量過 `'honest'` 新手 +10 點、會讀的對無腦解的差距從 1 點拉到 3–7 點，並寫「建議直接採用」。S1 量 T1／T5 時兩個值都要跑，結果記 TUNING.md。
4. **藏家的形狀寫 `[2,2,2]`，不是規格的「8 張」。** 現實是藏家牌組 6 張＋他帶的那張王牌＝7 張（`C.enemies.boss.deck` 6 張；`trialDeck` 每個位數都是 6）。`[2,2,2]` 照現行藏家牌組的限制（三色各 ≥2 張峰值）。check-content 驗「加起來＝牌組張數」。
5. **六位一般客人的形狀：兩位 5+1+1（文青同好、地下樂團吉他手）、兩位 4+2+1（社團學長、音響發燒友）、兩位 3+3+1（二手店老闆、前衛樂迷）；菁英 4+2+1（主理人）、3+3+1（樂評）。** 每種形狀最多兩位一般客人，加上藏家的 2+2+2，一輪（3 位一般＋1 位菁英＋藏家）怎麼排都至少三種形狀（check-content 會算最差的排法）。誰配哪個形狀是起點，S1 量 T3 之後可以換。規格的例子 3+2+2 沒用到：7 張三色都 ≥2 只有這一種排法，留給 S1 需要「三色都可能」多一點時換上。
6. **`arc.heal` 起點＝現行 `C.assist.winHeal`（一般 1、菁英 3、藏家 2）。** 規格只說「打贏回幾改 `C.v7.arc.heal`」，沒給數字；先放現況，S1 量 B1 時再定。
7. **`flip.give` 的鍵用卡片 id（六張出貨的輔助牌）**，跟 `C.assist.abil` 同一種鍵；check-content 驗它等於 `C.assist.list`。
8. **`relics.fx` 的鍵名**（`sameHit`、`caughtHit`、`combo3`、`backHit`、`colorHit`、`guard`、`handPlus`）是這一棒取的，引擎還沒有任何地方讀；S1 實作 C4 時可以改名，改了要同步 check-content 的 `V7_FX`。
9. **新策略的頂點卡分支**：四支都經過 `apexPolicy`。`v7reader` 借 `thoughtful` 的分支（`APEX_AS`），所以舊規則下跟會讀的逐手相同；其他三支走預設（第 1 手就發動）。REVIEW-impl §6 提過：A4 之後 `v7reader`／`v7readerH` 需要自己的發動時機，S1a 換掉 `APEX_AS`。
10. **T8 的基準釘 commit，不追 `origin/main`。** main 之後有別的工作階段合併進來時，T8 比的仍是「v7 分支起點」。分支 merge 了新的 main 之後，要把 `t8.sh` 的 `REF` 與兩個 sha256 一起換（並在這裡記一筆）。
11. **T1 的「同場勝率」＝同一批場次各打一次，不是各自那一趟的每場勝率。** 各自跑一趟時，弱的策略只有運氣好的那幾趟走得到第 6–15 位（倖存者偏差：舊規則下新手自己那趟第 6–15 位勝率 70.6%、153 場；同一批 535 場讓它打是 78.3%），兩個數字不能相減。做法：在 `v7readerH` 那一格走到的每一場，把開打的局面拷貝給每支策略各打完一次（`v7h.same`）。各自那一趟的數字 `rulers.mjs` 另列一行只供參考。
12. **T3「能打」＝那個顏色你這手出得了的牌裡有 ≥4 星的。**「你只剩一色以下能打」＝這樣的顏色 ≤1 種。規格沒定義「能打」；4 星是 A3 偏科之後主色的起點星數（`decks.star` 第一段），也跟 T9 的「≥4 星」同一把尺。
13. **T4「有不會輸又最賺的顏色」＝讀真值的最佳出法（`v7reader`）落在不會被剋的顏色上**（`v7h.probe.inSafe.v7reader`）。規格的字面「存在一個顏色同時不會輸又最賺」要先定義「最賺」；用上限策略的實際選擇當「最賺」最不會吵。另列一行寬的定義（手上有「不會被剋、剋得到他、你又出得了 ≥4 星」的顏色，`safeWin4`）只供參考：舊規則下第 6–10 位 95.8%。
14. **T7＝帶著那件配件的手裡，「把它拿掉，`v7reader` 的出法就變了」的比例；每件帶著的手 ≥200 才判**（不到 200 列出來註明樣本少）。規格只寫「單件配件讓最佳出法改變的手 ≥8%」，沒說是每件還是平均；取「每件」（C4 的目的就是每一件都要改變你怎麼出）。換策略用 `--v7t7`。
15. **`V7_IMPL` 登記表。** 這一棒 `C.v7` 的數字都有了、規則一條都還沒接，`--v7 all` 會產生快照但引擎不讀。沒有登記表的話，量尺會把舊規則的數字當成 v7 的數字判「過／不過」。所以：引擎接上一條才登記一條；`rulers.mjs` 每一列要的規則沒登記就印「待 S1」（數字照印、註明是舊規則下）；content 只准打開登記過的。

### S0-8 給下一棒的提醒

- 現有 sim 門檻（T2b／T2c 等）在 v7 開著時會亮紅燈（REVIEW-impl §6）；這一棒沒動，S1 決定 v7 開著時改門檻還是不判。`sim` 門檻沒過會 exit 1，`t8.sh` 與 `rulers.mjs` 都不看它的結束碼。
- `thoughtful` 在 v7 下會變成壞尺（不知道 A2）；T1 的對照組是「所有無腦解裡最好的」（`rulers.mjs` 取 `v7safe`、`v7back`、`formula`、`novice` 的最大值）。
- `lineupPolicy`、`shopPolicy` 還不知道 v7（偏科、休息、主修色）；B2／B3／C1 開著之前要先改。
- 速度：`--v7 all` n=60 兩支策略 22 秒（關著 8.6 秒）；手型統計每手多跑六支對照策略＋每件配件一份拷貝，每場再多六次同場對打。`rulers.mjs --run --n 60`（六支策略、舊規則）84 秒；n=200 請放背景跑、輸出寫檔。

### S0-9 `rulers.mjs`（T1–T10 一張表）

用法寫在檔頭（`node game-lab/dev/v7/build/rulers.mjs --help` 會印）。兩種跑法：

```
# 吃 sim 的 JSON（可以給好幾份；同名策略後面的蓋前面的）
node game-lab/dev/v7/build/rulers.mjs $B/out/v7.json --base $B/out/base-n200.json [--wall 沒有A3=$B/out/no-a3.json] [--t8] [--json $B/out/rulers.json]
# 直接叫 sim 跑六支策略再印表（放背景）
node game-lab/dev/v7/build/rulers.mjs --run --v7 a1,a2,a3 --n 200 --out $B/out/rulers --base $B/out/base-n200.json > $B/out/rulers/a123-n200.md 2> $B/out/rulers/a123-n200.err &
# 只印現況表
node game-lab/dev/v7/build/rulers.mjs --base $B/out/base-n60.json
```

- `--run` 沒給 `--v7`＝照 content；一條規則都沒生效時自動加 `--v7stats`（量到的是舊規則的手型，全部列「待 S1」）。
- `--t8` 會跑 `t8.sh`；這個環境的系統暫存資料夾不要用，請帶 `T8_DIR=$B/t8`。
- 判定欄：過／不過（照規格門檻，不過就是不過）、記錄（T10）、待 S1（那一列要的規則不在 `report.v7.impl`、或缺那支策略的格子／缺 `v7h`／樣本 0）。
- 每一列要哪幾條規則接上才判：T1 a1 a2、T2 b1、T3 a1 a2 a3、T4 a1 a2、T5 任何一條、T6 a1 a2、T7 c4、T9 a3 b3、T10 另跑拿掉牆的 JSON 用 `--wall` 給；T10 a3 b2。S1 覺得某一列的條件該換，改 `rulers.mjs` 那一列的 `need(…)` 並在自己那段記一筆。
- 每一列怎麼算寫在檔頭；定義上的取捨見裁定 11–14。
- T10 的跑法（S1 之後）：`node game-lab/sim.mjs --n 200 --mode runs --flows smart --policies v7readerH,v7safe --v7 <全部但拿掉 a3> --json $B/out/no-a3.json`，再 `--wall 沒有A3=$B/out/no-a3.json`；`b2` 同理。

### S0-10 測試（`test/engine.test.mjs`）

- 檔頭：`const C0V7 = require(content)`、`const V7OFF = c => ({ ...c, v7: { ...c.v7, on: false } })`、`C0X = V7OFF(C0V7)`。**#1–#42 全部跑在總開關關掉的拷貝上**（跟 `ASOFF`、`G2OFF` 同一個做法），所以 S1 把規則打開之後舊段落不用改期望值。出貨的 content 用 `C0V7`。
- 新增 `#43 v7 骨架`（72 條）：check-content `v7Problems`（出貨的過；多鍵、少鍵、型別錯、形狀加起來不對、一輪不到三種形狀、give 的鍵不對、沒接上的規則被打開，等 31 種壞法各壞一次都要被擋）、`v7Parse` 對照表、`v7Of`（總開關、清單、深拷貝）、`newRun` 快照（序章那一趟不寫、`v7Prologue`、從存檔點、`v7:false` 與關掉的拷貝逐欄相同、`run.rng` 沒多取）、整趟舊規則等價（`v7:false` 對關掉的拷貝，打到死逐手相同）、對決快照（只留對決層；`fightSetup`、直接 `startDuel`、有劇本不寫、序章那場不寫、`encStart` 切磋不寫）、色背純函式、四支新策略舊規則下逐手等於退回的那一支、`V7_IMPL`。
- 只跑這一段：`ENGINE_ONLY=43 node game-lab/test/engine.test.mjs`（1 秒）。S1 的段落從 #44 接。
- 這一段寫完之後對引擎做過六個刻意改壞（切磋不擋、序章那一趟照寫、有劇本照寫、序章那場照傳、總開關不看、`v7back` 偷改出法），#43 六個都抓到；引擎已還原。

### S0-11 量到的數字與驗證（2026-12-06）

必跑驗證（最後一次，全部在提交的那份程式上）：

| 驗證 | 結果 |
|---|---|
| `node game-lab/test/engine.test.mjs` | 3077352 passed, 0 failed（其中 #43 72 條） |
| `node game-lab/test/tutorial.test.mjs` | 505169 passed, 0 failed |
| `node game-lab/tools/check-content.mjs` | content 自檢通過 |
| `node game-lab/tools/lint-copy.mjs` | 文案檢查通過（原句／拍板 45 句、店主 71 句、v4 劇本 25／25 句一致；`LINES-REVIEW.md` 重產後與 HEAD 相同，沒提交） |
| `T8_DIR=$B/t8 bash game-lab/dev/v7/build/t8.sh` | T8 過（n=60，sha256 `53bc66ec…`）；`T8_N=200` 也過（sha256 `04ce7244…`） |

另外驗過：

- `--v7 all`（這一棒引擎一條都沒接）n=60 的 JSON 拿掉 `v7`、`v7stats`、每格的 `v7h` 之後跟基準逐位元相同＝手型統計、對照策略、同場對打都沒有動到狀態與亂數。
- 同場對打裡 `v7reader` 的那一份跟真的那一趟會讀的逐場相同（第 6–10 位 285 場贏 273、972 手、18 場比聲望條）。
- 舊寫法 `--returning a,b,c` 的 JSON 與基準 sim 逐位元相同。`--returning prev`／`prev:1`／`prev:0` 跑得動（n=12、最多第 30 位的冒煙：新手到第 10 位 41.7%／8.3%／0%；樣本太小，只當跑得動的證據，C3 的對照 S1 用 n=200 重跑）。

現況（`--v7 off`）n=60，`rulers.mjs --base $B/out/base-n60.json`：

| 策略 | 深度中位 | 平均 | 到第 5／10／20／50／100 位 | 第 1–3 位死亡 | 平均手數 | 比聲望條結束 | 每場勝率 |
|---|---|---|---|---|---|---|---|
| 會讀的 | 35 | 34.3 | 98.3／91.7／78.3／15.0／0.0 | 1.7% | 3.25 | 4.0% | 91.3% |
| 新手 | 5 | 6.6 | 75.0／21.7／0.0／0.0／0.0 | 20.0% | 3.68 | 6.5% | 71.3% |

量尺在**舊規則**下的讀數（`rulers.mjs --run --n 60`，六支策略、84 秒；全部列「待 S1」，這是 S1 的起點，不是 v7 的成績）：

| 尺 | 舊規則下量到 | 門檻 |
|---|---|---|
| T1 | +0.2 點（看色背的 95.1% 對 新口訣 95.0%；535 場同場） | ≥5 點 |
| T2 | 3.26 手／1.72 下倒／比聲望條 5.1% | 3.8–4.6／2.5–2.9／≤15% |
| T3 | 他只剩一色 34.3%／你只剩一色以下能打 0.1%／兩支出不一樣 34.1% | ≤15%／≤20%／≥25% |
| T4 | 第 6–10 位 65.2%／第 11–25 位 45.4% | 各 ≤50% |
| T5a | 新手第 1–3 位死亡 20.0%（n=200 是 14.0%） | 8–15% |
| T5b | 新手到第 10 位 21.7%（n=200 是 29.5%）／深度中位第 5 位 | 不高於現況 +5 點／≥5 |
| T6 | 33 位（第 38 位 對 第 5 位；現在 `v7safe`＝新手） | ≥5 位 |
| T7 | 1／11 件 ≥8%（最高 boost_h 8.0%，其餘 ≤7.6%；brush、loupe、tube 0.0%） | 每件 ≥8% |
| T9 | 4.95 張（上場平均 5.00 張） | ≤2 |

讀這張表要注意的：

- 舊規則下四支新策略都退回既有的（`v7readerH`＝`humanRead`、`v7safe`＝新手、`v7back`＝新口訣），所以 T1、T3 第三欄、T6 現在量到的是「`humanRead` 對 新口訣／新手」，A1／A2 接上之後才是真的。
- T5a、T5b 的 n=60 與 n=200 差 6–8 點（60 趟的抽樣誤差）；S1 判 T5 請用 n=200，而且 `--base` 給同一個 n 的基準。
- T2 的「剋中幾下倒」1.72、T9 的 4.95 張，跟診斷（REVIEW-theory §4、SPEC §1）講的「一兩下就倒」「上場五張幾乎全是兩軸以上 ≥4 星」對得上，量具沒有量歪。
- T3 第一欄「他只剩一色」舊規則下 34.3%：現在還沒有 A2（他出什麼不受手牌限制），這個數字只是他手上五張的色背分布，A3 偏科之後會更高，S1 要靠 `decks.shapes` 與 `off` 壓回 ≤15%。

---

## S1a 對決牆前三條：A1（引擎側）、A2、A3（2026-12-06）

這一棒把 A3（客人牌偏科、照身分配色＋戰利品保留壓過的星數）、A2（手上有才出得了）、A1 的引擎側（`view().eBacks`）接上引擎，策略接上色背，量一次。
B1／B2 還沒接，所以這一棒的量尺讀數只是起點，不是 v7 的成績。

進度（容器重啟後從這裡接；打勾＝已提交）：

- [x] A3 組牌（engine `deckV7`／`trialDeck`；content `C.v7.decks.main／mix／ownTo`；check-content）
- [x] 戰利品保留壓過的星數（沿用 `run.plus`，多 `keep`）
- [x] 測試 #44（A3＋戰利品，35 條）
- [x] A2 `beginHand`＋測試 #45（16 條）
- [ ] A1 `view().eBacks`＋測試 #46
- [ ] 策略接上色背（v7safe／v7back／v7readerH／v7reader；舊策略知道 A2）
- [ ] `V7_IMPL`＋`C.v7.rules.a1／a2／a3` 打開
- [ ] 量（n≥200，`held.fb` 兩種各一列）
- [ ] 必跑驗證

### 裁定（S1a）

**A3 組牌**

1. **`decks.star` 改名 `decks.main`**。這一棒的派工寫「目標星放 `C.v7.decks.main`」，S0 放的鍵叫 `star`；改成 `main`（check-content、#43 的壞例一起改；`star` 現在是不認得的鍵，會被擋）。
2. **形狀照身分**（S0 裁定 5 的表不動，這裡補理由；改一格只要改 `C.v7.decks.shapes`）：

   | 身分 | 形狀（主打＋第二＋第三） | 理由 |
   |---|---|---|
   | 文青同好 copycat、地下樂團吉他手 broke | 5+1+1 | 一路聽到底的人：一輪裡最好讀的一位（他只剩一色的機率最高），也是 `v7safe` 最吃香的一位 |
   | 社團學長 already、音響發燒友 needle、主理人 label | 4+2+1 | 主打之外有一門副修：手上常是兩色 |
   | 二手店老闆 skip、前衛樂迷 buyer、樂評 critic | 3+3+1 | 兩門都熟：兩色各半，最難靠色背猜 |
   | 傳說藏家 boss | 2+2+2（＋王牌） | 什麼都收：6 張三色各 2，另外帶的王牌算它自己那一軸（現實是 6＋王牌＝7 張，不是規格寫的 8，沿用 S0 裁定 4） |

   同一輪＝3 位一般＋1 位菁英＋藏家：最少的排法也有三種形狀（check-content 逐一排法驗；#44 逐輪驗實際的牌）。每個形狀三色都 ≥1，所以第 1 位起牌組就三色。
3. **第二色／第三色哪個是哪個照雜湊**（`hash01(tag|v7sub|客人)`，tag＝`seedKey#runNo#位`）：主打色＝這一位的主屬性（`mainAt`，來客條本來就公開），另外兩色誰拿第二個數字每位不一樣。不看身分的 `taste`（看了的話同一個身分永遠同一種副修，一輪三位的副修會撞色）。
4. **挑哪幾張**：每色的池子＝卡池裡「最高軸唯一而且是那色」的牌，照 `hash01(tag|v7|客人|卡)` 排序取前幾張，只用 run 雜湊（`trialDeck` 本來就不碰任何亂數）。
5. **新鍵 `decks.ownTo: 5`**：到第 5 位為止，他自己原本的唱片（最高軸唯一、顏色對得上）先留，不夠才從卡池補。先例：舊曲線第 1–2 輪也幾乎不換牌（第 1、3、6 位換 0 張）。第 6 位起一律從卡池挑（每趟不一樣）。`0`＝一律從卡池挑。
6. **新鍵 `decks.mix: 0.5`**：目標星那一段最低＜最高時（第 1–5 位 4／5、第 16 位起 5／6），一副牌前 `round(mix×張數)` 張拿最高（7 張＝4 張、藏家 6 張＝3 張），照「主打色→第二色→第三色」的順序，所以主打色先拿高的。規格只寫「混」，沒寫幾成；0.5 是起點，量測可調。
7. **壓星會把原卡壓低**：主打軸一律＝目標星，所以原卡 5 星的牌在第 1–5 位可能是 4 星；其他軸 `min(原星, 3)`。這是規格的字面（「壓成主打軸＝目標星」），不是只往上壓。戰利品也照這個版本（見下）。
8. **A3 的牌不標 `plus`**。舊曲線加星的牌會在公開牌單標 `plus`（畫面寫 +N）；A3 整副都壓過，每張都標等於沒標。公開牌單（`view().eDeck`）的星數就是壓過的星數。
9. **`curve.deck` 的加星（`buffEvery`）A3 不走**：主打星就是目標星。副作用：試煉階級「好貨」（加星更快）對 A3 的牌沒有效果，見未完事項。
10. **`decks.floor: false`**＝池子不看 `C.trial.curve.deck` 的總星下限（那條成長線拿掉，規格）；`true`＝池子只留原卡總星夠下限的（夠 `minPool` 張才篩），留著當旋鈕，不是出貨值。`trialDeck` 回傳的 `floor` 照舊算、照舊回（只是不用）。
11. **快取**：跟 `deckFast` 同一個 memo，鍵含整份 `decks` 設定（`JSON.stringify`）、客人、tag、主屬性、類別、他原本的牌單；`EN._noCache` 每次重篩，結果相同（#44）。
12. **釘住的重打牌（`run.retryDeck`，升版前的舊存檔才有）**：牌單照釘的，星數照 A3 壓（顏色＝那張的最高軸，並列照牌的雜湊；目標星照順序），所以把 A3 那副的 id 釘回去＝同一副。a3 沒開＝舊組法＋`back`。
13. **`back` 什麼時候寫**：a1／a2／a3 任一條開著的一趟才寫（只開別條、或沒有快照＝牌上一個鍵都不多）。A3 的牌＝主打色；不走 A3 的牌＝最高軸、並列照 `hash01('back#'+id)`；王牌＝它自己那一軸（寫在拷貝上，不寫到卡池的卡）。
14. **6 星的一般牌**（第 16 位起）以前沒有（舊曲線封頂 5）。引擎不擋（王牌本來就 7）；畫面那一棒要確認星數的畫法吃得下 6。

**戰利品保留壓過的星數**

15. **沿用重壓的機制，不新造存檔格式**。現成的機制只能加星（`run.plus[id]＝{c,o,h}` 都是正的、封頂 5），A3 的戰利品會有往下壓的軸，所以做了最小的改動：同一個欄位多一個旗標 `keep: 1`，有旗標的那筆差值可正可負、不看醫生的封頂、最低 1 星（`pressCopy`）。沒有旗標的照舊一個字不差。
    - 領獎畫面：`run.pending.kept＝{id: {c,o,h}}`（候選裡他牌單上的、星數跟卡池原卡不一樣的那幾張；補的、金色的不是他的牌＝原卡，不記）。
    - 拿了（`choose take`）：寫 `run.plus[id]＝{差值, keep:1}`；`playerDef`／`wornCard`／`effCard`／`luScoreOf` 本來就讀 `run.plus`，一行不用改。
    - 離開包包（賣掉、交還）：那筆 `keep` 清掉（之後再拿到同一張＝那時候的版本）。醫生壓的（沒有 `keep`）照舊不清。
    - 唱片醫生：保留星數的戰利品還能讓醫生壓一次（照壓過的星數算封頂，疊在同一筆、`press` 記壓的那軸）；一張一次照舊。不這樣做的話 A3 開著時幾乎每張戰利品都「壓過了」，醫生的重壓等於廢掉。
    - 讀檔：`fixMarket` 認 `keep`（差值 −6…6、壞的 `press` 拿掉）、修 `pending.kept`；a3 沒開的一趟不認 `keep`（＝改版前的驗法）。
16. **策略看壓過的星數**（a3 開著才走；沒開＝逐字舊算法，T8 驗）：`bagScore`、`runPolicy` 的獎勵排序、`shopPolicy` 的「包包裡那軸最強」、`deadWeight`（`thinPolicy`、寄賣）、醫生挑哪一軸。新的純函式 `EN.v7Card(content, run, id)`＝這張壓過的樣子（包包裡的讀 `run.plus`、獎勵候選讀 `pending.kept`），畫面那一棒畫獎勵卡可以直接用。

**A2 手上有才出得了**（engine `beginHand`；只有 `duel.v7` 有 a2 才走，有劇本的那場、序章、切磋沒有快照）

17. **S 與「出得了」**：`S`＝他這手手上牌的 `back`（王牌算它自己那一軸）。每色的「最強」只看 back 是那色的牌，所以計畫色只在 `S` 裡挑（6 次亂數照抽，手上沒有的顏色照舊「抽了不用」）。
18. **讀你／唬人絕不出王牌**（舊規則就是這樣）：所以「要去的顏色手上有沒有」看的是 back 是那色、**不是王牌**的牌。那色只有王牌＝當作沒有，走退路。
19. **退路**（`held.fb`）：`'other'`＝改去剩下那一色（計畫色、原本要去的那色之外的第三色），手上有就去（`why` 記 `bluff`），還是沒有就照實；`'honest'`＝直接照實（不再擲照實／唬人的骰子）。走了退路的那手多一個 `plan.fb`（`'read'`／`'bluff'`／`'seal'`），沒走＝不多這個鍵；sim 與測試靠它數。
20. **封色**：封住的那色當作手上沒有（計畫跳過、唬人讀你去不了）。封到他唯一那色（`S` 空了）＝拿手上的牌出別的軸：挑（牌, 軸≠封的那色）裡星最高的（同星看總星、再看手牌位置），照實講那一色，`plan.fb＝'seal'`。王牌只能出它自己那一軸，手上只剩被封的王牌＝照實出王牌（舊規則的最後一條，不會出 undefined）。
21. **招牌（`sig`）**：A2 開著＝照實出它的 `back`（那張在手上，那色就在 `S` 裡）；那色被封＝這手不簽、照一般的手出。現在只有序章的男子有招牌，而序章不走 v7，所以這條只有單元測試會走到。
22. **半指的第二色**：半指＝「不是 X」，剩下兩色是計畫色＋第二色。另外兩色裡只有一色在手上（沒被封）＝排除手上沒有的那色，提示的兩色都是他出得了的；兩色都有／都沒有＝照舊用雜湊。評審原型（`impl-proto-patch.cjs`）這一行寫反了（排除的是手上有的那色，等於把計畫色講明），沒有照抄。
23. **亂數**：每手照樣 8 次（#45 用同一顆亂數自己走 8 步對過；A2 開／關從同一個狀態出發，`duel.rng` 相同）。

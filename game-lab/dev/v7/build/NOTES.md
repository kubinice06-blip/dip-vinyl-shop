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
- [ ] ui.js `?v7` 兩行（S0-4；還沒改）
- [ ] `test/engine.test.mjs` 的 V7OFF 拷貝與 #43
- [ ] `rulers.mjs`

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

| n | 策略 | 深度中位 | 平均 | 到第 5／10／20／50／100 位 | 第 1–3 位死亡 | 平均手數 | 比聲望條結束 | 同場勝率 |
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

- `--v7 off|all|<清單>`：沒給＝照 content。`off`＝`newRun` 收到 `v7:false`；JSON 跟沒有 v7 之前逐位元相同（T8）。有規則生效時 `report.v7 = { arg, rules, cfg }`、每格多 `v7h`、`report.v7stats`。
- `--v7stats`：舊規則下也記 `v7h`（量「現況」的手型）。
- `--v7t7 <策略>`：T7 用哪支策略（預設 `v7reader`）。
- `--returning prev[:k]`（C3 對照）：每一趟先照新帳號打一趟（同策略、同趟號、不記），再開第二趟（`runNo 2`、不打序章），從上一趟結束時身上的配件用 `relicPref` 挑 k 件帶。k 沒給＝c3 開著照 `C.v7.carry`、否則 3（現行畫面是帶最多三件）。`report.returning = {prev: k}`。舊的 `--returning a,b,c` 照舊。
- `v7h` 的欄位寫在 sim.mjs 檔頭（搜「v7h＝」）。都是原始次數，分五個位數段（1-5／6-10／11-15／16-25／26+）；只記主線客人場。量具不取亂數、不改狀態（對照策略拿 `null` 亂數、T7 在拷貝上算）。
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

### S0-8 給下一棒的提醒

- 現有 sim 門檻（T2b／T2c 等）在 v7 開著時會亮紅燈（REVIEW-impl §6）；這一棒沒動，S1 決定 v7 開著時改門檻還是不判。`sim` 門檻沒過會 exit 1，`t8.sh` 與 `rulers.mjs` 都不看它的結束碼。
- `thoughtful` 在 v7 下會變成壞尺（不知道 A2）；T1 的對照組是「所有無腦解裡最好的」（`rulers.mjs` 取 `v7safe`、`v7back`、`formula`、`novice` 的最大值）。
- `lineupPolicy`、`shopPolicy` 還不知道 v7（偏科、休息、主修色）；B2／B3／C1 開著之前要先改。
- 速度：`--v7 all` n=60 兩支策略 18 秒（關著 8.6 秒）；手型統計每手多跑六支對照策略＋每件配件一份拷貝。六支策略 n=200 請用背景執行。

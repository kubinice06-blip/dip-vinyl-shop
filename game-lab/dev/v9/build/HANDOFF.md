# v9 接手（2026-12-24 片況之後）

## 已在預覽（`claude/v7-fun`，`?v=144`）
- A1／A1b：序章教學牌撞被剋的那張、開場猜中不再念「猜中的有賞」。
- 盆栽養成（`C.v9.plant`）。
- 底座（`C.v9`、run.v9 快照、`?v9=`、sim `--v9`、t9.sh）＋天賦甲（本命卡）。
- **新對決**：他舉一張說要出、也可能、手牌上剋他／比星／被剋、點開放大、揭曉相撞與「他唬你！」、教學搬到新牌桌；量尺組 B（筆記 `NOTES-UI.md`、`VERIFY-UI.md`、`MEASURE.md`、`CHECK-MEASURE.md`）。
- **整包輪流**（`C.v9.duel.rules.deck`；店主 12-22）：台上固定五張，出掉的回卡池、再抽一張上來；沒有挑五張、沒有休息 3 手。裁定 RULINGS 17–27、數字 MEASURE「整包輪流」、新字 NEWTEXT-duel 最後一段、測試 engine.test 第 69 節與 e2e-v9duel K1–K8。
  關掉＝把 `deck` 改 false（舊的上場制整套還在）。
- **對手換花樣、取消六手**（`C.v9.duel.rules.mix`／`noCap`；店主 12-22）：說一樣卻換掉、說不一樣其實還是那一種；打到有人聲望歸零。裁定 RULINGS 28–46、數字 MEASURE「換花樣」、新字 NEWTEXT-duel 最後一段、測試 engine.test 第 70 節與 e2e-v9duel N1–N4（R1–R4、R6、R7 的種子用 `rvseed.mjs` 重找）。
- **打開一張牌時底下那排＝小封面**（店主 12-22）：每格上緣一條「經典 5」、下面那張的封面、詞縮在右下角；「你」那一列每一手都在同一個位置。裁定 RULINGS 47–55、測試 e2e-v9duel O8、O11–O13。
- **卡池改叫背包、拿掉跟黑膠無關的詞**（店主 12-22）：184 句，對照 `WORDS-1222.md`；lint 的 `OFF_TOPIC` 守門。**他手上三張**由左到右固定排「他說要出這張／也可能出這張／這手不出」，每張都掛字。裁定 RULINGS 56–61、測試 e2e-v9duel W11。
- **王牌融進遊戲**（`C.v9.ace`；店主 12-22）：教學教的、老闆送的、真的遊戲裡的王牌同一張、同一套規則（播王牌先幫你一次，照樣出一張）；看穿他翻 B 面；老闆送的五張一路跟著；底下那排有幾張畫幾格。規格 `dev/v10/SPEC.md`、裁定 RULINGS 62–85、測試 engine.test 第 71 節、`tests/e2e-v10ace.mjs`（新）、e2e-prologue P1／P2、e2e-v9tut。測試：`tests/e2e-v10ace.mjs`（王牌）、`tests/e2e-oldsave.mjs`（上一版打到一半的存檔接到這一版；`OLD_V=` 指定從哪一版接，改版前跑一次）。
  關掉＝`C.v9.ace.on=false`（`?v9=0` 本來就是關的）。切磋還是舊牌桌（裁定 84）。
- **樂歷 Lv 3＝開打換一張台上的唱片**（店主 12-23；`?v=142`）：規格 `dev/v10/SPEC-swap.md`、裁定 RULINGS 87–102、測試 engine.test 第 72 節、`tests/e2e-v11swap.mjs`。
- **教學總檢＋當玩家試玩修一輪**（店主 12-23；`?v=143`）：三派教學六手新劇本（`C.v9.ace.tut`，`?v9=0` 還是舊的）、第一次遇到的事當場講一句、輸了講為什麼＋「先回店裡準備」、市集寫的跟給的一樣、連點保護、藏家木箱、五種尺寸的排版。規格 `dev/v11/SPEC-teach.md`、裁定 RULINGS 103–278、新字 `NEWTEXT-duel.md`／`NEWTEXT-shop.md`、測試 `test/v12-{t,m,d}.test.mjs`、`tests/e2e-v12-*.mjs`（`-x` 是逐條抓到的問題，要改哪一塊先看它的檔頭有沒有釘住）。
  新的引擎行為一律用 `v9On(run,'duel.board')` 擋（RULINGS 219），不要只看 `run.v9`。T8／T9 比之前會把只有新牌桌讀的新設定拿掉（`words-back.mjs` 的 `NEW9`，登記過的才拿）。
  關掉「提示句＝他手上做的，不騙人」＝`C.v9.duel.rules.tell` 改 false；教學換回舊六手＝拿掉 `C.v9.ace.tut`。
- **片況**（`C.cond`、`run.cond`；店主 12-23、12-24；`?v=144`）：六級 NEW → NM+ → NM → VG+ → VG → FAIR → 壞了，取代「聽膩」（新開的一趟才有；舊的一趟照聽膩玩到底）。規格 `dev/v13/SPEC-cond.md`、實測 `dev/v13/MEASURE-cond.md`、裁定 RULINGS 279 起、測試 engine.test 第 76 節與 `tests/e2e-cond.mjs`。
  判斷「這一趟有沒有片況」一律 `E.condOn(run)`／`DipLabCond.on(run)`，對決裡看卡上有沒有 `c.cnd`；不要看 `run.v9` 或網址。還剩幾次（`h`）不准寫上畫面。
  片況的數字只放 `C.cond.num`（開局快照進 `run.cond.k`），不要加進 CFG、`C.economy`、`C.wear`：T8／T9 比之前會倒那幾塊。關掉＝`C.cond.on` 改 false 或 `?cond=0`。

## 還沒做
| 線 | 接著做 |
|---|---|
| 天賦乙 | 試聽、怎麼放（接著放、開場曲）、招牌（硬派、不留後路、等他露餡）；對決量尺已過關，可以開 |
| 天賦甲下一輪 | RULINGS 第 9 條那幾條 |
| 對決 | RULINGS 第 12–16 條等店主定；第 21–22 條的數字店主玩過再調 |

工作樹重開機會留著（在 /home/user/wt/），容器換掉就從 `claude/v9-wip-*` 快照接。

# v9 接手（2026-12-14 暫停時）

## 已在預覽（`claude/v7-fun`）
- A1／A1b：序章教學牌撞被剋的那張、開場猜中不再念「猜中的有賞」。
- 盆栽養成（`C.v9.plant`）。
- 底座（`C.v9`、run.v9 快照、`?v9=`、sim `--v9`、t9.sh）＋天賦甲（本命卡：本命、怎麼找三格、隨身兩格；舊七條退點）。
- 對決**還是舊的**（新對決的引擎在 `claude/v9-duel`，沒合進預覽：畫面沒做完，合進來會變成「新規則＋舊畫面」）。

## 停在半路
| 線 | 分支／工作樹 | 做到哪 | 接著做 |
|---|---|---|---|
| 對決引擎 | `claude/v9-duel`（`da923c2b4` 已提交） | 引擎做完、驗收、修正 | — |
| 新牌桌畫面 | `/home/user/wt/duel` 未提交；快照 `claude/v9-wip-duel` | Board 段 B1–B8 做完（筆記 `dev/v9/build/NOTES-UI.md`） | Open → Reveal → Tutorial → 驗收∥審查 → 修；工作流腳本 `v9-duel-ui-wf_d4a1f9b0-4be.js`（resume 會從 Board 段重跑，筆記會讓它接著做） |
| 量尺 | `/home/user/wt/measure` 未提交；快照 `claude/v9-wip-measure` | 四支打法＋量尺做完（筆記 `dev/v9/build/MEASURE.md`） | 量起點值 → 調 honest／decoy／arc／read → 實驗 → 複核 |
| 天賦乙 | 還沒開 | — | 試聽、怎麼放（接著放、開場曲）、招牌（硬派、不留後路、等他露餡）；要等對決量尺過關 |
| 天賦甲下一輪 | — | — | RULINGS 第 9 條那幾條 |

工作樹重開機會留著（在 /home/user/wt/），容器換掉就從 `claude/v9-wip-*` 快照接。

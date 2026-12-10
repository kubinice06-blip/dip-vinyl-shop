# v7 店主第一次試玩回饋：獨立驗證（VERIFY-2）

2026-12-10。立場跟 `VERIFY.md` 一樣：A、B、C 三段說做完了（`BUILD-2.md`），這裡假設「還有東西是壞的」去找。只驗、只修驗出來的錯，不加功能。
容器會重啟：每做完一項就寫結果並提交。暫存腳本與紀錄在 `/tmp/claude-0/s/913273823859/scratchpad/v7/fb1/verify/`（不進 repo）。

## 進度

- [x] 1a 單元與工具（engine.test、tutorial.test、其餘四支、check-content、check-covers、lint-copy、T8 n=60／n=200）
- [ ] 1b 全部 e2e（兩個尺寸）
- [ ] 2 整趟自動走（`tests/e2e-v7-run.mjs`；新帳號那一趟改成照店主的走法、打到第 9 位）
- [ ] 3 七點各一次「店主會怎麼試」
- [x] 3-二 三組教學劇本逐手列出來
- [x] 3-七 抽查 2,000 場
- [ ] 4 正式站保護、用字
- [ ] 5 `?v=` 一起加一
- [ ] 6 真畫面截圖 8 張

## 找到並修掉的

| # | 哪裡 | 怎麼壞 | 怎麼找到的 | 處理 |
|---|---|---|---|---|
| 1 | `econ.js` `relicHTML`（櫃檯的配件）、`ui.js` `counterNew7`（底欄「櫃檯到貨」） | 櫃檯列著身上已經有的那一件，價錢照寫、鈕亮著，按了沒反應（引擎 `buyRelic` 回 `owned`，畫面沒有接）。櫃檯是這一輪開頭擺的（當時扣掉身上的），之後領獎拿到同一件就會這樣；新帳號最容易遇到：序章老闆送的三件（防塵套、黑膠唱針、洗碟水）挑一件，第 1 輪的櫃檯剛好也擺它 | 整趟自動走的新帳號那一趟改成照店主的走法（猜中 → 開局 $1,500）之後，第 2 位錢剛好 $3,000，腳本去櫃檯買第一件亮著的＝防塵套，錢沒少、身上沒多（`fresh-try2.txt`：「第 2 位櫃檯：買配件 dustcover 沒成功（錢 3000→3000、身上 ["dustcover"]）」） | `ffcbd82b0`：v7 的一趟，櫃檯不列身上有的；只剩身上有的＝照既有的「櫃檯的配件賣完了，下一輪再補。」、「櫃檯到貨」不亮。只動畫面、沒有新字；引擎不動（動了 sim 的買法會變，T8 會不同）；舊規則的一趟照舊（那條路的畫面不動）。`e2e-v7` 補 `V21`（兩個尺寸過） |

第 1 條不是這一輪造成的（改版前就有，v6 也一樣），但這一輪的「猜中 +$500」讓新帳號更早湊到買得起的錢。用引擎量過（`verify/counter-owned.cjs`，300 個種子 × 序章三件各挑一次＝900 趟新帳號、打到第 9 位）：挑完序章那一件之後櫃檯還列著它的有 36／36／48 趟（每 300 趟；12–16%）；整趟 9,035 個來客畫面裡 760 個（8.4%）櫃檯列著身上有的；900 趟裡 247 趟在第 2 位之後還會再遇到（領獎拿到櫃檯擺著的那一件）。

## 1　全部測試再跑一次

程式＝`b8c1fe919`（C 段收尾）。單元與工具（2026-12-10，機器同時在跑 e2e）：

| 測試 | 結果 |
|---|---|
| `test/engine.test.mjs` | 3,078,159 過／0 沒過 |
| `test/tutorial.test.mjs` | 505,196 過／0 沒過 |
| `test/chars.test.mjs` | 38,037 過／0 沒過 |
| `test/crowd.test.mjs` | 53,564 過／0 沒過 |
| `test/hit.test.mjs` | 447 過／0 沒過 |
| `test/shop.test.mjs` | 3,652 過／0 沒過 |
| `tools/check-content.mjs` | 過（卡 5,045 張） |
| `tools/check-covers.mjs` | 過（看得到的封面 67 張、16 區） |
| `tools/lint-copy.mjs` | 過（`LINES-REVIEW.md` 重產後沒有變） |
| T8（`dev/v7/build/t8.sh`，n=60） | 過：`--v7 off`、老闆四張與教學課表換回基準之後，sim JSON 跟基準 `6ea4269af1f4` 逐位元相同 |
| T8（`T8_N=200`） | 過 |

e2e 的表在跑完之後補。

## 3-二　三組教學劇本每一手（`verify/tut-list.cjs`，直接讀 `C.tutorial.script`／`C.gifts`／`C.cards`）

他的六手（三組共用）：Coldplay《Mylo Xyloto》經典 2（c2 o1 h1）、Imagine Dragons《Night Visions》經典 3（c3 o1 h1）、Limp Bizkit《Results May Vary》硬蕊 3（c1 o1 h3）、老王樂隊《暮夜徐行》冷門 4（c3 o4 h2）、Eminem《The Eminem Show》經典 5（c5 o1 h2）、Katy Perry《PRISM》經典 2（c2 o1 h1）。六手都是那張最高的屬性。

| 王牌 | 第 1 手 | 第 2 手 | 第 3 手 | 第 4 手 | 前四手他扣 |
|---|---|---|---|---|---|
| hall | Daft Punk《Random Access Memories》c5 o1 h1 → 經典 5 | 陳建年《大地》c3 o4 h2 → 冷門 4 | David Bowie《Low》c5 o2 h3 → 經典 5 | Ornette Coleman《This Is Our Music》c3 o2 h4 → 硬蕊 4 | 3＋4＋5＋4＝16 |
| pearl | Bark Psychosis《Hex》c5 o3 h3 → 經典 5 | Charles Brackeen《Rhythm X》c4 o5 h4 → 冷門 5 | 黃小楨《賞味期限》c4 o4 h2 → 經典 4（並列） | Ryoji Ikeda《1000 Fragments》c3 o4 h4 → 硬蕊 4（並列） | 3＋5＋4＋4＝16 |
| heresy | The Velvet Underground《White Light/White Heat》c5 o2 h4 → 經典 5 | 傷心欲絕《我愛您》c3 o4 h3 → 冷門 4 | Pharoah Sanders《Tauhid》c4 o3 h4 → 經典 4（並列） | Melt-Banana《Speak Squeak Creak》c3 o3 h5 → 硬蕊 5 | 3＋4＋4＋5＝16 |

第 1–4 手 12 張、他的 6 手：0 處不是最高軸（並列 3 處）。手牌＝`C.gifts` 同一組。第 6 手是王牌（7 星那一軸）。

**第 5 手（剋不動那一課）不在這條規則裡，店主看到可能會再問一次。** 那一手手指指的是你挑的特價箱第 2 張、出它的冷門（對他的經典 5 剋不動）。特價箱 12 張裡冷門是最高軸（含並列）的只有 4 張（Queensrÿche c1 o3 h1、David Bowie《Never Let Me Down》、Megadeth《Risk》、KISS《Hot in the Shade》都是 c2 o2 h1），其餘 8 張冷門只有 1（例：Oasis《Dig Out Your Soul》c3 o1 h1 出「冷門 1」）。`FEEDBACK-1.md` 二寫明「第 5 手照舊」、`BUILD-2.md` A5 也記了，所以這裡沒有動；列在最後一節給主線。

## 3-七　抽查 2,000 場（`verify/hide-sample.cjs`；不用 `engine.test` 的輔助函式，照引擎的公開入口自己走）

出貨的 content（`C.v7` 開、`backs.hide` 1）。134 趟（七支策略輪流：v7reader、v7readerH、novice、thoughtful、v7safe、v7back、random；六種王牌含三張減益的「調暗燈光」「侵蝕」「一拆就塌」），打到第 25 位為止，湊滿 2,000 場、8,034 手。

| 查什麼 | 結果 |
|---|---|
| 每一場第 1 手一定有一張蓋著 | 2,000 場，0 場沒有 |
| 有一張蓋著的手／沒有蓋著的手（他牌堆空了） | 7,343／691；`view().eBacks` 裡蓋著的最多一格、那一格逐字是 `{"hid":true}`（沒有 `a`、`ace`、星數、id）：0 處不對 |
| 蓋著那張的 id 出現在 `view()` 的哪裡 | 只在他的公開牌單（`eDeck`／`eDeckIds`）與你自己剛好也有同一張的地方（你的手牌、你上一手丟的）；其他地方 0 次 |
| 把蓋著那張換成別色的牌（星數、id 一起換），`view()` 逐字相同 | 14,686 次換牌，0 次不同 |
| 同上，`E.backLook`（色背底下的詞）每一步每一格逐字相同 | 536,490 次比對，0 次不同 |
| 他出的顏色在他手上（含蓋著那張） | 8,034 手裡 8,018 手在手上；他出的是蓋著那張 2,680 手（33%） |
| 不在手上的 16 手 | 全部是封色角落（RULINGS 24）：那一手有封色（330 手）而且他手上每一張都是被封的那一色，出別的軸；出被封那一色 0 次 |
| `hide 0` 的一趟 | 20 場開場都沒有蓋著的格、`duel.e` 沒有 `hid` |

結論：蓋著的那張從 `view()` 拿不到顏色；他出的顏色一定在他手上，例外只有封色角落 16 手（0.2%）。

## 沒做完的／要主線定的

（收尾時填）

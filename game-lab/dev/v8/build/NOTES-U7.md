# v8.3 畫面棒 U7 施工筆記（NOTES-U7.md）

權威：`MAIN.md` 第四輪（v8.3）T1–T7 → 第三輪 S1–S6 → 第二輪 R1–R8 → `SPEC.md` r2。依據：`VERIFY3.md` 第 3–5 段、`NOTES-E5.md`「給 U7／U8」。
範圍：econ.js（盲選拆開吐司、委託換籤吐司、新進／委託那一箱抽屜）、ui.js 的 v8Info／v8InfoTag／gotText／askChat／戰利品 v8Line、stalls.js 整新完成吐司、loot.js（戰利品列星數下面那一行）、content.js 的 C.v8.ui 字、tests/e2e-v8.mjs（U35–U39＋照改的既有測項）。
不碰：U8 棒的 F1_PRI／f1Can／f1Take、lu7Say、unlockHint、save 欄位、e2e.spec、e2e-crowd。

開工：HEAD 8a2bf43ec；工作區有 E5 未提交的 engine.js／content.js（C.v8.ask.like）／sim.mjs／engine.test／check-content／TUNING／rulers（2026-12-11）。

## 進度（容器重啟後從這裡接；先看 git diff 確認現況）

- [x] 讀 MAIN T1–T7、VERIFY3 第 3–5 段、BUGS N1／N2、NOTES-E5
- [x] T2 程式：ui.js v8InfoTag 多 `o.plain`（傳給 engine v8TagInfo {plain:true}）；gotText、戰利品 v8Line、econ 的 v8Info（ui.js configEcon 與 econ.js 退路）都帶 plain；stalls.js mintFx 改走 engine {plain:true}（近全新本來就沒狀態，字一樣）
- [x] T5 程式：ui.js askChat 委託三段先、保證段接後面（第一泡 lift＝這時才舉起冷知識那張）；askTvUndo（保證段沒講到就收＝退回 crowdChatNow 先記的）；crowd.js chatShow 多 `lift`（一行）
- [x] e2e 既有測項照改（見下）
- [x] e2e 新測項 U35–U39（見下）
- [x] T6 畫面面：真的做三件委託、記格子（見下）
- [x] 截圖、全套測試（見下）

## 裁定（自己定的；可逆）

1. **T2 plain 放在 v8InfoTag 的選項**（`{from, plain:true}`），不另開函式：cardinfo 長按走同一支但不帶 plain＝照舊 signNone／signDone。stalls.js 整新吐司本來就只寫 fx.mint（近全新沒有狀態），改走 engine {plain:true} 只為了跟其他三條同一條路，字一樣。
2. **T5 drop 那一泡**：不用 drop，改成保證段第一泡 `lift`（這時才把冷知識那張舉起來）。理由：委託三段在前時，熟客若從第一句就舉著冷知識那張，玩家會以為那張就是他要找的（誤導線索）；原本的 drop＝「冷知識講完、放下再接委託」，順序對調後沒有東西可放下。crowd.js 加一行 `lift`（跟 drop 同一個地方；drop 留著，現在沒人用）。這是 crowd.js 唯一的改動，超出名單一行，理由同上。
3. **T5 保證段沒講到就走開**：crowdChatNow 在點下去那一刻就記了 tv.first／said、認識他（met）、這一趟講過那張；委託三段在前，玩家聽完第三段常直接去翻箱子（點舞台別處＝收聊天），保證段會白白用掉（之後也聽不到他自我介紹）。askTvUndo：保證段第一泡沒出現就收了（chatEnd，或下一次點熟客時還掛著）＝把這幾樣退回點之前；下一次第一次點熟客照樣保證講。reg.n、chatRecent 不退（只是挑句子的種子）。
- [x] e2e 既有測項照改：U9 fxA（plain）、U10（委託先、保證段後、第 4 泡起才舉）、U27／U26 boughtTx（plain）、U28 wt（plain）、U28b（done 那種吐司＝fx.sign、不接 signDone）
- [x] e2e 新測項 U35–U39（runSizeU7；V8_ONLY 篩得到）：390x664 第一次跑 7/7
- [~] T6 新帳號真的做委託（probe：scratchpad v8/u7/ask3.mjs <seed> <WxH>；輸出 v8/u7/ask3/<seed>-<WxH>.json＋截圖）
  - 20261211@390x664 老陳（第 4 位、古典）：目標第 5／6 格，像的 dec 第 2 格、ini 第 3 格；靜音第一段只講年代＝2 選 1（第 2、5 格）；年代＋開頭唯一；做完換首版
  - 20261214@375x548 小魚（第 4 位、城市流行）：目標第 2／6 格，像的 dec 第 3 格、ini 第 5 格；那一箱 80 年代就有 4 張＝第一段 4 選 1；年代＋開頭唯一；做完換近全新
  - 20261212／20261213 也都是小魚（城市流行）；探針第一次點箱子時小魚站在箱子前面（點到她＝下一泡），改成點不到就關聊天、直接開抽屜（探針的事，不是遊戲錯）
- [x] 非瀏覽器：check-content 過、lint-copy 過（重寫 LINES-REVIEW.md）、check-covers OK、tutorial.test 509,837／0、t8.sh 過（T8_DIR＝scratchpad v8/u7/t8）
- [x] loot.js 只改兩行註解（行為在 ui.js v8Line）
- [x] T6 新帳號一趟做三件（scratchpad v8/u7/ask3m.mjs 20261216 390x664 3 → v8/u7/ask3/20261216-390x664-n3.json＋截圖 20261216-a{1,2,3}-*.png；新帳號、靜音、序章起真的走、對決直接判贏、拿戰利品第一張；每件真點「！」聽三段 → 真點那一箱 → 翻到目標 → 買 → 交 → 換籤）：
  | 件 | 位 | 熟客 | 箱 | 目標（年代／開頭） | 目標格 | 像的（格） | 只聽第一段（靜音＝只有年代） | 年代＋開頭 |
  |---|---|---|---|---|---|---|---|---|
  | 1 | 4 | 阿芳 | 城市流行 | 大滝詠一 1977（70／大） | 3／6 | 同年代 オフコース 1979 第 4 格、同開頭 大貫妙子 1981 第 5 格 | 2 選 1（第 3、4 格） | 唯一 |
  | 2 | 7 | 大頭 | 電子 | Grimes 2012（2010／G） | 5／6 | 同年代 Robert Hood 2017 第 2 格、同開頭 Groove Armada 2001 第 4 格 | 3 選 1（第 1、2、5 格：原本那箱就有一張 2010 年代） | 唯一 |
  | 3 | 14 | 小魚 | 民謠 | Weyes Blood 2016（2010／W） | 5／6 | 同年代 Taylor Swift 2012 第 2 格、同開頭 Wilco 1995 第 4 格 | 2 選 1（第 2、5 格） | 唯一 |
  三件第一句都是委託第一段（靜音＝openMute）、第三段後面有 ▼（保證段接著）；聽完三段直接點那一箱＝聊天收了、保證段退回去，所以三件都還是「第一次點熟客」（每件後面都排著保證段，照設計）。點像的那張沒有被當成交件（U38 量）。換籤吐司：近全新／簽名都是通用效果句（第 2 件「《Hex》換成簽名：剋中直接讓王牌翻面。」）。主控台 0 錯。
  其他新帳號第一件（ask3.mjs）：20261211 老陳（古典，目標 5／6、像的 2、3；年代 2 選 1）、20261214 小魚（城市流行，目標 2／6、像的 3、5；那箱 80 年代 4 張＝4 選 1）。新帳號第一件多半是小魚（20261212–15 四個種子三個是她）。
4. **e2e 新測項的做法**：U35 種第一包＝簽名、上一場翻過（encCarry 試到 v8SignState＝done），拆完與拆紙中按 Esc（rev3 B1 那條）兩種都要通用句；U36 on／done 兩種，done 那種再從包包點那張＝signDone（同一張卡、吐司通用、唱片資訊照實）；
   U37 真點「！」（活店、假播放器）、聽完三段直接點那一箱＝保證段沒講到（存檔沒記、還沒認識他）→ 再點＝委託先、保證段接後（第 4 泡起才舉）→ 第三次只有三段；
   U38 量引擎那一箱與抽屜同順序、目標與兩張像的都不在頭尾、6 格縮圖在抽屜裡、買像的＝普通貨、之後買目標＝askGot；
   U39 戰利品保底那張改簽名（改快照 run.v8.loot.firstK，只在測試）＋上一場翻過：星數下面＝通用、點封面唱片資訊＝signDone；encore 暫關＝signNone（量完放回）；收下吐司通用；來客畫面包包點那張＝signDone。
5. **U17 沒改**：保底那張是近全新（firstK mint），近全新沒有狀態，星數下面那一行跟唱片資訊照樣同一句；簽名那張兩句不同的情況交給 U39 量。
- [x] U35–U39 四尺寸：390x664 7/7、375x548＋430x932＋360x640 21/21（log：scratchpad v8/u7/e2e-v8-u7-3sz.log；截圖 v8/u7/shots/e2e/，四尺寸看過：抽屜 6 格縮圖在 360 也排得下、戰利品列簽名那行在格子裡、委託第三段後面有 ▼）
- [x] 全套 e2e（見下）
- [x] 全套（第一輪）：e2e-econ 54/54、e2e-loot 14/14、e2e-stall 14/14、e2e-trivia 14/14、e2e-fb1 26/26（兩尺寸 390x664,375x548；log：scratchpad v8/u7/e2e-<名>.log）
- [x] askChat 補一刀：沒排出保證段（crowdChatNow 跑了但沒舉卡）＝當場 askTvUndo（他那幾句沒講，不記認識）
- [x] e2e-v8 四尺寸全部：A 組（U1–U19b）100/100、B 組（U20–U34、U40–U44）100/100、askChat 補一刀之後重跑 U10＋U35–U39 32/32（log：scratchpad v8/u7/e2e-v8-{A,B,C}.log）
- [x] e2e-crowd 兩尺寸 72/73：LC21「不自己上對戰台」[375x548] 點小魚聊天落空（null），當時 e2e-v8 B 組同時在跑；單獨重跑 LC21@375x548 兩次都過（e2e-crowd-lc21-{1,2}.log）＝時序，不是這一棒的改動
- [x] 補一刀之後重跑：lint-copy 過、check-content 過、t8.sh 過

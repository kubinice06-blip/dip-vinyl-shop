# v8.6 施工棒 U11b 筆記（NOTES-U11b.md）：told、v8 關、冷知識、老闆那句、測試

權威：`MAIN.md` 第七輪（v8.6）Y3–Y9 → 第六輪 X1–X11 → 第五輪 V1–V6 → 第四輪 T1–T7 → 第三輪 S1–S6 → `SPEC.md` r2。
依據：`VERIFY6.md` §1.3、§1.4、§5、§6；scratchpad `v8/rev6/BUGS.md`（K、D2、T、V、U）；`NOTES-U10.md`、`NOTES-U11a.md`。
範圍：ui.js（askBarTap／askSegs、tvSources、tvGate、v8FirstSay、crowdChat 入口與老闆等點那句、委託 came）、crowd.js（ownerTalk 的 tap）、content.js（C.v8.trivia；C.trivia 回原值）、
dev/v8/build/tv-pool.mjs、TUNING.md、tests/e2e-v8.mjs、tests/e2e-trivia.mjs 與受影響的 e2e。Y1／Y2／Y10 是 U11a 的（改動在工作樹，不回退）。

開工：HEAD 53dc4fbaa（v8.5 收件）＋工作樹 U11a 的改動（crowd.js、shop.css、shop.js、ui.js、tests/e2e-v8.mjs、tests/e2e-crowd.mjs）（2026-12-12）。

## 進度（容器重啟後從這裡接；先看 git diff HEAD 確認現況）

- [x] 讀 MAIN Y1–Y10、X1–X11、VERIFY6、rev6 BUGS、NOTES-U10、NOTES-U11a
- [x] 讀程式：askSegs／askBarTap（ui.js ~5230）、v8FirstSay（~5371）、tvSources／tvGate／crowdChatNow（~8339）、crowd.js ownerTalk（~1366）、askSync／askIn（came）、stageSay（~1258）、shopNotes dailyNew
  計畫：Y3 askSegs 一律第三段記 told（細條也是）；Y4 ownerTalk(bubbles, o) o.tap＝ui.js 看快照、C.v8.trivia＋TVV()；Y5 tvSources ok() 排掉 askBan()；
  Y6 askSegs 每段 onShow 記 UI.askHeard＋did 看 chatState.who；Y7 stageSay 記老闆等點那句（UI.oSayArgs）＋talk 入口 oSayHold／輪詢重講；Y9 askCame()（came 只在 told 或這次開頁面進來過才算；重新整理後一位一次 save.v8.re）；
  Y8 tv-pool 真人模式用真的 crowd-core chatPick 跑。
- [x] 程式（還沒跑測試）：Y3 askSegs(A) 一律第三段記 told（細條、點熟客同一份）；Y6 每段 onShow 記 UI.askHeard、v8FirstSay did 加 askHeard／chatState.who；
  Y5 tvAskBan()＋tvSources ok() 排掉；Y4 v8Any()、ownerChatBeat 傳 ownerTalk(null, {tap: v8Any})、crowd.js ownerTalk(bubbles, o)、TVV()（tvGate、權重、tvGap 起始、againP）、
  content.js C.trivia 回 3／3、C.v8.trivia 新增、tools/check-content.mjs 認 v8.trivia（範圍同 C.trivia）；Y7 stageSay 記 UI.oSayArgs、tapSay 記 UI.oWaitAt、talkWho／oSayYoung／oSayHold／oSayBusy；
  Y9 askCame()／askInMark()（save.v8.re）
- [x] Y8 tv-pool 真人模式（--human；crowd-core chatPick 真的挑；--present 3 周姐先點、--clicks 2）：60×60
  v8 關 3／3 w15／wz25＝2.81 則／趟；v8.5 5／2 w15／wz25＝3.80；試 w20／30＝4.15、25／35＝4.35、30／40＝4.46、35／50＝4.61（30×40）；
  定 C.v8.trivia＝{ w 30, wz 40, gap 2, maxTrip 5 }：4.42 則、周姐摘句 2.61 次、三趟窗口重講 0、第一次重講第 49／>60 趟；60×100 趟 4.34、重講 0、第一次重講 50／64。
  一位一下（--clicks 1，像 VERIFY6 盲玩 23 下）：w15＝2.70、30／40＝3.31。輸出 scratchpad v8/u11b/tvpool-human.out
- [x] TUNING.md §8 寫好（§7 末加一行指到 §8）；__lab.crowd.tvCfg()／tvBan()／tvSrc(who, bin) 測試鉤子；e2e-trivia T3 拆成 T3（v8 開：要 C.v8.trivia 的數字、≤5、間隔 ≥3）／T3b（存檔拿掉 run.v8：C.trivia 原值、≤3、間隔 ≥4），
  390x664 兩條過（v8 開 36 段 5 則、v8 關 3 則）
- [x] e2e-v8 既有測項改期待：U11（第二段沒 told、細條還是 bar0；第三段 told＋bar）、U33（同）、U45 註解、U54(c)（第三段才 told）、
  start() 加 noDaily（每日挑片記成今天已拿）、U52(a) 用 noDaily。下一步：runSizeU11b（U59 起）＋主迴圈註冊
- [x] 探針（scratchpad v8/u11b/*.out；LAB_BASE 8790）：
  pK（Y3）：細條點到第二段走開＝told 記憶體／存檔都沒有、「！」照掛、細條照 bar0；再點老陳＝委託三段（含名字開頭）＋保證段 7 泡；0 錯誤。
  pO V8OFF=1（Y4）：四尺寸聊聊最後一泡 `ds-say owner chat`（沒有 .tapend、pointer-events none、沒有 ■）、5.5 秒自己收（v8 開照 19.3 秒）；
    390／360 位置照舊跟 ♪ 外框重疊（X2 只在 v8 開；改版前就是這個位置），但點得穿＝不再擋 ♪。
  pV STAY=1／2（Y6）：第一段、第二段停 6 秒＝老闆那句都沒出（ownerWhileChat null）、seen.v8ask 記成看過、f1 空。
  u52／u52b（VERIFY6，複製到 u11b/probes 改截圖資料夾）：430／390／375 點阿凱那一拍老闆「今天幫你留了一張」剛出來＝收起來，聊天收掉後重講（390／375 ui.js:1306 重講；
    430 那次收掉後先輪到櫃檯客人那句等點，老闆那句排在它後面）；u52b（老闆那句出來 0.87 秒後才點）＝那一下點掉老闆那句、聊天照開；同框 0 次。
  askTv-y5.mjs（node；ui.js 真的 tvAskBan／tvSources／tvPick 切出來跑）：400 件委託 × 六位 × 每一箱＝40,800 次：開著時目標／像的兩張進候選 0、被挑 0；
    對照（不排）進候選 4,338、被挑 281；交件後（state done）＝跟對照一樣（可再講）。99 件的目標或像的那張有冷知識條目。
- [x] Y7 改成只在這一趟有 v8 快照時（talkWho：v8Any(save.run) 才看 oSayYoung）：MAIN X6／Y4 例外表沒列 Y7＝v8 關照舊（見裁定 R5）
- [x] e2e-v8 runSizeU11b（U59–U64）寫好、主迴圈註冊；U54(b) 重新整理後改成等他自己再推門（Y9）；390x664 六項都過（U60 要有聲音：♪ .off 本來就不吃點擊）
- [x] engine.test 6 第一次跑 1 錯（9527：C.v8 頂層只准 on／rules／ui＋V8_SEC 那幾節，C.v8.trivia 多出來）→ 數字搬到 C.v8.ask.trivia（跟著委託那條規則進快照 run.v8.ask.trivia，
  ui.js tvV8()／TVV 讀快照＝照 MAIN「tvGate 看快照」字面）；check-content 認 v8.ask.trivia（範圍同 C.trivia、頂層不再放行 trivia）；e2e-trivia CF、e2e-v8 U60（快照＝C.v8.ask.trivia）、tv-pool、TUNING §8 跟著改。
  tv-pool --human 重跑數字不變（4.42／2.61／0）。engine 6：107319 過、0 錯；check-content、lint-copy、check-covers、tutorial（509837 過）、t8.sh 都過

## 裁定（這一棒自己定的；照 CLAUDE.md 裁定權下放）

- **R1（Y3）** 細條（askBarTap）跟點熟客（askChat）共用同一份 askSegs(A)：第三段（名字開頭）出現才記 told，細條換成有箱子那句（askToldMark 換字）跟著到第三段；細條沒有另一套。
- **R2（Y4）「v8 開著」怎麼算**：X9（老闆聊聊最後一泡等點）＝這一趟的快照有任何一條 v8 規則（v8Any：tag／blind／ask／doc／loot）。冷知識的數字（X11 的 5／2＋Y8 的權重）
  ＝快照裡有 run.v8.ask.trivia（C.v8.ask.trivia 的拷貝）才用；放在 ask 底下是因為 C.v8 頂層只准 on／rules／ui＋V8_SEC 那幾節（engine 測試 9527 釘住「C.v8 每一節都跟著某條規則進快照」），
  engine.js 不在這一棒的範圍，ask 那一節本來就進快照、engine 不讀它。結果：?v8=0、沒有快照、委託那條關著＝C.trivia 原值；v8.6 之前開的一趟（快照沒有這一節）也是原值，下一趟起才是新值（快照的本意）。標題畫面（沒有進行中的一趟）＝原值。
- **R3（Y5）** 排掉＝委託「開著」（askOpen：live 且 state open）時的目標＋像的兩張；買到還沒決定（got）、交件（done）、留著（kept）、過期（gone）＝不排。只管冷知識（tvSources 三個來源都排）；
  周姐 know 的欄位樣板／架上那句會不會講到目標不在 Y5 範圍（留給主線）。
- **R4（Y6）** did 多認兩件：這一件任何一段出現過（UI.askHeard＝這一件的鍵，記憶體；askSegs 每段 onShow 記）、跟帶委託那位的聊天正在進行（chatState.who，第一泡還沒出來也算）。
  did 成立＝照舊記成看過、不講（v8FirstSay 原本的「做過了」處理）。重新整理後 askHeard 清掉＝再聽到之前照舊會講（一輩子一次的那句，只差在「正在聽」那幾秒）。
- **R5（Y7）只在這一趟有 v8 快照時**：MAIN X6／Y4 的例外表（V3、X3、X4、X10、B1）沒列 Y7，照共同規則「沒有快照＝沒有 v8」，v8 關照舊（兩個人同時講的窄窗口 v8 之前就有）。
  要也在 v8 關生效＝talkWho 拿掉 v8Any 那個判斷（一行）。重講：直接 stageSay 同一句（不走一位一則、不記看過；f1 不多記）；店裡安靜了才講（oSayBusy：教學、面板、吐司、聊天、客人那句、老闆別句都沒有）；
  換畫面、換位、換一趟＝不講了。記不得原句的（別的模組直接 stage.say）＝熟客聊天延到 600 ms 滿了才開、開之前把老闆那句收掉（跟 600 ms 之後點熟客＝那一下收掉老闆那句同一個結果）。
- **R6（Y8）** C.v8.ask.trivia＝{ w 30, wz 40, gap 2, maxTrip 5 }（againP 不動）；真人模式照 VERIFY6 §1 的點法（店裡三位、點兩位、周姐先點、每位 1–2 下）。數字見 TUNING §8。
- **R7（Y9）改得小，做了**：只動 ui.js（askCame／askInMark、存檔 save.v8.re＝這一件#第幾位），導演（crowd.js）不動：came 只在 told、或這次開頁面他已經進來過、或這一位重新整理後已經再進來過一次時才算。

## X6 例外表（Y4 定案後；v8 關＝沒有快照時還在的 v8 東西）

| 項目 | v8 關 | 依據 |
|---|---|---|
| V3 熟客聊天最後一泡等點 | 有 | MAIN 第五輪、X6 |
| X3 等點最後一泡 20 秒整段收 | 有 | X6 |
| X4 鍵盤收得掉 | 有 | X6 |
| X10 ■ | 有（跟著 .tapend） | Y4 追認 |
| VERIFY5 B1 | 有 | X6 |
| X9 老闆聊聊最後一泡等點 | **沒有**（計時、pointer-events none、沒有 ■） | Y4 |
| X11／Y8 冷知識 5／2、w 30／wz 40 | **沒有**（3／3、15／25） | Y4 |
| Y7 老闆那句收起來重講 | **沒有** | R5（例外表沒列） |
| Y3、Y5、Y6、Y9 | 沒有（委託本身是 v8） | — |

## 既有測項改了什麼（照實改期待，不放水）

- e2e-v8 **U11**（細條）：第二段之後存檔沒有 told、細條還是 bar0；第三段之後 told、細條換成 bar（原本第二段就 told＋換字）。Y3。
- e2e-v8 **U33**（細條換字）：第二段＝bar0、第三段＝bar（原本第二段換）。Y3。
- e2e-v8 **U45**：只改註解（第三段＝told）。
- e2e-v8 **U52 (a)**：start 加 noDaily（每日留片先標成今天已收），不跟 shopNotes 賽跑（Y7／rev6 U 建議的作法）；X3 的判準一條沒改。
- e2e-v8 **U54 (b)**：重新整理後改成等委託那位自己再推門（Y9），原本「came＝不會再自己進來、導演把他擺進店裡」；後面判準（三段、「！」第三段才收）不動。
- e2e-v8 **U54 (c)**：細條第三段才 told（原本「細條照舊第二段就記」）。Y3。
- e2e-v8 **U55**：檔頭註明 (b) 只在 v8 開；v8 關的情況是新的 U60。
- e2e-v8 **start()**：多一個 o.noDaily（不傳＝照舊）。
- e2e-trivia **T3**：拆成 T3（v8 開：tvCfg＝C.trivia＋C.v8.ask.trivia，≤5 段、間隔 ≥3）與 T3b（存檔拿掉 run.v8：C.trivia 原值，≤3 段、間隔 ≥4）；TV_ONLY=3b 只跑 v8 關。
- e2e-v8 **U51**（U11a 的 Y2 測項）：375x548 c-citypop 那一格，阿凱那串在 Y8 之後變成三泡冷知識（原本一泡架上那句），最後一泡摘句（220 寬）留在頭頂會蓋到 ♪＝shop.js 照 Y2 換到身體右（窄的 114×130）。
  原本「第一泡跟最後一泡同一側」一律要求＝Y2 准的換邊也判錯。改成：換了邊就量「留在第一泡那一側」（新 helper KEEP11B：複製最後一泡、照 shop.js 聊天泡泡的寬擺在原來那側，
  出泡泡層／蓋 ♪／蓋說話的人 >25%／蓋那一箱中心＝放不下），放得下還換＝照樣判錯。這一格量到：頭頂 220×72 蓋 ♪ 22 px²＝換邊合理。重跑（單獨、375）過。
- e2e-crowd **LC22**（U11a 的 Y2 測項）：同 U51，375x548 c-citypop 同一串換邊（頭頂 220×72 會蓋 ♪ 22 px²）；同樣改成量「留在原邊」（KEEP22，MEAS22 多回 box），放得下還換＝照樣判錯。單獨重跑兩尺寸 2/2 過。
- 新測項 e2e-v8 **U59–U64**（runSizeU11b）：見檔頭第十二部分。

## 留給主線

1. **沒改 index.html 的 ?v=**（照規定）；**沒寫 PROJECT_MEMORY.md**、沒提交（主線收件後提交）。
2. **Y4 冷知識數字放在 C.v8.ask.trivia**（R2）：要放回頂層 C.v8.trivia 的話，engine.js 的 V8_SEC 要多一節（例 ask: ['ask', 'trivia']），engine 測試 9527 才會過；ui.js tvV8() 改讀 run.v8.trivia。
   v8.6 之前開的一趟（快照沒有 ask.trivia）這一趟照 C.trivia 原值（3／3、15／25），下一趟才是新值。
3. **Y7 只在 v8 開**（R5）：要 v8 關也生效＝ui.js talkWho 拿掉 `v8Any(save.run) ?` 那個判斷（一行），U63 (c) 跟著改成跟 (b) 一樣。
4. **Y5 只管冷知識**：周姐 know 的欄位樣板（藝人、年份、箱子）與「架上那句」（shelf）會不會正好講到委託那張／像的兩張，沒查、沒改（不在 Y5 字面）；要的話同一個 tvAskBan() 可以拿去給 crowdChatNow 的 dig／shelf／know 挑卡時排掉。
5. **U51、LC22（U11a 的測項）改了量法**：換邊只在「留在原邊放不下」時算對（KEEP11B）。是 Y8 讓 375 那一格的聊天內容變了才踩到；U11a 寫 U51 時的內容沒有這種三泡摘句。
6. Y6 的 askHeard 是記憶體：重新整理後、還沒再聽到任何一段之前，老闆那句照舊可能講（一輩子一次的「點他看看」，不是兩人同時講）。

## 全套測試
- e2e-trivia（390、375）：16／16 過（T3 v8 開 5 段、T3b v8 關 3 段）
- e2e-econ（390、375）：54/54 PASS
- e2e-fb1（390、375）：26/26 PASS
- e2e-taps（390、375）：14/14 PASS
- e2e-prologue（LAB_SIZE 四尺寸各一次）：58/58 ×4 過
- e2e-v8 390x664：78/78；375x548：77/78（U51，見上「既有測項」：Y8 換了聊天內容、換邊是 Y2 准的）→ U51 改量法後單獨重跑 1/1 過
- e2e-v7（390、375）：92/92 通過
- e2e-v8 430x932：78/78 通過
- e2e-crowd（390、375）：74/75（LC22 375，同 U51）→ LC22 改量法後單獨重跑兩尺寸 2/2 過
- e2e-v8 360x640：78/78 通過（四尺寸各 78 項，含 U59–U64；375 的 U51 見上）
- 最後一版程式再跑一次：check-content、lint-copy（LINES-REVIEW.md 沒變）、check-covers、tutorial（509837 過）都過；engine 6（107319 過）、t8.sh 在搬到 C.v8.ask.trivia 之後跑過

## 截圖（自己看過；scratchpad v8/u11b/shots/e2e）

- u11b-y3-bar-seg3（390、375）：細條小泡泡第三段（名字開頭），細條已換成「委託：70 年代的民謠」（375 是收成「！老陳」那一格）；不捲。
- u11b-y4-owner-v8off（390、360）：v8 關老闆聊聊那泡沒有 ■、照舊位置（疊在 ♪ 上，但點得穿、5.9 秒自己收）；櫃檯客人那句照在；不捲。
- u11b-y7-chat（390、430）：老闆那句出來 7 ms 後點阿凱＝只有阿凱的泡泡；u11b-y7-resay（390、430）：聊天收掉後老闆重講同一句（等點、▼）。

## 完工（2026-12-12）

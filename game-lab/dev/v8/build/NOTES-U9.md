# v8.4 施工棒 U9 筆記（NOTES-U9.md）

權威：`MAIN.md` 第五輪（v8.4）V1–V6 → 第四輪 T1–T7 → 第三輪 S1–S6 → `SPEC.md` r2。依據：`VERIFY4.md` 第 5–6 段、scratchpad `v8/rev4/BUGS.md`（B1、N1、N2）、NOTES-E5／U7／U8。
範圍：ui.js（askChat、askTvUndo、crowdChatNow、crowdChatEnd、F1 排程的 crowdIntro、lockHint 輪詢、委託換籤面板的排序）、crowd.js（聊天最後一泡等點）、econ.js（換籤面板）、engine.js（只動 askLikeBuy 那一處）、tests/e2e-v8.mjs（U45–U49）與受影響的 e2e。

開工：HEAD 235267b25（主線第五輪裁定），工作區乾淨（2026-12-12）。

## 進度（容器重啟後從這裡接；先看 git diff 確認現況）

- [x] 讀 MAIN V1–V6／T1–T7／S1–S6、VERIFY4 第 5–6 段、rev4 BUGS、NOTES-U7／U8
- [x] V5a engine.js askLikeBuy：條件加 `run.ask.state === 'open' && run.ask.round === (run.round || roundOf(run.pos))`（跟 AK 同一組）。ENGINE_ONLY=6 過（107,319／0）；探針 scratchpad v8/u9/v5-likebuy.mjs：6 個種子交件後再買架上另一張像的＝askLikeBuy 照樣 1（改前會變 2）PASS
- [x] V5b ui.js lockHint：`f1On(r) && qs('.ec-drawer')`＝return false（等抽屜收掉；只在排程開著時，v8 關那一次照舊）
- [x] V6 econ.js askHTML：上場（luTag 有字且在 r.lineup）那幾張照包包順序排最前，其餘照包包順序（穩定分組）
- [x] V2 ui.js crowdHint：crowdIntro 且 f1On(save.run) 且 regulars.met 有人＝記 seen.crowdIntro、存檔、不講（dry 也回 false，hintCheck 接著看 expertIntro）
- [x] V3 crowd.js：chatRun 開的聊天（c.tap）最後一泡＝wait＋tapEnd（selfGo＝?fast=1 或 host.auto()〔ui.js 給 UI.auto〕時照舊計時）；chatState.wait 也算它（c.tw）。b.wait 也吃 selfGo
- [x] V4 ui.js crowdChatNow(who, info, o)：done() 的「講過了」寫入（met／againAt、tv.said／first、tvTrip、tvGap、loreSaid）包成 commit；冷知識段（非試玩強制）或 o.defer＝掛在第一泡 onShow，其他當場；回傳多 guar（保證段）
- [x] V1 ui.js askChat：told＋保證段還沒講＝只回保證段（crowdChatNow defer 原樣）；沒 told＝委託三段＋保證段（第一泡 lift、最後一泡 wait 照留）；沒排出保證段＝委託三段（defer＝什麼都沒寫）。askTvUndo、UI.askTv 整個拿掉；crowdChatEnd 只剩存檔
- [x] e2e-v8 U45–U49 寫好（第九部分 runSizeU9，V8_ONLY=U45…U49 篩；U49b 掛在 U49 底下）。U49／U49b 390x664、360x640 PASS（4/4）
  - U49 改：吐司觀察器原本放 addInitScript（documentElement 還沒有＝pageerror）→ 改 start 之後在頁面裡掛 body
  - U49b 改：pos 9 的種檔 run.lineup 不一定有 → patch 直接指定上場＝包包後五張（排掉王牌／頂點卡）、bench 清空、lineupDue false；要的順序改用「買進委託那張之後」的包包
  - 量到：抽屜開著時 #app（overflow:hidden）本來就把底下包包那條擠出 51 px（抽屜剛開、還沒點任何東西就是；跟 V6 無關、使用者也捲不動）→ U49b 量「開抽屜前 scrollOk＋面板時頁面不捲＋drawerOk」
- [x] U45、U47 390x664 PASS（第一次就過）；U46、U48 改測法後 PASS：
  - U46（a 不加速）：老闆「今天幫你留了一張」與主線客人開場白都是等點的泡泡（.ds-say.wait），擋著安靜＝提示根本輪不到 → 測項邊等邊點掉它們（＝玩家點了）；而且那句吃掉了這一位的「一位一則」（S3）→ 周姐換下一位再進門（這是既有排程，不是 V2 造成的）
  - U48（a）：重新整理後這一位他已經進過門（crowd ask.done）不會再自己進來 → 導演 spawn 他到 c-rock 再點（同 U45）
- [x] 非瀏覽器測試：check-content 過、lint-copy 過（LINES-REVIEW.md 重寫後無差異）、tutorial.test 509,837／0、check-covers OK、t8.sh 過、ENGINE_ONLY=6 engine.test 107,319／0
- [x] e2e-crowd「LC4 停多久」照實改期待（V3）：原本量「最後一句 ≥5.9 秒、照字數自己收」→ 改量「過了原本停留時間＋1.5 秒還在、.tapend、pointer-events auto、最上層是它；點它＝收、onAction 沒多、抽屜沒開」。LC4 主體（fast=1：最後一句 pointer-events none、點底下那張照常生效）不動、照舊過。390x664 2/2 PASS

## 裁定（自己定的，主線可改）

1. **V2 照字面「regulars.met 有人」**：只聽過細條委託三段、保證段沒講到的那位不算認識（V4 起 met 要保證段第一泡出現才寫）。只在一位一則排程開著（f1On：v8 快照、非自動遊玩、非教學重播）時生效；?v8=0、沒有快照照舊講。記成看過不吃這一位的「一位一則」格（沒講任何話）。
2. **V3 不走 v8 開關、全域生效**：理由同第三輪 S6「例外記錄」（防誤點：最後一泡計時、不吃點擊＝照前面的習慣點下去會點穿到店裡）＋共通規則「熟客講的話等點才走」；T8 不受影響（sim 不碰畫面）。範圍＝crowd.js chatRun 開的聊天（點熟客、點路人、第 4 下的「等等聊」那句）；不含老闆第一次的提示（ownerTalk：熟客介紹、周姐那則）、點老闆的「聊聊」（ownerTalk 沒帶泡泡那條）、切磋那幾句（encSay／encSayAt／takeBack）、店內客人之間的閒聊。b.wait（委託那串）也改吃「自動遊玩照舊計時」（selfGo＝?fast=1 或 host.auto()）。
3. **V4 寫入延後的範圍**：冷知識那段（非試玩強制）一律等第一泡 onShow 才寫（不只委託那條；這樣一般聊天在 trivia.json 還在載時收掉也不會用掉保證段＝U48c）；askChat 先問的那一次（o.defer）任何模式都延後（沒用到＝什麼都沒寫，取代 askTvUndo）。reg.n、chatRecent、UI.tvLast 只是挑句種子／測試欄位，照舊當場記。owner／passer 的 seen 當場記（不是「講過了」的記號）。
4. **V1 細節**：told 而保證段還沒講＝只回 crowdChatNow 的原樣（第一泡就舉著那張、onShow 掛 commit、最後一泡照 V3 等點）；沒 told＝委託三段＋保證段（照 T5，第一泡 lift、最後一泡 wait）。保證段講過了＝照舊委託三段（點幾次都講）。
5. **V5 lockHint 抽屜那條只在 f1On 時加**（v8 關＝原本那一次輪詢照舊、T8／v7 不變）。askLikeBuy 條件照抄上面 AK 那組（state open＋同一輪）。
6. **V6 穩定分組**：上場（luTag 有字且在 r.lineup）那幾張照包包順序排前、其餘照包包順序；上場制沒開（第 1 輪、v6 關）＝照包包順序。

## 留給主線

- index.html 的 ?v= 沒動（規定不碰）：ui.js、crowd.js、econ.js、engine.js 都改了，出貨前要升。
- 點老闆「聊聊」（ownerTalk 無泡泡、ui.js ownerChatBeat）最後一泡仍計時；V3 只寫熟客。若要一致，crowd.js ownerTalk 的 c 加 `tap: true` 即可（一行），但會碰到老闆第一次提示同一條路，要分開（只有 bubbles 沒給的那條加）。
- 等點的最後一泡（.tapend）沒有 ▼ 之類的記號（S6 起就這樣）；V3 之後一般聊天的最後一泡也是它，若試玩說「不知道要點」可以考慮在 .tapend 加一個小 ✕ 或淡淡的「點一下」。
- 抽屜開著時 #app（overflow:hidden）本來就把底下包包那條擠出 51 px（使用者捲不動、跟 V6 無關）；既有現象記一筆。
- [x] e2e-trivia（390x664、375x548）14/14 過
- [x] e2e-econ（390x664、375x548）54/54 過
- [x] e2e-fb1（390x664、375x548）26/26 過
- [x] e2e-v8 全部（390x664、375x548）126/126 過
- [x] e2e-v7（390x664、375x548）92/92 過
- [x] e2e-v8 全部（430x932、360x640）126/126 過；e2e-crowd（390x664、375x548）73/73 過（含改過的 LC4 停多久）
- [x] e2e-prologue（LAB_SIZE 390x664／375x548／430x932／360x640 各一次）都 58／0
- [x] 截圖自己看過（scratchpad v8/u9/shots/e2e）：V1 保證段第一泡／最後一泡（390x664、375x548、360x640）、V2 周姐那則（375x548）、V3 一般聊天最後一泡（430x932、360x640）、V5 抽屜開著不出／收掉才出（390x664、360x640）、V6 換籤面板上場五張排前（360x640：兩排八格都在抽屜裡、上場五張帶小標）

## 收工（2026-12-12）：全部項目完成、規定的測試全過。沒有 commit（主線收件後提交）

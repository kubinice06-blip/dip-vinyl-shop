# v8.1 戰利品手感棒（U3）施工筆記（NOTES-U3.md）

權威：MAIN.md「第二輪（v8.1）主線裁定」R2、R7、R8；其次 SPEC r2。範圍：loot.js、tutorial.js、recap.js、ui.js 小提示那幾段、style.css／duel.css 相關樣式、content.js C.v8.ui 的字；e2e-v8 U15–U19。
不改 engine.js（引擎棒同時在改）。

## 進度（容器重啟後從這裡接）

- [x] 讀 MAIN.md、SPEC.md、VERIFY.md、NOTES-U1
- [x] 讀程式：loot.js、tutorial.js firstTime／soft、ui.js V8_TIPS／v8TipSoft／loot host／bindInfoTaps（.arming）、recap.js、duel.js v8Ct、e2e-v8 U4／U6／U14、e2e-loot、e2e-lib seedRun／passLoot
- [x] 量（改之前，?fast=1、第 1 位戰利品列）：面板自然高 vs 鏡頭收成對決那條（strip）的門檻 → 390×664 還有 74 px、375×548 只剩 15 px、430×932 329、360×640 60；格寬 114／101／127／104
- [x] 程式第一版（還沒開瀏覽器看）：
  - tutorial.js：firstTime o.hold（holdClicks：它還在時真人的 click 吃掉、點掉它的那一下也吃掉；READ_MS 內 pointerdown 不算；鍵盤 Enter／空白／Esc 照樣）；softOn(id)
  - ui.js：v8TipSoft 帶 hold:true、回 true／false；v8TipOn；loot host v8TipOn、v8Line(id)＝v8InfoTag(id,{from:'reward'}) 的 {k,line}
  - loot.js：T0.tagWait 650／tagPop 420、GUARD 300；flip 加 .arming（翻牌中到翻開後 300 ms，bindInfoTaps 不開唱片資訊）、帶籤那張翻開 pop＋tagTip(pop 完)；
    autoFlip 帶籤那張排最後、上一張之後隔 max(gap, tagWait)；whenAllUp 只在帶籤那張已經翻開時 tagTip(0)，老闆第一次那句改成 sayFirst（tipPend／v8TipOn 還在就等）；寶箱一開始就翻開也走 whenAllUp；
    fxHTML：帶籤那張星數下面 .lt-tx（蓋著時同一句佔位 visibility:hidden）、這一列每張 .lt-sp 撐開；列 class v8fx
  - loot.css：.lt-tx 三色、.lt-sp、.tagpop 的 ltTagPop（--tp）、減少動態不 pop
- [x] 375×548 第一版（有籤那一列多兩行）鏡頭收成對決那條（strip）→ loot.css 矮螢幕（≤600）v8fx 收緊：面板上緣 10→6、foot 上緣 8→6、列上緣 8→4、星數上緣 3→1、那一行行高 11、鈕上緣 6→3；sheet 多 class v8fx。量：375×548 剩 5 px（照舊是整間店）、390 48、430 303、360 34
- [x] 截圖看過（shots/v1、v2）：帶籤那張最後翻、小提示框在籤上、星數下面兩行效果字；蓋著時那一行佔位（面板不跳）
- [x] R8 序章戰利品兩顆鈕：原因＝cardPanel 的 .btns 從匯入（7f85dc05f）起就沒有排版規則，.lb-btn 是 inline-flex 照字寬＝擠左邊（藏家送的「收進唱片櫃」一顆鈕也一樣）。
      style.css 加 `.lb-sheet.one .btns{display:flex;gap:8px;margin-top:12px}`、鈕 flex:1 1 0；四尺寸量過兩顆平分整列（probe-pro：390 179+179、375 172+172、430 199+199、360 164+164）
- [x] R8 recap.js：clashOf 帶 log.tag、v8Of（字照 content.v8.ui chip／tag／signLine＝duel.js v8Ct 同一套）、rowsOf 多 v8；詳情 v2 數字後面 .v8c、簽名那一行 li.v8s（翻面那句前面）；列表扣分後面 .v8c（簽名寫籤名）；duel.css .dl-rc .v8c 樣式
- [x] e2e-lib（共用）：seedRun 預設 seen 加 tip_v8tag:true（種好的存檔＝老手；小提示現在真的等點、它在時收不走，會卡住只想過戰利品的舊測試）；
      新 tipAway(page)：這一列有帶籤、還沒看過才等它（最多 1.2 秒），出了停 1.4 秒再真點泡泡；passLoot 翻完後先 tipAway（e2e-prologue 新帳號、e2e-v8 U14 照真的走）
- [x] e2e-v8：U4 改新順序（翻開當下出、老闆那句在後；拿掉「先等吐司」那段）、U14 小提示改看到第 5 次（≥1.6 秒）才點（原本 0.8 秒就點＝READ_MS 內不算、會變成對決裡再出一次）、
      新加第三部分 runSize3：U15–U19、U19b（V8_ONLY 可單跑；頁面紀錄器 U3REC 記翻牌／pop／小提示／click 的時間）
- [x] 跑新測項 390×664：U15–U19b 7/7 通過（截圖 scratchpad v8/u3/shots/e2e：tip、loot、chest、recap-list／first／sign、prologue-loot 看過）
- [x] check-content、lint-copy、tutorial.test（509837／0）、check-covers 通過
- [x] engine.test 3078420／0、t8.sh 過（v8 關逐位元相同）
- [x] e2e-v8 四尺寸全部 100/100（含 U15–U19b×4；那時 U20 起還沒加進來）；e2e-loot 14/14、e2e-recap 25/25、e2e-fb1 26/26（兩尺寸）
- [x] 截圖看過 375×548：loot（兩行效果字、整間店還在）、recap-list、recap-sign、prologue-loot（兩顆鈕平分）
- [x] e2e-v7 92/92、e2e-duel 121/121（兩尺寸）、e2e-prologue 四尺寸各 58/58（log：scratchpad v8/u3/logs）。全部一次過，沒有重跑
- [x] 交件（SubagentHandback）。沒動：index.html 快取版本號、PROJECT_MEMORY.md（主線提交時處理）

## 我的裁定（照 CLAUDE.md 裁定權下放；可逆）

1. R2「它還在時收不走那張」：tutorial.js firstTime 加 o.hold。小提示在的時候，真人的 click（isTrusted）一律吃掉（不只那張牌：頂欄、別張也一樣，先點掉它）；
   點掉它的那一下（pointerdown）帶出來的 click 也吃掉（800 ms 內第一下）＝點「收這張」只會收掉提示、不會順手收牌，要再點一次。
   自動玩、測試的 el.click()（isTrusted false）不管：jsClick 照收，小提示 'gone'、沒算看過＝對決開場那則備援照舊會出（真的沒看到）。
2. 「出現後 READ_MS（1.2 秒）內的點擊不算」對所有速度都成立（不只 ?fast=1）：pointerdown 照聽、不收；那一下的 click 照吃。鍵盤 Enter／空白／Esc 1.2 秒後等於點一下。
3. 時間：帶籤那張排最後，跟前一張翻開隔 tagWait 650 ms（一般翻牌間隔 150、寶箱 350）；籤 pop 420 ms（峰值 1.55 倍、左下角為軸，白光圈）；pop 完才出小提示（一般速度約翻開後 0.43 秒）。
   ?fast=1 全部除 4、動畫加速減半（ms() 照舊）。GUARD 300 ms 是真的毫秒、不照速度縮（人手反應的保護）。
4. 老闆第一次那句（firstLoot）：原本的錢條等候照舊，另外再等小提示（S.tipPend 或 softOn('tip_v8tag')）收掉才說；小提示一列只送一次（S.tipAsked）。
5. 效果那一行：字由 ui.js host.v8Line → v8InfoTag(id, {from:'reward'}).line（＝唱片資訊那一行同一句；引擎棒 R5 改簽名那句會自動跟著）。蓋著時先佔位（visibility:hidden）、
   這一列每格多一個撐開的空格讓三顆「收這張」對齊；矮螢幕（≤600 高）有籤那一列收緊幾處間距，375×548 不會把店收成對決那條（量過剩 5 px）。
6. 寶箱同一套（autoFlip 共用；寶箱一開始就翻開的那條也走 whenAllUp 出小提示）。切磋那列沒有籤（照舊）。
7. 這場紀錄：列表扣分後面一顆小籤（首版／近全新寫加減；簽名只寫籤名，列表一列放不下整句）；詳情數字後面那顆跟結果框一樣（10px、白底細框、字色照籤），
   簽名剋中那一行放在補充句裡、翻面那句前面（＝結果框的順序）。字全照 content.v8.ui（chip、tag、signLine），不另外造字；log 沒有 tag＝一字不變。
8. 序章兩顆鈕：原因是 `.lb-sheet.one .btns` 從匯入（7f85dc05f）起沒有排版規則；只加 CSS（flex 平分、gap 8、上緣 12）。副作用：藏家送的「收進唱片櫃」一顆鈕變整列寬（看過，合理）。
9. e2e-lib：seedRun 預設 seen.tip_v8tag＝true（種好的存檔＝老手；要測的傳 false）；passLoot 先 tipAway（這一列有籤、沒看過才等，看 1.4 秒再真點泡泡）。
   e2e-v8 U4 改新順序、U14 改成看到第 5 次（≥1.6 秒）才點小提示——這兩條是照新規格改期待，不是放水（舊的「先等吐司」順序本來就是 R2 要拿掉的）。

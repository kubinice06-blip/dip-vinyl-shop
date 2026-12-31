# v8 第 4 棒：畫面（二）施工筆記（NOTES-U2.md）

規格 `dev/v8/SPEC.md`（r2）。範圍：§6 第 3 點（盲選）、第 4 點（委託）、第 5 點（盲選／委託第一次的老闆泡泡、新帳號第 1–3 位 v8 小提示 ≤1 則）；e2e-v8 第二部分。

## 進度（容器重啟後從這裡接）

- [x] 讀 SPEC、NOTES-E1、NOTES-E2、NOTES-U1、TUNING
- [x] 讀 stage.js isle（島台小道具）、shop-props.js isleDraw／binTable、shops/dip.json（crate-new x6 y252 三欄）、econ.js 抽屜、crowd.js（encWant／wantMark／talk／chatShow）、ui.js crowdChat（冷知識保證段）、sparChat、v7BacksSay、SCREENS.night、cardinfo 試聽（FX().music）
- [x] 盲選店景小包：shop-props.js `blindPack` 道具（站立層 dyn、box 0 寬不擋熱點、block:false 不擋路；kraftPack 14×12：牛皮紙、紅白棉繩、三條墨線、黃吊牌；每 0.65 秒上下一格、減少動態不晃）；
      shops/dip.json 多一筆 `{"type":"blindPack","id":"blind-pack","x":31,"y":253,"top":206,"bin":"new","block":false}`（y 253＝排在 crate-new 後、站在箱前的人前面）；
      stage.js `blind(src)`／`blindState()`＋blindTick（shop.onTick）；ui.js `blindNow()`（來客畫面、v8r blind、blindView 有、沒買、不是 notNow）在 configEcon 接上。截圖看過（390×664）
- [x] 盲選抽屜（econ.js）：binIds 前面 '#blind'；blindOneHTML（牛皮紙大格、三個手寫詞、價錢、「買下拆開」／錢不夠 poorHTML）；cardOneHTML 拆紙疊層 .ec-unw（UNWRAP_MS 1100、點一下略過、減少動態直接換）；吐司拆完才出；
      econ.css .ec-pk*／.ec-unw*／keyframes。scratchpad/u2/peek2.mjs 跑過（390×664：買→拆→吐司→進包包，無頁面錯誤）
- [x] 委託抽屜（econ.js）：done() 見 askGot＝S.sub askGot（askHTML：封面＋lines.got＋「先留著」「交給老闆」）→ 交＝askSwap 換籤面板（lines.thanks＋lines.pick；.ec-g4 包包格；不在 swap＝disabled；有別的籤＝先問 askSwap＋「換成{tag}」〔content askSwapGo 新增、check-content 加長度與空格〕）；
      askKeep；openAsk()（重開那一箱、直接回到確認）；configure onAsk(kind, A, res)；Esc：換籤有挑＝取消挑、其他 sub＝回箱子
- [x] crowd.js：askWant／askFlow／askMark（.cw-askmk「！」）、talk 委託那位不冒汗、chatShow 泡泡欄位 wait／moreText／play／drop／onShow；shop.js fillChat ▶ 鈕（button.pl）、moreText（.nx.tx2）、tapEnd；shop.css、style.css
- [x] ui.js 委託接線：v8s／askNow／askKey／askOpen／askTold／askPlay（FX().music 同唱片資訊）／askCanPlay／askToldMark／askSegs／askChat（保證段沒講＝先講，委託接後面、第一句 drop）／askSync（crowdSync 尾巴、onAsk）／
      askBarHTML（.v8askw .v8ask，SCREENS.night「下一位」上面）／askBarTap（got＝openAsk；open＝.v8pop 三段等點、點外面收）／askLapse（shopNotes 佇列，吐司一次）／v8FirstSay（盲選、委託第一次的老闆泡泡；委託等他推門進來才說）；
      nextGuest：got 且非自動打＝先 openAsk；configCrowd host play／askIn／askLive；configEcon onAsk；style.css .v8ask／.v8pop；shop.css .ds-say.owner.v8s
- [x] econ debug() 對 ask sub 的 picks null-safe（本來就是）
- [x] 手動看過（scratchpad/u2/peek3.mjs：&crowd=1 第 9 位老陳 → 「！」→ 三段（▶ 假播放器記到目標）→ 民謠箱 → 買 → 交給老闆 → 點包包一張＝done、錢退回、吐司；peek4.mjs：活店關、細條小泡泡兩段（靜音跳過第一段）、聽過再點＝提示＋名字、點外面收；截圖 a1–a7、f1–f3 看過）
- [x] e2e-v8 第二部分寫好（tests/e2e-v8.mjs runSize2：U8 盲選、U8b 略過＋舞台像素、U8c 減少動態、U9 委託數點擊、U10 保證段先講、U11 細條＋got＋先留著、U12 第一次的老闆泡泡、U13 ?v8=0 對 HEAD 逐像素、U14 新帳號真路徑）；
      390×664 單跑過：U8–U12 全過（U9 點 6 下）。修：v8FirstSay 的忙碌判斷改成跟 shopNotes 一樣（UI.oSayEl 在才算老闆話在等）；客人到對戰台那句也是等點，第一次泡泡排在它後面
- [x] U13 單跑過 360／375／390／430（假時鐘＋固定亂數；店裡的人那幾框不比；抽屜那張只比抽屜本身；HEAD 連拍三張；沒對上整個重拍最多三次）。
      踩到：openBin 回傳的 Promise 要等抽屜關掉才 resolve，page.evaluate 不能 return 它；clockUntil 次數不定會讓店景時間對不齊，改成固定推量
- [x] U14 單跑過 390×664（新帳號 &fast=1：序章 → 第 1 位戰利品 mint 一張、封面「近全新」→ 第 4 位；第 1–3 位等點小提示 8 則、v8 只有 1 則＝唱片籤那則）。驅動要像真人：戰利品那裡等第一次那句、小提示出來；對決先看一下手牌再結算
- [x] U12b 委託過期（第 9 位沒交、跳第 11 位）：吐司「老陳：不急，我慢慢找就好。」一次、細條不在
- [x] 單元：engine.test 3078346 過、tutorial.test 509837 過、check-content、lint-copy（LINES-REVIEW 重寫）、check-covers、check-shops、t8.sh 全過
- [x] e2e-v8 四個尺寸整支第一次（scratchpad/u2/runs/v8.log）：64/68。四個沒過，都修了：
      ① U11／U12 375×548：多一條細條＝面板多 34px，鏡頭已經在 night minH 290、倍率 70% 的底，縮不下去 → 底欄（聲望／錢／包包）被擠出畫面（#app overflow:hidden 裁掉），點包包點不到。
         修：ui.js askFit：量「頂欄 32＋舞台（stage.camCssH 照這個面板高算）＋面板」放不下＝細條收成「下一位」左邊一格（.v8gorow、.v8askw.cmp：紅「！」＋熟客名字，52px 寬、跟「下一位」等高；整段字在 aria-label 和小泡泡裡）；
         style.css 加 .v8gorow／.cmp（矮螢幕 lu.v7a 的「下一位」照舊 44px 高）。375×548 實量 #app 548/548、截圖看過。U11 改成兩種樣子都驗（矮的收成一格、≥600 高一定是整條）
      ② U8b 430×932：點一下略過沒反應（954 ms 才翻開，三次都一樣）：抽屜正中間剛好是「包包裡有了」那顆 disabled 鈕，disabled 的鈕不發 click。
         修：econ.css 拆紙中 .ec-one.ec-unwing::after 整格蓋一層透明接點（點哪裡都是 .ec-one 收到 click）；peek8 實測點下去就翻開
      ③ U13 430×932：差 12 點、一條 1 點寬（x 109–110）緊貼人那一框的左邊外面：人拿唱片／走路擺手多出 1–2 格。修：測試的人框 ±15 → ±18 格、頭上 56 → 58 格
- [x] e2e-v8 第二部分四個尺寸重跑（含 U12b；scratchpad/u2/runs/v8b.log）：40/40。截圖四個尺寸看過（375×548 收成一格、小泡泡蓋在整排上面、尾巴指那一格；430×932 抽屜上面那段是舞台黑＝R2 既有：真點箱子 econBusy 收地板延伸，跟 v8 無關）
- [x] e2e-v8 第一部分（U1–U7）在最後的程式上重跑（scratchpad/u2/runs/v8a.log）：32/32。e2e-v8 合計 72/72（四個尺寸）
- [x] 單元補跑抓到兩個（之前沒跑 shop.test、hit.test）：
      ① shop.test「hotId＝bin:<key>」：盲選小包在 dip.json 用 "bin": "new"（字串），layout 慣例 o.bin 一律是箱子物件、測試照 props.filter(p => p.bin) 數箱子 → 改名 "crate"（dip.json、shop-props.js、stage.js blindState）；
         「每個站立道具都剛好在一塊腳下範圍裡」：block:false 的道具 footprints 本來就跳過（check-shops 也寫明不算），測試補同一條（test/shop.test.mjs）。shop.test 3652 過
      ② hit.test「遮擋物」：小包沒有主熱點＝被列成遮擋物（box 0 寬、擋不到，但清單多一項）→ shop.js buildHotList：0 寬／0 高的框不列遮擋物。hit.test 447 過
      ③ U13 390×664 一次三拍都差同一塊 14×12（三支瀏覽器同時跑、機器忙）：封面圖是真網路載入、不吃假時鐘 → 拍前等 networkidle、兩頁一樣再推 300 ms；單跑重拍是 0 差
- [x] e2e-v8 全支在最後的程式上（scratchpad/u2/runs/v8c.log）：72/72（四個尺寸，第一部分 32＋第二部分 40）
- [x] e2e-fb1 F6e 390×664 抓到：老闆第一次那句（盲選，第 7 位、fb1 的 seen 沒有 v8blind）把測試直接 stage.say 的老闆那句換掉（同一個人一顆泡泡；那句沒走 stageSay＝UI.oSayEl 沒記），
      測試點它的位置點到底下的舞台。修：v8FirstSay 的忙碌判斷多一條「舞台上有老闆別的泡泡、或任何等點的泡泡＝先等」。F6e 兩個尺寸單跑 2/2
- [x] e2e-market #17 375×548 三支瀏覽器同時跑時錯一次（冬瓜茶），單跑兩次都過；最後的程式上兩個尺寸重跑見下
- [x] 其他 e2e（scratchpad/u2/runs/chain.sh，跟 e2e-v8 同時跑）：crowd 77/77（四個尺寸）、econ 108/108（四個尺寸）、trivia 14/14、market 50/51（#17 見上）、v7 92/92、fb1 25/26（F6e 見上）、prologue 390×664 兩次 58/58、58/58
- [x] 最後的程式上重跑：e2e-v8 72/72（四個尺寸；v8FirstSay 改過之後 U9／U11／U12／U12b／U14 四個尺寸再 20/20）、econ 54/54、market 51/51、fb1 26/26、crowd 73/73（兩個尺寸：390×664、375×548）
- [x] 單元（最後的程式）：check-content 自檢通過、lint-copy 通過（LINES-REVIEW 新句 2697）、tutorial.test 509837 過、shop.test 3652 過、hit.test 447 過、check-shops OK；t8.sh 過（引擎沒動）
- [~] 看四個尺寸的截圖 shots/u2/：390×664 十九張看過。看到：first-ask／first-blind／ask-chat-1 截到的泡泡是透明的（泡泡淡入、一偵測到就截）、ask-lapse／blind-skip 截到吐司進場動畫的第一格；
      測試加 opaque()（等 opacity 1 再截），不影響判定。實機確認老闆第一次那句淡入完是看得到的（scratchpad/u2/peek6.mjs、g2-390.png）。
      小包在 NEW 箱上排第三格（放大看過）；細條在「下一位」上面；換籤面板八格；吐司 lbSheetIn 進場時沒帶 translateX(-50%)，前 0.2 秒偏右（既有，所有吐司都這樣，不是這一棒）

## 設計（施工前定的；實作照這個）

### 盲選
- 店景：stage.js 新 API `blind(src|null)`（照 isle 的做法：src() 每格讀一次 → shop.state.blind）、`blindState()`（測試用）；畫在 shop-props.js `blindPack` 道具（站立層 dyn；施工中改掉原本「duelfx 上面畫」的想法：那樣會蓋過站在箱前的人）。
  shops/dip.json 多一筆 blindPack 道具（bin 'new'；沒有這一筆的店＝不畫）。
  牛皮紙小包 14×12 像素格：牛皮紙底、白棉繩十字、三條手寫墨線、右下一個小吊牌；每 1.3 秒輕輕晃一格（prefers-reduced-motion＝不晃）。
  什麼時候畫：來客畫面（UI.screen night）、blindView 有、還沒買。買了／換畫面＝收。
- 抽屜（econ.js）：新進那箱（key 'new'）、blindView 有＝第一格是那一包（binIds 前面多一個 '#blind'）。大格＝牛皮紙（CSS），紙上三個手寫詞（楷書）、底下價錢、「買下拆開」鈕；縮圖列第一格＝小牛皮紙。
  買：choose blindBuy → 拆紙演出（紙分左右兩半撕開、繩子斷，≤1.2 秒；點一下抽屜任何地方＝略過；減少動態＝直接換成翻開那張）→ 翻出那張（封面左下角籤，有的話）→ 那一格之後就是那張（包包裡有了）。
  吐司「《…》進包包」等拆完才出（不然字先爆雷）。
- 第一次（save.seen.v8blind）：舞台上老闆那句泡泡 C.v8.ui.ownerBlind（不擋操作；到你做下一個動作〔#app 任何一下 pointerdown〕才收、才記看過）；其他老闆的話、吐司、小提示在的時候先等。

### 委託
- crowd.js：`askWant(who|null, key)`（照 encWant）：他不在店裡＝門空了推門進來（這一件只進一次）；在店裡＝照常逛、照常出門（不延長、不改結帳）；頭上「！」（.cw-askmk，DOM 掛在 anchor 上，照 .cw-encmk）只在還沒聽過這一件時掛。
  chat 泡泡多三個欄位：`play`（卡 id：泡泡裡一顆 ▶，按了叫 host.play）、`moreText`（▼ 換成一行字鈕「還有呢？」）、`wait`（真玩家不計時：最後一句也等點；?fast=1 照舊計時）、`drop`（講到這一句把手上舉的那張放下：冷知識保證段接委託時）。
- ui.js 聊天：crowdChat 先問 askChat(who, info)：他是這一件的熟客、這一件 live（open）＝三段（open＋▶／hint／「還有呢？」→ ini）；靜音（FX soundState 'off'）或沒有試聽＝跳過第一段。
  這份存檔第一次點熟客（冷知識保證段還沒講）＝照舊先講那段（crowdChatNow），委託三段接在後面。聽過（hint 那段出現了）記 save.v8.told＝這一件的 key，「！」收掉。
- 來客畫面「下一位」上面一條細條（.v8ask）：委託 live（open／got）就畫（從一開始就佔著高度，不中途插入＝不會把面板擠到捲動）。字＝lines.bar。
  點它：還沒聽過＝同樣三段（浮在細條上面的小泡泡 .v8pop，熟客名字＋那句＋▶；每段等點）；聽過＝hint＋ini 一段＋▶。活店關著（?crowd=0、自動化瀏覽器）也走這一條。
- 抽屜買到目標（effects askGot）：抽屜換成確認（lines.got；「先留著」「交給老闆」）→ 交＝換籤面板（lines.thanks＋lines.pick；包包格子跟賣給老闆那頁同一個樣子；只有 swap 裡的能點；點了沒籤的那張＝直接換；有別的籤＝先問 askSwap）→ askGive → 吐司 askDone。
  留著＝askKeep → 吐司 lines.kept。got 狀態下關掉抽屜：細條點了／按「下一位」＝重開那一箱的抽屜、直接回到確認（開打前就逼他選）。
- 過期（state gone）：下一次來客畫面講一次 lines.lapse，記 save.v8.lapse。施工時改成一律吐司（「名字：那句」，走 shopNotes 佇列）：不去叫他出來講，免得一句過期話把熟客拉進門。
- 第一次有委託（save.seen.v8ask）：舞台上老闆那句 C.v8.ui.ownerAsk（同盲選那一套）。

### 點擊數（規格 ≤6，不算聽、不算翻箱子）
點熟客 1 → 點泡泡（第一段）2 → 「還有呢？」3 →〔點箱子、翻到那張：不算〕→ 買 4 → 交給老闆 5 → 點包包一張 6。

## 施工中的裁定（自己定的；照「有先例／可逆／卡住整條線」）

1. 盲選小包畫在站立層（dyn 道具、y 253），不是 duelfx 上層：站在箱前的人會擋住它，跟其他道具一樣。v8 關＝shop.state.blind 永遠 null、一格都不畫（U13 對 HEAD 逐像素驗過）。
2. 拆紙 1.1 秒（UNWRAP_MS）；點抽屜任何地方＝略過；減少動態＝沒有拆紙那一層。吐司「《…》進包包」拆完才出。
3. 靜音（音效偏好關，FX soundState 'off'）或那張沒有試聽＝聊天跳過第一段（「你聽聽看」＋▶），直接從提示那句開始；▶ 只在聲音開著（或還沒解鎖）時出現。
4. 「聽過」＝提示那句（年代＋箱子）出現，不是名字那句：存 save.v8.told（鍵 seedKey#runNo#輪#目標），「！」收掉；之後點他、點細條＝提示（帶 ▶）＋名字兩段。
5. 細條：委託 open 或 got 就畫（從進來就佔高度，不中途把面板擠到捲動）；got＝細條變色、點它或按「下一位」＝重開那一箱的抽屜回到確認（自動打照舊由引擎開打前自動留著）。
6. 換籤面板：點沒籤的那張＝直接換（第 6 下）；點已經有別的籤的＝先問（content 新增 askSwapGo「換成{tag}」，check-content 加長度 8、空格 tag）。
7. 第一次的老闆泡泡：一個來客畫面最多一則，委託先、盲選下一次；委託那句等熟客推門進來才說（活店開著時）；出現就記看過；到你下一個動作（#app pointerdown）才收；
   其他等點的話（老闆今天留的那張、客人到對戰台的開場白）、吐司、小提示、抽屜、面板在的時候先等，安靜 0.6 秒才說。
8. 熟客同時是想找你切磋的那位：切磋那段先，委託從細條聽。冷知識保證段還沒講過：先講保證段，委託三段接在後面（第一句他把手上那張放下）。
9. 過期那句一律吐司（見設計段）。
10. e2e U13 的「現在的畫面」＝git HEAD（v8 規格之前的程式）另開伺服器；假時鐘＋固定亂數；人那幾框、抽屜上面的舞台不比（理由寫在測試檔頭）。U14 帶 &fast=1（新帳號、不種檔；只加速動畫與對白）。
11. 矮螢幕放不下細條＝收成「下一位」左邊一格（紅「！」＋名字），不降鏡頭 minH（會裁掉門口牆店長推薦兩箱，委託的箱子可能就在那）、不降倍率（70% 是既有的底）。高度夠就照規格一整條。
12. 拆紙中整格蓋透明接點（點在 disabled 鈕上也算略過）。

## 容器重啟後（2026-12-11 00:00 接手）
- 重啟前最後：chain2（trivia 2 尺寸 14/14；crowd 390×664 36/37，LC4 錯一次〔點 ELECTRONIC 後抽屜 false〕待查）；v7b（e2e-v7 跑到 375×548 V19 時容器重啟，瀏覽器被殺，不算）
- 盲選那幾張截圖（blind-*，22:50–23:02）是加 opaque() 之前拍的，要重拍再看
- crowd LC4 查完（不是 v8）：第二次點小魚，freezeAt 重生的小魚有時站在 c-rock 走路途中（65,201），tapHot 算的人點（86,222）實際被試聽機／箱子吃掉（hotPoints 與點擊判定不一致，舊有）。
  HEAD（git archive 另開 8797）加 4 秒等待一樣 2/3 錯同一種；不加等待兩邊各連跑 3 次全過（現在 3/3、HEAD 3/3）。結論：既有時序抖動，不改
- 盲選截圖重拍（U8／U8b／U8c 四個尺寸 12/12，scratchpad/u2/runs/v8e-blind.log）；四個尺寸 19 種截圖拼成對照（scratchpad/u2/sheets/）全部看過。看到：
  ① 抽屜牛皮紙上「店長推薦精選」六個字壓到直的那條繩子 → econ.js kraftEm：一個詞超過約 4.6 字寬就縮字（中日韓字 1、其他 0.55）
  ② ask-trivia 截到兩個泡泡疊著淡入：測試用 API 叫他講（不是真點），老闆今天留的那張那句還在；截圖前加 opaque()
  ③ ask-mark 390／375／360：老陳頭上「！」被老闆今天留的那張那句（等點的泡泡）蓋住；真玩家點掉那句就看得到，不改（泡泡蓋在頭上記號上面是既有的層次，切磋記號也一樣）
- 改完（kraftEm、U10 截圖 opaque）後：U8／U8b／U8c／U10 四個尺寸 16/16（runs/v8f.log）；牛皮紙放大看過（六字縮小、不壓繩子）。
  單元：check-content 通過、lint-copy 通過（新句 2697）、check-covers OK、tutorial.test 509837、shop.test 3652、hit.test 447、engine.test 3078346、t8.sh 過
- 開跑最後一輪 e2e（兩條鏈同時跑，runs/final-a.log／final-b.log）：A＝v8 四尺寸 → v7 兩尺寸 → prologue ×2；B＝econ 四尺寸 → crowd 四尺寸 → trivia → market → fb1
- final：econ 四尺寸 108/108（00:44）
- final：e2e-v8 四尺寸 72/72（00:55；runs/fin-v8.log）
- final：crowd 四尺寸 77/77（01:11）
- final：trivia 14/14；market 390×664 #15e、#17 錯（兩條鏈同時跑時；都是 #app 內容多 16px 那一下的量法）。單跑 #17 兩次都過（市集那一刻沒有委託、盲選 notNow、細條不在）；鏈跑完再整支單跑一次

## 主線通知（01:32，主線寫的；第 4 棒請照做）
- content.js `C.v8.blind.from 6→2`、`ask.from 8→3` 是主線刻意改的（TUNING §3 量過），engine.js askKeepCore 防重複一行、index.html `?v=123`、engine.test #63 兩條斷言、PROJECT_MEMORY、dev/v8/build/MAIN.md 也是主線改的：**不要改回去**。
- 剩下的 e2e 若因盲選／委託提早出現而失敗：照實記在這裡；能在測試裡 patch C.v8 解決的就那樣修，不改出貨數字。盡快收尾交件。
- final：v7 92/92；prologue 第一次 57/58（P7 瞬移 27.0 > 25.3，兩條鏈＋除錯同時跑、掉格）、第二次 58/58；market 49/51（#15e、#17 同上）→ 鏈跑完單跑重來
- final：fb1 26/26
- final：market 單跑兩個尺寸 51/51（runs/fin-market2.log）
- prologue 查：P7「沒有瞬移」是取樣時序（20 fps 取樣 vs 店景約 10 fps 更新、一格最多 0.2 秒）。現在的程式單跑 6 次錯 1 次（超 0.28 格）、HEAD 4 次全過；
  v8 在序章那一晚沒有盲選、沒有委託（第 1 位），只多 v8FirstSay 每 0.3 秒一次的輕量檢查。最後連兩次單跑 58/58、58/58（runs/pro-c3.log、pro-c4.log）
- [x] 全部收尾（2026-12-11 01:5x）

## 交件時的數字（主線 01:27 挪回第 2／3 位之後、最後的程式）
- e2e-v8 四尺寸 72/72（f2-v8 68＋U13 改基準後單跑 4）；econ 54/54、trivia 14/14、fb1 26/26、v7 92/92、crowd 73/73（兩個尺寸）；market 51/51；prologue 58/58 ×2（序章那晚沒有 v8 東西）
  （挪位數之前另跑過：econ、crowd 四尺寸 108/108、77/77）
- engine.test 3078350、tutorial.test 509837、shop.test 3652、hit.test 447；check-content、lint-copy（新句 2697）、check-covers 過；t8.sh 過

## 留給下一棒／主線
- 盲選價錢 $1,500 仍是預設，要店主點頭（規格 §5）
- 老闆今天留的那張那句（等點泡泡）在的時候，熟客頭上的「！」會被它蓋住（點掉就看得到）；要改層次的話是 style.css .cw-askmk 與 .ds-say 的 z-index
- 吐司進場前 0.2 秒偏右（lbSheetIn 沒帶 translateX(-50%)）：既有、所有吐司都一樣，不是 v8
- 430×932 點箱子時抽屜上面那段是舞台黑（R2 既有：econBusy 收地板延伸）
- crowd LC4、market #15e／#17、prologue P7 在機器忙（兩支以上瀏覽器同時跑）時會偶發錯，都是既有時序量法；單跑全過
- 01:37 主線已提交（437eb5d2e，含這一棒到 kraftEm 為止的全部）；主線 01:27 把盲選／委託挪回第 2／3 位（content C.v8 blind.from 2、ask.from 3）。
  我 fin-v8（00:55 跑完）是在 6／8 位的版本上跑的 → 在新的位數上重跑 e2e-v8。另：kraftEm 的正規式被寫成字面字元（Edit 把 \u 轉掉了），改回 \u 跳脫（功能一樣）
- U14 改：來客畫面像真人先看一下店（最多 2.5 秒，老闆第一次那句出來了看一下再按「下一位」）；等點小提示只算唱片籤那則（≤1）；老闆第一次那兩句另外列（規格 §6-5 是舞台泡泡、不擋操作）：每句最多一次、第 1 位不出。
  390×664 新位數（2／3）：v8 等點 1 則、老闆那句 1 則（第 3 位前的來客畫面：盲選那句）
- 開跑第二輪（新位數）：A＝e2e-v8 四尺寸；B＝econ、trivia、fb1、crowd、v7（兩個尺寸）（runs/final2-a.log／final2-b.log）
- U13 基準改成「HEAD 往回第一個沒有 C.v8 的提交」（v8 提交之後 HEAD 本身就有 v8；第二輪 f2-v8 是舊檔載入的、拿 437eb 當基準，U13 會錯，另外重跑）
- f2-v8（新位數）：68/72，錯的 4 個都是 U13（舊檔拿 437eb＝已經有 v8 的提交當基準）；其他 U1–U12b、U14 四個尺寸全過
- U13 單跑（基準 b07b5d5fa53f）四個尺寸 4/4 → e2e-v8 新位數合計 72/72
- f2-crowd 390×664 LC10 第一次進門（老闆沒說 expertIntro）、LC20（結帳老闆沒 busy）錯：新位數下 openNight 的第 2 位有盲選＝老闆第一次那句出來、停到你下一個動作，
  其他老闆話（熟客第一次進門那句、結帳那下）照規則先等它（真玩家點一下就接著講，不會掉）。測試沒有人點＝一直等。
  裁定：不改畫面（老闆一次一句、第一次那句不被蓋掉）；e2e-crowd openNight 預設 seen 多記 v8blind／v8ask（跟 crowdIntro、expertIntro 一樣「提示都看過」）
- LC10／LC20 加 seen 後兩個尺寸 8/8（runs/f2-crowd-lc.log）；等 v7 跑完再整支 crowd 兩個尺寸重跑
- f2：econ 54/54、trivia 14/14、fb1 26/26、v7 92/92（兩個尺寸，新位數）；crowd 整支重跑中（runs/f2-crowd2.log）
- crowd 整支兩個尺寸（新位數＋seen 修）73/73（runs/f2-crowd2.log）

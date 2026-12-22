# v8.2 畫面棒 U5（盲選兩包＋籤當下有感＋簽名那行）施工筆記（NOTES-U5.md）

權威：`MAIN.md` 第三輪（v8.2）S1–S6 → 第二輪 R1–R8 → `SPEC.md` r2。依據：`VERIFY2.md` 第 5 段、scratchpad `v8/rev2/BUGS.md`（C、D、F、L）、`NOTES-E4.md`「給 U5／U6」。
範圍：econ.js／econ.css（新進那箱抽屜、拆開演出、吐司）、shop-props.js／stage.js（店景小包）、duel.js、recap.js、content.js 的 C.v8.ui 字、tests/e2e-v8.mjs（U25–U29）。
不碰：U6 那棒（第一次的話排程、醫生攤、委託聊天）。

開工：HEAD 229a1c20c，工作區有 E4 的未提交改動（engine.js、content.js、test、check-content、TUNING、NOTES-E4）。

## 進度（容器重啟後從這裡接）

- [x] 讀 MAIN S1–S6／R1–R8、SPEC、VERIFY2 §5、BUGS C/D/F/L、NOTES-E4；探針 scratchpad v8/u5/probe-blind.mjs 拍了改之前的抽屜（只畫第一包）
- [x] 1 content C.v8.ui 字＋check-content（blindOr、blindBack、tagGot、askDone 帶 {fx}、ownerBlind 改兩包）；check-content 過
- [x] 2 econ.js／econ.css：兩包並排（二選一）、buy which、拆開吐司帶籤句、收回吐司、委託換籤吐司帶 fx；ui.js econ configure 加 v8Info（探針 375x548、360x640 拍過：兩包並排、不捲、買第二包＝收回吐司＋拆紙＋進包包吐司）
- [x] 3 店景兩包：ui.js blindNow 帶 n、stage.js blindTick／blindState、shop-props.js blindPack 畫兩包
- [x] 4 戰利品收下帶籤那張的吐司：本來寫在 loot.js（另出一句）→ 跟 ui.js finish 的「《…》進包包」重複兩句 → 改成 ui.js gotText（finish 那句的「《…》進包包」那段換成 tagGot；class keep long v8got），loot.js 改回原樣（git diff 空）
- [x] 5 duel.js v8Ct／bigOf、recap.js v8Of／clashOf（S6 flip）
- [x] 6 e2e-v8：U2／U8／U8b／U8c／U19 改期待（375x548 6/6 過）；U9 askDone 補 {fx} 期待；新 U25／U25b／U26／U27×2／U28／U28b／U29／U29b／U29c（runSizeU5，第五部分）375x548 全過
- [x] 7 截圖自看：探針 390x664／375x548／360x640／430x932 的抽屜（兩包並排、拆紙、買了）、店景兩個小包；e2e 第五部分 375x548 的 pair／poor／unwrap-tag／loot-got／ask-sign／sign-done 都看過（scratchpad v8/u5/shots、v8/u5/shots/e2e）
- [x] 8 全套測試：check-content、lint-copy（重寫 LINES-REVIEW.md）、tutorial.test（509837）、engine.test（3078486）、check-covers、t8.sh 過；e2e-v8 四尺寸全部測項第一次 171/180（U26／U29 量到第一個詞的框碰到價錢貼紙、U28b 按太快被抽屜 450 ms 擋連點，三項×三尺寸）→ 修好（兩包並排的詞靠左、字級 .12／.105、貼紙字 max(10px, .09)；U28b 等過擋連點）後 U8／U26／U28b／U29／U29b 四尺寸重跑 20/20；兩尺寸：e2e-econ 54/54、e2e-recap 25/25、e2e-duel 121/121、e2e-fb1 26/26、e2e-loot 14/14、e2e-v7 90/92（V13 兩個尺寸在整套裡「老闆那句 1.8 秒後還在」沒過；單獨重跑 390x664、375x548 都過＝同時有別的瀏覽器在跑時的計時問題，跟這一棒的改動無關）。logs：scratchpad v8/u5/logs

## 計畫（自己定的）
- 抽屜：binIds 前面兩格 '#blind0'、'#blind1'（還沒買）；在這兩格任一格時，大封面那一區改畫「兩包並排」（.ec-two）：左右兩張牛皮紙（各自三個詞、紙上價錢貼紙、下面各一顆「買下拆開」），中間直寫「二選一」（C.v8.ui.blindOr）；選中那格的紙描框（點紙＝選它）。
  買了＝只剩買的那一格（'#blind'＋索引，翻開那張；拆紙演出照舊），另一包從列上拿掉（老闆收回）＋一句吐司 blindBack。舊存檔一包（n＝1）＝照舊單包畫法。
- 吐司：盲選拆開帶籤＝「《…》進包包，−$1,500・{籤名}：{效果}。」（進包包那句照舊＋v8TagInfo 的 line）；沒籤＝只有進包包那句。委託換籤＝askDone「《{album}》換成{tag}：{fx}。」（跟整新 docMintDone 同一種寫法）；
  戰利品收下帶籤那張＝tagGot「《{album}》進包包・{line}」。效果句一律 E.v8TagInfo（簽名照 v8SignState；apex 照 UI.apex）。
- 店景：兩包都在時畫兩個小包（第二包在左後方、低一格），買了＝收掉（原本就是）。
- S6：duel.js v8Ct 與 recap.js v8Of 只在 tag.flip 時給簽名那一行；bigOf 拿掉簽名那條。

## 裁定（自己定的，照 MAIN 第三輪的精神）
1. 兩包並排只在「還沒買」時畫；買了＝列上只剩買的那一格（'#blind'＋索引）、照舊翻開那張的畫法；舊存檔一包的形狀（{pos,id,price,tag,bought:true}）＝照舊單包。
2. 買一包＝另一包收回的那句吐司（blindBack）在按下去的當下就出（不爆雷、不用等拆完）；進包包那句等拆完才出（原本的節奏）。
3. 盲選帶籤＝「進包包那句・唱片資訊那一行」（跟整新 docMintDone 同一種接法：用「・」接，不另起一句）；class long v8got（3.8 秒、長句平衡斷行）。
4. 委託換籤 askDone 改成帶 {fx}：「《X》換成簽名：這場王牌翻過了，剋中不再翻。」；fx 空的時候把「：。」收成「。」。
5. 戰利品收下帶籤那張：不另出一句，把收下時原本那句「《X》進包包」換成 tagGot（「《X》進包包・近全新：…。」）。放在 ui.js 戰利品 finish（gotText），舊的戰利品面板與寶箱也走同一條；loot.js 不動。
6. 效果句一律 engine v8TagInfo（econ 走 ui.js 給的 v8Info，apex 旗標照 UI.apex；戰利品走 v8InfoTag），簽名照 v8SignState，不寫死。
7. S6：簽名那一行（結果框、上一手那行、這場紀錄詳情）只在 tag.flip；簽名不再蓋「看穿」的章（bigOf 那條拿掉），真的看穿照舊蓋。
8. 兩包並排的三個詞靠左寫（第一個詞的尾巴不鑽到右上的價錢貼紙底下；四尺寸量過離貼紙 ≥10px）、字級 min(紙高 .12, 紙寬 .105)、貼紙字 max(10px, 紙高 .09)。
9. 店景兩包＝第二包畫在左後方（x −11、低 1 格、晃的節拍錯開）；blindState.rect 包住兩包。
10. ownerBlind 那句改成講兩包（「新進那箱有兩包盲選，挑一包，拆了才知道是哪張。」）；排程不動（U6 管）。

## 改了哪些檔（U5 這一棒）
- content.js（C.v8.ui：blindOr、blindBack、tagGot、ownerBlind、askDone）；tools/check-content.mjs（V8_UI 長度、洞）
- econ.js（兩包並排、buy which、吐司）、econ.css（.ec-two／.ec-pc／.ec-pk2／.ec-pkpr／.ec-or／.lb-toast.v8got）
- ui.js（blindNow 帶 n、econ configure 加 v8Info、gotText＋戰利品 finish 那句）
- stage.js（blindTick／blindState n）、shop-props.js（blindPack 畫兩包）
- duel.js（v8Ct 簽名只看 flip、bigOf 拿掉簽名）、recap.js（v8Of／clashOf flip）
- tests/e2e-v8.mjs（U2、U8、U8b、U8c、U9、U19 改期待；第五部分 U25–U29）
- LINES-REVIEW.md（lint-copy 重寫）

## 給主線／下一棒
- index.html 的快取字（?v=）沒動：主線收件時一起換。
- BUGS L（stalls.js）照分工留給 U6。
- e2e-v8 第五部分的 U27 一個尺寸跑兩頁（帶籤那包、沒籤那包），U28b 用的是活店關（crowd 關）的委託流程（openBin 直接翻那一箱）。

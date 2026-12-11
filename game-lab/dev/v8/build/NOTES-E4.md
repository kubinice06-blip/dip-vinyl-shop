# v8.2 引擎棒（E4）施工筆記（NOTES-E4.md）

權威：`MAIN.md` 第三輪（v8.2）S1–S6 → 第二輪 R1–R8 → `SPEC.md` r2。依據：`VERIFY2.md` 第 5 段、scratchpad `v8/rev2/BUGS.md`（C、D、F、L）。
範圍：engine.js、content.js 的 C.v8 與需要的資料、sim.mjs、test/engine.test.mjs、tools/check-content.mjs、dev/v8/build/rulers.mjs、TUNING.md。不改畫面檔。

開工：HEAD 229a1c20c、工作區乾淨（2026-12-11）。

## 進度（容器重啟後從這裡接）

- [x] 讀 MAIN（S1–S6、R1–R8）、SPEC、VERIFY2 §5、BUGS（C、D、F、L）、NOTES-E3、TUNING
- [x] 1 S1 委託目標插在箱子中間＋askLines 三段新順序＋content 各熟客三句＋test
  - [x] 1a 程式：v8AskSlot＋v8AskShelf splice；askLines 多 openMute／bar0；content askBy 八句（open 試聽＋年代、openMute、hint 箱子、ini）＋askBar0；check-content V8_ASKBY／V8_UI_HOLES（測試還沒補）
- [x] 2 S2 盲選兩包＋舊存檔一包形狀＋blindBuy 帶 which＋blindView＋策略照詞挑＋test
  - [x] 2a 程式：v8Facet 快取、v8BlindPick 兩包（三層挑法）、blindIds、blindCur 讀舊形狀、blindView packs＋alt 改寫（ui.blindNext）、choose blindBuy which／badPack／blindBack、v8BlindPolicy＋v8BlindWant、v8AskPick 跳過兩包；smoke 1,000 包：兩包三個詞至少兩個不同 1,000、最高那一色不同 1,000（測試還沒補）
- [x] 3 S5 第一次市集換一格成醫生（v8 開）＋doctorGoods 候選＝lineup＋聽膩／新到＋醫生那句半句
  - [x] 3a 程式：marketSession first 換 doc.first（'home'）→ doctor；doctorGoods cur.mint＝v8DocLineup＋worn＋lineupFresh；cur.pick 挑有亮鈕的（BUGS F）；mintQuote／marketAct mint 不在候選＝notOffered；content doc.first、ui.docLine；check-content（測試還沒補）
- [x] 4 S6 簽名翻面記 flip（log tag／st.last.tag）＋signLine 字＋v8SignState run 分支 encCarry＝done＋test
  - [x] 4a 程式：encoreStep via 'sign' 記 flip（log tag、st.last.tag＝clash 事件 tag、{t:'tag'} 事件）；content signLine「簽名：王牌翻面」；v8SignState run 分支 encCarry→done（測試還沒補）
- [x] 5 S4 量尺 W1 W2 W4 W5 W6（4:3:3 對 3:5:2）→ TUNING §5 v8.2
- [x] 5b test #61 改完（盲選兩包、R3 2,000 包兩包都驗、醫生候選＝v8DocLineup＋notOffered、parity 用 V8NODF、preview 去 flip）：186／0
- [x] 5c test #62（中間格、平均位置、三段線索、bar0、parity 用 V8NODF 建 run）46／0；#63（blindBuy 帶 which）39／0
- [x] 5d 新 section 64（S1 S2 S5 S6 專測）56／0；#63 盲選策略先算 want（策略邊挑邊買）
- [x] 6 全套測試：engine.test 3,078,486／0、tutorial 509,837／0、check-content、lint-copy、check-covers、t8 都過
- [x] 7 S4 量尺：e4（3:5:2）W1 −0.5／+0.3、W2 +2.5、W4 1.00／2.09、W5 19.5%；e4w433（4:3:3）W1 −0.5／+0.3、W2 +2.8、W4 1.00／2.09、W5 19.4% → 換 4:3:3；TUNING §5 寫好；換完 #61–#64、tutorial、t8、check-content、lint-copy 重跑都過

## 裁定（自己定的；可逆）

1. **S1 目標插哪一格**：`v8AskSlot(run, n, round)`，n＝那一箱插之前幾張。n ≥ 2＝第 1…n−1 格（插進去之後不是頭、也不是尾），hash01(v8Key('ask#slot#' + round + '#' + pos)) 均勻挑；n＝1＝第 0 或第 1 格（兩格都是頭尾，沒得選，照 hash）；n＝0＝第 0 格。不取補貨 rng（T8、#62「v8 開關架上只差那一格」照過）。key 帶 pos：同一件委託在補貨之後重新擺上架（v8AskShelf 只在它不在架上時擺）會換一格，這是好事（不會每一位都同一格）。
2. **S1 三段的字**：每位熟客 open＝「…你聽聽看，{dec}的。」（試聽＋年代）、openMute＝靜音／沒有試聽的第一段（只講年代、不提「聽」）、hint＝只講哪一箱、ini 照舊。三段各只講一件查得到的事（year、bin、artist），check-content 擋：open／openMute 要有 {dec}、openMute 不准有「聽」、hint 要有 {bin}。細條多一個 bar0「委託：{dec}的唱片」給還沒聽到第二段時用（聽過第二段＝askBar 照舊）。
3. **S2 兩包怎麼挑**：第一包＝原本那一包（同一條 key、同一條抽法：舊存檔沒買的重算出來第一包跟舊的同一張）。第二包 key 'blind2#pos'，從同一個池子挑，三層：① 最高那一色不同，而且年代或箱子詞也不同（三個詞至少兩個不同）；② 年代與箱子詞都不同（最高那一色一樣）；③ 都沒有＝隨便一張不同的。實測 1,000 個空檔全部落在第 ①（兩包最高那一色都不同），所以第三個詞改寫幾乎不會出現。兩包各自擲籤（key＋'#tag'）。
4. **S2 第三個詞一樣時寫什麼**：兩包最高那一色一樣、而且兩包的第二高那一色各自唯一又不同＝兩包第三個詞都改寫成「{第二高}其次」（ui.blindNext「{attr}其次」，例「冷門其次」）；第二高一樣或第二、三高同星＝不改寫（這時年代與箱子詞一定都不同：第 ② 層）。attr 照舊是最高那一色，改寫的另給 alt true、attr2。
5. **S2 舊存檔**：舊的一包形狀 `{pos, id, price, tag?, bought}`：買過＝讀成一包 `{pos, packs:[那包], bought:0}`（n＝1、sold）；沒買＝照現在重算兩包；壞的形狀＝重算。新形狀 `{pos, packs:[{id, price, tag?}×2], bought: null|0|1}`。
6. **S2 策略照詞挑（v8BlindWant）**：只看紙上讀得到的（第三個詞的那一色；改寫的看第二高那一色）：這一輪主力五張（mkMains）裡最高是那一色的張數少的優先（缺的那一色）→ 包包裡（不算王牌）那色少的 → 第一包。不讀拆開前的 id／籤。v8BlindPolicy 回 `{type:'blindBuy', which}`（策略照 shopPolicy 慣例邊挑邊買）。
7. **S5 換哪一格**：`C.v8.doc.first: 'home'`（店裡唱盤）。理由：第一個市集的樂歷 +15 錄音室那格照拿；店裡唱盤在這一趟不加戰力，讓位最不傷。飲料攤（回聲望）、倉庫（第一件免費配件）、挖寶與算命（第一個市集的互動）都不換。換在同一個位置（tiles 順序不變）。v8 關、沒有快照、tag 或 doc 沒開、doc.mint 不是 true、沒給 doc.first、newStalls 沒開＝原樣（t8 過）。check-content：doc.first 要在 fair.first 裡、不能是飲料攤、fair.first 本來不能有醫生。
8. **S5 候選**：`cur.mint`＝v8DocLineup（上場制那幾輪、run.lineup 在＝lineupOf；不然＝mkMains，市集在挑上場之前所以平常是這條）＋聽膩的（worn）＋這一輪新到的（lineupFresh），照這個順序、去重，濾掉不在包包／王牌／已經近全新。最多約 5＋聽膩＋新到張（實測第一次市集 5 張、包包 8 張）。不在候選＝mintQuote／act mint 回 'notOffered'（檢查順序：noStation → badAct → noSlot → doctorMax → badAct → mintMax → notInBag → ace → minted → **notOffered** → money；新的那條插在 minted 與 money 之間）。
9. **S5 醫生那半句**：`C.v8.ui.docLine`「要上場的也能整新。」（接在 fairLines.doctor「膩了就洗，新到的可以重壓。」後面；原句不動）。
10. **BUGS F（清潔墊預設那張）**：doctorGoods 的 cur.pick 改挑「有一顆亮的」：聽膩的能洗（錢夠、醫生動作還有）→ 新到的能壓（還沒壓過、這一趟還有額度、錢夠）→ 能整新的第一張（mintCan）；都沒有＝照舊（最膩那張｜第一張新到的）。只在 v8 整新開著時改（v8 關＝cur.pick 逐字）。畫面 docSel 照讀 cur.pick 就好。
11. **S6 flip 記在哪**：encoreStep 判定 via 'sign'（簽名剋中讓翻面成立）時，在那手 log 的 tag、st.last.tag、那手的 {t:'tag'} 事件各記 `flip: true`。clash 事件是 sum 的淺拷貝，所以 clash 事件的 tag 跟 st.last.tag 是同一個物件（view().last 也是同一個），一起有 flip。條件本來就成立（不是簽名讓它翻的）、王牌不在等翻面（idle／done／carry…）、同一場第二次簽名剋中＝不記。preview 沒有 flip（結算後才知道），#61 preview＝resolve 那格比較時去掉 flip。
12. **S6 v8SignState（包包、不在對決）**：照開打會怎麼建之外，run.encCarry 對得上這張王牌的翻面加成（give 一樣、不是 heal；startDuel 吃 carry 的同一條）＝'done'。#64 驗了跟開打之後那一場的狀態一致。
13. **S4 權重**：4:3:3 的 W1（−0.5／+0.3）、W2（+2.8、手數 3.82）、W4（1.00／2.09）都過＝照 MAIN S4 換成 4:3:3（content C.v8.tag.w）。W5 19.4%（3:5:2 是 19.5%，§4 是 20.0%）＝報告。改完不帶 --patch 跑一份，跟帶 patch 的逐值相同。細節 TUNING §5。toast 效果句沿用 v8TagInfo(run, C, k).line／.fx，不加新函式。
14. **測試**：#61、#62 的「同一個種子 v8 開／關架上一樣」改用拿掉 doc.first 的拷貝（V8NODF；第一個市集換醫生本來就會讓兩邊的市集不同）。#64 新增（S1、S2、S5、S6 專測，56 條）。

## 給 U5／U6（畫面接口）

**S1 委託（askView(run, C).lines）**
- 多兩句：`openMute`（靜音或沒有試聽時的第一段：只有年代）、`bar0`（細條還沒聽到第二段時：「委託：70 年代的唱片」）。
- 三段新順序：第一段＝`open`（帶 ▶ 試聽＋年代）或 `openMute`（`askCanPlay(A)` 不成立時）；第二段＝`hint`（**只剩哪一箱**，不再有年代）；第三段＝`ini`。
- ui.js `askSegs` 要改：現在「沒試聽＝跳過 open」會把年代弄丟，改成第一段一律出（`play ? L.open : L.openMute`）。聽過（told）那一支照舊從哪一段開始由畫面定，但年代那句要在（例如 told＝openMute／open 帶 ▶ → hint → ini）。`onShow: mark` 照舊掛在 hint（聽到哪一箱＝聽過）。
- 細條：還沒 told 用 `lines.bar0`，told 之後 `lines.bar`。
- 目標在架上不再是那一箱最後一格（中間某一格；n ≥ 2 張的箱子不會是頭尾）。畫面認格子照 askView.onShelf＋id，不要假設在尾巴。
- 改了的字鍵：`C.v8.ui.askBy.*.open／hint`（改寫）、`askBy.*.openMute`（新）、`C.v8.ui.askBar0`（新）。

**S2 盲選（blindView(run, C)）**
- 回 `{pos, price, packs:[pack, pack], n, bought（布林）, boughtI（0｜1｜null）, can, why, words, dec, decade, bin, binZh, attr, attrZh, id?, tag?}`。最上層的 words…attrZh（買過再加 id、tag）＝第一包（買過＝買的那一包），舊畫面照讀一包不會壞。
- pack＝`{i, price, words:[年代, 曲風那一箱, 第三個詞], dec, decade, bin, binZh, attr, attrZh, alt, attr2?, bought, gone, id?, tag?}`；alt true＝第三個詞改寫成「{第二高}其次」（attr2＝那一色）；bought＝就是買的這包；gone＝買了另一包（老闆收回）；id／tag 只有買的那一包有。
- 買：`choose({type:'blindBuy', which: 0|1})`（沒給 which＝0，舊呼叫照舊買第一包）。錯誤碼：off／notNow／noBlind／**badPack**（which 不是 0 起的整數或超出包數；比 sold 先檢查）／sold（這一位已經買過一包，另一包也 sold）／owned／bagFull／noMoney。effects：`{gainCard, spend, blind:true, which}`、帶籤的 `{tagCard, k}`、兩包時 `{blindBack: 另一包的 i}`（「另一包老闆收回」那句吐司接這個）。
- 拆開吐司帶籤效果句：`E.v8TagInfo(run, C, k).line`（或 .fx）——跟整新吐司同一種寫法，不用新函式。
- 新字鍵：`C.v8.ui.blindNext`「{attr}其次」（引擎已代好在 words[2]，畫面不用自己代）。
- 新的純函式：`E.blindIds(run.shop.blind)`（這一位的盲選唱片 id，新舊形狀都認）、`E.v8BlindWant(run, C, blindView)`（策略挑哪包；畫面不需要）。
- econ.js 抽屜要畫兩包、傳 which、收 blindBack 吐司（舊 `choose({type:'blindBuy'})` 照樣能買第一包，不會壞）。

**S5 醫生**
- 第一次市集（v8 開）tiles 裡 'home' 換成 'doctor'（同一格）。e2e-market drawRules #13 若用出貨 content（v8 開）比 `F.first` 逐字，現在會看到 doctor，請比 `C.v8.doc.first` 換過的那一份或帶 `?v8=0`。（engine.test 第 6056 行用 V8OFF，照過。）
- `cur.mint` 有上限了（上場五張＋聽膩＋新到），stalls.js docIds 照接就好。不在候選＝mintQuote／act 'notOffered'（畫面本來就不會送）。
- `cur.pick` 現在一定挑有一顆亮鈕的那張（BUGS F）；docSel 照讀 cur.pick。stalls.js 那段建議的修法（docSel 自己找亮的）可以不做。
- 醫生開場那句：v8 整新開著（`mintOn(cur)`）時接 `C.v8.ui.docLine`「要上場的也能整新。」在 `fairLines.doctor` 後面（原句不動）。
- BUGS L（stalls.js mkSheetClick `var ms` 改名）是畫面的事，我沒動。

**S6 簽名翻面**
- `C.v8.ui.signLine` 改成「簽名：王牌翻面」。
- 那手真的因簽名翻面＝`tag.flip === true`：在 `duel.log[n].tag`、`duel.last.tag`（＝view().last.tag＝那手 clash 事件的 tag，同一個物件）、那手 `{t:'tag', k:'sign'}` 事件。
- duel.js v8Ct（第 347 行）只在 `t.k === 'sign' && t.flip` 時出 signLine；第 1888 行「看穿」的章（bigSaw）也只在 `ct.v8.flip`（或 tag.flip）時走；recap.js 第 77 行同一條（看 log 的 tag.flip）。沒 flip 的簽名剋中＝不出那行、不蓋章（BUGS C）。
- 唱片資訊那一行（v8TagInfo／v8SignState）：包包裡、上一場留下翻面（run.encCarry 對得上）＝'done'（signDone 那句）。畫面照呼叫，不用改。
- e2e-v8 U25（長按簽名那張，翻過前後兩種字）是畫面的事。

## 改了哪些檔

- `game-lab/engine.js`：v8AskSlot＋v8AskShelf 插中間；askLines 多 openMute／bar0；v8Facet、v8BlindPick 兩包、blindIds、blindCur 讀舊形狀、blindView packs＋alt、choose blindBuy which／badPack／blindBack、v8BlindWant＋v8BlindPolicy 帶 which；marketSession 第一次市集換醫生；doctorGoods 候選＝v8DocLineup＋worn＋fresh、cur.pick 挑亮的；mintQuote／marketAct mint 'notOffered'；encoreStep via 'sign' 記 flip；v8SignState run 分支 encCarry＝done；匯出 blindIds、v8Facet、v8BlindWant、v8AskSlot、v8DocLineup；檔頭註解。
- `game-lab/content.js`（只動 C.v8）：tag.w 4:3:3（S4）；doc.first 'home'；ui.signLine、blindNext、docLine、askBar0；askBy 六位熟客的 open／openMute／hint。
- `game-lab/tools/check-content.mjs`：V8_UI（askBar0、blindNext、docLine）、V8_UI_HOLES askBar0、V8_ASKBY（open／openMute／hint）、openMute 不准「聽」、blindNext 洞、doc.first 檢查。
- `game-lab/test/engine.test.mjs`：V8NODF；#61（盲選兩包、R3 兩包、醫生候選、parity、preview 去 flip）、#62（中間格、三段、parity）、#63（which）；新 #64。
- `game-lab/LINES-REVIEW.md`：lint-copy 重寫（新句列表；檢查的副產品）。
- `game-lab/dev/v8/build/NOTES-E4.md`（本檔）、`game-lab/dev/v8/build/TUNING.md`（新 §5 v8.2）。
- 沒改：sim.mjs、rulers.mjs（兩包、flip 都不用新欄）；畫面檔一個都沒動。

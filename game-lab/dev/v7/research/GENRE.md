# GENRE.md — 以猜拳／同時出牌／相剋為核心的遊戲靠什麼變好玩；roguelike 卡牌構築的爽感從哪來

> 這份是「診斷波」的外部研究，不是提案定稿。只讀 repo、沒有改任何檔。
> 日期：2026-12-06。WebSearch 用了 12 次（上限 12）。
> 寫作進度：全部完成（§0–§5）。原始筆記在同資料夾 `NOTES-raw.md`，內容已併入本檔。

## 怎麼讀這份文件

- 想直接看結論：跳 **§2 可借用手法清單**（17 條）與最後的 **§5 一頁摘要**。
- 想知道「為什麼現在不好玩」的理論面：看 **§3**（含我用真引擎 `clash()` 算出來的表）。
- 每一句外部說法後面都有來源標記：
  - **【原頁】**＝這次用工具抓到那一頁，引句是工具從頁面取回的短句。（工具的做法是「抓頁面→摘錄」，我沒有親眼看 HTML 原始碼；對外引用前請點連結核對一次。）
  - **【摘要】**＝只看到搜尋結果的摘要，原頁沒讀到。
  - **【通行】**＝大家熟知的規則，但這次沒讀到可以引的原頁。
  - **【自算】**＝我自己算或跑腳本的結果（腳本與輸出在 `scripts/`）。
- 本遊戲的規則一律附 `檔名:行號`。引擎核心我自己核過行號；其餘引用隔壁代理寫好的規則書（`/tmp/claude-0/s/913273823859/scratchpad/v7/map/RULES-duel.md`、`RULES-run.md`），會寫明是哪一節。

---

## §0 先對齊：本遊戲的核心長什麼樣（只列跟這份研究有關的）

| 項目 | 現況 | 依據 |
|---|---|---|
| 三屬性互剋 | 經典 c／冷門 o／硬蕊 h；冷剋經、經剋硬、硬剋冷 | `game-lab/engine.js:311`（`BEATS = { o:'c', c:'h', h:'o' }`） |
| 一手怎麼算 | 同色＝比星，星低的扣差額；剋中＝對方扣「剋方那張的星數」整個；被剋方比剋方高 2 星以上＝剋不動，改比星 | `engine.js:427-446`（`clash`）、門檻 `engine.js:325`（`threshold: 2`） |
| 手牌與手數 | 你手牌 5 張、他暗手 3 張、一場最多 6 手 | `engine.js:320`、`:321`、`:326` |
| 一手的選項 | 5 張 × 3 色＝15 個合法動作，但同色一定出最大星（例外 0.0%）→ 實際是「三色選一」 | 規則書 `RULES-duel.md` §13.1（隔壁代理實測） |
| 一場多長 | 平均 2.8–4.0 手就分勝負；單手擺幅 9–19 點，你的聲望開局 14 | `RULES-duel.md` §13.2、`RULES-run.md` §15 Q4；聲望 14＝`engine.js:319` |
| 資訊 | 他每手給一句提示（明指／半指／不露），照實機率 0.6 上下、會讀你上一手；放水與讀你畫面不顯示 | `RULES-duel.md` §3、§12 |
| 牌 | 一般卡只有三個星數，沒有效果；第 6 位起雙方每張牌「最高那一軸」幾乎都是 5 星（他較弱的顏色要到第 16 位才也接近 5 星，我量的，§3.5） | `RULES-run.md` 一頁結論第 2 點、§15 Q3；`scripts/gcolor-out.txt` |
| 配件 | 20 件全部是被動的加減數字，沒有一件改變「這手該出哪色」 | `RULES-duel.md` §9 |
| 連鎖 | 連剋加傷只在帶「唱頭放大器」時 +1；沒有跨手資源、沒有倍率 | `engine.js:1094`；`RULES-duel.md` §10 |
| 流派 | 被動／派樹都在 `?fac=1` 後面，預設關 | `RULES-run.md` §10.1 |

一句話：**現在的對決＝一場大約 3 次「三色猜一色」，每次賭半條到一條血**（`RULES-duel.md` §13.5）。下面的研究就是拿這個形狀去對照別人的做法。

---

## §1 案例：每一款怎麼把「簡單核心」變好玩（規則層）

### 1.1 Yomi（David Sirlin，格鬥遊戲卡牌版）——同樣是暗出一張、互剋，但三種「贏」拿到的東西不一樣

**核心有多簡單**：雙方同時蓋一張牌再翻開。攻擊贏摔、摔贏擋與閃、擋與閃贏攻擊。【原頁】[Wikipedia: Yomi (card game)](https://en.wikipedia.org/wiki/Yomi_(card_game))

**把它變好玩的具體規則**

1. **三種贏法的報酬是不同「種類」，不是同一個數字的大小。**【原頁】[Sirlin〈Designing Yomi〉](https://www.sirlin.net/articles/designing-yomi)
   - 攻擊贏：傷害最高，還能接連段。「Usually, the best way to deal damage is to win with an attack」
   - 摔贏：連段通常比較弱，但它是「the only way to get rid of their block cards」（唯一能清掉對方防禦牌的方法）。
   - 擋贏：不打傷害，而是「return your block card to your hand and draw an additional card」（擋牌回手再多抽一張）——擋是補手牌的主要方法。
   - 閃贏：閃過之後只能回一招、不能連段，「so do your strongest attack, hopefully a super」。
2. **報酬故意做成難比較。** Sirlin 的原話：「the payoffs should be extremely difficult to compare or even to compute in the first place.」【原頁】同上。擋換來的那張牌值多少，要看雙方手牌數、角色、血量、對方可能的連段。
3. **手牌就是資源，處境會讓「你現在想出什麼」變成雙方都知道的事。**「If you are low on cards, I know you want to block to draw more, and you know I know.」【原頁】同上。這句話是整個設計的關鍵：猜拳不再是憑空猜，而是「他現在缺牌→他想擋→我該摔→他知道我會摔所以他攻擊…」。
4. **一張牌兩種用法**（上下兩端各一個選項），手牌不會卡死；贏的人還要決定「現在把連段打完」還是「留牌」。【原頁】同上。
5. **角色不對稱**：20 個角色、210 種對戰組合，角色能力讓報酬「even more difficult」計算。【原頁】同上。

**設計者對純猜拳的評語**：「if you literally play a game of rock, paper, scissors, you have very little to go on」「Every option is functionally the same.」【原頁】同上。

**yomi 層次**（Sirlin《Playing to Win》第 7 章）：第 0 層你有一個強招；第 1 層對手出剋它的招；第 2 層你剋那個剋招；第 3 層對手再剋回來。他說「supporting moves up to yomi layer 3 is the minimum set of counters needed to have a complete set of options」，第 4 層「loops back around to layer 0」。前提是選項不能一樣好，否則「this whole thing falls apart」。【原頁】[Playing to Win ch.7〈Spies of the Mind〉](https://www.sirlin.net/ptw-book/7-spies-of-the-mind)

> 對照本遊戲：三色剋中拿到的都是同一種東西（扣聲望），量也越打越接近（第 16 位起他三色都出得到 4.4–5 星，§3.5）。Sirlin 說的「有一個強招當起點」在這裡不存在，所以猜心沒有支點。

### 1.2 Kongai（David Sirlin，同時暗選的回合制對戰）——「攻擊／換人／攔截」刻意做成加權很重的猜拳

【原頁】[Sirlin〈Designing Kongai〉](https://www.sirlin.net/articles/designing-kongai)

- 攻擊／換人／攔截是刻意做的猜拳：「This intentionally creates a game of rock, paper, scissors with highly weighted outcomes.」換人完全躲掉攻擊；攔截抓到換人打 35 點。
- **距離**（近／遠）：每回合雙方暗選，改距離要花 50 能量，兩邊選的不一樣就互相抵銷、距離不變。
- **能量**：100 起跳、每回合回 20；多段攻擊同樣總傷害比較省能量，但對有抗性的對手每一段都要被扣抗性。
- **處境讓答案變得可讀**：對手血很少或能量很少時「預期他會換人」，攔截就成了教科書答案；高手再判斷對手是不是「夠瘋」繼續打。
- 這個設計的效果：玩家很快形成可被利用的習慣，從新手到中階的路很順。

> 對照本遊戲：Kongai 把「猜」拆成兩層資源（能量、距離），每一手除了猜他出什麼，還要算「這手花多少、下一手剩多少」。本遊戲沒有跨手資源（`RULES-duel.md` §10 結論）。

### 1.3 Marvel Snap（Second Dinner，Ben Brode）——同時出牌＋場地＋加注，六回合

**規則**【原頁】[Wikipedia: Marvel Snap](https://en.wikipedia.org/wiki/Marvel_Snap)
- 牌組 12 張、一場 6 回合；能量第 1 回合 1 點、之後每回合上限 +1。
- 三個地點，各有獨特效果，**前三回合一回合翻一個**。
- 每回合雙方同時把牌蓋到任意地點，回合結束一起翻開、能力發動；六回合後贏兩個地點的人贏。
- 賭注：開局 1 個方塊；任何時候可以「Snap」把賭注加倍，對手選撤退或接受；「the stakes double at the start of the final turn」（最後一回合自動加倍）。
- 【通行】雙方各只能 Snap 一次、上限 8 方塊（1×2×2×2）、撤退只輸掉當下的賭注。這三點這次沒讀到可引的原頁，照算術與通行說法列出。

**設計者的說法**
- Snap 是 Hamilton Chu 的主意，來自雙陸棋的加倍骰：「Incorporating the doubling cube from backgammon」「We tried it and immediately realized we were onto something.」（Brode 轉述）【原頁】[Apple〈Behind the Design: MARVEL SNAP〉](https://developer.apple.com/news/?id=sosm2p7q)
- 團隊試了「nine different variations of the doubling cube mechanic」才定案。【原頁】[mobilegamer.biz 的 GDC 2023 演講報導](https://mobilegamer.biz/second-dinners-ben-brode-reveals-marvel-snaps-recipe-for-success-literally/)
- Brode 在 GDC 2023 列的「配方」：雙陸棋加倍骰；同時亮牌與心理戰（取自桌遊 Lord of the Rings: The Confrontation、Game of Thrones）；有能力的地點（取自 Smash Up）；短局（取自 Clash Royale：「If you have five minutes you are 100% sure you can get a game of Clash Royale in.」）；12 張小牌組、6 回合、1 種牌。【原頁】同上；演講本體在 [GDC Vault〈Designing MARVEL SNAP〉](https://www.gdcvault.com/play/1029024/Designing-MARVEL-SNAP)（影片我沒辦法看）。
- 地點同時提供「輸入隨機」（先發生、玩家再決定）與「輸出隨機」（決定之後才揭曉）；隨機必須是玩家能對它做事的。【原頁】mobilegamer.biz；另有一份第三方聽講筆記寫到加倍骰「增加情緒幅度與深度、減少零和的挫折感」，地點「每場都有新題目、不用一直出新卡也能換環境」——這是聽講者的筆記不是逐字稿。【原頁】[聽講筆記](https://docs.superhuman.com/@alexander-barabash/shared/designing-marvel-snap-61)
- 「It was honestly less about making the game simple and more about maximizing the depth of the complexity we chose to add.」【原頁】Apple
- 撤退畫面寫「Escaped!」不寫「You Lose」：「If you decide to leave because it's strategically correct, that's not losing!」「'Escaped' zeroes out the emotional negativity.」【原頁】Apple；mobilegamer 版的說法是「made losing feel like victory」。

**為什麼有效（我的整理）**
- 同時出牌本來是「猜」，加注把它變成「**我有多確定**」也是一個決定：猜對不夠，還要敢在對的時候加倍、在不對的時候少輸。唬人從「出哪張」搬到「賭多大」。
- 地點每場不同、而且分三回合翻開：前半場資訊不完整，逼人先佈局再調整。
- 能量 1→6：前幾回合是小動作，最後一回合能量最多、賭注也自動加倍——高潮被固定在結尾。

> 對照本遊戲：每一手的賭注從第一手就是半條血，沒有「試探→加碼→決勝」的坡度；玩家也沒有任何方式表達「這手我很有把握」。

### 1.4 Balatro 小丑牌（LocalThunk）——加法與乘法分兩軸、少數幾格被動物、每關一條會改規則的 Boss

**規則**【原頁】[Wikipedia: Balatro](https://en.wikipedia.org/wiki/Balatro)
- 分數＝籌碼（Chips）× 倍率（Mult）。小丑牌的效果大致三類：加籌碼、加倍率、**乘**倍率。
- 每一關有限的出牌次數與棄牌次數，要在次數內打到目標分數。
- 一個 ante＝小盲、大盲、Boss 盲。Boss 盲各帶一條特殊能力（例：讓某些牌失效、限制出牌或棄牌次數）。
- 小盲、大盲可以跳過：放棄那一關的獎金與商店，換一個 tag（多半是下一次進店的好處）。
- 小丑牌不在牌組裡、另外放、受欄位數限制。【通行】預設 5 格；這次讀到的頁面沒寫格數。
- 行星牌升級某一種牌型的基礎籌碼與倍率；塔羅牌改牌（花色、強化、摧毀）；開局選的牌組各有效果；通關後解鎖更難的 stake。

**設計者的說法**
- 籌碼 × 倍率在 2021 年 12 月的原型就有：「it seemed very natural for a scoring system.」【原頁】[LocalThunk 自己寫的〈Balatro Timeline〉](https://localthunk.com/blog/balatro-timeline-3aarh)
- 小丑牌是 2022 年 2 月加的，因為早期版本「lacking」，定位是「a kind of 'passive' item」。同月也加了 Boss 盲。【原頁】[rogueliker.com 訪談](https://rogueliker.com/balatro-interview/)、Timeline
- 跳過換 tag 是 2023 年 7 月才加的。【原頁】Timeline
- 分數著火的演出（朋友建議，他一開始不喜歡）：「That flaming score effect really fit perfectly with the game I was trying to create.」【原頁】Timeline
- 平衡幾乎都是改數字：「almost all balance changes can be made by changing a number」；隨機「possibly too much」，後設策略是降低風險。【原頁】rogueliker
- 難度階梯是從 Slay the Spire 拿來的：「This is from Slay the Spire (see? Told you I'd steal from it).」【原頁】Timeline
- 用撲克牌當底的理由：「it's this shared cultural game design tool that has evolved over hundreds of years.」【原頁】Wikipedia 引述

**為什麼有效（我的整理）**
- **兩軸相乘**讓「該補哪一軸」本身是決定：籌碼高倍率低就該找倍率，反過來也是；乘倍率的小丑放在加倍率的後面才划算（順序也是決定；小丑由左到右依序結算是【通行】規則，這次讀到的頁面沒寫）。同一件東西在不同的局裡價值差很多——這就是「這一趟我走什麼流」的來源。
- **格數少**（少數幾格被動物）逼人取捨：拿新的就要賣舊的。
- **Boss 盲改規則**：平常最強的打法，偶爾會被某個 Boss 封住，所以不能只養一招。
- **數字會爆**：沒有對手的血量上限壓著，分數可以從幾百衝到幾百萬，「我把遊戲玩壞了」的感覺就是爽感本身。

> 對照本遊戲：所有加成都是加法 +1～+3（`RULES-duel.md` §9），而且目標是把 12–15 點聲望扣完，沒有空間讓數字長大；配件 3 格、第 6 位前就滿（`RULES-run.md` 一頁結論第 4 點），滿了之後沒有再取捨的時刻。

### 1.5 Slay the Spire（Mega Crit）——把敵人的下一手直接亮給你看，難度放在「知道了以後怎麼辦」

**規則**【原頁】[Wikipedia: Slay the Spire](https://en.wikipedia.org/wiki/Slay_the_Spire)
- 每回合抽一手牌、3 點能量，沒用完的牌進棄牌堆。
- **意圖（intent）**：敵人會顯示下一步要做什麼——攻擊（含傷害數字）、防禦、上增益或減益。
- 打贏拿金幣，並從隨機 3 張牌裡挑 1 張加入牌組。遺物是整趟有效的被動；藥水一次性。
- 地圖是分岔路線：一般怪、菁英、營火、商店、寶箱、隨機事件，最後是 Boss，路線自己選。
- 通關後有最多 20 階的 Ascension，一階疊一條更難的條件。

**開發過程**（Wikipedia「Development」節的轉述，不是我直接讀到的訪談原文）【原頁】同上
- 敵人原本**不顯示**下一步，跟「死了就重來」的結構衝突；先試過一個要點選敵人才看得到的「Next Turn」預覽，後來改成頭上的圖示「Intents」。
- 測試玩家偏好**看到確切數字**，這樣更投入、也不用背圖示。
- 用大量測試者與遊戲內回報的數字調平衡：沒人選的牌＝太弱、常出現在通關牌組的牌＝太強。**組合技太強不是問題，因為沒有被壓著打的對手。**
- 每個角色大約 75 張牌剛好；牌種再多，構築就太隨機。
- 這段的原始出處是 Ars Technica 的 War Stories 影片〈How Slay the Spire's Original Interface Almost Killed the Game〉【摘要】——網站被工具擋掉，我沒讀到原文。

**設計者的說法**（Anthony Giovannetti）【原頁】[Game Developer〈Road to the IGF: Slay the Spire〉](https://www.gamedeveloper.com/disciplines/road-to-the-igf-mega-crit-games-i-slay-the-spire-i-)
- 敵人要能考驗不同打法，所以「there would not just be a single dominant strategy」。
- 「we believe in rewarding player mastery」
- 耐玩來自「so many different permutations of decks that you can build」。

**為什麼有效（我的整理）**
- 意圖顯示把「猜他要幹嘛」整個拿掉，換成「我知道他下回合打 12，我手上這 5 張、3 點能量怎麼排」。**不確定性從對手搬到自己的抽牌**，玩家輸了會怪自己的構築與出牌，不會怪骰子。
- 遺物改的是規則而不是數字（例：每場第一回合多抽、每打三張攻擊得到力量）【通行】，所以拿到一件遺物會改變「接下來想拿什麼牌」。
- 3 選 1 加牌＋可以不拿：牌組越小越穩，「不拿」也是決定。

> 對照本遊戲：本遊戲的提示句介於「亮意圖」和「純猜」之間——照實機率約 0.6、不標可靠度、他會不會讀你與放水都不顯示（`RULES-duel.md` §3、§12）。結果是：會兩步口訣的人已經到天花板，剩下的輸贏是看不見的骰子（`RULES-duel.md` §13.3）。Slay the Spire 的經驗是「**資訊給足，把難度放到資源分配**」；本遊戲現在兩邊都沒做到底（資訊不足、也沒有資源可分配）。

### 1.6 寶可夢屬性相剋——相剋不是當回合的猜拳，而是「隊伍構築＋換人」的長線賽局

**規則**【原頁】[Wikipedia: Gameplay of Pokémon](https://en.wikipedia.org/wiki/Gameplay_of_Pok%C3%A9mon)
- 被剋的屬性打到＝傷害 2 倍、被抵抗＝½、無效＝0。
- 每回合雙方各選一個動作：出招、用道具、或**換上隊伍裡另一隻**。
- 【通行】（這次讀到的段落沒寫到，Bulbapedia 被擋）：一隻最多 2 個屬性，倍率相乘（4 倍、¼）；本系招式 ×1.5；一隻最多學 4 招；速度決定同一回合誰先動。

**把相剋變好玩的具體手法（我的整理，規則部分如上）**
1. **剋制關係掛在「場上那一隻」，而換人要花掉一回合**：對手被剋的時候有兩個選擇——硬打，或換一隻抵抗的上來；你也要猜「他會不會換」，如果猜他換，就該出一招打他換上來的那隻。這是 Sirlin 說的 yomi 第 1–3 層的標準實例（Sirlin 設計 Kongai 時就明白參考了寶可夢網路對戰的同時暗選，並把換人／攔截做成加權猜拳【原頁】[Designing Kongai](https://www.sirlin.net/articles/designing-kongai)）。
2. **一隻 4 招、一隊 6 隻**：招式的屬性可以跟本體不同，所以「我這隻怕水，但我帶了一招電」——剋制表不是死的，構築可以補洞，也可以設陷阱。
3. **雙屬性讓倍率有四檔**（4、2、½、¼ 加上 0），資訊量比「剋／不剋」多。
4. **倍率大到不能忽略**（2 倍、無效）：所以剋制是每場的主軸，不是加減分。

**設計者說法**：查不到。這次搜尋沒有找到 Game Freak 設計者談屬性表設計理由的訪談，不引。

> 對照本遊戲：本遊戲的「屬性」是每一手臨時選的（任何一張牌都能當三色中任一色出，只是星數不同，`engine.js:1600-1606` 的合法動作是 5 張 × 3 色），所以沒有「場上那一隻」可以被針對，也就沒有「換不換」這一層。相剋只剩當手的猜。

### 1.7 Fire Emblem 武器三角——加減數字太小就沒人理；後來改成「剋到的人拿節奏」

【原頁】[Fire Emblem Wiki: Weapon triangle](https://fireemblemwiki.org/wiki/Weapon_triangle)、[Break](https://fireemblemwiki.org/wiki/Break)
- 劍剋斧、斧剋槍、槍剋劍；從《聖戰之系譜》開始有。
- 傳統做法是小幅加減：《聖戰》命中 ±20%；《烈火之劍》《聖魔之光石》命中 ±15%、威力 ±1；《Thracia 776》只有命中 ±5%。
- **逆轉武器**（Lancereaver、Axereaver、Swordreaver）：把三角反過來，而且效果加倍。
- 《if（Fates）》把三角擴成紅綠藍三色，把弓、暗器、魔法也編進去。
- 《風花雪月》**拿掉**武器三角，改成武器等級練到 B 才有的 Swordbreaker／Lancebreaker／Axebreaker 技能，玩家自己決定要不要裝（wiki 的說法是讓玩家「opt in」）。總監草木原俊行的理由：「We think that the weapon triangle is somewhat of a stylized system, it isn't really realistic.」【原頁】[Nintendo Everything 轉述 GameSpot 訪談，2019-07-31](https://nintendoeverything.com/fire-emblem-three-houses-director-on-why-the-game-doesnt-use-the-weapon-triangle/)
- 《Engage》把三角加回來，但換了做法：**只有主動出手的那一方**吃得到相剋；相剋**不再改命中與傷害**，而是讓對方陷入「Break」——那一場戰鬥與接下來一場戰鬥**不能反擊**；重裝兵免疫。任天堂官方訪談確認《Engage》沿用武器三角，並提到平衡它很難（「It wasn't just balancing the weapons triangle that was difficult though.」）【原頁】[任天堂 Ask the Developer Vol.8 第 3 篇](https://www.nintendo.com/us/whatsnew/ask-the-developer-vol-8-fire-emblem-engage-part-3/)。設計團隊為什麼改成 Break：這次沒找到開發者的說法，不引。

**看得出來的設計演變（我的整理）**
- ±15% 命中這種小數字，玩家可以不理它→系列一度乾脆拿掉。
- 重新加回來時，沒有把數字加大，而是**換報酬的種類**：剋到的人拿到「對方不能還手」的一整個節奏。這跟 Yomi「擋贏＝抽牌」是同一招。
- 「只有主動方吃得到」讓相剋跟走位綁在一起：相剋是你去爭取來的，不是配對出來就自動生效。
- 逆轉武器＝讓對手不能只看表面屬性就確定剋制關係，是便宜的「唬」。

> 對照本遊戲：本遊戲剛好是另一個極端——相剋不是 ±15%，而是「剋中扣整張 3–5 星、同色幾乎沒事」（`RULES-duel.md` §2 的量級感），大到一手定生死。Fire Emblem 的經驗提供了第三條路：**讓剋中拿到的是「節奏／資訊／資源」而不是更多傷害**。

### 1.8 Inscryption（Daniel Mullins）——出強牌要先犧牲自己的牌；勝負是拔河不是血條

**規則**【原頁】[Wikipedia: Inscryption](https://en.wikipedia.org/wiki/Inscryption)
- 棋盤分路；每張牌有攻擊與生命，打自己正對面那張；對面沒牌就直接打對手。
- 傷害記在**天平**上：把天平壓到比對手多 5 顆牙就贏（拔河，不是各扣各的血）。
- 第一幕的牌要**獻祭場上已有的牌**（血）才能出；另一種資源是牌死掉或被獻祭時得到的骨頭。
- 印記（sigil）是牌上的特殊能力，例如飛越擋路的牌、同時打多路。
- 地圖是隨機分岔路線（Wikipedia 直接說類似 Slay the Spire），節點有戰鬥、加牌、刪牌、一次性道具。
- 一張地圖輸兩次（Boss 戰輸一次）就結束，玩家會被做成一張「死亡牌」，之後的局會抽到。

**設計者的說法**【原頁】[Game Developer〈How a game jam on "sacrifices" became Inscryption〉](https://www.gamedeveloper.com/design/how-game-jam-sacrifices-became-inscryption)
- 「I wanted to make a card game that involved sacrificing as a mechanic.」（起點是 Ludum Dare 43 的主題）
- 核心規則「not much planning went into」，拔河勝負、獻祭、分路都是 48 小時 game jam 裡湊出來的；他靠的是玩很多卡牌遊戲累積的直覺。
- 他把很大一部分吸引力歸給規則以外的東西：「the mysterious antagonist, the strange fixtures around the cabin, the talking cards, etc.」
- 低解析度下牌面小字看不清，所以拿掉名字以外的文字、改用圖示。

**為什麼有效（我的整理）**
- **每一次出牌都有代價而且代價是自己選的**：要出大牌就得先放小牌、再親手殺掉它。「該獻祭哪一張」是每回合真正的決定。
- **拔河**讓落後的一方永遠還有翻盤的距離感：不是「我剩 3 滴」，而是「我要把天平拉回來 4 格」。
- 被做成死亡牌＝輸了也留下一個自己做的東西。
- 「組合技強到把遊戲玩壞」是玩家圈常講的賣點，但這次沒讀到 Mullins 本人這樣說，不引。

> 對照本遊戲：最接近「代價」的是耐聽／聽膩（用了會膩，`RULES-duel.md` §8），但它是事後結帳的被動損耗，不是「這一手我願意付什麼」的當下選擇。另外，唱片行老闆、客人台詞、像素店面這些「規則以外的東西」，本遊戲其實有很強的素材（真實專輯、真實客人性格），Mullins 的說法提醒這些不是裝飾。

### 1.9 Reigns（Nerial，François Alliot）——輸入只有左右滑，深度來自「四條量表、太高太低都會死」

**規則**【原頁】[Wikipedia: Reigns (video game)](https://en.wikipedia.org/wiki/Reigns_(video_game))
- 每張牌是一個請求，左滑或右滑二選一。
- 四條量表：軍隊、人民、教會、國庫。**任何一條全滿或全空，這一任國王就結束**，換下一任。
- 完成任務會解鎖新牌；有些牌的效果會跨好幾任。
- 【通行】滑之前會顯示「這個選擇會動到哪幾條量表」，但不告訴你是加還是減。這一點這次讀到的頁面沒寫，不確定細節。

**設計者的說法**
- 把決定加權到四個面向上，「gave a lot of meaning to very simple swiping gestures.」【原頁】[Alliot 自己寫的 Game Developer〈Game Design Deep Dive: Creating an adaptive narrative in Reigns〉](https://www.gamedeveloper.com/design/game-design-deep-dive-creating-an-adaptive-narrative-in-i-reigns-i-)
- 牌庫是一個會伸縮的「袋子」：條件不符合目前王國狀態的牌先拿掉、剛出過的牌拿掉，剩下的牌各有「大小」，越大越容易被抽到；某些事件會把玩家鎖進只有幾張牌的小系統。玩家分不清哪些是隨機、哪些是安排好的，於是「potentially every card becomes meaningful」。【原頁】同上
- 文案原則：「short direct question, quick snappy answer, dire consequences.」；把角色改成「牌」是因為玩家本來就知道牌怎麼動，不必教學。【原頁】Wikipedia 引述
- 起點是諷刺「把複雜的政治縮成是或否」。【原頁】Wikipedia 引述

**為什麼有效（我的整理）**
- 二選一本身沒有深度；深度來自**四條量表互相牽制、而且兩頭都會死**——沒有「永遠選這邊」的安全答案，今天的好選擇是明天的危機。
- 出什麼牌取決於目前狀態，所以玩家覺得世界在回應他。

> 對照本遊戲：輸入同樣極簡（三色選一），但現在只有一條量表（聲望）、而且只有一個方向（越高越好）。Reigns 的做法是「不增加輸入、增加輸入所牽動的狀態」。

### 1.10 小結：這九個例子的共同處

| 遊戲 | 玩家每一步的輸入 | 讓它有深度的那一層 |
|---|---|---|
| Yomi | 暗出一張 | 三種贏法報酬種類不同＋手牌是資源＋處境可讀 |
| Kongai | 暗選一個動作 | 加權猜拳＋能量與距離兩條跨回合資源 |
| Marvel Snap | 同時蓋牌到三個地點 | 場地每場不同、分段揭露＋加注／撤退＋能量遞增 |
| Balatro | 選 5 張出或棄 | 籌碼 × 倍率＋少數幾格改規則的被動物＋Boss 改規則 |
| Slay the Spire | 用 3 能量出牌 | 敵人意圖全亮＋遺物改規則＋3 選 1 構築 |
| 寶可夢 | 四招選一或換人 | 剋制掛在場上那隻＋換人花一回合＋隊伍構築 |
| Fire Emblem | 選誰打誰 | 相剋給節奏（Break）而不是數字＋只有主動方吃得到 |
| Inscryption | 出牌到某一路 | 出牌要獻祭＋拔河勝負＋印記組合 |
| Reigns | 左或右 | 四條量表、兩頭都會死＋牌庫隨狀態伸縮 |

**沒有一款是靠「把猜拳本身做得更會猜」變好玩的。** 都是在猜拳（或簡單輸入）外面掛上：(a) 不對稱的報酬、(b) 跨回合會累積或消耗的資源、(c) 讓對手可讀的資訊、(d) 每場不同的場地或敵人規則、(e) 少量但會改規則的構築物件。

---

## §2 可借用手法清單（17 條）

> 這一節的「用在本遊戲的可能做法」是**舉例說明手法長什麼樣**，數值都沒驗過，不是定案的提案。每一條的「風險」是我認為動手前一定要先回答的問題。
> 分類照任務指定的八類：報酬不對稱（1–3）、資訊不對稱與意圖顯示（4–6）、下注／加碼（7–8）、連鎖與倍率（9–10）、場地或回合變數（11–12）、構築身分（13–15）、風險換報酬（16）、短回合高密度（17）。

### 總表

| # | 手法 | 出處 | 一句話原理 |
|---|---|---|---|
| 1 | 三色各有不同「種類」的剋中報酬 | Yomi、FE Engage | 報酬不能直接比大小，價值就會隨處境變 |
| 2 | 公開的處境製造「明顯的一手」 | Sirlin、Kongai | 猜心需要一個大家都知道的起點 |
| 3 | 剋中給節奏（限制對手下一手） | FE Engage 的 Break | 讀對的人拿主動權，而不是更多傷害 |
| 4 | 意圖亮到可以算，難度移到資源分配 | Slay the Spire | 輸了怪自己，不怪骰子 |
| 5 | 每位對手一條公開的習慣 | Yomi 角色、Kongai、Sirlin | 可學、可利用的對手才有「讀」可言 |
| 6 | 情報分段揭露、可以花資源買 | Marvel Snap 地點 | 先佈局再調整；資訊本身變成資源 |
| 7 | 加注（加倍方塊） | Marvel Snap、雙陸棋 | 「我有多確定」也是一個決定 |
| 8 | 撤退＝少輸，而且不叫輸 | Marvel Snap「Escaped」 | 把止損變成一種小勝利 |
| 9 | 加法池 × 乘法池 | Balatro | 兩軸相乘，「補哪一軸」才是構築 |
| 10 | 連段：贏的那一手可以接 | Yomi | 「選哪一張」重新變成決定 |
| 11 | 每場一條場地規則 | Snap 地點、Balatro Boss 盲 | 最強打法偶爾被封，逼人換招 |
| 12 | 一場之內的坡度（先試探後決勝） | Snap 能量 1→6＋末回合加倍 | 高潮固定在結尾 |
| 13 | 少數幾格、會改規則的被動物 | Balatro 小丑、StS 遺物 | 格數少逼取捨；改規則才改打法 |
| 14 | 用專輯既有的屬性當牌的身分 | Yomi、Inscryption、Balatro | 牌有身分，構築才有方向 |
| 15 | 開局身分要有後續 | StS 角色、Balatro 牌組 | 一趟要能說出「我這趟走什麼流」 |
| 16 | 自願付代價換力量 | Inscryption、Balatro 跳盲 | 代價是自己選的，才有戲 |
| 17 | 固定短局、每手重要但不致命 | Snap／Clash Royale、Reigns | 密度來自每手不一樣，不是每手很痛 |

---

### 報酬不對稱

#### 1. 三色各有不同「種類」的剋中報酬
- **出處**：Yomi——攻擊贏給傷害與連段、摔贏清掉對方的擋牌、擋贏抽牌（§1.1）；FE Engage——相剋不加傷害，改給 Break（§1.7）。
- **原理**：Sirlin：「the payoffs should be extremely difficult to compare or even to compute in the first place.」三種贏法拿到的東西種類不同，哪一種最值錢就要看當下（我缺牌？他快死？）。
- **為什麼有效**：處境一變，三個選項的排名就變，「這手他最想要什麼」有了答案，雙方都知道，猜心才有支點（§3.3）。
- **用在本遊戲的可能做法**：把報酬掛在「這手出的顏色」上。舉例：經典剋中＝扣整張（現況，最痛）；冷門剋中＝扣一半，但下一手他的提示一定是真話；硬蕊剋中＝扣一半，但你抽一張／下一手 +1 星。三流派被動其實已經是「一派一種報酬」的雛形（經典同色大 2 星扣整張、冷門一定剋得動、異端拆穿多扣並回聲望；`RULES-run.md` §10.1 引 content.js:3378、3399、3420），只是它掛在「你選的流派」而不是「這手的顏色」，而且預設關。
- **風險**：(a) 三種報酬要「難比較」而不是「有一種永遠最好」，要過模擬；(b) 玩家要記的東西變多，得靠顏色圖示而不是文字；(c) 客人 AI 也要會依處境選色，不然玩家很快發現他不會用。

#### 2. 公開的處境製造「明顯的一手」
- **出處**：Sirlin 的不等報酬猜拳（石頭贏 $10、剪刀贏 $3、布贏 $1）【摘要】；Yomi「If you are low on cards, I know you want to block…and you know I know」【原頁】；Kongai 對手血少→預期他換人→攔截是教科書答案【原頁】。
- **原理**：報酬不等時，均衡出法會偏向「剋那個高報酬選項」的招（我算的：石頭 3/14、布 10/14、剪刀 1/14，§3.2）。「大家都知道石頭最賺→所以布變多→所以剪刀有機會」，這條鏈就是 yomi 的三層。
- **為什麼有效**：玩家每一手有一個「照理說該出這個」的預設答案，然後才有「要不要反著來」的心理戲。沒有預設答案的猜拳只是擲骰子。
- **用在本遊戲的可能做法**：讓「這一手誰最想出哪一色」變成畫面上看得到的事。例：對決中常駐顯示他還剩哪些牌（現在他每張牌的星數對決畫面沒畫，`RULES-duel.md` §12；但封色的計算本來就假設牌單是公開的，`engine.js:703` 註解）；或讓雙方的處境改變三色的價值（他聲望低於一半時出主色會回血、你某色聽膩了）。前十幾位因為他三色的星數參差，天然有不對稱（§3.5 的表 B–D 與分布表）；第 16 位起他三色都接近 5 星，這個不對稱幾乎消失。
- **風險**：資訊給太多會變算術題——Sirlin 自己也說完全資訊的遊戲會「degenerate into more and more memorization」；手機直式畫面放不下太多數字。

#### 3. 剋中給節奏（限制對手下一手）
- **出處**：FE Engage 的 Break——有相剋優勢且主動出手打中，對方那場與下一場戰鬥不能反擊【原頁】；Yomi 的摔常造成倒地【原頁】。
- **原理**：讀對的報酬是「下一手我佔上風」，不是「這手多扣幾點」。
- **為什麼有效**：把單手的結果接到下一手，一場對決變成有起伏的一段，而不是幾次獨立的擲骰。也避免「加大數字→一手就死」。
- **用在本遊戲的可能做法**：剋中→他下一手不能唬（提示必為真）或不能讀你；被剋→你下一手拿到的提示降一級。把「連剋」從「帶配件才 +1」（`engine.js:1094`）升成核心規則的一部分。
- **風險**：滾雪球（贏的人更容易再贏）——Engage 用「重裝兵免疫」止滑，本遊戲也要有對應的煞車；另外一場只有 3 手的話，節奏類效果沒有空間發揮，得先處理第 17 條。

### 資訊不對稱與意圖顯示

#### 4. 意圖亮到可以算，難度移到資源分配
- **出處**：Slay the Spire 的意圖顯示：原本不顯示、與 permadeath 衝突→改成圖示＋確切數字，測試玩家偏好看得到數字（§1.5）。
- **原理**：把不確定性從「對手會做什麼」搬到「我手上的資源夠不夠、怎麼排」。
- **為什麼有效**：玩家每回合都在解一題解得出來的題目，輸了知道是哪裡沒算好；roguelike 一命到底的結構下，死於看不見的骰子最傷。
- **用在本遊戲的可能做法**：(a) 最小幅度：提示句旁邊標出級別（明指／半指／不露）與這位客人的老實度，出牌前顯示「如果他照提示出，這手會扣多少」——引擎已有結果預告 `preview`（`engine.js:1626-1634`；要餵它「他出哪張」才算得出來，所以只能做成有條件的預告），畫面沒有用到（`RULES-duel.md` §12）。(b) 大幅度：他出的顏色直接亮，暗的改成別的東西（星數、有沒有加碼、帶不帶王牌），玩家決定的是「用哪一張去接、要不要付代價」。
- **風險**：**單做這一條會更無聊。** 現況已經九成的手是查表（`RULES-duel.md` §13.4），資訊再給足就只剩照表操課。Slay the Spire 敢全亮，是因為玩家有 3 能量、5 張手牌、牌組循環要管；本遊戲要先有可分配的資源（第 9、10、12、16 條），這一條才成立。

#### 5. 每位對手一條公開的習慣（可學、可利用）
- **出處**：Yomi 20 個角色各有能力【原頁】；Kongai 玩家很快形成可被利用的傾向【原頁】；Sirlin 引 Frank Lantz 的「donkeyspace」：高手應該「intentionally enter donkeyspace」去利用對手的偏差【原頁】[Solvability](https://www.sirlin.net/articles/solvability)；Slay the Spire 的敵人設計成各自考驗不同打法；Inscryption 的四位 Scrybe 參考寶可夢道館主【原頁】Wikipedia。
- **原理**：對手有偏差，才有東西可讀；偏差是公開或可觀察的，讀對才是技術不是運氣。
- **為什麼有效**：玩家會開始說「這個人就是愛第一手唬」——這是角色、也是策略。打同一位客人第三次會比第一次厲害，這就是學習曲線。
- **用在本遊戲的可能做法**：九位客人各一條寫在名牌上的癖好，例：「輸一手之後一定出主色」「從不連出同色」「聲望過半才敢唬」「你出什麼他下一手就學什麼」。現在客人的行為參數照「第幾位」算、不照是誰（`RULES-run.md` §15 Q3），九位客人只差在名字、圖、台詞、牌單。
- **風險**：癖好寫死＝背答案（Sirlin：有純解的遊戲會退化成背誦）→ 用「傾向」而不是「必定」，並留一個他偶爾打破習慣的可觀察訊號；一趟 30 幾場、只有 9 位客人，重複率高，需要進階版癖好或兩條疊加。

#### 6. 情報分段揭露、可以花資源買
- **出處**：Marvel Snap 三個地點前三回合一回合翻一個；Brode 講的輸入隨機（先發生、玩家再應對）【原頁】。
- **原理**：開場資訊不完整，逼人先下注再修正；資訊本身成為可以爭取的東西。
- **為什麼有效**：同一場裡前後兩手的考量不同（前面矇著打、後面看清楚打），節奏自然出來。
- **用在本遊戲的可能做法**：開打時他三張暗手翻開一張，每打完一手再翻一張；或你可以付一點代價「試聽」他一張。現有的同類東西是一次性按鈕：輔助牌「赤裸裸」（照出這手提示真假）、市集算命籤（`RULES-duel.md` §7、§10）。
- **風險**：情報越多，他的「唬」越沒用——唬就得從「騙顏色」搬到別的地方（例如第 7 條的賭注）。

### 下注／加碼

#### 7. 加注（加倍方塊）
- **出處**：Marvel Snap 的 Snap，來自雙陸棋加倍骰（§1.3）。
- **原理**：除了「出什麼」，再加一個「我對這手多有把握」的公開表態；對手可以跟，也可以認賠離場。
- **為什麼有效**：(a) 唬人有了正式的舞台——我可以在爛牌時加注嚇退你；(b) 贏一場的價值不固定，會打的人靠「贏大的、輸小的」拉開差距，而不是靠多猜中幾次；(c) 聽講筆記的說法是「增加情緒幅度、減少零和挫折」【原頁，第三方筆記】。
- **用在本遊戲的可能做法**：每場一次「我賭這張」：出牌前喊，這一手雙方的結果加倍（或賭的是戰利品等級／錢而不是聲望）；客人也會喊，你可以「認了」只扣一點。客人喊加碼可不可信＝他的個性（接第 5 條）。
- **風險**：(a) 現在單手擺幅已經是半條到一整條聲望（`RULES-duel.md` §13.2），直接加倍＝一手死；基礎擺幅要先降（第 17 條）。(b) AI 的加注如果是擲骰子決定，等於又多一顆看不見的骰子。(c) Snap 賭的是排位方塊、不是命；roguelike 裡用什麼當賭注（錢？戰利品？下一位的難度？）要另外設計。(d) Second Dinner 自己試了九種版本才定案，這個機制的手感很吃細節。

#### 8. 撤退＝少輸，而且不叫輸
- **出處**：Marvel Snap 撤退畫面寫「Escaped!」：「If you decide to leave because it's strategically correct, that's not losing!」【原頁】。
- **原理**：把「判斷這場不值得打」也算成技術，並且在文案上給正面回饋。
- **為什麼有效**：一命到底的遊戲裡，玩家最需要的是「知道什麼時候不要賭」的出口；沒有出口，壞運氣就只能硬吃。
- **用在本遊戲的可能做法**：對決中可以「今天先到這」：放棄這位客人的戰利品（或付一點錢）離場，聲望照現況帶走。現在只有輸了之後的「說情」重打（每輪一次，`RULES-duel.md` §1 第 4 點）。
- **風險**：會被拿來偷看（進去看一眼牌就走）→ 要有代價；跟「說情」功能重疊，要整併成一個。

### 連鎖與倍率

#### 9. 加法池 × 乘法池
- **出處**：Balatro 籌碼 × 倍率，小丑分成加籌碼、加倍率、乘倍率（§1.4）。
- **原理**：分數是兩個量相乘，只堆一邊的邊際效益遞減，所以「下一件該補哪一軸」每次答案不同。
- **為什麼有效**：(a) 同一件東西在不同的局裡價值差很多→每趟的構築方向不同；(b) 數字會爆，爆的瞬間就是爽感；(c) LocalThunk：平衡「almost all…can be made by changing a number」，維護成本低。
- **用在本遊戲的可能做法**：把「星數」當籌碼、把「氣勢」當倍率。氣勢的來源：連續讀對、看穿唬人、同廠牌或同年代連出、配件。配件分成「加星的」與「加倍率的」，玩家要兩種都湊。
- **風險**：(a) 你的聲望 14、客人 12–15，乘法兩下就秒殺，可能要把「打倒客人」的量尺換掉（例如改成累積「服氣度」到一個會隨位數長大的門檻，數字才有空間長）；(b) Slay the Spire 團隊說組合技太強不是問題「因為沒有被壓著打的對手」——本遊戲有對手，客人那一邊不能也跟著乘；(c) 這是結構性改動，不是調數字。

#### 10. 連段：贏的那一手可以接
- **出處**：Yomi 攻擊贏了可以接連段，而且要決定「現在全打完」還是「留牌」【原頁】。
- **原理**：猜贏只是開門，門後還有一個手牌管理的決定。
- **為什麼有效**：手上其他的牌有了用途，「帶哪些牌」跟「這手出哪張」重新變成決定。
- **用在本遊戲的可能做法**：剋中之後可以從手牌再接一張有關係的牌追加（同廠牌、同年代、同一位藝人、曲風相鄰）。現在同一色裡一定出最大星那張（例外 0.0%，`RULES-duel.md` §13.1），接了連段之後，星數低但「接得上」的牌就有理由帶。這也讓 5,000 張真實專輯之間的關係第一次進到規則裡。
- **風險**：需要牌與牌的關係資料（卡池有哪些欄位、覆蓋率多少，我沒查，不確定）；畫面多一步操作；對決會更快結束，要連同血量一起調。

### 場地或回合變數

#### 11. 每場一條場地規則
- **出處**：Marvel Snap 的地點（取自 Smash Up）；Balatro 的 Boss 盲各帶一條特殊能力（§1.3、§1.4）。
- **原理**：每場有一條不同的限制或加成，同一副牌在不同場地的最佳打法不同。
- **為什麼有效**：玩家不能只養一招；「這場的規則剛好配我的構築」是 roguelike 最常被講的高光時刻；Brode 聽講筆記還提到地點讓環境不用一直出新卡也會變【原頁，第三方筆記】。
- **用在本遊戲的可能做法**：每位客人進門帶一張「今天的狀況」，例：「下雨天——冷門 +1 星」「店裡正在放某張——同色不算平手，星多的扣整張」「他趕時間——只打 4 手」「試聽機壞了——這場沒有提示」。藏家當 Boss，帶一條比較兇的。唱片行題材很適合（天氣、店裡在放什麼、今天進了什麼貨）。
- **風險**：規則每場換，新手負擔高（Snap 的處理是一回合只翻一個）；每一條都要過模擬；跟第 5 條客人癖好疊在一起時要控制同時生效的條數。

#### 12. 一場之內的坡度（先試探後決勝）
- **出處**：Marvel Snap 能量 1→6，最後一回合賭注自動加倍（§1.3）。
- **原理**：前面的回合資源少、賭注小，用來蒐集資訊；最後的回合資源多、賭注大，用來分勝負。
- **為什麼有效**：每場都有固定的起承轉合，高潮在結尾；前面的小輸不致命，玩家敢試。
- **用在本遊戲的可能做法**：六手裡賭注逐手升高（前兩手結果減半、最後兩手加倍），或前兩手只能出 3 星以下的牌。目的是讓前兩手用來「讀這個人」，後面才是「收」。
- **風險**：現在一場平均 2.8–4.0 手就結束（`RULES-run.md` §15 Q4），要先讓對決撐得到第 5、6 手這條才有意義；每場變長，一趟 30 位客人會太久，可能要連一趟的場數一起調。

### 構築身分

#### 13. 少數幾格、會改規則的被動物
- **出處**：Balatro 小丑牌（LocalThunk 的定位是「a kind of 'passive' item」，放在有限的欄位裡）；Slay the Spire 遺物（整趟有效的被動）。
- **原理**：被動物改的是「規則」而不是「數字」，而且格數有限。
- **為什麼有效**：改規則的東西會改變玩家接下來想要什麼（拿到「同色算剋中」之後，整趟的選牌邏輯都變了）；格數有限→拿新的要丟舊的，每次都是取捨。
- **用在本遊戲的可能做法**：配件從「剋中 +1」改成一句會改打法的話，例：「你出同色時算你剋中」「你每場第一手一定被看穿，之後剋中加倍」「你不能出硬蕊，另外兩色 +2 星」「平手時你抽一張」。3 格上限保留。規則書提到 content.js:440 的註解：給情報、封色、改他星數的新配件「量過但沒出貨」（`RULES-duel.md` §9）——那幾件正是這一類。
- **風險**：改規則的配件會互相組合，平衡量大；現行配件會帶到下一趟（`RULES-run.md` 一頁結論第 4 點），如果改規則的配件也跨趟，每一趟會長得一樣，身分感反而消失。

#### 14. 用專輯既有的屬性當牌的身分
- **出處**：Yomi 一張牌兩種用法；Inscryption 的印記；Balatro 的花色、強化、封蠟。
- **原理**：牌除了大小之外還有「種類」，被動物與場地規則去引用這些種類。
- **為什麼有效**：構築的方向來自「我在收某一類牌」；同樣 5 星的兩張牌不再可以互換。
- **用在本遊戲的可能做法**：不必逐張寫效果（5,000 張不可能），讓配件、客人癖好、場地規則去引用專輯本來就有的真實欄位：年代、廠牌、國別、曲風、現場盤或錄音室盤。例：「70 年代的牌 +1 星」「這位客人討厭再版」「同廠牌連出算連段」。這也是只有唱片行做得出來的東西。現況是一般卡只有三個星數、全卡池只有 86 種組合（`RULES-run.md` §12.1）。
- **風險**：卡片資料的欄位覆蓋率我沒查，**不確定**夠不夠用；同時生效的 tag 軸太多玩家記不住，一趟只開 2–3 軸比較安全。

#### 15. 開局身分要有後續
- **出處**：Slay the Spire 每個角色有自己的起始遺物與牌池；Balatro 開局選牌組、各有效果。
- **原理**：開局選的身分決定「這一趟的牌池與獎勵往哪邊偏」，身分隨著一趟越走越深。
- **為什麼有效**：玩家說得出「我這趟走什麼流」；輸了想換一個身分再來一趟。
- **用在本遊戲的可能做法**：三流派的被動、本派升級、派樹已經寫了，但全部在 `?fac=1` 後面、預設關；正式站選流派只換一張輔助牌與老闆送的 5 張（`RULES-run.md` §10.1）。研究面只有一句話：身分要有「派別專屬的獎勵、配件、客人反應」才算有後續，不然只是開局換皮。
- **風險**：規則書註明派樹細節沒讀完、強度不確定；直接打開可能有平衡問題，也可能跟第 1 條（報酬掛在顏色上）重疊，要二選一或整併。

### 風險換報酬

#### 16. 自願付代價換力量
- **出處**：Inscryption 出牌要獻祭自己的牌（§1.8）；Yomi 的角色 Jaina 可以付血把攻擊牌拿回手上【原頁】；Balatro 跳過盲注換 tag、放棄獎金與商店【原頁】。
- **原理**：強的行動有價錢，而且是玩家自己決定付不付。
- **為什麼有效**：同一個局面，保守的人與敢賭的人會做不同的事——這就是「打法」；付了代價賭贏的那一手特別有戲。
- **用在本遊戲的可能做法**：(a) 「壓箱寶」：這一手把一張牌打到這一趟不再回來，換 +2 星或這手一定剋得動；(b) 用聲望換情報；(c) 跳過一位客人換一件配件。現有的同類東西：耐聽（用了會膩，但它是打完才結帳的被動損耗，不是當下的選擇，`RULES-duel.md` §8）、高粱（品味 +1 但每位第一次被剋多扣 1）、踢館帖（客人變強換錢，第 30 位後才有）（`RULES-duel.md` §10）。
- **風險**：代價太重沒人用、太輕變成每手必按；永久失去一張真實專輯在情感上可能很痛（也可能正是戲劇性所在，要試）。

### 短回合高密度

#### 17. 固定短局、每手重要但不致命
- **出處**：Marvel Snap 6 回合、幾分鐘一場，Brode 引 Clash Royale：「If you have five minutes you are 100% sure you can get a game…in.」【原頁】；Reigns 一張牌一個決定、幾秒一手。
- **原理**：局很短、回合數固定，每回合都推進，但單一回合不會直接結束比賽。
- **為什麼有效**：「再一場」的門檻低；固定回合數讓玩家能規劃（我還有幾手可以翻盤）；單手不致命，才敢試、才有心理戰的空間。
- **用在本遊戲的可能做法**：目標形狀＝一場 5–6 手、沒有一手就死。現況是 3 手左右、單手擺幅 9–19 點對上 14 點聲望，「沒有小錯這種東西」（`RULES-duel.md` §13.2）。手段：剋中改扣一半星數、或拉高雙方聲望、或把勝負改成「六手裡搶四手」。
- **風險**：**只把手數拉長、每手還是同一種三選一，會更無聊**（同一個決定重複更多次）。密度要靠第 1、3、10、12 條讓每一手「不一樣」，不是單純延長。

---

### 相依關係（哪些要一起做）

- **第 4 條（亮意圖）不能單做**：要先有可分配的資源（9、10、12、16 任一），否則是把猜拳換成照表操課。
- **第 7 條（加注）與第 3 條（節奏）都需要第 17 條先成立**：單手擺幅要先降、一場要先撐到 5 手以上。
- **第 9 條（乘法）需要換量尺**：聲望 14 的血條裝不下會長大的數字。
- **第 5、11、13、14 條是「內容型」**：規則骨架不動也能加，但每一條都要過模擬。
- **第 15 條（流派）是唯一已經寫好、只差打開的**，但強度不確定。

---

## §3 純對稱猜拳為什麼無聊（理論＋來源＋用本遊戲引擎算的表）

### 3.1 賽局理論：最佳解是擲骰子，而且你怎麼出都沒差

- 標準猜拳的均衡是三種各出 1/3。雙方都這樣出，平均每局 0 分——Quanta 的說法是「you and your opponent are playing to draw」。【原頁】[Patrick Honner〈Why Winning in Rock-Paper-Scissors (and in Life) Isn't Everything〉, Quanta Magazine, 2018-04-02](https://www.quantamagazine.org/the-game-theory-math-behind-rock-paper-scissors-20180402/)
- Sirlin：「If you want to be the least exploitable possible, you'll have to play each option 33% of the time.」【原頁】[Solvability](https://www.sirlin.net/articles/solvability)
- 更狠的一點【自算】：只要**對手**照 1/3 亂出，**你出什麼期望值都一樣是 0**。看下面表 A 每一列的平均（(0−5+5)/3＝0）就知道。也就是說，面對一個夠隨機的對手，你的決定不影響結果。
- 所以對稱猜拳在理論上的「最高技術」＝擲一顆公平的骰子。沒有東西可以學，也沒有東西可以進步。

### 3.2 報酬一不對稱，均衡就歪掉，「猜」才有內容

- Sirlin 在〈Rock, Paper, Scissors in Strategy Games〉舉的例子：石頭贏拿 $10、剪刀贏拿 $3、布贏拿 $1。【摘要】（原文我沒讀到：新站 404、舊站 oldsite.sirlin.net 503、Squarespace 鏡像一直轉址。搜尋摘要顯示文內寫的混合比例是「石頭 10/14、剪刀 3/14、布 1/14」，並有讀者留言更正。）
- 我自己算這一題的均衡【自算】（腳本 `scripts/eq.cjs`，輸出 `scripts/eq-out.txt` 第一段）：**石頭 3/14、布 10/14、剪刀 1/14**。也就是「最賺的石頭反而少出，剋石頭的布出最多」。與上面留言的更正一致。
- 這個結果本身就是 yomi 的骨架（層次的對應是我的整理）：石頭最賺（第 0 層：有一個明顯的強招）→ 所以布變成主流（第 1 層）→ 所以剪刀偶爾能偷到（第 2 層）→ 所以石頭又回來（第 3 層）。Sirlin 在《Playing to Win》說支援到第 3 層是「the minimum set of counters needed to have a complete set of options」，並且前提是選項不能一樣好，否則「this whole thing falls apart」。【原頁】[PtW ch.7](https://www.sirlin.net/ptw-book/7-spies-of-the-mind)
- Quanta 也指出：如果報酬不均又不公開，「it would take some time for Player A to figure out what Player B's strategy was」——不對稱＋資訊差，才有「摸索對手」這件事。【原頁】同 3.1

### 3.3 設計者的診斷：選項功能相同，就沒有東西可以推理

- Sirlin：「if you literally play a game of rock, paper, scissors, you have very little to go on」「Every option is functionally the same.」【原頁】[Designing Yomi](https://www.sirlin.net/articles/designing-yomi)
- Sirlin 對「深度」的定義：專家研究、練習過之後「still strategically interesting to play」；而且有意義的選擇最好「depend on the opponent's actions」，否則只是「purely about optimization」。【原頁】[Balancing Multiplayer Games, Part 1: Definitions](https://www.sirlin.net/articles/balancing-multiplayer-games-part-1-definitions)
- Sirlin 對有純解的遊戲的警告：「over time will necessarily degenerate to becoming pure memorization.」【原頁】Solvability
- Anthony Oakden（Game Developer 部落格，2012-11-20）：猜拳好玩的地方是「players go simultaneously and they play blind」、是在讀一個人；完美平衡的相剋設計本身「on paper at least, looks pretty dull」。很多遊戲只借了「相剋表」，沒借到「同時、盲出、讀人」。【原頁】[Rock Paper Scissors - and why games don't really get it](https://www.gamedeveloper.com/design/rock-paper-scissors---and-why-games-don-t-really-get-it)

### 3.4 人跟人玩猜拳還是會笑，是因為「人不隨機」

- Quanta 的算例：對手偏成（石頭 1/2、布 1/4、剪刀 1/4），你改成（1/4、1/2、1/4），每局淨賺 1/16 分。【原頁】同 3.1
- Sirlin 引 Frank Lantz 的「donkeyspace」：真正想贏的人應該「intentionally enter donkeyspace」，故意偏離均衡去吃對手的偏差；一直照均衡出「is very likely not to be the best idea」。【原頁】Solvability
- 所以純猜拳的樂趣 100% 來自「對手是一個有習慣、會緊張、會被你帶著走的人」。**對手換成 AI，這個樂趣就只剩 AI 被設計出來的偏差**；偏差如果是固定的機率，學會之後就是一張表。

### 3.5 用本遊戲的引擎算：越打到後面，底層越接近標準的對稱猜拳

我用真引擎的 `clash()`（`engine.js:427-446`，引擎有匯出，`engine.js:6514`）排出「你三色 × 他三色」的淨值表（他扣的 − 你扣的），再解均衡。腳本 `scripts/eq.cjs`、輸出 `scripts/eq-out.txt`。**只算基礎相剋，不含配件、品味、底氣、提示。**

**表 A：雙方三色都 5 星**

| | 他出經典 | 他出冷門 | 他出硬蕊 |
|---|---|---|---|
| 你出經典 | 0 | −5 | +5 |
| 你出冷門 | +5 | 0 | −5 |
| 你出硬蕊 | −5 | +5 | 0 |

均衡：雙方都 1/3、1/3、1/3；每手期望淨值 0。**這就是教科書上的對稱猜拳，只是把 1 換成 5。**

**表 E：你帶一件「經典 +1 星」配件（6/5/5 對 5/5/5）**——均衡變成你 0.313／0.333／0.354、他 0.333／0.375／0.292，每手期望淨值只有 **+0.208**。一件配件幾乎不改變「該怎麼出」。

星數參差的情況：

| 情境 | 你的均衡（經／冷／硬） | 每手期望淨值 | 說明 |
|---|---|---|---|
| B 你 5/4/3、他 5/5/5 | 0.110／0.274／0.617 | −2.055 | 均衡明顯歪掉，但主因是「他的牌比較大」 |
| C 你 5/5/5、他 5/3/3 | 0.167／0.667／0.167 | +2.500 | 「差 2 星剋不動」在這裡出現，冷門變成主力 |
| D 你 5/3/2、他 4/5/3 | 約 0.09／0.91／0 | −2.273 | 同上 |

（均衡是格點搜尋到小數三位的近似值；第一段用 $10／$3／$1 的例子驗過，得到 3/14、10/14、1/14。）

**實際的客人落在哪一張表？** 我另外量了客人「三色各自出得到幾星」（腳本 `scripts/gcolor.cjs`、輸出 `scripts/gcolor-out.txt`；做法沿用隔壁代理的 `map/scripts/gdeck.cjs`：20 個種子 × 三派，用引擎的 `newRun`＋`guestDef` 生客人，再從他的牌組隨機抽 3 張當暗手、每位抽 20 次；你這邊假設三色都 5 星）：

| 第幾位 | 他暗手三色的最高星（最強色／次強／最弱，平均） | 他最弱那色 ≤3 星的暗手比例 | 三色都 ≥5 星的暗手比例 | 你的均衡裡最常出那色的機率（1/3＝完全對稱） | 每手期望淨值的絕對值 |
|---|---|---|---|---|---|
| 1 | 4.84／4.31／3.63 | 32% | 0% | 0.47 | 0.88 |
| 3 | 4.65／4.05／3.32 | 56% | 0% | 0.53 | 1.34 |
| 5（藏家） | 5.00／4.78／4.01 | 7% | 8% | 0.40 | 0.35 |
| 6 | 5.00／4.42／3.67 | 29% | 0% | 0.46 | 0.77 |
| 8 | 5.00／4.35／3.29 | 59% | 0% | 0.55 | 1.27 |
| 10（藏家） | 5.00／4.92／4.09 | 7% | 16% | 0.39 | 0.30 |
| 11 | 5.00／4.83／3.94 | 12% | 6% | 0.41 | 0.41 |
| 16 | 5.00／4.86／4.34 | 0% | 34% | 0.37 | 0.17 |
| 26 | 5.00／4.89／4.41 | 0% | 41% | 0.36 | 0.15 |
| 51 | 5.00／4.87／4.43 | 0% | 43% | 0.36 | 0.15 |

（限制：沿用隔壁腳本的簡化——每一輪都用第 1 輪的客人順序，所以「第 3 位、第 8 位」是同一個順位的客人；暗手是從整副隨機抽 3 張，不是照對決中實際的抽牌過程；你這邊固定 5/5/5。它量的是「規則給的報酬結構」，不是實戰勝率。）

**讀法**
1. **前十位左右，基礎相剋其實不是對稱的**：他最弱那色常常只有 3–4 星，均衡會偏（最常出的那色 0.4–0.55）。這時「差 2 星剋不動」有機會出場——**這條規則是有設計潛力的**。但規則書量到玩家這邊實際上很少碰到它（猜中卻剋不動只有 3–9%，`RULES-duel.md` §13.2），而且這個不對稱畫面上看不到：他每張牌的星數對決畫面沒畫（`RULES-duel.md` §12）。**看不到的不對稱，對玩家來說等於沒有。**
2. **第 16 位以後幾乎就是表 A**：他三色都出得到 4.3–5 星、最弱那色不再低於 4 星，均衡 0.36–0.37（對稱是 0.333），每手期望淨值只差 0.15。配件、品味、底氣只是把表裡的 5 換成別的數字（`RULES-duel.md` §13.5 的說法是「都在加減那一次猜拳的數字」），對稱性沒變。
3. 從頭到尾唯一看得見、能打破對稱的是**提示系統**（他先講一句、有六成是真的、會讀你上一手）。這等於對手先公布一個有偏差的出法——照 3.4 的道理，這本來是好事；問題是這個偏差是固定的機率，所以最佳應對是一條固定的兩步口訣，學會就到頂（口訣中位第 34 位、把所有隱藏數字都給你也只到第 35 位、直接看到他的牌則 61 位以上，`RULES-duel.md` §13.3）。這正是 Sirlin 說的「退化成背誦」。

### 3.6 綜合：純對稱猜拳無聊的四個原因，以及各自對應的解法

| 原因 | 理論依據 | 本遊戲的現況 | 對應 §2 的手法 |
|---|---|---|---|
| 最佳解是亂數，決定不影響期望值 | 均衡 1/3；Quanta、Sirlin | 第 16 位後底層幾乎是表 A；之前的不對稱畫面看不到（§3.5） | 1、2（報酬不對稱） |
| 選項功能相同，沒有推理的支點 | Sirlin「Every option is functionally the same」 | 三色剋中都只是扣聲望；選哪張牌不是選擇 | 1、3、10、14 |
| 每一手互相獨立，沒有累積或消耗 | Yomi、Kongai 都靠手牌／能量把各手串起來 | 沒有跨手資源、沒有倍率 | 3、9、10、12、16 |
| 對手不可讀時，輸贏跟技術無關 | Oakden、donkeyspace | 客人的偏差是固定機率＋看不見的放水與讀你；九位客人行為相同 | 4、5、6、7 |

---

## §4 查不到、讀不到、不確定的（老實列出）

| 項目 | 狀況 |
|---|---|
| Sirlin〈Rock, Paper, Scissors in Strategy Games〉全文 | **沒讀到**。sirlin.net 新站 404、`oldsite.sirlin.net` 503、Squarespace 鏡像無限轉址、web.archive.org 被工具擋。文中 $10／$3／$1 的例子與他寫的比例只來自搜尋摘要。均衡數字以我自己算的為準。 |
| Slay the Spire 意圖顯示的開發者原話 | **沒讀到**。原始出處 Ars Technica War Stories 被工具擋；本檔用的是 Wikipedia「Development」節的轉述。 |
| Slay the Spire 遺物的設計理念（開發者原話） | **查不到**。這次的來源只講遺物是「整趟有效的被動」。「遺物改規則」是我的整理，舉的例子標了【通行】。 |
| Ben Brode GDC 2023 演講逐字內容（同時出牌為什麼、六回合為什麼、12 張為什麼） | 影片在 GDC Vault／YouTube，**我沒辦法看影片**。只有兩篇文字報導＋一份第三方聽講筆記；這三個「為什麼」沒有可引的原話。巴哈姆特 GNN 的中文報導（sn=247547）403 讀不到。 |
| Marvel Snap「每人只能 Snap 一次、上限 8 方塊、撤退只輸當下賭注」 | 標【通行】。Wikipedia 只寫了開局 1 方塊、可加倍、末回合自動加倍。 |
| Balatro 小丑欄位預設 5 格、小丑由左到右結算 | 標【通行】，這次讀到的頁面沒寫。 |
| Balatro「每趟身分」的設計者說法 | **查不到**直接談這一點的原話。LocalThunk 的 Timeline 與訪談談的是小丑、計分、Boss 盲、跳盲的加入時間與動機。 |
| 寶可夢屬性表的設計者說法 | **查不到**。雙屬性 4 倍、本系 1.5 倍、4 招上限標【通行】（Bulbapedia 403）。 |
| Fire Emblem Engage 為什麼把相剋改成 Break（開發者原話） | **查不到**。任天堂官方訪談那一頁只確認沿用武器三角。 |
| Inscryption「組合技把遊戲玩壞」是設計意圖 | **查不到** Mullins 本人這樣說；本檔沒有引。 |
| Reigns「滑之前顯示會動到哪幾條量表」 | 標【通行】，讀到的兩頁都沒寫，不確定細節。 |
| 引句的逐字程度 | 所有【原頁】引句都是工具從頁面取回的短句，我沒有看到 HTML 原文。對外引用前請點開連結核對。 |
| 本遊戲卡池有哪些可當 tag 的欄位、覆蓋率多少 | **沒查**（不在這一棒的範圍）。§2 第 10、14 條依賴這個。 |
| 真人玩家覺得哪裡不好玩 | **這份研究回答不了**。這裡只有外部案例與理論；店主的實際感受要另外問。 |

---

## §5 一頁摘要

1. **九個案例沒有一個靠「把猜拳本身做得更會猜」變好玩。** 它們都是在簡單核心外面加：不對稱的報酬、跨回合的資源、可讀的對手、每場不同的規則、少量會改規則的構築物件（§1.10）。
2. **純對稱猜拳在理論上的最佳解是擲骰子**，而且對手夠隨機時你出什麼都沒差（§3.1）。用本遊戲引擎算：雙方都 5 星時的淨值表就是標準猜拳把 1 換成 5；加一件 +1 星配件，每手期望值只多 0.208。實際的客人前十位還有一點看不見的不對稱（他最弱那色常只有 3–4 星），第 16 位以後幾乎完全對稱（§3.5）。
3. **Sirlin 的核心主張**：報酬要不對稱、而且難以比較（「extremely difficult to compare」）；要有一個大家都看得出來的強招當起點，yomi 的三層才轉得起來；選項一樣好就「falls apart」（§1.1、§3.2）。
4. **Marvel Snap 的三件事**：場地每場不同且分段揭露、加注把「把握度」變成決定、撤退不叫輸。團隊試了九種加注版本才定案（§1.3）。
5. **Balatro 的三件事**：籌碼 × 倍率兩軸、少數幾格被動小丑、Boss 盲改規則。小丑牌是原型覺得「lacking」之後才加的（2022 年 2 月，同月加了 Boss 盲）（§1.4）。
6. **Slay the Spire 的教訓**：敵人意圖原本不顯示、跟一命到底衝突，改成全亮＋確切數字；難度移到資源分配。**但這一招要先有資源可以分配才成立**（§1.5、§2 第 4 條）。
7. **Fire Emblem 的演變最貼近本遊戲的問題**：相剋的加減數字太小沒人理（一度拿掉）；加回來時不是加大數字，而是把報酬換成「對方不能還手」的節奏（§1.7）。本遊戲是另一個極端（數字大到一手半條血），同一招也適用。
8. **手法清單 17 條**（§2），有相依關係：亮意圖要配資源；加注與節奏類要先把單手擺幅降下來、對決撐到 5 手以上；乘法要換量尺。只拉長手數而每手仍是同一種三選一，會更無聊。
9. **唯一已經寫好只差打開的是三流派（`?fac=1`）**，但強度不確定；內容型的手法（客人癖好、場地規則、改規則配件、專輯 tag）不必動規則骨架，但每條都要過模擬。
10. 查不到的都列在 §4，沒有編引述。

---

## 附：這一棒留下的檔案

| 檔 | 內容 |
|---|---|
| `/tmp/claude-0/s/913273823859/scratchpad/v7/research/GENRE.md` | 本檔 |
| `/tmp/claude-0/s/913273823859/scratchpad/v7/research/NOTES-raw.md` | 研究過程的原始筆記（防重啟用，內容已全部併入本檔） |
| `/tmp/claude-0/s/913273823859/scratchpad/v7/research/scripts/eq.cjs` | 唯讀腳本：用引擎 `clash()` 排淨值表、解均衡 |
| `/tmp/claude-0/s/913273823859/scratchpad/v7/research/scripts/eq-out.txt` | 上面腳本的輸出 |
| `/tmp/claude-0/s/913273823859/scratchpad/v7/research/scripts/gcolor.cjs` | 唯讀腳本：量客人三色各出得到幾星（照第幾位），以及對應的均衡 |
| `/tmp/claude-0/s/913273823859/scratchpad/v7/research/scripts/gcolor-out.txt` | 上面腳本的輸出 |

## 來源總表

**David Sirlin**
- Designing Yomi — https://www.sirlin.net/articles/designing-yomi
- Playing to Win 第 7 章 Spies of the Mind — https://www.sirlin.net/ptw-book/7-spies-of-the-mind
- Designing Kongai — https://www.sirlin.net/articles/designing-kongai
- Solvability — https://www.sirlin.net/articles/solvability
- Balancing Multiplayer Games, Part 1: Definitions — https://www.sirlin.net/articles/balancing-multiplayer-games-part-1-definitions
- Rock, Paper, Scissors in Strategy Games（沒讀到全文）— http://oldsite.sirlin.net/articles/rock-paper-scissors-in-strategy-games.html
- Yomi 規則概要 — https://en.wikipedia.org/wiki/Yomi_(card_game)

**Marvel Snap**
- Apple〈Behind the Design: MARVEL SNAP〉— https://developer.apple.com/news/?id=sosm2p7q
- mobilegamer.biz〈Second Dinner's Ben Brode reveals Marvel Snap's recipe for success〉— https://mobilegamer.biz/second-dinners-ben-brode-reveals-marvel-snaps-recipe-for-success-literally/
- GDC Vault〈Designing MARVEL SNAP〉（影片，沒看）— https://www.gdcvault.com/play/1029024/Designing-MARVEL-SNAP
- 第三方聽講筆記 — https://docs.superhuman.com/@alexander-barabash/shared/designing-marvel-snap-61
- 規則 — https://en.wikipedia.org/wiki/Marvel_Snap

**Balatro**
- LocalThunk〈Balatro Timeline〉— https://localthunk.com/blog/balatro-timeline-3aarh
- rogueliker.com 訪談 — https://rogueliker.com/balatro-interview/
- 規則 — https://en.wikipedia.org/wiki/Balatro

**Slay the Spire**
- Game Developer〈Road to the IGF: Mega Crit Games' Slay the Spire〉— https://www.gamedeveloper.com/disciplines/road-to-the-igf-mega-crit-games-i-slay-the-spire-i-
- 規則與開發過程 — https://en.wikipedia.org/wiki/Slay_the_Spire

**寶可夢／Fire Emblem**
- https://en.wikipedia.org/wiki/Gameplay_of_Pok%C3%A9mon
- https://fireemblemwiki.org/wiki/Weapon_triangle
- https://fireemblemwiki.org/wiki/Break
- Nintendo Everything（轉述 GameSpot 訪談）— https://nintendoeverything.com/fire-emblem-three-houses-director-on-why-the-game-doesnt-use-the-weapon-triangle/
- 任天堂 Ask the Developer Vol.8 第 3 篇 — https://www.nintendo.com/us/whatsnew/ask-the-developer-vol-8-fire-emblem-engage-part-3/

**Inscryption／Reigns**
- Game Developer〈How a game jam on "sacrifices" became Inscryption〉— https://www.gamedeveloper.com/design/how-game-jam-sacrifices-became-inscryption
- https://en.wikipedia.org/wiki/Inscryption
- François Alliot〈Game Design Deep Dive: Creating an adaptive narrative in Reigns〉— https://www.gamedeveloper.com/design/game-design-deep-dive-creating-an-adaptive-narrative-in-i-reigns-i-
- https://en.wikipedia.org/wiki/Reigns_(video_game)

**猜拳理論**
- Patrick Honner, Quanta Magazine, 2018-04-02 — https://www.quantamagazine.org/the-game-theory-math-behind-rock-paper-scissors-20180402/
- Anthony Oakden, Game Developer, 2012-11-20 — https://www.gamedeveloper.com/design/rock-paper-scissors---and-why-games-don-t-really-get-it

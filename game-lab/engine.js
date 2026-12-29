// game-lab/engine.js — 品味對決 v4 pure rules engine (Agent A1).  SPEC-v4 §2.1（契約一字照做）、§2.2（content 由參數傳入）。
// No DOM, no Math.random, no Date. Every state object is plain JSON (save it as is); RNG = mulberry32 with its integer state in `.rng`.
// Browser: window.DipLabEngine ; Node: module.exports.  Content (content.js) is always passed in, never required.
//
// ============================================================================================================================
// API (VERSION 'lab-4'＝對決狀態；run.v === 5＝無限試煉)
// ----------------------------------------------------------------------------------------------------------------------------
// Constants  ATTRS ['c','o','h'] · ZH {c:'經典',o:'冷門',h:'硬蕊'} · ZH1 {c:'經',o:'冷',h:'硬'} · TIERS · TIER_AXIS · COLOR_RELIC
//            BEATS {o:'c',c:'h',h:'o'} (x beats BEATS[x]) · COUNTER_OF {c:'o',o:'h',h:'c'} (the attr that beats x) · beats(x,y)
//            CFG {playerHp 14, handSize 5, enemyHand 3, bagMax Infinity（包包不限，店主 11-16；--set bagMax=8＝舊規則對照）, retries 1, relicMax 3, threshold 2, maxRounds 6, aceStar 7,
//                 colorRelicBonus 1, dustcoverCut 1, cleanerTie 1, boostStar 1, bargainPick 3, mercy true}  (sim --set k=v 改這裡)
//            手牌 5 張＋王牌（FIXLIST 11：點牌才跳出三個屬性、平時疊成一排錯開；原版起手也是 5）；他的暗手維持 3 張。
//            你 14 聲望（無限試煉 §0；整趟帶著走，＝content.trial.youHp；v6 第 2 段 12→14）；客人 12、藏家 14（content.trial.guestHp），一晚版的 9 對 20–28 不用了
// Cards      topAttr(card) 峰值軸，並列 c→o→h · peak(card) max(c,o,h) · deckMain(cards, taste) 牌單主屬性（並列峰值各算一票，票數並列照 taste）
// Clash      clash(p, e, {threshold}) p/e = {attr, star, ace} -> {kind, toE, toP, blocked: null|'gap', by: 'p'|'e'|null}
//              kind ∈ counter|countered|mirrorWin|mirrorLose|tie（mirror＝比星分出勝負，含「剋不動改比星」）
//              王牌沒有「不會被剋」（FIXLIST 2）：王牌＝那軸 7 星，照三相剋＋差 2 星門檻（≤5 星剋不動它；王牌對王牌照三相剋）。p.ace／e.ace 只是標記
//            playerAhead(pHp, pMax, eHp, eMax) 比聲望條剩幾成（hp÷max，一樣算你贏；FIXLIST 3）· hpPct(hp, max) 畫面用的 %（四捨五入、≥0）
//            pctPair(pHp, pMax, eHp, eMax) -> {p, e} 結果句的兩個 %（字串；整數一樣但勝負分得出來時改一位小數，數字永遠跟勝負一致）
//              （v3 墊片：clash(pStar, pAttr, eStar, eAttr) 也收，第二波 B2 改掉 ui.js 的舊呼叫後可刪）
// Duel       enemyDef(content, id, {tutorial, pos?, seedKey?, runNo?, playerAce?, bossAce?, bossCard?, planner?}) -> eDef（pos＝無限試煉第幾位：聲望／品味／底氣／
//              出招難度／說真話機率照位數曲線、牌組照 trialDeck、eDef.ace＝他帶的王牌）· playerDef(content, {bag, ace, relics, hp?, maxHp?, atk?, def?}) -> pDef
//            startDuel(pDef, eDef, {seed, enemyAce?, script?, hintTable?}) -> {duel, events}
//            品味／底氣（SPEC 無限試煉 §0；逐字照 curve harness core.cjs modded＋TAKEN.half）：你剋中（counter 且 toE>0）＋你的品味；
//              half(x, D) = max(ceil(x/2), x−D) 套在被扣的那方（他扣你：先＋他的品味再套你的底氣；你扣他：套他的底氣）。配件先算、再算這兩項；
//              notes 多 {stat:'atk'|'def'|'eAtk'|'eDef', n, text}（text＝C.trial.notes 代入 n）。preview 與 resolve 走同一個 outcome
//            legalActions(duel) · isLegal(duel, act)          act = {i:0..handSize−1（0..4）, attr} | {ace:true}
//            preview(duel, act, eSide) -> {kind,toE,toP,blocked,by,notes}   eSide = {i, attr}（他手牌第 i 張）| {attr, star, ace}（假設值）
//            resolveTurn(duel, act, {forcedPlay?:{i,attr}, debugOutcome?:{kind,toE,toP}}) -> Event[]   (illegal act → [] and nothing changes)
//            view(duel) -> 公開資訊（§2.1.5；不含他這手出哪張、哪色、有沒有唬人）；多 pAtk pDef eAtk eDef、eDeck（公開牌單的星數 {id,c,o,h,tier,plus}）、
//              honesty.qNow（這手放水後的說真話機率的期望值；策略用，畫面不寫）、eTitle（無限試煉的稱號，guestTitle；沒有＝null）、eMain（客人主屬性 'c'|'o'|'h'｜null）
//            bestChip(duel, attr, {ace}) · blockedChoice(duel, attr) -> {i, attr} | null（用 attr 出會被 'gap' 擋下的那張；教學第 5 手）
//            Events {t:'hand', n, hint:{attr, line}, eHandN, pile}
//                   {t:'clash', n, pCard, pAttr, pStar, pBase, ace, eCard, eAttr, eStar, eAce, kind, toE, toP, blocked, by, hint, bluff, notes, pHp, eHp}
//                   {t:'wear', id, i, from, g, noisy?, n?, fair?, broke?}  v15 每出一次降一級：你剛出的那張（i＝台上第幾格）；緊接在 clash（tag）後面、draw 前面；clash／last／log 的 wear 是同一份（少 id、i）。draw 的 card 可以是 null（背包沒有了＝那格空著）
//                   {t:'draw', i, card, reshuffled}     {t:'over', win, by:'hp'|'rounds'|'pile', pHp, eHp, pMax, eMax, pPct, ePct, pct:{p,e}}
//            勝負：誰的聲望先 ≤0 誰輸；兩邊同一手都 ≤0、六手打完（rounds）、他牌出完（pile）→ playerAhead（比聲望條剩幾成，一樣算你贏）。
//            v9 不限手數（duel.noCap；店主 2026-12-22「取消六手的限制」）的場沒有後兩種：他出掉的也回他的牌堆底，打到有人聲望歸零
//            order per resolve: clash → draw (not after the ace) → over | hand
// Trial      無限試煉（run.v === 5；SPEC 無限試煉 §0–§2、map-engine §F）：序章打完＝第 1 位；一輪 5 位（一般 3、菁英、傳說藏家），打到輸為止；數字全在 content.trial
//            newRun(content, {seedKey, runNo（舊名 nightNo 照收）, ace, prologue?, relics?, bossAce?}) -> run    nextStep(run) → 'prologue'|'fight'|'duel'|'reward'|'level'|'retry'|null
//            current(run, content) · startFight(run, content, {tutorial?}) -> {duel, events, enemyId}   (run.duel already there → {…, events:[], resumed:true})
//            finishFight(run, content, duel?) -> {win, by, enemyId, met:[ids], offer, over, earn, pos, cls, heal, levelUps, aceWon}
//              贏：聲望 = min(上限, max(1, 剩下) + 3)；經驗 一般 2／菁英 3／藏家 4，滿「目前等級＋3」升一級（上限 +1、聲望 +1，再三選一）；連勝 +1；
//                走到中繼點那一位（第 10、20、30、50、75、100 位，之後每 50；SPEC §0「走到就記」：打贏前一位、advance 到那一位時記進 run.checkpoints，第 1 位不算；
//                jumpTo 不記）；打贏藏家 aceWon＝他的王牌（收進唱片櫃，畫面做）
//              輸：連勝歸 0；這一輪還能說情 → pending retry（同一位、同一副牌、聲望回到開打前 run.hpIn）；不能 → over 'dead'（沒有 'clear'）
//            順序：贏 → reward（挑唱片／配件）→ level（有升級才有，連升就連選）→ 下一位（第 5 位打完換新一輪：新面孔、說情重設、商店補貨）
//            classAt(pos) · roundOf(pos) · trialGuest(content, pos, cls) -> {hp, atk, def, planner, q} · trialDeck(content, id, pos, {seedKey, runNo, playerAce, bossAce, bossCard?, kin?})
//              -> {deck:[cards], ace, floor, buff, replaced}（換牌、加星、王牌全用 run 的雜湊 seedKey#runNo#pos，不碰對決亂數）
//              組牌快取（第 B 波 WP2-0）：選牌按條件分桶、只取前 k 張、同一組輸入記住（卡池＝content.cards 物件；卡的星數／tier／tune 視為不變），結果跟原本逐字相同；
//              _noCache（API 上的旗標，預設 false）＝true 時 trialDeck／radioPool 走原本的寫法（engine.test #25 對照）
//            roundGuests(run, content) -> [{id, pos, cls, hp, atk, def, hasAce, done, cur, title, main}]（這一輪 5 位）· levelOffer(run, content) -> [{pick:'atk'|'def'|'hp', n}]×3
//            nextCheckpoint(pos, content?) · toCheckpoint(run, content?)（從目前這位到下一個「在前面」的中繼點還有幾位：第 7 位 → 3、走到第 10 位 → 10）· runSummary(run) -> {reached, bestStreak, taken, wins, level, checkpoints, kept, aces?（解鎖制：這一趟收的頂點卡）}
//            restock(run, content)（每輪開頭補貨：箱子、櫃檯、特價箱；扣掉包包裡的）· fixBins(run, content)（舊存檔：只補缺的區、丟掉沒有的區；回 true＝有改）· fixBargain(run, content)（舊存檔停在開局特價箱還沒挑、箱子還擺換下來的舊牌：用現在的池子重擺；回 true＝有改）· jumpTo(run, content, pos)（?debug=1 的 __lab：直接跳到第 n 位）
//            第 A 波（店主 11-16）：
//              放水照位數機率：mercyPAt(content, pos, tier?)＝第 11 位起每手放水的機率（C.trial.curve.mercyP；第 1–10 位 1）。enemyDef 帶 eDef.mercyP（<1 才有）→
//                startDuel 存 e.mercyP、e.mercyKey（＝對決種子）；beginHand 這手放不放水＝hash01('mercy#'＋mercyKey＋'#'＋n) < mercyP（不取 duel.rng，每手照樣 8 次；
//                plan.mercy 記結果）。不放水的手：出招不鈍化（mercy 0）、說真話機率＝q。view.honesty.qNow＝期望值 1−(1−q)(1−qMercy×mercy×mercyP)
//              稱號：titleAt(content, pos, tier?)＝C.trial.titles[min(末, ⌊(位−1)/titleEvery⌋)]；guestTitle(content, pos, id, cls?, tier?)＝要顯示的（藏家、跟名字一樣＝null）
//              客人主屬性：roundMains(content, seedKey, runNo, 輪, order?) -> [5 個 'c'|'o'|'h']（一般 3 位三色各一，照「原本牌組的主屬性」對上最多的排列、一樣多照雜湊；
//                菁英／藏家照種子輪）· mainAt(run, content, pos) · guestDef(run, content, id, pos)（＝startFight／roundGuests／shopPolicy 用的 eDef，含 main、title、mercyP）
//                run.mainFrom＝第幾位起帶主屬性（newRun 1）；fixMain(run)：主屬性以前存的進行中 run（沒有 mainFrom）載入時補——這一輪開打過＝下一輪起才帶（說情重打＝同一副牌）
//                trialDeck 多收 o.main：牌組至少 round(deck.mainShare×張數) 張主屬性那軸最高的牌、其他格子另外兩軸輪流補、加星加在主屬性那軸；沒給 main／mainShare 0＝舊規則
//              出招偏主屬性（第 A 波審查）：C.trial.curve.mainBias {from, n}＝第 from 位起 enemyDef 帶 eDef.mainBias → startDuel 存 e.mainBias；
//                beginHand 挑計畫時主屬性那色的星數多算 n（不多取亂數）。duel.log 每手多記打完的 pHp／eHp（＋heal＝這手實際回的聲望，有才記）
//              櫃檯賣給老闆：移出包包只有 choose sell（見下面 Economy／sellQuote）；take 的 dropId、buy 的 sellId、buyBargain 的 sellIds → 'counterOnly'（不限張數時）
//            run 多 pos(1 起) round idx(輪內 0–4) order(這一輪 5 位) hp maxHp hpIn level xp atk def levelUps picks streak bestStreak checkpoints taken(收了幾張)
//            choose(run, content, ch) -> {ok, effects} | {ok:false, error}
//              ch: take／relic／skip／retry／end（v3）＋ bargainPick／buy／buyBargain／buyRelic（§2.1.6；錯的選擇完全不改 run）＋ level {pick:'atk'|'def'|'hp'}
//              賣回（第 A 波起只走櫃檯 sell；下面 buy {sellId}／buyBargain {sellIds} 只剩 --set bagMax=8 舊規則那條路）：只收包包裡、不是老闆送的（isGift）、不是種子（isSeed）的卡；送的 → 'giftNoSell'、種子 → 'seedNoSell'
//              buyBargain {ids:[1–3], sellIds?}：每張照特價（bargainPriceOf）分開算、一次付總和；effects 每張 {gainCard, spend: 那張的價}
//            包包不限張數（店主 11-16「手牌不要只限八張，可以無限多直到結束才重置」；CFG.bagMax＝Infinity，一趟結束 newRun 才重置，不跨趟）：
//              take 不用 dropId、buy 不用 sellId、buyBargain 不用 sellIds——第 A 波（店主 11-16「要去櫃檯賣給老闆才能移出包包」）：給了就 'counterOnly'（run 不動）；
//              bargainPick、收音機不會 'bagFull'。sell {cardId}：櫃檯賣給老闆，canShop（兩位客人之間）時賣一張：一般唱片半價；老闆送的、種子＝老闆收回 $0
//              （effects {loseCard, earn: 0, reclaim:'gift'|'seed'}；從 run.gifts／run.seeds 拿掉）。sellQuote(run, content, id) -> {ok, earn, reclaim} | {ok:false, error}（同一套檢查、不改 run）。
//              賣完包包不能少於手牌張數（CFG.handSize 5；片況的一趟＝cond.num.floor 8，見 bagKeep(run)）→ 'bagMin'。bagCap()（Infinity｜n）· bagLimited() · bagFull(run)
//              有上限時（sim --set bagMax=8）take／buy／buyBargain／runPolicy／shopPolicy 走舊規則那條路（逐字照舊；sell 照樣可用）
//            策略判斷「值不值得放進包包」：bagScore(content, ids)＝手牌 5 張每軸最大星的期望值三軸加總（精確解）；bagGain(run, content, id, drop?)＝收這張漲多少（負＝稀釋）
//              runPolicy 收獎勵：挑漲最多的那張，漲不到 0.005 就不拿；shopPolicy 'smart'：舊挑法＋要漲才買、不用賣，買完 thinPolicy 瘦身
//              thinPolicy(run, content) -> [{type:'sell', cardId}]：賣掉每一軸都排不進包包前 5 名的牌（deadWeight；第 A 波起送的、種子也交還 $0，先賣有錢拿的；包包剩 5 張停）
//            canShop(run) · canBargainPick(run)
//            收音機轉頻率（v5 第六項第二期，店主 11-15）：choose {type:'radio', cell}（cell＝八格之一，content.tunes.order）：canShop 才能轉（兩位客人之間）、每輪一次（第二次 → 'used'）；
//              抽卡池 radioPool(run, content, cell)＝trialPool（非頂點）∩ tune===cell ∩ SHELF_RARITY（普通／稀有／獨特）− 包包 − 現在架上的（一檔貨＝這一位的架子；之後幾位 shelve 跳過收音機那張）− 特價箱（池子 9 張與現在擺的）；
//              空的 → 'empty'（不算轉過、什麼都不改）。種子＝seedKey#runNo#radio#輪#cell（獨立，不碰 run.rng、不碰補貨）。抽到的放進 run.shop.bargain 第一格、記 run.shop.radio＝{cell, id}；
//              effects [{radio: cell, card: id}]。canRadio(run)＝canShop 且這輪還沒轉。tune 只用在抽卡池，outcome／星數不讀它（頻率不進戰鬥規則）
//            bargainPriceIn(run, content, id)：特價箱這一格的價＝電台那張照原價（priceOf：稀有度價；特價箱封頂 $300 會被低買高賣）、其他照 bargainPriceOf；buyBargain 用它
// Seeds      從唱片櫃挑牌開局（SPEC 從唱片櫃挑牌開局 §0–§1；引擎不碰存檔：「擁有」由畫面傳進來，owned＝函式 id→bool｜陣列｜{id: truthy}）
//            newRun 多收 seeds:[ids]（0–3 張，CFG.seedMax；第 D 波 o.seedMax 蓋過）：序章那一趟不收；頂點卡、不存在的卡、重複的丟掉。包包＝種子＋老闆送的（這次王牌那組）補到 4 張
//              （種子跟送的重複：送的往下補下一張）；特價箱 3 張照舊 → 7 張。run.seeds＝包包裡從唱片櫃帶來的（不能賣回換錢；第 A 波起可以在櫃檯交還老闆 $0，
//              交還就不再是種子；舊規則路 buy／buyBargain → 'seedNoSell'）；run.gifts＝這一趟實際放進包包的老闆送的（isGift 照它）
//            canSeed(content, id)（卡存在、不是頂點卡）· isSeed(run, content, id) · seedPolicy(content, ids, n?)（自動遊玩：照最高星挑；同星看總星、再看 id）
//            bossAceFor(seedKey, runNo, ace)（這一趟藏家帶哪張王牌＝newRun 的 run.bossAce；存檔遷移用）
//            這一趟出現過的：run.entered＝進過包包的（獎勵、買的、特價箱的；老闆送的、種子不算）、run.drops＝客人掉落（打贏客人的獎勵候選，沒拿的也算；序章男子掉的 Eminem 也算：它在他牌組裡、他一定打出來，店主 11-13）
//            keepCandidates(run, content, owned) -> [ids]（一趟留一張的候選：entered＋drops，已經擁有的、頂點卡不列）
//            keepOne(run, content, id, owned) -> {ok, error}（只在這一趟結束後、只能一次；run.kept＝那張）
//            v15 打贏他，你要哪一樣（content C.v15.want；dev/v15/SPEC.md §2.2；存在 run.want15，run.want 是想要清單）：
//              wantOf(run, content) -> {pos, one, boss, l:{k, a?, id?}|null, r:{k, c?, n?, all?}|null, pick:null|0|1, kept? 開打過了, n? 藏家木箱幾張}｜null
//                左 k：more 多一張｜fresh 三張全新｜same 都是他的主打 a｜his 一定有 id 這張｜tag 有一張帶籤；右 k：wash 免費洗一張（all 1＝全部洗好，洗不動的也行；第 2 輪起）｜cash 多給 n 元（一輪比一輪多）｜crate 木箱多一張｜gear 配件也給你（c 'clean' 整場沒被剋｜'chain' 連剋 n 次）
//              choose {type:'want', i:0|1}（還沒開打都能改；錯誤碼 off｜notNow｜locked｜badPick）· wantGot(duel, run) -> {c, ok, bad, n, need, best?}｜null（有條件的那一種打到哪裡）
//              finishFight 打贏多 out.want＝pending.want15＝{k, ok, a?, id?, n?, c?, all?}（tk、crate15、錢當場記；cash 另有 out.wantCash）；輸了不動；gear 做到＝pending.need 'cardThenRelic'
//            runPolicy(run, content, {preferRelic}) · shopPolicy(run, content, 'none'|'smart', {thin?}) -> [ch] · thinPolicy(run, content) -> [ch] · bargainPolicy(run, content) -> ch
// Ace        換王牌（店主 11-13：開局不再三選一、沿用上次那張；想換跟老闆說＝換流派。流派目前只決定王牌那張、老闆送的四張、教學手牌，沒有被動規則）
//            店主 11-16「換流派只能每局一開始，中間不能換」：就是這條（只在第 1 位開打前）；能換到哪派、哪張看解鎖（見 Unlock）
//            canSwitchAce(run, content)：這一趟第 1 位還沒開打（序章那一趟＝序章打完、第 1 位開打前）；run.fought＝這一趟跟客人開打過（startFight 記，序章不算；
//              舊的 run 沒有這欄：第 1 輪的說情用掉了＝打過第 1 位）
//            switchAce(run, content, tier) -> {ok, effects:[{ace, from}, {loseCard}…, {gainCard}…]} | {ok:false, error:'badAce'|'notNow'|'same'}（錯的不改 run）
//              王牌換掉；包包裡老闆送的（run.gifts 還在包包裡的）原位換成新流派那組（照順序、跳過包包裡已經有的：種子、特價箱、買的；不夠就少）；其他不動。
//              run.gifts、run.taken 跟著改；藏家王牌撞到新王牌就重抽（bossAceFor：雜湊，不碰 run.rng）；店裡擺著、現在進了包包的那幾張下架
// Apex       頂點卡純輔助卡試做（店主 11-15；只在 ?apex=1：畫面／sim 每次把 {apex:true} 傳進 startFight，不存在 run 裡）。scratchpad v5/apextrial 的 FRAME.md（規則）、CONTRACT.md（給畫面的 API）。
//            旗標關時下面這些全部不走：duel 沒有 apexMode、run.aceId 不讀，舊行為一字不改（engine.test 逐一驗）。
//            能力資料＝content.apexTrial（hall／pearl／heresy 各 15 張 {card, id, name, text, timing, op, params, hold}；winHeal＝旗標下打贏回幾聲望）。
//            apexList(content, tier) · apexAceId(run, content)（run.aceId 在這派名單裡＝它，否則 C.aces[run.ace]）· abilityOf(content, cardId) · APEX_OPS（原語、參數範圍、可用時機）
//            newRun 多收 aceId；switchAce(run, content, tier, {aceId})：同一派換卡只改 run.aceId（effects [{ace, from, aceId, fromId}]）；換派照舊再設 aceId
//            startFight(run, content, {apex:true})：序章那場不開（序章照舊 7 星教學）；duel.apexMode、duel.p.ability（能力複本）、duel.p.apexOn（null｜{n, heal?, reveal?}）
//              playerDef(content, run, {apex:true}) 的王牌＝apexAceId 那張＋ability；startDuel(pDef, eDef, {apex:true})
//            你的王牌不比星：legalActions 不列 {ace:true}、isLegal 擋 {ace:true}；view.ace＝null（王牌不能當唱片丟）、view.aceCard 照舊
//            canApex(duel)（只會回聲望的能力在聲望滿時＝false，view.apex.full 給畫面寫原因）· activateApex(duel) -> Event[]（[{t:'apex', n, card, id, name, op, timing, heal?, reveal?:'honest'|'bluff', pHp}]；不合法 []、什麼都不改；不取 duel.rng、不推進手數）
//            resolveTurn(duel, {i, attr, apex:true})＝先 activateApex 再結算（act.apex 但 !canApex → 不合法）；preview(duel, {…, apex:true}, eSide)＝假設這手發動（不寫回）
//            時機：hand＝發動那手；duel＝發動那手起到這場結束；hold＝還沒發動前每手套 hold 小效果，發動＝放掉它、換這手的 op。一手最多一個王牌效果
//            outcome 的步驟（FRAME 1.4）：①你 +N 星 ②他 −N 星 ③判相剋（剋得動門檻 pThr、以小搏大）④改寫比星（比星多算、同色同星扣他、比星輸不扣）⑤配件 ⑥品味
//              ⑦剋中多扣→剋中加倍→拆穿（他這手是看得出來的唬（feintOf）而你剋中＝抓到唬人；11-17 起跟結果句的「你看穿了！」同一個判準）⑧彈回一半（他品味前）⑨他的底氣 ⑩他的品味 ⑪你的底氣 ⑫被剋少扣／減半（最少扣 1）⑬拆穿回血（扣完聲望後）
//            clash 事件多 apex: null｜{id, op, src:'on'|'hold', first, hit, dE, dP, d, h, caught, pStar, eStar}；notes 多一句 {apex, op, src, d, h, hit, text}（text＝content.apexTrial.notes／holdNotes 代入）
//            view 多 apex {card, id, name, text, timing, op, params, hold, can, used, on, live:'on'|'hold'|null, full}、apexReveal（看穿：發動那手、揭曉前 'honest'|'bluff'；11-17 起照 feintOf＝結果句的唬：明指出的不是提示那色、半指正好出他說不出那色＝bluff，不露一律 honest）
//            finishFight：duel.apexMode 時打贏回 content.apexTrial.winHeal（沒給＝C.trial.heal）。藏家、客人帶的王牌照舊 7 星、沒有能力
//            策略：policies 在 duel.apexMode 且 canApex 時自己決定發動（會讀的＝期望增益 ≥ APEX_TAU[第 n 手]；整場型第 1 手就發動；回聲望＝聲望 ≤ 上限 − N；
//              看穿＝用「知道真假」的資訊價值；新手、只出最大星、兩步公式、跟提示同色＝第 1 手就發動；亂出＝每手 1/6；先知＝有好處就發動）
// Assist     v6 第 3 段「王牌＝輔助牌」出貨（店主 11-28 第 2 條、12-01；規格與量測 scratchpad v6/s3/design.md、engine.md）。content.assist.on 不是 true＝這一段一行都不走（跟 a605b245b 逐字；sim 驗）。
//            assistCfg(content) -> content.assist | null。開著時：startFight／encStart 沒給 o.apex＝輔助牌（上面 Apex 那套，序章照舊 7 星）；給 {apex:false}＝現行 7 星（網址 ?apex=0）
//            名單：apexList(content, tier)＝assist.list[tier]（每派 2 張，第 1 張＝這派預設；assist.trial true＝C.apexTrial 15 張試做），assist.abil 蓋過 C.apexTrial 那張的能力；
//              apexAceId 沒挑過＝名單第 1 張（異端＝Rallizes，不是 C.aces 的 Filth）；ownedApex＝解鎖的派、名單那兩張都擁有（不用收）；bossCardFor 解鎖那派帶名單第 1 張、三派都開不帶試做卡
//            不翻面：assist.encore false＝輔助牌沒有翻面（養成 Lv2 起才有）。打贏回：assist.winHeal {normal, elite, boss}（null＝照 C.trial）
//            開局 5 張：giftsOf(content, tier)＝content.gifts[tier]＋assist.gift5[tier]；newRun／isGift／applySell／switchAce 都照它；序章那趟劇本外的那張排牌堆最後（教學六手不變）
//            debuff 原語（APEX_OPS 的 debuff:true；DEBUFF_OPS）：不取 duel.rng（亂數流不分支）
//              deckCut {n, ace?, hand?}（這手）：他還沒出的牌（牌堆＋暗手，扣掉這手要出的那張）拿掉最大星最高的 n 張（並列：牌堆先、總星高、id）；ace＝他的 7 星王牌也算。
//                牌出完照舊＝這場結束、比聲望（by 'pile'）。事件 {t:'apex', cut:[ids]}；view.eCutIds（累計）
//              seal {n?}（整場型；下一手起 n 手，沒給＝整場）：他剩下的牌三色星數加總最高那色出不了（計畫跳過；唬人／讀你落在那色改另一色；招牌那手最強軸是那色＝不走招牌）。
//                view.eSeal（生效那手）、eSealNext（還沒到期）、eSealTo；事件 seal
//              plainHint（整場型）：下一手起提示一律明指（view.ePlain）· eHandCap {n}（整場型）：下一手起他的暗手只補到 n 張（view.eHandCap）——量過不出貨，留給之後的配件／天賦
//              結果句 content.assist.notes（deckCut {d}、seal {x}／sealN {n}、deckCut0＝沒牌可拿）；策略：每種策略都第 1 手發動（亂出照舊 1/6）、guestDist 認封色、estStars 扣拿掉的
//            王牌養成（存檔層）：assist.grow {need:[Lv2, Lv3], max, cards:{卡 id:[Lv2 格, Lv3 格]}}（格＝{encore?, encN?, op?, params?, text?}）
//              立功＝這張王牌在主線對決有發動、這場打贏：finishFight 多回 aceXp 1|0（輔助牌模式、不是序章；切磋不回）。畫面記進 save.aceXp {卡 id: 次數}
//              aceLvOf(content, xp) -> 1..max · growAt(content, id, lv) · abilityOf(content, id, lv)（Lv2 起照格蓋；encN＝翻面加成的數字，進 duel.encNum）
//              aceGrowView(content, id, xp) -> {lv, xp, next, left, max, nextText, nextKind 'encore'|'encN'|'num'|null, nextN, ability, nextAbility}（畫面角標、挑王牌面板、唱片資訊）
//              fixAceXp(content, xp) · aceLvsOf(content, xp) -> {id: lv≥2}（newRun o.aceLvs → run.aceLvs）· aceGain(content, xp, id, n) -> {xp, before, after, lv0, lv, up, ability}（不改傳進來的表）
//              setAceLv(run, content, id, lv)：立功當下升級，這一趟下一場起生效。view.apex.lv（Lv2 起才有）
//            舊存檔：進行中的一趟照舊（4 張送的不補；run.aceId 不在名單＝回預設；打到一半的那場照開打時的模式）；沒有 save.aceXp＝每張 Lv1
// Gear2      v6 第 4 段發燒配件 11 件（店主 11-28 第 5 條、12-01「朝 debuff 想」；設計與量測 scratchpad v6/s4/design.md B 節、規則層 s4/engine.md）。content.gear2.on 不是 true＝這一段一行都不走（跟 0907a571a 逐字；sim n60 驗）。
//            資料：content.relics 帶 g2（'debuff'｜'cond'｜'grow'｜'cost'）與 fx 的那 11 件；content.gear2 {on, rewardTwo, reward:[ids], gear:[ids], pref:{id: 分數}, ui}
//            g2On(content) · g2List(content, 'reward'|'gear')（關著＝[]）· relicOk 關著擋掉帶 g2 的（newRun、獎勵、攤位、買都拿不到）· playerDef 關著把身上帶 g2 的濾掉（不生效）
//            relicObj 多複製 fx（clone）、g2、note2（view.relics[] 也帶，畫面畫說明框灰字／小紅點）
//            開打（startDuel，他牌堆洗好、補暗手之前；不取 duel.rng，雜湊 g2#標籤#hkey）：fx.cls（只對 normal／elite／boss）；cut n＋cutMode 'rand'＝牌堆非王牌隨機拿 n 張（E.cut 累加，
//              跟輔助牌 deckCut 同一份）；eHp −n（最低 1，上限不動）。st.g2 {start:[{relic, cut:[ids]}|{relic, eHp:−n}]}；view：有 st.g2 就給 eCutIds（輔助牌關著也給）、第 1 手多 g2Start（複本；沒發生事＝沒有鍵）
//            outcome（顏色配件之後、品味／底氣之前；preview 與 resolve 同一條路）：blockHit（他剋不動你：blocked 'gap'＋by 'e'）、combo（上一手 P.g2prev 剋中＋這手剋中）、fullHit（一般配件 ≥ need）、
//              hit（剋中）、hurt（被剋多扣；note {relic, text: note2, cost:true}）、wornHit（聽膩的那張剋中）、bluffHit（他第一次 feintOf 唬人，一場一次：commit 記 E.g2bluff）；
//              他扣你那段：atkFirst（每場他第一次扣你，他的品味少算 n；commit 記 E.g2atk）。結果句＝relics[id].note（clash.notes 的 {relic, text}；畫面靠 relic id 閃圖示、蓋「唬」章）
//            resolveTurn：身上有 combo 那件才記 P.g2prev {n, kind}
//            finishFight（打贏、非序章）：唱片架 rack／max＝帶著它每贏 rack 位聲望上限 +1（最多 max；run.g2rack 計數、run.g2rackHp 加了幾，舊檔沒有＝0）；
//              那一下 out.effects 多 {t:'rack', n:1, k, max}、run.pending.rack {k, max}（重新整理照畫）。rackView(run, content) -> {id, every, max, k, wins, left}｜null（說明框進度）
//            菁英／藏家獎勵池＝relicPool ∪ gear2.reward；rewardTwo：抽到的都是舊的＝再用雜湊（seedKey#g2r#runNo#pos）補一件新的（不取 run.rng；Lv10 三選一已經 3 件＝第三件換成新的）
//            攤位 wcRelics（器材行／老闆的倉庫／市集器材／轉蛋）＝原本 ∪ gear2.gear；relicPref（自動遊玩）認 gear2.pref。序章三選一、櫃檯照舊
//            存檔層：fixGear2(run, content)＝關著（退回開關）把身上、領獎框、攤位這一格的新配件拿掉（回 true＝有改；開著不改）。打到一半的那場照開打時的配件打完
// Unlock     流派與頂點卡靠遊戲解鎖（店主 11-16；scratchpad v5/unlock 的 BRIEF.md、CONTRACT.md）。引擎不碰存檔：「擁有」由畫面傳進來（owned＝ownedFn 那三種形狀）
//            TIER_BEATS {pearl:'hall', hall:'heresy', heresy:'pearl'}（流亡剋殿堂、殿堂剋異端、異端剋流亡＝冷剋經、經剋硬、硬剋冷）· unlockChain(start) -> [初始, 它剋的, 再下一派]
//            apexCards(content, tier?)（頂點卡：三派預設＋試做名單，照 TIERS、名單順序）· tierOfApex(content, id)
//            unlockedTiers(content, owned, {start?}) -> [tiers]（擁有那派任一張頂點卡就解鎖；start＝初始流派／目前在玩的那派，一定算）
//            ownedApex(content, owned, {tiers?|start?}) -> [ids]（擁有的頂點卡＋已解鎖各派預設那張）· nextUnlock(tiers) -> tier|null（鎖著、被某個已解鎖的派剋的那派；0 或 3 派＝null）
//            unlockMigrate(content, owned, lastAce) -> {tiers, apex, own:[ids]}（舊存檔：lastAce ∪ 擁有頂點卡的派；own＝要補記成擁有的 lastAce 那派預設那張，src 'start'）
//            newRun 多收 unlocked:[tiers]、start、apexOwned:[ids]（只有旗標開才給）。沒給 unlocked＝舊行為（sim、舊呼叫：三派都能用、藏家照 run.bossAce），run 一個欄位都不多
//              給了：run.unlock {tiers, start, apex:[ids]|null}（開局快照；tiers 一定含 start 與這次的王牌）、run.acesWon [ids]（這一趟打倒藏家收的，每張一次）、
//              run.bossCard（這一輪藏家帶的頂點卡＝bossCardFor：①還有鎖著的派→nextUnlock 那派預設那張 ②三派都開、旗標開→一張還沒擁有的試做卡（先別派；
//              雜湊 seedKey#runNo#bossApex#輪，不碰 run.rng）③其他＝content.aces[run.bossAce] 照舊）；newRun、每輪開頭、jumpTo、switchAce 重算。o.aceId 要擁有才收（旗標開）
//            finishFight 多回 aceFirst（這一趟第一次收這張）、aceNew（開局時還沒擁有）、aceUnlock（這張讓哪一派解鎖｜null）；aceWon＝藏家這場真的帶的那張（duel 牌單裡的頂點卡）
//              run.unlock 時每張新卡 run.taken +1（舊行為：一趟只算一次）
//            unlockTiersOf(run, content) · ownedApexOf(run, content)（開局快照＋這一趟收到的）· aceChoices(run, content) -> {tiers, apex:[ids]|null}（換王牌能換的）
//            switchAce 多兩個錯誤碼：'locked'（那派還鎖著）、'notOwned'（旗標開：那張還沒擁有）；檢查順序 badAce → notNow → locked → notOwned → same
//            fixUnlock(run, content, {unlocked, start?, apexOwned?})：載入存檔時把 run 對齊存檔（畫面每次 loadSave 呼叫；apexOwned 有給＝現在開著 ?apex=1）。
//              舊的進行中 run（沒有 run.unlock）補上快照（打過藏家＝aceWon 那張算這一趟收的）；已經有的換成存檔現在的 tiers／apex（旗標只看網址）；
//              還能換王牌、王牌是沒擁有的試做卡 → 回預設；這一輪藏家的卡重算（藏家那場打到一半／剛打完領獎 → 不動）。回 true＝有改
// Economy    台幣行情（FIXLIST 8＋X／Y 契約；數字在 content.economy，這裡的 ECON 是沒給時的預設）
//            categoryOf(card)：地區台灣 → 'tw'；否則第一個曲風（genre-tree 頂層十類，electronic → 'elec'）；對不到 → null · GENRE_BIN
//            rarityScore(card) ＝ c＋h＋(o===5 ? 1 : 0) · rarity(card) → 'common'≤5｜'rare'6｜'uncommon'7｜'epic'8｜'legendary'≥9｜'apex'（tier hall／pearl／heresy）
//              RARITY（由低到高）· FEATURE_RARITY ['epic','legendary'] · SHELF_RARITY ['common','rare','uncommon'] · SHOP_ORDER（上貨順序）
//            topAxes(card) 峰值那幾軸（並列都算）· bargainLane(card) 特價箱的色（峰值那軸，並列取後面那軸）· priceOf(content, card|id)：特價箱的卡（bargain.pool＋retired 換下的舊特價箱）＝bargainPriceOf；其他＝economy.price[rarity]（800／1000／1200／3000／4000；頂點 8000 先備好、不上架）
//            bargainPriceOf(content, card|id)：economy.bargain[最高星 1–3] ＝ 100／200／300 · relicPrice(content, id)：relics[id].price ?? economy.relicPrice（3000）
//            sellValue(content, card|relicId) ＝ floor(價 × sellRate 0.5) · moneyText(n) ＝ 千分位字串（1200 → '1,200'；C.shopUi 的字串自己帶 '$'）
//            guessBonusOf(content) ＝ 序章猜唱片猜中給多少（content.guessBonus.money；沒設＝0）。newRun(content, { prologue: true, guessRight: true })＝開局多這筆、記 run.guess（店主 12-10）
//            isGift(run, content, id)：老闆送的（這一趟王牌那組的四張＋王牌本身）。第 A 波起櫃檯 sell 收（老闆收回 $0）；舊規則路 buy sellId／buyBargain sellIds 照舊 'giftNoSell'。
//              客人丟的、買的、特價箱的照舊半價。take 的 dropId（拿掉一張）只剩 --set bagMax=8 舊規則那條路（包包滿才要）
//            run.shop（restock：newRun 與每輪開頭；種子＝seedKey#runNo#shop#輪，不碰 run.rng；架上唱片 lot 開時見下面 Lot）：
//              { bins: { [key]: [ids] },     // content.bins（bins.js：每個 key { key, label, zh, pool, front }）的每一區：
//                                            //   feature 2–3 張（economy.featureStock；只抽史詩／傳奇）；jazz tw rock elec soul hiphop citypop classical world folk indierock indiepop blues
//                                            //   new picks 各 4–6 張（economy.stock；只抽普通／稀有／獨特）；照 SHOP_ORDER 上貨、全店同一輪不重複；
//                                            //   不上你的王牌、包包裡的、特價箱的、頂點卡；display:true 的區（舊牆面）不賣
//                relics: [ids],              // 櫃檯 2–3 件（economy.relicStock；relicShop.pool 扣掉身上的）
//                bargain: [ids],             // 特價箱 6 張＝經／冷／硬各 2（bargain.pool 12 張洗牌；「色」＝bargainLane：峰值那軸、並列取後面那軸 硬→冷→經）
//                bargainPicked: boolean,     // 開局挑三張（免費）做過沒；只在第 1 位之前（canBargainPick：run.pos === 1）
//                radio: {cell, id} | null,   // 這一輪收音機轉到的（每輪開頭 restock 清成 null；舊存檔沒有這欄＝這輪還沒轉）
//                firstGuestInside: boolean, // UI 用
//                lot: {…} }                  // 一檔貨（下面 Lot；content.lot.on 關＝沒有這欄、bins 照上面的舊補貨）
// Lot        一檔貨（第 B 波 SPEC-B §3、§5；店主 11-16「固定一大批輪流上架，打完傳說藏家整批換新」）。數字＝content.lot（沒給的欄位用 LOT）：
//              { on: true, size: 100, floor: 5, feature: 6, show: 3, featureShow: 2, firstCurated: true, wantP: 0.35, wantMax: 3, firstShow?: n }
//            run.shop.lot＝{ no＝抽的那輪, src 'cur'（第 1 輪、策展池 bins[k].pool）|'all'（第 2 輪起、全卡池 bins[k].all＝content.deriveAll 推的）,
//              bins {k: [ids]}（輪流上架的順序，想要的排最前）, cur {k: 下一位從第幾張接}, gone [ids]（這一檔從架上買走的，不再上架）,
//              want [ids]（這一檔因為想要清單進來的）, told [ids]（畫面寫：吐司過的；engine 不讀）, fb? [keys]（沒有 all、退回 pool 的箱） }
//            run.want＝想要清單快照（newRun o.want：字串、去重、留最後 200；沒給＝[]；ui 每次載入重同步）。不升 RUN_V（舊 run 沒有 lot → fixLot）
//            restock（newRun、每輪開頭、jumpTo）：收音機清空 → stockBins（舊箱子迴圈原封不動；lot 關＝它就是 run.shop.bins，lot 開＝結果丟掉、只消耗 #shop# 亂數）
//              → 配件 → 特價箱 →（lot 開）drawLot（亂數 seedKey#runNo#lot#輪）→ shelve。→ 配件、特價箱 lot on／off 逐字相同；lot 關＝WP2 以前逐字相同
//            lotQuota(content) -> {k: 張數}：FEATURE feature；其他每箱 floor＋剩下的照各箱 all 張數比例（最大餘數法，同分照 SHOP_ORDER；沒有 all 的箱用 pool）＝合計 size
//            drawLot(run, content)：每箱可抽＝來源 uniq − 查不到 − 稀有度不合（FEATURE 史詩／傳奇、其他普通／稀有／獨特；頂點自然不在）− 特價箱（新舊）− 王牌 − 包包
//              − 前面箱子抽到的（全檔不重複）；第 2 檔起沒有 all（或空）→ 退回 pool、lot.fb、lotWarn[k]＝true（sim 印警告）。想要清單：見 §5（每檔重洗順序、每張擲 wantP、最多 wantMax）
//            shelve(run, content)：每箱從 cur 往後拿 show（FEATURE featureShow；第 1 輪有 firstShow 用它）張，跳過包包、gone、收音機這輪那張、查不到的；繞一圈為止 → run.shop.bins
//            advance：輪首 restock；其他每位客人之間 shelve（沒有檔／不是這一輪的檔先 fixLot）。序章那次直接 return（第 1 位＝newRun 那批）；說情重打不換
//            jumpTo：restock 後再 shelve idx 次（沒買東西時＝正常走到這一位）· choose buy：買走的進 lot.gone（櫃檯賣、特價箱、收音機不動）
//            fixLot(run, content)（ui.js loadSave：舊 run 沒有 lot、形狀壞、不是這一輪的檔）：同種子重抽，先扣掉這一位架上的；這一位架上的排在各箱最前、cur 指在後面
//              → 下一位接著上沒擺過的；架上原樣不動。want／told 不是陣列補 []。lot 關不做。回 true＝有改 · lotOk(run, content)
//            lotLeft(run, key)：這一檔這一箱還沒賣掉的（扣包包、gone、收音機那張；含現在架上的）→ 畫面選空箱字 · stockBins(run, content, st) · LOT · lotCfg · lotWarn
//            fixBins／fixBargain 的暫時 run 帶 want:[]（想要清單不影響補的那幾張）
// Ids        mapIds(v, map, merge?)（第 B 波 SPEC-B §2.2；ui.js migrateIds 呼叫）：深走訪，「整個字串剛好是 map 的鍵、不含 |」的值與物件鍵換成 map[字串]；
//              鍵換完撞在一起 → merge(先的, 後的, 鍵)（沒給＝後蓋前）；不改傳進來的、跑兩次一樣
// Daily      今日推薦集點卡（第 B 波 SPEC-B §4；純函式，存檔與日期在 ui.js）：
//            dailyPick(content, {day, known, owned, want, tunes}) -> id|null：非頂點、非特價、非王牌、沒擁有、沒認識過（想要清單裡的例外）；權重 想要 ×5、tunes（≤2 格）的頻率 ×3（相乘）；
//              k＝hash01('daily#'+day+'#'+id)^(1/w) 取最大（同一天同輸入＝同一張）。known／owned＝函式｜陣列｜{id: 值}
//            dailyReward(content, {n, owned}) -> [3 ids]：史詩／傳奇、非頂點／特價／王牌、沒擁有；經冷硬（topAttr）各取 hash01('dailyReward#'+n+'#'+id) 最小的，缺色從別色補
// WaveC      第 C 波：獎勵與店內攤位（scratchpad v5/wave-c SPEC-C；給畫面的契約 build/CONTRACT.md）。數字＝content.waveC（沒給的用 WAVEC；全關＝舊行為逐字相同）
//            run 多 far0、road、lexp{gig,home,promo,packet,demo}、tickets、chestDry、dare{round,mode}|null、dareLast、consign{card,due}|null、fortune、safety、found、cpFrom?、stats.c（計數）
//              newRun 多收 bestFar、chestDry、safety、from（中繼點開局：pending draft、pos 先 1）；fixWaveC(run, content, {bestFar, chestDry})＝舊 run 補欄位、濾掉不在卡池的 id
//            打贏一般／菁英 → pending reward kind 'loot'（三張蓋牌 cards／src／gold／packet、skipCash 400）；藏家 → kind 'chest'（踢館帖撐完四張＋$5,000：out.dareCash）；
//              take 收的＝撿來的（run.found：sellCore 賣回 $400）；skip 有 kind＝+$400（effects {cash}）；finishFight 多回 packetCash（紅包已入帳的那筆）
//            輸：序章照舊 → run.safety 而且第 1 位 → pending retry {free, safety}（新手保底一次）→ 說情 → 死
//              v143 S-04 說情那次多一個選法：choose {type:'retry', shop:true}＝用掉同一次機會、先回店裡（序章免費、備用說情那兩種不給：error 'noShop'）→ run.again {pos, id, seed}：
//              同一位客人、同一副唱片、同一顆種子（當下就抽好，逛店不能重抽）；againOf(run)＝還在等的那一場（沒有＝null）；startFight 用掉，advance／jumpTo 清掉。舊存檔沒有這格＝照舊
//            advance 換輪（補貨之後）→ pending stall {after, cp, first, groups:[[k,k],[k,k]], pick, q, k, post, cur, done}；choose stallPick {group}、stallAct {act,…}、stallLeave；
//              stallResume(run, content)（cur 是 null 而且 k<q.length → 重進那一站）；guestDef／roundGuests 帶踢館帖（dare）、roundGuests 藏家格帶算命（fortune）
//            choose draft {cardId}|{pick}（中繼點開局選秀；做完 pos＝N）；canBargainPick／canSwitchAce 看 run.cpFrom
//            sellCore(run, content, id)（賣回規則，不看時機）＝sellQuote 去掉 canShop；keepCandidates 扣 stats.bought；客人補償 trialGuest 加 content.trial.guestHpSteps
//            setCtx({owned, tunes})（畫面 boot 設一次；金邊、公關片先扣擁有的、公關片兩格頻率 ×3；sim 不設）· gigPrice · gigKeepN · lexpBase · stallLadder · stallUnlocked
//            draftPlan · expLevel · wcCfg · wcTh · wcPool · floorAt · lootRow · chestRow · stallSession · cPolicy（runPolicy 遇到 stall／draft 交給它）
// Career     第 D 波樂歷（scratchpad v5/wave-d SPEC-D §2；給畫面的契約 build1/CONTRACT.md）。純函式、不碰存檔；數字＝content.career（沒給的用 CAREER）
//            newRun 多收 talent {atk, def, hp, xp, plea, money, pay, rare}、seedMax、relicPick、goldAdd（＝talentArgs 給的；全沒給／全 0＝run 一個欄位都不多）
//              → run 多 talent（非 0 的級數）、xpMul／xpFrac（局內經驗）、plea（備用說情）、payMul（酬勞）、goldAdd（戰利品列金邊 +n）、relicPick（菁英／藏家配件幾選一）
//            輸：序章 → 新手保底（第 1 位）→ 這一輪的說情（retryLeft）→ 備用說情（run.plea：pending retry {plea:true}；choose retry 扣 run.plea、不每輪補）→ 死
//            careerCfg · careerGain(content, runSummary(run), {best, tier, quit, open}) · posFought(run)（放棄時站著那一位打完了沒）· careerLevel(content, xp) · careerXpAt · careerPoints(content, career) · talentCost · talentOpen
//            talentBuy／talentSell／careerRespec（回新的 career）· talentArgs(content, career) · applyTalent · gigRoom(run, content) · ladderList／ladderAt／ladderNext
//            careerDraw(content, key, level, owned) · profLevel · profGain · profFirst · careerDeposit(content, save) · careerFix(content, career) · seedsOf(content, ids, max)
//            第 I 波 I-0（SPEC-I §7；契約 wave-i/build0/CONTRACT.md）：curve.table（100／150／250／350／500／650／800）· careerGain 多收 first（第一趟保底到 lexp.firstLv、回 first＝補了幾點）、
//              lowMul（覆寫新手倍率；顯示用）· careerLive(content, run, {best, tier, xp})（一趟裡的樂歷細條）· careerRecurve(content, career)（曲線改了補抽的等級）
//            局內：xpNeed(T, level)（Lv1→2＝trial.firstNeed）· levelHpAt(T, level)（Lv1→2＝trial.firstHp）；gainXp、選秀照它們；expLevel(N, content)＝逐位累計（量測用；draftPlan 照舊封閉式）
// Factions   第 D 波棒二三流派（?fac=1 試做旗標；SPEC-D §3.2–§3.5、§3.10、§4.2、§6-3；給畫面／sim 的契約 build2/CONTRACT.md）。數字＝content.factions（facCfg）
//            newRun o.fac:true → run.fac {picks:{id:1}, tal:{}, trialNodes:{}}（存在 run 裡；沒旗標的頁面續玩照樣生效）；startFight 照 run.fac 給 playerDef {fac}（序章不給）
//            → duel.p.fac（派）、p.fx（facFxOf：被動＋本派選項）、p.facN（這場計數）、stats.fac；outcome 的派別路（被動＋代價＋第二招），notes 多 {fac, kind, n, text}
//            levelOffer：逢 levelEvery 級多第 4 格 {pick:'fac', id}（佔那一級）；{draft:true}（選秀）不出 · choose level {pick:'fac', id} · choose draft 送 fac → 'bad'
//            facCfg · facPickDef(content, tier, id) · facFxOf(content, run, tier) · facDue · facOffer · fixFac(run, content)（讀檔整理）· FAC_OPS
//            apexAbilityOf(content, cardId, run)：?fac=1&apex=1 同開（run.fac）＝照 content.factions.apexSwap 換一格；沒有 run.fac＝abilityOf 逐字照舊。新 apex op critAdd（只給換一格用）
//            第 D 波棒三派樹（?fac=1；SPEC-D §3.6–§3.7；契約 scratchpad v5/wave-d/build3/CONTRACT.md）：content.factions[派].tree 九格 a1–c3、treeCost、treeStart（'first'＝本派格先出）
//              存檔 career.tree[派]（careerFix→treeFixOne）；treeList · treePoints · treeWhy · treeBuy／treeSell／treeRespec · treeArgs(content, career, ace)＝newRun 的 facTal（off＝{}）· facTalOf
//              進局 run.fac.tal：facFxOf 多 deep／deepCell／deepPer（finishFight 打贏多回、out.deep）、spine（刺蝟）、tieHeal（圈內人）、pick2（levelOffer 出兩個）；choose retry 的 pleaHp
//              ?fac=1 那一趟的客人 content.factions.guest {hpSteps, atkSteps}（guestDef；只在 run.fac）＝棒三的 G3／「整體變簡單」調法
// Trial      第 D 波棒三試煉階級（SPEC-D §5）：trialCfg 依序疊 C.trial.tiers（addMerge 相對值；add:{healAdd}）· trialTiers · trialFix · trialPick · trialRecord（TRIAL_PASS 21）· runSummary.tier
// Encore     第 I 波 I-1「安可」（scratchpad v5/wave-i SPEC-I §1、附錄 Y；給畫面／sim 的契約 build1/CONTRACT.md）。數字與字＝content.encore（encCfg；on false＝兩半都關、逐字現況）
//            每張王牌多一條「條件 → 加成」：條件 caught 看穿｜combo2 連剋兩手｜sameWin 同色比贏｜lowhp 聲望 ≤ lowPct%（只配回聲望型）；加成 again 再發動／王牌回到手上｜star 下一手 +1 星｜
//              hit 下一手剋中多扣 2（倍數之後、他的底氣之前）｜heal 回 2（當場、跟同一手其他回聲望取大）。一場一次；頂點卡發動那手不算（下一手起）、7 星王牌丟的那手就算；
//              成立了還沒用到、這場就結束 → duel.over.encCarry {give}、finishFight 寫 run.encCarry、下一次 startFight 吃掉（說情重打也算；只留一場；一趟結束清掉）
//            encoreOf(content, entry, tier)（頂點卡：自己寫的 encore 優先、沒寫照 byFamily）· aceEncoreOf(content, tier, fac)（7 星王牌；fac 異端＝facHeresy）· encoreLine／encoreTag（說明句、籤）
//            abilityOf／apexAbilityOf 多 encore（換一格照換後的家族）· playerDef o.encore → encNum、encText、aceEnc · startDuel opts.encore／encCarry → duel.p.enc、encPrev、encAce|apexHist、stats.enc
//            startFight：主線對決（非序章、o.encore !== false）自動開；resolveTurn：encFire（丟王牌）→ outcome（encBonus）→ … → encoreStep（aceUsed、補牌之後、finish 之前）→ {t:'encore'} 事件
//            pAceStar(duel)（安可回來的王牌 6 星：actPlay、bestChip、view.aceStar、pubOpts）· view.enc · encorePolicy(name)（sim 量上界：會湊條件、安可盤一定丟）· debugOutcome.caught（e2e）
// Spar       活店第二階段「切磋」（＝店主說的遭遇戰；scratchpad v5/liveshop SPEC-H §7、§8；給畫面／sim 的契約 p2/CONTRACT.md）。數字＝content.encounter（sparCfg；on false＝不出）
//            熟客第 6 位起、一般客人位、每輪最多一次（hash01，不吃 run.rng）走到對戰台嗆你；短局（雙方聲望＝上限＝六成）；贏了三張蓋牌挑一張（唱片櫃／包包模式）或 $200；輸了不扣
//            欄位一律叫 spar（規格寫 enc；run.stats.enc 是翻面的）：run.spar {round, pos, who, state, mode?, loot?, taken?, skipped?}、run.stats.spar、run.stats.c.income.spar
//            encOffer(run, content) · encView(content, who) · encDef(run, content, who) · encStart(run, content, {apex}) · encFinish(run, content, duel, {reward, owned}) · encVoid(run)
//            encLoot(run, content, duel, {reward, owned}) · fixEnc(run, content?) · encPolicy(run, content, {policy, reward, owned}) · encPending(run) · sparCfg · sparMode · sparDeck(content, who, posEff, {main, tier})
//            choose：encOpen／encAccept／encDecline {lapse}／encTake {id}／encSkip。fightSetup(run, content, o)＝主線 startFight 與切磋 encStart 共用的開局參數（你這一邊）
//            強度（下半，主線 11-21 裁定「牌組身分跟強度分開」）：熟客一律出自己那 7 張（sparDeck：照等效位數只補星、不換牌）；強度＝等效位數 posEff＝pos＋off＋位移
//              的客人參數（品味、底氣、讀你、放水…）＋短局 content.encounter.short；encounter.ace true＝照一般客人機率帶王牌（試調用，出貨不開）。數字與量測見 p2b/SIM.md
//              審查修正（p2b）：位移 posAdd 可以是照位數走的折線 [[第幾位, 位移], …]（sparAddAt）——全程 +31 讓前期切磋比主線難很多、後段又比主線好打；
//              改成每一段跟同段主線一般客人首戰勝率差不多（sim 分段表、LS5 分段門檻）。數字與量測見 p2b/fix/SIM.md
// Lineup     第 I 波 I-2 上場＋耐聽（scratchpad v5/wave-i SPEC-I §3、§5、§10；給畫面／sim／e2e 的契約 wave-i/build2/CONTRACT.md）。數字＝content.lineup／content.wear（luCfg／wearCfg）；
//            開關＝newRun o.lineup／o.wear（沒給＝content 的 on）；關著 run 一個欄位都不多、策略全走 lineupOn(run) 分支的舊程式（sim 旗標關逐字現況）。
//            run：lineup [ids]|null、bench、lineupFresh、lineupDue、lineupFrom、lineupBonus?、wear {id:{g,n}}、rested、wearPos?；換輪攤位 pending 多 lineup {pick, bench, quiet}
//            choose：{type:'stall', act:'lineup', ids, bench}／{type:'lineup', ids, bench}／{type:'lineupSwap', inId, outId}／{type:'benchSwap', inId, outId}（luChoose）；
//              其他選擇做完 luBagSync（新進包包＝lineupFresh；離開＝上場空一格 lineupDue、wear 拿掉）
//            lineupOn · wearOn · luRound(run)（這一輪是上場制）· wearRound(run)（這一輪算耐聽；v6 第 2 段 run.wearFrom 可以比上場制早）· benchN(run, content) · wornCard(content, run, id) · wearLayers · lineupOf(run, content) · lineupPolicy(run, content) -> {ids, bench}
//            lineupQuiet · lineupPrep(run, content) -> [choose…]（sim／自動遊玩：開打前）· luMains · luScoreOf · fixLineup(run, content, {on, wear})
//            fightSetup：上場制那幾輪包包＝lineupOf、耐聽開著唱片＝wornCard 拷貝；startFight：這一位第一場 → opts.wear（duel.wearOn、duel.p.plays）、duel.lineup；
//            view.hand 每張 worn／ear；finishFight：wearRecord → out.effects [{t:'worn', id, n}]、pending.worn；advance 換輪 luNewRound（坐板凳回滿；上場制之前的輪回 backPre 格）
//            v6 第 2 段：teaOf(run, T, content)（冬瓜茶那一杯 {kind, hp, price, wash?, plus?}）· teaWashPick(run, content, id?)（冬瓜茶會洗哪張；null＝沒有聽膩紀錄）；
//              choose stallAct drink tea → effects {drink:'tea', hp, teaWash?: id}，plus＝留在攤上（cur.teaDone）可以再點一杯熱美式／高粱
//              luNewRound(run, content)（換輪那一步：坐板凳／整輪沒出回滿、backPre 回格；只給試玩面板 tryBack 用，遊戲照舊在 advance 裡叫）
//            策略：bagScore(content, ids, run)（上場制：每軸前三 1／.5／.25＋夠格第 6–9 張）、deadWeight(…, run)、thinPolicy 上場制不賣、runPolicy／cPolicy 會挑上場
// Market    第 I 波 I-3a 市集殼（scratchpad v5/wave-i SPEC-I §6；錄音室試錄 wave-d SPEC-D §3.8；給畫面／sim／e2e 的契約 wave-i/build3/CONTRACT.md）。數字＝content.waveC.stall.fair（fairCfg）
//            content.waveC.stall.mode 'market'（fairOn）＝攤位一次攤開＋每輪 slots 個時段（中繼點 relaySlots）＋收攤（剩下時段 ×slotCash）；'pick'（引擎預設）＝C 波二選一逐字
//            pending {type:'stall', mode:'market', tiles, free, slots, left, went, acts, seen, cur}＋C 波退路四鍵（groups:[['dig','snack']]、q:[]、k:0、post、pick:null）；分流看 pending.mode
//            choose：stallEnter {kind}（進攤不扣；算命打開就翻第一張）、stallAct（第一個動作扣時段；單次的攤自動關；back／skip／done／tickets 0＝回攤位不扣）、stallLeave（收攤）
//            kind 沿用 C 波 id（snack＝飲料攤〔I-3a 只有冬瓜茶〕、gear＝小物攤〔配件那半〕、market＝黑膠特賣）；免費格 studio／dare／consignGet
//            run.fortune 市集＝陣列 [{slip:'boss'|'elite'|'aces'|'top'|'omen', round, …}]（換輪清；guestDef 凶籤那位品味 +omenAtk、roundGuests fortunes／omen）· fortunesOf(run)
//            樂歷 Lv4／6／7（needs 'market'）→ newRun marketTiles／fortuneFree／digN；newRun o.facLv3 → run.fac.lv3（試錄第 III 層）
//            marketView · studioOffer · fixMarket（讀檔）· isMarket · fairCfg · fairOn · fairValue；cPolicy 市集分支 marketPolicy（o.slotMin、o.whim、o.flips、o.studio）
//            第 I 波 I-3b 市集新攤（SPEC-I §6.3；契約 wave-i/build3b/CONTRACT.md）：開關 fair.newStalls（nsOn；關著＝I-3a 逐字）——唱片醫生 doctor（第 doctor.from 個市集起抽；
//              wash {cardId}／press {cardId, attr}：只壓 run.lineupFresh、+1 到 5 為止、每張 1 次、每趟 pressMax、一次 acts 個動作）、飲料攤三杯（熱美式／高粱＝run.drink {kind, left}，
//              advance 每打完一位 −1；playerDef 加品味／底氣、高粱 st.p.drinkPen＝outcome ⑪′ 每場第一次被剋多扣、跟冷門代價取大）、小物攤轉蛋機 gacha（cur.gacha、gachaCell 六格）
//              run 新鍵 plus {id:{c,o,h}}（wornCard／playerDef 先加星再算聽膩）、pressN、drink、moodSeen；策略 drinkPick／doctorPlan／gachaWant（o.press／o.gacha／o.drink＋估值旋鈕）、luMainsX（上場讀籤）
//              算命心情題（店主 11-23；不看 newStalls）：stallEnter／flip 收 ans {q, o} → pending.moodAns、run.moodSeen；moodAsk · moodOf · moodResult · moodPrep · moodIndex（題庫畫面 fetch、引擎只給純函式）
//            v6 第 7 條 挖寶攤盲挑（店主 11-28「只能抽一張，最好是王牌等級，選定後才揭曉」）：開關 waveC.stall.blind.on（blindOn；關著＝逐字照舊）——三張背面那色 blind.star（5）星、
//              不能再翻（reroll＝badAct）、蓋著的不記進 road（沒翻開＝沒看過）；策略只看背面（顏色、金邊）估值 digBlindPick（那色那池的樣本平均漲幅）· digBlindPick · blindOn
// Policies  policies[name](duel, R, mem, content) -> act：random, high, counterHint, formula, mirrorHint, thoughtful, oracle, novice(=counterHint)
//            只有 oracle 讀 duel.plan／e.hand／e.pile；其他只看 view(duel)＋content。thoughtful 照 curve harness：讀實際（加星後）的公開牌單、
//            用放水後的 qNow、溢出傷害不算（打到 0 為止）、同分先取那軸星高的再取總星小的（tieHigh）
//            runPolicy 的升級照 harness MIX（A D A H D A X D A H；X＝引擎沒有「不加」，改拿聲望上限）
//            v7 骨架（dev/v7/SPEC.md §3）：v7readerH · v7reader · v7safe · v7back（看 view().eBacks；沒有色背＝humanRead／thoughtful／novice／formula，逐手相同）
// v8        「唱片行本身要好玩」（dev/v8/SPEC.md r2；施工筆記 dev/v8/build/NOTES-E1.md）。開關與數字在 content C.v8；只有 v8Of(content, o) 讀它。
//            newRun(content, {v8}) 快照 run.v8（序章那一趟也寫；序章那一場本身沒有）；fightSetup → startDuel(…, {v8, pTag}) 快照 duel.v8（V8_DUEL＝tag）＋duel.pTag（這一場牌堆裡帶籤的那幾張）。沒有快照＝沒有 v8。
//            唱片籤 run.tag {id: 'first'|'mint'|'sign'}：tagOf · tagSet(run, content, id, k) -> {ok, id, k, from}｜{ok:false, error:'off'|'badTag'|'notInBag'|'ace'} · tagDrop · tagSync（choose 包裝層、switchAce 叫）· tagsOf
//              對決：outcome 最後一步 tagStep → r.tag {k, to, n}；clash 事件／st.last／log 多 tag、緊接一個 {t:'tag', k, n, to, id, hand}；preview.tag；view().tags（對齊 hand）／pTag／lastTag；簽名剋中＝encWhen 回 'sign'（{t:'encore', via:'sign'}；v8.1：四種翻面條件都吃）
//              v8SignState(duel|run, content, {apex}) -> 'on'|'done'|'none' · v8TagInfo(duel|run, content, k, {apex, v8}) -> {k, name, fx, line, sign?}｜null（唱片資訊那一行；簽名照實寫）
//              來源：finishFight 戰利品列／寶箱 v8RowTag → pending.tags，choose take 帶進包包（effects {tagCard, k}）；sellCore 回 tag、applySell effect 帶 tag
//            盲選：run.shop.blind {pos, packs:[{id, price, tag?}×2], bought: null|索引}（v8.2 S2 兩包挑一；舊存檔 {pos, id, price, tag?, bought} 照讀）（advance／jumpTo／draftDone 換：v8BlindRoll）· blindView(run, content)（拆開前只有三個詞；packs 兩包）
//              · choose {type:'blindBuy', which} -> 錯誤 off／notNow／noBlind／badPack／sold／owned／bagFull／noMoney；effects 多 {blindBack: 收回那包}
//            唱片醫生整新：doctorGoods 多 cur.mint／mintN／mintMax／mintPrice；choose {type:'stallAct', act:'mint', cardId} -> 錯誤 mintMax／notInBag／ace／minted／money
//              v8.1（NOTES-E3）：mintQuote(run, content, cardId) -> {ok, id, from, price}｜{ok:false, error}（整新先問；不改 run）· mintCan(run, cur)（整新那顆鈕亮不亮）· doctorCan(run, cur)（醫生還有沒有事做）
//            盲選第二個詞 v8BinWord(content, card) -> {bin, zh}｜null（曲風那一箱；策展箱的卡改寫曲風箱；找不到＝ui.blindPop）
//            委託（第 2 棒；dev/v8/build/NOTES-E2.md）：run.ask {round, pos, who, id, bin, k, state 'open'|'got'|'done'|'kept'|'gone', paid?, kv?}（advance／jumpTo／draftDone：v8AskRoll；要 tag 也開著）
//              askView(run, content) -> {who, name, id, bin, binZh, dec, ini, k, tagZh, state, live, onShelf（在哪一箱｜null）, price, lines{open,openMute,hint,ini,got,thanks,kept,lapse,more,bar,bar0,give,keep,pick}, paid?, swap?（got：能換籤的那幾張）}｜null · askLines · askSwapIds
//              v8.3 T6（NOTES-E5）：run.ask.like＝[像的 id…]（ask.like 開著出題時挑；同一箱、一張同年代不同開頭、一張同開頭不同年代；跟目標一起插在那一箱中間：v8AskLay）· askView.like [{id, by, onShelf}] · v8AskLike
//              v8.3 T2：v8TagInfo(src, content, k, {plain:true})＝店裡吐司用的通用效果句（不套 v8SignState）
//              choose buy 目標那張（open、這一輪）→ state got、扣錢、不進包包（effects {askGot, who, spend}）；{type:'askGive', cardId} → 退實付、那張換籤（effects {askGive, who, refund}＋{tagCard, k, from}）
//                -> 錯誤 off／noAsk／notNow／noCard／notInBag／ace／sameTag；{type:'askKeep'} → 進包包（effects {gainCard, askKeep}）-> 錯誤 off／noAsk／notNow／owned／bagFull。got 沒決定就開打＝自動留著
//            策略（第 2 棒）：v8Pol(run, o)（有 run.v8、o.v8pol 不是 false）· v8AskPolicy · v8BlindPolicy · v8MintPick · v8TagTarget（換籤／整新：沒籤 → 上場的 → 出最多次〔stats.v8.plays〕→ 主力分數）· _v8Pol
//              shopPolicy 開頭做委託、買完配件後買盲選（扣完留得下 blindKeep）；runPolicy 戰利品同分（tie）拿帶籤的；doctorPick 洗、壓之後整新。出牌不另外寫（evPick 的 preview 已經含籤）
// v7      「讓對決更好玩」（dev/v7/SPEC.md r2；進度 dev/v7/build/NOTES.md）。開關與數字在 content C.v7；只有 v7Of(content, o) 讀它。
//            newRun(content, {v7}) 快照 run.v7＝{rules:{a2:true…}, <開著那幾條的數字節>}（序章那一趟不寫；o.v7＝v7Parse 吃的值：false／'0' 全關、'all'、'a1,a2' 清單、沒給＝照 content）；
//            fightSetup → startDuel(pDef, eDef, {v7}) 快照 duel.v7（只留 V7_DUEL 那幾條；序章那場、有劇本、切磋不寫）。沒有快照＝舊規則，run／duel／view 不多欄位。
//            V7_RULES · V7_SEC · V7_DUEL · V7_IMPL（已經接上引擎的規則；做完一條加一條）· v7Parse · v7Of · v7Duel · v7On(run｜duel, id) · backOf(card) · v7Backs(hand) · v7Colors(backs) · v7Safe(S) · v7Hide(duel)（蓋一張開著沒）· v7HidDist(view)（蓋著那張可能是什麼）· v7Held(view)（他可能出得了的顏色）
//            A4 翻面（E2；現成的 Encore 機制改設定）：fightSetup 把 run.v7.flip 交給 playerDef（序章、切磋、?fac=1 不給）→ v7Flip 蓋掉出貨六張的 ability.encore：
//              Lv1 就有（flip.lv1）、when 一律 flip.when（caught）、give 照 flip.give（'again' 再發動一次｜'hit' 下一手剋中多扣 flip.hit）、Lv2／Lv3 再多扣 flip.lvHit（'hit'＝加進 enc.n；'again'＝enc.plus）、
//              flip.readCaught＝他想抓你上一手（why 'read'）而你剋中也算看穿（{t:'encore', via:'read'}）。trialGuest 的被唬到多扣＝flip.readHit（0＝拿掉）。
//              v7FlipCfg(V, cardId) · v7Flip(ability, F, lv) · v7AbilityOf(content, cardId, lv, V) · aceGrowView(content, cardId, xp, V) · view().enc 多 n／plus／nextPlus／read／via
//            配件線（E2）：C1 主修一件——isMajor · majorsOf(run, content) · relicClash(run, content, id, drop) · relicFree（清單不出另外兩件）· relicNeed(run, content, id) -> {full, major, drop}（畫面：換主修）·
//              relicGive(run, content, id, drop) -> {ok, drop}｜{ok:false, error:'owned'|'badDrop'|'major'}（所有發配件的地方都走它；choose 的 relic／buyRelic／stallAct 多一個錯誤碼 'major'）
//              C2 櫃檯每輪 n 件——restock → counterPick(run, content, run.v7.counter)（整個配件池用雜湊挑、不取亂數）· counterPool
//              C3 帶一件開局——carryOffer(content, relics, o) -> null｜{n, list, ask}（畫面開局前問）· newRun 的 o.carry（挑的那幾件）→ relicStart · v7ForRun(content, o)
//                carrySet(run, content, relics, id) -> {ok, relics, from}｜{ok:false, error}（畫面第四段：挑完王牌才問帶哪一件；只在第 1 位開打前；重算 run.relics 與這一輪櫃檯的配件 counterNow，不取對決亂數）
//              C4 配件數字與字——fightSetup → playerDef(…, {rfx}) → relicV7（把 run.v7.relics 的 fx 與字疊到對決裡你身上的配件；序章、切磋不疊）· relicInfo(content, id, run.v7)（畫面拿字）·
//                outcome：舊五件先看 fx（colorHit／guard／sameHit）、沒有才退回 CFG；新鍵 backHit／combo3（P.g2prev.k）／caughtHit · handPlusOf(run, content)（側袋：手牌多一張；benchN 不再算它）· g2Start 事件多 backs（a1 的場）
// v9      （dev/v9/SPEC.md；底座筆記 dev/v9/build/NOTES-BASE.md）。開關與數字在 content C.v9：duel（對決線）、tal（天賦線）兩塊是規則類，plant 是畫面類（引擎不讀）。只有 v9Of(content, o) 讀它。
//            newRun(content, {v9}) 快照 run.v9＝{duel?: {rules:{raise:true…}, …那一塊的數字}, tal?: {…}}（序章那一趟也寫；o.v9＝v9Parse 吃的值：false／'0' 全關、'all'、'duel.raise,tal' 清單、沒給＝照 content）；
//            fightSetup → startDuel(pDef, eDef, {v9}) 快照 duel.v9（只留 V9_DUEL 那幾塊，形狀跟 run.v9 一樣；序章那場、有劇本、切磋不寫）。沒有任何一條開著＝沒有快照＝現在的規則，run／duel／view 不多欄位。
//            V9_NS · V9_DUEL · v9Parse · v9Of · v9Duel · v9On(run｜duel, 'duel.raise') · v9Get(run｜duel, 'duel.may.decoy', 預設) · v9Num(run｜duel, 'duel.read.start', 預設)（都從快照取，不從 content 取）
//          v9 對決線「他舉一張，也可能換一張」（SPEC 第 1 節；施工筆記 dev/v9/build/NOTES-DUEL.md；規則名 duel.raise／may／noHalf／hideFrom／noneFrom／readFrom／first／demo／arc）：
//            客人的數字：trialGuest(content, pos, cls, tier, v7, v9)（第 6 個參數＝run.v9；guestDef 帶、切磋與試玩不帶）→ guestV9：照實率第 1–5 位照 honest 表、半指拿掉、
//              不舉牌的手第 noneFrom 位起、讀你第 read.from 位才開、聲望照 arc.hpAdd；試煉階級的差額照舊疊（「話少」改成照實率少、「不說」第 6 位起就有）。trialTiers(content, run｜快照)＝這一趟要顯示的階級名與那一行。
//            beginHand（8 個亂數不變；新的抽選全走 hash01）：plan.ri＝舉的那一張、plan.mi＝掛也可能的那一張（他手牌的格子，不出引擎）、plan.demo＝示範偷換的那一手。
//              鐵則：有舉牌的手 plan.idx 一定是 ri 或 mi。duel.e.pos＝第幾位（V9_POS 那幾條開著才記）；duel.e.hup＝原本蓋著、因為被舉而翻開的那一格；duel.v9demo＝0 待演／n 演在第 n 手。
//            view() 多 raise／may／eOut／words／aceWord（eBacks 的格子多 up 旗標）；clash 事件與 duel.last 多 v9:{raise, may, slot, demo?}（格子編號＝這一手開始時 view 的；抽牌也不挪）；duel.log 不多欄位。
//            純函式：v9Raise(duel)（這一場舉不舉牌）· v9Word(duel, act, which?) -> 'win'｜'lose'｜'tie'｜'unk'｜null · v9Peek(duel, act) -> {e:{hit,to}｜null, p:{hit,to}, zero, kill}｜null · v9StepAt(階梯表, 第幾位)
//            newRun(content, {v9demo:true})＝這一趟要示範偷換（run.v9demo 0 → 演在第 n 手｜−1 沒機會演）；序章那一場（教學劇本／跳過教學）不寫 duel.v9，只記 duel.v9show（startDuel 的 {v9show:true}）＝view 照樣給舉牌、詞、預告；跳過教學那一場（沒有劇本）他照「手上有才出得了」挑牌（舉的封套色＝他說的＝他出的）。
//          v9 整包輪流（店主 2026-12-22；規則名 duel.deck；程式與原話在 lineupOn 下面「v9 整包輪流」；裁定 dev/v9/build/RULINGS.md 17 起）：整趟都是：台上 5 張（＋run.handPlus）、其他在卡池；
//            出掉的那張放回卡池底、從卡池頂抽一張補同一格（duel.deck true；duel.p.draw 當成一條隊伍，duel.p.disc 不用；'draw' 事件照舊）。切磋也是；序章那一場與有劇本的教學照舊。view().pool＝卡池幾張（只有這種場有）。
//            開著的一趟沒有上場制（lineupOn 是 false、lineupPrep 回 []）、run.v7 沒有 b2／b3；run.fresh＝這一輪新拿到的（fresh0＝剛打完那一輪的，換輪時移過去）；側袋＝手牌多一張。deckOn(run) · deckLive(content, v9) · freshOf(run) · docFresh(run) · slotOn(run, content)
//            ladderList／ladderAt／ladderNext(content, level, v9)：整包輪流開著＝Lv3 那一格不列「上場多帶一張替補」（bench），列「開打換一張台上的唱片」（swap1）。規則上線前開的一趟：fixLineup 讀檔時換過來（正在打的那一場照舊打完）
//          樂歷 Lv 3「開打換一張台上的唱片」（店主 2026-12-23；裁定 RULINGS.md 87 起；程式在 legalActions 上面）：talentArgs 的 tableSwap → run.tableSwap → duel.tswap＝{left, did?}（整包輪流、背包不是空的才有）。
//            第一手丟出去之前可以換一次：canTableSwap(duel) · tableSwap(duel, i) -> {t:'tswap', i, out, card}｜null（那張放回背包底、背包頂那張補上同一格；不取亂數）· weakOnTable(duel) · tableSwapPick(duel)（策略）。
//            view().tswap＝還能換幾次（有這個獎勵的場才有這個鍵）。切磋、序章、有劇本的教學不給；說情重打＝新的一場＝又有一次
// v9 天賦 （dev/v9/SPEC.md 第 3 節；施工筆記 dev/v9/build/NOTES-TAL.md；程式在樂歷那一段的後面「v9 天賦」）。content C.v9.tal＝rules（一格一條）／bins／rows／nodes／ui。
//            存檔 save.career.board＝{fav, own, on, best}（careerFix 板子開著才補）；板子開著時 careerPoints 只算板子買的格＋備用說情、talentArgs 不給舊七條、多回 board。
//            newRun(content, {board:{fav, find, kit}}) → run.v9.tal.board（只放生效的；空的不寫＝跟沒有樂歷的一趟逐位元相同）。之後改存檔不影響這一趟。
//            talCfg · talOn · boardView(content, career, owned)（樂歷頁要畫的全部）· boardBuy · boardUse · boardFav · careerRespec（全部重配）· boardArgs · boardSum／boardLines（下一趟摘要）·
//            boardRun(run, content)（這一趟我帶了什麼）· boardRecord(content, career, runSummary)（履歷）· talBoard · talHas(run, 格) · favBin(run) · favHit(run, content, id)（本命唱片）·
//            favBinOf · favIndex · swapInfo(run, content)／choose {type:'relicSwap'}（換一批；run.swapLeft）· run.shop.lot.keep（老闆幫你留的那幾張）· pending.fav（多看的那一張）· run.stats.tal
// ============================================================================================================================
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DipLabEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VERSION = 'lab-4';
  const RUN_V = 5;                                   // 無限試煉（v4 一晚版是 4；存檔 v4→v5 丟掉 run）
  const ATTRS = ['c', 'o', 'h'];
  const ZH = { c: '經典', o: '冷門', h: '硬蕊' };
  const ZH1 = { c: '經', o: '冷', h: '硬' };
  const BEATS = { o: 'c', c: 'h', h: 'o' };          // 冷剋經、經剋硬、硬剋冷：x beats BEATS[x]
  const COUNTER_OF = { c: 'o', o: 'h', h: 'c' };     // COUNTER_OF[x] = the attribute that beats x
  const beats = (x, y) => !!x && !!y && BEATS[x] === y;
  const TIERS = ['hall', 'pearl', 'heresy'];
  const TIER_AXIS = { hall: 'c', pearl: 'o', heresy: 'h' };
  const COLOR_RELIC = { c: 'obi', o: 'testpress', h: 'stylus' };          // X剋中多扣 1

  const CFG = {
    playerHp: 14,        // 無限試煉 §0：你開局的聲望（＝content.trial.youHp，check-content 對；v6 第 2 段 C.repWear 12→14）；只用在沒有 run 的對決（教學重看、直接開打），一趟的聲望照 trialCfg youHp
    handSize: 5,         // FIXLIST 11：你的手牌 5 張（＋王牌格）；從包包抽、打出一張補一張、牌堆抽完把丟過的洗回；也是賣回之後包包最少要留的張數
    enemyHand: 3,        // 他的暗手維持 3 張（H5-A：他 3／4／5 張對通關率影響 ≤2 點，5 張反而讓 S2／S6 餘裕少 1–2 點）
    // 包包上限：店主 11-16「手牌不要只限八張，可以無限多直到結束才重置」→ Infinity＝不限（一趟結束 newRun 才重置）。
    //   sim --set bagMax=8 回到舊規則對照（choose／runPolicy／shopPolicy 走舊的那條路，一字不差）；null／0 也當不限（bagCap）
    bagMax: Infinity, retries: 1, relicMax: 3,
    threshold: 2,        // D §5 規則 4：被剋方星數 − 剋方星數 ≥ 2 → 剋不動，改比星
    maxRounds: 6,        // D §5 規則 6：第 6 手結算完還沒人倒 → 比聲望條剩幾成（playerAhead），一樣算你贏。v9 不限手數的場（st.noCap）不看這個數字
    aceStar: 7,
    colorRelicBonus: 1,  // 原版側標／神秘見本盤／黑膠唱針：那色剋中多扣 1
    dustcoverCut: 1,     // 防塵套：每場第一次被剋少扣 1
    cleanerTie: 1,       // 洗碟水：tie 時你扣他 1
    boostStar: 1,        // 重量盤／絕版編號標／內圈刻字：那色出招時 +1 星（王牌不加）
    bargainPick: 3,      // 每一趟開局特價箱挑 3 張（序章與再挑戰一趟都一樣；只在第 1 位之前）
    seedMax: 3,          // 從唱片櫃帶來開局的種子最多 3 張（店主 11-13 §0：種子制；第二趟起才挑）
    mercy: true,         // 原版 aiPlan 的 mercyLevel（你落後時他出招變鈍，roguelike.html:3618-3624）；sim 可 --set mercy=false 對照
  };
  // content 沒給時的預設（＝content.js 的 C.honesty／C.planners／C.economy／C.trial；直接呼叫 startDuel 的地方不傳 content 也不會壞）
  // 誠實度只在引擎裡（照實出的機率 q）；畫面上不寫任何誠實度字（FIXLIST 6，店主 2026-11-08 06:05）
  const HONESTY = { honest: { q: 1 }, sometimes: { q: 0.8 }, often: { q: 0.75 }, veteran: { q: 0.75 } };   // FIXLIST 10 平衡 R1（FIXLIST 11 H5-1 照用）
  const PLANNERS = { easy: { w: 0.45, nz: 2.4, mercy: false }, normal: { w: 0.6, nz: 1.4, mercy: true }, hard: { w: 0.7, nz: 0.8, mercy: true } };
  const DEFAULT_HINTS = { c: ['c1', 'c2', 'c3', 'c4', 'c5'], o: ['o1', 'o2', 'o3', 'o4', 'o5'], h: ['h1', 'h2', 'h3', 'h4', 'h5'] };
  const HINT_SEEN_MAX = 200;                         // run.hintSeen 最多留幾句（舊的先丟；約 1.5 KB）
  // 台幣行情（FIXLIST 8＋X／Y 契約）：唱片照稀有度定價、特價箱每張照最高星、櫃檯配件一件 3000、賣回半價
  const ECON = { start: 1000, win: { prologue: 0, normal: 1500, elite: 2500, boss: 3750 },
    price: { common: 800, rare: 1000, uncommon: 1200, epic: 3000, legendary: 4000, apex: 8000 },
    bargain: { 1: 100, 2: 200, 3: 300 }, relicPrice: 3000, sellRate: 0.5, stock: [4, 6], featureStock: [2, 3], relicStock: [2, 3] };
  // 無限試煉（＝content.js 的 C.trial；沒給時的預設）。曲線 V3（../curve/curves.cjs：舊版 roguelike enemyForDepth 的形狀＋甲的斜率）
  //   ＋店主 11-16「前期太簡單」：只動第 1–4 位（q.easy 1→0.8→0.75〔第 A 波合併：T1〕、q.normal 0.85→0.75、atk／def.lateFrom 3→1），第 5 位起跟 V3 逐位一樣
  const TRIAL = {
    classes: ['normal', 'normal', 'normal', 'elite', 'boss'],   // 一輪 5 位：一般 3、菁英、傳說藏家
    retry: 1, retryRun: false, youHp: 12, heal: 3, guestHp: { normal: 12, elite: 12, boss: 14 },
    xp: { normal: 2, elite: 3, boss: 4 }, levelNeed: 3, levelHp: 1, picks: { atk: 1, def: 1, hp: 2 },
    firstNeed: 2, firstHp: 0,                                   // 第 I 波 I-0（SPEC-I §7.2）：Lv1→2 只要 2 經驗（打贏第 1 位就升）、那一級不自動加聲望上限（xpNeed／levelHpAt）
    checkpoints: [10, 20, 30, 50, 75, 100], checkpointEvery: 50,
    curve: {
      planner: { easyTo: 2, normalTo: 4 },                                         // 第 1–2 位 easy、3–4 normal、5 起 hard
      q: { easy: 0.75, normal: 0.72, feintBase: 0.25, feintStep: 0.05, feintFrom: 5, feintMax: 0.40 },   // hard：q＝1−min(.40, .25＋.05·max(0, 位−5))（11-17 讀牌加難：原本 .75／.18／.55）
      // 11-17 讀牌加難（scratchpad v5/harder DESIGN §2.2；＝content C.trial.curve.read／hintMix）：客人讀你上一手、兩種唬人、被唬到多扣；提示分級（明指／半指／不露）
      //   from 0（或沒有）＝整條關掉（＝改版前）。content 一定要有這兩個鍵：trialCfg 只合併 TRIAL.curve 有的鍵
      read: { from: 3, rho: { normal: 0.30, hard: 0.45, step: 0.02, max: 0.55, boss: 0 }, streakMul: 2, cap: 0.90, beta: 0.65, mercy: 0.7, hit: { from: 5, n: 1 }, watch: false },
      hintMix: { half: { from: 3, normal: 0.15, hard: 0.20, step: 0.01, max: 0.30 }, none: { from: 6, base: 0.05, step: 0.02, max: 0.15 } },
      mercyFeint: 0.8,                                                              // 放水：唬人率 ×(1−0.8×mercy)（roguelike.html:3693-3695；easy 也吃）
      // 放水照位數機率（店主 11-16 選 C）：第 from 位以前每手都放水；之後每手照機率 p＝max(min, p0 − step×⌊(位−from)/every⌋) 才放水（mercyPAt）
      //   放水唬人（mercyFeint）所有出招難度都吃（easy 也算：主線 11-16「放水前期保留」，第 1–2 位 q 0.75 也會唬，你落後時他少唬）；出招變鈍只有 normal／hard（PLANNERS.mercy）
      mercyP: { from: 11, p0: 0.9, step: 0.1, every: 5, min: 0.2 },
      // 出招偏主屬性（第 A 波 6 審查）：第 from 位起，他挑這手打哪色時，主屬性那色的星數當作多 n 星（只影響計畫，不改牌、不多取亂數）；n 0＝不偏。
      //   第 1–3 位不偏（新手第 1–3 位死亡率 T1：偏了以後他少出硬蕊、多出你難剋的色，死亡率翻倍）
      mainBias: { from: 4, n: 1.5 },
      atk: { lateFrom: 1, rate: 0.75, cap: 2, slopeFrom: 6, slopeEvery: 5, boss: 1, add: 0 },   // min(2, round(.75·max(0, 位−1)))＋⌊max(0, 位−6)/5⌋（藏家 +1）
      def: { lateFrom: 1, rate: 0.45, cap: 1, boss: 1, add: 0 },                                  // min(1, round(.45·max(0, 位−1)))（藏家 +1）
      // mainShare：客人主屬性（第 A 波 6）那副牌至少幾成是主屬性那軸最高的牌（trialDeck o.main）
      deck: { floorBase: 3, floorRate: 0.7, floorMax: 13, minPool: 7, buffFrom: 3, buffEvery: 3, buffCap: 5, aceFrom: 5, aceRate: 0.15, aceMax: 0.6, mainShare: 0.7 },
    },
    // 客人稱號（舊版 enemyForDepth 的 titles；第 A 波 3）：每 titleEvery 位換一次，最後一個之後停在最後一個（titleAt／guestTitle）
    titles: ['音樂小白', '文青同好', '社團學長', '資深樂評', '二手店老闆', '地下廠牌主理人', '品味行家', '品味之神'], titleEvery: 2,
    tiers: [],
  };
  const POS_CLASSES = TRIAL.classes, PER_ROUND = POS_CLASSES.length;
  // 稀有度（CARD_GAME_DESIGN §5）：score＝經典＋硬蕊＋(冷門 5 ? 1 : 0)；≤5 普通、6 稀有、7 獨特、8 史詩、≥9 傳奇；頂點卡（殿堂／流亡／異端）＝頂點
  const RARITY = ['common', 'rare', 'uncommon', 'epic', 'legendary', 'apex'];
  const FEATURE_RARITY = ['epic', 'legendary'];            // 門口牆最靠門那格（FEATURE 店長推薦精選）只放這兩種
  const SHELF_RARITY = ['common', 'rare', 'uncommon'];     // 其他箱子、新進、店長推薦：一般稀有度
  // 上貨順序（全店同一輪不重複：先上的先拿）：FEATURE → 十三個分類箱 → 新進 → 店長推薦；不認得的鍵照字母排在最後
  //   v5 店面改版（店主 11-13）：POP 改 CITY POP（城市流行）、門口長櫃拆 INDIE ROCK／INDIE POP（接在民謠後面）、BLUES 搬到窗下矮櫃
  const SHOP_ORDER = ['feature', 'jazz', 'tw', 'rock', 'elec', 'soul', 'hiphop', 'citypop', 'classical', 'world', 'folk', 'indierock', 'indiepop', 'blues', 'new', 'picks'];

  // ---------- RNG (mulberry32; state lives in the object so clones are deterministic) ----------
  function rng(st) {
    let a = st.rng = (st.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function makeRng(seed) { const o = { rng: seed | 0 }; return () => rng(o); }
  function shuffle(arr, st) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng(st) * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
  const pickOne = (arr, st) => arr[Math.floor(rng(st) * arr.length)];
  function fnv1a32(str) { let h = 0x811c9dc5; str = String(str); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
  // 字串 → [0,1)：fnv1a32 再過 murmur3 的 fmix32（fnv 的低位元與高位元對相近的字串不夠亂；run 的雜湊都走這個）
  function hash01(str) { let h = fnv1a32(str); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  const clone = o => JSON.parse(JSON.stringify(o));
  const round6 = x => Math.round(x * 1e6) / 1e6;
  const star = (card, a) => (card && card[a]) | 0;
  const power = c => star(c, 'c') + star(c, 'o') + star(c, 'h');
  function tasteStr(t) { let s = Array.isArray(t) ? t.join('') : String(t || ''); s = s.split('').filter((x, k, a) => ATTRS.includes(x) && a.indexOf(x) === k).join(''); for (const a of ATTRS) if (!s.includes(a)) s += a; return s; }

  // ---------- 卡片 ----------
  function topAttr(card) { let b = 'c'; for (const a of ['o', 'h']) if (star(card, a) > star(card, b)) b = a; return b; }
  function peak(card) { return Math.max(star(card, 'c'), star(card, 'o'), star(card, 'h')); }
  // 峰值那幾軸（並列都算；＝ui.js topAxes）
  function topAxes(card) { const m = peak(card); return ATTRS.filter(a => star(card, a) === m); }
  // 特價箱的「色」（店主 11-16 換牌：最高 ≤3、加總 ≤5 的牌照 topAttr 分幾乎全是經典，冷、硬靠 2/2/1、2/1/2 這種並列補）：
  //   峰值那軸；並列時取後面那軸（硬 → 冷 → 經；經典的牌最多）。沒有並列的＝topAttr（舊 9 張全是這種）
  function bargainLane(card) { const t = topAxes(card); return t[t.length - 1] || 'c'; }
  // 牌單主屬性：每張卡的峰值軸算一票（並列的每一軸都算一票）；票數最多的那軸，並列照 taste
  function deckMain(cards, taste) {
    const t = tasteStr(taste), votes = { c: 0, o: 0, h: 0 };
    for (const c of cards || []) { if (!c) continue; const p = peak(c); for (const a of ATTRS) if (star(c, a) === p) votes[a]++; }
    let best = t[0];
    for (const a of t) if (votes[a] > votes[best]) best = a;
    return best;
  }
  const aceAxis = ace => ace ? (TIER_AXIS[ace.tier] || topAttr(ace)) : null;
  const isAce = c => !!(c && c.tier);
  const isAcePlay = (c, a) => isAce(c) && aceAxis(c) === a;                 // 王牌只在自己那軸算王牌
  const eStarOf = (c, a) => isAcePlay(c, a) ? CFG.aceStar : star(c, a);

  // ============================================================================================================================
  // v7「讓對決更好玩」（dev/v7/SPEC.md r2；進度與裁定 dev/v7/build/NOTES.md）：開關、快照、色背的純函式。
  //   這裡只管「這一趟／這一場生效哪幾條、數字多少」；每條規則的本體由 S1 各棒接在自己的入口（讀 v7On(run 或 duel, 'a2') 與快照裡那一節的數字）。
  //   單一入口 v7Of(content, o)：只有它讀 content.v7。newRun 把結果快照進 run.v7（序章那一趟不寫）；fightSetup → startDuel 把對決層那幾條快照進 duel.v7（序章那場、切磋不寫）。
  //   之後一律讀快照，不回頭讀 content：沒有快照＝舊規則，run／duel／view 一個欄位都不多（dev/v7/build/t8.sh：全關時 sim JSON 與改版前逐位元相同）。
  //   亂數：v7 多出來的隨機一律 hash01(tag#hkey#n)，不取 duel.rng／run.rng（beginHand 每手固定 8 次不變）。
  // ============================================================================================================================
  const V7_RULES = ['a1', 'a2', 'a3', 'a4', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3', 'c4'];
  // 每條規則帶哪幾節數字進快照（content C.v7 的鍵）
  const V7_SEC = { a1: ['backs'], a2: ['held'], a3: ['decks'], a4: ['flip'], b1: ['arc'], b2: ['rest', 'wearBack'], b3: ['lineupFrom'], c1: ['major'], c2: ['counter'], c3: ['carry'], c4: ['relics'] };
  // 對決層讀的那幾條（startDuel 只快照這幾條；其他是 run 層：組牌、聲望、上場、配件，開打前就算進 pDef／eDef 了）
  const V7_DUEL = ['a1', 'a2', 'a4', 'b2'];
  // 已經接上引擎的規則：S1 各棒做完一條、在這裡加一條。沒列的＝快照裡有那條、但引擎還沒有任何地方讀它（開了等於沒開）。
  //   content 的 C.v7.rules 只准打開列在這裡的（check-content v7Problems）；sim 把它寫進 report.v7.impl，量尺腳本 dev/v7/build/rulers.mjs 用它判斷哪幾列還量不到
  const V7_IMPL = ['a1', 'a2', 'a3', 'a4', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3', 'c4'];   // S1a：A1（引擎側 view().eBacks）、A2（beginHand）、A3（trialDeck＋戰利品）；S1b：B1（trialGuest／finishFight）、B2（resolveTurn 休息＋換輪回格）、B3（newRun lineupFrom）；E2：A4（翻面：playerDef→v7Flip、encWhen、trialGuest readHit）；C1（relicGive／relicClash／relicFree／relicStart）、C2（restock→counterPick）、C3（newRun o.carry→relicStart；畫面先問 carryOffer）、C4（fightSetup→playerDef 的 relicV7、outcome 舊五件讀 fx＋backHit／combo3／caughtHit、handPlusOf、benchN）
  // v7Parse(x) -> undefined（沒指定＝照 content.v7.rules）｜false（全關）｜'all'（全開）｜[規則…]（只開列出的；不認得的丟掉、照 V7_RULES 的順序、不重複）。
  //   網址 ?v7=、sim --v7、newRun 的 o.v7 都走這裡：'0'／'off'／false＝全關；'all'；'a1,a2'／['a1','a2']／{a1:true,a2:true}＝清單；''／'1'／true／沒給＝照 content
  function v7Parse(x) {
    if (x == null || x === true) return undefined;
    if (x === false || x === 0) return false;
    if (Array.isArray(x)) { const a = x.map(k => String(k).trim().toLowerCase()); return V7_RULES.filter(k => a.includes(k)); }
    if (typeof x === 'object') return V7_RULES.filter(k => x[k] === true);
    const t = String(x).trim().toLowerCase();
    if (t === '' || t === '1' || t === 'on' || t === 'true') return undefined;
    if (t === '0' || t === 'off' || t === 'none' || t === 'false') return false;
    if (t === 'all') return 'all';
    return v7Parse(t.split(','));
  }
  // 快照的形狀：{ rules: {a2: true…}（只列開著的）, <開著那幾條的數字節，深拷貝> }；一條都沒開＝null
  function v7Snap(V, on) {
    if (!on.length) return null;
    const out = { rules: {} };
    for (const k of on) out.rules[k] = true;
    for (const k of on) for (const sec of V7_SEC[k]) if (V[sec] !== undefined) out[sec] = clone(V[sec]);
    return out;
  }
  // v7Of(content, o) -> null（舊規則）｜快照。o＝newRun 的參數物件（讀 o.v7）或直接給 v7Parse 吃的值。
  //   content.v7.on 不是 true＝null（總開關：o.v7 也開不了）；o.v7 沒給＝照 content.v7.rules、false＝null、'all'＝全開、清單＝只開列出的
  function v7Of(content, o) {
    const V = content && content.v7;
    if (!V || typeof V !== 'object' || V.on !== true) return null;
    const want = v7Parse(o && typeof o === 'object' && !Array.isArray(o) ? o.v7 : o);
    if (want === false) return null;
    const R = V.rules || {};
    return v7Snap(V, want === 'all' ? V7_RULES.slice() : Array.isArray(want) ? want : V7_RULES.filter(k => R[k] === true));
  }
  // v7Duel(V) -> null｜對決層那幾條的快照（V＝run.v7、v7Of 的結果、或已經切過的；startDuel 寫進 duel.v7）
  function v7Duel(V) {
    if (!V || typeof V !== 'object' || !V.rules) return null;
    return v7Snap(V, V7_DUEL.filter(k => V.rules[k] === true));
  }
  // v7On(x, id)：x＝run 或 duel（讀 x.v7）；那條規則在不在快照裡。沒有快照＝false＝舊規則
  const v7On = (x, id) => !!(x && x.v7 && x.v7.rules && x.v7.rules[id] === true);
  // 色背（A1）：一張牌的主打色。王牌＝它自己那一軸；牌上寫了 back（A3 組牌時寫）照寫的；否則最高軸，並列用牌的雜湊定（'back#'+id；不取亂數）
  function backOf(c) {
    if (!c) return null;
    if (isAce(c)) return aceAxis(c);
    if (ATTRS.includes(c.back)) return c.back;
    const t = topAxes(c);
    return t.length === 1 ? t[0] : t[Math.floor(hash01('back#' + c.id) * t.length)];
  }
  // 一手牌的色背 [{a, ace}]：照 經典→冷門→硬蕊 排（同色王牌排後面），不照手牌位置（不洩漏他出哪一格）。A1 的 view().eBacks、策略、sim 手型統計共用
  function v7Backs(hand) {
    return (hand || []).filter(Boolean).map(c => ({ a: backOf(c), ace: isAce(c) })).sort((x, y) => (ATTRS.indexOf(x.a) - ATTRS.indexOf(y.a)) || ((x.ace ? 1 : 0) - (y.ace ? 1 : 0)));
  }
  // 他出得了的顏色 S（A2）＝色背上有的顏色（照 ATTRS 的順序）
  const v7Colors = backs => ATTRS.filter(a => (backs || []).some(b => b && b.a === a));
  // 不會被剋的顏色：S 裡沒有任何一色剋得到它（S 一色＝兩種、兩色＝一種〔兩色裡剋另一色的那個〕、三色＝沒有）
  const v7Safe = S => ATTRS.filter(y => !(S || []).some(x => BEATS[x] === y));
  // v7 蓋一張（店主 2026-12-10 試玩回饋七；content C.v7.backs.hide 0｜1，跟著 a1 進快照）：他手上「剛拿的那一張」封套蓋著，view().eBacks 那一格只有 {hid:true}（沒有顏色、沒有是不是王牌）。
  //   哪一張（beginHand 補完牌那一刻定；記在 duel.e.hid＝他手牌的格子；不取 duel.rng）：第一手＝照 hash01('hide#'+hkey+'#1') 從剛補的那幾張挑一張；之後＝這一手最後補進來的那張；
  //     這一手沒補牌（牌堆空了、或被「少一張可挑」卡住）＝沒有蓋著的。上一張蓋著的還在手上＝這一手翻開（duel.e.rev＝那一格，view 那一格多 rev:true，只留這一手）。
  //   蓋著的那張他照樣出得了（beginHand 的 A2 一行不改）。快照沒有 hide（改版前開打的對決、hide 0）＝照舊全亮：duel／view／事件一個鍵都不多。
  const v7Hide = st => v7On(st, 'a1') && isPlain(st.v7.backs) && st.v7.backs.hide === 1;
  // 蓋著那張可能是什麼（只吃 view 的公開欄位）：公開牌單扣掉丟過的、被拿掉的＝還沒亮過的牌（在他手上或牌堆裡）；再扣掉手上亮著的那幾張（同色、同是不是王牌各扣一張）＝候選。
  //   提示也是線索（規則本身：A2 的計畫色一定是他手上有的顏色〔沒被封〕；半指的第二色優先放手上有的，見 beginHand）：每一種假設乘上「手上是這樣時，會講出這個提示的機率」——
  //     明指 X＝他打算出 X 的機率（亮著的沒有 X＝蓋著的一定是 X）；半指「不是 Y」＝打算出的不是 Y，而且另外兩色只有一色在手上時被排除的一定是手上沒有的那一色；不露＝沒有線索。
  //     「打算出哪一色」的先驗：wMain 有給＝常出那色 wMain、其他平分（跟 v7Dist 同一組）；沒給＝手上有的顏色平分。封色那一手被封的那色不算手上有（一色都不剩＝這一種假設不調）。
  //   回 null（沒有蓋著的）｜[{a, ace, p}]（照 經典→冷門→硬蕊、同色王牌排後面；p 加起來 1；p 0 的拿掉）。候選是空的、或每一種都跟提示對不上（不該發生）＝退回只照牌單算／三色平分
  function v7HidDist(v, wMain) {
    const backs = v && v.eBacks; if (!Array.isArray(backs) || !backs.some(b => b && b.hid)) return null;
    const gone = (v.eThrownIds || []).concat(v.eCutIds || []), cnt = {};
    for (const x of v.eDeck || []) {
      const k = gone.indexOf(x.id); if (k >= 0) { gone.splice(k, 1); continue; }
      const ax = x.tier ? TIER_AXIS[x.tier] || topAttr(x) : null, a = ATTRS.includes(x.back) ? x.back : ax || topAttr(x), key = a + (x.tier && ax === a ? 'A' : '');
      cnt[key] = (cnt[key] | 0) + 1;
    }
    for (const b of backs) if (b && !b.hid && ATTRS.includes(b.a)) { const key = b.a + (b.ace ? 'A' : ''); if (cnt[key] > 0) cnt[key]--; }
    const out = []; let tot = 0;
    for (const a of ATTRS) for (const ace of [false, true]) { const n = cnt[a + (ace ? 'A' : '')] | 0; if (n > 0) { out.push({ a, ace, p: n }); tot += n; } }
    if (!tot) return ATTRS.map(a => ({ a, ace: false, p: 1 / ATTRS.length }));
    for (const x of out) x.p /= tot;
    const h = v.hint, kind = h ? h.kind || 'one' : null;
    if (h && (kind === 'one' ? ATTRS.includes(h.attr) : kind === 'half' && Array.isArray(h.set) && h.set.length === 2)) {
      const lit = v7Colors(backs), seal = v.eSeal || null, main = v.eMain, Y = kind === 'half' ? ATTRS.find(a => !h.set.includes(a)) : null;
      const w = a => (main && wMain != null ? (a === main ? wMain : (1 - wMain) / 2) : 1), like = out.map(x => {
        const S = ATTRS.filter(a => a !== seal && (lit.includes(a) || a === x.a)); if (!S.length) return 1;
        let all = 0, L = 0;
        for (const a of S) {
          let pr;
          if (kind === 'one') pr = a === h.attr ? 1 : 0;
          else if (a === Y) pr = 0;
          else { const two = ATTRS.filter(b => b !== a), held = two.filter(b => S.includes(b)); pr = held.length === 1 ? (two.find(b => b !== held[0]) === Y ? 1 : 0) : 0.5; }
          all += w(a); L += w(a) * pr;
        }
        return all > 0 ? L / all : 1;
      });
      const t2 = out.reduce((t, x, i) => t + x.p * like[i], 0);
      if (t2 > 0) return out.map((x, i) => ({ a: x.a, ace: x.ace, p: x.p * like[i] / t2 })).filter(x => x.p > 0);
    }
    return out;
  }
  // 他可能出得了的顏色（公開資訊）：亮著的色背＋蓋著那張可能的顏色（他那副牌還沒亮過的牌裡已經沒有某一色＝那一色不算）。沒有蓋著的＝v7Colors(view.eBacks)
  function v7Held(v) {
    const S = v7Colors(v && v.eBacks), H = v7HidDist(v);
    return H ? ATTRS.filter(a => S.includes(a) || H.some(h => h.a === a && h.p > 0)) : S;
  }

  // ============================================================================================================================
  // v9（dev/v9/SPEC.md；底座筆記 dev/v9/build/NOTES-BASE.md）：開關與快照。照 v7／v8 的做法，差在規則分塊、名字帶命名空間：
  //   content C.v9＝{ on, duel:{rules:{規則:布林}, …數字, ui?:{畫面字}}, tal:{rules:{…}, …數字, ui?}, plant:{on…} }。duel（對決線）、tal（天賦線）是規則類＝V9_NS；plant 是畫面類，引擎不讀。
  //   規則的名字＝「塊.規則」（'duel.raise'、'tal.fav'）；有哪些規則照 content 那一塊 rules 的鍵（引擎沒有另外一張登記表）。
  //   單一入口 v9Of(content, o)：只有它讀 content.v9。newRun 快照進 run.v9（序章那一趟也寫；序章那一場本身沒有）；
  //   fightSetup → startDuel 把 V9_DUEL 那幾塊（現在只有 duel）帶進 duel.v9（序章那場、有劇本、切磋不帶）。run.v9 與 duel.v9 同一個形狀：
  //     { duel: { rules: {raise: true…}（只列開著的）, <那一塊其他的鍵，深拷貝；ui 除外> }, tal: {…} }；一塊裡一條都沒開＝沒有那一塊；兩塊都沒有＝null＝不寫。
  //   之後一律讀快照（v9On／v9Get／v9Num），不回頭讀 content：沒有快照＝現在的規則，run／duel／view 一個欄位都不多（dev/v9/build/t9.sh：--v9 off 的 sim JSON 與基準逐位元相同）。
  //   亂數：v9 多出來的隨機一律 hash01，不取 duel.rng／run.rng（beginHand 每手固定 8 次不變；SPEC 總則 5）。
  // ============================================================================================================================
  const V9_NS = ['duel', 'tal'];
  // 帶進對決的那幾塊（startDuel 只快照這幾塊）。天賦要在對決裡讀自己的數字時，在這裡加 'tal'
  const V9_DUEL = ['duel'];
  const v9Obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const v9Has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // v9Parse(x) -> undefined（沒指定＝照 content 各塊的 rules）｜false（全關）｜'all'（全開）｜[名字…]（只開列出的）。網址 ?v9=、sim --v9、newRun 的 o.v9 都走這裡。
  //   名字＝'duel'（那一整塊全開）或 'duel.raise'；一律轉小寫、照 V9_NS 的順序、不重複；不是「塊」或「塊.規則」的丟掉（有沒有那條規則由 v9Of 對 content 認，不分大小寫）。
  //   '0'／'off'／'none'／false＝全關；'all'；'duel.raise,tal'／['duel.raise','tal']／{duel:true, 'tal.fav':true}／{duel:{raise:true}}＝清單；''／'1'／'on'／true／沒給＝照 content
  function v9Parse(x) {
    if (x == null || x === true) return undefined;
    if (x === false || x === 0) return false;
    if (Array.isArray(x)) {
      const a = x.map(k => String(k).trim().toLowerCase()), out = [];
      for (const ns of V9_NS) for (const k of a) if ((k === ns || (k.startsWith(ns + '.') && k.length > ns.length + 1 && !k.includes('.', ns.length + 1))) && !out.includes(k)) out.push(k);
      return out;
    }
    if (typeof x === 'object') {
      const a = [];
      for (const k of Object.keys(x)) {
        if (x[k] === true) a.push(k);
        else if (v9Obj(x[k])) for (const r of Object.keys(x[k])) if (x[k][r] === true) a.push(k + '.' + r);
      }
      return v9Parse(a);
    }
    const t = String(x).trim().toLowerCase();
    if (t === '' || t === '1' || t === 'on' || t === 'true') return undefined;
    if (t === '0' || t === 'off' || t === 'none' || t === 'false') return false;
    if (t === 'all') return 'all';
    return v9Parse(t.split(','));
  }
  // 一塊的快照：{ rules: {開著的: true…}（照 content 那一塊 rules 的鍵序）, <那一塊其他的鍵，深拷貝> }；一條都沒開＝null。
  //   ui（那一塊的畫面字；比照 C.v7.ui／C.v8.ui）不進快照：字不是規則，畫面直接讀 content
  function v9Snap(B, on) {
    if (!on.length) return null;
    const out = { rules: {} };
    for (const k of on) out.rules[k] = true;
    for (const k of Object.keys(B)) if (k !== 'rules' && k !== 'ui' && B[k] !== undefined) out[k] = clone(B[k]);
    return out;
  }
  // v9Of(content, o) -> null（沒有 v9）｜快照 { duel?: {rules, …數字}, tal?: {rules, …數字} }。o＝newRun 的參數物件（讀 o.v9）或直接給 v9Parse 吃的字串／陣列／布林。
  //   content.v9.on 不是 true＝null（總開關：o.v9 也開不了）；o.v9 沒給＝照各塊 rules 裡是 true 的、false＝null、'all'＝每一塊每一條都開（不管 content 寫 true 還是 false）、
  //   清單＝只開列出的（'duel'＝那一塊每一條；'duel.x'＝那一條，content 那一塊沒有這個鍵就不算）。開著的那一塊，數字整塊帶（深拷貝：之後改 content 不影響進行中的那一趟）。
  //   兩塊都沒有任何一條開著＝null（底座這一步 content 的 rules 是空的＝一律 null）。plant 不進快照
  function v9Of(content, o) {
    const V = content && content.v9;
    if (!v9Obj(V) || V.on !== true) return null;
    const want = v9Parse(o && typeof o === 'object' && !Array.isArray(o) ? o.v9 : o);
    if (want === false) return null;
    const out = {};
    for (const ns of V9_NS) {
      const B = V[ns]; if (!v9Obj(B) || !v9Obj(B.rules)) continue;
      const ks = Object.keys(B.rules);
      const S = v9Snap(B, want === 'all' ? ks : Array.isArray(want) ? (want.includes(ns) ? ks : ks.filter(k => want.includes(ns + '.' + k.toLowerCase()))) : ks.filter(k => B.rules[k] === true));
      if (S) out[ns] = S;
    }
    return Object.keys(out).length ? out : null;
  }
  // v9Duel(V) -> null｜帶進對決的那幾塊（V＝run.v9、v9Of 的結果、或已經切過的；startDuel 寫進 duel.v9；形狀跟 run.v9 一樣，只是少了不進對決的塊）
  function v9Duel(V) {
    if (!v9Obj(V)) return null;
    const out = {};
    for (const ns of V9_DUEL) { const B = V[ns]; if (v9Obj(B) && v9Obj(B.rules)) { const S = v9Snap(B, Object.keys(B.rules).filter(k => B.rules[k] === true)); if (S) out[ns] = S; } }
    return Object.keys(out).length ? out : null;
  }
  // v9On(x, id)：x＝run 或 duel（讀 x.v9）；id＝'duel.raise' 這種「塊.規則」（大小寫照 content 的鍵）。那條規則在不在快照裡；沒有快照＝false＝現在的規則
  const V9_ID = Object.create(null);                              // id → [塊, 規則]（id 都是程式裡寫死的字串，數量有限）
  function v9On(x, id) {
    const V = x && x.v9; if (!V || typeof id !== 'string') return false;
    let p = V9_ID[id];
    if (!p) { const i = id.indexOf('.'); p = V9_ID[id] = i > 0 ? [id.slice(0, i), id.slice(i + 1)] : [id, '']; }
    const B = V[p[0]];
    return !!(B && B.rules && B.rules[p[1]] === true);
  }
  // v9Get(x, path, dflt)：從快照取值（不從 content 取）。x＝run 或 duel；path＝'duel.may.decoy' 這種用「.」接的路徑（第一段是塊；數字鍵也用字串：'duel.honest.3'）。
  //   沒有快照、那一塊沒開、路上少一段＝dflt（沒給＝undefined）。回的是快照裡的那個物件本身，不要改它
  function v9Get(x, path, dflt) {
    let v = x && x.v9; if (!v9Obj(v) || typeof path !== 'string' || !path) return dflt;
    for (const k of path.split('.')) { if (v == null || typeof v !== 'object' || !v9Has(v, k)) return dflt; v = v[k]; }
    return v === undefined ? dflt : v;
  }
  // v9Num(x, path, dflt)：同 v9Get，但只認有限的數字；不是數字（或沒有）＝dflt
  function v9Num(x, path, dflt) {
    const v = v9Get(x, path, undefined);
    return typeof v === 'number' && Number.isFinite(v) ? v : dflt;
  }

  // ============================================================================================================================
  // v8「唱片行本身要好玩」（dev/v8/SPEC.md r2；施工筆記 dev/v8/build/NOTES-E1.md）：開關、快照、唱片籤、盲選。照 v7 的做法：
  //   單一入口 v8Of(content, o)：只有它讀 content.v8 的規則與數字。newRun 快照進 run.v8（序章那一趟也寫；序章那一場本身沒有 v8）；
  //   fightSetup → startDuel 把對決層那一條（tag）快照進 duel.v8、這一場用得到的籤拍進 duel.pTag（序章那場、有劇本、切磋不寫）。沒有快照＝沒有 v8：run／duel／view 一個鍵都不多。
  //   亂數：v8 多出來的隨機一律 hash01('v8#<標籤>#seedKey#runNo#…')（v8Key），不取 duel.rng／run.rng、不動補貨 rng(st) 的抽法順序。
  //   存法：run.tag＝{卡 id: 'first'|'mint'|'sign'}（包包裡的；一張最多一個；離開包包就清：tagSync）。一趟結束不帶出這一趟。
  // ============================================================================================================================
  const V8_RULES = ['tag', 'blind', 'ask', 'doc', 'loot'];
  // 每條規則帶哪幾節數字進快照（content C.v8 的鍵）
  const V8_SEC = { tag: ['tag'], blind: ['blind'], ask: ['ask'], doc: ['doc'], loot: ['loot', 'chest'] };
  // 對決層讀的那幾條（startDuel 只快照這幾條）
  const V8_DUEL = ['tag'];
  // 已經接上引擎的規則（content 只准打開列在這裡的：check-content v8Problems）。第 1 棒：tag、blind、doc、loot；第 2 棒：ask
  const V8_IMPL = ['tag', 'blind', 'ask', 'doc', 'loot'];
  const TAG_KINDS = ['first', 'mint', 'sign', 'color', 'heavy', 'r45', 'skip', 'twin', 'lyric', 'seal', 'pic', 'promo', 'obi', 'price'];   // 第四種起＝v18（C.v18.tags 併進 run.v8.tag；沒有權重＝抽不到）
  // v16 牆上的頂點名盤（SPEC §4）：三種籤一次貼滿、沒有壞處。不抽、不存在 run.tag（tagOf 看 run.wall16.got）；對決裡叫 'full'
  const TAG_FULL = 'full', TAG_ALL = TAG_KINDS.concat([TAG_FULL]), tagSign = k => k === 'sign' || k === TAG_FULL || tagHas(k, 'sign');
  // v18 一張三個標籤（店長私藏釋出的一般唱片）：寫成 'a+b+c' 一個字串，照樣放在 pTag；有 '+' 的＝老闆挑過的＝只有好處、沒有代價。不進 run.tag（tagOf 看 run.wall16.t）
  const tagKs = k => (typeof k === 'string' && k ? k.split('+') : []);
  function tagHas(k, x) { return k === x || (typeof k === 'string' && k.includes('+') && k.split('+').includes(x)); }
  const tagGood = k => typeof k === 'string' && k.includes('+'), tagOk = k => TAG_ALL.includes(k) || (tagGood(k) && tagKs(k).length <= 3 && tagKs(k).every(x => TAG_KINDS.includes(x)));
  const rTags = r => (r ? r.tags || (r.tag ? [r.tag] : []) : []), rSign = r => rTags(r).some(t => tagSign(t.k)) && r.kind === 'counter' && r.toE > 0;
  const flipTag = o => { if (o) for (const t of [o.tag].concat(o.tags || [])) if (isPlain(t) && tagSign(t.k)) t.flip = true; };
  // ---------- v18（店主 2026-12-27：標籤變多、配件只剩自動生效的、牆上改「店長私藏釋出」、可以移除標籤；規格 dev/v18/SPEC.md）----------
  //   content.v18＝{ on, tag:{late 第幾位起抽得到新的, w 權重, <各種>:{數字}}, gear:{off:[不再出現的], add:[新的], fx, text}, wall:{k 幾格是一般唱片, price, step, sets:['a+b+c'…]}, strip:{price}, ui }
  //   有店裡補給（run.v17）與標籤（run.v8.tag）的一趟才有；開局拍進 run.v18＝{ wall, strip, gear:{off, add} }，標籤的數字併進 run.v8.tag、真空管的新效果併進 run.v7.relics。o.v18 false（?v18=0、sim --v18 off）＝不寫＝逐字舊規則
  const v18On = run => v17On(run) && isPlain(run.v18), v18Has = (run, k) => v18On(run) && isPlain(run.v18[k]);
  const V18_OK = {
    tag: X => posInt(X.late) && isPlain(X.w) && Object.keys(X.w).every(k => TAG_KINDS.includes(k) && +X.w[k] >= 0) && TAG_KINDS.slice(3).every(k => isPlain(X[k])),
    gear: X => ['off', 'add'].every(k => Array.isArray(X[k]) && X[k].every(id => typeof id === 'string')),
    wall: X => posInt(X.k) && posInt(X.price) && nat(X.step) && Array.isArray(X.sets) && X.sets.length >= X.k && X.sets.every(k => tagGood(k) && tagOk(k) && tagKs(k).length === 3 && !tagHas(k, 'seal') && !tagHas(k, 'color')),
    strip: X => nat(X.price)
  };
  function v18Cfg(content) { const c = content && content.v18; return isPlain(c) && c.on === true && Object.keys(V18_OK).every(k => isPlain(c[k]) && V18_OK[k](c[k])) ? c : null; }
  function v18Put(run, X) {
    run.v18 = { wall: clone(X.wall), strip: clone(X.strip), gear: { off: X.gear.off.slice(), add: X.gear.add.slice() } };
    Object.assign(run.v8.tag, clone(X.tag));
    const R = v7RelicCfg(run); if (R) { R.fx = Object.assign({}, R.fx, clone(X.gear.fx || {})); R.text = Object.assign({}, R.text, clone(X.gear.text || {})); }
  }
  // 配件清單：這一趟不再出現的、只有 v18 才有的
  const gear18 = (run, content, id) => (v18Has(run, 'gear') ? !run.v18.gear.off.includes(id) : !((content.relics || {})[id] || {}).v18);
  const add18 = run => (v18Has(run, 'gear') ? run.v18.gear.add : []);
  const bring18 = (content, L, X) => (Array.isArray(L) ? L.filter(id => (X ? !X.gear.off.includes(id) : !(((content || {}).relics || {})[id] || {}).v18)) : L);   // 上一趟帶來的
  function v18Would(content, o) {                                  // 用 o 開的那一趟會不會有 v18（carryOffer 開局前問）
    const V9 = v9Of(content, o), off = k => o && (o[k] === false || String(o[k]) === '0'); if (!(V9 && V9.duel && V9.duel.rules.deck === true) || off('v15') || off('v16') || off('v17') || off('v18') || !v15Cfg(content)) return null;
    const A = v16Cfg(content), a = A && v16Snap(A, o && o.v16), B = v17Cfg(content), b = B && v17Snap(B, o && o.v17), T = v8Of(content, o); return a && a.ev && b && Object.keys(b).length && T && T.rules.tag === true ? v18Cfg(content) : null;
  }
  const wallGot = (run, id) => !!run && isPlain(run.wall16) && isPlain(run.wall16.got) && id in run.wall16.got && Array.isArray(run.bag) && run.bag.includes(id);
  // v8Parse(x)：跟 v7Parse 同一套寫法（網址 ?v8=、sim --v8、newRun 的 o.v8）。undefined＝照 content、false＝全關、'all'、[規則…]
  function v8Parse(x) {
    if (x == null || x === true) return undefined;
    if (x === false || x === 0) return false;
    if (Array.isArray(x)) { const a = x.map(k => String(k).trim().toLowerCase()); return V8_RULES.filter(k => a.includes(k)); }
    if (typeof x === 'object') return V8_RULES.filter(k => x[k] === true);
    const t = String(x).trim().toLowerCase();
    if (t === '' || t === '1' || t === 'on' || t === 'true') return undefined;
    if (t === '0' || t === 'off' || t === 'none' || t === 'false') return false;
    if (t === 'all') return 'all';
    return v8Parse(t.split(','));
  }
  function v8Snap(V, on) {
    if (!on.length) return null;
    const out = { rules: {} };
    for (const k of on) out.rules[k] = true;
    for (const k of on) for (const sec of V8_SEC[k]) if (V[sec] !== undefined) out[sec] = clone(V[sec]);
    return out;
  }
  // v8Of(content, o) -> null｜快照 { rules: {tag: true…}, <開著那幾條的數字節，深拷貝> }。content.v8.on 不是 true＝null（o.v8 也開不了）
  function v8Of(content, o) {
    const V = content && content.v8;
    if (!V || typeof V !== 'object' || V.on !== true) return null;
    const want = v8Parse(o && typeof o === 'object' && !Array.isArray(o) ? o.v8 : o);
    if (want === false) return null;
    const R = V.rules || {};
    return v8Snap(V, want === 'all' ? V8_RULES.slice() : Array.isArray(want) ? want : V8_RULES.filter(k => R[k] === true));
  }
  function v8Duel(V) {
    if (!V || typeof V !== 'object' || !V.rules) return null;
    return v8Snap(V, V8_DUEL.filter(k => V.rules[k] === true));
  }
  // v8On(x, id)：x＝run 或 duel（讀 x.v8）
  const v8On = (x, id) => !!(x && x.v8 && x.v8.rules && x.v8.rules[id] === true);
  // 雜湊鍵：v8#<標籤>#seedKey#runNo（規格 §1：hash 字串要帶這一趟的種子）
  const v8Key = (run, s) => 'v8#' + s + '#' + String(run && run.seedKey) + '#' + ((run && run.runNo) | 0);
  const TAG_BASE = 3, tagLate = (V, k, pos) => TAG_KINDS.indexOf(k) >= TAG_BASE && !((pos | 0) >= Math.max(1, (V.tag.late | 0) || Infinity));
  // 這一位抽得到的種類（鑑定攤用）
  const tagPool = run => { const T = v8On(run, 'tag') && isPlain(run.v8.tag) ? run.v8.tag : {}, W = isPlain(T.w) ? T.w : {}; return TAG_KINDS.filter((k, i) => i < TAG_BASE || (+W[k] > 0 && !tagLate(run.v8, k, run.pos))); };
  // 抽一個籤：hash01(key#p) < p 才有；種類照 tag.w 的權重（hash01(key#k)）。V＝run.v8（沒有 tag 那一節＝null）
  function v8TagRoll(V, key, p, pos) {   // pos＝第幾位（v18 的標籤從 tag.late 那一位起才抽得到；沒給＝只抽原本三種）
    if (!V || !isPlain(V.tag) || !(+p > 0) || !(hash01(key + '#p') < +p)) return null;
    const W = isPlain(V.tag.w) ? V.tag.w : {}, ws = TAG_KINDS.map(k => (tagLate(V, k, pos) ? 0 : Math.max(0, +W[k] || 0))), tot = ws.reduce((a, b) => a + b, 0);
    if (!(tot > 0)) return null;
    let u = hash01(key + '#k') * tot;
    for (let i = 0; i < TAG_KINDS.length; i++) { if (u < ws[i]) return TAG_KINDS[i]; u -= ws[i]; }
    return TAG_KINDS[ws.map((w, i) => w > 0 ? i : -1).filter(i => i >= 0).pop()];
  }
  // ---------- 唱片籤：存法（run.tag）與跟著唱片走 ----------
  const wallTag = (run, id) => (run && isPlain(run.wall16) && isPlain(run.wall16.t) && tagOk(run.wall16.t[id]) ? run.wall16.t[id] : TAG_FULL);   // 牆上那一張的標籤：頂點＝'full'、一般唱片＝三個
  const tagOf = (run, id) => wallGot(run, id) ? wallTag(run, id) : run && isPlain(run.tag) && TAG_KINDS.includes(run.tag[id]) ? run.tag[id] : null;
  // 王牌不帶籤（任何來源）：頂點卡、這一趟的王牌那張、輔助牌那張
  function tagAce(run, content, id) {
    const c = cardOf(content, id);
    return !c || isAce(c) || id === ((content && content.aces) || {})[run && run.ace] || (!!run && (id === run.aceId || id === apexAceId(run, content)));
  }
  // tagSet(run, content, id, k) -> {ok, id, k, from（原本的籤｜null）}｜{ok:false, error:'off'|'badTag'|'notInBag'|'ace'}。加到已經有籤的那張＝換掉（畫面先問）
  //   給畫面、委託（第 2 棒）、唱片醫生用；不看時機（時機由呼叫的地方管）
  function tagSet(run, content, id, k) {
    if (!v8On(run, 'tag')) return { ok: false, error: 'off' };
    if (!TAG_KINDS.includes(k)) return { ok: false, error: 'badTag' };
    if (!run || !Array.isArray(run.bag) || !run.bag.includes(id) || !cardOf(content, id)) return { ok: false, error: 'notInBag' };
    if (tagAce(run, content, id)) return { ok: false, error: 'ace' };
    const from = tagOf(run, id);
    if (!isPlain(run.tag)) run.tag = {};
    run.tag[id] = k; if (k === 'seal') sealNew(run, id);
    return { ok: true, id, k, from };
  }
  // 拿掉一張的籤（回原本的籤｜null）
  function tagDrop(run, id) { const k = tagOf(run, id); if (k && isPlain(run.tag)) delete run.tag[id]; return k; }
  // 離開包包的牌，籤跟著走（賣回、交還、寄賣、換王牌換掉的送的…）：包包裡沒有的、不是籤的鍵清掉。choose 成功後、switchAce 之後叫
  function tagSync(run) {
    if (!run || !isPlain(run.tag)) return;
    const bag = Array.isArray(run.bag) ? run.bag : [];
    for (const id of Object.keys(run.tag)) if (!bag.includes(id) || !TAG_KINDS.includes(run.tag[id])) delete run.tag[id];
  }
  // 這幾張的籤（{id: k}；沒有籤的不列、王牌不列）。fightSetup 用它拍這一場用得到的
  function tagsOf(run, content, ids) {
    const out = {};
    if (!v8On(run, 'tag')) return out;
    for (const id of ids || []) { const k = tagOf(run, id); if (k && (wallGot(run, id) || !tagAce(run, content, id))) out[id] = k; }
    return out;
  }
  // 一趟的 v8 計數（run.stats.v8；sim 量尺讀。v8 關＝不建）：rowTag 戰利品／寶箱擲到籤的列、takeTag 拿了帶籤的、blind 買了幾包、blindSpend、blindTag 拆出籤、mint 整新幾次；
  //   委託開著再多 ask（出了幾件）、askGot（在架上買到）、askDone（交了）、askKept（留著／別的方式拿到）、askGone（過期）
  function v8Stats(run) {
    const S = run.stats || (run.stats = {});
    if (!isPlain(S.v8)) S.v8 = { rowTag: 0, takeTag: 0, blind: 0, blindSpend: 0, blindTag: 0, mint: 0 };
    if (v8On(run, 'ask') && !('ask' in S.v8)) Object.assign(S.v8, { ask: 0, askGot: 0, askDone: 0, askKept: 0, askGone: 0 });   // 委託（第 2 棒）：出了幾件、買到、交了、留著、過期
    if (v8On(run, 'ask') && isPlain(run.v8.ask) && run.v8.ask.like === true && !('askLike' in S.v8)) Object.assign(S.v8, { askLike: 0, askLikeBuy: 0 });   // v8.3 T6（NOTES-E5）：像的放了幾張、被買走幾張（普通貨）
    return S.v8;
  }
  // 戰利品列／藏家寶箱帶籤（finishFight）：有 p 的機率其中一張帶籤（hash 挑哪一張、種類照 tag.w）；這一趟第一次（loot.first；序章那一場不算）必有一張。
  //   run.tagLoot＝這一趟擲過幾列（不管有沒有拿）。回 {卡 id: 籤}｜null
  function v8RowTag(run, cards, kind, pos) {
    if (!v8On(run, 'tag') || !v8On(run, 'loot') || !Array.isArray(cards) || !cards.length) return null;
    const V = run.v8, n = run.tagLoot | 0, L = isPlain(V.loot) ? V.loot : {}, X = kind === 'chest' ? (isPlain(V.chest) ? V.chest : {}) : L;
    const first = n === 0 && L.first === true, late = (pos | 0) >= Math.max(1, L.from | 0);   // loot.from（第 2 棒，W1 的回退）：保底那一張以外，第幾位起才擲（列與寶箱都算；沒給＝第 1 位起）
    const key = v8Key(run, (kind === 'chest' ? 'chest' : 'loot') + '#' + pos);
    const k = first && TAG_KINDS.includes(L.firstK) ? L.firstK : v8TagRoll(V, key, first ? 1 : late ? +X.p || 0 : 0, pos);   // loot.firstK（第 2 棒，W1）：保底那一張固定哪一種（沒給＝照 tag.w 抽）
    run.tagLoot = n + 1;
    if (!k) return null;
    v8Stats(run).rowTag++;
    return { [cards[Math.floor(hash01(key + '#i') * cards.length) % cards.length]]: k };
  }
  // ---------- 唱片籤：對決裡的效果（outcome 最後一步） ----------
  //   r＝outcome 算完的結果（配件、品味、底氣、翻面、監聽喇叭…都算進去了）；k＝你這張的籤。剋中＝r.kind 'counter' 而且 toE > 0（剋不動、同色不算）；被剋＝'countered'。
  //   首版：剋中 toE += hit、被剋 toP += pen；近全新：被剋 toP 少 cut、剋中 toE 少 pen（兩種減項都最少還是扣 min、不會因為 min 反而變多）；簽名：剋中＝{k:'sign', n:0}（翻面在 encWhen）。
  //   回 {k, to:'e'|'p', n（實際加減的數，近全新是負的）}｜null（這手沒生效）
  //   v18：good＝三個標籤的那種（代價都不算）；X＝{id 你這張, same 兩邊同一派}。星數那一類（彩膠、45 轉、未拆封、圖膠、附歌詞本）先加在台上那張的星數裡（star18），這裡只算扣多少
  const TAG_ORD = ['color', 'skip', 'first', 'mint', 'heavy', 'obi', 'price', 'promo', 'sign'];
  function tagRun(st, r, k, X) {
    const ks = tagKs(k), out = []; if (ks.length < 2) { const t = tagStep(st, r, k, false, X); return t ? [t] : out; }
    for (const x of TAG_ORD) if (ks.includes(x)) { const t = tagStep(st, r, x, true, X); if (t) out.push(t); }
    return out;
  }
  function tagStep(st, r, k, good, X) {
    const num = x => (isPlain(st.v8.tag) && isPlain(st.v8.tag[x]) ? st.v8.tag[x] : {}), T = num(k), hit = r.kind === 'counter' && r.toE > 0, hurt = r.kind === 'countered';
    if (k === 'color') { const n = Math.max(1, T.n | 0); if (!(r.toE > 0 && (hit || r.kind === 'mirrorWin')) || r.toE === n) return null; const d = n - r.toE; r.toE = n; return { k, to: 'e', n: d }; }   // 彩膠：扣他固定 n
    if (k === 'skip') { if (hit) { const d = r.toE; r.toE *= 2; return { k, to: 'e', n: d }; } if (hurt && !good && r.toP > 0) { const d = r.toP; r.toP *= 2; return { k, to: 'p', n: d }; } return null; }   // 跳針：同一下扣兩次
    if (k === 'heavy') { if (!hit || good) return null; const d = Math.min(T.pen | 0, r.toE - 1); if (!(d > 0)) return null; r.toE -= d; return { k, to: 'e', n: -d }; }   // 重量盤：一定剋得動（outcome 的門檻），剋中少扣
    if (k === 'obi') { if (r.kind !== 'mirrorWin' || !(X && X.same) || (st.p.obiOff && st.p.obiOff[X.id]) || !((T.hit | 0) > 0)) return null; r.toE += T.hit | 0; return { k, to: 'e', n: T.hit | 0 }; }   // 側標：同一派比星贏多扣；被剋過＝這一場不算
    if (k === 'price') return hit && (T.cash | 0) > 0 ? { k, to: 'e', n: 0, cash: T.cash | 0 } : null;        // 標價貼紙：打贏才領（finishFight 照 log 加）
    if (k === 'promo') { if (!hit) return null; const h = Math.min(T.heal | 0, st.p.max - st.p.hp + (r.toP | 0) - (r.heal | 0)); if (!(h > 0)) return null; r.heal = (r.heal | 0) + h; return { k, to: 'p', n: 0, heal: h }; }   // 見本盤
    if (k === 'first') {
      if (hit && (T.hit | 0) > 0) { r.toE += T.hit | 0; return { k, to: 'e', n: T.hit | 0 }; }
      if (hurt && !good && (T.pen | 0) > 0) { r.toP += T.pen | 0; return { k, to: 'p', n: T.pen | 0 }; }
      return null;
    }
    if (k === 'mint') {
      const mn = T.min == null ? 1 : Math.max(0, T.min | 0), cut = (x, d) => Math.min(x, Math.max(mn, x - Math.max(0, d | 0)));
      if (hurt && r.toP > 0) { const v = cut(r.toP, T.cut); if (v !== r.toP) { const n = v - r.toP; r.toP = v; return { k, to: 'p', n }; } return null; }
      if (hit && !good) { const v = cut(r.toE, T.pen); if (v !== r.toE) { const n = v - r.toE; r.toE = v; return { k, to: 'e', n }; } return null; }
      return null;
    }
    if (k === 'sign') return hit ? { k, to: 'e', n: 0 } : null;
    if (k === TAG_FULL) {                                          // v16 牆上的名盤：剋中＝首版那幾點＋簽名（翻面在 encWhen）、被剋＝整新少扣那幾點（最少還是扣 min）；首版多扣你、整新少扣他那兩樣壞處都沒有
      const F = num('first'), M = num('mint'), mn = M.min == null ? 1 : Math.max(0, M.min | 0);
      if (hit) { r.toE += F.hit | 0; return { k, to: 'e', n: F.hit | 0 }; }
      if (hurt && r.toP > 0) { const v = Math.min(r.toP, Math.max(mn, r.toP - Math.max(0, M.cut | 0))), n = v - r.toP; if (n) { r.toP = v; return { k, to: 'p', n }; } }
      return null;
    }
    return null;
  }
  // v8.1 R5（NOTES-E3）：簽名那張剋中＝這場王牌的翻面條件直接成立一次（encWhen）。唱片資訊那一行要照實寫，所以先問「這張簽名現在有沒有用」：
  //   src＝對決（有 p、n）或 run（run.duel 在＝照那一場）。回 'on'（王牌還沒丟、或丟了正在等翻面）｜'done'（這場已經翻過，或上一場留下來的翻面〔carry〕）｜'none'（王牌不會翻面）
  //   run 不在對決裡＝照開打時會怎麼建（fightSetup→startDuel 同一條：主線對決有翻面設定、這張王牌有翻面）；o.apex＝畫面開打帶的旗標（UI.apex；沒給＝照 content.assist）。純函式
  function v8SignState(src, content, o) {
    if (!src || typeof src !== 'object') return 'none';
    if (src.p && Number.isInteger(src.n)) { const Q = src.p.enc; return !Q ? 'none' : (Q.state === 'idle' || Q.state === 'wait') && !(Q.any && Q.lit != null) ? 'on' : 'done'; }   // v10：王牌還沒播就先看穿過＝這場翻過了
    if (isPlain(src.duel) && src.duel.p) return v8SignState(src.duel, content, o);
    if (!encCfg(content) || !Array.isArray(src.bag)) return 'none';
    try {
      const F = fightSetup(src, content, { eDef: {}, seed: 1, apex: o && o.apex != null ? !!o.apex : undefined });
      const P = F.pDef, ap = !!F.opts.apex && !!P.ace && !!P.ability;
      const ec = F.opts.encore && P.ace && P.encNum ? (ap ? P.ability.encore : P.aceEnc) : null;
      if (!(encOk(ec) && (ap || ec.give === 'again'))) return 'none';
      // v8.2 S6（BUGS D；NOTES-E4）：上一場留下來的翻面（run.encCarry）對得上這張王牌的翻面加成＝下一場開打就吃掉（startDuel 同一條：give 一樣、不是 heal）＝這場翻過了
      const cy = src.encCarry;
      return F.opts.encore && !ec.any && isPlain(cy) && cy.give === ec.give && ec.give !== 'heal' ? 'done' : 'on';   // v10（ec.any）：不吃跨場留下來的翻面
    } catch (e) { return 'on'; }
  }
  // 唱片資訊那一行（畫面 ui.js v8InfoTag 改叫這個；NOTES-E3「給畫面」）：{k, name, fx, line, sign?}｜null。數字照快照（src.v8：對決＝duel.v8、run＝run.v8；o.v8 可以指定）。
  //   簽名的效果句照 v8SignState 換：'on'＝ui.fx.sign、'none'＝ui.signNone、'done'＝ui.signDone（沒寫＝退回 fx.sign）；sign＝那個狀態。line＝ui.infoLine 代好（「簽名：剋中直接讓王牌翻面。」）
  //   v8.3 T2（dev/v8/build/MAIN.md 第四輪；NOTES-E5）：o.plain === true＝店裡的吐司（盲選拆開、委託換籤、整新完成、戰利品收下＋戰利品列那一行）用的通用效果句：
  //     不問 v8SignState、一律 ui.fx[k]（簽名＝「剋中直接讓王牌翻面」），回的物件沒有 sign 鍵。數字（{hit}{pen}{cut}）照樣照快照代。不帶 plain＝照舊（長按唱片資訊、對決）
  function v8TagInfo(src, content, k, o) {
    const U = (content && isPlain(content.v8) && isPlain(content.v8.ui)) ? content.v8.ui : {}, name = tagZh(src, content, k);
    if (tagGood(k)) {                                              // v18 三個標籤：一行一個，只寫好處 → 多一個 parts:[{k, name, fx, line}]
      const G = isPlain(U.fxGood) ? U.fxGood : {}, parts = tagKs(k).map(x => v8TagInfo(src, content, x, Object.assign({}, o, { good: G[x] }))).filter(Boolean); if (!parts.length) return null;
      return { k, name: parts.map(x => x.name).join('・'), fx: parts.map(x => x.name + '：' + x.fx).join('；'), line: parts.map(x => x.line).join(''), parts };
    }
    const F = isPlain(U.fx) ? U.fx : {}; if (!TAG_ALL.includes(k) || !name || typeof F[k] !== 'string' || !F[k]) return null;
    const V = (o && isPlain(o.v8) ? o.v8 : null) || (src && isPlain(src.v8) ? src.v8 : null) || {}, T = isPlain(V.tag) && isPlain(V.tag[k]) ? V.tag[k] : {};
    let fx = (o && typeof o.good === 'string' && o.good) || F[k], sign = null;
    if (k === 'sign' && !(o && o.plain === true)) { sign = v8SignState(src, content, o); const alt = sign === 'none' ? U.signNone : sign === 'done' ? U.signDone : null; if (typeof alt === 'string' && alt) fx = alt; }
    if (k === TAG_FULL && !(o && o.plain === true)) { sign = v8SignState(src, content, o); if (sign !== 'on' && typeof U.fullNo === 'string' && U.fullNo) fx = U.fullNo; }   // v16：王牌不會翻、這場翻過了＝不寫翻面那一截
    const T2 = k === TAG_FULL ? { hit: ((V.tag || {}).first || {}).hit, cut: ((V.tag || {}).mint || {}).cut } : T;
    fx = encFill(fx, { hit: T2.hit | 0, pen: T2.pen | 0, cut: T2.cut | 0, star: T.star | 0, heal: T.heal | 0, cash: T.cash | 0, n: T.n | 0 });
    const out = { k, name, fx, line: encFill(typeof U.infoLine === 'string' && U.infoLine ? U.infoLine : '{name}：{fx}。', { name, fx }) };
    if (sign) out.sign = sign;
    if (k === TAG_FULL) { const G = isPlain(U.fxGood) ? U.fxGood : {}, P = ['first', 'mint', 'sign'].map(x => v8TagInfo(src, content, x, Object.assign({}, o, { good: G[x] }))).filter(Boolean); if (P.length === 3) out.parts = P; }   // 頂點也是三個標籤：一行一個、各寫各的（店主 12-27「為何首版平整簽名放同一欄」）
    return out;
  }
  // ---------- 盲選（新進那箱每兩位客人之間一包；規格 §3） ----------
  //   池子＝比一般架上高一階（wcPool 的「好貨」那一階：wcTh 'good'），而且要有年代（year）與原本那一箱（bin，C.bins 有中文全名）：三個提示詞一定是真資料。快取在 content.cards 上
  const V8_POOL = typeof WeakMap === 'function' ? new WeakMap() : null;
  function v8BlindPool(content, th) {
    const cards = content.cards || {}, bins = content.bins || {};
    let M = V8_POOL && V8_POOL.get(cards);
    if (!M) { M = new Map(); if (V8_POOL) V8_POOL.set(cards, M); }
    const k = th + '#' + Object.keys(bins).join(',');
    if (M.has(k)) return M.get(k);
    //   原本那一箱是「新進」的不抽（那一包就擺在新進那箱：提示等於沒說）；最高那一色要唯一（兩色同星＝「最高那一色」說不準）
    const top1 = c => { const s = ATTRS.map(a => star(c, a)), m = Math.max(...s); return s.filter(x => x === m).length === 1; };
    //   v8.1 R3：第二個詞要寫得出曲風（v8BinWord；精選箱、店長推薦的卡改寫它的曲風箱）——寫不出來的不收（出貨卡池裡沒有這種卡：只標流行的寫「流行」）
    const p = wcPool(content, th).filter(c => Number.isInteger(c.year) && c.year >= 1000 && c.bin !== 'new' && isPlain(bins[c.bin]) && typeof bins[c.bin].zh === 'string' && bins[c.bin].zh && top1(c) && !!v8BinWord(content, c));
    M.set(k, p); return p;
  }
  // 這一位之前的空檔要擺哪兩包（純函式；不看存的那一包）：pos ≥ blind.from；不重複包包、箱子架上、特價箱；hash 定（v8#blind#seedKey#runNo#位）。
  //   v8.2 S2（dev/v8/build/MAIN.md 第三輪；NOTES-E4）：每個空檔兩包、同價（blind.price），只能挑一包（買一包＝另一包老闆收回）。
  //     第一包＝原本那一包（同一個鍵、同一條抽法：舊種子第一包不變）；第二包（鍵 blind2#位）照「三個詞至少兩個不同」挑：
  //     ① 最高那一色不同、而且年代或箱子詞至少一個不同（出貨卡池幾乎一定挑得到：兩包紙上第三個詞一定不一樣）→ ② 年代與箱子詞都不同（第三個詞一樣＝blindView 改寫成「第二高那一色」，見 v8BlindAlt）
  //     → ③ 剩下的任一張（池子太小才會走到）。每包各自擲籤（第二包鍵 blind2#位#tag）。
  //   回 {pos, packs:[{id, price, tag?}, {id, price, tag?}], bought:null}｜null（池子只剩一張＝一包）
  const V8_FACET = typeof WeakMap === 'function' ? new WeakMap() : null;
  // 盲選紙上三個詞的底（快取在 content.cards＋content.bins 上）：{dec 年代那個數, zh 箱子詞, a 最高那一色, a2 第二高那一色（跟第三高同星＝null）}
  function v8Facet(content, c) {
    let M0 = V8_FACET && V8_FACET.get(content.cards || V8_FACET), M = M0 && M0.get(content.bins || V8_FACET);
    if (V8_FACET && !M0) { M0 = new WeakMap(); V8_FACET.set(content.cards || V8_FACET, M0); }
    if (V8_FACET && !M) { M = new Map(); M0.set(content.bins || V8_FACET, M); }
    if (M && M.has(c.id)) return M.get(c.id);
    const W = v8BinWord(content, c), s = ATTRS.map(a => ({ a, s: star(c, a) })).sort((x, y) => y.s - x.s);
    const f = { dec: v8Dec(c.year), zh: W ? W.zh : '', a: topAttr(c), a2: s[1].s > s[2].s ? s[1].a : null };
    if (M) M.set(c.id, f);
    return f;
  }
  function v8BlindPick(run, content) {
    if (!v8On(run, 'blind') || !run || !(run.pos > 0)) return null;
    const X = isPlain(run.v8.blind) ? run.v8.blind : {};
    if (run.pos < Math.max(1, X.from | 0)) return null;
    const SH = shopOf(run), skip = new Set([].concat(run.bag || [], ...Object.values(SH.bins || {}).filter(Array.isArray), SH.bargain || [], condOut(run)));
    skip.hard = skip;
    const th0 = wcTh(content, run.pos, 'good', run.tier), pool = v8BlindPool(content, th0), price = Math.max(0, X.price | 0);
    // v9 天賦「盲選有底」（dev/v9/SPEC.md 3-2；NOTES-TAL）：第一包先從本命唱片裡挑（同一個鍵、同一條抽法；favPick：這一位那一級沒有本命唱片就往下一級找）；
    //   那一箱一張都挑不到（全在包包、架上）＝照原本的池子（＝跟沒帶這一格同一包）。紙上三個詞照舊寫（第二個詞就是你的本命箱：看得出是哪一包，故意的）。沒帶這一格＝原本那一行
    const key = v8Key(run, 'blind#' + run.pos);
    const id = (talHas(run, 'blind') ? favPick(run, content, v8BlindPool(content, 0), th0, key, skip) : null) || wcPick(pool, key, 1, skip)[0];
    if (!id) return null;
    const pack = (cid, k) => { const tag = v8On(run, 'tag') ? v8TagRoll(run.v8, k + '#tag', +X.p || 0, run.pos) : null; return Object.assign({ id: cid, price }, tag ? { tag } : {}); };
    const packs = [pack(id, key)], fa = v8Facet(content, cardOf(content, id)), key2 = v8Key(run, 'blind2#' + run.pos);
    const skip2 = new Set(skip); skip2.add(id); skip2.hard = skip2;
    const left = pool.filter(c => !skip2.has(c.id)), F = c => v8Facet(content, c);
    const tiers = [c => F(c).a !== fa.a && (F(c).dec !== fa.dec || F(c).zh !== fa.zh), c => F(c).dec !== fa.dec && F(c).zh !== fa.zh, () => true];
    for (const t of tiers) { const id2 = wcPick(left.filter(t), key2, 1, null)[0]; if (id2) { packs.push(pack(id2, key2)); break; } }
    return { pos: run.pos, packs, bought: null };
  }
  // 每位客人之間換兩包（advance、jumpTo 叫；沒買就收回＝被下一位的蓋掉）：存在 run.shop.blind
  function v8BlindRoll(run, content) {
    if (!run || !run.shop) return null;
    const B = v8BlindPick(run, content);
    if (B) run.shop.blind = B; else if ('blind' in run.shop) delete run.shop.blind;
    return B;
  }
  // 存的那一份裡的卡 id（兩包的新形狀、舊存檔一包的形狀都認）
  const blindIds = B => !isPlain(B) ? [] : Array.isArray(B.packs) ? B.packs.filter(isPlain).map(x => x.id) : typeof B.id === 'string' ? [B.id] : [];
  // 現在這兩包（純函式）：存的是這一位的、卡都查得到、而且（還沒買的話）沒有一包的卡已經在包包裡＝它；否則照現在的包包與架上重算（舊存檔沒有、攤位剛好給了同一張）。
  //   v8.2 S2：舊存檔一包的形狀 {pos, id, price, tag?, bought:布林}＝買過的照讀成一包 {packs:[那包], bought:0}；沒買的照現在重算兩包（第一包跟舊的同一條抽法）。
  //   回 {pos, packs:[{id, price, tag?}…], bought: null｜那一包的索引}｜null
  function blindCur(run, content) {
    if (!v8On(run, 'blind')) return null;
    const B = run.shop && run.shop.blind, bag = run.bag || [];
    if (isPlain(B) && B.pos === run.pos) {
      if (Array.isArray(B.packs)) {
        const ok = B.packs.length > 0 && B.packs.every(x => isPlain(x) && cardOf(content, x.id));
        const bi = Number.isInteger(B.bought) && B.bought >= 0 && B.bought < B.packs.length ? B.bought : null;
        if (ok && (bi != null || !B.packs.some(x => bag.includes(x.id)))) return bi === B.bought ? B : Object.assign({}, B, { bought: bi });
      } else if (typeof B.id === 'string' && cardOf(content, B.id) && B.bought === true)
        return { pos: B.pos, packs: [Object.assign({ id: B.id, price: Math.max(0, B.price | 0) }, TAG_KINDS.includes(B.tag) ? { tag: B.tag } : {})], bought: 0 };
    }
    return v8BlindPick(run, content);
  }
  // 年代那個詞的數字：1950–1990 年代寫兩位（'70'）、其他寫四位（'2000'、'1940'）
  function v8Dec(year) { const d = (year | 0) - ((year | 0) % 10); return d >= 1950 && d < 2000 ? String(d % 100) : String(d); }
  // v8.1 R3（NOTES-E3）：盲選紙上第二個詞＝那張的「曲風那一箱」中文全名，絕不寫策展箱（新進、店長推薦、店長推薦精選：不在 V8_ASK_BINS 的都算）。回 {bin, zh}｜null（純函式）
  //   ① 那張原本就在曲風箱＝那一箱；② 曲風箱的 rule.sub（城市流行、獨立搖滾、獨立流行）對得上卡的 subs；③ 分類（地區台灣＝台灣，否則第一個曲風 genres[0]；electronic＝elec）
  //   對得上 rule.cat 的那一箱；④ 其他曲風 genres[1…] 照同一條對；⑤ 都沒有＝曲風本身那個詞（只有 pop：ui.blindPop「流行」，bin null）；再沒有＝null（v8BlindPool 不收這種卡）。
  //   分類照 tools/check-covers.mjs catOf／subMatch（bake 分箱同一套，但不看稀有度：精選箱的史詩／傳奇也寫得出它的曲風）
  const V8_GENRE_KEY = { electronic: 'elec' };
  function v8BinWord(content, c) {
    if (!c) return null;
    const bins = (content && content.bins) || {}, zhOf = b => isPlain(bins[b]) && typeof bins[b].zh === 'string' && bins[b].zh ? bins[b].zh : '';
    const live = V8_ASK_BINS.filter(b => zhOf(b));
    if (live.includes(c.bin)) return { bin: c.bin, zh: zhOf(c.bin) };
    const subs = Array.isArray(c.subs) ? c.subs : [];
    for (const b of live) { const R = isPlain(bins[b].rule) ? bins[b].rule : null; if (R && Array.isArray(R.sub) && R.sub.length && subs.some(s => R.sub.some(w => s === w || String(s).indexOf(w + '/') === 0))) return { bin: b, zh: zhOf(b) }; }
    const G = Array.isArray(c.genres) ? c.genres : [], key = g => V8_GENRE_KEY[g] || g;
    const byCat = k => live.find(b => { const R = isPlain(bins[b].rule) ? bins[b].rule : null; return R && typeof R.cat === 'string' ? R.cat === k : b === k; }) || null;
    const cats = [c.region === 'tw' ? 'tw' : G.length ? key(G[0]) : null].concat(G.slice(1).map(key)).filter(Boolean);
    for (const k of cats) { const b = byCat(k); if (b) return { bin: b, zh: zhOf(b) }; }
    const U = (content && isPlain(content.v8) && isPlain(content.v8.ui)) ? content.v8.ui : {};
    if (G.includes('pop') && typeof U.blindPop === 'string' && U.blindPop) return { bin: null, zh: U.blindPop };
    return null;
  }
  // 畫面與策略看的盲選（公開資訊：拆開前不給是哪張）：null（這一位沒有）｜
  //   {pos, price, packs:[一包…], n（幾包：2；舊存檔買過的＝1）, bought（布林：這一位買過了）, boughtI（買了哪一包｜null）, can, why:null|'notNow'|'sold'|'noMoney',
  //    ＋第一包（買過＝買的那一包）的 words／dec／decade／bin／binZh／attr／attrZh（＋買過的 id／tag）攤在最上層（舊畫面照讀一包）}
  //   一包＝{i, price, words:[年代, 曲風那一箱, 第三個詞], dec, decade, bin, binZh, attr（最高那一色）, attrZh, alt（第三個詞改寫成第二高那一色＝true）, attr2?,
  //          bought（就是買的這包）, gone（買了另一包＝這包老闆收回了）, id?／tag?（拆開之後才有，只有買的那一包）}
  //   v8.1 R3：bin／binZh＝v8BinWord（曲風那一箱；原本在店長推薦、精選、新進這類策展箱的改寫它的曲風箱；找不到箱子＝bin null、binZh「流行」），不給原本那一箱
  //   v8.2 S2：兩包的第三個詞（最高那一色）一樣＝兩包都改寫成第二高那一色（ui.blindNext「{attr}其次」；第二高跟第三高同星、或兩包第二高也一樣＝不改寫）。
  function blindView(run, content) {
    const B = blindCur(run, content); if (!B) return null;
    const U = ((content.v8 || {}).ui || {}), T = U.blindDec || '{n} 年代', bi = B.bought;
    const why = !canShop(run) ? 'notNow' : bi != null ? 'sold' : run.money < (B.packs[0].price | 0) ? 'noMoney' : null;
    const packs = B.packs.map((P, i) => {
      const c = cardOf(content, P.id), W = v8BinWord(content, c) || { bin: null, zh: '' }, f = v8Facet(content, c), attr = f.a, dec = f.dec;
      return { i, price: P.price | 0, words: [String(T).replace('{n}', dec), W.zh, ZH[attr]], dec, decade: (c.year | 0) - ((c.year | 0) % 10), bin: W.bin, binZh: W.zh, attr, attrZh: ZH[attr], alt: false, a2: f.a2,
        bought: bi === i, gone: bi != null && bi !== i };
    });
    if (packs.length === 2 && packs[0].attr === packs[1].attr && packs[0].a2 && packs[1].a2 && packs[0].a2 !== packs[1].a2) {
      const nx = typeof U.blindNext === 'string' && U.blindNext ? U.blindNext : '{attr}其次';
      for (const x of packs) { x.alt = true; x.attr2 = x.a2; x.words[2] = nx.replace('{attr}', ZH[x.a2]); }
    }
    for (const x of packs) delete x.a2;
    if (bi != null) { const P = B.packs[bi]; packs[bi].id = P.id; packs[bi].tag = P.tag || null; }
    const top = packs[bi != null ? bi : 0];
    const out = { pos: B.pos, price: top.price, packs, n: packs.length, bought: bi != null, boughtI: bi, can: !why, why,
      words: top.words.slice(), dec: top.dec, decade: top.decade, bin: top.bin, binZh: top.binZh, attr: top.attr, attrZh: top.attrZh };
    if (bi != null) { out.id = top.id; out.tag = top.tag; }
    return out;
  }
  // ---------- 委託（熟客找一張唱片；規格 §4；施工筆記 dev/v8/build/NOTES-E2.md）----------
  //   run.ask＝{round, pos（出題那一位＝第 pos−1 位打完之後的空檔）, who（C.regulars 的鍵）, id（目標）, bin（它原本那一箱）, k（換的籤＝ask.by[who]）, state, paid?, kv?}
  //   state：'open'（架上有、可以找）→ 'got'（在箱子裡買到了、還沒決定交不交：那張先不進包包、錢已扣）→ 'done'（交了：退實付、換好籤）｜'kept'（留著＝進包包；委託結束）
  //          ｜'gone'（這一輪打完藏家還沒交＝過期；物件留到下一件蓋掉，給畫面講那一句）。
  //   一輪一件：這一輪第 g 位打完之後的空檔（g＝1–3＝第 1–4 位之間），那一位 ≥ ask.from；hash 挑。要 tag 也開著（籤是報酬）。不取亂數、不動補貨 rng。
  const V8_ASK_BINS = ['jazz', 'tw', 'rock', 'elec', 'soul', 'hiphop', 'citypop', 'classical', 'world', 'folk', 'indierock', 'indiepop', 'blues'];   // 分類箱（不收新進、店長推薦、精選）
  // 名字開頭：藝人名第一個字母（大寫）或第一個字；跳過開頭不是字母、數字、漢字的符號。拿不到＝''
  function v8Ini(artist) {
    const s = String(artist || '').trim();
    for (const ch of Array.from(s)) if (/[\p{L}\p{N}]/u.test(ch)) return ch.toUpperCase();
    return '';
  }
  // 一箱的候選（快取在 content.cards 上）：卡的 bin 就是這一箱、C.bins 有中文全名、一般稀有度、不是頂點／特價箱／各派王牌、有年代、有藝人名、有試聽。id 排序
  const V8_ASKPOOL = typeof WeakMap === 'function' ? new WeakMap() : null;
  function v8AskPool(content, bin) {
    const cards = content.cards || {}, B = (content.bins || {})[bin];
    let M = V8_ASKPOOL && V8_ASKPOOL.get(cards);
    if (!M) { M = new Map(); if (V8_ASKPOOL) V8_ASKPOOL.set(cards, M); }
    const key = bin + '#' + (B && Array.isArray(B.all) ? B.all.length : 0) + '#' + (B && Array.isArray(B.pool) ? B.pool.length : 0);
    if (M.has(key)) return M.get(key);
    let out = [];
    if (isPlain(B) && !B.display && typeof B.zh === 'string' && B.zh && V8_ASK_BINS.includes(bin)) {
      const bg = new Set(bargainIds(content)), aces = new Set(Object.values(content.aces || {}));
      const src = Array.isArray(B.all) && B.all.length ? B.all : Array.isArray(B.pool) ? B.pool : [];
      out = Array.from(new Set(src)).sort().map(id => cards[id]).filter(c => c && c.bin === bin && !c.tier && !bg.has(c.id) && !aces.has(c.id) && SHELF_RARITY.includes(rarity(c)) &&
        Number.isInteger(c.year) && c.year >= 1000 && typeof c.artist === 'string' && v8Ini(c.artist) && typeof c.previewUrl === 'string' && c.previewUrl);
    }
    M.set(key, out); return out;
  }
  // 這一輪的委託在哪個空檔（純函式）：回出題的那一位（第 pos−1 位打完之後）｜null（這一輪沒有：合格的空檔都在 from 之前）
  function v8AskPos(run, round) {
    const X = isPlain(run.v8 && run.v8.ask) ? run.v8.ask : {}, from = Math.max(1, X.from | 0), base = (round - 1) * PER_ROUND + 1;
    const gaps = [1, 2, 3].map(g => base + g).filter(P => P - 1 >= from);
    if (!gaps.length) return null;
    return gaps[Math.floor(hash01(v8Key(run, 'ask#gap#' + round)) * gaps.length) % gaps.length];
  }
  // 出一件（純函式；不看存的那一件）：哪位熟客（照 weight、跟上一件不同人）、哪一箱（他愛停的箱有候選的；都沒有＝全部分類箱）、哪一張。回 {round, pos, who, id, bin, k, state:'open'}｜null
  function v8AskPick(run, content) {
    if (!v8On(run, 'ask') || !v8On(run, 'tag') || !run || !(run.pos > 0)) return null;
    const X = isPlain(run.v8.ask) ? run.v8.ask : {}, by = isPlain(X.by) ? X.by : {}, REG = isPlain(content.regulars) ? content.regulars : {};
    const round = run.round || roundOf(run.pos);
    const all = Object.keys(REG).filter(w => TAG_KINDS.includes(by[w]));
    if (!all.length) return null;
    const last = isPlain(run.ask) ? run.ask.who : null, pool = all.length > 1 ? all.filter(w => w !== last) : all;
    const wt = w => Math.max(0.01, +REG[w].weight || 1), tot = pool.reduce((a, w) => a + wt(w), 0);
    let u = hash01(v8Key(run, 'ask#who#' + round)) * tot, who = pool[pool.length - 1];
    for (const w of pool) { if (u < wt(w)) { who = w; break; } u -= wt(w); }
    // 不放：包包、這一輪這一檔（lot 每一箱）、現在架上、特價箱、現在那包盲選、各派王牌與這一趟的王牌（候選池已經扣掉頂點與王牌）
    const SH = shopOf(run), L = SH.lot;
    const skip = new Set([].concat(run.bag || [], ...Object.values(SH.bins || {}).filter(Array.isArray), SH.bargain || [],
      ...(L && isPlain(L.bins) ? Object.values(L.bins).filter(Array.isArray) : []), blindIds(SH.blind), run.aceId ? [run.aceId] : [], SH.radio && SH.radio.id ? [SH.radio.id] : [], condOut(run)));
    skip.hard = skip;
    const likes = ((REG[who] && REG[who].likes) || []).map(x => String(x).replace(/^c-/, '')).filter(b => V8_ASK_BINS.includes(b));
    const has = b => v8AskPool(content, b).some(c => !skip.has(c.id));
    let bins = likes.filter(has);
    if (!bins.length) bins = V8_ASK_BINS.filter(has);
    if (!bins.length) return null;
    const bin = bins[Math.floor(hash01(v8Key(run, 'ask#bin#' + round)) * bins.length) % bins.length];
    //   v8.3 T6（dev/v8/build/MAIN.md 第四輪；NOTES-E5）：ask.like 開著＝目標照三層挑（同一條 hash 鍵、只是多扣幾張：原本那張合格＝同一張）：
    //     ① 年代＋開頭不跟這一輪會上這一箱的貨撞（這一檔那一箱的清單＋現在架上那一箱；撞了＝那一箱裡年代＋開頭不唯一），而且兩張像的都挑得到
    //       （同一箱、不在 skip：同年代不同開頭的、同開頭不同年代的各至少一張）→ ② 只要不撞 → ③ 原本的抽法（全部都撞）。
    //     ① 是為了「只看開頭也是兩選一」：城市流行那一箱只有 46 張，一半的卡找不到同開頭、不同年代的（不加這層＝那一箱委託六成沒有同開頭那張）
    const like = X.like === true, key = v8Key(run, 'ask#id#' + round), bpool = v8AskPool(content, bin);
    //   像的另外扣掉這一趟進過包包的（買走後賣回老闆也算）：v8AskShelf 不放這種（rev4 B2：不扣＝挑了卻上不了架，「只看開頭兩選一」破功）。目標照舊只扣 skip
    const skipL = new Set([].concat([...skip], Array.isArray(run.entered) ? run.entered : [])); skipL.hard = skipL;
    let id = null;
    if (like) {
      const dc = c => (c.year | 0) - ((c.year | 0) % 10), sig = c => dc(c) + '#' + v8Ini(c.artist), there = new Set();
      for (const x of [].concat(L && isPlain(L.bins) && Array.isArray(L.bins[bin]) ? L.bins[bin] : [], Array.isArray((SH.bins || {})[bin]) ? SH.bins[bin] : [])) { const c = cardOf(content, x); if (c) there.add(sig(c)); }
      const cnt = {}, inc = k => { cnt[k] = (cnt[k] | 0) + 1; };
      for (const c of bpool) if (!skipL.has(c.id)) { inc('d' + dc(c)); inc('i' + v8Ini(c.artist)); inc('s' + sig(c)); }
      const both = c => (cnt['d' + dc(c)] | 0) - (cnt['s' + sig(c)] | 0) > 0 && (cnt['i' + v8Ini(c.artist)] | 0) - (cnt['s' + sig(c)] | 0) > 0;   // 自己在 s 那一格裡：扣掉＝別張
      const sk2 = new Set(skip); for (const c of bpool) if (there.has(sig(c))) sk2.add(c.id); sk2.hard = sk2;
      const sk1 = new Set(sk2); for (const c of bpool) if (!both(c)) sk1.add(c.id); sk1.hard = sk1;
      id = wcPick(bpool, key, 1, sk1)[0] || wcPick(bpool, key, 1, sk2)[0] || null;
    }
    if (!id) id = wcPick(bpool, key, 1, skip)[0];
    if (!id) return null;
    const out = { round, pos: run.pos, who, id, bin, k: by[who], state: 'open' };
    if (like) out.like = v8AskLike(run, content, out, skipL);
    return out;
  }
  // v8.3 T6：那一箱的「像的」（純函式）：同一箱（v8AskPool＝跟目標同一套條件：分類箱、一般稀有度、有年代／藝人／試聽、不是頂點／特價箱／王牌），不在 skip（包包、架上、這一檔、特價箱、盲選、王牌、收音機）、不是目標。
  //   ① 同年代、不同開頭（找不到＝相鄰年代〔±10 年〕、不同開頭；再找不到＝不放）；② 同開頭、不同年代（找不到＝不放）。hash01＋v8Key（ask#likeD／ask#likeI#輪）挑，不取補貨 rng。
  //   回 [①, ②] 裡挑得到的 id（0–2 張；兩條條件互斥＝不會同一張）
  function v8AskLike(run, content, A, skip) {
    const T = cardOf(content, A.id); if (!T) return [];
    const dec = c => (c.year | 0) - ((c.year | 0) % 10), d0 = dec(T), i0 = v8Ini(T.artist), pool = v8AskPool(content, A.bin);
    const sk = new Set(skip); sk.add(A.id); sk.hard = sk;
    const pick = (f, s) => wcPick(pool.filter(f), v8Key(run, 'ask#like' + s + '#' + A.round), 1, sk)[0] || null;
    const a = pick(c => dec(c) === d0 && v8Ini(c.artist) !== i0, 'D') || pick(c => Math.abs(dec(c) - d0) === 10 && v8Ini(c.artist) !== i0, 'D');
    const b = pick(c => v8Ini(c.artist) === i0 && dec(c) !== d0, 'I');
    return [a, b].filter(Boolean);
  }
  // 每位客人之間（advance、jumpTo、draftDone 叫）：換輪＝上一輪沒交的過期（gone）；到了這一輪的空檔＝出一件；還開著＝目標補上它那一箱。回現在的 run.ask｜null
  function v8AskRoll(run, content) {
    if (!run || !run.shop) return null;
    if (!v8On(run, 'ask') || !v8On(run, 'tag')) return run.ask || null;
    const A = isPlain(run.ask) ? run.ask : null, round = run.round || roundOf(run.pos);
    if (A && A.round !== round && A.state === 'got') askKeepCore(run, content);   // 買到還沒決定就換輪（開打前會自動留著，照理碰不到）＝留著
    if (A && A.round !== round && A.state === 'open') { A.state = 'gone'; v8Stats(run).askGone++; }
    if (!(A && A.round === round) && run.pos === v8AskPos(run, round)) {
      const N = v8AskPick(run, content);
      if (N) { run.ask = N; const VS = v8Stats(run); VS.ask++; if (Array.isArray(N.like)) VS.askLike = (VS.askLike | 0) + N.like.length; }
    }
    v8AskShelf(run, content);
    return run.ask || null;
  }
  // 開著的委託：目標補進它原本那一箱（架上沒有同一張時才放；不在包包；這一輪的）。其他方式拿到了（戰利品、收音機）＝委託結束（kept）
  //   v8.2 S1（dev/v8/build/MAIN.md 第三輪；NOTES-E4）：插在那一箱中間某一格（v8AskSlot：hash01＋v8Key、每位客人之間換一次；不動補貨 rng）。
  //     那一箱原本 n 張：n ≥ 2＝第 2 格到倒數第 2 格之間（不是第一格、不是最後一格）；n ≤ 1＝沒有「中間」，n＋1 個位置照 hash 挑（頭尾都可能）
  function v8AskSlot(run, n, round) {
    n = Math.max(0, n | 0);
    const lo = n >= 2 ? 1 : 0, hi = n >= 2 ? n - 1 : n;               // 插入後的索引 i（0 起）：i ∈ [lo, hi]
    return lo + (Math.floor(hash01(v8Key(run, 'ask#slot#' + round + '#' + (run.pos | 0))) * (hi - lo + 1)) % (hi - lo + 1));
  }
  function v8AskShelf(run, content) {
    const A = run && isPlain(run.ask) ? run.ask : null;
    if (!A || A.state !== 'open' || A.round !== (run.round || roundOf(run.pos)) || !run.shop) return;
    if ((run.bag || []).includes(A.id)) { A.state = 'kept'; v8Stats(run).askKept++; return; }
    if (!cardOf(content, A.id)) return;
    const SH = run.shop; if (!isPlain(SH.bins)) SH.bins = {};
    for (const k of Object.keys(SH.bins)) if (Array.isArray(SH.bins[k]) && SH.bins[k].includes(A.id)) return;
    if (!Array.isArray(SH.bins[A.bin])) SH.bins[A.bin] = [];
    const B = SH.bins[A.bin];
    if (!Array.isArray(A.like)) { B.splice(v8AskSlot(run, B.length, A.round), 0, A.id); return; }   // v8.2 以前出的委託（舊存檔）／ask.like 關：照 v8.2 只插目標（不補插像的）
    //   v8.3 T6（NOTES-E5）：像的那幾張跟目標一起插（每位上架之後目標要補回去時一起補）。像的是普通貨：買走了（進過包包，賣回老闆也算）、已經在任何架上
    //     （箱子、特價箱、盲選、收音機）、卡池沒有了＝這一次不放。委託交件／留著／過期之後不再補（照一般貨：下一位上架就換掉）
    const ent = new Set([].concat(run.bag || [], Array.isArray(run.entered) ? run.entered : []));
    const onAny = x => Object.keys(SH.bins).some(k => Array.isArray(SH.bins[k]) && SH.bins[k].includes(x)) || (SH.bargain || []).includes(x) || blindIds(SH.blind).includes(x) || !!(SH.radio && SH.radio.id === x);
    const ids = [A.id];
    for (const x of A.like) if (typeof x === 'string' && !ids.includes(x) && cardOf(content, x) && !ent.has(x) && !onAny(x)) ids.push(x);
    B.splice(0, B.length, ...v8AskLay(run, B, ids, A.round));
  }
  // v8.3 T6（NOTES-E5）：目標＋像的一起插（ids[0]＝目標）。B＝那一箱原本的 n 張（順序不動），插 m 張、共 N 張。
  //   插的那 m 張先坐中間（第 1…N−2 格，照 hash01(v8Key) 排的順序：目標先挑、像的接著）；中間坐滿了才坐最後一格，再來才第一格
  //   （舞台把第一張的封面畫在正面：那一箱有別張時目標一定不在第一格）。原本的 n 張照原本順序補剩下的格子。
  //   ＝n ≥ 2：m 張全在中間、頭尾都是原本的貨（S1 的「不在頭尾」）；小箱：n＝1＝原本那張第一格、目標在中間（N ≥ 3）或最後一格（N＝2）；n＝0＝目標在中間（N＝3）／最後一格（N＝2）／唯一一格（N＝1）
  function v8AskLay(run, B, ids, round) {
    const n = B.length, m = ids.length, N = n + m, h = j => hash01(v8Key(run, 'ask#lay#' + round + '#' + (run.pos | 0) + '#' + j));
    const mid = []; for (let j = 1; j <= N - 2; j++) mid.push(j);
    mid.sort((a, b) => h(a) - h(b) || a - b);
    const pref = mid.concat(N >= 2 ? [N - 1, 0] : [0]), out = new Array(N).fill(null);
    ids.forEach((x, i) => { out[pref[i]] = x; });
    let k = 0; for (let j = 0; j < N; j++) if (out[j] === null) out[j] = B[k++];
    return out;
  }
  // 包包裡能換籤的（不是王牌、不是同一種籤；有別的籤的可以，畫面先問）
  const askSwapIds = (run, content, k) => uniq((run.bag || []).filter(id => cardOf(content, id) && !tagAce(run, content, id) && tagOf(run, id) !== k));
  // 委託的字（畫面、e2e 用）：熟客自己的講法（C.v8.ui.askBy[who]），{dec}{bin}{ini}{name}{tag}{album} 代好
  function askLines(content, A, run) {
    const U = ((content.v8 || {}).ui) || {}, By = isPlain(U.askBy) && isPlain(U.askBy[A.who]) ? U.askBy[A.who] : {}, c = cardOf(content, A.id) || {};
    const R = isPlain(content.regulars) && content.regulars[A.who] ? content.regulars[A.who] : {}, tagTx = tagZh(run, content, A.k) || A.k;
    const dec = String(U.blindDec || '{n} 年代').replace('{n}', v8Dec(c.year)), bin = ((content.bins || {})[A.bin] || {}).zh || '';
    const fill = s => typeof s === 'string' ? s.replace(/\{dec\}/g, dec).replace(/\{bin\}/g, bin).replace(/\{ini\}/g, v8Ini(c.artist)).replace(/\{name\}/g, R.name || '').replace(/\{tag\}/g, tagTx).replace(/\{album\}/g, c.album || '') : '';
    const out = {};
    //   v8.2 S1（NOTES-E4）：三段由寬到窄＝open（試聽＋年代；靜音／沒有試聽改用 openMute：只有年代）→ hint（哪一箱）→ ini（名字開頭）；bar0＝細條還沒聽到哪一箱時的寫法
    for (const k of ['open', 'openMute', 'hint', 'ini', 'got', 'thanks', 'kept', 'lapse']) out[k] = fill(By[k]);
    for (const [k, u] of [['more', 'askMore'], ['bar', 'askBar'], ['bar0', 'askBar0'], ['give', 'askGive'], ['keep', 'askKeep'], ['pick', 'askPick']]) out[k] = fill(U[u]);
    return out;
  }
  // 畫面與策略看的委託：null（沒有）｜{round, pos, who, name, id, bin, binZh, dec, decade, ini, k, tagZh, state, live（這一輪、還能找）, onShelf（在哪一箱：bin｜null）, price, paid?,
  //   swap（got 時：包包裡能換籤的）, lines}。id 給畫面放試聽、認抽屜那一格（規格：抽屜不貼「委託」籤，畫面不要標）
  function askView(run, content) {
    const A = run && isPlain(run.ask) ? run.ask : null;
    if (!A || !v8On(run, 'ask') || !cardOf(content, A.id)) return null;
    const c = cardOf(content, A.id), U = ((content.v8 || {}).ui) || {}, R = isPlain(content.regulars) && content.regulars[A.who] ? content.regulars[A.who] : {};
    const SH = run.shop || {}, onShelf = isPlain(SH.bins) ? Object.keys(SH.bins).find(k => Array.isArray(SH.bins[k]) && SH.bins[k].includes(A.id)) || null : null;
    const live = A.round === (run.round || roundOf(run.pos)) && (A.state === 'open' || A.state === 'got');
    const out = { round: A.round, pos: A.pos, who: A.who, name: R.name || '', id: A.id, bin: A.bin, binZh: ((content.bins || {})[A.bin] || {}).zh || '', dec: v8Dec(c.year), decade: (c.year | 0) - ((c.year | 0) % 10),
      ini: v8Ini(c.artist), k: A.k, tagZh: tagZh(run, content, A.k) || A.k, state: A.state, live, onShelf: A.state === 'open' ? onShelf : null, price: priceOf(content, c), lines: askLines(content, A, run) };
    if (A.state === 'got') { out.paid = A.paid | 0; out.swap = askSwapIds(run, content, A.k); }
    //   v8.3 T6（NOTES-E5）：像的那幾張（這件委託出題時挑的；舊存檔／like 關＝沒有這個鍵）：[{id, by:'dec'（同年代、不同開頭）|'near'（相鄰年代、不同開頭）|'ini'（同開頭、不同年代）, onShelf（現在在哪一箱｜null）}]。
    //     畫面不標它們（規格：抽屜不貼「委託」籤）；給 e2e／策略認
    if (Array.isArray(A.like)) out.like = A.like.filter(x => typeof x === 'string' && cardOf(content, x)).map(x => { const d = cardOf(content, x), dd = (d.year | 0) - ((d.year | 0) % 10);
      return { id: x, by: v8Ini(d.artist) === out.ini ? 'ini' : dd === out.decade ? 'dec' : 'near', onShelf: isPlain(SH.bins) ? Object.keys(SH.bins).find(k => Array.isArray(SH.bins[k]) && SH.bins[k].includes(x)) || null : null }; });
    return out;
  }
  // 留著（got → kept）：照 choose buy 的記帳進包包（買的、收了幾張、進過包包；v7 A3 架上那份＝got 時存的 kv）。回 effects（呼叫的地方管時機）
  function askKeepCore(run, content) {
    const A = run.ask, id = A.id, S = run.stats, effects = [];
    if (run.bag.includes(id)) { A.state = 'kept'; delete A.kv; v8Stats(run).askKept++; return effects; }   // 主線驗收：got 期間同一張從別的路進了包包（自動打才會），不重複放
    run.bag.push(id); S.bought.push(id); run.taken++; if (condOn(run)) condEnter(run, content, id, 'buy');
    if (!Array.isArray(run.entered)) run.entered = []; if (!run.entered.includes(id)) run.entered.push(id);
    if (isPlain(A.kv) && v7On(run, 'a3')) {
      const c0 = cardOf(content, id), old = plusOf(run, id);
      if (old && old.keep) delete run.plus[id];
      if (c0 && !plusOf(run, id)) {
        const pl = { c: 0, o: 0, h: 0, keep: 1 }; for (const a of ATTRS) pl[a] = Math.max(1, A.kv[a] | 0) - star(c0, a);
        if (!isPlain(run.plus)) run.plus = {}; run.plus[id] = pl; effects.push({ keepCard: id, c: A.kv.c | 0, o: A.kv.o | 0, h: A.kv.h | 0 });
      }
    }
    A.state = 'kept'; delete A.kv; v8Stats(run).askKept++;
    effects.push({ gainCard: id, askKeep: A.who });
    return effects;
  }

  // ---------- 三相剋＋門檻：一手的結算（§2.1.3） ----------
  function clash(p, e, opts) {
    if (typeof p === 'number') { const x = arguments; return clash({ star: x[0], attr: x[1] }, { star: x[2], attr: x[3] }); }   // v3 墊片（ui.js 舊規則卡例子）
    const N = opts && opts.threshold != null ? opts.threshold : CFG.threshold;
    const NP = opts && opts.pThr != null ? opts.pThr : N;   // 頂點卡試做：只改你剋他那邊的門檻（剋得動 3、以小搏大＝不判剋不動）
    const ps = p.star | 0, es = e.star | 0;
    const cmp = (blocked, by) => {
      const d = ps - es;
      if (d > 0) return { kind: 'mirrorWin', toE: d, toP: 0, blocked, by };
      if (d < 0) return { kind: 'mirrorLose', toE: 0, toP: -d, blocked, by };
      return { kind: 'tie', toE: 0, toP: 0, blocked, by };
    };
    // 王牌沒有「不會被剋」（FIXLIST 2，店主 2026-11-08）：王牌只是 7 星，照三相剋＋差 2 星門檻；王牌對王牌一樣照三相剋
    if (p.attr === e.attr) return cmp(null, null);
    if (BEATS[p.attr] === e.attr) {                       // 你剋他
      if (es - ps >= NP) return cmp('gap', 'p');
      return { kind: 'counter', toE: ps, toP: 0, blocked: null, by: 'p' };
    }
    if (ps - es >= N) return cmp('gap', 'e');             // 他剋你
    return { kind: 'countered', toE: 0, toP: es, blocked: null, by: 'e' };
  }

  // ---------- relics ----------
  function relicObj(r, content) {
    if (!r) return null;
    const id = typeof r === 'string' ? r : r.id;
    if (!id) return null;
    const d = typeof r === 'string' ? ((content && content.relics && content.relics[r]) || {}) : r;
    const o = { id, name: d.name || id, icon: d.icon || id, line: d.line || d.desc || '', note: d.note || '' };
    if (d.boost) o.boost = d.boost;
    if (d.v4 != null) o.v4 = !!d.v4;
    if (d.type === 'slot') o.slot = true;                 // 第 I 波 I-2：唱片袋側袋（替補格；對決裡沒有效果）
    if (d.fx && typeof d.fx === 'object') o.fx = clone(d.fx);   // v6 第 4 段 gear2：新配件的效果（content C.relics[id].fx；舊配件沒有＝不加鍵）
    if (d.g2) o.g2 = d.g2;                                // gear2 類別 'debuff'|'cond'|'grow'|'cost'（畫面：說明框灰字、獎勵框小紅點）
    if (d.note2) o.note2 = d.note2;                       // gear2 代價那下的結果句（鑽石唱針被剋多扣）
    if (d.notes && typeof d.notes === 'object') o.notes = clone(d.notes);   // v7 C4：同一件配件第二種生效句（{效果鍵: 字}；監聽喇叭看穿那手、唱頭放大器第三手起）。原本的配件沒有＝不加鍵
    return o;
  }
  const hasRelic = (st, id) => st.p.relics.some(r => r.id === id);
  // ---------- v7 C4 配件數字與字（dev/v7/SPEC.md §2 C4；content C.v7.relics）----------
  //   C.v7.relics＝{ fx: {配件: 效果}, text: {配件: {desc, note, note2?, notes?}}, swap: {brush, sleeve} }；c4 開著的一趟整節快照在 run.v7.relics。
  //   fx 是「整個換掉」不是疊上去（唱盤墊原本的 blockHit、碳纖維刷原本的 cls 都沒有了）；舊五件（防塵套／洗碟水／三件單色）原本沒有 fx，數字在 CFG 常數：
  //     outcome 先看那件配件開打時快照的 fx（colorHit／guard／sameHit），沒有才退回 CFG。進行中的對決照開打時的快照打完。
  //   swap[id] false＝那一件「改效果」不套（fx 與字都留原樣；碳纖維刷、唱片袋側袋各自一個開關：過不了量測就關）。
  //   v7RelicCfg(run)＝run.v7.relics｜null（c4 沒開）· v7RelicFx(RV, id)＝那件的 v7 效果｜null · relicV7(content, id, RV)＝content.relics[id] 疊上 v7 的 fx 與字（沒有要疊的＝原物件）
  //   relicInfo(content, id, V)＝畫面用（V＝run.v7）：說明框、櫃檯、攤位、領獎的名字／說明／生效句一律拿這個（c4 沒開＝原本的 C.relics[id]）
  //   handPlusOf(run, content, off)＝這一趟手牌多幾張：run.handPlus（試玩面板、之後的天賦）＋身上配件的 fx.handPlus（唱片袋側袋），最多 3；off＝不算 v7 的（切磋）
  const v7RelicCfg = run => (v7On(run, 'c4') && isPlain(run.v7.relics) ? run.v7.relics : null);
  const v7RelicFx = (RV, id) => (RV && isPlain(RV.fx) && isPlain(RV.fx[id]) && !(isPlain(RV.swap) && RV.swap[id] === false) ? RV.fx[id] : null);
  function relicV7(content, id, RV) {
    const d = (content && content.relics && content.relics[id]) || null;
    if (!d || !RV || (isPlain(RV.swap) && RV.swap[id] === false)) return d;
    const f = v7RelicFx(RV, id), t = isPlain(RV.text) && isPlain(RV.text[id]) ? RV.text[id] : null;
    if (!f && !t) return d;
    const o = Object.assign({}, d);
    if (f) o.fx = clone(f);
    if (t) { for (const k of ['desc', 'note', 'note2']) if (typeof t[k] === 'string' && t[k]) o[k] = t[k]; if (isPlain(t.notes)) o.notes = clone(t.notes); }
    return o;
  }
  const relicInfo = (content, id, V) => relicV7(content, id, V && V.rules && V.rules.c4 === true && isPlain(V.relics) ? V.relics : null);
  function handPlusOf(run, content, off) {
    let n = Number.isInteger(run.handPlus) && run.handPlus > 0 ? run.handPlus : 0;
    const RV = off ? null : v7RelicCfg(run);
    if (RV) for (const id of run.relics || []) { const f = v7RelicFx(RV, id); if (f && f.handPlus > 0 && relicOk(content, id)) n += f.handPlus | 0; }
    return Math.min(3, n);
  }
  const relicNote = (g, key) => ({ relic: g.id, text: (g.notes && g.notes[key]) || g.note || g.id });
  // 第 I 波 I-2 修正棒（11-22）：type 'slot' 的配件（唱片袋側袋＝替補格）不佔配件格——relicMax 只算一般配件（原本佔一格＝花 $3,000 換一個陷阱，審查 #5）。
  //   isSlotRelic(content, id)、relicN(run, content)＝一般配件幾件、relicFull(run, content, id)＝要放進 id 得先丟一件。上場制關著（沒有側袋）＝跟 run.relics.length 一模一樣
  const isSlotRelic = (content, id) => !!(content && content.relics && content.relics[id] && content.relics[id].type === 'slot');
  const relicN = (run, content) => (run.relics || []).filter(id => !isSlotRelic(content, id)).length;
  const relicFull = (run, content, id) => !isSlotRelic(content, id) && relicN(run, content) >= CFG.relicMax;
  // ---------- v7 C1 主修色＋發配件的單一入口（dev/v7/SPEC.md §2 C1；content C.v7.major）----------
  //   主修＝「出那色 +1 星」的配件（content C.relics[id].boost）。v7 c1 開著的一趟（run.v7.rules.c1）同時最多帶 run.v7.major.max 件（出貨 1）。
  //   isMajor(content, id) · majorsOf(run, content)＝身上的主修（照拿到的順序）
  //   relicClash(run, content, id, drop)＝要放進 id 得先拿掉的那件主修｜null（drop＝這次一起丟／賣的那件；c1 沒開、id 不是主修＝null）
  //   relicFree(run, content, id)＝清單能不能出這件（上架中、身上沒有、不撞主修）：櫃檯進貨、獎勵池、攤位配件池、抽抽樂都用它＝已有主修時清單不再出另外兩件
  //   relicNeed(run, content, id)＝畫面用：{ full＝配件格滿了要先丟一件, major＝得先換掉的那件主修｜null, drop＝這次可以丟／賣的清單 }。
  //     清單擺出來之後才拿到主修（同一輪櫃檯還擺著另外兩件）＝major 有值：畫面標「換主修」、沿用「先賣一件」那張單子（只列 drop 裡的）
  //   relicGive(run, content, id, drop)＝所有發配件的地方都走這裡（領獎、櫃檯、器材行／老闆的倉庫／市集器材、抽抽樂）：檢查身上有沒有、drop 在不在身上、撞不撞主修，
  //     才動 run.relics（先拿掉 drop 再放 id）。回 { ok:true, drop } 或 { ok:false, error:'owned'|'badDrop'|'major', major? }。
  //     配件格滿不滿、錢夠不夠、側袋不能丟＝各入口原本的檢查照舊（錯誤碼不變）；這裡只多擋主修。c1 沒開＝跟原本直接 push 一模一樣
  const isMajor = (content, id) => !!(content && content.relics && content.relics[id] && content.relics[id].boost);
  const majorsOf = (run, content) => ((run && run.relics) || []).filter(id => isMajor(content, id));
  const majorMax = V => (V && V.rules && V.rules.c1 === true ? (V.major && Number.isInteger(V.major.max) && V.major.max > 0 ? V.major.max : 1) : Infinity);
  function relicClash(run, content, id, drop) {
    if (!v7On(run, 'c1') || !isMajor(content, id)) return null;
    const held = majorsOf(run, content).filter(x => x !== id && x !== drop);
    return held.length >= majorMax(run.v7) ? held[0] : null;
  }
  const relicFree = (run, content, id) => relicOk(content, id) && gear18(run, content, id) && !run.relics.includes(id) && !relicClash(run, content, id, null);
  function relicNeed(run, content, id) {
    const full = relicFull(run, content, id), major = relicClash(run, content, id, null);
    return { full, major, drop: major ? majorsOf(run, content).filter(x => x !== id) : full ? (run.relics || []).filter(x => !isSlotRelic(content, x)) : [] };
  }
  function relicGive(run, content, id, drop) {
    if (!Array.isArray(run.relics)) run.relics = [];
    if (!id || run.relics.includes(id)) return { ok: false, error: 'owned' };
    if (drop != null && !run.relics.includes(drop)) return { ok: false, error: 'badDrop' };
    const major = relicClash(run, content, id, drop);
    if (major) return { ok: false, error: 'major', major };
    if (drop != null) run.relics.splice(run.relics.indexOf(drop), 1);
    run.relics.push(id);
    return { ok: true, drop: drop != null ? drop : null };
  }
  // ---------- v7 C3 帶一件開局（dev/v7/SPEC.md §2 C3；content C.v7.carry）＋開局配件 ----------
  //   carryBase(content, relics, more)＝上一趟的配件裡帶得了的（上架中、不重複、最多 relicMax 件；＝newRun 原本那一行）。
  //     more＝新牌桌（v9 duel.board）：側袋不佔三件的位子（isSlotRelic）＝身上最多四件，四件都列（原本只取前三件，最後買的那一件下一趟永遠挑不到；v143 試玩）
  //   v7ForRun(content, o)＝用 o 開的那一趟會拿到的 v7 快照｜null（序章那一趟＝null；跟 newRun 同一個判斷）
  //   carryOffer(content, relics, o)＝畫面 createRun 開局前問：null（這一趟不走 C3＝照舊全帶，不問）｜{ n＝帶幾件, list＝可以挑的, ask＝要不要問（list 比 n 多才問；沒得挑就不問） }
  //   relicStart(content, V, relics, pick)＝newRun 實際帶的：c3＝pick（o.carry；只認 list 裡的）取前 carry 件，沒給 pick＝list 的前 carry 件；c1＝主修只留前 max 件。
  //     兩條都沒開＝carryBase（照舊）。只算新的一趟要帶的，不改傳進來的陣列（save.relics 本身不動）
  const carryBase = (content, relics, more) => {
    const L = (Array.isArray(relics) ? relics : []).filter((id, k, a) => relicOk(content, id) && a.indexOf(id) === k); let n = 0;
    return more ? L.filter(id => isSlotRelic(content, id) || n++ < CFG.relicMax) : L.slice(0, CFG.relicMax);
  };
  function v7ForRun(content, o) {
    o = o || {};
    const runNo = o.runNo || o.nightNo || 1, from = Number.isInteger(o.from) && o.from > 1 ? o.from : null;
    const prologue = from ? false : o.prologue != null ? !!o.prologue : runNo === 1;
    return !prologue || o.v7Prologue === true ? v7Of(content, o) : null;
  }
  const carryN = V => (V && V.rules && V.rules.c3 === true ? Math.max(0, Math.min(CFG.relicMax, V.carry | 0)) : CFG.relicMax);
  function relicStart(content, V, relics, pick, more) {
    let L = carryBase(content, relics, more);
    if (V && V.rules && V.rules.c3 === true) L = (Array.isArray(pick) ? pick.filter((id, k, a) => L.includes(id) && a.indexOf(id) === k) : L).slice(0, carryN(V));
    if (V && V.rules && V.rules.c1 === true) { const max = majorMax(V); let m = 0; L = L.filter(id => !isMajor(content, id) || ++m <= max); }
    return L;
  }
  function carryOffer(content, relics, o) {
    const V = v7ForRun(content, o);
    if (!V || V.rules.c3 !== true) return null;
    relics = bring18(content, relics, v18Would(content, o));
    const list = carryBase(content, relics, v9On({ v9: v9Of(content, o) }, 'duel.board')), n = Math.min(carryN(V), list.length);
    return { n, list, ask: n > 0 && list.length > n };
  }
  // ---------- v7 C2 櫃檯每輪 n 件、全池輪替（dev/v7/SPEC.md §2 C2；content C.v7.counter）----------
  //   counterPool(run, content, CT)＝櫃檯會出的池子：pool 'all'＝整個配件池（上架中的；側袋只在上場制的一趟）、陣列＝照列的；扣掉 skip
  //   counterPick(run, content, CT)＝這一輪擺哪 n 件：池子扣掉身上的、撞主修的，照雜湊（seedKey#runNo#v7counter#輪#id）排、取前 n 件。不取亂數
  function counterPool(run, content, CT) {
    const all = Array.isArray(CT.pool) ? CT.pool : Object.keys((content && content.relics) || {}), skip = Array.isArray(CT.skip) ? CT.skip : [];
    return all.filter((id, k, a) => a.indexOf(id) === k && relicOk(content, id) && !skip.includes(id) && (!isSlotRelic(content, id) || slotOn(run, content)));
  }
  function counterPick(run, content, CT) {
    const n = Number.isInteger(CT.n) && CT.n > 0 ? CT.n : 3, key = run.seedKey + '#' + run.runNo + '#v7counter#' + (run.round || 1);
    return counterPool(run, content, CT).filter(id => relicFree(run, content, id))
      .map(id => ({ id, s: hash01(key + '#' + id) })).sort((a, b) => a.s - b.s || (a.id < b.id ? -1 : 1)).map(x => x.id).slice(0, n);
  }
  // ---------- v9 天賦「換一批」（dev/v9/SPEC.md 3-2；NOTES-TAL）：每輪 n 次，櫃檯的配件整排換一批，不花錢 ----------
  //   run.swapLeft＝這一輪還能換幾次（restock／carrySet 重擺配件時回滿；沒帶這一格的一趟沒有這個鍵）。
  //   swapPick(run, content)＝換上來的那一排：跟櫃檯同一個池子（c2＝counterPool；沒開 c2＝relicShop.pool），扣掉身上的、撞主修的，先排「現在架上沒有的」，
  //     照雜湊（counterPick 的鍵多一段鹽 #swap<第幾次>）排、取一樣多件；現在架上沒有的不夠才拿架上的補。沒有任何一件新的＝[]（不換、不扣次數）。
  //     不取亂數、不重跑 restock 洗牌與抽件數那一段（那一段吃 #shop# 亂數，後面的特價箱會跟著動）。
  //   swapInfo(run, content)＝畫面用：{ has（這一趟帶了這一格）, left, per, ok（現在按得下去）, why: null｜'off'｜'notNow'｜'used'｜'empty' }
  const swapPer = run => Math.max(1, v9Num(run, 'tal.nodes.swap.n', 1) | 0);
  function swapReset(run) { if (talHas(run, 'swap')) run.swapLeft = swapPer(run); }
  function swapPick(run, content) {
    const SH = shopOf(run), cur = Array.isArray(SH.relics) ? SH.relics : [];
    const CT = v7On(run, 'c2') && isPlain(run.v7.counter) ? run.v7.counter : null;
    const pool = (CT ? counterPool(run, content, CT) : (((content.relicShop || {}).pool) || []).filter((id, k, a) => a.indexOf(id) === k)).filter(id => relicFree(run, content, id));
    const n = CT ? (Number.isInteger(CT.n) && CT.n > 0 ? CT.n : 3) : Math.max(1, cur.length);
    const key = run.seedKey + '#' + run.runNo + '#v7counter#' + (run.round || 1) + '#swap' + (swapPer(run) - (run.swapLeft | 0) + 1);
    const ord = ids => ids.map(id => ({ id, s: hash01(key + '#' + id) })).sort((a, b) => a.s - b.s || (a.id < b.id ? -1 : 1)).map(x => x.id);
    const fresh = ord(pool.filter(id => !cur.includes(id)));
    return fresh.length ? fresh.concat(ord(pool.filter(id => cur.includes(id)))).slice(0, n) : [];
  }
  function swapInfo(run, content) {
    const has = talHas(run, 'swap'), left = has ? Math.max(0, run.swapLeft | 0) : 0, per = has ? swapPer(run) : 0;
    const why = !has ? 'off' : !canShop(run) ? 'notNow' : !(left > 0) ? 'used' : !swapPick(run, content).length ? 'empty' : null;
    return { has, left, per, ok: !why, why };
  }
  const noteOf = (st, id) => { const r = st.p.relics.find(x => x.id === id); return { relic: id, text: (r && r.note) || id }; };
  // 監聽耳機：v4 新效果（第一手他不唬人）只在 relic.v4 打開時生效（〔補〕⚠規則，預設不上架）
  const headphoneOn = st => st.p.relics.some(r => r.id === 'headphone' && r.v4 === true);

  // ---------- 頂點卡純輔助卡試做（?apex=1；檔頭 Apex）。旗標關時（st.apexMode 沒有）這一段一行都不走 ----------
  // 原語表：params＝參數範圍（[最小, 最大]；'bool'＝布林，可省）；timing＝當主效果可用的時機（hold 的大效果算 hand）；small＝可以當「留著」的小效果；
  //   duelMax／smallMax＝整場、留著時參數上限（FRAME 第 2.1 節：整場比星多算 1、整場少扣 1…）；now＝發動當下做完（不進 outcome）。check-content 照這張表擋
  const APEX_OPS = {
    heal:        { params: { n: [2, 5], back: 'bool', cap: [2, 9] }, opt: ['cap'], timing: ['hand'], now: true },   // back（v10）：把這一場他扣你最痛的那一下補回來（最少 n、最多 cap）；沒給＝固定回 n
    reveal:      { params: { open: 'bool' }, timing: ['hand'], now: true },   // open（v10）：不只給真假，直接把他這一手真的要出的那張翻開（view.eOpen）
    star:        { params: { n: [1, 1] }, timing: ['hand'] },
    eStar:       { params: { n: [1, 1] }, timing: ['hand'] },
    pThr:        { params: { n: [3, 4] }, timing: ['hand', 'duel'], duelMax: { n: 3 } },
    theirStar:   { params: { stay: 'bool' }, timing: ['hand', 'duel'] },   // stay（v10）：播了以後一直有效，到你剋中他那一手才用掉
    mirrorPlus:  { params: { n: [1, 3] }, timing: ['hand', 'duel'], duelMax: { n: 1 } },
    loseZero:    { params: {}, timing: ['hand'] },
    tieWin:      { params: { n: [1, 2] }, timing: [], small: true, smallMax: { n: 1 } },
    counterPlus: { params: { n: [1, 3] }, timing: ['hand', 'duel'], small: true, duelMax: { n: 1 }, smallMax: { n: 1 } },
    counterMult: { params: { mult: [2, 2] }, timing: ['hand'] },
    crit:        { params: { mult: [2, 3], stay: 'bool' }, timing: ['hand', 'duel'] },
    critLeech:   { params: { mult: [1, 3] }, timing: ['hand', 'duel'] },
    critAdd:     { params: { n: [1, 3] }, timing: ['hand', 'duel'], swapOnly: true },   // 第 D 波棒二：?fac=1&apex=1 同開「換一格」才用（C.factions.apexSwap；C.apexTrial 沒有這個）：抓到他唬你多扣 n（加法、跟異端被動同一步取大）
    bounce:      { params: { lose: 'bool' }, timing: ['hand', 'duel'] },
    shield:      { params: { n: [1, 3] }, timing: ['hand', 'duel'], small: true, duelMax: { n: 1 }, smallMax: { n: 1 } },
    halfIn:      { params: {}, timing: ['hand'] },
    // v188 六張新名盤（店主 2026-12-29「再各規劃兩張」「開始動工」；規格 dev/v10/SPEC-six.md）。guard、crit 的 stay＝播到用掉那一次為止（stayUsed）
    guard:       { params: { stay: 'bool', max: [2, 12] }, opt: ['max'], timing: ['hand'] },            // Kind of Blue：這一手他要扣你的，少扣（最多擋 max 點；沒寫＝全部）（標籤、避震墊都算完才擋；店貓之前）
    tieHit:      { params: {}, timing: ['hand'] },                          // 口是心非：台上寫「平手」的（同一派、他剋你但剋不動）也算你剋中，你的星數全扣他
    fetch:       { params: { star: [1, 4] }, opt: ['star'], timing: ['hand'], now: true },               // 再見理想：背包裡自己挑一張換上台，那張這一手 +star 星（換下去的那張見 fetchOut）
    duo:         { params: { cap: [6, 14] }, opt: ['cap'], timing: ['hand'] },   // ニューヨーク支部：這一手兩張最高屬性一樣的一起出，星數相加（最多 cap）；兩張都變舊
    eOne:        { params: {}, timing: ['hand'] },                          // Z.S.L.O.：他這一手那張只剩 1 星
    // v6 第 3 段（店主 12-01「輔助牌可以讓對手牌組少一張牌或兩張牌…一些 debuff」）：只有 content.assist 開著時的出貨卡用（C.assist.abil 蓋過 C.apexTrial 那張的能力）
    deckCut:     { params: { n: [1, 3], ace: 'bool', hand: 'bool', hit: [1, 5] }, timing: ['hand'], now: true, debuff: true },   // hit（v10）＝拿走的當下再扣他幾點聲望（最少留 1，不會就這樣打贏）；hand＝先從他的暗手拿（下一手就少一張好牌）   // 發動當下：他還沒出的牌（牌堆＋暗手，扣掉這手要出的那張）拿掉星最高的 n 張；牌出完＝比聲望（pile）
    seal:        { params: { n: [1, 6] }, timing: ['duel'], debuff: true },                 // n＝封幾手（沒給＝整場）                        // 下一手起整場：他剩下的牌裡總星最高那色出不了（照實、唬人、讀你都不出那色）
    resay:       { params: { honest: 'bool' }, timing: ['hand'], now: true },                           // v10（content.v9.ace）：他說要出的那張這一手不能出，換一張重說（replan）；不進 outcome
    plainHint:   { params: {}, timing: ['duel'], debuff: true },                        // 下一手起整場：他的提示都明指（不半指、不露）
    eHandCap:    { params: { n: [1, 2] }, timing: ['duel'], debuff: true },             // 下一手起整場：他的暗手只補到 n 張（少一張可挑）
  };
  const DEBUFF_OPS = Object.keys(APEX_OPS).filter(k => APEX_OPS[k].debuff);
  const APEX_TIMINGS = ['hand', 'duel', 'hold'];
  const apexCfg = content => (content && content.apexTrial && typeof content.apexTrial === 'object') ? content.apexTrial : null;
  // v6 第 3 段「王牌＝輔助牌出貨」（content.assist；on 不是 true＝這一段一行都不走、跟 HEAD a605b245b 逐字相同）：
  //   on：正式遊戲預設就是輔助牌（fightSetup：o.apex 沒給＝開；給 false＝現行 7 星，網址 ?apex=0）；list：出貨的頂點卡（每派第 1 張＝C.aces）；
  //   trial：畫面 ?apex=1 時設 true＝名單照 C.apexTrial 全部 15 張（試做）；abil：{卡 id: 蓋過 C.apexTrial 那張的欄位}（debuff 新能力）；
  //   grow：王牌養成（存檔層，見 aceLvOf）；gift5：開局第 5 張送的（giftsOf）；winHeal：輔助牌模式打贏回幾（null＝照 C.trial 的 healNormal／heal）
  const assistBase = content => (content && content.assist && typeof content.assist === 'object' && content.assist.on === true) ? content.assist : null;
  // v10 王牌融進牌桌（content.v9.ace；dev/v10/SPEC.md）：on 而且 C.v9.on＝把 C.assist 的名單、能力、升級換成 C.v9.ace 那一份（C.assist 本身一個字都不動：?v9=0、sim --v9 off 照舊）。
  //   ?apex=1 試做（assist.trial）、?apex=0（assist.on false）不吃這一層。assistCfg 回合併好的那一份（同一個 content 只併一次；C.v9.ace 或 C.assist 換了物件、開關變了＝重併）
  const ace9 = content => { const V = content && content.v9, A = V && V.on !== false ? V.ace : null, S = assistBase(content); return S && !S.trial && A && typeof A === 'object' && A.on === true ? A : null; };
  const ACE9 = new WeakMap();
  function assistCfg(content) {
    const S = assistBase(content), A = S ? ace9(content) : null; if (!A) return S;
    const m = ACE9.get(content); if (m && m.S === S && m.A === A && m.L === A.list && m.B === A.abil) return m.out;
    const out = Object.assign({}, S, { list: A.list || S.list, abil: Object.assign({}, S.abil || {}, A.abil || {}), grow: A.grow !== undefined ? A.grow : S.grow, flip: A.flip || null, keep: A.keep || [], notes: Object.assign({}, S.notes || {}, A.notes || {}), openAt: A.openAt, v10: true });
    ACE9.set(content, { S, A, L: A.list, B: A.abil, out });
    return out;
  }
  // 這一派可以挑的頂點卡（content.apexTrial[tier]；第 1 張＝content.aces[tier]）；assist 開著＝出貨名單（trial＝全部）＋abil 蓋過
  function apexList(content, tier) {
    const A = apexCfg(content), L = A && TIERS.includes(tier) && Array.isArray(A[tier]) ? A[tier] : [];
    const S = assistCfg(content); if (!S || !L.length) return L;
    const ab = S.abil || {}, ship = !S.trial && S.list && Array.isArray(S.list[tier]) ? S.list[tier] : null;
    return (ship ? ship.map(id => L.find(e => e && e.card === id)).filter(Boolean) : L).map(e => e && ab[e.card] ? Object.assign({}, e, ab[e.card]) : e);
  }
  function apexEntry(content, cardId) {
    for (const t of TIERS) { const x = apexList(content, t).find(e => e && e.card === cardId); if (x) return Object.assign({ tier: t }, x); }
    const S = assistCfg(content), A = S && S.v10 && Array.isArray(S.keep) && S.keep.includes(cardId) ? apexCfg(content) : null;   // v10：退出名單、但舊存檔已經帶著的那張
    if (A) for (const t of TIERS) { const x = (A[t] || []).find(e => e && e.card === cardId); if (x) return Object.assign({ tier: t }, x, (S.abil || {})[cardId] || {}); }
    return null;
  }
  // 旗標下 run 帶的那張：run.aceId 在這一派名單裡、卡存在、tier 對 → 它；否則（舊存檔、沒挑過、換了派）＝content.aces[run.ace]
  function apexAceId(run, content) {
    const t = run && TIERS.includes(run.ace) ? run.ace : 'hall', S = assistCfg(content);
    const def = (S && !S.trial && S.list && Array.isArray(S.list[t]) && cardOf(content, S.list[t][0]) ? S.list[t][0] : null) || (content.aces || {})[t] || null;   // v6 第 3 段：出貨名單第 1 張＝這派預設（可以不是 C.aces）
    const id = run && run.aceId, c = id ? cardOf(content, id) : null;
    return id && c && c.tier === t && (apexList(content, t).some(e => e && e.card === id) || (S && S.v10 && (S.keep || []).includes(id) && !!apexEntry(content, id))) ? id : def;
  }
  // v10：退出名單、但舊存檔一直帶著的那張（C.v9.ace.keep）：再挑戰一趟照樣帶得上、讀檔不拿掉（老闆說「老樣子，《'77 Live》。」就真的是它）
  function keptAce(content, tier, id) { const S = assistCfg(content); return !!(id && S && S.v10 && (S.keep || []).includes(id)) && apexAceId({ ace: tier, aceId: id }, content) === id; }
  // 那張的能力（複本；對決狀態裡存這份，存檔讀檔不用再查 content）
  function abilityOf(content, cardId, lv) {
    const e = apexEntry(content, cardId);
    if (!e) return null;
    const out = { id: e.id, card: e.card, tier: e.tier, name: e.name, text: e.text, timing: e.timing, op: e.op, params: clone(e.params || {}), hold: e.hold ? clone(e.hold) : null };
    if (e.short) out.short = e.short;                                   // v10：王牌格下緣那一行（content.v9.ace.abil 才有）
    const g = growAt(content, cardId, lv);                              // v6 第 3 段王牌養成：Lv2／Lv3 那一格蓋過 op／params／text（沒有＝Lv1 逐字）
    if (g) { if (g.op) out.op = g.op; if (g.params) out.params = clone(g.params); if (g.text) out.text = g.text; out.lv = g.lv; }
    const S = assistCfg(content);   // v6 第 3 段：assist.encore false＝輔助牌不翻面（少一層規則；會讀的少一點）；只管出貨名單（?apex=1 試做 trial 照舊有翻面）
    const enc = S && !S.trial && S.encore === false && !(g && g.encore) ? null : encoreOf(content, Object.assign({}, e, g && g.op ? { op: g.op, params: g.params } : {}), e.tier);   // 養成那一格 encore:true＝這一級起有翻面   // 第 I 波安可（content.encore 開著才有；自己寫的 encore 優先、沒寫照家族）
    if (enc) { if (g && Number.isInteger(g.encN) && g.encN > 0) enc.n = g.encN; out.encore = enc; }
    return out;
  }
  // ---- v6 第 3 段 王牌養成（存檔層，不是一趟；content.assist.grow）----
  //   grow：{ need:[Lv2 要幾點, Lv3 要幾點], max:3, cards:{卡 id:[Lv2 {op?, params, text}, Lv3 {…}]} }；點數＝這張王牌「有發動、這場打贏」幾場（finishFight 回 aceXp 1，畫面記進存檔）
  //   aceLvOf(content, xp) -> 1|2|3（沒開 assist、沒有 grow＝1）· growAt(content, cardId, lv) -> {lv, op?, params?, text?}|null · aceGrowView(content, cardId, xp) -> {lv, xp, next, need, text}（畫面角標、唱片櫃）
  //   newRun 收 o.aceLvs {卡 id: 2|3}（畫面照存檔算好給；只留 >1 的）→ run.aceLvs；playerDef 照這一趟帶的那張查（換王牌也跟著換）
  function growCfg(content) { const S = assistCfg(content); return S && S.grow && typeof S.grow === 'object' ? S.grow : null; }
  function aceLvOf(content, xp) {
    const G = growCfg(content); if (!G || !Array.isArray(G.need)) return 1;
    let lv = 1; for (const k of G.need) { if ((xp | 0) >= (k | 0)) lv++; else break; }
    return Math.min(lv, Number.isInteger(G.max) ? G.max : G.need.length + 1);
  }
  function growAt(content, cardId, lv) {
    const G = growCfg(content); if (!G || !(lv > 1)) return null;
    const L = G.cards && G.cards[cardId]; if (!Array.isArray(L)) return null;
    const k = Math.min(lv, L.length + 1); const x = L[k - 2]; return x ? Object.assign({ lv: k }, clone(x)) : null;
  }
  //   v7 A4（第 4 個參數 V＝run.v7 或 v7Of 的快照；沒給、a4 沒開、這張不在 flip.give＝逐字舊行為）：能力照 v7AbilityOf（Lv1 就有翻面）；
  //     下一級＝翻面加成的數字變了才寫 nextKind 'encN'、nextN＝下一級的數字（'hit' 那幾張＝下一手剋中多扣幾；'again' 那幾張＝再發動之外下一手剋中多扣幾）
  function aceGrowView(content, cardId, xp, V) {
    const G = growCfg(content); if (!G) return null;
    const lv = aceLvOf(content, xp), need = Array.isArray(G.need) ? G.need : [], next = need[lv - 1];
    const g = next != null ? growAt(content, cardId, lv + 1) : null;   // 最高級＝沒有下一級
    const cur = growAt(content, cardId, lv), had = !!(cur && cur.encore);
    const out = { lv, xp: xp | 0, next: next != null ? next : null, left: next != null ? Math.max(0, next - (xp | 0)) : null, nextText: g ? g.text || null : null,
      nextKind: !g ? null : g.encN > 0 ? 'encN' : g.encore && !had ? 'encore' : 'num', nextN: g && g.encN > 0 ? g.encN : null,   // 畫面照 nextKind 寫：學會翻面／翻面加成變 n／新說明
      max: next == null, ability: abilityOf(content, cardId, lv), nextAbility: g ? abilityOf(content, cardId, lv + 1) : null };   // 現在這級、下一級的能力（複本；跟對決裡那份同一個函式算）
    const F = flipOf(content, V, cardId);
    if (F) {
      const numOf = e => !e ? 0 : e.give === 'again' ? e.plus | 0 : e.n | 0;
      out.ability = v7Flip(out.ability, F, lv);
      if (g) {
        out.nextAbility = v7Flip(out.nextAbility, F, lv + 1);
        const e0 = out.ability && out.ability.encore, e1 = out.nextAbility && out.nextAbility.encore;
        if (e1 && !e0) { out.nextKind = 'encore'; out.nextN = null; }
        else if (e1 && numOf(e1) !== numOf(e0)) { out.nextKind = 'encN'; out.nextN = numOf(e1); }
        else if (e1) { out.nextKind = g.op || g.params || g.text ? 'num' : null; out.nextN = null; }
      }
    }
    return out;
  }
  // v7 A4 翻面（dev/v7/SPEC.md §2 A4；content C.v7.flip → run.v7.flip；現成的翻面機制只改設定）：
  //   v7FlipCfg(V, cardId)＝V（run.v7／快照）有 a4、flip.give 列了這張 → 那一節；否則 null（?apex=1 試做的其他卡、沒有快照＝一個字都不動）。
  //   v7Flip(ability, F, lv)：把 abilityOf 那份複本的 encore 換成 v7 的（就地改、回同一份）。lv＝這張王牌幾級（1–3）。
  //     有沒有翻面：這一級本來就有（養成那一格）或 F.lv1 === true（Lv1 就有）；沒有＝encore 拿掉。
  //     when＝F.when（沒給＝caught 看穿他一次）；give＝F.give[卡]：'hit'＝下一手剋中多扣 F.hit＋F.lvHit[lv−1]（enc.n）、
  //       'again'＝再發動一次，另外下一手剋中多扣 F.lvHit[lv−1]（enc.plus；0＝不加這個鍵）；F.readCaught＝「他想抓你上一手（why read）而你剋中」也算看穿（enc.read）
  //   v7AbilityOf(content, cardId, lv, V)＝abilityOf＋v7Flip（畫面的挑王牌面板、唱片資訊用；V 沒給或這張不在表上＝abilityOf）
  function v7FlipCfg(V, cardId) {
    const F = V && V.rules && V.rules.a4 === true && isPlain(V.flip) ? V.flip : null;
    return F && isPlain(F.give) && ENC_GIVE.includes(F.give[cardId]) ? F : null;
  }
  // v10（C.v9.ace.flip）：A 面、B 面，每一張同一條——這一場第一次看穿他（用王牌之前、那一手、之後都算）＝翻到 B 面、可以再用一次，一場最多一次、不留到下一位；
  //   Lv2／Lv3＝用 B 面那一手剋中多扣 lvHit[lv−1]（enc.plus）。enc.any＝這一條（encFire、encoreStep、finish 認它）。沒開 v10＝照 v7FlipCfg
  function flipOf(content, V, cardId) {
    const S = assistCfg(content);
    if (!S || !S.v10) return v7FlipCfg(V, cardId);
    return isPlain(S.flip) && apexEntry(content, cardId) ? { any: true, lv1: true, give: { [cardId]: 'again' }, when: 'caught', lvHit: S.flip.lvHit, readCaught: S.flip.read !== false, noOpen: S.flip.open === false } : null;
  }
  function v7Flip(ab, F, lv) {
    if (!ab || !F) return ab;
    const give = F.give[ab.card], had = encOk(ab.encore);
    if (!had && F.lv1 !== true) { delete ab.encore; return ab; }
    const L = Array.isArray(F.lvHit) ? Math.max(0, F.lvHit[Math.max(0, Math.min(F.lvHit.length, lv | 0 || 1) - 1)] | 0) : 0;
    const e = { when: ENC_WHEN.includes(F.when) ? F.when : 'caught', give };
    if (give === 'hit') e.n = Math.max(1, (F.hit | 0) || 2) + L;
    else if (give === 'again' && L > 0) e.plus = L;
    if (F.readCaught === true && e.when === 'caught') e.read = true;
    if (F.any === true) e.any = true;
    if (F.noOpen === true) e.noOpen = true;                            // v10：王牌掀開的那一手，剋中也不算你看穿的
    ab.encore = e;
    return ab;
  }
  function v7AbilityOf(content, cardId, lv, V) {
    const ab = abilityOf(content, cardId, lv), F = flipOf(content, V, cardId);
    return F && ab && encCfg(content) ? v7Flip(ab, F, lv > 1 ? lv : 1) : ab;
  }
  // 存檔的立功表 save.aceXp {卡 id: 次數}（畫面存、engine 不碰存檔）：
  //   fixAceXp(content, xp) -> 乾淨的複本（只留頂點卡、非負整數；壞的整欄＝{}）· aceLvsOf(content, xp) -> {卡 id: 2|3}（newRun 的 o.aceLvs；只給 ≥2 的）
  //   aceGain(content, xp, cardId, n) -> {xp: 新的表（複本）, id, before, after, lv0, lv, up, ability|null（升級後的能力）}：finishFight 回的 aceXp 加進去（n 0＝不變）；不改傳進來的表
  //   setAceLv(run, content, cardId, lv)：這一趟馬上換等級（立功當下升級；run.aceLvs；Lv1＝拿掉那格）。下一場開打起生效（打到一半的那場照開打時的能力）
  function fixAceXp(content, xp) {
    const out = {}; if (!xp || typeof xp !== 'object' || Array.isArray(xp)) return out;
    for (const k of Object.keys(xp)) { const v = xp[k]; if (tierOfApex(content, k) && Number.isInteger(v) && v > 0) out[k] = Math.min(v, 1e6); }
    return out;
  }
  function aceLvsOf(content, xp) {
    const out = {}; if (!growCfg(content)) return out;
    const X = fixAceXp(content, xp); for (const k of Object.keys(X)) { const lv = aceLvOf(content, X[k]); if (lv > 1) out[k] = lv; }
    return out;
  }
  function aceGain(content, xp, cardId, n) {
    const X = fixAceXp(content, xp), id = typeof cardId === 'string' && tierOfApex(content, cardId) ? cardId : null;
    const before = id ? X[id] | 0 : 0, add = Math.max(0, n | 0), after = before + (id ? add : 0);
    if (id && after > 0) X[id] = after;
    const lv0 = aceLvOf(content, before), lv = aceLvOf(content, after), up = !!id && lv > lv0;
    return { xp: X, id, before, after, lv0, lv, up, ability: up ? abilityOf(content, id, lv) : null };
  }
  function setAceLv(run, content, cardId, lv) {
    if (!run || !growCfg(content) || !tierOfApex(content, cardId)) return false;
    const G = growCfg(content), v = Math.min(Math.max(1, lv | 0), Number.isInteger(G.max) ? G.max : 9), L = Object.assign({}, run.aceLvs || {});
    if (v > 1) L[cardId] = v; else delete L[cardId];
    if (Object.keys(L).length) run.aceLvs = L; else delete run.aceLvs;
    return true;
  }
  const apexOps = (op, params) => op === 'combo' ? ((params && params.ops) || []).map(o => ({ op: o.op, params: o.params || {} })) : [{ op, params: params || {} }];
  const apexHas = (A, op) => !!A && apexOps(A.op, A.params).some(x => x.op === op);
  // 只會回聲望的能力（安全氣囊、身心靈、新的一天、逃生梯）：聲望滿的時候發動＝白白用掉 → 不讓發動（canApex false；view.apex.full 給畫面寫原因）
  // v10：回聲望那一種這時候回多少（還沒扣掉「補到滿」）：固定 n；back＝這一場被扣最多的那一手扣了幾（st.log 的 toP），最少 n、有 cap 就不超過 cap
  const healOf = (st, p) => { const n = (p && p.n) | 0; if (!p || p.back !== true) return n; const w = ((st && st.log) || []).reduce((m, h) => Math.max(m, (h && h.toP) | 0), 0); return Math.max(n, p.cap > 0 ? Math.min(p.cap | 0, w) : w); };
  const apexHealOnly = A => !!A && apexOps(A.op, A.params).every(x => x.op === 'heal');
  const apexFull = st => apexHealOnly(st.p.ability) && st.p.hp >= st.p.max;
  // 一組原語 → outcome 讀的旗標
  function apexModsOf(ops) {
    const M = {};
    for (const o of ops) {
      const q = o.params || {}, n = q.n | 0, mult = q.mult | 0;
      switch (o.op) {
        case 'star': M.star = (M.star | 0) + n; break;
        case 'eStar': M.eStar = (M.eStar | 0) + n; break;
        case 'pThr': M.pThr = n; break;
        case 'theirStar': M.theirStar = true; M.pThr = Infinity; break;          // 你剋他一律剋得動
        case 'mirrorPlus': M.mirrorPlus = (M.mirrorPlus | 0) + n; break;
        case 'loseZero': M.loseZero = true; break;
        case 'tieWin': M.tieWin = (M.tieWin | 0) + n; break;
        case 'counterPlus': M.counterPlus = (M.counterPlus | 0) + n; break;
        case 'counterMult': M.mult = mult; break;
        case 'crit': M.crit = mult; break;
        case 'critLeech': if (mult > 1) M.crit = mult; M.leech = true; break;
        case 'critAdd': M.critAdd = Math.max(M.critAdd | 0, n); break;          // 第 D 波棒二（換一格）：拆穿那手多扣 n
        case 'bounce': M.bounce = true; M.bounceLose = !!q.lose; break;
        case 'shield': M.shield = (M.shield | 0) + n; break;
        case 'halfIn': M.halfIn = true; break;
        case 'guard': M.guard = true; break;
        case 'tieHit': M.tieHit = true; break;
        case 'eOne': M.eOne = true; break;
        default: break;                                                         // heal／reveal：發動當下做完
      }
    }
    return M;
  }
  // 這手哪個王牌效果在作用：{src:'on'|'hold', first, ops, M, on} | null。hyp＝假設這手發動（preview 的 act.apex、策略估值；不寫回）
  function apexNow(st, hyp) {
    if (!st || !st.apexMode) return null;
    const P = st.p, A = P.ability;
    if (!A || !P.ace) return null;
    const on = hyp && A.v10 && !(P.apexOn && P.apexOn.n === st.n) ? { n: st.n, hyp: true } : P.apexOn || (hyp ? { n: st.n, hyp: true } : null);   // v10：A 面播過的那筆還留著，假設 B 面播下去也要算得到
    if (on) {
      if (!(A.timing === 'duel' ? on.n <= st.n : on.n === st.n)) return null;
      const ops = apexOps(A.op, A.params);
      return { src: 'on', first: on.n === st.n, ops, M: apexModsOf(ops), on };
    }
    if (A.timing === 'hold' && A.hold && !P.aceUsed) { const ops = apexOps(A.hold.op, A.hold.params); return { src: 'hold', first: false, ops, M: apexModsOf(ops), on: null }; }
    return null;
  }
  // 結果行那一句與 clash 事件的 apex 欄（b＝同一手不算王牌的結果）
  const CRIT_OPS = ['crit', 'critLeech', 'critAdd'];
  //   facOver＝這手的回聲望被流派（?fac=1）蓋過（取大、不相加）：r.heal 是流派回的，不算這張卡回的（審查 棒二：原本兩邊各寫一次「回 2 聲望」、apexHits 也多算）
  function apexInfo(st, AX, r, b, pPlay, ePlay, caught, ps, es, facOver) {
    const P = st.p, A = P.ability, T = st.apexText || {};
    const op = AX.ops.length === 1 ? AX.ops[0].op : 'combo';
    const dE = r.toE - b.toE, dP = b.toP - r.toP, h = facOver ? 0 : r.heal | 0;
    const stay = AX.ops.length === 1 && !!A.v10 && !!(AX.ops[0].params || {}).stay && AX.src === 'on' && !AX.on.hyp;   // v10：播到你剋中他為止——還沒剋中的那幾手＝還在播（不是沒作用）；剋中那一手＝就是它
    let d, hit;
    if (op === 'heal') { const n = healOf(st, AX.ops[0].params); d = AX.on && AX.on.heal != null ? AX.on.heal : Math.max(0, Math.min(n, P.max - P.hp)); hit = AX.first && d > 0; }
    else if (op === 'reveal' && !A.v10) { d = 0; hit = false; }
    else if (op === 'reveal' || op === 'resay' || op === 'fetch') { d = 0; hit = !!AX.first && !AX.on.hyp; }
    else if (op === 'guard') { d = 0; hit = false; }                             // 擋下來了沒要等全部算完（outcome 最後那一步補）
    else if (op === 'tieHit') { d = dE + dP; hit = !!r.tieHit; }
    else if (op === 'duo') { d = dE + dP; hit = !!pPlay.mate; }
    else if (DEBUFF_OPS.includes(op)) { d = AX.on && Array.isArray(AX.on.cut) ? AX.on.cut.length : 0; hit = !!AX.first && !AX.on.hyp && (op === 'deckCut' ? d > 0 : op === 'seal' ? !!AX.on.seal : true); }   // v6 第 3 段 debuff：發動那手寫一句（拿掉幾張／封哪色），之後不寫；拿不到牌（他只剩這手那張）＝deckCut0
    else if (CRIT_OPS.includes(op)) { d = dE; hit = caught && (d > 0 || h > 0); }          // 拆穿回血 ×1 在滿聲望時抓到：沒多扣、也沒回到＝沒作用
    else if (op === 'counterPlus' || op === 'counterMult' || op === 'tieWin') { d = dE; hit = d > 0; }
    else if (op === 'shield' || op === 'halfIn' || op === 'loseZero') { d = dP; hit = d > 0; }
    else if (op === 'bounce') { d = r.bounced | 0; hit = d > 0; }
    else if (stay && op === 'theirStar') { d = dE + dP; hit = r.kind === 'counter'; }
    else { d = dE + dP; hit = d > 0; }                                           // star eStar mirrorPlus theirStar pThr combo：兩邊加起來
    const info = { id: A.id, op, src: AX.src, first: !!AX.first, hit: !!hit, dE, dP, d, h, caught: !!caught, pStar: ps, eStar: es };
    let tpl = null, full = false;
    const N = T.notes || {};
    if (AX.src === 'hold') tpl = hit ? (T.holdNotes || {})[op] : null;
    else if (stay && !hit) tpl = N.theirStarOn || null;
    else if (op === 'reveal' || op === 'resay' || op === 'fetch') tpl = hit ? N[op] || null : null;   // 看穿：提示框蓋章，不進結果句（v10 才有 N.reveal／N.resay）
    else if (DEBUFF_OPS.includes(op)) tpl = hit ? (op === 'seal' && (AX.ops[0].params.n | 0) > 1 ? N.sealN || N.seal : op === 'deckCut' && AX.on.hit > 0 && N.deckCutHit || N[op]) || null : AX.first && !AX.on.hyp && op === 'deckCut' ? N.deckCut0 || null : null;   // 封多手（養成數字版）＝sealN「接下來 {n} 手」
    else if (hit) tpl = op === 'critLeech' ? (d <= 0 ? N.leech : h > 0 ? N.critLeech : (N.crit || N.critLeech)) : N[op];   // 拆穿回血：沒回到（滿聲望）就不寫「回 0 聲望」
    else if (op === 'critLeech' && caught && facOver) tpl = N.leechFac || null;             // 抓到唬人、也有回，但回的是流派那份（取大）：這張沒另外加
    else if (op === 'critLeech' && caught) { tpl = N.leechFull || null; full = true; }      // 抓到唬人但聲望是滿的（不算「沒碰到條件」）
    else if (AX.first) tpl = CRIT_OPS.includes(op) && !feintOf(st, ePlay.attr) ? (N.noneHonest || N.none) : N.none;   // 他這手沒唬你（照結果句的判準）
    const xv = DEBUFF_OPS.includes(op) && AX.on && AX.on.seal ? ZH[AX.on.seal] : '';   // {x}＝封住那色（經典／冷門／硬蕊）
    const note = tpl ? Object.assign(stay && !hit ? { stay: true } : {}, { apex: A.id, op, src: AX.src, d, h, hit: !!hit, text: String(tpl).replace(/\{d\}/g, d).replace(/\{h\}/g, h).replace(/\{x\}/g, xv).replace(/\{q\}/g, (AX.on && AX.on.hit) | 0).replace(/\{n\}/g, op === 'seal' ? AX.ops[0].params.n | 0 : '{n}').replace(/\{name\}/g, A.name || '') }, full ? { full: true } : {}, AX.on && AX.on.cut ? { cut: AX.on.cut.slice() } : {}, AX.on && AX.on.seal ? { seal: AX.on.seal } : {}) : null;
    return { info, note };
  }
  // v10：他手牌第 k 格這一手被封住了沒（同一手 A 面、B 面連著播＝兩張都不准出：ban＝剛剛封的那格、ban0＝先前那格）
  const banned = (E, k) => (Number.isInteger(E.ban) && E.ban === k) || (Number.isInteger(E.ban0) && E.ban0 === k);
  const SIX_DUP = ['guard', 'tieHit', 'duo', 'eOne', 'crit'];
  // v188 stay 的那幾張：這一手用掉了沒（用掉＝停；沒有＝下一手照樣播著）
  function stayUsed(A, r) { return apexHas(A, 'guard') ? r.guard > 0 : apexHas(A, 'crit') ? !!(r.apex && r.apex.hit) : r.kind === 'counter'; }
  // v188 兩張一起出（duo）：跟台上第 i 張、照 attr 這一種屬性，還能配哪幾張——那張最高的屬性（並列也算）就是 attr。星數高的先，一樣高＝還能出比較多次的先，再一樣取左邊
  function duoMates(st, i, attr) {
    const P = st.p, H = (P.cond && P.cond.h) || {}, me = P.hand[i]; if (!me || star(me, attr) !== star(me, topAttr(me))) return [];
    const q = P.ability ? apexOps(P.ability.op, P.ability.params)[0].params : null, a0 = star(me, attr), S2 = c => duoSum(q, a0, star(c, attr)); if (q && q.cap > 0 && a0 >= q.cap) return [];      // 自己就到上限＝不用多賠一張的片況
    return P.hand.map((c, j) => ({ c, j })).filter(x => x.c && x.j !== i && !restOf(st, x.j) && star(x.c, attr) === star(x.c, topAttr(x.c)))
      .sort((x, y) => S2(y.c) - S2(x.c) || (H[y.c.id] | 0) - (H[x.c.id] | 0) || star(x.c, attr) - star(y.c, attr) || x.j - y.j).map(x => x.j);
  }
  const duoOn = (st, act) => !!(st.apexMode && st.p.ability && apexHas(st.p.ability, 'duo') && ((st.p.apexOn && st.p.apexOn.n === st.n) || (act && act.apex)));
  // 這一步會配哪一張（act.j＝玩家自己換的那張；不合的＝照預設第一張）。沒有得配＝−1（照樣一張單獨出）
  function duoMate(st, act) { if (!duoOn(st, act) || act.ace) return -1; const L = duoMates(st, act.i, act.attr); return !L.length ? -1 : L.includes(act.j) ? act.j : L[0]; }
  // v188 自己挑一張上台（fetch）：換下去的是台上現在最沒用的那張——對他說要出的那張最不利的先（被剋＜平手＜難剋＜剋他），再來星數低的，再取左邊
  function fetchOut(st) {
    let b = -1, bv = null;
    st.p.hand.forEach((c, i) => { if (!c || restOf(st, i)) return; const t = v9Tag(st, { i, attr: topAttr(c) }), v = [V9_RANK[t] || 0, star(c, topAttr(c)), power(c)]; if (!bv || v[0] < bv[0] || (v[0] === bv[0] && (v[1] < bv[1] || (v[1] === bv[1] && v[2] < bv[2])))) { b = i; bv = v; } });
    return b;
  }
  // 沒說要哪張（策略、保險）＝上台之後最有用的那張
  function fetchBest(st, out) {
    let b = null, bv = null; const S = clone(st);
    S.p.draw.forEach(c => { S.p.hand[out] = c; const t = v9Tag(S, { i: out, attr: topAttr(c) }), v = [V9_RANK[t] || 0, star(c, topAttr(c)), power(c)]; if (!bv || v[0] > bv[0] || (v[0] === bv[0] && (v[1] > bv[1] || (v[1] === bv[1] && v[2] > bv[2])))) { b = c.id; bv = v; } });
    return b;
  }
  function fetchDo(st, id) {
    const P = st.p, i = fetchOut(st); let k = P.draw.findIndex(c => c.id === id); if (k < 0) { const b = fetchBest(st, i); k = P.draw.findIndex(c => c.id === b); }
    if (i < 0 || k < 0) return null;
    const out = P.hand[i], c = P.draw.splice(k, 1)[0];
    P.draw.push(t17Off(out)); P.hand[i] = c; t17Sync(st);
    return { i, out: out.id, in: P.hand[i].id };
  }
  function canApex(st) { return !!(st && st.apexMode && st.p && st.p.ace && st.p.ability && !st.p.aceUsed && st.plan && !st.over) && !apexFull(st) && !(st.p.ability.v10 && apexWhy(st)); }
  // v10：現在按不下去的原因（畫面寫在鈕上）：null＝按得下去｜'over'（打完、還沒開手）｜'used'（A 面用過，等看穿）｜'done'（兩面都用過；沒有翻面＝用過）｜'full'（聲望是滿的）｜
  //   'dup'（這一手已經有這個效果）｜'none'（他剩沒幾張了，沒有能拿的／能封的）｜'mute'（他這一手沒說要出哪張＝沒有能封的；只有切磋那種沒有封套的牌桌會）
  function apexWhy(st) {
    if (!st || !st.apexMode || !st.p.ace || !st.p.ability) return 'over';
    const P = st.p, A = P.ability, Q = P.enc, has = op => apexHas(A, op);
    if (P.aceUsed) return Q && Q.any && Q.state === 'wait' ? 'used' : 'done';
    if (st.over || !st.plan) return 'over';
    if (apexFull(st)) return 'full';
    if (P.apexOn && P.apexOn.n === st.n && (has('theirStar') || has('reveal') || SIX_DUP.some(has))) return 'dup';
    if (has('fetch') && !(st.deck && P.draw.length && P.hand.some(Boolean))) return 'bag';
    if (has('duo') && !(st.deck && P.hand.some((c, i) => c && duoMates(st, i, topAttr(c)).length))) return 'pair';
    if (has('deckCut') && A.v10 && !handCutPick(st, 1).length) return 'none';
    if (has('resay')) { if (st.e.hand.filter((c, k) => c && !banned(st.e, k)).length < 2) return 'none'; if (sayIdx(st) < 0) return 'mute'; }
    return null;
  }
  // apexLook(st) -> {op, …} | null：「現在用：…」那一行要的數（v10 王牌；不改狀態、不取亂數、不透露他手上哪張大）。畫面自己組字（C.v9.ace.ui.look）。
  //   heal {from, to}；theirStar {n：台上那幾張裡，現在寫的不是「剋他」、播了就翻成「剋他」的有幾張（含要換一個屬性才剋得到的：播了以後那一格就換成那個屬性，見 view().words）, up：本來就寫剋他、播了扣更多的有幾張, may＋attr：那兩個都是 0，但他改出『也可能』那張（attr）的話多幾張剋得動,
  //   any：說不準（他沒說要出哪張、切磋沒有封套）, can：一張都不會變，可是本來就剋得到}；resay {attr：他說的那一色, to：[他會換成哪幾種]（說不準＝空的）}；reveal {two：他掛了兩張, any：一張都沒掛（沒開口、切磋）}；deckCut {from, to：他手上幾張 → 剩幾張}。
  //   按不下去（apexWhy）時照樣算（說明用），對決打完＝null
  function apexLook(st) {
    const A = st && st.apexMode && st.p.ability; if (!A || !A.v10 || st.over || !st.plan) return null;
    const x = apexOps(A.op, A.params)[0]; if (!x) return null;
    const E = st.e, P = st.p, n = x.params && x.params.n | 0, h = st.plan.hint;
    if (x.op === 'heal') return { op: 'heal', from: P.hp, to: Math.min(P.max, P.hp + healOf(st, x.params)) };
    if (x.op === 'deckCut') { const q = cutHit(st, x.params); return Object.assign({ op: 'deckCut', from: E.hand.length, to: E.hand.length - handCutPick(st, n).length }, q > 0 ? { hit: q } : {}); }
    if (x.op === 'resay') {                                           // to＝他會換成哪幾種（跟 replan 同一個池子；有蓋著的那張、只剩同一種＝空的，畫面就不寫）
      const i = sayIdx(st), at = c => isAce(c) ? aceAxis(c) : backOf(c), L = E.hand.map((c, k) => ({ c, k })).filter(y => y.c && !banned(E, y.k) && y.k !== i);
      const P0 = i >= 0 && v9Raise(st) && !(Number.isInteger(E.hid) && E.hid !== i) ? resayPool(E, L, at, [i]).map(y => at(y.c)) : [], to = ATTRS.filter(a => P0.includes(a));
      return { op: 'resay', attr: h && h.kind === 'one' ? h.attr : null, to: i >= 0 && E.hand[i] && to.includes(at(E.hand[i])) ? [] : to };
    }
    const said = Number.isInteger(st.plan.ri);                       // 他有沒有掛著「他說要出」的那張
    if (x.op === 'reveal') return { op: 'reveal', two: said && Number.isInteger(st.plan.mi), any: !said };
    if (x.op === 'theirStar') {
      if (!said) return { op: 'theirStar', n: 0, up: 0, any: true };
      let gain = 0, up = 0; const PB = v9Pub(st), sr = v9Slot(PB, 'raise'), sm = v9Slot(PB, 'may');      // 跟播下去之後台上那幾格同一個算法（v9Cell＝view().words 的那一份）：現在不是「剋他」、播了會變成「剋他」的幾張（含換一個屬性才剋得到的）
      P.hand.forEach((c, i) => {
        const w0 = c && v9Cell(st, i, sr, sm, false, false); if (!w0) return; const act = { i, attr: w0.attr };
        if (w0.raise === 'win') { const p0 = v9Peek(st, act), p1 = v9Peek(st, Object.assign({ apex: true }, act)); if (p0 && p1 && p1.e && p0.e && p1.e.hit > p0.e.hit) up++; }
        else { const w1 = v9Cell(st, i, sr, sm, true, true); if (w1 && w1.raise === 'win') gain++; }
      });
      const mb = !gain && !up && PB && PB.may != null && PB.list[PB.may] ? PB.list[PB.may].b : null; let mn = 0;   // 他說的那張怎麼樣都剋不到、他改出『也可能』那張就剋得動
      if (mb && !mb.hid) P.hand.forEach((c, i) => { const m0 = c && v9Cell(st, i, sr, sm, false, false), m1 = m0 && v9Cell(st, i, sr, sm, true, true); if (m1 && m0.may !== 'win' && m1.may === 'win') mn++; });   // 照台上那一格寫的算（兩種一樣高的唱片，台上寫的可能是另一種；v143 審查：說「多 1 張剋得動」，播下去台上一張都沒變）
      // can＝播了台上一張都不會變，可是有一張（換個屬性也算）剋得到他說的那張：畫面不能寫「這一手剋不到他」（留在安全那一面的那幾張不算進 n；v143 審查 engine-5：那一句 795 次全是假話）
      const can = !gain && !up && !mn && P.hand.some((c, i) => c && ATTRS.some(a => { const w = v9Wd(st, { i, attr: a, apex: true }, sr, null); return !!w && w.raise === 'win'; }));
      return Object.assign({ op: 'theirStar', n: gain, up }, mn > 0 ? { may: mn, attr: mb.a } : can ? { can: true } : {});
    }
    // v188：tieHit／eOne {n：播了台上多幾張寫「剋」, any：他沒說要出哪張}；duo {n：最高湊到幾星}；fetch {n：背包裡有幾張可以挑}；guard、crit 沒有數
    if (x.op === 'duo') { let n2 = 0; P.hand.forEach((c, i) => { if (!c) return; const a = topAttr(c), j = duoMates(st, i, a)[0]; if (j != null) n2 = Math.max(n2, duoSum(x.params, star(c, a), star(P.hand[j], a))); }); return { op: 'duo', n: n2 }; }
    if (x.op === 'fetch') return { op: 'fetch', n: (P.draw || []).length };
    if (x.op === 'tieHit' || x.op === 'eOne') {
      if (!said) return { op: x.op, n: 0, any: true };
      const PB = v9Pub(st), sr = v9Slot(PB, 'raise'), sm = v9Slot(PB, 'may'); let g = 0;
      P.hand.forEach((c, i) => { const w0 = c && v9Cell(st, i, sr, sm, false, false), w1 = w0 && v9Cell(st, i, sr, sm, false, true); if (w1 && w0.raise !== 'win' && w1.raise === 'win') g++; });
      return { op: x.op, n: g };
    }
    return { op: x.op };
  }
  const duoSum = (q, a, b) => Math.max(a, q && q.cap > 0 ? Math.min(q.cap | 0, a + b) : a + b);
  // 台上一格的詞（view().words 與 apexLook 同一份）：v9Wd＝這張照這個屬性出時的詞；v9Cell＝這一格照哪個屬性寫。zOn＝「剋他一律剋得動」正在播；hyp＝還沒播、先算播了會怎樣（那一步帶 apex）
  const V9_RANK = { win: 4, hard: 3, tie: 2, unk: 2, lose: 1 };
  function v9Wd(st, act, sr, sm) {
    return isLegal(st, act) ? { attr: act.attr, raise: sr ? v9WordOf(st, act, sr) : null, may: sm ? v9WordOf(st, act, sm) : null, tag: sr ? v9TagOf(st, act, sr) : null, tagMay: sm ? v9TagOf(st, act, sm) : null } : null;
  }
  function v9Cell(st, i, sr, sm, zOn, hyp) {
    const c = st.p.hand[i], t = topAttr(c), wd = a => v9Wd(st, hyp ? { i, attr: a, apex: true } : { i, attr: a }, sr, sm), rk = w => (V9_RANK[w.tag] || 0) * 10 + (V9_RANK[w.tagMay] || 0);
    // 並列最高的唱片（例：經典 5・冷門 5）：這一手亮哪一面＝對你最好的那一面（剋他＞難剋＞比星＞被剋；再看對「也可能」那張；還是一樣＝照舊 經典→冷門→硬蕊）。
    //   店主「並列最高才可以挑」：挑哪一面本來就可以，只是以前要一張一張打開才看得到（量過：台上一張『剋他』都沒有的手，第 1 位 19.6% → 9.5%）。換了面＝多 eq:true（不是王牌換的，畫面不畫金框）
    let w = wd(t); if (!w) return w;
    for (const a of ATTRS) { if (a === t || star(c, a) !== star(c, t)) continue; const x = wd(a); if (x && rk(x) > rk(w)) w = Object.assign(x, { eq: true }); }
    // v10：「剋他一律剋得動」正在播（Zodiac）＝最高的屬性剋不到、換一個就剋得到的那幾張，這一格就照那個屬性給（alt＝它原本最高的屬性）：台上看得到王牌改變了什麼，打開時也先選那個屬性
    if (!zOn || w.raise === 'win') return w;
    const a = ATTRS.find(x => x !== t && isLegal(st, { i, attr: x }) && v9WordOf(st, hyp ? { i, attr: x, apex: true } : { i, attr: x }, sr) === 'win'); if (!a) return w;
    const z = wd(a); return !z || z10Keep(w, z) ? w : Object.assign(z, { alt: t });
  }
  // v143：「剋他一律剋得動」正在播、他又掛著「也可能」：那一格原本的屬性兩排都不會被剋，換過去下排卻是『被剋』＝不換，台上照舊寫安全的那一面（要賭，打開之後「或改出」照樣挑得到）。
  //   試玩：聲望 4，台上一張 經典 5「比星／剋他」是唯一不會倒的，播了 Zodiac 整排換成 冷門「剋他／被剋」，照著出就歸零
  function z10Keep(w, z) { const bad = t => t == null || t === 'lose' || t === 'unk'; return !!(w && z && z.tagMay === 'lose' && !bad(w.tag) && !bad(w.tagMay)); }
  // v10：他這一手「說要出的那張」在他手牌第幾格（舉的那張；沒有舉牌的牌桌〔切磋、舊規則〕＝他說的那一種裡星最高的那張）；沒說＝−1
  function sayIdx(st) {
    const pl = st.plan; if (!pl) return -1;
    if (Number.isInteger(pl.ri)) return pl.ri;
    const h = pl.hint || {}; if ((h.kind || 'one') !== 'one' || !ATTRS.includes(h.attr)) return -1;
    return pl.attr === h.attr ? pl.idx : bestIdx(st.e.hand, h.attr, true);
  }
  // 發動（一場一次、出唱片前、不佔這一手）：回聲望、看穿在這裡做完；不取 st.rng、不推進手數、不動他的牌
  //   pick（v188 自己挑一張上台）：背包裡那張的 id；其他能力不看
  function activateApex(st, pick) {
    if (!canApex(st)) return [];
    const P = st.p, A = P.ability;
    const was = A.v10 && P.apexOn && P.apexOn.n === st.n ? P.apexOn : null;   // v10：同一手 A 面、B 面連著用＝效果疊起來（回幾、拿走哪幾張）
    P.aceUsed = true; P.apexOn = { n: st.n };
    const ev = { t: 'apex', n: st.n, card: P.ace, id: A.id, name: A.name, op: A.op, timing: A.timing };
    if (P.enc && P.enc.any) ev.side = P.enc.state === 'hit' ? 'B' : 'A';
    for (const o of apexOps(A.op, A.params)) {
      if (o.op === 'heal') { const h = Math.max(0, Math.min(P.max - P.hp, healOf(st, o.params))); P.hp += h; P.apexOn.heal = h + (was ? was.heal | 0 : 0); ev.heal = h; }
      if (o.params && o.params.stay) P.apexOn.stay = true;
      if (o.op === 'fetch') { const x = fetchDo(st, pick); if (x) { P.apexOn.fetch = x; ev.fetch = x; t17Sync(st); } }
      if (o.op === 'reveal') { const v = feintOf(st, st.plan.attr) ? 'bluff' : 'honest'; P.apexOn.reveal = v; ev.reveal = v; }   // 11-17：章＝結果句的唬（feintOf），不看藏起來的計畫色
      if (o.op === 'reveal' && o.params.open) { const c = st.e.hand[st.plan.idx]; P.apexOn.open = true; ev.open = c ? { id: c.id, attr: st.plan.attr, star: eStarOf(c, st.plan.attr), ace: isAce(c) } : null; }   // v10：把那張翻開
      if (o.op === 'resay') { const i = sayIdx(st), c = st.e.hand[i]; ev.ban = c ? { a: backOf(c), ace: isAce(c) } : null; if (Number.isInteger(st.e.ban)) st.e.ban0 = st.e.ban; st.e.ban = i; replan(st, o.params.honest === true); ev.hint = clone(hintView(st.plan.hint)); }   // v10：封住他說要出的那張（這一手），重說一次
      if (o.op === 'deckCut' && A.v10) { const X = handCutDo(st, o.params.n | 0); P.apexOn.cut = (was && was.cut ? was.cut : []).concat(X.cut); ev.cut = X.cut; if (X.resay) { ev.resay = true; ev.hint = clone(hintView(st.plan.hint)); }   // v10：從他手上拿
        const q = cutHit(st, o.params); if (q > 0) { st.e.hp -= q; ev.hit = q; ev.eHp = st.e.hp; } if (q > 0 || was && was.hit) P.apexOn.hit = q + (was ? was.hit | 0 : 0); continue; }
      // v6 第 3 段 debuff（不取 st.rng）：抽牌當下做完；封色／明指／少一張可挑從下一手起（beginHand 讀 e.seal／e.plain／e.handCap）
      if (o.op === 'deckCut') { const cut = deckCutDo(st, o.params.n | 0, !!o.params.ace, !!o.params.hand); P.apexOn.cut = cut; ev.cut = cut; }
      if (o.op === 'seal') { const x = sealPick(st); if (x) { st.e.seal = x; st.e.sealFrom = st.n + 1; if (o.params.n > 0) st.e.sealTo = st.n + (o.params.n | 0); P.apexOn.seal = x; ev.seal = x; } }
      if (o.op === 'plainHint') { st.e.plain = st.n + 1; ev.plain = true; }
      if (o.op === 'eHandCap') { st.e.handCap = Math.max(1, o.params.n | 0); st.e.capFrom = st.n + 1; ev.handCap = st.e.handCap; }
    }
    ev.pHp = P.hp;
    st.stats.apexAt = st.n;
    if (P.enc) encFire(st, 'apex');                    // 第 I 波安可：第一次發動＝開始等條件（下一手起）；留下來的＝這手打完能力回來；安可那次＝用掉
    return [ev];
  }

  // v7 蓋一張：他手牌第 k 格被拿走（出掉、被抽牌拿掉）之後，蓋著的那格（e.hid）與這手翻開的那格（e.rev）跟著挪。沒有這兩欄＝什麼都不做
  function v7HidCut(E, k) {
    for (const f of ['hid', 'rev', 'hup', 'ban', 'ban0']) { if (!Number.isInteger(E[f])) continue; if (E[f] === k) delete E[f]; else if (E[f] > k) E[f]--; }
  }
  // v9：這一手的計畫裡，舉的那張（plan.ri）與掛也可能的那張（plan.mi）也跟著挪（被拿掉的就是它＝沒有了；真的要出的那張 plan.idx 不會被拿掉）
  function v9Cut(plan, k) {
    if (!plan) return;
    for (const f of ['ri', 'mi']) { if (!Number.isInteger(plan[f])) continue; if (plan[f] === k) delete plan[f]; else if (plan[f] > k) plan[f]--; }
  }
  // v6 第 3 段 抽牌（deckCut）：他還沒出的牌＝牌堆＋暗手（扣掉這手要出的那張 plan.idx），拿掉最大星（peak；他的王牌 ace＝true 才算，照 7 星）最高的 n 張；
  //   並列：牌堆先（暗手後）、總星高的先、再照 id。暗手被拿掉的格子在 plan.idx 前面＝plan.idx 往前挪。回拿掉的 id（e.cut 累計，view.eCutIds）
  function deckCutDo(st, n, withAce, handFirst) {
    const E = st.e, keep = st.plan ? st.plan.idx : -1, cand = [];
    E.pile.forEach((c, k) => { if (c && (withAce || !isAce(c))) cand.push({ c, where: 'pile', k }); });
    E.hand.forEach((c, k) => { if (c && k !== keep && (withAce || !isAce(c))) cand.push({ c, where: 'hand', k }); });
    const pkOf = c => isAce(c) ? CFG.aceStar : peak(c);
    const wk = w => handFirst ? (w === 'hand' ? 0 : 1) : 0;
    cand.sort((x, y) => wk(x.where) - wk(y.where) || pkOf(y.c) - pkOf(x.c) || (x.where === y.where ? 0 : x.where === 'pile' ? -1 : 1) || power(y.c) - power(x.c) || (x.c.id < y.c.id ? -1 : x.c.id > y.c.id ? 1 : 0));
    const pick = cand.slice(0, Math.max(0, n)), out = pick.map(x => x.c.id);
    const hk = pick.filter(x => x.where === 'hand').map(x => x.k).sort((a, b) => b - a);
    for (const k of hk) { E.hand.splice(k, 1); if (st.plan && k < st.plan.idx) st.plan.idx--; v7HidCut(E, k); v9Cut(st.plan, k); }
    E.pile = E.pile.filter(c => !pick.some(x => x.where === 'pile' && x.c === c));
    E.cut = (E.cut || []).concat(out);
    return out;
  }
  // v10（content.v9.ace；dev/v10/SPEC.md）：從他手上那三張拿走最大的 n 張（最少留一張給他出）。大＝封套那一種的星數（王牌 7 星）；同星看總星、再照手牌位置。
  //   拿到的可以是他這一手正要出的、說要出的、掛著也可能的那張：那幾張少了任何一張，他就換一張重說（replan；畫面跟著換封套上的字與那句話），不會從「剩下誰」看出真假。
  //   回 {cut:[id], resay}；e.cut 累計（view.eCutIds；整場不回來）
  //   handCutPick：拿得走的那幾格。手上最少留一張；他出掉的會再輪回來的場（st.noCap）整疊再多留一點——手上＋背包最少剩三張普通唱片（不然兩次拿走四張、再加一件配件，他每一手都出同一張）
  function handCutPick(st, n) {
    const E = st.e, L = E.hand.map((c, k) => ({ c, k })).filter(x => x.c), pkOf = c => eStarOf(c, isAce(c) ? aceAxis(c) : backOf(c));
    L.sort((x, y) => pkOf(y.c) - pkOf(x.c) || power(y.c) - power(x.c) || x.k - y.k);
    let room = st.noCap ? E.hand.concat(E.pile || []).filter(c => c && !isAce(c)).length - 3 : Infinity;
    const out = []; for (const x of L) { if (out.length >= Math.min(n, L.length - 1)) break; if (!isAce(x.c) && room-- <= 0) continue; out.push(x); }
    return out;
  }
  // 拿走的當下再扣他幾點聲望（params.hit）：最少留 1——打贏只發生在出唱片那一下
  function cutHit(st, params) { const n = params && params.hit | 0; return n > 0 ? Math.max(0, Math.min(n, st.e.hp - 1)) : 0; }
  function handCutDo(st, n) {
    const E = st.e, pick = handCutPick(st, n), pl = st.plan, hot = pl ? [pl.idx, pl.ri, pl.mi] : [];
    const resay = pick.some(x => hot.includes(x.k)), cut = pick.map(x => x.c.id);
    for (const k of pick.map(x => x.k).sort((a, b) => b - a)) { E.hand.splice(k, 1); if (pl && k < pl.idx) pl.idx--; v7HidCut(E, k); v9Cut(pl, k); }
    E.cut = (E.cut || []).concat(cut);
    if (resay || (E.hand.length === 1 && pl && !Number.isInteger(pl.ri))) replan(st);   // 他本來沒開口、拿到只剩一張（v143 審查 duel-4）：那張就是他要出的，照「他說要出這張」掛出來，台上的詞才出得來
    return { cut, resay };
  }
  // v10：他這一手重說一次（說要出的那張被封住了、或手上的被拿走了）。被封住的那幾格（banned）這一手不能出。不取 st.rng（全部用雜湊；同一手第二次用另一把鑰匙），規則跟開手同一套：
  //   說哪一張：可以出的裡面星最高的（加一點雜湊的起伏）；他唬你的機會照這一手的照實率（qNowOf）：只在另外還有一張別種的普通唱片時才會；真的要出的不是說的那張＝一定掛也可能，照實也可能掛一張假的（may.decoy）
  //   王牌（7 星）照實出、不拿來唬人。提示一律說清楚（明指）
  // 王牌讓他換一張（resay）時，從哪幾張裡挑：手上有別種就一定換成別種（v143；以前三成五換出來還是同一種，剩 3 點聲望播了等於白播）。gone＝再算上這幾格是不准出的（播之前先算給畫面看）
  function resayPool(E, L, at, gone) {
    const T = E.hand.map((c, k) => (c && (banned(E, k) || gone.includes(k)) ? at(c) : null)).filter(Boolean), M = L.filter(x => !gone.includes(x.k) && !T.includes(at(x.c)));
    return M.length ? M : L.filter(x => !gone.includes(x.k));
  }
  function replan(st, honest) {
    const E = st.e, old = st.plan; if (!old || !E.hand.length) return;
    E.resay = E.resay && E.resay.n === st.n ? { n: st.n, k: E.resay.k + 1 } : { n: st.n, k: 1 };
    const hu = tag => hash01('re' + tag + '#' + (E.hkey >>> 0) + '#' + st.n + '#' + E.resay.k);
    const A2 = v7On(st, 'a2') || (st.v9show === true && !st.script), at = c => isAce(c) ? aceAxis(c) : A2 || v9Raise(st) ? backOf(c) : topAttr(c);
    let L = E.hand.map((c, k) => ({ c, k })).filter(x => x.c && !banned(E, x.k)); if (!L.length) L = E.hand.map((c, k) => ({ c, k })).filter(x => x.c);
    if (honest) L = resayPool(E, L, at, []);
    let top = null, ts = -Infinity; for (const x of L) { x.a = at(x.c); const s = eStarOf(x.c, x.a) + 2 * hu('v' + x.k); if (s > ts) { ts = s; top = x; } }
    const plan = top.a, two = L.filter(x => x.k !== top.k && !isAce(x.c) && x.a !== plan).sort((x, y) => eStarOf(y.c, y.a) - eStarOf(x.c, x.a) || x.k - y.k);
    const alt = two.length > 1 ? two[hu('w') < 0.5 ? 0 : 1] : two[0] || null, ace = isAce(top.c);
    const lie = !honest && !ace && !!alt && hu('q') >= qNowOf(st, old.mercy), real = lie ? alt : top;
    const pl = { hint: { attr: plan, line: old.hint.line, kind: 'one', not: null }, attr: real.a, idx: real.k, bluff: lie, why: ace ? 'ace' : lie ? 'bluff' : 'honest', mercy: old.mercy, rel: old.rel, re: E.resay.k };
    if (v9Raise(st)) {
      pl.ri = top.k;
      if (lie) { if (st.v9show || v9On(st, 'duel.may')) pl.mi = alt.k; }
      else if (!honest && !ace && alt && v9On(st, 'duel.may')) { const p = v9StepAt(v9Get(st, 'duel.may.decoy'), E.pos); if (p > 0 && hu('may') < p) pl.mi = alt.k; }
      if (Number.isInteger(E.hid) && E.hid === top.k) { delete E.hid; E.hup = top.k; }
    }
    if (st.hintTable && st.hintTable.own) pl.hint.line = pickLine(st, 'one', plan, hu('line'), tellOf(st, !lie, top.c, hu('tell')));
    else { const T = (st.hintTable && st.hintTable[plan]) || DEFAULT_HINTS[plan]; let k = Math.floor(hu('line') * T.length); if (T.length > 1 && T[k] === old.hint.line) k = (k + 1) % T.length; pl.hint.line = T[k]; }
    st.plan = pl;
  }
  // 封色（seal）：他剩下的牌（牌堆＋暗手）裡三色星數加起來最高那色（並列 c→o→h）；你剋不剋得到不管（公開牌單算得出來＝看得懂）
  function sealPick(st) {
    const E = st.e, left = E.pile.concat(E.hand).filter(Boolean);
    if (!left.length) return null;
    let best = null, bs = -1;
    for (const a of ATTRS) { const t = left.reduce((x, c) => x + star(c, a), 0); if (t > bs) { best = a; bs = t; } }
    return best;
  }

  // ---------- 第 I 波 I-1「安可」（SPEC-I §1、附錄 Y；契約 wave-i/build1/CONTRACT.md；數字與字在 content.encore）----------
  //   每張王牌多一條「條件 → 加成」：讀對了才有、一場一次、條件成立時這場剛好打完就留到下一位（只留一場；說情重打也算下一場）。
  //   開關：content.encore.on（總開關；false＝兩半都關、對決／run 一個欄位都不多）＋startDuel opts.encore（startFight 主線對決才給；序章、直接開打、切磋沒有）。
  //   預設 7 星王牌（mode 'ace'）：丟出去那手起看條件；成立＝王牌回到手上（aceStar 6 星，P.encAce）。頂點卡（mode 'apex'）：發動那手不算，從下一手起；
  //     again＝能力回來（apexOn 先存進 apexHist、清掉；留著型回到「留著」），star／hit＝下一手（outcome 吃 encBonus），heal＝當場回（跟同一手其他回聲望取大）。
  //   P.enc＝{when, give, mode, state:'idle'|'wait'|'carry'|'hit'|'next'|'done', start, from, at, src:null|'carry', lit}（契約 §2）；P.encPrev＝上一手 {n, kind}（連剋用）
  const ENC_WHEN = ['caught', 'combo2', 'sameWin', 'lowhp'];
  const ENC_GIVE = ['again', 'star', 'hit', 'heal'];
  const ENC_NUM = { aceStar: 6, star: 1, hit: 2, heal: 2, lowPct: 30, carry: true };
  function encCfg(content) { const X = content && content.encore; return X && typeof X === 'object' && X.on !== false ? X : null; }
  const encOk = e => !!e && ENC_WHEN.includes(e.when) && ENC_GIVE.includes(e.give);
  // 家族鍵＝'原語:時機'（combo 看第一個原語；留著型＝發動那個原語的 hand）
  function encFamilyKey(A) {
    if (!A) return null;
    const op = A.op === 'combo' ? ((((A.params && A.params.ops) || [])[0]) || {}).op : A.op;
    return op + ':' + (A.timing === 'duel' ? 'duel' : 'hand');
  }
  // 一張頂點卡（C.apexTrial 那一筆或 ability 複本）的安可：自己寫的 encore 優先，沒有照 content.encore.byFamily（異端用 heresy 那欄）。content 沒開＝null
  function encoreOf(content, A, tier) {
    const X = encCfg(content); if (!X || !A) return null;
    if (encOk(A.encore)) return { when: A.encore.when, give: A.encore.give };
    const F = X.byFamily || {}, row = F[encFamilyKey(A)] || F['*:' + (A.timing === 'duel' ? 'duel' : 'hand')];
    if (!row) return null;
    const out = { when: (tier || A.tier) === 'heresy' && row.heresy ? row.heresy : row.when, give: row.give };
    return encOk(out) ? out : null;
  }
  // 預設 7 星王牌的安可（give 一定是 again＝王牌回到手上）；fac＝這一趟開 ?fac=1（異端改 facHeresy）
  function aceEncoreOf(content, tier, fac) {
    const X = encCfg(content), a = X && TIERS.includes(tier) ? (X.aces || {})[tier] : null;
    if (!a || !ENC_WHEN.includes(a.when)) return null;
    return { when: fac && tier === 'heresy' && ENC_WHEN.includes(X.facHeresy) ? X.facHeresy : a.when, give: 'again' };
  }
  function encNumOf(content) {
    const X = encCfg(content) || {}, out = {};
    for (const k of Object.keys(ENC_NUM)) out[k] = typeof ENC_NUM[k] === 'boolean' ? X[k] !== false : (Number.isInteger(X[k]) && X[k] > 0 ? X[k] : ENC_NUM[k]);
    return out;
  }
  const encFill = (t, o) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => o[k] != null ? o[k] : m);
  // 說明句：「安可：看穿他一次，再發動一次。」；o.ace＝7 星王牌那句（「安可：丟出之後看穿他一次，王牌回到手上（6 星）。」）
  //   enc.n（正整數）＝這張自己的加成數字（v6 第 3 段王牌養成 Lv3 encN：abilityOf 的 encore.n、畫面照對決的 encNum 給）；沒給＝照 content（只是說明句，不影響結算）
  const encN = (enc, N) => Number.isInteger(enc && enc.n) && enc.n > 0 ? enc.n : N[enc.give];
  //   v7 A4：enc.plus（正整數；'again' 那幾張 Lv2 起）＝再發動之外，下一手剋中再多扣幾：加成句接成「再發動一次，下一手剋中多扣 {n}」（兩段都是現成的字）
  function encoreLine(content, enc, o) {
    const X = encCfg(content); if (!X || !encOk(enc)) return '';
    const U = X.ui || {}, N = encNumOf(content), ace = !!(o && o.ace), G = U.give || {};
    let give = encFill(ace && enc.give === 'again' ? G.ace : G[enc.give], { n: encN(enc, N), star: N.aceStar });
    if (enc.give === 'again' && enc.plus > 0 && G.hit) give += '，' + encFill(G.hit, { n: enc.plus | 0 });
    return encFill(ace ? U.aceTpl : U.tpl, { when: (U.when || {})[enc.when] || enc.when, give });
  }
  // 王牌格下方的籤：「看穿→再丟」「連剋→再一次」「同色贏→+1 星」
  function encoreTag(content, enc, o) {
    const X = encCfg(content); if (!X || !encOk(enc)) return '';
    const U = X.ui || {}, N = encNumOf(content), G = U.tagGive || {};
    let give = encFill(o && o.ace && enc.give === 'again' ? G.ace : G[enc.give], { n: encN(enc, N), star: N.aceStar });
    if (enc.give === 'again' && enc.plus > 0 && G.hit) give += '＋' + encFill(G.hit, { n: enc.plus | 0 });   // v7 A4：「再一次＋多扣 1」
    return encFill(U.tag || '{when}→{give}', { when: (U.tagWhen || {})[enc.when] || enc.when, give });
  }
  // 7 星王牌這次丟出去是幾星：安可回來的那張＝aceStar（6），其他＝CFG.aceStar（客人那邊 eStarOf 不動）
  const pAceStar = st => st && st.p && st.p.encAce && st.encNum ? st.encNum.aceStar : CFG.aceStar;
  // 這一手吃的加成（下一手型）：{give, n} | null
  function encBonus(st) {
    const Q = st && st.p && st.p.enc;
    if (!Q || Q.state !== 'next' || Q.at !== st.n || st.over) return null;
    return { give: Q.give, n: (st.encNum || ENC_NUM)[Q.give] | 0 };
  }
  function encNote(st, give, n) { const t = ((st.encText || {}).note || {})[give]; return { enc: give, n, text: t ? encFill(t, { n }) : '' }; }
  // v7 A4：'again' 那幾張 Lv2 起「再發動之外，下一手剋中再多扣」的那一份（Q.px＝{at, n}；翻面成立那手寫、at 那手吃、過了就清）。沒有＝0
  function encPlus(st) {
    const Q = st && st.p && st.p.enc, x = Q && Q.px;
    return x && x.at === st.n && !st.over ? Math.max(0, x.n | 0) : 0;
  }
  // 王牌丟出去／頂點卡發動那一刻（resolveTurn act.ace、activateApex）：idle → 開始等（7 星王牌那手就算、頂點卡下一手起）；carry → 這手打完回來；hit → 安可那次用掉
  function encFire(st, how) {
    const Q = st.p.enc; if (!Q) return;
    if (Q.any) {                                                       // v10 A 面、B 面：已經看穿過＝A 面用完馬上翻面（這一手就可以再用）；用 B 面那一手剋中多扣 plus
      if (Q.state === 'idle') { Q.start = Q.from = st.n; if (Q.lit != null) { Q.state = 'hit'; st.p.aceUsed = false; } else Q.state = 'wait'; }
      else if (Q.state === 'hit') { Q.state = 'done'; st.stats.enc.used = 1; st.stats.apexAt2 = st.n; if (Q.plus > 0) Q.px = { at: st.n, n: Q.plus | 0 }; }
      return;
    }
    if (Q.state === 'idle') { Q.state = 'wait'; Q.start = st.n; Q.from = how === 'apex' ? st.n + 1 : st.n; }
    else if (Q.state === 'carry') Q.go = st.n;
    else if (Q.state === 'hit') { Q.state = 'done'; st.stats.enc.used = 1; if (how === 'apex') st.stats.apexAt2 = st.n; }
  }
  // 條件（那一手結算完；用 resolveTurn 的區域 hint，不用 st.plan：1123 起已經是 null）。dbg＝debugOutcome（e2e 用 caught:true|false 造看穿）
  //   v8.1 R5（dev/v8/build/MAIN.md 第二輪；NOTES-E3）：簽名那張剋中（r.tag sign：tagStep 只在剋中、toE>0 時掛）＝不管條件是看穿／連剋兩手／同色比贏／聲望低，
  //     直接算成立一次（回 'sign'＝事件 via 'sign'）。條件本來就成立＝照舊回 true（不記 via）。一場一次照 Q.state（encoreStep 只在 'wait' 時問這裡）。
  //     沒有 st.pTag（v8 關、序章、切磋）＝r.tag 不會有＝逐字舊算法
  function encWhen(st, Q, r, pPlay, ePlay, hint, dbg) {
    const P = st.p, sign = rSign(r);
    switch (Q.when) {
      case 'caught': {                                                 // v7 A4（Q.read）：他想抓你上一手（why 'read'：離開計畫色去剋你照舊那招）而你剋中，也算；回 'read'＝靠這一條成立的（半指／不露時他沒說謊）
        const gap10 = Q.any === true && r.blocked === 'gap' && BEATS[pPlay.attr] === ePlay.attr;   // v10：看對了、但他高你 2 星以上剋不動——結果句照樣寫「你看穿了！」（duel.js clashText 的 saw），翻面就跟著算
        if (!gap10 && !(r.kind === 'counter' && (r.toE > 0 || Q.any === true))) return false;
        if (dbg && typeof dbg.caught === 'boolean') return dbg.caught;
        if (lieOf(hint, ePlay.attr)) return true;
        if (gap10) return false;
        if (sign) return 'sign';                                       // v8 簽名（dev/v8/SPEC.md §2.1）：這張剋中＝算你看穿一次（多一個觸發來源；一場一次照 Q.state 那條）
        return Q.read === true && !!st.last && st.last.n === st.n && st.last.why === 'read' ? 'read' : false;
      }
      case 'combo2': { const pv = P.encPrev; return r.kind === 'counter' && !!pv && pv.kind === 'counter' && pv.n === st.n - 1 && pv.n >= Q.start ? true : sign ? 'sign' : false; }
      case 'sameWin': return pPlay.attr === ePlay.attr && r.kind === 'mirrorWin' ? true : sign ? 'sign' : false;
      case 'lowhp': return P.hp > 0 && P.hp * 100 <= P.max * ((st.encNum || ENC_NUM).lowPct | 0) ? true : sign ? 'sign' : false;
      default: return false;
    }
  }
  // 每一手結算完（aceUsed／補牌之後、finish 判斷之前）：吃掉這手的加成、留下來的那份生效、或看條件成立沒有 → {t:'encore'} 事件；log 那手多 enc
  //   healed＝這手已經回的聲望（發動回聲望＋拆穿回血＋流派；安可的回 2 跟它取大）
  function encoreStep(st, r, pPlay, ePlay, hint, events, dbg, healed) {
    const P = st.p, Q = P.enc; if (!Q) return;
    const n = st.n, S = st.stats.enc, L = st.log[st.log.length - 1];
    let src = null, via = null;
    if (Q.px && Q.px.at <= n) { if (Q.px.at === n && L && r.kind === 'counter' && r.toE > 0) L.encPlus = Q.px.n | 0; delete Q.px; }   // v7 A4：「下一手剋中再多扣」那一份只管那一手
    if (Q.any) {                                                       // v10：這一場第一次看穿就算（還沒用王牌也算、用王牌那一手也算）；src 'pre'＝A 面還沒用，用完會自己翻
      if (Q.lit != null) return;
      const byAce = !!(Q.noOpen && P.apexOn && P.apexOn.open && P.apexOn.n === n);   // 是王牌掀開的，不是你看穿的；簽名籤剋中照樣翻（唱片資訊寫「剋中直接讓王牌翻面」）
      const w = byAce ? (rSign(r) ? 'sign' : false) : encWhen(st, Q, r, pPlay, ePlay, hint, dbg); if (!w) return;
      Q.lit = n; S.lit = 1; if (st.e.hp <= 0 || P.hp <= 0) return;      // 這一手就分出勝負了：沒有「再播一次」，不翻面、不留到下一位（看穿照記）
      const pre = Q.state === 'idle', v = w === 'read' || w === 'sign' ? w : null;
      if (!pre) { Q.state = 'hit'; P.aceUsed = false; }
      const ev = { t: 'encore', n, when: Q.when, give: Q.give, mode: Q.mode, src: pre ? 'pre' : 'hit', any: true, pHp: P.hp };
      if (v) { ev.via = v; Q.via = v; }
      if (L) L.enc = Object.assign({ when: Q.when, give: Q.give, src: ev.src, any: true }, v ? { via: v } : {});
      if (v === 'sign') { flipTag(L); if (st.last && st.last.n === n) flipTag(st.last); for (const e of events) if (e && e.t === 'tag' && tagSign(e.k) && e.hand === n) e.flip = true; }
      events.push(ev); return;
    }
    if (Q.state === 'next' && Q.at === n) { Q.state = 'done'; S.used = 1; if (L) L.encBonus = Q.give; }
    else if (Q.state === 'carry' && Q.go === n) src = 'carry';
    else if (Q.state === 'wait' && Q.from != null && n >= Q.from) { const w = encWhen(st, Q, r, pPlay, ePlay, hint, dbg); if (w) { src = 'hit'; Q.lit = n; S.lit = 1; if (w === 'read' || w === 'sign') via = w; } }
    P.encPrev = { n, kind: r.kind };
    delete Q.go;
    if (!src) return;
    const ev = { t: 'encore', n, when: Q.when, give: Q.give, mode: Q.mode, src };
    if (via) { ev.via = via; Q.via = via; }                           // v7 A4：靠「他想抓你上一手」成立的（結果句寫那一句；沒有這個鍵＝看得出來的唬）
    if (Q.give === 'again') {
      if (Q.mode === 'apex') { if (P.apexOn) P.apexHist.push(clone(P.apexOn)); P.apexOn = null; }
      else P.encAce = true;
      P.aceUsed = false; Q.state = 'hit';
      if (src === 'hit' && Q.plus > 0) { Q.px = { at: n + 1, n: Q.plus | 0 }; ev.plus = Q.plus | 0; }   // v7 A4：再發動之外，下一手剋中再多扣（留下來的那份另外在 startDuel 接）
    } else if (Q.give === 'star' || Q.give === 'hit') { Q.state = 'next'; Q.at = n + 1; }
    else {                                                             // heal：當場回、跟同一手其他回聲望取大（不相加）；這場結束也照回
      const N = st.encNum || ENC_NUM, h = P.hp > 0 ? Math.max(0, Math.min((N.heal | 0) - Math.max(0, healed | 0), P.max - P.hp)) : 0;
      P.hp += h; ev.heal = h; S.heal = h; S.used = 1; Q.state = 'done';
      if (L) { L.pHp = P.hp; if (h > 0) L.heal = (L.heal | 0) + h; }
    }
    ev.pHp = P.hp;
    if (L) L.enc = Object.assign({ when: Q.when, give: Q.give, src }, ev.heal != null ? { heal: ev.heal } : {}, via ? { via } : {});
    // v8.2 S6（dev/v8/build/MAIN.md 第三輪；NOTES-E4）：這手真的因為簽名翻面＝那手的籤記 flip:true（log 那手的 tag、st.last.tag〔＝clash 事件的 tag，同一個物件〕、{t:'tag'} 事件）。
    //   畫面「簽名：王牌翻面」那一行與「看穿」的章只認這個旗標（簽名剋中但沒翻＝沒有 flip）。沒有籤（v8 關）＝走不到
    if (via === 'sign') {
      flipTag(L);
      if (st.last && st.last.n === n) flipTag(st.last);
      for (const e of events) if (e && e.t === 'tag' && tagSign(e.k) && e.hand === n) e.flip = true;
    }
    events.push(ev);
  }

  // ---------- 第 D 波棒二：三流派（?fac=1 試做旗標；scratchpad v5/wave-d SPEC-D §3.2–§3.5、§4.2、§6-3；契約 build2/CONTRACT.md）----------
  //   數字＝content.factions（facCfg；沒有或 on:false＝沒有流派）。run.fac＝{picks:{id:1}, tal:{}, trialNodes:{}}（newRun o.fac；存在 run 裡，續玩不看網址：R-F9）。
  //   旗標關（run 沒有 fac）時這一段一行都不走。序章那場沒有 fac（startFight）。
  const FAC_NOTE_ORDER = ['full', 'borrow', 'underdog', 'crit', 'crit2', 'heal', 'leech', 'insider', 'loseCost', 'spine', 'cCost', 'tieCost', 'thorn'];   // 結果行小字的順序（notes 的鍵；insider／spine＝棒三派樹）
  // 本派選項的 op（content.factions[t].picks[].op）→ facFxOf 疊進被動 fx 的鍵；maxHp 在 choose 當下加（地下串連）
  const FAC_OPS = ['starPlus', 'fullPlus', 'tieFree', 'counteredCut', 'critPrePlus', 'critHealPlus', 'loseFree', 'cCostFree', 'lowHeal', 'maxHp', 'leech', 'thorn', 'critSafe'];
  function facCfg(content) { const F = content && content.factions; return F && typeof F === 'object' && F.on !== false ? F : null; }
  function facPickDef(content, tier, id) { const F = facCfg(content), D = F && F[tier]; return D && Array.isArray(D.picks) ? D.picks.find(p => p && p.id === id) || null : null; }
  // 被動 fx（content.factions[tier].fx 的複本）疊上這一趟拿過的本派選項（src.fac.picks）。starPlus＝{c,o,h} 加星
  function facFxOf(content, src, tier) {
    const F = facCfg(content), D = F && F[tier]; if (!D) return null;
    const fx = Object.assign({}, clone(D.fx || {}));
    fx.starPlus = { c: 0, o: 0, h: 0 };
    const picks = (src && src.fac && src.fac.picks) || {};
    for (const id of Object.keys(picks)) {
      const p = facPickDef(content, tier, id); if (!p || !(picks[id] > 0)) continue;
      const n = p.n | 0;
      switch (p.op) {
        case 'starPlus': if (ATTRS.includes(p.axis)) fx.starPlus[p.axis] += n; break;   // 識貨（經典 +1）／失真（硬蕊 +1）
        case 'fullPlus': fx.fullPlus = (fx.fullPlus | 0) + n; break;                 // 初版：整張那手再 +1
        case 'tieFree': fx.tieFree = 1; break;                                       // 老派：每場第一次同色平手不扣
        case 'counteredCut': fx.counteredCut = Math.max(fx.counteredCut | 0, n); break;   // 見過世面／冷板凳：每場第一次被剋少扣 n（最少 1）
        case 'critPrePlus': fx.critPre = (fx.critPre | 0) + n; break;                // 破音：拆穿再多扣 1
        case 'critHealPlus': fx.critHealPlus = (fx.critHealPlus | 0) + n; break;     // 回音：拆穿再多回 1
        case 'loseFree': fx.loseFree = 1; break;                                     // 臉皮厚：每場第一次比星輸不多扣
        case 'cCostFree': fx.counteredCost = 0; break;                               // 有人記得：被剋不多扣（取消代價）
        case 'lowHeal': fx.lowHeal = (fx.lowHeal | 0) + n; break;                    // 熟客：聲望不到一半時打贏多回 n（finishFight）
        case 'leech': fx.leech = 1; fx.leechMax = p.max | 0; break;                  // 第二招吸血（經典）：整張那手扣到的一半回聲望，一場最多 max
        case 'thorn': fx.thorn = n; fx.thornMax = p.max | 0; break;                  // 第二招反傷（冷門）：被剋他也扣 n，一場最多 max 次
        case 'critSafe': fx.critPre = (fx.critPre | 0) + n; fx.loseCost = 0; fx.critSafe = 1; break;   // 第二招爆擊（異端）：拆穿再多扣 n、比星輸不再多扣
        default: break;                                                              // maxHp：choose 當下加
      }
    }
    // 第 D 波棒三派樹（src.fac.tal；空的＝一個鍵都不多）：深耕 deep／deepCell／deepPer（finishFight）、刺蝟 spine（他的品味少算幾點）、圈內人 tieHeal（outcome）、挑著學 pick2（levelOffer）。
    //   start 節點：'start' 模式 newRun 已經記進 picks（上面那段照算）、'first' 模式在 facOffer 排前面；pleaHp 在 choose retry 讀 run.fac.tal
    const tal = src && src.fac && isPlain(src.fac.tal) ? src.fac.tal : null;
    if (tal) for (const id of Object.keys(tal)) {
      const N = treeNode(content, tier, id), k = nonNeg(tal[id]); if (!treeLive(N) || !k) continue;
      if (N.op === 'deep') {                                     // 深耕：per＝幾手回 1（陣列＝第 1／2／3 級各幾手；數字＝每級一樣；沒寫＝1）；acc＝跨場累積（run.fac.deepAcc）
        fx.deep = Math.min(treeMaxOf(N), k); fx.deepCell = N.cell === 'caught' ? 'caught' : 'honest';
        const per = deepPerOf(N, fx.deep); if (per > 1) fx.deepPer = per;
        if (N.carry) { fx.deepCarry = 1; fx.deepAcc = nonNeg(src.fac.deepAcc); }
      }
      else if (N.op === 'spine') fx.spine = N.n > 0 ? N.n | 0 : 99;   // 刺蝟：他的品味少算 n（沒寫 n＝整個不加）
      else if (N.op === 'tieHeal') fx.tieHeal = Math.max(1, nonNeg(N.n));
      else if (N.op === 'pick2') fx.pick2 = 1;
      else if (N.op === 'fx' && isPlain(N.fx)) for (const key of Object.keys(N.fx)) {   // 棒三審查：派樹自己的小效果（跟本派選項同一套 fx 鍵、數字較小；不佔本派格）
        const v = nonNeg(N.fx[key]); if (!v) continue;
        if (TREE_FX_MAX.includes(key)) fx[key] = Math.max(fx[key] | 0, v); else if (TREE_FX_ADD.includes(key)) fx[key] = (fx[key] | 0) + v;
      }
    }
    return fx;
  }
  // 深耕這場（P＝對決裡的你 st.p）：{carry, k, cell, per, hands（這場記到幾手）, acc（含這場的累積；沒 carry＝hands）, got（打贏會多回幾）, left（打贏後留到下一場的手數）}
  //   carry（content 節點 carry:true）＝跨場累積：每記滿 per 手、打贏那場多回 1；沒 carry＝舊規則：這一場 min(級, ⌊手數÷per⌋)
  function deepNow(P) {
    const fx = (P && P.fx) || {}, N = (P && P.facN) || {}, cell = fx.deepCell === 'caught' ? 'caught' : 'honest';
    const k = fx.deep | 0, per = Math.max(1, fx.deepPer | 0), hands = N[cell] | 0, carry = !!fx.deepCarry;
    if (!carry) return { carry, k, cell, per, hands, acc: hands, got: Math.min(k, Math.floor(hands / per)), left: 0 };
    const acc = nonNeg(fx.deepAcc) + hands, got = Math.floor(acc / per);
    return { carry, k, cell, per, hands, acc, got, left: acc - got * per };
  }
  const deepKeep = (run, n) => { if (!run.fac) return; if (n > 0) run.fac.deepAcc = n | 0; else delete run.fac.deepAcc; };   // 存回 run.fac.deepAcc（0＝不留鍵）
  // 這一級（lv＝要選的那一級）有沒有本派格：每 levelEvery 級一次（Lv5、10、15…）；run 沒有 fac 或 levelEvery 0＝沒有
  function facDue(run, content, lv) {
    const F = facCfg(content); if (!F || !run || !run.fac) return false;
    const every = F.levelEvery | 0; return every > 0 && lv > 1 && lv % every === 0;
  }
  // 本派格：從這一派還沒拿過的裡雜湊挑（hash01(seedKey#runNo#fac<lv>#id) 最小的在前）；回 [{pick:'fac', id}]（levelOffer 只取第 1 個）
  function facOffer(run, content, lv) {
    const F = facCfg(content), D = F && run && run.fac ? F[run.ace] : null; if (!D) return [];
    const got = run.fac.picks || {}, first = treeFirst(run, content), fr = id => { const i = first.indexOf(id); return i < 0 ? 99 : i; };   // 棒三派樹 'first'：樹上點的先出（照節點順序），其他照雜湊
    return (D.picks || []).filter(p => p && p.id && !(got[p.id] > 0))
      .map(p => ({ id: p.id, h: hash01(run.seedKey + '#' + run.runNo + '#fac' + lv + '#' + p.id) })).sort((a, b) => fr(a.id) - fr(b.id) || a.h - b.h)
      .map(x => ({ pick: 'fac', id: x.id }));
  }
  // ?fac=1&apex=1 同開（SPEC-D §6-3「三家換一格」）：run.fac 有、而且 content.factions.apexSwap 有那張的對照＝換掉 op／params／text（timing 改這一格的；留著型照舊留著），
  //   name、fact、card 不動；C.apexTrial 本身不改。沒有 run.fac（只開 ?apex=1）＝abilityOf 逐字照舊。多 swapped＝原本的 {op, params, timing, text}（畫面標「換過」）
  function apexAbilityOf(content, cardId, run) {
    const A = abilityOf(content, cardId);
    if (!A || !run || !run.fac || !facCfg(content)) return A;
    const S = facCfg(content).apexSwap, T = S && S.on !== false ? S[A.tier] : null;
    if (!T) return A;
    const sw = (T.cards && T.cards[A.id]) || (A.op !== 'combo' && T.ops && T.ops[A.op]) || null;
    if (!sw || !sw.op) return A;
    const was = { op: A.op, params: clone(A.params || {}), timing: A.timing, text: A.text };
    const B = Object.assign(A, { op: sw.op, params: clone(sw.params || {}), timing: A.timing === 'hold' ? 'hold' : (sw.timing || A.timing), text: sw.text || A.text, swapped: was });
    if (B.encore) { const e = encOk(sw.encore) ? { when: sw.encore.when, give: sw.encore.give } : encoreOf(content, { op: B.op, params: B.params, timing: B.timing, hold: B.hold }, B.tier); if (e) B.encore = e; else delete B.encore; }   // 第 I 波：換過的照換後的家族（或換一格自己寫的 encore）
    return B;
  }
  // 讀檔整理（畫面 loadSave／續玩前叫；回 true＝有改）：run.fac 形狀、picks 只留這一派有的 id、待選的升級 offer 裡不認得的本派格拿掉
  function fixFac(run, content) {
    if (!run || typeof run !== 'object' || run.fac == null) return false;
    const before = JSON.stringify(run);
    if (typeof run.fac !== 'object' || Array.isArray(run.fac)) { delete run.fac; return true; }
    const f = run.fac, picks = {};
    for (const id of Object.keys(f.picks && typeof f.picks === 'object' ? f.picks : {})) if (f.picks[id] > 0 && facPickDef(content, run.ace, id)) picks[id] = 1;
    run.fac = Object.assign({}, f, { picks, tal: facTalOf(content, run.ace, f.tal), trialNodes: f.trialNodes && typeof f.trialNodes === 'object' && !Array.isArray(f.trialNodes) ? f.trialNodes : {} });   // 棒三：tal 只留這派活的節點（facTalOf）
    if ('deepAcc' in f) { if (Number.isInteger(f.deepAcc) && f.deepAcc > 0) run.fac.deepAcc = f.deepAcc; else delete run.fac.deepAcc; }   // 棒三審查：深耕跨場累積的手數（非負整數；0／壞值＝拿掉）
    const p = run.pending;
    if (p && p.type === 'level' && Array.isArray(p.offer)) p.offer = p.offer.filter(x => !(x && x.pick === 'fac') || (facPickDef(content, run.ace, x.id) && !(picks[x.id] > 0)));
    return JSON.stringify(run) !== before;
  }

  // ---------- 第 D 波棒三：派樹（?fac=1；scratchpad v5/wave-d SPEC-D §3.6–§3.7；契約 build3/CONTRACT.md）----------
  //   節點＝content.factions[派].tree：id＝路線＋層（a 本派／b 抵代價／c 收藏 × 1–3）；op：
  //     start（那項本派選項 pick：treeStart 'first'＝本派格先出它、'start'＝開局就有；棒三審查後 content 沒有用）｜
  //     pick2（挑著學：本派格出兩個挑一，次數不變；nth＝只有這一趟第 nth 次本派格、once＝第 1 次、都沒寫＝每次）｜
  //     deep（深耕：cell〔honest 信對／caught 拆穿〕的手；carry＝跨場累積 run.fac.deepAcc，每記滿 per 手打贏那場多回 1（per 可逐級陣列）；
  //       沒 carry＝舊規則：這一場 min(級, ⌊手數÷per⌋)；max＝封頂級數）｜pleaHp（說情重打那場開打聲望 +n；再說情不疊：run.pleaUp）｜
  //     spine（刺蝟：每場第一次比星輸，他的品味少算 n；沒寫 n＝整個不加）｜tieHeal（同色平手回 n，每場一次）｜
  //     fx（棒三審查：派樹自己的小效果，鍵＝TREE_FX_MAX／TREE_FX_ADD）；soon（'later'｜'apex'｜'market'）＝之後開放（畫鎖、不能點、進局不算）。
  //   價（content.factions.treeCost）：第 1／2／3 層 layer[0..2] 點，第 3 層另要熟練 Lv5（careerCfg.prof.auto tier3）；深耕第 2 級起每級 more 點。
  //     第 2 層要先點同路線第 1 層、第 3 層要先點第 2 層。派點＝熟練等級 − (pointFrom − 1)（Lv2 起每級 1 點）。兩趟之間免費重配。
  //   存檔 save.career.tree[派]＝{節點 id: 級}（careerFix 驗）；進局 newRun({fac:true, facTal: treeArgs(content, career, ace)}) → run.fac.tal（facTalOf 驗）
  const TREE_OPS = ['start', 'pick2', 'deep', 'pleaHp', 'spine', 'tieHeal', 'fx'];
  // op 'fx' 認得的鍵（棒三審查）：取大的（每場第一次被剋少扣 n）／相加的（扣整張再 +n、拆穿多扣 +n、拆穿多回 +n、聲望不到一半打贏多回 n、每場第一次同色平手／比星輸不扣）
  const TREE_FX_MAX = ['counteredCut', 'tieFree', 'loseFree'], TREE_FX_ADD = ['fullPlus', 'critPre', 'critHealPlus', 'lowHeal', 'lowHealQ'];
  const treeLayer = id => +String(id).slice(1) | 0, treePathOf = id => String(id).charAt(0);
  function treeNodes(content, ace) { const F = facCfg(content), D = F && F[ace]; return D && Array.isArray(D.tree) ? D.tree.filter(x => isPlain(x) && typeof x.id === 'string' && /^[abc][123]$/.test(x.id)) : []; }
  function treeNode(content, ace, id) { return treeNodes(content, ace).find(x => x.id === id) || null; }
  const treeLive = N => !!N && !N.soon && TREE_OPS.includes(N.op);
  const treeMaxOf = N => N && N.op === 'deep' ? Math.max(1, N.max | 0) : 1;
  // 深耕第 k 級：幾手回 1（N.per 陣列＝逐級；數字＝每級一樣；沒寫＝1）
  const deepPerOf = (N, k) => { const P = N && N.per; const v = Array.isArray(P) ? P[Math.max(0, Math.min(P.length, k | 0) - 1)] : P; return Math.max(1, v | 0); };
  function treeCostCfg(content) { const F = facCfg(content) || {}, T = isPlain(F.treeCost) ? F.treeCost : {}; return { layer: Array.isArray(T.layer) ? T.layer : [1, 2, 2], more: T.more != null ? nonNeg(T.more) : 1 }; }
  // 第 k 級要幾點（沒有這個節點、之後開放、超過上限＝Infinity）
  function treeCost(content, ace, id, k) {
    const N = treeNode(content, ace, id); k = Math.max(1, k | 0);
    if (!treeLive(N) || k > treeMaxOf(N)) return Infinity;
    const T = treeCostCfg(content);
    return k === 1 ? nonNeg(T.layer[treeLayer(id) - 1]) : T.more;
  }
  function treeLv3(content) { const A = (careerCfg(content).prof.auto || []).find(x => x && x.key === 'tier3'); return A && A.lv > 0 ? A.lv | 0 : 5; }
  // 這一派的派點：{level（熟練等級）, total, spent, left}
  function treePoints(content, career, ace) {
    const c = career || {}, P = careerCfg(content).prof, lv = profLevel(content, (c.prof || {})[ace]).level, tr = ((c.tree || {})[ace]) || {};
    let spent = 0;
    for (const id of Object.keys(tr)) { const n = nonNeg(tr[id]); for (let k = 1; k <= n; k++) { const x = treeCost(content, ace, id, k); if (isFinite(x)) spent += x; } }
    const total = Math.max(0, lv - Math.max(1, P.pointFrom | 0) + 1);
    return { level: lv, total, spent, left: total - spent };
  }
  // 能不能點下一級：null＝可以；'locked'（沒有／之後開放）｜'max'｜'need'（同路線上一層還沒點）｜'prof'（第 3 層要熟練 Lv5）｜'points'
  function treeWhy(content, career, ace, id) {
    const N = treeNode(content, ace, id); if (!treeLive(N)) return 'locked';
    const tr = ((career && career.tree) || {})[ace] || {}, k = nonNeg(tr[id]), L = treeLayer(id);
    if (k >= treeMaxOf(N)) return 'max';
    if (L > 1 && !(nonNeg(tr[treePathOf(id) + (L - 1)]) > 0)) return 'need';
    const P = treePoints(content, career, ace);
    if (L >= 3 && P.level < treeLv3(content)) return 'prof';
    if (P.left < treeCost(content, ace, id, k + 1)) return 'points';
    return null;
  }
  const treeCopy = (career, ace) => { const c = careerCopy(career), t = {}; for (const x of TIERS) t[x] = Object.assign({}, ((career && career.tree) || {})[x] || {}); c.tree = t; return c; };
  function treeBuy(content, career, ace, id) {
    if (!TIERS.includes(ace)) return { ok: false, error: 'locked' };
    const why = treeWhy(content, career, ace, id); if (why) return { ok: false, error: why };
    const c = treeCopy(career, ace); c.tree[ace][id] = nonNeg(c.tree[ace][id]) + 1;
    return { ok: true, career: c };
  }
  // 退一級：同路線下一層還點著＝'dep'（先退下一層）；沒點過＝'none'
  function treeSell(content, career, ace, id) {
    const tr = ((career && career.tree) || {})[ace] || {}, k = nonNeg(tr[id]);
    if (!TIERS.includes(ace) || !k) return { ok: false, error: 'none' };
    if (k === 1 && nonNeg(tr[treePathOf(id) + (treeLayer(id) + 1)]) > 0) return { ok: false, error: 'dep' };
    const c = treeCopy(career, ace); if (k > 1) c.tree[ace][id] = k - 1; else delete c.tree[ace][id];
    return { ok: true, career: c };
  }
  function treeRespec(content, career, ace) { const c = treeCopy(career, ace); if (TIERS.includes(ace)) c.tree[ace] = {}; return { ok: true, career: c }; }
  // 一派的樹整理（careerFix、treeArgs）：只留活的節點、級數截到上限、上一層沒點的拿掉（第 3 層熟練不到 Lv5 也拿掉）；點數超過＝這派全部退回
  function treeFixOne(content, ace, tree, profXp) {
    const tr = isPlain(tree) ? tree : {}, out = {};
    for (const N of treeNodes(content, ace)) {                    // 節點照 a1…c3 的順序：同路線上一層一定先看過
      if (!treeLive(N)) continue;
      const k = Math.min(treeMaxOf(N), nonNeg(tr[N.id])), L = treeLayer(N.id); if (!k) continue;
      if (L > 1 && !(out[treePathOf(N.id) + (L - 1)] > 0)) continue;
      if (L >= 3 && profLevel(content, profXp).level < treeLv3(content)) continue;
      out[N.id] = k;
    }
    const prof = {}; prof[ace] = nonNeg(profXp);
    const t = {}; t[ace] = out;
    return treePoints(content, { prof, tree: t }, ace).left < 0 ? {} : out;
  }
  // newRun 的 facTal（畫面 createRun：?fac=1 才給）：關樂歷（career.off）＝{}（等於新帳號）；其他＝treeFixOne 過的 {節點: 級}
  function treeArgs(content, career, ace) {
    const c = career || {}; if (c.off || !TIERS.includes(ace) || !facCfg(content)) return {};
    return treeFixOne(content, ace, (c.tree || {})[ace], (c.prof || {})[ace]);
  }
  // 樂歷頁派樹分頁用：[{id, path, layer, name, text, op, pick?, cell?, n?, max, k（已點幾級）, cost（下一級幾點；滿了 null）, why（treeWhy；滿了 'max'）, soon?}]
  function treeList(content, career, ace) {
    const tr = ((career && career.tree) || {})[ace] || {};
    return treeNodes(content, ace).map(N => {
      const k = nonNeg(tr[N.id]), live = treeLive(N), max = treeMaxOf(N);
      const x = { id: N.id, path: treePathOf(N.id), layer: treeLayer(N.id), name: N.name || '', text: N.text || '', op: N.op || null, max, k: live ? Math.min(k, max) : 0,
        cost: live && k < max ? treeCost(content, ace, N.id, k + 1) : null, why: live ? treeWhy(content, career, ace, N.id) : 'locked' };
      if (N.pick) x.pick = N.pick; if (N.cell) x.cell = N.cell; if (N.n != null) x.n = N.n | 0; if (N.soon) x.soon = String(N.soon);
      return x;
    });
  }
  // newRun／switchAce 收的 facTal：只留這派活的節點、級數截到上限（不驗前置與點數：sim --factal 可以直接給；畫面一律走 treeArgs）
  function facTalOf(content, ace, tal) {
    const out = {}; if (!isPlain(tal)) return out;
    for (const N of treeNodes(content, ace)) { if (!treeLive(N)) continue; const k = Math.min(treeMaxOf(N), nonNeg(tal[N.id])); if (k) out[N.id] = k; }
    return out;
  }
  // 派樹 start 節點的意思（content.factions.treeStart；棒三裁定 'first'，build3/SIM.md）：'first'＝本派格先出這項（照節點順序排在雜湊前面；照樣佔那一級、不白送）；
  //   'start'＝規格原意「開局就有」（白送：一項≈一級屬性，全樹 F6 +90–124% → 不採，留著當對照；沒寫＝'start'）
  const treeMode = content => { const m = (facCfg(content) || {}).treeStart; return m === 'first' ? m : 'start'; };
  // 派樹 'first'：本派格先出的那幾項（start 節點的 pick，照節點順序）
  const treeFirst = (run, content) => { if (treeMode(content) !== 'first') return []; const tal = (run.fac && run.fac.tal) || {}, out = [];
    for (const N of treeNodes(content, run.ace)) if (treeLive(N) && N.op === 'start' && tal[N.id] > 0 && N.pick && !out.includes(N.pick)) out.push(N.pick); return out; };
  // 'start' 模式的 start 節點：開局就有那項本派選項（sign +1：記進 run.fac.picks；地下串連 maxHp 照加）；sign −1（換派前）：把地下串連加的聲望上限拿回來。'first' 模式什麼都不做
  function facStart(run, content, sign) {
    const tal = (run.fac && run.fac.tal) || {};
    if (treeMode(content) === 'first') return;
    for (const id of Object.keys(tal)) {
      const N = treeNode(content, run.ace, id); if (!treeLive(N) || N.op !== 'start') continue;
      const P = facPickDef(content, run.ace, N.pick); if (!P) continue;
      if (sign > 0) run.fac.picks[P.id] = 1;
      if (P.op === 'maxHp') { const n = (P.n | 0) * (sign > 0 ? 1 : -1); run.maxHp += n; run.hp = Math.max(1, run.hp + n); run.hpIn = run.hp; }
    }
  }
  const facTalHas = (run, content, op) => { const tal = (run && run.fac && run.fac.tal) || {}; for (const id of Object.keys(tal)) { const N = treeNode(content, run.ace, id); if (treeLive(N) && N.op === op && tal[id] > 0) return N; } return null; };

  // 加成與配件（§2.1.3 outcome）。pPlay/ePlay = {attr, star, ace}。純函式，除非 commit（只會改 dustUsed、第 D 波流派的這場計數 st.p.facN／st.stats.fac）
  //   hyp：'on'＝假設這手發動王牌（preview act.apex）；'off'＝不算王牌（結果句的「差幾點」）；沒給＝照對決現在的狀態
  //   第 D 波棒二三流派（?fac=1；st.p.fac＝'hall'|'pearl'|'heresy'、st.p.fx＝facFxOf 疊好的被動＋本派選項；SPEC-D §3.3–§3.4）：不靠 apexMode 的派別路，沒有 st.p.fac 時一行都不走（逐字現況）。
  //     步驟：①本派選項加星（識貨／失真）③冷門門檻 Infinity ④冷門扣他那張的星／經典同色大 2 星扣整張 ⑥品味（冷門以小搏大那手不加）⑦拆穿多扣（異端 critPre；換一格的 critAdd 同一步取大）
  //     ⑨′異端比星輸多扣 ⑪′冷門被剋多扣（他的品味、被唬到多扣之後，你的底氣之前）⑫′經典同色平手你扣 1（不吃底氣、不加他的品味）⑬回聲望（吸血／拆穿回聲望；跟頂點卡取大、不相加）
  //   hypPeek（只給 base 那次內部呼叫）：假設這手發動的是看穿（reveal）＝跟 resolve 一樣當作「看穿確認過的那手」（審查 棒二：preview 原本只看 P.apexOn，resolve 才有）
  function outcome(st, pPlay, ePlay, commit, hyp, hypPeek) {
    const AX = st.apexMode && hyp !== 'off' ? apexNow(st, hyp === 'on') : null, M = AX ? AX.M : null;
    const hPeek = !!hypPeek || !!(AX && AX.on && AX.on.hyp && AX.ops.some(x => x.op === 'reveal'));   // preview 假設這手發動看穿：resolve 時 activateApex 已寫好 P.apexOn.reveal
    const base = AX ? outcome(st, pPlay, ePlay, false, 'off', hPeek) : null;   // 先算（commit 會改 dustUsed）
    const FX = st.p.fac && st.p.fx ? st.p.fx : null, fac = FX ? st.p.fac : null, FN = FX ? (st.p.facN || {}) : null, fk = FX ? {} : null;
    const notes = [];
    let ps = pPlay.star | 0;
    const boost = 'boost_' + pPlay.attr;
    if (!pPlay.ace && hasRelic(st, boost)) { ps += CFG.boostStar; notes.push(noteOf(st, boost)); }
    if (FX && !pPlay.ace && FX.starPlus && FX.starPlus[pPlay.attr] > 0) ps += FX.starPlus[pPlay.attr] | 0;   // ① 本派選項：識貨（經典 +1）／失真（硬蕊 +1）；王牌不加
    let es = ePlay.star | 0;
    if (M) { if (M.star) ps += M.star; if (M.eStar) es = Math.max(0, es - M.eStar); if (M.eOne) es = Math.min(es, 1); }      // ①②
    const EB = encBonus(st);                                                   // 第 I 波安可「下一手」：+1 星（王牌不加，跟頂點卡加星相加）／剋中多扣（倍數之後）
    if (EB && EB.give === 'star' && !pPlay.ace && EB.n > 0) { ps += EB.n; notes.push(encNote(st, 'star', EB.n)); }
    const thr = (FX && FX.counterAlways) || (st.pTag && !pPlay.ace && pPlay.card && (tagHas(st.pTag[pPlay.card.id], 'heavy') || (pPlay.mate && tagHas(st.pTag[pPlay.mate.card.id], 'heavy')))) ? Infinity : M && M.pThr ? M.pThr : 0;   // v18 重量盤：一定剋得動
             // ③ 冷門：你剋他永遠剋得動（取代頂點卡的門檻）
    const r = clash({ attr: pPlay.attr, star: ps, ace: !!pPlay.ace }, { attr: ePlay.attr, star: es, ace: !!ePlay.ace }, thr ? { pThr: thr } : undefined);
    if (M && M.tieHit && (pPlay.attr === ePlay.attr || (r.blocked === 'gap' && r.by === 'e'))) { Object.assign(r, { kind: 'counter', toE: ps, toP: 0, blocked: null, by: 'p' }); r.tieHit = true; }   // v188 口是心非：平手也算你剋中
    const same = pPlay.attr === ePlay.attr, r0 = r.kind;                       // 經典的整張只認「本來就比贏」的同色（頂點卡比星多算造出來的照差額）
    if (FX && FX.counterAlways && r.kind === 'counter') {                     // ④ 冷門：扣他那張的星數（你丟王牌照扣 7、他更大照他的）
      r.toE = pPlay.ace ? Math.max(ps, es) : es;
      r.underdog = !pPlay.ace && es - ps >= CFG.threshold;
      fk[r.underdog ? 'underdog' : 'borrow'] = 1;
    }
    if (M) {                                                                    // ③④
      if (M.theirStar && r.kind === 'counter') r.toE = Math.max(r.toE, es);
      if (M.mirrorPlus && (r.kind === 'mirrorWin' || r.kind === 'mirrorLose' || r.kind === 'tie')) {
        const d = ps + M.mirrorPlus - es;
        r.kind = d > 0 ? 'mirrorWin' : d < 0 ? 'mirrorLose' : 'tie'; r.toE = Math.max(0, d); r.toP = Math.max(0, -d);
      }
      if (M.tieWin && r.kind === 'tie') r.toE += M.tieWin;
      if (M.loseZero && r.kind === 'mirrorLose') r.toP = 0;
    }
    if (FX && FX.mirrorWinFull && same && r0 === 'mirrorWin' && r.kind === 'mirrorWin' && ps - es >= (FX.fullMin | 0)) {   // ④ 經典：同色比星大 fullMin 以上＝扣整張（＋初版）；跟頂點卡比星多算取大
      r.toE = Math.max(r.toE, ps + (FX.fullPlus | 0)); fk.full = 1;
    }
    // 舊五件：數字先看那件配件開打時快照的 fx（v7 C4：colorHit／guard／sameHit），沒有才退回 CFG 常數（＝逐字現況）
    const fxN = (id, k, d) => { const g = st.p.relics.find(x => x.id === id), v = g && g.fx ? g.fx[k] | 0 : 0; return v > 0 ? v : d; };
    if (r.kind === 'counter' && hasRelic(st, COLOR_RELIC[pPlay.attr])) { r.toE += fxN(COLOR_RELIC[pPlay.attr], 'colorHit', CFG.colorRelicBonus); notes.push(noteOf(st, COLOR_RELIC[pPlay.attr])); }
    if (r.kind === 'countered' && !st.p.dustUsed && hasRelic(st, 'dustcover')) {
      r.toP = Math.max(0, r.toP - fxN('dustcover', 'guard', CFG.dustcoverCut)); notes.push(noteOf(st, 'dustcover'));
      if (commit) st.p.dustUsed = true;
    }
    { const sh = hasRelic(st, 'cleaner') ? fxN('cleaner', 'sameHit', 0) : 0;   // v7 C4 洗碟水：同色沒輸（比星贏或平手；只認真的同色，剋不動之後的比星不算）多扣 sameHit。沒有 fx＝照舊只管同星
      if (sh ? same && (r.kind === 'tie' || r.kind === 'mirrorWin') : r.kind === 'tie' && hasRelic(st, 'cleaner')) { r.toE += sh || CFG.cleanerTie; notes.push(noteOf(st, 'cleaner')); } }
    for (const g of st.p.relics) {                                             // v6 第 4 段 gear2：新配件（顏色配件之後、品味／底氣之前；fx 沒有＝舊配件，跳過）
      const f = g.fx; if (!f) continue;
      if (f.blockHit && r.blocked === 'gap' && r.by === 'e') { r.toE += f.blockHit; notes.push(noteOf(st, g.id)); }   // 軟木唱盤墊：他剋不動你（差 2 星擋下）扣他 n
      if (f.backHit && ps >= es && (r.kind === 'countered' || (r.blocked === 'gap' && r.by === 'e'))) { r.toE += f.backHit; notes.push(noteOf(st, g.id)); }   // v7 C4 軟木唱盤墊：你被剋（含他剋不動你）、但你那張星數不比他低＝反扣他 n（比的是加完星的那兩個數字）
      if (f.combo && r.kind === 'counter' && st.p.g2prev && st.p.g2prev.n === st.n - 1 && st.p.g2prev.kind === 'counter') {   // 唱頭放大器：連剋兩手，第二手多扣 n；v7 C4 combo3＝第三手起改多扣 combo3（g2prev.k＝連剋到上一手是第幾手）
        const big = f.combo3 > 0 && (st.p.g2prev.k | 0) >= 2;
        r.toE += big ? f.combo3 : f.combo; notes.push(big ? relicNote(g, 'combo3') : noteOf(st, g.id));
      }
      if (f.mixHit && r.kind === 'counter' && st.last && st.last.n === st.n - 1 && st.last.kind === 'counter' && st.last.pAttr !== pPlay.attr) { r.toE += f.mixHit; notes.push(noteOf(st, g.id)); }   // v18 混音器：上一手剋中、這一手換一派又剋中
      if (f.fullHit && r.kind === 'counter' && st.p.relics.filter(x => !x.slot).length >= (f.need || 3)) { r.toE += f.fullHit; notes.push(noteOf(st, g.id)); }   // 音響櫃：配件帶滿 need 件，剋中多扣 n
      if (f.hit && r.kind === 'counter') { r.toE += f.hit; notes.push(noteOf(st, g.id)); }   // 鑽石唱針：剋中多扣 n
      if (f.hurt && r.kind === 'countered') { r.toP += f.hurt; notes.push({ relic: g.id, text: g.note2 || g.note || g.id, cost: true }); }   // 鑽石唱針的代價：被剋多扣 n（結果句 note2、cost＝畫面紅字）
      if (f.wornHit && r.kind === 'counter' && pPlay.card && pPlay.card.worn > 0) { r.toE += f.wornHit; notes.push(noteOf(st, g.id)); }   // 超音波洗碟機：聽膩的那張剋中多扣 n
      if (f.bluffHit && !st.e.g2bluff && feintOf(st, ePlay.attr)) { r.toE += f.bluffHit; notes.push(noteOf(st, g.id)); if (commit) st.e.g2bluff = true; }   // 監聽喇叭：他第一次唬人（feintOf＝看得出來的唬）扣他 n，一場一次（不給情報）
      if (f.caughtHit && r.kind === 'counter' && r.toE > 0 && feintOf(st, ePlay.attr)) { r.toE += f.caughtHit; notes.push(relicNote(g, 'caughtHit')); }   // v7 C4 監聽喇叭：每次看穿（他看得出來的唬、被你剋中）多扣 n；不限次數、跟第一次唬人那 n 可以同一手
    }
    // 品味／底氣（無限試煉；逐字照 harness core.cjs modded＋TAKEN.half）：配件算完才加減
    const P = st.p, E = st.e, pA = P.atk | 0, pD = P.def | 0, eA = E.atk | 0, eD = E.def | 0;
    if (r.kind === 'counter' && r.toE > 0 && pA) {
      const a = FX && FX.underdogNoAtk && r.underdog ? 0 : pA;                 // ⑥ 冷門：以小搏大（他大你 2 星以上）那手不加品味
      if (a) { r.toE += a; notes.push(statNote(st, 'atk', a)); }
    }
    let caught = false, spineN = 0;
    if (M || FX) caught = r.kind === 'counter' && r.toE > 0 && feintOf(st, ePlay.attr);   // 他這手是看得出來的唬、被你剋中＝抓到（＝結果句「你看穿了！」；11-17 起不看計畫色：半指出另一色＝照實、不露不算、第二種唬法照樣算）
    const peeked = !!(FX && ((P.apexOn && P.apexOn.reveal && P.apexOn.n === st.n) || hPeek));   // 看穿確認過的那手：異端不多扣、不回聲望（preview 假設發動看穿＝hPeek）
    const crit = fac === 'heresy' && caught && !peeked && ((FX.critMult || 1) > 1 || FX.critPre > 0 || FX.critHeal > 0);
    const cAdd = caught && M && M.critAdd > 0 ? M.critAdd | 0 : 0;             // 換一格（?fac=1&apex=1）：拆穿那手多扣 n
    if (M && M.counterPlus && r.kind === 'counter' && r.toE > 0) r.toE += M.counterPlus;
    let critN = 0;
    if (crit || cAdd) {                                                         // ⑦ 拆穿：多扣（加法；異端 critPre 跟頂點卡 critAdd 同一步取大）、倍數跟頂點卡同一步取大、不相乘
      critN = crit ? FX.critPre | 0 : 0;
      r.toE += Math.max(critN, cAdd);
      const m = Math.max(crit ? FX.critMult || 1 : 1, M && M.mult && r.kind === 'counter' ? M.mult : 1, M && M.crit > 1 && caught ? M.crit : 1);
      if (m > 1) r.toE = Math.ceil(r.toE * m);
      if (crit && critN > 0 && critN >= cAdd) fk[FX.critSafe ? 'crit2' : 'crit'] = 1;
    } else if (M) {                                                             // ⑦⑧
      if (M.mult && r.kind === 'counter' && r.toE > 0) r.toE *= M.mult;
      if (M.crit > 1 && caught) r.toE *= M.crit;
    }
    if (EB && EB.give === 'hit' && EB.n > 0 && r.kind === 'counter' && r.toE > 0) { r.toE += EB.n; notes.push(encNote(st, 'hit', EB.n)); }   // 安可多扣：倍數之後、他的底氣之前（SPEC-I §1.1-8）
    { const EP = encPlus(st); if (EP > 0 && r.kind === 'counter' && r.toE > 0) { r.toE += EP; notes.push(encNote(st, 'hit', EP)); } }   // v7 A4：'again' 那幾張 Lv2 起，翻面的下一手剋中再多扣（同一步）
    if (M) {
      if (M.bounce && (r.kind === 'countered' || (M.bounceLose && r.kind === 'mirrorLose')) && r.toP > 0) {   // 他這手要扣你的（他品味前）一半捨去改扣他
        const k = Math.floor(r.toP / 2); r.toE += k; r.toP -= k; r.bounced = k;
      }
    }
    if (r.toE > 0 && eD) { const v = half(r.toE, eD); if (v < r.toE) { notes.push(statNote(st, 'eDef', r.toE - v)); r.toE = v; } }
    if (FX && FX.loseCost > 0 && r.kind === 'mirrorLose' && r.toP > 0 && !(FX.loseFree && (FN.lose | 0) === 0)) { r.toP += FX.loseCost | 0; fk.loseCost = 1; }   // ⑨′ 異端代價：比星輸多扣 1（臉皮厚：每場第一次不多扣）
    if (r.toP > 0) {
      let x = r.toP;
      const sp = eA && FX && FX.spine > 0 && r.kind === 'mirrorLose' && (FN.lose | 0) === 0 ? Math.min(eA, FX.spine | 0) : 0;   // 棒三派樹「刺蝟」（異端乙 II）：每場第一次比星輸，他的品味少算 n
      if (sp) { fk.spine = 1; spineN = sp; }
      const gA = P.relics.find(g => g.fx && g.fx.atkFirst > 0), ga = gA && !E.g2atk && eA - sp > 0 ? Math.min(eA - sp, gA.fx.atkFirst | 0) : 0;   // v6 第 4 段 gear2 針壓計：每場他第一次扣你，他的品味少算 n（一場一次）
      if (ga) { notes.push(noteOf(st, gA.id)); if (commit) E.g2atk = true; }
      if (eA - sp - ga > 0) { x += eA - sp - ga; notes.push(statNote(st, 'eAtk', eA - sp - ga)); }
      if (E.hit > 0 && r.kind === 'countered' && feintOf(st, ePlay.attr)) { x += E.hit; notes.push(statNote(st, 'feint', E.hit)); }   // 11-17 被唬到多扣（他的品味之後）
      const dp = P.drinkPen > 0 && r.kind === 'countered' && !P.drinkHit ? P.drinkPen | 0 : 0;   // 第 I 波 I-3b 高粱：每場第一次被剋多扣（跟冷門代價同一步、取大不相加）
      if (FX && FX.counteredCost > 0 && r.kind === 'countered') { const cc = FX.counteredCost | 0; x += Math.max(cc, dp); fk.cCost = 1; if (dp > cc) notes.push(penNote(st, dp - cc)); }   // ⑪′ 冷門代價：被剋多扣 1（有人記得＝不多扣）
      else if (dp) { x += dp; notes.push(penNote(st, dp)); }
      if (dp && commit) { P.drinkHit = true; st.stats.drinkPen = (st.stats.drinkPen | 0) + 1; }
      if (pD) { const v = half(x, pD); if (v < x) { notes.push(statNote(st, 'def', x - v)); x = v; } }
      if (M && r.kind === 'countered') { if (M.shield) x = Math.max(1, x - M.shield); if (M.halfIn) x = Math.ceil(x / 2); }   // ⑫ 最少扣 1
      if (FX && FX.counteredCut > 0 && r.kind === 'countered' && (FN.countered | 0) === 0) { x = Math.max(1, x - FX.counteredCut); fk.cut = 1; }   // 見過世面／冷板凳：每場第一次被剋少扣 2（最少 1）
      r.toP = x;
    }
    if (FX && FX.tieCost > 0 && same && r.kind === 'tie' && !(FX.tieFree && (FN.tie | 0) === 0)) { r.toP += FX.tieCost | 0; fk.tieCost = 1; }   // ⑫′ 經典代價：同色平手你扣 1（老派：每場第一次不算）
    if (FX && FX.thorn > 0 && r.kind === 'countered' && (FN.thorn | 0) < (FX.thornMax | 0)) { r.toE += FX.thorn | 0; fk.thorn = 1; }   // 第二招反傷（冷門）：被剋他也扣 2（不吃他的底氣），一場最多 thornMax 次
    if (M && M.leech && caught) r.heal = Math.min(Math.max(0, st.p.max - st.p.hp), Math.ceil(Math.min(r.toE, Math.max(0, st.e.hp)) / 2));   // ⑬（resolveTurn 扣完聲望後回）
    let facHealOver = false;
    if (FX) {                                                                   // ⑬ 回聲望：第二招吸血（經典：整張那手扣到的一半，一場最多 leechMax）、異端拆穿回 critHeal（＋回音）；跟頂點卡取大、不相加
      let fh = 0, hk = null;
      if (FX.leech && fk.full && (FN.leech | 0) < (FX.leechMax | 0)) { fh = Math.min((FX.leechMax | 0) - (FN.leech | 0), Math.ceil(Math.min(r.toE, Math.max(0, E.hp)) / 2)); hk = 'leech'; }
      if (crit && r.toE >= 1 && FX.critHeal > 0) { const h = (FX.critHeal | 0) + (FX.critHealPlus | 0); if (h > fh) { fh = h; hk = 'heal'; } }
      if (FX.tieHeal > 0 && same && r.kind === 'tie' && !((FN.tieHeal | 0) > 0) && (FX.tieHeal | 0) > fh) { fh = FX.tieHeal | 0; hk = 'insider'; }   // 棒三派樹「圈內人」（異端乙 III）：同色平手回 n，每場一次
      const pre = AX && AX.on && AX.on.hyp ? AX.ops.reduce((a, x) => a + (x.op === 'heal' ? healOf(st, x.params) : 0), 0) : 0;   // preview 假設這手發動回聲望型王牌：resolve 時已先回了（activateApex）
      const fv = fh > 0 ? Math.min(Math.max(0, P.max - Math.min(P.max, P.hp + pre)), fh) : 0;
      if (fv > 0 && fv > (r.heal | 0)) { if (M && M.leech && caught) facHealOver = true; r.heal = fv; fk[hk] = 1; }   // 頂點卡回的被流派蓋過（取大）：r.heal 不是那張卡的（apexInfo 不算它回的）
    }
    r.notes = notes; r.pStar = ps;
    if (AX) {
      const x = apexInfo(st, AX, r, base, pPlay, ePlay, caught, ps, es, facHealOver);
      r.apex = x.info; if (x.note) notes.push(x.note);
    }
    if (FX) {                                                                   // 結果行小字 {fac, kind, n, text}（SPEC-D §3.10）；{n}：整張／借／以小搏大＝這手扣他的總數，其他＝多扣／回的那一份
      const NT = st.facNotes || {};
      const nOf = { full: r.toE, borrow: r.toE, underdog: r.toE, crit: critN, crit2: critN, heal: r.heal | 0, leech: r.heal | 0, loseCost: FX.loseCost | 0, cCost: FX.counteredCost | 0, tieCost: FX.tieCost | 0, thorn: FX.thorn | 0,
        spine: spineN, insider: r.heal | 0 };
      r.fac = Object.assign({}, fk);
      for (const k of FAC_NOTE_ORDER) if (fk[k] && NT[k]) notes.push({ fac, kind: k, n: nOf[k], text: String(NT[k]).replace(/\{n\}/g, nOf[k]) });
      if (commit) {
        const FC = P.facN || (P.facN = {});
        if (same && r.kind === 'tie') FC.tie = (FC.tie | 0) + 1;
        if (r.kind === 'countered') FC.countered = (FC.countered | 0) + 1;
        if (r.kind === 'mirrorLose') FC.lose = (FC.lose | 0) + 1;
        if (fk.thorn) FC.thorn = (FC.thorn | 0) + 1;
        if (fk.leech) FC.leech = (FC.leech | 0) + (r.heal | 0);
        if (fk.insider) FC.tieHeal = (FC.tieHeal | 0) + 1;
        if (r.kind === 'counter' && r.toE > 0 && !caught && st.plan && st.plan.hint && (st.plan.hint.kind || 'one') === 'one' && ePlay.attr === st.plan.hint.attr) FC.honest = (FC.honest | 0) + 1;   // 信對（明指照實、你剋中）：派樹深耕用（棒三）
        if (caught && !peeked) FC.caught = (FC.caught | 0) + 1;                // 拆穿（剋中他看得出來的唬）
        const SF = st.stats.fac || (st.stats.fac = {}); for (const k of Object.keys(fk)) SF[k] = (SF[k] | 0) + 1;
      }
    }
    // v8 唱片籤（dev/v8/SPEC.md §2.1）：上面全部算完（配件、品味、底氣、翻面、監聽喇叭、流派、頂點卡…）最後才加減；r.tag＝{k, to, n}（tagStep）。
    //   hyp 'off'＝頂點卡那份 base（apexInfo 比的是兩邊都還沒加籤的數）不算；王牌不帶籤；沒有 st.pTag＝一行都不走
    if (st.pTag && hyp !== 'off' && !pPlay.ace && pPlay.card && v8On(st, 'tag')) {
      const k = st.pTag[pPlay.card.id];
      if (k) { const t = tagRun(st, r, k, { id: pPlay.card.id, same }); if (t.length) { r.tag = t[0]; if (t.length > 1) r.tags = t; } if (commit && r.kind === 'countered' && tagHas(k, 'obi')) (P.obiOff || (P.obiOff = {}))[pPlay.card.id] = 1; }
      if (pPlay.mate) {                                                       // v188 兩張一起出：第二張的標籤也算，只算對你好的（彩膠、重量盤的少扣不算）
        const id2 = pPlay.mate.card.id, ks = tagKs(st.pTag[id2]), t2 = [];
        for (const x of TAG_ORD) if (ks.includes(x) && x !== 'color' && x !== 'heavy') { const t = tagStep(st, r, x, true, { id: id2, same }); if (t) t2.push(Object.assign(t, { id: id2 })); }
        if (t2.length) { const L = (r.tags || (r.tag ? [r.tag] : [])).concat(t2); r.tag = L[0]; if (L.length > 1) r.tags = L; }
      }
    }
    { const g = hyp !== 'off' && r.kind === 'countered' ? P.relics.find(x => x.fx && x.fx.capIn > 0) : null; if (g && r.toP > g.fx.capIn) { r.toP = g.fx.capIn; notes.push(noteOf(st, g.id)); } }   // v18 避震墊：被剋一次最多扣幾點（標籤都算完之後）
    if (M && M.guard && r.toP > 0) {                                          // v188 Kind of Blue：全部算完，他要扣的這一下不扣（播到擋下一次為止）；店貓留著擋下一次
      r.guard = Math.min(r.toP, (apexOps(P.ability.op, P.ability.params)[0].params || {}).max | 0 || r.toP); r.toP -= r.guard;
      const k = notes.findIndex(n => n && n.apex); if (k >= 0) notes.splice(k, 1);
      if (r.apex) Object.assign(r.apex, { hit: true, d: r.guard, dP: r.guard });
      const t = ((st.apexText || {}).notes || {}).guard; if (t) notes.push({ apex: P.ability.id, op: 'guard', src: AX.src, d: r.guard, h: 0, hit: true, text: String(t).replace(/\{d\}/g, r.guard) });
    }
    if (hyp !== 'off' && P.t17 && P.t17.cat === 1 && r.kind === 'countered' && r.toP > 0) { r.cat = r.toP; r.toP = 0; if (commit) { P.t17.cat = 2; P.t17.catN = st.n; } }   // v17 跟你最熟的貓：這一場第一次被剋的那一手，不扣聲望（全部算完最後才擋；cat＝擋掉幾點）
    return r;
  }
  // 11-17 看得出來的唬：他這手出的 eAttr 跟提示對不上——明指＝不是提示那色（含讀你那手）；半指＝正好出他說不出的那色；不露＝沒說什麼，不算。
  //   （DESIGN §2.2 原寫「他出的 ≠ 計畫色」；半指時計畫色你看不到，出另一色也沒說謊，結果句寫「他照實出」，所以只算看得出來的那種）
  //   用在：被唬到多扣（read.hit）、頂點卡試做的看穿章與拆穿（＝duel.js clashText 的 lie）。lieOf 吃 plan.hint 或 view().hint（明指有 attr、半指有 not）
  function lieOf(h, eAttr) {
    if (!h) return false;
    const k = h.kind || 'one';
    return k === 'one' ? eAttr !== h.attr : k === 'half' ? eAttr === h.not : false;
  }
  function feintOf(st, eAttr) { return lieOf(st.plan && st.plan.hint, eAttr); }
  // 底氣最多擋一半：被扣 x、底氣 D → max(⌈x/2⌉, x−D)（variants TAKEN.half）
  const half = (x, D) => Math.max(Math.ceil(x / 2), x - D);
  // 結果行補的那句（C.trial.notes 由 playerDef 帶進對決；沒有字時 text 空、畫面不顯示）
  // 第 I 波 I-3b 高粱「第一次被剋多扣」的結果行小字（st.drinkNote＝content.waveC.ui.mkPenNote）
  function penNote(st, n) { const t = st.drinkNote || ''; return { drink: 'sorghum', n, text: t ? String(t).replace('{n}', n) : '' }; }
  function statNote(st, stat, n) {
    const t = (st.noteText && st.noteText[stat]) || '';
    return { stat, n, text: t ? String(t).replace('{n}', n) : '' };
  }

  // ---------- duel creation ----------
  function cardFrom(content, id) { const c = content && content.cards && cardOf(content, id); if (!c) throw new Error('engine: missing card ' + id); return c; }
  // 提示句表（只有 id）。content 有 hintLines（11-17 句庫）→ { one:{c,o,h}, half:{c,o,h}, none:[], voice:{id → 客人鍵} }：明指每色＝C.hints 那 5 句＋hintLines.one；
  //   沒有 hintLines（舊 content）→ 舊形狀 {c,o,h}（startDuel 照舊選句，同種子一字不差）
  function hintTableOf(content) {
    const H = content && content.hints;
    if (!H || !ATTRS.every(a => Array.isArray(H[a]) && H[a].length)) return null;
    const idOf = h => (h && typeof h === 'object') ? h.id : h;
    const t = {}; for (const a of ATTRS) t[a] = H[a].map(idOf).filter(Boolean);
    const L = content.hintLines;
    if (!L || typeof L !== 'object' || !L.one) return t;
    const voice = {}, ids = arr => (Array.isArray(arr) ? arr : []).filter(x => x && x.id).map(x => { if (x.voice) voice[x.id] = x.voice; return x.id; });
    const out = { one: {}, half: {}, none: ids(L.none), voice };
    for (const a of ATTRS) { out.one[a] = t[a].concat(ids((L.one || {})[a])); out.half[a] = ids((L.half || {})[a]); }
    if (Array.isArray(content.hintAct)) out.act = content.hintAct.slice();   // 他做了什麼（沒開口）的那幾句：duel.tell 開著的那一場才用（startDuel）
    if (isPlain(content.hintFit)) out.fit = content.hintFit;                // 哪一句配得上哪一種唱片（hintFacts 對照；同上，duel.tell 開著才用）
    if (L.more) { out.more = {}; for (const a of ATTRS) out.more[a] = ids(L.more[a]); }
    return out;
  }
  // 新形狀的表 → 這位客人那一份（對決只存這份：誰都會講的＋他自己的；別人的個性句不帶進來）
  function hintTableFor(T, eid) {
    const v = T.voice || {}, gen = ids => ids.filter(id => !v[id]), own = ids => ids.filter(id => v[id] && v[id] === eid);
    const arr = x => (Array.isArray(x) ? x : []).filter(id => typeof id === 'string' && id);
    const out = { one: {}, half: {}, none: gen(arr(T.none)), own: { one: {}, half: {}, none: own(arr(T.none)) } };
    for (const a of ATTRS) {
      out.one[a] = gen(arr((T.one || {})[a])); out.own.one[a] = own(arr((T.one || {})[a]));
      out.half[a] = gen(arr((T.half || {})[a])); out.own.half[a] = own(arr((T.half || {})[a]));
    }
    return out;
  }
  const newHintTable = T => !!(T && T.one && ATTRS.every(a => Array.isArray(T.one[a]) && T.one[a].length));
  // enemyDef(content, id, {tutorial, pos, cls?, seedKey, runNo, playerAce, bossAce, planner}) — content enemy → eDef（§2.1.4）
  //   pos（無限試煉第幾位）：聲望、品味、底氣、出招難度、說真話機率照位數曲線（trialGuest；不再看角色），牌組照 trialDeck（eDef.ace＝他帶的王牌）；
  //     名字、小人、口頭禪、taste、誠實度的鍵照原角色。cls 沒給＝classAt(pos)
  //   沒給 pos（序章、教學、直接開打的對決）：聲望與牌單照 content；序章男子 easy、藏家 hard、其他 normal
  function enemyDef(content, id, o) {
    o = o || {};
    const E = content.enemies[id]; if (!E) throw new Error('engine: unknown enemy ' + id);
    const T = o.ace ? tutOf(content, o.ace) : content.tutorial, tut = !!o.tutorial && !!T;   // o.ace＝哪一派的教學（v10 三派的聲望不一樣；沒給＝原本那一份）
    const HT = content.honesty || HONESTY;
    const hk = HT[E.honesty] ? E.honesty : (E.prologue ? 'honest' : 'sometimes');
    const H = HT[hk] || HONESTY[hk];
    const pos = !E.prologue && Number.isInteger(o.pos) && o.pos > 0 ? o.pos : null;
    const cls = pos ? (POS_CLASSES.includes(o.cls) ? o.cls : classAt(pos)) : null;
    const g = pos ? trialGuest(content, pos, cls, o.tier, o.v7 || null, o.v9 || null) : null;   // v7 B1：o.v7＝run.v7（guestDef 給）；v9 對決線：o.v9＝run.v9（guestDef 給；切磋、試玩不給）
    let planner = o.planner || (g ? g.planner : E.prologue ? 'easy' : E.boss ? 'hard' : 'normal');
    const PL = content.planners || PLANNERS;
    const co = PL[planner] || PLANNERS[planner] || PLANNERS.normal;
    const d = { id, name: E.name, title: E.title || null, hp: tut ? T.hp : E.hp, taste: tasteStr(E.taste),
      deck: (E.deck || []).map(x => cardFrom(content, x)),
      honesty: hk, q: H.q, planner, coef: { w: co.w, nz: co.nz, mercy: !!co.mercy },
      elite: !!E.elite, boss: !!E.boss, atk: 0, def: 0, qMercy: trialCfg(content, o.tier).curve.mercyFeint, ace: null, pos: null, cls: null,
      sig: E.sig && E.sig.id && Number.isInteger(E.sig.n) ? { id: E.sig.id, n: E.sig.n } : null };   // 招牌（店主 11-13：序章男子第 2 手出 Eminem，打完掉在地上）
    if (g) {
      const main = ATTRS.includes(o.main) ? o.main : null;
      const td = trialDeck(content, id, pos, { seedKey: o.seedKey, runNo: o.runNo, playerAce: o.playerAce, bossAce: o.bossAce, bossCard: o.bossCard, cls, tier: o.tier, main, deckIds: o.deckIds, v7: o.v7 || null, kin: o.v9 && v9On({ v9: o.v9 }, 'duel.kin') && isPlain(content.guestKin) ? content.guestKin[id] || null : null });   // kin：他會聽的那幾類（v9 kin）；v7：o.v7＝run.v7（guestDef 給；A3 偏科牌、牌上寫 back）
      Object.assign(d, { hp: g.hp, atk: g.atk, def: g.def, q: g.q, deck: td.deck, ace: td.ace, pos, cls, elite: cls === 'elite', boss: cls === 'boss',
        title: guestTitle(content, pos, id, cls, o.tier), main });
      const MB = trialCfg(content, o.tier).curve.mainBias || {}, mb = pos >= (MB.from | 0) ? +MB.n || 0 : 0;
      if (main && mb > 0) d.mainBias = mb;                       // 出招偏主屬性（startDuel 存進 e.mainBias；beginHand 挑計畫時主屬性那色多算 mainBias 星）
      if (isPlain(content.hintFit)) d.fit = fitOf(content, td.deck.concat(td.ace && td.ace.id ? [td.ace] : []));   // 每一張是什麼樣的唱片（照資料庫原本的星數、曲風、年份）：duel.tell 挑提示句用
      const mp = mercyPAt(content, pos, o.tier);
      if (mp < 1) d.mercyP = mp;                                // 第 11 位起：每手放水的機率（startDuel 存進 e.mercyP）
      // 11-17 讀牌加難（trialGuest）：有才帶（startDuel 存進 e；沒有＝0／1＝改版前）
      if (g.rho > 0) Object.assign(d, { rho: g.rho, rhoMul: g.rhoMul, rhoCap: g.rhoCap, rMercy: g.rMercy });
      if (g.beta < 1) d.beta = g.beta;
      if (g.half > 0) d.half = g.half;
      if (g.none > 0) d.none = g.none;
      if (g.hit > 0) d.hit = g.hit;
    }
    return d;
  }
  // playerDef(content, {bag:[ids], ace:tier, aceId?, relics:[ids], hp?, maxHp?, atk?, def?}, {apex?}) — a run (or anything shaped like it) → pDef
  //   run 帶著走的聲望（hp／maxHp）、品味（atk）、底氣（def）；沒有就 CFG.playerHp、0、0（教學重看、直接開打）
  //   o.apex（頂點卡試做）：王牌＝apexAceId(src, content) 那張，多 ability（能力複本）、apexText（結果句樣板）；沒有 content.apexTrial 就照舊
  //   o.fac（第 D 波棒二三流派；startFight 照 run.fac 給、序章不給）：src.fac 有＋content.factions 有 → 多 fac（派）、fx（facFxOf：被動＋本派選項）、facNotes（結果行樣板）、facIcon；
  //     跟 o.apex 同開時王牌能力走 apexAbilityOf（換一格），結果句樣板多 apexSwap.notes（critAdd）
  //   o.fresh（v15；fightSetup 只有主線的對決給）：剛洗好的那幾張，這份拷貝三種屬性各多 1 星、cnd.fx 記原本的（condFx）
  function playerDef(content, src, o) {
    const hp = Number.isInteger(src.hp) && src.hp > 0 ? src.hp : CFG.playerHp;
    const maxHp = Number.isInteger(src.maxHp) && src.maxHp >= hp ? src.maxHp : Math.max(hp, CFG.playerHp);
    const apex = !!(o && o.apex) && !!src.ace && !!apexCfg(content);
    const d = { hp, maxHp, atk: src.atk | 0, def: src.def | 0, noteText: (((content || {}).trial || {}).notes) || null,
      bag: (src.bag || []).map(x => { const c = ((o && o.wear) || plusOf(src, x) || wallGot(src, x) || src.star17 || src.lend17 === x ? wornCard(content, src, x) : null) || cardFrom(content, x); return o && o.fresh ? condFx(src, x, c) : c; }), ace: src.ace ? cardFrom(content, apex ? apexAceId(src, content) : content.aces[src.ace]) : null,
      relics: (src.relics || []).map(r => relicObj(o && o.rfx && typeof r === 'string' ? relicV7(content, r, o.rfx) || r : r, content)).filter(r => r && !r.slot && !(r.g2 && !g2On(content))) };   // 側袋（slot）對決裡沒有效果、也不佔對決的配件格；gear2 關著＝新配件不生效（退回開關）
    // 第 I 波 I-3b：重壓（src.plus：wornCard 先加星再算聽膩）、熱美式（底氣 +def）／高粱（品味 +atk、每場第一次被剋多扣 pen：drinkPen）。src 沒有這些鍵＝逐字現況
    const DK = src.drink ? drinkOf(src, content) : null;
    if (DK) { d.atk += DK.atk; d.def += DK.def; if (DK.pen > 0) { d.drinkPen = DK.pen; d.drinkText = String(((((content || {}).waveC || {}).ui || {}).mkPenNote) || ''); } d.drink = DK.kind; }
    const fac = !!(o && o.fac) && !!src.fac && typeof src.fac === 'object' && TIERS.includes(src.ace) && !!facCfg(content);
    if (apex && d.ace) {
      const lv = src.aceLvs && Number.isInteger(src.aceLvs[d.ace.id]) && src.aceLvs[d.ace.id] > 1 ? src.aceLvs[d.ace.id] : 0;   // v6 第 3 段王牌養成（run.aceLvs；沒有＝Lv1）
      d.ability = fac ? apexAbilityOf(content, d.ace.id, src) : abilityOf(content, d.ace.id, lv);
      const A = apexCfg(content), S = assistCfg(content);
      if (!fac && (o.flip || (S && S.v10)) && o.encore && encCfg(content)) { const F = flipOf(content, o.flip ? { rules: { a4: true }, flip: o.flip } : null, d.ace.id); if (F) v7Flip(d.ability, F, lv || 1); }
      if (S && S.v10) d.ability.v10 = true;   // v10：只從他手上拿、封住那張重說、按不下去有原因（activateApex、apexWhy 認它）   // v7 A4：出貨六張的翻面照 run.v7.flip（fightSetup 給；序章、切磋、?fac=1 不給＝照舊）
      d.apexText = { notes: clone(A.notes || {}), holdNotes: clone(A.holdNotes || {}) };
      if (S && S.notes) Object.assign(d.apexText.notes, clone(S.notes));   // v6 第 3 段 debuff 的結果句（{x}＝拿掉的專輯／封住那色）
      if (fac) { const S = facCfg(content).apexSwap; if (S && S.notes) Object.assign(d.apexText.notes, clone(S.notes)); }
    }
    if (fac) {                                                // 第 D 波棒二：派別被動（outcome 的派別路）
      const F = facCfg(content);
      d.fac = src.ace; d.fx = facFxOf(content, src, src.ace); d.facNotes = clone(F.notes || {}); d.facIcon = (F[src.ace] && F[src.ace].icon) || null;
    }
    // 第 I 波安可（o.encore：startFight 主線對決才給）：數字、結果句樣板；7 星王牌那半多 aceEnc（頂點卡那半在 ability.encore）
    if (o && o.encore && d.ace && encCfg(content)) {
      const X = encCfg(content);
      d.encNum = encNumOf(content); d.encText = { note: clone((X.ui || {}).note || {}) };
      if (!apex) { const e = aceEncoreOf(content, src.ace, fac); if (e) d.aceEnc = e; }
    }
    return d;
  }
  // v10 教學（content.v9.ace.tut；店主 2026-12-22「一開始的教學也沒有用到我後來更正的輔助牌模式」）：前面照 C.tutorial；最後一手換成「先用王牌、再出一張」，三派各一套劇本；第 4 手後面插一手換屬性（six[派].swap）＝一共七手
  //   回跟 C.tutorial 同形狀的一份：hp、plays、hints、script[派]、expect[派]、steps、learned 換過，其他照原本。沒開（?v9=0、?apex=0 那一條由呼叫的人判斷）＝原本那一份
  const TUT10 = new WeakMap();
  function tutOf(content, tier) {
    const T = content && content.tutorial; if (!T) return null;
    const A = ace9(content), U = A && isPlain(A.tut) ? A.tut : null, X = U && isPlain(U.six) ? U.six[tier] : null, S0 = T.script && T.script[tier];
    if (!X || !S0) return T;
    let M = TUT10.get(U); if (!M || M.T !== T) TUT10.set(U, M = { T, by: {} });
    if (M.by[tier]) return M.by[tier];
    const sc = clone(S0), k = sc.plays.length - 1;
    sc.plays[k] = clone(X.play); sc.hints[k] = X.hint; sc.pick[k] = clone(X.pick);
    if (X.keep) sc.plays[k - 1].keep = true;
    if (Array.isArray(X.again)) sc.again = X.again.slice();
    const ex = clone((T.expect && T.expect[tier]) || []); ex[k] = clone(X.expect);
    if (isPlain(X.swap)) { const W = X.swap; sc.plays.splice(4, 0, clone(W.play)); sc.hints.splice(4, 0, W.hint); sc.pick.splice(4, 0, clone(W.pick)); ex.splice(4, 0, clone(W.expect)); }   // 三種相剋教完插一手「換屬性」（店主 2026-12-29）：後面兩手往後挪
    const drop = new Set(U.drop || []);
    return M.by[tier] = Object.assign({}, T, { v10: true, hp: X.hp, plays: sc.plays.map(p => ({ id: p.id, attr: p.attr })), hints: sc.hints.slice(),
      script: Object.assign({}, T.script, { [tier]: sc }), expect: Object.assign({}, T.expect, { [tier]: ex }),
      steps: (T.steps || []).filter(x => !drop.has(x.id)).concat(U.steps || []), learned: Object.assign({}, T.learned, U.learned || {}) });
  }
  // 教學中按「跳過教學」（2026-12-23；試玩報告 S30「兩個跳過教學不一樣」）：這一場就地變成「選單直接跳過」的那一場——他的聲望照那一場的上限（本來就比較低的照現在的）、
  //   劇本拿掉：下一手起他自己挑（換著出＝跟直接跳過同一份 mix）、你出掉的照一般的規則補牌。這一手他已經決定好的照出，但要唬人的那一手（異端流第 6 手：說經典、出硬蕊）改成照他說的那一張出——
  //   直接跳過的那一場他從頭到尾不唬人，老闆又剛說「挑寫『剋他』的出」（v143 審查 duel-3）；桌上掛的字一個都不動。回 {hp, maxHp}｜null（沒有劇本、打完了）
  function tutRelease(st, content) {
    const E0 = st && st.script && !st.over && content && content.enemies && content.enemies[st.e.id]; if (!E0) return null;
    const cap = E0.hp | 0; if (!(cap > 0)) return null;
    if (isPlain(st.script.mix)) st.mix = st.script.mix;
    const HT = Number.isFinite(st.script.tell) && st.hintTable && st.hintTable.own ? hintTableOf(content) : null;
    if (HT) { st.tell = st.script.tell; tellTable(st, HT, fitOf(content, st.e.hand.concat(st.e.pile, st.e.thrown))); }
    delete st.script;
    st.e.hp = Math.min(st.e.hp, cap); st.e.max = cap;
    const pl = st.plan, on = st.p.apexOn; if (pl) {
      if (pl.bluff && Number.isInteger(pl.ri) && st.e.hand[pl.ri] && pl.hint && pl.hint.attr && !(on && on.open && on.n === st.n)) { pl.idx = pl.ri; pl.attr = pl.hint.attr; pl.bluff = false; }   // 這一手已經播王牌掀開來看過了＝不動：掀開的那張就是他要出的
      pl.why = 'honest';
    }
    // 招牌那張還沒出過：排在下一手（上一手跟這一手都已經是那一種＝再隔一手，不連三手同一種），跟選單直接跳過的那一場一樣每場看得到
    const g = E0.sig, H = st.e.hand, L = st.log || [], cur = pl && H[pl.idx];
    if (g && g.id && !(cur && cur.id === g.id) && !L.some(l => l && l.eId === g.id)) {
      const k = H.some(c => c && c.id === g.id) ? -1 : st.e.pile.findIndex(c => c && c.id === g.id); if (k > 0) st.e.pile.unshift(st.e.pile.splice(k, 1)[0]);
      const c = H.concat(st.e.pile).find(x => x && x.id === g.id), a = c ? backOf(c) : null, z = L[L.length - 1];
      if (c) st.e.sig = { id: g.id, n: st.n + (z && z.eAttr === a && pl && pl.attr === a ? 2 : 1) };
    }
    return { hp: st.e.hp, maxHp: cap };
  }
  function normScript(sc) {
    if (!sc || !Array.isArray(sc.plays)) return null;
    const out = { plays: sc.plays.map(p => Object.assign({ id: p.id, attr: p.attr }, ATTRS.includes(p.say) ? { say: p.say } : {}, p.pull ? { pull: true } : {}, p.keep ? { keep: true } : {}, typeof p.lead === 'string' ? { lead: p.lead } : {})), hints: (sc.hints || []).slice(), hand: (sc.hand || []).slice(), draw: (sc.draw || []).slice() };
    if (Array.isArray(sc.again)) out.again = sc.again.slice();   // v10 教學第 6 手：出過的照這個順序回到手上（有這一欄＝不洗；say／pull／keep 見 beginHand、resolveTurn）
    if (sc.top) out.top = true;   // 店主 12-10：教學每一手出最高軸 → blockedChoice 先找「那一軸是最高軸」的那張（沒帶＝照舊，物件長得跟以前一樣）
    return out;
  }

  function startDuel(pDef, eDef, opts) {
    opts = opts || {};
    const sc = normScript(opts.script);
    const hp = pDef.hp || CFG.playerHp;
    const hk = HONESTY[eDef.honesty] ? eDef.honesty : 'honest';
    const co = eDef.coef || PLANNERS[eDef.planner] || PLANNERS.normal;
    const st = {
      v: VERSION, rng: (opts.seed >>> 0) || 1, n: 0, over: null,
      p: { hp, max: Math.max(hp, pDef.maxHp || hp), draw: [], hand: [], disc: [], ace: pDef.ace || null, aceUsed: false,
        relics: (pDef.relics || []).map(r => relicObj(r)).filter(Boolean).slice(0, CFG.relicMax), dustUsed: false, last: null,
        atk: pDef.atk | 0, def: pDef.def | 0 },
      e: { id: eDef.id, name: eDef.name, title: eDef.title || null, elite: !!eDef.elite, boss: !!eDef.boss,
        honesty: hk, q: eDef.q != null ? +eDef.q : HONESTY[hk].q, qMercy: eDef.qMercy != null ? +eDef.qMercy : 0,
        planner: eDef.planner || 'normal', coef: { w: co.w, nz: co.nz, mercy: !!co.mercy }, taste: tasteStr(eDef.taste),
        hp: eDef.hp, max: eDef.hp, atk: eDef.atk | 0, def: eDef.def | 0, deckIds: [], deckPub: [], pile: [], hand: [], thrown: [], last: null, deckSize: 0,
        main: ATTRS.includes(eDef.main) ? eDef.main : null },   // 客人主屬性（第 A 波 6；view.eMain「常出：冷門」）；沒有＝null
      hintTable: newHintTable(opts.hintTable) ? hintTableFor(opts.hintTable, eDef.id)
        : opts.hintTable && ATTRS.every(a => Array.isArray(opts.hintTable[a]) && opts.hintTable[a].length) ? clone(opts.hintTable) : clone(DEFAULT_HINTS),
      noteText: pDef.noteText ? Object.assign({}, pDef.noteText) : null,
      script: sc, plan: null, last: null, log: [],
      stats: { hands: 0, counter: 0, countered: 0, mirror: 0, tie: 0, blocked: 0, blockedYou: 0, bluffs: 0, honest: 0, caught: 0, ace: 0, relicNotes: 0 },
    };
    // 頂點卡試做（opts.apex＋pDef.ability）：你的王牌改成一場一次的輔助卡（不比星）；沒有就照舊 7 星王牌（不加任何欄位）
    if (opts.apex && pDef.ace && pDef.ability) {
      st.apexMode = true; st.p.ability = clone(pDef.ability); st.p.apexOn = null;
      st.apexText = pDef.apexText ? clone(pDef.apexText) : null;
      st.stats.apexAt = 0; st.stats.apexHits = 0;
    }
    // 第 I 波安可（opts.encore＋pDef 有安可：7 星王牌 aceEnc／頂點卡 ability.encore）；opts.encCarry＝上一場留下來的 {give}（give 對得上才吃）。沒有就一個欄位都不加
    if (opts.encore && pDef.ace && pDef.encNum) {
      const ec = st.apexMode ? st.p.ability && st.p.ability.encore : pDef.aceEnc;
      if (encOk(ec) && (st.apexMode || ec.give === 'again')) {
        const P0 = st.p, cy = opts.encCarry;
        P0.enc = { when: ec.when, give: ec.give, mode: st.apexMode ? 'apex' : 'ace', state: 'idle', start: null, from: null, at: null, src: null, lit: null };
        P0.encPrev = null;
        if (st.apexMode) P0.apexHist = []; else P0.encAce = false;
        st.encNum = Object.assign({}, pDef.encNum); st.encText = clone(pDef.encText || { note: {} });
        if (Number.isInteger(ec.n) && ec.n > 0) st.encNum[ec.give] = ec.n;   // v6 第 3 段王牌養成：這張的翻面加成另外給數字（Lv3 下一手剋中多扣 2）
        if (ec.give === 'again' && Number.isInteger(ec.plus) && ec.plus > 0) P0.enc.plus = ec.plus;   // v7 A4：再發動之外，下一手剋中再多扣（沒有＝不多這個鍵）
        if (ec.noOpen === true) P0.enc.noOpen = true;                       // v10：王牌掀開的那一手不算看穿
        if (ec.any === true) P0.enc.any = true;                              // v10 A 面、B 面（encFire、encoreStep、finish 認它；不吃也不留跨場的翻面）
        if (ec.read === true) P0.enc.read = true;                             // v7 A4：他想抓你上一手而你剋中也算看穿
        st.stats.enc = { lit: 0, carryIn: 0, carryOut: 0, used: 0, heal: 0 };
        if (cy && typeof cy === 'object' && cy.give === ec.give && ec.give !== 'heal' && !P0.enc.any) {
          P0.enc.src = 'carry'; st.stats.enc.carryIn = 1;
          if (ec.give === 'again') { P0.enc.state = 'carry'; if (P0.enc.plus > 0 && cy.plus > 0) P0.enc.px = { at: 1, n: Math.min(P0.enc.plus, cy.plus | 0) }; }   // v7 A4：上一場最後一手才翻面＝「下一手多扣」那一份也留到這場第一手
          else { P0.enc.state = 'next'; P0.enc.at = 1; }
        }
      }
    }
    // 第 D 波棒二三流派（pDef.fac）：被動 fx、這場的計數 facN（同色平手／被剋／比星輸／反傷次數／吸血回了幾／信對／拆穿）、結果行樣板；沒有就一個欄位都不加
    if (pDef.fac && pDef.fx) {
      st.p.fac = pDef.fac; st.p.fx = clone(pDef.fx); st.p.facN = {}; st.p.facIcon = pDef.facIcon || null;
      st.facNotes = pDef.facNotes ? clone(pDef.facNotes) : null; st.stats.fac = {};
    }
    // 第 I 波 I-2：opts.wear＝這場算耐聽（主線、上場制那幾輪、這一位第一場）→ 出牌次數記在 p.plays；opts.lineup＝上場制（手牌＝上場那幾張；畫面不播滑入）。沒有就不加欄位
    if (opts.wear) { st.p.plays = {}; st.wearOn = true; }
    if (opts.cond15) st.cond15 = 1;                               // v15 的一趟（畫面挑字；cond.js）。其他對決不多這個鍵
    if (opts.cond) { st.p.plays = {}; st.condOn = true; }        // 片況（run.cond）：主線每一場都記（finishFight → condRecord；舊的一趟打贏才算、v15 輸贏都算）；畫面看 condOn 決定要不要寫「這場出過就壞」
    if (opts.cond && isPlain(opts.wear15)) st.p.cond = clone(opts.wear15);   // v15 每出一次降一級（resolveTurn → condWear）：{g 等級表, h:{卡 id: 現在還能放幾次}}；0＝這一場壞了。整份跟著對決存檔。其他對決不多這個鍵
    if (opts.v18 && !sc) st.p.t18 = t18Of(pDef.bag, st.p.relics); // v18 標籤、配件（主線的對決才有）
    if (isPlain(opts.x17) && !sc) st.p.t17 = clone(opts.x17);    // v17 口袋小物、檯燈、貓（見 t17Sync 那一段）
    if (opts.lineup) st.lineup = true;
    // v9 整包輪流（duel.deck）：st.deck＝出掉的那張放回卡池底、再從卡池頂抽一張（resolveTurn）；有劇本的那場不寫。沒有＝丟過的另外放、牌堆空了才洗回來（舊規則）
    if (opts.deck && !sc) st.deck = true;
    // v9 不限手數（duel.noCap；店主 2026-12-22）：st.noCap＝沒有六手上限、他出掉的也回牌堆底（resolveTurn、beginHand）。沒有＝第 6 手打完比聲望條（舊規則）
    if (opts.noCap) st.noCap = true;
    // v9 換花樣（duel.mix；店主 2026-12-22）：st.mix＝{p, echo, trick, vary, cap, keep, same?}（這一位的數字；fightSetup 照 run.v9 給）。有劇本的那場不寫。沒有＝舊的挑法
    if (isPlain(opts.mix)) { const M = { p: Math.max(0, +opts.mix.p || 0), echo: Math.max(0, +opts.mix.echo || 0), trick: Math.max(0, +opts.mix.trick || 0), vary: Math.max(0, +opts.mix.vary || 0), cap: Math.max(0, +opts.mix.cap || 0), keep: Math.max(1, opts.mix.keep | 0) }; if (opts.mix.same > 0) M.same = opts.mix.same | 0; if (sc) sc.mix = M; else st.mix = M; }   // 有劇本：先收在劇本裡，按「跳過教學」那一刻才接上（tutRelease）
    // v7（dev/v7/SPEC.md §1）：對決層那幾條的快照（opts.v7＝fightSetup 照 run.v7 給；有劇本的那場〔序章教學〕不寫）。沒有＝舊規則、狀態一個欄位都不多
    if (opts.v7 && !sc) { const V7 = v7Duel(opts.v7); if (V7) st.v7 = V7; }
    // v8（dev/v8/SPEC.md §1、§2）：對決層那幾條（tag）的快照＋這一場你牌堆裡帶籤的那幾張（st.pTag＝{卡 id: 籤}；opts.pTag＝fightSetup 照 run.tag 拍的；王牌不帶）。
    //   有劇本的那場（序章教學）不寫；沒有＝舊規則、狀態一個欄位都不多
    if (opts.v8 && !sc) {
      const V8 = v8Duel(opts.v8);
      if (V8) {
        st.v8 = V8;
        if (V8.rules.tag === true) {
          const ids = new Set((pDef.bag || []).filter(Boolean).map(c => c.id)), T = isPlain(opts.pTag) ? opts.pTag : {};
          if (pDef.ace) ids.delete(pDef.ace.id);
          st.pTag = {};
          for (const id of Object.keys(T)) if (ids.has(id) && tagOk(T[id])) st.pTag[id] = T[id];
          st.stats.tag = { first: 0, mint: 0, sign: 0, n: 0 };
        }
      }
    }
    // v9（dev/v9/SPEC.md 總則 4）：帶進對決的那幾塊（opts.v9＝fightSetup 照 run.v9 給；有劇本的那場〔序章教學〕不寫）。沒有＝現在的規則、狀態一個欄位都不多
    if (opts.v9 && !sc) { const V9 = v9Duel(opts.v9); if (V9) st.v9 = V9; }
    // v9 duel.tell（裁定 RULINGS 103 起）：他「做了什麼」的提示句只在照實的那一手出現（嘴巴講的可能唬你，手上做的騙不了人）；每一句只配它講得通的唱片（hintTable.fit × e.fit，見 hintFacts）。
    //   只換挑哪一句：他出哪一張、照不照實、掛不掛假的，一個都沒動；亂數照舊 8 次（要不要用動作句用雜湊）
    //   序章那一場沒有 v9 快照：fightSetup 給 opts.v9tell（機會幾成）→ st.tell；教學劇本那一場先收在劇本裡，按「跳過教學」那一刻才接上（tutRelease）
    if (st.hintTable.own && opts.hintTable) {
      if (st.v9) { if (v9On(st, 'duel.tell')) tellTable(st, opts.hintTable, eDef.fit); }
      else if (Number.isFinite(opts.v9tell)) { if (sc) sc.tell = opts.v9tell; else { st.tell = opts.v9tell; tellTable(st, opts.hintTable, eDef.fit); } }
    }
    // v9 對決線（dev/v9/build/NOTES-DUEL.md）：有快照的場次多記這一場是第幾位（e.pos；first／demo／may.decoy／hideFrom 都看位數；直接開打沒有位數＝0）。
    //   hideFrom（D9）：第 backs.hideFrom 位以前不蓋牌＝把這一場快照裡的 backs.hide 關掉（duel.v7 是這一場自己的拷貝，不動 run.v7）。
    //   demo（D11）：opts.v9demo（fightSetup：這一趟要示範、還沒演過、正好是 demo.guest 那一位）→ duel.v9demo＝0（還沒演；演了＝第幾手。beginHand 寫、finishFight 記回 run）。
    //   v9show（D15；opts.v9show＝fightSetup 在序章那一場給）：這一場沒有 v9 快照（亂數照舊；教學劇本那一場規則也照舊，跳過教學那一場他照「手上有才出得了」挑牌，見 beginHand 的 A2），只多一個記號讓 view() 也給舉牌、詞與預告（v9Raise）。沒給＝一個欄位都不多
    if (st.v9 && isPlain(st.v9.duel) && V9_POS.some(k => v9On(st, 'duel.' + k))) {   // 看位數的那幾條一條都沒開＝不記 e.pos（對決狀態除了 duel.v9 一個欄位都不多）
      st.e.pos = Number.isInteger(eDef.pos) && eDef.pos > 0 ? eDef.pos : 0;
      if (v9On(st, 'duel.hideFrom') && v7Hide(st) && st.e.pos < (v9Num(st, 'duel.backs.hideFrom', 0) | 0)) st.v7.backs.hide = 0;
      if (opts.v9demo === true && v9On(st, 'duel.demo') && st.e.pos > 0 && st.e.pos === (v9Num(st, 'duel.demo.guest', 0) | 0)) st.v9demo = 0;
    } else if (opts.v9show === true && !st.v9) st.v9show = true;
    // 第 I 波 I-3b 高粱：每場第一次被剋多扣 drinkPen（outcome ⑪′；drinkHit＝這場已經扣過）；熱美式／高粱的品味／底氣已經加在 pDef.atk／def。沒有＝不加欄位
    if (pDef.drinkPen > 0) { st.p.drinkPen = pDef.drinkPen | 0; st.p.drinkHit = false; st.drinkNote = pDef.drinkText || ''; }
    if (pDef.drink) st.p.drink = pDef.drink;
    const P = st.p, E = st.e;
    // 放水照位數機率（第 11 位起；eDef.mercyP < 1 才有這兩欄，其他對決的狀態一字不改）：mercyKey＝對決種子（mercyOn 的雜湊用；不取 duel.rng）
    if (eDef.mercyP != null && +eDef.mercyP < 1) { E.mercyP = Math.max(0, +eDef.mercyP); E.mercyKey = st.rng >>> 0; }
    if (E.main && +eDef.mainBias > 0) E.mainBias = +eDef.mainBias;   // 出招偏主屬性（第 A 波 6 審查；有主屬性的客人才有這欄）
    // 11-17 讀牌加難（eDef 有才存；舊存檔、序章、直接開打沒有＝0／1＝改版前）。hkey＝對決種子：讀心、唬法、提示分級、半指那色的雜湊用（不取 duel.rng）
    E.hkey = st.rng >>> 0;
    if (+eDef.rho > 0) { E.rho = +eDef.rho; E.rhoMul = +eDef.rhoMul > 0 ? +eDef.rhoMul : 1; E.rhoCap = eDef.rhoCap != null ? +eDef.rhoCap : 0.9; E.rMercy = eDef.rMercy != null ? +eDef.rMercy : 0.7; }
    if (eDef.beta != null && +eDef.beta < 1) E.beta = Math.max(0, +eDef.beta);
    if (+eDef.half > 0) E.half = +eDef.half;
    if (+eDef.none > 0) E.none = +eDef.none;
    if (+eDef.hit > 0) E.hit = eDef.hit | 0;
    // 一趟內看過的提示句（新形狀的表才有；startFight 傳 run.hintSeen，舊的在前、最近的在後；這場抽到的也接上去，finishFight 寫回 run）
    if (st.hintTable.own) st.hintSeen = Array.isArray(opts.hintSeen) ? opts.hintSeen.filter(x => typeof x === 'string').slice(-HINT_SEEN_MAX) : [];
    // 你的牌堆：script 的起手＋抽牌在前，剩下的照包包順序（有 script 不洗；教學第 5 手要抽到特價箱那幾張）；沒 script 整包洗
    const bag = (pDef.bag || []).filter(Boolean).slice();
    const takeIds = ids => { const out = []; for (const id of ids || []) { const k = bag.findIndex(c => c.id === id); if (k >= 0) out.push(bag.splice(k, 1)[0]); } return out; };
    if (sc) { const h = takeIds(sc.hand), d = takeIds(sc.draw); P.draw = h.concat(d, bag); }
    else P.draw = shuffle(bag, st);
    if (!sc && Array.isArray(opts.openIds) && opts.openFx > 0) { const F = opts.openIds.slice(0, opts.openFx | 0), O = opts.openIds.slice(opts.openFx | 0), g = c => (F.includes(c.id) ? 0 : O.includes(c.id) ? 1 : 2); P.draw = [0, 1, 2].flatMap(k => P.draw.filter(c => g(c) === k)); }   // v15：剛洗好的排最前面，再來才是第 1 位那一條（下一行）；同一段裡照洗出來的
    else if (!sc && Array.isArray(opts.openIds) && opts.openIds.length) { const top = P.draw.filter(c => opts.openIds.includes(c.id)); P.draw = top.concat(P.draw.filter(c => !opts.openIds.includes(c.id))); }   // v10：先洗牌再把那幾張提到最上面（亂數照舊那幾次；彼此的順序照洗出來的）
    // 他的牌堆：牌單＋（藏家）你沒選的王牌；洗牌、不洗回（script：照 plays 的順序，其餘照牌單順序接在後面）
    const deck = (eDef.deck || []).slice();
    if (opts.enemyAce) deck.push(opts.enemyAce);
    E.deckSize = deck.length; E.deckIds = deck.map(c => c.id);
    E.deckPub = deck.map(c => ({ id: c.id, c: star(c, 'c'), o: star(c, 'o'), h: star(c, 'h'), tier: c.tier || null, plus: c.plus ? { attr: c.plus.attr, n: c.plus.n } : null }));   // 公開牌單的星數（加星後；view.eDeck）
    if (st.v7 && (v7On(st, 'a1') || v7On(st, 'a2'))) E.deckPub.forEach((x, i) => { x.back = backOf(deck[i]); });   // v7 A1／A2：公開牌單每張多 back（主打色；畫面與策略算「他每色還剩什麼」用）
    if (sc) {
      const first = []; for (const pl of sc.plays) { const k = deck.findIndex(c => c.id === pl.id); if (k >= 0) first.push(deck.splice(k, 1)[0]); }
      E.pile = first.concat(deck);
    } else {
      E.pile = shuffle(deck, st);
      // 招牌那張排到最前面（一開場就在手上、第 sig.n 手打出來）；不多抽亂數（每手固定 8 次）
      const sg = eDef.sig, k = sg ? E.pile.findIndex(c => c && c.id === sg.id) : -1;
      if (k > 0) E.pile.unshift(E.pile.splice(k, 1)[0]);
      E.sig = sg || null;
    }
    { const G2 = P.relics.filter(r => r.fx); if (G2.length) g2Start(st, G2); }   // v6 第 4 段 gear2：開打時的 debuff（他牌堆洗好、還沒補暗手；沒有新配件＝不加 st.g2）
    const HSz = Number.isInteger(opts.handSize) && opts.handSize >= 1 && opts.handSize <= 9 && opts.handSize !== CFG.handSize ? opts.handSize : 0;
    if (HSz) P.hs = HSz;                                          // v6：這場手牌上限（天賦多拿牌；沒給＝CFG.handSize，不多鍵）
    for (let i = 0; i < (P.hs || CFG.handSize); i++) P.hand.push(pull(st).card);
    // v7 B2 放過休息（dev/v7/SPEC.md §2 B2）：上場制那幾輪（opts.lineup）、上場那幾張全在手上（牌堆空）才有。P.rest[i]＝手牌第 i 格還要休息幾手（0＝可以出；空格也是 0）。
    //   放過的那張留在原位（resolveTurn 不進棄牌堆、不補牌）；view().rest 給畫面。前五位（從包包抽）沒有這個欄位＝照舊丟了補
    if (st.lineup && v7On(st, 'b2') && !P.draw.length && !P.disc.length) P.rest = P.hand.map(() => 0);
    if (st.deck && (opts.tableSwap | 0) > 0 && P.draw.length) st.tswap = { left: opts.tableSwap | 0 };   // 樂歷 Lv 3 開打換一張：背包是空的＝沒得換＝不寫
    const events = [];
    beginHand(st, events);
    return { duel: st, events };
  }

  // v6 第 4 段 gear2：開打時（他牌堆洗好、還沒補暗手）做的 debuff；不取 st.rng（雜湊 g2#標籤#hkey）。st.g2.start＝[{relic, cut:[ids]}|{relic, eHp:−n}]（view 第 1 手給畫面演）
  //   fx.cls＝只對哪類客人（'normal'｜'elite'｜'boss'）；cut＋cutMode 'rand'＝牌堆裡非王牌隨機拿掉 n 張（E.cut 累加＝跟輔助牌 deckCut 同一份清單）；eHp＝他開場聲望 −n（最低 1，上限不動）
  function g2Start(st, list) {
    const E = st.e; st.g2 = { start: [] };
    const hk = tag => hash01('g2#' + tag + '#' + (E.hkey >>> 0));
    for (const r of list) {
      const f = r.fx;
      if (f.cls && !f.cls.some(k => k === 'normal' ? !E.elite && !E.boss : k === 'elite' ? !!E.elite : k === 'boss' ? !!E.boss : false)) continue;   // 只對哪一類客人
      if (f.cut > 0 && f.cutMode === 'rand') {                    // 隨機拿掉 n 張（非王牌；雜湊，不取亂數）
        const out = [], bk = v7On(st, 'a1') ? [] : null;                // v7 A1 開著：事件多 backs＝被拿掉那幾張的色背（畫面在色背那一排演「少一張」）
        for (let i = 0; i < (f.cut | 0); i++) { const c = E.pile.filter(x => x && !isAce(x) && !(E.sig && E.sig.id === x.id)); if (!c.length) break; const x = c[Math.floor(hk('cut' + i) * c.length)]; E.pile = E.pile.filter(y => y !== x); out.push(x.id); if (bk) bk.push(backOf(x)); }
        if (out.length) { E.cut = (E.cut || []).concat(out); st.g2.start.push(Object.assign({ relic: r.id, cut: out }, bk ? { backs: bk } : {})); }
      }
      if (f.eHp) { const h0 = E.hp; E.hp = Math.max(1, E.hp + (f.eHp | 0)); if (E.hp !== h0) st.g2.start.push({ relic: r.id, eHp: E.hp - h0 }); }
    }
  }
  // one card off your draw pile (reshuffles the discards when it runs out)
  function pull(st) {
    const P = st.p; let reshuffled = false;
    const ag = st.script && st.script.again;
    if (!P.draw.length && P.disc.length && ag) { const at = c => { const k = ag.indexOf(c.id); return k < 0 ? 99 : k; }; P.draw = P.disc.slice().sort((a, b) => at(a) - at(b)); P.disc = []; reshuffled = true; }   // v10 教學：照劇本的順序回來
    if (!P.draw.length && P.disc.length) { P.draw = shuffle(P.disc, st); P.disc = []; reshuffled = true; }
    return { card: P.draw.length ? P.draw.shift() : null, reshuffled };
  }

  // 手牌裡 a 軸星最大的那張（同星取三軸總和大的，再同取前面）；王牌只算在自己那一軸；noAce＝王牌不算
  function bestIdx(hand, a, noAce) {
    let bi = -1, bs = -1, bp = -1;
    for (let i = 0; i < hand.length; i++) {
      const c = hand[i]; if (!c) continue;
      if (isAce(c) && (noAce || aceAxis(c) !== a)) continue;
      const s = eStarOf(c, a), p = power(c);
      if (s > bs || (s === bs && p > bp)) { bi = i; bs = s; bp = p; }
    }
    return bi;
  }
  // 原版 mercyLevel（roguelike.html:3618-3624）：你落後越多，他出招越鈍
  function mercyOf(st) {
    const P = st.p, E = st.e;
    const pR = Math.max(0, P.hp) / (P.max || 1), eR = Math.max(0, E.hp) / (E.max || 1);
    let m = Math.max(0, eR - pR) * 1.3;
    if (P.hp <= 3) m += 0.35;
    return Math.min(1, m);
  }

  // 放水照位數機率（店主 11-16 選 C；C.trial.curve.mercyP）：e.mercyP＝這位客人每手放水的機率（第 1–10 位、序章、直接開打＝沒有這欄＝每手都放水）。
  //   這手放不放水＝hash01('mercy#'＋對決種子＋'#'＋第幾手) < mercyP：不取 duel.rng（每手照樣 8 次、既有序列不動），同種子同手數一定一樣、存讀檔照舊
  const mercyPOf = st => { const p = st.e.mercyP; return p == null ? 1 : Math.max(0, Math.min(1, +p)); };
  function mercyOn(st) {
    const p = mercyPOf(st);
    if (p >= 1) return true;
    if (!(p > 0)) return false;
    return hash01('mercy#' + (st.e.mercyKey >>> 0) + '#' + st.n) < p;
  }
  // 這手的說真話機率（放水後）：你落後時他少唬，唬人率 ×(1−qMercy×mercy)（舊版 roguelike.html:3693-3695，feintP×(1−0.8·mercy)）。
  //   CFG.mercy 開就算，不看出招難度（主線 11-16「放水前期保留」：前期加難後第 1–2 位 easy 也會唬〔q 0.75〕，easy 也吃這套；
  //   出招變鈍〔beginHand useMercy〕仍只有 normal／hard——原版 easy 不鈍化）；不多取亂數（每手照樣 8 次）。view.honesty.qNow 給策略
  //   on：true／false＝這手確定放水／不放水（beginHand 用）；沒給＝期望值（view 用；策略不知道這手有沒有放水）：1−(1−q)(1−qMercy×mercy×mercyP)
  function qNowOf(st, on) {
    const E = st.e, q = +E.q;
    if (!CFG.mercy || !E.qMercy) return q;
    if (on === false) return q;
    return 1 - (1 - q) * (1 - E.qMercy * mercyOf(st) * (on === true ? 1 : mercyPOf(st)));
  }
  // 11-17 讀牌加難（DESIGN §2.2）：客人讀你上一手。rel＝你上一手（明指那手）怎麼應付他的提示：counter 照提示剋｜mirror 跟提示同色｜third 防他唬人（出剋他唬法那色）
  //   本場第 1 手、上一手半指／不露 → null（沒有可以讀的）。streak＝從上一手往回數，連續幾手（明指）是同一種應對（斷在半指／不露）
  const relType = (pAttr, h) => pAttr === COUNTER_OF[h] ? 'counter' : pAttr === h ? 'mirror' : 'third';
  function relOf(st) {
    const L = st && st.last;
    if (!L || !L.hint || !ATTRS.includes(L.hint.attr) || !ATTRS.includes(L.pAttr) || (L.hint.kind && L.hint.kind !== 'one')) return null;
    return relType(L.pAttr, L.hint.attr);
  }
  function streakOf(st) {
    const rel = relOf(st); if (!rel) return 0;
    let k = 0;
    for (let j = st.log.length - 1; j >= 0; j--) { const l = st.log[j]; if (l.hk && l.hk !== 'one') break; if (relType(l.pAttr, l.hint) !== rel) break; k++; }
    return k;
  }
  // 這手讀你的機率：e.rho（位數曲線）；連兩手同一種應對 ×rhoMul（上限 rhoCap）；放水 ×(1−rMercy×m)（m＝這手放水程度；舊版 roguelike.html:3652）
  function rhoOf(st, m) {
    const E = st.e, rel = relOf(st); if (!rel || !(E.rho > 0)) return 0;
    const base = streakOf(st) >= 2 ? Math.min(E.rhoCap != null ? +E.rhoCap : 0.9, E.rho * (E.rhoMul || 1)) : E.rho;
    return Math.max(0, base * (1 - (E.rMercy || 0) * (m || 0)));
  }
  // 選句（新形狀的表；DESIGN §3.2）：候選＝這種提示（kind＋色；不露沒有色）誰都會講的＋這位客人自己的，扣掉這一趟看過的（st.hintSeen；含這場）。
  //   自己的還有沒看過的 → u < OWN_P 抽自己的；否則抽通用的（u 拉伸回 [0,1)）。候選照 id 排序取 ⌊u×長度⌋（同種子同結果；不多取亂數）。
  //   全部看過了 → 從這一趟最久沒出現的一半裡抽，不跟上一手同一句。抽到的接到 st.hintSeen 最後（已有就搬到最後），最多留 HINT_SEEN_MAX
  //   form（v9 duel.tell；沒給＝照舊）：{ act: true｜false, f: 那張唱片的底細｜null }——act＝只挑「他做了什麼」的句子（false＝只挑他開口說的）；f＝只挑配得上那張唱片的（hintFit；null＝只挑沒條件的）。
  //     挑完一句都不剩＝先放掉 f，act 一定守住（真的沒有那種句子才放掉；content 每一色都有 13 句以上）
  const OWN_P = 0.4;
  // 一張唱片的底細（duel.tell 挑句子用；content.cards 的原本那張，不是客人手上壓過星數的那張）：k 大家都聽過（冷門、硬蕊都不到 3）、s 大家會跟著唱（k＋流行，或 靈魂／搖滾／民謠／嘻哈 而且不是爵士／古典／電子）、
  //   r 真的沒幾個人聽過（不是流行；經典不到 3 或冷門 5 以上）、g 曲風、y 年份、z 中文唱片
  function hintFacts(c) {
    if (!c) return null;
    const g = Array.isArray(c.genres) ? c.genres.filter(x => typeof x === 'string') : [], has = (...L) => L.some(x => g.includes(x)), k = star(c, 'o') <= 2 && star(c, 'h') <= 2;
    return { k: k ? 1 : 0, s: k && (has('pop') || (has('soul', 'rock', 'folk', 'hiphop') && !has('jazz', 'classical', 'electronic'))) ? 1 : 0, r: !has('pop') && (star(c, 'c') <= 2 || star(c, 'o') >= 5) ? 1 : 0,
      g: g.slice(), y: Number.isInteger(c.year) ? c.year : 0, z: c.region === 'tw' || c.region === 'zh' ? 1 : 0 };
  }
  // 這一句配不配得上那張唱片（w＝content.hintFit 那一條；沒有＝都配得上；f 沒有＝只有沒條件的才配）
  function hintFits(w, f) {
    if (!w) return true; if (w.no || !f) return false;
    const L = x => String(x || '').split(' ').filter(Boolean);
    return !(w.k && !f.k) && !(w.s && !f.s) && !(w.r && !f.r) && !(w.g && !L(w.g).some(x => f.g.includes(x))) && !(w.x && L(w.x).some(x => f.g.includes(x)))
      && !(w.y0 && !(f.y >= w.y0)) && !(w.y1 && !(f.y > 0 && f.y <= w.y1)) && !(w.z != null && (w.z ? 1 : 0) !== (f.z ? 1 : 0));
  }
  const fitOf = (content, L) => { const F = {}; for (const c of L) if (c) F[c.id] = hintFacts(content.cards && content.cards[c.id]); return F; };
  // duel.tell 的句子表接到這一場：HT＝整份（hintTableOf）、fit＝他每一張唱片的底細（fitOf）。只存這一場他用得到的那幾句（誰都會講的＋他自己的）；換花樣、讀你重挑句子時也看這份
  function tellTable(st, HT, fit) {
    for (const a of ATTRS) st.hintTable.one[a] = st.hintTable.one[a].concat(((HT.more || {})[a]) || []);
    if (Array.isArray(HT.act)) st.hintTable.act = HT.act.slice();
    if (!isPlain(HT.fit) || !isPlain(fit)) return;
    const F = {}; for (const a of ATTRS) for (const id of st.hintTable.one[a].concat((st.hintTable.own.one || {})[a] || [])) if (HT.fit[id]) F[id] = Object.assign({}, HT.fit[id]);
    st.hintTable.fit = F; st.e.fit = JSON.parse(JSON.stringify(fit));
  }
  // 這一手挑哪一種句子（duel.tell；沒開＝undefined＝照舊）：honest＝他照說的出、u＝雜湊。照實的那一手有 tell.p 的機會用「他做了什麼」，其他一律用他開口說的；card＝他舉的那張（句子要配得上它：跟照不照實無關，看不出他有沒有騙）
  function tellOf(st, honest, card, u) {
    if (!(st.v9 ? v9On(st, 'duel.tell') : Number.isFinite(st.tell)) || !st.hintTable || !Array.isArray(st.hintTable.act)) return undefined;
    return { act: !!honest && u < (st.v9 ? v9Num(st, 'duel.tell.p', 0) : st.tell), f: card && st.e.fit ? st.e.fit[card.id] || null : null };
  }
  function pickLine(st, kind, key, u, form) {
    const T = st.hintTable, seen = Array.isArray(st.hintSeen) ? st.hintSeen : (st.hintSeen = []);
    let fit = null;
    if (form && kind === 'one') {
      const act = new Set(T.act || []), F = T.fit || {}, all = (((T.one || {})[key]) || []).concat((((T.own || {}).one || {})[key]) || []);
      const fA = id => act.has(id) === !!form.act, fP = id => hintFits(F[id], form.f);
      fit = all.some(id => fA(id) && fP(id)) ? id => fA(id) && fP(id) : all.some(fA) ? fA : null;
    }
    const poolOf = src => { const L = ((kind === 'none' ? src.none : (src[kind] || {})[key]) || []).slice().sort(); return fit ? L.filter(fit) : L; };
    const gen = poolOf(T), own = poolOf(T.own || {});
    const seenSet = new Set(seen), g = gen.filter(id => !seenSet.has(id)), o = own.filter(id => !seenSet.has(id));
    const at = (arr, x) => arr[Math.max(0, Math.min(arr.length - 1, Math.floor(x * arr.length)))];
    let line = null;
    if (o.length && (u < OWN_P || !g.length)) line = at(o, g.length ? u / OWN_P : u);
    else if (g.length) line = at(g, o.length ? (u - OWN_P) / (1 - OWN_P) : u);
    else {
      const all = gen.concat(own); if (!all.length) return null;
      const rank = id => seen.lastIndexOf(id);
      const old = all.slice().sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0)).slice(0, Math.max(1, Math.ceil(all.length / 2)));
      line = at(old, u);
      const prev = st.last && st.last.hint ? st.last.hint.line : null;
      if (old.length > 1 && line === prev) line = old[(old.indexOf(line) + 1) % old.length];
    }
    const k = seen.indexOf(line); if (k >= 0) seen.splice(k, 1);
    seen.push(line); if (seen.length > HINT_SEEN_MAX) seen.splice(0, seen.length - HINT_SEEN_MAX);
    return line;
  }
  // ---- v9 換花樣（content C.v9.duel.rules.mix；店主 2026-12-22）----
  //   店主：「對手如果一直出一樣的類型很無聊 所以有可能是 雖然說出一樣 但可能會騙人 或 一直出不一樣 但也在騙人 實際上還是出一樣」。
  //   第 2 手起，他每一手先決定這一手怎麼說（L＝他上一手真的出的那一色、S＝他上一手說的那一色）：
  //     'echo' 說一樣   ：還是說 S；有一半的機會是騙的（換成別色，手上有的話不換回 L）
  //     'swap' 說不一樣 ：說一個不是 L 的（手上有的話也不跟上一手說的一樣）；有一半的機會是騙的（其實還是 L）
  //     'vary' 換著出   ：說一個不是 L 的，多半照實；騙的時候換到手上有的別色
  //     手上只有一色＝沒得選，照實（mixDraw 會盡量讓他手上不只一色）
  //   mix.p＝玩前兩種的機會（其他＝vary）；前兩種挑哪一種：一場裡一段一段（keep 手一段；被你看穿就換一段；mix.echo＝那一段偏好「說一樣」的機會），偏好那一種做不到就用另一種、都做不到＝vary。
  //   騙的機會＝(1−這一手的照實率 qNowOf〔含放水〕)×mix.trick（前兩種）或 ×mix.vary；第 6 位起「讀你」照舊先抽，兩個加起來最多 mix.cap（一半）。
  //   同一色已經連出兩手而且手上有別色：不再「說一樣」（不會老實連出三手一樣的）。同一種連說 mix.same 手（4）而且手上有別種：換一種說。
  //   亂數：照樣 8 次；新的抽選一律 hash。掛假的「也可能」照同一份權重（mixWeights）挑色＝看旗子掛哪一色分不出真假。
  const saidOf = st => { const h = st && st.last && st.last.hint; return h && (h.kind || 'one') === 'one' && ATTRS.includes(h.attr) ? h.attr : null; };
  const lastAttrOf = st => (st && st.last && ATTRS.includes(st.last.eAttr) ? st.last.eAttr : null);
  function mixRun(st) { const L = st.log || []; let k = 0; for (let j = L.length - 1; j >= 0 && L[j].eAttr === L[L.length - 1].eAttr; j--) k++; return k; }   // 他同一色已經連出幾手
  // 他同一種已經連「說」幾手（一手沒說就斷）。mix.same：連說到這麼多手，下一手手上有別種就換一種說（v143；試玩時碰到連七手都說冷門）
  function saidRun(st) { const S = saidOf(st), L = st.log || []; let k = 0; for (let j = L.length - 1; S && j >= 0 && L[j].hint === S && (L[j].hk || 'one') === 'one'; j--) k++; return k; }
  function mixAt(run, pos) {
    const d = Math.max(1, pos | 0), M = v9Get(run, 'duel.mix', {}), at = k => (typeof M[k] === 'number' ? M[k] : v9StepAt(M[k], d));
    return Object.assign({ p: at('p'), echo: at('echo'), trick: at('trick'), vary: at('vary'), cap: at('cap'), keep: Math.max(1, M.keep | 0) }, M.same > 0 ? { same: M.same | 0 } : {});
  }
  // 哪幾種說法做得到（公開資訊就算得出來：C＝他說得出的顏色、can＝非王牌出得了的顏色、ace(a)＝那一色最大的是王牌）→ { L, S, rest, echo, swap: 說得出的顏色 }
  function mixCan(st, o) {
    const L = lastAttrOf(st), S = saidOf(st), C = o.C;
    if (!L || C.length < 2) return { L, S, rest: C.slice(), echo: false, swap: [] };
    const same = (st.mix && st.mix.same) | 0, tired = same > 0 && C.some(a => a !== S) && saidRun(st) >= same, rest0 = C.filter(a => a !== L);
    const rest = !tired ? rest0 : rest0.some(a => a !== S) ? rest0.filter(a => a !== S) : mixRun(st) < 2 ? C.filter(a => a !== S) : rest0, nr = rest0.filter(a => !o.ace(a)), sw = o.can(L) ? (tired || nr.some(a => a !== S) ? nr.filter(a => a !== S) : nr) : [];
    const echo = !!S && C.includes(S) && !o.ace(S) && ATTRS.some(a => a !== S && o.can(a)) && !(S === L && mixRun(st) >= 2) && !tired;
    return { L, S, rest, echo, swap: sw };
  }
  const mixTop = (A, val) => A.reduce((b, a) => (b === null || val[a] > val[b] ? a : b), null);
  function mixMove(st, o, hu) {
    const K = mixCan(st, o), M = st.mix;
    if (!K.L || o.C.length < 2 || o.calm) return { k: 'vary', plan: mixTop(K.L && o.C.length > 1 ? K.rest : o.C, o.val), L: K.L };
    if (hu('mix') < M.p && (K.echo || K.swap.length)) {
      const seg = Math.floor((st.n - 2) / Math.max(1, M.keep)) + 7 * (st.log || []).filter(l => l && l.bluff && l.kind === 'counter').length;   // 一段用幾手；被看穿（騙你又被你剋中）就換一段
      const fav = hash01('mixfav#' + (st.e.hkey >>> 0) + '#' + seg) < M.echo;
      if (K.echo && (fav || !K.swap.length)) return { k: 'echo', plan: K.S, L: K.L };
      return { k: 'swap', plan: mixTop(K.swap, o.val), L: K.L };
    }
    return { k: 'vary', plan: mixTop(K.rest, o.val), L: K.L };
  }
  // 這一手會換到哪幾色：{ W:[{to, why, w}], readHonest（讀你而結果就是照說的出的那一份） }；剩下的機率＝照實。o＝{rel, rho, lie（1−照實率）, beta, can, mix}
  function mixWeights(mv, o) {
    const X = mv.plan, W = []; let left = 1, readHonest = 0, used = 0;   // used＝讀你而換掉的機會
    if (o.rel && o.rho > 0) {
      const pr = Math.min(1, o.rho), t = COUNTER_OF[o.rel === 'counter' ? COUNTER_OF[X] : o.rel === 'mirror' ? X : BEATS[X]];
      if (t === X) { readHonest = pr; left -= pr; } else if (o.can(t)) { W.push({ to: t, why: 'read', w: pr }); left -= pr; used = pr; }
    }
    // 這一手騙你的機會（讀你＋唬你）加起來最多 mix.cap（一半）：再怎麼看都不會「這種時候八成是騙的」，公開的樣子猜不出真假
    const cap = o.mix.cap > 0 ? o.mix.cap : 1, lie = Math.min(Math.max(0, cap - used), Math.max(0, Math.min(1, o.lie * (mv.k === 'vary' ? o.mix.vary : o.mix.trick))) * left);
    let O = ATTRS.filter(a => a !== X && o.can(a));
    if (mv.k === 'swap' && o.can(mv.L)) O = [mv.L];
    else if (mv.k === 'echo' && mv.L && mv.L !== X && O.length > 1) O = O.filter(a => a !== mv.L);
    if (lie > 0 && O.length === 1) W.push({ to: O[0], why: 'bluff', w: lie });
    else if (lie > 0 && O.length > 1) {
      const b = o.beta != null ? Math.max(0, Math.min(1, +o.beta)) : 1;
      if (b > 0) W.push({ to: BEATS[X], why: 'bluff', w: lie * b });
      if (b < 1) W.push({ to: COUNTER_OF[X], why: 'bluff', w: lie * (1 - b) });
    }
    return { W, readHonest };
  }
  // 這一手騙的是哪一種：'switch'＝說的跟他上一手出的一樣、其實換了；'again'＝說的不一樣、其實還是上一手那一種；其他＝null
  function mixTrick(st, said, real) { const L = lastAttrOf(st); return !L || said === real ? null : said === L ? 'switch' : real === L ? 'again' : null; }
  // 補完牌手上全是同一色：最後補的那張跟牌堆裡最前面那張別色的對調（不取亂數；牌堆裡也沒有別色＝算了）。只在 A2（色背決定出得了哪一色）的場
  function mixDraw(st) {
    const E = st.e; if (!v7On(st, 'a2') && !(st.v9show === true && !st.script)) return;
    if (E.hand.length < 2 || !E.pile.length) return;
    const a = backOf(E.hand[0]); if (!E.hand.every(c => c && backOf(c) === a)) return;
    const k = E.pile.findIndex(c => c && backOf(c) !== a); if (k < 0) return;
    const x = E.hand.pop(); E.hand.push(E.pile[k]); E.pile[k] = x;
  }
  // 公開資訊算得出來的「他這一手會怎麼出」（會讀的策略用；只吃 view 的公開欄位與公開的規則數字，不看他這一手真正的打算）：
  //   bk＝他手上三張的色背（蓋著的先假設成某一色）、prm＝{q, rho, beta, wMain}。回 { like: 會說 X 的機率, lie:{色: 說了 X 而換到那一色}, dec:{色: 照實而且假的「也可能」掛在那一色（掛的機會先當 1）}, honest }
  //   X＝他說的那一色（不露的手 null＝把每一種 X 照機率加起來）
  function mixPub(st, v, prm, bk, X) {
    const seal = v.eSeal || null, open = (bk || v.eBacks || []).filter(b => b && !b.hid), has = (a, ace) => open.some(b => b.a === a && !!b.ace === ace);
    const o = { C: ATTRS.filter(a => a !== seal && (has(a, true) || has(a, false))), can: a => a !== seal && has(a, false), ace: a => has(a, true) }, K = mixCan(st, o), M = st.mix, rel = v.honesty ? v.honesty.rel : null, main = v.eMain;
    const zero = () => ({ c: 0, o: 0, h: 0 }), out = { like: 0, lie: zero(), dec: zero(), honest: zero(), ace: zero() };
    const pick = A => { const w = {}; let t = 0; for (const a of A) { w[a] = main && A.includes(main) && A.length > 1 ? (a === main ? prm.wMain : (1 - prm.wMain) / (A.length - 1)) : 1; t += w[a]; } for (const a of A) w[a] /= t; return w; };
    const mv = [];                                                 // [k, X, 機率]
    if (!K.L || o.C.length < 2) { const w = pick(o.C); for (const a of o.C) mv.push(['vary', a, w[a]]); }
    else {
      const sw = K.swap.length > 0, pe = M.p * (K.echo ? (sw ? M.echo : 1) : 0), ps = M.p * (sw ? (K.echo ? 1 - M.echo : 1) : 0), pv = 1 - pe - ps;
      if (pe > 0) mv.push(['echo', K.S, pe]);
      if (ps > 0) { const w = pick(K.swap); for (const a of K.swap) mv.push(['swap', a, ps * w[a]]); }
      const w = pick(K.rest); for (const a of K.rest) mv.push(['vary', a, pv * w[a]]);
    }
    for (const [k, x, p] of mv) {
      if (X && x !== X) continue;
      out.like += p;
      if (o.ace(x)) { out.ace[x] += p; continue; }                   // 說的那一色最大的是王牌＝照實出王牌
      const G = mixWeights({ k, plan: x, L: K.L }, { rel, rho: rel ? prm.rho || 0 : 0, lie: 1 - prm.q, beta: prm.beta != null ? prm.beta : 1, can: o.can, mix: M });
      let s = 0; for (const y of G.W) { out.lie[y.to] += p * y.w; s += y.w; }
      const h = Math.max(0, 1 - s); out.honest[x] += p * h;
      if (s > 0) for (const y of G.W) out.dec[y.to] += p * h * y.w / s;
    }
    return out;
  }

  // 開手（§2.1.4）：他補牌 → 計畫屬性（原版 aiPlan 去掉相生／氣勢）→ 提示句 → 讀你／照實／唬人 → 出哪張。
  // RNG 每手固定 8 次（計畫 6＋提示 1＋照實 1），script／王牌／耳機都照取，讓 RNG 流不分支。
  //   11-17 讀牌加難（DESIGN §2.2；e.rho／beta／half／none 有才走，沒有＝改版前一字不差）：讀你、唬法、提示分級、半指那色都用 hash01(標籤#hkey#手數)，不多取 duel.rng。
  //   ① 王牌手／招牌手／耳機第一手／教學劇本照舊（不讀、不唬）
  //   ② 你上一手有應對（relOf）而且 hash 'read' < ρ（rhoOf）→ 出剋你「照舊那招」的顏色：預測 counter→COUNTER_OF[X]、mirror→X、third→BEATS[X]；出 COUNTER_OF[預測]（＝X 時 why readHonest）
  //   ③ 照實機率 qNow → X（honest）
  //   ④ 唬人：hash 'beta' < beta → BEATS[X]（剋你剋法；現行唬法）；否則 COUNTER_OF[X]（剋提示色本身）（why bluff）
  //   提示分級（跟上面獨立）：hash 'mix' < none → 不露；< none＋half → 半指（not＝X 以外兩色擇一，hash 'not'）；其他明指。教學劇本、舊形狀的表（沒有半指／不露句）＝一律明指
  function beginHand(st, events) {
    const E = st.e, P = st.p;
    st.n++; t17Sync(st);                                          // v17：上一手加的星拿掉、這一手的加上去（沒有 p.t17＝不動）
    const hcap = E.handCap > 0 && st.n >= (E.capFrom | 0) ? Math.min(CFG.enemyHand, E.handCap) : CFG.enemyHand;   // v6 第 3 段 少一張可挑（eHandCap）
    if ('ban' in E) { delete E.ban; delete E.ban0; }                 // v10：封住的那張只管一手
    const h0 = E.hand.length, sp0 = st.script && st.script.plays[st.n - 1];
    if (sp0 && sp0.pull && !E.hand.some(c => c && c.id === sp0.id)) { const k = E.pile.findIndex(c => c && c.id === sp0.id); if (k > 0) E.pile.unshift(E.pile.splice(k, 1)[0]); }   // v10 教學：這一手要出的那張還在牌堆裡＝先抽上來
    // 教學（異端流第 6 手）：他嘴巴說的那張指定是哪一張——還在牌堆裡就跟手上同一色、星最少的那張對調。上一手剛教「差 2 星剋不動」，這一手他說的還是那張大名盤，台上同一張唱片照樣寫「難剋」；
    //   原本他說的換成 2 星的，45% 的特價挑法會看到同一張從「難剋」變「剋他」、老闆一個字都沒說（v143 試玩 teach-1；店主自己也問過同一種：「前一回合冷門3剋不動經典5 為何這一場就可以？」）
    if (sp0 && sp0.lead && !E.hand.some(c => c && c.id === sp0.lead)) {
      const k = E.pile.findIndex(c => c && c.id === sp0.lead), a = sp0.say || sp0.attr; let j = -1;
      E.hand.forEach((c, i) => { if (c && c.id !== sp0.id && backOf(c) === a && (j < 0 || eStarOf(c, a) < eStarOf(E.hand[j], a))) j = i; });
      if (k >= 0 && j >= 0) { const c = E.pile[k]; E.pile[k] = E.hand[j]; E.hand[j] = c; const q = st.noCap ? E.thrown.findIndex(x => x && x.id === c.id) : -1; if (q >= 0) E.thrown.splice(q, 1); }
    }
    while (E.hand.length < hcap && E.pile.length) E.hand.push(E.pile.shift());
    if (st.mix && E.hand.length > h0) mixDraw(st);                  // v9 換花樣：三張都同一色就沒得換＝最後補的那張跟牌堆裡最前面那張別色的對調
    if (st.noCap) for (const c of E.hand.slice(h0)) { const k = E.thrown.findIndex(x => x && c && x.id === c.id); if (k >= 0) E.thrown.splice(k, 1); }   // v9 不限手數：出過的又抽回手上＝不算「丟過的」了
    if (v7Hide(st)) {                                               // v7 蓋一張（v7Hide 的註解）：這一手有補牌＝蓋最新那張（第一手照雜湊挑）；沒補＝沒有蓋著的。上一張蓋著的還在＝這一手翻開
      const was = Number.isInteger(E.hid) && E.hid < h0 ? E.hid : -1;
      delete E.hid; delete E.rev; delete E.hup;
      if (E.hand.length > h0) E.hid = st.n === 1 ? h0 + Math.floor(hash01('hide#' + (E.hkey >>> 0) + '#' + st.n) * (E.hand.length - h0)) : E.hand.length - 1;
      if (was >= 0) E.rev = was;
    }
    const seal = E.seal && st.n >= (E.sealFrom | 0) && !(E.sealTo > 0 && st.n > E.sealTo) ? E.seal : null;   // v6 第 3 段 封色：這色出不了（計畫跳過、唬人／讀你換另一色；亂數照樣抽完）
    // v7 A2 手上有才出得了（dev/v7/SPEC.md §2 A2；duel.v7 有 a2 才走，有劇本的那場沒有快照）：S＝他這手手上牌的 back（王牌算它自己那一軸）。
    //   每色的「最強」只看 back 是那色的牌（ownIdx）→ 計畫色只在 S 裡挑（封住的那色照舊跳過）；實際出的顏色一定在 S 裡、出 back＝那色的牌裡星最高的。
    //   讀你／唬人要去的顏色手上沒有（can：要有 back 是那色、不是王牌的牌，而且沒被封）＝照 held.fb：'other' 換另一種唬法（剩下那一色）、還是沒有就照實；'honest' 直接照實。
    //   封色把他唯一的顏色封住＝拿手上的牌出別的軸（星數照那張牌那軸）。亂數照樣 8 次（6＋2），一次不多。有退路的那手記 plan.fb（'read'｜'bluff'｜'seal'）
    //   v9 對決線（NOTES-DUEL「修正」B1）：跳過教學的序章那一場（v9show、沒有劇本、沒有 v7 快照）也照「手上有才出得了」挑：畫面把他手上三張的色背畫出來、舉起計畫色那一張，
    //     他說的那一色＝舉的那張封套的顏色＝他真的出的那一色（舊規則出「那一軸星最大的牌」，色背常常是別色）。亂數照樣 8 次；退路照 honest；沒有 v9（舊存檔、?v9=0）＝不走這裡、逐字照舊。教學劇本照課表，不走這裡
    const A2 = v7On(st, 'a2') || (st.v9show === true && !st.script), FB = A2 && isPlain(st.v7) && isPlain(st.v7.held) && st.v7.held.fb === 'other' ? 'other' : 'honest';
    const ownIdx = (a, noAce) => {
      let bi = -1, bs = -1, bp = -1;
      for (let i = 0; i < E.hand.length; i++) {
        const c = E.hand[i]; if (!c || backOf(c) !== a || (noAce && isAce(c))) continue;
        const s = eStarOf(c, a), p = power(c);
        if (s > bs || (s === bs && p > bp)) { bi = i; bs = s; bp = p; }
      }
      return bi;
    };
    const can = a => a !== seal && ownIdx(a, true) >= 0;
    let fb = null;
    const best = {}; for (const a of ATTRS) best[a] = A2 ? ownIdx(a, false) : bestIdx(E.hand, a, false);
    const mOn = mercyOn(st);                              // 這手放不放水（第 11 位起照機率；雜湊，不取亂數）
    const co = E.coef || PLANNERS.normal, m = mOn ? mercyOf(st) : 0, useMercy = !!co.mercy && !!CFG.mercy;
    let plan = null, ps = -Infinity;
    const val = {};                                          // 每一色算出來的分數（換花樣那一場挑色用）
    const mb = E.main && E.mainBias > 0 ? +E.mainBias : 0;   // 出招偏主屬性：主屬性那色多算 mainBias 星（不多取亂數）
    for (const a of ATTRS) {
      const u1 = rng(st), u2 = rng(st);
      if (best[a] < 0 || a === seal) continue;
      const s = co.w * (eStarOf(E.hand[best[a]], a) + (a === E.main ? mb : 0)) + u1 * co.nz + (useMercy ? u2 * 5 * m : 0);
      val[a] = s;
      if (plan === null || s > ps) { plan = a; ps = s; }
    }
    const uLine = rng(st), r = rng(st);
    const sc = st.script, sp = sc && sc.plays[st.n - 1];
    const hu = tag => hash01(tag + '#' + (E.hkey >>> 0) + '#' + st.n);
    // v9 換花樣（mixMove 那一段的註解）：這一手說哪一色。非王牌出得了的顏色：A2＝色背是那色的牌；舊規則（切磋）＝任何一張都能出那一軸
    const canM = a => (A2 ? can(a) : a !== seal && bestIdx(E.hand, a, true) >= 0);
    const mv = st.mix && !sp && plan !== null ? mixMove(st, { C: ATTRS.filter(a => val[a] != null), can: canM, ace: a => isAce(E.hand[best[a]]), val,
      calm: st.v9demo === 0 && v9On(st, 'duel.demo') && st.n <= (v9Num(st, 'duel.demo.toHand', 4) | 0) }, hu) : null;
    if (mv) plan = mv.plan;
    let mw = null;                                           // 換花樣：這一手會換到哪幾色、各多少機會（下面真的抽、跟掛假的「也可能」都照這一份）
    let idx = -1, attr, why, rel = null, free = false;   // free＝這一手走的是「讀你／照實／唬人」那條路（v9：只有這種手可能偷換，也只有這種手掛假的也可能）
    if (sp) {
      plan = sp.say || sp.attr; attr = sp.attr; why = 'script';
      idx = E.hand.findIndex(c => c && c.id === sp.id);
      if (idx < 0) idx = bestIdx(E.hand, attr, true);
    } else if (A2 && plan === null) {
      // v7 A2 封色角落：封的那色從 S 拿掉之後一色都不剩（他手上的牌全是那一色）→ 拿手上的牌出別的軸：挑（牌, 軸≠封的那色）裡星最高的（同星看總星、再看手牌位置、軸照 經→冷→硬），
      //   照實講那一色（why 'honest'、fb 'seal'）。王牌只能出它自己那一軸：手上只剩被封的王牌＝下面最後一條照實出王牌（不會出 undefined）
      let bs = -1, bp = -1;
      E.hand.forEach((c, i) => { if (!c || isAce(c)) return; for (const a of ATTRS) { if (a === seal) continue; const s = star(c, a), p = power(c); if (s > bs || (s === bs && p > bp)) { idx = i; attr = a; bs = s; bp = p; } } });
      if (idx >= 0) { plan = attr; why = 'honest'; fb = 'seal'; }
    } else if (E.sig && st.n === E.sig.n && E.hand.some(c => c && c.id === E.sig.id) && (A2 ? backOf : topAttr)(E.hand.find(c => c && c.id === E.sig.id)) !== seal) {
      idx = E.hand.findIndex(c => c && c.id === E.sig.id);   // 招牌：照實出它最強那軸（老實人；亂數照樣抽完）。v7 A2：出它的 back（那張在手上＝那色一定在 S 裡；被封＝這手不簽）
      plan = attr = (A2 ? backOf : topAttr)(E.hand[idx]); why = 'honest';
    } else if (plan !== null && isAce(E.hand[best[plan]])) {
      attr = plan; why = 'ace'; idx = best[plan];
    } else if (st.n === 1 && headphoneOn(st)) {
      attr = plan; why = 'headphone';
    } else {
      free = true;
      rel = E.rho > 0 ? relOf(st) : null;
      if (mv) {
        mw = mixWeights(mv, { rel, rho: rel ? rhoOf(st, CFG.mercy ? m : 0) : 0, lie: 1 - qNowOf(st, mOn), beta: E.beta, can: canM, mix: st.mix });
        let u = r; attr = null;
        for (const x of mw.W) { if (u < x.w) { attr = x.to; why = x.why; break; } u -= x.w; }
        if (attr === null) { attr = plan; why = u < mw.readHonest ? 'readHonest' : 'honest'; }
      } else if (rel && hu('read') < rhoOf(st, CFG.mercy ? m : 0)) {
        const pred = rel === 'counter' ? COUNTER_OF[plan] : rel === 'mirror' ? plan : BEATS[plan];
        attr = COUNTER_OF[pred]; why = attr === plan ? 'readHonest' : 'read';
        if (A2 && attr !== plan && !can(attr)) fb = 'read';
      } else if (r < qNowOf(st, mOn)) {
        attr = plan; why = 'honest';
      } else {
        attr = E.beta != null && E.beta < 1 && hu('beta') >= E.beta ? COUNTER_OF[plan] : BEATS[plan]; why = 'bluff';
        if (A2 && !can(attr)) fb = 'bluff';
      }
      if (fb) {                                           // v7 A2：要去的顏色手上沒有（或被封）
        const o2 = ATTRS.find(a => a !== plan && a !== attr);
        if (FB === 'other' && can(o2)) { attr = o2; why = 'bluff'; }
        else { attr = plan; why = 'honest'; }
      }
    }
    if (!A2 && seal && attr === seal && plan !== null && plan !== seal) attr = ATTRS.find(a => a !== seal && a !== plan);   // 封色：唬人／讀你落在封住那色＝改出另一色（還是唬）。v7 A2：上面 can 已經把封住的那色算成手上沒有
    if (idx < 0) idx = A2 ? ownIdx(attr, true) : bestIdx(E.hand, attr, true);       // 唬人、讀你絕不出王牌
    if (idx < 0) {                                        // 手上只剩王牌（理論上第 2 步已讓 plan＝王牌那軸）：照實出王牌
      idx = E.hand.findIndex(isAce); plan = attr = aceAxis(E.hand[idx]); why = 'ace'; free = false;
    }
    // 提示分級（新形狀的表才有半指／不露句；教學劇本一律明指）
    const nt = !!(st.hintTable && st.hintTable.own);
    let kind = 'one', not = null;
    if (!sp && nt && (E.half > 0 || E.none > 0) && !(E.plain && st.n >= E.plain)) {   // v6 第 3 段 明指（plainHint）：雜湊照算也不用＝一律明指
      const u = hu('mix'), nn = E.none > 0 ? +E.none : 0, hh = E.half > 0 ? +E.half : 0;
      if (u < nn) kind = 'none';
      else if (u < nn + hh) {
        kind = 'half'; const two = ATTRS.filter(a => a !== plan);
        // v7 A2：半指的第二色（沒被排除的那一色）優先放他手上有的顏色：另外兩色裡只有一色在 S 裡（沒被封）＝排除手上沒有的那一色；兩色都有／都沒有＝照舊用雜湊
        const held = A2 ? two.filter(a => a !== seal && ownIdx(a, false) >= 0) : two;
        not = held.length === 1 ? two.find(a => a !== held[0]) : two[hu('not') < 0.5 ? 0 : 1];
      }
    }
    // v9 對決線（dev/v9/SPEC.md 第 1 節 D1、D3、D10、D11、1-2）。8 個亂數上面已經抽完，這裡一個都不多取；新的抽選一律 hu()（hash01）。
    //   first：第 first.guest 位第 first.hand 手一定照實（原本要讀你／唬人的改回照實），也不掛也可能。
    //   demo（duel.v9demo＝0：這一趟要示範、還沒演）：第 fromHand–toHand 手裡第一個他手上有「剋他舉的那一色」的顏色的手，改出那一色（偷換；why 'bluff'、plan.demo）；演了記第幾手。
    //   舉牌 ri＝他照實時會出的那一張（同色兩張＝星最高的那張；他手牌的格子）。不舉牌的手（提示 none）沒有。
    //   也可能 mi：真的要出的不是舉的那一張＝掛在真的要出的那一張（一定掛）；照舉的出＝照 may.decoy（這一位的機會）掛一張假的，
    //     只掛在這一手本來可能換過去的顏色上（唬人的兩個方向照 beta、讀你那一手照 rel；手上要有那一色的非王牌、沒被封），幾色都行就照「真的偷換會換到哪一色」的同一組機率用 hash 挑。
    //     王牌手、招牌手、耳機第一手、first 那一手、封色角落、劇本：他一定照實＝不掛假的（掛了看得出是假的）。
    //   D10：舉的那張正好是蓋著的那張＝這一手翻開（e.hup＝那一格，view 那一格多 up:true）；蓋著的只可能是也可能那張。
    let ri = -1, mi = -1, demo = false;
    if (st.v9 || st.v9show) {
      const pick = a => (A2 ? ownIdx(a, true) : bestIdx(E.hand, a, true));
      const first = v9On(st, 'duel.first') && E.pos > 0 && E.pos === (v9Num(st, 'duel.first.guest', 0) | 0) && st.n === (v9Num(st, 'duel.first.hand', 0) | 0);
      if (first && free && attr !== plan) { attr = plan; why = 'honest'; fb = null; idx = pick(plan); }
      // 新帳號（duel.v9demo＝還沒演過偷換的那一趟）的第一手：剛學會『剋他』，台上卻一張都沒有＝白教。他改說另一種你剋得動的（手上有的顏色裡，照原本的分數挑）；都沒有＝照舊
      if (first && free && st.v9demo === 0 && A2 && v9On(st, 'duel.first') && !v9Green(st, plan)) {
        const g = ATTRS.filter(a => a !== plan && can(a) && v9Green(st, a)).sort((x, y) => (val[y] == null ? -Infinity : val[y]) - (val[x] == null ? -Infinity : val[x]))[0];
        if (g) { plan = attr = g; why = 'honest'; fb = null; idx = pick(g); if (mv) mv.plan = g; }
      }
      if (v9Raise(st)) {
        if (st.v9demo === 0 && A2 && free && !first && kind === 'one') {
          const to = COUNTER_OF[plan];
          if (st.n >= (v9Num(st, 'duel.demo.fromHand', 2) | 0) && st.n <= (v9Num(st, 'duel.demo.toHand', 4) | 0) && can(to)) { attr = to; idx = pick(to); why = 'bluff'; fb = null; demo = true; st.v9demo = st.n; }
        }
        if (kind !== 'none') {
          ri = attr === plan ? idx : pick(plan);
          if (ri >= 0 && idx !== ri) { if (st.v9show || v9On(st, 'duel.may')) mi = idx; }
          else if (ri >= 0 && A2 && free && !first && v9On(st, 'duel.may')) {
            const p = v9StepAt(v9Get(st, 'duel.may.decoy'), E.pos);
            if (p > 0 && hu('v9may') < p) {
              // 假的掛哪一色（NOTES-DUEL「修正」B2）：照「這一手要是偷換，會換到哪一色」的同一組機率挑，真假才不會從顏色分出來（SPEC 1-2）。
              //   上面那條路一模一樣再算一次權重（不取亂數）：讀你（rhoOf，你上一手有應對才有）→ 剋你照舊那招的那一色；沒讀你的 (1−q) 唬人：被舉的那一色剋的那色 beta、剋舉的那一色的那色 1−beta；
              //   要去的顏色手上沒有＝照 held.fb 的退路（other 換剩下那一色、還是沒有＝照實＝不算）。權重全是 0（這一手根本不會偷換）＝不掛。挑色用 hash（v9pick）
              const W = { c: 0, o: 0, h: 0 }, b = E.beta != null && E.beta < 1 ? +E.beta : 1;
              const put = (t, w) => {
                if (!(w > 0) || t === plan) return;
                if (!can(t)) { const o2 = ATTRS.find(a => a !== plan && a !== t); if (FB === 'other' && can(o2)) t = o2; else return; }
                W[t] += w;
              };
              if (mw) for (const x of mw.W) W[x.to] += x.w;        // v9 換花樣：上面抽的那一份（已經只有手上有的顏色）
              else {
                const pr = rel ? Math.min(1, rhoOf(st, CFG.mercy ? m : 0)) : 0, nb = (1 - pr) * (1 - Math.max(0, Math.min(1, qNowOf(st, mOn))));
                if (pr > 0) put(COUNTER_OF[rel === 'counter' ? COUNTER_OF[plan] : rel === 'mirror' ? plan : BEATS[plan]], pr);
                put(BEATS[plan], nb * b); put(COUNTER_OF[plan], nb * (1 - b));
              }
              const tot = W.c + W.o + W.h;
              if (tot > 0) { let u = hu('v9pick') * tot, to = null; for (const a of ATTRS) { if (!(W[a] > 0)) continue; to = a; if ((u -= W[a]) < 0) break; } mi = pick(to); }
            }
          }
          if (ri >= 0 && Number.isInteger(E.hid) && E.hid === ri) { delete E.hid; E.hup = ri; }
        }
      }
    }
    // 提示句：照劇本；新形狀的表照 pickLine（一趟內盡量不重複）；舊形狀照舊（那色的句子抽一句，不跟上一手同一句）
    let line;
    if (sp && sc.hints[st.n - 1]) line = sc.hints[st.n - 1];
    else if (nt) line = pickLine(st, kind, kind === 'half' ? not : plan, uLine, tellOf(st, attr === plan, ri >= 0 ? E.hand[ri] : null, hu('v9tell')));
    else {
      const lines = (st.hintTable && st.hintTable[plan]) || DEFAULT_HINTS[plan];
      let k = Math.floor(uLine * lines.length);
      const prev = st.last && st.last.hint ? st.last.hint.line : null;
      if (lines.length > 1 && lines[k] === prev) k = (k + 1) % lines.length;
      line = lines[k];
    }
    st.plan = { hint: { attr: plan, line, kind, not }, attr, idx, bluff: attr !== plan, why, mercy: mOn, rel };
    if (fb) st.plan.fb = fb;                              // v7 A2：這手走了退路（read／bluff＝要去的顏色手上沒有、seal＝唯一的顏色被封）；沒走＝不多這個鍵
    if (ri >= 0) { st.plan.ri = ri; if (mi >= 0) st.plan.mi = mi; }   // v9：舉的那張、掛也可能的那張（他手牌的格子；不出引擎，view 只給 eBacks 的第幾格）
    if (demo) st.plan.demo = true;
    if (mv) { st.plan.mk = mv.k; const t = mixTrick(st, plan, attr); if (t) st.plan.trick = t; }   // v9 換花樣：這一手用哪一種說法（量尺看的）、騙的是哪一種（結果句用；揭曉才給）。都不出引擎
    // hand 事件跟 view 一樣：半指／不露不給他打算的那色（attr null）
    lyricStep(st);                                                 // v18 附歌詞本
    events.push({ t: 'hand', n: st.n, hint: { attr: kind === 'one' ? plan : null, line, kind, not }, eHandN: E.hand.length, pile: E.pile.length });
  }

  // 樂歷 Lv 3「開打換一張台上的唱片」（店主 2026-12-23「樂歷 Lv 3 就改成開打換一張台上的唱片」；裁定 dev/v9/build/RULINGS.md 87 起）
  //   每一場對決、丟出第一張之前可以換一次：台上第 i 張放回背包最底下、背包最上面那張補上同一格（跟平常輪流同一套，不取亂數）。他的計畫不看你台上有什麼，換了不影響他；播王牌不佔這一手，播完照樣能換。
  //   duel.tswap＝{left（還能換幾次）, did?:{i, out, in}}；沒有這個獎勵、背包是空的＝沒有這個欄位（狀態一個欄位都不多）。不放進 legalActions（那是「這一手丟哪張」）。
  function canTableSwap(st) { return !!st && !st.over && !!st.deck && isPlain(st.tswap) && (st.tswap.left | 0) > 0 && st.n === 1 && st.p.draw.length > 0; }
  function tableSwap(st, i) {
    if (!canTableSwap(st) || !Number.isInteger(i) || i < 0 || i >= st.p.hand.length || !st.p.hand[i]) return null;
    const P = st.p, out = P.hand[i];
    P.draw.push(t17Off(out)); P.hand[i] = P.draw.shift(); t17Sync(st);
    st.tswap = { left: (st.tswap.left | 0) - 1, did: { i, out: out.id, in: P.hand[i].id } };
    return { t: 'tswap', i, out, card: P.hand[i] };
  }
  // 台上最弱的那一格（最高的屬性幾星；一樣低比三項加起來，再一樣取最左）。沒有＝−1
  function weakOnTable(st) {
    let b = -1, bv = null;
    ((st && st.p && st.p.hand) || []).forEach((c, i) => { if (!c) return; const v = [star(c, topAttr(c)), ATTRS.reduce((n, a) => n + star(c, a), 0)]; if (!bv || v[0] < bv[0] || (v[0] === bv[0] && v[1] < bv[1])) { b = i; bv = v; } });
    return b;
  }
  // 策略（sim、自動打）：最弱那張比背包裡的平均低才換（背包有哪幾張你看得到，只是不知道順序）。回格子｜−1
  function tableSwapPick(st) {
    if (!canTableSwap(st)) return -1;
    const i = weakOnTable(st), D = st.p.draw, avg = D.reduce((n, c) => n + star(c, topAttr(c)), 0) / D.length;
    return i >= 0 && star(st.p.hand[i], topAttr(st.p.hand[i])) < avg - 1e-9 ? i : -1;
  }

  function legalActions(st) {
    if (st.over) return [];
    const out = [];
    st.p.hand.forEach((c, i) => { if (c && !restOf(st, i)) for (const a of ATTRS) out.push({ i, attr: a }); });   // v7 B2：休息中的那張不能出
    if (st.p.ace && !st.p.aceUsed && !st.apexMode) out.push({ ace: true, attr: aceAxis(st.p.ace) });   // 頂點卡試做：王牌不能當唱片丟
    return out;
  }
  function isLegal(st, act) {
    if (!st || st.over || !act) return false;
    if (act.ace) return !st.apexMode && !!st.p.ace && !st.p.aceUsed && (!act.attr || act.attr === aceAxis(st.p.ace));
    if (act.apex && !canApex(st)) return false;                       // {i, attr, apex:true}＝這手先發動王牌
    return Number.isInteger(act.i) && act.i >= 0 && act.i < st.p.hand.length && !!st.p.hand[act.i] && !restOf(st, act.i) && ATTRS.includes(act.attr);
  }
  // v7 B2：手牌第 i 格還要休息幾手（沒有 P.rest＝0＝舊規則）
  function restOf(st, i) { const R = st && st.p && st.p.rest; return Array.isArray(R) ? Math.max(0, R[i] | 0) : 0; }
  // v7 B2：這手出完（act＝剛出的那一步）之後的休息表（純函式；resolveTurn 寫回 P.rest、策略往後看一手用）。回 { rest, back:[回來的格子] }
  //   每過一手，休息中的各少 1；剛放過的那格＝n（王牌不在手牌裡＝只有別張少 1）。防呆：手上還有牌、卻一張都出不了（上場不到 n＋1 張）＝最快回來的那張提前回來（同手數取最左）
  function restStep(rest, hand, i, n) {
    const out = rest.map(x => Math.max(0, (x | 0) - 1)), back = [];
    rest.forEach((x, k) => { if ((x | 0) > 0 && out[k] === 0) back.push(k); });
    if (Number.isInteger(i) && i >= 0 && i < out.length) out[i] = Math.max(0, n | 0);
    if (hand.some(Boolean) && !hand.some((c, k) => c && !out[k])) {
      let b = -1; hand.forEach((c, k) => { if (c && (b < 0 || out[k] < out[b])) b = k; });
      if (b >= 0) { out[b] = 0; back.push(b); }
    }
    return { rest: out, back };
  }
  function actPlay(st, act) {
    if (act.ace) { const a = aceAxis(st.p.ace); return { card: st.p.ace, attr: a, star: pAceStar(st), ace: true }; }   // 第 I 波：安可回來的那張＝6 星
    let card = st.p.hand[act.i];
    if (act.apex && act.pick && fetchOut(st) === act.i) card = st.p.draw.find(c => c.id === act.pick) || card;   // v188：這一步先把背包裡那張換上來（還沒播的時候算）
    const j = duoMate(st, act);
    if (j >= 0) { const m = st.p.hand[j], n = star(m, act.attr), a = star(card, act.attr); return { card, attr: act.attr, star: duoSum(apexOps(st.p.ability.op, st.p.ability.params)[0].params, a, n), ace: false, one: a, mate: { i: j, card: m, star: n } }; }
    return { card, attr: act.attr, star: star(card, act.attr), ace: false };
  }
  // 他那一側：{i, attr}＝他手牌第 i 張；{attr, star, ace}＝假設值（策略估算用）
  function ePlayOf(st, eSide) {
    if (!eSide || !ATTRS.includes(eSide.attr)) return null;
    if (Number.isInteger(eSide.i)) { const c = st.e.hand[eSide.i]; if (!c) return null; return { card: c, attr: eSide.attr, star: eStarOf(c, eSide.attr), ace: isAcePlay(c, eSide.attr) }; }
    return { card: null, attr: eSide.attr, star: eSide.star | 0, ace: !!eSide.ace };
  }

  // 結果預告（純函式）：不變式 resolveTurn 的 clash ＝ preview(st0, act, {i: plan.idx, attr: plan.attr})
  function preview(st, act, eSide) {
    if (!isLegal(st, act)) return null;
    const e = ePlayOf(st, eSide); if (!e) return null;
    const r = outcome(st, actPlay(st, act), e, false, act.apex ? 'on' : undefined);
    const out = { kind: r.kind, toE: r.toE, toP: r.toP, blocked: r.blocked, by: r.by, notes: r.notes };
    if (st.apexMode) { out.heal = r.heal | 0; out.apex = r.apex || null; }
    if (st.p.fac) { out.heal = r.heal | 0; out.fac = r.fac || {}; }   // 第 D 波棒二：回聲望（吸血／拆穿）、這手觸發了哪些派別效果（＝clash 事件的 heal、fac）
    if (r.tags) out.tags = r.tags.map(t => Object.assign({}, t));
    if (r.tag) out.tag = Object.assign({}, r.tag);                    // v8 唱片籤：這一步會生效的籤（＝clash 事件的 tag）
    return out;
  }

  // v7 hitFloor(st, act, e, o) -> 保底傷害（整數）｜null（剋不動）。純函式，畫面與策略共用（dev/v7/build/NOTES.md S1b）。
  //   act＝你這一步（{i, attr}｜{ace:true}｜{i, attr, apex:true}；要是合法的一步）；e＝他那張：{attr（或 a）＝他出的顏色, star?, ace?}。
  //   有 star＝「某色某星」：你這一步剋得到、剋得動＝這手一定扣他的數（星數＋確定生效的配件＋品味，過他的底氣＝preview 的 toE）；剋不到（顏色不對）或剋不動（差 2 星擋下）＝null。
  //   沒 star＝「他某張色背」：他公開牌單裡還沒丟、還沒被拿掉、色背是那色的每一張都算一次（ace 有給＝只算王牌／只算非王牌），回「剋得動的那幾張裡最少扣多少」；一張都剋不動＝null。
  //     o.detail＝回 {n, sure（那色每一張都剋得動）, of（算了幾張）, hit（剋得動幾張）}（n＝null 時照樣回物件）。牌單沒有色背（a1／a2 沒開）＝退回「那一軸還沒丟的每一張」。
  //   不變式（engine.test #48）：他真的出那色那張時，resolveTurn 的 clash.toE ≥ hitFloor（同一個 outcome，不另外算一套）。
  function hitFloor(st, act, e, o) {
    const det = !!(o && o.detail), none = det ? { n: null, sure: false, of: 0, hit: 0 } : null;
    if (!st || st.over || !isLegal(st, act) || !e) return none;
    const a = ATTRS.includes(e.attr) ? e.attr : ATTRS.includes(e.a) ? e.a : null; if (!a) return none;
    const one = (z, ace) => { const r = preview(st, act, { attr: a, star: z, ace: !!ace }); return r && r.kind === 'counter' && !r.blocked ? r.toE : null; };
    if (Number.isInteger(e.star)) { const n = one(e.star, e.ace); return det ? { n, sure: n != null, of: 1, hit: n != null ? 1 : 0 } : n; }
    const E = st.e, gone = E.thrown.map(c => c.id).concat(E.cut || []), left = [];
    for (const x of E.deckPub || []) { const k = gone.indexOf(x.id); if (k >= 0) { gone.splice(k, 1); continue; } left.push(x); }
    const withBack = left.some(x => x.back);
    let n = null, hit = 0, of = 0;
    for (const x of left) {
      const ace = !!x.tier && (TIER_AXIS[x.tier] || topAttr(x)) === a;
      if (withBack ? x.back !== a : (x.tier && !ace)) continue;
      if (e.ace != null && !!e.ace !== ace) continue;
      of++;
      const v = one(ace ? CFG.aceStar : star(x, a), ace);
      if (v != null) { hit++; if (n == null || v < n) n = v; }
    }
    return det ? { n, sure: of > 0 && hit === of, of, hit } : n;
  }

  // v7 backLook(st, act, back) -> 你這一步對他某張色背的結果範圍。純函式，給畫面決定色背底下寫哪個詞、上什麼色（dev/v7/ui/RULINGS.md 第 2 條）。
  //   act＝你這一步（要是合法的一步）；back＝view().eBacks 的一格 {a: 他那色, ace?}（ace 有給＝只算王牌／只算非王牌：王牌跟一般牌同色時要分開算）。
  //   對公開牌單裡那一色還沒丟、沒被拿掉的每一張（跟 hitFloor 同一圈）各套一次 preview（同一個 outcome，不另外算一套）：
  //     toE > toP＝你佔便宜（good）、toP > toE＝你吃虧（bad）、相等＝even。
  //   回 { of 算了幾張, good, bad, even, minE（佔便宜的那幾張裡最少扣他多少；沒有＝null）, maxP（吃虧的那幾張裡最多扣你多少；沒有＝0）,
  //        best／worst＝對你最好／最壞的那一張的結果 {kind, toE, toP, blocked}（照 toE − toP 排；of 0＝null）, rel＝'beat'（你剋他）｜'lose'（他剋你）｜'same' }。
  //   不合法的一步、打完了、沒給顏色＝of 0。蓋著的那格（back.hid；C.v7.backs.hide）＝of 0＋hid:true（不知道）。只看公開資訊（牌單、丟過的、被拿掉的、提示）：不取亂數、不改狀態、不看他這手真正出哪張（engine.test #57）。
  function backLook(st, act, back) {
    const out = { of: 0, good: 0, bad: 0, even: 0, minE: null, maxP: 0, best: null, worst: null, rel: null };
    if (back && back.hid) { out.hid = true; return out; }             // v7 蓋一張：蓋著的那格＝不知道（of 0、rel null、多 hid:true；不看他手上那張是什麼）
    if (!st || st.over || !back || !isLegal(st, act)) return out;
    const a = ATTRS.includes(back.a) ? back.a : ATTRS.includes(back.attr) ? back.attr : null; if (!a) return out;
    const x0 = actPlay(st, act).attr;
    out.rel = BEATS[x0] === a ? 'beat' : BEATS[a] === x0 ? 'lose' : 'same';
    const E = st.e, gone = E.thrown.map(c => c.id).concat(E.cut || []), left = [];
    for (const x of E.deckPub || []) { const k = gone.indexOf(x.id); if (k >= 0) { gone.splice(k, 1); continue; } left.push(x); }
    const withBack = left.some(x => x.back);
    for (const x of left) {
      const ace = !!x.tier && (TIER_AXIS[x.tier] || topAttr(x)) === a;
      if (withBack ? x.back !== a : (x.tier && !ace)) continue;
      if (back.ace != null && !!back.ace !== ace) continue;
      const r = preview(st, act, { attr: a, star: ace ? CFG.aceStar : star(x, a), ace }); if (!r) continue;
      const e = r.toE | 0, q = r.toP | 0, one = { kind: r.kind, toE: e, toP: q, blocked: r.blocked || null };
      out.of++;
      if (e > q) { out.good++; if (out.minE == null || e < out.minE) out.minE = e; }
      else if (q > e) { out.bad++; if (q > out.maxP) out.maxP = q; }
      else out.even++;
      if (!out.best || e - q > out.best.toE - out.best.toP || (e - q === out.best.toE - out.best.toP && e > out.best.toE)) out.best = one;
      if (!out.worst || e - q < out.worst.toE - out.worst.toP || (e - q === out.worst.toE - out.worst.toP && q > out.worst.toP)) out.worst = one;
    }
    return out;
  }

  // ============================================================================================================================
  // v9 對決線「他舉一張，也可能換一張」（dev/v9/SPEC.md 第 1 節；施工筆記 dev/v9/build/NOTES-DUEL.md）：公開盤面、手牌上的詞、聲望條預告。
  //   這幾支只看公開資訊（色背、公開牌單、丟過的、被拿掉的、提示、舉的與掛也可能的是哪一格），不取亂數、不改狀態、不看他這一手真正出哪一張；
  //   結果一律走 preview（＝結算的同一個 outcome），不另外算一套。
  // ============================================================================================================================
  // 這一場舉不舉牌：對決快照裡 duel.raise 開著（要 v7 的 a1 色背＋a2 手上有才出得了；少一個＝沒有東西可以舉）或序章那一場的記號（duel.v9show）。沒有＝現在的規則與畫面
  const V9_POS = ['raise', 'may', 'hideFrom', 'first', 'demo'];   // 對決裡要知道「這一場是第幾位」的那幾條（startDuel 才記 e.pos）
  const v9Raise = st => !!st && (st.v9show === true || (v9On(st, 'duel.raise') && v7On(st, 'a1') && v7On(st, 'a2')));
  // 階梯表（{第幾位起: 值}）：取不超過 d 的最大那個鍵的值；沒有＝0
  function v9StepAt(T, d) {
    let bk = -Infinity, bv = 0;
    if (isPlain(T)) for (const k of Object.keys(T)) { const n = +k; if (Number.isFinite(n) && n <= d && n > bk && typeof T[k] === 'number' && Number.isFinite(T[k])) { bk = n; bv = T[k]; } }
    return bv;
  }
  // 公開牌單一筆的色背：牌單上寫了 back（v7 A1／A2 的場次）照寫的；沒寫（序章那一場）照星數現算，跟 backOf 同一套（王牌＝它自己那一軸；並列用牌的雜湊）
  function pubBack(x) {
    if (!x) return null;
    if (ATTRS.includes(x.back)) return x.back;
    if (x.tier) return TIER_AXIS[x.tier] || topAttr(x);
    return backOf({ id: x.id, c: x.c, o: x.o, h: x.h });
  }
  // 公開盤面：null（這一場不舉牌）｜{ list:[{i, b}], raise, may, as }。
  //   list＝view().eBacks 的每一格（b＝那一格 {a, ace, rev?, up?}｜{hid:true}；i＝他手牌的格子，只在引擎裡用、不出引擎），排法跟 v7 的色背同一套
  //     （經典→冷門→硬蕊、同色王牌排後面、蓋著的那張排最後一格）；打完＝[]。up:true＝原本蓋著、這一手因為被舉而翻開的那一格（D10）。
  //   raise／may＝這一手舉的、掛也可能的是 list 的第幾格（沒有＝null；不舉牌的手兩個都是 null）。公開描述一模一樣的幾格（同色、同是不是王牌、同旗標）一律指最前面那一格（不洩漏他手牌的位置）。
  //   as＝他說要出的顏色（＝提示那一色；不舉牌的手 null）。幾乎一定等於舉的那一格的顏色；例外只有兩種：封色角落（他手上全是被封的那一色，拿其中一張出別的軸）、
  //     序章那一場（舊規則：出那一軸星最大的牌，不一定是它的色背）。詞與預告都照 as 算。
  function v9Pub(st) {
    if (!v9Raise(st)) return null;
    const E = st.e, pl = st.over ? null : st.plan, list = [];
    if (!st.over) {
      const hide = v7Hide(st), mx = Math.max(1, (st.v7 && isPlain(st.v7.backs) ? st.v7.backs.max | 0 : 0) || CFG.enemyHand);
      const hid = hide && Number.isInteger(E.hid) && E.hand[E.hid] ? E.hid : -1, rev = hide && Number.isInteger(E.rev) && E.rev !== hid && E.hand[E.rev] ? E.rev : -1, open = [];
      E.hand.forEach((c, i) => { if (!c || i === hid) return; const b = { a: backOf(c), ace: isAce(c) }; if (i === rev) b.rev = true; open.push({ i, b }); });
      open.sort((x, y) => (ATTRS.indexOf(x.b.a) - ATTRS.indexOf(y.b.a)) || ((x.b.ace ? 1 : 0) - (y.b.ace ? 1 : 0)) || ((x.b.rev ? 1 : 0) - (y.b.rev ? 1 : 0)));
      for (const x of open) if (Number.isInteger(E.hup) && x.i === E.hup) x.b.up = true;
      if (Number.isInteger(E.ban)) for (const x of open) if (banned(E, x.i)) x.b.ban = true;   // v10 封住的那一格（公開；同色兩張靠它分得出來）
      for (const x of (hid >= 0 ? open.slice(0, Math.max(0, mx - 1)).concat([{ i: hid, b: { hid: true } }]) : open.slice(0, mx))) list.push(x);
    }
    const PB = { list, raise: null, may: null, as: null, open: null };
    if (pl && st.apexMode && st.p.apexOn && st.p.apexOn.open && st.p.apexOn.n === st.n && E.hand[pl.idx]) PB.open = { k: v9SlotOf(PB, pl.idx), attr: pl.attr, star: eStarOf(E.hand[pl.idx], pl.attr), ace: isAce(E.hand[pl.idx]) };   // v10：王牌把他真的要出的那張翻開了（公開資訊）
    if (pl && pl.hint && (pl.hint.kind || 'one') !== 'none') {
      if (Number.isInteger(pl.ri)) PB.raise = v9SlotOf(PB, pl.ri);
      if (Number.isInteger(pl.mi)) PB.may = v9SlotOf(PB, pl.mi);
      if (PB.raise != null || PB.may != null) PB.as = pl.hint.attr;
    }
    if (PB.open && PB.raise == null && PB.may == null) { PB.raise = PB.open.k; PB.as = PB.open.attr; }   // v10：他什麼都沒說的那一手也能掀＝翻開的那一格就當他說要出的（詞才有得算）
    return PB;
  }
  // 他手牌第 i 格 → list 的第幾格（公開描述一樣的指最前面那一格）；不在 list 裡＝null
  function v9SlotOf(PB, i) {
    const k = PB.list.findIndex(x => x.i === i); if (k < 0) return null;
    const b = PB.list[k].b; if (b.hid) return k;
    const same = PB.list.findIndex(x => !x.b.hid && x.b.a === b.a && !!x.b.ace === !!b.ace && !!x.b.rev === !!b.rev && !!x.b.up === !!b.up && !!x.b.ban === !!b.ban);
    return same >= 0 ? same : k;
  }
  // 哪一格（'raise'｜'may'｜eBacks 的第幾格｜{a, ace?, as?}｜{hid:true}）→ {a, ace, as}｜{hid:true}｜null。舉的那一格照 PB.as 出，其他格照它自己的顏色出
  function v9Slot(PB, which) {
    const k = which === 'raise' ? (PB.open ? PB.open.k : PB.raise) : which === 'may' ? (PB.open ? null : PB.may) : which;   // v10 掀開了：『raise』＝翻開的那一張（他掛也可能的那張才是真的要出的時候，詞也要在）、沒有『也可能』了
    if (Number.isInteger(k)) {
      const b = PB.list[k] && PB.list[k].b; if (!b) return null;
      if (PB.open) return k === PB.open.k ? { a: b.a, ace: PB.open.ace, as: PB.open.attr, exact: { attr: PB.open.attr, star: PB.open.star, ace: PB.open.ace } } : null;   // v10 掀開了：只剩翻開的那一格有詞（照那一張的星算準），其他格＝他這一手不會出
      return b.hid ? { hid: true } : { a: b.a, ace: !!b.ace, as: k === PB.raise && PB.as ? PB.as : b.a };
    }
    if (isPlain(k)) return k.hid ? { hid: true } : ATTRS.includes(k.a) ? { a: k.a, ace: k.ace == null ? null : !!k.ace, as: ATTRS.includes(k.as) ? k.as : k.a } : null;
    return null;
  }
  // 某一格封套這一手可能是哪幾張（公開資訊；跟 hitFloor／backLook 同一圈）：公開牌單裡還沒丟、沒被拿掉、色背是那一格那色（王牌與一般牌分開）的每一張，照 as 那一色出。
  //   回 [{attr, star, ace}]（preview 的 eSide）。王牌只出它自己那一軸
  function v9Cands(st, slot) {
    if (slot.exact) return [Object.assign({}, slot.exact)];          // v10 掀開了＝就是那一張
    const E = st.e, a = slot.a, as = ATTRS.includes(slot.as) ? slot.as : a, gone = E.thrown.map(c => c.id).concat(E.cut || []), out = [];
    for (const x of E.deckPub || []) {
      const k = gone.indexOf(x.id); if (k >= 0) { gone.splice(k, 1); continue; }
      const ace = !!x.tier;
      if (pubBack(x) !== a || (slot.ace != null && !!slot.ace !== ace) || (ace && as !== a)) continue;
      out.push({ attr: as, star: ace ? CFG.aceStar : star(x, as), ace });
    }
    return out;
  }
  // 蓋著的那一格可能是哪幾張（公開資訊；v7HidDist 的候選）。may＝它掛著也可能：不會是王牌、不會是舉的那一色（beginHand：偷換絕不出王牌、換的一定是另一色）
  function v9HidCands(st, PB, may) {
    const E = st.e, pl = st.plan, on = E.seal && !(E.sealTo > 0 && st.n > E.sealTo) && st.n >= (E.sealFrom | 0);
    const H = v7HidDist({ eBacks: PB.list.map(x => x.b), eThrownIds: E.thrown.map(c => c.id), eCutIds: (E.cut || []).slice(), eDeck: E.deckPub || [],
      hint: pl ? hintView(pl.hint) : null, eSeal: on ? E.seal : null, eMain: E.main || null }) || [];
    let L = may ? H.filter(h => !h.ace && h.a !== PB.as) : H;
    if (!L.length) L = H.length ? H : ATTRS.map(a => ({ a, ace: false }));
    let out = []; for (const h of L) out = out.concat(v9Cands(st, { a: h.a, ace: !!h.ace }));
    return out;
  }
  // 手牌上的詞（D4；歸類照 J-ux 5-4）。v9Word(st, act, which) -> 'win'（剋他）｜'lose'（被剋）｜'tie'（比星）｜'unk'（蓋著，不知道）｜null（沒有詞）。
  //   act＝你這一步（{i, attr}｜{ace:true}｜{i, attr, apex:true}；要是合法的一步：休息中的牌、打完了＝null）；which＝'raise'（預設）｜'may'｜view().eBacks 的第幾格｜一格 {a, ace?, as?}。
  //   那一格可能的每一張都套一次 preview：每一張都剋中（差 2 星剋不動的不算剋中）＝'win'；每一張你都被剋＝'lose'；其餘（同色、剋不動、擋得住、有的剋中有的剋不動）＝'tie'。
  //   這一手沒舉牌（或沒有那一格）＝null。他照舉的出而詞是 'win'＝這一手一定剋中（engine.test #67）
  function v9Word(st, act, which) {
    const PB = v9Pub(st); if (!PB || !st || st.over || !isLegal(st, act)) return null;
    return v9WordOf(st, act, v9Slot(PB, which == null ? 'raise' : which));
  }
  function v9WordOf(st, act, slot) {
    if (!slot) return null;
    if (slot.hid) return 'unk';
    const C = v9Cands(st, slot); if (!C.length) return null;
    let win = true, lose = true;
    for (const e of C) {
      const r = preview(st, act, e); if (!r) return null;
      if (!(r.kind === 'counter' && !r.blocked)) win = false;
      if (!(r.kind === 'countered' && !r.blocked)) lose = false;
    }
    return win ? 'win' : lose ? 'lose' : 'tie';
  }
  // 他說要出 a 這一色的時候，你台上有沒有一張（照最高的屬性，並列都算）一定剋得動他（beginHand 挑第一手用；只看公開牌單）
  function v9Green(st, a) {
    const C = v9Cands(st, { a, ace: false }); if (!C.length) return false;
    return st.p.hand.some((c, i) => c && !restOf(st, i) && ATTRS.some(x => star(c, x) === star(c, topAttr(c)) && C.every(e => { const r = preview(st, { i, attr: x }, e); return !!r && r.kind === 'counter' && !r.blocked; })));
  }
  // 手牌上「寫哪個詞」（2026-12-23 店主「確保老闆有教好」；裁定 RULINGS 103 起）。v9Tag(st, act, which) -> 'win' 剋他｜'hard' 難剋｜'tie' 比星｜'lose' 被剋｜'unk'｜null。
  //   v9Word 的 'tie' 把三件事混在一起（同色、你剋他但差 2 星剋不動、他剋你但剋不動），畫面全寫「比星」＝玩家出了才發現被剋（試玩報告 S31）。這裡照顏色分開：
  //     同色＝'tie'；你這一色剋他那一色：每一張都剋得動＝'win'、有一張剋不動＝'hard'；他那一色剋你：有一張剋得動你＝'lose'（寧可先說）、每一張都剋不動＝'tie'（真的只比星數）。
  //   只換畫面的詞：v9Word、view().words[i].raise／may 的值與意思一個都沒動（量尺、測試照舊讀它們）
  function v9TagOf(st, act, slot) {
    if (!slot) return null;
    if (slot.hid) return 'unk';
    const C = v9Cands(st, slot); if (!C.length || !act) return null;
    const mine = act.ace ? aceAxis(st.p.ace) : act.attr;
    let hit = 0, miss = 0, hurt = 0, same = 0;
    for (const e of C) {
      const r = preview(st, act, e); if (!r) return null;
      if (r.kind === 'counter' && !r.blocked) hit++;
      else if (r.kind === 'countered' && !r.blocked) hurt++;
      else if (BEATS[mine] === e.attr) miss++;
      else same++;
    }
    return hurt ? 'lose' : miss ? 'hard' : same ? 'tie' : hit ? 'win' : null;
  }
  function v9Tag(st, act, which) {
    const PB = v9Pub(st); if (!PB || !st || st.over || !isLegal(st, act)) return null;
    return v9TagOf(st, act, v9Slot(PB, which == null ? 'raise' : which));
  }
  // 聲望條預告（D6）。v9Peek(st, act) -> null（這一場不舉牌、不合法的一步、打完了）｜{ e, p, zero, kill }：
  //   e＝他照舉的出時，你這一步保底：{ hit（舉的那一格可能的每一張裡最少扣他多少；可以是 0）, to（他的聲望條會到哪；不低於 0） }；這一手沒舉牌＝null。
  //   p＝最慘：{ hit（舉的與掛也可能的兩格〔沒舉牌＝他手上每一格〕可能的每一張裡，你最多掉多少聲望；已經算進這一手會回的聲望）, to（你的聲望條會到哪；不低於 0） }。
  //     掛也可能的那一格是蓋著的＝照公開牌單還沒亮過的牌一種一種算（v9HidCands），不看他手上那張。
  //   zero＝最慘那一下你會歸零（寧可多報，不漏報）；kill＝保底就把他打到歸零。
  //   不變式（engine.test #67）：他出的是舉的或掛也可能的那一張時，打完你的聲望 ≥ p.to；他照舉的出時扣他的 ≥ e.hit；你這一手歸零了＝zero 一定是 true。
  function v9Peek(st, act) {
    const PB = v9Pub(st); if (!PB || !st || st.over || !st.plan || !isLegal(st, act)) return null;
    const P = st.p, E = st.e;
    let pre = 0;                                                   // 這一步先發動的輔助牌會回聲望：結算時先回（activateApex）再比
    if (act.apex && canApex(st)) for (const o of apexOps(P.ability.op, P.ability.params)) if (o.op === 'heal') pre += Math.max(0, Math.min(P.max - P.hp - pre, healOf(st, o.params)));
    const hp0 = P.hp + pre, run = C => { let w = null; for (const e of C) { const r = preview(st, act, e); if (!r) continue; const af = Math.min(P.max, hp0 - (r.toP | 0) + (r.heal | 0)); if (w == null || af < w) w = af; } return w; };
    let eOut = null, worst = null;
    const take = w => { if (w != null && (worst == null || w < worst)) worst = w; };
    if (PB.open) {                                                 // v10 掀開了：只有那一張，兩邊都算準
      const e = { attr: PB.open.attr, star: PB.open.star, ace: PB.open.ace }, r = preview(st, act, e), h = r ? r.toE | 0 : 0;
      eOut = { hit: h, to: Math.max(0, E.hp - h) }; take(run([e]));
    } else if (PB.raise != null) {
      // 開場教學的劇本：他照實出的那幾手，預告照他真的那張算（試玩報告 T-09：冷門流第 6 手預告只扣 2，結果扣 5；老闆剛說「照他的 5 顆星扣」）。他沒照實的那一手（異端流第 6 手）照舊，不透露
      const sp = st.script && st.script.plays[st.n - 1], real = sp && (!sp.say || sp.say === sp.attr) && Number.isInteger(st.plan.idx) ? ePlayOf(st, { i: st.plan.idx, attr: st.plan.attr }) : null;
      const C = real ? [real] : v9Cands(st, v9Slot(PB, PB.raise)); let mn = null;
      for (const e of C) { const r = preview(st, act, e); if (r && (mn == null || (r.toE | 0) < mn)) mn = r.toE | 0; }
      eOut = { hit: mn | 0, to: Math.max(0, E.hp - (mn | 0)) };
      take(run(C));
      if (PB.may != null) { const s = v9Slot(PB, PB.may); take(run(s && s.hid ? v9HidCands(st, PB, true) : s ? v9Cands(st, s) : [])); }
    } else {
      PB.list.forEach((x, k) => { if (k === v9SlotOf(PB, x.i)) take(run(x.b.hid ? v9HidCands(st, PB, PB.may === k) : v9Cands(st, v9Slot(PB, k)))); });
    }
    if (worst == null) worst = hp0;
    return { e: eOut, p: { hit: Math.max(0, P.hp - worst), to: Math.max(0, worst) }, zero: worst <= 0, kill: !!eOut && E.hp - eOut.hit <= 0 };
  }

  function resolveTurn(st, act, opts) {
    opts = opts || {};
    if (!isLegal(st, act) || !st.plan) return [];
    { const K = pocketOf(st); delete st.rw17; if (K && K.k === 'rewind' && !K.used) st.rw17 = JSON.stringify(st); }   // v17 倒轉：這一手結算之前先整份記下來
    // v9：揭曉用的公開盤面＝這一手開始時你看到的那一份（view 的 eBacks／raise／may）。要在發動輔助牌之前記：抽牌（deckCut）會拿走他手上的牌、格子會挪（NOTES-DUEL「修正」m1）。H9＝那時他的手牌（認他真的出的是哪一張）
    let PB9 = v9Pub(st), H9 = PB9 ? st.e.hand.slice() : null;
    const P = st.p, E = st.e, p0 = P.hp, events = act.apex ? activateApex(st, act.pick) : [];
    if (act.apex && P.ability && P.ability.v10) { PB9 = v9Pub(st); H9 = PB9 ? E.hand.slice() : null; }   // v10 王牌：掀開、封住、拿走都動到他這一手＝盤面與計畫照用完之後的（畫面本來就分兩步）
    const plan = st.plan;   // 頂點卡試做：先發動（{t:'apex'}）再結算；p0＝這手開打前你的聲望（log 的 heal 用）
    const fp = opts.forcedPlay;
    const eSide = (fp && Number.isInteger(fp.i) && E.hand[fp.i] && ATTRS.includes(fp.attr)) ? { i: fp.i, attr: fp.attr } : { i: plan.idx, attr: plan.attr };
    const pPlay = actPlay(st, act), ePlay = ePlayOf(st, eSide), eCard = ePlay.card, mate = pPlay.mate || null, one = mate ? pPlay.one : pPlay.star;   // v188 mate＝一起出的第二張；one＝你點的那張自己幾星
    // v15 剛洗好的這一手：fx＝真的多了那 1 星（本來就 7 星＝沒多＝不記）；fxKey＝少這 1 星結果就不一樣（比星贏變平手、剋中變難剋…）。要在結算之前算（結算會用掉防塵套這些）
    const fx0 = !act.ace && pPlay.card && pPlay.card.cnd ? pPlay.card.cnd.fx : null, bare17 = t17Off(pPlay.card), up18 = act.ace ? 0 : one - star(bare17, pPlay.attr), lay17 = act.ace ? 0 : one - (isPlain(pPlay.card.m18) ? pPlay.card.m18[pPlay.attr] : star(bare17, pPlay.attr)), fxN = fx0 && Number.isInteger(fx0[pPlay.attr]) ? star(bare17, pPlay.attr) - fx0[pPlay.attr] : 0;   // lay17＝v17 刷子、轉接頭、檯燈這一手另外加的（沒有＝0）
    const fxK = fxN > 0 && !opts.debugOutcome ? outcome(st, Object.assign({}, pPlay, { star: Math.min(FRESH_TOP, fx0[pPlay.attr] + up18) + pPlay.star - one, card: condFxOff(bare17) }), ePlay, false).kind : null;
    const W15 = act.ace ? null : condWear(st, bare17);              // v15 每出一次降一級：先算好這張比完會變怎樣（這一手照現在的星比）；{card 放回背包的那一份｜null＝壞了, h, ev 掉了等級才有}｜null（舊的一趟、切磋、序章）
    let W2 = mate ? condWear(st, t17Off(mate.card)) : null; if (W2 && !W2.card && W15 && !W15.card && P.hand.concat(P.draw).filter(Boolean).length <= 2) W2 = null;   // v188 第二張一樣降一級；最後兩張不會同時壞光
    if (act.ace && P.enc) encFire(st, 'ace');                           // 第 I 波安可：7 星王牌丟出去（那手就算）／留下來的這手打完回來／6 星安可盤用掉
    let r;
    if (opts.debugOutcome) {
      const d = opts.debugOutcome;
      r = { kind: d.kind, toE: d.toE | 0, toP: d.toP | 0, blocked: d.blocked || null, by: d.by || null, notes: [], pStar: pPlay.star };
      if (st.pTag && isPlain(d.tag) && tagOk(d.tag.k)) r.tag = { k: d.tag.k, to: d.tag.to === 'p' ? 'p' : 'e', n: d.tag.n | 0 };   // v8：e2e 造籤生效（數字照給的，不另外算）
    } else r = outcome(st, pPlay, ePlay, true);
    { const cg = P.relics.find(g => g.fx && g.fx.combo);                       // v6 第 4 段 gear2 唱頭放大器：記上一手（有這件才記）
      if (cg) { const pv = P.g2prev, nx = { n: st.n, kind: r.kind };
        if (cg.fx.combo3 > 0) nx.k = r.kind === 'counter' ? (pv && pv.n === st.n - 1 && pv.kind === 'counter' ? (pv.k | 0) + 1 : 1) : 0;   // v7 C4：連剋到這一手是第幾手（有 combo3 才記這一欄）
        P.g2prev = nx; } }
    E.hp -= r.toE; P.hp -= r.toP;
    if (r.heal) P.hp = Math.min(P.max, P.hp + r.heal);                // 頂點卡試做：拆穿回血（扣完聲望後）
    const hint = { attr: plan.hint.attr, line: plan.hint.line, kind: plan.hint.kind || 'one', not: plan.hint.not || null }, bluff = ePlay.attr !== hint.attr;
    const S = st.stats;
    S.hands++; if (act.ace) S.ace++; S.relicNotes += r.notes.length;
    if (r.kind === 'counter') S.counter++; else if (r.kind === 'countered') S.countered++; else if (r.kind === 'tie') S.tie++; else S.mirror++;
    if (r.blocked) { S.blocked++; if (r.by === 'p') S.blockedYou++; }
    if (bluff) { S.bluffs++; if (r.kind !== 'countered') S.caught++; } else S.honest++;
    const sum = { n: st.n, pCard: pPlay.card, pAttr: pPlay.attr, pStar: r.pStar, pBase: pPlay.star, ace: !!act.ace,
      eCard, eAttr: ePlay.attr, eStar: ePlay.star, eAce: ePlay.ace,
      kind: r.kind, toE: r.toE, toP: r.toP, blocked: r.blocked, by: r.by, hint, bluff, notes: r.notes,
      why: plan.why, rel: plan.rel || null };                       // 11-17：why（honest｜bluff｜read｜readHonest｜ace…）、rel（他讀你時看的你上一手應對）給結果句
    if (r.apex && r.apex.op === 'eOne') sum.eStar = r.apex.eStar;   // v188 Z.S.L.O.：他那張翻開就是 1 星（翻開的數字、結果句、紀錄同一個）
    if (fxN > 0) { sum.fx = 1; if (opts.debugOutcome ? !!opts.debugOutcome.fxKey : fxK !== r.kind) sum.fxKey = 1; }   // v15 剛洗好（clash 事件、last、log 都有）；e2e 指定結果的那幾手＝照 debugOutcome.fxKey
    if (!act.ace && Array.isArray(pPlay.card.l18)) { const L = pPlay.card.l18.filter(x => x.d[pPlay.attr]).map(x => ({ k: x.k, g: x.g, n: x.d[pPlay.attr] })); if (L.length) sum.l18 = L; }   // v18 標籤、配件這一手讓這一張多（少）幾星：[{k 哪一種, g 1＝配件, n}]
    if (P.t18 && !act.ace && pPlay.card && st.pTag && tagHas(st.pTag[pPlay.card.id], 'seal')) sum.un = 1;   // v18 未拆封：這一手拆了
    if (W15 && W15.arm) sum.arm = 1;                                // v18 自動回臂：每場第一手不會變舊
    if (lay17 > 0) sum.lay = lay17;                                 // v17 這一手另外加了幾星（刷子、檯燈、轉接頭；結果句、紀錄用）
    if (r.cat) sum.cat = r.cat;                                     // v17 貓幫你擋掉幾點
    if (W15 && W15.slv) sum.slv = 1;                                // v17 換過內袋：這一次沒有變舊
    if (W15 && W15.ev) sum.wear = Object.assign({}, W15.ev);        // v15 這張掉了一級：{from, g, noisy?, n?, fair?, broke?}（clash 事件、last、log 都有；另外一則 {t:'wear'} 事件）
    if (mate) { sum.mate = { id: mate.card.id, i: mate.i, star: mate.star, one }; if (W2 && W2.ev) sum.mate.wear = Object.assign({}, W2.ev); }   // v188 兩張一起出：第二張
    if (r.tieHit) sum.tieHit = 1;
    if (r.guard) sum.guard = r.guard;
    if (st.script) sum.script = true;                               // 教學那場：結果句照舊念關鍵字（duel.js clashText）
    if (bluff && plan.trick) sum.trick = plan.trick;                // v9 換花樣：'switch'＝說跟上一手一樣、其實換了；'again'＝說換了、其實還是上一手那一種（結果句 clashText）
    // v9 對決線：揭曉用的公開盤面 {raise, may（這一手舉的、掛也可能的是 eBacks 的第幾格；沒有＝null）, slot（他真的出的那一格）, demo（示範偷換的那一手才有）}。只進 clash 事件與 last，不進 log。
    //   格子編號一律是這一手開始時 view().eBacks 的編號（發動抽牌拿走他的牌也不挪；被拿走的那一格照樣是 raise／may）
    if (PB9) { sum.v9 = { raise: PB9.raise, may: PB9.may, slot: v9SlotOf(PB9, H9.indexOf(E.hand[eSide.i])) }; if (plan.demo) sum.v9.demo = true; }
    if (st.apexMode) { sum.apex = r.apex || null; if (r.apex && r.apex.hit) S.apexHits = (S.apexHits | 0) + 1; }
    if (P.fac) { sum.fac = Object.assign({}, r.fac || {}); sum.heal = r.heal | 0; }   // 第 D 波棒二：這手觸發了哪些派別效果（{full:1…}；結果行小字在 notes）、回了幾聲望
    if (r.tag) {                                                    // v8 唱片籤這手生效了：{k, to（'e' 扣他的／'p' 扣你的）, n（實際加減；近全新是負的；簽名 0）}；統計 stats.tag
      sum.tag = Object.assign({}, r.tag); if (r.tags) sum.tags = r.tags.map(t => Object.assign({}, t));
      if (S.tag) for (const t of rTags(r)) { S.tag[t.k] = (S.tag[t.k] | 0) + 1; S.tag.n += t.n | 0; }
    }
    st.last = sum;
    // log 每手記打完的聲望（pHp／eHp）：結算「第 n 手被翻盤」直接用，不從 toP／toE 往回推（頂點卡回聲望不在 toP 裡，推回來會造假；審查 A-1）。
    //   heal＝這手你實際回了幾聲望（頂點卡發動＋拆穿回血；有才記）：這手開打前＝pHp＋toP−heal
    const hl = P.hp - p0 + r.toP;
    // 11-17 本場紀錄（recap.js：上一手詳情、這場紀錄）：純加欄位、不取亂數；跟 clash 事件同值。pId／eId（卡）、pStar（含配件加星＝牌桌那個數）、eStar、by、not（半指他說不出的那色）、
    //   rel、notes（結果句的小字；複本）、ace／eAce／script（有才記）、apex（頂點卡試做的旗標下才有）。舊欄位一個不動（hint 照舊是計畫色：畫面只能經 clashText 讀，不能拿來判真假）
    st.log.push(Object.assign({ n: st.n, pAttr: pPlay.attr, eAttr: ePlay.attr, hint: hint.attr, hk: hint.kind, line: hint.line, bluff, why: plan.why, kind: r.kind, toE: r.toE, toP: r.toP, blocked: r.blocked, pHp: P.hp, eHp: E.hp }, hl > 0 ? { heal: hl } : {},
      { pId: pPlay.card ? pPlay.card.id : null, eId: eCard ? eCard.id : null, pStar: r.pStar, eStar: sum.eStar, by: r.by == null ? null : r.by, not: hint.not, rel: plan.rel || null,
        notes: r.notes.map(x => Object.assign({}, x)) },
      act.ace ? { ace: true } : {}, ePlay.ace ? { eAce: true } : {}, st.script ? { script: true } : {},
      st.apexMode ? { apex: r.apex ? Object.assign({}, r.apex) : null } : {}, P.fac ? { fac: Object.assign({}, r.fac || {}) } : {},
      r.tag ? { tag: Object.assign({}, r.tag) } : {}, r.tags ? { tags: r.tags.map(t => Object.assign({}, t)) } : {}, sum.l18 ? { l18: clone(sum.l18) } : {}, sum.arm ? { arm: 1 } : {}, sum.un ? { un: 1 } : {}, sum.trick ? { trick: sum.trick } : {}, sum.fx ? { fx: 1 } : {}, sum.fxKey ? { fxKey: 1 } : {}, sum.wear ? { wear: Object.assign({}, sum.wear) } : {}, sum.lay ? { lay: sum.lay } : {}, sum.cat ? { cat: sum.cat } : {}, sum.slv ? { slv: 1 } : {}, sum.mate ? { mate: Object.assign({}, sum.mate) } : {}, sum.tieHit ? { tieHit: 1 } : {}, sum.guard ? { guard: sum.guard } : {}));
    events.push(Object.assign({ t: 'clash' }, sum, { pHp: P.hp, eHp: E.hp }));
    // v8 唱片籤事件（dev/v8/SPEC.md §2.1）：緊接在 clash 後面。{t:'tag', k, n（實際加減）, to, id（你那張）, hand（第幾手）}
    for (const t of rTags(r)) events.push(Object.assign({ t: 'tag', k: t.k, n: t.n | 0, to: t.to, id: pPlay.card ? pPlay.card.id : null, hand: st.n }, t.cash ? { cash: t.cash } : {}, t.heal ? { heal: t.heal } : {}));
    P.last = pPlay.attr; E.last = ePlay.attr;
    E.thrown.push(eCard); E.hand.splice(eSide.i, 1); st.plan = null;
    if (st.noCap && eCard && !isAce(eCard)) E.pile.push(eCard);        // v9 不限手數：他出掉的也回他的牌堆底、輪到了再抽上來（7 星王牌一場用一次：不回來）
    v7HidCut(E, eSide.i);                                              // v7 蓋一張：蓋著的那格跟著挪（出掉的就是它＝沒有了；沒有這一欄＝什麼都不做）
    if (act.ace) P.aceUsed = true;
    else {
      const two = [{ i: act.i, card: pPlay.card, W: W15 }].concat(mate ? [{ i: mate.i, card: mate.card, W: W2 }] : []);   // v188 兩張一起出＝兩張都放回背包、各補一張
      for (const Q of two) {
        if ((st.wearOn || st.condOn) && P.plays && Q.card) P.plays[Q.card.id] = (P.plays[Q.card.id] | 0) + 1;   // 第 I 波耐聽：非王牌出一次＝1 格
        if (Q.W) { P.cond.h[Q.card.id] = Q.W.h; if (P.t18) { (P.cond.f || (P.cond.f = {}))[Q.card.id] = Q.W.f; if (Q.W.slv) (P.cond.su || (P.cond.su = {}))[Q.card.id] = ((P.cond.su || {})[Q.card.id] | 0) + 1; } if (Q.W.slv) P.cond.s[Q.card.id]--; if (Q.W.ev) events.push(Object.assign({ t: 'wear', id: Q.card.id, i: Q.i }, Q.W.ev)); }   // v15：緊接在 clash（tag）後面、draw 前面。i＝台上第幾格（跟 draw 同一格）
        if (P.t18 && st.pTag && tagHas(st.pTag[Q.card.id], 'seal')) { delete st.pTag[Q.card.id]; (st.opened || (st.opened = [])).push(Q.card.id); events.push({ t: 'unseal', id: Q.card.id, i: Q.i }); }   // v18 未拆封：出過一次就拆了（標籤沒了；打完寫回背包）
        if (st.deck) {                                             // v9 整包輪流：先放回卡池底、再從卡池頂抽一張（卡池空的＝就是它自己回來；不取亂數）
          const back = Q.W ? Q.W.card : condFxOff(t17Off(P.hand[Q.i]));     // v15：放回去的是降過一級的那一份（剛洗好的那 1 星也在這裡拿掉）；壞了＝null＝不放回去。其他原樣
          const tw = back && P.t18 && st.pTag && tagHas(st.pTag[back.id], 'twin') && !(P.twin && P.twin[back.id]);   // v18 雙片裝：第一次出完還有一片，留在台上（一場一次）
          if (tw) { (P.twin || (P.twin = {}))[back.id] = st.n; P.hand[Q.i] = back; }
          else { if (back) P.draw.push(back); P.hand[Q.i] = P.draw.length ? P.draw.shift() : null; }   // 背包沒有了＝那一格空著（台上變少；全部只剩一張時不會壞，見 condWear＝永遠有得出）
          events.push(Object.assign({ t: 'draw', i: Q.i, card: P.hand[Q.i], reshuffled: false }, tw ? { twin: true } : {}));
      } }
      if (!st.deck && !Array.isArray(P.rest)) {
        const kp = st.script && st.script.plays[st.n - 1] && st.script.plays[st.n - 1].keep;
        if (kp) P.draw.unshift(P.hand[act.i]); else P.disc.push(P.hand[act.i]);   // v10 教學：劇本寫 keep 的那一手，剛出的那張馬上回到手上（下一手同一張再出一次）
        const d = pull(st); P.hand[act.i] = d.card;
        events.push({ t: 'draw', i: act.i, card: d.card, reshuffled: d.reshuffled });
      }
    }
    // v7 B2 放過休息：放過的那張留在原位休息 rest.n 手（不進棄牌堆、不補牌、不取亂數）；丟王牌那手別張照樣少 1。事件 {t:'rest', i（剛放過的那格；王牌＝null）, n, back:[這手回來的格子], rest:[每格還剩幾手]}
    if (Array.isArray(P.rest)) {
      const n = Math.max(1, (isPlain(st.v7 && st.v7.rest) ? st.v7.rest.n | 0 : 0) || 2), x = restStep(P.rest, P.hand, act.ace ? null : act.i, n);
      P.rest = x.rest;
      events.push({ t: 'rest', i: act.ace ? null : act.i, n: act.ace ? 0 : n, back: x.back, rest: x.rest.slice() });
    }
    // 第 I 波安可：放在 aceUsed＝true 之後（不然會被蓋回去）、finish 之前（最後一手成立也算＝留到下一場）；hint＝上面的區域變數（st.plan 已清成 null）
    if (P.enc) encoreStep(st, r, pPlay, ePlay, hint, events, opts.debugOutcome || null, hl);
    if (P.apexOn && P.apexOn.stay && P.apexOn.n === st.n) { if (stayUsed(P.ability, r)) P.apexOn.stay = false; else P.apexOn.n = st.n + 1; }   // v10 stay：這一手沒剋中＝下一手照樣有效（不算用掉）
    if (P.hp <= 0 || E.hp <= 0) return finish(st, 'hp', events);
    if (!st.noCap && st.n >= CFG.maxRounds) return finish(st, 'rounds', events);   // v9 不限手數（店主 2026-12-22「取消六手的限制」）：打到有人聲望歸零
    if (!E.hand.length && !E.pile.length) return finish(st, 'pile', events);
    beginHand(st, events);
    return events;
  }
  // 比聲望（FIXLIST 3，店主 2026-11-08 選 1）：比「聲望條剩幾成」＝剩餘聲望÷滿血，高的贏；一樣算你贏。
  //   全引擎只有這一個比法：六手打完、他牌出完、兩邊同一手都 ≤0（負數也照比例比）、策略的終局估值都呼叫它。
  //   交叉相乘，不用浮點：pHp/pMax ≥ eHp/eMax ⇔ pHp·eMax ≥ eHp·pMax（max 一律 > 0）
  function playerAhead(pHp, pMax, eHp, eMax) {
    const pm = pMax > 0 ? pMax : 1, em = eMax > 0 ? eMax : 1;
    return pHp * em >= eHp * pm;
  }
  // 畫面用：聲望條剩幾 %（四捨五入、不顯示負數）
  function hpPct(hp, max) { return Math.max(0, Math.round(100 * hp / (max > 0 ? max : 1))); }
  // 結果句用的一對 %（字串）：整數；整數一樣大但其實分得出高低時（例：你 9/10＝90%、他 28/31≈90.3%）兩邊都改一位小數，畫面上的數字永遠跟勝負一致
  function pctPair(pHp, pMax, eHp, eMax) {
    const p = hpPct(pHp, pMax), e = hpPct(eHp, eMax);
    const exactTie = playerAhead(pHp, pMax, eHp, eMax) && playerAhead(eHp, eMax, pHp, pMax);
    if (p !== e || exactTie || (pHp <= 0 && eHp <= 0)) return { p: String(p), e: String(e) };
    const one = (hp, max) => (Math.max(0, Math.round(1000 * hp / (max > 0 ? max : 1))) / 10).toFixed(1);
    return { p: one(pHp, pMax), e: one(eHp, eMax) };
  }
  // 聲望 ≤0 就輸；兩邊同一手都 ≤0、六手打完、他牌出完 → playerAhead
  function finish(st, by, events) {
    const P = st.p, E = st.e;
    const cmp = playerAhead(P.hp, P.max, E.hp, E.max);
    const win = by === 'hp' ? ((P.hp <= 0 && E.hp <= 0) ? cmp : E.hp <= 0) : cmp;
    st.over = { win, by }; st.plan = null;
    const ov = { t: 'over', win, by, pHp: P.hp, eHp: E.hp, pMax: P.max, eMax: E.max, pPct: hpPct(P.hp, P.max), ePct: hpPct(E.hp, E.max), pct: pctPair(P.hp, P.max, E.hp, E.max) };
    // 第 I 波安可：成立了還沒用到（王牌回來沒再丟／能力回來沒再發動／下一手加成還沒吃）→ 留到下一場（只留一場：留下來的那份不再往下留）
    const Q = P.enc;
    if (Q && !Q.any && Q.src !== 'carry' && (Q.state === 'hit' || Q.state === 'next') && (!st.encNum || st.encNum.carry !== false)) {
      st.over.encCarry = { give: Q.give }; ov.encCarry = { give: Q.give }; st.stats.enc.carryOut = 1;
      if (Q.px && Q.px.at > st.n && Q.px.n > 0) { st.over.encCarry.plus = Q.px.n | 0; ov.encCarry.plus = Q.px.n | 0; }   // v7 A4：最後一手才翻面，「下一手剋中再多扣」還沒吃到＝一起留
      // 修正輪：條件就成立在這最後一手＝這手的 {t:'encore'} 事件與 log 那手多 carry:true（結果句寫「翻面！留到下一位」，不寫「王牌回到手上」）
      if (Q.lit === st.n) { const L = st.log[st.log.length - 1]; if (L && L.enc) L.enc.carry = true; for (const e of events) if (e && e.t === 'encore' && e.n === st.n) e.carry = true; }
    }
    events.push(ov);
    return events;
  }

  function hintView(h) {
    const k = h.kind || 'one';
    if (k === 'half') return { attr: null, line: h.line, kind: k, not: h.not, set: ATTRS.filter(a => a !== h.not) };
    if (k === 'none') return { attr: null, line: h.line, kind: k, not: null, set: ATTRS.slice() };
    return { attr: h.attr, line: h.line, kind: 'one', not: null, set: [h.attr] };
  }
  // 公開資訊（§2.1.5）：提示只給屬性（畫面上不得寫出屬性名）與句子 id；揭曉前不給他出哪張、哪色、有沒有唬人
  function view(st) {
    const P = st.p, E = st.e;
    const aceLive = P.aceUsed ? null : P.ace;
    const pl = st.over ? null : st.plan;
    const out = {
      n: st.n, maxRounds: st.noCap ? Infinity : CFG.maxRounds, over: st.over ? { win: st.over.win, by: st.over.by } : null,
      pHp: P.hp, pMax: P.max, eHp: E.hp, eMax: E.max,
      eId: E.id, eName: E.name, eTitle: E.title, eMain: E.main || null, elite: E.elite, boss: E.boss,
      // honesty：策略用（畫面不寫）。11-17 多 rho（這位的讀心）、rhoNow（這手讀你的機率，放水期望值）、streak、rel（你上一手的應對）、beta、hit
      honesty: { key: E.honesty, q: E.q, qNow: pl ? qNowOf(st) : null, rho: E.rho > 0 ? +E.rho : 0,
        rhoNow: pl ? rhoOf(st, CFG.mercy ? mercyOf(st) * mercyPOf(st) : 0) : null, streak: pl ? streakOf(st) : 0, rel: pl ? relOf(st) : null,
        beta: E.beta != null ? +E.beta : 1, hit: E.hit | 0 },
      // hint：明指 {attr, line, kind:'one', not:null, set:[attr]}；半指 {attr:null, line, kind:'half', not, set:另外兩色}；不露 {attr:null, line, kind:'none', not:null, set:三色}
      hint: pl ? hintView(pl.hint) : null,
      eHandN: E.hand.length, pile: E.pile.length, pileMax: E.deckSize,
      eDeckIds: E.deckIds.slice(), eThrownIds: E.thrown.map(c => c.id),
      hand: P.hand.slice(), pCards: P.hand.filter(Boolean).length + (P.draw || []).length + (P.disc || []).length, pHand: P.hs || CFG.handSize, ace: aceLive, aceCard: P.ace, aceAxis: aceAxis(P.ace), aceUsed: P.aceUsed,
      last: st.last, relics: P.relics.map(r => Object.assign({}, r)), dustUsed: P.dustUsed,
      pAtk: P.atk | 0, pDef: P.def | 0, eAtk: E.atk | 0, eDef: E.def | 0,
      eDeck: (E.deckPub || []).map(x => Object.assign({}, x, { plus: x.plus ? Object.assign({}, x.plus) : null })),
    };
    if (P.hand.some(c => c && c.worn != null)) {           // 第 I 波耐聽：手牌每張帶 worn（聽膩幾層）、ear（現在剩幾格＝開打時減這場出過幾次）
      // 修正棒 11-22：不記耐聽的對決（說情重打、切磋）ear＝null＝畫面不畫「再一次就膩」（出了也不會膩）；聽膩的紅字照畫（星照樣扣）
      out.hand = P.hand.map(c => c && c.worn != null ? Object.assign({}, c, { ear: st.wearOn && P.plays ? Math.max(0, (c.ear | 0) - (P.plays[c.id] | 0)) : null }) : c);
    }
    if (st.deck) out.pool = P.draw.length;                // v9 整包輪流：桌面下的卡池還有幾張（順序不公開）
    if (P.t18) { out.x18 = Object.assign({}, P.t18); const Y = lyricOf(st); if (Y) out.lyric = Y; if (P.twin) out.twin = Object.keys(P.twin); }   // v18：配件的星數怎麼來、附歌詞本這一手看到什麼、雙片裝用過的
    if (P.t17) out.x17 = { pk: pocketOf(st), cat: P.t17.cat | 0, catN: P.t17.catN | 0, on: isPlain(P.t17.on) && P.t17.on.n === st.n ? { add: P.t17.on.add | 0, any: P.t17.on.any ? 1 : 0 } : null };   // v17：口袋裡那樣、貓還能不能擋、這一手台上加幾星
    if (isPlain(st.tswap)) out.tswap = canTableSwap(st) ? st.tswap.left | 0 : 0;   // 樂歷 Lv 3：開打還能換幾張（丟出第一張、換過＝0）
    if (st.lineup) out.lineup = true;                     // 第 I 波上場制：手牌＝上場那幾張（畫面不播滑入、不出洗牌字）
    // v8 唱片籤（dev/v8/SPEC.md §2；有 st.pTag 才給）：tags＝手牌每一格的籤（跟 hand 對齊；沒有＝null）、pTag＝這一場帶籤的那幾張（複本）、lastTag＝上一手生效的籤（{k, to, n}｜null）
    if (st.pTag) {
      out.tags = P.hand.map(c => (c && st.pTag[c.id]) || null);
      out.pTag = Object.assign({}, st.pTag);
      out.lastTag = st.last && st.last.tag ? Object.assign({}, st.last.tag) : null;
    }
    if (Array.isArray(P.rest)) { out.rest = P.hand.map((c, i) => (c ? restOf(st, i) : 0)); out.restN = Math.max(1, (isPlain(st.v7 && st.v7.rest) ? st.v7.rest.n | 0 : 0) || 2); }   // v7 B2：手牌每格還要休息幾手（0＝可以出）、放過一張休息幾手
    if (P.drink) out.drink = { kind: P.drink, pen: P.drinkPen > 0 && !P.drinkHit ? P.drinkPen | 0 : 0 };   // 第 I 波 I-3b：這場喝著哪杯（熱美式／高粱；pen＝高粱那一下還沒扣）
    if (st.apexMode) {                                    // 頂點卡試做：王牌不能當唱片丟（ace＝null；aceCard 照舊），多能力欄
      const A = P.ability, AX = pl ? apexNow(st, false) : null;
      out.ace = null;
      out.apex = { card: P.ace, id: A.id, name: A.name, text: A.text, timing: A.timing, op: A.op, params: clone(A.params || {}), hold: A.hold ? clone(A.hold) : null,
        can: canApex(st), used: !!P.aceUsed, on: P.apexOn ? P.apexOn.n : null, live: AX ? AX.src : null, full: !P.aceUsed && apexFull(st) };
      if (A.lv > 1) out.apex.lv = A.lv;                   // v6 第 3 段王牌養成：Lv2／Lv3（王牌格角標；Lv1 不加鍵）
      out.apexReveal = pl && P.apexOn && P.apexOn.reveal && P.apexOn.n === st.n ? P.apexOn.reveal : null;
      // v6 第 3 段 debuff：拿掉的牌（公開牌單畫刪除線）、封住那色、明指、他的暗手上限（生效那手起才給；策略 guestDist 讀 eSeal）
      if (Array.isArray(E.cut) && E.cut.length) out.eCutIds = E.cut.slice();
      if (E.seal) { const on = !(E.sealTo > 0 && st.n > E.sealTo); out.eSeal = on && st.n >= (E.sealFrom | 0) ? E.seal : null; out.eSealNext = on ? E.seal : null; if (E.sealTo > 0) out.eSealTo = E.sealTo; }
      if (E.plain) out.ePlain = st.n >= E.plain;
      if (E.handCap > 0) out.eHandCap = E.handCap;
      if (A.v10) {                                          // v10：按不下去的原因、A／B 面、他哪一格被封住、翻開的是哪一格
        out.apex.why = apexWhy(st); out.apex.v10 = true; out.apex.short = A.short || '';
        { const h10 = apexOps(A.op, A.params).find(x => x.op === 'heal'), t10 = apexOps(A.op, A.params).find(x => x.params && x.params.stay); if (h10) out.apex.heal = Math.max(0, Math.min(P.max - P.hp, healOf(st, h10.params))); if (t10 && t10.params && t10.params.stay) out.apex.stay = true; const c10 = pl ? apexOps(A.op, A.params).find(x => x.op === 'deckCut') : null; if (c10) out.apex.take = handCutPick(st, c10.params.n | 0).length; }   // 現在播會補回幾點；播到剋中他為止
        if (pl && duoOn(st)) out.apex.duo = P.hand.map((c, i) => (c ? duoMates(st, i, topAttr(c)) : []));   // v188 兩張一起出：台上每一張（照最高的屬性）能配哪幾格，第一個＝預設那張
        if (A.op === 'fetch') out.apex.out = pl && canApex(st) ? fetchOut(st) : -1;      // v188 自己挑一張上台：會換下去的是第幾格
        if (P.enc && P.enc.any) out.apex.side = P.enc.state === 'hit' || P.enc.state === 'done' ? 'B' : 'A';
        const PB = pl ? v9Pub(st) : null;
        if (pl && P.apexOn && P.apexOn.n === st.n && Array.isArray(P.apexOn.cut) && P.apexOn.cut.length) out.apex.cut = P.apexOn.cut.slice();   // 這一手拿走的那幾張（封套那一排留空格；重新整理也在）
        if (pl && Number.isInteger(E.ban)) { out.eBan = PB ? PB.list.findIndex(x => x.i === E.ban) : 0; if (PB && Number.isInteger(E.ban0)) out.eBans = PB.list.map((x, k) => (x.b.ban ? k : -1)).filter(k => k >= 0); }   // eBans＝同一手封了兩張（A 面、B 面連著播）才有
        if (pl && P.apexOn && P.apexOn.open && P.apexOn.n === st.n) { const c = E.hand[pl.idx]; out.eOpen = c ? { k: PB ? v9SlotOf(PB, pl.idx) : null, id: c.id, attr: pl.attr, star: eStarOf(c, pl.attr), ace: isAce(c), real: pl.attr === pl.hint.attr } : null; }
      }
    }
    if (st.g2) {                                          // v6 第 4 段 gear2：開場 debuff（輔助牌關著〔?apex=0〕拿的牌也給；有輔助牌時上面那段已給 eCutIds）；第 1 手多 g2Start 給畫面演
      if (!st.apexMode && Array.isArray(E.cut) && E.cut.length) out.eCutIds = E.cut.slice();
      if (st.n === 1 && Array.isArray(st.g2.start) && st.g2.start.length) out.g2Start = clone(st.g2.start);
    }
    if (P.enc) {                                          // 第 I 波安可（契約 §3）：籤的狀態、這手吃的加成（next）、王牌格寫幾星（aceStar）
      const Q = P.enc;
      out.enc = { when: Q.when, give: Q.give, mode: Q.mode, state: Q.state, from: Q.from, at: Q.at, carry: Q.src === 'carry', lit: Q.lit,
        next: !st.over && Q.state === 'next' && Q.at === st.n ? Q.give : null, aceStar: pAceStar(st) };
      out.aceStar = pAceStar(st);
      // v7 A4（有才給）：n＝這張「下一手剋中多扣」的數字（'hit' 那幾張）、plus＝再發動之外下一手剋中再多扣幾（'again' 那幾張 Lv2 起）、nextPlus＝這一手正吃著那一份、
      //   read＝他想抓你上一手而你剋中也算、via 'read'＝這場的翻面是靠那一條成立的
      if (v7On(st, 'a4')) {
        if (Q.give === 'hit' || Q.give === 'star') out.enc.n = (st.encNum || ENC_NUM)[Q.give] | 0;
        if (Q.plus > 0) out.enc.plus = Q.plus | 0;
        if (encPlus(st) > 0) out.enc.nextPlus = encPlus(st);
        if (Q.read) out.enc.read = true;
        if (Q.via) out.enc.via = Q.via;
      }
    }
    if (P.fac && P.fx) {                                  // 第 D 波棒二三流派：頂欄一字圖示、本派說明（被動＋代價＋這場第二招還剩幾）
      const fx = P.fx, N = P.facN || {};
      out.fac = { tier: P.fac, icon: P.facIcon || null, fx: clone(fx), n: { tie: N.tie | 0, countered: N.countered | 0, lose: N.lose | 0, leech: N.leech | 0, thorn: N.thorn | 0 },
        left: { leech: fx.leech ? Math.max(0, (fx.leechMax | 0) - (N.leech | 0)) : null, thorn: fx.thorn > 0 ? Math.max(0, (fx.thornMax | 0) - (N.thorn | 0)) : null } };
      if (fx.deep > 0 && !st.spar) { const D = deepNow(P); out.fac.deep = { k: D.k, cell: D.cell, per: D.per, hands: D.hands, got: D.got }; if (D.carry) { out.fac.deep.carry = true; out.fac.deep.acc = D.acc; } }   // 棒三派樹深耕：這場記到幾手（跨場＝acc 累積）、打贏多回 got；沒有樹＝不多這個鍵；切磋（活店 duel.spar：打贏不回聲望）不秀
      if (fx.tieHeal > 0) out.fac.n.tieHeal = N.tieHeal | 0;                                                                 //   圈內人用過了沒（每場一次）
    }
    // v7 A1 色背（dev/v7/SPEC.md §2 A1）：他這手手上的牌的主打色 [{a, ace}]，照 經典→冷門→硬蕊 排（同色王牌排後面）、不照手牌位置（不洩漏他出哪一格）；
    //   剩 2 張、1 張照實給（最多 backs.max 張＝暗手上限）；打完＝[]。A2 開著（a1 沒開）不給：策略與畫面只在 a1 開著時看得到色背。沒有快照＝不多這個鍵
    //   蓋一張（backs.hide 1；v7Hide 的註解）：蓋著的那張＝最後一格 {hid:true}（沒有 a、沒有 ace：顏色不出引擎）；其餘照舊排。這一手剛翻開的那格多 rev:true（上一手蓋著的那張；公開資訊）
    // v9 對決線（dev/v9/SPEC.md 第 1 節；有舉牌的場次才給＝v9Raise：duel.raise 開著的對決、序章那一場的記號。沒有＝一個鍵都不多）：
    //   eBacks：同 v7（排法一樣）；原本蓋著、這一手因為被舉而翻開的那一格多 up:true。序章那一場（沒有 v7 快照）也給，三張全亮。
    //   raise／may：這一手他說要出的、掛著也可能的是 eBacks 的第幾格（沒有＝null；不舉牌的手兩個都 null）。只給掛在哪一格，不給真假。
    //   eOut：這一手不會出的那幾格（沒舉、沒掛旗；有舉牌的手才有，否則 null）。
    //   words：手牌每一格（跟 hand 對齊）照預設屬性（最高軸；並列＝對你最好的那一面，多 eq:true，見 wTop）出時的詞 {attr, raise, may, tag, tagMay}（raise／may＝v9Word 的 'win'｜'lose'｜'tie'｜'unk'｜null；tag／tagMay＝畫面寫哪個詞 v9Tag，多一個 'hard' 難剋）；
    //     空格、休息中的牌＝null；這一手沒舉牌＝整個 words 是 null。aceWord＝王牌還能當唱片丟時它的那一組（不能丟＝null）。換屬性、發動輔助牌的詞叫 v9Word 現算。
    const PB9 = v9Pub(st);
    if (PB9) {
      out.eBacks = PB9.list.map(x => Object.assign({}, x.b));
      out.raise = PB9.raise; out.may = PB9.may;
      const flag = PB9.raise != null || PB9.may != null;
      out.eOut = flag ? PB9.list.map((x, k) => k).filter(k => k !== PB9.raise && k !== PB9.may) : null;
      const sr = v9Slot(PB9, 'raise'), sm = v9Slot(PB9, 'may');
      const wd = act => v9Wd(st, act, sr, sm);
      const z10 = st.apexMode && P.ability && P.ability.v10 && sr ? apexNow(st) : null, zOn = !!(z10 && z10.M && z10.M.theirStar);
      out.words = flag ? P.hand.map((c, i) => (c ? v9Cell(st, i, sr, sm, zOn, false) : null)) : null;
      out.aceWord = flag && aceLive && !st.apexMode ? wd({ ace: true, attr: aceAxis(P.ace) }) : null;
    } else if (v7On(st, 'a1')) {
      const mx = Math.max(1, (isPlain(st.v7.backs) ? st.v7.backs.max | 0 : 0) || CFG.enemyHand);
      if (st.over) out.eBacks = [];
      else if (!v7Hide(st)) out.eBacks = v7Backs(E.hand).slice(0, mx);
      else {
        const hid = Number.isInteger(E.hid) && E.hand[E.hid] ? E.hid : -1, rev = Number.isInteger(E.rev) && E.rev !== hid && E.hand[E.rev] ? E.rev : -1, open = [];
        E.hand.forEach((c, i) => { if (!c || i === hid) return; const b = { a: backOf(c), ace: isAce(c) }; if (i === rev) b.rev = true; open.push(b); });
        open.sort((x, y) => (ATTRS.indexOf(x.a) - ATTRS.indexOf(y.a)) || ((x.ace ? 1 : 0) - (y.ace ? 1 : 0)) || ((x.rev ? 1 : 0) - (y.rev ? 1 : 0)));
        out.eBacks = hid >= 0 ? open.slice(0, Math.max(0, mx - 1)).concat([{ hid: true }]) : open.slice(0, mx);
      }
    }
    return out;
  }

  function bestChip(st, attr, o) {
    let best = null, bs = -1;
    if (o && o.ace && !st.apexMode && st.p.ace && !st.p.aceUsed && aceAxis(st.p.ace) === attr) { best = { ace: true, attr }; bs = pAceStar(st); }
    st.p.hand.forEach((c, i) => { if (c && !restOf(st, i) && star(c, attr) > bs) { bs = star(c, attr); best = { i, attr }; } });
    return best;
  }
  // 手牌裡用 attr 出、對上「他這手的提示屬性、他手牌該軸最大星」會被 blocked:'gap' 的那張（最左）；沒有 → null（教學第 5 手的手指）
  //   劇本帶 top（店主 12-10「牌主要是看數據最高的」）：先找 attr 是那張最高軸（並列也算）的最左那張，都沒有才退回最左那張
  function blockedChoice(st, attr) {
    if (!st || st.over || !st.plan || !ATTRS.includes(attr)) return null;
    const h = st.plan.hint.attr, bi = bestIdx(st.e.hand, h, false);
    if (bi < 0) return null;
    const c = st.e.hand[bi], e = { attr: h, star: eStarOf(c, h), ace: isAcePlay(c, h) };
    const top = !!(st.script && st.script.top);
    let fb = null;
    for (let i = 0; i < st.p.hand.length; i++) {
      if (!st.p.hand[i] || restOf(st, i)) continue;
      if (outcome(st, actPlay(st, { i, attr }), e, false).blocked !== 'gap') continue;
      if (!top || topAxes(st.p.hand[i]).includes(attr)) return { i, attr };
      if (!fb) fb = { i, attr };
    }
    return fb;
  }

  // ============================================================================================================================
  // 無限試煉（SPEC 無限試煉 §0–§2）：序章打完＝第 1 位；一輪 5 位（一般 3、菁英、傳說藏家），打到輸為止。
  //   錢、包包、配件、王牌整趟帶著走；商店每輪補貨一次；老闆說情每輪 1 次；聲望帶到下一場、打贏回 3。數字全在 content.trial
  // ============================================================================================================================
  // 試煉階級的部分覆寫（第 D 波棒三；SPEC-D §5.3）：b 疊到 a 上、回新物件（a 不動）。鍵 'add'＝相加（curve.atk.add 疊兩階＝+2）；
  //   值是 {add:n}、現值是數字或沒有＝相加（guestHp:{boss:{add:3}}＝14→17，不是換成物件）；兩邊都是物件＝遞迴；其他＝蓋掉
  const isPlain = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const isAddOnly = v => isPlain(v) && Object.keys(v).length === 1 && Object.prototype.hasOwnProperty.call(v, 'add');
  function addMerge(a, b) {
    const o = Object.assign({}, a);
    for (const k of Object.keys(b || {})) {
      const v = b[k], cur = o[k];
      if (k === 'add') o[k] = round6((+cur || 0) + (+v || 0));
      else if (isAddOnly(v) && !isPlain(cur)) o[k] = round6((+cur || 0) + (+v.add || 0));
      else if (isPlain(v)) o[k] = addMerge(isPlain(cur) ? cur : {}, v);
      else o[k] = v;
    }
    return o;
  }
  const TIER_META = ['name', 'text', 'id'];                       // 階表裡給畫面的鍵（trialCfg 不疊）
  const TRIAL_PASS = 21;                                          // 試煉「過關」＝走到第 21 位（打倒第 20 位傳說藏家；SPEC-D §5.1、R-T4）
  // 開下一階只算從第 1–10 位開局的那一趟（棒三審查：規格 §5.1 原本「中繼點 cpFrom ≤20 也算」——從第 20 位開只打藏家一場，十三階照樣一路開完，
  //   會讀的從第 20 位開 第 0／5／8／10／13 階 93／91／84／65／58%，從頭打 72／60／35／19／3%）。從第 10 位開＝要打第 10–20 位 11 場（菁英、藏家都在）
  const TRIAL_OPEN_FROM = 10;
  // C.trial（沒給的欄位用 TRIAL 預設）；run.tier＞0 時再依序疊 C.trial.tiers[0..tier−1]（第 D 波棒三試煉階級：第 k 階＝前 k 條全部算；addMerge 相對值）。
  //   頂層 guestHpSteps 串接；頂層 add:{healAdd:n}＝out.healAdd 相加（finishFight 打贏回的聲望）。tier 0＝跟改前逐字一樣（沒有 healAdd 鍵）
  function trialCfg(content, tier) {
    const src = (content && content.trial) || {};
    const out = Object.assign({}, TRIAL, src);
    const curve = {};
    for (const k of Object.keys(TRIAL.curve)) curve[k] = typeof TRIAL.curve[k] === 'object' ? Object.assign({}, TRIAL.curve[k], (src.curve || {})[k]) : ((src.curve || {})[k] != null ? src.curve[k] : TRIAL.curve[k]);
    out.curve = curve;
    out.guestHp = Object.assign({}, TRIAL.guestHp, src.guestHp); out.xp = Object.assign({}, TRIAL.xp, src.xp); out.picks = Object.assign({}, TRIAL.picks, src.picks);
    const L = tier > 0 && Array.isArray(out.tiers) ? out.tiers.slice(0, tier | 0) : [];
    for (const ov of L) {
      if (!isPlain(ov)) continue;
      for (const k of Object.keys(ov)) {
        if (TIER_META.includes(k)) continue;
        const v = ov[k];
        if (k === 'curve') { for (const c of Object.keys(isPlain(v) ? v : {})) curve[c] = isPlain(curve[c]) ? addMerge(curve[c], v[c]) : isAddOnly(v[c]) ? round6((+curve[c] || 0) + (+v[c].add || 0)) : v[c]; }
        else if (k === 'guestHpSteps' && Array.isArray(v)) out[k] = (Array.isArray(out[k]) ? out[k] : []).concat(v);
        else if (k === 'add' && isPlain(v)) { for (const a of Object.keys(v)) out[a] = round6((+out[a] || 0) + (+v[a] || 0)); }
        else if (isAddOnly(v) && !isPlain(out[k])) out[k] = round6((+out[k] || 0) + (+v.add || 0));
        else if (isPlain(v) && isPlain(out[k])) out[k] = addMerge(out[k], v);
        else out[k] = v;
      }
    }
    return out;
  }
  // ---------- 試煉階級（第 D 波棒三；SPEC-D §5；存檔 save.trial＝{open, pick, best:{階: 最遠}}；契約 build3/CONTRACT.md）----------
  //   trialTiers(content)＝[{k, name, text}]（k 從 1；畫面的推門那列、過場卡）；trialFix(content, trial)＝讀檔整理（回新物件：open 0…階數、pick 0…open、best 非負整數）；
  //   trialPick(content, trial)＝newRun 的 tier（pick 夾在 0…open）；
  //   trialRecord(content, trial, sum)：一趟結束（sum＝runSummary(run)；第 0 階沒有 sum.tier）→ best[這一階]＝max；在第 open 階走到第 21 位、而且真的打了第 20 位那場
  //     （from ≤20：中繼點從第 50 位開不算）→ open＋1（最多 tiers.length）。回 {trial（新物件；pick 不動）, opened（開了第幾階，0＝沒開）, passed, record（這一階破紀錄）}
  //   v9 對決線（SPEC 1-5）：trialTiers(content, x)，x＝這一趟（run；讀 run.v9）或 v9Of 的快照。半指拿掉（duel.noHalf）的一趟，content.v9.duel.ui.tiers 裡有寫的那幾階換成新的名字與那一行
  //     （鍵＝原本的名字；現在只有「話少」）。沒給 x、沒有快照、noHalf 沒開＝原本的字。階數、順序、效果的鍵都不變（效果在 trialGuest 的 guestV9 換）
  function trialTiers(content, x) {
    const L = trialCfg(content).tiers, S = x && x.v9 ? x : isPlain(x) && isPlain(x.duel) ? { v9: x } : null;
    const U = S && v9On(S, 'duel.noHalf') ? ((((content || {}).v9 || {}).duel || {}).ui || {}).tiers : null;
    return (Array.isArray(L) ? L : []).map((t, i) => { const nm = (t && t.name) || '', ov = isPlain(U) && nm && isPlain(U[nm]) ? U[nm] : null; return { k: i + 1, name: (ov && ov.name) || nm, text: (ov && ov.text) || (t && t.text) || '' }; });
  }
  function trialFix(content, trial) {
    const t = isPlain(trial) ? trial : {}, max = trialTiers(content).length;
    const open = Math.min(max, nonNeg(t.open)), pick = Math.min(open, nonNeg(t.pick)), best = {};
    for (const k of Object.keys(isPlain(t.best) ? t.best : {})) { const n = nonNeg(t.best[k]), kk = +k; if (Number.isInteger(kk) && kk >= 0 && kk <= max && n) best[kk] = n; }
    return Object.assign({}, t, { open, pick, best });
  }
  function trialPick(content, trial) { return trialFix(content, trial).pick; }
  function trialMul(content, k) { return round6(1 + careerCfg(content).lexp.tierMul * nonNeg(k)); }   // 推門那列「樂歷 ×{m}」（＝careerGain 的 tierMul）
  function trialRecord(content, trial, sum) {
    const t = trialFix(content, trial), s = sum || {}, max = trialTiers(content).length;
    const tier = Math.min(max, nonNeg(s.tier)), reached = nonNeg(s.reached), from = s.from > 1 ? s.from | 0 : 1;
    const best = Object.assign({}, t.best), was = best[tier] | 0;
    if (reached > was) best[tier] = reached;
    const passed = reached >= TRIAL_PASS && from < TRIAL_PASS;
    const opened = passed && from <= TRIAL_OPEN_FROM && tier === t.open && t.open < max ? t.open + 1 : 0;   // 開下一階：還要從第 TRIAL_OPEN_FROM 位以前開局（棒三審查）
    return { trial: Object.assign({}, t, { best, open: opened || t.open }), opened, passed, record: reached > was };
  }
  // 第幾位 → 類別（每 5 位：一般 3、菁英、藏家）、第幾輪
  const classAt = pos => POS_CLASSES[((Math.max(1, pos | 0) - 1) % PER_ROUND)];
  const roundOf = pos => Math.ceil(Math.max(1, pos | 0) / PER_ROUND);
  // 客人曲線 V3（../curve/curves.cjs：atkV3f、defV3f、oldQ、oldDiff；聲望固定 12、藏家 14）＋11-16 前期加難（第 1–4 位，見 TRIAL）
  //   v7 B1 一場三下（dev/v7/SPEC.md §2 B1；第 5 個參數 v7＝run.v7 的快照，enemyDef 照 o.v7 給；沒給＝逐字現況）：
  //     聲望：基本值（C.trial.guestHp[類別] 的第 0 階值）換成 v7.arc.hp 那張分段表（菁英比照一般）；試煉階級加的（guestHp {add}）與第 31 位起的補償（guestHpSteps）照舊加在後面。
  //     品味：基本曲線（min(cap, …)＋每 slopeEvery 位 +1）到第 capTo 位封頂 v7.arc.atk.cap，之後每 every 位 +1（第 capTo＋1 位就 +1）；藏家、菁英、試煉階級的加成照舊加在後面。
  //     後段（E3；v7.arc.late，可以不給）：第 late.from 位起聲望／品味每幾位再加、唬人上限與讀你每位再升（各自封頂）；第 from 位以前逐字不動。
  //   v9 對決線（dev/v9/SPEC.md 第 1 節；第 6 個參數 v9＝run.v9 的快照，enemyDef 照 o.v9 給；沒給＝逐字現況）：算完上面那一套之後再照 guestV9 改幾個數（照實率、半指、不舉牌、讀你、聲望）。
  function trialGuest(content, pos, cls, tier, v7, v9) {
    const T = trialCfg(content, tier), K = T.curve, d = Math.max(1, pos | 0);
    const ARC = v7 && v7.rules && v7.rules.b1 === true && isPlain(v7.arc) ? v7.arc : null;
    // v7 S1b 調整用的蓋值（a2 的 held.q／held.rho；沒給＝逐字現況）：照實率曲線（C.trial.curve.q 的鍵）與讀你（curve.read.rho 的鍵）的 v7 值；試煉階級加的差額照舊疊在後面
    const HELD = v7 && v7.rules && v7.rules.a2 === true && isPlain(v7.held) ? v7.held : null;
    const over = (cur, ov, base) => { if (!isPlain(ov)) return cur; const o = Object.assign({}, cur); for (const k of Object.keys(ov)) if (typeof ov[k] === 'number') o[k] = round6(ov[k] + ((+cur[k] || 0) - (+(base || {})[k] || 0))); return o; };
    const K0 = HELD && (isPlain(HELD.q) || isPlain(HELD.rho)) ? trialCfg(content, 0).curve : null;
    cls = POS_CLASSES.includes(cls) ? cls : classAt(d);
    const boss = cls === 'boss', P = K.planner, Q = K0 ? over(K.q, HELD.q, K0.q) : K.q, A = K.atk, D = K.def;
    const planner = d <= P.easyTo ? 'easy' : d <= P.normalTo ? 'normal' : 'hard';
    // v7 E3 後段再變難（arc.late；T11 深度）：第 from 位起（lk＝位−from，0 起算）——hp：聲望每 hpEvery 位 +hpAdd（第 from 位就 +hpAdd）；atk：品味每 atkEvery 位 +atkAdd（同上）；
    //   feint：唬人上限每位 +feintStep、封頂 feintMax；rho：讀你每位 +rhoStep、封頂 rhoMax。沒給 late、from 0、那一項的 Add／Step 是 0＝那一項不動（＝E3 之前逐字）。第 from 位以前一個數字都不動
    const LATE = ARC && isPlain(ARC.late) && (ARC.late.from | 0) > 0 && d >= (ARC.late.from | 0) ? ARC.late : null, lk = LATE ? d - (LATE.from | 0) : 0;
    const lateN = (add, every) => (LATE && (add | 0) > 0 ? (add | 0) * (1 + Math.floor(lk / Math.max(1, every | 0))) : 0);
    const fMax = LATE && +LATE.feintStep > 0 ? Math.max(Q.feintMax, Math.min(+LATE.feintMax || 0, Q.feintMax + (+LATE.feintStep) * (lk + 1))) : Q.feintMax;
    const q = planner === 'easy' ? Q.easy : planner === 'normal' ? Q.normal : 1 - Math.min(fMax, Q.feintBase + Q.feintStep * Math.max(0, d - Q.feintFrom));
    let atk0 = Math.min(A.cap, Math.round(A.rate * Math.max(0, d - A.lateFrom))) + Math.floor(Math.max(0, d - A.slopeFrom) / A.slopeEvery);
    if (ARC && isPlain(ARC.atk)) { const c = ARC.atk.cap | 0, to = Math.max(1, ARC.atk.capTo | 0), ev = Math.max(1, ARC.atk.every | 0); atk0 = d <= to ? Math.min(c, atk0) : c + Math.ceil((d - to) / ev); }
    if (LATE) atk0 += lateN(LATE.atkAdd, LATE.atkEvery);
    const atk = atk0 + (boss ? A.boss : 0) + (A.add | 0)
      + (cls === 'elite' && A.elite ? A.elite | 0 : 0);   // 第 D 波棒三試煉「挑剔」：curve.atk.elite（菁英另加；TRIAL 沒這個鍵＝0）
    const def = Math.min(D.cap, Math.round(D.rate * Math.max(0, d - D.lateFrom))) + (boss ? D.boss : 0) + (D.add | 0);
    // 11-17 讀牌加難（C.trial.curve.read／hintMix；from 0 或沒給＝關）：hard（第 normalTo＋1 位起）照 hard＋step×(位−hardFrom) 封頂 max，之前 normal
    const R = K.read || {}, RH = K0 ? over(R.rho || {}, HELD.rho, (K0.read || {}).rho) : R.rho || {}, M = K.hintMix || {}, HF = M.half || {}, NO = M.none || {}, hard0 = (P.normalTo | 0) + 1;
    const on = R.from > 0 && d >= R.from, hardOf = (o, base) => planner === 'hard' ? Math.min(+o.max || 0, (+o.hard || 0) + (+o.step || 0) * Math.max(0, d - hard0)) : base;
    const rho0 = on ? hardOf(RH, +RH.normal || 0) : 0;
    const rho = on ? (LATE && +LATE.rhoStep > 0 ? Math.max(rho0, Math.min(+LATE.rhoMax || 0, rho0 + (+LATE.rhoStep) * (lk + 1))) : rho0) + (boss ? +RH.boss || 0 : 0) : 0;
    const beta = on && R.beta != null ? Math.max(0, Math.min(1, +R.beta)) : 1;
    const FLIP = v7 && v7.rules && v7.rules.a4 === true && isPlain(v7.flip) && Number.isInteger(v7.flip.readHit) ? v7.flip : null;   // v7 A4：被唬到多扣幾的 v7 值（0＝拿掉；結果句的 feint 小字、老闆 tip_hit 跟著不出）
    const hit = R.from > 0 && R.hit && R.hit.from > 0 && d >= R.hit.from ? Math.max(0, (FLIP ? FLIP.readHit : R.hit.n) | 0) : 0;   // read.from 0＝整條關（含被唬到多扣）
    const half = HF.from > 0 && d >= HF.from ? hardOf(HF, +HF.normal || 0) : 0;
    const none = NO.from > 0 && d >= NO.from ? Math.min(+NO.max || 0, (+NO.base || 0) + (+NO.step || 0) * (d - NO.from)) : 0;
    const r6 = x => Math.round(x * 1e6) / 1e6;
    // 第 C 波客人補償（SPEC-C §5.5；C.trial.guestHpSteps＝[[第幾位起, +n], …]，可多段；沒給或 []＝關）：第 31 位起一般／菁英 12→13、藏家 14→15，之後不再長
    const hpAdd = (Array.isArray(T.guestHpSteps) ? T.guestHpSteps : []).reduce((t, x) => t + (Array.isArray(x) && d >= (x[0] | 0) ? (x[1] | 0) : 0), 0);
    let hp0 = T.guestHp[cls];
    if (ARC && isPlain(ARC.hp)) { const r = v7Step(ARC.hp[boss ? 'boss' : 'normal'], d); if (r) hp0 = (r[1] | 0) + (T.guestHp[cls] - trialCfg(content, 0).guestHp[cls]); }
    if (LATE) hp0 += lateN(LATE.hpAdd, LATE.hpEvery);
    const g = { hp: hp0 + hpAdd, atk: Math.max(0, atk), def: Math.max(0, def), planner, q: r6(q),
      rho: r6(Math.max(0, Math.min(1, rho))), rhoMul: R.streakMul > 0 ? +R.streakMul : 1, rhoCap: R.cap != null ? +R.cap : 0.9, rMercy: R.mercy != null ? +R.mercy : 0.7,
      beta: r6(beta), half: r6(Math.max(0, half)), none: r6(Math.max(0, none)), hit };
    const D9 = v9 && isPlain(v9.duel) && isPlain(v9.duel.rules) ? v9.duel : null;
    return D9 ? guestV9(content, d, cls, tier, v7, D9, g) : g;
  }
  // v9 對決線：各位數的客人數字（trialGuest 最後一步；D9＝run.v9.duel 的快照、g＝照現在那一套算好的這一位）。哪一條規則開著才改哪一個數，一條都沒開＝g 原樣回去。
  //   試煉階級加的差額：g0＝同一位、第 0 階、沒有 v9 的數字（tier 0＝g 自己），「階級加的」＝g − g0，照舊疊在 v9 的值後面。
  //   raise（照實率，E6）：第幾位在 honest 那張表裡（起點＝第 1–5 位）＝表上的值（單一值，不分出招難度）＋階級加的；不在表裡＝照原本的曲線。
  //   noHalf（D2）：half＝0（抽到半指的那一手自動變明指，同一個 uLine）。試煉階級「話少」原本加在半指上的那一份（curve.hintMix.half.hard 的差額）改成他偷換牌的機會多那麼多（照實率減掉；SPEC 1-5）。
  //   noneFrom（D9）：第 hint.noneFrom 位以前沒有不舉牌的手（none＝0）；試煉階級「不說」加的那一份（curve.hintMix.none.base 的差額）從原本那條曲線的起點（第 6 位）就有。第 noneFrom 位起照原本的曲線（含階級加的）。
  //   readFrom（D9）：第 read.from 位以前不讀你（rho 0、beta 1＝唬人只有一個方向）；之後 rho＝min(原本的曲線, start＋step×(位−from))。被唬到多扣（hit）不動。
  //   arc（E9）：聲望＋arc.hpAdd[一般與菁英 normal｜傳說藏家 boss][第幾位]。
  function guestV9(content, d, cls, tier, v7, D9, g) {
    const R9 = D9.rules, r6 = x => Math.round(x * 1e6) / 1e6, num = (o, k) => (isPlain(o) && typeof o[k] === 'number' && Number.isFinite(o[k]) ? o[k] : null);
    const K = trialCfg(content, tier).curve, K0 = tier > 0 ? trialCfg(content, 0).curve : K, g0 = tier > 0 ? trialGuest(content, d, cls, 0, v7) : g;
    const mix = (C, k) => (isPlain(C.hintMix) && isPlain(C.hintMix[k]) ? C.hintMix[k] : {});
    let q = g.q;
    if (R9.raise === true) { const h = num(D9.honest, d); if (h != null) q = h + (g.q - g0.q); }
    if (R9.noHalf === true) {
      const add = (+mix(K, 'half').hard || 0) - (+mix(K0, 'half').hard || 0);
      if (add > 0) q -= add;
      g.half = 0;
    }
    g.q = r6(Math.max(0, Math.min(1, q)));
    if (R9.noneFrom === true) {
      const from = num(D9.hint, 'noneFrom'), NO = mix(K, 'none'), add = (+NO.base || 0) - (+mix(K0, 'none').base || 0);
      if (from != null && d < from) g.none = add > 0 && NO.from > 0 && d >= NO.from ? r6(Math.min(1, add)) : 0;
    }
    if (R9.readFrom === true && isPlain(D9.read) && (D9.read.from | 0) > 0) {
      const from = D9.read.from | 0, st0 = num(D9.read, 'start'), sp = num(D9.read, 'step');
      if (d < from) { g.rho = 0; g.beta = 1; }
      else if (g.rho > 0 && st0 != null) g.rho = r6(Math.max(0, Math.min(g.rho, st0 + (sp || 0) * (d - from))));
    }
    if (R9.arc === true && isPlain(D9.arc) && isPlain(D9.arc.hpAdd)) { const n = num(D9.arc.hpAdd[cls === 'boss' ? 'boss' : 'normal'], d); if (n) g.hp += n | 0; }
    return g;
  }
  // 放水照位數機率（店主 11-16 選 C；C.trial.curve.mercyP）：第 from 位以前 1（每手都放水）；之後 max(min, p0 − step×⌊(位−from)/every⌋)
  //   預設：第 11–15 位 90%、16–20 位 80%…、第 46 位起 20%。放水唬人（qNowOf：落後時少唬）三種出招難度都吃這個機率（主線 11-16「放水前期保留」起 easy 也算）；
  //   出招變鈍（beginHand useMercy）仍只有出招難度有 mercy 的（normal／hard）才有、一樣照這個機率——easy 客人不鈍化，但唬人率照樣逐手照 mercyP 放水
  function mercyPAt(content, pos, tier) {
    const MP = trialCfg(content, tier).curve.mercyP || {}, d = Math.max(1, pos | 0);
    if (!(MP.from > 0) || d < MP.from) return 1;
    const every = MP.every > 0 ? MP.every : 1;
    const p = (MP.p0 != null ? +MP.p0 : 1) - (+MP.step || 0) * Math.floor((d - MP.from) / every);
    return Math.round(Math.max(+MP.min || 0, Math.min(1, p)) * 1e6) / 1e6;
  }
  // 客人稱號（第 A 波 3；舊版 enemyForDepth）：每 titleEvery 位換一次（第 1–2 位 titles[0]、第 3–4 位 titles[1]…），最後一個之後停在最後一個（第 15 位起品味之神）
  function titleAt(content, pos, tier) {
    const T = trialCfg(content, tier), L = Array.isArray(T.titles) ? T.titles : [];
    if (!L.length) return null;
    const every = T.titleEvery > 0 ? T.titleEvery | 0 : 2;
    return L[Math.min(L.length - 1, Math.floor((Math.max(1, pos | 0) - 1) / every))] || null;
  }
  // 要顯示的稱號（來客條、對決他名字旁）：傳說藏家沒有（舊版藏家的稱號就是「傳說藏家」＝他的名字）；跟他的名字一樣（第 3–4 位碰上社團學長）也不顯示 → null
  function guestTitle(content, pos, id, cls, tier) {
    cls = POS_CLASSES.includes(cls) ? cls : classAt(pos);
    if (cls === 'boss') return null;
    const t = titleAt(content, pos, tier), E = content && content.enemies && content.enemies[id];
    return t && !(E && E.name === t) ? t : null;
  }
  // 客人牌組越來越好（curve harness core.cjs bcDeck，V3：加星上限 5）：
  //   三軸總星低於下限 min(13, 3＋⌊0.7×位⌋) 的換成池子裡夠格的（照雜湊排序；王牌不進池）；主軸加 ⌊max(0, 位−3)/3⌋ 星（上限 5，王牌不加）；
  //   藏家帶你們都沒選的那張王牌（run.bossAce）；一般客人第 5 位起帶王牌機率 min(60%, 15%×(位−4))（你沒選的兩張之一）。
  //   加星的卡保留原 id（獎勵、唱片資訊、估星都照 id 找），另加 plus {attr, n}。全部用 run 的雜湊（seedKey#runNo#pos），不碰對決亂數
  const POOL_CACHE = typeof WeakMap === 'function' ? new WeakMap() : null;
  function trialPool(content) {
    const cards = content.cards || {};
    if (POOL_CACHE && POOL_CACHE.has(cards)) return POOL_CACHE.get(cards);
    const p = Object.keys(cards).sort().map(id => cards[id]).filter(c => c && !c.tier);
    if (POOL_CACHE) POOL_CACHE.set(cards, p);
    return p;
  }
  // ---------- 組牌快取（第 B 波 WP2-0；SPEC-B §6.2 第 2 步、定稿 C5）：只改速度、不改結果 ----------
  //   5,045 張下 trialDeck 每次都對整池篩、算雜湊、全排序（×6），radioPool 每次篩整池（×10）。改成：
  //   ① 按 trialDeck 用到的條件（下限 fl、主屬性 M、strict、obAll 退路、M 那軸總星排序、另外兩軸的 lane）預先分桶，快取在 content.cards 物件上
  //      （跟 trialPool 同一個鍵：卡池換物件才重算；卡物件的星數、tier、tune 視為不變——cards-media 只原地寫封面／試聽，不影響）
  //   ② 每次只對要用的桶算雜湊（tag|客人| 的 fnv 狀態算一次、每張只續算自己的 id；同一次呼叫同一張只算一次）、只取需要的前 k 張
  //      （部分選擇；順序照原本的排序鍵：雜湊小的先、同分 id 小的先）
  //   ③ 同一組輸入選出的牌（卡池物件參照）記住：鍵＝客人、tag（seedKey#runNo#位）、M、fl、minPool、mainShare、他原本的牌單；
  //      來客那排一次畫 5 位、shopPolicy 與 startFight 同一位各叫一次 → 第二次起不重選。加星、王牌、複本照舊每次重做（不共用物件）
  //   ④ radioPool：每格（tune）∩ 普通／稀有／獨特 記住，每次只扣包包與架上
  //   API._noCache＝true → 全部走原本的寫法（deckSlow、radioPool 篩整池）；engine.test #26 對照 200 個 seed × 第 1–15 位結果 JSON 相同
  const POOL_INFO = typeof WeakMap === 'function' ? new WeakMap() : null;
  const AXIS_BIT = { c: 1, o: 2, h: 4 };
  const DECK_MEMO_MAX = 512;
  function poolInfo(content) {
    const pool = trialPool(content), cards = content.cards || {};
    let P = POOL_INFO.get(cards);
    if (P && P.pool === pool) return P;
    const n = pool.length, pw = new Array(n), mk = new Array(n), sid = new Array(n);
    for (let i = 0; i < n; i++) {
      const c = pool[i], m = peak(c);
      pw[i] = power(c);
      mk[i] = (star(c, 'c') === m ? 1 : 0) | (star(c, 'o') === m ? 2 : 0) | (star(c, 'h') === m ? 4 : 0);   // 峰值那幾軸（＝isM／lane／topAxes）
      sid[i] = '' + c.id;
    }
    P = { pool, n, pw, mk, sid, bk: new Map(), hv: new Float64Array(n), hg: new Uint32Array(n), gen: 0, memo: new Map() };
    POOL_INFO.set(cards, P);
    return P;
  }
  function poolBucket(P, key, keep) {
    let b = P.bk.get(key);
    if (!b) { b = []; for (let i = 0; i < P.n; i++) if (keep(i)) b.push(i); P.bk.set(key, b); }
    return b;
  }
  function subBucket(P, key, src, keep) {
    let b = P.bk.get(key);
    if (!b) { b = src.filter(keep); P.bk.set(key, b); }
    return b;
  }
  function fnvMore(h, str) { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }   // fnv1a32 接著前綴的狀態算
  function fmix01(h) { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; }   // ＝hash01 的後半
  function deckFast(content, K, base, E, id, tag, fl, M) {
    const P = poolInfo(content), pool = P.pool, pw = P.pw, mk = P.mk;
    const key = id + '\u0001' + tag + '\u0001' + (M || '') + '\u0001' + fl + '\u0001' + K.minPool + '\u0001' + K.mainShare + '\u0001' + (E.deck || []).join('\u0002');
    const hit = P.memo.get(key);
    if (hit) return hit;
    if (++P.gen > 0x3fffffff) { P.hg.fill(0); P.gen = 1; }
    const gen = P.gen, hv = P.hv, hg = P.hg, sid = P.sid, h0 = fnvMore(0x811c9dc5, tag + '|' + id + '|');
    const hOf = i => { if (hg[i] === gen) return hv[i]; const v = fmix01(fnvMore(h0, sid[i])); hv[i] = v; hg[i] = gen; return v; };   // ＝u(id + '|' + c.id)
    const before = (i, j) => { const a = hOf(i), z = hOf(j); return a < z || (a === z && pool[i].id < pool[j].id); };
    // ＝byHash(桶, used) 的前 k 張：桶裡不在 used 的，照（雜湊, id）排序取前 k
    const top = (idx, k, used) => {
      const out = [];
      if (!(k > 0)) return out;
      for (let t = 0; t < idx.length; t++) {
        const i = idx[t];
        if (out.length >= k && !before(i, out[out.length - 1])) continue;
        if (used.has(pool[i].id)) continue;
        let j = out.length; out.push(i);
        while (j > 0 && before(i, out[j - 1])) { out[j] = out[j - 1]; j--; }
        out[j] = i;
        if (out.length > k) out.pop();
      }
      return out;
    };
    const deck = [], used = new Set();
    const put = c => { deck.push(c); used.add(c.id); };
    const ALL = poolBucket(P, 'A', () => true);
    if (!M) {
      let bag = poolBucket(P, 'F' + fl, i => pw[i] >= fl); if (bag.length < K.minPool) bag = ALL;
      for (const c of base) if (power(c) >= fl) put(c);
      if (deck.length < base.length) for (const i of top(bag, base.length - deck.length, used)) put(pool[i]);
    } else {
      const bit = AXIS_BIT[M], isM = c => star(c, M) === peak(c);
      const need = Math.min(base.length, Math.max(0, Math.round((+K.mainShare || 0) * base.length)));
      const keepM = base.filter(c => power(c) >= fl && isM(c)), keepO = base.filter(c => power(c) >= fl && !isM(c));
      for (const c of keepM) put(c);
      for (const c of keepO.slice(0, Math.max(0, base.length - Math.max(need, keepM.length)))) put(c);
      if (keepM.length < need) {
        let mb = poolBucket(P, 'M' + M + fl, i => (mk[i] & bit) && pw[i] >= fl);
        const strict = poolBucket(P, 'S' + M + fl, i => mk[i] === bit && pw[i] >= fl);
        if (strict.length >= K.minPool) mb = strict;
        if (mb.length < K.minPool) {
          let z = P.bk.get('Z' + M);
          if (!z) { z = poolBucket(P, 'm' + M, i => mk[i] & bit).slice().sort((a, b) => pw[b] - pw[a] || (pool[a].id < pool[b].id ? -1 : 1)); P.bk.set('Z' + M, z); }
          mb = z.slice(0, Math.max(K.minPool, mb.length));
        }
        const r = Math.min(need - keepM.length, base.length - deck.length);
        for (const i of top(mb, r, used)) put(pool[i]);
      }
      const others = ATTRS.filter(a => a !== M), first = BEATS[M];
      const ob = poolBucket(P, 'O' + M + fl, i => !(mk[i] & bit) && pw[i] >= fl);
      const allKey = ob.length >= K.minPool ? 'O' + M + fl : 'N' + M;
      const obAll = ob.length >= K.minPool ? ob : poolBucket(P, 'N' + M, i => !(mk[i] & bit));
      const lane = (c, a) => star(c, a) === peak(c);
      for (let guard = 0; deck.length < base.length && guard < 40; guard++) {
        const cnt = a => deck.filter(c => !isM(c) && lane(c, a)).length;
        const order = others.slice().sort((a, z) => cnt(a) - cnt(z) || (a === first ? -1 : z === first ? 1 : 0));
        let got = null;
        for (const a of order) { const i = top(subBucket(P, 'L' + allKey + a, obAll, i => mk[i] & AXIS_BIT[a]), 1, used)[0]; if (i !== undefined) { got = pool[i]; break; } }
        if (!got) { const i = top(obAll, 1, used)[0]; if (i !== undefined) got = pool[i]; else { const k = top(ALL, 1, used)[0]; if (k !== undefined) got = pool[k]; } }
        if (!got) break;
        put(got);
      }
    }
    if (P.memo.size >= DECK_MEMO_MAX) P.memo.clear();
    P.memo.set(key, deck);
    return deck;
  }
  // 原本的寫法（API._noCache 對照用；一行不改，只從 trialDeck 抽出來）
  function deckSlow(content, K, base, id, fl, M, u) {
    const pool = trialPool(content);
    const hv = new Map(), hOf = c => { let v = hv.get(c.id); if (v === undefined) { v = u(id + '|' + c.id); hv.set(c.id, v); } return v; };   // 同一張只算一次雜湊
    const byHash = (arr, used) => arr.filter(c => !used.has(c.id)).map(c => [hOf(c), c]).sort((a, z) => a[0] - z[0] || (a[1].id < z[1].id ? -1 : 1)).map(x => x[1]);
    const deck = [], used = new Set();
    const put = c => { deck.push(c); used.add(c.id); };
    if (!M) {                                                    // 沒給主屬性（直接開打、測試直接呼叫）或 mainShare 0：舊規則一字不改
      let bag = pool.filter(c => power(c) >= fl); if (bag.length < K.minPool) bag = pool;
      for (const c of base) if (power(c) >= fl) put(c);
      if (deck.length < base.length) for (const c of byHash(bag, used)) { if (deck.length >= base.length) break; put(c); }
    } else {
      // 客人主屬性（第 A 波 6，店主問「為何對手都打經典」）：這副牌至少 need＝round(mainShare×張數) 張是 M 那軸最高（並列算）的牌。
      //   ① 他自己夠下限的牌：M 那軸最高的全留；其他的留到「張數 − max(need, 留下的主屬性張數)」為止（照原本順序）
      //   ② 主屬性不夠 need → 從池子補 M 那軸最高、夠下限的（照雜湊；其中「只有 M 最高、不並列」的有 minPool 張以上就只用這些；
      //      夠下限的不到 minPool 張 → 改用 M 那軸最高裡總星最高的 minPool 張）
      //   ③ 剩下的格子補非主屬性的牌：另外兩軸輪流補（張數少的那軸先；一樣多先補 BEATS[M]＝他唬人時出的那軸），池子照雜湊；某軸補不到就用另一軸
      //   池子大多是經典最高的牌（323 張裡經 249、冷 73、硬 61，並列都算），不這樣分，冷門／硬蕊客人換來的牌又會是經典
      const isM = c => star(c, M) === peak(c);
      const need = Math.min(base.length, Math.max(0, Math.round((+K.mainShare || 0) * base.length)));
      const keepM = base.filter(c => power(c) >= fl && isM(c)), keepO = base.filter(c => power(c) >= fl && !isM(c));
      for (const c of keepM) put(c);
      for (const c of keepO.slice(0, Math.max(0, base.length - Math.max(need, keepM.length)))) put(c);
      if (keepM.length < need) {
        let mb = pool.filter(c => isM(c) && power(c) >= fl);
        const strict = mb.filter(c => topAxes(c).length === 1);
        if (strict.length >= K.minPool) mb = strict;
        if (mb.length < K.minPool) mb = pool.filter(isM).sort((a, z) => power(z) - power(a) || (a.id < z.id ? -1 : 1)).slice(0, Math.max(K.minPool, mb.length));
        let k = keepM.length;
        for (const c of byHash(mb, used)) { if (k >= need || deck.length >= base.length) break; put(c); k++; }
      }
      const others = ATTRS.filter(a => a !== M), first = BEATS[M];
      const ob = pool.filter(c => !isM(c) && power(c) >= fl), obAll = ob.length >= K.minPool ? ob : pool.filter(c => !isM(c));
      const lane = (c, a) => star(c, a) === peak(c);
      for (let guard = 0; deck.length < base.length && guard < 40; guard++) {
        const cnt = a => deck.filter(c => !isM(c) && lane(c, a)).length;
        const order = others.slice().sort((a, z) => cnt(a) - cnt(z) || (a === first ? -1 : z === first ? 1 : 0));
        let got = null;
        for (const a of order) { got = byHash(obAll.filter(c => lane(c, a)), used)[0]; if (got) break; }
        if (!got) got = byHash(obAll, used)[0] || byHash(pool, used)[0];
        if (!got) break;
        put(got);
      }
    }
    return deck;
  }
  // ---------- v7 A3 客人牌偏科、照身分配色（dev/v7/SPEC.md §2 A3；數字＝run.v7.decks，content C.v7.decks 的快照；裁定見 dev/v7/build/NOTES.md S1a）----------
  //   牌＝卡池裡「最高軸唯一」的牌，壓成：主打軸＝目標星、其他軸 min(原星, off)。目標星照位數：decks.main＝[到第幾位, 最低, 最高]（0＝之後）；
  //     最低＜最高的那一段，這副牌前 round(mix×張數) 張拿最高（照下面的順序：主打色的先）、其餘最低。不加星（curve.deck 的 buff 不走）：主打星就是目標星。
  //   配色照身分：decks.shapes[客人]＝[主打色幾張, 第二色, 第三色]（藏家 decks.boss）；主打色＝這一位的主屬性（mainAt），第二／第三色哪個是哪個照雜湊 tag|v7sub|客人。
  //   挑哪幾張：每色的池子（最高軸唯一而且是那色）照雜湊 hash01(tag|v7|客人|卡) 排序取前幾張（tag＝seedKey#runNo#位；只用 run 雜湊，不碰任何亂數）；
  //     第 ownTo 位以前，他自己原本的牌（最高軸唯一、顏色對得上）先留。floor false＝不看 C.trial.curve.deck 的總星下限（那條成長線拿掉；
  //     true＝池子只留原卡總星夠下限的，不到 minPool 張就不篩）。
  //   回 {list:[{c: 卡池的卡, a: 主打色, t: 目標星}]（照 主打色→第二色→第三色）, shape, cols}；湊不滿張數＝null（trialDeck 退回舊組法）。
  //   kin（C.v9.duel.rules.kin；2026-12-23，RULINGS 110）：不是藏家的客人，從卡池抽的那幾張（第 ownTo 位以前＝補他自己不夠的；之後＝整副）同一色裡先抽「他會聽的」（content.guestKin[客人] 那幾條，符合一條就算；雜湊順序不變），不夠才抽別的。
  //     只換哪一張、不換星數（星數照樣壓成目標星）＝難度不變。沒有這個開關的一趟（kin 沒給）＝逐字原本的抽法
  //   快取：跟 deckFast 同一個 memo（鍵含整份 decks 設定、客人、tag、主屬性、類別、他原本的牌單）；API._noCache＝每次從 trialPool 重篩（結果一樣）
  const v7DecksOf = V => (V && V.rules && V.rules.a3 === true && isPlain(V.decks) ? V.decks : null);
  const v7NeedBack = V => !!(V && V.rules && (V.rules.a1 === true || V.rules.a2 === true || V.rules.a3 === true));   // 牌上要不要寫 back
  const v7Step = (T, d) => { for (const r of Array.isArray(T) ? T : []) if (Array.isArray(r) && (!r[0] || d <= r[0])) return r; return null; };
  function v7Shape(sh, n) {
    if (Array.isArray(sh) && sh.length === 3 && sh.every(x => Number.isInteger(x) && x >= 0) && sh[0] + sh[1] + sh[2] === n) return sh.slice();
    return n >= 3 ? [n - 2, 1, 1] : [n, 0, 0];                    // 沒列的客人（測試、自訂 content）：主打色 n−2、另外兩色各 1
  }
  const kinHit = (c, F) => F.some(f => isPlain(f) && (!f.g || (Array.isArray(c.genres) ? c.genres : []).some(g => f.g.includes(g))) && (!f.r || f.r.includes(c.region)) && (!f.t || f.t.includes(c.tune)) && (!f.b || f.b.includes(c.bin)) && (!f.y1 || (Number.isInteger(c.year) && c.year <= f.y1)));
  function deckV7(content, D, K, base, id, tag, M, cls, d, fl, kin) {
    const KF = Array.isArray(kin) && kin.length && cls !== 'boss' ? kin : null;
    const n = base.length, P = !API._noCache && POOL_INFO ? poolInfo(content) : null;
    const key = P ? 'v7\u0001' + id + '\u0001' + tag + '\u0001' + M + '\u0001' + cls + '\u0001' + fl + '\u0001' + K.minPool + '\u0001' + JSON.stringify(D) + '\u0001' + base.map(c => c.id).join('\u0002') + (KF ? '\u0001kin' + JSON.stringify(KF) : '') : null;
    if (P) { const hit = P.memo.get(key); if (hit !== undefined) return hit; }
    const shape = v7Shape(cls === 'boss' ? D.boss : (D.shapes || {})[id], n);
    const oth = ATTRS.filter(a => a !== M), sw = hash01(tag + '|v7sub|' + id) < 0.5, cols = [M, sw ? oth[0] : oth[1], sw ? oth[1] : oth[0]];
    const only = (c, a) => star(c, a) === peak(c) && topAxes(c).length === 1;
    const poolOf = a => {
      if (P) {
        const bit = AXIS_BIT[a]; let b = poolBucket(P, 'V' + a, i => P.mk[i] === bit);
        if (D.floor === true) { const f = poolBucket(P, 'V' + a + fl, i => P.mk[i] === bit && P.pw[i] >= fl); if (f.length >= K.minPool) b = f; }
        return b.map(i => P.pool[i]);
      }
      let b = trialPool(content).filter(c => only(c, a));
      if (D.floor === true) { const f = b.filter(c => power(c) >= fl); if (f.length >= K.minPool) b = f; }
      return b;
    };
    const list = [], used = new Set(), own = d <= (D.ownTo | 0);
    for (let k = 0; k < 3; k++) {
      const a = cols[k]; let need = shape[k] | 0;
      if (own) for (const c of base) { if (need <= 0) break; if (!c.tier && !used.has(c.id) && only(c, a)) { list.push({ c, a }); used.add(c.id); need--; } }
      if (need <= 0) continue;
      let cand = poolOf(a).filter(c => !used.has(c.id)).map(c => [hash01(tag + '|v7|' + id + '|' + c.id), c]).sort((x, y) => x[0] - y[0] || (x[1].id < y[1].id ? -1 : 1));
      if (KF) cand = cand.filter(x => kinHit(x[1], KF)).concat(cand.filter(x => !kinHit(x[1], KF)));
      for (let j = 0; j < cand.length && need > 0; j++, need--) { list.push({ c: cand[j][1], a }); used.add(cand[j][1].id); }
    }
    const res = list.length === n ? { list: v7Targets(D, list, d), shape, cols } : null;
    if (P) { if (P.memo.size >= DECK_MEMO_MAX) P.memo.clear(); P.memo.set(key, res); }
    return res;
  }
  // 目標星：這一位那一段 [到第幾位, 最低, 最高]；最低＜最高＝前 round(mix×張數) 張拿最高、其餘最低（照 list 的順序）
  function v7Targets(D, list, d) {
    const n = list.length, row = v7Step(D.main, d) || [0, 5, 5], lo = row[1] | 0, hi = Math.max(lo, row[2] | 0);
    const hiN = hi > lo ? Math.max(0, Math.min(n, Math.round((+D.mix || 0) * n))) : 0;
    list.forEach((x, k) => { x.t = k < hiN ? hi : lo; });
    return list;
  }
  function trialDeck(content, id, pos, o) {
    o = o || {};
    const T = trialCfg(content, o.tier), K = T.curve.deck, d = Math.max(1, pos | 0);
    const E = content.enemies[id]; if (!E) throw new Error('engine: unknown enemy ' + id);
    const cls = POS_CLASSES.includes(o.cls) ? o.cls : classAt(d);
    const base = (E.deck || []).map(x => cardFrom(content, x));
    const tag = String(o.seedKey || 'lab') + '#' + (o.runNo || 1) + '#' + d;
    const u = s => hash01(tag + '|' + s);
    const fl = Math.min(K.floorMax, K.floorBase + Math.floor(K.floorRate * d));
    const M0 = ATTRS.includes(o.main) ? o.main : null, M = M0 && +K.mainShare > 0 ? M0 : null;   // mainShare 0＝主屬性只標示、不改牌組（sim 對照用）
    const pin = Array.isArray(o.deckIds) && o.deckIds.length && o.deckIds.every(x => typeof x === 'string' && cardOf(content, x) && !cardOf(content, x).tier) ? o.deckIds.map(x => cardOf(content, x)) : null;   // run.retryDeck（pinOldDeck）
    // v7 A3（o.v7＝run.v7 的快照，guestDef 給；a3 開著、有主屬性）：偏科牌、照身分配色（deckV7）。其他情況照舊組法。
    //   釘住的重打牌（升版前的舊 run：pinOldDeck 只記卡的 id、照原本的順序）＝牌單照釘的，星數照 A3 壓（顏色＝那張的最高軸，並列照牌的雜湊；目標星照順序）＝跟釘之前同一副
    const A3 = M0 ? v7DecksOf(o.v7) : null;
    const V7D = !A3 ? null : pin ? { list: v7Targets(A3, pin.map(c => ({ c, a: backOf(c) })), d), shape: null, cols: null } : deckV7(content, A3, K, base, id, tag, M0, cls, d, fl, o.kin);
    const deck = V7D ? V7D.list.map(x => x.c) : pin || (API._noCache || !POOL_INFO ? deckSlow(content, K, base, id, fl, M, u) : deckFast(content, K, base, E, id, tag, fl, M));
    const b = V7D ? 0 : Math.floor(Math.max(0, d - K.buffFrom) / K.buffEvery);
    // 每張都是他自己的一份（換來的牌可能跟你包包裡的是同一張唱片：對決狀態裡不共用物件）
    //   加星：加在那張最高那軸（topAttr）；有主屬性時，主屬性那軸也是最高（並列）的牌加在主屬性那軸（「加星偏主屬性」）
    //   v7 A3：壓成 主打軸＝目標星、其他軸 min(原星, off)；寫 back（主打色）。不標 plus（整副都壓過；公開牌單 view.eDeck 的星數就是壓過的星數）
    const out = V7D ? V7D.list.map(x => {
      const c = x.c, y = Object.assign({}, c);
      for (const a of ATTRS) y[a] = a === x.a ? x.t : Math.min(star(c, a), Math.max(1, A3.off | 0));
      y.back = x.a;
      return y;
    }) : deck.map(c => {
      const m = M && star(c, M) === peak(c) ? M : topAttr(c), s0 = star(c, m), nv = b && !c.tier ? Math.min(K.buffCap, Math.max(s0, s0 + b)) : s0;
      return nv === s0 ? Object.assign({}, c) : Object.assign({}, c, { [m]: nv, plus: { attr: m, n: nv - s0 } });
    });
    // v7 色背（A1／A2／A3 任一條開著的一趟；不走 A3 的牌：a3 沒開、沒有主屬性）：每張也寫 back＝最高軸（加星後），並列用牌的雜湊定（backOf）。其他情況不多這個鍵
    const BK = v7NeedBack(o.v7);
    if (BK && !V7D) for (const c of out) c.back = backOf(c);
    let ace = null;
    const aces = content.aces || {};
    if (cls === 'boss') ace = o.bossCard && tierOfApex(content, o.bossCard) ? cardFrom(content, o.bossCard)   // 解鎖制：這一輪的 run.bossCard
      : o.bossAce && aces[o.bossAce] ? cardFrom(content, aces[o.bossAce]) : null;
    else {
      const p = d >= K.aceFrom ? Math.min(K.aceMax, K.aceRate * (d - K.aceFrom + 1)) : 0;
      if (p > 0 && u('ace') < p) {
        const others = TIERS.filter(t => t !== o.playerAce && aces[t]);
        if (others.length) ace = cardFrom(content, aces[others[Math.floor(u('acepick') * others.length) % others.length]]);
      }
    }
    if (BK && ace) ace = Object.assign({}, ace, { back: backOf(ace) });   // 王牌的 back＝它自己那一軸（一份拷貝：不寫到卡池的卡上）
    const res = { deck: out, ace, floor: fl, buff: b, replaced: base.length - deck.filter(c => base.includes(c)).length };
    if (M0) res.main = M0;
    if (V7D && V7D.shape) res.v7 = { shape: V7D.shape.slice(), cols: V7D.cols.slice() };   // v7 A3：這副牌的形狀與三色（[主打色, 第二色, 第三色]）；釘住的牌沒有
    return res;
  }
  // 中繼點：第 10、20、30、50、75、100 位，之後每 50 位（走到就記：advance 到那一位時）
  function checkpointsOf(content) { const T = trialCfg(content); return { list: (T.checkpoints || []).slice().sort((a, b) => a - b), every: T.checkpointEvery | 0 }; }
  function nextCheckpoint(pos, content) {
    const { list, every } = checkpointsOf(content), d = Math.max(1, pos | 0);
    for (const c of list) if (c >= d) return c;
    const last = list.length ? list[list.length - 1] : 0;
    if (!(every > 0)) return null;
    return last + Math.max(1, Math.ceil((d - last) / every)) * every;
  }
  const isCheckpoint = (pos, content) => nextCheckpoint(pos, content) === pos;
  // 離下個中繼點還有幾位（從目前這位往前數、只算在前面的：第 7 位 → 第 10 位還有 3；走到第 10 位 → 下一個第 20 位還有 10）
  function toCheckpoint(run, content) { const p = Math.max(1, run.pos | 0), c = nextCheckpoint(p + 1, content); return c == null ? null : c - p; }

  function econ(content) {
    const e = (content && content.economy) || {};
    return { start: e.start != null ? e.start : ECON.start, win: Object.assign({}, ECON.win, e.win || {}), price: Object.assign({}, ECON.price, e.price || {}),
      bargain: Object.assign({}, ECON.bargain, e.bargain || {}), relicPrice: e.relicPrice != null ? e.relicPrice : ECON.relicPrice,
      sellRate: e.sellRate != null ? e.sellRate : ECON.sellRate,
      stock: e.stock || ECON.stock, featureStock: e.featureStock || ECON.featureStock, relicStock: e.relicStock || ECON.relicStock };
  }
  // v6 第 4 段 gear2（發燒配件 11 件；檔頭 Gear2）：content.gear2.on 不是 true＝新配件哪裡都拿不到（relicOk 擋 g2）、身上的不生效（playerDef）＝跟 0907a571a 逐字
  const g2On = content => !!(content && content.gear2 && content.gear2.on);
  const relicOk = (content, id) => !!(content.relics && content.relics[id]) && content.relics[id].v4 !== false && (!content.relics[id].g2 || g2On(content));
  const g2List = (content, k) => g2On(content) && Array.isArray(content.gear2[k]) ? content.gear2[k] : [];   // 'reward'＝菁英／藏家獎勵池多的、'gear'＝攤位（器材行／倉庫／市集器材／轉蛋）多的
  // 存檔層：gear2 關著（退回開關）＝身上、領獎框、攤位這一格上的新配件拿掉（不壞檔；回 true＝有改）。開著或沒有新配件＝什麼都不改。打到一半的那場照開打時的配件打完
  function fixGear2(run, content) {
    if (!run || typeof run !== 'object' || g2On(content)) return false;
    const isG2 = id => !!(content && content.relics && content.relics[id] && content.relics[id].g2);
    let ch = false;
    if (Array.isArray(run.relics) && run.relics.some(isG2)) { run.relics = run.relics.filter(id => !isG2(id)); ch = true; }
    const p = run.pending;
    if (p && p.type === 'reward' && Array.isArray(p.relics) && p.relics.some(isG2)) {
      p.relics = p.relics.filter(id => !isG2(id)); ch = true;
      if (!p.relics.length) { p.relicDone = true; if (p.need === 'cardOrRelic') p.need = 'card'; }
    }
    // 市集：還沒做過動作的攤（看過一眼回攤位格的 seen、開著沒動的 cur）有新配件＝整格丟掉，下次進攤用關著的 content 照同一把金鑰重抽（＝第 3 段那攤原本的貨）；
    //   做過動作的才逐件拿掉（主線 12-02 複查：倉庫兩件都是新配件時原本會變空攤）
    const g2Cur = c => c && typeof c === 'object' && Array.isArray(c.relics) && c.relics.some(isG2);
    if (p && p.type === 'stall' && p.mode === 'market') {
      if (p.seen && typeof p.seen === 'object') for (const k of Object.keys(p.seen)) if (g2Cur(p.seen[k]) && !(p.acts && p.acts[k] > 0)) { delete p.seen[k]; ch = true; }
      if (g2Cur(p.cur) && !(p.acts && p.acts[p.cur.kind] > 0)) { p.cur = null; ch = true; }
    }
    if (p && g2Cur(p.cur)) { p.cur.relics = p.cur.relics.filter(id => !isG2(id)); ch = true; }
    return ch;
  }
  // 唱片架的進度（配件說明框「再贏 n 位（已加 k／max）」）：身上沒有唱片架（或 gear2 關著）＝null
  function rackView(run, content) {
    const id = ((run && run.relics) || []).find(x => relicOk(content, x) && content.relics[x].fx && content.relics[x].fx.rack > 0);
    if (!id) return null;
    const f = content.relics[id].fx, every = f.rack | 0, max = f.max | 0, k = run.g2rackHp | 0, wins = run.g2rack | 0;
    return { id, every, max, k, wins, left: k >= max ? 0 : every - (wins % every) };
  }
  const cardOf = (content, id) => (content.cards && (content.cards[id] || dupMake(content, id))) || null;   // dupMake＝v17 同一張再來一張（id 後面 ~2）
  const uniq = a => a.filter((x, k) => a.indexOf(x) === k);

  // 第 r 輪的 5 位：一般客人從 C.normals 挑 3 位不重複（先挑上一輪沒來的）、菁英從 C.elites（上一輪沒來的優先）、藏家最後。
  //   種子＝seedKey#runNo#r<輪>（不碰 run.rng：同一天同一趟的客人不管挑哪張王牌都一樣）
  //   沒給 prev（jumpTo）：從第 1 輪往上逐輪算（迴圈，不遞迴；跳到第 50000 位也不會爆堆疊），結果跟一輪一輪 advance 一樣
  function roundOrder(content, seedKey, runNo, r, prev) {
    if (r > 1 && !prev) { let o = null; for (let k = 1; k < r; k++) o = roundOne(content, seedKey, runNo, k, o); prev = o; }
    return roundOne(content, seedKey, runNo, r, prev);
  }
  function roundOne(content, seedKey, runNo, r, prev) {
    const N = content.normals || [], EL = content.elites || [], B = content.boss || 'boss';
    prev = prev || [];
    const st = { rng: fnv1a32(String(seedKey) + '#' + runNo + '#r' + r) || 1 };
    const sh = shuffle(N.slice(), st), fresh = sh.filter(x => !prev.includes(x)), seen = sh.filter(x => prev.includes(x));
    const normals = fresh.concat(seen).slice(0, PER_ROUND - 2);
    const eFresh = EL.filter(x => !prev.includes(x)), ePool = eFresh.length ? eFresh : EL;
    const elite = ePool.length ? ePool[Math.floor(rng(st) * ePool.length)] : null;
    return normals.concat([elite, B]).filter(Boolean);
  }
  // 客人主屬性（第 A 波 6，店主 11-16）：同一輪 5 位三種都有——一般 3 位各一（經／冷／硬的排列裡挑「跟他原本那副牌的主屬性對上最多」的那個，
  //   一樣多照雜湊 seedKey#runNo#main#輪）；菁英、藏家照種子輪：k＝雜湊 seedKey#runNo#mainrot（0–2），菁英 ATTRS[(k＋輪)%3]、藏家 ATTRS[(k＋輪＋1)%3]
  //   （同一輪兩位不同色，每三輪各色各輪到一次）。不碰 run.rng；同一天同一趟不管挑哪張王牌都一樣
  const PERMS = [['c', 'o', 'h'], ['c', 'h', 'o'], ['o', 'c', 'h'], ['o', 'h', 'c'], ['h', 'c', 'o'], ['h', 'o', 'c']];
  function naturalMain(content, id) {
    const E = content && content.enemies && content.enemies[id];
    return E ? deckMain((E.deck || []).map(x => cardOf(content, x)).filter(Boolean), E.taste) : null;
  }
  function roundMains(content, seedKey, runNo, r, order) {
    r = Math.max(1, r | 0);
    order = Array.isArray(order) ? order : roundOrder(content, seedKey, runNo, r, null);
    const tag = String(seedKey || 'lab') + '#' + (runNo || 1), out = order.map(() => null);
    const nIdx = order.map((id, i) => POS_CLASSES[i] === 'normal' ? i : -1).filter(i => i >= 0);
    const nat = nIdx.map(i => naturalMain(content, order[i]));
    let best = PERMS[0], bs = -1, bh = 2;
    for (const p of PERMS) {
      const s = nIdx.reduce((t, i, k) => t + (nat[k] === p[k % 3] ? 1 : 0), 0), h = hash01(tag + '#main#' + r + '#' + p.join(''));
      if (s > bs || (s === bs && h < bh)) { best = p; bs = s; bh = h; }
    }
    nIdx.forEach((i, k) => { out[i] = best[k % 3]; });
    const k0 = Math.floor(hash01(tag + '#mainrot') * 3) % 3;
    order.forEach((id, i) => { if (POS_CLASSES[i] === 'elite') out[i] = ATTRS[(k0 + r) % 3]; else if (POS_CLASSES[i] === 'boss') out[i] = ATTRS[(k0 + r + 1) % 3]; });
    return out;
  }
  // 第 pos 位客人的主屬性（這一輪＝run.order；別輪照 roundOrder 算）
  function mainAt(run, content, pos) {
    if (!run) return null;
    const d = Math.max(1, pos | 0), r = roundOf(d), i = (d - 1) % PER_ROUND;
    const order = r === run.round && Array.isArray(run.order) ? run.order : roundOrder(content, run.seedKey, run.runNo, r, null);
    return roundMains(content, run.seedKey, run.runNo, r, order)[i] || null;
  }

  // 種子（SPEC 從唱片櫃挑牌開局 §0、§1 裁定 3）：卡存在、不是頂點卡（頂點卡只能放王牌格）
  function canSeed(content, id) { const c = typeof id === 'string' ? cardOf(content, id) : null; return !!c && !c.tier; }
  //   max＝這一趟的種子格（第 D 波樂歷 Lv12 起 4；SPEC-D §2.4）；沒給＝CFG.seedMax（3）
  function seedsOf(content, ids, max) {
    const m = Number.isInteger(max) && max > 0 ? max : CFG.seedMax;
    return (Array.isArray(ids) ? ids : []).filter((id, k, a) => canSeed(content, id) && a.indexOf(id) === k).slice(0, m);
  }
  // 這一趟藏家帶哪張王牌（＝newRun 的 run.bossAce：run.rng 的第一個亂數；存檔遷移用它補「打倒藏家拿到的王牌」）
  function bossAceFor(seedKey, runNo, ace) {
    ace = TIERS.includes(ace) ? ace : 'hall';
    const st = { rng: fnv1a32(String(seedKey || 'lab') + '#' + (runNo || 1)) || 1 };
    return pickOne(TIERS.filter(t => t !== ace), st);
  }
  // ---------- 流派與頂點卡解鎖（店主 11-16：「流派的頂點卡要透過遊戲蒐集才能解鎖」；scratchpad v5/unlock） ----------
  //   引擎不碰存檔：「擁有」由畫面傳（owned＝ownedFn 三種形狀）。解鎖順序＝被剋鏈：流亡剋殿堂、殿堂剋異端、異端剋流亡（冷剋經、經剋硬、硬剋冷）
  const TIER_BEATS = { pearl: 'hall', hall: 'heresy', heresy: 'pearl' };
  function unlockChain(start) { const s = TIERS.includes(start) ? start : 'hall'; return [s, TIER_BEATS[s], TIER_BEATS[TIER_BEATS[s]]]; }
  // v6 第 3 段開局 5 張（店主 12-01）：老闆送的那組＝content.gifts[tier]＋（assist 開著）assist.gift5[tier]；沒開＝content.gifts 逐字（四張）
  function giftsOf(content, tier) {
    const G = ((content.gifts || {})[tier] || []).slice(), S = assistCfg(content), x = S && S.gift5 ? S.gift5[tier] : null;
    if (typeof x === 'string' && cardOf(content, x) && !G.includes(x)) G.push(x);
    return G;
  }
  function tierOfApex(content, id) { const c = typeof id === 'string' ? cardOf(content, id) : null; return c && TIERS.includes(c.tier) ? c.tier : null; }
  // 頂點卡：三派預設（content.aces）＋試做名單（content.apexTrial）；照 TIERS、名單順序、不重複；卡要存在、tier 要對
  function apexCards(content, tier) {
    const out = [];
    for (const t of TIERS) {
      if (tier && t !== tier) continue;
      for (const id of [(content.aces || {})[t]].concat(apexList(content, t).map(e => e && e.card))) if (id && tierOfApex(content, id) === t && !out.includes(id)) out.push(id);
    }
    return out;
  }
  // 已解鎖的派：擁有那一派任一張頂點卡；o.start（初始流派／目前在玩的那派；舊存檔＝save.lastAce）一定算。照 TIERS 順序
  function unlockedTiers(content, owned, o) {
    const has = ownedFn(owned), st = o && o.start;
    return TIERS.filter(t => t === st || apexCards(content, t).some(id => has(id)));
  }
  // 擁有的頂點卡（?apex=1 挑王牌能挑的）：owned 裡的頂點卡＋已解鎖各派預設那張（解鎖的派至少有預設那張：舊存檔的初始派只「認識」也算）
  //   o.tiers＝已解鎖的派（沒給＝unlockedTiers(content, owned, o)）
  function ownedApex(content, owned, o) {
    const has = ownedFn(owned), tiers = o && Array.isArray(o.tiers) ? o.tiers : unlockedTiers(content, owned, o);
    const S = assistCfg(content), all = !!S && !S.trial;   // v6 第 3 段出貨：解鎖的派，出貨名單那幾張（預設＋debuff）一開始就都能挑（不用打藏家收）
    const def = TIERS.filter(t => tiers.includes(t)).flatMap(t => all ? apexList(content, t).map(e => e && e.card) : [(content.aces || {})[t]]).filter(Boolean);
    return apexCards(content).filter(id => all ? def.includes(id) : has(id) || def.includes(id));   // 出貨：只有名單裡的（打倒藏家收到的 Filth 之類＝不在名單、挑不了，不列）
  }
  // 下一個要解鎖的派：還鎖著、而且被某個已解鎖的派剋的那一派（解鎖 1 派 → 它剋的那派；2 派 → 剩下那派；0 或 3 派 → null）
  function nextUnlock(tiers) {
    const u = (tiers || []).filter(t => TIERS.includes(t));
    return u.length ? (TIERS.find(t => !u.includes(t) && u.some(x => TIER_BEATS[x] === t)) || null) : null;
  }
  // 舊存檔（解鎖制以前，BRIEF 第 6 條）：已解鎖＝save.lastAce ∪ 唱片櫃擁有頂點卡的派；擁有的試做卡＝唱片櫃擁有的（只「認識」的不算）。
  //   own＝要補記成擁有的：lastAce 那派預設那張（src 'start'；之後換到別派，初始派也不會鎖回去）。畫面每次載入都可以跑（新規則的存檔 own 永遠是空的）
  function unlockMigrate(content, owned, lastAce) {
    const has = ownedFn(owned), st = TIERS.includes(lastAce) ? lastAce : null;
    const tiers = unlockedTiers(content, has, { start: st }), def = st ? (content.aces || {})[st] : null;
    return { tiers, apex: ownedApex(content, has, { tiers }), own: def && cardOf(content, def) && !has(def) ? [def] : [] };
  }
  // run 的解鎖狀態＝開局快照（run.unlock）＋這一趟收到的（run.acesWon）＋這次的王牌那派；沒有 run.unlock＝三派都開（舊行為）
  function unlockTiersOf(run, content) {
    const U = run && run.unlock;
    if (!U) return TIERS.slice();
    const got = (run.acesWon || []).map(id => tierOfApex(content, id));
    return TIERS.filter(t => (U.tiers || []).includes(t) || got.includes(t) || t === run.ace);
  }
  // run 擁有的頂點卡：快照（旗標關＝null：只算各派預設）＋這一趟收到的＋已解鎖各派預設那張
  function ownedApexOf(run, content) {
    const U = run && run.unlock, tiers = unlockTiersOf(run, content);
    if (!U) return apexCards(content).filter(id => tiers.includes(tierOfApex(content, id)));
    const has = new Set([].concat(Array.isArray(U.apex) ? U.apex : [], run.acesWon || []));
    return ownedApex(content, id => has.has(id), { tiers });
  }
  // 換王牌能換的：已解鎖的派；旗標開（run.unlock.apex 是陣列）＝擁有的頂點卡（旗標關＝null：每派只有預設那張）
  function aceChoices(run, content) {
    const U = run && run.unlock;
    return { tiers: unlockTiersOf(run, content), apex: !U || Array.isArray(U.apex) ? ownedApexOf(run, content) : null };
  }
  // 這一輪的藏家帶哪張頂點卡（7 星比星，跟以前一樣；run.unlock 才走，沒有＝content.aces[run.bossAce]）：
  //   ①還有鎖著的派 → 被剋鏈下一派（nextUnlock）的預設那張；②三派都開、旗標開 → 一張還沒擁有的試做頂點卡（先挑別派的、別派都收齊了才挑你這派；
  //   雜湊 seedKey#runNo#bossApex#輪，每輪各抽、不碰 run.rng）；③其他（旗標關、或 45 張全收齊）→ content.aces[run.bossAce] 照舊
  function bossCardFor(run, content) {
    const aces = content.aces || {}, legacy = aces[run.bossAce] || null, U = run && run.unlock;
    if (!U) return legacy;
    const nx = nextUnlock(unlockTiersOf(run, content)), S = assistCfg(content), ship = !!S && !S.trial;
    const nxCard = nx && ship ? apexAceId({ ace: nx }, content) : nx ? aces[nx] : null;   // v6 第 3 段出貨：解鎖那派帶它的預設（出貨名單第 1 張；異端＝Rallizes，不是 Filth）
    if (nx && cardOf(content, nxCard)) return nxCard;
    if (!Array.isArray(U.apex) || ship) return legacy;   // 出貨：三派都開後不帶試做卡（頂點卡收集不出貨，只在 ?apex=1）
    const have = new Set(ownedApexOf(run, content)), free = apexCards(content).filter(id => !have.has(id));
    const tag = String(run.seedKey || 'lab') + '#' + (run.runNo || 1) + '#bossApex#' + (run.round || 1);
    const first = ids => ids.map(id => [hash01(tag + '|' + id), id]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map(x => x[1])[0];
    return first(free.filter(id => tierOfApex(content, id) !== run.ace)) || first(free) || legacy;
  }
  // 藏家這一場真的帶的那張（他牌單裡的頂點卡）；沒有就照這一輪的設定
  function bossWonCard(run, content, duel) {
    const ids = (duel && duel.e && duel.e.deckIds) || [];
    return ids.find(id => tierOfApex(content, id)) || run.bossCard || (content.aces || {})[run.bossAce] || null;
  }
  // 載入存檔時把 run 的解鎖狀態對齊存檔（畫面每次 loadSave 都呼叫；o＝{unlocked, start?, apexOwned?}，apexOwned 有給＝現在開著 ?apex=1）：
  //   ・舊的進行中 run（解鎖制以前存的，沒有 run.unlock）：補上快照；打過藏家（run.aceWon）＝那張（content.aces[run.bossAce]）算這一趟收的、start＝o.start 或這次的派
  //   ・已經有的：tiers／apex 換成存檔現在的（旗標只看網址：同一份存檔開關 ?apex=1，三派都開後藏家帶試做卡或照舊跟著變）；start、acesWon 不動
  //   還能換王牌、旗標開、王牌是沒擁有的試做卡 → 拿掉 run.aceId（回那派預設）。這一輪藏家的卡重算；藏家那場打到一半、剛打完在領獎／升級、
  //   或輸給他、說情重打還沒按（pending retry；重打＝同一位、同一副牌）→ 不動（舊 run＝他真的帶的那張：打到一半看牌單、其他＝content.aces[run.bossAce]）。回 true＝有改
  function fixUnlock(run, content, o) {
    if (!run || !o || !Array.isArray(o.unlocked) || !TIERS.includes(run.ace)) return false;
    const before = JSON.stringify([run.unlock, run.acesWon, run.bossCard, run.aceId]);
    const aces = content.aces || {}, old = !run.unlock;
    if (old) run.acesWon = run.aceWon && aces[run.bossAce] && cardOf(content, aces[run.bossAce]) ? [aces[run.bossAce]] : [];
    if (!Array.isArray(run.acesWon)) run.acesWon = [];
    const apex = Array.isArray(o.apexOwned) ? uniq(o.apexOwned.filter(id => tierOfApex(content, id))) : null;
    const tiers = TIERS.filter(t => o.unlocked.includes(t) || t === run.ace || (apex || []).some(id => tierOfApex(content, id) === t));
    run.unlock = { tiers, start: !old && TIERS.includes(run.unlock.start) ? run.unlock.start : TIERS.includes(o.start) ? o.start : run.ace, apex };
    if (run.aceId != null && apex && canSwitchAce(run, content) && !ownedApexOf(run, content).includes(run.aceId) && !keptAce(content, run.ace, run.aceId)) delete run.aceId;
    const p = run.pending, bossNow = !!(run.duel && run.duel.e && run.duel.e.boss) || !!(p && !p.prologue && run.prologue !== 'pending' && classAt(p.pos || run.pos) === 'boss');
    if (!bossNow) run.bossCard = bossCardFor(run, content);
    else if (old || !run.bossCard) run.bossCard = run.duel ? bossWonCard(run, content, run.duel) : (p.aceWon || aces[run.bossAce] || null);
    return JSON.stringify([run.unlock, run.acesWon, run.bossCard, run.aceId]) !== before;
  }
  // 序章猜唱片猜中給多少（content.guessBonus.money；沒設、不是正整數＝0＝不給）。newRun 的 o.guessRight 用它；畫面的吐司也讀這裡
  function guessBonusOf(content) { const g = content && content.guessBonus, n = g && typeof g === 'object' ? g.money : 0; return Number.isInteger(n) && n > 0 ? n : 0; }
  function newRun(content, o) {
    o = o || {};
    const seedKey = String(o.seedKey || 'lab'), runNo = o.runNo || o.nightNo || 1;
    const ace = TIERS.includes(o.ace) ? o.ace : 'hall';
    const tier = Math.max(0, o.tier | 0), T = trialCfg(content, tier), EC = econ(content);
    const from = Number.isInteger(o.from) && o.from > 1 ? o.from : null;   // 第 C 波中繼點開局（SPEC-C §4.7）：從第 N 位開＝不打序章
    const prologue = from ? false : o.prologue != null ? !!o.prologue : runNo === 1;
    // 包包＝種子（0–3 張）＋老闆送的補到 4 張（v6 第 3 段 assist 開著＝5 張；種子跟送的重複：送的往下補下一張）；序章那一趟不挑（裁定 2）
    const G = giftsOf(content, ace);                             // v6 第 3 段：assist.gift5 開著＝每派多送第 5 張
    const seeds = prologue ? [] : seedsOf(content, o.seeds, o.seedMax);   // 第 D 波：o.seedMax（樂歷 Lv12 起 4 格＝送的全換掉）
    // o.gifts（店主 2026-12-26「老闆送的就是在唱片櫃給玩家挑」）：玩家自己從老闆送的那組裡挑的，排前面；沒給＝照順序拿（逐字現況）。不是那一組的不收，不夠的照順序補
    const GP = Array.isArray(o.gifts) ? o.gifts.filter((id, k, a) => G.includes(id) && a.indexOf(id) === k) : [];
    const gifts = GP.concat(G.filter(id => !GP.includes(id))).filter(id => !seeds.includes(id)).slice(0, Math.max(0, G.length - seeds.length));
    const run = {
      v: RUN_V, seedKey, runNo, tier, rng: fnv1a32(seedKey + '#' + runNo) || 1, ace, bossAce: null,
      bag: seeds.concat(gifts), seeds: seeds.slice(), gifts: gifts.slice(), entered: [], drops: [], kept: null,
      relics: (o.relics || []).filter((id, k, a) => relicOk(content, id) && a.indexOf(id) === k).slice(0, CFG.relicMax),
      pos: 1, round: 1, order: roundOrder(content, seedKey, runNo, 1, null), idx: 0, mainFrom: 1,
      prologue: prologue ? 'pending' : null,
      retryLeft: T.retry, pending: null, duel: null, duelEnemy: null, over: null,
      hp: T.youHp, maxHp: T.youHp, hpIn: T.youHp, level: 1, xp: 0, atk: 0, def: 0, levelUps: 0, picks: [],
      streak: 0, bestStreak: 0, checkpoints: [], taken: 0, aceWon: false,
      hintSeen: [],                                               // 11-17：這一趟看過的提示句 id（舊的在前；engine pickLine 盡量不重複）
      money: EC.start,
      shop: { bins: {}, relics: [], bargain: [], bargainPicked: false, firstGuestInside: false, radio: null },
      stats: { wins: 0, beaten: 0, fights: 0, hands: 0, retries: 0, taken: [], met: [], relicsGot: [], lostAt: null,
        earned: 0, spent: 0, bought: [], sold: [], relicsBought: [], relicsSold: [] },
    };
    // 解鎖制（店主 11-16）：畫面傳 o.unlocked（已解鎖的派）、o.start（初始流派）、o.apexOwned（旗標開：擁有的頂點卡）。沒給 unlocked＝舊行為、run 不多欄位（sim、舊呼叫）
    if (Array.isArray(o.unlocked)) {
      const apex = Array.isArray(o.apexOwned) ? uniq(o.apexOwned.filter(id => tierOfApex(content, id))) : null;
      const start = TIERS.includes(o.start) ? o.start : ace;
      run.unlock = { tiers: TIERS.filter(t => o.unlocked.includes(t) || t === start || t === ace || (apex || []).some(id => tierOfApex(content, id) === t)), start, apex };
      run.acesWon = [];
    }
    if (o.aceId != null && (keptAce(content, ace, o.aceId) || apexList(content, ace).some(e => e && e.card === o.aceId) &&
      !(run.unlock && run.unlock.apex && !ownedApexOf(run, content).includes(o.aceId)))) run.aceId = o.aceId;   // 頂點卡試做：挑的那張（旗標關時不讀；解鎖制旗標開：要擁有）
    run.taken = run.bag.length;                                   // 收了幾張：老闆送的也算（裁定 9）；種子補的是送的那幾格，一樣算
    if (assistCfg(content) && o.aceLvs && typeof o.aceLvs === 'object') {   // v6 第 3 段王牌養成：存檔裡每張王牌的等級（畫面照 aceLvOf 算好給；只留 2 以上）
      const G = growCfg(content), top = G && Number.isInteger(G.max) ? G.max : 9;
      const L = {}; for (const k of Object.keys(o.aceLvs)) { const v = o.aceLvs[k] | 0; if (v > 1 && tierOfApex(content, k)) L[k] = Math.min(v, top); }
      if (Object.keys(L).length) run.aceLvs = L;
    }
    // 第 C 波（SPEC-C §2.2）：功能全關也照樣有這幾欄（舊 run 載入時 fixWaveC 補）；全關時永遠停在初值
    const W = wcCfg(content);
    Object.assign(run, { far0: Math.max(0, o.bestFar | 0), road: [], lexp: {}, tickets: 0, chestDry: Math.max(0, o.chestDry | 0), dare: null, dareLast: null,
      consign: null, fortune: null, safety: !!(W.safety.on && o.safety && !from), found: [] });
    // 第 D 波樂歷（SPEC-D §2.7）：talent／relicPick／goldAdd（＝talentArgs 給的）。全沒給或全 0＝run 一個欄位都不多（逐字現況）
    if (o.talent || o.relicPick || o.goldAdd) applyTalent(run, content, o);
    // 第 I 波 I-3a 樂歷階梯（talentArgs 給；市集模式才有）：Lv4 一般輪 6 攤、Lv6 算命第 2 張免費、Lv7 挖寶四張。沒給＝一個欄位都不多
    for (const k of ['marketTiles', 'fortuneFree', 'digN']) if (Number.isInteger(o[k]) && o[k] > 0) run[k] = o[k];
    // 第 I 波 I-2 上場＋耐聽（o.lineup／o.wear；沒給＝content 的 on，兩個一起開關）：關著＝一個欄位都不多（逐字現況）。lineupFrom：o.lineupFrom（sim）＞新帳號第一趟（o.firstRun）11＞6
    // v9 整包輪流（duel.deck；見 deckOn 那一段）：這一趟的 v9 快照先算好（寫進 run.v9 在後面那一段，鍵的順序不變）。開著＝沒有上場制（不挑五張、沒有替補），v7 的 b2 休息、b3 挑五張也不進快照
    const V9 = v9Of(content, o), DECK = !!(V9 && V9.duel && V9.duel.rules.deck === true);
    // 片況（content.cond；整包輪流的一趟才有）：有片況＝沒有聽膩（run.wear 不寫）。o.cond false（網址 ?cond=0、sim --cond off）＝照舊用聽膩
    const CD = DECK && o.cond !== false && !!condCfg(content);
    // v15（content.v15；整包輪流的一趟才有）：開局拍一份數字。o.v15 false（網址 ?v15=0、sim --v15 off）、content 關著＝不寫＝逐字現況。要在片況之前（condNew 看它挑哪一組數字）
    const X15 = DECK && o.v15 !== false ? v15Cfg(content) : null;
    if (X15) run.v15 = { want: clone(X15.want) };
    // v16（content.v16；規格 dev/v16/SPEC.md）：有 run.v15 的一趟才有。o.v16 false（網址 ?v16=0、sim --v16 off）、content 關著＝不寫＝逐字現況
    const X16 = X15 && o.v16 !== false && String(o.v16) !== '0' ? v16Cfg(content) : null, S16 = X16 && v16Snap(X16, o.v16);
    if (S16 && Object.keys(S16).length) run.v16 = S16;
    // v17（content.v17；規格 dev/v17/SPEC.md）：店裡的「！」開著（run.v16.ev）的一趟才有。o.v17 false（網址 ?v17=0、sim --v17 off）、content 關著＝不寫＝逐字現況。o.cat＝店貓跟你多熟（存檔記著的 0–100）
    const X17 = run.v16 && run.v16.ev && o.v17 !== false && String(o.v17) !== '0' ? v17Cfg(content) : null, S17 = X17 && v17Snap(X17, o.v17);
    if (S17 && Object.keys(S17).length) { run.v17 = S17; if (S17.cat) run.cat17 = { n: Math.max(0, Math.min(100, o.cat | 0)) }; }
    const LU = !DECK && (o.lineup != null ? !!o.lineup : !!luCfg(content).on), WR = !CD && (o.wear != null ? !!o.wear : !!wearCfg(content).on);
    // v7：這一趟的快照先算好（下面上場制要讀 b3；寫進 run.v7 在後面那一段，鍵的順序不變）。序章那一趟＝null（照舊規則；o.v7Prologue＝sim 量測用）
    const V7 = v7ForDeck(!prologue || o.v7Prologue === true ? v7Of(content, o) : null, DECK, content);
    if (LU || WR) {
      const L = luCfg(content);
      // v7 B3（dev/v7/SPEC.md §2 B3）：上場五張從第 v7.lineupFrom 位那一輪起（首趟也是；蓋過 C.lineup.from／firstRunFrom，那兩個鍵不動）。o.lineupFrom（sim 明給）還是最優先
      const b3 = V7 && V7.rules.b3 === true && Number.isInteger(V7.lineupFrom) && V7.lineupFrom > 0 ? V7.lineupFrom : 0;
      run.lineupFrom = Number.isInteger(o.lineupFrom) && o.lineupFrom > 0 ? o.lineupFrom : b3 || (o.firstRun ? L.firstRunFrom | 0 : L.from | 0) || LINEUP.from;
      if (LU) { Object.assign(run, { lineup: null, bench: [], lineupFresh: [], lineupDue: false }); if ((o.lineupBonus | 0) > 0) run.lineupBonus = o.lineupBonus | 0; }
      if (WR) run.wear = {};
      if (WR) {                                                  // v6 第 2 段：耐聽可以比上場制早開（content C.wear.start／startFirstRun；o.wearFrom＝sim）；沒給或跟 lineupFrom 一樣＝不多鍵（逐字現況）
        const W = wearCfg(content), wf = Number.isInteger(o.wearFrom) && o.wearFrom > 0 ? o.wearFrom : (o.firstRun && W.startFirstRun != null ? W.startFirstRun | 0 : W.start | 0);   // start／startFirstRun 沒給＝跟上場制（C.wear.from／firstRunFrom 只是註記，不讀）
        if (wf > 0 && wf !== run.lineupFrom) run.wearFrom = wf;
      }
      run.rested = [];
      // v6 第 2 段：上場制從第 1 輪起（lineupFrom ≤ 5；出貨不用，只有 sim --lineupFrom 量過〔新手前期大幅變簡單〕）＝第 1 輪也要挑（lineupDue；畫面 quietMax 內自動挑）；
      //   耐聽第 1 輪起（C.wear.start 1）＝開局那幾張也算坐板凳的候選（整輪沒出過＝回滿；出過的 wearRecord 拿掉）
      if (LU && run.lineupFrom <= PER_ROUND) run.lineupDue = true;
      if ((LU && run.lineupFrom <= PER_ROUND) || (WR && Number.isInteger(run.wearFrom) && run.wearFrom <= PER_ROUND)) run.rested = run.bag.slice();
    }
    if (CD) { run.cond = condNew(content, v15On(run)); for (const id of run.bag) if (gifts.includes(id)) condGift(run, content, id); else condAdd(run, id, 'own'); }   // 片況：老闆送的有新有舊（condGift）、從唱片櫃帶來的＝全新
    if (DECK) run.fresh = [];                                    // 整包輪流：這一輪新拿到的（唱片醫生的重壓、整新要看；上場制那一趟是 run.lineupFresh）
    if (DECK && Number.isInteger(o.tableSwap) && o.tableSwap > 0) run.tableSwap = o.tableSwap;   // 樂歷 Lv 3（talentArgs）：每場開打可以換掉台上幾張（1）；沒給＝不多這個欄位
    if (o.fac && facCfg(content)) {                              // 第 D 波棒二三流派（?fac=1；畫面 createRun 傳 fac:true）：存在 run 裡、續玩照 run（R-F9）。trialNodes 給錄音室試錄（第 I 波 I-3a）
      run.fac = { picks: {}, tal: {}, trialNodes: {} };
      const tal = facTalOf(content, ace, o.facTal);              // 第 D 波棒三派樹（o.facTal＝treeArgs）：'start' 模式 start 節點開局就送；'first' 模式這裡不送（facOffer 排前面）
      if (Object.keys(tal).length) { run.fac.tal = tal; facStart(run, content, 1); }
      if (o.facLv3 === true) run.fac.lv3 = true;                  // 第 I 波 I-3a 錄音室試錄：熟練 Lv5（第 III 層可以試；畫面 createRun 傳）
    }
    if (from) {                                                  // 中繼點開局：快速選秀（撿盤 k 次二選一＋升級 m 次三選一）→ 特價箱 → 從第 N 位開打（pos 先留 1，draftDone 才跳）
      run.cpFrom = from; if (v17Has(run, 'late')) run.v17.late.from += from - 1;   // v17：從中繼點開的一趟，客人變強也從這裡重新算起
      const D = draftPlan(content, from);
      run.pending = { type: 'draft', k: D.k, m: D.m, ck: 0, cm: 0, offer: null };
      run.pending.offer = draftOffer(run, content);
    }
    // v7（dev/v7/SPEC.md §1）：這一趟生效的規則與數字快照進 run.v7（v7Of；o.v7＝網址 ?v7=／sim --v7，沒給＝照 content.v7）。沒有快照＝舊規則、run 一個欄位都不多。
    //   序章那一趟不寫（照舊規則）。o.v7Prologue＝只給 sim 量測用：sim 的標準流程每一趟都先打序章那一場，量 v7 時這一趟照樣要快照（那一場本身 fightSetup 不傳＝照舊）；畫面不給
    if (V7) run.v7 = V7;
    // v8（dev/v8/SPEC.md §1）：快照進 run.v8（v8Of；o.v8＝網址 ?v8=／sim --v8）。序章那一趟也寫（SPEC：序章那一趟打完進第 1 位起才有；序章那一場 fightSetup 不給＝照舊）
    const V8 = v8Of(content, o);
    if (V8) run.v8 = V8;
    const X18 = run.v17 && o.v18 !== false && String(o.v18) !== '0' && v8On(run, 'tag') ? v18Cfg(content) : null; if (X18) v18Put(run, X18);   // v18：標籤、配件、牆面、移除標籤
    if (Array.isArray(o.relics)) { o = Object.assign({}, o, { relics: bring18(content, o.relics, X18) }); run.relics = bring18(content, run.relics, X18); }
    // v9（dev/v9/SPEC.md 總則 4）：快照進 run.v9（v9Of；o.v9＝網址 ?v9=／sim --v9，沒給＝照 content.v9 各塊的 rules）。序章那一趟也寫（照 v8：序章那一場 fightSetup 不給＝照舊）。
    //   沒有任何一條規則開著＝null＝不寫：run 一個欄位都不多（底座這一步 content 的 rules 是空的＝一律不寫）
    if (V9) run.v9 = V9;
    // v9 對決線 demo（D11）：o.v9demo===true＝這一趟要示範一次偷換（畫面在新帳號的第一趟給；sim 預設不給，--v9demo 才給）→ run.v9demo＝0（還沒演）。
    //   演過（或那一位打完了都沒機會演）之後 finishFight 改成第幾手（沒演＝−1），之後不再演；存讀檔照這個欄位。沒給、demo 那一條沒開＝不多這個欄位
    if (V9 && o.v9demo === true && v9On(run, 'duel.demo')) run.v9demo = 0;
    // v9 天賦（SPEC 第 3 節；NOTES-TAL）：這一趟的板子（o.board＝talentArgs 給的 {fav, find, kit}）照快照驗過，拍進 run.v9.tal.board；「預支」在這裡加開局的錢。
    //   沒給、一格都不成立＝不寫（run 一個欄位都不多＝跟沒有樂歷的一趟逐位元相同）。之後改存檔裡的板子不影響這一趟
    if (V9 && V9.tal) talStart(run, content, o);
    // v7 C1／C3：開局帶的配件（relicStart）。c3＝只帶 o.carry 挑的那幾件（沒給＝前 carry 件）；c1＝主修只留第一件（舊存檔帶兩三件加成的）。o.relics（＝畫面的 save.relics）本身不改
    if (V7 && (V7.rules.c1 === true || V7.rules.c3 === true)) run.relics = relicStart(content, V7, o.relics, o.carry, v9On(run, 'duel.board'));
    // 序章猜唱片猜中的獎勵（店主 12-10，dev/v7/ui/FEEDBACK-1.md 五）：o.guessRight＝開場老闆放的那張猜中了 → 這一趟開局多 content.guessBonus.money（guessBonusOf；沒設＝0＝不給）。
    //   只有序章那一趟（newRun 的 prologue）、只在開局給這一次；給了多少記在 run.guess（畫面查得到）。沒給 o.guessRight（sim、不是序章的一趟）＝run 一個欄位都不多、錢照舊
    if (prologue && o.guessRight === true) { const g = guessBonusOf(content); if (g > 0) { run.money += g; run.guess = g; } }
    const others = TIERS.filter(t => t !== ace);
    run.bossAce = others.includes(o.bossAce) ? o.bossAce : pickOne(others, run);   // ＝bossAceFor(seedKey, runNo, ace)（run.rng 的第一個亂數；解鎖制照樣抽，run.rng 序列不變）
    if (run.unlock) run.bossCard = bossCardFor(run, content);    // 這一輪藏家帶的頂點卡（被剋鏈／試做卡／照舊）
    run.want = wantOf(o.want);                                   // 想要清單快照（一檔貨加權；SPEC-B §5.2）：畫面傳 save.want，沒給＝[]
    restock(run, content);
    if (run.pending && run.pending.type === 'draft' && run.pending.k <= 0 && run.pending.m <= 0) draftDone(run, content);   // 選秀 0 題（content 設 k、m 都 0）：直接跳到第 N 位
    if (v15On(run) && o.firstRun) run.v15.first = 1;              // v15 打贏他你要哪一樣：第一趟第 1 輪照寫死的順序（一次只多一件新東西）
    if (run.v16 && o.firstRun) run.v16.first = 1;                 // v16：第一趟挑戰、店裡的小事慢慢來
    wantRoll(run, content);                                        // 這一位的兩樣先抽好（雜湊，不碰 run.rng；沒有 run.v15＝什麼都不做）
    v16Roll(run, content);                                         // v16：這一位的挑戰、店裡的小事、牆上的名盤（雜湊）
    return run;
  }
  // 補貨（newRun 與每輪開頭；種子＝seedKey#runNo#shop#輪，不碰 run.rng）
  //   每一區從 bins.js 的 pool 抽：FEATURE 2–3 張（只抽史詩／傳奇）、其他每區 4–6 張（只抽普通／稀有／獨特；新進與店長推薦本來就不限曲風）；
  //   全店同一輪不重複（照 SHOP_ORDER 先上的先拿）；不上：你的王牌、包包裡的、特價箱的、頂點卡。display:true 的舊牆面區只展示、不賣
  //   櫃檯：relicShop 扣掉身上的；特價箱 6 張＝經／冷／硬各 2（池子扣掉包包裡的，不夠就少擺）
  //   一檔貨（第 B 波 SPEC-B §3；content.lot.on，預設開）：架上唱片改成「每輪抽一檔（drawLot）、每位客人從檔裡輪流上架（shelve）」。
  //     順序：收音機清空 → stockBins（舊的箱子迴圈原封不動；lot 關＝寫進 run.shop.bins，lot 開＝結果丟掉、只為了把 #shop# 亂數消耗到同一個位置）
  //     → 配件 → 特價箱 →（lot 開）drawLot（自己的 #lot# 亂數）→ shelve。→ 配件、特價箱 lot on／off 逐字相同（定稿 E2）
  function restock(run, content) {
    const EC = econ(content), st = { rng: fnv1a32(run.seedKey + '#' + run.runNo + '#shop#' + (run.round || 1)) || 1 };
    const SH = run.shop || (run.shop = { bins: {}, relics: [], bargain: [], bargainPicked: false, firstGuestInside: false, radio: null });
    SH.radio = null;                                   // 收音機每輪一次：新一輪重來（電台那張跟特價箱一起換掉）
    const span = (lohi, fallback) => { const lo = (lohi && lohi[0]) | 0 || fallback[0], hi = (lohi && lohi[1]) | 0 || fallback[1]; return lo + Math.floor(rng(st) * (Math.max(hi, lo) - lo + 1)); };
    const LT = lotCfg(content);
    const bins = stockBins(run, content, st);
    if (!LT.on) { SH.bins = bins; wallShelf(run); }    // lot 關：今天的補貨（每輪一次、從 pool 抽）
    // v7 C2（dev/v7/SPEC.md §2 C2）：櫃檯每輪 n 件，從整個配件池用雜湊挑（counterPick；不取亂數），再照舊把挑出來的洗一次、照舊抽一次件數（＝這一輪 #shop# 亂數的取用次數跟原本擺三件時一樣，後面的特價箱不跟著動）。
    //   v7 C1：已有主修＝另外兩件不上櫃檯（relicFree）。兩條都沒開＝原本那三行
    const CT = v7On(run, 'c2') && isPlain(run.v7.counter) ? run.v7.counter : null;
    const rp = CT ? counterPick(run, content, CT) : (((content.relicShop || {}).pool) || []).filter(id => relicFree(run, content, id));
    shuffle(rp, st);
    const rk = span(EC.relicStock, ECON.relicStock);
    SH.relics = rp.slice(0, CT ? rp.length : Math.min(rk, rp.length));
    swapReset(run);                                    // v9 天賦「換一批」：新的一輪回滿（沒帶這一格＝什麼都不做、run 不多鍵）
    const bp = condBin(run, (((content.bargain || {}).pool) || []).filter(id => cardOf(content, id) && !run.bag.includes(id)));   // condBin：片況的一趟扣掉不再進貨的
    shuffle(bp, st);
    // 每色 2 張；「色」＝bargainLane（峰值那軸、並列取後面那軸；店主 11-16 換牌）。舊 9 張沒有並列 → 跟舊的 topAttr 分堆逐張相同
    const by = { c: [], o: [], h: [] };
    for (const id of bp) by[bargainLane(cardOf(content, id))].push(id);
    const out = [];
    for (let k = 0; k < 2; k++) for (const a of ATTRS) if (by[a][k]) out.push(by[a][k]);
    // 序章那一箱（店主 12-10「牌主要是看數據最高的」；教學劇本帶 top）：教學第 5 手要拿一張「冷門是最高軸」的特價箱唱片出 →
    //   那一色擺 4 張、另外兩色各 1 張（照舊 6 張、不多取亂數）：任挑三張一定挑得到一張。劇本沒帶 top、不是序章＝照舊每色 2 張
    const TS = run.prologue === 'pending' && content.tutorial && content.tutorial.script ? content.tutorial.script[run.ace] : null;
    const TL = TS && TS.top && Array.isArray(TS.pick) ? String(TS.pick[4] || '').replace(/^blocked:/, '') : null;
    if (TL && ATTRS.includes(TL) && by[TL].length >= 4) {
      out.length = 0;
      for (const a of ATTRS) if (by[a][0]) out.push(by[a][0]);
      for (let k = 1; k < 4; k++) out.push(by[TL][k]);
    }
    SH.bargain = condShelf(run, out);                  // 片況：老闆找回來那張擺第一格（沒有＝原本那一箱）
    if (LT.on) { SH.lot = drawLot(run, content, LT); shelve(run, content); }
    else if (SH.lot) delete SH.lot;                    // lot 關（sim --lot off、緊急關閉）：沒有檔
    return SH;
  }
  // v7 C3 畫面接口（S2 畫面第四段；dev/v7/ui/RULINGS.md 4）：開局先帶清單第一件、挑完王牌才問要帶哪一件 → 第 1 位開打前改帶別件。
  //   counterNow(run, content)＝這一輪櫃檯照現在身上的配件會擺哪幾件：restock 配件那一段的同一套算法（同一個 #shop# 種子，先讓 stockBins 把亂數取到同一個位置；
  //     不碰 run.rng、不改 run）。restock 那四行要改時這裡跟著改（engine.test #58 釘「carrySet 之後＝一開始就那樣開」）
  //   carrySet(run, content, relics, id)：relics＝上一趟的配件（開這一趟時給 newRun 的 o.relics；carryOffer 的 list 也可以）、id＝要帶的那一件（carry 2 件以上＝陣列）。
  //     只在 c3 的一趟、第 1 位開打前（canSwitchAce）、身上還是開局帶的那一份（至少一件、每件都在清單裡、沒超過 carry 件；賣掉了、買過或拿過別的＝'changed'）才收。
  //     做兩件事：run.relics＝relicStart(…, 挑的)（跟 newRun 的 o.carry 同一支：只認清單裡的、最多 carry 件、主修只留一件）；這一輪櫃檯的配件照新的身上重擺（counterNow）。
  //     替補格跟著配件少了就收（側袋；跟 luBagSync 同一行）。不取對決亂數、不動箱子／特價箱／一檔貨；包包沒動過＝跟一開始就 newRun(o.carry) 逐位元相同
  //     （c2 沒開的一趟只差特價箱那一格：櫃檯的池子長度跟著身上的變、#shop# 亂數多取少取一次，一開始就那樣開的話特價箱會不同；這裡不重擺，開局那三張可能已經挑了）。
  //     回 {ok:true, relics, from}（from＝原本帶的）｜{ok:false, error:'badRun'|'off'|'notNow'|'badId'|'changed'}（失敗＝什麼都不改）
  function counterNow(run, content) {
    const EC = econ(content), st = { rng: fnv1a32(run.seedKey + '#' + run.runNo + '#shop#' + (run.round || 1)) || 1 };
    const span = (lohi, fallback) => { const lo = (lohi && lohi[0]) | 0 || fallback[0], hi = (lohi && lohi[1]) | 0 || fallback[1]; return lo + Math.floor(rng(st) * (Math.max(hi, lo) - lo + 1)); };
    stockBins(run, content, st);
    const CT = v7On(run, 'c2') && isPlain(run.v7.counter) ? run.v7.counter : null;
    const rp = CT ? counterPick(run, content, CT) : (((content.relicShop || {}).pool) || []).filter(id => relicFree(run, content, id));
    shuffle(rp, st);
    const rk = span(EC.relicStock, ECON.relicStock);
    return rp.slice(0, CT ? rp.length : Math.min(rk, rp.length));
  }
  function carrySet(run, content, relics, id) {
    const fail = error => ({ ok: false, error });
    if (!run || !Array.isArray(run.relics) || !run.shop) return fail('badRun');
    const V = run.v7;
    if (!V || !V.rules || V.rules.c3 !== true) return fail('off');
    if (!canSwitchAce(run, content)) return fail('notNow');
    relics = bring18(content, relics, v18Has(run, 'gear') ? run.v18 : null);
    const more = v9On(run, 'duel.board'), list = carryBase(content, relics, more), n = Math.min(carryN(V), list.length), pick = (Array.isArray(id) ? id : [id]).filter((x, k, a) => a.indexOf(x) === k);
    if (!pick.length || pick.length > n || !pick.every(x => typeof x === 'string' && list.includes(x))) return fail('badId');
    const next = relicStart(content, V, relics, pick, more), from = run.relics.slice();
    if (!from.length || JSON.stringify(relicStart(content, V, relics, from, more)) !== JSON.stringify(from)) return fail('changed');   // 身上不是「從清單挑的那一份」（空了、多了、有清單外的）
    run.relics = next;
    run.shop.relics = counterNow(run, content);
    swapReset(run);                                    // v9 天賦「換一批」：櫃檯照新的身上重擺＝跟一開始就那樣開一樣，次數回滿
    if (lineupOn(run) && Array.isArray(run.bench)) { const bn = benchN(run, content); if (run.bench.length > bn) run.bench = run.bench.slice(0, bn); }
    return { ok: true, relics: next.slice(), from };
  }
  // 今天的箱子迴圈（restock 拆出來，一行不改；定稿 E2）：每一區從 bins.js 的 pool 抽 FEATURE 2–3／其他 4–6 張、全店不重複。回 {key: [ids]}
  function stockBins(run, content, st) {
    const EC = econ(content);
    const taken = new Set([content.aces && content.aces[run.ace], ...run.bag, ...bargainIds(content), ...condOut(run)].filter(Boolean));
    const span = (lohi, fallback) => { const lo = (lohi && lohi[0]) | 0 || fallback[0], hi = (lohi && lohi[1]) | 0 || fallback[1]; return lo + Math.floor(rng(st) * (Math.max(hi, lo) - lo + 1)); };
    const B = content.bins || {};
    const keys = SHOP_ORDER.filter(k => B[k]).concat(Object.keys(B).filter(k => !SHOP_ORDER.includes(k)).sort());
    const bins = {};
    for (const key of keys) {
      const b = B[key]; if (!b || b.display) continue;
      const feat = key === 'feature', ok = feat ? FEATURE_RARITY : SHELF_RARITY;
      const pool = uniq(b.pool || []).filter(id => !taken.has(id) && cardOf(content, id) && ok.includes(rarity(cardOf(content, id))));
      shuffle(pool, st);
      const got = pool.slice(0, Math.min(feat ? span(EC.featureStock, ECON.featureStock) : span(EC.stock, ECON.stock), pool.length));
      bins[key] = got;
      for (const id of got) taken.add(id);
    }
    return bins;
  }

  // ---------- 一檔貨（第 B 波 SPEC-B §3、§5.2）----------
  //   run.shop.lot＝{ no, src:'cur'|'all', bins:{k:[ids]}, cur:{k:int}, gone:[ids], want:[ids], told:[ids], fb?:[keys] }（見檔頭契約）
  //   數字＝content.lot（沒給的欄位用 LOT）。firstShow（沒給＝不用）＝第 1 輪每個非 FEATURE 箱上幾張（SPEC-B §7.4 第 2 步的旋鈕，資料改就好）
  const LOT = { on: true, size: 100, floor: 5, feature: 6, show: 3, featureShow: 2, firstCurated: true, wantP: 0.35, wantMax: 3 };
  function lotCfg(content) { return Object.assign({}, LOT, (content && content.lot) || {}); }
  // 箱子沒有 all（sim --data、engine.test 假箱子、之後換 bins 沒叫 deriveAll）→ 第 2 檔起退回 pool 並記在這裡（sim 結尾印警告；定稿 E1）
  const lotWarn = {};
  const shopKeysOf = content => { const B = (content && content.bins) || {}; return SHOP_ORDER.filter(k => B[k]).concat(Object.keys(B).filter(k => !SHOP_ORDER.includes(k)).sort()).filter(k => B[k] && !B[k].display); };
  const hasAll = b => !!b && Array.isArray(b.all) && b.all.length > 0;
  // 每箱配額：FEATURE＝feature；其他每箱 floor（不超過那箱張數），剩下的照全卡池各箱張數（all；沒有 all 的箱用 pool）比例、最大餘數法分（同分照 SHOP_ORDER）。
  //   抽的時候再 min(配額, 那一箱可抽張數)。正式資料＝SPEC-B §3.2 的表（合計 100）
  function lotQuota(content, L) {
    L = L || lotCfg(content);
    const B = (content && content.bins) || {}, keys = shopKeysOf(content);
    const size = k => hasAll(B[k]) ? B[k].all.length : (B[k].pool || []).length;
    const q = {}, others = keys.filter(k => k !== 'feature');
    if (keys.includes('feature')) q.feature = Math.max(0, Math.min(L.feature | 0, size('feature')));
    let rest = (L.size | 0) - (q.feature || 0);
    for (const k of others) { q[k] = Math.max(0, Math.min(L.floor | 0, size(k))); rest -= q[k]; }
    rest = Math.max(0, rest);
    const tot = others.reduce((a, k) => a + size(k), 0);
    if (tot > 0 && rest > 0) {
      const share = others.map((k, i) => ({ k, i, x: rest * size(k) / tot }));
      let left = rest;
      for (const s of share) { const f = Math.floor(s.x); q[s.k] += f; left -= f; }
      share.sort((a, b) => (b.x - Math.floor(b.x)) - (a.x - Math.floor(a.x)) || a.i - b.i);
      for (const s of share) { if (left <= 0) break; q[s.k]++; left--; }
    }
    return q;
  }
  // 一箱的來源（靜態部分）：uniq、卡存在、稀有度合規（FEATURE 史詩／傳奇、其他普通／稀有／獨特；頂點自然不在）、不是特價箱（新舊）。
  //   記在來源陣列上（WeakMap；卡池物件、特價箱、陣列長度變了就重算）；動態的（王牌、包包、前面箱子抽到的）每次扣
  const LOT_SRC = typeof WeakMap === 'function' ? new WeakMap() : null;
  function lotSrc(content, arr, feat) {
    const bg = (content && content.bargain) || {}, cards = content.cards;
    const hit = LOT_SRC && !API._noCache ? LOT_SRC.get(arr) : null;
    if (hit && hit.cards === cards && hit.bg === bg && hit.bp === bg.pool && hit.br === bg.retired && hit.n === arr.length && hit.feat === feat) return hit;
    const ok = feat ? FEATURE_RARITY : SHELF_RARITY, bset = new Set(bargainIds(content));
    const list = Array.from(new Set(arr)).filter(id => { const c = cardOf(content, id); return !!c && !bset.has(id) && ok.includes(rarity(c)); });
    const E = { cards, bg, bp: bg.pool, br: bg.retired, n: arr.length, feat, list, set: null };
    E.has = id => (E.set || (E.set = new Set(list))).has(id);
    if (LOT_SRC) LOT_SRC.set(arr, E);
    return E;
  }
  // 抽一檔（restock 呼叫；SPEC-B §3.3）：亂數＝seedKey#runNo#lot#輪（跟 run.rng、#shop# 分開）。第 1 輪（firstCurated）從策展池 pool、第 2 輪起從全卡池 all。
  //   全檔不重複（照 SHOP_ORDER）；不上：王牌（content.aces[run.ace]、run.aceId）、包包裡的、特價箱（新舊）、頂點、稀有度不合的。
  //   想要清單（run.want；§5.2）：照 hash01(…#wantord#id) 每檔重洗順序，每張在它那一箱可抽、那一箱想要的還不到配額、這一檔還不到 wantMax 時
  //   擲 hash01(…#want#id) < wantP → 收進來、排在那一箱最前面（下一位就上架）。
  //   每箱其餘的：在來源（靜態合規的那份）上做部分 Fisher–Yates（只洗到收滿配額為止；不在場的——王牌、包包、前面箱子抽到的——抽到就跳過），
  //   想要的照樣算「收到」再拿掉 → 想要清單長短不影響任何一箱抽到哪幾張的亂數（消耗跟沒有想要清單一樣）。每箱只花「配額＋跳過的」次亂數，
  //   不用整箱洗（全卡池 jazz 868 張；整箱洗 0.23 ms／檔、這樣 0.02 ms）。skip（fixLot 用）＝另外不抽的 id（這一位架上已經擺的）
  function drawLot(run, content, L, skip) {
    L = L || lotCfg(content);
    const round = run.round || 1, pre = run.seedKey + '#' + run.runNo + '#lot#' + round;
    const st = { rng: fnv1a32(pre) || 1 };
    const B = content.bins || {}, keys = shopKeysOf(content), Q = lotQuota(content, L);
    const first = round === 1 && !!L.firstCurated;
    const lot = { no: round, src: first ? 'cur' : 'all', bins: {}, cur: {}, gone: [], want: [], told: [] };
    const taken = new Set([content.aces && content.aces[run.ace], run.aceId, ...(run.bag || []), ...(skip || []), ...condOut(run)].filter(Boolean));
    const fb = [], src = {};
    for (const key of keys) {
      const b = B[key];
      let arr = b.pool || [];
      if (!first) { if (hasAll(b)) arr = b.all; else { fb.push(key); lotWarn[key] = true; } }
      src[key] = lotSrc(content, arr, key === 'feature');
    }
    // 想要清單：每張找它第一個（SHOP_ORDER）可抽的箱
    const wantBy = {}, wantP = +L.wantP || 0, wantMax = Math.max(0, L.wantMax | 0);
    const W = Array.from(new Set((Array.isArray(run.want) ? run.want : []).filter(x => typeof x === 'string' && !taken.has(x))));
    if (W.length && wantP > 0 && wantMax > 0) {
      const ord = W.map(id => ({ id, h: hash01(pre + '#wantord#' + id) })).sort((a, b) => a.h - b.h || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      const where = {};
      let n = 0;
      for (const { id } of ord) {
        if (n >= wantMax) break;
        const key = keys.find(k => src[k].has(id));
        if (!key) continue;
        const got = wantBy[key] || (wantBy[key] = []);
        if (got.length >= Math.min(Q[key] | 0, src[key].list.length)) continue;
        if (hash01(pre + '#want#' + id) < wantP) { got.push(id); where[id] = key; n++; }
      }
      for (const { id } of ord) if (where[id]) taken.add(id);
    }
    for (const key of keys) {
      const mine = wantBy[key] || [], mset = new Set(mine), arr = src[key].list, n = arr.length, q = Q[key] | 0;
      const sw = new Map(), out = [];                                // 部分 Fisher–Yates（sw＝被換過的位置，不複製整箱）
      for (let i = 0; i < n && out.length < q; i++) {
        const j = i + Math.floor(rng(st) * (n - i)), id = sw.has(j) ? sw.get(j) : arr[j];
        sw.set(j, sw.has(i) ? sw.get(i) : arr[i]);
        if (!taken.has(id) || mset.has(id)) out.push(id);
      }
      const got = mine.concat(out.filter(id => !mset.has(id)).slice(0, Math.max(0, q - mine.length)));
      lot.bins[key] = got; lot.cur[key] = 0;
      for (const id of got) taken.add(id);
      for (const id of mine) lot.want.push(id);
    }
    // v9 天賦「老闆幫你留」（dev/v9/SPEC.md 3-2；NOTES-TAL）：原本的每一箱都抽完之後，本命箱另外多留 add 張（從那一箱同一份來源、扣掉這一檔已經有的；
    //   照 hash01(…#lot#輪#fav#id) 排，不取 #lot# 亂數、不動 lotQuota 的配額＝每一箱原本抽到哪幾張一張都不變）。先補這一輪那一箱缺的顏色（最高那一色 topAttr），
    //   排在那一箱最前面（下一位就上架）；lot.keep＝多留的那幾張。沒帶這一格＝這一段不跑、lot 一個鍵都不多
    if (talHas(run, 'keep')) {
      const fk = favBin(run), add = Math.max(0, v9Num(run, 'tal.nodes.keep.add', 0) | 0);
      if (fk && add > 0 && src[fk] && Array.isArray(lot.bins[fk])) {
        const ord = list => list.filter(id => !taken.has(id) && favHit(run, content, id))
          .map(id => ({ id, h: hash01(pre + '#fav#' + id), a: topAttr(cardOf(content, id)) })).sort((x, y) => x.h - y.h || (x.id < y.id ? -1 : 1));
        let cand = ord(src[fk].list);
        if (first && hasAll(B[fk])) cand = cand.concat(ord(lotSrc(content, B[fk].all, false).list.filter(id => !src[fk].has(id))));   // 第 1 輪的策展池很小（那一箱 12 張上下）：策展池剩下的先留，不夠、或缺的顏色策展池沒有，就從那一箱的全卡池接著找
        const have = new Set(lot.bins[fk].map(id => topAttr(cardOf(content, id)))), got = [];
        for (const a of ATTRS) { if (got.length >= add || have.has(a)) continue; const x = cand.find(c => c.a === a); if (x) got.push(x.id); }
        for (const x of cand) { if (got.length >= add) break; if (!got.includes(x.id)) got.push(x.id); }
        if (got.length) { lot.bins[fk] = got.concat(lot.bins[fk]); lot.keep = got; }
      }
    }
    if (fb.length) lot.fb = fb;
    return lot;
  }
  // 每位上架（SPEC-B §3.4）：從這一檔每箱的游標往後拿，跳過包包裡的、這一檔買走的（gone）、收音機這輪抽到那張、查不到的卡；
  //   拿滿 show（FEATURE featureShow；第 1 輪有 firstShow 就用它）或繞一圈為止。寫 run.shop.bins（形狀不變）。沒有檔回 false
  function shelve(run, content) {
    const SH = run && run.shop, L = SH && SH.lot;
    if (!L || !L.bins || typeof L.bins !== 'object') return false;
    const LT = lotCfg(content), bag = new Set(run.bag || []), gone = new Set((Array.isArray(L.gone) ? L.gone : []).concat(condOut(run), wallOn(run) && isPlain(run.wall16.t) ? run.wall16.L : [])), radioId = SH.radio && SH.radio.id;
    if (!L.cur || typeof L.cur !== 'object') L.cur = {};
    const bins = {};
    // v9 天賦「老闆幫你留」：本命箱每位客人多擺 n 張（沒帶這一格＝fkeep null＝每一箱照原本的張數）
    const fkeep = talHas(run, 'keep') ? favBin(run) : null, fmore = fkeep ? Math.max(0, v9Num(run, 'tal.nodes.keep.n', 0) | 0) : 0;
    for (const key of shopKeysOf(content)) {
      const list = Array.isArray(L.bins[key]) ? L.bins[key] : [], n = list.length;
      const k = Math.max(0, key === 'feature' ? LT.featureShow | 0 : ((L.no === 1 && LT.firstShow) | 0) || LT.show | 0) + (key === fkeep ? fmore : 0), out = [];
      let i = n ? (((L.cur[key] | 0) % n) + n) % n : 0, step = 0;
      while (out.length < k && step < n) { const id = list[i % n]; i++; step++; if (!bag.has(id) && !gone.has(id) && id !== radioId && cardOf(content, id)) out.push(id); }
      L.cur[key] = n ? i % n : 0;
      bins[key] = out;
    }
    SH.bins = bins; wallShelf(run);
    return true;
  }
  // 檔的形狀對不對（fixLot、advance 用）：bins／cur 每個現在的箱都有（陣列／非負整數）、gone 字串陣列、是這一輪的檔（no＝run.round）
  function lotOk(run, content) {
    const L = run && run.shop && run.shop.lot;
    if (!L || typeof L !== 'object' || !L.bins || typeof L.bins !== 'object' || Array.isArray(L.bins) || !L.cur || typeof L.cur !== 'object' || !Array.isArray(L.gone)) return false;
    if (L.no !== (run.round || 1)) return false;
    if (!L.gone.every(x => typeof x === 'string')) return false;
    return shopKeysOf(content).every(k => Array.isArray(L.bins[k]) && L.bins[k].every(x => typeof x === 'string') && Number.isInteger(L.cur[k]) && L.cur[k] >= 0);
  }
  // 舊存檔（B 波以前存的進行中 run 沒有 lot、形狀壞、不是這一輪的檔；ui.js loadSave 呼叫）：同種子重抽這一輪的檔（每次載入一樣），
  //   這一位架上的 run.shop.bins 原樣不動；每箱＝這一位架上現有的排最前＋檔裡的、游標指在它們後面 → 下一位接著上不在這一位架上的（定稿 B3）。
  //   架上已經擺的不算這一檔的名額：抽檔時先扣掉它們（drawLot skip），配額全給沒擺過的——舊 restock 一箱 4–6 張、第 1 輪的策展池一箱只有 11–24 張，
  //   照「front＋檔裡扣掉 front、切到配額」的話下一位常繞回來重上。lot 關＝不做。回 true＝有改
  function fixLot(run, content) {
    const SH = run && run.shop;
    if (!lotCfg(content).on || !SH || !SH.bins || typeof SH.bins !== 'object' || !Array.isArray(run.bag)) return false;
    if (lotOk(run, content)) {
      let ch = false;
      for (const f of ['want', 'told']) if (!Array.isArray(SH.lot[f]) || !SH.lot[f].every(x => typeof x === 'string')) { SH.lot[f] = []; ch = true; }
      return ch;
    }
    const fronts = {}, onShelf = [];
    for (const k of shopKeysOf(content)) { fronts[k] = uniq(Array.isArray(SH.bins[k]) ? SH.bins[k].filter(x => typeof x === 'string' && !onShelf.includes(x)) : []); onShelf.push(...fronts[k]); }
    const lot = drawLot(run, content, null, onShelf);
    for (const k of Object.keys(lot.bins)) {
      const list = fronts[k].concat(lot.bins[k]), n = list.length;
      lot.bins[k] = list; lot.cur[k] = n ? fronts[k].length % n : 0;
    }
    SH.lot = lot;
    return true;
  }
  // 這一檔這一箱還沒賣掉的張數（不算包包裡的、買走的、收音機這輪抽到的；含現在架上的）。沒有檔＝0（畫面照 content.lot.on 選字）
  function lotLeft(run, key) {
    const SH = run && run.shop, L = SH && SH.lot;
    if (!L || !L.bins || !Array.isArray(L.bins[key])) return 0;
    const bag = new Set(run.bag || []), gone = new Set((Array.isArray(L.gone) ? L.gone : []).concat(condOut(run))), rid = SH.radio && SH.radio.id;
    return L.bins[key].filter(id => !bag.has(id) && !gone.has(id) && id !== rid).length;
  }
  // 想要清單快照：字串、去重（留第一次出現的位置）、留最後 200 張
  function wantOf(w) { return Array.isArray(w) ? uniq(w.filter(x => typeof x === 'string')).slice(-200) : []; }

  // ---------- 存檔換 id（第 B 波 SPEC-B §2.2；純函式，ui.js migrateIds 挑欄位後呼叫）----------
  //   mapIds(v, map, merge?)：深走訪 v（陣列逐個、物件的鍵與值都換），「整個字串剛好是 map 的鍵、而且不含 |」才換成 map[字串]；其他原樣。
  //   物件的鍵換完撞在一起（同一張的舊、新鍵都在）→ merge(先寫進去的, 這一個, 鍵)；沒給 merge＝後蓋前。回新的值（不改傳進來的）；跑兩次結果一樣
  function mapIds(v, map, merge) {
    const own = Object.prototype.hasOwnProperty, M = map && typeof map === 'object' ? map : {};
    const m = x => (typeof x === 'string' && x.indexOf('|') < 0 && own.call(M, x) && typeof M[x] === 'string') ? M[x] : x;
    const put = (o, k, x) => { if (k === '__proto__') Object.defineProperty(o, k, { value: x, enumerable: true, writable: true, configurable: true }); else o[k] = x; };
    function walk(x) {
      if (Array.isArray(x)) return x.map(walk);
      if (x && typeof x === 'object') {
        const o = {};
        for (const k of Object.keys(x)) { const nk = m(k), w = walk(x[k]); put(o, nk, own.call(o, nk) ? (typeof merge === 'function' ? merge(o[nk], w, nk) : w) : w); }
        return o;
      }
      return m(x);
    }
    return walk(v);
  }

  // ---------- 今日推薦集點卡（第 B 波 SPEC-B §4.3、§4.5；純函式，不碰 run／存檔，ui.js 呼叫）----------
  const idCmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const aceIdsOf = content => new Set(Object.values((content && content.aces) || {}));
  // known／owned 的三種形狀：函式 id→bool、陣列、{id: 值}（known：有這格就算；owned：照 ownedFn，值是物件看 .own）
  function knownFn(x) {
    if (typeof x === 'function') return x;
    if (Array.isArray(x)) { const s = new Set(x); return id => s.has(id); }
    if (x && typeof x === 'object') return id => Object.prototype.hasOwnProperty.call(x, id) && !!x[id];
    return () => false;
  }
  // dailyPick(content, {day, known, owned, want, tunes}) -> id | null
  //   候選：非頂點、不在特價箱（新舊）、不是王牌、沒認識過（想要清單裡、還沒擁有的例外）。權重：想要清單 ×5、頻率在 tunes（最多 2 格）×3（兩個都中＝×15）、其他 ×1。
  //   挑法：每張 k＝hash01('daily#'+day+'#'+id)^(1/w)，取 k 最大的（Efraimidis–Spirakis；同分 id 小的）→ 同一天同一份唱片櫃＝同一張
  function dailyPick(content, o) {
    o = o || {};
    const cards = (content && content.cards) || {}, day = String(o.day || ''), known = knownFn(o.known), owned = ownedFn(o.owned);
    const want = new Set(Array.isArray(o.want) ? o.want : []), tunes = Array.isArray(o.tunes) ? o.tunes.slice(0, 2) : [];
    const bset = new Set(bargainIds(content)), aces = aceIdsOf(content);
    let best = null, bk = -1;
    for (const id of Object.keys(cards).sort()) {
      const c = cards[id];
      if (!c || c.tier || bset.has(id) || aces.has(id) || owned(id)) continue;
      const w0 = want.has(id);
      if (!w0 && known(id)) continue;                        // 認識過的不推；想要清單裡（還沒擁有）的照推
      const w = (w0 ? 5 : 1) * (c.tune != null && tunes.includes(c.tune) ? 3 : 1);
      const k = Math.pow(hash01('daily#' + day + '#' + id), 1 / w);
      if (k > bk) { bk = k; best = id; }
    }
    return best;
  }
  // dailyReward(content, {n, owned}) -> [ids]（最多 3 張）：集點卡第 n 次換獎勵的三選一。史詩（驗收：傳奇帶上場太好打、店裡不收＝主線 M2，
  //   換來的會當種子帶上場，所以不給傳奇）、非頂點、不在特價箱、不是王牌、沒擁有；
  //   經／冷／硬（topAttr）各一張，每色取 hash01('dailyReward#'+n+'#'+id) 最小的；某色沒有就從其他色剩下的照同一個雜湊補。跟日期無關（不能靠重開洗）
  function dailyReward(content, o) {
    o = o || {};
    const cards = (content && content.cards) || {}, n = o.n | 0, owned = ownedFn(o.owned);
    const bset = new Set(bargainIds(content)), aces = aceIdsOf(content);
    const pool = [];
    for (const id of Object.keys(cards)) {
      const c = cards[id];
      if (!c || c.tier || bset.has(id) || aces.has(id) || rarity(c) !== 'epic' || owned(id)) continue;
      pool.push({ id, a: topAttr(c), h: hash01('dailyReward#' + n + '#' + id) });
    }
    pool.sort((x, y) => x.h - y.h || idCmp(x.id, y.id));
    const out = [];
    for (const a of ATTRS) { const x = pool.find(p => p.a === a); if (x) out.push(x.id); }
    for (const x of pool) { if (out.length >= 3) break; if (!out.includes(x.id)) out.push(x.id); }
    return out.slice(0, 3);
  }
  // 舊存檔的貨對不上現在的箱子（v5 店面改版：改版前存的 run 有 pop、沒有 citypop／indierock／indiepop → 點了說「賣完了」）：
  //   載入時（ui.js loadSave 的 validRun 之後）只補缺的區、丟掉 content.bins 已經沒有（或只展示）的區；其他區原樣不動（這一輪可能已經買走幾張）。
  //   補的貨＝這一輪 restock 本來就會上的那幾張（同一個種子，拿一份暫時的 run 跑一次；不碰 run.rng），再扣掉別區已經有的、包包裡的
  //   → 同一份存檔每次載入補出來一樣。區的順序照 restock（SHOP_ORDER）。回傳 true＝有改。
  function fixBins(run, content) {
    const SH = run && run.shop;
    if (!SH || !SH.bins || typeof SH.bins !== 'object') return false;
    const B = content.bins || {};
    const keys = SHOP_ORDER.filter(k => B[k]).concat(Object.keys(B).filter(k => !SHOP_ORDER.includes(k)).sort()).filter(k => !B[k].display);
    const miss = keys.filter(k => !Array.isArray(SH.bins[k])), stale = Object.keys(SH.bins).filter(k => !keys.includes(k));
    if (!miss.length && !stale.length) return false;
    const bag = Array.isArray(run.bag) ? run.bag : [];
    let fresh = {};
    if (miss.length) {
      const tmp = { seedKey: run.seedKey, runNo: run.runNo, round: run.round, ace: run.ace, bag: bag.slice(), relics: (run.relics || []).slice(), want: [] };
      if (condOn(run)) tmp.cond = run.cond;
      fresh = restock(tmp, content).bins;
    }
    const have = new Set(keys.filter(k => !miss.includes(k)).flatMap(k => SH.bins[k]));
    const bins = {};
    const radioId = SH.radio && SH.radio.id;            // 收音機這輪抽到、擺在特價箱的那張：補的區不再上它
    for (const k of keys) bins[k] = miss.includes(k) ? (fresh[k] || []).filter(id => !have.has(id) && !bag.includes(id) && id !== radioId) : SH.bins[k];
    SH.bins = bins;
    return true;
  }
  // 舊存檔停在「開局特價箱還沒挑」（canBargainPick：序章 O13 之前、或再挑戰一趟特價區挑到一半），箱子擺的還是換下來的舊特價箱
  //   （content.bargain.retired，或任何已經不在 pool 的卡；店主 11-16 換牌：每張最高星 ≤3、三軸加起來 ≤5）→ 載入時（ui.js loadSave，fixBins 之後）
  //   用現在的池子重擺：＝這一輪 restock 本來就會擺的那 6 張（同一個種子，拿一份暫時的 run 跑一次；不碰 run.rng），扣掉包包裡的 → 同一份存檔每次載入一樣。
  //   只管還沒挑的開局三張（免費）；挑過了（之後每輪要買）舊牌照特價賣到這一輪結束，下一輪 restock 自然換新。回傳 true＝有改
  function fixBargain(run, content) {
    const SH = run && run.shop;
    if (!SH || !Array.isArray(SH.bargain) || !Array.isArray(run.bag) || !canBargainPick(run)) return false;
    const pool = ((content && content.bargain) || {}).pool || [];
    if (SH.bargain.every(id => pool.includes(id))) return false;
    const tmp = { seedKey: run.seedKey, runNo: run.runNo, round: run.round, ace: run.ace, bag: run.bag.slice(), relics: (run.relics || []).slice(), want: [] };
    SH.bargain = restock(tmp, content).bargain.slice();
    return true;
  }
  function current(run, content) {
    if (run.duel && run.duelEnemy) return run.duelEnemy;
    if (run.pending && run.pending.enemyId) return run.pending.enemyId;
    return run.prologue === 'pending' ? ((content && content.prologueEnemy) || 'man') : run.order[run.idx];
  }
  function nextStep(run) {
    if (run.pending) return ['reward', 'level', 'stall', 'draft'].includes(run.pending.type) ? run.pending.type : 'retry';   // 第 C 波多 stall（今天的攤位）、draft（中繼點開局選秀）
    if (run.over) return null;
    if (run.duel) return 'duel';
    return run.prologue === 'pending' ? 'prologue' : 'fight';
  }
  // 這一位的客人設定（畫面的來客那排、shopPolicy、startFight 共用）
  //   主屬性（第 A 波 6）：mainAt（這一輪三色都有）→ trialDeck 照它組牌；第 run.mainFrom 位以前不帶（fixMain：升版前那一輪照舊牌組）；稱號：guestTitle（藏家、跟名字一樣＝null）
  function guestDef(run, content, id, pos) {
    const main = pos >= (run.mainFrom || 1) ? mainAt(run, content, pos) : null;
    const rd = run.retryDeck, deckIds = rd && rd.pos === pos && rd.id === id && Array.isArray(rd.ids) ? rd.ids : null;   // 升版前的舊 run（pinOldDeck）
    const d = enemyDef(content, id, { pos, cls: classAt(pos), seedKey: run.seedKey, runNo: run.runNo, playerAce: run.ace, bossAce: run.bossAce, bossCard: run.bossCard, tier: run.tier, main, deckIds, v7: run.v7 || null, v9: run.v9 || null });
    if (run.dare && run.dare.round === roundOf(pos)) {           // 第 C 波踢館帖（SPEC-C §5.4）：接了的那一輪 5 位，狠角色品味 +1／耐打聲望 +4；d.dare＝來客條、對決頭上的記號
      const D = wcCfg(content).stall.dare[run.dare.mode] || {};
      d.atk += D.atk | 0; d.hp += D.hp | 0; d.dare = run.dare.mode;
    }
    if (run.fac) { const FA = facGuestAdd(run, content, pos); d.hp += FA.hp; d.atk += FA.atk; }   // 第 D 波棒三：?fac=1 那一趟的客人（content.factions.guest；只在 run.fac，旗標關一行不走）
    if (Array.isArray(run.fortune)) {                             // 第 I 波 I-3a 算命凶籤「隔牆有耳」：這一輪那位一般客人品味 +n（陣列＝市集；C 波物件一行不走）
      const oms = run.fortune.filter(x => x && x.slip === 'omen' && x.pos === pos && x.round === roundOf(pos));   // I-3b：轉蛋「他也來轉了一顆」也記成一筆 omen（src 'gacha'），疊加
      if (oms.length) { d.atk += oms.reduce((t, om) => t + Math.max(0, om.atk | 0), 0); d.omen = true; }
    }
    const U16 = upLive(run, pos); if (U16) { d[U16.k] = (d[U16.k] | 0) + U16.n; d.up = U16.k; }   // v16 挑戰開著：他聲望／品味／底氣多 n（來客那排、開打前畫面、開打都從這裡拿）
    { const L = late17(run, pos); if (L) { d.hp += L.hp; d.atk += L.atk; } }                    // v17 走得遠的客人也跟著強一點（C.v17.late）
    { const X = nxOf(run); if (X && X.pos === pos && (X.up | 0) > 0) { d.hp += X.up; d.tea = X.up; } if (X && X.pos === pos && isPlain(X.sg) && X.sg.k === 'warm') d.hp = Math.max(1, d.hp - (X.sg.n | 0)); }   // v17 茶：他也喝了一杯；v21 暖場曲：他聲望少幾點
    { const T = tipLive(run, pos); if (T && (d.deck || []).some(c => c && c.id === T.id)) d.sig = { id: T.id, n: 1 }; }   // v17 偷講的第一手＝照實放那一張
    return d;
  }
  // ?fac=1 那一趟第 pos 位的客人多幾（content.factions.guest 的 hpSteps／atkSteps；[[第幾位起, +n]…] 累加）→ {hp, atk}；沒有 run.fac＝{0, 0}。
  //   guestDef 用；活店切磋（encDef，另一支 worktree）合併時也要加這兩個數（棒三審查：切磋客人不走 guestDef，會比主線同位的一般客人弱）
  function facGuestAdd(run, content, pos) {
    const FG = run && run.fac && facCfg(content) ? facCfg(content).guest : null;
    if (!FG) return { hp: 0, atk: 0 };
    const st = L => (Array.isArray(L) ? L : []).reduce((t, x) => t + (Array.isArray(x) && pos >= (x[0] | 0) ? (x[1] | 0) : 0), 0);
    return { hp: st(FG.hpSteps), atk: st(FG.atkSteps) };
  }
  // 第 B 波升版（存檔 v4–6 → v7）：卡池從舊 323 張變 5,000 張、id 換成 catalogId，同一位重組會換牌。停在「待說情」或「打到一半的對決」的舊 run，
  //   說情重打要拿到原本那副牌（45 行「同一位、同一副牌」）→ 載入時（ui.js loadSave，換完 id 之後）用「只有舊卡、鍵改回舊 slug」的 content 視圖
  //   跑一次 guestDef，把選出的牌單（catalogId）釘在 run.retryDeck {pos, id, ids}；guestDef 同一位、同一人就照它（加星、王牌照舊算）；advance／jumpTo 換位就拿掉
  //   legacyView(content, L)：L＝{舊 slug: catalogId}（C.legacyIds()）。oldDeckIds(run, content, L, id, pos) -> [catalogId] | null（舊碼的 guestDef 會選出的牌）
  function legacyView(content, L) {
    const rev = {}; for (const k of Object.keys(L)) if (typeof L[k] === 'string') rev[L[k]] = k;
    const back = id => (typeof id === 'string' && Object.prototype.hasOwnProperty.call(rev, id)) ? rev[id] : id;
    const cards = {}, enemies = {}, aces = {};
    for (const k of Object.keys(L)) { const c = content.cards && content.cards[L[k]]; if (c) cards[k] = Object.assign({}, c, { id: k }); }
    for (const k of Object.keys(content.enemies || {})) { const E = content.enemies[k]; enemies[k] = Object.assign({}, E, { deck: (E.deck || []).map(back) }); }
    for (const t of Object.keys(content.aces || {})) aces[t] = back(content.aces[t]);
    return { V: Object.assign({}, content, { cards, enemies, aces }), back };
  }
  function oldDeckIds(run, content, L, id, pos) {
    if (!run || !L || typeof L !== 'object' || !content || !content.enemies || !content.enemies[id]) return null;
    try {
      const { V, back } = legacyView(content, L);
      const r = Object.assign({}, run, { bossCard: back(run.bossCard), retryDeck: null });
      const ids = guestDef(r, V, id, pos).deck.map(c => (Object.prototype.hasOwnProperty.call(L, c.id) ? L[c.id] : c.id));
      return ids.length && ids.every(x => content.cards[x] && !content.cards[x].tier) ? ids : null;
    } catch (_) { return null; }
  }
  function pinOldDeck(run, content, L) {
    if (!run || typeof run !== 'object' || run.prologue === 'pending' || !Number.isInteger(run.pos) || run.pos < 1) return false;
    const p = run.pending;
    const id = run.duel ? (run.duelEnemy || (run.duel.e && run.duel.e.id)) : (p && p.type === 'retry' && p.pos != null ? p.enemyId : null);
    const ids = id ? oldDeckIds(run, content, L, id, run.pos) : null;
    if (!ids) return false;
    run.retryDeck = { pos: run.pos, id, ids };
    return true;
  }
  // 主屬性以前（v72／v75 上線版）存的進行中 run 沒有 run.mainFrom（合併審查 11-16）：guestDef 一律帶主屬性的話 trialDeck 會照主屬性重組牌組，
  //   輸了說情重打就不是同一副牌（fixUnlock 只保住藏家那張王牌，其他 6 張照樣換）。載入時（ui.js loadSave）補上：
  //   這一輪已經有客人上場過（打過第 1 位以後、打到一半、輸了等說情、打完在領獎／升級）＝這一輪照舊、下一輪第 1 位起才帶；還沒人上場（序章、特價箱、第 1 位開打前）＝馬上帶。
  //   打到一半的那場已經帶 e.main（主屬性以後的版本開打的；舊版的對決狀態沒有這欄）＝照主屬性的牌，馬上帶。回 true＝有改（newRun 本來就是 1）
  function fixMain(run) {
    if (!run || typeof run !== 'object' || Number.isInteger(run.mainFrom) || !Number.isInteger(run.pos)) return false;
    const e = run.duel && run.duel.e, withMain = !!(e && Object.prototype.hasOwnProperty.call(e, 'main'));
    const met = !withMain && (run.idx > 0 || !!(run.duel && run.prologue !== 'pending') || !!(run.pending && run.pending.pos != null));
    run.mainFrom = met ? roundOf(run.pos) * PER_ROUND + 1 : 1;
    return true;
  }
  // 開局參數（主線 startFight、切磋 encStart 共用的單一入口；活店第二階段 SPEC-H §7.4「你這一邊走 fightSetup」）——從 startFight 抽出來，行為逐字不變（sim LS0）。
  //   fightSetup(run, content, o) -> { pDef, eDef, opts }：只讀 run、不寫（主線那幾個寫回 run 的動作留在 startFight）。之後「每輪挑 5 張上場」（第 I 波 I-2）只改這裡。
  //   o：eDef（他：guestDef／enemyDef／encDef 組好的，原樣回傳）、seed（對決種子）、prologue（序章那場）、tut（教學劇本）、apex（頂點卡試做）、
  //      encore（false＝這場沒有翻面）、encCarry（上一場留下來的 {give}；startFight 從 run.encCarry 拿、切磋不給）、
  //      hp（短局：你這一邊的聲望＝上限＝hp；沒給＝照 run.hp／run.maxHp）
  //   你這一邊（包包、王牌／頂點卡、配件、品味、底氣、〔D〕三流派被動與本派選項、〔I〕翻面）全部照 run 組，主線、切磋一模一樣
  function fightSetup(run, content, o) {
    o = o || {};
    const eDef = o.eDef, prologue = !!o.prologue;
    const opts = { seed: o.seed, hintTable: hintTableOf(content) };
    if (Array.isArray(run.hintSeen)) opts.hintSeen = run.hintSeen;   // 11-17：這一趟看過的提示句（舊存檔沒有＝空）
    const AS10 = assistCfg(content), v10 = !!(AS10 && AS10.v10);
    const apex = (o.apex != null ? !!o.apex : !!AS10) && (!prologue || v10) && !!apexCfg(content);   // v10：序章那場（教學、直接打）也是輔助；?apex=0（o.apex false）照舊 7 星   // 頂點卡試做：序章那場照舊 7 星教學；v6 第 3 段 assist 開著＝沒給 o.apex 也開（給 false＝現行 7 星）
    if (apex) opts.apex = true;
    if (eDef.ace) opts.enemyAce = eDef.ace;
    else if (eDef.boss && (run.bossCard || run.bossAce)) opts.enemyAce = cardFrom(content, run.bossCard || content.aces[run.bossAce]);
    if (o.tut && content.tutorial.script) opts.script = (v10 && apex ? tutOf(content, run.ace) : content.tutorial).script[run.ace] || null;   // v10：第 6 手教王牌（輔助）；?apex=0＝原本那一份
    const fac = !!run.fac && !prologue && !!facCfg(content);   // 第 D 波棒二三流派：照 run.fac（不看網址，R-F9）；序章那場沒有，第 1 位客人起生效
    // 第 I 波翻面：主線對決自動有（序章、o.encore false＝切磋沒有；content.encore.on false＝沒有）。序章那一場（教學、直接打）他從頭到尾不唬人＝沒有東西可以看穿，寫「看穿他／再播一次」是騙人的
    const enc = !prologue && o.encore !== false && !!encCfg(content);
    if (enc) { opts.encore = true; if (o.encCarry && typeof o.encCarry === 'object') { opts.encCarry = { give: o.encCarry.give }; if (o.encCarry.plus > 0) opts.encCarry.plus = o.encCarry.plus | 0; } }
    // v7 A4 翻面：出貨六張輔助牌的翻面照 run.v7.flip（Lv1 就有、給什麼照表；playerDef → v7Flip）。序章那場、切磋（o.v7 false）、這場沒有翻面＝不給＝照舊
    const flip = enc && o.v7 !== false && v7On(run, 'a4') && isPlain(run.v7.flip) ? run.v7.flip : null;
    // 第 I 波 I-2：上場制那幾輪＝包包換成這一輪上場那幾張（lineupOf）；耐聽開著＝唱片換成聽膩後的拷貝（wornCard；主線、切磋、說情重打都吃）；
    //   o.wear＝這場要記出牌次數（startFight 決定：上場制那幾輪、這一位第一場；切磋不給＝不耗耐聽）
    const lu = !prologue && lineupOn(run) && luRound(run), cd = !prologue && condOn(run), wr = !prologue && (wearOn(run) || cd);
    if (wr && o.wear) opts.wear = true;
    if (cd && o.v9 !== false) opts.cond = true;                  // 片況：主線每一場都記出牌次數（說情重打也記；舊的一趟打贏才算、v15 輸贏都算）；切磋（o.v9 false）星照扣、不記
    if (lu) opts.lineup = true;
    // v10：第一位客人開場，台上就是開局那五張（老闆送的；這一趟自己帶了幾張＝你帶的＋老闆送的）。只排第一批抽到的，之後照舊輪；切磋、說情重打以外的位數照舊洗
    if (!prologue && v10 && o.v9 !== false && deckOn(run) && Number.isInteger(AS10.openAt) && run.pos === AS10.openAt) opts.openIds = [].concat(run.seeds || [], run.gifts || []).filter(id => run.bag.includes(id));
    // v15：剛洗好的一開場就在台上（排在上面那幾張前面；最多五張）。openFx＝openIds 前面這幾張是剛洗好的（startDuel 照這個分兩段排）；cond15＝這一場照 v15 的字
    const M17 = !prologue && o.v9 !== false && v17On(run) ? src17(run, run) : null;   // v17 真的帶上場的（押著的、帶回去聽的不算，借來的算）
    if (opts.cond && run.cond.k.v15) { opts.cond15 = true; const F = condFxIds(run, content, M17 ? M17.bag : null); if (F.length) { opts.openIds = F.concat((opts.openIds || []).filter(id => !F.includes(id))); opts.openFx = F.length; } opts.wear15 = condStartWear(run); }   // wear15＝每出一次當場降一級（duel.p.cond）
    if (M17 && M17.lend17) { const O = opts.openIds || [], F = O.slice(0, Math.min(opts.openFx | 0, CFG.handSize - 1)); opts.openIds = [M17.lend17].concat(F, O.filter(id => !F.includes(id))); opts.openFx = F.length + 1; }   // 借來的那一張一開場就在台上（這一段最多五張：剛洗好的讓一格）
    if (!prologue && o.v9 !== false && v18On(run)) opts.v18 = true;
    if (M17) { const X = opts17(run); if (X) opts.x17 = X; }     // 口袋小物、檯燈、貓（duel.p.t17）
    if (!prologue && deckOn(run)) opts.deck = true;              // v9 整包輪流：出掉的那張放回卡池底、從卡池頂抽一張（切磋也是；序章那場照舊）
    if (!prologue && o.v9 !== false && deckOn(run) && (run.tableSwap | 0) > 0) opts.tableSwap = run.tableSwap | 0;   // 樂歷 Lv 3 開打換一張（切磋不給：跟客人比短局，不吃樂歷的好處）
    // v7：對決層那幾條照 run.v7 的快照傳進 startDuel（序章那場不傳；o.v7 false＝切磋 encStart：不傳）。沒傳＝這場照舊規則
    if (!prologue && o.v7 !== false && run.v7) { const V7 = v7Duel(run.v7); if (V7) opts.v7 = V7; }
    // v6（店主 12-01「未來有些天賦或特殊能力能讓玩家多拿牌」）：run.handPlus＝這一趟手牌多幾張（0–3；現在只有試玩面板會給，之後天賦／特殊能力接這裡）
    //   v7 C4：身上配件的 fx.handPlus（唱片袋側袋改成手牌多一張）也算（handPlusOf；切磋 o.v7 false 不算）
    { const hp = prologue ? 0 : handPlusOf(run, content, o.v7 === false); if (hp > 0) opts.handSize = CFG.handSize + hp; }
    // v7 C4 配件數字與字：開打時把 run.v7.relics 疊到你身上的配件（playerDef → relicV7；序章那場、切磋不疊＝照舊）
    const rfx = !prologue && o.v7 !== false ? v7RelicCfg(run) : null;
    const po = apex || fac || enc || wr || rfx ? Object.assign(apex ? { apex: true } : {}, fac ? { fac: true } : {}, enc ? { encore: true } : {}, wr ? { wear: true } : {}, flip ? { flip } : {}, rfx ? { rfx } : {}, opts.cond15 && condFreshN(run) > 0 ? { fresh: true } : {}) : undefined;
    let src = Number.isInteger(o.hp) && o.hp > 0 ? Object.assign({}, run, { hp: o.hp, maxHp: o.hp }) : run;
    if (lu) src = Object.assign({}, src, { bag: lineupOf(run, content) });
    if (M17) src = src17(run, src);
    // v6 第 3 段開局 5 張：序章教學劇本只排老闆原本那四張（script.hand）＝劇本外的送的（第 5 張）排到牌堆最後，教學第 1–6 手抽到的牌跟以前一樣
    if (opts.script && Array.isArray(run.gifts) && run.gifts.length > 4) {
      const sh = [].concat(opts.script.hand || [], opts.script.draw || []), xtra = run.gifts.filter(id => !sh.includes(id));
      if (xtra.length) src = Object.assign({}, src, { bag: src.bag.filter(id => !xtra.includes(id)).concat(xtra.filter(id => src.bag.includes(id))) });
    }
    // v8：對決層那幾條照 run.v8 給（序章那場不給；o.v8 false＝切磋 encStart 不給）；唱片籤＝這一場牌堆裡（上場制＝上場那幾張）帶籤的那幾張
    if (!prologue && o.v8 !== false && run.v8) {
      const V8 = v8Duel(run.v8);
      if (V8) { opts.v8 = V8; if (V8.rules.tag === true) opts.pTag = tagsOf(run, content, src.bag); }
    }
    // v9：帶進對決的那幾塊照 run.v9 給（序章那場不給；o.v9 false＝切磋 encStart 不給）。沒給＝這場照現在的規則
    if (!prologue && o.v9 !== false && run.v9) {
      const V9 = v9Duel(run.v9);
      if (V9) { opts.v9 = V9; if (run.v9demo === 0 && v9On(run, 'duel.demo') && run.pos === (v9Num(run, 'duel.demo.guest', 0) | 0)) opts.v9demo = true; }   // 對決線 demo：這一趟還沒演、正好是那一位
    }
    // v9 對決線 D15：序章那一場（教學劇本或跳過教學）不帶 v9 的規則，只給一個記號讓 view() 也給舉牌、詞與預告（startDuel 的 v9show）。這一趟沒有 duel.raise＝不給＝照舊
    if (prologue && o.v9 !== false && v9On(run, 'duel.raise')) {
      opts.v9show = true;
      if (v9On(run, 'duel.tell') && isPlain(content.hintFit)) { opts.v9tell = v9Num(run, 'duel.tell.p', 0); if (!eDef.fit) eDef.fit = fitOf(content, eDef.deck); }   // 他講的句子也照唱片挑（第一次聽他說話就對不上，會以為遊戲亂講）
    }
    // v9 不限手數、換花樣（店主 2026-12-22）：每一種對決都算（切磋、序章那一場也是）。切磋與序章只換著出、不多騙（p 0：照他們原本的照實率）
    if (v9On(run, 'duel.noCap')) opts.noCap = true;
    if (v9On(run, 'duel.mix')) opts.mix = prologue || o.v9 === false ? { p: 0, echo: 0, trick: 1, vary: 1, cap: 0.5, keep: 1 } : mixAt(run, eDef.pos);
    return { pDef: playerDef(content, src, po), eDef, opts };
  }
  // 先回店裡準備（v143 S-04）：choose retry {shop:true}＝用掉這一輪那一次、回到店裡，花錢換過唱片再走過去跟同一位打。
  //   run.again＝{pos, id, seed}：選的當下就把那一場的對決種子抽好（＝直接「再一場」會抽到的同一顆），startFight 用掉就刪；換位（advance、jumpTo）也刪。
  //   他是誰、帶哪幾張照舊由 guestDef 從第幾位算（不看你的背包）＝回店裡逛不能重抽對手。沒有這一欄（舊存檔、沒選過）＝一個位元都不變
  const nextSeed = run => (Math.floor(rng(run) * 4294967296) >>> 0) || 1;
  function againOf(run) { const a = run && run.again; return isPlain(a) && a.pos === run.pos && typeof a.id === 'string' && Number.isInteger(a.seed) && a.seed > 0 ? a : null; }
  function againSeed(run, id) { const a = againOf(run); return a && a.id === id && run.prologue !== 'pending' ? a.seed >>> 0 : 0; }
  function startFight(run, content, o) {
    o = o || {};
    if (run.duel) return { duel: run.duel, events: [], enemyId: run.duelEnemy || run.duel.e.id, resumed: true };   // a saved fight in progress (or over but not finished)
    if (run.over || run.pending) return null;
    const enemyId = current(run, content);
    if (!enemyId) return null;
    if (isPlain(run.ask) && run.ask.state === 'got' && v8On(run, 'ask')) choose(run, content, { type: 'askKeep' });   // v8 委託：買到目標還沒決定交不交就開打＝先留著
    const prologue = run.prologue === 'pending';
    if (!prologue) wantSeal(run, content);                     // v15：沒挑就開打＝左邊那一樣；開打之後不能改（說情重打照留）
    if (!prologue && upLive(run, run.pos)) upStats(run).on++;   // v16：開著挑戰打了一場
    const tut = !!o.tutorial && prologue && !!content.tutorial;
    const eDef = prologue ? enemyDef(content, enemyId, Object.assign({ tutorial: tut }, tut && o.apex !== false ? { ace: run.ace } : {})) : guestDef(run, content, enemyId, run.pos);
    const seed = againSeed(run, enemyId) || nextSeed(run);
    delete run.again;
    if (!Number.isInteger(run.hp) || run.hp < 1) run.hp = run.maxHp || CFG.playerHp;
    run.hpIn = run.hp;                                        // 說情重打從這裡開始（裁定 8）
    if (!prologue) run.fought = true;                          // 跟客人開打過：之後這一趟不能再換王牌（canSwitchAce）
    // 第 I 波翻面：吃掉上一場留下來的 run.encCarry（說情重打也算下一場）；這場沒有翻面（序章、o.encore false、關掉）就不讀不清
    const enc = !prologue && o.encore !== false && !!encCfg(content);
    const carry = enc && run.encCarry && typeof run.encCarry === 'object' ? Object.assign({ give: run.encCarry.give }, run.encCarry.plus > 0 ? { plus: run.encCarry.plus | 0 } : {}) : null;
    if (enc && 'encCarry' in run) run.encCarry = null;
    // 第 I 波 I-2 耐聽：上場制那幾輪、這一位第一場（run.wearPos 記著；說情重打＝同一位第二場不算）才記出牌次數；這一輪上場打過的移出 rested（坐板凳＝整輪沒上場）
    let wearNow = false;
    if (!prologue && (lineupOn(run) || wearOn(run)) && luRound(run)) {
      if (lineupOn(run) && run.wearPos !== run.pos) luAutoBench(run, content);   // 備案 'worn'：上場那張聽膩、替補比它新鮮＝自動頂上（說情重打照同一副，不換）
      if (wearRound(run) && run.wearPos !== run.pos) { wearNow = true; run.wearPos = run.pos; }
      if (Array.isArray(run.rested) && run.rested.length) { const L = lineupOf(run, content); run.rested = run.rested.filter(id => !L.includes(id)); }
    } else if (!prologue && wearRound(run) && run.wearPos !== run.pos) { wearNow = true; run.wearPos = run.pos; }   // v6 第 2 段：耐聽比上場制早開（wearFrom）＝整個包包上場那幾輪也記；坐板凳＝整輪沒出過（wearRecord 拿掉出過的）
    const F = fightSetup(run, content, Object.assign({ eDef, seed, prologue, tut, apex: o.apex, encore: o.encore, encCarry: carry }, wearNow ? { wear: true } : {}));
    let r = startDuel(F.pDef, F.eDef, F.opts);
    // 2026-12-23：序章那一場（沒有教學劇本：跳過教學直接打）第一手一定有得挑——台上至少一張寫「剋他」。沒有就換一顆對決種子再洗（最多 12 顆，種子從這一場那顆算出來，不多抽 run.rng）；
    //   新玩家的第一手是跟著「剋他」走的，三張都比不贏等於沒教。只看公開的（畫面上那個詞），?v9=0（v9show 沒開）照舊
    if (prologue && F.opts.v9show && !F.opts.script && v9On(run, 'duel.first')) {
      const green = d => { const w = view(d).words; return !!(w && w.some(x => x && x.raise === 'win')); };
      for (let k = 1; k <= 12 && !green(r.duel); k++) r = startDuel(F.pDef, F.eDef, Object.assign({}, F.opts, { seed: fnv1a32('first' + k + '@' + seed) || 1 }));
    }
    run.duel = r.duel; run.duelEnemy = enemyId;
    return { duel: r.duel, events: r.events, enemyId };
  }
  // 升級：經驗滿「目前等級＋3」升一級；每升一級聲望上限 +1、現有聲望也 +1，再三選一（levelUps 記還沒選的次數）
  //   第 D 波樂歷「局內經驗」（run.xpMul＝1＋0.1×級）：每次 n×xpMul，零頭累積在 run.xpFrac（10 場 2 經驗 ×1.2＝24）
  //   第 I 波 I-0（SPEC-I §7.2；店主 11-20「第一輪就要讓玩家升級 局內升級也是」）：Lv1→2 只要 firstNeed（2＝打贏第 1 位就升；全贏 Lv2 第 1 位、Lv3 第 4 位、Lv4 第 5 位），
  //   之後照舊「等級＋levelNeed」；第一級不自動加聲望上限（firstHp 0）＝抵銷第一位升級讓前期變簡單（SPEC-I 附錄 Z5；q.easy 不動）。
  //   firstNeed 0／沒給＝舊規則；firstHp 不是非負整數＝照 levelHp。畫面的經驗條、選秀（choose draft）都用這兩個
  function xpNeed(T, level) { return (level | 0) <= 1 && T.firstNeed > 0 ? T.firstNeed | 0 : (level | 0) + T.levelNeed; }
  function levelHpAt(T, level) { return (level | 0) <= 1 && Number.isInteger(T.firstHp) && T.firstHp >= 0 ? T.firstHp : T.levelHp; }
  function gainXp(run, T, n) {
    if (run.xpMul > 1) { const x = n * run.xpMul + (+run.xpFrac || 0); n = Math.floor(x + 1e-9); run.xpFrac = Math.max(0, round6(x - n)); }
    run.xp += n; let ups = 0;
    while (run.xp >= xpNeed(T, run.level)) { const h = levelHpAt(T, run.level); run.xp -= xpNeed(T, run.level); run.level++; run.maxHp += h; run.hp += h; run.levelUps++; ups++; }
    return ups;
  }
  // 這一場他出過的每一張（不重複、照出的順序）：不限手數的場出掉的會回牌堆再抽上來，e.thrown 只剩「現在不在他手上的」→ 照這場紀錄（log 的 eId）；其他場照舊
  function metOf(duel) {
    const E = duel && duel.e;
    return uniq(duel && duel.noCap ? (duel.log || []).map(l => l && l.eId).filter(Boolean) : ((E && E.thrown) || []).map(c => c && c.id).filter(Boolean));
  }
  function finishFight(run, content, duel) {
    duel = duel || run.duel;
    if (!duel || !duel.over) return { error: 'notOver' };
    const enemyId = run.duelEnemy || duel.e.id;
    const E = content.enemies[enemyId] || {};
    const S = run.stats, win = duel.over.win, T = trialCfg(content, run.tier);
    if (Array.isArray(duel.hintSeen)) run.hintSeen = duel.hintSeen.slice(-HINT_SEEN_MAX);   // 11-17：這場抽到的提示句接上去（輸了說情重打也算看過）
    const prologue = run.prologue === 'pending' && enemyId === (content.prologueEnemy || 'man');
    const cls = prologue ? 'prologue' : classAt(run.pos), pos = run.pos;
    S.fights++; S.hands += duel.stats.hands;
    if (duel.pTag && !prologue && v8On(run, 'tag')) {                // v8（第 2 棒）：這一趟每張出過幾次（主線客人場；策略挑「上場最常出」的那張換籤／整新）
      const VS = v8Stats(run), PL = isPlain(VS.plays) ? VS.plays : (VS.plays = {});
      for (const l of duel.log || []) if (l && l.pId && !l.ace) PL[l.pId] = (PL[l.pId] | 0) + 1;
    }
    if (!prologue && Array.isArray(duel.opened) && isPlain(run.tag)) for (const id of duel.opened) if (run.tag[id] === 'seal') delete run.tag[id];   // v18 未拆封：這一場出過＝拆了
    const met = metOf(duel);
    for (const id of met) if (!S.met.includes(id)) S.met.push(id);
    run.duel = null; run.duelEnemy = null;
    if (run.v9demo === 0 && Number.isInteger(duel.v9demo)) run.v9demo = duel.v9demo > 0 ? duel.v9demo : -1;   // v9 對決線 demo：那一位打完了＝記下演在第幾手（沒機會演＝−1），之後不再演
    // 第 I 波 I-2 耐聽：這場要算（duel.wearOn）＝出牌次數先記進 run.wear（在領獎、換輪之前）；新聽膩的給領獎畫面（out.effects {t:'worn', id, n}；還在領獎＝pending.worn 也記一份，重新整理照畫）
    const worn = duel.wearOn && duel.p.plays && wearOn(run) ? wearRecord(run, content, duel.p.plays) : null;
    // 片況：在領獎之前算＝壞掉的已經離開背包。畫面讀 out.cond｜pending.cond（領獎小字）與 run.cond.news（播壞小卡，演完 condSeen）。序章、切磋不算
    //   舊的一趟：打贏的那一場才耗。v15（run.cond.k.v15；店主 12-25「每次出牌都會降耐久度」）：輸贏都算，次數跟對決裡看到的一模一樣；輸了的那一場在下面說情、結束都定好之後才寫（看是不是這一趟結束）
    const cndOn = !prologue && !!duel.condOn && condOn(run); let cnd = win && cndOn ? condRecord(run, content, duel.p.plays, null, duel.p.cond) : null;
    const pleaUp = run.pleaUp | 0; if ('pleaUp' in run) delete run.pleaUp;   // 第 D 波棒三「老客人的面子」這場加了幾（choose retry 記；打完就清）
    let look20 = 0, tag18 = 0, x17 = null, wd = null, wd2 = null, up16 = null, earn = 0, heal = 0, ups = 0, aceWon = null, aceFirst = false, aceNew = false, aceUnlock = null, extra = null, lowHeal = 0, deepHeal = 0, rackUp = null;
    if (duel.p.fac && duel.stats.fac) { if (!S.fac || typeof S.fac !== 'object') S.fac = {}; S.fac.fights = (S.fac.fights | 0) + 1; for (const k of Object.keys(duel.stats.fac)) S.fac[k] = (S.fac[k] | 0) + duel.stats.fac[k]; }   // 第 D 波棒二：一趟的派別觸發累計（run.stats.fac；sim、上線後記）
    if (win) {
      S.wins++;
      earn = Math.max(0, econ(content).win[cls] | 0);
      if (run.payMul > 1) earn = Math.round(earn * run.payMul);   // 第 D 波樂歷「酬勞」：打贏的錢 +10%／級
      if (!prologue && v17On(run)) { x17 = earn17(run, earn); earn = x17.n; }   // v17 霓虹燈多給、海報少收
      const lk = run.look20, lkN = !prologue && isPlain(lk) && lk.p === pos && lk.ok === 1 ? Math.max(0, ((content.v20 || {}).cash) | 0) : 0; if (lkN > 0) { earn += lkN; look20 = lkN; }   // v20 他喜歡你這一身（run.look20＝開打那一刻畫面寫的 {p 第幾位, ok}）
      const px18 = prologue || !duel.p.t18 ? 0 : (duel.log || []).reduce((t, l) => t + rTags(l).reduce((a, x) => a + (x.cash | 0), 0), 0); if (px18 > 0) { earn += px18; tag18 = px18; }   // v18 標價貼紙：打贏才拿得到
      run.money += earn; S.earned += earn;
      if (prologue) {
        run.prologue = 'done';
        run.hp = run.maxHp;                                   // 裁定 1：序章打完聲望回滿，第 1 位從滿血開始
        const cards = (E.drop ? [E.drop] : []).filter(id => !run.bag.includes(id) && content.cards[id]);
        const relics = (((content.rewards || {}).prologueRelics) || []).filter(id => !run.relics.includes(id));
        run.pending = { type: 'reward', enemyId, prologue: true, cards, relics, need: 'cardThenRelic', cardDone: !cards.length, relicDone: !relics.length };
        // 男子掉的 Eminem 在他牌組裡、也打出來過（店主 11-13）＝客人掉落，給一趟留一張
        if (!Array.isArray(run.drops)) run.drops = [];
        for (const id of cards) if ((E.deck || []).some(c => (c && c.id || c) === id) && !run.drops.includes(id)) run.drops.push(id);
      } else {
        S.beaten++;
        for (const id of run.relics) { const R0 = relicOk(content, id) && content.relics[id].fx; if (R0 && R0.rack > 0) {   // v6 第 4 段 gear2 唱片架：帶著它每打贏 rack 位，聲望上限 +1（最多 max；run.g2rack 計數、g2rackHp 加了幾；聲望照下面「打贏回」算到新上限為止）
          run.g2rack = (run.g2rack | 0) + 1; if (run.g2rack % R0.rack === 0 && (run.g2rackHp | 0) < (R0.max | 0)) { run.g2rackHp = (run.g2rackHp | 0) + 1; run.maxHp += 1; rackUp = { t: 'rack', n: 1, k: run.g2rackHp, max: R0.max | 0 }; } } }
        const AW0 = assistCfg(content) ? assistCfg(content).winHeal : apexCfg(content) ? apexCfg(content).winHeal : null;   // v6 第 3 段：assist 開著照 assist.winHeal（null＝照 C.trial，不另外蓋；{normal, elite, boss}＝分級）
        const AW = AW0 && typeof AW0 === 'object' ? AW0[cls] : AW0;
        let winHeal = duel.apexMode && Number.isInteger(AW) ? AW : cls === 'normal' && Number.isInteger(T.healNormal) && T.healNormal >= 0 ? T.healNormal : T.heal;   // 頂點卡試做：回 winHeal；v6 第 2 段 healNormal＝打贏一般客人回幾（沒給＝heal）
        if (v7On(run, 'b1') && isPlain(run.v7.arc) && isPlain(run.v7.arc.heal) && Number.isInteger(run.v7.arc.heal[cls])) winHeal = Math.max(0, run.v7.arc.heal[cls]);   // v7 B1：打贏回幾照 v7.arc.heal（試煉階級少回的照舊扣在後面）
        if (T.healAdd || (T.healAddNormal && cls === 'normal')) winHeal = Math.max(0, winHeal + (T.healAdd | 0) + (cls === 'normal' ? T.healAddNormal | 0 : 0));   // 第 D 波棒三試煉階級「小氣」（add:{healAdd:−1}；§14-5 備案 healAddNormal＝只有一般客人）：兩種模式都少回（SPEC-D §5.2、CRITIQUE 2.2）
        if (duel.p.fac && duel.p.fx && duel.p.fx.lowHeal > 0 && duel.p.hp * 2 < duel.p.max) { lowHeal = duel.p.fx.lowHeal | 0; winHeal += lowHeal; }   // 第 D 波棒二 冷門「熟客」：聲望不到一半時打贏多回
        if (duel.p.fac && duel.p.fx && duel.p.fx.lowHealQ > 0 && duel.p.hp * 3 < duel.p.max) { lowHeal += duel.p.fx.lowHealQ | 0; winHeal += duel.p.fx.lowHealQ | 0; }   // 棒三審查派樹「撐住」：聲望不到三分之一時打贏多回（跟熟客疊）
        if (duel.p.fac && duel.p.fx && duel.p.fx.deep > 0) {      // 第 D 波棒三派樹「深耕」（口碑／識破／破例）
          const D = deepNow(duel.p);                               //   carry＝跨場累積：記滿 per 手、打贏那場多回 1（棒三審查：一場最多 3 手，舊的「一場記到 2k 手」第 2、3 級永遠用不到）；沒 carry＝舊規則（這一場 min(級, ⌊手數÷per⌋)）
          deepHeal = D.got;
          if (D.carry) deepKeep(run, D.left);
          if (deepHeal > 0) { winHeal += deepHeal; if (S.fac && typeof S.fac === 'object') S.fac.deep = (S.fac.deep | 0) + deepHeal; }
        }
        const SF17 = decor17(run, 'sofa'); if (SF17 > 0) { winHeal += SF17; if (x17) x17.sofa = SF17; }   // v17 沙發：打贏多回
        const SW21 = sgOf(run, 'slow'); if (SW21 > 0) { winHeal += SW21; if (x17) x17.slow = SW21; }   // v21 慢歌
        run.hp = Math.min(run.maxHp, Math.max(1, duel.p.hp) + winHeal);   // 打贏回 3（不超過上限）
        heal = run.hp - Math.max(1, duel.p.hp);
        ups = gainXp(run, T, T.xp[cls] | 0);
        run.streak++; if (run.streak > run.bestStreak) run.bestStreak = run.streak;
        if (cls === 'boss' && run.unlock) {                   // 解鎖制：他這場真的帶的那張（每輪可以不同）；這一趟每張新卡各算一次「收了」
          const won = bossWonCard(run, content, duel);
          if (won) {
            const tiers0 = unlockTiersOf(run, content), had = ownedApexOf(run, content).includes(won), t = tierOfApex(content, won);
            if (!Array.isArray(run.acesWon)) run.acesWon = [];
            aceWon = won; aceFirst = !run.acesWon.includes(won); aceNew = aceFirst && !had;
            aceUnlock = aceFirst && t && !tiers0.includes(t) ? t : null;
            if (aceFirst) { run.acesWon.push(won); run.taken++; }
            run.aceWon = true;
          }
        } else if (cls === 'boss' && content.aces && content.aces[run.bossAce]) {
          aceWon = content.aces[run.bossAce];                 // 藏家的王牌收進唱片櫃（畫面做；同一張每輪都送，只算一次「收了」）
          aceFirst = !run.aceWon;
          if (!run.aceWon) { run.aceWon = true; run.taken++; }
        }
        let cards = met.filter(id => content.cards[id] && !content.cards[id].tier && !run.bag.includes(id));
        wd = wantDone(run, duel); const road0 = Array.isArray(run.road) ? run.road.length : 0;   // v15：這一場講好的那一樣（沒有 run.v15、傳說藏家＝null）
        up16 = upLive(run, pos) ? upOf(run, content) : null; if (up16 && wd) wd2 = wantDone(run, duel, run.want15.pick === 0 ? 1 : 0);   // v16 挑戰打贏：另一樣也拿
        const wdL = [wd, wd2].find(x => x && W15_L.includes(x.k)) || null;
        // 第 C 波（SPEC-C §3.3、§3.4）：一般／菁英＝戰利品列（三張蓋牌）、藏家＝寶箱（踢館帖那輪撐完四張＋$5,000）；候選換成翻出來的那幾張。
        //   藏家頂點卡（上面 bossWonCard／acesWon）一行不動；寶箱、戰利品列都不放頂點卡
        const W = wcCfg(content), dareWon = cls === 'boss' && !!run.dare && run.dare.round === run.round;
        if (cls === 'boss' && W.chest.on) {
          extra = wantChest(run, content, chestRow(run, content, duel, met, pos, dareWon), duel, met, pos); extra.kind = 'chest'; cards = extra.cards;   // wantChest＝v15 木箱多一張（沒講好＝原樣回來）
          if (dareWon) { wcEarn(run, 'dare', W.chest.dareCash); wcStats(run).dareWon++; extra.dareCash = W.chest.dareCash; }
        } else if (cls !== 'boss' && W.loot.on) { extra = wantLoot(run, content, favLoot(run, content, lootRow(run, content, condDeck(run, duel), met, pos, cls, earn), pos), duel, met, pos, wdL, road0); extra.kind = 'loot'; cards = extra.cards; }   // favLoot＝v9 天賦「多看一張」、wantLoot＝v15 講好的那一樣（沒有＝原樣回來）
        // 客人掉落（SPEC 從唱片櫃挑牌開局 §1 裁定 6、7）：獎勵候選＝他這一場真的丟過的（trialDeck 換牌、加星後那一副；王牌不掉）；沒拿的也記，給一趟留一張
        //   第 C 波開著：＝戰利品列／寶箱翻出來的那幾張（SPEC-C §6「從抽到或對方掉落的專輯裡帶走 1 片」）
        if (!Array.isArray(run.drops)) run.drops = [];
        for (const id of cards) if (!run.drops.includes(id)) run.drops.push(id);
        let relics = [];
        if (cls === 'elite' || cls === 'boss') {
          const pool = uniq([].concat((((content.rewards || {}).relicPool) || Object.keys(content.relics || {})), g2List(content, 'reward'), add18(run))).filter(id => relicFree(run, content, id));   // v7 C1：已有主修＝不出另外兩件（relicFree；c1 沒開＝照舊）
          // 第 D 波樂歷 Lv10（run.relicPick 3）：三選一＝照 run.rng 依序抽不重複的幾件；1 件時跟原本同一個亂數、同一件
          if (pool.length) { const left = pool.slice(), n = Math.min(left.length, run.relicPick > 1 ? run.relicPick | 0 : 1); for (let i = 0; i < n; i++) { const x = pickOne(left, run); relics.push(x); left.splice(left.indexOf(x), 1); } }
          if (g2On(content) && content.gear2.rewardTwo && relics.length && !relics.some(id => content.relics[id].g2)) {   // v6 第 4 段 gear2 rewardTwo：獎勵框保證有一件新配件（雜湊挑、不取 run.rng＝其他照舊）
            const nw = pool.filter(id => content.relics[id].g2 && !relics.includes(id));   //   樂歷 Lv10 三選一（已經 3 件）＝最後一件換成新的（框只有三格）；1–2 件＝多一件
            if (nw.length) { const x = nw[Math.floor(hash01(run.seedKey + '#g2r#' + run.runNo + '#' + run.pos) * nw.length)]; if (relics.length >= 3) relics[relics.length - 1] = x; else relics.push(x); }
          }
        }
        const gCash = x => (x && x.k === 'gear' && x.ok && !relics.length ? { k: 'cash', ok: true, n: wantCash(run) } : x); wd2 = gCash(wd2); wd = gCash(wd);   // v15：唱片配件全拿過了（開打前自己買走最後一件）＝改給錢（照這一輪的），答應的一定有東西
        const boss16 = !!up16 && cls === 'boss', bossBoth = boss16 && relics.length > 0 && cards.length > 0;   // v16 傳說藏家的挑戰：木箱的唱片、配件都拿；配件全有了＝改給錢
        const both = [wd, wd2].some(x => x && x.k === 'gear' && x.ok) || bossBoth;   // v15 配件也給你：唱片拿完再挑配件（序章那一種 need，畫面本來就會）
        run.pending = { type: 'reward', enemyId, prologue: false, pos, cls, cards, relics, need: both ? 'cardThenRelic' : relics.length ? 'cardOrRelic' : 'card', cardDone: !cards.length, relicDone: !relics.length, aceWon };
        if (wd) run.pending.want15 = Object.assign({}, wd);       // v15：畫面讀（重新整理照畫）；三張都全新的那一種，condOffer／condWhere 也看它
        if (wd2) run.pending.want16 = Object.assign({}, wd2);     // v16 挑戰打贏：另一樣
        if (up16) {                                               // v16：這一場開著挑戰打贏了（畫面讀）
          const X = { k: up16.k, n: up16.n }; if (boss16) { if (bossBoth) X.both = 1; else { X.cash = up16.cash; wcEarn(run, 'want', up16.cash); } }
          run.pending.up16 = X; upStats(run).win++;
        }
        // v7 A3 戰利品保留壓過的星數（decks.lootKeep）：候選裡是他這場牌單上的、而且星數跟卡池原卡不一樣的＝記他打出來那個版本（kept[id]＝{c,o,h}；公開牌單 deckPub 的星數）。
        //   補的、金色的（不是他的牌）＝原卡，不記。choose take 拿了才寫進 run.plus（keep）；沒有任何一張壓過＝不多這個鍵
        const kept = lootKept(run, content, duel, cards); if (Object.keys(kept).length) run.pending.kept = kept;
        if (rackUp) run.pending.rack = { k: rackUp.k, max: rackUp.max };   // v6 第 4 段 gear2：唱片架這場加了上限（重新整理照畫領獎那行）
        if (extra) Object.assign(run.pending, { kind: extra.kind, src: extra.src, gold: extra.gold, packet: extra.packet || null, apexSlot: extra.apexSlot || [],
          skipCash: extra.kind === 'chest' ? W.chest.skipCash : W.loot.skipCash, dare: dareWon });
        if (extra && Array.isArray(extra.fav) && extra.fav.length) run.pending.fav = extra.fav.slice();   // v9 天賦「多看一張」：多的那幾張（畫面標出來；沒有＝不多這個鍵）
        // v8 唱片籤（dev/v8/SPEC.md §2.3）：戰利品列／藏家寶箱有 p 的機率其中一張帶籤（pending.tags＝{卡 id: 籤}；翻開才看得到＝畫面管）；這一趟第一列必有（序章那場不算：上面 prologue 那支不走這裡）
        if (extra) { const tg = v8RowTag(run, cards.filter(id => !tagAce(run, content, id)), extra.kind, pos) || (wdL && wdL.k === 'tag' && wdL.ok ? wantTag(run, cards.filter(id => !tagAce(run, content, id)), pos) : null); if (tg) run.pending.tags = tg; }   // v15 有一張帶籤：先照現有那一次擲，沒擲到才補
        if (wd) wantPay(run, wd);                                 // v15：多給錢、免費洗一張、木箱多一張＝當場記
        if (wd2) wantPay(run, wd2);
        if (cnd) run.pending.cond = clone(cnd);                  // 片況：這場變差的、壞掉的、老闆補的（重新整理照畫）
      }
      if (!prologue) fin17(run, duel, enemyId, pos, x17);      // v17：記下他這一場常出什麼、口袋小物用掉了（要在 settle 之前：換位就抽下一位的）
      settle(run, content);
    } else {
      if (!prologue) run.streak = 0;
      if (pleaUp) run.hpIn = Math.max(1, run.hpIn - pleaUp);   // 棒三審查：說情重打那場加的「老客人的面子」不算進開打前（choose retry 從 hpIn 起算），再說情才不會疊
      run.hp = run.hpIn;                                      // 輸了不寫回：說情從開打前的聲望重打
      if (duel.p.fac && duel.p.fx && duel.p.fx.deepCarry) deepKeep(run, deepNow(duel.p).acc);   // 深耕跨場累積：輸的那場記到的手也算（下一場打贏才回）
      if (prologue) run.pending = { type: 'retry', enemyId, free: true };
      else if (run.safety && pos === 1) { run.safety = false; wcStats(run).safety++; run.pending = { type: 'retry', enemyId, free: true, safety: true, pos }; }   // 第 C 波新手保底：第 1 位輸了免費重打一次（不吃說情）
      else if (run.retryLeft > 0) run.pending = { type: 'retry', enemyId, free: false, pos };
      else if (run.plea > 0) run.pending = { type: 'retry', enemyId, free: false, pos, plea: true };   // 第 D 波樂歷「備用說情」：這一輪的說情用完才用、這一趟一次、不每輪補（SPEC-D §2.7）
      else {
        run.over = 'dead';
        S.lostAt = { enemyId, pos, round: run.round, idx: run.idx, cls, n: duel.n, last: duel.last };
      }
      if (!prologue) fin17(run, duel, null, pos, null);
      if (cndOn && run.cond.k.v15) cnd = condRecord(run, content, duel.p.plays, run.over ? 'over' : 'lose', duel.p.cond);   // v15：輸了，出過的一樣舊了（說情重打、新手保底、先回店裡都是）
    }
    let encCarry = null;
    if (duel.p.enc) {                                         // 第 I 波安可：這場留下來的（只有打過有安可的對決才寫 run.encCarry；一趟結束清掉）＋一趟的計數（sim 讀）
      encCarry = !prologue && !run.over && duel.over.encCarry && ENC_GIVE.includes(duel.over.encCarry.give) ? Object.assign({ give: duel.over.encCarry.give }, duel.over.encCarry.plus > 0 ? { plus: duel.over.encCarry.plus | 0 } : {}) : null;
      run.encCarry = encCarry;
      const SE = S.enc && typeof S.enc === 'object' ? S.enc : (S.enc = { fights: 0, lit: 0, carryIn: 0, carryOut: 0, used: 0 }), de = duel.stats.enc || {};
      SE.fights++; for (const k of ['lit', 'carryIn', 'carryOut', 'used']) SE[k] = (SE[k] | 0) + (de[k] | 0);
    }
    if (worn || Array.isArray(run.wornLate)) {                 // 第 I 波 I-2 領獎小字（pending.worn）；修正棒 11-22：輸了等說情＝先記 run.wornLate，重打贏了一起寫進領獎
      const pd = run.pending, all = [];
      for (const x of (Array.isArray(run.wornLate) ? run.wornLate : []).concat(worn || [])) {
        if (!x || !run.bag.includes(x.id)) continue;
        const k = all.findIndex(y => y.id === x.id); if (k >= 0) all[k].n = Math.max(all[k].n, x.n | 0); else all.push({ id: x.id, n: x.n | 0 });
      }
      if (pd && pd.type === 'retry') { if (all.length) run.wornLate = all; }
      else { if (all.length && pd && pd.type === 'reward' && !pd.prologue) pd.worn = all; delete run.wornLate; }
    }
    const out = { win, by: duel.over.by, enemyId, met, offer: run.pending, over: run.over, earn, pos, cls, heal, levelUps: ups, aceWon, aceFirst, aceNew, aceUnlock };
    if (growCfg(content) && duel.apexMode && !prologue) out.aceXp = win && duel.stats && duel.stats.apexAt > 0 ? 1 : 0;   // v6 第 3 段王牌養成：這張王牌有發動、這場打贏＝1 點（畫面記進存檔；序章、切磋不算）
    if (worn) out.effects = worn.map(x => ({ t: 'worn', id: x.id, n: x.n }));
    if (cnd) out.cond = cnd;
    if (look20) out.look20 = look20;                         // v20 他喜歡你這一身，多給的（已含在 earn 裡）
    if (tag18) out.tag18 = tag18;                            // v18 標價貼紙多拿的（已含在 earn 裡）
    if (rackUp) out.effects = (out.effects || []).concat([rackUp]);   // v6 第 4 段 gear2 唱片架：{t:'rack', n:1, k:加到第幾, max}（C.gear2.ui.rackUp）
    if (duel.p.enc) out.encCarry = encCarry;
    if (extra) out.packetCash = extra.packet && extra.packet.kind === 'cash' ? extra.packet.n : 0;   // 第 C 波：紅包那筆（已入帳；畫面 cashAfter 起點要扣回、再演第二段）
    if (extra && extra.kind === 'chest' && extra.dareCash) out.dareCash = extra.dareCash;
    if (lowHeal) out.lowHeal = lowHeal;                      // 第 D 波棒二：熟客多回的那幾點（已含在 heal 裡；畫面可以補一句）
    if (x17 && (x17.neon || x17.off || x17.sofa || x17.back || x17.hit || x17.slow)) out.x17 = x17;   // v17：{n 最後幾塊, neon 霓虹燈多給的, off 海報少收的, sofa 多回的, back:[回到背包的]}（錢、聲望都已經算進去）
    if (wd) out.want = Object.assign({}, wd);                 // v15：講好的那一樣 {k, ok, a?, id?, n?, c?, all?}
    if (wd2) out.want2 = Object.assign({}, wd2);              // v16 挑戰打贏的另一樣
    if (up16) out.up16 = Object.assign({}, (run.pending || {}).up16 || { k: up16.k, n: up16.n });
    const wC = [wd, wd2].reduce((t, x) => t + (x && x.ok && x.k === 'cash' ? x.n | 0 : 0), 0) + ((out.up16 && out.up16.cash) | 0);
    if (wC > 0) out.wantCash = wC;                            // v15：多給的那筆（已入帳；畫面「原本多少錢」要扣回，跟 packetCash 同一套）
    if (deepHeal) out.deep = deepHeal;                       // 第 D 波棒三：深耕多回的那幾點（已含在 heal 裡；C.factions.ui.deepWin）
    return out;
  }
  // 獎勵收完：有升級就先選（連升就連選），選完才到下一位
  function settle(run, content) {
    const p = run.pending;
    if (!p || p.type !== 'reward' || !p.cardDone || !p.relicDone) return;
    if (!p.prologue && run.levelUps > 0) { run.pending = null; run.pending = { type: 'level', enemyId: p.enemyId, pos: p.pos, level: run.level - run.levelUps + 1, offer: levelOffer(run, content) }; return; }
    advance(run, p, content);
  }
  // 三選一：固定照 品味→底氣→聲望上限 的順序（店主 11-20：「三項升級不要選項一直跳動 就照品味底氣聲望這個順序固定」；原本第一格照雜湊在品味、底氣之間換）
  //   第 D 波棒二（run.fac）：要選的那一級（level − levelUps＋1）逢 levelEvery（Lv5、10、15…）多第 4 格本派 {pick:'fac', id}（佔那一級：拿了不加屬性，聲望上限 +1 照加）；
  //   o.draft（中繼點選秀）不出本派格（SPEC-D §3.5、CRITIQUE 2.1；跳過的不補發：R-F11）
  function levelOffer(run, content, o) {
    if (run.pending && run.pending.type === 'level' && Array.isArray(run.pending.offer)) return run.pending.offer.map(x => Object.assign({}, x));
    const T = trialCfg(content, run.tier);
    const out = ['atk', 'def', 'hp'].map(pick => ({ pick, n: T.picks[pick] | 0 }));
    if (run.fac && !(o && o.draft)) {
      const F = facCfg(content), lv = (run.level | 0) - (run.levelUps | 0) + 1;
      if (F && F.occupy !== false && facDue(run, content, lv)) {
        const P2 = facTalHas(run, content, 'pick2'), nth = P2 ? (P2.nth > 0 ? P2.nth | 0 : P2.once ? 1 : 0) : 0;   // 棒三派樹「挑著學」：出兩個（nth＝只有這一趟第 nth 次本派格；once＝第 1 次；都沒寫＝每次）
        const two = !!P2 && (!nth || (run.picks || []).filter(x => String(x).startsWith('fac:')).length === nth - 1);
        out.push(...facOffer(run, content, lv).slice(0, two ? 2 : 1));
      }
    }
    return out;
  }
  // 下一位（第 5 位打完：新一輪的 5 位、說情重設、商店補貨）；走到中繼點那一位就記（SPEC §0「走到就記」）
  function advance(run, p, content) {
    run.pending = null;
    if (p && p.prologue) return;
    delete run.retryDeck; delete run.again;
    if (run.drink) { const d = run.drink; d.left = (d.left | 0) - 1; if (!(d.left > 0)) run.drink = null; }   // 第 I 波 I-3b 熱美式／高粱：打完一位少一位（說情重打同一位不扣；切磋不走這裡＝不扣）
    run.pos++;
    if (isCheckpoint(run.pos, content) && !run.checkpoints.includes(run.pos)) run.checkpoints.push(run.pos);
    run.idx = (run.pos - 1) % PER_ROUND;
    if (run.idx === 0) {
      const prev = run.order;
      run.round = roundOf(run.pos);
      run.order = roundOrder(content, run.seedKey, run.runNo, run.round, prev);
      const TR = trialCfg(content, run.tier); if (!TR.retryRun) run.retryLeft = TR.retry;   // v171（店主 2026-12-28「一趟限一次」）：trial.retryRun＝整趟就那幾次，換輪不補
      if (run.unlock) run.bossCard = bossCardFor(run, content);   // 解鎖制：新一輪的藏家帶哪張（上一輪收到的已經算進 run.acesWon）
      if (condOn(run)) condRound(run, content);                  // 片況：老闆這一輪有沒有找到一張播壞的（補貨之前：要擺進特價區）
      restock(run, content);
      // 第 C 波（SPEC-C §3.4）：上一輪的踢館帖、算命作廢；攤位在換輪（補貨、一檔貨換檔）之後、這一輪第 1 位之前
      if (run.dare && run.dare.round < run.round) run.dare = null;
      if (run.fortune && run.fortune.pos < run.pos) run.fortune = null;
      if (Array.isArray(run.fortune) && run.fortune.length) run.fortune = run.fortune.filter(x => x && x.round >= run.round);   // 第 I 波 I-3a：翻到的籤換輪清掉
      if (lineupOn(run) || wearOn(run) || deckOn(run)) luNewRound(run, content);   // 第 I 波 I-2：坐板凳回滿、這一輪重挑上場（攤位那一步／lineupDue）
      if (wcCfg(content).stall.on) stallSession(run, content);
    } else if (run.shop && lotCfg(content).on) {               // 一檔貨：每位客人之間從這一檔換下一批上架（沒有檔／不是這一輪的＝先 fixLot）
      if (!lotOk(run, content)) fixLot(run, content);
      shelve(run, content);
    }
    if (v8On(run, 'ask')) v8AskRoll(run, content);               // v8 委託（dev/v8/SPEC.md §4）：換輪過期、這一輪的空檔出一件、目標補上它那一箱（盲選之前：盲選不挑架上的）
    if (v8On(run, 'blind')) v8BlindRoll(run, content);           // v8 盲選（dev/v8/SPEC.md §3）：每位客人之間換一包（架子補完、換完之後才挑＝不重複架上）；沒買的收回
    wantRoll(run, content);                                        // v15：下一位的兩樣（攤位、升級都還沒走之前就抽好＝重新整理不會變）
    v16Roll(run, content);
  }
  // ?debug=1 的 __lab：直接跳到第 n 位（序章算完成、特價箱算挑過；聲望、等級不動；不記中繼點＝不是走到的）
  function jumpTo(run, content, pos) {
    pos = Math.max(1, pos | 0);
    run.duel = null; run.duelEnemy = null; run.pending = null; run.over = null; delete run.retryDeck; delete run.again;
    if (run.prologue === 'pending') run.prologue = 'done';
    if (run.shop) run.shop.bargainPicked = true;
    run.pos = pos; run.round = roundOf(pos); run.idx = (pos - 1) % PER_ROUND;
    run.order = roundOrder(content, run.seedKey, run.runNo, run.round, null);
    run.retryLeft = trialCfg(content, run.tier).retry;
    if (!Number.isInteger(run.hp) || run.hp < 1) run.hp = run.maxHp;
    if (run.unlock) run.bossCard = bossCardFor(run, content);
    if (condOn(run)) condRound(run, content);
    restock(run, content);
    if (run.shop && run.shop.lot) for (let i = 0; i < run.idx; i++) shelve(run, content);   // 一檔貨：沒買東西時＝正常走到這一位的架子
    if (lineupOn(run) || wearOn(run) || deckOn(run)) luNewRound(run, content, { noRest: true });   // 第 I 波 I-2：上場制那幾輪＝lineupDue（來客畫面開面板）；跳的不算坐板凳
    if (v8On(run, 'ask')) v8AskRoll(run, content);               // v8 委託：跳到的那一位（剛好是這一輪的空檔才出）
    if (v8On(run, 'blind')) v8BlindRoll(run, content);           // v8 盲選：跳到的那一位前面的空檔
    delete run.want15; if (run.crate15 !== run.round) delete run.crate15; wantRoll(run, content);   // v15：跳到的那一位重新抽
    v16Roll(run, content, true);
    return run;
  }
  // ============================================================================================================================
  // v15 打贏他，你要哪一樣（content C.v15.want；規格 dev/v15/SPEC.md §2.2）
  //   店主 2026-12-24：「讓對手與對手之間有一些互動獎勵 讓玩家會期待開啟下一場比賽」。
  //   整包輪流、新開的一趟才有（newRun 寫 run.v15＝{ want 數字快照, first? 1＝第一趟 }）；沒有 run.v15＝舊的一趟、?v15=0、?v9=0＝下面每一支都不動、run 一個鍵都不多。
  //   run.want15＝{ pos 第幾位, l:{k, a? 他的主打, id? 他手上那張}|null, r:{k, c? 'clean'|'chain', all? 1＝全部洗好（第 allFrom 輪起的洗片）}|null, pick:null|0 左|1 右, one? 1＝只有一樣, f? 1＝開打過了（說情重打照留、不能改）,
  //     u:[這一輪左邊給過的], q:[上一次的左, 上一次的右] }。走到那一位就寫好（newRun 結尾、advance、jumpTo、draftDone），之後不重算（重新整理不會洗牌）。
  //     ＊存在 run.want15，不是 run.want：run.want 早就是「想要清單」（畫面每次讀檔重新同步成陣列）。畫面讀 E.wantOf(run, content)，不要直接讀欄位。
  //   run.crate15＝第幾輪的木箱多一張；run.cond.tk＝1 手上留著一張免費洗片、2＝留著一次全部洗好；run.pending.want15／out.want＝{k, ok, a?, id?, n?, c?, all?} 這一場講好的那一樣到手沒有。
  //   抽法全部是雜湊（seedKey#want#runNo#輪），不碰 run.rng：客人、對決、進貨、配件跟沒有這一套的一趟一模一樣。
  // ============================================================================================================================
  const W15_L = ['more', 'fresh', 'same', 'his', 'tag'], W15_R = ['wash', 'cash', 'crate', 'gear'], W15_C = ['clean', 'chain'];
  const W15_FIRST = [null, { r: 'wash', one: 1 }, { l: 'more', r: 'wash' }, { l: 'his', r: 'crate' }, { l: 'fresh', r: 'wash' }];   // 第一趟第 1 輪寫死：一次只多一件新東西（條件不合＝換下一個能用的）
  const W15_DEEP = 21, W15_NOISY = 3;                             // 第 21 位起「他手上這張」從最強三張挑；背包有三張有雜音＝右邊一定出洗片
  const wantNumOk = W => isPlain(W) && ['cash', 'cashUp', 'cashMax', 'poor', 'tagFrom', 'gearFrom', 'chain', 'allFrom'].every(k => Number.isInteger(W[k]) && W[k] >= 1);
  const wantOn = run => v15On(run) && isPlain(run.v15.want);        // 數字那一塊還在（讀檔整理之前也不會當掉）
  const wantDare = run => isPlain(run.dare) && run.dare.round === roundOf(run.pos);
  const wantH = (run, s) => hash01(run.seedKey + '#want#' + run.runNo + '#' + roundOf(run.pos) + '#' + s);
  const wantSort = (run, L, s) => L.map(k => ({ k, h: wantH(run, s + k) })).sort((a, b) => a.h - b.h || (a.k < b.k ? -1 : 1)).map(x => x.k);
  // 達人那一格拿得到的配件還有沒有（沒有＝不出「配件也給你」）
  function wantGear(run, content) { return uniq([].concat((((content.rewards || {}).relicPool) || Object.keys(content.relics || {})), g2List(content, 'reward'), add18(run))).some(id => relicFree(run, content, id)); }
  // 他手上這張：他這一場的牌單（guestDef＝開打時同一支、同一顆種子）裡，背包沒有、這一趟沒賣掉過、收了背包會變強的。星數照收下去真的會拿到的版本（lootKept：他打出來那個版本）。
  //   會變強的照星數排：第 20 位以前拿中間那張、第 21 位起從最強三張裡挑。一張都沒有＝null（換別的）。一位客人只算一次
  function wantHis(run, content) {
    const who = (run.order || [])[run.idx]; if (!who || !(content.enemies || {})[who] || !Array.isArray(run.bag)) return null;
    const D = guestDef(run, content, who, run.pos).deck, sold = condOut(run), ids = uniq(D.map(c => c && c.id)).filter(id => { const c = cardOf(content, id); return c && !c.tier && !run.bag.includes(id) && !sold.includes(id) && !tagAce(run, content, id); });
    if (!ids.length) return null;
    const kept = lootKept(run, content, { e: { deckPub: D } }, ids), R = Object.assign({}, run, { shop: null, pending: { kept } }), base = bagScore(content, run.bag, R);
    const L = ids.filter(id => bagScore(content, run.bag.concat([id]), R) - base > 0.005).map(id => ({ id, c: kept[id] || cardOf(content, id) }))
      .sort((a, b) => peak(b.c) - peak(a.c) || power(b.c) - power(a.c) || (a.id < b.id ? -1 : 1));
    if (!L.length) return null;
    return (run.pos >= W15_DEEP ? L[Math.floor(wantH(run, 'his#' + run.pos) * Math.min(3, L.length))] : L[(L.length - 1) >> 1]).id;
  }
  // 左邊某一樣現在出不出得了：回那一格｜null
  function wantL(run, content, k) {
    if (!wcCfg(content).loot.on) return null;
    switch (k) {
      case 'more': return talHas(run, 'peek') ? null : { k };        // 「多看一張」天賦本來就四張（五張放不下）
      case 'fresh': return condOn(run) ? { k } : null;
      case 'same': { const a = run.pos >= (run.mainFrom || 1) ? mainAt(run, content, run.pos) : null; return ATTRS.includes(a) ? { k, a } : null; }
      case 'his': { const id = wantHis(run, content); return id ? { k, id } : null; }
      case 'tag': return run.pos >= run.v15.want.tagFrom && v8On(run, 'tag') && v8On(run, 'loot') ? { k } : null;
    }
    return null;
  }
  //   照順序找第一個出得了的：先這一輪沒給過、跟上一位不同 → 只要跟上一位不同 → 都不管
  function wantLeft(run, content, L, used, last) {
    const no = {};                                                 // 問過、出不了的（「他手上這張」要算一次牌單，不重算）
    for (const ok of [k => !used.includes(k) && k !== last, k => k !== last, () => true]) for (const k of L) if (!no[k] && ok(k)) { const x = wantL(run, content, k); if (x) return x; no[k] = 1; }
    return null;
  }
  // 右邊：照條件篩；跟上一位不同（只剩一種除外）；三張以上要洗＝一定出洗片（上一位剛出過＝這位先換別的）；都不合＝多給錢。第 gearFrom 輪起的達人固定是有條件的配件
  //   第 allFrom 輪起「免費洗一張」升成「全部洗好」（all:1；洗不動的也洗，到手＝run.cond.tk 2），多給錢也不看身上有多少、一輪比一輪多（wantCash）：後面身上有的是錢，免費一張 $300 沒有人要
  const wantAll = run => roundOf(run.pos) >= run.v15.want.allFrom;
  const wantCash = run => { const W = run.v15.want, c = W.cash | 0; return Math.min(Math.max(c, W.cashMax | 0), c + (W.cashUp | 0) * (roundOf(run.pos) - 1)); };   // 只看第幾輪：來客那一頁寫的、打贏給的是同一個數字
  const wantWash = run => (wantAll(run) ? { k: 'wash', all: 1 } : { k: 'wash' });
  function wantRight(run, content, last, fix) {
    const W = run.v15.want, r = roundOf(run.pos), L = [];
    if (!fix && classAt(run.pos) === 'elite' && r >= W.gearFrom && wantGear(run, content)) return { k: 'gear', c: W15_C[(r - W.gearFrom) % 2] };
    if (condOn(run) && !(run.cond.tk > 0)) L.push('wash');           // 手上已經留著一張＝不出
    if (wantAll(run) || (run.money | 0) < W.poor) L.push('cash');
    if (wcCfg(content).chest.on && run.crate15 !== r && !wantDare(run)) L.push('crate');
    const mk = k => (k === 'wash' ? wantWash(run) : { k });
    if (fix && L.includes(fix)) return mk(fix);
    if (last !== 'wash' && L.includes('wash') && run.bag.filter(id => { const q = condOf(run, id); return q.star > 0 && (wantAll(run) || !q.spent); }).length >= W15_NOISY) return mk('wash');   // 洗不動的：洗得到它（全部洗好）才算
    const N = L.filter(k => k !== last), P = wantSort(run, N.length ? N : L, 'r#' + run.pos + '#');
    return mk(P[0] || 'cash');
  }
  // 走到一位就抽好（已經有這一位的＝不動）。傳說藏家：兩邊都沒有（木箱就是獎勵）
  function wantRoll(run, content) {
    if (!wantOn(run) || run.v15.off || run.over || (isPlain(run.pending) && run.pending.type === 'draft')) return null;   // v15.off＝只有 sim --want off 用
    const O = isPlain(run.want15) ? run.want15 : null; if (O && O.pos === run.pos) return O;
    const pos = run.pos, same = !!O && O.pos < pos && roundOf(O.pos) === roundOf(pos), used = same && Array.isArray(O.u) ? O.u.slice() : [], q = O && O.pos < pos && Array.isArray(O.q) ? O.q : [null, null];
    const w = { pos, l: null, r: null, pick: null };
    if (classAt(pos) !== 'boss') {
      const F = run.v15.first === 1 && pos < W15_FIRST.length ? W15_FIRST[pos] : null;
      const only = F && F.one && condOn(run) && !(run.cond.tk > 0);
      if (only) { w.r = F.r === 'wash' ? wantWash(run) : { k: F.r }; w.one = 1; }
      else {
        const L = wantSort(run, W15_L, 'l#');
        w.l = wantLeft(run, content, F && F.l ? [F.l].concat(L.filter(k => k !== F.l)) : L, used, q[0]); w.r = wantRight(run, content, q[1], F && F.r);
        if (!w.l) w.one = 1;                                        // 左邊一樣都出不了（關掉打贏那三張的設定才會）：只剩右邊
      }
    }
    w.u = w.l ? used.concat([w.l.k]) : used; w.q = [w.l ? w.l.k : q[0] || null, w.r ? w.r.k : q[1] || null];
    run.want15 = w; return w;
  }
  // 抽好之後才不成立的那兩種，當場換掉（choose 之後、換王牌之後、開打之前叫）：他手上那張被你先拿到了＝換多翻一張（或下一個能用的）；市集接了踢館帖＝木箱本來就四張，換別的。
  //   領獎、升級的時候不看（那張就是這樣到手的）
  function wantCheck(run, content) {
    const w = run.want15; if (!wantOn(run) || !isPlain(w) || w.pos !== run.pos || run.duel || run.over || !Array.isArray(run.bag)) return;
    if (isPlain(run.pending) && ['reward', 'level'].includes(run.pending.type)) return;
    if (w.l && w.l.k === 'his' && run.bag.includes(w.l.id)) {
      const L = ['more'].concat(wantSort(run, W15_L, 'l#').filter(k => k !== 'more' && k !== 'his'));
      w.l = L.map(k => wantL(run, content, k)).find(Boolean) || null;   // 講好了哪一邊照舊（pick 不動）
      if (w.l) { w.u = (w.u || []).concat([w.l.k]); w.q = [w.l.k, (w.q || [])[1] || null]; } else { w.one = 1; if (w.pick === 0) w.pick = null; }
    }
    if (w.r && w.r.k === 'crate' && wantDare(run)) { w.r = wantRight(run, content, 'crate'); w.q = [(w.q || [])[0] || null, w.r.k]; }
  }
  // 開打那一刻：還沒挑的（點唱盤台、自動玩、舊路）＝左邊那一樣，沒有左邊＝右邊；之後說情重打也不能改
  function wantSeal(run, content) {
    if (!wantOn(run) || run.prologue === 'pending') return;
    wantCheck(run, content); const w = wantRoll(run, content); if (!w) return;
    if (w.pick == null || !(w.pick === 0 ? w.l : w.r)) w.pick = w.l ? 0 : w.r ? 1 : null;
    w.f = 1;
  }
  // 給畫面：這一位的兩樣（只讀）→ {pos, one, boss, l:{k, a?, id?}|null, r:{k, c?, n?, all?}|null, pick, kept? 開打過了＝講好的還在, n? 藏家木箱幾張}｜null（沒有這一套、序章還沒打、一趟結束）
  //   r.n＝多給多少錢（cash）、要連剋幾次（gear chain）
  function wantNow(run, content) {
    if (!wantOn(run) || run.over || run.prologue === 'pending' || !isPlain(run.want15) || run.want15.pos !== run.pos) return null;
    const w = run.want15, boss = classAt(run.pos) === 'boss', N = run.v15.want, cp = x => (x ? Object.assign({}, x) : null);
    const o = { pos: w.pos, one: w.one === 1, boss, l: cp(w.l), r: cp(w.r), pick: w.pick == null ? null : w.pick };
    if (o.r && o.r.k === 'cash') o.r.n = wantCash(run); if (o.r && o.r.k === 'gear' && o.r.c === 'chain') o.r.n = N.chain;
    if (w.f === 1) o.kept = true;
    if (boss) { const X = wcCfg(content).chest; o.n = wantDare(run) ? X.dareN : X.n + (run.crate15 === run.round ? 1 : 0); }
    return o;
  }
  // 有條件的那一種（配件也給你）打到哪裡了 → {c, ok 做到了, bad 做不到了, n 目前, need, best? 最長連剋}｜null（這一場講好的不是它）
  //   clean＝整場沒被剋（n＝被剋幾次；打贏才算做到）；chain＝連續剋中 need 次（剋不動、比星、平手都會斷；n＝現在連幾次，做到了就停在 need）
  function wantGot(duel, run) {
    const w = wantOn(run) && isPlain(run.want15) && run.want15.pos === run.pos && run.prologue !== 'pending' ? run.want15 : null;
    if (!w || w.pick !== 1 || upLive(run, run.pos) || !w.r || w.r.k !== 'gear' || !duel || duel.spar || !Array.isArray(duel.log)) return null;   // 切磋那場不算；v16 挑戰開著＝打贏就拿、沒有條件，也就沒有進度
    const over = duel.over || null, won = !!over && over.win === true, c = w.r.c;
    if (c === 'chain') {
      const need = run.v15.want.chain; let n = 0, best = 0;
      for (const l of duel.log) { n = l && l.kind === 'counter' && l.toE > 0 ? n + 1 : 0; if (n > best) best = n; }
      const ok = best >= need && (!over || won); return { c, ok, bad: !!over && !ok, n: best >= need ? need : n, need, best };
    }
    const n = duel.log.filter(l => l && l.kind === 'countered').length; return { c, ok: n === 0 && won, bad: n > 0 || (!!over && !won), n, need: 0 };
  }
  // ---- 結帳（finishFight；打贏才叫） ----
  //   講好的那一樣 → {k, ok, a?, id?, n?, c?, all?}｜null（這一位沒有：傳說藏家、舊的一趟）。n＝多給的錢｜被剋幾次｜最長連剋
  //   side（v16 挑戰）＝指定哪一邊（0 左｜1 右）；沒給＝挑的那一邊。挑戰開著＝配件也是打贏就拿（畫面寫「打贏兩樣都拿」）
  function wantDone(run, duel, side) {
    const w = wantOn(run) && isPlain(run.want15) && run.want15.pos === run.pos ? run.want15 : null, pk = side == null ? w && w.pick : side, x = w && (pk === 0 ? w.l : pk === 1 ? w.r : null);
    if (!x) return null;
    const out = { k: x.k, ok: true }; if (x.a) out.a = x.a; if (x.id) out.id = x.id;
    if (x.k === 'cash') out.n = wantCash(run); if (x.k === 'wash' && x.all === 1) out.all = 1;
    if (x.k === 'gear' && !upLive(run, run.pos)) { const g = wantGot(duel, run) || { ok: false, n: 0 }; out.ok = g.ok; out.c = x.c; out.n = x.c === 'chain' ? g.best | 0 : g.n | 0; }
    return out;
  }
  //   店裡給的那幾樣當場給；記帳（run.stats.want＝{那一樣: 給了幾次, miss: 差一點幾次}，上線後看真人挑什麼）
  function wantPay(run, w) {
    const S = isPlain(run.stats.want) ? run.stats.want : (run.stats.want = {}); wcAdd(S, w.ok ? w.k : 'miss', 1);
    if (!w.ok) return;
    if (w.k === 'cash') wcEarn(run, 'want', w.n);
    if (w.k === 'wash' && condOn(run)) run.cond.tk = w.all === 1 ? 2 : 1;
    if (w.k === 'crate') run.crate15 = roundOf(run.pos);
  }
  // 打贏那一列照講好的改（接在 favLoot 後面；lootRow 本身一個字都不動）：多一張、三張都是他的主打、一定有他手上那張。金邊、紅包、「多看一張」那幾次雜湊都不動，
  //   換掉的那格來源照留（好貨換好貨、他的換他的、補的換補的）；背包有的、這一列有的、這一場剛播壞的不進來。road0＝lootRow 之前 run.road 有幾張：換掉的那張玩家沒看過，從路上拿掉
  function wantLoot(run, content, row, duel, met, pos, w, road0) {
    if (!w || !w.ok || !row || !Array.isArray(row.cards) || !['more', 'same', 'his'].includes(w.k)) return row;
    const key = wcKey(run, 'loot#' + pos), J = condJust(run), h = id => hash01(key + '#d#' + id);
    const deck = uniq(((duel && duel.e && duel.e.deckIds) || []).filter(id => content.cards[id] && !content.cards[id].tier && !run.bag.includes(id) && !J.includes(id))).sort((a, b) => h(a) - h(b));   // 跟 lootRow 同一個順序＝第四張就是他下一張
    const from = id => (met.includes(id) ? 'played' : 'unplayed'), free = () => deck.filter(id => !row.cards.includes(id)), power1 = ok => { const P = wcPool(content, wcTh(content, pos, 'power', run.tier)); return ok ? P.filter(c => ok(c.id)) : P; };
    const fill = (ok, s) => wcPick(power1(ok), key + s, 1, wcSkip(run, row.cards))[0] || null;
    const put = (i, id, src) => {
      const was = row.cards[i], swap = L => (Array.isArray(L) ? L.map(x => (x === was ? id : x)) : L); row.cards[i] = id; row.src[i] = src;
      if (was != null) { row.gold = src === 'gold' ? swap(row.gold) : row.gold.filter(x => x !== was); if (row.fav) row.fav = swap(row.fav); const k = run.road.lastIndexOf(was); if (k >= road0) run.road.splice(k, 1); }
      if (!['played', 'unplayed'].includes(src)) wcRoad(run, [id]);
    };
    if (w.k === 'more') {
      const id = free()[0], f = id ? null : fill(null, '#fill15'); if (id || f) { put(row.cards.length, id || f, id ? from(id) : 'fill'); wcAdd(wcStats(run).src, 'want', 1); }
      return row;
    }
    if (w.k === 'his') {
      if (!cardOf(content, w.id) || run.bag.includes(w.id) || row.cards.includes(w.id)) return row;
      let i = -1; for (const s of ['fill', 'played', 'unplayed', 'gold', 'fav']) if (i < 0) i = row.src.lastIndexOf(s);
      put(i < 0 ? row.cards.length : i, w.id, from(w.id)); return row;
    }
    // same：照拿到的那個版本看，最高的一定只有他的主打（並列不算；真的找不到才收並列的）
    const kv = lootKept(run, content, duel, deck), V = id => kv[id] || cardOf(content, id), only = id => { const c = V(id); return ATTRS.every(b => b === w.a || star(c, b) < star(c, w.a)); }, tie = id => { const c = V(id); return star(c, w.a) === peak(c); };
    for (let i = 0; i < row.cards.length; i++) {
      if (only(row.cards[i])) continue;
      const was = row.src[i], th = wcTh(content, pos, 'gold', run.tier); let id = null, src = was;
      if (was === 'gold') id = wcPick(wcPool(content, th).filter(c => only(c.id)), key + '#g15', 1, wcSkip(run, row.cards), null, ctxOwned())[0] || null;
      else if (was === 'fav') { id = favPick(run, content, wcPool(content, 0).filter(c => only(c.id)), wcTh(content, pos, 'power', run.tier), key + '#fav15', wcSkip(run, row.cards)); if (!id) continue; }   // 天賦那張：本命箱裡沒有這一種＝照原本那張
      if (!id) { id = free().find(only) || null; if (id) src = from(id); }
      if (!id) { id = fill(only, '#fill15#' + i); if (id) src = 'fill'; }
      if (!id && !tie(row.cards[i])) { id = free().find(tie) || null; if (id) src = from(id); }
      if (id) put(i, id, src);
    }
    return row;
  }
  // 有一張帶籤：照現有那一次先擲（v8RowTag），沒擲到才補一張（種類照同一組權重）
  function wantTag(run, ids, pos) {
    if (!ids.length || !v8On(run, 'tag')) return null;
    const key = v8Key(run, 'want#' + pos), k = v8TagRoll(run.v8, key, 1, pos) || TAG_KINDS[0]; v8Stats(run).rowTag++;
    return { [ids[Math.floor(hash01(key + '#i') * ids.length) % ids.length]]: k };
  }
  // 藏家的木箱多一張（接在 chestRow 後面；原本那三張、保底那幾次都不動）：好貨的機會跟箱子裡每一格一樣，其他＝他還沒進箱子的那幾張（沒出過的先）→ 補的
  function wantChest(run, content, row, duel, met, pos) {
    if (!wantOn(run) || run.crate15 !== run.round || !row || !Array.isArray(row.cards) || row.cards.length >= wcCfg(content).chest.dareN) return row;
    const X = wcCfg(content).chest, key = wcKey(run, 'chest#' + pos) + '#want15', h = id => hash01(wcKey(run, 'chest#' + pos) + '#d#' + id), J = condJust(run); let id = null, src = 'gold';
    if (hash01(key) < X.apex + X.gold) id = wcPick(wcPool(content, wcTh(content, pos, 'gold', run.tier)), key + '#g', 1, wcSkip(run, row.cards), null, ctxOwned())[0] || null;
    if (!id) {
      id = uniq(((duel && duel.e && duel.e.deckIds) || []).filter(x => content.cards[x] && !content.cards[x].tier && !run.bag.includes(x) && !J.includes(x) && !row.cards.includes(x)))
        .sort((a, b) => (met.includes(a) ? 1 : 0) - (met.includes(b) ? 1 : 0) || h(a) - h(b))[0] || null; src = id && met.includes(id) ? 'played' : 'unplayed';
    }
    if (!id) { id = wcPick(wcPool(content, wcTh(content, pos, 'power', run.tier)), key + '#fill', 1, wcSkip(run, row.cards))[0] || null; src = 'fill'; }
    if (!id) return row;
    row.cards.push(id); row.src.push(src); if (src === 'gold') row.gold.push(id);
    if (src === 'gold' || src === 'fill') wcRoad(run, [id]);
    return row;
  }
  // 打贏拿的那三張這次都是全新的（講好「三張都全新」）：condWhere／condOffer 認這一條
  const wantFresh = run => { const p = run && run.pending; return wantOn(run) && !!p && p.type === 'reward' && p.kind === 'loot' && [p.want15, p.want16].some(w => isPlain(w) && w.k === 'fresh' && w.ok === true); };
  // 讀檔整理（fixLineup 叫）：run.v15 不成形＝拿掉（照舊的一趟）；沒有 run.v15＝這幾欄都不該有；這一位的兩樣壞掉＝照同一顆種子重抽（打到一半的補上預設那一樣）
  function wantOkL(run, content, x) { return x === null || (isPlain(x) && W15_L.includes(x.k) && (x.k === 'same' ? ATTRS.includes(x.a) : x.k === 'his' ? !!cardOf(content, x.id) : true)); }
  function wantOkR(x) { return x === null || (isPlain(x) && W15_R.includes(x.k) && (x.k !== 'gear' || W15_C.includes(x.c)) && (!('all' in x) || (x.k === 'wash' && x.all === 1))); }
  function fixWant(run, content) {
    if ('v15' in run) {
      const V = run.v15, c0 = v15Cfg(content), now = c0 && wantNumOk(c0.want) ? c0 : null; let ok = isPlain(V) && deckOn(run);
      if (ok && !wantNumOk(V.want)) { const old = isPlain(V.want) ? V.want : {}, D = now ? now.want : null, W = {}; if (D) for (const k of Object.keys(D)) W[k] = Number.isInteger(old[k]) && old[k] >= 1 ? old[k] : D[k]; V.want = W; ok = wantNumOk(W); }   // 少一個數字、壞掉的：拿現在的補，其他照開局那份
      if (!ok) delete run.v15; else if ('first' in V && V.first !== 1) delete V.first;
    }
    const P = run.pending;
    if (!wantOn(run)) { for (const k of ['want15', 'crate15']) delete run[k]; if (isPlain(run.cond)) delete run.cond.tk; if (isPlain(P)) { delete P.want15; delete P.want16; } return; }
    if ('crate15' in run && !(Number.isInteger(run.crate15) && run.crate15 >= 1 && run.crate15 <= run.round)) delete run.crate15;
    if (isPlain(run.cond) && 'tk' in run.cond && ![0, 1, 2].includes(run.cond.tk)) delete run.cond.tk;
    if (isPlain(P)) for (const key of ['want15', 'want16']) if (key in P) { const x = P[key]; if (!(P.type === 'reward' && isPlain(x) && (W15_L.includes(x.k) || W15_R.includes(x.k)) && typeof x.ok === 'boolean' && (x.k !== 'same' || ATTRS.includes(x.a)) && (x.k !== 'his' || !!cardOf(content, x.id)) && (x.k !== 'gear' || W15_C.includes(x.c) || (!('c' in x) && 'up16' in P)) && (!('all' in x) || (x.k === 'wash' && x.all === 1)))) delete P[key]; }
    if (isPlain(run.stats) && 'want' in run.stats && !isPlain(run.stats.want)) delete run.stats.want;
    if (run.over || (isPlain(P) && P.type === 'draft')) return;
    const w = run.want15, boss = classAt(run.pos) === 'boss', strs = (a, L) => Array.isArray(a) && a.every(k => k == null || L.includes(k));
    const good = isPlain(w) && w.pos === run.pos && wantOkL(run, content, w.l) && wantOkR(w.r) && (boss ? !w.l && !w.r : !!(w.l || w.r)) && [null, 0, 1].includes(w.pick) && (w.pick == null || !!(w.pick === 0 ? w.l : w.r)) &&
      strs(w.u, W15_L) && Array.isArray(w.q) && w.q.length === 2 && strs([w.q[0]], W15_L) && strs([w.q[1]], W15_R) && (!('one' in w) || w.one === 1) && (!('f' in w) || w.f === 1);
    if (!good) {
      const keep = isPlain(w) && w.pos === run.pos ? w : null; delete run.want15; const n = wantRoll(run, content); if (!n) return;
      if (keep && [0, 1].includes(keep.pick) && (keep.pick === 0 ? n.l : n.r)) n.pick = keep.pick;
      if ((run.duel && run.prologue !== 'pending') || (isPlain(P) && !P.prologue && P.pos === run.pos && ['reward', 'level', 'retry'].includes(P.type)) || (keep && keep.f === 1)) { if (n.pick == null) n.pick = n.l ? 0 : n.r ? 1 : null; n.f = 1; }
    } else if (run.duel && run.prologue !== 'pending' && !boss && w.pick == null) { w.pick = w.l ? 0 : 1; w.f = 1; }   // 正在打、卻沒有講好哪一樣：補上預設那一樣
    else wantCheck(run, content);
  }

  // ============================================================================================================================
  // v16（content C.v16；規格 dev/v16/SPEC.md；店主 2026-12-26）
  //   run.v16＝開局快照 { up?, ev?, wall?, ap?, first? 1＝第一趟 }：開著哪幾塊就有哪幾塊；有 run.v15 的一趟才有。沒有＝舊的一趟、?v16=0、?v15=0、?v9=0＝下面每一支都不動、run 一個鍵都不多。
  //     o.v16（newRun）／網址 ?v16=／sim --v16：沒給＝照 content、false／0＝全關、'up,ev'＝只開那幾塊
  //   亂數全部是雜湊（seedKey#v16#標籤#runNo#位），不碰 run.rng
  // ============================================================================================================================
  const V16_PARTS = ['up', 'ev', 'wall', 'ap'];
  const v16On = run => wantOn(run) && isPlain(run.v16);
  const v16Has = (run, k) => v16On(run) && isPlain(run.v16[k]);
  const v16H = (run, s) => hash01(run.seedKey + '#v16#' + s + '#' + run.runNo + '#' + run.pos);
  const posInt = n => Number.isInteger(n) && n >= 1;
  const V16_OK = {
    up: X => ['from', 'fromNew', 'hpMin', 'atk', 'def', 'deep', 'deepN', 'cash'].every(k => posInt(X[k])) && typeof X.hp === 'number' && X.hp > 0 && X.hp <= 1,
    wall: X => posInt(X.n) && X.n <= 10 && posInt(X.price) && Number.isInteger(X.step) && X.step >= 0,
    ev: X => posInt(X.from) && posInt(X.fromNew) && Number.isInteger(X.gap) && X.gap >= 0 && X.gap <= 7 && typeof X.two === 'number' && Array.isArray(X.first) && X.first.every(k => EV_K.includes(k)) && isPlain(X.cash) && ['base', 'step', 'max'].every(k => posInt(X.cash[k])) &&
      isPlain(X.sell) && X.sell.off > 0 && X.sell.off <= 1 && X.sell.cut > 0 && X.sell.off - X.sell.cut * X.sell.max >= 0.5 && Number.isInteger(X.sell.max) && X.sell.max >= 0 && posInt(X.call) && posInt(X.tries) && posInt(X.odd) && posInt(X.slip) && Array.isArray(X.cat) && X.cat.length >= 1 && X.cat.every(posInt) && X.quiz > 0 && X.quiz <= 1 && posInt(X.full),
    ap: X => Array.isArray(X.price) && X.price.length >= 1 && X.price.length <= 3 && X.price.every(n => Number.isInteger(n) && n >= 0)
  };
  const v16PartOk = (k, X) => isPlain(X) && (!V16_OK[k] || V16_OK[k](X));
  function v16Cfg(content) { const c = content && content.v16; return isPlain(c) && c.on === true && V16_PARTS.some(k => v16PartOk(k, c[k])) ? c : null; }
  function v16Snap(c, o) {
    const want = Array.isArray(o) ? o : typeof o === 'string' && o && o !== '1' ? o.split(',').map(x => x.trim()) : null, out = {};
    for (const k of V16_PARTS) if (v16PartOk(k, c[k]) && (!want || want.includes(k))) out[k] = clone(c[k]);
    return out;
  }
  // 走到一位：挑戰、店裡的小事、牆上的名盤都抽好（wantRoll 後面叫；fresh＝跳位，重抽）
  function v16Roll(run, content, fresh, chk) {   // chk＝讀檔整理到一半（fix16）：v17 那幾份還沒看過形狀，先不擲（fix17 最後自己擲）
    if (!v16On(run) || run.over || (isPlain(run.pending) && run.pending.type === 'draft')) return;
    if (fresh) { delete run.up16; delete run.bossIn16; delete run.ev16; }
    upRoll(run, content); wallRoll(run, content); evRoll(run, content);
    if (!chk) v17Roll(run, content, fresh);                        // v17 留下來的人、櫃子、貓、補給（要在小事之後：不擠在同一塊地）
  }
  // ---- 牆上的頂點名盤（SPEC §4）：PICKS 那一排十張，三種籤一次貼滿 ----
  //   run.wall16＝{ r 第幾輪掛的, L [十張 id], sold [這一輪賣掉的], n 這一趟買了幾張, got {id: 花了多少} }。
  //   一趟都掛同一排（存錢才有目標）；賣掉的那一格掛「已售出」，下一輪老闆再掛一張（雜湊挑；播壞的、賣回去的也可能又掛回來）。買回背包的那一份不是王牌（wallCard 拿掉 tier）
  const WALL_BIN = 'picks';
  const wallOn = run => v16Has(run, 'wall') && v8On(run, 'tag') && isPlain(run.wall16) && Array.isArray(run.wall16.L);
  //   v18「店長私藏釋出」：run.v18.wall.k 格換成一般唱片，每張三個標籤（run.wall16.t＝{id: 'a+b+c'}；只有好處）。買哪一種，兩種都漲。賣掉、播壞＝那三個標籤就沒了（wallGone）
  const wallReg = (run, id) => tagGood(((run.wall16 || {}).t || {})[id]);
  const wallPrice = (run, id) => { const X = id != null && wallReg(run, id) && v18Has(run, 'wall') ? run.v18.wall : run.v16.wall; return X.price + X.step * (run.wall16.n | 0); };
  function wallGone(run, ids) { const W = run.wall16; if (isPlain(W) && isPlain(W.t) && isPlain(W.got)) for (const id of ids) if (id in W.got && tagGood(W.t[id])) { delete W.got[id]; delete W.t[id]; } }
  // 一般唱片能掛哪些：最高 4 星以上，不是頂點、不在背包、不在這一輪店裡別的地方
  function wallRegs(run, content) {
    const SH = run.shop || {}, no = new Set([].concat(run.bag, bargainIds(content), Object.values(content.aces || {}), giftsOf(content, run.ace), run.bossCard, run.aceId, condOut(run), ...Object.values((SH.lot && SH.lot.bins) || {}), ...Object.values(SH.bins || {}), run.wall16.L).filter(Boolean));
    return Object.keys(content.cards).filter(id => { const c = content.cards[id]; return !c.tier && !no.has(id) && peak(c) >= 4 && !isAce(c); }).sort();
  }
  const wallHangs = (run, id) => run.wall16.L.includes(id) && !run.wall16.sold.includes(id) && !run.bag.includes(id);
  // 牆上能掛哪些：頂點裡扣掉當王牌的那幾張（出貨名單、各派預設、舊存檔還帶著的 keep）
  function wallPool(content) {
    const S = assistCfg(content), no = apexCards(content).concat(S && Array.isArray(S.keep) ? S.keep : [], ...TIERS.map(t => (S && S.list && Array.isArray(S.list[t]) ? S.list[t] : [])));
    return Object.keys(content.cards).filter(id => TIERS.includes(content.cards[id].tier) && !no.includes(id)).sort();
  }
  const WALL_CARD = typeof WeakMap === 'function' ? new WeakMap() : null;
  function wallCard(content, id) {
    const c = cardOf(content, id); if (!c) return c;
    let x = WALL_CARD && WALL_CARD.get(c); if (!x) { x = Object.assign({}, c, { wall: 1 }); delete x.tier; if (WALL_CARD) WALL_CARD.set(c, x); }
    return x;
  }
  function wallRoll(run, content) {
    if (!v16Has(run, 'wall') || !v8On(run, 'tag') || !run.shop) return;
    const W = isPlain(run.wall16) ? run.wall16 : (run.wall16 = { r: 0, L: [], sold: [], n: 0, got: {} }), N = run.v16.wall.n;
    const K = v18Has(run, 'wall') ? Math.min(N, run.v18.wall.k) : 0, reg = i => K > 0 && Math.floor((i + 1) * K / N) > Math.floor(i * K / N); if (K && !isPlain(W.t)) W.t = {};
    if (W.r !== run.round || W.L.length !== N || (K && !W.L.some(id => wallReg(run, id)))) {
      const P = wallPool(content); if (P.length < N) { delete run.v16.wall; delete run.wall16; return; }      // 頂點全拿去當王牌（?apex=1 試做）＝沒有東西可以掛：這一趟照舊
      const h = id => hash01(run.seedKey + '#v16#wall#' + run.runNo + '#' + id), L = W.L.slice(0, N).map((id, i) => (W.sold.includes(id) || run.bag.includes(id) || !(reg(i) ? wallReg(run, id) : P.includes(id)) ? null : id));
      while (L.length < N) L.push(null);
      const was = W.L.slice(), at = id => topAttr(cardOf(content, id));
      let R = null;
      for (let i = 0; i < N; i++) if (!L[i] && reg(i)) {            // 一般唱片：屬性輪著來、三個標籤的配法不重複
        R = R || wallRegs(run, content); const mine = L.filter(id => id && wallReg(run, id)), cnt = a => mine.filter(id => at(id) === a).length, free = R.filter(id => !L.includes(id) && !was.includes(id)); if (!free.length) continue;
        const A = ATTRS.filter(a => free.some(id => at(id) === a)).sort((a, b) => cnt(a) - cnt(b) || h('r' + a + '#' + run.round + '#' + i) - h('r' + b + '#' + run.round + '#' + i)), id = free.filter(x => at(x) === A[0]).sort((a, b) => h(a + '#' + run.round) - h(b + '#' + run.round) || (a < b ? -1 : 1))[0];
        const used = Object.keys(W.t).filter(x => mine.includes(x) || run.bag.includes(x)).map(x => W.t[x]), S = run.v18.wall.sets.slice().sort((a, b) => used.includes(a) - used.includes(b) || h('s' + a + '#' + run.round) - h('s' + b + '#' + run.round));
        L[i] = id; W.t[id] = S[0];
      }
      for (let i = 0; i < N; i++) if (!L[i] && !reg(i)) {           // 三種都要有：先補牆上最少的那一種（一樣多照雜湊）
        const cnt = a => L.filter(id => id && !(K && wallReg(run, id)) && at(id) === a).length, free = P.filter(id => !L.includes(id) && !run.bag.includes(id) && !was.includes(id) && id !== run.bossCard && id !== run.aceId); if (!free.length) continue;
        const A = ATTRS.filter(a => free.some(id => at(id) === a)).sort((a, b) => cnt(a) - cnt(b) || h(a + '#' + run.round + '#' + i) - h(b + '#' + run.round + '#' + i));
        L[i] = free.filter(id => at(id) === A[0]).sort((a, b) => h(a) - h(b) || (a < b ? -1 : 1))[0];
      }
      W.L = L.filter(Boolean); W.sold = []; W.r = run.round;
      if (K) for (const id of Object.keys(W.t)) if (!W.L.includes(id) && !(id in W.got)) delete W.t[id];
    }
    wallShelf(run);
  }
  // 「店長推薦」那一格在賣的＝牆上還掛著的（shelve、restock、wallRoll 叫；沒有這一套＝不動）
  function wallShelf(run) { if (wallOn(run) && run.shop && isPlain(run.shop.bins)) run.shop.bins[WALL_BIN] = run.wall16.L.filter(id => wallHangs(run, id)); }
  // 給畫面（只讀）→ { list:[{id, sold}], price 現在一張多少, step 每買一張下一張貴多少, n 買過幾張, got [背包裡的] }｜null
  function wallOf(run) {
    if (!wallOn(run)) return null;
    const x18 = v18Has(run, 'wall');
    return { list: run.wall16.L.map(id => Object.assign({ id, sold: !wallHangs(run, id) }, x18 ? { tag: wallTag(run, id), price: wallPrice(run, id), reg: wallReg(run, id) } : {})), price: wallPrice(run), step: run.v16.wall.step, n: run.wall16.n | 0, got: Object.keys(run.wall16.got).filter(id => run.bag.includes(id)) };
  }
  // 這一趟牆上掛的、或買過的（播壞了也算）：畫面畫它的時候不當王牌
  const wallIs = (run, id) => wallOn(run) && (run.wall16.L.includes(id) || id in run.wall16.got);
  // 還沒開局（標題畫面）：牆上先掛十張給你看，跟 wallOf 同一個形狀 → {…}｜null（這一套關著）
  function wallSample(content, key, off) {   // off＝不要 v18（?v18=0）
    const N = v16Cfg(content); if (!N || !N.wall || !v16PartOk('wall', N.wall)) return null;
    const X = off ? null : v18Cfg(content);
    const r = { v15: { want: {} }, v16: Object.assign({ wall: N.wall }, X && N.ev ? { ev: N.ev } : {}), v17: {}, v18: X ? { wall: X.wall } : null, v8: { rules: { tag: true } }, ace: 'hall', seedKey: String(key || 'title'), runNo: 0, round: 1, bag: [], shop: { bins: {} } };
    wallRoll(r, content); return r.wall16 ? wallOf(r) : null;
  }
  // ---- 鑑定攤（SPEC §3；市集裡頂替算命攤那一格，kind 照舊叫 'fortune'）：拿一張唱片給他看內圈刻字 → 他說出兩樣、你挑一樣貼上 ----
  //   cur.ap＝{ n 看完幾張, price [第幾張多少錢], id 正在看的那張｜null, opts [兩種籤]｜null, was 它原本的籤｜null }。王牌、牆上買的（已經貼滿）不收
  const apOn = run => v16Has(run, 'ap') && v8On(run, 'tag');
  const apCan = (run, content, id) => run.bag.includes(id) && !!cardOf(content, id) && !tagAce(run, content, id) && !wallGot(run, id);
  const apList = (run, content) => (run.bag || []).filter(id => apCan(run, content, id));
  const stripList = (run, content) => (v18Has(run, 'strip') && isPlain(run.tag) ? run.bag.filter(id => run.tag[id] && !wallGot(run, id) && !!cardOf(content, id)) : []);   // v18 可以移除標籤的
  const apGoods = run => ({ n: 0, price: run.v16.ap.price.map((x, i) => (i === 1 && run.fortuneFree > 0 ? 0 : x)), id: null, opts: null, was: null });   // 樂歷 Lv6：第 2 張免費
  function apOpts(run, cur, id) {
    const was = tagOf(run, id), h = k => hash01(cur.key + '#ap#' + cur.ap.n + '#' + id + '#' + k);
    return tagPool(run).filter(k => k !== was).sort((a, b) => h(a) - h(b) || (a < b ? -1 : 1)).slice(0, 2);
  }
  // 試算：主力裡還沒有籤的那一張；兩樣挑一樣照 AP_LIKE 的順序
  const AP_LIKE = ['first', 'mint', 'sign'];
  const apTarget = (run, content) => { const m = mkMains(run, content); return v8TagTarget(run, content, apList(run, content).filter(id => !tagOf(run, id) && m.includes(id))); };
  // ---- 店裡的「！」（SPEC §2）：兩位客人之間的一兩件小事，做不做都行 ----
  //   run.ev16＝{ pos, L:[{k, st 0 還沒｜1 做到一半｜2 做完, res? 結果, got? 拿到什麼, …}], h:[最近出過的幾種] }。走到那一位就抽好（全部雜湊），換下一位就過去了
  //     sell 有人抱著唱片來賣 {id, p 現在開多少, cut 殺一次少多少, pat 還肯讓幾次（藏起來的）, n 殺過幾次, who}　call 櫃檯電話要一張 {a 屬性}｜{b 哪一箱}　swap 客人想跟你換 {id 他的, m:[你的三張], who}
  //     skip 試聽機跳針 {n 失手幾次}　corner 封面只露一角 {id, o:[三張], z 露哪一塊, b}　odd 放錯箱 {b, o:[四張], id 放錯的}　slip 封套夾著東西 {v 0 鈔票｜1 簽名卡｜2 老闆的紙條, b}　cat 貓睡在唱片上 {n 摸到幾下}
  //     song 收音機聽前奏 {id, o:[三張]}　quiz 老闆問你一題 {id? 他挑的, p?, mood?}
  //     spin 櫃檯唱盤轉速跑掉 {need 要推幾 %（±6–11）, id 正在放的那張}　dj 換你決定店裡放什麼 {L:[五張], P:[{a 想聽哪一派, n 還肯等幾張}], q:[放過第幾張]}
  const EV_K = ['sell', 'call', 'swap', 'skip', 'corner', 'odd', 'slip', 'cat', 'song', 'quiz', 'spin', 'dj'];   // spin、dj＝v17（run.v17 有那一塊才出；養熟的貓開著＝cat 不出，見 evKinds）
  const evKinds = run => EV_K.filter(k => (k === 'spin' || k === 'dj' ? v17Has(run, k) : k === 'cat' ? !v17Has(run, 'cat') : true));
  const EV_BINS = ['rock', 'soul', 'citypop', 'world', 'jazz', 'elec', 'hiphop', 'classical', 'folk', 'tw'];   // 中島那十箱
  // 放錯箱：一聽、一看封面就知道不是同一箱的配法（像的不配：民謠跟世界、搖滾跟獨立…）
  const EV_FAR = { rock: ['jazz', 'classical', 'hiphop'], soul: ['classical', 'tw', 'elec'], citypop: ['hiphop', 'classical', 'rock'], world: ['hiphop', 'elec', 'tw'], jazz: ['hiphop', 'tw', 'elec', 'rock'], elec: ['folk', 'jazz', 'classical', 'tw'], hiphop: ['jazz', 'classical', 'folk', 'tw'], classical: ['hiphop', 'rock', 'soul', 'tw'], folk: ['hiphop', 'elec', 'classical'], tw: ['jazz', 'classical', 'hiphop', 'soul'] };
  const EV_SPOT = { sell: 'man', swap: 'man', call: 'desk', cat: 'desk', spin: 'desk' };   // 站同一塊地的、都在櫃檯右邊的：同一次只出一件
  const ev50 = n => Math.max(50, Math.round(n / 50) * 50);
  const evCash = run => { const N = run.v16.ev.cash; return Math.min(N.max, N.base + N.step * roundOf(run.pos)); };
  const ev16Pick = (list, u) => (list.length ? list[Math.floor(u * list.length) % list.length] : null);
  const evMix = (list, h, s) => list.map(x => [h(s + '#' + x), x]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map(x => x[1]);
  // 有封面（／試聽）的那幾百張：猜的題目只從這裡出（其他的封面要等網路才有）
  const EV_CARDS = typeof WeakMap === 'function' ? new WeakMap() : null;
  function evCards(content) {
    const K = content.cards; let X = EV_CARDS && EV_CARDS.get(K); if (X) return X;
    X = { cov: [], pv: [], bin: {} };
    for (const c of trialPool(content)) { if (!(c.coverUrl || c.localCover)) continue; const w = v8BinWord(content, c), b = w && w.bin; if (!b) continue; X.cov.push(c.id); X.bin[c.id] = b; if (c.previewUrl) X.pv.push(c.id); }
    if (EV_CARDS) EV_CARDS.set(K, X);
    return X;
  }
  // 新出現的那張（來賣的、來換的、老闆挑的）：背包、架上、賣掉過的、委託與這一位兩樣裡的都不要
  function evNew(run, content, ok, u) {
    const SH = shopOf(run), W = run.want15 || {}, no = new Set([].concat(run.bag, condOut(run), ...Object.values(SH.bins || {}).filter(Array.isArray), SH.bargain || [], run.ask && run.ask.id ? [run.ask.id] : [], W.l && W.l.id ? [W.l.id] : [], W.r && W.r.id ? [W.r.id] : []));
    const L = trialPool(content).filter(c => ok(c) && !no.has(c.id)); const c = ev16Pick(L, u); return c ? c.id : null;
  }
  // 能賣、能換出去的：老闆送的、帶來的、王牌、牆上買的都不算
  function evGive(run, content) {
    return (run.bag || []).filter(id => { if (!cardOf(content, id) || tagAce(run, content, id) || wallGot(run, id) || isGift(run, content, id) || isSeed(run, content, id)) return false; const q = sellCore(run, content, id); return q.ok && q.earn > 0; });
  }
  const evBinOf = (content, id) => { const w = v8BinWord(content, cardOf(content, id)); return w ? w.bin : null; };
  const evTop = (run, content, id) => { const c = wornCard(content, run, id) || cardOf(content, id); return ATTRS.filter(a => star(c, a) === peak(c)); };
  const evFits = (run, content, e) => evGive(run, content).filter(id => (e.a ? evTop(run, content, id).includes(e.a) : evBinOf(content, id) === e.b));
  const EV_MAKE = {
    sell(run, content, N, h) {
      const rd = roundOf(run.pos), u = h('sell#r'), want = rd >= 4 && u < 0.15 ? 'legendary' : u < Math.min(0.6, 0.2 * (rd - 1)) ? 'epic' : u < 0.8 ? 'uncommon' : 'rare';
      const id = evNew(run, content, c => rarity(c) === want, h('sell#id')); if (!id) return null;
      const full = priceOf(content, id); return { id, p: ev50(full * N.sell.off), cut: ev50(full * N.sell.cut), pat: Math.min(N.sell.max, Math.floor(h('sell#pat') * (N.sell.max + 1))), n: 0, who: Math.floor(h('sell#who') * 997) };
    },
    call(run, content, N, h) {
      const G = evGive(run, content); if (!G.length || run.bag.length - 1 < bagFloor(run)) return null;
      const A = ATTRS.filter(a => G.some(id => evTop(run, content, id).includes(a))), B = EV_BINS.filter(b => G.some(id => evBinOf(content, id) === b));
      return B.length && h('call#t') < 0.5 ? { b: ev16Pick(B, h('call#b')) } : A.length ? { a: ev16Pick(A, h('call#a')) } : null;
    },
    swap(run, content, N, h) {
      const G = evGive(run, content); if (G.length < 3) return null;
      const m = evMix(G, h, 'swap#m').slice(0, 3), R = ['common', 'rare', 'uncommon', 'epic', 'legendary'], top = Math.max(...m.map(id => R.indexOf(rarity(cardOf(content, id)))));
      const r = R[Math.min(4, top + (h('swap#up') < 0.35 ? 1 : 0))], cnt = a => run.bag.filter(id => topAttr(cardOf(content, id)) === a).length, a = ATTRS.slice().sort((x, y) => cnt(x) - cnt(y) || h('swap#a#' + x) - h('swap#a#' + y))[0];
      const id = evNew(run, content, c => rarity(c) === r && topAttr(c) === a, h('swap#id')) || evNew(run, content, c => rarity(c) === r, h('swap#id')); return id ? { id, m, who: Math.floor(h('swap#who') * 997) } : null;
    },
    skip() { return { n: 0 }; },
    corner(run, content, N, h) { const q = evQuiz(run, content, h, 'corner', 'cov'); return q && Object.assign(q, { z: Math.floor(h('corner#z') * 9) }); },
    odd(run, content, N, h) {
      const X = evCards(content), of = b => X.cov.filter(id => X.bin[id] === b), only = (id, b) => { const c = cardOf(content, id); return !(c.genres || []).some(g => (V8_GENRE_KEY[g] || g) === b) && !(b === 'tw' && c.region === 'tw'); };
      for (const b of evMix(EV_BINS, h, 'odd#b')) {
        const x = ev16Pick(EV_FAR[b], h('odd#x#' + b)), A = evMix(of(b).filter(id => only(id, x)), h, 'odd#a').slice(0, 3), id = evMix(of(x).filter(y => only(y, b)), h, 'odd#o')[0];
        if (A.length === 3 && id) return { b, id, o: evMix(A.concat(id), h, 'odd#mix') };
      }
      return null;
    },
    slip(run, content, N, h) { let v = Math.floor(h('slip#v') * 3) % 3; if ((v === 1 && !(v8On(run, 'tag') && evSign(run, content))) || (v === 2 && !(condOn(run) && run.cond.k.v15 && !run.cond.tk))) v = 0; return { v, b: ev16Pick(EV_BINS, h('slip#b')) }; },
    cat() { return { n: 0 }; },
    song(run, content, N, h) { return evQuiz(run, content, h, 'song', 'pv'); },
    quiz() { return {}; },
    spin(run, content, N, h) { const P = evCards(content).pv.filter(id => topAttr(cardOf(content, id)) !== 'h'), id = ev16Pick(P, h('spin#id')); return id ? { id, need: (h('spin#s') < 0.5 ? -1 : 1) * (6 + Math.floor(h('spin#n') * 6)) } : null; },
    dj(run, content, N, h) {
      const X = evCards(content), [x, y, z] = evMix(ATTRS, h, 'dj#a'), P = [[[x, 1], [x, 2], [y, 2], [z, 3]], [[x, 1], [y, 2], [y, 2], [z, 3]], [[x, 1], [y, 2], [z, 3], [z, 3]]][Math.floor(h('dj#p') * 3) % 3], T = [x, y, z].concat(P.map(p => p[0]).filter((a, i, L) => L.indexOf(a) !== i)), L = [];   // 一定全部滿足得了：照誰先等不下去的順序放
      while (T.length < 5) T.push([x, y][T.length % 2]);
      for (const a of T) { const id = evMix(X.pv.filter(i => !L.includes(i) && topAttr(cardOf(content, i)) === a && ATTRS.filter(b => star(cardOf(content, i), b) === peak(cardOf(content, i))).length === 1), h, 'dj#' + L.length)[0]; if (!id) return null; L.push(id); }
      return { L: evMix(L, h, 'dj#mix'), P: evMix(P.map((p, i) => i), h, 'dj#who').map(i => ({ a: P[i][0], n: P[i][1] })), q: [] };
    }
  };
  // 你來放：放到現在每個人怎樣了 → [{a, n 還肯等幾張, s 0 還在等｜1 聽到了｜2 走了}]
  function djNow(content, e) { const W = e.P.map(p => ({ a: p.a, n: p.n, s: 0 })); for (const i of e.q) { const a = topAttr(cardOf(content, e.L[i])); for (const w of W) if (!w.s) { if (w.a === a) w.s = 1; else if (--w.n <= 0) w.s = 2; } } return W; }
  // 猜哪一張：正解＋同一箱的兩張（同一箱湊不到＝隨便兩張）
  function evQuiz(run, content, h, k, from) {
    const X = evCards(content), id = ev16Pick(X[from], h(k + '#id')); if (!id) return null;
    const b = X.bin[id], same = X.cov.filter(x => x !== id && X.bin[x] === b && cardOf(content, x).artist !== cardOf(content, id).artist), two = evMix(same.length >= 2 ? same : X.cov.filter(x => x !== id), h, k + '#o').slice(0, 2);
    return two.length === 2 ? { id, o: evMix(two.concat(id), h, k + '#mix'), b: EV_BINS.includes(b) ? b : ev16Pick(EV_BINS, h(k + '#b')) } : null;
  }
  // 簽名卡貼哪一張：主力裡還沒有籤的那一張（跟鑑定攤同一條）
  const evSign = (run, content) => { const L = (run.bag || []).filter(id => cardOf(content, id) && !tagAce(run, content, id) && !tagOf(run, id)); return L.length ? v8TagTarget(run, content, L) : null; };
  function evRoll(run, content) {
    if (!v16Has(run, 'ev')) return null;
    const O = isPlain(run.ev16) ? run.ev16 : null; if (O && O.pos === run.pos) return O;
    const N = run.v16.ev, pos = run.pos, first = run.v16.first === 1, at = pos - (first ? N.fromNew : N.from), h = s => hash01(run.seedKey + '#v16#ev#' + run.runNo + '#' + pos + '#' + s);
    const S7 = v17Has(run, 'sup') ? run.v17.sup : null, KS = evKinds(run), l0 = first && at >= 0 ? (S7 ? S7.lead : N.first)[at] : null;   // 有補給的一趟：小事少一點（多半一件）
    const was = O && Array.isArray(O.h) ? O.h.slice(-N.gap) : [], L = [], lead = KS.includes(l0) ? l0 : null, n = at < 0 ? 0 : lead ? 1 : h('n') < (S7 ? S7.two : N.two) ? 2 : 1;
    for (const k of (lead ? [lead] : []).concat(evMix(KS, h, 'k'))) {
      if (L.length >= n) break;
      if (was.includes(k) || L.some(x => x.k === k || (EV_SPOT[k] && EV_SPOT[x.k] === EV_SPOT[k]))) continue;
      const e = EV_MAKE[k](run, content, N, h); if (!e || (e.b && L.some(x => x.b === e.b && !x.a))) continue;     // 同一箱不要兩顆「！」疊在一起
      L.push(Object.assign({ k, st: 0 }, e));
    }
    return (run.ev16 = { pos, L, h: was.concat(L.map(x => x.k)).slice(-Math.max(1, N.gap)) });
  }
  // 預覽的試玩面板、測試：這一位改成這一件（ks＝一種或幾種；tag＝換一題）→ 出得來的有幾件
  function evPut(run, content, ks, tag) {
    if (!v16Has(run, 'ev')) return 0;
    const h = s => hash01(run.seedKey + '#v16#ev#put#' + run.runNo + '#' + run.pos + '#' + (tag || 0) + '#' + s), L = [];
    for (const k of [].concat(ks)) { const e = EV_MAKE[k] && EV_MAKE[k](run, content, run.v16.ev, h); if (e) L.push(Object.assign({ k, st: 0 }, e)); }
    if (L.length) run.ev16 = { pos: run.pos, L, h: (run.ev16 && run.ev16.h) || [] };
    return L.length;
  }
  // 存檔裡那一排的形狀對不對
  function evOk(run, content) {
    const V = run.ev16, has = id => typeof id === 'string' && !!cardOf(content, id), many = (a, n) => Array.isArray(a) && a.length === n && a.every(has); if (!isPlain(V) || !Number.isInteger(V.pos) || !Array.isArray(V.L) || !Array.isArray(V.h) || !V.h.every(k => EV_K.includes(k))) return false;
    return V.L.every(e => { if (!isPlain(e) || !EV_K.includes(e.k) || ![0, 1, 2].includes(e.st)) return false;
      switch (e.k) {
        case 'sell': return has(e.id) && posInt(e.p) && posInt(e.cut) && Number.isInteger(e.pat) && Number.isInteger(e.n);
        case 'call': return ATTRS.includes(e.a) || EV_BINS.includes(e.b);
        case 'swap': return has(e.id) && many(e.m, 3);
        case 'corner': case 'song': return has(e.id) && many(e.o, 3) && e.o.includes(e.id);
        case 'odd': return has(e.id) && many(e.o, 4) && e.o.includes(e.id) && EV_BINS.includes(e.b);
        case 'slip': return [0, 1, 2].includes(e.v) && EV_BINS.includes(e.b);
        case 'quiz': return e.id == null || (has(e.id) && posInt(e.p));
        case 'spin': return has(e.id) && Number.isInteger(e.need) && e.need !== 0 && Math.abs(e.need) <= 14;
        case 'dj': return many(e.L, 5) && Array.isArray(e.P) && e.P.length > 0 && e.P.every(p => isPlain(p) && ATTRS.includes(p.a) && posInt(p.n)) && Array.isArray(e.q) && e.q.every(i => Number.isInteger(i) && i >= 0 && i < 5);
        default: return Number.isInteger(e.n) && e.n >= 0;
      } });
  }
  // 給畫面（只讀）→ [{ i 第幾件, k, st, res?, got?, … }]；做不了的（要賣的那幾張都不在了）不列。藏起來的（他還肯讓幾次、正解是哪張）不給，做完才給 ans
  function evOf(run, content) {
    if (!v16Has(run, 'ev') || !isPlain(run.ev16) || run.ev16.pos !== run.pos || run.over || run.prologue === 'pending') return [];
    const N = run.v16.ev, cash = evCash(run), full = run.hp >= run.maxHp;
    return run.ev16.L.map((e, i) => {
      const o = { i, k: e.k, st: e.st }; if (e.res != null) o.res = e.res; if (e.got != null) o.got = e.got; if (e.b) o.b = e.b; if (e.who != null) o.who = e.who;
      const hp = n => (full ? { cash: n * N.full } : { hp: Math.min(n, run.maxHp - run.hp) });
      switch (e.k) {
        case 'sell': { const left = e.pat - e.n; o.id = e.id; o.p = e.p; o.n = e.n; o.full = priceOf(content, e.id); o.cnd = condOffer(run, 'ev', e.id); o.can = run.money >= e.p; o.own = run.bag.includes(e.id);
          o.face = left >= 2 ? 0 : left === 1 ? 1 : hash01(run.seedKey + '#v16#ev#face#' + run.pos + '#' + e.n) < 0.6 ? 2 : 1; break; }
        case 'call': { if (e.a) o.a = e.a; const ids = e.st === 2 ? [] : evFits(run, content, e); if (e.st !== 2 && !ids.length) return null; o.ids = ids; o.earn = {}; for (const id of ids) o.earn[id] = sellCore(run, content, id).earn * N.call; break; }
        case 'swap': { const m = e.m.filter(id => run.bag.includes(id)); if (e.st !== 2 && (!m.length || run.bag.includes(e.id))) return null; o.id = e.id; o.m = m; o.cnd = condOffer(run, 'ev', e.id); break; }
        case 'skip': o.n = e.n; o.left = N.tries - e.n; o.win = condOn(run) && run.cond.k.v15 && !run.cond.tk ? { wash: 1 } : { cash }; break;
        case 'corner': case 'song': o.o = e.o.slice(); o.win = { cash }; if (e.k === 'corner') { o.z = e.z | 0; o.show = e.id; } else o.play = e.id; if (e.st === 2) o.ans = e.id; break;
        case 'odd': o.o = e.o.slice(); o.win = hp(N.odd); if (e.st === 2) o.ans = e.id; break;
        case 'slip': o.v = e.v; o.give = hp(N.slip); o.keep = e.v === 0 ? { cash } : e.v === 1 ? { sign: evSign(run, content) } : { wash: 1 }; if (e.v === 1 && e.st !== 2 && !o.keep.sign) return null; break;
        case 'cat': o.n = e.n; o.max = N.cat.length; o.win = hp(N.cat.slice(e.n).reduce((a, b) => a + b, 0)); break;
        case 'spin': if (!v17Has(run, 'spin')) return null; o.id = e.id; o.need = e.need; o.win = { cash: ev50(cash * run.v17.spin.pay[0]) }; o.at = run.v17.spin.at.slice(); break;
        case 'dj': if (!v17Has(run, 'dj')) return null; o.L = e.L.slice(); o.q = e.q.slice(); o.P = djNow(content, e); o.max = run.v17.dj.max; o.win = { cash: ev50(cash * run.v17.dj.pay[Math.min(4, e.P.length)]) }; break;
        case 'quiz': if (e.id) { o.id = e.id; o.p = e.p; o.full = priceOf(content, e.id); o.mood = e.mood || null; o.cnd = condOffer(run, 'ev', e.id); o.can = run.money >= e.p; o.own = run.bag.includes(e.id); } break;
      }
      return o;
    }).filter(Boolean);
  }
  const evStats = run => (isPlain(run.stats.ev16) ? run.stats.ev16 : (run.stats.ev16 = { n: 0, win: 0, cash: 0, hp: 0 }));
  // {type:'ev', i, act, …}：sell cut｜buy｜no · call pick(cardId)｜no · swap pick(cardId)｜no · skip hit｜miss · corner／odd／song pick(cardId)（song alt＝放不出來，換一題）· slip give｜keep · cat pet｜scare · quiz ans(cardId, mood)｜buy｜no · spin ok(t 花了幾秒) · dj play(n 第幾張)
  //   錯誤：off（這一位沒有這一件）｜notNow｜done（做完了）｜badAct｜badPick｜noMoney
  function evChoose(run, content, ch, enter, effects) {
    const fail = error => ({ ok: false, error, effects: [] }), V = run.ev16; if (!v16Has(run, 'ev') || !isPlain(V) || V.pos !== run.pos) return fail('off');
    if (!canShop(run)) return fail('notNow');
    const e = V.L[ch.i]; if (!e) return fail('off'); if (e.st === 2) return fail('done');
    const N = run.v16.ev, S = run.stats, X = evStats(run), A = ch.act;
    const end = (res, got) => { e.st = 2; e.res = res; if (got) e.got = got; X.n++; if (got) X.win++; effects.push(Object.assign({ ev: e.k, i: ch.i, res }, got || {})); return { ok: true, effects }; };
    const cash = n => { run.money += n; S.earned += n; X.cash += n; if (S.c) wcAdd(S.c.income, 'ev', n); return { cash: n }; };
    const hp = n => { const was = run.hp; run.hp = Math.min(run.maxHp, run.hp + n); if (run.hp > was) { X.hp += run.hp - was; return { hp: run.hp - was }; } return cash(n * N.full); };   // 聲望滿的＝換成錢
    const gain = (id, price) => { run.money -= price; S.spent += price; run.bag.push(id); run.taken++; enter(id); effects.push(price ? { gainCard: id, spend: price } : { gainCard: id }); };
    const win = () => cash(evCash(run));
    switch (e.k) {
      case 'sell':
        if (A === 'no') return end('no');
        if (A === 'cut') { if (e.n >= e.pat) return end('left'); e.n++; e.st = 1; e.p -= e.cut; effects.push({ ev: 'sell', i: ch.i, cut: e.p }); return { ok: true, effects }; }
        if (A !== 'buy') return fail('badAct'); if (run.bag.includes(e.id)) return fail('owned'); if (run.money < e.p) return fail('noMoney');
        gain(e.id, e.p); lowAdd(run, content, e.id, e.p); S.bought.push(e.id); return end('buy', { id: e.id, spent: e.p });
      case 'call': {
        if (A === 'no') return end('no'); if (A !== 'pick') return fail('badAct');
        if (!evFits(run, content, e).includes(ch.cardId)) return fail('badPick');
        const q = sellCore(run, content, ch.cardId); if (!q.ok) return fail(q.error); q.earn *= N.call; X.cash += q.earn; applySell(run, content, ch.cardId, q, effects); return end('sold', { id: ch.cardId, cash: q.earn });
      }
      case 'swap': {
        if (A === 'no') return end('no'); if (A !== 'pick') return fail('badAct');
        const id = ch.cardId; if (!e.m.includes(id) || !evGive(run, content).includes(id) || run.bag.includes(e.id)) return fail('badPick');
        gain(e.id, 0); if (Array.isArray(run.found) && run.found.includes(id)) run.found.splice(run.found.indexOf(id), 1);
        run.bag.splice(run.bag.indexOf(id), 1); if (run.tag) tagDrop(run, id); effects.push({ loseCard: id, earn: 0, swap: true }); return end('swap', { id: e.id, gave: id });
      }
      case 'skip':
        if (A === 'miss') { e.n++; e.st = 1; if (e.n >= N.tries) return end('fail'); effects.push({ ev: 'skip', i: ch.i, miss: e.n }); return { ok: true, effects }; }
        if (A !== 'hit') return fail('badAct');
        if (condOn(run) && run.cond.k.v15 && !run.cond.tk) { run.cond.tk = 1; return end('win', { wash: 1 }); }
        return end('win', win());
      case 'song': case 'corner': case 'odd':
        if (A === 'alt' && e.k === 'song') { const h = s => hash01(run.seedKey + '#v16#ev#' + run.runNo + '#' + run.pos + '#alt#' + s), n = EV_MAKE.corner(run, content, N, h); if (!n) return fail('off'); V.L[ch.i] = Object.assign({ k: 'corner', st: 0 }, n); effects.push({ ev: 'corner', i: ch.i, alt: true }); return { ok: true, effects }; }
        if (A !== 'pick') return fail('badAct'); if (!e.o.includes(ch.cardId)) return fail('badPick');
        if (ch.cardId !== e.id) return end('fail');
        return end('win', e.k === 'odd' ? hp(N.odd) : win());
      case 'slip':
        if (A === 'give') return end('give', hp(N.slip)); if (A !== 'keep') return fail('badAct');
        if (e.v === 1) { const id = evSign(run, content), t = id && tagSet(run, content, id, 'sign'); if (!t || !t.ok) return fail('badPick'); effects.push({ tagCard: id, k: 'sign' }); return end('keep', { sign: id }); }
        if (e.v === 2) { run.cond.tk = Math.max(1, run.cond.tk | 0); return end('keep', { wash: 1 }); }
        return end('keep', win());
      case 'cat': {
        if (A === 'scare') return end('fail'); if (A !== 'pet') return fail('badAct');
        const g = hp(N.cat[e.n]); e.n++; e.st = 1; e.sum = { hp: ((e.sum || {}).hp | 0) + (g.hp | 0), cash: ((e.sum || {}).cash | 0) + (g.cash | 0) };
        if (e.n >= N.cat.length) return end('win', e.sum); effects.push(Object.assign({ ev: 'cat', i: ch.i, pet: e.n }, g)); return { ok: true, effects };
      }
      case 'spin': {
        if (A !== 'ok' || !v17Has(run, 'spin')) return fail('badAct'); const Y = run.v17.spin, t = typeof ch.t === 'number' && ch.t >= 0 ? ch.t : Infinity, k = Y.at.findIndex(x => t < x); return end('win', cash(ev50(evCash(run) * Y.pay[k < 0 ? Y.pay.length - 1 : k])));
      }
      case 'dj': {
        if (A !== 'play' || !v17Has(run, 'dj')) return fail('badAct'); if (!Number.isInteger(ch.n) || ch.n < 0 || ch.n >= e.L.length || e.q.includes(ch.n)) return fail('badPick');
        e.q.push(ch.n); e.st = 1; const Y = run.v17.dj, W = djNow(content, e), ok = W.filter(w => w.s === 1).length; effects.push({ ev: 'dj', i: ch.i, play: ch.n, ok }); if (W.some(w => !w.s) && e.q.length < Y.max) return { ok: true, effects };
        const c = ok ? cash(ev50(evCash(run) * Y.pay[Math.min(Y.pay.length - 1, ok)])) : null; return end(ok ? 'win' : 'fail', c ? Object.assign({ n: ok, all: ok === W.length ? 1 : 0 }, c) : null);
      }
      case 'quiz':
        if (A === 'ans') { if (e.id) return fail('done'); const c = cardOf(content, ch.cardId); if (!c || c.tier || run.bag.includes(c.id)) return fail('badPick'); e.id = c.id; e.p = ev50(priceOf(content, c.id) * N.quiz); e.mood = typeof ch.mood === 'string' ? ch.mood.slice(0, 20) : null; e.st = 1; if (typeof ch.q === 'string' && ch.q && ch.q.length <= 40) { const M = Array.isArray(run.moodSeen) ? run.moodSeen : []; run.moodSeen = M.filter(q => q !== ch.q).concat(ch.q).slice(-200); } effects.push({ ev: 'quiz', i: ch.i, pick: c.id }); return { ok: true, effects }; }
        if (A === 'no') return end('no'); if (A !== 'buy' || !e.id) return fail('badAct'); if (run.bag.includes(e.id)) return fail('owned'); if (run.money < e.p) return fail('noMoney');
        gain(e.id, e.p); lowAdd(run, content, e.id, e.p); S.bought.push(e.id); return end('buy', { id: e.id, spent: e.p });
    }
    return fail('badAct');
  }
  // 這一位老闆問哪一題（quiz.questions 那個物件｜null）：這一趟問過的不再出、分得出心情的題目比較常出（同 moodAsk 的權重）
  function evAsk(run, quiz) {
    const P = moodPrep(quiz); if (!P || !P.rows.length || !run) return null;
    const used = Array.isArray(run.moodSeen) ? run.moodSeen : []; let rows = P.rows.filter(r => !used.includes(r.q.id)); if (!rows.length) rows = P.rows;
    let x = hash01(run.seedKey + '#v16#ev#' + run.runNo + '#' + run.pos + '#ask') * rows.reduce((t, r) => t + r.w, 0);
    for (const r of rows) { x -= r.w; if (x < 0) return r.q; }
    return rows[rows.length - 1].q;
  }
  // 那一張、那個心情的一段原文（題庫 bank.passages；同一位重看是同一段）｜''
  function evPass(run, content, bank, id, mood) {
    const c = cardOf(content, id), B = isPlain(bank) && isPlain(bank.passages) ? bank.passages : null; if (!c || !B) return '';
    const k = (String(c.artist) + '|' + String(c.album)).toLowerCase(), key = B[k] ? k : Object.keys(B).find(x => x.toLowerCase() === k), L = key && isPlain(B[key]) ? B[key][mood] : null;
    return Array.isArray(L) && L.length ? L[Math.floor(hash01(run.seedKey + '#v16#ev#' + run.runNo + '#' + run.pos + '#pass') * L.length) % L.length] : '';
  }
  // 老闆問的那一題（主站心情測驗；店主 2026-11-23 要的，從算命攤搬過來）：答案的方向最接近哪個心情 → 那個心情、背包裡沒有的一張＋一段原文。題庫由畫面抓；回 {mood, name, id, passage}｜null
  function evMood(run, content, quiz, bank, ans, o) {
    if (!moodPrep(quiz) || !isPlain(bank) || !isPlain(bank.passages) || !isPlain(ans)) return null;
    const v = quiz.vectors[ans.q + '-' + ans.o], T = quiz.targets, w = isPlain(T._axisWeight) ? T._axisWeight : {}; if (!isPlain(v)) return null;
    const u = MOOD_AX.map(k => (+v[k] || 0) * (w[k] != null ? +w[k] : 1)), len = Math.hypot(...u) || 1, near = Object.keys(T).filter(k => !k.startsWith('_') && isPlain(T[k])).map(m => [m, Math.hypot(...MOOD_AX.map((k, i) => u[i] * 2.4 / len - (+T[m][k] || 0)))]).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
    const ix = moodIndex(content), no = new Set([].concat(run.bag, condOut(run))), h = s => hash01(run.seedKey + '#v16#ev#' + run.runNo + '#' + run.pos + '#mood#' + ans.o + '#' + s), M = {};
    for (const key of Object.keys(bank.passages)) { const P = bank.passages[key]; for (const m of Object.keys(isPlain(P) ? P : {})) { const id = ix[key.toLowerCase()]; if (id && !no.has(id) && Array.isArray(P[m]) && P[m].length) (M[m] || (M[m] = [])).push([id, P[m]]); } }
    for (const [m] of near) { const L = M[m]; if (!L || !L.length) continue; const x = L.map(y => [h(y[0]), y]).sort((a, b) => a[0] - b[0])[0][1], N = isPlain(quiz.moods) && isPlain(quiz.moods[m]) ? quiz.moods[m] : {}; return { mood: m, name: typeof N.name === 'string' ? N.name : m, id: x[0], passage: evPass(run, content, bank, x[0], m) }; }
    return null;
  }
  // 試算：skill＝猜對、抓準時機的機會（0–1）；o.ev 'never'＝不做
  function evPolicy(r, content, o) {
    const out = [], K = o && typeof o.evSkill === 'number' ? o.evSkill : 0.75, h = s => hash01(r.seedKey + '#v16#evp#' + r.runNo + '#' + r.pos + '#' + s), go = ch => { const x = choose(r, content, ch); if (x.ok) out.push(ch); return x.ok; };
    for (const E of evOf(r, content)) {
      if (E.st === 2) continue; const i = E.i, act = (act, x) => go(Object.assign({ type: 'ev', i, act }, x || {})), gain = id => bagGainer(r, content)(id) > BAG_EPS, m = mkMains(r, content), soft = ids => ids.slice().sort((a, b) => (m.includes(a) ? 1 : 0) - (m.includes(b) ? 1 : 0) || power(cardOf(content, a)) - power(cardOf(content, b)))[0];
      switch (E.k) {
        case 'sell': if (!gain(E.id)) { act('no'); break; } for (let q = 0; q < 4; q++) { const F = evOf(r, content).find(x => x.i === i); if (!F || F.st === 2) break; if (F.face === 0 || (F.face === 1 && h('cut' + q) < 0.4)) act('cut'); else break; } act('buy') || act('no'); break;
        case 'call': { const id = soft(E.ids); if (id && !m.includes(id)) act('pick', { cardId: id }); else act('no'); break; }
        case 'swap': { const id = soft(E.m); if (id && power(cardOf(content, E.id)) >= power(cardOf(content, id))) act('pick', { cardId: id }); else act('no'); break; }
        case 'skip': for (let q = 0; q < 3; q++) { if (h('skip' + q) < K * 0.7) { act('hit'); break; } act('miss'); } break;
        case 'cat': for (let q = 0; q < 3; q++) if (!(h('cat' + q) < Math.max(K, 0.6))) { act('scare'); break; } else act('pet'); break;
        case 'corner': case 'song': case 'odd': { const e = r.ev16.L[i]; act('pick', { cardId: h('q' + i) < (E.k === 'corner' ? Math.max(K, 0.8) : K * 0.8) ? e.id : e.o.find(x => x !== e.id) }); break; }
        case 'slip': act(r.hp < r.maxHp * 0.7 ? 'give' : 'keep') || act('give'); break;
        case 'spin': act('ok', { t: h('spin') < K ? 6 : h('spin') < (K + 1) / 2 ? 12 : 20 }); break;
        case 'dj': for (let q = 0; q < 4; q++) { const F = evOf(r, content).find(x => x.i === i); if (!F || F.st === 2) break; const W = F.P.filter(p => !p.s).sort((a, b) => a.n - b.n), a = h('dj' + q) < Math.max(K, 0.6) ? W[0].a : ATTRS[Math.floor(h('djx' + q) * 3) % 3], n = F.L.findIndex((id, z) => !F.q.includes(z) && topAttr(cardOf(content, id)) === a); if (!act('play', { n: n >= 0 ? n : F.L.findIndex((id, z) => !F.q.includes(z)) })) break; } break;
        case 'quiz': { const id = evNew(r, content, c => SHELF_RARITY.includes(rarity(c)), h('quiz')); if (id && act('ans', { cardId: id })) { gain(id) && act('buy') || act('no'); } break; }
      }
    }
    return out;
  }
  // ---- 挑戰（開打前畫面；SPEC §1）：他變強一樣，打贏兩樣都拿 ----
  //   run.up16＝{ pos, k 'hp'｜'atk'｜'def', n 多多少, on 0｜1, q 這一種（下一位換別種） }。走到那一位就抽好；還沒開打都能開關
  const UP_K = ['hp', 'atk', 'def'];
  // 正在打、來客那排、開打前畫面都問這一支：第 pos 位開著挑戰＝{k, n}｜null
  const upLive = (run, pos) => { const U = v16Has(run, 'up') && isPlain(run.up16) ? run.up16 : null; return U && U.pos === pos && U.on === 1 && UP_K.includes(U.k) && posInt(U.n) ? U : null; };
  function upRoll(run, content) {
    if (!v16Has(run, 'up')) return null;
    const O = isPlain(run.up16) ? run.up16 : null; if (O && O.pos === run.pos) return O;
    const N = run.v16.up, w = run.want15, pos = run.pos, q = O && UP_K.includes(O.k) ? O.k : null; delete run.up16;
    if (pos < (run.v16.first === 1 ? N.fromNew : N.from) || !isPlain(w) || w.pos !== pos || !(classAt(pos) === 'boss' || (w.l && w.r))) return null;   // 只有一樣獎勵的那幾位：沒有第二樣可以拿
    const id = (run.order || [])[run.idx]; if (!id || !(content.enemies || {})[id]) return null;
    const L = UP_K.filter(k => k !== q), k = L[Math.floor(v16H(run, 'up') * L.length) % L.length], deep = pos >= N.deep;
    const n = k === 'hp' ? Math.max(N.hpMin, Math.round((guestDef(run, content, id, pos).hp | 0) * N.hp)) : deep ? N.deepN : k === 'atk' ? N.atk : N.def;
    return (run.up16 = { pos, k, n, on: 0 });
  }
  // 給畫面：這一位的挑戰（只讀）→ { k, n, on, boss, cash? 傳說藏家配件全有了＝改給多少錢 }｜null
  function upOf(run, content) {
    const U = v16Has(run, 'up') && isPlain(run.up16) && run.up16.pos === run.pos && !run.over && run.prologue !== 'pending' ? run.up16 : null; if (!U) return null;
    const o = { k: U.k, n: U.n, on: U.on === 1, boss: classAt(run.pos) === 'boss' };
    if (o.boss && !wantGear(run, content)) o.cash = run.v16.up.cash * roundOf(run.pos);
    return o;
  }
  const upStats = run => (isPlain(run.stats.up16) ? run.stats.up16 : (run.stats.up16 = { on: 0, win: 0 }));
  // 開打前畫面要的（只讀）：他是誰、他的數字（挑戰開著的已經加上去；base＝沒開的）、你的數字、他常出哪一種、你背包裡剋得到的幾張 → {…}｜null（沒有這一套、不是準備開打）
  // v20：這一位這一場的牌組裡有沒有這張唱片（你身上印著它的封面，他才會說「我今天也帶了」）
  function carries(run, content, cardId) {
    const id = run && !run.over && run.prologue !== 'pending' ? current(run, content) : null; if (!id || !cardOf(content, cardId)) return false;
    try { return (guestDef(run, content, id, run.pos).deck || []).some(c => (c && c.id || c) === cardId); } catch (_) { return false; }
  }
  function preOf(run, content) {
    if (!v16Has(run, 'up') || run.over || run.duel || run.pending || run.prologue === 'pending') return null;
    const id = current(run, content), pos = run.pos; if (!id) return null;
    const d = guestDef(run, content, id, pos), U = upLive(run, pos), S17 = src17(run, run), me = playerDef(content, S17), a = d.main && ATTRS.includes(d.main) ? d.main : null, ctr = a ? COUNTER_OF[a] : null;
    const bag = (S17.bag || []).map(x => wornCard(content, S17, x) || cardOf(content, x)).filter(Boolean);   // S17＝v17 真的帶上場的
    const o = { id, pos, cls: classAt(pos), title: d.title || null, hp: d.hp, atk: d.atk | 0, def: d.def | 0, main: a, ctr, beat: ctr ? bag.filter(c => star(c, ctr) === peak(c)).length : 0, bag: bag.length,
      ace: !!d.ace || (classAt(pos) === 'boss' && !!run.bossAce), me: { hp: run.hp, maxHp: run.maxHp, atk: me.atk | 0, def: me.def | 0 }, base: { hp: d.hp, atk: d.atk | 0, def: d.def | 0 } };
    if (U) o.base[U.k] -= U.n;
    if (d.tea) o.base.hp -= d.tea;
    const X17 = pre17(run); if (X17) o.x17 = X17;                  // v17 這一場多的：茶、海報、借來的、不能用的、他第一手、口袋、檯燈、貓
    if (o.cls === 'boss' && !wantGear(run, content)) o.noGear = true;      // 配件全有了：他的木箱只有唱片
    o.up = upOf(run, content); return o;
  }
  // v16 上線之前開的一趟（有 run.v15、沒有 run.v16）：讀檔時換成現在的（跟 deckMove 同一種做法；店主 2026-12-26 看到來客畫面還擺著那兩顆鈕：「我說不要這個 為何還在這？」）
  //   正在打的那一場、領獎、升級那一頁照舊走完（挑戰是關著的，不影響這一場怎麼打、拿什麼）；這一位的挑戰、小事、牆當場就抽好——輸了先回店裡的人，回來看到的也是新的。市集裡的算命攤（站在裡面、看過還沒做的）當場換成鑑定攤。
  //   只有畫面讀檔會叫（fixLineup 的 o.v16：true＝照 content、網址 ?v16= 的字＝只換那幾塊、'0'＝不換）；沒給＝不換（sim、單元測試照舊）。更舊的一趟（沒有 v15）＝不換
  function move16(run, content, o) {
    const X = o == null || o === false || String(o) === '0' || 'v16' in run || !wantOn(run) || run.over ? null : v16Cfg(content), N = X ? v16Snap(X, o) : {};
    if (!Object.keys(N).length) return;
    run.v16 = N; if (run.v15.first === 1) N.first = 1;
    v16Roll(run, content);
    const P = run.pending; if (!N.ap || !apOn(run) || !isMarket(run)) return;
    if (isPlain(P.seen)) delete P.seen.fortune;
    if (isPlain(P.cur) && P.cur.kind === 'fortune') P.cur = stallGoods(run, content, 'fortune', P.cur.key, true);
  }
  // 讀檔整理（fixLineup 叫）：快照壞一塊＝那一塊拿掉；沒有 v15 的一趟＝整套拿掉；這一位的挑戰壞掉＝照同一顆種子重抽。o＝move16 的 o
  function fix16(run, content, o) {
    move16(run, content, o);
    if (!('v16' in run) && !('up16' in run) && !('ev16' in run) && !('wall16' in run) && !('bossIn16' in run)) return;
    if (!isPlain(run.v16) || !wantOn(run)) { const G0 = isPlain(run.wall16) && isPlain(run.wall16.got) ? Object.keys(run.wall16.got) : []; if (G0.length && Array.isArray(run.bag)) run.bag = run.bag.filter(id => !G0.includes(id));
      for (const k of ['v16', 'up16', 'ev16', 'wall16', 'bossIn16']) delete run[k]; if (isPlain(run.pending)) { delete run.pending.up16; delete run.pending.want16; } return; }
    for (const k of V16_PARTS) if (k in run.v16 && !v16PartOk(k, run.v16[k])) delete run.v16[k];
    if ('first' in run.v16 && run.v16.first !== 1) delete run.v16.first;
    const U = run.up16, P = run.pending;
    if ('up16' in run && !(isPlain(U) && Number.isInteger(U.pos) && UP_K.includes(U.k) && posInt(U.n) && [0, 1].includes(U.on))) delete run.up16;
    if (isPlain(P) && 'up16' in P && !(P.type === 'reward' && isPlain(P.up16) && UP_K.includes(P.up16.k))) delete P.up16;
    if ('bossIn16' in run && !(Number.isInteger(run.bossIn16) && run.bossIn16 === run.pos)) delete run.bossIn16;
    if (isPlain(run.stats) && 'up16' in run.stats && !isPlain(run.stats.up16)) delete run.stats.up16;
    if ('wall16' in run) {                                         // 牆上的名盤：背包裡的頂點（王牌以外）一定是牆上買的，記錄壞了照樣補回來
      const W = isPlain(run.wall16) ? run.wall16 : (run.wall16 = {}), t18 = isPlain(W.t) ? W.t : {}, tier = id => !!cardOf(content, id) && TIERS.includes(cardOf(content, id).tier), ok = id => typeof id === 'string' && !!cardOf(content, id) && (tier(id) || (tagGood(t18[id]) && tagOk(t18[id]))), list = a => (Array.isArray(a) ? uniq(a.filter(ok)) : []);
      const G = isPlain(W.got) ? W.got : {}, got = {}; for (const id of uniq(Object.keys(G).concat((run.bag || []).filter(tier)))) if (ok(id) && id !== run.aceId && id !== ((content.aces || {})[run.ace])) got[id] = posInt(G[id]) ? G[id] : (run.v16.wall || {}).price | 0;
      run.wall16 = { r: Number.isInteger(W.r) ? W.r : 0, L: list(W.L), sold: list(W.sold), n: Number.isInteger(W.n) && W.n >= 0 ? W.n : Object.keys(got).length, got };
      if ('t' in W) { const T = {}; for (const id of Object.keys(t18)) if (ok(id) && !tier(id)) T[id] = t18[id]; run.wall16.t = T; }
      wallShelf(run);
    }
    if ('ev16' in run && !evOk(run, content)) delete run.ev16;      // 店裡的小事壞了一件＝整排照同一顆種子重抽
    if (isPlain(run.stats) && 'ev16' in run.stats && !isPlain(run.stats.ev16)) delete run.stats.ev16;
    if (!run.duel && !(isPlain(P) && ['reward', 'level', 'retry'].includes(P.type))) v16Roll(run, content, 0, 1);
  }
  // ============================================================================================================================
  // v17 場與場之間（content C.v17；規格 dev/v17/SPEC.md；店主 2026-12-26 挑的六個互動＋十二種補給：「很多做要付出代價 不只錢 可能還有別的代價」）
  //   run.v17＝開局快照 { sup?, spin?, dj?, stay?, tri?, lock?, cat? }：開著哪幾塊就有哪幾塊；店裡的「！」開著（run.v16.ev）的一趟才有。
  //     沒有＝舊的一趟、?v17=0、?v16=0＝下面每一支都不動、run 一個鍵都不多。o.v17（newRun）／網址 ?v17=／sim --v17：沒給＝照 content、false／0＝全關、'sup,cat'＝只開那幾塊
  //   亂數全部是雜湊（seedKey#v17#標籤#runNo#位），不碰 run.rng：客人、對決、進貨跟沒有這一套的一趟一模一樣。
  //   spin（調轉速）、dj（你來放）是店裡的小事（EV_K，choose {type:'ev'}）；其他的都走 choose {type:'x17', w:'sup'｜'stay'｜'tri'｜'lock'｜'cat', …}（x17Choose）
  // ============================================================================================================================
  const V17_PARTS = ['sup', 'spin', 'dj', 'stay', 'tri', 'lock', 'cat', 'late'];   // late＝不是互動：店裡好處變多，走得遠的客人也跟著強一點（late17）
  const SUP_K = ['tea', 'pocket', 'sleeve', 'copy', 'review', 'reissue', 'give', 'polish', 'rescue', 'poster', 'borrow', 'decor'];
  const PK_K = ['brush', 'adapter', 'rewind'], DECOR_K = ['lamp', 'sofa', 'neon'];
  // 擺在店裡哪一塊：同一塊一次只擺一樣（跟店裡的小事也不擠在一起）
  const SUP_AT = { tea: 'desk', pocket: 'desk', rescue: 'desk', sleeve: 'shelf', copy: 'shelf', polish: 'shelf', review: 'seat', give: 'door', poster: 'door', reissue: 'isle', borrow: 'wall', decor: 'floor' };
  const EV_AT17 = { call: 'desk', cat: 'desk', spin: 'desk', dj: 'desk', quiz: 'desk', skip: 'seat' };
  // 被打贏的留下來做什麼（看他是誰）
  const STAY_K = { copycat: 'sell', label: 'sell', already: 'tip', critic: 'tip', needle: 'wash', skip: 'dare', buyer: 'buy', broke: 'sign' };
  const nat = n => Number.isInteger(n) && n >= 0, rate01 = x => typeof x === 'number' && x >= 0 && x <= 1;
  const V17_OK = {
    sup: X => posInt(X.from) && posInt(X.n) && X.n <= 3 && nat(X.gap) && X.gap <= 8 && rate01(X.two) && Array.isArray(X.lead) && X.lead.every(k => EV_K.includes(k)) && Array.isArray(X.first) && X.first.every(L => Array.isArray(L) && L.every(k => SUP_K.includes(k))) &&
      ['tea', 'pocket', 'sleeve', 'review', 'reissue', 'give', 'polish', 'rescue', 'poster', 'decor'].every(k => isPlain(X[k])) && posInt(X.tea.hp) && nat(X.tea.up) && nat(X.pocket.price) && posInt(X.pocket.brush) && posInt(X.sleeve.n) && posInt(X.review.star) && posInt(X.reissue.star) && nat(X.reissue.hp) &&
      nat(X.give.max) && nat(X.give.hp) && posInt(X.polish.star) && Array.isArray(X.polish.bust) && X.polish.bust.length >= 1 && X.polish.bust.every(rate01) && posInt(X.rescue.h) && posInt(X.poster.star) && rate01(X.poster.pay) && nat(X.decor.max) && DECOR_K.every(k => posInt(X.decor[k])),
    spin: X => Array.isArray(X.pay) && X.pay.length === 3 && X.pay.every(n => n > 0) && Array.isArray(X.at) && X.at.length === 2 && X.at.every(posInt) && X.at[0] < X.at[1],
    dj: X => Array.isArray(X.pay) && X.pay.length === 5 && X.pay.every(n => typeof n === 'number' && n >= 0) && posInt(X.max) && X.max <= 5,
    stay: X => rate01(X.half) && X.half > 0 && posInt(X.buy) && rate01(X.keep) && nat(X.lose),
    tri: X => posInt(X.from) && posInt(X.to) && X.from <= X.to && X.to <= 6,
    lock: X => posInt(X.from) && posInt(X.fromNew) && nat(X.rest) && posInt(X.paid),
    cat: X => nat(X.can) && posInt(X.up) && Array.isArray(X.lv) && X.lv.length === 3 && X.lv.every(posInt) && X.lv[0] < X.lv[1] && X.lv[1] < X.lv[2],
    late: X => posInt(X.from) && nat(X.hp) && posInt(X.hpEvery) && nat(X.atk) && posInt(X.atkEvery)
  };
  const v17PartOk = (k, X) => isPlain(X) && !!V17_OK[k](X);
  function v17Cfg(content) { const c = content && content.v17; return isPlain(c) && c.on === true && V17_PARTS.some(k => v17PartOk(k, c[k])) ? c : null; }
  function v17Snap(c, o) {
    const want = Array.isArray(o) ? o : typeof o === 'string' && o && o !== '1' ? o.split(',').map(x => x.trim()) : null, out = {};
    for (const k of V17_PARTS) if (v17PartOk(k, c[k]) && (!want || want.includes(k))) out[k] = clone(c[k]);
    return out;
  }
  const v17On = run => v16Has(run, 'ev') && isPlain(run.v17);
  const v17Has = (run, k) => v17On(run) && isPlain(run.v17[k]);
  // 第 pos 位多幾點：從 from 那一位起（從中繼點開的一趟＝那一位再往後算；newRun），聲望每 hpEvery 位 +hp、品味每 atkEvery 位 +atk（guestDef 加在他的基本數字上，畫面照平常顯示）
  function late17(run, pos) { const L = v17Has(run, 'late') && pos >= run.v17.late.from ? run.v17.late : null, k = L ? pos - L.from : 0; return L ? { hp: L.hp * (Math.floor(k / L.hpEvery) + 1), atk: L.atk * (Math.floor(k / L.atkEvery) + 1) } : null; }
  const v17H = (run, s) => hash01(run.seedKey + '#v17#' + s + '#' + run.runNo + '#' + run.pos);
  const x17Stat = (run, k) => { const S = isPlain(run.stats.x17) ? run.stats.x17 : (run.stats.x17 = {}); S[k] = (S[k] | 0) + 1; };
  // 走到一位（v16Roll 最後叫；fresh＝跳位，重抽）
  function v17Roll(run, content, fresh) {
    if (!v17On(run) || run.over) return;
    if (fresh) for (const k of ['sup17', 'nx17', 'tip17', 'tri17', 'stay17', 'lock17']) delete run[k];
    for (const k of ['nx17', 'tip17', 'tri17']) if (k in run && !(isPlain(run[k]) && run[k].pos === run.pos)) delete run[k];
    stayRoll(run, content); lockRoll(run, content); catRoll(run, content); supRoll(run, content);
  }

  // ---- 同一張再來一張（補給）＝ id 後面加「~2」的複本 ----
  //   資料跟原本那張一模一樣，只有 id 與 dup（原本的 id）不同。掛在 content.cards 但不列舉＝卡池、進貨、抽卡、搜尋都走不到它；第一次用到的時候現做。唱片櫃（存檔）一律記原本那張（baseId）
  const DUP_RE = /^(.+)~([2-9])$/;
  const baseId = id => { const m = typeof id === 'string' ? DUP_RE.exec(id) : null; return m ? m[1] : id; };
  function dupMake(content, id) {
    const b = baseId(id), K = content && content.cards, c = b !== id && K ? K[b] : null; if (!c) return null;
    const x = Object.assign({}, c, { id, dup: b }); Object.defineProperty(K, id, { value: x, enumerable: false, configurable: true, writable: true });
    return x;
  }
  // 畫面直接讀 content.cards[id]：讀檔的時候先把這一趟用到的複本做好；封面、試聽晚到（cards-media）＝再叫一次，照原本那張更新。回認出幾個
  function dupSync(content, root) {
    const K = content && content.cards; let n = 0; if (!K) return 0;
    const see = s => { const b = baseId(s); if (b === s || !K[b]) return; if (!K[s]) dupMake(content, s); else if (K[s].dup === b) Object.assign(K[s], K[b], { id: s, dup: b }); n++; };
    const walk = v => { if (typeof v === 'string') see(v); else if (Array.isArray(v)) v.forEach(walk); else if (isPlain(v)) for (const k of Object.keys(v)) { see(k); walk(v[k]); } };
    walk(root); return n;
  }

  // ---- 共用：哪些唱片能動、加減星、進出背包 ----
  const rec17 = (run, content, id) => (run.bag || []).includes(id) && !!cardOf(content, id) && !tagAce(run, content, id);   // 背包裡、不是王牌
  const own17 = (run, content, id) => rec17(run, content, id) && !wallGot(run, id);                                       // …也不是頂點名盤
  const raw17 = (run, content, id) => { const c = wallGot(run, id) ? wallCard(content, id) : cardOf(content, id), pl = plusOf(run, id); return pl ? pressCopy(c, pl, pressCap(content)) : c; };   // 加過星的樣子（不算雜音）
  // 這一張的某幾種加減星：寫成 run.plus 的 keep 項（跟原卡差幾星；夾在 1–7）。醫生壓過的記號照留（一張一次照舊）
  function star17(run, content, id, d) {
    const c = cardOf(content, id), pl = plusOf(run, id), now = raw17(run, content, id), k = { c: 0, o: 0, h: 0, keep: 1 }, p = pl ? (pl.keep ? pl.press : now.pressed) : null;
    for (const a of ATTRS) k[a] = Math.max(1, Math.min(7, star(now, a) + (d[a] | 0))) - star(c, a);
    if (ATTRS.includes(p)) k.press = p;
    if (!isPlain(run.plus)) run.plus = {};
    if (!k.press && ATTRS.every(a => !k[a])) delete run.plus[id]; else run.plus[id] = k;
  }
  // 醫生壓的那顆星拿掉之後，保留的星數（複本用；跟播壞時記的那一份同一種算法）｜null
  function plusBare(content, pl) {
    if (!pl || !pl.keep) return null; const x = Object.assign({}, pl);
    if (ATTRS.includes(x.press)) { x[x.press] = (x[x.press] | 0) - Math.max(1, (fairCfg(content).doctor || {}).star | 0); delete x.press; }
    return ATTRS.some(a => x[a]) ? x : null;
  }
  function gain17(run, content, id, src, price, effects, enter) {
    if (price > 0) { run.money -= price; run.stats.spent += price; }
    run.bag.push(id); run.taken++; if (enter) enter(id);
    if (condOn(run)) condEnter(run, content, id, src);
    effects.push(price > 0 ? { gainCard: id, spend: price } : { gainCard: id });
  }
  // 離開背包（送人、換掉）：送的、帶來的、撿來的記錄一起拿掉；片況、壓的星、內袋由 chooseLu（condLeave）收
  function drop17(run, content, id, effects) {
    if (!Array.isArray(run.gifts)) run.gifts = giftsOf(content, run.ace).filter(x => run.bag.includes(x));
    for (const f of ['gifts', 'seeds', 'found', 'sellNext']) if (Array.isArray(run[f])) run[f] = run[f].filter(x => x !== id);
    run.bag.splice(run.bag.indexOf(id), 1); if (run.tag) tagDrop(run, id); effects.push({ loseCard: id, earn: 0, swap: true });
  }
  // 舊一級（代價）：少放一次。剛洗好的那一下，還沒雜音就留著
  function older17(run, id) { if (sealedOf(run, id)) return; const e = isPlain(run.cond.c[id]) ? run.cond.c[id] : condAdd(run, id, 'drop'); e.h = Math.max(1, e.h - 1); if ((run.cond.k.grades[condIdx(run.cond.k, e.h)].star | 0) > 0) delete e.f; }
  // 換過內袋的還有幾次不變舊（run.slv17＝{卡 id: 幾次}）
  const slvOf = (run, id) => (isPlain(run.slv17) && Number.isInteger(run.slv17[id]) ? Math.max(0, run.slv17[id]) : 0);
  // 打完一場（condRecord 叫）：這張出了 n 次，其中幾次有內袋擋著 → 回幾次，剩下的跟著扣
  function slvUse(run, id, n) { const k = Math.min(slvOf(run, id), n); if (k > 0) { if (run.slv17[id] > k) run.slv17[id] -= k; else slvDrop(run, id); } return k; }
  function slvDrop(run, id) { if (!isPlain(run.slv17)) return; delete run.slv17[id]; if (!Object.keys(run.slv17).length) delete run.slv17; }

  // ---- 下一場才算的（run.nx17＝{ pos 第幾位, up? 他聲望多幾, star? {派: 多幾星}, pay? 贏了錢剩幾成, lend? {id 借來的, dep 押著的}, hold? [帶回去聽的] }）----
  //   打贏這一位就清掉；輸了，說情重打同一位照算
  const nxOf = run => (v17On(run) && isPlain(run.nx17) && run.nx17.pos === run.pos ? run.nx17 : null);
  const nxNew = run => nxOf(run) || (run.nx17 = { pos: run.pos });
  const held17 = run => { const X = nxOf(run); return X ? (Array.isArray(X.hold) ? X.hold : []).concat(isPlain(X.lend) ? [X.lend.dep] : []).filter(id => run.bag.includes(id)) : []; };
  // 真的帶上場的樣子（fightSetup、preOf 用；沒有下一場才算的＝原樣回來）：押著的、帶回去聽的不算，借來的算；star17、lend17 給 wornCard 看
  function src17(run, src) {
    const X = nxOf(run); if (!X) return src;
    const no = held17(run), bag = src.bag.filter(id => !no.includes(id)), L = isPlain(X.lend) ? X.lend.id : null; if (L && !bag.includes(L)) bag.push(L);
    const st = isPlain(X.star) ? Object.assign({}, X.star) : {}; if (isPlain(X.sg) && X.sg.k === 'theme') st[X.sg.a] = (st[X.sg.a] | 0) + (X.sg.n | 0);   // v21 主打歌：跟海報疊
    return Object.assign({}, src, { bag }, Object.keys(st).length ? { star17: st } : {}, L ? { lend17: L } : {});
  }
  // 海報：最高的那一派加幾星（夾在 7）
  function up17(c, S) { const p = peak(c), x = Object.assign({}, c); for (const a of ATTRS) if ((S[a] | 0) > 0 && star(c, a) === p) x[a] = Math.max(p, Math.min(7, p + (S[a] | 0))); return x; }
  // 他第一手放哪一張（留下來的人偷講的；run.tip17＝{pos, id, who}）：guestDef 寫成他的招牌（sig），開打第一手照實放那一張
  const tipLive = (run, pos) => (v17On(run) && isPlain(run.tip17) && run.tip17.pos === pos && typeof run.tip17.id === 'string' ? run.tip17 : null);

  // ---- 補給（sup）：每打完一位，店裡多兩樣；兩樣都能拿，換下一位就收走 ----
  //   run.sup17＝{ pos, L:[{k, st 0 還沒｜1 拋到一半｜2 拿了, got? 拿到什麼, d? 拆內袋的那張, o? 借哪三張, id?/a?/n?/add? 正在拋的}], h:[最近出過的幾種] }
  function lend17(run, content) {
    const no = new Set([].concat(run.bag, isPlain(run.wall16) ? run.wall16.L : [], [run.bossCard, run.aceId, (content.aces || {})[run.ace]], isPlain(run.lock17) && run.lock17.id ? [run.lock17.id] : []).filter(Boolean)), P = wallPool(content).filter(id => !no.has(id));
    return ATTRS.map(a => evMix(P.filter(id => topAttr(cardOf(content, id)) === a), s => v17H(run, s), 'lend')[0]).filter(Boolean);
  }
  // 這一樣現在能不能拿、拿了會怎樣（只讀）：null＝現在沒有東西可以給
  function supInfo(run, content, e) {
    const N = run.v17.sup, held = held17(run), src = src17(run, run), eff = src.bag, cd = condOn(run) && !!run.cond.k.v15, X = nxOf(run) || {};
    const mid = isPlain(run.sup17) && Array.isArray(run.sup17.L) ? run.sup17.L.filter(x => x && x !== e && x.k === 'polish' && x.st === 1).map(x => x.id) : [];   // 拋到一半的那張：拋完（或停手）之前別的補給不能動它
    const own = () => run.bag.filter(id => own17(run, content, id) && !held.includes(id) && !mid.includes(id)), h = id => condPeek(run, id).h, gr = n => run.cond.k.grades[condIdx(run.cond.k, n)].k, pk = id => peak(raw17(run, content, id));
    switch (e.k) {
      case 'tea': { const n = Math.min(N.tea.hp, run.maxHp - run.hp); return n > 0 ? { hp: n, up: N.tea.up } : null; }
      case 'pocket': return run.pk17 ? null : { o: PK_K.slice(), price: N.pocket.price, can: run.money >= N.pocket.price, brush: N.pocket.brush };
      case 'sleeve': {
        if (!cd) return null; const L = own().filter(id => h(id) >= 2 && !slvOf(run, id) && !sealedOf(run, id)), M = L.filter(id => h(id) >= 3), d = L.includes(e.d) ? e.d : evMix(M.length ? M : L, s => v17H(run, s), 'sleeve')[0]; if (!d) return null;
        const ids = run.bag.filter(id => rec17(run, content, id) && id !== d && !held.includes(id) && !mid.includes(id) && !slvOf(run, id)); return ids.length ? { ids, d, n: N.sleeve.n, from: gr(h(d)), to: gr(h(d) - 1) } : null;
      }
      case 'copy': { const p = {}, ids = own().filter(id => !cardOf(content, id).dup && !run.bag.some(x => x !== id && baseId(x) === id)); for (const id of ids) p[id] = priceOf(content, id); return ids.length ? { ids, p } : null; }
      case 'review': { const ids = own().filter(id => pk(id) + N.review.star <= 7); return ids.length && eff.length > CFG.handSize ? { ids, n: N.review.star } : null; }
      case 'reissue': { const ids = own().filter(id => topAttr(raw17(run, content, id)) === 'o'); return ids.length && run.hp > N.reissue.hp + 1 ? { ids, n: N.reissue.star, hp: N.reissue.hp } : null; }
      case 'give': { const ids = own(); return ids.length && eff.length > CFG.handSize && run.bag.length - 1 >= bagFloor(run) ? { ids, max: N.give.max, hp: N.give.hp } : null; }
      case 'polish': {
        if (!cd) return null; const B = N.polish.bust, can = id => h(id) >= 2 && pk(id) + N.polish.star <= 7 && !sealedOf(run, id);
        if (e.id) return run.bag.includes(e.id) ? { id: e.id, a: e.a, n: e.n, add: e.add, max: B.length, more: e.n < B.length && can(e.id), g: gr(h(e.id)), next: h(e.id) >= 2 ? gr(h(e.id) - 1) : null } : null;
        const ids = own().filter(can); return ids.length ? { ids, n: 0, add: 0, max: B.length, more: true, star: N.polish.star } : null;
      }
      case 'rescue': {
        if (!cd) return null; const L = run.cond.lost.filter(x => { const c = cardOf(content, x.id); return c && !c.tier && !run.bag.includes(x.id); }).sort((a, b) => b.pk - a.pk || b.pw - a.pw || b.pos - a.pos).slice(0, 3), s = {};
        for (const x of L) { const c = isPlain(x.plus) ? pressCopy(cardOf(content, x.id), x.plus, pressCap(content)) : cardOf(content, x.id); s[x.id] = { c: star(c, 'c'), o: star(c, 'o'), h: star(c, 'h') }; }
        return L.length ? { ids: L.map(x => x.id), s, g: gr(N.rescue.h) } : null;
      }
      case 'poster': {
        const o = { c: 0, o: 0, h: 0 }; if (isPlain(X.star)) return null;
        for (const id of eff) { const c = wornCard(content, src, id) || cardOf(content, id), p = c ? peak(c) : 7; if (p < 7) for (const a of ATTRS) if (star(c, a) === p) o[a]++; }
        return ATTRS.some(a => o[a] > 0) ? { o, n: N.poster.star, pay: N.poster.pay } : null;
      }
      case 'borrow': {
        if (isPlain(X.lend)) return null; const o = (Array.isArray(e.o) ? e.o : []).filter(id => cardOf(content, id) && !run.bag.includes(id));
        const d = own().filter(id => pk(id) < 7).sort((a, b) => pk(b) - pk(a) || power(raw17(run, content, b)) - power(raw17(run, content, a)) || (a < b ? -1 : 1))[0];
        return o.length && d && eff.length > CFG.handSize ? { o, d } : null;
      }
      case 'decor': { const o = DECOR_K.filter(k => !(isPlain(run.decor17) && run.decor17[k])); return o.length && run.maxHp - N.decor.max >= 8 ? { o, max: N.decor.max, lamp: N.decor.lamp, sofa: N.decor.sofa, neon: N.decor.neon } : null; }
    }
    return null;
  }
  // 抽到了要不要擺出來（買不起、只差 1 點聲望的先不擺）
  const supGood = (run, k, I) => (k === 'tea' ? I.hp >= 2 : k === 'pocket' ? I.can : k === 'copy' ? I.ids.some(id => I.p[id] <= run.money) : true);
  function supNew(run, content, k) {
    const e = { k, st: 0 }; if (k === 'borrow') e.o = lend17(run, content);
    const I = supInfo(run, content, e); if (!I || !supGood(run, k, I)) return null; if (k === 'sleeve') e.d = I.d;
    return e;
  }
  function supRoll(run, content) {
    if (!v17Has(run, 'sup')) return null;
    const O = isPlain(run.sup17) ? run.sup17 : null; if (O && O.pos === run.pos) return O;
    const N = run.v17.sup, was = O && Array.isArray(O.h) && N.gap > 0 ? O.h.slice(-N.gap) : [], at = run.pos - N.from, lead = at >= 0 && run.v16.first === 1 && Array.isArray(N.first[at]) ? N.first[at] : [], n = at < 0 ? 0 : lead.length || N.n, L = [];
    const busy = new Set((isPlain(run.ev16) && run.ev16.pos === run.pos ? run.ev16.L : []).map(e => EV_AT17[e.k]).filter(Boolean));
    const soon = lead.length ? [].concat(...N.first.slice(at + 1).filter(Array.isArray)) : [], mix = evMix(SUP_K.filter(k => !lead.includes(k)), s => v17H(run, 'sup#' + s), 'k');   // 第一趟有一樣擺不出來：先挑後面幾位沒排到的，不然隔一兩位又看到同一種
    for (const k of lead.concat(mix.filter(k => !soon.includes(k)), mix.filter(k => soon.includes(k)))) {
      if (L.length >= n) break; if ((was.includes(k) && !lead.includes(k)) || busy.has(SUP_AT[k])) continue;
      const e = supNew(run, content, k); if (e) { L.push(e); busy.add(SUP_AT[k]); }
    }
    return (run.sup17 = { pos: run.pos, L, h: was.concat(L.map(x => x.k)).slice(-Math.max(1, N.gap)) });
  }
  // 預覽的試玩面板、測試：這一位改成這幾樣 → 擺得出來的有幾樣
  function supPut(run, content, ks) {
    if (!v17Has(run, 'sup')) return 0; const L = [].concat(ks).map(k => (SUP_K.includes(k) ? supNew(run, content, k) : null)).filter(Boolean);
    if (L.length) run.sup17 = { pos: run.pos, L, h: (run.sup17 && run.sup17.h) || [] };
    return L.length;
  }
  // 給畫面（只讀）→ [{ i 第幾樣, k, at 哪一塊, st, got?, …supInfo }]；拿過的留著（got）；現在沒有東西可以給的不列
  function supOf(run, content) {
    if (!v17Has(run, 'sup') || !isPlain(run.sup17) || run.sup17.pos !== run.pos || run.over || run.prologue === 'pending') return [];
    return run.sup17.L.map((e, i) => { const o = { i, k: e.k, at: SUP_AT[e.k], st: e.st }; if (e.st === 2) { if (e.got) o.got = e.got; return o; } const I = supInfo(run, content, e); return I ? Object.assign(o, I) : null; }).filter(Boolean);
  }
  // {w:'sup', i, …}：pocket／decor pick(哪一樣) · sleeve／copy／review／reissue／give／rescue id(哪一張) · polish act:'toss'(id 第一次才要)｜'stop' · poster a(哪一派) · borrow id(借哪一張) · tea 什麼都不用
  function supDo(run, content, ch, effects) {
    const V = isPlain(run.sup17) && run.sup17.pos === run.pos ? run.sup17 : null, e = V && V.L[ch.i]; if (!e) return 'off'; if (e.st === 2) return 'done';
    const N = run.v17.sup, I = supInfo(run, content, e), id = ch.id, has = x => Array.isArray(I.ids) && I.ids.includes(x); if (!I) return 'notNow';
    const end = got => { e.st = 2; e.got = got; x17Stat(run, e.k); effects.push(Object.assign({ x17: 'sup', k: e.k, i: ch.i }, got)); return null; };
    const pay = n => { run.money -= n; run.stats.spent += n; };
    switch (e.k) {
      case 'tea': run.hp += I.hp; nxNew(run).up = I.up; return end({ hp: I.hp, up: I.up });
      case 'pocket': if (!I.o.includes(ch.pick)) return 'badPick'; if (!I.can) return 'noMoney'; pay(I.price); run.pk17 = ch.pick; return end({ pick: ch.pick, spent: I.price });
      case 'sleeve': if (!has(id)) return 'badPick'; if (!isPlain(run.slv17)) run.slv17 = {}; run.slv17[id] = I.n; older17(run, I.d); return end({ id, n: I.n, d: I.d, from: I.from, to: I.to });
      case 'copy': {
        if (!has(id)) return 'badPick'; const p = I.p[id]; if (run.money < p) return 'noMoney';
        let j = 2; while (j <= 9 && (run.bag.includes(id + '~' + j) || condLost(run).includes(id + '~' + j))) j++; if (j > 9) return 'badPick';
        const x = id + '~' + j, pl = plusBare(content, plusOf(run, id)); if (!cardOf(content, x)) return 'badPick';
        gain17(run, content, x, 'buy', p, effects); if (pl) { if (!isPlain(run.plus)) run.plus = {}; run.plus[x] = pl; } return end({ id: x, spent: p });
      }
      case 'review': { if (!has(id)) return 'badPick'; const a = topAttr(raw17(run, content, id)), Y = nxNew(run); star17(run, content, id, { [a]: I.n }); Y.hold = (Array.isArray(Y.hold) ? Y.hold : []).concat(id); return end({ id, a, n: I.n }); }
      case 'reissue': { if (!has(id)) return 'badPick'; const c = raw17(run, content, id), o = star(c, 'o'), to = Math.min(7, o + I.n); star17(run, content, id, { c: to - star(c, 'c'), o: star(c, 'c') - o }); { const q = plusOf(run, id), t = { c: 'o', o: 'c' }; if (q && t[q.press]) q.press = t[q.press]; } run.hp -= I.hp; return end({ id, from: o, to, hp: -I.hp }); }
      case 'give': if (!has(id)) return 'badPick'; drop17(run, content, id, effects); run.maxHp += I.max; { const was = run.hp; run.hp = Math.min(run.maxHp, run.hp + I.hp); return end({ gave: id, max: I.max, hp: run.hp - was }); }
      case 'polish': {
        if (ch.act === 'stop') return e.n > 0 ? end({ id: e.id, a: e.a, add: e.add }) : 'badAct'; if (ch.act !== 'toss') return 'badAct';
        if (!e.id) { if (!has(id)) return 'badPick'; Object.assign(e, { id, a: topAttr(raw17(run, content, id)), n: 0, add: 0 }); } else if (!I.more) return 'badPick';
        const bad = v17H(run, 'polish#' + e.n) < N.polish.bust[e.n], lost = e.add; older17(run, e.id); e.n++; e.st = 1;
        if (bad) { star17(run, content, e.id, { [e.a]: -e.add }); e.add = 0; return end({ id: e.id, a: e.a, add: 0, lost, bust: 1 }); }
        star17(run, content, e.id, { [e.a]: N.polish.star }); e.add += N.polish.star; effects.push({ x17: 'sup', k: 'polish', i: ch.i, id: e.id, a: e.a, add: e.add, n: e.n }); return null;
      }
      case 'rescue': { if (!has(id)) return 'badPick'; gain17(run, content, id, 'back', 0, effects); const q = run.cond.c[id]; q.h = Math.min(run.cond.k.grades[0].at, N.rescue.h); q.w = run.cond.k.caps.length - 1; q.r = 1; delete q.f; return end({ id, g: I.g }); }
      case 'poster': if (!ATTRS.includes(ch.a) || !(I.o[ch.a] > 0)) return 'badPick'; Object.assign(nxNew(run), { star: { [ch.a]: I.n }, pay: I.pay }); return end({ a: ch.a, n: I.n, pay: I.pay });
      case 'borrow': if (!I.o.includes(id)) return 'badPick'; nxNew(run).lend = { id, dep: I.d }; return end({ id, d: I.d });
      case 'decor': if (!I.o.includes(ch.pick)) return 'badPick'; if (!isPlain(run.decor17)) run.decor17 = {}; run.decor17[ch.pick] = 1; run.maxHp -= I.max; run.hp = Math.min(run.hp, run.maxHp); return end({ pick: ch.pick, max: -I.max });
    }
    return 'badAct';
  }
  // 打贏這一位的錢（finishFight）：霓虹燈先加，海報再打折 → {n 最後幾塊, neon, off 海報少給的}
  const decor17 = (run, k) => (v17Has(run, 'sup') && isPlain(run.decor17) && run.decor17[k] ? run.v17.sup.decor[k] : 0);
  function earn17(run, n) { const neon = decor17(run, 'neon'), X = nxOf(run), all = n + neon, h21 = sgOf(run, 'hit'), to = X && rate01(X.pay) ? Math.round(all * X.pay) : all; return h21 > 0 ? { n: to + h21, neon, off: all - to, hit: h21 } : { n: to, neon, off: all - to }; }   // v21 熱門曲：另外多給，海報不扣它
  // 帶進這一場對決的（fightSetup → opts.x17）：檯燈、口袋小物、貓（傳說藏家那一場）→ {…}｜null
  function opts17(run) {
    const o = {}, lamp = decor17(run, 'lamp'), sg = sgOf(run, 'intro'); if (lamp > 0) o.lamp = lamp; if (sg > 0) o.sg = sg;   // sg＝v21 開場曲：第一手多幾星，跟檯燈疊
    if (v17Has(run, 'sup') && PK_K.includes(run.pk17)) { o.pk = { k: run.pk17 }; o.brush = run.v17.sup.pocket.brush; }
    if (classAt(run.pos) === 'boss' && catLv(run) >= 2) o.cat = 1;
    return Object.keys(o).length ? o : null;
  }
  // 開打前畫面：這一場多出來的（只讀）→ { up? 他多幾點聲望, star? {派: 幾星}, pay? 贏了錢剩幾成, lend? {id, dep}, hold? [不能用的], tip? {id, who}, pk?, lamp?, cat? }｜null
  function pre17(run) {
    if (!v17On(run)) return null;
    const X = nxOf(run), T = tipLive(run, run.pos), O = opts17(run) || {}, o = {};
    if (X) { if ((X.up | 0) > 0) o.up = X.up; if (isPlain(X.star)) { o.star = Object.assign({}, X.star); o.pay = X.pay; } if (isPlain(X.sg)) o.sg = Object.assign({}, X.sg); if (isPlain(X.lend)) o.lend = Object.assign({}, X.lend); const H = (X.hold || []).filter(id => run.bag.includes(id)); if (H.length) o.hold = H; }
    if (T) o.tip = { id: T.id, who: T.who };
    if (O.pk) o.pk = O.pk.k; if (O.lamp) o.lamp = O.lamp; if (O.cat) o.cat = 1;
    return Object.keys(o).length ? o : null;
  }
  // 打完一場（finishFight 叫；打贏才給 enemyId）：用掉的口袋小物拿掉；打贏＝記他這一場常出哪一派、下一場才算的收掉（押著的、帶回去聽的回到背包：x.back）
  function fin17(run, duel, enemyId, pos, x) {
    if (!v17On(run)) return;
    const K = duel.p.t17 && duel.p.t17.pk; if (K && K.used) delete run.pk17; if (!enemyId) return;
    const at = { c: 0, o: 0, h: 0 }, B = held17(run); for (const l of duel.log || []) if (l && ATTRS.includes(l.eAttr)) at[l.eAttr]++;
    run.last17 = { pos, id: enemyId, at, top: ATTRS.slice().sort((a, b) => at[b] - at[a])[0] };
    if (x && B.length) x.back = B; delete run.nx17; delete run.tip17;
  }

  // ---- 手下敗將留下來（stay）：這一輪被你打贏的那幾位站在店裡，看你跟傳說藏家打；每個人找他一次 ----
  //   run.stay17＝{ r 第幾輪, L:[{id 誰, pos, k 做什麼, st 0｜2, card? 他那張, p? 賣多少, a? 他剛剛最常出的, got?}] }
  function stayNew(run, content, id, pos) {
    const k = STAY_K[id]; if (k !== 'sell' && k !== 'dare') return {};
    const g = guestDef(run, content, id, pos), SH = shopOf(run), no = new Set([].concat(run.bag, condOut(run), ...Object.values(SH.bins || {}).filter(Array.isArray), SH.bargain || [])), v = x => priceOf(content, x) * 100 + power(cardOf(content, x));
    const L = uniq(g.deck.map(c => c && c.id)).filter(x => { const c = cardOf(content, x); return c && !c.tier && !no.has(x) && priceOf(content, x) > 0; }).sort((a, b) => v(b) - v(a) || (a < b ? -1 : 1)); if (!L.length) return { st: 2 };
    const u = hash01(run.seedKey + '#v17#stay#' + run.runNo + '#' + pos), card = classAt(pos) === 'elite' ? L[0] : L[Math.floor(u * Math.ceil(L.length / 2))], T = isPlain(run.last17) && run.last17.pos === pos ? run.last17.top : null;
    return k === 'sell' ? { card, p: ev50(priceOf(content, card) * run.v17.stay.half) } : { card, a: ATTRS.includes(T) ? T : ATTRS.includes(g.main) ? g.main : deckMain(g.deck, (content.enemies[id] || {}).taste) };
  }
  function stayRoll(run, content) {
    if (!v17Has(run, 'stay')) return;
    const O = isPlain(run.stay17) && run.stay17.r === run.round && Array.isArray(run.stay17.L) ? run.stay17 : (run.stay17 = { r: run.round, L: [] }), p0 = (run.round - 1) * PER_ROUND + 1;
    for (let p = Math.max(p0, run.cpFrom | 0); p < run.pos; p++) { const id = (run.order || [])[p - p0]; if (STAY_K[id] && content.enemies[id] && !O.L.some(x => x.pos === p)) O.L.push(Object.assign({ id, pos: p, k: STAY_K[id], st: 0 }, stayNew(run, content, id, p))); }
  }
  // 這一輪便宜買來的（手下敗將讓的、殺過價的、老闆半價的）：前衛樂迷兩倍收＝剛好原價，轉手就賺 → 他不收。run.low17＝{ r 第幾輪, L:[卡 id] }
  function lowAdd(run, content, id, p) {
    if (!v17Has(run, 'stay') || !(p < (priceOf(content, id) || 0))) return;
    if (!isPlain(run.low17) || run.low17.r !== run.round || !Array.isArray(run.low17.L)) run.low17 = { r: run.round, L: [] };
    if (!run.low17.L.includes(id)) run.low17.L.push(id);
  }
  const low17 = run => (isPlain(run.low17) && run.low17.r === run.round && Array.isArray(run.low17.L) ? run.low17.L.filter(id => run.bag.includes(id)) : []);
  // 給畫面（只讀）→ [{ i, id 誰, pos, k, st, got?, … }]
  function stayOf(run, content) {
    if (!v17Has(run, 'stay') || !isPlain(run.stay17) || run.stay17.r !== run.round || run.over || run.prologue === 'pending') return [];
    const N = run.v17.stay, held = held17(run);
    return run.stay17.L.map((e, i) => {
      const o = { i, id: e.id, pos: e.pos, k: e.k, st: e.st }; if (e.got) o.got = e.got; if (e.st === 2) return o;
      switch (e.k) {
        case 'sell': Object.assign(o, { card: e.card, p: e.p, full: priceOf(content, e.card), cnd: condOffer(run, 'x17', e.card), can: run.money >= e.p, own: run.bag.includes(e.card) }); break;
        case 'tip': o.next = (run.order || [])[run.idx] || null; o.can = !tipLive(run, run.pos) && !!o.next; break;
        case 'wash': o.win = condOn(run) && run.cond.k.v15 && !run.cond.tk ? { wash: 1 } : { cash: evCash(run) }; break;
        case 'dare': Object.assign(o, { card: e.card, a: e.a, lose: N.lose, own: run.bag.includes(e.card), can: run.hp > N.lose }); break;
        case 'buy': o.no = low17(run); o.ids = evGive(run, content).filter(id => !held.includes(id) && !o.no.includes(id)); o.earn = {}; for (const id of o.ids) o.earn[id] = sellCore(run, content, id).earn * N.buy; break;
        case 'sign': o.ids = v8On(run, 'tag') ? run.bag.filter(id => own17(run, content, id) && !held.includes(id) && tagOf(run, id) !== 'sign') : []; break;
      }
      return o;
    });
  }
  // {w:'stay', i, …}：sell act:'buy' · tip · wash · dare a(你出哪一派) · buy id · sign id
  function stayDo(run, content, ch, effects, enter) {
    const V = stayOf(run, content).find(x => x.i === ch.i), e = V && run.stay17.L[ch.i]; if (!e) return 'off'; if (e.st === 2) return 'done';
    const N = run.v17.stay, id = ch.id, end = got => { e.st = 2; e.got = got; x17Stat(run, 'stay_' + e.k); effects.push(Object.assign({ x17: 'stay', k: e.k, i: ch.i, who: e.id }, got)); return null; }, cash = n => { run.money += n; run.stats.earned += n; return { cash: n }; };
    switch (e.k) {
      case 'sell': if (V.own) return 'owned'; if (!V.can) return 'noMoney'; gain17(run, content, e.card, 'drop', e.p, effects, enter); lowAdd(run, content, e.card, e.p); run.stats.bought.push(e.card); return end({ id: e.card, spent: e.p });
      case 'tip': {
        if (!V.can) return 'notNow'; const D = uniq(guestDef(run, content, V.next, run.pos).deck.map(c => c && c.id).filter(x => cardOf(content, x) && !cardOf(content, x).tier)), x = ev16Pick(D, v17H(run, 'tip')); if (!x) return 'notNow';
        run.tip17 = { pos: run.pos, id: x, who: e.id }; return end({ id: x, next: V.next });
      }
      case 'wash': if (V.win.wash) { run.cond.tk = 1; return end({ wash: 1 }); } return end(cash(V.win.cash));
      case 'dare': {
        if (!ATTRS.includes(ch.a)) return 'badPick'; if (V.own) return 'owned'; if (!V.can) return 'notNow';
        const u = hash01(run.seedKey + '#v17#dare#' + run.runNo + '#' + e.pos), o = ATTRS.filter(a => a !== e.a), a = u < N.keep ? e.a : o[u < N.keep + (1 - N.keep) / 2 ? 0 : 1];
        if (beats(ch.a, a)) { gain17(run, content, e.card, 'drop', 0, effects, enter); return end({ win: 1, a, you: ch.a, id: e.card }); }
        if (ch.a === a) return end({ tie: 1, a, you: ch.a });
        { const was = run.hp; run.hp = Math.max(1, run.hp - N.lose); return end({ lose: 1, a, you: ch.a, hp: run.hp - was }); }
      }
      case 'buy': { if (!V.ids.includes(id)) return 'badPick'; const q = sellCore(run, content, id); if (!q.ok) return q.error; q.earn *= N.buy; applySell(run, content, id, q, effects); return end({ sold: id, cash: q.earn }); }
      case 'sign': { if (!V.ids.includes(id)) return 'badPick'; const t = tagSet(run, content, id, 'sign'); if (!t.ok) return t.error; effects.push({ tagCard: id, k: 'sign' }); return end({ sign: id }); }
    }
    return 'badAct';
  }

  // ---- 三張換一張（tri）：一樣星數的三張 → 一張多 1 星的；哪一派占多數就換到哪一派，三派各一張＝老闆挑。兩位客人之間一次（run.tri17＝{pos, gave, id}）----
  const tri17At = (run, content, id) => { const c = wornCard(content, run, id) || cardOf(content, id); return { n: peak(c), a: topAttr(c) }; };
  function triOf(run, content) {
    if (!v17Has(run, 'tri') || run.over || run.prologue === 'pending') return null;
    const N = run.v17.tri, held = held17(run), by = {}, D = isPlain(run.tri17) && run.tri17.pos === run.pos ? run.tri17 : null;
    for (const id of run.bag) { if (!own17(run, content, id) || held.includes(id) || tagHas(tagOf(run, id), 'promo')) continue; const n = tri17At(run, content, id).n; if (n >= N.from && n <= N.to) (by[n] || (by[n] = [])).push(id); }
    const room = run.bag.length - 2 >= bagFloor(run) && src17(run, run).bag.length - 2 >= CFG.handSize, o = { by, room, can: !D && room && Object.keys(by).some(n => by[n].length >= 3), left: Math.max(0, bagKeep(run) + 2 - run.bag.length) };
    if (D) o.got = { id: D.id, gave: D.gave }; return o;
  }
  // 這三張會換到什麼（只讀）→ {n 幾星, a 哪一派｜null＝老闆挑}｜null
  function triLook(run, content, ids) {
    const T = triOf(run, content); if (!T || !T.can || !Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3) return null;
    const n = Object.keys(T.by).find(k => ids.every(id => T.by[k].includes(id))); if (!n) return null;
    const A = ids.map(id => tri17At(run, content, id).a), a = ATTRS.find(x => A.filter(y => y === x).length >= 2) || null; return { n: +n + 1, a };
  }
  function triDo(run, content, ch, effects, enter) {
    const Q = triLook(run, content, ch.ids); if (!Q) return 'badPick';
    const a = Q.a || ATTRS[Math.floor(v17H(run, 'tri#a') * 3) % 3], u = v17H(run, 'tri#' + ch.ids.slice().sort().join('+')), id = evNew(run, content, c => peak(c) === Q.n && topAttr(c) === a, u) || evNew(run, content, c => peak(c) === Q.n, u); if (!id) return 'notNow';
    for (const x of ch.ids) drop17(run, content, x, effects);
    gain17(run, content, id, 'drop', 0, effects, enter); run.tri17 = { pos: run.pos, gave: ch.ids.slice(), id }; x17Stat(run, 'tri'); effects.push({ x17: 'tri', id, gave: ch.ids.slice() }); return null;
  }

  // ---- 鎖起來的櫃子（lock）：一張頂點名盤、三位數的鎖。每打贏這一輪的一位多一個提示（一張唱片年份的最後一個數字，店裡翻得到）；傳說藏家來之前打開就是你的。這一輪打不到三位（從中繼點開局的頭一輪）＝沒有櫃子 ----
  //   run.lock17＝{ r 第幾輪, id 櫃子裡那張｜null（這一輪是空的）, code:[三個數字], q:[{id, b 哪一箱｜null＝你背包裡}｜{d 直接寫}], saw:[看過年份了沒], open, n 開過幾次, next 第幾輪起才又有 }
  const from17 = run => Math.max((run.round - 1) * PER_ROUND + 1, run.cpFrom | 0);          // 這一輪從第幾位開始打（中繼點開的一趟：前面那幾位沒打過）
  const lockN = run => Math.max(0, Math.min(3, (run.pos | 0) - from17(run)));
  function lockRoll(run, content) {
    if (!v17Has(run, 'lock') || !wallOn(run)) { if ('lock17' in run) delete run.lock17; return; }
    const N = run.v17.lock, O = isPlain(run.lock17) ? run.lock17 : null;
    if (!O || O.r !== run.round) {
      const n = O ? O.n | 0 : 0, next = O ? (O.open ? O.r + N.rest + 1 : O.next | 0) : 0, h = s => hash01(run.seedKey + '#v17#lock#' + run.runNo + '#' + run.round + '#' + s);
      const no = [].concat(run.bag, run.wall16.L, [run.bossCard, run.aceId, (content.aces || {})[run.ace]]), P = run.round < (run.v16.first === 1 ? N.fromNew : N.from) || run.round < next || run.round * PER_ROUND - from17(run) < 3 ? [] : wallPool(content).filter(id => !no.includes(id));
      run.lock17 = P.length ? { r: run.round, id: evMix(P, h, 'id')[0], code: [0, 1, 2].map(i => Math.floor(h('d' + i) * 10) % 10), q: [], saw: [0, 0, 0], open: 0, n, next: 0 } : { r: run.round, id: null, n, next };
    }
    const L = run.lock17; if (!L.id || L.open) return;
    const B = (shopOf(run).bins) || {}, on = {}, yr = id => { const c = cardOf(content, id), y = c && (c.year | 0); return y > 0 ? y % 10 : -1; }; for (const b of EV_BINS.concat(Object.keys(B).filter(b => !EV_BINS.includes(b) && b !== WALL_BIN).sort())) for (const id of Array.isArray(B[b]) ? B[b] : []) if (!on[id]) on[id] = b;
    for (let i = 0; i < lockN(run); i++) {
      const q = L.q[i]; if (L.saw[i] || (q && (q.d != null || on[q.id] || run.bag.includes(q.id)))) { if (q && q.id) q.b = on[q.id] || null; continue; }
      const used = L.q.filter(Boolean).map(x => x.id), fit = ids => evMix(ids.filter(id => yr(id) === L.code[i] && !used.includes(id)), s => v17H(run, s), 'lock' + i)[0], x = fit(Object.keys(on).filter(id => EV_BINS.includes(on[id]))) || fit(Object.keys(on)) || fit(run.bag.filter(id => rec17(run, content, id)));
      L.q[i] = x ? { id: x, b: on[x] || null } : { d: L.code[i] };
    }
  }
  // 每選完一樣（chooseLu）：提示的那張已經不在店裡、也不在背包＝那一碼直接寫著（lockOf），記成看過了；不然重新整理會換一張，已經看到的數字又不見
  function lockGone(run) {
    const L = v17Has(run, 'lock') && isPlain(run.lock17) && run.lock17.r === run.round && run.lock17.id && !run.lock17.open ? run.lock17 : null; if (!L) return;
    const B = (shopOf(run).bins) || {}; for (let i = 0; i < lockN(run); i++) { const q = L.q[i]; if (q && q.id && !L.saw[i] && !run.bag.includes(q.id) && !Object.keys(B).some(b => b !== WALL_BIN && Array.isArray(B[b]) && B[b].includes(q.id))) L.saw[i] = 1; }
  }
  // 給畫面（只讀）→ { id 櫃子裡那張, open, q:[{id, b, d? 看過了＝數字}｜{d}｜null 還沒有這一碼] }｜null（這一輪沒有）
  function lockOf(run) {
    const L = v17Has(run, 'lock') && isPlain(run.lock17) && run.lock17.r === run.round && !run.over && run.prologue !== 'pending' ? run.lock17 : null; if (!L || !L.id) return null;
    const B = (shopOf(run).bins) || {}, at = id => Object.keys(B).find(b => b !== WALL_BIN && Array.isArray(B[b]) && B[b].includes(id)) || null;   // 現在在哪一箱（買走、換架都會動）；不在架上也不在背包＝直接寫數字
    return { id: L.id, open: !!L.open, n: lockN(run), q: [0, 1, 2].map(i => { const q = L.q[i]; if (!q || i >= lockN(run)) return null; if (q.d != null) return { d: q.d }; const b = at(q.id), in_ = run.bag.includes(q.id); return Object.assign({ id: q.id, b, bag: in_ ? 1 : 0 }, L.saw[i] || (!b && !in_) ? { d: L.code[i] } : {}); }) };
  }
  // {w:'lock', act:'saw', id 看了哪一張的資料}｜{act:'open', code:[三個數字]}
  function lockDo(run, content, ch, effects) {
    const L = lockOf(run) ? run.lock17 : null; if (!L) return 'off'; if (L.open) return 'done';
    if (ch.act === 'saw') { const i = L.q.findIndex((q, k) => q && q.id === ch.id && !L.saw[k]); if (i < 0) return 'badPick'; L.saw[i] = 1; effects.push({ x17: 'lock', saw: i, d: L.code[i] }); return null; }
    if (ch.act !== 'open') return 'badAct'; if (!Array.isArray(ch.code) || ch.code.length !== 3 || !ch.code.every((d, i) => d === L.code[i])) return 'badCode';
    run.wall16.got[L.id] = run.v17.lock.paid; L.open = 1; L.n = (L.n | 0) + 1; gain17(run, content, L.id, 'drop', 0, effects); x17Stat(run, 'lock'); effects.push({ x17: 'lock', open: 1, id: L.id }); return null;
  }

  // ---- 把貓養熟（cat）：餵罐罐、梳毛、摸頭，兩位客人之間各一次；太用力牠會生氣，這一次就不理你。多熟（n）跨趟記著，不會掉（畫面存 save.cat17）----
  //   run.cat17＝{ n 0–100, pos, did:{can, brush, pet}, mad, gr 這一輪叼過了, gift {id, r}｜null }。夠熟（第二級）＝傳說藏家那一場，第一次被剋的那一手幫你擋掉（opts17；outcome 最後）
  const catLv = run => (v17Has(run, 'cat') && isPlain(run.cat17) ? run.v17.cat.lv.filter(x => (run.cat17.n | 0) >= x).length : 0);
  const CAT_GIFT = [null, ['common', 'rare'], ['rare', 'uncommon'], ['uncommon', 'epic']];
  function catRoll(run, content) {
    if (!v17Has(run, 'cat')) { if ('cat17' in run) delete run.cat17; return; }
    const K = run.cat17; if (!isPlain(K) || (K.pos === run.pos && isPlain(K.did))) return;   // 沒有＝壞掉的存檔：fix17 照存檔記的多熟補回來，這裡不要先寫成 0
    K.pos = run.pos; K.did = {}; K.mad = 0; const lv = catLv(run), at = 1 + Math.floor(hash01(run.seedKey + '#v17#cat#' + run.runNo + '#' + run.round) * 3);
    if (K.gift && K.gift.r !== run.round) K.gift = null;
    if (lv > 0 && K.gr !== run.round && run.idx >= at) { const id = evNew(run, content, c => CAT_GIFT[lv].includes(rarity(c)), v17H(run, 'cat#id')); K.gr = run.round; if (id) K.gift = { id, r: run.round }; }
  }
  // 給畫面（只讀）→ { n, lv 0–3, at:[三個門檻], did, mad, can 罐罐多少錢, ok 買得起, gift? {id, cnd}, block 傳說藏家那一場會幫你擋 }｜null
  function catOf(run) {
    if (!v17Has(run, 'cat') || !isPlain(run.cat17) || run.over || run.prologue === 'pending') return null; const N = run.v17.cat, K = run.cat17, g = isPlain(K.gift) && !run.bag.includes(K.gift.id) ? K.gift : null;
    const o = { n: K.n | 0, lv: catLv(run), at: N.lv.slice(), did: Object.assign({}, K.did), mad: K.mad ? 1 : 0, can: N.can, ok: run.money >= N.can, block: catLv(run) >= 2 }; if (g) o.gift = { id: g.id, cnd: condOffer(run, 'dig', g.id) }; return o;
  }
  // {w:'cat', act:'can'｜'brush'｜'pet'（畫面做完那個動作才叫）｜'mad'｜'gift'｜'no'（不要牠叼來的）}
  function catDo(run, content, ch, effects, enter) {
    const C = catOf(run), K = run.cat17, N = run.v17.cat, A = ch.act; if (!C) return 'off'; if (!isPlain(K.did)) K.did = {};
    if (A === 'gift' || A === 'no') { if (!C.gift) return 'badAct'; const id = K.gift.id; K.gift = null; if (A === 'no') return null; gain17(run, content, id, 'dig', 0, effects, enter); x17Stat(run, 'catGift'); effects.push({ x17: 'cat', gift: id }); return null; }
    if (K.mad) return 'mad'; if (A === 'mad') { K.mad = 1; effects.push({ x17: 'cat', mad: 1 }); return null; }
    if (!['can', 'brush', 'pet'].includes(A)) return 'badAct'; if (K.did[A]) return 'done'; if (A === 'can') { if (!C.ok) return 'noMoney'; run.money -= N.can; run.stats.spent += N.can; }
    const lv = C.lv; K.did[A] = 1; K.n = Math.min(100, (K.n | 0) + N.up); x17Stat(run, 'cat'); effects.push(Object.assign({ x17: 'cat', act: A, n: K.n }, catLv(run) > lv ? { lv: catLv(run) } : {})); return null;
  }

  // choose {type:'x17', w, …}：錯誤 off（沒有這一樣）｜notNow｜done｜badAct｜badPick｜badCode｜noMoney｜owned｜mad…
  function x17Choose(run, content, ch, enter, effects) {
    const fail = error => ({ ok: false, error, effects: [] }), F = { sup: supDo, stay: stayDo, tri: triDo, lock: lockDo, cat: catDo }[ch.w];
    if (!F || !v17Has(run, ch.w)) return fail('off'); if (!canShop(run)) return fail('notNow');
    const err = F(run, content, ch, effects, enter); return err ? fail(err) : { ok: true, effects };
  }

  // ============================================================================================================================
  // v21 店裡重排多的三樣（店主 2026-12-27「試做後給我看預覽」；規格 dev/v21/SPEC.md；數字、字在 content.v21）：七吋單曲轉架、工作檯、扭蛋機
  //   有 v17 補給的一趟才有（v17Has sup）；不開新快照：存檔裡只多 run.sg21、run.bn21、run.cp21，沒有就當還沒用過。亂數走 v17H 那種雜湊，不碰 run.rng
  // ============================================================================================================================
  const SG_K = ['intro', 'warm', 'hit', 'slow', 'theme'];
  function v21Cfg(content) {
    const c = content && content.v21; if (!isPlain(c) || c.on !== true || !isPlain(c.single) || !isPlain(c.bench) || !isPlain(c.caps)) return null;
    const S = c.single, B = c.bench, G = c.caps;
    return SG_K.every(k => isPlain(S[k]) && nat(S[k].price) && posInt(S[k].n)) && posInt(S.per) && S.per <= SG_K.length && isPlain(B.sleeve) && nat(B.sleeve.price) && posInt(B.sleeve.n) && isPlain(B.flat) && nat(B.flat.price) && (B.flat.bust == null || (Array.isArray(B.flat.bust) && B.flat.bust.length > 0 && B.flat.bust.every(rate01))) &&
      nat(G.price) && posInt(G.max) && rate01(G.wear) && posInt(G.hp) && posInt(G.cash) && posInt(G.cash0) && G.cash0 < G.price && Array.isArray(G.ids) ? c : null;
  }
  const v21On = (run, content) => v17Has(run, 'sup') && !!v21Cfg(content);
  const v21H = (run, s) => hash01(run.seedKey + '#v21#' + s + '#' + run.runNo);
  // 七吋單曲：一輪三張，買一張＝下一場放；一場只放一張。→ { L:[{i, k, a 封面哪一派（主打歌＝加哪一派）, n 多少, price, st 0｜1 買走了}], on 下一場要放的那張 i｜null }
  function singlesOf(run, content) {
    if (!v21On(run, content)) return null;
    const N = v21Cfg(content).single, R = run.round | 0, G = isPlain(run.sg21) && run.sg21.r === R && Array.isArray(run.sg21.got) ? run.sg21.got : [], X = nxOf(run);
    const L = SG_K.slice().sort((a, b) => v21H(run, 'sg#' + R + '#' + a) - v21H(run, 'sg#' + R + '#' + b)).slice(0, N.per), A = ATTRS.slice().sort((a, b) => v21H(run, 'sa#' + R + '#' + a) - v21H(run, 'sa#' + R + '#' + b));
    return { L: L.map((k, i) => ({ i, k, a: A[i % 3], n: N[k].n, price: N[k].price, st: G.includes(i) ? 1 : 0 })), on: X && isPlain(X.sg) ? X.sg.i : null };
  }
  // 工作檯：洗唱片（走原本的 wash）、換新內袋（一位客人一次）、壓平（一位客人一次；下一場不能用）→ { sleeve:{ids, price, n, done}, flat:{ids, price, done, risk? {id: {lv 0 還算穩｜1 有點冒險｜2 很冒險, g 現在, to 壓壞變} }} }；沒有那個規則＝null
  //   壓平會壓壞（店主 2026-12-28；C.v21.bench.flat.bust）：照現在的片況、越舊越容易；壓壞＝降一級（older17）、籤沒貼到、馬上還你。只剩一次的不收（不會壓到報廢）。沒有片況的一趟＝不會壞
  function flatRisk(run, content, id) {
    const B = v21Cfg(content).bench.flat.bust; if (!B || !condOn(run) || !run.cond.k.v15) return null; const K = run.cond.k, h = condPeek(run, id).h, i = condIdx(K, h), p = B[Math.min(i, B.length - 1)];
    return { p, last: h < 2, lv: p <= 0.15 ? 0 : p <= 0.35 ? 1 : 2, g: K.grades[i].k, to: K.grades[condIdx(K, Math.max(1, h - 1))].k };
  }
  function benchOf(run, content) {
    if (!v21On(run, content)) return null;
    const risk = {}, sound = id => { const q = flatRisk(run, content, id); if (!q) return true; if (q.last) return false; risk[id] = { lv: q.lv, g: q.g, to: q.to }; return true; };
    const N = v21Cfg(content).bench, D = isPlain(run.bn21) && run.bn21.pos === run.pos ? run.bn21 : {}, held = held17(run), room = src17(run, run).bag.length > CFG.handSize;
    const mid = isPlain(run.sup17) && Array.isArray(run.sup17.L) ? run.sup17.L.filter(x => x && x.k === 'polish' && x.st === 1).map(x => x.id) : [], ok = id => !held.includes(id) && !mid.includes(id);
    return { sleeve: condOn(run) && run.cond.k.v15 ? { ids: run.bag.filter(id => rec17(run, content, id) && ok(id) && !slvOf(run, id)), price: N.sleeve.price, n: N.sleeve.n, done: !!D.sleeve } : null,
      flat: v8On(run, 'tag') ? { ids: room ? run.bag.filter(id => own17(run, content, id) && ok(id) && !tagOf(run, id) && sound(id)) : [], price: N.flat.price, done: !!D.flat, risk } : null };
  }
  // 扭蛋機：一位客人最多轉幾次 → { price, max, left, can, got 最後一顆 }
  function capsOf(run, content) {
    if (!v21On(run, content)) return null;
    const G = v21Cfg(content).caps, D = isPlain(run.cp21) && run.cp21.pos === run.pos ? run.cp21 : { n: 0 }, left = Math.max(0, G.max - (D.n | 0));
    return { price: G.price, max: G.max, left, can: left > 0 && run.money >= G.price, got: D.got || null };
  }
  // choose {type:'x21', w:'single', i}｜{w:'sleeve'｜'flat', id}｜{w:'caps', have:[衣櫃裡已經有的]}；錯誤碼 off｜notNow｜badPick｜money｜done｜one（這一場已經有一張了）
  function x21Choose(run, content, ch, effects0) {
    const fail = error => ({ ok: false, error, effects: [] }), C1 = v21Cfg(content), effects = effects0; if (!v21On(run, content)) return fail('off'); if (!canShop(run)) return fail('notNow');
    const pay = p => { run.money -= p; run.stats.spent += p; }, ok = o => { effects.push(Object.assign({ x21: ch.w }, o)); x17Stat(run, 'v21_' + ch.w); return { ok: true, effects }; };
    if (ch.w === 'single') {
      const S = singlesOf(run, content), e = S.L[ch.i]; if (!e || !Number.isInteger(ch.i)) return fail('badPick'); if (e.st) return fail('done'); if (S.on != null) return fail('one'); if (run.money < e.price) return fail('money');
      pay(e.price); if (!(isPlain(run.sg21) && run.sg21.r === run.round && Array.isArray(run.sg21.got))) run.sg21 = { r: run.round, got: [] }; run.sg21.got.push(e.i); nxNew(run).sg = { i: e.i, k: e.k, a: e.a, n: e.n };
      return ok({ k: e.k, a: e.a, n: e.n, spend: e.price });
    }
    if (ch.w === 'sleeve' || ch.w === 'flat') {
      const e = benchOf(run, content)[ch.w]; if (!e) return fail('off'); if (e.done) return fail('done'); if (!e.ids.includes(ch.id)) return fail('badPick'); if (run.money < e.price) return fail('money');
      const q = ch.w === 'flat' ? flatRisk(run, content, ch.id) : null, bust = !!q && v21H(run, 'flat#' + run.pos + '#' + ch.id) < q.p;
      if (bust) older17(run, ch.id);
      else if (ch.w === 'flat') { const t = tagSet(run, content, ch.id, 'mint'); if (!t.ok) return fail(t.error); const Y = nxNew(run); Y.hold = (Array.isArray(Y.hold) ? Y.hold : []).concat(ch.id); effects.push({ tagCard: ch.id, k: 'mint' }); }
      else { if (!isPlain(run.slv17)) run.slv17 = {}; run.slv17[ch.id] = e.n; }
      pay(e.price); if (!(isPlain(run.bn21) && run.bn21.pos === run.pos)) run.bn21 = { pos: run.pos }; run.bn21[ch.w] = 1; return ok(Object.assign({ id: ch.id, spend: e.price }, bust ? { bust: 1, g: q.to } : {}));
    }
    if (ch.w === 'caps') {
      const e = capsOf(run, content), G = C1.caps; if (e.left < 1) return fail('done'); if (!e.can) return fail('money');
      const n = G.max - e.left, h = s => v21H(run, 'cp#' + run.pos + '#' + n + '#' + s), have = Array.isArray(ch.have) ? ch.have : [], W = G.ids.filter(id => !have.includes(id)); let got;
      pay(e.price);
      if (W.length && h('w') < G.wear) got = { wear: W[Math.floor(h('id') * W.length) % W.length] };
      else {
        const K = ['cash']; if (!run.pk17) K.push('pk'); if (run.hp < run.maxHp) K.push('hp'); const k = K[Math.floor(h('k') * K.length) % K.length];
        if (k === 'pk') { run.pk17 = PK_K[Math.floor(h('pk') * PK_K.length) % PK_K.length]; got = { pk: run.pk17 }; } else if (k === 'hp') { const was = run.hp; run.hp = Math.min(run.maxHp, run.hp + G.hp); got = { hp: run.hp - was }; } else { const c = W.length ? G.cash : G.cash0; run.money += c; run.stats.earned = (run.stats.earned | 0) + c; got = { cash: c }; }   /* 衣服都轉齊了＝錢比轉一次少，不能拿來賺錢 */
      }
      run.cp21 = { pos: run.pos, n: n + 1, got }; return ok({ got, spend: e.price });
    }
    return fail('badAct');
  }
  // 讀檔整理：形狀不對就拿掉（當還沒用過）；沒有 v17 補給的一趟＝整套拿掉
  function fix21(run) {
    const on = v17Has(run, 'sup'), bad = (k, ok) => { if (k in run && !(on && isPlain(run[k]) && ok(run[k]))) delete run[k]; };
    bad('sg21', V => Number.isInteger(V.r) && Array.isArray(V.got) && V.got.every(nat)); bad('bn21', V => Number.isInteger(V.pos)); bad('cp21', V => Number.isInteger(V.pos) && nat(V.n) && (V.got == null || isPlain(V.got)));
    const X = run.nx17; if (isPlain(X) && 'sg' in X && !(isPlain(X.sg) && SG_K.includes(X.sg.k) && ATTRS.includes(X.sg.a) && nat(X.sg.i) && posInt(X.sg.n))) delete X.sg;
  }
  const sgOf = (run, k) => { const X = nxOf(run); return X && isPlain(X.sg) && X.sg.k === k ? X.sg.n | 0 : 0; };

  // ---- 對決裡的（fightSetup 的 opts.x17 → duel.p.t17＝{ lamp? 第一手多幾星, brush 刷子多幾星, pk? {k 口袋裡那樣, used? 第幾手用的}, cat? 1＝還能幫你擋一次, catN? 第幾手擋的, on? {n 第幾手, add 多幾星, any? 1＝改哪一派都行} }）----
  //   只在主線（序章、切磋沒有）。沒有這一份＝下面每一支都不動。on 只管那一手：加的星直接寫在台上那幾張的拷貝上（c.t17＝原本三個星數），換手、放回背包最底下之前拿掉
  function t17Off(c) { if (!c || !isPlain(c.t17)) return c; const x = Object.assign({}, c); for (const a of ATTRS) if (Number.isInteger(c.t17[a])) x[a] = c.t17[a]; delete x.t17; delete x.m18; delete x.l18; return x; }
  function t17Up(st, c, on) {
    const b = t17Off(c), Y = star18(st, b); if (!on && !Y) return b;
    const x = Object.assign({}, b, { t17: { c: star(b, 'c'), o: star(b, 'o'), h: star(b, 'h') } });
    if (Y) { for (const a of ATTRS) x[a] = Y.s[a]; x.m18 = Y.s; if (Y.L.length) x.l18 = Y.L; }
    if (on) { const top = peak(x), s0 = { c: star(x, 'c'), o: star(x, 'o'), h: star(x, 'h') }; for (const a of ATTRS) { const s = on.any ? top : s0[a]; x[a] = Math.max(s, Math.min(7, s + (on.add | 0))); } }
    return x;
  }
  function t17Sync(st) {
    const P = st.p, T = P.t17; if (!T && !P.t18 && !(P.apexOn && P.apexOn.fetch)) return; if (T && st.n === 1 && (T.lamp | 0) + (T.sg | 0) > 0 && !T.on) T.on = { n: 1, add: (T.lamp | 0) + (T.sg | 0) };
    const on = T && isPlain(T.on) && T.on.n === st.n ? T.on : null; P.hand = P.hand.map(c => (!c ? c : t17Up(st, c, on)));
  }
  // ---- v18 標籤與配件的星數（duel.p.t18＝{ eq? 哪一派, eqN, stand, puck, late, lateFrom, arm }；startDuel 照身上的配件算好）----
  //   換手就重算：台上那幾張的星數直接寫成算完的（卡片上看到幾星就是幾星）。順序：標籤（彩膠先把三派拉平）→ 配件；最少 1、最多 7。→ { s:{c,o,h}, L:[{k, g?, d:{派: 多幾星}}] }｜null（這一場沒有 v18）
  function star18(st, b) {
    const X = st.p.t18 || (st.p.apexOn && st.p.apexOn.fetch ? {} : null); if (!X || !b) return null;
    const k = st.pTag ? st.pTag[b.id] : null, good = tagGood(k), N = x => ((st.v8 && st.v8.tag) || {})[x] || {}, s = { c: star(b, 'c'), o: star(b, 'o'), h: star(b, 'h') }, L = [], z = st.last;
    const put = (id, g, f) => { const d = {}; for (const a of ATTRS) { const v = f(a), w = v > s[a] ? Math.max(s[a], Math.min(FRESH_TOP, v)) : Math.max(Math.min(1, s[a]), v); if (w !== s[a]) { d[a] = w - s[a]; s[a] = w; } } if (Object.keys(d).length) L.push(g ? { k: id, g, d } : { k: id, d }); };
    if (k) {
      if (tagHas(k, 'color')) { const t = Math.max(s.c, s.o, s.h); put('color', 0, () => t); }
      if (tagHas(k, 'pic')) put('pic', 0, a => s[a] + (N('pic').star | 0));
      if (tagHas(k, 'r45') && (st.n === 1 || !good)) put('r45', 0, a => s[a] + (st.n === 1 ? N('r45').star | 0 : -(N('r45').pen | 0)));
      if (tagHas(k, 'lyric') && !good) put('lyric', 0, a => s[a] - (N('lyric').pen | 0));
      if (tagHas(k, 'seal')) put('seal', 0, a => s[a] + (N('seal').star | 0));
    }
    if (X.eq) put('eq', 1, a => s[a] + (a === X.eq ? X.eqN | 0 : 0));
    if (X.stand > 0 && k) put('stand', 1, a => s[a] + X.stand);
    if (X.late > 0 && st.n >= X.lateFrom) put('tube', 1, a => s[a] + X.late);
    if (X.puck > 0 && z && z.n === st.n - 1 && !z.ace) put('puck', 1, a => s[a] + (a === z.pAttr ? X.puck : 0));
    { const O = st.p.apexOn, q = O && O.n === st.n && O.fetch && O.fetch.in === b.id ? (apexOps(st.p.ability.op, st.p.ability.params)[0].params || {}).star | 0 : 0; if (q) put('ace', 2, a => s[a] + q); }   // v188 再見理想：自己挑上來的那張，這一手多幾星（g 2＝名盤加的）
    return { s, L };
  }
  function t18Of(bag, relics) {
    const F = k => (relics || []).reduce((t, g) => t + ((g.fx && g.fx[k]) | 0), 0), X = {}, n = { c: 0, o: 0, h: 0 }, w = { c: 0, o: 0, h: 0 };
    if (F('eqStar') > 0) { for (const c of bag || []) if (c) { n[topAttr(c)]++; for (const a of ATTRS) w[a] += star(c, a); } X.eq = ATTRS.slice().sort((a, b) => n[b] - n[a] || w[b] - w[a])[0]; X.eqN = F('eqStar'); }
    if (F('standStar') > 0) X.stand = F('standStar'); if (F('puck') > 0) X.puck = F('puck'); if (F('lateStar') > 0) { X.late = F('lateStar'); X.lateFrom = Math.max(1, F('lateFrom')); } if (F('arm') > 0) X.arm = 1;
    return X;
  }
  // 附歌詞本：抽上台、他開口了的那一手看得出他有沒有騙人（一張一場一次；同一手只用一張）。P.ly＝{u:{id: 第幾手用的}}
  function lyricStep(st) {
    const P = st.p; if (!P.t18 || !st.pTag || !st.plan || (st.plan.hint.kind || 'one') === 'none') return;
    const c = P.hand.find(x => x && tagHas(st.pTag[x.id], 'lyric') && !(P.ly && P.ly.u[x.id])); if (!c) return;
    (P.ly || (P.ly = { u: {} })).u[c.id] = st.n;
  }
  const lyricOf = st => { const Y = st.p.ly, id = Y && st.plan && !st.over ? Object.keys(Y.u).find(x => Y.u[x] === st.n) : null; return id && (st.plan.hint.kind || 'one') !== 'none' ? { id, lie: lieOf(st.plan.hint, st.plan.attr) } : null; };
  // 口袋小物：pocketOf(duel) → {k, used 第幾手用的｜0, can}｜null · pocketUse(duel) → {t:'pocket', k, n}｜null（用不了）
  //   倒轉：每一手結算之前先把整份對決記下來（duel.rw17，字串）；用了＝回到那一手開始的時候，他要出的不變。打完那一手（連打完整場的那一手也算）到下一次出牌之前都能用
  function pocketOf(st) { const K = st && st.p && isPlain(st.p.t17) ? st.p.t17.pk : null; return K ? { k: K.k, used: K.used | 0, can: !K.used && (K.k === 'rewind' ? typeof st.rw17 === 'string' : !st.over && !!st.plan) } : null; }
  function pocketUse(st) {
    const K = pocketOf(st); if (!K || !K.can) return null;
    if (K.k === 'rewind') { const S = JSON.parse(st.rw17); for (const k of Object.keys(st)) delete st[k]; Object.assign(st, S); st.p.t17.pk.used = st.n; return { t: 'pocket', k: 'rewind', n: st.n }; }
    const T = st.p.t17, on = isPlain(T.on) && T.on.n === st.n ? T.on : (T.on = { n: st.n, add: 0 }); if (K.k === 'brush') on.add = (on.add | 0) + T.brush; else on.any = 1;
    T.pk.used = st.n; t17Sync(st); return { t: 'pocket', k: K.k, n: st.n };
  }

  // ---- 試算（shopPolicy、sim）：一般玩家大概會怎麼拿 ----
  function x17Policy(r, content, o) {
    const out = []; if (!v17On(r)) return out;
    const X = Object.assign({ keep: 1200 }, o && o.x17), no = k => o && Array.isArray(o.x17no) && o.x17no.includes(k), go = ch => { const x = choose(r, content, ch); if (x.ok) out.push(ch); return x.ok; }, pk = id => peak(raw17(r, content, id)), pw = id => power(raw17(r, content, id)), best = ids => ids.slice().sort((a, b) => pk(b) - pk(a) || pw(b) - pw(a) || (a < b ? -1 : 1)), big = classAt(r.pos) !== 'normal';
    const C = catOf(r); if (C && !no('cat')) { if (C.gift) go({ type: 'x17', w: 'cat', act: pk(C.gift.id) >= 4 ? 'gift' : 'no' }); for (const a of ['brush', 'pet', 'can']) if (v17H(r, 'pcat' + a) < 0.7 && (a !== 'can' || r.money > X.keep)) go({ type: 'x17', w: 'cat', act: a }); }
    if (!no('stay')) for (const S of stayOf(r, content)) {
      if (S.st === 2) continue; const ch = { type: 'x17', w: 'stay', i: S.i };
      if (S.k === 'sell') { if (S.can && !S.own && r.money - S.p >= X.keep / 2 && bagGainer(r, content)(S.card) > BAG_EPS) go(ch); }
      else if (S.k === 'tip') { if (S.can && (big || v17H(r, 'ptip' + S.i) < 0.3)) go(ch); }
      else if (S.k === 'wash') go(ch);
      else if (S.k === 'dare') { if (r.hp > 4) go(Object.assign(ch, { a: COUNTER_OF[S.a] })); }
      else if (S.k === 'buy') { const L = S.ids.filter(id => !mkMains(r, content).includes(id)).sort((a, b) => S.earn[b] - S.earn[a]); if (L[0]) go(Object.assign(ch, { id: L[0] })); }
      else if (S.k === 'sign') { const id = v8TagTarget(r, content, S.ids.filter(x => !tagOf(r, x))); if (id) go(Object.assign(ch, { id })); }
    }
    if (!no('lock')) { const L = lockOf(r); if (L && !L.open && L.n === 3 && v17H(r, 'plock') < (o && typeof o.evSkill === 'number' ? Math.max(0.3, o.evSkill) : 0.75)) go({ type: 'x17', w: 'lock', act: 'open', code: r.lock17.code.slice() }); }
    if (!no('tri')) { const T = triOf(r, content); if (T && T.can) for (const n of [4, 3, 2]) { const L = (T.by[n] || []).slice().sort((a, b) => pw(a) - pw(b)); if (L.length < 3) continue; const A = ATTRS.slice().sort((x, y) => L.filter(id => topAttr(raw17(r, content, id)) === y).length - L.filter(id => topAttr(raw17(r, content, id)) === x).length)[0], S = L.filter(id => topAttr(raw17(r, content, id)) === A).concat(L.filter(id => topAttr(raw17(r, content, id)) !== A)); if (go({ type: 'x17', w: 'tri', ids: S.slice(0, 3) })) break; } }
    if (!no('sup')) for (const S of supOf(r, content)) {
      if (S.st === 2 || no(S.k)) continue; const ch = { type: 'x17', w: 'sup', i: S.i }, id = S.ids ? best(S.ids)[0] : null, ok = x => go(Object.assign(ch, x));
      switch (S.k) {
        case 'tea': if (S.hp >= 3) ok({}); break;
        case 'pocket': if (S.can && r.money - S.price >= X.keep) ok({ pick: PK_K[Math.floor(v17H(r, 'ppk') * 3) % 3] }); break;
        case 'sleeve': if (pk(id) > pk(S.d)) ok({ id }); break;
        case 'copy': { const c = best(S.ids.filter(x => r.money - S.p[x] >= X.keep))[0]; if (c && pk(c) >= 5) ok({ id: c }); break; }
        case 'review': if (!big) ok({ id }); break;
        case 'reissue': if (r.hp >= r.maxHp * 0.75) ok({ id }); break;
        case 'give': ok({ id: best(S.ids).pop() }); break;
        case 'polish': { const c = best(S.ids.filter(x => condPeek(r, x).h >= 4))[0]; if (c) { ok({ act: 'toss', id: c }); if (v17H(r, 'ptoss') < 0.4) go({ type: 'x17', w: 'sup', i: S.i, act: 'toss' }); go({ type: 'x17', w: 'sup', i: S.i, act: 'stop' }); } break; }
        case 'rescue': if (Math.max(S.s[S.ids[0]].c, S.s[S.ids[0]].o, S.s[S.ids[0]].h) >= 4) ok({ id: S.ids[0] }); break;
        case 'poster': if (big || r.money > X.keep * 2) ok({ a: ATTRS.slice().sort((a, b) => S.o[b] - S.o[a])[0] }); break;
        case 'borrow': if (big || v17H(r, 'pbor') < 0.5) { const g = guestDef(r, content, r.order[r.idx], r.pos), a = ATTRS.includes(g.main) ? COUNTER_OF[g.main] : null; ok({ id: S.o.find(x => topAttr(cardOf(content, x)) === a) || S.o[0] }); } break;
        case 'decor': ok({ pick: S.o[0] }); break;
      }
    }
    return out;
  }
  // 口袋小物什麼時候用（sim；act＝策略原本要出的那一步）→ true＝用了，重新想一次
  function pocketPolicy(st, act) {
    const K = pocketOf(st); if (!K || !K.can || K.k === 'rewind' || !act || act.ace) return false; const h = st.plan && st.plan.hint; if (!h || !ATTRS.includes(h.attr)) return false;
    const C = COUNTER_OF[h.attr], top = Math.max(0, ...st.p.hand.filter(Boolean).map(c => star(c, C))), any = Math.max(0, ...st.p.hand.filter(Boolean).map(c => peak(c)));
    if (K.k === 'adapter' ? any - top >= 2 : top >= 2 && top <= 5) return !!pocketUse(st);
    return false;
  }
  // 倒轉（sim）：剛打完那一手輸掉整場、或扣了 5 點以上＝倒回去，改出最划算的那一張（他出的不變）→ 要出的那一步｜null
  function rewindPolicy(st) {
    const K = pocketOf(st), l = st.last; if (!K || !K.can || K.k !== 'rewind' || !l || !((st.over && !st.over.win) || (l.toP | 0) >= 5)) return null;
    if (!pocketUse(st)) return null; let b = null, v = -Infinity;
    for (const act of legalActions(st)) { const r = preview(st, act, { attr: l.eAttr, star: l.eStar, ace: !!l.eAce }), x = r ? r.toE - r.toP : -Infinity; if (x > v) { v = x; b = act; } }
    return b;
  }

  // ---- 讀檔 ----
  // v17 上線之前開的一趟（有店裡的「！」、沒有 run.v17）：讀檔時換成現在的（跟 move16 同一種做法）。這一輪打贏過的幾位當場就站在店裡；隨機出現的「貓睡在唱片上」還沒做的拿掉（換成一直都在的貓）
  function move17(run, content, o, cat) {
    const X = o == null || o === false || String(o) === '0' || 'v17' in run || !v16Has(run, 'ev') || run.over ? null : v17Cfg(content), N = X ? v17Snap(X, o) : {}; if (!Object.keys(N).length) return;
    run.v17 = N; if (N.late) N.late.from = Math.max(N.late.from + Math.max(0, (run.cpFrom | 0) - 1), run.pos + N.late.hpEvery);   // 前面那幾位沒有補給可拿：客人再過 hpEvery 位才開始跟著變強
    if (N.cat) { run.cat17 = { n: Math.max(0, Math.min(100, cat | 0)) }; if (isPlain(run.ev16) && Array.isArray(run.ev16.L)) run.ev16.L = run.ev16.L.filter(e => !(e && e.k === 'cat' && e.st === 0)); }
  }
  // v18：改版前開的一趟（有店裡的補給）讀檔時換成現在的；身上已經有的舊配件照樣有效，不再出現而已
  function fix18(run, content, o) {
    if ('v18' in run && !(v17On(run) && v8On(run, 'tag') && isPlain(run.v18) && V18_OK.wall(run.v18.wall || {}) && V18_OK.strip(run.v18.strip || {}) && V18_OK.gear(run.v18.gear || {}))) delete run.v18;
    if ('v18' in run || o == null || o === false || String(o) === '0' || !v17On(run) || !v8On(run, 'tag') || !isPlain(run.v8.tag) || run.over) return;
    const X = v18Cfg(content); if (!X) return; v18Put(run, X); wallRoll(run, content);
    if (run.shop && Array.isArray(run.shop.relics) && run.shop.relics.some(id => !gear18(run, content, id))) run.shop.relics = counterNow(run, content);
  }
  const X17_KEYS = ['v17', 'sup17', 'nx17', 'pk17', 'slv17', 'decor17', 'tip17', 'last17', 'stay17', 'low17', 'tri17', 'lock17', 'cat17', 'ui17'];   // ui17＝畫面自己記的（哪些泡泡看過了；ui.js saw17）
  // 快照先看過（fixLineup 一開始就叫：後面每一段都可能讀它）：整份壞掉＝v17 的東西先拿乾淨，再照改版前的一趟換上現在的；壞一塊＝那一塊拿掉
  function snap17(run) {
    if (!('v17' in run)) return; if (!isPlain(run.v17)) { for (const k of X17_KEYS) delete run[k]; return; }
    for (const k of Object.keys(run.v17)) if (!V17_PARTS.includes(k) || !v17PartOk(k, run.v17[k])) delete run.v17[k];
    if ('nx17' in run && !isPlain(run.nx17)) delete run.nx17;
  }
  // 讀檔整理（fixLineup 叫；要在 fix16 之後）：快照壞一塊＝那一塊拿掉；沒有店裡的「！」的一趟＝整套拿掉；哪一份形狀不對＝那一份拿掉、照同一顆種子重抽
  function fix17(run, content, o, cat) {
    snap17(run); move17(run, content, o, cat); if (!X17_KEYS.some(k => k in run)) return;
    if (!isPlain(run.v17) || !v16Has(run, 'ev')) { for (const k of X17_KEYS) delete run[k]; return; }
    const has = id => typeof id === 'string' && !!cardOf(content, id), bag = id => has(id) && run.bag.includes(id), bad = (k, ok) => { if (k in run && !ok(run[k])) delete run[k]; }, st = e => isPlain(e) && [0, 1, 2].includes(e.st);
    bad('sup17', V => isPlain(V) && Number.isInteger(V.pos) && Array.isArray(V.h) && V.h.every(k => SUP_K.includes(k)) && Array.isArray(V.L) && V.L.every(e => st(e) && SUP_K.includes(e.k) && (e.k !== 'borrow' || (Array.isArray(e.o) && e.o.every(has))) && (e.id == null || (has(e.id) && ATTRS.includes(e.a) && nat(e.n) && nat(e.add)))));
    bad('nx17', X => isPlain(X) && X.pos === run.pos);
    if (run.nx17) { const X = run.nx17; if ('up' in X && !nat(X.up)) delete X.up; if ('star' in X && !(isPlain(X.star) && Object.keys(X.star).every(a => ATTRS.includes(a) && nat(X.star[a])))) delete X.star; if ('pay' in X && !rate01(X.pay)) delete X.pay; if ('lend' in X && !(isPlain(X.lend) && has(X.lend.id) && bag(X.lend.dep))) delete X.lend; if ('hold' in X) { X.hold = Array.isArray(X.hold) ? X.hold.filter(bag) : []; if (!X.hold.length) delete X.hold; } }
    bad('pk17', k => PK_K.includes(k)); bad('tip17', T => isPlain(T) && T.pos === run.pos && has(T.id) && !!content.enemies[T.who]); bad('last17', L => isPlain(L) && Number.isInteger(L.pos) && ATTRS.includes(L.top)); bad('tri17', T => isPlain(T) && Number.isInteger(T.pos) && has(T.id) && Array.isArray(T.gave) && T.gave.every(has));
    if ('slv17' in run) { const S = {}; if (isPlain(run.slv17)) for (const id of Object.keys(run.slv17)) if (bag(id) && posInt(run.slv17[id])) S[id] = Math.min(9, run.slv17[id]); if (Object.keys(S).length) run.slv17 = S; else delete run.slv17; }
    if ('decor17' in run) { const D = {}; if (isPlain(run.decor17)) for (const k of DECOR_K) if (run.decor17[k]) D[k] = 1; if (Object.keys(D).length) run.decor17 = D; else delete run.decor17; }
    bad('stay17', V => isPlain(V) && Number.isInteger(V.r) && Array.isArray(V.L) && V.L.every(e => st(e) && STAY_K[e.id] === e.k && Number.isInteger(e.pos) && (e.st === 2 || e.k !== 'sell' || (has(e.card) && nat(e.p))) && (e.st === 2 || e.k !== 'dare' || (has(e.card) && ATTRS.includes(e.a)))));
    bad('low17', V => isPlain(V) && Number.isInteger(V.r) && Array.isArray(V.L) && V.L.every(has));
    bad('lock17', L => isPlain(L) && Number.isInteger(L.r) && (L.id == null || (has(L.id) && Array.isArray(L.code) && L.code.length === 3 && L.code.every(d => nat(d) && d <= 9) && Array.isArray(L.saw) && Array.isArray(L.q) && L.q.every(q => isPlain(q) && (nat(q.d) || has(q.id))))));
    if ('cat17' in run) { const K = isPlain(run.cat17) ? run.cat17 : (run.cat17 = {}); K.n = nat(K.n) ? Math.min(100, K.n) : Math.max(0, Math.min(100, cat | 0)); if (K.gift && !(isPlain(K.gift) && has(K.gift.id))) K.gift = null; if ('did' in K && !isPlain(K.did)) delete K.did; }
    else if (run.v17.cat) run.cat17 = { n: Math.max(0, Math.min(100, cat | 0)) };
    if (isPlain(run.stats) && 'x17' in run.stats && !isPlain(run.stats.x17)) delete run.stats.x17;
    if (!(isPlain(run.pending) && ['reward', 'level', 'draft'].includes(run.pending.type))) v17Roll(run, content);   // 打到一半、輸了等說情也擲：還在同一位，輸了先回店裡就用得到
  }

  // 這一輪 5 位（來客那排）：{id, pos, cls, hp, atk, def, hasAce, done, cur, title, main}
  //   title＝要顯示的稱號（guestTitle：藏家、跟名字一樣＝null）；main＝主屬性 'c'|'o'|'h'（「常出：冷門」＝C.trial.ui.mainAttr 代入 ZH[main]）
  function roundGuests(run, content) {
    const p = run.pending, beat = !!(p && (p.type === 'reward' || p.type === 'level') && !p.prologue);
    const first = (run.round - 1) * PER_ROUND + 1;
    return (run.order || []).map((id, i) => {
      const pos = first + i, g = guestDef(run, content, id, pos);
      const skip = run.cpFrom > 1 && pos < run.cpFrom;              // 第 C 波：中繼點開局，這一輪在第 N 位之前的那幾位這一趟沒遇到（不算打完）
      const x = { id, pos, cls: classAt(pos), hp: g.hp, atk: g.atk, def: g.def, hasAce: !!g.ace || (classAt(pos) === 'boss' && !!run.bossAce),
        done: !skip && (i < run.idx || (i === run.idx && beat)), cur: i === run.idx, title: g.title || null, main: g.main || null };
      if (skip) x.skip = true;
      if (g.dare) x.dare = g.dare;                                // 第 C 波：接了踢館帖的這一輪（'tough'｜'tank'）
      if (run.fortune && run.fortune.pos === pos) x.fortune = run.fortune;   // 第 C 波：算命看過的這一輪藏家（三色比例＋王牌）
      else if (Array.isArray(run.fortune)) {                       // 第 I 波 I-3a 翻籤：記在這位頭像上的籤（fortune＝第一張，C 波畫面照舊認得）；凶籤 omen
        const fs = run.fortune.filter(f => f && (f.pos === pos || (Array.isArray(f.list) && f.list.some(y => y && y.pos === pos))));
        if (fs.length) { x.fortune = fs[0]; x.fortunes = fs; if (fs.some(f => f.slip === 'omen')) x.omen = true; }
      }
      if (run.drink && run.drink.left > 0 && !x.done && pos >= run.pos && pos < run.pos + (run.drink.left | 0)) x.drink = run.drink.kind;   // 第 I 波 I-3b：這位有那一杯（頭像下畫杯子；剩幾位＝run.drink.left）
      return x;
    });
  }
  // 結算：走到第幾位、最多連贏幾位、收了幾張
  function runSummary(run) {
    const S = run.stats || {};
    return { reached: run.pos | 0, bestStreak: run.bestStreak | 0, taken: run.taken | 0, wins: S.beaten | 0, level: run.level | 0, checkpoints: (run.checkpoints || []).slice(), kept: run.kept || null,
      ...(run.unlock ? { aces: (run.acesWon || []).slice() } : {}),   // 解鎖制：這一趟收的頂點卡（舊 run 不多這個鍵）
      from: run.cpFrom > 1 ? run.cpFrom : 1,                      // 第 C 波：這一趟從第幾位開始（1 或中繼點；save.runs[k].from）
      ...(run.tier > 0 ? { tier: run.tier | 0 } : {}),           // 第 D 波棒三試煉階級（第 0 階不多這個鍵）：save.runs[k].tier、trialRecord
      ...(talBoard(run) ? { board: Object.assign({}, talBoard(run)) } : {}),   // v9 天賦：這一趟帶的板子（{fav, find, kit}；沒帶＝不多這個鍵）：boardRecord 記本命箱的履歷
      lexp: Object.assign({}, run.lexp || {}, { base: lexpBase(run) }) };   // 第 C 波樂歷記帳（C 波只記；D 波一次入帳）：路線分項＋base
  }

  // ---------- 稀有度、價格與時機 ----------
  function rarityScore(card) { return star(card, 'c') + star(card, 'h') + (star(card, 'o') === 5 ? 1 : 0); }
  function rarity(card) {
    if (!card) return null;
    if (TIERS.includes(card.tier) || card.wall) return 'apex';            // wall＝v16 牆上買的那一份（wallCard：不是王牌，還是頂點）
    const s = rarityScore(card);
    return s <= 5 ? 'common' : s === 6 ? 'rare' : s === 7 ? 'uncommon' : s === 8 ? 'epic' : 'legendary';
  }
  // 分類箱（X／Y 契約）：第一個曲風標籤＝genre-tree.json 頂層十類（electronic → elec）；地區台灣一律 tw（地區優先）。new／picks／feature 不看分類
  const GENRE_BIN = { rock: 'rock', jazz: 'jazz', electronic: 'elec', soul: 'soul', hiphop: 'hiphop', classical: 'classical', folk: 'folk', pop: 'pop', world: 'world', blues: 'blues' };
  function categoryOf(card) {
    if (!card) return null;
    if (card.region === 'tw') return 'tw';
    return GENRE_BIN[((card.genres || [])[0]) || ''] || null;
  }
  const cardArg = (content, card) => typeof card === 'string' ? cardOf(content, card) : card;
  // 特價箱的卡＝content.bargain.pool（現在擺的）＋retired（店主 11-16 換下的舊特價箱：舊存檔的包包、這一輪特價箱可能還有）。兩種都照特價算價、都不上架、收音機都不抽
  const bargainIds = content => { const B = (content && content.bargain) || {}; return [].concat(B.pool || [], B.retired || []); };
  const inBargain = (content, id) => bargainIds(content).includes(id);
  // 特價箱每張的價：照最高星 1／2／3 → 100／200／300（序章那次挑三張免費）；峰值 >3 照 3 算
  function bargainPriceOf(content, card) {
    const c = cardArg(content, card);
    if (!c || TIERS.includes(c.tier)) return null;
    const p = econ(content).bargain[Math.max(1, Math.min(3, peak(c)))];
    return p != null ? p : null;
  }
  // 這張在這間店的價：特價箱的照特價（賣回也照它算半價，不會一買一賣賺錢）；其他照稀有度（頂點 8000：表先備好，v4 不上架）
  function priceOf(content, card) {
    const c = cardArg(content, card);
    if (!c) return null;
    if (inBargain(content, c.dup || c.id)) return bargainPriceOf(content, c);
    const p = econ(content).price[rarity(c)];
    return p != null ? p : null;
  }
  // 特價箱裡這一格的價（buyBargain、econ.js 的價籤）：收音機抽的那張照原價（priceOf＝稀有度價 $800–1,200）；
  //   不能用 bargainPriceOf（最高星 >3 一律 $300，賣回卻是 priceOf 的半價 $400–600 → 一買一賣就賺）。其他照特價
  function bargainPriceIn(run, content, id) {
    const R = run && run.shop && run.shop.radio;
    if (R && R.id === id) return priceOf(content, id);
    if (condFind(run) === id) return priceOf(content, id);      // 片況：找回來那張照原價
    return bargainPriceOf(content, id);
  }
  // 收音機轉頻率（v5 第六項第二期）：抽卡池（見檔頭契約）；頻率八格＝content.tunes.order（沒給時用主站 ORDER）
  const TUNE_CELLS = ['calm', 'still', 'languid', 'decay', 'lift', 'crisp', 'boil', 'charge'];
  const tuneCells = content => ((content && content.tunes && Array.isArray(content.tunes.order) && content.tunes.order.length) ? content.tunes.order : TUNE_CELLS);
  function radioPool(run, content, cell) {
    if (!run || !tuneCells(content).includes(cell)) return [];
    const SH = shopOf(run), bag = new Set((run.bag || []).concat(condOut(run)));
    const shelf = new Set([].concat(...Object.values(SH.bins || {}).filter(Array.isArray), SH.bargain || [], bargainIds(content)));
    return radioBase(content, cell).filter(c => !bag.has(c.id) && !shelf.has(c.id)).map(c => c.id);
  }
  // 這一格合規的池子（trialPool ∩ tune ∩ 普通／稀有／獨特，照 trialPool 順序）：快取在 poolInfo（WP2-0）；API._noCache 每次重篩
  function radioBase(content, cell) {
    const keep = c => c.tune === cell && SHELF_RARITY.includes(rarity(c));
    if (API._noCache || !POOL_INFO) return trialPool(content).filter(keep);
    const P = poolInfo(content), k = 'R' + cell;
    let b = P.bk.get(k);
    if (!b) { b = P.pool.filter(keep); P.bk.set(k, b); }
    return b;
  }
  function canRadio(run) { return canShop(run) && !shopOf(run).radio; }
  function relicPrice(content, id) {
    const r = content && content.relics && content.relics[id];
    if (!r) return null;
    return r.price != null ? r.price : econ(content).relicPrice;
  }
  function sellValue(content, x) {
    const p = typeof x === 'string' ? relicPrice(content, x) : priceOf(content, x);
    return p == null ? 0 : Math.floor(p * econ(content).sellRate);
  }
  // 老闆送的不能賣回換錢（FIXLIST 11 追加；第 A 波起櫃檯交還老闆 $0，sellQuote）：這一趟王牌那組的禮物（giftsOf：四張；v6 第 3 段 assist 開著五張）＋王牌本身。別組的禮物卡如果是客人丟的或買的，照舊能賣
  //   run.gifts（從唱片櫃挑牌開局）＝這一趟實際放進包包的那幾張（種子佔掉的不算）；舊的 run 沒有 → 那組四張
  function isGift(run, content, x) {
    const id = x && typeof x === 'object' ? x.id : x;
    if (!run || !id || !content) return false;
    const G = Array.isArray(run.gifts) ? run.gifts : giftsOf(content, run.ace);
    return id === ((content.aces || {})[run.ace]) || G.includes(id);
  }
  // 從唱片櫃帶來的種子不能賣回換錢（店主 11-13 §0 護欄；第 A 波起櫃檯交還老闆 $0，sellQuote）
  function isSeed(run, content, x) {
    const id = x && typeof x === 'object' ? x.id : x;
    return !!(run && id && Array.isArray(run.seeds) && run.seeds.includes(id));
  }
  // 櫃檯賣給老闆（第 A 波 5，店主 11-16「要去櫃檯賣給老闆才能移出包包，也是在局中備戰時發生，就是 Monster Train 的方式」）：
  //   移出包包只有這一條（choose sell）。兩位客人之間（canShop）；包包裡；賣完至少留 5 張（片況的一趟 8 張；bagFloor，'bagMin'）。
  //   一般唱片半價（sellValue；特價箱的照特價算）；老闆送的（isGift）、從唱片櫃帶來的種子（isSeed）也可以交給老闆：老闆收回、$0（reclaim 'gift'｜'seed'）。
  //   回 {ok:true, earn, reclaim:null|'gift'|'seed', found} | {ok:false, error}（不改 run；畫面列「賣給老闆 $400」「交還老闆」用，choose sell 走同一套）
  //   第 C 波（SPEC-C §3.3 sellCore，CRITIQUE 1.5／2.1）：拆成「時機（canShop）＋sellCore（規則）」；撿來的（run.found）賣回 min(半價, $400)＝跟「不收」一樣，found:true
  function sellQuote(run, content, id) {
    if (!canShop(run)) return { ok: false, error: 'notNow' };
    return sellCore(run, content, id);
  }
  // 賣回的規則（不看時機）：櫃檯（sellQuote）、同業調貨與黑膠市集的「賣一張給他」（choose stallAct sell）共用
  function sellCore(run, content, id) {
    if (!run || !Array.isArray(run.bag) || !run.bag.includes(id) || !cardOf(content, id)) return { ok: false, error: 'badSell' };
    if (held17(run).includes(id)) return { ok: false, error: 'held' };   // v17 押著的、給人帶回去聽的：打完下一場才回來
    if (tagOf(run, id) === 'promo') return { ok: false, error: 'promo' };   // v18 見本盤：非賣品
    if (run.bag.length - 1 < bagFloor(run) || (nxOf(run) && src17(run, run).bag.length - 1 < CFG.handSize)) return { ok: false, error: 'bagMin' };
    const reclaim = isSeed(run, content, id) ? 'seed' : isGift(run, content, id) ? 'gift' : null;
    const found = !reclaim && Array.isArray(run.found) && run.found.includes(id), half = wallGot(run, id) ? Math.floor(run.wall16.got[id] * econ(content).sellRate) : sellValue(content, cardOf(content, id));   // v16 牆上的名盤：照你付的那個價算
    const out = { ok: true, earn: reclaim ? 0 : found ? Math.min(half, wcCfg(content).loot.skipCash) : half, reclaim, found };
    if (condOn(run)) {                                             // 片況：有雜音的、洗過的，老闆最多出 sellCap（low＝被這一條壓低了，畫面要講）
      const q = condOf(run, id), cap = Math.max(0, run.cond.k.sellCap | 0); out.cond = q.g;
      if (condWorse(run, id) && out.earn > cap) { out.earn = cap; out.low = true; }
    }
    const tg = tagOf(run, id); if (tg) out.tag = tg; if (out.earn > 0 && !wallGot(run, id) && v18On(run)) { const X = (run.v8.tag || {})[tg] || {}; if (X.sell > 0) out.earn = Math.floor(out.earn * X.sell); }   // v18 未拆封兩倍、標價貼紙一半
    // v8 唱片籤：這張帶的籤（賣掉就沒了；畫面「賣給老闆」那頁照畫）。價錢不因籤改（既有價格不動）
    return out;
  }
  // 賣掉（sellCore 驗過的 q）：扣包包、加錢、記 sold；種子從 run.seeds、送的從 run.gifts、撿來的從 run.found 拿掉（之後再買回來＝買的，照半價）
  function applySell(run, content, id, q, effects) {
    if (q.reclaim === 'gift') {
      if (!Array.isArray(run.gifts)) run.gifts = giftsOf(content, run.ace).filter(x => run.bag.includes(x));   // 舊的 run 沒有這欄：先補上
      if (run.gifts.includes(id)) run.gifts.splice(run.gifts.indexOf(id), 1);
    }
    if (q.reclaim === 'seed' && Array.isArray(run.seeds)) run.seeds.splice(run.seeds.indexOf(id), 1);
    if (q.found) run.found.splice(run.found.indexOf(id), 1);
    if (Array.isArray(run.sellNext)) run.sellNext = run.sellNext.filter(x => x !== id);   // cPolicy takeSell（量「收了拿去賣」）
    run.bag.splice(run.bag.indexOf(id), 1); run.money += q.earn; run.stats.earned += q.earn; run.stats.sold.push(id);
    if (run.stats.c && q.earn > 0) wcAdd(run.stats.c.income, 'sell', q.earn);   // 第 C 波計數（全關時沒有 stats.c，不建）
    effects.push(Object.assign(q.reclaim ? { loseCard: id, earn: 0, reclaim: q.reclaim } : q.found ? { loseCard: id, earn: q.earn, found: true } : { loseCard: id, earn: q.earn }, q.tag ? { tag: q.tag } : {}));
    if (run.tag) tagDrop(run, id);                                 // v8 唱片籤跟著那張走（賣掉就沒了）
  }
  // 自動遊玩挑種子：照最高星（峰值）挑，同星看總星、再看 id（決定性）
  //   max＝這一趟的種子格（第 D 波 talentArgs 的 seedMax；沒給＝CFG.seedMax）
  function seedPolicy(content, ids, n, max) {
    const M = Number.isInteger(max) && max > 0 ? max : CFG.seedMax;
    const k = n == null ? M : Math.max(0, Math.min(M, n | 0));
    return uniq((ids || []).filter(id => canSeed(content, id)))
      .sort((a, b) => peak(cardOf(content, b)) - peak(cardOf(content, a)) || power(cardOf(content, b)) - power(cardOf(content, a)) || (a < b ? -1 : a > b ? 1 : 0))
      .slice(0, k);
  }
  // 一趟留一張（SPEC 從唱片櫃挑牌開局 §1 裁定 6）：候選＝這一趟進過包包的（獎勵、買的、特價箱的）＋客人掉落（獎勵候選，沒拿的也算）；
  //   已經擁有的不列、頂點卡不列。owned 由畫面給（引擎不碰存檔）：函式 id→bool、陣列，或 {id: truthy}（值是物件就看 .own）
  function ownedFn(owned) {
    if (typeof owned === 'function') return owned;
    if (Array.isArray(owned)) return id => owned.includes(id);
    if (owned && typeof owned === 'object') return id => { const v = owned[id]; return !!(v && (typeof v === 'object' ? v.own : v)); };
    return () => false;
  }
  //   第 C 波（SPEC-C §3.4，CRITIQUE 2.6）：買的不算（#s34【已定】「只從抽到或對方掉落的帶走 1 片」）＝(entered − stats.bought) ∪ drops；特價箱開局免費挑的不是買的
  function keepCandidates(run, content, owned) {
    if (!run) return [];
    const has = ownedFn(owned), bought = new Set((run.stats && run.stats.bought) || []);
    if (condOn(run)) for (const id of run.cond.free || []) bought.delete(id);   // 片況：本來不是買的，播壞了花錢買回來＝還是能帶走
    return uniq([].concat((run.entered || []).filter(id => !bought.has(id)), run.drops || [])).filter(id => baseId(id) === id && canSeed(content, id) && !has(id));
  }
  function keepOne(run, content, id, owned) {
    if (!run || !run.over) return { ok: false, error: 'notOver' };
    if (run.kept) return { ok: false, error: 'kept' };
    if (!keepCandidates(run, content, owned).includes(id)) return { ok: false, error: 'notOffered' };
    run.kept = id;
    return { ok: true, effects: [{ keep: id }] };
  }
  // 畫面上的錢：千分位（1200 → '1,200'）。C.shopUi 的字串自己帶 '$'，UI 代入 {n} 時用這個
  function moneyText(n) {
    const v = Math.round(+n || 0), s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (v < 0 ? '-' : '') + s;
  }
  const shopOf = run => run.shop || { bins: {}, relics: [], bargain: [], bargainPicked: false, radio: null };
  // 包包上限（店主 11-16：不限張數，一趟結束 newRun 才重置）。bagCap()＝CFG.bagMax（有限正數）或 Infinity；bagLimited()＝有上限（sim --set bagMax=8 對照）；
  //   bagFull(run)＝有上限而且滿了（不限時永遠 false）。有上限時 choose／runPolicy／shopPolicy 走舊規則那條路（逐字照舊）
  const bagCap = () => (typeof CFG.bagMax === 'number' && CFG.bagMax > 0) ? CFG.bagMax : Infinity;
  const bagLimited = () => Number.isFinite(bagCap());
  const bagFull = run => !!run && Array.isArray(run.bag) && run.bag.length >= bagCap();
  // 賣回之後包包最少留幾張：手牌 5 張要補得滿（CFG.handSize）；本來就不到的（理論上不會：開局 7 張）不能再少
  // 背包最少留幾張（賣、寄賣都擋）：台上固定五張；片況的一趟留 8 張（cond.num.floor）——賣到只剩最強的五張，台上永遠同一批，整包輪流跟片況都碰不到他
  const bagKeep = run => (condOn(run) && run.cond.k.floor > CFG.handSize ? run.cond.k.floor : CFG.handSize);
  const bagFloor = run => Math.min(bagKeep(run), (run.bag || []).length);
  function canShop(run) { return !!run && !run.over && !run.pending && !run.duel && run.prologue !== 'pending' && !!shopOf(run).bargainPicked; }
  // 特價箱免費挑三張：只在第 1 位之前（裁定 4；之後每輪補貨、要買）
  function canBargainPick(run) { return !!run && !shopOf(run).bargainPicked && !run.duel && !run.over && run.pos === (run.cpFrom || 1); }   // 中繼點開局：第 N 位之前
  // 換王牌（店主 11-13）：只在這一趟第 1 位開打之前（序章那一趟：序章打完、領完撿到的那張之後）
  function canSwitchAce(run, content) {
    if (!run || run.over || run.pending || run.duel || run.prologue === 'pending' || run.pos !== (run.cpFrom || 1) || run.fought) return false;   // 中繼點開局：第 N 位開打前（CRITIQUE 1.6）
    return !(content && Number.isInteger(run.retryLeft) && run.retryLeft < trialCfg(content, run.tier).retry);   // 舊的 run：說情用掉了＝打過第 1 位
  }
  // v10（content.v9.ace 開著才有）：同一派的另一張王牌，兩位客人之間都能換——只換 run.aceId，老闆送的、背包、亂數都不動。換派照舊走 switchAce（只有第 1 位開打前）。
  //   有沒有那張（用過王牌贏幾場才給）是存檔的事，畫面擋；引擎只認「這一派名單裡的（或 keep 那張）」
  function canSwapAce(run, content) { const S = assistCfg(content); return !!(S && S.v10) && !!run && !run.over && !run.pending && !run.duel && run.prologue !== 'pending'; }
  function swapAce(run, content, id) {
    const fail = error => ({ ok: false, error, effects: [] });
    if (!canSwapAce(run, content)) return fail('notNow');
    const e = apexEntry(content, id);
    if (!e || e.tier !== run.ace || !cardOf(content, id)) return fail('badAce');
    const cur = apexAceId(run, content);
    if (id === cur) return fail('same');
    run.aceId = id;
    return { ok: true, effects: [{ ace: run.ace, from: run.ace, aceId: id, fromId: cur }] };
  }
  // o.aceId（頂點卡試做）：這一派名單裡的那張；同一派＝只換 run.aceId（送的不動）、換派＝照舊換送的再設 run.aceId。沒給＝照舊（換派時清掉舊的 aceId）
  function switchAce(run, content, tier, o) {
    const fail = error => ({ ok: false, error, effects: [] });
    if (!run || !TIERS.includes(tier) || !cardOf(content, (content.aces || {})[tier])) return fail('badAce');
    const want = o && o.aceId != null ? o.aceId : null, kept = want != null && keptAce(content, tier, want);   // v10：退出名單、以前帶過的那張照樣換得到
    if (want != null && !kept && !apexList(content, tier).some(e => e && e.card === want && cardOf(content, want))) return fail('badAce');
    if (!canSwitchAce(run, content)) return fail('notNow');
    if (run.unlock) {                                          // 解鎖制（店主 11-16）：只能換到已解鎖的派；旗標開只能換擁有的那張
      if (!unlockTiersOf(run, content).includes(tier)) return fail('locked');
      if (want != null && !kept && Array.isArray(run.unlock.apex) && !ownedApexOf(run, content).includes(want)) return fail('notOwned');
    }
    if (tier === run.ace) {
      const cur = apexAceId(run, content);
      if (want == null || want === cur) return fail('same');
      run.aceId = want;
      return { ok: true, effects: [{ ace: tier, from: tier, aceId: want, fromId: cur }] };
    }
    const from = run.ace, G = { hall: giftsOf(content, 'hall'), pearl: giftsOf(content, 'pearl'), heresy: giftsOf(content, 'heresy') };   // v6 第 3 段：assist.gift5 開著＝每派 5 張
    const old = Array.isArray(run.gifts) ? run.gifts : (G[from] || []);
    const slots = run.bag.map((id, k) => old.includes(id) ? k : -1).filter(k => k >= 0);
    const rest = run.bag.filter((id, k) => !slots.includes(k));
    const need = slots.length + (condOn(run) ? run.cond.gs | 0 : 0);   // 片況的一趟：上次換派少給的（那張玩家自己買了，老闆就少送一張），換回來補上；原本來回一趟就永遠少一張
    const next = uniq((G[tier] || []).filter(id => cardOf(content, id) && !rest.includes(id))).slice(0, need);
    const lost = slots.map(k => run.bag[k]);
    let j = 0; const bag = [];
    run.bag.forEach((id, k) => { if (!slots.includes(k)) bag.push(id); else if (j < next.length) bag.push(next[j++]); });   // 原位換；不夠的格子拿掉
    if (condOn(run)) { while (j < next.length) bag.push(next[j++]); if (need > next.length) run.cond.gs = need - next.length; else delete run.cond.gs; }
    const fromId = want != null || run.aceId != null ? apexAceId(run, content) : null;
    const bag0 = run.bag.slice(), lu0 = Array.isArray(run.lineup) ? run.lineup.slice() : null, bn0 = Array.isArray(run.bench) ? run.bench.slice() : [];
    run.bag = bag; run.ace = tier; run.gifts = next.slice();
    // 第 I 波 I-2（合併後修正）：換派換掉的送的牌＝離開包包——跟 choose 包裝層同一個同步（luBagSync：新的進 lineupFresh、走的從上場／替補／rested／耐聽拿掉）；
    //   上場或替補有人被換掉：還在這一趟第 1 位開打前（canSwitchAce）＝整組重挑（lineup null、lineupDue；來客畫面重開上場面板）。上場制／耐聽關著一行不走
    if (lineupOn(run) || wearOn(run) || deckOn(run)) {
      luBagSync(run, content, bag0);
      if (condOn(run)) {                                       // 換來的五張照那一派的片況；換掉的是老闆收回去，不是賣掉：這一趟照樣會進貨（還沒開打，沒播過也沒洗過，不會有「賣掉再買回全新」）
        for (const id of next) condGift(run, content, id);
        run.cond.out = run.cond.out.filter(id => !lost.includes(id));
      }
      if (lineupOn(run) && luRound(run) && (lu0 && lu0.some(id => !bag.includes(id)) || bn0.some(id => !bag.includes(id)))) { run.lineup = null; run.bench = []; run.lineupDue = true; }
    }
    if (run.fac) {                                             // 第 D 波棒二：換派＝本派選項清空（第 1 位開打前，本來就空）；棒三：派樹換新派的（o.facTal＝新派的 treeArgs；沒給＝空）
      run.ace = from; facStart(run, content, -1); run.ace = tier;   // 舊派樹開局給的地下串連（聲望上限 +3）先拿回來
      run.fac = Object.assign({}, run.fac, { picks: {}, tal: facTalOf(content, tier, o && o.facTal) }); delete run.fac.deepAcc;
      facStart(run, content, 1);
    }
    if (want != null) run.aceId = want; else if (run.aceId != null) delete run.aceId;
    run.taken = Math.max(0, (run.taken | 0) + next.length - lost.length);
    if (run.bossAce === tier || !TIERS.includes(run.bossAce)) run.bossAce = bossAceFor(run.seedKey, run.runNo, tier);
    if (run.unlock) run.bossCard = bossCardFor(run, content);   // 解鎖制：試做卡先挑別派的，換派可能換掉這一輪藏家帶的那張
    const SH = run.shop;
    if (SH) {
      if (SH.bins) for (const k of Object.keys(SH.bins)) if (Array.isArray(SH.bins[k])) SH.bins[k] = SH.bins[k].filter(id => !bag.includes(id));
      if (Array.isArray(SH.bargain)) SH.bargain = SH.bargain.filter(id => !bag.includes(id));
    }
    if (run.tag) tagSync(run);                                 // v8 唱片籤：換派換掉的送的牌，籤跟著走
    const effects = [want != null ? { ace: tier, from, aceId: want, fromId } : { ace: tier, from }];
    for (const id of lost) if (!next.includes(id)) effects.push({ loseCard: id });
    for (const id of next) if (!lost.includes(id)) effects.push({ gainCard: id });
    if (v15On(run)) { const w = run.want15; delete run.want15; const n = wantRoll(run, content); if (n && isPlain(w) && [0, 1].includes(w.pick) && (w.pick ? n.r : n.l)) n.pick = w.pick; }   // v15：背包與他的牌單都換了（只在第 1 位開打前）＝重抽，挑過哪一邊照留
    return { ok: true, effects };
  }

  // ============================================================================================================================
  // 第 C 波（SPEC-C；scratchpad v5/wave-c）：戰利品列、藏家寶箱、店內攤位二選一、踢館帖、中繼點開局、新手保底（客人補償在 trialGuest 的 C.trial.guestHpSteps）
  //   決定性：全部用雜湊 hash01(seedKey#runNo#<標籤>)，標籤只看位數（loot#位、chest#位、stall#打完第幾位、stall#after#站#序、…#roll<j>、draft#c<i>），
  //   不碰 run.rng → 對決亂數跟現行同一序列（例外：菁英／藏家那一件配件照舊 pickOne，同一個位置）。說情重打換了 met，戰利品列「沒出過」那格就可能不同（CRITIQUE 2.3）
  //   引擎預設 WAVEC 全關；content.js 的 C.waveC 開（wcCfg 逐層合併：物件逐鍵、陣列整個換）。全關＝跟第 C 波以前逐字相同（sim、engine.test）
  //   一站一件事、做完就存：站的貨在進站時算好存在 pending.cur（重新整理、被切掉回來都一樣）
  // ============================================================================================================================
  const WAVEC = {
    loot: { on: false, n: 3, gold: 0.15, packet: 0.12, packetCash: 0.7, packetLexp: 15, skipCash: 400 },
    chest: { on: false, n: 3, apex: 0.08, gold: 0.30, pity: 5, dareN: 4, dareCash: 5000, skipCash: 400 },
    // 池子（總星門檻＝trialDeck 的下限 fl 加減、夾在 min～cap）：金邊 clamp(fl＋2, 10, 12)、好貨 clamp(fl＋1, 9, 12)、戰力 clamp(fl, 6, 11)；挖寶攤同色不足 colorMin 張就降 1
    pools: { goldPlus: 2, goldMin: 10, goldCap: 12, goodPlus: 1, goodMin: 9, goodCap: 12, powerMin: 6, powerCap: 11, colorMin: 30 },
    stall: {
      on: false,
      weights: { dig: 3, trade: 2, gear: 2, snack: 2, gig: 2, promo: 2, fortune: 1.5, consign: 1, home: 1 },
      unlock: { promo: 10, consign: 15, dare: 30 },               // promo／consign 看 max(最遠紀錄, 剛打完第幾位)；dare 只給解鎖階梯顯示（出不出照 dare.from）
      first: [['dig', 'fortune'], ['warehouse', 'home']],          // 第一趟（每一趟打完第 5 位）固定；後面再接錄音室
      paid: ['trade', 'gear', 'gig'], blue: ['gig', 'promo', 'home'],   // 花錢站每組最多 1 個；四站至少一個藍框（樂歷站）（CRITIQUE 3.1）
      leaveCash: 1000, reroll: 500, skipCash: 400, tradeN: 3, gearN: 2, gearPrice: 3000, snackHp: 3,
      gig: { base: 3000, step: 1000, lexp: 20, keep: 4000 },       // 第 k 張 $3,000＋$1,000×(k−1)，整趟累計；keep＝「買到剩 $4,000」
      promoN: 3, promoLexp: 10, homeLexp: 30, demoLexp: 15, consignRounds: 2,
      market: { cards: 6, gear: 3, bag: { price: 2500, n: 3, apex: 0.06, max: 1 } },
      dare: { from: 30, p: 0.35, tough: { atk: 1 }, tank: { hp: 4 } },   // from 看「這一趟剛打完第幾位」，不看最遠紀錄（CRITIQUE 3.2）
      // v6 第 7 條 挖寶攤盲挑：on＝只能挑一張、挑了才翻；star＝每張背面那色至少幾星（同色那池少於 min 張就把戰力門檻降 1）；est＝策略估值抽幾張樣本。引擎預設關＝逐字照舊
      blind: { on: false, star: 5, min: 12, est: 8 },
      digNames: [                                                  // 攤名＝曲風／地區 ×3（不是篩選）；lit＝店裡對到的箱（shops/dip.json prop id）
        { id: 'jazzTeacher', genres: ['jazz'], lit: ['crate-jazz'] },
        { id: 'bandRoom', genres: ['rock'], lit: ['isl-0a'] },
        { id: 'djAbroad', genres: ['electronic', 'hiphop'], lit: ['isl-0b', 'isl-1b'] },
        { id: 'oldRadio', region: ['tw', 'zh'], lit: ['crate-tw'] },
        { id: 'grandpa', genres: ['pop', 'soul', 'blues'], lit: ['isl-1a', 'winbin'] },
        { id: 'classicalStudy', genres: ['classical'], lit: ['isl-2b'] },
        { id: 'backpacker', genres: ['world'], lit: ['isl-3a'] },
        { id: 'closedShop', lit: [] }],                            // 不加權
      // 第 I 波 I-3a 市集（SPEC-I §6.2；契約 wave-i/build3/CONTRACT.md）：mode 'market'＝一次攤開＋時段＋收攤；'pick'＝C 波二選一（緊急退回）。
      //   fair＝市集的數字（規格寫 market:{…}，stall.market 已經是黑膠特賣那一攤的貨，所以叫 fair）
      mode: 'pick',
      fair: { slots: 3, relaySlots: 4, tiles: 5, slotCash: 300, first: ['dig', 'fortune', 'snack', 'warehouse', 'home'],
        weights: { dig: 3, fortune: 2, snack: 2, gear: 2, trade: 2, gig: 2, promo: 2, consign: 1, home: 1 }, paidMax: 2,
        fortune: { price: [0, 1000, 2000], omen: 0.25, omenAtk: 1, pool: ['boss', 'elite', 'aces', 'top'] },
        drinks: { tea: { hp: 2, price: 0 }, coffee: { def: 1, n: 3, price: 1500 }, sorghum: { atk: 1, n: 2, pen: 1, price: 2000 } }, studioMax: 3,   // 冬瓜茶 +2（I-3a sim 棒；content 註解）
        // 第 I 波 I-3b 市集新攤（content 註解；契約 wave-i/build3b/CONTRACT.md）：newStalls false＝唱片醫生、熱美式／高粱、轉蛋機一個都不讀（＝I-3a 逐字）
        newStalls: false,
        doctor: { w: 2, from: 2, wash: 800, press: 2000, pressMax: 3, acts: 2, star: 1, cap: 5 },
        gacha: { price: [1000, 2000], cells: ['gold', 'cash', 'heal', 'relic', 'bump', 'ouch'], cash: 3000, relicCash: 2000, bumpAtk: 1, ouch: 3 },
        homeLexp: 20 } },   // 市集的店裡唱盤樂歷（newStalls 開著才讀；關著＝stall.homeLexp 30＝I-3a 逐字）：11-27 主線裁定 +30→+20（+30 出現時 96% 去、K1′ 上限 85；+20 85%、W5 對全關 1.00）
    safety: { on: false },
    draft: { k: null, m: null, mLess: 1, mRate: null },           // null＝照公式（SPEC-C §5.6；驗收修正：m＝round(L−1−mLess)，比期望等級少一級。mRate 給了＝舊公式 round(mRate×(L−1))，sim 對照用）
  };
  const LEXP_BASE = { pos: 15, streak: 8 };                        // 基本樂歷＝15×實際打過的位數＋8×最多連贏（D 波入帳時套路線上限用；C 波只記帳）
  function wcMerge(d, v) {
    if (v == null) return d;
    if (typeof v !== 'object' || Array.isArray(v) || !d || typeof d !== 'object' || Array.isArray(d)) return v;
    const o = Object.assign({}, d);
    for (const k of Object.keys(v)) o[k] = wcMerge(d[k], v[k]);
    return o;
  }
  function wcCfg(content) {
    const s = (content && content.waveC) || {}, out = {};
    for (const k of Object.keys(WAVEC)) out[k] = wcMerge(WAVEC[k], s[k]);
    return out;
  }
  // 畫面給引擎的兩個讀存檔函式（CRITIQUE 1.8）：owned(id)→bool（唱片櫃擁有）、tunes()→[最多的兩個頻率格]；呼叫時才讀存檔、不存進 run。
  //   金邊盤、寄賣領回、公關片先扣擁有的；公關片那兩格頻率 ×3。沒設（sim、單元測試）＝不扣、不加權。setCtx(null)＝清掉
  const WC_CTX = { owned: null, tunes: null };
  function setCtx(o) {
    WC_CTX.owned = o && o.owned != null ? ownedFn(o.owned) : null;
    WC_CTX.tunes = o && typeof o.tunes === 'function' ? o.tunes : null;
  }
  const ctxOwned = () => { const f = WC_CTX.owned; return f ? (id => { try { return !!f(id); } catch (_) { return false; } }) : null; };
  function ctxTunes() {
    if (!WC_CTX.tunes) return [];
    try { const t = WC_CTX.tunes(); return Array.isArray(t) ? t.filter(x => typeof x === 'string').slice(0, 2) : []; } catch (_) { return []; }
  }
  // 客人牌組總星下限（trialDeck 的 fl）：min(floorMax, floorBase＋⌊floorRate×位⌋)（第 15 位起 13）
  function floorAt(content, pos, tier) { const K = trialCfg(content, tier).curve.deck; return Math.min(K.floorMax, K.floorBase + Math.floor(K.floorRate * Math.max(1, pos | 0))); }
  const clampN = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  function wcTh(content, pos, kind, tier) {
    const P = wcCfg(content).pools, f = floorAt(content, pos, tier);
    if (kind === 'gold') return clampN(f + P.goldPlus, P.goldMin, P.goldCap);
    if (kind === 'good') return clampN(f + P.goodPlus, P.goodMin, P.goodCap);
    return clampN(f, P.powerMin, P.powerCap);
  }
  // 池子：非頂點、非特價箱、非王牌、總星 ≥ th，id 排序；依 th 快取在 content.cards 上
  const WC_POOL = typeof WeakMap === 'function' ? new WeakMap() : null;
  function wcPool(content, th) {
    const cards = content.cards || {};
    let M = WC_POOL && WC_POOL.get(cards);
    if (!M) { M = new Map(); if (WC_POOL) WC_POOL.set(cards, M); }
    if (M.has(th)) return M.get(th);
    const bg = new Set(bargainIds(content)), aces = new Set(Object.values(content.aces || {}));
    const p = Object.keys(cards).sort().map(id => cards[id]).filter(c => c && !c.tier && !bg.has(c.id) && !aces.has(c.id) && power(c) >= th);
    M.set(th, p); return p;
  }
  // 加權不重複抽 n 張（Efraimidis–Spirakis：ln(u)/w 最大的；u＝hash01(key#id)；同分 id 小的先）。
  //   skip（Set）先扣、soft（id→bool：唱片櫃擁有的）再扣；不夠先放回 soft、再放回 skip（一趟裡不重複：先扣包包和這趟路上出現過的）。
  //   skip.hard（wcSkip 帶的：包包＋這次已抽的）永遠不放回——深處金邊／好貨池（≥12 星 111 張）被 road 用完時，只放回路上出現過的，不給包包已有、同一列重複的
  function wcPick(pool, key, n, skip, wfn, soft) {
    if (!(n > 0)) return [];
    const score = c => Math.log(hash01(key + '#' + c.id) + 1e-12) / (wfn ? Math.max(1e-6, wfn(c)) : 1);
    const better = (a, b) => a.s > b.s || (a.s === b.s && a.id < b.id);
    const top = (arr, x) => { let i = arr.length; while (i > 0 && better(x, arr[i - 1])) i--; if (i < n) { arr.splice(i, 0, x); if (arr.length > n) arr.pop(); } };
    const t0 = [], t1 = [], rest = [];
    for (const c of pool) {
      if (skip && skip.has(c.id)) { if (!(skip.hard && skip.hard.has(c.id))) rest.push(c); continue; }
      const x = { id: c.id, s: score(c) };
      if (soft && soft(c.id)) top(t1, x); else top(t0, x);
    }
    const out = t0.map(x => x.id);
    for (const x of t1) { if (out.length >= n) break; out.push(x.id); }
    if (out.length < n) { const t2 = []; for (const c of rest) top(t2, { id: c.id, s: score(c) }); for (const x of t2) { if (out.length >= n) break; out.push(x.id); } }
    return out;
  }
  const wcKey = (run, s) => run.seedKey + '#' + run.runNo + '#' + s;
  // 一趟裡不重複：包包＋路上出現過的＋extra（這次已抽的）都先扣；.hard＝包包＋extra（wcPick 不夠時也不放回）
  const wcSkip = (run, extra) => { const o = condOut(run), s = new Set([].concat(run.bag || [], run.road || [], extra || [], o)); s.hard = new Set([].concat(run.bag || [], extra || [], o)); return s; };
  function wcRoad(run, ids) {
    if (!Array.isArray(run.road)) run.road = [];
    const S = wcStats(run);
    for (const id of ids) {
      if (!id) continue;
      if (run.pos >= 15) { S.r15++; if (run.road.includes(id)) S.r15d++; }   // N1：第 15 位起路上的盤重複幾張
      if (!run.road.includes(id)) run.road.push(id);
    }
  }
  // 計數（sim、結算頁、上線後記 §15；run.stats.c）
  function wcStats(run) {
    const S = run.stats || (run.stats = {});
    if (!S.c) S.c = { loot: 0, lootTake: 0, lootSkip: 0, lootRelic: 0, gold: 0, goldTake: 0, packet: 0, packetCash: 0, packetLexp: 0,
      chest: 0, chestTake: 0, chestRelic: 0, chestSkip: 0, chestGold: 0, chestApex: 0, chestGoldTake: 0,
      sess: 0, cpSess: 0, offered: {}, picked: {}, leave: 0, spend: {}, income: {}, snackHp: 0, tickets: 0, digTake: 0, digSkip: 0, rerolls: 0,
      tradeBuy: 0, gearBuy: 0, marketBuy: 0, bags: 0, consign: 0, consignGot: 0, dareOffer: 0, dareAccept: 0, dareTough: 0, dareTank: 0, dareWon: 0,
      safety: 0, r15: 0, r15d: 0, src: {} };
    return S.c;
  }
  const wcAdd = (o, k, n) => { o[k] = (o[k] || 0) + n; };
  function lexpAdd(run, src, n) { if (!run.lexp || typeof run.lexp !== 'object') run.lexp = {}; run.lexp[src] = (run.lexp[src] | 0) + n; }
  // 撿來的（戰利品列、寶箱、挖寶攤、老闆的倉庫、寄賣領回、選秀撿盤）：櫃檯／攤位賣回一律 $400（CRITIQUE 2.1）
  function wcFound(run, id) { if (!Array.isArray(run.found)) run.found = []; if (!run.found.includes(id)) run.found.push(id); }
  // 錢的入出（同時記 stats.earned／spent 與 stats.c.income／spend[src]）
  function wcEarn(run, src, n) { if (!(n > 0)) return; run.money += n; run.stats.earned += n; wcAdd(wcStats(run).income, src, n); }
  function wcSpend(run, src, n) { run.money -= n; run.stats.spent += n; wcAdd(wcStats(run).spend, src, n); }
  // 基本樂歷（SPEC-C §2.4、§4.7）：15×實際打過的位數（reached − from ＋ 1）＋8×最多連贏；中繼點開局只算實際打過的
  function lexpBase(run) {
    if (!run) return 0;
    const from = run.cpFrom > 1 ? run.cpFrom : 1;
    return LEXP_BASE.pos * Math.max(0, (run.pos | 0) - from + 1) + LEXP_BASE.streak * (run.bestStreak | 0);
  }

  // ---------- 戰利品列（每打贏一位一般／菁英客人；SPEC-C §3.3）----------
  //   三張蓋牌：他這一場整副牌（e.deckIds 扣頂點卡、包包已有）先放一張這場沒出過的（雜湊最小），再照雜湊補滿；不夠從戰力池補（src 'fill'）。
  //   15% 一張換金邊盤（不換「沒出過」那格、優先最後一格）；12% 紅包：七成酬勞再給一次（當下入帳）、三成樂歷 +15（記帳）
  function lootRow(run, content, duel, met, pos, cls, earn) {
    const L = wcCfg(content).loot, key = wcKey(run, 'loot#' + pos);
    met = met || [];
    const deck = uniq(((duel && duel.e && duel.e.deckIds) || []).filter(id => content.cards[id] && !content.cards[id].tier && !run.bag.includes(id)));
    const h = id => hash01(key + '#d#' + id);
    const unplayed = deck.filter(id => !met.includes(id)).sort((a, b) => h(a) - h(b));
    const cards = [], src = [];
    if (unplayed.length) { cards.push(unplayed[0]); src.push('unplayed'); }
    for (const id of deck.slice().sort((a, b) => h(a) - h(b))) { if (cards.length >= L.n) break; if (!cards.includes(id)) { cards.push(id); src.push(met.includes(id) ? 'played' : 'unplayed'); } }
    if (cards.length < L.n) for (const id of wcPick(wcPool(content, wcTh(content, pos, 'power', run.tier)), key + '#fill', L.n - cards.length, wcSkip(run, cards))) { cards.push(id); src.push('fill'); }
    const gold = [];
    if (cards.length && hash01(key + '#gold') < L.gold + (+run.goldAdd > 0 ? +run.goldAdd : 0)) {   // 第 D 波樂歷：稀有率天賦＋Lv15 階梯（run.goldAdd；只加戰利品列）
      let k = -1; for (let i = cards.length - 1; i >= 0; i--) if (i > 0 || src[i] !== 'unplayed') { k = i; break; }
      if (k < 0) k = cards.length - 1;
      const g = wcPick(wcPool(content, wcTh(content, pos, 'gold', run.tier)), key + '#g', 1, wcSkip(run, cards), null, ctxOwned())[0];
      if (g) { cards[k] = g; src[k] = 'gold'; gold.push(g); }
    }
    let packet = null;
    if (hash01(key + '#packet') < L.packet) packet = hash01(key + '#packetKind') < L.packetCash ? { kind: 'cash', n: earn | 0 } : { kind: 'lexp', n: L.packetLexp };
    const S = wcStats(run); S.loot++; if (gold.length) S.gold++; for (const x of src) wcAdd(S.src, x, 1);
    if (packet) { S.packet++; if (packet.kind === 'cash') { S.packetCash++; wcEarn(run, 'packet', packet.n); } else { S.packetLexp++; lexpAdd(run, 'packet', packet.n); } }
    wcRoad(run, cards.filter((id, i) => src[i] === 'gold' || src[i] === 'fill'));
    return { cards, src, gold, packet };
  }
  // v9 天賦「多看一張」（dev/v9/SPEC.md 3-2；NOTES-TAL；finishFight 在 lootRow 之後叫；lootRow 本身一個字都不動＝engine.test #34 LE5 釘它的原文）：
  //   原本的整列都定了之後（金邊、紅包那兩次雜湊不動），另外多 n 張本命唱片：池子＝nodes.peek.pool 那一級（'power' 戰利品的底／'good' 好貨／'gold' 金邊；沒寫＝'power'）篩本命，
  //   鍵＝同一列的鍵尾加 #fav；那一級沒有本命唱片＝往下一級找（favPick）。排在最後面（不佔「這場沒出過的那一張」的位置）、來源記 'fav'、row.fav＝多的那幾張。
  //   沒帶這一格＝什麼都不做、row 的形狀照舊
  const TAL_PEEK_POOL = ['power', 'good', 'gold'];
  function favLoot(run, content, row, pos) {
    if (!talHas(run, 'peek') || !row || !Array.isArray(row.cards)) return row;
    const n = Math.max(0, v9Num(run, 'tal.nodes.peek.n', 0) | 0), T = talStats(run), lv = v9Get(run, 'tal.nodes.peek.pool', 'power');
    const th0 = wcTh(content, pos, TAL_PEEK_POOL.includes(lv) ? lv : 'power', run.tier), key = wcKey(run, 'loot#' + pos) + '#fav', fav = [];
    //   先挑這一趟路上還沒出現過的（包包、路上、這一列都扣）；都出現過了才放回路上出現過的（包包與這一列永遠不放回）
    for (const base of [[].concat(run.bag || [], run.road || [], row.cards, condOut(run)), [].concat(run.bag || [], row.cards, condOut(run))]) {
      const sk = new Set(base.concat(fav));
      while (fav.length < n) { const id = favPick(run, content, wcPool(content, 0), th0, key, sk); if (!id) break; fav.push(id); sk.add(id); }
    }
    T.lootRows++;
    if (!fav.length) return row;
    for (const id of fav) { row.cards.push(id); row.src.push('fav'); }
    row.fav = fav; T.favLoot += fav.length; wcAdd(wcStats(run).src, 'fav', fav.length); wcRoad(run, fav);
    return row;
  }
  // ---------- 藏家寶箱（每打贏一位藏家）----------
  //   每張：<8% 鎮店盤格（C 波從金邊池抽、src 'apex'；九第二波換成 #s9 抽法）、<38% 金邊盤、其他他的牌（沒出過的先）；
  //   run.chestDry ≥ pity 而且這箱沒擲到 → 第一張改鎮店盤格（跨趟：save.chestDry）；踢館帖那輪撐完：4 張、沒有金邊就最後一張改金邊
  // v7 A3：這幾張裡是他牌單上的、而且星數跟卡池原卡不一樣的 → {id: {c,o,h}}（他打出來那個版本；decks.lootKeep 沒開＝空的）
  function lootKept(run, content, duel, ids) {
    const kept = {};
    if (v7On(run, 'a3') && isPlain(run.v7.decks) && run.v7.decks.lootKeep === true) for (const id of ids) {
      const pb = ((duel && duel.e && duel.e.deckPub) || []).find(x => x && x.id === id), c0 = content.cards[id];
      if (pb && c0 && !pb.tier && ATTRS.some(a => (pb[a] | 0) !== star(c0, a))) kept[id] = { c: pb.c | 0, o: pb.o | 0, h: pb.h | 0 };
    }
    return kept;
  }
  function chestRow(run, content, duel, met, pos, dare) {
    const X = wcCfg(content).chest, key = wcKey(run, 'chest#' + pos);
    met = met || [];
    const n = dare ? X.dareN : X.n;
    const deck = uniq(((duel && duel.e && duel.e.deckIds) || []).filter(id => content.cards[id] && !content.cards[id].tier && !run.bag.includes(id) && !condJust(run).includes(id)));   // 片況：這一場剛播壞的不會又掉一張
    const h = id => hash01(key + '#d#' + id);
    const left = deck.slice().sort((a, b) => (met.includes(a) ? 1 : 0) - (met.includes(b) ? 1 : 0) || h(a) - h(b));   // 沒出過的先
    const kinds = [];
    for (let k = 0; k < n; k++) { const u = hash01(key + '#' + k); kinds.push(u < X.apex ? 'apex' : u < X.apex + X.gold ? 'gold' : 'deck'); }
    if (!kinds.includes('apex') && (run.chestDry | 0) >= X.pity) kinds[0] = 'apex';
    if (dare && !kinds.some(k => k === 'gold' || k === 'apex')) kinds[n - 1] = 'gold';
    // v143（新牌桌那一趟；chest.sure9）：藏家的木箱至少一張好貨，而且至少一張收進背包會變強。原本 24% 的箱子三張全是他的牌、56% 三張都不會讓背包變強——打贏最大隻的反而沒東西挑
    const sure = v9On(run, 'duel.board') && !!X.sure9, GP = sure ? wcPool(content, wcTh(content, pos, 'gold', run.tier)) : null;
    if (sure && !kinds.some(k => k !== 'deck')) kinds[n - 1] = 'gold';
    const cards = [], src = [];
    const golds = wcPick(wcPool(content, wcTh(content, pos, 'gold', run.tier)), key + '#g', kinds.filter(k => k !== 'deck').length, wcSkip(run, deck), null, ctxOwned());
    // 會不會變強＝畫面上的「↑」（bagGain > 0.005；底只算一次）；整池照雜湊順序找第一張，唱片櫃已經有的排後面（跟抽好貨同一條）
    //   R9＝照收下去真的會拿到的版本算：他的牌＝他打出來那個版本、其他＝原卡（不看架上壓過的）
    const R9 = sure ? Object.assign({}, run, { shop: null, pending: { kept: lootKept(run, content, duel, left) } }) : null, base9 = sure ? bagScore(content, run.bag, R9) : 0, up9 = id => bagScore(content, run.bag.concat([id]), R9) - base9 > 0.005;
    const find9 = (P, no) => { const ow = ctxOwned(), sk = wcSkip(run, deck); return P.filter(c => !sk.has(c.id) && !no.includes(c.id)).map(c => ({ id: c.id, o: ow && ow(c.id) ? 1 : 0, h: hash01(key + '#s#' + c.id) })).sort((a, b) => a.o - b.o || a.h - b.h || (a.id < b.id ? -1 : 1)).find(x => up9(x.id)); };
    if (sure && golds.length && !golds.some(up9)) { const x = find9(GP, golds); if (x) golds[golds.length - 1] = x.id; }      // 好貨抽到了、卻都不會變強：最後一張換成同一池裡會變強的
    let gi = 0;
    for (const k of kinds) {
      if (k !== 'deck') { const id = golds[gi++]; if (id) { cards.push(id); src.push(k); continue; } }
      const id = left.find(x => !cards.includes(x));
      if (id) { cards.push(id); src.push(met.includes(id) ? 'played' : 'unplayed'); continue; }
      const f = wcPick(wcPool(content, wcTh(content, pos, 'power', run.tier)), key + '#fill#' + cards.length, 1, wcSkip(run, cards))[0];
      if (f) { cards.push(f); src.push('fill'); }
    }
    if (sure && cards.length && !cards.some(up9)) {      // 背包已經很滿、好貨池（總星 ≥12 只有一百多張）一張都不會變強：看他剩下的那幾張，有就換掉他的牌（都是金邊＝換最後一張金邊；都沒有＝不換）
      //   原本還會再從全店五千多張找一張：864 個木箱一次都沒找到過，手機上卻會讓畫面停 2 秒多（一張一張算會不會變強）＝拿掉；測試 v12-m 照樣拿整池對
      const mine = left.find(id => !cards.includes(id) && up9(id)), x = mine ? { id: mine } : null;
      let i = src.lastIndexOf('played'); if (i < 0) i = src.lastIndexOf('unplayed'); if (i < 0) i = src.lastIndexOf('fill'); if (i < 0) i = src.lastIndexOf('gold');
      if (x && i >= 0) { cards[i] = x.id; src[i] = met.includes(mine) ? 'played' : 'unplayed'; }
    }
    const apexHit = src.includes('apex');
    run.chestDry = apexHit ? 0 : (run.chestDry | 0) + 1;
    const S = wcStats(run); S.chest++; if (src.some(s => s === 'gold' || s === 'apex')) S.chestGold++; if (apexHit) S.chestApex++;
    wcRoad(run, cards.filter((id, i) => src[i] !== 'played' && src[i] !== 'unplayed'));
    return { cards, src, gold: cards.filter((id, i) => src[i] === 'gold' || src[i] === 'apex'), apexSlot: cards.filter((id, i) => src[i] === 'apex') };
  }

  // ---------- 店內攤位二選一（每打完一輪；advance 換輪之後、這一輪第 1 位之前；SPEC-C §3.3、§4.3、§5.3）----------
  const STALL_KINDS = ['dig', 'trade', 'gear', 'snack', 'gig', 'promo', 'fortune', 'consign', 'home'];
  // 這種站開了沒：promo／consign 看 max(開局時的最遠紀錄, 剛打完第幾位)；沒列在 unlock 的一開始就開（dare 這格只給解鎖階梯，出不出照 dare.from）
  function stallUnlocked(run, content, kind, after) {
    const U = wcCfg(content).stall.unlock, far = Math.max((run && run.far0) | 0, after | 0);
    return !(kind in U) || far >= U[kind];
  }
  // 解鎖階梯（局外、看最遠紀錄；標題頁、結算頁一行「店內攤位 2/6｜再走 5 位開錄音室」）：攤位、店裡唱盤（一開始）→ 錄音室（打完第 5 位）→ 公關片 → 寄賣 → 踢館帖
  function stallLadder(content, far) {
    const U = wcCfg(content).stall.unlock, f = Math.max(0, far | 0);
    const steps = [['stall', 0], ['home', 0], ['studio', PER_ROUND], ['promo', U.promo | 0], ['consign', U.consign | 0], ['dare', U.dare | 0]].map(([id, at]) => ({ id, at, open: f >= at }));
    const nx = steps.find(x => !x.open);
    return { n: steps.filter(x => x.open).length, total: steps.length, steps, next: nx ? { id: nx.id, at: nx.at, left: nx.at - f } : null };
  }
  function stallSession(run, content) {
    if (wcCfg(content).stall.mode === 'market') return marketSession(run, content);   // 第 I 波 I-3a 市集（一次攤開＋時段）；'pick'＝下面 C 波逐字
    const ST = wcCfg(content).stall, after = run.pos - 1, key = wcKey(run, 'stall#' + after);
    const cpStart = run.cpFrom > 1 && after === run.cpFrom;   // 中繼點開局那一位打完的攤位不算中繼點攤位（CRITIQUE 4.5）
    const cp = isCheckpoint(after, content) && !cpStart, first = after === PER_ROUND && !(run.cpFrom > 1);
    const PAID = ST.paid || [], BLUE = ST.blue || [];
    let groups;
    if (first) groups = ST.first.map(g => g.slice());
    else {
      const pool = STALL_KINDS.filter(k => (ST.weights[k] || 0) > 0 && stallUnlocked(run, content, k, after)).map(k => ({ id: k, w: ST.weights[k] }));
      // 抽 4 種不重複分兩組；要合「花錢站四站裡 ≤2、四站至少一個藍框」，不合就換鍵重抽（t＝0 跟原型同鍵、最多 40 次）
      let four = null;
      for (let t = 0; t < 40 && !four; t++) {
        const f = wcPick(pool, key + '#kinds' + (t ? '#' + t : ''), 4, null, c => c.w);
        if (f.filter(k => PAID.includes(k)).length <= 2 && (!BLUE.length || f.some(k => BLUE.includes(k)))) four = f;
      }
      if (!four) four = wcPick(pool, key + '#kinds', 4, null, c => c.w);
      groups = [[four[0], four[1]], [four[2], four[3]]].map(g => g.filter(Boolean)).filter(g => g.length);
      // 兩個花錢站分到同一組 → 跟另一組的非花錢站對調（每組 ≤1）
      if (groups[1]) for (const [a, b] of [[0, 1], [1, 0]]) if (groups[a].length === 2 && groups[a].every(k => PAID.includes(k))) {
        const j = groups[b].findIndex(k => !PAID.includes(k));
        if (j >= 0) { const t = groups[a][1]; groups[a][1] = groups[b][j]; groups[b][j] = t; }
      }
      // 踢館帖：一般輪（不是中繼點）、這一趟剛打完 ≥ dare.from、上一次不是上一輪 → 35% 把某一組的第 ② 站換成 dare（被換掉的是唯一的藍框 → 先跟那組第 ① 站對調）
      const D = ST.dare;
      if (!cp && after >= (D.from | 0) && run.dareLast !== after - PER_ROUND && hash01(key + '#dare') < D.p) {
        const g = groups.length > 1 && hash01(key + '#dareSide') >= 0.5 ? 1 : 0;
        if (groups[g].length === 2) {
          if (BLUE.includes(groups[g][1]) && [].concat(...groups).filter(k => BLUE.includes(k)).length === 1) { const t = groups[g][0]; groups[g][0] = groups[g][1]; groups[g][1] = t; }
          groups[g][1] = 'dare'; run.dareLast = after;
          wcStats(run).dareOffer++;
        }
      }
    }
    const post = [];
    if (cp && !first) post.push('market');
    if (first || cp) post.push('studio');
    const pre = run.consign && run.consign.due <= run.round ? ['consignGet'] : [];   // 寄賣到期：選組之前先走到櫃檯領
    const S = wcStats(run); S.sess++; if (cp) S.cpSess++;
    run.pending = { type: 'stall', after, pos: run.pos, cp, first, groups, pick: null, q: pre.slice(), k: 0, post, cur: null, done: [] };
    // 第 I 波 I-2：上場不進攤位 pending（修正棒 11-22；原本多一個鍵 lineup、q 走完停在上場那一步＝舊頁面讀到那一步會無限遞迴）：
    //   攤位照舊收攤，run.lineupDue 還是 true → 來客畫面一進來開上場面板（沒攤位那條同一條路）
    if (pre.length) stallEnter(run, content);
  }
  // 配件池（器材行、市集器材、老闆的倉庫）＝rewards.relicPool ∪ relicShop.pool 扣身上的；minusShop＝再扣這一輪櫃檯在賣的（同一輪兩邊不賣同一件；CRITIQUE 1.9c）
  function wcRelics(run, content, key, n, minusShop) {
    const shop = minusShop ? (shopOf(run).relics || []) : [];
    const rp = uniq([].concat(((content.rewards || {}).relicPool) || [], ((content.relicShop || {}).pool) || [], slotOn(run, content) ? [luCfg(content).slotRelic] : [], g2List(content, 'gear'), add18(run)))   // 第 I 波 I-2：上場制的一趟多一件唱片袋側袋
      .filter(id => relicFree(run, content, id) && !shop.includes(id));   // v7 C1：已有主修＝不出另外兩件
    return rp.map(id => ({ id, s: hash01(key + '#r#' + id) })).sort((a, b) => a.s - b.s || (a.id < b.id ? -1 : 1)).map(x => x.id).slice(0, n);
  }
  const digNameOf = (ST, id) => (ST.digNames || []).find(x => x && x.id === id) || null;
  // 進一站（＝畫面的 stallResume）：照 q[k] 產生這一站的貨存進 pending.cur；q 走完：還沒選組（pick == null，寄賣領完）→ cur＝null、等 stallPick；選過組 → pending＝null
  function stallEnter(run, content) {
    const p = run.pending; if (!p || p.type !== 'stall') return;
    if (p.mode === 'market') return;                              // 第 I 波 I-3a：市集 pending 不走這裡（畫面續玩叫 stallResume 也不動）
    if (p.k >= p.q.length) {                                     // 定稿 CRITIQUE 1.2：選組前（寄賣領完）不結束
      p.cur = null; if (p.pick == null) return;
      run.pending = null; return;                                  // 第 I 波 I-2：上場制那幾輪 lineupDue 還在＝收攤後來客畫面開上場面板
    }
    const kind = p.q[p.k], key = wcKey(run, 'stall#' + p.after + '#' + kind + '#' + p.k);
    p.cur = stallGoods(run, content, kind, key, false);
  }
  // 一站的貨（C 波 stallEnter 抽出來；市集 marketEnter 共用）：mk＝市集（算命翻籤、挖寶 run.digN 張）；false＝C 波逐字
  function stallGoods(run, content, kind, key, mk) {
    const ST = wcCfg(content).stall, pos = run.pos, T = run.tier;
    const cur = { kind, key };
    if (kind === 'dig') {
      const names = ST.digNames || [], nm = names.length ? names[Math.floor(hash01(key + '#name') * names.length) % names.length] : null;
      cur.name = nm ? nm.id : null; cur.lit = nm && Array.isArray(nm.lit) ? nm.lit.slice() : []; cur.rolls = 0;
      if (mk && run.digN > 3) cur.digN = run.digN | 0;            // 第 I 波 I-3a 樂歷 Lv7：挖寶四張選一
      cur.cards = digDeal(run, content, cur, pos);
      if (blindOn(content)) { cur.blind = 1; return cur; }         // v6 盲挑：蓋著的不記進 road（沒翻開＝沒看過；收的那張進包包）
    } else if (kind === 'trade') {
      const pool = wcPool(content, wcTh(content, pos, 'good', T)), skip = wcSkip(run);
      const rare = pool.filter(c => ['epic', 'legendary'].includes(rarity(c)));
      const a = wcPick(rare.length ? rare : pool, key + '#rare', 1, skip);   // 「同業珍品」那格：史詩或傳奇
      cur.rare = a[0] || null;
      cur.cards = a.concat(wcPick(pool, key + '#good', ST.tradeN - a.length, wcSkip(run, a)));
    } else if (kind === 'gear') {
      cur.relics = wcRelics(run, content, key, ST.gearN, true);
      if (mk && nsOn(content)) {                                   // 第 I 波 I-3b 小物攤右半：轉蛋機（一次進攤最多轉 price.length 次）
        const G = ST.fair.gacha || {};
        cur.gacha = { n: 0, price: (Array.isArray(G.price) ? G.price : []).map(x => Math.max(0, x | 0)), last: null };
      }
    } else if (kind === 'doctor' && mk) {                          // 第 I 波 I-3b 唱片醫生（清潔墊）：貨＝run 現在的耐聽與新到的（doctorGoods；進攤、每個動作後重算）
      doctorGoods(run, content, cur);
    } else if (kind === 'warehouse') {
      cur.relics = relicN(run, content) >= CFG.relicMax ? [] : wcRelics(run, content, key, 2, false);
      if (!cur.relics.length) cur.cards = wcPick(wcPool(content, wcTh(content, pos, 'good', T)), key + '#wc', 2, wcSkip(run));   // 配件滿 3 件：改唱片二選一（好貨）
    } else if (kind === 'promo') {
      const tn = ctxTunes();                                       // 唱片櫃最多的兩個頻率 ×3（畫面 setCtx 給；沒設＝不加權）
      cur.cards = wcPick(wcPool(content, 0), key + '#promo', ST.promoN, wcSkip(run), tn.length ? (c => tn.includes(c.tune) ? 3 : 1) : null, ctxOwned());
    } else if (kind === 'fortune' && mk && apOn(run)) {            // v16 鑑定攤
      cur.ap = apGoods(run);
    } else if (kind === 'fortune' && mk) {                         // 第 I 波 I-3a 算命攤翻籤：籤池挑三種（雜湊排序），翻到才算內容（fortuneSlip）
      const FT = ST.fair.fortune || {}, pool = uniq(Array.isArray(FT.pool) ? FT.pool.filter(s => FORTUNE_SLIPS.includes(s) && s !== 'omen') : []);
      cur.order = pool.map(s => ({ s, h: hash01(key + '#slip#' + s) })).sort((a, b) => a.h - b.h || (a.s < b.s ? -1 : 1)).slice(0, 3).map(x => x.s);
      cur.slips = cur.order.map(() => null); cur.n = 0;
      cur.price = cur.order.map((x, i) => (i === 1 && run.fortuneFree > 0) ? 0 : Math.max(0, ((FT.price || [])[i]) | 0));   // 樂歷 Lv6：第 2 張免費
    } else if (kind === 'fortune') {
      const bp = (run.round - 1) * PER_ROUND + PER_ROUND, bid = (run.order || [])[PER_ROUND - 1];
      if (bid) {
        const g = guestDef(run, content, bid, bp), cnt = { c: 0, o: 0, h: 0 };
        for (const c of g.deck) cnt[topAttr(c)]++;
        cur.boss = { pos: bp, id: bid, ratio: cnt, ace: g.ace ? g.ace.id : null };
        run.fortune = cur.boss;
      }
    } else if (kind === 'consignGet') {
      cur.cards = wcPick(wcPool(content, wcTh(content, pos, 'gold', T)), key + '#cg', 3, wcSkip(run), null, ctxOwned());
    } else if (kind === 'market') {
      const M = ST.market;
      cur.cards = wcPick(wcPool(content, wcTh(content, pos, 'good', T)), key + '#mc', M.cards, wcSkip(run));
      cur.relics = wcRelics(run, content, key, M.gear, true);
      cur.bags = 0; cur.bag = null;
    } else if (kind === 'dare') {
      cur.lead = (run.order || [])[0] || null;                    // 門口遞帖的＝這一輪帶頭那位
    } else if (kind === 'snack' && mk) {                           // 第 I 波 I-3a 飲料攤（取代宵夜；I-3a 只有冬瓜茶）
      const DR = ST.fair.drinks || {}, ns = drinkMenu(run, content);
      // 第 I 波 I-3b：熱美式／高粱（newStalls 開著、不是每一趟第一個市集才擺；關著＝I-3a 只有冬瓜茶、形狀逐字）
      cur.drinks = Object.keys(DR).filter(d => DR[d] && typeof DR[d] === 'object' && (d === 'tea' || (ns && DRINK_KINDS.includes(d)))).map(d => d === 'tea' ? teaOf(run, DR[d], content)
        : d === 'coffee' ? { kind: d, def: Math.max(0, DR[d].def | 0), n: Math.max(1, DR[d].n | 0), price: Math.max(0, DR[d].price | 0) }
        : { kind: d, atk: Math.max(0, DR[d].atk | 0), n: Math.max(1, DR[d].n | 0), pen: Math.max(0, DR[d].pen | 0), price: Math.max(0, DR[d].price | 0) });
    } else if (kind === 'studio' && mk) {                          // 錄音室試錄（SPEC-D §3.8；?fac=1 有得試才有 nodes，沒有＝錄 demo）
      const nodes = studioOffer(run, content); if (nodes.length) cur.nodes = nodes;
    }
    wcRoad(run, cur.cards || []);
    return cur;
  }
  // v143 市集那一格寫的「$n 起」：這一攤今晚真的最便宜的那一樣（進攤才抽貨，但抽法是雜湊、先算得出來；在複本上算，不改 run）。同業調貨、黑膠特賣以外的攤＝null
  function stallFrom(run, content, kind) {
    const p = run && run.pending; if (!isMarket(run) || (kind !== 'trade' && kind !== 'market')) return null;
    const ST = wcCfg(content).stall, seen = (p.cur && p.cur.kind === kind ? p.cur : null) || (p.seen || {})[kind] || null;
    const g = seen || stallGoods(JSON.parse(JSON.stringify(run)), content, kind, mkKey(run, p.after, kind), true);
    const L = (g.cards || []).filter(id => !run.bag.includes(id)).map(id => priceOf(content, id));
    if (kind === 'market') { if ((g.relics || []).length) L.push(ST.gearPrice); if (gigRoom(run, content) > 0) L.push(gigPrice(run, content, 1)); if ((g.bags | 0) < ST.market.bag.max) L.push(ST.market.bag.price); }
    const v = L.filter(n => n > 0); return v.length ? Math.min(...v) : null;
  }
  // 挖寶攤三張：背面露顏色（經／冷／硬各一，topAttr；同色不足 colorMin 張就把門檻降 1）；攤名曲風 ×3；15% 一格換金邊盤
  //   v6 盲挑（blindOn）：每張＝背面那色 ≥ blind.star 星（那色那池少於 blind.min 張就降戰力門檻）；路上出現過的只當備用（wcPick 不夠才放回）；金邊那張也要 ≥ star 星（沒有才照金邊池）
  function digDeal(run, content, cur, pos) {
    const W = wcCfg(content), P = W.pools, nm = digNameOf(W.stall, cur.name), key = cur.key + '#roll' + cur.rolls, skip = wcSkip(run);
    const hit = c => !!nm && ((Array.isArray(nm.genres) && (c.genres || []).some(g => nm.genres.includes(g))) || (Array.isArray(nm.region) && nm.region.includes(c.region)));
    const B = blindOn(content) ? W.stall.blind : null, out = [];
    // v143（新牌桌那一趟）：攤名要對得上——「退休老師的爵士櫃」翻出來就是爵士。原本攤名只是權重 ×3，量 480 攤：古典樂迷的書房三張全不是古典 80%、老電台 41%。
    //   那一色 ≥ star 星、對得上攤名、還沒在這趟出現過的有 name9 張以上就從裡面抽（戰力門檻放到最低 3）；不夠＝照舊從整池抽。y9／r9＝攤名自己的年份上限、地區（「西洋老歌」）
    const N9 = v9On(run, 'duel.board') && B && nm && (W.stall.name9 | 0) > 0 ? W.stall.name9 | 0 : 0, hit9 = c => hit(c) && (!nm.y9 || (c.year | 0) <= nm.y9) && (!nm.r9 || c.region === nm.r9);
    const themed = a => { if (!N9) return null; const L = digColorBase(content, 3, a, B.star | 0).filter(c => hit9(c) && !skip.has(c.id) && !run.bag.includes(c.id) && !out.includes(c.id)); return L.length >= N9 ? L : null; };
    for (const a of ATTRS) {
      const T9 = themed(a); if (T9) { const id = wcPick(T9, key + '#' + a, 1, skip)[0]; if (id) { out.push(id); continue; } }
      if (B) { const id = wcPick(digColorPool(run, content, pos, a, out), key + '#' + a, 1, skip, c => (hit(c) ? 3 : 1))[0]; if (id) out.push(id); continue; }
      let th = wcTh(content, pos, 'power', run.tier), pool;
      for (;;) { pool = wcPool(content, th).filter(c => topAttr(c) === a && !skip.has(c.id) && !out.includes(c.id)); if (pool.length >= P.colorMin || th <= 3) break; th--; }
      const id = wcPick(pool, key + '#' + a, 1, null, c => (hit(c) ? 3 : 1))[0];
      if (id) out.push(id);
    }
    for (let j = out.length; j < (cur.digN | 0); j++) {           // 第 I 波 I-3a 樂歷 Lv7（cur.digN 4）：多一張不限色（市集才有；C 波 cur 沒有 digN＝逐字）
      const T9 = themed(null), x9 = T9 ? wcPick(T9, key + '#x' + j, 1, skip)[0] : null; if (x9) { out.push(x9); continue; }   // v143：第四張也照攤名（原本只有前三張照，爵士櫃的第四張六成不是爵士）
      const pool = B ? digColorPool(run, content, pos, null, out) : wcPool(content, wcTh(content, pos, 'power', run.tier)).filter(c => !skip.has(c.id) && !out.includes(c.id));
      const id = wcPick(pool, key + '#x' + j, 1, B ? skip : null, c => (hit(c) ? 3 : 1))[0];
      if (id) out.push(id); else break;
    }
    cur.gold = null;
    if (out.length && hash01(key + '#gold') < W.loot.gold) {
      const gp = wcPool(content, wcTh(content, pos, 'gold', run.tier)), g5 = B ? gp.filter(c => peak(c) >= B.star) : gp, g9 = N9 ? g5.filter(c => hit9(c) && !skip.has(c.id) && !run.bag.includes(c.id) && !out.includes(c.id)) : [];
      const g = wcPick(N9 && g9.length >= N9 ? g9 : g5.length ? g5 : gp, key + '#g', 1, wcSkip(run, out), null, ctxOwned())[0];
      if (g) { out[out.length - 1] = g; cur.gold = g; }
    }
    return out;
  }
  // v6 盲挑：挖寶攤那一色（a null＝不限色）的池：戰力門檻起、那色 ≥ star 星、不含包包與 except；少於 min 張就降門檻（最低 3）。快取（content.cards × 門檻 × 色 × 星）
  const DIG_POOL = typeof WeakMap === 'function' ? new WeakMap() : null;
  function digColorBase(content, th, a, s) {
    const cards = content.cards || {}; let M = DIG_POOL && DIG_POOL.get(cards);
    if (!M) { M = new Map(); if (DIG_POOL) DIG_POOL.set(cards, M); }
    const k = th + '|' + (a || '*') + '|' + s; if (M.has(k)) return M.get(k);
    const p = wcPool(content, th).filter(c => a ? topAttr(c) === a && star(c, a) >= s : peak(c) >= s); M.set(k, p); return p;
  }
  function digColorPool(run, content, pos, a, except) {
    const B = wcCfg(content).stall.blind, bag = new Set([].concat(run.bag || [], except || []));
    let th = wcTh(content, pos, 'power', run.tier), pool;
    for (;;) { pool = digColorBase(content, th, a, B.star | 0).filter(c => !bag.has(c.id)); if (pool.length >= (B.min | 0) || th <= 3) break; th--; }
    return pool;
  }
  // v6 盲挑的策略（sim、自動玩）：只看背面（顏色、金邊），每張估「那一池的樣本（est 張、照 id 等距取）收進來平均漲多少」，回最高那張的序號；都不漲＝−1
  function digBlindPick(run, content, cur) {
    const B = wcCfg(content).stall.blind, K = Math.max(1, B.est | 0), base = bagScore(content, run.bag, run), memo = {};
    const est = (pool, tag) => {
      if (tag in memo) return memo[tag];
      if (!pool.length) return (memo[tag] = -Infinity);
      let s = 0, n = 0; const step = pool.length / Math.min(K, pool.length);
      for (let j = 0; j < Math.min(K, pool.length); j++) { const id = pool[Math.floor((j + 0.5) * step)].id; s += bagScore(content, run.bag.concat([id]), run) - base; n++; }
      return (memo[tag] = s / n);
    };
    let bi = -1, bv = BAG_EPS;
    (cur.cards || []).forEach((id, i) => {
      const c = cardOf(content, id); if (!c || run.bag.includes(id)) return;
      const v = cur.gold === id ? est(wcPool(content, wcTh(content, run.pos, 'gold', run.tier)).filter(x => peak(x) >= B.star && !run.bag.includes(x.id)), 'gold')
        : est(digColorPool(run, content, run.pos, topAttr(c), null), topAttr(c));
      if (v > bv) { bv = v; bi = i; }
    });
    return bi;
  }
  // 演唱會門票：再買 n 張的總價（第 k 張 base＋step×(k−1)，整趟累計 run.tickets）；gigKeepN＝「買到剩 $4,000」買得起的張數
  function gigPrice(run, content, n) { const G = wcCfg(content).stall.gig; let s = 0; for (let k = 0; k < (n | 0); k++) s += G.base + G.step * ((run.tickets | 0) + k); return s; }
  function ticketsFor(run, content, reserve) { let n = 0; while (n < 999 && gigPrice(run, content, n + 1) <= run.money - reserve) n++; return n; }
  function gigKeepN(run, content) { return ticketsFor(run, content, wcCfg(content).stall.gig.keep); }
  function stallNext(run, content) { const p = run.pending; p.done.push(p.q[p.k]); p.k++; p.cur = null; stallEnter(run, content); return null; }
  // 各站動作（§4.4 表）：回 null＝成功（做完一站的自動 stallNext），字串＝錯誤（不動 run）
  function stallAct(run, content, ch, effects) {
    if (run.pending && run.pending.mode === 'market') return marketAct(run, content, ch, effects);   // 第 I 波 I-3a 市集
    const p = run.pending, cur = p && p.cur, W = wcCfg(content), ST = W.stall, S = wcStats(run), a = ch.act;
    if (!cur) return 'noStation';
    const enter = id => { if (!Array.isArray(run.entered)) run.entered = []; if (!run.entered.includes(id)) run.entered.push(id); };
    const gain = (id, found) => { run.bag.push(id); run.stats.taken.push(id); run.taken++; enter(id); if (found) wcFound(run, id); effects.push({ gainCard: id }); };
    switch (cur.kind) {
      case 'dig':
        if (a === 'take') { if (!(cur.cards || []).includes(ch.cardId) || run.bag.includes(ch.cardId)) return 'notOffered'; gain(ch.cardId, true); S.digTake++; return stallNext(run, content); }
        if (a === 'reroll') {
          if (cur.blind) return 'badAct';                            // v6 盲挑：不能再翻（背面一樣只看得到顏色）
          const c = ST.reroll * (cur.rolls + 1); if (run.money < c) return 'money';
          wcSpend(run, 'reroll', c); cur.rolls++; S.rerolls++; cur.cards = digDeal(run, content, cur, run.pos); wcRoad(run, cur.cards);
          effects.push({ reroll: cur.rolls, spend: c }); return null;
        }
        if (a === 'skip') { wcEarn(run, 'skip', ST.skipCash); S.digSkip++; effects.push({ cash: ST.skipCash }); return stallNext(run, content); }
        return 'badAct';
      case 'consignGet':                                           // 寄賣領回：三張金邊盤挑一（可以不拿，沒有 +$400）
        if (a === 'take') { if (!(cur.cards || []).includes(ch.cardId) || run.bag.includes(ch.cardId)) return 'notOffered'; gain(ch.cardId, true); S.consignGot++; run.consign = null; return stallNext(run, content); }
        if (a === 'skip') { run.consign = null; return stallNext(run, content); }
        return 'badAct';
      case 'trade': case 'market':
        if (a === 'buy') {
          if (!(cur.cards || []).includes(ch.cardId) || run.bag.includes(ch.cardId)) return 'notOffered';
          const pr = priceOf(content, ch.cardId); if (pr == null) return 'notOffered'; if (run.money < pr) return 'money';
          wcSpend(run, cur.kind, pr); gain(ch.cardId); run.stats.bought.push(ch.cardId); if (cur.kind === 'trade') S.tradeBuy++; else S.marketBuy++;
          effects.push({ spend: pr }); return null;
        }
        if (a === 'sell') {                                        // 「賣一張給他」＝櫃檯同一套（sellCore；CRITIQUE 1.5）
          const q = sellCore(run, content, ch.cardId); if (!q.ok) return q.error;
          applySell(run, content, ch.cardId, q, effects); return null;
        }
        if (cur.kind === 'market' && a === 'buyRelic') return stallRelic(run, content, cur, ch, effects, true);
        if (cur.kind === 'market' && a === 'tickets') return stallTickets(run, content, ch.n, effects);
        if (cur.kind === 'market' && a === 'bag') {
          const B = ST.market.bag; if (cur.bags >= B.max || cur.bag) return 'bagLimit'; if (run.money < B.price) return 'money';
          wcSpend(run, 'bag', B.price); cur.bags++; S.bags++;
          const pool = wcPool(content, 0).filter(c => ['epic', 'legendary'].includes(rarity(c))), bk = cur.key + '#bag' + cur.bags;
          cur.bag = wcPick(pool, bk, B.n, wcSkip(run)); cur.bagApex = null;
          if (cur.bag.length && hash01(bk + '#apex') < B.apex) {     // 6% 鎮店盤格（C 波＝金邊盤；九第二波換）
            const g = wcPick(wcPool(content, wcTh(content, run.pos, 'gold', run.tier)), bk + '#g', 1, wcSkip(run, cur.bag), null, ctxOwned())[0];
            if (g) { cur.bag[cur.bag.length - 1] = g; cur.bagApex = g; }
          }
          wcRoad(run, cur.bag); effects.push({ spend: B.price }); return null;
        }
        if (cur.kind === 'market' && a === 'bagTake') { if (!cur.bag || !cur.bag.includes(ch.cardId) || run.bag.includes(ch.cardId)) return 'notOffered'; gain(ch.cardId); run.stats.bought.push(ch.cardId); cur.bag = null; return null; }
        // 福袋開了還沒挑（有包包裡沒有的那張）：不能逛完（不然 $2,500 白花；畫面那顆鈕也擋著）
        if (a === 'done' && cur.kind === 'market' && cur.bag && cur.bag.some(id => content.cards[id] && !run.bag.includes(id))) return 'bagOpen';
        if (a === 'done') return stallNext(run, content);
        return 'badAct';
      case 'gear':
        if (a === 'buyRelic') { const e = stallRelic(run, content, cur, ch, effects, true); if (e) return e; S.gearBuy++; return stallNext(run, content); }
        if (a === 'done') return stallNext(run, content);
        return 'badAct';
      case 'warehouse':
        if (a === 'relic') { const e = stallRelic(run, content, cur, ch, effects, false); if (e) return e; return stallNext(run, content); }
        if (a === 'take') { if (!(cur.cards || []).includes(ch.cardId) || run.bag.includes(ch.cardId)) return 'notOffered'; gain(ch.cardId, true); return stallNext(run, content); }
        if (a === 'skip') return stallNext(run, content);
        return 'badAct';
      case 'snack': {
        if (a !== 'ok') return 'badAct';
        const h0 = run.hp; run.hp = Math.min(run.maxHp, run.hp + ST.snackHp); S.snackHp += run.hp - h0; effects.push({ hp: run.hp - h0 });
        return stallNext(run, content);
      }
      case 'gig':
        if (a === 'tickets') { const e = stallTickets(run, content, ch.n, effects); if (e) return e; return stallNext(run, content); }
        return 'badAct';
      case 'promo':                                                // 公關片：進唱片櫃「認識」（不是擁有、不能當種子；CRITIQUE 3.5），不進包包
        if (a !== 'ok') return 'badAct';
        lexpAdd(run, 'promo', ST.promoLexp); effects.push({ shelf: (cur.cards || []).slice(), lexp: ST.promoLexp }); return stallNext(run, content);
      case 'fortune':
        if (a !== 'ok') return 'badAct';
        return stallNext(run, content);
      case 'consign':
        if (a === 'consign') {
          if (!run.bag.includes(ch.cardId) || run.bag.length - 1 < bagFloor(run) || isGift(run, content, ch.cardId) || isSeed(run, content, ch.cardId) || wallGot(run, ch.cardId) || tagHas(tagOf(run, ch.cardId), 'promo')) return 'badConsign';
          if (condWorse(run, ch.cardId)) return 'badCond';         // 片況：有雜音的、洗過的不收
          run.bag.splice(run.bag.indexOf(ch.cardId), 1);
          if (Array.isArray(run.found) && run.found.includes(ch.cardId)) run.found.splice(run.found.indexOf(ch.cardId), 1);
          run.consign = { card: ch.cardId, due: run.round + ST.consignRounds }; S.consign++; effects.push({ loseCard: ch.cardId, consign: true });
          return stallNext(run, content);
        }
        if (a === 'skip') return stallNext(run, content);
        return 'badAct';
      case 'home':                                                 // 店裡唱盤：從這一趟的包包挑一張放上去（可不挑）＋樂歷 +30
        if (a !== 'ok') return 'badAct';
        if (ch.cardId != null && !run.bag.includes(ch.cardId)) return 'notOffered';
        lexpAdd(run, 'home', ST.homeLexp); if (ch.cardId != null) { cur.played = ch.cardId; effects.push({ nowPlaying: ch.cardId }); }
        effects.push({ lexp: ST.homeLexp }); return stallNext(run, content);
      case 'studio':                                               // 錄音室（C 波）：錄 demo 樂歷 +15，畫面自動送 ok
        if (a !== 'ok') return 'badAct';
        lexpAdd(run, 'demo', ST.demoLexp); effects.push({ lexp: ST.demoLexp }); return stallNext(run, content);
      case 'dare':
        if (a === 'accept') {
          if (!['tough', 'tank'].includes(ch.mode)) return 'badMode';
          run.dare = { round: run.round, mode: ch.mode }; S.dareAccept++; if (ch.mode === 'tough') S.dareTough++; else S.dareTank++;
          effects.push({ dare: ch.mode }); return stallNext(run, content);
        }
        if (a === 'decline') return stallNext(run, content);
        return 'badAct';
    }
    return 'badAct';
  }
  // 器材行（paid）、市集器材（paid）、老闆的倉庫（免費）：配件滿 3 件要指定丟哪件（paid＝半價賣掉；免費＝直接換）
  function stallRelic(run, content, cur, ch, effects, paid) {
    if (!(cur.relics || []).includes(ch.relicId) || run.relics.includes(ch.relicId) || !relicOk(content, ch.relicId)) return 'notOffered';
    const pr = paid ? wcCfg(content).stall.gearPrice : 0;
    let earn = 0, drop = null;
    const full = relicFull(run, content, ch.relicId), mj = relicClash(run, content, ch.relicId, null);   // v7 C1 換主修＝跟配件滿了一樣要指定丟哪件（而且得是身上那件主修；錯誤碼 'major'）
    if (full || mj) { if (!ch.dropRelicId || !run.relics.includes(ch.dropRelicId) || isSlotRelic(content, ch.dropRelicId)) return full ? 'relicsFull' : 'major'; drop = ch.dropRelicId; earn = paid ? sellValue(content, drop) : 0; }
    if (relicClash(run, content, ch.relicId, drop)) return 'major';
    if (run.money + earn < pr) return 'money';
    if (!relicGive(run, content, ch.relicId, drop).ok) return 'notOffered';      // 發配件的單一入口（先拿掉 drop 再放進去）
    if (drop) { run.stats.relicsSold.push(drop); wcEarn(run, 'sell', earn); effects.push({ loseRelic: drop, earn }); }
    if (pr) { wcSpend(run, 'gear', pr); run.stats.relicsBought.push(ch.relicId); }
    run.stats.relicsGot.push(ch.relicId); effects.push(pr ? { gainRelic: ch.relicId, spend: pr } : { gainRelic: ch.relicId });
    cur.relics = cur.relics.filter(x => x !== ch.relicId);
    return null;
  }
  function stallTickets(run, content, n, effects) {
    if (!Number.isInteger(n) || n < 0) return 'badN';
    const pr = gigPrice(run, content, n); if (run.money < pr) return 'money';
    if (n) {
      const L = n * wcCfg(content).stall.gig.lexp;
      wcSpend(run, 'gig', pr); run.tickets = (run.tickets | 0) + n; wcStats(run).tickets += n; lexpAdd(run, 'gig', L);
      if (effects) effects.push({ tickets: n, spend: pr, lexp: L });
    }
    return null;
  }
  // 「今天不逛了」（CRITIQUE 1.7）：剩下不是錄音室、不是寄賣領取的站各 +$1,000，直接跳到錄音室或結束。
  //   選組前也能叫：pick＝−1、當作排了一組（兩站）＋post（一般輪 +$2,000、中繼點 +$3,000 含市集）；寄賣領取那站照留。回這次給的錢
  function stallLeave(run, content, effects) {
    const p = run.pending, ST = wcCfg(content).stall;
    if (!p || p.type !== 'stall') return 0;
    if (p.mode === 'market') return marketLeave(run, content, effects || []);   // 第 I 波 I-3a 收攤：剩下時段 ×$300
    if (p.pick == null) { p.pick = -1; p.q = p.q.concat(p.groups[0] || [], p.post); }
    let n = 0;
    for (let k = p.k; k < p.q.length; k++) if (p.q[k] !== 'studio' && p.q[k] !== 'consignGet') n++;
    const cash = n * ST.leaveCash;
    wcEarn(run, 'leave', cash); wcStats(run).leave++;
    const rest = p.q.slice(p.k).filter(x => x === 'studio' || x === 'consignGet');
    const keepCur = p.cur && p.cur.kind === 'consignGet' ? p.cur : null;   // 寄賣領取那站正開著：照原貨留著
    p.q = p.q.slice(0, p.k).concat(rest);
    if (keepCur) p.cur = keepCur; else { p.cur = null; stallEnter(run, content); }
    return cash;
  }

  // ============================================================================================================================
  // 第 I 波 I-3a 市集殼（scratchpad v5/wave-i SPEC-I §6.2、§6.3、§6.5、§6.6、§10；錄音室試錄 wave-d SPEC-D §3.8；給畫面／sim／e2e 的契約 wave-i/build3/CONTRACT.md）
  //   店主 11-20：「中間的市集什麼的 不要分兩邊跑 然後不要只有選項 要有現場可以互動的 可以有算命攤 特殊小物 卡牌升級？ 加buff 都是舉例」
  //   content.waveC.stall.mode 'market'＝一次攤開（沒有二選一）＋每輪 fair.slots 個時段（中繼點 relaySlots）＋收攤（剩下時段 ×slotCash）；'pick'＝C 波二選一逐字照舊
  //   pending 照 C 波 type 'stall'，多 mode:'market'、tiles、free、slots、left、went、acts、seen；同時帶 C 波四鍵的合法退路
  //     （groups:[['dig','snack']]、q:[]、k:0、post、pick:null）→ 舊頁面照 C 波跑一組兩站，不會整個 run 作廢（CRITIQUE 2-2）
  //   分流一律看 pending.mode（不看 content）：舊存檔的 pick pending 照舊流程跑完那一輪
  //   進攤不扣（choose stallEnter）；那攤第一個動作扣 1 個時段（免費格 studio／dare／consignGet 不扣）；單次動作的攤做完自動關回攤位格；
  //     skip／done／tickets 0＝back（還沒做動作＝不扣、還能再進，貨存在 seen）；算命打開就翻第一張（＝第一個動作）
  //   攤的 kind 沿用 C 波 id：snack＝飲料攤（取代宵夜）、gear＝小物攤（器材行的配件那半）、market＝黑膠特賣（中繼點）
  //   亂數一律 hash01(seedKey#runNo#market#打完第幾位#…)，不吃 run.rng。I-3b（唱片醫生、熱美式／高粱、轉蛋機）不在這裡
  // ============================================================================================================================
  const FORTUNE_SLIPS = ['boss', 'elite', 'aces', 'top', 'omen'];
  const FAIR_FREE = ['studio', 'dare', 'consignGet'];
  const FAIR_KINDS = STALL_KINDS.concat(['warehouse', 'market'], FAIR_FREE, ['doctor']);   // doctor＝I-3b 唱片醫生（newStalls 關著抽不到）
  const fairCfg = content => wcCfg(content).stall.fair;
  const fairOn = content => { const ST = wcCfg(content).stall; return !!ST.on && ST.mode === 'market'; };
  const isMarket = run => !!(run && run.pending && run.pending.type === 'stall' && run.pending.mode === 'market');
  const mkKey = (run, after, s) => wcKey(run, 'market#' + after + '#' + s);
  // 市集的計數（run.stats.c.mk；市集開過才有＝pick 模式 stats 一個鍵都不多）
  function mkStats(run) {
    const S = wcStats(run);
    if (!S.mk) S.mk = { sess: 0, slots: 0, used: 0, leftSum: 0, leftAny: 0, offered: {}, went: {}, first: {}, flips: [0, 0, 0], omen: 0, tea: 0, teaHp: 0, demo: 0, trial: 0, back: 0 };
    return S.mk;
  }
  // ---------- 第 I 波 I-3b 市集新攤（SPEC-I §6.3；契約 wave-i/build3b/CONTRACT.md）：唱片醫生（洗／重壓）、飲料攤的熱美式／高粱、小物攤的轉蛋機 ----------
  //   開關＝content.waveC.stall.fair.newStalls（nsOn）；關著＝這一段一行都不走（I-3a 逐字：sim --newstalls off 位元相同）
  //   run 新鍵（只加鍵、RUN_V 不升；有才有）：plus {id:{c,o,h}}（重壓加的星，這一趟有效）、pressN（這一趟壓了幾張）、drink {kind, left}|null（熱美式／高粱還剩幾位）、
  //     moodSeen [題目 id]（算命攤問過的心情題；跟 newStalls 無關）
  //   亂數一律 hash01(seedKey#runNo#market#打完第幾位#…)，不吃 run.rng
  const nsOn = content => !!fairCfg(content).newStalls;
  const blindOn = content => !!((wcCfg(content).stall || {}).blind || {}).on;   // v6 第 7 條 挖寶攤盲挑
  // 熱美式／高粱擺不擺：newStalls 開著、而且不是每一趟第一個市集（規格 §6.2-7「第一次就喝到冬瓜茶」；sim 棒：第一個市集就有熱美式／高粱＝新手第 6–10 位變簡單，D2 33.7% 破 33%）
  const drinkMenu = (run, content) => nsOn(content) && !(run && run.pending && run.pending.type === 'stall' && run.pending.mode === 'market' && run.pending.first);
  const DRINK_KINDS = ['tea', 'coffee', 'sorghum'];
  const GACHA_CELLS = ['gold', 'cash', 'heal', 'relic', 'bump', 'ouch'];
  const nsStats = run => { const M = mkStats(run); if (!M.ns) M.ns = { doctor: 0, wash: 0, washN: 0, press: 0, pressAx: { c: 0, o: 0, h: 0 }, snack: 0, drink: { tea: 0, coffee: 0, sorghum: 0 }, offer: { tea: 0, coffee: 0, sorghum: 0 }, gear: 0, gearSpin: 0, spins: [0, 0], cells: {}, relic: 0 }; return M.ns; };
  // 重壓加的星（run.plus[id]＝{c,o,h}；沒有＝null）
  const plusOf = (run, id) => run && isPlain(run.plus) && isPlain(run.plus[id]) ? run.plus[id] : null;
  // 重壓後的卡（拷貝；pressed＝壓的那一軸）。沒壓過＝原卡物件
  //   v7 A3 戰利品保留壓過的星數（沿用這個機制，不新造存檔格式）：run.plus[id]＝{c,o,h, keep:1}＝跟卡池原卡的差（可正可負：主打軸壓到目標星、其他軸壓到 ≤off），
  //     不看醫生的封頂、最低 1 星；拷貝多 kept:true。醫生之後又壓的那一軸記在 press（'c'|'o'|'h'；差值已經加進去）＝pressed。
  //     誰寫：choose take（run.pending.kept 有那張才寫）；誰清：choose 成功後包包裡沒有的 keep 項（v7KeepSync）
  function pressCopy(c, pl, cap) {
    if (!c || !pl) return c;
    if (pl.keep) {
      const k = Object.assign({}, c);
      for (const a of ATTRS) k[a] = Math.max(1, star(c, a) + (pl[a] | 0));
      k.kept = true; if (ATTRS.includes(pl.press)) k.pressed = pl.press;
      return k;
    }
    const x = Object.assign({}, c); let ax = null;
    for (const a of ATTRS) { const k = Math.max(0, pl[a] | 0); if (k) { x[a] = Math.min(Math.max(cap, star(c, a)), star(c, a) + k); ax = ax || a; } }
    if (ax) x.pressed = ax;
    return x;
  }
  const pressCap = content => Math.max(1, (fairCfg(content).doctor || {}).cap | 0 || 5);
  const pressFree = pl => !pl || (!!pl.keep && !ATTRS.includes(pl.press));   // 醫生還能不能壓這張：沒壓過；或 v7 保留星數的戰利品（keep）還沒讓醫生壓過（一張一次照舊）
  // 這一張現在的樣子（重壓、聽膩都算進去；策略與畫面用）
  function effCard(content, run, id) { return wornCard(content, run, id) || cardOf(content, id); }
  // v7 A3：這張「壓過」的樣子（不算聽膩）。包包裡的＝run.plus 的 keep 項；還沒拿的獎勵候選＝run.pending.kept[id]（他打出來那個版本的三軸星數）；都沒有＝原卡。
  //   策略挑獎勵、算包包強度、畫面畫獎勵卡用（v7Card 是純函式、不改 run）
  function v7Card(content, run, id) {
    const c = cardOf(content, id); if (!c || !run) return c;
    const pl = plusOf(run, id), inBag = Array.isArray(run.bag) && run.bag.includes(id), cw = wallGot(run, id) ? wallCard(content, id) : c;
    if (inBag) return pl ? pressCopy(cw, pl, pressCap(content)) : cw;
    if (condFind(run) === id) { const L = run.cond.lost.find(x => x && x.id === id); if (L && isPlain(L.plus)) return pressCopy(c, L.plus, pressCap(content)); }   // 老闆找回來的：保留星數的戰利品照壞掉前的星
    // v143（新牌桌那一趟）：架上那個版本只有站在架子前才算；領獎、市集攤位給的是原本那個版本（原本剛好也擺在架上的，畫面寫架上的星數、收下去卻不是）
    const k = run.pending && isPlain(run.pending.kept) && isPlain(run.pending.kept[id]) ? run.pending.kept[id] : run.pending && v9On(run, 'duel.board') ? null : v7ShopKept(run, content, id);
    return k ? Object.assign({}, c, { c: Math.max(1, k.c | 0), o: Math.max(1, k.o | 0), h: Math.max(1, k.h | 0), kept: true }) : c;
  }
  // v7 A3（E3；decks.shopKeep）：櫃檯箱子裡的唱片照「這一輪客人的主打星」壓成同樣的偏科版本（跟客人牌同一個壓法：主打軸＝目標星、其他軸 min(原星, off)），
  //   買到的就是架上那個版本（choose buy 寫進 run.plus 的 keep 項＝戰利品保留星數那個機制，不新造存檔格式）。價錢不動（priceOf 照卡池原卡）。
  //   shopKeep＝{on, from}：on false 或沒給＝櫃檯照卡池原星（E3 之前的樣子）；from＝從第幾位那一輪起（之前的輪照原星：第 1 輪目標星 4–5，壓了反而比原卡弱）。
  //   主打色＝那張的最高軸（並列照牌的雜湊，backOf）；目標星＝decks.main 這一輪第一位那一段 [最低, 最高]，最低＜最高時 hash01(seedKey#runNo#v7shop#輪#卡)＜mix 的拿最高（不取亂數）。
  //   只管箱子（run.shop.bins，含店長推薦那一箱）：特價箱、收音機那張照舊是原卡。回 {c,o,h}（架上有這張、而且壓過跟原卡不一樣）或 null。純函式、不改 run
  function v7ShopKept(run, content, id) {
    const D = v7DecksOf(run && run.v7), K = D && isPlain(D.shopKeep) && D.shopKeep.on === true ? D.shopKeep : null;
    if (!K || !run.shop || !isPlain(run.shop.bins)) return null;
    const rd = roundOf(run.pos), p0 = (rd - 1) * PER_ROUND + 1;
    if (p0 < (K.from | 0)) return null;
    let on = false;
    for (const key of Object.keys(run.shop.bins)) if (Array.isArray(run.shop.bins[key]) && run.shop.bins[key].includes(id)) { on = true; break; }
    const c = on ? cardOf(content, id) : null;
    if (!c || c.tier) return null;
    const row = v7Step(D.main, p0) || [0, 5, 5], lo = row[1] | 0, hi = Math.max(lo, row[2] | 0), m = backOf(c);
    const t = hi > lo && hash01(String(run.seedKey) + '#' + (run.runNo | 0) + '#v7shop#' + rd + '#' + id) < (+D.mix || 0) ? hi : lo;
    const k = {}; let any = false;
    for (const a of ATTRS) { k[a] = a === m ? t : Math.min(star(c, a), Math.max(1, D.off | 0)); if (k[a] !== star(c, a)) any = true; }
    return any ? k : null;
  }
  const ownCard = (content, run, id) => (run && v7On(run, 'a3') ? v7Card(content, run, id) : cardOf(content, id));   // 策略看的牌：A3 開著＝壓過的樣子；否則原卡（逐字舊算法）
  // 包包裡沒有的 keep 項清掉（賣掉、交還之後再拿到同一張＝那時候的版本）；醫生壓的（沒有 keep）照舊不清
  function v7KeepSync(run) {
    if (!isPlain(run.plus) || !Array.isArray(run.bag)) return;
    for (const id of Object.keys(run.plus)) if (isPlain(run.plus[id]) && run.plus[id].keep && !run.bag.includes(id)) delete run.plus[id];
  }
  // v6 第 2 段：冬瓜茶那一杯（fair.drinks.tea：hp 回幾、wash＝順便讓一張唱片耐聽回滿〔耐聽開著才有〕、plus＝喝完還能再點一杯；full／pct＝量測用的回滿／回上限幾成，出貨不用）；
  //   都沒給＝逐字 I-3a {kind, hp, price}
  function teaOf(run, T, content) {
    const x = { kind: 'tea', hp: T.hp | 0, price: Math.max(0, T.price | 0) };
    if (T.full === true) x.full = true;
    else if (+T.pct > 0) x.hp = Math.max(x.hp, Math.ceil(Math.max(1, run.maxHp | 0) * Math.min(1, +T.pct) - 1e-9));   // pct＝回聲望上限的幾成（無條件進位；跟 hp 取大）
    if (T.wash && wearOn(run)) x.wash = 1;
    if (T.plus && content && nsOn(content)) x.plus = 1;          // 喝完冬瓜茶還可以再點一杯熱美式／高粱（同一個時段；newStalls 開著才有）
    return x;
  }
  // 冬瓜茶洗哪一張：給了 id 且那張有耐聽紀錄＝那張；沒給＝最膩那張（層多→格多→上場的→包包順序）；都沒有紀錄＝null
  function teaWashPick(run, content, id) {
    if (!wearOn(run)) return null;
    const bag = run.bag || [], has = x => typeof x === 'string' && bag.includes(x) && isPlain(run.wear[x]);
    if (id != null) return has(id) ? id : null;
    const lay = x => [run.wear[x].n | 0, run.wear[x].g | 0], inL = x => Array.isArray(run.lineup) && run.lineup.includes(x) ? 1 : 0;
    const c = bag.filter(has).sort((a, b) => lay(b)[0] - lay(a)[0] || lay(b)[1] - lay(a)[1] || inL(b) - inL(a) || bag.indexOf(a) - bag.indexOf(b));
    return c[0] || null;
  }
  // 策略：冬瓜茶洗一張值多少（聲望 1 點＝1）：主力（mkMains）那張每層 1、不是主力 0.3；還沒膩的主力照用掉的格算一點（最多 0.4）
  function teaWashValue(run, content) {
    if (!wearOn(run)) return 0;
    const mains = mkMains(run, content), G = Math.max(1, wearCfg(content).grooves | 0);
    let v = 0;
    for (const id of run.bag || []) { const w = run.wear[id]; if (!isPlain(w)) continue; const m = mains.includes(id) ? 1 : 0.3;
      v = Math.max(v, (w.n | 0) > 0 ? (w.n | 0) * m + 0.2 * m * (w.g | 0) / G : 0.4 * m * (w.g | 0) / G); }
    return v;
  }
  // 正在作用的那一杯（熱美式／高粱；沒有＝null）：{kind, left, def, atk, pen}
  function drinkOf(run, content) {
    const d = run && isPlain(run.drink) ? run.drink : null;
    if (!d || !['coffee', 'sorghum'].includes(d.kind) || !(d.left > 0)) return null;
    const D = (fairCfg(content).drinks || {})[d.kind] || {};
    return { kind: d.kind, left: d.left | 0, def: Math.max(0, D.def | 0), atk: Math.max(0, D.atk | 0), pen: Math.max(0, D.pen | 0) };
  }
  // 唱片醫生的貨（進攤時算、每個動作後重算）：worn＝聽膩或耐聽用過的（最膩的在前）、fresh＝這一輪新到、還能壓的；pick＝清潔墊預設那張（最膩那張，沒有＝第一張新到的）
  function doctorGoods(run, content, cur) {
    const D = fairCfg(content).doctor || {}, bag = run.bag || [], cap = pressCap(content);
    const lay = id => { const w = wearOn(run) && isPlain(run.wear[id]) ? run.wear[id] : null; return w ? [w.n | 0, w.g | 0] : [0, 0]; };
    const inL = id => Array.isArray(run.lineup) && run.lineup.includes(id) ? 1 : 0;
    const worn = bag.filter(id => cardOf(content, id) && (lay(id)[0] > 0 || lay(id)[1] > 0))
      .sort((a, b) => lay(b)[0] - lay(a)[0] || lay(b)[1] - lay(a)[1] || inL(b) - inL(a) || bag.indexOf(a) - bag.indexOf(b));
    const fresh = docFresh(run).filter((id, k, A) => A.indexOf(id) === k && bag.includes(id) && cardOf(content, id) && pressFree(plusOf(run, id)) && ATTRS.some(a => star(pressCopy(cardOf(content, id), plusOf(run, id), cap), a) < cap));
    cur.worn = worn; cur.fresh = fresh; cur.pick = worn[0] || fresh[0] || null;
    cur.n = cur.n | 0; cur.max = Math.max(1, D.acts | 0); cur.wash = Math.max(0, D.wash | 0); cur.press = Math.max(0, D.press | 0);
    cur.pressLeft = Math.max(0, (D.pressMax | 0) - Math.max(0, run.pressN | 0));
    // v8 整新（dev/v8/SPEC.md §2.3；run.v8 doc＋tag 開著、doc.mint true 才有這幾個鍵）：mint＝包包裡能整新的（不是王牌、還不是近全新；換掉首版／簽名要畫面先問）、
    //   mintN＝這一攤整新過幾張、mintMax＝一次市集最多幾張（doc.max）、mintPrice（doc.price＝重壓的價）。整新也算醫生的一個動作（cur.n）
    const V8D = v8On(run, 'doc') && v8On(run, 'tag') && isPlain(run.v8.doc) && run.v8.doc.mint === true ? run.v8.doc : null;
    if (V8D) {
      //   v8.2 S5（dev/v8/build/MAIN.md 第三輪；NOTES-E4）：候選不再是整個包包，只放「這一輪上場的五張」（v8DocLineup）＋聽膩／耐聽用過的（worn）＋這一輪新到的（lineupFresh），照這個順序
      const lu = v8DocLineup(run, content), nw = docFresh(run), ny = condOn(run) ? bag.filter(id => cardOf(content, id) && condOf(run, id).star > 0 && !condFin(run, id)).sort((a, b) => condOf(run, b).i - condOf(run, a).i || peak(cardOf(content, b)) - peak(cardOf(content, a))) : [];   // 片況：有雜音的排最前面（快壞的第一、強的先；整新會一起洗乾淨）
      cur.mint = uniq([].concat(ny, lu, worn, nw)).filter(id => bag.includes(id) && cardOf(content, id) && !tagAce(run, content, id) && (tagOf(run, id) !== 'mint' || condDirty(run, id)) && !condMinted(run, id) && !condFin(run, id));
      cur.mintN = Math.max(0, cur.mintN | 0); cur.mintMax = Math.max(1, V8D.max | 0); cur.mintPrice = Math.max(0, V8D.price | 0);
      //   v8.2（BUGS F；NOTES-E4）：清潔墊預設那張要有一顆亮的鈕（照畫面 docIds 的順序：聽膩的能洗 → 新到的能壓 → 能整新的）；都沒有＝照舊（最膩那張｜第一張新到的）
      //   VERIFY3 B8：「沒壓過」照 fresh 的同一條（pressFree）——戰利品／寶箱帶 v7 保留星數（run.plus keep）的新到那張也壓得了，不能用 !plusOf 跳過它
      const full = !(cur.n < cur.max), wOk = id => !full && run.money >= cur.wash, pOk = id => !full && pressFree(plusOf(run, id)) && cur.pressLeft > 0 && run.money >= cur.press, mOk = mintCan(run, cur);
      const lit = (mOk && ny.find(id => cur.mint.includes(id))) || worn.find(wOk) || fresh.find(pOk) || (mOk ? cur.mint[0] : null);   // 片況：清潔墊先放有雜音的
      if (lit) cur.pick = lit;
    }
    return cur;
  }
  // v8.2 S5：唱片醫生整新候選裡「這一輪上場的五張」＝上場挑好了（上場制那幾輪、run.lineup 在）照 lineupOf；還沒挑（市集在挑上場之前）或不是上場制＝這一輪的主力五張（mkMains，跟醫生的策略同一把尺）
  function v8DocLineup(run, content) {
    if (lineupOn(run) && luRound(run) && Array.isArray(run.lineup) && run.lineup.length) return lineupOf(run, content);
    return mkMains(run, content);
  }
  // 醫生還能做什麼（自動關用）：還有聽膩的、錢夠洗；或還有能壓的、這一趟還有額度、錢夠壓；v8：還有能整新的、這一攤還有額度、錢夠
  //   v8.1 R1（NOTES-E3「給 U4」）：mintCan＝「整新」那顆鈕亮不亮（醫生還有動作、有候選、這一攤還有額度、錢夠）；錢不夠或沒候選＝灰、而且不算進 doctorCan（洗／壓完照舊自動收攤）
  const mintCan = (run, cur) => !!cur && cur.n < cur.max && Array.isArray(cur.mint) && cur.mint.length > 0 && (cur.mintN | 0) < (cur.mintMax | 0) && run.money >= (cur.mintPrice | 0);
  const doctorCan = (run, cur) => (cur.n < cur.max && ((cur.worn.length && run.money >= cur.wash) || (cur.fresh.length && cur.pressLeft > 0 && run.money >= cur.press))) || mintCan(run, cur);
  // v8.1 R1（NOTES-E3「給 U4」）：整新之前先問一句（換掉首版／簽名）。純函式、不改 run；檢查跟 choose {type:'stallAct', act:'mint', cardId} 同一套、同樣的錯誤碼。
  //   回 {ok:true, id, from:null|'first'|'sign'（有＝畫面先問「換掉…？」）, price}｜{ok:false, error:'noStation'|'badAct'|'noSlot'|'doctorMax'|'mintMax'|'notInBag'|'ace'|'minted'|'notOffered'（v8.2 S5：不在 cur.mint）|'money'}
  function mintQuote(run, content, cardId) {
    const p = run && run.pending, cur = p && p.type === 'stall' ? p.cur : null, no = error => ({ ok: false, error });
    if (!cur) return no('noStation');
    if (cur.kind !== 'doctor') return no('badAct');
    if (!(p.acts && p.acts.doctor > 0) && !(Array.isArray(p.free) && p.free.includes('doctor')) && !(p.left > 0)) return no('noSlot');
    if (!(cur.n < cur.max)) return no('doctorMax');
    if (!Array.isArray(cur.mint)) return no('badAct');
    if (!((cur.mintN | 0) < (cur.mintMax | 0))) return no('mintMax');
    if (!(run.bag || []).includes(cardId) || !cardOf(content, cardId)) return no('notInBag');
    if (tagAce(run, content, cardId)) return no('ace');
    const from = tagOf(run, cardId);
    if ((from === 'mint' && !condDirty(run, cardId)) || condMinted(run, cardId)) return no('minted');
    if (!cur.mint.includes(cardId)) return no('notOffered');         // v8.2 S5：只有上場的五張＋聽膩／新到的能整新（cur.mint）
    if (run.money < (cur.mintPrice | 0)) return no('money');
    return { ok: true, id: cardId, from: from === 'mint' ? null : from || null, price: cur.mintPrice | 0 };
  }
  // 市集的店裡唱盤樂歷：newStalls 開著＝fair.homeLexp（11-27 主線 +20）；關著／沒給＝stall.homeLexp（C 波、I-3a 逐字 +30）
  const mkHomeLexp = content => { const F = fairCfg(content); return nsOn(content) && F && F.homeLexp != null ? Math.max(0, F.homeLexp | 0) : Math.max(0, wcCfg(content).stall.homeLexp | 0); };
  // 轉蛋第 i 次（0 起）的格子（hash01(cur.key#gacha#i)；fair.gacha.cells 六格各 1/6）
  function gachaCell(content, cur, i) {
    const G = fairCfg(content).gacha || {}, cells = (Array.isArray(G.cells) ? G.cells : GACHA_CELLS).filter(x => GACHA_CELLS.includes(x));
    return cells.length ? cells[Math.floor(hash01(cur.key + '#gacha#' + i) * cells.length) % cells.length] : null;
  }
  // 這一輪的攤位格（advance 換輪後、這一輪第 1 位之前；時機＝C 波 stallSession）
  function marketSession(run, content) {
    const ST = wcCfg(content).stall, F = ST.fair, after = run.pos - 1;
    const cpStart = run.cpFrom > 1 && after === run.cpFrom;   // 中繼點開局那一位打完的不算中繼點（＝C 波 CRITIQUE 4.5）
    const cp = isCheckpoint(after, content) && !cpStart, first = after === PER_ROUND && !(run.cpFrom > 1);
    const PAID = ST.paid || [], BLUE = ST.blue || [];
    let tiles;
    if (first) {
      tiles = uniq((F.first || []).filter(k => FAIR_KINDS.includes(k) && !FAIR_FREE.includes(k)));   // 每一趟第一個市集固定組
      // v8.2 S5（dev/v8/build/MAIN.md 第三輪；NOTES-E4）：v8 整新開著（doc＋tag、doc.mint）＝固定組裡 doc.first 那一格（出貨 'home' 店裡唱盤）換成唱片醫生（同一個位置）；
      //   醫生要 newStalls 開著才有。v8 關／沒有快照／doc.first 沒給或不在固定組＝原樣（T8）
      const sw = nsOn(content) && v8On(run, 'doc') && v8On(run, 'tag') && isPlain(run.v8.doc) && run.v8.doc.mint === true && typeof run.v8.doc.first === 'string' ? run.v8.doc.first : null;
      if (sw && tiles.includes(sw) && !tiles.includes('doctor')) tiles[tiles.indexOf(sw)] = 'doctor';
    }
    else {
      const n = Math.max(1, (!cp && run.marketTiles > 0 ? run.marketTiles : F.tiles) | 0);   // 樂歷 Lv4：一般輪 6 攤
      const Wt = F.weights || {};
      // v6 第 2 段（C.repWear）：fair.always＝每個市集都擺的攤（佔一格、不進權重抽；沒給／[]＝逐字現況）
      const AL = uniq((Array.isArray(F.always) ? F.always : []).filter(k => STALL_KINDS.includes(k) && stallUnlocked(run, content, k, after)));
      // 修正棒（11-22 審查）：寄賣還沒領回（run.consign 在）＝不抽寄賣這攤（不然同一張寄賣會被第二張蓋掉、唱片永久消失；C 波 pick 照舊）
      // v143（新牌桌那一趟）：演唱會的票已經一張都不算樂歷（gigRoom 0）＝不擺這一攤。原本從中繼點開局的第一個市集，有一半機會擺出來，擺出來的 17 攤一攤都不能買，還寫「這一趟聽夠了」
      const noGig = v9On(run, 'duel.board') && gigRoom(run, content) <= 0;
      const pool = STALL_KINDS.filter(k => (Wt[k] || 0) > 0 && stallUnlocked(run, content, k, after) && !(k === 'consign' && run.consign) && !(k === 'gig' && noGig) && !AL.includes(k)).map(k => ({ id: k, w: Wt[k] }));
      if (nsOn(content)) {                                         // 第 I 波 I-3b 唱片醫生：每一趟第 doctor.from 個市集起照權重抽（mk.sess＝這一趟之前開過幾個市集）
        const DO = F.doctor || {};
        if (+DO.w > 0 && mkStats(run).sess >= Math.max(1, DO.from | 0) - 1) pool.push({ id: 'doctor', w: +DO.w });
      }
      // 權重不重複抽 n 攤；要合「花錢攤 ≤ paidMax、至少一攤藍框」，不合就換鍵重抽（最多 40 次；照 C 波）
      const nP = Math.max(0, n - AL.length);
      for (let t = 0; t < 40 && !tiles; t++) {
        const f = wcPick(pool, mkKey(run, after, 'kinds' + (t ? '#' + t : '')), nP, null, c => c.w).concat(AL);
        if (f.filter(k => PAID.includes(k)).length <= (F.paidMax | 0) && (!BLUE.length || f.some(k => BLUE.includes(k)))) tiles = f;
      }
      if (!tiles) tiles = wcPick(pool, mkKey(run, after, 'kinds'), nP, null, c => c.w).concat(AL);
    }
    if (cp && !first) tiles.push('market');                       // 中繼點：＋黑膠特賣（扣時段）
    const free = [];
    if (run.consign && run.consign.due <= run.round) {             // 寄賣到期領取（免費；沒領＝留到下一個市集）
      free.push('consignGet');
      // 修正棒（11-22 審查）：三張金邊盤在到期那個市集定好、存在 run.consign.cards（之後的市集照這三張，不重抽、不會越晚領越好）
      if (!Array.isArray(run.consign.cards) || !run.consign.cards.length) run.consign.cards = (stallGoods(run, content, 'consignGet', mkKey(run, after, 'consignGet'), true).cards || []).slice();
    }
    const D = ST.dare;                                             // 踢館帖（免費）：一般輪、這一趟剛打完 ≥ dare.from、上一次不是上一輪 → 35%
    if (!cp && !first && after >= (D.from | 0) && run.dareLast !== after - PER_ROUND && hash01(mkKey(run, after, 'dare')) < D.p) { free.push('dare'); run.dareLast = after; wcStats(run).dareOffer++; }
    if (first || cp) free.push('studio');                         // 錄音室（免費）：每一趟第一個市集＋中繼點
    const post = []; if (cp && !first) post.push('market'); if (first || cp) post.push('studio');   // 退路形狀＝C 波那一輪的 post
    const slots = Math.max(0, (cp ? F.relaySlots : F.slots) | 0), all = tiles.concat(free);
    const S = wcStats(run); S.sess++; if (cp) S.cpSess++; wcAdd(S.picked, '_n', 1); for (const k of all) wcAdd(S.offered, k, 1);
    const M = mkStats(run); M.sess++; M.slots += slots; for (const k of all) wcAdd(M.offered, k, 1);
    if (nsOn(content) && all.includes('snack')) { const O = nsStats(run).offer; O.tea++; if (!first) { O.coffee++; O.sorghum++; } }   // I-3b M4：每杯「出現」幾次（熱美式／高粱第一個市集不擺）
    run.pending = { type: 'stall', mode: 'market', after, pos: run.pos, cp, first, groups: [['dig', 'snack']], pick: null, q: [], k: 0, post, cur: null, done: [],
      tiles: all, free, slots, left: slots, went: {}, acts: {}, seen: {} };
  }
  // 進攤（choose {type:'stallEnter', kind}）：不扣時段；進過、沒做動作就回來的照原貨（seen）。算命打開就翻第一張（＝第一個動作，扣時段）
  function marketEnter(run, content, kind, effects, ans) {
    const p = run.pending;
    if (!isMarket(run)) return 'noMarket';
    if (p.cur) return 'busy';
    if (typeof kind !== 'string' || !p.tiles.includes(kind)) return 'notTile';
    if (p.went[kind]) return 'went';
    if (!p.free.includes(kind) && !(p.left > 0)) return 'noSlot';
    const seen = p.seen[kind];
    if (seen) { delete p.seen[kind]; p.cur = seen; }
    else if (kind === 'consignGet' && run.consign && Array.isArray(run.consign.cards) && run.consign.cards.some(id => cardOf(content, id) && !run.bag.includes(id)))
      p.cur = { kind, key: mkKey(run, p.after, kind), cards: run.consign.cards.filter(id => cardOf(content, id) && !run.bag.includes(id)) };   // 到期那個市集定好的三張
    else p.cur = stallGoods(run, content, kind, mkKey(run, p.after, kind), true);
    if (kind === 'doctor') doctorGoods(run, content, p.cur);       // I-3b：清潔墊照現在的耐聽重算（回攤位再進也一樣）
    effects.push({ enter: kind });
    if (kind === 'fortune' && !(p.acts.fortune > 0) && (p.cur.n | 0) === 0 && (p.cur.order || []).length) return marketAct(run, content, ans ? { act: 'flip', ans } : { act: 'flip' }, effects);
    return null;
  }
  // 「回攤位格」的動作（還沒做動作＝不扣、這攤還能再進）
  const FAIR_BACK = { dig: ['skip'], warehouse: ['skip'], consign: ['skip'], trade: ['done'], market: ['done'], gear: ['done'], doctor: ['done'] };
  function marketAct(run, content, ch, effects) {
    const p = run.pending, cur = p && p.cur;
    if (!cur) return 'noStation';
    const kind = cur.kind, a = ch.act, M = mkStats(run), first = !(p.acts[kind] > 0), free = p.free.includes(kind);
    const isBack = a === 'back' || (FAIR_BACK[kind] || []).includes(a) || (kind === 'gig' && a === 'tickets' && ch.n === 0);
    if (isBack) {
      if (cur.ap && cur.ap.id) return 'apOpen';                    // v16 鑑定攤：他看完了、你還沒挑（錢付了、時段用了）
      // 黑膠特賣福袋開了還沒挑：不能走（不然 $2,500 白花；＝C 波 done 的 bagOpen）
      if (kind === 'market' && cur.bag && cur.bag.some(id => content.cards[id] && !run.bag.includes(id))) return 'bagOpen';
      if (first) p.seen[kind] = cur;
      p.cur = null; M.back++; effects.push({ close: kind });
      return null;
    }
    if (first && !free && !(p.left > 0)) return 'noSlot';
    const r = marketDo(run, content, ch, effects, cur);
    if (typeof r === 'string') return r;
    p.acts[kind] = (p.acts[kind] | 0) + 1;
    if (first) {
      p.went[kind] = 1; wcAdd(wcStats(run).picked, kind, 1); wcAdd(M.went, kind, 1);
      if (!free) { if (p.left === p.slots) wcAdd(M.first, kind, 1); p.left--; M.used++; effects.push({ slot: p.left }); }
    }
    if (r.close) { p.cur = null; effects.push({ close: kind }); }
    return null;
  }
  // 各攤真的動作（回 字串＝錯誤、不動 run；{close}＝成功，close＝做完自動關）。C 波那幾攤照 stallAct 的寫法（stallNext 換成 close）
  function marketDo(run, content, ch, effects, cur) {
    const W = wcCfg(content), ST = W.stall, F = ST.fair, S = wcStats(run), M = mkStats(run), a = ch.act;
    const CLOSE = { close: true }, STAY = { close: false };
    const enter = id => { if (!Array.isArray(run.entered)) run.entered = []; if (!run.entered.includes(id)) run.entered.push(id); };
    const gain = (id, found) => { run.bag.push(id); run.stats.taken.push(id); run.taken++; enter(id); if (found) wcFound(run, id); effects.push({ gainCard: id }); };
    const offered = id => (cur.cards || []).includes(id) && !run.bag.includes(id);
    switch (cur.kind) {
      case 'dig':
        if (a === 'take') { if (!offered(ch.cardId)) return 'notOffered'; gain(ch.cardId, true); S.digTake++; return CLOSE; }
        if (a === 'reroll') {
          if (cur.blind) return 'badAct';                            // v6 盲挑：不能再翻
          const c = ST.reroll * (cur.rolls + 1); if (run.money < c) return 'money';
          wcSpend(run, 'reroll', c); cur.rolls++; S.rerolls++; cur.cards = digDeal(run, content, cur, run.pos); wcRoad(run, cur.cards);
          effects.push({ reroll: cur.rolls, spend: c }); return STAY;
        }
        return 'badAct';
      case 'consignGet':
        if (a === 'take') { if (!offered(ch.cardId)) return 'notOffered'; gain(ch.cardId, true); S.consignGot++; run.consign = null; return CLOSE; }
        if (a === 'skip') { run.consign = null; return CLOSE; }
        return 'badAct';
      case 'trade': case 'market':
        if (a === 'buy') {
          if (!offered(ch.cardId)) return 'notOffered';
          const pr = priceOf(content, ch.cardId); if (pr == null) return 'notOffered'; if (run.money < pr) return 'money';
          wcSpend(run, cur.kind, pr); gain(ch.cardId); run.stats.bought.push(ch.cardId); if (cur.kind === 'trade') S.tradeBuy++; else S.marketBuy++;
          effects.push({ spend: pr });
          // 修正棒（M5；§6.3「做完自動回攤位格」）：同業調貨的貨買光了＝做完、自動回（黑膠特賣還有別的分頁，照舊留著）
          return cur.kind === 'trade' && (cur.cards || []).every(id => run.bag.includes(id)) ? CLOSE : STAY;
        }
        if (a === 'sell') { const q = sellCore(run, content, ch.cardId); if (!q.ok) return q.error; applySell(run, content, ch.cardId, q, effects); return STAY; }
        if (cur.kind === 'market' && a === 'buyRelic') { const e = stallRelic(run, content, cur, ch, effects, true); return e || STAY; }
        if (cur.kind === 'market' && a === 'tickets') { const e = stallTickets(run, content, ch.n, effects); return e || STAY; }
        if (cur.kind === 'market' && a === 'bag') {
          const B = ST.market.bag; if (cur.bags >= B.max || cur.bag) return 'bagLimit'; if (run.money < B.price) return 'money';
          wcSpend(run, 'bag', B.price); cur.bags++; S.bags++;
          const pool = wcPool(content, 0).filter(c => ['epic', 'legendary'].includes(rarity(c))), bk = cur.key + '#bag' + cur.bags;
          cur.bag = wcPick(pool, bk, B.n, wcSkip(run)); cur.bagApex = null;
          if (cur.bag.length && hash01(bk + '#apex') < B.apex) {
            const g = wcPick(wcPool(content, wcTh(content, run.pos, 'gold', run.tier)), bk + '#g', 1, wcSkip(run, cur.bag), null, ctxOwned())[0];
            if (g) { cur.bag[cur.bag.length - 1] = g; cur.bagApex = g; }
          }
          wcRoad(run, cur.bag); effects.push({ spend: B.price }); return STAY;
        }
        if (cur.kind === 'market' && a === 'bagTake') { if (!cur.bag || !cur.bag.includes(ch.cardId) || run.bag.includes(ch.cardId)) return 'notOffered'; gain(ch.cardId); run.stats.bought.push(ch.cardId); cur.bag = null; return STAY; }
        return 'badAct';
      case 'gear':                                                 // 小物攤（配件那半＝C 波器材行：買一件就走）
        if (a === 'buyRelic') {
          if (cur.gacha && cur.bought) return 'relicOnce';           // I-3b：有轉蛋機時攤子不會買一件就關，一次進攤還是只能買一件
          const e = stallRelic(run, content, cur, ch, effects, true); if (e) return e; S.gearBuy++;
          if (!cur.gacha) return CLOSE;
          cur.bought = ch.relicId;
          return cur.gacha.n >= cur.gacha.price.length ? CLOSE : STAY;   // 轉蛋還能轉＝留著（「回攤位」＝done／back）
        }
        if (a === 'gacha' && cur.gacha) {                            // 第 I 波 I-3b 轉蛋機：第 i 次 price[i]；格子＝hash01(cur.key#gacha#i)；當場生效（畫面：搖桿、蛋掉出來、點蛋打開＝停住等點）
          const g = cur.gacha, i = g.n | 0; if (i >= g.price.length) return 'gachaMax';
          const pr = g.price[i] | 0; if (run.money < pr) return 'money';
          const cell = gachaCell(content, cur, i); if (!cell) return 'badAct';
          const G = F.gacha || {}, NS = nsStats(run), out = { gacha: i, cell };
          if (pr) { wcSpend(run, 'gacha', pr); out.spend = pr; }
          if (cell === 'gold') {                                     // 金邊盤一張進包包（抽不到＝改給 cash）
            const id = wcPick(wcPool(content, wcTh(content, run.pos, 'gold', run.tier)), cur.key + '#gacha#' + i + '#g', 1, wcSkip(run), null, ctxOwned())[0];
            if (id) { gain(id, true); out.card = id; } else { const n = Math.max(0, G.cash | 0); wcEarn(run, 'gacha', n); out.cash = n; }
          } else if (cell === 'cash') { const n = Math.max(0, G.cash | 0); wcEarn(run, 'gacha', n); out.cash = n; }
          else if (cell === 'heal') { const h0 = run.hp; run.hp = run.maxHp; out.hp = run.hp - h0; }
          else if (cell === 'relic') {                               // 配件一件（配件格滿＝改給 relicCash）
            const rid = relicN(run, content) < CFG.relicMax ? wcRelics(run, content, cur.key + '#gacha#' + i, Infinity, true).filter(id => !(cur.relics || []).includes(id))[0] || null : null;   // 先扣攤上那兩件再取第一件（測試棒 15c2：先取 1 件再扣＝取到攤上那件就變成錢）
            if (rid && relicGive(run, content, rid, null).ok) { run.stats.relicsGot.push(rid); out.relic = rid; NS.relic++; }   // 發配件的單一入口（wcRelics 已經濾過撞主修的）
            else { const n = Math.max(0, G.relicCash | 0); wcEarn(run, 'gacha', n); out.cash = n; }
          } else if (cell === 'bump') {                              // 這一輪下一位客人品味 +n（「他也來轉了一顆」；記在 run.fortune 一筆 omen、src 'gacha'＝guestDef 加、來客條頭像標）
            const r0 = (run.round - 1) * PER_ROUND, j = run.pos - r0 - 1, id = (run.order || [])[j];
            if (id && j >= 0 && j < PER_ROUND) {
              const f = { slip: 'omen', round: run.round, pos: run.pos, id, atk: Math.max(0, G.bumpAtk | 0), src: 'gacha' };
              run.fortune = fortunesOf(run).concat([f]); out.bump = { pos: f.pos, id, atk: f.atk };
            }
          } else if (cell === 'ouch') { const h0 = run.hp; run.hp = Math.max(1, run.hp - Math.max(0, G.ouch | 0)); out.hp = run.hp - h0; }
          g.n = i + 1; g.last = Object.assign({}, out);
          NS.spins[i] = (NS.spins[i] | 0) + 1; NS.cells[cell] = (NS.cells[cell] | 0) + 1; if (i === 0) NS.gearSpin++;
          effects.push(out);
          return g.n >= g.price.length && (cur.bought || !(cur.relics || []).length) ? CLOSE : STAY;
        }
        return 'badAct';
      case 'doctor': {                                             // 第 I 波 I-3b 唱片醫生：wash {cardId}＝聽膩全清、耐聽回滿；press {cardId, attr}＝這一輪新到的那張挑一軸 +star（每張 1 次、每趟 pressMax 張）
        const D = F.doctor || {}, NS = nsStats(run);
        if (!(cur.n < cur.max)) return 'doctorMax';
        if (a === 'wash') {
          if (!(cur.worn || []).includes(ch.cardId) || !run.bag.includes(ch.cardId)) return 'notWorn';
          if (run.money < cur.wash) return 'money';
          const w = run.wear[ch.cardId], n0 = isPlain(w) ? w.n | 0 : 0;
          if (cur.wash) wcSpend(run, 'doctor', cur.wash);
          delete run.wear[ch.cardId];
          NS.wash++; NS.washN += n0;
          effects.push(cur.wash ? { wash: ch.cardId, layers: n0, spend: cur.wash } : { wash: ch.cardId, layers: n0 });
        } else if (a === 'press') {
          const id = ch.cardId, c = cardOf(content, id), cap = pressCap(content);
          if (!c || !run.bag.includes(id) || !docFresh(run).includes(id)) return 'notFresh';
          const pl0 = plusOf(run, id), c1 = pl0 && pl0.keep ? pressCopy(c, pl0, cap) : c;   // v7 A3 保留星數的戰利品：照壓過的星數算、疊在同一筆 run.plus 上（press 記醫生壓的那軸）
          if (!pressFree(pl0)) return 'pressed';
          if (!(cur.pressLeft > 0)) return 'pressMax';
          if (!ATTRS.includes(ch.attr)) return 'badAttr';
          if (star(c1, ch.attr) >= cap) return 'maxStar';
          if (run.money < cur.press) return 'money';
          if (cur.press) wcSpend(run, 'doctor', cur.press);
          const k = Math.max(1, D.star | 0), pl = { c: 0, o: 0, h: 0 }; pl[ch.attr] = Math.min(k, cap - star(c1, ch.attr));
          if (!isPlain(run.plus)) run.plus = {};
          if (pl0) { pl0[ch.attr] = (pl0[ch.attr] | 0) + pl[ch.attr]; pl0.press = ch.attr; } else run.plus[id] = pl;
          run.pressN = Math.max(0, run.pressN | 0) + 1;
          NS.press++; NS.pressAx[ch.attr]++;
          effects.push(cur.press ? { press: id, attr: ch.attr, n: pl[ch.attr], spend: cur.press } : { press: id, attr: ch.attr, n: pl[ch.attr] });
        } else if (a === 'mint') {                                 // v8 整新 {cardId}：包包一張變近全新（原本有首版／簽名＝換掉；畫面先問）。effects {mint, from, spend}＋{tagCard, k:'mint'}
          if (!Array.isArray(cur.mint)) return 'badAct';
          if (!((cur.mintN | 0) < (cur.mintMax | 0))) return 'mintMax';
          const id = ch.cardId;
          if (!run.bag.includes(id) || !cardOf(content, id)) return 'notInBag';
          if (tagAce(run, content, id)) return 'ace';
          if ((tagOf(run, id) === 'mint' && !condDirty(run, id)) || condMinted(run, id)) return 'minted';   // 片況：已經平整但有雜音＝還能整新（籤不變、洗乾淨）
          if (!cur.mint.includes(id)) return 'notOffered';              // v8.2 S5：候選＝上場的五張＋聽膩／新到的（doctorGoods）
          if (run.money < (cur.mintPrice | 0)) return 'money';
          const t = tagSet(run, content, id, 'mint');
          if (!t.ok) return t.error;
          if (cur.mintPrice) wcSpend(run, 'doctor', cur.mintPrice | 0);
          cur.mintN = (cur.mintN | 0) + 1; v8Stats(run).mint++;
          effects.push(Object.assign({ mint: id, from: t.from }, cur.mintPrice ? { spend: cur.mintPrice | 0 } : {}, condOn(run) ? { cond: condMint(run, id) } : {}), { tagCard: id, k: 'mint' });
        } else return 'badAct';
        cur.n++; doctorGoods(run, content, cur);
        return doctorCan(run, cur) ? STAY : CLOSE;
      }
      case 'warehouse':
        if (a === 'relic') { const e = stallRelic(run, content, cur, ch, effects, false); if (e) return e; return CLOSE; }
        if (a === 'take') { if (!offered(ch.cardId)) return 'notOffered'; gain(ch.cardId, true); return CLOSE; }
        return 'badAct';
      case 'snack': {                                              // 飲料攤：一次一杯（I-3a 只有冬瓜茶：回聲望、免費）
        if (a !== 'drink') return 'badAct';
        const d = (cur.drinks || []).find(x => x && x.kind === ch.kind); if (!d) return 'notOffered';
        if (d.kind === 'tea' && cur.teaDone) return 'notOffered';     // v6 第 2 段 plus：冬瓜茶一次進攤一杯
        if (run.money < d.price) return 'money';
        if (d.price) wcSpend(run, 'drink', d.price);
        if (d.kind !== 'tea') {                                    // 第 I 波 I-3b 熱美式／高粱：接下來 n 位有效（advance 每打完一位 −1；切磋不走 advance＝不扣）；同時只有一杯（新點的取代舊的）
          const prev = drinkOf(run, content);
          run.drink = { kind: d.kind, left: d.n | 0 }; nsStats(run).drink[d.kind]++;
          effects.push(Object.assign({ drink: d.kind, left: d.n | 0 }, d.price ? { spend: d.price } : {}, prev ? { replaced: prev.kind } : {})); return CLOSE;
        }
        const h0 = run.hp; run.hp = Math.min(run.maxHp, run.hp + (d.full ? run.maxHp : Math.max(0, d.hp | 0))); S.snackHp += run.hp - h0; M.tea++; M.teaHp += run.hp - h0;
        if (nsOn(content)) nsStats(run).drink.tea++;                 // I-3b：M4 要算冬瓜茶出現時被點（開著才記）
        const wid = d.wash ? teaWashPick(run, content, ch.cardId) : null;   // v6 第 2 段：冬瓜茶順便讓一張唱片耐聽回滿（ch.cardId＝玩家挑的；沒給＝最膩那張，上場的優先）
        if (wid) { delete run.wear[wid]; M.teaWash = (M.teaWash | 0) + 1; }
        effects.push(Object.assign({ drink: d.kind, hp: run.hp - h0 }, wid ? { teaWash: wid } : {}));   // teaWash（不叫 wash：唱片醫生的 effects 用 wash）
        if (d.plus && (cur.drinks || []).some(x => x && x.kind !== 'tea')) { cur.teaDone = 1; return STAY; }   // v6 plus：喝完還可以再點一杯付費的（不另扣時段）
        return CLOSE;
      }
      case 'gig':
        if (a === 'tickets') { if (!(Number.isInteger(ch.n) && ch.n > 0)) return 'badN'; const e = stallTickets(run, content, ch.n, effects); if (e) return e; return CLOSE; }
        return 'badAct';
      case 'promo':
        if (a !== 'ok') return 'badAct';
        lexpAdd(run, 'promo', ST.promoLexp); effects.push({ shelf: (cur.cards || []).slice(), lexp: ST.promoLexp }); return CLOSE;
      case 'fortune': {                                            // 翻籤：第 1 張打開就翻（免費）、第 2 張 price[1]、第 3 張 price[2]（25% 凶籤）
        if (cur.ap) {                                              // v16 鑑定攤：appr {cardId}＝付錢、他說出兩樣；apprPick {k}＝挑一樣貼上（k null＝留著原本的；本來沒有籤的一定要挑）
          const A = cur.ap, id = ch.cardId;
          if (a === 'appr') {
            if (A.id) return 'apOpen';
            if (A.n >= A.price.length) return 'apMax';
            if (!apCan(run, content, id)) return run.bag.includes(id) ? 'ace' : 'notInBag';
            const pr = A.price[A.n]; if (run.money < pr) return 'money';
            if (pr) wcSpend(run, 'fortune', pr);
            A.was = tagOf(run, id); A.opts = apOpts(run, cur, id); A.id = id;
            M.flips[A.n] = (M.flips[A.n] | 0) + 1;
            effects.push(pr ? { appr: id, opts: A.opts.slice(), spend: pr } : { appr: id, opts: A.opts.slice() });
            return STAY;
          }
          if (a !== 'apprPick' || !A.id) return 'badAct';
          const k = ch.k == null ? null : ch.k; if (k === null ? !A.was : !A.opts.includes(k)) return 'badTag';
          const it = A.id, from = A.was, t = k && run.bag.includes(it) ? tagSet(run, content, it, k) : null; if (t && !t.ok) return t.error;
          A.n++; A.id = A.opts = A.was = null;
          effects.push({ apprGot: it, k, from }); if (k) effects.push({ tagCard: it, k });
          return A.n >= A.price.length ? CLOSE : STAY;
        }
        if (a !== 'flip') return 'badAct';
        const i = cur.n | 0, order = cur.order || []; if (i >= order.length) return 'noSlip';
        const pr = Math.max(0, ((cur.price || [])[i]) | 0); if (run.money < pr) return 'money';
        if (pr) wcSpend(run, 'fortune', pr);
        moodNote(run, ch.ans, i);                                  // I-3b 店主 11-23：翻這張之前問的心情題（畫面給；sim 不給＝不記）
        const slip = fortuneSlip(run, content, cur, i);
        cur.slips[i] = slip; cur.n = i + 1;
        run.fortune = fortunesOf(run).concat([slip]);
        M.flips[i] = (M.flips[i] | 0) + 1;
        effects.push(pr ? { flip: i, slip, spend: pr } : { flip: i, slip });
        if (slip.slip === 'omen') { M.omen++; effects.push({ omen: { pos: slip.pos, id: slip.id, atk: slip.atk } }); }
        return cur.n >= order.length ? CLOSE : STAY;
      }
      case 'consign':
        if (a === 'consign') {
          if (run.consign) return 'consignBusy';                   // 修正棒：上一張還沒領回＝不能再寄（市集不會抽到；舊存檔／強制擺的攤位格才會遇到）
          if (!run.bag.includes(ch.cardId) || run.bag.length - 1 < bagFloor(run) || isGift(run, content, ch.cardId) || isSeed(run, content, ch.cardId) || wallGot(run, ch.cardId) || tagHas(tagOf(run, ch.cardId), 'promo')) return 'badConsign';
          if (condWorse(run, ch.cardId)) return 'badCond';         // 片況：有雜音的、洗過的不收
          run.bag.splice(run.bag.indexOf(ch.cardId), 1);
          if (Array.isArray(run.found) && run.found.includes(ch.cardId)) run.found.splice(run.found.indexOf(ch.cardId), 1);
          run.consign = { card: ch.cardId, due: run.round + ST.consignRounds }; S.consign++; effects.push({ loseCard: ch.cardId, consign: true });
          return CLOSE;
        }
        return 'badAct';
      case 'home':
        if (a !== 'ok') return 'badAct';
        if (ch.cardId != null && !run.bag.includes(ch.cardId)) return 'notOffered';
        { const hl = mkHomeLexp(content); lexpAdd(run, 'home', hl); if (ch.cardId != null) { cur.played = ch.cardId; effects.push({ nowPlaying: ch.cardId }); }
          effects.push({ lexp: hl }); return CLOSE; }
      case 'studio':                                               // 錄音室（免費）：?fac=1 試錄派樹下一格（record）或錄 demo（ok：樂歷 +15）
        if (a === 'record') {
          const N = (cur.nodes || []).find(x => x && x.id === ch.node); if (!N || !run.fac) return 'notOffered';
          studioRecord(run, content, N); M.trial++; effects.push({ record: N.id }); return CLOSE;
        }
        if (a !== 'ok') return 'badAct';
        lexpAdd(run, 'demo', ST.demoLexp); M.demo++; effects.push({ lexp: ST.demoLexp }); return CLOSE;
      case 'dare':
        if (a === 'accept') {
          if (!['tough', 'tank'].includes(ch.mode)) return 'badMode';
          run.dare = { round: run.round, mode: ch.mode }; S.dareAccept++; if (ch.mode === 'tough') S.dareTough++; else S.dareTank++;
          effects.push({ dare: ch.mode }); return CLOSE;
        }
        if (a === 'decline') return CLOSE;
        return 'badAct';
    }
    return 'badAct';
  }
  // 收攤：剩下時段 ×slotCash；錄音室沒錄＝自動錄 demo（＝C 波收攤後錄音室照走）；寄賣沒領＝留到下一個市集（run.consign 不動）。回這次給的錢
  function marketLeave(run, content, effects) {
    const p = run.pending, F = fairCfg(content), M = mkStats(run), left = Math.max(0, p.left | 0);
    const cash = left * Math.max(0, F.slotCash | 0);
    wcEarn(run, 'leave', cash); wcStats(run).leave++;
    M.leftSum += left; if (left > 0) M.leftAny++;
    if (p.tiles.includes('studio') && !p.went.studio) { const L = wcCfg(content).stall.demoLexp; lexpAdd(run, 'demo', L); M.demo++; effects.push({ lexp: L, demo: true }); }
    run.pending = null;                                            // 上場制那幾輪：run.lineupDue 還在＝來客畫面開上場面板（I-2 那條路）
    return cash;
  }
  // 這一位的王牌（＝fightSetup：他自己帶的、藏家照 run.bossCard／bossAce）
  function guestAceOf(run, content, g) {
    if (g.ace) return g.ace;
    if (g.boss && (run.bossCard || run.bossAce)) { const id = run.bossCard || (content.aces || {})[run.bossAce]; return id ? cardOf(content, id) : null; }
    return null;
  }
  // 籤上那位客人帶不帶王牌（畫面：「最大一張」要不要寫「王牌以外」；只讀）
  function slipAce(run, content, x) {
    const id = x && x.id && x.pos ? x.id : null; if (!run || !id) return false;
    try { const g = guestDef(run, content, id, x.pos); return !!(g && guestAceOf(run, content, g)); } catch (e) { return false; }
  }
  // 翻開第 i 張籤（決定性：cur.key＝market#打完第幾位#fortune；guestDef 只讀）
  function fortuneSlip(run, content, cur, i) {
    const FT = fairCfg(content).fortune || {}, rd = run.round, r0 = (rd - 1) * PER_ROUND, order = run.order || [];
    const posOf = cls => { for (let j = 0; j < PER_ROUND; j++) if (classAt(r0 + j + 1) === cls) return r0 + j + 1; return null; };
    const gAt = pos => order[pos - r0 - 1] ? guestDef(run, content, order[pos - r0 - 1], pos) : null;
    const ratio = g => { const n = { c: 0, o: 0, h: 0 }; for (const c of g.deck) n[topAttr(c)]++; return n; };
    if (i === 2 && hash01(cur.key + '#omen') < (+FT.omen || 0)) {   // 第 3 張：凶籤「隔牆有耳」——這一輪還沒打的一般客人裡挑一位，品味 +omenAtk
      const ns = []; for (let j = 0; j < PER_ROUND; j++) { const pos = r0 + j + 1; if (classAt(pos) === 'normal' && pos >= run.pos && order[j]) ns.push(pos); }
      if (ns.length) { const pos = ns[Math.floor(hash01(cur.key + '#omenWho') * ns.length) % ns.length]; return { slip: 'omen', round: rd, pos, id: order[pos - r0 - 1], atk: Math.max(0, FT.omenAtk | 0) }; }
    }
    const s = (cur.order || [])[i];
    if (s === 'boss' || s === 'elite') {
      const pos = posOf(s), g = pos && gAt(pos); if (!g) return { slip: s, round: rd, pos: null, id: null, ratio: { c: 0, o: 0, h: 0 } };
      const x = { slip: s, round: rd, pos, id: g.id, ratio: ratio(g) };
      if (s === 'boss') { const A = guestAceOf(run, content, g); x.ace = A ? A.id : null; }
      return x;
    }
    if (s === 'aces') {
      const list = [];
      for (let j = 0; j < PER_ROUND; j++) { const pos = r0 + j + 1, g = gAt(pos); if (!g) continue; const A = guestAceOf(run, content, g); if (A) list.push({ pos, id: g.id, ace: A.id, attr: topAttr(A) }); }
      return { slip: 'aces', round: rd, list };
    }
    // top：菁英牌單裡總星最大的那張（不含王牌；星＝加星後；同分 id 小的）
    const pos = posOf('elite'), g = pos && gAt(pos);
    const best = g ? g.deck.slice().sort((x, y) => power(y) - power(x) || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0))[0] : null;
    return { slip: 'top', round: rd, pos, id: g ? g.id : null, card: best ? best.id : null, c: star(best, 'c'), o: star(best, 'o'), h: star(best, 'h') };
  }
  // run.fortune 一律當陣列讀（null＝[]；C 波物件＝一筆 slip 'boss'）
  function fortunesOf(run) {
    const f = run && run.fortune;
    if (Array.isArray(f)) return f.filter(x => isPlain(x) && FORTUNE_SLIPS.includes(x.slip));
    if (isPlain(f) && Number.isInteger(f.pos)) return [Object.assign({ slip: 'boss', round: roundOf(f.pos) }, f)];
    return [];
  }
  // ---------- 第 I 波 I-3b 算命攤接主站心情選歌題庫（店主 11-23；RULING「算命接心情選歌題庫」）----------
  //   題庫＝repo 根目錄 mood-quiz.json（questions、vectors、targets、moods）＋mood-bank.json（cards、passages）；畫面進算命攤才 fetch、快取，抓不到＝照 I-3a 翻籤。
  //   引擎不存題庫、只給純函式；不影響任何數字（sim 不用題庫）。翻每一張籤之前問一題（moodAsk：雜湊抽、這一趟不重複；開場題的抽法照主站 prepare：
  //   鑑別度 4 次方加權），玩家點選項＝翻那張（stallEnter／stallAct flip 帶 ans {q, o}）；翻滿三張答了三題 → moodResult（照主站 classify：vectors 加總×軸權重、
  //   太弱＝balance、比方向）→ 心情名＋卡池裡那個心情有段落的一張（不抽頂點卡：不上架、進想要清單沒作用）＋一段 passages 原文。想要清單由畫面加（save.want）
  const MOOD_AX = ['E', 'M', 'X', 'O', 'S'];
  const MOOD_CACHE = typeof WeakMap === 'function' ? new WeakMap() : null;
  // 翻第 i 張時答的那一題（pending.moodAns[i]、run.moodSeen）；形狀不對＝不記
  function moodNote(run, ans, i) {
    if (!isPlain(ans) || typeof ans.q !== 'string' || !ans.q || ans.q.length > 40 || !Number.isInteger(ans.o) || ans.o < 0 || ans.o > 9) return;
    const p = run.pending; if (!p || p.type !== 'stall') return;
    if (!Array.isArray(p.moodAns)) p.moodAns = [];
    while (p.moodAns.length < i) p.moodAns.push(null);
    p.moodAns[i] = { q: ans.q, o: ans.o };
    if (!Array.isArray(run.moodSeen)) run.moodSeen = [];
    if (!run.moodSeen.includes(ans.q)) { run.moodSeen.push(ans.q); if (run.moodSeen.length > 200) run.moodSeen = run.moodSeen.slice(-200); }
  }
  // 題庫預算（照主站 DipMood.prepare：每題對每個心情的分離度加總 → 開場權重＝分離度 4 次方）；quiz 物件快取
  function moodPrep(quiz) {
    if (!quiz || !Array.isArray(quiz.questions) || !isPlain(quiz.vectors) || !isPlain(quiz.targets)) return null;
    if (MOOD_CACHE && MOOD_CACHE.has(quiz)) return MOOD_CACHE.get(quiz);
    const dot = (a, b) => MOOD_AX.reduce((t, k) => t + ((a && a[k]) || 0) * ((b && b[k]) || 0), 0);
    const moods = Object.keys(quiz.targets).filter(k => !k.startsWith('_') && k !== 'balance');
    const rows = quiz.questions.filter(q => q && typeof q.id === 'string' && Array.isArray(q.o) && q.o.length && q.o.every((_, i) => isPlain(quiz.vectors[q.id + '-' + i]))).map(q => {
      let t = 0; for (const m of moods) { const sc = q.o.map((_, i) => dot(quiz.vectors[q.id + '-' + i], quiz.targets[m])); t += Math.max(...sc) - Math.min(...sc); }
      return { q, w: Math.pow(Math.max(t, 0.01), 4) };
    });
    const P = { rows, moods };
    if (MOOD_CACHE) MOOD_CACHE.set(quiz, P);
    return P;
  }
  const moodKey = (run, s) => isMarket(run) ? mkKey(run, run.pending.after, 'fortune#mood#' + s) : wcKey(run, 'mood#' + s);
  // moodAsk(run, quiz, i) -> 題目（quiz.questions 那個物件：{id, q, o}）| null：翻第 i 張（0 起）之前問的那一題。這一趟問過的（run.moodSeen）、這一攤答過的不再出（全問過＝重新開始）
  function moodAsk(run, quiz, i) {
    const P = moodPrep(quiz); if (!P || !P.rows.length || !run) return null;
    const p = run.pending, used = new Set([].concat(Array.isArray(run.moodSeen) ? run.moodSeen : [], p && Array.isArray(p.moodAns) ? p.moodAns.filter(Boolean).map(x => x.q) : []));
    let rows = P.rows.filter(r => !used.has(r.q.id)); if (!rows.length) rows = P.rows;
    const tot = rows.reduce((t, r) => t + r.w, 0); let x = hash01(moodKey(run, 'q' + (i | 0))) * tot;
    for (const r of rows) { x -= r.w; if (x < 0) return r.q; }
    return rows[rows.length - 1].q;
  }
  // 主站 classify：答的選項向量相加 × 軸權重；長度 < _minMagnitude＝balance；不然縮到 2.4 長、找最近的心情
  function moodOf(quiz, answers) {
    if (!quiz || !isPlain(quiz.vectors) || !isPlain(quiz.targets)) return null;
    const T = quiz.targets, w = isPlain(T._axisWeight) ? T._axisWeight : {}, sum = {};
    for (const k of MOOD_AX) sum[k] = 0;
    for (const a of answers || []) { const v = a && quiz.vectors[a.q + '-' + a.o]; if (isPlain(v)) for (const k of MOOD_AX) sum[k] += +v[k] || 0; }
    for (const k of MOOD_AX) sum[k] *= w[k] != null ? +w[k] : 1;
    const m0 = Math.hypot(...MOOD_AX.map(k => sum[k]));
    if (m0 < (T._minMagnitude != null ? +T._minMagnitude : 1.8)) return 'balance';
    const sc = 2.4 / m0;
    return Object.keys(T).filter(k => !k.startsWith('_') && k !== 'balance' && isPlain(T[k]))
      .map(m => [m, Math.hypot(...MOOD_AX.map(k => sum[k] * sc - (+T[m][k] || 0)))]).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  }
  // 卡池索引：「藝人|專輯」小寫 → 非頂點卡 id（content.cards 快取）
  function moodIndex(content) {
    const cards = (content && content.cards) || {};
    if (MOOD_CACHE && MOOD_CACHE.has(cards)) return MOOD_CACHE.get(cards);
    const ix = {};
    for (const id of Object.keys(cards).sort()) { const c = cards[id]; if (!c || TIERS.includes(c.tier)) continue; const k = (String(c.artist) + '|' + String(c.album)).toLowerCase(); if (!(k in ix)) ix[k] = id; }
    if (MOOD_CACHE) MOOD_CACHE.set(cards, ix);
    return ix;
  }
  // moodResult(run, content, quiz, bank, {owned(id), want:[ids]}) -> null（還沒答滿三題）| {mood, name, situation, id, key, passage, pi, answers}
  //   這個心情有段落、在遊戲卡池（非頂點）的那幾張裡雜湊挑一張（先挑沒擁有、不在想要清單的；沒有＝全部；這個心情一張都沒有＝照主站借鄰居心情）；段落照原文一字不改
  function moodResult(run, content, quiz, bank, o) {
    o = o || {};
    const p = run && run.pending, ans = p && Array.isArray(p.moodAns) ? p.moodAns.slice(0, 3) : [];
    if (ans.length < 3 || !ans.every(x => isPlain(x))) return null;
    const mood = moodOf(quiz, ans); if (!mood || !bank || !isPlain(bank.passages)) return null;
    const ix = moodIndex(content), own = typeof o.owned === 'function' ? o.owned : () => false, want = Array.isArray(o.want) ? o.want : [];
    const poolFor = m => Object.keys(bank.passages).filter(k => ix[k] && Array.isArray((bank.passages[k] || {})[m]) && bank.passages[k][m].length).sort();
    let m = mood, keys = poolFor(mood);
    if (!keys.length) for (const nb of ((quiz.targets && quiz.targets._neighbors) || {})[mood] || []) { const k2 = poolFor(nb); if (k2.length) { m = nb; keys = k2; break; } }
    if (!keys.length) return null;
    const fresh = keys.filter(k => { const id = ix[k]; let ow = false; try { ow = !!own(id); } catch (_) { ow = false; } return !ow && !want.includes(id); });
    const L = fresh.length ? fresh : keys, key = L[Math.floor(hash01(moodKey(run, 'card')) * L.length) % L.length];
    const lines = bank.passages[key][m], pi = Math.floor(hash01(moodKey(run, 'line#' + key)) * lines.length) % lines.length;
    const M = (quiz.moods || {})[mood] || {};
    return { mood, name: M.name || '', situation: M.situation || '', id: ix[key], key, passage: String(lines[pi]), pi, answers: ans.map(x => ({ q: x.q, o: x.o })), ...(m !== mood ? { borrowed: m } : {}) };
  }
  // 錄音室試錄（SPEC-D §3.8）：三條路線各自的下一格（比永久點到的多一層；III 要 run.fac.lv3；深耕已點＝試 +1 級；soon 不出；
  //   start 節點那項本派選項已拿過＝不出；這一趟試過的路線不再出）；trialNodes 滿 fair.studioMax 格＝[]
  function studioOffer(run, content) {
    if (!run || !isPlain(run.fac) || !facCfg(content)) return [];
    const tn = isPlain(run.fac.trialNodes) ? run.fac.trialNodes : {}, tal = isPlain(run.fac.tal) ? run.fac.tal : {}, picks = run.fac.picks || {};
    if (Object.keys(tn).filter(k => tn[k] > 0).length >= (fairCfg(content).studioMax | 0)) return [];
    const out = [];
    for (const path of ['a', 'b', 'c']) {
      if (Object.keys(tn).some(id => tn[id] > 0 && treePathOf(id) === path)) continue;
      let L = 0; for (let l = 1; l <= 3; l++) if (nonNeg(tal[path + l]) > 0) L = l;
      let N = null, k = 1;
      if (L < 3) { N = treeNode(content, run.ace, path + (L + 1)); if (L + 1 >= 3 && run.fac.lv3 !== true) N = null; }
      else { const D = treeNode(content, run.ace, path + 3); if (D && D.op === 'deep' && nonNeg(tal[D.id]) < treeMaxOf(D)) { N = D; k = nonNeg(tal[D.id]) + 1; } }
      if (!treeLive(N)) continue;
      if (N.op === 'start' && N.pick && picks[N.pick] > 0) continue;
      out.push({ id: N.id, path, layer: treeLayer(N.id), name: N.name || '', text: N.text || '', op: N.op, k });
    }
    return out;
  }
  // 試錄一格：這一趟生效（run.fac.tal 加一級；trialNodes 記著＝永久點數＝tal − trialNodes）。start 節點（'start' 模式）＝開局就有那項本派選項
  function studioRecord(run, content, N) {
    run.fac.trialNodes = Object.assign({}, isPlain(run.fac.trialNodes) ? run.fac.trialNodes : {}); run.fac.trialNodes[N.id] = 1;
    run.fac.tal = Object.assign({}, isPlain(run.fac.tal) ? run.fac.tal : {}); run.fac.tal[N.id] = nonNeg(run.fac.tal[N.id]) + 1;
    const T = treeNode(content, run.ace, N.id);
    if (T && T.op === 'start' && treeMode(content) === 'start') {
      const P = facPickDef(content, run.ace, T.pick);
      if (P && !(run.fac.picks[P.id] > 0)) { run.fac.picks[P.id] = 1; if (P.op === 'maxHp') { const n = P.n | 0; run.maxHp += n; run.hp += n; } }
    }
  }
  // 給畫面的攤位格（市集 pending 才有）：{slots, left, cash, leaveCash, tiles:[{kind, free, went, can, paid, blue}], cur}
  function marketView(run, content) {
    if (!isMarket(run)) return null;
    const p = run.pending, ST = wcCfg(content).stall, F = ST.fair, cash = Math.max(0, F.slotCash | 0);
    const tiles = p.tiles.map(kind => {
      const free = p.free.includes(kind), went = !!p.went[kind];
      return { kind, free, went, can: !went && !p.cur && (free || p.left > 0), paid: (ST.paid || []).includes(kind), blue: (ST.blue || []).includes(kind) };
    });
    return { slots: p.slots, left: p.left, cash, leaveCash: Math.max(0, p.left | 0) * cash, tiles, cur: p.cur ? p.cur.kind : null };
  }
  // 讀檔整理（畫面 loadSave，fixWaveC 之後叫；回 true＝有改）：fortune 物件→陣列、樂歷三格的鍵、市集 pending 形狀
  function fixMarket(run, content) {
    if (!run || typeof run !== 'object') return false;
    const before = JSON.stringify(run), has = id => typeof id === 'string' && !!cardOf(content, id);
    if (run.fortune != null) { const f = fortunesOf(run); run.fortune = Array.isArray(run.fortune) || f.length ? f : null; }
    if (isPlain(run.consign) && 'cards' in run.consign) {          // 寄賣到期定好的三張（修正棒）：不在卡池的拿掉、空了＝下一個市集重定
      const cs = Array.isArray(run.consign.cards) ? run.consign.cards.filter(has) : [];
      if (cs.length) run.consign.cards = cs; else delete run.consign.cards;
    }
    for (const k of ['marketTiles', 'fortuneFree', 'digN']) if (k in run && !(Number.isInteger(run[k]) && run[k] > 0)) delete run[k];
    if (isPlain(run.fac) && 'lv3' in run.fac && run.fac.lv3 !== true) delete run.fac.lv3;
    // 第 I 波 I-3b（有才有、只驗型別）：plus {id:{c,o,h}}（不在卡池、全 0 的拿掉）、pressN（非負整數；壞＝照 plus 幾張）、drink（{kind 熱美式／高粱, left>0}｜null）、moodSeen（字串陣列）
    if ('plus' in run) {
      if (!isPlain(run.plus)) run.plus = {};
      for (const id of Object.keys(run.plus)) {
        const x = run.plus[id], y = { c: 0, o: 0, h: 0 }; let any = false;
        const kp = isPlain(x) && x.keep === 1 && (v7On(run, 'a3') || v17On(run));   // v7 A3 保留星數的戰利品：差值可正可負（−6…6）；keep／press 留著。A3 沒開的一趟＝照舊（負的清掉、不認 keep）
        if (has(id) && isPlain(x)) for (const a of ATTRS) { const k = Number.isInteger(x[a]) && (kp ? x[a] >= -6 && x[a] <= 6 : x[a] > 0) ? x[a] : 0; y[a] = k; if (k) any = true; }
        if (kp && (any || ATTRS.includes(x.press))) { y.keep = 1; any = true; if (ATTRS.includes(x.press)) y.press = x.press; }   // 醫生壓回原卡星數的（差值全 0）也留著：那張已經壓過一次
        if (any) run.plus[id] = y; else delete run.plus[id];
      }
    }
    if ('pressN' in run && !(Number.isInteger(run.pressN) && run.pressN >= 0)) run.pressN = isPlain(run.plus) ? Object.keys(run.plus).filter(id => !pressFree(run.plus[id])).length : 0;
    // v7 A3：領獎畫面記的「他打出來那個版本」（pending.kept {id:{c,o,h}}，有才有）：不是候選、不在卡池、星數不是 1–7 的整數的拿掉；空了整個鍵拿掉
    { const p = run.pending;
      if (isPlain(p) && p.type === 'reward' && 'kept' in p) {
        const K = isPlain(p.kept) && v7On(run, 'a3') ? p.kept : {};
        for (const id of Object.keys(K)) if (!(has(id) && Array.isArray(p.cards) && p.cards.includes(id) && isPlain(K[id]) && ATTRS.every(a => Number.isInteger(K[id][a]) && K[id][a] >= 1 && K[id][a] <= 7))) delete K[id];
        if (Object.keys(K).length) p.kept = K; else delete p.kept;
      } }
    if ('drink' in run && run.drink !== null && !(isPlain(run.drink) && ['coffee', 'sorghum'].includes(run.drink.kind) && Number.isInteger(run.drink.left) && run.drink.left > 0)) run.drink = null;
    if ('moodSeen' in run) { if (Array.isArray(run.moodSeen)) run.moodSeen = uniq(run.moodSeen.filter(q => typeof q === 'string' && q && q.length <= 40)).slice(-200); else delete run.moodSeen; }
    const p = run.pending;
    if (p && p.type === 'stall' && p.mode === 'market') {
      const str = a => Array.isArray(a) ? uniq(a.filter(k => typeof k === 'string' && FAIR_KINDS.includes(k))) : [];
      p.tiles = str(p.tiles); p.free = str(p.free).filter(k => p.tiles.includes(k) && FAIR_FREE.includes(k));
      for (const k of ['went', 'acts', 'seen']) if (!isPlain(p[k])) p[k] = {};
      for (const k of Object.keys(p.went)) if (!p.tiles.includes(k) || p.went[k] !== 1) delete p.went[k];
      for (const k of Object.keys(p.acts)) if (!p.tiles.includes(k) || !(Number.isInteger(p.acts[k]) && p.acts[k] > 0)) delete p.acts[k];
      if (!Number.isInteger(p.slots) || p.slots < 0) p.slots = Math.max(0, (p.cp ? fairCfg(content).relaySlots : fairCfg(content).slots) | 0);
      if (!Number.isInteger(p.left) || p.left < 0 || p.left > p.slots) p.left = Math.max(0, Math.min(p.slots, p.slots - Object.keys(p.went).filter(k => !p.free.includes(k)).length));
      // 貨：不在卡池的卡拿掉；開著的那攤貨沒了（做過動作＝關掉、沒做＝下次重進）；seen 同
      const clean = c => { if (!isPlain(c) || !p.tiles.includes(c.kind)) return null; const had = (c.cards || []).length + (c.bag || []).length;
        if (Array.isArray(c.cards)) c.cards = c.cards.filter(has); if (Array.isArray(c.bag)) c.bag = c.bag.filter(has);
        return had && !(c.cards || []).length && !(c.bag || []).length && !(c.relics || []).length ? null : c; };
      for (const k of Object.keys(p.seen)) { const c = clean(p.seen[k]); if (c && c.kind === k && !p.went[k]) p.seen[k] = c; else delete p.seen[k]; }
      if (p.cur != null) p.cur = clean(p.cur);
      if (p.cur && !p.went[p.cur.kind] && p.acts[p.cur.kind]) p.cur = null;
      // 第 I 波 I-3b：心情題的答案（null｜{q, o}）、唱片醫生的清潔墊照現在的 run 重算、轉蛋機的形狀
      if ('moodAns' in p) { if (Array.isArray(p.moodAns)) p.moodAns = p.moodAns.slice(0, 3).map(x => isPlain(x) && typeof x.q === 'string' && x.q && x.q.length <= 40 && Number.isInteger(x.o) && x.o >= 0 && x.o <= 9 ? { q: x.q, o: x.o } : null); else delete p.moodAns; }
      for (const c of [p.cur].concat(Object.values(p.seen))) {
        if (!isPlain(c)) continue;
        if (c.kind === 'doctor') { if (!(Number.isInteger(c.n) && c.n >= 0)) c.n = 0; doctorGoods(run, content, c); }
        if (c.kind === 'fortune' && 'ap' in c) {                   // v16 鑑定攤：形狀壞了＝重新開始；正在看的那張不在背包了＝放下
          const A = c.ap; if (!apOn(run)) delete c.ap;
          else if (!(isPlain(A) && Number.isInteger(A.n) && A.n >= 0 && Array.isArray(A.price) && A.price.length && A.price.every(x => Number.isInteger(x) && x >= 0))) c.ap = apGoods(run);
          else if (A.id && !(apCan(run, content, A.id) && Array.isArray(A.opts) && A.opts.length && A.opts.every(k => TAG_KINDS.includes(k)))) A.id = A.opts = A.was = null;
        }
        if (c.kind === 'gear' && 'gacha' in c && !(isPlain(c.gacha) && Number.isInteger(c.gacha.n) && c.gacha.n >= 0 && Array.isArray(c.gacha.price) && c.gacha.price.every(x => Number.isInteger(x) && x >= 0))) {
          if (nsOn(content)) { const G = fairCfg(content).gacha || {}; c.gacha = { n: 0, price: (Array.isArray(G.price) ? G.price : []).map(x => Math.max(0, x | 0)), last: null }; } else delete c.gacha;
        }
      }
      // C 波退路四鍵（舊頁面讀得懂）
      if (!Array.isArray(p.groups) || !p.groups.length) p.groups = [['dig', 'snack']];
      if (!Array.isArray(p.q)) p.q = []; if (!Number.isInteger(p.k)) p.k = 0; if (!Array.isArray(p.post)) p.post = []; if (p.pick !== null) p.pick = null; if (!Array.isArray(p.done)) p.done = [];
      if (p.cur && p.cur.kind === 'fortune' && !p.cur.ap && !Array.isArray(p.cur.order)) p.cur = null;   // v16 拿掉了：這一攤沒有東西了
      for (const k of Object.keys(p.seen)) if (p.seen[k].kind === 'fortune' && !p.seen[k].ap && !Array.isArray(p.seen[k].order)) delete p.seen[k];
      if (!p.tiles.length) run.pending = null;                     // 壞到沒有攤位＝當作收攤
    }
    return JSON.stringify(run) !== before;
  }
  // sim／自動遊玩：市集選法（cPolicy 遇到市集 pending）。攤位格＝還能進、沒進過又退出的攤照 fairValue 挑最高；最高的 < slotMin（或時段用完）→ 免費格 → 收攤。
  //   o.slotMin（預設 0.5）、o.flips（算命最多翻幾張；沒給＝錢夠才多翻）、o.studio（試錄先挑哪條路線，'a'|'b'|'c'；沒給＝a→b→c）、
  //   o.whim（先去哪一攤的心情：價值 ± whim/2 的雜湊，只排順序、不改去不去；預設 0.4）
  //   I-3a sim 棒（wave-i/build3/SIM.md）：看得到貨的攤（MK_PEEK：挖寶、調貨、倉庫、小物）進攤不扣時段＝先進去看一眼、回攤位格，再照真的貨估值（peekValue：
  //     包包用耐聽後的 bagScore、小物攤看得到上場制的唱片袋側袋＝跟 pick 的 stallCurPolicy 同一把尺）；原本的 fairValue 用舊的「包包飽了」、配件滿＝小物攤 0（看不到側袋）。
  //     o.peek false＝引擎棒原本的估法（逐字）
  const MK_PEEK = ['dig', 'trade', 'warehouse', 'gear'];
  const mkUnseen = (p, o, but) => o.peek !== false && p.tiles.find(k => k !== but && MK_PEEK.includes(k) && !p.went[k] && !p.free.includes(k) && !p.seen[k]) || null;
  // 這一刻最想去的攤（扣時段的；沒有夠格的＝null）：看貨的攤用開著那攤（p.cur）或看過的貨（p.seen）估；其他照 fairValue、進過又退出的不再去（＝引擎棒原本）
  function mkPick(run, content, o, reserve) {
    const p = run.pending, min = o.slotMin != null ? +o.slotMin : 0.5, whim = o.whim != null ? +o.whim : 0.4;
    let best = null, bv = -Infinity;
    for (const k of p.tiles) {
      if (p.went[k] || p.free.includes(k)) continue;
      const pk = o.peek !== false && MK_PEEK.includes(k), g = p.cur && p.cur.kind === k ? p.cur : p.seen[k];
      if (pk ? !g : p.seen[k]) continue;
      const v = pk ? peekValue(run, content, k, g, reserve, o) : fairValue(run, content, k, reserve, o); if (!(v >= min)) continue;
      const w = v + whim * (hash01(wcKey(run, 'mkWhim#' + p.after + '#' + k)) - 0.5);
      if (w > bv) { bv = w; best = k; }
    }
    return best;
  }
  function marketPolicy(run, content, o, reserve) {
    const p = run.pending, cur = p.cur;
    if (!cur) {
      if (p.left > 0) {
        const u = mkUnseen(p, o, null); if (u) return { type: 'stallEnter', kind: u };   // 先看一眼（不扣時段）
        const best = mkPick(run, content, o, reserve);
        if (best) return { type: 'stallEnter', kind: best };
      }
      const fr = p.free.find(k => !p.went[k] && !p.seen[k]);
      if (fr) return { type: 'stallEnter', kind: fr };
      return { type: 'stallLeave' };
    }
    const act = (x, y) => Object.assign({ type: 'stallAct', act: x }, y || {});
    // 看貨的攤還沒動手：別的看貨攤還沒看、或這攤不是現在最想去的 → 回攤位格（不扣；貨留在 seen）
    //   I-3b（11-27 主線 M5 改判：「看一眼回攤位」是多餘的點；newStalls 開著才走、關著＝I-3a 逐字）：這攤值得做、而且就算還沒看的攤全都比它好時段也輪得到它 → 直接做
    //   只在 o.keep（e2e #16 全點的點法）才走：sim 的會讀策略照 I-3a 看一眼回攤位（11-27 sim 棒：預設也走＝小物攤排第一個去 22→71%、M3 2.79→2.85，K1′、M3 破）
    if (o.peek !== false && MK_PEEK.includes(cur.kind) && !(p.acts[cur.kind] > 0) && (mkUnseen(p, o, cur.kind) || mkPick(run, content, o, reserve) !== cur.kind) && !(o.keep && nsOn(content) && mkKeep(run, content, o, reserve, cur))) return act('back');
    switch (cur.kind) {
      case 'fortune': {
        if (cur.ap) {                                              // v16 鑑定攤：主力裡還沒有籤的那一張拿去看（要錢的那幾張：買得起、還留得住 reserve＋4,000 才看）
          const A = cur.ap; if (A.id) return act('apprPick', { k: AP_LIKE.find(k => A.opts.includes(k)) || A.opts[0] });
          const pr0 = A.price[A.n], id = pr0 != null && o.ap !== 'never' && (!pr0 || run.money - pr0 >= reserve + 4000) ? apTarget(run, content) : null;
          return id ? act('appr', { cardId: id }) : act('back');
        }
        const i = cur.n | 0, pr = ((cur.price || [])[i]) | 0;
        if (i >= (cur.order || []).length) return act('back');
        const cap = o.flips != null ? Math.max(1, Math.min(3, o.flips | 0)) : (run.money - pr >= reserve + (i === 1 ? 8000 : 16000) ? 3 : 1);
        return i < cap && run.money >= pr ? act('flip') : act('back');
      }
      case 'snack': {
        if (nsOn(content)) {                                       // I-3b：三杯挑一杯；v6 plus：冬瓜茶有用就先喝，再看要不要點熱美式／高粱
          const tea = (cur.drinks || []).find(x => x && x.kind === 'tea'), rest = (cur.drinks || []).filter(x => x && x.kind !== 'tea');
          if (tea && tea.plus && !cur.teaDone) { const t = drinkPick(run, content, o, reserve, [tea]); if (t) return act('drink', { kind: 'tea' }); }
          const d = drinkPick(run, content, o, reserve, tea && tea.plus ? rest : cur.drinks); return d ? act('drink', { kind: d.kind }) : act('back');
        }
        const d = (cur.drinks || [])[0]; return d && run.money >= d.price ? act('drink', { kind: d.kind }) : act('back');
      }
      case 'doctor': { const x = doctorPick(run, content, o, reserve, cur); return x ? act(x.act, x.ch) : act('back'); }   // I-3b 唱片醫生
      case 'gear': {
        if (!cur.gacha) return stallCurPolicy(run, content, o, cur, reserve);
        if (!cur.bought) { const b = stallCurPolicy(run, content, o, cur, reserve); if (b.act === 'buyRelic') return b; }   // 先照 C 波買配件（滿了看側袋）
        return gachaWant(run, content, o, reserve, cur) ? act('gacha') : act('done');   // I-3b 轉蛋：錢多才轉（o.gacha 'always'｜'never'）
      }
      case 'studio': {
        const ns = cur.nodes || [], pref = o.studio ? [o.studio, 'a', 'b', 'c'] : ['a', 'b', 'c'];
        for (const path of pref) { const N = ns.find(x => x.path === path); if (N) return act('record', { node: N.id }); }
        return act('ok');
      }
      default: return stallCurPolicy(run, content, o, cur, reserve);
    }
  }
  // I-3b：看了一眼的攤（cur）值得做，且「比它好的＋還沒看的」攤數 < 剩下的時段 → 留下來做（看一眼回攤位再回來＝多兩下）
  function mkKeep(run, content, o, reserve, cur) {
    const p = run.pending, min = o.slotMin != null ? +o.slotMin : 0.5, k0 = cur.kind, v0 = peekValue(run, content, k0, cur, reserve, o);
    if (!(v0 >= min)) return false;
    let ahead = 0;
    for (const k of p.tiles) {
      if (k === k0 || p.went[k] || p.free.includes(k)) continue;
      const pk = o.peek !== false && MK_PEEK.includes(k), g = p.seen[k];
      if (pk && !g) { ahead++; continue; }
      const v = pk ? peekValue(run, content, k, g, reserve, o) : fairValue(run, content, k, reserve, o);
      if (v >= min && v > v0) ahead++;
    }
    return ahead < (p.left | 0);
  }
  // 看過貨的攤的價值（g＝那攤的貨；跟 stallCurPolicy 會不會動手同一把尺：有動作＝C 波 stallValue 的數，沒有＝0）
  function peekValue(run, content, k, g, reserve, o) {
    const base = bagScore(content, run.bag, run);
    const useful = ids => (ids || []).some(id => !run.bag.includes(id) && bagScore(content, run.bag.concat([id]), run) - base > BAG_EPS);
    switch (k) {
      case 'dig': return g.blind ? (digBlindPick(run, content, g) >= 0 ? 2 : 0) : useful(g.cards) ? 2 : 0;   // v6 盲挑：只看背面估
      case 'trade': return useful((g.cards || []).filter(id => run.money - priceOf(content, id) >= reserve)) ? 1.2 : 0;
      case 'warehouse': return (g.relics || []).length && relicN(run, content) < CFG.relicMax ? 1.2 : useful(g.cards) ? 1 : 0;
      case 'gear': {
        const gv = g.gacha ? (gachaWant(run, content, o || {}, reserve, g) ? gachaV(o) : 0) : 0;   // I-3b 轉蛋機（g.gacha 有＝newStalls 開著）
        if (run.money < wcCfg(content).stall.gearPrice) return gv;
        if (relicN(run, content) < CFG.relicMax && (g.relics || []).length) return Math.max(1.5, gv);
        return slotOn(run, content) && (g.relics || []).some(id => isSlotRelic(content, id) && !run.relics.includes(id)) ? Math.max(1.5, gv) : gv;   // 上場制：唱片袋側袋不佔配件格
      }
    }
    return 0;
  }
  // ---------- 第 I 波 I-3b 市集新攤的 sim 策略（合理玩家、不是最佳解；單位＝聲望 1 點＝1）----------
  //   o.press 'always'｜'never'（M2：重壓一定壓／從不壓；沒給＝新到的那張是主力才壓）、o.gacha 'always'｜'never'（沒給＝錢多才轉）、o.drink 'tea'｜'coffee'｜'sorghum'｜'never'（只喝那杯；never＝只喝冬瓜茶）
  //   飲料：聲望低（≤ teaAt 六成）喝冬瓜茶；中間（≤ coffeeAt 九成）熱美式（接下來三位底氣 +1）；高（> 九成）高粱（兩位品味 +1，聲望夠扛第一次被剋多扣）——
  //     市集都在每輪開頭，熱美式三位＝這一輪第 1–3 位、高粱＝第 1–2 位（都是一般客人；碰不到菁英、藏家），所以看的是聲望，不是看後面是誰
  const MK_RICH = 10000;
  // 飲料估值（--copt 同名鍵可蓋：teaAt、coffeeAt、coffeeV、coffeeLo、sorgAt、sorgV、sorgLo；sim 棒校過的數，見 wave-i/build3b/SIM.md）
  //   sim 棒校正（n1000 會讀的；wave-i/build3b/eng.md）：熱美式只在聲望六到八成、值 0.8；高粱只在聲望九成以上、值 0.7（有更好的攤就不喝）；
  //     熱美式／高粱第 2 個市集起才擺 → 飲料攤 72%、三杯 42／19／22%（M4：那杯有擺時被點）、M3 2.78、K1′ 飲料攤過
  const DRK = { teaAt: 0.6, coffeeAt: 0.8, coffeeV: 0.8, coffeeLo: 0.4, sorgAt: 0.9, sorgV: 0.7, sorgLo: 0.2 };
  // 這一輪的主力（照「幫我挑」的分數、不扣聽膩：要不要洗、壓的對象）
  function mkMains(run, content) {
    const bag = (run.bag || []).filter(id => cardOf(content, id)), mains = luMainsX(run, content), n = luN(content);
    const sc = id => { const pl = plusOf(run, id); return luCardScore(pl ? pressCopy(cardOf(content, id), pl, pressCap(content)) : cardOf(content, id), mains); };
    return bag.map(id => ({ id, s: sc(id) })).sort((a, b) => b.s - a.s || bag.indexOf(a.id) - bag.indexOf(b.id)).slice(0, n).map(x => x.id);
  }
  // 飲料攤挑哪一杯 → {kind, v} | null（drinks 沒給＝照 content 擺的那三杯）
  function drinkPick(run, content, o, reserve, drinks) {
    const F = fairCfg(content), DR = F.drinks || {};
    const menu = drinkMenu(run, content), list = drinks || Object.keys(DR).filter(d => DR[d] && (d === 'tea' || (menu && DRINK_KINDS.includes(d)))).map(d => d === 'tea' && (DR[d].full || DR[d].pct || DR[d].wash || DR[d].plus) ? teaOf(run, DR[d], content) : Object.assign({ kind: d }, DR[d], { price: Math.max(0, DR[d].price | 0) }));   // v6：full／pct／wash 走 teaOf（沒給＝逐字）
    const r = run.hp / Math.max(1, run.maxHp), miss = run.maxHp - run.hp, only = o.drink;
    let best = null;
    for (const d of list) {
      if (!d || run.money < (d.price | 0)) continue;
      if (only && only !== d.kind && !(only === 'never' && d.kind === 'tea')) continue;
      let v = 0;
      if (d.kind === 'tea') v = Math.min(d.full ? miss : d.hp | 0, miss) * (r <= (o.teaAt != null ? +o.teaAt : DRK.teaAt) ? 1 : 0.3) + (d.wash ? teaWashValue(run, content) : 0);   // v6：回滿（full）、洗一張（wash）
      else if (run.money - (d.price | 0) < reserve && !only) v = 0;                // 錢要留給門票（reserve）
      else if (d.kind === 'coffee') v = only === 'coffee' ? 2 : r > (o.teaAt != null ? +o.teaAt : DRK.teaAt) && r <= (o.coffeeAt != null ? +o.coffeeAt : DRK.coffeeAt) ? (o.coffeeV != null ? +o.coffeeV : DRK.coffeeV) : (o.coffeeLo != null ? +o.coffeeLo : DRK.coffeeLo);
      else if (d.kind === 'sorghum') v = only === 'sorghum' ? 2 : r > (o.sorgAt != null ? +o.sorgAt : DRK.sorgAt) ? (o.sorgV != null ? +o.sorgV : DRK.sorgV) : (o.sorgLo != null ? +o.sorgLo : DRK.sorgLo);
      if (v > 0 && (!best || v > best.v)) best = { kind: d.kind, v };
    }
    return best;
  }
  // 唱片醫生：洗哪張（主力裡聽膩最多的）／壓哪張哪軸（新到的裡分數最高的那張、主打軸；主打軸滿了換次高的軸）
  function doctorPlan(run, content, o, reserve, cur) {
    const g = cur || doctorGoods(run, content, { kind: 'doctor' }), mains = mkMains(run, content), lay = id => wearLayers(run, content, id);
    const wash = g.worn.filter(id => lay(id) > 0).sort((a, b) => (mains.includes(b) ? 1 : 0) - (mains.includes(a) ? 1 : 0) || lay(b) - lay(a) || g.worn.indexOf(a) - g.worn.indexOf(b))[0] || null;
    const wv = wash && run.money >= g.wash ? lay(wash) * (mains.includes(wash) ? 1 : 0.3) : 0;
    let press = null, attr = null, pv = 0;
    if (o.press !== 'never' && g.pressLeft > 0 && run.money >= g.press && (o.press === 'always' || run.money - g.press >= reserve)) {
      const ms = luMainsX(run, content), cap = pressCap(content);
      const cand = g.fresh.slice().sort((a, b) => luScoreOf(run, content, b, ms) - luScoreOf(run, content, a, ms) || g.fresh.indexOf(a) - g.fresh.indexOf(b))[0];
      if (cand && (o.press === 'always' || mains.includes(cand))) {
        const c = pressCopy(cardOf(content, cand), plusOf(run, cand), cap), ax = ATTRS.slice().sort((a, b) => star(c, b) - star(c, a) || ATTRS.indexOf(a) - ATTRS.indexOf(b)).find(a => star(c, a) < cap);   // v7 A3 保留星數的戰利品照壓過的星數挑軸（沒壓過＝原卡）
        if (ax) { press = cand; attr = ax; pv = o.press === 'always' ? 3 : o.pressV != null ? +o.pressV : 1.2; }
      }
    }
    return { wash, wv, press, attr, pv };
  }
  function doctorValue(run, content, o, reserve) {
    const P = doctorPlan(run, content, o, reserve, null), v = Math.max(P.wv, P.pv) + 0.3 * Math.min(P.wv, P.pv);
    if (!v8Pol(run, o) || !v8On(run, 'doc')) return v;
    const mv = v8MintPick(run, content, o, reserve, doctorGoods(run, content, { kind: 'doctor' })) ? V8_POL.mintV : 0;   // v8 整新：還有主力能整新＝多一份價值（已經值得去＝只加三成）
    return v > 0 ? v + 0.3 * mv : mv;
  }
  function doctorPick(run, content, o, reserve, cur) {
    if (!(cur.n < cur.max)) return null;
    const P = doctorPlan(run, content, o, reserve, cur);
    if (P.wv >= 0.5) return { act: 'wash', ch: { cardId: P.wash } };   // 有膩的主力先洗
    if (P.press) return { act: 'press', ch: { cardId: P.press, attr: P.attr } };
    const M = v8MintPick(run, content, o, reserve, cur);         // v8 整新：洗、壓都不做（或做完還有動作）＝主力裡沒籤、上場最常出那張
    if (M) return { act: 'mint', ch: { cardId: M } };
    return null;
  }
  // 轉蛋：錢多（扣掉這一轉還有 reserve＋$10,000）、聲望扛得住 −3（≥ 一半）才轉；o.gacha 'always'＝錢夠就轉、'never'＝不轉
  function gachaWant(run, content, o, reserve, cur) {
    const g = cur.gacha; if (!g || (g.n | 0) >= g.price.length || o.gacha === 'never') return false;
    const pr = g.price[g.n | 0] | 0; if (run.money < pr) return false;
    if (o.gacha === 'always') return true;
    return run.money - pr >= reserve + (o.rich != null ? +o.rich : MK_RICH) && run.hp >= 0.5 * run.maxHp;
  }
  const gachaV = o => o && o.gacha === 'always' ? 2 : o && o.gachaV != null ? +o.gachaV : 0.7;
  // 攤的價值（合理玩家、不是最佳解；單位＝C 波 stallValue：聲望 1 點＝1）
  function fairValue(run, content, k, reserve, o) {
    const F = fairCfg(content);
    switch (k) {
      case 'snack': {
        if (nsOn(content)) {                                       // I-3b：三杯裡最想喝的那杯；v6 plus：冬瓜茶＋另一杯
          const T0 = (F.drinks || {}).tea;
          if (T0 && T0.plus) { const DR = F.drinks, tea = teaOf(run, T0, content), rest = Object.keys(DR).filter(k => k !== 'tea' && DRINK_KINDS.includes(k) && drinkMenu(run, content)).map(k => Object.assign({ kind: k }, DR[k], { price: Math.max(0, DR[k].price | 0) }));
            const a = drinkPick(run, content, o || {}, reserve, [tea]), b = drinkPick(run, content, o || {}, reserve, rest); return (a ? a.v : 0) + (b ? b.v : 0); }
          const d = drinkPick(run, content, o || {}, reserve, null); return d ? d.v : 0;
        }
        const d0 = Object.values(F.drinks || {})[0], d = d0 && (d0.full || d0.pct || d0.wash || d0.plus) ? teaOf(run, d0, content) : d0; return d ? Math.min(d.full === true ? run.maxHp : d.hp | 0, run.maxHp - run.hp) * (run.hp <= 0.6 * run.maxHp ? 1 : 0.3) + (d.wash && wearOn(run) ? teaWashValue(run, content) : 0) : 0;   // 低聲望才喝（掉不多＝一點點價值）；v6 full／wash
      }
      case 'doctor': return doctorValue(run, content, o || {}, reserve);   // I-3b 唱片醫生
      case 'home': if (nsOn(content)) return 0.9 * mkHomeLexp(content) / 30; return stallValue(run, content, k, reserve);   // I-3b：店裡唱盤照它給的樂歷估（＋30＝0.9＝C 波 stallValue；fair.homeLexp 20＝0.6）
      case 'fortune': if (apOn(run)) return (o || {}).ap !== 'never' && apTarget(run, content) ? 1.1 : 0; return luRound(run) ? 0.7 : 0.4;                                             // 看這一輪（藏家、菁英、誰帶王牌）：要挑上場那幾輪比較有用
      case 'market': return 1.0;                                                                    // 黑膠特賣（唱片、配件、門票、福袋；包包飽了大多是買門票）
      case 'warehouse': return relicN(run, content) < CFG.relicMax ? 1.2 : 0.8;
      default: return stallValue(run, content, k, reserve);
    }
  }

  // ---------- 中繼點開局：快速選秀補到下限（SPEC-C §4.7、§5.6）----------
  //   期望等級 L(N)＝(−5＋√(49＋20.8N))/2（每輪 13 經驗、升級要「等級＋3」）；升級 m＝round(L−1−mLess)（比期望少 mLess＝1 級）、撿盤 k＝clamp(round(m/2), 2, 5)
  //   驗收修正（2026-11-17）：原本 m＝round(0.8×(L−1))，越深少越多（第 50 位少 3 級：從第 50 位開的 10 位存活 36.9%，從頭打到那裡的 60.2%）；
  //   改成固定少一級：第 10／20／30 位跟原本一樣（4／6／8），第 50 位 10→12、75 位 13→16、100 位 16→19
  //   第 I 波 I-0（SPEC-I §7.2 末條）：規格要改成照 gainXp 逐位累計（第一級只要 2 經驗＝約 +0.15 級）——量過不採：第 30 位 m 8→9、k 4→5，
  //   C1（從第 30 位開的 10 位存活 − 從頭打）−3.1 → +3.7 點（出 −8～+3；wave-i/build0/sim CP30／CP30off）。選秀的第一級照樣不加聲望上限（levelHpAt）＝跟從頭打同一條，
  //   所以 m／k 維持封閉式。expLevel(N, content)＝逐位累計版（只給量測、測試用）
  function expLevel(N, content, tier) {
    if (!content) return (-5 + Math.sqrt(49 + 20.8 * Math.max(1, N))) / 2;
    const T = trialCfg(content, tier);
    let L = 1, x = 0;
    for (let p = 1; p <= Math.max(1, N | 0); p++) { x += T.xp[classAt(p)] | 0; for (let g = 0; g < 1000 && x >= xpNeed(T, L); g++) { x -= xpNeed(T, L); L++; } }
    return L + x / xpNeed(T, L);
  }
  function draftPlan(content, N) {
    const D = wcCfg(content).draft, L1 = expLevel(N) - 1;
    const m = D.m != null ? Math.max(0, D.m | 0) : D.mRate != null ? Math.max(0, Math.round(D.mRate * L1)) : Math.max(0, Math.round(L1 - (D.mLess != null ? +D.mLess : 1)));
    const k = D.k != null ? Math.max(0, D.k | 0) : Math.min(5, Math.max(2, Math.round(m / 2)));
    return { k, m };
  }
  // 下一題：先撿盤（戰力池兩張二選一，雜湊 draft#c<i>）、再升級（levelOffer 三選一）
  function draftOffer(run, content) {
    const p = run.pending, N = run.cpFrom;
    if (p.ck < p.k) {
      const cards = wcPick(wcPool(content, wcTh(content, N, 'power', run.tier)), wcKey(run, 'draft#c' + p.ck), 2, wcSkip(run));
      wcRoad(run, cards);
      return { kind: 'card', cards };
    }
    return { kind: 'level', offer: levelOffer(run, content, { draft: true }) };   // 第 D 波棒二：選秀不出本派格
  }
  // 選秀做完：pos＝N、round、idx、order、說情、這一輪藏家的卡、補貨、一檔貨上架到 idx（＝jumpTo 的做法；不記中繼點＝不是走到的）
  function draftDone(run, content) {
    const N = run.cpFrom; run.pending = null;
    run.pos = N; run.round = roundOf(N); run.idx = (N - 1) % PER_ROUND;
    run.order = roundOrder(content, run.seedKey, run.runNo, run.round, null);
    run.retryLeft = trialCfg(content, run.tier).retry;
    if (run.unlock) run.bossCard = bossCardFor(run, content);
    restock(run, content);
    if (run.shop && run.shop.lot) for (let i = 0; i < run.idx; i++) shelve(run, content);
    if (lineupOn(run) || wearOn(run) || deckOn(run)) luNewRound(run, content);   // 第 I 波 I-2：中繼點開局選秀完挑一次上場（lineupDue）
    if (v8On(run, 'ask')) v8AskRoll(run, content);               // v8 委託：第 N 位（剛好是這一輪的空檔才出）
    if (v8On(run, 'blind')) v8BlindRoll(run, content);           // v8 盲選：第 N 位前面的空檔
    wantRoll(run, content);                                        // v15：中繼點開局選秀做完＝第 N 位的兩樣
    v16Roll(run, content);
  }

  // ---------- 舊 run 載入（畫面 loadSave 叫；SPEC-C §2.2、§2.4，CRITIQUE 4.3）----------
  //   o＝{bestFar, chestDry}（存檔的值，補欄位用）。缺欄位補上；不在卡池的卡 id 濾掉（road、found、pending.cards／gold／apexSlot、cur.cards／bag、offer.cards、consign.card），濾空各有退路：
  //   reward 剩 0 張＝只剩「不收（+$400）」；站的貨沒了＝重進那一站；選秀撿盤題 <2 張＝重出這一題。回 true＝有改
  function fixWaveC(run, content, o) {
    if (!run || typeof run !== 'object') return false;
    o = o || {};
    const before = JSON.stringify(run), has = id => typeof id === 'string' && !!cardOf(content, id);
    const def = { far0: Math.max(0, o.bestFar | 0), road: [], lexp: {}, tickets: 0, chestDry: Math.max(0, o.chestDry | 0), dare: null, dareLast: null, consign: null, fortune: null, safety: false, found: [] };
    for (const k of Object.keys(def)) if (!(k in run)) run[k] = def[k];
    if (!Array.isArray(run.road)) run.road = []; if (!Array.isArray(run.found)) run.found = [];
    if (!run.lexp || typeof run.lexp !== 'object' || Array.isArray(run.lexp)) run.lexp = {};
    run.road = run.road.filter(has); run.found = run.found.filter(has);
    if (run.consign && !has(run.consign.card)) run.consign.card = null;
    const p = run.pending;
    if (p && p.type === 'reward' && p.kind && Array.isArray(p.cards)) {
      const keep = p.cards.map((id, i) => has(id) ? i : -1).filter(i => i >= 0);
      if (keep.length !== p.cards.length) { if (Array.isArray(p.src)) p.src = keep.map(i => p.src[i]); p.cards = keep.map(i => p.cards[i]); }
      if (Array.isArray(p.gold)) p.gold = p.gold.filter(has);
      if (Array.isArray(p.apexSlot)) p.apexSlot = p.apexSlot.filter(has);
    }
    // v8 唱片籤：不在卡池／不在候選的籤拿掉（領獎那列、包包）。沒有 v8 的 run 沒有這兩個鍵＝一行不走
    if (p && p.type === 'reward' && isPlain(p.tags)) for (const id of Object.keys(p.tags)) if (!has(id) || !(p.cards || []).includes(id) || !TAG_KINDS.includes(p.tags[id])) delete p.tags[id];
    if (isPlain(run.tag)) { for (const id of Object.keys(run.tag)) if (!has(id)) delete run.tag[id]; tagSync(run); }
    // v8 委託：目標不在卡池、熟客不在名冊、形狀不對＝拿掉這一件；開著但目標已經在包包＝結束（kept）
    if ('ask' in run) {
      const A = run.ask, okA = isPlain(A) && has(A.id) && isPlain(content.regulars) && !!content.regulars[A.who] && TAG_KINDS.includes(A.k) && ['open', 'got', 'done', 'kept', 'gone'].includes(A.state) && Number.isInteger(A.round);
      if (okA && 'like' in A) { if (!Array.isArray(A.like)) delete A.like; else A.like = A.like.filter(x => typeof x === 'string' && x !== A.id && has(x)); }   // v8.3 T6：像的那幾張（壞形狀＝當沒有：照 v8.2 只插目標；不在卡池的拿掉）
      if (!okA) delete run.ask; else if (A.state === 'open') askSync(run);
    }
    if (p && p.type === 'stall' && Array.isArray(p.q)) {
      const c = p.cur;
      if (c && (Array.isArray(c.cards) || Array.isArray(c.bag))) {
        const had = (c.cards || []).length + (c.bag || []).length;
        if (Array.isArray(c.cards)) c.cards = c.cards.filter(has);
        if (Array.isArray(c.bag)) c.bag = c.bag.filter(has);
        if (had && !(c.cards || []).length && !(c.bag || []).length && !(c.relics || []).length) p.cur = null;
      }
      if (!p.cur && Number.isInteger(p.k) && p.k < p.q.length) stallEnter(run, content);
    }
    if (p && p.type === 'draft') {
      if (!p.offer || (p.offer.kind === 'card' && (p.offer.cards || []).filter(has).length < 2)) p.offer = draftOffer(run, content);
      else if (p.offer.kind === 'card') p.offer.cards = p.offer.cards.filter(has);
    }
    return JSON.stringify(run) !== before;
  }

  // ============================================================================================================================
  // 第 I 波 I-2：上場＋耐聽（scratchpad v5/wave-i SPEC-I §3、§5、§10；給畫面／sim／e2e 的契約 wave-i/build2/CONTRACT.md）。數字＝content.lineup／content.wear（luCfg／wearCfg）
  //   店主 11-20：「卡好像可以設計類似耐久度的東西 或出牌次數限制 不然才第15回合 專輯已經固定不會想再購買或換牌」「一次能帶五張上場 發燒配件 或是 天賦 能讓帶上場的」
  //   §12-1 店主沒回＝（甲）每輪挑：每輪從包包挑 n 張上場（第 lineupFrom 位那一輪起；施工量過定 11＝第 3 輪、11-22 post 改 16＝第 4 輪（試煉階級不變簡單），§5.2 起點是第 2 輪）；替補（配件 sleeve、樂歷 Lv3）每位開打前可以換一張。
  //   開關：newRun o.lineup／o.wear（沒給＝content 的 on；兩個一起開、一起關）。關著＝run 一個欄位都不多、這一段一行都不走、策略逐字走舊程式（lineupOn(run) 分支）
  //   run 欄位（只加鍵、RUN_V 不升）：lineup [ids]|null（這一輪上場；null＝還沒挑＝整個包包）、bench [ids]（替補）、lineupFresh [ids]（這一輪新拿到的）、
  //     lineupDue 布林（要開上場面板：換輪那一刻、上場那張離開包包）、lineupFrom（上場制從第幾位那一輪起：content from／firstRunFrom，現在都 16）、lineupBonus（樂歷 Lv3 多帶幾張替補；有才有）、
  //     wear {id:{g 已用幾格, n 聽膩幾層}}、rested [ids]（這一輪還沒上場打過的；換輪時這些聽膩全清＝坐板凳回滿）、wearPos（這一位第一場算過耐聽了：說情重打不算）
  //   上場那一步：換輪的攤位 pending 多一個鍵 lineup {pick, bench, quiet}（q 走完、選過組＝停在這一步；choose {type:'stall', act:'lineup', ids, bench}）；沒攤位＝lineupDue
  //   choose 包一層（luBagSync）：新進包包的記進 lineupFresh；離開包包的（賣、寄賣）從上場／替補／rested／wear 拿掉，上場空一格＝lineupDue（不自動補：CRITIQUE 6-6）
  // ============================================================================================================================
  const LINEUP = { on: false, n: 5, from: 16, firstRunFrom: 16, slotRelic: 'sleeve', max: 7, pen: 1.5, quietMax: 6, depth: 1, deadAt: 9, benchMode: 'worn' };   // from／pen：施工量過（content.js C.lineup 註解；from 11→16＝11-22 post 試煉階級不變簡單）
  const WEAR = { on: false, grooves: 5, maxLayers: 2, star: 1, axes: 1, back: 0 };   // grooves 7→5（11-22 post：from 16 時 W3 要 ≥5%）
  // v6 第 2 段（content C.repWear；scratchpad v6/s2/design.md；沒給＝逐字現況）：content C.wear.start／startFirstRun＝耐聽從第幾位那一輪起（跟上場制拆開→run.wearFrom、wearRound）；
  //   backPre＝整包上場那幾輪結束時回幾格、backAll＝回格可以退層；整包上場那幾輪「整輪沒出過」＝坐板凳回滿（wearRecord 把出過的拿掉）。
  //   另外：C.trial.healNormal（打贏一般客人回幾）、fair.always（每個市集都擺的攤）、fair.drinks.tea.full／pct／wash／plus（teaOf）
  function luCfg(content) { const L = content && content.lineup; return Object.assign({}, LINEUP, L && typeof L === 'object' ? L : {}); }
  function wearCfg(content) { const W = content && content.wear; return Object.assign({}, WEAR, W && typeof W === 'object' ? W : {}); }
  const lineupOn = run => !!run && typeof run === 'object' && Array.isArray(run.lineupFresh);
  // ---- v9 整包輪流（content C.v9.duel.rules.deck；店主 2026-12-22）----
  //   店主：「我的設定是包包裡的卡輪流在場上…台上固定五張丟完之後回到卡池，玩家會再從自己的包包裡面抽一張上來…假設有10張的話有五張在檯面五張在卡池，
  //     然後枱面上的五張丟一張出去之後回到檯面下的卡池，然後再從檯面下的卡池抽一張上來」。
  //   整趟都是這一條（不分第幾位）：開打整個包包洗一次，前 5 張（＋run.handPlus）上台、其他＝卡池；出掉的那張放回卡池底、再從卡池頂抽一張補同一格（resolveTurn；不另外取亂數）
  //     → 剛出過的要等卡池裡其他張都上來過才會再回來；包包剛好 5 張＝卡池空的＝出掉的馬上回來。
  //   開著的一趟：沒有上場制（newRun 不寫 lineup／bench／lineupFresh／lineupDue；lineupOn(run) 是 false），v7 的 b2（放過休息）、b3（挑五張）不進 run.v7；
  //     耐聽照舊（C.wear；整趟都照「整包上場」那幾輪的規則：換輪每張回幾格、一整輪沒出過的回滿；luRound 一律 false）；回幾格＝deckBack（content C.v9.duel.deck.back，沒給＝C.wear.backPre）：
  //       整包輪流一張唱片一輪大約出兩次，照原本回 3 格＝永遠聽不膩（量過：第 16–30 位打出去的裡聽膩的 7.4%→0%）；
  //     run.fresh [ids]＝這一輪新拿到的（唱片醫生的重壓、整新要看；上場制那一趟是 run.lineupFresh）。
  //   deckOn(run)＝這一趟是不是整包輪流（照快照）· deckLive(content, v9)＝新開的一趟會不會是（content 的開關；v9＝網址 ?v9=；樂歷階梯 Lv3 那一格列 bench 還是 swap1 用）· freshOf(run)＝這一輪新拿到的 ·
  //     v7ForDeck(V7, on)＝v7 快照拿掉 b2／b3
  const deckOn = run => v9On(run, 'duel.deck');
  function deckLive(content, v9) { const V = v9Of(content, v9 != null ? { v9 } : {}); return !!(V && V.duel && V.duel.rules.deck === true); }
  const deckBack = (run, content) => { const W = wearCfg(content); return Math.max(0, v9Num(run, 'duel.deck.back', W.backPre != null ? W.backPre : W.back) | 0); };
  const freshOf = run => (lineupOn(run) ? run.lineupFresh : run && Array.isArray(run.fresh) ? run.fresh : []);
  // docFresh(run) → 唱片醫生的「這一輪新到的」（重壓、整新的候選）。市集開在換輪之後，那一刻 run.fresh 剛清空：整包輪流的一趟把剛打完那五位之間拿到的（run.fresh0）也算進來，剛拿到的排前面。
  //   原本只剩藏家那張跟這個市集剛拿的，一進市集先走醫生的 213 次有 209 次一張都不能壓（2026-12-23 審查）。上場制的一趟（?v9=0、舊的一趟）照舊
  const docFresh = run => { const a = freshOf(run); return deckOn(run) && Array.isArray(run.fresh0) && run.fresh0.length ? uniq(a.concat(run.fresh0)) : a; };
  //   唱片袋側袋（type slot）：上場制＝多一張替補；整包輪流沒有替補＝改成「手牌多一張」（v7 c4 本來就做好、關著的那一組效果與字：relics.swap.sleeve；店主 11-20「一次能帶五張上場
  //     發燒配件 或是 天賦 能讓帶上場的」）。slotOn(run, content)＝這一趟拿不拿得到側袋（c4 沒開＝沒有效果＝不出）
  function v7ForDeck(V7, on, content) {
    if (!on || !V7) return V7;
    for (const k of ['b2', 'b3']) { delete V7.rules[k]; for (const sec of V7_SEC[k]) delete V7[sec]; }
    const id = luCfg(content).slotRelic;
    if (V7.relics && isPlain(V7.relics.swap) && isPlain(V7.relics.fx) && isPlain(V7.relics.fx[id]) && V7.relics.fx[id].handPlus > 0) V7.relics.swap[id] = true;
    return Object.keys(V7.rules).length ? V7 : null;
  }
  // deckMove(run, content) -> 有沒有換成整包輪流：把「規則上線之前開的一趟」補上後來才加的幾條（V9_LATE：整包輪流、換花樣、不限手數；fixLineup 讀檔時叫；條件見那裡）。
  //   只補「除了 V9_LATE 以外，content 現在開著的對決規則都在」的那種一趟（網址只開幾條的一趟、沒有 v9 的一趟＝不動）；數字照 content 現在的（照實率、掛假的機會、聲望那三張表也一起換，跟新開的一趟一樣）
  const V9_LATE = ['deck', 'mix', 'noCap', 'tell', 'kin'];
  function deckMove(run, content) {
    const B = isPlain(run.v9) && isPlain(run.v9.duel) && isPlain(run.v9.duel.rules) ? run.v9.duel : null, S = B && content && content.v9 && content.v9.duel, V = B ? v9Of(content, {}) : null;
    if (!B || !V || !V.duel || !isPlain(S.rules)) return false;
    const on = k => V.duel.rules[k] === true, add = V9_LATE.filter(k => on(k) && !(k in B.rules));
    if (!add.length || !Object.keys(S.rules).every(k => V9_LATE.includes(k) || S.rules[k] !== true || B.rules[k] === true)) return false;
    for (const k of add) { B.rules[k] = true; if (S[k] !== undefined) B[k] = clone(S[k]); }
    if (add.includes('mix') || add.includes('noCap')) for (const k of ['honest', 'may', 'arc']) if (S[k] !== undefined) B[k] = clone(S[k]);
    if (!add.includes('deck')) return false;
    if (isPlain(run.v7) && isPlain(run.v7.rules) && !v7ForDeck(run.v7, true, content)) delete run.v7;
    return true;
  }
  const slotOn = (run, content) => lineupOn(run) || (deckOn(run) && !!(v7RelicFx(v7RelicCfg(run), luCfg(content).slotRelic) || {}).handPlus);
  const wearOn = run => !!run && typeof run === 'object' && !condOn(run) && !!run.wear && typeof run.wear === 'object' && !Array.isArray(run.wear);
  const luFrom = run => Number.isInteger(run.lineupFrom) && run.lineupFrom > 0 ? run.lineupFrom : LINEUP.from;
  const luRoundStart = run => (Math.max(1, run.round | 0) - 1) * PER_ROUND + 1;
  // 這一輪是上場制／耐聽要算的那幾輪：這一輪第 1 位 ≥ lineupFrom（序章那一趟的序章不算）
  //   v9 整包輪流的一趟沒有上場制那幾輪（只剩耐聽，耐聽照 wearRound）＝一律 false
  function luRound(run) { return (lineupOn(run) || wearOn(run)) && !deckOn(run) && run.prologue !== 'pending' && luRoundStart(run) >= luFrom(run); }
  // v6 第 2 段：耐聽要算的那幾輪（run.wearFrom 沒有＝跟上場制同一輪起＝逐字現況）
  const wearFromOf = run => Number.isInteger(run.wearFrom) && run.wearFrom > 0 ? run.wearFrom : luFrom(run);
  function wearRound(run) { return wearOn(run) && run.prologue !== 'pending' && luRoundStart(run) >= wearFromOf(run); }
  // 策略用「上場制的包包評分」的時機（補量原型：run.pos ≥ lineupFrom）
  const luScore = run => lineupOn(run) && (run.pos | 0) >= luFrom(run);
  const luN = content => Math.max(1, luCfg(content).n | 0);
  // 替補格：配件 slotRelic（1）＋樂歷 Lv3（run.lineupBonus），上場＋替補最多 max
  function benchN(run, content) {
    if (!lineupOn(run)) return 0;
    // v7 C4：唱片袋側袋改成「手牌多一張」的一趟（run.v7.relics.fx[側袋].handPlus），它不再是替補格
    const L = luCfg(content), slotHand = !!(v7RelicFx(v7RelicCfg(run), L.slotRelic) || {}).handPlus;
    const k = ((run.relics || []).includes(L.slotRelic) && !slotHand ? 1 : 0) + Math.max(0, run.lineupBonus | 0);
    return Math.max(0, Math.min(k, (L.max | 0) - luN(content)));
  }
  function wearLayers(run, content, id) {
    if (condOn(run)) return (run.bag || []).includes(id) && condOf(run, id).star > 0 ? 1 : 0;   // 片況：有雜音＝一層（挑卡策略用）
    if (!wearOn(run)) return 0;
    const w = run.wear[id];
    return w ? Math.max(0, Math.min(Math.max(0, wearCfg(content).maxLayers | 0), w.n | 0)) : 0;
  }
  // 聽膩扣哪幾軸：主打軸＝還沒膩之前星最高的那軸（同星 經→冷→硬＝topAttr）；axes 2＝再加次軸（剩下兩軸星高的，同星照 經→冷→硬）
  function wornAxes(card, W) {
    const m = topAttr(card); if ((W.axes | 0) < 2) return [m];
    let s = null; for (const a of ATTRS) if (a !== m && (s == null || star(card, a) > star(card, s))) s = a;
    return [m, s];
  }
  // wornCard(content, run, id) -> 卡的拷貝（耐聽開著）：worn＝聽膩幾層、ear＝開打時剩幾格、wornAxis＝扣的那軸（有膩才有）；那軸 −層數×star（最低 1）。耐聽關＝原卡
  //   第 I 波 I-3b：重壓過的（run.plus[id]）先加星（pressCopy：pressed＝壓的那軸）再算聽膩；主打軸照加星後的算
  function wornCard(content, run, id) {
    if (run && run.lend17 === id) return wallCard(content, id);   // v17 跟老闆借的那一張：不是王牌、也不會變舊（src17）
    // star17＝v17 門口的海報（src17；只有這一場）
    const pl = plusOf(run, id), c1 = wallGot(run, id) ? wallCard(content, id) : cardOf(content, id), c0 = pl ? pressCopy(c1, pl, pressCap(content)) : c1, c = c0 && run && run.star17 ? up17(c0, run.star17) : c0; if (c && condOn(run)) return condCard(run, id, c); if (!c || !wearOn(run)) return c;
    const W = wearCfg(content), w = run.wear[id] || null, mx = Math.max(0, W.maxLayers | 0);
    const n = w ? Math.max(0, Math.min(mx, w.n | 0)) : 0, g = w ? Math.max(0, w.g | 0) : 0;
    const x = Object.assign({}, c, { worn: n, ear: Math.max(0, (W.grooves | 0) - g) });
    if (n > 0) {
      const ax = wornAxes(c, W), k = n * Math.max(0, W.star | 0);
      x.wornAxis = ax[0];
      for (const a of ax) { const s = star(c, a); x[a] = Math.max(Math.min(1, s), s - k); }
    }
    return x;
  }
  // 這一輪剩下的客人主屬性（來客條公開；第 run.pos 位起到這一輪第 5 位）
  function luMains(run, content) {
    const first = luRoundStart(run), from = Math.max(first, run.pos | 0);
    const ms = roundMains(content, run.seedKey, run.runNo, Math.max(1, run.round | 0), Array.isArray(run.order) ? run.order : null);
    const out = []; for (let p = from; p < first + PER_ROUND; p++) out.push(ATTRS.includes(ms[p - first]) ? ms[p - first] : null);
    return out.length ? out : [null];
  }
  // 「幫我挑」的分數（SPEC-I §5.3）：這幾位客人逐位「剋他主屬性那軸的星 ×3＋最高星＋總星 ÷10」的平均；每層聽膩 −pen（星數照原卡，扣分另算）
  //   第 I 波 I-3b：mains 的一格可以是 {c,o,h} 權重（luMainsX 讀到籤的那幾位：他會出哪幾色）＝Σ 權重×3×剋那色的星
  function luCardScore(c, mains) {
    if (!c) return -Infinity;
    let s = 0; for (const m of mains) s += (m ? (typeof m === 'string' ? 3 * star(c, COUNTER_OF[m]) : ATTRS.reduce((t, a) => t + (+m[a] || 0) * 3 * star(c, COUNTER_OF[a]), 0)) : 0) + peak(c) + power(c) / 10;
    return s / Math.max(1, mains.length);
  }
  //   第 I 波 I-3b：重壓過的照加星後的星算（run.plus；沒有＝逐字）
  function luScoreOf(run, content, id, mains) { const pl = plusOf(run, id); return luCardScore(pl ? pressCopy(cardOf(content, id), pl, pressCap(content)) : cardOf(content, id), mains) - (+luCfg(content).pen || 0) * wearLayers(run, content, id); }
  // 第 I 波 I-3b（I-3a 審查 #7「sim 不讀算命情報」）：「幫我挑」讀這一輪翻到的籤（newStalls 開著才讀；沒翻到情報籤＝逐字 luMains）。
  //   讀到的那幾位改成權重：主屬性 0.25＋牌組三色比例 0.75（藏家／菁英籤）；帶王牌的那一色 +0.3（王牌籤）；菁英最大那張的主打軸 +0.3（最大那張籤）；加起來正規化成 1
  function luMainsX(run, content) {
    const mains = luMains(run, content);
    if (!nsOn(content) || !Array.isArray(run.fortune)) return mains;
    const fs = run.fortune.filter(f => isPlain(f) && f.round === run.round && f.slip !== 'omen');
    if (!fs.length) return mains;
    const from = Math.max(luRoundStart(run), run.pos | 0);
    return mains.map((m, k) => {
      const pos = from + k, w = { c: 0, o: 0, h: 0 }; let info = false;
      for (const f of fs) {
        if ((f.slip === 'boss' || f.slip === 'elite') && f.pos === pos && isPlain(f.ratio)) {
          const t = ATTRS.reduce((x, a) => x + Math.max(0, f.ratio[a] | 0), 0);
          if (t > 0) { for (const a of ATTRS) w[a] += 0.75 * Math.max(0, f.ratio[a] | 0) / t; if (m) w[m] += 0.25; info = true; }
        }
        if (f.slip === 'aces') for (const x of f.list || []) if (x && x.pos === pos && ATTRS.includes(x.attr)) { w[x.attr] += 0.3; info = true; }
        if (f.slip === 'top' && f.pos === pos && f.card) { w[topAttr({ c: f.c, o: f.o, h: f.h })] += 0.3; info = true; }
      }
      if (!info) return m;
      if (!(w.c + w.o + w.h > 0.999) && m) w[m] += 1;              // 只讀到王牌／最大那張（沒有比例）＝主屬性照算 1
      const t = w.c + w.o + w.h; for (const a of ATTRS) w[a] = w[a] / t;
      return w;
    });
  }
  // lineupPolicy(run, content) -> {ids, bench} | null（上場制關＝null）：畫面「幫我挑」與 sim 同一個函式。
  //   一輪中途空一格（上場那張賣掉）＝留著上場的那幾張、只補空格；替補＝剩下分數最高的 benchN 張。同分照包包順序
  // ---- v7 上場策略（S1b；dev/v7/SPEC.md §2 B2「lineupPolicy 重寫：知道偏科、休息、這一輪客人主打色」；裁定見 dev/v7/build/NOTES.md S1b）----
  //   舊算法每張各算各的分數取前五，看不到「五張合起來」：同一軸擠五張、另一軸沒人，或者放過一張之後那一軸就沒牌可出。v7（a3 或 b2 開著）改成整組一起算：
  //   這一輪剩下每一位客人，照他會出的顏色（偏科：照身分的配色形狀，主打色 a 張、另外兩色平分；讀到籤的照籤）連出三手的每一種順序（27 種）各打一遍：
  //     每手你出「沒在休息的牌裡，剋他那色的那一軸最大的那張」（同分留比較全能的那張），出完休息 rest 手（b2 沒開＝0＝馬上回來）。一張牌一手只能出一軸，全能的牌不會三軸各算一次。
  //     一張的價值＝它那一軸的星數（聽膩後的；重壓、保留星數照算），但他那色的牌比你大 2 星以上＝剋不動＝0（他的星數照 v7.decks.main 那一位的目標星；a3 沒開＝不擋）。
  //     分數＝三手平均（單位＝星）再對客人平均。
  //   挑法：貪心補滿（每次補讓整組分數漲最多的那張）再兩兩對調到不能再好。一輪中途補空格＝原本上場的留著、只補空格。純函式、不取亂數；v7 沒開＝逐字舊算法。
  const V7_POL = { lu: true, bag: true, shop: true };             // 量測用的對照開關（sim --v7pol；出貨不動）：上場整組挑／包包強度 v7 版／買唱片的門檻，各自可以退回舊算法
  const luV7On = run => V7_POL.lu && (v7On(run, 'a3') || v7On(run, 'b2'));
  const bagV7On = run => V7_POL.bag && (v7On(run, 'a3') || v7On(run, 'b2'));
  const LU_V7_SEQ = (() => { const o = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) o.push([a, b, c]); return o; })();   // 他連出三手的 27 種順序（ATTRS 的索引）
  // 他那一位的牌多大：[[星, 機率]…]（v7.decks.main 那一段的最低／最高，mix 成拿最高）；a3 沒開＝null（不擋）
  function luV7Stars(run, pos) {
    const D = v7On(run, 'a3') && isPlain(run.v7.decks) ? run.v7.decks : null, r = D ? v7Step(D.main, Math.max(1, pos | 0)) : null;
    if (!r) return null;
    const lo = r[1] | 0, hi = r[2] | 0, mix = lo === hi ? 1 : Math.max(0, Math.min(1, +D.mix || 0));
    return lo === hi ? [[lo, 1]] : [[lo, 1 - mix], [hi, mix]];
  }
  // 這一輪剩下的客人（o.generic＝不看這一輪是誰：三色平均的一位，bagScore 用）：[{w:{c,o,h} 他出哪色的比例, st: 他的牌多大}]
  function luV7Ctx(run, content, o) {
    const rest = v7On(run, 'b2') && isPlain(run.v7.rest) ? Math.max(1, Math.min(3, run.v7.rest.n | 0)) : 0;
    if (o && o.generic) return { rest, guests: [{ w: { c: 1 / 3, o: 1 / 3, h: 1 / 3 }, st: luV7Stars(run, run.pos) }] };
    const first = luRoundStart(run), from = Math.max(first, run.pos | 0), mains = luMainsX(run, content), D = v7On(run, 'a3') && isPlain(run.v7.decks) ? run.v7.decks : null;
    const guests = mains.map((m, k) => {
      const pos = from + k, st = luV7Stars(run, pos);
      if (isPlain(m)) return { w: { c: +m.c || 0, o: +m.o || 0, h: +m.h || 0 }, st };          // 讀到籤的那幾位（luMainsX 的權重）
      if (!ATTRS.includes(m)) return { w: { c: 1 / 3, o: 1 / 3, h: 1 / 3 }, st };
      const id = Array.isArray(run.order) ? run.order[pos - first] : null;
      const sh = D ? (classAt(pos) === 'boss' ? D.boss : isPlain(D.shapes) ? D.shapes[id] : null) : null;
      const tot = Array.isArray(sh) ? sh.reduce((s, x) => s + (x | 0), 0) : 0, share = tot > 0 ? (sh[0] | 0) / tot : 0.7;   // 沒有形狀（a3 沒開、不認得的客人）＝現行 mainShare 0.7
      const w = {}; for (const a of ATTRS) w[a] = a === m ? share : (1 - share) / 2;
      return { w, st };
    });
    return { rest, guests: guests.length ? guests : [{ w: { c: 1 / 3, o: 1 / 3, h: 1 / 3 }, st: luV7Stars(run, run.pos) }] };
  }
  // 一組上場的分數（cards＝卡的拷貝，星數已經是這一趟的樣子；ctx＝{rest: 放過休息幾手, guests:[{w, st}]}）。同一組牌不管怎麼排分數都一樣。
  //   ctx._m＝這一次決定的快取（牌 → 對每一種「他的牌多大」的三色價值）；同一個 ctx 期間牌的拷貝不能改
  function luV7Val(c, g, ctx) {
    const M = ctx._m || (ctx._m = new Map()); let by = M.get(c); if (!by) M.set(c, by = {});
    const k = g.k !== undefined ? g.k : (g.k = g.st ? JSON.stringify(g.st) : '');
    let v = by[k];
    if (!v) {
      v = by[k] = [0, 0, 0, 0];
      for (let x = 0; x < 3; x++) { const z = star(c, COUNTER_OF[ATTRS[x]]); let y = z; if (g.st) { y = 0; for (const [hs, ps] of g.st) if (hs - z < CFG.threshold) y += ps * z; } v[x] = y; v[3] += y; }
    }
    return v;
  }
  function luV7Score(cards, ctx) {
    const n = cards.length; if (!n) return 0;
    const rest = Math.max(0, ctx.rest | 0), memo = {}, r = new Array(n);
    let s = 0;
    for (const g of ctx.guests) {
      const key = g.k !== undefined ? g.k : (g.k = g.st ? JSON.stringify(g.st) : '');
      let S = memo[key];
      if (!S) {                                                      // 同一張「他的牌多大」的客人共用：27 種順序各打一遍
        const val = cards.map(c => luV7Val(c, g, ctx));
        S = memo[key] = LU_V7_SEQ.map(seq => {
          r.fill(0); let tot = 0;
          for (let t = 0; t < 3; t++) {
            const X = seq[t]; let bi = -1, bv = null;
            for (let i = 0; i < n; i++) {
              if (r[i]) continue; const v = val[i];
              if (bi < 0 || v[X] > bv[X] + 1e-9 || (v[X] > bv[X] - 1e-9 && (v[3] < bv[3] - 1e-9 || (v[3] < bv[3] + 1e-9 && (v[0] < bv[0] - 1e-9 || (v[0] < bv[0] + 1e-9 && v[1] < bv[1] - 1e-9)))))) { bi = i; bv = v; }   // 同分留比較全能的那張（總值小的先出；再同分照三色的值排，跟牌的順序無關）
            }
            for (let i = 0; i < n; i++) if (r[i] > 0) r[i]--;
            if (bi >= 0) { tot += bv[X]; r[bi] = rest; }
          }
          return tot / 3;
        });
      }
      const w = [+g.w.c || 0, +g.w.o || 0, +g.w.h || 0];
      for (let k = 0; k < 27; k++) { const q = LU_V7_SEQ[k], p = w[q[0]] * w[q[1]] * w[q[2]]; if (p > 0) s += p * S[k]; }
    }
    return s / Math.max(1, ctx.guests.length);
  }
  // 這一趟這張牌現在的樣子（聽膩後的；重壓、保留星數照算）
  const luV7Card = (run, content, id) => (wearOn(run) || condOn(run) ? wornCard(content, run, id) : ownCard(content, run, id));
  // 從 ids 裡挑 n 張（keep＝一定要留著的）：貪心補滿＋兩兩對調。回 [ids]（keep 在前、照挑進來的順序）
  function luV7Pick(run, content, ids, n, keep, ctx) {
    const cs = {}; for (const id of ids) cs[id] = luV7Card(run, content, id);
    return luV7Best(cs, n, keep, ctx).ids;
  }
  // cs＝{id: 卡的拷貝}。回 {ids, score}（score＝整組分數＋總星的小尾數：同分取總星大的）
  function luV7Best(cs, n, keep, ctx) {
    const all = Object.keys(cs).filter(id => cs[id]), sc = L => luV7Score(L.map(id => cs[id]), ctx) + 1e-4 * L.reduce((s, id) => s + power(cs[id]), 0);
    const out = (keep || []).filter(id => all.includes(id)).slice(0, n), fixed = out.length;
    // 候選先縮小（包包幾十張時每張都試太慢）：每一軸星數前 n 名＋總星前 n 名＋keep；其他的不可能擠進五張
    let pool = all;
    if (all.length > 4 * n) {
      const S = new Set(out), top = f => all.slice().sort((a, b) => f(cs[b]) - f(cs[a]) || all.indexOf(a) - all.indexOf(b)).slice(0, n).forEach(id => S.add(id));
      for (const a of ATTRS) top(c => star(c, a)); top(power);
      pool = all.filter(id => S.has(id));
    }
    while (out.length < Math.min(n, pool.length)) {
      let b = null, bv = -Infinity;
      for (const id of pool) { if (out.includes(id)) continue; const v = sc(out.concat([id])); if (v > bv + 1e-9) { bv = v; b = id; } }
      if (b == null) break; out.push(b);
    }
    for (let pass = 0; pass < 12; pass++) {
      let cur = sc(out), bi = -1, bj = null;
      for (let i = fixed; i < out.length; i++) for (const id of pool) {
        if (out.includes(id)) continue;
        const L = out.slice(); L[i] = id; const v = sc(L);
        if (v > cur + 1e-9) { cur = v; bi = i; bj = id; }
      }
      if (bi < 0) break; out[bi] = bj;
    }
    return { ids: out, score: sc(out) };
  }
  function lineupPolicy(run, content) {
    if (!lineupOn(run)) return null;
    if (luV7On(run)) {                                             // v7：整組一起挑（上面那一段）
      const n = luN(content), bag = (run.bag || []).filter(id => cardOf(content, id)), ctx = luV7Ctx(run, content);
      const keep = Array.isArray(run.lineup) && luRound(run) ? run.lineup.filter((id, k, a) => bag.includes(id) && a.indexOf(id) === k).slice(0, n) : [];
      const ids = luV7Pick(run, content, bag, n, keep, ctx);
      const mains = luMainsX(run, content), sc = {}; for (const id of bag) sc[id] = luScoreOf(run, content, id, mains);
      const bench = [], bn = benchN(run, content);
      for (const id of bag.slice().sort((a, b) => sc[b] - sc[a] || bag.indexOf(a) - bag.indexOf(b))) { if (bench.length >= bn) break; if (!ids.includes(id)) bench.push(id); }
      return { ids, bench };
    }
    const n = luN(content), bag = (run.bag || []).filter(id => cardOf(content, id)), mains = luMainsX(run, content), sc = {};
    for (const id of bag) sc[id] = luScoreOf(run, content, id, mains);
    const order = bag.slice().sort((a, b) => sc[b] - sc[a] || bag.indexOf(a) - bag.indexOf(b));
    const ids = Array.isArray(run.lineup) && luRound(run) ? run.lineup.filter((id, k, a) => bag.includes(id) && a.indexOf(id) === k).slice(0, n) : [];
    for (const id of order) { if (ids.length >= Math.min(n, bag.length)) break; if (!ids.includes(id)) ids.push(id); }
    const bench = [], bn = benchN(run, content);
    for (const id of order) { if (bench.length >= bn) break; if (!ids.includes(id)) bench.push(id); }
    return { ids, bench };
  }
  // 前期省一下（SPEC-I §5.4；CRITIQUE 6-3）：包包 ≤ quietMax 張、這一輪沒有新拿到的、也沒有聽膩的 → 畫面不出上場面板（吐司 C.lineup.ui.quiet、直接送 lineupPolicy）
  function lineupQuiet(run, content) {
    if (!lineupOn(run)) return false;
    const bag = run.bag || [];
    return bag.length <= (luCfg(content).quietMax | 0) && !(run.lineupFresh || []).some(id => bag.includes(id)) && !bag.some(id => wearLayers(run, content, id) > 0);
  }
  // 這一位要打的那幾張（fightSetup 用）：上場制那幾輪＝run.lineup（還沒挑＝整個包包；空一格還沒補＝照 lineupPolicy 補，手牌不缺）；其他＝整個包包
  function lineupOf(run, content) {
    const bag = (run.bag || []).slice();
    if (!lineupOn(run) || !luRound(run) || !Array.isArray(run.lineup)) return bag;
    const n = luN(content);
    if (bag.length <= n) return bag;
    const L = run.lineup.filter((id, k, a) => bag.includes(id) && a.indexOf(id) === k).slice(0, n);
    return L.length >= n ? L : lineupPolicy(run, content).ids;
  }
  function wearStats(run) { const S = run.stats || (run.stats = {}); if (!S.wear || typeof S.wear !== 'object') S.wear = { plays: 0, wornPlays: 0, layers: 0, rest: 0 }; return S.wear; }
  // 換輪（advance 新一輪的補貨之後、攤位之前；中繼點選秀完、jumpTo 也叫）：上一輪 rested 的聽膩全清（坐板凳回滿）、上場中的每輪回 back 格；
  //   上場制那幾輪：lineup＝null、bench＝[]、lineupDue（攤位那一步或來客畫面開面板）；rested＝現在的包包（開打時上場的那幾張移出去）
  function luNewRound(run, content, o) {
    const act = luRound(run);
    if (wearOn(run) && !(o && o.noRest)) {
      const W = wearCfg(content), rest = Array.isArray(run.rested) ? run.rested : [], preLu = deckOn(run) || luRoundStart(run) - PER_ROUND < luFrom(run);   // 剛結束那一輪還不是上場制（整包上場；v9 整包輪流＝整趟都是）
      // v7 B2 耐聽連動（dev/v7/SPEC.md §2 B2）：v7 開著時上場中的牌換輪也回 v7.wearBack 格（上場制那幾輪；整包上場那幾輪照舊 backPre）
      const v7b = !preLu && v7On(run, 'b2') && Number.isInteger(run.v7.wearBack) ? Math.max(0, run.v7.wearBack) : null;
      const back = v7b != null ? v7b : deckOn(run) ? deckBack(run, content) : Math.max(0, (preLu && W.backPre != null ? W.backPre : W.back) | 0);   // v6 第 2 段 backPre＝整包上場那幾輪結束時回幾格（沒給＝back）
      for (const id of Object.keys(run.wear)) {
        const w = run.wear[id];
        if (!run.bag.includes(id) || !w || typeof w !== 'object') { delete run.wear[id]; continue; }
        if (rest.includes(id)) { if ((w.n | 0) > 0) wearStats(run).rest++; delete run.wear[id]; continue; }
        if (back && W.backAll) {                                 // v6 第 2 段：每輪回 back 格、可以退掉聽膩層（總用量＝層×格＋格；滿層卡住那格算剛好滿層）
          const G = Math.max(1, W.grooves | 0), mx = Math.max(0, W.maxLayers | 0); let t = Math.min((w.n | 0) * G + (w.g | 0), mx * G) - back;
          if (t <= 0) { delete run.wear[id]; continue; }
          let n = Math.floor(t / G), g = t - n * G; if (n >= mx) { n = mx; g = G; }
          run.wear[id] = { g, n }; continue;
        }
        if (back && (w.n | 0) < (W.maxLayers | 0)) { w.g = Math.max(0, (w.g | 0) - back); if (!w.g && !(w.n | 0)) delete run.wear[id]; }
      }
    }
    if (lineupOn(run)) {
      run.lineupFresh = [];
      if (act) { run.lineup = null; run.bench = []; run.lineupDue = true; } else run.lineupDue = false;
    }
    if (deckOn(run)) { run.fresh0 = Array.isArray(run.fresh) ? run.fresh.slice() : []; run.fresh = []; }   // fresh0＝剛打完那一輪（上一個市集起）拿到的：接下來這個市集的唱片醫生也算「這一輪新到的」（docFresh；RULINGS 153）
    if (condOn(run)) return;                                        // 片況沒有坐板凳回滿這回事
    run.rested = act || wearRound(run) ? run.bag.slice() : [];
  }
  // 主線對決算完耐聽（finishFight；duel.wearOn＝這場要算：上場制那幾輪、這一位第一場、不是序章）：每張 g＋出牌次數，滿 grooves 格＝聽膩一層、g 回 0；
  //   滿 maxLayers 層之後停在空的（g＝grooves）、不再扣。回 [{id, n}]（這場新聽膩的，n＝現在幾層）
  function wearRecord(run, content, plays) {
    const W = wearCfg(content), G = Math.max(1, W.grooves | 0), mx = Math.max(0, W.maxLayers | 0), out = [], S = wearStats(run);
    if (Array.isArray(run.rested) && run.rested.length) run.rested = run.rested.filter(id => !((plays || {})[id] > 0));   // v6 第 2 段：出過的不算坐板凳（上場制那幾輪開打時已經拿掉＝不變；整個包包上場那幾輪靠這行）
    for (const id of Object.keys(plays || {})) {
      const k = plays[id] | 0; if (!(k > 0) || !run.bag.includes(id)) continue;
      const w = run.wear[id] || { g: 0, n: 0 }; S.plays += k; if ((w.n | 0) > 0) S.wornPlays += k;
      if ((w.n | 0) >= mx) { run.wear[id] = { g: G, n: mx }; continue; }
      let g = (w.g | 0) + k, n = w.n | 0, up = 0;
      while (g >= G && n < mx) { g -= G; n++; up++; }
      if (n >= mx) g = G;
      run.wear[id] = { g, n };
      if (up) { out.push({ id, n }); S.layers += up; }
    }
    return out;
  }
  // ============================================================================================================================
  // 片況（content C.cond；規格 dev/v13/SPEC-cond.md）
  //   店主 2026-12-23：「讓每一張專輯分成不同的片況 每次出牌都會減損耐久 可以靠找老闆洗片恢復一些 但最大值每次都會永久下降（這個數值隱藏 只顯示片況 比如 new nm+ nm vg+ vg fair）
  //     最後壞了就不能播放了 如果想要就得碰運氣再從店裡買回來」；12-24：「片況就是我說的new nm+這個系統」。
  //   整包輪流、新開的一趟才有（newRun）；有 run.cond＝沒有 run.wear（聽膩）。舊的一趟、?v9=0、?cond=0＝沒有 run.cond＝下面每一支都不動。
  //   run.cond＝{ k 數字快照（content.cond.num）, c:{卡 id:{h 還能放幾次, w 洗過幾次, m? 1＝整新過}}, lost:[{id, pos, pk, pw, free?, plus?, o? 擺出來過幾次}] 播壞還沒回來的,
  //     find 這一輪老闆找到的那張｜null, got 找到過幾次, free:[本來不是買的、播壞了又買回來的]（結束那頁照樣能帶走）, out:[賣掉、寄賣出去的]（這一趟不再進貨）, news:[{t:'broke', ids, fill, pos}｜{t:'found', id, round}] 畫面還沒演的, n:{wash, broke, back, fill}, fu? {r, n} 洗碟機這一輪免費洗掉幾張, tk? 0|1|2（v15）老闆欠你一張免費的｜一次全部洗好 }
  //   h（還能放幾次）是藏起來的數字：只在這一段用。給畫面的一律是等級（condOf／condOffer／對決裡卡片的 cnd），不要把 h 寫上畫面。
  //   對決裡你的卡（wornCard 的拷貝）多 cnd＝{g 等級, i 第幾級（0＝全新）, noisy? 有雜音, ax? 少星的那一種, from? 原本幾星, n? 少幾星, last? 這場出過就壞, fx? {c, o, h} 剛洗好（v15；原本三個星數）, fd? 1＝剛洗好那一下這場用過了}
  // ============================================================================================================================
  //   v15（店主 2026-12-24「讓唱片的耐久度更容易下降更需要洗 洗完第一次播放會有效果加成」；規格 dev/v15/SPEC.md §1）：開著 content.v15 的新一趟（run.v15）用 content.cond.num15 那一組數字，快照多一個記號 k.v15；
  //     run.cond.c[id].f＝1 剛洗好（condWash、condMint 寫；播過而且打贏＝condRecord 刪；輸了、沒播到＝留著）、run.cond.tk＝0|1|2 老闆欠你一張免費的、2＝欠你一次全部洗好（洗不動的也行）（打贏講好的那一樣；condWashQuote 報價、choose wash 用掉）。
  //     對決裡那份拷貝：cnd.fx＝{c, o, h} 原本三個星數（三軸已經多 k.fresh 星，夾在 7）；播出去、放回背包最底下時換回原本的，改記 cnd.fd＝1（這場用過了）。
  //   每出一次降一級（店主 2026-12-25「然後讓唱片每次出牌都會降耐久度」；SPEC §8）：v15 的一趟出一次 h −1、當場就變（舊的一趟照舊：打贏才扣、結帳一次扣、一場最多到剩 1）。
  //     對決自己帶著：duel.p.cond＝{g 等級表, h:{卡 id: 現在還能放幾次；0＝這一場壞了}}（condStartWear 開打時拍、resolveTurn 每一手改），放回背包最底下的那一份換成降過的樣子（condWear）。
  //     FAIR 再出＝這一手照打、不放回去；台上跟背包加起來只剩那一張＝先不壞（結帳才算）。打完（輸贏都算）finishFight → condRecord 用 duel.p.plays 寫回 run.cond.c；
  //     對決進行中從別的地方看（condOf、condCard、condStar）＝照 duel.p.cond（condH）：只有讀，run.cond.c 到結帳那一刻才動＝不會扣兩次。
  //     判斷一律看 run.cond.k.v15（condFreshN），不看 content：舊的一趟、?v15=0 讀檔多少次都不會多出加成
  // ============================================================================================================================
  // v15（content C.v15；規格 dev/v15/SPEC.md）：run.v15＝{want: 開局拍的數字}。整包輪流、新開的一趟才有；沒有＝舊的一趟、?v15=0（newRun o.v15 false）、?v9=0＝原本的流程一個字都不變
  //   v15On(run) 這一趟有沒有 · v15Live(content, v9) 現在新開一趟會不會有（規則頁這種沒有 run 的地方用）
  const v15On = run => !!run && isPlain(run.v15);
  function v15Cfg(content) { const c = content && content.v15; return isPlain(c) && c.on === true && isPlain(c.want) ? c : null; }
  function v15Live(content, v9) { return !!v15Cfg(content) && deckLive(content, v9); }
  const condOn = run => !!run && isPlain(run.cond) && isPlain(run.cond.k) && isPlain(run.cond.c);
  // 數字合不合法：等級由好到壞、at 遞減到 1；caps＝洗過 0／1／2…次能回到的最好；價錢與機會少一個都不行（當成 0 就變成免費洗片、賣不到錢）
  function condNumOk(k) {
    if (!isPlain(k) || !Array.isArray(k.grades) || k.grades.length < 2 || !Array.isArray(k.caps) || !k.caps.length || !isPlain(k.start)) return false;
    if (k.fresh != null && !(Number.isInteger(k.fresh) && k.fresh >= 0 && k.fresh <= 3)) return false;                      // v15：剛洗好第一次播多幾星（num 沒有這一欄）
    if (![k.price, k.sellCap, k.free].every(x => Number.isInteger(x) && x >= 0) || !(typeof k.back === 'number' && k.back >= 0 && k.back <= 1) || !(Number.isInteger(k.floor) && k.floor >= CFG.handSize)) return false;
    if (!k.grades.every((g, i, a) => isPlain(g) && typeof g.k === 'string' && Number.isInteger(g.at) && g.at >= 1 && (!i || g.at < a[i - 1].at)) || k.grades[k.grades.length - 1].at !== 1) return false;
    return k.caps.every((x, i, a) => Number.isInteger(x) && x >= 1 && x <= k.grades[0].at && (!i || x <= a[i - 1])) && Object.keys(k.start).every(x => { const v = k.start[x], L = x !== 'gifts' ? [v] : Array.isArray(v) && v.length ? v : [null]; return L.every(y => Number.isInteger(y) && y >= 1 && y <= k.grades[0].at); });
  }
  function condCfg(content) { const c = content && content.cond; return isPlain(c) && c.on === true && condNumOk(c.num) && (c.num15 == null || condNumOk(c.num15)) ? c : null; }
  // 這一趟的數字快照：v15 的一趟＝num15＋記號 v15（沒有 num15＝照 num、沒有記號）；其他＝num
  function condK(content, v15) { const c = condCfg(content); return v15 && c.num15 ? Object.assign(clone(c.num15), { v15: 1 }) : clone(c.num); }
  // 新開的一趟會不會有片況（規則頁、唱片資訊這些沒有 run 的地方用；v9＝網址 ?v9=）
  function condLive(content, v9) { return !!condCfg(content) && deckLive(content, v9); }
  function condNew(content, v15) { const k = condK(content, v15); return Object.assign({ k, c: {}, lost: [], find: null, got: 0, free: [], out: [], news: [], n: { wash: 0, broke: 0, back: 0, fill: 0 } }, k.v15 ? { tk: 0 } : {}); }
  // 剛洗好第一次播多幾星（只有 v15 的一趟；其他＝0＝下面每一處照舊）
  const condFreshN = run => (condOn(run) && run.cond.k.v15 ? Math.max(0, run.cond.k.fresh | 0) : 0);
  function condIdx(k, h) { const G = k.grades; for (let i = 0; i < G.length; i++) if (G[i] && h >= G[i].at) return i; return G.length - 1; }
  // 怎麼來的 → 剛拿到剩幾次（k.start：own 從唱片櫃帶來的、gifts 老闆送的那五張由強到弱、buy 照原價買的、crate 藏家木箱、drop 打贏客人拿的、sale 特價區、dig 挖到撿到轉到的；back 買回來＝buy）
  function condStart(k, src) { const S = k.start, x = S[src === 'back' ? 'buy' : src]; return Number.isInteger(x) ? x : Number.isInteger(S.drop) ? S.drop : k.grades[0].at; }
  function condAdd(run, id, src) { return (run.cond.c[id] = { h: condStart(run.cond.k, src), w: 0 }); }
  // v18 未拆封＝沒人放過：片況一律是最好的那一級、沒洗過（店主 12-27「未拆封就不可能是 vg+ 了，一律 new」）。整新過的記號 m 留著；要打進對決裡的那一份，開打時照這裡拍
  const sealedOf = (run, id) => !!run && isPlain(run.tag) && run.tag[id] === 'seal';
  function sealNew(run, id) { if (condOn(run)) run.cond.c[id] = Object.assign({ h: run.cond.k.grades[0].at, w: 0 }, condPeek(run, id).m === 1 ? { m: 1 } : {}); }
  // 老闆送的那五張（新開一趟、換派）：他自己店裡放的，最常放的最舊——照那一派五張由強到弱拿 k.start.gifts；同一派每次都一樣（從唱片櫃帶來的頂掉幾張，剩下的不變）。沒有這一串、不是那五張＝own
  function condGift(run, content, id) {
    const e = condAdd(run, id, 'own'), A = run.cond.k.start.gifts, w = x => cardOf(content, x) || {}; if (!Array.isArray(A) || !A.length) return e;
    const G = giftsOf(content, run.ace), i = G.slice().sort((a, b) => peak(w(b)) - peak(w(a)) || power(w(b)) - power(w(a)) || G.indexOf(a) - G.indexOf(b)).indexOf(id);
    if (i >= 0) e.h = A[Math.min(A.length - 1, i)];
    return e;
  }
  const condPeek = (run, id) => isPlain(run.cond.c[id]) ? run.cond.c[id] : { h: condStart(run.cond.k, 'drop'), w: 0 };
  // v15 正在打的那一場帶著的片況（run.duel.p.cond）｜null；condH＝這張現在還能放幾次（正在打＝照那一場的；0＝這一場壞了、還沒結帳）
  const condHot = run => { const D = run.duel, W = D && D.condOn === true && run.cond.k.v15 && D.p && D.p.cond; return isPlain(W) && isPlain(W.h) ? W : null; };
  const condH = (run, id) => { const W = condHot(run); return W && Number.isInteger(W.h[id]) ? W.h[id] : condPeek(run, id).h; };
  // condOf(run, id) -> 背包裡這張現在的片況（給畫面；沒有剩幾次）：{g 等級, i 第幾級, star 最高的屬性少幾星, last 這場出過就壞, washed 洗過幾次, to 洗了變哪一級｜null, spent 有雜音但洗不動了, full 洗滿了（還乾淨也算：之後有雜音就洗不動）, fresh? true＝剛洗好、還沒播（v15；有才有這個鍵）, broke? true＝正在打的這一場壞掉了（v15；打完才離開背包）}。正在打的時候＝已經降過的（condH）
  function condOf(run, id) {
    if (!condOn(run)) return null;
    const K = run.cond.k, e = condPeek(run, id), h = condH(run, id), i = condIdx(K, h), n = K.grades[i].star | 0, w = e.w | 0, more = w < K.caps.length - 1 && e.r !== 1;   // e.r＝v17 救回來的：以後怎樣都不能再洗
    const q = { g: K.grades[i].k, i, star: n, last: h <= 1, washed: w, to: n > 0 && more ? K.grades[condIdx(K, Math.max(h, K.caps[w + 1]))].k : null, spent: n > 0 && !more, full: !more }; if (e.r === 1) q.fin = 1;
    if (e.f === 1 && condFreshN(run) > 0 && !(condHot(run) && ((run.duel.p.plays || {})[id] | 0) > 0)) q.fresh = true;
    if (h < 1) q.broke = true;
    return q;
  }
  // 還沒拿到的那張會是什麼片況。where＝它擺在哪：bin 箱子｜blind 盲選｜ask 委託買到的｜bargain 特價區｜loot 打贏拿的｜chest 藏家木箱｜spar 切磋｜dig 挖寶｜warehouse 白拿｜gear 轉蛋｜
  //   trade 同業調貨｜market 特賣與福袋｜consignGet 寄賣換的｜draft 開場選的｜gift 開局免費挑的三張（在特價區挑的＝跟之後在那裡買的一樣舊）。choose 拿到的跟這裡寫的是同一支（condFrom）
  const COND_WHERE = { ev: 'drop', gift: 'sale', bin: 'buy', blind: 'buy', ask: 'buy', trade: 'buy', market: 'buy', loot: 'drop', chest: 'crate', spar: 'drop', consignGet: 'drop', draft: 'drop', fresh: 'own', bargain: 'sale', dig: 'dig', warehouse: 'dig', gear: 'dig' };
  function condFrom(run, where, id) {
    if (where === 'bargain' && id != null) { if (condFind(run) === id) return 'back'; const R = shopOf(run).radio; if (R && R.id === id) return 'buy'; }   // 找回來的、電台那張：照原價＝全新
    return COND_WHERE[where] || 'drop';
  }
  function condOffer(run, where, id) { if (!condOn(run)) return null; const PT = (where === 'loot' || where === 'chest') && isPlain(run.pending) && isPlain(run.pending.tags) ? run.pending.tags : null; if (PT && id != null && PT[id] === 'seal') return run.cond.k.grades[0].k; if (where === 'loot' && wantFresh(run)) where = 'fresh'; const K = run.cond.k; return K.grades[condIdx(K, condStart(K, condFrom(run, where, id)))].k; }
  // 這個選擇拿到的唱片算從哪來（chooseLu 在做之前先問：做完攤位可能已經收掉了）
  function condWhere(run, ch) {
    const p = run.pending;
    switch (ch && ch.type) {
      case 'take': return p && p.kind === 'chest' ? 'chest' : wantFresh(run) ? 'fresh' : 'loot';   // fresh＝v15 講好「三張都全新」的那一列
      case 'bargainPick': return 'gift';
      case 'buyBargain': return 'bargain';
      case 'buy': return 'bin';
      case 'blindBuy': return 'blind';
      case 'ev': return 'ev';                                       // v16 店裡的小事：來賣的、來換的、老闆挑的
      case 'x17': return 'ev';                                      // v17 補給、留下來的人、換片箱（真的照哪一種算在 gain17 裡先寫好）
      case 'askKeep': return 'ask';
    }
    return p && isPlain(p.cur) && COND_WHERE[p.cur.kind] ? p.cur.kind : p && p.type === 'draft' ? 'draft' : 'loot';
  }
  // 進了背包（luBagSync 叫）：照來源給片況；原本在「播壞的」名單上＝拿回來了，名單劃掉。是老闆找回來那張（src 'back'）＝星數跟壞掉那張一樣（保留星數的戰利品）；籤與重壓的星沒有
  function condEnter(run, content, id, src) {
    const C = run.cond, k = C.lost.findIndex(x => x && x.id === id), L = k >= 0 ? C.lost[k] : null;
    condAdd(run, id, src); if (sealedOf(run, id)) sealNew(run, id); C.out = C.out.filter(x => x !== id);
    if (L) { C.lost.splice(k, 1); if (L.free && !C.free.includes(id)) C.free.push(id); }
    if (src === 'back') { C.n.back++; if (L && isPlain(L.plus) && !plusOf(run, id)) { if (!isPlain(run.plus)) run.plus = {}; run.plus[id] = Object.assign({}, L.plus); } }
    if (C.find === id) { C.find = null; const SH = run.shop; if (SH && Array.isArray(SH.bargain)) SH.bargain = SH.bargain.filter(x => x !== id); }
    C.news = C.news.filter(x => !(x && x.t === 'found' && x.id === id));
  }
  // 離開背包（luBagSync 叫；賣掉、寄賣、播壞）：片況、重壓的星跟著那張走；記進「不再進貨」；架上剛好有同一張＝也拿掉（不然賣掉有雜音的再買一張全新的，比洗片便宜）
  function condLeave(run, gone) {
    const C = run.cond, SH = run.shop, cut = a => (a.some(x => gone.includes(x)) ? a.filter(x => !gone.includes(x)) : a);
    for (const id of gone) { delete C.c[id]; if (isPlain(run.plus)) delete run.plus[id]; if (!C.out.includes(id)) C.out.push(id); }
    if (SH && isPlain(SH.bins)) for (const k of Object.keys(SH.bins)) if (Array.isArray(SH.bins[k])) SH.bins[k] = cut(SH.bins[k]);
    if (SH && Array.isArray(SH.bargain)) SH.bargain = cut(SH.bargain);
  }
  // 這一趟不再進貨的：賣掉、寄賣出去的＋播壞還沒回來的（那張只能等老闆找到，擺在特價區第一格）。箱子、想要清單、特價區、盲選、電台、委託、攤位、補位都扣；客人自己帶來的唱片照掉
  const condOut = run => (condOn(run) ? (Array.isArray(run.cond.out) ? run.cond.out : []).concat(run.cond.lost.map(x => x && x.id)) : []);
  //   特價那一堆只有十幾張：扣到剩不到三張＝賣掉的放回去（播壞的不放）
  function condBin(run, ids) {
    const o = condOut(run); if (!o.length) return ids;
    const a = ids.filter(id => !o.includes(id)); if (a.length >= 3) return a;
    const L = condLost(run); return ids.filter(id => !L.includes(id));
  }
  // 雜音扣在哪一軸、扣幾星：這張「還沒重壓」時最高的那一軸（重壓別軸不會把雜音搬走：醫生鈕上寫「經典 3→4」，壓完就是 4）。最低留 1 星 -> [軸, 扣幾星]
  function condNoise(c, k) {
    const p = c.pressed, u = ATTRS.includes(p) ? Object.assign({}, c, { [p]: Math.max(1, star(c, p) - 1) }) : c, a = topAttr(u);
    return [a, Math.max(0, Math.min(k, star(u, a) - 1))];
  }
  // 比「會不會變強」用的樣子（bagScore）：背包裡有雜音的＝扣過星的；其他原樣
  function condStar(run, id, c) {
    if (!c || !condOn(run) || !(run.bag || []).includes(id)) return c;
    const n = run.cond.k.grades[condIdx(run.cond.k, condH(run, id))].star | 0; if (!(n > 0)) return c;
    const [a, k] = condNoise(c, n), x = Object.assign({}, c); x[a] = star(c, a) - k; return x;
  }
  // 對決與比分用的樣子：有雜音＝最高的屬性少 star 星（最低 1 星）。不在背包裡的（架上、對手的）＝原樣、沒有 cnd
  function condCard(run, id, c) {
    return (run.bag || []).includes(id) ? condDress(c, condOf(run, id)) : c;
  }
  // 照這一級的樣子（q＝condOf 那幾欄 g、i、star、last）：回一份新的。c 要是「沒扣雜音、沒加剛洗好」的那一份
  function condDress(c, q) {
    const x = Object.assign({}, c, { cnd: { g: q.g, i: q.i } });
    if (q.star > 0) { const [a, k] = condNoise(c, q.star), s = star(c, a); x[a] = s - k; x.wornAxis = a; Object.assign(x.cnd, { noisy: 1, ax: a, from: s, n: k }); }
    if (q.last) x.cnd.last = 1;
    return x;
  }
  // 反過來：對決裡那一份 → 原本的星數（剛洗好多的拿掉、雜音扣的還回去；籤與重壓、保留的星本來就在裡面，pressed 也還在＝condNoise 再扣一次還是同一種）
  function condBare(c) {
    const q = c.cnd, x = Object.assign({}, c); delete x.cnd; if (!isPlain(q)) return x;
    if (isPlain(q.fx)) { for (const a of ATTRS) if (Number.isInteger(q.fx[a])) x[a] = q.fx[a]; }
    else if (q.noisy) { if (ATTRS.includes(q.ax) && Number.isInteger(q.from)) x[q.ax] = q.from; delete x.wornAxis; }
    return x;
  }
  // v15 開打時拍給對決的（fightSetup → opts.wear15 → duel.p.cond）：等級表＋每張現在還能放幾次
  function condStartWear(run) { const h = {}, s = {}; for (const id of run.bag) { h[id] = condPeek(run, id).h; if (slvOf(run, id) > 0) s[id] = slvOf(run, id); } return Object.assign({ g: clone(run.cond.k.grades), h }, Object.keys(s).length ? { s } : {}); }   // s＝v17 換過內袋的還有幾次不變舊
  // v15 出一次＝降一級（resolveTurn 叫；還沒比就先算好，自己不改對決）：-> {card 放回背包最底下的那一份｜null＝壞了, h 剩幾次, ev 掉了等級才有｜null}｜null＝這一場不算（舊的一趟、切磋、序章、教學）
  //   ev＝{from 原本哪一級, g 現在哪一級, noisy? 1＝這一下剛有雜音（n＝少幾星；0＝最高只有 1 星，沒星可少）, fair? 1＝這一下變成再出就壞, broke? 1＝壞了（g 還是 FAIR）}
  //   台上跟背包加起來只剩這一張＝不壞（留在剩 1，貼紙不動；結帳照次數算＝那時才壞）
  function condWear(st, c) {
    const W = st.p.cond; if (!st.condOn || !isPlain(W) || !isPlain(W.h) || !Array.isArray(W.g) || !W.g.length || !W.g.every(g => isPlain(g) && Number.isInteger(g.at)) || !c || !isPlain(c.cnd) || !Number.isInteger(W.h[c.id])) return null;
    const h0 = W.h[c.id], only = st.p.hand.concat(st.p.draw).filter(Boolean).length <= 1, w = st.p.t18 && st.pTag && st.pTag[c.id] === 'pic' ? Math.max(1, ((st.v8.tag || {}).pic || {}).wear | 0) : 1, h = h0 > 1 ? Math.max(1, h0 - w) : only ? 1 : 0;   // v18 圖膠：一次舊 w 級（還剩兩次以上的不會一下就壞）
    const at = x => { const i = condIdx({ grades: W.g }, x); return { g: W.g[i].k, i, star: W.g[i].star | 0, last: x <= 1 }; }, a = at(h0), b = at(h);
    const X18 = st.p.t18, k18 = X18 && st.pTag ? st.pTag[c.id] : null, arm = X18 && X18.arm && st.n === 1;   // v18 自動回臂：每場第一手不會變舊
    if (arm || (isPlain(W.s) && W.s[c.id] > 0)) { const x = condDress(condBare(c), a); if (c.cnd.fx || c.cnd.fd) x.cnd.fd = 1; return Object.assign({ card: x, h: h0, f: h0, ev: null }, arm ? { arm: 1 } : { slv: 1 }); }   // v17 換過內袋：這一次不變舊
    if (!h) return { card: null, h, f: 0, ev: { from: a.g, g: b.g, broke: 1 } };
    const x = condDress(condBare(c), b); if (c.cnd.fx || c.cnd.fd) x.cnd.fd = 1;
    return { card: x, h, f: h0 > 1 ? h : 0, ev: b.i === a.i ? null : Object.assign({ from: a.g, g: b.g }, b.star > 0 && !(a.star > 0) ? { noisy: 1, n: x.cnd.n } : {}, b.last && !a.last ? { fair: 1 } : {}) };
  }
  // v15 剛洗好：對決用的那份拷貝（playerDef o.fresh；只有主線的對決）三種屬性各多 k.fresh 星，夾在 7；cnd.fx 記原本三個星數（夾到頂沒加到的也照實記）。
  //   只動這一份：condCard、condStar、bagScore、背包頁、唱片資訊都不加（只有一次，不能拿來比「會不會變強」）
  const FRESH_TOP = 7;
  function condFx(run, id, c) {
    const n = condFreshN(run); if (!c || !(n > 0) || !c.cnd || c.cnd.noisy || !condOf(run, id).fresh) return c;   // 有雜音的不會同時剛洗好（防呆）
    const x = Object.assign({}, c, { cnd: Object.assign({}, c.cnd, { fx: {} }) });
    for (const a of ATTRS) { x.cnd.fx[a] = star(c, a); x[a] = Math.max(star(c, a), Math.min(FRESH_TOP, star(c, a) + n)); }
    return x;
  }
  // 換回原本的星數（resolveTurn 算「少那 1 星結果會不會不一樣」；放回背包的那一份走 condWear）。揭曉那一手的 pCard 照舊是加過的那一份（回一份新的，不改原本那張）
  function condFxOff(c) {
    const f = c && c.cnd && c.cnd.fx; if (!f) return c;
    const x = Object.assign({}, c, { cnd: Object.assign({}, c.cnd, { fd: 1 }) }); delete x.cnd.fx;
    for (const a of ATTRS) if (Number.isInteger(f[a])) x[a] = f[a];
    return x;
  }
  // 開場先上台的：剛洗好的，星數高的先，最多台上那幾張（fightSetup → opts.openFx）
  function condFxIds(run, content, bag) {
    if (!(condFreshN(run) > 0)) return [];
    const S = id => { const c = effCard(content, run, id); return [peak(c), power(c)]; };
    return (bag || run.bag || []).filter(id => cardOf(content, id) && (condOf(run, id) || {}).fresh).map((id, i) => ({ id, i, s: S(id) }))
      .sort((a, b) => b.s[0] - a.s[0] || b.s[1] - a.s[1] || a.i - b.i).slice(0, CFG.handSize).map(x => x.id);
  }
  // 打完一場（finishFight）：plays＝{卡 id: 這場出了幾次}。舊的一趟只有打贏才叫：一場最多掉到剩 1；開打時就剩 1、這場又出過的＝壞了（離開背包）。
  //   v15（run.cond.k.v15）輸贏都叫、出幾次就扣幾次＝跟對決裡看到的一模一樣，扣到 0＝壞了。how 'lose'＝輸了但還沒結束：壞掉的照樣離開背包、不滿五張照樣補，但不再跳播壞小卡（對決裡看過了；
  //     老闆有補才留一則 news，多 lose:1）；'over'＝這一趟結束了：壞掉的留在背包（剩 1），不補、沒有 news（帶一張回去、結束那一頁照舊）
  //   -> {down:[{id, from, g, n? 0＝沒星可少}] 掉了等級的, broke:[id] 壞掉的（星數高的先）, fill:[id] 背包不滿五張老闆補的}｜null（沒有變化）
  function condRecord(run, content, plays, how, W) {   // W＝v18 的一場帶著的片況（duel.p.cond）：f＝每張打完真的剩幾次、su＝內袋用掉幾次；沒有＝照出幾次算
    const C = run.cond, K = C.k, v15 = !!K.v15, over = how === 'over', out = { down: [], broke: [], fill: [] }, st = {};
    for (const id of run.bag) {
      const n0 = (plays && plays[id]) | 0; if (!(n0 > 0)) continue;
      const f18 = W && isPlain(W.f) && Number.isInteger(W.f[id]) ? W.f[id] : null, n = n0 - slvUse(run, id, f18 != null ? (W.su || {})[id] | 0 : n0);                           // v17 換過內袋的那幾次不算
      const e = isPlain(C.c[id]) ? C.c[id] : condAdd(run, id, 'drop'), h0 = e.h, i0 = condIdx(K, h0);
      if ('f' in e) delete e.f;                                    // v15 剛洗好那一下用掉了（播過就算，輸贏都一樣；沒輪到的留著）
      e.h = v15 ? Math.max(over ? 1 : 0, f18 != null ? f18 : h0 - n) : h0 <= 1 ? 0 : Math.max(1, h0 - n);
      if (!e.h) { out.broke.push(id); continue; }
      const i1 = condIdx(K, e.h); if (i1 > i0) out.down.push(Object.assign({ id, from: K.grades[i0].k, g: K.grades[i1].k }, (K.grades[i1].star | 0) > 0 && peak(cardOf(content, id)) <= 1 ? { n: 0 } : {}));   // n 0＝最高只有 1 星，沒星可少（畫面不寫「少 1 星」）
    }
    for (const id of out.broke) { const pl = plusOf(run, id), c = pl ? pressCopy(cardOf(content, id), pl, pressCap(content)) : cardOf(content, id); st[id] = c ? { pk: peak(c), pw: power(c) } : { pk: 0, pw: 0 }; }
    out.broke.sort((a, b) => st[b].pk - st[a].pk || st[b].pw - st[a].pw);
    for (const id of out.broke) {
      const pl = plusOf(run, id), L = Object.assign({ id, pos: run.pos }, st[id]);
      if (pl && pl.keep) { L.plus = Object.assign({}, pl); if (ATTRS.includes(pl.press)) { L.plus[pl.press] = (pl[pl.press] | 0) - Math.max(1, (fairCfg(content).doctor || {}).star | 0); delete L.plus.press; } }   // 保留星數的戰利品：壓的那顆星拿掉、他打出來的星數留著
      if ((run.entered || []).includes(id) && (C.free.includes(id) || !((run.stats && run.stats.bought) || []).includes(id))) L.free = 1;   // 本來不是買的
      const before = run.bag.slice(); run.bag.splice(run.bag.indexOf(id), 1);
      for (const f of ['gifts', 'seeds', 'found', 'sellNext']) if (Array.isArray(run[f])) run[f] = run[f].filter(x => x !== id);   // 買回來＝買的（賣得掉、不算送的）
      if (isPlain(run.plus)) delete run.plus[id];
      luBagSync(run, content, before); if (run.tag) tagSync(run);
      C.lost = C.lost.filter(x => x && x.id !== id).concat([L]); C.out = C.out.filter(x => x !== id); C.n.broke++;
    }
    while (!over && (how === 'lose' ? src17(run, run).bag : run.bag).length < CFG.handSize) { const x = condFill(run, content); if (!x) break; out.fill.push(x); }
    if (out.broke.length) { C.news = C.news.filter(x => x && x.t !== 'broke'); if (how !== 'lose' || out.fill.length) C.news.push(Object.assign({ t: 'broke', ids: out.broke.slice(), fill: out.fill.slice(), pos: run.pos }, how === 'lose' ? { lose: 1 } : {})); }   // 上一場沒人演的丟掉（自動玩）
    return out.down.length || out.broke.length ? out : null;
  }
  // 背包不滿五張（台上固定五張）：老闆從特價那一堆補一張（免費；片況照特價區）。雜湊挑、不取 run.rng
  function condFill(run, content) {
    const all = (((content.bargain || {}).pool) || []).filter(x => cardOf(content, x) && !run.bag.includes(x)), ng = condOut(run), lost = condLost(run);
    let P = all.filter(x => !ng.includes(x)); if (!P.length) P = all.filter(x => !lost.includes(x)); if (!P.length) P = all;   // 先挑沒賣過、沒壞過的；都壞過了＝再找一張一樣的（名單劃掉）
    if (!P.length) P = Object.keys(content.cards).filter(x => !run.bag.includes(x) && !cardOf(content, x).tier && !tagAce(run, content, x)).sort((a, b) => power(cardOf(content, a)) - power(cardOf(content, b)) || (a < b ? -1 : 1)).slice(0, 20);
    if (!P.length) return null;
    const id = P[Math.floor(hash01(run.seedKey + '#' + run.runNo + '#condfill#' + run.pos + '#' + run.cond.n.fill) * P.length)], before = run.bag.slice(), SH = run.shop;
    run.bag.push(id); run.taken++; run.cond.n.fill++;
    if (!Array.isArray(run.gifts)) run.gifts = giftsOf(content, run.ace).filter(x => before.includes(x));   // 算老闆送的：賣不了錢、標「老闆送的」
    if (!run.gifts.includes(id)) run.gifts.push(id);
    if (!Array.isArray(run.entered)) run.entered = []; if (!run.entered.includes(id)) run.entered.push(id);
    if (SH && Array.isArray(SH.bargain)) SH.bargain = SH.bargain.filter(x => x !== id);
    luBagSync(run, content, before, () => 'sale');
    return id;
  }
  // 開新一輪（advance、jumpTo；補貨之前）：老闆找到一張播壞的——還沒擺出來過的先、星數高的先；這一趟第一次一定找得到，之後每輪機率 back。種子定（重新整理不變）。擺在特價區第一格一整輪（restock → condShelf）
  function condRound(run, content) {
    const C = run.cond, L = C.lost.filter(x => x && cardOf(content, x.id) && !cardOf(content, x.id).tier && !run.bag.includes(x.id));   // v16 牆上的名盤播壞了：不擺特價區，之後可能又掛回牆上（wallRoll）
    C.find = null; C.news = C.news.filter(x => x && x.t !== 'found');
    if (!L.length || (C.got > 0 && hash01(run.seedKey + '#' + run.runNo + '#condback#' + run.round) >= +C.k.back)) return null;
    const x = L.slice().sort((a, b) => (a.o | 0) - (b.o | 0) || b.pk - a.pk || b.pw - a.pw || a.pos - b.pos)[0];
    x.o = (x.o | 0) + 1; C.got++; C.find = x.id; C.news.push({ t: 'found', id: x.id, round: run.round });
    return x.id;
  }
  const condFind = run => (condOn(run) && typeof run.cond.find === 'string' ? run.cond.find : null);
  const condShelf = (run, out) => { const f = condFind(run); return f ? [f].concat(out.filter(id => id !== f)) : out; };
  const condLost = run => (condOn(run) ? run.cond.lost.map(x => x.id) : []);
  // 這一場剛播壞的（同一位客人的戰利品、木箱不會又掉同一張）
  const condJust = run => (condOn(run) ? run.cond.lost.filter(x => x.pos === run.pos).map(x => x.id) : []);
  const condDeck = (run, duel) => { const J = condJust(run); return J.length && duel && duel.e && Array.isArray(duel.e.deckIds) ? Object.assign({}, duel, { e: Object.assign({}, duel.e, { deckIds: duel.e.deckIds.filter(id => !J.includes(id)) }) }) : duel; };   // 給戰利品列看的那一副：拿掉這一場剛播壞的
  // 籤的名字：「近全新」就是 NM 的中文，跟片況撞名 → 有片況的一趟叫「平整」（content.cond.ui.mint）；效果、代號都不變。src＝run 或對決
  function tagZh(src, content, k) {
    if (tagGood(k)) return tagKs(k).map(x => tagZh(src, content, x)).filter(Boolean).join('・');   // v18 三個標籤
    const U = ((content && content.v8) || {}).ui || {}, M = ((content && content.cond) || {}).ui || {};
    if (k === 'mint' && src && (condOn(src) || src.condOn === true) && typeof M.mint === 'string' && M.mint) return M.mint;
    return isPlain(U.tag) && typeof U.tag[k] === 'string' ? U.tag[k] : '';
  }
  // 畫面演完那一則：拿掉（condSeen(run, 'broke')）。回那一則｜null
  function condSeen(run, t) { if (!condOn(run)) return null; const k = run.cond.news.findIndex(x => x && x.t === t); return k >= 0 ? run.cond.news.splice(k, 1)[0] : null; }
  // 有雜音或洗過＝老闆出不高、寄賣不收
  function condWorse(run, id) { if (!condOn(run)) return false; const q = condOf(run, id); return q.star > 0 || q.washed > 0; }
  // 洗片：只收有雜音、還洗得動的（兩位客人之間；v15 的一趟，打贏了還沒翻他那三張的時候也行）。w＋1、回到那一次的上限；v15＝寫 f（剛洗好）
  function condWash(run, id) { const e = isPlain(run.cond.c[id]) ? run.cond.c[id] : condAdd(run, id, 'drop'), P = run.cond.k.caps; e.w = Math.min(P.length - 1, (e.w | 0) + 1); e.h = Math.max(e.h, P[e.w]); if (condFreshN(run) > 0) e.f = 1; run.cond.n.wash++; }
  // 洗碟機（relic washer）：每一輪免費洗幾張（k.free）；這一輪用掉幾張記在 run.cond.fu＝{r 第幾輪, n}。片況的一趟它只做這件事
  //   （舊的「聽膩的唱片剋中多扣 3」不算：老闆叫你洗片、它又要片子髒才有用，兩邊打架）
  //   v15：condFree＝洗碟機剩的（condWasher）＋老闆欠的那一張（run.cond.tk；condTk）
  function condWasher(run) { if (!condOn(run) || !(run.relics || []).includes('washer')) return 0; const u = run.cond.fu; return Math.max(0, (run.cond.k.free | 0) - (isPlain(u) && u.r === run.round ? u.n | 0 : 0)); }
  //     tk＝2（第 2 輪起講好的「全部洗好」）：下一次洗，選了幾張都免費，洗不動的也洗得動（回到最後一次洗的上限）；洗一次就用掉
  const condTk = run => (condOn(run) && run.cond.tk === 1 ? 1 : 0), condAll = run => condOn(run) && run.cond.tk === 2;
  const condFree = run => (condAll(run) ? run.bag.length : condWasher(run) + condTk(run));
  const condTop = run => { const K = run.cond.k; return K.grades[condIdx(K, K.caps[K.caps.length - 1])].k; };   // 洗不動的又洗一次＝回到這一級
  // 什麼時候可以洗：逛得了店；v15 的一趟打贏了、正要拿他的東西的時候也行（小結算那一列；序章不算）
  const condCanWash = run => canShop(run) || (v15On(run) && !run.over && !run.duel && isPlain(run.pending) && run.pending.type === 'reward' && run.pending.prologue !== true && run.prologue !== 'pending');
  function condWashQuote(run, content, ids) {
    const fail = (error, id) => Object.assign({ ok: false, error, price: 0, each: 0, list: [] }, id ? { id } : {});
    if (!condOn(run)) return fail('off');
    if (!condCanWash(run)) return fail('notNow');
    if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length) return fail('badCount');
    const list = [], each = Math.max(0, run.cond.k.price | 0);
    for (const id of ids) {
      if (!run.bag.includes(id) || !cardOf(content, id)) return fail('notInBag', id);
      const q = condOf(run, id);
      if (!(q.star > 0)) return fail('clean', id);
      if (held17(run).includes(id)) return fail('held', id);
      if (!q.to && (!condAll(run) || q.fin)) return fail('spent', id);
      list.push({ id, from: q.g, to: q.to || condTop(run) });
    }
    if (condAll(run)) return { ok: true, price: 0, each, free: list.length, list, tk: list.length, all: 1 };
    const own = Math.min(condWasher(run), list.length), tk = Math.min(condTk(run), list.length - own), free = own + tk, price = each * (list.length - free);   // 免費的先扣洗碟機的，再扣老闆欠的那一張（tk）
    return Object.assign(run.money < price ? { ok: false, error: 'noMoney', price, each, free, list } : { ok: true, price, each, free, list }, tk ? { tk } : {});
  }
  // 洗片頁要列的：背包裡有雜音的（洗得動的在前、快壞的在前、星數高的在前、其他照背包順序）：[{id, g, to, last, spent, washed, main 背包裡最好的五張之一}]
  function condWashList(run, content) {
    if (!condOn(run)) return [];
    const all = condAll(run);                                      // 全部洗好（tk 2）：洗不動的也洗得動＝排在一起、寫得出洗到哪
    const w = id => { let q = condOf(run, id); const pl = plusOf(run, id), c = pl ? pressCopy(cardOf(content, id), pl, pressCap(content)) : cardOf(content, id); if (all && q.spent && !q.fin) q = Object.assign({}, q, { spent: false, to: condTop(run) }); return { id, q, pk: peak(c), pw: power(c) }; };
    const fifth = run.bag.filter(id => cardOf(content, id)).map(id => w(id).pk).sort((a, b) => b - a)[CFG.handSize - 1] || 0;
    const no = held17(run);                                        // v17 押著的、給人帶回去聽的不在店裡
    return (run.bag || []).filter(id => cardOf(content, id) && !no.includes(id)).map(w).filter(x => x.q.star > 0)
      .sort((a, b) => (a.q.spent ? 1 : 0) - (b.q.spent ? 1 : 0) || (b.q.last ? 1 : 0) - (a.q.last ? 1 : 0) || b.pk - a.pk || b.pw - a.pw || run.bag.indexOf(a.id) - run.bag.indexOf(b.id))
      .map(x => Object.assign({ id: x.id, g: x.q.g, to: x.q.to, last: x.q.last, spent: x.q.spent, washed: x.q.washed, main: x.pk >= fifth }, x.q.fin ? { fin: 1 } : {}));
  }
  // 委託：拿背包裡一張跟熟客換（換來的至少跟打贏客人拿的一樣新；你那張比較新＝不變差）。洗過幾次、整新過沒有照留：每一輪都有一件委託、錢也退，歸零＝每輪免費救一張。回 {from, to}
  function condSwap(run, id) { const from = condOf(run, id).g, e = isPlain(run.cond.c[id]) ? run.cond.c[id] : condAdd(run, id, 'drop'); e.h = Math.max(e.h, condStart(run.cond.k, 'drop')); return { from, to: condOf(run, id).g }; }
  // 整新：洗到現在能到的最好（上限不降），一張一趟一次；v15＝也算剛洗好。回 {from, to}
  const condDirty = (run, id) => condOn(run) && condOf(run, id).star > 0;   // 有雜音（VG、FAIR）
  const condMinted = (run, id) => condOn(run) && !!condPeek(run, id).m;
  const condFin = (run, id) => condOn(run) && condPeek(run, id).r === 1;   // v17 救回來的：不能再洗、不能整新
  function condMint(run, id) { const from = condOf(run, id).g, e = isPlain(run.cond.c[id]) ? run.cond.c[id] : condAdd(run, id, 'drop'); e.h = Math.max(e.h, run.cond.k.caps[e.w | 0]); e.m = 1; if (condFreshN(run) > 0) e.f = 1; return { from, to: condOf(run, id).g }; }
  // 打到一半的存檔（12-27 以前開打的）：那一場帶著的那一份也換成最好的那一級（還沒出過的才有標籤）
  function fixSealHot(run) {
    const W = condHot(run), D = run.duel; if (!W || !isPlain(D.pTag)) return;
    const G = run.cond.k.grades[0]; let n = 0;
    for (const id of Object.keys(D.pTag)) {
      if (D.pTag[id] !== 'seal' || !Number.isInteger(W.h[id]) || W.h[id] >= G.at) continue;
      W.h[id] = G.at; n++;
      for (const z of ['hand', 'draw', 'disc']) if (Array.isArray(D.p[z])) D.p[z] = D.p[z].map(c => (c && c.id === id && isPlain(c.cnd) ? condDress(condBare(t17Off(c)), { g: G.k, i: 0, star: G.star | 0, last: false }) : c));
    }
    if (n) t17Sync(D);                                              // 台上那幾張的星數（標籤、配件）照沒有雜音的重算
  }
  // 讀檔整理（fixLineup 叫）：背包裡每張都要有、不在背包裡的拿掉、數字夾回範圍；名單與找回來那張查不到的拿掉；特價區第一格跟 find 對齊
  function fixCond(run, content) {
    const C = run.cond, now = condCfg(content);
    const N = now && isPlain(C) ? condK(content, isPlain(C.k) ? !!C.k.v15 : v15On(run)) : null;                                   // v15 的一趟照 num15 補、舊的一趟照 num 補；整份數字都沒了＝看 run.v15
    if (N && isPlain(C.k)) for (const x of Object.keys(N)) if (C.k[x] == null && x !== 'v15' && x !== 'fresh') C.k[x] = N[x];   // 少一欄（以後加的新數字、存檔壞掉）：拿現在的補，其他欄照開局那份。v15、fresh 永遠不補：舊的一趟讀檔後不能多出加成
    if (!isPlain(C) || !deckOn(run) || (!condNumOk(C.k) && !now)) { delete run.cond; return; }
    if (!condNumOk(C.k)) C.k = N;
    const top = C.k.grades[0].at, mx = C.k.caps.length - 1, int = (x, lo, hi, d) => (Number.isInteger(x) ? Math.max(lo, Math.min(hi, x)) : d);
    if (!isPlain(C.c)) C.c = {};
    for (const id of Object.keys(C.c)) {
      const e = C.c[id]; if (!isPlain(e) || !run.bag.includes(id)) { delete C.c[id]; continue; }
      e.w = int(e.w, 0, mx, 0); e.h = int(e.h, 1, top, condStart(C.k, 'drop')); if ('m' in e && e.m !== 1) delete e.m; if ('r' in e && e.r !== 1) delete e.r;
      if ('f' in e && (e.f !== 1 || !(condFreshN(run) > 0) || (C.k.grades[condIdx(C.k, e.h)].star | 0) > 0)) delete e.f;   // v15 剛洗好：只認 1、只有 v15 的一趟、有雜音就不是剛洗好
    }
    if (C.k.v15) C.tk = C.tk === 1 || C.tk === 2 ? C.tk : 0; else if ('tk' in C) delete C.tk;   // 1＝一張免費的、2＝全部洗好；其他＝沒有
    for (const id of run.bag) if (!isPlain(C.c[id])) condAdd(run, id, 'drop');
    for (const id of run.bag) if (sealedOf(run, id)) sealNew(run, id);
    fixSealHot(run);
    C.lost = (Array.isArray(C.lost) ? C.lost : []).filter((x, k, a) => isPlain(x) && typeof x.id === 'string' && cardOf(content, x.id) && !run.bag.includes(x.id) && a.findIndex(y => isPlain(y) && y.id === x.id) === k);
    for (const x of C.lost) { x.pos = int(x.pos, 1, 9999, 1); x.pk = int(x.pk, 0, 99, 0); x.pw = int(x.pw, 0, 99, 0); if ('plus' in x && !isPlain(x.plus)) delete x.plus; if ('free' in x && x.free !== 1) delete x.free; if ('o' in x) x.o = int(x.o, 0, 99, 0); }
    if (C.find != null && !C.lost.some(x => x.id === C.find)) C.find = null;
    const ids = a => (Array.isArray(a) ? a : []).filter((id, k, b) => typeof id === 'string' && cardOf(content, id) && b.indexOf(id) === k);
    C.find = C.find || null; C.got = int(C.got, 0, 9999, 0); C.free = ids(C.free);
    if ('fu' in C && !(isPlain(C.fu) && Number.isInteger(C.fu.r) && Number.isInteger(C.fu.n) && C.fu.n >= 0)) delete C.fu;
    C.out = ids(Array.isArray(C.out) ? C.out : (run.stats || {}).sold).filter(id => !run.bag.includes(id) && !C.lost.some(x => x.id === id));
    C.news = (Array.isArray(C.news) ? C.news : []).filter(x => isPlain(x) && ((x.t === 'broke' && Array.isArray(x.ids) && x.ids.length && x.ids.every(id => cardOf(content, id))) || (x.t === 'found' && x.id === C.find)));
    for (const x of C.news) if (x.t === 'broke') x.fill = (Array.isArray(x.fill) ? x.fill : []).filter(id => cardOf(content, id));
    if (!isPlain(C.n)) C.n = {}; for (const k of ['wash', 'broke', 'back', 'fill']) C.n[k] = int(C.n[k], 0, 99999, 0);
    const SH = run.shop; if (C.find && SH && Array.isArray(SH.bargain) && SH.bargain[0] !== C.find) SH.bargain = condShelf(run, SH.bargain);
  }
  // 領獎那一份（pending.cond：這場變差的、壞掉的、老闆補的）：查不到的拿掉；空了、或這一趟沒有片況＝整份拿掉（畫面不用再擋怪形狀）
  function fixCondPend(run, content) {
    const P = run.pending, q = P.cond, ids = a => (Array.isArray(a) ? a : []).filter(id => typeof id === 'string' && cardOf(content, id));
    if (!condOn(run) || !isPlain(q)) { delete P.cond; return; }
    const ok = g => run.cond.k.grades.some(x => x.k === g);
    const x = { down: (Array.isArray(q.down) ? q.down : []).filter(y => isPlain(y) && typeof y.id === 'string' && cardOf(content, y.id) && ok(y.g) && ok(y.from)), broke: ids(q.broke), fill: ids(q.fill) };
    if (x.down.length || x.broke.length) P.cond = x; else delete P.cond;
  }
  // 模擬玩家（sim；遊戲本身不叫）：能逛店的時候先看找回來那張值不值得買（不輸現在第五強的），再把主力裡有雜音的拿去洗。v15 的一趟，打贏了、還沒拿他的東西時（小結算那一列）只洗、不買
  function condPolicy(run, content, o) {
    if (!condOn(run) || !condCanWash(run)) return 0;
    const X = Object.assign({ top: 6, buy: true, wash: true, only: 0 }, o), pkOf = id => { const pl = plusOf(run, id), c = cardOf(content, id); return peak(pl && c ? pressCopy(c, pl, pressCap(content)) : c); };
    let n = 0; const f = condFind(run);
    if (X.buy && f && !run.bag.includes(f) && canShop(run)) {
      const L = run.cond.lost.find(x => x.id === f), fifth = run.bag.map(pkOf).sort((a, b) => b - a)[4] || 0;
      if (L && L.pk >= fifth && run.money >= (priceOf(content, f) || 0)) choose(run, content, { type: 'buyBargain', ids: [f] });
    }
    if (!X.wash) return n;
    if (condAll(run)) { const L = condWashList(run, content).filter(x => !x.spent).map(x => x.id); return L.length && choose(run, content, { type: 'wash', ids: L }).ok ? n + L.length : n; }   // 老闆欠的那一次：有要洗的就全部洗好
    const mains = mkMains(run, content), rank = run.bag.slice().sort((a, b) => (mains.includes(b) ? 1 : 0) - (mains.includes(a) ? 1 : 0) || pkOf(b) - pkOf(a)).slice(0, X.top);
    for (const id of rank) { const q = condOf(run, id); if (!q.to || (X.only === 'last' && !q.last)) continue; const r = choose(run, content, { type: 'wash', ids: [id] }); if (!r.ok) break; n++; }
    return n;
  }
  // choose 之後（luBagSync）：包包多的進 lineupFresh；少的（賣、寄賣）從 lineup／bench／lineupFresh／rested／wear 拿掉，上場空一格＝lineupDue；替補多於格數就截掉
  //   srcOf（片況才用）＝id → 這張是怎麼來的（condFrom）；沒給＝老闆送的
  function luBagSync(run, content, before, srcOf) {
    const bag = run.bag || [], gone = before.filter(id => !bag.includes(id)), added = bag.filter(id => !before.includes(id));
    if (lineupOn(run)) for (const id of added) if (!run.lineupFresh.includes(id)) run.lineupFresh.push(id);
    if (deckOn(run)) { if (!Array.isArray(run.fresh)) run.fresh = []; for (const id of added) if (!run.fresh.includes(id)) run.fresh.push(id); }
    if (gone.length) {
      wallGone(run, gone);
      const drop = a => a.filter(id => !gone.includes(id));
      if (Array.isArray(run.fresh)) run.fresh = drop(run.fresh);
      if (Array.isArray(run.fresh0)) run.fresh0 = drop(run.fresh0);
      if (lineupOn(run)) {
        if (Array.isArray(run.lineup) && run.lineup.some(id => gone.includes(id))) { run.lineup = drop(run.lineup); if (luRound(run)) run.lineupDue = true; }
        if (Array.isArray(run.bench)) run.bench = drop(run.bench);
        run.lineupFresh = drop(run.lineupFresh);
      }
      if (Array.isArray(run.rested)) run.rested = drop(run.rested);
      if (wearOn(run)) for (const id of gone) delete run.wear[id];
      if (condOn(run)) condLeave(run, gone);
    }
    if (condOn(run)) for (const id of added) if (!isPlain(run.cond.c[id])) condEnter(run, content, id, srcOf ? srcOf(id) : 'own');
    if (lineupOn(run) && Array.isArray(run.bench)) { const bn = benchN(run, content); if (run.bench.length > bn) run.bench = run.bench.slice(0, bn); }
  }
  // 驗上場（choose stall lineup／lineup 共用）：ids＝min(n, 包包) 張、不重複、都在包包；keep＝一輪中途補空格（原本上場那幾張要留著）；
  //   bench 沒給＝[]（keep 時照舊留著）；≤ benchN 張、不重複、在包包、不在上場
  function luSet(run, content, ids, bench, keep) {
    const bag = run.bag || [], n = luN(content);
    if (!Array.isArray(ids) || ids.length !== Math.min(n, bag.length) || new Set(ids).size !== ids.length || !ids.every(id => typeof id === 'string' && bag.includes(id))) return 'badLineup';
    if (keep && Array.isArray(run.lineup) && !run.lineup.filter(id => bag.includes(id)).every(id => ids.includes(id))) return 'keepLineup';
    const B = bench == null ? (keep ? (run.bench || []).filter(id => bag.includes(id) && !ids.includes(id)) : []) : bench;
    if (!Array.isArray(B) || B.length > benchN(run, content) || new Set(B).size !== B.length || !B.every(id => typeof id === 'string' && bag.includes(id) && !ids.includes(id))) return 'badBench';
    run.lineup = ids.slice(); run.bench = B.slice(); run.lineupDue = false;
    return null;
  }
  // 一輪中途能不能「換上場」（新拿到的）：上場制那幾輪、挑過了、不在打、兩位客人之間（沒 pending，或剛打完在領獎／升級）
  function luSwapOk(run) {
    const p = run.pending;
    return lineupOn(run) && luRound(run) && Array.isArray(run.lineup) && !run.over && !run.duel && (!p || p.type === 'reward' || p.type === 'level');
  }
  // 上場的四種選擇（choose 轉進來；上場制關著不會到這裡＝'badChoice'）
  function luChoose(run, content, ch) {
    const fail = error => ({ ok: false, error, effects: [] }), effects = [], bag = run.bag || [], n = luN(content);
    switch (ch.type) {
      // 換輪（攤位收攤之後、沒有攤位、中繼點選秀完）、上場那張離開包包之後（lineupDue）：{type:'lineup', ids, bench?}；一輪中途（lineup 還有人）只能補空格
      case 'lineup': {
        if (!run.lineupDue || run.pending || run.duel || run.over || !luRound(run)) return fail('noLineup');
        const e = luSet(run, content, ch.ids, ch.bench, Array.isArray(run.lineup)); if (e) return fail(e);
        effects.push({ lineup: run.lineup.slice(), bench: run.bench.slice() });
        return { ok: true, effects };
      }
      // 一輪中途拿到新唱片換上場：{type:'lineupSwap', inId（lineupFresh 裡、不在上場）, outId（上場那張；null＝補空格）}；被換下的回包包（inId 原本是替補＝換下的那張坐進替補格）
      case 'lineupSwap': {
        if (!luSwapOk(run)) return fail('notNow');
        const L = run.lineup, i = ch.inId, o = ch.outId == null ? null : ch.outId;
        if (!run.lineupFresh.includes(i) || !bag.includes(i) || L.includes(i)) return fail('notFresh');
        if (o == null) { if (L.length >= Math.min(n, bag.length)) return fail('badOut'); L.push(i); }
        else { const k = L.indexOf(o); if (k < 0) return fail('badOut'); L[k] = i; }
        const b = (run.bench || []).indexOf(i); if (b >= 0) { if (o != null) run.bench[b] = o; else run.bench.splice(b, 1); }
        if (Array.isArray(run.rested)) run.rested = run.rested.filter(x => x !== i);
        if (L.length >= Math.min(n, bag.length)) run.lineupDue = false;
        effects.push({ lineupIn: i, lineupOut: o });
        return { ok: true, effects };
      }
      // 替補換上場（每位開打前；{type:'benchSwap', inId（替補）, outId（上場）}）：對調，不換就照上一位。只有 benchMode 'swap'（備案 'worn'＝開打時自動頂上，不給手動換）
      case 'benchSwap': {
        if (luCfg(content).benchMode !== 'swap' || !canShop(run) || !luRound(run) || !Array.isArray(run.lineup)) return fail('notNow');
        const b = (run.bench || []).indexOf(ch.inId), k = run.lineup.indexOf(ch.outId);
        if (b < 0 || !bag.includes(ch.inId)) return fail('notBench');
        if (k < 0) return fail('badOut');
        run.lineup[k] = ch.inId; run.bench[b] = ch.outId;
        effects.push({ benchIn: ch.inId, benchOut: ch.outId });
        return { ok: true, effects };
      }
    }
    return fail('badChoice');
  }
  // 替補的備案（SPEC-I §5.2-3；benchMode 'worn'，施工 L2 量到手動替補 ≤0 才換）：主線開打前（這一位第一場），上場裡聽膩最多的那張
  //   比替補裡聽膩最少的那張多層 → 對調（替補頂上、聽膩的坐進替補格）；有幾格替補最多換幾次。回換了幾張（effects 不出：畫面看 run.lineup／bench 變了；run.stats.benchAuto 累計）
  //   修正棒 11-22：'worn2'（量測用的選項，出貨不用）＝上場那張聽膩到第 2 層才頂上（W3「有替補的人耐聽有沒有感」對照）
  function luAutoBench(run, content) {
    const mode = luCfg(content).benchMode, need = mode === 'worn2' ? 2 : 1;
    if ((mode !== 'worn' && mode !== 'worn2') || !wearOn(run) || !Array.isArray(run.lineup) || !Array.isArray(run.bench) || !run.bench.length) return 0;
    let k = 0;
    for (let g = 0; g < run.bench.length; g++) {
      const L = run.lineup, B = run.bench, lay = id => wearLayers(run, content, id);
      const w = L.slice().sort((a, b) => lay(b) - lay(a) || L.indexOf(a) - L.indexOf(b))[0], b = B.slice().sort((x, y) => lay(x) - lay(y) || B.indexOf(x) - B.indexOf(y))[0];
      if (w == null || b == null || !(lay(w) >= need && lay(w) > lay(b)) || !run.bag.includes(b)) break;
      L[L.indexOf(w)] = b; B[B.indexOf(b)] = w; k++;
      const S = run.stats || (run.stats = {}); S.benchAuto = (S.benchAuto | 0) + 1;
    }
    return k;
  }
  // lineupPrep(run, content) -> [choose…]（sim、自動遊玩；主線客人開打前呼叫，照順序做）：lineupDue＝照 lineupPolicy 挑；
  //   一輪中途新拿到的照「幫我挑」的分數比上場最弱那張高就換上場（一次一張、重算）；替補照這一位的主屬性比上場最弱那張高就對調。上場制關＝[]
  function lineupPrep(run, content) {
    if (!lineupOn(run) || !luRound(run) || run.over || run.duel || run.pending) return [];
    const n = luN(content), bag = run.bag || [];
    const fresh0 = Array.isArray(run.lineup) ? run.lineupFresh.some(id => bag.includes(id) && !run.lineup.includes(id)) : false;
    if (!run.lineupDue && !fresh0 && !((run.bench || []).length && canShop(run) && luCfg(content).benchMode === 'swap')) return [];
    // 只動上場／替補那幾個陣列：淺拷貝就夠（luChoose 只改 lineup、bench、rested、lineupDue），不用整個 run 深拷貝
    const r = Object.assign({}, run, { lineup: Array.isArray(run.lineup) ? run.lineup.slice() : run.lineup, bench: (run.bench || []).slice(), lineupFresh: run.lineupFresh.slice(),
      rested: Array.isArray(run.rested) ? run.rested.slice() : run.rested }), out = [];
    const go = ch => { const x = luChoose(r, content, ch); if (x && x.ok) out.push(ch); return !!(x && x.ok); };
    if (r.lineupDue) { const P0 = lineupPolicy(r, content); go({ type: 'lineup', ids: P0.ids, bench: P0.bench }); }
    if (!Array.isArray(r.lineup)) return out;
    if (luV7On(r)) {                                               // v7：新拿到的換上去整組分數有漲才換（一次一張、挑漲最多的那一組對調；空格先補）
      for (let g = 0; g < 8; g++) {
        const ctx = luV7Ctx(r, content), cs = id => luV7Card(r, content, id), S = L => luV7Score(L.map(cs).filter(Boolean), ctx);
        const cands = r.lineupFresh.filter(id => bag.includes(id) && !r.lineup.includes(id) && cardOf(content, id));
        if (!cands.length) break;
        if (r.lineup.length < Math.min(n, bag.length)) { const b = cands.slice().sort((a, z) => S(r.lineup.concat([z])) - S(r.lineup.concat([a])) || (a < z ? -1 : a > z ? 1 : 0))[0]; if (!go({ type: 'lineupSwap', inId: b, outId: null })) break; continue; }
        const cur = S(r.lineup); let best = null, bv = cur + 1e-9;
        for (const c of cands) for (let i = 0; i < r.lineup.length; i++) { const L = r.lineup.slice(); L[i] = c; const v = S(L); if (v > bv) { bv = v; best = { inId: c, outId: r.lineup[i] }; } }
        if (!best || !go({ type: 'lineupSwap', inId: best.inId, outId: best.outId })) break;
      }
    } else
    for (let g = 0; g < 8; g++) {
      const mains = luMainsX(r, content), sc = id => luScoreOf(r, content, id, mains);
      const cand = r.lineupFresh.filter(id => bag.includes(id) && !r.lineup.includes(id)).sort((a, b) => sc(b) - sc(a) || (a < b ? -1 : a > b ? 1 : 0))[0];
      if (cand == null) break;
      if (r.lineup.length < Math.min(n, bag.length)) { if (!go({ type: 'lineupSwap', inId: cand, outId: null })) break; continue; }
      const worst = r.lineup.slice().sort((a, b) => sc(a) - sc(b) || r.lineup.indexOf(a) - r.lineup.indexOf(b))[0];
      if (!(sc(cand) > sc(worst) + 1e-9) || !go({ type: 'lineupSwap', inId: cand, outId: worst })) break;
    }
    if (r.bench.length && canShop(r) && luCfg(content).benchMode === 'swap') {
      const m = [mainAt(r, content, r.pos)], sc1 = id => luScoreOf(r, content, id, m);
      const b = r.bench.slice().sort((x, y) => sc1(y) - sc1(x) || r.bench.indexOf(x) - r.bench.indexOf(y))[0];
      const w = r.lineup.slice().sort((x, y) => sc1(x) - sc1(y) || r.lineup.indexOf(x) - r.lineup.indexOf(y))[0];
      if (b != null && w != null && sc1(b) > sc1(w) + 1e-9) go({ type: 'benchSwap', inId: b, outId: w });
    }
    return out;
  }
  // 讀檔整理（畫面 fixRun 叫；SPEC-I §10）：o.on／o.wear＝上場制／耐聽開著沒（沒給＝content 的 on；?lineup=1 的畫面開機已經把 content 兩個都設 true）。
  //   開著：缺的補（lineup null、bench／lineupFresh／rested []、lineupDue false、wear {}、lineupFrom）、型別錯的換掉、不在包包的拿掉、wear 形狀不對的丟、上場空一格＝lineupDue；
  //   關著（退回、舊 run 帶這些鍵）：這些鍵整個拿掉＝跟上場制之前的 run 一樣（整個包包上場、pending.lineup 拿掉＝攤位照舊收攤）。回 true＝有改
  function fixLineup(run, content, o) {
    if (!run || typeof run !== 'object' || !Array.isArray(run.bag)) return false;
    const before = JSON.stringify(run); snap17(run);               // v17 快照先看過（後面每一段都可能讀它）
    if ('cond' in run) fixCond(run, content);                       // 片況先整理（整理不了＝拿掉，那一趟照聽膩）
    if (isPlain(run.pending) && 'cond' in run.pending) fixCondPend(run, content);
    const won = !condOn(run) && (o && o.wear != null ? !!o.wear : !!wearCfg(content).on);   // 有片況的一趟沒有聽膩
    const has = id => typeof id === 'string' && run.bag.includes(id);
    const ids = a => Array.isArray(a) ? a.filter((id, k, x) => has(id) && x.indexOf(id) === k) : [];
    // v9 整包輪流（與後來的換花樣、不限手數）：這幾條上線之前開、帶著整套 v9 對決線的一趟（快照裡沒有那個鍵、其他開著的規則都在）＝讀檔時換成新規則（deckMove）。
    //   網址只開幾條的一趟（?v9=duel.raise）、沒有 v9 的一趟＝不換。正在打的那一場（run.duel）照開打時的規則打完
    if (deckMove(run, content)) run.fresh = ids(run.lineupFresh);
    if ('v15' in run || 'want15' in run || 'crate15' in run || (isPlain(run.pending) && 'want15' in run.pending) || (isPlain(run.cond) && 'tk' in run.cond)) fixWant(run, content);   // v15 打贏他你要哪一樣（要在 deckMove、fixCond 之後）
    fix16(run, content, o ? o.v16 : null);                         // v16 挑戰、店裡的小事、牆上的名盤（要在 fixWant 之後）；o.v16 有給＝舊的一趟換成現在的
    fix17(run, content, o ? o.v17 : null, o ? o.cat : 0); fix18(run, content, o ? o.v18 : null); fix21(run);          // v17 補給、留下來的人、櫃子、貓（要在 fix16 之後）；o.v17 有給＝舊的一趟換成現在的、o.cat＝存檔記著的貓
    const DK = deckOn(run), on = !DK && (o && o.on != null ? !!o.on : !!luCfg(content).on);   // 整包輪流的一趟沒有上場制＝那幾個鍵拿掉
    if ((on || won) && !(Number.isInteger(run.lineupFrom) && run.lineupFrom > 0)) run.lineupFrom = luCfg(content).from | 0;
    // 修正棒 11-22：攤位 pending 不再帶 lineup 鍵。施工期間的存檔停在「上場那一步」（有 lineup 鍵、q 走完、選過組、沒站在開）＝當成收攤
    //   （開著：lineupDue 照舊 → 來客畫面開上場面板；關著＝退回現況。原本關著只拿掉鍵、pending 留著 → 攤位 next() 直接收攤 → 回來客畫面 → 又是攤位，無限遞迴）
    const P = run.pending;
    if (P && typeof P === 'object' && P.type === 'stall' && 'lineup' in P) {
      const step = P.pick != null && Array.isArray(P.q) && Number.isInteger(P.k) && P.k >= P.q.length && !P.cur;
      if (step) { run.pending = null; if (on && luRound(run) && !Array.isArray(run.lineup)) run.lineupDue = true; } else delete P.lineup;
    }
    if (P && typeof P === 'object' && (P.type === 'reward' || P.type === 'level') && 'luLate' in P) { if (on || DK) P.luLate = ids(P.luLate); else delete P.luLate; }   // 寶箱那張（choose 包裝層）
    if (Array.isArray(run.wornLate) || 'wornLate' in run) {           // 說情重打那位：第一場聽膩的（finishFight）
      const wl = won && Array.isArray(run.wornLate) ? run.wornLate.filter(x => x && has(x.id) && Number.isInteger(x.n) && x.n > 0) : [];
      if (wl.length) run.wornLate = wl; else delete run.wornLate;
    }
    if (on) {
      run.lineupFresh = ids(run.lineupFresh);
      run.lineup = Array.isArray(run.lineup) ? ids(run.lineup).slice(0, luN(content)) : null;
      if (run.lineupBonus != null && !(Number.isInteger(run.lineupBonus) && run.lineupBonus > 0)) delete run.lineupBonus;
      run.bench = ids(run.bench).filter(id => !(run.lineup || []).includes(id)).slice(0, benchN(run, content));
      run.lineupDue = run.lineupDue === true;
      if (Array.isArray(run.lineup) && luRound(run) && run.lineup.length < Math.min(luN(content), run.bag.length)) run.lineupDue = true;
    } else {
      for (const k of ['lineup', 'bench', 'lineupFresh', 'lineupDue', 'lineupBonus']) delete run[k];
    }
    if (DK) { run.fresh = ids(run.fresh); if ('fresh0' in run) run.fresh0 = ids(run.fresh0); } else { delete run.fresh; delete run.fresh0; }
    if ('tableSwap' in run && !(DK && Number.isInteger(run.tableSwap) && run.tableSwap > 0)) delete run.tableSwap;
    if (won) {
      if (!wearOn(run)) run.wear = {};
      for (const id of Object.keys(run.wear)) { const w = run.wear[id]; if (!has(id) || !w || typeof w !== 'object' || !Number.isInteger(w.g) || !Number.isInteger(w.n) || w.g < 0 || w.n < 0) delete run.wear[id]; }
      if (run.wearPos != null && !Number.isInteger(run.wearPos)) delete run.wearPos;
      if ('wearFrom' in run && !(Number.isInteger(run.wearFrom) && run.wearFrom > 0)) delete run.wearFrom;
    } else { delete run.wear; delete run.wearPos; delete run.wearFrom; }
    if (on || won) run.rested = ids(run.rested); else { delete run.rested; delete run.lineupFrom; }
    return JSON.stringify(run) !== before;
  }
  // ============================================================================================================================
  // 活店第二階段：切磋（＝店主說的遭遇戰；scratchpad v5/liveshop SPEC-H §7、§8、§13；給畫面棒 4b 與 sim 的契約 p2/CONTRACT.md）
  //   店主原話：「遭遇戰：跟主線分開的獎勵性對決，客人主動來嗆，可以選擇不打；打贏拿錢或唱片，輸了不扣主線進度」。
  //   欄位一律叫 spar（規格寫 run.enc／run.stats.enc；第 I 波翻面已經佔用 run.stats.enc、run.encCarry、duel.p.enc）：
  //     run.spar＝最近一筆 { round, pos, who, state:'offer'|'fighting'|'won'|'lost'|'declined'|'lapsed'|'void', mode?:'shelf'|'bag', loot?:{cards:[3], src:[3]}, taken?:id, skipped?:true }
  //       （下一次邀請整筆換掉；mode＝打贏那一刻的獎勵模式，收／不收照它）
  //     run.stats.spar＝這一趟的帳 { offered, accepted, won, lost, took, cash }（不進 runSummary）；不收的錢記 run.stats.c.income.spar（wcEarn）
  //   狀態機：（沒有／別位的）—encOpen→ offer —encAccept→ fighting —encFinish→ won|lost；offer —encDecline→ declined（{lapse:true}→ lapsed）；
  //           fighting —encVoid→ void（重新整理在打＝作廢，不能靠重整重打到贏）；won —encTake／encSkip→ won（taken／skipped，只能一次）
  //   亂數全部 hash01／fnv1a32（不吃 run.rng：主線之後的開打種子、配件獎勵一個都不變）。主線欄位一個都不動：encStart 用 run 的深拷貝開局、
  //     encFinish 只寫 run.spar 與 run.stats.spar；encSkip 只加錢；包包模式的 encTake 走主線拿牌記帳（不進 drops）。
  //   切磋那場沒有翻面（fightSetup encore:false；不讀、不吃、不寫 run.encCarry）、不給經驗（不碰 level／xp）、不給聲望回復、連勝、樂歷。
  // ============================================================================================================================
  const SPAR_STATES = ['offer', 'fighting', 'won', 'lost', 'declined', 'lapsed', 'void'];
  const SPAR_KEYS = ['offered', 'accepted', 'won', 'lost', 'took', 'cash'];
  const SPAR_MODES = ['shelf', 'bag'];
  const SPAR_POLICIES = ['always', 'never', 'smart', 'cash'];
  const SPAR = { on: false, reward: 'shelf', from: 6, p: 0.5, perRound: 1, slots: [0, 1, 2], lapse: 30000, short: 0.6, noDareRound: true, noStall: true, ace: false, posAdd: 0, tierAdd: 0, tierFrom: 1, deckAt: 'eff' };
  // content.encounter（沒給的欄位用 SPAR）；slots 只收一般客人位（菁英、藏家位不出：藏家那輪的寶箱不會跟切磋戰利品列連出）
  //   posAdd（下半，主線 11-21 裁定）＝切磋強度的位移：等效位數 posEff＝max(1, run.pos＋熟客自己的 off（−2～+2，個性差）＋位移)；
  //     整數＝全程同一個位移（|x| ≤ 99）；或照位數走的折線 [[第幾位, 位移], …]（第幾位遞增、位移 |x| ≤ 99、最多 12 個點；兩點之間線性內插後四捨五入、頭尾之外照頭尾）——
  //     審查修正（p2b）：全程 +31 讓第 6 位的熟客＝第 37 位客人（前期比主線難很多、後段又比主線好打），改成跟著位數走。不合法＝0
  function sparAddOk(x) {
    if (Number.isInteger(x)) return Math.abs(x) <= 99;
    if (!Array.isArray(x) || !x.length || x.length > 12) return false;
    return x.every((k, i) => Array.isArray(k) && k.length === 2 && Number.isInteger(k[0]) && k[0] >= 1 && Number.isInteger(k[1]) && Math.abs(k[1]) <= 99 && (i === 0 || k[0] > x[i - 1][0]));
  }
  // 第 pos 位的位移（sparCfg 驗過的 posAdd）
  function sparAddAt(posAdd, pos) {
    if (Number.isInteger(posAdd)) return posAdd;
    if (!Array.isArray(posAdd) || !posAdd.length) return 0;
    const p = pos | 0;
    if (p <= posAdd[0][0]) return posAdd[0][1];
    for (let i = 1; i < posAdd.length; i++) {
      const [p1, a1] = posAdd[i], [p0, a0] = posAdd[i - 1];
      if (p <= p1) return Math.round(a0 + (a1 - a0) * (p - p0) / (p1 - p0));
    }
    return posAdd[posAdd.length - 1][1];
  }
  function sparCfg(content) {
    const s = (content && content.encounter) || {}, X = Object.assign({}, SPAR, s);
    X.on = X.on === true;
    X.reward = SPAR_MODES.includes(X.reward) ? X.reward : 'shelf';
    X.from = Number.isInteger(X.from) && X.from >= 1 ? X.from : SPAR.from;
    X.p = typeof X.p === 'number' && X.p >= 0 ? Math.min(1, X.p) : SPAR.p;
    X.short = typeof X.short === 'number' && X.short > 0 ? Math.min(1, X.short) : SPAR.short;
    X.posAdd = sparAddOk(X.posAdd) ? (Array.isArray(X.posAdd) ? X.posAdd.map(k => k.slice()) : X.posAdd) : SPAR.posAdd;
    X.tierAdd = sparAddOk(X.tierAdd) ? (Array.isArray(X.tierAdd) ? X.tierAdd.map(k => k.slice()) : X.tierAdd) : SPAR.tierAdd;
    X.tierFrom = Number.isInteger(X.tierFrom) && X.tierFrom >= 1 ? X.tierFrom : SPAR.tierFrom;
    X.deckAt = ['base', 'pos'].includes(X.deckAt) ? X.deckAt : 'eff';   // 他的牌組照哪個位數補星：eff＝等效位數（含位移與 off）、base＝pos＋off、pos＝第幾位（＝同一位的主線一般客人）
    X.slots = (Array.isArray(X.slots) ? X.slots : SPAR.slots).filter((k, i, a) => Number.isInteger(k) && POS_CLASSES[k] === 'normal' && a.indexOf(k) === i);
    return X;
  }
  // 這次用哪種獎勵模式：o.reward（畫面 ?enc=bag、sim --enc-reward）＞ content.encounter.reward ＞ 'shelf'
  function sparMode(content, o) { return o && SPAR_MODES.includes(o.reward) ? o.reward : sparCfg(content).reward; }
  // 唱片櫃擁有：o.owned（函式／陣列／{id:{own}}；sim 給這一趟收過的）＞ 畫面 setCtx 的 owned（WC_CTX）＞ 沒有（全不算擁有）
  function sparOwned(o) {
    if (o && o.owned != null) { const f = ownedFn(o.owned); return id => { try { return !!f(id); } catch (_) { return false; } }; }
    return ctxOwned();
  }
  function sparStats(run) {
    const S = run.stats || (run.stats = {});
    if (!S.spar || typeof S.spar !== 'object' || Array.isArray(S.spar)) S.spar = {};
    for (const k of SPAR_KEYS) if (!(Number.isInteger(S.spar[k]) && S.spar[k] >= 0)) S.spar[k] = 0;
    return S.spar;
  }
  const ceil6 = x => Math.ceil(Math.round(x * 1e6) / 1e6);    // 0.6×12＝7.199999… 照 7.2 進位成 8（浮點誤差不多進一）
  // 誰來嗆：熟客照 encW 權重（hash01(seedKey#runNo#encWho#pos)）；沒有牌組的熟客不出
  function sparWho(content, key, pos) {
    const R = (content && content.regulars) || {};
    const ids = Object.keys(R).filter(id => R[id] && +R[id].encW > 0 && R[id].enc && Array.isArray(R[id].enc.deck) && R[id].enc.deck.length);
    const tot = ids.reduce((s, id) => s + +R[id].encW, 0);
    if (!(tot > 0)) return null;
    let u = hash01(key + 'encWho#' + pos) * tot;
    for (const id of ids) { u -= +R[id].encW; if (u < 0) return id; }
    return ids[ids.length - 1];
  }
  // encOffer(run, content) -> {round, pos, who} | null（純函式；畫面與 sim 共用；不看 run.spar——同一位已經開過由 choose encOpen 擋）
  //   出：開關開、主線下一步是對決（nextStep 'fight'：攤位、領獎、升級、說情、序章、打到一半、run.over 都不出）、run.pos ≥ from、
  //       這一輪 hash01(seedKey#runNo#enc#round) < p、這一位＝slots[⌊hash01(seedKey#runNo#encSlot#round)×slots 數⌋]、不是接了踢館帖的那一輪
  function encOffer(run, content) {
    const X = sparCfg(content);
    if (!X.on || !run || typeof run !== 'object' || !X.slots.length) return null;
    if (nextStep(run) !== 'fight') return null;
    const pos = run.pos | 0;
    if (pos < X.from) return null;
    const round = roundOf(pos), idx = (pos - 1) % PER_ROUND, key = run.seedKey + '#' + run.runNo + '#';
    if (X.noDareRound !== false && run.dare && run.dare.round === round) return null;
    if (!(hash01(key + 'enc#' + round) < X.p)) return null;
    if (X.slots[Math.floor(hash01(key + 'encSlot#' + round) * X.slots.length) % X.slots.length] !== idx) return null;
    const who = sparWho(content, key, pos);
    return who ? { round, pos, who } : null;
  }
  // 他的切磋句（content.chat 的 encDare／encYes／encLose／encWin；棒 3d）→ 對決用的四鍵：line＝口頭禪、intro＝接受時那句、lose＝他輸了（陣列）、win＝他贏了（陣列）。
  //   下半（照棒 3d 交件）：四鍵指定 id 尾巴（SPAR_LINE_IDS；<who>-encDare-03 這種）——嗆那句（encDare-01、02）留給來客畫面的邀請泡泡、
  //     「唱片你挑」那句（encLose-01）與安慰那句（encWin-02）留給打完回來客畫面時說，對決裡（duel.js pickLine）說另外那句，不重複。
  //   指定的那句沒有（台詞改了 id）＝退回舊對應：line／intro 那一類第一句、lose／win 那一類全部。
  //   一句多泡（text 是陣列）＝接起來當一個泡泡。那一類都沒有＝不給那個鍵（duel.js pickLine 回 null＝不說）
  //   審查修正 p2b：不給 line（duel.js 開場讀 lines.line || lines.intro，給了 line，答應那句 encYes 永遠不出）——盤面開場＝他答應那句 encYes；嗆那三句（encDare-01～03）都留給邀請泡泡
  const SPAR_LINE_IDS = { intro: ['encYes', '01'], lose: ['encLose', '02'], win: ['encWin', '01'] };
  function sparLines(content, who) {
    const L = Array.isArray(content && content.chat) ? content.chat : [];
    const txt = x => Array.isArray(x.text) ? x.text.filter(t => typeof t === 'string').join('') : typeof x.text === 'string' ? x.text : '';
    const of = cat => L.filter(x => x && x.who === who && x.cat === cat);
    const out = {};
    for (const k of Object.keys(SPAR_LINE_IDS)) {
      const [cat, tail] = SPAR_LINE_IDS[k], all = of(cat), pin = all.filter(x => x.id === who + '-' + cat + '-' + tail).map(txt).filter(Boolean);
      const got = pin.length ? pin : all.map(txt).filter(Boolean);
      if (!got.length) continue;
      out[k] = k === 'lose' || k === 'win' ? got : got[0];
    }
    return out;
  }
  // encView(content, who) -> content 的淺拷貝：enemies[who]（名字、avatar＝他的 look、聲音、牌組、品味、頻率）與 lines[who]（四鍵）多這位熟客；
  //   C.enemies／C.lines 一個字都不改（duel.js 一行不改：SCREENS.duel／duelTitle 讀 p.view 就找得到他）。不是熟客＝null
  function encView(content, who) {
    const R = content && content.regulars && content.regulars[who];
    if (!R || !R.enc || !Array.isArray(R.enc.deck)) return null;
    const X = R.enc, lines = sparLines(content, who);
    const en = { id: who, name: R.name, spr: null, avatar: R.look || null, honesty: X.honesty || 'sometimes', hp: trialCfg(content).guestHp.normal,
      taste: X.taste || 'coh', tune: X.tune || null, deck: X.deck.slice(), voice: R.voice ? Object.assign({}, R.voice) : null, regular: true };
    if (lines.line) en.line = lines.line;
    return Object.assign({}, content, { enemies: Object.assign({}, content.enemies, { [who]: en }), lines: Object.assign({}, content.lines, { [who]: lines }) });
  }
  // 試煉階級的位移（合併審查 F2）：content.encounter.tierAdd 在第 tier 階的值——寫法同 posAdd（整數＝第 1 階起都一樣；折線 [[第幾階, 位移], …] 兩點之間線性內插），
  //   只在第 tierFrom 位起加（pos 沒給＝不看位數）；第 0 階一律 0（跟沒有這兩個鍵逐字相同）。為什麼：試煉的「小氣／更小氣」與菁英、藏家加聲望只壓主線
  //   （打贏少回、打過藏家的累積傷），切磋開打一律 ceil(short×maxHp) 吃不到 → 階數越高、越後面，切磋相對同段主線越好打
  //   （n4000 會讀的：第 8 階 16–45 位 +4.5／+5.5／+4.6、第 13 階 11–15 位 +7.3；LS5 分段上限 +4）；第 6–10 位每一階都沒漂（第 13 階一般玩家已經 −4.7）＝從第 11 位起補
  function sparTierAt(X, tier, pos) { return (tier | 0) > 0 && (pos == null || (pos | 0) >= X.tierFrom) ? sparAddAt(X.tierAdd, tier | 0) : 0; }
  // 等效位數：max(1, run.pos＋off[who]＋位移＋階級位移)（off＝棋力個性差：小魚 −2 … 周姐 +2；位移＝content.encounter.posAdd 在這一位的值（sparAddAt），強度用；
  //   階級位移＝content.encounter.tierAdd 在 run.tier 的值、第 tierFrom 位起（sparTierAt；第 0 階 0））。
  //   base true＝兩種位移都不加（＝規格 §7.4 的 posEff；encLoot 補牌池用：獎勵不跟著強度旋鈕變）
  function sparPos(run, content, who, base) {
    const R = content.regulars && content.regulars[who], off = R && R.enc && Number.isInteger(R.enc.off) ? R.enc.off : 0;
    if (base) return Math.max(1, (run.pos | 0) + off);
    const X = sparCfg(content);
    return Math.max(1, (run.pos | 0) + off + sparAddAt(X.posAdd, run.pos) + sparTierAt(X, run.tier, run.pos));
  }
  // sparDeck(content, who, posEff, {main, tier}) -> [cards]：熟客的牌組（主線 11-21 裁定「牌組身分跟強度分開」）——一律他自己 C.regulars[who].enc.deck 那 7 張、
  //   照原順序、不換牌（trialDeck 的總星下限會把他的牌換光＝戰利品不再是他的唱片）；星數照等效位數的 trialDeck 規則「只補星」：
  //   ① 加星：b＝⌊(posEff−buffFrom)/buffEvery⌋ 加在 m 軸（有主屬性且那張主屬性那軸是峰值＝主屬性，否則 topAttr；同 trialDeck），封頂 buffCap
  //   ② 補到下限：總星還不到 fl＝floorAt(posEff)（trialDeck 會把這張換掉的那種）→ m 軸先補（封頂 buffCap），還不夠就從最低那軸一星一星往上補（並列照 c→o→h），每軸封頂 buffCap
  //   每張都是他自己的一份（對決狀態不共用物件）；plus＝m 軸總共加的 {attr, n}（同 trialDeck）、fill＝其他軸補的 {o:2, h:1}（有才給）。頂點卡／王牌不加（他的牌本來就沒有）
  function sparDeck(content, who, posEff, o) {
    o = o || {};
    const R = content.regulars && content.regulars[who]; if (!R || !R.enc || !Array.isArray(R.enc.deck)) throw new Error('engine: unknown regular ' + who);
    const K = trialCfg(content, o.tier).curve.deck, d = Math.max(1, posEff | 0), cap = K.buffCap;
    const fl = floorAt(content, d, o.tier), b = Math.floor(Math.max(0, d - K.buffFrom) / K.buffEvery);
    const M = ATTRS.includes(o.main) && +K.mainShare > 0 ? o.main : null;
    return R.enc.deck.map(id => {
      const g = cardFrom(content, id), c = Object.assign({}, g);
      if (c.tier) return c;
      const m = M && star(g, M) === peak(g) ? M : topAttr(g), s0 = star(g, m), fill = {};
      c[m] = Math.min(cap, Math.max(s0, s0 + b));
      if (power(c) < fl && c[m] < cap) c[m] = Math.min(cap, c[m] + (fl - power(c)));
      for (let k = 0; power(c) < fl && k < 3 * cap; k++) {
        const low = ATTRS.filter(a => a !== m && star(c, a) < cap).sort((a, z) => star(c, a) - star(c, z))[0];   // sort 穩定：並列照 c→o→h
        if (!low) break;
        c[low] = star(c, low) + 1; fill[low] = (fill[low] | 0) + 1;
      }
      if (c[m] !== s0) c.plus = { attr: m, n: c[m] - s0 };
      if (Object.keys(fill).length) c.fill = fill;
      return c;
    });
  }
  // encDef(run, content, who) -> eDef：同一條 V3 曲線的一般客人（enemyDef at posEff、cls normal；品味、底氣、說真話、讀你、半指、不露、被唬多扣、放水全照主線；
  //   posEff 含 content.encounter.posAdd），主屬性＝enc.main；牌組＝他自己的 7 張（sparDeck：不換牌、只照 posEff 補星；下半改，原本照 trialDeck 換牌）；
  //   不帶王牌（encounter.ace true＝照一般客人在 posEff 的機率帶，試調用）、沒有稱號、不吃踢館帖（不走 guestDef）；聲望＝上限＝ceil(short × 那位一般客人的聲望)
  function encDef(run, content, who) {
    const view = encView(content, who);
    if (!view) throw new Error('engine: unknown regular ' + who);
    const R = content.regulars[who], X = sparCfg(content), posEff = sparPos(run, content, who), main = ATTRS.includes(R.enc.main) ? R.enc.main : null;
    const d = enemyDef(view, who, { pos: posEff, cls: 'normal', seedKey: run.seedKey + '#enc', runNo: run.runNo, playerAce: run.ace, tier: run.tier, main,
      deckIds: R.enc.deck });                                 // deckIds＝釘住他的 7 張（trialDeck 不去換牌；王牌那顆雜湊照舊），下一行換成 sparDeck 補星的版本
    d.deck = sparDeck(view, who, X.deckAt === 'pos' ? Math.max(1, run.pos | 0) : X.deckAt === 'base' ? sparPos(run, content, who, true) : posEff, { main, tier: run.tier });
    if (run.fac) { const FA = facGuestAdd(run, content, Math.max(1, run.pos | 0)); d.hp += FA.hp; d.atk += FA.atk; }   // 第 D 波棒三：?fac=1 那一趟同一位的主線客人多幾，切磋跟著多（照第幾位、不照等效位數：切磋強度是對「同段主線客人」量的）；旗標關一行不走
    d.hp = Math.max(1, ceil6(X.short * d.hp));
    if (X.ace !== true) d.ace = null;                         // 規格：不帶王牌（encounter.ace true＝照一般客人的機率帶，只給試調強度用；出貨不開）
    d.title = null;
    return d;
  }
  // encStart(run, content, {apex}) -> {duel, events, enemyId:who, view} | null：run.spar 是這一位的 'fighting'（choose encAccept 之後）才開。
  //   你這一邊走 fightSetup（跟 startFight 同一個入口；頂點卡、〔D〕被動與第二招、配件照主線），差別只有：聲望＝上限＝ceil(short × run.maxHp)（不看你現在剩多少）、
  //   沒有翻面、種子＝fnv1a32(seedKey#runNo#enc#pos#who)、提示句看過的給拷貝不寫回。用 run 的深拷貝開局：run 一個欄位都不動（run.duel 照舊 null，不存檔、不會被當主線 resumed）
  //   duel.spar＝{round, pos, who}（encFinish 認這場）
  function encStart(run, content, o) {
    const S = run && run.spar;
    if (!S || S.state !== 'fighting' || S.pos !== run.pos || run.over || run.duel || run.pending) return null;
    const view = encView(content, S.who); if (!view) return null;
    const r = clone(run), X = sparCfg(content);
    { const no = held17(run); if (no.length) r.bag = r.bag.filter(id => !no.includes(id)); }   // v17 押著的、給人帶回去聽的不在手邊
    const eDef = encDef(r, content, S.who), hp = Math.max(1, ceil6(X.short * (Number.isInteger(r.maxHp) && r.maxHp > 0 ? r.maxHp : CFG.playerHp)));
    const seed = fnv1a32(r.seedKey + '#' + r.runNo + '#enc#' + S.pos + '#' + S.who) || 1;
    const F = fightSetup(r, view, { eDef, seed, apex: o && o.apex != null ? !!o.apex : undefined, encore: false, hp, v7: false, v8: false, v9: false });   // v6 第 3 段：沒給 o.apex＝照 content.assist（跟主線 startFight 一樣；assist 關＝7 星，逐字）
    const d = startDuel(F.pDef, F.eDef, F.opts);
    d.duel.spar = { round: S.round, pos: S.pos, who: S.who };
    return { duel: d.duel, events: d.events, enemyId: S.who, view };
  }
  // encLoot(run, content, duel, {reward, owned}) -> {cards:[3], src:[3]}（新函式，lootRow 一個字不動）：他這場的牌（沒出過的先：雜湊最小那張沒出過的、再照雜湊補）＋
  //   不夠從 wcPool(wcTh(posEff, 'power')) 用 wcPick 補（src 'fill'；posEff＝pos＋off，不加 posAdd）——跟主線打贏一般客人的戰利品列同一套挑法；種子鍵 seedKey#runNo#enc#pos。
  //   唱片櫃模式跳過已擁有（他的牌直接跳過、補牌時擁有的排最後）；包包模式跳過包包裡的。沒有金邊、沒有紅包、不碰 wcStats、不寫 run.road
  function encLoot(run, content, duel, o) {
    const S = run.spar || {}, pos = S.pos || run.pos, who = S.who || (duel && duel.e && duel.e.id);
    const mode = sparMode(content, Object.assign({}, o, S.mode ? { reward: S.mode } : {})), n = wcCfg(content).loot.n, key = wcKey(run, 'enc#' + pos);
    const owned = mode === 'shelf' ? sparOwned(o) : null, has = mode === 'bag' ? (id => run.bag.includes(id)) : (id => !!(owned && owned(id)));
    const met = metOf(duel);
    const deck = uniq(((duel && duel.e && duel.e.deckIds) || []).filter(id => content.cards[id] && !content.cards[id].tier && !has(id)));
    const h = id => hash01(key + '#d#' + id);
    const unplayed = deck.filter(id => !met.includes(id)).sort((a, b) => h(a) - h(b));
    const cards = [], src = [];
    if (unplayed.length) { cards.push(unplayed[0]); src.push('unplayed'); }
    for (const id of deck.slice().sort((a, b) => h(a) - h(b))) { if (cards.length >= n) break; if (!cards.includes(id)) { cards.push(id); src.push(met.includes(id) ? 'played' : 'unplayed'); } }
    if (cards.length < n) {
      const R = content.regulars && content.regulars[who], posEff = R ? sparPos(run, content, who, true) : run.pos;   // 補牌池：規格 posEff（不加 posAdd：獎勵不跟強度旋鈕變）
      const bag = mode === 'bag' ? run.bag || [] : [], skip = new Set([].concat(cards, bag, run.road || []));
      skip.hard = new Set([].concat(cards, bag));
      for (const id of wcPick(wcPool(content, wcTh(content, posEff, 'power', run.tier)), key + '#fill', n - cards.length, skip, null, owned)) { cards.push(id); src.push('fill'); }
    }
    return { cards, src };
  }
  // encFinish(run, content, duel, {reward, owned}) -> {win, loot:{cards,src}|null, hands, by} | {error}：只寫 run.spar（state won|lost、mode、loot）與 run.stats.spar
  function encFinish(run, content, duel, o) {
    const S = run && run.spar;
    if (!S || S.state !== 'fighting') return { error: 'notFighting' };
    if (!duel || !duel.over) return { error: 'notOver' };
    if ((duel.spar && (duel.spar.pos !== S.pos || duel.spar.who !== S.who)) || (duel.e && duel.e.id !== S.who)) return { error: 'notThisSpar' };
    const T = sparStats(run), win = !!duel.over.win;
    if (win) { S.state = 'won'; S.mode = sparMode(content, o); S.loot = encLoot(run, content, duel, o); T.won++; }
    else { S.state = 'lost'; T.lost++; }
    return { win, loot: win ? clone(S.loot) : null, hands: duel.stats ? duel.stats.hands : 0, by: duel.over.by };
  }
  // encVoid(run) -> bool：打到一半重新整理（state fighting）→ void（不給不扣）
  function encVoid(run) {
    const S = run && run.spar;
    if (!S || S.state !== 'fighting') return false;
    S.state = 'void';
    return true;
  }
  // fixEnc(run, content?) -> bool（有改）：讀檔整理（fixWaveC 旁邊）。run.spar 形狀不對就刪；'offer' 但 pos 不是 run.pos（舊分頁打過那一位了）就刪；
  //   'fighting' 留著（交給來客畫面判作廢：encVoid）；content 有給時：who 要是 C.regulars 的鍵、loot 濾掉卡池沒有的卡（同 fixWaveC）。
  //   run.stats.spar 不是物件就刪、數字不是非負整數改 0。validRun 不擋這兩個欄位（舊分頁照主線打）
  function fixEnc(run, content) {
    if (!run || typeof run !== 'object') return false;
    let ch = false;
    if ('spar' in run) {
      const S = run.spar, pi = x => Number.isInteger(x) && x >= 1, sid = x => typeof x === 'string' && x.length > 0 && x.length <= 200;
      const L = S && S.loot;
      const good = !!S && typeof S === 'object' && !Array.isArray(S) && pi(S.pos) && pi(S.round) && S.round === roundOf(S.pos) && sid(S.who) && SPAR_STATES.includes(S.state)
        && (!content || !content.regulars || !!content.regulars[S.who])
        && (S.mode == null || SPAR_MODES.includes(S.mode))
        && (L == null || (typeof L === 'object' && Array.isArray(L.cards) && Array.isArray(L.src) && L.cards.length === L.src.length && L.cards.every(sid) && L.src.every(x => typeof x === 'string')))
        && (S.state !== 'won' || !!L) && (S.taken == null || (sid(S.taken) && !!L && L.cards.includes(S.taken))) && (S.skipped == null || S.skipped === true) && !(S.taken != null && S.skipped);
      if (!good || (S.state === 'offer' && S.pos !== run.pos)) { delete run.spar; ch = true; }
      else if (content && content.cards && L) {
        const keep = L.cards.map((id, i) => content.cards[id] || id === S.taken ? i : -1).filter(i => i >= 0);
        if (keep.length !== L.cards.length) { L.src = keep.map(i => L.src[i]); L.cards = keep.map(i => L.cards[i]); ch = true; }
      }
    }
    if (run.stats && typeof run.stats === 'object' && 'spar' in run.stats) {
      const T = run.stats.spar;
      if (!T || typeof T !== 'object' || Array.isArray(T)) { delete run.stats.spar; ch = true; }
      else for (const k of SPAR_KEYS) if (!(Number.isInteger(T[k]) && T[k] >= 0)) { T[k] = 0; ch = true; }
    }
    return ch;
  }
  // encPolicy(run, content, {policy, reward, owned}) -> 下一個 choose | null（自動玩與 sim 共用；fighting 時回 null＝呼叫的人去 encStart → 打 → encFinish）
  //   policy：'always' 每個都接、贏了一律收（唱片櫃：沒擁有的先；包包：漲最多的那張、不漲也收）｜'never' 每個都改天｜
  //           'smart'（預設＝最會撿便宜的：零風險一律接；唱片櫃模式沒擁有就收、都擁有就拿錢；包包模式照主線戰利品列的挑法（runPolicy：bagScore 漲才收）否則拿錢）｜
  //           'cash'（sim 壓力測試：每個都接、一律拿錢＝唱片櫃模式對這一趟最有利的上界）
  function encPolicy(run, content, o) {
    o = o || {};
    const pol = SPAR_POLICIES.includes(o.policy) ? o.policy : 'smart', S = run && run.spar;
    if (!run || run.over) return null;
    if (S && S.state === 'offer' && S.pos === run.pos) return pol === 'never' ? { type: 'encDecline' } : { type: 'encAccept' };
    if (S && S.state === 'won' && S.taken == null && !S.skipped) {
      if (run.duel) return null;
      const cards = ((S.loot && S.loot.cards) || []).filter(id => cardOf(content, id));
      if (pol === 'cash' || !cards.length) return { type: 'encSkip' };
      const cOf = id => cardOf(content, id), order = cards.slice().sort((a, b) => peak(cOf(b)) - peak(cOf(a)) || power(cOf(b)) - power(cOf(a)));
      if ((S.mode || sparMode(content, o)) === 'bag') {
        const base = bagScore(content, run.bag, run);
        let pick = null, gain = pol === 'always' ? -Infinity : BAG_EPS;
        for (const id of order) { if (run.bag.includes(id)) continue; const g = bagScore(content, run.bag.concat([id]), run) - base; if (g > gain) { gain = g; pick = id; } }
        return pick ? { type: 'encTake', id: pick } : { type: 'encSkip' };
      }
      const owned = sparOwned(o), fresh = order.find(id => !(owned && owned(id)));
      return fresh ? { type: 'encTake', id: fresh } : pol === 'always' ? { type: 'encTake', id: order[0] } : { type: 'encSkip' };
    }
    if (S && S.pos === run.pos && S.round === roundOf(run.pos)) return null;   // 這一位的切磋已經開過（改天、打完、作廢）
    return encOffer(run, content) ? { type: 'encOpen' } : null;
  }
  // encPending(run) -> 'offer'|'fighting'|'loot'|null：畫面要處理的切磋（給 4b 少寫一份判斷）。
  //   'offer'＝這一位的邀請還在等（重新整理照樣在對戰台等）；'fighting'＝打到一半（重新整理＝encVoid 作廢）；'loot'＝打贏還沒收／拿錢（擋「下一位」、重開戰利品列）；
  //   null＝沒有要處理的（沒開過、改天、沒理他、輸了、作廢、收完）＝照常演主線客人
  function encPending(run) {
    const S = run && run.spar;
    if (!S || typeof S !== 'object') return null;
    if (S.state === 'offer') return S.pos === run.pos ? 'offer' : null;
    if (S.state === 'fighting') return 'fighting';
    if (S.state === 'won' && S.taken == null && !S.skipped) return 'loot';
    return null;
  }
  // choose 的五種（在 choose 裡 switch；這裡是共用的檢查）：run.spar 是這一位的 offer（接受／改天）
  const sparOfferNow = run => { const S = run.spar; return !!S && S.state === 'offer' && S.pos === run.pos; };

  // ---------- 模擬／自動遊玩的選擇（runPolicy 接不到的 pending 種類；SPEC-C §7.2）----------
  //   o：pickFirst（永遠選左邊）、firstSide（第一趟固定選哪邊）、dare 'auto'|'always'|'never'、dareHp（接帖要聲望 ≥ 幾成上限，預設 .7）、reserve（留底，預設 4000）、
  //      reroll（挖寶攤包包沒滿分時重翻一次）、takeSell（bagScore 不漲的照樣收、下一位前拿去櫃檯賣）、boostFirst（倉庫先拿加成配件）、levelMix
  function cPolicy(run, content, o) {
    o = o || {};
    const p = run.pending; if (!p) return null;
    const ST = wcCfg(content).stall;
    if (p.type === 'reward' || p.type === 'level' || p.type === 'retry') {
      const rp0 = runPolicy(run, content, o);
      if (o.takeSell && rp0 && rp0.type === 'skip' && p.type === 'reward' && p.kind && (p.cards || []).length && !p.cardDone &&
        !(p.need === 'cardOrRelic' && (p.relics || []).length && relicN(run, content) < CFG.relicMax)) {
        const best = p.cards.filter(id => !run.bag.includes(id)).sort((x, y) => priceOf(content, y) - priceOf(content, x))[0];
        if (best) { if (!Array.isArray(run.sellNext)) run.sellNext = []; run.sellNext.push(best); return { type: 'take', cardId: best }; }
      }
      return rp0;
    }
    if (p.type === 'draft') {
      const of = p.offer; if (!of) return null;
      if (of.kind === 'card') { const base = bagScore(content, run.bag, run); let best = null, g0 = -Infinity; for (const id of of.cards) { const g = bagScore(content, run.bag.concat([id]), run) - base; if (g > g0) { g0 = g; best = id; } } return best ? { type: 'draft', cardId: best } : null; }
      const mix = o.levelMix || LEVEL_MIX, want = mix[(run.picks || []).length % mix.length];
      const pk = ((of.offer || []).find(x => x.pick === want) || (of.offer || [])[0] || {}).pick;
      return pk ? { type: 'draft', pick: pk } : null;
    }
    if (p.type !== 'stall') return null;
    const reserve = o.reserve != null ? o.reserve : ST.gig.keep;
    if (p.mode === 'market') return marketPolicy(run, content, o, reserve);   // 第 I 波 I-3a 市集
    if (p.pick == null && p.k >= p.q.length) {
      if (o.pickFirst) return { type: 'stallPick', group: 0 };
      if (p.first && o.firstSide != null) return { type: 'stallPick', group: o.firstSide };
      const val = g => g.reduce((s, k) => s + stallValue(run, content, k, reserve), 0);
      const v0 = val(p.groups[0]), v1 = p.groups[1] ? val(p.groups[1]) : -1;
      return { type: 'stallPick', group: v1 > v0 || (v1 === v0 && hash01(wcKey(run, 'pickTie#' + p.after)) < 0.5) ? 1 : 0 };
    }
    const cur = p.cur; if (!cur) return null;
    return stallCurPolicy(run, content, o, cur, reserve);
  }
  // 開著的那一站怎麼做（C 波 cPolicy 抽出來；市集 marketPolicy 共用）
  function stallCurPolicy(run, content, o, cur, reserve) {
    const p = run.pending, ST = wcCfg(content).stall;
    const base = bagScore(content, run.bag, run), gainOf = id => bagScore(content, run.bag.concat([id]), run) - base;
    const bestOf = ids => { let b = null, g = BAG_EPS; for (const id of ids || []) { if (run.bag.includes(id)) continue; const x = gainOf(id); if (x > g) { g = x; b = id; } } return b; };
    const act = (a, x) => Object.assign({ type: 'stallAct', act: a }, x || {});
    switch (cur.kind) {
      case 'dig': {
        if (cur.blind) { const i = digBlindPick(run, content, cur); return i >= 0 ? act('take', { cardId: cur.cards[i] }) : act('skip'); }   // v6 盲挑：只看背面
        const b = bestOf(cur.cards); if (b) return act('take', { cardId: b }); if (o.reroll && cur.rolls < 1 && base < 14.9 && run.money - reserve >= ST.reroll * (cur.rolls + 1)) return act('reroll'); return act('skip'); }
      case 'consignGet': { const b = bestOf(cur.cards) || (cur.cards || []).find(id => !run.bag.includes(id)); return b ? act('take', { cardId: b }) : act('skip'); }
      case 'trade': case 'market': {
        const afford = (cur.cards || []).filter(id => !run.bag.includes(id) && run.money - priceOf(content, id) >= reserve);
        const b = bestOf(afford); if (b) return act('buy', { cardId: b });
        if (cur.kind === 'market') {
          if (cur.bag) { const bb = bestOf(cur.bag) || cur.bag.find(id => content.cards[id] && !run.bag.includes(id)); if (bb) return act('bagTake', { cardId: bb }); return act('done'); }
          const n = ticketsFor(run, content, reserve); if (n > 0) return act('tickets', { n });
        }
        return act('done');
      }
      case 'gear': {
        const gr = (cur.relics || []).filter(id => !relicClash(run, content, id, null));   // v7 C1：要換主修的那幾件，自動遊玩不碰（c1 沒開＝整張清單）
        if (relicN(run, content) < CFG.relicMax && gr.length && run.money - ST.gearPrice >= 0) return act('buyRelic', { relicId: gr[0] });
        // 第 I 波 I-2 修正棒：側袋不佔配件格＝配件滿了看到也買（上場制開著才有這件）
        const sl = slotOn(run, content) ? (cur.relics || []).find(id => isSlotRelic(content, id) && !run.relics.includes(id)) : null;
        if (sl && run.money - ST.gearPrice >= 0) return act('buyRelic', { relicId: sl });
        return act('done');
      }
      case 'warehouse': {
        const wr = (cur.relics || []).filter(id => !relicClash(run, content, id, null));   // v7 C1：同上
        if (wr.length && relicN(run, content) < CFG.relicMax) return act('relic', { relicId: (o.boostFirst && wr.find(x => /^boost_/.test(x))) || wr[0] });
        const b = bestOf(cur.cards); return b ? act('take', { cardId: b }) : act('skip');
      }
      case 'gig': return act('tickets', { n: ticketsFor(run, content, reserve) });
      case 'consign': { const dw = run.bag.filter(x => !isGift(run, content, x) && !isSeed(run, content, x) && !wallGot(run, x) && tagOf(run, x) !== 'promo' && !condWorse(run, x) && deadWeight(content, run.bag, x, run, run)); return dw.length && run.bag.length > bagKeep(run) ? act('consign', { cardId: dw[0] }) : act('skip'); }
      case 'dare': {
        const mode = o.dare === 'never' ? null : o.dare === 'always' ? 'tough' : (run.hp >= (o.dareHp != null ? o.dareHp : 0.7) * run.maxHp ? (hash01(wcKey(run, 'dareMode#' + p.after)) < 0.65 ? 'tough' : 'tank') : null);
        return mode ? act('accept', { mode }) : act('decline');
      }
      default: return act('ok');
    }
  }
  // 選組估值（合理玩家，不是最佳解；§7.2）
  function stallValue(run, content, k, reserve) {
    const ST = wcCfg(content).stall, sat = bagScore(content, run.bag, condOn(run) ? run : undefined) >= 14.9;
    switch (k) {
      case 'snack': return Math.min(ST.snackHp, run.maxHp - run.hp) * 1.0;
      case 'dig': return sat ? 0.4 : 2;
      case 'trade': return sat || run.money < reserve + 1000 ? 0.1 : 1.2;
      case 'gear': return relicN(run, content) < CFG.relicMax && run.money >= ST.gearPrice ? 1.5 : 0;
      case 'gig': return gigPrice(run, content, 1) <= run.money - reserve ? 1.0 : 0;
      case 'promo': return 0.6;
      case 'home': return 0.9;
      case 'fortune': return 0.3;
      case 'consign': return run.bag.length > bagKeep(run) + 1 ? 0.5 : 0.1;
      case 'dare': return 0.2;
      case 'warehouse': return 1;
    }
    return 0;
  }
  const stallResume = stallEnter;                                  // 畫面用的名字（重新整理、cur 是 null 而且 k < q.length → 重進那一站）

  // 第 I 波 I-2：上場制／耐聽開著的 run＝四種上場選擇轉給 luChoose；其他照舊（chooseCore），做完同步上場、替補、新拿到的、耐聽（luBagSync）。關著＝逐字 chooseCore
  function choose(run, content, ch) {
    const r = chooseLu(run, content, ch);
    if (r && r.ok && v7On(run, 'a3')) v7KeepSync(run);          // v7 A3：離開包包的牌，保留的星數（run.plus 的 keep 項）跟著清
    if (r && r.ok && run.tag) tagSync(run);                      // v8 唱片籤：離開包包的牌（賣回、交還、寄賣…）籤跟著走
    if (r && r.ok && run.v15 && !(ch && ch.type === 'want')) wantCheck(run, content);   // v15：他手上那張被先拿到了、接了踢館帖＝那一樣當場換掉
    if (r && r.ok && run.ask && run.ask.state === 'open') askSync(run);   // v8 委託：目標從別的地方進了包包（戰利品、收音機、特價箱）＝委託結束、架上那一格收掉
    return r;
  }
  function askSync(run) {
    const A = run.ask;
    if (!isPlain(A) || A.state !== 'open' || !(run.bag || []).includes(A.id)) return;
    A.state = 'kept'; v8Stats(run).askKept++;
    const B = run.shop && run.shop.bins;
    if (isPlain(B)) for (const k of Object.keys(B)) if (Array.isArray(B[k]) && B[k].includes(A.id)) B[k].splice(B[k].indexOf(A.id), 1);
  }
  function chooseLu(run, content, ch) {
    if (!(lineupOn(run) || wearOn(run) || deckOn(run)) || !Array.isArray(run.bag)) return chooseCore(run, content, ch);
    if (ch && lineupOn(run) && ['lineup', 'lineupSwap', 'benchSwap'].includes(ch.type)) return luChoose(run, content, ch);
    const before = run.bag.slice(), round0 = run.round, p0 = run.pending, at0 = condOn(run) ? condWhere(run, ch) : null, r = chooseCore(run, content, ch);
    if (r && r.ok) {
      luBagSync(run, content, before, at0 ? id => condFrom(run, at0, id) : null);
      if (isPlain(run.slv17)) for (const id of Object.keys(run.slv17)) if (!run.bag.includes(id)) slvDrop(run, id);   // v17 內袋跟著那張走
      lockGone(run);                                                // v17 櫃子的提示：那張賣掉、換掉了＝那一碼直接寫著，記下來
      // 修正棒 11-22：打完一位、領獎／升級還沒選完就拿到的（藏家寶箱）＝記在這個 pending（luLate），換輪時併進新一輪的 lineupFresh——
      //   跟「領獎那一下就換輪」（沒有升級）同一個結果：下一輪算新拿到的（原本有升級＝被換輪清掉）
      if (lineupOn(run) || deckOn(run)) {
        const late = (p0 && Array.isArray(p0.luLate) ? p0.luLate : []).concat(run.bag.filter(id => !before.includes(id))).filter(id => run.bag.includes(id)), p = run.pending, F = freshOf(run);
        if (run.round !== round0) { for (const id of late) if (!F.includes(id)) F.push(id); }
        else if (p && (p.type === 'reward' || p.type === 'level') && late.length) p.luLate = uniq(late);
      }
    }
    return r;
  }
  function chooseCore(run, content, ch) {
    const effects = [];
    const fail = error => ({ ok: false, error, effects: [] });
    const p = run.pending;
    if (!ch || !ch.type) return fail('badChoice');
    const rew = p && p.type === 'reward' ? p : null;
    const S = run.stats, EC = econ(content), SH = shopOf(run);
    // 這一趟進過包包的（一趟留一張的候選；老闆送的、種子不算）
    const enter = id => { if (!Array.isArray(run.entered)) run.entered = []; if (!run.entered.includes(id)) run.entered.push(id); };
    switch (ch.type) {
      case 'take': {
        if (!rew || rew.cardDone) return fail('noCardOffer');
        if (!rew.cards.includes(ch.cardId)) return fail('notOffered');
        if (run.bag.includes(ch.cardId)) return fail('owned');
        // 有上限（--set bagMax=8）：照舊，滿了才要 dropId、沒滿給了也不理。
        //   不限（預設）：收獎勵時不能順手丟（第 A 波 5：移出包包只能去櫃檯賣給老闆）→ 給了 dropId 就 'counterOnly'
        if (!bagLimited() && ch.dropId != null) return fail('counterOnly');
        const drop = bagLimited() && bagFull(run) ? ch.dropId : null;
        if (bagLimited() && bagFull(run) && (!drop || !run.bag.includes(drop))) return fail('bagFull');
        if (drop != null && !run.bag.includes(drop)) return fail('badDrop');
        if (drop != null) {
          run.bag.splice(run.bag.indexOf(drop), 1); effects.push({ loseCard: drop });
          if (Array.isArray(run.seeds) && run.seeds.includes(drop)) run.seeds.splice(run.seeds.indexOf(drop), 1);   // 拿掉的種子就不是種子了
        }
        run.bag.push(ch.cardId); S.taken.push(ch.cardId); run.taken++; enter(ch.cardId); effects.push({ gainCard: ch.cardId });
        if (v7On(run, 'a3')) {                                    // v7 A3：拿到的是他打出來那個版本（rew.kept）→ 寫進 run.plus（keep；pressCopy 讀）。同一張以前留下的 keep 項先清
          const c0 = cardOf(content, ch.cardId), kv = isPlain(rew.kept) && isPlain(rew.kept[ch.cardId]) ? rew.kept[ch.cardId] : null, old = plusOf(run, ch.cardId);
          if (old && old.keep) delete run.plus[ch.cardId];
          if (c0 && kv && !plusOf(run, ch.cardId)) {
            const pl = { c: 0, o: 0, h: 0, keep: 1 }; let any = false;
            for (const a of ATTRS) { pl[a] = Math.max(1, kv[a] | 0) - star(c0, a); if (pl[a]) any = true; }
            if (any) { if (!isPlain(run.plus)) run.plus = {}; run.plus[ch.cardId] = pl; effects.push({ keepCard: ch.cardId, c: kv.c | 0, o: kv.o | 0, h: kv.h | 0 }); }
          }
        }
        if (rew.kind) {                                           // 第 C 波：戰利品列／寶箱收的＝撿來的（櫃檯賣回 $400）
          wcFound(run, ch.cardId);
          const X = wcStats(run), g = (rew.gold || []).includes(ch.cardId);
          if (rew.kind === 'loot') { X.lootTake++; if (g) X.goldTake++; } else { X.chestTake++; if (g) X.chestGoldTake++; }
          if (Array.isArray(rew.fav) && rew.fav.includes(ch.cardId)) talStats(run).favLootTake++;   // v9 天賦「多看一張」：收下的是多的那一張
        }
        if (isPlain(rew.tags) && rew.tags[ch.cardId]) {             // v8 唱片籤：戰利品列／寶箱那張帶籤＝拿了就跟著進包包（effects {tagCard, k}）
          const t = tagSet(run, content, ch.cardId, rew.tags[ch.cardId]); if (t.ok) { effects.push({ tagCard: ch.cardId, k: t.k }); v8Stats(run).takeTag++; }
        }
        rew.cardDone = true; if (rew.need === 'cardOrRelic') rew.relicDone = true;
        settle(run, content); return { ok: true, effects };
      }
      case 'relic': {
        if (!rew || rew.relicDone) return fail('noRelicOffer');
        if (!rew.relics.includes(ch.relicId)) return fail('notOffered');
        if (run.relics.includes(ch.relicId)) return fail('owned');
        const rFull = relicFull(run, content, ch.relicId), rMj = relicClash(run, content, ch.relicId, null);   // v7 C1 換主修＝跟配件滿了一樣要指定丟哪件（得是身上那件主修；錯誤碼 'major'）
        let rDrop = null;
        if (rFull || rMj) {
          if (!ch.dropRelicId || !run.relics.includes(ch.dropRelicId) || isSlotRelic(content, ch.dropRelicId)) return fail(rFull ? 'relicsFull' : 'major');
          rDrop = ch.dropRelicId;
        }
        if (relicClash(run, content, ch.relicId, rDrop)) return fail('major');
        if (!relicGive(run, content, ch.relicId, rDrop).ok) return fail('notOffered');   // 發配件的單一入口
        if (rDrop) effects.push({ loseRelic: rDrop });
        S.relicsGot.push(ch.relicId); effects.push({ gainRelic: ch.relicId });
        if (rew.kind) wcStats(run)[rew.kind === 'loot' ? 'lootRelic' : 'chestRelic']++;
        rew.relicDone = true; if (rew.need === 'cardOrRelic') rew.cardDone = true;
        settle(run, content); return { ok: true, effects };
      }
      case 'skip': {
        if (!rew) return fail('nothingToSkip'); let skip1 = false;
        if (rew.need === 'cardOrRelic' || rew.need === 'card') { rew.cardDone = true; rew.relicDone = true; }
        else if (!rew.cardDone) { rew.cardDone = true; skip1 = true; } else rew.relicDone = true;   // skip1＝v15 配件也給你：唱片那一下不收（照樣拿不收的錢，配件還能挑；序章那一趟沒有 rew.kind＝不給）
        if (rew.kind && rew.skipCash > 0 && (rew.need === 'cardOrRelic' || rew.need === 'card' || skip1)) {   // 第 C 波：不收（+$400；fixWaveC 濾到沒牌的那一列也照給）
          wcEarn(run, 'skip', rew.skipCash); wcStats(run)[rew.kind === 'loot' ? 'lootSkip' : 'chestSkip']++; effects.push({ cash: rew.skipCash });
        }
        effects.push({ skip: true });
        settle(run, content); return { ok: true, effects };
      }
      // v15 打贏他，你要哪一樣：{type:'want', i:0 左|1 右}。這一位還沒開打都能改；錯誤碼 off（這一趟沒有、傳說藏家）｜notNow（領獎、升級、一趟結束、正在打）｜locked（開打過了，說情重打照原本講好的）｜badPick
      case 'want': {
        const w = wantNow(run, content);
        if (!w || (!w.l && !w.r)) return fail('off');
        if (run.duel || (p && ['reward', 'level', 'draft'].includes(p.type))) return fail('notNow');
        if (w.kept) return fail('locked');
        if (!(ch.i === 0 ? w.l : ch.i === 1 ? w.r : null)) return fail('badPick');
        run.want15.pick = ch.i; return { ok: true, effects: [{ want: ch.i, k: (ch.i ? w.r : w.l).k }] };
      }
      // v16 挑戰：{type:'up', on: true｜false}。還沒開打都能改（先回店裡再打的那一場也是）；錯誤碼 off（這一位沒有）｜notNow（領獎、升級、說情、正在打）
      case 'up': {
        if (!upOf(run, content)) return fail('off');
        if (run.duel || p) return fail('notNow');
        run.up16.on = ch.on ? 1 : 0; return { ok: true, effects: [{ up: run.up16.k, on: run.up16.on }] };
      }
      case 'ev': return evChoose(run, content, ch, enter, effects);   // v16 店裡的「！」（見 EV_K 那一段）
      case 'x21': return x21Choose(run, content, ch, effects);            // v21 七吋單曲、工作檯、扭蛋機
      case 'x17': return x17Choose(run, content, ch, enter, effects);   // v17 補給、留下來的人、三張換一張、櫃子、貓
      case 'retry': {
        if (!p || p.type !== 'retry') return fail('noRetry');
        const shopFirst = ch.shop === true;                          // v143 S-04 先回店裡準備：只有這一輪的那一次（序章、第 1 位保底、備用說情照舊只有直接重打）
        if (shopFirst && (p.free || (p.plea && !trialCfg(content, run.tier).retryRun))) return fail('noShop');   // v171：retryRun 開著＝備用說情也先回店裡（畫面只剩這一個選法）
        if (p.plea) run.plea = Math.max(0, (run.plea | 0) - 1); else if (!p.free) run.retryLeft--;   // 第 D 波備用說情：扣 run.plea、不動這一輪的說情
        S.retries++; run.pending = null; run.hp = run.hpIn;          // 裁定 8：同一位、同一副牌、聲望回到開打前
        effects.push(p.safety ? { retry: p.enemyId, free: true, safety: true } : p.plea ? { retry: p.enemyId, free: false, plea: true } : { retry: p.enemyId, free: !!p.free });   // 第 C 波新手保底、第 D 波備用說情（retryFlow 分支）
        const PH = !p.free && run.fac ? facTalHas(run, content, 'pleaHp') : null;   // 第 D 波棒三派樹「老客人的面子」：說情重打（這一輪的、備用的）那場開打聲望 +n（不超過上限）
        if (PH) { const was = run.hp; run.hp = Math.min(run.maxHp, run.hp + nonNeg(PH.n)); if (run.hp > was) { effects[effects.length - 1].pleaHp = run.hp - was; run.pleaUp = run.hp - was; } }   // pleaUp：startFight 會把加過的寫進 hpIn，再輸一次要扣回來（finishFight）
        if (shopFirst) { run.again = { pos: run.pos, id: p.enemyId, seed: nextSeed(run) }; effects[effects.length - 1].shop = true; }
        return { ok: true, effects };
      }
      case 'end': {
        if (!p || p.type !== 'retry') return fail('noRetry');
        run.pending = null; run.over = 'dead';
        S.lostAt = { enemyId: p.enemyId, pos: run.pos, round: run.round, idx: run.idx, cls: run.prologue === 'pending' ? 'prologue' : classAt(run.pos) };
        effects.push({ end: true });
        return { ok: true, effects };
      }
      // 升級三選一（pending level）：品味 +1、底氣 +1、聲望上限 +2（現有聲望也 +2）；連升就再開一次，選完才到下一位
      case 'level': {
        if (!p || p.type !== 'level') return fail('noLevel');
        const o = (p.offer || []).find(x => x && x.pick === ch.pick && (ch.pick !== 'fac' || x.id === ch.id));
        if (!o) return fail('notOffered');
        if (o.pick === 'fac') {                                  // 第 D 波棒二本派選項（第 4 格；佔那一級＝不加屬性，聲望上限 +1 已在升級時加）：{type:'level', pick:'fac', id}
          const fd = run.fac && facPickDef(content, run.ace, o.id);
          if (!fd || run.fac.picks[o.id] > 0) return fail('notOffered');
          run.fac.picks[o.id] = 1;
          if (fd.op === 'maxHp') { run.maxHp += fd.n | 0; run.hp += fd.n | 0; }   // 冷門「地下串連」：聲望上限 +3（現有聲望也 +3）
          run.picks.push('fac:' + o.id); run.levelUps = Math.max(0, run.levelUps - 1);
          effects.push({ level: 'fac', id: o.id, n: fd.op === 'maxHp' ? fd.n | 0 : 0 });
        } else {
          const n = o.n | 0;
          if (o.pick === 'atk') run.atk += n; else if (o.pick === 'def') run.def += n; else { run.maxHp += n; run.hp += n; }
          run.picks.push(o.pick); run.levelUps = Math.max(0, run.levelUps - 1);
          effects.push({ level: o.pick, n });
        }
        run.pending = null;
        if (run.levelUps > 0) run.pending = { type: 'level', enemyId: p.enemyId, pos: p.pos, level: run.level - run.levelUps + 1, offer: levelOffer(run, content) };
        else advance(run, null, content);
        return { ok: true, effects };
      }
      // ---- 經濟（§2.1.6）：先驗完全部條件，才動 run ----
      case 'bargainPick': {
        if (!canBargainPick(run)) return fail('notNow');
        const ids = ch.ids;
        if (!Array.isArray(ids) || ids.length !== CFG.bargainPick || new Set(ids).size !== ids.length) return fail('badCount');
        if (!ids.every(id => SH.bargain.includes(id) && cardOf(content, id))) return fail('notInStock');
        if (ids.some(id => run.bag.includes(id))) return fail('owned');
        if (run.bag.length + ids.length > bagCap()) return fail('bagFull');
        for (const id of ids) { run.bag.push(id); SH.bargain.splice(SH.bargain.indexOf(id), 1); run.taken++; enter(id); effects.push({ gainCard: id }); }
        SH.bargainPicked = true;
        return { ok: true, effects };
      }
      case 'buy': {
        if (!canShop(run)) return fail('notNow');
        const stock = SH.bins[ch.key];
        if (!Array.isArray(stock) || !stock.includes(ch.cardId) || !cardOf(content, ch.cardId)) return fail('notInStock');
        if (run.bag.includes(ch.cardId)) return fail('owned');
        const w16 = ch.key === WALL_BIN && wallOn(run) && wallHangs(run, ch.cardId), price = w16 ? wallPrice(run, ch.cardId) : priceOf(content, ch.cardId);   // v16 牆上的名盤：價錢照這一趟買過幾張
        if (price == null) return fail('notInStock');
        if (!bagLimited() && ch.sellId != null) return fail('counterOnly');   // 第 A 波 5：箱子買唱片不能順手賣（去櫃檯賣給老闆；錢不夠＝'noMoney'）
        let sell = null;
        if (ch.sellId != null) { if (!run.bag.includes(ch.sellId) || !cardOf(content, ch.sellId)) return fail('badSell'); if (isGift(run, content, ch.sellId)) return fail('giftNoSell'); if (isSeed(run, content, ch.sellId)) return fail('seedNoSell'); sell = ch.sellId; }
        else if (bagFull(run)) return fail('bagFull');            // 不限時不會滿：sellId 可給可不給（給了照賣、一換一）
        const earn = sell ? sellValue(content, cardOf(content, sell)) : 0;
        if (run.money + earn < price) return fail('noMoney');
        if (sell) { run.bag.splice(run.bag.indexOf(sell), 1); run.money += earn; S.earned += earn; S.sold.push(sell); effects.push({ loseCard: sell, earn }); }
        const kvS = v7On(run, 'a3') ? v7ShopKept(run, content, ch.cardId) : null;   // v7 A3（E3 decks.shopKeep）：架上那個版本（還在架上時先算好）
        const AK = v8On(run, 'ask') && isPlain(run.ask) && run.ask.state === 'open' && run.ask.id === ch.cardId && run.ask.round === (run.round || roundOf(run.pos)) ? run.ask : null;
        if (AK) {                                                 // v8 委託（dev/v8/SPEC.md §4.3）：買到目標＝先不進包包（got），等「交給老闆／先留著」（askGive／askKeep）；錢照扣、架上拿掉、這一檔不再上
          run.money -= price; S.spent += price; stock.splice(stock.indexOf(ch.cardId), 1);
          if (SH.lot && Array.isArray(SH.lot.gone) && !SH.lot.gone.includes(ch.cardId)) SH.lot.gone.push(ch.cardId);
          AK.state = 'got'; AK.paid = price; if (kvS) AK.kv = Object.assign({}, kvS); v8Stats(run).askGot++;
          effects.push({ askGot: ch.cardId, who: AK.who, spend: price });
          return { ok: true, effects };
        }
        run.money -= price; S.spent += price;
        run.bag.push(ch.cardId); stock.splice(stock.indexOf(ch.cardId), 1); S.bought.push(ch.cardId); run.taken++; enter(ch.cardId);
        if (w16) { const W = run.wall16; W.got[ch.cardId] = price; W.n++; W.sold.push(ch.cardId); if (isPlain(run.tag)) delete run.tag[ch.cardId]; }
        if (kvS) {                                                // 買到的是架上那個版本 → run.plus 的 keep 項（同一張以前留下的 keep 項先清；醫生壓過的不蓋）
          const c0 = cardOf(content, ch.cardId), old = plusOf(run, ch.cardId);
          if (old && old.keep) delete run.plus[ch.cardId];
          if (c0 && !plusOf(run, ch.cardId)) {
            const pl = { c: 0, o: 0, h: 0, keep: 1 }; for (const a of ATTRS) pl[a] = Math.max(1, kvS[a] | 0) - star(c0, a);
            if (!isPlain(run.plus)) run.plus = {}; run.plus[ch.cardId] = pl; effects.push({ keepCard: ch.cardId, c: kvS.c | 0, o: kvS.o | 0, h: kvS.h | 0 });
          }
        }
        if (SH.lot && Array.isArray(SH.lot.gone) && !SH.lot.gone.includes(ch.cardId)) SH.lot.gone.push(ch.cardId);   // 一檔貨：架上買走的這一檔不再上架（D10）
        if (v8On(run, 'ask') && isPlain(run.ask) && run.ask.state === 'open' && run.ask.round === (run.round || roundOf(run.pos)) && Array.isArray(run.ask.like) && run.ask.like.includes(ch.cardId)) { const VS = v8Stats(run); VS.askLikeBuy = (VS.askLikeBuy | 0) + 1; }   // v8.3 T6：買走的是委託那一箱像的（普通貨；量尺看策略買不買它）。v8.4 V5（rev4 N1）：只算委託還開著、同一輪（跟上面 AK 同一組條件）
        effects.push({ gainCard: ch.cardId, spend: price });
        return { ok: true, effects };
      }
      case 'blindBuy': {                                          // v8 盲選（dev/v8/SPEC.md §3）：買下拆開＝付錢、那張進包包（＋籤）。時機照 canShop
        //   v8.2 S2（NOTES-E4）：{type:'blindBuy', which: 0|1}＝要哪一包（沒給＝0，舊呼叫照舊買第一包）；買一包＝另一包老闆收回（effects 多 {blindBack: 另一包的索引}）。
        //   錯誤：off／notNow／noBlind／badPack（which 不是 0 起的整數或超出包數）／sold（這一位已經買過一包）／owned／bagFull／noMoney
        if (!v8On(run, 'blind')) return fail('off');
        if (!canShop(run)) return fail('notNow');
        const B = blindCur(run, content);
        if (!B) return fail('noBlind');
        const wi = ch.which == null ? 0 : ch.which;
        if (!Number.isInteger(wi) || wi < 0 || wi >= B.packs.length) return fail('badPack');
        if (B.bought != null) return fail('sold');
        const P = B.packs[wi];
        if (run.bag.includes(P.id)) return fail('owned');
        if (bagFull(run)) return fail('bagFull');
        const price = Math.max(0, P.price | 0);
        if (run.money < price) return fail('noMoney');
        run.shop.blind = { pos: B.pos, packs: B.packs.map(x => Object.assign({}, x)), bought: wi };
        wcSpend(run, 'blind', price);
        run.bag.push(P.id); S.bought.push(P.id); run.taken++; enter(P.id);
        const VS = v8Stats(run); VS.blind++; VS.blindSpend += price;
        effects.push({ gainCard: P.id, spend: price, blind: true, which: wi });
        if (P.tag) { const t = tagSet(run, content, P.id, P.tag); if (t.ok) { effects.push({ tagCard: P.id, k: t.k }); VS.blindTag++; } }
        if (B.packs.length > 1) effects.push({ blindBack: B.packs.map((x, i) => i).filter(i => i !== wi)[0] });
        return { ok: true, effects };
      }
      // v8 委託（dev/v8/SPEC.md §4.3）：買到目標之後（run.ask.state 'got'）二選一。
      //   askGive {cardId}：交給老闆轉給他＝退實付（paid）、包包裡 cardId 那張加上他帶的籤（ask.k；不能王牌、同一種籤不收；包包裡沒有能換的才可以不給 cardId）→ done。
      //     effects {askGive: 目標, who, refund}＋{tagCard, k, from（原本的籤｜null：畫面先問過）}。交出去的那張從頭到尾沒進包包（不是「移出包包」）
      //   askKeep：先留著＝那張照常進包包（買的）→ kept（委託結束）。effects {gainCard, askKeep: who}（＋v7 A3 {keepCard…}）
      case 'askGive': {
        if (!v8On(run, 'ask')) return fail('off');
        const A = isPlain(run.ask) ? run.ask : null;
        if (!A || A.state !== 'got') return fail('noAsk');
        if (run.duel || run.over) return fail('notNow');
        const id = ch.cardId == null ? null : ch.cardId;
        if (id == null) { if (askSwapIds(run, content, A.k).length) return fail('noCard'); }
        else {
          if (!run.bag.includes(id) || !cardOf(content, id)) return fail('notInBag');
          if (tagAce(run, content, id)) return fail('ace');
          if (tagOf(run, id) === A.k) return fail('sameTag');
        }
        const paid = Math.max(0, A.paid | 0);
        run.money += paid; S.spent -= paid;
        A.state = 'done'; A.to = id; delete A.kv; v8Stats(run).askDone++;
        effects.push({ askGive: A.id, who: A.who, refund: paid });
        if (id != null) { const t = tagSet(run, content, id, A.k); if (t.ok) effects.push(Object.assign({ tagCard: id, k: t.k, from: t.from }, condOn(run) ? { cond: condSwap(run, id) } : {})); }
        return { ok: true, effects };
      }
      case 'askKeep': {
        if (!v8On(run, 'ask')) return fail('off');
        const A = isPlain(run.ask) ? run.ask : null;
        if (!A || A.state !== 'got') return fail('noAsk');
        if (run.duel || run.over) return fail('notNow');
        if (run.bag.includes(A.id)) return fail('owned');
        if (bagFull(run)) return fail('bagFull');
        effects.push(...askKeepCore(run, content));
        return { ok: true, effects };
      }
      case 'buyBargain': {
        if (!canShop(run)) return fail('notNow');
        const ids = ch.ids;
        if (!Array.isArray(ids) || ids.length < 1 || ids.length > CFG.bargainPick || new Set(ids).size !== ids.length) return fail('badCount');
        if (!ids.every(id => SH.bargain.includes(id) && cardOf(content, id))) return fail('notInStock');
        if (ids.some(id => run.bag.includes(id))) return fail('owned');
        const sells = ch.sellIds == null ? [] : ch.sellIds;
        if (!Array.isArray(sells)) return fail('badSell');
        if (!bagLimited() && sells.length) return fail('counterOnly');   // 第 A 波 5：特價箱買唱片不能順手賣（去櫃檯賣給老闆）；空陣列照收
        // 有上限：照舊，賣的張數要剛好等於放不下的（多賣 → 'badSell'）。不限：need＝0、不收 sellIds（上一行；舊的「給幾張都照賣」拿掉了）
        const need = Math.max(0, run.bag.length + ids.length - bagCap());
        if (sells.length < need) return fail('bagFull');
        if ((bagLimited() && sells.length > need) || new Set(sells).size !== sells.length || !sells.every(id => run.bag.includes(id) && cardOf(content, id))) return fail('badSell');
        if (sells.some(id => isGift(run, content, id))) return fail('giftNoSell');
        if (sells.some(id => isSeed(run, content, id))) return fail('seedNoSell');
        if (run.bag.length + ids.length - sells.length < bagFloor(run)) return fail('bagMin');
        const each = ids.map(id => bargainPriceIn(run, content, id));   // 電台那張照原價（沒有套利）
        if (each.some(p => p == null)) return fail('notInStock');
        const earn = sells.reduce((s, id) => s + sellValue(content, cardOf(content, id)), 0), price = each.reduce((s, p) => s + p, 0);
        if (run.money + earn < price) return fail('noMoney');
        for (const id of sells) { const v = sellValue(content, cardOf(content, id)); run.bag.splice(run.bag.indexOf(id), 1); run.money += v; S.earned += v; S.sold.push(id); effects.push({ loseCard: id, earn: v }); }
        run.money -= price; S.spent += price;
        ids.forEach((id, k) => { run.bag.push(id); SH.bargain.splice(SH.bargain.indexOf(id), 1); S.bought.push(id); run.taken++; enter(id); effects.push({ gainCard: id, spend: each[k] }); });
        return { ok: true, effects };
      }
      // 收音機轉頻率（v5 第六項第二期）：先驗完全部條件，才動 run；抽不到（'empty'）不算轉過
      case 'radio': {
        if (!canShop(run)) return fail('notNow');
        if (!tuneCells(content).includes(ch.cell)) return fail('badCell');
        if (SH.radio) return fail('used');
        const pool = radioPool(run, content, ch.cell);
        if (!pool.length) return fail('empty');
        const st = { rng: fnv1a32(run.seedKey + '#' + run.runNo + '#radio#' + (run.round || 1) + '#' + ch.cell) || 1 };
        const id = pool[Math.floor(rng(st) * pool.length)];
        if (!Array.isArray(SH.bargain)) SH.bargain = [];
        SH.bargain.splice(condFind(run) && SH.bargain[0] === condFind(run) ? 1 : 0, 0, id);   // 片況：找回來那張佔第一格，電台那張排它後面
        SH.radio = { cell: ch.cell, id };
        effects.push({ radio: ch.cell, card: id });
        return { ok: true, effects };
      }
      // 櫃檯賣給老闆（第 A 波 5；移出包包只有這一條）：{type:'sell', cardId}。兩位客人之間（canShop）、包包裡；賣完至少留 5 張（'bagMin'）。
      //   一般唱片半價（sellValue：特價箱的照特價算）；老闆送的、種子＝老闆收回 $0，effects 多 reclaim 'gift'｜'seed'，之後不再算送的／種子
      //   （從 run.gifts／run.seeds 拿掉：之後再買回來＝買的，照半價）。賣掉的不回貨架；run.entered 不動（一趟留一張照樣可以留它）
      // 片況：找老闆洗片（兩位客人之間；v15 的一趟，打贏了、還沒拿他的東西的時候也行＝condCanWash）：{type:'wash', ids:[…]}，只收有雜音、還洗得動的，一次可以好幾張。effects 每張一筆 {washed: id, from, to, spend}
      //   錯誤：off｜notNow｜badCount｜notInBag｜clean（還很乾淨）｜spent（洗不動了；老闆欠你一次全部洗好＝run.cond.tk 2 時不會）｜noMoney
      case 'strip': {                                              // v18 移除標籤：找老闆，一張一個價；牆上買的不撕
        if (!canShop(run)) return fail('notNow'); if (!v18Has(run, 'strip')) return fail('off');
        const id = ch.id, p = run.v18.strip.price; if (!stripList(run, content).includes(id)) return fail('badPick'); if (run.money < p) return fail('noMoney');
        run.money -= p; S.spent += p; const k = tagDrop(run, id); x17Stat(run, 'strip'); effects.push({ untag: id, k, spend: p });
        return { ok: true, effects };
      }
      case 'wash': {
        const q = condWashQuote(run, content, ch.ids);
        if (!q.ok) return fail(q.error);
        const own = q.free - (q.tk | 0);
        wcSpend(run, 'wash', q.price); if (own) run.cond.fu = { r: run.round, n: (run.cond.fu && run.cond.fu.r === run.round ? run.cond.fu.n | 0 : 0) + own };   // 洗碟機（relic）：這一輪免費的用掉幾張
        if (q.tk) run.cond.tk = 0;                               // v15：老闆欠的用掉了（一張、或這一次全部洗好；一次就用掉）
        q.list.forEach((x, i) => { condWash(run, x.id); effects.push({ washed: x.id, from: x.from, to: x.to, spend: i < q.free ? 0 : q.each }); });
        return { ok: true, effects };
      }
      case 'sell': {
        const id = ch.cardId, q = sellQuote(run, content, id);
        if (!q.ok) return fail(q.error);
        applySell(run, content, id, q, effects);                  // 第 C 波：一處做完（攤位的「賣一張給他」也走這裡）；撿來的 $400、effects 多 found
        return { ok: true, effects };
      }
      case 'buyRelic': {
        if (!canShop(run)) return fail('notNow');
        if (!SH.relics.includes(ch.relicId) || !relicOk(content, ch.relicId)) return fail('notInStock');
        if (run.relics.includes(ch.relicId)) return fail('owned');
        const price = relicPrice(content, ch.relicId);
        if (price == null) return fail('notInStock');
        let sell = null;
        if (ch.sellRelicId != null) { if (!run.relics.includes(ch.sellRelicId) || (isSlotRelic(content, ch.sellRelicId) && relicFull(run, content, ch.relicId))) return fail('badSell'); sell = ch.sellRelicId; }
        else if (relicFull(run, content, ch.relicId)) return fail('relicsFull');
        if (relicClash(run, content, ch.relicId, sell)) return fail('major');   // v7 C1 換主修：要賣的那件得是身上的主修（畫面沿用「先賣一件」那張單子；relicNeed）
        const earn = sell ? sellValue(content, sell) : 0;
        if (run.money + earn < price) return fail('noMoney');
        if (!relicGive(run, content, ch.relicId, sell).ok) return fail('notInStock');   // 發配件的單一入口（先拿掉賣的那件再放進去）
        if (sell) { run.money += earn; S.earned += earn; S.relicsSold.push(sell); effects.push({ loseRelic: sell, earn }); }
        run.money -= price; S.spent += price;
        SH.relics.splice(SH.relics.indexOf(ch.relicId), 1); S.relicsBought.push(ch.relicId);
        effects.push({ gainRelic: ch.relicId, spend: price });
        return { ok: true, effects };
      }
      // v9 天賦「換一批」（{type:'relicSwap'}；dev/v9/SPEC.md 3-2）：櫃檯的配件整排換一批，不花錢；每輪 n 次（run.swapLeft）。時機照 canShop。
      //   錯誤：'off'（這一趟沒帶這一格）｜'notNow'｜'used'（這一輪換過了）｜'empty'（沒有別的可以換：不扣次數）。effects {relicSwap: 新的一排, from: 原本那一排}
      case 'relicSwap': {
        const W = swapInfo(run, content);
        if (!W.ok) return fail(W.why);
        const from = SH.relics.slice(), next = swapPick(run, content);
        SH.relics = next; run.swapLeft = W.left - 1; talStats(run).swap++;
        effects.push({ relicSwap: next.slice(), from });
        return { ok: true, effects };
      }
      // ---- 第 C 波（SPEC-C §3.3）：今天的攤位、中繼點開局選秀 ----
      // 選組（{type:'stallPick', group: 0|1}）：寄賣領取那站（q 還沒走完）先做完才能選
      case 'stallPick': {
        if (!p || p.type !== 'stall' || p.mode === 'market' || p.pick != null || p.k < p.q.length) return fail('noStallPick');   // 第 I 波 I-3a：市集沒有選組
        if (!Array.isArray(p.groups[ch.group])) return fail('badGroup');
        const X = wcStats(run);
        p.pick = ch.group; wcAdd(X.picked, '_n', 1);
        for (const g of p.groups) for (const k of g) wcAdd(X.offered, k, 1);
        for (const k of p.groups[ch.group]) wcAdd(X.picked, k, 1);
        p.q = p.q.concat(p.groups[ch.group], p.post); p.cur = null;
        stallEnter(run, content);
        return { ok: true, effects };
      }
      // 這一站的動作（{type:'stallAct', act, …}；§4.4 表）：做完一站自動進下一站（pending.cur 換掉；q 走完 pending＝null）
      case 'stallAct': {
        if (!p || p.type !== 'stall' || !p.cur) return fail('noStation');
        const e = stallAct(run, content, ch, effects); if (e) return fail(e);
        return { ok: true, effects };
      }
      // 第 I 波 I-3a 市集：進一攤（{type:'stallEnter', kind}；進攤不扣時段，算命打開就翻第一張）
      case 'stallEnter': {
        if (!p || p.type !== 'stall' || p.mode !== 'market') return fail('noMarket');
        const e = marketEnter(run, content, ch.kind, effects, ch.ans); if (e) return fail(e);   // I-3b：算命攤打開就翻第一張，ans＝翻之前答的心情題
        return { ok: true, effects };
      }
      // 今天不逛了（選組前、選組後、市集裡都能按）：剩下的站每站 +$1,000（錄音室照走、寄賣領取照領）；第 I 波 I-3a 市集＝收攤（剩下時段 ×$300）
      case 'stallLeave': {
        if (!p || p.type !== 'stall') return fail('noStation');
        const n = stallLeave(run, content, effects);
        if (n > 0) effects.push({ cash: n });
        effects.push({ leave: true });
        return { ok: true, effects };
      }
      // 中繼點開局選秀（{type:'draft', cardId}｜{type:'draft', pick}）：撿盤＝撿來的（$400）、進唱片櫃「認識」、可當一趟留一張；升級＝等級 +1、聲望上限 +levelHp、再三選一
      case 'draft': {
        if (!p || p.type !== 'draft' || !p.offer) return fail('noDraft');
        if (ch.pick === 'fac') return fail('bad');                 // 第 D 波棒二：選秀不收本派格（原型 bug：白升一級；CRITIQUE 2.1）
        const of = p.offer;
        if (of.kind === 'card') {
          if (!(of.cards || []).includes(ch.cardId) || !cardOf(content, ch.cardId)) return fail('notOffered');
          if (run.bag.includes(ch.cardId)) return fail('owned');
          run.bag.push(ch.cardId); run.taken++; S.taken.push(ch.cardId); enter(ch.cardId); wcFound(run, ch.cardId);
          effects.push({ gainCard: ch.cardId }); p.ck++;
        } else {
          const o = (of.offer || []).find(x => x && x.pick === ch.pick); if (!o) return fail('notOffered');
          const T = trialCfg(content, run.tier), n = o.n | 0, h = levelHpAt(T, run.level);   // 第 I 波 I-0：Lv1→2 那次照 firstHp（＝gainXp）
          run.level++; run.maxHp += h; run.hp += h;
          if (o.pick === 'atk') run.atk += n; else if (o.pick === 'def') run.def += n; else { run.maxHp += n; run.hp += n; }
          run.picks.push(o.pick); p.cm++;
          effects.push({ level: o.pick, n });
        }
        if (p.ck >= p.k && p.cm >= p.m) { draftDone(run, content); effects.push({ draftDone: run.pos }); }
        else p.offer = draftOffer(run, content);
        return { ok: true, effects };
      }
      // ---- 活店第二階段：切磋（SPEC-H §7.3、§7.5；run.spar；上面 encOffer 那段的狀態機）。每一種都只寫 run.spar／run.stats.spar（不收＝加錢、包包模式收＝主線拿牌記帳）----
      // 開邀請（{type:'encOpen'}）：encOffer 有結果、這一位還沒開過 → run.spar 整筆換成這一位的 offer、stats.spar.offered +1
      case 'encOpen': {
        const of = encOffer(run, content);
        if (!of) return fail('noSpar');
        if (run.spar && run.spar.pos === of.pos && run.spar.round === of.round) return fail('sparDone');
        run.spar = { round: of.round, pos: of.pos, who: of.who, state: 'offer' };
        sparStats(run).offered++;
        effects.push({ spar: 'offer', who: of.who });
        return { ok: true, effects };
      }
      // 來一盤（{type:'encAccept'}）：offer → fighting（畫面先存檔再 encStart；重新整理在打＝作廢）
      case 'encAccept': {
        if (!sparOfferNow(run) || nextStep(run) !== 'fight') return fail('noSparOffer');
        if (lineupOn(run) && luRound(run) && run.lineupDue) return fail('lineupDue');   // 第 I 波 I-2（合併後修正）：還沒挑上場（換輪、上場那張賣掉）＝先挑：切磋用這一輪上場那幾張（SPEC-I §5.6），不是整個包包
        run.spar.state = 'fighting'; sparStats(run).accepted++;
        effects.push({ spar: 'fighting', who: run.spar.who });
        return { ok: true, effects };
      }
      // 改天（{type:'encDecline'}）／30 秒沒理他（{type:'encDecline', lapse:true}）：offer → declined｜lapsed
      case 'encDecline': {
        const S = run.spar;
        if (!S || S.state !== 'offer') return fail('noSparOffer');
        S.state = ch.lapse ? 'lapsed' : 'declined';
        effects.push({ spar: S.state, who: S.who });
        return { ok: true, effects };
      }
      // 收這張（{type:'encTake', id}；cardId 也收）：打贏、還沒收／拿錢、是那三張之一。唱片櫃模式（run.spar.mode）＝只記 run.spar.taken（畫面 shelfOwn(id,'enc')）；
      //   包包模式＝主線同一套拿牌記帳（包包、stats.taken、taken、entered、撿來的 $400 賣回）；不進 drops
      case 'encTake': {
        const S = run.spar, id = ch.id != null ? ch.id : ch.cardId;
        if (!S || S.state !== 'won' || !S.loot) return fail('noSparLoot');
        if (S.taken != null || S.skipped) return fail('sparDone');
        if (run.over || run.duel) return fail('notNow');
        if (!S.loot.cards.includes(id) || !cardOf(content, id)) return fail('notOffered');
        const mode = SPAR_MODES.includes(S.mode) ? S.mode : sparMode(content);
        if (mode === 'bag') {
          if (run.bag.includes(id)) return fail('owned');
          if (bagLimited() && bagFull(run)) return fail('bagFull');
          run.bag.push(id); sparTakenPush(run, id); run.taken++; enter(id); wcFound(run, id); effects.push({ gainCard: id });
        } else effects.push({ shelf: id });
        S.taken = id; sparStats(run).took++;
        return { ok: true, effects };
      }
      // 不收（{type:'encSkip'}）：+C.waveC.loot.skipCash（$200，跟主線戰利品列不收一樣；不乘酬勞天賦 payMul）＝wcEarn(run, 'spar', n)
      case 'encSkip': {
        const S = run.spar;
        if (!S || S.state !== 'won') return fail('noSparLoot');
        if (S.taken != null || S.skipped) return fail('sparDone');
        if (run.over || run.duel) return fail('notNow');
        const n = wcCfg(content).loot.skipCash | 0;
        wcEarn(run, 'spar', n); S.skipped = true; sparStats(run).cash += n;
        effects.push({ cash: n });
        return { ok: true, effects };
      }
    }
    return fail('badChoice');
  }
  function sparTakenPush(run, id) { if (!Array.isArray(run.stats.taken)) run.stats.taken = []; run.stats.taken.push(id); }

  // ============================================================================================================================
  // 第 D 波：樂歷（局外成長；scratchpad v5/wave-d SPEC-D §2、§4.1；給畫面的契約 build1/CONTRACT.md）。全部純函式、不碰存檔、不碰 run.rng。
  //   career＝save.career 那包 {key, xp, spent:{id:級}, off, prof:{hall,pearl,heresy}, tree, drawn:[等級], banked, lastGain}；等級、點數都由 xp／spent 算、不存
  //   數字＝content.career（沒給的用 CAREER；careerCfg 逐層合併：物件逐鍵、陣列整個換）
  //   進局：newRun 收 talentArgs(content, career) 給的 {talent, seedMax, relicPick, goldAdd}（applyTalent）；Lv8 前、關樂歷＝{}（或只有錢類 talent）＝逐字現況
  // ============================================================================================================================
  const CAREER = {
    lexp: { pos: 15, streak: 8, record: 30, caps: { gig: 0.25, route: 0.40 }, tierMul: 0.10, lowMul: 2, lowBelow: 10, firstLv: 2 },
    curve: { table: [100, 150, 250, 350, 500, 650, 800], tri: 100, triTo: 10, after: 1000 },
    draw: { every5: 'epic', epicFrom: 10, other: ['rare', 'uncommon'] },
    talentFx: { atk: 1, def: 1, hp: 2, xp: 0.10, plea: 1, money: 500, pay: 0.10, rare: 0.02 },
    talents: [
      { id: 'atk', cat: 'power', cost: [6, 'k'], max: 0, open: 8 }, { id: 'def', cat: 'power', cost: [6, 'k'], max: 0, open: 8 },
      { id: 'hp', cat: 'power', cost: [6, 'k'], max: 0, open: 8 }, { id: 'xp', cat: 'xp', cost: [3, 'k'], max: 2, open: 8 },
      { id: 'plea', cat: 'safe', cost: [15, 'flat'], max: 1, open: 20 },
      { id: 'money', cat: 'money', cost: [1, 'flat'], max: 3, open: 2 }, { id: 'pay', cat: 'money', cost: [1, 'flat'], max: 3, open: 2 },
      { id: 'rare', cat: 'luck', cost: [2, 'flat'], max: 3, open: 8 },
      { id: 'piggy', cat: 'money', cost: [1, 'flat'], max: 3, open: 2, soon: true }, { id: 'reroll', cat: 'luck', cost: [2, 'flat'], max: 3, open: 2, soon: true },
      { id: 'ban', cat: 'luck', cost: [2, 'flat'], max: 3, open: 2, soon: true }, { id: 'intel', cat: 'info', cost: [2, 'k+1'], max: 2, open: 5, soon: true }],
    ladder: [
      { lv: 2, key: 'talents' }, { lv: 3, key: 'bench', lineupBonus: 1, needs: 'lineup' }, { lv: 3, key: 'swap1', tableSwap: 1, needs: 'deck' },
      { lv: 4, key: 'tile6', marketTiles: 6, needs: 'market' }, { lv: 6, key: 'fortune2', fortuneFree: 1, needs: 'market' }, { lv: 7, key: 'dig4', digN: 4, needs: 'market' }, { lv: 8, key: 'power' }, { lv: 10, key: 'relic3', relicPick: 3 }, { lv: 10, key: 'off' },
      { lv: 12, key: 'seed4', seedMax: 4 }, { lv: 15, key: 'gold', goldAdd: 0.01 }, { lv: 20, key: 'plea' },
      { lv: 0, key: 'seed5', soon: true }, { lv: 0, key: 'relicsNew', soon: true }, { lv: 0, key: 'regulars', soon: true }, { lv: 0, key: 'outfit', soon: true }],
    offFrom: 10,
    prof: { stamp: 150, per: 10, lagMul: 2, lagBelow: 0.5, firstStamps: 2, pointFrom: 2,
      auto: [{ lv: 3, key: 'sigil', soon: true }, { lv: 5, key: 'tier3' }, { lv: 7, key: 'giftSwap', soon: true }, { lv: 10, key: 'outfit', soon: true }] }
  };
  const LEXP_ROUTE = ['gig', 'home', 'promo', 'packet', 'demo'];      // 路線五項（C 波 run.lexp 的鍵；base 另算）
  const nonNeg = x => (typeof x === 'number' && isFinite(x) && x > 0) ? Math.floor(x) : 0;
  function careerCfg(content) {
    const s = (content && content.career) || {}, out = {};
    for (const k of Object.keys(CAREER)) out[k] = wcMerge(CAREER[k], s[k]);
    return out;
  }
  function talentDef(content, id) { return careerCfg(content).talents.find(t => t && t.id === id) || null; }
  // 第 k 級要幾點：cost [a,'k']＝a×k、[a,'flat']＝a、[a,'k+1']＝a＋k−1（客人底細 2、3）；沒有這個天賦＝Infinity
  function talentCost(content, id, k) {
    const T = talentDef(content, id); if (!T || !Array.isArray(T.cost)) return Infinity;
    const a = +T.cost[0] || 0, n = Math.max(1, k | 0);
    return T.cost[1] === 'k' ? a * n : T.cost[1] === 'k+1' ? a + n - 1 : a;
  }
  const talentSpent = (content, id, n) => { let s = 0; for (let k = 1; k <= n; k++) s += talentCost(content, id, k); return s; };
  // 等級：Lv n→n+1 要 tri×n（n<triTo），之後每級 after。{level, into＝這一級已經有多少, need＝這一級要多少, total＝累計 xp}
  //   第 I 波 I-0（SPEC-I §7.3 c；店主 11-20「樂歷的成長曲線也要做好 第一輪就要讓玩家升級」）：table＝Lv1…Lv(表長) 每級要的量，表外照舊。
  //   100／150／250／350／500／650／800（每級只增不減、沒有斷崖；合計 2,800＝舊曲線 Lv1–7 → Lv8 戰力天賦開放的 xp 與點數不變，之後 900、1,000…照舊）
  const curveNeed = (V, n) => { const t = V.table; return Array.isArray(t) && n >= 1 && n <= t.length && t[n - 1] > 0 ? +t[n - 1] : n < V.triTo ? V.tri * n : V.after; };
  function careerNeed(content, n) { return curveNeed(careerCfg(content).curve, n | 0); }
  function curveLevel(V, xp) {
    const total = nonNeg(xp), start = Math.max(1, V.triTo | 0, (Array.isArray(V.table) ? V.table.length : 0) + 1);   // start 起每級都是 after（快速路徑）
    let head = 0; for (let n = 1; n < start; n++) head += curveNeed(V, n);
    if (V.after > 0 && total >= head) { const r = total - head; return { level: start + Math.floor(r / V.after), into: r % V.after, need: V.after, total }; }
    let rem = total, level = 1;
    for (let g = 0; g < 10000; g++) { const need = curveNeed(V, level); if (!(need > 0) || rem < need) break; rem -= need; level++; }
    return { level, into: rem, need: curveNeed(V, level), total };
  }
  function careerLevel(content, xp) { return curveLevel(careerCfg(content).curve, xp); }
  // 升到 Lv level 的累計 xp（Lv1＝0、Lv2＝100、Lv10＝4,500、Lv20＝14,500）
  function careerXpAt(content, level) { let s = 0; for (let n = 1; n < Math.max(1, level | 0); n++) s += careerNeed(content, n); return s; }
  // 點數：等級−1 − Σ（spent 每個天賦第 1…n 級的價）
  //   v9 天賦板子開著（talCfg；見下面「v9 天賦」那一段）：只算板子上買的格＋備用說情（TAL_KEEP）；舊的七條不算錢＝點數全數退回（spent 原樣留在存檔裡，關掉開關就照舊）。
  //     這時多回 board（板子花了幾點）、old（舊七條原本花的＝退回來的）。關著＝原本那四個鍵、一個都不多
  function careerPoints(content, career) {
    const c = career || {}, sp = c.spent || {}, level = careerLevel(content, c.xp).level, BK = talCfg(content);
    let spent = 0, old = 0;
    for (const id of Object.keys(sp)) { const n = nonNeg(sp[id]); if (n && talentDef(content, id)) { const x = talentSpent(content, id, n); if (BK && !TAL_KEEP.includes(id)) old += x; else spent += x; } }
    const total = Math.max(0, level - 1);
    if (!BK) return { level, total, spent, left: total - spent };
    const board = boardCost(BK, boardFix(content, c.board, BK));
    return { level, total, spent: spent + board, left: total - spent - board, board, old };
  }
  function talentOpen(content, id, level) { const T = talentDef(content, id); return !!T && !T.soon && (level | 0) >= (T.open | 0); }
  const careerCopy = c => { c = c && typeof c === 'object' ? c : {}; return Object.assign({}, c, { spent: Object.assign({}, c.spent || {}) }); };
  // 點一級／退一級／全部重配：回新物件（不改傳進來的）；錯誤 'locked'（還沒開、之後開放、沒有這個天賦）｜'max'｜'points'｜'none'（沒點過）
  //   v9 天賦板子開著：舊的七條一律 'locked'（不顯示、不套用）；備用說情（TAL_KEEP）照舊買賣。全部重配＝退備用說情＋板子上買的格（本命、履歷留著；舊七條的 spent 不動）
  function talentBuy(content, career, id) {
    if (talOn(content) && !TAL_KEEP.includes(id)) return { ok: false, error: 'locked' };
    const T = talentDef(content, id); if (!T || T.soon) return { ok: false, error: 'locked' };
    const P = careerPoints(content, career);
    if (P.level < (T.open | 0)) return { ok: false, error: 'locked' };
    const k = nonNeg(((career && career.spent) || {})[id]);
    if (T.max > 0 && k >= T.max) return { ok: false, error: 'max' };
    if (P.left < talentCost(content, id, k + 1)) return { ok: false, error: 'points' };
    const c = careerCopy(career); c.spent[id] = k + 1;
    return { ok: true, career: c };
  }
  function talentSell(content, career, id) {
    if (talOn(content) && !TAL_KEEP.includes(id)) return { ok: false, error: 'locked' };
    const k = nonNeg(((career && career.spent) || {})[id]); if (!k) return { ok: false, error: 'none' };
    const c = careerCopy(career); if (k > 1) c.spent[id] = k - 1; else delete c.spent[id];
    return { ok: true, career: c };
  }
  function careerRespec(content, career) {
    const c = careerCopy(career), BK = talCfg(content);
    if (!BK) { c.spent = {}; return { ok: true, career: c }; }
    for (const id of TAL_KEEP) delete c.spent[id];
    c.board = Object.assign(boardFix(content, c.board, BK), { own: {}, on: {} });
    return { ok: true, career: c };
  }
  // newRun 的樂歷參數：{talent:{id:級}（開了的、非 0）, seedMax, relicPick, goldAdd}（沒有的鍵不給）。off＝{}（關掉樂歷＝新帳號的難度）
  //   v9 天賦板子開著：舊的七條不給（talent 只剩備用說情）；多回 board＝{fav, find, kit…}（boardArgs；板子是空的＝不給這個鍵）。
  //     opt.owned＝唱片櫃擁有的（函式｜陣列｜Set｜{id: 值}；本命那一箱要擁有至少一張）；沒給＝畫面 setCtx 給的 owned；兩個都沒有（sim、單元測試）＝不檢查擁有
  //     opt.v9＝這一趟要給 newRun 的 o.v9（網址 ?v9=…；沒給、null＝照 content）：這一趟的快照不會有板子（?v9=0、只開 duel、天賦那一塊一排都不成立）
  //       ＝這一趟照改版前的規則：舊七條照給（存檔裡的 spent 沒動過）、不給 board。content 的板子關著＝本來就是舊七條，opt.v9 怎麼給都一樣
  function talentArgs(content, career, opt) {
    const c = career || {}; if (c.off) return {};
    const K = careerCfg(content), lv = careerLevel(content, c.xp).level, out = {}, t = {};
    const BK = talCfg(content) && (!opt || opt.v9 == null || (V => !!(V && V.tal && talShape(V.tal, content)))(v9Of(content, { v9: opt.v9 })));   // 這一趟用板子（＝舊七條不給）
    for (const T of K.talents) {
      if (!T || T.soon || lv < (T.open | 0)) continue;
      if (BK && !TAL_KEEP.includes(T.id)) continue;
      let k = nonNeg((c.spent || {})[T.id]); if (T.max > 0) k = Math.min(k, T.max);
      if (k) t[T.id] = k;
    }
    if (Object.keys(t).length) out.talent = t;
    for (const L of K.ladder) {
      if (!L || L.soon || !(L.lv > 0) || lv < L.lv) continue;
      if (L.seedMax > 0) out.seedMax = Math.max(out.seedMax | 0, L.seedMax | 0);
      if (L.relicPick > 1) out.relicPick = Math.max(out.relicPick | 0, L.relicPick | 0);
      if (L.goldAdd > 0) out.goldAdd = round6((out.goldAdd || 0) + L.goldAdd);
      if (L.lineupBonus > 0 && luCfg(content).on) out.lineupBonus = Math.max(out.lineupBonus | 0, L.lineupBonus | 0);   // 第 I 波 I-2 Lv3：上場制開著才給（newRun o.lineupBonus）
      if (L.tableSwap > 0 && deckLive(content, opt && opt.v9)) out.tableSwap = Math.max(out.tableSwap | 0, L.tableSwap | 0);   // Lv3（整包輪流開著才給）：每場開打換一張台上的唱片（newRun o.tableSwap）
      if (fairOn(content)) for (const k of ['marketTiles', 'fortuneFree', 'digN']) if (L[k] > 0) out[k] = Math.max(out[k] | 0, L[k] | 0);   // 第 I 波 I-3a Lv4／6／7：市集模式才給
    }
    if (BK) { const bd = boardArgs(content, c, opt && opt.owned); if (bd) out.board = bd; }
    return out;
  }
  // 進局（newRun）：品味／底氣直接加；聲望上限＋現有 +2／級；局內經驗 xpMul；備用說情 run.plea；開局錢 +$500／級；酬勞 payMul；稀有率＋階梯 goldAdd；配件 relicPick
  //   全 0 的不寫欄位（run.talent 只記非 0 的級數）
  function applyTalent(run, content, o) {
    const F = careerCfg(content).talentFx, t = o.talent && typeof o.talent === 'object' ? o.talent : {}, k = x => nonNeg(t[x]);
    const tal = {}; for (const x of Object.keys(F)) if (k(x)) tal[x] = k(x);
    if (k('atk')) run.atk += k('atk') * F.atk;
    if (k('def')) run.def += k('def') * F.def;
    if (k('hp')) { const n = k('hp') * F.hp; run.maxHp += n; run.hp += n; run.hpIn = run.hp; }
    if (k('xp')) run.xpMul = round6(1 + k('xp') * F.xp);
    if (k('plea')) run.plea = k('plea') * F.plea;
    if (k('money')) run.money += k('money') * F.money;
    if (k('pay')) run.payMul = round6(1 + k('pay') * F.pay);
    const ga = round6((+o.goldAdd > 0 ? +o.goldAdd : 0) + k('rare') * F.rare);
    if (ga > 0) run.goldAdd = ga;
    if (nonNeg(o.relicPick) > 1) run.relicPick = nonNeg(o.relicPick);
    if (Object.keys(tal).length) run.talent = tal;
    return run;
  }
  // 一趟拿多少樂歷（SPEC-D §2.1）：sum＝runSummary(run)；o.best＝這一趟開局前的最遠紀錄（r.farBefore）、o.tier＝試煉階級
  //   第 I 波 I-0（SPEC-I §7.3 a）：o.first＝新帳號第一趟（save.runs 還沒有任何一趟）→ total＝max(原本, 升到 Lv firstLv 的累計)，回 first＝補了幾點（0＝沒補）；
  //   o.lowMul（數字 ≥1）＝覆寫新手倍率（careerLive 傳 1：細條不乘 ×2）
  //   total＝round((base＋record＋route) × mul)；mul＝(1＋tierMul×tier) × low
  //   base＝pos×實際打過的位數（fought＝reached − from ＋ 1；o.open＝放棄時站著的那一位還沒打完 → 少算那一位）＋streak×最多連贏
  //   low＝新手補貼 lowMul：只給「這一趟沒走到第 lowBelow 位、帳號也還沒走到過（o.best < lowBelow）、不是放棄（o.quit）」的那一趟
  //     （棒一審查：只看這一趟會被拿來刷——打 8 場就放棄、或故意輸在第 9 位，每場樂歷是正常打的 2 倍以上）
  //   route＝min(min(gig, ⌊caps.gig×base⌋)＋home＋promo＋packet＋demo, ⌊caps.route×base⌋)；cut＝五項原值 − route（「路線樂歷已到上限」）
  function careerGain(content, sum, o) {
    sum = sum || {}; o = o || {};
    const X = careerCfg(content).lexp, L = sum.lexp || {}, from = sum.from > 1 ? sum.from | 0 : 1, reached = sum.reached | 0;
    const fought = sum.reached != null ? Math.max(0, reached - from + 1 - (o.open ? 1 : 0)) : null;
    const base = fought != null ? X.pos * fought + X.streak * nonNeg(sum.bestStreak) : nonNeg(L.base);
    const best = nonNeg(o.best), record = best > 0 && reached > best ? X.record | 0 : 0, below = X.lowBelow | 0;
    const parts = {}; for (const k of LEXP_ROUTE) parts[k] = nonNeg(L[k]);
    const raw = LEXP_ROUTE.reduce((t, k) => t + parts[k], 0);
    const route = Math.min(Math.min(parts.gig, Math.floor(X.caps.gig * base)) + raw - parts.gig, Math.floor(X.caps.route * base));
    const tier = nonNeg(o.tier), tierMul = round6(1 + X.tierMul * tier);
    const low = typeof o.lowMul === 'number' && o.lowMul >= 1 ? +o.lowMul : X.lowMul > 1 && !o.quit && reached < below && best < below ? +X.lowMul : 1, mul = round6(tierMul * low);
    const raw0 = Math.round((base + record + route) * mul), first = o.first && X.firstLv > 1 ? Math.max(0, careerXpAt(content, X.firstLv) - raw0) : 0;
    return { base, fought, record, route, cut: raw - route, mul, tierMul, low, tier, total: raw0 + first, first, parts };
  }
  // 一趟裡就看得到（SPEC-I §7.3 b；只顯示、不入帳，入帳照舊在一趟結束）：o＝{best（r.farBefore）, tier（沒給＝run.tier）, xp（save.career.xp，開局時的）}
  //   n＝這一趟到現在至少拿多少（careerGain、lowMul 1＝不乘新手 ×2、沒有第一趟保底 → 只會越來越多）；level／into／need＝careerLevel(xp＋n)（細條的進度條）；
  //   from＝開局等級、up＝跨了幾級（畫面：比上次畫的等級大＝細條金色閃「Lv{n}！」）
  //   I-0 審查：站著的這一位還沒打（攤位時 run.pos 已經是下一位）就不算那一位（open＝!posFought，＝ui careerRecord 放棄的算法）→ n＝現在放棄也拿得到的下限，
  //   「至少」與跨級的「這一趟結束就能點天賦」放棄也成立；攤位與攤位之間照樣只增不減（打完那一位才多算）
  function careerLive(content, run, o) {
    o = o || {};
    const xp = nonNeg(o.xp), n = careerGain(content, runSummary(run || {}), { best: o.best, tier: o.tier != null ? o.tier : (run && run.tier), lowMul: 1, open: !posFought(run) }).total;
    const L = careerLevel(content, xp + n), from = careerLevel(content, xp).level;
    return { n, from, level: L.level, into: L.into, need: L.need, up: L.level - from };
  }
  // 曲線改了（SPEC-I §7.5；開機跑）：from＝舊曲線（沒有 table）的等級、to＝現在的、missing＝from+1…to 裡 career.drawn 沒有的等級（畫面補抽、吐司「補你 n 級」）。
  //   補抽完 drawn 就有了 → 下次 missing 空（不用旗標）。新曲線每級累計都 ≤ 舊的 → 等級只升不降、點數只多不少
  function careerRecurve(content, career) {
    const c = career || {}, V = careerCfg(content).curve, to = curveLevel(V, c.xp).level;
    const from = Array.isArray(V.table) ? Math.min(to, curveLevel(Object.assign({}, V, { table: null }), c.xp).level) : to;
    const drawn = Array.isArray(c.drawn) ? c.drawn : [], missing = [];
    for (let n = Math.max(2, from + 1); n <= to; n++) if (!drawn.includes(n)) missing.push(n);
    return { from, to, missing };
  }
  // 放棄（重新推門）的那一趟，站著的這一位打完了沒（careerGain 的 o.open＝!posFought）：打贏還在領獎／升級、輸了停在說情選單＝打過；
  //   還沒開打（路線上、中繼點選秀）、對決打到一半＝沒打過
  function posFought(run) {
    const p = run && run.pending;
    return !!(run && (run.over || (p && !p.prologue && p.pos === run.pos && (p.type === 'reward' || p.type === 'level' || p.type === 'retry'))));
  }
  // 這一趟演唱會還能算幾張（照現在的基本樂歷；基本只會變大，所以是下限）：max(0, ⌊(⌊caps.gig×base⌋ − 已算的 gig) / 每張⌋)
  function careerBase(content, run) { const X = careerCfg(content).lexp, from = run.cpFrom > 1 ? run.cpFrom : 1; return X.pos * Math.max(0, (run.pos | 0) - from + 1) + X.streak * nonNeg(run.bestStreak); }
  function gigRoom(run, content) {
    if (!run) return 0;
    const per = wcCfg(content).stall.gig.lexp | 0; if (!(per > 0)) return 0;
    const K = careerCfg(content).lexp.caps, B = careerBase(content, run), L = run.lexp || {};
    let cap = Math.floor(K.gig * B);
    // v143 審查（新牌桌那一趟）：門票自己的上限之外，「逛攤的樂歷」加起來還有一個總上限（careerGain 的 caps.route）：先逛了唱盤、公關片、錄音室，照「還能算 3 張」買滿只多 38～58
    if (v9On(run, 'duel.board')) cap = Math.min(cap, Math.floor(K.route * B) - LEXP_ROUTE.reduce((t, k) => t + (k === 'gig' ? 0 : nonNeg(L[k])), 0));
    return Math.max(0, Math.floor((cap - nonNeg(L.gig)) / per));
  }
  // 解鎖階梯：ladderList＝整條（open＝已開）；ladderAt＝剛好這一級開的（過場卡）；ladderNext＝下一個（標題第二行；沒有＝null）。soon 的不算開、不當下一個
  //   needs:'lineup'（第 I 波 I-2 Lv3 多帶一張替補）＝上場制開著才列（content.lineup.on；?lineup=1 的畫面開機已設好）
  //   needs:'market'（第 I 波 I-3a Lv4 tile6／Lv6 fortune2／Lv7 dig4）＝市集模式才列（content.waveC.stall.mode 'market'；?market=1 的畫面開機已設好）
  //   needs:'deck'（Lv3 swap1「開打可換一張台上的唱片」；店主 2026-12-23）＝整包輪流開著才列；跟 needs:'lineup' 那一格永遠只有一格在
  function ladderList(content, level, v9) { const lv = level | 0; return careerCfg(content).ladder.filter(L => L && !(L.needs === 'lineup' && (!luCfg(content).on || deckLive(content, v9))) && !(L.needs === 'deck' && !deckLive(content, v9)) && !(L.needs === 'market' && !fairOn(content))).map(L => Object.assign({}, L, { open: !L.soon && L.lv > 0 && lv >= L.lv })); }
  function ladderAt(content, level, v9) { return ladderList(content, level, v9).filter(L => !L.soon && L.lv === (level | 0)); }
  function ladderNext(content, level, v9) { return ladderList(content, level, v9).filter(L => !L.soon && L.lv > (level | 0)).sort((a, b) => a.lv - b.lv)[0] || null; }
  // 升級抽盤（SPEC-D §2.2）：Lv(≥epicFrom、每 5 級) 史詩，其他 draw.other 擇一（hash01(key#lv<n>#r)）；從「非頂點、非特價、沒擁有」的那個稀有度裡挑
  //   hash01(key#lv<n>)（key＝save.career.key）；那個稀有度沒有可抽的＝null（跳過、不補）。owned＝函式｜陣列｜{id: 值}
  const DRAW_POOL = typeof WeakMap === 'function' ? new WeakMap() : null;
  function careerDrawPool(content, r) {
    const cards = content.cards || {};
    let M = DRAW_POOL && DRAW_POOL.get(cards);
    if (!M) { M = new Map(); if (DRAW_POOL) DRAW_POOL.set(cards, M); }
    if (M.has(r)) return M.get(r);
    const bg = new Set(bargainIds(content)), aces = new Set(Object.values(content.aces || {}));
    const p = Object.keys(cards).sort().filter(id => canSeed(content, id) && !bg.has(id) && !aces.has(id) && rarity(cards[id]) === r);
    M.set(r, p); return p;
  }
  function careerDrawRarity(content, key, level) {
    const D = careerCfg(content).draw, lv = level | 0;
    if (D.every5 && lv >= (D.epicFrom | 0) && lv % 5 === 0) return D.every5;
    const o = Array.isArray(D.other) ? D.other : [];
    return o.length ? o[Math.floor(hash01(String(key || '') + '#lv' + lv + '#r') * o.length)] : null;
  }
  function careerDraw(content, key, level, owned) {
    const r = careerDrawRarity(content, key, level); if (!r) return null;
    const has = ownedFn(owned), pool = careerDrawPool(content, r).filter(id => !has(id));
    return pool.length ? pool[Math.floor(hash01(String(key || '') + '#lv' + (level | 0)) * pool.length)] : null;
  }
  // 熟練度（SPEC-D §3.6；預設就記）：一章 stamp、per 章一級；profLevel(xp)＝{level: 1＋⌊xp/1500⌋, stamps: 這一級蓋了幾章 0–9, into: 這一章已經有多少, per, stamp}
  const profOf = prof => { const p = {}; for (const t of TIERS) p[t] = nonNeg((prof || {})[t]); return p; };
  function profLevel(content, xp) {
    const P = careerCfg(content).prof, x = nonNeg(xp), lvXp = P.stamp * P.per;
    return { level: 1 + Math.floor(x / lvXp), stamps: Math.floor((x % lvXp) / P.stamp), into: x % P.stamp, per: P.per, stamp: P.stamp };
  }
  // 一趟記熟練：那派 += gain ×（落後 ? lagMul : 1）；落後＝prof[ace] < lagBelow × 最高那派。回 {prof（新物件）, add, lag, stamps（新蓋的章）, levelUps}
  function profGain(content, prof, ace, gain) {
    const P = careerCfg(content).prof, p = profOf(prof);
    if (!TIERS.includes(ace)) return { prof: p, add: 0, lag: false, stamps: 0, levelUps: 0 };
    const mx = Math.max.apply(null, TIERS.map(t => p[t])), lag = p[ace] < P.lagBelow * mx, old = p[ace];
    const add = Math.round(nonNeg(gain) * (lag ? P.lagMul : 1));
    p[ace] = old + add;
    return { prof: p, add, lag, stamps: Math.floor(p[ace] / P.stamp) - Math.floor(old / P.stamp), levelUps: profLevel(content, p[ace]).level - profLevel(content, old).level };
  }
  // 第一次解鎖某派：先蓋 firstStamps 章（那派熟練還是 0 才給；給過或玩過＝不動）
  function profFirst(content, prof, ace) {
    const P = careerCfg(content).prof, p = profOf(prof);
    if (!TIERS.includes(ace) || p[ace] > 0) return { prof: p, add: 0 };
    p[ace] = P.firstStamps * P.stamp;
    return { prof: p, add: p[ace] };
  }
  // C 波 lexpBank 入帳（SPEC-D §2.6；每次開機都跑，畫面負責寫回）：lexpBank 金額鍵全 0＝null
  //   total＝B＋min(min(gig, ⌊0.25B⌋)＋home＋promo＋packet＋demo, ⌊0.40B⌋)（照總額截，比逐趟截寬鬆或一樣 → 下面逐趟分完的餘數 ≥0）
  //   熟練度：save.runs 裡有 ace、lexp、沒有 gain、沒有 banked 的（＝C 版頁面記的、還沒入過帳）照各自的派記（每趟照 §2.1 截、不算破紀錄與倍率），
  //   餘數給 save.lastAce（沒有＝hall）；不套落後 ×2。回 {total, xp, prof, per, runs（這次入帳的 save.runs 索引：畫面標 banked:1）, from, to, first}
  function lexpCapped(content, L) {
    const X = careerCfg(content).lexp, B = nonNeg(L && L.base), v = k => nonNeg(L && L[k]);
    const route = Math.min(Math.min(v('gig'), Math.floor(X.caps.gig * B)) + v('home') + v('promo') + v('packet') + v('demo'), Math.floor(X.caps.route * B));
    return { base: B, route, total: B + route };
  }
  function careerDeposit(content, save) {
    const LB = (save && save.lexpBank) || {};
    if (!['base'].concat(LEXP_ROUTE).some(k => nonNeg(LB[k]) > 0)) return null;
    const c = (save && save.career) || {}, xp0 = nonNeg(c.xp), total = lexpCapped(content, LB).total;
    const per = profOf(null), runs = [];
    let used = 0;
    (Array.isArray(save.runs) ? save.runs : []).forEach((r, k) => {
      if (!r || typeof r !== 'object' || !TIERS.includes(r.ace) || !r.lexp || typeof r.lexp !== 'object' || r.gain || r.banked) return;
      const g = Math.max(0, Math.min(lexpCapped(content, r.lexp).total, total - used));
      per[r.ace] += g; used += g; runs.push(k);
    });
    per[TIERS.includes(save.lastAce) ? save.lastAce : 'hall'] += total - used;
    const prof = profOf(c.prof); for (const t of TIERS) prof[t] += per[t];
    return { total, xp: xp0 + total, prof, per, runs, from: careerLevel(content, xp0).level, to: careerLevel(content, xp0 + total).level, first: !c.banked };
  }
  // 讀檔整理 save.career（ui loadSave 用；回新物件）：型別、非負整數；spent 的 id 不在 talents／之後開放的丟掉、超過上限的截掉，點數不夠＝全部退回；
  //   prof 三派、tree 三派（{node: 級}）、drawn（升過級抽過盤的等級，>1 的整數、不重複、遞增）、got（升級抽到的盤 id：卡池裡有的、不重複；
  //   退版到 C 版頁面會把唱片櫃 src 'lexp' 洗成 'gift'，回 D 版時 ui 照這張單補回來）；其他鍵照留
  function careerFix(content, career) {
    const c = career && typeof career === 'object' && !Array.isArray(career) ? career : {};
    const K = careerCfg(content), out = Object.assign({}, c, {
      key: typeof c.key === 'string' ? c.key : '', xp: nonNeg(c.xp), spent: {}, off: !!c.off, prof: profOf(c.prof), tree: {}, drawn: [], banked: !!c.banked,
      lastGain: c.lastGain && typeof c.lastGain === 'object' && !Array.isArray(c.lastGain) ? c.lastGain : null });
    for (const T of K.talents) {
      if (!T || T.soon) continue;
      let k = nonNeg((c.spent || {})[T.id]); if (T.max > 0) k = Math.min(k, T.max);
      if (k) out.spent[T.id] = k;
    }
    // v9 天賦板子（NOTES-TAL；SPEC 3-3）：關著＝照舊（點數不夠＝全部退回；存檔一個鍵都不多，原本有 board 的照留不碰）。
    //   開著＝補 board 鍵並整理（boardFix：不認得的格丟掉、開著沒買的清空、本命指到不存在的箱清空）；舊七條的 spent 原樣留著、不算錢（＝點數退回；重複讀檔結果一樣）。
    //   點數不夠：備用說情單獨算（它自己付得起就留著；付不起才退），板子上買的格付不起剩下的點數＝板子整份退回（本命、履歷留著）
    const BK = talCfg(content);
    if (!BK) { if (careerPoints(content, out).left < 0) out.spent = {}; }
    else {
      out.board = boardFix(content, c.board, BK);
      const total = Math.max(0, careerLevel(content, out.xp).level - 1);
      let keep = 0; for (const id of TAL_KEEP) if (out.spent[id]) keep += talentSpent(content, id, out.spent[id]);
      if (keep > total) { for (const id of TAL_KEEP) delete out.spent[id]; keep = 0; }
      if (boardCost(BK, out.board) > total - keep) { out.board.own = {}; out.board.on = {}; }
    }
    for (const t of TIERS) out.tree[t] = treeFixOne(content, t, (c.tree || {})[t], out.prof[t]);   // 第 D 波棒三：派樹照 content 驗（不認得／之後開放的丟掉、截上限、前置、點數不夠＝這派全退）
    out.drawn = uniq((Array.isArray(c.drawn) ? c.drawn : []).filter(x => Number.isInteger(x) && x > 1)).sort((a, b) => a - b);
    out.got = uniq((Array.isArray(c.got) ? c.got : []).filter(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(content.cards || {}, id)));
    return out;
  }

  // ============================================================================================================================
  // v9 天賦：本命與一排一排的板子（dev/v9/SPEC.md 第 3 節；施工筆記 dev/v9/build/NOTES-TAL.md）。這一批（甲）＝不碰對決的六格。
  //   設定＝content C.v9.tal：rules（一格一條；fav＝本命那一排）、bins（可以當本命的箱）、rows（由上到下；{id, open＝樂歷幾級開, fav＝要先挑本命, nodes}）、
  //     nodes（{格: {cost, n＝玩家看得到的那個數字, …}}）、ui（只給畫面，不進快照）。板子開著＝C.v9.on 而且至少一排成立（talCfg 不是 null）。
  //   存檔＝save.career.board { fav: 箱｜null, own: {格: true}, on: {排: 格}, best: {箱: 最遠走到第幾位} }（careerFix 在板子開著時才補這個鍵）。
  //   四條規矩（SPEC 3-1）：每排一趟只開一個（on[排]）；買了直接在用（boardBuy）；換哪一個不用錢（boardUse）；全部重配免費（careerRespec）；
  //     改了下一趟開局才算（newRun 把 o.board 拍進 run.v9.tal.board，之後只讀快照，不回頭讀存檔與 content）。
  //     沒挑本命＝fav:true 的那幾排不能買、不套用；其他排照常。本命只能挑擁有過的箱（owned＝畫面給；沒給＝setCtx 的 owned；引擎不碰唱片櫃）。
  //   舊的七條天賦：板子開著時 talentArgs 不給、talentBuy／talentSell 回 'locked'、careerPoints 不算它們的錢（＝點數全數退回）。備用說情（TAL_KEEP）原樣、單獨算。
  //   這一趟＝run.v9.tal.board { fav?, find?, kit? }：只放真的生效的；空的＝不寫這個鍵＝run 一個欄位都不多＝跟沒有樂歷的一趟逐位元相同。
  //     每一個掛法第一行都先問 talHas(run, 格)（沒有快照、沒帶那一格＝false＝原本那一行）。新的抽選一律 hash01（鍵尾帶 #fav／#swap），原本的全部抽完才另外抽。
  //   六格掛在哪：本命＝favHit（畫面標「本」字）；老闆幫你留＝drawLot／shelve；多看一張＝favLoot（finishFight 在 lootRow 之後叫；lootRow 不動）；盲選有底＝v8BlindPick；預支＝talStart；換一批＝choose 'relicSwap'（swapPick）。
  //   全部純函式（回新物件、不改傳進來的 career）、不碰存檔、不取任何亂數。
  // ============================================================================================================================
  const TAL_KEEP = ['plea'];                                           // 板子開著時還照舊的舊天賦（備用說情）
  const TAL_NODES = ['keep', 'peek', 'blind', 'cash', 'swap'];        // 引擎有掛法的格（check-content：content 的 nodes 只准這幾格；下一批加格要加在這裡）
  // 一塊設定 → { rows: [{id, open, fav, nodes: [格…]}], nodes, bins }｜null（一排都不成立）。T＝content 的 C.v9.tal 或這一趟的快照 run.v9.tal（同一個形狀；快照的 rules 只有開著的）。
  //   本命那一排（id 'fav'）：規則 fav 開著而且至少一個箱認得（V8_ASK_BINS 裡、C.bins 有中文名字）才成立。要本命的排：本命那一排要成立而且排在它前面。
  //   其他排：留下規則開著、nodes 裡有設定的格；一格都不剩＝這一排不成立（不畫）
  function talShape(T, content) {
    if (!isPlain(T) || !isPlain(T.rules)) return null;
    const on = k => T.rules[k] === true, N = isPlain(T.nodes) ? T.nodes : {}, B = (content && content.bins) || {};
    const bins = on('fav') ? (Array.isArray(T.bins) ? T.bins : []).filter((b, k, a) => typeof b === 'string' && a.indexOf(b) === k && V8_ASK_BINS.includes(b) && isPlain(B[b]) && typeof B[b].zh === 'string' && !!B[b].zh) : [];
    const rows = [];
    for (const R of Array.isArray(T.rows) ? T.rows : []) {
      if (!isPlain(R) || typeof R.id !== 'string' || !R.id || rows.some(x => x.id === R.id)) continue;
      const open = Math.max(1, R.open | 0);
      if (R.id === 'fav') { if (bins.length) rows.push({ id: 'fav', open, fav: false, nodes: [] }); continue; }
      if (R.fav === true && !rows.some(x => x.id === 'fav')) continue;
      const nodes = (Array.isArray(R.nodes) ? R.nodes : []).filter((id, k, a) => typeof id === 'string' && a.indexOf(id) === k && on(id) && isPlain(N[id]) && !rows.some(x => x.nodes.includes(id)));
      if (nodes.length) rows.push({ id: R.id, open, fav: R.fav === true, nodes });
    }
    return rows.length ? { rows, nodes: N, bins } : null;
  }
  function talCfg(content) { const V = content && content.v9; return isPlain(V) && V.on === true ? talShape(V.tal, content) : null; }
  function talOn(content) { return !!talCfg(content); }
  // 每張唱片屬於哪一個曲風箱（v8BinWord：盲選紙上第二個詞那一套；王牌、頂點卡一律不算；寫不出曲風箱的＝不屬於任何箱）。快取在 content.cards 上（bins／aces 換了重算）
  //   回 { of: {id: 箱}, by: {箱: [id…（排序過）]} }
  const FAV_IX = typeof WeakMap === 'function' ? new WeakMap() : null;
  function favIndex(content) {
    const cards = (content && content.cards) || {}, bins = (content && content.bins) || null, ac = (content && content.aces) || null;
    const hit = FAV_IX && !API._noCache ? FAV_IX.get(cards) : null;
    if (hit && hit.bins === bins && hit.ac === ac) return hit;
    const aces = new Set(Object.values(ac || {})), of = {}, by = {};
    for (const id of Object.keys(cards).sort()) {
      const c = cards[id]; if (!c || c.tier || aces.has(id)) continue;
      const w = v8BinWord(content, c); if (!w || !w.bin) continue;
      of[id] = w.bin; (by[w.bin] || (by[w.bin] = [])).push(id);
    }
    const E = { bins, ac, of, by };
    if (FAV_IX) FAV_IX.set(cards, E);
    return E;
  }
  function favBinOf(content, id) { const of = favIndex(content).of; return Object.prototype.hasOwnProperty.call(of, id) ? of[id] : null; }
  // 一個池子（wcPool／v8BlindPool 快取的那個陣列；id 排序）裡某一箱的本命唱片。記在池子陣列上（favIndex 換了重算）
  const FAV_POOL = typeof WeakMap === 'function' ? new WeakMap() : null;
  function favPool(content, pool, bin) {
    const IX = favIndex(content);
    let M = FAV_POOL && !API._noCache ? FAV_POOL.get(pool) : null;
    if (!M || M.ix !== IX) { M = { ix: IX, by: new Map() }; if (FAV_POOL) FAV_POOL.set(pool, M); }
    if (!M.by.has(bin)) M.by.set(bin, pool.filter(c => IX.of[c.id] === bin));
    return M.by.get(bin);
  }
  // 從一個池子挑一張這一趟的本命唱片（「多看一張」「盲選有底」共用；回 id｜null）。pool＝那個池子「不設總星下限」的那一份（wcPool(content, 0)／v8BlindPool(content, 0)）。
  //   先在這一位那一級（總星 ≥ th0）裡挑；那一級沒有還能出的本命唱片＝往下一級找，找到為止（小箱在深處沒有那麼高星的唱片：第 13 位起好貨池要 12 星，
  //   13 箱裡有 7 箱一張都沒有；不往下找的話「一定有一包是你的本命」「多一張本命唱片」在小箱就是空話。數字見 NOTES-TAL）。
  //   那一級有的時候＝跟「先篩本命再照原本那條抽法」同一張。skip＝不出的 id（Set）；抽法＝wcPick（hash01(key#id)，不取亂數）
  function favPick(run, content, pool, th0, key, skip) {
    const bin = favBin(run); if (!bin) return null;
    const av = favPool(content, pool, bin).filter(c => !(skip && skip.has(c.id)));
    if (!av.length) return null;
    let top = 0; for (const c of av) { const p = power(c); if (p > top) top = p; }
    const th = Math.min(th0, top);
    return wcPick(av.filter(c => power(c) >= th), key, 1, null)[0] || null;
  }
  // ---- 這一趟（讀快照）----
  //   talBoard(run)＝這一趟帶的板子 {fav?, find?, kit?}｜null；favBin(run)＝這一趟的本命箱｜null；favHit(run, content, id)＝這張是不是本命唱片（畫面標「本」字；王牌、頂點卡不算）；
  //   talHas(run, 格)＝這一趟帶了這一格而且它的規則在快照裡
  function talBoard(run) { const T = run && run.v9 && run.v9.tal; return isPlain(T) && isPlain(T.board) ? T.board : null; }
  function favBin(run) { const b = talBoard(run); return b && typeof b.fav === 'string' && v9On(run, 'tal.fav') ? b.fav : null; }
  function favHit(run, content, id) { const b = favBin(run); return !!b && typeof id === 'string' && favBinOf(content, id) === b; }
  function talHas(run, node) {
    const b = talBoard(run); if (!b || typeof node !== 'string' || !v9On(run, 'tal.' + node)) return false;
    for (const k of Object.keys(b)) if (k !== 'fav' && b[k] === node) return true;
    return false;
  }
  // 計數（sim 量尺用；run.stats.tal，帶了對應的格才會有）：lootRows＝帶「多看一張」打贏幾列、favLoot＝多看了幾張、favLootTake＝收下幾張、swap＝換了幾次
  function talStats(run) { const S = run.stats || (run.stats = {}); return S.tal || (S.tal = { lootRows: 0, favLoot: 0, favLootTake: 0, swap: 0 }); }
  // 開局（newRun；run.v9 已經寫好）：o.board 照這一趟的快照驗（那一排成立、那一格在那一排、規則開著；本命要是認得的箱；要本命的排沒有本命＝不算）。
  //   一格都不成立＝不寫。「預支」：開局的錢 + nodes.cash.n
  function talStart(run, content, o) {
    const T = run.v9 && run.v9.tal, K = talShape(T, content), B = o && isPlain(o.board) ? o.board : null;
    if (!K || !B) return;
    const bd = {};
    for (const R of K.rows) {
      if (R.id === 'fav') { if (typeof B.fav === 'string' && K.bins.includes(B.fav)) bd.fav = B.fav; continue; }
      const id = B[R.id];
      if (typeof id === 'string' && R.nodes.includes(id) && !(R.fav && !bd.fav)) bd[R.id] = id;
    }
    if (!Object.keys(bd).length) return;
    T.board = bd;
    if (talHas(run, 'cash')) run.money += Math.max(0, v9Num(run, 'tal.nodes.cash.n', 0) | 0);
  }
  // ---- 存檔那一包（save.career.board）----
  const talOwned = owned => owned == null ? ctxOwned() : (typeof Set === 'function' && owned instanceof Set) ? (id => owned.has(id)) : ownedFn(owned);
  // 那一箱擁有幾張（王牌、頂點卡不算）
  function favOwnN(content, bin, has) { const L = favIndex(content).by[bin] || []; let n = 0; for (const id of L) if (has(id)) n++; return n; }
  // 讀檔整理板子（回新物件）：不認得的格丟掉、開著沒買的清空、本命指到不存在的箱清空、履歷只留認得的箱／格（正整數）。K＝talCfg(content)（null＝空板子）
  function boardFix(content, board, K) {
    K = K || talCfg(content);
    const b = isPlain(board) ? board : {}, out = { fav: null, own: {}, on: {}, best: {} };
    if (!K) return out;
    const own = isPlain(b.own) ? b.own : {}, on = isPlain(b.on) ? b.on : {}, best = isPlain(b.best) ? b.best : {};
    if (typeof b.fav === 'string' && K.bins.includes(b.fav)) out.fav = b.fav;
    for (const R of K.rows) for (const id of R.nodes) if (own[id] === true) out.own[id] = true;
    for (const R of K.rows) { const id = on[R.id]; if (typeof id === 'string' && R.nodes.includes(id) && out.own[id]) out.on[R.id] = id; }
    for (const k of K.bins.concat(...K.rows.map(R => R.nodes))) { const n = nonNeg(best[k]); if (n) out.best[k] = n; }
    return out;
  }
  const boardCost = (K, b) => Object.keys(b.own).reduce((s, id) => s + Math.max(0, (K.nodes[id] || {}).cost | 0), 0);
  const boardCareer = (career, b) => Object.assign(careerCopy(career), { board: b });
  // 買一格（買了直接在用）：回 {ok:true, career}｜{ok:false, error:'off'（板子沒開）｜'locked'（沒有這一格、等級沒到）｜'fav'（先挑本命）｜'owned'（買過了）｜'points'}
  function boardBuy(content, career, id) {
    const K = talCfg(content); if (!K) return { ok: false, error: 'off' };
    const R = K.rows.find(x => x.nodes.includes(id)); if (!R) return { ok: false, error: 'locked' };
    const P = careerPoints(content, career), b = boardFix(content, (career || {}).board, K);
    if (P.level < R.open) return { ok: false, error: 'locked' };
    if (R.fav && !b.fav) return { ok: false, error: 'fav' };
    if (b.own[id]) return { ok: false, error: 'owned' };
    if (P.left < Math.max(0, K.nodes[id].cost | 0)) return { ok: false, error: 'points' };
    b.own[id] = true; b.on[R.id] = id;
    return { ok: true, career: boardCareer(career, b) };
  }
  // 換這一排用哪一格（不用錢；id null＝這一排先不開）：'off'｜'locked'（沒有這一排／這一格不在這一排）｜'none'（還沒買）
  function boardUse(content, career, row, id) {
    const K = talCfg(content); if (!K) return { ok: false, error: 'off' };
    const R = K.rows.find(x => x.id === row && x.id !== 'fav'); if (!R) return { ok: false, error: 'locked' };
    const b = boardFix(content, (career || {}).board, K);
    if (id == null) delete b.on[R.id];
    else { if (!R.nodes.includes(id)) return { ok: false, error: 'locked' }; if (!b.own[id]) return { ok: false, error: 'none' }; b.on[R.id] = id; }
    return { ok: true, career: boardCareer(career, b) };
  }
  // 挑本命（不花點；bin null＝先不挑）：'off'｜'locked'（本命那一排沒開、等級沒到）｜'badBin'（不是可以挑的箱）｜'notOwned'（唱片櫃那一箱一張都沒擁有）。owned 見 talentArgs
  function boardFav(content, career, bin, owned) {
    const K = talCfg(content); if (!K) return { ok: false, error: 'off' };
    const R = K.rows.find(x => x.id === 'fav'); if (!R || careerLevel(content, (career || {}).xp).level < R.open) return { ok: false, error: 'locked' };
    const b = boardFix(content, (career || {}).board, K);
    if (bin == null) b.fav = null;
    else {
      if (!K.bins.includes(bin)) return { ok: false, error: 'badBin' };
      const has = talOwned(owned); if (has && !(favOwnN(content, bin, has) > 0)) return { ok: false, error: 'notOwned' };
      b.fav = bin;
    }
    return { ok: true, career: boardCareer(career, b) };
  }
  // 下一趟開局帶的板子（newRun 的 o.board；talentArgs 叫）：{ fav?, find?, kit?… }｜null。
  //   關樂歷、點數是負的（careerFix 會清）＝null；等級沒到的排不給；本命那一箱現在一張都沒擁有＝不給（開局時再檢查一次）；要本命的排沒有本命＝不給
  function boardArgs(content, career, owned) {
    const K = talCfg(content), c = career || {};
    if (!K || c.off) return null;
    const P = careerPoints(content, c); if (P.left < 0) return null;
    const b = boardFix(content, c.board, K), has = talOwned(owned), out = {};
    for (const R of K.rows) {
      if (P.level < R.open) continue;
      if (R.id === 'fav') { if (b.fav && (!has || favOwnN(content, b.fav, has) > 0)) out.fav = b.fav; continue; }
      const id = b.on[R.id];
      if (id && !(R.fav && !out.fav)) out[R.id] = id;
    }
    return Object.keys(out).length ? out : null;
  }
  // 板子翻成一排一行的資料（「下一趟」摘要、暫停頁「這一趟我帶了什麼」）：bd＝{fav, find, kit…}（boardArgs 的結果或 talBoard(run)）、K＝talCfg(content) 或這一趟快照的 talShape。
  //   回 [{ row, node｜null, why: null｜'none'（沒開／沒挑）｜'fav'（先挑本命）, bin?, zh?, n? }…]（照 rows 的順序；本命那一排 node＝null、bin＝那一箱）
  function boardSum(content, bd, K) {
    K = K || talCfg(content); if (!K) return [];
    bd = isPlain(bd) ? bd : {};
    const zhOf = b => (b && content && content.bins && content.bins[b] && content.bins[b].zh) || '';
    const fav = typeof bd.fav === 'string' && K.bins.includes(bd.fav) ? bd.fav : null;
    return K.rows.map(R => {
      if (R.id === 'fav') return Object.assign({ row: 'fav', node: null, why: fav ? null : 'none' }, fav ? { bin: fav, zh: zhOf(fav) } : {});
      const id = typeof bd[R.id] === 'string' && R.nodes.includes(bd[R.id]) && !(R.fav && !fav) ? bd[R.id] : null, N = id ? K.nodes[id] : null;
      return Object.assign({ row: R.id, node: id, why: id ? null : R.fav && !fav ? 'fav' : 'none' }, N && typeof N.n === 'number' ? { n: N.n } : {}, id && R.fav ? { bin: fav, zh: zhOf(fav) } : {});
    });
  }
  // 同一份資料寫成句子（字在 content C.v9.tal.ui：sumFav／sumFavNone／sumRow[排]／sum[格]／sumOff／sumNeedFav；{n} 千分位、{bin} 箱的中文名、{row} 排的小標）
  const talFill = (s, o) => typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? String(o[k]) : m)) : '';
  const talNum = n => typeof n === 'number' && isFinite(n) ? String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
  function boardLines(content, bd, K) {
    const V = content && content.v9, U = isPlain(V) && isPlain(V.tal) && isPlain(V.tal.ui) ? V.tal.ui : {};
    const sub = (o, k) => (isPlain(o) && typeof o[k] === 'string' ? o[k] : '');
    return boardSum(content, bd, K).map(L => {
      if (L.row === 'fav') return L.bin ? talFill(U.sumFav, { bin: L.zh }) : (typeof U.sumFavNone === 'string' ? U.sumFavNone : '');
      if (!L.node) return talFill(L.why === 'fav' ? U.sumNeedFav : U.sumOff, { row: sub(U.row, L.row) || L.row });
      const line = talFill(sub(U.sum, L.node), { n: talNum(L.n), bin: L.zh || '' });
      return talFill(sub(U.sumRow, L.row) || '{line}', { line });
    }).filter(Boolean);
  }
  // 這一趟我帶了什麼（暫停頁）：{ board, sum, lines }｜null（這一趟沒帶板子）。數字照這一趟的快照（不是現在的 content）
  function boardRun(run, content) {
    const bd = talBoard(run); if (!bd) return null;
    const K = talShape(run.v9.tal, content);
    return K ? { board: Object.assign({}, bd), sum: boardSum(content, bd, K), lines: boardLines(content, bd, K) } : null;
  }
  // 樂歷頁「天賦」分頁要畫的全部（一排一排、一格一格照設定；沒開的格不會出現）。板子沒開＝null。owned 見 talentArgs（沒有＝不檢查擁有：own＝null、每一箱都能挑）
  //   回 { level, points: {level,total,spent,left,board,old}, refund（舊七條退回來幾點）, fav: 現在挑的箱｜null, favOk（本命成立：挑了、那一排開了、那一箱有擁有）,
  //     rows: [本命那一排 { id:'fav', open（等級到了）, lv, bin, zh, ok, why: null｜'lv'｜'none'｜'own', bins: [{ id, zh, own（擁有幾張｜null）, can（可以挑）, on, best, n（那一箱幾張）, mix: {c,o,h}（最高那一色各幾張）}] }
  //            其他排 { id, open, lv, needFav, on: 在用的格｜null, active（下一趟真的會生效）, why: null｜'lv'｜'fav', nodes: [{ id, cost, n?, own, on, can: null｜'buy'｜'use', why: null｜'lv'｜'fav'｜'points' }] }],
  //     next: 下一趟開局帶的板子｜null（boardArgs）, sum／lines（「下一趟」摘要：boardSum／boardLines）, best: [{ bin, zh, n }…]（履歷：打過的本命箱，照 bins 的順序）,
  //     plea: 備用說情 { own, cost, open（等級到了）, lv, can: null｜'buy' }（沒有這條天賦＝null） }
  function boardView(content, career, owned) {
    const K = talCfg(content); if (!K) return null;
    const c = career || {}, P = careerPoints(content, c), b = boardFix(content, c.board, K), has = talOwned(owned), IX = favIndex(content);
    const zhOf = id => (content.bins[id] && content.bins[id].zh) || '', favRow = K.rows.find(R => R.id === 'fav');
    const ownN = id => (has ? favOwnN(content, id, has) : null);
    const favOk = !!favRow && P.level >= favRow.open && !!b.fav && (!has || ownN(b.fav) > 0);
    const rows = K.rows.map(R => {
      const open = P.level >= R.open;
      if (R.id === 'fav') {
        const bins = K.bins.map(id => { const L = IX.by[id] || [], mix = { c: 0, o: 0, h: 0 }, n = ownN(id); for (const x of L) mix[topAttr(content.cards[x])]++; return { id, zh: zhOf(id), own: n, can: open && (n == null || n > 0), on: b.fav === id, best: b.best[id] | 0, n: L.length, mix }; });
        return { id: 'fav', open, lv: R.open, bin: b.fav, zh: b.fav ? zhOf(b.fav) : '', ok: favOk, why: !open ? 'lv' : !b.fav ? 'none' : !favOk ? 'own' : null, bins };
      }
      const blocked = !open ? 'lv' : R.fav && !favOk ? 'fav' : null, cur = b.on[R.id] || null;
      const nodes = R.nodes.map(id => {
        const N = K.nodes[id], cost = Math.max(0, N.cost | 0), own = !!b.own[id], on = cur === id;
        const why = own ? null : !open ? 'lv' : R.fav && !b.fav ? 'fav' : P.left < cost ? 'points' : null;
        return Object.assign({ id, cost }, typeof N.n === 'number' ? { n: N.n } : {}, { own, on, can: own ? (on ? null : 'use') : why ? null : 'buy', why });
      });
      return { id: R.id, open, lv: R.open, needFav: R.fav, on: cur, active: !blocked && !!cur, why: blocked, nodes };
    });
    const next = boardArgs(content, c, owned), T = talentDef(content, 'plea');
    const pleaK = nonNeg((c.spent || {}).plea), pleaCost = T && !T.soon ? talentCost(content, 'plea', 1) : 0;
    const plea = T && !T.soon && TAL_KEEP.includes('plea') ? { own: pleaK > 0, cost: pleaCost, open: P.level >= (T.open | 0), lv: T.open | 0, can: !pleaK && P.level >= (T.open | 0) && P.left >= pleaCost ? 'buy' : null } : null;
    return { level: P.level, points: P, refund: P.old | 0, fav: b.fav, favOk, rows, next, sum: boardSum(content, next, K), lines: boardLines(content, next, K),
      best: K.bins.filter(id => b.best[id] > 0).map(id => ({ bin: id, zh: zhOf(id), n: b.best[id] })), plea };
  }
  // 履歷（一趟結束，畫面叫；sum＝runSummary(run)）：這一趟有本命＝那一箱的「最遠走到第幾位」取大的。只是紀錄。回 { career（有變＝新物件；沒變＝傳進來那個）, bin, pos, up }
  function boardRecord(content, career, sum) {
    const K = talCfg(content), bd = sum && isPlain(sum.board) ? sum.board : null, pos = nonNeg(sum && sum.reached);
    const bin = K && bd && typeof bd.fav === 'string' && K.bins.includes(bd.fav) ? bd.fav : null;
    if (!bin || !pos) return { career, bin: null, pos: 0, up: false };
    const b = boardFix(content, (career || {}).board, K), up = pos > (b.best[bin] | 0);
    if (up) b.best[bin] = pos;
    return { career: up ? boardCareer(career, b) : career, bin, pos, up };
  }
  // 策略（runPolicy）：配件不只一件可挑（樂歷 Lv10 菁英／藏家三選一）時挑哪件——顏色配件看包包那軸 ≥4 星幾張、防塵套 3、洗碟水 1，同分照給的順序
  function relicScorer(run, content) {
    const axis = {}; for (const a of ATTRS) axis[COLOR_RELIC[a]] = a;
    const bag = (run.bag || []).map(id => cardOf(content, id)).filter(Boolean);
    const gp = g2On(content) && content.gear2.pref ? content.gear2.pref : {};
    return id => axis[id] ? bag.filter(c => star(c, axis[id]) >= 4).length : id === 'dustcover' ? 3 : id === 'cleaner' ? 1 : gp[id] != null ? gp[id] : 0;
  }
  function relicPref(run, content, ids) {
    const score = relicScorer(run, content);
    let best = ids[0], bs = score(best);
    for (const id of ids.slice(1)) { const s = score(id); if (s > bs) { best = id; bs = s; } }
    return best;
  }

  // 包包強度（策略用；店主 11-16 包包不限張數之後「這張值不值得放進包包」）：每一手從包包抽 5 張手牌（CFG.handSize），
  //   三軸各算「這 5 張裡那軸最大星」的期望值，三軸加總。精確解（不用模擬）：那軸星數由小到大 v1..vN、h＝min(5, N)，
  //   第 k 小的是這手最大的機率＝C(k−1, h−1)／C(N, h)。強牌越多分越高；加一張比手上常見那幾張都弱的牌 → 抽到強牌的機會變小 → 分數掉（稀釋）。
  //   王牌不在包包裡、不算。只給策略用（runPolicy／shopPolicy／thinPolicy／sim），引擎規則不讀它
  const BAG_EPS = 0.005;
  function comb(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; }
  function handMaxEv(vals, h) {
    const v = vals.slice().sort((a, b) => a - b), N = v.length, all = comb(N, h);
    let e = 0;
    for (let k = h; k <= N; k++) e += v[k - 1] * comb(k - 1, h - 1) / all;
    return e;
  }
  //   第 I 波 I-2（SPEC-I §3.7、附錄 Z4 補量那版）：第三個參數 run 上場制（luScore：lineupOn 且 pos ≥ lineupFrom）＝包包是板凳、多一張不稀釋——
  //   每軸前三張加權 1／0.5／0.25（星數用聽膩後的：wornCard）＋夠格（最高星 ≥4）的第 n+1…deadAt 張每張 +depth（要有替手輪換）。沒給 run／關著＝逐字舊算法
  //   v7 A3（run.v7 的 a3 開著）：星數照「壓過的樣子」算（ownCard：包包裡的＝run.plus 的 keep；獎勵候選＝run.pending.kept）；沒開＝逐字舊算法
  function bagScore(content, ids, run) {
    const A3K = !!run && v7On(run, 'a3');
    const cs = (ids || []).map(id => condStar(run, id, ownCard(content, run, id))).filter(Boolean), N = cs.length;   // 片況：背包裡有雜音的照扣過的星算（領獎的 ↑、木箱「至少一張會變強」、自動玩都看這支）；還沒拿到的照原星
    if (!N) return 0;
    if (run && luScore(run) && bagV7On(run)) {                    // v7（S1b）：上場制＝這個包包挑得出來最好的那一組上場的分數（luV7Score；不看這一輪是誰＝三色平均）×3＋替手
      const L = luCfg(content), n = luN(content), ctx = luV7Ctx(run, content, { generic: true });
      const byId = {}; for (const c of cs) byId[c.id] = wearOn(run) && (run.bag || []).includes(c.id) ? wornCard(content, run, c.id) : c;
      const n4 = cs.filter(c => peak(c) >= 4).length;
      return 3 * luV7Best(byId, n, null, ctx).score + (+L.depth || 0) * Math.min(Math.max(0, n4 - n), Math.max(0, (L.deadAt | 0) - n));
    }
    if (run && luScore(run)) {
      const L = luCfg(content), n = luN(content), wr = wearOn(run);
      let sc = 0;
      const ws = wr ? cs.map(c => (A3K && !(run.bag || []).includes(c.id) ? c : wornCard(content, run, c.id))) : cs;
      for (const a of ATTRS) { const v = ws.map(c => star(c, a)).sort((x, y) => y - x); sc += (v[0] || 0) + 0.5 * (v[1] || 0) + 0.25 * (v[2] || 0); }
      const n4 = cs.filter(c => peak(c) >= 4).length;
      return sc + (+L.depth || 0) * Math.min(Math.max(0, n4 - n), Math.max(0, (L.deadAt | 0) - n));
    }
    const h = Math.min(CFG.handSize, N);
    let sum = 0;
    for (const a of ATTRS) sum += handMaxEv(cs.map(c => star(c, a)), h);
    return sum;
  }
  // bagGainer(run, content) -> id => 收這張包包強度漲多少（runPolicy 領獎、shopPolicy 買唱片用；同一個包包連問好幾張，底只算一次）。
  //   v7 上場制（luV7On＋luScore）：先挑出現在最好的那一組上場，候選只試「換進那一組的每一格」取最好（不整組重挑：夠準、快很多），再加替手那一項；其他＝bagScore 相減（逐字舊算法）
  function bagGainer(run, content) {
    const bag = (run && run.bag) || [];
    if (!(run && luScore(run) && bagV7On(run))) { const base = bagScore(content, bag, run); return id => bagScore(content, bag.concat([id]), run) - base; }
    const L = luCfg(content), n = luN(content), ctx = luV7Ctx(run, content, { generic: true }), cs = {};
    for (const id of bag) { const c = ownCard(content, run, id); if (c) cs[id] = wearOn(run) ? wornCard(content, run, id) : c; }
    const B = luV7Best(cs, n, null, ctx), n4 = bag.filter(id => cs[id] && peak(ownCard(content, run, id)) >= 4).length;
    const dep = k => (+L.depth || 0) * Math.min(Math.max(0, k - n), Math.max(0, (L.deadAt | 0) - n));
    const sc = Lx => luV7Score(Lx, ctx) + 1e-4 * Lx.reduce((s, c) => s + power(c), 0), cur = B.ids.map(id => cs[id]);
    return id => {
      const c = ownCard(content, run, id); if (!c || bag.includes(id)) return 0;
      let best = cur.length < n ? sc(cur.concat([c])) : B.score;
      if (cur.length >= n) for (let i = 0; i < cur.length; i++) { const Lx = cur.slice(); Lx[i] = c; const v = sc(Lx); if (v > best) best = v; }
      return 3 * (best - B.score) + dep(n4 + (peak(c) >= 4 ? 1 : 0)) - dep(n4);
    };
  }
  // 收這張（或買這張）包包強度漲多少（負的＝稀釋）；drop＝同時拿掉／賣掉的那張
  function bagGain(run, content, id, drop) {
    const bag = (run && run.bag) || [], next = bag.filter(x => x !== drop);
    if (id != null && !next.includes(id)) next.push(id);
    return bagScore(content, next, run) - bagScore(content, bag, run);
  }
  const LEVEL_MIX = ['atk', 'def', 'atk', 'hp', 'def', 'atk', 'hp', 'def', 'atk', 'hp'];   // variants MIX（X→hp）
  // a reasonable player's choice for whatever the run waits on (sim, __lab autoplay)
  function runPolicy(run, content, o) {
    o = o || {};
    const preferRelic = o.preferRelic !== false;
    const p = run.pending;
    if (!p) {                                                  // 第 I 波 I-2：沒 pending 但要挑上場（沒攤位的換輪、上場那張賣掉）＝lineupPolicy
      if (lineupOn(run) && run.lineupDue && luRound(run) && !run.duel && !run.over) { const P0 = lineupPolicy(run, content); return { type: 'lineup', ids: P0.ids, bench: P0.bench }; }
      return null;
    }
    if (p.type === 'stall' || p.type === 'draft') return cPolicy(run, content, o);   // 第 C 波：攤位、選秀交給 cPolicy
    if (p.type === 'retry') return !p.free && trialCfg(content, run.tier).retryRun ? { type: 'retry', shop: true } : { type: 'retry' };   // v171：畫面上只剩「先回店裡準備」＝試算也先逛再打
    if (p.type === 'level') {                                  // harness MIX：A D A H D A X D A H（X＝引擎沒有「不加」→ 聲望上限）
      const offer = p.offer || [];
      if (o.facPick !== false) {                               // 第 D 波棒二：本派格出了就拿（SPEC-D §3.5；o.facPick false＝不拿）；棒三「挑著學」出兩個＝照 content.factions[派].priority 挑前面的
        const fs = offer.filter(x => x && x.pick === 'fac'), pr = ((facCfg(content) || {})[run.ace] || {}).priority || [], rk = id => { const i = pr.indexOf(id); return i < 0 ? 99 : i; };
        const f = fs.length > 1 ? fs.slice().sort((a, b) => rk(a.id) - rk(b.id))[0] : fs[0];
        if (f) return { type: 'level', pick: 'fac', id: f.id };
      }
      const mix = o.levelMix || LEVEL_MIX, want = mix[(run.picks || []).filter(x => !String(x).startsWith('fac:')).length % mix.length];   // MIX 只數屬性那幾次（本派格不算）
      const pick = (offer.find(x => x.pick === want) || offer[0] || {}).pick;
      return pick ? { type: 'level', pick } : null;
    }
    const cOf = id => (v7On(run, 'a3') ? v7Card(content, run, id) : content.cards[id]);   // v7 A3：獎勵候選看他打出來那個版本（run.pending.kept）
    const pickRelic = () => {
      const left = p.relics.filter(id => !run.relics.includes(id) && !relicClash(run, content, id, null));   // v7 C1：要換主修的不拿
      if (!left.length || relicN(run, content) >= CFG.relicMax) return null;
      return { type: 'relic', relicId: p.prologue ? left[fnv1a32(run.seedKey + '#relic#' + run.runNo) % left.length] : left.length > 1 ? relicPref(run, content, left) : left[0] };
    };
    if (p.need === 'cardOrRelic' && preferRelic) { const r = pickRelic(); if (r) return r; }
    if (!p.cardDone) {
      const order = p.cards.slice().sort((a, b) => peak(cOf(b)) - peak(cOf(a)) || power(cOf(b)) - power(cOf(a)));
      // 包包不限（預設）：挑讓包包強度（bagScore：5 張手牌每軸最大星的期望值加總）漲最多的那張，漲不到 BAG_EPS 就不拿（牌組變大會稀釋）
      if (!bagLimited()) {
        const gainOf = bagGainer(run, content);
        let pick = null, gain = BAG_EPS;
        for (const id of order) { if (run.bag.includes(id)) continue; const g = gainOf(id); if (g > gain) { gain = g; pick = id; } }
        if (pick && isPlain(p.tags) && !p.tags[pick] && v8Pol(run, o)) {   // v8：同分（差 V8_POL.tie 以內）拿帶籤的
          for (const id of order) { if (!p.tags[id] || run.bag.includes(id)) continue; const g = gainOf(id); if (g > BAG_EPS && g >= gain - V8_POL.tie) { pick = id; break; } }
        }
        return pick ? { type: 'take', cardId: pick } : { type: 'skip' };
      }
      // 有上限（--set bagMax=8 對照）：舊規則一字不差——沒滿拿峰值最大的；滿了換掉總星最少那張（不比它強就不拿）
      const best = order[0];
      if (!best) return { type: 'skip' };
      if (!bagFull(run)) return { type: 'take', cardId: best };
      const weakest = run.bag.slice().sort((a, b) => power(cOf(a)) - power(cOf(b)) || peak(cOf(a)) - peak(cOf(b)))[0];
      if (power(cOf(weakest)) >= power(cOf(best))) return { type: 'skip' };
      return { type: 'take', cardId: best, dropId: weakest };
    }
    if (!p.relicDone) return pickRelic() || { type: 'skip' };
    return { type: 'skip' };
  }
  // ---------- v8 策略（第 2 棒；dev/v8/SPEC.md §6 的精神；施工筆記 dev/v8/build/NOTES-E2.md）----------
  //   一律要這一趟有 v8 快照（run.v8）而且 o.v8pol 不是 false（engine.test 對照組用）；v8 關＝一行都不多走（T8）。
  //   委託：買得起就做（買到就交、換籤放上場最常出又沒籤的那張）；盲選：錢夠、扣掉還留得下底（blindKeep）才買；戰利品：同分（差 tie 以內）拿帶籤的；醫生：主力裡沒籤、出最多次的那張整新（扣掉還留得下 reserve）。
  //   出牌不另外寫：會讀的（期望值那幾支）用 preview 算每一步，preview 已經含籤（首版剋中 +2、被剋 +1；近全新被剋 −2、剋中 −1）＝讀得準的手自然出首版、沒把握的出近全新；新手只看提示和星數＝不看籤。
  const V8_POL = { tie: 0.05, blindKeep: 4000, mintV: 0.8, signV: 2 };
  const v8Pol = (run, o) => !!(run && run.v8) && !(o && o.v8pol === false);
  // 這一趟每張出過幾次（主線客人場；finishFight 記在 stats.v8.plays）
  const v8Plays = (run, id) => { const P = run && run.stats && run.stats.v8 && run.stats.v8.plays; return P ? P[id] | 0 : 0; };
  // 換籤／整新放哪張：沒籤的優先 → 現在上場的那幾張優先 → 出過最多次 → 這一輪的主力分數 → id
  function v8TagTarget(run, content, ids) {
    if (!ids || !ids.length) return null;
    const L = new Set(lineupOf(run, content)), mains = luMainsX(run, content), sc = {};
    for (const id of ids) sc[id] = luScoreOf(run, content, id, mains);
    return ids.slice().sort((a, b) => (tagOf(run, a) ? 1 : 0) - (tagOf(run, b) ? 1 : 0) || (L.has(b) ? 1 : 0) - (L.has(a) ? 1 : 0) || v8Plays(run, b) - v8Plays(run, a) || sc[b] - sc[a] || (a < b ? -1 : a > b ? 1 : 0))[0];
  }
  // 委託（shopPolicy 開頭；r＝shopPolicy 的拷貝）：目標在架上、錢夠就買，買到就交（換籤那張＝v8TagTarget）。錢會退＝不用留底
  function v8AskPolicy(r, content) {
    const out = [], go = ch => { if (choose(r, content, ch).ok) { out.push(ch); return true; } return false; };
    if (!v8On(r, 'ask')) return out;
    const W = askView(r, content);
    if (W && W.live && W.state === 'open' && W.onShelf && r.money >= W.price) go({ type: 'buy', key: W.onShelf, cardId: W.id });
    const A = r.ask;
    if (isPlain(A) && A.state === 'got') { const id = v8TagTarget(r, content, askSwapIds(r, content, A.k)); go(Object.assign({ type: 'askGive' }, id ? { cardId: id } : {})); }
    return out;
  }
  // v16 牆上的名盤（shopPolicy 開頭）：錢夠、買完還留得下 keep 就買；背包裡 5 星以上最少的那一種先，一樣多＝剋下一位的那一種
  const WALL_POL = { keep: 1500 };
  function wallPolicy(r, content, T) {
    const out = [];
    for (let guard = 0; guard < 3; guard++) {
      const W = wallOf(r); if (!W || r.money - W.price < WALL_POL.keep) break;
      const bag = r.bag.map(x => ownCard(content, r, x)).filter(Boolean), n = a => bag.filter(c => star(c, a) >= 5).length, at = id => topAttr(cardOf(content, id));
      const x = W.list.filter(y => !y.sold).map((y, i) => ({ id: y.id, a: at(y.id), i })).sort((p, q) => n(p.a) - n(q.a) || (q.a === T) - (p.a === T) || p.i - q.i)[0]; if (!x) break;
      const ch = { type: 'buy', key: WALL_BIN, cardId: x.id }; if (!choose(r, content, ch).ok) break; out.push(ch);
    }
    return out;
  }
  // 盲選（shopPolicy 買完唱片、配件之後）：錢夠、扣掉還留得下 blindKeep 就買
  //   v8.2 S2（NOTES-E4）：兩包挑一包＝照紙上讀得到的詞挑（v8BlindWant：缺的那一色）；不讀拆開前的 id／籤
  function v8BlindPolicy(r, content) {
    const out = [];
    if (!v8On(r, 'blind')) return out;
    const B = blindView(r, content);
    if (!(B && B.can && r.money - B.price >= V8_POL.blindKeep)) return out;
    const ch = { type: 'blindBuy', which: v8BlindWant(r, content, B) };
    if (choose(r, content, ch).ok) out.push(ch);
    return out;
  }
  // 兩包挑哪一包（只看紙上的詞＝blindView 公開的 attr／attr2）：主力五張（mkMains）裡最高那一色是這色的張數少的優先（缺的那一色）→ 包包裡那色的張數少的 → 第一包。
  //   第三個詞改寫成第二高那一色（alt）＝照那個色算（讀得到的就是那個）。只有一包＝0
  function v8BlindWant(r, content, B) {
    const P = (B && B.packs) || []; if (P.length < 2) return 0;
    const mains = mkMains(r, content), top = id => topAttr(ownCard(content, r, id) || cardOf(content, id) || {});
    const cnt = (ids, a) => ids.filter(id => cardOf(content, id) && top(id) === a).length;
    const bag = (r.bag || []).filter(id => !tagAce(r, content, id));
    const sc = x => { const a = x.alt ? x.attr2 : x.attr; return [cnt(mains, a), cnt(bag, a)]; };
    let best = 0, bs = sc(P[0]);
    for (let i = 1; i < P.length; i++) { const s = sc(P[i]); if (s[0] < bs[0] || (s[0] === bs[0] && s[1] < bs[1])) { best = i; bs = s; } }
    return best;
  }
  // 唱片醫生整新哪張（doctorPick 洗、壓都不做的時候）：主力（mkMains）裡沒籤、能整新的，挑上場最常出那張；扣掉還留得下 reserve
  function v8MintPick(run, content, o, reserve, cur) {
    if (!v8Pol(run, o) || !cur || !Array.isArray(cur.mint) || !((cur.mintN | 0) < (cur.mintMax | 0)) || run.money - (cur.mintPrice | 0) < reserve) return null;
    const mains = mkMains(run, content);
    return v8TagTarget(run, content, cur.mint.filter(id => !tagOf(run, id) && mains.includes(id)));
  }
  // 特價箱挑三張（sim 的「三色各一、同色挑峰值大的」）：c、o、h 各挑一張；某色沒有就從剩下的挑峰值大的補
  function bargainPolicy(run, content) {
    if (!canBargainPick(run)) return null;
    const left = shopOf(run).bargain.filter(id => cardOf(content, id) && !run.bag.includes(id));
    const better = (a, b) => peak(cardOf(content, b)) - peak(cardOf(content, a)) || power(cardOf(content, b)) - power(cardOf(content, a));
    const ids = [];
    // 每色（bargainLane）挑峰值大的、同峰值挑總星大的（舊 9 張沒有並列：＝舊的 topAttr 挑法）
    for (const a of ATTRS) { const c = left.filter(id => !ids.includes(id) && bargainLane(cardOf(content, id)) === a).sort(better)[0]; if (c) ids.push(c); }
    for (const id of left.slice().sort(better)) if (ids.length < CFG.bargainPick && !ids.includes(id)) ids.push(id);
    return ids.length === CFG.bargainPick ? { type: 'bargainPick', ids } : null;
  }
  // 兩位客人之間怎麼買（§2.1.6）：'none' 不買；'smart' 看下一位客人的牌單（無限試煉：換牌、加星後，含他帶的王牌）主屬性 M，買 COUNTER_OF[M] 軸 ≥4 星、而且比包包裡該軸最強那張更強的唱片
  //   （包包滿就賣總星最少的那張；老闆送的不能賣，跳過），錢夠且還有空位就買加成 COUNTER_OF[M] 的配件
  //   包包不限（預設，店主 11-16）：同一條挑法，但要再加一個條件「放進包包 bagScore 會漲」（漲不到 BAG_EPS 不買，牌組變大會稀釋）、不用賣；
  //   買完再去櫃檯「瘦身」（o.thin，預設開；thinPolicy＝choose sell）：賣掉每一軸都排不進包包前 5 名的牌（第 A 波起送的、種子也交還），包包剩 5 張就停。
  //   有上限（--set bagMax=8）：舊規則一字不差、不瘦身
  function shopPolicy(run, content, mode, o) {
    if (mode !== 'smart' || !canShop(run)) return [];
    const thin = !(o && o.thin === false), unl = !bagLimited();
    const r = clone(run), out = [];
    const id = r.order[r.idx], E = id && content.enemies[id];
    if (!E) return [];
    const g = guestDef(r, content, id, r.pos);                // 實際的牌（換牌、加星後）＋他帶的王牌（藏家、第 5 位起的一般客人）
    const deck = g.deck.slice();
    if (g.ace) deck.push(g.ace);
    const T = COUNTER_OF[deckMain(deck, E.taste)];
    const v8p = v8Pol(r, o);
    if (v8p) out.push(...v8AskPolicy(r, content));               // v8 委託：先做（錢會退）；目標不進下面一般買的候選
    const askId = v8p && isPlain(r.ask) && r.ask.state === 'open' ? r.ask.id : null;
    if (!(o && o.ev === 'never')) out.push(...evPolicy(r, content, o));      // v16 店裡的小事：先做（有錢進來）
    if (!(o && o.x17 === 'never')) out.push(...x17Policy(r, content, o));     // v17 補給、留下來的人、櫃子、貓
    if (!(o && o.wall === 'never')) out.push(...wallPolicy(r, content, T));   // v16 牆上的名盤：錢夠就先買
    for (let guard = 0; guard < 8; guard++) {
      const bagBest = r.bag.reduce((m, x) => Math.max(m, star(ownCard(content, r, x), T)), 0);
      const cands = [];
      for (const key of Object.keys(r.shop.bins)) for (const cid of r.shop.bins[key]) {
        if (cid === askId) continue;
        if (key === WALL_BIN && wallOn(r)) continue;               // v16 牆上的名盤另外買（wallPolicy）
        const c0 = cardOf(content, cid), c = c0 && ownCard(content, r, cid);   // v7 A3（E3 decks.shopKeep）：看架上那個版本的星數；價錢照原卡
        if (c && star(c, T) >= 4 && (star(c, T) > bagBest || (V7_POL.shop && bagV7On(r) && luScore(r) && v7On(r, 'b2')))) cands.push({ key, cid, c, price: priceOf(content, c0) });   // v7 b2（S1b）：放過要休息，那一軸第二、第三張也有用（要不要買看下面的 bagScore 有沒有漲）
      }
      cands.sort((a, b) => star(b.c, T) - star(a.c, T) || power(b.c) - power(a.c) || a.price - b.price);
      let bought = false;
      const gainOf = unl ? bagGainer(r, content) : null;
      for (const x of cands) {
        const ch = { type: 'buy', key: x.key, cardId: x.cid };
        if (unl && gainOf(x.cid) <= BAG_EPS) continue;
        if (bagFull(r)) {                                       // 有上限而且滿了才要賣（bagMax null／0／負數＝不限，跟 Infinity 一樣不賣）
          ch.sellId = r.bag.filter(x => !isGift(r, content, x) && !isSeed(r, content, x)).sort((a, b) => power(cardOf(content, a)) - power(cardOf(content, b)) || peak(cardOf(content, a)) - peak(cardOf(content, b)))[0];   // 老闆送的不能賣
          if (ch.sellId == null) continue;
        }
        if (choose(r, content, ch).ok) { out.push(ch); bought = true; break; }
      }
      if (!bought) break;
    }
    // v7 C1（主修只能一件）：不再照下一位客人的顏色一件一件收，改挑「包包裡那一色 4 星以上最多」的那件當主修（並列＝剋下一位那色的優先）；已有主修＝不買。c1 沒開＝照舊買剋下一位的那件
    const ridT = 'boost_' + T;
    let rid = ridT;
    if (v7On(r, 'c1')) {
      const bagC = r.bag.map(x => ownCard(content, r, x)).filter(Boolean), cnt = id => bagC.filter(c => star(c, content.relics[id].boost) >= 4).length;
      const ms = majorsOf(r, content).length ? [] : r.shop.relics.filter(id => isMajor(content, id));
      rid = ms.length ? ms.slice().sort((a, b) => cnt(b) - cnt(a) || (b === ridT) - (a === ridT) || (a < b ? -1 : 1))[0] : null;
    }
    if (rid && r.shop.relics.includes(rid) && relicN(r, content) < CFG.relicMax) {
      const ch = { type: 'buyRelic', relicId: rid };
      if (choose(r, content, ch).ok) out.push(ch);
    }
    // v7 C2（櫃檯從整個配件池挑）：這一輪沒買到主修＝再看其他的，挑分數最高的一件（relicScorer；0 分的不買、側袋另算）。一輪最多買一件
    if (v7On(r, 'c2') && !out.some(x => x.type === 'buyRelic')) {
      const sc = relicScorer(r, content), price = id => relicPrice(content, id);
      const left = r.shop.relics.filter(id => !isMajor(content, id) && price(id) != null && price(id) <= r.money && (isSlotRelic(content, id) ? slotOn(r, content) : relicN(r, content) < CFG.relicMax && sc(id) > 0));
      if (left.length) {
        const ch = { type: 'buyRelic', relicId: left.slice().sort((a, b) => sc(b) - sc(a) || (a < b ? -1 : 1))[0] };
        if (choose(r, content, ch).ok) out.push(ch);
      }
    }
    if (v8p) out.push(...v8BlindPolicy(r, content));             // v8 盲選：買完唱片、配件，錢還夠、留得下底才買
    if (unl && thin) for (const ch of thinPolicy(r, content)) if (choose(r, content, ch).ok) out.push(ch);
    return out;
  }
  // 包包瘦身（包包不限之後「拿了賣錢」那一半）：賣掉「在每一軸都排不進包包前 5 名」的牌（deadWeight：每一軸都有至少 5 張別的牌那軸星 ≥ 它
  //   ＝它永遠不會是你手上那軸最好的那張，只會佔掉手牌的格子）。先賣有錢拿的、再交還送的／種子（$0），同一類裡先賣總星最少的，一次一張、重算；
  //   沒有了、包包剩手牌張數（5）、或不能賣（canShop）就停。回傳 [{type:'sell', cardId}…]（照順序做；不改傳進來的 run）
  //   第 I 波 I-2：run 上場制（luScore）＝門檻改成 deadAt 張（要留替手輪換：上場 n＋夠格的替手）
  function deadWeight(content, bag, id, run, own) {
    const cf = own && v7On(own, 'a3') ? x => v7Card(content, own, x) : x => cardOf(content, x);   // own（thinPolicy 給）＝v7 A3 開著的一趟：照壓過的星數比
    const c = cf(id); if (!c) return true;
    const others = bag.filter(x => x !== id).map(cf).filter(Boolean);
    const need = run && luScore(run) ? Math.max(CFG.handSize, luCfg(content).deadAt | 0) : CFG.handSize;
    return ATTRS.every(a => others.filter(o => star(o, a) >= star(c, a)).length >= need);
  }
  //   第 A 波 5（櫃檯賣給老闆）：老闆送的、種子也能交還（$0），一樣看 deadWeight；先賣有錢拿的，再交還 $0 的（同一類裡總星少的先）
  //   第 I 波 I-2：上場制（luScore）不瘦身（包包是板凳，多一張不稀釋；補量原型 thinPolicy 上場制下不賣）
  function thinPolicy(run, content) {
    if (!canShop(run) || luScore(run)) return [];
    const r = clone(run), out = [];
    const free = x => isGift(r, content, x) || isSeed(r, content, x);
    for (const id of (r.sellNext || []).slice()) { if (r.bag.includes(id) && choose(r, content, { type: 'sell', cardId: id }).ok) out.push({ type: 'sell', cardId: id }); }   // cPolicy takeSell：收了就拿去櫃檯賣（只有量測選項會設）
    for (let guard = 0; guard < 60 && r.bag.length > bagKeep(r); guard++) {
      const pick = r.bag.filter(x => deadWeight(content, r.bag, x, undefined, r))
        .sort((a, b) => (free(a) ? 1 : 0) - (free(b) ? 1 : 0) || power(cardOf(content, a)) - power(cardOf(content, b)) || (a < b ? -1 : a > b ? 1 : 0))[0];
      if (pick == null) break;
      const ch = { type: 'sell', cardId: pick };
      if (!choose(r, content, ch).ok) break;
      out.push(ch);
    }
    return out;
  }

  // ============================================================================================================================
  // 玩家策略（§2.1.7）：policies[name](duel, R, mem, content) -> act。只有 oracle 讀 duel.plan／e.hand／e.pile。
  // ============================================================================================================================
  function pubOpts(v) {
    const os = [];
    v.hand.forEach((c, i) => { if (c && !(v.rest && v.rest[i] > 0)) for (const a of ATTRS) os.push({ act: { i, attr: a }, card: c, attr: a, star: star(c, a), ace: false }); });   // v7 B2：休息中的那張不算
    if (v.ace) os.push({ act: { ace: true }, card: v.ace, attr: v.aceAxis, star: v.aceStar != null ? v.aceStar : CFG.aceStar, ace: true });   // 第 I 波：安可回來的 6 星
    return os;
  }
  function pickMax(os) { let b = null; for (const o of os) if (!b || o.star > b.star) b = o; return b; }
  const onAxis = (os, a) => pickMax(os.filter(o => o.attr === a));
  const fallbackR = st => makeRng(((st.rng | 0) ^ 0x9e3779b9) + (st.n | 0));
  // 他各軸星數估計：公開牌單扣掉已亮過的，該軸前三大的平均（四捨五入）。星數讀 view.eDeck（實際、加星後的牌；curve harness core.cjs estStars）
  function estStars(v, content) {
    const left = v.eDeckIds.slice();
    for (const id of v.eThrownIds.concat(v.eCutIds || [])) { const k = left.indexOf(id); if (k >= 0) left.splice(k, 1); }   // v6 第 3 段：拿掉的牌（eCutIds）也不算
    const pub = {}; for (const x of v.eDeck || []) pub[x.id] = x;
    const cards = left.map(id => pub[id] || (content && content.cards && content.cards[id])).filter(Boolean);
    const est = {};
    for (const a of ATTRS) {
      const top = cards.map(c => star(c, a)).sort((x, y) => y - x).slice(0, 3);
      est[a] = top.length ? Math.round(top.reduce((s, x) => s + x, 0) / top.length) : 3;
    }
    return est;
  }
  // 一手的值：扣他的 − 他扣你的（打到 0 為止，溢出不算：harness 的 overkill clip）；這手會分勝負就 ±20
  function valueOf(v, r, terminal) {
    const p2 = v.pHp - r.toP, e2 = v.eHp - r.toE, ahead = playerAhead(p2, v.pMax, e2, v.eMax);
    let val = Math.min(r.toE, Math.max(0, v.eHp)) - Math.min(r.toP, Math.max(0, v.pHp));
    if (p2 <= 0 || e2 <= 0) val += ((p2 <= 0 && e2 <= 0) ? ahead : e2 <= 0) ? 20 : -20;
    else if (terminal) val += ahead ? 20 : -20;
    return val;
  }
  // 期望值一步最佳；同分先取出的那軸星高的（harness tieHigh：都能 KO 時不挑最弱、被 6 星剋不動的那張），再取總星小的（省大牌）
  //   look（v7 S1b 規劃休息；v7RestLook 給、沒給＝逐字舊算法）：(這一步, 這手打完還沒分勝負的機率) → 之後幾手的加分
  // v8（第 2 棒）：簽名剋中＝算你看穿一次（翻面）。會讀的把它算進期望值：王牌已經丟出去、等翻面（state 'wait'）的時候，
  //   簽名那張剋中、他沒倒、而且這手本來就不會成立（v8SignFree）＝多一份「翻面」的價值（give 'again'＝王牌回來＝V8_POL.signV，跟 evPick 王牌成本 2 同一個尺度；其他給一半）。
  //   v8.1 R5（NOTES-E3）：簽名四種條件都吃（encWhen），這裡跟著一般化：不再只看 when 'caught'；另外這手要 ≥ Q.from（頂點卡發動那手下一手起才算）。
  //   沒有 st.pTag（v8 關、沒有籤）＝0＝逐字舊算法
  function v8SignV(st) {
    const Q = st && st.pTag && st.p ? st.p.enc : null;
    if (!Q || Q.state !== 'wait' || (Q.from != null && st.n < Q.from) || !v8On(st, 'tag') || !Object.keys(st.pTag).some(id => tagSign(st.pTag[id]))) return 0;
    return Q.give === 'again' ? V8_POL.signV : V8_POL.signV / 2;
  }
  // 這一手（假設他出 eAttr、結果 r）就算沒有簽名翻面條件也會成立＝簽名沒多給什麼：看穿＝看得出來的唬（lieOf）；連剋兩手＝上一手剋中；聲望低＝打完已經在線下；同色比贏＝簽名那手是剋中、不會同時成立
  function v8SignFree(st, v, r, eAttr) {
    const Q = st.p.enc, P = st.p;
    switch (Q.when) {
      case 'caught': return !!lieOf(v.hint, eAttr);
      case 'combo2': { const pv = P.encPrev; return !!pv && pv.kind === 'counter' && pv.n === st.n - 1 && pv.n >= Q.start; }
      case 'lowhp': { const hp = P.hp - Math.max(0, r.toP | 0); return hp > 0 && hp * 100 <= P.max * ((st.encNum || ENC_NUM).lowPct | 0); }
      default: return false;
    }
  }
  function evPick(st, v, os, dist, aceCost, look) {
    const terminal = v.n >= v.maxRounds || (v.eHandN + v.pile) <= 1, sv = terminal ? 0 : v8SignV(st);
    let best = null, bv = -Infinity, bp = Infinity, bs = -Infinity;
    for (const o of os) {
      let ev = 0, pc = 0;
      for (const d of dist) { if (!d.p) continue; const r = preview(st, o.act, d.side); if (r) { ev += d.p * valueOf(v, r, terminal); if (sv && rTags(r).some(t => tagSign(t.k)) && v.eHp - r.toE > 0 && !v8SignFree(st, v, r, d.side.attr)) ev += d.p * sv; if (look && v.pHp - r.toP > 0 && v.eHp - r.toE > 0) pc += d.p; } }
      if (o.ace && !terminal) ev -= aceCost;
      if (look && !terminal) ev += look(o, pc);
      const pw = power(o.card), ps = o.star;
      if (ev > bv + 1e-9 || (Math.abs(ev - bv) <= 1e-9 && (ps > bs || (ps === bs && pw < bp)))) { best = o; bv = ev; bp = pw; bs = ps; }
    }
    return best;
  }
  // 11-17 讀牌加難：玩家心裡的客人模型 → 他這手出哪色的分布 {c,o,h}（DESIGN §1.2；scratchpad v5/harder proto/protopols.mjs guestDist）
  //   prm＝{q 照實、rho 讀你（上一手有應對才算）、beta 唬人走「剋你剋法」的比例、wMain 半指／不露時「常出」那色的先驗}。
  //   他的計畫色 X：明指＝提示那色；半指／不露＝提示 set 裡、常出那色 wMain、其他平分（沒有常出＝平分）
  //   每個 X：讀你 rho→COUNTER_OF[預測]；其他 (1−rho)：照實 q→X、唬人 (1−q)·beta→BEATS[X]、(1−q)(1−beta)→COUNTER_OF[X]
  function guestDist(v, prm) {
    const h = v.hint || {}, S = v.eSeal || null, rel = v.honesty ? v.honesty.rel : null, main = v.eMain;
    let set = h.set || (ATTRS.includes(h.attr) ? [h.attr] : ATTRS);
    if (S) { const s2 = set.filter(a => a !== S); if (s2.length) set = s2; }   // v6 第 3 段 封色：他不會打算出那色，唬人／讀你落到那色改另一色（同 beginHand）
    const to = (a, k) => S && k === S ? ATTRS.find(x => x !== S && x !== a) : k;
    const w = {}; let tot = 0;
    for (const a of set) { const p0 = main ? (a === main ? prm.wMain : (1 - prm.wMain) / 2) : 1; w[a] = p0; tot += p0; }
    const H = { c: 0, o: 0, h: 0 }, B = { c: 0, o: 0, h: 0 };
    for (const a of set) {
      const wa = tot > 0 ? w[a] / tot : 1 / set.length, rho = rel ? prm.rho || 0 : 0, q = prm.q, b = prm.beta != null ? prm.beta : 1;
      H[a] += wa * (1 - rho) * q; B[to(a, BEATS[a])] += wa * (1 - rho) * (1 - q) * b; B[to(a, COUNTER_OF[a])] += wa * (1 - rho) * (1 - q) * (1 - b);
      if (rel) { const pred = rel === 'counter' ? COUNTER_OF[a] : rel === 'mirror' ? a : BEATS[a], k = to(a, COUNTER_OF[pred]); (k === a ? H : B)[k] += wa * rho; }
    }
    return { c: H.c + B.c, o: H.o + B.o, h: H.h + B.h };
  }
  const distSides = (D, est) => ATTRS.map(a => ({ p: D[a], side: { attr: a, star: est[a], ace: false } }));
  const wMainOf = st => (st.e && st.e.mainBias ? 0.8 : 0.5);               // 常出那色的先驗：出招偏主屬性的位數（第 4 位起）0.8、之前 0.5
  // 照模型挑：會讀的（精確數字）／一般玩家（抓大概）／舊腦袋（以為只有一種唬人、不知道會被讀）
  const PRM = {
    thoughtful: (st, v) => ({ q: v.honesty.qNow != null ? v.honesty.qNow : v.honesty.q, rho: v.honesty.rhoNow || 0, beta: v.honesty.beta, wMain: wMainOf(st) }),
    humanRead: () => ({ q: 0.7, rho: 0.4, beta: 0.7, wMain: 0.7 }),
    oldReader: (st, v) => ({ q: v.honesty.qNow != null ? v.honesty.qNow : v.honesty.q, rho: 0, beta: 1, wMain: wMainOf(st) }),
  };
  // ---- v7 的客人模型（S1a；A2 開著而且看得到色背〔A1〕才用：v7ModelOn）----
  //   舊模型（guestDist／estStars）不知道「手上有才出得了」：三色都算得到機率、星數用整副牌估。評審量到會讀的不知道這條時深度從 33 掉到 18。
  //   v7Dist(st, v, prm) -> {D: 三色機率, A: 其中出王牌的那一份}：照 beginHand 的 A2 分支算——計畫色只在色背上有的顏色裡（封住的不算）；那色有王牌＝照實出王牌；
  //     讀你／唬人要去的顏色手上沒有（要有不是王牌的那色）＝照 held.fb（規則，不是隱藏真值）：other 改去剩下那一色、還是沒有就照實；honest 直接照實。
  //   v7StarDist(v, content) -> {色: [[星, 機率]…]}：他那色會出幾星＝「公開牌單扣掉丟過／被拿掉的、back 是那色、不是王牌」裡抽 n 張（n＝色背上那色幾張）的最大值（不放回抽樣的分布）；
  //     那色的牌全在他手上＝確定值。色背上沒有那色（只有封色角落會出：別的軸）＝估成 ≤3。
  //   v7Sides(Dx, X, SD)：把三色機率攤成 evPick 吃的 [{p, side}]（王牌那一份＝王牌星數；其餘照星數分布）
  const v7ModelOn = (st, v) => v7On(st, 'a2') && Array.isArray(v.eBacks) && v.eBacks.length > 0;
  // v7 S1b 規劃休息（dev/v7/SPEC.md §3：v7readerH「規劃休息」；v7reader 同一套）。上場五張的場（view().rest）才有；回 evPick 的 look，沒有休息表＝null。
  //   想法：現在放過這張，它接下來 rest.n 手都不能出——那幾手「對他每一色，我還出得了的牌裡剋中最多扣多少」會掉多少。
  //   只用公開資訊：他公開牌單裡還沒丟、沒被拿掉的牌（每色幾張、幾星）、你的手牌與休息表；不看他這手真正要出什麼、不看照實率。不取亂數、不改狀態。
  //     他之後出 X 色的機率＝剩下的牌裡色背是 X 的比例；pot[i][X]＝手牌第 i 張用剋 X 那一軸出、對他那色每一張的平均剋中傷害（outcome 的 toE；剋不動＝0；不超過他現在的聲望）。
  //     V(休息表)＝Σ_X P(X)×（沒在休息的牌裡 pot 最大的）；加分＝k×（這手打完還沒分勝負的機率）×（下一手的 V＋g×再下一手的 V）。k、g 見 V7_LOOK（S1b 用同場對照掃過）
  const V7_LOOK = { k: 0.8, g: 0.6 };
  function v7RestLook(st, v, content) {
    if (!Array.isArray(v.rest) || !Array.isArray(v.eBacks) || !(V7_LOOK.k > 0)) return null;
    const n = Math.max(1, v.restN | 0), hand = v.hand, gone = v.eThrownIds.concat(v.eCutIds || []), col = { c: {}, o: {}, h: {} }, cnt = { c: 0, o: 0, h: 0 };
    let tot = 0;
    for (const x of v.eDeck || []) {
      const k = gone.indexOf(x.id); if (k >= 0) { gone.splice(k, 1); continue; }
      const ax = x.tier ? TIER_AXIS[x.tier] || topAttr(x) : null, a = ATTRS.includes(x.back) ? x.back : ax || topAttr(x), ace = !!x.tier && ax === a, key = (ace ? 'A' : '') + (ace ? CFG.aceStar : star(x, a));
      col[a][key] = (col[a][key] | 0) + 1; cnt[a]++; tot++;
    }
    if (tot <= 1) return null;                                      // 他只剩這一張＝沒有下一手
    const cap = Math.max(1, v.eHp | 0);
    const pot = hand.map(c => {
      if (!c) return null; const o = {};
      for (const X of ATTRS) {
        let s = 0;
        if (cnt[X]) for (const key of Object.keys(col[X])) {
          const ace = key[0] === 'A', z = +(ace ? key.slice(1) : key), r = outcome(st, { card: c, attr: COUNTER_OF[X], star: star(c, COUNTER_OF[X]), ace: false }, { card: null, attr: X, star: z, ace }, false);
          if (r.kind === 'counter' && !r.blocked) s += col[X][key] * Math.min(cap, r.toE);
        }
        o[X] = cnt[X] ? s / cnt[X] : 0;
      }
      return o;
    });
    const Vof = rest => { let s = 0; for (const X of ATTRS) { if (!cnt[X]) continue; let m = 0; for (let i = 0; i < hand.length; i++) if (pot[i] && !(rest[i] > 0) && pot[i][X] > m) m = pot[i][X]; s += cnt[X] / tot * m; } return s; };
    return (o, pc) => {
      if (!(pc > 0)) return 0;
      const r1 = restStep(v.rest, hand, o.ace ? null : o.act.i, n).rest, r2 = restStep(r1, hand, null, n).rest;
      return V7_LOOK.k * pc * (Vof(r1) + V7_LOOK.g * Vof(r2));
    };
  }
  //   蓋一張（C.v7.backs.hide；view.eBacks 有 {hid:true} 那一格）：蓋著那張照 v7HidDist（公開牌單裡還沒亮過的配色）一種一種假設、照機率加起來；不讀他手上那張真正是什麼。
  //     bk＝指定色背（假設用；給了就不再攤）。v7StarDist 同：沒給 bk 而有蓋著的＝各假設裡「那色有牌」的那幾種照機率合起來
  function v7Dist(st, v, prm, bk) {
    if (!bk) {
      const H = v7HidDist(v, prm.wMain);
      if (H) {
        const open = v.eBacks.filter(b => b && !b.hid), D = { c: 0, o: 0, h: 0 }, A = { c: 0, o: 0, h: 0 };
        for (const x of H) { const X = v7Dist(st, v, prm, open.concat([{ a: x.a, ace: x.ace }])); for (const a of ATTRS) { D[a] += x.p * X.D[a]; A[a] += x.p * X.A[a]; } }
        return { D, A };
      }
    }
    const backs = bk || v.eBacks, seal = v.eSeal || null, fb = isPlain(st.v7.held) && st.v7.held.fb === 'other' ? 'other' : 'honest';
    const h = v.hint || {}, rel = v.honesty ? v.honesty.rel : null, main = v.eMain;
    if (st.mix) {                                                    // v9 換花樣：同一套規則從公開資訊算（mixPub）；說的那一色手上沒有（封色角落）＝就是那一色
      const X0 = ATTRS.includes(h.attr) ? h.attr : null, G = mixPub(st, v, prm, backs, X0), D = { c: 0, o: 0, h: 0 }, A = { c: 0, o: 0, h: 0 };
      if (!(G.like > 0)) { if (X0) D[X0] = 1; else for (const a of ATTRS) D[a] = 1 / 3; return { D, A }; }
      for (const a of ATTRS) { D[a] = (G.lie[a] + G.honest[a] + G.ace[a]) / G.like; A[a] = G.ace[a] / G.like; }
      return { D, A };
    }
    const S = v7Colors(backs).filter(a => a !== seal), can = a => a !== seal && backs.some(b => b && b.a === a && !b.ace), hasAce = a => backs.some(b => b && b.a === a && b.ace);
    const D = { c: 0, o: 0, h: 0 }, A = { c: 0, o: 0, h: 0 };
    let set = (h.set || (ATTRS.includes(h.attr) ? [h.attr] : ATTRS)).filter(a => S.includes(a));
    if (!set.length) {                                              // 明指的那色他手上沒有（封色角落：出別的軸、照實講）＝就是那色；半指／不露＝手上有的顏色平分
      if (ATTRS.includes(h.attr)) { D[h.attr] = 1; return { D, A }; }
      set = S.length ? S : ATTRS.filter(a => a !== seal);
    }
    const w = {}; let tot = 0;
    for (const a of set) { const p0 = main ? (a === main ? prm.wMain : (1 - prm.wMain) / 2) : 1; w[a] = p0; tot += p0; }
    for (const X of set) {
      const wa = tot > 0 ? w[X] / tot : 1 / set.length;
      if (hasAce(X)) { D[X] += wa; A[X] += wa; continue; }             // 計畫色那色最大的是王牌＝照實出王牌（不唬、不讀）
      const go = (t, p) => { if (!(p > 0)) return; if (t === X || can(t)) { D[t] += p; return; } const o2 = ATTRS.find(a => a !== X && a !== t); D[fb === 'other' && can(o2) ? o2 : X] += p; };
      const rho = rel ? prm.rho || 0 : 0, q = prm.q, b = prm.beta != null ? prm.beta : 1;
      if (rel) go(COUNTER_OF[rel === 'counter' ? COUNTER_OF[X] : rel === 'mirror' ? X : BEATS[X]], wa * rho);
      D[X] += wa * (1 - rho) * q; go(BEATS[X], wa * (1 - rho) * (1 - q) * b); go(COUNTER_OF[X], wa * (1 - rho) * (1 - q) * (1 - b));
    }
    return { D, A };
  }
  function v7StarDist(v, content, bk) {
    if (!bk) {
      const H = v7HidDist(v);
      if (H) {
        const open = v.eBacks.filter(b => b && !b.hid), per = H.map(x => { const b2 = open.concat([{ a: x.a, ace: x.ace }]); return { p: x.p, b2, SD: v7StarDist(v, content, b2) }; }), out = {};
        for (const a of ATTRS) {
          const has = per.filter(x => x.b2.some(b => b.a === a && !b.ace)), use = has.length ? has : per, tot = use.reduce((t, x) => t + x.p, 0), m = new Map();
          for (const x of use) for (const [z, pz] of x.SD[a]) m.set(z, (m.get(z) || 0) + (tot > 0 ? x.p / tot : 1 / use.length) * pz);
          out[a] = [...m.entries()].sort((x, y) => x[0] - y[0]);
        }
        return out;
      }
    }
    const backs = bk || v.eBacks, left = v.eDeckIds.slice();
    for (const id of v.eThrownIds.concat(v.eCutIds || [])) { const k = left.indexOf(id); if (k >= 0) left.splice(k, 1); }
    const pub = {}; for (const x of v.eDeck || []) pub[x.id] = x;
    const cards = left.map(id => pub[id] || (content && content.cards && content.cards[id])).filter(c => c && !c.tier);
    const est = estStars(v, content), out = {};
    for (const a of ATTRS) {
      const n = backs.filter(b => b && b.a === a && !b.ace).length;
      const vals = cards.filter(c => backOf(c) === a).map(c => star(c, a)).sort((x, y) => x - y), N = vals.length;
      if (!n || N < n) { out[a] = [[n ? est[a] : Math.min(est[a], 3), 1]]; continue; }
      const all = comb(N, n), d = []; let prev = 0;
      for (const s of vals.filter((x, i) => i === 0 || x !== vals[i - 1])) { const cum = comb(vals.filter(x => x <= s).length, n) / all; if (cum - prev > 1e-12) d.push([s, cum - prev]); prev = cum; }
      out[a] = d.length ? d : [[est[a], 1]];
    }
    return out;
  }
  function v7Sides(Dx, X, SD) {
    const out = [];
    for (const a of ATTRS) {
      const p = Dx[a]; if (!(p > 0)) continue;
      const fa = X.D[a] > 0 ? Math.min(1, X.A[a] / X.D[a]) : 0;
      if (fa > 0) out.push({ p: p * fa, side: { attr: a, star: CFG.aceStar, ace: true } });
      if (fa < 1) for (const [s, ps] of SD[a]) out.push({ p: p * (1 - fa) * ps, side: { attr: a, star: s, ace: false } });
    }
    return out;
  }
  // 人做得到的那一支（v7readerH）心裡的數字：不讀 qNow／rho／beta（隱藏真值），起點＝一般玩家的抓大概（照實 .7、讀心 .4、剋你剋法 .7、常出 .7）；
  //   記這位客人：這一場到目前為止，他「有得選」（明指、手上有計畫色以外不是王牌的顏色、計畫色那色沒有王牌）的那幾手照實了幾次 → 照實率往看到的修（起點算 4 手的份量）。
  //   每手把「這手他有沒有得選」記在 mem（色背是當下才看得到的）；他出了什麼讀 st.log 的公開欄位（提示、他出的顏色）。不改狀態、不取亂數
  function v7HumanPrm(st, v, mem) {
    const prm = PRM.humanRead();
    if (!v7ModelOn(st, v) || !mem || typeof mem !== 'object') return prm;
    let M = mem.v7h; if (!isPlain(M) || v.n <= 1 || M.id !== st.e.id || M.at > v.n) M = mem.v7h = { id: st.e.id, at: 0, free: {} };
    const backs = v.eBacks.filter(b => b && !b.hid), seal = v.eSeal || null, X = v.hint && v.hint.kind === 'one' ? v.hint.attr : null;
    const freeOf = (bs, x, sl) => !!x && !bs.some(b => b && b.a === x && b.ace) && bs.some(b => b && b.a !== x && b.a !== sl && !b.ace);
    // v7 蓋一張：上一手蓋著的那張現在知道了（這一手翻開的那格 rev；沒有翻開的＝他上一手出的就是它，顏色在 st.log）→ 補記上一手他有沒有得選。都是畫面看得到的
    if (isPlain(M.wait) && M.wait.n === v.n - 1) {
      const r = v.eBacks.find(b => b && b.rev), l = (st.log || []).find(x => x && x.n === v.n - 1), hb = r ? { a: r.a, ace: !!r.ace } : l ? { a: l.eAttr, ace: !!l.eAce } : null;
      if (hb) M.free[v.n - 1] = freeOf(M.wait.open.concat([hb]), M.wait.X, M.wait.seal);
    }
    if (backs.length !== v.eBacks.length) M.wait = { n: v.n, open: backs, X, seal }; else if (M.wait) delete M.wait;
    M.at = v.n;
    M.free[v.n] = freeOf(backs, X, seal);
    let honest = 0, lies = 0;
    for (const l of st.log || []) { if (!l || !M.free[l.n] || (l.hk && l.hk !== 'one')) continue; if (l.eAttr === l.hint) honest++; else lies++; }
    prm.q = (prm.q * 4 + honest) / (4 + honest + lies);
    return prm;
  }
  // 策略心裡的客人模型 → {D: 三色機率, sides(Dx): evPick 吃的分布}。name＝PRM 的鍵或 'v7readerH'。舊規則（沒有色背或 A2 沒開）＝逐字舊算法（guestDist＋estStars）
  function guestModel(name, st, v, content, mem) {
    const prm = name === 'v7readerH' ? v7HumanPrm(st, v, mem) : PRM[name](st, v);
    if (v7ModelOn(st, v)) {
      const H = v7HidDist(v, prm.wMain);
      if (H) {                                                       // v7 蓋一張：蓋著那張一種一種假設（v7HidDist），每種各算「他出哪色、那色幾星」，照機率合成一份（同色同星同是不是王牌的併在一起）
        const open = v.eBacks.filter(b => b && !b.hid), D = { c: 0, o: 0, h: 0 }, M = new Map();
        for (const x of H) {
          const b2 = open.concat([{ a: x.a, ace: x.ace }]), X = v7Dist(st, v, prm, b2), SD = v7StarDist(v, content, b2);
          for (const a of ATTRS) D[a] += x.p * X.D[a];
          for (const s of v7Sides(X.D, X, SD)) { const key = s.side.attr + (s.side.ace ? 'A' : '') + s.side.star, m = M.get(key); if (m) m.p += x.p * s.p; else M.set(key, { p: x.p * s.p, side: s.side }); }
        }
        const mix = [...M.values()];
        return { D, sides: Dx => mix.map(s => ({ p: D[s.side.attr] > 0 ? s.p * (Dx[s.side.attr] || 0) / D[s.side.attr] : 0, side: s.side })).filter(s => s.p > 0) };
      }
      const X = v7Dist(st, v, prm), SD = v7StarDist(v, content); return { D: X.D, sides: Dx => v7Sides(Dx, X, SD) };
    }
    const est = estStars(v, content), D = guestDist(v, prm);
    return { D, sides: Dx => distSides(Dx, est) };
  }
  const reader = name => (st, R, mem, content) => {
    const v = view(st), os = pubOpts(v); if (!os.length) return null;
    if (!v.hint) return pickMax(os).act;
    if (v7ModelOn(st, v)) { const G = guestModel(name, st, v, content, mem); return evPick(st, v, os, G.sides(G.D), 2).act; }   // v7：既有的三支會讀的也知道 A2（看得到色背才知道）
    return evPick(st, v, os, distSides(guestDist(v, PRM[name](st, v)), estStars(v, content)), 2).act;
  };
  // 新手怎麼看提示：明指＝那色；半指＝常出在裡面就常出、否則兩色挑一個；不露＝常出（沒有常出＝看不懂）
  function guessAttr(st, v) {
    const h = v.hint; if (!h) return null;
    if ((h.kind || 'one') === 'one') return h.attr;
    const set = h.set || ATTRS, main = v.eMain;
    if (main && set.includes(main)) return main;
    if (h.kind === 'none') return null;
    return set[Math.floor(fallbackR(st)() * set.length)];
  }
  const policyFns = {
    random: (st, R) => { R = R || fallbackR(st); const acts = legalActions(st); return acts[Math.floor(R() * acts.length)] || null; },
    // 只出最大星：手牌＋王牌裡星最大的那一手（王牌算 7 → 第一手就丟）
    high: st => { const b = pickMax(pubOpts(view(st))); return b ? b.act : null; },
    // 永遠剋提示：只看明指（COUNTER_OF[提示] 軸最大的那張）；半指／不露看不懂＝high；那軸最大 ≤1 星就改 high
    counterHint: st => {
      const v = view(st), os = pubOpts(v); if (!os.length) return null;
      const o = v.hint && v.hint.attr ? onAxis(os, COUNTER_OF[v.hint.attr]) : null;
      return (o && o.star > 1 ? o : pickMax(os)).act;
    },
    // 新手（11-17）：明指就剋它；半指／不露照 guessAttr 猜一色剋；猜不出、那軸 ≤1 星＝high（背對照表的人＝提示一律看得懂＝同一條）
    novice: st => {
      const v = view(st), os = pubOpts(v); if (!os.length) return null;
      const g = guessAttr(st, v), o = g ? onAxis(os, COUNTER_OF[g]) : null;
      return (o && o.star > 1 ? o : pickMax(os)).act;
    },
    // 兩步公式（舊版懂反讀）：上一手你照提示剋（honesty.rel counter）→ 這手出提示同色最大的；否則剋提示（看不懂的提示照新手猜）
    formula: st => {
      const v = view(st), os = pubOpts(v); if (!os.length) return null;
      const g = guessAttr(st, v); if (!g) return pickMax(os).act;
      const two = !!(v.honesty && v.honesty.rel === 'counter');
      const o = onAxis(os, two ? g : COUNTER_OF[g]);
      return (o && o.star > 1 ? o : pickMax(os)).act;
    },
    // 跟提示同色（對照）：只看明指
    mirrorHint: st => { const v = view(st), os = pubOpts(v); if (!os.length) return null; const o = v.hint && v.hint.attr ? onAxis(os, v.hint.attr) : null; return (o || pickMax(os)).act; },
    // 會讀的：知道客人模型的精確數字（qNow 放水後、rhoNow、beta、上一手應對、常出先驗），三色分布算期望值；他各軸星數用公開牌單估；王牌在非最後一手扣 2
    thoughtful: reader('thoughtful'),
    // 一般玩家（11-17 新）：同上，但數字抓大概（照實 .7、讀心 .4、剋你剋法 .7、常出 .7）
    humanRead: reader('humanRead'),
    // 舊腦袋（11-17 新，sim 對照＝店主第一次玩新版）：會算照實機率，但以為只有一種唬人（BEATS[提示]）、不知道會被讀
    oldReader: reader('oldReader'),
    // 先知：知道他這手出哪張、哪色（王牌成本 0.5）
    oracle: st => {
      const v = view(st), os = pubOpts(v); if (!os.length) return null;
      if (!st.plan) return pickMax(os).act;
      return evPick(st, v, os, [{ p: 1, side: { i: st.plan.idx, attr: st.plan.attr } }], 0.5).act;
    },
  };
  // ---- 頂點卡試做：旗標下（duel.apexMode）而且這手還能發動，策略自己決定要不要發動（回傳的 act 多 apex:true）；旗標關時一行都不走（亂數也不多取）----
  //   會讀的：期望增益 ≥ APEX_TAU[第 n 手] 才發動（越後面越鬆；FRAME 附錄 A）；整場型第 1 手就發動；回聲望＝聲望 ≤ 上限 − N 才發動（不浪費）；
  //     看穿＝「知道真假」的資訊價值，發動後照真假挑最好的。拆穿回血把預期回的聲望算進增益。
  //   新手（永遠剋提示）、只出最大星、兩步公式、跟提示同色：第 1 手就發動（看穿：改剋他真正要出的那色）；亂出：每手 1/6；先知：有好處就發動
  const APEX_TAU = [0, 2.5, 1.5, 0.6, 0.2, 0.01, 0];
  const withApex = act => act ? Object.assign({}, act, { apex: true }) : act;
  function apexEv(st, v, act, dist) {
    const terminal = v.n >= v.maxRounds || (v.eHandN + v.pile) <= 1;
    let ev = 0;
    for (const d of dist) { if (!d.p) continue; const r = preview(st, act, d.side); if (r) ev += d.p * (valueOf(v, r, terminal) + (r.heal | 0)); }
    return ev;
  }
  function apexPolicy(name, f, st, R, mem, content) {
    const A = st.p.ability;
    if (DEBUFF_OPS.some(op => apexHas(A, op)) && name !== 'random') return withApex(f(st, R, mem, content));   // v6 第 3 段 debuff：拿牌越早越多、封色／明指從下一手起＝每種策略都第 1 手就發動
    if (apexHas(A, 'heal')) {
      const act = f(st, R, mem, content), n = healOf(st, apexOps(A.op, A.params).find(x => x.op === 'heal').params);
      return st.p.hp <= st.p.max - n ? withApex(act) : act;
    }
    if (apexHas(A, 'fetch') && name !== 'random') {                       // v188 自己挑一張上台：現在最好的那張不是「剋他」、背包裡有「剋他」的才換
      const act = f(st, R, mem, content), out = fetchOut(st), tg = a => a && !a.ace ? v9Tag(st, a) : null;
      if (out < 0 || tg(act) === 'win') return act;
      const S = clone(st), ev = activateApex(S)[0], x = ev && ev.fetch; if (!x) return act;
      const a2 = { i: x.i, attr: topAttr(S.p.hand[x.i]) }; return v9Tag(S, a2) === 'win' ? Object.assign(a2, { apex: true, pick: x.in }) : act;
    }
    if (name === 'random') { const RR = R || fallbackR(st), act = f(st, RR, mem, content); return RR() < 1 / 6 ? withApex(act) : act; }
    const reveal = apexHas(A, 'reveal');
    // v7（S1a）：v7reader＝會讀的那一支（同一個分支、同一個模型）；v7readerH 在 v7 的模型開著時走這個分支、用它自己的數字（舊規則下＝humanRead＝下面「第 1 手就發動」那一支）
    const rd = name === 'v7reader' ? 'thoughtful' : name === 'v7readerH' ? (v7ModelOn(st, view(st)) ? 'v7readerH' : null) : name === 'thoughtful' ? 'thoughtful' : null;
    if (rd || name === 'oracle') {
      const v = view(st), os = pubOpts(v);
      if (!os.length || !v.hint) return f(st, R, mem, content);
      let dist, D = null, sidesOf = null;
      if (name === 'oracle') dist = [{ p: 1, side: { i: st.plan.idx, attr: st.plan.attr } }];
      else {                                                             // 11-17：三色分布（guestDist；半指／不露沒有提示那色）。v7：guestModel（看得到色背而且 A2 開著＝v7Dist）
        const G = guestModel(rd, st, v, content, mem); D = G.D; sidesOf = G.sides;
        dist = sidesOf(D);
      }
      const look = name === 'v7readerH' || name === 'v7reader' ? v7RestLook(st, v, content) : null;   // v7 S1b：這兩支在上場五張的場規劃休息（其他＝null＝逐字舊算法）
      const b0 = evPick(st, v, os, dist, 2, look);
      let gain, act1;
      if (reveal) {
        if (!D) return b0.act;
        // 發動就知道這手是真是假（章＝feintOf：明指＝出不出提示那色、半指＝出不出他說不出那色、不露一律真話＝沒有資訊）：照真／假各自的分布挑最好的
        const part = lie => { const o = {}; for (const a of ATTRS) o[a] = lieOf(v.hint, a) === lie ? D[a] : 0; return o; };
        const J = { honest: part(false), bluff: part(true) };
        const sum = o => o.c + o.o + o.h, pH = sum(J.honest), pB = sum(J.bluff);
        const norm = (o, t) => ({ c: t > 0 ? o.c / t : 0, o: t > 0 ? o.o / t : 0, h: t > 0 ? o.h / t : 0 });
        const dh = sidesOf(norm(J.honest, pH)), db = sidesOf(norm(J.bluff, pB));
        const bh = evPick(st, v, os, dh, 2, look), bb = evPick(st, v, os, db, 2, look);
        gain = pH > 1e-9 && pB > 1e-9 ? pH * (apexEv(st, v, bh.act, dh) - apexEv(st, v, b0.act, dh)) + pB * (apexEv(st, v, bb.act, db) - apexEv(st, v, b0.act, db)) : 0;   // 一邊是 0（不露）＝章沒有資訊
        act1 = withApex(feintOf(st, st.plan.attr) ? bb.act : bh.act);    // 發動就知道這手是真是假（＝activateApex 的章）
      } else {
        const b1 = evPick(st, v, os.map(o => Object.assign({}, o, { act: withApex(o.act) })), dist, 2, look);
        act1 = b1.act; gain = apexEv(st, v, act1, dist) - apexEv(st, v, b0.act, dist);
      }
      if (A.timing === 'duel') return act1;                              // 整場型：第 1 手就開（FRAME 量測同口徑）
      const tau = name === 'oracle' ? 0 : APEX_TAU[Math.min(6, v.n)];
      return gain > 0 && gain >= tau ? act1 : b0.act;
    }
    // 新手、只出最大星、兩步公式、跟提示同色：第 1 手就發動
    if (reveal && name !== 'high') {
      const a = st.plan.attr, o = bestChip(st, COUNTER_OF[a]);
      return withApex(o && star(st.p.hand[o.i], o.attr) > 1 ? o : f(st, R, mem, content));
    }
    return withApex(f(st, R, mem, content));
  }
  // ---- v7 新策略（dev/v7/SPEC.md §3；S0 骨架、S1a 接上色背）：四支都只看公開資訊（view().eBacks 色背、公開牌單、丟過的牌）。沒有色背＝退回既有策略，舊規則下逐手跟退回的那支一樣 ----
  //   v7readerH（人做得到）：看色背知道他出得了哪幾色、照公開牌單與丟過的牌算每色他會出幾星、記這位客人有得選的時候照實幾次；不讀 qNow／rho／beta（v7HumanPrm）。
  //     還沒做：規劃休息（B2 那一棒）。沒有色背或 A2 沒開＝一般玩家 humanRead
  //   v7reader（讀真值的上限）：同一個模型（v7Dist／v7StarDist），數字讀真的（qNow、rhoNow、beta）＝既有的會讀的 thoughtful（它在 v7 的模型開著時也走 v7Dist，兩支逐手相同）
  //   v7safe（永遠出不會被剋的那色，沒有就照提示剋）：有色背＝出「他出得了的顏色都剋不到」的那色（可選兩色時先取剋得到他的、再取你那軸星高的）；沒有色背或他三色都有＝新手 novice
  //   v7back（三行新口訣）：他手上一色＝剋它；兩色＝出兩色裡剋另一色的那個；三色（或沒有色背）＝照舊兩步口訣 formula
  //   「他出得了的顏色」＝色背上有的、沒被封的（view().eSeal）
  {
    const raw = Object.assign({}, policyFns);                              // 還沒包頂點卡分支的原函式
    const heldOf = v => { if (!Array.isArray(v.eBacks) || !v.eBacks.length) return null; const S = v7Held(v).filter(a => a !== v.eSeal); return S.length ? S : null; };   // 蓋一張：蓋著那張可能的顏色都算他出得了（v7Held；公開資訊）
    policyFns.v7readerH = (st, R, mem, content) => {
      const v = view(st), os = pubOpts(v); if (!os.length) return null;
      if (!v.hint || !v7ModelOn(st, v)) return raw.humanRead(st, R, mem, content);
      const G = guestModel('v7readerH', st, v, content, mem);
      return evPick(st, v, os, G.sides(G.D), 2, v7RestLook(st, v, content)).act;   // S1b：上場五張的場會規劃休息（v7RestLook；沒有休息表＝null＝逐字 S1a）
    };
    policyFns.v7reader = (st, R, mem, content) => {
      const v = view(st);
      if (!Array.isArray(v.rest) || !v.hint || !v7ModelOn(st, v)) return raw.thoughtful(st, R, mem, content);   // 沒有休息表＝會讀的 thoughtful（逐手相同）
      const os = pubOpts(v); if (!os.length) return null;
      const G = guestModel('thoughtful', st, v, content, mem);
      return evPick(st, v, os, G.sides(G.D), 2, v7RestLook(st, v, content)).act;   // S1b：讀真值的上限也規劃休息（同一套）
    };
    policyFns.v7safe = (st, R, mem, content) => {
      const v = view(st), os = pubOpts(v); if (!os.length) return null;
      const S = heldOf(v), F = S ? v7Safe(S) : [];
      let best = null;
      for (const a of F) { const o = onAxis(os, a); if (!o) continue; const win = S.some(x => BEATS[a] === x) ? 1 : 0; if (!best || win > best.win || (win === best.win && o.star > best.o.star)) best = { o, win }; }
      return best ? best.o.act : raw.novice(st, R, mem, content);
    };
    policyFns.v7back = (st, R, mem, content) => {
      const v = view(st), os = pubOpts(v); if (!os.length) return null;
      const S = heldOf(v);
      if (!S || S.length >= 3) return raw.formula(st, R, mem, content);
      const a = S.length === 1 ? COUNTER_OF[S[0]] : S.find(x => S.includes(BEATS[x])), o = a ? onAxis(os, a) : null;
      return o ? o.act : raw.formula(st, R, mem, content);
    };
  }
  for (const k of Object.keys(policyFns)) {
    const f = policyFns[k];
    policyFns[k] = (st, R, mem, content) => (st && st.apexMode && canApex(st)) ? apexPolicy(k, f, st, R, mem, content) : f(st, R, mem, content);
  }
  const policies = policyFns;
  // ---- 第 I 波安可：會湊條件的策略（只給 sim 量上界，SPEC-I §1.7、AN6；畫面、預設策略不用）。encorePolicy(name) → 包一層 policies[name] ----
  //   7 星安可盤一定丟；頂點卡安可成立（能力回來）就再發動；還在等條件：同色比贏＝明指時出提示那色最大星、連剋＝上一手剋中就照提示剋（剋提示那色最大星）；其他照原策略
  function encorePolicy(name) {
    const f = policies[name] || policies.thoughtful;
    return (st, R, mem, content) => {
      const P = st && st.p, Q = P && P.enc;
      if (!Q || st.over || !st.plan) return f(st, R, mem, content);
      if (Q.mode === 'ace' && P.encAce && !P.aceUsed && isLegal(st, { ace: true })) return { ace: true, attr: aceAxis(P.ace) };
      const base = f(st, R, mem, content);
      if (Q.mode === 'apex' && Q.state === 'hit' && canApex(st) && base && !base.ace) return Object.assign({}, base, { apex: true });
      if (Q.state !== 'wait' || base == null || base.ace) return base;
      const h = view(st).hint;
      if (!h || h.kind !== 'one' || !h.attr) return base;
      let want = null;
      if (Q.when === 'sameWin') want = h.attr;
      else if (Q.when === 'combo2' && P.encPrev && P.encPrev.n === st.n - 1 && P.encPrev.kind === 'counter') want = COUNTER_OF[h.attr];
      if (!want) return base;
      const o = bestChip(st, want);
      return o ? Object.assign({}, o, base.apex ? { apex: true } : {}) : base;
    };
  }

  const API = { VERSION, RUN_V, ATTRS, ZH, ZH1, BEATS, COUNTER_OF, beats, TIERS, TIER_AXIS, COLOR_RELIC, CFG, HONESTY, PLANNERS, TRIAL,
    RARITY, FEATURE_RARITY, SHELF_RARITY, SHOP_ORDER,
    rng, makeRng, shuffle, fnv1a32, hash01, clone, star, power, aceAxis, topAttr, peak, deckMain, clash, relicObj, playerAhead, hpPct,
    enemyDef, playerDef, startDuel, beginHand, legalActions, isLegal, preview, resolveTurn, view, bestChip, blockedChoice,
    duoMates, duoMate, fetchOut, actPlay,                                  // v188 兩張一起出、自己挑一張上台
    canTableSwap, tableSwap, weakOnTable, tableSwapPick,         // 樂歷 Lv 3 開打換一張台上的唱片
    newRun, current, nextStep, startFight, againOf, finishFight, choose, canShop, canBargainPick,
    trialCfg, classAt, roundOf, trialGuest, trialDeck, roundGuests, levelOffer, mercyPAt, titleAt, guestTitle, roundMains, mainAt, guestDef, legacyView, oldDeckIds, pinOldDeck, sellQuote, nextCheckpoint, toCheckpoint, runSummary, restock, fixBins, fixBargain, fixMain, jumpTo, half, hintTableOf,
    relOf, streakOf, guestDist, hintTableFor,
    rarity, rarityScore, categoryOf, GENRE_BIN, pctPair, priceOf, bargainPriceOf, bargainPriceIn, relicPrice, sellValue, isGift, moneyText, guessBonusOf,
    radioPool, canRadio,
    LOT, lotCfg, lotQuota, lotWarn, stockBins, drawLot, shelve, lotOk, fixLot, lotLeft, mapIds, dailyPick, dailyReward,
    bagCap, bagLimited, bagFull, bagScore, bagGain, topAxes, bargainLane,
    runPolicy, shopPolicy, thinPolicy, bargainPolicy, policies,
    canSeed, isSeed, seedPolicy, bossAceFor, keepCandidates, keepOne, canSwitchAce, switchAce,
    canSwapAce, swapAce,   // v10 同一派換另一張王牌
    TIER_BEATS, unlockChain, tierOfApex, apexCards, unlockedTiers, ownedApex, nextUnlock, unlockMigrate, unlockTiersOf, ownedApexOf, aceChoices, bossCardFor, fixUnlock,
    APEX_OPS, APEX_TIMINGS, APEX_TAU, apexList, apexAceId, abilityOf, canApex, apexWhy, apexLook, healOf, activateApex, ace9, tutOf, flipOf, DEBUFF_OPS, assistCfg, giftsOf, aceLvOf, growAt, aceGrowView, fixAceXp, aceLvsOf, aceGain, setAceLv,
    WAVEC, wcCfg, floorAt, wcTh, wcPool, lootRow, chestRow, stallSession, stallResume, stallUnlocked, stallLadder, cPolicy, gigPrice, gigKeepN, stallFrom, slipAce, draftPlan, expLevel,
    deadWeight, isCheckpoint, sellCore, setCtx, lexpBase, fixWaveC, wcFound,
    FORTUNE_SLIPS, FAIR_FREE, FAIR_KINDS, fairCfg, fairOn, isMarket, marketView, fortunesOf, studioOffer, fixMarket, fairValue, stallLeave,   // 第 I 波 I-3a 市集
    nsOn, blindOn, digBlindPick, mkHomeLexp, DRINK_KINDS, GACHA_CELLS, plusOf, pressCopy, effCard, drinkOf, doctorGoods, gachaCell, moodPrep, moodAsk, moodOf, moodResult, moodIndex,   // 第 I 波 I-3b 市集新攤＋算命心情題
    CAREER, LEXP_ROUTE, careerCfg, careerGain, posFought, careerLevel, careerNeed, careerXpAt, careerPoints, talentDef, talentCost, talentOpen, talentBuy, talentSell, careerRespec,
    talentArgs, applyTalent, gainXp, xpNeed, levelHpAt, careerLive, careerRecurve, gigRoom, ladderList, ladderAt, ladderNext, careerDraw, careerDrawRarity, profLevel, profGain, profFirst, careerDeposit, careerFix, relicPref, seedsOf,
    FAC_OPS, FAC_NOTE_ORDER, facCfg, facPickDef, facFxOf, facDue, facOffer, apexAbilityOf, fixFac,
    facGuestAdd, deepNow,
    TREE_OPS, TREE_FX_MAX, TREE_FX_ADD, treeNodes, treeNode, treeCost, treePoints, treeWhy, treeBuy, treeSell, treeRespec, treeArgs, treeList, treeFixOne, facTalOf, treeLv3,
    TRIAL_PASS, TRIAL_OPEN_FROM, addMerge, trialTiers, trialFix, trialPick, trialMul, trialRecord,
    ENC_WHEN, ENC_GIVE, encCfg, encoreOf, aceEncoreOf, encoreLine, encoreTag, encFamilyKey, encorePolicy, pAceStar,
    fightSetup, SPAR, SPAR_STATES, SPAR_KEYS, SPAR_MODES, SPAR_POLICIES, sparCfg, sparAddAt, sparTierAt, sparMode, sparPos, sparDeck, SPAR_LINE_IDS, encPending, encOffer, encView, encDef, encStart, encLoot, encFinish, encVoid, fixEnc, encPolicy,
    LINEUP, WEAR, luCfg, wearCfg, lineupOn, wearOn, luRound, wearRound, teaOf, teaWashPick, benchN, wornCard, wearLayers, lineupOf, lineupPolicy, lineupQuiet, lineupPrep, luMains, luScoreOf, fixLineup,
    luNewRound,   // v6 第 2 段：試玩面板「換輪回耐聽」照換輪那一步算（ui.js tryBack；遊戲本身照舊只在 advance 裡叫）
    isSlotRelic, relicN, relicFull,
    isMajor, majorsOf, relicClash, relicFree, relicNeed, relicGive, carryBase, v7ForRun, relicStart, carryOffer, carrySet, counterNow, counterPool, counterPick,   // v7 C1／C2／C3
    v7RelicCfg, v7RelicFx, relicV7, relicInfo, handPlusOf,   // v7 C4
    deckOn, deckLive, deckBack, freshOf, docFresh, slotOn,   // v9 整包輪流（duel.deck）
    v15On, v15Cfg, v15Live,   // v15（content C.v15；run.v15）
    carries, v16On, v16Has, v16Cfg, v16Roll, fix16, upOf, upLive, preOf, EV_K, evOf, evPut, evMood, evAsk, evPass, evPolicy, apOn, apCan, apList, wallOn, wallOf, wallCard, wallGot, wallIs, wallSample, wallPool, TAG_FULL,   // v16（content C.v16；run.v16）
    v21Cfg, v21On, singlesOf, benchOf, capsOf, SG_K,   // v21（dev/v21/SPEC.md）
    v17On, v17Has, v17Cfg, v17Roll, fix17, supOf, supPut, SUP_K, PK_K, DECOR_K, STAY_K, stayOf, triOf, triLook, lockOf, catOf, catLv, nxOf, held17, src17, slvOf, decor17, pocketOf, pocketUse, pocketPolicy, rewindPolicy, x17Policy, t17Off, djNow, baseId, dupSync, raw17,   // v17（content C.v17；run.v17）
    wantOf: wantNow, wantGot, wantRoll, wantCheck, wantHis, wantLoot, wantChest, fixWant,   // v15 打贏他，你要哪一樣（run.want15；wantOf(run, content)、wantGot(duel, run) 給畫面，其他給測試）
    condOn, condCfg, condLive, condNumOk, condK, condOf, condOffer, condWashQuote, condWashList, condFree, condWasher, condCanWash, condFreshN, condFx, condFxOff, condFxIds, condWear, condBare, condDress, bagKeep, condWorse, condFind, condLost, condJust, condOut, condSeen, tagZh, condRound, condPolicy, fixCond,   // 片況（run.cond）
    g2On, g2List, fixGear2, rackView, wcRelics,     // v6 第 4 段 gear2（wcRelics＝攤位配件池，給測試）
    V7_RULES, V7_SEC, V7_DUEL, V7_IMPL, v7Parse, v7Of, v7Duel, v7On, backOf, v7Backs, v7Colors, v7Safe, v7Hide, v7HidDist, v7Held, v7Card, v7ShopKept, v7ModelOn, v7Dist, v7StarDist, v7HumanPrm,
    v7FlipCfg, v7Flip, v7AbilityOf,
    hitFloor, backLook, restOf, restStep, luV7On, luV7Ctx, luV7Score, luV7Best, bagGainer, v7RestLook, _v7Look: V7_LOOK, _v7Pol: V7_POL,
    v18Cfg, v18On, v18Has, v18Would, stripList, wallReg, tagKs, tagHas, tagGood, tagOk, tagPool, rTags,   // v18（dev/v18/SPEC.md）
    V8_RULES, V8_SEC, V8_DUEL, V8_IMPL, TAG_KINDS, v8Parse, v8Of, v8Duel, v8On, v8Key, v8TagRoll, v8Stats,   // v8（dev/v8/SPEC.md；開關、快照、唱片籤、盲選）
    tagOf, tagAce, tagSet, tagDrop, tagSync, tagsOf, tagStep, v8RowTag, v8BlindPick, v8BlindRoll, blindCur, blindView, v8Dec, blindIds, v8Facet, v8BlindWant, v8AskSlot, v8DocLineup,   // v8.2 引擎棒 E4（NOTES-E4）：盲選兩包、委託目標插在箱子中間
    v8SignState, v8TagInfo, v8BinWord, mintQuote, mintCan, doctorCan,   // v8.1 引擎棒 E3（NOTES-E3）：簽名那一行照實寫、盲選箱子詞不寫策展箱、整新先問
    v8Ini, v8AskPool, v8AskPos, v8AskPick, v8AskRoll, v8AskShelf, askView, askLines, askSwapIds, v8AskLike, v8AskLay,   // v8.3 E5（NOTES-E5）：委託那一箱放像的
    v8Pol, v8TagTarget, v8AskPolicy, v8BlindPolicy, v8MintPick, mkMains, doctorPick, _v8Pol: V8_POL,
    V9_NS, V9_DUEL, V9_LATE, v9Parse, v9Of, v9Duel, v9On, v9Get, v9Num, v9Raise, v9Word, v9Tag, v9Peek, tutRelease, hintFacts, hintFits, v9StepAt, mixPub, mixAt, metOf,
    // v9 天賦（dev/v9/SPEC.md 第 3 節；NOTES-TAL）：板子的設定與存檔、這一趟的本命與格、換一批
    TAL_KEEP, TAL_NODES, TAL_PEEK_POOL, V8_ASK_BINS, talCfg, talOn, talBoard, talHas, favBin, favHit, favBinOf, favIndex, boardFix, boardBuy, boardUse, boardFav, boardArgs, boardSum, boardLines, boardRun, boardView, boardRecord, swapInfo, swapPick, favLoot, favPick, v8BlindPool };   // v9（dev/v9/SPEC.md；底座：開關與快照）   // _v8Pol＝策略的三個數（sim --v8pol 調著量；出貨不動）   // _v7Look＝規劃休息的兩個係數（量測腳本調著掃用；出貨不動）   // v7（dev/v7/SPEC.md；開關、快照、色背的純函式）
  API._noCache = false;   // 組牌快取開關（WP2-0）：true＝trialDeck／radioPool 走原本的寫法（測試對照用；結果一樣、只是慢）
  return API;
});

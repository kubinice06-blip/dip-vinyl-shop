// game-lab/sim.mjs — v5 無限試煉 balance simulation + thresholds（SPEC 無限試煉 §4 第三棒）。Runs on the REAL engine.js / content.js / cards.js / bins.js.
//   每一趟照 run API 跑到輸（newRun → 特價箱挑三張 → 序章男子 → 第 1 位 → … 最多 --cap 位）；規則、曲線、升級、商店、獎勵一行都不在這裡重寫，
//   選擇全用引擎自己的 bargainPolicy／runPolicy（獎勵、升級＝harness MIX、說情）／shopPolicy('smart')。
// Usage: node game-lab/sim.mjs [--n 2000] [--mode all|runs|man] [--flows smart,none,bare] [--gate smart] [--cap 300] [--json out.json]
//                              [--lot off] [--browse 16] [--seeds k:rarity] [--want N]
//                              [--policies thoughtful,novice,random,humanRead,oldReader,high,formula,mirrorHint,oracle] [--tier k]
//                              [--set mercy=false] [--patch '{"trial":{"curve":{"atk":{"add":1}}}}'] [--data <dir with cards.js and bins.js>]
//                              [--apex [--apex-ace <頂點卡 id>] [--apex-params '{"<能力 id>":{"n":3}}']] [--ace hall|pearl|heresy]
//   --apex   頂點卡純輔助卡試做（＝遊戲網址 ?apex=1；scratchpad v5/apextrial）：startFight 傳 {apex:true}（序章照舊 7 星）；王牌＝各派預設那張（C.aces），
//            策略自己決定什麼時候發動（engine policies 的頂點卡分支）。--apex-ace＝每一趟都帶這張（流派跟著它；用來量單張能力，跟沒給時的三派輪流不是同一批客人組成）
//            --apex-params＝試調參數（只在這次模擬裡蓋掉 C.apexTrial 那幾張的 params；{"<id>":{"hold":{…}}} 蓋留著的小效果；@檔名＝從 JSON 檔讀；不改 content.js）
//              兩個原語合一（combo）：{"ops":[…]} 整組換；{"mirrorPlus":{"n":2}} 只改那個原語；平的 {"n":2} 蓋到組裡有 n 的每個原語（都沒有＝報錯）
//            旗標下多印一張「頂點卡發動」表（發動率、第幾手、發動那手的勝負、作用幾手）；不開 --apex 時輸出跟以前一字不差
//   --ace    每一趟都用這一派（沒給＝三派輪流 TIERS[i % 3]）；不開 --apex 也能用＝現行 7 星王牌的分派基準（跟 --apex-ace 同一批客人組成）
//   --want l|r|mix|off  v15 打贏他你要哪一樣（content C.v15）：會挑的玩家挑左（沒給＝l）｜挑右｜一半一半；off＝不出這兩樣、其他照 v15（對照）。--want N（數字）照舊＝想要清單
//              最後多印一張「打贏他，你要哪一樣」表：每一樣出幾次、挑幾次、到手幾次（「免費洗一張」wash 與「全部洗好」washAll 分開），每一輪右邊各出哪幾種、身上多少錢、全部洗好一次洗幾張
//              （--kx 每趟 want：P 挑、G 到手、cash 多給的錢、rd 每輪、all 每一次全部洗好、hold 一趟結束還留著一次沒用）
//   --unlock 流派與頂點卡靠遊戲解鎖（店主 11-16；scratchpad v5/unlock）：每一趟都當新玩家（只解鎖這一趟的派；--apex 時擁有的頂點卡只有那派預設那張，
//            --apex-ace 給的那張也算擁有），藏家照被剋鏈帶卡（engine bossCardFor）。多印一張「頂點卡收集」表；不開時輸出跟以前一字不差（模擬照舊三派都能用、藏家照 run.bossAce）
//   包包不限張數（店主 11-16；engine CFG.bagMax＝Infinity）：獎勵照 runPolicy（收這張 bagScore 漲才拿，見 engine 檔頭）、買照 shopPolicy（要漲才買、不用賣）＋瘦身（thinPolicy：
//            賣掉每一軸都排不進包包前 5 名的牌）；收音機那張也要漲才買。--no-thin＝不瘦身（只靠「不拿」控制牌組大小）。
//            --set bagMax=8＝舊規則對照（choose／策略走舊路、收音機包包滿賣最弱的；JSON 跟改版前逐字相同）。不限時 JSON 的 end 多 bagN（最後幾張）、bagMaxN（最多幾張）、sold（賣掉幾張）
//   第 A 波（店主 11-16）：賣牌只走櫃檯（engine choose sell；收獎勵、買唱片不能順手丟／賣）＝shopPolicy 的 thinPolicy；老闆送的、種子也會交還（$0）。
//            客人主屬性（engine roundMains／mainAt）：收音機挑格照 guestDef（換牌、加星後、照主屬性組的牌）。多印一張「客人出牌三色、放水、交還老闆」表（JSON 每格多 eplay）
//   第 B 波（SPEC-B §3.8、§5.4、§7）：架上唱片＝一檔貨（engine drawLot／shelve；C.lot.on，預設開）。開著時多印一張「一檔貨」表（smart 流程：每輪看到幾張不同的、
//            每位架上幾張、架上剋下一位主屬性那軸 ≥4 星幾張〔中位／最小／0 張的比例〕、每趟從架上買幾張、架上稀有度），JSON 的 smart 格多 lot、report 多 lot（C.lot）
//   --lot off  ＝--patch '{"lot":{"on":false}}'（今天的每輪補貨＋新卡池；對照組、緊急關閉）。關著時不印一檔貨表、JSON 不多欄位＝跟一檔貨之前的 sim 逐字相同
//   --browse k 一檔貨每位換貨，真人要每位都打開抽屜：smart 每位客人前只「打開」k 箱（FEATURE＋其他箱裡 hash01(seedKey#runNo#pos#browse#箱) 最小的 k−1 箱）；
//              shopPolicy 只看得到那幾箱、買的動作照常做在真的 run 上。預設 16＝全看（＝舊定義，輸出不變）；k=4＝一檔貨效益的下緣（SPEC-B §7.3 D25）
//   --seeds k:rarity  每一趟開局帶 k 張種子（CFG.seedMax 以內）＝稀有度 rarity 的非頂點、非特價、非王牌卡裡 peak 最高、同分 hash01('seeds#'+趟+'#'+id) 最小的 k 張
//              （主站帶卡／今日推薦獎勵的上限；只量、不是門檻）。種子只在不打序章的那一趟有效（engine 裁定 2）→ 這個旗標下每一趟都不打序章；
//              對照組＝--seeds 0:<rarity>（同樣不打序章、沒有種子）
//   --wash off|settle|shop  v15 的一趟什麼時候洗片（量「忘了洗的人」走到哪）：沒給＝打贏那一頁（小結算）先洗、來客前再洗；settle＝只在小結算洗；shop＝只在來客前洗；off＝一張都不洗（舊的一趟＝來客前也不洗）
//   --want N   每一趟的想要清單（run.want）＝有箱子的非頂點卡裡 hash01('want#'+趟+'#'+id) 最小的 N 張（固定、跟策略無關）；多印「想要清單」表
//              （第 1 檔／第 2 檔起分開：每檔進來幾張、每張每檔進來的機率〔÷N、÷那一檔來源裡合規的〕、每趟架上看到幾次、每趟從架上買到幾張）
//   --data     換完 C.cards／C.bins 後叫 C.deriveAll(C)（箱子的 all）；箱子沒有 all → 第 2 檔起退回策展池，結尾印警告（engine lotWarn）
//   --n      趟數／格（序章男子 S5 也是 N 場）　--cap 一趟最多打到第幾位（打完還沒輸＝censored，深度記成 cap）
//   --flows  smart＝真的玩法：獎勵照 runPolicy（挑唱片／配件）、每位客人前照 shopPolicy('smart') 買；
//            ＋收音機（v5 第六項第二期）：每輪第一次能買東西時轉一次（radioSmart：挑抽卡池裡「剋下一位主屬性那軸」平均星最高的那格），買得起就買（照原價；
//            包包滿就賣掉能賣的最弱那張，但電台那張要比它強）；none＝同上但不買、不轉；
//            bare＝最像 ../curve V3 模擬（curvesim.cjs）：不打序章、包包＝老闆四張＋特價箱三張＋男子那張、整趟不換（不拿獎勵、不買、沒有配件）；
//            cards／relics＝none 但只拿唱片／只拿配件（拆解用，要自己點）。每個流程都有升級（runPolicy）與每輪一次說情
//   --gate   門檻看哪個流程（預設 smart＝真的玩法）　--set 改 engine CFG　--patch deep-merge 進 content（例：C.trial.curve 旋鈕）　--tier C.trial.tiers 第 k 階
//   第 C 波（獎勵與店內攤位；scratchpad v5/wave-c SPEC-C §7）：content 的 C.waveC 全開＝預設就量 C 波（戰利品列、藏家寶箱、今天的攤位、中繼點開局選秀；客人補償 C.trial.guestHpSteps）。
//            攤位、選秀、獎勵交給引擎 cPolicy（smart／none；bare 不逛攤位＝stallLeave，其他流程照 cPolicy）。新手保底（C.waveC.safety）要 newRun 給 safety 才有：預設不給（門檻照「沒保底」量）
//   --wc '<json>'  deep-merge 進 C.waveC（例 --wc '{"stall":{"on":false}}' 拆解）。--wc off＝C 波全關（loot／chest／stall／safety 關＋C.trial.guestHpSteps []）＝現行對照，輸出跟 C 波之前逐字相同
//              （JSON 只差 report.trial 多 guestHpSteps:[]）。--wc 先套、--patch 再蓋。C 波開著時多印三張表（printWC：錢、各件次數、每種站出現→被選），JSON 每格多 wcx、report 多 waveC
//   --copt '<json>' cPolicy 選項：pickFirst、firstSide、dare 'auto'|'always'|'never'、dareHp、reserve（1e9＝永遠不買門票）、reroll、takeSell（bagScore 不漲的照收、下一位前拿去櫃檯賣）、boostFirst
//   --safety   每一趟都有新手保底（第 1 位輸了免費重打）＝新帳號第一趟（ui createRun：沒有上一趟就給）。驗收修正（2026-11-17）：D1／D2 照這個判
//              （沒加 --safety 只列參考：真人新帳號第一趟一定有保底）；T1 照沒保底量（加了 --safety 只列參考）；其他門檻照舊
//   --cpbase <json>  中繼點開局（--from N）的「從頭打」對照：新帳號、會讀的、smart 的 --json（要打得到第 N＋10 位，例 n 4000）。印 C1 參考：
//              從中繼點開的 10 位存活率 − 從頭打到第 N 位的人再撐 10 位，在 −8～+3 點內（驗收修正：加第 50 位、加下限）
//   --from N   從第 N 位中繼點開局（快速選秀；N 要是中繼點 10／20／30／50／75／100…）；--from-relics a,b,c＝身上配件。多印「中繼點開局」表（只印、不判 C1）
//   --returning a,b,c  老玩家＝不打序章、帶這三件配件開局（建議 dustcover,stylus,boost_c）；D3 用它判
//   --returning prev[:k]  v7 C3 對照（dev/v7/SPEC.md）：每一趟先照新帳號打一趟（同一支策略、同一個趟號；不記進這一格），再開第二趟（runNo 2、不打序章）、
//              從上一趟結束時身上的配件挑 k 件帶（engine relicPref 一件一件挑；k 沒給＝v7 的 c3 開著照 C.v7.carry、否則 3＝現行「最多帶三件」；prev:0＝從零）。
//              這一格的數字＝第二趟的。跑的趟數加倍；report.returning＝{prev:k}
//   --dbase <json>  現況對照（同 n、同旗標、--wc off 跑出來的 --json 檔）：D1（新帳號）／D3（--returning）照它判；沒給就只列參考
//   深度＝run.pos（備份盤不上，沒有 run.far）
//   天賦樹（2026-12-30；dev/v10/TREE.md）：
//   --tree full[:<派>=<第三層>+<第五層>,…]｜<幾點>[:…]｜'{"hall":{"tie":3,…},…}'   每一趟開局帶這一派點好的格子（newRun 的 o.tree）。沒給＝一格都沒點（「一直有」照樣有）。
//                              full＝整棵點滿；數字＝照格子的順序點幾點（第幾層開了沒不看）。二選一沒指定＝兩格裡的第一格。例 --tree full:hall=long+mix、--tree 8
//   --tree off                 天賦樹整套關掉（＝加這一套以前的規則；同一支引擎的對照組）
//   --give swap                傳說藏家送的名盤一律當場換上（沒給＝先帶原本的）
//   --v16 off｜up,ev,wall,ap  v16（dev/v16/SPEC.md；＝網址 ?v16=0）：新的一趟不要這一套｜只要這幾塊。沒給＝照 content C.v16
//   --x21 on   v21（dev/v21/SPEC.md）模擬玩家每位客人前：錢夠（留 $1,000）就買一張單曲（主打歌＞開場曲＞暖場曲＞慢歌＞熱門曲）；沒給＝不碰（對照）
//   --v18 off  v18（dev/v18/SPEC.md；＝網址 ?v18=0）：不要新標籤、新配件、店長私藏
//   --v17 off｜sup,spin,dj,stay,tri,lock,cat  v17（dev/v17/SPEC.md；＝網址 ?v17=0）：同上。--x17no <哪幾樣>＝開著但模擬玩家不碰（sup、stay、tri、lock、cat，或某一種補給 tea…）；--cat <0–100>＝開局時貓跟你多熟（跨趟記著的那個數）
//   --up never|always|smart  挑戰開不開（沒給＝smart：聲望夠厚才開）；--wall never 不買牆上的名盤；--ap never 不去鑑定攤；--ev never 不碰店裡的小事
//   --evskill 0–1  小事猜對、抓準時機的機會（沒給：新手 .5、會讀 .75、想過再出 .85、其他 .75）
//   --v15 off  新的一趟不要 v15（dev/v15/SPEC.md；＝網址 ?v15=0）：片況用舊的那一組數字、沒有「剛洗好第一次播多 1 星」。沒給＝照 content C.v15
//   第 D 波棒一（樂歷；scratchpad v5/wave-d SPEC-D §7.1）：
//   --talent '{"atk":1,"def":1,"hp":1,"plea":1,"xp":2}'  樂歷主幹固定檔位（每一趟都帶；newRun talent，engine applyTalent）。序章那場也帶（sim 照舊每趟打序章；真人第 1 趟沒有天賦）
//   --ladder L｜'{"seedMax":4,"relicPick":3,"goldAdd":0.01}'  樂歷階梯那幾項：數字＝樂歷 Lv L 開了的（engine talentArgs 去掉天賦）；JSON＝直接給
//              3 以上（v9 整包輪流開著）＝每場開打可以換掉台上一張（tableSwap 1；店主 2026-12-23）：每一支打法都照 engine tableSwapPick 用（台上最弱那張比背包平均低才換）；JSON 多 swap＝{duels, used}
//   --seeds k:rarity  k 的上限＝seedMax（--ladder 給的，沒給＝CFG.seedMax 3）
//   --i0 k  趟的編號從 k 起（seedKey sim5-<k+i>；另一批獨立的客人，跟 --i0 0 的合併＝加大樣本；C1 第 75 位的 cpbase 用）
//   --posmax N  JSON 每格 pos（每一位的到過／首戰／死亡率）存到第 N 位（預設 60；C1 的 --cpbase 要 --from＋10 位，量第 75／100 位中繼點用 --posmax 120）
//   給了 --talent／--ladder 或 --tier 時多印「到第 21 位（打倒第 20 位藏家）」表（試煉過關率）＋每趟樂歷（基本／路線）；JSON 每格多 reach21、lexp。沒給時輸出跟以前一字不差
//   第 D 波棒二（三流派＝遊戲網址 ?fac=1；SPEC-D §7.1、§8.1）：
//   --fac  newRun fac:true：派別被動＋代價、本派選項（升級每 5 級第 4 格；runPolicy 出了就拿）。序章那場照舊沒有。三派一定分開量（--ace 各一支，同一批客人）
//   --nofacpick  本派選項不出（C.factions.levelEvery 0＝只量被動；F6 的對照組）
//   第 D 波棒三（派樹＋試煉階級；SPEC-D §3.7、§5、§7.1、§8.1 F6／F10、§8.3 T）：
//   --factal full|a|b|'{"a1":1,"a2":1,"a3":3,"b1":1,"b2":1,"b3":1}'  派樹（newRun facTal；要 --fac）。full＝每派 D 波開放的節點全點滿（甲 I II＋深耕 3＋乙全部；丙路線之後開放）、
//     a／b＝只點那條路線；JSON＝直接給（節點 id 三派共用 a1…c3；engine facTalOf 只留這派活的、截上限，不驗前置）。多印深耕多回、刺蝟、圈內人
//   --tier k  試煉階級第 k 階＝C.trial.tiers 前 k 條全部疊上（engine trialCfg）；「到第 21 位」那一欄＝試煉過關率（T-1–T-5、F10）
//   --facfx '{"heresy":{"critPre":2}}'  疊進那派的被動 fx（Object.assign C.factions[t].fx；調數字、量第二招從開局就有：{"hall":{"leech":1,"leechMax":2}}）
//   第 I 波 I-1 翻面（程式識別字 encore；scratchpad v5/wave-i SPEC-I §1.8 AN1–AN6）：content C.encore.on 預設開＝預設 7 星王牌、--apex 頂點卡都有翻面
//   --encore off  ＝C.encore.on false（對照組：兩半都關、對決／run 一個欄位都不多）。關著時不印翻面表、JSON 不多 enc／report.encore
//   --encpol      每支策略外面包 engine encorePolicy（會湊條件、6 星翻面盤一定丟、頂點卡能力回來就再發動＝AN6 上界；預設策略照舊＝下限）
//   開著時多印「翻面」兩張表（客人場：每場成立〔含剛好打完、留到下一位〕＝當場＋留到下一位、吃到上一位留下來的、真的用到〔再丟／再發動／吃到下一手加成／回聲望〕、
//            丟出或發動過的場裡成立〔AN3；留下來的那場不另外等條件，不算〕、每趟幾次；逐條件 mode:when、逐派）；JSON 每格多 enc、report 多 encore。
//            --apex 的發動表照舊只看每場第一次發動（翻面再發動那次另記：發動表多一欄「再發動」）
//   --encset '{"<能力 id>":{"when":"caught","give":"hit"}}'  試調頂點卡的翻面（只在這次模擬蓋 C.apexTrial 那幾張的 encore；@檔名＝從 JSON 檔讀；不改 content.js）；
//            家族整列試調用 --patch '{"encore":{"byFamily":{…}}}'
//   11-20 I-1 量測（scratchpad v5/wave-i/build1/SIM.md）：預設模式 AN1 n4000 會讀的到第 50 位 19.2 對 18.9%（+0.3）、新手逐值相同、亮起 16.8%／場；
//            --encpol「6 星盤一定丟／照提示剋」不看讀牌，量起來比預設策略差（預設 −2.5、冷門頂點卡 −13.6）＝不是上界，上界看預設策略本身。
//            --apex 照現行家族表：OK Computer +6.0（n4000）、Filth +3.0；連剋兩手新手成立 52–57%（＝不是讀牌獎勵，AN4 25 張全不過）
//   11-20 I-1 修正輪（scratchpad v5/wave-i/build1/FIX.md、fix/GATES.md）：7 星翻面盤 6→5 星（AN1 +0.0、會湊條件的策略 一般玩家 +0.3／+0.6）；頂點卡家族表換成「連剋全換掉、
//            整場型／回聲望／他少 1 星／你 +1 星／照出真假＝看穿或同色比贏 → 下一手剋中多扣 1」，其他手型照留再發動 → 45 張逐張（21 組能力）AN2–AN4 全過
//   --fac --apex  兩個旗標同開：engine apexAbilityOf 照 C.factions.apexSwap「三家換一格」（F9；調三個數字用 --patch '{"factions":{"apexSwap":{…}}}'，
//            退回只標示＝--patch '{"factions":{"apexSwap":{"on":false}}}'）
//   開 --fac 時多印「流派被動」表（每場平均觸發幾手：整張／借／以小搏大／拆穿／爆擊／回聲望／吸血／比星輸／被剋／平手／反傷／少扣；本派那幾手合計＝F4；
//            每趟拿到各本派選項的比例）＋「到第 21 位」表；JSON 每格多 fac {fights, perFight, picks}、reach21、lexp。不開 --fac 時輸出跟以前一字不差
//   打法差異（F7）另一支：game-lab/diffplay.mjs
//   活店第二階段「切磋」（＝店主說的遭遇戰；scratchpad v5/liveshop SPEC-H §7、§13；engine 的 run.spar；契約 p2/CONTRACT.md）：
//   --enc on|off  切磋開關（＝C.encounter.on；預設 off＝輸出跟沒有這個旗標逐字相同：LS0(a)）。開著時每位主線客人推門之前照 engine encOffer 出邀請（第 6 位起、一般客人位、
//            每輪 ≤1、50%；攤位、領獎、說情、接帖那輪不出），照 --enc-policy 接／不接、打（主線同一個出牌腦，策略亂數另一條＝同一個 i 主線決策照舊）、收／不收；bare 流程不打
//   --enc-policy always|never|smart|cash（預設 smart＝最會撿便宜的：零風險一律接；唱片櫃模式沒擁有就收、否則拿錢；包包模式照主線戰利品列的挑法、會變強就收、否則拿錢。
//            always＝都接、一律收；never＝都改天（LS0(b)：JSON 拿掉 spar／encounter 跟 off 逐字相同）；cash＝都接、一律拿錢（唱片櫃模式對這一趟最有利的上界，只印））
//   --enc-reward shelf|bag  獎勵模式（預設 content C.encounter.reward＝shelf 收進唱片櫃；bag 進這一趟包包）
//   --encbase <json>  同 n、同 cap、同 tier／--fac／--apex／--safety、--enc off 的 --json：LS1–LS4 配對比較（同一批種子）；n ≥ 4000 才判 LS1–LS3
//   --trace <file>  每一趟主線每場開打種子（duel.e.hkey）＋每次配件獎勵寫成 JSON（LS0(c)：on／off 在共同前綴逐筆相同；tools 比對）
//   開著時多印「切磋」表（每趟邀請、每 10 位邀請、接受率、勝率、手數、收牌／拿錢、錢與占總收入、被讀／手 vs 主線同位數、切磋手數÷主線手數、出錯位的計數、連玩 20 趟收進唱片櫃）、
//            LS1–LS8 門檻（LS9＝既有門檻在 --enc on 下照樣全過）；JSON 每格多 spar、report 多 encounter
//   第 I 波 I-2 上場＋耐聽（scratchpad v5/wave-i SPEC-I §3、§5、§3.8、§5.7；engine 的 lineup 段；契約 wave-i/build2/CONTRACT.md）：
//   --lineup on|off  ＝C.lineup.on（預設跟 content）　--wear on|off＝C.wear.on（沒給＝跟著 --lineup：兩個一起開關，SPEC-I §A-5）。量測一律寫明 --lineup on／off（content 開關改了也是同一份）
//   --wearFrom k     v6 第 2 段：耐聽從第 k 位那一輪起（newRun wearFrom；跟上場制拆開；沒給＝content C.wear.start／startFirstRun，都沒有＝跟上場制）
//   v6 第 3 段王牌＝輔助牌出貨（content C.assist.on true；scratchpad v6/s3/design.md、engine.md）：不加旗標＝出貨預設（王牌是輔助牌、出貨名單每派 2 張、開局 5 張、打贏回 1／3／藏家 2）；
//     --apex＝同樣是輔助牌、多印發動表（試做 45 張要再加 --patch '{"assist":{"trial":true}}'）；--apex0＝現行 7 星（＝網址 ?apex=0）；--aceLv 2|3＝每張王牌都當 Lv k（王牌養成）；
//     退回量法＝--patch '{"assist":{"on":false}}'（＝HEAD a605b245b 逐字；JSON 只差 patch 回聲欄）。assist 開著時 JSON 多 assist（名單、winHeal、第 5 張、養成等級）
//   v6 第 4 段發燒配件 11 件（content C.gear2.on true；scratchpad v6/s4/design.md B 節、s4/engine.md）：不加旗標＝出貨預設（菁英／藏家獎勵池多 6 件削弱＋rewardTwo、攤位多 11 件）；
//     --gear2 on|off＝C.gear2.on（--patch 之後套；off＝HEAD 0907a571a 逐字，JSON 只差沒有 gear2 鍵）；--give a,b＝開局多帶這幾件（照打序章；量單帶強度配 --set relicMax=4，
//     三件組合 --set relicMax=6）。gear2 開著時 JSON 每格多 gear2（每趟拿到幾件新的〔獎勵＋買的〕、各件每趟拿到幾次、一趟結束還帶著的比例）、report 多 gear2（reward／gear／rewardTwo）
//   v7「讓對決更好玩」（dev/v7/SPEC.md r2；進度 dev/v7/build/NOTES.md；量尺表 dev/v7/build/rulers.mjs、T8 dev/v7/build/t8.sh）：
//     --v7 off|all|a2,a3,…   這一趟生效哪幾條 v7 規則（engine v7Of；--patch 之後套）：off＝全關（JSON 跟沒有 v7 之前逐位元相同＝T8）、all＝全開、清單＝只開列出的；
//                            沒給＝照 content C.v7.rules。開著時 newRun 多給 v7Prologue（sim 每一趟都先打序章那一場；那一場本身照舊規則，之後的客人照 v7）。
//                            開著（有任何一條生效）時 report 多 v7（arg、rules 生效的規則、impl 其中引擎已經接上的〔engine V7_IMPL〕、cfg 數字快照）、每格多 v7h（手型統計）；
//                            一條都沒生效＝JSON 不多任何欄位
//     --t8base <json>        只給 T8 用：C.gifts 與 C.tutorial 換成基準那一份再跑（見下面 args 那一段的註解；t8.sh 自己會給）
//     --v7stats              舊規則下也記手型統計（每格多 v7h、report 多 v7stats；量「現況」用）。不給、而且 v7 沒有任何一條生效＝不記
//     --v7t7 <策略>          T7 用哪支策略當「最佳出法」（預設 v7reader）
//     v7h＝{ bands（位數段 1-5／6-10／11-15／16-25／26+）, by:{段:{…}}, t7 }，都是原始次數（rulers.mjs 換成百分比）。只記主線客人場（序章那場、切磋不記），每手出牌前照這支策略走到的局面記：
//       hands 手數；eN[k] 他手上 k 張；eCol[k] 他手上 k 色（色背 engine backOf；讀真值）；eAce 他手上有王牌；
//       safe 有「他出得了的顏色都剋不到」的顏色（engine v7Safe）；safe4＝而且你那色出得了 ≥4 星；safeWin4＝而且那色剋得到他手上某一色（不會輸又有得賺）；
//       蓋一張（C.v7.backs.hide 1 的對決）：safe／safe4／safeWin4／act.inSafe／probe.inSafe 照玩家看得到的算（蓋著那張可能的顏色都算他出得了：engine v7Held；「剋得到他」只看亮著的），
//         另外多 hide＝{hands 手數, hid 有一張蓋著的手, col[k] 蓋著那張可能是 k 色, safeT 讀真值（＝全亮的話）有不會被剋的顏色的手, inSafeT[策略] 對照策略出在讀真值的不會被剋的顏色上}；eN／eCol／eAce 照舊讀真值
//       pCol[t][k]＝你能打的顏色有 k 色（那色這手出得了的最高星 ≥t；t＝3／4／5；王牌能丟算它那一軸）；pBack[k] 你可出的牌主打色有 k 色；pCards[k] 你這手可出 k 張（不含王牌）；hands4／pCards4[k]＝同上、只算第 4 手起（E3）；pAce 王牌可丟；rest 休息中的張數；
//       act＝這支策略實際出的：c／o／h 各幾手、ace、apex（這手發動輔助牌）、inSafe（出的是不會被剋的顏色）、back（出的是那張的主打色）；
//       probe＝同一個局面拿對照策略（V7_PROBES）各出一次（不取亂數、不改狀態）：n、allSame 全部同色、inSafe[策略]、vsAct[策略]{attr 顏色跟實際不同, act 牌或顏色不同}、diff['甲|乙']{attr, act} 兩兩不同的手；
//       每場：fights／wins／fHands 手數和／hHist[k] 打 k 手的場／r6 打滿／bar 比聲望條結束／ko 你打倒他／koCounter 打倒他的場裡你剋中幾下（和）／eHp 他開場聲望和／
//         cHit、cDmg 你剋中的手數與扣他的和／pHit、pDmg 你被剋的手數與被扣的和；
//       same[策略]{fights, wins, hands, bar}＝同場對照（T1）：每一場開打的那個局面拷貝一份，給每支對照策略各打完一次（同一位客人、同一副牌、同一個種子、你同樣的聲望與配件）；
//       lu＝上場制那幾輪每位第一場：n 場、cards 上場張數和、two4「兩軸以上 ≥4 星」張數和、hist[k]（T9）；worn 上場那幾張裡聽膩的張數和、wHist[k] 同時聽膩 k 張的位數、layers 聽膩層數和（S1b 耐聽 v7 版）；
//       wear＝{runs 趟數, worn 有聽膩過的趟數, p25／median／p75 第一次聽膩在第幾位（開打時包包裡第一次有聽膩的牌）, by10／by25 到第 10／25 位以前就聽膩過的趟數}；
//       t7＝{pol, any／none{hands, changed}, by:{配件:{hands, changed}}}：帶著配件的手，拿掉那一件（any＝任一件；none＝全拿掉）之後 --v7t7 那支策略出的顏色變了幾手（在拷貝上算）
//       E3（T12 買唱片還有沒有用）：每段多 posN（首戰到過幾位）、play{來源: 幾手}＝出的那張是哪來的、lu.src{來源: 幾張}＝上場那幾張是哪來的、
//         buy{shop 櫃檯箱子買幾張, shopSpent 花多少, radio／radioSpent 收音機, loot 領獎拿幾張, other 攤位等, sold 賣掉幾張}（照買的那時在第幾位分段）。
//         來源（report.v7stats.src）：start 開局牌（第 1 位開打前就在包包裡的）／shop 櫃檯箱子買的／radio 收音機／loot 領獎拿的／other 其他
//     --v7lite               手型統計照記、但不跑對照策略（每手六支對照、T7、每場同場對打）：快很多；T1／T3 第三格／T4／T7 量不到（rulers 那幾列印「—」），深度、T2、T9、耐聽、T11、T12 照量。
//                            每一趟的結果跟不加這個旗標逐手相同（那幾樣只在拷貝上算）。report.v7stats.lite＝true
//     新策略（engine policies）：v7readerH／v7reader／v7safe／v7back（--policies 點名才跑；不在預設清單裡）
//   v8「唱片行本身要好玩」（dev/v8/SPEC.md r2；施工筆記 dev/v8/build/NOTES-E1.md）：
//     --v8 off|all|tag,blind,…  這一趟生效哪幾條 v8 規則（engine v8Of；--patch 之後套）：off＝全關（JSON 跟沒有 v8 之前逐位元相同＝T8 要給）、all＝全開、清單＝只開列出的；
//                            沒給＝照 content C.v8.rules。開著時 report 多 v8（arg、rules、impl〔engine V8_IMPL〕、cfg 數字快照）；一條都沒生效＝JSON 不多任何欄位。
//                            策略（第 2 棒；engine 的 v8 策略段）：委託買得起就做、盲選扣完留得下 4000 才買、戰利品同分拿帶籤的、醫生整新主力裡沒籤出最多次那張；出牌照舊（會讀的 preview 含籤、新手不看籤）
//     --v8stats              v8 關著也記量尺統計（每格 v8x；量「關」那一組用）。不給、而且 v8 沒有任何一條生效＝不記（T8）
//     --v8pol tie=…,blindKeep=…,mintV=…,signV=…   策略的數字（engine _v8Pol；量測用，出貨不動）
//     v8x（量尺表 dev/v8/build/rulers.mjs）：每格 { bands, runs, by:{段: fights／wins／hands／ko／ko2（打倒他而且你只剋中 ≤2 下＝W2）／tagFx 籤生效幾手／signFlip 靠簽名翻面幾次／w5／w5any}, money{10,15}（W6）, tagLu{11,16}（W4）, run（每趟 run.stats.v8 平均） }；
//       w5＝主打色相同、可出 ≥2 張、其中有籤的手：同一個局面兩份拷貝（帶籤／拿掉籤）各問一次同一支策略，出的那張不一樣＝changed（W5）；w5any＝有籤的可出、可出 ≥2 張就算
//   v9（dev/v9/SPEC.md；底座筆記 dev/v9/build/NOTES-BASE.md；T9 dev/v9/build/t9.sh）：
//     --v9 off|all|duel.raise,tal,…  這一趟生效哪幾條 v9 規則（engine v9Of；--patch 之後套）：off＝全關（JSON 跟沒有 v9 之前逐位元相同＝T9）、all＝每一塊每一條都開、
//                            清單＝只開列出的（名字帶命名空間「塊.規則」，塊＝duel｜tal；只寫 duel 或 tal＝那一整塊全開；規則要是 content C.v9 那一塊 rules 裡有的鍵，不分大小寫）；
//                            沒給＝照 content C.v9 各塊的 rules。有任何一條生效時 report 多 v9（arg、rules〔'duel.raise' 這種全名〕、cfg 快照）；一條都沒生效＝JSON 不多任何欄位。
//                            （底座那一步 content 一條規則都沒有，off、all、沒給三種的 JSON 一樣；對決線打開規則之後只有 off 跟基準逐位元相同＝t9.sh 的 (a)(b)）
//     v9 對決線（dev/v9/SPEC.md 第 1 節；施工筆記 dev/v9/build/NOTES-DUEL.md）：duel.raise 生效時每格多 v9d、report 多 v9duel（各格加總）＝三個數：
//       swap＝他沒照舉的出的比例（有舉牌的手裡 plan.idx ≠ plan.ri；分第 1-2／3-5／6-10／11-15／16+ 位）、may＝掛著「也可能」的手佔有舉牌的手幾成、
//       iron＝鐵則例外數（有舉牌的手裡，他真的出的不是舉的也不是掛也可能的那一張；應為 0）。另記 none（不舉牌的手）、hands、demo（示範偷換演了幾場）。只記主線客人場。
//     --v9demo               每一趟都當成新帳號第一趟（newRun v9demo:true＝第 1 位示範一次偷換）；沒給＝不示範（畫面那一棒才給旗標）
//     --board fav=<箱>,find=<格>,kit=<格>   v9 天賦（dev/v9/build/NOTES-TAL.md）：每一趟開局帶這塊板子（newRun 的 o.board；排＝C.v9.tal.rows 的 id、格＝那一排 nodes 裡的；
//                            例 --board fav=jazz,find=keep,kit=cash、--board kit=swap、--board fav=tw）。沒給＝板子是空的（＝JSON 一個欄位都不多；拿掉 report.v9 之後跟 --v9 off 相同＝t9-tal.sh）。
//                            給了：report 多 board、每格多 talx（第 6／11 位首戰開打前包包與上場的本命張數、一趟買幾張、多看的那一張收下幾成、換一批幾次、結束時的錢）。
//                            帶「換一批」的板子：每輪買完之後還能換就換一批、再照 shopPolicy 買一次（引擎的策略不知道有這一格；只在這裡接）。
//     --favbot               會湊的機器人（量尺 N1；要 --board 有 fav）：包包裡本命唱片還不到 5 張時，戰利品有本命唱片就拿那一張、櫃檯有本命唱片買得起就買一張（每位一張）、
//                            盲選紙上寫著本命箱的那一包買得起就買。只在這支模擬裡接，引擎的策略不動
//     v9 量尺（SPEC 1-4；量尺那一棒的筆記 dev/v9/build/MEASURE.md；詳細見下面「v9 量尺」那一段的註解）：
//       --policies v9label,v9safe,v9reader,v9stake  四支只看畫面的打法（信他／防他／算期望值〔上限〕／看預告）；不在預設清單
//       --v9gates              門檻流程那一格多記量尺（report.v9gates；命令列印「尺、量到、門檻、過不過」一張表）；不給＝輸出逐字不變
//       --v9merge a.json,b.json [--v9base off.json,…]  分段（--i0 分開種子、或同一段分打法跑）合併再算尺；--v9base＝同一批種子 --v9 off 的 novice,thoughtful（走多遠）
//       --v9cond '<json>'／on  只量不開的實驗（照實率看聲望）；--v9dcy '{"t":{"6":0.45}}'  「decoy 看盤面」提案的旁路。兩個都只在 sim 裡做，引擎、content 不動
//   --hpx            v6 第 2 段：JSON 每格多 hpx（首戰開打時聲望滿的比例／平均剩幾成〔分段〕、打贏回多少、冬瓜茶每杯實回／洗唱片、耐聽分段、第一次聽膩在第幾位）；scratchpad v6/s2/design.md
//   --lineupFrom k   上場制從第 k 位那一輪起（newRun lineupFrom；沒給＝content 的 from 11，--safety＝新帳號第一趟 firstRunFrom 11）　--bench n＝每趟替補格（newRun lineupBonus＝樂歷 Lv3；配件側袋另 +1）
//   --lubase <json>  同 n、同 cap、同旗標、上場與耐聽都關的 --json：W2（會讀的到第 50 位 −4～+1 點、一般玩家中位 −3～+1 位、新手第 1–3 位死亡 ≥ 關 −1 點、到第 10 位 ≤ +2 點；n ≥ 4000 才判）、
//                    L1（第 1–5 位首戰勝率 會讀的／新手差 ≤1 點、新手第 1–3 位死亡差 ≤1 點）、W5（門票 on÷off ≥0.8、樂歷 on÷off ≥0.95；樂歷用每趟平均 基本＋路線）
//   --l2base <json>  同旗標、--bench 0 的 --json：L2（這份 --bench ≥1：會讀的到第 50 位 0 ≤ on − off ≤ +3 點；n ≥ 4000 才判）
//   開著時多印「上場」「耐聽」兩張表＋W1（第 16–30 位收新唱片 ≥50%；n ≥1000 才判）、W3（第 16–30 位打出去的唱片裡聽膩的 5–25%）、W4（會讀的花掉 ≥60%）；
//   JSON 每格多 lineup、report 多 lineup（cfg）。關著＝輸出跟沒有這些旗標逐字相同（engine 策略全走 lineupOn(run) 分支）
//   11-21 I-2 施工量測（scratchpad v5/wave-i/build2/m、m4；n4000 會讀的／一般玩家／新手各一支、同一批客人）：出貨數字 from 11、pen 1.5、耐聽 7 格、替補備案 'worn'——
//     會讀的 到第 50 位 18.6→17.0%（−1.6，W2 過）、一般玩家中位 29→29、新手逐值相同（L1、W2 過）；W1 86.0%、W3 7.3%、W4 74.3%、W5 門票 0.92／樂歷 0.98；
//     L2：--bench 1 手動換（'swap'）−0.1 點（≤0）→ 改備案 'worn' +1.1 點（過）；有替補時 W3 掉到 1.4%（聽膩的被自動換下）。from 6 時新手到第 10 位 30.9→37.2%（T2c 破）＝改 11
//   11-21 I-2 sim 棒驗收（scratchpad v5/wave-i/build2/SIM.md、sim/；同一批客人、上場與耐聽同開 vs 全關）：數字照上（沒調）、耐聽 6／7／8 格掃過定 7——
//     n1000 P8 mode all：關 26/26、開 30/30（W1 86.0%、W3 7.0%、W4 74.2%、W5 0.92／0.973）；n4000（會讀的＋新手、一般玩家各一支）：關 17/17＋3/3、開 27/27＋4/4——
//     會讀的 到第 50 位 18.6→17.0%（−1.6）、一般玩家中位 29→29、新手第 1–3 位死 13.7→13.7%、到第 10 位 30.9→30.9%（W2、L1、§9 三條過）；W1 86.0%、W3 7.3%、W4 74.3%、W5 0.92／0.980；
//     L2 'worn' +1.1（'swap' −0.0）；耐聽 6 格 −2.2／W3 8.6%、8 格 −1.3／W3 6.1%；--enc on（上場開）LS1 +0.0、LS3 +0.0、LS5 91.1／75.7%、LS6 2.70／2.40／2.75 手；
//     ?fac=1 三派 n1000 F1 1.06／1.13、F5 25.2／25.7／27.8%、F8 三派平均全過（但異端 --ace heresy --fac n4000 會讀的到第 50 位 25.1→28.0%＝+3.0，只列）。旗標關 n200 smart／--enc on 跟改前位元相同
//   11-22 I-2 修正棒（build2/FINAL.md、fix/sim/）：側袋不佔配件格（smart 器材行看到就買，會讀的 24% 趟）、攤位不再停在上場那一步（上場一律 lineupDue）、寶箱那張換輪算新——
//     n4000 會讀的 到第 50 位 17.4% 對 關 18.6%（−1.3）、一般玩家中位 30 對 29（+1）、新手逐值相同；W1 86.7%、W3 6.4%、W4 74.7%、W5 0.92／0.981；
//     --bench 1（樂歷 Lv3）：會讀的 18.2%（−0.4）、一般玩家中位 +1、L2 +0.9、W3 1.2%（替補分攤＝規格 W3 只判沒替補）；benchMode 'worn2'（兩層才頂上）W3 7.0% 但 L2 −0.3（不採）。
//     出貨 content C.lineup.on／C.wear.on＝true：量「全關」一律寫明 --lineup off（n200 smart／--enc on 跟改前 base 位元相同）
//   第 I 波 I-3a 市集殼（scratchpad v5/wave-i SPEC-I §6.7；engine 的 Market 段；契約 wave-i/build3/CONTRACT.md）：
//   --market on|off  ＝C.waveC.stall.mode 'market'｜'pick'（沒給＝content；施工期間 content 是 'pick'）。開著時多印「市集」兩張表（每輪時段／用掉／收攤剩／還有剩的輪、
//            算命翻第 1／2／3 張、凶籤、冬瓜茶、錄音室 demo／試錄、進了又退出；每種攤出現→被去／排第一個去）＋M3（用掉 2.0–2.8、還有剩 ≥15%）、K1′（被去 15–85%、
//            排第一個去 ≤60%；n ≥1000 才判、有 --copt 只列）；JSON 每格多 mk、report 多 market。關著＝輸出跟沒有這個旗標逐字相同（report.waveC 不多 stall.mode／fair）
//   --copt 市集多收：slotMin（攤的價值低於這個就不去、留時段換錢；預設 0.5）、whim（先去哪一攤的心情，只排順序；預設 0.4）、flips（算命最多翻幾張 1–3；沒給＝錢夠才多翻）、
//            studio（試錄先挑哪條路線 a｜b｜c）。--ladder 多收 marketTiles／fortuneFree／digN（＝樂歷 Lv4／6／7；數字等級時市集開著才有）
//   第 I 波 I-3b 市集新攤（SPEC-I §6.3、§6.7 M1／M2／M4；engine 的 Market 段 I-3b；契約 wave-i/build3b/CONTRACT.md）：
//   --newstalls on|off  ＝C.waveC.stall.fair.newStalls（沒給＝content；施工期間 false）：唱片醫生（洗／重壓）、飲料攤的熱美式／高粱、小物攤的轉蛋機。開著時多印「市集新攤」兩張表
//            （醫生出現→去過、洗幾次／洗掉幾層、壓幾張哪一軸；飲料攤出現→去過、三杯各被點幾成＝M4；小物攤出現→轉過＝M4、第 1／2 轉、六格；喝著熱美式／高粱打的場、高粱多扣；
//            第 30 位上場五張主打軸星 原卡／重壓後／再算聽膩；每趟壓幾張）＋M4（n ≥1000 判；有 --copt 只列）；K1′ 多列唱片醫生；JSON 每格多 ns、report 的市集數字帶 I-3b 的鍵。
//            關著＝輸出跟沒有這個旗標逐字相同（report 拿掉 newStalls／doctor／gacha／drinks.coffee／sorghum）
//   --m2base <json>  M2「重壓不暴衝」：這一份帶 --copt '{"press":"always"}'、--m2base 給同 n、同旗標、'{"press":"never"}' 的 --json；會讀的到第 50 位 always − never ≤ +1 點（n ≥4000 判）
//   --copt 多收（I-3b）：press 'always'｜'never'、gacha 'always'｜'never'、drink 'tea'｜'coffee'｜'sorghum'｜'never'（只喝那杯）、估值旋鈕 teaAt／coffeeAt／coffeeV／coffeeLo／sorgAt／sorgV／sorgLo／gachaV／rich／pressV
// 新帳號＝不帶配件進來（relics []、等級 1）；新手＝novice（明指就剋、半指／不露照常出猜）、會讀的＝thoughtful（精確客人模型）、亂出＝random。同一個 i 不管策略／流程都是同一批客人（common random numbers）。
//   11-17 讀牌加難（scratchpad v5/harder DESIGN §1.2）多兩支：一般玩家＝humanRead（會讀、數字抓大概＝店主學會新規則之後）、舊腦袋＝oldReader（會算照實機率、
//   以為只有一種唬人、不知道會被讀＝店主第一次玩新版）；兩步公式＝formula（舊版懂反讀：上一手照提示剋過，這手出提示同色）。門檻流程多印一張「每手拆解」
// 名詞（照 ../curve/results.md）：深度＝這一趟輸在第幾位（打完 cap 位還沒輸記 cap）；到第 N 位＝深度 ≥ N；不說情＝同一趟在第一次輸的地方切斷；
//   單位死亡率＝到了這一位的趟裡有幾成在這一位結束；首戰＝這一位的第一場（說情重打不算）；懸崖＝相鄰兩個非藏家位（都 ≥200 趟到過）首戰勝率掉最多的地方。
//
// 門檻（SPEC §4 第三棒；全部看 --gate 流程。2026-11-12 先跑一次 --n 2000 再定數字。任一條沒過 process.exitCode = 1）：
//   T1 新手 第 1–3 位死亡 8–15%（2026-11-16 店主「前期太簡單了，沒有挑戰性」；原本 ≤5%＝刻意的暖身，V3 2%、smart 1.5%）：
//      C.trial.curve 第 1–4 位加難（第 1 位就會唬人）後 smart n=2000 9.8%；第 A 波合併（客人第 1 位起照主屬性組牌、easy 也吃放水唬人）掉到 6.8%，
//      q.easy 0.8→0.75 拉回：smart n=1000／2000／4000＝10.4／8.6／9.4%（scratchpad v5/wave-a/merge/FIX.md）。下限 8% 擋退回送分（q.easy 0.9 只有 4.1%、0.85 也只 5.0%）；
//      上限 15% 擋把只會照提示剋的新手卡死在前三位（掃描裡有一組 18.7%）。scratchpad v5/early/PICK.md
//   T1b 會讀的 第 1–3 位死亡 ≤3%（11-16 新增：加的難度要「讀得出唬人就過得去」，不是全面變難；選定組 1.0%）
//   T2 照規劃書 #s3 的目標（主線 11-12 裁定：SPEC 原本照 V3 bare 寫的 8–20 不含獎勵與商店，改回店主的目標）＋11-17 讀牌加難（店主「玩起來太簡單、
//      很容易讀到對方的牌，舊版難度剛好」；DESIGN §1.3–§1.4，原型 n 1000 cap 300 實測在括號）：
//      T2a 一般玩家（humanRead；原本指新手）深度中位數 15–35（原型 25）：「一般玩家走到第 10–30 位」改指會看提示、知道會被唬的人
//      T2c 新手（只會照提示剋）深度中位數 4–8、到第 10 位 15–35%（原型 5、27%）：舊版照剋死在第 5–9 位；只會照提示剋要走不遠
//      T2b 會讀的 到第 50 位 8–30%（原型 15%）；到第 100 位只印、不擋（原本 10–70%：拿掉「出提示色永遠不會被剋」那張安全牌後，後段每手都可能被剋，原型 2%）
//   T3 會讀的 藏家位死亡率是非藏家位的 2–4 倍：第 4–60 位、到過 ≥200 趟的位置合併算（第 1–3 位是前期、另有 T1／T1b 看，不算進來；V3 13–20% 對 5–7%）
//      n ≥ 4000 才照 2–4 倍判（會讀的 n 1000 標準誤約 ±0.15、n 4000 約 ±0.08）；n 更小只列「參考」不計，偏離 2–4 倍超過 2 個標準誤才算沒過（第 B 波合併 11-17）
//   T4 相鄰非藏家位首戰勝率掉 ≤20 點（新手、會讀的各一條；V3 新手第 4→6 位 19 點、會讀的 14 點）
//   T5 一場平均手數：新手 3–4.5（舊版試玩表 3–4 招）；會讀的 2.5–4.5（後段包包變強、一場變短；之後用 C.trial.tiers 難度階梯給高手加難度，店主 11-12 參考 Monster Train）
//   T6 亂出 到第 5 位 ≤5%：第一次跑出 smart 1.5%、none 0.5%、bare 0.05%（亂出第 1 位首戰只贏 2 成，97% 死在第 1–3 位）；留 3 倍餘裕（舊 S3 也是 ≤5%）
//   T7 會讀的比亂出走得遠：深度中位數 ≥ 亂出的 2 倍且至少多 5 位（第一次跑出 smart 90 對 1、bare 14 對 1）
//   R1 讀牌拉開差距（11-17）：會讀的 − 新手 到第 10 位 ≥ 50 點（原型 95 − 27＝68；改版前 97 − 95＝2：讀不讀都一樣）
//   R2 舊讀法會被騙（11-17）：舊腦袋 到第 10 位 55–80%（原型 72%；改版前會讀的 97%）：店主第一次玩新版要被騙到，但不是打不過
//   R3 沒有安全牌（11-17）：跟提示同色 到第 10 位 ≤10%（原型 3%；改版前 47%）；兩步公式 到第 10 位 ≤ 會讀的 −8 點（背公式不能等於會讀）
//   R4 會讀的前 10 位不要變成拼運氣（11-17）：會讀的 第 1–4、6–9 位首戰 ≥92%；第 5、10 位（藏家）≥82%（原型最低 88）
//   11-17 施工後（--n 1000，243 秒）：23/23，旋鈕＝DESIGN 選定組沒調。T1 14.5%（--n 2000 只跑新手／會讀的／亂出：12.6%）、T2a 中位 25、T2c 中位 5／到第 10 位 28.6%、
//      T2b 到第 50 位 14.8%（到第 100 位 2.2%）、R1 66.2 點、R2 72.1%、R3 2.9%／81.4 對 94.8、R4 最低 89（第 10 位）、T3 2.04 倍（貼下緣：掉到 2 以下就 read.rho.boss +.05）
//   第 B 波合併（11-17，5,045 張＋一檔貨；scratchpad v5/wave-b/merge/sim.md、FIX.md）：T3 n 1000 掉到 1.92（--lot off 1.97）。n 4000 只跑會讀的：main 2.18、合併 2.19
//      ＝真值沒變（≥2），是 n 1000 那批亂數偏低 → T3 改成 n ≥ 4000 才判（上面 T3），read.rho 不動（.45／.55／0；調 hard／max 上去、boss 下來 T3 會過，
//      但那是一般位變好過、藏家反而比一般客人少讀你，跟加難相反：n 4000 非藏家死亡率 2.50→2.26%、到第 50 位 16.6→19.3%）。
//      上面「boss +.05」方向不對（會讀的照精確機率變招，讀你越多越好剋；n 1000 同一批亂數：+.05 1.92 沒動、+.15 1.82、−.10 1.96、−.20 2.26）；
//      真要拉 T3 是 boss 往下，但只調 boss −.20 新手過得了第 5 位（T2c 到第 10 位 39%），要連一般位一起看＝難度決定，給店主
//   S5 序章男子（保留 v4 §5.2）：會讀的 ≥97%、平均 ≤4 手；只出最大星 ≥90%；新手（永遠剋提示）≥90%
//   M6 最多 6 手（CFG.maxRounds）；HP 聲望單調 C.trial.guestHp 一般 ≤ 菁英 ≤ 藏家（不靠模擬）
//   第 C 波（SPEC-C §8 定稿；C 波開著才檢查，上面 13 條照舊全看 C 波開著的 smart）：
//   D1 C 波不放水：新帳號 會讀的 到第 50 位 ≤ 現況＋4 點（--dbase 給同 n、同旗標的現況）　D2 新手 到第 10 位 ≤33%（D1／D2 要 --safety＝新帳號第一趟）
//   D3 老玩家不變難也不變簡單（--returning）：會讀的 到第 50 位在現況 ±4 點內　——D1–D3 n ≥ 4000 才判，更小只列參考（跟 T3 一樣）
//   K1 選路有差：會讀的 每種站出現時被選 15–85%（出現 <50 次的站只列）　K2 踢館帖：smart 接帖率（接÷走到那站）20–80%；--copt '{"dare":"always"}' 時接帖那輪首戰勝率比平常少 ≤10 點（第 31 位起）
//   K4 新手 到第 5 位 ≥75%　N1 會讀的 第 15 位起路上的盤重複 ≤10%、一趟新認識 ≥50 張
//   （K1、K2 接帖率只在沒給 --copt 時判；--from 不判 K／N）
//   參考（只印）：E1 會讀的花掉 ≥60%、E2 新手 ≥40%、E3 每輪開頭的錢中位 ≤ 現況 $41,350 的 60%、E4 演唱會 ≤ 基本樂歷 25%、路線 ≤40%、到第 100 位
// 第一次跑（2026-11-12，--n 2000，171 秒）：smart 13/15，沒過的是 T2 會讀的中位 90（平均 103.9）、T5 會讀的 2.57 手。T1／T3–T7 的 SPEC 數字照用、不放寬。
//   會讀的 深度中位／平均（新手）拆解：V3 12／15.8（6／6.6）→ bare 但放水唬人 0（--patch '{"trial":{"curve":{"mercyFeint":0}}}'）12／15.5（6／6.6，逐位對得上 V3）
//   → bare 14／17.1（6／7.1；＋放水唬人）→ relics 18／21.7（8／8.6；＋序章、菁英、藏家給的配件）→ cards 61／67.2（15／14.8；＋客人丟的唱片）
//   → none 68／74.8（15／15.7）→ smart 90／103.9（16／18.8；＋買，幾乎都是櫃檯的屬性加成配件：每趟買唱片 0.2 張、配件 0.96 件，賺 $220,057 只花 $3,113）。
//   主因是獎勵唱片：後段客人的牌經過下限替換（第 14 位起總星 ≥13），拿回來包包平均總星 9.1→13.2，V3 的 harness 包包整趟不換。要改曲線還是改獎勵由主線定。
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const EN = require(path.join(HERE, 'engine.js'));
const C = require(path.join(HERE, 'content.js'));
const { CFG, TIERS } = EN;

// ---------------- args ----------------
const argv = process.argv.slice(2);
const arg = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 && argv[i + 1] != null ? argv[i + 1] : def; };
// --t8base <json 檔>：只給量尺 T8 用（dev/v7/build/t8.sh）。把老闆送的四張（C.gifts）與序章教學課表（C.tutorial）換成檔裡那一份（{gifts, tutorial}；t8.sh 從基準那份 content.js 抽）。
//   2026-12-10（v7 試玩回饋二）教學改成每一手出最高軸、禮物換了三張 → --v7 off 的 JSON 一定跟基準不一樣，那是內容改動不是規則改動；
//   T8 要比的是「引擎與 sim 沒變」，所以量的時候把這兩塊換回基準。不寫進 report（JSON 才比得出逐位元相同）；其他量測不要用。
const T8BASE = arg('t8base', null);
if (T8BASE) {
  const J = JSON.parse(fs.readFileSync(path.resolve(T8BASE), 'utf8'));
  if (!J || !J.gifts || !J.tutorial || !J.tutorial.script) { console.error('--t8base：檔裡要有 gifts 與 tutorial（含 script）'); process.exit(2); }
  for (const id of Object.values(J.gifts).flat()) if (!C.cards[id]) { console.error('--t8base：現在的卡池沒有 ' + id); process.exit(2); }
  C.gifts = J.gifts; C.tutorial = Object.assign({}, C.tutorial, J.tutorial);
}
const N = +arg('n', 2000);
const MODE = arg('mode', 'all');
const CAP = +arg('cap', 300);
const TIER = +arg('tier', 0);
const APEX = argv.includes('--apex');
const ACE_LV = +arg('aceLv', 0) | 0;   // v6 第 3 段：--aceLv 2｜3＝王牌養成等級（量 Lv2／Lv3 強度；新存檔＝1）
const APEX0 = argv.includes('--apex0');   // v6 第 3 段：content.assist 開著時強制現行 7 星（＝網址 ?apex=0；量「只有開局 5 張」用）
const NO_THIN = argv.includes('--no-thin');
const HPX = argv.includes('--hpx');   // v6 第 2 段（scratchpad v6/s2/design.md）：JSON 每格多 hpx＝首戰開打時聲望（滿的比例、平均剩幾成，分段）、打贏回多少、冬瓜茶、耐聽分段；不給＝輸出逐字
const APEX_ACE = arg('apex-ace', null);
if (APEX_ACE && !(C.cards[APEX_ACE] && EN.apexList(C, C.cards[APEX_ACE].tier).some(x => x.card === APEX_ACE))) { console.error('--apex-ace 要是 C.apexTrial 名單裡的頂點卡 id'); process.exit(2); }
if (APEX_ACE && !APEX) { console.error('--apex-ace 要跟 --apex 一起用'); process.exit(2); }
const ACE_T = arg('ace', null);
if (ACE_T && !TIERS.includes(ACE_T)) { console.error('--ace ' + TIERS.join('|')); process.exit(2); }
if (ACE_T && APEX_ACE && C.cards[APEX_ACE].tier !== ACE_T) { console.error('--ace 跟 --apex-ace 那張的派不同'); process.exit(2); }
const UNLOCK = argv.includes('--unlock');
const APEX_PARAMS = arg('apex-params', null) ? JSON.parse(arg('apex-params').startsWith('@') ? fs.readFileSync(arg('apex-params').slice(1), 'utf8') : arg('apex-params')) : null;   // @檔名＝從檔案讀
if (APEX_PARAMS && !APEX) { console.error('--apex-params 要跟 --apex 一起用'); process.exit(2); }
if (APEX_PARAMS) for (const id of Object.keys(APEX_PARAMS)) {
  const e = TIERS.flatMap(t => EN.apexList(C, t)).find(x => x.id === id);
  if (!e) { console.error('--apex-params：沒有能力 ' + id); process.exit(2); }
  const o = APEX_PARAMS[id];
  if (o.hold) { if (!e.hold) { console.error('--apex-params：' + id + ' 不是留著型'); process.exit(2); } e.hold = Object.assign({}, e.hold, { params: Object.assign({}, e.hold.params, o.hold) }); }
  const pp = Object.assign({}, o); delete pp.hold;
  if (e.op === 'combo' && Object.keys(pp).length) {                     // 兩個原語合一：{"ops":[…]}＝整組換掉；平的鍵（{"n":2}）＝蓋到組裡有這個參數的原語（沒有任何原語有它＝報錯，不默默不改）
    const ops = Array.isArray(pp.ops) ? pp.ops.map(x => ({ op: x.op, params: Object.assign({}, x.params) })) : (e.params.ops || []).map(x => ({ op: x.op, params: Object.assign({}, x.params) }));
    for (const [k, v] of Object.entries(pp)) {
      if (k === 'ops') continue;
      const byOp = ops.filter(x => x.op === k);                           // {"mirrorPlus":{"n":2}}＝只改組裡那個原語
      if (byOp.length && v && typeof v === 'object') { for (const x of byOp) Object.assign(x.params, v); continue; }
      const hit = ops.filter(x => k in (x.params || {}));
      if (!hit.length) { console.error('--apex-params：' + id + ' 是 combo（' + ops.map(x => x.op).join('＋') + '），沒有參數 ' + k + '；整組換用 {"ops":[…]}'); process.exit(2); }
      for (const x of hit) x.params[k] = v;
    }
    e.params = { ops };
  } else if (Object.keys(pp).length) e.params = Object.assign({}, e.params, pp);
}
const JSON_OUT = arg('json', null);
const ALL_FLOWS = ['smart', 'none', 'bare', 'cards', 'relics'];
const FLOWS = arg('flows', 'smart,none,bare').split(',').filter(Boolean);
const GATE = arg('gate', 'smart');
for (const f of FLOWS) if (!ALL_FLOWS.includes(f)) { console.error('--flows ' + ALL_FLOWS.join('|')); process.exit(2); }
if (!ALL_FLOWS.includes(GATE)) { console.error('--gate ' + ALL_FLOWS.join('|')); process.exit(2); }
if (!['all', 'runs', 'man'].includes(MODE)) { console.error('--mode all|runs|man'); process.exit(2); }
if (!(CAP >= 5)) { console.error('--cap ≥ 5'); process.exit(2); }
if (arg('set', null)) for (const kv of arg('set').split(',')) {
  const [k, v] = kv.split('=');
  if (!(k in CFG)) throw new Error('unknown CFG ' + k);
  CFG[k] = v === 'true' ? true : v === 'false' ? false : +v;
}
if (arg('data', null)) {
  const dir = path.resolve(arg('data'));
  const cards = require(path.join(dir, 'cards.js')), bins = require(path.join(dir, 'bins.js'));
  const B = (bins.shops && bins.shops.dip) || bins.bins || {};
  for (const id of Object.keys(C.cards)) if (!cards[id]) console.error('--data: cards.js 沒有 ' + id + '（沿用本地的）');
  C.cards = Object.assign({}, C.cards, cards);
  C.bins = {}; for (const k of Object.keys(B)) if (B[k] && Array.isArray(B[k].pool)) C.bins[k] = Object.assign({}, B[k]);
  C.deriveAll(C);                                                         // 箱子的 all（第 2 檔起的來源）照換過的卡重推；推不出來＝engine 退回 pool＋lotWarn（結尾印警告）
  console.log('--data ' + dir + '：卡 ' + Object.keys(C.cards).length + ' 張、箱子 ' + Object.keys(C.bins).join(' '));
}
const deepMerge = (t, s) => { for (const k in s) { if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && t[k] && typeof t[k] === 'object') deepMerge(t[k], s[k]); else t[k] = s[k]; } return t; };
// 第 B 波旗標（見檔頭）：--lot off＝--patch '{"lot":{"on":false}}'（先套，--patch 可以再蓋）
const LOT_ARG = arg('lot', null);
if (LOT_ARG != null && !['on', 'off'].includes(LOT_ARG)) { console.error('--lot on|off'); process.exit(2); }
if (LOT_ARG) deepMerge(C, { lot: { on: LOT_ARG === 'on' } });
// 第 C 波旗標（見檔頭）：--wc 先套（off＝全關＋客人補償關）、--patch 再蓋
const WC_ARG = arg('wc', null);
if (WC_ARG === 'off') deepMerge(C, { waveC: { loot: { on: false }, chest: { on: false }, stall: { on: false }, safety: { on: false } }, trial: { guestHpSteps: [] } });
else if (WC_ARG) { C.waveC = C.waveC || {}; deepMerge(C.waveC, JSON.parse(WC_ARG)); }
if (arg('patch', null)) deepMerge(C, JSON.parse(arg('patch')));
// v6 第 4 段（見檔頭）：--gear2 on|off（--patch 之後套）
const G2_ARG = arg('gear2', null);
if (G2_ARG != null && !['on', 'off'].includes(G2_ARG)) { console.error('--gear2 on|off'); process.exit(2); }
if (G2_ARG && C.gear2 && typeof C.gear2 === 'object') C.gear2.on = G2_ARG === 'on';
const G2_ON = !!(EN.g2On && EN.g2On(C));
// v7（見檔頭）：--v7 off|all|<清單>（--patch 之後套；沒給＝照 content C.v7）、--v7stats、--v7t7
const V7_ARG = arg('v7', null);
if (V7_ARG != null && !(['off', 'all'].includes(V7_ARG) || (V7_ARG.split(',').filter(Boolean).length && V7_ARG.split(',').every(k => EN.V7_RULES.includes(k))))) { console.error('--v7 off|all|' + EN.V7_RULES.join(',') + '（清單用逗號）'); process.exit(2); }
const V7_WANT = V7_ARG == null ? undefined : EN.v7Parse(V7_ARG);        // undefined＝照 content、false＝全關、'all'、[規則…]
const V7_EFF = EN.v7Of(C, { v7: V7_WANT });                             // 這次模擬生效的快照（null＝舊規則）
if (V7_ARG != null && V7_ARG !== 'off' && !V7_EFF) { console.error('--v7 ' + V7_ARG + '：content 的 C.v7.on 關著（或沒有 C.v7），開不了'); process.exit(2); }
const V7_STATS = !!V7_EFF || argv.includes('--v7stats');
const V8_ARG = arg('v8', null);
if (V8_ARG != null && !(['off', 'all'].includes(V8_ARG) || (V8_ARG.split(',').filter(Boolean).length && V8_ARG.split(',').every(k => EN.V8_RULES.includes(k))))) { console.error('--v8 off|all|' + EN.V8_RULES.join(',') + '（清單用逗號）'); process.exit(2); }
const V8_WANT = V8_ARG == null ? undefined : EN.v8Parse(V8_ARG);        // undefined＝照 content、false＝全關、'all'、[規則…]
const V8_EFF = EN.v8Of(C, { v8: V8_WANT });                             // 這次模擬生效的快照（null＝沒有 v8）
if (V8_ARG != null && V8_ARG !== 'off' && !V8_EFF) { console.error('--v8 ' + V8_ARG + '：content 的 C.v8.on 關著（或沒有 C.v8），開不了'); process.exit(2); }
const V8_STATS = !!V8_EFF || argv.includes('--v8stats');                // v8 量尺統計（每格 v8x）：v8 有規則生效或 --v8stats（量「v8 關」那一組用）才記
const V8_POLARG = arg('v8pol', null);                                   // --v8pol tie=0.05,blindKeep=4000,mintV=0.8,signV=2（策略的數字；engine _v8Pol；量測用，出貨不動）
if (V8_POLARG) for (const kv of V8_POLARG.split(',')) { const [k, x] = kv.split('='); if (!EN._v8Pol || !(k in EN._v8Pol) || !(+x >= 0)) { console.error('--v8pol tie=…,blindKeep=…,mintV=…,signV=…'); process.exit(2); } EN._v8Pol[k] = +x; }
// v9（見檔頭）：--v9 off|all|<清單>（--patch 之後套；沒給＝照 content C.v9）。清單的名字＝塊（duel｜tal＝那一整塊）或「塊.規則」（規則＝content 那一塊 rules 的鍵，不分大小寫）
const V9_ARG = arg('v9', null);
// 片況（v13；engine「片況」那一段）：--cond off＝新的一趟照舊用聽膩（對照）；沒給＝照 content C.cond。--kx <檔>＝每趟一筆（走到第幾位、錢、壞掉哪幾張、洗片、找到、買回來、補唱片）
// v15（dev/v15/SPEC.md）：--v15 off＝新的一趟不要 v15（片況舊數字、沒有剛洗好的加成；＝網址 ?v15=0）；沒給＝照 content C.v15
const V15_OFF = arg('v15', null) === 'off', WASH = arg('wash', null);
const V17_ARG = arg('v17', null), X17NO = String(arg('x17no', '') || '').split(',').filter(Boolean), CAT17 = +arg('cat', 0) || 0, W17T = {};   // v17（檔頭 --v17）
if (arg('c17', null)) deepMerge(C.v17, JSON.parse(String(arg('c17', null))[0] === '@' ? fs.readFileSync(arg('c17', null).slice(1), 'utf8') : arg('c17', null)));   // --c17 @檔名｜'{"late":{"hp":2}}'＝只在這次模擬裡改 C.v17 的數字
const V16_ARG = arg('v16', null), UP16 = arg('up', 'smart'), SHOP16 = {}, AP16 = arg('ap', null), EVK = arg('evskill', null);   // v16（檔頭 --v16）
for (const k of ['wall', 'ev']) if (arg(k, null) != null) SHOP16[k] = arg(k, null);
if (!['never', 'always', 'smart'].includes(UP16) || [AP16, SHOP16.wall, SHOP16.ev].some(x => x != null && x !== 'never')) { console.error('--up never｜always｜smart；--wall never、--ap never、--ev never'); process.exit(2); }
const shop16 = pol => { const o = Object.assign({}, NO_THIN ? { thin: false } : null, SHOP16); if (!EN.v16Has) return NO_THIN ? o : undefined; o.evSkill = EVK != null ? +EVK : ({ novice: 0.5, humanRead: 0.75, thoughtful: 0.85 })[pol] || 0.75; if (X17NO.length) o.x17no = X17NO; return o; };
const W16T = {};                                                         // 每支策略每一趟的 v16 帳（最後印表）
if (!['off', 'settle', 'shop', null].includes(WASH)) { console.error('--wash off｜settle｜shop（沒給＝小結算先洗、來客前再洗）'); process.exit(2); }
if (!['off', null].includes(arg('v15', null))) { console.error('--v15 off（沒給＝照 content C.v15）'); process.exit(2); }
const COND_OFF = arg('cond', null) === 'off', KXF = arg('kx', null), KX = KXF ? [] : null;
if (KX) process.on('exit', () => fs.writeFileSync(KXF, JSON.stringify(KX)));
const V9_NAMES = (EN.V9_NS || []).flatMap(ns => [ns].concat(Object.keys((C.v9 && C.v9[ns] && C.v9[ns].rules) || {}).map(k => (ns + '.' + k).toLowerCase())));
if (V9_ARG != null && !(['off', 'all'].includes(V9_ARG) || (V9_ARG.split(',').filter(Boolean).length && V9_ARG.split(',').every(k => V9_NAMES.concat('ace').includes(k.trim().toLowerCase()))))) { console.error('--v9 off|all|ace,' + V9_NAMES.join(',') + '（清單用逗號；只寫塊名＝那一整塊）'); process.exit(2); }
if (arg('tree', null) === 'off' && C.v9 && C.v9.tal && C.v9.tal.rules) C.v9.tal.rules.fac = false;   // --tree off：天賦樹整套關掉
const V9_WANT = V9_ARG == null ? undefined : EN.v9Parse(V9_ARG);        // undefined＝照 content、false＝全關、'all'、[名字…]
// v10 王牌那一層（C.v9.ace）不進快照、看 content 的開關：--v9 off、或清單裡沒寫 ace＝關（跟畫面 ?v9=0 一樣，王牌回到 C.assist 那一套）；沒給、all＝照 content
if (V9_ARG != null && V9_ARG !== 'all' && !V9_ARG.split(',').some(k => k.trim().toLowerCase() === 'ace') && C.v9 && C.v9.ace) C.v9.ace.on = false;
const V9_EFF = EN.v9Of(C, { v9: V9_WANT });                             // 這次模擬生效的快照（null＝沒有 v9；content 一條規則都沒有的時候 all 也是 null）
if (V9_ARG != null && V9_ARG !== 'off' && !(C.v9 && C.v9.on === true)) { console.error('--v9 ' + V9_ARG + '：content 的 C.v9.on 關著（或沒有 C.v9），開不了'); process.exit(2); }
const V9_DEMO = argv.includes('--v9demo');                              // v9 對決線：每一趟都帶示範偷換的旗標（沒給＝不帶）
const V9D_ON = !!(V9_EFF && V9_EFF.duel && V9_EFF.duel.rules && V9_EFF.duel.rules.raise);   // v9 對決線的三個數（duel.raise 生效才記、JSON 才多 v9d／v9duel）
const V9D_ALL = [];                                                      //   每一格的累計（最後加總成 report.v9duel）
const V9_RULES_ON = V9_EFF ? Object.keys(V9_EFF).flatMap(ns => Object.keys(V9_EFF[ns].rules).map(k => ns + '.' + k)) : [];   // 生效的規則（全名）
// v9 天賦（見檔頭）：--board fav=<箱>,find=<格>,kit=<格>（每一趟開局帶的板子）、--favbot（會湊的機器人）。板子照這次生效的快照驗（那一排、那一格的規則要開著）
const BOARD_ARG = arg('board', null), FAVBOT = argv.includes('--favbot');
const BOARD = (() => {
  if (BOARD_ARG == null) return null;
  const K = V9_EFF && V9_EFF.tal ? EN.talCfg(Object.assign({}, C, { v9: Object.assign({}, C.v9, { on: true, tal: Object.assign({}, C.v9.tal, { rules: V9_EFF.tal.rules }) }) })) : null;
  const die = m => { console.error('--board ' + BOARD_ARG + '：' + m + '（寫法 fav=<箱>,find=<格>,kit=<格>；排 ' + (K ? K.rows.map(R => R.id + (R.id === 'fav' ? '＝' + K.bins.join('|') : '＝' + R.nodes.join('|'))).join('、') : '（沒有）') + '）'); process.exit(2); };
  if (!K) die('這次模擬沒有天賦板子（C.v9.tal 的規則沒開，或 --v9 把它關了）');
  const b = {};
  for (const kv of BOARD_ARG.split(',').filter(Boolean)) {
    const [k, v] = kv.split('='), R = K.rows.find(x => x.id === k);
    if (!R || !v || k in b) die('不認得「' + kv + '」');
    if (R.id === 'fav' ? !K.bins.includes(v) : !R.nodes.includes(v)) die('「' + k + '」那一排沒有「' + v + '」');
    b[k] = v;
  }
  for (const R of K.rows) if (R.fav && b[R.id] && !b.fav) die('「' + R.id + '」那一排要先有本命（fav=<箱>）');
  if (!Object.keys(b).length) die('一格都沒有');
  return b;
})();
if (FAVBOT && !(BOARD && BOARD.fav)) { console.error('--favbot 要跟 --board fav=<箱>,… 一起用'); process.exit(2); }
// 天賦樹（見檔頭）：--tree、--give。TREE_FOR(派)＝newRun 的 o.tree（沒有＝null）
const TREE_ARG = arg('tree', null), GIVE_SWAP = arg('give', null) === 'swap';
const TREE_FOR = (() => {
  if (TREE_ARG == null || TREE_ARG === 'off') return () => null;
  const F = V9_EFF && V9_EFF.tal ? V9_EFF.tal.fac : null, die = m => { console.error('--tree ' + TREE_ARG + '：' + m); process.exit(2); };
  if (!F || !V9_EFF.tal.rules.fac) die('這次模擬沒有天賦樹（C.v9.tal.rules.fac 沒開）');
  if (TREE_ARG[0] === '{') { const J = JSON.parse(TREE_ARG); return t => (J.sub ? J : J[t] ? { [t]: J[t] } : null); }   // 有副修＝整段照給（sub、rows 一起）
  const [n0, picks = ''] = TREE_ARG.split(':'), P = {}; if (n0 !== 'full' && !/^\d+$/.test(n0)) die('要 full、幾點，或一段 JSON');
  for (const kv of picks.split(',').filter(Boolean)) { const [t, v = ''] = kv.split('='); if (!F.rows[t]) die('沒有這一派 ' + t); P[t] = v.split('+'); for (const id of P[t]) if (!F.nodes[t][id]) die(t + ' 沒有這一格 ' + id); }
  return t => {
    let left = n0 === 'full' ? 1e9 : +n0; const out = {};
    for (const R of F.rows[t]) for (const id of R.one ? [R.nodes.find(x => (P[t] || []).includes(x)) || R.nodes[0]] : R.nodes) { const k = Math.min(left, F.nodes[t][id].max || 1); if (k > 0) { out[id] = k; left -= k; } }
    return Object.keys(out).length ? { [t]: out } : null;
  };
})();
const FAV_GOAL = 5;                                                     // 會湊的機器人湊到幾張就照原本的策略（N1 的第二個門檻）
const BOARD_SWAP = !!BOARD && Object.values(BOARD).includes('swap');
const V7_T7POL = arg('v7t7', 'v7reader');
// --v7lite（E3）：手型統計照記，但不跑對照策略（每手六支對照、T7 拿掉配件、每場同場對打）＝快很多；T1／T3 第三格／T4／T7 那幾列量不到，深度、T2、T9、耐聽、T12 照量。
//   不取亂數、不改狀態（那幾樣本來就只在拷貝上算），所以每一趟的結果跟不加這個旗標逐手相同
const V7_LITE = argv.includes('--v7lite');
// --v7pol lu=0,bag=0,shop=0（量測用的對照：把 v7 的上場整組挑／包包強度／買唱片門檻各自退回舊算法；沒給＝不動；engine _v7Pol）、--v7look k,g（規劃休息的兩個係數；engine _v7Look）
const V7_POLARG = arg('v7pol', null), V7_LOOKARG = arg('v7look', null);
if (V7_POLARG) for (const kv of V7_POLARG.split(',')) { const [k, x] = kv.split('='); if (!EN._v7Pol || !(k in EN._v7Pol)) { console.error('--v7pol lu=0|1,bag=0|1,shop=0|1'); process.exit(2); } EN._v7Pol[k] = x !== '0'; }
if (V7_LOOKARG) { const [k, g] = V7_LOOKARG.split(',').map(Number); if (!(k >= 0)) { console.error('--v7look k[,g]'); process.exit(2); } EN._v7Look.k = k; if (g >= 0) EN._v7Look.g = g; }
if (!EN.policies[V7_T7POL]) { console.error('--v7t7：沒有策略 ' + V7_T7POL); process.exit(2); }
// 第 D 波棒二（見檔頭）：--fac 三流派、--nofacpick 本派選項不出、--facfx 疊進被動 fx（--patch 之後套）
const FAC = argv.includes('--fac');
const NOFACPICK = argv.includes('--nofacpick');
const FACFX = arg('facfx', null) ? JSON.parse(arg('facfx')) : null;
if ((NOFACPICK || FACFX) && !FAC) { console.error('--nofacpick／--facfx 要跟 --fac 一起用'); process.exit(2); }
if (FAC && !EN.facCfg(C)) { console.error('--fac：content 沒有 C.factions（或 on:false）'); process.exit(2); }
if (FACFX) for (const t of Object.keys(FACFX)) {
  if (!TIERS.includes(t) || !FACFX[t] || typeof FACFX[t] !== 'object') { console.error('--facfx 的鍵要是 ' + TIERS.join('|') + '，值是物件'); process.exit(2); }
  C.factions[t].fx = Object.assign({}, C.factions[t].fx, FACFX[t]);
}
if (NOFACPICK) C.factions.levelEvery = 0;
const FACTAL_ARG = arg('factal', null);                                   // 第 D 波棒三派樹（見檔頭）
if (FACTAL_ARG && !FAC) { console.error('--factal 要跟 --fac 一起用'); process.exit(2); }
const FACTAL_FOR = !FACTAL_ARG ? null : (ace => {
  const all = EN.treeNodes(C, ace), lv = n => n.op === 'deep' ? Math.max(1, n.max | 0) : 1;
  if (['full', 'a', 'b'].includes(FACTAL_ARG)) return Object.fromEntries(all.filter(n => !n.soon && (FACTAL_ARG === 'full' || n.id[0] === FACTAL_ARG)).map(n => [n.id, lv(n)]));
  return JSON.parse(FACTAL_ARG);
});
// 第 I 波 I-1 翻面（見檔頭）：--encore on|off（--patch 之後套）、--encpol 量上界
const ENC_ARG = arg('encore', null);
if (ENC_ARG != null && !['on', 'off'].includes(ENC_ARG)) { console.error('--encore on|off'); process.exit(2); }
if (ENC_ARG && C.encore && typeof C.encore === 'object') C.encore.on = ENC_ARG === 'on';
const ENC_ON = !!(EN.encCfg && EN.encCfg(C));
const ENCPOL = argv.includes('--encpol');
if (ENCPOL && !ENC_ON) { console.error('--encpol 要翻面開著（不要 --encore off）'); process.exit(2); }
// --encset '{"<能力 id>":{"when":"caught","give":"heal"}}'＝試調頂點卡的翻面（只在這次模擬裡蓋 C.apexTrial 那幾張的 encore；@檔名＝從 JSON 檔讀；不改 content.js）
const ENCSET = arg('encset', null) ? JSON.parse(arg('encset').startsWith('@') ? fs.readFileSync(arg('encset').slice(1), 'utf8') : arg('encset')) : null;
if (ENCSET && !ENC_ON) { console.error('--encset 要翻面開著'); process.exit(2); }
if (ENCSET) for (const id of Object.keys(ENCSET)) {
  const e = TIERS.flatMap(t => EN.apexList(C, t)).find(x => x.id === id), v = ENCSET[id];
  if (!e) { console.error('--encset：沒有能力 ' + id); process.exit(2); }
  if (!v || !EN.ENC_WHEN.includes(v.when) || !EN.ENC_GIVE.includes(v.give)) { console.error('--encset：' + id + ' 的 when 要是 ' + EN.ENC_WHEN.join('|') + '、give 要是 ' + EN.ENC_GIVE.join('|')); process.exit(2); }
  e.encore = { when: v.when, give: v.give };
}
// 活店第二階段切磋（見檔頭；--patch 之後套）：--enc on|off（預設 off＝輸出跟沒有這個旗標逐字相同）、--enc-policy、--enc-reward、--encbase、--trace
const SPAR_ARG = arg('enc', null);
if (SPAR_ARG != null && !['on', 'off'].includes(SPAR_ARG)) { console.error('--enc on|off'); process.exit(2); }
const SPAR_ON = SPAR_ARG === 'on';
const SPAR_POL = arg('enc-policy', 'smart'), SPAR_REW_ARG = arg('enc-reward', null);
if (!EN.SPAR_POLICIES.includes(SPAR_POL)) { console.error('--enc-policy ' + EN.SPAR_POLICIES.join('|')); process.exit(2); }
if (SPAR_REW_ARG != null && !EN.SPAR_MODES.includes(SPAR_REW_ARG)) { console.error('--enc-reward ' + EN.SPAR_MODES.join('|')); process.exit(2); }
if (!SPAR_ON && (argv.includes('--enc-policy') || SPAR_REW_ARG != null || arg('encbase', null))) { console.error('--enc-policy／--enc-reward／--encbase 要跟 --enc on 一起用'); process.exit(2); }
if (SPAR_ON) C.encounter = Object.assign({}, C.encounter || {}, { on: true }, SPAR_REW_ARG ? { reward: SPAR_REW_ARG } : {});
const SPAR_REW = SPAR_ON ? EN.sparMode(C) : null;
const ENCBASE = arg('encbase', null) ? JSON.parse(fs.readFileSync(arg('encbase'), 'utf8')) : null;
const TRACE = arg('trace', null), TRACE_OUT = TRACE ? {} : null;
// 第 I 波 I-2 上場＋耐聽（見檔頭；--patch 之後套）
const LU_ARG = arg('lineup', null), WR_ARG = arg('wear', null) != null ? arg('wear', null) : LU_ARG;
if (LU_ARG != null && !['on', 'off'].includes(LU_ARG)) { console.error('--lineup on|off'); process.exit(2); }
if (WR_ARG != null && !['on', 'off'].includes(WR_ARG)) { console.error('--wear on|off'); process.exit(2); }
if (LU_ARG) C.lineup = Object.assign({}, C.lineup || {}, { on: LU_ARG === 'on' });
if (WR_ARG) C.wear = Object.assign({}, C.wear || {}, { on: WR_ARG === 'on' });
const LU_ON = !!EN.luCfg(C).on, WR_ON = !!EN.wearCfg(C).on, LUX = LU_ON || WR_ON;
const LU_FROM = arg('lineupFrom', null) != null ? +arg('lineupFrom') : null, BENCH = arg('bench', null) != null ? +arg('bench') : null;
const WEAR_FROM = arg('wearFrom', null) != null ? +arg('wearFrom') : null;   // v6 第 2 段：耐聽從第 k 位那一輪起（newRun wearFrom；沒給＝content C.wear.start／startFirstRun，都沒有＝跟上場制）
if (WEAR_FROM != null && !(Number.isInteger(WEAR_FROM) && WEAR_FROM >= 1)) { console.error('--wearFrom k（≥1 的整數）'); process.exit(2); }
if (LU_FROM != null && !(Number.isInteger(LU_FROM) && LU_FROM >= 1)) { console.error('--lineupFrom k（≥1 的整數；v6 第 2 段放寬：1＝第 1 輪起）'); process.exit(2); }
if (BENCH != null && !(Number.isInteger(BENCH) && BENCH >= 0 && BENCH <= 2)) { console.error('--bench n（0–2）'); process.exit(2); }
if ((LU_FROM != null && !LUX) || (BENCH != null && !LU_ON)) { console.error('--lineupFrom／--bench 要上場制開著（--lineup on）'); process.exit(2); }
const LUBASE = arg('lubase', null) ? JSON.parse(fs.readFileSync(arg('lubase'), 'utf8')) : null, L2BASE = arg('l2base', null) ? JSON.parse(fs.readFileSync(arg('l2base'), 'utf8')) : null;
if ((LUBASE || L2BASE) && !LUX) { console.error('--lubase／--l2base 要上場制開著'); process.exit(2); }          // LS0(c)：每一趟主線每場開打種子（duel.e.hkey）＋每次配件獎勵（pending.relics）
// 第 I 波 I-3a 市集（見檔頭；--patch 之後套）：--market on|off＝C.waveC.stall.mode 'market'｜'pick'（沒給＝content）
const MK_ARG = arg('market', null);
if (MK_ARG != null && !['on', 'off'].includes(MK_ARG)) { console.error('--market on|off'); process.exit(2); }
if (MK_ARG) { C.waveC = C.waveC || {}; C.waveC.stall = Object.assign({}, C.waveC.stall || {}, { mode: MK_ARG === 'on' ? 'market' : 'pick' }); }
const MK_ON = !!EN.fairOn(C);
// 第 I 波 I-3b 市集新攤（見檔頭）：--newstalls on|off＝C.waveC.stall.fair.newStalls（沒給＝content；施工期間 false）；--m2base＝M2 的 press never 那份 --json
const NS_ARG = arg('newstalls', null);
if (NS_ARG != null && !['on', 'off'].includes(NS_ARG)) { console.error('--newstalls on|off'); process.exit(2); }
if (NS_ARG) { C.waveC = C.waveC || {}; C.waveC.stall = Object.assign({}, C.waveC.stall || {}); C.waveC.stall.fair = Object.assign({}, C.waveC.stall.fair || {}, { newStalls: NS_ARG === 'on' }); }
const NS_ON = MK_ON && !!EN.nsOn(C);
if (NS_ARG === 'on' && !MK_ON) { console.error('--newstalls on 要市集開著（不要 --market off）'); process.exit(2); }
const M2BASE = arg('m2base', null) ? JSON.parse(fs.readFileSync(arg('m2base'), 'utf8')) : null;
// newStalls 關著：report 的市集數字拿掉 I-3b 的鍵（JSON 跟 I-3a 位元相同）
const fairOut = F => { if (NS_ON || !F) return F; const { newStalls, doctor, gacha, ...rest } = F; if (rest.drinks) rest.drinks = Object.fromEntries(Object.entries(rest.drinks).filter(([k]) => k !== 'coffee' && k !== 'sorghum')); return rest; };
const ENC_KEYS = ['ace:caught','ace:combo2', 'apex:caught', 'apex:combo2', 'apex:sameWin', 'apex:lowhp'];   // 翻面逐條件表的欄位順序（其他照出現順序接在後面）
const FAC_KEYS = EN.FAC_NOTE_ORDER.concat(['cut', 'deep']);              // duel.stats.fac 的鍵（結果行小字＋本派選項「每場第一次被剋少扣」）＋棒三深耕多回的聲望（finishFight out.deep）
const FAC_OWN = { hall: ['full', 'tieCost'], pearl: ['borrow', 'underdog', 'cCost'], heresy: ['crit', 'crit2', 'loseCost'] };   // F4：被動或代價觸發的手（三派互斥）
const WCC = EN.wcCfg(C), WC_ON = !!(WCC.loot.on || WCC.chest.on || WCC.stall.on || WCC.safety.on);
const COPT = JSON.parse(arg('copt', '{}')), COPT_SET = Object.keys(COPT).length > 0;
if (arg('ap', null) != null) COPT.ap = arg('ap', null);                  // v16 --ap never
const SAFETY = argv.includes('--safety');
const FROM = arg('from', null) != null ? +arg('from') : null;
if (FROM != null && !(Number.isInteger(FROM) && FROM > 1 && EN.isCheckpoint(FROM, C))) { console.error('--from N（N 要是中繼點：' + [10, 20, 30, 50, 75, 100].join('／') + '…）'); process.exit(2); }
const FROM_RELICS = (arg('from-relics', '') || '').split(',').filter(Boolean);
const RET_ARG = arg('returning', null);
const RET_PREV = RET_ARG && /^prev(:\d+)?$/.test(RET_ARG) ? true : false;   // v7 C3 對照：帶上一趟的配件開局（見檔頭）
const RET_K = RET_PREV ? Math.min(CFG.relicMax, RET_ARG.includes(':') ? +RET_ARG.split(':')[1] : (V7_EFF && V7_EFF.rules.c3 && Number.isInteger(V7_EFF.carry) ? V7_EFF.carry : 3)) : 0;
const RET_RELICS = RET_ARG && !RET_PREV ? RET_ARG.split(',').filter(Boolean) : null;
const RET_ANY = !!(RET_RELICS || RET_PREV), RET_REP = RET_RELICS || (RET_PREV ? { prev: RET_K } : null);
const GIVE_RELICS = (arg('give', '') || '').split(',').filter(Boolean);   // v6 第 4 段：開局多帶這幾件（照打序章；見檔頭）
for (const id of FROM_RELICS.concat(RET_RELICS || [], GIVE_RELICS)) if (!(C.relics || {})[id]) { console.error('沒有配件 ' + id); process.exit(2); }
if ((FROM || SAFETY || COPT_SET) && !WC_ON) { console.error('--from／--safety／--copt 要 C 波開著（不要 --wc off）'); process.exit(2); }
const DBASE = arg('dbase', null) ? JSON.parse(fs.readFileSync(arg('dbase'), 'utf8')) : null;
const CPBASE = arg('cpbase', null) ? JSON.parse(fs.readFileSync(arg('cpbase'), 'utf8')) : null;   // C1：中繼點開局的「從頭打」對照（新帳號 會讀的 smart）
const LOT_ON = !!EN.lotCfg(C).on;
const BROWSE = +arg('browse', 16);
if (!(Number.isInteger(BROWSE) && BROWSE >= 1)) { console.error('--browse k（1–16 的整數；16＝全看）'); process.exit(2); }
// 第 D 波棒一（見檔頭）：--talent 主幹固定檔位、--ladder 階梯（seedMax／relicPick／goldAdd）、--posmax
const TALENT = arg('talent', null) ? JSON.parse(arg('talent')) : null;
if (TALENT) for (const k of Object.keys(TALENT)) if (!EN.talentDef(C, k) || !(Number.isInteger(TALENT[k]) && TALENT[k] >= 0)) { console.error('--talent：沒有天賦 ' + k + '（或級數不是非負整數）'); process.exit(2); }
const LADDER_ARG = arg('ladder', null), LADDER_KEYS = ['seedMax', 'relicPick', 'goldAdd', 'lineupBonus', 'tableSwap', 'marketTiles', 'fortuneFree', 'digN'];
let LADDER = null;
if (LADDER_ARG != null) {
  if (/^\d+$/.test(LADDER_ARG)) { const t = EN.talentArgs(C, { xp: EN.careerXpAt(C, +LADDER_ARG), spent: {} }, { v9: V9_WANT }); LADDER = {}; for (const k of LADDER_KEYS) if (t[k]) LADDER[k] = t[k]; }
  else LADDER = JSON.parse(LADDER_ARG);
  for (const k of Object.keys(LADDER)) if (!LADDER_KEYS.includes(k)) { console.error('--ladder 只收 ' + LADDER_KEYS.join('／') + '（或樂歷等級數字；lineupBonus＝第 I 波 I-2 Lv3，上場制開著才有；tableSwap＝Lv3 開打換一張，整包輪流開著才有；marketTiles／fortuneFree／digN＝I-3a Lv4／6／7，市集開著才有）'); process.exit(2); }
}
const SEED_MAX = LADDER && LADDER.seedMax > 0 ? LADDER.seedMax | 0 : CFG.seedMax;
const POSMAX = +arg('posmax', 60);
const I0 = +arg('i0', 0);                                                 // 第 D 波：趟的編號從 i0 起（另一批獨立的客人；跟 i0 0 的同 n 合併＝加大樣本）
if (!(Number.isInteger(I0) && I0 >= 0)) { console.error('--i0 k（非負整數）'); process.exit(2); }
if (!(Number.isInteger(POSMAX) && POSMAX >= 1)) { console.error('--posmax N（正整數）'); process.exit(2); }
const D1EX = !!(TALENT || LADDER || TIER || FAC);                           // 多印「到第 21 位」＋樂歷表、JSON 多 reach21／lexp（棒二：--fac 也印）
const SEEDS_ARG = arg('seeds', null);
let SEEDS = null;
if (SEEDS_ARG != null) {
  const m = /^(\d+):([a-z]+)$/.exec(SEEDS_ARG);
  if (!m || !EN.RARITY.includes(m[2]) || m[2] === 'apex' || +m[1] > SEED_MAX) { console.error('--seeds k:rarity（k 0–' + SEED_MAX + '（seedMax；--ladder 可放大）、rarity ' + EN.RARITY.filter(r => r !== 'apex').join('|') + '）'); process.exit(2); }
  SEEDS = { k: +m[1], rarity: m[2] };
}
// v15 打贏他你要哪一樣（dev/v15/SPEC.md §2.2；engine「v15 打贏他，你要哪一樣」那一段）：--want l（沒給也是它）｜r｜mix｜off；--want N（數字）照舊是想要清單
const WANT15 = ['l', 'r', 'mix', 'off'].includes(arg('want', null)) ? arg('want', null) : 'l';
const W15T = {}, wantKey = x => x.k + (x.c ? '-' + x.c : '') + (x.all === 1 ? 'All' : '');   // 每支策略每一趟的那一份（最後印表）；名字：wash 免費洗一張、washAll 全部洗好、gear-clean／gear-chain 配件也給你的兩種條件
const WANT_N = ['l', 'r', 'mix', 'off'].includes(arg('want', null)) ? 0 : +arg('want', 0);
if (!(Number.isInteger(WANT_N) && WANT_N >= 0)) { console.error('--want N（非負整數＝想要清單）或 l｜r｜mix｜off（v15 打贏他你要哪一樣）'); process.exit(2); }

// ---------------- v9 對決線・量尺那一棒：四支新打法（dev/v9/SPEC.md 1-4；施工筆記 dev/v9/build/MEASURE.md） ----------------
//   --policies 點名才跑（不在預設清單；--v9 off 的 JSON 不受影響）。只看畫面看得到的：view() 的 eBacks／raise／may／eOut／hint、聲望、手牌，
//   honesty 的位數照實率表與讀你曲線（qNow／rhoNow／beta：公開的規則數字＋你上一手的應對＋聲望；不是他這一手的打算）、你看得到的位數（e.pos；畫面頂欄「第 n 位」），
//   引擎的 v9Word（手牌上的詞；每個屬性都問＝「或改出」換屬性看得到）、v9Peek（打開一張牌的聲望條預告）、公開牌單（v7StarDist／v7HidDist／v7Dist：只用公開資訊）。
//   不讀 duel.plan（只有輔助牌「看穿章」發動之後才照真假出，跟引擎現有的打法同一個慣例）、不讀他的手牌。不取任何亂數、不改狀態。
//   v9label：永遠信他——對「舉的那張」是剋他的出（剋他裡保底扣最多的）；沒有剋他就比星（星最高的）；再沒有就被剋裡最慘掉最少的；一樣時照手牌順序（＝新手的挑法：同分取前面）。
//            沒舉牌的手（第 16 位起）＝新手 novice 的挑法（他常出那色就剋它，否則最大星）。
//   v9safe：永遠防他——對舉的與也可能兩張都不是被剋、剋他次數最多的（再取最慘掉最少、星高）；都會被剋＝最慘掉最少。沒有也可能＝v9label；沒舉牌＝最慘掉最少。
//   v9reader（上限）：知道可能的只有兩張。也可能是真的機會＝S／(S＋(1−S)×decoy[位數])，S＝照位數照實率表、讀你曲線、你上一手的應對、他看得到的色背算出的偷換機會（v7Dist）；
//            兩張各自的星數照公開牌單（v7StarDist；蓋著的照 v7HidDist 一種一種算）；期望值同會讀的（evPick 的值、同分規則；上場制的場也規劃休息 v7RestLook）。
//            沒舉牌＝照 v7Dist 三色分布算。
//   v9stake：平常同 v9label；有一張「保底就把他打到見底、最慘也不會歸零」＝搶殺出它；v9label 那張的預告寫「可能歸零」＝改出 v9safe（還是會歸零＝最慘掉最少的那張）。
//   輔助牌（王牌）什麼時候發動：v9label／v9safe／v9stake 照引擎「簡單打法」那一支（第 1 手就發動；回聲望等扣得到再發動；看穿章照他真的出的那色剋）；
//     v9reader 照引擎「會讀的」那一支（期望增益 ≥ APEX_TAU[第幾手]；看穿章＝分「照實／偷換」兩邊各挑最好的算資訊價值；整場型第 1 手就發動）。
//   這一場沒有舉牌（--v9 off、切磋、舊存檔）：v9label／v9safe／v9stake＝新手 novice、v9reader＝會讀的 thoughtful（逐手相同）。
const V9_POLS = ['v9label', 'v9safe', 'v9reader', 'v9stake'];
const V9COND = (() => { const s = arg('v9cond', null); if (s == null) return null; const o = Object.assign({ lo: -0.2, hi: 0.1, to: 5, mode: 'abs' }, s === 'on' ? {} : JSON.parse(s)); if (!['abs', 'ratio'].includes(o.mode)) { console.error("--v9cond mode 'abs'|'ratio'"); process.exit(2); } return o; })();   // 只量不開的實驗（見下面 v9 量尺那一段）
const ACE10 = arg('ace10', 'auto');                                      // v10 王牌：auto（照上面的打法）｜none（整場不用）｜first（按得下去就用）
const V9P = (() => {
  const AT = EN.ATTRS, CO = EN.COUNTER_OF, WR = { win: 0, tie: 1, unk: 1, lose: 2 };
  const lexLess = (a, b) => { for (let k = 0; k < a.length; k++) { if (a[k] < b[k] - 1e-9) return true; if (a[k] > b[k] + 1e-9) return false; } return false; };
  const argBest = (os, keyOf) => { let b = null, bk = null; for (const o of os) { const k = keyOf(o); if (!bk || lexLess(k, bk)) { b = o; bk = k; } } return b; };
  const withApex = act => (act ? Object.assign({}, act, { apex: true }) : act);
  function optsOf(st, v) {                                               // 合法的每一步（引擎 legalActions 的順序：手牌 1→5、經典→冷門→硬蕊、王牌最後）＋那一步的星
    return EN.legalActions(st).map(act => act.ace ? { act, card: v.ace, attr: act.attr, star: v.aceStar != null ? v.aceStar : CFG.aceStar, ace: true }
      : { act, card: v.hand[act.i], attr: act.attr, star: EN.star(v.hand[act.i], act.attr), ace: false });
  }
  const peekOf = st => { const m = new Map(); return o => { const k = o.act.ace ? 'A' : o.act.i + o.act.attr; if (!m.has(k)) m.set(k, EN.v9Peek(st, o.act)); return m.get(k); }; };
  const wordOf = st => { const m = new Map(); return (o, w) => { const k = (o.act.ace ? 'A' : o.act.i + o.act.attr) + w; if (!m.has(k)) m.set(k, EN.v9Word(st, o.act, w) || 'tie'); return m.get(k); }; };
  const pickMax = os => { let b = null; for (const o of os) if (!b || o.star > b.star) b = o; return b; };
  const onAxis = (os, a) => pickMax(os.filter(o => o.attr === a));
  function novice(v, os) {                                               // 引擎 novice（v9 沒有半指）：明指剋它；不露＝他常出那色剋它；那軸 ≤1 星或看不懂＝最大星
    const h = v.hint; let g = null;
    if (h) { if ((h.kind || 'one') === 'one') g = h.attr; else if (v.eMain && (h.set || AT).includes(v.eMain)) g = v.eMain; else if (h.kind !== 'none') g = (h.set || AT)[0]; }
    const o = g ? onAxis(os, CO[g]) : null;
    return o && o.star > 1 ? o : pickMax(os);
  }
  const hitP = (P, o) => { const p = P(o); return p ? p.p.hit : 99; };
  const hitE = (P, o) => { const p = P(o); return p && p.e ? p.e.hit : 0; };
  function label(st, v, os, P, W) {
    if (v.raise == null) return novice(v, os);
    return argBest(os, o => { const w = W(o, 'raise'), r = WR[w]; return w === 'win' ? [r, -hitE(P, o), -o.star] : w === 'lose' ? [r, hitP(P, o), -o.star] : [r, 0, -o.star]; });
  }
  function safe(st, v, os, P, W) {
    if (v.raise == null) return argBest(os, o => [hitP(P, o), -o.star]);
    if (v.may == null) return label(st, v, os, P, W);
    return argBest(os, o => { const wr = W(o, 'raise'), wm = W(o, 'may'), win = (wr === 'win' ? 1 : 0) + (wm === 'win' ? 1 : 0);
      return wr !== 'lose' && wm !== 'lose' ? [0, -win, hitP(P, o), -o.star] : [1, hitP(P, o), -win, -o.star]; });
  }
  function stake(st, v, os, P, W) {
    const a = label(st, v, os, P, W);
    if (v.raise != null) { const k = argBest(os.filter(o => { const p = P(o); return p && p.kill && !p.zero; }), o => [-hitE(P, o), -o.star]); if (k) return k; }
    const pa = P(a); if (!pa || !pa.zero) return a;
    const s = safe(st, v, os, P, W), ps = P(s); if (ps && !ps.zero) return s;
    return argBest(os, o => [hitP(P, o), -o.star]);
  }
  // ---- v9reader：他會出哪一張的分布（只用公開資訊；見上） ----
  function prmOf(st, v) { const h = v.honesty || {}; return { q: h.qNow != null ? h.qNow : h.q, rho: h.rhoNow || 0, beta: h.beta != null ? h.beta : 1, wMain: st.e && st.e.mainBias ? 0.8 : 0.5 }; }
  const aceSide = a => ({ attr: a, star: CFG.aceStar, ace: true });
  const starSides = (SD, a, as, p) => (SD[a] || []).map(([s, ps]) => ({ p: p * ps, side: { attr: as || a, star: s, ace: false } }));
  // v9tell（量 duel.tell 值多少；不在預設清單）：跟 v9reader 同一支，多讀一件事——提示句是「他做了什麼」＝這一手一定照實；是他開口說的＝照實的機會小一點（照實的有 tell.p 用了動作句）
  let TELL = false;
  function tellForm(st) { const T = st.hintTable, h = st.plan && st.plan.hint; return TELL && T && Array.isArray(T.act) && h && h.kind === 'one' ? (T.act.includes(h.line) ? 'act' : 'say') : null; }
  function decoyOf(st) { return EN.v9On(st, 'duel.may') ? EN.v9StepAt(EN.v9Get(st, 'duel.may.decoy'), (st.e && st.e.pos) | 0) : 0; }
  // 回 { sides:[{p, side}], dh（照實那一邊）, db（偷換那一邊）, pB（也可能是真的機會） }
  function dist(st, v, K) {
    const prm = prmOf(st, v);
    if (v.raise == null || !v.hint || !AT.includes(v.hint.attr)) {      // 沒舉牌：三色分布（v7Dist）× 那色星數
      if (!st.v7) return null;                                          //   （沒有 v7 快照的場次不會走到這裡；保險：呼叫端退回會讀的）
      const X = EN.v7Dist(st, v, prm), SD = EN.v7StarDist(v, K), out = [];
      for (const a of AT) { const p = X.D[a]; if (!(p > 0)) continue; const fa = X.A[a] > 0 ? Math.min(1, X.A[a] / p) : 0; if (fa > 0) out.push({ p: p * fa, side: aceSide(a) }); if (fa < 1) out.push(...starSides(SD, a, a, p * (1 - fa))); }
      return { sides: out, dh: out, db: null, pB: 0 };
    }
    const X = v.hint.attr, rb = v.eBacks[v.raise], SD = EN.v7StarDist(v, K);
    const dh = rb && rb.ace ? [{ p: 1, side: aceSide(X) }] : starSides(SD, rb && AT.includes(rb.a) ? rb.a : X, X, 1);
    const tf = tellForm(st), HK = tf === 'say' ? 1 - EN.v9Num(st, 'duel.tell.p', 0) : 1;
    if (v.may == null || !st.v7 || tf === 'act') return { sides: dh, dh, db: null, pB: 0 };   // 沒掛也可能＝他一定出舉的那張（序章那一場沒有 v7 快照，也一定照實）
    const mb = v.eBacks[v.may], d = decoyOf(st);
    let pB = 0, db = [];
    if (st.mix) {                                                       // 換花樣（EN.mixPub）：每一種假設（蓋著那張是哪一色）各算「說 X 而換到 Y」與「照說的出、假的掛在 Y」
      const H = mb && !mb.hid && !v.eBacks.some(b => b && b.hid) ? null : EN.v7HidDist(v, null) || [], open = v.eBacks.filter(b => b && !b.hid);
      let R = 0, F = 0; const acc = new Map();
      for (const h of H || [{ p: 1 }]) {
        const bk = H ? open.concat([{ a: h.a, ace: !!h.ace }]) : open, y = mb && !mb.hid ? mb.a : h.a; if (mb && mb.hid && (h.ace || h.a === X)) continue;
        const G = EN.mixPub(st, v, prm, bk, X), r = h.p * G.lie[y], f = h.p * G.dec[y] * d * HK; R += r; F += f;
        if (r + f > 0) for (const s of starSides(EN.v7StarDist(v, K, bk), y, y, r + f)) { const key = s.side.attr + s.side.star, m = acc.get(key); if (m) m.p += s.p; else acc.set(key, s); }
      }
      const T = R + F; pB = T > 0 ? R / T : 0;
      db = [...acc.values()].map(s => ({ p: T > 0 ? s.p / T : 0, side: s.side }));
      if (!db.length) pB = 0;
      const sides = dh.map(s => ({ p: s.p * (1 - pB), side: s.side })).concat(db.map(s => ({ p: s.p * pB, side: s.side }))).filter(s => s.p > 0);
      return { sides, dh, db: db.length ? db : null, pB };
    }
    if (mb && !mb.hid) {
      const D = EN.v7Dist(st, v, prm).D, S = Math.max(0, 1 - D[X]);
      pB = S > 0 ? S / (S + (1 - S) * d) : 0;
      db = starSides(SD, mb.a, mb.a, 1);
    } else {                                                            // 也可能掛在蓋著的那張：蓋著那張一種一種假設（v7HidDist），每種的偷換機會、那色星數
      const H = EN.v7HidDist(v, prm.wMain) || [], open = v.eBacks.filter(b => b && !b.hid);
      let R = 0, F = 0; const acc = new Map();
      for (const h of H) {
        if (h.ace || h.a === X || !(h.p > 0)) continue;
        const bk = open.concat([{ a: h.a, ace: false }]), Dx = EN.v7Dist(st, v, prm, bk).D, Sx = Math.max(0, 1 - Dx[X]);
        const r = h.p * Dx[h.a], f = Sx > 0 ? h.p * (1 - Sx) * d * Dx[h.a] / Sx : 0; R += r; F += f;
        if (r + f > 0) for (const s of starSides(EN.v7StarDist(v, K, bk), h.a, h.a, r + f)) { const key = s.side.attr + s.side.star, m = acc.get(key); if (m) m.p += s.p; else acc.set(key, s); }
      }
      const T = R + F; pB = T > 0 ? R / T : 0;
      db = [...acc.values()].map(s => ({ p: T > 0 ? s.p / T : 0, side: s.side }));
      if (!db.length) { pB = 0; }
    }
    const sides = dh.map(s => ({ p: s.p * (1 - pB), side: s.side })).concat(db.map(s => ({ p: s.p * pB, side: s.side }))).filter(s => s.p > 0);
    return { sides, dh, db: db.length ? db : null, pB };
  }
  function valueOf(v, r, terminal) {                                     // 引擎 evPick 的值（同一套：扣他的 − 他扣你的，打到 0 為止；會分勝負 ±20）
    const p2 = v.pHp - r.toP, e2 = v.eHp - r.toE, ahead = EN.playerAhead(p2, v.pMax, e2, v.eMax);
    let val = Math.min(r.toE, Math.max(0, v.eHp)) - Math.min(r.toP, Math.max(0, v.pHp));
    if (p2 <= 0 || e2 <= 0) val += ((p2 <= 0 && e2 <= 0) ? ahead : e2 <= 0) ? 20 : -20;
    else if (terminal) val += ahead ? 20 : -20;
    return val;
  }
  // v15 每出一次降一級（duel.p.cond；沒有＝0）：會讀的玩家捨不得——出了就壞的那張扣一點（好唱片多扣），出了就有雜音的扣一點點。勝負（±20）、被剋（多扣好幾點）照樣優先
  function wearCost(st, c) {
    const q = st.p && st.p.cond && c && c.cnd; if (!q || !st.p.cond.h) return 0; const h = st.p.cond.h[c.id], G = st.p.cond.g, at = x => (G.find(g => x >= g.at) || G[G.length - 1]).star | 0;
    return h <= 1 ? (EN.star(EN.condBare(c), EN.topAttr(EN.condBare(c))) >= 5 ? 1.2 : 0.6) : at(h - 1) && !at(h) ? 0.3 : 0;
  }
  function evPick(st, v, os, sides, look) {
    const terminal = v.n >= v.maxRounds || (v.eHandN + v.pile) <= 1;
    let best = null, bv = -Infinity, bp = Infinity, bs = -Infinity;
    for (const o of os) {
      let ev = 0, pc = 0;
      for (const d of sides) { if (!d.p) continue; const r = EN.preview(st, o.act, d.side); if (r) { ev += d.p * valueOf(v, r, terminal); if (look && v.pHp - r.toP > 0 && v.eHp - r.toE > 0) pc += d.p; } }
      if (o.ace && !terminal) ev -= 2;
      if (st.p.cond && !o.ace) ev -= wearCost(st, o.card);
      if (look && !terminal) ev += look(o, pc);
      const pw = EN.power(o.card), ps = o.star;
      if (ev > bv + 1e-9 || (Math.abs(ev - bv) <= 1e-9 && (ps > bs || (ps === bs && pw < bp)))) { best = o; bv = ev; bp = pw; bs = ps; }
    }
    return best;
  }
  function apexEv(st, v, act, sides) {
    const terminal = v.n >= v.maxRounds || (v.eHandN + v.pile) <= 1; let ev = 0;
    for (const d of sides) { if (!d.p) continue; const r = EN.preview(st, act, d.side); if (r) ev += d.p * (valueOf(v, r, terminal) + (r.heal | 0)); }
    return ev;
  }
  const opsOf = A => (A.op === 'combo' ? ((A.params && A.params.ops) || []).map(o => ({ op: o.op, params: o.params || {} })) : [{ op: A.op, params: A.params || {} }]);
  // 輔助牌：簡單打法那一支（引擎 apexPolicy 最後那段）
  function simpleApex(st, core) {
    const A = st.p.ability, ops = opsOf(A), has = op => ops.some(x => x.op === op);
    if (EN.DEBUFF_OPS.some(has)) return withApex(core());
    if (has('heal')) { const act = core(), n = ops.find(x => x.op === 'heal').params.n | 0; return st.p.hp <= st.p.max - n ? withApex(act) : act; }
    if (has('reveal')) { const o = EN.bestChip(st, CO[st.plan.attr]); return withApex(o && EN.star(st.p.hand[o.i], o.attr) > 1 ? o : core()); }
    return withApex(core());
  }
  // v10 王牌（C.v9.ace；ability.v10）：現在用不用。簡單打法＝照畫面「現在用：…」那一行按；會讀的＝算期望值。一場最多兩次（A 面、看穿之後的 B 面）
  const USE = { use: true }, v10can = st => !!(st.apexMode && st.p.ability && st.p.ability.v10 && EN.canApex(st));
  function use10(st, v, os, P, W, pickCore) {
    const A = st.p.ability, ops = opsOf(A), has = op => ops.some(x => x.op === op); if (ACE10 === 'none') return false; if (ACE10 === 'first') return true;
    if (has('heal')) { const q = ops.find(x => x.op === 'heal').params, h = EN.healOf(st, q); return st.p.hp <= st.p.max - h && (!q.back || h >= 3 || st.p.hp <= 4); }   // 補回最痛那一下：痛過 3 點以上才按、不浪費
    if (has('deckCut')) return true;
    if (has('reveal')) return v.may != null;
    const o = pickCore(), w = v.raise != null ? W(o, 'raise') : 'tie';
    if (has('resay')) return w !== 'win';
    if (has('theirStar')) return w !== 'win' ? os.some(x => EN.v9Word(st, withApex(x.act), 'raise') === 'win') : v.n >= 4;
    return true;
  }
  function read10(st, v, os, D, K, look, b0) {
    const A = st.p.ability, ops = opsOf(A), has = op => ops.some(x => x.op === op); if (ACE10 === 'none') return false; if (ACE10 === 'first') return true;
    if (has('heal')) { const q = ops.find(x => x.op === 'heal').params, h = EN.healOf(st, q); return st.p.hp <= st.p.max - h && (!q.back || h >= 4 || st.p.hp <= 5); }
    if (has('deckCut')) return true;
    const tau = EN.APEX_TAU[Math.min(6, v.n)], ev0 = apexEv(st, v, b0.act, D.sides);
    if (has('theirStar')) { const b1 = evPick(st, v, os.map(o => Object.assign({}, o, { act: withApex(o.act) })), D.sides, look); return apexEv(st, v, b1.act, D.sides) - ev0 >= Math.max(1e-6, tau); }
    if (has('reveal')) { let g = 0; for (const d of D.sides) { if (!d.p) continue; const b = evPick(st, v, os, [{ p: 1, side: d.side }], look); g += d.p * apexEv(st, v, b.act, [{ p: 1, side: d.side }]); } return g - ev0 >= Math.max(1e-6, tau); }
    if (has('resay')) {                                                 // 封住說要出的那張：剩下兩格各一半；重說之後大概看得出是哪一格（一半照混合算、一半照看得出來算）
      if (v.raise == null) return false; const SD = EN.v7StarDist(v, K), S = [];
      v.eBacks.forEach((b, k) => { if (k === v.raise) return; if (b.hid) S.push(D.sides); else S.push(b.ace ? [{ p: 1, side: aceSide(b.a) }] : starSides(SD, b.a, b.a, 1)); });
      if (!S.length) return false; const mix = S.flatMap(x => x.map(d => ({ p: d.p / S.length, side: d.side }))), bm = evPick(st, v, os, mix, look);
      const m = apexEv(st, v, bm.act, mix), kn = S.reduce((t, x) => t + apexEv(st, v, evPick(st, v, os, x, look).act, x) / S.length, 0);
      return 0.5 * m + 0.5 * kn - ev0 >= Math.max(1e-6, tau);
    }
    return false;
  }
  function reader(st, R, mem, K) {
    const v = EN.view(st), os = optsOf(st, v); if (!os.length) return null;
    if (v.eOpen) return evPick(st, v, os, [{ p: 1, side: { attr: v.eOpen.attr, star: v.eOpen.star, ace: v.eOpen.ace } }], EN.v7RestLook(st, v, K)).act;   // v10 掀開了：就是那一張
    const D = dist(st, v, K); if (!D) return EN.policies.thoughtful(st, R, mem, K);
    const look = EN.v7RestLook(st, v, K), b0 = evPick(st, v, os, D.sides, look);
    if (!(st.apexMode && EN.canApex(st))) return b0.act;
    if (v10can(st)) return read10(st, v, os, D, K, look, b0) ? USE : b0.act;
    const A = st.p.ability, ops = opsOf(A), has = op => ops.some(x => x.op === op);
    if (EN.DEBUFF_OPS.some(has)) return withApex(b0.act);
    if (has('heal')) { const n = ops.find(x => x.op === 'heal').params.n | 0; return st.p.hp <= st.p.max - n ? withApex(b0.act) : b0.act; }
    let gain, act1;
    if (has('reveal')) {
      if (!D.db || !(D.pB > 0) || !(D.pB < 1)) gain = 0, act1 = withApex(b0.act);
      else {
        const bh = evPick(st, v, os, D.dh, look), bb = evPick(st, v, os, D.db, look);
        gain = (1 - D.pB) * (apexEv(st, v, bh.act, D.dh) - apexEv(st, v, b0.act, D.dh)) + D.pB * (apexEv(st, v, bb.act, D.db) - apexEv(st, v, b0.act, D.db));
        act1 = withApex(st.plan.attr !== v.hint.attr ? bb.act : bh.act);   // 發動＝章告訴你真假（引擎 activateApex 的章）
      }
    } else {
      const b1 = evPick(st, v, os.map(o => Object.assign({}, o, { act: withApex(o.act) })), D.sides, look);
      act1 = b1.act; gain = apexEv(st, v, act1, D.sides) - apexEv(st, v, b0.act, D.sides);
    }
    if (A.timing === 'duel') return act1;
    return gain > 0 && gain >= EN.APEX_TAU[Math.min(6, v.n)] ? act1 : b0.act;
  }
  const simple = pick => (st, R, mem, K) => {
    const v = EN.view(st), os = optsOf(st, v); if (!os.length) return null;
    const P = peekOf(st), W = wordOf(st), core = () => (v.eOpen ? argBest(os, o => { const p = P(o); return [(p ? p.p.hit : 99) - (p && p.e ? p.e.hit : 0), -o.star]; }) : pick(st, v, os, P, W)).act;
    if (v10can(st)) return use10(st, v, os, P, W, () => pick(st, v, os, P, W)) ? USE : core();
    return st.apexMode && EN.canApex(st) ? simpleApex(st, core) : core();
  };
  const fns = { v9label: simple(label), v9safe: simple(safe), v9stake: simple(stake), v9reader: reader };
  const FB = { v9label: 'novice', v9safe: 'novice', v9stake: 'novice', v9reader: 'thoughtful' };
  const pol = name => (st, R, mem, K) => (EN.v9Raise(st) ? fns[name](st, R, mem, K || C) : EN.policies[FB[name]](st, R, mem, K || C));
  for (const k of V9_POLS) EN.policies[k] = pol(k);
  EN.policies.v9tell = (st, R, mem, K) => { TELL = true; try { return EN.policies.v9reader(st, R, mem, K); } finally { TELL = false; } };
  // v9mind（只量，不在預設清單）：一般人聽進老闆那句「嘴巴講的可能唬你，手上做的騙不了人」——提示是「他做了什麼」＝信他（v9label），其他＝防他（v9safe）
  EN.policies.v9mind = (st, R, mem, K) => { TELL = true; let sure = false; try { sure = tellForm(st) === 'act'; } finally { TELL = false; } return EN.policies[sure ? 'v9label' : 'v9safe'](st, R, mem, K); };
  // 只量不開的實驗（--v9cond）那一支：知道「他聲望比你少＝比較常偷換」——他少＝v9safe、其他＝v9label
  EN.policies.v9cond = (st, R, mem, K) => {
    if (!EN.v9Raise(st)) return EN.policies.novice(st, R, mem, K || C);
    const v = EN.view(st), os = optsOf(st, v); if (!os.length) return null;
    const lo = V9COND && V9COND.mode === 'ratio' ? v.eHp / Math.max(1, v.eMax) < v.pHp / Math.max(1, v.pMax) : v.eHp < v.pHp;
    const P = peekOf(st), W = wordOf(st), core = () => (lo ? safe : label)(st, v, os, P, W).act;
    return st.apexMode && EN.canApex(st) ? simpleApex(st, core) : core();
  };
  return { dist, decoyOf };
})();

const ALL_POLS = ['thoughtful', 'novice', 'random', 'humanRead', 'oldReader', 'high', 'formula', 'mirrorHint', 'oracle'];
const POLS = arg('policies', ALL_POLS.join(',')).split(',').filter(Boolean);
for (const p of POLS) if (!EN.policies[p]) { console.error('unknown policy ' + p); process.exit(2); }
const CORE = ['thoughtful', 'novice', 'random'];                 // 每個流程都跑；其他策略只跑門檻流程
const LABEL = { thoughtful: '會讀的', novice: '新手（剋提示）', random: '亂出', high: '只出最大星', counterHint: '永遠剋提示', formula: '兩步公式（舊版懂反讀）',
  mirrorHint: '跟提示同色（對照）', oracle: '先知', humanRead: '一般玩家', oldReader: '舊腦袋（不知道會被讀）',
  v7readerH: 'v7 看色背的（人做得到）', v7reader: 'v7 看色背的（讀真值）', v7safe: 'v7 只出不會被剋的', v7back: 'v7 新口訣',
  v9label: 'v9 信他', v9safe: 'v9 防他', v9reader: 'v9 算期望值（上限）', v9stake: 'v9 看預告', v9cond: 'v9 看聲望（實驗）', v9tell: 'v9 會讀提示句（上限）', v9mind: 'v9 一般人會讀提示句' };
const FLOW_ZH = { smart: 'smart（獎勵＋買）', none: 'none（獎勵、不買）', bare: 'bare（＝V3）', cards: 'cards（只拿唱片）', relics: 'relics（只拿配件）' };
const MAN = C.prologueEnemy;
const pct = x => x == null ? '—' : (100 * x).toFixed(1) + '%';
const pt = x => x == null ? '—' : (100 * x).toFixed(1);
const p0 = x => x == null ? '—' : String(Math.round(100 * x));
const r3 = x => (x == null || Number.isNaN(x) ? null : Math.round(x * 1000) / 1000);
const f2 = x => x == null ? '—' : x.toFixed(2);
const t0 = Date.now();
const ok = (r, who, ch) => { if (!r || !r.ok) throw new Error(who + ' ' + (r && r.error) + ' ' + JSON.stringify(ch)); };

// V3（../curve/results.md 三、與「每一位」表；新帳號、每格 4,000 趟、harness 的包包整趟不換、沒有放水唬人）——只拿來對照，不是門檻
const V3 = {
  novice: { median: 6, mean: 6.6, nrMean: 5.4, reach: [0.89, 0.16, 0, 0, 0], hands: 3.7, r6: 0.15, byBar: 0.05, die13: 0.02,
    pos: '99/0 99/0 92/2 79/10 43/42 60/27 68/20 62/23 62/31 34/55 48/34 33/51' },
  thoughtful: { median: 12, mean: 15.8, nrMean: 8.9, reach: [1, 0.69, 0.28, 0.02, 0], hands: 3.9, r6: 0.24, byBar: 0.29, die13: 0,
    pos: '100/0 100/0 99/0 96/1 70/13 82/6 87/5 87/6 86/6 69/20 81/5 82/7 88/5 87/6 71/20 87/3' },
};

// ---------------- play one duel to the end ----------------
const SWAPN = { duels: 0, used: 0 };                                      // 樂歷 Lv 3 開打換一張：有得換的場、真的換了的場（--ladder 才印）
function play(duel, pol, R, mem, K, HS, VS, V9S, G9) {
  const fn = ENCPOL ? EN.encorePolicy(pol) : EN.policies[pol]; let g = 0;   // 第 I 波：--encpol＝會湊翻面條件的上界策略
  K = K || C;                                                             // 切磋：content 視圖（encView；只有 estStars 讀 cards，跟 C 同一份）
  duel._mN = 0; duel._mOn = 0;
  if (EN.canTableSwap(duel)) { SWAPN.duels++; const i = EN.tableSwapPick(duel); if (i >= 0 && EN.tableSwap(duel, i)) SWAPN.used++; }   // 樂歷 Lv 3 開打換一張（--ladder 3 起才有）
  while (!duel.over) {
    if (++g > (duel.noCap ? 400 : 20)) throw new Error('runaway duel');
    if (duel.e.mercyP != null && duel.plan) { duel._mN++; if (duel.plan.mercy) duel._mOn++; }   // 第 11 位起：這手有沒有放水（plan.mercy；只記不讀）
    const m8 = VS && duel.pTag && Object.keys(duel.pTag).length ? structuredClone(mem) : null;   // v8 W5：這手出牌前的 mem（對照在拷貝上算）
    let act = fn(duel, R, mem, K);
    for (let u = 0; act && act.use && u < 2; u++) {                     // v10 王牌：先用（EN.activateApex）、看到結果再挑一張（畫面就是這樣）。打法回 {use:true}＝現在用
      const e0 = EN.activateApex(duel); if (!e0.length) throw new Error('ace not usable from ' + pol);
      duel._apexN = (duel._apexN | 0) + 1; if (!duel._apexHand) duel._apexHand = { n: duel.n, toE: 0, toP: 0, kind: null, heal: (e0[0] && e0[0].heal) | 0, reveal: null, d: 0, hit: false };
      act = fn(duel, R, mem, K);
    }
    if (duel.p.t17 && EN.pocketPolicy(duel, act)) act = fn(duel, R, mem, K);   // v17 口袋小物（刷子、轉接頭）：用了重想一次
    if (!EN.isLegal(duel, act)) throw new Error('illegal act from ' + pol + ': ' + JSON.stringify(act));
    if (HS) v7HandRec(HS, duel, act, K);                                // v7 手型統計（出牌前的局面；只有主線客人場給 HS）
    if (m8) v8HandRec(VS, duel, fn, m8, K);                             // v8 W5（只有主線客人場給 VS）
    if (V9S) v9dHandRec(V9S, duel);                                     // v9 對決線的三個數（只有主線客人場給 V9S）
    if (V9S && V9S.G) v9gHandRec(V9S, duel);                            // v9 量尺（--v9gates）：鐵則、D10、可猜度
    const ph = G9 && duel.plan && duel.plan.hint ? Object.assign({}, duel.plan.hint) : null, rb = duel.rng;
    const ev = V9COND && duel._q0 != null ? v9Resolve(duel, act, G9 && G9.G) : V9DCY && duel._dcy ? v9dResolve(duel, act) : EN.resolveTurn(duel, act);
    if (duel.p.t17 && duel.p.t17.pk) { const b = EN.rewindPolicy(duel); if (b) EN.resolveTurn(duel, b); }   // v17 倒轉：剛打完那一手很虧就倒回去改出
    if (G9) {                                                           // v9 量尺：看穿、每手 8 個亂數
      if (v9gSaw(ph, duel.log[duel.log.length - 1])) G9.saw++;
      if (!duel.over) { const dr = ev.find(e => e.t === 'draw'); if (!(dr && dr.reshuffled)) { G9.G.rng.n++; if (v9gRngN(rb, duel.rng) !== 8) G9.G.rng.bad++; } }
    }
    if (act.apex) {                                                     // 頂點卡試做：記第一次發動那手（只有 --apex 會走到）；翻面再發動那次只計次數（_apexN）
      duel._apexN = (duel._apexN | 0) + 1;
      if (!duel._apexHand) {
        const a = ev.find(e => e.t === 'apex'), c = ev.find(e => e.t === 'clash');
        duel._apexHand = { n: c.n, toE: c.toE, toP: c.toP, kind: c.kind, heal: (a && a.heal) | 0, reveal: a ? a.reveal || null : null, d: c.apex ? c.apex.d : 0, hit: !!(c.apex && c.apex.hit) };
      }
    }
  }
  return duel;
}
// ---------------- v9 對決線的三個數（檔頭 v9d；duel.raise 生效才記；只讀 duel.plan，不取亂數、不改狀態） ----------------
const V9D_BANDS = [[1, 2], [3, 5], [6, 10], [11, 15], [16, 1e9]], V9D_BKEY = ['1-2', '3-5', '6-10', '11-15', '16+'];
const v9dZero = () => ({ b: V9D_BANDS.map(() => ({ hands: 0, raise: 0, swap: 0, may: 0, none: 0 })), iron: 0, demo: 0 });
function v9dHandRec(S, duel) {
  const pl = duel.plan, b = V9D_BANDS.findIndex(([a, z]) => S.d >= a && S.d <= z); if (!pl || b < 0 || !EN.v9Raise(duel)) return;
  const B = S.D.b[b]; B.hands++;
  if (pl.hint.kind === 'none') { B.none++; return; }
  B.raise++;
  if (pl.idx !== pl.ri) B.swap++;
  if (Number.isInteger(pl.mi)) B.may++;
  if (pl.idx !== pl.ri && pl.idx !== pl.mi) S.D.iron++;
  if (pl.demo) S.D.demo++;
}
const v9dAdd = (T, D) => { D.b.forEach((x, i) => { for (const k of Object.keys(x)) T.b[i][k] += x[k]; }); T.iron += D.iron; T.demo += D.demo; return T; };
const v9dOut = D => {
  const one = x => Object.assign({}, x, { swapRate: x.raise ? r3(x.swap / x.raise) : null, mayRate: x.raise ? r3(x.may / x.raise) : null });
  const all = D.b.reduce((t, x) => { for (const k of Object.keys(x)) t[k] += x[k]; return t; }, { hands: 0, raise: 0, swap: 0, may: 0, none: 0 });
  return { bands: V9D_BKEY, by: Object.fromEntries(V9D_BKEY.map((k, i) => [k, one(D.b[i])])), all: one(all), iron: D.iron, demo: D.demo };
};
// ---------------- v9 量尺（--v9gates；SPEC 1-4、RULINGS 第 2／3／7 條；筆記 dev/v9/build/MEASURE.md） ----------------
//   不給 --v9gates＝這一段一行不走、輸出逐字不變。給了：門檻流程（--gate）每格多記下面這些（不取亂數、不改狀態；同場對照在 EN.clone 的拷貝上打）——
//     ends 每趟走到第幾位（照趟號排；跟 --v9base 同一批種子配對）、f[段] 主線客人場（場、手數、打滿六手、比聲望條結束、勝、看穿）、
//     same[段] 同場對照（第 1–15 位每場開打的局面給 v9label／v9safe／v9reader／v9stake〔＋--v9cond 時 v9cond〕各打一次：勝、手數、比聲望條、看穿、兩兩「甲贏乙輸」次數）、
//     g1／g2 可猜度（掛著也可能、不是示範的手：公開欄位分組 → [假, 真]；#0／#1＝趟號單雙，交叉驗證：一半學、一半考）、
//     rng（每手抽幾個亂數：這手開始到下一手開始，你洗牌那手不算）、iron（第 1–30 位有舉牌的手：他出的 ∉ {舉的, 也可能}）、hup（D10：舉的是蓋著那張而翻開）。
//   看穿（SPEC 1-5 第 3 點，定義不改）＝他沒照說的出（明指：出的色 ≠ 指的色；半指：出了說不會出的那色），而且你剋中、扣到他。
//   report.v9gates＝{ raw（可合併）, base（--v9base 的 raw）, gates（尺／量到／門檻／過不過）, detail }。
//   分段跑再合併：node game-lab/sim.mjs --v9merge a.json,b.json [--v9base off1.json,off2.json] [--json out.json]（a、b 用 --i0 分開種子；base 要同一批 --i0／--n）
//   --v9base <json,…>    「走多遠」的對照：同 n、同 --i0、同 cap、--v9 off、--policies novice,thoughtful、--v9gates 的 JSON（可以給好幾份分段的）
//   --v9cond '<json>'   只量不開的實驗（SPEC 1-4 末段）：第 1–to 位，每一手開始時他的聲望比你少＝照實率 lo、比你多＝hi（加在那一位的照實率上；
//                       {"lo":-0.2,"hi":0.1,"to":5,"mode":"abs"}；mode 'ratio'＝比聲望條的比例）。只在 sim 裡做（第 1 手：開打前暫時改 run.v9 那一位的 honest；
//                       第 2 手起：這一手結算前，在拷貝上先結算一次看結算後的聲望，再改 duel.e.q），引擎、content 不動；同場對照多一支 v9cond（他比你少＝v9safe、其他＝v9label）
//   --v9dcy '<json>'    「decoy 看盤面」提案的旁路（RULINGS 第 2 條；預設關，不進 content）：{"t":{"6":0.45}}＝第 6 位起，每一手掛假的機會改成
//                       min(1, S(1−t)／((1−S)t))（S＝這一手他偷換的機會：他真的手牌＋公開的照實率／讀你機率，EN.v7Dist；跟 g3 同一個算法）＝也可能是真的機會拉到 t（S ≤ t 時）。
//                       只在 sim 裡做：每一手的 decoy 在它開始前寫進這一場快照的 may.decoy（第 1 手：開打前在 run 的拷貝上先開打一次看 S；
//                       第 2 手起：這一手結算前在拷貝上先結算一次看下一手的 S）。t 沒寫到的位數照快照原本的 decoy。引擎、content 不動
const V9DCY = (() => { const s = arg('v9dcy', null); if (s == null) return null; const o = JSON.parse(s); if (!o || typeof o.t !== 'object') { console.error('--v9dcy \'{"t":{"6":0.45}}\''); process.exit(2); } return o; })();
const V9G = argv.includes('--v9gates');
const V9G_MERGE = arg('v9merge', null), V9G_BASE = arg('v9base', null);
if (V9COND && !V9G) { console.error('--v9cond 要跟 --v9gates 一起用'); process.exit(2); }
if (V9DCY && (!V9G || V9COND)) { console.error('--v9dcy 要跟 --v9gates 一起用、不跟 --v9cond 一起'); process.exit(2); }
const V9G_ALL = [];
const V9G_SB = ['1-2', '3-5', '6-10', '11-15'], v9gSB = d => (d <= 2 ? 0 : d <= 5 ? 1 : d <= 10 ? 2 : d <= 15 ? 3 : -1);
const V9G_B4 = ['1-5', '6-10', '11-15', '16+'], v9gB4 = d => (d <= 5 ? 0 : d <= 10 ? 1 : d <= 15 ? 2 : 3);
const v9gSamePols = () => V9_POLS.concat(V9COND ? ['v9cond'] : []);
// 換花樣（店主 2026-12-22「一直出一樣的類型很無聊」）：每一段位數記——n＝第 2 手起有舉牌的手；say＝說的跟他上一手說的同一色；act＝出的跟他上一手出的同一色；
//   ss 說一樣（跟他上一手出的）真的又出一樣｜sd 說一樣、其實換掉｜ds 說不一樣、其實還是那一色｜dd 說不一樣、真的換了；one＝他手上亮著暗著合起來只有一種顏色；run＝每一場最長連出同一色幾手（1、2、3、4、5 手以上）
//   hold＝他手上有「上一手出的那一色」的手（有得選還是不出才算換花樣）、alt＝手上有別的顏色的手
//   st＝掛著也可能的手照看得到的樣子分四種，各 [手數, 真的換掉]：same＝說的跟他上一手出的一樣｜back＝說不一樣、旗子掛在上一手那一色｜third＝說不一樣、旗子掛在第三色｜hid＝旗子掛在蓋著那張；hh＝一場打幾手（第 k 格＝k 手；最後一格＝20 手以上）
const v9rZero = () => ({ n: 0, say: 0, act: 0, ss: 0, sd: 0, ds: 0, dd: 0, one: 0, hold: 0, alt: 0, run: [0, 0, 0, 0, 0], srun: [0, 0, 0, 0, 0], len: 0, fights: 0,
  st: { same: [0, 0], back: [0, 0], third: [0, 0], hid: [0, 0], none: [0, 0] }, mk: { echo: [0, 0], swap: [0, 0], vary: [0, 0], x: [0, 0] }, why: {}, hh: new Array(21).fill(0) });
const v9gZero = () => ({ f: V9G_B4.map(() => ({ n: 0, h: 0, bar: 0, r6: 0, win: 0, saw: 0, sawN: 0 })),
  same: V9G_SB.map(() => ({ n: 0, w: {}, h: {}, bar: {}, saw: {}, beat: {} })), g1: {}, g2: {}, g3: {},
  rng: { n: 0, bad: 0 }, iron: { n: 0, bad: 0 }, hup: V9G_B4.map(() => ({ raise: 0, up: 0 })), rep: V9G_B4.map(() => v9rZero()), cond: { f1: 0, miss1: 0, lo: 0, hi: 0, eq: 0 } });
const V9G_M32 = 1n << 32n, V9G_INV = (() => { let [r0, r1, s0, s1] = [0x6D2B79F5n, V9G_M32, 1n, 0n]; while (r1) { const k = r0 / r1; [r0, r1] = [r1, r0 - k * r1]; [s0, s1] = [s1, s0 - k * s1]; } return ((s0 % V9G_M32) + V9G_M32) % V9G_M32; })();
const v9gRngN = (b, a) => Number(((((BigInt(a | 0) - BigInt(b | 0)) % V9G_M32) + V9G_M32) % V9G_M32) * V9G_INV % V9G_M32);   // mulberry32 狀態差 → 抽了幾次
const v9gLie = (ph, L) => { if (!ph || !L) return false; const k = ph.kind || 'one'; return k === 'one' ? L.eAttr !== ph.attr : k === 'half' ? L.eAttr === ph.not : false; };
const v9gSaw = (ph, L) => v9gLie(ph, L) && L.kind === 'counter' && L.toE > 0;
// --v9cond：照聲望調照實率（見上）
const v9cAdj = (eHp, pHp, eMax, pMax) => { const R = V9COND.mode === 'ratio', a = R ? eHp / Math.max(1, eMax) : eHp, b = R ? pHp / Math.max(1, pMax) : pHp; return a < b ? V9COND.lo : a > b ? V9COND.hi : 0; };
const v9cClamp = x => Math.round(Math.max(0, Math.min(1, x)) * 1e6) / 1e6;
function v9Resolve(duel, act, G) {                                      // 第 2 手起：這一手結算後的聲望（拷貝上先算）決定下一手的照實率
  const d2 = EN.clone(duel); EN.resolveTurn(d2, act);
  if (!d2.over) { const adj = v9cAdj(d2.e.hp, d2.p.hp, d2.e.max, d2.p.max); duel.e.q = v9cClamp(duel._q0 + adj); if (G) G.cond[adj < 0 ? 'lo' : adj > 0 ? 'hi' : 'eq']++; }
  return EN.resolveTurn(duel, act);
}
function v9cStart(run, d, A, go) {                                      // 第 1 手：開打前暫時改 run.v9 那一位的 honest（照預估的開場聲望），開完改回來
  const H = run.v9 && run.v9.duel && run.v9.duel.honest;
  if (!V9D_ON || d > V9COND.to || !H || typeof H[d] !== 'number') return go();
  const g = EN.trialGuest(C, d, EN.classAt(d), run.tier, run.v7 || null, run.v9), adj = v9cAdj(g.hp, run.hp, g.hp, run.maxHp);
  run.v9.duel.honest = Object.assign({}, H, { [d]: H[d] + adj });
  let f; try { f = go(); } finally { run.v9.duel.honest = H; }
  if (f && f.duel) {
    const D = f.duel, X = A.v9g.cond, aR = v9cAdj(D.e.hp, D.p.hp, D.e.max, D.p.max);
    D._q0 = g.q; X.f1++; X[adj < 0 ? 'lo' : adj > 0 ? 'hi' : 'eq']++;
    if (aR !== adj || Math.abs(D.e.q - v9cClamp(g.q + adj)) > 1e-6) X.miss1++;   // 預估的開場聲望／照實率跟實際不同（第 1 手照預估那一邊）
  }
  return f;
}
// --v9dcy：decoy 看盤面（見上）
function v9dS(duel) {                                                   // 這一手他偷換的機會 S（g3 同一個算法）；沒舉牌／沒有 v7 快照＝null
  if (!duel || duel.over || !duel.v7 || !EN.v9Raise(duel)) return null;
  const v = EN.view(duel); if (v.raise == null || !v.hint || !EN.ATTRS.includes(v.hint.attr)) return null;
  const h = v.honesty || {}, bk = EN.v7Backs((duel.e.hand || []).filter(Boolean));
  return 1 - EN.v7Dist(duel, v, { q: h.qNow != null ? h.qNow : h.q, rho: h.rhoNow || 0, beta: h.beta != null ? h.beta : 1, wMain: duel.e.mainBias ? 0.8 : 0.5 }, bk).D[v.hint.attr];
}
const v9dP = (t, S) => (S == null ? null : S >= 1 ? 1 : S <= 0 ? 0 : Math.min(1, (S * (1 - t)) / ((1 - S) * t)));
function v9dSet(duel, S) {                                               // 下一手（S 是它的）掛假的機會寫進這一場快照
  const t = EN.v9StepAt(V9DCY.t, duel.e.pos | 0), M = duel.v9 && duel.v9.duel && duel.v9.duel.may; if (!(t > 0) || !M) return;
  if (!duel._dcy0) duel._dcy0 = M.decoy;
  const p = v9dP(t, S); M.decoy = { 1: p == null ? EN.v9StepAt(duel._dcy0, duel.e.pos | 0) : p };
}
function v9dResolve(duel, act) {
  const d2 = EN.clone(duel); EN.resolveTurn(d2, act);
  if (!d2.over) v9dSet(duel, v9dS(d2));
  return EN.resolveTurn(duel, act);
}
function v9dStart(run, d, go) {                                         // 第 1 手：run 的拷貝上先開打一次看 S，再暫時改 run.v9 的 decoy 開打，開完改回來
  const t = EN.v9StepAt(V9DCY.t, d), M = run.v9 && run.v9.duel && run.v9.duel.may;
  if (!V9D_ON || !(t > 0) || !M) return go();
  const f0 = EN.startFight(EN.clone(run), C, APEX ? { apex: true } : APEX0 ? { apex: false } : {}), S = f0 && f0.duel ? v9dS(f0.duel) : null, p = v9dP(t, S), D0 = M.decoy;
  if (p != null) M.decoy = { 1: p };
  let f; try { f = go(); } finally { M.decoy = D0; }
  if (f && f.duel) { f.duel._dcy = true; f.duel._dcy0 = D0; }
  return f;
}
// 每手（出牌前；只有主線客人場、v9 開著）：鐵則（第 1–30 位）、D10、可猜度
function v9gHandRec(S, duel) {
  const pl = duel.plan, G = S.G, d = S.d;
  if (!pl || !pl.hint || pl.hint.kind === 'none' || !EN.v9Raise(duel)) return;
  if (G.rep) {                                                          // 換花樣（v9rZero 的註解）：跟他上一手比
    const R = G.rep[v9gB4(d)], L = duel.log[duel.log.length - 1], bk = duel.e.hand.filter(Boolean).map(EN.backOf);
    if (L) { R.n++; const say = pl.hint.attr, last = L.eAttr; if (say === L.hint) R.say++; if (pl.attr === last) R.act++;
      R[(say === last ? 's' : 'd') + (pl.attr === last ? 's' : 'd')]++; if (new Set(bk).size === 1) R.one++; if (bk.includes(last)) R.hold++; if (bk.some(a => a !== last)) R.alt++;
      const V = EN.view(duel), mb = V.may != null ? V.eBacks[V.may] : null, k = !mb ? 'none' : mb.hid ? 'hid' : say === last ? 'same' : mb.a === last ? 'back' : 'third'; R.st[k][0]++; if (pl.idx !== pl.ri) R.st[k][1]++;
      const mk = R.mk[pl.mk || 'x'] || R.mk.x; mk[0]++; if (pl.idx !== pl.ri) mk[1]++; R.why[pl.why] = (R.why[pl.why] | 0) + 1; }
  }
  if (d <= 30) { G.iron.n++; if (pl.idx !== pl.ri && pl.idx !== pl.mi) G.iron.bad++; }
  const b4 = v9gB4(d); G.hup[b4].raise++; if (Number.isInteger(duel.e.hup)) G.hup[b4].up++;
  if (!Number.isInteger(pl.mi) || pl.demo) return;
  const v = EN.view(duel); if (v.may == null || v.raise == null || !v.hint) return;
  const as = v.hint.attr, mb = v.eBacks[v.may], BE = EN.BEATS, CO = EN.COUNTER_OF, lit = v.eBacks.filter(b => b && !b.hid && !b.ace);
  const col = !mb || mb.hid ? 'H' : mb.a === BE[as] ? 'b' : 'c';
  const hold = (lit.some(b => b.a === BE[as]) ? 'B' : '-') + (lit.some(b => b.a === CO[as]) ? 'C' : '-') + (v.eBacks.some(b => b && b.hid) ? 'H' : '-');
  const h = v.honesty || {}, real = pl.idx !== pl.ri ? 1 : 0;
  const k1 = V9G_B4[b4] + '|' + (h.rel || '-') + (h.streak >= 2 ? '2' : '1') + '|' + hold + '|' + col;
  const k2 = k1 + '|' + (v.eHp < v.pHp ? 'L' : v.eHp > v.pHp ? 'A' : 'E') + '|' + Math.min(v.n | 0, 6);
  // g3（只給「decoy 看盤面」的提案用）：再分「這一手他偷換的機會 S」（讀真值：他真的手牌＋公開的照實率／讀你機率，EN.v7Dist）與這一位的 decoy；離線重新加權算提案的可猜度
  let k3 = null;
  if (duel.v7) { const bk = EN.v7Backs((duel.e.hand || []).filter(Boolean)), Sx = 1 - EN.v7Dist(duel, v, { q: h.qNow != null ? h.qNow : h.q, rho: h.rhoNow || 0, beta: h.beta != null ? h.beta : 1, wMain: duel.e.mainBias ? 0.8 : 0.5 }, bk).D[as];
    k3 = k1 + '|' + EN.v9StepAt(EN.v9Get(duel, 'duel.may.decoy'), d) + '|' + (Math.round(Sx * 50) / 50); }
  for (const [T, k] of [[G.g1, k1], [G.g2, k2], [G.g3, k3]]) { if (k == null) continue; const x = T[k + '#' + S.par] || (T[k + '#' + S.par] = [0, 0]); x[real]++; }
}
// 同場對照（第 1–15 位每場開打的局面；拷貝上各打一次）
function v9SameRec(G, d, duel) {
  const sb = v9gSB(d); if (sb < 0) return;
  const Y = G.same[sb], P = v9gSamePols(), W = {};
  for (const k of P) {
    const d2 = EN.clone(duel), fn = EN.policies[k], mem = {}; let g = 0, saw = 0;
    while (!d2.over) {
      if (++g > (d2.noCap ? 400 : 20)) throw new Error('runaway same duel ' + k);
      const a = fn(d2, null, mem, C);
      if (!EN.isLegal(d2, a)) throw new Error('illegal act from same ' + k + ': ' + JSON.stringify(a));
      const ph = d2.plan && d2.plan.hint ? Object.assign({}, d2.plan.hint) : null;
      if (V9COND && d2._q0 != null) v9Resolve(d2, a, null); else if (V9DCY && d2._dcy) v9dResolve(d2, a); else EN.resolveTurn(d2, a);
      if (v9gSaw(ph, d2.log[d2.log.length - 1])) saw++;
    }
    W[k] = d2.over.win ? 1 : 0;
    Y.w[k] = (Y.w[k] | 0) + W[k]; Y.h[k] = (Y.h[k] | 0) + d2.stats.hands;
    if (d2.over.by === 'rounds') Y.bar[k] = (Y.bar[k] | 0) + 1;
    if (saw) Y.saw[k] = (Y.saw[k] | 0) + 1;
  }
  Y.n++;
  for (const a of P) if (W[a]) for (const b of P) if (b !== a && !W[b]) { const B = Y.beat[a] || (Y.beat[a] = {}); B[b] = (B[b] | 0) + 1; }
}
function v9rFight(G, d, log) {                                          // 這一場最長連出（連說）同一色幾手
  const R = G.rep[v9gB4(d)]; const mx = f => { let b = 0, k = 0, p = null; for (const l of log) { const a = f(l); k = a === p ? k + 1 : 1; p = a; if (k > b) b = k; } return b; };
  if (!log.length) return; R.fights++; R.hh[Math.min(20, log.length)]++; R.run[Math.min(5, mx(l => l.eAttr)) - 1]++; R.srun[Math.min(5, mx(l => l.hint)) - 1]++;
}
function v9gFight(G, d, hands, by, win, saw) {
  const B = G.f[v9gB4(d)]; B.n++; B.h += hands; if (by === 'rounds') B.bar++; if (hands >= CFG.maxRounds) B.r6++; if (win) B.win++; if (saw) { B.saw++; B.sawN += saw; }
}
// ---- 合併、算尺 ----
const v9gAdd = (t, s) => { for (const k of Object.keys(s)) { const x = s[k]; if (typeof x === 'number') t[k] = (t[k] || 0) + x; else if (x && typeof x === 'object') { if (t[k] == null) t[k] = Array.isArray(x) ? [] : {}; v9gAdd(t[k], x); } } return t; };
const v9gCopy = x => JSON.parse(JSON.stringify(x));
function v9gRaw() {
  const cells = {};
  for (const c of V9G_ALL) cells[c.pol] = { ends: c.ends, cens: c.cens, G: c.G, D: c.D };
  return { ver: 1, i0: I0, n: N, cap: CAP, v9: V9D_ON, arg: V9_ARG, cond: V9COND, dcy: V9DCY, patch: arg('patch', null), chunks: [[I0, N]], cells };
}
function v9gMerge(list) {
  const byI0 = new Map();                                               // 同一段種子（同 i0）分好幾支跑的（例如 v9reader 另外跑）：先把打法併成一份
  for (const r of list) {
    const g = byI0.get(r.i0);
    if (!g) { byI0.set(r.i0, Object.assign({}, r, { cells: Object.assign({}, r.cells) })); continue; }
    if (g.n !== r.n || g.cap !== r.cap || g.v9 !== r.v9 || JSON.stringify(g.cond) !== JSON.stringify(r.cond) || JSON.stringify(g.dcy || null) !== JSON.stringify(r.dcy || null) || (g.patch || null) !== (r.patch || null)) throw new Error('v9 量尺合併：同一段種子 i0 ' + r.i0 + ' 的 n／cap／v9／cond 不同');
    for (const [pol, c] of Object.entries(r.cells)) { if (g.cells[pol]) throw new Error('v9 量尺合併：i0 ' + r.i0 + ' 的 ' + pol + ' 出現兩次'); g.cells[pol] = c; }
  }
  list = [...byI0.values()].sort((a, b) => a.i0 - b.i0);
  const pols0 = Object.keys(list[0].cells).sort().join(',');
  for (const r of list) if (Object.keys(r.cells).sort().join(',') !== pols0) throw new Error('v9 量尺合併：i0 ' + r.i0 + ' 的打法（' + Object.keys(r.cells).sort() + '）跟第一段（' + pols0 + '）不同');
  const o = { ver: 1, i0: list[0].i0, n: 0, cap: list[0].cap, v9: list[0].v9, arg: list[0].arg, cond: list[0].cond, dcy: list[0].dcy || null, patch: list[0].patch || null, chunks: [], cells: {} };
  for (const r of list) {
    if (r.cap !== o.cap || r.v9 !== o.v9 || JSON.stringify(r.cond) !== JSON.stringify(o.cond) || JSON.stringify(r.dcy || null) !== JSON.stringify(o.dcy) || (r.patch || null) !== o.patch) throw new Error('v9 量尺合併：cap／v9／cond／patch 不同（' + JSON.stringify([r.i0, r.cap, r.v9, r.cond]) + '）');
    const last = o.chunks[o.chunks.length - 1];
    if (last && last[0] + last[1] !== r.i0) console.error('v9 量尺合併：種子不連續（' + JSON.stringify(o.chunks) + ' 之後是 ' + r.i0 + '）');
    o.chunks.push(...(r.chunks || [[r.i0, r.n]])); o.n += r.n;
    for (const [pol, c] of Object.entries(r.cells)) {
      const t = o.cells[pol] || (o.cells[pol] = { ends: [], cens: 0, G: null, D: null });
      t.ends = t.ends.concat(c.ends); t.cens += c.cens; t.G = t.G ? v9gAdd(t.G, c.G) : v9gCopy(c.G); if (c.D) t.D = t.D ? v9gAdd(t.D, c.D) : v9gCopy(c.D);
    }
  }
  for (const [pol, c] of Object.entries(o.cells)) if (c.ends.length !== o.n) throw new Error('v9 量尺合併：' + pol + ' 只有 ' + c.ends.length + ' 趟（應為 ' + o.n + '）');
  return o;
}
const v9gMed = a => { const s = Float64Array.from(a).sort(), n = s.length; if (!n) return null; const z = 0.98 * Math.sqrt(n);
  return { m: s[Math.ceil(n / 2) - 1], lo: s[Math.max(0, Math.floor(n / 2 - z) - 1)], hi: s[Math.min(n - 1, Math.ceil(n / 2 + z))] }; };
function v9gBoot(a, b, B) {                                             // 同一批種子配對：中位數差的 95% 區間（自助法；固定種子）
  if (!a || !b || a.length !== b.length || !a.length) return null;
  const n = a.length, R = EN.makeRng(0x9e3779b9), D = new Float64Array(B), x = new Float64Array(n), y = new Float64Array(n), k = Math.ceil(n / 2) - 1;
  for (let t = 0; t < B; t++) { for (let i = 0; i < n; i++) { const j = Math.floor(R() * n); x[i] = a[j]; y[i] = b[j]; } D[t] = x.sort()[k] - y.sort()[k]; }
  D.sort(); return { lo: D[Math.floor(0.025 * B)], hi: D[Math.ceil(0.975 * B) - 1] };
}
const v9gPr = (k, n) => (n ? { p: k / n, ci: 1.96 * Math.sqrt((k / n) * (1 - k / n) / n), k, n } : null);
const v9gPair = (Y, a, b) => { const n = Y.n; if (!n) return null; const ab = (Y.beat[a] || {})[b] | 0, ba = (Y.beat[b] || {})[a] | 0, m = (ab - ba) / n; return { d: m, ci: 1.96 * Math.sqrt(Math.max(0, (ab + ba) / n - m * m) / n), n }; };
// 可猜度：分組猜多數、雙折交叉驗證（單數趟學、雙數趟考，再反過來）；組 < 5 筆退回 fb 那一層；基準＝這一段全部猜多數。lift＝多猜中幾成（配對標準誤）
function v9gCV(T, band, kf, fb) {
  const rows = []; for (const [key, x] of Object.entries(T)) { const i = key.lastIndexOf('#'), k = key.slice(0, i); if (k.split('|')[0] === band) rows.push({ k, par: +key.slice(i + 1), f: x[0] | 0, r: x[1] | 0 }); }
  let N = 0, S = 0, S2 = 0, HK = 0, HB = 0, RE = 0;
  const maj = g => (g[1] > g[0] ? 1 : 0);
  for (const t of [0, 1]) {
    const grp = f => { const G = {}; for (const o of rows) { if (o.par === t) continue; const g = G[f(o.k)] || (G[f(o.k)] = [0, 0]); g[0] += o.f; g[1] += o.r; } return G; };
    const GK = grp(kf), GF = grp(fb), GB = grp(() => 'x'), gb = GB.x ? maj(GB.x) : 0;
    for (const o of rows) {
      if (o.par !== t) continue;
      const g = GK[kf(o.k)], f = GF[fb(o.k)], gk = g && g[0] + g[1] >= 5 ? maj(g) : f ? maj(f) : gb;
      const n = o.f + o.r, hk = gk ? o.r : o.f, hb = gb ? o.r : o.f;
      N += n; HK += hk; HB += hb; RE += o.r; if (gk !== gb) { S += hk - hb; S2 += n; }
    }
  }
  if (!N) return null;
  const lift = S / N; return { n: N, real: RE / N, acc: HK / N, base: HB / N, lift, ci: 1.96 * Math.sqrt(Math.max(0, S2 / N - lift * lift) / N) };
}
const v9gDrop = (k, m) => k.split('|').slice(0, -m).join('|');
const V9G_GUESS_PUB = k => v9gDrop(k, 1);                                 // g1 拿掉「也可能那張的顏色」＝只看其他公開欄位
function v9gCompute(R, B) {
  const rows = [], det = { policies: {}, base: {} }, P = V9_POLS.filter(p => R.cells[p]);
  const pc = x => (x == null ? '—' : (100 * x).toFixed(1) + '%'), pp = x => (x == null ? '—' : (x >= 0 ? '+' : '') + (100 * x).toFixed(1)), ci = x => '±' + (100 * x).toFixed(1);
  const row = (id, name, val, gate, ok, num) => rows.push({ id, name, val, gate, ok, num });
  const cellF = c => c.G.f.reduce((t, x) => v9gAdd(t, x), {});
  // 每支打法
  for (const [src, cells, out] of [['v9', R.cells, det.policies], ['base', B ? B.cells : {}, det.base]]) for (const [pol, c] of Object.entries(cells)) {
    const F = cellF(c), M = v9gMed(c.ends), e = c.ends;
    out[pol] = { n: e.length, median: M, mean: e.reduce((s, x) => s + x, 0) / Math.max(1, e.length), die13: v9gPr(e.filter(x => x <= 3).length, e.length), reach10: v9gPr(e.filter(x => x >= 10).length, e.length),
      reach50: v9gPr(e.filter(x => x >= 50).length, e.length), cens: c.cens / Math.max(1, e.length), fights: F.n, hands: F.n ? F.h / F.n : null, bar: v9gPr(F.bar, F.n), r6: v9gPr(F.r6, F.n), win: v9gPr(F.win, F.n),
      saw: v9gPr(F.saw, F.n), sawPer: F.n ? F.sawN / F.n : null, sawBy: Object.fromEntries(V9G_B4.map((k, i) => [k, v9gPr(c.G.f[i].saw, c.G.f[i].n)])),
      winBy: Object.fromEntries(V9G_B4.map((k, i) => [k, v9gPr(c.G.f[i].win, c.G.f[i].n)])) };
    if (src === 'v9' && c.D) out[pol].v9d = Object.fromEntries(V9D_BKEY.map((k, i) => [k, { raise: c.D.b[i].raise, swap: v9gPr(c.D.b[i].swap, c.D.b[i].raise), may: v9gPr(c.D.b[i].may, c.D.b[i].raise) }]));
  }
  if (!R.v9) return { rows, detail: det };
  const sumG = k => P.reduce((t, p) => v9gAdd(t, v9gCopy(R.cells[p].G[k])), Array.isArray(R.cells[P[0]].G[k]) ? [] : {});
  row('T9', '--v9 off 對基準逐位元相同', '另跑 dev/v9/build/t9.sh', '逐位元相同', null);
  const RG = sumG('rng'), IR = sumG('iron');
  row('亂數', '每手抽幾個亂數＝8（主線客人場，你洗牌那手不算）', RG.bad + ' / ' + RG.n + ' 手不是 8', '0 例外', RG.n > 0 && RG.bad === 0, { n: RG.n, bad: RG.bad });
  row('鐵則', '他出的 ∈ {舉的, 也可能}（第 1–30 位有舉牌的手）', IR.bad + ' / ' + IR.n + ' 手', '一萬手以上、0 例外', IR.n >= 10000 && IR.bad === 0, { n: IR.n, bad: IR.bad });
  const L = det.policies.v9label;
  if (L) row('易', 'v9label 第 1–3 位就輸掉', pc(L.die13.p) + '（' + ci(L.die13.ci) + '）', '5%–12%', L.die13.p >= 0.05 && L.die13.p <= 0.12, L.die13);
  const DD = P.filter(p => R.cells[p].D).reduce((t, p) => v9gAdd(t, v9gCopy(R.cells[p].D)), { b: [] });
  const sw = i => v9gPr(DD.b[i].swap, DD.b[i].raise), S12 = sw(0), S35 = sw(1);
  // 換花樣（店主 2026-12-22）開著＝騙得比較勤，門檻另訂（dev/v9/build/RULINGS.md 28 起）；關著照舊
  const MX = !!(C.v9 && C.v9.duel && C.v9.duel.rules && C.v9.duel.rules.mix === true), NC = !!(MX && C.v9.duel.rules.noCap === true), bn = (x, lo, hi) => x.p >= lo && x.p <= hi, S6 = v9gPr(DD.b[2].swap + DD.b[3].swap + DD.b[4].swap, DD.b[2].raise + DD.b[3].raise + DD.b[4].raise);
  row('唬 1–2', '他沒照舉的出（第 1–2 位，四支打法合計）', pc(S12.p) + '（' + ci(S12.ci) + '）', MX ? '16%–24%' : '12%–16%', MX ? bn(S12, 0.16, 0.24) : bn(S12, 0.12, 0.16), S12);
  row('唬 3–5', '他沒照舉的出（第 3–5 位）', pc(S35.p) + '（' + ci(S35.ci) + '）', MX ? '26%–34%' : '18%–24%', MX ? bn(S35, 0.26, 0.34) : bn(S35, 0.18, 0.24), S35);
  if (MX && S6) row('唬 6+', '他沒照舉的出（第 6 位起）', pc(S6.p) + '（' + ci(S6.ci) + '）', '24%–32%', bn(S6, 0.24, 0.32), S6);
  const MY = v9gPr(DD.b[0].may + DD.b[1].may, DD.b[0].raise + DD.b[1].raise);
  row('兩張', '掛著「也可能」的手（第 1–5 位）', pc(MY.p) + '（' + ci(MY.ci) + '）', '40%–60%', MY.p >= 0.40 && MY.p <= 0.60, MY);
  const SM = sumG('same'), S3 = SM[1], S615 = v9gAdd(v9gCopy(SM[2]), SM[3]);
  const best = (Y, ks) => ks.filter(k => Y.w[k] != null).reduce((b, k) => (b == null || (Y.w[k] | 0) > (Y.w[b] | 0) ? k : b), null);
  const d1b = best(S3, ['v9label', 'v9safe']), D1 = d1b && S3.w.v9reader != null ? v9gPair(S3, 'v9reader', d1b) : null;
  row('深1', '第 3–5 位同場勝率：v9reader − 較好的（v9label、v9safe）＝' + (d1b || '—'), D1 ? pp(D1.d) + ' 點（' + ci(D1.ci) + '；' + D1.n + ' 場）' : '—', '只記錄（預期 0–3 點）', null, D1);
  const d2b = best(S615, ['v9label', 'v9safe', 'v9stake']), D2 = d2b && S615.w.v9reader != null ? v9gPair(S615, 'v9reader', d2b) : null;
  row('深2', '第 6–15 位同場勝率：v9reader − 最好的簡單打法＝' + (d2b || '—'), D2 ? pp(D2.d) + ' 點（' + ci(D2.ci) + '；' + D2.n + ' 場）' : '—', '≥ +5 點', D2 ? D2.d >= 0.05 : null, D2);
  const far = (p, b) => {
    const a = R.cells[p], z = B && B.cells[b]; if (!a) return;
    const ma = v9gMed(a.ends), mb = z ? v9gMed(z.ends) : null, bt = z ? v9gBoot(a.ends, z.ends, 1000) : null;
    row('走多遠 ' + p, p + ' 整趟中位 對 現在（--v9 off）' + (LABEL[b] || b), ma.m + '（' + ma.lo + '–' + ma.hi + '）' + (mb ? ' 對 ' + mb.m + '（' + mb.lo + '–' + mb.hi + '）＝' + (ma.m - mb.m >= 0 ? '+' : '') + (ma.m - mb.m) + (bt ? '（配對 95%：' + bt.lo + '～' + bt.hi + '）' : '') : '（沒給 --v9base）'),
      '差 ≤ ±3 位', mb ? Math.abs(ma.m - mb.m) <= 3 : null, { a: ma, b: mb, boot: bt });
  };
  far('v9label', 'novice'); far('v9reader', 'thoughtful');
  for (const p of ['v9label', 'v9safe']) { const X = det.policies[p]; if (!X) continue; const ref = det.base.thoughtful ? det.base.thoughtful.saw.p : 0.42;
    row('看穿 ' + p, p + ' 每場至少看穿一次（主線客人場、整趟）', pc(X.saw.p) + '（' + ci(X.saw.ci) + '）；現在會讀的 ' + pc(ref) + (det.base.thoughtful ? '（--v9base 量到；J-depth 42%）' : '（J-depth）'),
      '記錄；差 > 15 點＝重量翻面那幾把尺', null, Object.assign({ ref, far: Math.abs(X.saw.p - ref) > 0.15 }, X.saw)); }
  for (const p of ['v9label', 'v9reader']) { const X = det.policies[p]; if (!X) continue;
    row('手數 ' + p, p + ' 一場平均手數；打滿比聲望條結束的比例', X.hands.toFixed(2) + ' 手；' + pc(X.bar.p) + '（' + ci(X.bar.ci) + '）', NC ? '4.0–5.2 手；0%' : '3.8–4.6 手；≤15%', NC ? X.hands >= 4 && X.hands <= 5.2 && X.bar.p === 0 : X.hands >= 3.8 && X.hands <= 4.6 && X.bar.p <= 0.15, { hands: X.hands, bar: X.bar }); }
  const G1 = sumG('g1'), G2 = sumG('g2'); det.guess = {};
  for (const b of V9G_B4) {
    const full = v9gCV(G1, b, k => k, V9G_GUESS_PUB), pub = v9gCV(G1, b, V9G_GUESS_PUB, () => 'x'), colOnly = v9gCV(G1, b, k => k.split('|')[0] + '|' + k.split('|')[3], () => 'x'), more = v9gCV(G2, b, k => k, k => v9gDrop(k, 2));
    det.guess[b] = { full, pub, colOnly, more };
    if (full) row('可猜度 ' + b, '「也可能」真假：公開欄位（你上一手的應對、連續、他手上亮著哪幾色、有沒有蓋牌、也可能那張的顏色）比全猜多數多猜中', pp(full.lift) + ' 點（' + ci(full.ci) + '；' + full.n + ' 手、真的 ' + pc(full.real) + '）',
      '≤ 3 點', full.lift <= 0.03, full);
  }
  if (R.cells[P[0]].G.rep) {
    const RP = sumG('rep'); det.rep = {};
    V9G_B4.forEach((k, i) => { const X = RP[i], q = (a, n) => (n ? a / n : null), T = X.run.reduce((a, b) => a + b, 0), TS = X.srun.reduce((a, b) => a + b, 0);
      det.rep[k] = { n: X.n, say: q(X.say, X.n), act: q(X.act, X.n), lieSame: q(X.sd, X.ss + X.sd), lieDiff: q(X.ds, X.ds + X.dd), sd: q(X.sd, X.n), ds: q(X.ds, X.n), ss: q(X.ss, X.n), dd: q(X.dd, X.n), one: q(X.one, X.n), hold: q(X.hold, X.n), alt: q(X.alt, X.n),
        run3: q(X.run[2] + X.run[3] + X.run[4], T), run4: q(X.run[3] + X.run[4], T), srun3: q(X.srun[2] + X.srun[3] + X.srun[4], TS), srun4: q(X.srun[3] + X.srun[4], TS), fights: T, hh: X.hh || null, st: X.st || null, mk: X.mk || null };
      if (MX && X.n) { const y = det.rep[k]; row('花樣 ' + k, '說的跟他上一手出的同一種時是騙的／說不同種其實還是那一種／一場連出三手以上同一種', pc(y.lieSame) + '／' + pc(y.lieDiff) + '／' + pc(y.run3), '35%–60%／≥ 12%／≤ 14%', y.lieSame >= 0.35 && y.lieSame <= 0.60 && y.lieDiff >= 0.12 && y.run3 <= 0.14, y); } });
  }
  const HU = sumG('hup'); det.hup = Object.fromEntries(V9G_B4.map((k, i) => [k, v9gPr(HU[i].up, HU[i].raise)]));
  det.same = Object.fromEntries(V9G_SB.map((k, i) => [k, { n: SM[i].n, pols: Object.fromEntries(Object.keys(SM[i].w).concat(Object.keys(SM[i].h)).filter((x, j, a) => a.indexOf(x) === j).map(p => [p, { win: v9gPr(SM[i].w[p] | 0, SM[i].n), hands: SM[i].n ? (SM[i].h[p] | 0) / SM[i].n : null, bar: v9gPr(SM[i].bar[p] | 0, SM[i].n), saw: v9gPr(SM[i].saw[p] | 0, SM[i].n) }])) }]));
  det.swapBy = Object.fromEntries(V9D_BKEY.map((k, i) => [k, { raise: DD.b[i].raise, swap: v9gPr(DD.b[i].swap, DD.b[i].raise), may: v9gPr(DD.b[i].may, DD.b[i].raise), none: DD.b[i].none, hands: DD.b[i].hands }]));
  if (R.cond) {
    const CD = sumG('cond'), S15 = v9gAdd(v9gCopy(SM[0]), SM[1]), S35c = SM[1];
    const vs = (Y, a, b) => (Y.w[a] != null && Y.w[b] != null ? v9gPair(Y, a, b) : null);
    det.cond = { cfg: R.cond, hands: CD, f1: CD.f1, miss1: CD.miss1,
      by: { '1-5': { vsLabel: vs(S15, 'v9cond', 'v9label'), vsSafe: vs(S15, 'v9cond', 'v9safe'), readerVsLabel: vs(S15, 'v9reader', 'v9label'), readerVsSafe: vs(S15, 'v9reader', 'v9safe') },
        '3-5': { vsLabel: vs(S35c, 'v9cond', 'v9label'), vsSafe: vs(S35c, 'v9cond', 'v9safe') } } };
  }
  return { rows, detail: det };
}
function v9gPrint(out, R, B) {
  const pc = x => (x == null ? '—' : (100 * x).toFixed(1) + '%'), f2 = x => (x == null ? '—' : x.toFixed(2));
  console.log('\n### v9 量尺（SPEC 1-4；--v9gates；v9 開著 n ' + R.n + '、種子 ' + JSON.stringify(R.chunks) + '、cap ' + R.cap + (B ? '；對照 --v9 off n ' + B.n + ' ' + JSON.stringify(B.chunks) : '') + (R.cond ? '；--v9cond ' + JSON.stringify(R.cond) : '') + (R.dcy ? '；--v9dcy ' + JSON.stringify(R.dcy) : '') + (R.patch ? '；--patch ' + R.patch : '') + '）');
  if (out.rows.length) {
    console.log('| 尺 | 量什麼 | 量到 | 門檻 | 過不過 |'); console.log('|---|---|---|---|---|');
    for (const r of out.rows) console.log('| ' + r.id + ' | ' + r.name + ' | ' + r.val + ' | ' + r.gate + ' | ' + (r.ok == null ? (r.num && r.num.far ? '記錄（差 > 15 點）' : '記錄') : r.ok ? '過' : '**不過**') + ' |');
  }
  const D = out.detail;
  console.log('\n| 打法 | n | 深度中位（95%） | 平均 | 第 1–3 位輸 | 到第 10 位 | 到第 50 位 | 一場幾手 | 比聲望條結束 | 每場看穿 ≥1 | 客人場勝率 1-5／6-10／11-15／16+ |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const [src, T] of [['', D.policies], ['（--v9 off）', D.base]]) for (const [p, X] of Object.entries(T))
    console.log('| ' + (LABEL[p] || p) + src + ' | ' + X.n + ' | ' + X.median.m + '（' + X.median.lo + '–' + X.median.hi + '） | ' + X.mean.toFixed(1) + ' | ' + pc(X.die13.p) + ' | ' + pc(X.reach10.p) + ' | ' + pc(X.reach50.p) + ' | ' + f2(X.hands) + ' | ' + pc(X.bar && X.bar.p) + ' | ' + pc(X.saw && X.saw.p) + ' | ' + V9G_B4.map(k => pc(X.winBy[k] && X.winBy[k].p)).join('／') + ' |');
  if (!R.v9) return;
  if (D.swapBy) { console.log('\n| 位數 | ' + V9D_BKEY.join(' | ') + ' |'); console.log('|---|' + V9D_BKEY.map(() => '---|').join(''));
    console.log('| 沒照舉的出（四支合計） | ' + V9D_BKEY.map(k => pc(D.swapBy[k].swap && D.swapBy[k].swap.p)).join(' | ') + ' |');
    console.log('| 掛也可能 | ' + V9D_BKEY.map(k => pc(D.swapBy[k].may && D.swapBy[k].may.p)).join(' | ') + ' |');
    for (const p of Object.keys(D.policies)) if (D.policies[p].v9d) console.log('| 沒照舉／掛（' + p + '） | ' + V9D_BKEY.map(k => pc(D.policies[p].v9d[k].swap && D.policies[p].v9d[k].swap.p) + '／' + pc(D.policies[p].v9d[k].may && D.policies[p].v9d[k].may.p)).join(' | ') + ' |'); }
  if (D.same) { const ps = [...new Set(Object.values(D.same).flatMap(x => Object.keys(x.pols)))];
    console.log('\n同場對照（每場開打的局面各打一次）：勝率（看穿 ≥1／比聲望條）\n'); console.log('| 位數 | 場 | ' + ps.join(' | ') + ' |'); console.log('|---|---|' + ps.map(() => '---|').join(''));
    for (const [k, S] of Object.entries(D.same)) console.log('| ' + k + ' | ' + S.n + ' | ' + ps.map(p => S.pols[p] ? pc(S.pols[p].win.p) + '（' + pc(S.pols[p].saw.p) + '／' + pc(S.pols[p].bar.p) + '）' : '—').join(' | ') + ' |'); }
  if (D.guess) { console.log('\n可猜度（雙折交叉驗證，點＝多猜中幾成；±＝95%）：\n'); console.log('| 位數 | 掛也可能的手 | 真的 | 全猜多數 | 公開欄位＋顏色 | 只看公開欄位 | 只看顏色 | 再加聲望比、第幾手 |'); console.log('|---|---|---|---|---|---|---|---|');
    const L = x => (x ? (x.lift >= 0 ? '+' : '') + (100 * x.lift).toFixed(1) + '（±' + (100 * x.ci).toFixed(1) + '）' : '—');
    for (const [k, G] of Object.entries(D.guess)) if (G.full) console.log('| ' + k + ' | ' + G.full.n + ' | ' + pc(G.full.real) + ' | ' + pc(G.full.base) + ' | ' + L(G.full) + ' | ' + L(G.pub) + ' | ' + L(G.colOnly) + ' | ' + L(G.more) + ' |'); }
  if (D.rep) {
    console.log('\n換花樣（第 2 手起；跟他上一手出的比）：\n\n| 位數 | 手 | 說的跟上一手說的一樣 | 出的跟上一手出的一樣 | 說一樣、真的一樣 | 說一樣、其實換掉 | 說不一樣、其實還是那一種 | 說不一樣、真的換 | 說一樣時騙人 | 說不一樣時騙人 | 手上只有一種 | 一場裡連出 3 手以上／4 手以上 | 連說 3 手以上／4 手以上 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const [k, X] of Object.entries(D.rep)) if (X.n) console.log('| ' + [k, X.n, pc(X.say), pc(X.act), pc(X.ss), pc(X.sd), pc(X.ds), pc(X.dd), pc(X.lieSame), pc(X.lieDiff), pc(X.one), pc(X.run3) + '／' + pc(X.run4), pc(X.srun3) + '／' + pc(X.srun4)].join(' | ') + ' |');
  }
  if (D.hup) console.log('\nD10 舉的是蓋著那張而翻開（佔有舉牌的手）：' + V9G_B4.map(k => k + ' ' + pc(D.hup[k] && D.hup[k].p)).join('、'));
  if (D.cond) { const c = D.cond, P2 = x => (x ? (x.d >= 0 ? '+' : '') + (100 * x.d).toFixed(1) + '（±' + (100 * x.ci).toFixed(1) + '）' : '—');
    console.log('\n實驗 --v9cond ' + JSON.stringify(c.cfg) + '：手的狀態 他少 ' + c.hands.lo + '／他多 ' + c.hands.hi + '／一樣 ' + c.hands.eq + '（第 1 手 ' + c.f1 + ' 場、預估不準 ' + c.miss1 + '）');
    console.log('  第 1–5 位同場：v9cond − v9label ' + P2(c.by['1-5'].vsLabel) + '、− v9safe ' + P2(c.by['1-5'].vsSafe) + '；v9reader − v9label ' + P2(c.by['1-5'].readerVsLabel) + '、− v9safe ' + P2(c.by['1-5'].readerVsSafe) + '；第 3–5 位 v9cond − v9label ' + P2(c.by['3-5'].vsLabel) + '、− v9safe ' + P2(c.by['3-5'].vsSafe)); }
}
function v9gReadRaw(list) { return list.split(',').filter(Boolean).map(f => { const J = JSON.parse(fs.readFileSync(path.resolve(f), 'utf8')), g = J.v9gates || J; if (!g.raw) throw new Error(f + '：沒有 v9gates.raw'); return g.raw; }); }
// ---------------- v7 手型統計（dev/v7/SPEC.md §3 的 T2／T3／T4／T7／T9；欄位見檔頭 v7h；--v7 有規則生效或 --v7stats 才記） ----------------
//   量具不取任何亂數、不改狀態：對照策略拿 null 亂數（策略自己用局面雜湊）與各自的 mem；T7 在 EN.clone 的拷貝上算
const V7_BANDS = [[1, 5], [6, 10], [11, 15], [16, 25], [26, 1e9]], V7_BKEY = ['1-5', '6-10', '11-15', '16-25', '26+'];
const v7Band = d => V7_BANDS.findIndex(([a, b]) => d >= a && d <= b);
const V7_PROBES = ['v7readerH', 'v7reader', 'v7safe', 'v7back', 'formula', 'novice'];
const V7_PAIRS = []; for (let i = 0; i < V7_PROBES.length; i++) for (let j = i + 1; j < V7_PROBES.length; j++) V7_PAIRS.push([V7_PROBES[i], V7_PROBES[j]]);
const zN = n => new Array(n).fill(0), ATTRS = EN.ATTRS;
// T12（E3；買唱片還有沒有用）：每張牌的來源。start＝開局牌（老闆送的、特價箱挑的、序章男子那張：第 1 位開打前就在包包裡的）、shop＝櫃檯箱子買的、
//   radio＝收音機那張、loot＝領獎拿的（戰利品列、藏家寶箱）、other＝其他（攤位、選秀、切磋）。離開包包（賣掉、交還）就忘記，再拿到照那時的來源算
const V7_SRC = ['start', 'shop', 'radio', 'loot', 'other'];
const v7SrcZero = () => Object.fromEntries(V7_SRC.map(k => [k, 0]));
const v7hBand = () => ({ hands: 0, eN: zN(5), eCol: zN(4), eAce: 0, safe: 0, safe4: 0, safeWin4: 0,
  pCol: { 3: zN(4), 4: zN(4), 5: zN(4) }, pBack: zN(4), pCards: zN(7), hands4: 0, pCards4: zN(7), pAce: 0, rest: 0,
  act: { c: 0, o: 0, h: 0, ace: 0, apex: 0, inSafe: 0, back: 0 },
  probe: { n: 0, allSame: 0, inSafe: Object.fromEntries(V7_PROBES.map(k => [k, 0])), vsAct: Object.fromEntries(V7_PROBES.map(k => [k, { attr: 0, act: 0 }])),
    diff: Object.fromEntries(V7_PAIRS.map(([a, b]) => [a + '|' + b, { attr: 0, act: 0 }])) },
  fights: 0, wins: 0, fHands: 0, hHist: zN(7), r6: 0, bar: 0, ko: 0, koCounter: 0, eHp: 0, cHit: 0, cDmg: 0, pHit: 0, pDmg: 0,
  same: Object.fromEntries(V7_PROBES.map(k => [k, { fights: 0, wins: 0, hands: 0, bar: 0 }])),
  lu: { n: 0, cards: 0, two4: 0, hist: zN(7), worn: 0, wHist: zN(8), layers: 0, src: v7SrcZero() },
  posN: 0, play: v7SrcZero(), buy: { shop: 0, shopSpent: 0, radio: 0, radioSpent: 0, loot: 0, other: 0, sold: 0 } });
const v7hZero = () => ({ b: V7_BANDS.map(v7hBand), t7: { pol: V7_T7POL, any: { hands: 0, changed: 0 }, none: { hands: 0, changed: 0 }, by: {} }, wear: { runs: 0, fw: [] } });
const v7ActKey = a => (!a ? '-' : a.ace ? 'A' : a.i + a.attr);
// HS＝{ H: 這一格的 v7h 累計, d: 第幾位, mem: {對照策略: 它自己的 mem} }
function v7HandRec(HS, duel, act, K) {
  const b = v7Band(HS.d); if (b < 0) return;
  const B = HS.H.b[b], v = EN.view(duel), axisOf = a => (a ? (a.ace ? v.aceAxis || a.attr : a.attr) : null);
  const eHand = (duel.e.hand || []).filter(Boolean), backs = EN.v7Backs(eHand), S = EN.v7Colors(backs);
  // 蓋一張（C.v7.backs.hide 1；店主 12-10 試玩回饋七）：「不會被剋的顏色」改照玩家看得到的算——亮著的色背＋蓋著那張可能的顏色（engine v7Held；公開資訊）。沒有蓋著的＝跟讀真值同一份
  const hideOn = EN.v7Hide(duel), hidden = hideOn && (v.eBacks || []).some(x => x && x.hid), lit = hidden ? EN.v7Colors(v.eBacks) : S, F = EN.v7Safe(hidden ? EN.v7Held(v) : S);
  const Hd = hideOn ? B.hide || (B.hide = { hands: 0, hid: 0, col: zN(4), safeT: 0, inSafeT: Object.fromEntries(V7_PROBES.map(k => [k, 0])) }) : null, FT = hideOn ? EN.v7Safe(S) : null;
  if (Hd) { Hd.hands++; if (hidden) { Hd.hid++; Hd.col[new Set((EN.v7HidDist(v) || []).map(x => x.a)).size]++; } if (FT.length) Hd.safeT++; }
  B.hands++; B.eN[Math.min(4, eHand.length)]++; B.eCol[S.length]++; if (backs.some(x => x.ace)) B.eAce++;
  // 你這手：每色出得了的最高星（王牌能丟＝算它那一軸）、可出幾張、主打色幾色、休息幾張
  const legal = EN.legalActions(duel), hand = duel.p.hand || [], idx = [...new Set(legal.filter(a => !a.ace).map(a => a.i))], aceOk = legal.some(a => a.ace);
  const top = { c: 0, o: 0, h: 0 };
  for (const i of idx) for (const a of ATTRS) top[a] = Math.max(top[a], EN.star(hand[i], a));
  if (aceOk && v.aceAxis) top[v.aceAxis] = Math.max(top[v.aceAxis], v.aceStar != null ? v.aceStar : CFG.aceStar);
  for (const t of [3, 4, 5]) B.pCol[t][ATTRS.filter(a => top[a] >= t).length]++;
  B.pBack[new Set(idx.map(i => EN.backOf(hand[i]))).size]++;
  B.pCards[Math.min(6, idx.length)]++; if (aceOk) B.pAce++;
  if ((duel.n | 0) >= 4) { B.hands4++; B.pCards4[Math.min(6, idx.length)]++; }   // E3：第 4 手起手上可出幾張（休息 2／3 手對照表用）
  B.rest += hand.filter(Boolean).length - idx.length;
  if (F.length) { B.safe++; const F4 = F.filter(a => top[a] >= 4); if (F4.length) B.safe4++; if (F4.some(a => lit.some(x => EN.BEATS[a] === x))) B.safeWin4++; }
  // 這支策略實際出的
  const ax = axisOf(act), ak = v7ActKey(act);
  if (act.ace) B.act.ace++; if (act.apex) B.act.apex++; if (ax) B.act[ax]++;
  if (ax && F.includes(ax)) B.act.inSafe++;
  if (!act.ace && hand[act.i] && EN.backOf(hand[act.i]) === ax) B.act.back++;
  if (HS.src && !act.ace && hand[act.i]) { const k = HS.src.get(hand[act.i].id); B.play[k || 'other']++; }   // T12：這一手出的那張是哪來的
  if (V7_LITE) return;
  // 對照策略：同一個局面各出什麼
  const P = B.probe, got = {};
  for (const k of V7_PROBES) { const a = EN.policies[k](duel, null, HS.mem[k] || (HS.mem[k] = {}), K); got[k] = { attr: axisOf(a), key: v7ActKey(a) }; }
  P.n++; if (V7_PROBES.every(k => got[k].attr === got[V7_PROBES[0]].attr)) P.allSame++;
  for (const k of V7_PROBES) { if (F.includes(got[k].attr)) P.inSafe[k]++; if (Hd && FT.includes(got[k].attr)) Hd.inSafeT[k]++; if (got[k].attr !== ax) P.vsAct[k].attr++; if (got[k].key !== ak) P.vsAct[k].act++; }
  for (const [x, y] of V7_PAIRS) { const D = P.diff[x + '|' + y]; if (got[x].attr !== got[y].attr) D.attr++; if (got[x].key !== got[y].key) D.act++; }
  // T7：拿掉配件，--v7t7 那支策略出的顏色變不變
  const rel = (duel.p.relics || []).map(r => r && r.id).filter(Boolean);
  if (rel.length) {
    const T = HS.H.t7, fn = EN.policies[V7_T7POL], a0 = axisOf(fn(duel, null, {}, K));
    const without = ids => { const d2 = EN.clone(duel); d2.p.relics = d2.p.relics.filter(r => !ids.includes(r.id)); return axisOf(fn(d2, null, {}, K)); };
    let any = false;
    for (const id of rel) { const Y = T.by[id] || (T.by[id] = { hands: 0, changed: 0 }); Y.hands++; if (without([id]) !== a0) { Y.changed++; any = true; } }
    T.any.hands++; if (any) T.any.changed++;
    T.none.hands++; if (rel.length > 1 ? without(rel) !== a0 : any) T.none.changed++;
  }
}
function v7FightRec(H, d, duel) {
  const b = v7Band(d); if (b < 0) return;
  const B = H.b[b], hands = duel.stats.hands, by = duel.over && duel.over.by, win = !!(duel.over && duel.over.win);
  B.fights++; if (win) B.wins++; B.fHands += hands; B.hHist[Math.min(6, hands)]++; if (hands >= CFG.maxRounds) B.r6++;
  if (by === 'rounds') B.bar++; else if (by === 'hp' && win) { B.ko++; B.koCounter += duel.stats.counter | 0; }
  B.eHp += duel.e.max | 0;
  for (const l of duel.log) { if (l.kind === 'counter') { B.cHit++; B.cDmg += l.toE; } else if (l.kind === 'countered') { B.pHit++; B.pDmg += l.toP; } }
}
// T1 同場對照：這一場開打的那個局面，拷貝一份給每支對照策略各打完一次（同一位客人、同一副牌、同一個對決種子、你同樣的聲望與配件）；不動真的那一場、不取亂數
function v7SameRec(HS, duel, K) {
  if (V7_LITE) return;
  const b = v7Band(HS.d); if (b < 0) return;
  const S = HS.H.b[b].same;
  for (const k of V7_PROBES) {
    const d2 = EN.clone(duel), fn = EN.policies[k], mem = {}; let g = 0;
    while (!d2.over) { if (++g > (d2.noCap ? 400 : 20)) throw new Error('runaway probe duel ' + k); const a = fn(d2, null, mem, K); if (!EN.isLegal(d2, a)) throw new Error('illegal act from probe ' + k + ': ' + JSON.stringify(a)); EN.resolveTurn(d2, a); }
    const Y = S[k]; Y.fights++; if (d2.over.win) Y.wins++; Y.hands += d2.stats.hands; if (d2.over.by === 'rounds') Y.bar++;
  }
}
// T9：上場制那幾輪，這一位上場那幾張裡「兩軸以上 ≥4 星」幾張（原卡＋重壓的加星；不算聽膩）
function v7LuRec(H, d, run, SRC) {
  if (!(EN.lineupOn(run) && EN.luRound(run))) return;
  const b = v7Band(d); if (b < 0) return;
  const L = H.b[b].lu, ids = EN.lineupOf(run, C);
  if (SRC) for (const id of ids) L.src[SRC.get(id) || 'other']++;   // T12：上場那幾張各是哪來的
  const two = ids.filter(id => { const c = EN.pressCopy(C.cards[id], EN.plusOf(run, id), 5); return !!c && ATTRS.filter(a => EN.star(c, a) >= 4).length >= 2; }).length;
  L.n++; L.cards += ids.length; L.two4 += two; L.hist[Math.min(6, two)]++;
  // S1b 耐聽 v7 版的量尺：這一位開打時，上場那幾張裡聽膩（≥1 層）的有幾張（同時聽膩）、層數和
  const lay = ids.map(id => EN.wearLayers(run, C, id)), wn = lay.filter(x => x > 0).length;
  L.worn += wn; L.wHist[Math.min(7, wn)]++; L.layers += lay.reduce((s, x) => s + x, 0);
}
// S1b：第一次聽膩在第幾位（這一趟第一次「開打時包包裡有聽膩的牌」的那一位＝上一位打完聽膩的；每趟只記一次；HS.fw＝這一趟記過了沒）
function v7WearRec(HS, d, run) {
  if (HS.fw || !EN.wearOn(run)) return;
  if ((run.bag || []).some(id => EN.wearLayers(run, C, id) > 0)) { HS.fw = true; HS.H.wear.fw.push(d); }
}
const v7q = (a, q) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const v7hOut = H => ({ bands: V7_BKEY, probes: V7_PROBES, by: Object.fromEntries(V7_BKEY.map((k, i) => [k, H.b[i]])), t7: Object.assign({}, H.t7, { by: Object.fromEntries(Object.keys(H.t7.by).sort().map(k => [k, H.t7.by[k]])) }),
  wear: { runs: H.wear.runs, worn: H.wear.fw.length, p25: v7q(H.wear.fw, 0.25), median: v7q(H.wear.fw, 0.5), p75: v7q(H.wear.fw, 0.75), by10: H.wear.fw.filter(x => x <= 10).length, by25: H.wear.fw.filter(x => x <= 25).length } });
// ---------------- v8 量尺統計（dev/v8/SPEC.md §7 W1–W6；量尺表 dev/v8/build/rulers.mjs；--v8 有規則生效或 --v8stats 才記、JSON 每格才多 v8x）----------------
//   不取亂數、不改狀態：W5 的對照在 EN.clone 的拷貝上算（策略拿 null 亂數、這手出牌前 mem 的拷貝）。位數段同 v7h（1-5／6-10／11-15／16-25／26+），只記主線客人場
//   v8x＝{ bands, runs, by:{段:{fights, wins, hands, ko 你打倒他, ko2 打倒他而且你只剋中 ≤2 下（W2）, tagFx{first,mint,sign} 籤生效幾手, signFlip 靠簽名翻面幾次（log enc.via 'sign'；v8.1 E3）,
//            w5{hands 同色（主打色 backOf）有兩張以上可出、其中有籤的手, changed 拿掉籤之後這支策略出的那張不一樣, attr 出的顏色不一樣, to{first,mint,sign,none} 有籤時改出的那張帶什麼籤},
//            w5any{hands 有籤的牌可出、可出 ≥2 張的手, changed}}},
//          money{10,15:{n, sum}}＝第 10／15 位首戰開打前身上的錢（W6）；tagLu{11,16:{n, sum 那一場牌堆裡帶籤幾張（duel.pTag）, lu 上場制那一輪的場, cards 牌堆張數和}}（W4）；
//          run{…}＝每趟結束時 run.stats.v8 各欄的和（委託、盲選、整新、戰利品帶籤…；plays 不收；v8.3 T6 多 askLike 像的放了幾張／askLikeBuy 被買走幾張〔ask.like 開著才有〕） }
const v8xBand = () => ({ fights: 0, wins: 0, hands: 0, ko: 0, ko2: 0, tagFx: { first: 0, mint: 0, sign: 0 }, signFlip: 0,
  w5: { hands: 0, changed: 0, attr: 0, to: { first: 0, mint: 0, sign: 0, none: 0 } }, w5any: { hands: 0, changed: 0 } });
const v8xZero = () => ({ runs: 0, b: V7_BANDS.map(v8xBand), money: { 10: { n: 0, sum: 0 }, 15: { n: 0, sum: 0 } },
  tagLu: { 11: { n: 0, sum: 0, lu: 0, cards: 0 }, 16: { n: 0, sum: 0, lu: 0, cards: 0 } }, run: {} });
// W5：這一手有籤的牌可出、可出 ≥2 張 → 在兩份拷貝上各問一次這支策略（帶籤／拿掉籤），出的那張不一樣＝籤改變了出牌
function v8HandRec(VS, duel, fn, mem0, K) {
  const b = v7Band(VS.d); if (b < 0) return;
  const B = VS.X.b[b], T = duel.pTag, hand = duel.p.hand || [];
  const idx = [...new Set(EN.legalActions(duel).filter(a => !a.ace).map(a => a.i))].filter(i => hand[i]);
  if (idx.length < 2 || !idx.some(i => T[hand[i].id])) return;
  const grp = {}; for (const i of idx) { const k = EN.backOf(hand[i]); (grp[k] || (grp[k] = [])).push(hand[i].id); }
  const strict = Object.values(grp).some(g => g.length >= 2 && g.some(id => T[id]));
  const d1 = EN.clone(duel), d0 = EN.clone(duel); d0.pTag = {};
  const a1 = fn(d1, null, structuredClone(mem0), K), a0 = fn(d0, null, structuredClone(mem0), K);
  const idOf = a => (!a ? '-' : a.ace ? 'A' : (hand[a.i] && hand[a.i].id) || '-'), chg = idOf(a1) !== idOf(a0);
  B.w5any.hands++; if (chg) B.w5any.changed++;
  if (!strict) return;
  const W = B.w5; W.hands++;
  if (chg) { W.changed++; const k = a1 && !a1.ace && hand[a1.i] ? T[hand[a1.i].id] : null; W.to[W.to[k] != null ? k : 'none']++; }
  if ((a1 && a1.attr) !== (a0 && a0.attr)) W.attr++;
}
function v8FightRec(X, d, duel) {
  const b = v7Band(d); if (b < 0) return;
  const B = X.b[b], win = !!(duel.over && duel.over.win), by = duel.over && duel.over.by;
  B.fights++; if (win) B.wins++; B.hands += duel.stats.hands;
  if (by === 'hp' && win) { B.ko++; if ((duel.stats.counter | 0) <= 2) B.ko2++; }
  for (const l of duel.log) { if (l.tag && B.tagFx[l.tag.k] != null) B.tagFx[l.tag.k]++; if (l.enc && l.enc.via === 'sign') B.signFlip++; }
}
const v8xOut = (X, n) => ({ bands: V7_BKEY, runs: X.runs, by: Object.fromEntries(V7_BKEY.map((k, i) => [k, X.b[i]])), money: X.money, tagLu: X.tagLu,
  run: Object.fromEntries(Object.keys(X.run).sort().map(k => [k, X.run[k] / Math.max(1, n)])) });
const bagPower = run => run.bag.reduce((s, id) => s + EN.power(C.cards[id]), 0) / Math.max(1, run.bag.length);
// 收音機（smart 流程）：每輪一次。轉哪格＝抽卡池裡「剋下一位主屬性（換牌、加星後的牌單＋他帶的王牌）那軸」平均星最高的那格（抽到哪張不偷看；壓力測試：比隨便轉更強）；
//   轉到就看買不買得起（engine.bargainPriceIn＝原價）：包包有空位、錢夠就買；包包滿＝賣掉能賣的最弱那張（不是送的、不是種子）換，電台那張要比它強、錢加賣回的要夠
//   包包不限（預設）：不會滿；收進包包 bagScore 要漲（engine.bagGain > 0.005）才買，不然不買（牌組變大會稀釋）
function radioSmart(run, R) {
  if (!EN.canRadio || !EN.canRadio(run)) return;
  const id = run.order[run.idx], E = C.enemies[id]; if (!E) return;
  const g = EN.guestDef(run, C, id, run.pos);                         // 換牌、加星、照主屬性組的那副（＝startFight 會打到的）
  const deck = g.deck.slice(); if (g.ace) deck.push(g.ace);
  const T = EN.COUNTER_OF[EN.deckMain(deck, E.taste)];
  let best = null, bv = -1;
  for (const cell of C.tunes.order) {
    const pool = EN.radioPool(run, C, cell); if (!pool.length) continue;
    const v = pool.reduce((s, x) => s + EN.star(C.cards[x], T), 0) / pool.length;
    if (v > bv) { bv = v; best = cell; }
  }
  if (!best) return;
  ok(EN.choose(run, C, { type: 'radio', cell: best }), 'radio', best); R.spins++;
  const rid = run.shop.radio.id, price = EN.bargainPriceIn(run, C, rid), ch = { type: 'buyBargain', ids: [rid] };
  if (EN.bagFull(run)) {                                             // 有上限而且滿了才賣（bagMax null／0／負數＝不限，跟 Infinity 一樣）
    const weak = run.bag.filter(x => !EN.isGift(run, C, x) && !EN.isSeed(run, C, x)).sort((a, b) => EN.power(C.cards[a]) - EN.power(C.cards[b]))[0];
    if (weak == null || EN.power(C.cards[weak]) >= EN.power(C.cards[rid])) return;
    ch.sellIds = [weak];
  } else if (!EN.bagLimited() && EN.bagGain(run, C, rid) <= 0.005) return;
  const earn = (ch.sellIds || []).reduce((s, x) => s + EN.sellValue(C, C.cards[x]), 0);
  if (run.money + earn < price) return;
  ok(EN.choose(run, C, ch), 'radio buy', ch); R.bought++; R.spent += price;
}

// ---------------- 第 B 波：--want／--seeds／--browse 的輸入（每一趟固定、跟策略與流程無關＝同一批客人） ----------------
// --want N：有箱子的非頂點卡裡 hash01('want#'+趟+'#'+id) 最小的 N 張（照雜湊由小到大＝清單順序；engine 每檔自己重洗擲的順序）
const WANT_SRC = WANT_N ? Object.keys(C.cards).filter(id => { const c = C.cards[id]; return c && c.bin && C.bins[c.bin] && !c.tier; }) : [];
const WANT_MEMO = new Map();
function wantFor(i) {
  if (WANT_MEMO.has(i)) return WANT_MEMO.get(i);
  const w = WANT_SRC.map(id => ({ id, h: EN.hash01('want#' + i + '#' + id) })).sort((a, b) => a.h - b.h || (a.id < b.id ? -1 : 1)).slice(0, WANT_N).map(x => x.id);
  WANT_MEMO.set(i, w); return w;
}
// --seeds k:rarity：稀有度＝rarity 的非頂點、非特價（新舊）、非王牌卡裡 peak 最高、同分 hash01('seeds#'+趟+'#'+id) 最小的 k 張（engine canSeed 也要過）
const SEED_SRC = SEEDS ? (() => {
  const bg = new Set([].concat((C.bargain || {}).pool || [], (C.bargain || {}).retired || [])), aces = new Set(Object.values(C.aces || {}));
  return Object.keys(C.cards).filter(id => { const c = C.cards[id]; return c && !c.tier && !bg.has(id) && !aces.has(id) && EN.rarity(c) === SEEDS.rarity && EN.canSeed(C, id); })
    .map(id => ({ id, p: EN.peak(C.cards[id]) }));
})() : [];
const SEED_MEMO = new Map();
function seedsFor(i) {
  if (!SEEDS || !SEEDS.k) return [];
  if (SEED_MEMO.has(i)) return SEED_MEMO.get(i);
  const s = SEED_SRC.map(x => ({ id: x.id, p: x.p, h: EN.hash01('seeds#' + i + '#' + x.id) })).sort((a, b) => b.p - a.p || a.h - b.h || (a.id < b.id ? -1 : 1)).slice(0, SEEDS.k).map(x => x.id);
  SEED_MEMO.set(i, s); return s;
}
// --browse k：這一位只「打開」FEATURE＋其他箱裡 hash01(seedKey#runNo#pos#browse#箱) 最小的 k−1 箱。回 run 的淺複本（shop 也淺複製、bins 只留那幾箱、照原本箱子順序）；
//   shopPolicy 自己會 clone，不改真的 run。打開的箱 ≥ 全部＝回原 run（k=16 不走這裡＝輸出跟沒有這個旗標逐字相同）
function browseKeys(run) {
  const keys = Object.keys(run.shop.bins), rest = keys.filter(k => k !== 'feature');
  const open = new Set(rest.map(k => ({ k, h: EN.hash01(run.seedKey + '#' + run.runNo + '#' + run.pos + '#browse#' + k) })).sort((a, b) => a.h - b.h || (a.k < b.k ? -1 : 1)).slice(0, Math.max(0, BROWSE - 1)).map(x => x.k));
  if (keys.includes('feature')) open.add('feature');
  return keys.filter(k => open.has(k));
}
function browseView(run) {
  const keys = browseKeys(run);
  if (keys.length >= Object.keys(run.shop.bins).length) return run;
  const bins = {}; for (const k of keys) bins[k] = run.shop.bins[k];
  return Object.assign({}, run, { shop: Object.assign({}, run.shop, { bins }) });
}
// 一檔貨表（smart 流程）：這一位架上的統計。T＝剋下一位主屬性那軸（＝shopPolicy 的算法：換牌、加星後的牌單＋他帶的王牌、deckMain）
const SHELF_RAR = ['common', 'rare', 'uncommon', 'epic', 'legendary'];
function shelfAxis(run) {
  const id = run.order[run.idx], E = C.enemies[id]; if (!E) return null;
  const g = EN.guestDef(run, C, id, run.pos);
  const deck = g.deck.slice(); if (g.ace) deck.push(g.ace);
  return EN.COUNTER_OF[EN.deckMain(deck, E.taste)];
}
// 想要清單：這一檔這張想要的卡合不合規（在這一檔的來源、稀有度對、不是特價、不在包包、不是王牌）＝engine drawLot 擲得到的
const SRC_SET = new WeakMap();
const srcSet = arr => { let s = SRC_SET.get(arr); if (!s) { s = new Set(arr); SRC_SET.set(arr, s); } return s; };
const BARGAIN_ALL = new Set([].concat((C.bargain || {}).pool || [], (C.bargain || {}).retired || []));
function wantEligible(run, lot, id) {
  const c = C.cards[id]; if (!c || !c.bin || c.tier) return false;
  const b = C.bins[c.bin]; if (!b || b.display) return false;
  const arr = lot.src === 'cur' || (lot.fb || []).includes(c.bin) ? (b.pool || []) : (b.all || []);
  if (!srcSet(arr).has(id)) return false;
  if (!(c.bin === 'feature' ? EN.FEATURE_RARITY : EN.SHELF_RARITY).includes(EN.rarity(c))) return false;
  if (BARGAIN_ALL.has(id) || run.bag.includes(id) || id === (C.aces || {})[run.ace] || id === run.aceId) return false;
  return true;
}

// ---------------- one whole run through the real run API ----------------
//   A＝這一格的每一位累計（到過、死、場次、勝、首戰、手數、打到第 6 手、比聲望條、KO）
//   X（選用）＝{ o: 蓋進 newRun 參數的欄位, keep: true＝回傳的紀錄多帶 run }（--returning prev 用）
function runOnce(pol, flow, i, A, X) {
  const seedKey = 'sim5-' + i;
  const o0 = Object.assign({ seedKey, runNo: 1, ace: ACE_T || TIERS[i % 3], prologue: flow !== 'bare', tier: TIER }, APEX_ACE ? { ace: C.cards[APEX_ACE].tier, aceId: APEX_ACE } : {});
  if (UNLOCK) Object.assign(o0, { unlocked: [], start: o0.ace }, APEX ? { apexOwned: APEX_ACE ? [APEX_ACE] : [] } : {});   // --unlock：新玩家（只解鎖這一派）
  if (WANT_N) o0.want = wantFor(i);
  if (SEEDS) { o0.prologue = false; o0.seeds = seedsFor(i); }           // 種子只在不打序章的那一趟有效
  if (TALENT) o0.talent = Object.assign({}, TALENT);                   // 第 D 波：樂歷主幹固定檔位
  if (LADDER) Object.assign(o0, LADDER);                                //          階梯（seedMax／relicPick／goldAdd）
  if (SAFETY) o0.safety = true;                                         // 第 C 波：新手保底（只印對照）
  if (FAC) o0.fac = true;                                               // 第 D 波棒二：三流派（?fac=1）
  if (LUX && SAFETY) o0.firstRun = true;                                // 第 I 波 I-2：新帳號第一趟（--safety）上場制第 11 位起
  if (LU_FROM != null) o0.lineupFrom = LU_FROM;
  if (WEAR_FROM != null) o0.wearFrom = WEAR_FROM;
  if (ACE_LV > 1) o0.aceLvs = Object.fromEntries(EN.apexCards(C).map(id => [id, ACE_LV]));   // v6 第 3 段王牌養成：每張王牌都當作 Lv k（content.assist 開著才有效）
  if (BENCH != null) o0.lineupBonus = BENCH;
  if (FACTAL_FOR) o0.facTal = FACTAL_FOR(o0.ace);                       // 第 D 波棒三：派樹
  if (FROM) { o0.from = FROM; o0.prologue = false; o0.relics = FROM_RELICS.slice(); }   // 中繼點開局（快速選秀）
  if (RET_RELICS) { o0.prologue = false; o0.relics = RET_RELICS.slice(); }   // 老玩家：不打序章、帶 3 件配件
  if (GIVE_RELICS.length) o0.relics = (o0.relics || []).concat(GIVE_RELICS);   // v6 第 4 段 --give
  if (X && X.o) Object.assign(o0, X.o);                                 // --returning prev：第二趟（runNo 2、不打序章、帶上一趟的配件）
  if (V7_WANT !== undefined) o0.v7 = V7_WANT;                           // v7（--v7；沒給＝不加這欄＝照 content C.v7）
  if (V7_EFF) o0.v7Prologue = true;                                     //   sim 每一趟都先打序章那一場：量 v7 時這一趟照樣快照（那一場本身照舊規則）
  if (V8_WANT !== undefined) o0.v8 = V8_WANT;                           // v8（--v8；沒給＝不加這欄＝照 content C.v8）
  if (V9_WANT !== undefined) o0.v9 = V9_WANT;                           // v9（--v9；沒給＝不加這欄＝照 content C.v9）
  if (V9_DEMO) o0.v9demo = true;                                        // v9 對決線 --v9demo（engine：demo 那一條沒生效＝不寫）
  if (BOARD) o0.board = Object.assign({}, BOARD);                       // v9 天賦（--board；沒給＝不加這欄＝板子是空的）
  { const T = TREE_FOR(o0.ace); if (T) o0.tree = T; }                  // 天賦樹：--tree
  if (COND_OFF) o0.cond = false;                                        // 片況：--cond off
  if (V15_OFF) o0.v15 = false;                                          // v15：--v15 off
  if (V16_ARG != null) o0.v16 = V16_ARG === 'off' ? false : V16_ARG;    // v16：--v16
  if (arg('v18', null) != null) o0.v18 = arg('v18', null) !== 'off';   // v18：--v18 off
  if (V17_ARG != null) o0.v17 = V17_ARG === 'off' ? false : V17_ARG;    // v17：--v17
  if (CAT17) o0.cat = CAT17;
  const run = EN.newRun(C, o0);
  if (WANT15 === 'off' && run.v15) { run.v15.off = 1; delete run.want15; }   // v15 --want off：其他照 v15（片況的數字、剛洗好的加成），只有打贏那兩樣不出（對照）
  const WX = run.v15 && WANT15 !== 'off' ? { L: {}, R: {}, P: {}, G: {}, got: {}, miss: {}, rep: 0, cash: 0, rd: {}, all: [], hold: 0 } : null, W1 = { last: null, at: 0, m0: 0, tk: 0 };   // v15：這一趟出過哪幾樣（L、R）、挑了什麼（P）、到手幾次（G）、每輪（rd：右邊出什麼、挑什麼、走到時 m0 與挑的時候 m1 身上多少錢）、全部洗好每一次洗幾張（all）（--kx、最後那張表）
  const washUp = (o, at) => {                                           // 找老闆洗（引擎的模擬玩家）；講好「全部洗好」到手的那一次另外記：到手到用掉隔幾位 d、洗幾張 n、其中幾張本來洗不動 s
    const L = WX && run.cond.tk === 2 ? EN.condWashList(run, C).map(x => EN.condOf(run, x.id).spent) : null; EN.condPolicy(run, C, o);
    if (L && run.cond.tk !== 2) WX.all.push({ p: run.pos, at, d: run.pos - (W1.tk || run.pos), n: L.length, s: L.filter(Boolean).length });
  };
  const CDX = EN.condOn && EN.condOn(run) ? { broke: [], wash: [], low: [], down: 0, plays: 0, pen: 0, lowBag: [run.bag.length], mint: [], fx: 0, fxKey: 0, dirty: [], dirtyS: [], washS: 0, duel0: 0, thin: 0, thinN: 0, lossBroke: 0, last: 0 } : null;   // 片況：這一趟的壞掉、洗片…（--kx）；v15：duel0 壞在場上的張數、thin 台上變少過的場數（thinN 少了幾格）、lossBroke 輸的那場壞的、last 出過快壞的手
  const X16 = { up: 0, on: 0, won: 0, live: null, k: {}, ap: 0 };                // v16：挑戰出過、開了、贏了
  const TX = BOARD ? { at: {}, favBuy: 0, favTake: 0, blindFav: 0, shop2: 0, shopFav: 0 } : null;   // v9 天賦量尺（每趟；--board 才記）
  const favN = ids => ids.filter(id => EN.favHit(run, C, id)).length, bagPowerOf = id => EN.power(C.cards[id] || {});
  const RM = [], CW = A.cw || null; let rmSeen = 0;                       // 第 C 波：每輪開頭（攤位之前）的錢；踢館帖那輪首戰
  const LS = A.lt || null, WS = A.wt || null, wantSet = WS ? new Set(run.want) : null;
  let lotRef = null, lotRec = null, shelfPos = 0;
  const closeLot = () => { if (LS && lotRec) { LS.rounds.push({ no: lotRec.no, seen: lotRec.seen.size, seenF: lotRec.seenF.size, guests: lotRec.guests }); } lotRec = null; };
  const R = EN.makeRng(EN.fnv1a32(seedKey + '|' + pol + '|' + flow)), mem = {};
  let manTries = 0, lostMan = false, cens = false, lastReached = 0, retryAt = 0, firstLoss = null, fatal = null, bag0 = null, maxHands = 0, bagMaxN = 0;
  const RADIO = { spins: 0, bought: 0, spent: 0 };
  const SPX = A.sp ? { R: EN.makeRng(EN.fnv1a32(seedKey + '|' + pol + '|' + flow + '|spar')), mem: {}, owned: new Set(), took: [], byRound: {} } : null;   // 切磋：另一條策略亂數（不吃主線的 R）、這一趟收進唱片櫃的
  if (SPX) SPX.ownedFn = id => SPX.owned.has(id);
  const TR = TRACE_OUT ? (TRACE_OUT[flow + '|' + pol + '|' + i] = []) : null;   // --trace（LS0(c)）
  const EP = A.ep;                                                      // 客人出牌三色、提示三色、出主屬性那色的手、放水、交還老闆（第 A 波）
  const LU = A.lu ? { snap: null, add: false, newOn: false, b30: false, prev: null } : null;   // 第 I 波 I-2：W1（第 16 位時的包包、之後到第 30 位收了沒）、上一輪的上場
  const NSX = NS_ON ? { s30: null, df: { coffee: 0, sorghum: 0 }, pen: 0 } : null;
  const V7H = A.v7h ? { H: A.v7h, d: 0, mem: {}, fw: false } : null;    // v7 手型統計（對照策略各自的 mem 跟著這一趟）
  if (V7H) A.v7h.wear.runs++;
  const V8X = A.v8x ? { X: A.v8x, d: 0 } : null;                         // v8 量尺統計（W1–W6）
  const V9S = A.v9d ? { D: A.v9d, d: 0, G: A.v9g || null, par: i % 2 } : null;   // v9 對決線的三個數（--v9gates：G＝量尺、par＝趟號單雙）
  // T12（E3）：每張牌的來源（V7_SRC）。srcTag(k)＝包包裡還沒記過的牌記成 k、離開包包的忘掉；回這次新記了幾張。只記不改狀態、不取亂數
  const SRC = V7H ? new Map() : null;
  const srcTag = k => { if (!SRC) return 0; const bag = new Set(run.bag); let n = 0; for (const id of [...SRC.keys()]) if (!bag.has(id)) SRC.delete(id); for (const id of run.bag) if (!SRC.has(id)) { SRC.set(id, k); n++; } return n; };
  const srcBuy = () => { const b = V7H ? v7Band(run.pos) : -1; return b >= 0 ? V7H.H.b[b].buy : null; };
  if (V7H) { V7H.src = SRC; srcTag('start'); }
  const HX = A.hx || null; let hxFirstWorn = null;                     // v6 第 2 段 --hpx   // 第 I 波 I-3b：第 30 位上場五張的主打軸星（M2）、喝著飲料打的場、高粱多扣幾次
  for (let guard = 0; ; guard++) {
    if (guard > 40 * CAP + 400) throw new Error('runaway run ' + seedKey + ' ' + pol + ' ' + flow);
    if (run.over) break;
    if (CW && run.pos > 1 && (run.pos - 1) % 5 === 0 && rmSeen < run.pos && !run.duel) { rmSeen = run.pos; RM.push({ pos: run.pos, m: run.money }); }   // 每輪開頭（攤位之前）的錢
    if (!run.pending && !run.duel && run.pos > CAP) { cens = true; break; }
    if (LU) luTrack(run, A.lu, LU);
    if (EN.canBargainPick(run) && !run.pending) {
      const ch = EN.bargainPolicy(run, C); ok(EN.choose(run, C, ch), 'bargainPick', ch);
      if (flow === 'bare') { const drop = C.enemies[MAN].drop; if (drop && !run.bag.includes(drop)) run.bag.push(drop); }   // bare：包包＝禮物 4＋特價 3＋男子那張
      srcTag('start');
      continue;
    }
    const step = EN.nextStep(run);
    if (step === 'stall' || step === 'draft') {                         // 第 C 波：今天的攤位、中繼點開局選秀（bare 不逛攤位）
      const ch = step === 'stall' && flow === 'bare' && run.pending.pick == null ? { type: 'stallLeave' } : EN.cPolicy(run, C, COPT);   // bare 先不逛（剩下錄音室照帶過）
      if (ch && ch.type === 'stallAct' && ch.act === 'apprPick' && ch.k) X16.ap++;
      const hx0 = HX && ch && ch.type === 'stallAct' && ch.act === 'drink' ? { hp: run.hp, mx: run.maxHp, w: run.wear ? JSON.stringify(run.wear) : '' } : null;
      ok(EN.choose(run, C, ch), 'cPolicy ' + step, ch);
      if (hx0) { const k = ch.kind || 'tea', D = HX.dr[k] || (HX.dr[k] = { n: 0, hp: 0, zero: 0, full: 0, wear: 0 }); D.n++; D.hp += run.hp - hx0.hp; if (run.hp === hx0.hp) D.zero++; if (hx0.hp >= hx0.mx) D.full++; if ((run.wear ? JSON.stringify(run.wear) : '') !== hx0.w) D.wear++; }
      { const B = srcBuy(), n = srcTag('other'); if (B) B.other += n; }
      continue;
    }
    if (step === 'reward') {
      if (CDX && flow === 'smart' && run.v15 && EN.condCanWash(run)) {   // v15：打贏那一頁（小結算）先洗再走；老闆欠的那張免費的也在這裡用掉
        CDX.dirtyS.push([run.pos, EN.condWashList(run, C).length, run.bag.length]);
        if (WASH !== 'off' && WASH !== 'shop') { const w0 = run.cond.n.wash; washUp({ buy: false }, 'settle'); if (run.cond.n.wash > w0) { CDX.wash.push([run.pos, run.cond.n.wash - w0]); CDX.washS += run.cond.n.wash - w0; } }
      }
      let ch = flow === 'bare' ? { type: 'skip' } : (flow === 'smart' || flow === 'none') ? EN.cPolicy(run, C, COPT) : EN.runPolicy(run, C);
      const p = run.pending;
      if (flow === 'cards' && ch.type === 'relic') ch = !p.cardDone && p.cards.length ? EN.runPolicy(run, C, { preferRelic: false }) : { type: 'skip' };
      if (flow === 'cards' && ch.type === 'relic') ch = { type: 'skip' };
      if (flow === 'relics' && ch.type === 'take') ch = p.need === 'cardOrRelic' && !p.relicDone ? (EN.runPolicy(run, C, { preferRelic: true })) : { type: 'skip' };
      if (flow === 'relics' && ch.type === 'take') ch = { type: 'skip' };
      if (FAVBOT && flow === 'smart' && p.type === 'reward' && !p.cardDone && Array.isArray(p.cards) && favN(run.bag) < FAV_GOAL && !(ch.type === 'take' && EN.favHit(run, C, ch.cardId)) && ch.type !== 'relic') {
        const fv = p.cards.filter(id => EN.favHit(run, C, id) && !run.bag.includes(id)).sort((x, y) => bagPowerOf(y) - bagPowerOf(x) || (x < y ? -1 : 1))[0];   // 會湊：這一列有本命唱片就拿總星最高的那一張
        if (fv) { const t = { type: 'take', cardId: fv }, w = JSON.parse(JSON.stringify(run)); if (EN.choose(w, C, t).ok) { ch = t; TX.favTake++; } }
      }
      ok(EN.choose(run, C, ch), 'runPolicy', ch);
      { const B = srcBuy(), n = srcTag(lastReached < 1 ? 'start' : 'loot'); if (B && lastReached >= 1) B.loot += n; }   // 第 1 位開打前拿到的（序章男子那張）算開局牌
      continue;
    }
    if (step === 'level' || step === 'retry') {
      if (step === 'retry' && run.pending.free && manTries >= 30) { lostMan = true; break; }
      const ch = EN.runPolicy(run, C); ok(EN.choose(run, C, ch), 'runPolicy', ch); continue;
    }
    if (step !== 'fight' && step !== 'prologue') throw new Error('unexpected step ' + step);
    if ((LS || WS) && step === 'fight' && run.shop && run.shop.lot) {     // 一檔貨表／想要清單表（smart、lot 開）：每一位第一次走到時記架子（說情重打不重記）
      const lot = run.shop.lot;
      if (lot !== lotRef) {                                             // 新的一檔（newRun、每輪開頭 restock）
        closeLot(); lotRef = lot;
        lotRec = { no: lot.no, seen: new Set(), seenF: new Set(), guests: 0 };
        if (WS) {
          const first = lot.no === 1, k = first ? 'l1' : 'l2', got = new Set(lot.want || []);
          WS[k].lots++; WS[k].in += got.size;
          for (const id of run.want) { if (wantEligible(run, lot, id)) { WS[k].elig++; if (got.has(id)) WS[k].inElig++; } }
        }
      }
      if (shelfPos !== run.pos) {
        shelfPos = run.pos; lotRec.guests++;
        const bins = run.shop.bins, T = LS ? shelfAxis(run) : null, open = LS && BROWSE < 16 ? new Set(browseKeys(run)) : null;
        let n = 0, good = 0, goodOpen = 0, wn = 0;
        for (const key of Object.keys(bins)) for (const id of bins[key]) {
          n++; lotRec.seen.add(id); if (key === 'feature') lotRec.seenF.add(id);
          if (wantSet && wantSet.has(id)) wn++;
          if (!LS) continue;
          const c = C.cards[id], r = EN.rarity(c);
          if (r in LS.rar) LS.rar[r]++;
          if (T && EN.star(c, T) >= 4) { good++; if (open && open.has(key)) goodOpen++; }
        }
        if (LS) { LS.shelf.push(n); LS.good.push(good); if (lot.no === 1) LS.good1.push(good); if (open) LS.goodOpen.push(goodOpen);
          if (run.pos === 10 || run.pos === 20) LS['bag' + run.pos].push(EN.bagScore(C, run.bag)); }   // 包包強度（bagScore；走到第 10／20 位、買之前）
        if (WS) WS.onShelf += wn;
      }
    }
    if (CDX && step === 'fight' && flow === 'smart' && EN.canShop(run)) CDX.dirty.push([run.pos, EN.condWashList(run, C).length, run.bag.length]);   // 來客之前（洗之前）背包有幾張有雜音
    if (CDX && step === 'fight' && flow === 'smart' && EN.canShop(run)) { const w0 = run.cond.n.wash; if (W1.at !== run.pos) { W1.at = run.pos; W1.m0 = run.money; } washUp(WASH === 'off' || (WASH === 'settle' && run.v15) ? { wash: false } : undefined, 'shop'); if (run.cond.n.wash > w0) CDX.wash.push([run.pos, run.cond.n.wash - w0]); }   // 片況：先找老闆洗片、把找回來那張買回來，再逛
    if (LU && step === 'fight') luPrep(run, A.lu, LU);                  // 第 I 波 I-2：lineupDue（沒攤位、中繼點）先挑上場（切磋也用這一輪上場那幾張）
    if (SPX && step === 'fight' && flow !== 'bare') sparStep(run, pol, A.sp, SPX);   // 切磋（--enc on）：主線客人推門之前；bare＝V3 對照不打
    if (SRC) { const B = srcBuy(), n = srcTag(lastReached < 1 ? 'start' : 'other'); if (B && lastReached >= 1) B.other += n; }
    if (flow === 'smart' && EN.canShop(run)) for (const ch of EN.shopPolicy(BROWSE < 16 ? browseView(run) : run, C, 'smart', shop16(pol))) {
      const m0 = run.money, r = EN.choose(run, C, ch); ok(r, 'shopPolicy', ch);
      if (SRC) { const B = srcBuy(), n = srcTag('shop'); if (B) { if (ch.type === 'buy') { B.shop += n; B.shopSpent += m0 - run.money; } else if (ch.type === 'sell') B.sold++; } }
      for (const e of r.effects) if (e.reclaim) EP.reclaim[e.reclaim]++;
      if (ch.type === 'buy') { if (LS) { LS.buy++; if (ch.key === 'feature') LS.buyF++; } if (WS && wantSet.has(ch.cardId)) WS.bought++; if (TX && EN.favHit(run, C, ch.cardId)) TX.shopFav++; }
    }
    if (arg('x21', null) === 'on' && flow === 'smart' && EN.canShop(run) && EN.v21On(run, C)) {   // v21：買一張單曲
      const S = EN.singlesOf(run, C), O = ['theme', 'intro', 'warm', 'slow', 'hit'], e = S && S.on == null ? S.L.map((x, i) => ({ x, i })).filter(q => !q.x.st && run.money >= q.x.price + 1000).sort((a, b) => O.indexOf(a.x.k) - O.indexOf(b.x.k))[0] : null;
      if (e) ok(EN.choose(run, C, { type: 'x21', w: 'single', i: e.i }), 'x21', e);
    }
    if (BOARD_SWAP && flow === 'smart' && EN.canShop(run) && EN.swapInfo(run, C).ok) {   // v9 天賦「換一批」：買完還能換就換、再買一次（等於每輪多看一排配件）
      ok(EN.choose(run, C, { type: 'relicSwap' }), 'relicSwap', {});
      for (const ch of EN.shopPolicy(BROWSE < 16 ? browseView(run) : run, C, 'smart', shop16(pol))) { ok(EN.choose(run, C, ch), 'shopPolicy（換一批之後）', ch); TX.shop2++; if (ch.type === 'buy' && EN.favHit(run, C, ch.cardId)) TX.shopFav++; if (SRC) { const B = srcBuy(), n = srcTag('shop'); if (B && ch.type === 'buy') B.shop += n; } }
    }
    if (FAVBOT && flow === 'smart' && EN.canShop(run) && favN(run.bag) < FAV_GOAL) {     // v9 會湊的機器人：盲選紙上寫著本命箱的那一包、櫃檯上的本命唱片（每位各最多一張；買不起就算了）
      const BV = EN.blindView(run, C), bi = BV && BV.can ? BV.packs.findIndex(P => P.bin === BOARD.fav) : -1;
      if (bi >= 0 && EN.choose(run, C, { type: 'blindBuy', which: bi }).ok) { TX.blindFav++; if (SRC) srcTag('shop'); }
      if (favN(run.bag) < FAV_GOAL) {
        const cs = []; for (const key of Object.keys(run.shop.bins)) for (const id of run.shop.bins[key]) if (EN.favHit(run, C, id) && !run.bag.includes(id)) cs.push({ key, id });
        cs.sort((x, y) => bagPowerOf(y.id) - bagPowerOf(x.id) || (x.id < y.id ? -1 : 1));
        for (const x of cs) if (EN.choose(run, C, { type: 'buy', key: x.key, cardId: x.id }).ok) { TX.favBuy++; if (SRC) srcTag('shop'); break; }
      }
    }
    { const rb0 = RADIO.bought, rs0 = RADIO.spent;
      if (flow === 'smart' && EN.canShop(run)) radioSmart(run, RADIO);
      if (SRC) { const B = srcBuy(); srcTag('radio'); if (B && RADIO.bought > rb0) { B.radio += RADIO.bought - rb0; B.radioSpent += RADIO.spent - rs0; } } }
    if (LU && step === 'fight') luPrep(run, A.lu, LU);                  // 第 I 波 I-2：新拿到的換上場、替補照這一位主屬性換
    if (NSX && step === 'fight' && run.pos === 30 && !NSX.s30) {        // 第 I 波 I-3b M2：第 30 位開打前，上場那幾張的主打軸星數（原卡／重壓後／再算聽膩）
      const L = EN.lineupOf(run, C), top = c => c ? EN.star(c, EN.topAttr(c)) : 0, av = f => L.length ? L.reduce((t, id) => t + f(id), 0) / L.length : 0;
      NSX.s30 = { n: L.length, base: av(id => top(C.cards[id])), plus: av(id => top(EN.pressCopy(C.cards[id], EN.plusOf(run, id), 5))), eff: av(id => top(EN.effCard(C, run, id))), pressed: L.filter(id => EN.plusOf(run, id)).length };
    }
    if (run.money < 0) throw new Error('money < 0');
    const prologue = step === 'prologue', d = run.pos, att = retryAt === d ? 1 : 0;
    if (WX && !prologue) { const w = EN.wantOf(run, C); if (w && !w.kept && (w.l || w.r)) {   // v15：會挑的玩家（l 挑左、r 挑右、mix 照雜湊一半一半；只有一樣＝那一樣）
      const add = (o, k) => { o[k] = (o[k] || 0) + 1; }, rd = WX.rd[run.round] || (WX.rd[run.round] = { n: 0, R: {}, P: {}, m0: [], m1: [] });
      if (w.l) add(WX.L, w.l.k); if (w.r) { const k = wantKey(w.r), b = w.r.k + (w.r.c || ''); add(WX.R, k); add(rd.R, k); if (b === W1.last) WX.rep++; W1.last = b; }
      const side = WANT15 === 'l' ? 0 : WANT15 === 'r' ? 1 : EN.hash01(seedKey + '#pick15#' + d) < 0.5 ? 0 : 1, i15 = side === 0 ? (w.l ? 0 : 1) : (w.r ? 1 : 0); ok(EN.choose(run, C, { type: 'want', i: i15 }), 'want', w);
      { const k = wantKey(i15 ? w.r : w.l); add(WX.P, k); add(rd.P, k); rd.n++; rd.m0.push(W1.at === d ? W1.m0 : run.money); rd.m1.push(run.money); } } }
    if (!prologue && EN.upOf && run.v16) {                              // v16 挑戰：開打前畫面那一顆（smart＝聲望夠厚才開；傳說藏家更厚）
      const up = EN.upOf(run, C), q = run.hp / Math.max(1, run.maxHp);
      if (up) { const go16 = UP16 === 'always' || (UP16 === 'smart' && q >= (up.boss ? 0.9 : 0.75)); X16.up++; if (go16) X16.on++; if (go16 !== up.on) ok(EN.choose(run, C, { type: 'up', on: go16 ? 1 : 0 }), 'up', up); X16.live = go16 ? up.k : null; } else X16.live = null;
    }
    if (!prologue && bag0 == null) bag0 = bagPower(run);
    if (run.bag.length > bagMaxN) bagMaxN = run.bag.length;
    if (!prologue && lastReached < d) { A.reached[d]++; lastReached = d; }
    if (LU && !prologue) luHit(run, A.lu, d);
    const wear0 = LU && run.stats.wear ? Object.assign({}, run.stats.wear) : null;
    const hb = HX && !prologue ? hxBand(d) : -1, hp0 = run.hp, mx0 = run.maxHp, hw0 = HX && run.stats.wear ? Object.assign({}, run.stats.wear) : null;
    if (hb >= 0 && att === 0) { const B = HX.b[hb]; B.f++; if (run.hp >= run.maxHp) B.full++; B.r += run.hp / Math.max(1, run.maxHp); B.miss += run.maxHp - run.hp; B.mx += run.maxHp; }
    if (V8X && !prologue && att === 0 && V8X.X.money[d]) { V8X.X.money[d].n++; V8X.X.money[d].sum += run.money; }   // v8 W6：第 10／15 位首戰開打前的錢
    if (TX && !prologue && att === 0 && (d === 6 || d === 11) && !TX.at[d]) TX.at[d] = { bag: favN(run.bag), lu: favN(EN.lineupOf(run, C)), n: run.bag.length };   // v9 N1：第 6／11 位首戰開打前包包與上場的本命張數
    const f = V9COND && !prologue ? v9cStart(run, d, A, () => EN.startFight(run, C, APEX ? { apex: true } : APEX0 ? { apex: false } : {})) : V9DCY && !prologue ? v9dStart(run, d, () => EN.startFight(run, C, APEX ? { apex: true } : APEX0 ? { apex: false } : {})) : EN.startFight(run, C, APEX ? { apex: true } : APEX0 ? { apex: false } : {});   // --v9cond：第 1 手照聲望調照實率
    if (TR && f) TR.push(['f', d, f.duel.e.hkey >>> 0]);
    if (V8X && f && !prologue && att === 0 && V8X.X.tagLu[d]) {        // v8 W4：第 11／16 位首戰那一場牌堆裡帶籤幾張
      const L = V8X.X.tagLu[d]; L.n++; L.sum += f.duel.pTag ? Object.keys(f.duel.pTag).length : 0; L.cards += ['draw', 'hand', 'disc'].reduce((t, k) => t + (f.duel.p[k] || []).filter(Boolean).length, 0);
      if (EN.lineupOn(run) && EN.luRound(run)) L.lu++;
    }
    if (V8X) V8X.d = d;
    if (!f) throw new Error('startFight null at ' + d);
    if (V7H && !prologue) { V7H.d = d; if (att === 0) { srcTag(lastReached <= 1 && d === 1 ? 'start' : 'other'); const b7 = v7Band(d); if (b7 >= 0) V7H.H.b[b7].posN++; v7LuRec(V7H.H, d, run, SRC); v7WearRec(V7H, d, run); } v7SameRec(V7H, f.duel, C); }
    if (V9S) V9S.d = d;
    if (A.v9g && V9D_ON && !prologue) v9SameRec(A.v9g, d, f.duel);    // v9 量尺：同場對照（第 1–15 位；拷貝上打）
    const G9 = A.v9g && !prologue ? { saw: 0, G: A.v9g } : null;
    const duel = play(f.duel, pol, R, mem, undefined, V7H && !prologue ? V7H : undefined, V8X && !prologue ? V8X : undefined, V9S && !prologue ? V9S : undefined, G9 || undefined), hands = duel.stats.hands, by = duel.over.by;
    if (V7H && !prologue) v7FightRec(V7H.H, d, duel);
    if (V8X && !prologue) v8FightRec(V8X.X, d, duel);
    if (NSX && duel.p.drink && NSX.df[duel.p.drink] != null) { NSX.df[duel.p.drink]++; NSX.pen += duel.stats.drinkPen | 0; }   // 第 I 波 I-3b
    if (!prologue) {
      const mn = duel.e.main;
      for (const l of duel.log) { EP.play[l.eAttr]++; EP.hint[l.hint]++; EP.hands++; if (mn) { EP.mHands++; if (l.eAttr === mn) EP.mPlay++; if (l.hint === mn) EP.mHint++; } }
      // 每手拆解（11-17；DESIGN §1.1 那張表，算法照 proto/perhand.mjs）：第 1–2／3–4／5／6–9／10 位
      const PH = A.ph[phSeg(d)];
      if (PH) for (const l of duel.log) {
        PH.n++; PH.net += l.toE - l.toP;
        if (l.kind === 'counter') PH.counter++; else if (l.kind === 'countered') PH.countered++;
        if (l.blocked) PH.blocked++;
        if (l.why === 'read' || l.why === 'readHonest') PH.read++;
        if (l.hk === 'half') PH.half++; else if (l.hk === 'none') PH.none++;
      }
      EP.mercyN += duel._mN | 0; EP.mercyOn += duel._mOn | 0;
      if (A.sp) for (const l of duel.log) if (l.why === 'read' || l.why === 'readHonest') A.sp.mr[d]++;   // 切磋 LS5：主線同位數被讀次數
      if (A.en && duel.p.enc) encRec(A.en, duel, run);                  // 第 I 波翻面（客人場；說情重打也算一場）
    }
    const dareNow = !prologue && !!(run.dare && run.dare.round === run.round);
    const hpEnd = HX ? duel.p.hp : 0;
    const G15 = CDX && !prologue && duel.p.cond ? Object.fromEntries(duel.p.cond.g.map((g, i, a) => [g.k, i === a.length - 1 ? 2 : g.star ? 1 : 0])) : null;   // v15 每出一次降一級：每一手出的那張當時是哪一級（log 的 wear.from；台上只剩一張那種沒有＝快壞的）
    if (G15) { for (const l of duel.log || []) if (!l.ace) { const k = l.wear ? G15[l.wear.from] : 2; CDX.plays++; if (k) CDX.pen++; if (k === 2) CDX.last++; if (l.wear && l.wear.broke) { CDX.duel0++; if (!duel.over.win) CDX.lossBroke++; } } const z = duel.p.hand.filter(c => !c).length; if (z) { CDX.thin++; CDX.thinN += z; } }
    else if (CDX && !prologue && duel.p.plays) for (const id of Object.keys(duel.p.plays)) { CDX.plays += duel.p.plays[id]; const q = run.bag.includes(id) ? EN.condOf(run, id) : null; if (q && q.star) CDX.pen += duel.p.plays[id]; }
    if (CDX && !prologue) for (const l of duel.log || []) { if (l.fx) CDX.fx++; if (l.fxKey) CDX.fxKey++; }   // v15 剛洗好：多 1 星的手數、其中剛好靠那 1 星的
    const res = EN.finishFight(run, C);
    if (GIVE_SWAP && res.aceGive) EN.takeGive(run, C, true);             // --give swap：他送的那張名盤當場換上
    if (X16.live && !prologue) { const o = X16.k[X16.live] || (X16.k[X16.live] = [0, 0]); o[0]++; if (res.win) { o[1]++; X16.won++; } }
    if (WX && res.want) { const k = res.want.ok ? wantKey(res.want) : 'miss'; WX.G[k] = (WX.G[k] || 0) + 1; if (res.wantCash > 0) WX.cash += res.wantCash; if (k === 'washAll') W1.tk = res.pos; }   // v15：講好的那一樣到手了沒
    if (hb >= 0) { const B = HX.b[hb];
      if (res.win) { B.w++; B.heal += res.heal | 0; B.lost += hp0 - Math.max(1, hpEnd); B.nom += EN.trialCfg(C, run.tier).heal | 0; if (run.hp >= run.maxHp) B.fullAfter++; B.lvHp += (run.maxHp - mx0); }
      if (run.stats.wear) { const w1 = run.stats.wear; B.plays += (w1.plays | 0) - ((hw0 && hw0.plays) | 0); B.worn += (w1.wornPlays | 0) - ((hw0 && hw0.wornPlays) | 0); }
      if (hxFirstWorn == null && (res.effects || []).some(e => e && e.t === 'worn')) hxFirstWorn = d; }
    if (LU && !prologue && d >= 16 && d <= 30 && run.stats.wear) { const w1 = run.stats.wear; A.lu.p1630 += (w1.plays | 0) - ((wear0 && wear0.plays) | 0); A.lu.w1630 += (w1.wornPlays | 0) - ((wear0 && wear0.wornPlays) | 0);
      if (MK_ON && !EN.benchN(run, C)) { A.lu.p1630n = (A.lu.p1630n | 0) + (w1.plays | 0) - ((wear0 && wear0.plays) | 0); A.lu.w1630n = (A.lu.w1630n | 0) + (w1.wornPlays | 0) - ((wear0 && wear0.wornPlays) | 0); } }   // I-3a sim 棒：市集開著另記沒替補的場（W3 照 I-2 裁定在沒替補時判）
    if (TR && res.offer && Array.isArray(res.offer.relics) && res.offer.relics.length) TR.push(['r', d, res.offer.relics.join(',')]);
    if (CDX && res.cond) { CDX.down += res.cond.down.length; for (const id of res.cond.broke) { const L = run.cond.lost.find(x => x.id === id); CDX.broke.push([d, id, L ? L.pk : 0]); } }
    if (CDX) CDX.lowBag.push(run.bag.length);
    if (prologue) { manTries++; continue; }
    if (CW && att === 0 && d >= 31) { const k = dareNow ? 'dare' : 'plain'; CW[k].f++; if (res.win) CW[k].w++; }   // K2：接帖那輪首戰 vs 平常（踢館帖第 30 位後才出）
    maxHands = Math.max(maxHands, hands);
    A.att[d]++; A.hands[d] += hands; if (hands >= CFG.maxRounds) A.r6[d]++;
    if (G9 && V9D_ON) v9rFight(A.v9g, d, duel.log);                     // 換花樣：這一場最長連出同一色幾手
    if (G9) v9gFight(A.v9g, d, hands, by, res.win, G9.saw);             // v9 量尺：主線客人場
    if (by === 'rounds') A.bar[d]++; else if (by === 'hp') A.ko[d]++;
    if (res.win) A.win[d]++;
    if (att === 0) { A.att1[d]++; if (res.win) A.win1[d]++; }
    if (A.fx) { A.fx.fights++; A.fx.hands += hands; const SF = duel.stats.fac || {}; for (const k of Object.keys(SF)) A.fx.k[k] = (A.fx.k[k] || 0) + SF[k]; if (res.deep) A.fx.k.deep = (A.fx.k.deep || 0) + res.deep; }   // 第 D 波棒二：每場派別觸發（客人場，說情重打也算）；棒三：深耕多回的聲望
    if (A.ax) {                                                         // 頂點卡發動統計（--apex）
      const X = A.ax, h = duel._apexHand, hits = duel.stats.apexHits | 0;
      X.fights++; X.hits += hits; if ((duel._apexN | 0) >= 2) X.again++;   // 第 I 波：翻面再發動（同一場第二次）
      if (h) {
        X.used++; X.nSum += h.n; X.nHist[Math.min(6, h.n)]++; X.dSum += h.d; X.healSum += h.heal; if (h.hit) X.hitHand++;
        if (h.toE > h.toP) X.hw++; else if (h.toE < h.toP) X.hl++; else X.ht++;
        X.netSum += h.toE - h.toP; if (h.reveal) X.rev[h.reveal]++;
        X.fUsed++; if (res.win) X.wUsed++;
      } else { X.fUnused++; if (res.win) X.wUnused++; }
    }
    if (!res.win) {
      if (firstLoss == null) firstLoss = d;
      if (run.pending && run.pending.type === 'retry') retryAt = d;
      else { A.deaths[d]++; fatal = { by, cls: res.cls, hands }; }
    }
  }
  closeLot();
  if (V8X) { V8X.X.runs++; const S8 = run.stats && run.stats.v8; if (S8) for (const k of Object.keys(S8)) if (typeof S8[k] === 'number') V8X.X.run[k] = (V8X.X.run[k] || 0) + S8[k]; }   // v8：每趟的 run.stats.v8
  if (LU) luEnd(run, A.lu, LU);
  if (HX) { HX.runs++; if (hxFirstWorn != null) HX.fw.push(hxFirstWorn); else HX.fwNone.push(run.pos); }
  if (LS) LS.runs++;
  if (WS) WS.runs++;
  const end = lostMan ? 0 : cens ? CAP : run.pos;
  if (firstLoss == null) firstLoss = cens ? CAP + 1 : end;
  const S = run.stats, sum = EN.runSummary(run);
  if (run.v16) (W16T[pol] || (W16T[pol] = [])).push({ up: X16.up, on: X16.on, won: X16.won, k: X16.k, ev: run.stats.ev16 || { n: 0, win: 0, cash: 0, hp: 0 }, wall: run.wall16 ? run.wall16.n | 0 : 0, ap: X16.ap, pos: run.pos });
  if (run.v17) (W17T[pol] || (W17T[pol] = [])).push(Object.assign({ pos: run.pos, cat: run.cat17 ? run.cat17.n : 0 }, { x: run.stats.x17 || {} }));
  if (WX) { WX.hold = run.cond && run.cond.tk === 2 ? 1 : 0; (W15T[pol] || (W15T[pol] = [])).push(WX); }   // hold＝這一趟結束時還留著一次全部洗好沒用
  if (KX) KX.push({ pol, i, end, ...(WX ? { want: Object.assign({}, WX, { got: Object.assign({}, S.want) }) } : {}), bag: run.bag.length, money: run.money, spent: S.spent, earned: S.earned, rm: RM, kp: CDX ? { broke: CDX.broke, wash: [].concat(...CDX.wash.map(([p, n]) => Array.from({ length: n }, () => [p]))), plays: CDX.plays, pen: CDX.pen, fx: CDX.fx, fxKey: CDX.fxKey, dirty: CDX.dirty, dirtyS: CDX.dirtyS, washS: CDX.washS, lowBag: CDX.lowBag, mint: [], foundN: run.cond.got, bk: run.cond.n.back, fill: run.cond.n.fill, down: CDX.down, duel0: CDX.duel0, thin: CDX.thin, thinN: CDX.thinN, lossBroke: CDX.lossBroke, last: CDX.last, fights: run.stats.fights } : null });
  if (A.fx && run.fac) { A.fx.runs++; for (const id of Object.keys(run.fac.picks || {})) A.fx.picks[id] = (A.fx.picks[id] || 0) + 1; }   // 每趟拿到哪些本派選項
  const dx = D1EX ? (() => { const g = EN.careerGain(C, sum, {}), L = sum.lexp || {}; return { lxBase: g.base, lxRoute: g.route, lxRaw: g.route + g.cut, lxGig: L.gig | 0 }; })() : {};   // 第 D 波：這一趟樂歷（沒破紀錄、沒倍率）
  return { ...dx, end, cens, lostMan, firstLoss, fatal, maxHands, level: run.level, atk: run.atk, def: run.def, maxHp: run.maxHp, relics: run.relics.length,
    taken: sum.taken, rewardCards: S.taken.length, bought: S.bought.length, relicsBought: S.relicsBought.length, relicsGot: S.relicsGot.length,
    earned: S.earned, spent: S.spent, money: run.money, checkpoints: sum.checkpoints.length, bestStreak: sum.bestStreak,
    bag0: bag0 == null ? bagPower(run) : bag0, bag1: bagPower(run), radioSpins: RADIO.spins, radioBought: RADIO.bought, radioSpent: RADIO.spent,
    bagN: run.bag.length, bagMaxN: Math.max(bagMaxN, run.bag.length), sold: S.sold.length,
    ...(SPX ? { sparTook: SPX.took, sparCash: (S.spar && S.spar.cash) | 0 } : {}),
    ...(CW ? { wc: S.c || {}, lexp: sum.lexp || {}, rm: RM, road: (run.road || []).length, drops: (run.drops || []).length, from: sum.from || 1 } : {}),
    ...(NSX ? { nsx: Object.assign({}, NSX, { pressN: run.pressN | 0 }) } : {}),
    ...(UNLOCK ? { aces: (run.acesWon || []).length, unlocks: (run.acesWon || []).filter(id => !(run.unlock.tiers || []).includes(EN.tierOfApex(C, id))).length,
    trialAces: (run.acesWon || []).filter(id => !Object.values(C.aces).includes(id)).length } : {}),
    ...(G2_ON ? { g2: g2Of(run) } : {}),
    ...(TX ? { tal: Object.assign(TX, { st: Object.assign({ lootRows: 0, favLoot: 0, favLootTake: 0, swap: 0 }, (run.stats && run.stats.tal) || {}), favEnd: favN(run.bag), blindBuy: (S.v8 && S.v8.blind) | 0 }) } : {}),
    ...(X && X.keep ? { run } : {}) };
}
// --returning prev[:k]（v7 C3 對照；見檔頭）：先照新帳號打一趟（不記進這一格），再開第二趟、從上一趟結束時身上的配件挑 k 件帶
function runReturning(pol, flow, i, A) {
  const prev = runOnce(pol, flow, i, accZero(flow), { keep: true }).run, left = (prev.relics || []).slice(), carry = [];
  while (carry.length < RET_K && left.length) { const id = left.length > 1 ? EN.relicPref(prev, C, left) : left[0]; carry.push(id); left.splice(left.indexOf(id), 1); }
  // v7 C3 接上之後（engine carryOffer／newRun 的 o.carry）：c3 開著＝照畫面的流程走——把上一趟的配件整份交給 newRun、挑的那幾件放 o.carry（引擎自己只留 C.v7.carry 件；prev:0＝o.carry 空＝從零）。
  //   c3 沒開（--v7 off 或清單裡沒有 c3）＝照舊：直接帶挑出來的 k 件（k 沒給＝3＝現行「最多帶三件」）
  const o2 = { runNo: 2, prologue: false };
  const offer = EN.carryOffer(C, prev.relics, Object.assign({}, o2, V7_WANT !== undefined ? { v7: V7_WANT } : {}));
  if (offer) { const L = offer.list.slice(), pick = []; while (pick.length < Math.min(RET_K, offer.n) && L.length) { const id = L.length > 1 ? EN.relicPref(prev, C, L) : L[0]; pick.push(id); L.splice(L.indexOf(id), 1); } Object.assign(o2, { relics: (prev.relics || []).slice(), carry: pick }); }
  else o2.relics = carry;
  return runOnce(pol, flow, i, A, { o: o2 });
}
// v6 第 4 段 gear2：這一趟拿到的新配件（獎勵＋攤位、買的；--give 帶的不算）、結束時還帶著的
function g2Of(run) {
  const S = run.stats, isG2 = id => !!(C.relics[id] && C.relics[id].g2);
  // relicsGot 已含攤位花錢買的（engine stallRelic 兩個清單都推；櫃檯只賣三件加成、不會有新配件）＝只看 relicsGot，不重複算（主線 12-02 複查）
  return { got: (S.relicsGot || []).filter(isG2), end: (run.relics || []).filter(isG2) };
}
function g2Stats(recs, n) {
  const got = {}, end = {}; let tot = 0, any = 0;
  for (const r of recs) { const g = r.g2 || { got: [], end: [] }; tot += g.got.length; if (g.got.length) any++; for (const id of g.got) got[id] = (got[id] | 0) + 1; for (const id of g.end) end[id] = (end[id] | 0) + 1; }
  const per = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, Math.round(1e4 * o[k] / Math.max(1, n)) / 1e4]));
  return { perRun: tot / Math.max(1, n), anyShare: any / Math.max(1, n), got: per(got), end: per(end) };
}

// v6 第 2 段 --hpx：位數段（第 1 位／2–5／6–10／11–15／16–20／21–30／31–50）；每段：首戰數 f、開打時滿的 full、聲望比例和 r、少幾點和 miss、上限和 mx、
//   打贏 w、回了 heal（實際）、nom（照 T.heal 名目）、lost（這場掉的）、fullAfter（打完是滿的）、lvHp（升級加的上限）、plays／worn（耐聽：出牌次數／聽膩的出牌）；
//   dr＝飲料攤每杯：n 次、hp 實回、zero 回 0、full 喝的時候已滿、wear 耐聽有變；fw＝這一趟第一次聽膩在第幾位（沒聽膩＝fwNone 記走到第幾位）
const HX_BANDS = [[1, 1], [2, 5], [6, 10], [11, 15], [16, 20], [21, 30], [31, 50]];
const hxBand = d => HX_BANDS.findIndex(([a, b]) => d >= a && d <= b);
const hxZero = () => ({ runs: 0, b: HX_BANDS.map(() => ({ f: 0, full: 0, r: 0, miss: 0, mx: 0, w: 0, heal: 0, nom: 0, lost: 0, fullAfter: 0, lvHp: 0, plays: 0, worn: 0 })), dr: {}, fw: [], fwNone: [] });
function hxStats(H, n) {
  const r = (a, b) => (b ? +(a / b).toFixed(4) : null);
  const fwq = p => { const a = H.fw.slice().sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.ceil(p * a.length) - 1)] : null; };
  const by = k => { const all = H.fw.length + H.fwNone.filter(x => x > k).length; return all ? +(H.fw.filter(x => x <= k).length / all).toFixed(4) : null; };   // 走到過第 k 位以後的趟裡，第 k 位以前就聽膩過的
  return { runs: H.runs, bands: HX_BANDS.map(([a, b], i) => { const B = H.b[i]; return { from: a, to: b, f: B.f, full: r(B.full, B.f), ratio: r(B.r, B.f), miss: r(B.miss, B.f), mx: r(B.mx, B.f),
    wins: B.w, heal: r(B.heal, B.w), nom: r(B.nom, B.w), lost: r(B.lost, B.w), fullAfter: r(B.fullAfter, B.w), lvHp: r(B.lvHp, B.w), plays: B.plays, wornShare: r(B.worn, B.plays) }; }),
    drinks: Object.fromEntries(Object.entries(H.dr).map(([k, D]) => [k, { perRun: r(D.n, n), hp: r(D.hp, D.n), zero: r(D.zero, D.n), full: r(D.full, D.n), wear: r(D.wear, D.n) }])),
    firstWorn: { runs: H.fw.length, share: r(H.fw.length, H.runs), p25: fwq(0.25), median: fwq(0.5), p75: fwq(0.75), by5: by(5), by10: by(10), by15: by(15), by20: by(20) } };
}
// 每手拆解的位數段（11-17）
const PH_SEGS = ['1–2', '3–4', '5', '6–9', '10'];
const phSeg = d => d <= 2 ? '1–2' : d <= 4 ? '3–4' : d === 5 ? '5' : d <= 9 ? '6–9' : d === 10 ? '10' : null;
// ---------------- one cell (policy × flow) ----------------
const q = (arr, p) => { const a = arr.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.max(0, Math.ceil(p * a.length) - 1))]; };
const BANDS = [[1, 3], [4, 5], [6, 10], [11, 20], [21, 50], [51, 100], [101, 1e9]];
const HBANDS = [[1, 3], [4, 6], [8, 12], [18, 22], [48, 52]];
const REACH = [5, 10, 20, 50, 100];
// 一格的累計（每一位：到過、死、場次、勝、首戰、手數…＋開著的功能各自的統計）
function accZero(flow) {
  const NP = CAP + 2, z = () => new Float64Array(NP);
  const A = { reached: z(), deaths: z(), att: z(), win: z(), att1: z(), win1: z(), hands: z(), r6: z(), bar: z(), ko: z(),
    ep: { play: { c: 0, o: 0, h: 0 }, hint: { c: 0, o: 0, h: 0 }, hands: 0, mHands: 0, mPlay: 0, mHint: 0, mercyN: 0, mercyOn: 0, reclaim: { gift: 0, seed: 0 } },
    ph: Object.fromEntries(PH_SEGS.map(k => [k, { n: 0, counter: 0, countered: 0, blocked: 0, read: 0, half: 0, none: 0, net: 0 }])) };
  if (APEX) A.ax = { fights: 0, used: 0, nSum: 0, nHist: [0, 0, 0, 0, 0, 0, 0], dSum: 0, healSum: 0, hitHand: 0, hw: 0, hl: 0, ht: 0, netSum: 0, rev: { honest: 0, bluff: 0 },
    hits: 0, fUsed: 0, wUsed: 0, fUnused: 0, wUnused: 0, again: 0 };
  if (LOT_ON && flow === 'smart') {                                      // 一檔貨表（第 B 波；lot 關＝不記、JSON 不多欄位）
    A.lt = { runs: 0, rounds: [], shelf: [], good: [], good1: [], goodOpen: [], bag10: [], bag20: [], buy: 0, buyF: 0, rar: Object.fromEntries(SHELF_RAR.map(r => [r, 0])) };
    if (WANT_N) A.wt = { runs: 0, l1: { lots: 0, in: 0, elig: 0, inElig: 0 }, l2: { lots: 0, in: 0, elig: 0, inElig: 0 }, onShelf: 0, bought: 0 };
  }
  if (WC_ON) A.cw = { dare: { f: 0, w: 0 }, plain: { f: 0, w: 0 } };   // 第 C 波（全關不記、JSON 不多欄位）
  if (FAC) A.fx = { runs: 0, fights: 0, hands: 0, k: {}, picks: {} };   // 第 D 波棒二（--fac 才記）
  if (ENC_ON) A.en = encZero();                                          // 第 I 波翻面（--encore off 不記、JSON 不多欄位）
  if (SPAR_ON) A.sp = sparZero(NP);                                      // 活店切磋（--enc on 才記、JSON 才多 spar）
  if (LUX) A.lu = luZero();                                              // 第 I 波 I-2 上場＋耐聽（關著不記、JSON 不多欄位）
  if (HPX) A.hx = hxZero();                                              // v6 第 2 段 --hpx
  if (V7_STATS) A.v7h = v7hZero();                                       // v7 手型統計（--v7 有規則生效或 --v7stats 才記、JSON 才多 v7h）
  if (V8_STATS) A.v8x = v8xZero();                                       // v8 量尺統計（--v8 有規則生效或 --v8stats 才記、JSON 才多 v8x）
  if (V9D_ON) { A.v9d = v9dZero(); V9D_ALL.push(A.v9d); }                // v9 對決線的三個數（duel.raise 生效才記、JSON 才多 v9d）
  if (V9G && flow === GATE) A.v9g = v9gZero();                           // v9 量尺（--v9gates；門檻流程那一格）
  return A;
}
// v9 天賦量尺（--board 才有；每格 talx）：at6／at11＝走到那一位的趟裡，首戰開打前包包／上場的本命張數（平均、≥3 張的比例、≥5 張的比例）；
//   loot＝帶「多看一張」打贏幾列、多看了幾張、收下幾張（每趟平均）與收下的比例；swap＝每趟換一批幾次、換完又買了幾樣；fav＝會湊的機器人每趟為了湊多拿／多買／盲選買了幾張；
//   buy＝每趟在櫃檯買幾張唱片（S.bought）；favShop＝其中幾張是本命唱片（策略自己買的＋會湊的機器人多買的；N7「一趟買幾張」）；moneyEnd＝結束時的錢；favEnd＝結束時包包裡本命幾張
function talStatsOf(recs, n) {
  const T = recs.map(r => r.tal).filter(Boolean), av = f => (T.length ? T.reduce((s, t) => s + f(t), 0) / T.length : null), r3 = x => (x == null ? null : Math.round(x * 1000) / 1000);
  const at = d => { const L = T.map(t => t.at[d]).filter(Boolean), m = f => (L.length ? L.reduce((s, x) => s + f(x), 0) / L.length : null);
    return { n: L.length, bag: r3(m(x => x.bag)), bag3: r3(m(x => (x.bag >= 3 ? 1 : 0))), bag5: r3(m(x => (x.bag >= 5 ? 1 : 0))), lu: r3(m(x => x.lu)), lu3: r3(m(x => (x.lu >= 3 ? 1 : 0))), lu5: r3(m(x => (x.lu >= 5 ? 1 : 0))), bagN: r3(m(x => x.n)) }; };
  const rows = T.reduce((s, t) => s + t.st.lootRows, 0), more = T.reduce((s, t) => s + t.st.favLoot, 0), took = T.reduce((s, t) => s + t.st.favLootTake, 0);
  return { at6: at(6), at11: at(11),
    loot: { rows: r3(av(t => t.st.lootRows)), more: r3(av(t => t.st.favLoot)), took: r3(av(t => t.st.favLootTake)), moreRate: rows ? r3(more / rows) : null, takeRate: more ? r3(took / more) : null },
    swap: { n: r3(av(t => t.st.swap)), bought: r3(av(t => t.shop2)) },
    fav: { take: r3(av(t => t.favTake)), buy: r3(av(t => t.favBuy)), blind: r3(av(t => t.blindFav)) },
    buy: r3(recs.reduce((s, r) => s + r.bought, 0) / n), favShop: r3(av(t => t.shopFav + t.favBuy)), blindBuy: r3(av(t => t.blindBuy)), moneyEnd: r3(recs.reduce((s, r) => s + r.money, 0) / n), favEnd: r3(av(t => t.favEnd)) };
}
function runCell(pol, flow, n) {
  const A = accZero(flow);
  const recs = [];
  for (let i = 0; i < n; i++) recs.push(RET_PREV ? runReturning(pol, flow, I0 + i, A) : runOnce(pol, flow, I0 + i, A));
  const ends = recs.map(r => r.end), fl = recs.map(r => Math.min(r.firstLoss, CAP));
  if (A.v9g) V9G_ALL.push({ pol, ends: ends.slice(), cens: recs.filter(r => r.cens).length, G: A.v9g, D: A.v9d ? v9gCopy(A.v9d) : null });   // v9 量尺
  const share = (arr, p) => (arr.length ? arr.filter(p).length / arr.length : null);
  const avg = k => recs.reduce((s, r) => s + r[k], 0) / n;
  const sum = (key, a, b) => { let s = 0; for (let d = a; d <= Math.min(b, CAP); d++) s += A[key][d]; return s; };
  const tot = k => sum(k, 1, CAP);
  const dead = recs.filter(r => r.fatal);
  const pos = [];
  for (let d = 1; d <= Math.min(POSMAX, CAP); d++) if (A.att[d]) pos.push({ d, cls: EN.classAt(d), reached: A.reached[d], win1: A.att1[d] ? A.win1[d] / A.att1[d] : null,
    win: A.win[d] / A.att[d], hazard: A.deaths[d] / A.reached[d], hands: A.hands[d] / A.att[d] });
  let cliff = { drop: 0, at: null, from: null }, prev = null;
  for (const p of pos) { if (p.cls === 'boss' || p.reached < 200) continue; if (prev && prev.win1 - p.win1 > cliff.drop) cliff = { drop: prev.win1 - p.win1, from: prev.d, at: p.d, w0: prev.win1, w1: p.win1 }; prev = p; }
  let hzMax = { h: 0, at: null }; for (const p of pos) if (p.cls !== 'boss' && p.reached >= 200 && p.hazard > hzMax.h) hzMax = { h: p.hazard, at: p.d };
  // T3：第 4–60 位、到過 ≥200 趟的位置，藏家位合併死亡率 ÷ 非藏家位合併死亡率（第 1–3 位是前期，看 T1／T1b，不算進來）
  let hb = 0, hbn = 0, hn = 0, hnn = 0;
  for (const p of pos) { if (p.d < 4 || p.reached < 200) continue; if (p.cls === 'boss') { hb += A.deaths[p.d]; hbn += p.reached; } else { hn += A.deaths[p.d]; hnn += p.reached; } }
  const hazBoss = hbn ? hb / hbn : null, hazNon = hnn ? hn / hnn : null;
  const handsBand = HBANDS.map(([a, b]) => { const at = sum('att', a, b); return at >= 100 ? sum('hands', a, b) / at : null; });
  const X = A.ax, apexStats = X ? { fights: X.fights, used: X.used, useRate: X.fights ? X.used / X.fights : null, perRun: X.used / n, n: X.used ? X.nSum / X.used : null,
    nHist: X.nHist.slice(1), handWin: X.used ? X.hw / X.used : null, handLose: X.used ? X.hl / X.used : null, handTie: X.used ? X.ht / X.used : null,
    net: X.used ? X.netSum / X.used : null, d: X.used ? X.dSum / X.used : null, heal: X.used ? X.healSum / X.used : null, hitHand: X.used ? X.hitHand / X.used : null,
    hitsPerFight: X.fights ? X.hits / X.fights : null, rev: X.rev, winUsed: X.fUsed ? X.wUsed / X.fUsed : null, winUnused: X.fUnused ? X.wUnused / X.fUnused : null, ...(ENC_ON ? { again: X.fights ? X.again / X.fights : null } : {}) } : null;
  return {
    pol, flow, n, cap: CAP,
    median: q(ends, 0.5), mean: avg('end'), p25: q(ends, 0.25), p75: q(ends, 0.75), p90: q(ends, 0.9), censored: share(recs, r => r.cens), lostMan: share(recs, r => r.lostMan),
    noRetry: { median: q(fl, 0.5), mean: fl.reduce((s, x) => s + x, 0) / n },
    reach: REACH.map(d => share(recs, r => r.end >= d)), reach3: share(recs, r => r.end >= 3),
    ...(D1EX ? { reach21: share(recs, r => r.end >= 21), lexp: { base: avg('lxBase'), route: avg('lxRoute'), raw: avg('lxRaw'), gig: avg('lxGig') } } : {}),
    die13: share(recs, r => !r.cens && r.end <= 3),
    deathBands: BANDS.map(([a, b]) => share(dead, r => r.end >= a && r.end <= b)),
    fights: tot('att'), hands: tot('hands') / Math.max(1, tot('att')), r6: tot('r6') / Math.max(1, tot('att')), barShare: tot('bar') / Math.max(1, tot('att')),
    koShare: tot('ko') / Math.max(1, tot('att')), win: tot('win') / Math.max(1, tot('att')), maxHands: Math.max(0, ...recs.map(r => r.maxHands)), handsBand,
    deaths: { n: dead.length, byBar: share(dead, r => r.fatal.by === 'rounds'), byKO: share(dead, r => r.fatal.by === 'hp'), atBoss: share(dead, r => r.fatal.cls === 'boss') },
    hazBoss, hazNon, bossRatio: hazBoss != null && hazNon ? hazBoss / hazNon : null, cliff, hzMax,
    end: { level: avg('level'), atk: avg('atk'), def: avg('def'), maxHp: avg('maxHp'), relics: avg('relics'), taken: avg('taken'), rewardCards: avg('rewardCards'),
      bought: avg('bought'), relicsBought: avg('relicsBought'), relicsGot: avg('relicsGot'), earned: avg('earned'), spent: avg('spent'), money: avg('money'),
      checkpoints: avg('checkpoints'), bestStreak: avg('bestStreak'), bag0: avg('bag0'), bag1: avg('bag1'),
      radioSpins: avg('radioSpins'), radioBought: avg('radioBought'), radioSpent: avg('radioSpent'),
      ...(EN.bagLimited() ? {} : { bagN: avg('bagN'), bagMaxN: avg('bagMaxN'), bagMaxMax: Math.max(...recs.map(r => r.bagMaxN)), sold: avg('sold') }) },   // 包包不限才有（--set bagMax=8 時 JSON 跟改版前一樣）
    pos: pos.map(p => ({ d: p.d, cls: p.cls, reached: p.reached, win1: r3(p.win1), hazard: r3(p.hazard), hands: r3(p.hands) })),
    ...(apexStats ? { apex: apexStats } : {}),
    ...(A.en ? { enc: encStats(A.en, n) } : {}),
    ...(A.sp ? { spar: sparStatsOf(A.sp, A, recs, n) } : {}),
    ...(A.lu ? { lineup: luStats(A.lu, n) } : {}),
    ...(A.hx ? { hpx: hxStats(A.hx, n) } : {}),
    ...(A.v7h ? { v7h: v7hOut(A.v7h) } : {}),
    ...(A.v8x ? { v8x: v8xOut(A.v8x, n) } : {}),
    ...(A.v9d ? { v9d: v9dOut(A.v9d) } : {}),
    ...(G2_ON ? { gear2: g2Stats(recs, n) } : {}),
    ...(BOARD ? { talx: talStatsOf(recs, n) } : {}),
    ...(A.fx ? { fac: { fights: A.fx.fights, hands: A.fx.hands / Math.max(1, A.fx.fights), perFight: Object.fromEntries(FAC_KEYS.filter(k => A.fx.k[k]).map(k => [k, A.fx.k[k] / Math.max(1, A.fx.fights)])),
      picks: Object.fromEntries(Object.entries(A.fx.picks).map(([k, v]) => [k, v / n])) } } : {}),
    ...(A.lt ? { lot: lotStats(A.lt, n) } : {}),
    ...(A.wt ? { want: wantStats(A.wt, n) } : {}),
    ...(A.cw ? { wcx: wcStatsOf(recs, A.cw, n) } : {}),
    ...(A.cw && MK_ON ? { mk: mkStatsOf(recs, n) } : {}),
    ...(A.cw && NS_ON ? { ns: nsStatsOf(recs, n) } : {}),
    ...(FROM ? { cp: { from: FROM, reach10: share(recs, r => r.end >= FROM + 10), reach5: share(recs, r => r.end >= FROM + 5), first: A.reached[FROM] ? A.deaths[FROM] / A.reached[FROM] : null,
      median: q(ends, 0.5), p25: q(ends, 0.25), p75: q(ends, 0.75), mean: avg('end') } } : {}),
    ...(UNLOCK ? { unlock: { aces: avg('aces'), unlocks: avg('unlocks'), trialAces: avg('trialAces'),          // --unlock：每趟收幾張、解鎖幾派、收到第 k 張的趟（%）
      atLeast: [1, 2, 3, 4].map(k => share(recs, r => r.aces >= k)), unlock2: share(recs, r => r.unlocks >= 1), unlock3: share(recs, r => r.unlocks >= 2) } } : {}),
    perHand: Object.fromEntries(PH_SEGS.map(k => { const H = A.ph[k], f = x => (H.n ? x / H.n : null); return [k, { n: H.n, counter: f(H.counter), countered: f(H.countered),
      mirror: H.n ? (H.n - H.counter - H.countered) / H.n : null, blocked: f(H.blocked), read: f(H.read), half: f(H.half), none: f(H.none), net: f(H.net) }]; })),
    eplay: { play: shareOf(A.ep.play), hint: shareOf(A.ep.hint), hands: A.ep.hands, mainPlay: A.ep.mHands ? A.ep.mPlay / A.ep.mHands : null, mainHint: A.ep.mHands ? A.ep.mHint / A.ep.mHands : null,
      mercyOn: A.ep.mercyN ? A.ep.mercyOn / A.ep.mercyN : null, mercyHands: A.ep.mercyN, reclaim: { gift: A.ep.reclaim.gift / n, seed: A.ep.reclaim.seed / n } },
  };
}
const shareOf = o => { const t = o.c + o.o + o.h; return t ? { c: o.c / t, o: o.o / t, h: o.h / t } : null; };
// 第 I 波翻面統計（客人場）：f 場數、lit 這場條件成立（含剛好打完、留到下一位）、cOut 留到下一位、cIn 吃到上一位留下來的、used 真的用到、
//   fired 丟出／發動過（不含留下來的那場：那場不另外等條件）、litF 其中成立、heal 翻面回了幾、litN 成立在第幾手、usedIn 留下來的那場真的用到
const encB = () => ({ f: 0, lit: 0, cOut: 0, cIn: 0, used: 0, usedIn: 0, fired: 0, litF: 0, heal: 0, win: 0, winLit: 0, litN: [0, 0, 0, 0, 0, 0, 0] });
const encZero = () => ({ all: encB(), by: {}, tier: {} });
function encRec(E, duel, run) {
  const Q = duel.p.enc, S = duel.stats.enc || {}, key = Q.mode + ':' + Q.when;
  const tier = APEX ? (C.cards[duel.p.ace] && C.cards[duel.p.ace].tier) || run.ace : run.ace;
  const cin = !!S.carryIn, fired = Q.start != null, win = !!(duel.over && duel.over.win);
  for (const B of [E.all, E.by[key] || (E.by[key] = encB()), E.tier[tier] || (E.tier[tier] = encB())]) {
    B.f++; if (S.lit) { B.lit++; B.litN[Math.min(6, Q.lit | 0)]++; if (win) B.winLit++; } if (S.carryOut) B.cOut++; if (win) B.win++;
    if (cin) { B.cIn++; if (S.used) B.usedIn++; }
    if (S.used) B.used++; B.heal += S.heal | 0;
    if (fired && !cin) { B.fired++; if (S.lit) B.litF++; }
  }
}
function encOne(B, n) {
  const r = (a, b) => (b ? a / b : null);
  return { f: B.f, lit: r(B.lit, B.f), now: r(B.lit - B.cOut, B.f), carry: r(B.cOut, B.f), carryIn: r(B.cIn, B.f), used: r(B.used, B.f), usedIn: r(B.usedIn, B.cIn),
    fired: r(B.fired, B.f), litFired: r(B.litF, B.fired), perRun: n ? B.lit / n : null, heal: r(B.heal, B.f), win: r(B.win, B.f), winLit: r(B.winLit, B.lit),
    litN: B.litN.slice(1).map(k => r(k, B.lit)) };
}
function encStats(E, n) {
  const keys = ENC_KEYS.filter(k => E.by[k]).concat(Object.keys(E.by).filter(k => !ENC_KEYS.includes(k)));
  return Object.assign(encOne(E.all, n), { by: Object.fromEntries(keys.map(k => [k, encOne(E.by[k], n)])),
    tier: Object.fromEntries(TIERS.filter(t => E.tier[t]).map(t => [t, encOne(E.tier[t], n)])) });
}
function printEnc(rows) {
  const WZ = { caught: '看穿', combo2: '連剋', sameWin: '同色比贏', lowhp: '背水' }, MZ = { ace: '7 星王牌', apex: '頂點卡' };
  const kz = k => { const [m, w] = k.split(':'); return MZ[m] + '・' + (WZ[w] || w); };
  console.log(`\n翻面（第 I 波 I-1；客人場${ENCPOL ? '；--encpol 會湊條件的上界策略' : ''}；6 星翻面盤 ${EN.encCfg(C).aceStar} 星；成立＝這場條件成立，含剛好打完、留到下一位；用到＝再丟／再發動／吃到下一手加成／回聲望）：\n`);
  console.log('| 策略 | 流程 | 場數 | 成立／場（當場＋留到下一位） | 每趟成立 | 吃到上一位留的／場（那場用到） | 真的用到／場 | 丟出或發動過的場 | 其中成立（AN3） | 成立在第 1／2／3／4／5／6 手（%） | 場勝率 全部／成立的場 | 翻面回聲望／場 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of rows) { const e = x.enc; if (!e) continue;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${e.f} | **${pct(e.lit)}**（${pct(e.now)}＋${pct(e.carry)}） | ${f2(e.perRun)} | ${pct(e.carryIn)}（${pct(e.usedIn)}） | ${pct(e.used)} | ${pct(e.fired)} | **${pct(e.litFired)}** | ${e.litN.map(p0).join('／')} | ${pct(e.win)}／${pct(e.winLit)} | ${f2(e.heal)} |`); }
  const ks = []; for (const x of rows) if (x.enc) for (const k of Object.keys(x.enc.by)) if (!ks.includes(k)) ks.push(k);
  console.log('\n逐條件（成立／場；丟出或發動過的場裡成立）與逐派（成立／場、留到下一位／場、用到／場）：\n');
  console.log('| 策略 | 流程 | ' + ks.map(kz).join(' | ') + ' | ' + TIERS.map(t => (C.aceTitle && C.aceTitle[t]) || t).join(' | ') + ' |');
  console.log('|---|---|' + ks.map(() => '---').join('|') + '|' + TIERS.map(() => '---').join('|') + '|');
  for (const x of rows) { const e = x.enc; if (!e) continue;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ` + ks.map(k => { const b = e.by[k]; return b ? `${pct(b.lit)}；${pct(b.litFired)}（${b.f} 場）` : '—'; }).join(' | ') + ' | '
      + TIERS.map(t => { const b = e.tier[t]; return b ? `${pct(b.lit)}／${pct(b.carry)}／${pct(b.used)}` : '—'; }).join(' | ') + ' |'); }
}
// ---------------- 第 I 波 I-2：上場＋耐聽（--lineup／--wear；SPEC-I §3.8 W1–W5、§5.7 L1–L2；engine lineup 段） ----------------
//   W1＝第一次走到第 16–30 位時的包包，到第 30 位前收了包包以外的唱片（＝補量原型 wimeasure2 的定義）；w1on＝第 30 位前上場裡有那之後新拿到的
//   W3＝第 16–30 位主線對決、記耐聽的那幾場（說情重打不記），打出去的唱片裡開打時已經聽膩的（engine run.stats.wear 的差）
const luZero = () => ({ runs: 0, w1n: 0, w1a: 0, w1on: 0, p1630: 0, w1630: 0, plays: 0, worn: 0, layers: 0, rest: 0, picks: 0, steps: 0, quiet: 0, changed: 0, chN: 0,
  star: 0, pow: 0, starN: 0, fights: 0, hit: 0, hitBag: 0, bench: 0, swaps: 0, fills: 0, bag15: [], bag30: [], sleeve: 0 });
function luTrack(run, L, X) {
  if (!X.snap && run.pos >= 16 && run.pos <= 30) { X.snap = new Set(run.bag); L.bag15.push(run.bag.length); }
  if (X.snap && run.pos <= 30 && !X.add && run.bag.some(id => !X.snap.has(id))) X.add = true;
  if (X.snap && run.pos <= 30 && !X.newOn && Array.isArray(run.lineup) && run.lineup.some(id => !X.snap.has(id))) X.newOn = true;
  if (!X.b30 && run.pos >= 31) { X.b30 = true; L.bag30.push(run.bag.length); }
}
function luRecLineup(run, L, X) {                                        // 一輪的上場挑好了：跟上一輪比換了幾張、平均星
  const ids = Array.isArray(run.lineup) ? run.lineup : [];
  if (X.prev) { L.chN++; L.changed += ids.filter(id => !X.prev.includes(id)).length; }
  X.prev = ids.slice();
  for (const id of ids) { const c = C.cards[id]; if (c) { L.star += EN.peak(c); L.pow += EN.power(c); L.starN++; } }
}
function luPick(run, L, X, quiet) { L.picks++; L.steps++; if (quiet) L.quiet++; luRecLineup(run, L, X); }
function luPrep(run, L, X) {
  const wasNull = !Array.isArray(run.lineup), quiet = wasNull && run.lineupDue === true && EN.lineupQuiet(run, C);   // 修正棒 11-22：上場一律走 lineupDue（攤位收攤之後）＝這裡記每輪挑幾次、前期省一下幾次
  for (const ch of EN.lineupPrep(run, C)) {
    ok(EN.choose(run, C, ch), 'lineupPrep', ch);
    if (ch.type === 'lineup') { if (wasNull) luPick(run, L, X, quiet); else L.fills++; }
    else if (ch.type === 'lineupSwap') L.swaps++;
    else if (ch.type === 'benchSwap') L.bench++;
  }
}
function luHit(run, L, d) {                                              // 上場制那幾輪：剋這一位主屬性那軸最高幾星，上場那幾張 vs 整個包包（對照）
  if (!EN.luRound(run)) return;
  const m = EN.mainAt(run, C, d); if (!m) return;
  const T = EN.COUNTER_OF[m], best = ids => ids.reduce((s, id) => Math.max(s, EN.star(C.cards[id], T)), 0);
  L.fights++; L.hit += best(EN.lineupOf(run, C)); L.hitBag += best(run.bag);
}
function luEnd(run, L, X) {
  L.runs++; if (X.snap) { L.w1n++; if (X.add) L.w1a++; if (X.newOn) L.w1on++; }
  const W = run.stats.wear || {}; L.layers += W.layers | 0; L.rest += W.rest | 0; L.plays += W.plays | 0; L.worn += W.wornPlays | 0;
  if ((run.relics || []).includes(EN.luCfg(C).slotRelic)) L.sleeve++;
  L.bench += run.stats.benchAuto | 0;                                    // 備案 'worn'：開打時替補自動頂上的次數（手動 'swap' 的在 luPrep 記）
}
function luStats(L, n) {
  const r = (a, b) => (b ? a / b : null), mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  return { w1: r(L.w1a, L.w1n), w1on: r(L.w1on, L.w1n), w1n: L.w1n, worn1630: r(L.w1630, L.p1630), plays1630: L.p1630, wornAll: r(L.worn, L.plays), layers: L.layers / n, rest: L.rest / n,
    picks: L.picks / n, changed: r(L.changed, L.chN), star: r(L.star, L.starN), pow: r(L.pow, L.starN), hit: r(L.hit, L.fights), hitBag: r(L.hitBag, L.fights), fights: L.fights,
    bench: L.bench / n, swaps: L.swaps / n, fills: L.fills / n, quiet: r(L.quiet, L.steps), bag15: mean(L.bag15), bag30: mean(L.bag30), sleeve: L.sleeve / n,
    ...(MK_ON ? { worn1630n: r(L.w1630n | 0, L.p1630n | 0), plays1630n: L.p1630n | 0 } : {}) };   // I-3a：市集開著才有（pick 輸出逐字）
}
function printLu(rows) {
  console.log(`\n上場（第 I 波 I-2；${LU_ON ? '每輪挑 ' + EN.luCfg(C).n + ' 張' : '上場制關'}；每趟平均）：\n`);
  console.log('| 策略 | 流程 | 挑上場（輪）／面板不出（前期省一下） | 每輪換了幾張 | 上場平均 最高星／總星 | 剋這一位主屬性那軸最高幾星：上場／整個包包 | 新拿到的換上場 | 替補換上場 | 空格補上 | 包包 第 16／31 位 | 有側袋的趟 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of rows) { const u = x.lineup; if (!u) continue;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${f2(u.picks)}／${pct(u.quiet)} | ${f2(u.changed)} | ${f2(u.star)}／${f2(u.pow)} | ${f2(u.hit)}／${f2(u.hitBag)} | ${f2(u.swaps)} | ${f2(u.bench)} | ${f2(u.fills)} | ${f2(u.bag15)}／${f2(u.bag30)} | ${pct(u.sleeve)} |`); }
  console.log(`\n耐聽（第 I 波 I-2；${WR_ON ? EN.wearCfg(C).grooves + ' 格、最多 ' + EN.wearCfg(C).maxLayers + ' 層' : '耐聽關'}；每趟平均；第 16–30 位＝W1／W3 那段）：\n`);
  console.log('| 策略 | 流程 | 第 16–30 位收新唱片（W1）／上場有新的（走過第 15 位的趟） | 第 16–30 位打出去的裡聽膩的（W3）／全程 | 聽膩幾層 | 坐板凳回滿幾次 | 唱片醫生洗（I-3b） |');
  console.log('|---|---|---|---|---|---|---|');
  for (const x of rows) { const u = x.lineup; if (!u) continue;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | **${pct(u.w1)}**／${pct(u.w1on)}（${u.w1n} 趟） | **${pct(u.worn1630)}**／${pct(u.wornAll)} | ${f2(u.layers)} | ${f2(u.rest)} | ${x.ns ? f2(x.ns.doctor.wash) : 0} |`); }
}
function luChecks(G, tag) {
  if (!G) return;
  const TH = G.thoughtful, HR = G.humanRead, NV = G.novice, sg = x => (x >= 0 ? '+' : '') + x, both = LU_ON && WR_ON && !FROM;
  const put = (id, name, okv, info, nMin) => { if (both && N >= nMin && okv != null) check(id, name, okv, info); else refs.push({ id, name, ok: okv, info: info + (both ? (N < nMin ? `；n ${N} < ${nMin} 只列參考（判 ${id} 用 --n ${nMin}）` : '') : '；上場、耐聽沒有一起開（或 --from）只列') + (okv == null ? '' : okv ? '［在門檻內］' : '［不在門檻內］') }); };
  if (TH && TH.lineup) {
    put('W1', `${tag}第 15 位以後還會換：會讀的 第 16–30 位收新唱片 ≥50%（擋開關）`, TH.lineup.w1 != null ? TH.lineup.w1 >= 0.50 - 1e-9 : null, `${pct(TH.lineup.w1)}（${TH.lineup.w1n} 趟；上場有新的 ${pct(TH.lineup.w1on)}）`, 1000);
    // I-3a 修正棒（11-22 審查）：W3 回到 I-2 的判法＝不帶 Lv3 替補的那組、全部場（I-2 當時那份裡就含 24% 有側袋的趟）；「只算沒替補的場」是另一種判法，只列、要主線明裁
    if (MK_ON) put('W3', `${tag}耐聽有感、不是懲罰：會讀的 第 16–30 位打出去的唱片裡聽膩的 5–25%（全部場＝I-2 判法）`, TH.lineup.worn1630 != null ? TH.lineup.worn1630 >= 0.05 - 1e-9 && TH.lineup.worn1630 <= 0.25 + 1e-9 : null,
      `全部 ${pct(TH.lineup.worn1630)}（${TH.lineup.plays1630} 次；有側袋的趟 ${pct(TH.lineup.sleeve)}）；只算沒替補的場 ${pct(TH.lineup.worn1630n)}（${TH.lineup.plays1630n} 次；另一種判法，只列）`, 1000);
    else put('W3', `${tag}耐聽有感、不是懲罰：會讀的 第 16–30 位打出去的唱片裡聽膩的 5–25%`, TH.lineup.worn1630 != null ? TH.lineup.worn1630 >= 0.05 - 1e-9 && TH.lineup.worn1630 <= 0.25 + 1e-9 : null, `${pct(TH.lineup.worn1630)}（${TH.lineup.plays1630} 次）`, 1000);
    if (TH.wcx) put('W4', `${tag}錢有去處：會讀的花掉 ≥60%（E1 升回門檻；不過寫進 rulings 降回參考）`, TH.wcx.spentShare >= 0.60 - 1e-9, pct(TH.wcx.spentShare), 1000);
  }
  if (HR && HR.lineup) refs.push({ id: 'W1', name: `${tag}一般玩家 第 16–30 位收新唱片`, ok: null, info: `${pct(HR.lineup.w1)}（${HR.lineup.w1n} 趟）` });
  const okBase = (B, nm) => { if (!B) return null; if (B.N !== N || B.CAP !== CAP || (B.TIER | 0) !== TIER || !!B.fac !== FAC || (B.apex || null) !== (report.apex || null) || !!B.safety !== SAFETY) { console.error(nm + ' 要是同 n、同 cap、同 tier／--fac／--apex／--safety 的 --json'); process.exit(2); } return B.runs && B.runs[GATE]; };
  const B = okBase(LUBASE, '--lubase');
  if (LUBASE && LUBASE.lineup) { console.error('--lubase 要是上場、耐聽都關的 --json'); process.exit(2); }
  if (B) {
    const BT = B.thoughtful, BH = B.humanRead, BN = B.novice;
    if (TH && BT) { const d = TH.reach[3] - BT.reach[3]; put('W2', `${tag}不變簡單也不太難：會讀的 到第 50 位 −4 ≤ on − off ≤ +1 點`, d >= -0.04 - 1e-9 && d <= 0.01 + 1e-9, `${pct(TH.reach[3])} 對 關 ${pct(BT.reach[3])}（${sg(pt(d))} 點${d > 0.01 && d <= 0.02 ? '；落在 +1～+2：n 加倍重量一次再判' : ''}）`, 4000); }
    if (HR && BH) { const d = HR.median - BH.median; put('W2', `${tag}一般玩家 深度中位 −3 ≤ on − off ≤ +1 位`, d >= -3 && d <= 1, `${HR.median} 對 關 ${BH.median}（${sg(d)}）`, 4000); }
    if (NV && BN) {
      put('W2', `${tag}新手 第 1–3 位死亡 ≥ 關 −1 點`, NV.die13 >= BN.die13 - 0.01 - 1e-9, `${pct(NV.die13)} 對 關 ${pct(BN.die13)}`, 4000);
      put('W2', `${tag}新手 到第 10 位 ≤ 關 +2 點`, NV.reach[1] <= BN.reach[1] + 0.02 + 1e-9, `${pct(NV.reach[1])} 對 關 ${pct(BN.reach[1])}`, 4000);
      put('L1', `${tag}第 1 輪逐字不變：新手 第 1–3 位死亡差 ≤1 點`, Math.abs(NV.die13 - BN.die13) <= 0.01 + 1e-9, `${pct(NV.die13)} 對 關 ${pct(BN.die13)}`, 4000);
    }
    for (const [x, b] of [[TH, BT], [NV, BN]]) if (x && b) {
      const w = d => { const p = x.pos.find(o => o.d === d), q0 = b.pos.find(o => o.d === d); return p && q0 && p.win1 != null && q0.win1 != null ? p.win1 - q0.win1 : null; };
      const ds = [1, 2, 3, 4, 5].map(w), mx = Math.max(...ds.filter(v => v != null).map(Math.abs));
      put('L1', `${tag}第 1 輪逐字不變：${LABEL[x.pol]} 第 1–5 位首戰勝率差 ≤1 點`, ds.every(v => v != null) ? mx <= 0.01 + 1e-9 : null, ds.map(v => v == null ? '—' : sg(pt(v))).join('／') + ' 點', 4000);
    }
    if (TH && BT && TH.wcx && BT.wcx) {
      const tk = BT.wcx.k.tickets ? TH.wcx.k.tickets / BT.wcx.k.tickets : null, lx = (W => W.lexpBase + W.lexpRoute), lr = lx(BT.wcx) ? lx(TH.wcx) / lx(BT.wcx) : null;
      put('W5', `${tag}門票、樂歷不被拖慢：會讀的 每趟門票 on÷off ≥0.8、樂歷（基本＋路線，每趟平均） on÷off ≥0.95`, tk != null && lr != null ? tk >= 0.8 - 1e-9 && lr >= 0.95 - 1e-9 : null,
        `門票 ${f2(TH.wcx.k.tickets)} 對 ${f2(BT.wcx.k.tickets)}（${tk == null ? '—' : tk.toFixed(2)}）、樂歷 ${Math.round(lx(TH.wcx))} 對 ${Math.round(lx(BT.wcx))}（${lr == null ? '—' : lr.toFixed(3)}）`, 1000);
    }
  } else refs.push({ id: 'W2', name: `${tag}不變簡單也不太難（W2、L1、W5）`, ok: null, info: `會讀的 到第 50 位 ${TH ? pct(TH.reach[3]) : '—'}；沒給 --lubase（同 n、上場與耐聽都關的 --json）只列` });
  const B2 = okBase(L2BASE, '--l2base');
  if (B2 && TH && B2.thoughtful) {
    if (!(L2BASE.lineup && L2BASE.lineup.lineup && !(L2BASE.lineup.bench > 0)) || !(BENCH > 0)) { console.error('--l2base 要是上場制開著、--bench 0（或沒給）的 --json，這份要 --bench ≥1'); process.exit(2); }
    const d = TH.reach[3] - B2.thoughtful.reach[3];
    put('L2', `${tag}替補是好處、不暴衝：會讀的 到第 50 位 0 ≤ on − off ≤ +3 點（≤0＝改備案：聽膩自動頂上）`, d >= -1e-9 && d <= 0.03 + 1e-9, `${pct(TH.reach[3])} 對 沒替補 ${pct(B2.thoughtful.reach[3])}（${sg(pt(d))} 點）`, 4000);
  }
}
// ---------------- 活店第二階段：切磋（--enc on；SPEC-H §7、§13；engine encOffer／encPolicy／encStart／encFinish） ----------------
//   每一位主線客人推門之前（engine encOffer 判：第 6 位起、一般客人位、每輪最多一次、攤位／領獎／說情／接帖那輪不出）照 --enc-policy 走完一整段：
//   開邀請 → 接（或改天）→ 打（主線同一個出牌腦 play，但策略亂數另一條：同一個 i 主線的決策照舊）→ 收／不收。主線欄位 engine 保證不動（engine.test #34）
//   唱片櫃模式的「已擁有」＝這一趟收進唱片櫃的（新帳號；連玩 20 趟另印參考）
const sparZero = NP => ({ offered: 0, accepted: 0, fights: 0, won: 0, lost: 0, took: 0, cashN: 0, cash: 0, hands: 0, reads: 0, hp: new Float64Array(NP), rp: new Float64Array(NP),
  mr: new Float64Array(NP), ff: new Float64Array(NP), fw: new Float64Array(NP), wf: {}, ww: {}, first5: 0, eliteBoss: 0, multi: 0, byIdx: [0, 0, 0, 0, 0], who: {}, by: { hp: 0, rounds: 0, pile: 0 } });
// 分段（審查修正 p2b：強度要跟著位數走）：切磋勝率對同一段主線一般客人首戰勝率（第 6 位起、一般客人位、第一次打）
const SPAR_SEGS = [[6, 10], [11, 15], [16, 20], [21, 30], [31, 45], [46, 1e9]], SPAR_SEG_MIN = 300, SPAR_SEG_LO = -10, SPAR_SEG_HI = 4;   // 判：該段 ≥300 場，切磋 − 主線 在 −10～+4 點（不比主線難很多、也不比主線好打；+4＝n4000 一段約 400 場的抽樣誤差）
const segName = ([a, b]) => b >= 1e9 ? a + '+' : a + '–' + b;
function sparStep(run, pol, SP, X) {
  for (let g = 0; g < 8; g++) {
    const ch = EN.encPolicy(run, C, { policy: SPAR_POL, owned: X.ownedFn });
    if (!ch) return;
    const r = EN.choose(run, C, ch); ok(r, 'encPolicy', ch);
    const S = run.spar;
    if (ch.type === 'encOpen') {
      SP.offered++; SP.byIdx[(S.pos - 1) % 5]++; SP.who[S.who] = (SP.who[S.who] | 0) + 1;
      if (S.pos <= 5) SP.first5++;
      if (EN.classAt(S.pos) !== 'normal') SP.eliteBoss++;
      X.byRound[S.round] = (X.byRound[S.round] | 0) + 1; if (X.byRound[S.round] > 1) SP.multi++;
    } else if (ch.type === 'encAccept') {
      SP.accepted++;
      const s = EN.encStart(run, C, APEX ? { apex: true } : APEX0 ? { apex: false } : {});
      if (!s) throw new Error('encStart null at ' + run.pos);
      const duel = play(s.duel, pol, X.R, X.mem, s.view), fin = EN.encFinish(run, C, duel, { owned: X.ownedFn });
      if (fin.error) throw new Error('encFinish ' + fin.error);
      const h = duel.stats.hands, rd = duel.log.filter(l => l.why === 'read' || l.why === 'readHonest').length;
      SP.fights++; SP.hands += h; SP.reads += rd; SP.hp[run.pos] += h; SP.rp[run.pos] += rd; SP.by[duel.over.by] = (SP.by[duel.over.by] | 0) + 1;
      if (fin.win) SP.won++; else SP.lost++;
      SP.ff[run.pos]++; if (fin.win) SP.fw[run.pos]++;
      SP.wf[S.who] = (SP.wf[S.who] | 0) + 1; if (fin.win) SP.ww[S.who] = (SP.ww[S.who] | 0) + 1;
    } else if (ch.type === 'encTake') { SP.took++; X.took.push(ch.id); X.owned.add(ch.id); }
    else if (ch.type === 'encSkip') { SP.cashN++; SP.cash += (r.effects.find(e => e.cash) || {}).cash | 0; }
  }
  throw new Error('sparStep runaway at ' + run.pos);
}
const REG_CARDS = new Set(Object.values(C.regulars || {}).flatMap(R => (R && R.enc && R.enc.deck) || []));
function sparStatsOf(SP, A, recs, n) {
  let pos6 = 0, mainH = 0, expRead = 0;
  for (let d = 1; d < A.reached.length; d++) { if (d >= 6) pos6 += A.reached[d]; mainH += A.hands[d]; if (SP.hp[d] && A.hands[d]) expRead += SP.hp[d] * SP.mr[d] / A.hands[d]; }
  const r = (a, b) => (b ? a / b : null), earned = recs.reduce((s, x) => s + x.earned, 0);
  // 連玩 20 趟（只印）：同一格相鄰 20 趟收進唱片櫃的聯集（不同的幾張、其中熟客牌）——唱片櫃模式下一趟「從唱片櫃挑種子」多幾個選擇
  const blocks = []; for (let k = 0; k + 20 <= recs.length; k += 20) { const u = new Set(); for (const x of recs.slice(k, k + 20)) for (const id of x.sparTook || []) u.add(id); blocks.push(u); }
  const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
  const seg = SPAR_SEGS.map(([a, b]) => { let f = 0, w = 0, mf = 0, mw = 0;
    for (let d = a; d <= Math.min(b, A.att1.length - 1); d++) { f += SP.ff[d]; w += SP.fw[d]; if (EN.classAt(d) === 'normal') { mf += A.att1[d]; mw += A.win1[d]; } }
    return { seg: segName([a, b]), n: f, win: f ? w / f : null, mainN: mf, main: mf ? mw / mf : null }; });
  return { offered: SP.offered / n, seg, byWho: Object.fromEntries(Object.keys(SP.wf).map(k => [k, { n: SP.wf[k], win: (SP.ww[k] | 0) / SP.wf[k] }])), offers: SP.offered, pos6, per10: pos6 ? 10 * SP.offered / pos6 : null, accept: r(SP.accepted, SP.offered), fights: SP.fights, win: r(SP.won, SP.fights),
    hands: r(SP.hands, SP.fights), took: SP.took / n, cashN: SP.cashN / n, cash: SP.cash / n, readHand: r(SP.reads, SP.hands), mainReadHand: r(expRead, SP.hands),
    readRatio: expRead > 0 ? (SP.reads / SP.hands) / (expRead / SP.hands) : null, handShare: r(SP.hands, mainH), incomeShare: r(SP.cash, earned),
    first5: SP.first5, eliteBoss: SP.eliteBoss, multi: SP.multi, byIdx: SP.byIdx.slice(), who: Object.fromEntries(Object.keys(SP.who).map(k => [k, SP.who[k] / Math.max(1, SP.offered)])),
    by: { hp: r(SP.by.hp, SP.fights), rounds: r(SP.by.rounds, SP.fights), pile: r(SP.by.pile, SP.fights) },
    trips20: blocks.length ? { blocks: blocks.length, cards: mean(blocks.map(u => u.size)), regular: mean(blocks.map(u => [...u].filter(id => REG_CARDS.has(id)).length)) } : null };
}
function printSpar(rows) {
  const X = EN.sparCfg(C), f1 = x => x == null ? '—' : x.toFixed(1), f0 = x => x == null ? '—' : Math.round(x).toLocaleString('en');
  const tAdd = EN.sparTierAt ? EN.sparTierAt(X, TIER) : 0;   // 合併審查 F2：試煉第 k 階、第 tierFrom 位起再多幾位（encounter.tierAdd；第 0 階 0＝這行字跟以前一樣）
  const addTx = (Array.isArray(X.posAdd) ? '照位數走 ' + X.posAdd.map(k => '第 ' + k[0] + ' 位 +' + k[1]).join('、') : '＋' + X.posAdd) + (tAdd ? '、試煉第 ' + TIER + ' 階第 ' + X.tierFrom + ' 位起再 ' + (tAdd > 0 ? '+' : '') + tAdd : '');
  console.log(`\n### 切磋（活店第二階段；--enc on、--enc-policy ${SPAR_POL}、${SPAR_REW === 'bag' ? '包包' : '唱片櫃'}模式；第 ${X.from} 位起、每輪 ${X.p}、一般客人位、短局 ${X.short}、等效位數${addTx}（熟客出自己 7 張、星數照${X.deckAt === 'pos' ? '第幾位' : X.deckAt === 'base' ? ' pos＋off' : '等效位數'}補）${X.ace ? '、帶王牌' : ''}；每趟平均）\n`);
  console.log('| 策略 | 流程 | 邀請／趟（每 10 位，第 6 位起） | 接受率 | 打 | 勝率 | 一場幾手（KO／比聲望條） | 收牌／拿錢（每趟） | 錢／趟（占總收入） | 被讀／手（主線同位數；比） | 切磋手數÷主線手數 | 第 1–5 位／菁英藏家／一輪兩次 | 連玩 20 趟收進唱片櫃（熟客牌） |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of rows) { const s = x.spar; if (!s) continue;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${f2(s.offered)}（${f2(s.per10)}） | ${pct(s.accept)} | ${s.fights} | **${pct(s.win)}** | ${f2(s.hands)}（${p0(s.by.hp)}／${p0(s.by.rounds)}） | ${f2(s.took)}／${f2(s.cashN)} | $${f0(s.cash)}（${pct(s.incomeShare)}） | ${f2(s.readHand)}（${f2(s.mainReadHand)}；${f2(s.readRatio)}） | ${pct(s.handShare)} | ${s.first5}／${s.eliteBoss}／${s.multi} | ${s.trips20 ? f1(s.trips20.cards) + '（' + f1(s.trips20.regular) + '）' : '—'} |`); }
  console.log(`\n分段：切磋勝率（場）／主線同段一般客人首戰勝率；差＝切磋 − 主線（LS5 分段判 ${SPAR_SEG_LO}～+${SPAR_SEG_HI} 點、該段 ≥${SPAR_SEG_MIN} 場）\n`);
  console.log('| 策略 | 流程 | ' + SPAR_SEGS.map(segName).map(x => '第 ' + x + ' 位').join(' | ') + ' |');
  console.log('|---|---|' + SPAR_SEGS.map(() => '---').join('|') + '|');
  for (const x of rows) { const s = x.spar; if (!s || !s.seg) continue;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ` + s.seg.map(g => g.n ? `${pct(g.win)}（${g.n}）／${pct(g.main)}；${(g.win - g.main >= 0 ? '+' : '') + (100 * (g.win - g.main)).toFixed(1)}` : '—').join(' | ') + ' |'); }
  const RG = Object.keys(C.regulars || {}).slice().sort((a, b) => ((C.regulars[a].enc || {}).off | 0) - ((C.regulars[b].enc || {}).off | 0));
  console.log('\n個性（off 小→大＝勝率應該越來越低）：' + rows.filter(x => x.spar && x.spar.byWho).map(x => (LABEL[x.pol] || x.pol) + ' ' +
    RG.map(k => (C.regulars[k].name || k) + '（' + ((C.regulars[k].enc || {}).off | 0) + '）' + (x.spar.byWho[k] ? pct(x.spar.byWho[k].win) : '—')).join('、')).join('；'));
  const g = rows.find(x => x.spar && x.pol === 'thoughtful') || rows.find(x => x.spar);
  if (g) console.log(`\n出在一般客人位 第 1／2／3 位（idx 0／1／2）：${g.spar.byIdx.slice(0, 3).join('／')}；誰來（${LABEL[g.pol] || g.pol}・${g.flow}）：` +
    Object.keys(C.regulars || {}).map(k => (C.regulars[k].name || k) + ' ' + pct(g.spar.who[k] || 0)).join('、'));
}
// LS 門檻（SPEC-H §13；用 --enc-policy smart 判＝對主線最有利的那支；always／never 只印）。LS1–LS3 要 --encbase（同 n、同旗標、--enc off 的 JSON：配對比較，同一批種子），
//   n ≥ 4000 才判、更小只列參考；LS4 錢中位要 --encbase；LS5／LS6 該策略打 ≥200 場才判；LS7 只在 always 判；LS8 計數
function sparChecks(G, tag) {
  if (!G) return;
  const L_N = 4000, judge = SPAR_POL === 'smart', who = `${tag}切磋（${SPAR_REW === 'bag' ? '包包' : '唱片櫃'}模式、${SPAR_POL}）`;
  const put = (id, name, okv, info, big) => { if (judge && (!big || N >= L_N)) check(id, name, okv, info); else refs.push({ id, name, ok: okv, info: info + (judge ? `；n ${N} < ${L_N} 只列參考（判 ${id} 用 --n ${L_N}）` : `；--enc-policy ${SPAR_POL} 只列（門檻用 smart 判）`) + (okv ? '［在門檻內］' : '［不在門檻內］') }); };
  const B = ENCBASE && ENCBASE.runs && ENCBASE.runs[GATE], TH = G.thoughtful, HR = G.humanRead, NV = G.novice, sg = x => (x >= 0 ? '+' : '') + x;
  const noBase = (id, name, info) => refs.push({ id, name, ok: null, info: info + '；沒給 --encbase（同 n、同旗標、--enc off 的 --json）只列' });
  if (TH) { const n1 = `${who} LS1 不放水：會讀的 到第 50 位 on − off ≤ +1 點`; if (B && B.thoughtful) { const d = TH.reach[3] - B.thoughtful.reach[3]; put('LS1', n1, d <= 0.01 + 1e-9, `${pct(TH.reach[3])} 對 ${pct(B.thoughtful.reach[3])}（${sg(pt(d))} 點）`, true); } else noBase('LS1', n1, pct(TH.reach[3])); }
  if (HR) { const n2 = `${who} LS2 一般玩家 深度中位 on − off ≤ +1 位`; if (B && B.humanRead) { const d = HR.median - B.humanRead.median; put('LS2', n2, d <= 1, `${HR.median} 對 ${B.humanRead.median}（${sg(d)} 位）`, true); } else noBase('LS2', n2, '中位 ' + HR.median); }
  if (NV) { const n3 = `${who} LS3 新手 到第 10 位 on − off ≤ +1 點`; if (B && B.novice) { const d = NV.reach[1] - B.novice.reach[1]; put('LS3', n3, d <= 0.01 + 1e-9, `${pct(NV.reach[1])} 對 ${pct(B.novice.reach[1])}（${sg(pt(d))} 點）`, true); } else noBase('LS3', n3, pct(NV.reach[1])); }
  if (TH && TH.wcx) { const n4 = `${who} LS4 錢：會讀的 每輪開頭的錢中位 on ≤ off × 1.05`; const bm = B && B.thoughtful && B.thoughtful.wcx ? B.thoughtful.wcx.rmMed : null;
    if (bm != null) put('LS4', n4, TH.wcx.rmMed <= bm * 1.05 + 1e-9, `$${Math.round(TH.wcx.rmMed).toLocaleString('en')} 對 $${Math.round(bm).toLocaleString('en')}（×${(TH.wcx.rmMed / bm).toFixed(3)}）`); else noBase('LS4', n4, '$' + Math.round(TH.wcx.rmMed).toLocaleString('en')); }
  { const xs = Object.values(G).filter(x => x.spar && x.spar.incomeShare != null), mx = xs.reduce((m, x) => x.spar.incomeShare > m.v ? { v: x.spar.incomeShare, p: x.pol } : m, { v: 0, p: null });
    if (xs.length) put('LS4', `${who} LS4 切磋收入 ≤ 總收入 5%（每支策略）`, mx.v <= 0.05 + 1e-9, `最多 ${pct(mx.v)}（${LABEL[mx.p] || mx.p || '—'}）`); }
  const enough = x => x && x.spar && x.spar.fights >= 200;
  if (enough(TH)) put('LS5', `${who} LS5 是真的對決：會讀的 勝率 75–95%`, TH.spar.win >= 0.75 - 1e-9 && TH.spar.win <= 0.95 + 1e-9, `${pct(TH.spar.win)}（${TH.spar.fights} 場）`);
  else if (TH) refs.push({ id: 'LS5', name: `${who} LS5 會讀的 勝率 75–95%`, ok: null, info: `只打 ${TH.spar ? TH.spar.fights : 0} 場（<200），不判` });
  if (enough(NV)) put('LS5', `${who} LS5 是真的對決：新手 勝率 45–80%`, NV.spar.win >= 0.45 - 1e-9 && NV.spar.win <= 0.80 + 1e-9, `${pct(NV.spar.win)}（${NV.spar.fights} 場）`);
  else if (NV) refs.push({ id: 'LS5', name: `${who} LS5 新手 勝率 45–80%`, ok: null, info: `只打 ${NV.spar ? NV.spar.fights : 0} 場（<200），不判` });
  // LS5 分段（審查修正 p2b）：每一段切磋勝率 − 主線同段一般客人首戰勝率 在 SPAR_SEG_LO～SPAR_SEG_HI 點（不比主線難太多、也不比主線好打）；該段 ≥SPAR_SEG_MIN 場才判
  for (const x of [TH, NV, HR]) { if (!x || !x.spar || !x.spar.seg) continue;
    const gs = x.spar.seg.filter(g => g.n >= SPAR_SEG_MIN && g.main != null), bad = gs.filter(g => !(100 * (g.win - g.main) >= SPAR_SEG_LO - 1e-9 && 100 * (g.win - g.main) <= SPAR_SEG_HI + 1e-9));
    if (gs.length) put('LS5', `${who} LS5 分段：${LABEL[x.pol]} 每段切磋勝率 − 主線同段一般客人首戰 在 ${SPAR_SEG_LO}～+${SPAR_SEG_HI} 點（≥${SPAR_SEG_MIN} 場的段）`, !bad.length,
      gs.map(g => `第 ${g.seg} 位 ${pct(g.win)}／${pct(g.main)}（${(g.win - g.main >= 0 ? '+' : '') + (100 * (g.win - g.main)).toFixed(1)}）`).join('、'), true); }
  if (SPAR_REW === 'bag' && enough(TH)) {
    put('LS5', `${who} LS5 包包模式：會讀的 勝率 ≤90%`, TH.spar.win <= 0.90 + 1e-9, pct(TH.spar.win));
    put('LS5', `${who} LS5 包包模式：會讀的 被讀次數／手 ≥ 主線同位數的 70%`, TH.spar.readRatio != null && TH.spar.readRatio >= 0.70 - 1e-9, `${f2(TH.spar.readHand)} 對 ${f2(TH.spar.mainReadHand)}（${f2(TH.spar.readRatio)} 倍）`);
  }
  for (const x of [TH, NV, HR]) if (enough(x)) put('LS6', `${who} LS6 短局：${LABEL[x.pol]} 切磋平均 1.8–3.5 手`, x.spar.hands >= 1.8 - 1e-9 && x.spar.hands <= 3.5 + 1e-9, `${f2(x.spar.hands)} 手（主線 ${f2(x.hands)}）`);
  { const xs = Object.values(G).filter(x => x.spar && x.spar.handShare != null), mx = xs.reduce((m, x) => Math.max(m, x.spar.handShare), 0);
    const n7 = `${who} LS7 時間：切磋手數 ÷ 主線手數 ≤ 10%（always）`;
    if (xs.length) { if (SPAR_POL === 'always') check('LS7', n7, mx <= 0.10 + 1e-9, `最多 ${pct(mx)}`); else refs.push({ id: 'LS7', name: n7, ok: mx <= 0.10 + 1e-9, info: `最多 ${pct(mx)}；--enc-policy ${SPAR_POL} 只列（判 LS7 用 always）` }); } }
  { const xs = Object.values(G).filter(x => x.spar), off = xs.reduce((s, x) => s + x.spar.offers, 0), p6 = xs.reduce((s, x) => s + x.spar.pos6, 0);
    const per10 = p6 ? 10 * off / p6 : null, bad = xs.reduce((s, x) => s + x.spar.first5 + x.spar.eliteBoss + x.spar.multi, 0);
    if (xs.length) check('LS8', `${who} LS8 次數：每 10 位邀請 0.8–1.1（第 6 位起）；第 1–5 位、菁英、藏家位 0；每輪 ≤1`, per10 != null && per10 >= 0.8 - 1e-9 && per10 <= 1.1 + 1e-9 && bad === 0,
      `${f2(per10)}（${off} 次／${Math.round(p6)} 位）；第 1–5 位 ${xs.reduce((s, x) => s + x.spar.first5, 0)}、菁英藏家 ${xs.reduce((s, x) => s + x.spar.eliteBoss, 0)}、一輪兩次 ${xs.reduce((s, x) => s + x.spar.multi, 0)}`); }
  if (HR && HR.spar) refs.push({ id: '切磋', name: `${who} 一般玩家每趟邀請平均（應 ≥1.5，玩家才看得到這個功能）`, ok: HR.spar.offered >= 1.5 - 1e-9, info: f2(HR.spar.offered) });
}

// 一檔貨表的數字：完整一輪（5 位都走到）看到幾張不同的（全部／FEATURE；第 1 輪、第 2 輪起分開）、每位架上幾張、剋下一位主屬性那軸 ≥4 星幾張（中位／最小／0 張的比例；
//   全部、第 1 輪、--browse 時打開的那幾箱）、每趟從架上買幾張（唱片／其中 FEATURE）、架上稀有度（每格）
function lotStats(L, n) {
  const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
  const dist = a => a.length ? { median: q(a, 0.5), min: a.reduce((m, x) => Math.min(m, x), Infinity), zero: a.filter(x => x === 0).length / a.length, mean: mean(a), n: a.length } : null;
  const full = L.rounds.filter(r => r.guests === 5), f1 = full.filter(r => r.no === 1), f2 = full.filter(r => r.no > 1);
  const rt = SHELF_RAR.reduce((s, r) => s + L.rar[r], 0);
  return { rounds: L.rounds.length, fullRounds: full.length, seen: mean(full.map(r => r.seen)), seen1: mean(f1.map(r => r.seen)), seen2: mean(f2.map(r => r.seen)),
    seenF: mean(full.map(r => r.seenF)), seenF1: mean(f1.map(r => r.seenF)), seenF2: mean(f2.map(r => r.seenF)),
    shelf: mean(L.shelf), good: dist(L.good), good1: dist(L.good1), ...(L.goodOpen.length ? { goodOpen: dist(L.goodOpen) } : {}),
    bag10: mean(L.bag10), bag20: mean(L.bag20), buy: L.buy / n, buyF: L.buyF / n, rar: Object.fromEntries(SHELF_RAR.map(r => [r, rt ? L.rar[r] / rt : null])) };
}
// 想要清單表：第 1 檔（策展池）／第 2 檔起（全卡池）分開；每檔進來幾張、每張每檔進來機率（÷N＝清單全部；÷合規＝那一檔來源裡擲得到的）
function wantStats(W, n) {
  const one = x => ({ lots: x.lots, perLot: x.lots ? x.in / x.lots : null, perCard: x.lots ? x.in / (x.lots * WANT_N) : null, eligPerLot: x.lots ? x.elig / x.lots : null, perElig: x.elig ? x.inElig / x.elig : null });
  return { N: WANT_N, l1: one(W.l1), l2: one(W.l2), onShelf: W.onShelf / n, bought: W.bought / n };
}

// 第 C 波統計（每趟平均；SPEC-C §7.3）：run.stats.c 各計數、錢的入出（income／spend 分項）、樂歷記帳（基本＝engine lexpBase：15×實際打過的位數＋8×最多連贏）、
//   每輪開頭的錢（攤位之前）、每種站出現→被選、踢館帖那輪首戰 vs 平常（第 31 位起）、新認識（路上的盤＋客人掉落）
const WC_KEYS = ['loot', 'lootTake', 'lootSkip', 'lootRelic', 'gold', 'goldTake', 'packet', 'packetCash', 'packetLexp', 'chest', 'chestTake', 'chestRelic', 'chestSkip', 'chestGold', 'chestApex', 'chestGoldTake',
  'sess', 'cpSess', 'leave', 'snackHp', 'tickets', 'digTake', 'digSkip', 'rerolls', 'tradeBuy', 'gearBuy', 'marketBuy', 'bags', 'consign', 'consignGot', 'dareOffer', 'dareAccept', 'dareTough', 'dareTank', 'dareWon', 'safety', 'r15', 'r15d'];
const WC_KINDS = ['dig', 'trade', 'gear', 'snack', 'gig', 'promo', 'fortune', 'consign', 'home', 'dare', 'warehouse'];
function wcStatsOf(recs, CW, n) {
  const avg = f => recs.reduce((s, r) => s + (f(r) || 0), 0) / n;
  const sumK = f => { const o = {}; for (const r of recs) { const x = f(r) || {}; for (const k of Object.keys(x)) if (typeof x[k] === 'number') o[k] = (o[k] || 0) + x[k]; } for (const k of Object.keys(o)) o[k] /= n; return o; };
  const W = r => r.wc || {};
  const lexpAll = sumK(r => r.lexp), base = lexpAll.base || 0, lexp = Object.assign({}, lexpAll); delete lexp.base;
  const lexpRoute = Object.values(lexp).reduce((s, x) => s + x, 0);
  const rmAll = recs.flatMap(r => r.rm.map(x => x.m)), rmMed = rmAll.length ? q(rmAll, 0.5) : null;
  const rmMean = rmAll.length ? rmAll.reduce((s, x) => s + x, 0) / rmAll.length : null;
  const off = sumK(r => W(r).offered), pk = sumK(r => W(r).picked);
  const pick = {}; for (const k of Object.keys(off)) pick[k] = { offered: off[k] * n, picked: (pk[k] || 0) * n, rate: off[k] ? (pk[k] || 0) / off[k] : null };
  const k = {}; for (const x of WC_KEYS) k[x] = avg(r => W(r)[x]);
  const earned = avg(r => r.earned), spent = avg(r => r.spent);
  return { k, spend: sumK(r => W(r).spend), income: sumK(r => W(r).income), lexp, lexpRoute, lexpBase: base, gigShare: base ? (lexp.gig || 0) / base : null, routeShare: base ? lexpRoute / base : null,
    rmMed, rmMean, pick, dare: CW ? { f: CW.dare.f, w1: CW.dare.f ? CW.dare.w / CW.dare.f : null, pf: CW.plain.f, pw1: CW.plain.f ? CW.plain.w / CW.plain.f : null } : null,
    dareRate: pick.dare && pick.dare.picked ? (k.dareAccept * n) / pick.dare.picked : null,
    r15dup: k.r15 ? k.r15d / k.r15 : null, known: avg(r => r.road + r.drops), spentShare: earned ? spent / earned : null };
}
// ---------------- 第 I 波 I-3a 市集（--market on；SPEC-I §6.7 M3、K1′；engine run.stats.c.mk） ----------------
const MK_KINDS = ['dig', 'fortune', 'snack', 'gear', 'trade', 'gig', 'promo', 'consign', 'home', 'warehouse', 'market'].concat(NS_ON ? ['doctor'] : []);   // 扣時段的攤（K1′ 看這些；I-3b 唱片醫生 newStalls 開著才列）
const MK_FREE = ['studio', 'dare', 'consignGet'];
function mkStatsOf(recs, n) {
  const M = r => (r.wc && r.wc.mk) || null, has = recs.filter(M);
  const sum = f => has.reduce((t, r) => t + (f(M(r)) || 0), 0);
  const sess = sum(x => x.sess), slots = sum(x => x.slots), used = sum(x => x.used), leftSum = sum(x => x.leftSum), leftAny = sum(x => x.leftAny);
  const kinds = {}, all = MK_KINDS.concat(MK_FREE);
  for (const k of all) { const o = sum(x => x.offered[k]), w = sum(x => x.went[k]), f1 = sum(x => x.first[k]); if (o) kinds[k] = { offered: o, went: w, first: f1, rate: w / o, firstRate: f1 / o }; }
  return { sess: sess / n, slotsPer: sess ? slots / sess : null, usedPer: sess ? used / sess : null, leftPer: sess ? leftSum / sess : null, leftShare: sess ? leftAny / sess : null,
    flips: [0, 1, 2].map(i => sum(x => (x.flips || [])[i]) / n), omen: sum(x => x.omen) / n, tea: sum(x => x.tea) / n, teaHp: sum(x => x.teaHp) / n,
    demo: sum(x => x.demo) / n, trial: sum(x => x.trial) / n, back: sum(x => x.back) / n, kinds };
}
const mkZh = k => (C.waveC && C.waveC.fairStations && C.waveC.fairStations[k]) || (C.waveC && C.waveC.stations && C.waveC.stations[k]) || k;
function printMk(rows) {
  const F = EN.fairCfg(C);
  console.log(`\n### 第 I 波 I-3a 市集（每輪 ${F.slots} 個時段、中繼點 ${F.relaySlots}；一般輪 ${F.tiles} 攤；收攤每個時段 $${F.slotCash}${COPT_SET ? '；cPolicy ' + JSON.stringify(COPT) : ''}）\n`);
  console.log('| 策略 | 流程 | 市集 次／趟 | 每輪 時段／用掉／收攤剩（M3：2.0–2.8）／收攤還有剩的輪（M3：≥15%） | 算命 翻第 1／2／3 張（每趟）；凶籤 | 冬瓜茶 杯／回聲望 | 錄音室 demo／試錄 | 進了又退出 |');
  console.log('|---|---|---|---|---|---|---|---|');
  for (const x of rows) { const m = x.mk; if (!m) continue;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${f2(m.sess)} | ${f2(m.slotsPer)}／**${f2(m.usedPer)}**／${f2(m.leftPer)}／**${pct(m.leftShare)}** | ${f2(m.flips[0])}／${f2(m.flips[1])}／${f2(m.flips[2])}；${f2(m.omen)} | ${f2(m.tea)}／${f2(m.teaHp)} | ${f2(m.demo)}／${f2(m.trial)} | ${f2(m.back)} |`); }
  const ks = MK_KINDS.concat(MK_FREE);
  console.log('\n| 策略 | 流程 | 每種攤：出現（每趟）→ 被去（K1′ 15–85%）／排第一個去（K1′ ≤60%） ' + ks.map(mkZh).join('／') + ' |');
  console.log('|---|---|---|');
  for (const x of rows) { const m = x.mk; if (!m) continue;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ` + ks.map(k => { const K = m.kinds[k]; return K ? f2(K.offered / x.n) + '→' + pct(K.rate) + (MK_FREE.includes(k) ? '' : '／' + pct(K.firstRate)) : '—'; }).join('／') + ' |'); }
}
function mkChecks(G, tag) {
  const TH = G && G.thoughtful, m = TH && TH.mk; if (!m) return;
  const put = (id, name, okv, info, nMin) => { if (!COPT_SET && !FROM && N >= nMin && okv != null) check(id, name, okv, info); else refs.push({ id, name, ok: okv, info: info + (COPT_SET || FROM ? '；有 --copt／--from 只列' : N < nMin ? `；n ${N} < ${nMin} 只列參考（判 ${id} 用 --n ${nMin}）` : '') + (okv == null ? '' : okv ? '［在門檻內］' : '［不在門檻內］') }); };
  put('M3', `${tag}時段有取捨：會讀的 每輪平均用掉 2.0–2.8 個時段、收攤時還有剩的輪 ≥15%`, m.usedPer >= 2.0 - 1e-9 && m.usedPer <= 2.8 + 1e-9 && m.leftShare >= 0.15 - 1e-9, `用掉 ${f2(m.usedPer)}／${f2(m.slotsPer)}、還有剩 ${pct(m.leftShare)}`, 1000);
  const judged = MK_KINDS.filter(k => m.kinds[k] && m.kinds[k].offered >= 50), few = MK_KINDS.filter(k => !m.kinds[k] || m.kinds[k].offered < 50);
  const bad = judged.filter(k => !(m.kinds[k].rate >= 0.15 - 1e-9 && m.kinds[k].rate <= 0.85 + 1e-9 && m.kinds[k].firstRate <= 0.60 + 1e-9));
  put('K1′', `${tag}每種攤出現時被去 15–85%、排第一個去 ≤60%（會讀的）`, judged.length ? !bad.length : null,
    judged.map(k => mkZh(k) + ' ' + p0(m.kinds[k].rate) + '／' + p0(m.kinds[k].firstRate)).join('、') + (bad.length ? '（沒過：' + bad.map(mkZh).join('、') + '）' : '') + (few.length ? '；出現 <50 次只列：' + few.map(mkZh).join('、') : '') +
    '；唱盤、公關片、演唱會、黑膠特賣、算命在 fairValue 是常數＝去不去看 slotMin、誰排第一看 whim（修正棒審查：whim 0 時演唱會 96／61%），這幾攤的 K1′ 量的是策略參數', 1000);
}
// ---------------- 第 I 波 I-3b 市集新攤（--newstalls on；SPEC-I §6.7 M2、M4；engine run.stats.c.mk.ns） ----------------
//   唱片醫生（出現→去過、洗幾次／洗掉幾層、壓幾張、壓哪一軸）、飲料攤（出現→冬瓜茶／熱美式／高粱各點幾次＝M4）、小物攤（出現→轉過＝M4、第 1／2 轉、六格各幾次、轉到配件）、
//   喝著熱美式／高粱打的場、高粱第一次被剋多扣幾次、第 30 位上場五張平均主打軸星（原卡／重壓後／再算聽膩；M2）、每趟壓幾張
function nsStatsOf(recs, n) {
  const M = r => (r.wc && r.wc.mk) || null, has = recs.filter(M), sum = f => has.reduce((t, r) => t + (f(M(r)) || 0), 0), Nn = r => (M(r) && M(r).ns) || null;
  const nsum = f => recs.reduce((t, r) => t + (Nn(r) ? (f(Nn(r)) || 0) : 0), 0);
  const off = k => sum(x => x.offered[k]), went = k => sum(x => x.went[k]);
  const s30 = recs.map(r => r.nsx && r.nsx.s30).filter(Boolean), av = f => s30.length ? s30.reduce((t, x) => t + f(x), 0) / s30.length : null;
  const cells = {}; for (const c of EN.GACHA_CELLS) cells[c] = nsum(x => (x.cells || {})[c]) / n;
  return { doctor: { offered: off('doctor'), went: went('doctor'), rate: off('doctor') ? went('doctor') / off('doctor') : null, wash: nsum(x => x.wash) / n, washN: nsum(x => x.washN) / n,
      press: nsum(x => x.press) / n, pressAx: { c: nsum(x => x.pressAx && x.pressAx.c) / n, o: nsum(x => x.pressAx && x.pressAx.o) / n, h: nsum(x => x.pressAx && x.pressAx.h) / n } },
    snack: { offered: off('snack'), went: went('snack'), tea: nsum(x => x.drink && x.drink.tea), coffee: nsum(x => x.drink && x.drink.coffee), sorghum: nsum(x => x.drink && x.drink.sorghum),
      offer: { tea: nsum(x => x.offer && x.offer.tea), coffee: nsum(x => x.offer && x.offer.coffee), sorghum: nsum(x => x.offer && x.offer.sorghum) } },   // offer＝那一杯有擺的次數（熱美式／高粱第一個市集不擺）
    gear: { offered: off('gear'), went: went('gear'), spun: nsum(x => x.gearSpin), spins: [0, 1].map(i => nsum(x => (x.spins || [])[i]) / n), cells, relic: nsum(x => x.relic) / n },
    fights: { coffee: recs.reduce((t, r) => t + ((r.nsx && r.nsx.df.coffee) || 0), 0) / n, sorghum: recs.reduce((t, r) => t + ((r.nsx && r.nsx.df.sorghum) || 0), 0) / n, pen: recs.reduce((t, r) => t + ((r.nsx && r.nsx.pen) || 0), 0) / n },
    s30: { runs: s30.length, base: av(x => x.base), plus: av(x => x.plus), eff: av(x => x.eff), pressed: av(x => x.pressed) }, pressRun: recs.reduce((t, r) => t + ((r.nsx && r.nsx.pressN) || 0), 0) / n };
}
const rateOf = (a, b) => b ? a / b : null;
function printNs(rows) {
  const F = EN.fairCfg(C), D = F.doctor || {}, DR = F.drinks || {}, G = F.gacha || {}, cf = DR.coffee || {}, sg = DR.sorghum || {};
  console.log('\n### 第 I 波 I-3b 市集新攤（唱片醫生 洗 $' + D.wash + '／重壓 $' + D.press + '（每趟 ' + D.pressMax + ' 張、一次 ' + D.acts + ' 個動作、第 ' + D.from + ' 個市集起、權重 ' + D.w + '）；熱美式 底氣 +' + cf.def + '×' + cf.n + ' 位 $' + cf.price +
    '、高粱 品味 +' + sg.atk + '×' + sg.n + ' 位、第一次被剋多扣 ' + sg.pen + ' $' + sg.price + '；轉蛋 ' + JSON.stringify(G.price) + (COPT_SET ? '；cPolicy ' + JSON.stringify(COPT) : '') + '）\n');
  console.log('| 策略 | 流程 | 唱片醫生 出現→去過 | 洗（次／層）／壓（張；經／冷／硬） | 飲料攤 出現→去過；冬瓜茶／熱美式／高粱（那杯有擺時被點，M4 15–85%） | 小物攤 出現→去過；轉過（M4 15–85%）；第 1／2 轉；轉到配件 | 喝著熱美式／高粱打的場；高粱多扣 | 第 30 位上場五張主打軸星 原卡／重壓後／再算聽膩（壓過幾張） | 每趟壓幾張 |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const x of rows) { const m = x.ns; if (!m) continue; const d = m.doctor, sn = m.snack, g = m.gear;
    console.log('| ' + (LABEL[x.pol] || x.pol) + ' | ' + x.flow + ' | ' + f2(d.offered / x.n) + '→' + pct(d.rate) + ' | ' + f2(d.wash) + '／' + f2(d.washN) + '；' + f2(d.press) + '（' + f2(d.pressAx.c) + '／' + f2(d.pressAx.o) + '／' + f2(d.pressAx.h) + '） | ' +
      f2(sn.offered / x.n) + '→' + pct(rateOf(sn.went, sn.offered)) + '；' + ['tea', 'coffee', 'sorghum'].map(k => pct(rateOf(sn[k], sn.offer && sn.offer[k] ? sn.offer[k] : sn.offered))).join('／') + ' | ' +
      f2(g.offered / x.n) + '→' + pct(rateOf(g.went, g.offered)) + '；' + pct(rateOf(g.spun, g.offered)) + '；' + f2(g.spins[0]) + '／' + f2(g.spins[1]) + '；' + f2(g.relic) + ' | ' +
      f2(m.fights.coffee) + '／' + f2(m.fights.sorghum) + '；' + f2(m.fights.pen) + ' | ' + (m.s30.runs ? f2(m.s30.base) + '／' + f2(m.s30.plus) + '／' + f2(m.s30.eff) + '（' + f2(m.s30.pressed) + '）' : '—') + ' | ' + f2(m.pressRun) + ' |'); }
  console.log('\n| 策略 | 流程 | 轉蛋六格（每趟）' + EN.GACHA_CELLS.join('／') + ' |');
  console.log('|---|---|---|');
  for (const x of rows) { const m = x.ns; if (!m) continue; console.log('| ' + (LABEL[x.pol] || x.pol) + ' | ' + x.flow + ' | ' + EN.GACHA_CELLS.map(c => f2(m.gear.cells[c])).join('／') + ' |'); }
}
function nsChecks(G, tag) {
  const TH = G && G.thoughtful, m = TH && TH.ns; if (!m) return;
  const put = (id, name, okv, info, nMin, copt) => { if ((copt || !COPT_SET) && !FROM && N >= nMin && okv != null) check(id, name, okv, info); else refs.push({ id, name, ok: okv, info: info + ((!copt && COPT_SET) || FROM ? '；有 --copt／--from 只列' : N < nMin ? '；n ' + N + ' < ' + nMin + ' 只列參考（判 ' + id + ' 用 --n ' + nMin + '）' : '') + (okv == null ? '' : okv ? '［在門檻內］' : '［不在門檻內］') }); };
  const sn = m.snack, g = m.gear, inR = x => x != null && x >= 0.15 - 1e-9 && x <= 0.85 + 1e-9;
  const dr = ['tea', 'coffee', 'sorghum'].map(k => [k, rateOf(sn[k], sn.offer && sn.offer[k] ? sn.offer[k] : sn.offered)]), gs = rateOf(g.spun, g.offered), ZH = { tea: '冬瓜茶', coffee: '熱美式', sorghum: '高粱' };
  put('M4', tag + '飲料、轉蛋不是必選：會讀的 每種飲料「出現時被點」、轉蛋「出現時被轉」15–85%', sn.offered && g.offered ? dr.every(x => inR(x[1])) && inR(gs) : null,
    dr.map(([k, v]) => ZH[k] + ' ' + pct(v)).join('、') + '、轉蛋 ' + pct(gs) + '（飲料攤出現 ' + sn.offered + ' 次〔熱美式／高粱有擺 ' + ((sn.offer && sn.offer.coffee) || '—') + ' 次〕、小物攤 ' + g.offered + ' 次）', 1000);
  if (M2BASE) {                                                          // M2：這份＝press always、--m2base＝press never（同 n、同旗標）
    const B = M2BASE.runs && M2BASE.runs[GATE] && M2BASE.runs[GATE].thoughtful;
    if (B) { const d = (TH.reach[3] - B.reach[3]) * 100, se = Math.sqrt(TH.reach[3] * (1 - TH.reach[3]) / TH.n + B.reach[3] * (1 - B.reach[3]) / B.n) * 100, bs = B.ns && B.ns.s30;
      put('M2', tag + '重壓不暴衝：會讀的 到第 50 位 press always − never ≤ +1 點（--copt press always 對 --m2base never）', d <= 1 + 1e-9,
        pct(TH.reach[3]) + ' 對 ' + pct(B.reach[3]) + '（' + (d >= 0 ? '+' : '') + d.toFixed(2) + ' 點，±' + se.toFixed(2) + '）；第 30 位上場五張主打軸星 ' + (m.s30.runs ? f2(m.s30.plus) : '—') + ' 對 ' + (bs && bs.runs ? f2(bs.plus) : '—') + '（原卡 ' + f2(m.s30.base) + '）', 4000, true); }
  }
}
function printWC(rows) {
  const f0 = x => x == null ? '—' : Math.round(x).toLocaleString('en'), f1 = x => x == null ? '—' : x.toFixed(1);
  const w = WCC, on = x => x ? '開' : '關';
  console.log(`\n### 第 C 波（每趟平均；戰利品列 ${on(w.loot.on)}、寶箱 ${on(w.chest.on)}、攤位 ${on(w.stall.on)}、客人補償 ${JSON.stringify(EN.trialCfg(C, TIER).guestHpSteps || [])}${SAFETY ? '、新手保底（--safety）' : ''}${COPT_SET ? '、cPolicy ' + JSON.stringify(COPT) : ''}${RET_RELICS ? '、老玩家 ' + RET_RELICS.join(',') : ''}${FROM ? '、從第 ' + FROM + ' 位開局' : ''}）\n`);
  console.log('| 策略 | 流程 | 賺／花（花掉%） | 每輪開頭的錢 中位／平均 | 花在：門票／唱片(調貨＋市集)／配件／重翻／福袋 | 多的收入：不收／紅包／先不逛／踢館帖／出清 | 樂歷：基本／路線（演唱會／店裡唱盤／公關片／紅包／錄 demo）／占比 演唱會·路線 |');
  console.log('|---|---|---|---|---|---|---|');
  for (const x of rows) { const W = x.wcx; if (!W) continue; const sp = W.spend, inc = W.income, l = W.lexp;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${f0(x.end.earned)}／${f0(x.end.spent)}（${pct(W.spentShare)}） | ${f0(W.rmMed)}／${f0(W.rmMean)} | ${f0(sp.gig)}／${f0((sp.trade || 0) + (sp.market || 0))}／${f0(sp.gear)}／${f0(sp.reroll)}／${f0(sp.bag)} | ${f0(inc.skip)}／${f0(inc.packet)}／${f0(inc.leave)}／${f0(inc.dare)}／${f0(inc.sell)} | ${f0(W.lexpBase)}／${f0(W.lexpRoute)}（${f0(l.gig)}／${f0(l.home)}／${f0(l.promo)}／${f0(l.packet)}／${f0(l.demo)}）／${pct(W.gigShare)}·${pct(W.routeShare)} |`); }
  console.log('\n| 策略 | 流程 | 戰利品列 次／收／不收／配件；金邊 出／收；紅包 錢／樂歷 | 寶箱 次／收／配件／不收；有金邊／鎮店盤格；收金邊 | 攤位 次（中繼點）／先不逛；宵夜回聲望；門票張；挖寶 收／不收／重翻；調貨買／器材買／市集買／福袋；寄賣 放／領 | 踢館帖 出現／接（狠／耐）／撐完；接帖率；接帖那輪首戰 vs 平常（第 31 位起） | 新手保底用 | 路上的盤 第 15 位起 張／重複；新認識 |');
  console.log('|---|---|---|---|---|---|---|---|');
  for (const x of rows) { const W = x.wcx; if (!W) continue; const k = W.k, d = W.dare;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${f1(k.loot)}／${f1(k.lootTake)}／${f1(k.lootSkip)}／${f2(k.lootRelic)}；${f2(k.gold)}／${f2(k.goldTake)}；${f2(k.packetCash)}／${f2(k.packetLexp)} | ${f1(k.chest)}／${f2(k.chestTake)}／${f2(k.chestRelic)}／${f2(k.chestSkip)}；${f2(k.chestGold)}／${f2(k.chestApex)}；${f2(k.chestGoldTake)} | ${f1(k.sess)}（${f2(k.cpSess)}）／${f2(k.leave)}；${f1(k.snackHp)}；${f1(k.tickets)}；${f2(k.digTake)}／${f2(k.digSkip)}／${f2(k.rerolls)}；${f2(k.tradeBuy)}／${f2(k.gearBuy)}／${f2(k.marketBuy)}／${f2(k.bags)}；${f2(k.consign)}／${f2(k.consignGot)} | ${f2(k.dareOffer)}／${f2(k.dareAccept)}（${f2(k.dareTough)}／${f2(k.dareTank)}）／${f2(k.dareWon)}；${pct(W.dareRate)}；${d && d.f ? pct(d.w1) : '—'}（${d ? d.f : 0} 場）vs ${d && d.pf ? pct(d.pw1) : '—'} | ${f2(k.safety)} | ${f1(k.r15)}／${pct(W.r15dup)}；${f1(W.known)} |`); }
  console.log('\n| 策略 | 流程 | 每種站：出現次數（每趟）→被選（%） ' + WC_KINDS.map(k => (C.waveC && C.waveC.stations && C.waveC.stations[k]) || k).join('／') + ' |');
  console.log('|---|---|---|');
  for (const x of rows) { const W = x.wcx; if (!W) continue; const P = W.pick; console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ` + WC_KINDS.map(k => P[k] ? f2(P[k].offered / x.n) + '→' + pct(P[k].rate) : '—').join('／') + ' |'); }
}

// ---------------- S5：序章男子（新包包 7 張＝禮物 4＋特價箱三色各一，沒有配件；你 12 聲望） ----------------
function manFight(pol, i) {
  const run = EN.newRun(C, { seedKey: 'sim5-man-' + i, runNo: 1, ace: TIERS[i % 3] });
  const ch = EN.bargainPolicy(run, C); ok(EN.choose(run, C, ch), 'bargainPick', ch);
  const f = EN.startFight(run, C, {});
  if (f.enemyId !== MAN) throw new Error('prologue guest is ' + f.enemyId);
  return play(f.duel, pol, EN.makeRng(EN.fnv1a32('man|' + pol + '|' + i)), {});
}
function fightCell(fn, n) {
  let w = 0, h = 0;
  for (let i = 0; i < n; i++) { const d = fn(i); if (d.over.win) w++; h += d.stats.hands; }
  return { n, win: w / n, hands: h / n };
}

// ---------------- run ----------------
const checks = [];
const check = (id, name, ok, info) => { checks.push({ id, name, ok: !!ok, info }); };
const refs = [];                                                           // 只列不擋的門檻（樣本不夠判；現在只有 T3，見檔頭）
const T3_N = 4000;
const report = { N, CAP, TIER, FLOWS, GATE, CFG: Object.assign({}, CFG), trial: EN.trialCfg(C, TIER), economy: C.economy, patch: arg('patch', null) };
if (APEX) report.apex = APEX_ACE || 'default';                           // 不開 --apex 時 JSON 跟以前逐字相同（不多 "apex": null）
if (G2_ON) report.gear2 = { reward: C.gear2.reward, gear: C.gear2.gear, rewardTwo: !!C.gear2.rewardTwo, ...(GIVE_RELICS.length ? { give: GIVE_RELICS } : {}) };   // v6 第 4 段（gear2 關＝不多這個鍵）
if (EN.assistCfg(C)) { const S = EN.assistCfg(C); report.assist = { mode: APEX0 ? '7star' : S.trial ? 'trial' : 'ship', list: S.list, winHeal: S.winHeal, gift5: S.gift5, encore: S.encore, aceLv: ACE_LV > 1 ? ACE_LV : 1 }; }   // v6 第 3 段（assist 關＝不多這個鍵）
if (ACE_T) report.ace = ACE_T;
if (UNLOCK) report.unlock = true;                                          // 不開 --unlock 時 JSON 跟以前逐字相同
if (APEX_PARAMS) report.apexParams = APEX_PARAMS;
if (LOT_ON) report.lot = EN.lotCfg(C);                                   // 第 B 波：一檔貨開著才多這些鍵（--lot off 時 JSON 跟一檔貨之前逐字相同）
if (BROWSE < 16) report.browse = BROWSE;
if (SEEDS) report.seeds = Object.assign({}, SEEDS, { example: seedsFor(0) });
if (TALENT) report.talent = TALENT;                                        // 第 D 波（沒給＝JSON 跟以前一樣）
if (FAC) report.fac = { levelEvery: C.factions.levelEvery, fx: Object.fromEntries(TIERS.map(t => [t, C.factions[t].fx])), ...(FACFX ? { facfx: FACFX } : {}), ...(APEX ? { apexSwap: C.factions.apexSwap } : {}), ...(FACTAL_FOR ? { factal: Object.fromEntries(TIERS.map(t => [t, FACTAL_FOR(t)])) } : {}) };   // 第 D 波棒二；棒三 --factal
if (LADDER) report.ladder = LADDER;
if (POSMAX !== 60) report.posmax = POSMAX;
if (I0) report.i0 = I0;
if (WANT_N) report.want = WANT_N;
if (WC_ON) report.waveC = MK_ON ? (NS_ON ? WCC : Object.assign({}, WCC, { stall: Object.assign({}, WCC.stall, { fair: fairOut(WCC.stall.fair) }) })) : Object.assign({}, WCC, { stall: (({ mode, fair, ...rest }) => rest)(WCC.stall) });   // 第 C 波：開著才多這些鍵（--wc off 時 JSON 跟 C 波之前一樣，只差 trial.guestHpSteps）；第 I 波 I-3a 市集關（pick）＝不多 stall.mode／fair
if (MK_ON) report.market = fairOut(EN.fairCfg(C));                         // 第 I 波 I-3a 市集（--market off＝不多這個鍵；I-3b newStalls 關＝不多 I-3b 的鍵）
if (COPT_SET) report.copt = COPT;
if (ENC_ON) report.encore = { aceStar: EN.encCfg(C).aceStar, carry: EN.encCfg(C).carry !== false, aces: EN.encCfg(C).aces, facHeresy: EN.encCfg(C).facHeresy, ...(ENCPOL ? { encpol: true } : {}) };   // 第 I 波（--encore off＝不多這個鍵）
if (SAFETY) report.safety = true;
if (SPAR_ON) report.encounter = { cfg: EN.sparCfg(C), policy: SPAR_POL, reward: SPAR_REW };   // 切磋（--enc off＝不多這個鍵）
if (LUX) report.lineup = { lineup: LU_ON, wear: WR_ON, cfg: EN.luCfg(C), wearCfg: EN.wearCfg(C), ...(LU_FROM != null ? { from: LU_FROM } : {}), ...(BENCH != null ? { bench: BENCH } : {}) };   // 第 I 波 I-2（關著＝不多這個鍵）
if (ENCBASE && !(ENCBASE.N === N && ENCBASE.CAP === CAP && (ENCBASE.TIER | 0) === TIER && !ENCBASE.encounter && !!ENCBASE.fac === FAC && (ENCBASE.apex || null) === (report.apex || null) && !!ENCBASE.safety === SAFETY)) {
  console.error('--encbase 要是同 n、同 cap、同 tier／--fac／--apex／--safety、--enc off 跑出來的 JSON'); process.exit(2);
}
if (FROM) report.from = { n: FROM, relics: FROM_RELICS };
if (RET_REP) report.returning = RET_REP;
if (RET_RELICS) console.log('\n老玩家（--returning）：不打序章、帶 ' + RET_RELICS.join('、') + ' 開局');
if (RET_PREV) console.log('\n老玩家（--returning prev）：每一趟先照新帳號打一趟（不記），再開第二趟（不打序章）、從上一趟的配件挑 ' + RET_K + ' 件帶；下面是第二趟的數字');
if (V7_EFF) report.v7 = { arg: V7_ARG, rules: Object.keys(V7_EFF.rules), impl: EN.V7_IMPL.filter(k => V7_EFF.rules[k]), cfg: V7_EFF };   // v7：有規則生效才多這個鍵（--v7 off＝JSON 跟沒有 v7 之前逐位元相同）
if (V8_EFF) report.v8 = { arg: V8_ARG, rules: Object.keys(V8_EFF.rules), impl: EN.V8_IMPL.filter(k => V8_EFF.rules[k]), cfg: V8_EFF };   // v8：有規則生效才多這個鍵（--v8 off＝JSON 跟沒有 v8 之前逐位元相同）
if (V9_EFF) report.v9 = { arg: V9_ARG, rules: V9_RULES_ON, cfg: V9_EFF };   // v9：有規則生效才多這個鍵（--v9 off＝JSON 跟沒有 v9 之前逐位元相同；T9）
if (TREE_ARG != null) report.tree = { arg: TREE_ARG, of: Object.fromEntries(['hall', 'pearl', 'heresy'].map(t => [t, (TREE_FOR(t) || {})[t] || null])) };   // 天賦樹：--tree 才多這個鍵
if (BOARD) report.board = Object.assign({ board: BOARD }, FAVBOT ? { favbot: FAV_GOAL } : {});   // v9 天賦：--board 才多這個鍵（每格多 talx）
if (V7_STATS) report.v7stats = Object.assign({ bands: V7_BKEY, probes: V7_PROBES, t7: V7_T7POL, src: V7_SRC }, V7_LITE ? { lite: true } : {});
if (V8_STATS) report.v8stats = { bands: V7_BKEY, pol: Object.assign({}, EN._v8Pol) };   // v8 量尺統計（每格 v8x）；pol＝策略的三個數（--v8pol）
if (V7_POLARG || V7_LOOKARG) report.v7pol = { pol: Object.assign({}, EN._v7Pol), look: Object.assign({}, EN._v7Look) };
if (V7_EFF) console.log('\nv7（--v7 ' + (V7_ARG || '照 content') + '）：生效 ' + Object.keys(V7_EFF.rules).join('、') + '；序章那一場照舊規則');
if (V8_EFF) console.log((V7_EFF ? '' : '\n') + 'v8（--v8 ' + (V8_ARG || '照 content') + '）：生效 ' + Object.keys(V8_EFF.rules).join('、') + '；策略照 engine v8 策略（委託、盲選、戰利品同分拿帶籤、整新）');
if (V9_EFF) console.log((V7_EFF || V8_EFF ? '' : '\n') + 'v9（--v9 ' + (V9_ARG || '照 content') + '）：生效 ' + V9_RULES_ON.join('、') + '；序章那一場照現在的規則');
if (BOARD) console.log('\nv9 天賦（--board ' + BOARD_ARG + (FAVBOT ? ' --favbot' : '') + '）：' + (EN.boardLines(C, BOARD).join('；') || JSON.stringify(BOARD)));
if (V8_STATS) console.log('v8 量尺統計寫進 JSON 每格的 v8x（量尺表：node game-lab/dev/v8/build/rulers.mjs <開.json> --off <關.json>）');
if (V7_STATS) console.log((V7_EFF ? '' : '\n') + 'v7 手型統計寫進 JSON 每格的 v7h（量尺表：node game-lab/dev/v7/build/rulers.mjs <json>）');
if (TALENT || LADDER) console.log('\n樂歷（第 D 波）：' + (TALENT ? '主幹 ' + Object.entries(TALENT).map(([k, v]) => k + ' ' + v).join('、') + '（每一趟都帶）' : '') + (TALENT && LADDER ? '；' : '') + (LADDER ? '階梯 ' + JSON.stringify(LADDER) : ''));
if (FROM) console.log('\n中繼點開局（--from ' + FROM + '）：快速選秀（撿盤 ' + EN.draftPlan(C, FROM).k + ' 次二選一、升級 ' + EN.draftPlan(C, FROM).m + ' 次三選一）→ 特價箱 → 從第 ' + FROM + ' 位開打；配件 ' + (FROM_RELICS.join('、') || '無'));
if (SAFETY) console.log('\n新手保底（--safety）：每一趟第 1 位輸了免費重打一次（＝新帳號第一趟；D1／D2 照這個判，T1 只列參考）');
if (DBASE && !(DBASE.N === N && DBASE.CAP === CAP && JSON.stringify(DBASE.returning || null) === JSON.stringify(RET_REP || null) && !DBASE.waveC)) {
  console.error('--dbase 要是同 n、同 cap、同 --returning、--wc off 跑出來的 JSON（這份 n ' + DBASE.N + '、cap ' + DBASE.CAP + '、returning ' + JSON.stringify(DBASE.returning || null) + (DBASE.waveC ? '、C 波開著' : '') + '）'); process.exit(2);
}
if (SEEDS) console.log('\n開局種子（--seeds ' + SEEDS.k + ':' + SEEDS.rarity + '）：每一趟都不打序章（種子只在不打序章的那一趟有效）' + (SEEDS.k ? '；種子＝' + (C.rarityZh || {})[SEEDS.rarity] + '裡 peak 最高的 ' + SEEDS.k + ' 張（同分照趟雜湊），例：第 0 趟 ' + seedsFor(0).map(id => C.cards[id].album).join('、') : '；沒有種子（對照組）'));
if (WANT_N) console.log('\n想要清單（--want ' + WANT_N + '）：每一趟 ' + WANT_N + ' 張（有箱子的非頂點卡、照趟雜湊取；跟策略無關）');
if (ACE_T) console.log('\n每一趟都用' + (C.aceTitle && C.aceTitle[ACE_T] || ACE_T) + '（--ace ' + ACE_T + '）');
if (FAC) console.log('\n三流派（--fac＝?fac=1）：被動 ' + TIERS.map(t => C.factions[t].name + ' ' + JSON.stringify(C.factions[t].fx)).join('；') + '；本派選項' + (NOFACPICK ? '不出（--nofacpick）' : '每 ' + C.factions.levelEvery + ' 級（runPolicy 出了就拿）') + (APEX ? '；跟 --apex 同開：換一格 ' + (C.factions.apexSwap && C.factions.apexSwap.on !== false ? '開' : '關（只標示）') : ''));
if (APEX_PARAMS) console.log('\n試調參數（--apex-params，不改 content.js）：' + JSON.stringify(APEX_PARAMS));
if (UNLOCK) console.log('\n解鎖制（--unlock）：每一趟都是新玩家，只解鎖這一趟的派' + (APEX ? '；擁有的頂點卡只有那派預設那張' : ''));
if (ENC_ON) console.log('\n翻面（第 I 波；--encore off 關）：7 星王牌 丟出之後' + TIERS.map(t => (C.aceTitle && C.aceTitle[t] || t) + ' ' + EN.aceEncoreOf(C, t, FAC).when).join('、') + ' → 王牌回到手上（' + EN.encCfg(C).aceStar + ' 星）；頂點卡照家族預設' + (ENCPOL ? '；策略包 encorePolicy（--encpol 上界）' : ''));
if (LUX) { const L = EN.luCfg(C), Wr = EN.wearCfg(C); console.log('\n上場＋耐聽（第 I 波 I-2）：' + (LU_ON ? '第 ' + (LU_FROM || (SAFETY ? L.firstRunFrom : L.from)) + ' 位那一輪起每輪挑 ' + L.n + ' 張上場（lineupPolicy）' + (BENCH != null ? '、替補 ' + BENCH + ' 格（＋側袋）' : '') : '上場制關') + '；' + (WR_ON ? '耐聽 ' + Wr.grooves + ' 格、聽膩一層主打軸 −' + Wr.star + '（最多 ' + Wr.maxLayers + ' 層）、坐板凳一輪回滿' : '耐聽關')); }
if (APEX) console.log('\n頂點卡純輔助卡試做（--apex）：王牌 ' + (APEX_ACE ? C.cards[APEX_ACE].album + '（' + EN.abilityOf(C, APEX_ACE).name + '）' : '各派預設那張') + '；打贏回 ' + ((C.apexTrial && C.apexTrial.winHeal) || EN.trialCfg(C, TIER).heal));
if (V9G_MERGE) {                                                        // v9 量尺：分段跑的合併（不跑模擬）
  const R9 = v9gMerge(v9gReadRaw(V9G_MERGE)), B9 = V9G_BASE ? v9gMerge(v9gReadRaw(V9G_BASE)) : null, O9 = v9gCompute(R9, B9);
  v9gPrint(O9, R9, B9);
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ v9gates: { raw: R9, base: B9, gates: O9.rows, detail: O9.detail } }, null, 1));
  if (O9.rows.some(r => r.ok === false)) process.exitCode = 1;
  process.exit();
}
const cells = {};
const cellOf = (flow, pol) => (cells[flow] || {})[pol];

if (MODE === 'all' || MODE === 'runs') {
  const flows = FLOWS.includes(GATE) ? FLOWS : [GATE, ...FLOWS];
  for (const flow of flows) {
    cells[flow] = {};
    const pols = POLS.filter(p => flow === GATE || CORE.includes(p));
    for (const pol of pols) cells[flow][pol] = runCell(pol, flow, N);
  }
  report.runs = cells;
  if (BOARD) {                                                          // v9 天賦量尺（每格 talx）
    console.log('\n### v9 天賦（--board ' + BOARD_ARG + (FAVBOT ? ' --favbot' : '') + '）\n');
    for (const fl of Object.keys(cells)) for (const c of Object.values(cells[fl])) if (c.talx) { const x = c.talx, pc = v => (v == null ? '—' : Math.round(v * 100) + '%');
      console.log('- ' + c.flow + '｜' + c.pol + '：第 6 位 包包本命 ' + x.at6.bag + ' 張（≥3 ' + pc(x.at6.bag3) + '）上場 ' + x.at6.lu + '（≥3 ' + pc(x.at6.lu3) + '）；第 11 位 包包 ' + x.at11.bag + '（≥5 ' + pc(x.at11.bag5) + '）上場 ' + x.at11.lu + '（≥5 ' + pc(x.at11.lu5) + '）；每趟買 ' + x.buy + ' 張（本命 ' + x.favShop + '）、盲選 ' + x.blindBuy +
        '；多看 ' + x.loot.more + ' 張、收下 ' + pc(x.loot.takeRate) + '；換一批 ' + x.swap.n + ' 次（又買 ' + x.swap.bought + '）；結束時 $' + Math.round(x.moneyEnd)); }
  }
  const rows = []; for (const flow of flows) for (const pol of Object.keys(cells[flow])) rows.push(cells[flow][pol]);
  const reachStr = x => x.reach.map(p0).join('／');

  console.log(`\n### 整趟無限試煉（${RET_RELICS ? '老玩家：不打序章、帶 ' + RET_RELICS.join('、') : RET_PREV ? '老玩家：第二趟、帶上一趟的配件 ' + RET_K + ' 件' : FROM ? '從第 ' + FROM + ' 位中繼點開局' : '新帳號'}；每格 N=${N} 趟、最多打到第 ${CAP} 位；說情每輪一次；mercy ${CFG.mercy ? '開' : '關'}、放水唬人 ${EN.trialCfg(C, TIER).curve.mercyFeint}${TIER ? '、難度階梯 ' + TIER : ''}；門檻看 ${GATE}）\n`);
  if (BROWSE < 16) console.log(`smart 每位客人前只打開 ${BROWSE} 箱（--browse ${BROWSE}：FEATURE＋其他箱照雜湊挑 ${BROWSE - 1} 箱；門檻照 16 箱定義，這組是一檔貨效益的下緣）\n`);
  console.log('| 策略 | 流程 | 深度 中位／平均 | p25–p75 | 不說情 中位／平均 | 到第 5／10／20／50／100 位（%） | 第 1–3 位死 | 一場幾手 | 打到第 6 手 | 死在比聲望條 | 藏家÷非藏家 死亡率（第 4–60 位） | 懸崖（非藏家首戰勝率最大跌幅） | 最高單位死亡率（非藏家） |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of rows) console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | **${x.median}**／${x.mean.toFixed(1)}${x.censored ? `（${pct(x.censored)} 打完 ${CAP} 位）` : ''} | ${x.p25}–${x.p75} | ${x.noRetry.median}／${x.noRetry.mean.toFixed(1)} | ${reachStr(x)} | ${pct(x.die13)} | ${f2(x.hands)} | ${pct(x.r6)} | ${pct(x.deaths.byBar)} | ${pct(x.hazBoss)}÷${pct(x.hazNon)}＝${x.bossRatio == null ? '—' : x.bossRatio.toFixed(2) + ' 倍'} | ${x.cliff.at ? `第 ${x.cliff.from}→${x.cliff.at} 位 ${p0(x.cliff.w0)}→${p0(x.cliff.w1)}（${pt(x.cliff.drop)} 點）` : '—'} | ${x.hzMax.at ? `第 ${x.hzMax.at} 位 ${pct(x.hzMax.h)}` : '—'} |`);

  console.log(`\n平均手數分段、死在哪（死掉的趟裡）：\n`);
  console.log('| 策略 | 流程 | 手數 1–3｜4–6｜8–12｜18–22｜48–52 位 | 死在哪 1–3／4–5／6–10／11–20／21–50／51–100／>100（%） | 死在藏家位 | 輸的那場 KO／比聲望條 | 客人場勝率 |');
  console.log('|---|---|---|---|---|---|---|');
  for (const x of rows) console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${x.handsBand.map(f2).join('｜')} | ${x.deathBands.map(p0).join('／')} | ${pct(x.deaths.atBoss)} | ${pct(x.deaths.byKO)}／${pct(x.deaths.byBar)} | ${pct(x.win)} |`);

  console.log(`\n走到最後時（每趟平均）：成長、包包、錢\n`);
  console.log('| 策略 | 流程 | 等級 | 品味／底氣／聲望上限 | 配件（拿到／買） | 收了 N 張（獎勵唱片／買的） | 包包平均總星 開局→最後 | 賺／花 | 中繼點 | 最多連贏 | 收音機 轉／買（花） |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of rows) { const e = x.end;
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${e.level.toFixed(1)} | ${e.atk.toFixed(1)}／${e.def.toFixed(1)}／${e.maxHp.toFixed(1)} | ${e.relics.toFixed(2)}（${e.relicsGot.toFixed(2)}／${e.relicsBought.toFixed(2)}） | ${e.taken.toFixed(1)}（${e.rewardCards.toFixed(1)}／${e.bought.toFixed(1)}） | ${e.bag0.toFixed(1)}→${e.bag1.toFixed(1)} | $${Math.round(e.earned).toLocaleString('en')}／$${Math.round(e.spent).toLocaleString('en')} | ${e.checkpoints.toFixed(2)} | ${e.bestStreak.toFixed(1)} | ${e.radioSpins.toFixed(1)}／${e.radioBought.toFixed(1)}（$${Math.round(e.radioSpent).toLocaleString('en')}） |`); }
  if (!EN.bagLimited()) {                                            // 包包不限（店主 11-16）：包包長到幾張、賣掉幾張
    console.log(`\n包包不限張數${NO_THIN ? '（--no-thin：不瘦身）' : '（買完照 thinPolicy 瘦身）'}：每趟平均\n`);
    console.log('| 策略 | 流程 | 最後幾張 | 最多幾張（平均／全部最大） | 賣掉幾張 |');
    console.log('|---|---|---|---|---|');
    for (const x of rows) { const e = x.end; console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${e.bagN.toFixed(1)} | ${e.bagMaxN.toFixed(1)}／${e.bagMaxMax} | ${e.sold.toFixed(2)} |`); }
  }

  console.log(`\n客人出牌（第 A 波：主屬性、放水照位數機率、櫃檯交還；客人場、每手）：\n`);
  console.log('| 策略 | 流程 | 他出 經／冷／硬（%） | 他提示 經／冷／硬（%） | 出主屬性那色／提示主屬性那色 | 第 11 位起這手放水 | 每趟交還老闆 送的／種子 |');
  console.log('|---|---|---|---|---|---|---|');
  for (const x of rows) { const e = x.eplay, s3 = o => o ? [o.c, o.o, o.h].map(p0).join('／') : '—';
    console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${s3(e.play)} | ${s3(e.hint)} | ${pct(e.mainPlay)}／${pct(e.mainHint)} | ${pct(e.mercyOn)}（${e.mercyHands} 手） | ${e.reclaim.gift.toFixed(2)}／${e.reclaim.seed.toFixed(2)} |`); }

  const PCOLS = 16;
  console.log(`\n每一位：首戰勝率／單位死亡率（%；到過的趟 <200 打括號）\n`);
  console.log('| 策略・流程 | ' + Array.from({ length: PCOLS }, (_, k) => { const d = k + 1, c = EN.classAt(d); return c === 'boss' ? `**${d}藏**` : c === 'elite' ? d + '菁' : String(d); }).join(' | ') + ' |');
  console.log('|---|' + Array.from({ length: PCOLS }, () => '---').join('|') + '|');
  const posRow = x => Array.from({ length: PCOLS }, (_, k) => { const p = x.pos.find(o => o.d === k + 1); if (!p) return '—'; const s = `${p0(p.win1)}／${p0(p.hazard)}`; return p.reached < 200 ? `(${s})` : s; }).join(' | ');
  for (const pol of ['novice', 'thoughtful']) {
    if (V3[pol]) console.log(`| V3・${LABEL[pol]} | ${V3[pol].pos.split(' ').concat(Array(PCOLS).fill('—')).slice(0, PCOLS).join(' | ').replace(/\//g, '／')} |`);
    for (const flow of flows) if (cellOf(flow, pol)) console.log(`| ${LABEL[pol]}・${flow} | ${posRow(cellOf(flow, pol))} |`);
  }

  // 每手拆解（11-17；門檻流程每支策略）：第 1–2／3–4／5／6–9／10 位的你剋中／被剋／比星（含剋不動）／剋不動／他讀你那手／半指／不露／每手淨聲望（扣他−扣你）
  console.log(`\n每手拆解（${GATE}；客人場每手，%；DESIGN §1.1）：剋中／被剋／比星（含剋不動）／剋不動／讀你那手／半指／不露／每手淨聲望\n`);
  console.log('| 策略 | ' + PH_SEGS.map(k => '第 ' + k + ' 位').join(' | ') + ' |');
  console.log('|---|' + PH_SEGS.map(() => '---').join('|') + '|');
  for (const pol of Object.keys(cells[GATE])) { const x = cells[GATE][pol];
    console.log(`| ${LABEL[pol] || pol} | ` + PH_SEGS.map(k => { const H = x.perHand[k]; return H.n ? [H.counter, H.countered, H.mirror, H.blocked, H.read, H.half, H.none].map(p0).join('／') + '／' + f2(H.net) : '—'; }).join(' | ') + ' |'); }

  if (APEX) {                                                            // 頂點卡發動（--apex；只算客人場，序章不開）
    console.log(`\n頂點卡發動（客人場；發動那手的勝負＝那手扣他的 vs 他扣你的，回聲望不算在內）：\n`);
    console.log('| 策略 | 流程 | 發動率（每場） | 平均第幾手 | 第 1／2／3／4／5／6 手（%） | 那手 贏／平／輸 | 那手淨賺（扣他−扣你） | 能力改了幾點 | 那手作用到 | 整場作用手數 | 回聲望 | 看穿 真／唬 | 場勝率 發動／沒發動 |' + (ENC_ON ? ' 翻面再發動（每場） |' : ''));
    console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|' + (ENC_ON ? '---|' : ''));
    for (const x of rows) { const a = x.apex; if (!a) continue; const u = a.used || 1;
      console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${pct(a.useRate)} | ${f2(a.n)} | ${a.nHist.map(k => p0(k / u)).join('／')} | ${p0(a.handWin)}／${p0(a.handTie)}／${p0(a.handLose)} | ${f2(a.net)} | ${f2(a.d)} | ${pct(a.hitHand)} | ${f2(a.hitsPerFight)} | ${f2(a.heal)} | ${a.rev.honest}／${a.rev.bluff} | ${pct(a.winUsed)}／${pct(a.winUnused)} |` + (ENC_ON ? ` ${pct(a.again)} |` : '')); }
  }
  if (ENC_ON) printEnc(rows);                                            // 第 I 波翻面（--encore off 不印）

  if (FAC) {                                                             // 第 D 波棒二：流派被動（--fac；客人場，序章沒有）
    const FZ = { full: '整張', borrow: '借', underdog: '以小搏大', crit: '拆穿', crit2: '爆擊', heal: '回聲望', leech: '吸血', loseCost: '比星輸', cCost: '被剋', tieCost: '平手', thorn: '反傷', cut: '少扣',
      spine: '刺蝟', insider: '圈內人', deep: '深耕回' };
    const own = ACE_T ? FAC_OWN[ACE_T] : [].concat(...Object.values(FAC_OWN)), pk = {};
    for (const t of TIERS) for (const p of (C.factions[t] && C.factions[t].picks) || []) pk[p.id] = p.name;
    console.log(`\n流派被動（${ACE_T ? C.factions[ACE_T].name : '三派輪流'}${NOFACPICK ? '；--nofacpick 本派選項不出' : '；本派選項每 ' + C.factions.levelEvery + ' 級'}${FACFX ? '；--facfx ' + JSON.stringify(FACFX) : ''}${APEX ? '；--apex 同開：換一格 ' + (C.factions.apexSwap && C.factions.apexSwap.on !== false ? '開' : '關（只標示）') : ''}${FACTAL_FOR ? '；派樹 ' + (ACE_T ? JSON.stringify(FACTAL_FOR(ACE_T)) : FACTAL_ARG) : ''}；客人場每場平均觸發幾手（深耕回＝每場多回幾聲望）；本派選項＝每趟拿到的比例）：\n`);
    console.log('| 策略 | 流程 | 場數 | 每場觸發 ' + FAC_KEYS.map(k => FZ[k]).join('／') + ' | 被動或代價（F4） | 本派選項 |');
    console.log('|---|---|---|---|---|---|');
    for (const x of rows) { const F = x.fac; if (!F) continue; const pf = F.perFight;
      console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${F.fights} | ${FAC_KEYS.map(k => f2(pf[k] || 0)).join('／')} | ${f2(own.reduce((s, k) => s + (pf[k] || 0), 0))} | ${Object.entries(F.picks).sort((a, b) => b[1] - a[1]).map(([k, v]) => (pk[k] || k) + ' ' + p0(v) + '%').join('、') || '—'} |`); }
  }
  if (rows.some(x => x.lot)) {                                           // 一檔貨（第 B 波；lot 關不印）
    const L0 = EN.lotCfg(C), dz = d => d ? `${d.median}／${d.min}／${pct(d.zero)}` : '—', f1 = x => x == null ? '—' : x.toFixed(1);
    console.log(`\n一檔貨（每輪抽一檔 ${L0.size} 張、FEATURE ${L0.feature}；每位架上每箱 ${L0.show}、FEATURE ${L0.featureShow}${L0.firstShow ? '、第 1 輪每箱 ' + L0.firstShow : ''}；第 1 檔${L0.firstCurated ? '從策展池' : '從全卡池'}；smart、每位第一次走到時的架子）：\n`);
    console.log('| 策略 | 流程 | 完整一輪看到幾張不同的 全部（第 1 輪／第 2 輪起） | 其中 FEATURE（第 1 輪／第 2 輪起） | 每位架上幾張 | 剋下一位主屬性那軸 ≥4 星 中位／最小／0 張 | 第 1 輪 | ' + (BROWSE < 16 ? `打開的 ${BROWSE} 箱裡 | ` : '') + '每趟從架上買 唱片／其中 FEATURE | 包包強度 第 10／20 位 | 架上稀有度 普通／稀有／獨特／史詩／傳奇（%） |');
    console.log('|---|---|---|---|---|---|---|' + (BROWSE < 16 ? '---|' : '') + '---|---|---|');
    for (const x of rows) { const l = x.lot; if (!l) continue;
      console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${f1(l.seen)}（${f1(l.seen1)}／${f1(l.seen2)}） | ${f1(l.seenF)}（${f1(l.seenF1)}／${f1(l.seenF2)}） | ${f1(l.shelf)} | ${dz(l.good)} | ${dz(l.good1)} | ${BROWSE < 16 ? dz(l.goodOpen) + ' | ' : ''}${f2(l.buy)}／${f2(l.buyF)} | ${f2(l.bag10)}／${f2(l.bag20)} | ${SHELF_RAR.map(r => pt(l.rar[r])).join('／')} |`); }
  }
  if (rows.some(x => x.want)) {                                          // 想要清單（--want N）
    console.log(`\n想要清單（--want ${WANT_N}；每檔每張擲 ${EN.lotCfg(C).wantP}、一檔最多 ${EN.lotCfg(C).wantMax} 張；第 1 檔來源是策展池、第 2 檔起全卡池）：\n`);
    console.log('| 策略 | 流程 | 第 1 檔：檔數／每檔進來幾張／每張每檔（÷N）／合規幾張／每張每檔（÷合規） | 第 2 檔起：檔數／每檔進來幾張／每張每檔（÷N）／合規幾張／每張每檔（÷合規） | 每趟架上看到幾次 | 每趟從架上買到幾張 |');
    console.log('|---|---|---|---|---|---|');
    const w1 = o => `${o.lots}／${f2(o.perLot)}／${pct(o.perCard)}／${f2(o.eligPerLot)}／${pct(o.perElig)}`;
    for (const x of rows) { const w = x.want; if (!w) continue;
      console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${w1(w.l1)} | ${w1(w.l2)} | ${f2(w.onShelf)} | ${f2(w.bought)} |`); }
  }

  if (WC_ON) printWC(rows);                                              // 第 C 波（全關不印）
  if (MK_ON) printMk(rows);                                              // 第 I 波 I-3a 市集（--market off 不印）
  if (NS_ON) printNs(rows);                                              // 第 I 波 I-3b 市集新攤（--newstalls off 不印）
  if (SPAR_ON) printSpar(rows);                                          // 活店切磋（--enc off 不印）
  if (D1EX) {                                                            // 第 D 波：試煉過關率（到第 21 位＝打倒第 20 位藏家）＋每趟樂歷（careerGain：沒破紀錄、沒倍率）
    console.log(`\n第 D 波：到第 21 位（打倒第 20 位藏家＝試煉過關）、每趟樂歷（基本＝15×位數＋8×最多連贏；路線＝截過的，括號未截）${TIER ? '；試煉第 ' + TIER + ' 階' : ''}：\n`);
    console.log('| 策略 | 流程 | 到第 21 位 | 開局 品味／底氣／聲望上限 | 樂歷 基本＋路線（未截）／演唱會 |');
    console.log('|---|---|---|---|---|');
    for (const x of rows) { if (x.reach21 == null) continue; const L = x.lexp;
      console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${pct(x.reach21)} | ${TALENT ? [(TALENT.atk | 0), (TALENT.def | 0), EN.trialCfg(C, TIER).youHp + 2 * (TALENT.hp | 0)].join('／') : '0／0／' + EN.trialCfg(C, TIER).youHp} | ${Math.round(L.base)}＋${Math.round(L.route)}（${Math.round(L.raw)}）／${Math.round(L.gig)} |`); }
  }
  if (FROM) {                                                            // 中繼點開局（--from N；只印；C1 列參考，要 --cpbase）
    console.log(`\n中繼點開局（從第 ${FROM} 位開；第一場是藏家）：\n`);
    console.log(`| 策略 | 流程 | 深度 中位（p25–p75）／平均 | 撐過 5 位（到第 ${FROM + 5} 位） | 撐過 10 位（到第 ${FROM + 10} 位） | 第 ${FROM} 位（第一場）死亡率 | 客人場勝率 |`);
    console.log('|---|---|---|---|---|---|---|');
    for (const x of rows) { const c = x.cp; if (!c) continue; console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${c.median}（${c.p25}–${c.p75}）／${c.mean.toFixed(1)} | ${pct(c.reach5)} | ${pct(c.reach10)} | ${pct(c.first)} | ${pct(x.win)} |`); }
    // C1（參考，SPEC-C §8；驗收修正：第 50 位也比、加下限）：從中繼點開的 10 位存活率 − 從頭打到第 N 位的人再撐 10 位，在 −8～+3 點內（--cpbase）
    const bp = CPBASE && CPBASE.runs && CPBASE.runs.smart && CPBASE.runs.smart.thoughtful && CPBASE.runs.smart.thoughtful.pos, cpT = cellOf(GATE, 'thoughtful');
    if (cpT && cpT.cp) {
      const a = bp && bp.find(o => o.d === FROM), b = bp && bp.find(o => o.d === FROM + 10), nm = `［${GATE}］中繼點開局：從第 ${FROM} 位開的 10 位存活率，跟從頭打到那裡的比在 −8～+3 點內（會讀的）`;
      if (a && b && a.reached >= 100) { const base = b.reached / a.reached, d = cpT.cp.reach10 - base;
        const okc = d >= -0.08 - 1e-9 && d <= 0.03 + 1e-9;
        refs.push({ id: 'C1', name: nm, ok: okc, info: `${pct(cpT.cp.reach10)} 對 從頭打 ${pct(base)}（${b.reached}/${a.reached} 趟；${(d >= 0 ? '+' : '') + pt(d)} 點）` + (okc ? '［在範圍內］' : '［不在範圍內］') }); }
      else refs.push({ id: 'C1', name: nm, ok: null, info: `${pct(cpT.cp.reach10)}；${CPBASE ? '--cpbase 打到第 ' + FROM + ' 位的不到 100 趟（或沒有第 ' + (FROM + 10) + ' 位）' : '沒給 --cpbase（新帳號 會讀的 smart 的 --json）'}，只列` });
    }
  }

  if (UNLOCK) {                                                          // 頂點卡收集（--unlock：每趟新玩家，只解鎖這一派）
    console.log(`\n頂點卡收集（--unlock：每一趟都是新玩家、只解鎖這一派；打倒藏家收他帶的那張：被剋鏈${APEX ? '→ 三派都開後收試做卡' : ''}）：\n`);
    console.log('| 策略 | 流程 | 每趟收幾張 | 收到 ≥1／≥2／≥3／≥4 張（%） | 解鎖第 2 派／第 3 派（%） | 其中試做卡 |');
    console.log('|---|---|---|---|---|---|');
    for (const x of rows) { const u = x.unlock; if (!u) continue;
      console.log(`| ${LABEL[x.pol] || x.pol} | ${x.flow} | ${f2(u.aces)} | ${u.atLeast.map(p0).join('／')} | ${p0(u.unlock2)}／${p0(u.unlock3)} | ${f2(u.trialAces)} |`); }
  }

  // 跟 ../curve/results.md 的 V3 比（新帳號）
  console.log(`\n跟 V3（../curve/results.md，harness：包包整趟不換、沒有商店／獎勵／配件、沒有放水唬人）比：\n`);
  console.log('| 誰 | 來源 | 深度 中位／平均 | 不說情平均 | 到第 5／10／20／50／100 位（%） | 第 1–3 位死 | 一場幾手 | 打到第 6 手 | 死在比聲望條 |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const pol of ['novice', 'thoughtful']) {
    const v = V3[pol];
    console.log(`| ${LABEL[pol]} | V3 | ${v.median}／${v.mean} | ${v.nrMean} | ${v.reach.map(p0).join('／')} | ${pct(v.die13)} | ${v.hands} | ${pct(v.r6)} | ${pct(v.byBar)} |`);
    for (const flow of flows) { const x = cellOf(flow, pol); if (x) console.log(`| ${LABEL[pol]} | ${flow} | ${x.median}／${x.mean.toFixed(1)} | ${x.noRetry.mean.toFixed(1)} | ${reachStr(x)} | ${pct(x.die13)} | ${f2(x.hands)} | ${pct(x.r6)} | ${pct(x.deaths.byBar)} |`); }
  }

  // ---- 門檻（--gate 流程；--from 中繼點開局不判，只印中繼點開局表，M6、HP 照判）----
  const G = FROM ? {} : cells[GATE], TH = G.thoughtful, NV = G.novice, RD = G.random, HR = G.humanRead, OR = G.oldReader, FM = G.formula, MR = G.mirrorHint, tag = `［${GATE}］`;
  if (NV) {                                                              // T1 照沒保底量（SPEC-C §13-15）：加了 --safety 只列參考
    const t1 = [`${tag}新手 第 1–3 位死亡 8–15%（前期要有挑戰，見檔頭）`, NV.die13 >= 0.08 - 1e-9 && NV.die13 <= 0.15 + 1e-9, `${pct(NV.die13)}（V3 2%；11-16 前期加難前 smart 1.5%）`];
    if (SAFETY) refs.push({ id: 'T1', name: t1[0], ok: t1[1], info: t1[2] + '；加了 --safety（新手保底）只列參考，T1 照沒保底量' }); else check('T1', ...t1);
  }
  if (TH) check('T1b', `${tag}會讀的 第 1–3 位死亡 ≤3%`, TH.die13 <= 0.03 + 1e-9, `${pct(TH.die13)}（V3 0%）`);
  // 11-17 讀牌加難（DESIGN §1.4）：T2a 改看一般玩家、T2c 新手走不遠、T2b 改看到第 50 位；R1–R4 讀牌要有用、舊讀法會被騙、沒有安全牌、會讀的前 10 位不靠運氣
  if (HR) check('T2a', `${tag}一般玩家 深度中位數 15–35（會看提示、知道會被唬的人走到第 10–30 位上下）`, HR.median >= 15 && HR.median <= 35, `中位 ${HR.median}、平均 ${HR.mean.toFixed(1)}`);
  if (NV) check('T2c', `${tag}新手 深度中位數 4–8、到第 10 位 15–35%（只會照提示剋走不遠）`, NV.median >= 4 && NV.median <= 8 && NV.reach[1] >= 0.15 - 1e-9 && NV.reach[1] <= 0.35 + 1e-9,
    `中位 ${NV.median}、平均 ${NV.mean.toFixed(1)}、到第 10 位 ${pct(NV.reach[1])}`);
  if (TH) check('T2b', `${tag}會讀的 到第 50 位 8–30%（到第 100 位只記錄）`, TH.reach[3] >= 0.08 - 1e-9 && TH.reach[3] <= 0.30 + 1e-9, `到第 50 位 ${pct(TH.reach[3])}、到第 100 位 ${pct(TH.reach[4])}、中位 ${TH.median}`);
  if (TH && NV) check('R1', `${tag}讀牌拉開差距：會讀的 − 新手 到第 10 位 ≥ 50 點`, TH.reach[1] - NV.reach[1] >= 0.50 - 1e-9, `${pt(TH.reach[1])} − ${pt(NV.reach[1])} ＝ ${pt(TH.reach[1] - NV.reach[1])} 點`);
  if (OR) check('R2', `${tag}舊讀法會被騙：舊腦袋 到第 10 位 55–80%`, OR.reach[1] >= 0.55 - 1e-9 && OR.reach[1] <= 0.80 + 1e-9, `${pct(OR.reach[1])}、中位 ${OR.median}`);
  if (MR) check('R3', `${tag}沒有安全牌：跟提示同色 到第 10 位 ≤10%`, MR.reach[1] <= 0.10 + 1e-9, pct(MR.reach[1]));
  if (FM && TH) check('R3', `${tag}背公式不等於會讀：兩步公式 到第 10 位 ≤ 會讀的 −8 點`, FM.reach[1] <= TH.reach[1] - 0.08 + 1e-9, `${pct(FM.reach[1])} 對 ${pct(TH.reach[1])}`);
  if (TH) {
    const w1 = d => { const p = TH.pos.find(o => o.d === d); return p ? p.win1 : null; };
    const lo = [1, 2, 3, 4, 6, 7, 8, 9].filter(d => w1(d) != null && w1(d) < 0.92 - 1e-9), lb = [5, 10].filter(d => w1(d) != null && w1(d) < 0.82 - 1e-9);
    check('R4', `${tag}會讀的前 10 位不靠運氣：第 1–4、6–9 位首戰 ≥92%；第 5、10 位 ≥82%`, !lo.length && !lb.length && [1, 5, 10].every(d => w1(d) != null),
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(d => p0(w1(d))).join(' ') + (lo.length || lb.length ? '（沒過：第 ' + lo.concat(lb).join('、') + ' 位）' : ''));
  }
  if (TH) {                                                              // T3 n ≥ T3_N 才照 2–4 倍判；更小只列參考，偏離 2 個標準誤以上才算沒過（檔頭）
    let hb = 0, hn = 0; for (const p of TH.pos) if (p.d >= 4 && p.reached >= 200) { if (p.cls === 'boss') hb += Math.round(p.hazard * p.reached); else hn += Math.round(p.hazard * p.reached); }
    const r = TH.bossRatio, se = r != null && hb && hn ? r * Math.sqrt(1 / hb + 1 / hn) : null;   // 對數比的 Poisson 標準誤
    const inBand = r != null && r >= 2 - 1e-9 && r <= 4 + 1e-9, far = r == null || se == null || r + 2 * se < 2 || r - 2 * se > 4;
    const name = `${tag}會讀的 藏家位死亡率是非藏家位的 2–4 倍（第 4–60 位）`;
    const info = `${pct(TH.hazBoss)} ÷ ${pct(TH.hazNon)} = ${r == null ? '—' : r.toFixed(2)}${se == null ? '' : '±' + se.toFixed(2)} 倍（V3 13–20% 對 5–7%）`;
    if (TH.n >= T3_N || (!inBand && far)) check('T3', name, inBand, info);
    else refs.push({ id: 'T3', name, ok: inBand, info: info + `；n ${TH.n} < ${T3_N} 只列參考（${inBand ? '在 2–4 倍內' : '差在 2 個標準誤內＝抽樣'}），判 T3 用 --n ${T3_N} --policies thoughtful --flows smart` });
  }
  for (const x of [NV, TH]) if (x) check('T4', `${tag}${LABEL[x.pol]} 相鄰非藏家位首戰勝率掉 ≤20 點`, x.cliff.drop <= 0.20 + 1e-9,
    x.cliff.at ? `第 ${x.cliff.from}→${x.cliff.at} 位 ${pt(x.cliff.w0)}→${pt(x.cliff.w1)}（${pt(x.cliff.drop)} 點）` : '沒有下跌');
  for (const x of [NV, TH]) if (x) { const lo = x === TH ? 2.5 : 3; check('T5', `${tag}${LABEL[x.pol]} 一場平均 ${lo}–4.5 手`, x.hands >= lo - 1e-9 && x.hands <= 4.5 + 1e-9, `${f2(x.hands)} 手（V3 ${V3[x.pol].hands}）`); }
  if (RD) check('T6', `${tag}亂出 到第 5 位 ≤5%`, RD.reach[0] <= 0.05 + 1e-9, pct(RD.reach[0]));
  if (TH && RD) check('T7', `${tag}會讀的比亂出走得遠（中位 ≥ 亂出 ×2 且 ≥ 亂出 +5）`, TH.median >= 2 * RD.median && TH.median >= RD.median + 5,
    `會讀的 ${TH.median} 對 亂出 ${RD.median}`);
  const mh = Math.max(...rows.map(x => x.maxHands));
  if (V9D_ON && C.v9.duel.rules.noCap === true) check('M6', '不限手數：最長幾手（只記錄）', mh < 400, mh); else check('M6', '最多 6 手', mh <= CFG.maxRounds, mh);
  if (WC_ON) {                                                           // 第 C 波門檻（SPEC-C §8 定稿；見檔頭）
    const refs0 = refs.length, D_N = 4000, gate = (id, name, okv, info) => { if (N >= D_N) check(id, name, okv, info); else refs.push({ id, name, ok: okv, info: info + `；n ${N} < ${D_N} 只列參考（判 ${id} 用 --n ${D_N}）` }); };
    // 新帳號（D1／D2）：真人第一趟一定有新手保底（ui createRun）→ 要 --safety 才判；沒加只列參考（驗收修正 2026-11-17）
    const gateS = (id, name, okv, info) => { if (SAFETY) return gate(id, name, okv, info); refs.push({ id, name, ok: okv, info: info + `；沒加 --safety 只列參考（新帳號第一趟一定有新手保底：判 ${id} 加 --safety）` }); };
    const B = DBASE && DBASE.runs && DBASE.runs[GATE] ? DBASE.runs[GATE] : null, BT = B && B.thoughtful, BN = B && B.novice;
    if (TH && !FROM && !RET_ANY) {
      if (BT) gateS('D1', `${tag}C 波不放水：新帳號 會讀的 到第 50 位 ≤ 現況＋4 點`, TH.reach[3] <= BT.reach[3] + 0.04 + 1e-9, `${pct(TH.reach[3])} 對 現況 ${pct(BT.reach[3])}（${(TH.reach[3] - BT.reach[3] >= 0 ? '+' : '') + pt(TH.reach[3] - BT.reach[3])} 點）`);
      else refs.push({ id: 'D1', name: `${tag}C 波不放水：新帳號 會讀的 到第 50 位 ≤ 現況＋4 點`, ok: null, info: `${pct(TH.reach[3])}；沒給 --dbase（同 n、--wc off 的 JSON）只列參考` });
    }
    if (NV && !FROM && !RET_ANY) gateS('D2', `${tag}C 波不放水：新手 到第 10 位 ≤33%`, NV.reach[1] <= 0.33 + 1e-9, `${pct(NV.reach[1])}${BN ? `（現況 ${pct(BN.reach[1])}）` : ''}`);
    if (TH && RET_ANY && !FROM) {
      if (BT) gate('D3', `${tag}老玩家不變難也不變簡單：會讀的 到第 50 位在現況 ±4 點內`, Math.abs(TH.reach[3] - BT.reach[3]) <= 0.04 + 1e-9, `${pct(TH.reach[3])} 對 現況 ${pct(BT.reach[3])}（${(TH.reach[3] - BT.reach[3] >= 0 ? '+' : '') + pt(TH.reach[3] - BT.reach[3])} 點）`);
      else refs.push({ id: 'D3', name: `${tag}老玩家 會讀的 到第 50 位在現況 ±4 點內`, ok: null, info: `${pct(TH.reach[3])}；沒給 --dbase 只列參考` });
    }
    if (!FROM) {
      const W = TH && TH.wcx;
      if (W && WCC.stall.on && !COPT_SET) {
        const P = W.pick, judged = WC_KINDS.filter(k => P[k] && P[k].offered >= 50), out = judged.filter(k => !(P[k].rate >= 0.15 - 1e-9 && P[k].rate <= 0.85 + 1e-9)), few = WC_KINDS.filter(k => !P[k] || P[k].offered < 50);
        const zh = k => (C.waveC && C.waveC.stations && C.waveC.stations[k]) || k;
        const k1info = judged.map(k => zh(k) + ' ' + p0(P[k].rate)).join('、') + (out.length ? '（沒過：' + out.map(zh).join('、') + '）' : '') + (few.length ? '；出現 <50 次只列：' + few.map(k => zh(k) + (P[k] ? ' ' + Math.round(P[k].offered) + ' 次' : ' 0 次')).join('、') : '');
        if (MK_ON) refs.push({ id: 'K1', name: `${tag}選路有差（C 波二選一的定義）：會讀的 每種站出現時被選 15–85%`, ok: judged.length && !out.length, info: k1info + '；市集模式由 K1′ 判（SPEC-I §6.7），這條只列' });   // I-3a sim 棒
        else check('K1', `${tag}選路有差：會讀的 每種站出現時被選 15–85%`, judged.length && !out.length, k1info);
        const dp = P.dare ? P.dare.picked : 0;
        if (dp >= 30) check('K2', `${tag}踢館帖：會讀的 接帖率（接÷走到那站）20–80%`, W.dareRate >= 0.20 - 1e-9 && W.dareRate <= 0.80 + 1e-9, `${pct(W.dareRate)}（走到 ${Math.round(dp)} 次）`);
        else refs.push({ id: 'K2', name: `${tag}踢館帖接帖率 20–80%`, ok: null, info: `走到那站只有 ${Math.round(dp)} 次，不判` });
      }
      if (W && COPT.dare === 'always' && W.dare) {
        const d = W.dare, okv = d.f >= 100 && d.pf >= 100 ? d.w1 >= d.pw1 - 0.10 - 1e-9 : null;
        if (okv == null) refs.push({ id: 'K2', name: `${tag}踢館帖不跳崖`, ok: null, info: `接帖那輪首戰 ${d.f} 場、平常 ${d.pf} 場，太少不判` });
        else check('K2', `${tag}踢館帖不跳崖：接帖那輪首戰勝率比平常少 ≤10 點（--copt dare always、第 31 位起、會讀的）`, okv, `${pct(d.w1)}（${d.f} 場）vs ${pct(d.pw1)}（${(d.w1 - d.pw1 >= 0 ? '+' : '') + pt(d.w1 - d.pw1)} 點）`);
      }
      if (NV && !RET_ANY) check('K4', `${tag}新手看得到第一趟：新手 到第 5 位 ≥75%`, NV.reach[0] >= 0.75 - 1e-9, pct(NV.reach[0]));
      if (W && (WCC.loot.on || WCC.chest.on || WCC.stall.on)) check('N1', `${tag}新鮮度：會讀的 第 15 位起路上的盤重複 ≤10%、一趟新認識 ≥50 張`, (W.r15dup == null || W.r15dup <= 0.10 + 1e-9) && W.known >= 50 - 1e-9,
        `重複 ${pct(W.r15dup)}（第 15 位起 ${f2(W.k.r15)} 張／趟）、新認識 ${W.known.toFixed(1)} 張`);
      const fx = x => x == null ? '—' : '$' + Math.round(x).toLocaleString('en');
      if (W) refs.push({ id: 'E1', name: `${tag}會讀的花掉幾成 ≥60%`, ok: W.spentShare >= 0.60 - 1e-9, info: pct(W.spentShare) });
      if (NV && NV.wcx) refs.push({ id: 'E2', name: `${tag}新手花掉幾成 ≥40%`, ok: NV.wcx.spentShare >= 0.40 - 1e-9, info: pct(NV.wcx.spentShare) });
      if (W) refs.push({ id: 'E3', name: `${tag}會讀的 每輪開頭的錢中位 ≤ 現況 $41,350 的 60%（$24,810）`, ok: W.rmMed != null && W.rmMed <= 24810, info: `${fx(W.rmMed)}（${W.rmMed != null ? p0(W.rmMed / 41350) + '%' : '—'}；平均 ${fx(W.rmMean)}）` });
      if (W) refs.push({ id: 'E4', name: `${tag}會讀的 樂歷：演唱會 ≤ 基本 25%、路線全部 ≤40%`, ok: W.gigShare <= 0.25 + 1e-9 && W.routeShare <= 0.40 + 1e-9, info: `${pct(W.gigShare)}、${pct(W.routeShare)}（基本 ${Math.round(W.lexpBase)}／趟）` });
      if (TH) refs.push({ id: '100', name: `${tag}會讀的 到第 100 位`, ok: null, info: `${pct(TH.reach[4])}${BT ? `（現況 ${pct(BT.reach[4])}）` : ''}` });
    }
    for (const c of refs.slice(refs0)) if (typeof c.ok === 'boolean') c.info += c.ok ? '［在門檻內］' : '［不在門檻內］';
  }
  if (SPAR_ON && !FROM) sparChecks(cells[GATE], `［${GATE}］`);
  if (LUX) { printLu(rows); luChecks(cells[GATE], `［${GATE}］`); }
  if (MK_ON) mkChecks(cells[GATE], `［${GATE}］`);
  if (NS_ON) nsChecks(cells[GATE], `［${GATE}］`);                         // 第 I 波 I-3b M2、M4（--newstalls off 不判）                         // 第 I 波 I-3a 市集 M3、K1′（--market off 不判）           // 活店切磋 LS1–LS8（LS9＝上面的既有門檻照樣全過；LS0 另跑，見檔頭）
  if (cells.smart && cells.none && cells.smart.thoughtful && cells.none.thoughtful)
    console.log(`\n會讀的：smart − none 深度中位 ${cells.smart.thoughtful.median - cells.none.thoughtful.median} 位、平均 ${(cells.smart.thoughtful.mean - cells.none.thoughtful.mean).toFixed(1)} 位（買東西有沒有用；只列不檢查）`);
}

if (MODE === 'all' || MODE === 'man') {
  const manPols = POLS.filter(p => p !== 'counterHint');
  const mt = {};
  for (const pol of manPols) mt[pol] = fightCell(i => manFight(pol, i), N);
  report.man = mt;
  console.log(`\n### 序章男子（聲望 ${C.enemies[MAN].hp}、你 ${CFG.playerHp}；包包 7 張＝禮物 4＋特價箱三色各一、planner easy、老實；N=${N}）\n`);
  console.log('| 策略 | 勝率 | 平均手數 |'); console.log('|---|---|---|');
  for (const pol of manPols) console.log(`| ${LABEL[pol] || pol} | ${pct(mt[pol].win)} | ${mt[pol].hands.toFixed(2)} |`);
  if (mt.thoughtful) { check('S5', '男子：會讀的 ≥97%', mt.thoughtful.win >= 0.97, pct(mt.thoughtful.win)); check('S5', '男子：會讀的 平均 ≤4 手', mt.thoughtful.hands <= 4, mt.thoughtful.hands.toFixed(2)); }
  if (mt.high) check('S5', '男子：只出最大星 ≥90%', mt.high.win >= 0.90, pct(mt.high.win));
  if (mt.novice) check('S5', '男子：新手（永遠剋提示）≥90%', mt.novice.win >= 0.90, pct(mt.novice.win));
}

// HP：聲望單調——C.trial.guestHp 一般 ≤ 菁英 ≤ 藏家（不靠模擬，每種 --mode 都檢查）
{
  const H = EN.trialCfg(C, TIER).guestHp;
  report.hpOrder = H;
  check('HP', '聲望單調：一般 ≤ 菁英 ≤ 藏家（C.trial.guestHp）', H.normal <= H.elite && H.elite <= H.boss, `一般 ${H.normal}／菁英 ${H.elite}／藏家 ${H.boss}（你 ${EN.trialCfg(C, TIER).youHp}）`);
}

{ const lw = Object.keys(EN.lotWarn || {}); if (lw.length) { report.lotWarn = lw; console.log('\n警告：箱子 ' + lw.join('、') + ' 沒有 all，第 2 檔起退回策展池（--data 的卡沒有 bin？見 C.deriveAll）'); } }
for (const pol of Object.keys(W15T)) {                                   // v15 打贏他，你要哪一樣（dev/v15/SPEC.md §2.2、§9.1）
  const A15 = W15T[pol], sumK = f => { const o = {}; for (const w of A15) for (const [k, n] of Object.entries(f(w) || {})) o[k] = (o[k] || 0) + n; return o; }, tot = o => Object.values(o).reduce((a, b) => a + b, 0);
  const pc = (a, b) => (b ? (a / b * 100).toFixed(0) + '%' : '—'), md = a => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0), av = (a, f) => (a.length ? (a.reduce((t, x) => t + f(x), 0) / a.length).toFixed(2) : '—');
  const L = sumK(w => w.L), R = sumK(w => w.R), P = sumK(w => w.P), G = sumK(w => w.G), all = [].concat(...A15.map(w => w.all)), cash = A15.reduce((t, w) => t + w.cash, 0);
  console.log(`\n### v15 打贏他，你要哪一樣（${pol}；--want ${WANT15}；${A15.length} 趟；wash 免費洗一張、washAll 全部洗好）\n\n| 哪一樣 | 出過 | 挑了 | 到手 |\n|---|---|---|---|`);
  for (const [side, O] of [['左', L], ['右', R]]) for (const k of Object.keys(O).sort((a, b) => O[b] - O[a])) console.log(`| ${side} ${k} | ${O[k]}（${pc(O[k], tot(O))}） | ${P[k] || 0} | ${G[k] || 0} |`);
  console.log(`\n有條件的配件差一點 ${G.miss || 0} 次；多給的錢每趟 $${Math.round(cash / A15.length)}；連著兩位右邊同一種 ${A15.reduce((t, w) => t + w.rep, 0)} 次`);
  console.log(`全部洗好：用掉 ${all.length} 次，一次洗 ${av(all, x => x.n)} 張、其中洗不動的 ${av(all, x => x.s)} 張；打贏那一頁就用掉 ${pc(all.filter(x => x.at === 'settle' && x.d === 0).length, all.length)}；一趟結束還沒用的 ${A15.filter(w => w.hold).length} 趟`);
  const RK = Object.keys(R).sort((a, b) => R[b] - R[a]);
  console.log(`\n| 第幾輪 | 幾位客人 | ${RK.join(' | ')} | 走到時身上的錢（中位） | 挑的時候（逛完店；中位） |\n|${'---|'.repeat(RK.length + 4)}`);
  for (let q = 1; q <= 12; q++) {
    const D = A15.map(w => w.rd[q]).filter(Boolean); if (!D.length) continue; const o = {}; for (const d of D) for (const [k, n] of Object.entries(d.R)) o[k] = (o[k] || 0) + n;
    console.log(`| ${q} | ${D.reduce((t, d) => t + d.n, 0)} | ${RK.map(k => pc(o[k] || 0, tot(o))).join(' | ')} | $${md([].concat(...D.map(d => d.m0)))} | $${md([].concat(...D.map(d => d.m1)))} |`);
  }
}
for (const pol of Object.keys(W16T)) {                                   // v16 挑戰、小事、名盤、鑑定攤
  const L = W16T[pol], n = L.length, sum = f => L.reduce((t, x) => t + (f(x) || 0), 0), av = f => (sum(f) / n).toFixed(1), pc = (a, b) => (b ? (a / b * 100).toFixed(1) + '%' : '—'), K = {};
  for (const x of L) for (const [k, v] of Object.entries(x.k)) { const o = K[k] || (K[k] = [0, 0]); o[0] += v[0]; o[1] += v[1]; }
  console.log(`\n### v16（${pol}；${n} 趟；--up ${UP16}）\n\n挑戰：每趟出 ${av(x => x.up)} 次、開 ${av(x => x.on)} 次、贏 ${pc(sum(x => x.won), Object.values(K).reduce((t, v) => t + v[0], 0))}（${Object.entries(K).map(([k, v]) => k + ' ' + pc(v[1], v[0])).join('、')}）`);
  console.log(`小事：每趟做 ${av(x => x.ev.n)} 件、成 ${pc(sum(x => x.ev.win), sum(x => x.ev.n))}、進帳 $${Math.round(sum(x => x.ev.cash) / n)}、聲望 +${av(x => x.ev.hp)}；名盤：每趟買 ${av(x => x.wall)} 張、買過的趟 ${pc(L.filter(x => x.wall).length, n)}；鑑定攤：每趟貼 ${av(x => x.ap)} 張`);
}
for (const pol of Object.keys(W17T)) {                                   // v17 補給、留下來的人、三張換一張、櫃子、貓
  const L = W17T[pol], n = L.length, K = {}; for (const x of L) for (const k of Object.keys(x.x)) K[k] = (K[k] || 0) + x.x[k]; const g = L.reduce((t, x) => t + Math.max(0, x.pos - 1), 0), f = ks => ks.map(k => `${k} ${((K[k] || 0) / n).toFixed(2)}`).join('、');
  console.log(`\n### v17（${pol}；${n} 趟，每趟平均走過 ${(g / n).toFixed(1)} 位）——每趟做了幾次\n\n補給 ${(EN.SUP_K.reduce((t, k) => t + (K[k] || 0), 0) / n).toFixed(1)}：${f(EN.SUP_K)}\n留下來的人：${f(['stay_sell', 'stay_tip', 'stay_wash', 'stay_dare', 'stay_buy', 'stay_sign'])}；三張換一張 ${f(['tri'])}；櫃子 ${f(['lock'])}；貓 ${f(['cat', 'catGift'])}，最後多熟 ${(L.reduce((t, x) => t + x.cat, 0) / n).toFixed(1)}`);
}
console.log('\n### 門檻（SPEC 無限試煉 §4 第三棒；數字見檔頭）');
for (const c of checks) console.log((c.ok ? '  ok   ' : '  FAIL ') + c.id + ' ' + c.name + (c.info !== undefined ? '：' + c.info : ''));
for (const c of refs) console.log('  參考 ' + c.id + ' ' + c.name + '：' + c.info);
const failed = checks.filter(c => !c.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} 通過${refs.length ? `＋${refs.length} 條參考（${refs.map(c => c.id).join('、')}）` : ''}（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
report.checks = checks;
if (refs.length) report.refs = refs;
if (V9D_ON && V9D_ALL.length) {                                         // v9 對決線的三個數（各格加總；--v9 off＝沒有這個鍵）
  const T = v9dOut(V9D_ALL.reduce(v9dAdd, v9dZero())), pc = x => (x == null ? '—' : (x * 100).toFixed(1) + '%');
  report.v9duel = Object.assign({ demoFlag: V9_DEMO }, T);
  console.log('\n### v9 對決線（主線客人場；有舉牌的手 ' + T.all.raise + ' 手、不舉牌 ' + T.all.none + ' 手' + (V9_DEMO ? '；--v9demo 示範偷換演了 ' + T.demo + ' 場' : '') + '）');
  console.log('| 第幾位 | ' + T.bands.join(' | ') + ' | 全部 |');
  console.log('|---|' + T.bands.map(() => '---|').join('') + '---|');
  console.log('| 他沒照舉的出 | ' + T.bands.map(k => pc(T.by[k].swapRate)).join(' | ') + ' | ' + pc(T.all.swapRate) + ' |');
  console.log('| 掛著「也可能」 | ' + T.bands.map(k => pc(T.by[k].mayRate)).join(' | ') + ' | ' + pc(T.all.mayRate) + ' |');
  console.log('| 有舉牌的手數 | ' + T.bands.map(k => T.by[k].raise).join(' | ') + ' | ' + T.all.raise + ' |');
  console.log('鐵則例外（他出的不是舉的也不是掛也可能的那一張）：' + T.iron + '（應為 0）');
  if (T.iron) process.exitCode = 1;
}
if (V9G && V9G_ALL.length) {                                           // v9 量尺（--v9gates）：report.v9gates＝raw（可合併）＋表；不給旗標＝沒有這個鍵
  const R9 = v9gRaw(), B9 = V9G_BASE ? v9gMerge(v9gReadRaw(V9G_BASE)) : null, O9 = v9gCompute(R9, B9);
  v9gPrint(O9, R9, B9);
  report.v9gates = { raw: R9, base: B9, gates: O9.rows, detail: O9.detail };
}
if (SWAPN.duels) report.swap = Object.assign({}, SWAPN);                  // 樂歷 Lv 3 開打換一張（--ladder 3 起才有；沒有＝JSON 跟以前逐字相同）
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(report, null, 1));
if (TRACE) fs.writeFileSync(TRACE, JSON.stringify(TRACE_OUT));
if (failed.length) process.exitCode = 1;

// check-content.mjs：content.js／cards.js／bins.js 結構自檢（品味對決 v4；SPEC-v4 §2.2、§4、§5.1）。改了客人、牌組、經濟、教學資料或重烘 cards.js 之後跑一次。
//
//   node game-lab/tools/check-content.mjs     # 有問題 exit 1
//
// 檢查：
//   卡片：欄位、星數（一般卡 ≤5、王牌那軸 7）、封面、試聽、region ∈ tw／jp／zh／xx；所有引用的卡 id 都存在（王牌、禮物、特價箱、牌單、掉牌、教學、箱子）。
//   王牌、禮物（§4.2：三軸都有 ≥4 星、殿堂有冷門 ≥4、王牌那軸 ≥4 至少 2 張）、特價箱（店主 11-16：12–15 張、每張最高星 ≤3 且三軸加起來 ≤5、
//   bargainLane（峰值那軸、並列取後面那軸）每色 ≥3 張且有一張 topAttr 純色、每輪擺 6 張每色 2、冷門 ≤3；retired 換下的照特價算價）。
//   客人（§2.2.3、§4.1）：名字（FIXLIST 6 的身分、沒有 title）、誠實度（男子老實、一般偶爾唬人、菁英愛唬人、藏家老江湖；只有 q）、聲望（男子 10、其他 12–40）、張數（男子 6、一般與菁英 7、藏家 6）；
//     牌組限制（deckMain、嚴格峰值 ≥4、唬人色 ≥4 星 ≥2 張、剋他用色 ≥4 星 ≥1 張；男子只要一張副屬性 ≥4；經典客人 ≤4 位不含藏家；
//     藏家三色各 ≥2 張峰值、每色都有 ≥4 星）；牌組／禮物／特價箱彼此不重複且不含王牌。
//   提示句（§2.2.4：每色 5 句、key 必為 text 的子字串、不寫屬性名）、誠實度表、出招難度表、經濟（FIXLIST 8 台幣行情：稀有度價、特價箱每張、配件 3000；start／win 的範圍）、
//   無限試煉 C.trial（SPEC 無限試煉 §0：一輪 5 位的類別＝engine、你 12＝CFG.playerHp、回 3、客人 12／藏家 14、經驗與升級、三選一的字跟數字一致、中繼點、曲線旋鈕齊全）、
//   發燒配件 9 件（§2.2.6）、規則卡六行逐字＝tools/owner-lines-v4.json、頁尾聲望數字（你 12、回 3、客人＝C.trial.guestHp）、教學規則資料（§2.2.10）、小提示、盤面字、店內字、經濟介面字、
//   無限試煉的畫面字（C.trial.ui／levelUp／notes、C.summary 結算）。
//   第 I 波 I-0（SPEC-I §7.2、§7.3）：trial.firstNeed／firstHp（＝engine TRIAL、xpNeed）、升級章與第一次升級的字；樂歷 career.curve.table（只增不減、Lv8 位置不變）、
//     lexp.firstLv、新畫面字（＝engine CAREER）。
//   頻率（v5 第六項第二期）：C.tunes 八格齊全（order／names／colors／label）、每張卡都有 tune 而且在八格內、10 位客人各一個 tune（八格內、每格最多 2 位）、C.radio 的字；
//     跟主站比（tuneWarnings，走鐘只警告、不擋）：C.tunes 的名字＝data/mood/card-moods.json names、顏色＝dip-tune.js CELL_COLOR、順序＝dip-tune.js ORDER；
//     每張卡的 tune＝現在的 card-moods.json 判的格（主站每批上架都會重建這份，遊戲是烘焙快照；不一樣就用 bake-cards.mjs --covers-only --no-verify 重烘）。
//   頂點卡純輔助卡試做（?apex=1；匯出 apexProblems(C, E)）：C.apexTrial 三派各 10–20 張（試做 15）、第 1 張＝C.aces、卡存在而且 tier 對、不重複；
//     每張 id 全表唯一、name ≤8、text ≤25、timing hand／duel／hold、op 在 engine APEX_OPS（combo＝2 個以上原語）、params 在範圍內、時機准用、hold 只有 timing hold 才有（而且是准當「留著」的原語）；
//     禁區字（不會被剋、必中、免疫、無視）；winHeal 整數；notes 每個用到的 op 都有一句（≤25 字）；C.apexTrialOnly＝名單扣 C.aces；
//     名單裡的新卡（C.apexTrialOnly）可以沒有試聽（主站沒有固定試聽＝「無來源」，烘成 previewUrl ''）。
//   v6 第 3 段王牌＝輔助牌出貨（匯出 assistProblems(C, E)）：C.assist 的 list／abil／abilLab／notes／gift5／winHeal／grow／ui／tips 範圍（見函式前註解）。
//   v7「讓對決更好玩」（dev/v7/SPEC.md；匯出 v7Problems(C, E)）：C.v7 的 on／rules（＝engine V7_RULES 每條一個布林）、每一節數字的形狀與範圍（見函式前註解）、engine v7Of 照開關。
//   v8「唱片行本身要好玩」（dev/v8/SPEC.md；匯出 v8Problems(C, E)）：C.v8 的鍵白名單、rules（＝engine V8_RULES；打開的要在 V8_IMPL）、數字範圍、畫面字長（籤名 2–3 字、效果句 ≤14、提示 ≤20、委託樣板）、熟客 ask.by、engine v8Of 照開關。
//   v9（dev/v9/SPEC.md；匯出 v9Problems(C, E)）：C.v9 的頂層鍵白名單（on／duel／tal／plant）、duel／tal 的 rules（{規則名: 布林}，可以是空的；規則名英數字、不分大小寫不重複）、plant.on 布林、engine v9Of 照開關。
//   v17（dev/v17/SPEC.md；匯出 v17Problems(C, E)）：C.v17 的數字（每一種補給都要有代價）、每一條字都在而且 {x} 對、塞得下、每位客人留下來說的話、寫死的字（剩一半、7 星、四位）跟數字一致；真的開一趟，八塊都在、十二種補給都擺得出來。
//   v16（dev/v16/SPEC.md；匯出 v16Problems(C, E)）：C.v16 的數字、每一條字都在而且 {x} 對、塞得下、每位客人的嗆聲、寫死的數字（兩倍、半價、三下）跟設定一致、程式要的字都有；真的開一趟四塊都抽得出來、十種小事都做得出來
//   v15（dev/v15/SPEC.md；匯出 v15Problems(C, E)）：C.v15 的數字、每一條字都在而且 {x} 對、塞得下它要去的地方、寫死的數字（連剋三次、四張挑一張）跟設定一樣、settle.js／want.js／endpage.js 等要的字都有
//   片況（dev/v13/SPEC-cond.md；匯出 condProblems(C, E)）：C.cond 的數字（引擎收不收）、六級都有中文、每一條字都在而且 {x} 對、塞得下它要去的地方、寫死的數字跟 num／引擎一樣、不准寫還能放幾次。
//   v6 第 4 段熟客冷知識（匯出 triviaCfgProblems(C)）：C.trivia 的開關與數字範圍、srcW／firstSrc／site／srcFmt、C.triviaLines 每位熟客每個來源 ≥2 句（至少一句不帶 {album}）、收尾 ≥2、triviaTag。
//   v6 第 4 段發燒配件 gear2（匯出 gear2Problems(C, E)）：新配件 11 件的 g2 類別、fx 鍵白名單與範圍、desc／note／note2 長度、C.gear2 的 on／rewardTwo／reward／gear／pref／ui（見函式前註解）。
//   活店（SPEC-H；匯出 crowdProblems(C, E)、crowdNotes(C)）：LD1 熟客名冊與 C.crowd／C.encounter／C.crowdUi、LD2 撞造型（帽子分族）、LD3 台詞 C.chat／C.ownerChat（形狀、防編造、句數）、
//     LD4 熟客牌組；LD5 劇本與 ACTORS 不再有 r1（scriptProblems）。
//   第 D 波棒二三流派（?fac=1；匯出 factionProblems(C, E)）：C.factions 三派 name／icon＝C.aceTitle／C.aceIcon、fx 鍵、picks 5 項（id 唯一、op 在 engine FAC_OPS、第 5 項 second）、
//     priority＝picks 的排列、notes 每個鍵都有 {n}、apexSwap（op 在 APEX_OPS、params 範圍、時機、卡在那派名單、留著型字樣、結果句）、畫面字齊全、factionsTag。
//   卡片 id（第 B 波 SPEC-B §1.1）：每張卡的鍵＝id＝catalogId(藝人, 專輯)；舊 id 對照表（匯出 legacyProblems(C)）：C.legacyIds()＋C.legacyExtra＝tools/legacy-ids.json。
//   卡池（第 B 波 SPEC-B §1.2–§1.5；匯出 poolProblems(C)）：C.cards＝核心 cards.js＋精選新卡 cards-pool.js 展開（C.poolLoaded、張數＝核心＋n）；
//     require('cards.js') 仍只有核心、C.cards 不是同一個物件；新卡都 pool: true、有 bin／tune、沒有 tier、不撞核心；
//     每箱 all（C.deriveAll）⊇ pool、各箱互斥；C.attachMedia 套了 cards-media.json（版本＝C.poolVersion、每張新卡有封面試聽）、冪等；C.lot 欄位齊全。
//   遊戲卡池索引（v5 第六項第一期；第 B 波 v2）：game-lab/pool-index.json＝整池 C.cards 非頂點、非傳奇卡（帶得進遊戲的；主線 M2）的 fnv1a32(catalogId) 排序陣列
//     （tools/build-pool-index.mjs 產生；0 撞號、每張 catalogId 主站卡池找得到）。
//   C.bins 的鍵＝bins.js；bins.js 是 X／Y 契約形狀（有 feature）時再跑 binsProblems（十六區、名牌、分類、FEATURE 稀有度、30 晚上貨夠不夠）。
//   v4 教學步驟（§2.5.5，B2；匯出 tutorialProblems(C)）：六手各一個「丟」、做的步驟只有「點那張（allow.pick＋'card:pick'）」或「點那個屬性＝丟（allow.pick＋throw＋point 'pick'）」（FIXLIST 11）、
//     每手的 pick 在 script 裡指得到（禮物的那張那色／blocked:o／ace）、結算時講的步驟（target result）只在丟之後、小卡 L1–L6 各學一次而且照課表順序、
//     第 1 手前一句指提示（e-hint）、第 1 手結算後點破第 1 手提示句的關鍵字一次、依王牌分句的 text 三張都有、三角邊合法、ui 鍵齊全。
//   v4 劇本（§2.5.3、§2.5.4，B2；匯出 scriptProblems(C, layout)）：序章 O1–O21、收尾 E1–E11 的 id 與順序；D §2 店主改的句子逐字；
//     步驟（do／人物／站位都在 shops/dip.json）；翻箱（pose dig）之前同一串步驟裡一定先走路；r1 退役、劇本不再提熟客（SPEC-H LD5）；O11 停音樂、O14 才入袋；
//     兩顆接受對決；E4 他走到門口才晃門、地上留一張盤、撿起面板；選完才走到唱盤（C.blocking.toDuel 三人終點）；v3 墊片都刪了；
//     無限試煉沒有打烊：script 的鍵是 prologue／epilogueWin／bossEnter／bossDown（每輪打倒藏家）／dead／again／drop（掉落旁白，店主 11-13），沒有 clear 與第二夜預告。
//
// 匯出 shapeProblems(C, E)：只看星數的形狀檢查（engine.test #14 也跑這一份；不檢查封面／試聽等烘焙欄位）。
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
import { spawnSync } from 'child_process';
import { poolIndexProblems, catalogId } from './build-pool-index.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.resolve(HERE, '..');
const ROOT = path.resolve(LAB, '..');
const require = createRequire(import.meta.url);
const ytOk = c => !!c.yt && /^[\w-]{11}$/.test(c.yt.id) && Number.isInteger(c.yt.at) && c.yt.at >= 0;   // Apple 沒有對的那一版：放 YouTube（fx.js）
const TIERS = ['hall', 'pearl', 'heresy'];
const ATTRS = ['c', 'o', 'h'];
const ZH = { c: '經典', o: '冷門', h: '硬蕊' };
const sameSet = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const ownerLines = () => { try { return JSON.parse(fs.readFileSync(path.join(HERE, 'owner-lines-v4.json'), 'utf8')); } catch (_) { return null; } };
const strictPeak = c => ATTRS.find(a => ATTRS.every(b => b === a || c[a] > c[b])) || null;

// ================================================================================================
// 形狀檢查（只要星數）：牌組、禮物、特價箱、提示、誠實度、難度、經濟、配件、規則卡、教學資料
// ================================================================================================
export function shapeProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const CARDS = C.cards || {};
  const card = (id, where) => { const c = CARDS[id]; ok(!!c, where + ': 找不到卡 ' + id); return c || null; };
  const { BEATS, COUNTER_OF, deckMain, topAttr, peak } = E;

  // ---- 王牌、禮物、特價箱 ----
  for (const t of TIERS) {
    const a = card(C.aces[t], 'aces.' + t);
    ok(C.aceAxis && C.aceAxis[t] === E.TIER_AXIS[t], 'aceAxis.' + t + ' 要＝engine TIER_AXIS');
    if (a) ok(a.tier === t && a[E.TIER_AXIS[t]] === 7 && ATTRS.filter(x => x !== E.TIER_AXIS[t]).every(x => a[x] < 7), 'aces.' + t + ': tier／7 星軸不對');
    const g = (C.gifts && C.gifts[t]) || [];
    ok(g.length === 4 && new Set(g).size === 4, 'gifts.' + t + ' 要 4 張不重複');
    const cs = g.map(id => card(id, 'gifts.' + t)).filter(Boolean);
    if (cs.length === 4) {
      // 店主 11-13：經典那組要有名一點（有名的經典本來就不冷門、也不硬）→ 殿堂不套「三色都要 ≥4」與 D §5「至少一張冷門 ≥4」；
      //   改成：三色都至少 2 星（第 2 手冷剋經剋得動：他經典 3、你冷門 ≥2）、硬蕊至少 3 星（第 4 手硬剋冷：他冷門 4、你硬蕊 ≥3 才剋得動）
      // 店主 12-10（v7 試玩回饋二）：三組都要「每一色都有一張以它為最高軸的卡」（教學第 1–4 手各拿一張的最高軸出：經典兩張、冷門一張、硬蕊一張）
      if (t === 'hall') {
        for (const x of ATTRS) ok(cs.some(c => c[x] >= (x === 'h' ? 3 : 2)), 'gifts.hall：' + ZH[x] + '要有 ≥' + (x === 'h' ? 3 : 2) + ' 星的卡（教學第 2／4 手剋得動）');
      } else for (const x of ATTRS) ok(cs.some(c => c[x] >= 4), 'gifts.' + t + '：' + ZH[x] + '要有 ≥4 星的卡（§4.2）');
      for (const x of ATTRS) ok(cs.some(c => c[x] === peak(c)), 'gifts.' + t + '：要有一張最高軸是' + ZH[x] + '的卡（教學每一手出最高軸，店主 12-10）');
      ok(cs.filter(c => c[E.TIER_AXIS[t]] >= 4).length >= 2, 'gifts.' + t + '：名盤那軸 ≥4 的至少 2 張');
      cs.forEach(c => ok(!c.tier && peak(c) <= 5, 'gifts.' + t + ': ' + c.id + ' 是名盤／頂點卡'));
    }
  }
  // 特價箱（店主 11-16「三張特價，星星最高三，加起來不高於五」）：12–15 張，每張最高星 ≤3、三軸加起來 ≤5；
  //   「色」＝engine.bargainLane（峰值那軸、並列取後面那軸）：每色 ≥3 張、每色至少一張 topAttr 純色（重看教學 replayBag、對決試玩照 topAttr 找三色）；
  //   每輪擺 6 張＝每色 2 張（engine.restock，抽 60 個種子驗）；retired（換下的舊特價箱）卡要在、不在池子裡、照特價算價
  const BP = (C.bargain && C.bargain.pool) || [];
  ok(BP.length >= 12 && BP.length <= 15 && new Set(BP).size === BP.length, '特價箱要 12–15 張不重複，現在 ' + BP.length);
  const bcs = BP.map(id => card(id, 'bargain')).filter(Boolean);
  bcs.forEach(c => {
    ok(peak(c) <= 3, '特價箱 ' + c.id + ' 最高星要 ≤3（店主 11-16），現在 ' + peak(c));
    ok(c.c + c.o + c.h <= 5, '特價箱 ' + c.id + ' 三軸加起來要 ≤5（店主 11-16），現在 ' + (c.c + c.o + c.h));
    ok(c.o <= 3, '特價箱 ' + c.id + ' 冷門要 ≤3（教學第 5 手）'); ok(!c.tier, '特價箱 ' + c.id + ' 是名盤');
  });
  for (const a of ATTRS) {
    ok(bcs.filter(c => E.bargainLane(c) === a).length >= 3, '特價箱 ' + ZH[a] + '（bargainLane：峰值那軸、並列取後面那軸）要 ≥3 張');
    ok(bcs.some(c => topAttr(c) === a && E.topAxes(c).length === 1), '特價箱要有一張 topAttr 純' + ZH[a] + '（重看教學、對決試玩照 topAttr 挑三色）');
  }
  if (bcs.length === BP.length) for (let k = 0; k < 60; k++) {
    const r = E.newRun(C, { seedKey: 'cc-bargain-' + k, runNo: 1 + (k % 3), ace: TIERS[k % 3], prologue: k % 2 === 0 });
    const lanes = r.shop.bargain.map(id => E.bargainLane(CARDS[id]));
    // 店主 12-10（v7 試玩回饋二，主線驗收補）：序章那一箱＝教學第 5 手那一色 4 張＋另外兩色各 1 張（劇本帶 top）；其他照舊每色 2 張
    const TS5 = r.prologue === 'pending' ? (((C.tutorial || {}).script || {})[r.ace] || null) : null;
    const L5 = TS5 && TS5.top && Array.isArray(TS5.pick) ? String(TS5.pick[4] || '').replace(/^blocked:/, '') : null;
    const cover = ATTRS.every(a => lanes.filter(l => l === a).length === (L5 ? (a === L5 ? 4 : 1) : 2));
    if (!ok(r.shop.bargain.length === 6 && cover, '特價箱每輪擺 6 張、每色 2 張（序章那一箱＝第 5 手那一色 4 張、另外兩色各 1 張；種子 cc-bargain-' + k + '）：' + r.shop.bargain.join(','))) break;
    if (L5) {
      // 任挑三張一定挑得到一張「那一色是最高軸（並列也算）」的：不是那種的最多 2 張
      const notTop = r.shop.bargain.filter(id => !E.topAxes(CARDS[id]).includes(L5)).length;
      if (!ok(notTop <= 2, '序章那一箱任挑三張都要有一張' + ZH[L5] + '最高的（教學第 5 手出最高軸，店主 12-10）；種子 cc-bargain-' + k + ' 有 ' + notTop + ' 張不是')) break;
    }
  }
  const RET = (C.bargain && C.bargain.retired) || [];
  for (const id of RET) {
    const c = card(id, 'bargain.retired');
    ok(!BP.includes(id), 'bargain.retired ' + id + ' 不能也在 pool');
    if (c) ok(E.priceOf(C, id) === (((C.economy || {}).bargain) || { 1: 100, 2: 200, 3: 300 })[Math.min(3, peak(c))], 'bargain.retired ' + id + ' 照特價算價（舊存檔賣回不套利）');
  }

  // ---- 誠實度（只有機率 q；FIXLIST 6：畫面不寫誠實度，沒有 zh）、難度 ----
  const HK = ['honest', 'sometimes', 'often', 'veteran'];
  ok(C.honesty && sameSet(Object.keys(C.honesty), HK), 'honesty 要剛好是 ' + HK.join(' '));
  for (const k of HK) { const h = (C.honesty || {})[k]; ok(h && h.q > 0 && h.q <= 1 && !('zh' in h), 'honesty.' + k + ': 只有 q（0–1），不寫 zh（FIXLIST 6）'); }
  ok(!('honestyTag' in C), 'honestyTag 要拿掉（FIXLIST 6）');
  if (C.honesty && C.honesty.honest) ok(C.honesty.honest.q === 1, 'honesty.honest.q 要 1');
  ok(C.planners && sameSet(Object.keys(C.planners), ['easy', 'normal', 'hard']), 'planners 要剛好是 easy normal hard');
  for (const [k, p] of Object.entries(C.planners || {})) ok(p && p.w > 0 && p.nz >= 0 && typeof p.mercy === 'boolean', 'planners.' + k + ': w／nz／mercy');
  ok(!('plannerByDepth' in C), 'plannerByDepth 拿掉了（無限試煉的出招難度照位數，C.trial.curve.planner）');
  shapeTrial(C, E, ok);

  // ---- 客人與牌組限制（§4 開頭） ----
  const EIDS = ['man', 'copycat', 'already', 'needle', 'skip', 'broke', 'buyer', 'label', 'critic', 'boss'];
  ok(JSON.stringify(Object.keys(C.enemies || {})) === JSON.stringify(EIDS), '客人 id 要是 ' + EIDS.join(' '));
  ok(JSON.stringify(C.normals) === JSON.stringify(['copycat', 'already', 'needle', 'skip', 'broke', 'buyer']), 'normals 6 位');
  ok(JSON.stringify(C.elites) === JSON.stringify(['label', 'critic']), 'elites 2 位');
  ok(C.boss === 'boss' && C.prologueEnemy === 'man', 'boss／prologueEnemy');
  const kindOf = e => e.prologue ? 'man' : e.boss ? 'boss' : e.elite ? 'elite' : 'normal';
  const WANT_H = { man: 'honest', normal: 'sometimes', elite: 'often', boss: 'veteran' };
  let classic = 0;
  const allDeck = [];
  // FIXLIST 6（店主 2026-11-08 06:03）：名字＝一看就知道是誰、偏好什麼的身分；原本的副標（title）併掉
  const NAME = { man: '男子', copycat: '文青同好', already: '社團學長', needle: '音響發燒友', skip: '二手店老闆', broke: '地下樂團吉他手',
    buyer: '前衛樂迷', label: '地下廠牌主理人', critic: '資深樂評', boss: '傳說藏家' };
  for (const id of EIDS) {
    const e = (C.enemies || {})[id]; const w = 'enemies.' + id;
    if (!e) continue;
    const kind = kindOf(e);
    ok(e.id === id && e.name === NAME[id], w + ': id／name 要是「' + NAME[id] + '」（FIXLIST 6），現在 ' + e.name);
    ok(!('title' in e) && !('sub' in e), w + ': 副標併進名字了，拿掉 title／sub（FIXLIST 6）');
    ok(e.honesty === WANT_H[kind], w + ': 誠實度要 ' + WANT_H[kind] + '，現在 ' + e.honesty);
    for (const k of ['habit', 'phase2', 'phase2Label', 'habitLabel', 'p', 'planner']) ok(!(k in e), w + ': v4 拿掉的欄位 ' + k);
    if (kind === 'man') ok(e.hp === 10, w + ': 男子聲望固定 10');
    // FIXLIST 3（比聲望條剩幾成）之後 12–20 太好打，sim 校準到 20–34；上限放到 40（校準旋鈕的範圍，不是門檻）
    else ok(Number.isInteger(e.hp) && e.hp >= 12 && e.hp <= 40, w + ': 聲望要在 12–40，現在 ' + e.hp);
    ok(/^[coh]{3}$/.test(e.taste) && new Set(e.taste).size === 3, w + ': taste');
    const want = kind === 'normal' || kind === 'elite' ? 7 : 6;
    ok(Array.isArray(e.deck) && e.deck.length === want && new Set(e.deck).size === want, w + ': 唱片要 ' + want + ' 張不重複，現在 ' + (e.deck || []).length);
    allDeck.push(...(e.deck || []));
    const cs = (e.deck || []).map(cid => card(cid, w + '.deck')).filter(Boolean);
    cs.forEach(c => ok(!c.tier, w + ': ' + c.id + ' 是名盤／頂點卡'));
    if (cs.length !== (e.deck || []).length) continue;
    const M = deckMain(cs, e.taste);
    if (kind === 'boss') {
      for (const a of ATTRS) {
        ok(cs.filter(c => c[a] === peak(c)).length >= 2, w + '：藏家每色要有 ≥2 張峰值落在' + ZH[a]);
        ok(cs.some(c => c[a] >= 4), w + '：藏家每色都要有 ≥4 星（' + ZH[a] + '）');
      }
      continue;
    }
    if (M === 'c') classic++;
    ok(cs.filter(c => strictPeak(c) === M).length >= 4, w + '：嚴格峰值落在主屬性（' + ZH[M] + '）的要 ≥4 張');
    if (kind === 'man') ok(cs.some(c => ATTRS.some(a => a !== M && c[a] >= 4)), w + '：男子要有一張副屬性 ≥4');
    else {
      ok(cs.filter(c => c[BEATS[M]] >= 4).length >= 2, w + '：唬人色（' + ZH[BEATS[M]] + '）≥4 星要 ≥2 張');
      ok(cs.filter(c => c[COUNTER_OF[M]] >= 4).length >= 1, w + '：剋他用色（' + ZH[COUNTER_OF[M]] + '）≥4 星要 ≥1 張');
    }
  }
  ok(classic <= 4, '主屬性是經典的客人（不含藏家）要 ≤4 位，現在 ' + classic);
  ok(Object.values(C.aces || {}).every(a => !((C.enemies || {}).boss || { deck: [] }).deck.includes(a)), '藏家的 6 張不含名盤（你沒選的那張由 engine 加）');
  // 彼此不重複、不含王牌
  const groups = [['牌組', allDeck], ['禮物', Object.values(C.gifts || {}).flat()], ['特價箱', BP]];
  const aceIds = new Set(Object.values(C.aces || {}));
  const seen = new Map();
  for (const [g, ids] of groups) for (const id of ids) {
    ok(!aceIds.has(id), g + ' 不能含名盤 ' + id);
    ok(!seen.has(id), id + ' 重複（' + seen.get(id) + '／' + g + '）');
    seen.set(id, g);
  }
  const drop = (C.enemies && C.enemies.man && C.enemies.man.drop) || null;
  // 店主 11-13：掉落的必須是他牌組裡的專輯（男子掉 Eminem，sig 第 2 手打出來）
  ok(drop && (C.enemies.man.deck || []).includes(drop) && seen.get(drop) === '牌組' && !aceIds.has(drop), '男子掉的那張（' + drop + '）要在他自己的牌組裡、不跟禮物／特價箱重複');
  ok(C.enemies.man.sig && C.enemies.man.sig.id === drop && Number.isInteger(C.enemies.man.sig.n), '男子的招牌（sig）＝掉的那張'); 

  // ---- 提示句（§2.2.4） ----
  ok(C.hintKeywords && ATTRS.every(a => Array.isArray(C.hintKeywords[a]) && C.hintKeywords[a].length === 3), 'hintKeywords 每色 3 個詞');
  const hintIds = new Set();
  for (const a of ATTRS) {
    const hs = (C.hints || {})[a];
    if (!ok(Array.isArray(hs) && hs.length === 5, 'hints.' + a + ' 要 5 句')) continue;
    hs.forEach((h, k) => {
      const w = 'hints.' + a + '[' + k + ']';
      ok(h && new RegExp('^' + a + '[1-9]$').test(h.id) && !hintIds.has(h.id), w + ': id 要是 ' + a + '1… 而且不重複');
      if (h) hintIds.add(h.id);
      ok(h && typeof h.text === 'string' && h.text, w + ': text');
      ok(h && typeof h.key === 'string' && h.key && h.text.includes(h.key), w + ': key 必填、而且是 text 的子字串（主線裁定）');
      ok(h && h.tag, w + ': tag');
      ok(h && !/經典|冷門|硬蕊/.test(h.text), w + ': 提示句不得寫出屬性名');
    });
  }
  // 提示句庫（11-17 讀牌加難，scratchpad v5/harder DESIGN §3）：one 明指／half 半指（鍵＝他不出那色）／none 不露；id 全域唯一（不跟 C.hints 撞）、voice＝客人的鍵；
  //   數量下限照第一波：明指通用每色 ≥35（加上 C.hints 5 句＝40）、半指每色 ≥12、不露 ≥20；每位客人（序章男子除外）明指每色至少 1 句自己的
  if (C.hintLines) {
    const HL = C.hintLines, guests = Object.keys(C.enemies || {}).filter(k => !C.enemies[k].prologue);
    const seenId = new Set(hintIds), each = (arr, w) => (Array.isArray(arr) ? arr : []).forEach((h, k) => {
      const ww = w + '[' + k + ']';
      ok(h && typeof h.id === 'string' && h.id && !seenId.has(h.id), ww + ': id 必填、全域唯一（也不跟 C.hints 撞）');
      if (h && h.id) seenId.add(h.id);
      ok(h && typeof h.text === 'string' && h.text && !/經典|冷門|硬蕊/.test(h.text), ww + ': text 必填、不寫屬性名');
      ok(h && h.tag, ww + ': tag');
      ok(!h || h.voice == null || guests.includes(h.voice), ww + ': voice 要是客人的鍵（不是序章男子）');
    });
    for (const kind of ['one', 'half']) for (const a of ATTRS) each((HL[kind] || {})[a], 'hintLines.' + kind + '.' + a);
    each(HL.none, 'hintLines.none');
    // duel.tell（2026-12-23）：新補的那幾句（只接在明指後面）、動作句的分類、哪一句配得上哪一種唱片（hintFit）——每一色、每一種唱片「做了什麼」與「開口說」各要有夠多句可以輪
    for (const a of ATTRS) each((HL.more || {})[a], 'hintLines.more.' + a);
    {
      const act = new Set(C.hintAct || []), F = C.hintFit || {}, FK = ['k', 's', 'r', 'g', 'x', 'y0', 'y1', 'z', 'no'], G = new Set(); for (const id in C.cards) for (const x of C.cards[id].genres || []) G.add(x);
      const allOf = a => ((C.hints || {})[a] || []).concat((HL.one || {})[a] || [], (HL.more || {})[a] || []), textOf = {}; for (const a of ATTRS) for (const h of allOf(a)) textOf[h.id] = h.text;
      ok([...act].every(id => textOf[id] && !textOf[id].startsWith('「')), 'hintAct：都是真的有的句子、沒有一句是開口說的');
      for (const id of Object.keys(F)) { const w = F[id]; ok(!!textOf[id], 'hintFit：沒有這一句「' + id + '」');
        ok(!!w && typeof w === 'object' && !Array.isArray(w) && Object.keys(w).length > 0 && Object.keys(w).every(k => FK.includes(k)) && ['g', 'x'].every(k => w[k] == null || String(w[k]).split(' ').every(x => G.has(x))) && ['y0', 'y1'].every(k => w[k] == null || (Number.isInteger(w[k]) && w[k] > 1900 && w[k] < 2100)), 'hintFit.' + id + '：只准 ' + FK.join(' ') + '；曲風要是資料庫有的', w); }
      // 每一張「那一色最高」的唱片：配得上的開口句 ≥8（誰都會講的）、動作句 ≥5
      const low = []; for (const a of ATTRS) { const L = allOf(a).filter(h => !h.voice), memo = new Map(); for (const id in C.cards) { const c = C.cards[id]; if (c[a] !== Math.max(c.c, c.o, c.h)) continue; const f = E.hintFacts(c), key = JSON.stringify(f); if (memo.has(key)) continue; memo.set(key, 1);
        const okL = L.filter(h => E.hintFits(F[h.id], f)), nA = okL.filter(h => act.has(h.id)).length, nS = okL.length - nA; if (nS < 8 || nA < 5) low.push([id, a, nS, nA]); } }
      ok(low.length === 0, 'hintFit：每一張唱片配得上的句子都要夠輪（開口說 ≥8、動作 ≥5）', low.slice(0, 5));
    }
    const gen = arr => (Array.isArray(arr) ? arr : []).filter(h => h && !h.voice).length;
    ok(ATTRS.every(a => gen((HL.one || {})[a]) >= 35), 'hintLines.one：通用每色 ≥35 句（＋C.hints 5 句＝40）', ATTRS.map(a => gen((HL.one || {})[a])));
    ok(ATTRS.every(a => Array.isArray((HL.half || {})[a]) && HL.half[a].length >= 12), 'hintLines.half：每色 ≥12 句');
    ok(Array.isArray(HL.none) && HL.none.length >= 20, 'hintLines.none：≥20 句');
    for (const g of guests) ok(ATTRS.every(a => ((HL.one || {})[a] || []).some(h => h && h.voice === g)), 'hintLines.one：' + g + ' 每色至少一句自己的口吻');
  }

  // ---- 經濟（FIXLIST 8 台幣行情＋X／Y 契約：價格是店主定的、不校準；只有 start／win 是 sim 校準的旋鈕） ----
  const EC = C.economy || {};
  ok(Number.isInteger(EC.start) && EC.start >= 0 && EC.start <= 3000 && EC.start % 100 === 0, 'economy.start 0–3000、整百（校準旋鈕）');
  const W = EC.win || {};
  ok(['prologue', 'normal', 'elite', 'boss'].every(k => Number.isInteger(W[k]) && W[k] % 50 === 0), 'economy.win 四級、整 50（藏家＝菁英 ×1.5＝3750，主線裁定 3）');
  ok(W.prologue >= 0 && W.prologue <= 3000, 'economy.win.prologue 0–3000');
  ok(W.normal >= 500 && W.normal <= 4000, 'economy.win.normal 500–4000（校準旋鈕；店主例：一般 $1,500 左右）');
  ok(W.elite >= W.normal && W.elite <= 6000, 'economy.win.elite ≥ normal、≤6000（店主例：菁英 $2,500 左右）');
  ok(W.boss >= W.elite && W.boss <= 10000, 'economy.win.boss ≥ 菁英、≤10000（無限試煉：打贏藏家不再打烊，接下一輪）');
  const PR = EC.price || {};
  ok(JSON.stringify(PR) === JSON.stringify({ common: 800, rare: 1000, uncommon: 1200, epic: 3000, legendary: 4000, apex: 8000 }),
    'economy.price 要＝店主的稀有度價（普通 800、稀有 1000、獨特 1200、史詩 3000、傳奇 4000、頂點 8000）');
  ok(sameSet(Object.keys(PR), E.RARITY), 'economy.price 的鍵＝engine RARITY');
  ok(JSON.stringify(EC.bargain) === JSON.stringify({ 1: 100, 2: 200, 3: 300 }), 'economy.bargain 要＝每張照最高星 1→100、2→200、3→300');
  ok(!('bargainPrice' in EC), 'economy.bargainPrice（一次 $100 三張）拿掉了，改每張照星（FIXLIST 8）');
  ok(EC.relicPrice === 3000, 'economy.relicPrice 要 3000（櫃檯配件一件）');
  ok(EC.sellRate === 0.5, 'economy.sellRate 0.5（半價賣回）');
  ok(JSON.stringify(EC.stock) === '[4,6]' && JSON.stringify(EC.featureStock) === '[2,3]' && JSON.stringify(EC.relicStock) === '[2,3]', 'economy.stock [4,6]、featureStock [2,3]、relicStock [2,3]');
  ok(C.rarityZh && JSON.stringify(C.rarityZh) === JSON.stringify({ common: '普通', rare: '稀有', uncommon: '獨特', epic: '史詩', legendary: '傳奇', apex: '頂點' }), 'rarityZh（CARD_GAME_DESIGN §5 的名字）');
  // 稀有度公式抽查（CARD_GAME_DESIGN §5）
  const RC = (c, o, h, tier) => E.rarity({ c, o, h, tier: tier || null });
  ok(RC(3, 4, 2) === 'common' && RC(4, 2, 2) === 'rare' && RC(5, 5, 1) === 'uncommon' && RC(5, 1, 3) === 'epic' && RC(5, 5, 4) === 'legendary' && RC(5, 4, 4) === 'legendary' && RC(7, 1, 1, 'hall') === 'apex',
    'engine.rarity：score＝經典＋硬蕊＋(冷門 5 ? 1 : 0)；≤5 普通、6 稀有、7 獨特、8 史詩、≥9 傳奇；頂點卡＝頂點');
  for (const id of BP) if (CARDS[id]) ok(E.priceOf(C, id) === EC.bargain[Math.min(3, peak(CARDS[id]))], '特價箱 ' + id + ' 的價照最高星');

  // ---- 發燒配件（§2.2.6） ----
  const RIDS = ['dustcover', 'stylus', 'cleaner', 'obi', 'testpress', 'headphone', 'boost_c', 'boost_o', 'boost_h', 'sleeve'];   // sleeve＝第 I 波 I-2 唱片袋側袋（替補格）
  const RIDS2 = ['monitor', 'loupe', 'mat', 'brush', 'tube', 'gauge', 'preamp', 'rack', 'cabinet', 'diamond', 'washer'];   // v6 第 4 段 gear2 新配件 11 件（細項 gear2Problems）
  ok(C.relics && sameSet(Object.keys(C.relics), RIDS.concat(RIDS2, C.v18 && C.v18.on === false && !C.relics.eq ? [] : ['eq', 'mixer', 'puck', 'arm', 'damp', 'stand'])), '發燒配件要剛好 27 件（舊 10 件＋gear2 11 件＋v18 6 件）：' + RIDS.concat(RIDS2).join(' '));
  for (const [id, r] of Object.entries(C.relics || {})) {
    ok(r.id === id && r.name && r.icon && r.desc && r.note && r.tag, 'relics.' + id + ': id／name／icon／desc／note／tag');
    ok(!('price' in r), 'relics.' + id + ': 不個別定價，一律 economy.relicPrice（$3,000）');
    ok(E.relicPrice(C, id) === EC.relicPrice, 'relics.' + id + ': relicPrice＝economy.relicPrice');
    if (/^boost_/.test(id)) ok(r.boost === id.slice(6), 'relics.' + id + ': boost 要是 ' + id.slice(6));
    else ok(!r.boost, 'relics.' + id + ': 只有 boost_* 有 boost');
    ok(r.type == null || (r.type === 'slot' && id === 'sleeve'), 'relics.' + id + ': type 只有 sleeve 是 slot（第 I 波 I-2 替補格）');
  }
  ok([].concat((C.rewards || {}).relicPool || [], (C.rewards || {}).prologueRelics || [], (C.relicShop || {}).pool || []).every(id => !(C.relics[id] && C.relics[id].type === 'slot')),
    '唱片袋側袋（type slot）不放進序章、菁英／藏家獎勵、櫃檯（只在上場制的器材行／老闆的倉庫：engine wcRelics）');
  ok(C.relics && C.relics.headphone && C.relics.headphone.v4 === false, 'relics.headphone.v4 要 false（〔補〕⚠規則，等店主決定）');
  ok(EC.relicPrice > Math.max(PR.common, PR.rare, PR.uncommon), '配件比箱子裡的唱片貴（' + EC.relicPrice + ' > ' + Math.max(PR.common, PR.rare, PR.uncommon) + '）');
  ok(C.relicShop && Array.isArray(C.relicShop.pool) && C.relicShop.pool.length && C.relicShop.pool.every(id => /^boost_[coh]$/.test(id) && C.relics[id]), 'relicShop.pool ⊂ boost_*');
  ok(C.rewards && sameSet(C.rewards.prologueRelics || [], ['dustcover', 'stylus', 'cleaner']), '序章三選一＝防塵套／黑膠唱針／唱片清潔液');
  ok(C.rewards && (C.rewards.relicPool || []).every(id => C.relics[id] && C.relics[id].v4 !== false), 'rewards.relicPool ⊂ relics 而且沒有 v4:false 的');
  ok(C.relicMax === 3 && E.CFG.relicMax === 3, '發燒配件最多 3 件');

  // ---- 規則卡（逐字＝owner-lines 的六行） ----
  const OL = ownerLines();
  ok(OL && Array.isArray(OL.rules) && OL.rules.length === 6, 'tools/owner-lines-v4.json 沒有規則卡六行');
  ok(C.rules && Array.isArray(C.rules.lines) && C.rules.lines.length === 6, 'rules：恰好 6 行');
  if (OL && C.rules) ok(JSON.stringify(C.rules.lines) === JSON.stringify(OL.rules), 'rules.lines 要逐字＝D §5 規則卡六行（不含編號與「←」註記）');
  if (C.rules) {
    const GH = (C.trial && C.trial.guestHp) || {};
    const want = { normal: String(GH.normal), elite: String(GH.elite), boss: String(GH.boss) };
    ok(JSON.stringify(C.rules.hpText) === JSON.stringify(want), 'rules.hpText 要＝無限試煉的客人聲望 C.trial.guestHp ' + JSON.stringify(want));
    const foot = (C.rules.foot || []).join('');
    // v6 第 2 段（C.repWear）：開局照 C.trial.youHp（關掉退回 12 時 CFG.playerHp 不用跟著改）；一般客人回 healNormal、菁英藏家回 heal 都要寫
    const TR = C.trial || {}, hn = Number.isInteger(TR.healNormal) ? TR.healNormal : null;
    //   有 healNormal 時那一行放不下客人聲望（規則卡 375×548 不捲；content.js 註解）＝不要求 {normal}／{boss}
    ok(foot.includes('你開局 ' + TR.youHp + ' 聲望（升級會加）') && (hn != null ? foot.includes('打贏回 ' + hn + '；達人、藏家回 ' + TR.heal + '。') : foot.includes('回 ' + TR.heal) && /\{normal\}.*\{boss\}/.test(foot)),
      'rules.foot：你開局 ' + TR.youHp + ' 聲望（升級會加；＝C.trial.youHp）、' + (hn != null ? '打贏回 ' + hn + '；達人、藏家回 ' + TR.heal + '。（＝healNormal／heal）' : '打贏回 ' + TR.heal + '（＝C.trial.heal）＋{normal}／{boss}'));
    ok(/品味/.test(foot) && /底氣/.test(foot) && /最多擋一半/.test(foot), 'rules.foot：要說明品味／底氣（對決名字列的「品」「底」小籤；審查 #11）');
  }

  // ---- 教學的規則資料（§2.2.10） ----
  const T = C.tutorial || {};
  ok(T.hp === 18, 'tutorial.hp 要 18');
  const manDeck = ((C.enemies || {}).man || {}).deck || [];
  ok(Array.isArray(T.plays) && T.plays.length === 6 && T.plays.every(p => manDeck.includes(p.id) && ATTRS.includes(p.attr)), 'tutorial.plays：6 手、卡都在男子牌單');
  if (Array.isArray(T.plays)) ok(new Set(T.plays.map(p => p.id)).size === T.plays.length, 'tutorial.plays 不重複');
  if (Array.isArray(T.plays)) T.plays.forEach((p, k) => { const c = p && CARDS[p.id]; if (c && ATTRS.includes(p.attr)) ok(c[p.attr] === peak(c), 'tutorial.plays[' + k + ']：' + p.id + ' 出' + ZH[p.attr] + ' ' + c[p.attr] + '，但它最高的是 ' + peak(c) + ' 星；教學每一手要出最高軸（店主 12-10）'); });
  ok(Array.isArray(T.hints) && T.hints.length === 6 && T.hints.every(id => hintIds.has(id)), 'tutorial.hints：6 句、id 都在 C.hints');
  if (Array.isArray(T.hints) && Array.isArray(T.plays)) T.hints.forEach((id, k) => ok(id && T.plays[k] && id[0] === T.plays[k].attr, 'tutorial 第 ' + (k + 1) + ' 手：提示句的色要＝他出的色'));
  ok(JSON.stringify(T.lessons) === JSON.stringify(['mirror', 'oc', 'ch', 'ho', 'block', 'ace']), 'tutorial.lessons 六課');
  for (const t of TIERS) {
    const s = (T.script || {})[t], w = 'tutorial.script.' + t;
    if (!ok(!!s, w)) continue;
    ok(JSON.stringify(s.plays) === JSON.stringify(T.plays) && JSON.stringify(s.hints) === JSON.stringify(T.hints), w + '：plays／hints＝C.tutorial');
    ok(Array.isArray(s.hand) && Array.isArray(s.draw) && sameSet([...s.hand, ...s.draw], (C.gifts || {})[t] || []), w + '：起手＋抽牌＝老闆四張');
    // 手牌 5 張（FIXLIST 11）：老闆四張照出牌順序排在前（第 k 手出第 k 格），第 5 張＝特價箱挑的第 1 張；這樣第 5 手最左那張一定是特價箱的（剋不動那課）
    ok(s.hand.length + s.draw.length === E.CFG.handSize - 1, w + '：劇本四張＝手牌 ' + E.CFG.handSize + ' 張少一張（第 5 張留給特價箱挑的第 1 張）');
    if (Array.isArray(s.pick)) ok(JSON.stringify(s.pick.slice(0, 4).map(p => p && p.id)) === JSON.stringify([...s.hand, ...s.draw]), w + '：四張照出牌順序排（pick[0..3] 的 id）');
    ok(Array.isArray(s.pick) && s.pick.length === 6 && s.pick[4] === 'blocked:o' && s.pick[5] === 'ace', w + '：pick 6 手，第 5 手 blocked:o、第 6 手 ace');
    // 店主 12-10（主線驗收補）：第 5 手也出最高軸 → 劇本帶 top（engine blockedChoice 先找冷門最高的那張、序章那一箱冷門色擺 4 張）；特價箱冷門色要 ≥4 張而且每張冷門都是最高軸
    ok(s.top === true, w + '：要帶 top:true（第 5 手拿特價箱那張的最高軸出；店主 12-10）');
    { const lane5 = ((C.bargain || {}).pool || []).map(id => CARDS[id]).filter(c => c && E.bargainLane(c) === 'o');
      ok(lane5.length >= 4 && lane5.every(c => E.topAxes(c).includes('o')), w + '：特價箱冷門色要 ≥4 張、每張冷門都是最高軸（序章那一箱擺 4 張）；現在 ' + lane5.length + ' 張'); }
    if (Array.isArray(s.pick)) s.pick.slice(0, 4).forEach((p, k) => ok(p && ((C.gifts || {})[t] || []).includes(p.id) && ATTRS.includes(p.attr), w + '.pick[' + k + ']：老闆四張之一＋屬性'));
    // 店主 12-10（v7 試玩回饋二）：「牌除非數值都一樣很高不然主要是看數據最高的」→ 教學每一手出的屬性一定是那張最高的那一軸（並列最高才可以挑）。
    //   你的第 1–4 手（老闆四張）逐手驗；第 5 手是特價箱挑的那張（top:true：冷門是最高軸的那張，上面兩條驗）、第 6 手王牌只有 7 星那一軸。他的六手在下面（T.plays）驗
    if (Array.isArray(s.pick)) s.pick.slice(0, 4).forEach((p, k) => { const c = p && CARDS[p.id]; if (c && ATTRS.includes(p.attr)) ok(c[p.attr] === peak(c), w + '.pick[' + k + ']：' + p.id + ' 出' + ZH[p.attr] + ' ' + c[p.attr] + '，但它最高的是 ' + peak(c) + ' 星（' + ATTRS.filter(x => c[x] === peak(c)).map(x => ZH[x]).join('／') + '）；教學每一手要出最高軸'); });
    const ex = (T.expect || {})[t];
    if (!ok(Array.isArray(ex) && ex.length === 6, 'tutorial.expect.' + t + ' 要 6 手')) continue;
    ok(ex[4].kind === 'mirrorLose' && ex[4].blocked === 'gap', 'tutorial.expect.' + t + '[4]：剋不動');
    const four = ex.slice(0, 4).reduce((s2, x) => s2 + (x.toE | 0), 0);
    ok(four < T.hp && four + (ex[5].toE | 0) >= T.hp, 'tutorial.expect.' + t + '：前四手 ' + four + ' < ' + T.hp + ' ≤ 加上第六手');
  }
  return bad;
}

// ================================================================================================
// 無限試煉 C.trial 的形狀（SPEC 無限試煉 §0；數字是旋鈕，這裡只查型別、範圍、跟 engine 的契約；曲線的值由 engine.test #16 對）
// ================================================================================================
const TRIAL_CURVE = {
  planner: ['easyTo', 'normalTo'], q: ['easy', 'normal', 'feintBase', 'feintStep', 'feintFrom', 'feintMax'],
  atk: ['lateFrom', 'rate', 'cap', 'slopeFrom', 'slopeEvery', 'boss', 'add'], def: ['lateFrom', 'rate', 'cap', 'boss', 'add'],
  deck: ['floorBase', 'floorRate', 'floorMax', 'minPool', 'buffFrom', 'buffEvery', 'buffCap', 'aceFrom', 'aceRate', 'aceMax', 'mainShare'],
  mercyP: ['from', 'p0', 'step', 'every', 'min']                    // 第 A 波 2：放水前期保留、第 11 位起照機率
};
const len = s => [...String(s)].length;
function shapeTrial(C, E, ok) {
  const T = C.trial;
  if (!ok(T && typeof T === 'object', 'C.trial（無限試煉）沒有')) return;
  const int = (x, lo) => Number.isInteger(x) && x >= (lo == null ? 0 : lo);
  ok(!('night' in C) && !('secondNight' in C), 'C.night／C.secondNight（一晚版、第二夜預告）拿掉了');
  ok(JSON.stringify(T.classes) === JSON.stringify(['normal', 'normal', 'normal', 'elite', 'boss']) && (!E.TRIAL || JSON.stringify(T.classes) === JSON.stringify(E.TRIAL.classes)),
    'trial.classes：一輪 5 位＝一般 3、菁英、藏家（店主定；＝engine TRIAL.classes）');
  ok(int(T.retry, 0), 'trial.retry：每輪說情次數（整數 ≥0）');
  // v6 第 2 段（C.repWear）：開著＝youHp 14＝CFG.playerHp；關掉退回＝youHp 12（CFG.playerHp 只用在沒有 run 的對決，退回不用改）
  ok(T.youHp === E.CFG.playerHp || ((C.repWear || {}).on === false && T.youHp === 12), 'trial.youHp 要＝engine CFG.playerHp（' + E.CFG.playerHp + '；C.repWear 關掉時 12）');
  ok(int(T.heal, 0) && T.heal <= T.youHp, 'trial.heal：打贏回幾點（整數）');
  ok(T.healNormal == null || (int(T.healNormal, 0) && T.healNormal <= T.heal), 'trial.healNormal：打贏一般客人回幾（整數、≤ heal；null＝跟 heal 一樣）');
  const GH = T.guestHp || {};
  ok(['normal', 'elite', 'boss'].every(k => int(GH[k], 1)) && GH.boss >= GH.normal && GH.elite >= GH.normal, 'trial.guestHp：一般／菁英／藏家（整數、藏家 ≥ 一般）');
  ok(['normal', 'elite', 'boss'].every(k => int((T.xp || {})[k], 0)), 'trial.xp：贏一般／菁英／藏家的經驗');
  ok(int(T.levelNeed, 1) && int(T.levelHp, 0), 'trial.levelNeed（升下一級＝目前等級＋它）、levelHp（每級上限 +幾）');
  const PK = T.picks || {};
  ok(['atk', 'def', 'hp'].every(k => int(PK[k], 1)), 'trial.picks：品味／底氣／聲望上限 各加幾');
  const LU = T.levelUp || {};
  ok(['title', 'sub', 'atk', 'def', 'hp', 'atkSub', 'defSub', 'hpSub'].every(k => typeof LU[k] === 'string' && LU[k]), 'trial.levelUp 的字（標題、小字、三個選項＋說明）');
  ok(LU.atk === '品味 +' + PK.atk && LU.def === '底氣 +' + PK.def && LU.hp === '聲望上限 +' + PK.hp, 'trial.levelUp 三個選項的數字要＝trial.picks（' + [LU.atk, LU.def, LU.hp].join('／') + '）');
  ok(String(LU.sub || '').includes('+' + T.levelHp), 'trial.levelUp.sub 的數字要＝trial.levelHp');
  // 第 I 波 I-0（SPEC-I §7.2）：Lv1→2 只要 firstNeed（0＝舊規則）、那一級自動加 firstHp（抵銷用：≤ levelHp）；engine TRIAL 同值；升級章、第一次升級老闆句
  ok(int(T.firstNeed, 0) && T.firstNeed <= 1 + T.levelNeed && int(T.firstHp, 0) && T.firstHp <= T.levelHp,
    'trial.firstNeed（Lv1→2 要幾經驗，≤ 1＋levelNeed；0＝照舊）、firstHp（那一級自動加的聲望上限，≤ levelHp）');
  ok(String(LU.title || '').includes('{n}') && String(LU.chapter || '').includes('{n}'), 'trial.levelUp.title／chapter 要有 {n}（升到幾級）');
  ok(typeof LU.first === 'string' && LU.first && len(LU.first) <= 25, 'trial.levelUp.first（第一次升級老闆的泡泡）≤25 字');
  ok(Array.isArray(T.checkpoints) && T.checkpoints.length && T.checkpoints.every((x, k) => int(x, 1) && (!k || x > T.checkpoints[k - 1])) && int(T.checkpointEvery, 1), 'trial.checkpoints 遞增、checkpointEvery ≥1');
  const CV = T.curve || {};
  for (const [g, ks] of Object.entries(TRIAL_CURVE)) ok(CV[g] && ks.every(k => typeof CV[g][k] === 'number' && isFinite(CV[g][k])), 'trial.curve.' + g + ' 要有 ' + ks.join(' '));
  ok(typeof CV.mercyFeint === 'number' && CV.mercyFeint >= 0 && CV.mercyFeint <= 1, 'trial.curve.mercyFeint 0–1');
  if (CV.planner) ok(CV.planner.easyTo <= CV.planner.normalTo, 'trial.curve.planner：easyTo ≤ normalTo');
  if (CV.q) ok(CV.q.easy > 0 && CV.q.easy <= 1 && CV.q.normal > 0 && CV.q.normal <= 1 && CV.q.feintMax >= 0 && CV.q.feintMax < 1, 'trial.curve.q：機率在 0–1');
  if (CV.deck) ok(CV.deck.buffCap <= 5 && CV.deck.aceMax <= 1 && CV.deck.floorMax <= 15, 'trial.curve.deck：加星上限 ≤5（一般卡最高 5 星）、名盤機率 ≤1');
  if (CV.deck) ok(CV.deck.mainShare >= 0 && CV.deck.mainShare <= 1, 'trial.curve.deck.mainShare（客人主屬性那軸最高的牌至少幾成）0–1');
  if (CV.mercyP) ok(int(CV.mercyP.from, 1) && int(CV.mercyP.every, 1) && [CV.mercyP.p0, CV.mercyP.step, CV.mercyP.min].every(x => x >= 0 && x <= 1) && CV.mercyP.min <= CV.mercyP.p0,
    'trial.curve.mercyP：第 from 位起每手放水機率 p0、每 every 位 −step、最低 min（機率在 0–1、min ≤ p0）');
  // 主線 11-16「放水前期保留」：前期加難後第 1–2 位 easy 也會唬（q.easy < 1）→ easy 也吃放水唬人（engine qNowOf 不看出招難度），
  //   而且 easy／normal 那幾位每手都放水（mercyP 從 hard 之後才照機率）
  if (CV.q) ok(CV.q.easy >= 1 || CV.mercyFeint > 0, 'trial.curve：easy 會唬人（q.easy < 1）就要有放水唬人（mercyFeint > 0；easy 也吃放水）');
  if (CV.mercyP && CV.planner) ok(CV.mercyP.from > CV.planner.normalTo, 'trial.curve.mercyP.from 要在 planner.normalTo 之後（easy／normal 那幾位每手都放水，放水前期保留）');
  // 客人稱號（第 A 波 3；舊版 enemyForDepth）：8 個、每 2 位換一次，字照舊版
  ok(Array.isArray(T.titles) && T.titles.length >= 2 && T.titles.every(x => typeof x === 'string' && x && [...x].length <= 8) && new Set(T.titles).size === T.titles.length && int(T.titleEvery, 1),
    'trial.titles：稱號（字串、≤8 字、不重複）＋titleEvery（每幾位換一次）');
  ok(Array.isArray(T.tiers), 'trial.tiers（之後的難度階梯）要是陣列');
  trialTierShape(C, E, ok);
  shapeCareer(C, E, ok);
}
// 試煉階級（第 D 波棒三；SPEC-D §5.2、§5.3）：每階 name（1–4 字）、text（≤24 字）、只准 curve／guestHp／guestHpSteps／add 四種覆寫；curve 的鍵要是 engine 有的；
//   數字一律相對值（{add:n}；hintMix 那種機率另外夾在 0–1）；add 只准 healAdd（打贏少回，≤0）；逐階疊出來（engine trialCfg）客人聲望 一般 ≤ 菁英、一般 ≤ 藏家、機率在 0–1；
//   第 0 階＝沒有疊（trialCfg(C, 0) 沒有 healAdd 鍵）；推門那列、過場卡的字
function trialTierShape(C, E, ok) {
  const L = (C.trial || {}).tiers || [], base = E.trialCfg(C, 0), CK = Object.keys(base.curve || {});
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const relOnly = (v, where) => { if (isObj(v)) { if ('add' in v && Object.keys(v).length === 1) return ok(Number.isFinite(v.add), where + '：{add} 要是數字'); for (const k of Object.keys(v)) relOnly(v[k], where + '.' + k); return true; }
    return ok(false, where + '：階表要寫相對值 {add:n}（SPEC-D §5.2：基準改了字就錯）'); };
  L.forEach((x, i) => {
    const w = 'trial.tiers[' + i + ']（第 ' + (i + 1) + ' 階）';
    if (!ok(isObj(x), w + ' 要是物件')) return;
    ok(typeof x.name === 'string' && clen(x.name) >= 1 && clen(x.name) <= 4, w + '.name 1–4 字');
    ok(typeof x.text === 'string' && x.text && clen(x.text) <= 24, w + '.text ≤24 字：' + x.text);
    const keys = Object.keys(x).filter(k => !['name', 'text'].includes(k));
    ok(keys.length >= 1 && keys.every(k => ['curve', 'guestHp', 'guestHpSteps', 'add'].includes(k)), w + '：只准 curve／guestHp／guestHpSteps／add（有：' + keys.join('、') + '）');
    if (x.curve) { ok(isObj(x.curve) && Object.keys(x.curve).every(k => CK.includes(k)), w + '.curve 的鍵要是 engine TRIAL.curve 有的'); for (const k of Object.keys(x.curve || {})) relOnly(x.curve[k], w + '.curve.' + k); }
    if (x.guestHp) { ok(Object.keys(x.guestHp).every(k => ['normal', 'elite', 'boss'].includes(k)), w + '.guestHp 只有 normal／elite／boss'); relOnly(x.guestHp, w + '.guestHp'); }
    if (x.guestHpSteps) ok(Array.isArray(x.guestHpSteps) && x.guestHpSteps.every(p => Array.isArray(p) && Number.isInteger(p[0]) && p[0] >= 1 && Number.isInteger(p[1]) && p[1] >= 1), w + '.guestHpSteps＝[[第幾位起, +n]…]');
    if (x.add) ok(isObj(x.add) && Object.keys(x.add).length >= 1 && Object.keys(x.add).every(k => ['healAdd', 'healAddNormal'].includes(k) && Number.isInteger(x.add[k]) && x.add[k] < 0), w + '.add 只准 healAdd／healAddNormal（負整數：打贏少回；Normal＝只有一般客人，§14-5 備案）');
  });
  ok(!('healAdd' in base) && !('healAddNormal' in base), 'trialCfg(C, 0) 不能有 healAdd／healAddNormal（第 0 階＝逐字現況）');
  for (let k = 1; k <= L.length; k++) {
    const T = E.trialCfg(C, k), G = T.guestHp, K = T.curve, pr = v => Number.isFinite(v) && v >= 0 && v <= 1;
    ok(G.normal <= G.elite && G.normal <= G.boss, '第 ' + k + ' 階疊完 客人聲望 一般 ≤ 菁英、一般 ≤ 藏家（' + [G.normal, G.elite, G.boss].join('／') + '；第 4 階菁英先 +3、第 5 階藏家才 +3，中間那階菁英比藏家高是照定稿順序）');
    ok([K.hintMix.none.base, K.hintMix.none.max, K.hintMix.half.normal, K.hintMix.half.hard, K.hintMix.half.max, K.q.feintBase, K.q.feintMax].every(pr), '第 ' + k + ' 階疊完 機率要在 0–1');
    // v6 第 2 段（C.repWear 一般客人只回 1）：第 8 階「小氣」疊完一般客人回 0（engine 夾 0、不會扣）→ 菁英藏家要至少回 1、一般客人 ≥0（主線待決：小氣要不要改「冬瓜茶少回」）
    ok(K.deck.buffEvery >= 1 && T.heal + (T.healAdd | 0) >= 1, '第 ' + k + ' 階疊完 加星間隔 ≥1、打贏菁英藏家至少回 1');
    ok(Number.isInteger(T.healNormal) || T.heal + (T.healAdd | 0) + (T.healAddNormal | 0) >= 1, '第 ' + k + ' 階疊完 打贏一般客人至少回 1（有 healNormal＝可以疊到 0，engine finishFight 夾 0）');
  }
  const U = (C.trial || {}).ui || {};
  for (const k of ['tierRow', 'tierN', 'tierZero', 'tierNew', 'tierMore', 'tierTag', 'tierOpen', 'tierLadder', 'tierHow', 'tierReward']) ok(typeof U[k] === 'string' && U[k], 'trial.ui.' + k + '（試煉階級的畫面字）');
  ok(E.TRIAL_PASS === 21, 'engine TRIAL_PASS＝21（過關＝打倒第 20 位藏家：SPEC-D R-T4）');
}
// 樂歷（第 D 波棒一；第 I 波 I-0 SPEC-I §7.3）：曲線 table（正整數、每級只增不減、接得上表外那段、Lv8 戰力位置不變＝表的合計＝舊曲線同幾級）、
//   第一趟保底 firstLv、新畫面字。engine CAREER 同值
function shapeCareer(C, E, ok) {
  const K = C.career; if (!K) return;
  const int = (x, lo) => Number.isInteger(x) && x >= (lo == null ? 0 : lo);
  const V = K.curve || {}, t = V.table, X = K.lexp || {};
  ok(int(V.tri, 1) && int(V.triTo, 1) && int(V.after, 1), 'career.curve：tri、triTo、after 正整數');
  if (t != null) {
    ok(Array.isArray(t) && t.length < V.triTo && t.every(x => int(x, 1)), 'career.curve.table：正整數陣列（[]＝沒有表）、長度 < triTo（表外照 tri×n）');
    if (Array.isArray(t) && t.length) {
      const nx = t.length + 1 < V.triTo ? V.tri * (t.length + 1) : V.after;
      ok(t.every((x, k) => !k || x >= t[k - 1]) && t[t.length - 1] <= nx, 'career.curve.table 每級要的量只增不減（接表外那一級 ' + nx + '）：' + t.join('／'));
      const sum = t.reduce((a, b) => a + b, 0), old = V.tri * t.length * (t.length + 1) / 2;
      ok(sum === old, 'career.curve.table 合計＝舊曲線同幾級（' + old + '；Lv' + (t.length + 1) + ' 的位置不變＝戰力天賦開放時間不變）：' + sum);
    }
  }
  ok(int(X.firstLv, 0), 'career.lexp.firstLv（新帳號第一趟保底到幾級；0＝關）');
  if (E.CAREER) ok(JSON.stringify(E.CAREER.curve) === JSON.stringify(V) && E.CAREER.lexp.firstLv === X.firstLv, 'career.curve／lexp.firstLv 要＝engine CAREER');
  const U = K.ui || {};
  ok(['partFirst', 'live', 'liveUp', 'recurve', 'lvList', 'lvNew'].every(k => typeof U[k] === 'string' && U[k]), 'career.ui 第 I 波 I-0 的字（partFirst live liveUp recurve lvList lvNew）');
  ok(['partFirst', 'live', 'liveUp', 'recurve', 'lvList'].every(k => String(U[k] || '').includes('{n}')) && String(U.lvNew || '').includes('{list}'), 'career.ui：partFirst live liveUp recurve lvList 有 {n}、lvNew 有 {list}');
}

// ================================================================================================
// 全部檢查（含烘焙欄位、bins.js、字的鍵）
// ================================================================================================
export function contentProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const CARDS = C.cards || {};
  const ids = Object.keys(CARDS);
  const APEX_ONLY = new Set(C.apexTrialOnly || []);   // 頂點卡試做的新卡：主站沒有固定試聽的照「無來源」（previewUrl ''）
  // 三十張名盤裡後來的 18 張：找不到試聽的照「無來源」。只在遊戲當名盤、主站不是頂點的（卡上 aux）要跟 deck-lists.json 的 _aux 一字不差：店長私藏釋出、藏家的 7 星靠它分辨
  const ACE10_ONLY = new Set(TIERS.flatMap(t => (((C.v9 || {}).ace || {}).list || {})[t] || []));
  { let aux = null; try { aux = JSON.parse(fs.readFileSync(path.join(HERE, 'deck-lists.json'), 'utf8'))._aux; } catch (_) { /* 下一行會報 */ }
    const got = ids.filter(id => CARDS[id].aux === true).sort(); ok(aux && JSON.stringify(got) === JSON.stringify(Object.keys(aux).sort()) && got.every(id => CARDS[id].tier === aux[id] && ACE10_ONLY.has(id)), 'cards.js 的 aux 要剛好是 deck-lists.json 的 _aux 那幾張、都在 C.v9.ace.list：' + got.join('、')); }
  for (const id of ids) {
    const c = CARDS[id];
    ok(c.id === id, id + ': id 不一致');
    for (const k of ['artist', 'album']) ok(typeof c[k] === 'string' && c[k], id + ': 缺 ' + k);
    ok(id === catalogId(c.artist, c.album), id + ': 卡片 id 要等於主站 catalogId(藝人, 專輯)＝' + catalogId(c.artist, c.album) + '（第 B 波 SPEC-B §1.1；重烘 bake-cards.mjs）');
    for (const k of ATTRS) ok(Number.isInteger(c[k]) && c[k] >= 1 && c[k] <= 7, id + ': 星數 ' + k + '=' + c[k]);
    ok(c.coverUrl || c.localCover, id + ': 沒有封面');
    ok(typeof c.previewUrl === 'string' && (/^https:\/\//.test(c.previewUrl) || (c.previewUrl === '' && (ytOk(c) || APEX_ONLY.has(id) || ACE10_ONLY.has(id)))), id + ': 沒有試聽');
    ok(['tw', 'jp', 'zh', 'xx'].includes(c.region), id + ': region ' + c.region);
    ok(Array.isArray(c.tags) && Array.isArray(c.genres), id + ': tags/genres');
    ok(c.tier == null || TIERS.includes(c.tier), id + ': tier ' + c.tier);
    if (c.tier) ok(Math.max(c.c, c.o, c.h) === 7, id + ': 名盤要有 7 星那軸');
    else ok(Math.max(c.c, c.o, c.h) <= 5, id + ': 一般卡最高 5 星');
  }
  bad.push(...shapeProblems(C, E));
  // 第 I 波 I-0（SPEC-I §7.2）：出貨的 trial.firstNeed／firstHp＝engine TRIAL（形狀檢查不比：engine.test 舊段落的 content 故意關掉第一位升級）
  ok(!E.TRIAL || (E.TRIAL.firstNeed === C.trial.firstNeed && E.TRIAL.firstHp === C.trial.firstHp), 'trial.firstNeed／firstHp 要＝engine TRIAL');
  ok(typeof E.xpNeed !== 'function' || (E.xpNeed(E.trialCfg(C, 0), 1) === (C.trial.firstNeed > 0 ? C.trial.firstNeed : 1 + C.trial.levelNeed) && E.xpNeed(E.trialCfg(C, 0), 2) === 2 + C.trial.levelNeed),
    'engine xpNeed：Lv1→2＝firstNeed、Lv2→3＝2＋levelNeed');
  bad.push(...tuneProblems(C));
  bad.push(...bgmProblems(C));        // 第 I 波 §4 背景音樂
  bad.push(...apexProblems(C, E));
  bad.push(...assistProblems(C, E));   // v6 第 3 段 王牌＝輔助牌出貨
  bad.push(...gear2Problems(C, E));    // v6 第 4 段 發燒配件 gear2
  bad.push(...v7Problems(C, E));       // v7 讓對決更好玩（C.v7 的開關與數字）
  bad.push(...v8Problems(C, E));       // v8 唱片行本身要好玩（C.v8 的開關、數字、畫面字）
  bad.push(...plantProblems(C));       // v9 盆栽養成（C.v9.plant 的開關、數字、畫面字的形狀）
  bad.push(...ace10Problems(C, E));    // v10 王牌融進牌桌（C.v9.ace：名單、能力、翻面、教學第 6 手、畫面字）
  bad.push(...ui12Problems(C));        // v12 流程、序章面板的字（C.flow.ui、C.v9.ace.ui.p：每一條都在、{x} 對）
  bad.push(...condProblems(C, E));     // 片況（C.cond；2026-12-24）：六級、洗片、播壞、找回來的字與數字
  bad.push(...v16Problems(C, E));      // v16 開打前畫面＋挑戰、店裡的「！」、頂點名盤、鑑定攤（C.v16）
  bad.push(...v18Problems(C, E));      // v18 標籤、配件、店長私藏釋出（C.v18）
  bad.push(...v17Problems(C, E));      // v17 六個互動＋十二種補給（C.v17）
  bad.push(...v15Problems(C, E));      // v15 打贏他你要哪一樣、三種結算頁（C.v15）：數字、每一條字都在、{x} 對、塞得下、畫面要的字都有
  bad.push(...shop12Problems(C, E));   // v12 市集、櫃檯、委託、規則頁的字（C.shop12：每一條都在、{x} 對、寫死的事跟引擎一樣）
  bad.push(...v9Problems(C, E, { ship: true }));   // v9（C.v9 的開關骨架：on／duel／tal／plant；天賦線的板子 C.v9.tal）
  bad.push(...triviaCfgProblems(C));   // v6 第 4 段 熟客講唱片冷知識（C.trivia／C.triviaLines；trivia.json 本身由 build-trivia --check、lint-copy 擋）
  bad.push(...encoreProblems(C, E));
  bad.push(...feelProblems(C));        // v12 揭曉與打擊感：小舞台上冒的那幾句（C.v9.duel.ui.feel）
  bad.push(...lineupProblems(C, E));  // 第 I 波 I-2 上場＋耐聽
  bad.push(...marketProblems(C, E));  // 第 I 波 I-3a 市集
  bad.push(...newStallProblems(C, E));   // 第 I 波 I-3b 市集新攤＋算命心情題
  bad.push(...crowdProblems(C, E));   // 活店（SPEC-H LD1–LD4）
  bad.push(...factionProblems(C, E));
  const has = (id, where) => ok(CARDS[id], where + ': 找不到卡 ' + id);
  for (const id of [...Object.values(C.aces), ...Object.values(C.gifts).flat(), ...C.bargain.pool]) if (CARDS[id]) ok(CARDS[id].pitch, id + ': 缺推薦語（名盤、老闆四張、特價箱）');
  has(C.enemies.man.drop, 'enemies.man.drop');
  for (const t of TIERS) ok(C.aceTitle && C.aceTitle[t], 'aceTitle.' + t);

  // 客人的外觀與聲音、台詞
  const dc = fs.readFileSync(path.join(ROOT, 'dip-character.js'), 'utf8');
  const HEADS = [...dc.slice(dc.indexOf('const AVATAR_HEADS'), dc.indexOf('const AVATAR_COLORS')).matchAll(/\n\s*([a-z]+)\s*:\s*\{/g)].map(m => m[1]);
  const PAL = [...(dc.match(/const PIX_PAL = \{([^}]*)\}/) || ['', ''])[1].matchAll(/([a-z]):'#/g)].map(m => m[1]);
  const avatarOk = (a, where) => {
    ok(a && HEADS.includes(a.head), where + ': head ' + (a && a.head) + ' 不在 AVATAR_HEADS');
    for (const k of ['hair', 'shirt', 'pants', 'skin']) ok(a && PAL.includes(a[k]), where + ': ' + k + '=' + (a && a[k]) + ' 不在 PIX_PAL');
  };
  for (const [id, e] of Object.entries(C.enemies)) {
    ok(e.spr ? /^(e[0-7]|boss)$/.test(e.spr) : !!e.avatar, 'enemies.' + id + ': 要有 spr 或 avatar');
    if (e.avatar) avatarOk(e.avatar, 'enemies.' + id + '.avatar');
    ok(e.voice && e.voice.freq > 0, 'enemies.' + id + ': voice');
    const l = (C.lines || {})[id];
    if (e.prologue) ok(l && l.intro && l.lose && !('line' in l) && !('win' in l), 'lines.' + id + '（序章男子）：只有 intro／lose，沒有試做版加的 line／win（D §2、COPY-01）');
    else ok(l && l.line && l.intro && l.lose && l.win, 'lines.' + id + '：line／intro／lose／win');
    ok(!l || !('switch' in l), 'lines.' + id + '：v4 拿掉 switch（急了／翻面）');
  }
  ok(C.lines && C.lines.boss && C.lines.boss.intro === '讓我看看你的品味有幾兩重。', 'lines.boss.intro＝BOSS_LINES[0]（去掉引號）');

  // 箱子＝bins.js
  let BJ = null; try { BJ = require(path.join(LAB, 'bins.js')); } catch (_) { BJ = null; }
  const binsSrc = BJ && ((BJ.shops && BJ.shops.dip) || BJ.bins);
  if (ok(!!binsSrc, '沒有 bins.js（由 tools/bake-cards.mjs 產生）')) {
    ok(sameSet(Object.keys(C.bins || {}), Object.keys(binsSrc)), 'C.bins 的鍵要＝bins.js');
    for (const [k, b] of Object.entries(binsSrc)) for (const id of b.pool || []) has(id, 'bins.' + k);
    if (C.bins && C.bins.feature) bad.push(...binsProblems(C, E));
  }

  // 小提示、盤面字、店內字、經濟介面字
  ok(C.coachTips && sameSet(Object.keys(C.coachTips), ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit']),
    'coachTips 要剛好是 tip_mirror tip_bluff tip_block tip_ace tip_rounds tip_lastplay＋11-17 讀牌加難 tip_read tip_half tip_none tip_hit');
  for (const k of Object.keys(C.coachTips || {})) ok(C.coachTipTags && C.coachTipTags[k], 'coachTipTags.' + k);
  // §2.2.7 那一份，扣掉 aceYou／aceHim（FIXLIST 2：王牌沒有「不會被剋」，不會再有 blocked:'ace'），
  //   再扣掉 picked／again／throwBtn／waiting／aceUsed（FIXLIST 11：沒有「丟！」列；用過的王牌不留在手牌裡）、pickHint（v5 手風琴：沒有整排攤開的「點一張專輯」框）
  const DT = ['hintLabel', 'sleeve', 'rounds', 'hp', 'aceSlot', 'aceWord', 'he', 'you', 'slotE', 'slotP',
    'lastPrefix', 'pileLeft', 'counter', 'countered', 'blockedYou', 'blockedHim', 'mirror', 'tie', 'hitE', 'hitP', 'bluff', 'honest',
    'bluffNoKey', 'honestNoKey', 'koWin', 'koWinSub', 'koLose', 'roundsOut', 'roundsScore', 'roundsEven', 'tapOn',   // tapOn：唬你／剋不動的結果框停住（店主 11-12）
    'readRight', 'seeThrough', 'seeThroughNoKey',   // 第 A 波 4：讀對了就說出來（剋中前加「讀對了。」；看穿唬人＝「你看穿了！」）
    'lpAria',   // lpAria：上一手小列的讀屏字（店主 11-16）
    'bluffSwitch', 'bluffAgain', 'sawSwitch', 'sawAgain',   // v9 換花樣（店主 2026-12-22）：說一樣卻換掉／說不一樣其實還是那一種
    'honestPlain', 'bluffPlain', 'seeThroughPlain', 'readHit', 'readCounter', 'readMirror', 'readThird',   // 11-17 讀牌加難：正式對局結果句不念關鍵字、他讀到你
    // 11-17 上一手細節（scratchpad v5/recap）：教學那場小列的讀屏字、上一手詳情／這場紀錄面板的框字（結果字一律是上面的結果句）
    'lpAriaInfo', 'rcLink', 'rcList', 'rcListDone', 'rcCount', 'rcAll', 'rcEmpty', 'rcHand', 'rcOf', 'rcAfter', 'rcVs', 'rcNone',
    'rcCounter', 'rcCountered', 'rcGapYou', 'rcGapHim', 'rcMirrorWin', 'rcMirrorLose', 'rcTie', 'rcBluff', 'rcSaw', 'rcRead', 'rcPrev', 'rcNext', 'rcClose', 'rcCover'];
  ok(C.duelText && sameSet(Object.keys(C.duelText), DT), 'duelText 的鍵要剛好是 §2.2.7 那一份（沒有 aceYou／aceHim；第 A 波加 readRight／seeThrough／seeThroughNoKey；上一手小列加 lpAria；11-17 加 honestPlain…readThird、上一手細節 lpAriaInfo／rc*）');
  // 11-17 上一手細節：recap.js 的備用字（content 沒載到時用）＝content 那一份（同一套字）
  { const RC = fs.readFileSync(path.join(LAB, 'recap.js'), 'utf8'), m = /const RT0 = \{([\s\S]*?)\n  \};/.exec(RC);
    const bad = m ? [...m[1].matchAll(/(\w+): '([^']*)'/g)].filter(([, k, v]) => C.duelText[k] != null && C.duelText[k] !== v).map(([, k]) => k) : ['（找不到 RT0）'];
    ok(!bad.length, 'recap.js RT0 的備用字＝content.duelText：' + bad.join('、')); }
  ok(C.duelText && ['seeThrough'].every(k => ['{key}', '{hint}', '{e}'].every(x => String(C.duelText[k]).includes(x))) && ['{hint}', '{e}'].every(x => String(C.duelText.seeThroughNoKey).includes(x)) && /^你看穿了/.test(C.duelText.seeThrough) && /讀對了/.test(C.duelText.readRight),
    'duelText.readRight「讀對了」、seeThrough／seeThroughNoKey「你看穿了！」＋{key}{hint}{e} 的佔位（第 A 波 4）');
  ok(C.duelText && Object.values(C.duelText).every(t => !/不會被剋/.test(t)), 'duelText 不准有「不會被剋」（FIXLIST 2）');
  // D §5 的三個例句要組得出來
  if (C.duelText) {
    const f = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
    const T = C.duelText;
    ok(f(T.counter, { a: '冷門', b: '經典' }) + f(T.hitE, { n: 4 }) === '冷門剋經典，剋中！他 −4', 'duelText：組不出「冷門剋經典，剋中！他 −4」');
    ok(f(T.blockedYou, { a: '冷門', b: '經典' }) + f(T.hitP, { n: 3 }) === '冷門剋經典，但他高你 2 星以上，剋不動。比星數，你 −3', 'duelText：組不出剋不動那句');
    ok(f(T.bluff, { key: '紀念版', hint: '經典', e: '硬蕊' }) + f(T.hitP, { n: 4 }) === '他唬你！『紀念版』是經典，他出的是硬蕊。你 −4', 'duelText：組不出唬人那句');
    ok(f(T.roundsScore, { p: 60, e: 50, who: '你' }) === '你剩 60%，他剩 50%：你贏', 'duelText.roundsScore：比聲望條剩幾 %（FIXLIST 3）');
    ok(f(T.roundsEven, { p: 50, e: 50 }) === '你剩 50%，他剩 50%：一樣，算你贏', 'duelText.roundsEven：比例一樣算你贏（FIXLIST 3）');
  }
  // 選屬性時相剋圖旁那一行（v5 第二項小尾巴；duel.js legHTML 照 EDGES 代入）：冷門→「冷門：剋經典｜怕硬蕊」
  {
    const f = (s, o) => String(s || '').replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
    ok(f(C.triLegend, { a: '冷門', b: '經典', c: '硬蕊' }) === '冷門：剋經典｜怕硬蕊', 'triLegend：組不出「冷門：剋經典｜怕硬蕊」');
  }
  const SL = C.shopLines || {};
  for (const k of ['poster', 'cat', 'locked', 'binBusy', 'titleHint', 'taipeiHere', 'taipeiNote', 'taipeiLink', 'backToShop', 'bin', 'booth', 'boothEmpty']) ok(typeof SL[k] === 'string' && SL[k], 'shopLines.' + k);
  // 你家（聆聽室，v5 第六項第三期）：ui.js 的房間段讀這些鍵；{album}／{n} 要留著給 UI 代入
  for (const k of ['homeBtn', 'homeTitle', 'homeSub', 'homeNote', 'homeEmpty', 'homeShelf', 'homeDeck', 'homeConsole', 'homeShelfSub', 'homeDeckSub', 'homeDeckEmpty',
    'homePut', 'homeOnDeck', 'homeStop', 'homeNow', 'homeIdle', 'homeWantN', 'homeWant', 'homeWantAgain', 'homeTuneFail', 'homeTuneLoading', 'homeTuneBack']) ok(typeof SL[k] === 'string' && SL[k], 'shopLines.' + k + '（你家）');
  for (const k of ['homeOnDeck', 'homeWant', 'homeWantAgain']) ok(String(SL[k] || '').includes('{album}'), 'shopLines.' + k + ' 要有 {album}');
  ok(String(SL.homeWantN || '').includes('{n}'), 'shopLines.homeWantN 要有 {n}');
  ok(String(SL.homePut || '').length <= 4, 'shopLines.homePut（唱片架每張下面的小鈕）≤4 字');
  ok(SL.binBusy === '打完再翻。', 'shopLines.binBusy＝「打完再翻。」（D §6）');
  ok(SL.ownerHint && ['title', 'scene', 'night', 'duel', 'reward'].every(k => typeof SL.ownerHint[k] === 'string'), 'shopLines.ownerHint 五個畫面');
  ok(Array.isArray(SL.nightIntro) && SL.nightIntro.length === 4, 'shopLines.nightIntro 四句（第 2 句「客人跟剛才那位不一樣」店主 11-12；第 4 句講去櫃檯賣給老闆，第 A 波 5）');
  ok(String((SL.nightIntro || [])[1] || '').startsWith('客人跟剛才那位不一樣'), 'shopLines.nightIntro 第 2 句「客人跟剛才那位不一樣」（店主 11-12）');
  ok(/櫃檯/.test(String((SL.nightIntro || [])[3] || '')) && /半價/.test(String((SL.nightIntro || [])[3] || '')), 'shopLines.nightIntro 第 4 句講「櫃檯」「半價」（第 A 波 5：移出背包只走櫃檯；老闆自己講，不說「賣給老闆」）');
  ok(/唱盤台/.test(String((SL.nightIntro || [])[0] || '')), 'shopLines.nightIntro 第 1 句講「唱盤台」（第 A 波 1：客人在那裡等你；原本叫「對戰台」，2026-12-22 改字，店景熱點 deck 同名）');
  ok(['closeWin', 'reclaimGift', 'reclaimSeed'].every(k => typeof SL[k] === 'string' && SL[k] && C.shopLineTags[k] === '新' && C.shopLineWho[k] === '老闆'), 'shopLines.closeWin／reclaimGift／reclaimSeed（老闆說的，第 A 波 4、5）');
  const SU = ['money', 'binTitle', 'buy', 'noMoney', 'bought', 'sold', 'relicTitle', 'relicFull', 'relicBought', 'bargainTitle', 'bargainPrompt',
    'bargainTake', 'bargainBuy', 'bargainEmpty', 'close', 'earned',
    'bag', 'binEmpty', 'owned', 'relicSell', 'relicSold', 'relicEmpty', 'relicMoneyShort', 'relicSellFirst', 'prev', 'next', 'infoAria',
    'relicTab', 'sellTab', 'sellTitle', 'sellNote', 'sellAsk', 'sellGo', 'reclaimAsk', 'reclaimGo', 'reclaimTag', 'reclaimed', 'sellNo', 'bagSellMin', 'goCounter', 'bagNote', 'bagSellHint'];
  ok(C.shopUi && SU.every(k => typeof C.shopUi[k] === 'string' && C.shopUi[k]), 'shopUi 的鍵（§2.2.8；第 A 波 5 櫃檯賣給老闆）');
  // 第 A 波 5：唱片的「先賣一張」子面板、包包面板的賣鈕拿掉了（移出包包只走櫃檯）；「從唱片櫃帶來的不能賣」不再成立（可以交還老闆）
  ok(C.shopUi && !['sellPick', 'moneyShort', 'sellFirst', 'bagSellNote', 'bagSellBtn', 'bagSellAsk', 'bagSellGo', 'bagSellNo', 'seedNoSell'].some(k => k in C.shopUi),
    'shopUi 拿掉唱片先賣／包包賣鈕／種子不能賣的字（第 A 波 5）');
  ok(C.shopUi && /櫃檯/.test(C.shopUi.bagSellHint) && /賣給老闆/.test(C.shopUi.bagSellHint) && /櫃檯/.test(C.shopUi.bagNote) && /櫃檯/.test(C.shopUi.goCounter), 'shopUi.bagSellHint／bagNote／goCounter 指去櫃檯（第 A 波 5）');
  // 包包不限張數（店主 11-16）：包包只寫張數（不寫上限）；「包包滿要先賣／先丟」的字拿掉了（強迫的流程沒有了）
  ok(C.shopUi && /\{n\}/.test(C.shopUi.bag) && !/\{max\}|\//.test(C.shopUi.bag), 'shopUi.bag 只寫張數（「包包 {n} 張」，不寫上限）');
  ok(C.shopUi && !['bagFull', 'bagFullN', 'sellPickN'].some(k => k in C.shopUi) && !('bagFull' in (((C.lines || {}).owner) || {})) && !('bagOutMsg' in (((C.seeds || {}).ui) || {})),
    '包包滿的字（shopUi.bagFull／bagFullN／sellPickN、老闆 bagFull、seeds.ui.bagOutMsg）拿掉了');
  ok(C.shopUi && /\{n\}/.test(C.shopUi.sellGo) && /\{album\}/.test(C.shopUi.sellAsk) && /\{album\}/.test(C.shopUi.reclaimAsk) && /\{album\}/.test(C.shopUi.reclaimed) && /\{n\}/.test(C.shopUi.bagSellMin),
    'shopUi 櫃檯賣給老闆：{n}／{album} 的佔位');
  // 從唱片櫃挑牌開局（店主 11-13）：種子不能賣的字、挑種子／帶走一張／唱片櫃頁的畫面字（ui.js 用；{x} 的佔位要在）
  ok(C.shopUi && C.shopUi.seedTag && C.shopUi.giftTag, 'shopUi.seedTag／giftTag（包包面板、賣給老闆的小籤）');
  { const SD = ((C.seeds || {}).ui) || {};
    const need = { pickTitle: [], pickSub: ['max'], pickCount: ['n', 'max'], pickTake: [], picked: [], pickGo: [], pickNone: [], pickAll: [], pickEmpty: [], pickFull: ['max'],
      p5Title: [], p5Sub: ['max'], p5Gift: [], p5Own: [], p5Go: [], p5Left: ['n'], p5All: [], p5Fill: [], p5Clear: [], p5Full: [], p5OwnFull: ['max'],
      keepTitle: [], keepSub: [], keepPick: [], keepCount: ['n'], keepLater: [], keepDone: ['album'], keepNone: [], fromBag: [], fromDrop: [],
      shelfOwn: ['n'], shelfOwnSub: [], shelfOwnEmpty: [], shelfKnown: ['n', 'total'], shelfKnownSub: [], storeTag: [] };
    for (const [k, ph] of Object.entries(need)) ok(typeof SD[k] === 'string' && SD[k] && ph.every(x => SD[k].includes('{' + x + '}')), 'seeds.ui.' + k + (ph.length ? '（要有 ' + ph.map(x => '{' + x + '}').join('') + '）' : ''));
    ok(C.seedsTag === '新', 'C.seedsTag'); }
  // 無限試煉的畫面字（第二棒 ui.js 用）：{x} 的佔位要在
  const TU = (C.trial || {}).ui || {};
  const NEED_UI = { prologue: [], pos: ['{n}'], round: ['{r}'], elite: [], boss: [], toCheckpoint: ['{n}'], checkpoint: ['{n}'], retryLeft: ['{n}'], next: ['{n}', '{name}'],
    guestDone: [], guestCur: [], guestLater: [], hasAce: [], hp: ['{n}', '{max}'], heal: ['{n}'], level: ['{n}'], xp: ['{n}', '{need}'], atk: ['{n}'], def: ['{n}'], maxHp: ['{n}'],
    atkShort: ['{n}'], defShort: ['{n}'], cont: [], abandon: [], abandonWarn: ['{where}'], lastSummary: [], shelfNew: [],
    game: [], atkHelp: ['{n}'], defHelp: ['{n}', '最多擋一半'], eAtkHelp: ['{n}'], mainAttr: ['{attr}'],
    toRecord: ['{n}', '破紀錄'], streak: ['{n}'], closeWin: ['險勝'] };   // 第 A 波 4：再贏 N 位破紀錄、連勝小章、險勝章
  for (const [k, ph] of Object.entries(NEED_UI)) ok(typeof TU[k] === 'string' && TU[k] && ph.every(x => TU[k].includes(x)), 'trial.ui.' + k + ' 要是字串' + (ph.length ? '、含 ' + ph.join(' ') : ''));
  ok(Array.isArray(TU.retryMenu) && TU.retryMenu.length === 2 && TU.retryMenu.every(x => typeof x === 'string' && x), 'trial.ui.retryMenu：說情兩顆（再一場／到這裡就好）');
  ok(TU.pos === '第 {n} 位', 'trial.ui.pos＝「第 {n} 位」（店主：頂欄只寫第 n 位）');
  const NT = (C.trial || {}).notes || {};
  ok(['atk', 'def', 'eAtk', 'eDef'].every(k => typeof NT[k] === 'string' && NT[k].includes('{n}')), 'trial.notes：atk／def／eAtk／eDef 結果行那句（含 {n}）');
  const SM = C.summary || {};
  const NEED_SM = { title: [], reached: ['{n}'], streak: ['{n}'], taken: ['{n}'], wins: ['{n}'], none: [], best: ['{n}'], newRecord: [], checkpoints: ['{list}'], again: [], more: ['{n}'],
    toBreak: ['{n}', '破紀錄'], closeHp: ['{n}'], flipBy: ['{k}', '{e}', '{p}', '翻盤'], flipAt: ['{k}', '翻盤'] };   // 第 A 波 4：差一點摘要
  const LU = (C.trial || {}).levelUp || {};
  ok(['atkSub', 'defSub', 'hpSub'].every(k => typeof LU[k] === 'string' && LU[k].includes('{n}')) && /剋中/.test(LU.atkSub) && /最多擋一半/.test(LU.defSub),
    'trial.levelUp：atkSub／defSub／hpSub 含 {n}，說清楚加的是什麼（剋中時多扣他、被扣時少扣、最多擋一半；審查 #11）');
  for (const [k, ph] of Object.entries(NEED_SM)) ok(typeof SM[k] === 'string' && SM[k] && ph.every(x => SM[k].includes(x)), 'summary.' + k + ' 要是字串' + (ph.length ? '、含 ' + ph.join(' ') : ''));
  ok(SM.reached === '走到第 {n} 位' && SM.streak === '最多連贏 {n} 位' && SM.taken === '收了 {n} 張' && SM.best === '最遠：第 {n} 位', 'summary：店主的「走到第 23 位・最多連贏 12 位・收了 9 張」「最遠：第 23 位」');
  let L = null; try { L = JSON.parse(fs.readFileSync(path.join(LAB, 'shops', 'dip.json'), 'utf8')); } catch (_) { L = null; }
  for (const m of scriptProblems(C, L)) bad.push(m);
  for (const m of tutorialProblems(C)) bad.push(m);
  const enemyNames = Object.values(C.enemies).map(e => e.name);
  ok(C.names.length >= 20 && C.names.every(n => !enemyNames.includes(n) && [...n].length <= 8), 'names：不能用客人的名字、≤8 字');
  ok(C.avatarsFallback.length === 6, 'avatarsFallback 要 6 組'); C.avatarsFallback.forEach((a, k) => avatarOk(a, 'avatarsFallback[' + k + ']'));
  return bad;
}

// ================================================================================================
// 箱子（FIXLIST 4／5／8＋X／Y 契約；bins.js 是契約形狀＝有 feature 那一區時才查）。匯出給 engine.test 查 fixture
//   十六區 { key, label, zh, pool, front }（v5 店面改版：POP 改 CITY POP、加 INDIE ROCK／INDIE POP）；分類箱的 pool 都是那一類（第一個曲風＝genre-tree 頂層、台灣地區＝tw）；FEATURE 只有史詩／傳奇；
//   沒有頂點卡；front 的卡都在；30 晚 newRun 每區都上得到 4–6 張（FEATURE 2–3）、全店不重複（lot 關）；一檔貨開著時第 1 檔每箱抽得滿配額
// ================================================================================================
export const BIN_LABELS = { jazz: ['JAZZ', '爵士'], tw: ['TW', '台灣'], rock: ['ROCK', '搖滾'], elec: ['ELEC', '電子'], soul: ['SOUL', '靈魂放克'],
  hiphop: ['HIP-HOP', '嘻哈 R&B'], citypop: ['CITY POP', '城市流行'], classical: ['CLASSICAL', '古典'], world: ['WORLD', '世界'], folk: ['FOLK', '民謠'],
  indierock: ['INDIE ROCK', '獨立搖滾'], indiepop: ['INDIE POP', '獨立流行'], blues: ['BLUES', '藍調'],
  new: ['NEW', '新進'], feature: ['FEATURE', '店長推薦精選'], picks: [null, '店長推薦'] };
export function binsProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const B = C.bins || {}, CARDS = C.cards || {};
  let tops = null; try { tops = JSON.parse(fs.readFileSync(path.join(ROOT, 'genre-tree.json'), 'utf8')).genres.map(g => g.id); } catch (_) { tops = null; }
  ok(sameSet(Object.keys(B), Object.keys(BIN_LABELS)), 'bins 的鍵要剛好是契約的 16 區：' + Object.keys(BIN_LABELS).join(' ') + '（現在 ' + Object.keys(B).join(' ') + '）');
  if (tops) ok(sameSet(Object.keys(E.GENRE_BIN), tops), 'engine GENRE_BIN 的鍵＝genre-tree.json 頂層十類');
  const CATS = Object.values(E.GENRE_BIN).concat(['tw']);
  for (const [k, [label, zh]] of Object.entries(BIN_LABELS)) {
    const b = B[k], w = 'bins.' + k;
    if (!ok(b, w + '：沒有這一區')) continue;
    ok(b.key === k && b.zh === zh && typeof b.label === 'string' && b.label && (label == null || b.label === label), w + '：key／label／zh 要是 ' + k + '／' + (label || '（英文）') + '／' + zh);
    ok(Array.isArray(b.pool) && b.pool.length && new Set(b.pool).size === b.pool.length, w + '：pool 要有卡、不重複');
    ok(Array.isArray(b.front) && b.front.every(id => CARDS[id]), w + '：front 的卡都要在 cards.js');
    for (const id of b.pool || []) {
      const c = CARDS[id];
      if (!ok(c, w + '：找不到卡 ' + id)) continue;
      ok(!c.tier, w + '：' + id + ' 是頂點卡（v4 不上架）');
      if (CATS.includes(k)) ok(E.categoryOf(c) === k, w + '：' + id + ' 的分類是 ' + E.categoryOf(c) + '（第一個曲風 ' + (c.genres || [])[0] + '、地區 ' + c.region + '）');
      if (k === 'feature') ok(['epic', 'legendary'].includes(E.rarity(c)), w + '：' + id + ' 是 ' + E.rarity(c) + '（FEATURE 只放史詩／傳奇）');
      if (tops && c.region !== 'tw') ok(tops.includes((c.genres || [])[0]), w + '：' + id + ' 的第一個曲風 ' + (c.genres || [])[0] + ' 不是 genre-tree 頂層');
    }
  }
  // 30 晚上貨：每區都上得滿下限（全店不重複之後）。舊補貨（每輪 4–6、FEATURE 2–3）用 lot 關驗——一檔貨（第 B 波）關掉時退回的就是這條路
  const short = {}, Coff = Object.assign({}, C, { lot: Object.assign({}, C.lot || {}, { on: false }) });
  for (let s = 1; s <= 30; s++) {
    const run = E.newRun(Coff, { seedKey: 'bins-check-' + s, nightNo: 1 + (s % 3), ace: TIERS[s % 3] });
    const all = Object.values(run.shop.bins).flat();
    ok(new Set(all).size === all.length, '第 ' + s + ' 晚：全店有重複的唱片');
    for (const [k, st] of Object.entries(run.shop.bins)) if (st.length < (k === 'feature' ? 2 : 4)) short[k] = Math.min(short[k] == null ? 99 : short[k], st.length);
  }
  for (const [k, n] of Object.entries(short)) bad.push('bins.' + k + '：有幾晚只上得到 ' + n + ' 張（扣掉名盤、包包、特價箱、別區先拿的、稀有度不對的之後不夠；pool 要再多一點）');
  // 一檔貨（第 B 波 SPEC-B §3；C.lot.on）：30 趟的第 1 檔（策展池）每箱都抽得滿配額（engine.lotQuota）、全檔不重複；第 1 位架上每箱 show 張（FEATURE featureShow）
  if (E.lotQuota && (C.lot || {}).on !== false) {
    const L = Object.assign({}, E.LOT || {}, C.lot || {}), Q = E.lotQuota(C), lshort = {};
    for (let s = 1; s <= 30; s++) {
      const run = E.newRun(C, { seedKey: 'bins-check-' + s, nightNo: 1 + (s % 3), ace: TIERS[s % 3] }), lot = run.shop.lot;
      if (!ok(lot && lot.bins, '第 ' + s + ' 趟：一檔貨開著卻沒有 run.shop.lot')) continue;
      const all = Object.values(lot.bins).flat();
      ok(new Set(all).size === all.length, '第 ' + s + ' 趟：第 1 檔有重複的唱片');
      for (const [k, st] of Object.entries(lot.bins)) if (st.length < (Q[k] | 0)) lshort[k] = Math.min(lshort[k] == null ? 99 : lshort[k], st.length);
      for (const [k, st] of Object.entries(run.shop.bins)) if (run.wall16 && k === 'picks') ok(st.length === C.v16.wall.n, '第 ' + s + ' 趟：牆上的頂點名盤 ' + st.length + ' 張（要 ' + C.v16.wall.n + '）');   // v16：牆上那十張另外抽
        else ok(st.length === Math.min(k === 'feature' ? L.featureShow : L.show, (lot.bins[k] || []).length), '第 ' + s + ' 趟：' + k + ' 第 1 位架上 ' + st.length + ' 張');
    }
    for (const [k, n] of Object.entries(lshort)) bad.push('bins.' + k + '：第 1 檔（策展池）有幾趟只抽得到 ' + n + ' 張、配額 ' + Q[k] + '（pool 要再多一點，或調 C.lot）');
  }
  return bad;
}

// ================================================================================================
// 活店（SPEC-H §2、§5.7、§5.8、§6.2、§7.4、附錄 A；匯出 crowdProblems(C, E)、crowdNotes(C)）：LD1–LD4（LD5＝scriptProblems 的 r1 退役）
//   LD1 名冊：C.regulars 6 位、名字、外觀合法、聲音、likes 是 dip.json crowd.stops 的 id、weight／encW 合法、行家只有周姐；C.crowd（附錄 A 的形狀、路人 4 套、
//       熱點＝dip.json crowd.hot）、C.encounter（第一階段 on:false、reward shelf｜bag、不另設拿錢數字）、C.crowdUi 第一階段三句＋第二階段切磋 14 句（enc*：空格、唱片櫃／包包兩版）。
//   LD2 撞造型：帽子分族比（挑戰者用到哪幾族由 C.enemies 的外觀算出來，皇冠族一律禁），上衣不准 apron／suit，不跟任何挑戰者、老闆、玩家預設外觀完全相同；
//       熟客 6＋路人 4 彼此也不准完全相同。
//   LD3 台詞 C.chat／C.ownerChat：id 全域唯一、who／cat／need 合法、空格白名單、防編造（手寫句沒有拉丁字母、阿拉伯數字、《》、兩個以上中文數字＋年、事實字、
//       寫死流派名；「這箱＋聲音描述」要 need.at；樣板拿掉空格後沒有數字與拉丁字母、《》只包 {album}、{year}／{decade} 後 3 字內沒有盤／壓、
//       評價字跟 need 的軸對得上、說「在哪一箱」的知識樣板要 onShelf）、每泡字數；每類句數 ≥ §5.7 第一階段表（棒 3b 搬句後一律驗）；
//       第二階段切磋（棒 3d）：每位 嗆 encDare 3、接了 encYes 1、改天 encNo 2、沒理他 encLapse 1、他輸了 encLose 2、他贏了 encWin 2、作廢 encVoid 1（§5.7）；
//       切磋類單泡、沒有空格、不帶 need（導演硬指定 ctx.cat；encView 把字原樣交給 duel.js，空格不會被填）；trip 的 need.encWon／encLost 只准 true、只用在熟客的 trip、
//       一句只帶一個，五位各 encWon 1＋encLost 1、周姐合計 ≥1（§5.7「6＋2」「3＋1」），這兩類不算進第一階段 trip 的 6／3 句；draft 佔位不准了（棒 3d 已搬齊）。
//       C.crowdFact（卡片空格怎麼填）：十類曲風中文＝主站 genre-tree.json 頂層 zh、卡池每張的 genres[0]／region／tune 都對得到、樣板只用表上有的空格、
//       發行年下限、三軸字＝經典／冷門／硬蕊（填不出來＝null 由導演給、chatPick usable 判掉，不准預設字）。
//       收藏通則字（首版、音質、最好…）的警告清單歸 lint-copy（棒 3b），這裡不重複。
//   LD4 熟客牌組：7 張不重複、都是核心卡（有封面、試聽、藝人介紹）、非頂點卡、不跟主線客人／老闆四張／特價箱／王牌／其他熟客重複；
//       主屬性 deckMain＝main、嚴格峰值落在主屬性 ≥4 張、≥4 張在他愛停那幾箱；taste／honesty／tune／off 合法。
// ================================================================================================
const REG_IDS = ['xiaoyu', 'akai', 'datou', 'afang', 'laochen', 'zhoujie'];
const EXPERT_ID = 'zhoujie';
const CROWD_STOPS = ['c-rock', 'c-soul', 'c-citypop', 'c-world', 'c-elec', 'c-hiphop', 'c-classical', 'c-folk', 'c-listen', 'c-pay'];   // dip.json 沒有 crowd 段時的退路（§4.1）
const HAT_FAMILY = { phones: '耳機族', bigphones: '耳機族', neckphones: '耳機族', beanie: '毛帽族', pompom: '毛帽族', cap: '鴨舌帽族', capback: '鴨舌帽族', trucker: '鴨舌帽族',
  beret: '貝雷帽', fedora: '紳士帽族', tophat: '紳士帽族', crown: '皇冠' };
const HAT_ALWAYS_BANNED = ['皇冠'];      // e7 品味之神保留（random 也不出）
const TOP_BANNED = ['apron', 'suit'];    // 老闆、二手店老闆／傳說藏家
const WAVES = ['sine', 'square', 'sawtooth', 'triangle'];
const CHAT_CATS = {
  regular: ['hello', 'again', 'chat', 'dig', 'shelf', 'trip', 'close', 'mem', 'busy'],
  expert: ['hello', 'again', 'chat', 'trip', 'close', 'mem', 'busy', 'loreIn', 'loreOut', 'fact'],
  enc: ['encDare', 'encYes', 'encNo', 'encLapse', 'encLose', 'encWin', 'encVoid'],   // 第二階段（棒 3d）
  passer: ['chat'], owner: ['chat', 'trip']
};
// §5.7 第一階段句數（hello 算泡泡數，其他算句數）；老闆 chat 22＝閒聊 12（沒有 need.met）＋店裡的事 10（need.met）
//   第二階段（棒 3d）：enc＝每位熟客（含周姐）切磋七類；tripEnc＝trip 的切磋輸贏（regular 各 1＋1；expert 兩類合計 ≥1，鍵 any）
export const CHAT_TARGET = {
  regular: { hello: 2, again: 6, chat: 12, dig: 8, shelf: 4, trip: 6, close: 3, mem: 3, busy: 2 },
  expert: { hello: 2, again: 6, chat: 8, trip: 3, close: 3, mem: 3, busy: 2, loreIn: 10, loreOut: 4, fact: 20 },
  passer: { chat: 30 }, owner: { chat: 22, trip: 8 }, ownerMet: 10,
  enc: { encDare: 3, encYes: 1, encNo: 2, encLapse: 1, encLose: 2, encWin: 2, encVoid: 1 },
  tripEnc: { regular: { encWon: 1, encLost: 1 }, expert: { any: 1 } }
};
const SPAR_NEED = ['encWon', 'encLost'];   // trip 的切磋輸贏（第二階段）
// C.crowdUi 第二階段切磋字：鍵 → 要有的空格（其他空格不准；邀請面板、對決頂欄、戰利品列、唱片櫃小籤）
const SPAR_UI = { encTitle: ['name'], encRisk: [], encRewardShelf: ['name', 'cash'], encRewardBag: ['name', 'cash'], encBtnYes: [], encBtnNo: [], encTop: ['name'],
  encSkip: ['cash'], encLootShelf: ['name'], encLootBag: ['name'], encShelfToast: [], encVoidNote: [], encWait: [], encSrc: [],
  // 審查修正 p2b：他的唱片你大多收過了（卡池補）的兩版、短局一行、第一次老闆提示、對決頂欄小字
  encRewardShelfAny: ['cash'], encRewardBagAny: ['cash'], encLootShelfAny: ['name'], encLootBagAny: ['name'], encShort: [], encHint: ['name'], encTopSub: [], encLootNote: ['name'] };
const TRIP_NEED = { posGte: 'int', posLte: 'int', streakGte: 'int', bagGte: 'int', hpHalf: 'bool', retried: 'bool', dare: 'bool', firstRun: 'bool', newFar: 'bool', encWon: 'bool', encLost: 'bool', ace: 'ace' };
const HOLES_HAND = ['title', 'pos', 'last', 'far', 'name'];
const HOLES_CARD = ['artist', 'album', 'year', 'decade', 'genre', 'bin', 'region', 'tune', 'axis'];
const TEMPLATE_CATS = ['shelf', 'fact', 'loreIn', 'loreOut'];
const FACT_HAND = /年代|得獎|葛萊美|金曲|銷量|賣了.*張|排行|榜|出道|解散|團員|製作人|廠牌|首張|最後一張|遺作|影響了/;
const FACT_TEMPLATE = /首張|最後一張|得獎|葛萊美|金曲|銷量|賣了.*張|排行|榜|出道|解散|團員|製作人|廠牌|遺作|影響了|名盤|百大專輯|首版|原版|壓片|音質/;
const FLOW_NAMES = /經典流|冷門流|硬蕊流|異端流|殿堂|流亡/;
const ZH_YEAR = /[〇零一二三四五六七八九十]{2,}年/;
const THIS_BIN = /這箱|這區|這排|這邊的/;
const SOUND = /鼓|貝斯|吉他|人聲|唱腔|節奏|旋律|編曲|合成器|弦樂|取樣|鋼琴|管樂|和聲/;
const EVAL = { o: /冷門|知道的人不多|少人知道/, h: /硬蕊|入耳|門檻|難入口|慢慢聽/, c: /經典|很多人|大家都/ };
const clen2 = s => [...String(s)].length;
const holesOf = s => [...String(s).matchAll(/\{([a-zA-Z]+)\}/g)].map(m => m[1]);
const noHoles = s => String(s).replace(/\{[a-zA-Z]+\}/g, '');
const normKey = s => String(s || '').normalize('NFC').trim().toLowerCase();
function introShardOf(key) { let h = 0x811c9dc5; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h % 64; }   // ＝dip-artist-intro.js shardOf
function artistIntro() {
  const dir = path.join(ROOT, 'data', 'artist-intros'), cache = {};
  if (!fs.existsSync(path.join(dir, 'manifest.json'))) return null;
  return artist => {
    const k = normKey(artist), s = introShardOf(k);
    if (!(s in cache)) { try { cache[s] = JSON.parse(fs.readFileSync(path.join(dir, String(s).padStart(2, '0') + '.json'), 'utf8')).entries || {}; } catch (_) { cache[s] = {}; } }
    return !!cache[s][k];
  };
}
function crowdLayout() { try { return JSON.parse(fs.readFileSync(path.join(LAB, 'shops', 'dip.json'), 'utf8')).crowd || null; } catch (_) { return null; } }

export function crowdProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const R = C.regulars, CARDS = C.cards || {};
  if (!ok(R && typeof R === 'object', 'LD1：C.regulars（活店熟客名冊）沒有')) return bad;
  const Ch = require(path.join(LAB, 'chars.js'));
  const LC = crowdLayout();
  const stops = LC && Array.isArray(LC.stops) ? LC.stops : null;
  const stopIds = stops ? stops.map(s => s && s.id) : CROWD_STOPS;
  const stopBin = {}; (stops || []).forEach(s => { if (s && s.bin) stopBin[s.id] = s.bin; });

  // ---- LD1 名冊 ----
  ok(JSON.stringify(Object.keys(R)) === JSON.stringify(REG_IDS), 'LD1：C.regulars 要剛好是 ' + REG_IDS.join(' ') + '（照這個順序），現在 ' + Object.keys(R).join(' '));
  const names = new Set();
  const lookOk = (look, w) => {
    if (typeof look === 'string') return ok(Ch.cast().includes(look), w + '：look「' + look + '」不是 chars.js 的 npc id');
    if (!ok(look && typeof look === 'object' && !Array.isArray(look), w + '：look 要是 npc id 或 spec 物件')) return false;
    ok(!('head' in look) && !('shirt' in look) && !('pants' in look), w + '：look 要寫新 spec（不是舊捏角色的 head／shirt／pants）');
    const n = Ch.normalize(look), FIELDS = Object.keys(Ch.DEFAULT).filter(k => k !== 'v');
    let good = true;
    for (const [k, v] of Object.entries(look)) {
      if (!ok(FIELDS.includes(k), w + '：look.' + k + ' 不是 chars.js 的欄位')) { good = false; continue; }
      if (!ok(n[k] === v, w + '：look.' + k + '＝' + v + ' chars.js 不認得（normalize 換成 ' + n[k] + '）')) good = false;
    }
    return good;
  };
  const voiceOk = (v, w) => ok(v && Number.isFinite(v.freq) && v.freq >= 80 && v.freq <= 2000 && WAVES.includes(v.wave) && (v.jitter == null || (Number.isFinite(v.jitter) && v.jitter >= 0)),
    w + '：voice 要 { freq 80–2000, wave ' + WAVES.join('／') + '（jitter 可省） }');
  for (const id of REG_IDS) {
    const r = R[id], w = 'LD1 regulars.' + id;
    if (!ok(r, w + '：沒有')) continue;
    ok(typeof r.name === 'string' && clen2(r.name) >= 1 && clen2(r.name) <= 4 && !names.has(r.name) && !/[A-Za-z0-9]/.test(r.name), w + '：name（1–4 字、不重複）');
    names.add(r.name);
    lookOk(r.look, w);
    voiceOk(r.voice, w);
    ok(Array.isArray(r.likes) && r.likes.length >= 1 && r.likes.length <= 4 && new Set(r.likes).size === r.likes.length && r.likes.every(s => stopIds.includes(s)),
      w + '：likes 要是 1–4 個不重複的 crowd.stops id（' + stopIds.join(' ') + '），現在 ' + JSON.stringify(r.likes));
    ok(Number.isFinite(r.weight) && r.weight > 0 && r.weight <= 3, w + '：weight（推門抽人的權重）要 >0、≤3');
    ok(Number.isInteger(r.encW) && r.encW >= 1 && r.encW <= 5, w + '：encW（切磋「嗆」的權重）要是 1–5 的整數');
    ok(!('expert' in r) || (id === EXPERT_ID && r.expert === true), w + '：expert 只准周姐（crowd-core EXPERT＝' + EXPERT_ID + '）');
    const en = r.enc || {};
    if (!ok(r.enc && typeof r.enc === 'object', w + '：enc 沒有')) continue;
    ok(Number.isInteger(en.off) && en.off >= -12 && en.off <= 12, w + '：enc.off（棋力）要是 −12～+12 的整數（p2b：照 sim 量到的勝率排個性順序，牌組強弱不同要補）');
    ok(ATTRS.includes(en.main), w + '：enc.main 要是 c／o／h');
    ok(/^[coh]{3}$/.test(en.taste || '') && new Set(en.taste).size === 3 && en.taste[0] === en.main, w + '：enc.taste 要是 coh 的排列、主屬性開頭');
    ok(C.honesty && Object.prototype.hasOwnProperty.call(C.honesty, en.honesty), w + '：enc.honesty 要是 C.honesty 的鍵');
    ok(TUNE_CELLS.includes(en.tune), w + '：enc.tune 要是 C.tunes 八格之一');
  }
  ok(R[EXPERT_ID] && R[EXPERT_ID].expert === true, 'LD1：周姐要標 expert:true（行家）');
  // C.crowd（附錄 A）
  const CR = C.crowd || {};
  const rng = (a, lo) => Array.isArray(a) && a.length === 2 && a.every(Number.isFinite) && a[0] <= a[1] && a[0] >= (lo == null ? 0 : lo);
  ok(typeof CR.on === 'boolean', 'LD1：C.crowd.on 要是 true／false');
  ok(Number.isInteger(CR.max) && CR.max >= 1 && CR.max <= 3, 'LD1：C.crowd.max（同時走動）1–3');
  ok(Number.isInteger(CR.firstRunFrom) && CR.firstRunFrom >= 1, 'LD1：C.crowd.firstRunFrom');
  ok(Array.isArray(CR.startInside) && CR.startInside.every(x => Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 0 && x[0] <= (CR.max || 3) && x[1] >= 0)
    && Math.abs(CR.startInside.reduce((t, x) => t + x[1], 0) - 1) < 1e-9, 'LD1：C.crowd.startInside 機率加起來要 1、人數 ≤ max');
  ok(CR.doorEvent && rng(CR.doorEvent.after) && CR.doorEvent.earlyLeave > 0 && CR.doorEvent.earlyLeave < 1, 'LD1：C.crowd.doorEvent');
  ok(rng(CR.gap, 1) && rng(CR.refill, 1), 'LD1：C.crowd.gap／refill 是 [min,max] 毫秒');
  ok(CR.doorLock && ['afterGuest', 'afterSwing', 'swing'].every(k => Number.isFinite(CR.doorLock[k]) && CR.doorLock[k] > 0), 'LD1：C.crowd.doorLock');
  ok(CR.kinds && CR.kinds.regular > 0 && CR.kinds.passer > 0, 'LD1：C.crowd.kinds（熟客／路人）');
  ok(Number.isFinite(CR.recent) && CR.recent >= 0, 'LD1：C.crowd.recent');
  const ST = CR.stops || {};
  ok(Array.isArray(ST.n) && ST.n.every(x => Number.isInteger(x[0]) && x[0] >= 1 && x[0] <= 3 && x[1] > 0) && rng(ST.dig, 1) && rng(ST.listen, 1) && rng(ST.pay, 1), 'LD1：C.crowd.stops（站數權重、各種停留毫秒）');
  ok(CR.likeW > 0 && CR.otherSide > 0 && CR.payP >= 0 && CR.payP <= 1 && CR.speed > 0 && CR.yieldSpeed >= CR.speed, 'LD1：C.crowd.likeW／otherSide／payP／speed／yieldSpeed');
  const TK = CR.talk || {};
  ok(Number.isInteger(TK.beatsPerVisit) && TK.beatsPerVisit >= 1 && Number.isInteger(TK.passerBeats) && TK.ringK > 0 && TK.ringK <= 1 && TK.trip >= 0 && TK.trip <= 1 && TK.loreP >= 0 && TK.loreP <= 1
    && Number.isInteger(TK.closeAt) && Number.isInteger(TK.memAt), 'LD1：C.crowd.talk 的數字');
  ok(TK.w && Object.keys(TK.w).every(k => CHAT_CATS.regular.includes(k)) && TK.expert && Object.keys(TK.expert).every(k => k === 'know' || CHAT_CATS.expert.includes(k)), 'LD1：C.crowd.talk.w／expert 的鍵要是台詞分類（周姐另有 know）');
  const BB = CR.bubble || {};
  ok(BB.min > 0 && BB.max >= BB.min && BB.holdMore > 0 && BB.narrowW > 0 && BB.quoteW >= BB.narrowW && BB.sideIfCover > 0 && BB.sideIfCover <= 1, 'LD1：C.crowd.bubble');
  ok(CR.hot && Array.isArray(CR.hot.rel) && CR.hot.rel.length === 4 && Number.isFinite(CR.hot.minY), 'LD1：C.crowd.hot');
  if (LC && LC.hot) ok(JSON.stringify(LC.hot) === JSON.stringify(CR.hot), 'LD1：C.crowd.hot 要＝shops/dip.json crowd.hot（一份數字兩處寫，改一邊要改另一邊）：' + JSON.stringify(LC.hot) + ' vs ' + JSON.stringify(CR.hot));
  ok(CR.title && CR.title.max >= 0 && CR.title.max <= 1 && Number.isFinite(CR.title.minY) && rng(CR.title.move, 1), 'LD1：C.crowd.title（標題回訪最多 1 位）');
  ok(CR.warm && CR.warm.batchMs > 0 && CR.warm.maxWait > 0, 'LD1：C.crowd.warm');
  ok(Array.isArray(CR.passers) && CR.passers.length === 4, 'LD1：C.crowd.passers 要 4 套凍結外觀（§2.3）');
  (CR.passers || []).forEach((p, k) => ok(p && typeof p === 'object', 'LD1：C.crowd.passers[' + k + '] 要是 spec 物件（凍結，不在執行期隨機）') && lookOk(p, 'LD1 crowd.passers[' + k + ']'));
  // C.encounter（附錄 A；第二階段才開）
  const EN = C.encounter || {};
  ok(typeof EN.on === 'boolean', 'LD1：C.encounter.on 要是 true／false（第一階段 false）');
  ok(['shelf', 'bag'].includes(EN.reward), 'LD1：C.encounter.reward 要是 shelf｜bag（§15 拍板題）');
  ok(Number.isInteger(EN.from) && EN.from >= 1 && EN.p > 0 && EN.p <= 1 && Number.isInteger(EN.perRound) && EN.perRound >= 1, 'LD1：C.encounter.from／p／perRound');
  ok(Array.isArray(EN.slots) && EN.slots.length && EN.slots.every(i => [0, 1, 2].includes(i)), 'LD1：C.encounter.slots 只准一般客人位 0–2（菁英、藏家位不出）');
  ok(EN.lapse > 0 && EN.short > 0 && EN.short <= 1, 'LD1：C.encounter.lapse／short');
  // 下半（主線 11-21 裁定：牌組身分跟強度分開）：強度＝等效位數（pos＋熟客 off＋posAdd）的客人參數＋短局；熟客一律出自己那 7 張（engine sparDeck 只補星）
  // posAdd：0–60 的整數（全程同一個位移）或照位數走的折線 [[第幾位, 位移], …]（第幾位 1–200 遞增、位移 0–60、2–12 個點；p2b 審查修正：全程 +31 前期太難後段太好打）
  const PA = EN.posAdd, paOk = !('posAdd' in EN) || (Number.isInteger(PA) && PA >= 0 && PA <= 60) ||
    (Array.isArray(PA) && PA.length >= 2 && PA.length <= 12 && PA.every((k, i) => Array.isArray(k) && k.length === 2 && Number.isInteger(k[0]) && k[0] >= 1 && k[0] <= 200 && Number.isInteger(k[1]) && k[1] >= 0 && k[1] <= 60 && (i === 0 || k[0] > PA[i - 1][0])));
  ok(paOk, 'LD1：C.encounter.posAdd（切磋強度的位移）要是 0–60 的整數，或 [[第幾位, 位移], …] 折線（第幾位遞增、位移 0–60）：' + JSON.stringify(PA));
  // tierAdd（合併審查 F2）：試煉第 k 階切磋客人再多幾位等效位數（第 0 階一律 0）——0–60 的整數（第 1 階起都一樣）或 [[第幾階, 位移], …] 折線（第幾階 1–試煉階數、遞增、位移 0–60、2–12 個點）
  const TA = EN.tierAdd, nT = ((C.trial || {}).tiers || []).length, taOk = !('tierAdd' in EN) || (Number.isInteger(TA) && TA >= 0 && TA <= 60) ||
    (Array.isArray(TA) && TA.length >= 2 && TA.length <= 12 && TA.every((k, i) => Array.isArray(k) && k.length === 2 && Number.isInteger(k[0]) && k[0] >= 1 && k[0] <= nT && Number.isInteger(k[1]) && k[1] >= 0 && k[1] <= 60 && (i === 0 || k[0] > TA[i - 1][0])));
  ok(taOk, 'LD1：C.encounter.tierAdd（試煉階級的切磋位移）要是 0–60 的整數，或 [[第幾階, 位移], …] 折線（第幾階 1–' + nT + ' 遞增、位移 0–60）：' + JSON.stringify(TA));
  ok(!('tierFrom' in EN) || (Number.isInteger(EN.tierFrom) && EN.tierFrom >= 1 && EN.tierFrom <= 200), 'LD1：C.encounter.tierFrom（第幾位起加試煉階級的切磋位移）要是 1–200 的整數：' + EN.tierFrom);
  ok(EN.short >= 0.5 && EN.short <= 0.9, 'LD1：C.encounter.short（短局比例）要在 0.5–0.9（太短一兩手就打完、1＝不是短局）：' + EN.short);
  ok(!('ace' in EN) || typeof EN.ace === 'boolean', 'LD1：C.encounter.ace（試調旗標：照一般客人機率帶名盤）要是 true／false');
  const ENC_KEYS = ['on', 'reward', 'from', 'p', 'perRound', 'slots', 'lapse', 'short', 'noDareRound', 'noStall', 'posAdd', 'tierAdd', 'tierFrom', 'ace', 'deckAt'];
  ok(Object.keys(EN).every(k => ENC_KEYS.includes(k)), 'LD1：C.encounter 有不認得的鍵（engine sparCfg 不讀）：' + Object.keys(EN).filter(k => !ENC_KEYS.includes(k)).join(' '));
  ok(!('cash' in EN) && !('skipCash' in EN) && ((C.waveC || {}).loot || {}).skipCash > 0, 'LD1：切磋不收改拿的錢＝C.waveC.loot.skipCash（不另設）');
  // C.crowdUi 第一階段三句
  const CU = C.crowdUi || {};
  ok(['intro', 'expertIntro', 'src'].every(k => typeof CU[k] === 'string' && CU[k]), 'LD1：C.crowdUi.intro／expertIntro／src');
  ok(/熟客/.test(CU.intro || '') && /周姐/.test(CU.expertIntro || '') && /\{artist\}/.test(CU.src || ''), 'LD1：crowdUi.intro 講「熟客」、expertIntro 講周姐、src 有 {artist}');
  ok(typeof CU.passer === 'string' && CU.passer, 'LD1：C.crowdUi.passer（路人泡泡第一行）');
  ok(['新', '店主', '原句'].includes(C.crowdUiTag), 'LD1：crowdUiTag');
  // C.crowdUi 第二階段切磋 14 句（棒 3d）：齊全、空格剛好是表上那幾個、唱片櫃／包包兩版各講各的去處
  for (const [k, want] of Object.entries(SPAR_UI)) {
    const v = CU[k], w = 'LD1：C.crowdUi.' + k + '（切磋）';
    if (!ok(typeof v === 'string' && v.trim(), w + ' 要是字串')) continue;
    const hs = holesOf(v);
    ok(hs.length === want.length && want.every(h => hs.includes(h)), w + ' 的空格要剛好是 ' + (want.map(h => '{' + h + '}').join('') || '（沒有）') + '，現在 ' + (hs.map(h => '{' + h + '}').join('') || '（沒有）') + '：' + v);
    if (want.includes('cash')) ok(/\$\{cash\}/.test(v), w + '：錢寫成「${cash}」（「$」字面＋{cash}，照「${n}」的寫法）：' + v);
  }
  ok(['', 'Any'].every(a => /唱片櫃/.test(CU['encRewardShelf' + a] || '') && /唱片櫃/.test(CU['encLootShelf' + a] || '') && /背包/.test(CU['encRewardBag' + a] || '') && /背包/.test(CU['encLootBag' + a] || '')),
    'LD1：crowdUi 切磋獎勵字：Shelf 版講唱片櫃、Bag 版講背包（C.encounter.reward 兩種模式）');
  ok(Object.keys(CU).filter(k => /^enc[A-Z]/.test(k)).every(k => k in SPAR_UI), 'LD1：C.crowdUi 有不認得的切磋鍵：' + Object.keys(CU).filter(k => /^enc[A-Z]/.test(k) && !(k in SPAR_UI)).join(' '));

  // ---- LD2 撞造型 ----
  const specOf = x => typeof x === 'string' ? Ch.npc(x) : x && typeof x === 'object' && ('head' in x || 'shirt' in x) ? Ch.fromDipChar(x) : Ch.normalize(x || {});
  const key = s => JSON.stringify(Ch.normalize(s));
  const chal = Object.entries(C.enemies || {}).map(([id, e]) => [id, specOf(e.avatar || e.spr || 'e0')]);
  const fams = new Set(HAT_ALWAYS_BANNED);
  chal.forEach(([, s]) => { if (HAT_FAMILY[s.hat]) fams.add(HAT_FAMILY[s.hat]); });
  const others = [['老闆', Ch.npc('owner')], ['玩家預設', Ch.DEFAULT]].concat((C.avatarsFallback || []).map((a, k) => ['玩家備用造型 ' + k, Ch.fromDipChar(a)]));
  const looks = REG_IDS.filter(id => R[id]).map(id => ['熟客 ' + id, R[id].look]).concat((CR.passers || []).map((p, k) => ['路人 ' + k, p]));
  const seenLook = new Map();
  for (const [w, look] of looks) {
    const s = specOf(look), f = HAT_FAMILY[s.hat];
    ok(!f || !fams.has(f), 'LD2 ' + w + '：帽子 ' + s.hat + '（' + f + '）跟挑戰者同族（挑戰者用到：' + [...fams].join('、') + '；只剩不在這幾族的帽子）');
    ok(!TOP_BANNED.includes(s.top), 'LD2 ' + w + '：上衣不准 ' + TOP_BANNED.join('／') + '（老闆、二手店老闆、藏家）');
    for (const [eid, cs] of chal) ok(key(cs) !== key(s), 'LD2 ' + w + '：外觀跟挑戰者 ' + eid + ' 完全相同');
    for (const [ow, os] of others) ok(key(os) !== key(s), 'LD2 ' + w + '：外觀跟' + ow + '完全相同');
    ok(!seenLook.has(key(s)), 'LD2 ' + w + '：外觀跟' + seenLook.get(key(s)) + ' 完全相同');
    seenLook.set(key(s), w);
  }

  // ---- LD3 台詞 ----
  const chat = C.chat, own = C.ownerChat;
  if (ok(Array.isArray(chat), 'LD3：C.chat 要是陣列') & ok(Array.isArray(own), 'LD3：C.ownerChat 要是陣列')) {
    const ids = new Set(), count = {};
    const lineOk = (l, w, isOwner) => {
      if (!ok(l && typeof l === 'object', w + '：不是物件')) return;
      ok(typeof l.id === 'string' && /^[A-Za-z0-9_-]+$/.test(l.id) && !ids.has(l.id), w + '：id 必填、只用英數 - _、全域唯一（' + l.id + '）');
      ids.add(l.id);
      const who = l.who, regular = REG_IDS.includes(who), expert = who === EXPERT_ID;
      ok(isOwner ? who === 'owner' : (regular || who === 'passer'), w + '：who 要是' + (isOwner ? ' owner' : ' C.regulars 的鍵或 passer') + '，現在 ' + who);
      const cats = isOwner ? CHAT_CATS.owner : who === 'passer' ? CHAT_CATS.passer : (expert ? CHAT_CATS.expert : CHAT_CATS.regular).concat(CHAT_CATS.enc);
      ok(cats.includes(l.cat), w + '：' + who + ' 的 cat 只准 ' + cats.join('／') + '，現在 ' + l.cat);
      ok(l.tag === '新', w + '：tag 要是「新」（全部進 LINES-REVIEW）');
      ok(l.draft == null, w + '：draft 佔位不准了（第一階段棒 3b、第二階段切磋棒 3d 都已搬齊）');
      const texts = typeof l.text === 'string' ? [l.text] : l.text;
      if (!ok(Array.isArray(texts) && texts.length >= 1 && texts.length <= 3 && texts.every(t => typeof t === 'string' && t.trim()), w + '：text 要是字串或 1–3 個字串（一個＝一個泡泡）')) return;
      const encCat = CHAT_CATS.enc.includes(l.cat);
      const sparTrip = l.cat === 'trip' && l.need && typeof l.need === 'object' && SPAR_NEED.filter(x => x in l.need);   // trip 的切磋輸贏
      ok(l.own == null || (l.own === true && l.cat === 'encLose'), w + '：own 只准 true、只用在 encLose（講「我的唱片」那句；審查修正 p2b）');
      ok(l.out == null || (l.out === true && ['encNo', 'encLapse', 'encWin', 'encVoid'].includes(l.cat)), w + '：out 只准 true、只用在 encNo／encLapse／encWin／encVoid（講要走了那句：說完直接出門）');
      if (encCat) {   // 切磋七類：導演硬指定 ctx.cat、encView 把字原樣給 duel.js（line／intro／lose／win）
        ok(typeof l.text === 'string', w + '：切磋句要單泡（text 是一個字串；對決畫面的 line／intro／lose／win 是單一字串）');
        ok(l.need == null, w + '：切磋句不帶 need（導演硬指定分類；need 不成立就挑不到句子）');
        ok(!holesOf(texts.join('')).length, w + '：切磋句不准有空格（encView 原樣交給 duel.js，不會填）：' + texts.join('／'));
      }
      const k = (isOwner ? 'owner' : who) + '.' + l.cat + (sparTrip && sparTrip.length ? '.' + sparTrip.join('+') : '');
      count[k] = (count[k] || 0) + (l.cat === 'hello' ? texts.length : 1);
      if (isOwner && l.cat === 'chat' && l.need && l.need.met) count['owner.met'] = (count['owner.met'] || 0) + 1;
      // need
      const need = l.need, tpl = !isOwner && TEMPLATE_CATS.includes(l.cat);   // 樣板＝架上樣板 shelf、周姐的 fact／loreIn／loreOut（卡片欄位空格只准用在這幾類）
      if (need != null && ok(need && typeof need === 'object' && !Array.isArray(need) && Object.keys(need).length, w + '：need 要是非空物件')) {
        for (const [nk, nv] of Object.entries(need)) {
          if (nk === 'at') { const at = Array.isArray(nv) ? nv : [nv]; ok(at.length && at.every(s => stopIds.includes(s)), w + '：need.at 要是 crowd.stops 的 id'); continue; }
          if (nk === 'onShelf') { ok(nv === true && l.cat === 'fact', w + '：need.onShelf 只准 true、只用在周姐的知識樣板（fact）'); continue; }
          if (ATTRS.includes(nk)) {
            ok(l.cat === 'fact', w + '：need.' + nk + '（三軸）只用在知識樣板（fact）');
            ok((Number.isInteger(nv) && nv >= 1 && nv <= 7) || /^\s*(>=|<=|>|<|=|==)?\s*[1-7]\s*$/.test(String(nv)) || (Array.isArray(nv) && nv.length === 2), w + '：need.' + nk + ' 要是 1–7、「>=4」或 [lo,hi]');
            continue;
          }
          if (nk === 'met') {
            ok(isOwner, w + '：need.met 只用在老闆句（見過某位熟客）');
            ok(nv === true || (typeof nv === 'string' && REG_IDS.includes(nv)) || (Array.isArray(nv) && nv.length && nv.every(x => REG_IDS.includes(x))), w + '：need.met 要是熟客 id、id 陣列或 true');
            continue;
          }
          if (SPAR_NEED.includes(nk)) {   // 第二階段：trip 的切磋輸贏
            ok(!isOwner && regular && l.cat === 'trip', w + '：need.' + nk + ' 只用在熟客的 trip（切磋輸贏）');
            ok(nv === true, w + '：need.' + nk + ' 只准 true（句子寫成「切磋贏了／輸了」）');
            ok(!(SPAR_NEED.every(x => x in need)), w + '：need.encWon／encLost 一句只帶一個');
            continue;
          }
          const tk = TRIP_NEED[nk];
          if (!ok(tk, w + '：need.' + nk + ' 不認得（只准 ' + Object.keys(TRIP_NEED).concat(['at', 'onShelf', 'o', 'h', 'c', 'met']).join('、') + '）')) continue;
          if (tk === 'int') ok(Number.isInteger(nv) && nv >= 1, w + '：need.' + nk + ' 要是正整數');
          if (tk === 'bool') ok(typeof nv === 'boolean', w + '：need.' + nk + ' 要是 true／false');
          if (tk === 'ace') ok((Array.isArray(nv) ? nv : [nv]).every(t => TIERS.includes(t)), w + '：need.ace 要是 hall／pearl／heresy');
        }
      }
      const N = need || {};
      // 空格白名單
      const allowed = isOwner || !tpl ? HOLES_HAND : HOLES_HAND.concat(HOLES_CARD);
      for (const t of texts) for (const h of holesOf(t)) {
        ok(allowed.includes(h), w + '：空格 {' + h + '} 不准（' + (tpl ? '樣板' : '手寫句') + '只准 ' + allowed.map(x => '{' + x + '}').join('') + '）');
        if (h === 'name') ok(typeof N.met === 'string', w + '：{name} 要配 need.met（指定哪一位熟客）');
      }
      ok(!/\{(?![a-zA-Z]+\})|(?<!\{[a-zA-Z]*)\}/.test(texts.join('')), w + '：大括號沒配對');
      // 防編造
      for (const t of texts) {
        const bare = noHoles(t), n = clen2(bare);
        ok(!FLOW_NAMES.test(t), w + '：不准寫死流派名（用 {title}）：' + t);
        ok(!/——/.test(t), w + '：不准破折號：' + t);
        if (tpl) {
          ok(!/[A-Za-z0-9０-９Ａ-Ｚａ-ｚ]/.test(bare), w + '：樣板拿掉空格後不准有數字、拉丁字母：' + t);
          ok(!/[《》]/.test(String(t).replace(/《\{album\}》/g, '')), w + '：樣板的《》只准包 {album}：' + t);
          ok(!FACT_TEMPLATE.test(t), w + '：樣板不准有事實字／收藏通則（首張、得獎、銷量、團員、製作人、廠牌、排行、影響了、名盤、首版、原版、壓片、音質…）：' + t);
          ok(!/\{(year|decade)\}.{0,3}[盤壓]/.test(t), w + '：{year}／{decade} 後面 3 字內不准有「盤」「壓」（卡池沒有壓片年份，只准說發行）：' + t);
          const has = ATTRS.filter(a => EVAL[a].test(t)), axes = ATTRS.filter(a => a in N);
          ok(has.every(a => axes.includes(a)), w + '：評價字（' + has.map(a => ZH[a]).join('、') + '）要配同一軸的 need（冷門＝o、硬蕊＝h、經典＝c）：' + t);
          if (l.cat === 'fact' && (/\{bin\}/.test(t) || THIS_BIN.test(t))) ok(N.onShelf === true, w + '：說「在哪一箱」的知識樣板要 need.onShelf（那張真的在架上）：' + t);
          ok(n <= 28, w + '：樣板拿掉空格後 ≤28 字，現在 ' + n + '：' + t);
        } else {
          ok(!/[A-Za-z0-9０-９Ａ-Ｚａ-ｚ]/.test(bare), w + '：手寫句不准有拉丁字母、阿拉伯數字（真的藝人、專輯、年份只能從樣板空格來）：' + t);
          ok(!/[《》]/.test(t), w + '：手寫句不准有《》：' + t);
          ok(!ZH_YEAR.test(t), w + '：手寫句不准兩個以上中文數字接「年」（七二年、八〇年代…）：' + t);
          ok(!FACT_HAND.test(t), w + '：手寫句不准有事實字（年代、得獎、銷量、排行、出道、團員、製作人、廠牌、首張、遺作、影響了…）：' + t);
          ok(n <= (who === 'passer' ? 20 : 28), w + '：每泡 ≤' + (who === 'passer' ? 20 : 28) + ' 字，現在 ' + n + '：' + t);
        }
        if (THIS_BIN.test(t) && SOUND.test(t)) ok(Array.isArray(N.at) ? N.at.length : !!N.at, w + '：「這箱」＋聲音描述要綁站位 need.at（換箱就假）：' + t);
      }
    };
    chat.forEach((l, k) => lineOk(l, 'LD3 chat[' + k + '] ' + (l && l.id), false));
    own.forEach((l, k) => lineOk(l, 'LD3 ownerChat[' + k + '] ' + (l && l.id), true));
    // 每類句數 ≥ §5.7 第一階段表（棒 3b 搬句後一律驗；hello 算泡泡數）。老闆講到的熟客要每位都有（need.met 的 id 涵蓋 6 位）
    for (const id of REG_IDS) for (const [cat, want] of Object.entries(id === EXPERT_ID ? CHAT_TARGET.expert : CHAT_TARGET.regular))
      ok((count[id + '.' + cat] | 0) >= want, 'LD3：' + id + ' 的 ' + cat + ' 要 ≥' + want + ' 句（§5.7 第一階段' + (cat === 'trip' ? '；不算切磋輸贏那兩類' : '') + '），現在 ' + (count[id + '.' + cat] | 0));
    // 第二階段切磋（§5.7：每位 12 句＝嗆 3、接了 1、改天 2、沒理他 1、他輸了 2、他贏了 2、作廢 1；trip 切磋輸贏 五位 1＋1、周姐 1）
    for (const id of REG_IDS) {
      for (const [cat, want] of Object.entries(CHAT_TARGET.enc))
        ok((count[id + '.' + cat] | 0) >= want, 'LD3：' + id + ' 的切磋 ' + cat + ' 要 ≥' + want + ' 句（§5.7 第二階段），現在 ' + (count[id + '.' + cat] | 0));
      const won = count[id + '.trip.encWon'] | 0, lost = count[id + '.trip.encLost'] | 0;
      if (id === EXPERT_ID) ok(won + lost >= CHAT_TARGET.tripEnc.expert.any, 'LD3：' + id + ' 的 trip 切磋輸贏（need.encWon／encLost）合計要 ≥' + CHAT_TARGET.tripEnc.expert.any + ' 句（§5.7「3＋1」），現在 ' + (won + lost));
      else for (const [nk, want] of Object.entries(CHAT_TARGET.tripEnc.regular))
        ok((count[id + '.trip.' + nk] | 0) >= want, 'LD3：' + id + ' 的 trip need.' + nk + ' 要 ≥' + want + ' 句（§5.7「6＋2」），現在 ' + (count[id + '.trip.' + nk] | 0));
    }
    for (const [who, T] of [['passer', CHAT_TARGET.passer], ['owner', CHAT_TARGET.owner]]) for (const [cat, want] of Object.entries(T))
      ok((count[who + '.' + cat] | 0) >= want, 'LD3：' + who + ' 的 ' + cat + ' 要 ≥' + want + ' 句（§5.7 第一階段），現在 ' + (count[who + '.' + cat] | 0));
    ok((count['owner.met'] | 0) >= CHAT_TARGET.ownerMet, 'LD3：老闆「店裡的事」（chat＋need.met）要 ≥' + CHAT_TARGET.ownerMet + ' 句，現在 ' + (count['owner.met'] | 0));
    const metWho = new Set(own.filter(l => l && l.need && l.need.met).flatMap(l => [].concat(l.need.met)));
    ok(REG_IDS.every(id => metWho.has(id)), 'LD3：老闆「店裡的事」要每位熟客都有（need.met），缺 ' + REG_IDS.filter(id => !metWho.has(id)).join(' '));
    // 老闆句講到某位熟客的名字，就要 need.met 那位（沒見過的人不能先被講）
    for (const l of own) for (const t of [].concat(l && l.text || [])) for (const id of REG_IDS) {
      const nm = (R[id] || {}).name;
      if (nm && String(t).includes(nm)) ok(l.need && [].concat(l.need.met).includes(id), 'LD3 ownerChat ' + l.id + '：講到「' + nm + '」要 need.met 含 ' + id + '：' + t);
    }
    // 樣板用到的卡片空格都要在 C.crowdFact 的填法表裡（填法見 content.js 註解）
    const usedHoles = new Set(chat.filter(l => l && TEMPLATE_CATS.includes(l.cat)).flatMap(l => [].concat(l.text || []).flatMap(holesOf)).filter(h => HOLES_CARD.includes(h)));
    crowdFactProblems(C, usedHoles).forEach(m => bad.push(m));
  }

  // ---- LD4 熟客牌組 ----
  const hasIntro = artistIntro();
  const taken = new Map();
  Object.entries(C.enemies || {}).forEach(([eid, e]) => (e.deck || []).forEach(id => taken.set(id, '客人 ' + eid)));
  Object.entries(C.gifts || {}).forEach(([t, g]) => (g || []).forEach(id => taken.set(id, '老闆四張 ' + t)));
  ((C.bargain || {}).pool || []).forEach(id => taken.set(id, '特價箱'));
  Object.entries(C.aces || {}).forEach(([t, id]) => taken.set(id, '名盤 ' + t));
  const binAll = k => new Set(((C.bins || {})[k] || {}).all || []);
  for (const id of REG_IDS) {
    const en = (R[id] || {}).enc || {}, w = 'LD4 regulars.' + id + '.enc.deck';
    const deck = en.deck;
    if (!ok(Array.isArray(deck) && deck.length === 7 && new Set(deck).size === 7, w + '：要 7 張不重複，現在 ' + (deck || []).length)) continue;
    const cs = [];
    for (const cid of deck) {
      const c = CARDS[cid];
      if (!ok(c, w + '：找不到卡 ' + cid)) continue;
      cs.push(c);
      ok(!c.pool, w + '：' + cid + ' 要是核心卡（cards.js；有介紹、封面、試聽），不是精選新卡');
      ok(!c.tier, w + '：' + cid + ' 是名盤／頂點卡');
      ok(!taken.has(cid), w + '：' + cid + ' 跟' + taken.get(cid) + '重複');
      if (hasIntro) ok(hasIntro(c.artist), w + '：' + cid + ' 的藝人（' + c.artist + '）在 data/artist-intros 沒有介紹');
      taken.set(cid, '熟客 ' + id);
    }
    if (cs.length !== 7 || !ATTRS.includes(en.main)) continue;
    ok(E.deckMain(cs, en.taste) === en.main, w + '：主屬性（deckMain）要＝enc.main ' + en.main + '，現在 ' + E.deckMain(cs, en.taste));
    const sp = cs.filter(c => strictPeak(c) === en.main).length;
    ok(sp >= 4, w + '：嚴格峰值落在主屬性（' + ZH[en.main] + '）的要 ≥4 張，現在 ' + sp);
    const likeBins = ((R[id] || {}).likes || []).map(s => stopBin[s]).filter(Boolean);
    if (likeBins.length) { const n = cs.filter(c => likeBins.some(b => binAll(b).has(c.id))).length; ok(n >= 4, w + '：≥4 張要在他愛停那幾箱（' + likeBins.join('／') + '），現在 ' + n); }
  }
  return bad;
}
// C.crowdFact（卡片空格怎麼填；§6.2，棒 3b）：導演照這張表組 ctx.card.vars，填不出來給 null（chatPick usable 判掉那句）。這裡驗表本身跟卡池、主站對得上
const FACT_GENRES = ['rock', 'jazz', 'electronic', 'soul', 'hiphop', 'classical', 'folk', 'pop', 'world', 'blues'];
export function crowdFactProblems(C, usedHoles) {
  const bad = [], F = C.crowdFact;
  const ok = (cond, msg) => { if (!cond) bad.push('LD3 crowdFact：' + msg); return !!cond; };
  if (!ok(F && typeof F === 'object', 'C.crowdFact（卡片空格的填法表）沒有')) return bad;
  ok(Number.isInteger(F.minYear) && F.minYear >= 1900 && F.minYear <= 1960, 'minYear（比它早的 year／decade 給 null）要是 1900–1960 的整數');
  ok(Number.isInteger(F.axisMin) && F.axisMin >= 3 && F.axisMin <= 5, 'axisMin 要是 3–5');
  ok(Number.isInteger(F.maxFilled) && F.maxFilled >= 28 && F.maxFilled <= 48, 'maxFilled（樣板填完的字數上限，§5.4 是 40）');
  ok(JSON.stringify(F.axis) === JSON.stringify(ZH), 'axis 要剛好是 ' + JSON.stringify(ZH) + '（三軸只准經典／冷門／硬蕊）');
  ok(F.region && JSON.stringify(Object.keys(F.region).sort()) === JSON.stringify(['jp', 'tw', 'zh']) && Object.values(F.region).every(v => typeof v === 'string' && v && !/[A-Za-z0-9]/.test(v)),
    'region 只准 tw／jp／zh 三個中文名（xx 其他地區不填，§6.2）');
  ok(F.genre && JSON.stringify(Object.keys(F.genre).sort()) === JSON.stringify(FACT_GENRES.slice().sort()), 'genre 要剛好是十類（' + FACT_GENRES.join(' ') + '）');
  // 十類中文＝主站 genre-tree.json 頂層的 zh（主站改名要一起改）
  let tree = null; try { tree = JSON.parse(fs.readFileSync(path.join(ROOT, 'genre-tree.json'), 'utf8')); } catch (_) {}
  if (tree && Array.isArray(tree.genres)) for (const g of tree.genres) if (FACT_GENRES.includes(g.id)) ok(F.genre && F.genre[g.id] === g.zh, 'genre.' + g.id + '＝「' + (F.genre || {})[g.id] + '」，主站 genre-tree.json 是「' + g.zh + '」');
  // 卡池每張都對得到（曲風、頻率）；地區只出現 tw／jp／zh／xx
  const CARDS = C.cards || {}, names = (C.tunes || {}).names || {};
  let gBad = 0, tBad = 0, rBad = 0;
  for (const c of Object.values(CARDS)) {
    if (!(F.genre || {})[((c.genres || [])[0]) || '']) gBad++;
    if (!names[c.tune]) tBad++;
    if (!['tw', 'jp', 'zh', 'xx'].includes(c.region)) rBad++;
  }
  ok(!gBad, gBad + ' 張卡的 genres[0] 在 genre 表找不到中文');
  ok(!tBad, tBad + ' 張卡的 tune 在 C.tunes.names 找不到');
  ok(!rBad, rBad + ' 張卡的 region 不是 tw／jp／zh／xx（表要補，或改成 null）');
  for (const h of usedHoles || []) ok(HOLES_CARD.includes(h), '樣板用到 {' + h + '}，填法表沒有這個空格');
  return bad;
}
// 提醒（不擋）：第二階段的切磋類佔位；C.crowdFact 每個空格在卡池填得到幾張（填不到＝那句對那張不出）
export function crowdNotes(C) {
  const all = [].concat(Array.isArray(C.chat) ? C.chat : [], Array.isArray(C.ownerChat) ? C.ownerChat : []);
  const d = all.filter(l => l && l.draft).length;
  const out = d ? ['切磋類還有 ' + d + ' 句佔位（draft；第二階段棒 3d 搬句）'] : [];
  const F = C.crowdFact, cards = Object.values(C.cards || {});
  if (F && cards.length) {
    const n = { year: 0, region: 0, axis: 0 };
    for (const c of cards) {
      if (c.year >= F.minYear) n.year++;
      if ((F.region || {})[c.region]) n.region++;
      const ax = ATTRS.map(a => c[a]).sort((x, y) => y - x);
      if (ax[0] >= F.axisMin && ax[0] > ax[1]) n.axis++;
    }
    out.push('卡片空格填得到的張數（全池 ' + cards.length + '）：{year}{decade} ' + n.year + '、{region} ' + n.region + '、{axis} ' + n.axis + '；{artist}{album}{genre}{tune} 全部；{bin} 只在那張真的在架上');
  }
  return out;
}

// ================================================================================================
// v4 劇本（SPEC-v4 §2.5.3、§2.5.4；D §2、§3）
// ================================================================================================
const STEP_DO = ['walk', 'pose', 'emote', 'wait', 'door', 'face', 'hold', 'hide', 'give', 'floor', 'sfx', 'par', 'seq'];
const ACTORS = ['p', 'o', 'f', 'q1', 'q2'];   // r1（站樁熟客）退役（SPEC-H §2.4、LD5）：活店的人用走動槽 w1–w3，導演 crowd.js 管，不進劇本
const SET_KEYS = ['put', 'door', 'notes', 'sprite', 'hide', 'sil', 'pose', 'emote', 'stamp'];
const UIS = ['guess', 'acePick', 'recs', 'bargain', 'duel', 'stake', 'relic', 'map'];
export function scriptProblems(C, L) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const S = C.script || {};
  const spots = (L && L.spots) || null;
  const spotOk = (x, w) => {
    if (Array.isArray(x)) return ok(x.length >= 2 && x.every(n => typeof n === 'number' || typeof n === 'boolean'), w + '：座標 ' + JSON.stringify(x));
    if (typeof x === 'string' && x[0] === '@') return true;
    if (ACTORS.includes(x)) return true;
    return ok(!spots || (typeof x === 'string' && spots[x]), w + '：站位 ' + x + ' 不在 shops/dip.json');
  };
  // 一串步驟：檢查形狀；回傳這串裡依序出現的 [do, id, name] 給順序檢查
  const steps = (list, w) => {
    if (list == null) return;
    if (!ok(Array.isArray(list), w + '：步驟要是陣列')) return;
    const walked = new Set();
    list.forEach((st, k) => {
      const ww = w + '[' + k + ']';
      if (!ok(st && STEP_DO.includes(st.do), ww + '：do 不合法 ' + (st && st.do))) return;
      if (st.do === 'par' || st.do === 'seq') { ok(Array.isArray(st.steps) && st.steps.length, ww + '：' + st.do + ' 沒有 steps'); (st.steps || []).forEach((x, j) => steps([x], ww + '.steps[' + j + ']')); if (st.do === 'seq') (st.steps || []).forEach(x => { if (x && x.do === 'walk') walked.add(x.id); }); return; }
      if (['walk', 'pose', 'emote', 'face', 'hold', 'hide'].includes(st.do)) ok(ACTORS.includes(st.id), ww + '：人物 ' + st.id);
      if (st.do === 'walk') { ok(Array.isArray(st.to) && st.to.length, ww + '：walk 沒有 to'); (st.to || []).forEach(x => spotOk(x, ww)); ok(st.speed == null || st.speed > 0, ww + '：speed'); walked.add(st.id); }
      if (st.do === 'pose') {
        ok(st.name === null || typeof st.name === 'string', ww + '：pose name');
        // D §3：翻箱姿勢在箱子前（劇本一定先 walk 完才 pose dig，shop.js 的 dig 會蓋過走路）
        if (st.name === 'dig') ok(walked.has(st.id), ww + '：pose dig 之前，同一串步驟裡要先 walk（翻箱在箱子前，不是邊走邊翻）');
      }
      if (st.do === 'face') spotOk(st.to, ww);
      if (st.do === 'wait') ok(st.ms > 0, ww + '：wait ms');
      if (st.do === 'door') ok(['open', 'swing', 'close', 'shut'].includes(st.mode), ww + '：door mode');
      if (st.do === 'floor') spotOk(st.at, ww);
    });
  };
  const flat = list => { const out = []; const go = l => (l || []).forEach(x => { if (!x) return; if (x.do === 'par' || x.do === 'seq') go(x.steps); else out.push(x); }); go(list); return out; };
  ok(!('retorts' in C) && !('junk' in C) && !('junkLabel' in C) && !('habits' in C) && !('habitLabels' in C), 'v3 外殼墊片（retorts／junk／junkLabel／habits／habitLabels）要刪掉');
  ok(Object.values(C.bins || {}).every(b => !('ids' in b)), 'C.bins[*].ids（v3 墊片）要刪掉');
  ok(sameSet(Object.keys(S), ['prologue', 'epilogueWin', 'bossEnter', 'bossDown', 'dead', 'again', 'drop']), 'C.script 要剛好是 prologue／epilogueWin／bossEnter／bossDown／dead／again／drop（無限試煉沒有打烊：clear 換成每輪打倒藏家的 bossDown；quietPrologue、afterPrologue 刪掉；drop＝打贏客人領獎前的掉落旁白，店主 11-13）');
  // 掉落旁白（店主 11-13 §0）：旁白一句、店主句、逐字
  { const Dr = S.drop || [];
    ok(Dr.length === 1 && Dr[0].id === 'G1' && Dr[0].who === '' && Dr[0].tag === '店主' && Dr[0].text === '對方似乎掉落了什麼……' && !Dr[0].ui, 'script.drop：旁白「對方似乎掉落了什麼……」一句（店主）'); }
  for (const [key, beats] of Object.entries(S)) {
    if (!ok(Array.isArray(beats) && beats.length, 'script.' + key + '：不是陣列')) continue;
    beats.forEach((b, k) => {
      const w = 'script.' + key + '[' + k + '] ' + (b && b.id);
      if (!ok(b && b.id, 'script.' + key + '[' + k + ']：沒有 id')) return;
      if (b.set) { for (const sk of Object.keys(b.set)) ok(SET_KEYS.includes(sk), w + '：set.' + sk + ' 不認得');
        for (const sk of ['put', 'sprite', 'hide', 'sil', 'pose', 'emote']) if (b.set[sk]) for (const id of Object.keys(b.set[sk])) ok(ACTORS.includes(id), w + '：set.' + sk + ' 人物 ' + id);
        if (b.set.put) for (const x of Object.values(b.set.put)) spotOk(x, w + ' set.put'); }
      steps(b.pre, w + ' pre'); steps(b.act, w + ' act');
      ok(!b.ui || UIS.includes(b.ui), w + '：ui ' + b.ui);
      ok(!b.stage && !b.give, w + '：v3 的 stage／give 欄位要拿掉');
      if (b.music && typeof b.music === 'object') ok(b.music.stop > 0, w + '：music.stop 要淡出毫秒數');
    });
  }
  const P = S.prologue || [], Ep = S.epilogueWin || [];
  const ids = P.map(b => b.id).join(' ');
  ok(ids === 'O2 O3 O4 O5a O5b O6 O7 O8r O8w O9 O10 O11 O12 O13 O14 O15 O16 O17 O18 O19 O20 O21', 'script.prologue 的 id 與順序（O1 拿掉、內容在開頭旁白 C.intro；店主 11-10。O8g「猜中的有賞。」拿掉；店主 12-13，v9 回饋五）：' + ids);
  // 開頭旁白＋玻璃倒影捏人（店主 11-10 定稿，逐字）
  const IN = C.intro || {}, INL = IN.lines || [];
  ok(INL.map(x => x.id).join(' ') === 'I1 I2' && INL[0].text === '雨下個不停。巷子深處，有人輕輕推開那扇半掩的門，門上的鈴鐺清脆一響，隨即被雨聲吞沒。' && INL[1].text === '玻璃門晃了晃，映出推門的人。' && INL.every(x => x.tag === '店主'), 'C.intro.lines：I1、I2 逐字（店主）');
  ok(IN.title === '玻璃上的你' && IN.skip === '先隨便', 'C.intro：捏人標題「玻璃上的你」、略過鈕「先隨便」');
  ok(!P.some(b => /下著雨。你推開/.test(typeof b.text === 'string' ? b.text : '')), '原本的 O1「下著雨。你推開……」不准回來（已在開頭旁白）');
  ok(Ep.map(b => b.id).join(' ') === 'E1 E2 E3 E4 E5 E6 E7 E8 E9 E10 E11', 'script.epilogueWin 的 id 與順序：' + Ep.map(b => b.id).join(' '));
  const by = id => P.concat(Ep).find(b => b.id === id) || {};
  // D §2 店主改的句子（逐字）
  const TL = C.tonightLines || {};
  for (const t of TIERS) ok(Array.isArray(TL[t]) && TL[t].length === 2 && TL[t].every(x => typeof x === 'string' && x), 'tonightLines.' + t + '：兩句');
  ok(JSON.stringify(by('O5a').text) === JSON.stringify({ hall: TL.hall && TL.hall[0], pearl: TL.pearl && TL.pearl[0], heresy: TL.heresy && TL.heresy[0] }), 'O5a＝今晚那張的第一句描述');
  ok(JSON.stringify(by('O5b').text) === JSON.stringify({ hall: TL.hall && TL.hall[1], pearl: TL.pearl && TL.pearl[1], heresy: TL.heresy && TL.heresy[1] }), 'O5b＝今晚那張的第二句描述');
  const D2 = { O7: '「這三張，是我這裡最貴的三張。」他沒抬頭。「你覺得，現在播的是哪張？」', O8r: '「……你眼光真不錯。」老闆終於抬起頭來，看著你。', O8w: '「可惜啊。」老闆終於抬起頭來，看著你。',
    O9: '「跟你很有緣，挑一張送你。」', O10: '「這張是我的私人收藏。今天讓給你。」', O12: '「這四張也很適合你。收下吧。」', O13: '「特價區那邊，隨便挑三張。」',
    O14: '你把八張唱片放到櫃檯上。老闆一張一張看過，替你收進紙袋。', E8: '「年輕人，有空再來這邊走走，與大家交流音樂。」', E10: '「聽說這裡有個新來的，品味不錯？」' };
  for (const [id, t] of Object.entries(D2)) ok(by(id).text === t, id + ' 要逐字是「' + t + '」');
  ok(by('O7').ui === 'guess' && by('O9').ui === 'acePick' && by('O12').ui === 'recs' && by('O13').ui === 'bargain' && by('O21').ui === 'duel', '序章的面板：O7 猜歌、O9 挑名盤、O12 四張、O13 特價區、O21 接受對決');
  ok(by('O8r').if === 'guessRight' && by('O8w').if === 'guessWrong', 'O8r／O8w：猜中／猜錯');
  // 猜中有賞（店主 12-10，dev/v7/ui/FEEDBACK-1.md 五；12-13 v9 回饋五「一開始猜中專輯不要寫那個台詞很俗」）：
  //   老闆另外那一句 O8g「猜中的有賞。」拿掉、不准回來；獎金照給，吐司掛在 O8r（原句，字不動）：bonus 'guess'＝這一句開口那一刻畫面出吐司（只在 flags.guessBonus 亮時）。
  //   整份劇本只有 O8r 帶 bonus；C.guessBonus＝{ money 正整數（≤ 開局的錢，不讓它比開局還大）, toast 有 {n} }；engine 讀同一個數字（guessBonusOf）
  { const g = by('O8r'), GB = C.guessBonus || {};
    const all = Object.keys(S).flatMap(k => Array.isArray(S[k]) ? S[k] : []);
    ok(!P.some(b => b.id === 'O8g') && !all.some(b => /猜中的有賞/.test(typeof b.text === 'string' ? b.text : JSON.stringify(b.text || ''))), 'O8g「猜中的有賞。」拿掉了（店主 12-13），整份劇本沒有這一句');
    ok(g.who === '老闆' && g.tag === '原句' && g.if === 'guessRight' && g.bonus === 'guess' && !g.ui, 'O8r：猜中才播（if guessRight）、bonus guess（開口那一刻出猜中的吐司）');
    ok(all.filter(b => b.bonus != null).map(b => b.id + ':' + b.bonus).join(' ') === 'O8r:guess', '劇本裡只有 O8r 帶 bonus（guess）：' + all.filter(b => b.bonus != null).map(b => b.id + ':' + b.bonus).join(' '));
    ok(!all.some(b => b.if === 'guessBonus'), '沒有哪一句的 if 還是 guessBonus（那個旗標只管吐司出不出）');
    ok(Number.isInteger(GB.money) && GB.money > 0 && GB.money <= ((C.economy || {}).start | 0), 'guessBonus.money：正整數、不超過開局的錢，現在 ' + GB.money);
    ok(typeof GB.toast === 'string' && GB.toast.includes('{n}') && !/[—–]/.test(GB.toast) && C.guessBonusTag === '新', 'guessBonus.toast：有 {n}、有 guessBonusTag');
    ok(Object.keys(GB).sort().join(',') === 'money,toast', 'guessBonus 只有 money／toast 兩個鍵：' + Object.keys(GB).join(',')); }
  ok(by('O9').prompt === '（挑一張。）' && by('O12').prompt === '（老闆把四張盤遞給你。）' && by('O12').button === '收下這四張', 'O9／O12 的面板字（原句）');
  ok(JSON.stringify(by('O21').prompts) === JSON.stringify(['▶ 接受對決（看向老闆）', '▶ 接受對決（手伸進袋子，準備出招）']), 'O21：兩顆接受對決（D §2，沒有轉身離開）');
  ok(by('E10').who === '？？？' && by('E11').ui === 'map' && by('E4').ui === 'stake' && by('E7').ui === 'relic', 'E4 撿起面板、E7 配件、E10 ？？？、E11 今晚來客');
  // 音樂：O4 開始播今晚那張、O10 說完才停（O11 淡出 1.5 秒）
  ok(by('O4').music === 'tonight' && !by('O10').music && by('O11').music && by('O11').music.stop === 1500 && by('O11').set && by('O11').set.notes === false, '音樂：O4 開始、O11 才淡出 1500 ms（私人收藏那句說完之後）');
  // O2 接手原本 O1 的站位（你在門口、門晃、門口那位先藏）；r1 退役（SPEC-H LD5）：劇本裡任何地方都不准再出現 r1（序章與收尾藏人改由導演 crowd.js 的 off 模式管）
  ok(by('O2').set && by('O2').set.hide && by('O2').set.hide.f === true && by('O2').set.door === 'swing' && by('O2').set.put && by('O2').set.put.p === 'door', 'O2：你在門口、門晃、f 藏起來（接手原本 O1 的站位）');
  ok(!JSON.stringify(S).includes('"r1"') && !JSON.stringify((C.blocking || {})).includes('"r1"'), 'LD5：劇本與 C.blocking 不准再有 r1（站樁熟客退役，SPEC-H §2.4）');
  ok(!ACTORS.includes('r1'), 'LD5：ACTORS 不准有 r1');
  // 走位（D §3）
  const fl = id => flat((by(id).pre || []).concat(by(id).act || []));
  const o11 = fl('O11').map(x => x.do + ':' + (x.id || '') + ':' + (x.name || (x.to || []).join('>')));
  ok(o11.join(' ') === 'walk:o:dig1 pose:o:dig walk:o:dig2 pose:o:dig hold:o:', 'O11：老闆走到 dig1 翻 → dig2 翻 → 拿著唱片（' + o11.join(' ') + '）');
  const o14pre = flat(by('O14').pre), o14act = flat(by('O14').act);
  ok(o14pre.some(x => x.do === 'walk' && x.id === 'o' && x.to.includes('counter')) && o14pre.some(x => x.do === 'walk' && x.id === 'p' && x.to.includes('pay')), 'O14 pre：老闆走回櫃檯、你走到 pay');
  ok(o14act.map(x => x.do).join(' ') === 'pose give pose' && o14act[0].name === 'busy', 'O14 act：老闆看過（busy）→ 封面飛進包包 → 收手');
  ok(P.slice(0, P.indexOf(by('O14'))).every(b => !flat((b.pre || []).concat(b.act || [])).some(x => x.do === 'give')), 'O14 之前沒有任何 give（包包條一律空）');
  ok(fl('O20').some(x => x.do === 'walk' && x.id === 'o' && x.to.includes('mid') && x.speed === 36), 'O20：老闆緩步（36）走到兩人之間（mid）');
  const pre21 = P.slice(P.indexOf(by('O15')), P.indexOf(by('O21')) + 1).map(fl).flat();
  ok(!pre21.some(x => x.do === 'walk' && (x.to || []).some(t => ['duelE', 'duelP', 'ref'].includes(t))), 'O15–O21：誰都還不去唱盤（嗆聲在後走道）');
  const e4 = fl('E4').map(x => x.do + ':' + (x.id || x.at || x.mode || '') + ':' + ((x.to || []).join('>')));
  ok(e4[0] === 'floor:duelE:' && e4.indexOf('walk:f:door') >= 0 && e4.indexOf('door:swing:') === e4.indexOf('walk:f:door') + 1 && e4[e4.length - 1] === 'hide:f:', 'E4：地上留一張盤 → 他走到門口 → 門才晃 → 藏起來（' + e4.join(' ') + '）');
  const td = flat((C.blocking || {}).toDuel), last = {};
  td.forEach(x => { if (x.do === 'walk') last[x.id] = x.to[x.to.length - 1]; });
  ok(last.o === 'ref' && last.f === 'duelE' && last.p === 'duelP', 'C.blocking.toDuel：老闆 ref、他 duelE、你 duelP（' + JSON.stringify(last) + '）');
  steps((C.blocking || {}).toDuel, 'blocking.toDuel'); steps((C.blocking || {}).toSale, 'blocking.toSale');
  ok((C.blocking || {}).speed > 0, 'C.blocking.speed');
  ok((S.bossEnter || []).some(b => b.text === '「讓我看看你的品味有幾兩重。」'), 'bossEnter：藏家進門用原版 BOSS_LINES[0]');
  ok(!(S.bossDown || []).some(b => /有空再來這邊走走/.test(b.text)), 'bossDown：「年輕人，有空再來…」回到序章收尾 E8，打倒藏家不再說');
  ok((S.bossDown || []).length && (S.bossDown || []).every(b => !b.if) && (S.bossDown || []).some(b => b.ui === 'stake'), 'bossDown：每輪都播（沒有 if）、有翻開名盤的面板（ui stake）');
  ok(!Object.values(S).flat().some(b => b && (b.if === 'firstClear' || /第二夜|打烊|今晚就到這/.test(typeof b.text === 'string' ? b.text : JSON.stringify(b.text || '')) || /第二夜/.test(JSON.stringify(b.set || {})))), 'script：沒有打烊、第二夜預告、「今晚就到這」（無限試煉）');
  return bad;
}

// ================================================================================================
// v4 教學步驟（SPEC-v4 §2.5.5；C.tutorial.steps／learned／ui，B2）
// ================================================================================================
export function tutorialProblems(C) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const T = C.tutorial || {};
  const steps = T.steps || [];
  if (!ok(steps.length > 0, 'tutorial.steps：沒有步驟')) return bad;
  ok(new Set(steps.map(s => s.id)).size === steps.length, 'tutorial.steps：id 重複');
  const LEARN = { L1: '同色比星數', L2: '冷門剋經典：大家都聽過的不稀奇', L3: '經典剋硬蕊：經得起時間', L4: '硬蕊剋冷門：稀有不等於有料', L5: '差 2 星以上：剋不動', L6: '名盤 7 星，一場用一次' };   // L6：FIXLIST 2；L2–L5 店主 11-12（v5 教學）
  ok(JSON.stringify(T.learned) === JSON.stringify(LEARN), 'tutorial.learned 要＝§2.5.5 的 L1–L6');
  ok(T.ui && ['who', 'learnedPrefix', 'wrong', 'skipTut', 'replay', 'learnedTitle'].every(k => typeof T.ui[k] === 'string' && T.ui[k]), 'tutorial.ui 的鍵');
  let hand = 1, thrown = false;
  const handOf = [], learnOrder = [];
  steps.forEach((s, k) => {
    const w = 'tutorial.steps.' + s.id;
    ok(['say', 'do'].includes(s.kind), w + '：kind 只有 say／do');
    const res = s.kind === 'say' && (s.target || []).includes('result');
    ok(!res || thrown, w + '：結算時講的步驟（target result）要在「丟」之後');
    if (!res) thrown = false;
    handOf.push(res ? hand - 1 : hand);
    const texts = s.text && typeof s.text === 'object' ? s.text : null;
    if (texts) ok(TIERS.every(t => typeof texts[t] === 'string' && texts[t]), w + '：依名盤分句要三張都有');
    else ok(typeof s.text === 'string' && s.text, w + '：沒有台詞');
    if (s.tri) ok(Array.isArray(s.tri) && s.tri.every(x => ['oc', 'ch', 'ho'].includes(x)), w + '：tri 只能是 oc／ch／ho');
    if (s.learn) { ok(LEARN[s.learn], w + '：learn ' + s.learn + ' 不在 learned'); learnOrder.push(s.learn); }
    // 牌撞牌（店主 12-13，v9 回饋六）：只給結算時講的步驟。A1b：相剋圖三顆圓互撞（'tri'）拿掉了，只剩牌桌上那兩張的 hit／bounce
    if (s.bump != null) {
      ok(['hit', 'bounce'].includes(s.bump), w + '：bump 只能是 hit／bounce');
      ok(res, w + '：bump 只給結算時講的步驟（target 含 result）');
    }
    // FIXLIST 11：每手「點那張（allow {pick}、point／target card:pick）→ 點那個屬性＝丟（allow {pick, throw}、point／target pick、look card:pick）」
    if (s.kind === 'do') {
      const al = s.allow || {};
      if (al.throw) {
        ok(al.pick === true && s.point === 'pick' && JSON.stringify(s.target) === JSON.stringify(['pick']) && (s.look || []).includes('card:pick'), w + '：點屬性（丟）那步 allow {pick,throw}、point pick、target [pick]、look 含 card:pick');
        thrown = true; hand++;
      } else ok(al.pick === true && s.point === 'card:pick' && JSON.stringify(s.target) === JSON.stringify(['card:pick']), w + '：點那張的那步 allow {pick}、point card:pick、target [card:pick]');
      ok(s.spread == null, w + '：沒有 spread（v5 手風琴：沒有「點牌堆攤開」那一步）');
    }
  });
  ok(hand - 1 === 6, 'tutorial.steps：六手各一個「丟」（現在 ' + (hand - 1) + '）');
  ok(JSON.stringify(learnOrder) === JSON.stringify(['L1', 'L2', 'L3', 'L4', 'L5', 'L6']), 'tutorial.steps：小卡 L1–L6 各學一次、照課表順序（' + learnOrder.join(',') + '）');
  // 每手：先點、再丟（點的那步在同一手的丟之前）
  for (let h = 1; h <= 6; h++) {
    const ks = steps.map((s, k) => k).filter(k => handOf[k] === h && steps[k].kind === 'do');
    ok(ks.length === 2 && !steps[ks[0]].allow.throw && steps[ks[1]].allow.throw, 'tutorial 第 ' + h + ' 手：先點那顆、再丟');
  }
  const first = steps[0];
  ok(first.kind === 'say' && (first.target || []).includes('e-hint'), 'tutorial：第 1 手前一句說明提示（target e-hint）');
  ok(!steps.some(s => /攤開/.test(typeof s.text === 'string' ? s.text : JSON.stringify(s.text || ''))), 'tutorial：泡泡不再說「攤開」（v5 手風琴：點一張就打開那張）');
  const hint1 = ((C.hints || {})[(T.hints || [])[0] && T.hints[0][0]] || []).find(h => h.id === (T.hints || [])[0]);
  const after1 = steps.filter((s, k) => handOf[k] === 1 && s.kind === 'say' && (s.target || []).includes('result'));
  const callouts = steps.filter(s => hint1 && typeof s.text === 'string' && s.text.includes('『' + hint1.key + '』就是'));
  ok(hint1 && callouts.length === 1 && after1.includes(callouts[0]), 'tutorial：第 1 手結算後老闆點破關鍵字『' + (hint1 && hint1.key) + '』一次');
  // 牌撞牌（店主 12-13，v9 回饋六）：哪幾步演、演哪一種是定好的；演的要跟那一手真的結果對得上（剋中才撞、剋不動才彈），三張王牌都一樣
  { const bumps = steps.filter(s => s.bump != null).map(s => s.id + ':' + s.bump).join(' ');
    ok(bumps === 'k3:hit c3:hit h3:hit b3:bounce', 'tutorial.steps 的 bump：k3／c3／h3 撞（hit）、b3 彈回來（bounce），其他步驟都不演；現在 ' + bumps);
    // h4（指相剋圖那一步）：三條箭頭照舊都亮，但不演（A1b：相剋圖太小看不出誰撞誰，唱盤前 T6 才剛演過同樣的三連撞）
    { const h4 = steps.find(s => s.id === 'h4') || {};
      ok(JSON.stringify(h4.tri) === JSON.stringify(['oc', 'ch', 'ho']), 'tutorial.steps.h4：三條箭頭照 冷門→經典、經典→硬蕊、硬蕊→冷門 的順序');
      ok(!('bump' in h4), 'tutorial.steps.h4：不演牌撞牌（沒有 bump 欄位）'); }
    steps.forEach((s, k) => {
      if (s.bump !== 'hit' && s.bump !== 'bounce') return;
      for (const t of TIERS) {
        const ex = ((T.expect || {})[t] || [])[handOf[k] - 1] || {};
        if (s.bump === 'hit') ok(ex.kind === 'counter' && ex.toE > 0 && !ex.toP && !ex.blocked, 'tutorial.steps.' + s.id + '（' + t + '）：bump hit 那一手要是剋中、扣到他（expect ' + JSON.stringify(ex) + '）');
        else ok(ex.blocked === 'gap' && ex.kind !== 'counter', 'tutorial.steps.' + s.id + '（' + t + '）：bump bounce 那一手要是剋不動（expect ' + JSON.stringify(ex) + '）');
      }
    });
    // 唱盤前老闆六句：T3／T4／T5 各一條箭頭（＝各撞一次）、T6 三條照順序（＝三連撞）；T1／T2 沒有箭頭（不撞）
    const IL = ((T.intro || {}).lines) || [], tr = id => JSON.stringify((IL.find(l => l.id === id) || {}).tri || null);
    ok(tr('T1') === 'null' && tr('T2') === 'null' && tr('T3') === '["oc"]' && tr('T4') === '["ch"]' && tr('T5') === '["ho"]' && tr('T6') === '["oc","ch","ho"]',
      'tutorial.intro：T3 冷門→經典、T4 經典→硬蕊、T5 硬蕊→冷門 各一條箭頭，T6 三條照這個順序（牌撞牌照箭頭演）；現在 ' + ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'].map(tr).join(' '));
    ok(!IL.some(l => 'bump' in l), 'tutorial.intro：六句不加 bump 欄位（照 tri 演）'); }
  for (const t of TIERS) {
    const pick = (((T.script || {})[t]) || {}).pick || [];
    ok(pick.length === 6, 'tutorial.script.' + t + '.pick：6 手');
    pick.forEach((p, k) => ok(p === 'ace' || p === 'blocked:o' || (p && (C.gifts[t] || []).includes(p.id) && ATTRS.includes(p.attr)), 'tutorial.script.' + t + '.pick[' + k + ']：' + JSON.stringify(p)));
  }
  return bad;
}

// ================================================================================================
// 頻率（v5 第六項第二期）：只上色、不進戰鬥規則。形狀有錯＝擋；跟主站走鐘＝tuneWarnings 只警告
// ================================================================================================
const TUNE_CELLS = ['calm', 'still', 'languid', 'decay', 'lift', 'crisp', 'boil', 'charge'];
export function tuneProblems(C) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const T = C.tunes || {};
  ok(Array.isArray(T.order) && T.order.length === 8 && sameSet(T.order, TUNE_CELLS), 'tunes.order 要剛好是八格（' + TUNE_CELLS.join(' ') + '）');
  for (const k of TUNE_CELLS) {
    ok(T.names && typeof T.names[k] === 'string' && T.names[k], 'tunes.names.' + k);
    ok(T.colors && /^#[0-9a-f]{6}$/i.test(String(T.colors[k] || '')), 'tunes.colors.' + k + ' 要是 #rrggbb');
  }
  ok(T.names && Object.keys(T.names).length === 8 && T.colors && Object.keys(T.colors).length === 8, 'tunes.names／colors 只能有八格');
  ok(typeof T.label === 'string' && T.label && typeof T.guest === 'string' && T.guest && /\{name\}/.test(T.guestAria || ''), 'tunes.label／guest／guestAria（含 {name}）');
  ok(C.tunesTag === '新', 'C.tunesTag');
  // 每張卡都有 tune（bake-cards.mjs 的 NO-TUNE 也擋）
  const CARDS = C.cards || {};
  const noTune = Object.keys(CARDS).filter(id => !TUNE_CELLS.includes(CARDS[id].tune));
  ok(!noTune.length, '卡沒有 tune 或不在八格內（' + noTune.length + ' 張，例 ' + noTune.slice(0, 3).join('、') + '）：重跑 bake-cards.mjs --covers-only --no-verify');
  // 客人常聽頻率：10 位都有、八格內、每格最多 2 位（主線 11-15 裁定）
  const per = {};
  for (const [id, e] of Object.entries(C.enemies || {})) {
    if (ok(TUNE_CELLS.includes(e.tune), 'enemies.' + id + '.tune 要是八格之一（現在 ' + e.tune + '）')) (per[e.tune] = per[e.tune] || []).push(id);
  }
  for (const [k, ids] of Object.entries(per)) ok(ids.length <= 2, '客人常聽頻率每格最多 2 位：' + k + ' 有 ' + ids.join('、'));
  // 收音機的字（ui.js openRadio、econ.js 特價箱那格）：{x} 的佔位要在
  const R = C.radio || {};
  const need = { title: [], prompt: [], price: [], got: ['album'], used: [], usedSub: ['name', 'album'], empty: [], later: [], tag: [], toBargain: [], bagged: [], gone: [] };
  for (const [k, ph] of Object.entries(need)) ok(typeof R[k] === 'string' && R[k] && ph.every(x => R[k].includes('{' + x + '}')), 'radio.' + k + (ph.length ? '（要有 ' + ph.map(x => '{' + x + '}').join('') + '）' : ''));
  ok(C.radioTag === '新', 'C.radioTag');
  ok(!/今晚/.test(Object.values(R).join('')), 'radio 的字寫「這一輪」，不寫「今晚」（11-12 拿掉時間）');
  return bad;
}
// 第 I 波 §4 背景音樂（C.bgm）：數字在合理範圍（泡泡至少停 6 秒＝活店 §5.3、隔 ≥2 分鐘才再展開、連試 ≤3 首、新抓上限 ≤30）、音量三段遞增、字齊全、bgmTag；
//   樂歷階梯 Lv5 那一格 bgmShelf 有名字（ui.js bgmShelfOpen 靠 key 找）
// 第 I 波 I-2 上場＋耐聽（SPEC-I §3.3、§5.2、§10；C.lineup、C.wear、唱片袋側袋、樂歷 Lv3 那格、字）
export function lineupProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const L = C.lineup, W = C.wear;
  if (!ok(L && typeof L === 'object' && W && typeof W === 'object', '沒有 C.lineup／C.wear')) return bad;
  const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
  ok(typeof L.on === 'boolean' && typeof W.on === 'boolean' && L.on === W.on, 'lineup.on、wear.on 布林、兩個一起開關（SPEC-I §A-5：單開上場變簡單、單開耐聽變難）');
  ok(int(L.n, 3, 6), 'lineup.n 3–6（現在 ' + L.n + '）');
  ok(int(L.from, 2, 31) && (L.from - 1) % 5 === 0 && int(L.firstRunFrom, L.from, 31) && (L.firstRunFrom - 1) % 5 === 0, 'lineup.from／firstRunFrom 要是一輪的第 1 位（6、11…），firstRunFrom ≥ from');
  ok(W.from === L.from && W.firstRunFrom === L.firstRunFrom, 'wear.from／firstRunFrom 要＝lineup 的（上場制那一輪起才算耐聽；engine 用 run.lineupFrom 一個數）');
  ok(int(L.max, L.n, L.n + 3), 'lineup.max（上場＋替補）在 n～n＋3');
  ok(int(L.slotTalentLv, 2, 10) && typeof L.pen === 'number' && L.pen >= 0 && L.pen <= 10 && int(L.quietMax, 0, 10), 'lineup.slotTalentLv 2–10、pen 0–10、quietMax 0–10');
  ok(['worn', 'swap'].includes(L.benchMode), "lineup.benchMode 'worn'（聽膩自動頂上，備案）｜'swap'（開打前手動換）");
  const R = (C.relics || {})[L.slotRelic];
  ok(R && R.type === 'slot', 'lineup.slotRelic（' + L.slotRelic + '）要是 C.relics 裡 type slot 的配件');
  ok(int(W.grooves, 3, 12) && int(W.maxLayers, 1, 3) && int(W.star, 1, 2) && int(W.axes, 1, 2) && int(W.back, 0, W.grooves) && W.restFull === true, 'wear：grooves 3–12、maxLayers 1–3、star 1–2、axes 1–2、back 0–grooves、restFull true（坐板凳回滿）');
  // v6 第 2 段（C.repWear）：耐聽起點 start／startFirstRun（0／null＝跟上場制同一輪＝HEAD）、整包上場那幾輪換輪回 backPre 格（null＝back）、backAll（回格可以退層）
  const RW = !!(C.repWear && C.repWear.on);
  ok(int(W.start | 0, 0, L.from) && (W.startFirstRun == null || int(W.startFirstRun, 1, L.firstRunFrom)) && (W.backPre == null || int(W.backPre, 0, W.grooves)) && typeof W.backAll === 'boolean',
    'wear.start 0–lineup.from、startFirstRun null／1–firstRunFrom、backPre null／0–grooves、backAll 布林');
  ok(RW === ((W.start | 0) > 0) && RW === (W.backPre != null) && RW === W.backAll, 'C.repWear.on 要跟 wear.start／backPre／backAll 一起（content.js RW ? 新 : 舊）');
  if (E && E.LINEUP) ok(['n', 'from', 'firstRunFrom', 'slotRelic', 'max', 'pen', 'quietMax', 'benchMode'].every(k => E.LINEUP[k] === L[k]) && ['grooves', 'maxLayers', 'star', 'axes', 'back'].every(k => E.WEAR[k] === W[k]),
    'C.lineup／C.wear 的數字要＝engine LINEUP／WEAR 預設');
  const K = C.career || {}, lad = (K.ladder || []).find(x => x && x.key === 'bench');
  ok(lad && lad.lv === L.slotTalentLv && lad.lineupBonus === 1 && lad.needs === 'lineup' && !lad.soon && !lad.ui, 'career.ladder 要有 Lv' + L.slotTalentLv + ' bench（lineupBonus 1、needs lineup；SPEC-I §7.3 d）');
  ok(((K.ui || {}).ladder || {}).bench, 'career.ui.ladder.bench 名字');
  // 整包輪流開著時 Lv 3 換成「開打可換一張台上的唱片」（店主 2026-12-23；RULINGS.md 87 起）：同一級、一場 1 張、needs deck；名字不能說替補
  const sw = (K.ladder || []).filter(x => x && x.key === 'swap1')[0], swn = ((K.ui || {}).ladder || {}).swap1;
  ok(sw && lad && sw.lv === lad.lv && sw.tableSwap === 1 && sw.needs === 'deck' && !sw.soon && !sw.ui, 'career.ladder 要有 Lv' + L.slotTalentLv + ' swap1（tableSwap 1、needs deck）');
  ok(typeof swn === 'string' && swn && !/替補|上場/.test(swn), 'career.ui.ladder.swap1 名字（不說替補）');
  const U = L.ui || {}, V = W.ui || {};
  for (const k of ['title', 'guests', 'auto', 'go', 'slot', 'bench', 'empty', 'onTag', 'newTag', 'bagBtn', 'benchHint', 'benchHintSwap', 'benchPick', 'swapIn', 'swapWhich', 'due', 'quiet', 'first', 'rule', 'firstLoot', 'upHint']) ok(typeof U[k] === 'string' && U[k], 'lineup.ui.' + k);
  for (const k of ['ear', 'almost', 'worn', 'resting', 'got', 'first', 'rule']) ok(typeof V[k] === 'string' && V[k], 'wear.ui.' + k);
  ok(String(U.title || '').includes('{n}') && String(U.bagBtn || '').includes('{n}') && String(U.firstLoot || '').includes('${n}'), 'lineup.ui：title、bagBtn 有 {n}；firstLoot 跟 C.waveC.ui.firstLoot 一樣帶 ${n}');
  ok(String(V.ear || '').includes('{n}') && String(V.ear || '').includes('{max}') && String(V.worn || '').includes('{n}') && String(V.got || '').includes('{album}') && String(V.got || '').includes('{n}'), 'wear.ui：ear 有 {n}{max}、worn 有 {n}、got 有 {album}{n}');
  ok(!/刮傷|刮痕/.test(JSON.stringify([U, V])), '耐聽不用「刮傷」（聽起來是永久損壞；SPEC-I §A-4）');
  ok(!/帶上場/.test(JSON.stringify([C.daily || {}, C.seeds || {}])), '種子（唱片櫃帶進一趟）說「帶來」，不說「帶上場」（SPEC-I §A-3）');
  ok(C.lineupTag === '新', 'C.lineupTag');
  return bad;
}
// 第 I 波 I-3a 市集（SPEC-I §6.2、§6.3、§7.3 d；契約 wave-i/build3/CONTRACT.md）：C.waveC.stall.mode／fair、樂歷 Lv4／6／7、畫面字
export function marketProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const W = C.waveC || {}, S = W.stall || {}, F = S.fair, int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
  ok(['pick', 'market'].includes(S.mode), "waveC.stall.mode 'pick'｜'market'（現在 " + S.mode + '）');
  if (!ok(F && typeof F === 'object', '沒有 C.waveC.stall.fair（市集的數字）')) return bad;
  const SLOT = ['dig', 'trade', 'gear', 'snack', 'gig', 'promo', 'fortune', 'consign', 'home'];   // ＝engine STALL_KINDS（市集抽的攤）
  ok(int(F.slots, 1, 6) && int(F.relaySlots, F.slots, 8) && int(F.tiles, 3, 6) && int(F.slotCash, 0, 2000) && int(F.paidMax, 1, F.tiles) && int(F.studioMax, 1, 9),
    'fair：slots 1–6、relaySlots ≥ slots、tiles 3–6、slotCash 0–2000、paidMax 1–tiles、studioMax 1–9');
  ok(Array.isArray(F.first) && F.first.length >= F.slots && new Set(F.first).size === F.first.length && F.first.every(k => SLOT.concat(['warehouse']).includes(k)), 'fair.first：第一個市集固定組（不重複、認得的攤、不少於時段數）');
  const Wt = F.weights || {};
  ok(Object.keys(Wt).length >= F.tiles && Object.keys(Wt).every(k => SLOT.includes(k) && typeof Wt[k] === 'number' && Wt[k] > 0), 'fair.weights：只放市集抽的攤、權重 >0、種類 ≥ tiles');
  ok(!('snack' in (S.weights || {})) || Wt.snack > 0, 'fair.weights 要有 snack（飲料攤取代宵夜）');
  ok(['gig', 'promo', 'home'].some(k => Wt[k] > 0) && (S.blue || []).some(k => Wt[k] > 0), 'fair.weights 要抽得到藍框（樂歷）攤');
  const FT = F.fortune || {};
  ok(Array.isArray(FT.price) && FT.price.length === 3 && FT.price[0] === 0 && FT.price.every(x => int(x, 0, 10000)) && FT.price[1] <= FT.price[2], 'fair.fortune.price：三張、第 1 張 0、往後不降');
  ok(typeof FT.omen === 'number' && FT.omen >= 0 && FT.omen <= 1 && int(FT.omenAtk, 1, 3), 'fair.fortune：omen 0–1、omenAtk 1–3');
  ok(Array.isArray(FT.pool) && FT.pool.length >= 3 && FT.pool.every(x => ['boss', 'elite', 'aces', 'top'].includes(x)) && new Set(FT.pool).size === FT.pool.length, "fair.fortune.pool：三種以上、只有 boss／elite／aces／top（凶籤另算）");
  const D = F.drinks || {};
  ok(D.tea && int(D.tea.hp, 1, 10) && D.tea.price === 0, 'fair.drinks.tea：冬瓜茶回聲望、免費（＝C 波宵夜）');
  // I-3b 開旗標：出貨 content fair.newStalls true、engine 預設照舊 false（＝I-3a 的 mode：content 'market'、engine 預設 'pick'）；其他數字逐字一樣
  //   v6 第 2 段（C.repWear）：always、drinks.tea 也是 content 開、engine 預設照舊（沒有 always、tea {hp 2, price 0}）→ 比之前換回 engine 的
  const F0 = Object.assign({}, F, { newStalls: false }), EF = E && E.WAVEC ? E.WAVEC.stall.fair : null;
  if (EF) { delete F0.always; F0.drinks = Object.assign({}, F.drinks, { tea: EF.drinks && EF.drinks.tea }); }
  if (E && E.WAVEC) ok(JSON.stringify(EF) === JSON.stringify(F0) && E.WAVEC.stall.mode === 'pick' && EF.newStalls === false && !('always' in EF), "C.waveC.stall.fair 要＝engine WAVEC 預設（engine 預設 mode 'pick'、newStalls false、沒有 always、冬瓜茶 +2）");
  ok(Array.isArray(F.always) && F.always.every(k => SLOT.includes(k)) && new Set(F.always).size === F.always.length && F.always.length < F.tiles, 'fair.always：每個市集都擺的攤（認得的攤、不重複、比 tiles 少）');
  ok(!D.tea || ((D.tea.wash == null || [0, 1].includes(D.tea.wash)) && (D.tea.plus == null || [0, 1].includes(D.tea.plus))), 'fair.drinks.tea.wash／plus：0／1');
  const RWm = !!(C.repWear && C.repWear.on);
  ok(RWm === F.always.includes('snack') && RWm === !!(D.tea && D.tea.wash && D.tea.plus), 'C.repWear.on 要跟 fair.always 飲料攤、冬瓜茶 wash／plus 一起（content.js RW ? 新 : 舊）');
  const K = C.career || {}, L = k => (K.ladder || []).find(x => x && x.key === k);
  ok(L('tile6') && L('tile6').lv === 4 && L('tile6').marketTiles === F.tiles + 1 && L('tile6').needs === 'market', 'career.ladder Lv4 tile6（marketTiles＝tiles＋1、needs market）');
  ok(L('fortune2') && L('fortune2').lv === 6 && L('fortune2').fortuneFree === 1 && L('fortune2').needs === 'market', 'career.ladder Lv6 fortune2（fortuneFree 1、needs market）');
  ok(L('dig4') && L('dig4').lv === 7 && L('dig4').digN === 4 && L('dig4').needs === 'market', 'career.ladder Lv7 dig4（digN 4、needs market）');
  for (const k of ['tile6', 'fortune2', 'dig4']) ok(((K.ui || {}).ladder || {})[k], 'career.ui.ladder.' + k + ' 名字');
  const U = W.ui || {};
  const need = { mkName: [], mkTitle: [], mkHint: [], mkSlots: ['{n}', '{m}'], mkSlotUsed: [], mkNoSlot: [], mkLeave: ['${n}'], mkLeaveNone: [], mkLeaveAsk: ['{k}', '${n}'], mkLeaveYes: [], mkLeaveNo: [],
    mkWent: [], mkBack: [], mkFlip: ['${n}'], mkFlipFree: [], mkFlipTap: [], mkOmenWarn: [], mkSlipBoss: ['{c}', '{o}', '{h}'], mkSlipElite: ['{c}', '{o}', '{h}'], mkSlipAces: ['{list}'],
    mkSlipAce: ['{pos}', '{attr}'], mkSlipAcesNone: [], mkSlipTop: [], mkOmen: ['{pos}', '{n}'], mkOmenTag: [], mkTea: ['{n}'], mkTeaFull: [], mkStudio: [], mkStudioLeft: ['{n}'],
    mkStudioDemo: ['{n}'], mkRecord: ['{name}'], mkDemoAuto: ['{n}'],
    mkTeaWash: ['{album}'], mkTeaNoWash: [], mkTeaWashed: ['{album}'], mkTeaDone: [], mkTeaMore: [] };   // v6 第 2 段（C.repWear）冬瓜茶 wash／plus
  for (const k of Object.keys(need)) ok(typeof U[k] === 'string' && U[k] && need[k].every(t => U[k].includes(t)), 'waveC.ui.' + k + (need[k].length ? '（要有 ' + need[k].join('') + '）' : ''));
  const FS = W.fairStations || {}, FL = W.fairLines || {};
  for (const k of ['fortune', 'snack', 'gear', 'market']) ok(typeof FS[k] === 'string' && FS[k], 'waveC.fairStations.' + k);
  ok(FS.market === '黑膠特賣' && FS.snack === '飲料攤' && FS.gear === '小物攤', '市集攤名：黑膠特賣、飲料攤、小物攤（SPEC-I §A-4、§6.3）');
  for (const k of Object.keys(FL)) ok(typeof FL[k] === 'string' && [...FL[k]].length <= 16, 'waveC.fairLines.' + k + ' ≤16 字');
  ok(!/安可|刮傷|刮痕/.test(JSON.stringify([U, FS, FL])), '市集的字不准「安可」「刮傷」');
  return bad;
}
// 第 I 波 I-3b 市集新攤（SPEC-I §6.3；契約 wave-i/build3b/CONTRACT.md）：fair.newStalls、doctor、drinks.coffee／sorghum、gacha 的數字；畫面字；moneyOnly 改字（§7.3）；
//   算命心情題的題庫（repo 根目錄 mood-quiz.json／mood-bank.json：主站已審內容，只驗形狀與卡池交集，不跑文案規則）
export function newStallProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const W = C.waveC || {}, F = (W.stall || {}).fair || {}, int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
  ok(typeof F.newStalls === 'boolean', 'fair.newStalls 要是 true／false（I-3b 新攤的開關）');
  const D = F.doctor || {};
  ok(typeof D.w === 'number' && D.w > 0 && D.w <= 5 && int(D.from, 1, 5) && int(D.wash, 0, 10000) && int(D.press, 0, 10000) && int(D.pressMax, 1, 5) && int(D.acts, 1, 3) && int(D.star, 1, 2) && D.cap === 5,
    'fair.doctor：w 0–5、from 1–5、wash／press 0–10000、pressMax 1–5、acts 1–3、star 1–2、cap 5（＝加星上限）');
  const DR = F.drinks || {}, cf = DR.coffee || {}, sg = DR.sorghum || {};
  ok(int(cf.def, 1, 2) && int(cf.n, 1, 5) && int(cf.price, 0, 10000), 'fair.drinks.coffee 熱美式：def 1–2、n 1–5 位、price');
  ok(int(sg.atk, 1, 2) && int(sg.n, 1, 5) && int(sg.pen, 1, 2) && int(sg.price, 0, 10000), 'fair.drinks.sorghum 高粱：atk 1–2、n 1–5 位、pen 1–2、price');
  ok(Object.keys(DR)[0] === 'tea' && Object.keys(DR).every(k => ['tea', 'coffee', 'sorghum'].includes(k)), 'fair.drinks：冬瓜茶排第一（I-3a 只擺第一杯）、只有 tea／coffee／sorghum');
  const G = F.gacha || {}, CELLS = (E && E.GACHA_CELLS) || ['gold', 'cash', 'heal', 'relic', 'bump', 'ouch'];
  ok(Array.isArray(G.price) && G.price.length >= 1 && G.price.length <= 3 && G.price.every((x, i) => int(x, 0, 10000) && (!i || x >= G.price[i - 1])), 'fair.gacha.price：1–3 次、往後不降');
  ok(Array.isArray(G.cells) && G.cells.length === 6 && new Set(G.cells).size === 6 && G.cells.every(c => CELLS.includes(c)), 'fair.gacha.cells：六格各 1/6（gold／cash／heal／relic／bump／ouch）');
  ok(int(G.cash, 0, 20000) && int(G.relicCash, 0, 20000) && int(G.bumpAtk, 1, 3) && int(G.ouch, 1, 6), 'fair.gacha：cash、relicCash、bumpAtk 1–3、ouch 1–6');
  const U = W.ui || {};
  const need = { mkWash: ['${n}'], mkWashHint: [], mkPress: ['${n}'], mkPressHint: ['{k}'], mkPressAxis: [], mkPressOnlyNew: [], mkPressDone: [], mkPressMax: ['{n}'], mkNotWorn: [], mkPressTag: [],
    mkDocLeft: ['{n}'], mkWashed: [], mkPressed: ['{attr}', '{n}'], mkCoffee: ['${p}'], mkCoffeeHint: ['{n}', '{d}'], mkSorghum: ['${p}'], mkSorghumHint: ['{n}', '{a}', '{pen}'], mkDrinkLeft: ['{n}'],
    mkDrinkSwap: ['{name}'], mkPenNote: ['{n}'], mkGacha: ['${n}'], mkGachaTap: [], mkEggTap: [], mkGachaMax: [], mkGachaGold: [], mkGachaCash: ['${n}'], mkGachaHeal: [], mkGachaRelic: [],
    mkGachaRelicCash: ['${n}'], mkGachaBump: ['{pos}', '{n}'], mkGachaOuch: ['{n}'], mkBumpTag: [], mkMoodAsk: [], mkMoodIs: ['{name}'], mkMoodPick: ['{album}'], mkMoodWant: [], mkMoodWantHad: [], mkMoodWantFull: [] };
  for (const k of Object.keys(need)) ok(typeof U[k] === 'string' && U[k] && need[k].every(t => U[k].includes(t)), 'waveC.ui.' + k + (need[k].length ? '（要有 ' + need[k].join('') + '）' : ''));
  ok(typeof U.mkPenNote === 'string' && [...U.mkPenNote.replace('{n}', '9')].length <= 16, 'waveC.ui.mkPenNote ≤16 字（對決結果行小字）');
  ok(U.drinkNames && ['tea', 'coffee', 'sorghum'].every(k => typeof U.drinkNames[k] === 'string' && U.drinkNames[k]) && U.drinkNames.tea === '冬瓜茶' && U.drinkNames.coffee === '熱美式' && U.drinkNames.sorghum === '高粱', 'waveC.ui.drinkNames：冬瓜茶、熱美式、高粱');
  ok((W.fairStations || {}).doctor === '唱片醫生' && typeof (W.fairLines || {}).doctor === 'string', 'waveC.fairStations.doctor＝唱片醫生（跟 G 聆聽室洗碟台分開取名）、fairLines.doctor');
  ok(!/安可|刮傷|刮痕|洗碟台/.test(JSON.stringify(Object.keys(need).map(k => U[k]))), '新攤的字不准「安可」「刮傷」「洗碟台」');
  const mo = ((C.career || {}).ui || {}).moneyOnly;
  ok(typeof mo === 'string' && !/不會變強/.test(mo), 'career.ui.moneyOnly 改字（SPEC-I §7.3：錢能買重壓、飲料之後「不會變強」不成立）');
  // 算命心情題的題庫（主站檔；遊戲端只讀）
  try {
    const Q = JSON.parse(fs.readFileSync(path.join(ROOT, 'mood-quiz.json'), 'utf8')), B = JSON.parse(fs.readFileSync(path.join(ROOT, 'mood-bank.json'), 'utf8'));
    const P = E && E.moodPrep ? E.moodPrep(Q) : null;
    ok(P && P.rows.length >= 30, 'mood-quiz.json：題目可用（moodPrep ≥30 題）');
    ok(Q.moods && Object.keys(Q.moods).length >= 2 && Object.values(Q.moods).every(m => m && typeof m.name === 'string' && m.name), 'mood-quiz.json：moods 都有 name');
    const ix = E && E.moodIndex ? E.moodIndex(C) : {}, per = {};
    for (const k of Object.keys(B.passages || {})) if (ix[k]) for (const m of Object.keys(B.passages[k])) per[m] = (per[m] || 0) + 1;
    const lack = Object.keys(Q.moods || {}).filter(m => !(per[m] > 0));
    ok(!lack.length, 'mood-bank.json：每種心情在遊戲卡池（非頂點）至少一張有段落' + (lack.length ? '（缺：' + lack.join('、') + '）' : ''));
  } catch (e) { ok(false, '讀不到 mood-quiz.json／mood-bank.json：' + (e && e.message)); }
  return bad;
}
export function bgmProblems(C) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const B = C.bgm || {};
  if (!ok(C.bgm && typeof C.bgm === 'object', '沒有 C.bgm')) return bad;
  const num = (k, lo, hi) => ok(typeof B[k] === 'number' && B[k] >= lo && B[k] <= hi, 'bgm.' + k + ' 要在 ' + lo + '–' + hi + '（現在 ' + B[k] + '）');
  num('popMs', 6000, 10000); num('popGap', 120000, 600000); num('tries', 1, 3); num('retryMs', 30000, 300000); num('idleMs', 300000, 1800000);
  num('fetchMax', 1, 30); num('resumeMs', 500, 3000); num('fadeIn', 0, 3000);
  num('giveUpMs', 2500, 30000); num('popWait', 2000, 15000); num('popTapWait', 2000, 15000);   // 第 I 波修正：輪播抓檔等多久、泡泡等鏡頭停／聊天完多久
  num('popChatGap', 0, 3000); num('popHoldMax', 0, 30000);   // 第 I 波第三輪審查：聊天剛收再等一拍、為了等人開口最多多等多久
  num('mqDelay', 300, 2500); num('mqPxS', 20, 120); num('mqMaxS', 1, 4);                         // 第 I 波 post：第二行捲動（開始＋最久捲完要在 popMs 裡，停在尾巴給人看）
  ok(B.mqDelay + B.mqMaxS * 1000 <= B.popMs - 1000, 'bgm.mqDelay＋mqMaxS 要比 popMs 少 1 秒以上（捲完要停在尾巴給人看）');
  const V = B.vols;
  ok(Array.isArray(V) && V.length === 3 && V.every(v => typeof v === 'number' && v > 0 && v <= 1) && V[0] < V[1] && V[1] < V[2] && V[1] === 0.5, 'bgm.vols 要三段遞增、中＝0.5（fx MUSIC_VOL）');
  const U = B.ui || {};
  for (const k of ['np', 'tapPlay', 'icon', 'bgm', 'vol', 'src', 'srcBag', 'srcBoth', 'note']) ok(typeof U[k] === 'string' && U[k], 'bgm.ui.' + k);
  ok(Array.isArray(U.volNames) && U.volNames.length === 3 && U.volNames.every(x => typeof x === 'string' && x), 'bgm.ui.volNames 三個');
  ok(!/曲|歌名/.test([U.np, U.tapPlay].join('')), 'bgm.ui 收音機旁的字不提曲名（沒有資料）');
  ok(C.bgmTag === '新', 'C.bgmTag');
  const K = C.career || {}, lad = (K.ladder || []).find(L => L && L.key === 'bgmShelf');
  ok(lad && lad.lv === 5 && !lad.soon, 'career.ladder 要有 Lv5 bgmShelf（第 I 波 §7.3 d）');
  ok(((K.ui || {}).ladder || {}).bgmShelf, 'career.ui.ladder.bgmShelf 名字');
  return bad;
}
// 跟主站比（走鐘只警告）：回傳警告字串陣列；讀不到主站檔也只警告
export function tuneWarnings(C) {
  const w = [];
  const T = C.tunes || {};
  let moods = null, tuneJs = null;
  try { moods = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/mood/card-moods.json'), 'utf8')); } catch (e) { w.push('讀不到 ../data/mood/card-moods.json：' + e.message); }
  try { tuneJs = fs.readFileSync(path.join(ROOT, 'dip-tune.js'), 'utf8'); } catch (e) { w.push('讀不到 ../dip-tune.js：' + e.message); }
  if (moods && moods.names) for (const k of TUNE_CELLS) if ((T.names || {})[k] !== moods.names[k]) w.push('tunes.names.' + k + '＝' + (T.names || {})[k] + '，主站 card-moods.json 是 ' + moods.names[k]);
  if (tuneJs) {
    const cc = /const CELL_COLOR = \{([^}]*)\}/.exec(tuneJs), od = /const ORDER = \[([^\]]*)\]/.exec(tuneJs);
    if (!cc) w.push('dip-tune.js 找不到 CELL_COLOR（格式變了？）');
    else for (const [, k, v] of cc[1].matchAll(/(\w+):\s*'(#[0-9a-fA-F]{6})'/g)) if (String((T.colors || {})[k] || '').toLowerCase() !== v.toLowerCase()) w.push('tunes.colors.' + k + '＝' + (T.colors || {})[k] + '，主站 dip-tune.js CELL_COLOR 是 ' + v);
    if (!od) w.push('dip-tune.js 找不到 ORDER（格式變了？）');
    else { const o = [...od[1].matchAll(/'(\w+)'/g)].map(m => m[1]); if (JSON.stringify(o) !== JSON.stringify(T.order || [])) w.push('tunes.order＝' + (T.order || []).join(' ') + '，主站 dip-tune.js ORDER 是 ' + o.join(' ')); }
  }
  // 每張卡的 tune 跟現在的 card-moods.json 判的格（跟 bake-cards.mjs 同一套：fnv1a32(catalogId)、檔內 thresholds）
  if (moods && Array.isArray(moods._h) && moods.thresholds) {
    const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const M = moods.thresholds, by = new Map(); moods._h.forEach((h, i) => { if (moods.cards[i]) by.set(h, moods.cards[i]); });
    const cellOf = (x, y, z) => (x >= M.x ? (y >= M.y ? (z >= M.z ? 'boil' : 'charge') : (z >= M.z ? 'lift' : 'crisp')) : (y >= M.y ? (z >= M.z ? 'languid' : 'decay') : (z >= M.z ? 'calm' : 'still')));
    const drift = [], miss = [];
    for (const c of Object.values(C.cards || {})) {
      const m = by.get(fnv((c.artist + '|' + c.album).toLowerCase().replace(/\//g, '-').trim()));
      if (!m) { miss.push(c.id); continue; }
      const now = cellOf(m[0], m[1], m[2]); if (now !== c.tune) drift.push(c.id + '（遊戲 ' + c.tune + '、主站現在 ' + now + '）');
    }
    if (miss.length) w.push('主站 card-moods.json 現在查不到 ' + miss.length + ' 張（例 ' + miss.slice(0, 3).join('、') + '）：主站改了藝人／專輯名？');
    if (drift.length) w.push('卡的頻率跟主站現在不一樣 ' + drift.length + ' 張（例 ' + drift.slice(0, 3).join('、') + '）：bake-cards.mjs --covers-only --no-verify 重烘');
  }
  return w;
}

// ================================================================================================
// 頂點卡純輔助卡試做（?apex=1）：C.apexTrial（見檔頭）
// ================================================================================================
const APEX_BANNED = ['不會被剋', '必中', '免疫', '無視'];
const clen = s => [...String(s)].length;
export function apexProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const A = C.apexTrial;
  if (A == null) return bad;                                   // 試做拿掉了：不檢查
  if (!ok(A && typeof A === 'object', 'apexTrial 要是物件')) return bad;
  const OPS = E.APEX_OPS || {}, CARDS = C.cards || {};
  ok(Number.isInteger(A.winHeal) && A.winHeal >= 0 && A.winHeal <= 10, 'apexTrial.winHeal 要是 0–10 的整數');
  const seen = new Set(), cardsSeen = new Set(), usedOps = new Set();
  const paramsOk = (op, params, where, cap) => {
    const spec = OPS[op];
    if (!ok(spec, where + '：op ' + op + ' 不在 engine APEX_OPS')) return;
    if (!ok(params && typeof params === 'object' && !Array.isArray(params), where + '：params 要是物件')) return;
    for (const k of Object.keys(params)) ok(k in spec.params, where + '：' + op + ' 沒有參數 ' + k);
    for (const [k, rg] of Object.entries(spec.params)) {
      const v = params[k];
      if (rg === 'bool') { ok(v === undefined || typeof v === 'boolean', where + '：' + op + '.' + k + ' 要是布林'); continue; }
      if (v === undefined && (spec.opt || []).includes(k)) continue;
      if (!ok(Number.isInteger(v) && v >= rg[0] && v <= rg[1], where + '：' + op + '.' + k + '＝' + v + ' 不在 ' + rg[0] + '–' + rg[1])) continue;
      if (cap && cap[k] != null) ok(v <= cap[k], where + '：' + op + '.' + k + '＝' + v + ' 超過這個時機的上限 ' + cap[k]);
    }
    usedOps.add(op);
  };
  for (const t of TIERS) {
    const L = A[t], w0 = 'apexTrial.' + t;
    if (!ok(Array.isArray(L) && L.length === 15, w0 + '：要 15 張（店主 11-20 挑定：三派各 15）')) continue;
    ok(L[0] && L[0].card === C.aces[t], w0 + '[0] 要是 C.aces.' + t + '（預設那張）');
    L.forEach((x, k) => {
      const w = w0 + '[' + k + ']（' + (x && x.card) + '）';
      if (!ok(x && typeof x === 'object', w + '：不是物件')) return;
      const c = CARDS[x.card];
      ok(c && c.tier === t, w + '：卡不存在或 tier 不是 ' + t);
      ok(!cardsSeen.has(x.card), w + '：卡重複'); cardsSeen.add(x.card);
      ok(typeof x.id === 'string' && /^[a-z0-9-]+$/.test(x.id) && !seen.has(x.id), w + '：能力 id 要英數短橫線、全表唯一：' + x.id); seen.add(x.id);
      ok(typeof x.name === 'string' && x.name && clen(x.name) <= 8, w + '：name ≤8 字：' + x.name);
      ok(typeof x.text === 'string' && x.text && clen(x.text) <= 25, w + '：text ≤25 字（' + clen(x.text) + '）：' + x.text);
      for (const b of APEX_BANNED) ok(!String(x.text).includes(b) && !String(x.name).includes(b), w + '：禁區字「' + b + '」');
      if (!ok(E.APEX_TIMINGS.includes(x.timing), w + '：timing ' + x.timing)) return;
      const tm = x.timing === 'duel' ? 'duel' : 'hand';               // hold 的大效果＝這手
      if (x.op === 'combo') {
        const ops = x.params && x.params.ops;
        if (ok(Array.isArray(ops) && ops.length >= 2 && Object.keys(x.params).length === 1, w + '：combo 要 params.ops（2 個以上原語）'))
          for (const o of ops) { ok(OPS[o.op] && OPS[o.op].timing.includes(tm), w + '：combo 裡的 ' + o.op + ' 不能用在 ' + tm); paramsOk(o.op, o.params || {}, w, tm === 'duel' ? (OPS[o.op] || {}).duelMax : null); }
        usedOps.add('combo');
      } else {
        ok(OPS[x.op] && OPS[x.op].timing.includes(tm), w + '：' + x.op + ' 不能用在 ' + x.timing);
        ok(!(OPS[x.op] || {}).swapOnly, w + '：' + x.op + ' 只給 ?fac=1&apex=1 換一格用（C.factions.apexSwap），不放 C.apexTrial');
        paramsOk(x.op, x.params, w, tm === 'duel' ? (OPS[x.op] || {}).duelMax : null);
      }
      if (x.timing === 'hold') {
        if (ok(x.hold && typeof x.hold === 'object' && OPS[x.hold.op] && OPS[x.hold.op].small, w + '：hold 要有 {op, params}，而且 op 准當「留著」的小效果')) { paramsOk(x.hold.op, x.hold.params || {}, w + '.hold', OPS[x.hold.op].smallMax); ok(((A.holdNotes || {})[x.hold.op]), w + '：holdNotes 沒有 ' + x.hold.op); }
        ok(clen(x.text) <= 25 && /^留著：.+；用掉：/.test(x.text), w + '：留著型的說明要「留著：…；用掉：…」');
      } else ok(x.hold === null, w + '：只有 timing hold 才有 hold（其他要 null）');
      ok(typeof x.fact === 'string' && x.fact, w + '：fact（典故出處）');
    });
  }
  ok(Array.isArray(C.apexTrialOnly) && sameSet(C.apexTrialOnly, [...cardsSeen].filter(id => !Object.values(C.aces).includes(id))), 'apexTrialOnly＝名單扣 C.aces');
  const N = A.notes || {};
  for (const op of usedOps) if (op !== 'reveal') ok(typeof N[op] === 'string' && N[op], 'apexTrial.notes 少了 ' + op);
  if (usedOps.has('critLeech')) { ok(N.leech, 'apexTrial.notes 少了 leech（拆穿回血 ×1）'); ok(N.leechFull, 'apexTrial.notes 少了 leechFull（拆穿回血：抓到但聲望是滿的）'); }
  for (const k of ['none', 'noneHonest']) ok(typeof N[k] === 'string' && N[k], 'apexTrial.notes 少了 ' + k);
  for (const [k, v] of Object.entries(N).concat(Object.entries(A.holdNotes || {}))) ok(typeof v === 'string' && clen(v.replace(/\{(d|h)\}/g, '12').replace('{name}', '一二三四五')) <= 25, 'apexTrial 結果句 ' + k + ' 代入後超過 25 字：' + v);
  const U = A.ui || {};
  for (const k of ['slot', 'use', 'used', 'usedNote', 'noStar', 'rule', 'intro', 'pickTitle', 'pickGo', 'infoTitle', 'revealHonest', 'revealBluff', 'fired', 'rulesFoot', 'full', 'hitBoth', 'loseFree', 'eAceNote']) ok(typeof U[k] === 'string' && U[k], 'apexTrial.ui.' + k);
  ok(U.timing && ['hand', 'duel', 'hold'].every(k => typeof U.timing[k] === 'string' && U.timing[k]), 'apexTrial.ui.timing 三種');
  for (const [k, v] of Object.entries(A.tips || {})) ok(typeof v === 'string' && clen(v) <= 20, 'apexTrial.tips.' + k + ' ≤20 字');
  ok(C.apexTrialTag === '新', 'C.apexTrialTag');
  return bad;
}

// ================================================================================================
// v6 第 4 段熟客講唱片冷知識（C.trivia、C.triviaLines；scratchpad v6/s4/design.md A-2、A-3）
export function triviaCfgProblems(C) {
  const P = [], ok = (c, m) => { if (!c) P.push(m); return !!c; };
  const T = C.trivia; if (T == null) return P;
  ok(typeof T.on === 'boolean', 'trivia.on 要是 true／false');
  const num = (k, lo, hi, int) => ok(typeof T[k] === 'number' && isFinite(T[k]) && T[k] >= lo && T[k] <= hi && (!int || Math.floor(T[k]) === T[k]), 'trivia.' + k + ' 要是 ' + lo + '–' + hi + (int ? ' 的整數' : ''));
  num('w', 0, 100); num('wz', 0, 100); num('againP', 0, 1); num('gap', 0, 20, true); num('maxTrip', 1, 10, true); num('outP', 0, 1); num('ring', 10, 1000, true); num('maxAlbum', 4, 40, true); num('timeout', 500, 10000, true);
  const SRC = ['bag', 'shelf', 'own'];
  if (ok(T.srcW && typeof T.srcW === 'object', 'trivia.srcW 要是物件')) for (const k of SRC) ok(typeof T.srcW[k] === 'number' && T.srcW[k] >= 0, 'trivia.srcW.' + k + ' 要是非負數');
  ok(SRC.includes(T.firstSrc), 'trivia.firstSrc 要是 bag／shelf／own');
  if (ok(T.site && typeof T.site === 'object', 'trivia.site 要是物件')) for (const [k, v] of Object.entries(T.site)) ok(/^[a-z0-9.-]+$/.test(k) && typeof v === 'string' && v, 'trivia.site.' + k + '：鍵是網址片段、值是站名');
  ok(typeof T.srcFmt === 'string' && T.srcFmt.includes('{album}') && T.srcFmt.includes('{site}'), 'trivia.srcFmt 要有 {album}{site}');
  ok(!!C.triviaTag, '沒有 triviaTag');
  const L = C.triviaLines;
  if (!ok(Array.isArray(L), 'C.triviaLines 要是陣列')) return P;
  for (const who of Object.keys(C.regulars || {})) {
    for (const src of SRC) {
      const a = L.filter(l => l && l.who === who && l.cat === 'tvIn' && l.need && l.need.src === src);
      ok(a.length >= 2 && a.some(l => !/\{album\}/.test([].concat(l.text).join(''))), 'triviaLines：' + who + ' 的 ' + src + ' 開場要 ≥2 句、至少一句不帶 {album}');
    }
    ok(L.filter(l => l && l.who === who && l.cat === 'tvOut').length >= 2, 'triviaLines：' + who + ' 的收尾要 ≥2 句');
  }
  return P;
}
// v6 第 4 段發燒配件 gear2（C.gear2＋C.relics 帶 g2 的那 11 件；匯出 gear2Problems(C, E)；規格 scratchpad v6/s4/design.md B 節、s4/engine.md）：
//   C.gear2 拿掉＝不檢查（帶 g2 的配件也不准有）；on／rewardTwo 布林；帶 g2 的配件：g2 ∈ debuff／cond／grow／cost、fx 是物件、鍵只准白名單（G2_FX）、數字在範圍、
//   至少一個效果鍵；debuff 類要有削弱鍵（bluffHit／eHp／blockHit／cut／atkFirst）、非 debuff 不准有；cost 類要有 hurt＋note2（≤12 字）、hurt／note2 只准 cost 類；
//   cut 只出隨機版（cutMode 'rand'）、need 只跟 fullHit、max 只跟 rack；cls 是 normal／elite／boss 的子集合；desc ≤16、note ≤12、tag；不准有 price（一律 $3,000）、boost、type；
//   沒有 g2 的舊配件不准有 fx（engine 照 fx 結算，不看 g2）；新配件不准放進序章三選一、rewards.relicPool、櫃檯（只靠 C.gear2 的兩個池子，關掉才真的拿不到）；
//   reward ⊂ debuff 類、不重複；gear ⊂ 帶 g2 的、不重複；pref 的鍵是配件、值 0–10；ui 六句（hpCut 有 {n}、rackLeft 有 {n}{k}{max}、tip ≤20 字、其他 ≤16 字）；gear2Tag；
//   engine：開著＝relicOk 認得新配件、g2List 照 C.gear2；關著的拷貝＝relicOk 擋掉、g2List 空
// ================================================================================================
const G2_FX = { cls: 'cls', cut: [1, 2], cutMode: ['rand'], eHp: [-3, -1], blockHit: [1, 3], combo: [1, 3], fullHit: [1, 3], need: [2, 3], hit: [1, 3], hurt: [1, 3], wornHit: [1, 3], bluffHit: [1, 3], atkFirst: [1, 3], rack: [3, 10], max: [1, 5] };
const G2_DEBUFF = ['bluffHit', 'eHp', 'blockHit', 'cut', 'atkFirst'], G2_AUX = ['cls', 'cutMode', 'need', 'max'];
export function gear2Problems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const R = C.relics || {}, G = C.gear2;
  const g2ids = Object.keys(R).filter(id => R[id] && R[id].g2 != null);
  for (const [id, r] of Object.entries(R)) if (r && r.g2 == null && !r.v18) ok(r.fx == null && r.note2 == null, 'relics.' + id + '：舊配件（沒有 g2）不准有 fx／note2（engine 照 fx 結算）');
  if (G == null) { ok(!g2ids.length, 'C.gear2 拿掉了，帶 g2 的配件也要拿掉：' + g2ids.join(' ')); return bad; }
  if (!ok(G && typeof G === 'object' && !Array.isArray(G), 'gear2 要是物件')) return bad;
  for (const k of ['on', 'rewardTwo']) ok(typeof G[k] === 'boolean', 'gear2.' + k + ' 要是布林');
  const len = s => [...String(s)].length;
  for (const id of g2ids) {
    const r = R[id], w = 'relics.' + id;
    ok(['debuff', 'cond', 'grow', 'cost'].includes(r.g2), w + '.g2 要是 debuff／cond／grow／cost：' + r.g2);
    ok(typeof r.desc === 'string' && len(r.desc) >= 1 && len(r.desc) <= 16, w + '.desc 要 1–16 字');
    ok(typeof r.note === 'string' && len(r.note) >= 1 && len(r.note) <= 12, w + '.note 要 1–12 字');
    ok(!!r.tag, w + '：沒有 tag');
    ok(!('price' in r) && !r.boost && r.type == null && r.v4 == null, w + '：不准有 price（一律 $3,000）／boost／type／v4');
    const f = r.fx;
    if (!ok(f && typeof f === 'object' && !Array.isArray(f), w + '.fx 要是物件')) continue;
    for (const [k, v] of Object.entries(f)) {
      const rg = G2_FX[k];
      if (!ok(rg, w + '.fx：不認得的鍵 ' + k + '（白名單 ' + Object.keys(G2_FX).join(' ') + '；量過不出貨的 aceDown／seal／firstStar／eAtk… 不准回來）')) continue;
      if (rg === 'cls') ok(Array.isArray(v) && v.length >= 1 && v.every(x => ['normal', 'elite', 'boss'].includes(x)) && new Set(v).size === v.length, w + '.fx.cls 要是 normal／elite／boss 的子集合（不重複）');
      else if (typeof rg[0] === 'string') ok(rg.includes(v), w + '.fx.' + k + ' 要是 ' + rg.join('／'));
      else ok(Number.isInteger(v) && v >= rg[0] && v <= rg[1], w + '.fx.' + k + ' 要是 ' + rg[0] + '–' + rg[1] + ' 的整數：' + v);
    }
    const keys = Object.keys(f), eff = keys.filter(k => !G2_AUX.includes(k));
    ok(eff.length >= 1, w + '.fx 至少一個效果鍵（cls／cutMode／need／max 不算）');
    ok(r.g2 === 'debuff' ? keys.some(k => G2_DEBUFF.includes(k)) : !keys.some(k => G2_DEBUFF.includes(k)), w + '：debuff 類要有削弱鍵（' + G2_DEBUFF.join(' ') + '），其他類不准有');
    ok((r.g2 === 'cost') === ('hurt' in f), w + '：hurt（被剋多扣）只准、而且一定要在 cost 類');
    ok(('hurt' in f) === (r.note2 != null), w + '：有 hurt 才有 note2（被剋那下的結果句），反之亦然');
    if (r.note2 != null) ok(typeof r.note2 === 'string' && len(r.note2) >= 1 && len(r.note2) <= 12, w + '.note2 要 1–12 字');
    ok(!('cut' in f) || f.cutMode === 'rand', w + '：cut 只出隨機版（cutMode \'rand\'）');
    ok(!('cutMode' in f) || 'cut' in f, w + '：cutMode 要跟 cut 一起');
    ok(!('need' in f) || 'fullHit' in f, w + '：need 只跟 fullHit');
    ok(('max' in f) === ('rack' in f), w + '：rack 與 max 要一起');
  }
  const RW = (C.rewards || {}), base = [].concat(RW.prologueRelics || [], RW.relicPool || [], (C.relicShop || {}).pool || []);
  ok(!base.some(id => g2ids.includes(id)), '新配件不准放進序章三選一／rewards.relicPool／櫃檯（只走 C.gear2 的池子，關掉才真的拿不到）');
  const list = (k, where, pred, msg) => {
    const a = G[k];
    if (!ok(Array.isArray(a) && a.length >= 1, 'gear2.' + k + ' 要是非空陣列')) return;
    ok(new Set(a).size === a.length, 'gear2.' + k + ' 不准重複');
    for (const id of a) ok(R[id] && pred(R[id]), 'gear2.' + k + '：' + id + ' ' + msg);
  };
  list('reward', 'reward', r => r.g2 === 'debuff', '要是 debuff 類的新配件（菁英／藏家獎勵只放削弱）');
  list('gear', 'gear', r => r.g2 != null, '要是帶 g2 的新配件');
  if (ok(G.pref && typeof G.pref === 'object' && !Array.isArray(G.pref), 'gear2.pref 要是物件')) for (const [id, v] of Object.entries(G.pref)) ok(R[id] && typeof v === 'number' && isFinite(v) && v >= 0 && v <= 10, 'gear2.pref.' + id + '：配件要存在、值 0–10');
  const U = G.ui || {}, UK = { hpCut: ['n'], rackUp: [], rackLeft: ['n', 'k', 'max'], rackMax: ['k', 'max'], tagDebuff: [], tagCost: [], tip: [], stampBluff: [] };
  for (const [k, holes] of Object.entries(UK)) {
    const v = U[k];
    if (!ok(typeof v === 'string' && v, 'gear2.ui.' + k + ' 要是字串')) continue;
    for (const h of holes) ok(v.includes('{' + h + '}'), 'gear2.ui.' + k + ' 要有 {' + h + '}');
    const got = (v.match(/\{(\w+)\}/g) || []).map(x => x.slice(1, -1));
    ok(got.every(h => holes.includes(h)), 'gear2.ui.' + k + ' 只准 ' + (holes.length ? holes.map(h => '{' + h + '}').join('') : '沒有空格'));
    ok(len(v.replace(/\{\w+\}/g, '')) <= (k === 'tip' ? 20 : 16), 'gear2.ui.' + k + ' 超過 ' + (k === 'tip' ? 20 : 16) + ' 字（不算 {x}）');
  }
  ok(!!C.gear2Tag, '沒有 gear2Tag');
  if (E && typeof E.g2List === 'function' && typeof E.g2On === 'function') {
    const OFF = Object.assign({}, C, { gear2: Object.assign({}, G, { on: false }) }), ON = Object.assign({}, C, { gear2: Object.assign({}, G, { on: true }) });
    ok(E.g2On(ON) && !E.g2On(OFF), 'engine g2On 照 gear2.on');
    ok(JSON.stringify(E.g2List(ON, 'reward')) === JSON.stringify(G.reward) && E.g2List(OFF, 'reward').length === 0 && E.g2List(OFF, 'gear').length === 0, 'engine g2List：開著＝C.gear2 的池子、關著＝空');
    if (typeof E.relicPrice === 'function') for (const id of g2ids) ok(E.relicPrice(C, id) === (C.economy || {}).relicPrice, 'relics.' + id + '：relicPrice＝economy.relicPrice');
  } else bad.push('engine 沒有 g2On／g2List（v6 第 4 段 gear2）');
  return bad;
}

// v7「讓對決更好玩」（C.v7；匯出 v7Problems(C, E)；規格 dev/v7/SPEC.md §1、§2；進度 dev/v7/build/NOTES.md）：
//   C.v7 拿掉＝不檢查（engine v7Of＝null＝舊規則）；頂層鍵＝on／rules＋engine V7_SEC 的每一節（不准多、不准少：關著的規則也要有數字，打開才不會讀到 undefined）；
//   on 布林；rules＝engine V7_RULES 每條一個布林（不多不少）；打開的只准是引擎已經接上的（engine V7_IMPL）；
//   backs.max 1–5、backs.hide 0｜1（剛拿的那張蓋著）；held.fb 'other'｜'honest'、held.q／held.rho（可以不給；照實率曲線與讀你的 v7 蓋值，鍵＝C.trial.curve.q／read.rho 的鍵）；
//   decks：star 分段表（[到第幾位, 最低, 最高]；位數嚴格遞增、最後一段 0＝之後；星 3–6、最低 ≤ 最高、主打星要比 off 高）、off 1–3、
//     shapes＝一般與菁英客人每位一個（[主打色, 第二色, 第三色] 三個非負整數、不遞增、加起來＝那位的牌組張數、第 1 位起就三色＝每色 ≥1）、
//     同一輪（3 位一般＋1 位菁英＋藏家）怎麼排都至少三種形狀、boss 三個正整數加起來＝藏家牌組張數、floor／lootKeep 布林；shopKeep（可以不給）{on 布林, from 某一輪的第一位}；
//   flip：lv1／readCaught 布林、give 的鍵＝出貨六張（C.assist.list）值 'again'｜'hit'、hit 1–3、lvHit 三個 0–3 的整數不遞減、readHit 0–2；
//   arc：hp.normal／hp.boss 分段表（[到第幾位, 聲望]；位數嚴格遞增、最後一段 0、聲望 10–40 不遞減）、atk {cap 1–9、capTo ≥1、every ≥1}、heal {normal, elite, boss} 0–10 整數；
//     late（E3，可以不給）{from 某一輪的第一位而且在聲望表最後一段, hpAdd／hpEvery, atkAdd／atkEvery, feintStep／feintMax, rhoStep／rhoMax}；
//   rest.n 1–3；wearBack 0–5；lineupFrom＝某一輪的第一位（1、6、11…）；major.max 1–3；counter {n 1–6、pool 'all'｜配件 id 陣列、skip 配件 id 陣列}；carry 0–3；
//   ui（畫面字的 v7 版，不進快照）：luRule／wearRule／rest／restRule／handsLu／backSub＋S2 畫面的鍵（白名單 UK），≤30 字、數字跟 lineupFrom／C.wear.grooves／wearBack 對得上；restRule 是 {n} 樣板（畫面套 rest.n）；
//   relics.fx：鍵是 C.relics 的配件、值是物件、效果鍵白名單（V7_FX）與範圍；
//   engine：v7Of 照 on／rules（總開關關掉的拷貝＝null；沒指定＝rules 開著的那幾條；'all'＝每條都在、每一節都帶到；false＝null）
// ================================================================================================
const V7_FX = { sameHit: [1, 5], bluffHit: [1, 5], caughtHit: [1, 5], combo: [1, 5], combo3: [1, 5], backHit: [1, 5], colorHit: [1, 5], guard: [1, 5], cut: [1, 2], cutMode: ['rand'], handPlus: [1, 3] };
export function v7Problems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const V = C.v7;
  if (V == null) return bad;
  if (!ok(V && typeof V === 'object' && !Array.isArray(V), 'v7 要是物件')) return bad;
  const RULES = (E && E.V7_RULES) || [], SEC = (E && E.V7_SEC) || {};
  if (!ok(RULES.length && Object.keys(SEC).length, 'engine 沒有 V7_RULES／V7_SEC（v7 骨架）')) return bad;
  const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const secs = [...new Set(RULES.flatMap(k => SEC[k] || []))], top = ['on', 'rules', 'ui'].concat(secs);   // ui＝畫面字的 v7 版（不進快照）
  for (const k of Object.keys(V)) ok(top.includes(k), 'v7：不認得的鍵 ' + k + '（只准 ' + top.join(' ') + '）');
  for (const k of secs) ok(V[k] !== undefined, 'v7.' + k + '：沒有這一節（關著的規則也要有數字）');
  ok(typeof V.on === 'boolean', 'v7.on 要是布林');
  if (ok(obj(V.rules), 'v7.rules 要是物件')) {
    for (const k of RULES) ok(typeof V.rules[k] === 'boolean', 'v7.rules.' + k + ' 要是布林');
    for (const k of Object.keys(V.rules)) ok(RULES.includes(k), 'v7.rules：不認得的規則 ' + k + '（engine V7_RULES：' + RULES.join(' ') + '）');
    const IMPL = (E && E.V7_IMPL) || [];
    for (const k of RULES) if (V.rules[k] === true) ok(IMPL.includes(k), 'v7.rules.' + k + '：引擎還沒接上這條（engine V7_IMPL：' + (IMPL.join(' ') || '空') + '），先關著');
  }
  // 分段表：[到第幾位, …值]，位數嚴格遞增、最後一段 0＝之後
  const steps = (T, where, w) => {
    if (!ok(Array.isArray(T) && T.length >= 1 && T.every(r => Array.isArray(r) && r.length === w && r.every(Number.isInteger)), where + ' 要是 [到第幾位, …] 的分段表（每段 ' + w + ' 個整數）')) return false;
    ok(T[T.length - 1][0] === 0, where + '：最後一段的位數要是 0（＝之後）');
    for (let i = 0; i < T.length - 1; i++) ok(T[i][0] >= 1 && (i === 0 || T[i][0] > T[i - 1][0]), where + '：位數要嚴格遞增（最後一段 0 除外）');
    return true;
  };
  const per = ((C.trial || {}).classes || []).length || 5;
  if (ok(obj(V.backs), 'v7.backs 要是物件')) {
    ok(int(V.backs.max, 1, 5), 'v7.backs.max 要是 1–5');
    ok(V.backs.hide === 0 || V.backs.hide === 1, 'v7.backs.hide 要是 0（三張全亮）或 1（剛拿的那張蓋著）');   // 店主 12-10 試玩回饋七
    ok(Object.keys(V.backs).every(k => k === 'max' || k === 'hide'), 'v7.backs 有不認得的鍵（只認 max、hide）');
  }
  if (ok(obj(V.held), 'v7.held 要是物件')) {
    ok(['other', 'honest'].includes(V.held.fb), "v7.held.fb 要是 'other'｜'honest'");
    // S1b 調整用的蓋值（可以不給）：q＝C.trial.curve.q 的鍵（照實率曲線的 v7 值）、rho＝C.trial.curve.read.rho 的鍵（讀你的 v7 值）
    const HK = { q: { easy: [0, 1], normal: [0, 1], feintBase: [0, 1], feintStep: [0, 0.2], feintFrom: [1, 99], feintMax: [0, 1] }, rho: { normal: [0, 1], hard: [0, 1], step: [0, 0.2], max: [0, 1], boss: [0, 1] } };
    for (const k of Object.keys(V.held)) ok(k === 'fb' || HK[k], 'v7.held：不認得的鍵 ' + k + '（只准 fb q rho）');
    for (const s of Object.keys(HK)) if (V.held[s] !== undefined && ok(obj(V.held[s]), 'v7.held.' + s + ' 要是物件'))
      for (const [k, x] of Object.entries(V.held[s])) ok(HK[s][k] && typeof x === 'number' && x >= HK[s][k][0] && x <= HK[s][k][1], 'v7.held.' + s + '.' + k + '：不認得的鍵或超出範圍（' + Object.keys(HK[s]).join(' ') + '）');
  }
  const D = V.decks;
  if (ok(obj(D), 'v7.decks 要是物件')) {
    ok(int(D.off, 1, 3), 'v7.decks.off 要是 1–3');
    const dk = ['main', 'mix', 'off', 'shapes', 'boss', 'ownTo', 'floor', 'lootKeep', 'shopKeep'];
    for (const k of Object.keys(D)) ok(dk.includes(k), 'v7.decks：不認得的鍵 ' + k + '（只准 ' + dk.join(' ') + '）');
    if (steps(D.main, 'v7.decks.main', 3)) for (const r of D.main) ok(int(r[1], 3, 6) && int(r[2], 3, 6) && r[1] <= r[2] && r[1] > D.off, 'v7.decks.main：主打星 3–6、最低 ≤ 最高、要比 off 高：' + JSON.stringify(r));
    ok(typeof D.mix === 'number' && D.mix >= 0 && D.mix <= 1, 'v7.decks.mix 要是 0–1 的數字（最低與最高不同的那一段，一副牌有幾成拿最高）');
    ok(int(D.ownTo, 0, 999), 'v7.decks.ownTo 要是 ≥0 的整數（到第幾位為止他自己的唱片先留；0＝一律從卡池挑）');
    for (const k of ['floor', 'lootKeep']) ok(typeof D[k] === 'boolean', 'v7.decks.' + k + ' 要是布林');
    // E3：櫃檯箱子的唱片照這一輪的主打星壓（可以不給＝關）：{on 布林, from＝某一輪的第一位}
    if (D.shopKeep !== undefined && ok(obj(D.shopKeep), 'v7.decks.shopKeep 要是物件')) {
      for (const k of Object.keys(D.shopKeep)) ok(['on', 'from'].includes(k), 'v7.decks.shopKeep：不認得的鍵 ' + k + '（只准 on from）');
      ok(typeof D.shopKeep.on === 'boolean', 'v7.decks.shopKeep.on 要是布林');
      ok(int(D.shopKeep.from, 1, 999) && (D.shopKeep.from - 1) % per === 0, 'v7.decks.shopKeep.from 要是某一輪的第一位（1、' + (per + 1) + '、' + (2 * per + 1) + '…）：' + D.shopKeep.from);
    }
    const EN = C.enemies || {}, man = C.prologueEnemy, ids = Object.keys(EN).filter(id => id !== man);
    const normals = ids.filter(id => !EN[id].elite && !EN[id].boss), elites = ids.filter(id => EN[id].elite), boss = ids.filter(id => EN[id].boss);
    const shape = (a, n, where, min) => ok(Array.isArray(a) && a.length === 3 && a.every(x => Number.isInteger(x) && x >= min) && a[0] >= a[1] && a[1] >= a[2] && a[0] + a[1] + a[2] === n,
      where + ' 要是三個 ≥' + min + ' 的整數、不遞增、加起來 ' + n + '：' + JSON.stringify(a));
    if (ok(obj(D.shapes), 'v7.decks.shapes 要是物件')) {
      for (const id of normals.concat(elites)) shape(D.shapes[id], (EN[id].deck || []).length, 'v7.decks.shapes.' + id, 1);
      for (const id of Object.keys(D.shapes)) ok(normals.includes(id) || elites.includes(id), 'v7.decks.shapes：' + id + ' 不是一般／菁英客人');
      const key = a => JSON.stringify(a || null), bk = key(D.boss);
      let worst = 9;
      for (let i = 0; i < normals.length; i++) for (let j = i + 1; j < normals.length; j++) for (let k = j + 1; k < normals.length; k++) for (const e of elites)
        worst = Math.min(worst, new Set([normals[i], normals[j], normals[k], e].map(id => key(D.shapes[id])).concat(bk)).size);
      ok(worst >= 3, 'v7.decks.shapes：同一輪（3 位一般＋1 位菁英＋藏家）至少三種形狀，最少的排法只有 ' + worst + ' 種');
    }
    for (const id of boss) shape(D.boss, (EN[id].deck || []).length, 'v7.decks.boss', 1);
  }
  const F = V.flip;
  if (ok(obj(F), 'v7.flip 要是物件')) {
    const fk = ['lv1', 'when', 'give', 'hit', 'lvHit', 'readCaught', 'readHit'];
    for (const k of Object.keys(F)) ok(fk.includes(k), 'v7.flip：不認得的鍵 ' + k + '（只准 ' + fk.join(' ') + '）');
    for (const k of ['lv1', 'readCaught']) ok(typeof F[k] === 'boolean', 'v7.flip.' + k + ' 要是布林');
    ok(((E && E.ENC_WHEN) || ['caught']).includes(F.when) && F.when !== 'lowhp', 'v7.flip.when 要是翻面的條件（caught｜combo2｜sameWin；出貨 caught）：' + F.when);
    ok(int(F.hit, 1, 3), 'v7.flip.hit 要是 1–3');
    ok(int(F.readHit, 0, 2), 'v7.flip.readHit 要是 0–2');
    ok(Array.isArray(F.lvHit) && F.lvHit.length === 3 && F.lvHit.every(x => int(x, 0, 3)) && F.lvHit[0] <= F.lvHit[1] && F.lvHit[1] <= F.lvHit[2], 'v7.flip.lvHit 要是三個 0–3 的整數、不遞減（Lv1／Lv2／Lv3）');
    const ship = Object.values((C.assist || {}).list || {}).flat();
    if (ok(obj(F.give), 'v7.flip.give 要是物件')) {
      ok(JSON.stringify(Object.keys(F.give).sort()) === JSON.stringify(ship.slice().sort()), 'v7.flip.give 的鍵要＝出貨的輔助牌（C.assist.list）：' + ship.join('、'));
      for (const [id, g] of Object.entries(F.give)) ok(['again', 'hit'].includes(g), 'v7.flip.give.' + id + " 要是 'again'｜'hit'");
    }
  }
  const A = V.arc;
  if (ok(obj(A), 'v7.arc 要是物件')) {
    if (ok(obj(A.hp), 'v7.arc.hp 要是物件')) for (const k of ['normal', 'boss']) {
      if (!steps(A.hp[k], 'v7.arc.hp.' + k, 2)) continue;
      A.hp[k].forEach((r, i) => ok(int(r[1], 10, 40) && (i === 0 || r[1] >= A.hp[k][i - 1][1]), 'v7.arc.hp.' + k + '：聲望 10–40、不遞減：' + JSON.stringify(r)));
    }
    if (obj(A.hp)) for (const k of Object.keys(A.hp)) ok(['normal', 'boss'].includes(k), 'v7.arc.hp：只准 normal／boss（菁英比照一般）');
    ok(obj(A.atk) && int(A.atk.cap, 1, 9) && int(A.atk.capTo, 1, 999) && int(A.atk.every, 1, 999), 'v7.arc.atk 要是 {cap 1–9, capTo ≥1, every ≥1}');
    ok(obj(A.heal) && ['normal', 'elite', 'boss'].every(k => int(A.heal[k], 0, 10)) && Object.keys(A.heal).length === 3, 'v7.arc.heal 要是 {normal, elite, boss} 0–10 的整數');
    for (const k of Object.keys(A)) ok(['hp', 'atk', 'heal', 'late'].includes(k), 'v7.arc：不認得的鍵 ' + k + '（只准 hp atk heal late）');
    // E3 後段再變難（可以不給＝沒有）：from＝某一輪的第一位而且在聲望表最後一段裡（不動前面定好的尺）；hpAdd／atkAdd 0–5 整數配 hpEvery／atkEvery ≥1；feintStep／rhoStep 0–0.1 配 feintMax／rhoMax 0–1
    if (A.late !== undefined && ok(obj(A.late), 'v7.arc.late 要是物件')) {
      const L = A.late, LK = ['from', 'hpAdd', 'hpEvery', 'atkAdd', 'atkEvery', 'feintStep', 'feintMax', 'rhoStep', 'rhoMax'], num = (x, a, b) => typeof x === 'number' && x >= a && x <= b;
      for (const k of Object.keys(L)) ok(LK.includes(k), 'v7.arc.late：不認得的鍵 ' + k + '（只准 ' + LK.join(' ') + '）');
      const lastTo = obj(A.hp) && Array.isArray(A.hp.normal) && A.hp.normal.length >= 2 ? A.hp.normal[A.hp.normal.length - 2][0] : 0;
      ok(int(L.from, 1, 999) && (L.from - 1) % per === 0 && L.from > lastTo, 'v7.arc.late.from 要是某一輪的第一位、而且在聲望表最後一段（第 ' + (lastTo + 1) + ' 位起）：' + L.from);
      for (const k of ['hp', 'atk']) if (L[k + 'Add'] !== undefined || L[k + 'Every'] !== undefined) ok(int(L[k + 'Add'], 0, 5) && int(L[k + 'Every'], 1, 999), 'v7.arc.late.' + k + 'Add 0–5、' + k + 'Every ≥1（要一起給）');
      for (const k of ['feint', 'rho']) if (L[k + 'Step'] !== undefined || L[k + 'Max'] !== undefined) ok(num(L[k + 'Step'], 0, 0.1) && num(L[k + 'Max'], 0, 1), 'v7.arc.late.' + k + 'Step 0–0.1、' + k + 'Max 0–1（要一起給）');
    }
  }
  if (ok(obj(V.rest), 'v7.rest 要是物件')) ok(int(V.rest.n, 1, 3), 'v7.rest.n 要是 1–3');
  ok(int(V.wearBack, 0, 5), 'v7.wearBack 要是 0–5');
  ok(int(V.lineupFrom, 1, 999) && (V.lineupFrom - 1) % per === 0, 'v7.lineupFrom 要是某一輪的第一位（1、' + (per + 1) + '、' + (2 * per + 1) + '…）：' + V.lineupFrom);
  if (ok(obj(V.major), 'v7.major 要是物件')) { ok(int(V.major.max, 1, 3), 'v7.major.max 要是 1–3'); for (const k of Object.keys(V.major)) ok(k === 'max', 'v7.major：不認得的鍵 ' + k + '（只准 max）'); }
  const RL = C.relics || {}, relicList = (a, where) => ok(Array.isArray(a) && a.every(id => RL[id]) && new Set(a).size === a.length, where + ' 要是配件 id 陣列（不重複）');
  if (ok(obj(V.counter), 'v7.counter 要是物件')) {
    ok(int(V.counter.n, 1, 6), 'v7.counter.n 要是 1–6');
    if (V.counter.pool !== 'all') relicList(V.counter.pool, "v7.counter.pool（或 'all'）");
    relicList(V.counter.skip, 'v7.counter.skip');
    for (const k of Object.keys(V.counter)) ok(['n', 'pool', 'skip'].includes(k), 'v7.counter：不認得的鍵 ' + k + '（只准 n pool skip）');
    // 櫃檯擺得滿：池子（上架中的、扣 skip、不算側袋）扣掉身上帶滿的 relicMax 件與另外兩件主修，還要夠 n 件
    if (E && typeof E.counterPool === 'function' && int(V.counter.n, 1, 6) && Array.isArray(V.counter.skip)) {
      const pool = E.counterPool({ lineupFresh: null }, C, V.counter).filter(id => !(RL[id] && RL[id].type === 'slot')), mj = pool.filter(id => RL[id].boost).length;
      ok(pool.length - (C.relicMax || 3) - Math.max(0, mj - 1) >= V.counter.n, 'v7.counter：池子太小，身上帶滿時櫃檯擺不滿 ' + V.counter.n + ' 件（池子 ' + pool.length + ' 件、主修 ' + mj + ' 件）');
    }
  }
  ok(int(V.carry, 0, 3), 'v7.carry 要是 0–3');
  // 畫面字的 v7 版（S1b）：鍵白名單、非空字串 ≤30 字（不算 {x}）、數字跟上面的設定對得上（lineupFrom 第幾輪、耐聽幾格、換輪回幾格、休息幾手）
  if (V.ui !== undefined && ok(obj(V.ui), 'v7.ui 要是物件')) {
    const UK = ['luRule', 'wearRule', 'rest', 'restRule', 'handsLu', 'backSub',
      // S2 畫面第一段（dev/v7/ui/PLAN.md §0-2）：色背、色背底下的詞、點他名字的小框
      'backs3', 'backs2', 'backs1', 'backAce', 'backHit', 'backMiss', 'backMaybe', 'backLose', 'backHold', 'backSame', 'backSameWin', 'backSameLose', 'backSeal', 'backCut', 'backsAria', 'backHid', 'backHidMark', 'eTaste', 'eGrit',
      // S2 畫面第二段（PLAN §1-c、d、e）：休息籤、第一次休息的小提示、結果框第三行兩句、大場面的章
      'restTag', 'tipRest', 'readDodge', 'readWhy', 'bigTurn', 'bigSaw', 'bigAce',
      // S2 畫面第三段（PLAN §1-i、§1-j（c））：來客畫面的主打色、上場列、櫃檯到貨、撞主修
      'nightMain', 'guestMain', 'luRow', 'luSwap', 'luSwapAria', 'luLocked', 'luLockedAria', 'counterNew', 'counterNewAria', 'majorSwap', 'relicMajorNote',
      // S2 畫面第四段（PLAN §1-j、k、l）：開局帶一件的面板、老闆講色背那一句、規則卡補的那一句、試玩面板「v7」一段
      'relicCarryAsk', 'carryNote', 'carryGo', 'ownerBacks', 'ruleBacks', 'ownerBacksHide', 'ruleBacksHide',
      'trySec', 'tryBacks', 'tryBacksSub', 'tryLu', 'tryLuSub', 'tryRelic', 'tryRelicSub', 'tryFlip', 'tryFlipSub', 'tryFlipGo', 'tryFlipNone', 'tryOff', 'tryOffSub', 'tryRest', 'tryRestSub', 'tryHide', 'tryHideOn', 'tryHideOff', 'tryHideSub',
      // 店主 12-10「看不懂這個機制到底是怎樣？」（RULINGS 裁定 42）：老闆分句帶過的六句小提示、色背那行詞上面的說明字
      'tipHand', 'tipHid', 'tipColor', 'tipHint', 'tipLook', 'tipTone', 'backCap'];
    for (const k of Object.keys(V.ui)) ok(UK.includes(k), 'v7.ui：不認得的鍵 ' + k + '（只准 ' + UK.join(' ') + '）');
    for (const k of UK) ok(typeof V.ui[k] === 'string' && V.ui[k] && [...V.ui[k].replace(/\$?\{\w+\}/g, '')].length <= 30, 'v7.ui.' + k + ' 要是 ≤30 字的字串（不算 {x}）');
    const str = k => (typeof V.ui[k] === 'string' ? V.ui[k] : ''), rd = Math.floor((V.lineupFrom - 1) / per) + 1, G = (C.wear || {}).grooves;
    ok(str('luRule').includes('第 ' + rd + ' 輪') && str('handsLu').includes('第 ' + rd + ' 輪'), 'v7.ui.luRule／handsLu 要寫「第 ' + rd + ' 輪」（v7.lineupFrom ' + V.lineupFrom + '）');
    ok(str('wearRule').includes('出 ' + G + ' 次') && str('wearRule').includes('回 ' + V.wearBack + ' 格') && str('backSub').includes('回 ' + V.wearBack + ' 格'), 'v7.ui.wearRule／backSub 要寫「出 ' + G + ' 次」「回 ' + V.wearBack + ' 格」（C.wear.grooves、v7.wearBack）');
    ok(str('rest').includes('{n}') && obj(V.rest) && str('restRule').includes('休息 {n} 手') && !/\d/.test(str('restRule')), 'v7.ui.rest 要有 {n}、restRule 要寫「休息 {n} 手」而且不寫死數字（畫面套 v7.rest.n；RULINGS 3）');
    ok(str('backHit').includes('{n}') && str('backsAria').includes('{list}') && str('eTaste').includes('{n}') && str('eGrit').includes('{n}'), 'v7.ui.backHit／eTaste／eGrit 要有 {n}、backsAria 要有 {list}');
    // 第二段：tipRest 是 {n} 樣板（不寫死數字）、代入之後 ≤20 字（一次性小提示的上限）；結果框兩句一定各有一次「看穿」的只有 readDodge（readWhy 接在現成的看穿句後面，不能再講一次）；章的字 ≤4 個字
    ok(str('tipRest').includes('{n}') && !/\d/.test(str('tipRest')) && [...str('tipRest').replace('{n}', '3')].length <= 20, 'v7.ui.tipRest 要有 {n}、不寫死數字、代入後 ≤20 字');
    // 裁定 42：六句小提示各 ≤20 字（一次性小提示的上限）、不寫死數字（蓋幾張、手上幾張都會變）；說明字 ≤8 個字（色背框 375 寬時只有 130 px 上下）、要講得出「他出」跟「你」（那行詞是「他出這張的話你會怎樣」）
    ok(['tipHand', 'tipHid', 'tipColor', 'tipHint', 'tipLook', 'tipTone'].every(k => [...str(k)].length <= 20 && !/\d/.test(str(k))), 'v7.ui.tipHand／tipHid／tipColor／tipHint／tipLook／tipTone 各 ≤20 字、不寫死數字');
    ok([...str('backCap')].length <= 8 && str('backCap').includes('他出') && str('backCap').includes('你'), 'v7.ui.backCap ≤8 個字、要有「他出」跟「你」');
    ok(str('readDodge').includes('看穿') && !str('readWhy').includes('看穿'), 'v7.ui.readDodge 要有「看穿」、readWhy 不能有（它接在「你看穿了！」後面）');
    ok(['bigTurn', 'bigSaw', 'bigAce'].every(k => { const n = [...str(k).replace(/ /g, '')].length; return n >= 2 && n <= 4; }) && [...str('restTag')].length <= 2, 'v7.ui.bigTurn／bigSaw／bigAce 要 2–4 個字、restTag ≤2 個字');
    // 第三段：主打色兩句是樣板（{a}／{attr}＝屬性全名，畫面代入）、兩句用同一個詞「主打」（頭像下與資料卡不能兩種說法；CRITIQUE N3）；右端那一格 44px 寬＝「換」一個字、「已定」兩個字；
    //   底欄小籤 ≤4 個字（375 寬的底欄只放得下這麼多）；「櫃檯」不寫成另一個「台」字
    ok(str('nightMain').includes('{a}') && str('guestMain').includes('{attr}') && str('nightMain').startsWith('主打') && str('guestMain').startsWith('主打') && !str('guestMain').includes('常出'), 'v7.ui.nightMain 要有 {a}、guestMain 要有 {attr}，兩句都用「主打」');
    ok([...str('luSwap')].length === 1 && [...str('luLocked')].length <= 2 && [...str('counterNew')].length <= 4 && [...str('majorSwap')].length <= 4, 'v7.ui.luSwap 一個字、luLocked ≤2 個字、counterNew／majorSwap ≤4 個字');
    ok(str('counterNew').includes('櫃檯') && str('counterNewAria').includes('櫃檯'), 'v7.ui.counterNew／counterNewAria 要寫「櫃檯」');
    // 第四段：老闆那句與規則卡那句講的是同一件事、用同一個詞（封套）；老闆那句是舞台泡泡一行（≤16 個字）；規則卡那句要補上「唬人也一樣」；
    //   帶一件的小字不能寫「留」在店裡這種引擎沒做到的事（CRITIQUE B2：沒挑的存檔不留）；試玩鈕：tryLu 的位數＝lineupFrom、tryLuSub 的輪數同 luRule、tryRest 是 {n}／{m} 樣板而且不寫死數字
    ok(str('ownerBacks').includes('封套') && str('ruleBacks').includes('封套') && str('ruleBacks').includes('唬人') && [...str('ownerBacks')].length <= 16, 'v7.ui.ownerBacks／ruleBacks 都要寫「封套」、ruleBacks 要講到唬人、ownerBacks ≤16 個字（舞台泡泡一行）');
    // 蓋一張（店主 12-10 試玩回饋七；backs.hide 1 的一趟換上的兩句）：同樣寫「封套」、講到蓋著的那張；老闆那句一樣 ≤16 個字、規則卡那句照樣補「唬人」；蓋著那格的讀屏字與記號不能是空的、
    //   記號一個字（最窄 34px 的欄）；試玩面板的切換鈕：樣板要有 {now}／{to}、兩種狀態各代進去都 ≤16 個字
    ok(str('ownerBacksHide').includes('封套') && str('ownerBacksHide').includes('蓋著') && [...str('ownerBacksHide')].length <= 16, 'v7.ui.ownerBacksHide 要寫「封套」與「蓋著」、≤16 個字（舞台泡泡一行）');
    ok(str('ruleBacksHide').includes('封套') && str('ruleBacksHide').includes('唬人') && str('ruleBacksHide').includes('蓋著'), 'v7.ui.ruleBacksHide 要寫「封套」「唬人」「蓋著」');
    ok(str('backHid').length > 0 && [...str('backHidMark')].length === 1, 'v7.ui.backHid 不能是空的、backHidMark 要剛好一個字');
    ok(str('tryHide').includes('{now}') && str('tryHide').includes('{to}') && str('tryHideOn') !== str('tryHideOff') && [['tryHideOn', 'tryHideOff'], ['tryHideOff', 'tryHideOn']].every(([a, b]) => [...str('tryHide').replace('{now}', str(a)).replace('{to}', str(b))].length <= 16) && [...str('tryHideSub')].length <= 20,
      'v7.ui.tryHide 要有 {now} 與 {to}、兩種狀態代進去都 ≤16 個字、tryHideSub ≤20 個字（試玩面板切換蓋一張）');
    ok(str('relicCarryAsk').includes('配件') && !/留在|先留|留著給|寄放/.test(str('carryNote')) && [...str('carryGo')].length <= 6, 'v7.ui.relicCarryAsk 要寫「配件」、carryNote 不能寫沒挑的會留在店裡（存檔不留）、carryGo ≤6 個字');
    ok(str('tryLu').includes('第 ' + V.lineupFrom + ' 位') && str('tryLuSub').includes('第 ' + rd + ' 輪'), 'v7.ui.tryLu 要寫「第 ' + V.lineupFrom + ' 位」、tryLuSub 要寫「第 ' + rd + ' 輪」（v7.lineupFrom）');
    ok(str('tryRest').includes('{n}') && str('tryRest').includes('{m}') && !/\d/.test(str('tryRest')) && !/\d/.test(str('tryRestSub')), 'v7.ui.tryRest 要有 {n} 與 {m}、tryRest／tryRestSub 不寫死數字（試玩面板切換休息手數）');
    ok(str('tryFlipGo').includes('{album}') && str('tryFlipGo').includes('{attr}') && str('tryFlipGo').includes('翻面'), 'v7.ui.tryFlipGo 要有 {album}、{attr} 與「翻面」（試玩翻面那一顆到第 2 手的吐司）');
    ok(/^v7/.test(str('trySec')) && ['tryBacks', 'tryLu', 'tryRelic', 'tryFlip', 'tryOff', 'tryRest'].every(k => [...str(k).replace(/\{\w+\}/g, '0')].length <= 16 && [...str(k + 'Sub')].length <= 20), 'v7.ui 試玩鈕：大字 ≤16 個字、小字 ≤20 個字（280px 寬的鈕各一行：14px 與 11px）');
    { const W = ['backHit', 'backMiss', 'backMaybe', 'backLose', 'backHold', 'backSame', 'backSameWin', 'backSameLose', 'backSeal'].map(k => str(k));   // 色背底下的詞：不只靠顏色，九個詞的字要都不一樣；最窄 34px 的欄放得下（≤3 個字，「剋 −{n}」另算）
      ok(new Set(W).size === W.length, 'v7.ui 色背底下的九個詞不能有兩個一樣');
      ok(W.every((t, i) => i === 0 || [...t].length <= 3), 'v7.ui 色背底下的詞 ≤3 個字（最窄的欄 34px）'); }
  }
  if (ok(obj(V.relics) && obj(V.relics.fx), 'v7.relics.fx 要是物件')) for (const [id, f] of Object.entries(V.relics.fx)) {
    const w = 'v7.relics.fx.' + id;
    if (!ok(RL[id], w + '：沒有這件配件') || !ok(obj(f) && Object.keys(f).length >= 1, w + ' 要是非空物件')) continue;
    for (const [k, v] of Object.entries(f)) {
      const rg = V7_FX[k];
      if (!ok(rg, w + '：不認得的鍵 ' + k + '（白名單 ' + Object.keys(V7_FX).join(' ') + '）')) continue;
      if (typeof rg[0] === 'string') ok(rg.includes(v), w + '.' + k + ' 要是 ' + rg.join('／'));
      else ok(Number.isInteger(v) && v >= rg[0] && v <= rg[1], w + '.' + k + ' 要是 ' + rg[0] + '–' + rg[1] + ' 的整數：' + v);
    }
    ok(('cut' in f) === ('cutMode' in f), w + '：cut 與 cutMode 要一起');
    ok(!('combo3' in f) || 'combo' in f, w + '：combo3 要跟 combo 一起');
  }
  // C4 的字與開關（E2）：text＝{配件: {desc ≤16, note ≤12, note2? ≤12, notes?: {效果鍵: ≤12}}}（鍵要是有 fx 的那幾件；notes 的鍵要是那件 fx 裡的效果）、swap＝{brush, sleeve} 布林
  if (obj(V.relics)) {
    for (const k of Object.keys(V.relics)) ok(['fx', 'text', 'swap'].includes(k), 'v7.relics：不認得的鍵 ' + k + '（只准 fx text swap）');
    const FXT = obj(V.relics.fx) ? V.relics.fx : {}, n = s => [...String(s)].length;
    if (ok(obj(V.relics.text), 'v7.relics.text 要是物件')) {
      for (const id of Object.keys(FXT)) ok(obj(V.relics.text[id]), 'v7.relics.text.' + id + '：數字改了的配件都要有 v7 的字');
      for (const [id, t] of Object.entries(V.relics.text)) {
        const w = 'v7.relics.text.' + id;
        if (!ok(RL[id] && obj(FXT[id]), w + '：要是 v7.relics.fx 裡有的配件') || !ok(obj(t), w + ' 要是物件')) continue;
        for (const k of Object.keys(t)) ok(['desc', 'note', 'note2', 'notes'].includes(k), w + '：不認得的鍵 ' + k + '（只准 desc note note2 notes）');
        ok(typeof t.desc === 'string' && t.desc && n(t.desc) <= 16, w + '.desc 要是 ≤16 字的字串：' + t.desc);
        ok(typeof t.note === 'string' && t.note && n(t.note) <= 12, w + '.note 要是 ≤12 字的字串：' + t.note);
        if (t.note2 !== undefined) ok(typeof t.note2 === 'string' && t.note2 && n(t.note2) <= 12, w + '.note2 要是 ≤12 字的字串');
        if (t.notes !== undefined && ok(obj(t.notes), w + '.notes 要是物件')) for (const [k, v] of Object.entries(t.notes))
          ok(k in FXT[id] && typeof v === 'string' && v && n(v) <= 12, w + '.notes.' + k + '：鍵要是那件 fx 裡的效果、字 ≤12：' + v);
        const nums = Object.values(FXT[id]).filter(Number.isInteger);
        const zh = { 1: '一', 2: '兩', 3: '三' };
        const dg = typeof t.desc === 'string' ? (t.desc.match(/\d+/g) || []).map(Number) : [];
        for (const x of nums) ok(dg.includes(x) || (zh[x] && typeof t.desc === 'string' && t.desc.includes(zh[x] + '張')), w + '.desc：說明要寫得到 fx 的數字 ' + x + '（' + t.desc + '）');
        for (const x of dg) ok(nums.includes(x), w + '.desc：說明裡的數字 ' + x + ' 不在 fx 裡（' + t.desc + '）');
        for (const v of [t.note].concat(Object.values(obj(t.notes) ? t.notes : {}))) for (const x of (String(v).match(/\d+/g) || []).map(Number)) ok(nums.includes(x), w + '：生效句裡的數字 ' + x + ' 不在 fx 裡（' + v + '）');
      }
    }
    const SW = ['brush', 'sleeve'];
    if (ok(obj(V.relics.swap), 'v7.relics.swap 要是物件')) {
      for (const k of Object.keys(V.relics.swap)) ok(SW.includes(k) && typeof V.relics.swap[k] === 'boolean', 'v7.relics.swap：只准 ' + SW.join(' ') + '、值要是布林（' + k + '）');
      for (const k of SW) ok(typeof V.relics.swap[k] === 'boolean' && obj(FXT[k]), 'v7.relics.swap.' + k + ' 要有（布林），而且 v7.relics.fx.' + k + ' 要在');
    }
    ok(!obj(FXT.sleeve) || (FXT.sleeve.handPlus > 0 && RL.sleeve && RL.sleeve.type === 'slot'), 'v7.relics.fx.sleeve：側袋改的是 handPlus');
  }
  if (E && typeof E.v7Of === 'function') {
    const OFF = Object.assign({}, C, { v7: Object.assign({}, V, { on: false }) }), ON = Object.assign({}, C, { v7: Object.assign({}, V, { on: true }) });
    const want = RULES.filter(k => V.rules && V.rules[k] === true), got = E.v7Of(ON);
    ok(E.v7Of(OFF) === null && E.v7Of(OFF, { v7: 'all' }) === null, 'engine v7Of：總開關關掉＝null（o.v7 也開不了）');
    ok(want.length ? !!got && JSON.stringify(Object.keys(got.rules)) === JSON.stringify(want) : got === null, 'engine v7Of：沒指定＝rules 開著的那幾條（一條都沒開＝null）');
    const all = E.v7Of(ON, { v7: 'all' });
    ok(!!all && JSON.stringify(Object.keys(all.rules)) === JSON.stringify(RULES) && secs.every(k => JSON.stringify(all[k]) === JSON.stringify(V[k])), "engine v7Of：'all'＝每條都在、每一節都帶到");
    ok(E.v7Of(ON, { v7: false }) === null && E.v7Of(ON, { v7: '0' }) === null, 'engine v7Of：false／\'0\'＝null');
  } else bad.push('engine 沒有 v7Of（v7 骨架）');
  return bad;
}

// ================================================================================================
// v9 盆栽養成（C.v9.plant；匯出 plantProblems(C)；規格 dev/v9/SPEC.md §4；施工筆記 dev/v9/build/NOTES-PLANT.md）：
//   修正 7（審查：盆栽這一塊用 C.v9 = C.v9 || {} 掛上去，合併時後面要是又寫一次 C.v9 = {…}，整塊被蓋掉、盆栽安靜地關掉、不報錯）：
//   沒有這一塊＝擋（要關盆栽請寫 on:false，不要拿掉整塊）。C.v9 其他的鍵由底座那一線管；這裡只看 plant。鍵白名單、數字範圍（跟 plant-core.js cfgOf 收的一樣）、畫面字的形狀、tag。
//   字的長度與用字由 lint-copy.mjs 擋。
export function plantProblems(C) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push('v9.plant：' + msg); return !!cond; };
  const P = C.v9 && C.v9.plant;
  if (!ok(P != null, '找不到 C.v9.plant（多半是後面又寫了一次 C.v9 = {…} 把它蓋掉了：盆栽那一段要放在 C.v9 骨架之後，或併進骨架裡；要關盆栽請寫 on:false）')) return bad;
  if (!ok(P && typeof P === 'object' && !Array.isArray(P), '要是物件')) return bad;
  const KEYS = ['on', 'need', 'water', 'start', 'unlockPos', 'hintAfter', 'popMs', 'stayMs', 'popEvery', 'ui'];
  for (const k of Object.keys(P)) ok(KEYS.includes(k), '不認得的鍵 ' + k);
  ok(typeof P.on === 'boolean', 'on 要是 true／false');
  const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  if (ok(Array.isArray(P.need) && P.need.length === 5 && P.need.every(n => int(n, 1, 9)), 'need 要是 5 個 1–9 的整數（第 0–4 階各要幾格）'))
    ok(P.need[3] === 5 && P.need[4] === 5, 'need 第 3、4 階固定 5（花苞、花一位一顆共五顆；畫法只有五個位置）');
  ok(int(P.water, 1, 5), 'water 要是 1–5 的整數（一壺夠幾位）');
  ok(int(P.start, 0, 4), 'start 要是 0–4 的整數（第一盆從第幾階開始）');
  ok(int(P.unlockPos, 1, 20), 'unlockPos 要是 1–20 的整數');
  ok(int(P.hintAfter, 1, 20), 'hintAfter 要是 1–20 的整數（出水滴之後送走幾位還沒澆，老闆提醒）');
  ok(typeof P.popMs === 'number' && P.popMs >= 600 && P.popMs <= 10000, 'popMs 要在 600–10000 毫秒');
  ok(typeof P.stayMs === 'number' && P.stayMs >= 5000 && P.stayMs <= 20000, 'stayMs 要在 5000–20000 毫秒（自己點開來看的那張，要看得完）');
  ok(typeof P.popEvery === 'boolean', 'popEvery 要是 true／false');
  const U = P.ui, str = v => typeof v === 'string' && v.trim().length > 0;
  if (ok(U && typeof U === 'object' && !Array.isArray(U), 'ui 要是物件')) {
    const UK = ['name', 'stages', 'left', 'buds', 'flowers', 'water', 'dry', 'toast', 'ownerFirst', 'ownerHint', 'ownerSplit', 'got', 'split'];
    for (const k of Object.keys(U)) ok(UK.includes(k), 'ui 不認得的鍵 ' + k);
    for (const k of ['name', 'buds', 'flowers', 'water', 'dry', 'ownerFirst', 'ownerHint', 'ownerSplit', 'got']) ok(str(U[k]), 'ui.' + k + ' 要是字串');
    ok(Array.isArray(U.stages) && U.stages.length === 6 && U.stages.every(str), 'ui.stages 要是六個階段名');
    ok(Array.isArray(U.left) && U.left.length === 3 && U.left.every(v => str(v) && v.includes('{n}')), 'ui.left 要是三句、都有 {n}');
    for (const k of ['buds', 'flowers', 'water']) ok(str(U[k]) && U[k].includes('{n}'), 'ui.' + k + ' 要有 {n}');
    const T = U.toast;
    if (ok(T && typeof T === 'object' && !Array.isArray(T), 'ui.toast 要是物件')) {
      for (const k of Object.keys(T)) ok(['leaf', 'pot', 'bud', 'bloom'].includes(k), 'ui.toast 不認得的鍵 ' + k);
      for (const k of ['leaf', 'pot', 'bud', 'bloom']) ok(str(T[k]), 'ui.toast.' + k + ' 要是字串');
    }
    const SP = U.split;   // 分株的確認單：標題、兩行以內的說明、兩顆鈕
    if (ok(SP && typeof SP === 'object' && !Array.isArray(SP), 'ui.split 要是物件')) {
      for (const k of Object.keys(SP)) ok(['title', 'body', 'yes', 'no'].includes(k), 'ui.split 不認得的鍵 ' + k);
      for (const k of ['title', 'yes', 'no']) ok(str(SP[k]), 'ui.split.' + k + ' 要是字串');
      ok(Array.isArray(SP.body) && SP.body.length >= 1 && SP.body.length <= 2 && SP.body.every(str), 'ui.split.body 要是一到兩行字');
      ok(str(SP.yes) && str(SP.no) && SP.yes !== SP.no, 'ui.split 兩顆鈕的字不能一樣');
    }
  }
  ok(C.v9PlantTag === '新', 'C.v9PlantTag 要是「新」（這一塊的字都是新寫的）');
  return bad;
}
// v8「唱片行本身要好玩」（C.v8；匯出 v8Problems(C, E)；規格 dev/v8/SPEC.md §1、§2、§3、§5、§8；施工筆記 dev/v8/build/NOTES-E1.md）：
//   C.v8 拿掉＝不檢查（engine v8Of＝null＝沒有 v8）；頂層鍵＝on／rules／ui＋engine V8_SEC 的每一節（不准多、不准少：關著的規則也要有數字）；
//   on 布林；rules＝engine V8_RULES 每條一個布林（不多不少）；打開的只准是引擎已經接上的（engine V8_IMPL；ask＝第 2 棒）；
//   tag：first {hit 1–3, pen 0–3}、mint {cut 1–3, pen 0–3, min 1–2}、sign {}（沒有數字）、w {first, mint, sign} 非負整數、加起來 >0；
//   loot {p 0–1, first 布林}、chest {p 0–1}；blind {from ≥1 整數, price 100 的倍數, p 0–1}；
//   ask {from ≥1, perRound 1（一輪一件）, by {熟客 id: 籤}, like?（布林；v8.3 T6：委託那一箱放兩張像的）}（by 的鍵要是 C.regulars 的熟客、值是三種籤之一；ask 打開時每位熟客都要有）；
//   doc {mint 布林, max 1–3, price＝C.waveC.stall.fair.doctor.press（沿用重壓的價、不新增價格）}；
//   ui：tag 三種籤名 2–3 字、fx 三句效果（代入數字後 ≤14 字、數字要跟 tag 對得上）、提示句 ≤20 字、其他字 ≤30 字；
//     v8.1（NOTES-E3）：signNone／signDone（簽名那一行的另外兩種，engine v8TagInfo）≤14 字、不准寫數字；fx.sign 不准再寫「算看穿」（R5：四種翻面條件都吃）；
//     委託（ask 打開時一定要有）：共用字 askMore／askBar（{dec}{bin}）／askBar0（{dec}；v8.2 S1）／askGive／askKeep／askPick（{tag}）／askSwap（{from}{tag}）／askDone（{album}{tag}{fx}；v8.2 S4）／ownerAsk 的空格對得上；
//     askBy 每位熟客八句 open（{dec}）／openMute（{dec}，不准有「聽」）／hint（{bin}）／ini（{ini}）／got（可 {name}）／thanks（{tag}）／kept／lapse，字數不算 {x}（v8.2 S1：線索由寬到窄）；
//   engine：v8Of 照 on／rules（總開關關掉的拷貝＝null；沒指定＝rules 開著的那幾條；'all'＝每條都在、每一節都帶到；false＝null）
// ================================================================================================
const V8_UI = { chip: 30, signLine: 14, signNone: 14, signDone: 14, tipTag: 20, infoLine: 30, blind: 6, blindBuy: 8, blindDec: 10, blindPop: 6, blindNext: 8, blindOr: 6, blindBack: 20, tagGot: 30, ownerBlind: 30, docMint: 6, docLine: 14, docMintSub: 14,
  askMore: 8, askBar: 20, askBar0: 20, askGive: 8, askKeep: 8, askPick: 14, askSwap: 24, askSwapGo: 8, askDone: 24, ownerAsk: 20,
  docMintBtn: 10, docMintHas: 14, docMintAce: 14, docMintMax: 14, docMinted: 14, docMintDone: 30 };   // v8.1 R1 唱片醫生整新（NOTES-U4）：鈕、灰的原因三種、面板那行、吐司
// v8.1 R1（NOTES-U4）：整新那幾句一定要帶的空格／准用的空格（stalls.js doctorBody／mkEffects 代入）
const V8_DOC_HOLES = { docMintBtn: { need: ['n'], may: [] }, docMintSub: { need: [], may: ['tag'] }, docMintHas: { need: [], may: ['tag'] }, docMintAce: { need: [], may: [] },
  docMintMax: { need: ['n'], may: [] }, docMinted: { need: [], may: ['tag'] }, docMintDone: { need: ['album', 'fx'], may: ['tag'] } };
// 委託（第 2 棒；NOTES-E2）：共用字一定要帶的空格、准用的空格；每位熟客自己的講法 askBy[熟客 id] 七句（字數不算 {x}；每句准用的空格、一定要帶的空格）
const V8_UI_HOLES = { askBar: { need: ['dec', 'bin'] }, askBar0: { need: ['dec'] }, askPick: { need: ['tag'] }, askSwap: { need: ['from', 'tag'] }, askSwapGo: { need: ['tag'] }, askDone: { need: ['album', 'tag', 'fx'] },
  askMore: { need: [] }, askGive: { need: [] }, askKeep: { need: [] }, ownerAsk: { need: [] } };
// v8.2 S1（NOTES-E4）：三段由寬到窄＝open 試聽＋年代（{dec}）、openMute 靜音時只有年代（{dec}；不准提「聽」）、hint 哪一箱（{bin}；不再帶年代）、ini 名字開頭
const V8_ASKBY = { open: { max: 24, need: ['dec'], may: [] }, openMute: { max: 24, need: ['dec'], may: [] }, hint: { max: 24, need: ['bin'], may: [] }, ini: { max: 24, need: ['ini'], may: [] },
  got: { max: 24, need: [], may: ['name'] }, thanks: { max: 24, need: ['tag'], may: [] }, kept: { max: 20, need: [], may: [] }, lapse: { max: 24, need: [], may: [] } };
export function v8Problems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const V = C.v8;
  if (V == null) return bad;
  if (!ok(V && typeof V === 'object' && !Array.isArray(V), 'v8 要是物件')) return bad;
  const RULES = (E && E.V8_RULES) || [], SEC = (E && E.V8_SEC) || {}, KINDS = ['first', 'mint', 'sign'], NEW18 = ((E && E.TAG_KINDS) || []).filter(k => !['first', 'mint', 'sign'].includes(k)), FULL = (E && E.TAG_FULL) || 'full';
  if (!ok(RULES.length && Object.keys(SEC).length, 'engine 沒有 V8_RULES／V8_SEC（v8 骨架）')) return bad;
  const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  const num = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const keys = (x, allow, where) => { if (obj(x)) for (const k of Object.keys(x)) ok(allow.includes(k), where + '：不認得的鍵 ' + k + '（只准 ' + (allow.join(' ') || '空') + '）'); };
  const secs = [...new Set(RULES.flatMap(k => SEC[k] || []))], top = ['on', 'rules', 'ui'].concat(secs);
  keys(V, top, 'v8');
  for (const k of secs) ok(V[k] !== undefined, 'v8.' + k + '：沒有這一節（關著的規則也要有數字）');
  ok(typeof V.on === 'boolean', 'v8.on 要是布林');
  const R = obj(V.rules) ? V.rules : {};
  if (ok(obj(V.rules), 'v8.rules 要是物件')) {
    for (const k of RULES) ok(typeof V.rules[k] === 'boolean', 'v8.rules.' + k + ' 要是布林');
    for (const k of Object.keys(V.rules)) ok(RULES.includes(k), 'v8.rules：不認得的規則 ' + k + '（engine V8_RULES：' + RULES.join(' ') + '）');
    const IMPL = (E && E.V8_IMPL) || [];
    for (const k of RULES) if (V.rules[k] === true) ok(IMPL.includes(k), 'v8.rules.' + k + '：引擎還沒接上這條（engine V8_IMPL：' + (IMPL.join(' ') || '空') + '），先關著');
  }
  const T = V.tag;
  if (ok(obj(T), 'v8.tag 要是物件')) {
    keys(T, KINDS.concat(['w']), 'v8.tag');
    if (ok(obj(T.first), 'v8.tag.first 要是物件')) { keys(T.first, ['hit', 'pen'], 'v8.tag.first'); ok(int(T.first.hit, 1, 3) && int(T.first.pen, 0, 3), 'v8.tag.first 要是 {hit 1–3, pen 0–3}'); }
    if (ok(obj(T.mint), 'v8.tag.mint 要是物件')) { keys(T.mint, ['cut', 'pen', 'min'], 'v8.tag.mint'); ok(int(T.mint.cut, 1, 3) && int(T.mint.pen, 0, 3) && int(T.mint.min, 1, 2), 'v8.tag.mint 要是 {cut 1–3, pen 0–3, min 1–2}'); }
    if (ok(obj(T.sign), 'v8.tag.sign 要是物件')) keys(T.sign, [], 'v8.tag.sign');
    if (ok(obj(T.w), 'v8.tag.w 要是物件')) {
      keys(T.w, KINDS, 'v8.tag.w');
      ok(KINDS.every(k => int(T.w[k], 0, 99)) && KINDS.reduce((a, k) => a + (T.w[k] | 0), 0) > 0, 'v8.tag.w 要是三種籤的非負整數權重、加起來 >0');
    }
  }
  if (ok(obj(V.loot), 'v8.loot 要是物件')) { keys(V.loot, ['p', 'first', 'from', 'firstK'], 'v8.loot'); ok(num(V.loot.p, 0, 1) && typeof V.loot.first === 'boolean' && (V.loot.from === undefined || int(V.loot.from, 1, 999)) && (V.loot.firstK === undefined || ['first', 'mint', 'sign'].includes(V.loot.firstK)), 'v8.loot 要是 {p 0–1, first 布林, from（可省；保底以外第幾位起才擲）≥1 的整數, firstK（可省；保底那張固定哪一種）first｜mint｜sign}'); }
  if (ok(obj(V.chest), 'v8.chest 要是物件')) { keys(V.chest, ['p'], 'v8.chest'); ok(num(V.chest.p, 0, 1), 'v8.chest.p 要是 0–1'); }
  if (ok(obj(V.blind), 'v8.blind 要是物件')) {
    keys(V.blind, ['from', 'price', 'p'], 'v8.blind');
    ok(int(V.blind.from, 1, 999), 'v8.blind.from 要是 ≥1 的整數（第幾位之前的空檔起）');
    ok(int(V.blind.price, 100, 99900) && V.blind.price % 100 === 0, 'v8.blind.price 要是 100 的倍數（$100–$99,900）');
    ok(num(V.blind.p, 0, 1), 'v8.blind.p 要是 0–1');
  }
  const REG = obj(C.regulars) ? Object.keys(C.regulars) : [];
  if (ok(obj(V.ask), 'v8.ask 要是物件')) {
    keys(V.ask, ['from', 'perRound', 'by', 'like', 'trivia'], 'v8.ask');
    // v8.6 Y4／Y8（dev/v8/build/MAIN.md 第七輪；NOTES-U11b）：ask.trivia＝委託開著的一趟（快照帶著）熟客冷知識改用的數字（ui.js TVV），範圍同 C.trivia；拿掉＝照 C.trivia
    if (V.ask.trivia !== undefined && ok(obj(V.ask.trivia), 'v8.ask.trivia 要是物件')) {
      const TR = { w: [0, 100], wz: [0, 100], againP: [0, 1], gap: [0, 20, 1], maxTrip: [1, 10, 1] };
      keys(V.ask.trivia, Object.keys(TR), 'v8.ask.trivia');
      for (const [k, [a, b, isInt]] of Object.entries(TR)) if (V.ask.trivia[k] !== undefined) ok(isInt ? int(V.ask.trivia[k], a, b) : num(V.ask.trivia[k], a, b), 'v8.ask.trivia.' + k + ' 要是 ' + a + '–' + b + (isInt ? ' 的整數' : ''));
    }
    ok(int(V.ask.from, 1, 999), 'v8.ask.from 要是 ≥1 的整數');
    ok(V.ask.like === undefined || typeof V.ask.like === 'boolean', 'v8.ask.like 要是布林（v8.3 T6：委託那一箱放兩張像的；拿掉＝不放）');
    ok(V.ask.perRound === 1, 'v8.ask.perRound 要是 1（一輪一件；engine 一輪只出一件）');
    if (ok(obj(V.ask.by), 'v8.ask.by 要是物件（熟客 id → 籤）')) {
      for (const [id, k] of Object.entries(V.ask.by)) ok(REG.includes(id) && KINDS.includes(k), 'v8.ask.by.' + id + '：鍵要是 C.regulars 的熟客（' + REG.join(' ') + '）、值要是 ' + KINDS.join('｜'));
      if (R.ask === true) for (const id of REG) ok(KINDS.includes(V.ask.by[id]), 'v8.ask.by：委託開著，每位熟客都要有常帶的籤（缺 ' + id + '）');
    }
  }
  if (ok(obj(V.doc), 'v8.doc 要是物件')) {
    keys(V.doc, ['mint', 'max', 'price', 'first'], 'v8.doc');
    ok(typeof V.doc.mint === 'boolean' && int(V.doc.max, 1, 3), 'v8.doc 要是 {mint 布林, max 1–3, price}');
    // v8.2 S5（NOTES-E4）：first（可省）＝第一個市集固定組裡換成唱片醫生的那一格：要在 C.waveC.stall.fair.first 裡、不能是飲料攤（聲望回復）、固定組不能本來就有醫生
    const FF = (((C.waveC || {}).stall || {}).fair || {}).first;
    if (V.doc.first !== undefined) ok(typeof V.doc.first === 'string' && Array.isArray(FF) && FF.includes(V.doc.first) && V.doc.first !== 'snack' && !FF.includes('doctor'), 'v8.doc.first 要是第一個市集固定組（' + (FF || []).join(' ') + '）裡的一格、不能是 snack：' + V.doc.first);
    const press = ((((C.waveC || {}).stall || {}).fair || {}).doctor || {}).press;
    ok(Number.isInteger(V.doc.price) && (press == null || V.doc.price === press), 'v8.doc.price 要沿用唱片醫生重壓的價（C.waveC.stall.fair.doctor.press＝' + press + '）：' + V.doc.price);
  }
  const U = V.ui;
  if (ok(obj(U), 'v8.ui 要是物件')) {
    keys(U, ['tag', 'fx', 'fxGood', 'askBy', 'fullNo', 'fullLine'].concat(Object.keys(V8_UI)), 'v8.ui');   // fullNo、fullLine＝v16 牆上的頂點名盤（三張籤一次貼滿）：查在 v16Problems
    if (ok(obj(U.tag), 'v8.ui.tag 要是物件（三種籤名）')) {
      keys(U.tag, KINDS.concat(NEW18, [FULL]), 'v8.ui.tag');   // NEW18＝v18 的十一種：查在 v18Problems
      for (const k of KINDS) ok(typeof U.tag[k] === 'string' && len(U.tag[k]) >= 2 && len(U.tag[k]) <= 3, 'v8.ui.tag.' + k + ' 要是 2–3 字：' + U.tag[k]);
      ok(new Set(KINDS.map(k => U.tag[k])).size === KINDS.length, 'v8.ui.tag：三種籤名不能重複');
    }
    if (ok(obj(U.fx), 'v8.ui.fx 要是物件（三句效果）')) {
      keys(U.fx, KINDS.concat(NEW18, [FULL]), 'v8.ui.fx');
      const nums = { first: obj(T) && obj(T.first) ? { hit: T.first.hit, pen: T.first.pen } : {}, mint: obj(T) && obj(T.mint) ? { cut: T.mint.cut, pen: T.mint.pen } : {}, sign: {} };
      for (const k of KINDS) {
        const s = U.fx[k];
        if (!ok(typeof s === 'string' && s, 'v8.ui.fx.' + k + ' 要是字串')) continue;
        const ph = (s.match(/\{(\w+)\}/g) || []).map(x => x.slice(1, -1));
        for (const p of ph) ok(Number.isInteger(nums[k][p]), 'v8.ui.fx.' + k + '：{' + p + '} 不是這種籤的數字（' + Object.keys(nums[k]).join(' ') + '）');
        const filled = s.replace(/\{(\w+)\}/g, (m, p) => String(nums[k][p]));
        ok(len(filled) <= 14, 'v8.ui.fx.' + k + '：代入數字後要 ≤14 字：' + filled);
        for (const x of (s.match(/\d+/g) || [])) ok(false, 'v8.ui.fx.' + k + '：數字要用 {樣板}（不要寫死 ' + x + '）');
      }
    }
    for (const k of Object.keys(V8_UI)) if (U[k] !== undefined) ok(typeof U[k] === 'string' && U[k] && len(U[k]) <= V8_UI[k], 'v8.ui.' + k + ' 要是 ≤' + V8_UI[k] + ' 字的字串：' + U[k]);
    for (const k of ['signNone', 'signDone']) if (typeof U[k] === 'string') ok(!/\d|\{/.test(U[k]), 'v8.ui.' + k + '：不准有數字或 {樣板}（engine v8TagInfo 不代入）：' + U[k]);
    if (obj(U.fx) && typeof U.fx.sign === 'string') ok(!/看穿/.test(U.fx.sign), 'v8.ui.fx.sign：v8.1 R5 簽名剋中＝四種翻面條件都直接成立，不准再寫「看穿」：' + U.fx.sign);
    for (const k of ['chip', 'signLine', 'infoLine', 'blind', 'blindBuy', 'blindDec', 'docMint', 'docMintSub', 'tipTag', 'ownerBlind']) ok(typeof U[k] === 'string' && U[k], 'v8.ui.' + k + '：第 1 棒的畫面字要有');
    if (typeof U.blindDec === 'string') ok(U.blindDec.includes('{n}'), 'v8.ui.blindDec 要有 {n}（年代的數字）');
    // v8.2 S2／S4（NOTES-U5）：盲選兩包中間那個字、收回那句吐司不准空格；戰利品收下帶籤那張的吐司要有 {album}{line}（line＝engine v8TagInfo 的唱片資訊那一行）
    for (const k of ['blindOr', 'blindBack']) if (typeof U[k] === 'string') ok(!/\{/.test(U[k]), 'v8.ui.' + k + '：不准有 {樣板}：' + U[k]);
    if (typeof U.tagGot === 'string') ok(U.tagGot.includes('{album}') && U.tagGot.includes('{line}') && !/\{(?!album\}|line\})/.test(U.tagGot), 'v8.ui.tagGot 要有 {album}{line}、不准別的空格：' + U.tagGot);
    if (typeof U.blindNext === 'string') ok(U.blindNext.includes('{attr}') && !/\{(?!attr\})/.test(U.blindNext), 'v8.ui.blindNext 要有 {attr}（第二高那一色的全名；v8.2 S2）、不准別的空格：' + U.blindNext);
    // v8.1 R1 整新（NOTES-U4）：doc 打開時那幾句都要有、空格對得上
    for (const [k, H] of Object.entries(V8_DOC_HOLES)) {
      if (U[k] === undefined && !(R.doc === true && obj(V.doc) && V.doc.mint === true)) continue;
      if (!ok(typeof U[k] === 'string' && U[k], 'v8.ui.' + k + '：唱片醫生整新開著時一定要有')) continue;
      const hs = (U[k].match(/\{(\w+)\}/g) || []).map(y => y.slice(1, -1));
      for (const h of H.need) ok(hs.includes(h), 'v8.ui.' + k + ' 要有 {' + h + '}：' + U[k]);
      for (const h of hs) ok(H.need.includes(h) || H.may.includes(h), 'v8.ui.' + k + '：不認得的空格 {' + h + '}（准 ' + (H.need.concat(H.may).join(' ') || '沒有') + '）');
    }
    if (typeof U.chip === 'string') ok(U.chip.includes('{name}') && U.chip.includes('{d}'), 'v8.ui.chip 要有 {name}（籤名）與 {d}（+2／−2）');
    if (typeof U.infoLine === 'string') ok(U.infoLine.includes('{name}') && U.infoLine.includes('{fx}'), 'v8.ui.infoLine 要有 {name}、{fx}');
    // 委託句樣板（第 2 棒）：共用字有給就要帶對的空格（ask 打開時一定要有）；每位熟客 askBy 七句（ask 打開時每位都要有；hint 要有 {dec}{bin}、ini 要有 {ini}、thanks 要有 {tag}）
    const holes = x => (String(x).match(/\{(\w+)\}/g) || []).map(y => y.slice(1, -1)), bare = x => String(x).replace(/\{\w+\}/g, '');
    for (const [k, H] of Object.entries(V8_UI_HOLES)) {
      if (U[k] === undefined && R.ask !== true) continue;
      if (!ok(typeof U[k] === 'string' && U[k], 'v8.ui.' + k + '：委託開著時一定要有')) continue;
      const hs = holes(U[k]);
      for (const h of H.need) ok(hs.includes(h), 'v8.ui.' + k + ' 要有 {' + h + '}：' + U[k]);
      for (const h of hs) ok(H.need.includes(h), 'v8.ui.' + k + '：不認得的空格 {' + h + '}（只准 ' + (H.need.join(' ') || '沒有') + '）');
    }
    if (U.askBy !== undefined || R.ask === true) {
      if (ok(obj(U.askBy), 'v8.ui.askBy 要是物件（熟客 id → 七句）')) {
        for (const w of Object.keys(U.askBy)) ok(REG.includes(w), 'v8.ui.askBy：' + w + ' 不是 C.regulars 的熟客');
        for (const w of REG) {
          const L = U.askBy[w];
          if (!ok(obj(L), 'v8.ui.askBy.' + w + '：委託開著，每位熟客都要有自己的講法')) continue;
          keys(L, Object.keys(V8_ASKBY), 'v8.ui.askBy.' + w);
          for (const [k, X] of Object.entries(V8_ASKBY)) {
            const v = L[k], where = 'v8.ui.askBy.' + w + '.' + k;
            if (!ok(typeof v === 'string' && v, where + ' 要是字串')) continue;
            ok(len(bare(v)) <= X.max, where + '：不算 {x} 要 ≤' + X.max + ' 字：' + v);
            const hs = holes(v);
            for (const h of X.need) ok(hs.includes(h), where + ' 要有 {' + h + '}：' + v);
            for (const h of hs) ok(X.need.includes(h) || X.may.includes(h), where + '：不認得的空格 {' + h + '}（准 ' + X.need.concat(X.may).join(' ') + '）');
          }
          if (typeof L.openMute === 'string') ok(!/聽/.test(L.openMute), 'v8.ui.askBy.' + w + '.openMute：靜音時的第一段不准提「聽」（只講年代；v8.2 S1）：' + L.openMute);
        }
      }
    }
  }
  if (E && typeof E.v8Of === 'function') {
    const OFF = Object.assign({}, C, { v8: Object.assign({}, V, { on: false }) }), ON = Object.assign({}, C, { v8: Object.assign({}, V, { on: true }) });
    const want = RULES.filter(k => V.rules && V.rules[k] === true), got = E.v8Of(ON);
    ok(E.v8Of(OFF) === null && E.v8Of(OFF, { v8: 'all' }) === null, 'engine v8Of：總開關關掉＝null（o.v8 也開不了）');
    ok(want.length ? !!got && JSON.stringify(Object.keys(got.rules)) === JSON.stringify(want) : got === null, 'engine v8Of：沒指定＝rules 開著的那幾條（一條都沒開＝null）');
    const all = E.v8Of(ON, { v8: 'all' });
    ok(!!all && JSON.stringify(Object.keys(all.rules)) === JSON.stringify(RULES) && secs.every(k => JSON.stringify(all[k]) === JSON.stringify(V[k])), "engine v8Of：'all'＝每條都在、每一節都帶到");
    ok(E.v8Of(ON, { v8: false }) === null && E.v8Of(ON, { v8: '0' }) === null, "engine v8Of：false／'0'＝null");
  } else bad.push('engine 沒有 v8Of（v8 骨架）');
  return bad;
}

// ================================================================================================
// v9（C.v9；匯出 v9Problems(C, E)；規格 dev/v9/SPEC.md 總則 4、1-3；底座筆記 dev/v9/build/NOTES-BASE.md）：
//   C.v9 拿掉＝不檢查（engine v9Of＝null＝沒有 v9）；頂層鍵＝on／duel／tal／plant（不准多、不准少）；on 布林；
//   duel、tal（規則類＝engine V9_NS）：物件、要有 rules；rules＝{規則名: 布林}（可以是空的）。規則名只准英數字、字母開頭（清單裡寫成「塊.規則」，所以不能有「.」）；
//     同一塊裡不分大小寫不能重複（網址 ?v9= 與 sim --v9 不分大小寫）。那一塊其他的鍵＝它的數字（各線自己加檢查；底座不管形狀，只要求不是 undefined／函式）；
//     ui（可省）＝那一塊的畫面字：要是物件；engine v9Of 不帶進快照（字數、禁用字各線自己加檢查）。
//   plant（畫面類，不進快照）：物件、on 布林；其他鍵盆栽線自己加檢查。
//   engine：v9Of 照 on／rules（總開關關掉的拷貝＝null；沒指定＝各塊 rules 是 true 的那幾條、一條都沒開＝null；'all'＝每一塊每一條、數字整塊帶到；false＝null；plant 與各塊的 ui 不進快照）。
//   各線加規則時：在這個函式裡自己那一塊加檢查（規則名的白名單、數字的形狀與範圍、畫面字長），不要另外開一個頂層鍵。
//   天賦線（C.v9.tal；dev/v9/SPEC.md 第 3 節；施工筆記 dev/v9/build/NOTES-TAL.md）＝talProblems：tal 那一塊有 rows／nodes／bins 任何一個＝板子的設定，照下面檢查
//     （只有 rules 的骨架、engine.test #66 的假規則不檢查；opt.ship＝出貨的 content：有規則就一定要有板子）。
//     鍵只准 rules／bins／rows／nodes／ui（board 留給引擎開局寫這一趟的板子）；規則名白名單＝fav＋nodes 的每一格（一格一條、不准多不准少）；
//     天賦樹（tal.fac；店主 2026-12-30）開著＝共用這一頁不用點數，nodes 不寫 cost；fac 自己的檢查在 facTreeProblems；
//     nodes 的格要是 engine TAL_NODES 裡有掛法的；cost 0–20 的整數；n 的範圍每一格各自定（keep 1–5 而且 add 0–12、peek 1–3 而且 pool 只准 engine TAL_PEEK_POOL 裡的、cash 100–10,000 的整百、swap 1–3、blind 不准有 n）；
//     rows：id 不重複、open 2–30；fav 那一排要排第一、不准有 nodes；其他排 nodes 不空、每一格只在一排、要本命的排（fav:true）前面要有 fav 那一排；
//       每一排開的那一級至少買得起最便宜的一格（open−1 ≥ 最小的 cost）；
//     bins：不空、不重複、要是 engine V8_ASK_BINS 裡的而且 C.bins 有中文名字、那一箱至少一張唱片（engine favIndex）；
//     ui：每一排的小標、每一格的名字／短效果／整句／摘要句都要有；樣板只准 {n}{bin}{row}{line}；swap 的 n 不是 1 時整句要有 {n}（字數與禁用字在 lint-copy）；
//     engine：talCfg 照開關（總開關關掉＝null；有任何一條規則開著＝畫得出至少一排）；板子開著還照舊的舊天賦（TAL_KEEP＝備用說情）在 C.career.talents 裡還在。
// ================================================================================================
const V9_TOP = ['on', 'duel', 'tal', 'plant', 'ace'];
// 天賦線的板子（見上面檔頭「天賦線」）：回問題清單。T＝C.v9.tal
const TAL_KEYS = ['rules', 'bins', 'rows', 'nodes', 'fac', 'ui'];
const TAL_N = { keep: [1, 5], peek: [1, 3], cash: [100, 10000], swap: [1, 3] };   // 每一格 n 的範圍（沒列的格不准有 n）
// 天賦樹（C.v9.tal.fac；店主 2026-12-30；規格 dev/v10/TREE.md）：三派各五層、每層兩格；第三、五層二選一；一棵 16 點。數字在 fac.nodes、字在 ui.fac（數字一律用 {x} 代，不准寫死）
const FAC_TAGS = { n: 'n', top: 'top', mul: 'mul', cut: 'cut', weak: 'weak', less: 'less', pay: 'pay' };
function facTreeProblems(C, E, T, ok) {
  const F = T.fac, U = (T.ui || {}).fac, obj = x => !!x && typeof x === 'object' && !Array.isArray(x), int = x => Number.isInteger(x), W = 'v9.tal.fac';
  if (F === undefined) { ok((T.rules || {}).fac === undefined, W + '：rules 有 fac 就要有數字（fac）'); return; }
  if (!ok(obj(F), W + ' 要是物件')) return;
  ok(typeof (T.rules || {}).fac === 'boolean', 'v9.tal.rules：有 fac 的數字就要有 fac 這一條');
  for (const k of Object.keys(F)) ok(['open', 'sub', 'pts', 'foe', 'base', 'rows', 'nodes'].includes(k), W + '：不認得的鍵 ' + k);
  const TI = (E && E.TIERS) || [], IDS = (E && E.TR9_IDS) || {}, up = a => Array.isArray(a) && a.every(int) && a.every((x, i) => i === 0 || x > a[i - 1]);
  ok(TI.length === 3 && TI.every(t => Array.isArray(IDS[t])), 'engine 沒有 TIERS／TR9_IDS（天賦樹每一格的掛法清單）');
  ok(up(F.open) && F.open.length === 5 && F.open[0] >= 2, W + '.open 要是五個越來越大的整數（樂歷幾級開哪一層）');
  ok(obj(F.sub) && int(F.sub.base) && up(F.sub.open) && F.sub.open.length === 3 && F.sub.open[0] > F.sub.base && F.sub.base > (F.open || [])[4], W + '.sub 要有 base（副修那一級，要在第五層之後）與 open（三級，越來越大）');
  const P = F.pts || {}; ok(int(P.base) && P.base > 0 && int(P.hit) && P.hit > 0 && int(P.own) && P.own >= P.hit && typeof P.old === 'number' && P.old > 0, W + '.pts 要有 base、hit、own（≥hit）、old');
  ok(Array.isArray(F.foe) && F.foe.length > 0 && F.foe.every((x, i) => Array.isArray(x) && int(x[0]) && int(x[1]) && x[1] >= 0 && (i === 0 ? x[0] === 1 : x[0] > F.foe[i - 1][0])), W + '.foe 要是 [[第幾位起, 聲望多幾點], …]，第一筆從第 1 位起');
  // 樂歷階梯：每一層、共用兩排、副修的等級跟這裡一樣
  const lad = k => ((C.career || {}).ladder || []).find(x => x && x.key === k), lv = (k, n) => ok(lad(k) && lad(k).lv === n, 'career.ladder 的 ' + k + ' 要是 Lv ' + n + '（跟天賦樹同一級）'), rowOpen = id => ((T.rows || []).find(r => r && r.id === id) || {}).open;
  ['talents', 'tree2', 'tree3', 'tree4', 'tree5'].forEach((k, i) => lv(k, (F.open || [])[i])); lv('pick3', rowOpen('fav')); lv('kit4', rowOpen('kit')); ok(rowOpen('find') === rowOpen('fav'), 'v9.tal.rows：本命跟怎麼找要同一級開'); lv('sub', (F.sub || {}).base); [1, 2, 3].forEach(i => lv('sub' + i, ((F.sub || {}).open || [])[i - 1]));
  const strs = [];
  for (const t of TI) {
    const N = (F.nodes || {})[t] || {}, R = (F.rows || {})[t] || [], ids = R.flatMap(r => (r && r.nodes) || []);
    ok(obj((F.base || {})[t]) && Object.values(F.base[t]).every(int), W + '.base.' + t + ' 要有數字');
    ok(R.length === 5 && R.every((r, i) => Array.isArray(r.nodes) && r.nodes.length === 2 && (r.one === true) === (i === 2 || i === 4)), W + '.rows.' + t + '：要五層、每層兩格、第三層和第五層二選一');
    ok(new Set(ids).size === ids.length && ids.length === Object.keys(N).length && ids.every(id => obj(N[id])) && IDS[t] && ids.every(id => IDS[t].includes(id)) && IDS[t].every(id => ids.includes(id)), W + '：' + t + ' 的格子要跟 engine TR9_IDS 一格不多一格不少');
    let pts = 0; R.forEach(r => { const mx = ((r && r.nodes) || []).map(id => (N[id] || {}).max || 1); mx.forEach(m => ok(m === 1 || m === 3, W + '：' + t + ' 一格只有點一次或點三次')); if (r && r.one) ok(mx.every(m => m === 1), W + '：' + t + ' 二選一的那一層每格點一次'); pts += mx.reduce((a, b) => a + b, 0); });
    ok(pts === 16, W + '：' + t + ' 一棵要 16 點（現在 ' + pts + '）');
    if (!obj(U)) continue;
    for (const g of ['name', 'axis']) ok(typeof (U[g] || {})[t] === 'string' && !!U[g][t], 'v9.tal.ui.fac.' + g + '.' + t + '：沒有這一句');
    ok(Array.isArray((U.root || {})[t]) && U.root[t].length === 2, 'v9.tal.ui.fac.root.' + t + ' 要兩行'); ((U.root || {})[t] || []).forEach((x, i) => strs.push([x, F.base[t] || {}, 'root.' + t + '[' + i + ']']));
    for (const r of R) for (const id of (r && r.nodes) || []) {
      const D = Object.assign({}, N[id]); if (D.max === undefined) delete D.max;
      ok(typeof (U.node || {})[id] === 'string' && typeof (U.fx || {})[id] === 'string', 'v9.tal.ui.fac：' + id + ' 要有名字（node）和一句話（fx）');
      const hasPay = typeof (U.pay || {})[id] === 'string'; ok(hasPay === (r.one === true), 'v9.tal.ui.fac.pay：二選一的格子才寫代價、每一格都要寫（' + id + '）');
      const all = String((U.fx || {})[id] || '') + String((U.pay || {})[id] || '');
      for (const k of Object.keys(D)) if (k !== 'max' && FAC_TAGS[k]) ok(all.includes('{' + k + '}') || (id === 'two' && (k === 'gain' || k === 'top')), 'v9.tal.ui.fac：' + id + ' 的 ' + k + '（' + D[k] + '）沒寫在字裡（用 {' + k + '}）');
      if (D.max === 3) ok(String((U.fx || {})[id] || '').includes('{n}'), 'v9.tal.ui.fac.fx.' + id + '：點三次的要用 {n}');
      strs.push([(U.fx || {})[id], D, 'fx.' + id]); if (hasPay) strs.push([U.pay[id], D, 'pay.' + id]);
    }
  }
  if (!ok(obj(U), 'v9.tal.ui.fac 要是物件（天賦樹的字）')) return;
  for (const [x, D, w] of strs) {
    if (typeof x !== 'string') continue;
    for (const m of x.match(/\{(\w+)\}/g) || []) ok(FAC_TAGS[m.slice(1, -1)] && int(D[m.slice(1, -1)]), 'v9.tal.ui.fac.' + w + '：' + m + ' 沒有數字可以代：' + x);
    ok(!/[0-9０-９]/.test(x), 'v9.tal.ui.fac.' + w + '：數字不要寫死，用 {x} 代：' + x);
  }
  const known = new Set(TI.flatMap(t => IDS[t] || [])); for (const g of ['node', 'fx', 'pay']) for (const k of Object.keys(U[g] || {})) ok(known.has(k), 'v9.tal.ui.fac.' + g + '：沒有 ' + k + ' 這一格');
  ok(Array.isArray(U.kth) && U.kth.length === 5, 'v9.tal.ui.fac.kth 要五個（一二三四五）');
  for (const [k, v] of [['shop'], ['tier', ['{k}', '{n}']], ['one'], ['left', ['{n}']], ['full'], ['how', ['{t}']], ['reset'], ['resetAsk', ['{t}']], ['resetDone'], ['nextRun']]) { ok(typeof U[k] === 'string' && !!U[k], 'v9.tal.ui.fac.' + k + '：沒有這一句'); for (const m of v || []) ok(String(U[k] || '').includes(m), 'v9.tal.ui.fac.' + k + '：要有 ' + m); }
  for (const [k, v] of [['title'], ['what'], ['none'], ['lock', ['{n}']], ['rows', ['{k}']], ['next', ['{n}']]]) { ok(typeof (U.sub || {})[k] === 'string', 'v9.tal.ui.fac.sub.' + k + '：沒有這一句'); for (const m of v || []) ok(String((U.sub || {})[k] || '').includes(m), 'v9.tal.ui.fac.sub.' + k + '：要有 ' + m); }
  if (E && typeof E.tr9Cfg === 'function') {
    const off = Object.assign({}, C, { v9: Object.assign({}, C.v9, { tal: Object.assign({}, T, { rules: Object.assign({}, T.rules, { fac: false }) }) }) });
    ok(E.tr9Cfg(off) === null, 'engine tr9Cfg：fac 關掉＝null（沒有樹）'); if ((T.rules || {}).fac === true && C.v9.on) { const G = E.tr9Cfg(C); ok(!!G && TI.every(t => E.tr9Size(G, t) === 16), 'engine tr9Cfg：開著＝三棵都是 16 點'); }
  } else ok(false, 'engine 沒有 tr9Cfg（天賦樹）');
}
function talProblems(C, E, T, opt) {
  const bad = [], ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x), int = x => Number.isInteger(x);
  const rules = obj(T.rules) ? T.rules : {}, hasBoard = ['rows', 'nodes', 'bins'].some(k => T[k] !== undefined);
  if (!hasBoard) { if (opt && opt.ship) ok(Object.keys(rules).length === 0, 'v9.tal：有規則（' + Object.keys(rules).join(' ') + '）卻沒有板子的設定（rows／nodes／bins）'); return bad; }
  for (const k of Object.keys(T)) ok(TAL_KEYS.includes(k), 'v9.tal：不認得的鍵 ' + k + '（只准 ' + TAL_KEYS.join(' ') + '；board 是引擎開局寫這一趟的板子用的）');
  const IMPL = E && Array.isArray(E.TAL_NODES) ? E.TAL_NODES : null;
  ok(!!IMPL, 'engine 沒有 TAL_NODES（天賦每一格的掛法清單）');
  const N = obj(T.nodes) ? T.nodes : {};
  ok(obj(T.nodes) && Object.keys(N).length > 0, 'v9.tal.nodes 要是物件而且至少一格');
  for (const [id, X] of Object.entries(N)) {
    const w = 'v9.tal.nodes.' + id;
    ok(/^[a-z][a-z0-9]*$/.test(id) && id !== 'fav', w + '：格的名字只准小寫英數字、字母開頭，而且不能叫 fav');
    if (IMPL) ok(IMPL.includes(id), w + '：engine 沒有這一格的掛法（TAL_NODES：' + IMPL.join(' ') + '）');
    if (!ok(obj(X), w + ' 要是物件')) continue;
    if (T.fac !== undefined) ok(X.cost === undefined, w + '：天賦樹開著，共用這一頁不用點數（不寫 cost）'); else ok(int(X.cost) && X.cost >= 0 && X.cost <= 20, w + '.cost 要是 0–20 的整數');
    const R = TAL_N[id];
    if (R) ok(int(X.n) && X.n >= R[0] && X.n <= R[1], w + '.n 要是 ' + R[0] + '–' + R[1] + ' 的整數'); else ok(X.n === undefined, w + '：這一格沒有 n（玩家看得到的數字）');
    if (id === 'keep') ok(int(X.add) && X.add >= 0 && X.add <= 12, w + '.add（每輪多留幾張）要是 0–12 的整數');
    if (id === 'cash') ok(int(X.n) && X.n % 100 === 0, w + '.n（開局多帶的錢）要是整百');
    if (id === 'peek' && X.pool !== undefined) ok(E && Array.isArray(E.TAL_PEEK_POOL) && E.TAL_PEEK_POOL.includes(X.pool), w + '.pool（從哪一級挑）只准 ' + ((E && E.TAL_PEEK_POOL) || []).join('｜') + '（不寫＝power）');
    for (const k of Object.keys(X)) ok(['cost', 'n'].concat(id === 'keep' ? ['add'] : id === 'peek' ? ['pool'] : []).includes(k), w + '：不認得的鍵 ' + k);
  }
  // 規則名白名單：fav＋每一格（一格一條）
  for (const k of Object.keys(rules)) ok(k === 'fav' || k === 'fac' || Object.prototype.hasOwnProperty.call(N, k), 'v9.tal.rules：不認得的規則 ' + k + '（只准 fav、fac 與 nodes 的格：' + Object.keys(N).join(' ') + '）');
  for (const id of Object.keys(N)) ok(typeof rules[id] === 'boolean', 'v9.tal.rules：少了 ' + id + ' 這一條（一格一條）');
  // 排
  const rows = Array.isArray(T.rows) ? T.rows : [];
  ok(Array.isArray(T.rows) && rows.length > 0, 'v9.tal.rows 要是陣列而且至少一排');
  const seenRow = {}, seenNode = {}; let favAt = -1, minOpen = Infinity;
  rows.forEach((R, i) => {
    const w = 'v9.tal.rows[' + i + ']';
    if (!ok(obj(R), w + ' 要是物件')) return;
    ok(typeof R.id === 'string' && /^[a-z][a-z0-9]*$/.test(R.id), w + '.id 只准小寫英數字、字母開頭');
    ok(!seenRow[R.id], w + '：id ' + R.id + ' 重複'); seenRow[R.id] = true;
    ok(int(R.open) && R.open >= 2 && R.open <= 30, w + '.open（樂歷幾級開）要是 2–30 的整數');
    for (const k of Object.keys(R)) ok(['id', 'open', 'fav', 'nodes'].includes(k), w + '：不認得的鍵 ' + k);
    if (R.id === 'fav') {
      favAt = i; ok(i === 0, w + '：本命那一排要排第一個'); ok(R.nodes === undefined && R.fav === undefined, w + '：本命那一排沒有 nodes、不寫 fav');
      ok(typeof rules.fav === 'boolean', 'v9.tal.rules：有本命那一排就要有 fav 這一條');
      return;
    }
    if (R.fav !== undefined) { ok(R.fav === true, w + '.fav 只能是 true（要先挑本命才作用；不用就不寫）'); ok(favAt >= 0, w + '：要本命的排（fav:true）前面要有本命那一排'); }
    if (!ok(Array.isArray(R.nodes) && R.nodes.length > 0, w + '.nodes 要是陣列而且至少一格（沒有格的排不要放）')) return;
    let cheap = Infinity;
    for (const id of R.nodes) {
      ok(Object.prototype.hasOwnProperty.call(N, id), w + '.nodes：' + id + ' 不在 nodes 裡');
      ok(!seenNode[id], w + '.nodes：' + id + ' 出現在兩排'); seenNode[id] = true;
      if (obj(N[id]) && int(N[id].cost)) cheap = Math.min(cheap, N[id].cost);
    }
    if (int(R.open) && cheap < Infinity) ok(T.fac !== undefined || R.open - 1 >= cheap, w + '：Lv' + R.open + ' 開的時候最多 ' + (R.open - 1) + ' 點，買不起這一排最便宜的格（' + cheap + ' 點）');
    if (int(R.open)) minOpen = Math.min(minOpen, R.open);
  });
  for (const id of Object.keys(N)) ok(seenNode[id], 'v9.tal.nodes.' + id + '：沒有放在任何一排');
  ok(favAt >= 0 || rules.fav === undefined, 'v9.tal.rules.fav：沒有本命那一排（rows 裡 id fav）');
  // 可以當本命的箱
  if (favAt >= 0) {
    const bins = Array.isArray(T.bins) ? T.bins : [], ASK = E && Array.isArray(E.V8_ASK_BINS) ? E.V8_ASK_BINS : null, IX = E && typeof E.favIndex === 'function' ? E.favIndex(C) : null;
    ok(Array.isArray(T.bins) && bins.length > 0, 'v9.tal.bins 要是陣列而且至少一箱');
    ok(!!ASK && !!IX, 'engine 沒有 V8_ASK_BINS／favIndex');
    bins.forEach((b, i) => {
      const w = 'v9.tal.bins[' + i + ']（' + b + '）';
      ok(typeof b === 'string' && bins.indexOf(b) === i, w + '：要是字串、不重複');
      if (ASK) ok(ASK.includes(b), w + '：不是曲風箱（engine V8_ASK_BINS）');
      ok(obj((C.bins || {})[b]) && typeof C.bins[b].zh === 'string' && !!C.bins[b].zh, w + '：C.bins 沒有這一箱或沒有中文名字');
      if (IX) ok(((IX.by || {})[b] || []).length > 0, w + '：這一箱一張唱片都沒有（engine favIndex）');
    });
  } else ok(T.bins === undefined, 'v9.tal.bins：沒有本命那一排就不要放');
  // 畫面字（字數與禁用字在 lint-copy）
  const U = T.ui;
  if (ok(obj(U), 'v9.tal.ui 要是物件（板子的畫面字）')) {
    const str = (o, k, w) => ok(obj(o) && typeof o[k] === 'string' && !!o[k], 'v9.tal.ui.' + w + '：沒有這一句');
    const ph = (s, allow, w) => { if (typeof s === 'string') for (const m of s.match(/\{(\w+)\}/g) || []) ok(allow.includes(m), 'v9.tal.ui.' + w + '：不認得的樣板 ' + m + '（只准 ' + allow.join(' ') + '）：' + s); };
    for (const k of ['tab', 'tabLadder', 'rowFav', 'rowPick', 'needFav', 'buy', 'use', 'using', 'bought', 'cost', 'lack', 'rowLock', 'nextTitle', 'sumOff', 'sumNeedFav', 'moved', 'runTitle', 'runNone']) str(U, k, k);   // cost／lack／rowLock：第二段（畫面）加的
    if (favAt >= 0) for (const k of ['favNone', 'favPick', 'favChange', 'favTitle', 'favHint', 'favOwn', 'favNo', 'favGo', 'favClear', 'sumFav', 'sumFavNone', 'bestTitle', 'best', 'bestNone', 'mark', 'markAria']) str(U, k, k);
    if (favAt >= 0) str(U.fx, 'fav', 'fx.fav');
    for (const R of rows) if (obj(R) && typeof R.id === 'string') { str(U.row, R.id, 'row.' + R.id); if (R.id !== 'fav') { str(U.sumRow, R.id, 'sumRow.' + R.id); ok(obj(U.sumRow) && typeof U.sumRow[R.id] === 'string' && U.sumRow[R.id].includes('{line}'), 'v9.tal.ui.sumRow.' + R.id + '：要有 {line}'); } }
    for (const id of Object.keys(N)) {
      for (const g of ['node', 'short', 'fx', 'sum']) str(U[g], id, g + '.' + id);
      const allow = (obj(N[id]) && N[id].n !== undefined ? ['{n}'] : []), inFav = rows.some(R => obj(R) && R.fav === true && Array.isArray(R.nodes) && R.nodes.includes(id));
      for (const g of ['short', 'fx']) ph(obj(U[g]) ? U[g][id] : null, allow, g + '.' + id);
      ph(obj(U.sum) ? U.sum[id] : null, allow.concat(inFav ? ['{bin}'] : []), 'sum.' + id);
      if (id !== 'swap' && obj(N[id]) && N[id].n !== undefined) for (const g of ['short', 'fx', 'sum']) ok(obj(U[g]) && typeof U[g][id] === 'string' && U[g][id].includes('{n}'), 'v9.tal.ui.' + g + '.' + id + '：要用 {n}（數字照 nodes.' + id + '.n，不要寫死）');
    }
    if (obj(N.swap) && N.swap.n !== 1) for (const g of ['fx', 'sum']) ok(obj(U[g]) && typeof U[g].swap === 'string' && U[g].swap.includes('{n}'), 'v9.tal.ui.' + g + '.swap：每輪不是一次的時候要用 {n}');
    if (Object.prototype.hasOwnProperty.call(N, 'swap')) for (const k of ['swapBtn', 'swapLeft', 'swapUsed', 'swapDone', 'swapEmpty']) str(U, k, k);
    if (Object.prototype.hasOwnProperty.call(N, 'peek')) str(U, 'lootFav', 'lootFav');
    for (const [k, allow] of Object.entries({ rowPick: ['{n}'], buy: ['{n}'], cost: ['{n}'], lack: ['{n}'], rowLock: ['{n}'], favOwn: ['{n}'], favGo: ['{bin}'], sumFav: ['{bin}'], sumOff: ['{row}'], sumNeedFav: ['{row}'], best: ['{bin}', '{n}'], swapLeft: ['{n}'] })) {
      ph(U[k], allow, k);
      if (typeof U[k] === 'string') for (const m of allow) ok(U[k].includes(m), 'v9.tal.ui.' + k + '：要有 ' + m);
    }
    for (const [k, v] of Object.entries(U)) if (typeof v === 'string' && !['rowPick', 'buy', 'cost', 'lack', 'rowLock', 'favOwn', 'favGo', 'sumFav', 'sumOff', 'sumNeedFav', 'best', 'swapLeft'].includes(k)) ok(!/\{\w+\}/.test(v), 'v9.tal.ui.' + k + '：這一句沒有樣板可以代（引擎與畫面不代入）：' + v);
  }
  facTreeProblems(C, E, T, ok);
  // engine：板子照開關
  if (E && typeof E.talCfg === 'function') {
    const V = C.v9, OFF = Object.assign({}, C, { v9: Object.assign({}, V, { on: false }) }), ON = Object.assign({}, C, { v9: Object.assign({}, V, { on: true }) });
    const anyOn = Object.values(rules).some(v => v === true), K = E.talCfg(ON);
    ok(E.talCfg(OFF) === null && E.talOn(OFF) === false, 'engine talCfg：總開關關掉＝null（沒有板子）');
    if (!bad.length) {
      ok(anyOn ? !!K && K.rows.length > 0 : K === null, 'engine talCfg：有規則開著＝畫得出至少一排；一條都沒開＝null');
      if (K) for (const R of K.rows) for (const id of R.nodes) ok(rules[id] === true, 'engine talCfg：' + id + ' 的規則沒開卻在板子上');
      if (K) ok(Object.keys(N).filter(id => rules[id] === true).every(id => K.rows.some(R => R.nodes.includes(id)) || rows.some(R => obj(R) && R.fav === true && R.nodes.includes(id) && rules.fav !== true)), 'engine talCfg：規則開著的格都在板子上（要本命的排在本命那一排關掉時整排不畫）');
    }
    const TS = ((C.career || {}).talents || []), KEEP = Array.isArray(E.TAL_KEEP) ? E.TAL_KEEP : [];
    ok(KEEP.length > 0 && KEEP.every(id => TS.some(t => t && t.id === id && !t.soon)), 'engine TAL_KEEP（板子開著還照舊的舊天賦：' + KEEP.join(' ') + '）要在 C.career.talents 裡、不是之後開放');
  } else bad.push('engine 沒有 talCfg（v9 天賦）');
  return bad;
}
// v12 市集、櫃檯、委託、規則頁的字（C.shop12；清單 dev/v9/build/NEWTEXT-shop.md）：每一條都在、一條不多；{x} 一個不多一個不少（多了畫面會印出 {x}，少了會少一個數字）；
//   字裡寫死、不是畫面代入的事（兩輪後、三張、半價、一輪一次、第一個就是傳說藏家、最多三件）跟引擎一樣。配件說明的數字在 test/v12-m.test.mjs 真的開一場比
const SHOP12_KEYS = {
  gets: 'dig fortune snack:n snackWash snackFull gear gear0 warehouse warehouseRec doctor trade market gig gigFull promo:n consign consignGet home:n studio:n dare',
  ui: 'moons:n,z leave:m,n teaAsk:hp,k,max teaGo info pickOne pickItem buy:n lack:n lackSell:n gotRec:album homeDone:album got relNew relBack relBuy:n,name relTake:name buyDrop sellOpen sellWho sellNone sellGo:n sellGoN:k,n soldN:k,n pickCup drink drinkN:n teaIdle takeItem whRec gacha gearOnce gachaGood:n gachaBad:a,h ' +
    'consignWhy consignGo consigned:album docWash docPress docMint docPick docPickN:n docLeave:n docWorn:n docWear:n docFresh docPressed washFx:g,n washFx0:g washNo washGo:n pressFx:k pressNo:k pressDone pressMax:n pressAx:a,attr,b pressCap:a,attr pressGo:n pressPick ' +
    'mintFx:fx,tag mintFrom:from mintHas:tag mintMax:n mintGo:n flipMore:n flipMoreFree flipNo flipWhy flipHeard:a slipTop:album flipOmen:n digGold recNow recGot:n promoWhy gigWhy gigRoom:n,per gigFull',
  econ: 'rotate lack:n lackSell:n blindSub pick swapSub shortSub:n sellNote sellNoteQ sellBack sellPick sellRec sellGear gearBack:n goal:n goalOk more:k backLine',
  ask: 'owner ownerCmp ini.xiaoyu:ini ini.akai:ini ini.datou:ini ini.afang:ini ini.laochen:ini ini.zhoujie:ini why:tag got:name giveSub:n,tag giveSub0:n keepSub fx:fit,fx,tag fit.mint fit.first from:from prev go back:n,name',
  gear: 'dustcover stylus cleaner obi testpress boost_c boost_o boost_h sleeve monitor loupe mat brush tube gauge preamp rack cabinet diamond washer eq mixer puck arm damp stand',
  start: 'first at:k,m shut note', tag: 'tip sign',
  rules: 'k.open k.tags k.may k.deck k.swap k.wear k.heal k.lose k.atk k.def k.relic open:go tags.win tags.hard tags.tie tags.lose heal:b,e,n heal0:b,e lose atk def'
};
export function shop12Problems(C, E) {
  const bad = [], ok = (cond, msg) => { if (!cond) bad.push('shop12' + msg); return !!cond; }, obj = x => !!x && typeof x === 'object' && !Array.isArray(x), X = C.shop12;
  if (!ok(obj(X), ' 要是物件')) return bad;
  ok(C.shop12Tag === '新', 'Tag 要是「新」');
  const flat = (o, p) => Object.entries(o).flatMap(([k, v]) => obj(v) ? flat(v, p + k + '.') : [[p + k, v]]);
  for (const g of Object.keys(X)) ok(g in SHOP12_KEYS, '：不認得的一組 ' + g);
  for (const [g, list] of Object.entries(SHOP12_KEYS)) {
    if (!ok(obj(X[g]), '.' + g + ' 要是物件')) continue;
    const want = Object.fromEntries(list.split(' ').map(x => { const [k, v] = x.split(':'); return [k, v || '']; })), got = Object.fromEntries(flat(X[g], ''));
    for (const k of Object.keys(got)) ok(k in want, '.' + g + '：不認得的鍵 ' + k + '（新加的字要寫進 SHOP12_KEYS 與 NEWTEXT-shop.md）');
    for (const [k, ph] of Object.entries(want)) {
      const v = got[k], w = '.' + g + '.' + k; if (!ok(typeof v === 'string' && !!v.trim(), w + ' 少了或是空的')) continue;
      const has = [...new Set([...v.matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join(',');
      ok(has === ph, w + ' 的 {x} 要是「' + (ph || '沒有') + '」，現在「' + (has || '沒有') + '」');
    }
  }
  // 配件：畫得出來的每一件都有說明（v4:false 的監聽耳機不出）；畫面沒寫的配件會退回舊那一句
  for (const [id, r] of Object.entries(C.relics || {})) if (r && r.v4 !== false) ok(typeof (X.gear || {})[id] === 'string', '.gear 少了 ' + id + '（' + r.name + '）');
  // 寫死的事
  const T = (g, k) => String((X[g] || {})[k] || ''), W = E.wcCfg ? E.wcCfg(C) : {}, tiers = ((C.trial || {}).tiers || []).length;
  ok(!/兩輪後/.test(T('gets', 'consign') + T('ui', 'consignWhy')) || (W.stall || {}).consignRounds === 2, '：寫「兩輪後」，引擎的 consignRounds 是 ' + (W.stall || {}).consignRounds);
  ok(!/半價/.test(T('econ', 'sellNote')) || (C.economy || {}).sellRate === 0.5, '：寫「半價」，economy.sellRate 是 ' + (C.economy || {}).sellRate);
  ok(!/半價/.test(T('econ', 'sellNoteQ')) || (C.economy || {}).sellRate === 0.5, '：寫「半價」，economy.sellRate 是 ' + (C.economy || {}).sellRate);
  if (E.trialCfg) for (let t = 0; t <= tiers; t++) ok(E.trialCfg(C, t).retry === 1, '：rules.lose 寫一輪能重打一次，試煉第 ' + t + ' 階的 retry 是 ' + E.trialCfg(C, t).retry);
  if (E.isCheckpoint && E.classAt) for (let n = 2; n <= 100; n++) if (E.isCheckpoint(n, C)) ok(E.classAt(n) === 'boss', '：start.at 寫第一個就是傳說藏家，第 ' + n + ' 位是 ' + E.classAt(n));
  ok((E.CFG || {}).relicMax === 3, '：gear.cabinet、sleeve 寫三件，引擎的 relicMax 是 ' + (E.CFG || {}).relicMax);
  return bad;
}
// 片況（C.cond；2026-12-24；dev/v13/SPEC-cond.md）：唱片越放越舊，由好到壞六級。
//   一條寫成「鍵:代號:最多幾個全形字」：代號照字母排、逗號隔開；字數照它要去的地方訂（英數與半形標點算半個，{x} 代 COND_LONG 那幾個長的）；鍵後面的 ?＝可以沒有。新加的字要寫進這裡
//   還能放幾次是藏起來的數字：整段「n 次」只准寫洗過幾次、放過幾次（COND_TIMES）
const COND_KEYS = {
  ui: 'k::2 bad::2 zh.NEW::3 zh.NM+::3 zh.NM::3 zh.VG+::3 zh.VG::3 zh.FAIR::3 aria:g,zh:9 all:g,zh:8 open:g,zh:6 openLast:g:9 openWon:g:9 low:from,to:5 lowA:a,from,to:7.5 ' +
    'infoLow:a,n:6 bag::17 wash1::5 washN:n:5 washMax:n:10 fairN:n:5 rule::32 ' +
    'wash::2 pack::18 washSubN::6 washSub:k:6 washNote:a,b,n:28 washPick::8 washGo:k,n:8 washGo0:k:8 washFree:k,n:17 washPoor:n:6 washTo:from,to:6 washSpent::5 washOk::5 washNone::16 washNone2::16 washAria:from,to:12 washDone:album,g:12 washDoneN?:k:8 washSub0?::6 ' +
    'broke:album:10 brokePos:pos:10 brokeMore:t:22 brokeMoreN:k:10 brokeFill:t:30 brokeFillN:k:16 brokeShelf::12 brokeStamp::2 gotVG:album:16 gotVG0?:album:16 gotVGn:album,k:16 gotFAIR:album:16 gotFAIRn:album,k:16 gotWash::4 gotIn:t:25 gotDown:album,from,g:20 gotDownN:album,k:16 gotDownS:k:8 gotDownC:k:9 gotVGC:k:9 gotFAIRC:k:9 ' +
    'found::5 foundS::3 foundKeep::20 back:album,n:26 spar::20 home::20 foundGo?::12 sellMin:n:17 sellLow:n:16 goalBk::4 lowTag::3 washedTag::3 noConsign::16 noTag::3 mint::2 ' +
    'docLine::20 docGets::7 docNone::24 docWash?:g:10 docMinted:from,tag,to:20 docMintDone:album,g,tag:20 docDid::22 docPressFx:k:22 docFx:from,fx,tag,to:25 docFxHas:from,tag,to:25 fresh::2 teaLine::20 consignNone::8 ' +
    'askNew:g:12 washer:n:18 mostLow?:n:8 mostBad?:n:8 ' +
    'try.sec::12 try.grade::8 try.gradeSub::22 try.wash::8 try.washSub::22 try.broke::8 try.brokeSub::22 try.brokeGo::22 try.found::8 try.foundSub::22 try.gearWash:name:12 try.mine?::8 try.mineSub?:pos:22',
  say: 'noisy:album:25 noisy0?:album:25 fair:album:25 fairSpent?:album:25 broke1::25 broke::25 brokeTalk::25 found:album:25 washed::25 washedLast::25 washedLastN?:k:25 washedLast1?:album:25 fairline?::25',
  tip: 'look::20 fair::20 six:n:20 v8tag::20',
  // v15 那一趟（run.cond.k.v15；dev/v15/SPEC.md §1）換掉、多出來的：同名的蓋過上面那一句（cond.js ui()／tip()）。fresh 跟 ui.fresh（醫生「新到」）同名：醫生那頁用 ui0 拿原本那一句
  ui15: 'rule::36 washNote:n:36 washNoteQ:n:20 washNone2::16 washFreeO:n:18 washFreeB:k,n:20 washFreeA::20 dirtyN:n:7 fresh::3 freshOpen:g:12 freshInfo::14 freshHit::10 freshKey::10 washDone:album:22 wearNoisy::12 wearFair::6 wearBroke:album:10 openWon:g:9 try.brokeSub::22 try.brokeGo::22',
  tip15: 'fresh::20 wear::20'
};
const COND_LONG = { g: 'VG+', zh: '有雜音', from: 'FAIR', to: 'NM+', a: '經典', b: 'VG+', n: '2', k: '3', t: '《Loveless》、《Hosianna Mantra》', album: 'Loveless', tag: '平整', fx: '被剋少扣 3，剋中少扣 2', pos: '48', 'low.from': '5', 'low.to': '4', 'lowA.from': '5', 'lowA.to': '4', 'washNote.n': '800', 'washNote.a': 'NM', 'washGo.n': '2,400', 'washPoor.n': '1,600', 'washFree.n': '400', 'sellMin.n': '8', 'try.gearWash.name': '超音波洗碟機', 'sellLow.n': '200', 'gotIn.t': '《Loveless》等 3 張有雜音了' };
const COND_TIMES = ['ui15.washNote', 'ui.wash1', 'ui.washN', 'ui.washMax', 'ui.mostLow', 'ui.mostBad'];
export function condProblems(C, E) {
  const bad = [], ok = (cond, msg) => { if (!cond) bad.push('cond' + msg); return !!cond; }, obj = x => !!x && typeof x === 'object' && !Array.isArray(x), X = C.cond;
  if (!ok(obj(X) && obj(X.num) && obj(X.ui) && obj(X.say) && obj(X.tip), ' 要有 num／ui／say／tip')) return bad;
  ok(typeof X.on === 'boolean' && C.condTag === '新', '.on 要是布林、C.condTag 要是「新」');
  for (const k of Object.keys(X)) ok(['on', 'num', 'ui', 'say', 'tip', 'num15', 'ui15', 'tip15'].includes(k), '：不認得的一組 ' + k);
  const v15 = X.num15 != null; if (v15) ok(obj(X.num15) && obj(X.ui15) && obj(X.tip15), '：有 num15 就要有 ui15、tip15（v15 那一趟的數字與字）');
  ok(v15 || !(C.v15 && C.v15.on !== false), '：C.v15 開著就要有 num15（少了，v15 的一趟會用舊的數字、沒有剛洗好）');
  // 數字：等級由好到壞、最後一級這場出過就壞；剛拿到的、洗好的都不會有雜音。num＝舊的一趟（能洗兩次）、num15＝v15 的一趟（能洗三次）：同一套檢查
  const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, CN = '零一二三四五六七八九十', five = Math.max(0, ...Object.keys(C.gifts || {}).map(t => (E.giftsOf ? E.giftsOf(C, t) : C.gifts[t]).length));
  const nums = (N, w, caps, note) => {
    if (!ok(!E.condNumOk || E.condNumOk(N), w + ' 引擎不收（grades 的 at 由大到小、最後一級是 1；caps、start 在 1～第一級之間）')) return null;
    const G = N.grades, at = h => G.find(g => h >= g.at) || G[G.length - 1], noisy = G.find(g => g.star > 0), last = G[G.length - 1];
    if (!ok(!!noisy && G.every((g, i) => int(g.star | 0, 0, 2) && (!i || (g.star | 0) >= (G[i - 1].star | 0))) && last.star > 0, w + '.grades 的 star 要 0–2、越舊越多，最後一級一定有雜音')) return null;
    ok(Object.keys(N.start).sort().join() === 'buy,crate,dig,drop,gifts,own,sale', w + '.start 要剛好是 gifts own buy crate drop sale dig（engine COND_WHERE、condGift）');
    const GF = Array.isArray(N.start.gifts) ? N.start.gifts : [];
    ok(GF.length === five && GF.every((h, i) => !i || h >= GF[i - 1]) && new Set(GF.map(h => at(h).k)).size >= 3, w + '.start.gifts 要剛好 ' + five + ' 個（老闆送的由強到弱）、越強的越舊、至少三種等級（一開局就看得出每張不一樣）');
    for (const [k, h] of Object.entries(N.start).filter(x => x[0] !== 'gifts').concat(GF.map((h, i) => ['送的第 ' + (i + 1) + ' 張', h]), N.caps.map((h, i) => ['洗過 ' + i + ' 次', h]))) ok(!at(h).star, w + '：' + k + '＝' + at(h).k + '，拿到／洗好就有雜音了');
    ok(N.caps.length === caps && N.caps[0] === G[0].at && new Set(N.caps.slice(1).map(h => at(h).k)).size === caps - 1, w + '.caps 要' + CN[caps] + '格、第一格是全新、後面每一格不同級（' + note + '）');
    ok(int(N.price, 1, 9999) && int(N.sellCap, 0, 9999) && typeof N.back === 'number' && N.back > 0 && N.back <= 1, w + '：price、sellCap 要是整數，back 在 0–1');
    ok(!('v15' in N), w + '：v15 是引擎開局寫的記號，不要寫在 content');
    return { G, noisy, last };
  };
  const N = X.num, R0 = nums(N, '.num', 3, 'ui.washNote 寫第一次、第二次，醫生整新寫回到全新'); if (!R0) return bad;
  const { G, noisy, last } = R0; ok(!('fresh' in N), '.num：剛洗好多幾星（fresh）只准寫在 num15，舊的一趟沒有');
  if (v15) {
    const N5 = X.num15, R5 = nums(N5, '.num15', 4, 'ui15.washNote 寫一張洗三次就洗不動'); if (!R5) return bad;
    ok(int(N5.fresh, 1, 3), '.num15.fresh（剛洗好第一次播多幾星）要是 1–3，現在 ' + N5.fresh);
    ok(R5.G.map(g => g.k).join() === G.map(g => g.k).join() && R5.noisy.k === noisy.k && R5.noisy.star === noisy.star, '.num15.grades 的名字、第一個有雜音的要跟 num 一樣（ui.zh、gotVG、say.noisy 兩種一趟共用）');
    ok(R5.G.every((g, i) => g.at === R5.G.length - i), '.num15.grades 要一級一次（at 一路 −1）：ui15.rule 寫「每出一次降一級」，引擎出一次扣 1');
    ok(Object.keys(N5).filter(k => k !== 'fresh').sort().join() === Object.keys(N).sort().join(), '.num15 的欄位要跟 num 一樣，只多一個 fresh');
  }
  ok(Object.keys(X.ui.zh || {}).join() === G.map(g => g.k).join() && new Set(Object.values(X.ui.zh || {})).size === G.length, '.ui.zh 要跟 num.grades 一級一句（' + G.map(g => g.k).join(' ') + '），不能重複');
  // 字：都在、{x} 對、塞得下
  const flat = (o, p) => Object.entries(o).flatMap(([k, v]) => obj(v) ? flat(v, p + k + '.') : [[p + k, v]]), vars = t => [...new Set([...String(t).matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join();
  const wide = t => [...t].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? 0.5 : 1), 0), kit = ((C.tryKit || {}).ui) || {}, T = {};
  for (const [g, list] of Object.entries(COND_KEYS)) {
    if (!obj(X[g])) continue;                                                              // ui15、tip15：沒有 v15 那一組就不查
    const want = Object.fromEntries(list.split(' ').map(x => { const m = /^(.+?)(\?)?:([\w,]*):([\d.]+)$/.exec(x); return [m[1], { opt: !!m[2], ph: m[3], max: +m[4] }]; })), got = Object.fromEntries(flat(X[g], ''));
    for (const [k, v] of Object.entries(got)) {
      T[g + '.' + k] = String(v);
      if (k in want) continue;
      const old = g === 'ui' && k.startsWith('try.') ? kit[k.slice(4)] : null;             // 試玩面板：跟 C.tryKit.ui 同名＝有片況的一趟換掉的那一句
      ok(typeof old === 'string' && typeof v === 'string' && !!v.trim() && vars(v) === vars(old), '.' + g + '：不認得的鍵 ' + k + '（新加的字要寫進 tools/check-content.mjs 的 COND_KEYS：' + k + ':' + vars(v) + ':最多幾個字）');
    }
    for (const [k, q] of Object.entries(want)) {
      const v = got[k], w = '.' + g + '.' + k; if (v === undefined && q.opt) continue;
      if (!ok(typeof v === 'string' && !!v.trim(), w + ' 少了或是空的')) continue;
      ok(vars(v) === q.ph, w + ' 的 {x} 要是「' + (q.ph || '沒有') + '」，現在「' + (vars(v) || '沒有') + '」：' + v);
      const full = v.replace(/\{(\w+)\}/g, (m, x) => COND_LONG[k + '.' + x] || COND_LONG[x] || m);
      ok(wide(full) <= q.max, w + ' 太長（最多 ' + q.max + ' 個全形字，現在 ' + wide(full) + '）：' + full);
      if (!g.startsWith('ui')) ok(full.split(/[。？！]/).every(x => [...x].length <= 25), w + ' 有一句超過 25 個字：' + full);
    }
  }
  for (const [k, v] of Object.entries(T)) {
    for (const m of v.matchAll(/(每?出|第|只做)?\s*(\{\w+\}|\d+|[一二兩三四五六七八九十幾]+)\s*[次格場]/g)) ok(m[1] || COND_TIMES.includes(k), '.' + k + ' 寫到「' + m[0].trim() + '」：還能放幾次不准寫（只有洗過幾次、放過幾次可以）：' + v);
    ok(!/還(能|可以|剩|夠)|剩下|剩\s*[\d{]/.test(v), '.' + k + '：不准寫還能放多久：' + v);
    ok(!/聽膩|耐聽|近全新|刮/.test(v), '.' + k + '：有片況的一趟不說聽膩、耐聽、近全新、刮傷：' + v);
    ok(!/\$\s*\d/.test(v), '.' + k + '：錢不要寫死，用 {n} 帶（num.price、num.sellCap）：' + v);
  }
  // 寫死的事
  const has = (k, x, why) => ok(String(T[k] || '').includes(x), '.' + k + ' 要寫「' + x + '」（' + why + '）：' + T[k]), less = '少 ' + noisy.star + ' 星';
  ok(new RegExp(noisy.k.replace(/\W/g, '\\$&') + ' 起?(?:最高的)?' + less).test(T['ui.rule'] || ''), '.ui.rule 要寫「' + noisy.k + '（起）' + less + '」（num.grades）：' + T['ui.rule']); has('ui.rule', last.k + ' 再出就壞', '最後一級'); has('ui.washNone2', noisy.k, '第一個有雜音的'); has('tip.fair', last.k, '最後一級');
  for (const k of ['ui.gotVG', 'say.noisy']) has(k, less, 'num.grades 的 star');
  if (v15) {
    const N5 = X.num15, more = '多 ' + N5.fresh + ' 星';
    has('ui15.rule', '每出一次降一級', '引擎 condWear'); has('ui15.wearNoisy', '下次' + less, 'num15.grades'); has('ui15.rule', noisy.k + ' 起' + less, 'num15.grades'); has('ui15.rule', last.k + ' 再出就壞', '最後一級'); has('ui15.washNone2', noisy.k, '第一個有雜音的'); has('ui15.washNote', '洗' + CN[N5.caps.length - 1] + '次就洗不動', 'num15.caps 幾格');
    for (const k of ['ui15.rule', 'ui15.washNote', 'ui15.washNoteQ', 'ui15.freshOpen', 'ui15.freshInfo', 'ui15.freshHit', 'ui15.washDone', 'tip15.fresh']) has(k, more, 'num15.fresh'); has('ui15.freshKey', '那 ' + N5.fresh + ' 星', 'num15.fresh');
    for (const k of ['ui15.rule', 'ui15.washNote', 'ui15.washNoteQ', 'ui15.freshInfo', 'ui15.washDone', 'tip15.fresh']) has(k, '第一次播', '只有第一次播有');
  }
  has('ui.try.grade', CN[G.length] + '種', 'num.grades 有幾級'); has('ui.try.gradeSub', '從 ' + G[0].k + ' 排到 ' + last.k, 'num.grades 頭尾');
  for (const k of ['ui.brokeFill', 'ui.brokeFillN']) has(k, '不滿' + CN[(E.CFG || {}).handSize] + '張', '台上幾張 engine CFG.handSize');
  ok(int(N.free, 0, 9) && int(N.floor, (E.CFG || {}).handSize, 20), '.num：free（洗碟機每一輪免費幾張）、floor（背包最少留幾張，不能少於台上那五張）要是整數');
  has('ui.washer', '每一輪', '洗碟機每一輪免費洗 num.free 張（engine condFree）'); has('ui.try.how_washer', '前' + (N.free === 2 ? '兩' : CN[N.free]) + '張免費', 'num.free');
  has('ui.lowTag', X.ui.zh[noisy.k], '跟 zh 同一個說法'); ok(!Object.values(X.ui.zh).includes(X.ui.mint) && X.ui.mint !== (((C.v8 || {}).ui || {}).tag || {}).mint, '.ui.mint（籤名）不能跟片況的說法撞名：' + X.ui.mint);
  // 程式要的字都在：cond.js 查不到就回 ''＝畫面上空一塊，看不出來（ui('x')、ui(甲 ? 'x' : 'y')；接字串拼出來的鍵不查）
  for (const f of ['cond.js', 'duel.js', 'cardinfo.js', 'tutorial.js', 'econ.js', 'ui.js', 'stalls.js', 'loot.js']) {
    let src = ''; try { src = fs.readFileSync(path.join(LAB, f), 'utf8'); } catch (_) { continue; }
    for (const m of src.matchAll(f === 'cond.js' ? /\b(ui|say|tip|tryTx)\(((?:[^(),']|'[^']*'|\([^()]*\))*)/g : /\.(ui|say|tip|tryTx)\(((?:[^(),']|'[^']*'|\([^()]*\))*)/g))
      for (const q of m[2].matchAll(/(?:^|[?:]\s*)'(\w{2,})'/g)) ok((m[1] === 'tryTx' ? 'ui.try.' + q[1] in T || q[1] in kit : m[1] + '.' + q[1] in T || m[1] + '15.' + q[1] in T), '：' + f + ' 用到 ' + m[1] + "('" + q[1] + "')，C.cond." + m[1] + ' 沒有這條');
  }
  // 開一趟看引擎給的：整段數字快照進去、每個地方擺出來的等級都有中文；沒有片況的一趟籤名照舊
  if (X.on && E.condLive && E.condLive(C, '1')) {
    const seed = { seedKey: 'cc-cond', runNo: 2, ace: 'hall', v7: '1' }, r = E.newRun(C, Object.assign({ v9: '1', v15: false }, seed)), r0 = E.newRun(C, Object.assign({ v9: '0' }, seed));
    if (ok(E.condOn(r) && !E.condOn(r0), '：新牌桌那一趟要有片況、v9=0 那一趟不能有')) {
      ok(JSON.stringify(r.cond.k) === JSON.stringify(N) && !('v15' in r), '：?v15=0 那一趟的 run.cond.k 要＝C.cond.num');
      if (v15 && E.v15Live && E.v15Live(C, '1')) {
        const q = E.newRun(C, Object.assign({ v9: '1' }, seed)); ok(q.v15 && JSON.stringify(q.cond.k) === JSON.stringify(Object.assign({}, X.num15, { v15: 1 })), '：v15 那一趟的 run.cond.k 要＝C.cond.num15 加記號 v15');
        for (const w of ['gift', 'bin', 'loot', 'chest', 'bargain', 'dig']) ok(X.ui.zh[E.condOffer(q, w)], '：engine condOffer（v15）' + w + '＝' + E.condOffer(q, w) + '，ui.zh 沒有');
      }
      for (const w of ['gift', 'bin', 'blind', 'ask', 'trade', 'market', 'loot', 'spar', 'chest', 'draft', 'consignGet', 'bargain', 'dig', 'warehouse', 'gear']) ok(X.ui.zh[E.condOffer(r, w)], '：engine condOffer ' + w + '＝' + E.condOffer(r, w) + '，ui.zh 沒有');
      ok(!E.tagZh || (E.tagZh(r, C, 'mint') === X.ui.mint && E.tagZh(r0, C, 'mint') === (((C.v8 || {}).ui || {}).tag || {}).mint), '：籤「mint」有片況＝' + X.ui.mint + '、沒有＝原來的字（engine tagZh）');
    }
  }
  return bad;
}

// ---------- v15 打贏他你要哪一樣、三種結算頁（C.v15；dev/v15/SPEC.md §2～§5；店主 2026-12-24）----------
//   格式同 COND_KEYS：鍵:{x} 清單:最多幾個全形字（半形算半個；{x} 用 V15_LONG 代進去再量）；鍵後面 ?＝可以沒有。
//   最多幾個字＝它要塞得下的地方：兩張牌的名字 7、小字 8、標題 18、對決頂欄那顆小籤 9、整條的鈕 14、一行的句子 18。新加的字要登記在這裡
const V15_KEYS = 'ask:name:18 askS::18 hint::10 go::5 one::18 boss::18 bossSub:n:8 bossAce:album:18 keep:t:18 stick::6 ' +
  'more::7 moreSub::8 fresh::7 freshSub::8 same:a:7 sameSub::8 his::7 hisSub:album:12 tag::7 tagSub::8 wash::7 washSub::8 washAll::7 washAllSub::8 cash:n:7 cashSub::8 crate::7 crateSub::8 gear::7 gearClean::8 gearChain::8 gearPick::12 gearNo::6 ' +
  'chipClean::9 chipChain:k,n:9 chipOk::9 chipNo::9 ' +
  'won:name:18 streak:n:8 record::6 close::4 best::8 read:n:12 up:e,n,p:14 hit:n:12 high:n:12 last:n:12 aceLast::8 xp::4 lv:n:8 hp::4 hpUp:n:4 deal:t:14 dealClean:n:14 dealChain:n:14 dealWash::14 dealWashAll::14 ' +
  'noisy:album:18 noisySub::12 fair:album:18 fairSub::12 washGo::5 washFree::4 washPoor:n:7 noisyN:album,k:18 fairN:album,k:18 mixN:album,k:18 mixSub:n:12 washGoN:k:5 lastSub:g:12 total:n:8 washed:album:18 washedN:k:18 washedSub::12 washedLast::12 flip:n:14 flipNew:n:14 flipSame:a,n:14 back::14 num::10 ' +
  'round:n:18 roundCut:n:18 top::6 lid::14 ' +
  'w.close::5 w.up::5 w.read::5 w.ace::5 w.chain::5 w.clean::5 w.quick::5 w.ok::5 w.again::5 ' +
  'endAt:n:14 endRec:n:18 endMore:n:18 endSame::18 endLess:n:18 endNear:n:18 endFirst::18 endOne::18 list::8 listSub::14 listAt:n:5 listLost::4 listMore:n:14 proud::14 proudAt:n,name:18 keepIt:album:18 keepSub::18 keepSwap::5 keepOk::14 try.sec::14 try.tally::14 try.tallySub::22 try.boss::14 try.bossSub::22 try.end::14 try.endSub::22';
const V15_LONG = { name: '地下樂團吉他手', album: 'Loveless', a: '經典', n: '48', k: '3', t: '配件也給你', p: '5', e: '3', fac: '鎮店牌', 'cash.n': '3,000', 'total.n': '28,500', g: 'VG+', 'read.n': '12', 'up.n': '12', 'hit.n': '12', 'high.n': '12', 'last.n': '12', 'hpUp.n': '3', 'bossSub.n': '4', 'chipChain.n': '3', 'dealClean.n': '4', 'dealChain.n': '2', 'washPoor.n': '300', 'flip.n': '三', 'flipNew.n': '三', 'flipSame.n': '三', 'streak.n': '48' };
// 兩張牌：引擎的那幾樣（engine W15_L／W15_R）各要一個名字；小字＝k＋Sub，配件那一樣的小字＝它的條件
const V15_L = ['more', 'fresh', 'same', 'his', 'tag'], V15_R = ['wash', 'cash', 'crate', 'gear'];
// v16（dev/v16/SPEC.md）：開打前畫面＋挑戰、店裡的「！」、牆上的頂點名盤、鑑定攤。每一條字：鍵:{x} 名單:最多幾個全形字（五種手機尺寸量過塞得下的寬度）
//   新加的字要寫進這裡；清單（好幾句輪流的）寫在 V16_LISTS：最少幾句、每句最多幾個字、要有哪個 {x}
const V16_KEYS = 'go::8 wait:name:12 late:name:12 again:name:16 vs::2 you::2 hp::2 atk::2 def::2 atkSub::4 defSub::4 main:a:6 beat:b,n:10 beat0:b:14 ask::12 one::8 kept::8 boss::10 bossSub:n:15 bossSub0:n:10 bossAce:album:24 ' +
  'up::3 upHp:n:14 upAtk:n:14 upDef:n:14 both::7 bossBoth::8 bossCash:n:8 elite::18 stay::4 fight::5 plus::1 ' +
  'ap.name::4 ap.gets::8 ap.line::18 ap.line2::18 ap.line3::18 ap.why::18 ap.go::5 ap.more:n:11 ap.more0::9 ap.now:t:9 ap.pick::4 ap.stick:t:8 ap.keep:t:8 ap.got:t:8 ap.kept:t:8 ap.none::24 ap.read.first::20 ap.read.mint::20 ap.read.sign::20 ap.read.color::20 ap.read.heavy::20 ap.read.r45::20 ap.read.skip::20 ap.read.twin::20 ap.read.lyric::20 ap.read.seal::20 ap.read.pic::20 ap.read.promo::20 ap.read.obi::20 ap.read.price::20 ' +
  'ev.back::4 ev.hp:n:5 ev.cash:n:4 ev.wash::6 ev.full::10 ev.if::3 ev.ifSkip::3 ev.ifCat::5 ev.price:n:8 ev.bag::6 ev.poor::4 ev.blind::5 ev.wall::6 ev.last::7 ' +
  'ev.sell.t::8 ev.sell.no::4 ev.sell.cut::3 ev.sell.buy:n:6 ev.sell.left::14 ev.sell.leftSub::14 ev.sell.noSub::14 ev.sell.got::5 ' +
  'ev.call.t::8 ev.call.a:x:24 ev.call.b:x:26 ev.call.pick::6 ev.call.no::6 ev.call.go:n:6 ev.call.got::5 ev.call.gotSub::14 ev.call.noSub::14 ' +
  'ev.swap.t::8 ev.swap.mine::9 ev.swap.no::4 ev.swap.go::4 ev.swap.pick::6 ev.swap.got::5 ev.swap.noSub::14 ' +
  'ev.skip.t::8 ev.skip.say::24 ev.skip.go::5 ev.skip.miss::14 ev.skip.left:n:6 ev.skip.got::8 ev.skip.gotSub::14 ev.skip.bad::10 ev.skip.badSub::14 ' +
  'ev.corner.t::8 ev.corner.say::20 ev.corner.got::5 ev.corner.gotSub::16 ev.corner.bad::5 ev.corner.badSub:album:24 ' +
  'ev.odd.t:x:11 ev.odd.say::16 ev.odd.got::5 ev.odd.gotSub:x:15 ev.odd.bad::5 ev.odd.badSub:album,x:36 ' +
  'ev.slip.t::8 ev.slip.give::5 ev.slip.keep::5 ev.slip.sign:album:24 ev.slip.gave::8 ev.slip.gaveSub::14 ev.slip.kept::8 ev.slip.keptSub::14 ' +
  'ev.cat.t::8 ev.cat.say::20 ev.cat.go::4 ev.cat.got::10 ev.cat.gotSub::14 ev.cat.bad::10 ev.cat.badSub::14 ' +
  'ev.song.t::8 ev.song.say::20 ev.song.again::5 ev.song.got::5 ev.song.gotSub::16 ev.song.bad::5 ev.song.badSub:album:24 ' +
  'ev.quiz.t::8 ev.quiz.load::14 ev.quiz.hear:m:24 ev.quiz.no::5 ev.quiz.buy:n:8 ev.quiz.got::5 ev.quiz.noSub::14 ' +
  'wall.name::6 wall.plate::4 wall.plate2::4 wall.name2::3 wall.sub:n:14 wall.sub18::14 wall.sold::4 wall.soldS::2 wall.soldSub::11 wall.got::5 wall.broke::26 ' +
  'won:t:12 wonBoss::8 wonCash:n:8 keepUp::12 keepBoss::14 chip::8 chipBoss::6 gearSub::5 ' +
  'try.sec::8 try.pre::6 try.ev::8 try.evSub::10 try.wall::6 try.wallSub::10 try.ap::6 try.apSub::10 try.preSub::10';
const V16_LISTS = { 'ev.sell.face': [3, 14, ''], 'ev.sell.ok': [3, 14, 'n'], 'ev.swap.say': [4, 20, ''], 'ev.slip.say': [3, 28, ''], 'ev.cat.pet': [2, 14, ''] };   // sell.say＝四種人各兩句，另外查
const V16_LONG = { name: '地下樂團吉他手', album: 'Selected Ambient Works Vol. II', a: '經典', b: '經典', x: '經典', t: '近全新', n: '48', m: '需要被接住', 'bossCash.n': '15,000', 'ap.more.n': '2,000', 'ev.price.n': '3,000', 'ev.sell.buy.n': '2,400', 'ev.call.go.n': '6,000', 'ev.quiz.buy.n': '1,500', 'ev.cash.n': '1,000', 'wall.sub.n': '6,000', 'wonCash.n': '15,000', 'ev.call.b.x': '店長推薦精選', 'won.t': '全部洗好' };
export function v16Problems(C, E) {
  const bad = [], ok = (cond, msg) => { if (!cond) bad.push('v16' + msg); return !!cond; }, obj = x => !!x && typeof x === 'object' && !Array.isArray(x), X = C.v16;
  if (!ok(obj(X) && obj(X.up) && obj(X.wall) && obj(X.ap) && obj(X.ev) && obj(X.ui), '：C.v16 要有 up／wall／ap／ev／ui')) return bad;
  ok(typeof X.on === 'boolean' && C.v16Tag === '新', '.on 要是布林、C.v16Tag 要是「新」');
  for (const k of Object.keys(X)) ok(['on', 'up', 'wall', 'ap', 'ev', 'ui', 'taunt', 'upSay', 'staySay'].includes(k), '：不認得的一組 ' + k);
  // ---- 數字 ----
  const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, h100 = (x, lo, hi) => int(x, lo, hi) && x % 100 === 0, keys = (o, s) => Object.keys(o).sort().join() === s.split(' ').sort().join();
  const U = X.up, W = X.wall, V = X.ev;
  ok(keys(U, 'from fromNew hp hpMin atk def deep deepN cash'), '.up 要剛好是 from fromNew hp hpMin atk def deep deepN cash（engine upRoll 讀這九個）：' + Object.keys(U));
  ok(int(U.from, 1, 20) && int(U.fromNew, 2, 20), '.up.from（第幾位起有挑戰）要 1–20、fromNew（第一趟）要 2–20（第一趟第 1 位什麼都還沒學會）：' + U.from + '／' + U.fromNew);
  ok(U.hp > 0 && U.hp <= 0.5 && int(U.hpMin, 1, 10) && int(U.atk, 1, 3) && int(U.def, 1, 3) && int(U.deep, 2, 60) && int(U.deepN, Math.max(U.atk, U.def), 5), '.up 他變強多少：hp 0–0.5、hpMin 1–10、atk／def 1–3、deepN 不能比前面的少');
  ok(h100(U.cash, 100, 5000), '.up.cash（傳說藏家的配件全有了＝改給多少）要整百、100–5000：' + U.cash);
  ok(keys(W, 'n price step') && int(W.n, 1, 20) && h100(W.price, 3000, 50000) && h100(W.step, 0, 50000), '.wall 要剛好是 n price step：掛 1–20 張、價錢整百（第一張至少 $3,000：店裡一般的傳說卡就要這個價）：' + JSON.stringify(W));
  ok(keys(X.ap, 'price') && Array.isArray(X.ap.price) && X.ap.price.length >= 1 && X.ap.price.length <= 4 && X.ap.price[0] === 0 && X.ap.price.every((p, i, a) => h100(p, 0, 20000) && (!i || p > a[i - 1])), '.ap.price（第 1、2、3 張）第一張要免費、後面一張比一張貴、整百：' + JSON.stringify(X.ap));
  ok(keys(V, 'from fromNew two gap first cash full sell call tries odd slip cat quiz'), '.ev 要剛好是 from fromNew two gap first cash full sell call tries odd slip cat quiz：' + Object.keys(V));
  const EVK = (E && E.EV_K) || ['sell', 'call', 'swap', 'skip', 'corner', 'odd', 'slip', 'cat', 'song', 'quiz'];
  ok(int(V.from, 1, 20) && int(V.fromNew, 2, 20) && V.two >= 0 && V.two <= 1 && int(V.gap, 0, EVK.length - 3), '.ev 的 from／fromNew／two（0–1）／gap（最多 ' + (EVK.length - 3) + '：不然抽不到兩件不一樣的）');
  ok(Array.isArray(V.first) && V.first.length >= 1 && new Set(V.first).size === V.first.length && V.first.every(k => EVK.includes(k)), '.ev.first（第一趟頭幾位照順序出哪一種）要是引擎認得的、不重複：' + V.first);
  ok(obj(V.cash) && h100(V.cash.base, 100, 1500) && h100(V.cash.step, 0, 500) && h100(V.cash.max, V.cash.base, 1500), '.ev.cash 要整百、base ≤ max ≤ 1500（打贏一位 $1,500：猜一張不能比打贏還多）：' + JSON.stringify(V.cash));
  ok(h100(V.full, 100, 500), '.ev.full（聲望滿了每一點換多少錢）要整百、100–500：' + V.full);
  ok(obj(V.sell) && V.sell.off > 0.5 && V.sell.off < 1 && V.sell.cut > 0 && int(V.sell.max, 1, 5) && V.sell.off - V.sell.cut * V.sell.max >= 0.5, '.ev.sell 開價要比店裡便宜，殺到底不能低於五成（賣回去就是五成，再低就能倒賣賺錢）：' + JSON.stringify(V.sell));
  ok(V.sell && V.sell.max === ((X.ui.ev || {}).sell || {}).ok?.length, '.ev.sell.max（最多讓幾次）要跟 ui.ev.sell.ok 的句數一樣多');
  ok(V.call > 1 && V.call <= 3 && int(V.tries, 1, 5) && int(V.odd, 1, 8) && int(V.slip, 1, 8) && V.quiz > 0 && V.quiz <= 1, '.ev 的 call（1–3 倍）tries（1–5）odd／slip（1–8）quiz（0–1）');
  ok(Array.isArray(V.cat) && V.cat.length >= 2 && V.cat.length <= 4 && V.cat.every(x => int(x, 1, 6)) && V.cat.length === (((X.ui.ev || {}).cat || {}).pet || []).length + 1, '.ev.cat（每摸一下加多少）2–4 下、ui.ev.cat.pet 的句數要剛好少一句（最後一下是 got）：' + JSON.stringify(V.cat));
  // ---- 引擎收不收：真的開一趟，四塊都抽得出來 ----
  if (X.on && E && E.v16On && E.newRun) {
    const run = E.newRun(C, { seedKey: 'v16-check', runNo: 2, ace: 'hall', prologue: false }); if (E.canBargainPick(run)) E.choose(run, C, E.bargainPolicy(run, C));
    const more = Object.keys(C.cards).filter(id => E.rarity(C.cards[id]) === 'rare' && !run.bag.includes(id)).slice(0, 6);                    // 電話、交換：背包要有幾張捨得給的才會出
    if (ok(E.v16On(run) && ['up', 'ev', 'wall', 'ap'].every(k => E.v16Has(run, k)), '：引擎開一趟沒有把四塊都帶進去（engine V16_OK 不收現在的數字）：' + JSON.stringify(Object.keys(run.v16 || {})))) {
      const wl = E.wallOf(run, C); ok(wl && wl.list.length === W.n && wl.price === W.price && wl.list.every(x => x.reg ? E.rarity(C.cards[x.id]) !== 'apex' : E.rarity(C.cards[x.id]) === 'apex') && new Set(wl.list.map(x => x.id)).size === W.n, '：牆上要掛出 ' + W.n + ' 張不重複的頂點：' + JSON.stringify(wl && wl.list.length));
      ok(E.wallPool(C).length >= W.n + 8, '：能掛的頂點名盤太少（' + E.wallPool(C).length + ' 張；賣掉一張下一輪要能再掛）');
      for (const k of EVK.filter(k => k !== 'spin' && k !== 'dj')) { const r2 = JSON.parse(JSON.stringify(run)); r2.money = 9000; r2.bag.push(...more); ok(E.evPut(r2, C, [k], 'check') === 1 && E.evOf(r2, C)[0].k === k, '：店裡的小事「' + k + '」做不出來'); }
    }
  }
  // ---- 字 ----
  const flat = (o, p) => Object.entries(o).flatMap(([k, v]) => obj(v) ? flat(v, p + k + '.') : [[p + k, v]]), vars = t => [...new Set([...String(t).matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join();
  const wide = t => [...t].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? 0.5 : 1), 0), T = Object.fromEntries(flat(X.ui, ''));
  const want = Object.fromEntries(V16_KEYS.split(' ').map(x => { const m = /^(.+?):([\w,]*):([\d.]+)$/.exec(x); return [m[1], { ph: m[2], max: +m[3] }]; }));
  const NO = /[―—]|戰力|戰利品|發動|打倒|命中|寶箱|手牌|牌組|包包|遺物|派對|心聲|反咬|安可|氣勢|輾壓|賭注|相生|割捨|霸權|點播|那張|櫃台|全套|聽膩|耐聽|近全新|\d+ ?%/;
  const word = (w, v) => { ok(!NO.test(v), w + '：用詞不對（' + (NO.exec(v) || [''])[0] + '）：' + v); ok(!/\$\s*\d/.test(v), w + '：錢不要寫死，用 {n} 帶：' + v); };
  for (const k of Object.keys(T)) ok(k in want || k in V16_LISTS || k === 'ev.sell.say', '.ui：不認得的鍵 ' + k + '（新加的字要寫進 tools/check-content.mjs 的 V16_KEYS／V16_LISTS）');
  for (const [k, q] of Object.entries(want)) {
    const v = T[k], w = '.ui.' + k; if (!ok(typeof v === 'string' && !!v.trim(), w + ' 少了或是空的')) continue;
    ok(vars(v) === q.ph, w + ' 的 {x} 要是「' + (q.ph || '沒有') + '」，現在「' + (vars(v) || '沒有') + '」：' + v);
    const full = v.replace(/\{(\w+)\}/g, (m, x) => V16_LONG[k + '.' + x] || V16_LONG[x] || m); ok(wide(full) <= q.max, w + ' 太長（最多 ' + q.max + ' 個全形字，現在 ' + wide(full) + '）：' + full); word(w, v);
  }
  const lines = (w, L, n, max, ph) => { if (!ok(Array.isArray(L) && L.length >= n && L.every(t => typeof t === 'string' && t.trim()) && new Set(L).size === L.length, w + ' 要至少 ' + n + ' 句、不重複：' + JSON.stringify(L))) return;
    for (const t of L) { ok(vars(t) === ph, w + ' 的 {x} 要是「' + (ph || '沒有') + '」：' + t); ok(wide(t.replace('{n}', '2,400')) <= max, w + ' 有一句太長（最多 ' + max + ' 個全形字）：' + t); word(w, t); } };
  for (const [k, q] of Object.entries(V16_LISTS)) lines('.ui.' + k, T[k], q[0], q[1], q[2]);
  const P = ((C.crowd || {}).passers || []).length, SS = T['ev.sell.say'];
  if (ok(Array.isArray(SS) && SS.length === 4 && P >= 4, '.ui.ev.sell.say 要四組（events.js 的四種人，crowd.passers 至少四位）')) SS.forEach((L, i) => lines('.ui.ev.sell.say[' + i + ']', L, 2, 20, ''));
  lines('.ui.ev.swap.say（四種人各一句）', T['ev.swap.say'], 4, 20, '');
  // 每一位會來的人：嗆聲三句（同一趟第幾次來換一句）、接挑戰一句、你按「先不打」他回一句
  const who = Object.keys(C.enemies || {}).filter(id => id !== 'man');
  for (const id of who) { lines('.taunt.' + id, (X.taunt || {})[id], 3, 22, ''); for (const g of ['upSay', 'staySay']) if (ok(typeof (X[g] || {})[id] === 'string' && X[g][id].trim(), '.' + g + '.' + id + ' 少了')) { ok(wide(X[g][id]) <= 18, '.' + g + '.' + id + ' 太長（最多 18 個全形字）：' + X[g][id]); word('.' + g + '.' + id, X[g][id]); } }
  for (const g of ['taunt', 'upSay', 'staySay']) for (const id of Object.keys(X[g] || {})) ok(who.includes(id), '.' + g + '：沒有這位客人 ' + id);
  // 寫死的事
  ok(String(T['wall.plate']) === 'PRIVATE' && String(T['wall.plate2']) === 'FEATURE', '.ui.wall.plate／plate2：牆上金色跟木色那兩塊牌子（點陣字只有大寫英文）');
  ok(T['ev.wash'] === (C.v15 && C.v15.ui && C.v15.ui.wash), '.ui.ev.wash 要跟打贏能拿的那一樣（v15.ui.wash）同一個名字：' + T['ev.wash']);
  ok(String(T['ev.call.a'] || '').includes('兩倍') === (V.call === 2) && String(T['ev.call.b'] || '').includes('兩倍') === (V.call === 2), '.ui.ev.call.a／b 寫的「兩倍」要跟 .ev.call 一樣：' + V.call);
  ok(String(T['ev.quiz.hear'] || '').includes('半價') === (V.quiz === 0.5) && String(T['ev.quiz.buy'] || '').includes('半價') === (V.quiz === 0.5), '.ui.ev.quiz 寫的「半價」要跟 .ev.quiz 一樣：' + V.quiz);
  ok(String(T['ev.ifCat'] || '').includes('零一二三四五'[(V.cat || []).length] || 'x'), '.ui.ev.ifCat 要寫對幾下（.ev.cat 有 ' + (V.cat || []).length + ' 下）：' + T['ev.ifCat']);
  // 程式要的字都在（查不到就回 ''＝畫面上空一塊）
  const need = (f, k, by) => ok(k in T || flat(X.ui, '').some(([q]) => q.startsWith(k + '.')), '.ui 少了程式要的字：' + f + ' ' + by + '「' + k + '」');
  const src = f => { try { return fs.readFileSync(path.join(LAB, f), 'utf8').replace(/^\s*(\/\/|\*).*$/gm, ''); } catch (_) { return ''; } };
  for (const [f, fn, pre] of [['pre.js', 'U', ''], ['ui.js', 'V16U', ''], ['settle.js', 'U16', ''], ['want.js', 'U16', ''], ['stalls.js', 'UA', 'ap.'], ['econ.js', 'W16', 'wall.']]) for (const m of src(f).matchAll(new RegExp('(?:^|[^\\w$])' + fn + "\\(([^()]*)", 'g'))) {
    const s0 = m[1].split(', {')[0].replace(/[=!]==? *'[^']*'/g, ''); for (const k of [...s0.matchAll(/'([a-zA-Z0-9]+)'/g)].map(x => x[1])) need(f, pre + k, fn + '()');
  }
  for (const m of src('events.js').matchAll(/(?:^|[^\w$])([TA])\('(\w+)'(?:, *'(\w+)')?/g)) need('events.js', 'ev.' + m[2] + (m[3] ? '.' + m[3] : ''), m[1] + '()');
  return bad;
}
// v17（dev/v17/SPEC.md）：六個互動＋十二種補給。每一條字：鍵:{x} 名單:最多幾個全形字（五種手機量過塞得下的寬度；新加的字要寫進這裡）。清單＝幾句、最長幾個字、要有哪個 {x}
const V17_KEYS = 'no::3 back::3 poor::3 pick::4 pickOne::4 bag::5 st:a,n:5 hp:n:4 cash:n:4 sup.tea.t::5 sup.tea.say::16 sup.tea.get:hp:4 sup.tea.pay:up:7 sup.tea.go::2 sup.tea.got::8 sup.tea.gotSub:up:13 sup.pocket.t::4 ' +
  'sup.pocket.say::20 sup.pocket.go:n:5 sup.pocket.got:x:10 sup.pocket.gotSub:fx:10 sup.sleeve.t::4 sup.sleeve.say::17 sup.sleeve.pick::8 sup.sleeve.get:n:7 sup.sleeve.pay::10 sup.sleeve.go::2 sup.sleeve.got::3 ' +
  'sup.sleeve.gotSub:album,n:30 sup.copy.t::7 sup.copy.say::19 sup.copy.pick::8 sup.copy.go:n:5 sup.copy.got::6 sup.copy.gotSub::8 sup.review.t::5 sup.review.say::25 ' +
  'sup.review.pick::6 sup.review.get0:n:10 sup.review.get:a,m,n:8 sup.review.pay::6 sup.review.go::3 sup.review.got::4 sup.review.gotSub:a,album,m:33 sup.reissue.t::4 sup.reissue.say::29 sup.reissue.pick::8 sup.reissue.get0:n:9 ' +
  'sup.reissue.get:m,n:9 sup.reissue.pay:hp:4 sup.reissue.go::4 sup.reissue.got::5 sup.reissue.gotSub:hp:14 sup.give.t::4 sup.give.say::17 sup.give.pick::6 sup.give.get:hp,max:10 sup.give.go::3 sup.give.got::4 ' +
  'sup.give.gotSub:album:29 sup.polish.t::4 sup.polish.say::24 sup.polish.pick::7 sup.polish.go::3 sup.polish.more::4 sup.polish.stop::4 sup.polish.now:n:5 sup.polish.got:n:6 ' +
  'sup.polish.gotSub:a,album,m:26 sup.polish.bust::4 sup.polish.bustSub:g:13 sup.polish.bustSub0:g:11 sup.rescue.t::4 sup.rescue.say::20 sup.rescue.pick::5 sup.rescue.go::3 sup.rescue.got::3 ' +
  'sup.rescue.gotSub:album:23 sup.poster.t::5 sup.poster.say::26 sup.poster.have:n:5 sup.poster.get0:n:10 sup.poster.get:a,n:9 sup.poster.pay::8 sup.poster.go::3 sup.poster.got::3 sup.poster.gotSub:a,n:15 sup.borrow.t::6 ' +
  'sup.borrow.say::19 sup.borrow.pay::8 sup.borrow.go::3 sup.borrow.got::3 sup.borrow.gotSub::14 sup.decor.t::6 sup.decor.say::30 sup.decor.pay:n:7 sup.decor.go::3 sup.decor.got:x:8 ' +
  'sup.decor.gotSub:fx:10 stay.cashSay::20 stay.sell.go:n:5 stay.sell.own::7 stay.sell.got::3 stay.tip.go::3 stay.tip.got::8 stay.tip.later::18 stay.wash.go::3 stay.wash.cash::2 stay.wash.got::5 stay.wash.gotSub::8 ' +
  'stay.wash.gotCash::3 stay.dare.hint:a:8 stay.dare.lose:n:7 stay.dare.win:a:10 stay.dare.winSub:album:21 stay.dare.tie:a:8 stay.dare.tieSub::7 stay.dare.bad:a:9 stay.dare.badSub:n:6 stay.dare.own::17 stay.dare.poor:n:12 ' +
  'stay.buy.pick::6 stay.buy.go:n:5 stay.buy.got::3 stay.buy.none::10 stay.buy.mine::13 stay.sign.pick::7 stay.sign.go::3 stay.sign.got::3 stay.sign.gotSub:album:23 stay.sign.none::7 tri.t::5 tri.say::31 tri.left:n,s:9 tri.look:a,n:8 ' +
  'tri.any:n:13 tri.go::1 tri.got::3 tri.none::18 tri.room::11 tri.done::14 lock.t::6 lock.say::26 lock.till::16 lock.no:i:4 lock.wait:i:6 lock.q::12 lock.bin:bin:8 lock.own::5 lock.digit:d:2 lock.got::3 lock.gotSub:album:22 cat.t::2 ' +
  'cat.can:n:5 cat.brush::2 cat.pet::2 cat.hard::4 cat.eat::3 cat.mad::13 cat.full::13 cat.gift::8 cat.take::2 cat.leave::3 cat.block::16 spin.t::7 spin.say::15 spin.lamp::2 spin.slow::4 spin.fast::4 spin.got::6 spin.gotSub::9 ' +
  'dj.t::7 dj.say::14 dj.none::10 pre.star:a,n:8 pre.pay::5 pre.lend::3 pre.no::5 pre.tip:album:22 held.dep::2 held.hold::4 held.say::8 fin::8 finS::3 duel.use::2 duel.used::3 duel.no::2 duel.lay:n,x:8 duel.back::14 duel.cat::11 ' +
  'duel.slv::9 settle.neon:n:6 settle.off:n:8 settle.sofa:n:7 settle.back:album:20 try.sec::9 try.sup::2 try.supSub::7 try.stay::4 try.staySub::5 try.lock::2 try.lockSub::5 try.tri::5 try.triSub::5 try.cat::2 try.catSub::4 ' +
  'try.spin::3 try.spinSub::6 try.dj::3 try.djSub::7';
const V17_LISTS = {"sup.polish.risk": [3, 5, ""], "pk.brush": [2, 7, "n"], "pk.adapter": [2, 9, ""], "pk.rewind": [2, 9, ""], "decor.sofa": [2, 10, "n"], "decor.lamp": [2, 9, "n"], "decor.neon": [2, 10, "n"], "stay.say.copycat": [2, 20, ""], "stay.say.label": [2, 18, ""], "stay.say.already": [2, 24, ""], "stay.say.critic": [2, 23, ""], "stay.say.needle": [2, 25, ""], "stay.say.skip": [2, 19, ""], "stay.say.buyer": [2, 22, ""], "stay.say.broke": [2, 26, ""], "stay.idle": [3, 14, ""], "cat.lv": [4, 4, ""], "dj.got": [5, 8, ""]};
const V17_LONG = {"album": "Selected Ambient Works Vol. II", "a": "經典", "x": "45 轉接頭", "n": "48", "m": "7", "s": "4", "hp": "4", "up": "3", "max": "1", "fx": "剛打完的那一手重來", "g": "VG+", "i": "3", "d": "8", "bin": "嘻哈 R&B", "sup.pocket.go.n": "1,000", "sup.copy.go.n": "4,000", "cash.n": "4,000", "stay.sell.go.n": "2,000", "stay.buy.go.n": "4,000", "cat.can.n": "100", "settle.neon.n": "300", "settle.off.n": "2,025", "decor.neon.n": "300"};
// v18（dev/v18/SPEC.md；匯出 v18Problems(C, E)）：C.v18 的形狀（engine v18Cfg 收得下）、十一種標籤的名字與說明（{x} 對得上數字）、三標籤配法、配件清單對得上 C.relics 與說明、真的開一趟看牆面與配件池
export function v18Problems(C, E) {
  const bad = [], ok = (c, m) => { if (!c) bad.push('v18' + m); return !!c; }, X = C.v18, U = ((C.v8 || {}).ui) || {}, len = s => [...String(s)].length;
  if (!ok(E && E.v18Cfg && E.v18Cfg(C), '：engine v18Cfg 不收（C.v18 的形狀不對）')) return bad;
  const K = E.TAG_KINDS.slice(3), T = Object.assign({}, C.v8.tag, X.tag), fill = (k, s) => String(s).replace(/\{(\w+)\}/g, (m, p) => { ok(Number.isInteger((T[k] || {})[p]), '：' + k + ' 的說明 {' + p + '} 沒有數字'); return T[k][p]; });
  for (const k of K) { ok(len(U.tag[k]) >= 2 && len(U.tag[k].replace(/ /g, '')) <= 4, '：標籤名 2–4 字：' + U.tag[k]); ok(typeof U.fx[k] === 'string' && len(fill(k, U.fx[k])) <= 32, '：' + k + ' 的說明要有、≤32 字：' + U.fx[k]); ok(X.tag.w[k] > 0, '：' + k + ' 抽不到'); }
  ok(new Set(E.TAG_KINDS.map(k => U.tag[k])).size === E.TAG_KINDS.length, '：標籤名不能重複');
  const G = new Set(X.wall.sets.flatMap(s => s.split('+'))); ok(new Set(X.wall.sets).size === X.wall.sets.length, '.wall.sets 不能重複');
  for (const k of G) if (k !== 'sign') ok(typeof U.fxGood[k] === 'string' && len(fill(k, U.fxGood[k])) <= 20 && !/少扣 1|兩級|變舊|不能|剩一半|沒作用/.test(U.fxGood[k]), '：' + k + '（三個標籤那種）只寫好處、≤20 字：' + U.fxGood[k]);
  for (const id of X.gear.off.concat(X.gear.add)) ok(C.relics[id], '.gear：沒有這件 ' + id);
  for (const id of Object.keys(C.relics)) ok(!!C.relics[id].v18 === X.gear.add.includes(id), '.gear.add 要剛好是帶 v18 的那幾件：' + id);
  for (const id of X.gear.add) ok(C.relics[id].fx && C.shop12.gear[id] && len(C.shop12.gear[id]) <= 26, '：' + id + ' 要有 fx 與 shop12.gear 那句（≤26）');
  const run = E.newRun(C, { seed: 'v18', runNo: 2 }); if (ok(run.v18 && run.wall16, '：真的開一趟要有 run.v18 與牆')) {
    const W = E.wallOf(run), r = W.list.filter(x => x.reg); ok(W.list.length === C.v16.wall.n && r.length === X.wall.k, '：牆上要 ' + X.wall.k + ' 張一般唱片：' + r.length); ok(new Set(r.map(x => x.tag)).size === r.length, '：三個標籤的配法不重複'); ok(W.list.every(x => x.reg ? x.price === X.wall.price : x.price === C.v16.wall.price), '：價錢');
    ok(!run.shop.relics.some(id => X.gear.off.includes(id)), '：櫃檯不能有收掉的配件');
  }
  return bad;
}
export function v17Problems(C, E) {
  const bad = [], ok = (cond, msg) => { if (!cond) bad.push('v17' + msg); return !!cond; }, obj = x => !!x && typeof x === 'object' && !Array.isArray(x), X = C.v17;
  const PARTS = ['sup', 'spin', 'dj', 'stay', 'tri', 'lock', 'cat', 'late'], int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, h100 = (x, lo, hi) => int(x, lo, hi) && x % 100 === 0, r01 = x => typeof x === 'number' && x >= 0 && x <= 1;
  if (!ok(obj(X) && PARTS.every(k => obj(X[k])) && obj(X.ui), '：C.v17 要有 ' + PARTS.join('／') + '／ui')) return bad;
  ok(typeof X.on === 'boolean' && C.v17Tag === '新', '.on 要是布林、C.v17Tag 要是「新」');
  for (const k of Object.keys(X)) ok(['on', 'ui'].concat(PARTS).includes(k), '：不認得的一組 ' + k);
  // ---- 數字：每一種補給都要有好處也要有代價（店主 2026-12-26「很多做要付出代價 不只錢 可能還有別的代價」） ----
  const N = X.sup, SK = (E && E.SUP_K) || [], EVK = (E && E.EV_K) || [];
  ok(int(N.from, 2, 20) && int(N.n, 1, 3) && int(N.gap, 0, SK.length - 4) && r01(N.two), '.sup 的 from（2 起：第 1 位之前還沒打過）／n（1–3）／gap（最多 ' + (SK.length - 4) + '：不然抽不到）／two（0–1）');
  ok(Array.isArray(N.lead) && N.lead.length > 0 && N.lead.every(k => EVK.includes(k)) && new Set(N.lead).size === N.lead.length, '.sup.lead（第一趟頭幾位的「！」）要是引擎認得的、不重複：' + N.lead);
  ok(Array.isArray(N.first) && N.first.length > 0 && N.first.every(L => Array.isArray(L) && L.length >= 1 && L.length <= N.n && L.every(k => SK.includes(k))) && new Set(N.first.flat()).size === N.first.flat().length, '.sup.first（第一趟頭幾位的補給）要是引擎認得的、不重複、一次不超過 n 樣：' + JSON.stringify(N.first));
  ok(int(N.tea.hp, 1, 10) && int(N.tea.up, 1, N.tea.hp), '.sup.tea：你 +hp（1–10）、他 +up（至少 1，不能比你多）：' + JSON.stringify(N.tea));
  ok(h100(N.pocket.price, 100, 3000) && int(N.pocket.brush, 1, 4), '.sup.pocket：price 整百、brush 1–4：' + JSON.stringify(N.pocket));
  ok(int(N.sleeve.n, 1, 9), '.sup.sleeve.n（擋幾次）1–9：' + N.sleeve.n);
  ok(int(N.review.star, 1, 2) && int(N.reissue.star, 0, 2) && int(N.reissue.hp, 1, 8), '.sup.review.star 1–2、reissue.star 0–2、reissue.hp（代價）1–8');
  ok(int(N.give.max, 0, 3) && int(N.give.hp, 0, 5) && N.give.max + N.give.hp > 0, '.sup.give：上限 +max、聲望 +hp，至少有一樣：' + JSON.stringify(N.give));
  ok(int(N.polish.star, 1, 2) && Array.isArray(N.polish.bust) && int(N.polish.bust.length, 1, (X.ui.sup.polish || {}).risk?.length || 0) && N.polish.bust.every(r01) && N.polish.bust[0] === 0 && N.polish.bust.every((p, i, a) => !i || p > a[i - 1]), '.sup.polish.bust（第幾次拋過頭的機會）第一次要是 0、越後面越高、每一次都要有一句 ui.sup.polish.risk：' + JSON.stringify(N.polish));
  ok(C.cond && int(N.rescue.h, 1, ((C.cond.num15 || {}).caps || []).slice(-1)[0]), '.sup.rescue.h（修好還能放幾次）1–洗到最後那一級：' + N.rescue.h);
  ok(int(N.poster.star, 1, 3) && N.poster.pay > 0 && N.poster.pay < 1, '.sup.poster：star 1–3、pay（贏了錢剩幾成）要小於 1（不然沒有代價）：' + JSON.stringify(N.poster));
  ok(int(N.decor.max, 1, 5) && int(N.decor.lamp, 1, 3) && int(N.decor.sofa, 1, 3) && h100(N.decor.neon, 100, 1500), '.sup.decor：max（代價）1–5、lamp 1–3、sofa 1–3、neon 整百：' + JSON.stringify(N.decor));
  ok(X.spin.pay.length === 3 && X.spin.pay.every((p, i, a) => p > 0 && p <= 3 && (!i || p < a[i - 1])) && X.spin.at.length === 2 && X.spin.at[0] < X.spin.at[1] && int(X.spin.at[0], 3, 30) && int(X.spin.at[1], 5, 60), '.spin：越快越多、最慢也有：' + JSON.stringify(X.spin));
  ok(X.dj.pay.length === 5 && X.dj.pay[0] === 0 && X.dj.pay.every((p, i, a) => p <= 3 && (!i || p > a[i - 1])) && int(X.dj.max, 4, 5), '.dj.pay（幾位滿意＝平常的幾倍）要從 0 開始越來越多、max 要 4–5：' + JSON.stringify(X.dj));
  ok(X.stay.half > 0 && X.stay.half < 1 && int(X.stay.buy, 2, 4) && r01(X.stay.keep) && X.stay.keep > 1 / 3 && int(X.stay.lose, 1, 5), '.stay：half 打幾折、buy 幾倍、keep 他照舊出的機會（要比亂猜高）、lose 輸了少幾點：' + JSON.stringify(X.stay));
  ok(int(X.tri.from, 1, 5) && int(X.tri.to, X.tri.from, 5), '.tri.from／to（幾星的收）最多收到 5 星（換到 6 星）：' + JSON.stringify(X.tri));
  ok(int(X.lock.from, 1, 6) && int(X.lock.fromNew, X.lock.from, 6) && int(X.lock.rest, 0, 10) && h100(X.lock.paid, 100, ((C.v16 || {}).wall || {}).price || 1e9), '.lock：from／fromNew 第幾輪起、rest 隔幾輪、paid（當成花多少錢買的）不能比牆上的貴：' + JSON.stringify(X.lock));
  ok(h100(X.cat.can, 0, 1000) && int(X.cat.up, 1, 10) && X.cat.lv.length === 3 && int(X.cat.lv[0], 1, 99) && int(X.cat.lv[1], X.cat.lv[0] + 1, 99) && X.cat.lv[2] === 100, '.cat：罐罐整百、每照顧一下多熟 1–10、三級由小到大而且最後一級是 100：' + JSON.stringify(X.cat));
  ok(int(X.late.from, 6, 60) && int(X.late.hp, 0, 6) && int(X.late.hpEvery, 3, 10) && int(X.late.atk, 0, 2) && int(X.late.atkEvery, 3, 10), '.late（走得遠的客人也變強）要慢慢加：' + JSON.stringify(X.late));
  // ---- 引擎收不收：真的開一趟，八塊都在、十二種都擺得出來 ----
  if (X.on && E && E.v17On && E.newRun) {
    const run = E.newRun(C, { seedKey: 'v17-check', runNo: 2, ace: 'hall', prologue: false }); if (E.canBargainPick(run)) E.choose(run, C, E.bargainPolicy(run, C));
    if (ok(E.v17On(run) && PARTS.every(k => E.v17Has(run, k)), '：引擎開一趟沒有把八塊都帶進去（engine V17_OK 不收現在的數字）：' + JSON.stringify(Object.keys(run.v17 || {})))) {
      const more = Object.keys(C.cards).filter(id => !C.cards[id].tier && E.rarity(C.cards[id]) === 'rare' && !run.bag.includes(id)).slice(0, 8);
      for (const id of more) { run.bag.push(id); run.cond.c[id] = { h: 6, w: 0 }; } run.money = 30000; run.hp = run.maxHp - 6; const lost = Object.keys(C.cards).find(id => !C.cards[id].tier && !run.bag.includes(id) && E.rarity(C.cards[id]) === 'rare'); run.cond.lost.push({ id: lost, pos: 1, pk: 4, pw: 8 });
      for (const k of SK) { const r2 = JSON.parse(JSON.stringify(run)); ok(E.supPut(r2, C, k) === 1 && E.supOf(r2, C)[0].k === k, '：補給「' + k + '」擺不出來'); }
      for (const k of ['spin', 'dj']) { const r2 = JSON.parse(JSON.stringify(run)); ok(E.evPut(r2, C, [k], 'check') === 1 && E.evOf(r2, C)[0].k === k, '：店裡的小事「' + k + '」做不出來'); }
      const yrs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => Object.values(C.cards).filter(c => (c.year | 0) % 10 === d && c.year > 0).length < 20); ok(!yrs.length || Object.keys(C.cards).length < 1000, '：櫃子的提示：年份最後一個數字是 ' + yrs + ' 的唱片太少，會翻不到');
    }
  }
  // ---- 字 ----
  const flat = (o, p) => Object.entries(o).flatMap(([k, v]) => obj(v) ? flat(v, p + k + '.') : [[p + k, v]]), vars = t => [...new Set([...String(t).matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join();
  const wide = t => [...t].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? 0.5 : 1), 0), T = Object.fromEntries(flat(X.ui, '')), full = (k, v) => v.replace(/\{(\w+)\}/g, (m, x) => V17_LONG[k + '.' + x] || V17_LONG[x] || m);
  const want = Object.fromEntries(V17_KEYS.split(' ').map(x => { const m = /^(.+?):([\w,]*):([\d.]+)$/.exec(x); return [m[1], { ph: m[2], max: +m[3] }]; }));
  const NO = /[―—]|戰力|戰利品|發動|打倒|命中|寶箱|手牌|牌組|包包|遺物|派對|心聲|反咬|安可|氣勢|輾壓|賭注|相生|割捨|霸權|點播|那張|櫃台|全套|聽膩|耐聽|近全新|\d+ ?%/;
  const word = (w, v) => { ok(!NO.test(v), w + '：用詞不對（' + (NO.exec(v) || [''])[0] + '）：' + v); ok(!/\$\s*\d/.test(v), w + '：錢不要寫死，用 {n} 帶：' + v); };
  for (const k of Object.keys(T)) ok(k in want || k in V17_LISTS, '.ui：不認得的鍵 ' + k + '（新加的字要寫進 tools/check-content.mjs 的 V17_KEYS／V17_LISTS）');
  for (const [k, q] of Object.entries(want)) {
    const v = T[k], w = '.ui.' + k; if (!ok(typeof v === 'string' && !!v.trim(), w + ' 少了或是空的')) continue;
    ok(vars(v) === q.ph, w + ' 的 {x} 要是「' + (q.ph || '沒有') + '」，現在「' + (vars(v) || '沒有') + '」：' + v);
    ok(wide(full(k, v)) <= q.max, w + ' 太長（最多 ' + q.max + ' 個全形字，現在 ' + wide(full(k, v)) + '）：' + full(k, v)); word(w, v);
  }
  for (const [k, [n, max, ph]] of Object.entries(V17_LISTS)) {
    const L = T[k], w = '.ui.' + k; if (!ok(Array.isArray(L) && L.length >= n && L.every(t => typeof t === 'string' && t.trim()) && new Set(L).size === L.length, w + ' 要 ' + n + ' 句、不重複：' + JSON.stringify(L))) continue;
    ok(vars(L.join('')) === ph, w + ' 的 {x} 要是「' + (ph || '沒有') + '」：' + L.join('／')); for (const t of L) { ok(wide(full(k, t)) <= max, w + ' 有一句太長（最多 ' + max + ' 個全形字）：' + t); word(w, t); }
  }
  // 每一位會留下來的人都要有話說；不會留下來的（男子、傳說藏家）不用
  const who = Object.keys(C.enemies || {}).filter(id => id !== 'man' && !C.enemies[id].boss), SAY = obj(X.ui.stay) && obj(X.ui.stay.say) ? X.ui.stay.say : {}; ok(who.every(id => id in SAY && (!E || !E.STAY_K || E.STAY_K[id])) && Object.keys(SAY).every(id => who.includes(id)), '.ui.stay.say 要剛好是會留下來的那幾位：' + who.filter(id => !(id in SAY)));
  for (const k of SK) ok(obj((X.ui.sup || {})[k]), '.ui.sup 少了「' + k + '」'); for (const k of (E && E.PK_K) || []) ok(k in (X.ui.pk || {}), '.ui.pk 少了 ' + k); for (const k of (E && E.DECOR_K) || []) ok(k in (X.ui.decor || {}), '.ui.decor 少了 ' + k);
  // 寫死的字要跟數字一樣
  const has = (k, s, on) => ok(String(T[k] || '').includes(s) === !!on, '.ui.' + k + ' 寫的「' + s + '」要跟數字一樣：' + T[k]);
  has('sup.poster.pay', '剩一半', N.poster.pay === 0.5); has('pre.pay', '剩一半', N.poster.pay === 0.5); has('sup.polish.say', '+1 星', N.polish.star === 1); has('sup.sleeve.pay', '一級', true);
  for (const id of who.filter(x => (E && E.STAY_K ? E.STAY_K[x] : '') === 'sell')) ok((SAY[id] || []).every(t => t.includes('半價')) === (X.stay.half === 0.5), '.ui.stay.say.' + id + ' 寫的「半價」要跟 .stay.half 一樣'); for (const id of who.filter(x => (E && E.STAY_K ? E.STAY_K[x] : '') === 'buy')) ok((SAY[id] || []).every(t => t.includes('兩倍')) === (X.stay.buy === 2), '.ui.stay.say.' + id + ' 寫的「兩倍」要跟 .stay.buy 一樣');
  has('tri.say', '多 1 星', true); has('lock.say', '三個數字', true); ok((T['dj.got'] || []).length === X.dj.pay.length, '.ui.dj.got 要跟 .dj.pay 一樣多句'); ok((T['cat.lv'] || []).length === X.cat.lv.length + 1, '.ui.cat.lv 要比 .cat.lv 多一個（還不熟）');
  return bad;
}
export function v15Problems(C, E) {
  const bad = [], ok = (cond, msg) => { if (!cond) bad.push('v15' + msg); return !!cond; }, obj = x => !!x && typeof x === 'object' && !Array.isArray(x), X = C.v15;
  if (!ok(obj(X) && obj(X.want) && obj(X.ui), '：C.v15 要有 want／ui')) return bad;
  ok(typeof X.on === 'boolean' && C.v15Tag === '新', '.on 要是布林、C.v15Tag 要是「新」');
  for (const k of Object.keys(X)) ok(['on', 'want', 'ui'].includes(k), '：不認得的一組 ' + k);
  // 數字
  const W = X.want, int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, per = ((C.trial || {}).classes || []).length || 5;
  ok(Object.keys(W).sort().join() === 'allFrom,cash,cashMax,cashUp,chain,gearFrom,poor,tagFrom', '.want 要剛好是 cash cashUp cashMax poor tagFrom gearFrom chain allFrom（engine wantRoll 讀這八個）：' + Object.keys(W));
  ok(int(W.cash, 100, 1500) && W.cash % 100 === 0, '.want.cash（多給多少）要是 100–1500、整百：' + W.cash);          // 打贏一位 $1,500：多給的不能比打贏的錢還多
  ok(int(W.cashUp, 100, 1500) && W.cashUp % 100 === 0 && int(W.cashMax, W.cash, 5000) && W.cashMax % 100 === 0, '.want.cashUp／cashMax（每一輪再多多少、最多）要整百、cashMax 至少跟 cash 一樣多、最多 5000：' + W.cashUp + '／' + W.cashMax);
  ok(int(W.allFrom, 2, 10), '.want.allFrom（第幾輪起「免費洗一張」變「全部洗好」）要是 2–10：' + W.allFrom);
  ok(int(W.poor, W.cash, 5000), '.want.poor（身上不到多少才出「多給」）要是整數、至少跟 cash 一樣多：' + W.poor);
  ok(int(W.tagFrom, per + 1, 30), '.want.tagFrom（第幾位起會出「有一張帶籤」）要在第 2 輪以後（第 1 輪一次只多一件新東西）：' + W.tagFrom);
  ok(int(W.gearFrom, 2, 10), '.want.gearFrom（第幾輪起達人那一位固定是有條件的配件）要是 2–10：' + W.gearFrom);
  ok(int(W.chain, 2, 5), '.want.chain（連剋幾次）要是 2–5：' + W.chain);
  // 引擎收不收：真的開一趟，看它抽得出來
  if (X.on && E && E.v15Live && E.newRun && E.wantOf) {
    const r = E.newRun(C, { seedKey: 'v15-check', runNo: 2, ace: 'hall', prologue: false }), w = E.wantOf(r, C);
    if (E.v15Live(C)) ok(obj(r.v15) && JSON.stringify(r.v15.want) === JSON.stringify(W) && w && w.pos === 1 && V15_L.includes((w.l || {}).k) && V15_R.includes((w.r || {}).k), '：引擎開一趟抽不出這一位的兩樣（newRun → run.v15、run.want15）：' + JSON.stringify(w));
    else ok(false, '.on 是 true，可是引擎說新開的一趟不會有（v15Live：整包輪流要開著）');
  }
  // 字：都在、{x} 對、塞得下
  const flat = (o, p) => Object.entries(o).flatMap(([k, v]) => obj(v) ? flat(v, p + k + '.') : [[p + k, v]]), vars = t => [...new Set([...String(t).matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join();
  const wide = t => [...t].reduce((n, ch) => n + (/[\x20-\x7e]/.test(ch) ? 0.5 : 1), 0), T = Object.fromEntries(flat(X.ui, ''));
  const want = Object.fromEntries(V15_KEYS.split(' ').map(x => { const m = /^(.+?)(\?)?:([\w,]*):([\d.]+)$/.exec(x); return [m[1], { opt: !!m[2], ph: m[3], max: +m[4] }]; })), long = Object.assign({}, V15_LONG);
  for (const e of Object.values(C.enemies || {})) if (e && typeof e.name === 'string' && wide(e.name) > wide(long.name)) long.name = e.name;      // 新客人名字更長＝照最長的量
  for (const [k, v] of Object.entries(T)) ok(k in want, '.ui：不認得的鍵 ' + k + '（新加的字要寫進 tools/check-content.mjs 的 V15_KEYS：' + k + ':' + vars(v) + ':最多幾個字）');
  for (const [k, q] of Object.entries(want)) {
    const v = T[k], w = '.ui.' + k; if (v === undefined && q.opt) continue;
    if (!ok(typeof v === 'string' && !!v.trim(), w + ' 少了或是空的')) continue;
    ok(vars(v) === q.ph, w + ' 的 {x} 要是「' + (q.ph || '沒有') + '」，現在「' + (vars(v) || '沒有') + '」：' + v);
    const full = v.replace(/\{(\w+)\}/g, (m, x) => long[k + '.' + x] || long[x] || m);
    ok(wide(full) <= q.max, w + ' 太長（最多 ' + q.max + ' 個全形字，現在 ' + wide(full) + '）：' + full);
    ok(!/\$\s*\d/.test(v), w + '：錢不要寫死，用 {n} 帶（want.cash、片況的 price）：' + v);
    ok(!/[―—]|戰力|戰利品|發動|打倒|命中|寶箱|手牌|牌組|包包|遺物|還(能|可以|剩|夠)[^，。]*[次格場]|聽膩|耐聽|近全新/.test(v), w + '：用詞不對：' + v);
  }
  for (const k of [...V15_L, ...V15_R]) ok(typeof T[k] === 'string' && (k === 'gear' ? T.gearClean && T.gearChain : T[k + 'Sub']), '.ui：引擎會抽到「' + k + '」，要有名字跟小字（' + k + '、' + (k === 'gear' ? 'gearClean、gearChain' : k + 'Sub') + '）');
  // 寫死的事
  const CN = '零一二三四五六七八九', N5 = (C.cond || {}).num15 || {}, noisy = (N5.grades || []).find(g => g.star > 0) || {}, has = (k, x, why) => ok(String(T[k] || '').includes(x), '.ui.' + k + ' 要寫「' + x + '」（' + why + '）：' + T[k]);
  ok(T.num === CN, '.ui.num 要剛好是 0–9 的中文（' + CN + '）：' + T.num);
  has('gearChain', '連剋', 'want.chain'); has('gearChain', CN[W.chain] + '次', 'want.chain 是 ' + W.chain); has('w.chain', CN[W.chain] + '次', '跟配件那個條件同一個數字（want.chain）');
  if ((N5.grades || []).length) has('freshSub', N5.grades[0].k, '三張都從最好的那一級開始（cond.num15.grades 第一級）');
  if (N5.fresh > 0) has('washedSub', '多 ' + N5.fresh + ' 星', 'cond.num15.fresh'); if (noisy.star > 0) has('noisySub', '少 ' + noisy.star + ' 星', 'cond.num15.grades 的 star');
  has('moreSub', CN[(((C.waveC || {}).loot || {}).n || 3) + 1] + '張', '打贏拿的那一列幾張（waveC.loot.n）＋ 1');
  // 程式要的字都在、{x} 都有給：查不到就回 ''＝畫面上空一塊，看不出來。整支只用這一套字的（settle.js、want.js、endpage.js）查 U('x')；其他檔查 v15.ui.x 與取這一套字的那支函式
  const seen = (f, k, line) => ok(typeof T[k] === 'string', '.ui 少了程式要的字：' + f + ' ' + line + '「' + k + '」');
  for (const f of ['settle.js', 'want.js', 'endpage.js', 'ui.js', 'duel.js', 'loot.js', 'stalls.js', 'cond.js', 'tutorial.js', 'cardinfo.js', 'econ.js']) {
    let src = ''; try { src = fs.readFileSync(path.join(LAB, f), 'utf8'); } catch (_) { continue; }
    src = src.replace(/^\s*(\/\/|\*).*$/gm, '');
    for (const m of src.matchAll(/v15\.ui\.(\w+)(?:\.(\w+))?/g)) if (!['length', 'split', 'replace'].includes(m[1])) seen(f, obj(X.ui[m[1]]) && m[2] ? m[1] + '.' + m[2] : obj(X.ui[m[1]]) ? Object.keys(X.ui[m[1]]).map(x => m[1] + '.' + x)[0] : m[1], 'v15.ui.');
    const fn = ['settle.js', 'want.js', 'endpage.js'].includes(f) ? ['U'] : [...src.matchAll(/(?:function (\w+)\(|(?:var|const|let) (\w+) = (?:function ?\(|\(?\w+(?:, ?\w+)*\)? =>))[^\n]*v15[^\n]{0,40}\.ui\b/g)].map(m => m[1] || m[2]);
    for (const name of new Set(fn)) for (const m of src.matchAll(new RegExp('(?:^|[^\\w.$])' + name.replace('$', '\\$') + "\\(((?:[^()',{]|'[^']*'|\\([^()]*\\))*)(?:, *\\{([^}]*)\\})?", 'g'))) {
      const ks = [...m[1].replace(/[=!]==? *'[^']*'/g, '').matchAll(/'([\w.]+)'/g)].map(x => x[1]); if (/' *\+|\+ *'/.test(m[1])) continue;      // 接字串拼出來的鍵不查
      for (const k of ks) { if (!seen(f, k, name + '()')) continue; const got = m[2] == null ? null : [...m[2].matchAll(/(?:^|,)\s*(\w+)\s*:/g)].map(x => x[1]); if (got) for (const v of vars(T[k]).split(',').filter(Boolean)) ok(got.includes(v), '.ui.' + k + ' 的 {' + v + '} 沒有給：' + f + ' ' + m[0].trim().slice(0, 80)); else if (vars(T[k]) && /\)$/.test(src.slice(m.index, m.index + m[0].length + 1))) ok(false, '.ui.' + k + ' 有 {' + vars(T[k]) + '}，' + f + ' 叫的時候沒有給：' + m[0].trim().slice(0, 80)); }
    }
  }
  return bad;
}
// v12 流程的字（C.flow.ui：輸了三選一、結算、帶走一張、開張三句…）與序章面板的字（C.v9.ace.ui.p）：同一種查法——每一條都在、一條不多、{x} 一個不多一個不少。
//   新加的字要寫進這裡（{代號} 接在冒號後面、照字母排）。畫面有沒有漏代入（真的印出 {n}）另外由 tests/e2e-v12-s.mjs 看
const UI12_KEYS = {
  'flow.ui': 'retry.shop retry.shopPlea retry.end retry.shopSub:hp retry.endSub retry.endAsk record againSay againSub againCur nextAgain:n,name retryLeft:n retrySpare:n retryPlea:n retryNone ' +
    'end.lose:a,n,s end.loseAce:a,n,s end.same:a,n,p,s end.gap:a,n,p,s end.other:n end.left:hp end.betterIt:a,album end.better:a,album end.starIt:a,album end.star:a,album end.tieIt:a,album end.tie:a,album ' +
    'end.by:name end.byHp:n,name end.flip:k end.reached end.streak end.taken end.tonight end.most end.mostN:n end.mostW:n end.best end.bestT:e,p end.bestN:n end.bestRead:n end.bestUp:e,n,p end.last end.wornOne:album end.wornN:k end.wearFirst ' +
    'keepSub keepWarn keepStar keepBuy keepDone keepOk nextBring seven:n eliteRelic flat cpShort:n cpInfo retryInfo retryUsed cpToast:n bossSay:n sellSay profSay:name ' +
    'tal.what tal.favHow:n tal.pick:n tal.pickFav:n fastTip encOld',
  'v9.ace.ui.p': 'tag guessWas:t aceDoes.heal:n aceTo:a,b aceInfo:album levelSub.atk:n levelSub.def:n levelSub.hp:n levelFirst saleHint saleMax gearAuto gearBack:name lootTitle lootUp lootNote'
};
export function ui12Problems(C) {
  const bad = [], obj = x => !!x && typeof x === 'object' && !Array.isArray(x), flat = (o, p) => Object.entries(o).flatMap(([k, v]) => obj(v) ? flat(v, p + k + '.') : [[p + k, v]]);
  for (const [path, list] of Object.entries(UI12_KEYS)) {
    const o = path.split('.').reduce((x, k) => x && x[k], C); if (!obj(o)) { bad.push(path + ' 要是物件'); continue; }
    const want = Object.fromEntries(list.split(' ').map(x => { const [k, v] = x.split(':'); return [k, v || '']; })), got = Object.fromEntries(flat(o, ''));
    for (const k of Object.keys(got)) if (!(k in want)) bad.push(path + '：不認得的鍵 ' + k + '（新加的字要寫進 UI12_KEYS）');
    for (const [k, ph] of Object.entries(want)) {
      const v = got[k]; if (typeof v !== 'string' || !v.trim()) { bad.push(path + '.' + k + ' 少了或是空的'); continue; }
      const has = [...new Set([...v.matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join(',');
      if (has !== ph) bad.push(path + '.' + k + ' 的 {x} 要是「' + (ph || '沒有') + '」，現在「' + (has || '沒有') + '」');
    }
  }
  return bad;
}
// v10 王牌融進牌桌（C.v9.ace；規格 dev/v10/SPEC.md、三十張 dev/v10/LIST-30.md）：每派十張、第一張＝C.aces 那張；每一張（＋keep）的能力只准名單上那幾種、字數、字裡的數字跟 params 一樣、都有一句故事；
//   翻面一條規則六張一樣；教學第 6 手三派各一套（老闆送的四張之一、照最高的屬性出、真的剋得中、扣完他剛好倒）；畫面字的鍵齊、格子放得下
const ACE10_KEYS = ['on', 'list', 'keep', 'cutin', 'cutSrc', 'give', 'first', 'openAt', 'abil', 'flip', 'grow', 'story', 'notes', 'tut', 'ui'], ACE10_OPS = ['heal', 'resay', 'theirStar', 'deckCut', 'reveal', 'guard', 'tieHit', 'fetch', 'duo', 'crit', 'eOne',
  'boom', 'streak', 'stand', 'revenge', 'loan', 'capIn', 'regen', 'steal', 'guest', 'improv', 'ghost', 'rev', 'aged', 'smash', 'sweep', 'mark', 'shut', 'bet', 'rest'];
const ACE10_N = 10;   // 每派幾張（店主 2026-12-30「這10張定案」）
export function ace10Problems(C, E) {
  const bad = [], w0 = 'v9.ace', obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const ok = (cond, msg) => { if (!cond) bad.push(w0 + msg); return !!cond; };
  const A = C.v9 && C.v9.ace; if (A == null) return bad;
  if (!ok(obj(A), ' 要是物件')) return bad;
  for (const k of Object.keys(A)) ok(ACE10_KEYS.includes(k), '：不認得的鍵 ' + k + '（只准 ' + ACE10_KEYS.join(' ') + '）');
  ok(typeof A.on === 'boolean', '.on 要是布林');
  ok(typeof A.give === 'boolean', '.give 要是布林（打贏傳說藏家送一張名盤）');
  ok(obj(A.first) && Object.keys(A.first).sort().join() === TIERS.slice().sort().join() && TIERS.every(t => ((A.list || {})[t] || []).indexOf(A.first[t]) > 0), '.first：每派一張、在那一派的名單裡、不是第 1 張（第一次送的固定這一張）');
  ok(A.openAt == null || (Number.isInteger(A.openAt) && A.openAt >= 1), '.openAt 要是第幾位（正整數）或不寫');
  const CARDS = C.cards || {}, TR = C.apexTrial || {}, all = [], L = A.list || {}, OPS = E.APEX_OPS || {}, trialOf = id => TIERS.map(t => (TR[t] || []).find(x => x && x.card === id)).find(Boolean) || null;
  const known = id => !!trialOf(id) || !!((A.abil || {})[id] && (CARDS[id] || {}).tier);   // 三十張裡後來的 18 張只在這裡（不在 C.apexTrial 舊名單）
  for (const t of TIERS) {
    if (!ok(Array.isArray(L[t]) && L[t].length === ACE10_N, '.list.' + t + '：每派 ' + ACE10_N + ' 張')) continue;
    ok(L[t][0] === C.aces[t], '.list.' + t + '[0] 要是 C.aces.' + t + '（老闆在開場送的那一張＝之後帶著的那一張；店主「教學送的後來也沒有出現在遊戲裡」）');
    L[t].forEach(id => { ok((CARDS[id] || {}).tier === t && known(id), '.list.' + t + '：' + id + ' 要是這一派的名盤（cards.js 的 tier）、在 .abil 裡有能力'); ok(!all.includes(id), '.list：' + id + ' 重複'); all.push(id); });
  }
  const KEEP = A.keep || []; ok(Array.isArray(KEEP) && KEEP.every(id => trialOf(id) && !all.includes(id)), '.keep：退出名單、舊存檔照樣能用的（要在 C.apexTrial、不在 list）');
  TIERS.forEach(t => ((C.assist || {}).list || {})[t].forEach(id => ok(all.includes(id) || KEEP.includes(id), '：' + id + ' 在 C.assist.list、不在這裡的 list／keep（舊存檔會少一張）')));
  const AB = A.abil || {}; ok(JSON.stringify(Object.keys(AB).sort()) === JSON.stringify(all.concat(KEEP).sort()), '.abil 要剛好是 list＋keep 那幾張');
  const ids = new Set(), used = new Set();
  if (A.cutin !== undefined) {   // 發動時演「甩出唱片」：每張名盤的名字每個字都要在 cutin.js 的字型名單裡（少一個字就整句退回粗體）
    const F = new Set([...((/NAMES = new Set\(\[\.\.\.`([^`]+)`/.exec(fs.readFileSync(path.join(LAB, 'cutin.js'), 'utf8')) || [])[1] || '')]);
    if (ok(typeof A.cutin === 'boolean', '.cutin：true／false')) for (const y of Object.values(AB)) { ok([...y.name].every(c => c === ' ' || F.has(c)), '.cutin：「' + y.name + '」有字不在 fonts/dela-names.woff2，要重做字型子集'); }
    ok(A.cutSrc === undefined || (Array.isArray(A.cutSrc) && A.cutSrc.every(t => TIERS.includes(t))), '.cutSrc：要是派別的陣列');
    for (const t of A.cutSrc || []) for (const id of L[t] || []) { const s = (AB[id] || {}).cut || (AB[id] || {}).src; ok(!s || [...s].every(c => c === ' ' || c === '|' || F.has(c)), '.cutSrc：「' + s + '」有字不在 fonts/dela-names.woff2'); }
  }
  for (const [card, x] of Object.entries(AB)) {
    const w = '.abil［' + card + '］', e = trialOf(card);
    if (!ok(obj(x), w + '：不是物件')) continue;
    ok(/^[a-z0-9-]+$/.test(x.id || '') && !ids.has(x.id), w + '：能力 id 要英數短橫線、不重複：' + x.id); ids.add(x.id);
    ok(typeof x.name === 'string' && x.name && clen(x.name.replace(/[ -~]{2}/g, '字')) <= 8, w + '：name ≤8 字（英文兩個字母算一個字）：' + x.name); ok(typeof x.text === 'string' && x.text && clen(x.text) <= 25, w + '：text ≤25 字：' + x.text);
    ok(x.src === undefined || (typeof x.src === 'string' && x.src && x.src !== x.name && clen(x.src) <= 40 && !/[〈〉]/.test(x.src)), w + '：src（歌名原文）≤40 字、不能跟名字一樣、不用自己加〈〉：' + x.src);
    ok(x.cut === undefined || (typeof x.cut === 'string' && x.src && x.cut.split('|').every(s => s && clen(s) <= 20 && x.src.includes(s))), w + '：cut（大字另外寫法，「|」斷行）每一行都要是 src 裡的字：' + x.cut);
    ok(x.song === undefined || (x.song === true && !x.src), w + '：song（名字本身就是歌名）只能寫 true，而且不能跟 src 一起寫'); ok(x.play === undefined || (/^https:\/\/audio-ssl\.itunes\.apple\.com\/.+\.m4a$/.test(x.play) && (x.src || x.song)), w + '：play（那首歌的試聽）要是 Apple 試聽網址、要有歌名'); ok(x.yt === undefined || (/^[\w-]{11}$/.test(x.yt.id) && Number.isInteger(x.yt.at) && x.yt.at >= 0 && !x.play && (CARDS[card] || {}).yt === x.yt), w + '：yt（YouTube 影片）要有 11 碼的 id、整數秒 at，不能跟 play 一起寫'); ok(x.play === undefined || (CARDS[card] || {}).previewUrl === x.play, w + '：這張名盤的試聽要跟名曲同一首（content.js aceSongs）');
    ok(!Object.entries(AB).some(([c2, y]) => c2 !== card && y.name === x.name), w + '：名字跟別張一樣：' + x.name);
    ok(typeof x.short === 'string' && x.short && clen(x.short.replace(/ /g, '')) <= 5, w + '：short ≤5 字（名盤格下緣一行；360 寬那格 64 px、12 px 字；空格不算）：' + x.short);
    for (const b of APEX_BANNED) ok(!String(x.text).includes(b) && !String(x.name).includes(b), w + '：禁區字「' + b + '」');
    if (!ok(ACE10_OPS.includes(x.op) && OPS[x.op], w + '：op ' + x.op + '（只准這一手就看得到的 ' + ACE10_OPS.join(' ') + '）')) continue;
    used.add(x.op); ok(x.timing === 'hand' && OPS[x.op].timing.includes('hand') && x.hold === null, w + '：timing 要 hand、hold null（用在這一手）');
    const P = x.params || {}, spec = OPS[x.op].params;
    for (const k of Object.keys(P)) ok(k in spec, w + '：' + x.op + ' 沒有參數 ' + k);
    for (const [k, rg] of Object.entries(spec)) { const v = P[k]; if (rg === 'bool') ok(v === undefined || typeof v === 'boolean', w + '：' + k + ' 要是布林'); else ok(v === undefined || (Number.isInteger(v) && v >= rg[0] && v <= rg[1]), w + '：' + k + '＝' + v + ' 不在 ' + rg.join('–')); }
    // 字裡的數字要跟真的一樣
    const num = '一兩三四五'.split('');
    if (x.op === 'heal') ok(P.back ? x.text.includes(P.n + ' 到 ' + P.cap + ' 聲望') && P.cap > P.n : x.text.includes(P.n + ' 聲望'), w + '：text 的數字要＝params（' + JSON.stringify(P) + '）');
    if (x.op === 'deckCut') ok(x.text.includes(num[P.n - 1] + '張') && x.short === '拿走 ' + P.n + ' 張', w + '：text／short 的張數要＝params.n（' + P.n + '）');
    if (x.op === 'deckCut') ok(P.each ? x.text.includes('每張再扣 ' + P.each + ' 聲望') : P.hit ? x.text.includes('扣 ' + P.hit + ' 聲望') : !/聲望/.test(x.text), w + '：text 寫的扣幾聲望要＝params.hit／each（' + (P.hit | 0) + '／' + (P.each | 0) + '）');
    ok(P.pay ? x.text.startsWith('付 ' + P.pay + ' 聲望，') : !/付/.test(x.text), w + '：text 開頭要寫「付幾聲望」（跟 params.pay ' + (P.pay | 0) + ' 一樣）');
    if (x.op === 'crit') ok(P.mult === 2 && x.text.includes('兩倍'), w + '：text 的倍數要＝params.mult');
    if (x.op === 'duo' && P.cap) ok(x.text.includes('最多 ' + P.cap + ' 星'), w + '：text 要寫最多幾星（' + P.cap + '）');
    const say9 = { boom: () => ['爆音', '兩倍'], streak: () => ['補回 ' + P.n + ' 聲望'], revenge: () => ['每少 ' + P.per, '最多 ' + P.cap + ' 星'], loan: () => ['先拿 ' + P.n + ' 聲望', '還 ' + P.back], capIn: () => [num[P.k - 1] + '手內', '最多扣你 ' + P.n],
      regen: () => ['補回 ' + P.n + ' 聲望'], ghost: () => [num[P.k - 1] + '手內'], mark: () => [num[P.k - 1] + '手內'], shut: () => [num[P.k - 1] + '手內'], guest: () => ['抽' + num[P.n - 1] + '張'].concat(P.star ? ['多 ' + P.star + ' 星'] : []),
      smash: () => ['兩倍'], sweep: () => ['每張扣 ' + P.n].concat(P.all ? ['全降一級'] : []), bet: () => [P.left ? '只剩 ' + P.left : '砍半', '扣你 ' + P.cost] }[x.op];
    if (say9) for (const q of say9()) ok(x.text.includes(q), w + '：text 要寫「' + q + '」（跟 params ' + JSON.stringify(P) + ' 一樣）');
    if (x.op === 'smash') ok(P.mult === 2, w + '：text 寫兩倍，params.mult 要是 2');
    if (x.op === 'loan') ok(P.back < P.n, w + '：還的要比拿的少'); if (x.op === 'capIn') ok(x.short === '最多扣 ' + P.n, w + '：short 的數字要＝params.n');
  }
  const SY = A.story || {}; ok(JSON.stringify(Object.keys(SY).sort()) === JSON.stringify(all.concat(KEEP).sort()), '.story 要剛好是 list＋keep 那幾張（每張一句故事）');
  for (const [card, tx] of Object.entries(SY)) { ok(typeof tx === 'string' && /[。」]$/.test(tx) && clen(tx) <= 34, '.story［' + card + '］：一兩句、≤34 字、句號收尾：' + tx); for (const b of APEX_BANNED) ok(!String(tx).includes(b), '.story［' + card + '］：禁區字「' + b + '」'); }
  const F = A.flip || {}; ok(Array.isArray(F.lvHit) && F.lvHit.length === 3 && F.lvHit.every(n => Number.isInteger(n) && n >= 0 && n <= 2) && typeof F.read === 'boolean' && typeof F.open === 'boolean' && Object.keys(F).every(k => ['lvHit', 'read', 'open'].includes(k)), '.flip 要是 {lvHit 三個 0–2, read 布林, open 布林}');
  const N = A.notes || {}; for (const op0 of used) { const op = op0 === 'steal' || op0 === 'guest' ? 'lend' : op0; if (op === 'mark') continue; ok(typeof N[op] === 'string' && clen(N[op].replace(/\{\w+\}/g, '9')) <= 12, '.notes.' + op + ' 要有一句（≤12 字）'); }   // 借來的兩張共用一句；正負號標在封套上，不另外寫
  // 教學七手（v12 新劇本；第 5 手換屬性是 2026-12-29 插進去的；疊在 C.tutorial 上：舊的每一步全部拿掉、換成 tut.steps）
  const T = C.tutorial || {}, U = A.tut || {}, SIX = U.six || {}, ST = U.steps || [], peak = c => Math.max(...ATTRS.map(a => c[a])), BEAT = { o: 'c', c: 'h', h: 'o' };
  const plain = x => String(x).replace(/\{(p|e|d|hp)\}/g, '8'), OLDSAY = /7 星|丟|同色|\{/;      // 字裡的數字一兩位；代入後不准還有 {…}
  ok(JSON.stringify(U.drop) === JSON.stringify((T.steps || []).map(s => s.id)), '.tut.drop 要剛好是 C.tutorial 的每一步（舊教學整套拿掉，C.tutorial 本身不動）');
  ok(ST.length > 0 && ST.every(s => /^s[1-7][a-z]$/.test(s.id) && !(T.steps || []).some(y => y.id === s.id)) && new Set(ST.map(s => s.id)).size === ST.length && ST.every((s, k) => !k || s.id > ST[k - 1].id), '.tut.steps：id 要 s1a、s1b…（第幾手＋順序），照順序、不跟 C.tutorial 撞');
  for (const t of TIERS) {
    const L0 = ST.filter(s => !s.tier || [].concat(s.tier).includes(t)), kind = s => { const a = s.allow || {}; return a.apex ? 'apex:' + a.apex : a.throw ? 'throw' : a.pick || a.free || a.chip ? 'pick' : s.kind; };
    for (let h = 1; h <= 7; h++) {
      const al = L0.filter(s => +s.id[1] === h).map(kind), w = '.tut.steps ' + t + ' 第 ' + h + ' 手';
      ok(al.filter(k => k === 'throw').length === 1 && al.indexOf('pick') >= 0 && al.indexOf('pick') < al.indexOf('throw'), w + '：先點一張、再出，剛好出一張；現在 ' + al.join(' '));
      ok(al.lastIndexOf('do') < 0, w + '：操作步要寫清楚放行什麼（allow）');
      if (h === 7) ok(['apex:open', 'apex:use', 'pick', 'throw'].every((k, i, l) => al.indexOf(k) >= 0 && (!i || al.indexOf(k) > al.indexOf(l[i - 1]))), w + ' 的順序要是：點名盤 → 播 → 點唱片 → 出（名盤用完照樣出一張）；現在 ' + al.join(' '));
      else ok(!al.some(k => /^apex/.test(k)), w + '：名盤留到第 7 手才教');
    }
    ok(L0.length && L0[L0.length - 1].learn === 'L6', '.tut.steps ' + t + ' 最後一步學 L6');
    ok(['L1', 'L2', 'L3', 'L4', 'L5'].every((L, i) => L0.filter(s => s.learn === L).length === 1 && L0.find(s => s.learn === L).id[1] === String([1, 2, 3, 4, 6][i])), '.tut.steps ' + t + '：第 1–4、6 手各學一條 L1–L5');
    ok(L0.filter(s => s.allow && s.allow.pick === 'alt').map(s => s.id[1]).join() === '5', '.tut.steps ' + t + '：換屬性在第 5 手（三種相剋都教完之後；店主 2026-12-29）');
    for (const s of L0) { const tx = s.text && typeof s.text === 'object' ? s.text[t] : s.text; ok(typeof tx === 'string' && tx && clen(plain(tx)) <= 25 && !OLDSAY.test(plain(tx)), '.tut.steps.' + s.id + '（' + t + '）：要有一句、≤25 字、不提 7 星、丟、同色，數字只有 {p} {e} {d} {hp}：' + tx); }
  }
  ST.forEach(s => {
    ok(s.tag === '新', '.tut.steps.' + s.id + '：tag 新');
    ok(s.kind === 'say' ? !s.allow : s.kind === 'do' && obj(s.allow) && s.bubble === 'free', '.tut.steps.' + s.id + '：說明步不放行；操作步寫 allow、泡泡放空的地方（bubble free，不蓋要點的東西）');
    ok(s.when === undefined || ['lose', 'nolose', 'alt', 'far', 'near'].includes(s.when), '.tut.steps.' + s.id + '：不認得的 when ' + s.when);
  });
  for (const [x, y] of [['lose', 'nolose'], ['far', 'near']]) ok(ST.filter(s => s.when === x).length === ST.filter(s => s.when === y).length, '.tut.steps：when ' + x + '／' + y + ' 要成對（不然有的走法老闆沒話講）');
  for (const L of ['L1', 'L5', 'L6']) ok((U.learned || {})[L] && !OLDSAY.test(U.learned[L]) && clen(U.learned[L]) <= 16, '.tut.learned.' + L + ' 要有、≤16 字、不提 7 星');
  for (const [k, v] of Object.entries(U.short || {})) ok(typeof v === 'string' && v && (U.learned || {})[k] && clen(v) < clen(U.learned[k]), '.tut.short.' + k + '：規則卡用的短版，要比 learned 那一條短');
  ok(Array.isArray(U.words) && U.words.length === 6 && U.words.every((x, i, l) => Array.isArray(x) && x.every(k => ['tie', 'win', 'lose', 'hard'].includes(k)) && (!i || l[i - 1].every(k => x.includes(k)))), '.tut.words：第 1–6 手看得到哪幾種標籤，一手只能多不能少（第 7 手全部）');
  for (const k of ['lose', 'tie', 'hard', 'ace', 'later', 'less', 'loseAlt', 'tieAlt', 'hardAlt', 'solo', 'soloTie', 'soloAlt', 'hp', 'leave', 'where']) ok(typeof (U.say || {})[k] === 'string' && U.say[k] && clen(U.say[k]) <= 25 && !OLDSAY.test(U.say[k]), '.tut.say.' + k + ' 要有一句（≤25 字）');
  for (const t of TIERS) {
    const X = SIX[t], w = '.tut.six.' + t; if (!ok(obj(X), w + ' 要有')) continue;
    const p = X.play || {}, his = CARDS[p.id] || {}, deck = ((C.enemies || {}).man || {}).deck || [], sc = ((T.script || {})[t]) || {}, H = [...((C.hints || {})[(X.hint || '-')[0]] || [])].find(h => h.id === X.hint);
    ok(deck.includes(p.id) && ATTRS.includes(p.attr), w + '.play：他牌單裡的卡、出哪個屬性'); ok(his[p.attr] === peak(his), w + '.play：他出最高的屬性（店主 12-10）');
    if (p.lead != null) { const L0 = CARDS[p.lead] || {}, say = p.say || p.attr; ok(deck.includes(p.lead) && p.lead !== p.id && !!p.say && p.say !== p.attr && L0[say] === peak(L0), w + '.play.lead：他嘴巴說的那張，要是他牌單裡另一張、那一色是最高的（只有說一套出一套的那一手才寫）'); }
    ok(H && X.hint[0] === (p.say || p.attr), w + '.hint：那句提示的屬性要＝他說的（' + (p.say || p.attr) + '）');
    const last = String(X.pick) === 'last:o', mine = last ? null : CARDS[(X.pick || {}).id], a = last ? 'o' : (X.pick || {}).attr;
    ok(last ? X.keep === true : ((C.gifts || {})[t] || []).includes(X.pick.id) && (sc.pick || []).slice(0, 4).some(q => q && q.id === X.pick.id) && mine[a] === peak(mine) && (X.again || []).includes(X.pick.id), w + '.pick：老闆送的四張之一、照最高的屬性出、出過又回到手上（again）；或上一手那張（last:o＋keep）');
    ok(BEAT[a] === p.attr, w + '：你出的要剋他真的出的（' + a + ' 剋 ' + BEAT[a] + '，他出 ' + p.attr + '）');
    if (mine) ok(his[p.attr] - mine[a] < 2, w + '：差 2 星剋不動（你 ' + mine[a] + '、他 ' + his[p.attr] + '）'); else ok(AB[L[t][0]].op === 'theirStar', w + '：上一手剋不動的那張要剋得動，名盤得是 theirStar');
    const hit = mine ? mine[a] : his[p.attr], EX = X.expect || {}; ok(EX.kind === 'counter' && EX.toE === hit && EX.toP === 0, w + '.expect 要是 {counter, toE ' + hit + ', toP 0}');
    const W = X.swap || {}, wp = W.play || {}, wh = CARDS[wp.id] || {}, wk = W.pick || {}, wm = CARDS[wk.id] || {}, WH = [...((C.hints || {})[(W.hint || '-')[0]] || [])].find(h => h.id === W.hint);      // 第 5 手換屬性
    ok(deck.includes(wp.id) && wh[wp.attr] === peak(wh) && WH && W.hint[0] === wp.attr, w + '.swap.play／hint：他牌單裡的卡、出最高的屬性、提示照實');
    ok(wk.swap === true && ((C.gifts || {})[t] || []).includes(wk.id) && BEAT[wk.attr] === wp.attr && BEAT[wp.attr] === ATTRS.find(a => wm[a] === peak(wm)) && wm[wk.attr] < peak(wm) && wh[wp.attr] - wm[wk.attr] < 2, w + '.swap.pick：老闆送的那張，最高的屬性被他剋、改出別種（不是最高）就剋他、星數沒差到 2 顆');
    ok(JSON.stringify(W.expect) === JSON.stringify({ kind: 'counter', toE: wm[wk.attr], toP: 0 }), w + '.swap.expect 要是 {counter, toE ' + wm[wk.attr] + ', toP 0}');
    const sum = (((T.expect || {})[t]) || []).slice(0, 5).reduce((n, x) => n + ((x && x.toE) | 0), 0) + ((W.expect || {}).toE | 0); ok(Number.isInteger(X.hp) && sum < X.hp && sum + hit >= X.hp, w + '.hp＝' + X.hp + '：前六手扣 ' + sum + '、這一手扣 ' + hit + '，要剛好這一手倒');
  }
  // 引擎算出來的
  if (A.on && C.assist && C.assist.on && typeof E.abilityOf === 'function') for (const id of all.concat(KEEP)) { const ab = E.abilityOf(C, id); ok(ab && ab.op === AB[id].op && ab.name === AB[id].name && ab.text === AB[id].text && ab.short === AB[id].short, '：engine abilityOf(' + id + ') 沒照這一份'); }
  // 畫面字
  const Y = A.ui || {};
  for (const k of ['tag', 'go', 'goB', 'sideA', 'sideB', 'hold', 'st', 'tile', 'why', 'off', 'now', 'big', 'lit', 'litPre', 'first', 'real', 'realTail', 'realAria', 'ban', 'banAria', 'cut', 'backAce', 'pick', 'pickAb', 'flip', 'flipOpen', 'swapTitle', 'swapGo', 'swapSame', 'two', 'give', 'swapTier', 'rule', 'ruleSpar', 'gift', 'giftFirst', 'giftKeep', 'giftKeepN', 'miss', 'tryk', 'box', 'fetch', 'duo']) ok(Y[k] != null && Y[k] !== '', '.ui.' + k);
  for (const k of ['full', 'none', 'mute', 'dup', 'bag', 'pair', 'early', 'fresh', 'sure', 'calm', 'poor']) ok((Y.why || {})[k] && clen(Y.why[k]) <= 6, '.ui.why.' + k + ' ≤6 字（名盤格下緣）');
  for (const k of ['live', 'used', 'done', 'full', 'none', 'mute', 'dup', 'bag', 'pair', 'early', 'fresh', 'sure', 'calm', 'poor']) { ok((Y.off || {})[k], '.ui.off.' + k); ok((Y.now || {})[k], '.ui.now.' + k); }
  for (const op of used) ok((Y.big || {})[op], '.ui.big.' + op + '（播出來那一下的大字）');
  for (const k of ['heal', 'deckCut', 'resay', 'resayTo', 'or', 'resay0', 'reveal1', 'reveal2', 'theirStar', 'theirUp', 'theirNone', 'theirStay', 'liveStay', 'reveal3', 'revealAny', 'theirAny', 'usedOpen', 'deckCutHit', 'theirMay', 'guard', 'tieHit', 'tieHitNone', 'tieHitAny', 'eOne', 'eOneNone', 'fetch', 'duo', 'crit', 'liveGuard', 'liveCrit', 'liveDuo',
    'boom', 'streak', 'stand', 'revenge', 'revengeN', 'loan', 'capIn', 'regen', 'steal', 'guest', 'improv', 'improvN', 'ghost', 'rev', 'revLess', 'rev0', 'revAny', 'aged', 'agedN', 'smash', 'sweep', 'sweep0', 'sweepAny', 'mark', 'shut', 'bet', 'rest', 'liveBoom', 'liveRest', 'liveImprov', 'liveLend']) ok((Y.now || {})[k], '.ui.now.' + k);
  for (const k of ['streak0', 'streakEnd', 'regen0', 'lend', 'lend0', 'rev0', 'aged0', 'sweep0', 'betNo']) ok((A.notes || {})[k] && clen(A.notes[k].replace(/\{\w+\}/g, '9')) <= 15, '.notes.' + k + ' 要有一句（≤15 字）');
  for (const k of ['steal', 'guest', 'smash', 'shut', 'close', 'lend', 'smashOut', 'aria', 'smashN']) ok((Y.choose || {})[k], '.ui.choose.' + k + '（要先挑一樣的那四張）');
  for (const k of ['streak', 'capIn', 'regen', 'ghost', 'mark', 'shut', 'loan']) ok((Y.ax || {})[k] && clen(Y.ax[k].replace(/\{x\}/g, '經典').replace(/\{\w\}/g, '3').replace(/ /g, '')) <= 9, '.ui.ax.' + k + ' ≤9 字（「你」那一列的小牌子）');
  for (const k of ['pre', 'go', 'title', 'n', 'now', 'swap', 'keep', 'un', 'other', 'take', 'lock', 'always']) ok(typeof (Y.give || {})[k] === 'string' && Y.give[k], '.ui.give.' + k + '（他送的那一頁）');
  for (const k of ['swap', 'keep', 'take']) ok(clen((Y.give || {})[k] || '') <= 6, '.ui.give.' + k + ' ≤6 字（鈕）');
  for (const k of ['restWord', 'restAria', 'lentWord', 'markOk', 'markNo', 'loanPaid']) ok(typeof Y[k] === 'string' && Y[k], '.ui.' + k);
  for (const k of ['usedOpen', 'usedOpenTab']) ok((Y.off || {})[k], '.ui.off.' + k);
  ok(String((Y.off || {}).usedOpenTab || '').split('／').length === 2 && String(Y.off.usedOpenTab).split('／').every(t => clen(t) <= 2), '.ui.off.usedOpenTab 兩行、每行 ≤2 字（底下那排小格最窄 46 px）');
  for (const [k, ks] of Object.entries({ 'now.heal': ['from', 'to'], 'now.deckCut': ['to'], 'now.deckCutHit': ['to', 'hit'], 'now.resay': ['a'], 'now.resayTo': ['a', 'b'], 'now.theirStar': ['n'], 'now.tieHit': ['n'], 'now.eOne': ['n'], 'now.fetch': ['n'], 'now.duo': ['n'], tieRule: ['a', 'b'], 'fetch.out': ['album'], 'fetch.aria': ['t', 'a', 'n'], 'duo.plus': ['n'], 'duo.aria': ['t', 'n'], 'now.theirMay': ['a', 'n'], 'tile.heal': ['n'], 'big.heal': ['n'], 'big.deckCut': ['n'], pickAb: ['text'], giftKeepN: ['n'], 'tile.cut': ['n'], 'tryk.aceGo': ['album'], banAria: ['a'], 'two.swapSub': ['album'], 'give.pre': ['album'], 'give.n': ['fac', 'n', 'all'], 'give.un': ['fac', 'album'], 'give.other': ['fac'],
    'now.streak': ['n'], 'now.revenge': ['star'], 'now.revengeN': ['star', 'n'], 'now.loan': ['from', 'to', 'back'], 'now.capIn': ['k', 'n'], 'now.regen': ['n'], 'now.steal': ['n'], 'now.guest': ['n'], 'now.improvN': ['n'], 'now.ghost': ['k'], 'now.rev': ['n'], 'now.revLess': ['n', 'less'], 'now.agedN': ['n'], 'now.smash': ['n'], 'now.sweep': ['hits'], 'now.sweepAny': ['n'], 'now.mark': ['pay', 'k'], 'now.shut': ['pay', 'k'], 'now.rest': ['pay'], 'now.bet': ['n', 'cost'],
    'choose.lend': ['album'], 'choose.aria': ['t', 'a', 'n'], 'choose.smashN': ['n'], 'ax.streak': ['n'], 'ax.capIn': ['n', 'k'], 'ax.regen': ['n'], 'ax.ghost': ['k'], 'ax.mark': ['k'], 'ax.shut': ['x', 'k'], 'ax.loan': ['n'], 'big.streak': ['n'], 'big.revenge': ['n'], 'big.loan': ['n'], 'big.capIn': ['n'], 'big.regen': ['n'], 'big.smash': ['n'], 'big.shut': ['x'], loanPaid: ['album', 'n'] })) { const v = k.split('.').reduce((o, q) => (o || {})[q], Y); ok(typeof v === 'string' && ks.every(q => v.includes('{' + q + '}')), '.ui.' + k + ' 要有 ' + ks.map(q => '{' + q + '}').join('、')); }
  return bad;
}
export function v9Problems(C, E, opt) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const V = C.v9;
  if (V == null) return bad;
  if (!ok(V && typeof V === 'object' && !Array.isArray(V), 'v9 要是物件')) return bad;
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const NS = (E && Array.isArray(E.V9_NS) && E.V9_NS.length ? E.V9_NS : ['duel', 'tal']);
  ok(NS.every(k => V9_TOP.includes(k)) && !NS.includes('on') && !NS.includes('plant'), 'engine V9_NS（' + NS.join(' ') + '）要是 C.v9 的規則類那幾塊（duel／tal）');
  for (const k of Object.keys(V)) ok(V9_TOP.includes(k), 'v9：不認得的鍵 ' + k + '（只准 ' + V9_TOP.join(' ') + '）');
  for (const k of V9_TOP) ok(V[k] !== undefined, 'v9.' + k + '：沒有這個鍵（還沒有規則的那一塊也要留著骨架）');
  ok(typeof V.on === 'boolean', 'v9.on 要是布林');
  for (const ns of NS) {
    const B = V[ns];
    if (B === undefined || !ok(obj(B), 'v9.' + ns + ' 要是物件')) continue;
    if (ok(obj(B.rules), 'v9.' + ns + '.rules 要是物件（{規則名: 布林}；還沒有規則＝{}）')) {
      const seen = {};
      for (const [k, v] of Object.entries(B.rules)) {
        ok(typeof v === 'boolean', 'v9.' + ns + '.rules.' + k + ' 要是布林');
        ok(/^[A-Za-z][A-Za-z0-9]*$/.test(k), 'v9.' + ns + '.rules：規則名「' + k + '」只准英數字、字母開頭（清單寫成 ' + ns + '.規則，不能有「.」）');
        const low = k.toLowerCase();
        ok(!seen[low], 'v9.' + ns + '.rules：' + k + ' 跟 ' + seen[low] + ' 只差大小寫（網址與 sim 不分大小寫）');
        seen[low] = seen[low] || k;
      }
    }
    for (const [k, v] of Object.entries(B)) if (k !== 'rules' && k !== 'ui') ok(v !== undefined && typeof v !== 'function', 'v9.' + ns + '.' + k + '：數字要進快照（JSON），不能是 undefined 或函式');
    if (B.ui !== undefined) ok(obj(B.ui), 'v9.' + ns + '.ui 要是物件（那一塊的畫面字；不進快照）');
  }
  if (V.plant !== undefined && ok(obj(V.plant), 'v9.plant 要是物件')) ok(typeof V.plant.on === 'boolean', 'v9.plant.on 要是布林');
  if (obj(V.duel)) for (const m of v9DuelProblems(C, E)) bad.push(V9_DUEL_TAG + m);   // 對決線那一塊（規則名白名單、數字的形狀與範圍；訊息一律以 V9_DUEL_TAG 開頭）
  if (obj(V.tal)) bad.push(...talProblems(C, E, V.tal, opt));          // 天賦線的板子（有 rows／nodes／bins 才檢查；opt.ship＝出貨的 content）
  if (E && typeof E.v9Of === 'function') {
    const J = x => JSON.stringify(x), rulesOf = (S, ns) => (S && S[ns] && S[ns].rules ? Object.keys(S[ns].rules) : []);
    const OFF = Object.assign({}, C, { v9: Object.assign({}, V, { on: false }) }), ON = Object.assign({}, C, { v9: Object.assign({}, V, { on: true }) });
    const keysOf = ns => (obj(V[ns]) && obj(V[ns].rules) ? Object.keys(V[ns].rules) : []);
    const got = E.v9Of(ON), all = E.v9Of(ON, { v9: 'all' }), anyOn = NS.some(ns => keysOf(ns).some(k => V[ns].rules[k] === true)), any = NS.some(ns => keysOf(ns).length > 0);
    ok(E.v9Of(OFF) === null && E.v9Of(OFF, { v9: 'all' }) === null, 'engine v9Of：總開關關掉＝null（o.v9 也開不了）');
    ok(anyOn ? !!got && NS.every(ns => J(rulesOf(got, ns)) === J(keysOf(ns).filter(k => V[ns].rules[k] === true))) : got === null, 'engine v9Of：沒指定＝各塊 rules 開著的那幾條（一條都沒開＝null）');
    ok(any ? !!all && NS.every(ns => J(rulesOf(all, ns)) === J(keysOf(ns)) && (!keysOf(ns).length || Object.keys(V[ns]).every(k => k === 'rules' || k === 'ui' || J(all[ns][k]) === J(V[ns][k])))) : all === null,
      "engine v9Of：'all'＝每一塊每一條都在、那一塊的數字都帶到（一條規則都沒有＝null）");
    ok(E.v9Of(ON, { v9: false }) === null && E.v9Of(ON, { v9: '0' }) === null, "engine v9Of：false／'0'＝null");
    ok(!got || !('plant' in got), 'engine v9Of：plant（畫面類）不進快照');
    ok(!all || !('plant' in all), "engine v9Of：'all' 也不帶 plant");
    ok(!all || NS.every(ns => !all[ns] || !('ui' in all[ns])), 'engine v9Of：各塊的 ui（畫面字）不進快照');
  } else bad.push('engine 沒有 v9Of（v9 底座）');
  return bad;
}

// v9 對決線那一塊（C.v9.duel；規格 dev/v9/SPEC.md 1-3；施工筆記 dev/v9/build/NOTES-DUEL.md）。v9Problems 會叫它，訊息前面加 V9_DUEL_TAG。
//   規則名只准 V9_DUEL_RULES 那幾條（board＝新牌桌畫面，畫面那一棒才放）；其他的鍵只准 V9_DUEL_KEYS。
//   寫在 rules 裡的規則（不管 true／false：?v9=all 會打開）就要有它的數字，而且在範圍裡：
//     raise   honest＝{第幾位: 照實率}（鍵正整數、值 0.3–1）；還要 C.v7 開著 a1（色背）＋a2（手上有才出得了），不然沒有東西可以舉
//     may     may.decoy＝{第幾位起: 掛假的機會}（鍵正整數、至少一格、值 0–1）；要先有 raise
//     noneFrom  hint.noneFrom 正整數        hideFrom  backs.hideFrom 正整數
//     readFrom  read.from 正整數、read.start 0–1、read.step 0–0.5
//     first   first.guest 正整數、first.hand 1–最多手數
//     demo    demo.guest 正整數、1 ≤ fromHand ≤ toHand ≤ 最多手數；跟 first 同一位時 fromHand 要在 first.hand 之後；要先有 raise 與 may
//     arc     arc.hpAdd＝{normal?: {第幾位: 加幾}, boss?: {…}}（鍵正整數、值整數 −5 到 10）
//     deck    整包輪流：back 換輪時每張耐聽回幾格（0–C.wear.grooves；規則卡那句 ui.deckWear 的數字要對得上）；要有三句字（ui.pool、ui.deckRule、ui.deckWear），而且唱片袋側袋要有「手牌多一張」那一版（C.v7.relics.fx.sleeve.handPlus；沒有替補可以頂了，留著舊效果＝買了沒用）
//     mix     換花樣（店主 2026-12-22）：p／trick／vary 各是一個數字或 {第幾位起: 數字}（p 0–1；trick、vary 0–3，乘在不照實的機會上）、echo 0–1、cap 0–1（一手最多騙到這麼多）、keep 1–20；要先有 raise；
//             要有四句結果字（duelText 的 bluffSwitch／bluffAgain／sawSwitch／sawAgain，都要有 {e}）
//     noCap   不限手數（店主 2026-12-22）：沒有數字；規則卡第 6 行要用 C.rules.end.open 收尾（不能還寫六手）
//   ui.tiers（試煉階級在 v9 的一趟換掉的名字與那一行）：鍵要是 C.trial.tiers 裡有的名字；name 2–3 字、不跟別的階撞名；text 有字。字數與禁用字在 lint-copy
//   engine（有給才驗）：trialTiers(content, 快照) 把那幾階換成新字、階數不變；沒給快照照舊。
export const V9_DUEL_TAG = 'v9.duel 對決線：';
export const V9_DUEL_RULES = ['raise', 'may', 'noHalf', 'hideFrom', 'noneFrom', 'readFrom', 'first', 'demo', 'arc', 'board', 'deck', 'mix', 'noCap', 'tell', 'kin'];
const V9_DUEL_KEYS = ['rules', 'may', 'hint', 'backs', 'read', 'first', 'demo', 'honest', 'arc', 'deck', 'mix', 'tell', 'ui'];
export function v9DuelProblems(C, E) {
  const bad = [], ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const D = C && C.v9 && C.v9.duel, obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  if (!obj(D) || !obj(D.rules)) return bad;                       // 形狀由 v9Problems 擋
  const R = D.rules, has = k => Object.prototype.hasOwnProperty.call(R, k), on = k => R[k] === true;
  const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, num = (x, lo, hi) => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;
  const posKeys = (T, what) => { if (!ok(obj(T), what + ' 要是物件（{第幾位: 數字}）')) return []; const ks = Object.keys(T); for (const k of ks) ok(/^[1-9]\d*$/.test(k), what + '：鍵「' + k + '」要是正整數（第幾位）'); return ks; };
  const MAXH = (E && E.CFG && E.CFG.maxRounds) || 6;
  for (const k of Object.keys(R)) ok(V9_DUEL_RULES.includes(k), '不認得的規則「' + k + '」（只准 ' + V9_DUEL_RULES.join(' ') + '）');
  for (const k of Object.keys(D)) ok(V9_DUEL_KEYS.includes(k), '不認得的鍵「' + k + '」（只准 ' + V9_DUEL_KEYS.join(' ') + '）');
  if (has('raise')) {
    for (const k of posKeys(D.honest, 'honest')) ok(num(D.honest[k], 0.3, 1), 'honest.' + k + ' 要在 0.3–1（照實率）：' + D.honest[k]);
    const V7 = C.v7;
    if (on('raise') && C.v9.on === true) ok(obj(V7) && V7.on === true && obj(V7.rules) && V7.rules.a1 === true && V7.rules.a2 === true, 'raise 開著要 C.v7 的 a1（色背）＋a2（手上有才出得了）也開著，不然沒有東西可以舉');
  }
  if (has('may')) {
    const ks = posKeys(obj(D.may) ? D.may.decoy : undefined, 'may.decoy');
    ok(ks.length > 0, 'may.decoy 至少要有一格');
    for (const k of ks) ok(num(D.may.decoy[k], 0, 1), 'may.decoy.' + k + ' 要在 0–1：' + D.may.decoy[k]);
    if (on('may')) ok(on('raise'), 'may 開著要先開 raise（沒舉牌就沒有也可能）');
  }
  if (has('noneFrom')) ok(obj(D.hint) && int(D.hint.noneFrom, 1, 9999), 'hint.noneFrom 要是正整數（第幾位起才有不舉牌的手）');
  if (has('hideFrom')) ok(obj(D.backs) && int(D.backs.hideFrom, 1, 9999), 'backs.hideFrom 要是正整數（第幾位起才蓋一張）');
  if (has('readFrom')) ok(obj(D.read) && int(D.read.from, 1, 9999) && num(D.read.start, 0, 1) && num(D.read.step, 0, 0.5), 'read 要是 {from 正整數, start 0–1, step 0–0.5}');
  if (has('deck') && on('deck')) {
    const u = obj(D.ui) ? D.ui : {}, S = C.v7 && C.v7.relics && C.v7.relics.fx && C.v7.relics.fx.sleeve;
    for (const k of ['pool', 'deckRule', 'deckWear']) ok(typeof u[k] === 'string' && !!u[k].trim(), 'deck 開著要有 ui.' + k + '（牌桌那一疊的字／規則卡那兩句）');
    const G = C.wear && Number.isInteger(C.wear.grooves) ? C.wear.grooves : 5;
    if (ok(obj(D.deck) && int(D.deck.back, 0, G), 'deck 開著要有 deck.back（換輪時每張回幾格，0–' + G + '）') && typeof u.deckWear === 'string')
      ok(u.deckWear.includes('出 ' + G + ' 次') && (D.deck.back > 0 ? u.deckWear.includes('回 ' + D.deck.back + ' 格') : !/回 \d+ 格/.test(u.deckWear)), 'ui.deckWear 要寫「出 ' + G + ' 次」「回 ' + D.deck.back + ' 格」（C.wear.grooves、deck.back）：' + u.deckWear);
    if (C.lineup && C.lineup.slotRelic) ok(obj(S) && int(S.handPlus, 1, 2), 'deck 開著要有 C.v7.relics.fx.sleeve.handPlus（1–2）：整包輪流沒有替補，側袋要改成手牌多一張');
    // 開打換一張（樂歷 Lv 3 swap1；店主 2026-12-23）：畫面上的字、讀屏的字都在、該帶的空格都帶；書名號不重複（{t}＝藝人《專輯》自己帶）
    if (((C.career || {}).ladder || []).some(x => x && x.key === 'swap1')) {
      for (const k of ['swapTag', 'swapTagSm', 'swap', 'swapSub', 'swapRule', 'swapPool', 'swapPoolTap', 'swapAria', 'swapDone', 'swapOk', 'trySwapSec', 'trySwap', 'trySwapSub', 'trySwapGo']) ok(typeof u[k] === 'string' && !!u[k].trim(), '樂歷 Lv3 開打換一張開著要有 ui.' + k);
      ok([...String(u.swapTag || '')].length <= 4 && [...String(u.swapTagSm || '')].length <= 4, 'ui.swapTag／swapTagSm 最多 4 個字（背包那一疊只有 64px 寬）');
      ok([...String(u.swap || '')].length <= 4 && [...String(u.swapSub || '')].length <= 5, 'ui.swap 最多 4 個字、swapSub 最多 5 個字（大封面右上角那顆鈕 76px 寬）');
      for (const [k, need] of [['swapPool', ['{n}']], ['swapAria', ['{t}']], ['swapDone', ['{t}', '{a}', '{s}']]]) ok(need.every(x => String(u[k] || '').includes(x)) && !/《\{t\}/.test(String(u[k] || '')), 'ui.' + k + ' 要有 ' + need.join('') + '、不要自己加書名號');
      ok(String((((C.career.ui || {}).ladderHow) || {}).swap1 || '').includes('「' + u.swap + '」'), 'career.ui.ladderHow.swap1 要寫得出那顆鈕的字「' + u.swap + '」');
      ok(/換掉/.test(String(u.swapRule || '')) && /一場一次/.test(String(u.swapRule || '')), 'ui.swapRule 要講清楚：換掉一張、一場一次');
    }
  }
  if (has('mix')) {
    const X = D.mix, tab = (v, hi, what) => { if (typeof v === 'number') return ok(num(v, 0, hi), what + ' 要在 0–' + hi + '：' + v); const ks = posKeys(v, what); ok(ks.length > 0, what + ' 至少要有一格'); for (const k of ks) ok(num(v[k], 0, hi), what + '.' + k + ' 要在 0–' + hi + '：' + v[k]); };
    if (ok(obj(X), 'mix 要是物件（{p, echo, trick, vary, cap, keep, same?}）')) {
      tab(X.p, 1, 'mix.p'); tab(X.echo, 1, 'mix.echo'); tab(X.cap, 1, 'mix.cap'); tab(X.trick, 3, 'mix.trick'); tab(X.vary, 3, 'mix.vary'); ok(int(X.keep, 1, 20), 'mix.keep 要是 1–20 的整數：' + X.keep);
      for (const k of Object.keys(X)) ok(['p', 'echo', 'trick', 'vary', 'cap', 'keep', 'same'].includes(k), 'mix：不認得的鍵「' + k + '」');
      if ('same' in X) ok(int(X.same, 2, 20), 'mix.same 要是 2–20 的整數：' + X.same);
    }
    if (on('mix')) { ok(on('raise'), 'mix 開著要先開 raise（沒舉牌就沒有「他說的」）'); for (const k of ['bluffSwitch', 'bluffAgain', 'sawSwitch', 'sawAgain']) ok(String((C.duelText || {})[k] || '').includes('{e}'), 'mix 開著要有 duelText.' + k + '（要有 {e}）'); }
  }
  if (has('tell') && on('tell')) { ok(obj(D.tell) && num(D.tell.p, 0.01, 0.99), 'tell 開著：tell.p 要在 0–1 之間（照實的那一手有多少機會用「他做了什麼」的句子；1＝開口說的全是假的，不行）'); ok(Array.isArray(C.hintAct) && C.hintAct.length > 0, 'tell 開著：要有 C.hintAct'); }
  if (has('kin') && on('kin')) {
    const G = C.guestKin, ids = Object.keys(C.enemies || {}).filter(id => id !== 'man' && !(C.enemies[id] || {}).boss && id !== 'boss');
    if (ok(obj(G), 'kin 開著要有 C.guestKin（{客人: [清單]}）')) {
      for (const id of Object.keys(G)) ok(ids.includes(id), 'guestKin：不認得的客人「' + id + '」（藏家、序章男子不列）');
      const KEYS = { g: 1, r: 1, t: 1, b: 1, y1: 1 }, pool = Object.values(C.cards || {}).filter(c => c && !c.tier && Number.isInteger(c.c));
      for (const id of ids) {
        const F = G[id]; if (!ok(Array.isArray(F) && F.length > 0 && F.every(f => obj(f) && Object.keys(f).length > 0 && Object.keys(f).every(k => KEYS[k] && (k === 'y1' ? int(f[k], 1900, 2100) : Array.isArray(f[k]) && f[k].length > 0))), 'guestKin.' + id + ' 要是 [{g 曲風, r 地區, t 頻率, b 箱子（陣列）, y1 年份}…]')) continue;
        for (const a of ['c', 'o', 'h']) {
          const n = pool.filter(c => { const p = Math.max(c.c, c.o, c.h); return c[a] === p && ['c', 'o', 'h'].filter(x => c[x] === p).length === 1 && F.some(f => (!f.g || (c.genres || []).some(g => f.g.includes(g))) && (!f.r || f.r.includes(c.region)) && (!f.t || f.t.includes(c.tune)) && (!f.b || f.b.includes(c.bin)) && (!f.y1 || (Number.isInteger(c.year) && c.year <= f.y1))); }).length;
          ok(n >= 9, 'guestKin.' + id + '：最高是「' + a + '」的只有 ' + n + ' 張（至少 9 張，不然每次都掏同幾張）');
        }
      }
    }
  }
  if (has('noCap') && on('noCap')) { const L6 = String(((C.rules || {}).lines || [])[5] || ''), X = (C.rules || {}).end || {}; ok(!!X.open && !!X.cap && L6.endsWith(X.open) && !L6.includes('六手'), 'noCap 開著：規則卡第 6 行要用 rules.end.open 收尾、不能還寫六手'); }
  const F = D.first, M = D.demo;
  if (has('first')) ok(obj(F) && int(F.guest, 1, 9999) && int(F.hand, 1, MAXH), 'first 要是 {guest 正整數, hand 1–' + MAXH + '}');
  if (has('demo')) {
    if (ok(obj(M) && int(M.guest, 1, 9999) && int(M.fromHand, 1, MAXH) && int(M.toHand, 1, MAXH) && M.fromHand <= M.toHand, 'demo 要是 {guest 正整數, 1 ≤ fromHand ≤ toHand ≤ ' + MAXH + '}')
      && has('first') && obj(F) && F.guest === M.guest) ok(M.fromHand > F.hand, 'demo.fromHand 要在 first.hand 之後（同一位的那一手一定照實）');
    if (on('demo')) ok(on('raise') && on('may'), 'demo 開著要先開 raise 與 may（示範的那一手要掛也可能）');
  }
  if (has('arc')) {
    if (ok(obj(D.arc) && obj(D.arc.hpAdd), 'arc.hpAdd 要是物件（{normal: {第幾位: 加幾}, boss: {…}}）')) for (const c of Object.keys(D.arc.hpAdd)) {
      if (!ok(c === 'normal' || c === 'boss', 'arc.hpAdd：不認得的類別「' + c + '」（只准 normal〔一般與菁英〕／boss〔傳說藏家〕）')) continue;
      for (const k of posKeys(D.arc.hpAdd[c], 'arc.hpAdd.' + c)) ok(int(D.arc.hpAdd[c][k], -5, 10), 'arc.hpAdd.' + c + '.' + k + ' 要是整數 −5 到 10：' + D.arc.hpAdd[c][k]);
    }
  }
  // v12 第一次遇到的事，老闆當場講一句（ui.tips；ui.js v12Firsts 把字併進 C.coachTips，C.coachTips 本身還是固定十則）：每一則都有字、該代入的空格都在（數字照引擎，不寫死）、一句 ≤25 字、整則 ≤34 字（矮螢幕兩行）
  if (has('board')) {
    const T = obj(D.ui) && D.ui.tips, NEED = { low: '', lowB: '', may: '', swap: '', alt: '', alt1: '', pool: '{n}', worn: '{n}', atk: '', atkA: '', atkD: '', tell: '', six: '{n}', hid: '', hid2: '{list}', mute: '' };
    if (ok(obj(T), 'ui.tips 要是物件（第一次遇到的十一則小提示）')) {
      ok(Object.keys(T).length === Object.keys(NEED).length && Object.keys(NEED).every(k => typeof T[k] === 'string' && !!T[k].trim()), 'ui.tips 要剛好是 ' + Object.keys(NEED).join(' ') + '，每一則都有字');
      for (const k of Object.keys(NEED)) { const t = String(T[k] || ''), vars = t.match(/\{\w+\}/g) || []; ok(vars.join() === NEED[k], 'ui.tips.' + k + ' 的空格要' + (NEED[k] ? '有 ' + NEED[k] : '一個都沒有') + '：' + t); ok(t.split(/[。？！]/).every(x => [...x].length <= 25) && [...t].length <= 34, 'ui.tips.' + k + ' 太長（一句 ≤25 字、整則 ≤34 字）：' + t); }
    }
    // v12 S-01、S-02 店裡老闆當場講的話（ui.shop；ui.js nightFirst、v12ShopSay、meSheet）：night 剛好三句（一句圈一樣：頭像、錢、「下一位」）；空格都在、沒有多的（數字照引擎，不寫死）；一句 ≤25 字、整則 ≤34 字
    const P2 = obj(D.ui) && D.ui.shop, ND2 = { won: '', low: '{hp},{n}', lowNow: '', heal: '{n}', zero: '', zeroN: '{n}', fixK: '', fix: '{n},{m}', fix0: '{m}', fixMk: '{m}' };
    if (ok(obj(P2), 'ui.shop 要是物件（店裡老闆當場講的話）')) {
      ok(Object.keys(P2).sort().join() === ['night'].concat(Object.keys(ND2)).sort().join(), 'ui.shop 要剛好是 night ' + Object.keys(ND2).join(' '));
      const one = (k, t, need) => { ok(typeof t === 'string' && !!t.trim() && (t.match(/\{\w+\}/g) || []).join() === need, 'ui.shop.' + k + ' 要有字，空格要' + (need ? '剛好是 ' + need : '一個都沒有') + '：' + t); ok(String(t).split(/[。？！]/).every(x => [...x].length <= 25) && [...String(t)].length <= 34, 'ui.shop.' + k + ' 太長（一句 ≤25 字、整則 ≤34 字）：' + t); };
      if (ok(Array.isArray(P2.night) && P2.night.length === 3, 'ui.shop.night 要剛好三句')) P2.night.forEach((t, i) => one('night[' + i + ']', t, ''));
      for (const k of Object.keys(ND2)) one(k, P2[k], ND2[k]);
    }
  }
  const U = D.ui, TL = (C.trial && Array.isArray(C.trial.tiers) ? C.trial.tiers : []).map(t => (t && t.name) || '');
  if (obj(U) && U.tiers !== undefined && ok(obj(U.tiers), 'ui.tiers 要是物件（{原本的階級名: {name, text}}）')) {
    for (const [k, v] of Object.entries(U.tiers)) {
      ok(TL.includes(k), 'ui.tiers：C.trial.tiers 沒有「' + k + '」這一階');
      if (!ok(obj(v) && typeof v.name === 'string' && typeof v.text === 'string' && v.text.length > 0, 'ui.tiers.' + k + ' 要是 {name, text}')) continue;
      ok([...v.name].length >= 2 && [...v.name].length <= 3, 'ui.tiers.' + k + '.name 要 2–3 字：' + v.name);
      ok(!TL.some(n => n === v.name) && !Object.entries(U.tiers).some(([k2, v2]) => k2 !== k && obj(v2) && v2.name === v.name), 'ui.tiers.' + k + '.name「' + v.name + '」跟別的階撞名');
    }
    if (E && typeof E.trialTiers === 'function' && typeof E.v9Of === 'function' && has('noHalf')) {
      const ON = Object.assign({}, C, { v9: Object.assign({}, C.v9, { on: true }) }), S = E.v9Of(ON, 'duel.noHalf'), a = E.trialTiers(ON), b = E.trialTiers(ON, S), c = E.trialTiers(ON, { v9: S });
      ok(a.length === TL.length && b.length === TL.length && JSON.stringify(b) === JSON.stringify(c), 'engine trialTiers：階數不變；給快照或給 run 一樣');
      ok(a.every((t, i) => t.name === TL[i]), 'engine trialTiers：沒給快照＝原本的名字');
      ok(b.every((t, i) => { const ov = obj(U.tiers[TL[i]]) ? U.tiers[TL[i]] : null; return ov ? t.name === ov.name && t.text === ov.text : t.name === a[i].name && t.text === a[i].text; }), 'engine trialTiers：noHalf 開著的快照＝ui.tiers 寫的那幾階換成新字，其他照舊');
    }
  }
  return bad;
}

// v12 揭曉與打擊感（C.v9.duel.ui.feel；匯出 feelProblems(C)；清單 dev/v9/build/NEWTEXT-duel.md）：打到一半小舞台上冒的那幾句。
//   每一句都要在最窄、最矮的手機上一行寫完（兩行會蓋住臉）：客人 ≤10 個全形字、老闆 ≤15 個；平手那幾句 ≥3 句、不重複；{a} 只准出現在 same；C.v9EggTg 是真的那一張
export function feelProblems(C) {
  const bad = [], ok = (cond, msg) => { if (!cond) bad.push('v9.duel.ui.feel：' + msg); return !!cond; };
  const F = (((C.v9 || {}).duel || {}).ui || {}).feel; if (F == null) return bad;
  const len = t => [...String(t)].length, str = t => typeof t === 'string' && !!t.trim() && !/[\n／]/.test(t), G = { tieSame: 10, boss: 10, sameLong: 10, tg: 15, sale: 15, cat: 15 };
  if (ok(Array.isArray(F.tie) && F.tie.length >= 3 && new Set(F.tie).size === F.tie.length, 'tie 要 3 句以上、不重複')) F.tie.forEach(t => ok(str(t) && len(t) <= 10, 'tie「' + t + '」要一行寫完（≤10 字）'));
  for (const [k, n] of Object.entries(G)) ok(str(F[k]) && len(F[k]) <= n, k + ' 要一行寫完（≤' + n + ' 字）：' + F[k]);
  ok(str(F.same) && (F.same.match(/\{\w+\}/g) || []).join() === '{a}', 'same 要剛好有一個 {a}');
  for (const k of Object.keys(G).concat(['tie'])) ok(!/\{/.test([].concat(F[k]).join('')), k + ' 不能有空格');
  const c = (C.cards || {})[C.v9EggTg]; ok(!!c && /throbbing gristle/i.test(c.artist) && /20 jazz funk greats/i.test(c.album), 'C.v9EggTg 要是 Throbbing Gristle《20 Jazz Funk Greats》：' + C.v9EggTg);
  return bad;
}

// v6 第 3 段「王牌＝輔助牌」出貨（C.assist；匯出 assistProblems(C, E)；規格 scratchpad v6/s3/design.md、engine.md）：
//   on／trial／encore 布林；list 三派各 2 張（第 1 張＝這派預設；卡存在、tier 對、在 C.apexTrial 那派名單、不重複）；
//   abil（只能蓋名單裡的卡）與 abilLab（沒出貨、engine 不讀）：id 英數短橫線、跟 C.apexTrial 其他張不撞、name ≤8、text ≤25、禁區字、timing、op 在 APEX_OPS 而且准用這個時機、params 在範圍、hold null、fact；
//   notes：名單用到的 debuff 原語都有一句、代入後 ≤25 字；gift5：存在的非頂點卡、有推薦語、不在 C.gifts 那派、不在特價箱、不在序章劇本手牌；
//   winHeal null｜0–10 整數｜{normal, elite, boss} 0–10 整數；grow null｜{need 嚴格遞增正整數、max＝need 長度＋1（2–9）、cards 的卡在名單、每格 encore 布林／encN 1–3／op＋params 合法／text ≤25}；
//   ui 字齊、tips ≤20 字
// ================================================================================================
export function assistProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const S = C.assist;
  if (S == null) return bad;                                    // 拿掉了：不檢查
  if (!ok(S && typeof S === 'object' && !Array.isArray(S), 'assist 要是物件')) return bad;
  for (const k of ['on', 'trial', 'encore']) ok(typeof S[k] === 'boolean', 'assist.' + k + ' 要是布林');
  const OPS = E.APEX_OPS || {}, CARDS = C.cards || {}, A = C.apexTrial || {};
  const trialIds = new Map(); for (const t of TIERS) for (const x of (A[t] || [])) if (x) trialIds.set(x.id, x.card);
  const inList = new Set(), usedOps = new Set();
  const paramsOk = (op, params, where) => {
    const spec = OPS[op];
    if (!ok(spec, where + '：op ' + op + ' 不在 engine APEX_OPS')) return;
    if (!ok(params && typeof params === 'object' && !Array.isArray(params), where + '：params 要是物件')) return;
    for (const k of Object.keys(params)) ok(k in spec.params, where + '：' + op + ' 沒有參數 ' + k);
    for (const [k, rg] of Object.entries(spec.params)) {
      const v = params[k];
      if (rg === 'bool') { ok(v === undefined || typeof v === 'boolean', where + '：' + op + '.' + k + ' 要是布林'); continue; }
      if (v === undefined && (spec.debuff || (spec.opt || []).includes(k))) continue;                 // debuff 原語的數字參數可省（seal 沒給 n＝整場）；opt＝本來就可以不給的（heal.cap）
      ok(Number.isInteger(v) && v >= rg[0] && v <= rg[1], where + '：' + op + '.' + k + '＝' + v + ' 不在 ' + rg[0] + '–' + rg[1]);
    }
    usedOps.add(op);
  };
  const L = S.list;
  if (ok(L && typeof L === 'object', 'assist.list 要是物件')) for (const t of TIERS) {
    const w = 'assist.list.' + t, l = L[t];
    if (!ok(Array.isArray(l) && l.length === 2, w + '：每派 2 張（預設＋debuff；design.md 出貨範圍）')) continue;
    l.forEach((id, k) => {
      const c = CARDS[id];
      ok(c && c.tier === t, w + '[' + k + ']：卡不存在或 tier 不是 ' + t + '：' + id);
      ok((A[t] || []).some(x => x && x.card === id), w + '[' + k + ']：不在 C.apexTrial.' + t + ' 名單（engine apexList 照試做名單找能力）：' + id);
      ok(!inList.has(id), w + '[' + k + ']：重複'); inList.add(id);
    });
  }
  const abilShape = (tbl, name, shipped) => {
    if (tbl == null) return;
    if (!ok(typeof tbl === 'object' && !Array.isArray(tbl), 'assist.' + name + ' 要是物件')) return;
    const ids = new Set();
    for (const [card, x] of Object.entries(tbl)) {
      const w = 'assist.' + name + '［' + card + '］';
      const c = CARDS[card], tier = c && c.tier;
      ok(c && TIERS.includes(tier) && (A[tier] || []).some(e => e && e.card === card), w + '：要是 C.apexTrial 名單裡的頂點卡');
      if (shipped) ok(inList.has(card), w + '：abil 只蓋出貨名單（assist.list）裡的卡；沒出貨的放 abilLab');
      if (!ok(x && typeof x === 'object', w + '：不是物件')) continue;
      ok(typeof x.id === 'string' && /^[a-z0-9-]+$/.test(x.id) && !ids.has(x.id) && (!trialIds.has(x.id) || trialIds.get(x.id) === card), w + '：能力 id 要英數短橫線、不跟別張撞：' + x.id); ids.add(x.id);
      ok(typeof x.name === 'string' && x.name && clen(x.name) <= 8, w + '：name ≤8 字：' + x.name);
      ok(typeof x.text === 'string' && x.text && clen(x.text) <= 25, w + '：text ≤25 字（' + clen(x.text) + '）：' + x.text);
      for (const b of APEX_BANNED) ok(!String(x.text).includes(b) && !String(x.name).includes(b), w + '：禁區字「' + b + '」');
      if (!ok(['hand', 'duel'].includes(x.timing), w + '：timing 只能 hand／duel（輔助牌沒有留著型）')) continue;
      if (ok(OPS[x.op] && OPS[x.op].timing.includes(x.timing), w + '：' + x.op + ' 不能用在 ' + x.timing)) paramsOk(x.op, x.params, w);
      ok(!(OPS[x.op] || {}).swapOnly, w + '：' + x.op + ' 只給 ?fac=1&apex=1 換一格');
      ok(x.hold === null || x.hold === undefined, w + '：hold 要是 null');
      ok(typeof x.fact === 'string' && x.fact, w + '：fact（典故出處；對不上就寫「待查」，不編）');
    }
  };
  abilShape(S.abil, 'abil', true);
  const labOps = new Set(usedOps); usedOps.clear();
  abilShape(S.abilLab, 'abilLab', false);
  for (const op of usedOps) labOps.add(op);
  usedOps.clear();
  // 出貨名單實際用到的原語（abil 蓋過的那幾張＋沒蓋的照 C.apexTrial）
  for (const id of inList) { const tier = (CARDS[id] || {}).tier, e = (S.abil || {})[id] || (A[tier] || []).find(x => x && x.card === id); if (e) (e.op === 'combo' ? ((e.params || {}).ops || []).map(o => o.op) : [e.op]).forEach(op => usedOps.add(op)); }
  const N = S.notes || {};
  ok(S.notes && typeof S.notes === 'object', 'assist.notes 要是物件');
  for (const op of new Set([...usedOps, ...labOps])) if ((OPS[op] || {}).debuff) ok(typeof N[op] === 'string' && N[op], 'assist.notes 少了 ' + op + '（debuff 原語的結果句）');
  if (usedOps.has('deckCut')) ok(typeof N.deckCut0 === 'string' && N.deckCut0, 'assist.notes 少了 deckCut0（發動時他沒有別的牌可拿）');
  for (const [k, v] of Object.entries(N)) ok(typeof v === 'string' && clen(v.replace(/\{d\}/g, '12').replace(/\{n\}/g, '3').replace(/\{x\}/g, '硬蕊')) <= 25, 'assist.notes.' + k + ' 代入後超過 25 字：' + v);
  const G = S.gift5;
  if (ok(G && typeof G === 'object', 'assist.gift5 要是物件')) for (const t of TIERS) {
    const id = G[t], c = CARDS[id], w = 'assist.gift5.' + t;
    if (!ok(c, w + '：找不到卡 ' + id)) continue;
    ok(!c.tier, w + '：不能是頂點卡'); ok(c.pitch, w + '：要有推薦語（tools/pitches.json 現成的）');
    ok(!((C.gifts || {})[t] || []).includes(id), w + '：已經在 C.gifts.' + t + '（第 5 張要是另一張）');
    ok(!((C.bargain || {}).pool || []).includes(id), w + '：不能在特價箱');
    const sc = ((C.tutorial || {}).script || {})[t]; if (sc) ok(![...(sc.hand || []), ...(sc.draw || [])].includes(id), w + '：不能在序章劇本的手牌（劇本外的那張排牌堆最後）');
  }
  const i10 = v => Number.isInteger(v) && v >= 0 && v <= 10, WH = S.winHeal;
  ok(WH === null || i10(WH) || (WH && typeof WH === 'object' && ['normal', 'elite', 'boss'].every(k => i10(WH[k])) && Object.keys(WH).length === 3), 'assist.winHeal 要是 null、0–10 整數或 {normal, elite, boss}（0–10 整數）');
  const GR = S.grow;
  if (GR !== null && GR !== undefined && ok(typeof GR === 'object', 'assist.grow 要是 null 或物件')) {
    const need = GR.need;
    ok(Array.isArray(need) && need.length >= 1 && need.every((v, k) => Number.isInteger(v) && v > 0 && (k === 0 || v > need[k - 1])), 'assist.grow.need 要嚴格遞增的正整數：' + JSON.stringify(need));
    ok(Number.isInteger(GR.max) && GR.max >= 2 && GR.max <= 9 && Array.isArray(need) && GR.max === need.length + 1, 'assist.grow.max 要＝need 長度＋1（2–9）');
    if (ok(GR.cards && typeof GR.cards === 'object', 'assist.grow.cards 要是物件')) for (const [card, arr] of Object.entries(GR.cards)) {
      const w = 'assist.grow.cards［' + card + '］';
      ok(inList.has(card), w + '：要是出貨名單裡的卡');
      if (!ok(Array.isArray(arr) && arr.length >= 1 && arr.length <= (GR.max | 0) - 1, w + '：每級一格（最多 max−1 格）')) continue;
      arr.forEach((g, k) => {
        const wk = w + '[Lv' + (k + 2) + ']';
        if (!ok(g && typeof g === 'object', wk + '：不是物件')) return;
        for (const key of Object.keys(g)) ok(['encore', 'encN', 'op', 'params', 'text'].includes(key), wk + '：不認得的欄位 ' + key);
        if ('encore' in g) ok(typeof g.encore === 'boolean', wk + '：encore 要是布林');
        if ('encN' in g) ok(Number.isInteger(g.encN) && g.encN >= 1 && g.encN <= 3 && g.encore === true, wk + '：encN 要 1–3、而且同一格 encore:true');
        if ('text' in g) ok(typeof g.text === 'string' && g.text && clen(g.text) <= 25, wk + '：text ≤25 字');
        if (g.op || g.params) { const base = (S.abil || {})[card] || ((A[(CARDS[card] || {}).tier] || []).find(x => x && x.card === card)) || {}; const op = g.op || base.op;
          if (op === 'combo') ok(Array.isArray((g.params || {}).ops), wk + '：combo 要 params.ops'); else paramsOk(op, g.params || {}, wk); }
      });
    }
  }
  // 引擎實際算出來的能力：出貨名單每張都查得到、op／名字照 abil；Lv1 照 assist.encore（false＝沒有翻面）；養成每一級照 grow 那格（encore:true＝有翻面、encN＝翻面加成）；
  //   試做（trial）每張都有翻面（翻面字 ≤30、籤 ≤8）
  if (typeof E.abilityOf === 'function' && E.assistCfg) {
    const V0 = C.v9 && C.v9.ace ? { v9: Object.assign({}, C.v9, { ace: Object.assign({}, C.v9.ace, { on: false }) }) } : {};   // 這一段驗 C.assist 本身：C.v9.ace 那層蓋掉的另外驗（ace10Problems）
    const CS = Object.assign({}, C, V0, { assist: Object.assign({}, S, { on: true, trial: false }) }), CT = Object.assign({}, C, { assist: Object.assign({}, S, { on: true, trial: true }) });
    for (const id of inList) {
      const w = 'assist 名單 ' + id, ab = E.abilityOf(CS, id), want = (S.abil || {})[id];
      if (!ok(ab, w + '：engine abilityOf 查不到')) continue;
      if (want) ok(ab.op === want.op && ab.name === want.name && ab.id === want.id, w + '：abilityOf 沒照 abil 蓋');
      ok(S.encore === false ? !ab.encore : !!ab.encore, w + '：Lv1 翻面要照 assist.encore（' + S.encore + '）');
      const gl = ((GR && GR.cards) || {})[id] || [];
      gl.forEach((g, k) => { const lv = k + 2, al = E.abilityOf(CS, id, lv);
        ok(al && al.lv === lv, w + ' Lv' + lv + '：abilityOf 沒帶 lv');
        if (al && g.encore) ok(al.encore && (!g.encN || al.encore.n === g.encN), w + ' Lv' + lv + '：要有翻面' + (g.encN ? '（加成 ' + g.encN + '）' : ''));
        if (al && al.encore) { const line = E.encoreLine(CS, al.encore); ok(line && clen(line) <= 30, w + ' Lv' + lv + '：翻面說明句 ≤30 字：' + line); } });
    }
    for (const t of TIERS) for (const x of (A[t] || [])) { if (!x || !x.card) continue; const ab = E.abilityOf(CT, x.card); ok(ab && ab.encore, 'assist.trial（?apex=1）' + x.card + '：試做照舊要有翻面'); }
  }
  const U = S.ui || {};
  for (const k of ['rule', 'intro', 'pickTitle', 'tutL6', 'lv', 'lvLine', 'lvMax', 'lvHow', 'lvEnc', 'lvEncN', 'lvUp', 'cut', 'seal', 'foot']) ok(typeof U[k] === 'string' && U[k], 'assist.ui.' + k);
  for (const [k, v] of Object.entries(S.tips || {})) ok(typeof v === 'string' && v && clen(v) <= 20, 'assist.tips.' + k + ' ≤20 字');
  return bad;
}

// ================================================================================================
// 第 I 波 I-1 安可（C.encore；SPEC-I §1.5 五條檢查＋數字、字串）：
//   ①每張頂點卡（三派 15 張、含 ?fac=1&apex=1 換一格後的）算得出安可（自己寫的或家族預設）；②again 只配手型／留著型；③條件只有四種、lowhp 只配只會回聲望的；
//   ④條件跟能力作用的結果種類不能相同（比星多算／同色同星扣他／比星輸不扣／combo 不配同色比贏）；⑤三張 7 星王牌都有安可（含 ?fac=1 異端）。
//   另驗：換下的頂點卡（C.apexRetired）不在 C.cards、不在名單；畫面字齊、說明句 ≤30 字、籤 ≤8 字；C.encoreTag 新
// ================================================================================================
export function encoreProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  for (const id of C.apexRetired || []) {
    ok(!(C.cards || {})[id], 'C.apexRetired ' + id + '：換下的頂點卡不該還在 C.cards');
    ok(TIERS.every(t => !(((C.apexTrial || {})[t]) || []).some(x => x && x.card === id)), 'C.apexRetired ' + id + '：還在 C.apexTrial');
  }
  const X = C.encore;
  if (X == null) return bad;                                    // 安可拿掉了：不檢查
  if (!ok(X && typeof X === 'object' && typeof E.encoreOf === 'function', 'C.encore 要是物件、engine 要有 encoreOf')) return bad;
  const W = E.ENC_WHEN || [], G = E.ENC_GIVE || [];
  ok(typeof X.on === 'boolean' && typeof X.carry === 'boolean', 'C.encore.on／carry 要是布林');
  ok(Number.isInteger(X.aceStar) && X.aceStar >= 4 && X.aceStar < 7, 'C.encore.aceStar 要是 4–6 的整數（安可盤比 7 星短）');
  for (const k of ['star', 'hit', 'heal']) ok(Number.isInteger(X[k]) && X[k] >= 1 && X[k] <= 3, 'C.encore.' + k + ' 要是 1–3 的整數');
  ok(Number.isInteger(X.lowPct) && X.lowPct >= 10 && X.lowPct <= 50, 'C.encore.lowPct 要是 10–50 的整數');
  ok(W.includes(X.facHeresy) && X.facHeresy !== 'caught', 'C.encore.facHeresy 要是條件之一、不是看穿（異端被動本來就吃拆穿）');
  for (const [k, r] of Object.entries(X.byFamily || {})) {
    ok(/^(\*|[a-zA-Z]+):(hand|duel)$/.test(k), 'C.encore.byFamily 的鍵要是「原語:hand|duel」：' + k);
    ok(r && W.includes(r.when) && (r.heresy == null || W.includes(r.heresy)) && G.includes(r.give), 'C.encore.byFamily.' + k + '：when／heresy／give 不對');
    ok(!(r && r.give === 'again' && /:duel$/.test(k)), 'C.encore.byFamily.' + k + '：整場型不能「再發動」（②）');
  }
  ok(X.byFamily && X.byFamily['*:hand'] && X.byFamily['*:duel'], 'C.encore.byFamily 要有 *:hand、*:duel（沒列到的原語）');
  // ⑤ 三張 7 星王牌
  for (const t of TIERS) for (const fac of [false, true]) {
    const e = E.aceEncoreOf(C, t, fac);
    if (ok(e && W.includes(e.when) && e.give === 'again', '⑤ 7 星名盤 ' + t + (fac ? '（?fac=1）' : '') + ' 沒有安可')) ok(e.when !== 'lowhp', '⑤ 7 星名盤 ' + t + '：背水只給回聲望型');
  }
  ok(E.aceEncoreOf(C, 'heresy', true).when === X.facHeresy, '⑤ ?fac=1 異端 7 星名盤換 facHeresy');
  // ①–④ 每張頂點卡（名單原樣＋換一格後）
  const OPS = A => A.op === 'combo' ? (((A.params || {}).ops) || []).map(o => o.op) : [A.op];
  const MIRROR = ['mirrorPlus', 'tieWin', 'loseZero'];
  const check = (A, t, where) => {
    const e = A.encore || E.encoreOf(C, A, t);
    if (!ok(e && W.includes(e.when) && G.includes(e.give), '① ' + where + '：算不出安可')) return;
    if (A.encore != null) ok(W.includes(A.encore.when) && G.includes(A.encore.give), where + '：自己寫的 encore 要是 {when, give} 四種之一');
    ok(e.give !== 'again' || A.timing === 'hand' || A.timing === 'hold', '② ' + where + '：再發動只配手型／留著型（' + A.timing + '）');
    const ops = OPS(A).concat(A.timing === 'hold' && A.hold ? [A.hold.op] : []);
    ok(e.when !== 'lowhp' || OPS(A).every(o => o === 'heal'), '③ ' + where + '：背水只配回聲望型');
    ok(!(e.when === 'sameWin' && (A.op === 'combo' || ops.some(o => MIRROR.includes(o)))), '④ ' + where + '：比星系的能力不配同色比贏');
    const line = E.encoreLine(C, e), tag = E.encoreTag(C, e);
    ok(line && clen(line) <= 30, where + '：說明句 ≤30 字：' + line);
    ok(tag && clen(tag) <= 8, where + '：籤 ≤8 字：' + tag);
  };
  const CE = C.assist && typeof C.assist === 'object' ? Object.assign({}, C, { assist: Object.assign({}, C.assist, { on: false }) }) : C;   // v6 第 3 段：C.apexTrial 原樣（assist 關）；出貨名單、養成的翻面在 assistProblems 驗
  for (const t of TIERS) for (const x of ((C.apexTrial || {})[t] || [])) {
    if (!x || !x.card) continue;
    check(x, t, 'apexTrial.' + t + '.' + x.id);
    const A = E.abilityOf(CE, x.card);
    ok(A && A.encore && JSON.stringify(A.encore) === JSON.stringify(E.encoreOf(C, x, t)), 'apexTrial.' + t + '.' + x.id + '：abilityOf 要帶 encore');
    if (C.factions && C.factions.apexSwap) { const B = E.apexAbilityOf(C, x.card, { ace: t, fac: { picks: {} } }); if (B && B.swapped) check(B, t, 'apexSwap ' + x.id); }
  }
  for (const t of TIERS) { const e = E.aceEncoreOf(C, t, false), l = E.encoreLine(C, e, { ace: true }), g = E.encoreTag(C, e, { ace: true }); ok(l && clen(l) <= 30 && g && clen(g) <= 8, '7 星名盤 ' + t + ' 的說明句 ≤30、籤 ≤8：' + l + '／' + g); }
  // 畫面字
  const U = X.ui || {};
  for (const k of ['name', 'tpl', 'aceTpl', 'tag', 'lit', 'toast', 'verbApex', 'verbAce', 'healToast', 'carry', 'carryTag', 'infoTitle', 'first', 'litCarry', 'ruleApex', 'ruleCarry', 'ruleHead', 'exc', 'tipAce', 'tipApex']) ok(typeof U[k] === 'string' && U[k], 'C.encore.ui.' + k);
  for (const k of W) ok(typeof (U.when || {})[k] === 'string' && typeof (U.tagWhen || {})[k] === 'string', 'C.encore.ui.when／tagWhen 少了 ' + k);
  for (const k of G.concat(['ace'])) ok(typeof (U.give || {})[k] === 'string' && typeof (U.tagGive || {})[k] === 'string', 'C.encore.ui.give／tagGive 少了 ' + k);
  for (const k of ['star', 'hit']) ok(typeof (U.next || {})[k] === 'string' && typeof (U.note || {})[k] === 'string', 'C.encore.ui.next／note 少了 ' + k);
  for (const k of ['tipAce', 'tipApex']) ok(clen(U[k] || '') <= 20, 'C.encore.ui.' + k + '：老闆小提示 ≤20 字');
  ok(C.encoreTag === '新', 'C.encoreTag');
  return bad;
}

// ================================================================================================
// 第 D 波棒二：三流派（?fac=1；C.factions，SPEC-D §4.2、§6-3）
// ================================================================================================
const FAC_NOTE_KEYS = ['full', 'tieCost', 'borrow', 'underdog', 'cCost', 'crit', 'crit2', 'heal', 'loseCost', 'leech', 'thorn', 'spine', 'insider'];   // spine／insider：棒三派樹
const FAC_FX_KEYS = { hall: ['mirrorWinFull', 'fullMin', 'tieCost'], pearl: ['counterAlways', 'underdogNoAtk', 'counteredCost'], heresy: ['critMult', 'critPre', 'critHeal', 'loseCost'] };
// 派樹（第 D 波棒三；SPEC-D §3.7a）：九格 a1–c3（路線 a 本派／b 代價／c 收藏 × 三層）；活的節點 op 在 engine TREE_OPS、名 ≤6、說明 ≤24；
//   start＝這派 picks 裡的一項（第二招不上樹：R-F5）、同一項不給兩次；deep cell honest／caught、max 1–3（D 波封頂 3）；pleaHp n 1–5、tieHeal n 1–3；
//   soon（之後開放）＝later／apex／market，不寫 op；丙路線 D 波全鎖（經典丙 I、冷門丙 I 沒內容、丙 II／III 等鎮店盤、異端丙 I 等市集：build3 裁定）
function treeShape(D, w, P, E, ok) {
  const T = D.tree;
  if (!ok(Array.isArray(T) && T.length === 9, w + '.tree 要 9 格（a1–c3）')) return;
  const OPS = E.TREE_OPS || [], seen = new Set(), starts = new Set();
  ok(sameSet(T.map(x => x && x.id), ['a1', 'a2', 'a3', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3']), w + '.tree 的 id 要剛好 a1–c3');
  for (const x of T) {
    const wn = w + '.tree.' + (x && x.id);
    if (!ok(x && typeof x === 'object', wn + ' 不是物件')) continue;
    ok(typeof x.name === 'string' && x.name && clen(x.name) <= 6, wn + '.name 1–6 字');
    if (x.text != null) ok(typeof x.text === 'string' && x.text && clen(x.text) <= 24, wn + '.text ≤24 字：' + x.text);
    if (x.soon) { ok(['later', 'apex', 'market'].includes(x.soon) && x.op == null, wn + '：之後開放的寫 soon（later／apex／market）、不寫 op'); continue; }
    ok(x.id[0] !== 'c', wn + '：丙路線 D 波全部之後開放');
    ok(OPS.includes(x.op), wn + '.op ' + x.op + ' 不在 engine TREE_OPS');
    ok(typeof x.text === 'string' && x.text, wn + '：活的節點要有說明');
    if (x.op === 'start') {
      const p = P.find(q => q && q.id === x.pick);
      ok(!!p && !p.second, wn + '：start 要是這派的本派選項、不能是第二招（R-F5）：' + x.pick);
      ok(!starts.has(x.pick), wn + '：同一項本派選項不給兩次'); starts.add(x.pick);
    }
    if (x.op === 'deep') {
      const perOk = v => Number.isInteger(v) && v >= 1 && v <= 10;
      ok(['honest', 'caught'].includes(x.cell) && Number.isInteger(x.max) && x.max >= 1 && x.max <= 3 && x.id === 'a3' &&
        (x.per == null || perOk(x.per) || (Array.isArray(x.per) && x.per.length === x.max && x.per.every(perOk) && x.per.every((v, i) => !i || v <= x.per[i - 1]))) && (x.carry == null || typeof x.carry === 'boolean'),
        wn + '：深耕在甲 III、cell honest／caught、max 1–3（D 波封頂 3）、per 1–10 或逐級陣列（長度＝max、不遞增）、carry 布林（跨場累積）');
    }
    if (x.op === 'fx') {   // 棒三審查：派樹自己的小效果（engine TREE_FX_MAX／TREE_FX_ADD 的鍵，1–3）
      const keys = Object.keys(x.fx || {}), KN = (E.TREE_FX_MAX || []).concat(E.TREE_FX_ADD || []);
      ok(keys.length >= 1 && keys.every(k => KN.includes(k) && Number.isInteger(x.fx[k]) && x.fx[k] >= 1 && x.fx[k] <= 3), wn + '：fx 的鍵要在 engine TREE_FX_MAX／TREE_FX_ADD、值 1–3：' + JSON.stringify(x.fx));
      for (const k of keys) { ok(!seen.has('fx:' + k), wn + '：fx 同一個鍵一派只有一格：' + k); seen.add('fx:' + k); }
    }
    if (x.op === 'spine') ok(x.n == null || (Number.isInteger(x.n) && x.n >= 1 && x.n <= 3), wn + '：刺蝟 n 1–3（他的品味少算幾點；沒寫＝整個不加）');
    if (x.op === 'pleaHp') ok(Number.isInteger(x.n) && x.n >= 1 && x.n <= 5, wn + '：pleaHp n 1–5');
    if (x.op === 'tieHeal') ok(Number.isInteger(x.n) && x.n >= 1 && x.n <= 3, wn + '：tieHeal n 1–3');
    if (x.op === 'pick2') ok(x.id === 'a2', wn + '：挑著學在甲 II');
    ok(!seen.has(x.op) || x.op === 'start' || x.op === 'fx', wn + '：同一種效果（start、fx 以外；fx 照鍵算）一派只有一格'); seen.add(x.op);
  }
}
export function factionProblems(C, E) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const F = C.factions;
  if (F == null) return bad;                                    // 試做拿掉了：不檢查
  if (!ok(F && typeof F === 'object', 'factions 要是物件')) return bad;
  const OPS = E.APEX_OPS || {}, FOPS = E.FAC_OPS || [];
  ok(Number.isInteger(F.levelEvery) && F.levelEvery >= 0 && F.levelEvery <= 20, 'factions.levelEvery 要是 0–20 的整數（0＝本派格不出）');
  ok(F.occupy === true, 'factions.occupy 要是 true（定稿只有佔那一級這條路：SPEC-D §3.5）');
  const N = F.notes || {};
  for (const k of FAC_NOTE_KEYS) ok(typeof N[k] === 'string' && N[k].includes('{n}') && clen(N[k].replace('{n}', '12')) <= 16, 'factions.notes.' + k + ' 要有 {n}、代入後 ≤16 字');
  ok(Object.keys(N).every(k => FAC_NOTE_KEYS.includes(k)), 'factions.notes 有不認得的鍵');
  ok(FAC_NOTE_KEYS.every(k => (E.FAC_NOTE_ORDER || []).includes(k)), 'factions.notes 的鍵要都在 engine FAC_NOTE_ORDER');
  for (const t of TIERS) {
    const D = F[t], w = 'factions.' + t;
    if (!ok(D && typeof D === 'object', w + ' 要是物件')) continue;
    ok(D.name === (C.aceTitle || {})[t], w + '.name＝C.aceTitle.' + t);
    ok(D.icon === (C.aceIcon || {})[t], w + '.icon＝C.aceIcon.' + t);
    ok(['honest', 'caught'].includes(D.deepCell), w + '.deepCell 要是 honest／caught');
    for (const k of ['tagline', 'passive', 'cost', 'read', 'first']) ok(typeof D[k] === 'string' && D[k] && clen(D[k]) <= 34, w + '.' + k + ' 要有字（≤34）');
    ok(D.fx && typeof D.fx === 'object' && FAC_FX_KEYS[t].every(k => Number.isFinite(D.fx[k]) && D.fx[k] >= 0), w + '.fx 要有 ' + FAC_FX_KEYS[t].join('／') + '（非負數字）');
    const P = Array.isArray(D.picks) ? D.picks : [];
    ok(P.length === 5, w + '.picks 要 5 項（第 5 項＝第二招）');
    const ids = new Set();
    P.forEach((p, k) => {
      const wp = w + '.picks[' + k + ']';
      if (!ok(p && typeof p === 'object', wp + ' 不是物件')) return;
      ok(typeof p.id === 'string' && /^[a-z]_[a-z]+$/.test(p.id) && !ids.has(p.id), wp + '.id 要 x_xxx、這派唯一：' + p.id); ids.add(p.id);
      ok(typeof p.name === 'string' && p.name && clen(p.name) <= 6, wp + '.name ≤6 字');
      ok(typeof p.text === 'string' && p.text && clen(p.text) <= 24, wp + '.text ≤24 字：' + p.text);
      ok(FOPS.includes(p.op), wp + '.op ' + p.op + ' 不在 engine FAC_OPS');
      if (p.op === 'starPlus') ok(ATTRS.includes(p.axis), wp + '：starPlus 要 axis');
      if (['starPlus', 'fullPlus', 'counteredCut', 'critPrePlus', 'critHealPlus', 'lowHeal', 'maxHp', 'thorn', 'critSafe'].includes(p.op)) ok(Number.isInteger(p.n) && p.n >= 1 && p.n <= 3, wp + '：n 要 1–3');
      if (['leech', 'thorn'].includes(p.op)) ok(Number.isInteger(p.max) && p.max >= 1 && p.max <= 3, wp + '：第二招要有上限 max 1–3（SPEC-D §3.4：三招都有上限）');
      ok(!!p.second === (k === 4), wp + '：只有第 5 項是第二招（second）');
    });
    ok(Array.isArray(D.priority) && D.priority.length === ids.size && sameSet(D.priority, [...ids]), w + '.priority 要是 picks id 的排列');
    treeShape(D, w, P, E, ok);
  }
  ok(F.treeStart == null || ['first', 'start'].includes(F.treeStart), 'factions.treeStart 要是 first（本派格先出）／start（開局就送，規格原意）');
  const G = F.guest;   // 棒三：?fac=1 那一趟的客人（只在 run.fac）：[[第幾位起, +n], …] 位數遞增、n 1–3
  if (G != null && ok(G && typeof G === 'object' && Object.keys(G).every(k => ['hpSteps', 'atkSteps'].includes(k)), 'factions.guest 只有 hpSteps／atkSteps'))
    for (const k of ['hpSteps', 'atkSteps']) if (G[k] != null) ok(Array.isArray(G[k]) && G[k].every((x, i, a) => Array.isArray(x) && Number.isInteger(x[0]) && x[0] >= 2 && Number.isInteger(x[1]) && x[1] >= 1 && x[1] <= 3 && (!i || x[0] > a[i - 1][0])), 'factions.guest.' + k + '＝[[第幾位起（≥2、遞增）, +n（1–3）]…]');
  const TC = F.treeCost || {};
  ok(Array.isArray(TC.layer) && TC.layer.length === 3 && TC.layer.every(x => Number.isInteger(x) && x >= 1 && x <= 5) && Number.isInteger(TC.more) && TC.more >= 1 && TC.more <= 5, 'factions.treeCost：layer 三層各 1–5 點、more（深耕第 2 級起每級）1–5');
  const S = F.apexSwap;
  if (S != null && ok(S && typeof S === 'object', 'factions.apexSwap 要是物件')) {
    const SN = S.notes || {}, AN = (C.apexTrial || {}).notes || {};
    for (const t of ['pearl', 'heresy', 'hall']) {
      const T = S[t]; if (T == null) continue;
      const list = (C.apexTrial || {})[t] || [];
      const one = (x, where, origTiming) => {
        if (!ok(x && typeof x === 'object' && OPS[x.op], where + '：op ' + (x && x.op) + ' 不在 engine APEX_OPS')) return;
        const tm = (x.timing === 'hold' || origTiming === 'hold') ? 'hand' : (x.timing || origTiming) === 'duel' ? 'duel' : 'hand';
        ok(OPS[x.op].timing.includes(tm), where + '：' + x.op + ' 不能用在 ' + tm);
        for (const [k, rg] of Object.entries(OPS[x.op].params)) { const v = (x.params || {})[k]; if (rg !== 'bool' && !(v === undefined && (OPS[x.op].opt || []).includes(k))) ok(Number.isInteger(v) && v >= rg[0] && v <= rg[1] && (tm !== 'duel' || !(OPS[x.op].duelMax || {})[k] || v <= OPS[x.op].duelMax[k]), where + '：' + x.op + '.' + k + '＝' + v + ' 不在範圍'); }
        ok(typeof x.text === 'string' && x.text && clen(x.text) <= 25, where + '：text ≤25 字');
        if (origTiming === 'hold') ok(/^留著：.+；用掉：/.test(x.text), where + '：留著型的說明要「留著：…；用掉：…」');
        for (const b of APEX_BANNED) ok(!String(x.text).includes(b), where + '：禁區字「' + b + '」');
        ok(x.op === 'reveal' || typeof (SN[x.op] || AN[x.op]) === 'string', where + '：' + x.op + ' 沒有結果句（apexSwap.notes 或 apexTrial.notes）');
      };
      for (const [op, x] of Object.entries(T.ops || {})) {
        ok(list.some(e => e && e.op === op), 'factions.apexSwap.' + t + '.ops.' + op + '：這派名單沒有這個原語的卡');
        const holds = list.filter(e => e && e.op === op && e.timing === 'hold' && !((T.cards || {})[e.id]));
        ok(!holds.length, 'factions.apexSwap.' + t + '.ops.' + op + '：留著型的卡（' + holds.map(e => e.id).join('、') + '）要在 cards 另寫說明');
        one(x, 'factions.apexSwap.' + t + '.ops.' + op, x.timing);
      }
      for (const [id, x] of Object.entries(T.cards || {})) {
        const e = list.find(z => z && z.id === id);
        if (!ok(e, 'factions.apexSwap.' + t + '.cards.' + id + '：不在 C.apexTrial.' + t)) continue;
        one(x, 'factions.apexSwap.' + t + '.cards.' + id, e.timing === 'hold' ? 'hold' : x.timing);
      }
    }
    for (const [k, v] of Object.entries(SN)) ok(typeof v === 'string' && clen(v.replace(/\{(d|h)\}/g, '12')) <= 25 && !(k in AN), 'factions.apexSwap.notes.' + k + '：≤25 字、不跟 apexTrial.notes 重複');
  }
  const U = F.ui || {};
  for (const k of ['badge', 'badgeBoth', 'passive', 'cost', 'second', 'pickTag', 'pickNote', 'pickFirst', 'mine', 'mineNone', 'infoTitle', 'leftLeech', 'leftThorn', 'firstTip', 'swapped', 'apexMixed', 'costOff',
    'treeTab', 'treePoints', 'treeOf', 'treeCost', 'treeLv', 'treeHave', 'treeNeed', 'treeProf', 'treeNoPts', 'treeSoon', 'treeSoonApex', 'treeSoonMarket', 'treeRespec', 'treeHow', 'treeOffNote', 'treeStart', 'deepWin', 'pleaHp']) ok(typeof U[k] === 'string' && U[k], 'factions.ui.' + k);
  ok(U.treePath && ['a', 'b', 'c'].every(k => typeof U.treePath[k] === 'string' && U.treePath[k] && clen(U.treePath[k]) <= 4), 'factions.ui.treePath：a／b／c 三條路線名（≤4 字）');
  ok(C.factionsTag === '新', 'C.factionsTag');
  return bad;
}

// ================================================================================================
// 舊卡片 id 對照表（第 B 波 SPEC-B §1.1）：content.js C.legacyIds()（執行期從核心卡的藝人／專輯推）＋C.legacyExtra
//   ＝tools/legacy-ids.json（migrate-ids.mjs 換 id 當下凍結的 368 筆）。不一樣＝某張核心卡改了名，老存檔裡那張遷不過去：
//   把 { 舊 slug: catalogId } 補進 C.legacyExtra。另驗：舊 slug 都沒有 |、catalogId 都有 |（遷移靠這個分新舊）、每個 catalogId 都在 C.cards。
export function legacyProblems(C) {
  const bad = [];
  let frozen = null;
  try { frozen = JSON.parse(fs.readFileSync(path.join(HERE, 'legacy-ids.json'), 'utf8')); } catch (e) { return ['tools/legacy-ids.json 讀不到或不是 JSON：' + e.message]; }
  if (typeof C.legacyIds !== 'function') return ['content.js 沒有 C.legacyIds()'];
  const live = C.legacyIds();
  const fk = Object.keys(frozen), lk = Object.keys(live);
  const miss = fk.filter(k => live[k] !== frozen[k]), extra = lk.filter(k => !(k in frozen));
  if (miss.length) bad.push('推不出來或對不上 ' + miss.length + ' 筆（核心卡改名了？補進 C.legacyExtra）：' + miss.slice(0, 5).map(k => k + ' → ' + frozen[k] + '（現在 ' + (live[k] || '無') + '）').join('、'));
  if (extra.length) bad.push('比凍結的多 ' + extra.length + ' 筆（新增核心卡要用 catalogId，不會有舊 slug；或 legacyExtra 寫了凍結表沒有的）：' + extra.slice(0, 5).join('、'));
  for (const k of fk) {
    if (k.indexOf('|') >= 0) bad.push('舊 slug 不該有 |：' + k);
    if (String(frozen[k]).indexOf('|') < 0) bad.push('catalogId 一定有 |：' + frozen[k]);
    if (!(C.cards || {})[frozen[k]] && !(C.apexRetired || []).includes(frozen[k])) bad.push('舊 slug ' + k + ' → ' + frozen[k] + ' 不在 C.cards（離開遊戲的卡要列進 C.apexRetired）');
  }
  return bad;
}

// ================================================================================================
// 卡池（第 B 波 SPEC-B §1.2–§1.5）：核心 380（cards.js）＋精選新卡（cards-pool.js 展開，pool: true）
export function poolProblems(C) {
  const bad = [];
  const ok = (cond, msg) => { if (!cond) bad.push(msg); return !!cond; };
  const CARDS = C.cards || {};
  const core = require(path.join(LAB, 'cards.js'));
  let pool = null; try { pool = require(path.join(LAB, 'cards-pool.js')); } catch (e) { return ['cards-pool.js 載不到（node game-lab/tools/bake-cards.mjs --pool-only）：' + e.message]; }
  // 遊戲的試聽是烘好的一份，主站補了不會自己跟上（店主 2027-01-01《Fan-Tas-Tic, Volume 1》）：落後就在這裡亮
  { const r = spawnSync(process.execPath, [path.join(HERE, 'bake-cards.mjs'), '--previews-only', '--check'], { encoding: 'utf8' });
    ok(r.status === 0, '試聽落後主站，跑 node game-lab/tools/bake-cards.mjs --previews-only 再把 index.html 的 ?v= 加一：\n' + String(r.stdout || r.stderr).split('\n').slice(0, 12).join('\n')); }
  ok(core !== CARDS, 'C.cards 要是新物件（不改 cards.js 的匯出）');
  ok(!Object.values(core).some(c => c && c.pool), 'cards.js（核心）不該有 pool: true 的卡');
  ok(C.poolLoaded === true, 'C.poolLoaded 要是 true（cards-pool.js 的列數＝n）');
  ok(C.poolVersion === pool.v, 'C.poolVersion＝cards-pool.js 的 v');
  const ids = Object.keys(CARDS), pids = ids.filter(id => CARDS[id] && CARDS[id].pool);
  ok(ids.length === Object.keys(core).length + pool.n && pids.length === pool.n, '張數：C.cards ' + ids.length + '＝核心 ' + Object.keys(core).length + '＋新卡 ' + pool.n + '（pool: true 的 ' + pids.length + '）');
  for (const id of Object.keys(core)) ok(CARDS[id] && !CARDS[id].pool, '核心卡 ' + id + ' 被新卡蓋掉或不見了');
  let noMedia = 0;
  for (const id of pids) {
    const c = CARDS[id];
    ok(!c.tier, id + '：新卡不該有 tier');
    ok(c.bin && C.bins && C.bins[c.bin], id + '：新卡要有 bin（而且是 C.bins 的一區）：' + c.bin);
    ok(c.tune, id + '：新卡要有 tune');
    if (!c.coverUrl || !(/^https:\/\//.test(c.previewUrl || '') || ytOk(c))) noMedia++;
  }
  ok(!noMedia, noMedia + ' 張新卡沒有封面或試聽（cards-media.json 沒套上：版本不合或檔案壞了；重烘 --pool-only）');
  // 每箱 all（C.deriveAll）⊇ pool、互斥；合計＝有 bin 的卡
  const seen = new Map(); let sum = 0;
  for (const [k, b] of Object.entries(C.bins || {})) {
    if (!ok(Array.isArray(b.all), 'bins.' + k + '.all 要是陣列（C.deriveAll）')) continue;
    const all = new Set(b.all); sum += b.all.length;
    for (const id of b.pool || []) ok(all.has(id), 'bins.' + k + '：策展池 ' + id + ' 不在 all（核心卡的 bin 跟 bins.js 對不上；重烘 cards.js）');
    for (const id of b.all) { if (seen.has(id)) bad.push('bins.' + k + ' 與 bins.' + seen.get(id) + ' 的 all 重複：' + id); else seen.set(id, k); ok(CARDS[id] && CARDS[id].bin === k, 'bins.' + k + '.all 的 ' + id + ' 的 bin 不是 ' + k); }
  }
  ok(sum === ids.filter(id => CARDS[id].bin).length, '各箱 all 合計 ' + sum + '＝有 bin 的卡');
  // 媒體套用冪等、版本不合不套
  if (typeof C.attachMedia === 'function') {
    let media = null; try { media = JSON.parse(fs.readFileSync(path.join(LAB, 'cards-media.json'), 'utf8')); } catch (e) { bad.push('cards-media.json 讀不到：' + e.message); }
    if (media) {
      ok(media.v === pool.v, 'cards-media.json 的 v（' + media.v + '）＝cards-pool.js 的 v（' + pool.v + '）');
      const before = JSON.stringify(pids.map(id => [CARDS[id].coverUrl, CARDS[id].previewUrl, CARDS[id].yt]));
      ok(C.attachMedia(media) === pool.n, 'C.attachMedia(cards-media.json) 要回 ' + pool.n);
      ok(JSON.stringify(pids.map(id => [CARDS[id].coverUrl, CARDS[id].previewUrl, CARDS[id].yt])) === before, 'C.attachMedia 要冪等（套兩次一樣）');
      ok(C.attachMedia(Object.assign({}, media, { v: 'x' + media.v })) === 0, 'C.attachMedia 版本不合要回 0、不套');
    }
  } else bad.push('content.js 沒有 C.attachMedia');
  // 提示刪減（店主 2026-12-26「整體不用這麼多提示」）：開關 C.quiet。會自己跳出來的只留兩則；要多留一則＝先問店主，再改這裡
  { const Q = C.quiet, N = (((C.v9 || {}).duel || {}).ui || {}).shop, ks = ['night', 'condFound'];
    if (!Q || typeof Q.on !== 'boolean' || !Array.isArray(Q.keep)) bad.push('C.quiet 要有 on（布林）、keep（陣列）');
    else { if (Q.keep.join() !== ks.join()) bad.push('C.quiet.keep 只留 ' + ks.join('、') + '：' + Q.keep.join('、')); if (!N || !Array.isArray(N.night) || typeof N.night[Q.night | 0] !== 'string') bad.push('C.quiet.night 指不到 shop.night 的哪一句：' + Q.night); }
    const told = JSON.stringify([((C.v16 || {}).ui || {}).ev, (C.trial || {}).ui]).match(/驚嘆號|流派改成打贏/); if (told) bad.push('店主拿掉的那兩句又出現了：' + told[0]); }
  const L = C.lot || {};
  for (const k of ['size', 'floor', 'feature', 'show', 'featureShow', 'wantMax']) ok(Number.isInteger(L[k]) && L[k] > 0, 'C.lot.' + k + ' 要是正整數');
  ok(typeof L.on === 'boolean' && typeof L.firstCurated === 'boolean' && L.wantP > 0 && L.wantP < 1, 'C.lot.on／firstCurated（布林）、wantP（0–1）');
  return bad;
}

// ================================================================================================
const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const C = require(path.join(LAB, 'content.js'));
  const E = require(path.join(LAB, 'engine.js'));
  // 遊戲卡池索引（v5 第六項第一期；第 B 波 v2）：game-lab/pool-index.json＝整池 C.cards（明傳；cards.js 只有核心）非頂點、非傳奇卡的雜湊；漂掉主站「帶去店裡對決」會漏出或多出鈕
  const bad = contentProblems(C, E).concat(poolProblems(C).map(x => '卡池：' + x), poolIndexProblems(C.cards).map(x => '遊戲卡池索引：' + x), legacyProblems(C).map(x => '舊 id 對照表：' + x));
  for (const x of tuneWarnings(C)) console.log('  注意（頻率走鐘，只警告）：' + x);
  for (const x of crowdNotes(C)) console.log('  注意（活店）：' + x);
  if (bad.length) { console.log('content 自檢沒過（' + bad.length + '）：'); bad.forEach(b => console.log('  ✗ ' + b)); process.exitCode = 1; }
  else {
    const decks = Object.values(C.enemies).map(e => e.id + ' ' + e.deck.length + '／' + e.hp + '／' + E.deckMain(e.deck.map(id => C.cards[id]), e.taste)).join('、');
    if (!(C.bins && C.bins.feature)) console.log('（bins.js 還是舊形狀、沒有 feature 區：契約檢查 binsProblems 等 Y 的 bins.js 進來才跑；engine.test 用 fixture 驗）');
    console.log('content 自檢通過：卡 ' + Object.keys(C.cards).length + ' 張（核心 ' + Object.values(C.cards).filter(c => !c.pool).length + '＋精選新卡 ' + Object.values(C.cards).filter(c => c.pool).length + '）；客人 10 位（唱片／聲望／主屬性 ' + decks + '）；發燒配件 ' + Object.keys(C.relics).length + ' 件；箱子 ' + Object.keys(C.bins).length + ' 區。');
  }
}
